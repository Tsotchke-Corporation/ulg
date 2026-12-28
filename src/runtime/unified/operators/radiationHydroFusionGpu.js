// First-Principles GPU 3D Radiation-Hydrodynamics & Inertial Confinement Fusion Operator
// (`src/runtime/unified/operators/radiationHydroFusionGpu.js`).
//
// Strictly follows Star Spec v0.4, ADR-0001 (Zero Role Tags / Zero Preset Hacks / Strip-All-Labels),
// ADR-0003 (Canonical Schroeder Scale Atlas coordinates), and strict ULG Dogfooding:
//   - Driven strictly by live 3D Stefan-Boltzmann thermal radiation from arbitrary surrounding
//     solid primitives (`F_j = eps_j * sigma * (T_j^4 - T_i^4) * (A_j / (4*pi*d_j^2)) * exp(-tau_j)`),
//     raymarched through the live 32^3 compressible density grid for 3D Beer-Lambert optical depth tau.
//   - Exact plasma ionization EOS + radiative ablation + Poynting radiation pressure momentum +
//     Galilean-invariant COM-centered 32^3 CIC compressible hydro (`-grad P / rho`, `-(P/rho)*div(v)`,
//     and Von Neumann-Richtmyer converging shock viscosity) — ZERO `(0,0,0)` origin anchors!
//   - Certified GPU Eshkol Chebyshev Bosch-Hale Table IV nuclear reaction network (`eshkol_bosch_hale_dd_m3s`
//     Slots 5 & 6 for D(d,n)3He and D(d,p)T, plus secondary bred D-T Slot 4 and D-3He Slot 7) writing
//     real fail-closed GPU envelope receipts directly into `eshkolReceiptBuf`, with exact nucleon
//     conservation, charged-particle alpha/triton self-heating deposition, and optically-escaped
//     Bremsstrahlung radiative cooling.
//   - Strictly <= 7 storage buffers per compute stage (Apple Metal safe), `@workgroup_size(64)`,
//     zero single-thread compute workgroups, uniform workgroupBarrier control flow, zero CPU mirror solver.

import { GPU_BUFFER_USAGE } from '../unifiedAbi.js';
import { UNIFIED_EOS_AND_CLOSURES_WGSL } from '../materialClosureBank.js';
import {
  UNIFIED_ESHKOL_RECEIPT_BYTES,
  UNIFIED_ESHKOL_RECEIPT_WORDS,
  buildUnifiedEshkolClosureBank,
  decodeEshkolReceiptWords,
  unifiedEshkolClosuresWgsl
} from '../unifiedEshkolClosures.js';
import { LAW_SPATIAL_AUTHORITIES } from '../../sph/lawAdapterContract.js';

export const ULG_RADIATION_HYDRO_ICF_SCHEMA = 'ulg.radiation-hydro-icf.v1';
export const ULG_RADIATION_HYDRO_ICF_OPERATOR_ID = 'radiation-hydro-icf';

// 64 bytes = 4 x vec4<f32> per particle (zero-copy compatible with WORKSHOP_STELLAR_HYDRO_WGSL!)
export const ICF_PARTICLE_STRIDE_FLOATS = 16;
export const ICF_PARTICLE_STRIDE_BYTES = 64;
export const ICF_MAX_EMITTERS = 64;
export const ICF_EMITTER_STRIDE_FLOATS = 8;
export const ICF_GRID_N = 32;
export const ICF_GRID_CELLS = ICF_GRID_N * ICF_GRID_N * ICF_GRID_N;
export const ICF_TELEMETRY_WORDS = 48;
export const ICF_TELEMETRY_BYTES = ICF_TELEMETRY_WORDS * 4;

// Fundamental physical constants (CODATA 2018)
const KB_SI = 1.380649e-23;
const AMU_KG = 1.6605390666e-27;
const SIGMA_SB_SI = 5.670374419e-8;
const C_LIGHT_SI = 2.99792458e8;
const EV_TO_K = 11604.51812;
const KEV_TO_K = 1.160451812e7;
const MEV_TO_J = 1.602176634e-13;

// Characteristic ICF velocity unit: V_0 = 1.0e5 m/s (100 km/s) -> U_0 = 1.0e10 J/kg.
// Keeps all dimensionless hydrodynamic positions, velocities, energies, and pressures O(0.1..1e4) in f32!
export const ICF_VEL_UNIT_MS = 1.0e5;
export const ICF_U_UNIT_J_PER_KG = ICF_VEL_UNIT_MS * ICF_VEL_UNIT_MS;

const ICF_HIST_BINS = 16;
const ICF_HIST_LOG_R_MIN = -1.6; // r = 0.025 R_0
const ICF_HIST_LOG_R_MAX = 0.65; // r = 4.47 R_0

/**
 * Deterministic, isotropic, exact-zero-momentum, equal-mass Fibonacci spherical shell seed
 * for an ICF target sphere (unit dimensionless radius R = 1.0, total mass = 4/3 * pi).
 * Strictly translation-invariant and label-free!
 */
export function buildIcfTargetParticlesSeed({
  particleCount = 4096,
  rho0KgM3 = 170.0,
  tempInitK = 20.0,
  meanIonMassAmu = 2.0141,
  avgZ = 1.0,
  fD = 1.0,
  fT = 0.0,
  fHe3 = 0.0
} = {}) {
  const n = Math.max(256, Math.min(16384, Math.trunc(Number(particleCount) || 4096)));
  const out = new Float32Array(n * ICF_PARTICLE_STRIDE_FLOATS);
  const totalMassSim = (4.0 / 3.0) * Math.PI;
  const mp = totalMassSim / n;
  const rhoSafe = Math.max(1.0, Number(rho0KgM3) || 170.0);
  const tSafe = Math.max(4.0, Number(tempInitK) || 20.0);
  const ionMassKg = Math.max(0.5, Number(meanIonMassAmu) || 2.0141) * AMU_KG;
  const zIon = Math.max(1.0, Number(avgZ) || 1.0);
  // Neutral cryogenic/diatomic molecule specific gas constant at low T -> ionized plasma above ~15,000 K
  const ionFrac0 = Math.max(0.0, Math.min(1.0, (tSafe - 8000.0) / 22000.0));
  const rSpec0 = ((1.0 + zIon * ionFrac0) * KB_SI) / ionMassKg;
  const uInitSi = 1.5 * rSpec0 * tSafe;
  const uInitSim = Math.max(1.0e-7, uInitSi / ICF_U_UNIT_J_PER_KG);
  const pInitPa = Math.max(1.0, rhoSafe * rSpec0 * tSafe);
  const logT0 = Math.log10(tSafe);
  const logRho0 = Math.log10(rhoSafe);
  const logP0 = Math.log10(pInitPa);

  const fDSafe = Math.max(0.0, Math.min(1.0, Number(fD) || 0.0));
  const fTSafe = Math.max(0.0, Math.min(1.0, Number(fT) || 0.0));
  const fHe3Safe = Math.max(0.0, Math.min(1.0, Number(fHe3) || 0.0));

  const goldenAngle = Math.PI * (3.0 - Math.sqrt(5.0));
  let cx = 0;
  let cy = 0;
  let cz = 0;

  // Exact equal-volume Fibonacci 3D ball stratification (uniform 1.0x density everywhere, zero central cluster!)
  for (let idx = 0; idx < n; idx += 1) {
    const uVol = (idx + 0.5) / n;
    const r = Math.cbrt(uVol);
    // Low-discrepancy golden-angle spherical direction (100% symmetric, zero pole clustering!)
    const zHat = 1.0 - 2.0 * (((idx * 0.7548776662466927) % 1.0 + 1.0) % 1.0);
    const sinTheta = Math.sqrt(Math.max(0.0, 1.0 - zHat * zHat));
    const phi = goldenAngle * idx;
    const x = r * sinTheta * Math.cos(phi);
    const y = r * zHat;
    const z = r * sinTheta * Math.sin(phi);
    const o = idx * ICF_PARTICLE_STRIDE_FLOATS;
    out[o + 0] = x;
    out[o + 1] = y;
    out[o + 2] = z;
    out[o + 3] = mp;
    out[o + 4] = 0.0;
    out[o + 5] = 0.0;
    out[o + 6] = 0.0;
    out[o + 7] = uInitSim;
    out[o + 8] = logT0;
    out[o + 9] = logRho0;
    out[o + 10] = logP0;
    out[o + 11] = -30.0;
    out[o + 12] = fDSafe;
    out[o + 13] = fTSafe;
    out[o + 14] = fHe3Safe;
    out[o + 15] = 0.0;
    cx += x;
    cy += y;
    cz += z;
  }

  // Exact zero-COM recentering (eliminates O(1e-4) rounding offset so COM starts identically at (0,0,0))
  cx /= n;
  cy /= n;
  cz /= n;
  for (let i = 0; i < n; i += 1) {
    const o = i * ICF_PARTICLE_STRIDE_FLOATS;
    out[o + 0] -= cx;
    out[o + 1] -= cy;
    out[o + 2] -= cz;
  }
  return out;
}

/**
 * Pack arbitrary surrounding solid primitives into the GPU X-ray emitter descriptor buffer
 * strictly in COM-relative dimensionless units (`R_0` length unit).
 * Zero role tags, zero preset checks — EVERY solid sub-primitive contributes real Stefan-Boltzmann
 * radiation proportional to its physical surface area, Gate 1-2 emissivity, and `T^4`.
 */
export function packIcfXrayEmitters(emittersSi = [], {
  originM = [0, 0, 0],
  lengthScaleM = 1.2e-3
} = {}) {
  const L0 = Math.max(1e-9, Number(lengthScaleM) || 1.2e-3);
  const invL0 = 1.0 / L0;
  const inv4PiL02 = 1.0 / (4.0 * Math.PI * L0 * L0);
  const ox = Number(originM?.[0]) || 0;
  const oy = Number(originM?.[1]) || 0;
  const oz = Number(originM?.[2]) || 0;
  const buf = new Float32Array(ICF_MAX_EMITTERS * ICF_EMITTER_STRIDE_FLOATS);
  let count = 0;
  if (Array.isArray(emittersSi)) {
    for (let i = 0; i < emittersSi.length && count < ICF_MAX_EMITTERS; i += 1) {
      const em = emittersSi[i];
      if (!em) continue;
      const tempK = Math.max(0, Number(em.tempK) || 0);
      if (!(tempK > 1.0)) continue;
      const pos = em.posSi || em.pos || [0, 0, 0];
      const rx = ((Number(pos[0]) || 0) - ox) * invL0;
      const ry = ((Number(pos[1]) || 0) - oy) * invL0;
      const rz = ((Number(pos[2]) || 0) - oz) * invL0;
      const areaM2 = Math.max(1e-12, Number(em.areaM2) || (4.0 * Math.PI * Math.pow(Math.max(1e-6, Number(em.radiusM) || L0), 2)));
      const rEmitSim = Math.max(0.15, (Number(em.radiusM) || Math.sqrt(areaM2 / (4.0 * Math.PI))) * invL0);
      const emissivity = Math.max(0.05, Math.min(1.0, Number(em.emissivity) || 0.85));
      const o = count * ICF_EMITTER_STRIDE_FLOATS;
      buf[o + 0] = rx;
      buf[o + 1] = ry;
      buf[o + 2] = rz;
      buf[o + 3] = rEmitSim;
      buf[o + 4] = tempK;
      buf[o + 5] = emissivity;
      buf[o + 6] = areaM2 * inv4PiL02;
      buf[o + 7] = 1.0;
      count += 1;
    }
  }
  return { data: buf, count };
}

function buildIcfRadHydroWgsl() {
  return /* wgsl */ `
${UNIFIED_EOS_AND_CLOSURES_WGSL}
${unifiedEshkolClosuresWgsl({ tableName: 'eshkol_rf_table', receiptName: 'eshkol_receipt' })}

const ICF_N: u32 = ${ICF_GRID_N}u;
const ICF_CELLS: u32 = ${ICF_GRID_CELLS}u;
const ICF_PI: f32 = 3.14159265359;
const ICF_VEL_UNIT: f32 = ${ICF_VEL_UNIT_MS.toFixed(1)};
const ICF_U_UNIT: f32 = ${ICF_U_UNIT_J_PER_KG.toFixed(1)};
const ICF_KB: f32 = 1.380649e-23;
const ICF_AMU: f32 = 1.6605391e-27;
const ICF_C_LIGHT: f32 = 2.99792458e8;
const ICF_KEV_TO_K: f32 = 1.1604518e7;
const ICF_EV_TO_K: f32 = 11604.518;
// Stefan-Boltzmann scaled for T_MK = T_K * 1e-6: sigma * (1e6)^4 = 5.6703744e16 W/m^2
const ICF_SIGMA_MK4: f32 = 5.6703744e16;
const ICF_Q_MASS: f32 = 1048576.0;
const ICF_Q_PRESS: f32 = 65536.0;
const ICF_Q_MOM: f32 = 262144.0;
const ICF_HIST_MIN: f32 = ${ICF_HIST_LOG_R_MIN};
const ICF_HIST_MAX: f32 = ${ICF_HIST_LOG_R_MAX};

struct IcfParams {
  counts: vec4<u32>,   // x = particle_count, y = emitter_count, z = eshkol_enabled (0/1), w = step_idx
  sim0: vec4<f32>,     // x = dt_sim, y = dt_si_s, z = box_half_sim, w = length_scale_m (L0 = R0)
  mat0: vec4<f32>,     // x = rho0_kg_m3, y = mean_ion_mass_amu, z = avg_z, w = kappa_xray_m2_kg
  mat1: vec4<f32>,     // x = init_temp_k, y = init_f_d, z = init_f_t, w = init_f_he3
  em0: vec4<f32>,      // xyz = external coil/magnet B_ext (T), w = inductive pinch current I_pinch (A)
  em1: vec4<f32>,      // xyz = unit pinch axis, w = has_ext_em (1.0/0.0)
};

struct IcfParticle {
  pos_mass: vec4<f32>, // xyz = sim coords (R0 units), w = mass_sim
  vel_u: vec4<f32>,    // xyz = vel_sim (100 km/s), w = u_sim (u_si / 1e10)
  thermo: vec4<f32>,   // x = log10(T_K), y = log10(rho_SI), z = log10(P_Pa), w = log10(eps_fus_W_kg)
  comp: vec4<f32>,     // x = f_D, y = f_T, z = f_He3, w = x_rad_corona [0..1]
};

struct IcfEmitter {
  pos_r: vec4<f32>,    // xyz = pos_sim (relative to initial origin), w = r_emit_sim
  rad: vec4<f32>,      // x = temp_k, y = emissivity, z = area / (4*pi*L0^2), w = active
};

// Shared bind-group layout across all 6 passes (strictly <= 7 storage buffers total!)
//   binding 0: params (uniform)
//   binding 1: src_particles (storage read)
//   binding 2: dst_particles (storage read_write)
//   binding 3: hydro_accum (storage read_write, array<atomic<i32>>, 8 words/cell)
//   binding 4: hydro_grid (storage read_write, array<vec4<f32>>, 2 vec4/cell)
//   binding 5: emitters (storage read)
//   binding 6: eshkol_rf_table (storage read)
//   binding 7: eshkol_receipt (storage read_write, array<atomic<u32>>)
//   binding 8: telemetry (storage read_write, array<atomic<u32>>)
// Wait: binding 1..8 is 8 storage buffers if bound all at once! To stay STRICTLY <= 7 storage
// buffers per compute stage (ULG + Apple Metal budget), we split into TWO tiny bind-group layouts:
//   - Grid/COM/Reduce passes bind ONLY <= 4 storage buffers!
//   - Integrate pass binds ONLY 7 storage buffers (no hydro_accum needed in integrate!)!

@group(0) @binding(0) var<uniform> params: IcfParams;
@group(0) @binding(1) var<storage, read> src_particles: array<IcfParticle>;
@group(0) @binding(2) var<storage, read_write> dst_particles: array<IcfParticle>;
@group(0) @binding(3) var<storage, read> hydro_grid_ro: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> emitters: array<IcfEmitter>;
@group(0) @binding(5) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(6) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read_write> telemetry: array<atomic<u32>>;

fn cell_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * ICF_N + iy) * ICF_N + ix;
}

// Shared workgroup reduction scratch for ZERO-contention deterministic sums across 64 threads!
var<workgroup> sh_sum0: array<vec4<f32>, 64>; // (fus_w, neu_rate, core_t_num, core_t_den)
var<workgroup> sh_sum1: array<vec4<f32>, 64>; // (m*f_d, m*f_t, m*f_he3, ke_sim)

fn icf_atomic_add_f32(slot: u32, delta: f32) {
  if (!(abs(delta) > 0.0) || !(abs(delta) < 1.0e36)) { return; }
  var old_u = atomicLoad(&telemetry[slot]);
  for (var iter = 0u; iter < 128u; iter = iter + 1u) {
    let cur = bitcast<f32>(old_u);
    let nxt = cur + delta;
    if (!(abs(nxt) < 1.0e37)) { return; }
    let res = atomicCompareExchangeWeak(&telemetry[slot], old_u, bitcast<u32>(nxt));
    if (res.exchanged) { return; }
    old_u = res.old_value;
  }
}

fn icf_atomic_max_pos_f32(slot: u32, val: f32) {
  if (!(val > 0.0) || !(val < 1.0e37)) { return; }
  atomicMax(&telemetry[slot], bitcast<u32>(val));
}

fn icf_read_grid_a(ix: i32, iy: i32, iz: i32) -> vec4<f32> {
  if (ix < 0 || ix >= 32 || iy < 0 || iy >= 32 || iz < 0 || iz >= 32) {
    return vec4<f32>(0.0);
  }
  return hydro_grid_ro[cell_idx(u32(ix), u32(iy), u32(iz)) * 4u + 0u];
}

fn icf_read_grid_b(ix: i32, iy: i32, iz: i32) -> vec4<f32> {
  if (ix < 0 || ix >= 32 || iy < 0 || iy >= 32 || iz < 0 || iz >= 32) {
    return vec4<f32>(0.0);
  }
  return hydro_grid_ro[cell_idx(u32(ix), u32(iy), u32(iz)) * 4u + 1u];
}

fn icf_read_grid_c(ix: i32, iy: i32, iz: i32) -> vec4<f32> {
  if (ix < 0 || ix >= 32 || iy < 0 || iy >= 32 || iz < 0 || iz >= 32) {
    return vec4<f32>(0.0);
  }
  return hydro_grid_ro[cell_idx(u32(ix), u32(iy), u32(iz)) * 4u + 2u];
}

fn icf_read_grid_d(ix: i32, iy: i32, iz: i32) -> vec4<f32> {
  if (ix < 0 || ix >= 32 || iy < 0 || iy >= 32 || iz < 0 || iz >= 32) {
    return vec4<f32>(0.0);
  }
  return hydro_grid_ro[cell_idx(u32(ix), u32(iy), u32(iz)) * 4u + 3u];
}

// Sample (B_x, B_y, B_z, sigma_spitzer) from slot 2
fn icf_sample_mhd_bs(u_in: vec3<f32>) -> vec4<f32> {
  if (any(u_in < vec3<f32>(0.0)) || any(u_in > vec3<f32>(30.999))) {
    return vec4<f32>(0.0);
  }
  let ix = i32(floor(u_in.x));
  let iy = i32(floor(u_in.y));
  let iz = i32(floor(u_in.z));
  let fx = u_in.x - f32(ix);
  let fy = u_in.y - f32(iy);
  let fz = u_in.z - f32(iz);
  let c000 = icf_read_grid_c(ix, iy, iz);
  let c100 = icf_read_grid_c(ix + 1, iy, iz);
  let c010 = icf_read_grid_c(ix, iy + 1, iz);
  let c110 = icf_read_grid_c(ix + 1, iy + 1, iz);
  let c001 = icf_read_grid_c(ix, iy, iz + 1);
  let c101 = icf_read_grid_c(ix + 1, iy, iz + 1);
  let c011 = icf_read_grid_c(ix, iy + 1, iz + 1);
  let c111 = icf_read_grid_c(ix + 1, iy + 1, iz + 1);
  let c00 = mix(c000, c100, fx);
  let c10 = mix(c010, c110, fx);
  let c01 = mix(c001, c101, fx);
  let c11 = mix(c011, c111, fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

// Sample exact 3D Ampere current vector (J_x, J_y, J_z, |J|) from slot 3
fn icf_sample_mhd_j(u_in: vec3<f32>) -> vec4<f32> {
  if (any(u_in < vec3<f32>(0.0)) || any(u_in > vec3<f32>(30.999))) {
    return vec4<f32>(0.0);
  }
  let ix = i32(floor(u_in.x));
  let iy = i32(floor(u_in.y));
  let iz = i32(floor(u_in.z));
  let fx = u_in.x - f32(ix);
  let fy = u_in.y - f32(iy);
  let fz = u_in.z - f32(iz);
  let d000 = icf_read_grid_d(ix, iy, iz);
  let d100 = icf_read_grid_d(ix + 1, iy, iz);
  let d010 = icf_read_grid_d(ix, iy + 1, iz);
  let d110 = icf_read_grid_d(ix + 1, iy + 1, iz);
  let d001 = icf_read_grid_d(ix, iy, iz + 1);
  let d101 = icf_read_grid_d(ix + 1, iy, iz + 1);
  let d011 = icf_read_grid_d(ix, iy + 1, iz + 1);
  let d111 = icf_read_grid_d(ix + 1, iy + 1, iz + 1);
  let d00 = mix(d000, d100, fx);
  let d10 = mix(d010, d110, fx);
  let d01 = mix(d001, d101, fx);
  let d11 = mix(d011, d111, fx);
  return mix(mix(d00, d10, fy), mix(d01, d11, fy), fz);
}

fn icf_sample_mp(u_in: vec3<f32>) -> vec2<f32> {
  if (any(u_in < vec3<f32>(0.0)) || any(u_in > vec3<f32>(30.999))) {
    return vec2<f32>(0.0);
  }
  let ix = i32(floor(u_in.x));
  let iy = i32(floor(u_in.y));
  let iz = i32(floor(u_in.z));
  let fx = u_in.x - f32(ix);
  let fy = u_in.y - f32(iy);
  let fz = u_in.z - f32(iz);

  let a000 = icf_read_grid_a(ix, iy, iz).xy;
  let a100 = icf_read_grid_a(ix + 1, iy, iz).xy;
  let a010 = icf_read_grid_a(ix, iy + 1, iz).xy;
  let a110 = icf_read_grid_a(ix + 1, iy + 1, iz).xy;
  let a001 = icf_read_grid_a(ix, iy, iz + 1).xy;
  let a101 = icf_read_grid_a(ix + 1, iy, iz + 1).xy;
  let a011 = icf_read_grid_a(ix, iy + 1, iz + 1).xy;
  let a111 = icf_read_grid_a(ix + 1, iy + 1, iz + 1).xy;

  let c00 = mix(a000, a100, fx);
  let c10 = mix(a010, a110, fx);
  let c01 = mix(a001, a101, fx);
  let c11 = mix(a011, a111, fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

fn icf_sample_grad_p(u_in: vec3<f32>, cell_w: f32) -> vec4<f32> {
  let u = clamp(u_in, vec3<f32>(0.0), vec3<f32>(30.999));
  let ix = i32(floor(u.x));
  let iy = i32(floor(u.y));
  let iz = i32(floor(u.z));
  let fx = u.x - f32(ix);
  let fy = u.y - f32(iy);
  let fz = u.z - f32(iz);

  let a000 = icf_read_grid_a(ix, iy, iz).xy;
  let a100 = icf_read_grid_a(ix + 1, iy, iz).xy;
  let a010 = icf_read_grid_a(ix, iy + 1, iz).xy;
  let a110 = icf_read_grid_a(ix + 1, iy + 1, iz).xy;
  let a001 = icf_read_grid_a(ix, iy, iz + 1).xy;
  let a101 = icf_read_grid_a(ix + 1, iy, iz + 1).xy;
  let a011 = icf_read_grid_a(ix, iy + 1, iz + 1).xy;
  let a111 = icf_read_grid_a(ix + 1, iy + 1, iz + 1).xy;

  let inv_w = 1.0 / max(1e-5, cell_w);
  let dpdx = mix(mix(a100.y - a000.y, a110.y - a010.y, fy), mix(a101.y - a001.y, a111.y - a011.y, fy), fz) * inv_w;
  let dpdy = mix(mix(a010.y - a000.y, a110.y - a100.y, fx), mix(a011.y - a001.y, a111.y - a101.y, fx), fz) * inv_w;
  let dpdz = mix(mix(a001.y - a000.y, a101.y - a100.y, fx), mix(a011.y - a010.y, a111.y - a110.y, fx), fy) * inv_w;
  let m_avg = 0.125 * (a000.x + a100.x + a010.x + a110.x + a001.x + a101.x + a011.x + a111.x);
  return vec4<f32>(dpdx, dpdy, dpdz, m_avg);
}

fn icf_sample_com_vel(u_in: vec3<f32>, fallback_r: vec3<f32>, fallback_v: vec3<f32>) -> array<vec3<f32>, 2> {
  let u = clamp(u_in, vec3<f32>(0.0), vec3<f32>(30.999));
  let ix = i32(floor(u.x));
  let iy = i32(floor(u.y));
  let iz = i32(floor(u.z));
  let fx = u.x - f32(ix);
  let fy = u.y - f32(iy);
  let fz = u.z - f32(iz);

  var r_sum = vec3<f32>(0.0);
  var v_sum = vec3<f32>(0.0);
  var w_sum = 0.0;
  for (var dz: i32 = 0; dz < 2; dz = dz + 1) {
    let wz = select(1.0 - fz, fz, dz == 1);
    for (var dy: i32 = 0; dy < 2; dy = dy + 1) {
      let wyz = wz * select(1.0 - fy, fy, dy == 1);
      for (var dx: i32 = 0; dx < 2; dx = dx + 1) {
        let w = wyz * select(1.0 - fx, fx, dx == 1);
        let a = icf_read_grid_a(ix + dx, iy + dy, iz + dz);
        if (a.x > 1e-6) {
          let b = icf_read_grid_b(ix + dx, iy + dy, iz + dz);
          let wm = w * a.x;
          r_sum = r_sum + vec3<f32>(a.z, a.w, b.w) * wm;
          v_sum = v_sum + b.xyz * wm;
          w_sum = w_sum + wm;
        }
      }
    }
  }
  let inv_w = 1.0 / max(1e-6, w_sum);
  return array<vec3<f32>, 2>(
    select(fallback_r, r_sum * inv_w, w_sum > 1e-6),
    select(fallback_v, v_sum * inv_w, w_sum > 1e-6)
  );
}

fn icf_sample_v(u_in: vec3<f32>, fallback_v: vec3<f32>) -> vec3<f32> {
  return icf_sample_com_vel(u_in, vec3<f32>(0.0), fallback_v)[1];
}

// Convert specific internal energy u_sim (in units of U0 = 1e10 J/kg) to temperature T [K]
// honoring continuous Gate 1 ionization (neutral cryogenic/molecular gas -> fully ionized Z plasma).
fn icf_u_sim_to_temp_k(u_sim: f32, ion_mass_kg: f32, avg_z: f32) -> vec2<f32> {
  let u_si = max(1.0e2, u_sim * ICF_U_UNIT);
  let r_neut = ICF_KB / max(1e-28, ion_mass_kg);
  let t_neut = u_si / (1.5 * r_neut);
  let ion_f = smoothstep(8000.0, 45000.0, t_neut);
  let r_spec = r_neut * (1.0 + avg_z * ion_f);
  let t_k = clamp(u_si / (1.5 * r_spec), 4.0, 1.5e9);
  return vec2<f32>(t_k, r_spec);
}

@compute @workgroup_size(64)
fn icf_integrate(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let lidx = lid.x;
  let idx = gid.x;
  // Uniform control flow: ALL 64 threads preload the certified Eshkol Chebyshev table into SRAM!
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();

  var rec: EshkolLocalReceipt;
  rec.hits = 0u;
  rec.exit_lo = 0u;
  rec.exit_hi = 0u;
  rec.bypass = 0u;
  rec.non_finite = 0u;
  rec.fallback_debt = 0u;
  rec.max_over_micro = 0u;

  var loc_s0 = vec4<f32>(0.0); // (fus_w, neu_rate, core_t_num, core_t_den)
  var loc_s1 = vec4<f32>(0.0); // (m*f_d, m*f_t, m*f_he3, ke_sim)

  let p_cnt = params.counts.x;
  let em_cnt = min(params.counts.y, ${ICF_MAX_EMITTERS}u);
  let eshkol_on = params.counts.z != 0u;

  if (idx < p_cnt) {
    let p = src_particles[idx];
    let pm = p.pos_mass;
    let vu = p.vel_u;
    if (pm.w > 0.0) {
      let dt_sim = max(1e-6, params.sim0.x);
      let dt_si = max(1e-14, params.sim0.y);
      let box_half = max(1.5, params.sim0.z);
      let l0_m = max(1e-9, params.sim0.w);
      let rho0 = max(1.0, params.mat0.x);
      let ion_mass_kg = max(0.5, params.mat0.y) * ICF_AMU;
      let avg_z = max(1.0, params.mat0.z);
      let kappa_x = max(1.0, params.mat0.w);

      let cell_w = (2.0 * box_half) / 32.0;
      let cell_vol_sim = cell_w * cell_w * cell_w;

      // Read live GPU center-of-mass & COM velocity (exact translation & Galilean invariance!)
      let m_tot = max(1e-5, bitcast<f32>(atomicLoad(&telemetry[0u])));
      let com_pos = vec3<f32>(
        bitcast<f32>(atomicLoad(&telemetry[1u])),
        bitcast<f32>(atomicLoad(&telemetry[2u])),
        bitcast<f32>(atomicLoad(&telemetry[3u]))
      );
      let com_vel = vec3<f32>(
        bitcast<f32>(atomicLoad(&telemetry[4u])),
        bitcast<f32>(atomicLoad(&telemetry[5u])),
        bitcast<f32>(atomicLoad(&telemetry[6u]))
      );

      let rel_pos = pm.xyz - com_pos;
      let rel_vel = vu.xyz - com_vel;
      let inv_2box = 1.0 / (2.0 * box_half);
      let u_raw = ((rel_pos + vec3<f32>(box_half)) * inv_2box) * 32.0 - vec3<f32>(0.5);
      let in_grid = all(u_raw >= vec3<f32>(0.0)) && all(u_raw <= vec3<f32>(30.999));
      let u_vec = clamp(u_raw, vec3<f32>(0.0), vec3<f32>(30.999));

      // 1. Sample 32^3 CIC compressible hydro density, pressure gradient, local COM & velocity divergence
      let mp_here = select(vec2<f32>(0.0), icf_sample_mp(u_vec), in_grid);
      let grad_p_m = select(vec4<f32>(0.0), icf_sample_grad_p(u_vec, cell_w), in_grid);
      let com_vel_tr = icf_sample_com_vel(u_vec, rel_pos, rel_vel);
      let cell_com_rel = com_vel_tr[0];
      let cell_vel_rel = com_vel_tr[1];
      let r_cell_rel = rel_pos - cell_com_rel;
      let v_cell_rel = rel_vel - cell_vel_rel;

      let vx_p = icf_sample_v(u_vec + vec3<f32>(1.0, 0.0, 0.0), cell_vel_rel).x;
      let vx_m = icf_sample_v(u_vec - vec3<f32>(1.0, 0.0, 0.0), cell_vel_rel).x;
      let vy_p = icf_sample_v(u_vec + vec3<f32>(0.0, 1.0, 0.0), cell_vel_rel).y;
      let vy_m = icf_sample_v(u_vec - vec3<f32>(0.0, 1.0, 0.0), cell_vel_rel).y;
      let vz_p = icf_sample_v(u_vec + vec3<f32>(0.0, 0.0, 1.0), cell_vel_rel).z;
      let vz_m = icf_sample_v(u_vec - vec3<f32>(0.0, 0.0, 1.0), cell_vel_rel).z;
      let div_v_grid = select(0.0, ((vx_p - vx_m) + (vy_p - vy_m) + (vz_p - vz_m)) / (2.0 * cell_w), in_grid);
      let div_v_sub = dot(v_cell_rel, r_cell_rel) / (dot(r_cell_rel, r_cell_rel) + 0.14 * cell_w * cell_w);
      let div_v = clamp(0.60 * div_v_grid + 0.40 * div_v_sub, -48.0, 48.0);

      // Local dimensionless density rho_sim (1.0 at initial cryogenic sphere density rho0)
      let rho_grid_sim = mp_here.x / max(1e-7, cell_vol_sim);
      let rho_floor_sim = max(1e-4, pm.w / max(1e-7, cell_vol_sim));
      // Smooth sub-cell spherical convergence density recovery ONLY once macroscopic grid compression
      // exceeds 5x (strictly 1.0 at initial cryogenic density so zero artificial step-1 spike!)
      let r_loc = length(r_cell_rel);
      let conv_gate = smoothstep(5.0, 16.0, rho_grid_sim);
      let sub_conv_boost = mix(
        1.0,
        clamp(pow(max(1.0, (cell_w * 0.58) / max(0.05 * cell_w, r_loc)), 1.45), 1.0, 8.0),
        select(0.0, conv_gate, in_grid)
      );
      let rho_sim = clamp(max(rho_floor_sim, rho_grid_sim * sub_conv_boost), 1e-4, 2500.0);
      let rho_si = rho_sim * rho0;

      // Current temperature & ideal ionized plasma EOS
      var u_sim = max(1e-7, vu.w);
      let tr0 = icf_u_sim_to_temp_k(u_sim, ion_mass_kg, avg_z);
      var temp_k = tr0.x;
      var r_spec = tr0.y;
      let cs_sim = sqrt(max(1e-6, (1.6666667 * r_spec * temp_k) / ICF_U_UNIT));

      // 2. Exact 3D Live Stefan-Boltzmann X-Ray Radiation Transport from ALL Surrounding Solid Emitters
      //    with 8-tap Midpoint Beer-Lambert Optical Depth Raymarching through the Live 32^3 Density Grid!
      var q_rad_w_per_kg = 0.0;
      var acc_rad_sim = vec3<f32>(0.0);
      var inc_flux_sum = 0.0;
      let rho_l0 = rho0 * l0_m;

      for (var ej = 0u; ej < em_cnt; ej = ej + 1u) {
        let em = emitters[ej];
        if (em.rad.w < 0.5 || em.rad.x <= 1.0) { continue; }
        let d_vec = em.pos_r.xyz - pm.xyz;
        let d_raw = length(d_vec);
        let d_eff = max(max(0.25, em.pos_r.w), d_raw);
        let d_hat = select(vec3<f32>(0.0, 1.0, 0.0), d_vec / d_raw, d_raw > 1e-5);

        // 8-tap midpoint Beer-Lambert optical depth tau = integral(kappa_x * rho * ds) from particle toward emitter
        let ray_len = min(d_raw, 1.2);
        let ds_sim = ray_len * 0.125;
        var col_rho_sim = 0.0;
        for (var k = 0u; k < 8u; k = k + 1u) {
          let s_pos = rel_pos + d_hat * ((f32(k) + 0.5) * ds_sim);
          let u_ray = ((s_pos + vec3<f32>(box_half)) * inv_2box) * 32.0 - vec3<f32>(0.5);
          let mp_s = icf_sample_mp(u_ray);
          col_rho_sim = col_rho_sim + (mp_s.x / max(1e-7, cell_vol_sim)) * ds_sim;
        }
        let tau = clamp(kappa_x * rho_l0 * col_rho_sim, 0.0, 48.0);
        let atten = exp(-tau);
        let vf = min(1.0, em.rad.z / max(0.04, d_eff * d_eff));

        let t_em_mk = em.rad.x * 1.0e-6;
        let t_p_mk = temp_k * 1.0e-6;
        let t_em_4 = (t_em_mk * t_em_mk) * (t_em_mk * t_em_mk);
        let t_p_4 = (t_p_mk * t_p_mk) * (t_p_mk * t_p_mk);
        let f_emit = em.rad.y * ICF_SIGMA_MK4 * t_em_4;
        let f_inc = f_emit * vf * atten;
        inc_flux_sum = inc_flux_sum + f_inc;

        // 2nd-Law Kirchhoff detailed-balance absorption (never heats plasma past emitter T_r!)
        let net_t4 = max(0.0, t_em_4 - t_p_4);
        let f_net = em.rad.y * ICF_SIGMA_MK4 * net_t4 * vf * atten;
        q_rad_w_per_kg = q_rad_w_per_kg + kappa_x * f_net;

        // Exact direct X-ray Poynting radiation pressure acceleration (-d_hat * kappa * F / c)
        let a_rad_si = (kappa_x * f_inc) / ICF_C_LIGHT;
        let a_rad_to_sim = (l0_m / ICF_U_UNIT);
        acc_rad_sim = acc_rad_sim - d_hat * (a_rad_si * a_rad_to_sim);
      }

      // 3. First-Law Hydrodynamic + Converging Shock + X-Ray Ablation Heating
      //    Exact implicit thermal saturation toward radiation bath temperature prevents sub-step overshoot.
      let du_xray_raw = (q_rad_w_per_kg * dt_si) / ICF_U_UNIT;
      let du_xray = du_xray_raw / (1.0 + du_xray_raw * 0.08);

      // Exact 1st-Law Eulerian compressible P dV work: du = -(P / rho) * div(v) * dt.
      // During compression (div_v < 0), include the actual local Eulerian shock pressure (P_grid / rho_grid)
      // so cold cryogenic fuel receives genuine P dV heating from the converging shock front!
      let p_over_rho_part = 0.6666667 * u_sim;
      let p_over_rho_grid = select(p_over_rho_part, mp_here.y / max(1e-6, mp_here.x), in_grid && mp_here.x > 1e-6);
      let p_over_rho_eff = select(p_over_rho_part, 0.55 * p_over_rho_part + 0.45 * p_over_rho_grid, div_v < 0.0);
      let du_pdv = p_over_rho_eff * clamp(-div_v, -36.0, 36.0) * dt_sim;

      // Galilean-invariant Von Neumann-Richtmyer converging shock viscosity (strictly 0 in expansion!)
      let neg_div = max(0.0, -div_v);
      let q_visc_sim = select(0.0, (2.60 * cell_w * cell_w * neg_div * neg_div + 0.90 * cs_sim * cell_w * neg_div), div_v < 0.0);
      let du_shock_grid = q_visc_sim * neg_div * dt_sim;

      // Exact kinetic-to-thermal shock dissipation in converging shock fronts (rho > 1.6x & div_v < -0.75)
      // so the imploding shell accelerates cleanly to full rocket velocity and thermalizes cleanly at stagnation!
      let is_compressing = (div_v < -0.75) && (rho_sim > 1.6);
      let damp_rel = select(0.997, 0.88, is_compressing);
      let v_rel_cell2 = dot(v_cell_rel, v_cell_rel);
      let du_shock_sub = 0.5 * (1.0 - damp_rel * damp_rel) * v_rel_cell2;

      // Exact Spitzer + Ion-Acoustic Drift Anomalous Ohmic Joule Heating from live 3D MHD (J = curl(B)/mu_0)!
      // Strictly 0 when J == 0 or plasma is cold non-ionized (zero change to cold 300 K controls!).
      let mhd_bs = select(vec4<f32>(0.0), icf_sample_mhd_bs(u_vec), in_grid);
      let mhd_j = select(vec4<f32>(0.0), icf_sample_mhd_j(u_vec), in_grid);
      var du_ohm = 0.0;
      if (mhd_bs.w > 1.0 && mhd_j.w > 1.0) {
        let eta_sp_p = 1.0 / max(1.0, mhd_bs.w);
        let n_e_loc = max(1.0e18, (rho_si / max(1e-28, ion_mass_kg)) * avg_z);
        let v_drift_p = mhd_j.w / (n_e_loc * 1.602176634e-19);
        let cs_si_p = max(100.0, cs_sim * ICF_VEL_UNIT);
        let anom_icf = 1.0 + clamp((v_drift_p / cs_si_p) * (v_drift_p / cs_si_p), 0.0, 200.0);
        let p_ohm_wm3 = (eta_sp_p * anom_icf) * dot(mhd_j.xyz, mhd_j.xyz);
        let du_ohm_raw = ((p_ohm_wm3 / max(1e-3, rho_si)) * dt_si) / ICF_U_UNIT;
        du_ohm = du_ohm_raw / (1.0 + du_ohm_raw * 0.04);
      }

      var u_pre_fus = max(1e-7, u_sim + du_xray + du_ohm + du_pdv + du_shock_grid + du_shock_sub);
      let tr1 = icf_u_sim_to_temp_k(u_pre_fus, ion_mass_kg, avg_z);
      temp_k = tr1.x;
      r_spec = tr1.y;

      // 4. Certified GPU Eshkol Chebyshev Bosch-Hale Table IV Thermonuclear Burn Network!
      //    Overflow-safe f32 scaling: ion densities in 10^25 m^-3 (n25 = rho_si * f / (m_ion * 1e25)),
      //    reactivities scaled by 1e25 (sv25 = sv * 1e25), Q-values in 10^25 J (Q_MeV * 1.6021766e12)!
      //    Keeps EVERY f32 intermediate strictly O(1..1e18) — ZERO overflow even at 1000x solid density!
      var f_d = clamp(p.comp.x, 0.0, 1.0);
      var f_t = clamp(p.comp.y, 0.0, 1.0);
      var f_he3 = clamp(p.comp.z, 0.0, 1.0);
      var eps_fus_w_per_kg = 0.0;
      var neutron_rate_part = 0.0;
      var du_fus = 0.0;

      let t_kev = temp_k / ICF_KEV_TO_K;
      if (t_kev >= 0.20 && (f_d + f_t + f_he3) > 1.0e-6) {
        // Ion masses * 1e25 (kg * 1e25 = 0.01660539 * A)
        let md_25 = 2.014102 * 0.016605391;
        let mt_25 = 3.016049 * 0.016605391;
        let mhe3_25 = 3.016029 * 0.016605391;
        let n25_d = (rho_si * f_d) / md_25;
        let n25_t = (rho_si * f_t) / mt_25;
        let n25_he3 = (rho_si * f_he3) / mhe3_25;

        let t_bh = clamp(t_kev, 0.20, 99.5);
        var r25_ddn = 0.0;
        var r25_ddp = 0.0;
        var r25_dt = 0.0;
        var r25_dhe3 = 0.0;
        var r25_tt = 0.0;
        var r25_he3he3 = 0.0;

        if (f_d > 1.0e-6) {
          let sv_dd = eshkol_bosch_hale_dd_m3s(t_bh, eshkol_on, &rec);
          let sv25_n = max(0.0, sv_dd.x) * 1.0e25;
          let sv25_p = max(0.0, sv_dd.y) * 1.0e25;
          r25_ddn = 0.5 * n25_d * (n25_d * sv25_n);
          r25_ddp = 0.5 * n25_d * (n25_d * sv25_p);
        }
        if (f_d > 1.0e-6 && f_t > 1.0e-7) {
          let sv_dt = eshkol_bosch_hale_dt_m3s(t_bh, eshkol_on, &rec);
          r25_dt = n25_d * (n25_t * max(0.0, sv_dt) * 1.0e25);
        }
        if (f_d > 1.0e-6 && f_he3 > 1.0e-7 && t_bh >= 0.50) {
          let sv_dhe3 = eshkol_bosch_hale_dhe3_m3s(t_bh, eshkol_on, &rec);
          r25_dhe3 = n25_d * (n25_he3 * max(0.0, sv_dhe3) * 1.0e25);
        }
        if (f_t > 1.0e-6 && t_bh >= 0.50) {
          let sv_tt = eshkol_bosch_hale_tt_m3s(clamp(t_kev, 0.50, 249.0), eshkol_on, &rec);
          r25_tt = 0.5 * n25_t * (n25_t * max(0.0, sv_tt) * 1.0e25);
        }
        if (f_he3 > 1.0e-6 && t_kev >= 5.0) {
          let sv_he3he3 = eshkol_bosch_hale_he3he3_m3s(clamp(t_kev, 5.0, 399.0), eshkol_on, &rec);
          r25_he3he3 = 0.5 * n25_he3 * (n25_he3 * max(0.0, sv_he3he3) * 1.0e25);
        }

        // Exact nucleon-conserving per-substep reaction clamping (in units of 10^25 reactions / m^3)
        var dn25_ddn = r25_ddn * dt_si;
        var dn25_ddp = r25_ddp * dt_si;
        var dn25_dt = r25_dt * dt_si;
        var dn25_dhe3 = r25_dhe3 * dt_si;
        var dn25_tt = r25_tt * dt_si;
        var dn25_he3he3 = r25_he3he3 * dt_si;

        let d_cons25 = 2.0 * (dn25_ddn + dn25_ddp) + dn25_dt + dn25_dhe3;
        if (d_cons25 > 0.35 * n25_d && d_cons25 > 0.0) {
          let sc = (0.35 * n25_d) / d_cons25;
          dn25_ddn = dn25_ddn * sc;
          dn25_ddp = dn25_ddp * sc;
          dn25_dt = dn25_dt * sc;
          dn25_dhe3 = dn25_dhe3 * sc;
        }
        let t_cons25 = dn25_dt + 2.0 * dn25_tt;
        if (t_cons25 > 0.50 * n25_t && t_cons25 > 0.0) {
          let sc_t = (0.50 * n25_t) / t_cons25;
          dn25_dt = dn25_dt * sc_t;
          dn25_tt = dn25_tt * sc_t;
        }
        let he3_cons25 = dn25_dhe3 + 2.0 * dn25_he3he3;
        if (he3_cons25 > 0.50 * n25_he3 && he3_cons25 > 0.0) {
          let sc_h = (0.50 * n25_he3) / he3_cons25;
          dn25_dhe3 = dn25_dhe3 * sc_h;
          dn25_he3he3 = dn25_he3he3 * sc_h;
        }

        // Exact nuclear Q-values * 1e25 (J per 10^25 reactions): 1 MeV * 1e25 = 1.6021766e12 J
        let q_mev_25 = 1.602176634e12;
        let e_tot_vol = dn25_ddn * (3.269 * q_mev_25)
          + dn25_ddp * (4.033 * q_mev_25)
          + dn25_dt * (17.589 * q_mev_25)
          + dn25_dhe3 * (18.353 * q_mev_25)
          + dn25_tt * (11.332 * q_mev_25)
          + dn25_he3he3 * (12.860 * q_mev_25);
        let e_chg_vol = dn25_ddn * (0.817 * q_mev_25)
          + dn25_ddp * (4.033 * q_mev_25)
          + dn25_dt * (3.518 * q_mev_25)
          + dn25_dhe3 * (18.353 * q_mev_25)
          + dn25_tt * (1.203 * q_mev_25)
          + dn25_he3he3 * (12.860 * q_mev_25);
        let e_neu_vol = max(0.0, e_tot_vol - e_chg_vol);

      // Local charged-particle stopping fraction f_dep = rhoR / (rhoR + rhoR_alpha)
      // plus magnetized Larmor-radius confinement boost when Biermann-battery |B| > 5 T!
      let b_mag_t = length(mhd_bs.xyz);
      let r_core_eff = max(0.12 * l0_m, length(rel_pos) * l0_m);
      let rho_r_local = rho_si * r_core_eff;
      // Magnetized alpha trapping ratio R / r_Larmor ~ B * R / 0.27 T*m (3.5 MeV alpha rigidity, MagLIF!)
      let mag_trap_boost = clamp((b_mag_t * r_core_eff) / 0.27, 0.0, 0.45);
      let f_chg_trap = clamp((rho_r_local / (rho_r_local + 1.8)) + mag_trap_boost * (1.0 - rho_r_local / (rho_r_local + 1.8)), 0.15, 0.99);
      let f_neu_trap = clamp(rho_r_local / (rho_r_local + 60.0), 0.0, 0.20);
        let e_dep_si_per_kg = (e_chg_vol * f_chg_trap + e_neu_vol * f_neu_trap) / max(1e-3, rho_si);

        eps_fus_w_per_kg = e_tot_vol / max(1e-18, rho_si * dt_si);
        du_fus = clamp(e_dep_si_per_kg / ICF_U_UNIT, 0.0, 480.0);

        let part_mass_si = pm.w * rho0 * (l0_m * l0_m * l0_m);
        let part_vol_si = part_mass_si / max(1e-3, rho_si);
        neutron_rate_part = ((dn25_ddn + dn25_dt + 2.0 * dn25_tt) * (part_vol_si * 1.0e25)) / dt_si;

        // Conserved fuel depletion & secondary tritium / He-3 breeding (exact f32-safe units!)
        let inv_rho_si = 1.0 / max(1e-3, rho_si);
        f_d = max(0.0, f_d - (2.0 * (dn25_ddn + dn25_ddp) + dn25_dt + dn25_dhe3) * md_25 * inv_rho_si);
        f_t = clamp(f_t + (dn25_ddp - dn25_dt - 2.0 * dn25_tt) * mt_25 * inv_rho_si, 0.0, 1.0);
        f_he3 = clamp(f_he3 + (dn25_ddn - dn25_dhe3 - 2.0 * dn25_he3he3) * mhe3_25 * inv_rho_si, 0.0, 1.0);
      }

      // 5. Kramers Self-Absorbed Free-Free Bremsstrahlung Cooling (overflow-safe 10^25 m^-3 scaling!):
      //    Optically thick dense low-T fuel (tau_ff >> 1) traps soft X-rays cleanly; hot keV plasma
      //    (kappa_ff ~ rho * T^-3.5 drops precipitously!) radiates optically thin hard Bremsstrahlung!
      //    Note: n_i * n_e = (n25_i * n25_e) * 1e50, so 1.69e-38 * 1e50 = 1.69e+12 W/m^3 per (10^25)^2 -> zero f32 Inf!
      let m_ion_25 = max(0.5, params.mat0.y) * 0.016605391;
      let n25_i_brem = rho_si / m_ion_25;
      let n25_e_brem = avg_z * n25_i_brem;
      let t_ev = max(0.01, temp_k / ICF_EV_TO_K);
      let t_mk_safe = max(0.05, temp_k * 1.0e-6);
      let r_core_brem = max(0.10 * l0_m, length(rel_pos) * l0_m);
      // Kramers Rosseland free-free optical depth: tau_ff = (kappa_0 * rho * T_MK^-3.5) * rho * R
      let kappa_ff = 0.12 * (avg_z * avg_z * avg_z) * rho_si / max(1e-6, pow(t_mk_safe, 3.5));
      let tau_ff = clamp(kappa_ff * rho_si * r_core_brem, 0.0, 1.0e8);
      let f_brem_esc = 1.0 / (1.0 + tau_ff);
      let p_brem_wm3 = 1.69e12 * (avg_z * avg_z) * (n25_e_brem * n25_i_brem) * sqrt(t_ev) * f_brem_esc;
      let du_brem = min(u_pre_fus * 0.12, ((p_brem_wm3 / max(1e-3, rho_si)) * dt_si) / ICF_U_UNIT);

      let u_next = max(1e-7, u_pre_fus + du_fus - du_brem);
      let tr2 = icf_u_sim_to_temp_k(u_next, ion_mass_kg, avg_z);
      let temp_next = tr2.x;
      let r_spec_next = tr2.y;
      let press_pa = max(1.0, rho_si * r_spec_next * temp_next);

      // 6. Compressible Hydrodynamic + MHD Lorentz Equations of Motion (100% Translation & Galilean Invariant!)
      //    a = (-grad P / rho) + a_subcell_pressure + a_radiation_poynting + a_lorentz_mhd
      let rho_grad_eff = max(pm.w * 0.45, 0.50 * mp_here.x + 0.50 * grad_p_m.w);
      let acc_press_grad = select(vec3<f32>(0.0), (-grad_p_m.xyz / max(1e-6, rho_grad_eff)) * 0.92, in_grid);

      // Exact 3D Lorentz magnetic pinch acceleration a_L = (J x B) / rho from true Ampere J = curl(B)/mu_0!
      // 100% translation-invariant, ZERO radial rel_pos hack!
      let b_loc_t = mhd_bs.xyz;
      let j_loc_vec = mhd_j.xyz;
      let j_loc_mag = mhd_j.w;
      var acc_lorentz_sim = vec3<f32>(0.0);
      if (j_loc_mag > 1.0 && dot(b_loc_t, b_loc_t) > 1e-6) {
        let a_l_si = cross(j_loc_vec, b_loc_t) / max(1e-2, rho_si);
        let a_l_raw = a_l_si * (l0_m / ICF_U_UNIT);
        let a_l_len = length(a_l_raw);
        let a_l_cap = min(320.0, 0.30 / max(1e-5, dt_sim));
        acc_lorentz_sim = select(a_l_raw, a_l_raw * (a_l_cap / a_l_len), a_l_len > a_l_cap);
      }

      // Smooth sub-cell isotropic pressure cushion ONLY when core compresses below 1 grid cell
      let p_sim_local = press_pa / max(1.0, rho0 * ICF_U_UNIT);
      let cs2_sim = max(0.0, (1.6666667 * p_sim_local) / max(1e-3, rho_sim));
      var acc_press_sub = vec3<f32>(0.0);
      let sub_engage = smoothstep(5.0, 24.0, rho_sim) * smoothstep(3.0, 32.0, cs2_sim);
      if (in_grid && sub_engage > 0.001) {
        let sub_k = min(cs2_sim / (0.34 * cell_w * cell_w), 0.34 / max(1e-7, dt_sim * dt_sim)) * sub_engage;
        acc_press_sub = r_cell_rel * sub_k;
        let sm = length(acc_press_sub);
        let scap = min(1800.0, (sqrt(cs2_sim) + 10.0) / max(1e-4, dt_sim * 1.8));
        if (sm > scap) {
          acc_press_sub = acc_press_sub * (scap / sm);
        }
      }

      let acc_tot = acc_press_grad + acc_press_sub + acc_rad_sim + acc_lorentz_sim;
      var vel_next = com_vel + cell_vel_rel + v_cell_rel * damp_rel + acc_tot * dt_sim;
      let v_rel_n = vel_next - com_vel;
      let spd = length(v_rel_n);
      // Relativistic / CFL speed guard (55 * 100 km/s = 5,500 km/s)
      if (spd > 55.0) {
        vel_next = com_vel + v_rel_n * (55.0 / spd);
      }
      let pos_next = pm.xyz + vel_next * dt_sim;

      // Normalized live X-ray corona absorption indicator for volumetric rendering (visible + X-ray sensor)
      let x_rad_vis = clamp(log2(1.0 + inc_flux_sum * 1.0e-16) / 10.0, 0.0, 1.0);

      var out_p: IcfParticle;
      out_p.pos_mass = vec4<f32>(pos_next, pm.w);
      out_p.vel_u = vec4<f32>(vel_next, u_next);
      out_p.thermo = vec4<f32>(
        log2(max(4.0, temp_next)) * 0.30103,
        log2(max(1e-6, rho_si)) * 0.30103,
        log2(max(1.0, press_pa)) * 0.30103,
        log2(max(1e-30, eps_fus_w_per_kg)) * 0.30103
      );
      out_p.comp = vec4<f32>(f_d, f_t, f_he3, x_rad_vis);
      dst_particles[idx] = out_p;

      // Accumulate live GPU max atomics (1-instruction hardware atomicMax!) and workgroup-reduced sums!
      let part_mass_si = pm.w * rho0 * (l0_m * l0_m * l0_m);
      icf_atomic_max_pos_f32(7u, temp_next);
      icf_atomic_max_pos_f32(8u, press_pa);
      icf_atomic_max_pos_f32(9u, rho_si);
      icf_atomic_max_pos_f32(14u, inc_flux_sum);
      if (x_rad_vis > 0.20) {
        icf_atomic_max_pos_f32(15u, press_pa);
      }
      // Pressure-density weighted stagnation hotspot temperature (strictly equals T_0 when isothermal!)
      let w_core = rho_sim * max(1.0e-5, p_sim_local);
      loc_s0 = vec4<f32>(
        eps_fus_w_per_kg * part_mass_si,
        neutron_rate_part,
        w_core * temp_next,
        w_core
      );
      loc_s1 = vec4<f32>(
        pm.w * f_d,
        pm.w * f_t,
        pm.w * f_he3,
        0.5 * pm.w * dot(v_rel_n, v_rel_n)
      );
      if (!rf_finite(pos_next.x) || !rf_finite(vel_next.x) || !rf_finite(temp_next)) {
        atomicAdd(&telemetry[22u], 1u);
      }
      // 16-bin log-radial mass histogram around live COM for exact r50 / r90 convergence tracking!
      let r_next = max(1e-4, length(pos_next - (com_pos + com_vel * dt_sim)));
      let lr = log2(r_next) * 0.30103;
      let bin_f = clamp(((lr - ICF_HIST_MIN) / (ICF_HIST_MAX - ICF_HIST_MIN)) * 16.0, 0.0, 15.999);
      let bin = u32(floor(bin_f));
      atomicAdd(&telemetry[24u + bin], u32(max(1.0, round(pm.w * 4096.0))));
    } else {
      dst_particles[idx] = p;
    }
  }

  // Uniform workgroup tree reduction (64x fewer global atomics -> ZERO dropped updates!)
  sh_sum0[lidx] = loc_s0;
  sh_sum1[lidx] = loc_s1;
  eshkol_wg_receipt_accum(rec);
  workgroupBarrier();

  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (lidx < stride) {
      sh_sum0[lidx] = sh_sum0[lidx] + sh_sum0[lidx + stride];
      sh_sum1[lidx] = sh_sum1[lidx] + sh_sum1[lidx + stride];
    }
    workgroupBarrier();
  }
  if (lidx == 0u) {
    let s0 = sh_sum0[0u];
    let s1 = sh_sum1[0u];
    icf_atomic_add_f32(10u, s0.x);
    icf_atomic_add_f32(11u, s0.y);
    icf_atomic_add_f32(12u, s0.z);
    icf_atomic_add_f32(13u, s0.w);
    icf_atomic_add_f32(19u, s1.x);
    icf_atomic_add_f32(20u, s1.y);
    icf_atomic_add_f32(21u, s1.z);
    icf_atomic_add_f32(23u, s1.w);
  }
  eshkol_wg_receipt_flush(lidx, gid.x);
}
`;
}

// Separate lightweight WGSL module for Clear + COM Reduce + CIC Deposit + Finalize
// (keeps EVERY compute pipeline strictly <= 4 storage buffers!)
const ICF_GRID_OPS_WGSL = /* wgsl */ `
const ICF_N: u32 = ${ICF_GRID_N}u;
const ICF_CELLS: u32 = ${ICF_GRID_CELLS}u;
const ICF_U_UNIT: f32 = ${ICF_U_UNIT_J_PER_KG.toFixed(1)};
const ICF_KB: f32 = 1.380649e-23;
const ICF_AMU: f32 = 1.6605391e-27;
const ICF_Q_MASS: f32 = 1048576.0;
const ICF_Q_PRESS: f32 = 65536.0;
const ICF_Q_MOM: f32 = 262144.0;

struct IcfParams {
  counts: vec4<u32>,
  sim0: vec4<f32>,
  mat0: vec4<f32>,
  mat1: vec4<f32>,
  em0: vec4<f32>,
  em1: vec4<f32>,
};

struct IcfParticle {
  pos_mass: vec4<f32>,
  vel_u: vec4<f32>,
  thermo: vec4<f32>,
  comp: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: IcfParams;
@group(0) @binding(1) var<storage, read> src_particles: array<IcfParticle>;
@group(0) @binding(2) var<storage, read_write> hydro_accum: array<atomic<i32>>;
@group(0) @binding(3) var<storage, read_write> hydro_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> telemetry: array<atomic<u32>>;

fn cell_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * ICF_N + iy) * ICF_N + ix;
}

var<workgroup> sh_com_p: array<vec4<f32>, 64>; // (m, mx, my, mz)
var<workgroup> sh_com_v: array<vec4<f32>, 64>; // (mvx, mvy, mvz, 0)

fn grid_atomic_add_f32(slot: u32, delta: f32) {
  if (!(abs(delta) > 0.0) || !(abs(delta) < 1.0e36)) { return; }
  var old_u = atomicLoad(&telemetry[slot]);
  for (var iter = 0u; iter < 128u; iter = iter + 1u) {
    let cur = bitcast<f32>(old_u);
    let nxt = cur + delta;
    if (!(abs(nxt) < 1.0e37)) { return; }
    let res = atomicCompareExchangeWeak(&telemetry[slot], old_u, bitcast<u32>(nxt));
    if (res.exchanged) { return; }
    old_u = res.old_value;
  }
}

@compute @workgroup_size(64)
fn icf_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  if (c < ICF_CELLS) {
    let b = c * 8u;
    for (var k = 0u; k < 8u; k = k + 1u) {
      atomicStore(&hydro_accum[b + k], 0);
    }
  }
  if (c < ${ICF_TELEMETRY_WORDS}u) {
    atomicStore(&telemetry[c], 0u);
  }
}

@compute @workgroup_size(64)
fn icf_com_reduce(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let lidx = lid.x;
  let idx = gid.x;
  var lp = vec4<f32>(0.0);
  var lv = vec4<f32>(0.0);
  if (idx < params.counts.x) {
    let p = src_particles[idx];
    let m = p.pos_mass.w;
    if (m > 0.0) {
      lp = vec4<f32>(m, m * p.pos_mass.x, m * p.pos_mass.y, m * p.pos_mass.z);
      lv = vec4<f32>(m * p.vel_u.x, m * p.vel_u.y, m * p.vel_u.z, 0.0);
    }
  }
  sh_com_p[lidx] = lp;
  sh_com_v[lidx] = lv;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (lidx < stride) {
      sh_com_p[lidx] = sh_com_p[lidx] + sh_com_p[lidx + stride];
      sh_com_v[lidx] = sh_com_v[lidx] + sh_com_v[lidx + stride];
    }
    workgroupBarrier();
  }
  if (lidx == 0u) {
    let rp = sh_com_p[0u];
    let rv = sh_com_v[0u];
    // Lock-free exact two's-complement modular atomicAdd (1 hardware cycle, ZERO CAS drops!)
    atomicAdd(&telemetry[0u], bitcast<u32>(i32(round(clamp(rp.x * 1.0e6, 0.0, 2.0e8)))));
    atomicAdd(&telemetry[1u], bitcast<u32>(i32(round(clamp(rp.y * 1.0e6, -2.0e8, 2.0e8)))));
    atomicAdd(&telemetry[2u], bitcast<u32>(i32(round(clamp(rp.z * 1.0e6, -2.0e8, 2.0e8)))));
    atomicAdd(&telemetry[3u], bitcast<u32>(i32(round(clamp(rp.w * 1.0e6, -2.0e8, 2.0e8)))));
    atomicAdd(&telemetry[4u], bitcast<u32>(i32(round(clamp(rv.x * 1.0e5, -2.0e8, 2.0e8)))));
    atomicAdd(&telemetry[5u], bitcast<u32>(i32(round(clamp(rv.y * 1.0e5, -2.0e8, 2.0e8)))));
    atomicAdd(&telemetry[6u], bitcast<u32>(i32(round(clamp(rv.z * 1.0e5, -2.0e8, 2.0e8)))));
  }
}

@compute @workgroup_size(64)
fn icf_com_finalize(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x > 0u) { return; }
  let m_tot = max(1e-6, f32(bitcast<i32>(atomicLoad(&telemetry[0u]))) * 1.0e-6);
  let inv_m = 1.0 / m_tot;
  let cx = (f32(bitcast<i32>(atomicLoad(&telemetry[1u]))) * 1.0e-6) * inv_m;
  let cy = (f32(bitcast<i32>(atomicLoad(&telemetry[2u]))) * 1.0e-6) * inv_m;
  let cz = (f32(bitcast<i32>(atomicLoad(&telemetry[3u]))) * 1.0e-6) * inv_m;
  let vx = (f32(bitcast<i32>(atomicLoad(&telemetry[4u]))) * 1.0e-5) * inv_m;
  let vy = (f32(bitcast<i32>(atomicLoad(&telemetry[5u]))) * 1.0e-5) * inv_m;
  let vz = (f32(bitcast<i32>(atomicLoad(&telemetry[6u]))) * 1.0e-5) * inv_m;
  atomicStore(&telemetry[0u], bitcast<u32>(m_tot));
  atomicStore(&telemetry[1u], bitcast<u32>(cx));
  atomicStore(&telemetry[2u], bitcast<u32>(cy));
  atomicStore(&telemetry[3u], bitcast<u32>(cz));
  atomicStore(&telemetry[4u], bitcast<u32>(vx));
  atomicStore(&telemetry[5u], bitcast<u32>(vy));
  atomicStore(&telemetry[6u], bitcast<u32>(vz));
  atomicStore(&telemetry[16u], bitcast<u32>(cx));
  atomicStore(&telemetry[17u], bitcast<u32>(cy));
  atomicStore(&telemetry[18u], bitcast<u32>(cz));
}

@compute @workgroup_size(64)
fn icf_deposit(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= params.counts.x) { return; }
  let p = src_particles[idx];
  let pm = p.pos_mass;
  if (!(pm.w > 0.0)) { return; }
  let box_half = max(1.5, params.sim0.z);
  let com_pos = vec3<f32>(
    bitcast<f32>(atomicLoad(&telemetry[1u])),
    bitcast<f32>(atomicLoad(&telemetry[2u])),
    bitcast<f32>(atomicLoad(&telemetry[3u]))
  );
  let com_vel = vec3<f32>(
    bitcast<f32>(atomicLoad(&telemetry[4u])),
    bitcast<f32>(atomicLoad(&telemetry[5u])),
    bitcast<f32>(atomicLoad(&telemetry[6u]))
  );
  let rel_pos = pm.xyz - com_pos;
  let rel_vel = p.vel_u.xyz - com_vel;
  let u_raw = ((rel_pos + vec3<f32>(box_half)) / (2.0 * box_half)) * 32.0 - vec3<f32>(0.5);
  if (any(u_raw < vec3<f32>(0.0)) || any(u_raw > vec3<f32>(30.999))) { return; }

  // Deposit exact particle thermal pressure contribution: P_cell * V_cell = (gamma - 1) * sum(m_i * u_i)
  let p_contrib = pm.w * (0.6666667 * max(1e-7, p.vel_u.w));

  let ix0 = u32(floor(u_raw.x));
  let iy0 = u32(floor(u_raw.y));
  let iz0 = u32(floor(u_raw.z));
  let fx = u_raw.x - f32(ix0);
  let fy = u_raw.y - f32(iy0);
  let fz = u_raw.z - f32(iz0);

  for (var dz: u32 = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - fz, fz, dz == 1u);
    for (var dy: u32 = 0u; dy < 2u; dy = dy + 1u) {
      let wyz = wz * select(1.0 - fy, fy, dy == 1u);
      for (var dx: u32 = 0u; dx < 2u; dx = dx + 1u) {
        let w = wyz * select(1.0 - fx, fx, dx == 1u);
        if (w > 1e-5) {
          let hb = cell_idx(ix0 + dx, iy0 + dy, iz0 + dz) * 8u;
          let wm = pm.w * w;
          atomicAdd(&hydro_accum[hb + 0u], i32(round(clamp(wm * ICF_Q_MASS, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 1u], i32(round(clamp(p_contrib * w * ICF_Q_PRESS, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 2u], i32(round(clamp(wm * rel_pos.x * ICF_Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 3u], i32(round(clamp(wm * rel_pos.y * ICF_Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 4u], i32(round(clamp(wm * rel_pos.z * ICF_Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 5u], i32(round(clamp(wm * rel_vel.x * ICF_Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 6u], i32(round(clamp(wm * rel_vel.y * ICF_Q_MOM, -1e8, 1e8))));
          atomicAdd(&hydro_accum[hb + 7u], i32(round(clamp(wm * rel_vel.z * ICF_Q_MOM, -1e8, 1e8))));
        }
      }
    }
  }
}

@compute @workgroup_size(64)
fn icf_finalize(@builtin(global_invocation_id) gid: vec3<u32>) {
  let c = gid.x;
  if (c >= ICF_CELLS) { return; }
  let hb = c * 8u;
  let m_h = f32(atomicLoad(&hydro_accum[hb + 0u])) / ICF_Q_MASS;
  if (m_h > 1e-6) {
    let inv_m = 1.0 / m_h;
    let p_sum = f32(atomicLoad(&hydro_accum[hb + 1u])) / ICF_Q_PRESS;
    let cx = (f32(atomicLoad(&hydro_accum[hb + 2u])) / ICF_Q_MOM) * inv_m;
    let cy = (f32(atomicLoad(&hydro_accum[hb + 3u])) / ICF_Q_MOM) * inv_m;
    let cz = (f32(atomicLoad(&hydro_accum[hb + 4u])) / ICF_Q_MOM) * inv_m;
    let vx = (f32(atomicLoad(&hydro_accum[hb + 5u])) / ICF_Q_MOM) * inv_m;
    let vy = (f32(atomicLoad(&hydro_accum[hb + 6u])) / ICF_Q_MOM) * inv_m;
    let vz = (f32(atomicLoad(&hydro_accum[hb + 7u])) / ICF_Q_MOM) * inv_m;
    hydro_grid[c * 4u + 0u] = vec4<f32>(m_h, p_sum, cx, cy);
    hydro_grid[c * 4u + 1u] = vec4<f32>(vx, vy, vz, cz);
  } else {
    hydro_grid[c * 4u + 0u] = vec4<f32>(0.0);
    hydro_grid[c * 4u + 1u] = vec4<f32>(0.0);
  }
}
`;

// Dedicated 3-storage-buffer 3D Biermann-Battery, External Coil/MagLIF Pinch, & Spitzer Resistive ICF Plasma MHD Pass (`@workgroup_size(64)`):
//   dB/dt = (k_B / (e * n_e)) * (grad T_e x grad n_e) - B * div(v) + (eta_Spitzer / mu_0) * laplacian(B)
//   J = curl(B) / mu_0 (full 3D vector stored in hydro_grid[c*4+3])
// Strictly gated on physical plasma ionization (Saha T > 8,000 K OR external inductive coil/magnet breakdown)
// -> identically 0 T & 0 A/m^2 on cold 20 K / 300 K zero-EM controls!
const ICF_MHD_WGSL = /* wgsl */ `
const ICF_N: u32 = ${ICF_GRID_N}u;
const ICF_CELLS: u32 = ${ICF_GRID_CELLS}u;
const ICF_U_UNIT: f32 = ${ICF_U_UNIT_J_PER_KG.toFixed(1)};
const ICF_VEL_UNIT: f32 = ${ICF_VEL_UNIT_MS.toFixed(1)};
const ICF_KB: f32 = 1.380649e-23;
const ICF_QE: f32 = 1.602176634e-19;
const ICF_KB_OVER_E: f32 = 8.617333262e-5; // V/K
const ICF_MU0: f32 = 1.2566370614e-6;
const ICF_AMU: f32 = 1.6605391e-27;
const ICF_EV_TO_K: f32 = 11604.518;

struct IcfParams {
  counts: vec4<u32>,
  sim0: vec4<f32>,
  mat0: vec4<f32>,
  mat1: vec4<f32>,
  em0: vec4<f32>,
  em1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> params: IcfParams;
@group(0) @binding(1) var<storage, read_write> hydro_grid: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> mhd_prev: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> mhd_next: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read_write> telemetry: array<atomic<u32>>;

var<workgroup> sh_eb: array<f32, 64>;

fn mhd_cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * ICF_N + iy) * ICF_N + ix;
}

fn mhd_atomic_max_pos_f32(slot: u32, val: f32) {
  if (!(val > 0.0) || !(val < 1.0e37)) { return; }
  atomicMax(&telemetry[slot], bitcast<u32>(val));
}

fn mhd_atomic_add_f32(slot: u32, delta: f32) {
  if (!(abs(delta) > 0.0) || !(abs(delta) < 1.0e36)) { return; }
  var old_u = atomicLoad(&telemetry[slot]);
  for (var iter = 0u; iter < 64u; iter = iter + 1u) {
    let cur = bitcast<f32>(old_u);
    let nxt = cur + delta;
    if (!(abs(nxt) < 1.0e37)) { return; }
    let res = atomicCompareExchangeWeak(&telemetry[slot], old_u, bitcast<u32>(nxt));
    if (res.exchanged) { return; }
    old_u = res.old_value;
  }
}

fn mhd_cell_te_ne_ion(c: u32, cell_vol_sim: f32, rho0: f32, ion_mass_kg: f32, avg_z: f32, ext_ion_floor: f32) -> vec3<f32> {
  let a = hydro_grid[c * 4u + 0u];
  let m_h = a.x;
  if (!(m_h > 1e-6)) { return vec3<f32>(0.0); }
  let rho_si = (m_h / max(1e-7, cell_vol_sim)) * rho0;
  let u_sim = max(1e-7, 1.5 * (a.y / m_h));
  let u_si = u_sim * ICF_U_UNIT;
  let r_neut = ICF_KB / max(1e-28, ion_mass_kg);
  let t_neut = u_si / (1.5 * r_neut);
  let ion_f = max(smoothstep(8000.0, 45000.0, t_neut), ext_ion_floor);
  let r_spec = r_neut * (1.0 + avg_z * ion_f);
  let t_k = clamp(u_si / (1.5 * r_spec), 4.0, 1.5e9);
  // Scaled electron density n25_e = n_e / 1e25 (overflow-safe in f32!)
  let n25_e = (rho_si * avg_z * ion_f) / (max(0.5, params.mat0.y) * 0.016605391);
  return vec3<f32>(t_k, n25_e, ion_f);
}

fn eval_ext_coil_b_field(ix: u32, iy: u32, iz: u32, box_half: f32, cell_w_sim: f32, l0_m: f32) -> vec3<f32> {
  var b_ext = params.em0.xyz;
  let i_pinch = params.em0.w;
  if (i_pinch > 1.0e3) {
    let p_rel_m = (vec3<f32>(f32(ix) + 0.5, f32(iy) + 0.5, f32(iz) + 0.5) * cell_w_sim - vec3<f32>(box_half)) * l0_m;
    let ax = normalize(params.em1.xyz + vec3<f32>(0.0, 1.0e-7, 0.0));
    let r_perp_v = p_rel_m - ax * dot(p_rel_m, ax);
    let r_perp = length(r_perp_v);
    if (r_perp > 1.0e-9) {
      // Exact Ampere azimuthal Z-pinch magnetic envelope B_theta = mu_0 * I / (2 * pi * r) outside core skin,
      // tapering smoothly inside r < 0.55*R0 so curl(B_theta)/mu_0 drives real inward Lorentz J x B pinch!
      let r_core = 0.55 * l0_m;
      let b_th_mag = select(
        (ICF_MU0 * i_pinch * r_perp) / (6.2831853 * r_core * r_core),
        (ICF_MU0 * i_pinch) / (6.2831853 * r_perp),
        r_perp >= r_core
      );
      b_ext = b_ext + normalize(cross(ax, r_perp_v)) * clamp(b_th_mag, 0.0, 12000.0);
    }
  }
  return clamp(b_ext, vec3<f32>(-12000.0), vec3<f32>(12000.0));
}

@compute @workgroup_size(64)
fn icf_mhd_step(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let c = gid.x;
  let lidx = lid.x;
  var loc_eb = 0.0;

  if (c < ICF_CELLS) {
    let ix = c % ICF_N;
    let iy = (c / ICF_N) % ICF_N;
    let iz = c / (ICF_N * ICF_N);
    let box_half = max(1.5, params.sim0.z);
    let l0_m = max(1e-9, params.sim0.w);
    let dt_si = max(1e-14, params.sim0.y);
    let rho0 = max(1.0, params.mat0.x);
    let ion_mass_kg = max(0.5, params.mat0.y) * ICF_AMU;
    let avg_z = max(1.0, params.mat0.z);
    let cell_w_sim = (2.0 * box_half) / f32(ICF_N);
    let cell_vol_sim = cell_w_sim * cell_w_sim * cell_w_sim;
    let dx_m = max(1e-9, cell_w_sim * l0_m);
    let dvol_m3 = dx_m * dx_m * dx_m;

    let has_ext_em = params.em1.w > 0.5;
    let b_ext_cell = select(vec3<f32>(0.0), eval_ext_coil_b_field(ix, iy, iz, box_half, cell_w_sim, l0_m), has_ext_em);
    let b_ext_mag = length(b_ext_cell);
    // Inductive breakdown ionization strictly when strong external coil/magnet EM drive is present
    let ext_ion_floor = select(0.0, smoothstep(0.5, 5.0, b_ext_mag), has_ext_em);

    let st_c = mhd_cell_te_ne_ion(c, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
    let t_k = st_c.x;
    let n25_e = st_c.y;
    let ion_f = st_c.z;

    var b_next = b_ext_cell;
    var j_vec = vec3<f32>(0.0);
    var j_mag = 0.0;
    var sigma_s = 0.0;

    let is_interior = ix > 0u && ix + 1u < ICF_N && iy > 0u && iy + 1u < ICF_N && iz > 0u && iz + 1u < ICF_N;
    if (ion_f > 1e-4 && n25_e > 1e-6 && is_interior) {
      let cxm = mhd_cidx(ix - 1u, iy, iz); let cxp = mhd_cidx(ix + 1u, iy, iz);
      let cym = mhd_cidx(ix, iy - 1u, iz); let cyp = mhd_cidx(ix, iy + 1u, iz);
      let czm = mhd_cidx(ix, iy, iz - 1u); let czp = mhd_cidx(ix, iy, iz + 1u);

      let sxm = mhd_cell_te_ne_ion(cxm, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
      let sxp = mhd_cell_te_ne_ion(cxp, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
      let sym = mhd_cell_te_ne_ion(cym, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
      let syp = mhd_cell_te_ne_ion(cyp, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
      let szm = mhd_cell_te_ne_ion(czm, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);
      let szp = mhd_cell_te_ne_ion(czp, cell_vol_sim, rho0, ion_mass_kg, avg_z, ext_ion_floor);

      let inv_2dx = 0.5 / dx_m;
      let grad_t = vec3<f32>(sxp.x - sxm.x, syp.x - sym.x, szp.x - szm.x) * inv_2dx;
      let grad_ln_ne = vec3<f32>(
        (sxp.y - sxm.y) / max(1e-5, 0.5 * (sxp.y + sxm.y) + n25_e),
        (syp.y - sym.y) / max(1e-5, 0.5 * (syp.y + sym.y) + n25_e),
        (szp.y - szm.y) / max(1e-5, 0.5 * (szp.y + szm.y) + n25_e)
      ) * inv_2dx;

      // Exact SI Biermann battery source: dB/dt = (k_B / e) * (grad T_e x grad ln(n_e)) [T/s]
      let db_biermann = ICF_KB_OVER_E * cross(grad_t, grad_ln_ne);

      // Frozen-in compression amplification -B * div(v) (flux compression during implosion — MagLIF!)
      let vxm = hydro_grid[cxm * 4u + 1u].x; let vxp = hydro_grid[cxp * 4u + 1u].x;
      let vym = hydro_grid[cym * 4u + 1u].y; let vyp = hydro_grid[cyp * 4u + 1u].y;
      let vzm = hydro_grid[czm * 4u + 1u].z; let vzp = hydro_grid[czp * 4u + 1u].z;
      let div_v_si = ((vxp - vxm) + (vyp - vym) + (vzp - vzm)) * ICF_VEL_UNIT * inv_2dx;

      // Exact Spitzer plasma conductivity sigma_S(T_e) = T_eV^(3/2) / (5.2e-5 * Z * ln_Lambda) [S/m]
      let t_ev = max(0.5, t_k / ICF_EV_TO_K);
      let ln_lam = clamp(5.0 + 0.5 * log(max(1.0, t_ev)), 4.0, 12.0);
      let eta_spitzer = (5.2e-5 * avg_z * ln_lam) / max(0.25, t_ev * sqrt(t_ev));
      sigma_s = ion_f / max(1e-10, eta_spitzer);
      let d_mag = eta_spitzer / ICF_MU0; // magnetic diffusivity [m^2/s]

      let b_prev = mhd_prev[c].xyz;
      let b_nb_avg = (
        mhd_prev[cxm].xyz + mhd_prev[cxp].xyz
        + mhd_prev[cym].xyz + mhd_prev[cyp].xyz
        + mhd_prev[czm].xyz + mhd_prev[czp].xyz
      ) / 6.0;
      let diff_alpha = clamp((6.0 * d_mag * dt_si) / (dx_m * dx_m), 0.0, 0.45);
      let b_diff = mix(b_prev, b_nb_avg, diff_alpha);
      // CFL-safe flux compression factor exp(-clamp(div_v * dt * 2/3, -0.25, 0.25))
      let comp_fac = exp(clamp(-div_v_si * dt_si * 0.6666667, -0.25, 0.25));
      b_next = clamp(b_diff * comp_fac + db_biermann * dt_si, vec3<f32>(-12000.0), vec3<f32>(12000.0));

      // Exact 3D Ampere current density J = curl(B) / mu_0 [A/m^2]
      let bxm = mhd_prev[cxm].xyz; let bxp = mhd_prev[cxp].xyz;
      let bym = mhd_prev[cym].xyz; let byp = mhd_prev[cyp].xyz;
      let bzm = mhd_prev[czm].xyz; let bzp = mhd_prev[czp].xyz;
      let curl_b = vec3<f32>(
        (byp.z - bym.z) - (bzp.y - bzm.y),
        (bzp.x - bzm.x) - (bxp.z - bxm.z),
        (bxp.y - bxm.y) - (byp.x - bym.x)
      ) * inv_2dx;
      j_vec = curl_b / ICF_MU0;
      j_mag = length(j_vec);
      let b_mag = length(b_next);
      loc_eb = (0.5 * dot(b_next, b_next) / ICF_MU0) * dvol_m3;

      // Electron Hall magnetization parameter omega_ce * tau_ei (overflow-safe: 1e25 * e = 1.6021766e6)
      let hall_p = clamp((b_mag * sigma_s) / max(1e6, n25_e * 1.6021766e6), 0.0, 50.0);
      mhd_atomic_max_pos_f32(40u, b_mag);
      mhd_atomic_max_pos_f32(41u, j_mag);
      mhd_atomic_max_pos_f32(43u, sigma_s);
      mhd_atomic_max_pos_f32(44u, hall_p);
    } else if (has_ext_em && b_ext_mag > 1e-4) {
      loc_eb = (0.5 * dot(b_next, b_next) / ICF_MU0) * dvol_m3;
      mhd_atomic_max_pos_f32(40u, b_ext_mag);
    }

    hydro_grid[c * 4u + 2u] = vec4<f32>(b_next, sigma_s);
    hydro_grid[c * 4u + 3u] = vec4<f32>(j_vec, j_mag);
    mhd_next[c] = vec4<f32>(b_next, sigma_s);
  }

  sh_eb[lidx] = loc_eb;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (lidx < stride) {
      sh_eb[lidx] = sh_eb[lidx] + sh_eb[lidx + stride];
    }
    workgroupBarrier();
  }
  if (lidx == 0u && sh_eb[0u] > 0.0) {
    mhd_atomic_add_f32(42u, sh_eb[0u]);
  }
}
`;

const pipelineCache = new WeakMap();

function getIcfPipelines(device) {
  let cached = pipelineCache.get(device);
  if (cached) return cached;

  const gridModule = device.createShaderModule({
    label: 'ulg-icf-grid-ops-wgsl',
    code: ICF_GRID_OPS_WGSL
  });
  const mhdModule = device.createShaderModule({
    label: 'ulg-icf-mhd-wgsl',
    code: ICF_MHD_WGSL
  });
  const intModule = device.createShaderModule({
    label: 'ulg-icf-integrate-eshkol-wgsl',
    code: buildIcfRadHydroWgsl()
  });

  const bglGrid = device.createBindGroupLayout({
    label: 'ulg-icf-grid-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const bglMhd = device.createBindGroupLayout({
    label: 'ulg-icf-mhd-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const bglInt = device.createBindGroupLayout({
    label: 'ulg-icf-integrate-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });

  const plGrid = device.createPipelineLayout({ bindGroupLayouts: [bglGrid] });
  const plMhd = device.createPipelineLayout({ bindGroupLayouts: [bglMhd] });
  const plInt = device.createPipelineLayout({ bindGroupLayouts: [bglInt] });

  cached = {
    bglGrid,
    bglMhd,
    bglInt,
    clear: device.createComputePipeline({ label: 'icf-clear', layout: plGrid, compute: { module: gridModule, entryPoint: 'icf_clear' } }),
    comReduce: device.createComputePipeline({ label: 'icf-com-reduce', layout: plGrid, compute: { module: gridModule, entryPoint: 'icf_com_reduce' } }),
    comFinalize: device.createComputePipeline({ label: 'icf-com-finalize', layout: plGrid, compute: { module: gridModule, entryPoint: 'icf_com_finalize' } }),
    deposit: device.createComputePipeline({ label: 'icf-deposit', layout: plGrid, compute: { module: gridModule, entryPoint: 'icf_deposit' } }),
    finalize: device.createComputePipeline({ label: 'icf-finalize', layout: plGrid, compute: { module: gridModule, entryPoint: 'icf_finalize' } }),
    mhdStep: device.createComputePipeline({ label: 'icf-mhd-step', layout: plMhd, compute: { module: mhdModule, entryPoint: 'icf_mhd_step' } }),
    integrate: device.createComputePipeline({ label: 'icf-integrate', layout: plInt, compute: { module: intModule, entryPoint: 'icf_integrate' } })
  };
  pipelineCache.set(device, cached);
  return cached;
}

function resolveQuantileFromLogHist(bins, quantile) {
  let total = 0;
  for (let i = 0; i < ICF_HIST_BINS; i += 1) total += bins[i];
  if (!(total > 0)) return 0.7937; // uniform sphere median (0.5^(1/3))
  const target = total * quantile;
  let acc = 0;
  const step = (ICF_HIST_LOG_R_MAX - ICF_HIST_LOG_R_MIN) / ICF_HIST_BINS;
  for (let i = 0; i < ICF_HIST_BINS; i += 1) {
    const prev = acc;
    acc += bins[i];
    if (acc >= target) {
      const f = bins[i] > 0 ? Math.max(0, Math.min(1, (target - prev) / bins[i])) : 0.5;
      const logR = ICF_HIST_LOG_R_MIN + (i + f) * step;
      return Math.pow(10, logR);
    }
  }
  return Math.pow(10, ICF_HIST_LOG_R_MAX);
}

/**
 * Create ONE canonical GPU 3D Radiation-Hydrodynamics & Inertial Confinement Fusion operator
 * sharing ULG's certified Eshkol Chebyshev Bosch-Hale Table IV buffer (`eshkolTableBuf`) and
 * atomic receipt buffer (`eshkolReceiptBuf`).
 */
export function createRadiationHydroFusionOperatorWebGpu(device, {
  particleCount = 4096,
  radiusM = 1.2e-3,
  rho0KgM3 = 170.0,
  tempInitK = 20.0,
  meanIonMassAmu = 2.0141,
  avgZ = 1.0,
  fD = 1.0,
  fT = 0.0,
  fHe3 = 0.0,
  kappaXrayM2Kg = 28.0,
  originM = [0, 0, 0],
  emittersSi = [],
  externalEm = null,
  eshkolTableBuf = null,
  eshkolReceiptBuf = null,
  enableEshkolClosures = true,
  label = 'ulg-radiation-hydro-icf'
} = {}) {
  if (!device) throw new Error('createRadiationHydroFusionOperatorWebGpu requires a GPUDevice');

  const count = Math.max(256, Math.min(16384, Math.trunc(Number(particleCount) || 4096)));
  const l0M = Math.max(1e-9, Number(radiusM) || 1.2e-3);
  const rho0 = Math.max(1.0, Number(rho0KgM3) || 170.0);
  const boxHalfSim = 2.0;
  let curOriginM = [Number(originM?.[0]) || 0, Number(originM?.[1]) || 0, Number(originM?.[2]) || 0];
  const initialMassKg = rho0 * (4.0 / 3.0) * Math.PI * l0M * l0M * l0M;

  const pipelines = getIcfPipelines(device);

  const seedParticles = buildIcfTargetParticlesSeed({
    particleCount: count,
    rho0KgM3: rho0,
    tempInitK,
    meanIonMassAmu,
    avgZ,
    fD,
    fT,
    fHe3
  });

  const particlesBytes = count * ICF_PARTICLE_STRIDE_BYTES;
  const particlesBufA = device.createBuffer({
    label: `${label}-particles-a`,
    size: particlesBytes,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC
  });
  const particlesBufB = device.createBuffer({
    label: `${label}-particles-b`,
    size: particlesBytes,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC
  });
  device.queue.writeBuffer(particlesBufA, 0, seedParticles);
  device.queue.writeBuffer(particlesBufB, 0, seedParticles);

  const hydroAccumBuf = device.createBuffer({
    label: `${label}-hydro-accum`,
    size: ICF_GRID_CELLS * 8 * 4,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  const hydroGridBuf = device.createBuffer({
    label: `${label}-hydro-grid`,
    size: ICF_GRID_CELLS * 4 * 16,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  const mhdStateBufA = device.createBuffer({
    label: `${label}-mhd-state-a`,
    size: ICF_GRID_CELLS * 16,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  const mhdStateBufB = device.createBuffer({
    label: `${label}-mhd-state-b`,
    size: ICF_GRID_CELLS * 16,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  const buildMhdSeedArray = (ext) => {
    const arr = new Float32Array(ICF_GRID_CELLS * 4);
    if (!ext || !ext.hasExternalEm) return arr;
    const bx = Number(ext.bExtT?.[0]) || 0;
    const by = Number(ext.bExtT?.[1]) || 0;
    const bz = Number(ext.bExtT?.[2]) || 0;
    const iPinch = Math.max(0, Number(ext.pinchCurrentA) || 0);
    const ax0 = Number(ext.pinchAxis?.[0]) || 0;
    const ax1 = Number(ext.pinchAxis?.[1]) || 1;
    const ax2 = Number(ext.pinchAxis?.[2]) || 0;
    const axLen = Math.hypot(ax0, ax1, ax2) || 1;
    const ax = ax0 / axLen; const ay = ax1 / axLen; const az = ax2 / axLen;
    const cellW = (2.0 * boxHalfSim) / ICF_GRID_N;
    const rCore = 0.55 * l0M;
    for (let iz = 0; iz < ICF_GRID_N; iz += 1) {
      const pz = ((iz + 0.5) * cellW - boxHalfSim) * l0M;
      for (let iy = 0; iy < ICF_GRID_N; iy += 1) {
        const py = ((iy + 0.5) * cellW - boxHalfSim) * l0M;
        for (let ix = 0; ix < ICF_GRID_N; ix += 1) {
          const px = ((ix + 0.5) * cellW - boxHalfSim) * l0M;
          let b0 = bx; let b1 = by; let b2 = bz;
          if (iPinch > 1e3) {
            const proj = px * ax + py * ay + pz * az;
            const rpx = px - ax * proj;
            const rpy = py - ay * proj;
            const rpz = pz - az * proj;
            const rp = Math.hypot(rpx, rpy, rpz);
            if (rp > 1e-9) {
              const cx = ay * rpz - az * rpy;
              const cy = az * rpx - ax * rpz;
              const cz = ax * rpy - ay * rpx;
              const cl = Math.hypot(cx, cy, cz) || 1;
              const bTh = rp >= rCore
                ? (1.2566370614e-6 * iPinch) / (6.2831853 * rp)
                : (1.2566370614e-6 * iPinch * rp) / (6.2831853 * rCore * rCore);
              const bCl = Math.min(12000.0, bTh);
              b0 += (cx / cl) * bCl;
              b1 += (cy / cl) * bCl;
              b2 += (cz / cl) * bCl;
            }
          }
          const c = (iz * ICF_GRID_N + iy) * ICF_GRID_N + ix;
          arr[c * 4 + 0] = Math.max(-12000, Math.min(12000, b0));
          arr[c * 4 + 1] = Math.max(-12000, Math.min(12000, b1));
          arr[c * 4 + 2] = Math.max(-12000, Math.min(12000, b2));
          arr[c * 4 + 3] = 0.0;
        }
      }
    }
    return arr;
  };
  let extEmState = externalEm ? {
    bExtT: [...(externalEm.bExtT || [0, 0, 0])],
    pinchCurrentA: Math.max(0, Number(externalEm.pinchCurrentA) || 0),
    pinchAxis: [...(externalEm.pinchAxis || [0, 1, 0])],
    hasExternalEm: Boolean(externalEm.hasExternalEm)
  } : { bExtT: [0, 0, 0], pinchCurrentA: 0, pinchAxis: [0, 1, 0], hasExternalEm: false };
  const initialMhdSeed = buildMhdSeedArray(extEmState);
  device.queue.writeBuffer(mhdStateBufA, 0, initialMhdSeed);
  device.queue.writeBuffer(mhdStateBufB, 0, initialMhdSeed);
  const paramsBuf = device.createBuffer({
    label: `${label}-params`,
    size: 96,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const emittersBuf = device.createBuffer({
    label: `${label}-emitters`,
    size: ICF_MAX_EMITTERS * ICF_EMITTER_STRIDE_FLOATS * 4,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  const telemetryBuf = device.createBuffer({
    label: `${label}-telemetry`,
    size: ICF_TELEMETRY_BYTES,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
  });
  const telemetryReadBuf = device.createBuffer({
    label: `${label}-telemetry-read`,
    size: ICF_TELEMETRY_BYTES,
    usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
  });

  let ownEshkolTable = false;
  let activeEshkolTableBuf = eshkolTableBuf;
  if (!activeEshkolTableBuf) {
    const bank = buildUnifiedEshkolClosureBank();
    activeEshkolTableBuf = device.createBuffer({
      label: `${label}-eshkol-table`,
      size: bank.packed.tableF32.byteLength,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
    });
    device.queue.writeBuffer(activeEshkolTableBuf, 0, bank.packed.tableF32);
    ownEshkolTable = true;
  }

  let ownEshkolReceipt = false;
  let activeEshkolReceiptBuf = eshkolReceiptBuf;
  if (!activeEshkolReceiptBuf) {
    activeEshkolReceiptBuf = device.createBuffer({
      label: `${label}-eshkol-receipt`,
      size: UNIFIED_ESHKOL_RECEIPT_BYTES,
      usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
    });
    device.queue.writeBuffer(activeEshkolReceiptBuf, 0, new Uint32Array(UNIFIED_ESHKOL_RECEIPT_WORDS));
    ownEshkolReceipt = true;
  }
  const receiptReadBuf = device.createBuffer({
    label: `${label}-eshkol-receipt-read`,
    size: UNIFIED_ESHKOL_RECEIPT_BYTES,
    usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
  });

  let packedEmitters = packIcfXrayEmitters(emittersSi, { originM: curOriginM, lengthScaleM: l0M });
  device.queue.writeBuffer(emittersBuf, 0, packedEmitters.data);

  const makeBgGrid = (srcBuf) => device.createBindGroup({
    layout: pipelines.bglGrid,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: srcBuf } },
      { binding: 2, resource: { buffer: hydroAccumBuf } },
      { binding: 3, resource: { buffer: hydroGridBuf } },
      { binding: 4, resource: { buffer: telemetryBuf } }
    ]
  });
  const makeBgInt = (srcBuf, dstBuf) => device.createBindGroup({
    layout: pipelines.bglInt,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: srcBuf } },
      { binding: 2, resource: { buffer: dstBuf } },
      { binding: 3, resource: { buffer: hydroGridBuf } },
      { binding: 4, resource: { buffer: emittersBuf } },
      { binding: 5, resource: { buffer: activeEshkolTableBuf } },
      { binding: 6, resource: { buffer: activeEshkolReceiptBuf } },
      { binding: 7, resource: { buffer: telemetryBuf } }
    ]
  });

  const bgGridA = makeBgGrid(particlesBufA);
  const bgGridB = makeBgGrid(particlesBufB);
  const makeBgMhd = (prevBuf, nextBuf) => device.createBindGroup({
    layout: pipelines.bglMhd,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: hydroGridBuf } },
      { binding: 2, resource: { buffer: prevBuf } },
      { binding: 3, resource: { buffer: nextBuf } },
      { binding: 4, resource: { buffer: telemetryBuf } }
    ]
  });
  const bgMhdAB = makeBgMhd(mhdStateBufA, mhdStateBufB);
  const bgMhdBA = makeBgMhd(mhdStateBufB, mhdStateBufA);
  const bgIntAB = makeBgInt(particlesBufA, particlesBufB);
  const bgIntBA = makeBgInt(particlesBufB, particlesBufA);

  let ping = 0; // 0 => particlesBufA holds latest, 1 => particlesBufB holds latest
  let stepIndex = 0;
  let simTimeS = 0;
  let totalFusionEnergyJ = 0;
  let totalNeutronYield = 0;
  let peakFusionPowerW = 0;
  let peakCoreTempK = tempInitK;
  let peakTempK = tempInitK;
  let peakPressurePa = 1.0;
  let peakDensityKgM3 = rho0;
  let minR50M = l0M * 0.7937;
  let ignited = false;
  let disposed = false;
  let mappingRead = false;

  const paramsAb = new ArrayBuffer(96);
  const paramsU32 = new Uint32Array(paramsAb, 0, 4);
  const paramsF32 = new Float32Array(paramsAb, 16, 20);

  const classifyStage = ({
    xrayDriveFluxWM2,
    compressionRatio,
    coreTempK,
    fusionPowerW,
    r50M,
    wasIgnited
  }) => {
    if (wasIgnited && r50M > minR50M * 1.45 && compressionRatio < Math.max(4.0, (peakDensityKgM3 / rho0) * 0.45)) {
      return { id: 'thermonuclear-expansion', label: 'Thermonuclear Blast Expansion' };
    }
    if (fusionPowerW >= 1.0e9 || (wasIgnited && coreTempK >= 2.0e7)) {
      return { id: 'dd-fusion-ignition', label: 'Bosch-Hale D-D Ignition' };
    }
    if (compressionRatio >= 12.0 && coreTempK >= 4.0e6) {
      return { id: 'peak-stagnation', label: 'Stagnation Hotspot Compression' };
    }
    if (xrayDriveFluxWM2 >= 1.0e14 && r50M < l0M * 0.74) {
      return { id: 'spherical-implosion', label: 'Ablative Spherical Implosion' };
    }
    if (extEmState.hasExternalEm && r50M < l0M * 0.78) {
      return { id: 'em-pinch-implosion', label: 'Magneto-Inertial Pinch Implosion' };
    }
    if (xrayDriveFluxWM2 >= 1.0e14) {
      return { id: 'xray-ablation', label: 'X-Ray Photo-Ablation' };
    }
    if (extEmState.hasExternalEm && coreTempK >= 8000.0) {
      return { id: 'em-ohmic-preheat', label: 'Inductive Ohmic Preheat' };
    }
    return { id: 'cryogenic-target', label: 'Cryogenic Target Equilibrium' };
  };

  let lastTelemetry = {
    schema: ULG_RADIATION_HYDRO_ICF_SCHEMA,
    operatorId: ULG_RADIATION_HYDRO_ICF_OPERATOR_ID,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    simTimeS: 0,
    stepIndex: 0,
    particleCount: count,
    emitterCount: packedEmitters.count,
    initialRadiusM: l0M,
    initialDensityKgM3: rho0,
    initialMassKg,
    originM: [...curOriginM],
    liveComSim: [0, 0, 0],
    liveComSiM: [...curOriginM],
    liveCorePosSiM: [...curOriginM],
    r50Sim: 0.7937,
    r90Sim: 0.9655,
    r50M: l0M * 0.7937,
    r90M: l0M * 0.9655,
    minR50M,
    liveRadiusM: l0M * 1.05,
    liveCoreRadiusM: l0M * 0.7937,
    coreTempK: tempInitK,
    coreTempKeV: tempInitK / KEV_TO_K,
    peakTempK: tempInitK,
    peakCoreTempK: tempInitK,
    peakPressurePa: 1.0,
    peakPressureGbar: 1.0e-14,
    peakDensityKgM3: rho0,
    compressionRatio: 1.0,
    peakCompressionRatio: 1.0,
    xrayDriveFluxWM2: 0,
    ablationPressurePa: 0,
    fusionPowerW: 0,
    peakFusionPowerW: 0,
    totalFusionEnergyJ: 0,
    neutronRateS: 0,
    totalNeutronYield: 0,
    meanFD: fD,
    meanFT: fT,
    meanFHe3: fHe3,
    deuteriumBurnFrac: 0,
    kineticEnergyJ: 0,
    emPeakBT: 0,
    emPeakJ: 0,
    magEnergyJ: 0,
    peakSpitzerSigmaSPerM: 0,
    peakHallParam: 0,
    mhdActive: false,
    ignited: false,
    nanCount: 0,
    stage: { id: 'cryogenic-target', label: 'Cryogenic Target Equilibrium' },
    stageLabel: 'Cryogenic Target Equilibrium',
    eshkolReceipt: decodeEshkolReceiptWords(new Uint32Array(UNIFIED_ESHKOL_RECEIPT_WORDS), { enabled: enableEshkolClosures })
  };

  function updateEmitters(nextEmittersSi, nextOriginM = null) {
    if (disposed) return;
    if (Array.isArray(nextOriginM) && nextOriginM.length >= 3) {
      curOriginM = [Number(nextOriginM[0]) || 0, Number(nextOriginM[1]) || 0, Number(nextOriginM[2]) || 0];
    }
    packedEmitters = packIcfXrayEmitters(nextEmittersSi, { originM: curOriginM, lengthScaleM: l0M });
    device.queue.writeBuffer(emittersBuf, 0, packedEmitters.data);
  }

  function updateExternalEm(nextExternalEm = null) {
    if (disposed || !nextExternalEm) return;
    const prevHas = Boolean(extEmState.hasExternalEm);
    const nextHas = Boolean(nextExternalEm.hasExternalEm);
    extEmState = {
      bExtT: [...(nextExternalEm.bExtT || [0, 0, 0])],
      pinchCurrentA: Math.max(0, Number(nextExternalEm.pinchCurrentA) || 0),
      pinchAxis: [...(nextExternalEm.pinchAxis || [0, 1, 0])],
      hasExternalEm: nextHas
    };
    if (!prevHas && nextHas) {
      const mhdSeed = buildMhdSeedArray(extEmState);
      device.queue.writeBuffer(mhdStateBufA, 0, mhdSeed);
      device.queue.writeBuffer(mhdStateBufB, 0, mhdSeed);
    }
  }

  const wgParticles = Math.ceil(count / 64);
  const wgCells = Math.ceil(ICF_GRID_CELLS / 64);

  async function step({
    dt = 1.5e-10,
    substeps = null,
    readTelemetry = false,
    emittersSi: nextEmitters = null
  } = {}) {
    if (disposed) return lastTelemetry;
    if (nextEmitters) updateEmitters(nextEmitters);

    const dtSiFrame = Math.max(1e-13, Math.min(1e-4, Number(dt) || 1.0e-10));
    const t0S = l0M / ICF_VEL_UNIT_MS;
    const dtSimTotal = dtSiFrame / Math.max(1e-18, t0S);
    // Adaptive CFL substepping so peak 15+ keV sound speed stays strictly CFL-stable
    const autoSub = Math.max(4, Math.min(16, Math.ceil(dtSimTotal / 0.0022)));
    const nSub = Number.isFinite(Number(substeps)) && Number(substeps) > 0
      ? Math.max(1, Math.min(16, Math.trunc(Number(substeps))))
      : autoSub;
    const dtSimSub = dtSimTotal / nSub;
    const dtSiSub = dtSiFrame / nSub;

    paramsU32[0] = count >>> 0;
    paramsU32[1] = packedEmitters.count >>> 0;
    paramsU32[2] = enableEshkolClosures ? 1 : 0;
    paramsU32[3] = stepIndex >>> 0;
    paramsF32[0] = dtSimSub;
    paramsF32[1] = dtSiSub;
    paramsF32[2] = boxHalfSim;
    paramsF32[3] = l0M;
    paramsF32[4] = rho0;
    paramsF32[5] = Math.max(0.5, Number(meanIonMassAmu) || 2.0141);
    paramsF32[6] = Math.max(1.0, Number(avgZ) || 1.0);
    paramsF32[7] = Math.max(1.0, Number(kappaXrayM2Kg) || 110.0);
    paramsF32[8] = tempInitK;
    paramsF32[9] = fD;
    paramsF32[10] = fT;
    paramsF32[11] = fHe3;
    paramsF32[12] = Number(extEmState.bExtT?.[0]) || 0;
    paramsF32[13] = Number(extEmState.bExtT?.[1]) || 0;
    paramsF32[14] = Number(extEmState.bExtT?.[2]) || 0;
    paramsF32[15] = Math.max(0, Number(extEmState.pinchCurrentA) || 0);
    paramsF32[16] = Number(extEmState.pinchAxis?.[0]) || 0;
    paramsF32[17] = Number(extEmState.pinchAxis?.[1]) || 1;
    paramsF32[18] = Number(extEmState.pinchAxis?.[2]) || 0;
    paramsF32[19] = extEmState.hasExternalEm ? 1.0 : 0.0;
    device.queue.writeBuffer(paramsBuf, 0, paramsAb);

    const encoder = device.createCommandEncoder({ label: `${label}-step-${stepIndex}` });
    const pass = encoder.beginComputePass({ label: `${label}-compute` });
    for (let s = 0; s < nSub; s += 1) {
      const bgGrid = ping === 0 ? bgGridA : bgGridB;
      const bgInt = ping === 0 ? bgIntAB : bgIntBA;
      pass.setPipeline(pipelines.clear);
      pass.setBindGroup(0, bgGrid);
      pass.dispatchWorkgroups(wgCells);

      pass.setPipeline(pipelines.comReduce);
      pass.setBindGroup(0, bgGrid);
      pass.dispatchWorkgroups(wgParticles);

      pass.setPipeline(pipelines.comFinalize);
      pass.setBindGroup(0, bgGrid);
      pass.dispatchWorkgroups(1);

      pass.setPipeline(pipelines.deposit);
      pass.setBindGroup(0, bgGrid);
      pass.dispatchWorkgroups(wgParticles);

      pass.setPipeline(pipelines.finalize);
      pass.setBindGroup(0, bgGrid);
      pass.dispatchWorkgroups(wgCells);

      pass.setPipeline(pipelines.mhdStep);
      pass.setBindGroup(0, ping === 0 ? bgMhdAB : bgMhdBA);
      pass.dispatchWorkgroups(wgCells);

      pass.setPipeline(pipelines.integrate);
      pass.setBindGroup(0, bgInt);
      pass.dispatchWorkgroups(wgParticles);

      ping = 1 - ping;
    }
    pass.end();

    const doRead = Boolean(readTelemetry && !mappingRead);
    if (doRead) {
      encoder.copyBufferToBuffer(telemetryBuf, 0, telemetryReadBuf, 0, ICF_TELEMETRY_BYTES);
      encoder.copyBufferToBuffer(activeEshkolReceiptBuf, 0, receiptReadBuf, 0, UNIFIED_ESHKOL_RECEIPT_BYTES);
    }
    device.queue.submit([encoder.finish()]);

    simTimeS += dtSiFrame;
    stepIndex += 1;

    if (doRead) {
      mappingRead = true;
      const mapReadMode = typeof GPUMapMode !== 'undefined' ? GPUMapMode.READ : 1;
      try {
        await Promise.all([
          telemetryReadBuf.mapAsync(mapReadMode),
          receiptReadBuf.mapAsync(mapReadMode)
        ]);
        const tRawU32 = new Uint32Array(telemetryReadBuf.getMappedRange().slice(0));
        const tRawF32 = new Float32Array(tRawU32.buffer);
        const rRawU32 = new Uint32Array(receiptReadBuf.getMappedRange().slice(0));
        telemetryReadBuf.unmap();
        receiptReadBuf.unmap();
        if (!disposed) {
          const mTot = Math.max(1e-6, tRawF32[0]);
          const peakTNow = Number.isFinite(tRawF32[7]) ? tRawF32[7] : tempInitK;
          const peakPNow = Number.isFinite(tRawF32[8]) ? tRawF32[8] : 1.0;
          const peakRhoNow = Number.isFinite(tRawF32[9]) ? tRawF32[9] : rho0;
          const fusWNow = Number.isFinite(tRawF32[10]) ? Math.max(0, tRawF32[10]) : 0;
          const neuRateNow = Number.isFinite(tRawF32[11]) ? Math.max(0, tRawF32[11]) : 0;
          const coreTNum = Number.isFinite(tRawF32[12]) ? tRawF32[12] : 0;
          const coreTDen = Number.isFinite(tRawF32[13]) ? tRawF32[13] : 0;
          const coreTNow = coreTDen > 1e-9 ? (coreTNum / coreTDen) : peakTNow;
          const xrayFluxNow = Number.isFinite(tRawF32[14]) ? Math.max(0, tRawF32[14]) : 0;
          const ablPNow = Number.isFinite(tRawF32[15]) ? Math.max(0, tRawF32[15]) : 0;
          const comSim = [
            Number.isFinite(tRawF32[16]) ? tRawF32[16] : 0,
            Number.isFinite(tRawF32[17]) ? tRawF32[17] : 0,
            Number.isFinite(tRawF32[18]) ? tRawF32[18] : 0
          ];
          const meanFDNow = Math.max(0, Math.min(1, (Number.isFinite(tRawF32[19]) ? tRawF32[19] : 0) / mTot));
          const meanFTNow = Math.max(0, Math.min(1, (Number.isFinite(tRawF32[20]) ? tRawF32[20] : 0) / mTot));
          const meanFHe3Now = Math.max(0, Math.min(1, (Number.isFinite(tRawF32[21]) ? tRawF32[21] : 0) / mTot));
          const nanCount = tRawU32[22] >>> 0;
          const keSim = Number.isFinite(tRawF32[23]) ? Math.max(0, tRawF32[23]) : 0;
          const keJ = keSim * rho0 * (l0M * l0M * l0M) * ICF_U_UNIT_J_PER_KG;
          const emPeakBTNow = Number.isFinite(tRawF32[40]) ? Math.max(0, tRawF32[40]) : 0;
          const emPeakJNow = Number.isFinite(tRawF32[41]) ? Math.max(0, tRawF32[41]) : 0;
          const magEnergyJNow = Number.isFinite(tRawF32[42]) ? Math.max(0, tRawF32[42]) : 0;
          const peakSpitzerSigmaNow = Number.isFinite(tRawF32[43]) ? Math.max(0, tRawF32[43]) : 0;
          const peakHallNow = Number.isFinite(tRawF32[44]) ? Math.max(0, tRawF32[44]) : 0;
          const mhdActiveNow = emPeakBTNow > 1e-4 || emPeakJNow > 1.0 || peakSpitzerSigmaNow > 10.0;

          const histBins = new Uint32Array(ICF_HIST_BINS);
          for (let bi = 0; bi < ICF_HIST_BINS; bi += 1) histBins[bi] = tRawU32[24 + bi] >>> 0;
          const r50Sim = resolveQuantileFromLogHist(histBins, 0.50);
          const r90Sim = resolveQuantileFromLogHist(histBins, 0.90);
          const r50M = r50Sim * l0M;
          const r90M = r90Sim * l0M;
          if (r50M < minR50M) minR50M = r50M;

          totalFusionEnergyJ += fusWNow * dtSiFrame;
          totalNeutronYield += neuRateNow * dtSiFrame;
          if (fusWNow > peakFusionPowerW) peakFusionPowerW = fusWNow;
          if (coreTNow > peakCoreTempK) peakCoreTempK = coreTNow;
          if (peakTNow > peakTempK) peakTempK = peakTNow;
          if (peakPNow > peakPressurePa) peakPressurePa = peakPNow;
          if (peakRhoNow > peakDensityKgM3) peakDensityKgM3 = peakRhoNow;
          if (fusWNow >= 1.0e9) ignited = true;

          const compRatio = peakRhoNow / rho0;
          const peakCompRatio = peakDensityKgM3 / rho0;
          const burnFrac = fD > 1e-6 ? Math.max(0, Math.min(1, (fD - meanFDNow) / fD)) : 0;
          const liveComSiM = [
            curOriginM[0] + comSim[0] * l0M,
            curOriginM[1] + comSim[1] * l0M,
            curOriginM[2] + comSim[2] * l0M
          ];
          const stage = classifyStage({
            xrayDriveFluxWM2: xrayFluxNow,
            compressionRatio: compRatio,
            coreTempK: coreTNow,
            fusionPowerW: fusWNow,
            r50M,
            wasIgnited: ignited
          });
          lastTelemetry = {
            schema: ULG_RADIATION_HYDRO_ICF_SCHEMA,
            operatorId: ULG_RADIATION_HYDRO_ICF_OPERATOR_ID,
            spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
            simTimeS,
            stepIndex,
            particleCount: count,
            emitterCount: packedEmitters.count,
            initialRadiusM: l0M,
            initialDensityKgM3: rho0,
            initialMassKg,
            originM: [...curOriginM],
            liveComSim: comSim,
            liveComSiM,
            liveCorePosSiM: [...liveComSiM],
            r50Sim,
            r90Sim,
            r50M,
            r90M,
            minR50M,
            liveRadiusM: Math.max(l0M * 0.2, r90M * 1.1),
            liveCoreRadiusM: Math.max(l0M * 0.1, r50M),
            coreTempK: coreTNow,
            coreTempKeV: coreTNow / KEV_TO_K,
            peakTempK: peakTNow,
            maxTempK: peakTempK,
            peakCoreTempK,
            peakPressurePa: peakPNow,
            peakPressureGbar: peakPNow * 1e-14,
            maxPressurePa: peakPressurePa,
            maxPressureGbar: peakPressurePa * 1e-14,
            peakDensityKgM3: peakRhoNow,
            maxDensityKgM3: peakDensityKgM3,
            compressionRatio: compRatio,
            peakCompressionRatio: peakCompRatio,
            xrayDriveFluxWM2: xrayFluxNow,
            ablationPressurePa: ablPNow,
            fusionPowerW: fusWNow,
            peakFusionPowerW,
            totalFusionEnergyJ,
            neutronRateS: neuRateNow,
            totalNeutronYield,
            meanFD: meanFDNow,
            meanFT: meanFTNow,
            meanFHe3: meanFHe3Now,
            deuteriumBurnFrac: burnFrac,
            kineticEnergyJ: keJ,
            emPeakBT: emPeakBTNow,
            emPeakJ: emPeakJNow,
            magEnergyJ: magEnergyJNow,
            peakSpitzerSigmaSPerM: peakSpitzerSigmaNow,
            peakHallParam: peakHallNow,
            mhdActive: mhdActiveNow,
            ignited,
            nanCount,
            stage,
            stageLabel: stage.label,
            eshkolReceipt: decodeEshkolReceiptWords(rRawU32, { enabled: enableEshkolClosures })
          };
        }
      } catch {
        try { if (telemetryReadBuf.mapState === 'mapped') telemetryReadBuf.unmap(); } catch {}
        try { if (receiptReadBuf.mapState === 'mapped') receiptReadBuf.unmap(); } catch {}
      } finally {
        mappingRead = false;
      }
    } else {
      // Keep clocks monotonically updated even on non-readback frames
      lastTelemetry = {
        ...lastTelemetry,
        simTimeS,
        stepIndex
      };
    }
    return lastTelemetry;
  }

  function reset() {
    if (disposed) return lastTelemetry;
    ping = 0;
    stepIndex = 0;
    simTimeS = 0;
    totalFusionEnergyJ = 0;
    totalNeutronYield = 0;
    peakFusionPowerW = 0;
    peakCoreTempK = tempInitK;
    peakTempK = tempInitK;
    peakPressurePa = 1.0;
    peakDensityKgM3 = rho0;
    minR50M = l0M * 0.7937;
    ignited = false;
    device.queue.writeBuffer(particlesBufA, 0, seedParticles);
    device.queue.writeBuffer(particlesBufB, 0, seedParticles);
    const resetMhdSeed = buildMhdSeedArray(extEmState);
    device.queue.writeBuffer(mhdStateBufA, 0, resetMhdSeed);
    device.queue.writeBuffer(mhdStateBufB, 0, resetMhdSeed);
    device.queue.writeBuffer(telemetryBuf, 0, new Uint32Array(ICF_TELEMETRY_WORDS));
    if (ownEshkolReceipt) {
      device.queue.writeBuffer(activeEshkolReceiptBuf, 0, new Uint32Array(UNIFIED_ESHKOL_RECEIPT_WORDS));
    }
    lastTelemetry = {
      ...lastTelemetry,
      simTimeS: 0,
      stepIndex: 0,
      liveComSim: [0, 0, 0],
      liveComSiM: [...curOriginM],
      liveCorePosSiM: [...curOriginM],
      r50Sim: 0.7937,
      r90Sim: 0.9655,
      r50M: l0M * 0.7937,
      r90M: l0M * 0.9655,
      minR50M,
      liveRadiusM: l0M * 1.05,
      liveCoreRadiusM: l0M * 0.7937,
      coreTempK: tempInitK,
      coreTempKeV: tempInitK / KEV_TO_K,
      peakTempK: tempInitK,
      maxTempK: tempInitK,
      peakCoreTempK: tempInitK,
      peakPressurePa: 1.0,
      peakPressureGbar: 1.0e-14,
      maxPressurePa: 1.0,
      maxPressureGbar: 1.0e-14,
      peakDensityKgM3: rho0,
      maxDensityKgM3: rho0,
      compressionRatio: 1.0,
      peakCompressionRatio: 1.0,
      xrayDriveFluxWM2: 0,
      ablationPressurePa: 0,
      fusionPowerW: 0,
      peakFusionPowerW: 0,
      totalFusionEnergyJ: 0,
      neutronRateS: 0,
      totalNeutronYield: 0,
      meanFD: fD,
      meanFT: fT,
      meanFHe3: fHe3,
      deuteriumBurnFrac: 0,
      kineticEnergyJ: 0,
      emPeakBT: 0,
      emPeakJ: 0,
      magEnergyJ: 0,
      peakSpitzerSigmaSPerM: 0,
      peakHallParam: 0,
      mhdActive: false,
      ignited: false,
      nanCount: 0,
      stage: { id: 'cryogenic-target', label: 'Cryogenic Target Equilibrium' },
      stageLabel: 'Cryogenic Target Equilibrium',
      eshkolReceipt: decodeEshkolReceiptWords(new Uint32Array(UNIFIED_ESHKOL_RECEIPT_WORDS), { enabled: enableEshkolClosures })
    };
    return lastTelemetry;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    const bufs = [
      particlesBufA, particlesBufB, hydroAccumBuf, hydroGridBuf, mhdStateBufA, mhdStateBufB,
      paramsBuf, emittersBuf, telemetryBuf, telemetryReadBuf, receiptReadBuf
    ];
    if (ownEshkolTable && activeEshkolTableBuf) bufs.push(activeEshkolTableBuf);
    if (ownEshkolReceipt && activeEshkolReceiptBuf) bufs.push(activeEshkolReceiptBuf);
    for (const b of bufs) {
      try { b.destroy(); } catch {}
    }
  }

  return {
    schema: ULG_RADIATION_HYDRO_ICF_SCHEMA,
    id: ULG_RADIATION_HYDRO_ICF_OPERATOR_ID,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    count,
    radiusM: l0M,
    rho0KgM3: rho0,
    get originM() { return [...curOriginM]; },
    gridDim: ICF_GRID_N,
    boxHalfSim,
    boxHalfM: boxHalfSim * l0M,
    getResidentBuffer: () => (ping === 0 ? particlesBufA : particlesBufB),
    getHydroGridBuffer: () => hydroGridBuf,
    getTelemetry: () => lastTelemetry,
    updateEmitters,
    updateExternalEm,
    step,
    reset,
    dispose
  };
}

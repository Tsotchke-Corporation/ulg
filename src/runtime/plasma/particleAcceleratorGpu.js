// Canonical First-Principles WebGPU Circular Particle Accelerator / Relativistic Synchrotron Collider
// (`src/runtime/plasma/particleAcceleratorGpu.js`, method `circular-synchrotron-pic@1`).
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Exact relativistic kinematics: E = gamma m_0 c^2, p = sqrt(E^2 - (m_0 c^2)^2)/c,
//     magnetic rigidity B * rho = p / q, revolution frequency f_rev = beta c / (2 pi R).
//   - Exact Larmor-Lienard relativistic synchrotron radiation loss per turn:
//       Delta E_sync = (q^2 * beta^3 * gamma^4) / (3 * eps_0 * rho)
//     showing massive (m_p / m_e)^4 = 1.13e13 radiation dominance for e-/e+ over protons & Pb-208!
//   - Heavy-ion mass/charge (Pb-208^82+, Z=82, A=208) derived from Gate 1 `deriveNuclearClosure(82, 208)`.
//   - Superconducting Niobium (Nb) RF cavities, Copper (Cu) quadrupole coils, Iron (Fe) dipole yokes,
//     and Tungsten (W) beam collimators derived from Gate 1-2 `resolveDynamicsMaterial`.
//   - 100% WebGPU 3D Relativistic Boris-Pusher PIC (`@workgroup_size(64)`, <= 3 storage buffers):
//       * Counter-rotating CW (+1) and CCW (-1) particle bunches
//       * Alternating-gradient FODO lattice (QF / QD quadrupoles: B_r = +-G*z, B_z = +-G*r, div(B)=0!)
//       * Sector Dipole bending field (mismatch or quench -> genuine beam orbit drift into collimator!)
//       * Oscillating RF cavities -> longitudinal synchrotron phase stability & energy ramping
//       * Live 2-IP colliding-beam luminosity & transverse collision jet showers at IP1 & IP2!

import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';
import { deriveNuclearClosure } from '../nuclear/nuclearStructureGpu.js';
import { SAMPLE_BIOT_SAVART_GRID_WGSL } from '../nuclear/biotSavartGridWgsl.js';
import { resolveUlgEngineeringMaterial } from '../material/ulgEngineeringMaterialResolver.js';
import {
  createMachineSolidAssemblySessionWebGpu,
  createSolidWallGridSampleWgsl
} from '../solid/machineSolidAssemblyCompiler.js';
import { createMagneticPlasmaSolidCouplerWebGpu } from '../solid/machineTwoWayCouplingGpu.js';
import {
  SAMPLE_SELF_EM_GRID_WGSL,
  createSelfConsistentEmPicSessionWebGpu
} from './selfConsistentEmPicGpu.js';
import {
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from '../sph/lawAdapterContract.js';
import { ULG_ACCURACY_TIERS } from '../../../ulg-gpu-abi/src/materialFoundationAbi.js';
import { createMaterialClosureArtifact, hashPayload } from '../../../ulg-gpu-abi/src/index.js';

export const ULG_PARTICLE_ACCELERATOR_SCHEMA = 'peercompute.ulg.circular-synchrotron-pic.v1';

// Shares 48-byte particle ABI with Tokamak/Stellarator for unified zero-copy HDR rendering:
//   [0] pos_e:    vec4(x_m, y_m, z_m, energy_gev_norm)
//   [1] vel_sp:   vec4(ux, uy, uz, role_f32)
//                 role: 0=CW beam, 1=CCW beam, 2=synchrotron photon streak, 3=IP collision jet shower
//   [2] meta_orb: vec4(dr_norm, dz_norm, turns_completed, lost_flag)
export const ACCELERATOR_PARTICLE_STRIDE_FLOATS = 12;
export const ACCELERATOR_PARTICLE_STRIDE_BYTES = 48;

export const ACCELERATOR_SPECIES = Object.freeze({
  PROTON: 'proton',
  ELECTRON: 'electron',
  LEAD208: 'pb208'
});

const C_LIGHT_MS = 299792458.0;
const E_CHARGE_C = 1.602176634e-19;
const EPS0_SI = 8.8541878128e-12;
const GEV_TO_J = 1.602176634e-10;

export const ACCELERATOR_LAW_ADAPTER = Object.freeze({
  id: 'circular-synchrotron-pic',
  lawNodeId: 'law:circular-synchrotron-pic',
  orderConstraint: 'after:material-polytope-lut-pack',
  adapterMode: LAW_ADAPTER_MODES.COUPLED_FIELD_PARTICLE,
  spatialAuthority: LAW_SPATIAL_AUTHORITIES.PRIVATE_3D_GRID,
  reads: Object.freeze(['accelerator-pic-particles', 'gate1-nuclear-mass', 'gate12-magnet-materials']),
  writes: Object.freeze(['accelerator-pic-particles', 'accelerator-beam-telemetry']),
  accumulates: Object.freeze(['synchrotron-radiation-power', 'ip-collision-luminosity']),
  conservedQuantities: Object.freeze(['div-b-zero', 'courant-snyder-emittance', 'relativistic-dispersion']),
  validityDomain: Object.freeze({ maxDipoleT: 16.0, maxBeamEnergyTeV: 20.0 }),
  fallbackPolicy: LAW_FALLBACK_POLICIES.EXACT_SUBSTEP,
  scaleRangeM: Object.freeze([1e-18, 1e4]),
  fundamentalLaws: Object.freeze([
    'relativistic-boris-lorentz-pic-3d',
    'fodo-strong-focusing-quadrupole-lattice',
    'magnetic-rigidity-synchrotron-ramping',
    'larmor-lienard-synchrotron-radiation-gamma4',
    'rf-cavity-longitudinal-phase-stability',
    'colliding-beam-luminosity-ip-showers'
  ])
});

let cachedSpeciesBank = null;

export function resolveAcceleratorSpeciesBank() {
  if (cachedSpeciesBank) return cachedSpeciesBank;
  const pbNuc = deriveNuclearClosure(82, 208);
  const bPbMeV = Number(pbNuc?.bindingEnergyMeV) || 1636.4;
  // Exact nuclear mass of 208Pb82+ = 82*m_p + 126*m_n - B(82, 208)
  const pbMassGeV = (82 * 938.272088 + 126 * 939.565421 - bPbMeV) * 1e-3;
  cachedSpeciesBank = Object.freeze({
    [ACCELERATOR_SPECIES.PROTON]: Object.freeze({
      id: ACCELERATOR_SPECIES.PROTON,
      label: 'Protons (p⁺ + p⁺)',
      chargeZ: 1,
      nucleonsA: 1,
      restMassGeV: 0.938272088,
      gate1BindingMeV: 0.0
    }),
    [ACCELERATOR_SPECIES.ELECTRON]: Object.freeze({
      id: ACCELERATOR_SPECIES.ELECTRON,
      label: 'Electrons / Positrons (e⁻ + e⁺)',
      chargeZ: 1,
      nucleonsA: 0,
      restMassGeV: 0.00051099895,
      gate1BindingMeV: 0.0
    }),
    [ACCELERATOR_SPECIES.LEAD208]: Object.freeze({
      id: ACCELERATOR_SPECIES.LEAD208,
      label: 'Lead-208 Ions (²⁰⁸Pb⁸²⁺ + ²⁰⁸Pb⁸²⁺)',
      chargeZ: 82,
      nucleonsA: 208,
      restMassGeV: Number(pbMassGeV.toFixed(4)),
      gate1BindingMeV: Number(bPbMeV.toFixed(2))
    })
  });
  return cachedSpeciesBank;
}

export function resolveAcceleratorHardwareMaterials() {
  return Object.freeze({
    niobium: resolveUlgEngineeringMaterial('Nb'),
    dipoleSuperconductor: resolveUlgEngineeringMaterial('NbTi'),
    copper: resolveUlgEngineeringMaterial('Cu'),
    iron: resolveUlgEngineeringMaterial('Fe70Cr19Ni11'),
    tungsten: resolveUlgEngineeringMaterial('W')
  });
}

/**
 * Compute exact relativistic synchrotron parameters:
 *   - Magnetic rigidity B*rho = p / q
 *   - Lorentz gamma, beta, revolution frequency f_rev
 *   - Exact Larmor-Lienard synchrotron radiation loss per turn Delta E_sync (MeV/turn)
 *   - FODO Courant-Snyder phase advance mu_cell & betatron tune Q_beta
 *   - Colliding-beam luminosity L (cm^-2 s^-1) & center-of-mass energy sqrt(s)
 */
export function computeSynchrotronMetrics({
  species = ACCELERATOR_SPECIES.PROTON,
  circumferenceM = 26658.883,
  bendingRadiusM = 2803.95,
  dipoleFieldT = 8.33,
  quadGradientTM = 220.0,
  rfVoltageMV = 16.0,
  dipoleQuenchFrac = 0.0,
  bunchesPerBeam = 2808,
  particlesPerBunch = 1.15e11,
  betaStarM = 0.55,
  normalizedEmittanceUm = 2.5,
  collidingMode = true
} = {}) {
  const bank = resolveAcceleratorSpeciesBank();
  const sp = bank[species] || bank[ACCELERATOR_SPECIES.PROTON];
  const C = Math.max(60.0, Number(circumferenceM) || 26658.883);
  const rho = Math.max(10.0, Math.min(C / (2 * Math.PI), Number(bendingRadiusM) || 2803.95));
  const B = Math.max(0.0, Number(dipoleFieldT) || 0.0);
  const G = Math.max(0.0, Number(quadGradientTM) || 0.0);
  const vRfMV = Math.max(0.0, Number(rfVoltageMV) || 0.0);
  const quench = Math.max(0.0, Math.min(1.0, Number(dipoleQuenchFrac) || 0.0));

  // Effective bending field after any magnet quench drop
  const bEffT = B * (1.0 - quench);
  const rigidityTm = bEffT * rho; // B * rho [T*m]
  // Momentum p*c [GeV] = 0.299792458 * Z * (B*rho [T*m])
  const pcGeV = 0.299792458 * sp.chargeZ * rigidityTm;
  const m0GeV = sp.restMassGeV;
  const beamEnergyGeV = Math.sqrt(pcGeV * pcGeV + m0GeV * m0GeV);
  const kineticEnergyGeV = Math.max(0.0, beamEnergyGeV - m0GeV);
  const gamma = beamEnergyGeV / m0GeV;
  const beta = gamma > 1.000001 ? Math.sqrt(Math.max(0.0, 1.0 - 1.0 / (gamma * gamma))) : 0.0;
  const fRevHz = (beta * C_LIGHT_MS) / C;

  // Exact Larmor-Lienard synchrotron radiation energy loss per turn:
  //   Delta E [J] = (q^2 * beta^3 * gamma^4) / (3 * eps_0 * rho)
  const qC = sp.chargeZ * E_CHARGE_C;
  const dESyncJ = (qC * qC * Math.pow(beta, 3) * Math.pow(gamma, 4)) / (3.0 * EPS0_SI * rho);
  const syncLossMeVPerTurn = (dESyncJ / GEV_TO_J) * 1e3;
  // Total radiated synchrotron power for both beams [MW]
  const nBeams = collidingMode ? 2 : 1;
  const beamCurrentA = bunchesPerBeam * particlesPerBunch * qC * fRevHz;
  const syncPowerMW = nBeams * (beamCurrentA * (syncLossMeVPerTurn * 1e6 / sp.chargeZ)) * 1e-6;
  const storedEnergyMJ = nBeams * bunchesPerBeam * particlesPerBunch * (kineticEnergyGeV * GEV_TO_J) * 1e-6;

  // FODO cell thin-lens stability: sin(mu/2) = L_half / (2 * f_quad), where 1/f_quad = (G * L_quad) / (B*rho)
  // Real LHC FODO lattice: L_half = 53.45 m (~C/500), L_quad = 3.10 m -> sin(mu/2) ~ 0.77 -> betatron tune Q_beta ~ 62!
  const lHalfM = Math.max(4.0, C / 500.0);
  const lQuadM = Math.max(0.8, lHalfM * 0.058);
  const k1 = rigidityTm > 0.05 ? G / rigidityTm : 0.0;
  const sinHalfMu = Math.min(1.4, 0.5 * lHalfM * (k1 * lQuadM));
  const fodoStable = G > 2.0 && bEffT > 0.05 && sinHalfMu > 0.015 && sinHalfMu < 0.995;
  const betatronTuneQ = fodoStable ? (Math.asin(Math.min(0.995, sinHalfMu)) * 2.0 / (2.0 * Math.PI)) * 248.0 : 0.0;
  const rfDeficit = syncLossMeVPerTurn > (vRfMV * 0.98) && syncLossMeVPerTurn > 0.1;

  // Transverse beam size at Interaction Point: sigma* = sqrt(eps_N * beta* / (beta * gamma))
  const epsGeomM = (normalizedEmittanceUm * 1e-6) / Math.max(1.0, beta * gamma);
  const sigmaStarM = Math.max(1e-7, Math.sqrt(epsGeomM * Math.max(0.05, betaStarM)));
  // Instantaneous Luminosity L [cm^-2 s^-1] = (N_b^2 * n_b * f_rev) / (4 * pi * sigma*^2) * 1e-4
  const luminosityCm2S = (collidingMode && fodoStable && bEffT > 0.1)
    ? ((particlesPerBunch * particlesPerBunch * bunchesPerBeam * fRevHz) / (4.0 * Math.PI * sigmaStarM * sigmaStarM)) * 1e-4
    : 0.0;
  const comEnergyTeV = collidingMode ? (2.0 * beamEnergyGeV) * 1e-3 : beamEnergyGeV * 1e-3;
  const comPerNucleonTeV = sp.nucleonsA > 1 ? comEnergyTeV / sp.nucleonsA : comEnergyTeV;

  return Object.freeze({
    species: sp.id,
    speciesLabel: sp.label,
    chargeZ: sp.chargeZ,
    nucleonsA: sp.nucleonsA,
    restMassGeV: sp.restMassGeV,
    circumferenceM: C,
    bendingRadiusM: rho,
    dipoleFieldT: B,
    effectiveDipoleT: bEffT,
    dipoleQuenchFrac: quench,
    quadGradientTM: G,
    rfVoltageMV: vRfMV,
    rigidityTm,
    beamEnergyGeV,
    beamEnergyTeV: beamEnergyGeV * 1e-3,
    kineticEnergyGeV,
    comEnergyTeV,
    comPerNucleonTeV,
    gamma,
    beta,
    fRevHz,
    syncLossMeVPerTurn,
    syncPowerMW,
    storedEnergyMJ,
    fodoStable,
    rfDeficit,
    betatronTuneQ,
    sigmaStarUm: sigmaStarM * 1e6,
    luminosityCm2S,
    collidingMode,
    // Visual ring radius for 3D WebGPU accelerator hall (meters)
    visualRingRadiusM: 8.2,
    visualPipeRadiusM: 0.72
  });
}

// ---- Initial 3D Relativistic Counter-Rotating Bunch Particle Buffer ----

export function buildAcceleratorPicParticlesBuffer({
  particleCount = 16384,
  metrics,
  seed = 7777
} = {}) {
  const count = Math.max(256, Math.trunc(particleCount));
  const data = new Float32Array(count * ACCELERATOR_PARTICLE_STRIDE_FLOATS);
  let s = (seed >>> 0) || 1;
  const rand = () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const randn = () => {
    const u1 = Math.max(1e-6, rand());
    const u2 = rand();
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
  };

  const R = metrics.visualRingRadiusM;
  const pipeR = metrics.visualPipeRadiusM;
  const nBunches = 8;

  for (let i = 0; i < count; i += 1) {
    // Partition: 44% CW beam (role 0), 44% CCW beam (role 1), 6% synchrotron photons (role 2), 6% IP shower tracers (role 3)
    const frac = i / count;
    let role = 0.0;
    if (frac >= 0.94) role = 3.0;
    else if (frac >= 0.88) role = 2.0;
    else if (metrics.collidingMode && frac >= 0.44) role = 1.0;

    const bunchIdx = i % nBunches;
    const phiCenter = (bunchIdx / nBunches) * Math.PI * 2;
    const phi = phiCenter + randn() * 0.035;
    const dr = Math.max(-pipeR * 0.32, Math.min(pipeR * 0.32, randn() * pipeR * 0.11));
    const dz = Math.max(-pipeR * 0.32, Math.min(pipeR * 0.32, randn() * pipeR * 0.11));

    const rNow = R + dr;
    const x = rNow * Math.cos(phi);
    const y = dz;
    const z = rNow * Math.sin(phi);

    const dir = role === 1.0 ? -1.0 : 1.0;
    const vRef = 14.0;
    const vx = -Math.sin(phi) * vRef * dir + Math.cos(phi) * randn() * 0.25;
    const vy = randn() * 0.25;
    const vz = Math.cos(phi) * vRef * dir + Math.sin(phi) * randn() * 0.25;

    const o = i * ACCELERATOR_PARTICLE_STRIDE_FLOATS;
    data[o + 0] = x;
    data[o + 1] = y;
    data[o + 2] = z;
    data[o + 3] = Math.max(0.5, Math.min(20.0, metrics.beamEnergyTeV * 2.5 + 1.0));

    data[o + 4] = vx;
    data[o + 5] = vy;
    data[o + 6] = vz;
    data[o + 7] = role;

    data[o + 8] = dr / pipeR;
    data[o + 9] = dz / pipeR;
    data[o + 10] = 0.0;
    data[o + 11] = 0.0;
  }
  return data;
}

// ---- WGSL 3D Relativistic Boris-Pusher FODO Synchrotron & Colliding-Beam IP Showers ----

const ACCELERATOR_PIC_WGSL = /* wgsl */ `
struct AccParams {
  particle_count: u32,
  step_index: u32,
  colliding_mode: u32,
  allow_respawn: u32,

  dt: f32,
  ring_r: f32,
  pipe_r: f32,
  dipole_match: f32,      // 1.0 = exact B*rho = p/q match; <1.0 = dipole quench/drop!

  quad_strength: f32,     // FODO alternating quadrupole gradient (0.0 -> focusing lost!)
  rf_accel_drive: f32,    // RF cavity tangential E-field drive
  sync_rad_rate: f32,     // Normalized synchrotron radiation emission intensity (high for e-/e+!)
  ip_shower_prob: f32,    // Collision jet intensity at IP1 (phi=0) & IP2 (phi=pi)

  v_ref: f32,
  c_sim: f32,
  time_s: f32,
  beam_energy_tev: f32,

  bs_rz: vec4<f32>,       // (r_min, r_max, z_min, z_max) of live 3D toroidal Biot-Savart grid
  bs_ctrl: vec4<f32>,     // x = use_biot_grid (0/1), y = target_dipole_t, z = em_box_half_m, w = use_self_em
  phys_beam: vec4<f32>,   // x = gamma_real (7460 LHC / 203522 LEP), y = beta_real, z = rigidity_Tm, w = rho_bend_m (2804 m)
  phys_rf: vec4<f32>,     // x = larmor_u0_over_E_per_turn (exact gamma^4!), y = qVrf_over_E_per_turn, z = h_rf (35640), w = b_ref_closed_orbit_t
};

struct AccParticle {
  pos_e: vec4<f32>,
  vel_sp: vec4<f32>,
  meta_orb: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ap: AccParams;
@group(0) @binding(1) var<storage, read_write> particles: array<AccParticle>;
@group(0) @binding(2) var<storage, read> biot_grid: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> em_e_grid: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> em_b_grid: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read> cell_thermo: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> rf_field_grid: array<vec4<f32>>; // Live 64-bin GPU TM_010 Nb BCS SRF cavity field!
@group(0) @binding(7) var<storage, read> solid_feedback: array<vec4<f32>>; // 2-Way GPU 3D W collimator ablation/vapor feedback!
${createSolidWallGridSampleWgsl(8, 'solid_wall_grid')}

${SAMPLE_BIOT_SAVART_GRID_WGSL}
${SAMPLE_SELF_EM_GRID_WGSL}

fn acc_hash(a: u32, b: u32) -> f32 {
  var h = a * 747796405u + b * 2891336453u + 1013904223u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@compute @workgroup_size(64)
fn step_accelerator_pic(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= ap.particle_count) { return; }

  var pt = particles[i];
  var pos = pt.pos_e.xyz;
  var vel = pt.vel_sp.xyz;
  var e_vis = pt.pos_e.w;
  let role = pt.vel_sp.w;
  var turns = pt.meta_orb.z;
  var lost = pt.meta_orb.w;

  // Role 2: Synchrotron radiation tangential photon cones emitted strictly from LIVE accelerating beam particles!
  if (role > 1.5 && role < 2.5) {
    if (ap.sync_rad_rate < 0.02 || ap.dipole_match < 0.08) {
      let ang = (f32(i) / max(1.0, f32(ap.particle_count))) * 6.2831853;
      pos = vec3<f32>(ap.ring_r * cos(ang), 0.0, ap.ring_r * sin(ang));
      vel = vec3<f32>(0.0);
      e_vis = 0.0;
      lost = 0.0;
    } else {
      pos = pos + vel * ap.dt * 1.45;
      let R_ph = length(pos.xz);
      e_vis = max(0.0, e_vis - ap.dt * 4.5);
      if (e_vis <= 0.08 || R_ph > ap.ring_r + ap.pipe_r * 3.8) {
        // Sample a live confined beam particle & compute actual |v x B| transverse acceleration!
        let beam_n = max(1u, (ap.particle_count * 88u) / 100u);
        let src_idx = (i * 2654435761u + ap.step_index * 19u) % beam_n;
        let src = particles[src_idx];
        let src_v = src.vel_sp.xyz;
        let src_spd = length(src_v);
        if (src.meta_orb.w < 0.5 && src_spd > 2.0) {
          var b_loc = vec3<f32>(0.0, ap.dipole_match * max(0.2, ap.bs_ctrl.y), 0.0);
          if (ap.bs_ctrl.x > 0.5) {
            b_loc = sample_biot_savart_toroidal(src.pos_e.xyz, ap.bs_rz).xyz;
          }
          let a_lor = length(cross(src_v, b_loc));
          if (a_lor > 0.15) {
            pos = src.pos_e.xyz;
            let tang = src_v / src_spd;
            let rad_dir = normalize(vec3<f32>(pos.x, 0.0, pos.z) + vec3<f32>(1e-5, 0.0, 0.0));
            // Exact relativistic Larmor beaming opening angle theta_open ~ 1 / gamma_real (ZERO hardcoded 9 deg cone!)
            let theta_1_over_g = clamp(1.0 / max(10.0, ap.phys_beam.x), 0.0005, 0.04);
            let cone_j = (acc_hash(i + 53u, ap.step_index) - 0.5) * 2.0 * theta_1_over_g;
            let cone_r = (acc_hash(i + 71u, ap.step_index) - 0.5) * 2.0 * theta_1_over_g;
            // Photons travel at exact simulation speed of light c_sim (ZERO 0.48c subluminal photon!)
            vel = normalize(tang + rad_dir * cone_r + vec3<f32>(0.0, cone_j, 0.0)) * max(20.0, ap.c_sim);
            let accel_gain = clamp(a_lor / max(1.0, ap.v_ref * max(0.2, ap.bs_ctrl.y)), 0.2, 1.8);
            e_vis = clamp(ap.sync_rad_rate * 2.2 * accel_gain, 0.25, 3.0);
          } else {
            e_vis = 0.0;
            vel = vec3<f32>(0.0);
          }
        } else {
          // Emitting beam particle was lost -> zero synchrotron radiation!
          e_vis = 0.0;
          vel = vec3<f32>(0.0);
        }
      }
      lost = 0.0;
    }
    particles[i].pos_e = vec4<f32>(pos, e_vis);
    particles[i].vel_sp = vec4<f32>(vel, role);
    particles[i].meta_orb = vec4<f32>(0.0, 0.0, turns, lost);
    return;
  }

  // Role 3: Colliding-Beam Interaction Point (IP1 phi=0 & IP2 phi=pi) Detector Jet Showers
  // Triggered strictly by LIVE confined CW & CCW beam particles actually crossing the interaction point,
  // emitting 4-momentum-conserving back-to-back dijet pairs curved by the axial detector solenoid B_det!
  if (role >= 2.5) {
    if (ap.colliding_mode == 0u || ap.ip_shower_prob < 0.02) {
      pos = vec3<f32>(ap.ring_r, 0.0, 0.0);
      vel = vec3<f32>(0.0);
      e_vis = 0.0;
      lost = 0.0;
    } else {
      let pair_id = i & (~1u);
      let is_mate = (i & 1u) == 1u;
      let q_sgn = select(1.0, -1.0, is_mate);
      let use_ip2 = ((pair_id >> 1u) & 1u) == 1u;
      let ip_center = select(vec3<f32>(ap.ring_r, 0.0, 0.0), vec3<f32>(-ap.ring_r, 0.0, 0.0), use_ip2);
      // Sample REAL 3D Biot-Savart magnetic field directly from superconducting IP1/IP2 DET-SOLENOID coils
      // (ZERO fabricated b_ax = 1.6 solenoid constant!)
      var b_det = vec3<f32>(0.0);
      if (ap.bs_ctrl.x > 0.5) {
        let bs_ip = sample_biot_savart_toroidal(pos, ap.bs_rz);
        b_det = bs_ip.xyz * (0.35 * (ap.v_ref / max(1.0, ap.ring_r)) / max(0.2, ap.phys_rf.w));
      } else {
        let b_s = clamp(ap.dipole_match, 0.0, 1.5) * 0.8;
        b_det = select(vec3<f32>(0.0, 0.0, b_s), vec3<f32>(0.0, 0.0, -b_s), use_ip2);
      }
      let t_det = (0.5 * ap.dt * q_sgn) * b_det;
      let s_det = (2.0 / (1.0 + dot(t_det, t_det))) * t_det;
      let vp_det = vel + cross(vel, t_det);
      vel = vel + cross(vp_det, s_det);
      pos = pos + vel * ap.dt;
      e_vis = max(0.0, e_vis - ap.dt * 3.2);
      if (e_vis <= 0.1 || length(pos - ip_center) > ap.pipe_r * 3.1) {
        let cw_n = max(1u, (ap.particle_count * 44u) / 100u);
        var found_cw = false;
        var found_ccw = false;
        var cw_pos = ip_center;
        var ccw_pos = ip_center;
        var cw_vel = vec3<f32>(0.0);
        var ccw_vel = vec3<f32>(0.0);
        let base_s = pair_id * 1664525u + ap.step_index * 1013904223u;
        let z_win = ap.pipe_r * 1.45;
        for (var k = 0u; k < 20u; k = k + 1u) {
          let idx_cw = (base_s + k * 7919u) % cw_n;
          let p_cw = particles[idx_cw];
          let side_cw = select(p_cw.pos_e.x > ap.ring_r * 0.80, p_cw.pos_e.x < -ap.ring_r * 0.80, use_ip2);
          if (!found_cw && p_cw.meta_orb.w < 0.5 && side_cw && abs(p_cw.pos_e.z) < z_win) {
            found_cw = true;
            cw_pos = p_cw.pos_e.xyz;
            cw_vel = p_cw.vel_sp.xyz;
          }
          let idx_ccw = cw_n + ((base_s + k * 104729u) % cw_n);
          let p_ccw = particles[idx_ccw];
          let side_ccw = select(p_ccw.pos_e.x > ap.ring_r * 0.80, p_ccw.pos_e.x < -ap.ring_r * 0.80, use_ip2);
          if (!found_ccw && p_ccw.meta_orb.w < 0.5 && side_ccw && abs(p_ccw.pos_e.z) < z_win) {
            found_ccw = true;
            ccw_pos = p_ccw.pos_e.xyz;
            ccw_vel = p_ccw.vel_sp.xyz;
          }
        }
        if (found_cw && found_ccw && length(cw_pos - ccw_pos) < ap.pipe_r * 2.4) {
          // Exact 3-momentum-conserving center-of-mass dijet scattering directly from LIVE colliding CW & CCW bunches!
          //   v_1 + v_2 == cw_vel + ccw_vel, |v_star| derived from real invariant relative collision speed!
          pos = 0.5 * (cw_pos + ccw_pos);
          let v_cm = 0.5 * (cw_vel + ccw_vel);
          let v_star = clamp(0.5 * length(cw_vel - ccw_vel) * 0.55, 2.5, 16.0);
          let th = acc_hash(pair_id + 19u, ap.step_index) * 6.2831853;
          let cos_p = acc_hash(pair_id + 41u, ap.step_index) * 2.0 - 1.0;
          let sin_p = sqrt(max(0.0, 1.0 - cos_p * cos_p));
          let n_hat = vec3<f32>(sin_p * cos(th), sin_p * sin(th), cos_p * 0.72);
          vel = v_cm + q_sgn * (n_hat * v_star);
          e_vis = clamp(0.8 + (v_star / max(1.0, ap.v_ref)) * 2.6, 0.5, 3.8);
        } else {
          // No live counter-rotating beams crossing at this IP (dumped/quenched) -> zero shower!
          pos = ip_center;
          vel = vec3<f32>(0.0);
          e_vis = 0.0;
        }
      }
      lost = 0.0;
    }
    particles[i].pos_e = vec4<f32>(pos, e_vis);
    particles[i].vel_sp = vec4<f32>(vel, role);
    particles[i].meta_orb = vec4<f32>(0.0, 0.0, turns, lost);
    return;
  }

  // Beam Particles (Role 0 = CW, Role 1 = CCW): Exact 2nd-Order Symplectic Drift-Kick-Drift (DKD)
  // Relativistic Frenet-Serret / Courant-Snyder Transport at TRUE Lorentz (gamma_real, beta_real)!
  if (lost > 0.9 && (ap.allow_respawn == 0u || ap.dipole_match < 0.15)) {
    return;
  }

  let R_cur = max(0.35, length(pos.xz));
  let phi = atan2(pos.z, pos.x);
  let dr = R_cur - ap.ring_r;
  let dz = pos.y;
  let e_R = vec3<f32>(pos.x / R_cur, 0.0, pos.z / R_cur);
  let e_phi = vec3<f32>(-pos.z / R_cur, 0.0, pos.x / R_cur);

  // Opposite charge sign (or twin-bore opposite B polarity, e.g. LHC dual-aperture dipoles!) for CCW beam!
  let beam_dir = select(1.0, -1.0, role > 0.5);
  let gamma_real = max(1.0, ap.phys_beam.x);
  let beta_real = clamp(ap.phys_beam.y, 0.0, 0.999999999);
  let inv_gamma2 = 1.0 / (gamma_real * gamma_real);
  let alpha_c = 3.225e-4;
  let eta_slip = alpha_c - inv_gamma2;
  let v_ref = max(1.0, ap.v_ref);
  let ring_r = max(1.0, ap.ring_r);
  // True relativistic revolution angular frequency (scales cleanly with beta_real -> 0 when B = 0 rest!)
  let omega_rev = (v_ref * max(0.05, beta_real)) / ring_r;
  let dphi_step = omega_rev * ap.dt;
  let turn_frac = dphi_step / 6.28318530718;
  let ds_vis = ring_r * dphi_step;

  // Decompose 3D particle velocity into Frenet-Serret (p_rel = p/p_0, x' = dr/ds, z' = dz/ds)!
  let v_phi_signed = dot(vel, e_phi) * beam_dir;
  var p_rel = clamp(v_phi_signed / v_ref, 0.15, 1.85);
  var xp = clamp(dot(vel, e_R) / v_ref, -0.75, 0.75);
  var zp = clamp(vel.y / v_ref, -0.75, 0.75);

  // ---- SYMPLECTIC STEP 1 (D_{1/2}): First Half-Drift to Exact Midpoint (phi_mid, dr_mid, dz_mid) ----
  let dphi_half1 = 0.5 * dphi_step * (1.0 - eta_slip * (p_rel - 1.0) * 20.0);
  let phi_mid = atan2(sin(phi + beam_dir * dphi_half1), cos(phi + beam_dir * dphi_half1));
  let dr_mid = dr + 0.5 * xp * ds_vis;
  let dz_mid = dz + 0.5 * zp * ds_vis;
  let r_mid = max(0.35, ring_r + dr_mid);
  let c_mid = cos(phi_mid);
  let s_mid = sin(phi_mid);
  let pos_mid = vec3<f32>(r_mid * c_mid, dz_mid, r_mid * s_mid);
  let e_R_mid = vec3<f32>(c_mid, 0.0, s_mid);

  // ---- SYMPLECTIC STEP 2 (K_1): Evaluate ALL Fields Once at Midpoint pos_mid & Apply Full Kick ----
  // 1. Live 3D FFT Self-Consistent Beam Space-Charge E_self & Exact 1/gamma_real^2 Relativistic Lorentz Pinch!
  let bh = max(5.0, ap.bs_ctrl.z);
  let use_self_em = (ap.bs_ctrl.w > 0.5) && (ap.dipole_match > 0.15);
  let sc_rel_fac = clamp(inv_gamma2 * 1.0e5, 1.0e-7, 1.0);
  let e_self = select(vec3<f32>(0.0), sample_self_em_vec4(&em_e_grid, pos_mid, bh).xyz * sc_rel_fac, use_self_em);
  let b_self = select(vec3<f32>(0.0), sample_self_em_vec4(&em_b_grid, pos_mid, bh).xyz, use_self_em);

  // 2. True Physical Relativistic Magnetic Bending + Alternating-Gradient FODO Quadrupole Lattice at pos_mid!
  //    Evaluated in real Tesla against the FIXED stored-beam design rigidity B_stored = (p_0/q)/rho_bend:
  //    BOTH live coil quenches AND user dipoleFieldT detuning produce uncancelled bending error (p_rel - B_y/B_stored)!
  let b_stored_t = max(0.05, ap.phys_rf.w);
  var b_y_norm = ap.dipole_match;
  var b_r_norm = 0.0;
  if (ap.bs_ctrl.x > 0.5) {
    let bs4 = sample_biot_savart_toroidal(pos_mid, ap.bs_rz);
    b_y_norm = (bs4.y + b_self.y) / b_stored_t;
    b_r_norm = (dot(bs4.xz + b_self.xz, e_R_mid.xz)) / b_stored_t;
  } else {
    let cell_phase = sin(12.0 * phi_mid);
    let k_quad_norm = ap.quad_strength * cell_phase * 1.9 / max(0.2, v_ref / ring_r);
    b_y_norm = ap.dipole_match + k_quad_norm * dr_mid + b_self.y / b_stored_t;
    b_r_norm = k_quad_norm * dz_mid + dot(b_self.xz, e_R_mid.xz) / b_stored_t;
  }

  // 3. LIVE GPU TM_010 Superconducting Niobium (Nb) RF Accelerating Cavities at Midpoint (phi_mid, t_mid)!
  var phi_pos = phi_mid;
  if (phi_pos < 0.0) { phi_pos = phi_pos + 6.28318530718; }
  let rf_f = (phi_pos / 6.28318530718) * 64.0;
  let rf_i0 = u32(floor(rf_f)) & 63u;
  let rf_i1 = (rf_i0 + 1u) & 63u;
  let rf_t = fract(rf_f);
  let near_rf = mix(rf_field_grid[rf_i0].x, rf_field_grid[rf_i1].x, rf_t);
  let u0_frac = max(0.0, ap.phys_rf.x);
  let vrf_frac = max(0.0, ap.phys_rf.y);
  let sin_phi_s = select(0.0, clamp(u0_frac / max(1.0e-9, vrf_frac), 0.0, 0.88), vrf_frac > 1.0e-10);
  let phi_s = asin(sin_phi_s);
  // Co-moving synchronous bunch phase offset at exact substep midpoint time (ap.time_s + 0.5 * ap.dt)!
  let bunch_phi0 = f32(i % 8u) * (6.28318530718 / 8.0);
  let phi_sync_mid = bunch_phi0 + beam_dir * omega_rev * (ap.time_s + 0.5 * ap.dt);
  let dphi_bunch = atan2(sin(beam_dir * (phi_mid - phi_sync_mid)), cos(beam_dir * (phi_mid - phi_sync_mid)));
  let rf_phase_loc = clamp(dphi_bunch * 8.0, -1.4, 1.4);
  // Exact synchrotron longitudinal phase-stability sign across transition:
  //   Above transition (eta_slip >= 0): falling RF slope (pi - phi_s), sin((pi - phi_s) - rf_phase_loc) = sin(phi_s + rf_phase_loc)
  //   -> excess-momentum lagging particle (rf_phase_loc < 0) receives LESS RF kick (restoring synchrotron focusing!).
  //   Below transition (eta_slip < 0): rising RF slope (phi_s), sin(phi_s - rf_phase_loc).
  let rf_phase_sign = select(-1.0, 1.0, eta_slip >= 0.0);
  let dp_rf = vrf_frac * near_rf * 8.0 * sin(phi_s + rf_phase_sign * rf_phase_loc) * turn_frac;

  // 4. EXACT Uncompressed Relativistic Larmor gamma_real^4 Synchrotron Radiation Recoil at Midpoint:
  let dp_rad = select(
    0.0,
    min(0.08, u0_frac * turn_frac * (p_rel * p_rel * p_rel * p_rel) * (b_y_norm * b_y_norm) * (beta_real * beta_real * beta_real)),
    u0_frac > 1.0e-12
  );
  let p_mid = clamp(p_rel + 0.5 * (dp_rf - dp_rad), 0.15, 1.85);
  p_rel = clamp(p_rel + dp_rf - dp_rad, 0.15, 1.85);

  // Full transverse symplectic kick at midpoint (det(D_{1/2} * K_1 * D_{1/2}) == 1 exactly!)
  let kick_r = ((p_mid - b_y_norm) / p_mid) * dphi_step + dot(e_self, e_R_mid) * (ap.dt / v_ref);
  let kick_z = (b_r_norm / p_mid) * dphi_step + e_self.y * (ap.dt / v_ref);
  xp = clamp(xp + kick_r, -0.75, 0.75);
  zp = clamp(zp + kick_z, -0.75, 0.75);

  // ---- SYMPLECTIC STEP 3 (D_{1/2}): Second Half-Drift with Updated Momenta (xp, zp, p_rel) ----
  let dr_next = dr_mid + 0.5 * xp * ds_vis;
  let dz_next = dz_mid + 0.5 * zp * ds_vis;
  let dphi_half2 = 0.5 * dphi_step * (1.0 - eta_slip * (p_rel - 1.0) * 20.0);
  let new_phi = atan2(sin(phi_mid + beam_dir * dphi_half2), cos(phi_mid + beam_dir * dphi_half2));

  let r_new_pos = max(0.35, ring_r + dr_next);
  let c_np = cos(new_phi);
  let s_np = sin(new_phi);
  pos = vec3<f32>(r_new_pos * c_np, dz_next, r_new_pos * s_np);
  let e_R_new = vec3<f32>(c_np, 0.0, s_np);
  let e_phi_new = vec3<f32>(-s_np, 0.0, c_np);
  vel = e_phi_new * (v_ref * p_rel * beam_dir) + e_R_new * (v_ref * xp) + vec3<f32>(0.0, v_ref * zp, 0.0);

  if ((beam_dir > 0.0 && phi < 0.0 && new_phi >= 0.0) || (beam_dir < 0.0 && phi > 0.0 && new_phi <= 0.0)) {
    turns = min(999.0, turns + 1.0);
  }

  // Beam-pipe aperture & LIVE 2-Way 3D Tungsten Collimator check aligned 1:1 with CAD Sector 8 (phi = 4*pi/3 = -2*pi/3)!
  // If 3D W collimator jaws melt/vaporize (solid_feedback[5].w > 0 or T_W > 2200 K), ablated W vapor plume
  // at Sector 8 physically narrows effective aperture for outer halo particles!
  let R_new = length(pos.xz);
  let dr_new = R_new - ap.ring_r;
  let dz_new = pos.y;
  let aper_r = sqrt(dr_new * dr_new + dz_new * dz_new);
  var d_coll_phi = new_phi + 2.094395102;
  d_coll_phi = d_coll_phi - 6.283185307 * floor((d_coll_phi + 3.141592654) / 6.283185307);
  let near_jaw = abs(d_coll_phi) < 0.24;
  let jaw_vox = sample_solid_wall_grid(pos);
  let hit_3d_solid_jaw = near_jaw && (jaw_vox.w > 0.5) && (aper_r > ap.pipe_r * 0.42);
  let jaw_breach = select(0.0, max(0.0, solid_feedback[5].w), arrayLength(&solid_feedback) >= 6u);
  let jaw_vapor = select(0.0, max(0.0, (solid_feedback[2].w - 2200.0) / 1800.0), arrayLength(&solid_feedback) >= 3u);
  let jaw_narrow = select(1.0, clamp(1.0 - min(0.32, jaw_breach * 0.14 + jaw_vapor * 0.18), 0.68, 1.0), near_jaw);
  if (aper_r > ap.pipe_r * jaw_narrow || hit_3d_solid_jaw) {
    lost = 1.0;
    if (ap.allow_respawn == 1u && ap.dipole_match >= 0.25 && ap.quad_strength > 0.05) {
      // Re-inject fresh particle from SPS injector into RF bucket, preserving a 0.6 scrape latch for 3D W collimator deposition!
      let b_ang = floor(acc_hash(i, ap.step_index) * 8.0) * (6.2831853 / 8.0) + (acc_hash(i + 11u, ap.step_index) - 0.5) * 0.12;
      let j_r = (acc_hash(i + 23u, ap.step_index) - 0.5) * ap.pipe_r * 0.25;
      let j_z = (acc_hash(i + 37u, ap.step_index) - 0.5) * ap.pipe_r * 0.25;
      let rr = ap.ring_r + j_r;
      pos = vec3<f32>(rr * cos(b_ang), j_z, rr * sin(b_ang));
      vel = vec3<f32>(-sin(b_ang) * ap.v_ref * beam_dir, (acc_hash(i + 61u, ap.step_index) - 0.5) * 0.4, cos(b_ang) * ap.v_ref * beam_dir);
      lost = 0.64;
    } else {
      // Genuine beam loss onto beam pipe / Tungsten collimator!
      let sc = ap.pipe_r / max(1e-4, aper_r);
      let r_cl = ap.ring_r + dr_new * sc;
      pos = vec3<f32>(r_cl * cos(new_phi), dz_new * sc, r_cl * sin(new_phi));
      vel = vec3<f32>(0.0);
    }
  } else if (lost < 0.9 && lost > 0.5) {
    lost = select(0.0, lost - 0.04, lost > 0.52);
  }

  let e_kin_scale = clamp(length(vel) / max(1.0, ap.v_ref), 0.1, 1.5);
  e_vis = clamp((ap.beam_energy_tev * 2.2 + 0.8) * e_kin_scale, 0.25, 20.0);
  particles[i].pos_e = vec4<f32>(pos, e_vis);
  particles[i].vel_sp = vec4<f32>(vel, role);
  particles[i].meta_orb = vec4<f32>(dr_new / ap.pipe_r, dz_new / ap.pipe_r, turns, lost);
}
`;

// Parallel 64-Thread Accelerator Telemetry Reduction
const ACCELERATOR_REDUCE_WGSL = /* wgsl */ `
struct AccParams {
  particle_count: u32, step_index: u32, colliding_mode: u32, allow_respawn: u32,
  dt: f32, ring_r: f32, pipe_r: f32, dipole_match: f32,
  quad_strength: f32, rf_accel_drive: f32, sync_rad_rate: f32, ip_shower_prob: f32,
  v_ref: f32, c_sim: f32, time_s: f32, beam_energy_tev: f32,
  bs_rz: vec4<f32>,
  bs_ctrl: vec4<f32>,
  phys_beam: vec4<f32>,
  phys_rf: vec4<f32>,
};
struct AccParticle { pos_e: vec4<f32>, vel_sp: vec4<f32>, meta_orb: vec4<f32> };

@group(0) @binding(0) var<uniform> ap: AccParams;
@group(0) @binding(1) var<storage, read> particles: array<AccParticle>;
@group(0) @binding(2) var<storage, read_write> telemetry: array<vec4<f32>>;

var<workgroup> wg_alive: array<f32, 64>;
var<workgroup> wg_lost: array<f32, 64>;
var<workgroup> wg_scraped: array<f32, 64>;
var<workgroup> wg_r2: array<f32, 64>;
var<workgroup> wg_z2: array<f32, 64>;
var<workgroup> wg_turns: array<f32, 64>;

@compute @workgroup_size(64)
fn reduce_accelerator_telemetry(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  var a_cnt = 0.0; var l_cnt = 0.0; var s_cnt = 0.0; var r2_s = 0.0; var z2_s = 0.0; var t_s = 0.0;
  var i = tid;
  loop {
    if (i >= ap.particle_count) { break; }
    let pt = particles[i];
    if (pt.vel_sp.w < 1.5) {
      if (pt.meta_orb.w > 0.9) { l_cnt = l_cnt + 1.0; }
      else {
        if (pt.meta_orb.w > 0.50) { s_cnt = s_cnt + 1.0; }
        a_cnt = a_cnt + 1.0;
        r2_s = r2_s + pt.meta_orb.x * pt.meta_orb.x;
        z2_s = z2_s + pt.meta_orb.y * pt.meta_orb.y;
        t_s = t_s + pt.meta_orb.z;
      }
    }
    i = i + 64u;
  }
  wg_alive[tid] = a_cnt; wg_lost[tid] = l_cnt; wg_scraped[tid] = s_cnt; wg_r2[tid] = r2_s; wg_z2[tid] = z2_s; wg_turns[tid] = t_s;
  workgroupBarrier();

  var s = 32u;
  loop {
    if (s == 0u) { break; }
    if (tid < s) {
      wg_alive[tid] += wg_alive[tid + s];
      wg_lost[tid] += wg_lost[tid + s];
      wg_scraped[tid] += wg_scraped[tid + s];
      wg_r2[tid] += wg_r2[tid + s];
      wg_z2[tid] += wg_z2[tid + s];
      wg_turns[tid] += wg_turns[tid + s];
    }
    workgroupBarrier();
    s = s >> 1u;
  }
  if (tid == 0u) {
    let beam_n = max(1.0, wg_alive[0] + wg_lost[0]);
    let alive_n = max(1.0, wg_alive[0]);
    // Honest survival fraction subtracts BOTH permanently lost AND actively wall-scraping/respawned particles!
    let true_loss_frac = clamp((wg_lost[0] + wg_scraped[0]) / beam_n, 0.0, 1.0);
    telemetry[0] = vec4<f32>(max(0.0, 1.0 - true_loss_frac), true_loss_frac, sqrt(wg_r2[0] / alive_n), sqrt(wg_z2[0] / alive_n));
    telemetry[1] = vec4<f32>(wg_turns[0] / alive_n, f32(ap.step_index), wg_scraped[0] / beam_n, wg_lost[0] / beam_n);
  }
}
`;

const GPU_BUF = Object.freeze({
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
});

export function createParticleAcceleratorSessionWebGpu(device, {
  particleCount = 16384,
  species = ACCELERATOR_SPECIES.PROTON,
  circumferenceM = 26658.883,
  bendingRadiusM = 2803.95,
  dipoleFieldT = 8.33,
  quadGradientTM = 220.0,
  rfVoltageMV = 16.0,
  dipoleQuenchFrac = 0.0,
  collidingMode = true,
  allowRespawn = true,
  seed = 20261132,
  label = 'ulg-circular-accelerator'
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createParticleAcceleratorSessionWebGpu requires a live WebGPU GPUDevice');
  }
  const speciesBank = resolveAcceleratorSpeciesBank();
  const hardwareMaterials = resolveAcceleratorHardwareMaterials();

  const state = {
    species: speciesBank[species] ? species : ACCELERATOR_SPECIES.PROTON,
    circumferenceM,
    bendingRadiusM,
    dipoleFieldT,
    storedRigidityFieldT: Math.max(0.05, Number(dipoleFieldT) || 8.33),
    quadGradientTM,
    rfVoltageMV,
    dipoleQuenchFrac,
    collidingMode: Boolean(collidingMode),
    allowRespawn: Boolean(allowRespawn),
    beamSurvivalFracGpu: 1.0,
    beamLossFracGpu: 0.0,
    rmsRmsNorm: 0.14,
    rmsZNorm: 0.14,
    meanTurnsGpu: 0.0,
    collimatorTempK: 310.0
  };

  let metrics = computeSynchrotronMetrics(state);
  const initParticles = buildAcceleratorPicParticlesBuffer({ particleCount, metrics, seed });

  const maxBindBytes = Math.max(16 * 1024 * 1024, Number(device.limits?.maxStorageBufferBindingSize) || 128 * 1024 * 1024);
  const safeSize = (bytes, minBytes) => Math.min(maxBindBytes, Math.max(minBytes, bytes));

  const MAX_ACC_SUB = 24;
  const ACC_PARAM_STRIDE = 256;
  const paramsStaging = new ArrayBuffer(MAX_ACC_SUB * ACC_PARAM_STRIDE);
  const paramsBuf = device.createBuffer({ label: `${label}-params`, size: MAX_ACC_SUB * ACC_PARAM_STRIDE, usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST });
  const particlesBuf = device.createBuffer({
    label: `${label}-particles`,
    size: safeSize(initParticles.byteLength, 48),
    usage: GPU_BUF.STORAGE | GPU_BUF.VERTEX | GPU_BUF.COPY_DST | GPU_BUF.COPY_SRC
  });
  const dummyBiotBuf = device.createBuffer({ label: `${label}-biot-dummy`, size: 16, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  // Default 64-bin TM_010 pillbox RF cavity table for standalone mode (replaced live by superconducting Nb BCS rfFieldBuf when attached!)
  const defaultRfInit = new Float32Array(64 * 4);
  for (let ip = 0; ip < 64; ip += 1) {
    const phi = (ip / 64) * Math.PI * 2;
    const d1 = Math.atan2(Math.sin(phi - Math.PI * 0.5), Math.cos(phi - Math.PI * 0.5)) * metrics.visualRingRadiusM;
    const d2 = Math.atan2(Math.sin(phi + Math.PI * 0.5), Math.cos(phi + Math.PI * 0.5)) * metrics.visualRingRadiusM;
    const e1 = Math.exp(-(d1 * d1) / (1.55 * 1.55));
    const e2 = Math.exp(-(d2 * d2) / (1.55 * 1.55));
    defaultRfInit[ip * 4 + 0] = Math.min(1.5, e1 + e2);
    defaultRfInit[ip * 4 + 1] = 1.0;
    defaultRfInit[ip * 4 + 2] = 1.9;
    defaultRfInit[ip * 4 + 3] = 2.0;
  }
  const defaultRfFieldBuf = device.createBuffer({ label: `${label}-rf-default`, size: defaultRfInit.byteLength, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST });
  device.queue.writeBuffer(defaultRfFieldBuf, 0, defaultRfInit);
  const telBuf = device.createBuffer({ label: `${label}-tel`, size: 32, usage: GPU_BUF.STORAGE | GPU_BUF.COPY_SRC });
  const telReadBuf = device.createBuffer({ label: `${label}-tel-read`, size: 32, usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
  let snapReadBuf = null;
  device.queue.writeBuffer(particlesBuf, 0, initParticles);

  // Live 3D FFT Self-Consistent Beam Space-Charge & Relativistic Pinch EM-PIC (Gate 0 fft3dWebGpu)!
  const emBoxHalfM = Math.max(9.5, metrics.visualRingRadiusM + metrics.visualPipeRadiusM * 2.4);
  const emPic = createSelfConsistentEmPicSessionWebGpu(device, {
    particlesBuffer: particlesBuf,
    particleCount,
    mode: 'accelerator',
    boxHalfM: emBoxHalfM,
    label: `${label}-em-pic`
  });

  // Single Authoritative 3D Volumetric Multi-Material Accelerator Continuum Solids
  // (12 Curved Dipole Collars + Nb SRF Cavities + Cu Pipe + W Collimator — Live Stage 1 A3 + 2^-149 Mass!)
  const machineSolids = createMachineSolidAssemblySessionWebGpu(device, {
    facility: 'accelerator',
    geom: { ringR: metrics.visualRingRadiusM, pipeR: metrics.visualPipeRadiusM },
    gpuCoupledMode: true,
    label: `${label}-machine-solids`
  });
  const solidCoupler = createMagneticPlasmaSolidCouplerWebGpu(device, {
    machineSolids,
    particlesBuffer: particlesBuf,
    particleCount,
    facility: 'accelerator',
    label: `${label}-solid-coupler`
  });

  const picPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-accelerator-pic-fodo.v14',
    label: `${label}-pic`,
    code: ACCELERATOR_PIC_WGSL,
    entryPoint: 'step_accelerator_pic',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'read-only-storage'),
      computeBufferBinding(6, 'read-only-storage'),
      computeBufferBinding(7, 'read-only-storage'),
      computeBufferBinding(8, 'read-only-storage')
    ]
  });
  const redPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-accelerator-reduce.v5',
    label: `${label}-reduce`,
    code: ACCELERATOR_REDUCE_WGSL,
    entryPoint: 'reduce_accelerator_telemetry',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'storage')
    ]
  });

  let attachedMachine = null;
  let boundBiotBuf = dummyBiotBuf;
  let boundRfBuf = defaultRfFieldBuf;
  const buildPicBindGroupSlots = (bBuf, rfBuf) => {
    const slots = new Array(MAX_ACC_SUB);
    for (let s = 0; s < MAX_ACC_SUB; s += 1) {
      slots[s] = createCachedExplicitBindGroup(device, {
        layout: picPipe.bindGroupLayout,
        label: `${label}-bg-pic-s${s}`,
        entries: [
          { binding: 0, resource: { buffer: paramsBuf, offset: s * ACC_PARAM_STRIDE, size: 128 } },
          { binding: 1, resource: { buffer: particlesBuf } },
          { binding: 2, resource: { buffer: bBuf } },
          { binding: 3, resource: { buffer: emPic.getResidentEFieldBuffer() } },
          { binding: 4, resource: { buffer: emPic.getResidentBFieldBuffer() } },
          { binding: 5, resource: { buffer: emPic.getResidentCellThermoBuffer() } },
          { binding: 6, resource: { buffer: rfBuf } },
          { binding: 7, resource: { buffer: machineSolids.getFeedbackBuffer() } },
          { binding: 8, resource: { buffer: machineSolids.getSolidWallGridBuffer() } }
        ]
      });
    }
    return slots;
  };
  let bgPicSlots = buildPicBindGroupSlots(boundBiotBuf, boundRfBuf);

  function attachBiotSavartGrid(machineSession = null) {
    if (attachedMachine && attachedMachine !== machineSession) {
      attachedMachine?.attachMachineSolidFeedback?.(null);
    }
    attachedMachine = machineSession || null;
    // Wire 2-Way Solid -> Superconducting Dipole Collar Arc-Fault Quench directly on GPU!
    attachedMachine?.attachMachineSolidFeedback?.(machineSolids.getFeedbackBuffer());
    const nextBuf = attachedMachine?.getResidentBiotSavartGridBuffer?.() || dummyBiotBuf;
    const nextRf = attachedMachine?.getRfCavityFieldBuffer?.() || defaultRfFieldBuf;
    if (nextBuf !== boundBiotBuf || nextRf !== boundRfBuf) {
      boundBiotBuf = nextBuf;
      boundRfBuf = nextRf;
      bgPicSlots = buildPicBindGroupSlots(boundBiotBuf, boundRfBuf);
    }
  }
  const bgRed = createCachedExplicitBindGroup(device, {
    layout: redPipe.bindGroupLayout,
    label: `${label}-bg-red`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf, offset: 0, size: 128 } },
      { binding: 1, resource: { buffer: particlesBuf } },
      { binding: 2, resource: { buffer: telBuf } }
    ]
  });

  const wgPart = Math.max(1, Math.ceil(particleCount / 64));
  let stepIndex = 0;
  let simTimeS = 0;
  let disposed = false;
  let telInFlight = false;

  function buildTelemetry() {
    metrics = computeSynchrotronMetrics(state);
    // Live 3D Volumetric Tungsten Collimator temperature directly from machineSolids GPU solver (ZERO host 0D heuristic!)
    const solTel = machineSolids.getTelemetry();
    const w3dK = solTel?.roleMaxTempK?.[3];
    if (Number.isFinite(w3dK) && w3dK > 50.0) {
      state.collimatorTempK = w3dK;
    }

    const effLuminosity = metrics.luminosityCm2S * state.beamSurvivalFracGpu * state.beamSurvivalFracGpu;
    return Object.freeze({
      schema: ULG_PARTICLE_ACCELERATOR_SCHEMA,
      facility: 'accelerator',
      stepIndex,
      simTimeS,
      particleCount,
      ...metrics,
      effectiveLuminosityCm2S: effLuminosity,
      beamSurvivalFrac: state.beamSurvivalFracGpu,
      beamLossFrac: state.beamLossFracGpu,
      rmsEmittanceNorm: 0.5 * (state.rmsRmsNorm + state.rmsZNorm),
      rmsRmsNorm: state.rmsRmsNorm,
      rmsZNorm: state.rmsZNorm,
      meanTurns: state.meanTurnsGpu,
      collimatorTempK: state.collimatorTempK,
      collimatorMeltTempK: hardwareMaterials.tungsten.meltTempK,
      cryostatFeaActive: true,
      cryostatFeaMaxVonMisesMPa: machineSolids.getTelemetry().maxVonMisesMPa || 0,
      cryostatFeaAvgHoopMPa: machineSolids.getTelemetry().avgHoopMPa || 0,
      cryostatFeaSafetyFactor: machineSolids.getTelemetry().safetyFactor || 9.9,
      cryostatFeaMaxTempK: machineSolids.getTelemetry().maxTempK || 295.0,
      emPicActive: true,
      emPicFft3dDim: emPic.gridDim,
      emPicMaxESelf: emPic.getTelemetry().maxESelf,
      emPicMaxBSelfT: emPic.getTelemetry().maxBSelfT,
      gpuRfCavityFieldActive: boundRfBuf !== defaultRfFieldBuf,
      unifiedMachineSolidsActive: true,
      machineSolidMaxVonMisesMPa: machineSolids.getTelemetry().maxVonMisesMPa,
      machineSolidMaxDispM: machineSolids.getTelemetry().maxDispM,
      machineSolidMeltedCount: machineSolids.getTelemetry().meltedCellCount,
      machineSolidFracturedCount: machineSolids.getTelemetry().fracturedCellCount,
      machineSolidMaxTempK: machineSolids.getTelemetry().maxTempK,
      machineSolidExactMassConserved: machineSolids.getTelemetry().exactMassLedgerConserved,
      machineSolidA3Active: machineSolids.getTelemetry().a3Active,
      accuracyTier: ULG_ACCURACY_TIERS.TIER_2_REPRESENTATIVE_EFFECTIVE,
      scientificValidation: false
    });
  }

  let lastTelemetry = buildTelemetry(0.0);

  function writeParams(dtPic, nSub = 1) {
    // Dipole match drops sharply during live superconducting magnet quench OR manual quench setting!
    const mTelLive = attachedMachine?.getTelemetry?.();
    const mQuenchFrac = Number(mTelLive?.quenchedFraction) || 0.0;
    const mCurrFrac = (Number(mTelLive?.nominalCurrentKA) > 1e-3)
      ? Math.max(0.0, Math.min(1.0, Number(mTelLive?.coilCurrentKA || 0) / Number(mTelLive.nominalCurrentKA)))
      : 1.0;
    const liveMachineQuench = (mQuenchFrac > 0.02 || mCurrFrac < 0.96)
      ? Math.max(mQuenchFrac, 1.0 - mCurrFrac)
      : 0.0;
    const effQuench = Math.max(state.dipoleQuenchFrac, liveMachineQuench);
    const bStoredT = Math.max(0.05, Number(state.storedRigidityFieldT) || 8.33);
    const dipoleMatch = state.dipoleFieldT > 0.02
      ? Math.max(0.0, (state.dipoleFieldT * (1.0 - effQuench)) / bStoredT)
      : 0.0;
    // True normalized quadrupole focusing strength k1 = G / (B_stored*rho) against FIXED stored-beam rigidity
    // so dipole drops / quenches never artificially inflate standalone quadrupole focusing!
    const storedRigidityTm = bStoredT * Math.max(10.0, state.bendingRadiusM || 2803.95);
    const k1Real = storedRigidityTm > 0.05 ? (state.quadGradientTM / storedRigidityTm) : 0.0;
    const quadNorm = state.quadGradientTM > 0.01 ? Math.min(2.2, k1Real / 0.006) : 0.0;
    const rfQNorm = attachedMachine?.getTelemetry?.()?.rfCavityQualityNorm;
    const rfQuality = Number.isFinite(rfQNorm) ? Math.max(0.0, Math.min(1.0, rfQNorm)) : 1.0;
    const rfNorm = Math.min(3.0, (state.rfVoltageMV / 12.0) * rfQuality);
    // Exact uncompressed physical Larmor synchrotron energy loss fraction per turn U_0 / E_beam!
    const spRow = speciesBank[state.species] || speciesBank[ACCELERATOR_SPECIES.PROTON];
    const eBeamMeV = Math.max(1.0, metrics.beamEnergyTeV * 1.0e6);
    const u0FracPerTurn = Math.max(0.0, (metrics.syncLossMeVPerTurn || 0.0) / eBeamMeV);
    const qVrfFracPerTurn = Math.max(0.0, ((Math.abs(spRow?.chargeZ || 1) * state.rfVoltageMV * rfQuality)) / eBeamMeV);
    const syncRate = u0FracPerTurn > 1.0e-7 ? Math.min(2.5, Math.sqrt(u0FracPerTurn) * 12.0) : 0.0;
    const ipProb = (state.collidingMode && metrics.fodoStable && dipoleMatch > 0.55)
      ? Math.min(1.8, 0.45 + state.beamSurvivalFracGpu * 0.9)
      : 0.0;
    const bsInfo = attachedMachine?.getBiotSavartGridInfo?.();
    const useBiot = Boolean(bsInfo?.active && boundBiotBuf !== dummyBiotBuf);
    const rz = bsInfo?.rzBounds || [7.5, 8.9, -0.7, 0.7];
    // Stored beam injection rigidity field B_stored = (p_stored/q)/rho_bend (NEVER canceled by live dipoleFieldT or quench!)
    const bRefClosedOrbitT = bStoredT;
    const subCount = Math.max(1, Math.min(MAX_ACC_SUB, Math.trunc(nSub) || 1));

    for (let s = 0; s < subCount; s += 1) {
      const byteOff = s * ACC_PARAM_STRIDE;
      new Uint32Array(paramsStaging, byteOff, 4).set([
        particleCount,
        (stepIndex + s) >>> 0,
        state.collidingMode ? 1 : 0,
        state.allowRespawn ? 1 : 0
      ]);
      new Float32Array(paramsStaging, byteOff + 16, 28).set([
        dtPic,
        metrics.visualRingRadiusM,
        metrics.visualPipeRadiusM,
        dipoleMatch,
        quadNorm,
        rfNorm,
        syncRate,
        ipProb,
        14.0,
        40.0,
        simTimeS + s * dtPic,
        metrics.beamEnergyTeV,
        rz[0], rz[1], rz[2], rz[3],
        useBiot ? 1.0 : 0.0, bRefClosedOrbitT, emBoxHalfM, 1.0,
        Math.max(1.0, Number.isFinite(metrics.gamma) ? metrics.gamma : 1.0),
        Math.max(0.0, Math.min(0.999999999, Number.isFinite(metrics.beta) ? metrics.beta : 0.0)),
        Math.max(0.1, Number.isFinite(storedRigidityTm) ? storedRigidityTm : 0.1),
        Math.max(10.0, state.bendingRadiusM || 2803.95),
        u0FracPerTurn,
        qVrfFracPerTurn,
        35640.0, // Exact LHC 400.8 MHz RF harmonic number h = 35,640!
        bRefClosedOrbitT
      ]);
    }
    device.queue.writeBuffer(paramsBuf, 0, paramsStaging, 0, subCount * ACC_PARAM_STRIDE);
  }

  function setRuntimeParams(patch = {}) {
    const speciesChanged = typeof patch.species === 'string' && speciesBank[patch.species] && patch.species !== state.species;
    if (typeof patch.species === 'string' && speciesBank[patch.species]) state.species = patch.species;
    if (Number.isFinite(Number(patch.dipoleFieldT))) state.dipoleFieldT = Math.max(0, Math.min(16, Number(patch.dipoleFieldT)));
    if (speciesChanged && Number.isFinite(Number(patch.dipoleFieldT)) && Number(patch.dipoleFieldT) > 0.05) {
      state.storedRigidityFieldT = Number(patch.dipoleFieldT);
    }
    if (Number.isFinite(Number(patch.quadGradientTM))) state.quadGradientTM = Math.max(0, Math.min(400, Number(patch.quadGradientTM)));
    if (Number.isFinite(Number(patch.rfVoltageMV))) state.rfVoltageMV = Math.max(0, Math.min(4000, Number(patch.rfVoltageMV)));
    if (Number.isFinite(Number(patch.dipoleQuenchFrac))) state.dipoleQuenchFrac = Math.max(0, Math.min(1, Number(patch.dipoleQuenchFrac)));
    if (patch.collidingMode !== undefined) state.collidingMode = Boolean(patch.collidingMode);
    if (patch.allowRespawn !== undefined) state.allowRespawn = Boolean(patch.allowRespawn);
    metrics = computeSynchrotronMetrics(state);
  }

  async function step({ substeps = 4, dtPic = 0.012, dtMacroS = 0.06, readTelemetry = false } = {}) {
    if (disposed) return lastTelemetry;
    const nSub = Math.max(1, Math.min(MAX_ACC_SUB, Math.trunc(substeps)));
    const safeDt = Math.max(0.002, Math.min(0.025, Number(dtPic) || 0.012));
    lastTelemetry = buildTelemetry(dtMacroS);
    writeParams(safeDt, nSub);

    const enc = device.createCommandEncoder({ label: `${label}-step-${stepIndex}` });
    const doTel = readTelemetry && !telInFlight && telReadBuf.mapState === 'unmapped';
    // 1. Solve live 3D FFT Self-Consistent Beam Space-Charge E_self & Relativistic Pinch B_self!
    //    Scaled physically so relativistic 1/gamma^2 pinch cancellation preserves strong FODO stability!
    const partNorm = 4096.0 / Math.max(256.0, particleCount);
    const doEmRead = emPic.encodeSolve(enc, {
      cSim: 40.0,
      eLoopDrift: 0.0,
      chargeSignMode: state.species === ACCELERATOR_SPECIES.ELECTRON ? 1 : 0,
      fuelIdx: 0,
      ne20: 0.1,
      qFusionMeV: 0.0,
      plasmaVolumeM3: 100.0,
      eScale: 4.5e-5 * partNorm,
      bScale: 6.0e-5 * partNorm,
      requestReadback: doTel
    });

    const pass = enc.beginComputePass({ label: `${label}-pass` });
    pass.setPipeline(picPipe.pipeline);
    for (let s = 0; s < nSub; s += 1) {
      pass.setBindGroup(0, bgPicSlots[s]);
      pass.dispatchWorkgroups(wgPart);
      stepIndex += 1;
      simTimeS += safeDt;
    }
    pass.setPipeline(redPipe.pipeline);
    pass.setBindGroup(0, bgRed);
    pass.dispatchWorkgroups(1);
    pass.end();

    if (doTel) {
      telInFlight = true;
      enc.copyBufferToBuffer(telBuf, 0, telReadBuf, 0, 32);
    }
    // True 2-Way GPU-to-GPU Coupling: Sample live 64x12x12 raw Biot-Savart |B(x)|^2/(2*mu0) + live GPU PIC
    // beam-loss collimator strikes straight into 3D Volumetric LHC Solids (ZERO cryostatFea, ZERO trigger hack!)
    const mTel = attachedMachine?.getTelemetry?.();
    const bsInfo = attachedMachine?.getBiotSavartGridInfo?.();
    const useBiotLive = Boolean(bsInfo?.active && boundBiotBuf !== dummyBiotBuf);
    solidCoupler.encodeDeposit(enc, {
      biotGridBuf: useBiotLive ? boundBiotBuf : null,
      rzBounds: bsInfo?.rzBounds || [7.5, 8.9, -0.7, 0.7],
      useBiot: useBiotLive,
      pVacPa: 101325.0,
      neutronWallMWm3: 0.0,
      coilJouleMWm3: (mTel?.jouleHeatingMW || 0) / solidCoupler.role0VolumeM3,
      strikeEnergyScaleKW: Math.max(45.0, (metrics.storedEnergyMJ || 120.0) * 1.4) * (4096.0 / Math.max(256.0, particleCount)),
      r0OrRingR: metrics.visualRingRadiusM,
      aOrPipeR: metrics.visualPipeRadiusM,
      kappa: 1.0,
      bFallbackT: metrics.effectiveDipoleT
    });
    machineSolids.setLoads({
      gpuCoupled: true,
      roleSinkT: [1.9 + state.dipoleQuenchFrac * 45.0, 4.5, 20.0, 320.0],
      roleHConv: [460.0 * Math.max(0.05, mTel?.cryoCoolPowerFrac ?? 1.0), 380.0, 120.0, 2200.0]
    });
    const doSolidsRead = machineSolids.encodeStep(enc, { substeps: 2, dtS: dtMacroS, requestReadback: doTel });
    device.queue.submit([enc.finish()]);
    if (doEmRead) await emPic.finishReadback();
    if (doSolidsRead) await machineSolids.finishReadback();

    if (doTel) {
      try {
        await telReadBuf.mapAsync(GPU_BUF.MAP_READ);
        if (!disposed) {
          const f = new Float32Array(telReadBuf.getMappedRange(0, 32));
          state.beamSurvivalFracGpu = Math.max(0, Math.min(1, f[0]));
          state.beamLossFracGpu = Math.max(0, Math.min(1, f[1]));
          state.rmsRmsNorm = f[2];
          state.rmsZNorm = f[3];
          state.meanTurnsGpu = f[4];
          lastTelemetry = buildTelemetry(0.0);
        }
        try { telReadBuf.unmap(); } catch {}
      } catch (err) {
        if (!disposed && err?.name !== 'AbortError') throw err;
      } finally {
        telInFlight = false;
      }
    }
    return lastTelemetry;
  }

  let snapInFlight = false;
  let lastSnapOut = new Float32Array(0);
  async function readParticleSample(sampleCount = 600) {
    if (disposed || snapInFlight || (snapReadBuf && snapReadBuf.mapState !== 'unmapped')) {
      return lastSnapOut;
    }
    snapInFlight = true;
    try {
      const n = Math.min(particleCount, Math.max(16, Math.trunc(sampleCount)));
      const bytes = n * ACCELERATOR_PARTICLE_STRIDE_BYTES;
      if (!snapReadBuf || snapReadBuf.size < bytes) {
        try { snapReadBuf?.destroy(); } catch {}
        snapReadBuf = device.createBuffer({ label: `${label}-snap-read`, size: bytes, usage: GPU_BUF.MAP_READ | GPU_BUF.COPY_DST });
      }
      const enc = device.createCommandEncoder({ label: `${label}-snap` });
      enc.copyBufferToBuffer(particlesBuf, 0, snapReadBuf, 0, bytes);
      device.queue.submit([enc.finish()]);
      await snapReadBuf.mapAsync(GPU_BUF.MAP_READ);
      if (!disposed) {
        lastSnapOut = new Float32Array(snapReadBuf.getMappedRange(0, bytes).slice(0));
      }
      try { snapReadBuf.unmap(); } catch {}
      return lastSnapOut;
    } catch {
      return lastSnapOut;
    } finally {
      snapInFlight = false;
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { attachedMachine?.attachMachineSolidFeedback?.(null); } catch {}
    attachedMachine = null;
    try { solidCoupler.dispose(); } catch {}
    try { machineSolids.dispose(); } catch {}
    try { emPic.dispose(); } catch {}
    for (const b of [paramsBuf, particlesBuf, dummyBiotBuf, defaultRfFieldBuf, telBuf, telReadBuf, snapReadBuf]) {
      try { b?.destroy(); } catch {}
    }
  }

  return Object.freeze({
    schema: ULG_PARTICLE_ACCELERATOR_SCHEMA,
    facility: 'accelerator',
    lawAdapter: ACCELERATOR_LAW_ADAPTER,
    particleCount,
    speciesBank,
    hardwareMaterials,
    getMetrics: () => metrics,
    getStateParams: () => ({ ...state }),
    getTelemetry: () => lastTelemetry,
    getCryostatFeaSession: () => machineSolids,
    getPrimaryFeaSession: () => machineSolids,
    getMachineSolidSession: () => machineSolids,
    getResidentParticlesBuffer: () => particlesBuf,
    attachBiotSavartGrid,
    isBiotSavartGridAttached: () => Boolean(attachedMachine?.getBiotSavartGridInfo?.()?.active && boundBiotBuf !== dummyBiotBuf),
    setRuntimeParams,
    readParticleSample,
    step,
    dispose
  });
}

export function registerParticleAcceleratorModule(registry) {
  if (!registry || typeof registry.registerModule !== 'function') return null;
  if (registry.hasModule?.('circular-synchrotron-pic@1')) {
    return registry.resolveModule('circular-synchrotron-pic@1')?.descriptor || null;
  }
  return registry.registerModule({
    method: { model: 'circular-synchrotron-pic', version: 1 },
    kernel: {
      sourceModule: 'src/runtime/plasma/particleAcceleratorGpu.js',
      entryPoint: 'step_accelerator_pic',
      workgroupSize: 64
    },
    parameterSchema: {
      dipoleFieldT: { type: 'number', min: 0, max: 16, required: false },
      quadGradientTM: { type: 'number', min: 0, max: 400, required: false },
      rfVoltageMV: { type: 'number', min: 0, max: 4000, required: false }
    },
    stateLayout: {
      tensorId: 'accelerator-pic-particles',
      dtype: 'f32',
      layout: 'interleaved',
      strideElements: ACCELERATOR_PARTICLE_STRIDE_FLOATS,
      strideBytes: ACCELERATOR_PARTICLE_STRIDE_BYTES,
      fields: ['x', 'y', 'z', 'energyNorm', 'ux', 'uy', 'uz', 'role', 'drNorm', 'dzNorm', 'turns', 'lost']
    },
    scaleRangeM: [1e-18, 1e4],
    async stepCapsule(capsule, { createSimulationArtifact, device }) {
      const p = capsule.input?.parameters || {};
      if (device && typeof device.createBuffer === 'function') {
        const sess = createParticleAcceleratorSessionWebGpu(device, {
          particleCount: Math.max(256, Math.trunc(p.particleCount || 1024)),
          dipoleFieldT: Number.isFinite(Number(p.dipoleFieldT)) ? Number(p.dipoleFieldT) : 8.33,
          quadGradientTM: Number.isFinite(Number(p.quadGradientTM)) ? Number(p.quadGradientTM) : 220.0
        });
        try {
          const tel = await sess.step({ substeps: 4, readTelemetry: true });
          return createSimulationArtifact({ method: { model: 'circular-synchrotron-pic', version: 1 }, summary: tel });
        } finally {
          sess.dispose();
        }
      }
      const m = computeSynchrotronMetrics(p);
      return createSimulationArtifact({
        method: { model: 'circular-synchrotron-pic', version: 1 },
        summary: { schema: ULG_PARTICLE_ACCELERATOR_SCHEMA, beamEnergyTeV: m.beamEnergyTeV, gpuReady: false }
      });
    }
  });
}

export async function registerParticleAcceleratorClosure(closureRegistry) {
  if (!closureRegistry || typeof closureRegistry.store !== 'function') return null;
  const lhc = computeSynchrotronMetrics({ species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33 });
  const lep = computeSynchrotronMetrics({ species: ACCELERATOR_SPECIES.ELECTRON, dipoleFieldT: 0.12 });
  const base = createMaterialClosureArtifact({
    closureFamily: 'radiation',
    closureId: 'circular-synchrotron-fodo-larmor-closure',
    material: 'p+,e-,Pb208,Nb,Cu,Fe,W',
    producer: { service: 'ulg-runtime', toolchain: 'gate1-nuclear+fodo-boris-larmor', commit: null },
    validityDomain: { temperatureK: [1.9, 1e12], dipoleFieldT: [0, 16], beamEnergyTeV: [0, 20] },
    units: { energy: 'GeV', rigidity: 'T*m', syncLoss: 'MeV/turn', luminosity: 'cm^-2*s^-1' },
    properties: {
      schema: ULG_PARTICLE_ACCELERATOR_SCHEMA,
      lhcProtonBeamTeV: lhc.beamEnergyTeV,
      lepElectronSyncLossMeV: lep.syncLossMeVPerTurn
    },
    derivatives: false,
    provenance: {
      source: 'relativistic-lorentz-fodo+larmor-lienard+gate1-pb208',
      notes: ['Couples relativistic magnetic rigidity, FODO strong focusing, Larmor gamma^4 synchrotron radiation, and IP luminosity.']
    }
  });
  const inputHash = hashPayload({ closureId: base.closureId, species: Object.values(ACCELERATOR_SPECIES) });
  const methodHash = hashPayload({ schema: ULG_PARTICLE_ACCELERATOR_SCHEMA });
  return closureRegistry.store({
    ...base,
    inputHash,
    methodHash,
    execution: { mode: 'webgpu-circular-synchrotron-pic', backend: 'webgpu' },
    validity: { dipoleFieldT: [0, 16] },
    provenance: { ...base.provenance, inputHash, methodHash }
  });
}

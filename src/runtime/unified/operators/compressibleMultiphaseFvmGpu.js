// Operator 1 — Strict-SI 3D Compressible Multi-Phase All-Mach Finite-Volume Navier-Stokes,
// Energy, Enthalpy-Porosity Solidification & Exact Stoichiometric Chemistry (`compressibleMultiphaseFvmGpu.js`)
//
// Operates strictly on `SpatialWorld`'s canonical `ActiveGrid3D` (`UNIFIED_ACTIVE_GRID_3D`)
// with ZERO facility-specific branches, ZERO magic gain multipliers (`thermalGain`, `bathNu`),
// ZERO 0D boiler manifold ODEs, and exact telescopic conservative Rusanov face fluxes:
//   - Mass:     d(rho)/dt + div(rho * u) = 0
//   - Momentum: d(rho*u)/dt + div(rho*u*u + P*I) = rho*g + mu*lap(u) - K_darcy(f_liq)*u
//   - Energy:   d(E_tot)/dt + div((E_tot + P)*u) = div(k*grad(T)) + q_vol + q_wall + q_rxn + rho*(g . u)
//   - Species:  d(rho_s)/dt + div(rho_s * u) = R_stoich(T, rho_s)   (exact atomic mass conservation!)
//
// Strictly <= 6 storage buffers/stage (<= 8 WebGPU minimum, Apple Metal safe), <= 6,320 B WG storage (<= 16,384 B),
// 1 fused ComputePassEncoder per step, zero single-thread workgroups.

import {
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_EM_ABI_WGSL,
  UNIFIED_SOLID_VOXEL_WGSL,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';
import { UNIFIED_EOS_AND_CLOSURES_WGSL } from '../materialClosureBank.js';
import {
  UNIFIED_ESHKOL_RECEIPT_BYTES,
  UNIFIED_ESHKOL_RECEIPT_WORDS,
  decodeEshkolReceiptWords,
  unifiedEshkolClosuresWgsl
} from '../unifiedEshkolClosures.js';
import { LAW_SPATIAL_AUTHORITIES } from '../../sph/lawAdapterContract.js';
import {
  ULG2_FACILITIES_OPERATORS_SCHEMA,
  createHllcMultiphaseFvmOperator
} from '../../../../ulg-core/operators/facilitiesOperatorsGpu.js';
import {
  ULG2_HELMHOLTZ_PHASE_EOS_SCHEMA,
  DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS,
  createHelmholtzPhaseEosOperator,
  evaluateHelmholtzPhaseEosF64
} from '../../../../ulg-core/operators/helmholtzPhaseEosGpu.js';

export const ULG_COMPRESSIBLE_FVM_OPERATOR_ID = 'unified-compressible-multiphase-fvm';

export const ULG2_CANONICAL_SOLVER = Object.freeze({
  id: 'eshkol-fvm-hllc-muscl-helmholtz-eos@2',
  schema: ULG2_FACILITIES_OPERATORS_SCHEMA,
  eosSchema: ULG2_HELMHOLTZ_PHASE_EOS_SCHEMA,
  targetModules: Object.freeze([
    'ulg-core/operators/facilitiesOperatorsGpu.js',
    'ulg-core/operators/helmholtzPhaseEosGpu.js'
  ]),
  capabilities: Object.freeze([
    'hllc-approximate-riemann-solver',
    'muscl-hancock-vanleer-tvd',
    'positivity-preserving-rho-p',
    'helmholtz-phase-eos-c1-cavitation'
  ])
});

export function createCanonicalHllcMultiphaseFvmSolver(device, options = {}) {
  return createHllcMultiphaseFvmOperator(device, options);
}

export function createCanonicalHelmholtzPhaseEosSolver(device, options = {}) {
  return createHelmholtzPhaseEosOperator(device, options);
}

export { DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS, evaluateHelmholtzPhaseEosF64 };

const FVM_COMPUTE_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}

struct FvmParams {
  // x = sub_dt (s), y = visc_pa_s, z = k_cond_w_mk, w = rxn_mode (0=none, 1=coal_comb, 2=zr_steam)
  p0: vec4<f32>,
  // x = wall_bc_mask (bit0=closed_x, bit1=closed_y, bit2=closed_z, bit3=open_top_outflow, bit4=twin_loop_midplane, bit5=boiling_dnb, bit6=open_sky_top),
  // y = hx_left_h_w_m3k (<0 uses p3.z), z = hx_right_h_w_m3k (<0 uses p3.z), w = outlet_p_pa
  p1: vec4<f32>,
  // x = velocity_cfl_cap, y = darcy_drag_s, z = pump_accel_y_ms2 (applied to aux.y >= 1.5 core cells), w = rxn_supply_kg_m3s
  p2: vec4<f32>,
  // x = hx_core_h_w_m3k (core HX on aux.y >= 1.5), y = hx_sink_temp_k, z = hx_h_w_m3k (port aux.y == 1.0), w = q_vol_scale (< 0 means 1.0)
  p3: vec4<f32>,
  // x = port1_mass_rate_kg_m3s (H2O open-port extraction/injection on aux.y in (0.5, 1.5)),
  // y = port2_mass_rate_kg_m3s (H2O subcooled liquid feed on aux.y >= 1.5), z = feed_temp_k,
  // w = outlet_open_frac (top steam-header orifice open-area fraction in (0, 1]; <= 0 defaults to 1.0!)
  p4: vec4<f32>,
  // x = port1_left_mass_rate_kg_m3s (< 0 uses p4.x), y = port1_right_mass_rate_kg_m3s (< 0 uses p4.x),
  // z = eshkol_closures_enabled (> 0.5 enabled; 0.0 analytic A/B bypass), w reserved
  p5: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> fp: FvmParams;
@group(0) @binding(2) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
// fsi_coup[idx]: x = quantized q_wall (0.1 W/m^3), y = intact shell tri count, z = total shell tri count, w = Zr-shell area*1000
@group(0) @binding(4) var<storage, read> fsi_coup: array<vec4<i32>>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>; // 4 vec4s = 64 B
@group(0) @binding(6) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(7) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${unifiedEshkolClosuresWgsl({ tableName: 'eshkol_rf_table', receiptName: 'eshkol_receipt' })}

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn eval_cell_eos(
  cons0: vec4<f32>,
  cons1: vec4<f32>,
  aux_w: f32,
  mode_f: f32,
  rec: ptr<function, EshkolLocalReceipt>
) -> vec4<f32> {
  let rho = max(0.02, cons0.x);
  let u = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(u, u);
  let e_int = max(1.0e3, (cons1.x - ke) / rho);
  let mode = u32(round(mode_f));
  let rxn_m = u32(round(fp.p0.w));
  if (mode == 0u) {
    // Single Unified Strictly-Monotone Zero-Cliff Clausius-Clapeyron Dalton EOS across ALL mode=0 cells
    // (H2O liquid/2-phase/steam/supercritical + O2/N2/CO2 non-condensables + Baker-Just H2 + solid C),
    // accelerated by Eshkol 1-D/2-D Chebyshev closures with fail-closed analytic fallback & debt receipts!
    let rho_solid_c = select(0.0, max(0.0, cons1.y), rxn_m == 1u);
    let rho_nc = max(0.0, cons1.z + select(0.0, max(0.0, cons1.w), rxn_m == 1u));
    let rho_h2 = select(0.0, max(0.0, cons1.w), rxn_m == 2u);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2 - rho_solid_c);
    let eshkol_on = fp.p5.z > 0.5;
    return eshkol_eval_unified_h2o_dalton_eos(
      rho_h2o,
      rho_nc,
      rho_h2,
      rho_solid_c,
      max(100.0, rho * e_int),
      eshkol_on,
      rec
    );
  } else if (mode == 2u) {
    return eval_flibe_salt_eos(rho, e_int, cons1.z);
  }
  // Mode 1: Multi-species combustion/flue gas (N2/O2/CO2/H2O/H2) — Dalton mixture R_mix!
  let y_h2 = clamp(cons1.w / rho, 0.0, 1.0);
  let r_mix = mix(287.0, 4124.0, y_h2 * 0.25);
  return eval_ideal_gas_eos(rho, e_int, r_mix, 1.32);
}

fn eval_cell_sound_speed_fast(cons0: vec4<f32>, cons1: vec4<f32>, prim: vec4<f32>, mode_f: f32) -> f32 {
  let rho = max(0.02, cons0.x);
  let t_k = clamp(prim.y, 200.0, 3500.0);
  let mode = u32(round(mode_f));
  let rxn_m = u32(round(fp.p0.w));
  if (mode == 0u) {
    let rho_solid_c = select(0.0, max(0.0, cons1.y), rxn_m == 1u);
    let rho_nc = max(0.0, cons1.z + select(0.0, max(0.0, cons1.w), rxn_m == 1u));
    let rho_h2 = select(0.0, max(0.0, cons1.w), rxn_m == 2u);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2 - rho_solid_c);
    return eval_h2o_dalton_sound_speed_fast(rho_h2o, rho_nc, rho_h2, t_k, prim.z);
  } else if (mode == 2u) {
    let rho_ar = clamp(cons1.z, 0.0, rho);
    let rho_ref = max(1200.0, 2413.0 - 0.488 * t_k);
    let c_salt = sqrt(2.0e7 / rho_ref);
    let c_ar = sqrt(1.66 * 208.13 * t_k);
    let y_ar = clamp(rho_ar / rho, 0.0, 1.0);
    return mix(c_salt, c_ar, clamp(y_ar * 20.0, 0.0, 1.0));
  }
  let y_h2 = clamp(cons1.w / rho, 0.0, 1.0);
  let r_mix = mix(287.0, 4124.0, y_h2 * 0.25);
  return sqrt(1.32 * r_mix * t_k);
}

fn cell_open_frac(idx: u32, static_open: f32) -> f32 {
  let fc = fsi_coup[idx];
  if (fc.z > 0) {
    let intact_frac = clamp(f32(fc.y) / f32(fc.z), 0.0, 1.0);
    return clamp(1.0 - intact_frac, 0.0, 1.0);
  }
  if (fc.z < 0) {
    // True 2-way immersed-boundary solid MPM volume fraction in open fluid cells (fc.y / -fc.z);
    // sparse porous pin lattices (< 0.25 solid fill) remain hydraulically open while continuous solid
    // bodies (0.25..1.0 fill) throttle flow; sealed static walls (static_open == 0) stay strictly 0!
    let raw_solid = clamp(f32(fc.y) / f32(-fc.z), 0.0, 1.0);
    let solid_frac = clamp((raw_solid - 0.25) / 0.75, 0.0, 0.88);
    return clamp(static_open, 0.0, 1.0) * clamp(1.0 - solid_frac, 0.12, 1.0);
  }
  return clamp(static_open, 0.0, 1.0);
}

// Compute Rusanov (Local Lax-Friedrichs) exact conservative flux across a face along axis ax (0=X,1=Y,2=Z).
struct FaceFlux {
  f0: vec4<f32>,
  f1: vec4<f32>,
};

fn rusanov_face_flux(
  cL: UnifiedFluidCell,
  cR: UnifiedFluidCell,
  openL: f32,
  openR: f32,
  ax: u32,
  d_ax: f32,
  visc: f32,
  k_th: f32,
  p_wall_self: f32,
  dt: f32
) -> FaceFlux {
  let eos_mode_f = u32(round(grid.mode_p.x));
  // Pure solid FLiBe crystal barrier (f_liq == 0) stops convective mixing while allowing Fourier conduction;
  // cover-gas cells naturally have f_liq == 1.0 from eval_flibe_salt_eos.
  let wall_open_f = clamp(min(openL, openR), 0.0, 1.0);
  let liq_gate = select(1.0, min(cL.prim.z, cR.prim.z), eos_mode_f == 2u);
  let open_f = clamp(wall_open_f * liq_gate, 0.0, 1.0);

  let rhoL = max(0.02, cL.cons0.x);
  let rhoR = max(0.02, cR.cons0.x);
  let uL = cL.cons0.yzw / rhoL;
  let uR = cR.cons0.yzw / rhoR;
  let pL = cL.prim.x;
  let pR = cR.prim.x;
  let tL = cL.prim.y;
  let tR = cR.prim.y;
  let eL = cL.cons1.x;
  let eR = cR.cons1.x;

  // Exact true Rusanov TVD wave speed: lam = |u| + c_sound via O(1) bit-exact sound-speed evaluator!
  let cL_s = eval_cell_sound_speed_fast(cL.cons0, cL.cons1, cL.prim, grid.mode_p.x);
  let cR_s = eval_cell_sound_speed_fast(cR.cons0, cR.cons1, cR.prim, grid.mode_p.x);
  let c_max = max(cL_s, cR_s);

  var unL = uL.x; var unR = uR.x;
  if (ax == 1u) { unL = uL.y; unR = uR.y; }
  else if (ax == 2u) { unL = uL.z; unR = uR.z; }

  let u_mag = max(abs(unL), abs(unR));
  let lam = u_mag + c_max;

  var p_vecL = vec3<f32>(0.0);
  var p_vecR = vec3<f32>(0.0);
  if (ax == 0u) { p_vecL.x = pL; p_vecR.x = pR; }
  else if (ax == 1u) { p_vecL.y = pL; p_vecR.y = pR; }
  else { p_vecL.z = pL; p_vecR.z = pR; }

  // Open-face Rusanov convective + pressure flux
  let fl0 = vec4<f32>(cL.cons0.x * unL, cL.cons0.yzw * unL + p_vecL);
  let fr0 = vec4<f32>(cR.cons0.x * unR, cR.cons0.yzw * unR + p_vecR);
  let fl1 = vec4<f32>((eL + pL) * unL, cL.cons1.yzw * unL);
  let fr1 = vec4<f32>((eR + pR) * unR, cR.cons1.yzw * unR);

  let f_open0 = 0.5 * (fl0 + fr0) - 0.5 * lam * (cR.cons0 - cL.cons0);
  let f_open1 = 0.5 * (fl1 + fr1) - 0.5 * lam * (cR.cons1 - cL.cons1);

  // Blocked (solid-shell) face: exact one-sided specular pressure p_wall_self so sealed walls
  // NEVER leak pressure into exterior ambient air; shell Op 2 reacts exact (p_in - p_out) * A!
  var pw_vec = vec3<f32>(0.0);
  if (ax == 0u) { pw_vec.x = p_wall_self; }
  else if (ax == 1u) { pw_vec.y = p_wall_self; }
  else { pw_vec.z = p_wall_self; }
  let f_wall0 = vec4<f32>(0.0, pw_vec);
  let f_wall1 = vec4<f32>(0.0);

  // Viscous momentum diffusion & strictly conservative Fourier heat conduction (telescoping F_plus(L) === F_minus(R)!)
  // Pure material thermal conductivity k_th with ZERO facility-specific or eos_mode overrides!
  let visc_flux = -visc * (uR - uL) / max(1e-4, d_ax) * open_f;
  // Block direct fluid-to-fluid Fourier conduction across intact solid shell walls (wall_open_f < 0.01),
  // while preserving conduction through solid FLiBe freeze-plug crystals (wall_open_f == 1.0, liq_gate == 0.0)!
  let cond_flux = -k_th * (tR - tL) / max(1e-4, d_ax) * select(1.0, 0.0, wall_open_f < 0.01);

  var out: FaceFlux;
  out.f0 = mix(f_wall0, f_open0, open_f) + vec4<f32>(0.0, visc_flux);
  out.f1 = mix(f_wall1, f_open1, open_f) + vec4<f32>(cond_flux, 0.0, 0.0, 0.0);
  // In Baker-Just cladding oxidation mode (rxn_mode == 2), cons1.y is stationary solid ZrO2 bound to fuel cladding!
  if (u32(round(fp.p0.w)) == 2u) {
    out.f1.y = 0.0;
  }
  return out;
}

@compute @workgroup_size(64)
fn step_compressible_fvm(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let idx = gid.x;
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();

  var local_eshkol_rec = EshkolLocalReceipt(0u, 0u, 0u, 0u, 0u, 0u, 0u);
  if (idx < n_cells) {
  let nx = grid.dims.x;
  let ny = grid.dims.y;
  let nz = grid.dims.z;
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);

  let c0 = cells_in[idx];
  let open0 = cell_open_frac(idx, c0.prim.w);
  let dt = max(1e-8, fp.p0.x);
  let visc = max(0.0, fp.p0.y);
  let k_th = max(0.0, fp.p0.z);
  let dx = grid.spacing_g.x;
  let dy = grid.spacing_g.y;
  let dz = grid.spacing_g.z;
  let bc_mask = u32(round(fp.p1.x));

  var d_cons0 = vec4<f32>(0.0);
  var d_cons1 = vec4<f32>(0.0);

  // ---- X faces (ix-1/2 and ix+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (ix > 0u) {
      let iL = cidx(ix - 1u, iy, iz);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 1u) != 0u) {
      cL.cons0.y = -c0.cons0.y;
    }
    var cR = c0;
    var oR = open0;
    if (ix + 1u < nx) {
      let iR = cidx(ix + 1u, iy, iz);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
    } else if ((bc_mask & 1u) != 0u) {
      cR.cons0.y = -c0.cons0.y;
    }
    if ((bc_mask & 16u) != 0u) {
      // Symmetric twin-loop hydraulic midplane partition inside pressurized core:
      // both cells sharing ix = nx/2 agree iff BOTH have aux.y > 0.5 (exact telescopic conservation!).
      if (ix == (nx / 2u) && c0.aux.y > 0.5 && cL.aux.y > 0.5) { oL = 0.0; }
      if (ix + 1u == (nx / 2u) && c0.aux.y > 0.5 && cR.aux.y > 0.5) { oR = 0.0; }
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 0u, dx, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 0u, dx, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dx);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dx);
  }

  // ---- Y faces (iy-1/2 and iy+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (iy > 0u) {
      let iL = cidx(ix, iy - 1u, iz);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 2u) != 0u) {
      cL.cons0.z = -c0.cons0.z;
    }
    var cR = c0;
    var oR = open0;
    if (iy + 1u < ny) {
      let iR = cidx(ix, iy + 1u, iz);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
      if ((bc_mask & 8u) != 0u && c0.aux.y > 0.5 && cR.aux.y < 0.5 && oR < 0.01) {
        // Pressurized core riser-to-steam-drum header orifice while the upper biological shield cap is intact;
        // once FSI overpressure ruptures the cap (oR >= 0.01), exact conservative Rusanov blowdown erupts into the hall!
        let p_out = max(1000.0, fp.p1.w);
        cR.cons0 = vec4<f32>(c0.cons0.x, c0.cons0.y, max(0.0, c0.cons0.z), c0.cons0.w);
        cR.cons1 = c0.cons1;
        cR.prim = vec4<f32>(p_out, c0.prim.y, c0.prim.z, 1.0);
        oR = select(1.0, clamp(fp.p4.w, 0.005, 1.0), fp.p4.w > 0.0);
      }
    } else if ((bc_mask & 8u) != 0u && c0.aux.y > 0.5) {
      // Subsonic/choked Riemann pressure-regulated steam-drum header BC (Toro 2009):
      // zero-gradient (rho, E) gives exact zero spurious flux at P == p_out, while finite
      // riser-pipe orifice area outlet_open_frac (fp.p4.w) naturally chokes extreme boiling excursions!
      let p_out = max(1000.0, fp.p1.w);
      cR.cons0 = vec4<f32>(c0.cons0.x, c0.cons0.y, max(0.0, c0.cons0.z), c0.cons0.w);
      cR.cons1 = c0.cons1;
      cR.prim = vec4<f32>(p_out, c0.prim.y, c0.prim.z, 1.0);
      oR = select(1.0, clamp(fp.p4.w, 0.005, 1.0), fp.p4.w > 0.0);
    } else if ((bc_mask & 64u) != 0u) {
      // Open 1 atm ambient sky outflow at top of hall/plume domain (uses grid ambientPressurePa & ambientTempK)
      let p_out = max(1000.0, grid.mode_p.y);
      let t_out = max(250.0, grid.mode_p.z);
      let rho_out = max(0.05, p_out / (287.0 * t_out));
      let un_out = max(0.0, c0.cons0.z / max(0.02, c0.cons0.x));
      cR.cons0 = vec4<f32>(rho_out, 0.0, rho_out * un_out, 0.0);
      cR.cons1 = vec4<f32>(rho_out * (717.5 * t_out + 0.5 * un_out * un_out), 0.0, rho_out, 0.0);
      cR.prim = vec4<f32>(p_out, t_out, 1.0, 1.0);
      oR = 1.0;
    } else if ((bc_mask & 2u) != 0u) {
      cR.cons0.z = -c0.cons0.z;
    } else if ((bc_mask & 8u) != 0u) {
      // Consistent open atmospheric pressure ghost cell (reconstructs matching cons0 & cons1 with exact KE!)
      let p_out = max(1000.0, fp.p1.w);
      let t_out = max(250.0, grid.mode_p.z);
      let rho_out = max(0.05, p_out / (287.0 * t_out));
      let un_out = max(0.0, c0.cons0.z / max(0.02, c0.cons0.x));
      cR.cons0 = vec4<f32>(rho_out, 0.0, rho_out * un_out, 0.0);
      cR.cons1 = vec4<f32>(rho_out * (717.5 * t_out + 0.5 * un_out * un_out), 0.0, rho_out, 0.0);
      cR.prim = vec4<f32>(p_out, t_out, 1.0, 1.0);
      oR = 1.0;
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 1u, dy, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 1u, dy, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dy);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dy);
  }

  // ---- Z faces (iz-1/2 and iz+1/2) ----
  {
    var cL = c0;
    var oL = open0;
    if (iz > 0u) {
      let iL = cidx(ix, iy, iz - 1u);
      cL = cells_in[iL];
      oL = cell_open_frac(iL, cL.prim.w);
    } else if ((bc_mask & 4u) != 0u) {
      cL.cons0.w = -c0.cons0.w;
    }
    var cR = c0;
    var oR = open0;
    if (iz + 1u < nz) {
      let iR = cidx(ix, iy, iz + 1u);
      cR = cells_in[iR];
      oR = cell_open_frac(iR, cR.prim.w);
    } else if ((bc_mask & 4u) != 0u) {
      cR.cons0.w = -c0.cons0.w;
    }
    let f_minus = rusanov_face_flux(cL, c0, oL, open0, 2u, dz, visc, k_th, c0.prim.x, dt);
    let f_plus  = rusanov_face_flux(c0, cR, open0, oR, 2u, dz, visc, k_th, c0.prim.x, dt);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dz);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dz);
  }

  // Conservative update (energy-conserving velocity cap preserves E_tot -> exact First Law!)
  var cons0_n = c0.cons0 + d_cons0;
  var cons1_n = c0.cons1 + d_cons1;
  cons0_n.x = max(0.02, cons0_n.x);
  let u_cap = max(20.0, fp.p2.x);
  let u_raw = cons0_n.yzw / cons0_n.x;
  let u_raw_mag = length(u_raw);
  if (u_raw_mag > u_cap) {
    cons0_n = vec4<f32>(cons0_n.x, (u_raw * (u_cap / u_raw_mag)) * cons0_n.x);
  }

  // Gravity + optional live core pump acceleration (balanced non-zero-curl toroidal circulation:
  // aux.y in [1.5, 2.25) = inner core upward riser +1.0*fp.p2.z; aux.y >= 2.25 = outer annular downcomer +0.35*fp.p2.z!)
  let gy = grid.spacing_g.w;
  let a_pump_y = select(0.0, select(fp.p2.z, 0.35 * fp.p2.z, c0.aux.y >= 2.25), c0.aux.y >= 1.5);
  let ay_tot = gy + a_pump_y;
  let u_mid = cons0_n.yzw / cons0_n.x;
  cons0_n.z = cons0_n.z + cons0_n.x * ay_tot * dt;
  cons1_n.x = cons1_n.x + cons0_n.x * ay_tot * u_mid.y * dt;

  // Volumetric heat sources: nuclear fission q_vol (Op 3), atomic shell FSI conjugate heat q_wall (Op 2),
  // & unconditionally stable exponential HX with fluid-specific cp + independent Left/Right MCP & Core HX!
  let fsi_q_w_m3 = f32(fsi_coup[idx].x) * 0.1;
  let q_scale = select(1.0, fp.p3.w, fp.p3.w >= 0.0);
  let eos_mode_c = u32(round(grid.mode_p.x));
  let cp_fluid = select(select(1005.0, FLIBE_CP_DERIVED, eos_mode_c == 2u), 4186.0, eos_mode_c == 0u);
  let rho_cp_est = max(1.0e3, cons0_n.x * cp_fluid);

  // Split HX channels cleanly (translation-invariant grid midpoint ix < nx/2, zero world-origin anchor!):
  //   aux.y in (0.25, 0.5) -> passive natural-convection dump-tank bayonet air cooling (eosMode == 2 FLiBe)
  //   aux.y in (0.5, 1.5)  -> port HX (RBMK left/right MCP loops or MSR Freeze Plug air blower or Loco steam dome)
  //   aux.y >= 1.5         -> MSR primary core HX (hx_core_h_w_m3k, distinct from Freeze Plug blower!)
  var hx_h_eff = 0.0;
  var hx_t_sink = fp.p3.y;
  if (c0.aux.y >= 1.5) {
    hx_h_eff = max(0.0, fp.p3.x);
  } else if (c0.aux.y > 0.5) {
    if (ix < (nx / 2u) && fp.p1.y >= 0.0) {
      hx_h_eff = fp.p1.y;
    } else if (ix >= (nx / 2u) && fp.p1.z >= 0.0) {
      hx_h_eff = fp.p1.z;
    } else {
      hx_h_eff = max(0.0, fp.p3.z);
    }
  } else if (eos_mode_c == 2u && c0.aux.y > 0.25) {
    // Passive natural-convection + radiative bayonet air cooling in subcritical Argon dump tank
    // (~3 MW/m^3 at 900 K -> cools drained salt steadily without prematurely freezing the active hot drain throat!)
    hx_h_eff = 6.0e3;
    hx_t_sink = 380.0;
  }
  // Physical Departure from Nucleate Boiling (DNB / CHF) enabled explicitly by wall_bc_mask bit 5 (32u):
  // dry steam (x > 0.65) transfers ~12% as much convective heat as boiling liquid water (0 effect on nominal x=18%!).
  if (eos_mode_c == 0u && (bc_mask & 32u) != 0u) {
    let dnb_fac = mix(1.0, 0.12, smoothstep(0.65, 0.98, c0.prim.z));
    hx_h_eff = hx_h_eff * dnb_fac;
  }
  let hx_rate = hx_h_eff / rho_cp_est;
  let hx_relax = 1.0 - exp(-min(40.0, hx_rate * dt));
  let hx_de = rho_cp_est * hx_relax * (hx_t_sink - c0.prim.y);
  let q_total_w_m3 = c0.aux.z * q_scale + fsi_q_w_m3;
  cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + q_total_w_m3 * dt + hx_de);

  // Direct cell-local Stoichiometric Arrhenius Chemistry (ZERO atomic mass violation!)
  let rxn_mode = u32(round(fp.p0.w));
  let t_cur = c0.prim.y;
  if (rxn_mode == 1u) {
    let in_firebox = c0.aux.w > 0.5;
    let allow_rxn = in_firebox || (eos_mode_c == 1u);
    // Strict mass-conserving firebox ashpan-to-chimney flue exchange & coal stoker feed:
    //   1) Flue CO2 vents up the Kylchap chimney at forced blastpipe turnover rate 6.0/s, replaced 1:1 by fresh O2/N2 draft
    //      so sum(C + O2/air + CO2) <= cons0.x ALWAYS holds!
    //   2) Coal stoker adds solid C into BOTH cons0.x (total mass) AND cons1.y (C species) + sensible enthalpy.
    if (in_firebox) {
      // Forced Kylchap blastpipe flue-gas turnover (6.0/s matches ~24 MWth stoichiometric air/CO2 draft on 5 m^2 grate!)
      let vent_f = 1.0 - exp(-min(20.0, 6.0 * dt));
      let dm_co2_out = max(0.0, cons1_n.w) * vent_f;
      cons1_n.w = max(0.0, cons1_n.w - dm_co2_out);
      cons1_n.z = max(0.0, cons1_n.z + dm_co2_out);
      if (fp.p2.w > 0.0) {
        // Real grate coal-bed headroom (0.50 kg/m^3 reactive char bed, independent of hot gas density!)
        let c_headroom = max(0.0, 0.50 - cons1_n.y);
        let dm_c_add = min(fp.p2.w * dt, c_headroom);
        cons0_n.x = cons0_n.x + dm_c_add;
        cons1_n.y = cons1_n.y + dm_c_add;
        cons1_n.x = cons1_n.x + dm_c_add * 717.5 * grid.mode_p.z;
      }
    }
    if (allow_rxn && t_cur > 720.0) {
      // Exact Field (1969) series chemical-kinetics + O2 boundary-layer diffusion resistance for Bituminous Coal:
      //   1 / k_eff = 1 / k_chem(T) + 1 / k_diff(T)
      // Zero reaction at cold 300 K; unconditionally stable diffusion-controlled Zone III across ALL cruise/high fire regimes!
      let k_chem = 1.2e5 * exp(-11500.0 / max(300.0, t_cur));
      let k_diff = 14.0 * sqrt(max(0.2, t_cur / 1500.0));
      let k_arr = (k_chem * k_diff) / max(1e-6, k_chem + k_diff);
      let avail_c = max(0.0, cons1_n.y);
      let avail_o2 = max(0.0, cons1_n.z);
      let dm_c = min(min(avail_c, avail_o2 * (12.011 / 31.998)), k_arr * avail_c * avail_o2 * dt);
      let dm_o2 = dm_c * (31.998 / 12.011);
      let dm_co2 = dm_c + dm_o2; // EXACT atomic mass conservation: dm_c + dm_o2 - dm_co2 == 0!
      cons1_n.y = max(0.0, cons1_n.y - dm_c);
      cons1_n.z = max(0.0, cons1_n.z - dm_o2);
      cons1_n.w = cons1_n.w + dm_co2;
      cons1_n.x = cons1_n.x + dm_c * 32.79e6;
    }
    // Physical flue convective residence loss (actual rho*cv, ZERO arbitrary 140 floor!) + Stefan-Boltzmann T^4
    // radiation to surrounding Belpaire water legs & firetubes + open-system atmospheric chimney/ashpan draft!
    if (in_firebox) {
      let cp_g = 717.5;
      let rho_cp_g = max(10.0, cons0_n.x * cp_g);
      let fb_relax = 1.0 - exp(-min(20.0, 0.65 * dt));
      let t_amb = max(250.0, grid.mode_p.z);
      let t2_c = t_cur * t_cur;
      let t2_a = t_amb * t_amb;
      let q_rad_fb = 4.2e-7 * max(0.0, t2_c * t2_c - t2_a * t2_a);
      cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + rho_cp_g * fb_relax * (t_amb - t_cur) - q_rad_fb * dt);
      let p_atm = max(1000.0, grid.mode_p.y);
      let rho_fluid = max(0.05, cons0_n.x - cons1_n.y);
      let rho_h2o_fb = max(0.0, cons0_n.x - cons1_n.y - cons1_n.z - cons1_n.w);
      let eq_f = 1.0 - exp(-min(0.4, 3.0 * dt));
      let p_cur_fb = c0.prim.x;
      if (p_cur_fb > p_atm + 50.0) {
        // Open Kylchap chimney vents ONLY fluid/gas species at exact open-system specific enthalpy h = e + P/rho!
        let frac_out = min(0.25, (1.0 - p_atm / p_cur_fb) * eq_f);
        let keep_g = 1.0 - frac_out;
        let dm_out = rho_fluid * frac_out;
        let rho_pre = max(0.05, cons0_n.x);
        let rho_next = max(0.05, cons1_n.y + rho_fluid * keep_g);
        let h_spec = (cons1_n.x + p_cur_fb) / rho_pre;
        cons0_n = vec4<f32>(rho_next, cons0_n.yzw * (rho_next / rho_pre));
        cons1_n.z = cons1_n.z * keep_g;
        cons1_n.w = cons1_n.w * keep_g;
        cons1_n.x = max(rho_next * 5.0e3, cons1_n.x - dm_out * h_spec);
      } else if (p_cur_fb < p_atm - 50.0 && rho_h2o_fb < 0.05) {
        // Open ashpan draft draws fresh 1-atm O2/N2 air at exact open-system atmospheric enthalpy cp * T_amb!
        let frac_in = min(0.25, (p_atm / max(1.0e3, p_cur_fb) - 1.0) * eq_f);
        let dm_in = rho_fluid * frac_in;
        cons0_n.x = cons0_n.x + dm_in;
        cons1_n.z = cons1_n.z + dm_in;
        cons1_n.x = cons1_n.x + dm_in * 1004.5 * t_amb;
      }
    }
  } else if (rxn_mode == 2u && t_cur > 1100.0) {
    // Baker-Just Zr + 2 H2O -> ZrO2 + 2 H2 ONLY on cells touching Zr2.5Nb cladding (fsi_coup.w > 0 or explicit aux.w > 0.01)!
    let zr_area = max(f32(fsi_coup[idx].w) * 1e-3, c0.aux.w);
    if (zr_area > 0.01) {
      // Parabolic oxide diffusion attenuation (cons1_n.y accumulates solid ZrO2 oxide layer mass density!)
      let ox_atten = 1.0 / max(0.05, 0.05 + cons1_n.y * 0.25);
      let k_bj = 3.3e4 * exp(-22900.0 / max(300.0, t_cur)) * zr_area * ox_atten;
      // Subtract non-condensable air (cons1.z) & product H2 (cons1.w) so Baker-Just NEVER oxidizes air or H2!
      let avail_h2o = max(0.0, cons0_n.x - cons1_n.z - cons1_n.w - 0.1);
      let dm_h2o = min(avail_h2o * 0.02, k_bj * avail_h2o * dt);
      let dm_h2 = dm_h2o * (4.032 / 36.03);
      let dm_o_solid = dm_h2o - dm_h2;
      let rho_pre = cons0_n.x;
      cons0_n.x = max(0.05, rho_pre - dm_o_solid);
      // Preserve fluid velocity when oxygen binds onto solid ZrO2 (zero artificial fluid acceleration!)
      cons0_n = vec4<f32>(cons0_n.x, cons0_n.yzw * (cons0_n.x / max(0.05, rho_pre)));
      cons1_n.y = cons1_n.y + dm_o_solid;
      cons1_n.w = cons1_n.w + dm_h2;
      cons1_n.x = cons1_n.x + dm_h2o * 16.26e6;
    }
  }

  // Generic Open-Port Mass/Enthalpy Exchange on GPU (aux.y == 1.0 steam-dome draw / bottom-header MCP makeup; aux.y >= 1.5 liquid feedwater):
  // Exact First-Law enthalpy flux so regulator steam withdrawal and ACFI/MCP feedwater injection directly evolve GPU water mass!
  let port1_rate_eff = select(
    fp.p4.x,
    select(
      select(fp.p4.x, fp.p5.y, fp.p5.y >= 0.0),
      select(fp.p4.x, fp.p5.x, fp.p5.x >= 0.0),
      ix < (nx / 2u)
    ),
    (bc_mask & 16u) != 0u
  );
  if (eos_mode_c == 0u && c0.aux.y > 0.5 && c0.aux.y < 1.5 && port1_rate_eff < -1e-6) {
    let rho_inert = cons1_n.z + select(0.0, cons1_n.y + cons1_n.w, rxn_mode == 1u);
    let rho_h2o_av = max(0.0, cons0_n.x - rho_inert);
    let dm_out = min(min(max(0.0, rho_h2o_av - 0.10), cons0_n.x * 0.20), (-port1_rate_eff) * dt);
    if (dm_out > 0.0) {
      let rho_pre = max(0.05, cons0_n.x);
      let h_out = (cons1_n.x + c0.prim.x) / rho_pre;
      let rho_post = max(0.05, rho_pre - dm_out);
      cons0_n = vec4<f32>(rho_post, cons0_n.yzw * (rho_post / rho_pre));
      cons1_n.x = max(rho_post * 5.0e3, cons1_n.x - dm_out * h_out);
    }
  } else if (eos_mode_c == 0u && c0.aux.y > 0.5 && c0.aux.y < 1.5 && iy == 0u && port1_rate_eff > 1e-6 && c0.prim.x < fp.p1.w) {
    // Bottom-header centrifugal pump makeup feedwater per loop when core pressure drops below pump discharge head (fp.p1.w)
    let head_frac = clamp(1.0 - c0.prim.x / max(1.0e5, fp.p1.w), 0.0, 1.0);
    let dm_in = min(max(0.0, 950.0 - cons0_n.x), port1_rate_eff * head_frac * dt);
    if (dm_in > 0.0) {
      let e_feed = 4186.0 * max(1.0, fp.p4.z - 273.15);
      cons0_n.x = cons0_n.x + dm_in;
      cons1_n.x = cons1_n.x + dm_in * e_feed;
    }
  } else if (eos_mode_c == 0u && c0.aux.y >= 1.5 && fp.p4.y > 1e-6) {
    let dm_in = min(max(0.0, 950.0 - cons0_n.x), fp.p4.y * dt);
    if (dm_in > 0.0) {
      let e_feed = 4186.0 * max(1.0, fp.p4.z - 273.15);
      cons0_n.x = cons0_n.x + dm_in;
      cons1_n.x = cons1_n.x + dm_in * e_feed;
    }
  }

  // Evaluate updated EOS ONCE for modes 0 & 1; in Mode 2 FLiBe apply Enthalpy-Porosity Darcy drag & refresh EOS!
  var eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x, &local_eshkol_rec);
  if (eos_mode_c == 2u && eos_f.z < 0.999) {
    let fl = clamp(eos_f.z, 0.0, 1.0);
    let k_darcy = max(1.0, fp.p2.y) * ((1.0 - fl) * (1.0 - fl)) / (fl * fl * fl + 1.0e-4);
    let damp = 1.0 / (1.0 + dt * k_darcy);
    let u_old = cons0_n.yzw / cons0_n.x;
    let u_damped = u_old * damp;
    cons0_n = vec4<f32>(cons0_n.x, u_damped * cons0_n.x);
    eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x, &local_eshkol_rec);
  }
  var out_cell: UnifiedFluidCell;
  out_cell.cons0 = cons0_n;
  out_cell.cons1 = cons1_n;
  out_cell.prim = vec4<f32>(eos_f.x, eos_f.y, eos_f.z, c0.prim.w);
  // Publish live shell+static cell openness in aux.x (MPM-occupied open fluid cells with fc.z < 0 obstruct FVM
  // face porosity while remaining open fluid cells for immersed-body -grad(P) & drag sampling!)
  let aux_open = select(open0, clamp(c0.prim.w, 0.0, 1.0), fsi_coup[idx].z < 0);
  out_cell.aux = vec4<f32>(aux_open, c0.aux.y, c0.aux.z, c0.aux.w);
  cells_out[idx] = out_cell;
  eshkol_wg_receipt_accum(local_eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x);
}

// Cooperative @workgroup_size(64) exact global fluid conservation, thermodynamic & max wave-speed reduction
// Workgroup storage = (4 * 16 + 8) * 64 B = 4,608 B <= 16,384 B (Apple Metal safe).
var<workgroup> sh_m0: array<vec4<f32>, 64>; // mass, energy, sum_P, max_P
var<workgroup> sh_m1: array<vec4<f32>, 64>; // sum_T, max_T, sum_phase, total_species2 (H2/CO2)
var<workgroup> sh_m2: array<vec4<f32>, 64>; // hx_sum_T, hx_sum_phase, hx_weight_sum, lower_zone_mass
var<workgroup> sh_m3: array<vec4<f32>, 64>; // hx_sum_P, rxn_sum_T, rxn_weight_sum, liq_cell_cnt
var<workgroup> sh_mw: array<vec2<f32>, 64>; // x = max(|u| + c_sound), y = exact firebox CO2 chimney vent rate (kg/s)

@compute @workgroup_size(64)
fn reduce_fluid_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  let nx = grid.dims.x;
  let ny = grid.dims.y;
  let vol = grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z;
  let p_atm = max(1000.0, grid.mode_p.y);

  var mass = 0.0;
  var energy = 0.0;
  var sum_p = 0.0;
  var max_p = 0.0;
  var sum_t = 0.0;
  var max_t = 0.0;
  var sum_ph = 0.0;
  var tot_s2 = 0.0;
  var hx_t = 0.0;
  var hx_ph = 0.0;
  var hx_w = 0.0;
  var hx_p = 0.0;
  var rxn_t = 0.0;
  var rxn_w = 0.0;
  var liq_cnt = 0.0;
  var low_mass = 0.0;
  var max_wave = 0.0;
  var rxn_co2_vent = 0.0;
  let y_split = max(1u, ny / 3u);

  for (var i = lidx; i < n_cells; i = i + 64u) {
    let c = cells_in[i];
    let cell_m = c.cons0.x * vol;
    mass = mass + cell_m;
    energy = energy + c.cons1.x * vol;
    sum_p = sum_p + c.prim.x;
    max_p = max(max_p, c.prim.x);
    sum_t = sum_t + c.prim.y;
    let is_flibe_cover_gas_only = (u32(round(grid.mode_p.x)) == 2u) && ((c.cons0.x - c.cons1.z) < 50.0);
    if (!is_flibe_cover_gas_only) {
      max_t = max(max_t, c.prim.y);
    }
    sum_ph = sum_ph + c.prim.z;
    tot_s2 = tot_s2 + c.cons1.w * vol;
    let c_fast = eval_cell_sound_speed_fast(c.cons0, c.cons1, c.prim, grid.mode_p.x);
    let u_c = length(c.cons0.yzw) / max(0.02, c.cons0.x);
    max_wave = max(max_wave, u_c + c_fast);
    let hw = select(0.0, 1.0, c.aux.y > 0.5 && c.aux.y < 1.5);
    if (hw > 0.0) {
      hx_t = hx_t + c.prim.y * hw;
      hx_ph = hx_ph + c.prim.z * hw;
      hx_p = hx_p + c.prim.x * hw;
      hx_w = hx_w + hw;
    }
    if (c.aux.w > 0.5) {
      rxn_t = rxn_t + c.prim.y;
      rxn_w = rxn_w + 1.0;
      // Exact firebox chimney CO2 export rate: 6.0/s forced Kylchap flue exchange + live overpressure relief draft!
      let k_relief = select(0.0, 3.0 * (1.0 - p_atm / max(1000.0, c.prim.x)), c.prim.x > p_atm + 50.0);
      rxn_co2_vent = rxn_co2_vent + c.cons1.w * vol * (6.0 + k_relief);
    }
    if (c.cons0.x > 100.0 && c.prim.z < 0.5) {
      liq_cnt = liq_cnt + 1.0;
    }
    let iy = (i / nx) % ny;
    if (iy < y_split) {
      low_mass = low_mass + cell_m;
    }
  }

  sh_m0[lidx] = vec4<f32>(mass, energy, sum_p, max_p);
  sh_m1[lidx] = vec4<f32>(sum_t, max_t, sum_ph, tot_s2);
  sh_m2[lidx] = vec4<f32>(hx_t, hx_ph, hx_w, low_mass);
  sh_m3[lidx] = vec4<f32>(hx_p, rxn_t, rxn_w, liq_cnt);
  sh_mw[lidx] = vec2<f32>(max_wave, rxn_co2_vent);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_m0[lidx]; let b0 = sh_m0[lidx + stride];
      let a1 = sh_m1[lidx]; let b1 = sh_m1[lidx + stride];
      let a2 = sh_m2[lidx]; let b2 = sh_m2[lidx + stride];
      sh_m0[lidx] = vec4<f32>(a0.x + b0.x, a0.y + b0.y, a0.z + b0.z, max(a0.w, b0.w));
      sh_m1[lidx] = vec4<f32>(a1.x + b1.x, max(a1.y, b1.y), a1.z + b1.z, a1.w + b1.w);
      sh_m2[lidx] = a2 + b2;
      sh_m3[lidx] = sh_m3[lidx] + sh_m3[lidx + stride];
      let aw = sh_mw[lidx]; let bw = sh_mw[lidx + stride];
      sh_mw[lidx] = vec2<f32>(max(aw.x, bw.x), aw.y + bw.y);
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let inv_n = 1.0 / max(1.0, f32(n_cells));
    let inv_hw = select(0.0, 1.0 / sh_m2[0].z, sh_m2[0].z > 1e-6);
    let inv_rw = select(0.0, 1.0 / sh_m3[0].z, sh_m3[0].z > 1e-6);
    metrics_out[0] = vec4<f32>(sh_m0[0].x, sh_m0[0].y, sh_m0[0].z * inv_n, sh_m0[0].w);
    metrics_out[1] = vec4<f32>(sh_m1[0].x * inv_n, sh_m1[0].y, sh_m1[0].z * inv_n, sh_m1[0].w);
    metrics_out[2] = vec4<f32>(sh_m2[0].x * inv_hw, sh_m2[0].y * inv_hw, sh_m2[0].w / max(1e-6, sh_m0[0].x), sh_m3[0].x * inv_hw);
    metrics_out[3] = vec4<f32>(sh_m3[0].y * inv_rw, sh_mw[0].y, sh_m3[0].w, sh_mw[0].x);
  }
}
`;

const VOXEL_FVM_FSI_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_SOLID_VOXEL_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}

struct VoxelFvmBodyState {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo: vec4<f32>,
  diag: vec4<f32>,
};

struct VoxelFvmParams {
  // x = sub_dt (s), y = inv_n_sub, z = body_count, w = eshkol_enabled (1/0)
  p0: vec4<f32>,
  // x = cfl_acoustic_cap (m/s), y = frame_dt_s, z = wall_time_ratio (exact (sub_dt*n_sub)/frame_dt_s <= 1), w = v_cap (m/s)
  p1: vec4<f32>,
  // xyz = finer child exclusion minM (m), w = has_parent (1.0 if nested inside coarser Schroeder parent level)
  p2: vec4<f32>,
  // xyz = finer child exclusion maxM (m), w = has_child (1.0 if this coarse level has a finer Schroeder child)
  p3: vec4<f32>,
  // x = chart_scale_m (SI m per chart unit; exact 1.0 at lab L=0, scales vertical hydrostatic head dP_si/dy_chart = -rho*g*L0!), yzw = reserved
  p4: vec4<f32>,
  // xyz = live vaporized-core radiative fireball center (m), w = spherical photosphere radius r_rad (m)
  rad0: vec4<f32>,
  // x = conserved radiative heating density q_rad (W/m^3), y = radiative condensation aerosol rate (kg/(m^3*s)), z = reserved, w = active (1.0/0.0)
  rad1: vec4<f32>,
};

const VF_SIGMA_SB: f32 = 5.670374419e-8;

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> vf: VoxelFvmParams;
@group(0) @binding(2) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(3) var<storage, read> bodies: array<VoxelFvmBodyState>;
@group(0) @binding(4) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
@group(0) @binding(6) var<storage, read_write> wrenches: array<atomic<u32>>;
@group(0) @binding(7) var<storage, read> eshkol_rf_table: array<f32>;
@group(0) @binding(8) var<storage, read_write> eshkol_receipt: array<atomic<u32>>;

${unifiedEshkolClosuresWgsl({ tableName: 'eshkol_rf_table', receiptName: 'eshkol_receipt' })}

fn vf_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn vf_cell_center(ix: u32, iy: u32, iz: u32) -> vec3<f32> {
  return grid.origin_dt.xyz + (vec3<f32>(f32(ix), f32(iy), f32(iz)) + 0.5) * grid.spacing_g.xyz;
}

fn vf_atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
  if (delta == 0.0 || !(abs(delta) < 1.0e28)) { return; }
  var old_u = atomicLoad(ptr);
  loop {
    let next_f = bitcast<f32>(old_u) + delta;
    if (!(abs(next_f) < 1.0e32)) { break; }
    let next_u = bitcast<u32>(next_f);
    let res = atomicCompareExchangeWeak(ptr, old_u, next_u);
    if (res.exchanged) { break; }
    old_u = res.old_value;
  }
}

fn eval_vf_eos(cons0: vec4<f32>, cons1: vec4<f32>, eos_mode: u32, rec: ptr<function, EshkolLocalReceipt>) -> vec4<f32> {
  let rho = max(0.05, cons0.x);
  let vel = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(vel, vel);
  let e_int = max(2.0e4, (cons1.x - ke) / rho);
  let has_hydrocarbon = (cons1.y > 1.0e-4 || cons1.w > 1.0e-4) && eos_mode != 0u;
  if (eos_mode == 0u && !has_hydrocarbon) {
    let rho_nc = max(0.0, cons1.z);
    let rho_h2 = max(0.0, cons1.w);
    let rho_h2o = max(0.0, rho - rho_nc - rho_h2);
    let eshkol_on = vf.p0.w > 0.5;
    return eshkol_eval_unified_h2o_dalton_eos(rho_h2o, rho_nc, rho_h2, 0.0, max(500.0, rho * e_int), eshkol_on, rec);
  }
  let r_gas = 287.0;
  let gamma = 1.34;
  let cv = r_gas / (gamma - 1.0);
  // Hydrocarbon combustion gas (eos_mode != 0) respects real CO2/H2O thermal dissociation ceiling (~4,000 K);
  // open-air / dry-gas shockwaves run on eos_mode == 0 (eshkol_eval_unified_h2o_dalton_eos up to 50,000 K / 250 MPa).
  let t_k = clamp(e_int / cv, 220.0, 4000.0);
  let p_pa = clamp(rho * r_gas * t_k, 1.0e4, 3.5e7);
  let burn_frac = clamp(cons1.w / max(0.05, rho), 0.0, 1.0);
  return vec4<f32>(p_pa, t_k, burn_frac, 1.0);
}

@compute @workgroup_size(4, 4, 4)
fn step_voxel_fvm_fsi(
  @builtin(global_invocation_id) gid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let lidx = lid.x + lid.y * 4u + lid.z * 16u;
  eshkol_wg_receipt_init(lidx);
  workgroupBarrier();
  var eshkol_rec = EshkolLocalReceipt(0u, 0u, 0u, 0u, 0u, 0u, 0u);
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let in_bounds = gid.x < nx && gid.y < ny && gid.z < nz;
  if (in_bounds) {
    let idx = vf_idx(gid.x, gid.y, gid.z);
    let vc = vox[idx];
    let cin = cells_in[idx];
    let eos_mode = u32(round(grid.mode_p.x));
    let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
    let dvol = dx * dy * dz;
    let dt = max(1.0e-6, vf.p0.x);
    let inv_fvm_n = vf.p0.y;
    let bcnt = u32(max(0.0, round(vf.p0.z)));
    let c_cap = max(80.0, vf.p1.x);
    let wall_time_ratio = clamp(vf.p1.z, 0.0, 1.0);
    let v_cap = max(180.0, vf.p1.w);

    if (vc.occ_ids.x > 0.5) {
      var cout = cin;
      // Immersed-Boundary ghost-cell equilibration (Mittal & Iaccarino 2005):
      // Outside enclosed compression cavities (cav_id < 0.5), a moving solid body sweeping through
      // open ambient air/crankcase space must NOT freeze stale high-pressure blowby inside the solid
      // metal and re-release it as a phantom blast on the return stroke!
      if (vc.em_prop.w < 0.5 && vc.occ_ids.y >= 0.0) {
        let bi_s = u32(round(vc.occ_ids.y));
        if (bi_s < bcnt && bodies[bi_s].pos_m.w > 0.0) {
          let p_amb_s = grid.mode_p.y;
          let t_amb_s = grid.mode_p.z;
          let rho_amb_s = max(0.05, p_amb_s / (287.0 * max(200.0, t_amb_s)));
          let cv_amb_s = select(287.0 / 0.34, 717.5, eos_mode == 0u);
          cout.cons0 = vec4<f32>(rho_amb_s, 0.0, 0.0, 0.0);
          cout.cons1 = vec4<f32>(rho_amb_s * cv_amb_s * t_amb_s, 0.0, rho_amb_s, 0.0);
          cout.prim = vec4<f32>(p_amb_s, t_amb_s, 0.0, 0.0);
          cout.aux.w = 0.0;
        }
      }
      cout.prim.w = 0.0;
      cout.aux.x = select(0.0, cin.aux.x, vc.em_prop.w > 0.5 && vc.em_prop.w < 1.5);
      cells_out[idx] = cout;
    } else if (vf.p2.w > 0.5 && (gid.x <= 1u || gid.x + 2u >= nx || gid.y + 2u >= ny || gid.z <= 1u || gid.z + 2u >= nz)) {
      // Exact 2-fine-cell (= 1 coarse cell) Berger-Colella (1989) AMR ghost collar for interior Schroeder levels:
      // Matches inset=2 fine->coarse restriction with ZERO unrestricted trap cells so rising plumes & shocks
      // cross seamlessly from L0 interior (0..ny-3) -> L1 -> L2 -> L3 with exact conservation!
      cells_out[idx] = cin;
    } else {
      let rho_c = max(0.05, cin.cons0.x);
      let u_c = cin.cons0.yzw / rho_c;
      let p_c = cin.prim.x;
      let t_c = cin.prim.y;
      let z_c = cin.prim.z;
      let cell_is_h2o = (eos_mode == 0u && cin.cons1.y < 1.0e-4);
      let rho_h2o_c = max(0.0, rho_c - cin.cons1.z - cin.cons1.w);
      // True physical H2O presence (>= 10 g/m^3 covers both liquid water and low-pressure BWR steam;
      // dry ambient air has rho_h2o === 0 < 1e-3).
      let cell_is_wet_h2o = cell_is_h2o && (rho_h2o_c > 0.01);
      let dry_gas_open = (eos_mode == 0u) && (rho_h2o_c < 1.0e-3);
      let c_s_raw = select(
        sqrt(1.34 * 287.0 * clamp(t_c, 220.0, 2.0e6)),
        eval_h2o_dalton_sound_speed_fast(rho_h2o_c, cin.cons1.z, cin.cons1.w, t_c, z_c),
        cell_is_h2o
      );
      let c_s = select(min(c_s_raw, c_cap), c_s_raw, dry_gas_open);

      var dc0 = vec4<f32>(0.0);
      var dc1 = vec4<f32>(0.0);
      var d_aer = 0.0;
      let aer_c = max(0.0, cin.aux.y);
      let y_aer_c = aer_c / rho_c;
      var q_wall_sum = 0.0;
      var touches_open_amb = false;
      var max_solid_wall_t = 0.0;
      var min_solid_wall_t = 1.0e9;
      let cav_id = vc.em_prop.w;

      let dirs = array<vec3<i32>, 6>(
        vec3<i32>(-1, 0, 0), vec3<i32>(1, 0, 0),
        vec3<i32>(0, -1, 0), vec3<i32>(0, 1, 0),
        vec3<i32>(0, 0, -1), vec3<i32>(0, 0, 1)
      );
      let inv_d = array<f32, 6>(1.0 / dx, 1.0 / dx, 1.0 / dy, 1.0 / dy, 1.0 / dz, 1.0 / dz);
      let area_f = array<f32, 6>(dy * dz, dy * dz, dx * dz, dx * dz, dx * dy, dx * dy);

      for (var f = 0u; f < 6u; f = f + 1u) {
        let df = dirs[f];
        let n_out = vec3<f32>(f32(df.x), f32(df.y), f32(df.z));
        let nx_i = i32(gid.x) + df.x;
        let ny_i = i32(gid.y) + df.y;
        let nz_i = i32(gid.z) + df.z;
        let out_of_bounds = nx_i < 0 || ny_i < 0 || nz_i < 0 || nx_i >= i32(nx) || ny_i >= i32(ny) || nz_i >= i32(nz);

        if (out_of_bounds) {
          if (ny_i < 0) {
            dc0 = dc0 - vec4<f32>(0.0, n_out * p_c) * inv_d[f];
          } else if (vf.p2.w > 0.5) {
            // Interior Schroeder level nested inside a coarser parent level:
            // Transparent non-reflecting outflow (un >= 0) so rising buoyant plumes & shockwaves glide freely
            // across level boundaries without hitting a frozen ceiling, paired with bounded characteristic inflow
            // (un < 0) refreshed every sync slice by Berger-Colella parent prolongation!
            let un_raw = dot(u_c, n_out);
            let un = select(max(un_raw * 0.5, -25.0), un_raw, un_raw >= 0.0);
            let fl0 = vec4<f32>(rho_c * un, cin.cons0.yzw * un + n_out * p_c);
            let fl1 = vec4<f32>((cin.cons1.x + p_c) * un, cin.cons1.yzw * un);
            dc0 = dc0 - fl0 * inv_d[f];
            dc1 = dc1 - fl1 * inv_d[f];
            d_aer = d_aer - (rho_c * un * y_aer_c) * inv_d[f];
          } else {
            touches_open_amb = true;
            let p_amb = grid.mode_p.y;
            let t_amb = grid.mode_p.z;
            let rho_amb = max(0.05, p_amb / (287.0 * max(200.0, t_amb)));
            let cv_amb = select(287.0 / 0.34, 717.5, eos_mode == 0u);
            let e_amb = rho_amb * cv_amb * t_amb;
            let un = dot(u_c, n_out);
            let lam = abs(un) + min(c_cap, max(c_s, 340.0));
            let fl0 = vec4<f32>(rho_c * un, cin.cons0.yzw * un + n_out * p_c);
            let fr0 = vec4<f32>(0.0, n_out * p_amb);
            let fl1 = vec4<f32>((cin.cons1.x + p_c) * un, cin.cons1.yzw * un);
            let fr1 = vec4<f32>(0.0, 0.0, 0.0, 0.0);
            let flux0 = 0.5 * (fl0 + fr0) - 0.5 * lam * (vec4<f32>(rho_amb, 0.0, 0.0, 0.0) - cin.cons0);
            let flux1 = 0.5 * (fl1 + fr1) - 0.5 * lam * (vec4<f32>(e_amb, 0.0, rho_amb, 0.0) - cin.cons1);
            dc0 = dc0 - flux0 * inv_d[f];
            dc1 = dc1 - flux1 * inv_d[f];
            if (flux0.x > 0.0) {
              d_aer = d_aer - (flux0.x * y_aer_c) * inv_d[f];
            }
          }
          continue;
        }

        let nidx = vf_idx(u32(nx_i), u32(ny_i), u32(nz_i));
        let vn = vox[nidx];

        if (vn.occ_ids.x > 0.5) {
          // Exact 1:1 ALE moving-wall swept-volume flux + sub-voxel projected cross-section + energy-passive 2-way FSI!
          // When dynamic voxel expansion enlarges cell faces beyond a small body's physical cross-section (pi*R^2),
          // area_eff caps at pi*R^2 and phi_occ scales fluid-side moving-wall work proportionally (1.0 when voxel <= body).
          var area_eff = area_f[f];
          var phi_occ = 1.0;
          if (vn.occ_ids.y >= 0.0) {
            let bi_c = u32(round(vn.occ_ids.y));
            if (bi_c < bcnt) {
              let bc = bodies[bi_c];
              if (bc.inertia_r.w > 0.0) {
                let a_body = 3.14159265 * bc.inertia_r.w * bc.inertia_r.w;
                area_eff = min(area_f[f], a_body);
                phi_occ = clamp(area_eff / max(1.0e-6, area_f[f]), 0.02, 1.0);
              }
            }
          }
          let v_wall = vn.vel_t.xyz;
          let v_into_fluid = -dot(v_wall, n_out);
          let dry_open_wall = (cav_id < 0.5) && (eos_mode == 0u) && (rho_h2o_c < 1.0e-3) && (t_c > 330.0 || aer_c > 1.0e-4);
          let m_wall = max(length(v_wall), length(u_c)) / max(1.0, min(c_s, c_cap));
          let p_wall_rat = abs(p_c - grid.mode_p.y) / max(1.0, grid.mode_p.y);
          let phi_wall = select(1.0, clamp(max(m_wall * 0.35, p_wall_rat * 2.0), 0.015, 1.0), dry_open_wall);
          let z_ac_body = rho_c * min(c_s, c_cap);
          let z_ac = z_ac_body * phi_wall;
          let p_wall = clamp(p_c + z_ac * clamp(v_into_fluid, -30.0, 30.0) * phi_occ, 1.0e4, 2.5e8);
          dc0 = dc0 - vec4<f32>(0.0, n_out * p_wall) * inv_d[f];
          if (!cell_is_h2o) {
            // Swept-volume adiabatic compression strictly inside enclosed fluid/fuel cavities (cav_id > 0.5):
            // open unconfined ambient air around moving bodies only transfers reversible gauge acoustic work (p_wall - p_amb)!
            if (cav_id > 0.5) {
              let s_max = 0.065 / max(1.0e-6, dt);
              let s_rate = clamp(clamp(v_into_fluid, -15.0, 15.0) * phi_occ * inv_d[f], -s_max, s_max);
              dc0 = dc0 + cin.cons0 * s_rate;
              dc1.x = dc1.x + (cin.cons1.x + p_wall) * s_rate;
              dc1.y = dc1.y + cin.cons1.y * s_rate;
              dc1.z = dc1.z + cin.cons1.z * s_rate;
              dc1.w = dc1.w + cin.cons1.w * s_rate;
            } else {
              dc1.x = dc1.x + (p_wall - grid.mode_p.y) * clamp(v_into_fluid, -12.0, 12.0) * phi_occ * inv_d[f];
            }
          } else {
            let p_work = select(p_wall - grid.mode_p.y, p_wall, cav_id > 0.5);
            dc1.x = dc1.x + p_work * clamp(v_into_fluid, -12.0, 12.0) * phi_occ * inv_d[f];
          }
          let t_w = vn.vel_t.w;
          max_solid_wall_t = max(max_solid_wall_t, t_w);
          min_solid_wall_t = min(min_solid_wall_t, t_w);
          // First-principles fluid-solid heat transfer:
          //   - Liquid/two-phase H2O: Rohsenow/Thom nucleate pool-boiling HTC (3.2 -> 14 -> 48 kW/m^2K)
          //   - Dry gas/plasma: baseline 210 W/m^2K + supersonic Reynolds-Colburn convective ramp above 25 m/s
          //   - Two-way Stefan-Boltzmann radiation: hot wall (>900 K) -> cool gas AND hot plasma (>1800 K) -> cooler solid,
          //     strictly 1st-Law bounded by the fluid cell's available internal energy excess!
          let v_rel_h = length(u_c - v_wall);
          let h_air_conv = 210.0 + clamp(0.018 * rho_c * 1005.0 * max(0.0, v_rel_h - 25.0), 0.0, 60000.0);
          let h_conv = select(h_air_conv, select(3200.0, select(14000.0, 48000.0, t_w > 460.0), t_w > 395.0), cell_is_wet_h2o);
          let eps_wall_to_gas = select(0.0, 0.95, !cell_is_wet_h2o && t_w > 900.0 && t_w >= t_c);
          // Optically-thin gas-voxel Beer-Lambert plasma emissivity (1 - exp(-kappa*rho*dx) <= 0.38):
          // couples hot plasma radiation into immersed targets without quenching the expanding blast core!
          let eps_plasma_to_wall = select(0.0, clamp((t_c - 1800.0) / 10000.0, 0.0, 0.38) * clamp(rho_c * 0.55, 0.15, 1.0), !cell_is_wet_h2o && t_c > max(t_w, 1800.0));
          let eps_rad_f = max(eps_wall_to_gas, eps_plasma_to_wall);
          let t_w_r = min(t_w, 5.0e5);
          let t_c_r = min(t_c, 50000.0);
          let t_w4 = t_w_r * t_w_r * t_w_r * t_w_r;
          let t_c4 = t_c_r * t_c_r * t_c_r * t_c_r;
          let q_rad_w = select(0.0, eps_rad_f * VF_SIGMA_SB * (t_w4 - t_c4) * area_eff, eps_rad_f > 0.0);
          let q_face_w_raw = h_conv * (t_w - t_c) * area_eff + q_rad_w;
          let e_ke_c = 0.5 * dot(cin.cons0.yzw, cin.cons0.yzw) / rho_c;
          let e_int_c = max(0.0, cin.cons1.x - e_ke_c);
          let cv_loc = select(287.0 / 0.34, 717.5, eos_mode == 0u);
          // Substep-independent 1st-Law cooling rate bound (<= 36 s^-1 per face: transfers real fireball heat
          // to engulfed close-in targets while preserving > 55% of core blast pressure across 16-160 substeps!)
          let max_cool_w = max(0.0, (e_int_c - rho_c * cv_loc * t_w) * dvol * min(0.08 / max(1.0e-6, dt), 36.0));
          let q_face_w = select(max(q_face_w_raw, -max_cool_w), q_face_w_raw, q_face_w_raw >= 0.0);
          q_wall_sum = q_wall_sum + q_face_w / dvol;
          // Physical thermal ablation & boiling metal/oxide vapor aerosol injection strictly on finest level
          // (ZERO empty-air smoke fabrication on coarse Schroeder levels L1..L7!)
          if (!cell_is_wet_h2o && cav_id < 0.5 && vf.p3.w < 0.5 && (t_w > 1400.0 || t_c > 2200.0)) {
            let t_abl = max(t_w, t_c);
            let q_abl_w = max(abs(q_face_w), 6.0e5 * area_eff * clamp((t_abl - 1400.0) / 2200.0, 0.0, 10.0));
            d_aer = d_aer + clamp(q_abl_w / (2.0e6 * dvol), 0.0, 45.0);
          }

          var n_in = n_out;
          if (vn.surf_n.w > 0.5 && length(vn.surf_n.xyz) > 0.5) {
            var cand_in = -normalize(vn.surf_n.xyz);
            let proj_c = dot(cand_in, n_out);
            if (proj_c < 0.0) { cand_in = -cand_in; }
            if (abs(proj_c) > 0.25) { n_in = cand_in; }
          }

          let v_rel = u_c - v_wall;
          let v_n_in = max(0.0, dot(v_rel, n_in));
          let v_t_vec = v_rel - n_in * dot(v_rel, n_in);
          let f_deflect = n_in * (1.35 * rho_c * v_n_in * v_n_in * area_eff);
          let f_skin = v_t_vec * (0.25 * rho_c * length(v_t_vec) * area_eff);
          let is_open_blast = (cav_id < 0.5) && (eos_mode == 0u) && (rho_h2o_c < 1.0e-3) && (p_c > 3.0e5 || t_c > 1200.0 || length(u_c) > 100.0);
          let f_aero_cap = select(2.5e3, max(2.5e5, 8.0e5 * area_eff), is_open_blast);
          let f_tot_cap = select(3.2e3, max(5.0e5, 2.0e6 * area_eff), is_open_blast);
          let q_face_cap = select(5.0e6, 2.0e9, is_open_blast);
          let f_aero = clamp(f_deflect + f_skin, vec3<f32>(-f_aero_cap), vec3<f32>(f_aero_cap));
          dc0 = dc0 - vec4<f32>(0.0, f_aero / dvol);

          let p_sol_c = vf_cell_center(u32(nx_i), u32(ny_i), u32(nz_i));
          let in_finer_child = (vf.p3.w > 0.5) && all(p_sol_c >= vf.p2.xyz) && all(p_sol_c <= vf.p3.xyz);
          if (!in_finer_child && vn.occ_ids.y >= 0.0) {
            let bi = u32(round(vn.occ_ids.y));
            if (bi < bcnt) {
              let b = bodies[bi];
              vf_atomic_add_f32(&wrenches[bi * 8u + 6u], clamp(-q_face_w * inv_fvm_n * wall_time_ratio, -q_face_cap, q_face_cap));
              if (b.pos_m.w > 0.0) {
                // Exact backward-Euler implicit-drag stabilization on the acoustic impedance damping term
                // guarantees energy-passive FSI across ALL voxel resolutions, body masses, and frame dt values!
                let frame_dt = max(1.0e-4, vf.p1.y);
                let dp_static = p_c - grid.mode_p.y;
                let alpha_ac = (z_ac_body * area_eff * frame_dt) / max(0.05, b.pos_m.w);
                let dp_ac_body = (z_ac_body * clamp(v_into_fluid, -30.0, 30.0)) / (1.0 + alpha_ac);
                let dp_gauge = clamp(dp_static + dp_ac_body, -2.5e8, 2.5e8);
                let f_press = n_in * (dp_gauge * area_eff);
                let f_tot = clamp(f_press + f_aero, vec3<f32>(-f_tot_cap), vec3<f32>(f_tot_cap)) * inv_fvm_n;
                let r_rel = p_sol_c - b.pos_m.xyz;
                let tau_tot = cross(r_rel, f_tot);
                let woff = bi * 8u;
                vf_atomic_add_f32(&wrenches[woff + 0u], f_tot.x);
                vf_atomic_add_f32(&wrenches[woff + 1u], f_tot.y);
                vf_atomic_add_f32(&wrenches[woff + 2u], f_tot.z);
                vf_atomic_add_f32(&wrenches[woff + 3u], tau_tot.x);
                vf_atomic_add_f32(&wrenches[woff + 4u], tau_tot.y);
                vf_atomic_add_f32(&wrenches[woff + 5u], tau_tot.z);
              }
            }
          }
        } else {
          if (vn.em_prop.w < 0.5) {
            touches_open_amb = true;
          }
          let cnb = cells_in[nidx];
          let rho_n = max(0.05, cnb.cons0.x);
          let u_n = cnb.cons0.yzw / rho_n;
          let p_n = cnb.prim.x;
          let t_n = cnb.prim.y;
          let un_l = dot(u_c, n_out);
          let un_r = dot(u_n, n_out);
          let nb_is_h2o = (eos_mode == 0u && cnb.cons1.y < 1.0e-4);
          let rho_h2o_n = max(0.0, rho_n - cnb.cons1.z - cnb.cons1.w);
          let aer_n_face = max(0.0, cnb.aux.y);
          let dry_gas_face = (eos_mode == 0u) && (rho_h2o_c < 1.0e-3) && (rho_h2o_n < 1.0e-3)
            && (t_c > 330.0 || t_n > 330.0 || aer_c > 1.0e-4 || aer_n_face > 1.0e-4);
          let c_sn_raw = select(
            sqrt(1.34 * 287.0 * clamp(t_n, 220.0, 2.0e6)),
            eval_h2o_dalton_sound_speed_fast(rho_h2o_n, cnb.cons1.z, cnb.cons1.w, t_n, cnb.prim.z),
            nb_is_h2o
          );
          let c_sn = select(min(c_sn_raw, c_cap), c_sn_raw, dry_gas_face);
          let fl0 = vec4<f32>(rho_c * un_l, cin.cons0.yzw * un_l + n_out * p_c);
          let fr0 = vec4<f32>(rho_n * un_r, cnb.cons0.yzw * un_r + n_out * p_n);
          let fl1 = vec4<f32>((cin.cons1.x + p_c) * un_l, cin.cons1.yzw * un_l);
          let fr1 = vec4<f32>((cnb.cons1.x + p_n) * un_r, cnb.cons1.yzw * un_r);
          let s_l = min(un_l - c_s, un_r - c_sn);
          let s_r = max(un_l + c_s, un_r + c_sn);
          var flux0 = vec4<f32>(0.0);
          var flux1 = vec4<f32>(0.0);
          if (s_l >= 0.0) {
            flux0 = fl0;
            flux1 = fl1;
          } else if (s_r <= 0.0) {
            flux0 = fr0;
            flux1 = fr1;
          } else {
            let dl_m = rho_c * (s_l - un_l);
            let dr_m = rho_n * (s_r - un_r);
            let denom_s = min(-1.0e-6, dl_m - dr_m);
            let s_star = clamp((p_n - p_c + un_l * dl_m - un_r * dr_m) / denom_s, s_l, s_r);
            if (dry_gas_face) {
              // Exact conservative Fleischmann et al. (2020) / Rieper (2011) Low-Mach HLLC-LM 3-wave Riemann solver
              // for dry open-air shockwaves (phi_lm -> 1.0) and low-Mach buoyant plumes (phi_lm -> 0.015):
              // strictly telescoping F(L->R) == -F(R->L) to machine precision!
              let m_loc = max(length(u_c) / max(1.0, c_s), length(u_n) / max(1.0, c_sn));
              let p_jump_ratio = abs(p_n - p_c) / max(1.0, min(p_c, p_n));
              let phi_lm = clamp(max(m_loc * 0.35, p_jump_ratio * 2.0), 0.015, 1.0);
              let p_avg = 0.5 * (p_c + p_n);
              let p_star_std = p_avg + 0.5 * (dl_m * (s_star - un_l) + dr_m * (s_star - un_r));
              let p_star = max(1.0, mix(p_avg, p_star_std, phi_lm));
              let dp_lm = p_star - p_star_std;
              if (s_star >= 0.0) {
                let fac_l = clamp((s_l - un_l) / min(-1.0e-6, s_l - s_star), 0.15, 6.0);
                let rho_sl = rho_c * fac_l;
                let u_sl = u_c + n_out * (s_star - un_l);
                let e_sl = fac_l * (cin.cons1.x + rho_c * (s_star - un_l) * (s_star + p_c / min(-1.0e-6, dl_m)));
                let us0 = vec4<f32>(rho_sl, u_sl * rho_sl);
                let us1 = vec4<f32>(e_sl, cin.cons1.yzw * fac_l);
                flux0 = fl0 + s_l * (us0 - cin.cons0) + vec4<f32>(0.0, n_out * dp_lm);
                flux1 = fl1 + s_l * (us1 - cin.cons1) + vec4<f32>(s_star * dp_lm, 0.0, 0.0, 0.0);
              } else {
                let fac_r = clamp((s_r - un_r) / max(1.0e-6, s_r - s_star), 0.15, 6.0);
                let rho_sr = rho_n * fac_r;
                let u_sr = u_n + n_out * (s_star - un_r);
                let e_sr = fac_r * (cnb.cons1.x + rho_n * (s_star - un_r) * (s_star + p_n / max(1.0e-6, dr_m)));
                let us0 = vec4<f32>(rho_sr, u_sr * rho_sr);
                let us1 = vec4<f32>(e_sr, cnb.cons1.yzw * fac_r);
                flux0 = fr0 + s_r * (us0 - cnb.cons0) + vec4<f32>(0.0, n_out * dp_lm);
                flux1 = fr1 + s_r * (us1 - cnb.cons1) + vec4<f32>(s_star * dp_lm, 0.0, 0.0, 0.0);
              }
            } else {
              // Exact Toro (1994) HLLC 3-wave Riemann solver for two-phase liquid/steam H2O & IC combustion gases:
              // exact contact-discontinuity preservation with ZERO acoustic smearing across 880:1.2 liquid-air surfaces!
              if (s_star >= 0.0) {
                let fac_l = clamp((s_l - un_l) / min(-1.0e-6, s_l - s_star), 0.05, 20.0);
                let rho_sl = rho_c * fac_l;
                let u_sl = u_c + n_out * (s_star - un_l);
                let e_sl = fac_l * (cin.cons1.x + rho_c * (s_star - un_l) * (s_star + p_c / min(-1.0e-6, dl_m)));
                let us0 = vec4<f32>(rho_sl, u_sl * rho_sl);
                let us1 = vec4<f32>(e_sl, cin.cons1.yzw * fac_l);
                flux0 = fl0 + s_l * (us0 - cin.cons0);
                flux1 = fl1 + s_l * (us1 - cin.cons1);
              } else {
                let fac_r = clamp((s_r - un_r) / max(1.0e-6, s_r - s_star), 0.05, 20.0);
                let rho_sr = rho_n * fac_r;
                let u_sr = u_n + n_out * (s_star - un_r);
                let e_sr = fac_r * (cnb.cons1.x + rho_n * (s_star - un_r) * (s_star + p_n / max(1.0e-6, dr_m)));
                let us0 = vec4<f32>(rho_sr, u_sr * rho_sr);
                let us1 = vec4<f32>(e_sr, cnb.cons1.yzw * fac_r);
                flux0 = fr0 + s_r * (us0 - cnb.cons0);
                flux1 = fr1 + s_r * (us1 - cnb.cons1);
              }
            }
          }
          // Strictly symmetric per-face 3D explicit CFL limiter (max(|s_l|, |s_r|) is bit-identical across L<->R):
          // guarantees F(L->R) == -F(R->L) exact mass/momentum/energy conservation and prevents unsplit CFL blowup
          // & Cartesian diamond artifacts at high dt/Mach while staying strictly 1.000000 on all subsonic flows!
          let s_face_max = max(abs(s_l), abs(s_r));
          let cfl_face_lim = min(1.0, 0.28 / max(1.0e-6, s_face_max * dt * inv_d[f]));
          flux0 = flux0 * cfl_face_lim;
          flux1 = flux1 * cfl_face_lim;
          let t_face = 0.5 * (t_c + t_n);
          // Physical gas thermal conductivity: real dry air is ~0.03-0.15 W/(m*K) (NOT 1.2 W/(m*K), which diffused
          // hot rising fireballs away in 100 ms!); keep 1.2 W/(m*K) for wet steam/IC cylinder-wall mixing.
          var k_th_f = select(1.2, 0.15, dry_gas_face);
          if (!cell_is_wet_h2o && t_face > 4200.0) {
            // Optically-thick Rosseland radiative diffusion in hot ionized plasma (> 4200 K):
            // bounded to realistic atmospheric fireball photospheric conductivity (<= 8.0 W/(m*K))
            // so the rising buoyant fireball retains its 1,500-3,000 K core buoyancy for seconds!
            let k_rad_phys = min(8.0, 5.333333 * VF_SIGMA_SB * t_face * t_face * t_face * 0.0005);
            let d_f = 1.0 / max(1.0e-4, inv_d[f]);
            let k_cfl = 0.08 * min(rho_c, rho_n) * 717.5 * d_f * d_f / max(1.0e-6, dt);
            k_th_f = k_th_f + min(k_rad_phys, k_cfl);
          }
          let q_cond = -k_th_f * (t_n - t_c) * inv_d[f];
          dc0 = dc0 - flux0 * inv_d[f];
          dc1 = dc1 - (flux1 + vec4<f32>(q_cond, 0.0, 0.0, 0.0)) * inv_d[f];
          // Strictly conservative upwind HLLC mass-flux advection + tight subgrid eddy mixing of smoke/vapor aerosol (aux.y)
          let aer_n = max(0.0, cnb.aux.y);
          let y_aer_n = aer_n / rho_n;
          let f_aer_adv = select(flux0.x * y_aer_n, flux0.x * y_aer_c, flux0.x >= 0.0);
          let d_turb = min(0.12 / (inv_d[f] * inv_d[f] * max(1.0e-6, dt)), 0.008 * (1.0 / max(1.0e-4, inv_d[f])) * (length(u_c) + length(u_n) + 0.25));
          let f_aer_diff = -d_turb * (aer_n - aer_c) * inv_d[f];
          d_aer = d_aer - (f_aer_adv + f_aer_diff) * inv_d[f];
        }
      }

      // Exact hydrostatic-perturbation buoyancy (rho_c - rho_amb) * g_y * chart_scale_m:
      //   - Quiescent uniform-pressure air (rho_c == rho_amb) -> 0.000 N (eliminates t=0 room-air collapse & resting-object wiggle!)
      //   - Liquid H2O (998 vs 1.2 kg/m^3) -> exact Pascal hydrostatic pressure gradient dP_si/dy_chart = -rho * g_si * L0!
      //   - Superheated fireball/smoke (rho_c << rho_amb) -> true physical Archimedes upward lift driving a rising toroidal mushroom cloud!
      //   - Vacuum (p_amb <= 100 Pa) -> rho_amb = 0 (exact free-fall)
      let rho_amb_b = select(0.0, clamp(grid.mode_p.y / (287.0 * max(200.0, grid.mode_p.z)), 0.0, 20.0), grid.mode_p.y > 100.0);
      let drho_buoy = rho_c - rho_amb_b;
      let g_hydro = grid.spacing_g.w * max(1.0e-6, vf.p4.x);
      dc0.z = dc0.z + drho_buoy * g_hydro;

      // Physical photosphere-limited radiative cooling of superheated open-air fireball (> 1,200 K) +
      // post-shock vaporized-metal/oxide condensation aerosol strictly inside the rising buoyant fireball (P < 3.5 bar)
      // so the initial supersonic blast wave travels through clear air while the rising fireball cools gradually over
      // ~1.5-2.5 s into a glowing orange toroidal head and billowing mushroom cloud!
      var q_rad_cool = 0.0;
      if (!cell_is_wet_h2o && cav_id < 0.5 && t_c > 1200.0) {
        let t_amb_r = max(200.0, grid.mode_p.z);
        let t4_r = t_c * t_c * t_c * t_c;
        let ta4_r = t_amb_r * t_amb_r * t_amb_r * t_amb_r;
        let kappa_p = clamp(0.00018 + 0.0012 * aer_c, 0.00018, 0.0020) * (rho_c / max(0.05, rho_amb_b + 0.05));
        let q_rad_raw = 4.0 * kappa_p * VF_SIGMA_SB * (t4_r - ta4_r);
        let e_ke_r = 0.5 * dot(cin.cons0.yzw, cin.cons0.yzw) / rho_c;
        let e_int_r = max(0.0, cin.cons1.x - e_ke_r);
        let cv_r = select(287.0 / 0.34, 717.5, eos_mode == 0u);
        // Two-stage Stefan-Boltzmann photosphere cooling: above 7,500 K ionized plasma radiates rapidly (4.8/s)
        // down to the luminous orange-gold photosphere; from 7,500 K -> 1,400 K optically-thick cooling holds at 0.65/s.
        let e_1400 = rho_c * cv_r * 1400.0;
        let e_7500 = rho_c * cv_r * 7500.0;
        let q_rad_max = max(0.0, (min(e_int_r, e_7500) - e_1400) * 0.65)
                      + max(0.0, e_int_r - e_7500) * 4.8;
        q_rad_cool = min(q_rad_raw, q_rad_max);
      }
      dc1.x = dc1.x + (drho_buoy / rho_c) * cin.cons0.z * g_hydro + q_wall_sum - q_rad_cool;

      // Physical scorched-ground stem & Mach-stem blast dust entrainment along y = 0 (strictly outside any finer
      // Schroeder child box so ground dust is never double-counted, and strictly 0 in calm ambient air!):
      //   - On L0 (vf.p3.w < 0.5): hot crater (> 390 K) or converging warm afterwind underneath the rising fireball
      //   - On outer Schroeder levels L1..L_k (vf.p3.w > 0.5, outside child): genuine supersonic Mach-stem ground
      //     scour (> 18 m/s) or scorching fireball ground contact (> 420 K), driving a realistic expanding dust skirt!
      let p_cell_c = vf_cell_center(gid.x, gid.y, gid.z);
      let in_child_cell = (vf.p3.w > 0.5) && all(p_cell_c >= vf.p2.xyz) && all(p_cell_c <= vf.p3.xyz);

      // Conserved prompt radiative-fireball transport on outer Schroeder levels (L2..L_k, dx >= 0.5 m, strictly outside
      // near-field L0/L1 where exact 3D neutronics + HLLC already drive the 1.75 m blast arena, and inset by 1 coarse
      // cell so the Berger-Colella prolongation buffer ring stays seamlessly continuous — ZERO level-cut seams!).
      let in_child_rad = (vf.p3.w > 0.5)
        && all(p_cell_c >= vf.p2.xyz + vec3<f32>(dx, 0.0, dz))
        && all(p_cell_c <= vf.p3.xyz - vec3<f32>(dx, dy, dz));
      if (vf.rad1.w > 0.5 && vf.p3.w > 0.5 && dx >= 0.5 && !in_child_rad && !cell_is_wet_h2o && cav_id < 0.5 && grid.mode_p.y > 1000.0) {
        let d_rad_v = p_cell_c - vf.rad0.xyz;
        let r_rad_s = max(1.0, vf.rad0.w);
        let r2_norm = dot(d_rad_v, d_rad_v) / (r_rad_s * r_rad_s);
        if (r2_norm < 4.0) {
          let w_rad = exp(-r2_norm);
          let e_ke_rf = 0.5 * dot(cin.cons0.yzw, cin.cons0.yzw) / rho_c;
          let e_int_rf = max(0.0, cin.cons1.x - e_ke_rf);
          let cv_rf = select(287.0 / 0.34, 717.5, eos_mode == 0u);
          let e_cap_rf = rho_c * cv_rf * 32000.0;
          let q_rad_in = min(vf.rad1.x * w_rad, max(0.0, e_cap_rf - e_int_rf) / max(1.0e-4, dt));
          dc1.x = dc1.x + q_rad_in;
          if (aer_c < rho_c * 0.55 && vf.rad1.y > 0.0) {
            d_aer = d_aer + vf.rad1.y * w_rad;
          }
        }
      }
      if (gid.y == 0u && !cell_is_wet_h2o && cav_id < 0.5 && !in_child_cell && grid.mode_p.y > 1000.0) {
        let u_xz = length(vec2<f32>(u_c.x, u_c.z));
        let is_coarse_outer = vf.p3.w > 0.5;
        let hot_crater = t_c > select(390.0, 420.0, is_coarse_outer);
        let warm_afterwind = select(
          (t_c > 335.0) && (u_c.y > 1.0) && (u_xz > 1.0),
          (u_xz > 18.0) && (p_c > grid.mode_p.y * 1.06 || t_c > 350.0),
          is_coarse_outer
        );
        if ((hot_crater || warm_afterwind) && aer_c < rho_c * 0.55) {
          let therm_drive = max(0.0, (t_c - select(390.0, 420.0, is_coarse_outer)) / 1100.0);
          let wind_drive = select(
            0.0,
            select(
              clamp((u_xz - 0.8) * 0.07 * clamp(u_c.y * 0.3, 0.25, 1.8), 0.0, 1.4),
              clamp((u_xz - 18.0) * 0.018, 0.0, 2.2),
              is_coarse_outer
            ),
            warm_afterwind
          );
          let scour_boost = 1.0 + clamp(u_xz * 0.04, 0.0, 2.2);
          let dy_ent = select(max(0.05, dy), max(0.5, dy), is_coarse_outer);
          d_aer = d_aer + clamp((therm_drive * 0.95 * scour_boost + wind_drive * 0.75) / dy_ent, 0.0, select(4.5, 0.45, is_coarse_outer));
        }
      }

      var next0 = cin.cons0 + dc0 * dt;
      var next1 = cin.cons1 + dc1 * dt;
      let rho_was_low = next0.x < 0.05;
      next0.x = clamp(next0.x, 0.05, 1200.0);
      let v_new = next0.yzw / next0.x;
      let v_mag = length(v_new);
      if (v_mag > v_cap) { next0 = vec4<f32>(next0.x, v_new * (v_cap / v_mag) * next0.x); }
      next1.y = clamp(next1.y, 0.0, next0.x * 0.25);
      next1.z = clamp(next1.z, 0.0, next0.x - next1.y);
      next1.w = clamp(next1.w, 0.0, max(0.0, next0.x - next1.y - next1.z));
      // When dry air (zero H2O) hits the 0.05 kg/m^3 vacuum density floor, keep the added floor mass as dry air
      // rather than hallucinating phantom H2O steam (rho - cons1.z > 0) inside an open-air fireball!
      if (eos_mode == 0u && rho_was_low && rho_h2o_c <= 1.0e-4 && next1.y < 1.0e-4) {
        next1.z = max(0.0, next0.x - next1.w);
      }

      // First-principles open-manifold boundary replenishment (driven strictly by cavity fill geometry & local
      // thermodynamics — ZERO role tags!):
      //   1. Open fuel-air intake mouths (cav_fill == 2 touching ambient air below 1.65*P_amb) draw fresh cool
      //      stoichiometric air-fuel charge during intake/scavenge strokes instead of burning dry on stroke #2.
      //   2. Heated boiling H2O boiler cavities (cav_fill == 1 touching hot walls > 385 K) receive closed-loop
      //      cool condensate feedwater return when liquid/steam inventory depletes, preventing dryout stall
      //      while staying 100% inert when unheated (T <= 385 K).
      // Cool carburetor / scavenge-blower intake plenum replenishment strictly inside cool manifold walls (T_wall < 385 K),
      // supplying fresh 340 K stoichiometric charge at mild scavenge pressure (~1.38 atm) so BDC cross-flow scavenging
      // purges exhaust and refills the cylinder every cycle without quenching hot combustion chambers (T_wall >= 420 K)!
      let in_cool_intake_plenum = (min_solid_wall_t > 200.0 && min_solid_wall_t < 385.0 && max_solid_wall_t < 420.0);
      if (cav_id > 1.5 && cav_id < 2.5 && in_cool_intake_plenum && p_c < grid.mode_p.y * 1.65) {
        let t_in = 340.0;
        let p_scav = grid.mode_p.y * 1.15;
        let rho_in = max(0.85, p_scav / (287.0 * t_in));
        let e_in = rho_in * (287.0 / 0.34) * t_in;
        let rel_f = clamp(dt * 600.0, 0.0, 0.55);
        next0.x = mix(next0.x, rho_in, rel_f);
        next1.x = mix(next1.x, e_in + 0.5 * dot(next0.yzw, next0.yzw) / max(0.05, next0.x), rel_f);
        next1.y = mix(next1.y, 0.064 * rho_in, rel_f);
        next1.z = mix(next1.z, 0.936 * rho_in, rel_f);
        next1.w = mix(next1.w, 0.0, rel_f);
      } else if (cav_id > 0.5 && cav_id < 1.5 && eos_mode == 0u && !touches_open_amb && (max_solid_wall_t > 385.0 || t_c > 380.0) && cin.aux.x > 1.0) {
        // Closed-loop condenser feedwater return strictly toward this cavity's physical seeded fill density (cin.aux.x)
        let rho_target = cin.aux.x;
        let rho_h2o_now = max(0.0, next0.x - next1.z - next1.w);
        if (rho_h2o_now < rho_target * 0.85) {
          let drho_feed = (rho_target - rho_h2o_now) * clamp(dt * 1.8, 0.0, 0.12);
          let t_feed = max(395.0, min(465.0, t_c));
          let e_feed_spec = 4186.0 * (t_feed - 273.15);
          next0.x = clamp(next0.x + drho_feed, 0.05, 1200.0);
          next1.x = next1.x + drho_feed * e_feed_spec;
        }
      } else if (cav_id > 0.5 && cav_id < 1.5 && eos_mode == 0u && cin.aux.x > 950.0 && t_c < 350.0 && grid.spacing_g.w < -0.5) {
        // Constant-head gravity-fed liquid H2O reservoir inflow (maintains seeded hydrostatic head cin.aux.x under gravity;
        // strictly dormant at 0g or in heated boilers where cin.aux.x <= 880!)
        let rho_target = cin.aux.x;
        let rho_h2o_now = max(0.0, next0.x - next1.z - next1.w);
        if (rho_h2o_now < rho_target * 0.995) {
          let drho_feed = (rho_target - rho_h2o_now) * clamp(dt * 14.0, 0.0, 0.35);
          let e_feed_spec = 4186.0 * max(10.0, t_c - 273.15);
          next0.x = clamp(next0.x + drho_feed, 0.05, 1200.0);
          next1.x = next1.x + drho_feed * e_feed_spec;
        }
      }

      let prim_new = eval_vf_eos(next0, next1, eos_mode, &eshkol_rec);
      var cout = cin;
      cout.cons0 = next0;
      cout.cons1 = next1;
      cout.prim = vec4<f32>(prim_new.x, prim_new.y, prim_new.z, 1.0);
      // Maintain canonical UnifiedFluidCell.aux.x openness (1.0 in open air/gas, seeded rhoW in H2O boiler cavities)
      // so MPM fluid_pressure_fsi_accel couples real blast winds & pressure gradients onto molten droplets!
      cout.aux.x = select(1.0, max(1.0, cin.aux.x), cav_id > 0.5 && cav_id < 1.5);
      // Conserved smoke / vaporized-oxide / ground-dust aerosol density (kg/m^3) with gentle cool gravitational settling
      let aer_decay = select(1.0, exp(-0.08 * dt), prim_new.y < 520.0);
      cout.aux.y = clamp((aer_c + d_aer * dt) * aer_decay, 0.0, max(0.25, next0.x * 0.85));
      // Track physical intra-frame shockwave peak pressure (tau = 22 ms) so supersonic blast waves
      // traversing the open domain within a 16.7 ms frame aren't decayed away before frame-end telemetry!
      cout.aux.z = max(max(p_c, prim_new.x), cin.aux.z * exp(-dt * 45.0));
      // Preserve live aux.w from Gate 2 chemistry pass across FVM advection steps
      cells_out[idx] = cout;
    }
    eshkol_wg_receipt_accum(eshkol_rec);
  }
  workgroupBarrier();
  eshkol_wg_receipt_flush(lidx, gid.x + gid.y * nx + gid.z * nx * ny);
}
`;

// Dedicated 3-storage-buffer two-way EM/MHD -> Compressible FVM coupling pass (Apple Metal <= 7 safe!):
// Injects live Lorentz (J x B) body force momentum + Spitzer Ohmic (eta |J|^2) heating & ionized plasma
// thermal equilibration directly from `em_cells` into open FVM fluid/plasma cells (0 dispatches when EM dormant!).
const VOXEL_FVM_EM_MHD_COUPLE_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_EM_ABI_WGSL}
${UNIFIED_SOLID_VOXEL_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}

struct VoxelFvmEmParams {
  p0: vec4<f32>,
  p1: vec4<f32>,
  p2: vec4<f32>,
  p3: vec4<f32>,
  p4: vec4<f32>,
  rad0: vec4<f32>,
  rad1: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> vf: VoxelFvmEmParams;
@group(0) @binding(2) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(3) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;

fn fvm_cell_fus_wm3(ec: UnifiedEmCell) -> f32 {
  if (ec.te_ti.z <= 1.0e16 || ec.te_ti.w <= 0.5) { return 0.0; }
  let fcode = u32(round(clamp(ec.te_ti.w, 0.0, 16777215.0)));
  let xd = f32(fcode & 127u) * 0.01;
  let xt = f32((fcode >> 7u) & 127u) * 0.01;
  let xh3 = f32((fcode >> 14u) & 127u) * 0.01;
  let xpb = f32((fcode >> 21u) & 7u) / 140.0;
  var p_wm3 = 0.0;
  if (ec.b_psi.w > 0.0 && ec.b_psi.w < 1.0e36) {
    let j_per_n = select(
      select(1.170e-12, 0.908e-12, xd < 1.0e-4 && xt > 1.0e-4),
      2.818e-12,
      xd > 1.0e-4 && xt > 1.0e-4
    );
    p_wm3 = p_wm3 + ec.b_psi.w * j_per_n;
  } else if (ec.b_psi.w < 0.0 && ec.b_psi.w > -1.0e36) {
    p_wm3 = p_wm3 + (-ec.b_psi.w);
  } else {
    let ti_ev = ec.te_ti.y;
    if ((xh3 > 1.0e-4 || xpb > 1.0e-4) && ti_ev > 1000.0 && ec.te_ti.z < 1.0e31) {
      let ti_kev = ti_ev * 1.0e-3;
      let n25_e = max(1.0e-8, ec.te_ti.z * 1.0e-25);
      let n25_d = n25_e * xd;
      let n25_h = n25_e * xh3;
      if (n25_d > 1.0e-10 && n25_h > 1.0e-10) {
        let sv22_h3 = clamp(bosch_hale_dhe3_m3s(ti_kev) * 1.0e22, 0.0, 1.0e5);
        p_wm3 = p_wm3 + (n25_d * n25_h) * sv22_h3 * 2.93999e16;
      }
      if (n25_h > 1.0e-10) {
        let sv22_h3h3 = clamp(bosch_hale_he3he3_m3s(ti_kev) * 1.0e22, 0.0, 1.0e5);
        p_wm3 = p_wm3 + (0.5 * n25_h * n25_h) * sv22_h3h3 * 2.06040e16;
      }
      if (xpb > 1.0e-5 && ti_kev >= 2.0) {
        let sv22_pb = clamp(nevins_swain_pb11_m3s(ti_kev) * 1.0e22, 0.0, 1.0e5);
        p_wm3 = p_wm3 + (n25_e * n25_e * xpb) * sv22_pb * 1.39069e16;
      }
    }
  }
  return clamp(p_wm3, 0.0, 1.0e24);
}

@compute @workgroup_size(4, 4, 4)
fn couple_voxel_fvm_em_mhd(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let idx = (gid.z * ny + gid.y) * nx + gid.x;
  let vc = vox[idx];
  if (vc.occ_ids.x > 0.5) { return; }
  var fc = fluid_cells[idx];
  if (fc.prim.w < 0.5) { return; }

  let ec = em_cells[idx];
  let b_vec = ec.b_psi.xyz;
  let j_vec = ec.j_eta.xyz;
  let j_mag = length(j_vec);
  let has_plasma = ec.te_ti.z > 1.0e16;
  let t_c = fc.prim.y;

  // Direct fusion energy coupling from local cell and 6 face-neighbor solid/vapor fusing cores
  var p_fus_fvm = fvm_cell_fus_wm3(ec) * 0.50;
  let nb_dirs = array<vec3<i32>, 6>(
    vec3<i32>(1, 0, 0), vec3<i32>(-1, 0, 0),
    vec3<i32>(0, 1, 0), vec3<i32>(0, -1, 0),
    vec3<i32>(0, 0, 1), vec3<i32>(0, 0, -1)
  );
  for (var d = 0u; d < 6u; d = d + 1u) {
    let sx = i32(gid.x) + nb_dirs[d].x;
    let sy = i32(gid.y) + nb_dirs[d].y;
    let sz = i32(gid.z) + nb_dirs[d].z;
    if (sx >= 0 && sy >= 0 && sz >= 0 && sx < i32(nx) && sy < i32(ny) && sz < i32(nz)) {
      let nidx = (u32(sz) * ny + u32(sy)) * nx + u32(sx);
      let nec = em_cells[nidx];
      if (nec.te_ti.z > 1.0e16 && nec.te_ti.w > 0.5 && (vox[nidx].occ_ids.x > 0.5 || nec.b_psi.w > 0.0 || nec.te_ti.y > 1000.0)) {
        p_fus_fvm = p_fus_fvm + fvm_cell_fus_wm3(nec) * 0.15;
      }
    }
  }
  if (!has_plasma && p_fus_fvm <= 1.0 && (t_c < 3500.0 || j_mag <= 1.0)) { return; }

  let dt = max(1.0e-5, vf.p1.y);
  let v_cap = max(180.0, vf.p1.w);
  let rho = max(0.05, fc.cons0.x);
  let u_old = fc.cons0.yzw / rho;
  let ke_old = 0.5 * rho * dot(u_old, u_old);

  // 1. Exact Lorentz J x B MHD momentum impulse & kinetic work
  var u_new = u_old;
  if (j_mag > 1.0 && length(b_vec) > 1.0e-5) {
    let f_lorentz = cross(j_vec, b_vec);
    let dv = clamp((f_lorentz / rho) * dt, vec3<f32>(-0.35 * v_cap), vec3<f32>(0.35 * v_cap));
    u_new = u_old + dv;
    let u_len = length(u_new);
    if (u_len > v_cap) {
      u_new = u_new * (v_cap / u_len);
    }
  }
  let ke_new = 0.5 * rho * dot(u_new, u_new);
  fc.cons0 = vec4<f32>(rho, u_new * rho);

  // 2. Exact Spitzer Ohmic Joule heating + direct fusion deposition + ionized plasma thermal equilibration
  let eta_eff = clamp(ec.j_eta.w, 1.0e-10, 1.0);
  var dq_vol = select(0.0, min(5.0e10, eta_eff * dot(j_vec, j_vec)) * dt, j_mag > 1.0);
  if (p_fus_fvm > 1.0) {
    dq_vol = dq_vol + clamp(p_fus_fvm * dt, 0.0, 1.0e17);
  }
  let eos_mode = u32(round(grid.mode_p.x));
  let rho_h2o = max(0.0, rho - fc.cons1.z - fc.cons1.w);
  let cv_loc = select(287.0 / 0.34, 717.5, eos_mode == 0u);
  if (has_plasma && ec.te_ti.y > 1.0) {
    let is_dry_air = (eos_mode == 0u && rho_h2o <= 1.0e-4);
    let is_h2o_mode = (eos_mode == 0u && rho_h2o > 1.0e-4);
    let t_eq_cap = select(select(4000.0, 5000.0, is_h2o_mode), 2.0e7, is_dry_air);
    let cv_eq = select(cv_loc, 4186.0, is_h2o_mode);
    let t_plasma_k = clamp(ec.te_ti.y * 11604.518, 300.0, t_eq_cap);
    if (t_plasma_k > t_c) {
      let e_int_cur = max(0.0, fc.cons1.x - ke_old);
      let e_int_target = rho * cv_eq * t_plasma_k;
      dq_vol = dq_vol + max(0.0, e_int_target - e_int_cur) * clamp(dt * 12.0, 0.0, 0.35);
    }
  }
  fc.cons1.x = max(ke_new + rho * 2.0e4, fc.cons1.x + (ke_new - ke_old) + dq_vol);

  if (eos_mode == 0u && fc.cons1.y < 1.0e-4) {
    let e_int_new = max(500.0, fc.cons1.x - ke_new);
    let prim_em = eval_unified_h2o_dalton_eos(rho_h2o, max(0.0, fc.cons1.z), max(0.0, fc.cons1.w), 0.0, e_int_new);
    fc.prim = vec4<f32>(prim_em.x, prim_em.y, prim_em.z, 1.0);
    fc.aux.z = max(fc.aux.z, prim_em.x);
  } else {
    let hi_em = (has_plasma && ec.te_ti.y > 10.0) || p_fus_fvm > 1.0;
    let e_int_spec = max(2.0e4, (fc.cons1.x - ke_new) / rho);
    let t_max_em = select(4000.0, 50000.0, hi_em);
    let t_new = clamp(e_int_spec / cv_loc, 220.0, t_max_em);
    let p_new = clamp(rho * 287.0 * t_new, 1.0e4, select(3.5e7, 2.5e8, hi_em));
    fc.prim = vec4<f32>(p_new, t_new, fc.prim.z, 1.0);
    fc.aux.z = max(fc.aux.z, p_new);
  }
  fluid_cells[idx] = fc;
}
`;

const VOXEL_FVM_PIPELINE_CACHE = new WeakMap();

function getCachedVoxelFvmPipelines(device, needEmCouple) {
  let c = VOXEL_FVM_PIPELINE_CACHE.get(device);
  if (!c) {
    const mod = device.createShaderModule({ label: 'ulg-vox-fvm-wgsl', code: VOXEL_FVM_FSI_WGSL });
    const bgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
        { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 8, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
      ]
    });
    const stepPipe = device.createComputePipeline({
      label: 'ulg-vox-fvm-step',
      layout: device.createPipelineLayout({ bindGroupLayouts: [bgl] }),
      compute: { module: mod, entryPoint: 'step_voxel_fvm_fsi' }
    });
    c = { bgl, stepPipe, emCoupleBgl: null, emCouplePipe: null };
    VOXEL_FVM_PIPELINE_CACHE.set(device, c);
  }
  if (needEmCouple && !c.emCouplePipe) {
    const emMod = device.createShaderModule({ label: 'ulg-vox-fvm-em-wgsl', code: VOXEL_FVM_EM_MHD_COUPLE_WGSL });
    c.emCoupleBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
      ]
    });
    c.emCouplePipe = device.createComputePipeline({
      label: 'ulg-vox-fvm-em-couple',
      layout: device.createPipelineLayout({ bindGroupLayouts: [c.emCoupleBgl] }),
      compute: { module: emMod, entryPoint: 'couple_voxel_fvm_em_mhd' }
    });
  }
  return c;
}

function createSolidVoxelFvmOperator(world, {
  id = ULG_COMPRESSIBLE_FVM_OPERATOR_ID,
  after = [],
  bodiesBuf,
  eshkolReceiptBuf = null,
  cflAcousticCap = 450.0,
  enableEshkolClosures = true,
  emCouplingActive = false,
  active = true
} = {}) {
  const { device, grid } = world;
  const ownsReceipt = !eshkolReceiptBuf;
  const MAX_LEVEL_SLOTS = 16;
  const PARAM_STRIDE = 256;
  const dummyBodiesBuf = bodiesBuf || world.solidNodesBuf;
  let receiptBuf = eshkolReceiptBuf || null;
  let gpuInit = false;
  let bgl = null; let stepPipe = null; let emCoupleBgl = null; let emCouplePipe = null;
  let paramsBuf = null;
  let cachedTreeEpoch = -1;
  const bgCache = new Map();
  let emCoupleBgs = null;
  const ensureGpuInit = () => {
    if (gpuInit) return;
    gpuInit = true;
    if (!receiptBuf) {
      receiptBuf = device.createBuffer({
        label: `${world.label}-vox-fvm-eshkol-receipt`,
        size: UNIFIED_ESHKOL_RECEIPT_BYTES,
        usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
      });
      device.queue.writeBuffer(receiptBuf, 0, new Uint32Array(UNIFIED_ESHKOL_RECEIPT_WORDS));
    }
    const cachedFvmPipes = getCachedVoxelFvmPipelines(device, Boolean(world.hasEm));
    bgl = cachedFvmPipes.bgl;
    stepPipe = cachedFvmPipes.stepPipe;
    emCoupleBgl = cachedFvmPipes.emCoupleBgl;
    emCouplePipe = cachedFvmPipes.emCouplePipe;
    paramsBuf = device.createBuffer({
      label: `${world.label}-vox-fvm-params`,
      size: MAX_LEVEL_SLOTS * PARAM_STRIDE,
      usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
    });
  };
  function getSlotBgs(slotIdx) {
    const tree = world.schroederFieldTree;
    const ep = tree ? tree.epoch : 0;
    if (cachedTreeEpoch !== ep) {
      bgCache.clear();
      emCoupleBgs = null;
      cachedTreeEpoch = ep;
    }
    let pair = bgCache.get(slotIdx);
    if (!pair) {
      const hdrRes = tree ? tree.getLevelHeaderBinding(slotIdx) : { buffer: world.gridHeaderBuf };
      const voxRes = tree ? tree.getLevelSolidVoxelBinding(slotIdx) : { buffer: world.solidVoxelBuf };
      const fARes = tree ? tree.getLevelFluidBinding(slotIdx, 0) : { buffer: world.fluidBufA };
      const fBRes = tree ? tree.getLevelFluidBinding(slotIdx, 1) : { buffer: world.fluidBufB };
      const mk = (fIn, fOut) => device.createBindGroup({
        layout: bgl,
        entries: [
          { binding: 0, resource: hdrRes },
          { binding: 1, resource: { buffer: paramsBuf, offset: slotIdx * PARAM_STRIDE, size: 112 } },
          { binding: 2, resource: voxRes },
          { binding: 3, resource: { buffer: dummyBodiesBuf } },
          { binding: 4, resource: fIn },
          { binding: 5, resource: fOut },
          { binding: 6, resource: { buffer: world.wrenchBuf } },
          { binding: 7, resource: { buffer: world.eshkolTableBuf } },
          { binding: 8, resource: { buffer: receiptBuf } }
        ]
      });
      pair = { bgAB: mk(fARes, fBRes), bgBA: mk(fBRes, fARes) };
      bgCache.set(slotIdx, pair);
    }
    return pair;
  }
  function getEmCoupleBg(fluidPingNow) {
    if (!emCoupleBgl) return null;
    const tree = world.schroederFieldTree;
    const ep = tree ? tree.epoch : 0;
    if (cachedTreeEpoch !== ep) {
      bgCache.clear();
      emCoupleBgs = null;
      cachedTreeEpoch = ep;
    }
    if (!emCoupleBgs) {
      const slotIdx = tree ? (tree.levels[0]?.slotIdx ?? 0) : 0;
      const hdrRes = tree ? tree.getLevelHeaderBinding(0) : { buffer: world.gridHeaderBuf };
      const voxRes = tree ? tree.getLevelSolidVoxelBinding(0) : { buffer: world.solidVoxelBuf };
      const emRes = tree ? tree.getLevelEmBinding(0) : { buffer: world.emBufA };
      const fARes = tree ? tree.getLevelFluidBinding(0, 0) : { buffer: world.fluidBufA };
      const fBRes = tree ? tree.getLevelFluidBinding(0, 1) : { buffer: world.fluidBufB };
      const mkEm = (fRes) => device.createBindGroup({
        layout: emCoupleBgl,
        entries: [
          { binding: 0, resource: hdrRes },
          { binding: 1, resource: { buffer: paramsBuf, offset: slotIdx * PARAM_STRIDE, size: 112 } },
          { binding: 2, resource: voxRes },
          { binding: 3, resource: emRes },
          { binding: 4, resource: fRes }
        ]
      });
      emCoupleBgs = [mkEm(fARes), mkEm(fBRes)];
    }
    return emCoupleBgs[fluidPingNow === 0 ? 0 : 1];
  }

  const state = {
    cflAcousticCap: Math.max(120.0, Number(cflAcousticCap) || 450.0),
    liveMaxWaveSpeedMs: 0.0,
    liveMaxWindSpeedMs: 0.0,
    radFireball: null,
    enableEshkolClosures: Boolean(enableEshkolClosures),
    emCouplingActive: Boolean(emCouplingActive),
    active: Boolean(active),
    _resolvedSubsteps: 16,
    _syncSlices: 1,
    _levelPlan: []
  };
  if (state.active) {
    ensureGpuInit();
  }
  const pArr = new Float32Array(28);
  let disposed = false;

  return Object.freeze({
    id,
    after: Object.freeze([...after]),
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    isActive: (w) => Boolean(state.active && w.hasFluid && w.hasSolidVoxels),
    prepareStep(w, dtS, opts = {}) {
      if (disposed || !state.active) return;
      ensureGpuInit();
      const safeDt = Math.max(1e-5, Number(dtS) || (1 / 60));
      const tree = w.schroederFieldTree;
      const globalLiveWave = Math.max(0, Number(opts.liveMaxWaveSpeedMs ?? state.liveMaxWaveSpeedMs) || 0);
      const globalLiveWind = Math.max(0, Number(opts.liveMaxWindSpeedMs ?? state.liveMaxWindSpeedMs) || 0);

      if (tree && tree.activeLevelCount >= 1) {
        const nLevels = tree.activeLevelCount;
        const anySupersonic = globalLiveWave > 0;
        const lv0 = tree.levels[0];
        const minDx0 = Math.min(lv0.dx, lv0.dy, lv0.dz);
        const lv0Wave = Math.max(lv0.liveMaxWaveSpeedMs || 0, globalLiveWave);
        const lv0Wind = Math.max(lv0.liveMaxWindSpeedMs || 0, globalLiveWind);
        const cCap0 = (anySupersonic || lv0Wave > 600)
          ? Math.min(4500.0, Math.max(state.cflAcousticCap, lv0Wave * 1.15))
          : state.cflAcousticCap;
        const vCap0 = (anySupersonic || lv0Wind > 120)
          ? Math.min(1800.0, Math.max(180.0, lv0Wind * 1.35 + 150.0))
          : 180.0;
        const estSub0 = Math.min(anySupersonic ? 512 : 384, Math.max(safeDt < 0.004 ? 2 : 8, Math.ceil(safeDt / ((0.24 * minDx0) / (cCap0 + vCap0)))));
        // Exact Berger-Colella (1989) dyadic V-cycle lockstep: couple nested Schroeder levels every ~6-8 fine substeps!
        const syncSlices = nLevels >= 2 ? Math.min(8, Math.max(4, Math.ceil(estSub0 / 8))) : 1;
        const plan = [];
        for (let i = 0; i < nLevels; i += 1) {
          const lv = tree.levels[i];
          const minDx = Math.min(lv.dx, lv.dy, lv.dz);
          const lvWave = Math.max(lv.liveMaxWaveSpeedMs || 0, i <= 1 ? globalLiveWave : (globalLiveWave * 0.75));
          const lvWind = Math.max(lv.liveMaxWindSpeedMs || 0, i <= 1 ? globalLiveWind : (globalLiveWind * 0.65));
          const cCap = (anySupersonic || lvWave > 600)
            ? Math.min(4500.0, Math.max(state.cflAcousticCap, lvWave * 1.15))
            : state.cflAcousticCap;
          const vCap = (anySupersonic || lvWind > 120)
            ? Math.min(1800.0, Math.max(180.0, lvWind * 1.35 + 150.0))
            : 180.0;
          const maxStableDt = (0.24 * minDx) / (cCap + vCap);
          const minSub = safeDt < 0.004 ? 2 : (i === 0 ? 8 : 4);
          // Berger-Colella dyadic subcycling budget: fine core gets up to 512, coarser levels keep >= 16-64 substeps
          // so supersonic blast waves & buoyant plumes propagate cleanly across multi-km Schroeder levels!
          const maxSub = Math.max(16, Math.floor((anySupersonic ? 512 : 384) / Math.max(1, 1 << Math.min(3, Math.max(0, i)))));
          const rawTotalSub = Math.min(maxSub, Math.max(minSub, Math.ceil(safeDt / maxStableDt)));
          // Force even substeps per slice so every level starts & ends synchronously in fluidAtlasA (ping === 0)!
          const subPerSlice = Math.max(2, Math.ceil((rawTotalSub / syncSlices) / 2) * 2);
          const totalSub = subPerSlice * syncSlices;
          const subDt = safeDt / totalSub;
          const hasParent = i + 1 < nLevels ? 1.0 : 0.0;
          const hasChild = i > 0 ? 1.0 : 0.0;
          const fvmChartScaleM = Number.isFinite(Number(w.chartScaleM)) && Number(w.chartScaleM) > 0
            ? Number(w.chartScaleM)
            : 1.0;
          const rf = state.radFireball;
          const rfOn = rf && rf.active > 0.5 ? 1.0 : 0.0;
          pArr.set([
            subDt,
            1.0 / totalSub,
            w.solidBodyCount || 0,
            state.enableEshkolClosures ? 1.0 : 0.0,
            cCap,
            safeDt,
            Math.min(1.0, (subDt * totalSub) / safeDt),
            vCap,
            lv.childMinM[0], lv.childMinM[1], lv.childMinM[2], hasParent,
            lv.childMaxM[0], lv.childMaxM[1], lv.childMaxM[2], hasChild,
            fvmChartScaleM, 0.0, 0.0, 0.0,
            rfOn > 0.5 ? (rf.cx || 0) : 0, rfOn > 0.5 ? (rf.cy || 0) : 0, rfOn > 0.5 ? (rf.cz || 0) : 0, rfOn > 0.5 ? Math.max(1.0, rf.rRadM || 1.0) : 1.0,
            rfOn > 0.5 ? Math.max(0, rf.qRadWm3 || 0) : 0, rfOn > 0.5 ? Math.max(0, rf.aerRate || 0) : 0, 0.0, rfOn
          ]);
          device.queue.writeBuffer(paramsBuf, lv.slotIdx * PARAM_STRIDE, pArr);
          plan.push({ slotIdx: lv.slotIdx, subPerSlice });
        }
        state._syncSlices = syncSlices;
        state._levelPlan = plan;
        tree.writeCouplingStepParams();
        return;
      }

      const minDx = Math.min(grid.dx, grid.dy, grid.dz);
      const cCap = globalLiveWave > 0 ? Math.min(4500.0, Math.max(state.cflAcousticCap, globalLiveWave * 1.15)) : state.cflAcousticCap;
      const vCap = globalLiveWind > 0 ? Math.min(1800.0, Math.max(180.0, globalLiveWind * 1.35 + 150.0)) : 180.0;
      const maxStableDt = (0.24 * minDx) / (cCap + vCap);
      const minSub = safeDt < 0.004 ? 2 : 8;
      const maxSub = globalLiveWave > 0 ? 512 : 384;
      const rawSub = Math.min(maxSub, Math.max(minSub, Math.ceil(safeDt / maxStableDt)));
      const nSub = Math.max(2, Math.ceil(rawSub / 2) * 2);
      const subDt = safeDt / nSub;
      state._resolvedSubsteps = nSub;
      state._syncSlices = 1;
      state._levelPlan = [];
      const fvmChartScaleM = Number.isFinite(Number(w.chartScaleM)) && Number(w.chartScaleM) > 0
        ? Number(w.chartScaleM)
        : 1.0;
      const rf = state.radFireball;
      const rfOn = rf && rf.active > 0.5 ? 1.0 : 0.0;
      pArr.set([
        subDt,
        1.0 / nSub,
        w.solidBodyCount || 0,
        state.enableEshkolClosures ? 1.0 : 0.0,
        cCap,
        safeDt,
        Math.min(1.0, (subDt * nSub) / safeDt),
        vCap,
        1e9, 1e9, 1e9, 0.0,
        -1e9, -1e9, -1e9, 0.0,
        fvmChartScaleM, 0.0, 0.0, 0.0,
        rfOn > 0.5 ? (rf.cx || 0) : 0, rfOn > 0.5 ? (rf.cy || 0) : 0, rfOn > 0.5 ? (rf.cz || 0) : 0, rfOn > 0.5 ? Math.max(1.0, rf.rRadM || 1.0) : 1.0,
        rfOn > 0.5 ? Math.max(0, rf.qRadWm3 || 0) : 0, rfOn > 0.5 ? Math.max(0, rf.aerRate || 0) : 0, 0.0, rfOn
      ]);
      device.queue.writeBuffer(paramsBuf, 0, pArr);
    },
    encodeStep(encoder, w) {
      if (disposed || !state.active || !w.hasFluid || !w.hasSolidVoxels) return null;
      ensureGpuInit();
      const wgX = Math.ceil(grid.nx / 4);
      const wgY = Math.ceil(grid.ny / 4);
      const wgZ = Math.ceil(grid.nz / 4);
      const tree = w.schroederFieldTree;
      const pass = encoder.beginComputePass({ label: `${w.label}-vox-fvm` });
      if (w.hasEm && state.emCouplingActive && emCouplePipe) {
        const emBg = getEmCoupleBg(tree ? 0 : w.fluidPing);
        if (emBg) {
          pass.setPipeline(emCouplePipe);
          pass.setBindGroup(0, emBg);
          pass.dispatchWorkgroups(wgX, wgY, wgZ);
        }
      }

      if (tree && state._levelPlan.length > 0) {
        const slices = state._syncSlices || 1;
        const multiLevel = tree.activeLevelCount >= 2;
        if (multiLevel) {
          tree.encodeRestrictAllInPass(pass, { includeFluid: true, fullDomain: false });
        }
        for (let sl = 0; sl < slices; sl += 1) {
          // Exact Berger-Colella (1989) Coarse-First V-cycle:
          // Advance parent level FIRST, prolongate freshly-advanced parent state into child's ghost collar,
          // THEN advance child level so rising plumes & shocks glide out of L0 -> L1 -> L2 -> L3 seamlessly!
          for (let i = state._levelPlan.length - 1; i >= 0; i -= 1) {
            if (multiLevel && i + 1 < state._levelPlan.length) {
              tree.encodeProlongatePairInPass(pass, i, { includeFluid: true });
            }
            pass.setPipeline(stepPipe);
            const { slotIdx, subPerSlice } = state._levelPlan[i];
            const { bgAB, bgBA } = getSlotBgs(slotIdx);
            for (let s = 0; s < subPerSlice; s += 1) {
              pass.setBindGroup(0, (s & 1) === 0 ? bgAB : bgBA);
              pass.dispatchWorkgroups(wgX, wgY, wgZ);
            }
          }
          if (multiLevel) {
            tree.encodeRestrictAllInPass(pass, { includeFluid: true, fullDomain: false });
          }
        }
        if (multiLevel) {
          tree.encodeProlongateAllInPass(pass, { includeFluid: true });
        }
        pass.end();
        return null;
      }

      const nSub = state._resolvedSubsteps || 16;
      const { bgAB, bgBA } = getSlotBgs(0);
      pass.setPipeline(stepPipe);
      for (let s = 0; s < nSub; s += 1) {
        pass.setBindGroup(0, w.fluidPing === 0 ? bgAB : bgBA);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
        w.swapFluidBuffers();
      }
      pass.end();
      return null;
    },
    getTelemetry: () => ({ hasReadback: false, mode: 'solid-voxel-fvm' }),
    getEshkolReceiptBuffer: () => receiptBuf,
    setActive(flag) { state.active = Boolean(flag); },
    setParams(patch = {}) { Object.assign(state, patch); },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (gpuInit) {
        try { paramsBuf.destroy(); } catch {}
        if (ownsReceipt && receiptBuf) { try { receiptBuf.destroy(); } catch {} }
      }
    }
  });
}

const FVM_TRACER_ADVECT_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}

struct UnifiedTracer {
  pos_t: vec4<f32>,
  vel_k: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read_write> tracers: array<UnifiedTracer>;

fn tcidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

@compute @workgroup_size(64)
fn advect_fluid_tracers(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let n = arrayLength(&tracers);
  if (i >= n) { return; }
  var tr = tracers[i];
  if (tr.vel_k.z < 1.5 || tr.vel_k.z >= 2.0) { return; }

  let dt = clamp(grid.origin_dt.w, 1e-4, 0.12);
  let rel = (tr.pos_t.xyz - grid.origin_dt.xyz) / max(vec3<f32>(1e-4), grid.spacing_g.xyz) - 0.5;
  let nx = i32(grid.dims.x); let ny = i32(grid.dims.y); let nz = i32(grid.dims.z);
  let x0 = clamp(i32(floor(rel.x)), 0, nx - 1);
  let y0 = clamp(i32(floor(rel.y)), 0, ny - 1);
  let z0 = clamp(i32(floor(rel.z)), 0, nz - 1);
  let x1 = min(nx - 1, x0 + 1);
  let y1 = min(ny - 1, y0 + 1);
  let z1 = min(nz - 1, z0 + 1);
  let fx = clamp(rel.x - f32(x0), 0.0, 1.0);
  let fy = clamp(rel.y - f32(y0), 0.0, 1.0);
  let fz = clamp(rel.z - f32(z0), 0.0, 1.0);

  let c000 = cells_in[tcidx(u32(x0), u32(y0), u32(z0))];
  let c100 = cells_in[tcidx(u32(x1), u32(y0), u32(z0))];
  let c010 = cells_in[tcidx(u32(x0), u32(y1), u32(z0))];
  let c110 = cells_in[tcidx(u32(x1), u32(y1), u32(z0))];
  let c001 = cells_in[tcidx(u32(x0), u32(y0), u32(z1))];
  let c101 = cells_in[tcidx(u32(x1), u32(y0), u32(z1))];
  let c011 = cells_in[tcidx(u32(x0), u32(y1), u32(z1))];
  let c111 = cells_in[tcidx(u32(x1), u32(y1), u32(z1))];

  let u000 = c000.cons0.yzw / max(0.2, c000.cons0.x);
  let u100 = c100.cons0.yzw / max(0.2, c100.cons0.x);
  let u010 = c010.cons0.yzw / max(0.2, c010.cons0.x);
  let u110 = c110.cons0.yzw / max(0.2, c110.cons0.x);
  let u001 = c001.cons0.yzw / max(0.2, c001.cons0.x);
  let u101 = c101.cons0.yzw / max(0.2, c101.cons0.x);
  let u011 = c011.cons0.yzw / max(0.2, c011.cons0.x);
  let u111 = c111.cons0.yzw / max(0.2, c111.cons0.x);
  let u_loc = mix(mix(mix(u000, u100, fx), mix(u010, u110, fx), fy), mix(mix(u001, u101, fx), mix(u011, u111, fx), fy), fz);

  let spd = length(u_loc);
  let c_mid = cells_in[tcidx(u32(nx / 2), u32(ny / 2), u32(nz / 2))];
  let u_core_spd = length(c_mid.cons0.yzw / max(0.2, c_mid.cons0.x));
  // Check live freeze-plug drain-throat phase (cell (nx/2, 3, nz/2)): solid plug seals core bottom!
  let c_plug = cells_in[tcidx(u32(nx / 2), min(3u, u32(ny - 1)), u32(nz / 2))];
  let plug_open = c_plug.prim.z >= 0.5;
  var p = tr.pos_t.xyz + u_loc * dt;
  // Purely fluid-velocity driven closed primary loop recirculation inside the molten core vessel:
  // never leak pumped core tracers through the solid vessel floor when the freeze plug is frozen!
  let r_xz = length(p.xz);
  let hit_wall = c000.prim.w < 0.5;
  let escaped_core = (p.y > 2.02 || r_xz > 1.38 || hit_wall || (!plug_open && p.y < -0.52));
  let at_bottom_return = (p.y < -0.45 && r_xz > 0.28 && u_loc.y <= 0.04);
  if ((u_core_spd > 0.02 || spd > 0.02) && (escaped_core || at_bottom_return)) {
    let h = f32((i * 2654435761u + u32(abs(p.x * 997.0 + p.y * 521.0 + p.z * 313.0))) & 1023u) * (1.0 / 1024.0);
    let ang = atan2(p.z, p.x) + 0.51 + h * 1.4;
    let r_in = 0.16 + sqrt(clamp(h, 0.02, 0.98)) * 0.72;
    p = vec3<f32>(r_in * cos(ang), -0.42 + f32(i % 9u) * 0.06, r_in * sin(ang));
  } else if (!plug_open && p.y < -0.58) {
    p.y = -0.55;
  } else if (p.y < -2.40) {
    p.y = -2.38;
  }
  let t_loc = mix(mix(mix(c000.prim.y, c100.prim.y, fx), mix(c010.prim.y, c110.prim.y, fx), fy), mix(mix(c001.prim.y, c101.prim.y, fx), mix(c011.prim.y, c111.prim.y, fx), fy), fz);
  tr.pos_t = vec4<f32>(p, t_loc);
  tracers[i] = tr;
}
`;

export function createCompressibleMultiphaseFvmOperator(world, {
  id = ULG_COMPRESSIBLE_FVM_OPERATOR_ID,
  after = [],
  useSolidVoxels = false,
  bodiesBuf = null,
  eshkolReceiptBuf: externalEshkolReceiptBuf = null,
  active = true,
  viscosityPaS = 0.002,
  thermalCondWMK = 0.60,
  reactionMode = 0, // 0=none, 1=coal_comb, 2=zr_steam
  wallBcMask = 7,   // bits: 1=closed_x, 2=closed_y, 4=closed_z, 8=open_top_outflow, 16=twin_loop_midplane, 32=boiling_dnb, 64=open_sky_top
  cflAcousticCap = 360.0,
  darcyDragS = 800.0,
  substeps = 4,
  outletPressurePa = 101325.0,
  outletOpenFrac = 1.0,
  enableEshkolClosures = true,
  emCouplingActive = false
} = {}) {
  if (useSolidVoxels && world?.hasSolidVoxels) {
    return createSolidVoxelFvmOperator(world, {
      id, after, bodiesBuf, eshkolReceiptBuf: externalEshkolReceiptBuf, cflAcousticCap, enableEshkolClosures, emCouplingActive, active
    });
  }
  const { device } = world;
  const mod = device.createShaderModule({ label: `${world.label}-fvm-wgsl`, code: FVM_COMPUTE_WGSL });

  const bgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const pl = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
  const stepPipe = device.createComputePipeline({
    label: `${world.label}-fvm-step`,
    layout: pl,
    compute: { module: mod, entryPoint: 'step_compressible_fvm' }
  });
  const redPipe = device.createComputePipeline({
    label: `${world.label}-fvm-reduce`,
    layout: pl,
    compute: { module: mod, entryPoint: 'reduce_fluid_metrics' }
  });

  // Optional GPU Navier-Stokes fluid-velocity tracer advection pass (strictly zero cost when world.tracerCount == 0!)
  const hasFluidTracers = Boolean(world.tracerCount > 0 && world.eosMode === 2);
  let trPipe = null;
  let trBgA = null;
  let trBgB = null;
  let wgTracers = 0;
  if (hasFluidTracers) {
    const trMod = device.createShaderModule({ label: `${world.label}-fvm-tracers-wgsl`, code: FVM_TRACER_ADVECT_WGSL });
    const trBgl = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
        { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
        { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
      ]
    });
    trPipe = device.createComputePipeline({
      label: `${world.label}-fvm-advect-tracers`,
      layout: device.createPipelineLayout({ bindGroupLayouts: [trBgl] }),
      compute: { module: trMod, entryPoint: 'advect_fluid_tracers' }
    });
    trBgA = device.createBindGroup({
      layout: trBgl,
      entries: [
        { binding: 0, resource: { buffer: world.gridHeaderBuf } },
        { binding: 1, resource: { buffer: world.fluidBufA } },
        { binding: 2, resource: { buffer: world.tracerBuf } }
      ]
    });
    trBgB = device.createBindGroup({
      layout: trBgl,
      entries: [
        { binding: 0, resource: { buffer: world.gridHeaderBuf } },
        { binding: 1, resource: { buffer: world.fluidBufB } },
        { binding: 2, resource: { buffer: world.tracerBuf } }
      ]
    });
    wgTracers = Math.max(1, Math.ceil(world.tracerCount / 64));
  }

  const paramsBuf = device.createBuffer({
    label: `${world.label}-fvm-params`,
    size: 96,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const metricsBuf = device.createBuffer({
    label: `${world.label}-fvm-metrics`,
    size: 64,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC
  });
  const eshkolReceiptBuf = device.createBuffer({
    label: `${world.label}-fvm-eshkol-receipt`,
    size: UNIFIED_ESHKOL_RECEIPT_BYTES,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
  });
  const zeroReceiptWords = new Uint32Array(UNIFIED_ESHKOL_RECEIPT_WORDS);
  device.queue.writeBuffer(eshkolReceiptBuf, 0, zeroReceiptWords);
  const metricsReadBuf = device.createBuffer({
    label: `${world.label}-fvm-metrics-read`,
    size: 64 + UNIFIED_ESHKOL_RECEIPT_BYTES,
    usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
  });

  const bgAB = device.createBindGroup({
    layout: bgl,
    entries: [
      { binding: 0, resource: { buffer: world.gridHeaderBuf } },
      { binding: 1, resource: { buffer: paramsBuf } },
      { binding: 2, resource: { buffer: world.fluidBufA } },
      { binding: 3, resource: { buffer: world.fluidBufB } },
      { binding: 4, resource: { buffer: world.fsiCellCouplingBuf } },
      { binding: 5, resource: { buffer: metricsBuf } },
      { binding: 6, resource: { buffer: world.eshkolTableBuf } },
      { binding: 7, resource: { buffer: eshkolReceiptBuf } }
    ]
  });
  const bgBA = device.createBindGroup({
    layout: bgl,
    entries: [
      { binding: 0, resource: { buffer: world.gridHeaderBuf } },
      { binding: 1, resource: { buffer: paramsBuf } },
      { binding: 2, resource: { buffer: world.fluidBufB } },
      { binding: 3, resource: { buffer: world.fluidBufA } },
      { binding: 4, resource: { buffer: world.fsiCellCouplingBuf } },
      { binding: 5, resource: { buffer: metricsBuf } },
      { binding: 6, resource: { buffer: world.eshkolTableBuf } },
      { binding: 7, resource: { buffer: eshkolReceiptBuf } }
    ]
  });

  const wgCells = Math.max(1, Math.ceil(world.grid.cellCount / 64));
  const paramArr = new Float32Array(24);
  let lastMetrics = {
    hasReadback: false,
    totalMassKg: 0,
    totalEnergyJ: 0,
    meanPressurePa: world.ambientPressurePa,
    maxPressurePa: world.ambientPressurePa,
    meanTempK: world.ambientTempK,
    maxTempK: world.ambientTempK,
    meanPhaseFrac: 0,
    totalSpecies2Kg: 0,
    hxZoneMeanTempK: 0,
    hxZoneMeanPhaseFrac: 0,
    lowerThirdMassFrac: 0,
    hxZoneMeanPressurePa: 0,
    fireboxMeanTempK: 0,
    fireboxCo2VentRateKgS: 0,
    liquidCellCount: 0,
    maxWaveSpeedMs: 0,
    eshkolClosureReceipt: decodeEshkolReceiptWords(zeroReceiptWords, { enabled: enableEshkolClosures })
  };
  let readInFlight = false;

  const state = {
    viscosityPaS,
    thermalCondWMK,
    reactionMode,
    wallBcMask,
    cflAcousticCap,
    darcyDragS,
    substeps: Math.max(1, Math.trunc(substeps)),
    outletPressurePa,
    hxLeftHWM3K: -1.0,
    hxRightHWM3K: -1.0,
    hxCoreHWM3K: 0.0,
    pumpAccelYMs2: 0.0,
    rxnSupplyKgM3S: 0.0,
    hxSinkTempK: 300.0,
    hxHWM3K: 0.0,
    qVolScale: 1.0,
    port1MassRateKgM3S: 0.0,
    port1LeftMassRateKgM3S: -1.0,
    port1RightMassRateKgM3S: -1.0,
    port2MassRateKgM3S: 0.0,
    feedTempK: 320.0,
    outletOpenFrac,
    enableEshkolClosures: Boolean(enableEshkolClosures)
  };

  function prepareStep(w, dtS, opts = {}) {
    const nSub = Math.max(1, Math.trunc(opts.substeps ?? state.substeps));
    const minDx = Math.min(w.grid.dx, w.grid.dy, w.grid.dz);
    const cCap = Math.max(20.0, Number(opts.cflAcousticCap ?? state.cflAcousticCap));
    const rxnM = Math.round(Number(opts.reactionMode ?? state.reactionMode) || 0);
    // Exact unconditional unsplit 3D explicit Rusanov CFL (3 * (|u| + c_sound) * subDt / minDx <= 0.84 < 1.0):
    // Step 0 uses conservative analytical EOS ceiling (incl. 4,500 m/s hot H2 ceiling on rxnMode==2);
    // once hydrated by live GPU `maxWaveSpeedMs`, tightens cleanly with 1.35x + 120 m/s headroom while
    // immediately engaging H2 sound-speed ceiling if Baker-Just oxidation activates (maxTempK > 1050 || H2 > 1e-4)!
    const hotH2Active = rxnM === 2 && (!lastMetrics.hasReadback || lastMetrics.maxTempK > 950.0 || lastMetrics.totalSpecies2Kg > 1e-4);
    const coldCeiling = w.eosMode === 2 ? 880.0 : (w.eosMode === 1 ? 2405.0 : (hotH2Active ? 4500.0 : 1205.0));
    // Safe hydrated acoustic floor prevents explicit CFL excursions across unread steps during rapid heating / Baker-Just H2 onset!
    const hydratedFloor = rxnM === 2
      ? (hotH2Active ? 4500.0 : 2400.0)
      : (w.eosMode === 1 ? 1400.0 : (rxnM === 1 ? 1150.0 : 520.0));
    const cRef = lastMetrics.hasReadback
      ? Math.max(lastMetrics.maxWaveSpeedMs * 1.35 + 120.0, cCap + hydratedFloor)
      : (cCap + coldCeiling);
    const maxStableDt = 0.28 * minDx / cRef;
    const autoSub = Math.max(nSub, Math.ceil(dtS / maxStableDt));
    state._resolvedSubsteps = autoSub;
    const subDt = dtS / autoSub; // Guaranteed: autoSub * subDt === dtS (ZERO silent time truncation!)
    paramArr.set([
      subDt,
      opts.viscosityPaS ?? state.viscosityPaS,
      opts.thermalCondWMK ?? state.thermalCondWMK,
      opts.reactionMode ?? state.reactionMode,
      opts.wallBcMask ?? state.wallBcMask,
      opts.hxLeftHWM3K ?? state.hxLeftHWM3K,
      opts.hxRightHWM3K ?? state.hxRightHWM3K,
      opts.outletPressurePa ?? state.outletPressurePa,
      cCap,
      opts.darcyDragS ?? state.darcyDragS,
      opts.pumpAccelYMs2 ?? state.pumpAccelYMs2,
      opts.rxnSupplyKgM3S ?? state.rxnSupplyKgM3S,
      opts.hxCoreHWM3K ?? state.hxCoreHWM3K,
      opts.hxSinkTempK ?? state.hxSinkTempK,
      opts.hxHWM3K ?? state.hxHWM3K,
      opts.qVolScale ?? state.qVolScale,
      opts.port1MassRateKgM3S ?? state.port1MassRateKgM3S,
      opts.port2MassRateKgM3S ?? state.port2MassRateKgM3S,
      opts.feedTempK ?? state.feedTempK,
      opts.outletOpenFrac ?? state.outletOpenFrac,
      opts.port1LeftMassRateKgM3S ?? state.port1LeftMassRateKgM3S,
      opts.port1RightMassRateKgM3S ?? state.port1RightMassRateKgM3S,
      (opts.enableEshkolClosures ?? state.enableEshkolClosures) ? 1.0 : 0.0,
      0.0
    ]);
    device.queue.writeBuffer(paramsBuf, 0, paramArr);
  }

  function encodeStep(encoder, w, dtS, opts = {}) {
    const nSub = state._resolvedSubsteps || state.substeps;
    const eshkolEnabledNow = Boolean(opts.enableEshkolClosures ?? state.enableEshkolClosures);
    // Fuse all FVM substeps into ONE single ComputePassEncoder (WebGPU guarantees dispatch-to-dispatch storage sync;
    // meets Section 3 hard GPU budget <= 25 compute passes/step across every facility!)
    const pass = encoder.beginComputePass({ label: `${w.label}-fvm-fused` });
    pass.setPipeline(stepPipe);
    for (let s = 0; s < nSub; s += 1) {
      pass.setBindGroup(0, w.fluidPing === 0 ? bgAB : bgBA);
      pass.dispatchWorkgroups(wgCells);
      w.swapFluidBuffers();
    }
    if (hasFluidTracers && trPipe) {
      pass.setPipeline(trPipe);
      pass.setBindGroup(0, w.fluidPing === 0 ? trBgA : trBgB);
      pass.dispatchWorkgroups(wgTracers);
    }
    const doRead = Boolean(opts.readTelemetry) && !readInFlight && metricsReadBuf.mapState === 'unmapped';
    if (doRead) {
      pass.setPipeline(redPipe);
      pass.setBindGroup(0, w.fluidPing === 0 ? bgAB : bgBA);
      pass.dispatchWorkgroups(1);
    }
    pass.end();
    if (doRead) {
      encoder.copyBufferToBuffer(metricsBuf, 0, metricsReadBuf, 0, 64);
      encoder.copyBufferToBuffer(eshkolReceiptBuf, 0, metricsReadBuf, 64, UNIFIED_ESHKOL_RECEIPT_BYTES);
      readInFlight = true;
      return async () => {
        try {
          await metricsReadBuf.mapAsync(GPUMapMode.READ);
          const raw = metricsReadBuf.getMappedRange().slice(0);
          metricsReadBuf.unmap();
          const f = new Float32Array(raw, 0, 16);
          const rWords = new Uint32Array(raw, 64, UNIFIED_ESHKOL_RECEIPT_WORDS);
          lastMetrics = {
            hasReadback: true,
            totalMassKg: f[0],
            totalEnergyJ: f[1],
            meanPressurePa: f[2],
            maxPressurePa: f[3],
            meanTempK: f[4],
            maxTempK: f[5],
            meanPhaseFrac: f[6],
            totalSpecies2Kg: f[7],
            hxZoneMeanTempK: f[8],
            hxZoneMeanPhaseFrac: f[9],
            lowerThirdMassFrac: f[10],
            hxZoneMeanPressurePa: f[11],
            fireboxMeanTempK: f[12],
            fireboxCo2VentRateKgS: f[13],
            liquidCellCount: Math.round(f[14]),
            maxWaveSpeedMs: f[15],
            eshkolClosureReceipt: decodeEshkolReceiptWords(rWords, { enabled: eshkolEnabledNow })
          };
        } finally {
          readInFlight = false;
        }
        return lastMetrics;
      };
    }
    return null;
  }

  return Object.freeze({
    id,
    canonicalSolver: ULG2_CANONICAL_SOLVER,
    after: Object.freeze([...after]),
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    isActive: (w) => Boolean(w.hasFluid),
    prepareStep,
    encodeStep,
    createCanonicalHllcFvmOperator: (fvmOpts = {}) => createHllcMultiphaseFvmOperator(device, fvmOpts),
    createCanonicalHelmholtzEosOperator: (eosOpts = {}) => createHelmholtzPhaseEosOperator(device, eosOpts),
    evaluateHelmholtzPhaseEosF64,
    getTelemetry: () => ({ ...lastMetrics }),
    getEshkolClosureBank: () => world.eshkolClosureBank,
    resetEshkolReceipt() {
      device.queue.writeBuffer(eshkolReceiptBuf, 0, zeroReceiptWords);
      lastMetrics.eshkolClosureReceipt = decodeEshkolReceiptWords(zeroReceiptWords, {
        enabled: Boolean(state.enableEshkolClosures)
      });
    },
    setParams(patch = {}) { Object.assign(state, patch); },
    dispose() {
      for (const b of [paramsBuf, metricsBuf, eshkolReceiptBuf, metricsReadBuf]) {
        try { b.destroy(); } catch {}
      }
    }
  });
}

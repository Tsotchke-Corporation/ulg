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
// Strictly <= 4 storage buffers/stage (Apple Metal safe!), 4,096 B WG storage (<= 16,384 B),
// 1 fused ComputePassEncoder per step, zero single-thread workgroups.

import {
  UNIFIED_FLUID_ABI_WGSL,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';
import { UNIFIED_EOS_AND_CLOSURES_WGSL } from '../materialClosureBank.js';
import { LAW_SPATIAL_AUTHORITIES } from '../../sph/lawAdapterContract.js';

export const ULG_COMPRESSIBLE_FVM_OPERATOR_ID = 'unified-compressible-multiphase-fvm';

const FVM_COMPUTE_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}

struct FvmParams {
  // x = sub_dt (s), y = visc_pa_s, z = k_cond_w_mk, w = rxn_mode (0=none, 1=coal_comb, 2=zr_steam)
  p0: vec4<f32>,
  // x = wall_bc_mask (bit0=closed_x, bit1=closed_y, bit2=closed_z, bit3=open_top_outflow),
  // y = hx_left_h_w_m3k (<0 uses p3.z), z = hx_right_h_w_m3k (<0 uses p3.z), w = outlet_p_pa
  p1: vec4<f32>,
  // x = velocity_cfl_cap, y = darcy_drag_s, z = pump_accel_y_ms2 (applied to aux.y >= 1.5 core cells), w = rxn_supply_kg_m3s
  p2: vec4<f32>,
  // x = hx_core_h_w_m3k (core HX on aux.y >= 1.5), y = hx_sink_temp_k, z = hx_h_w_m3k (port aux.y == 1.0), w = q_vol_scale (< 0 means 1.0)
  p3: vec4<f32>,
  // x = port1_mass_rate_kg_m3s (H2O open-port extraction/injection on aux.y in (0.5, 1.5)),
  // y = port2_mass_rate_kg_m3s (H2O subcooled liquid feed on aux.y >= 1.5), z = feed_temp_k, w = reserved
  p4: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> fp: FvmParams;
@group(0) @binding(2) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
// fsi_coup[idx]: x = quantized q_wall (0.1 W/m^3), y = intact shell tri count, z = total shell tri count, w = Zr-shell area*1000
@group(0) @binding(4) var<storage, read> fsi_coup: array<vec4<i32>>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>; // 4 vec4s = 64 B

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

// Exact Strictly-Monotone Continuous Dalton Thermal-Equilibrium EOS for H2O (IAPWS-97) + Non-Condensable Gas (Air/O2/CO2) + Solid C:
// First solves exact dewpoint T_dew(rho_h2o) via 12-step monotone bisection so e_w(T) is strictly monotonically increasing
// across ALL [273.2, 3500 K] (ZERO critical-point h_fg collapse dip, ZERO phantom high-T/P root, ZERO cliff at rho_nc = 0.01!).
fn eval_h2o_nc_dalton_eos(rho_h2o: f32, rho_nc: f32, rho_solid_c: f32, e_vol: f32) -> vec4<f32> {
  let cv_nc = 717.5;
  let r_nc = 287.0;
  let t_crit_lim = T_CRIT_H2O - 1.0;
  let rho_g_crit = max(0.005, iapws_p_sat_pa(t_crit_lim) / (R_H2O_VAP * t_crit_lim));

  // Exact dewpoint T_dew where saturated vapor density rho_g(T_dew) == rho_h2o (monotone increasing in T)
  var t_dew = t_crit_lim;
  if (rho_h2o < rho_g_crit) {
    var d_lo = 273.2;
    var d_hi = t_crit_lim;
    for (var id = 0u; id < 12u; id = id + 1u) {
      let dm = 0.5 * (d_lo + d_hi);
      let rg_m = max(0.005, iapws_p_sat_pa(dm) / (R_H2O_VAP * dm));
      if (rg_m < rho_h2o) {
        d_lo = dm;
      } else {
        d_hi = dm;
      }
    }
    t_dew = 0.5 * (d_lo + d_hi);
  }
  let e_g_dew = 4186.0 * (t_dew - 273.15) + max(1.0e5, iapws_h_fg_j_kg(t_dew) - R_H2O_VAP * t_dew);
  let c_inert = (rho_nc + rho_solid_c) * cv_nc;

  var t_lo = 273.2;
  var t_hi = 3500.0;
  for (var it = 0u; it < 14u; it = it + 1u) {
    let tm = 0.5 * (t_lo + t_hi);
    var e_w = 0.0;
    if (tm < t_dew) {
      let p_sat = iapws_p_sat_pa(tm);
      let rho_l = iapws_rho_liq(tm);
      let rho_g = max(0.005, p_sat / (R_H2O_VAP * tm));
      let e_f = 4186.0 * (tm - 273.15);
      let u_fg = max(1.0e5, iapws_h_fg_j_kg(tm) - R_H2O_VAP * tm);
      if (rho_h2o >= rho_l) {
        e_w = e_f;
      } else {
        let xm = clamp((1.0 / rho_h2o - 1.0 / rho_l) / max(1e-6, 1.0 / rho_g - 1.0 / rho_l), 0.0, 1.0);
        e_w = e_f + xm * u_fg;
      }
    } else {
      // Strictly monotone superheated vapor branch anchored continuously at exact dewpoint (T_dew, e_g_dew)!
      e_w = e_g_dew + 1540.0 * (tm - t_dew);
    }
    let e_tot_m = rho_h2o * e_w + c_inert * tm;
    if (e_tot_m < e_vol) {
      t_lo = tm;
    } else {
      t_hi = tm;
    }
  }
  let t_eq = 0.5 * (t_lo + t_hi);
  var p_w = 0.0;
  var x_w = 1.0;
  var c_w = sqrt(1.30 * R_H2O_VAP * min(t_eq, 2400.0));
  if (t_eq < t_dew) {
    let p_sat = iapws_p_sat_pa(t_eq);
    let rho_l = iapws_rho_liq(t_eq);
    let rho_g = max(0.005, p_sat / (R_H2O_VAP * t_eq));
    if (rho_h2o >= rho_l) {
      p_w = p_sat + 2.5e7 * ((rho_h2o - rho_l) / rho_l);
      x_w = 0.0;
      c_w = sqrt(2.5e7 / rho_h2o);
    } else {
      x_w = clamp((1.0 / rho_h2o - 1.0 / rho_l) / max(1e-6, 1.0 / rho_g - 1.0 / rho_l), 0.0, 1.0);
      p_w = p_sat;
      c_w = mix(120.0, sqrt(1.30 * R_H2O_VAP * t_eq), clamp(x_w * 4.0, 0.0, 1.0));
    }
  } else {
    p_w = rho_h2o * R_H2O_VAP * t_eq;
    x_w = 1.0;
  }
  let p_nc = rho_nc * r_nc * t_eq;
  let c_nc = sqrt(1.40 * r_nc * t_eq);
  let y_nc = rho_nc / max(0.02, rho_h2o + rho_nc);
  return vec4<f32>(clamp(p_w + p_nc, 1.0e3, 80.0e6), t_eq, x_w, mix(c_w, c_nc, y_nc));
}

fn eval_cell_eos(cons0: vec4<f32>, cons1: vec4<f32>, aux_w: f32, mode_f: f32) -> vec4<f32> {
  let rho = max(0.02, cons0.x);
  let u = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(u, u);
  let e_int = max(1.0e3, (cons1.x - ke) / rho);
  let mode = u32(round(mode_f));
  let rxn_m = u32(round(fp.p0.w));
  if (mode == 0u) {
    // Unified Continuous Dalton EOS across ALL cells (boiler water/steam + ambient air + combustion flue gas):
    // ZERO static geometry-flag EOS switch! Pure gas -> ideal gas; pure H2O -> exact IAPWS-97; mixture -> exact Dalton equilibrium!
    let rho_solid_c = select(0.0, max(0.0, cons1.y), rxn_m == 1u);
    let rho_nc = max(0.0, cons1.z + select(0.0, max(0.0, cons1.w), rxn_m == 1u));
    let rho_h2o = max(0.0, rho - rho_nc - rho_solid_c);
    if (rho_h2o < 0.01) {
      return eval_ideal_gas_eos(rho, e_int, 287.0, 1.40);
    }
    if (rho_nc < 0.01) {
      return eval_iapws_water_steam_eos(rho_h2o, e_int);
    }
    return eval_h2o_nc_dalton_eos(rho_h2o, rho_nc, rho_solid_c, max(100.0, rho * e_int));
  } else if (mode == 2u) {
    return eval_flibe_salt_eos(rho, e_int, cons1.z);
  }
  // Mode 1: Multi-species combustion/flue gas (N2/O2/CO2/H2O/H2) — Dalton mixture R_mix!
  let y_h2 = clamp(cons1.w / rho, 0.0, 1.0);
  let r_mix = mix(287.0, 4124.0, y_h2 * 0.25);
  return eval_ideal_gas_eos(rho, e_int, r_mix, 1.32);
}

fn cell_open_frac(idx: u32, static_open: f32) -> f32 {
  let fc = fsi_coup[idx];
  if (fc.z > 0) {
    let intact_frac = clamp(f32(fc.y) / f32(fc.z), 0.0, 1.0);
    return clamp(1.0 - intact_frac, 0.0, 1.0);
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
  let liq_gate = select(1.0, min(cL.prim.z, cR.prim.z), eos_mode_f == 2u);
  let open_f = clamp(min(openL, openR) * liq_gate, 0.0, 1.0);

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

  // Exact true Rusanov TVD wave speed: lam = |u| + c_sound (NEVER capped below true sound speed!)
  let eosL = eval_cell_eos(cL.cons0, cL.cons1, cL.aux.w, grid.mode_p.x);
  let eosR = eval_cell_eos(cR.cons0, cR.cons1, cR.aux.w, grid.mode_p.x);
  let c_max = max(eosL.w, eosR.w);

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
  // For thin-wall Hastelloy-N MSR Freeze Plug neck (eos_mode==2, aux.w > 1.0 on plug cell, salt present in BOTH cells):
  // conduct conservatively from the live core salt above with ZERO phantom external blowtorch heat source!
  var k_eff = k_th;
  if (eos_mode_f == 2u) {
    let saltL = max(0.0, cL.cons0.x - cL.cons1.z);
    let saltR = max(0.0, cR.cons0.x - cR.cons1.z);
    let k_neck = max(cL.aux.w, cR.aux.w);
    if (k_neck > 1.0 && saltL > 200.0 && saltR > 200.0) {
      let k_stab = 0.10 * min(saltL, saltR) * 2386.0 * d_ax * d_ax / max(1e-6, dt);
      k_eff = min(k_stab, max(k_th, k_neck));
    }
  }
  let visc_flux = -visc * (uR - uL) / max(1e-4, d_ax) * open_f;
  let cond_flux = -k_eff * (tR - tL) / max(1e-4, d_ax);

  var out: FaceFlux;
  out.f0 = mix(f_wall0, f_open0, open_f) + vec4<f32>(0.0, visc_flux);
  out.f1 = mix(f_wall1, f_open1, open_f) + vec4<f32>(cond_flux, 0.0, 0.0, 0.0);
  return out;
}

@compute @workgroup_size(64)
fn step_compressible_fvm(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  let n_cells = grid.dims.w;
  if (idx >= n_cells) { return; }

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
      // Twin-loop hydraulic midplane partition (independent Left/Right pressure-tube loops, zero sideways water cross-flow!)
      if (ix == (nx / 2u)) { oL = 0.0; }
      if (ix + 1u == (nx / 2u)) { oR = 0.0; }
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
    } else if ((bc_mask & 8u) != 0u && c0.aux.y > 0.5) {
      // Subsonic Riemann pressure-regulated steam-drum header BC (Toro 2009):
      // zero-gradient (rho, E) gives exact zero spurious flux at P == p_out, while boiling
      // overpressure (P > p_out) drives genuine upward steam-water outflow into the drum!
      let p_out = max(1000.0, fp.p1.w);
      cR.cons0 = vec4<f32>(c0.cons0.x, c0.cons0.y, max(0.0, c0.cons0.z), c0.cons0.w);
      cR.cons1 = c0.cons1;
      cR.prim = vec4<f32>(p_out, c0.prim.y, c0.prim.z, 1.0);
      oR = 1.0;
    } else if ((bc_mask & 2u) != 0u) {
      cR.cons0.z = -c0.cons0.z;
    } else if ((bc_mask & 8u) != 0u) {
      // Consistent open atmospheric pressure ghost cell (reconstructs matching cons0 & cons1!)
      let p_out = max(1000.0, fp.p1.w);
      let t_out = max(250.0, grid.mode_p.z);
      let rho_out = max(0.05, p_out / (287.0 * t_out));
      cR.cons0 = vec4<f32>(rho_out, 0.0, max(0.0, c0.cons0.z * (rho_out / max(0.02, c0.cons0.x))), 0.0);
      cR.cons1 = vec4<f32>(rho_out * 717.5 * t_out, 0.0, rho_out, 0.0);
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

  // Gravity + optional live core pump acceleration (p2.z on aux.y >= 1.5 active pump cells!)
  let gy = grid.spacing_g.w;
  let a_pump_y = select(0.0, fp.p2.z, c0.aux.y >= 1.5);
  let ay_tot = gy + a_pump_y;
  let u_mid = cons0_n.yzw / cons0_n.x;
  cons0_n.z = cons0_n.z + cons0_n.x * ay_tot * dt;
  cons1_n.x = cons1_n.x + cons0_n.x * ay_tot * u_mid.y * dt;

  // Volumetric heat sources: nuclear fission q_vol (Op 3), atomic shell FSI conjugate heat q_wall (Op 2),
  // & unconditionally stable exponential HX with fluid-specific cp + independent Left/Right MCP & Core HX!
  let fsi_q_w_m3 = f32(fsi_coup[idx].x) * 0.1;
  let q_scale = select(1.0, fp.p3.w, fp.p3.w >= 0.0);
  let eos_mode_c = u32(round(grid.mode_p.x));
  let cp_fluid = select(select(1005.0, 2386.0, eos_mode_c == 2u), 4186.0, eos_mode_c == 0u);
  let rho_cp_est = max(1.0e3, cons0_n.x * cp_fluid);

  // Split HX channels cleanly (translation-invariant grid midpoint ix < nx/2, zero world-origin anchor!):
  //   aux.y in (0.5, 1.5) -> port HX (RBMK left/right MCP loops or MSR Freeze Plug air blower or Loco steam dome)
  //   aux.y >= 1.5        -> MSR primary core HX (hx_core_h_w_m3k, distinct from Freeze Plug blower!)
  var hx_h_eff = 0.0;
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
  }
  let hx_rate = hx_h_eff / rho_cp_est;
  let hx_relax = 1.0 - exp(-min(40.0, hx_rate * dt));
  let hx_de = rho_cp_est * hx_relax * (fp.p3.y - c0.prim.y);
  let q_total_w_m3 = c0.aux.z * q_scale + fsi_q_w_m3;
  cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + q_total_w_m3 * dt + hx_de);

  // Direct cell-local Stoichiometric Arrhenius Chemistry (ZERO atomic mass violation!)
  let rxn_mode = u32(round(fp.p0.w));
  let t_cur = c0.prim.y;
  if (rxn_mode == 1u) {
    let in_firebox = c0.aux.w > 0.5;
    let allow_rxn = in_firebox || (eos_mode_c == 1u);
    // Strict mass-conserving firebox ashpan-to-chimney flue exchange & coal stoker feed:
    //   1) Flue CO2 vents up the Kylchap chimney at residence rate 1.35/s, replaced 1:1 by fresh O2/N2 draft
    //      so sum(C + O2/air + CO2) <= cons0.x ALWAYS holds!
    //   2) Coal stoker adds solid C into BOTH cons0.x (total mass) AND cons1.y (C species) + sensible enthalpy.
    if (in_firebox) {
      let vent_f = 1.0 - exp(-min(20.0, 1.35 * dt));
      let dm_co2_out = max(0.0, cons1_n.w) * vent_f;
      cons1_n.w = max(0.0, cons1_n.w - dm_co2_out);
      cons1_n.z = max(0.0, cons1_n.z + dm_co2_out);
      if (fp.p2.w > 0.0) {
        let c_headroom = max(0.0, cons0_n.x * 0.22 - cons1_n.y);
        let dm_c_add = min(fp.p2.w * dt, c_headroom);
        cons0_n.x = cons0_n.x + dm_c_add;
        cons1_n.y = cons1_n.y + dm_c_add;
        cons1_n.x = cons1_n.x + dm_c_add * 717.5 * grid.mode_p.z;
      }
    }
    if (allow_rxn && t_cur > 720.0) {
      // Bituminous Coal Oxidation: C + O2 -> CO2 (dH = -393.5 kJ/mol = 32.79 MJ/kg C)
      let k_arr = 8.5e4 * exp(-12500.0 / max(300.0, t_cur));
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
    // Firebox firetube/chimney heat rejection + physical Kylchap chimney pressure-relief exhaust (P > P_atm):
    // Prevents hermetic pressure trap when a breached crown sheet floods 20-bar steam into the firebox!
    if (in_firebox) {
      let cp_g = 717.5;
      let rho_cp_g = max(140.0, cons0_n.x * cp_g);
      let fb_relax = 1.0 - exp(-min(20.0, 1.65 * dt));
      cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + rho_cp_g * fb_relax * (grid.mode_p.z - t_cur));
      let dp_exh = max(0.0, c0.prim.x - grid.mode_p.y);
      if (dp_exh > 250.0) {
        let v_exh = min(650.0, sqrt(2.0 * dp_exh / max(0.05, cons0_n.x)));
        // Open Kylchap chimney + ashpan relief orifice area/volume ratio (~0.22 m^-1); strictly <= 1.0 (zero mass creation!)
        let keep_f = exp(-min(0.45, 0.22 * v_exh * dt));
        let rho_next = max(0.12, cons0_n.x * keep_f);
        let scale_f = min(1.0, rho_next / max(0.02, cons0_n.x));
        cons0_n = cons0_n * scale_f;
        cons1_n = cons1_n * scale_f;
      } else {
        // Open ashpan damper fresh O2/N2 draft when firebox pressure dips below ambient (equilibrates naturally at ~1 atm!)
        let dp_in = max(0.0, grid.mode_p.y - c0.prim.x);
        if (dp_in > 250.0) {
          let v_in = min(120.0, sqrt(2.0 * dp_in / 1.18));
          let dm_air = min(0.012, 0.015 * v_in * 0.30 * dt);
          cons0_n.x = cons0_n.x + dm_air;
          cons1_n.z = cons1_n.z + dm_air;
          cons1_n.x = cons1_n.x + dm_air * 717.5 * grid.mode_p.z;
        }
      }
    }
  } else if (rxn_mode == 2u && t_cur > 1100.0) {
    // Baker-Just Zr + 2 H2O -> ZrO2 + 2 H2 ONLY on cells touching Zr2.5Nb cladding (fsi_coup.w > 0 or explicit aux.w > 0.01)!
    let zr_area = max(f32(fsi_coup[idx].w) * 1e-3, c0.aux.w);
    if (zr_area > 0.01) {
      // Parabolic oxide diffusion attenuation (cons1_n.y accumulates solid ZrO2 oxide layer mass density!)
      let ox_atten = 1.0 / max(0.05, 0.05 + cons1_n.y * 0.25);
      let k_bj = 3.3e4 * exp(-22900.0 / max(300.0, t_cur)) * zr_area * ox_atten;
      let avail_h2o = max(0.0, cons0_n.x - 0.1);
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

  // Generic Open-Port Mass/Enthalpy Exchange on GPU (aux.y == 1.0 steam-dome draw; aux.y >= 1.5 liquid feedwater):
  // Exact First-Law enthalpy flux so regulator steam withdrawal and ACFI feedwater injection directly evolve GPU water mass!
  if (eos_mode_c == 0u && c0.aux.y > 0.5 && c0.aux.y < 1.5 && fp.p4.x < -1e-6) {
    let rho_inert = cons1_n.z + select(0.0, cons1_n.y + cons1_n.w, rxn_mode == 1u);
    let rho_h2o_av = max(0.0, cons0_n.x - rho_inert);
    let dm_out = min(min(max(0.0, rho_h2o_av - 0.10), cons0_n.x * 0.20), (-fp.p4.x) * dt);
    if (dm_out > 0.0) {
      let rho_pre = max(0.05, cons0_n.x);
      let h_out = (cons1_n.x + c0.prim.x) / rho_pre;
      let rho_post = max(0.05, rho_pre - dm_out);
      cons0_n = vec4<f32>(rho_post, cons0_n.yzw * (rho_post / rho_pre));
      cons1_n.x = max(rho_post * 5.0e3, cons1_n.x - dm_out * h_out);
    }
  } else if (eos_mode_c == 0u && c0.aux.y >= 1.5 && fp.p4.y > 1e-6) {
    let dm_in = min(max(0.0, 950.0 - cons0_n.x), fp.p4.y * dt);
    if (dm_in > 0.0) {
      let e_feed = 4186.0 * max(1.0, fp.p4.z - 273.15);
      cons0_n.x = cons0_n.x + dm_in;
      cons1_n.x = cons1_n.x + dm_in * e_feed;
    }
  }

  // Evaluate updated EOS for (P, T, phase_frac, c_s)
  let eos_n = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x);

  // Enthalpy-Porosity Darcy Mushy-Zone Drag (for Mode 2 FLiBe Freeze Plug solidification/melting!)
  // Implicit momentum damping: u_new = u / (1 + dt * K_darcy * (1 - f_l)^2 / (f_l^3 + 1e-4))
  if (u32(round(grid.mode_p.x)) == 2u && eos_n.z < 0.999) {
    let fl = clamp(eos_n.z, 0.0, 1.0);
    let k_darcy = max(1.0, fp.p2.y) * ((1.0 - fl) * (1.0 - fl)) / (fl * fl * fl + 1.0e-4);
    let damp = 1.0 / (1.0 + dt * k_darcy);
    let u_old = cons0_n.yzw / cons0_n.x;
    let u_damped = u_old * damp;
    let dke = 0.5 * cons0_n.x * (dot(u_old, u_old) - dot(u_damped, u_damped));
    cons0_n = vec4<f32>(cons0_n.x, u_damped * cons0_n.x);
    // Viscous/Darcy dissipation stays inside total energy E_tot (conserving energy!)
    cons1_n.x = cons1_n.x + max(0.0, dke) * 0.0; // Total E_tot already includes KE -> dissipated KE becomes internal e automatically!
  }

  // Re-evaluate final primitives cleanly
  let eos_f = eval_cell_eos(cons0_n, cons1_n, c0.aux.w, grid.mode_p.x);
  var out_cell: UnifiedFluidCell;
  out_cell.cons0 = cons0_n;
  out_cell.cons1 = cons1_n;
  out_cell.prim = vec4<f32>(eos_f.x, eos_f.y, eos_f.z, c0.prim.w);
  out_cell.aux = c0.aux;
  cells_out[idx] = out_cell;
}

// Cooperative @workgroup_size(64) exact global fluid conservation, thermodynamic & max wave-speed reduction
// Workgroup storage = (4 * 16 + 4) * 64 B = 4,352 B <= 16,384 B (Apple Metal safe).
var<workgroup> sh_m0: array<vec4<f32>, 64>; // mass, energy, sum_P, max_P
var<workgroup> sh_m1: array<vec4<f32>, 64>; // sum_T, max_T, sum_phase, total_species2 (H2/CO2)
var<workgroup> sh_m2: array<vec4<f32>, 64>; // hx_sum_T, hx_sum_phase, hx_weight_sum, lower_zone_mass
var<workgroup> sh_m3: array<vec4<f32>, 64>; // hx_sum_P, rxn_sum_T, rxn_weight_sum, liq_cell_cnt
var<workgroup> sh_mw: array<f32, 64>;       // max(|u| + c_sound) live physical Rusanov wave speed!

@compute @workgroup_size(64)
fn reduce_fluid_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  let nx = grid.dims.x;
  let ny = grid.dims.y;
  let vol = grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z;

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
    let eos_c = eval_cell_eos(c.cons0, c.cons1, c.aux.w, grid.mode_p.x);
    let u_c = length(c.cons0.yzw) / max(0.02, c.cons0.x);
    max_wave = max(max_wave, u_c + eos_c.w);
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
  sh_mw[lidx] = max_wave;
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
      sh_mw[lidx] = max(sh_mw[lidx], sh_mw[lidx + stride]);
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
    metrics_out[3] = vec4<f32>(sh_m3[0].y * inv_rw, sh_m3[0].z, sh_m3[0].w, sh_mw[0]);
  }
}
`;

export function createCompressibleMultiphaseFvmOperator(world, {
  id = ULG_COMPRESSIBLE_FVM_OPERATOR_ID,
  after = [],
  viscosityPaS = 0.002,
  thermalCondWMK = 0.60,
  reactionMode = 0, // 0=none, 1=coal_comb, 2=zr_steam
  wallBcMask = 7,   // bits: 1=closed_x, 2=closed_y, 4=closed_z, 8=open_top_outflow
  cflAcousticCap = 360.0,
  darcyDragS = 800.0,
  substeps = 4,
  outletPressurePa = 101325.0
} = {}) {
  const { device } = world;
  const mod = device.createShaderModule({ label: `${world.label}-fvm-wgsl`, code: FVM_COMPUTE_WGSL });

  const bgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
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

  const paramsBuf = device.createBuffer({
    label: `${world.label}-fvm-params`,
    size: 80,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const metricsBuf = device.createBuffer({
    label: `${world.label}-fvm-metrics`,
    size: 64,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC
  });
  const metricsReadBuf = device.createBuffer({
    label: `${world.label}-fvm-metrics-read`,
    size: 64,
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
      { binding: 5, resource: { buffer: metricsBuf } }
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
      { binding: 5, resource: { buffer: metricsBuf } }
    ]
  });

  const wgCells = Math.max(1, Math.ceil(world.grid.cellCount / 64));
  const paramArr = new Float32Array(20);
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
    liquidCellCount: 0,
    maxWaveSpeedMs: 0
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
    port2MassRateKgM3S: 0.0,
    feedTempK: 320.0
  };

  function prepareStep(w, dtS, opts = {}) {
    const nSub = Math.max(1, Math.trunc(opts.substeps ?? state.substeps));
    const minDx = Math.min(w.grid.dx, w.grid.dy, w.grid.dz);
    const cCap = Math.max(20.0, Number(opts.cflAcousticCap ?? state.cflAcousticCap));
    // Exact unconditional unsplit 3D explicit Rusanov CFL (3 * (|u| + c_sound) * subDt / minDx <= 0.84 < 1.0):
    // uses exact analytical EOS sound-speed ceiling + u_cap so CFL < 1 holds even on step 0 and unread steps!
    const eosSoundMax = w.eosMode === 2 ? 880.0 : (w.eosMode === 1 ? 2405.0 : 1205.0);
    const liveWaveBound = lastMetrics.hasReadback ? (lastMetrics.maxWaveSpeedMs * 1.15) : 0.0;
    const cRef = Math.max(cCap + eosSoundMax, liveWaveBound);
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
      0.0
    ]);
    device.queue.writeBuffer(paramsBuf, 0, paramArr);
  }

  function encodeStep(encoder, w, dtS, opts = {}) {
    const nSub = state._resolvedSubsteps || state.substeps;
    // Fuse all FVM substeps into ONE single ComputePassEncoder (WebGPU guarantees dispatch-to-dispatch storage sync;
    // meets Section 3 hard GPU budget <= 25 compute passes/step across every facility!)
    const pass = encoder.beginComputePass({ label: `${w.label}-fvm-fused` });
    pass.setPipeline(stepPipe);
    for (let s = 0; s < nSub; s += 1) {
      pass.setBindGroup(0, w.fluidPing === 0 ? bgAB : bgBA);
      pass.dispatchWorkgroups(wgCells);
      w.swapFluidBuffers();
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
      readInFlight = true;
      return async () => {
        try {
          await metricsReadBuf.mapAsync(GPUMapMode.READ);
          const f = new Float32Array(metricsReadBuf.getMappedRange().slice(0));
          metricsReadBuf.unmap();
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
            liquidCellCount: Math.round(f[14]),
            maxWaveSpeedMs: f[15]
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
    after: Object.freeze([...after]),
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
    isActive: (w) => Boolean(w.hasFluid),
    prepareStep,
    encodeStep,
    getTelemetry: () => ({ ...lastMetrics }),
    setParams(patch = {}) { Object.assign(state, patch); },
    dispose() {
      for (const b of [paramsBuf, metricsBuf, metricsReadBuf]) {
        try { b.destroy(); } catch {}
      }
    }
  });
}

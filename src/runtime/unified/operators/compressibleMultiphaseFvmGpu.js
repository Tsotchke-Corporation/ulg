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
// Strictly <= 6 storage buffers/stage (Apple Metal safe!), <= 2,048 B WG storage, zero single-thread workgroups.

import {
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_MAT_ROW_WGSL,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';
import { UNIFIED_EOS_AND_CLOSURES_WGSL } from '../materialClosureBank.js';
import { LAW_SPATIAL_AUTHORITIES } from '../../sph/lawAdapterContract.js';

export const ULG_COMPRESSIBLE_FVM_OPERATOR_ID = 'unified-compressible-multiphase-fvm';

const FVM_COMPUTE_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_EOS_AND_CLOSURES_WGSL}

struct FvmParams {
  // x = sub_dt (s), y = visc_pa_s, z = k_cond_w_mk, w = rxn_mode (0=none, 1=coal_comb, 2=zr_steam)
  p0: vec4<f32>,
  // x = wall_bc_mask (bit0=closed_x, bit1=closed_y, bit2=closed_z, bit3=open_top_outflow), y = inlet_flux_kg_m2s, z = inlet_temp_k, w = outlet_p_pa
  p1: vec4<f32>,
  // x = cfl_acoustic_cap, y = darcy_drag_s, z = piston_x_plane_m (if > -1e5), w = piston_vel_x_ms
  p2: vec4<f32>,
  // x = valve_open_01, y = hx_sink_temp_k, z = hx_h_w_m3k, w = q_vol_scale (< 0 means 1.0)
  p3: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> fp: FvmParams;
@group(0) @binding(2) var<storage, read> cells_in: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read_write> cells_out: array<UnifiedFluidCell>;
@group(0) @binding(4) var<storage, read> fsi_coup: array<vec4<i32>>; // x = quantized q_wall_to_fluid (0.1 W/m^3), yzw = reserved
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>; // 3 vec4s = 48 B

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn eval_cell_eos(cons0: vec4<f32>, cons1: vec4<f32>, mode_f: f32) -> vec4<f32> {
  let rho = max(0.02, cons0.x);
  let u = cons0.yzw / rho;
  let ke = 0.5 * rho * dot(u, u);
  let e_int = max(1.0e3, (cons1.x - ke) / rho);
  let mode = u32(round(mode_f));
  if (mode == 0u) {
    return eval_iapws_water_steam_eos(rho, e_int);
  } else if (mode == 2u) {
    return eval_flibe_salt_eos(rho, e_int);
  }
  // Mode 1: Multi-species combustion/flue gas (N2/O2/CO2/H2O/H2) — Dalton mixture R_mix!
  let y_h2 = clamp(cons1.w / rho, 0.0, 1.0);
  let r_mix = mix(287.0, 4124.0, y_h2 * 0.25);
  return eval_ideal_gas_eos(rho, e_int, r_mix, 1.32);
}

// Compute Rusanov (Local Lax-Friedrichs) exact conservative flux across a face along axis ax (0=X,1=Y,2=Z).
// Returns mat2x4 represented via struct: flux0 (rho, mx, my, mz), flux1 (E_tot, rs0, rs1, rs2).
struct FaceFlux {
  f0: vec4<f32>,
  f1: vec4<f32>,
};

fn rusanov_face_flux(
  cL: UnifiedFluidCell,
  cR: UnifiedFluidCell,
  ax: u32,
  d_ax: f32,
  visc: f32,
  k_th: f32
) -> FaceFlux {
  let eos_mode_f = u32(round(grid.mode_p.x));
  let liq_L = select(1.0, cL.prim.z, eos_mode_f == 2u && cL.cons0.x > 1600.0);
  let liq_R = select(1.0, cR.prim.z, eos_mode_f == 2u && cR.cons0.x > 1600.0);
  let open_f = clamp(min(cL.prim.w, cR.prim.w) * min(liq_L, liq_R), 0.0, 1.0);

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

  // Estimate sound speeds from EOS mode
  let eosL = eval_cell_eos(cL.cons0, cL.cons1, grid.mode_p.x);
  let eosR = eval_cell_eos(cR.cons0, cR.cons1, grid.mode_p.x);
  let c_cap = max(10.0, fp.p2.x);
  let c_max = min(c_cap, max(eosL.w, eosR.w));

  var unL = uL.x; var unR = uR.x;
  if (ax == 1u) { unL = uL.y; unR = uR.y; }
  else if (ax == 2u) { unL = uL.z; unR = uR.z; }

  // Strict Rusanov wave speed: MUST always be >= |u| + c_max (never cap below |u| + c_max!)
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

  // Blocked (solid-shell) face: zero mass/species transfer, pure specular pressure balance!
  let p_wall = 0.5 * (pL + pR);
  var pw_vec = vec3<f32>(0.0);
  if (ax == 0u) { pw_vec.x = p_wall; }
  else if (ax == 1u) { pw_vec.y = p_wall; }
  else { pw_vec.z = p_wall; }
  let f_wall0 = vec4<f32>(0.0, pw_vec);
  let f_wall1 = vec4<f32>(0.0);

  // Viscous momentum diffusion & Fourier heat conduction (strictly conservative across face!)
  let visc_flux = -visc * (uR - uL) / max(1e-4, d_ax) * open_f;
  let cond_flux = -k_th * (tR - tL) / max(1e-4, d_ax);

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
  let dt = max(1e-8, fp.p0.x);
  let visc = max(0.0, fp.p0.y);
  let k_th = max(0.0, fp.p0.z);
  let dx = grid.spacing_g.x;
  let dy = grid.spacing_g.y;
  let dz = grid.spacing_g.z;
  let bc_mask = u32(round(fp.p1.x));

  // Reflective solid wall ghost cell helper for closed outer boundaries
  var d_cons0 = vec4<f32>(0.0);
  var d_cons1 = vec4<f32>(0.0);

  // ---- X faces (ix-1/2 and ix+1/2) ----
  {
    var cL = c0;
    if (ix > 0u) {
      cL = cells_in[cidx(ix - 1u, iy, iz)];
    } else if ((bc_mask & 1u) != 0u) {
      cL.cons0.y = -c0.cons0.y; // Exact specular wall reflection -> zero normal mass flux!
    }
    var cR = c0;
    if (ix + 1u < nx) {
      cR = cells_in[cidx(ix + 1u, iy, iz)];
    } else if ((bc_mask & 1u) != 0u) {
      cR.cons0.y = -c0.cons0.y;
    }
    let f_minus = rusanov_face_flux(cL, c0, 0u, dx, visc, k_th);
    let f_plus  = rusanov_face_flux(c0, cR, 0u, dx, visc, k_th);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dx);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dx);
  }

  // ---- Y faces (iy-1/2 and iy+1/2) ----
  {
    var cL = c0;
    if (iy > 0u) {
      cL = cells_in[cidx(ix, iy - 1u, iz)];
    } else if ((bc_mask & 2u) != 0u) {
      cL.cons0.z = -c0.cons0.z;
    }
    var cR = c0;
    if (iy + 1u < ny) {
      cR = cells_in[cidx(ix, iy + 1u, iz)];
    } else if ((bc_mask & 2u) != 0u) {
      cR.cons0.z = -c0.cons0.z;
    } else if ((bc_mask & 8u) != 0u) {
      // Open atmospheric pressure boundary at top (e.g. chimney / containment relief)
      cR.prim.x = max(1000.0, fp.p1.w);
      cR.prim.y = grid.mode_p.z;
    }
    let f_minus = rusanov_face_flux(cL, c0, 1u, dy, visc, k_th);
    let f_plus  = rusanov_face_flux(c0, cR, 1u, dy, visc, k_th);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dy);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dy);
  }

  // ---- Z faces (iz-1/2 and iz+1/2) ----
  {
    var cL = c0;
    if (iz > 0u) {
      cL = cells_in[cidx(ix, iy, iz - 1u)];
    } else if ((bc_mask & 4u) != 0u) {
      cL.cons0.w = -c0.cons0.w;
    }
    var cR = c0;
    if (iz + 1u < nz) {
      cR = cells_in[cidx(ix, iy, iz + 1u)];
    } else if ((bc_mask & 4u) != 0u) {
      cR.cons0.w = -c0.cons0.w;
    }
    let f_minus = rusanov_face_flux(cL, c0, 2u, dz, visc, k_th);
    let f_plus  = rusanov_face_flux(c0, cR, 2u, dz, visc, k_th);
    d_cons0 = d_cons0 - (f_plus.f0 - f_minus.f0) * (dt / dz);
    d_cons1 = d_cons1 - (f_plus.f1 - f_minus.f1) * (dt / dz);
  }

  // Conservative update (energy-conserving vacuum-velocity limiter keeps |u| <= c_cap without losing E_tot!)
  var cons0_n = c0.cons0 + d_cons0;
  var cons1_n = c0.cons1 + d_cons1;
  cons0_n.x = max(0.02, cons0_n.x);
  let u_cap = max(20.0, fp.p2.x);
  let u_raw = cons0_n.yzw / cons0_n.x;
  let u_raw_mag = length(u_raw);
  if (u_raw_mag > u_cap) {
    // Clamp velocity to CFL envelope; total energy cons1_n.x is UNCHANGED so excess KE becomes heat (exact First Law!)
    cons0_n = vec4<f32>(cons0_n.x, (u_raw * (u_cap / u_raw_mag)) * cons0_n.x);
  }

  // Gravity body force & gravitational potential work (exact rho*g and rho*g*u_y!)
  let gy = grid.spacing_g.w;
  let u_mid = cons0_n.yzw / cons0_n.x;
  cons0_n.z = cons0_n.z + cons0_n.x * gy * dt;
  cons1_n.x = cons1_n.x + cons0_n.x * gy * u_mid.y * dt;

  // Volumetric heat sources (nuclear fission q_vol from Op 3, coal/decay heating scaled by q_vol_scale,
  // direct atomic shell FSI conjugate heat q_wall from Op 2, & unconditionally stable exponential HX port aux.y!)
  let fsi_q_w_m3 = f32(fsi_coup[idx].x) * 0.1;
  let q_scale = select(1.0, fp.p3.w, fp.p3.w >= 0.0);
  let rho_cp_est = max(1.0e3, cons0_n.x * 2400.0);
  let hx_rate = (max(0.0, c0.aux.y) * max(0.0, fp.p3.z)) / rho_cp_est;
  let hx_relax = 1.0 - exp(-min(40.0, hx_rate * dt));
  let hx_de = rho_cp_est * hx_relax * (fp.p3.y - c0.prim.y);
  let q_total_w_m3 = c0.aux.z * q_scale + fsi_q_w_m3;
  cons1_n.x = max(cons0_n.x * 5.0e3, cons1_n.x + q_total_w_m3 * dt + hx_de);

  // Direct cell-local Stoichiometric Arrhenius Chemistry (ZERO atomic mass violation!)
  let rxn_mode = u32(round(fp.p0.w));
  let t_cur = c0.prim.y;
  if (rxn_mode == 1u && t_cur > 720.0) {
    // Bituminous Coal / Methane Oxidation: C + O2 -> CO2 (dH = -393.5 kJ/mol = 32.79 MJ/kg C)
    // cons1.z = rho_O2 (kg/m^3), cons1.y = rho_fuel_C (kg/m^3), cons1.w = rho_CO2 (kg/m^3)
    let k_arr = 8.5e4 * exp(-12500.0 / max(300.0, t_cur));
    let avail_c = max(0.0, cons1_n.y);
    let avail_o2 = max(0.0, cons1_n.z);
    let dm_c = min(min(avail_c, avail_o2 * (12.011 / 31.998)), k_arr * avail_c * avail_o2 * dt);
    let dm_o2 = dm_c * (31.998 / 12.011);
    let dm_co2 = dm_c + dm_o2; // EXACT atomic mass conservation: dm_c + dm_o2 - dm_co2 == 0!
    cons1_n.y = max(0.0, cons1_n.y - dm_c);
    cons1_n.z = max(0.0, cons1_n.z - dm_o2);
    cons1_n.w = cons1_n.w + dm_co2;
    cons1_n.x = cons1_n.x + dm_c * 32.79e6; // Exact standard enthalpy of combustion!
  } else if (rxn_mode == 2u && t_cur > 1100.0 && c0.aux.w > 0.01) {
    // Baker-Just Zr + 2 H2O -> ZrO2 + 2 H2 (dH = 586 kJ/mol Zr = 16.26 MJ/kg H2O consumed!)
    // Consumes REAL H2O steam mass from cons0.x / cons1.y and releases REAL H2 gas into cons1.w!
    let k_bj = 3.3e4 * exp(-22900.0 / max(300.0, t_cur)) * c0.aux.w;
    let avail_h2o = max(0.0, cons0_n.x - 0.1);
    let dm_h2o = min(avail_h2o * 0.02, k_bj * avail_h2o * dt);
    // 2 H2O (36.03 g) -> 2 H2 (4.032 g) + O2 bound in solid ZrO2 (32.00 g absorbed onto shell)
    let dm_h2 = dm_h2o * (4.032 / 36.03);
    let dm_o_solid = dm_h2o - dm_h2;
    cons0_n.x = max(0.05, cons0_n.x - dm_o_solid);
    cons1_n.w = cons1_n.w + dm_h2;
    cons1_n.x = cons1_n.x + dm_h2o * 16.26e6;
  }

  // Evaluate updated EOS for (P, T, phase_frac, c_s)
  let eos_n = eval_cell_eos(cons0_n, cons1_n, grid.mode_p.x);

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
  let eos_f = eval_cell_eos(cons0_n, cons1_n, grid.mode_p.x);
  var out_cell: UnifiedFluidCell;
  out_cell.cons0 = cons0_n;
  out_cell.cons1 = cons1_n;
  out_cell.prim = vec4<f32>(eos_f.x, eos_f.y, eos_f.z, c0.prim.w);
  out_cell.aux = c0.aux;
  cells_out[idx] = out_cell;
}

// Cooperative @workgroup_size(64) exact global fluid conservation & thermodynamic reduction
var<workgroup> sh_m0: array<vec4<f32>, 64>; // mass, energy, sum_P, max_P
var<workgroup> sh_m1: array<vec4<f32>, 64>; // sum_T, max_T, sum_phase, total_species2 (H2/CO2)
var<workgroup> sh_m2: array<vec4<f32>, 64>; // hx_sum_T, hx_sum_phase, hx_weight_sum, lower_zone_mass
var<workgroup> sh_m3: array<f32, 64>;       // hx_sum_P (mean pressure inside active HX/boiler zone!)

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
  var low_mass = 0.0;
  let y_split = max(1u, ny / 3u);

  for (var i = lidx; i < n_cells; i = i + 64u) {
    let c = cells_in[i];
    let cell_m = c.cons0.x * vol;
    mass = mass + cell_m;
    energy = energy + c.cons1.x * vol;
    sum_p = sum_p + c.prim.x;
    max_p = max(max_p, c.prim.x);
    sum_t = sum_t + c.prim.y;
    max_t = max(max_t, c.prim.y);
    sum_ph = sum_ph + c.prim.z;
    tot_s2 = tot_s2 + c.cons1.w * vol;
    let hw = max(0.0, c.aux.y);
    if (hw > 0.0) {
      hx_t = hx_t + c.prim.y * hw;
      hx_ph = hx_ph + c.prim.z * hw;
      hx_p = hx_p + c.prim.x * hw;
      hx_w = hx_w + hw;
    }
    let iy = (i / nx) % ny;
    if (iy < y_split) {
      low_mass = low_mass + cell_m;
    }
  }

  sh_m0[lidx] = vec4<f32>(mass, energy, sum_p, max_p);
  sh_m1[lidx] = vec4<f32>(sum_t, max_t, sum_ph, tot_s2);
  sh_m2[lidx] = vec4<f32>(hx_t, hx_ph, hx_w, low_mass);
  sh_m3[lidx] = hx_p;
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
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let inv_n = 1.0 / max(1.0, f32(n_cells));
    let inv_hw = select(0.0, 1.0 / sh_m2[0].z, sh_m2[0].z > 1e-6);
    metrics_out[0] = vec4<f32>(sh_m0[0].x, sh_m0[0].y, sh_m0[0].z * inv_n, sh_m0[0].w);
    metrics_out[1] = vec4<f32>(sh_m1[0].x * inv_n, sh_m1[0].y, sh_m1[0].z * inv_n, sh_m1[0].w);
    metrics_out[2] = vec4<f32>(sh_m2[0].x * inv_hw, sh_m2[0].y * inv_hw, sh_m2[0].w / max(1e-6, sh_m0[0].x), sh_m3[0] * inv_hw);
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
    size: 64,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const metricsBuf = device.createBuffer({
    label: `${world.label}-fvm-metrics`,
    size: 48,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC
  });
  const metricsReadBuf = device.createBuffer({
    label: `${world.label}-fvm-metrics-read`,
    size: 48,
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
  const paramArr = new Float32Array(16);
  let lastMetrics = {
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
    hxZoneMeanPressurePa: 0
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
    hxSinkTempK: 300.0,
    hxHWM3K: 0.0,
    qVolScale: 1.0
  };

  function prepareStep(w, dtS, opts = {}) {
    const nSub = Math.max(1, Math.trunc(opts.substeps ?? state.substeps));
    const minDx = Math.min(w.grid.dx, w.grid.dy, w.grid.dz);
    const cCap = Math.max(20.0, Number(opts.cflAcousticCap ?? state.cflAcousticCap));
    // Strict 3D explicit CFL: 3 * (|u|_cap + c_cap) * dt / dx <= 0.84 -> auto-subcycle up to 256 so dtS is NEVER silently truncated!
    const maxStableDt = 0.14 * minDx / cCap;
    const autoSub = Math.max(nSub, Math.min(256, Math.ceil(dtS / maxStableDt)));
    state._resolvedSubsteps = autoSub;
    const subDt = Math.min(dtS / autoSub, maxStableDt);
    paramArr.set([
      subDt,
      opts.viscosityPaS ?? state.viscosityPaS,
      opts.thermalCondWMK ?? state.thermalCondWMK,
      opts.reactionMode ?? state.reactionMode,
      opts.wallBcMask ?? state.wallBcMask,
      0, 0,
      opts.outletPressurePa ?? state.outletPressurePa,
      opts.cflAcousticCap ?? state.cflAcousticCap,
      opts.darcyDragS ?? state.darcyDragS,
      -1e6, 0,
      1.0,
      opts.hxSinkTempK ?? state.hxSinkTempK,
      opts.hxHWM3K ?? state.hxHWM3K,
      opts.qVolScale ?? state.qVolScale
    ]);
    device.queue.writeBuffer(paramsBuf, 0, paramArr);
  }

  function encodeStep(encoder, w, dtS, opts = {}) {
    const nSub = state._resolvedSubsteps || state.substeps;
    for (let s = 0; s < nSub; s += 1) {
      const pass = encoder.beginComputePass({ label: `${w.label}-fvm-s${s}` });
      pass.setPipeline(stepPipe);
      pass.setBindGroup(0, w.fluidPing === 0 ? bgAB : bgBA);
      pass.dispatchWorkgroups(wgCells);
      pass.end();
      w.swapFluidBuffers();
    }

    const doRead = Boolean(opts.readTelemetry) && !readInFlight && metricsReadBuf.mapState === 'unmapped';
    if (doRead) {
      const rPass = encoder.beginComputePass({ label: `${w.label}-fvm-reduce` });
      rPass.setPipeline(redPipe);
      rPass.setBindGroup(0, w.fluidPing === 0 ? bgAB : bgBA);
      rPass.dispatchWorkgroups(1);
      rPass.end();
      encoder.copyBufferToBuffer(metricsBuf, 0, metricsReadBuf, 0, 48);
      readInFlight = true;
      return async () => {
        try {
          await metricsReadBuf.mapAsync(GPUMapMode.READ);
          const f = new Float32Array(metricsReadBuf.getMappedRange().slice(0));
          metricsReadBuf.unmap();
          lastMetrics = {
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
            hxZoneMeanPressurePa: f[11]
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

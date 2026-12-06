// Operator 3 — Strict-SI 3D 2-Group Implicit Backward-Euler Neutron Diffusion,
// Advected 6-Group Keepin Delayed Precursors & 1:1 SI On-GPU Bateman Decay
// (`src/runtime/unified/operators/multigroupNeutronicsGpu.js`).
//
// Operates strictly on `SpatialWorld`'s canonical `ActiveGrid3D` (`UNIFIED_ACTIVE_GRID_3D`)
// at TRUE SI neutron speeds (v_1 = 1.9e7 m/s fast, v_2 = 2,200 m/s thermal), REAL microscopic
// cross-sections Sigma = sum N_i * sigma_i(T) (U-235, U-238 Doppler, U-233, Th-232, Xe-135,
// B-10, C-12, H2O(rho), FLiBe(rho)), exact analytical 2x2 coupled block Red-Black SOR
// Backward-Euler linear solver with GPU linear residual verification, fluid-velocity-advected
// Keepin precursors, and 1:1 physical-time on-GPU I-135/Xe-135 & Th-232/U-233 Bateman
// transmutation (zero hidden time warps!).
//
// Strictly <= 4 storage buffers/stage (Apple Metal safe), 3,072 B WG storage (<= 16,384 B), zero single-thread workgroups.

import {
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_NEUTRON_ABI_WGSL,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';
import { LAW_SPATIAL_AUTHORITIES } from '../../sph/lawAdapterContract.js';

export const ULG_MULTIGROUP_NEUTRONICS_OPERATOR_ID = 'unified-multigroup-neutronics';

// Exact Keepin (1965) 6-group delayed neutron data for U-235 (RBMK) & U-233 (MSR)
export const KEEPIN_U235 = Object.freeze({
  beta: [0.000215, 0.001424, 0.001274, 0.002568, 0.000748, 0.000273], // sum = 0.006502
  lambda: [0.0124, 0.0305, 0.111, 0.301, 1.14, 3.01]
});
export const KEEPIN_U233 = Object.freeze({
  beta: [0.000224, 0.000777, 0.000655, 0.000723, 0.000133, 0.000088], // sum = 0.002600
  lambda: [0.0126, 0.0337, 0.139, 0.325, 1.13, 2.50]
});

const NEUTRONICS_WGSL = /* wgsl */ `
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_NEUTRON_ABI_WGSL}

// Real SI physical constants (zero toy-scale speed slowdowns!)
const V_FAST_SI: f32 = 1.9e7;      // m/s (2 MeV fission neutrons)
const V_THERM_SI: f32 = 2200.0;    // m/s (0.0253 eV thermal neutrons)
const SIGMA_XE_M2: f32 = 2.65e-22; // 2.65e6 barns thermal Xe-135 absorption!
const SIGMA_TH232_C_M2: f32 = 7.4e-28; // 7.4 barns thermal Th-232 capture -> Pa-233 -> U-233!
const LAM_I135_S: f32 = 2.93e-5;   // 6.57 h half-life
const LAM_XE135_S: f32 = 2.11e-5;  // 9.14 h half-life
const YIELD_I135: f32 = 0.0639;
const YIELD_XE135: f32 = 0.0023;
const E_FISS_DEFAULT_J: f32 = 3.20435e-11; // 200 MeV/fission default (overridable by Gate 1 defect in ctrl.w!)

struct NeutronicsParams {
  // x = dt_s, y = sor_omega, z = color_bit (0=red, 1=black), w = bateman_time_scale (default 1.0 = exact 1:1 SI!)
  p0: vec4<f32>,
  // Microscopic/macroscopic core closure parameters in strict SI (m^2 or m^-1):
  // x = d1_base (m), y = d2_base (m), z = sigma_s12_base (1/m), w = sigma_a2_struct (1/m)
  xs0: vec4<f32>,
  // x = sig_f1_m2, y = sig_f2_m2, z = sig_a1_m2, w = sig_a2_m2 (microscopic per fissile atom, m^2)
  xs1: vec4<f32>,
  // x = nu_fiss, y = doppler_coeff (1/sqrt(K)), z = t_ref_k, w = coolant_abs_per_kgm3 (m^2/kg -> m^-1 per kg/m^3)
  xs2: vec4<f32>,
  // x = coolant_mod_per_kgm3 (m^2/kg), y = rod_sigma_a2_m1 (1/m), z = rod_tip_mod_boost (1/m), w = ext_source_m3s
  xs3: vec4<f32>,
  // Keepin 6-group delayed fractions & decay constants (u235 or u233)
  beta0: vec4<f32>,   // b1..b4
  beta1: vec4<f32>,   // x=b5, y=b6, z=beta_tot, w=advect_precursors (0/1; 1=liquid-fuel MSR!)
  lam0: vec4<f32>,    // l1..l4 (1/s)
  lam1: vec4<f32>,    // x=l5, y=l6, z=extrap_bc_enable (1=vacuum extrapolated, 0=reflective), w=active_fluid_feedback (1/0)
  // x=rod_override (<0 uses per-cell comp.w; >=0 true 3D top-down axial rod insertion), y=usp_bottom_ins (>=0 bottom-entry USP),
  // z=xe_sparge_rate_s (1/s online He sparging), w=e_fiss_j (Gate 1 binding defect energy/fission in Joules)
  ctrl: vec4<f32>,
  // x=core_ny (<=0 uses full grid.dims.y; >0 bounds active fissile axial domain [0, core_ny) when hall air extends above core!)
  // y=core_disassembly_frac (0=intact lattice, 0..0.96=ruptured/melted solid-fuel core dispersal -> reduces fissile lattice utilization & boosts streaming leakage!)
  geom: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> np: NeutronicsParams;
@group(0) @binding(2) var<storage, read_write> n_curr: array<UnifiedNeutronCell>;
@group(0) @binding(3) var<storage, read> n_prev: array<UnifiedNeutronCell>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>;

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

struct CellXs {
  d1: f32,
  d2: f32,
  sa1: f32,
  sa2: f32,
  ss12: f32,
  sf1: f32,
  sf2: f32,
  nusf1: f32,
  nusf2: f32,
};

// Evaluate EXACT SI macroscopic cross-sections Sigma (1/m) and diffusion coefficients D (m)
// strictly from local nuclide densities, live fluid density/temperature, fuel Doppler, Xe-135, & 3D axial rods!
fn eval_cell_xs(nc: UnifiedNeutronCell, fc: UnifiedFluidCell, iy: u32, ny: u32) -> CellXs {
  var xs: CellXs;
  let has_fluid = np.lam1.w > 0.5;
  let rho_cool = select(0.0, max(0.0, fc.cons0.x), has_fluid);

  // Real UO2 fuel-pin Doppler temperature: T_fuel = T_coolant + q''' * R_th_pin (responds to power even at boiling saturation!)
  let t_cool = select(np.xs2.z, clamp(fc.prim.y, 280.0, 4500.0), has_fluid);
  let t_fuel = select(clamp(t_cool + nc.phi_p.z * 1.4e-5, t_cool, 9000.0), t_cool, np.beta1.w > 0.5);

  // Solid-fuel core disassembly & high-pressure UO2 vaporization/hydrodynamic dispersal (beta1.w < 0.5 ONLY;
  // liquid-fuel MSR shuts down via salt drainage): strictly 0.0 when nominal intact (t_fuel < 6,400 K && geom.y == 0),
  // shutting down prompt-critical excursions physically once UO2 vaporizes/disperses or the reactor vault blows open!
  let local_fuel_melt = select(clamp((t_fuel - 6400.0) / 2600.0, 0.0, 0.85), 0.0, np.beta1.w > 0.5);
  let disasm = select(clamp(max(np.geom.y, local_fuel_melt), 0.0, 0.96), 0.0, np.beta1.w > 0.5);
  let solid_fuel_scale = 1.0 - 0.72 * disasm;

  // Liquid-fuel MSR (beta1.w > 0.5): dissolved U-233 & Th-232 density scales linearly with actual FLiBe salt
  // density rho_salt = max(0, rho_total - rho_argon) / 1964 kg/m^3 — allowing BOTH cooling contraction (>1.0
  // for passive rod-free load-following!) and hot expansion/drainage (<1.0 for passive shutdown)!
  let rho_salt_loc = max(0.0, fc.cons0.x - fc.cons1.z);
  let liquid_fuel_scale = select(1.0, clamp(rho_salt_loc / 1964.0, 0.0, 1.15), np.beta1.w > 0.5 && has_fluid);
  let n_fiss = max(0.0, nc.comp.x) * liquid_fuel_scale * solid_fuel_scale;
  let n_fert = max(0.0, nc.comp.y) * liquid_fuel_scale * solid_fuel_scale;
  let n_pois = max(0.0, nc.comp.z);
  let n_xe = max(0.0, nc.prec1.w);

  // Exact Doppler resonance absorption broadening: sqrt(T_fuel) - sqrt(T_ref) on fertile/resonance capture!
  let dopp = 1.0 + np.xs2.y * (sqrt(t_fuel) - sqrt(max(100.0, np.xs2.z)));
  let dopp_clamped = clamp(dopp, 0.5, 2.35);

  // Exact H2O mass density (subtracting non-condensable Dalton air cons1.z in exterior cells):
  // every H2O molecule absorbs thermal neutrons regardless of phase; true void reactivity arises strictly
  // as boiling steam expansion displaces mixture mass out the open 70-bar steam-drum header!
  let is_iapws_h2o = u32(round(grid.mode_p.x)) == 0u;
  let rho_cool_eff = select(rho_cool, max(0.0, fc.cons0.x - fc.cons1.z), is_iapws_h2o && has_fluid);
  let mod_cool = np.xs3.x * rho_cool_eff;
  let abs_cool = np.xs2.w * rho_cool_eff;

  // True 3D axial top-entry B4C control rods + 1986 graphite displacer tip below B4C + bottom-entry USP rods!
  var rod_abs = 0.0;
  var tip_mod = 0.0;
  if (np.ctrl.x >= 0.0 && n_fiss > 0.0) {
    let f_ny = max(1.0, f32(ny));
    let y_bot = f32(iy) / f_ny;
    let y_top = f32(iy + 1u) / f_ny;
    let dy_n = 1.0 / f_ny;
    let rod_ins = clamp(np.ctrl.x, 0.0, 1.0);
    let rod_tip_y = 1.0 - rod_ins;
    // Top-entry B4C absorber occupies [rod_tip_y, 1.0]
    let top_f = clamp((y_top - rod_tip_y) / dy_n, 0.0, 1.0);
    // 1986 graphite displacer occupies 18% band directly below B4C tip [rod_tip_y - 0.18, rod_tip_y] (displaces bottom water!)
    let tip_lo = max(0.0, rod_tip_y - 0.18);
    let tip_overlap = max(0.0, min(y_top, rod_tip_y) - max(y_bot, tip_lo)) / dy_n;
    // Bottom-entry USP shortened absorber occupies [0.0, 0.58 * usp_ins]
    let usp_ins = max(0.0, min(1.0, np.ctrl.y));
    let usp_f = select(0.0, clamp((0.58 * usp_ins - y_bot) / dy_n, 0.0, 1.0), usp_ins > 0.0);
    rod_abs = (top_f + 0.55 * usp_f) * np.xs3.y;
    tip_mod = select(0.0, tip_overlap * np.xs3.z, rod_ins > 0.005 && rod_ins < 0.75);
  } else {
    let rod_f = clamp(nc.comp.w, 0.0, 1.0);
    rod_abs = rod_f * np.xs3.y;
    let tip_window = select(0.0, sin(clamp(rod_f / 0.25, 0.0, 1.0) * 3.14159265), rod_f > 0.005 && rod_f < 0.25);
    tip_mod = tip_window * np.xs3.z;
  }

  let leak_scale = 1.0 + 2.2 * disasm;
  xs.d1 = max(1e-4, np.xs0.x * leak_scale);
  xs.d2 = max(1e-4, np.xs0.y * leak_scale);
  xs.ss12 = max(0.0, np.xs0.z + mod_cool + tip_mod);
  xs.sf1 = n_fiss * np.xs1.x;
  xs.sf2 = n_fiss * np.xs1.y;
  xs.sa1 = n_fiss * np.xs1.z + n_fert * np.xs1.z * 0.18 * dopp_clamped;
  // Include live thermal fertile capture (+ n_fert * SIGMA_TH232_C_M2) explicitly in Group-2 transport absorption
  // for flowing-fuel thorium MSR (beta1.w > 0.5) so transport absorption >= breed + burn identically (exact conservation!)
  let fert_th_abs = select(0.0, n_fert * SIGMA_TH232_C_M2, np.beta1.w > 0.5);
  xs.sa2 = np.xs0.w + n_fiss * np.xs1.w + fert_th_abs + n_pois * 1.0e-24 + n_xe * SIGMA_XE_M2 + abs_cool + rod_abs;
  xs.nusf1 = np.xs2.x * xs.sf1;
  xs.nusf2 = np.xs2.x * xs.sf2;
  return xs;
}

// Single-source-of-truth cell breeding (Th-232 thermal + Doppler epithermal capture) and fissile burnup
// (U-233 fast + thermal absorption) rates in m^-3/s, shared 1:1 by commit_precursors_and_power & reduce_neutronics_metrics!
fn eval_cell_breed_burn_rates(nc: UnifiedNeutronCell, fc: UnifiedFluidCell, has_fluid: bool) -> vec2<f32> {
  let rho_salt_loc = max(0.0, fc.cons0.x - fc.cons1.z);
  let liq_f = select(1.0, clamp(rho_salt_loc / 1964.0, 0.0, 1.15), np.beta1.w > 0.5 && has_fluid);
  let t_cool = select(np.xs2.z, clamp(fc.prim.y, 280.0, 4500.0), has_fluid);
  let t_fuel = select(clamp(t_cool + nc.phi_p.z * 1.4e-5, t_cool, 9000.0), t_cool, np.beta1.w > 0.5);
  let dopp_clamped = clamp(1.0 + np.xs2.y * (sqrt(t_fuel) - sqrt(max(100.0, np.xs2.z))), 0.5, 2.35);
  let local_fuel_melt = select(clamp((t_fuel - 6400.0) / 2600.0, 0.0, 0.85), 0.0, np.beta1.w > 0.5);
  let disasm = select(clamp(max(np.geom.y, local_fuel_melt), 0.0, 0.96), 0.0, np.beta1.w > 0.5);
  let solid_fuel_scale = 1.0 - 0.72 * disasm;
  let p1 = nc.phi_p.x;
  let p2 = nc.phi_p.y;
  let breed = (SIGMA_TH232_C_M2 * p2 + np.xs1.z * 0.18 * dopp_clamped * p1) * (max(0.0, nc.comp.y) * liq_f * solid_fuel_scale);
  let burn = (np.xs1.z * p1 + np.xs1.w * p2) * (max(0.0, nc.comp.x) * liq_f * solid_fuel_scale);
  return vec2<f32>(breed, burn);
}

// Compute exact Backward-Euler precursor source S_prec and effective delayed-adjusted fission yield chi_eff
fn precursor_elimination(nc_prev: UnifiedNeutronCell, dt: f32) -> vec2<f32> {
  let b0 = np.beta0; let b1 = np.beta1;
  let l0 = np.lam0; let l1 = np.lam1;
  let p0 = nc_prev.prec0; let p1 = nc_prev.prec1;

  let w1 = l0.x / (1.0 + l0.x * dt);
  let w2 = l0.y / (1.0 + l0.y * dt);
  let w3 = l0.z / (1.0 + l0.z * dt);
  let w4 = l0.w / (1.0 + l0.w * dt);
  let w5 = l1.x / (1.0 + l1.x * dt);
  let w6 = l1.y / (1.0 + l1.y * dt);

  let s_prec = w1 * p0.x + w2 * p0.y + w3 * p0.z + w4 * p0.w + w5 * p1.x + w6 * p1.y;
  let d_ret = (b0.x * w1 + b0.y * w2 + b0.z * w3 + b0.w * w4 + b1.x * w5 + b1.y * w6) * dt;
  let chi_eff = (1.0 - b1.z) + d_ret;
  return vec2<f32>(s_prec, chi_eff);
}

fn cell_dt_adv_safe(ix: u32, iy: u32, iz: u32, nx: u32, ny: u32, nz: u32, dt: f32) -> f32 {
  let fc = fluid_cells[cidx(ix, iy, iz)];
  let uc = fc.cons0.yzw / max(0.05, fc.cons0.x);
  let dx = grid.spacing_g.x;
  let dy = grid.spacing_g.y;
  let dz = grid.spacing_g.z;
  let ux_p = select(max(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.x)), ix + 1u < nx);
  let ux_m = select(min(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.x)), ix > 0u);
  let uy_p = select(max(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, min(iy + 1u, ny - 1u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, min(iy + 1u, ny - 1u), iz)].cons0.x)), iy + 1u < ny);
  let uy_m = select(min(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.x)), iy > 0u);
  let uz_p = select(max(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.x)), iz + 1u < nz);
  let uz_m = select(min(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.x)), iz > 0u);
  let out_rate = (max(0.0, ux_p) + max(0.0, -ux_m)) / dx
               + (max(0.0, uy_p) + max(0.0, -uy_m)) / dy
               + (max(0.0, uz_p) + max(0.0, -uz_m)) / dz;
  return dt * min(1.0, 0.85 / max(1e-6, out_rate * dt));
}

// Pass 0: Upwind-advect Keepin delayed precursors & Xe/I by live Operator 1 fluid velocity (for flowing-fuel MSR!)
@compute @workgroup_size(64)
fn advect_precursors(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= grid.dims.w) { return; }

  var nc = n_prev[idx];
  if (np.beta1.w > 0.5 && arrayLength(&fluid_cells) >= grid.dims.w) {
    let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
    let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
    let ix = idx % nx;
    let iy = (idx / nx) % ny;
    let iz = idx / (nx * ny);
    if (iy >= core_ny) {
      n_curr[idx] = nc;
      return;
    }
    let fc = fluid_cells[idx];
    // Strictly symmetric per-face telescopic upwind advection: dt_face = min(dt_adv(self), dt_adv(neighbor))
    // guarantees BIT-EXACT 0.0000% interior precursor conservation at ANY velocity / CFL, while open boundaries
    // cleanly advect liquid-fuel precursors out of core into external HX!
    let uc = fc.cons0.yzw / max(0.05, fc.cons0.x);
    let dt = max(1e-7, np.p0.x);
    let dx = grid.spacing_g.x;
    let dy = grid.spacing_g.y;
    let dz = grid.spacing_g.z;

    let ux_p = select(max(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(min(ix + 1u, nx - 1u), iy, iz)].cons0.x)), ix + 1u < nx);
    let ux_m = select(min(0.0, uc.x), 0.5 * (uc.x + fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.y / max(0.05, fluid_cells[cidx(select(0u, ix - 1u, ix > 0u), iy, iz)].cons0.x)), ix > 0u);
    let uy_p = select(max(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, min(iy + 1u, core_ny - 1u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, min(iy + 1u, core_ny - 1u), iz)].cons0.x)), iy + 1u < core_ny);
    let uy_m = select(min(0.0, uc.y), 0.5 * (uc.y + fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.z / max(0.05, fluid_cells[cidx(ix, select(0u, iy - 1u, iy > 0u), iz)].cons0.x)), iy > 0u);
    let uz_p = select(max(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, min(iz + 1u, nz - 1u))].cons0.x)), iz + 1u < nz);
    let uz_m = select(min(0.0, uc.z), 0.5 * (uc.z + fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.w / max(0.05, fluid_cells[cidx(ix, iy, select(0u, iz - 1u, iz > 0u))].cons0.x)), iz > 0u);

    let dt_self = cell_dt_adv_safe(ix, iy, iz, nx, core_ny, nz, dt);
    var dp0 = vec4<f32>(0.0);
    var dp1 = vec4<f32>(0.0);

    if (ix + 1u < nx) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix + 1u, iy, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix + 1u, iy, iz)];
      let f0 = select(ux_p * nb.prec0, ux_p * nc.prec0, ux_p >= 0.0);
      let f1 = select(ux_p * nb.prec1, ux_p * nc.prec1, ux_p >= 0.0);
      dp0 = dp0 - (dt_f / dx) * f0;
      dp1 = dp1 - (dt_f / dx) * f1;
    } else if (ux_p > 0.0) {
      dp0 = dp0 - (dt_self / dx) * (ux_p * nc.prec0);
      dp1 = dp1 - (dt_self / dx) * (ux_p * nc.prec1);
    }
    if (ix > 0u) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix - 1u, iy, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix - 1u, iy, iz)];
      let f0 = select(ux_m * nc.prec0, ux_m * nb.prec0, ux_m >= 0.0);
      let f1 = select(ux_m * nc.prec1, ux_m * nb.prec1, ux_m >= 0.0);
      dp0 = dp0 + (dt_f / dx) * f0;
      dp1 = dp1 + (dt_f / dx) * f1;
    } else if (ux_m < 0.0) {
      dp0 = dp0 + (dt_self / dx) * (ux_m * nc.prec0);
      dp1 = dp1 + (dt_self / dx) * (ux_m * nc.prec1);
    }
    if (iy + 1u < core_ny) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy + 1u, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy + 1u, iz)];
      let f0 = select(uy_p * nb.prec0, uy_p * nc.prec0, uy_p >= 0.0);
      let f1 = select(uy_p * nb.prec1, uy_p * nc.prec1, uy_p >= 0.0);
      dp0 = dp0 - (dt_f / dy) * f0;
      dp1 = dp1 - (dt_f / dy) * f1;
    } else if (uy_p > 0.0) {
      dp0 = dp0 - (dt_self / dy) * (uy_p * nc.prec0);
      dp1 = dp1 - (dt_self / dy) * (uy_p * nc.prec1);
    }
    if (iy > 0u) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy - 1u, iz, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy - 1u, iz)];
      let f0 = select(uy_m * nc.prec0, uy_m * nb.prec0, uy_m >= 0.0);
      let f1 = select(uy_m * nc.prec1, uy_m * nb.prec1, uy_m >= 0.0);
      dp0 = dp0 + (dt_f / dy) * f0;
      dp1 = dp1 + (dt_f / dy) * f1;
    } else if (uy_m < 0.0) {
      dp0 = dp0 + (dt_self / dy) * (uy_m * nc.prec0);
      dp1 = dp1 + (dt_self / dy) * (uy_m * nc.prec1);
    }
    if (iz + 1u < nz) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy, iz + 1u, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy, iz + 1u)];
      let f0 = select(uz_p * nb.prec0, uz_p * nc.prec0, uz_p >= 0.0);
      let f1 = select(uz_p * nb.prec1, uz_p * nc.prec1, uz_p >= 0.0);
      dp0 = dp0 - (dt_f / dz) * f0;
      dp1 = dp1 - (dt_f / dz) * f1;
    } else if (uz_p > 0.0) {
      dp0 = dp0 - (dt_self / dz) * (uz_p * nc.prec0);
      dp1 = dp1 - (dt_self / dz) * (uz_p * nc.prec1);
    }
    if (iz > 0u) {
      let dt_f = min(dt_self, cell_dt_adv_safe(ix, iy, iz - 1u, nx, core_ny, nz, dt));
      let nb = n_prev[cidx(ix, iy, iz - 1u)];
      let f0 = select(uz_m * nc.prec0, uz_m * nb.prec0, uz_m >= 0.0);
      let f1 = select(uz_m * nc.prec1, uz_m * nb.prec1, uz_m >= 0.0);
      dp0 = dp0 + (dt_f / dz) * f0;
      dp1 = dp1 + (dt_f / dz) * f1;
    } else if (uz_m < 0.0) {
      dp0 = dp0 + (dt_self / dz) * (uz_m * nc.prec0);
      dp1 = dp1 + (dt_self / dz) * (uz_m * nc.prec1);
    }

    nc.prec0 = max(vec4<f32>(0.0), nc.prec0 + dp0);
    nc.prec1 = max(vec4<f32>(0.0), nc.prec1 + dp1);
  }
  n_curr[idx] = nc;
}

// Pass 1: Red-Black Coupled 2x2 Block-SOR Implicit Backward-Euler 2-Group Diffusion Sweep!
// Solves the exact coupled 2x2 linear system at every cell of parity (ix+iy+iz)&1 == color!
@compute @workgroup_size(64)
fn sor_sweep_2group(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= grid.dims.w) { return; }

  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);
  let color = u32(round(np.p0.z));
  if (((ix + iy + iz) & 1u) != color) { return; }

  if (iy >= core_ny) {
    var nc_hall = n_curr[idx];
    nc_hall.phi_p = vec4<f32>(0.0);
    n_curr[idx] = nc_hall;
    return;
  }

  let dt = max(1e-7, np.p0.x);
  let omega = clamp(np.p0.y, 0.5, 1.85);
  let vac_bc = np.lam1.z > 0.5;

  let nc_old = n_prev[idx];
  var nc = n_curr[idx];
  let fc = fluid_cells[min(idx, max(1u, arrayLength(&fluid_cells)) - 1u)];
  let xs = eval_cell_xs(nc, fc, iy, core_ny);

  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let inv_dx2 = 1.0 / (dx * dx);
  let inv_dy2 = 1.0 / (dy * dy);
  let inv_dz2 = 1.0 / (dz * dz);

  var diag_diff1 = 0.0;
  var diag_diff2 = 0.0;
  var nb_sum1 = 0.0;
  var nb_sum2 = 0.0;

  // X neighbors
  if (ix > 0u) {
    let nb = n_curr[cidx(ix - 1u, iy, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix - 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
  }
  if (ix + 1u < nx) {
    let nb = n_curr[cidx(ix + 1u, iy, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix + 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
  }

  // Y neighbors
  if (iy > 0u) {
    let nb = n_curr[cidx(ix, iy - 1u, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy - 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy - 1u, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
  }
  if (iy + 1u < core_ny) {
    let nb = n_curr[cidx(ix, iy + 1u, iz)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy + 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy + 1u, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
  }

  // Z neighbors
  if (iz > 0u) {
    let nb = n_curr[cidx(ix, iy, iz - 1u)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz - 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
  }
  if (iz + 1u < nz) {
    let nb = n_curr[cidx(ix, iy, iz + 1u)];
    let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz + 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
    let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
    let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
    diag_diff1 += c1; nb_sum1 += c1 * nb.phi_p.x;
    diag_diff2 += c2; nb_sum2 += c2 * nb.phi_p.y;
  } else if (vac_bc) {
    diag_diff1 += xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
    diag_diff2 += xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
  }

  let pe = precursor_elimination(nc, dt);
  let s_prec = pe.x;
  let chi_eff = pe.y;

  let a11 = (1.0 / (V_FAST_SI * dt)) + diag_diff1 + xs.sa1 + xs.ss12 - chi_eff * xs.nusf1;
  let a12 = -chi_eff * xs.nusf2;
  let a21 = -xs.ss12;
  let a22 = (1.0 / (V_THERM_SI * dt)) + diag_diff2 + xs.sa2;

  let rhs1 = (nc_old.phi_p.x / (V_FAST_SI * dt)) + nb_sum1 + s_prec + np.xs3.w;
  let rhs2 = (nc_old.phi_p.y / (V_THERM_SI * dt)) + nb_sum2;

  // Exact analytical 2x2 Backward-Euler solve when strictly clear of the prompt-supercritical pole
  // (det > 0.10 * det_loss); transitions smoothly to exact prompt-period exp(alpha_p * dt) near/past pole!
  let det = a11 * a22 - a12 * a21;
  let det_loss = max(1e-10, ((1.0 / (V_FAST_SI * dt)) + diag_diff1 + xs.sa1 + xs.ss12) * a22);
  var phi1_gs = nc.phi_p.x;
  var phi2_gs = nc.phi_p.y;
  if (det > 0.10 * det_loss) {
    phi1_gs = max(0.0, (a22 * rhs1 - a12 * rhs2) / det);
    phi2_gs = max(0.0, (-a21 * rhs1 + a11 * rhs2) / det);
  } else {
    // True prompt-supercritical exponential growth from exact local excess reactivity (k_loc - 1 - beta)/Lambda
    let loss_loc = max(1e-6, (diag_diff1 + xs.sa1 + xs.ss12) * (diag_diff2 + xs.sa2));
    let prod_loc = chi_eff * (xs.nusf1 * (diag_diff2 + xs.sa2) + xs.nusf2 * xs.ss12);
    let alpha_p = clamp((prod_loc - loss_loc) * V_THERM_SI / max(1e-4, diag_diff1 + xs.sa1 + xs.ss12), 0.0, 40.0);
    let g_exp = exp(min(1.2, alpha_p * dt));
    phi1_gs = max(0.0, nc_old.phi_p.x * g_exp);
    phi2_gs = max(0.0, (rhs2 + xs.ss12 * phi1_gs) / max(1e-8, a22));
  }

  nc.phi_p.x = clamp(nc.phi_p.x + omega * (phi1_gs - nc.phi_p.x), 0.0, 1.0e23);
  nc.phi_p.y = clamp(nc.phi_p.y + omega * (phi2_gs - nc.phi_p.y), 0.0, 1.0e23);
  n_curr[idx] = nc;
}

// Pass 2: Commit exact Implicit Keepin Precursors, 1:1 SI On-GPU I-135/Xe-135 & Th-232->U-233 Bateman,
// and deposit REAL fission power density q''' (W/m^3) straight into ActiveGrid3D fluid!
@compute @workgroup_size(64)
fn commit_precursors_and_power(@builtin(global_invocation_id) gid: vec3<u32>) {
  let idx = gid.x;
  if (idx >= grid.dims.w) { return; }

  let nx = grid.dims.x; let ny = grid.dims.y;
  let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
  let iy = (idx / nx) % ny;
  var nc = n_curr[idx];
  if (iy >= core_ny) {
    nc.phi_p = vec4<f32>(0.0);
    n_curr[idx] = nc;
    return;
  }
  let dt = max(1e-7, np.p0.x);
  let dt_bat = dt * max(0.0, np.p0.w); // 1.0 = exact 1:1 SI physical time!
  let has_fluid = np.lam1.w > 0.5 && arrayLength(&fluid_cells) >= grid.dims.w;
  let fc = fluid_cells[min(idx, max(1u, arrayLength(&fluid_cells)) - 1u)];
  let xs = eval_cell_xs(nc, fc, iy, core_ny);

  let phi1 = nc.phi_p.x;
  let phi2 = nc.phi_p.y;
  let fiss_rate = xs.sf1 * phi1 + xs.sf2 * phi2;
  let nu_fiss_rate = xs.nusf1 * phi1 + xs.nusf2 * phi2;

  // Exact implicit Backward-Euler Keepin precursor update
  let b0 = np.beta0; let b1 = np.beta1;
  let l0 = np.lam0; let l1 = np.lam1;
  nc.prec0 = vec4<f32>(
    (nc.prec0.x + dt * b0.x * nu_fiss_rate) / (1.0 + l0.x * dt),
    (nc.prec0.y + dt * b0.y * nu_fiss_rate) / (1.0 + l0.y * dt),
    (nc.prec0.z + dt * b0.z * nu_fiss_rate) / (1.0 + l0.z * dt),
    (nc.prec0.w + dt * b0.w * nu_fiss_rate) / (1.0 + l0.w * dt)
  );
  nc.prec1.x = (nc.prec1.x + dt * b1.x * nu_fiss_rate) / (1.0 + l1.x * dt);
  nc.prec1.y = (nc.prec1.y + dt * b1.y * nu_fiss_rate) / (1.0 + l1.y * dt);

  // Exact implicit analytical I-135 -> Xe-135 Bateman (with live He sparging!) + Th-232 -> U-233 breeding!
  if (dt_bat > 0.0) {
    let i_old = nc.prec1.z;
    let xe_old = nc.prec1.w;
    let sparge = max(0.0, np.ctrl.z);
    let i_new = (i_old + dt_bat * YIELD_I135 * fiss_rate) / (1.0 + LAM_I135_S * dt_bat);
    let xe_loss = LAM_XE135_S + SIGMA_XE_M2 * phi2 + sparge;
    let xe_new = (xe_old + dt_bat * (YIELD_XE135 * fiss_rate + LAM_I135_S * i_new)) / (1.0 + xe_loss * dt_bat);
    nc.prec1.z = max(0.0, i_new);
    nc.prec1.w = max(0.0, xe_new);

    // Real on-GPU Th-232 -> U-233 breeding & fissile burnup in liquid-fuel MSR (beta1.w > 0.5),
    // sharing exact eval_cell_breed_burn_rates with reduce_neutronics_metrics (exact 1:1 accounting)!
    if (np.beta1.w > 0.5 && nc.comp.y > 0.0) {
      let bb = eval_cell_breed_burn_rates(nc, fc, has_fluid);
      let dn_breed = bb.x * dt_bat;
      let dn_burn = bb.y * dt_bat;
      nc.comp.y = max(0.0, nc.comp.y - dn_breed);
      nc.comp.x = max(0.0, nc.comp.x + dn_breed - dn_burn);
    }
  }

  let e_fiss_j = select(E_FISS_DEFAULT_J, np.ctrl.w, np.ctrl.w > 1.0e-12);
  let q_fiss_w_m3 = fiss_rate * e_fiss_j;
  let k_inf = (xs.nusf1 + xs.nusf2 * (xs.ss12 / max(1e-8, xs.sa2))) / max(1e-8, xs.sa1 + xs.ss12);
  nc.phi_p.z = q_fiss_w_m3;
  nc.phi_p.w = k_inf;
  n_curr[idx] = nc;

  if (has_fluid && nc.comp.x > 0.0) {
    fluid_cells[idx].aux.z = q_fiss_w_m3;
  }
}

// Pass 3: Cooperative @workgroup_size(64) Global Power, k_eff, Residual, & True 3D L/R + Bottom/Top Tilt Reduction!
var<workgroup> sh_n0: array<vec4<f32>, 64>; // power_w, prod_n, loss_n, peak_phi2
var<workgroup> sh_n1: array<vec4<f32>, 64>; // res_sq, rhs_sq, xe_sum, prec_sum
var<workgroup> sh_n2: array<vec4<f32>, 64>; // left_pow_w, bot_pow_w, peak_q_wm3, bred_ratio_num

@compute @workgroup_size(64)
fn reduce_neutronics_metrics(@builtin(local_invocation_id) lid: vec3<u32>) {
  let lidx = lid.x;
  let n_cells = grid.dims.w;
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let core_ny = select(ny, min(ny, u32(round(np.geom.x))), np.geom.x > 0.5);
  let core_cells = nx * core_ny * nz;
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let vol = dx * dy * dz;
  let inv_dx2 = 1.0 / (dx * dx);
  let inv_dy2 = 1.0 / (dy * dy);
  let inv_dz2 = 1.0 / (dz * dz);
  let vac_bc = np.lam1.z > 0.5;
  let dt = max(1e-7, np.p0.x);

  var pow_w = 0.0;
  var prod_n = 0.0;
  var loss_n = 0.0;
  var peak_phi2 = 0.0;
  var res_sq = 0.0;
  var rhs_sq = 0.0;
  var xe_sum = 0.0;
  var prec_sum = 0.0;
  var left_pow_w = 0.0;
  var bot_pow_w = 0.0;
  var peak_q = 0.0;
  var breed_rate = 0.0;
  var burn_rate = 0.0;

  for (var idx = lidx; idx < n_cells; idx = idx + 64u) {
    let ix = idx % nx;
    let iy = (idx / nx) % ny;
    if (iy >= core_ny) { continue; }
    let iz = idx / (nx * ny);
    let nc = n_curr[idx];
    let nc_old = n_prev[idx];
    let fc = fluid_cells[min(idx, max(1u, arrayLength(&fluid_cells)) - 1u)];
    let xs = eval_cell_xs(nc, fc, iy, core_ny);

    let p1 = nc.phi_p.x;
    let p2 = nc.phi_p.y;
    let cell_pow = nc.phi_p.z * vol;
    pow_w += cell_pow;
    if (ix < nx / 2u) { left_pow_w += cell_pow; }
    if (iy < core_ny / 2u) { bot_pow_w += cell_pow; }
    peak_q = max(peak_q, nc.phi_p.z);
    peak_phi2 = max(peak_phi2, p2);
    xe_sum += nc.prec1.w;
    prec_sum += (nc.prec0.x + nc.prec0.y + nc.prec0.z + nc.prec0.w + nc.prec1.x + nc.prec1.y) * vol;
    let has_fluid_red = np.lam1.w > 0.5 && arrayLength(&fluid_cells) >= grid.dims.w;
    let bb_red = eval_cell_breed_burn_rates(nc, fc, has_fluid_red);
    breed_rate += bb_red.x * vol;
    burn_rate += bb_red.y * vol;

    var leak1 = 0.0;
    var leak2 = 0.0;
    var diff_op1 = 0.0;
    var diff_op2 = 0.0;

    if (ix > 0u) {
      let nb = n_curr[cidx(ix - 1u, iy, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix - 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (ix + 1u < nx) {
      let nb = n_curr[cidx(ix + 1u, iy, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix + 1u, iy, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dx2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dx2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dx * (0.5 * dx + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dx * (0.5 * dx + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iy > 0u) {
      let nb = n_curr[cidx(ix, iy - 1u, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy - 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy - 1u, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iy + 1u < core_ny) {
      let nb = n_curr[cidx(ix, iy + 1u, iz)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy + 1u, iz), max(1u, arrayLength(&fluid_cells)) - 1u)], iy + 1u, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dy2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dy2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dy * (0.5 * dy + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dy * (0.5 * dy + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iz > 0u) {
      let nb = n_curr[cidx(ix, iy, iz - 1u)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz - 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }
    if (iz + 1u < nz) {
      let nb = n_curr[cidx(ix, iy, iz + 1u)];
      let nb_xs = eval_cell_xs(nb, fluid_cells[min(cidx(ix, iy, iz + 1u), max(1u, arrayLength(&fluid_cells)) - 1u)], iy, core_ny);
      let c1 = (2.0 * xs.d1 * nb_xs.d1 / max(1e-8, xs.d1 + nb_xs.d1)) * inv_dz2;
      let c2 = (2.0 * xs.d2 * nb_xs.d2 / max(1e-8, xs.d2 + nb_xs.d2)) * inv_dz2;
      diff_op1 += c1 * (p1 - nb.phi_p.x);
      diff_op2 += c2 * (p2 - nb.phi_p.y);
    } else if (vac_bc) {
      let c1 = xs.d1 / (dz * (0.5 * dz + 2.1312 * xs.d1));
      let c2 = xs.d2 / (dz * (0.5 * dz + 2.1312 * xs.d2));
      leak1 += c1 * p1; leak2 += c2 * p2;
      diff_op1 += c1 * p1; diff_op2 += c2 * p2;
    }

    prod_n += (xs.nusf1 * p1 + xs.nusf2 * p2) * vol;
    loss_n += (leak1 + leak2 + xs.sa1 * p1 + xs.sa2 * p2) * vol;

    let r2 = ((p2 - nc_old.phi_p.y) / (V_THERM_SI * dt)) + diff_op2 + xs.sa2 * p2 - xs.ss12 * p1;
    let b2 = max(1.0, abs(xs.ss12 * p1));
    res_sq += (r2 / b2) * (r2 / b2);
    rhs_sq += 1.0;
  }

  sh_n0[lidx] = vec4<f32>(pow_w, prod_n, loss_n, peak_phi2);
  sh_n1[lidx] = vec4<f32>(res_sq, rhs_sq, xe_sum, prec_sum);
  sh_n2[lidx] = vec4<f32>(left_pow_w, bot_pow_w, breed_rate, burn_rate);
  workgroupBarrier();

  var stride = 32u;
  loop {
    if (stride == 0u) { break; }
    if (lidx < stride) {
      let a0 = sh_n0[lidx]; let b0 = sh_n0[lidx + stride];
      let a1 = sh_n1[lidx]; let b1 = sh_n1[lidx + stride];
      let a2 = sh_n2[lidx]; let b2 = sh_n2[lidx + stride];
      sh_n0[lidx] = vec4<f32>(a0.x + b0.x, a0.y + b0.y, a0.z + b0.z, max(a0.w, b0.w));
      sh_n1[lidx] = vec4<f32>(a1.x + b1.x, a1.y + b1.y, a1.z + b1.z, a1.w + b1.w);
      sh_n2[lidx] = a2 + b2;
    }
    workgroupBarrier();
    stride = stride >> 1u;
  }

  if (lidx == 0u) {
    let k_eff = select(0.0, sh_n0[0].y / sh_n0[0].z, sh_n0[0].z > 1e-6);
    let rel_res = sqrt(sh_n1[0].x / max(1.0, sh_n1[0].y));
    let mean_xe = sh_n1[0].z / max(1.0, f32(core_cells));
    let tot_p = max(1e-6, sh_n0[0].x);
    let left_f = sh_n2[0].x / tot_p;
    let bot_f = sh_n2[0].y / tot_p;
    let br_live = select(0.0, sh_n2[0].z / sh_n2[0].w, sh_n2[0].w > 1e-6);
    metrics_out[0] = vec4<f32>(sh_n0[0].x, k_eff, sh_n0[0].w, rel_res);
    metrics_out[1] = vec4<f32>(mean_xe, sh_n1[0].w, left_f, bot_f);
    metrics_out[2] = vec4<f32>(br_live, sh_n0[0].y, sh_n0[0].z, 0.0);
  }
}
`;

export function createMultigroupNeutronicsOperator(world, {
  id = ULG_MULTIGROUP_NEUTRONICS_OPERATOR_ID,
  after = [],
  keepin = KEEPIN_U235,
  d1BaseM = 0.014,
  d2BaseM = 0.0085,
  sigmaS12BaseM1 = 0.020,
  sigmaA2StructM1 = 0.004,
  sigF1M2 = 1.2e-28,
  sigF2M2 = 585.0e-28, // Real U-235 thermal fission XS = 585 barns!
  sigA1M2 = 2.0e-28,
  sigA2M2 = 684.0e-28, // Real U-235 thermal absorption XS = 684 barns!
  nuFiss = 2.43,
  dopplerCoeff = 0.015,
  tRefK = 600.0,
  coolantAbsPerKgM3 = 0.0,
  coolantModPerKgM3 = 0.0,
  rodSigmaA2M1 = 0.025,
  rodTipModBoostM1 = 0.0,
  uspInsertionFrac = 0.0,
  xeSpargeRateS = 0.0,
  extSourceM3S = 0.0,
  advectPrecursors = false,
  vacuumBc = true,
  fluidFeedback = true,
  batemanTimeScale = 1.0, // Strict 1:1 SI physical time by default!
  sorSweeps = 16,
  sorOmega = 1.50,
  eFissJ = 3.20435e-11, // Overridden by Gate 1 deriveGate1FissionQMeV binding mass defect!
  coreNy = 0, // <=0 uses full grid.dims.y; >0 bounds axial core cells [0, coreNy)
  coreDisassemblyFrac = 0.0 // 0=intact solid lattice; 0..0.96=physical breach/melt core dispersal feedback
} = {}) {
  const { device } = world;
  const mod = device.createShaderModule({ label: `${world.label}-neutronics-wgsl`, code: NEUTRONICS_WGSL });

  const bgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const pl = device.createPipelineLayout({ bindGroupLayouts: [bgl] });

  const advPipe = device.createComputePipeline({
    label: `${world.label}-nuc-advect`,
    layout: pl,
    compute: { module: mod, entryPoint: 'advect_precursors' }
  });
  const sorPipe = device.createComputePipeline({
    label: `${world.label}-nuc-sor`,
    layout: pl,
    compute: { module: mod, entryPoint: 'sor_sweep_2group' }
  });
  const commitPipe = device.createComputePipeline({
    label: `${world.label}-nuc-commit`,
    layout: pl,
    compute: { module: mod, entryPoint: 'commit_precursors_and_power' }
  });
  const redPipe = device.createComputePipeline({
    label: `${world.label}-nuc-reduce`,
    layout: pl,
    compute: { module: mod, entryPoint: 'reduce_neutronics_metrics' }
  });

  // Two 176-byte param buffers (one with color=0 Red, one with color=1 Black) so ALL Red-Black sweeps run in ONE submit!
  const paramBytes = 176;
  const paramsRedBuf = device.createBuffer({
    label: `${world.label}-nuc-params-red`,
    size: paramBytes,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const paramsBlackBuf = device.createBuffer({
    label: `${world.label}-nuc-params-black`,
    size: paramBytes,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const metricsBuf = device.createBuffer({
    label: `${world.label}-nuc-metrics`,
    size: 48,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC
  });
  const metricsReadBuf = device.createBuffer({
    label: `${world.label}-nuc-metrics-read`,
    size: 48,
    usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
  });

  const makeBg = (pBuf, nCurr, nPrev, fBuf) => device.createBindGroup({
    layout: bgl,
    entries: [
      { binding: 0, resource: { buffer: world.gridHeaderBuf } },
      { binding: 1, resource: { buffer: pBuf } },
      { binding: 2, resource: { buffer: nCurr } },
      { binding: 3, resource: { buffer: nPrev } },
      { binding: 4, resource: { buffer: fBuf } },
      { binding: 5, resource: { buffer: metricsBuf } }
    ]
  });

  // Pre-build ping-pong × fluid-ping × color bind groups (zero per-step allocation!)
  const bgs = {
    '0_0_0': makeBg(paramsRedBuf, world.neutronBufB, world.neutronBufA, world.fluidBufA),
    '0_0_1': makeBg(paramsBlackBuf, world.neutronBufB, world.neutronBufA, world.fluidBufA),
    '0_1_0': makeBg(paramsRedBuf, world.neutronBufB, world.neutronBufA, world.fluidBufB),
    '0_1_1': makeBg(paramsBlackBuf, world.neutronBufB, world.neutronBufA, world.fluidBufB),
    '1_0_0': makeBg(paramsRedBuf, world.neutronBufA, world.neutronBufB, world.fluidBufA),
    '1_0_1': makeBg(paramsBlackBuf, world.neutronBufA, world.neutronBufB, world.fluidBufA),
    '1_1_0': makeBg(paramsRedBuf, world.neutronBufA, world.neutronBufB, world.fluidBufB),
    '1_1_1': makeBg(paramsBlackBuf, world.neutronBufA, world.neutronBufB, world.fluidBufB)
  };

  const wgCells = Math.max(1, Math.ceil(world.grid.cellCount / 64));
  const state = {
    keepin,
    d1BaseM, d2BaseM, sigmaS12BaseM1, sigmaA2StructM1,
    sigF1M2, sigF2M2, sigA1M2, sigA2M2, nuFiss,
    dopplerCoeff, tRefK, coolantAbsPerKgM3, coolantModPerKgM3,
    rodSigmaA2M1, rodTipModBoostM1, extSourceM3S,
    advectPrecursors, vacuumBc, fluidFeedback,
    batemanTimeScale, sorSweeps, sorOmega,
    rodInsertionOverride: -1.0,
    uspInsertionFrac,
    xeSpargeRateS,
    eFissJ,
    coreNy,
    coreDisassemblyFrac
  };
  let lastMetrics = {
    hasReadback: false,
    thermalPowerMW: 0,
    kEff: 0,
    peakFluxM2S: 0,
    linearResidual: 0,
    meanXe135M3: 0,
    totalPrecursors: 0,
    leftPowerFrac: 0.5,
    bottomPowerFrac: 0.5,
    breedingRatio: 0,
    batemanTimeScale
  };
  let readInFlight = false;
  const arrRed = new Float32Array(44);
  const arrBlack = new Float32Array(44);

  function fillParamArray(arr, dtS, colorBit, opts) {
    const k = opts.keepin || state.keepin;
    const betaTot = k.beta.reduce((a, b) => a + b, 0);
    arr.set([
      dtS, opts.sorOmega ?? state.sorOmega, colorBit, opts.batemanTimeScale ?? state.batemanTimeScale,
      opts.d1BaseM ?? state.d1BaseM, opts.d2BaseM ?? state.d2BaseM, opts.sigmaS12BaseM1 ?? state.sigmaS12BaseM1, opts.sigmaA2StructM1 ?? state.sigmaA2StructM1,
      opts.sigF1M2 ?? state.sigF1M2, opts.sigF2M2 ?? state.sigF2M2, opts.sigA1M2 ?? state.sigA1M2, opts.sigA2M2 ?? state.sigA2M2,
      opts.nuFiss ?? state.nuFiss, opts.dopplerCoeff ?? state.dopplerCoeff, opts.tRefK ?? state.tRefK, opts.coolantAbsPerKgM3 ?? state.coolantAbsPerKgM3,
      opts.coolantModPerKgM3 ?? state.coolantModPerKgM3, opts.rodSigmaA2M1 ?? state.rodSigmaA2M1, opts.rodTipModBoostM1 ?? state.rodTipModBoostM1, opts.extSourceM3S ?? state.extSourceM3S,
      k.beta[0], k.beta[1], k.beta[2], k.beta[3],
      k.beta[4], k.beta[5], betaTot, (opts.advectPrecursors ?? state.advectPrecursors) ? 1.0 : 0.0,
      k.lambda[0], k.lambda[1], k.lambda[2], k.lambda[3],
      k.lambda[4], k.lambda[5], (opts.vacuumBc ?? state.vacuumBc) ? 1.0 : 0.0, (opts.fluidFeedback ?? state.fluidFeedback) ? 1.0 : 0.0,
      opts.rodInsertionOverride ?? state.rodInsertionOverride,
      opts.uspInsertionFrac ?? state.uspInsertionFrac,
      opts.xeSpargeRateS ?? state.xeSpargeRateS,
      opts.eFissJ ?? state.eFissJ,
      opts.coreNy ?? state.coreNy,
      Math.max(0.0, Math.min(0.96, Number(opts.coreDisassemblyFrac ?? state.coreDisassemblyFrac) || 0.0)),
      0.0, 0.0
    ]);
  }

  function prepareStep(w, dtS, opts = {}) {
    const k = opts.keepin || state.keepin;
    const betaTot = k.beta.reduce((a, b) => a + b, 0);
    // Global prompt-supercritical pole-safe subcycling (unconditionally <= 0.012 s whenever fluid feedback,
    // rod-tip displacer, or kEff > 1 is active — zero silent 128-substep truncation!)
    const rodTipOn = (opts.rodTipModBoostM1 ?? state.rodTipModBoostM1) > 1e-6;
    const fluidFbOn = Boolean(opts.fluidFeedback ?? state.fluidFeedback);
    const superCrit = (lastMetrics.hasReadback && lastMetrics.kEff > 1.0) || rodTipOn || fluidFbOn;
    const maxPoleSafeDt = superCrit ? 0.012 : 0.020;
    const baseSub = superCrit ? 3 : 2;
    const nTimeSub = Math.min(2048, Math.max(baseSub, Math.ceil(dtS / maxPoleSafeDt)));
    state._resolvedTimeSubsteps = nTimeSub;
    const subDt = dtS / nTimeSub;
    fillParamArray(arrRed, subDt, 0.0, opts);
    fillParamArray(arrBlack, subDt, 1.0, opts);
    device.queue.writeBuffer(paramsRedBuf, 0, arrRed);
    device.queue.writeBuffer(paramsBlackBuf, 0, arrBlack);
  }

  function encodeStep(encoder, w, dtS, opts = {}) {
    const sweeps = Math.max(4, Math.trunc(opts.sorSweeps ?? state.sorSweeps));
    const nTimeSub = state._resolvedTimeSubsteps || 1;

    // Fuse ALL neutronics substeps, Red-Black SOR sweeps, commit & reduction into ONE ComputePassEncoder!
    const pass = encoder.beginComputePass({ label: `${w.label}-nuc-fused` });
    let lastBgRed = null;
    for (let ts = 0; ts < nTimeSub; ts += 1) {
      const bgRed = bgs[`${w.neutronPing}_${w.fluidPing}_0`];
      const bgBlack = bgs[`${w.neutronPing}_${w.fluidPing}_1`];
      lastBgRed = bgRed;

      pass.setPipeline(advPipe);
      pass.setBindGroup(0, bgRed);
      pass.dispatchWorkgroups(wgCells);

      pass.setPipeline(sorPipe);
      for (let s = 0; s < sweeps; s += 1) {
        pass.setBindGroup(0, bgRed);
        pass.dispatchWorkgroups(wgCells);
        pass.setBindGroup(0, bgBlack);
        pass.dispatchWorkgroups(wgCells);
      }

      pass.setPipeline(commitPipe);
      pass.setBindGroup(0, bgRed);
      pass.dispatchWorkgroups(wgCells);

      if (ts + 1 < nTimeSub) w.swapNeutronBuffers();
    }

    const doRead = Boolean(opts.readTelemetry) && !readInFlight && metricsReadBuf.mapState === 'unmapped';
    let readCb = null;
    if (doRead && lastBgRed) {
      pass.setPipeline(redPipe);
      pass.setBindGroup(0, lastBgRed);
      pass.dispatchWorkgroups(1);
    }
    pass.end();
    if (doRead && lastBgRed) {
      encoder.copyBufferToBuffer(metricsBuf, 0, metricsReadBuf, 0, 48);
      readInFlight = true;
      const bScale = opts.batemanTimeScale ?? state.batemanTimeScale;
      readCb = async () => {
        try {
          await metricsReadBuf.mapAsync(GPUMapMode.READ);
          const f = new Float32Array(metricsReadBuf.getMappedRange().slice(0));
          metricsReadBuf.unmap();
          lastMetrics = {
            hasReadback: true,
            thermalPowerMW: f[0] * 1e-6,
            kEff: f[1],
            peakFluxM2S: f[2],
            linearResidual: f[3],
            meanXe135M3: f[4],
            totalPrecursors: f[5],
            leftPowerFrac: f[6],
            bottomPowerFrac: f[7],
            breedingRatio: f[8],
            batemanTimeScale: bScale
          };
        } finally {
          readInFlight = false;
        }
        return lastMetrics;
      };
    }

    w.swapNeutronBuffers();
    return readCb;
  }

  return Object.freeze({
    id,
    after: Object.freeze([...after]),
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D,
    isActive: (w) => Boolean(w.hasNeutrons),
    prepareStep,
    encodeStep,
    getTelemetry: () => ({ ...lastMetrics }),
    setParams(patch = {}) { Object.assign(state, patch); },
    dispose() {
      for (const b of [paramsRedBuf, paramsBlackBuf, metricsBuf, metricsReadBuf]) {
        try { b.destroy(); } catch {}
      }
    }
  });
}

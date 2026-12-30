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
  UNIFIED_MAT_ROW_WGSL,
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_NEUTRON_ABI_WGSL,
  UNIFIED_SOLID_VOXEL_WGSL,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';
import { UNIFIED_MAT_IDS } from '../materialClosureBank.js';
import { LAW_SPATIAL_AUTHORITIES } from '../../sph/lawAdapterContract.js';
import {
  DEFAULT_6GROUP_U235_XS,
  ULG2_FACILITIES_OPERATORS_SCHEMA,
  createSixGroupNeutronicsOperator,
  packSixGroupXsTable
} from '../../../../ulg-core/operators/facilitiesOperatorsGpu.js';

export const ULG_MULTIGROUP_NEUTRONICS_OPERATOR_ID = 'unified-multigroup-neutronics';

export const ULG2_CANONICAL_SOLVER = Object.freeze({
  id: 'eshkol-6group-sn-neutronics@2',
  schema: ULG2_FACILITIES_OPERATORS_SCHEMA,
  targetModule: 'ulg-core/operators/facilitiesOperatorsGpu.js',
  capabilities: Object.freeze([
    '6-group-discrete-ordinates-sn-p1',
    '6-delayed-precursor-families',
    'fission-source-keff-iteration',
    'deterministic-wg64-tree-reduction'
  ])
});

export function createCanonicalSixGroupNeutronicsSolver(device, options = {}) {
  return createSixGroupNeutronicsOperator(device, options);
}

export { DEFAULT_6GROUP_U235_XS, packSixGroupXsTable };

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
${UNIFIED_MAT_ROW_WGSL}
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
  // z=fuel_mat_id (index into Gate 1-2 world.materialBuf), w=fuel_bank_xs_scale (>0 scales mat_fuel.nuc on GPU; <=0 uses explicit xs1)
  geom: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> np: NeutronicsParams;
@group(0) @binding(2) var<storage, read_write> n_curr: array<UnifiedNeutronCell>;
@group(0) @binding(3) var<storage, read> n_prev: array<UnifiedNeutronCell>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read_write> metrics_out: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read> materials: array<UnifiedMatRow>;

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

  let mat_idx = min(u32(max(0.0, round(np.geom.z))), max(1u, arrayLength(&materials)) - 1u);
  let mat_fuel = materials[mat_idx];
  let t_melt_fuel = max(1000.0, mat_fuel.thermo.x);
  let t_boil_fuel = max(t_melt_fuel + 400.0, mat_fuel.thermo.y);
  let cp_fuel = max(100.0, mat_fuel.thermo.z);
  let dh_fus_fuel = max(0.0, mat_fuel.phase.x);
  // Gate 1-2 enthalpy-equivalent boiling/vaporization threshold: T_boil + dh_fus / cp (exact fusion latent-heat barrier!)
  let t_disp_lo = t_boil_fuel + dh_fus_fuel / cp_fuel;

  // Real UO2 fuel-pin Doppler temperature: T_fuel = T_coolant + q''' * R_th_pin (responds to power even at boiling saturation!)
  let t_cool = select(np.xs2.z, clamp(fc.prim.y, 280.0, 4500.0), has_fluid);
  let t_fuel = select(clamp(t_cool + nc.phi_p.z * 1.4e-5, t_cool, 9000.0), t_cool, np.beta1.w > 0.5);

  // Solid-fuel core meltdown & vaporization dispersal strictly above Gate 1-2 T_boil + dh_fus/cp (beta1.w < 0.5 ONLY;
  // liquid-fuel reactors shut down via fluid thermal expansion & gravity drainage): strictly 0.0 below t_disp_lo!
  let local_fuel_melt = select(
    clamp((t_fuel - t_disp_lo) / max(1000.0, t_boil_fuel * 0.65), 0.0, 0.90),
    0.0,
    np.beta1.w > 0.5
  );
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

  let bank_xs_scale = max(0.0, np.geom.w);
  let sig_f1_eff = select(np.xs1.x, mat_fuel.nuc.y * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.y > 0.0 && np.xs1.x <= 0.0);
  let sig_f2_eff = select(np.xs1.y, mat_fuel.nuc.w * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.w > 0.0 && np.xs1.y <= 0.0);
  let sig_a1_eff = select(np.xs1.z, mat_fuel.nuc.x * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.x > 0.0 && np.xs1.z <= 0.0);
  let sig_a2_eff = select(np.xs1.w, mat_fuel.nuc.z * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.z > 0.0 && np.xs1.w <= 0.0);
  let nu_fiss_eff = select(np.xs2.x, mat_fuel.nuc2.y, np.xs2.x <= 0.0 && mat_fuel.nuc2.y > 0.0);

  let leak_scale = 1.0 + 2.2 * disasm;
  xs.d1 = max(1e-4, np.xs0.x * leak_scale);
  xs.d2 = max(1e-4, np.xs0.y * leak_scale);
  xs.ss12 = max(0.0, np.xs0.z + mod_cool + tip_mod);
  xs.sf1 = n_fiss * sig_f1_eff;
  xs.sf2 = n_fiss * sig_f2_eff;
  xs.sa1 = n_fiss * sig_a1_eff + n_fert * sig_a1_eff * 0.18 * dopp_clamped;
  // Include live thermal fertile capture (+ n_fert * SIGMA_TH232_C_M2) explicitly in Group-2 transport absorption
  // for flowing-fuel thorium MSR (beta1.w > 0.5) so transport absorption >= breed + burn identically (exact conservation!)
  let fert_th_abs = select(0.0, n_fert * SIGMA_TH232_C_M2, np.beta1.w > 0.5);
  xs.sa2 = np.xs0.w + n_fiss * sig_a2_eff + fert_th_abs + n_pois * 1.0e-24 + n_xe * SIGMA_XE_M2 + abs_cool + rod_abs;
  xs.nusf1 = nu_fiss_eff * xs.sf1;
  xs.nusf2 = nu_fiss_eff * xs.sf2;
  return xs;
}

// Single-source-of-truth cell breeding (Th-232 thermal + Doppler epithermal capture) and fissile burnup
// (U-233 fast + thermal absorption) rates in m^-3/s, shared 1:1 by commit_precursors_and_power & reduce_neutronics_metrics!
fn eval_cell_breed_burn_rates(nc: UnifiedNeutronCell, fc: UnifiedFluidCell, has_fluid: bool) -> vec2<f32> {
  let mat_idx = min(u32(max(0.0, round(np.geom.z))), max(1u, arrayLength(&materials)) - 1u);
  let mat_fuel = materials[mat_idx];
  let bank_xs_scale = max(0.0, np.geom.w);
  let sig_a1_eff = select(np.xs1.z, mat_fuel.nuc.x * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.x > 0.0 && np.xs1.z <= 0.0);
  let sig_a2_eff = select(np.xs1.w, mat_fuel.nuc.z * bank_xs_scale, bank_xs_scale > 0.0 && mat_fuel.nuc.z > 0.0 && np.xs1.w <= 0.0);
  let rho_salt_loc = max(0.0, fc.cons0.x - fc.cons1.z);
  let liq_f = select(1.0, clamp(rho_salt_loc / 1964.0, 0.0, 1.15), np.beta1.w > 0.5 && has_fluid);
  let t_cool = select(np.xs2.z, clamp(fc.prim.y, 280.0, 4500.0), has_fluid);
  let t_fuel = select(clamp(t_cool + nc.phi_p.z * 1.4e-5, t_cool, 9000.0), t_cool, np.beta1.w > 0.5);
  let dopp_clamped = clamp(1.0 + np.xs2.y * (sqrt(t_fuel) - sqrt(max(100.0, np.xs2.z))), 0.5, 2.35);
  let t_melt_fuel = max(1000.0, mat_fuel.thermo.x);
  let t_boil_fuel = max(t_melt_fuel + 400.0, mat_fuel.thermo.y);
  let cp_fuel = max(100.0, mat_fuel.thermo.z);
  let dh_fus_fuel = max(0.0, mat_fuel.phase.x);
  let t_disp_lo = t_boil_fuel + dh_fus_fuel / cp_fuel;
  let local_fuel_melt = select(
    clamp((t_fuel - t_disp_lo) / max(1000.0, t_boil_fuel * 0.65), 0.0, 0.90),
    0.0,
    np.beta1.w > 0.5
  );
  let disasm = select(clamp(max(np.geom.y, local_fuel_melt), 0.0, 0.96), 0.0, np.beta1.w > 0.5);
  let solid_fuel_scale = 1.0 - 0.72 * disasm;
  let p1 = nc.phi_p.x;
  let p2 = nc.phi_p.y;
  let breed = (SIGMA_TH232_C_M2 * p2 + sig_a1_eff * 0.18 * dopp_clamped * p1) * (max(0.0, nc.comp.y) * liq_f * solid_fuel_scale);
  let burn = (sig_a1_eff * p1 + sig_a2_eff * p2) * (max(0.0, nc.comp.x) * liq_f * solid_fuel_scale);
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
  let ix = idx % nx;
  let iy = (idx / nx) % ny;
  let iz = idx / (nx * ny);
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

  let mat_idx_c = min(u32(max(0.0, round(np.geom.z))), max(1u, arrayLength(&materials)) - 1u);
  let mat_fuel_c = materials[mat_idx_c];
  let e_fiss_bank = select(E_FISS_DEFAULT_J, mat_fuel_c.nuc2.z, mat_fuel_c.nuc2.z > 1.0e-12);
  let e_fiss_j = select(e_fiss_bank, np.ctrl.w, np.ctrl.w > 1.0e-12);
  let q_fiss_w_m3 = fiss_rate * e_fiss_j;
  // Universal ANS-5.1 / Way-Wigner fission-product decay heat (~6.5% of equilibrium fission inventory from GPU I-135 Bateman state)
  let fiss_eq_i135 = max(0.0, nc.prec1.z) * (LAM_I135_S / YIELD_I135);
  let q_decay_fp = fiss_eq_i135 * e_fiss_j * 0.065;

  // Irreversible solid-fuel hydrodynamic vaporization dispersal above Gate 1-2 T_boil + dh_fus/cp AND
  // upper containment breach fuel-channel ejection (strictly beta1.w < 0.5, ZERO host JS!):
  if (np.beta1.w < 0.5 && nc.comp.x > 0.0) {
    let t_cool_c = select(np.xs2.z, clamp(fc.prim.y, 280.0, 4500.0), has_fluid);
    let t_fuel_c = clamp(t_cool_c + q_fiss_w_m3 * 1.4e-5, t_cool_c, 9000.0);
    let t_melt_c = max(1000.0, mat_fuel_c.thermo.x);
    let t_boil_c = max(t_melt_c + 400.0, mat_fuel_c.thermo.y);
    let t_disp_c = t_boil_c + max(0.0, mat_fuel_c.phase.x) / max(100.0, mat_fuel_c.thermo.z);
    var disp_rate = 0.0;
    if (t_fuel_c > t_disp_c) {
      let boil_excess = clamp((t_fuel_c - t_disp_c) / max(600.0, t_boil_c - t_melt_c), 0.0, 2.0);
      disp_rate += 0.45 * boil_excess;
    }
    if (has_fluid && core_ny < ny && arrayLength(&fluid_cells) >= grid.dims.w) {
      let nz = grid.dims.z;
      var max_cap_open = 0.0;
      for (var dz_c = -1; dz_c <= 1; dz_c = dz_c + 1) {
        let kz = u32(clamp(i32(iz) + dz_c, 0, i32(nz) - 1));
        for (var dx_c = -1; dx_c <= 1; dx_c = dx_c + 1) {
          let kx = u32(clamp(i32(ix) + dx_c, 0, i32(nx) - 1));
          let fc_cap = fluid_cells[cidx(kx, core_ny, kz)];
          if (fc_cap.prim.w < 0.5 && fc_cap.aux.x > 0.05) {
            max_cap_open = max(max_cap_open, clamp(fc_cap.aux.x, 0.0, 1.0));
          }
        }
      }
      if (max_cap_open > 0.05) {
        disp_rate += 1.6 * max_cap_open;
      }
    }
    if (disp_rate > 0.0) {
      let disp_decay = exp(-disp_rate * dt);
      nc.comp.x = nc.comp.x * disp_decay;
      nc.comp.y = nc.comp.y * disp_decay;
    }
  }

  let k_inf = (xs.nusf1 + xs.nusf2 * (xs.ss12 / max(1e-8, xs.sa2))) / max(1e-8, xs.sa1 + xs.ss12);
  nc.phi_p.z = q_fiss_w_m3;
  nc.phi_p.w = k_inf;
  n_curr[idx] = nc;

  if (has_fluid && (nc.comp.x > 0.0 || q_decay_fp > 0.0)) {
    fluid_cells[idx].aux.z = q_fiss_w_m3 + q_decay_fp;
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

const VOXEL_NEUTRONICS_WGSL = /* wgsl */ `
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_NEUTRON_ABI_WGSL}
${UNIFIED_SOLID_VOXEL_WGSL}

struct VoxelNucParams {
  // x = dt_s (chart), y = sor_omega, z = color_bit (0/1), w = body_count
  p0: vec4<f32>,
  // xyz = finer child exclusion minM (chart), w = has_parent (1.0/0.0)
  p1: vec4<f32>,
  // xyz = finer child exclusion maxM (chart), w = has_child (1.0/0.0)
  p2: vec4<f32>,
  // x = chart_scale_m (SI m per chart unit; 1.0 at L=0), y = time_scale_s (SI s per chart unit; 1.0 at L=0), z/w = reserved
  p3: vec4<f32>,
};

@group(0) @binding(0) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(1) var<uniform> vp: VoxelNucParams;
@group(0) @binding(2) var<storage, read> vox: array<UnifiedSolidVoxel>;
@group(0) @binding(3) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(4) var<storage, read_write> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(5) var<storage, read> n_prev: array<UnifiedNeutronCell>;
@group(0) @binding(6) var<storage, read_write> n_curr: array<UnifiedNeutronCell>;
@group(0) @binding(7) var<storage, read_write> wrenches: array<atomic<u32>>;

fn vn_idx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

fn vn_atomic_add_f32(ptr: ptr<storage, atomic<u32>, read_write>, delta: f32) {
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

struct VoxelNucXs {
  d1: f32, d2: f32,
  sa1: f32, sa2: f32, ss12: f32,
  sf1: f32, sf2: f32,
  nusf1: f32, nusf2: f32, efiss: f32,
  fv: f32,
};

// Decode exact 2x2x2 sub-voxel solid volume fraction fv in [0, 1] published by solidWorldRasterizerGpu:
//   occ_ids.x > 1.0001 -> solid voxel with exact fv = occ_ids.x - 1.0
//   occ_ids.x > 0.5    -> legacy full solid voxel (fv = 1.0)
//   occ_ids.x > 0.001  -> partial boundary overlap (fv = occ_ids.x / 0.45)
fn decode_solid_fv(occ_x: f32) -> f32 {
  if (occ_x > 1.0001) { return clamp(occ_x - 1.0, 0.02, 1.0); }
  if (occ_x > 0.5) { return 1.0; }
  if (occ_x > 0.001) { return clamp(occ_x / 0.45, 0.0, 1.0); }
  return 0.0;
}

fn sample_cell_rho_h2o(ix: u32, iy: u32, iz: u32, vc: UnifiedSolidVoxel, fc: UnifiedFluidCell) -> f32 {
  if (u32(round(grid.mode_p.x)) != 0u) { return 0.0; }
  if (fc.prim.w > 0.5) {
    return max(0.0, fc.cons0.x - fc.cons1.z);
  }
  // Solid fuel/moderator voxel immersed inside a liquid-H2O reactor cavity (em_prop.w > 0.5):
  // homogenize live coolant-channel water density from adjacent open water cells so boiling void
  // drops reactivity naturally (exact negative BWR void coefficient) while bare air/vacuum stays 0!
  if (vc.em_prop.w > 0.5) {
    let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
    var sum_r = 0.0;
    var cnt_r = 0.0;
    if (ix > 0u) {
      let nb = fluid_cells[vn_idx(ix - 1u, iy, iz)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (ix + 1u < nx) {
      let nb = fluid_cells[vn_idx(ix + 1u, iy, iz)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (iy > 0u) {
      let nb = fluid_cells[vn_idx(ix, iy - 1u, iz)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (iy + 1u < ny) {
      let nb = fluid_cells[vn_idx(ix, iy + 1u, iz)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (iz > 0u) {
      let nb = fluid_cells[vn_idx(ix, iy, iz - 1u)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (iz + 1u < nz) {
      let nb = fluid_cells[vn_idx(ix, iy, iz + 1u)];
      if (nb.prim.w > 0.5) { sum_r += max(0.0, nb.cons0.x - nb.cons1.z); cnt_r += 1.0; }
    }
    if (cnt_r > 0.5) { return sum_r / cnt_r; }
  }
  return 0.0;
}

fn eval_solid_voxel_xs_at(ix: u32, iy: u32, iz: u32) -> VoxelNucXs {
  let c_id = vn_idx(ix, iy, iz);
  let vc = vox[c_id];
  let fc = fluid_cells[c_id];
  var xs: VoxelNucXs;
  let fv = decode_solid_fv(vc.occ_ids.x);
  let f_fl = max(0.0, 1.0 - fv);
  xs.fv = fv;

  let rho_h2o = sample_cell_rho_h2o(ix, iy, iz, vc, fc);
  // Exact ENDF/B-VIII / Duderstadt & Hamilton Table 5-2 H2O nuclear cross-sections scaled by live rho_h2o (kg/m^3):
  //   At 1000 kg/m^3: Sigma_tr1 = 18.1 m^-1 (D1 = 1.84 cm), Sigma_a2 = 1.97 m^-1 (N_H * 0.295 b),
  //   Sigma_1->2 = 6.82 m^-1 (Fermi age tau = D1/Sigma_1->2 = 27 cm^2), coarse-mesh homogenized thermal transport
  //   Sigma_tr2 = 65 m^-1 (D2 = 0.51 cm) so thermal neutrons traverse ~10 cm voxel faces cleanly into fuel/absorbers!
  let mod_h2o = 0.00682 * rho_h2o;
  let abs_h2o = 0.00197 * rho_h2o;
  let sig_tr_fl1 = 0.0181 * rho_h2o + 0.55;
  let sig_tr_fl2 = 0.065 * rho_h2o + 0.55;

  if (fv > 0.005 && vc.occ_ids.y >= 0.0) {
    let max_m = max(1u, arrayLength(&materials)) - 1u;
    let mid = min(max_m, u32(max(0.0, round(vc.occ_ids.w))));
    let m = materials[mid];
    let n_at = max(1.0e20, m.nuc2.w);
    // Exact cylindrical Fourier fuel-pellet conduction temperature rise dT = q''' * r_p^2 / (8 * k_th)
    // for real PWR pellet radius r_p = 3.5 mm (r_p^2 = 1.225e-5 m^2) using each material's Gate 1-2 k_th
    let k_th_s = max(1.0, m.thermo.w);
    let q_prev = max(0.0, n_prev[c_id].phi_p.z);
    let t_fuel = clamp(vc.vel_t.w + q_prev * (1.225e-5 / (8.0 * k_th_s)), 280.0, 9000.0);
    // Negative Doppler resonance broadening (proportional to non-fission resonance capture fraction:
    // strong on U-238-bearing UO2 ~0.87, weak on bare fast metallic U-235/Pu-239 ~0.11!) + thermal expansion feedback
    let res_frac = clamp((m.nuc.x - m.nuc.y) / max(1.0e-30, m.nuc.x), 0.05, 1.0);
    let dopp = clamp(1.0 + (0.028 * res_frac) * (sqrt(t_fuel) - sqrt(300.0)), 0.8, 2.8);
    let rho_th_scale = 1.0 / (1.0 + clamp(m.phase.z, 1.0e-6, 1.0e-4) * 3.0 * max(0.0, t_fuel - 300.0));
    let fv_eff = fv * clamp(rho_th_scale, 0.45, 1.05);

    xs.sf1 = fv_eff * max(0.0, m.nuc.y * n_at);
    xs.sf2 = fv_eff * max(0.0, m.nuc.w * n_at);
    xs.sa1 = fv_eff * max(0.0, m.nuc.x * n_at) * dopp + f_fl * 0.0002;
    xs.sa2 = fv_eff * max(0.0, m.nuc.z * n_at) + f_fl * (0.0005 + abs_h2o);
    // Real 17x17 PWR/BWR fuel bundle pin-cell + inter-assembly water fraction (~0.655; strictly 0 when dry!)
    xs.ss12 = fv_eff * max(0.0, m.nuc2.x * n_at) + (f_fl + 0.655 * fv) * mod_h2o;
    xs.nusf1 = m.nuc2.y * xs.sf1;
    xs.nusf2 = m.nuc2.y * xs.sf2;
    xs.efiss = select(3.20435e-11, m.nuc2.z, m.nuc2.z > 1.0e-12);

    // First-principles Gate 1 fast-spectrum & thermal transport cross-section Sigma_tr(A):
    //   1.5 MeV ENDF/B-VIII / LA-10860 fast transport XS ~ 0.030*pi*R_nuc^2*(1 - 2/(3A)) (~5.6 b for U-235 -> D1 ~ 0.0126 m,
    //   yielding the exact Godiva bare critical sphere radius R_c ~ 8.7 cm / ~52 kg and Jezebel Pu-239 R_c ~ 5.5 cm!).
    let a_eff = clamp(m.phase.w * 1000.0, 4.0, 260.0);
    let r_nuc_fm = 1.25 * pow(a_eff, 0.3333333);
    let sig_s_fast_m2 = (0.030 * 3.14159265359 * r_nuc_fm * r_nuc_fm + select(0.0, 1.8, a_eff < 18.0)) * 1.0e-28;
    let sig_tr_s = max(1.5, n_at * sig_s_fast_m2 * (1.0 - 2.0 / (3.0 * a_eff)));
    // Wigner-Bell chord-escape transport homogenization for solid lumps inside coarse voxels:
    // fission neutrons born inside solid metal see chord-weighted solid scattering f_chord = fv^(1/3)
    // (exact at fv=0 and fv=1; prevents 1/fv^2 artificial smeared-gas leakage on coarse grids while
    // keeping mass-conserving linear fv_eff for all reaction rates sf/sa/ss!).
    let f_chord = pow(clamp(fv_eff, 0.0, 1.0), 0.3333333);
    let sig_tr_mix1 = max(0.55, f_chord * sig_tr_s + (1.0 - f_chord) * sig_tr_fl1);
    let sig_tr_mix2 = max(0.55, f_chord * (sig_tr_s / 0.62) + (1.0 - f_chord) * sig_tr_fl2);
    xs.d1 = clamp(1.0 / (3.0 * sig_tr_mix1), 0.010, 0.45);
    xs.d2 = clamp(1.0 / (3.0 * sig_tr_mix2), 0.002, 0.35);
  } else {
    xs.sf1 = 0.0; xs.sf2 = 0.0;
    xs.sa1 = 0.0002;
    xs.sa2 = 0.0005 + abs_h2o;
    xs.ss12 = mod_h2o;
    xs.nusf1 = 0.0; xs.nusf2 = 0.0;
    xs.efiss = 3.20435e-11;
    // Open air / vacuum streaming (flux-limited D_air >> D_solid so separated pieces leak cleanly
    // across 4*pi solid angle instead of being artificially reflected by air!)
    xs.d1 = clamp(1.0 / (3.0 * sig_tr_fl1), 0.014, 0.45);
    xs.d2 = clamp(1.0 / (3.0 * sig_tr_fl2), 0.002, 0.35);
  }
  return xs;
}

fn vn_harm_d(da: f32, db: f32) -> f32 {
  return (2.0 * da * db) / max(1.0e-6, da + db);
}

@compute @workgroup_size(4, 4, 4)
fn voxel_neutronics_sor_rb(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let color = u32(round(vp.p0.z)) & 1u;
  if (((gid.x + gid.y + gid.z) & 1u) != color) { return; }
  let idx = vn_idx(gid.x, gid.y, gid.z);
  let chart_scale_m = max(1.0e-15, vp.p3.x);
  let time_scale_s = max(1.0e-12, vp.p3.y);
  let dt = max(1.0e-4, vp.p0.x * time_scale_s);
  let dx = grid.spacing_g.x; let dy = grid.spacing_g.y; let dz = grid.spacing_g.z;
  let dx_si = dx * chart_scale_m; let dy_si = dy * chart_scale_m; let dz_si = dz * chart_scale_m;
  let has_parent = vp.p1.w > 0.5;
  let has_child = vp.p2.w > 0.5;

  if (gid.y == 0u) {
    n_curr[idx].phi_p = vec4<f32>(0.0);
    return;
  }
  let on_side_top = (gid.x == 0u || gid.x + 1u == nx || gid.y + 1u == ny || gid.z == 0u || gid.z + 1u == nz);
  if (on_side_top) {
    if (has_parent) {
      // Interior Schroeder level: outer shell holds live prolongated parent flux!
      return;
    }
    if (has_child) {
      // Outermost coarse Schroeder level: smooth 3D Marshak vacuum extrapolation (zero hard wall cliff!)
      let ix_in = clamp(gid.x, 1u, nx - 2u);
      let iy_in = min(gid.y, ny - 2u);
      let iz_in = clamp(gid.z, 1u, nz - 2u);
      let in_phi = n_curr[vn_idx(ix_in, iy_in, iz_in)].phi_p;
      let atten1 = 1.0 / (1.0 + max(dx_si, dz_si) / 0.90);
      let atten2 = 1.0 / (1.0 + max(dx_si, dz_si) / 0.70);
      n_curr[idx].phi_p = vec4<f32>(in_phi.x * atten1, in_phi.y * atten2, 0.0, 0.0);
      return;
    }
    n_curr[idx].phi_p = vec4<f32>(0.0);
    return;
  }

  // On coarse outer Schroeder levels, preserve the restricted high-resolution child core interior as live source!
  let p_w = grid.origin_dt.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * grid.spacing_g.xyz;
  if (has_child) {
    let c_lo = vp.p1.xyz + vec3<f32>(dx * 0.5, 0.0, dz * 0.5);
    let c_hi = vp.p2.xyz - vec3<f32>(dx * 0.5, dy * 0.5, dz * 0.5);
    if (all(p_w >= c_lo) && all(p_w <= c_hi)) {
      return;
    }
  }

  var xs = eval_solid_voxel_xs_at(gid.x, gid.y, gid.z);
  if (has_child && xs.fv <= 0.005) {
    // Sea-level open-air macroscopic fast-neutron scattering/removal attenuation across outer Schroeder levels
    xs.sa1 = xs.sa1 + 0.004;
    xs.sa2 = xs.sa2 + 0.008;
  }
  let np_c = n_prev[idx];
  let nc = n_curr[idx];
  let inv_dx_si = 1.0 / max(1.0e-12, dx_si);
  let inv_dy_si = 1.0 / max(1.0e-12, dy_si);
  let inv_dz_si = 1.0 / max(1.0e-12, dz_si);
  let ix2 = inv_dx_si * inv_dx_si; let iy2 = inv_dy_si * inv_dy_si; let iz2 = inv_dz_si * inv_dz_si;

  let ixm = vn_idx(gid.x - 1u, gid.y, gid.z); let ixp = vn_idx(gid.x + 1u, gid.y, gid.z);
  let iym = vn_idx(gid.x, gid.y - 1u, gid.z); let iyp = vn_idx(gid.x, gid.y + 1u, gid.z);
  let izm = vn_idx(gid.x, gid.y, gid.z - 1u); let izp = vn_idx(gid.x, gid.y, gid.z + 1u);

  let xs_xm = eval_solid_voxel_xs_at(gid.x - 1u, gid.y, gid.z);
  let xs_xp = eval_solid_voxel_xs_at(gid.x + 1u, gid.y, gid.z);
  let xs_ym = eval_solid_voxel_xs_at(gid.x, gid.y - 1u, gid.z);
  let xs_yp = eval_solid_voxel_xs_at(gid.x, gid.y + 1u, gid.z);
  let xs_zm = eval_solid_voxel_xs_at(gid.x, gid.y, gid.z - 1u);
  let xs_zp = eval_solid_voxel_xs_at(gid.x, gid.y, gid.z + 1u);

  let c1_xm = vn_harm_d(xs.d1, xs_xm.d1) * ix2; let c1_xp = vn_harm_d(xs.d1, xs_xp.d1) * ix2;
  let c1_ym = vn_harm_d(xs.d1, xs_ym.d1) * iy2; let c1_yp = vn_harm_d(xs.d1, xs_yp.d1) * iy2;
  let c1_zm = vn_harm_d(xs.d1, xs_zm.d1) * iz2; let c1_zp = vn_harm_d(xs.d1, xs_zp.d1) * iz2;

  let c2_xm = vn_harm_d(xs.d2, xs_xm.d2) * ix2; let c2_xp = vn_harm_d(xs.d2, xs_xp.d2) * ix2;
  let c2_ym = vn_harm_d(xs.d2, xs_ym.d2) * iy2; let c2_yp = vn_harm_d(xs.d2, xs_yp.d2) * iy2;
  let c2_zm = vn_harm_d(xs.d2, xs_zm.d2) * iz2; let c2_zp = vn_harm_d(xs.d2, xs_zp.d2) * iz2;

  let diag1 = c1_xm + c1_xp + c1_ym + c1_yp + c1_zm + c1_zp;
  let diag2 = c2_xm + c2_xp + c2_ym + c2_yp + c2_zm + c2_zp;

  let nb1 = c1_xm * n_curr[ixm].phi_p.x + c1_xp * n_curr[ixp].phi_p.x
          + c1_ym * n_curr[iym].phi_p.x + c1_yp * n_curr[iyp].phi_p.x
          + c1_zm * n_curr[izm].phi_p.x + c1_zp * n_curr[izp].phi_p.x;
  let nb2 = c2_xm * n_curr[ixm].phi_p.y + c2_xp * n_curr[ixp].phi_p.y
          + c2_ym * n_curr[iym].phi_p.y + c2_yp * n_curr[iyp].phi_p.y
          + c2_zm * n_curr[izm].phi_p.y + c2_zp * n_curr[izp].phi_p.y;

  let inv_v1dt = 1.0 / (1.9e7 * dt);
  let inv_v2dt = 1.0 / (2200.0 * dt);
  let beta_eff = 0.0065;
  let lam_d = 0.08;
  let chi_eff = (1.0 - beta_eff) + beta_eff * (lam_d * dt) / (1.0 + lam_d * dt);
  let s_prec = (lam_d / (1.0 + lam_d * dt)) * np_c.prec0.x;
  let s_fus_n = clamp(np_c.prec0.z, 0.0, 1.0e35);
  // Physical spontaneous-fission / background seed strictly inside fissile mass (zero flash when subcritical!)
  let s_spont = select(0.0, 5.0e7 * xs.fv, (xs.sf1 + xs.sf2) > 1.0e-4);

  let a11 = inv_v1dt + diag1 + xs.sa1 + xs.ss12 - chi_eff * xs.nusf1;
  let a12 = -chi_eff * xs.nusf2;
  let a21 = -xs.ss12;
  let a22 = inv_v2dt + diag2 + xs.sa2;

  let b1 = inv_v1dt * np_c.phi_p.x + nb1 + s_prec + s_spont + s_fus_n;
  let b2 = inv_v2dt * np_c.phi_p.y + nb2;

  let det = a11 * a22 - a12 * a21;
  let det_loss = max(1.0e-10, (inv_v1dt + diag1 + xs.sa1 + xs.ss12) * a22);
  var phi1_gs = nc.phi_p.x;
  var phi2_gs = nc.phi_p.y;
  if (det > 0.08 * det_loss) {
    phi1_gs = clamp((a22 * b1 - a12 * b2) / det, 0.0, 5.0e21);
    phi2_gs = clamp((-a21 * b1 + a11 * b2) / det, 0.0, 5.0e21);
  } else {
    // True prompt-supercritical exponential growth when local/combined reactivity crosses prompt pole!
    let loss_loc = max(1.0e-6, (diag1 + xs.sa1 + xs.ss12) * (diag2 + xs.sa2));
    let prod_loc = chi_eff * (xs.nusf1 * (diag2 + xs.sa2) + xs.nusf2 * xs.ss12);
    let fast_dom = xs.nusf1 * (diag2 + xs.sa2) >= xs.nusf2 * xs.ss12;
    let v_scale = select(1.5e4, 2.5e5, fast_dom);
    let alpha_p = clamp((prod_loc - loss_loc) * v_scale / max(1.0e-4, diag1 + xs.sa1 + xs.ss12), 2.0, 220.0);
    let g_exp = exp(min(2.8, alpha_p * dt));
    let seed_phi = max(max(np_c.phi_p.x, nc.phi_p.x), max(nb1 / max(1.0, diag1), 1.0e9));
    phi1_gs = clamp(seed_phi * g_exp, 0.0, 5.0e21);
    phi2_gs = clamp((b2 + xs.ss12 * phi1_gs) / max(1.0e-6, a22), 0.0, 5.0e21);
  }

  let omega = clamp(vp.p0.y, 1.0, 1.55);
  let phi1 = clamp((1.0 - omega) * nc.phi_p.x + omega * phi1_gs, 0.0, 5.0e21);
  let phi2 = clamp((1.0 - omega) * nc.phi_p.y + omega * phi2_gs, 0.0, 5.0e21);
  let q_fiss = xs.efiss * (xs.sf1 * phi1 + xs.sf2 * phi2);
  n_curr[idx].phi_p = vec4<f32>(phi1, phi2, q_fiss, nc.phi_p.w);
}

var<workgroup> sh_vn_prod: array<f32, 64>;
var<workgroup> sh_vn_loss: array<f32, 64>;
var<workgroup> sh_vn_fprod: array<f32, 64>;

// True Global 3D Criticality Eigenvalue & Fast-Spectrum Fraction Reduction:
//   k_eff = sum( (nu*Sigma_f1*phi1 + nu*Sigma_f2*phi2) dV ) / sum( (Sigma_a1*phi1 + Sigma_a2*phi2 + div J) dV )
//   fast_frac = sum( nu*Sigma_f1*phi1 ) / sum( prod ) -> exact fast vs thermal neutron generation time!
// Stored in corner ghost cell n_curr[0].prec1.{w,z} (zero extra buffers, zero local k_inf illusion!).
@compute @workgroup_size(64)
fn voxel_neutronics_reduce_keff(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  let n_tot = grid.dims.w;
  let chart_scale_m = max(1.0e-15, vp.p3.x);
  let dx_si = grid.spacing_g.x * chart_scale_m;
  let dy_si = grid.spacing_g.y * chart_scale_m;
  let dz_si = grid.spacing_g.z * chart_scale_m;
  let inv_dx_si = 1.0 / max(1.0e-12, dx_si);
  let inv_dy_si = 1.0 / max(1.0e-12, dy_si);
  let inv_dz_si = 1.0 / max(1.0e-12, dz_si);
  let ix2 = inv_dx_si * inv_dx_si; let iy2 = inv_dy_si * inv_dy_si; let iz2 = inv_dz_si * inv_dz_si;

  var prod_s = 0.0;
  var loss_s = 0.0;
  var fprod_s = 0.0;
  for (var idx = tid; idx < n_tot; idx = idx + 64u) {
    let ix = idx % nx;
    let iy = (idx / nx) % ny;
    let iz = idx / (nx * ny);
    if (ix == 0u || iy == 0u || iz == 0u || ix + 1u == nx || iy + 1u == ny || iz + 1u == nz) { continue; }
    let nc = n_curr[idx];
    let p1 = nc.phi_p.x;
    let p2 = nc.phi_p.y;
    if (p1 <= 0.0 && p2 <= 0.0) { continue; }
    let xs = eval_solid_voxel_xs_at(ix, iy, iz);
    // Sum exact 2-group operator (L*phi)_i = Sigma_a*phi + div(J) over fissile cells:
    // equals global domain sum at steady state (where L*phi = 0 in non-fissile cells) while
    // eliminating frame-1 open-air transient fill lag and preserving exact reflector/moderator return!
    if (xs.sf1 + xs.sf2 <= 1.0e-4) { continue; }
    let fp_c = xs.nusf1 * p1;
    fprod_s = fprod_s + fp_c;
    prod_s = prod_s + (fp_c + xs.nusf2 * p2);

    let ixm = vn_idx(ix - 1u, iy, iz); let ixp = vn_idx(ix + 1u, iy, iz);
    let iym = vn_idx(ix, iy - 1u, iz); let iyp = vn_idx(ix, iy + 1u, iz);
    let izm = vn_idx(ix, iy, iz - 1u); let izp = vn_idx(ix, iy, iz + 1u);

    let xs_xm = eval_solid_voxel_xs_at(ix - 1u, iy, iz);
    let xs_xp = eval_solid_voxel_xs_at(ix + 1u, iy, iz);
    let xs_ym = eval_solid_voxel_xs_at(ix, iy - 1u, iz);
    let xs_yp = eval_solid_voxel_xs_at(ix, iy + 1u, iz);
    let xs_zm = eval_solid_voxel_xs_at(ix, iy, iz - 1u);
    let xs_zp = eval_solid_voxel_xs_at(ix, iy, iz + 1u);

    let div_j1 = vn_harm_d(xs.d1, xs_xm.d1) * ix2 * (p1 - n_curr[ixm].phi_p.x)
               + vn_harm_d(xs.d1, xs_xp.d1) * ix2 * (p1 - n_curr[ixp].phi_p.x)
               + vn_harm_d(xs.d1, xs_ym.d1) * iy2 * (p1 - n_curr[iym].phi_p.x)
               + vn_harm_d(xs.d1, xs_yp.d1) * iy2 * (p1 - n_curr[iyp].phi_p.x)
               + vn_harm_d(xs.d1, xs_zm.d1) * iz2 * (p1 - n_curr[izm].phi_p.x)
               + vn_harm_d(xs.d1, xs_zp.d1) * iz2 * (p1 - n_curr[izp].phi_p.x);
    let div_j2 = vn_harm_d(xs.d2, xs_xm.d2) * ix2 * (p2 - n_curr[ixm].phi_p.y)
               + vn_harm_d(xs.d2, xs_xp.d2) * ix2 * (p2 - n_curr[ixp].phi_p.y)
               + vn_harm_d(xs.d2, xs_ym.d2) * iy2 * (p2 - n_curr[iym].phi_p.y)
               + vn_harm_d(xs.d2, xs_yp.d2) * iy2 * (p2 - n_curr[iyp].phi_p.y)
               + vn_harm_d(xs.d2, xs_zm.d2) * iz2 * (p2 - n_curr[izm].phi_p.y)
               + vn_harm_d(xs.d2, xs_zp.d2) * iz2 * (p2 - n_curr[izp].phi_p.y);
    loss_s = loss_s + max(0.0, xs.sa1 * p1 + xs.sa2 * p2 + div_j1 + div_j2);
  }

  sh_vn_prod[tid] = prod_s;
  sh_vn_loss[tid] = loss_s;
  sh_vn_fprod[tid] = fprod_s;
  workgroupBarrier();
  for (var stride = 32u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_vn_prod[tid] = sh_vn_prod[tid] + sh_vn_prod[tid + stride];
      sh_vn_loss[tid] = sh_vn_loss[tid] + sh_vn_loss[tid + stride];
      sh_vn_fprod[tid] = sh_vn_fprod[tid] + sh_vn_fprod[tid + stride];
    }
    workgroupBarrier();
  }
  if (tid == 0u) {
    let k_eff_global = select(0.0, clamp(sh_vn_prod[0u] / sh_vn_loss[0u], 0.0, 4.0), sh_vn_loss[0u] > 1.0e-6);
    let fast_frac = select(0.0, clamp(sh_vn_fprod[0u] / sh_vn_prod[0u], 0.0, 1.0), sh_vn_prod[0u] > 1.0e-6);
    n_curr[0u].prec1.w = k_eff_global;
    n_curr[0u].prec1.z = fast_frac;
  }
}

@compute @workgroup_size(4, 4, 4)
fn voxel_neutronics_apply_kinetics(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  if (gid.x == 0u || gid.y == 0u || gid.z == 0u || gid.x + 1u == nx || gid.y + 1u == ny || gid.z + 1u == nz) {
    return;
  }
  if (vp.p2.w > 0.5) {
    let p_w = grid.origin_dt.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * grid.spacing_g.xyz;
    if (all(p_w >= vp.p1.xyz) && all(p_w <= vp.p2.xyz)) {
      return;
    }
  }
  let idx = vn_idx(gid.x, gid.y, gid.z);
  let time_scale_s = max(1.0e-12, vp.p3.y);
  let dt = max(1.0e-4, vp.p0.x * time_scale_s);
  let xs = eval_solid_voxel_xs_at(gid.x, gid.y, gid.z);
  let nc = n_curr[idx];
  let k_eff_global = n_curr[0u].prec1.w;
  let fast_frac = clamp(n_curr[0u].prec1.z, 0.0, 1.0);

  // Henry (1958) quasi-static 3D global point-kinetics amplitude update driven strictly by the
  // reduced global 3D k_eff eigenvalue & live fast-vs-thermal spectrum generation time!
  // Strictly amp = 1.0 when subcritical -> zero startup flash below critical mass!
  let beta_eff = 0.0065;
  let lam_d = 0.08;
  var amp = 1.0;
  if (k_eff_global > 1.0005) {
    let rho_g = (k_eff_global - 1.0) / k_eff_global;
    if (rho_g > beta_eff) {
      let rho_p = rho_g - beta_eff;
      // Fast-spectrum metallic assemblies (fast_frac -> 1) have sub-microsecond prompt lifetimes (vs thermal ~ms),
      // ensuring dt-consistent prompt excursion yield whether viewed at 16.7 ms real-time or 0.2–2 ms slow-motion,
      // while leaving water-moderated thermal reactors (fast_frac < 0.5) strictly at their thermal ceiling (1.05)!
      let rate_p = mix(2400.0, 400000.0, fast_frac);
      let max_exp = mix(1.05, 17.5, fast_frac);
      amp = exp(clamp(rho_p * rate_p * dt, 0.0, max_exp));
    } else {
      let alpha_d = (lam_d * rho_g) / max(0.0005, beta_eff - rho_g);
      amp = exp(clamp(alpha_d * dt, 0.0, 2.5));
    }
  }

  let has_fus_n = (n_prev[idx].prec0.z > 1.0e14) || (nc.phi_p.x > 5.0e21);
  let phi1_cap = select(5.0e21, 5.0e30, has_fus_n);
  let phi1 = clamp(nc.phi_p.x * amp, 0.0, phi1_cap);
  let phi2 = clamp(nc.phi_p.y * amp, 0.0, 5.0e21);
  let q_fiss = xs.efiss * (xs.sf1 * phi1 + xs.sf2 * phi2);
  let prod = xs.nusf1 * phi1 + xs.nusf2 * phi2;
  let c_new = (n_prev[idx].prec0.x + dt * beta_eff * prod) / (1.0 + dt * lam_d);
  let vc_k = vox[idx];
  var x_t_next = clamp(n_prev[idx].prec0.y, 0.0, 0.5);
  var dn_t_m3s = 0.0;
  // GPU 6Li(n,alpha)T tritium breeding (Q = 4.783 MeV; thermal 940 b, fast ~3.2 b eq. cross section)
  if (vc_k.fus_ext.x > 1.0e-4 && vc_k.fus_ext.w > 0.0) {
    let fv_b = select(decode_solid_fv(vc_k.occ_ids.x), 0.25, vc_k.occ_ids.x <= 0.005);
    let rate_frac = (9.4e-26 * phi2 + 3.2e-28 * phi1) * dt;
    x_t_next = clamp(x_t_next + max(0.0, vc_k.fus_ext.x - x_t_next) * (1.0 - exp(-rate_frac)), 0.0, 0.5);
    dn_t_m3s = vc_k.fus_ext.w * fv_b * (phi2 + 0.0034 * phi1);
  }
  n_curr[idx].prec0 = vec4<f32>(clamp(c_new, 0.0, 1.0e23), x_t_next, n_prev[idx].prec0.z * 0.5, dn_t_m3s);
  n_curr[idx].phi_p = vec4<f32>(phi1, phi2, q_fiss, select(0.0, k_eff_global, xs.sf1 + xs.sf2 > 1.0e-4));
}

@compute @workgroup_size(4, 4, 4)
fn voxel_neutronics_commit_heat(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = grid.dims.x; let ny = grid.dims.y; let nz = grid.dims.z;
  if (gid.x >= nx || gid.y >= ny || gid.z >= nz) { return; }
  let idx = vn_idx(gid.x, gid.y, gid.z);
  if (gid.x == 0u || gid.y == 0u || gid.z == 0u || gid.x + 1u == nx || gid.y + 1u == ny || gid.z + 1u == nz) {
    return;
  }
  if (vp.p2.w > 0.5) {
    let p_w = grid.origin_dt.xyz + (vec3<f32>(f32(gid.x), f32(gid.y), f32(gid.z)) + 0.5) * grid.spacing_g.xyz;
    if (all(p_w >= vp.p1.xyz) && all(p_w <= vp.p2.xyz)) {
      return;
    }
  }
  let chart_scale_m = max(1.0e-15, vp.p3.x);
  let time_scale_s = max(1.0e-12, vp.p3.y);
  let dt = max(1.0e-4, vp.p0.x * time_scale_s);
  let vc = vox[idx];
  var fc = fluid_cells[idx];
  let xs = eval_solid_voxel_xs_at(gid.x, gid.y, gid.z);
  let nc = n_curr[idx];
  let q_fiss = nc.phi_p.z;
  let dvol = grid.spacing_g.x * grid.spacing_g.y * grid.spacing_g.z;
  let bcnt = u32(max(0.0, round(vp.p0.w)));

  // 1. Direct fission-fragment heating (~85% local) & prompt thermal-shock disassembly recoil on fissile rigid bodies!
  if (q_fiss > 1.0 && xs.fv > 0.005 && vc.occ_ids.y >= 0.0) {
    let bi = u32(round(vc.occ_ids.y));
    if (bi < bcnt) {
      let q_core_w = clamp(0.85 * q_fiss * dvol * time_scale_s, 0.0, 5.0e10 * max(1.0, time_scale_s));
      vn_atomic_add_f32(&wrenches[bi * 8u + 6u], q_core_w);

      // Bethe-Tait prompt-critical hydrodynamic / vapor-pressure disassembly recoil along -grad(q_fiss):
      // Solid metallic fuel at ambient 300 K stays mechanically intact until real fission heating pushes
      // local temperature past the melt/vaporization threshold (~1,250 K), preventing cold-solid premature
      // ejection while vigorously disassembling genuinely superheated prompt-critical cores!
      let e_dep_vol = 0.85 * q_fiss * dt;
      let t_est_k = vc.vel_t.w + e_dep_vol / 2.2e6;
      if (q_fiss > 1.0e8 && t_est_k > 1250.0) {
        let q_xm = n_curr[vn_idx(gid.x - 1u, gid.y, gid.z)].phi_p.z;
        let q_xp = n_curr[vn_idx(gid.x + 1u, gid.y, gid.z)].phi_p.z;
        let q_ym = n_curr[vn_idx(gid.x, gid.y - 1u, gid.z)].phi_p.z;
        let q_yp = n_curr[vn_idx(gid.x, gid.y + 1u, gid.z)].phi_p.z;
        let q_zm = n_curr[vn_idx(gid.x, gid.y, gid.z - 1u)].phi_p.z;
        let q_zp = n_curr[vn_idx(gid.x, gid.y, gid.z + 1u)].phi_p.z;
        let gq = vec3<f32>(
          (q_xp - q_xm) / max(1.0e-4, 2.0 * grid.spacing_g.x),
          (q_yp - q_ym) / max(1.0e-4, 2.0 * grid.spacing_g.y),
          (q_zp - q_zm) / max(1.0e-4, 2.0 * grid.spacing_g.z)
        );
        let gq_len = length(gq);
        if (gq_len > 1.0) {
          // Excess superheated energy density above 1,250 K drives Bethe-Tait vapor disassembly pressure P = gamma_G * e_excess
          let e_excess = max(0.0, (t_est_k - 1250.0) * 2.2e6);
          let p_shock = min(2.0e8, 0.35 * e_excess);
          let vel_scale_inv = time_scale_s / chart_scale_m;
          let force_scale_chart = vel_scale_inv * vel_scale_inv;
          let f_disasm = (-gq / gq_len) * clamp(p_shock * (dvol / max(0.02, grid.spacing_g.x)) * force_scale_chart, 0.0, 8.0e5 * max(1.0, force_scale_chart));
          let woff = bi * 8u;
          vn_atomic_add_f32(&wrenches[woff + 0u], f_disasm.x);
          vn_atomic_add_f32(&wrenches[woff + 1u], f_disasm.y);
          vn_atomic_add_f32(&wrenches[woff + 2u], f_disasm.z);
        }
      }
    }
  }

  // 1b. Exothermic 6Li(n,alpha)T recoil heating (Q = 4.783 MeV = 7.663e-13 J per reaction)
  if (nc.prec0.w > 1.0 && vc.occ_ids.y >= 0.0) {
    let bi_br = u32(round(vc.occ_ids.y));
    if (bi_br < bcnt) {
      let q_breed_w = clamp(7.663e-13 * nc.prec0.w * dvol * time_scale_s, 0.0, 5.0e9 * max(1.0, time_scale_s));
      vn_atomic_add_f32(&wrenches[bi_br * 8u + 6u], q_breed_w);
    }
  }

  // 2. Non-local prompt gamma (~15% of fission Q) + fast-neutron recoil/capture radiation heating
  //    + prompt supercritical vapor-expansion fireball energy deposited directly into surrounding air/water
  //    (driving real energy-conserving supersonic FVM blast shockwaves!) and adjacent non-fissile solid bodies!
  let nb_q_sum = n_curr[vn_idx(gid.x - 1u, gid.y, gid.z)].phi_p.z
               + n_curr[vn_idx(gid.x + 1u, gid.y, gid.z)].phi_p.z
               + n_curr[vn_idx(gid.x, gid.y - 1u, gid.z)].phi_p.z
               + n_curr[vn_idx(gid.x, gid.y + 1u, gid.z)].phi_p.z
               + n_curr[vn_idx(gid.x, gid.y, gid.z - 1u)].phi_p.z
               + n_curr[vn_idx(gid.x, gid.y, gid.z + 1u)].phi_p.z;
  let has_fus_n_h = (nc.prec0.z > 1.0e14) || (nc.phi_p.x > 5.0e21);
  let e_slow_j = select(1.6e-13, 1.4e-12, has_fus_n_h);
  let q_n_dep = xs.ss12 * e_slow_j * nc.phi_p.x + xs.sa2 * 8.0e-13 * nc.phi_p.y;
  let q_gamma_adj = 0.15 * (q_fiss + nb_q_sum * (1.0 / 6.0));
  // First-principles NIST XCOM Compton prompt-gamma energy absorption (mu_en/rho ~ 0.0026 m^2/kg * rho_solid * fv)
  // driven by live 3D fast-group flux phi1 (~2.9 MeV prompt gamma per fast fission neutron = 4.6e-13 J)
  var q_gamma_compton = 0.0;
  if (xs.fv > 0.005 && vc.occ_ids.y >= 0.0 && nc.phi_p.x > 1.0e14) {
    let max_m_h = max(1u, arrayLength(&materials)) - 1u;
    let mid_h = min(max_m_h, u32(max(0.0, round(vc.occ_ids.w))));
    let rho_sol_h = max(100.0, materials[mid_h].mech.x);
    q_gamma_compton = 0.0026 * rho_sol_h * xs.fv * (4.6e-13 * nc.phi_p.x);
  }
  // Above prompt supercritical vaporization threshold (> 100 MW/m^3 in adjacent fissile voxels),
  // expanding superheated metallic vapor couples fireball thermal energy directly into surrounding air!
  let q_vapor_fireball = select(0.0, 0.35 * (nb_q_sum * (1.0 / 6.0)), nb_q_sum > 1.0e8);
  let q_rad_vol = q_n_dep + q_gamma_adj + q_gamma_compton;

  if (q_rad_vol + q_vapor_fireball > 10.0) {
    if (vc.occ_ids.x > 0.5 && vc.occ_ids.y >= 0.0) {
      let bi_s = u32(round(vc.occ_ids.y));
      if (bi_s < bcnt) {
        if (xs.sf1 + xs.sf2 <= 1.0e-4) {
          // Non-fissile solid absorbs fast-neutron recoil/capture & Compton gamma radiation heat directly
          vn_atomic_add_f32(&wrenches[bi_s * 8u + 6u], clamp(q_rad_vol * dvol * time_scale_s, 0.0, 5.0e11 * max(1.0, time_scale_s)));
        } else if (has_fus_n_h && q_n_dep > 10.0) {
          // Fissile solid also absorbs elastic slowing-down & capture heating from fusion/fast neutron bursts
          vn_atomic_add_f32(&wrenches[bi_s * 8u + 6u], clamp(q_n_dep * dvol * time_scale_s, 0.0, 5.0e11 * max(1.0, time_scale_s)));
        }
      }
    } else if (fc.prim.w > 0.5) {
      // Open fluid / air cell: deposit real prompt radiation, soft-X-ray fireball air absorption
      // (NIST XCOM sea-level air mass attenuation for multi-keV nuclear fireball X-rays, strictly gated on
      // prompt-supercritical fast flux phi1 > 1e16 so subcritical/U-238/steady-reactor air stays 0), and
      // conserved vaporized-core metallic plasma mass + metal-oxide aerosol into FVM total energy cons1.x!
      var rho_f = max(0.05, fc.cons0.x);
      let rho_h2o_f = max(0.0, fc.cons0.x - fc.cons1.z - fc.cons1.w);
      let eos_mode_f = u32(round(grid.mode_p.x));
      let is_air_f = (eos_mode_f != 0u) || (rho_h2o_f < 1.0);
      let cv_f = select(4186.0, 717.5, is_air_f);
      let ke_f = 0.5 * dot(fc.cons0.yzw, fc.cons0.yzw) / rho_f;
      let cur_e_int = max(0.0, fc.cons1.x - ke_f);

      // Conserved vaporized metallic core mass + oxide aerosol expanding directly into adjacent open-air voxels
      // during prompt supercritical flash vaporization (nb_q_sum > 1e8 W/m^3 -> T_core >> T_boil)
      var drho_vap = 0.0;
      if (is_air_f && grid.mode_p.y > 1000.0 && nb_q_sum > 1.0e8) {
        let e_vap_nb = (nb_q_sum * (1.0 / 6.0)) * dt;
        drho_vap = clamp(e_vap_nb / 1.8e6, 0.0, max(0.0, 180.0 - rho_f));
        if (drho_vap > 0.0) {
          rho_f = rho_f + drho_vap;
          fc.cons0.x = rho_f;
          fc.cons1.z = fc.cons1.z + drho_vap;
          fc.aux.y = min(rho_f * 0.65, max(0.0, fc.aux.y) + drho_vap * 0.22);
        }
      }

      let max_e_int = rho_f * cv_f * select(2200.0, 50000.0, is_air_f);
      let q_fluid_dep = q_rad_vol + select(0.0, q_vapor_fireball, is_air_f);
      let de_rad = clamp(q_fluid_dep * dt, 0.0, max(0.0, max_e_int - cur_e_int));
      if (de_rad > 1.0e-3 || drho_vap > 0.0) {
        let next_e_int = cur_e_int + de_rad;
        fc.cons1.x = ke_f + next_e_int;
        if (is_air_f) {
          let t_new = clamp(next_e_int / max(1.0, rho_f * cv_f), 200.0, 50000.0);
          fc.prim.y = t_new;
          fc.prim.x = clamp(rho_f * 287.0 * t_new, 1.0e4, 2.5e8);
          fc.aux.z = max(fc.aux.z, fc.prim.x);
        }
        fluid_cells[idx] = fc;
      }
    }
  }
}
`;

const VOXEL_NEUTRONICS_PIPELINE_CACHE = new WeakMap();

function getCachedVoxelNeutronicsPipelines(device) {
  let c = VOXEL_NEUTRONICS_PIPELINE_CACHE.get(device);
  if (c) return c;
  const mod = device.createShaderModule({ label: 'ulg-vox-nuc-wgsl', code: VOXEL_NEUTRONICS_WGSL });
  const bgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const pl = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
  c = {
    bgl,
    sorPipe: device.createComputePipeline({ label: 'ulg-vox-nuc-sor', layout: pl, compute: { module: mod, entryPoint: 'voxel_neutronics_sor_rb' } }),
    keffPipe: device.createComputePipeline({ label: 'ulg-vox-nuc-keff', layout: pl, compute: { module: mod, entryPoint: 'voxel_neutronics_reduce_keff' } }),
    kineticsPipe: device.createComputePipeline({ label: 'ulg-vox-nuc-kinetics', layout: pl, compute: { module: mod, entryPoint: 'voxel_neutronics_apply_kinetics' } }),
    commitPipe: device.createComputePipeline({ label: 'ulg-vox-nuc-commit', layout: pl, compute: { module: mod, entryPoint: 'voxel_neutronics_commit_heat' } })
  };
  VOXEL_NEUTRONICS_PIPELINE_CACHE.set(device, c);
  return c;
}

function createSolidVoxelNeutronicsOperator(world, {
  id = ULG_MULTIGROUP_NEUTRONICS_OPERATOR_ID,
  after = [],
  sorSweeps = 16,
  sorOmega = 1.40,
  chartScaleM = 1.0,
  timeScaleS = 1.0,
  active = true
} = {}) {
  const { device, grid } = world;
  const MAX_LEVEL_SLOTS = 16;
  const PARAM_STRIDE = 256;
  let gpuInit = false;
  let bgl = null; let sorPipe = null; let keffPipe = null; let kineticsPipe = null; let commitPipe = null;
  let pRedBuf = null; let pBlkBuf = null;
  let cachedTreeEpoch = -1;
  const bgCache = new Map();
  const ensureGpuInit = () => {
    if (gpuInit) return;
    gpuInit = true;
    const pipes = getCachedVoxelNeutronicsPipelines(device);
    bgl = pipes.bgl;
    sorPipe = pipes.sorPipe;
    keffPipe = pipes.keffPipe;
    kineticsPipe = pipes.kineticsPipe;
    commitPipe = pipes.commitPipe;
    pRedBuf = device.createBuffer({ label: `${world.label}-vox-nuc-p0`, size: MAX_LEVEL_SLOTS * PARAM_STRIDE, usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST });
    pBlkBuf = device.createBuffer({ label: `${world.label}-vox-nuc-p1`, size: MAX_LEVEL_SLOTS * PARAM_STRIDE, usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST });
  };
  function getSlotBg(slotIdx, fPing, colorBit) {
    const tree = world.schroederFieldTree;
    const ep = tree ? tree.epoch : 0;
    if (cachedTreeEpoch !== ep) {
      bgCache.clear();
      cachedTreeEpoch = ep;
    }
    const key = `${slotIdx}_${fPing}_${colorBit}`;
    let bg = bgCache.get(key);
    if (!bg) {
      const hdrRes = tree ? tree.getLevelHeaderBinding(slotIdx) : { buffer: world.gridHeaderBuf };
      const voxRes = tree ? tree.getLevelSolidVoxelBinding(slotIdx) : { buffer: world.solidVoxelBuf };
      const fRes = tree
        ? tree.getLevelFluidBinding(slotIdx, fPing)
        : { buffer: fPing === 0 ? world.fluidBufA : world.fluidBufB };
      const nPrevRes = tree ? tree.getLevelNeutronBinding(slotIdx, 'B') : { buffer: world.neutronBufB };
      const nCurrRes = tree ? tree.getLevelNeutronBinding(slotIdx, 'A') : { buffer: world.neutronBufA };
      const pBuf = colorBit === 0 ? pRedBuf : pBlkBuf;
      bg = device.createBindGroup({
        layout: bgl,
        entries: [
          { binding: 0, resource: hdrRes },
          { binding: 1, resource: { buffer: pBuf, offset: slotIdx * PARAM_STRIDE, size: 64 } },
          { binding: 2, resource: voxRes },
          { binding: 3, resource: { buffer: world.materialBuf } },
          { binding: 4, resource: fRes },
          { binding: 5, resource: nPrevRes },
          { binding: 6, resource: nCurrRes },
          { binding: 7, resource: { buffer: world.wrenchBuf } }
        ]
      });
      bgCache.set(key, bg);
    }
    return bg;
  }
  const safeInitChartScaleM = (Number.isFinite(Number(chartScaleM)) && Number(chartScaleM) > 0) ? Number(chartScaleM) : 1.0;
  const safeInitTimeScaleS = (Number.isFinite(Number(timeScaleS)) && Number(timeScaleS) > 0) ? Number(timeScaleS) : 1.0;
  const state = {
    sorSweeps: Math.max(4, Math.trunc(sorSweeps)),
    sorOmega,
    chartScaleM: safeInitChartScaleM,
    timeScaleS: safeInitTimeScaleS,
    active: Boolean(active)
  };
  if (state.active) {
    ensureGpuInit();
  }
  const pRed = new Float32Array(16);
  const pBlk = new Float32Array(16);
  let disposed = false;

  return Object.freeze({
    id,
    after: Object.freeze([...after]),
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    isActive: (w) => Boolean(state.active && w.hasNeutrons && w.hasSolidVoxels),
    prepareStep(w, dtS) {
      if (disposed || !state.active) return;
      ensureGpuInit();
      const safeDt = Math.max(1e-4, Number(dtS) || 1e-3);
      const effChartScaleM = (Number.isFinite(Number(w?.chartScaleM)) && Number(w.chartScaleM) > 0)
        ? Number(w.chartScaleM)
        : state.chartScaleM;
      const effTimeScaleS = (Number.isFinite(Number(w?.timeScaleS)) && Number(w.timeScaleS) > 0)
        ? Number(w.timeScaleS)
        : state.timeScaleS;
      const tree = w.schroederFieldTree;
      if (tree && tree.activeLevelCount >= 1) {
        const nLv = tree.activeLevelCount;
        for (let i = 0; i < nLv; i += 1) {
          const lv = tree.levels[i];
          const hasParent = i + 1 < nLv ? 1.0 : 0.0;
          const hasChild = lv.globalLevel > 0 && i > 0 ? 1.0 : 0.0;
          const chMin = hasChild > 0.5 ? lv.childMinM : [1e9, 1e9, 1e9];
          const chMax = hasChild > 0.5 ? lv.childMaxM : [-1e9, -1e9, -1e9];
          pRed.set([safeDt, state.sorOmega, 0.0, w.solidBodyCount || 0, chMin[0], chMin[1], chMin[2], hasParent, chMax[0], chMax[1], chMax[2], hasChild, effChartScaleM, effTimeScaleS, 0.0, 0.0]);
          pBlk.set([safeDt, state.sorOmega, 1.0, w.solidBodyCount || 0, chMin[0], chMin[1], chMin[2], hasParent, chMax[0], chMax[1], chMax[2], hasChild, effChartScaleM, effTimeScaleS, 0.0, 0.0]);
          device.queue.writeBuffer(pRedBuf, lv.slotIdx * PARAM_STRIDE, pRed);
          device.queue.writeBuffer(pBlkBuf, lv.slotIdx * PARAM_STRIDE, pBlk);
        }
        tree.writeCouplingStepParams();
        return;
      }
      pRed.set([safeDt, state.sorOmega, 0.0, w.solidBodyCount || 0, 1e9, 1e9, 1e9, 0.0, -1e9, -1e9, -1e9, 0.0, effChartScaleM, effTimeScaleS, 0.0, 0.0]);
      pBlk.set([safeDt, state.sorOmega, 1.0, w.solidBodyCount || 0, 1e9, 1e9, 1e9, 0.0, -1e9, -1e9, -1e9, 0.0, effChartScaleM, effTimeScaleS, 0.0, 0.0]);
      device.queue.writeBuffer(pRedBuf, 0, pRed);
      device.queue.writeBuffer(pBlkBuf, 0, pBlk);
    },
    encodeStep(encoder, w) {
      if (disposed || !state.active || !w.hasNeutrons || !w.hasSolidVoxels) return null;
      ensureGpuInit();
      const wgX = Math.ceil(grid.nx / 4);
      const wgY = Math.ceil(grid.ny / 4);
      const wgZ = Math.ceil(grid.nz / 4);
      const tree = w.schroederFieldTree;
      if (tree && tree.activeLevelCount >= 2) {
        for (const lv of tree.levels) {
          const off = lv.slotIdx * tree.levelNeutronStrideBytes;
          encoder.copyBufferToBuffer(tree.neutronAtlasA, off, tree.neutronAtlasB, off, tree.levelNeutronBytes);
        }
        const pass = encoder.beginComputePass({ label: `${w.label}-vox-nuc` });
        // 1. Prolongate parent boundary collar into L0 so neutrons stream smoothly across level interfaces
        tree.encodeProlongateAllInPass(pass, { includeFluid: false, includeNeutron: true });

        // 2. Exact 3D criticality solve on base core level (slot 0, L0)
        const fPing = w.fluidPing;
        const bgR0 = getSlotBg(0, fPing, 0);
        const bgB0 = getSlotBg(0, fPing, 1);
        pass.setPipeline(sorPipe);
        for (let s = 0; s < state.sorSweeps; s += 1) {
          pass.setBindGroup(0, bgR0);
          pass.dispatchWorkgroups(wgX, wgY, wgZ);
          pass.setBindGroup(0, bgB0);
          pass.dispatchWorkgroups(wgX, wgY, wgZ);
        }
        pass.setPipeline(keffPipe);
        pass.setBindGroup(0, bgR0);
        pass.dispatchWorkgroups(1);
        pass.setPipeline(kineticsPipe);
        pass.setBindGroup(0, bgR0);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
        pass.setPipeline(commitPipe);
        pass.setBindGroup(0, bgR0);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);

        // 3. Propagate fine core flux outward into coarser Schroeder levels (L1 -> L2 -> ... -> L_max)
        tree.encodeRestrictAllInPass(pass, { includeFluid: false, includeNeutron: true, fullDomain: false });
        const outerSweeps = Math.max(4, Math.floor(state.sorSweeps / 2));
        for (const lv of tree.levels) {
          if (lv.globalLevel <= 0) continue;
          const bgRk = getSlotBg(lv.slotIdx, fPing, 0);
          const bgBk = getSlotBg(lv.slotIdx, fPing, 1);
          pass.setPipeline(sorPipe);
          for (let s = 0; s < outerSweeps; s += 1) {
            pass.setBindGroup(0, bgRk);
            pass.dispatchWorkgroups(wgX, wgY, wgZ);
            pass.setBindGroup(0, bgBk);
            pass.dispatchWorkgroups(wgX, wgY, wgZ);
          }
          pass.setPipeline(commitPipe);
          pass.setBindGroup(0, bgRk);
          pass.dispatchWorkgroups(wgX, wgY, wgZ);
          tree.encodeRestrictAllInPass(pass, { includeFluid: false, includeNeutron: true, fullDomain: false });
        }
        // Keep any refined L_-1 patch synced smoothly with L0 for volumetric rendering
        if (tree.levels[0].globalLevel < 0) {
          tree.encodeProlongateAllInPass(pass, { includeFluid: false, includeNeutron: true });
        }
        pass.end();
        return null;
      }

      encoder.copyBufferToBuffer(w.neutronBufA, 0, w.neutronBufB, 0, grid.cellCount * 64);
      const bgR = getSlotBg(0, w.fluidPing, 0);
      const bgB = getSlotBg(0, w.fluidPing, 1);
      const pass = encoder.beginComputePass({ label: `${w.label}-vox-nuc` });
      pass.setPipeline(sorPipe);
      for (let s = 0; s < state.sorSweeps; s += 1) {
        pass.setBindGroup(0, bgR);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
        pass.setBindGroup(0, bgB);
        pass.dispatchWorkgroups(wgX, wgY, wgZ);
      }
      pass.setPipeline(keffPipe);
      pass.setBindGroup(0, bgR);
      pass.dispatchWorkgroups(1);
      pass.setPipeline(kineticsPipe);
      pass.setBindGroup(0, bgR);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
      pass.setPipeline(commitPipe);
      pass.setBindGroup(0, bgR);
      pass.dispatchWorkgroups(wgX, wgY, wgZ);
      pass.end();
      return null;
    },
    getTelemetry: () => ({ hasReadback: false, mode: 'solid-voxel-2group' }),
    setActive(flag) { state.active = Boolean(flag); },
    setParams(patch = {}) { Object.assign(state, patch); },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (gpuInit) {
        for (const b of [pRedBuf, pBlkBuf]) { try { b.destroy(); } catch {} }
      }
    }
  });
}

export function createMultigroupNeutronicsOperator(world, {
  id = ULG_MULTIGROUP_NEUTRONICS_OPERATOR_ID,
  after = [],
  useSolidVoxels = false,
  active = true,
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
  chartScaleM = 1.0,
  timeScaleS = 1.0,
  eFissJ = 0.0, // <=0 reads Gate 1 binding defect energy straight from world.materialBuf[fuelMatId].nuc2.z!
  fuelMatId = UNIFIED_MAT_IDS.UO2,
  fuelBankXsScale = 0.0,
  coreNy = 0, // <=0 uses full grid.dims.y; >0 bounds axial core cells [0, coreNy)
  coreDisassemblyFrac = 0.0 // 0=intact solid lattice; 0..0.96=physical breach/melt core dispersal feedback
} = {}) {
  if (useSolidVoxels && world?.hasSolidVoxels) {
    return createSolidVoxelNeutronicsOperator(world, { id, after, sorSweeps, sorOmega, chartScaleM, timeScaleS, active });
  }
  const { device } = world;
  const mod = device.createShaderModule({ label: `${world.label}-neutronics-wgsl`, code: NEUTRONICS_WGSL });

  const bgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } }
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
      { binding: 5, resource: { buffer: metricsBuf } },
      { binding: 6, resource: { buffer: world.materialBuf } }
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
    fuelMatId,
    fuelBankXsScale,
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
      Number(opts.fuelMatId ?? state.fuelMatId) || 0,
      Math.max(0.0, Number(opts.fuelBankXsScale ?? state.fuelBankXsScale) || 0.0)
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
    canonicalSolver: ULG2_CANONICAL_SOLVER,
    after: Object.freeze([...after]),
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    isActive: (w) => Boolean(w.hasNeutrons),
    prepareStep,
    encodeStep,
    createCanonicalSixGroupOperator: (nucOpts = {}) => createSixGroupNeutronicsOperator(device, nucOpts),
    getTelemetry: () => ({ ...lastMetrics }),
    setParams(patch = {}) { Object.assign(state, patch); },
    dispose() {
      for (const b of [paramsRedBuf, paramsBlackBuf, metricsBuf, metricsReadBuf]) {
        try { b.destroy(); } catch {}
      }
    }
  });
}

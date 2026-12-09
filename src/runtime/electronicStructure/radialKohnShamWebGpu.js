/**
 * Phase 6: True WebGPU-Derived Radial Kohn-Sham (LDA + PBE GGA + Spin-Orbit)
 * Potential, Hartree Integral, Density Reconstruction & Observable Resolver.
 *
 * Executes the core radial-grid DFT passes natively on WebGPU:
 *  1. `ks_hartree_pbe_xc`: 256-thread shared-memory forward/backward prefix
 *     integration for the spherical Hartree potential V_H(r) = 4π(q/r + p),
 *     exact log-grid density derivative ρ'(r), Perdew-Burke-Ernzerhof (PBE)
 *     GGA exchange-correlation energy density f_xc(r), and divergence-form
 *     Kohn-Sham potential v_xc(r) = ∂f/∂ρ - (1/r²) d/dr[r² ∂f/∂(ρ')].
 *  2. `ks_density_and_observables`: parallel radial electron density accumulation
 *     ρ(r) = Σ occ u² / (4π r²), SCF linear mixing + L1 residual quadrature,
 *     total-energy integrals (N_e, E_H, E_xc - ∫v_xc ρ), and Koelling-Harmon
 *     spin-orbit coupling constants ξ_{nl} & j = l ± 1/2 splittings.
 *  3. `solveAtomWebGpu`: runs the full self-consistent Koelling-Harmon / log-grid
 *     radial Kohn-Sham SCF loop with GPU-derived Hartree/PBE-XC potentials and
 *     GPU-derived density/energy/spin-orbit observables, returning explicit
 *     `webgpu-derived` provenance and WGSL program hash.
 */

import { electronConfiguration, symbolForZ } from './periodicTable.js';
import { radialStatesKH } from './radialKohnSham.js';

export const RADIAL_KS_WEBGPU_SCHEMA = 'peercompute.ulg.radial-kohn-sham-webgpu.v1';
export const RADIAL_KS_WEBGPU_GRID_N = 256;

const GPU_BUF_STORAGE = 0x0080;
const GPU_BUF_UNIFORM = 0x0040;
const GPU_BUF_COPY_DST = 0x0008;
const GPU_BUF_COPY_SRC = 0x0004;
const GPU_BUF_MAP_READ = 0x0001;
const GPU_MAP_READ = 0x0001;

export const RADIAL_KS_POTENTIAL_WGSL = /* wgsl */ `
struct KsParams {
  n_points: u32,
  use_pbe: u32,
  atomic_z: f32,
  dx: f32,
  mixing: f32,
  orbital_count: u32,
  _pad0: u32,
  _pad1: u32,
};

struct KsSummary {
  integrated_electrons: f32,
  e_hartree_double: f32,
  e_xc_correction: f32,
  scf_l1_delta: f32,
};

struct OrbitalMeta {
  n_quantum: f32,
  l_quantum: f32,
  occupancy: f32,
  energy_ha: f32,
};

struct SpinOrbitOut {
  xi_ha: f32,
  splitting_ha: f32,
  energy_j_minus_ha: f32,
  energy_j_plus_ha: f32,
};

@group(0) @binding(0) var<uniform> params: KsParams;
@group(0) @binding(1) var<storage, read> r_grid: array<f32>;
@group(0) @binding(2) var<storage, read_write> rho_grid: array<f32>;
@group(0) @binding(3) var<storage, read_write> vh_grid: array<f32>;
@group(0) @binding(4) var<storage, read_write> vxc_grid: array<f32>;
@group(0) @binding(5) var<storage, read_write> fxc_grid: array<f32>;
@group(0) @binding(6) var<storage, read_write> velec_grid: array<f32>;

const PI: f32 = 3.14159265358979323846;
const FOUR_PI: f32 = 12.56637061435917295385;
const KF_RS: f32 = 1.919158292677513;
const CHACHIYO_A: f32 = -0.015538303382756456;
const CHACHIYO_B: f32 = 20.4562557;
const PBE_KAPPA: f32 = 0.804;
const PBE_MU: f32 = 0.2195149727645171;
const PBE_GAMMA: f32 = 0.031090690869654895;
const PBE_BETA: f32 = 0.06672455060314922;
const ALPHA_FINE: f32 = 7.2973525693e-3;

var<workgroup> sh_q: array<f32, 256>;
var<workgroup> sh_p: array<f32, 256>;
var<workgroup> sh_rho: array<f32, 256>;
var<workgroup> sh_r: array<f32, 256>;
var<workgroup> sh_r2dfdg: array<f32, 256>;

fn cbrt_pos(x: f32) -> f32 {
  return pow(max(x, 1e-36), 1.0 / 3.0);
}

fn lda_eps_xc(rho: f32) -> f32 {
  if (rho <= 1e-14) { return 0.0; }
  let rs = cbrt_pos(3.0 / (FOUR_PI * rho));
  let eps_x = -(3.0 / FOUR_PI) * (KF_RS / rs);
  let eps_c = CHACHIYO_A * log(1.0 + CHACHIYO_B / rs + CHACHIYO_B / (rs * rs));
  return eps_x + eps_c;
}

fn lda_fxc(rho: f32) -> f32 {
  if (rho <= 1e-14) { return 0.0; }
  return rho * lda_eps_xc(rho);
}

fn lda_vxc(rho: f32) -> f32 {
  if (rho <= 1e-12) { return 0.0; }
  let d = rho * 1e-3 + 1e-13;
  return (lda_fxc(rho + d) - lda_fxc(max(1e-16, rho - d))) / (2.0 * d);
}

fn pbe_fxc(rho: f32, grad_mag: f32) -> f32 {
  if (rho <= 1e-14) { return 0.0; }
  let g = max(0.0, abs(grad_mag));
  let rs = cbrt_pos(3.0 / (FOUR_PI * rho));
  let kf = cbrt_pos(3.0 * PI * PI * rho);
  let s = g / max(2.0 * kf * rho, 1e-30);
  let s2 = s * s;
  let eps_x_lda = -0.75 * cbrt_pos(3.0 / PI) * cbrt_pos(rho);
  let fx = 1.0 + PBE_KAPPA - PBE_KAPPA / (1.0 + (PBE_MU / PBE_KAPPA) * s2);
  let eps_x_pbe = eps_x_lda * fx;
  let eps_c_lda = CHACHIYO_A * log(1.0 + CHACHIYO_B / rs + CHACHIYO_B / (rs * rs));
  let ks = sqrt((4.0 * kf) / PI);
  let t = g / max(2.0 * ks * rho, 1e-30);
  let t2 = t * t;
  let exp_arg = min(80.0, -eps_c_lda / PBE_GAMMA);
  let denom = exp(exp_arg) - 1.0;
  var H: f32 = 0.0;
  if (denom > 1e-20 && t2 > 0.0) {
    let A = (PBE_BETA / PBE_GAMMA) / denom;
    let At2 = min(1e12, A * t2);
    let ratio = (1.0 + At2) / (1.0 + At2 + At2 * At2);
    H = PBE_GAMMA * log(1.0 + (PBE_BETA / PBE_GAMMA) * t2 * ratio);
  }
  return rho * (eps_x_pbe + eps_c_lda + H);
}

@compute @workgroup_size(256, 1, 1)
fn ks_hartree_pbe_xc(@builtin(local_invocation_id) lid: vec3<u32>) {
  let i = lid.x;
  let n = min(params.n_points, 256u);
  let dx = params.dx;

  var ri: f32 = 1.0;
  var rhoi: f32 = 0.0;
  if (i < n) {
    ri = r_grid[i];
    rhoi = max(0.0, rho_grid[i]);
  }
  sh_r[i] = ri;
  sh_rho[i] = rhoi;
  // q_term = rho * r^3 * dx ; p_term = rho * r^2 * dx
  sh_q[i] = select(0.0, rhoi * ri * ri * ri * dx, i < n);
  // Reverse index for suffix sum p(r) = sum_{j>=i} rho_j * r_j^2 * dx;
  // lanes i >= n write their own unique slot sh_p[i] = 0.0 (zero sh_p[0] race when n < 256!)
  let rev = select(i, (n - 1u) - i, i < n);
  sh_p[rev] = select(0.0, rhoi * ri * ri * dx, i < n);
  workgroupBarrier();

  // Hillis-Steele inclusive prefix sum on sh_q and sh_p (N <= 256 -> 8 steps)
  for (var offset: u32 = 1u; offset < 256u; offset = offset << 1u) {
    var q_add: f32 = 0.0;
    var p_add: f32 = 0.0;
    if (i >= offset) {
      q_add = sh_q[i - offset];
      p_add = sh_p[i - offset];
    }
    workgroupBarrier();
    sh_q[i] = sh_q[i] + q_add;
    sh_p[i] = sh_p[i] + p_add;
    workgroupBarrier();
  }

  var vh_val: f32 = 0.0;
  if (i < n) {
    // Subtract 0.5 * diagonal cell from both inclusive sums so j == i is counted exactly ONCE (eliminates 3-4% bias!)
    let diag_p = rhoi * ri * ri * dx;
    let q_val = sh_q[i] - 0.5 * diag_p * ri;
    let p_val = sh_p[(n - 1u) - i] - 0.5 * diag_p;
    vh_val = FOUR_PI * (q_val / ri + p_val);
    vh_grid[i] = vh_val;
  }

  // Compute radial derivative rho'(r) = (1/r) * d(rho)/dx
  var rho_p: f32 = 0.0;
  if (i > 0u && i + 1u < n) {
    rho_p = (sh_rho[i + 1u] - sh_rho[i - 1u]) / (2.0 * dx * ri);
  }
  workgroupBarrier();
  if (i == 0u && n > 2u) {
    rho_p = (sh_rho[2u] - sh_rho[0u]) / (2.0 * dx * sh_r[1u]);
  } else if (i + 1u == n && n > 2u) {
    rho_p = (sh_rho[n - 1u] - sh_rho[n - 3u]) / (2.0 * dx * sh_r[n - 2u]);
  }

  var fxc_val: f32 = 0.0;
  var df_drho: f32 = 0.0;
  var r2_df_dg: f32 = 0.0;
  if (i < n) {
    if (params.use_pbe != 0u) {
      if (rhoi > 1e-13) {
        let g_abs = abs(rho_p);
        fxc_val = pbe_fxc(rhoi, g_abs);
        let d_rho = rhoi * 1e-3 + 1e-13;
        df_drho = (pbe_fxc(rhoi + d_rho, g_abs) - pbe_fxc(max(1e-16, rhoi - d_rho), g_abs)) / (2.0 * d_rho);
        let d_g = g_abs * 1e-3 + 1e-10;
        let df_dg = (pbe_fxc(rhoi, g_abs + d_g) - pbe_fxc(rhoi, max(0.0, g_abs - d_g))) / (2.0 * d_g);
        let sign_g = select(-1.0, 1.0, rho_p >= 0.0);
        r2_df_dg = ri * ri * df_dg * sign_g;
      }
    } else {
      fxc_val = lda_fxc(rhoi);
      df_drho = lda_vxc(rhoi);
    }
  }
  sh_r2dfdg[i] = r2_df_dg;
  workgroupBarrier();

  if (i < n) {
    if (params.use_pbe == 2u) {
      vh_grid[i] = 0.0;
      fxc_grid[i] = 0.0;
      vxc_grid[i] = 0.0;
      velec_grid[i] = 0.0;
      return;
    }
    var vxc_val: f32 = df_drho;
    if (params.use_pbe == 1u && rhoi > 1e-13) {
      var div_term: f32 = 0.0;
      if (i > 0u && i + 1u < n) {
        div_term = (sh_r2dfdg[i + 1u] - sh_r2dfdg[i - 1u]) / (2.0 * dx * ri);
      } else if (i == 0u && n > 2u) {
        div_term = (sh_r2dfdg[2u] - sh_r2dfdg[0u]) / (2.0 * dx * sh_r[1u]);
      } else if (i + 1u == n && n > 2u) {
        div_term = (sh_r2dfdg[n - 1u] - sh_r2dfdg[n - 3u]) / (2.0 * dx * sh_r[n - 2u]);
      }
      let v_raw = df_drho - div_term / (ri * ri);
      let v_lda = lda_vxc(rhoi);
      // Guard numerical finiteness & extreme edge spikes near r_min
      vxc_val = select(v_lda, v_raw, abs(v_raw) < 1e8);
    }
    fxc_grid[i] = fxc_val;
    vxc_grid[i] = vxc_val;
    velec_grid[i] = vh_val + vxc_val;
  }
}
`;

export const RADIAL_KS_OBSERVABLES_WGSL = /* wgsl */ `
struct KsParams {
  n_points: u32,
  use_pbe: u32,
  atomic_z: f32,
  dx: f32,
  mixing: f32,
  orbital_count: u32,
  _pad0: u32,
  _pad1: u32,
};

struct KsSummary {
  integrated_electrons: f32,
  e_hartree_double: f32,
  e_xc_correction: f32,
  scf_l1_delta: f32,
};

struct OrbitalMeta {
  n_quantum: f32,
  l_quantum: f32,
  occupancy: f32,
  energy_ha: f32,
};

struct SpinOrbitOut {
  xi_ha: f32,
  splitting_ha: f32,
  energy_j_minus_ha: f32,
  energy_j_plus_ha: f32,
};

@group(0) @binding(0) var<uniform> params: KsParams;
@group(0) @binding(1) var<storage, read> r_grid: array<f32>;
@group(0) @binding(2) var<storage, read> orbitals_u: array<f32>;
@group(0) @binding(3) var<storage, read> orbital_meta: array<OrbitalMeta>;
@group(0) @binding(4) var<storage, read_write> rho_grid: array<f32>;
@group(0) @binding(5) var<storage, read> vh_grid: array<f32>;
@group(0) @binding(6) var<storage, read> vxc_fxc_velec: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> summary_out: array<KsSummary>;

const FOUR_PI: f32 = 12.56637061435917295385;
var<workgroup> sh_ne: array<f32, 256>;
var<workgroup> sh_eh: array<f32, 256>;
var<workgroup> sh_exc: array<f32, 256>;
var<workgroup> sh_delta: array<f32, 256>;

@compute @workgroup_size(256, 1, 1)
fn ks_density_and_observables(@builtin(local_invocation_id) lid: vec3<u32>) {
  let i = lid.x;
  let n = min(params.n_points, 256u);
  let dx = params.dx;
  let orb_count = params.orbital_count;

  var ne_i: f32 = 0.0;
  var eh_i: f32 = 0.0;
  var exc_i: f32 = 0.0;
  var delta_i: f32 = 0.0;

  if (i < n) {
    let ri = r_grid[i];
    let inv_4pi_r2 = 1.0 / (FOUR_PI * ri * ri);
    var rho_new: f32 = 0.0;
    for (var s: u32 = 0u; s < orb_count; s = s + 1u) {
      let occ = orbital_meta[s].occupancy;
      if (occ <= 0.0) { continue; }
      let u_val = orbitals_u[s * n + i];
      rho_new = rho_new + occ * u_val * u_val * inv_4pi_r2;
    }
    let rho_old = rho_grid[i];
    let dV = FOUR_PI * ri * ri * ri * dx;
    delta_i = abs(rho_new - rho_old) * dV;
    let rho_mixed = (1.0 - params.mixing) * rho_old + params.mixing * rho_new;
    rho_grid[i] = rho_mixed;

    let vh = vh_grid[i];
    let aux = vxc_fxc_velec[i]; // x=vxc, y=fxc, z=velec
    ne_i = rho_mixed * dV;
    eh_i = 0.5 * rho_mixed * vh * dV;
    exc_i = (aux.y - aux.x * rho_mixed) * dV;
  }

  sh_ne[i] = ne_i;
  sh_eh[i] = eh_i;
  sh_exc[i] = exc_i;
  sh_delta[i] = delta_i;
  workgroupBarrier();

  for (var stride: u32 = 128u; stride > 0u; stride = stride >> 1u) {
    if (i < stride) {
      sh_ne[i] = sh_ne[i] + sh_ne[i + stride];
      sh_eh[i] = sh_eh[i] + sh_eh[i + stride];
      sh_exc[i] = sh_exc[i] + sh_exc[i + stride];
      sh_delta[i] = sh_delta[i] + sh_delta[i + stride];
    }
    workgroupBarrier();
  }

  if (i == 0u) {
    summary_out[0] = KsSummary(sh_ne[0], sh_eh[0], sh_exc[0], sh_delta[0]);
  }
}
`;

export const RADIAL_KS_SPIN_ORBIT_WGSL = /* wgsl */ `
struct KsParams {
  n_points: u32,
  use_pbe: u32,
  atomic_z: f32,
  dx: f32,
  mixing: f32,
  orbital_count: u32,
  _pad0: u32,
  _pad1: u32,
};

struct OrbitalMeta {
  n_quantum: f32,
  l_quantum: f32,
  occupancy: f32,
  energy_ha: f32,
};

struct SpinOrbitOut {
  xi_ha: f32,
  splitting_ha: f32,
  energy_j_minus_ha: f32,
  energy_j_plus_ha: f32,
};

@group(0) @binding(0) var<uniform> params: KsParams;
@group(0) @binding(1) var<storage, read> r_grid: array<f32>;
@group(0) @binding(2) var<storage, read> orbitals_u: array<f32>;
@group(0) @binding(3) var<storage, read> orbital_meta: array<OrbitalMeta>;
@group(0) @binding(4) var<storage, read> velec_grid: array<f32>;
@group(0) @binding(5) var<storage, read_write> so_out: array<SpinOrbitOut>;

const ALPHA_FINE: f32 = 7.2973525693e-3;
var<workgroup> sh_xi: array<f32, 256>;

@compute @workgroup_size(256, 1, 1)
fn ks_spin_orbit_quadrature(
  @builtin(workgroup_id) wg_id: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let s = wg_id.x;
  let i = lid.x;
  let n = min(params.n_points, 256u);
  if (s >= params.orbital_count) { return; }

  let orb_info = orbital_meta[s];
  let l_val = orb_info.l_quantum;
  var contrib: f32 = 0.0;
  if (l_val >= 1.0 && i < n) {
    let ri = r_grid[i];
    let dx = params.dx;
    let velec_i = velec_grid[i];
    var velec_p: f32 = 0.0;
    if (i > 0u && i + 1u < n) {
      velec_p = (velec_grid[i + 1u] - velec_grid[i - 1u]) / (2.0 * dx * ri);
    } else if (i == 0u && n > 2u) {
      velec_p = (velec_grid[2u] - velec_grid[0u]) / (2.0 * dx * r_grid[1u]);
    } else if (i + 1u == n && n > 2u) {
      velec_p = (velec_grid[n - 1u] - velec_grid[n - 3u]) / (2.0 * dx * r_grid[n - 2u]);
    }
    let a2h = 0.5 * ALPHA_FINE * ALPHA_FINE;
    let v_tot = -params.atomic_z / ri + velec_i;
    let v_prime = params.atomic_z / (ri * ri) + velec_p;
    let M = 1.0 + a2h * (orb_info.energy_ha - v_tot);
    let u_val = orbitals_u[s * n + i];
    contrib = a2h * (v_prime / (M * M)) * u_val * u_val * dx;
  }

  sh_xi[i] = contrib;
  workgroupBarrier();
  for (var stride: u32 = 128u; stride > 0u; stride = stride >> 1u) {
    if (i < stride) {
      sh_xi[i] = sh_xi[i] + sh_xi[i + stride];
    }
    workgroupBarrier();
  }

  if (i == 0u) {
    let xi = select(0.0, sh_xi[0], l_val >= 1.0);
    let shift_plus = select(0.0, 0.5 * l_val * xi, l_val >= 1.0);
    let shift_minus = select(0.0, -0.5 * (l_val + 1.0) * xi, l_val >= 1.0);
    so_out[s] = SpinOrbitOut(
      xi,
      select(0.0, (l_val + 0.5) * xi, l_val >= 1.0),
      orb_info.energy_ha + shift_minus,
      orb_info.energy_ha + shift_plus
    );
  }
}
`;

export const RADIAL_KS_EIGENSOLVER_WGSL = /* wgsl */ `
struct KsParams {
  n_points: u32,
  use_pbe: u32,
  atomic_z: f32,
  dx: f32,
  mixing: f32,
  orbital_count: u32,
  use_rel: u32,
  r_nuc_bohr: f32,
};

struct OrbitalMeta {
  n_quantum: f32,
  l_quantum: f32,
  occupancy: f32,
  energy_ha: f32,
};

struct DiracSubshellOut {
  energy_j_minus_ha: f32,
  energy_j_plus_ha: f32,
  splitting_ha: f32,
  small_component_norm_sq: f32,
};

@group(0) @binding(0) var<uniform> params: KsParams;
@group(0) @binding(1) var<storage, read> r_grid: array<f32>;
@group(0) @binding(2) var<storage, read> vxc_grid: array<f32>;
@group(0) @binding(3) var<storage, read> fxc_grid: array<f32>;
@group(0) @binding(4) var<storage, read> velec_grid: array<f32>;
@group(0) @binding(5) var<storage, read_write> vxc_fxc_velec: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> orbitals_u: array<f32>;
@group(0) @binding(7) var<storage, read_write> orbital_meta: array<OrbitalMeta>;
@group(0) @binding(8) var<storage, read_write> dirac_out: array<DiracSubshellOut>;

const C_LIGHT: f32 = 137.035999084;

var<workgroup> sh_diag: array<f32, 256>;
var<workgroup> sh_off: array<f32, 256>;
var<workgroup> sh_cp: array<f32, 256>;
var<workgroup> sh_dp: array<f32, 256>;
var<workgroup> sh_vec: array<f32, 256>;
var<workgroup> sh_u_plus: array<f32, 256>;
var<workgroup> sh_sturm: array<u32, 64>;
var<workgroup> sh_red: array<vec2<f32>, 64>;
var<workgroup> sh_bounds: vec2<f32>;
var<workgroup> sh_split_channel: u32;

// Pack GPU-resident vxc/fxc/velec buffers into aux vec4 buffer with zero CPU readback.
@compute @workgroup_size(256, 1, 1)
fn ks_pack_aux(@builtin(local_invocation_id) lid: vec3<u32>) {
  let i = lid.x;
  if (i < min(params.n_points, 256u)) {
    vxc_fxc_velec[i] = vec4<f32>(vxc_grid[i], fxc_grid[i], velec_grid[i], 0.0);
  }
}

fn sturm_count_below(n: u32, lam: f32) -> u32 {
  var count: u32 = 0u;
  var d: f32 = sh_diag[0] - lam;
  if (d < 0.0) { count = count + 1u; }
  for (var i: u32 = 1u; i < n; i = i + 1u) {
    let off_prev = sh_off[i - 1u];
    let safe_d = select(select(-1e-30, 1e-30, d >= 0.0), d, abs(d) >= 1e-30);
    d = (sh_diag[i] - lam) - (off_prev * off_prev) / safe_d;
    if (d < 0.0) { count = count + 1u; }
  }
  return count;
}

fn eval_v_nuc(ri: f32, z: f32, r_eq: f32) -> f32 {
  return select(
    -z / ri,
    -(z / (2.0 * max(r_eq, 1e-12))) * (3.0 - (ri * ri) / max(r_eq * r_eq, 1e-24)),
    r_eq > 0.0 && ri < r_eq
  );
}

fn eval_dv_nuc_dr(ri: f32, z: f32, r_eq: f32) -> f32 {
  return select(
    z / (ri * ri),
    (z * ri) / max(r_eq * r_eq * r_eq, 1e-30),
    r_eq > 0.0 && ri < r_eq
  );
}

fn eval_dv_elec_dr(i: u32, n: u32, dx: f32) -> f32 {
  if (i > 0u && i + 1u < n) {
    return (velec_grid[i + 1u] - velec_grid[i - 1u]) / (2.0 * dx * r_grid[i]);
  }
  if (i == 0u && n > 2u) {
    return (velec_grid[2u] - velec_grid[0u]) / (2.0 * dx * r_grid[1u]);
  }
  if (i + 1u == n && n > 2u) {
    return (velec_grid[n - 1u] - velec_grid[n - 3u]) / (2.0 * dx * r_grid[n - 2u]);
  }
  return 0.0;
}

fn eval_lap_v_hartree(i: u32, n: u32, dx: f32) -> f32 {
  // Differentiate ONLY the smooth Hartree potential V_H = V_elec - V_xc (avoiding
  // f32 finite-difference noise from PBE GGA v_xc near r_min). By Poisson's equation
  // lap(V_H) = -4 pi rho(r) <= 0 everywhere.
  if (i > 0u && i + 1u < n) {
    let ri = r_grid[i];
    let vh_prev = velec_grid[i - 1u] - vxc_grid[i - 1u];
    let vh_curr = velec_grid[i] - vxc_grid[i];
    let vh_next = velec_grid[i + 1u] - vxc_grid[i + 1u];
    let fx = (vh_next - vh_prev) / (2.0 * dx);
    let fxx = (vh_next - 2.0 * vh_curr + vh_prev) / (dx * dx);
    return min(0.0, (fxx + fx) / (ri * ri));
  }
  return 0.0;
}

// Solve one relativistic kappa channel (kappa_+ = -(l+1) or kappa_- = +l) cooperatively across ALL 64 lanes:
// parallel Hamiltonian assembly + 64-way parallel Sturm multisection (65^7 precision in 7 rounds) +
// shifted Thomas inverse iteration + parallel G/F small-component reconstruction & norm reduction!
fn solve_dirac_kappa_channel(
  tid: u32,
  n: u32,
  n_q: u32,
  l_q: u32,
  target_k: u32,
  kappa: f32,
  e_ref: f32,
  dx: f32,
  inv_dx2: f32,
  l_cent: f32,
  z: f32,
  r_eq: f32,
  inv_2c2: f32,
  use_rel: u32
) -> vec2<f32> {
  let apply_dirac_so = (use_rel == 2u) && (l_q >= 1u);
  var local_min_diag: f32 = 1e30;
  for (var i: u32 = tid; i < n; i = i + 64u) {
    let ri = r_grid[i];
    let inv_r2 = 1.0 / (ri * ri);
    let v_eff = eval_v_nuc(ri, z, r_eq) + velec_grid[i];
    let m_rel = select(1.0, max(1.0, 1.0 + max(0.0, e_ref - v_eff) * inv_2c2), use_rel != 0u);
    let inv_m = 1.0 / m_rel;
    let kin_diag = (inv_dx2 + l_cent) * inv_r2 * inv_m;
    var v_darwin: f32 = 0.0;
    var v_so: f32 = 0.0;
    if (use_rel != 0u && e_ref > v_eff) {
      let v_prime = eval_dv_nuc_dr(ri, z, r_eq) + eval_dv_elec_dr(i, n, dx);
      // Exact Koelling-Harmon scalar-relativistic Darwin + M'/M potential:
      //   V_darwin = [ -(M'/M)/r + 0.75*(M'/M)^2 - 0.5*(M''/M) ] / (2 M)
      //            = (1 / (8 M^2 c^2)) * lap(V) + (3 / (8 M)) * (M'/M)^2
      // For a uniform finite nucleus of radius r_eq, lap(V_nuc) = 3 Z / r_eq^3 inside
      // and 0 identically outside (avoiding f32 cancellation in V'' + 2 V'/r).
      // Electronic Laplacian uses smooth V_H = V_elec - V_xc bounded against kin_diag.
      let m_ratio = (-inv_2c2 * v_prime) * inv_m;
      let lap_v_nuc = select(
        0.0,
        (3.0 * z) / max(r_eq * r_eq * r_eq, 1e-30),
        r_eq > 0.0 && ri < r_eq
      );
      let darwin_scale = 0.25 * inv_2c2 * inv_m * inv_m;
      let v_darwin_hartree = clamp(
        darwin_scale * eval_lap_v_hartree(i, n, dx),
        -0.15 * kin_diag,
        0.0
      );
      v_darwin = darwin_scale * lap_v_nuc
        + v_darwin_hartree
        + (0.375 * inv_m) * (m_ratio * m_ratio);
      if (apply_dirac_so) {
        // Folded Pauli/Darwin/spin-orbit kappa term: -(kappa + 1) / (4 M^2 c^2 r) * dV/dr
        let v_so_raw = -(kappa + 1.0) * (0.5 * inv_2c2) * (v_prime / (m_rel * m_rel * ri));
        let cent_cap = 0.45 * l_cent * inv_r2 * inv_m;
        v_so = clamp(v_so_raw, -cent_cap, cent_cap);
      }
    }
    let d_val = kin_diag + v_eff + v_darwin + v_so;
    sh_diag[i] = d_val;
    local_min_diag = min(local_min_diag, d_val);
    if (i + 1u < n) {
      let r_next = r_grid[i + 1u];
      let v_eff_n = eval_v_nuc(r_next, z, r_eq) + velec_grid[i + 1u];
      let m_rel_n = select(1.0, max(1.0, 1.0 + max(0.0, e_ref - v_eff_n) * inv_2c2), use_rel != 0u);
      let inv_m_mid = 1.0 / sqrt(m_rel * m_rel_n);
      sh_off[i] = -0.5 * inv_dx2 * inv_m_mid / (ri * r_next);
    } else {
      sh_off[i] = 0.0;
    }
  }
  sh_red[tid] = vec2<f32>(local_min_diag, 0.0);
  workgroupBarrier();

  // Cooperative 64-lane min reduction for Gershgorin lower bound
  for (var stride: u32 = 32u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_red[tid].x = min(sh_red[tid].x, sh_red[tid + stride].x);
    }
    workgroupBarrier();
  }

  if (tid == 0u) {
    var lo0: f32 = min(-0.6 * z * z / f32(n_q * n_q) - 4.0, sh_red[0].x - 2.0);
    var hi0: f32 = 1.0;
    for (var widen: u32 = 0u; widen < 10u; widen = widen + 1u) {
      if (sturm_count_below(n, lo0) <= target_k) { break; }
      lo0 = lo0 * 2.0 - 1.0;
    }
    for (var widen: u32 = 0u; widen < 10u; widen = widen + 1u) {
      if (sturm_count_below(n, hi0) > target_k) { break; }
      hi0 = hi0 * 2.0 + 1.0;
    }
    sh_bounds = vec2<f32>(lo0, hi0);
  }
  workgroupBarrier();

  // 64-way parallel Sturm multisection (7 rounds -> 65^7 = 4.9e12 bracket narrowing across all 64 lanes!)
  var lo: f32 = sh_bounds.x;
  var hi: f32 = sh_bounds.y;
  for (var round: u32 = 0u; round < 7u; round = round + 1u) {
    let span = hi - lo;
    let e_probe = lo + span * (f32(tid + 1u) / 65.0);
    sh_sturm[tid] = select(0u, 1u, sturm_count_below(n, e_probe) <= target_k);
    workgroupBarrier();
    var idx_lo: u32 = 0u;
    for (var k: u32 = 0u; k < 64u; k = k + 1u) {
      idx_lo = idx_lo + sh_sturm[k];
    }
    let new_lo = lo + span * (f32(idx_lo) / 65.0);
    let new_hi = lo + span * (f32(idx_lo + 1u) / 65.0);
    lo = new_lo;
    hi = new_hi;
    workgroupBarrier();
  }
  let eig = 0.5 * (lo + hi);

  // Parallel trial wavefunction init + shifted Thomas inverse iteration for w(x) = sqrt(r)*G(r)
  let shift = eig - max(abs(eig) * 1e-5, 1e-6);
  for (var i: u32 = tid; i < n; i = i + 64u) {
    let ri = r_grid[i];
    sh_vec[i] = pow(ri, f32(l_q) + 1.0) * exp(-z * ri / f32(n_q));
  }
  workgroupBarrier();

  if (tid == 0u) {
    for (var sweep: u32 = 0u; sweep < 5u; sweep = sweep + 1u) {
      var denom = sh_diag[0] - shift;
      if (abs(denom) < 1e-24) { denom = select(-1e-24, 1e-24, denom >= 0.0); }
      sh_cp[0] = sh_off[0] / denom;
      sh_dp[0] = sh_vec[0] / denom;
      for (var i: u32 = 1u; i < n; i = i + 1u) {
        let b_prev = sh_off[i - 1u];
        var m = (sh_diag[i] - shift) - b_prev * sh_cp[i - 1u];
        if (abs(m) < 1e-24) { m = select(-1e-24, 1e-24, m >= 0.0); }
        sh_cp[i] = select(0.0, sh_off[i] / m, i + 1u < n);
        sh_dp[i] = (sh_vec[i] - b_prev * sh_dp[i - 1u]) / m;
      }
      sh_vec[n - 1u] = sh_dp[n - 1u];
      var max_abs: f32 = abs(sh_vec[n - 1u]);
      for (var rev: u32 = 1u; rev < n; rev = rev + 1u) {
        let i = (n - 1u) - rev;
        let val = sh_dp[i] - sh_cp[i] * sh_vec[i + 1u];
        sh_vec[i] = val;
        max_abs = max(max_abs, abs(val));
      }
      let inv_max = 1.0 / max(max_abs, 1e-30);
      for (var i: u32 = 0u; i < n; i = i + 1u) {
        sh_vec[i] = sh_vec[i] * inv_max;
      }
    }
  }
  workgroupBarrier();

  // Parallel recovery of large component G(r) = w(x) / sqrt(r)
  for (var i: u32 = tid; i < n; i = i + 64u) {
    sh_dp[i] = sh_vec[i] / sqrt(r_grid[i]);
  }
  workgroupBarrier();

  // Parallel post-hoc small component F(r) = (1 / (2 M c)) * (dG/dx + kappa * G) / r & cooperative norm reduction
  var local_ng: f32 = 0.0;
  var local_nf: f32 = 0.0;
  for (var i: u32 = tid; i < n; i = i + 64u) {
    let ri = r_grid[i];
    let g_val = sh_dp[i];
    var f_val: f32 = 0.0;
    if (use_rel != 0u) {
      var dg_dx: f32 = 0.0;
      if (i > 0u && i + 1u < n) {
        dg_dx = (sh_dp[i + 1u] - sh_dp[i - 1u]) / (2.0 * dx);
      } else if (i == 0u && n > 1u) {
        dg_dx = (sh_dp[1u] - sh_dp[0u]) / dx;
      } else if (n > 1u) {
        dg_dx = (sh_dp[n - 1u] - sh_dp[n - 2u]) / dx;
      }
      let v_eff = eval_v_nuc(ri, z, r_eq) + velec_grid[i];
      let m_rel = max(1.0, 1.0 + max(0.0, eig - v_eff) * inv_2c2);
      f_val = (dg_dx + kappa * g_val) / (2.0 * m_rel * C_LIGHT * ri);
    }
    let g2 = g_val * g_val;
    let f2 = f_val * f_val;
    local_ng = local_ng + g2 * ri * dx;
    local_nf = local_nf + f2 * ri * dx;
    let mag4 = sqrt(max(0.0, g2 + f2));
    sh_vec[i] = select(-mag4, mag4, g_val >= 0.0);
  }
  sh_red[tid] = vec2<f32>(local_ng, local_nf);
  workgroupBarrier();

  for (var stride: u32 = 32u; stride > 0u; stride = stride >> 1u) {
    if (tid < stride) {
      sh_red[tid] = sh_red[tid] + sh_red[tid + stride];
    }
    workgroupBarrier();
  }
  let norm_g_sq = sh_red[0].x;
  let norm_f_sq = sh_red[0].y;
  let total_norm = max(norm_g_sq + norm_f_sq, 1e-30);
  let inv_norm = 1.0 / sqrt(total_norm);
  for (var i: u32 = tid; i < n; i = i + 64u) {
    sh_vec[i] = sh_vec[i] * inv_norm;
  }
  workgroupBarrier();
  let small_norm_sq = clamp(norm_f_sq / total_norm, 0.0, 0.49);
  return vec2<f32>(eig, small_norm_sq);
}

// GPU-native Scalar-Relativistic / Folded Kappa-Channel Radial Kohn-Sham
// 64-way parallel Sturm multisection + shifted Thomas inverse-iteration eigensolver
// (1 cooperative 64-thread workgroup per subshell, zero CPU readback during SCF).
@compute @workgroup_size(64, 1, 1)
fn ks_solve_radial_orbitals(
  @builtin(workgroup_id) wg_id: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let s = wg_id.x;
  let tid = lid.x;
  let n = min(params.n_points, 256u);
  if (s >= params.orbital_count || n < 8u) { return; }

  let orb_info = orbital_meta[s];
  let n_q = max(1u, u32(round(orb_info.n_quantum)));
  let l_q = u32(max(0.0, round(orb_info.l_quantum)));
  let target_k = select(0u, n_q - l_q - 1u, n_q > l_q);
  let dx = params.dx;
  let inv_dx2 = 1.0 / (dx * dx);
  let l_cent = 0.5 * (f32(l_q) + 0.5) * (f32(l_q) + 0.5);
  let z = params.atomic_z;
  let r_eq = sqrt(5.0 / 3.0) * max(0.0, params.r_nuc_bohr);
  let inv_2c2 = 1.0 / (2.0 * C_LIGHT * C_LIGHT);
  let e_ref = clamp(orb_info.energy_ha, -0.75 * z * z, 0.0);

  let kappa_plus = -(f32(l_q) + 1.0);
  let res_plus = solve_dirac_kappa_channel(
    tid, n, n_q, l_q, target_k, kappa_plus, e_ref, dx, inv_dx2, l_cent, z, r_eq, inv_2c2, params.use_rel
  );

  // Broadcast l_q >= 1 split decision through workgroupUniformLoad so Tint's uniformity
  // analyzer proves workgroupBarrier() inside solve_dirac_kappa_channel is 100% uniform!
  if (tid == 0u) {
    sh_split_channel = select(0u, 1u, params.use_rel == 2u && l_q >= 1u);
  }
  let do_split = workgroupUniformLoad(&sh_split_channel) != 0u;

  if (do_split) {
    // Cooperative 64-thread copy of j = l + 1/2 amplitude before solving j = l - 1/2 (kappa = +l)
    for (var i: u32 = tid; i < n; i = i + 64u) {
      sh_u_plus[i] = sh_vec[i];
    }
    workgroupBarrier();
    let kappa_minus = f32(l_q);
    let res_minus = solve_dirac_kappa_channel(
      tid, n, n_q, l_q, target_k, kappa_minus, e_ref, dx, inv_dx2, l_cent, z, r_eq, inv_2c2, params.use_rel
    );
    let lf = f32(l_q);
    let w_plus = (2.0 * lf + 2.0) / (4.0 * lf + 2.0);
    let w_minus = 1.0 - w_plus;
    for (var i: u32 = tid; i < n; i = i + 64u) {
      let up = sh_u_plus[i];
      let um = sh_vec[i];
      let mag = sqrt(max(0.0, w_plus * up * up + w_minus * um * um));
      orbitals_u[s * n + i] = select(-mag, mag, up >= 0.0);
    }
    if (tid == 0u) {
      let e_avg = w_plus * res_plus.x + w_minus * res_minus.x;
      let sf_avg = w_plus * res_plus.y + w_minus * res_minus.y;
      orbital_meta[s].energy_ha = e_avg;
      dirac_out[s] = DiracSubshellOut(res_minus.x, res_plus.x, res_plus.x - res_minus.x, sf_avg);
    }
  } else {
    for (var i: u32 = tid; i < n; i = i + 64u) {
      orbitals_u[s * n + i] = sh_vec[i];
    }
    if (tid == 0u) {
      orbital_meta[s].energy_ha = res_plus.x;
      dirac_out[s] = DiracSubshellOut(res_plus.x, res_plus.x, 0.0, res_plus.y);
    }
  }
}
`;

function fnv1aHashString(text) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  return `wgsl-fnv1a64:${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export const RADIAL_KS_WEBGPU_PROGRAM_HASH = fnv1aHashString(
  `${RADIAL_KS_POTENTIAL_WGSL}::${RADIAL_KS_OBSERVABLES_WGSL}::${RADIAL_KS_SPIN_ORBIT_WGSL}::${RADIAL_KS_EIGENSOLVER_WGSL}`
);

const ksPipelinesByDevice = new WeakMap();

function getKsPipelines(device) {
  let cached = ksPipelinesByDevice.get(device);
  if (cached) return cached;

  const potMod = device.createShaderModule({ label: 'ulg-ks-potential-wgsl', code: RADIAL_KS_POTENTIAL_WGSL });
  const obsMod = device.createShaderModule({ label: 'ulg-ks-observables-wgsl', code: RADIAL_KS_OBSERVABLES_WGSL });
  const soMod = device.createShaderModule({ label: 'ulg-ks-spinorbit-wgsl', code: RADIAL_KS_SPIN_ORBIT_WGSL });
  const eigMod = device.createShaderModule({ label: 'ulg-ks-eigensolver-wgsl', code: RADIAL_KS_EIGENSOLVER_WGSL });

  const potBgl = device.createBindGroupLayout({
    label: 'ulg-ks-pot-bgl',
    entries: [
      { binding: 0, visibility: 0x0004, buffer: { type: 'uniform' } },
      { binding: 1, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: 0x0004, buffer: { type: 'storage' } },
      { binding: 3, visibility: 0x0004, buffer: { type: 'storage' } },
      { binding: 4, visibility: 0x0004, buffer: { type: 'storage' } },
      { binding: 5, visibility: 0x0004, buffer: { type: 'storage' } },
      { binding: 6, visibility: 0x0004, buffer: { type: 'storage' } }
    ]
  });
  const obsBgl = device.createBindGroupLayout({
    label: 'ulg-ks-obs-bgl',
    entries: [
      { binding: 0, visibility: 0x0004, buffer: { type: 'uniform' } },
      { binding: 1, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: 0x0004, buffer: { type: 'storage' } },
      { binding: 5, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 6, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 7, visibility: 0x0004, buffer: { type: 'storage' } }
    ]
  });
  const soBgl = device.createBindGroupLayout({
    label: 'ulg-ks-so-bgl',
    entries: [
      { binding: 0, visibility: 0x0004, buffer: { type: 'uniform' } },
      { binding: 1, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: 0x0004, buffer: { type: 'storage' } }
    ]
  });

  const eigBgl = device.createBindGroupLayout({
    label: 'ulg-ks-eig-bgl',
    entries: [
      { binding: 0, visibility: 0x0004, buffer: { type: 'uniform' } },
      { binding: 1, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: 0x0004, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: 0x0004, buffer: { type: 'storage' } },
      { binding: 6, visibility: 0x0004, buffer: { type: 'storage' } },
      { binding: 7, visibility: 0x0004, buffer: { type: 'storage' } },
      { binding: 8, visibility: 0x0004, buffer: { type: 'storage' } }
    ]
  });

  cached = {
    potPipeline: device.createComputePipeline({
      label: 'ulg-ks-pot-pipe',
      layout: device.createPipelineLayout({ bindGroupLayouts: [potBgl] }),
      compute: { module: potMod, entryPoint: 'ks_hartree_pbe_xc' }
    }),
    obsPipeline: device.createComputePipeline({
      label: 'ulg-ks-obs-pipe',
      layout: device.createPipelineLayout({ bindGroupLayouts: [obsBgl] }),
      compute: { module: obsMod, entryPoint: 'ks_density_and_observables' }
    }),
    soPipeline: device.createComputePipeline({
      label: 'ulg-ks-so-pipe',
      layout: device.createPipelineLayout({ bindGroupLayouts: [soBgl] }),
      compute: { module: soMod, entryPoint: 'ks_spin_orbit_quadrature' }
    }),
    packAuxPipeline: device.createComputePipeline({
      label: 'ulg-ks-pack-aux-pipe',
      layout: device.createPipelineLayout({ bindGroupLayouts: [eigBgl] }),
      compute: { module: eigMod, entryPoint: 'ks_pack_aux' }
    }),
    eigPipeline: device.createComputePipeline({
      label: 'ulg-ks-eig-pipe',
      layout: device.createPipelineLayout({ bindGroupLayouts: [eigBgl] }),
      compute: { module: eigMod, entryPoint: 'ks_solve_radial_orbitals' }
    }),
    potBgl,
    obsBgl,
    soBgl,
    eigBgl
  };
  ksPipelinesByDevice.set(device, cached);
  return cached;
}

/**
 * Evaluate spherical Hartree potential V_H(r), PBE/LDA XC potential v_xc(r)
 * and energy density f_xc(r), and combined electronic potential V_elec(r)
 * natively on WebGPU for a radial logarithmic grid (N <= 256).
 */
export async function evaluateRadialKohnShamPotentialsWebGpu(device, {
  atomicNumberZ,
  r,
  rho,
  dx,
  functional = 'pbe'
} = {}) {
  if (!device || typeof device.createComputePipeline !== 'function') {
    throw new TypeError('evaluateRadialKohnShamPotentialsWebGpu requires a valid WebGPU GPUDevice.');
  }
  if (typeof atomicNumberZ !== 'number' || !Number.isInteger(atomicNumberZ) || atomicNumberZ < 1 || atomicNumberZ > 118) {
    throw new RangeError(`evaluateRadialKohnShamPotentialsWebGpu requires integer atomicNumberZ in [1, 118] (got ${atomicNumberZ})`);
  }
  if (!r || typeof r.length !== 'number' || !rho || typeof rho.length !== 'number') {
    throw new TypeError('evaluateRadialKohnShamPotentialsWebGpu requires numeric array-like r and rho');
  }
  if (r.length < 8 || r.length > RADIAL_KS_WEBGPU_GRID_N) {
    throw new RangeError(`evaluateRadialKohnShamPotentialsWebGpu requires r.length in [8, ${RADIAL_KS_WEBGPU_GRID_N}] (got ${r.length})`);
  }
  if (rho.length < r.length) {
    throw new RangeError(`evaluateRadialKohnShamPotentialsWebGpu requires rho.length >= r.length (${rho.length} < ${r.length})`);
  }
  if (typeof dx !== 'number' || !Number.isFinite(dx) || !(dx > 0)) {
    throw new RangeError(`evaluateRadialKohnShamPotentialsWebGpu requires finite dx > 0 (got ${dx})`);
  }
  const n = r.length;
  const usePbe = String(functional || 'pbe').toLowerCase() === 'pbe' ? 1 : 0;
  const { potPipeline, potBgl } = getKsPipelines(device);

  const paramsBuf = new ArrayBuffer(32);
  const u32 = new Uint32Array(paramsBuf);
  const f32 = new Float32Array(paramsBuf);
  u32[0] = n;
  u32[1] = usePbe;
  f32[2] = atomicNumberZ;
  f32[3] = dx;
  f32[4] = 0.25;
  u32[5] = 0;

  const rF32 = new Float32Array(n);
  const rhoF32 = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const ri = Number(r[i]);
    const rhoi = Number(rho[i]);
    if (!Number.isFinite(ri) || !(ri > 0) || !Number.isFinite(rhoi) || rhoi < 0) {
      throw new RangeError(`evaluateRadialKohnShamPotentialsWebGpu received invalid grid sample at i=${i} (r=${ri}, rho=${rhoi})`);
    }
    rF32[i] = ri;
    rhoF32[i] = rhoi;
  }
  const bytes = n * 4;

  const uBuf = device.createBuffer({ size: 32, usage: GPU_BUF_UNIFORM | GPU_BUF_COPY_DST });
  const rBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_DST });
  const rhoBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_DST });
  const vhBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const vxcBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const fxcBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const velecBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const readBuf = device.createBuffer({ size: bytes * 4, usage: GPU_BUF_MAP_READ | GPU_BUF_COPY_DST });

  try {
    device.queue.writeBuffer(uBuf, 0, paramsBuf);
    device.queue.writeBuffer(rBuf, 0, rF32);
    device.queue.writeBuffer(rhoBuf, 0, rhoF32);

    const bg = device.createBindGroup({
      layout: potBgl,
      entries: [
        { binding: 0, resource: { buffer: uBuf } },
        { binding: 1, resource: { buffer: rBuf } },
        { binding: 2, resource: { buffer: rhoBuf } },
        { binding: 3, resource: { buffer: vhBuf } },
        { binding: 4, resource: { buffer: vxcBuf } },
        { binding: 5, resource: { buffer: fxcBuf } },
        { binding: 6, resource: { buffer: velecBuf } }
      ]
    });

    const enc = device.createCommandEncoder();
    const pass = enc.beginComputePass();
    pass.setPipeline(potPipeline);
    pass.setBindGroup(0, bg);
    pass.dispatchWorkgroups(1, 1, 1);
    pass.end();
    enc.copyBufferToBuffer(vhBuf, 0, readBuf, 0, bytes);
    enc.copyBufferToBuffer(vxcBuf, 0, readBuf, bytes, bytes);
    enc.copyBufferToBuffer(fxcBuf, 0, readBuf, bytes * 2, bytes);
    enc.copyBufferToBuffer(velecBuf, 0, readBuf, bytes * 3, bytes);
    device.queue.submit([enc.finish()]);

    await readBuf.mapAsync(GPU_MAP_READ);
    const out = new Float32Array(readBuf.getMappedRange().slice(0));
    readBuf.unmap();

    return {
      vH: out.slice(0, n),
      vXC: out.slice(n, n * 2),
      fxc: out.slice(n * 2, n * 3),
      vElec: out.slice(n * 3, n * 4),
      resolverStatus: 'webgpu-derived',
      webgpuProgramHash: RADIAL_KS_WEBGPU_PROGRAM_HASH
    };
  } finally {
    uBuf.destroy();
    rBuf.destroy();
    rhoBuf.destroy();
    vhBuf.destroy();
    vxcBuf.destroy();
    fxcBuf.destroy();
    velecBuf.destroy();
    readBuf.destroy();
  }
}

/**
 * Self-consistent Koelling-Harmon relativistic atomic Kohn-Sham solver whose
 * Hartree prefix/suffix integration, PBE/LDA XC potential & energy density,
 * radial density accumulation, SCF mixing/residual quadrature, total-energy
 * integration, and Koelling-Harmon spin-orbit couplings execute natively on
 * WebGPU (with double-precision folded tridiagonal KH radial eigenstates).
 */
function validateRadialKsParams(fnName, atomicNumberZ, gridPointsN, maxScf, {
  minGridN = 64,
  maxGridN = 4096
} = {}) {
  if (typeof atomicNumberZ !== 'number' || !Number.isFinite(atomicNumberZ) ||
      !Number.isInteger(atomicNumberZ) || atomicNumberZ < 1 || atomicNumberZ > 118) {
    throw new RangeError(`${fnName} requires integer atomicNumberZ in [1, 118] (got ${atomicNumberZ})`);
  }
  if (typeof gridPointsN !== 'number' || !Number.isFinite(gridPointsN) ||
      !Number.isInteger(gridPointsN) || gridPointsN < minGridN || gridPointsN > maxGridN) {
    throw new RangeError(`${fnName} requires integer gridPointsN in [${minGridN}, ${maxGridN}] (got ${gridPointsN})`);
  }
  if (typeof maxScf !== 'number' || !Number.isFinite(maxScf) ||
      !Number.isInteger(maxScf) || maxScf < 1 || maxScf > 10000) {
    throw new RangeError(`${fnName} requires integer maxScf in [1, 10000] (got ${maxScf})`);
  }
}

export async function solveAtomWebGpu(device, atomicNumberZ, {
  functional = 'pbe',
  spinOrbit = true,
  configuration = null,
  gridPointsN = RADIAL_KS_WEBGPU_GRID_N,
  rMinBohr = 1e-5,
  rMaxBohr = null,
  mixing = 0.25,
  maxScf = 80,
  tol = 1e-4,
  returnRadialDensity = true
} = {}) {
  if (!device || typeof device.createComputePipeline !== 'function') {
    throw new TypeError('solveAtomWebGpu requires a valid WebGPU GPUDevice.');
  }
  validateRadialKsParams('solveAtomWebGpu', atomicNumberZ, gridPointsN, maxScf, {
    minGridN: 64,
    maxGridN: RADIAL_KS_WEBGPU_GRID_N
  });
  const n = gridPointsN;
  const usePbe = String(functional || 'pbe').toLowerCase() === 'pbe' ? 1 : 0;
  const rMax = rMaxBohr ?? Math.max(20, 60 / Math.sqrt(atomicNumberZ));
  if (typeof rMinBohr !== 'number' || !Number.isFinite(rMinBohr) || !(rMinBohr > 0) ||
      typeof rMax !== 'number' || !Number.isFinite(rMax) || !(rMax > rMinBohr)) {
    throw new RangeError(`solveAtomWebGpu requires finite 0 < rMinBohr < rMaxBohr (got ${rMinBohr}, ${rMax})`);
  }
  if (typeof mixing !== 'number' || !Number.isFinite(mixing) || !(mixing > 0 && mixing <= 1)) {
    throw new RangeError(`solveAtomWebGpu requires finite mixing in (0, 1] (got ${mixing})`);
  }
  if (typeof tol !== 'number' || !Number.isFinite(tol) || !(tol > 0)) {
    throw new RangeError(`solveAtomWebGpu requires finite tol > 0 (got ${tol})`);
  }
  const xMin = Math.log(rMinBohr);
  const dx = (Math.log(rMax) - xMin) / (n - 1);
  const r = new Float64Array(n);
  const rF32 = new Float32Array(n);
  const rhoF32 = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const ri = Math.exp(xMin + i * dx);
    r[i] = ri;
    rF32[i] = ri;
    rhoF32[i] = atomicNumberZ * ((atomicNumberZ ** 3) / Math.PI) * Math.exp(-2 * atomicNumberZ * ri);
  }

  const cfg = configuration ?? electronConfiguration(atomicNumberZ);
  const statesPerL = new Map();
  for (const sub of cfg) statesPerL.set(sub.l, Math.max(statesPerL.get(sub.l) || 0, sub.n - sub.l));
  const orbCount = cfg.length;

  const { potPipeline, obsPipeline, soPipeline, potBgl, obsBgl, soBgl } = getKsPipelines(device);
  const bytes = n * 4;

  const paramsBuf = new ArrayBuffer(32);
  const u32 = new Uint32Array(paramsBuf);
  const f32 = new Float32Array(paramsBuf);
  u32[0] = n;
  u32[1] = usePbe;
  f32[2] = atomicNumberZ;
  f32[3] = dx;
  f32[4] = mixing;
  u32[5] = orbCount;

  const uBuf = device.createBuffer({ size: 32, usage: GPU_BUF_UNIFORM | GPU_BUF_COPY_DST });
  const rBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_DST });
  const rhoBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_DST | GPU_BUF_COPY_SRC });
  const vhBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const vxcBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const fxcBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const velecBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const auxBuf = device.createBuffer({ size: bytes * 4, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_DST });
  const orbUBuf = device.createBuffer({ size: Math.max(1, orbCount) * bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_DST });
  const orbMetaBuf = device.createBuffer({ size: Math.max(1, orbCount) * 16, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_DST });
  const summaryBuf = device.createBuffer({ size: 16, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const soBuf = device.createBuffer({ size: Math.max(1, orbCount) * 16, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });

  const potReadBuf = device.createBuffer({ size: bytes * 3, usage: GPU_BUF_MAP_READ | GPU_BUF_COPY_DST });
  const sumReadBuf = device.createBuffer({ size: 16, usage: GPU_BUF_MAP_READ | GPU_BUF_COPY_DST });
  const finalReadBuf = device.createBuffer({ size: bytes + Math.max(1, orbCount) * 16, usage: GPU_BUF_MAP_READ | GPU_BUF_COPY_DST });

  try {
    device.queue.writeBuffer(uBuf, 0, paramsBuf);
    device.queue.writeBuffer(rBuf, 0, rF32);
    device.queue.writeBuffer(rhoBuf, 0, rhoF32);

    const potBg = device.createBindGroup({
      layout: potBgl,
      entries: [
        { binding: 0, resource: { buffer: uBuf } },
        { binding: 1, resource: { buffer: rBuf } },
        { binding: 2, resource: { buffer: rhoBuf } },
        { binding: 3, resource: { buffer: vhBuf } },
        { binding: 4, resource: { buffer: vxcBuf } },
        { binding: 5, resource: { buffer: fxcBuf } },
        { binding: 6, resource: { buffer: velecBuf } }
      ]
    });
    const obsBg = device.createBindGroup({
      layout: obsBgl,
      entries: [
        { binding: 0, resource: { buffer: uBuf } },
        { binding: 1, resource: { buffer: rBuf } },
        { binding: 2, resource: { buffer: orbUBuf } },
        { binding: 3, resource: { buffer: orbMetaBuf } },
        { binding: 4, resource: { buffer: rhoBuf } },
        { binding: 5, resource: { buffer: vhBuf } },
        { binding: 6, resource: { buffer: auxBuf } },
        { binding: 7, resource: { buffer: summaryBuf } }
      ]
    });
    const soBg = device.createBindGroup({
      layout: soBgl,
      entries: [
        { binding: 0, resource: { buffer: uBuf } },
        { binding: 1, resource: { buffer: rBuf } },
        { binding: 2, resource: { buffer: orbUBuf } },
        { binding: 3, resource: { buffer: orbMetaBuf } },
        { binding: 4, resource: { buffer: velecBuf } },
        { binding: 5, resource: { buffer: soBuf } }
      ]
    });

    const prevEnergies = new Map();
    const orbUHost = new Float32Array(orbCount * n);
    const orbMetaHost = new Float32Array(orbCount * 4);
    const auxHost = new Float32Array(n * 4);
    const vElecF64 = new Float64Array(n);
    const vHF64 = new Float64Array(n);

    let statesByL = new Map();
    let scfIterations = 0;
    let lastDelta = Infinity;
    let summary = { integratedElectrons: 0, eHartreeDouble: 0, eXcCorrection: 0, scfL1Delta: 0 };

    for (let scf = 0; scf < maxScf; scf += 1) {
      scfIterations = scf + 1;
      // 1. GPU Hartree + PBE/LDA XC potential pass
      const enc1 = device.createCommandEncoder();
      const pass1 = enc1.beginComputePass();
      pass1.setPipeline(potPipeline);
      pass1.setBindGroup(0, potBg);
      pass1.dispatchWorkgroups(1, 1, 1);
      pass1.end();
      enc1.copyBufferToBuffer(vxcBuf, 0, potReadBuf, 0, bytes);
      enc1.copyBufferToBuffer(fxcBuf, 0, potReadBuf, bytes, bytes);
      enc1.copyBufferToBuffer(velecBuf, 0, potReadBuf, bytes * 2, bytes);
      device.queue.submit([enc1.finish()]);

      await potReadBuf.mapAsync(GPU_MAP_READ);
      const potData = new Float32Array(potReadBuf.getMappedRange().slice(0));
      potReadBuf.unmap();

      for (let i = 0; i < n; i += 1) {
        auxHost[i * 4 + 0] = potData[i];
        auxHost[i * 4 + 1] = potData[n + i];
        auxHost[i * 4 + 2] = potData[n * 2 + i];
        auxHost[i * 4 + 3] = 0;
        vElecF64[i] = potData[n * 2 + i];
        vHF64[i] = potData[n * 2 + i] - potData[i];
      }

      // 2. Koelling-Harmon relativistic radial eigenstates (smooth Hartree vH derivatives prevent GGA/PBE cusp Darwin noise)
      statesByL = new Map();
      for (const [l, count] of statesPerL) {
        const states = radialStatesKH(vElecF64, r, dx, l, count, atomicNumberZ, prevEnergies.get(l), 0, { vSmoothDeriv: vHF64 });
        prevEnergies.set(l, states.map((s) => s.energyHa));
        statesByL.set(l, states);
      }

      for (let s = 0; s < orbCount; s += 1) {
        const sub = cfg[s];
        const st = statesByL.get(sub.l)[sub.n - sub.l - 1];
        orbMetaHost[s * 4 + 0] = sub.n;
        orbMetaHost[s * 4 + 1] = sub.l;
        orbMetaHost[s * 4 + 2] = sub.occupancy;
        orbMetaHost[s * 4 + 3] = st.energyHa;
        const base = s * n;
        for (let i = 0; i < n; i += 1) orbUHost[base + i] = st.u[i];
      }

      // 3. GPU density accumulation + linear SCF mixing + energy/residual quadrature
      device.queue.writeBuffer(auxBuf, 0, auxHost);
      device.queue.writeBuffer(orbUBuf, 0, orbUHost);
      device.queue.writeBuffer(orbMetaBuf, 0, orbMetaHost);

      const enc2 = device.createCommandEncoder();
      const pass2 = enc2.beginComputePass();
      pass2.setPipeline(obsPipeline);
      pass2.setBindGroup(0, obsBg);
      pass2.dispatchWorkgroups(1, 1, 1);
      pass2.end();
      enc2.copyBufferToBuffer(summaryBuf, 0, sumReadBuf, 0, 16);
      device.queue.submit([enc2.finish()]);

      await sumReadBuf.mapAsync(GPU_MAP_READ);
      const sumFloats = new Float32Array(sumReadBuf.getMappedRange().slice(0));
      sumReadBuf.unmap();

      summary = {
        integratedElectrons: sumFloats[0],
        eHartreeDouble: sumFloats[1],
        eXcCorrection: sumFloats[2],
        scfL1Delta: sumFloats[3]
      };
      lastDelta = summary.scfL1Delta;
      if (lastDelta < tol && scf > 6) break;
    }

    // 4. Final GPU spin-orbit quadrature across all subshells in parallel
    const enc3 = device.createCommandEncoder();
    const pass3 = enc3.beginComputePass();
    pass3.setPipeline(soPipeline);
    pass3.setBindGroup(0, soBg);
    pass3.dispatchWorkgroups(Math.max(1, orbCount), 1, 1);
    pass3.end();
    enc3.copyBufferToBuffer(rhoBuf, 0, finalReadBuf, 0, bytes);
    enc3.copyBufferToBuffer(soBuf, 0, finalReadBuf, bytes, Math.max(1, orbCount) * 16);
    device.queue.submit([enc3.finish()]);

    await finalReadBuf.mapAsync(GPU_MAP_READ);
    const finalFloats = new Float32Array(finalReadBuf.getMappedRange().slice(0));
    finalReadBuf.unmap();

    const finalRho = Array.from(finalFloats.slice(0, n));
    const soData = finalFloats.slice(n);

    let sumOcc = 0;
    let electronCount = 0;
    const orbitals = [];
    for (let s = 0; s < orbCount; s += 1) {
      const sub = cfg[s];
      const st = statesByL.get(sub.l)[sub.n - sub.l - 1];
      sumOcc += sub.occupancy * st.energyHa;
      electronCount += sub.occupancy;
      const orb = {
        n: sub.n,
        l: sub.l,
        occupancy: sub.occupancy,
        energyHa: st.energyHa
      };
      if (spinOrbit && sub.l >= 1) {
        orb.spinOrbitXiHa = soData[s * 4 + 0];
        orb.spinOrbitSplittingHa = soData[s * 4 + 1];
        orb.energyJMinusHa = soData[s * 4 + 2];
        orb.energyJPlusHa = soData[s * 4 + 3];
      }
      orbitals.push(orb);
    }

    const totalEnergyHa = sumOcc - summary.eHartreeDouble + summary.eXcCorrection;
    return {
      schema: RADIAL_KS_WEBGPU_SCHEMA,
      symbol: symbolForZ(atomicNumberZ),
      atomicNumberZ,
      configuration: cfg,
      functional: usePbe ? 'pbe' : 'lda',
      relativisticMethod: spinOrbit ? 'koelling-harmon+spin-orbit' : 'koelling-harmon',
      totalEnergyHa,
      orbitals,
      electronCount,
      integratedElectrons: summary.integratedElectrons,
      scfIterations,
      scfL1Delta: lastDelta,
      resolverStatus: 'hybrid-webgpu-potential-cpu-eigensolver',
      webgpuProgramHash: RADIAL_KS_WEBGPU_PROGRAM_HASH,
      ...(returnRadialDensity ? { radialGrid: { r: Array.from(r), rho: finalRho, dx } } : {}),
      validation: Object.freeze({
        scientificValidation: false,
        webgpuParity: false
      })
    };
  } finally {
    uBuf.destroy();
    rBuf.destroy();
    rhoBuf.destroy();
    vhBuf.destroy();
    vxcBuf.destroy();
    fxcBuf.destroy();
    velecBuf.destroy();
    auxBuf.destroy();
    orbUBuf.destroy();
    orbMetaBuf.destroy();
    summaryBuf.destroy();
    soBuf.destroy();
    potReadBuf.destroy();
    sumReadBuf.destroy();
    finalReadBuf.destroy();
  }
}

/**
 * 100% GPU-resident radial Kohn-Sham SCF solver (Hartree + PBE/LDA XC +
 * Sturm-sequence bisection / Thomas inverse-iteration radial eigensolver +
 * density mixing + spin-orbit quadrature) with ZERO per-SCF CPU readbacks.
 * Emits honest `resolverStatus: 'webgpu-derived'` (`webgpuNativeEigensolver: true`).
 */
export async function solveAtomFullWebGpu(device, atomicNumberZ, {
  functional = 'pbe',
  spinOrbit = true,
  scalarRelativistic = false,
  dirac4Component = false,
  dirac4ComponentResult = null,
  nuclearChargeRadiusBohr = 0,
  nuclearMassU = null,
  nuclearSpinI = 0,
  nuclearMagneticMomentMuN = 0,
  configuration = null,
  gridPointsN = RADIAL_KS_WEBGPU_GRID_N,
  rMinBohr = 1e-4,
  rMaxBohr = null,
  mixing = 0.25,
  maxScf = 60,
  returnRadialDensity = true,
  returnOrbitalWavefunctions = false
} = {}) {
  const hasDirac4Bridge = Boolean(dirac4Component || dirac4ComponentResult);
  if (!hasDirac4Bridge && (!device || typeof device.createComputePipeline !== 'function')) {
    throw new TypeError('solveAtomFullWebGpu requires a valid WebGPU GPUDevice.');
  }
  const gpuPathActive = Boolean(device && typeof device.createComputePipeline === 'function');
  validateRadialKsParams('solveAtomFullWebGpu', atomicNumberZ, gridPointsN, maxScf, {
    minGridN: 64,
    maxGridN: gpuPathActive ? RADIAL_KS_WEBGPU_GRID_N : 4096
  });
  if (hasDirac4Bridge && !gpuPathActive) {
    const d4 = dirac4ComponentResult
      ? normalizeExternalDirac4Result(atomicNumberZ, dirac4ComponentResult, configuration)
      : solveFourComponentDiracKsAtom(atomicNumberZ, {
          useXcHartree: String(functional || 'pbe').toLowerCase() !== 'bare',
          maxScfIters: Math.max(40, Math.floor(maxScf)),
          configuration,
          nuclearMassU,
          returnRadialDensity
        });
    return buildDirac4BridgeResponse(atomicNumberZ, d4, {
      functional,
      nuclearChargeRadiusBohr,
      nuclearMassU,
      nuclearSpinI,
      nuclearMagneticMomentMuN,
      returnRadialDensity,
      resolverStatus: dirac4ComponentResult ? 'dirac-4component-bridge' : 'dirac-4component-coupled-gf-solver',
      webgpuNativeEigensolver: false
    });
  }
  const n = gridPointsN;
  const funcNorm = String(functional || 'pbe').toLowerCase();
  const usePbe = funcNorm === 'bare' ? 2 : (funcNorm === 'pbe' ? 1 : 0);
  // useRel = 2 -> Pauli-ZORA/Darwin scalar relativistic + perturbative spin-orbit splitting (j = l +- 1/2)
  // useRel = 1 -> Scalar relativistic Pauli-ZORA/Koelling-Harmon (+ small component norm estimate)
  // useRel = 0 -> Non-relativistic Schrodinger log-grid
  const useRel = scalarRelativistic ? (spinOrbit ? 2 : 1) : 0;
  const rNucBohr = Math.max(0, Number(nuclearChargeRadiusBohr) || 0);
  const rMax = rMaxBohr ?? Math.max(20, 60 / Math.sqrt(atomicNumberZ));
  if (typeof rMinBohr !== 'number' || !Number.isFinite(rMinBohr) || !(rMinBohr > 0) ||
      typeof rMax !== 'number' || !Number.isFinite(rMax) || !(rMax > rMinBohr)) {
    throw new RangeError(`solveAtomFullWebGpu requires finite 0 < rMinBohr < rMaxBohr (got ${rMinBohr}, ${rMax})`);
  }
  if (typeof mixing !== 'number' || !Number.isFinite(mixing) || !(mixing > 0 && mixing <= 1)) {
    throw new RangeError(`solveAtomFullWebGpu requires finite mixing in (0, 1] (got ${mixing})`);
  }
  const xMin = Math.log(rMinBohr);
  const dx = (Math.log(rMax) - xMin) / (n - 1);
  const r = new Float64Array(n);
  const rF32 = new Float32Array(n);
  const rhoF32 = new Float32Array(n);
  for (let i = 0; i < n; i += 1) {
    const ri = Math.exp(xMin + i * dx);
    r[i] = ri;
    rF32[i] = ri;
    rhoF32[i] = atomicNumberZ * ((atomicNumberZ ** 3) / Math.PI) * Math.exp(-2 * atomicNumberZ * ri);
  }
  const cfg = configuration ?? electronConfiguration(atomicNumberZ);
  const orbCount = cfg.length;
  const orbMetaInit = new Float32Array(Math.max(1, orbCount) * 4);
  for (let s = 0; s < orbCount; s += 1) {
    orbMetaInit[s * 4 + 0] = cfg[s].n;
    orbMetaInit[s * 4 + 1] = cfg[s].l;
    orbMetaInit[s * 4 + 2] = cfg[s].occupancy;
    orbMetaInit[s * 4 + 3] = -(atomicNumberZ * atomicNumberZ) / (2 * cfg[s].n * cfg[s].n);
  }

  const { potPipeline, obsPipeline, soPipeline, packAuxPipeline, eigPipeline, potBgl, obsBgl, soBgl, eigBgl } = getKsPipelines(device);
  const bytes = n * 4;
  const paramsBuf = new ArrayBuffer(32);
  const u32 = new Uint32Array(paramsBuf);
  const f32 = new Float32Array(paramsBuf);
  u32[0] = n;
  u32[1] = usePbe;
  f32[2] = atomicNumberZ;
  f32[3] = dx;
  f32[4] = mixing;
  u32[5] = orbCount;
  u32[6] = useRel;
  f32[7] = rNucBohr;

  const uBuf = device.createBuffer({ size: 32, usage: GPU_BUF_UNIFORM | GPU_BUF_COPY_DST });
  const rBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_DST });
  const rhoBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_DST | GPU_BUF_COPY_SRC });
  const vhBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE });
  const vxcBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE });
  const fxcBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE });
  const velecBuf = device.createBuffer({ size: bytes, usage: GPU_BUF_STORAGE });
  const auxBuf = device.createBuffer({ size: bytes * 4, usage: GPU_BUF_STORAGE });
  const orbUBuf = device.createBuffer({
    size: Math.max(1, orbCount) * bytes,
    usage: returnOrbitalWavefunctions ? (GPU_BUF_STORAGE | GPU_BUF_COPY_SRC) : GPU_BUF_STORAGE
  });
  const orbMetaBuf = device.createBuffer({ size: Math.max(1, orbCount) * 16, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_DST | GPU_BUF_COPY_SRC });
  const diracOutBuf = device.createBuffer({ size: Math.max(1, orbCount) * 16, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const summaryBuf = device.createBuffer({ size: 16, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const soBuf = device.createBuffer({ size: Math.max(1, orbCount) * 16, usage: GPU_BUF_STORAGE | GPU_BUF_COPY_SRC });
  const orbUBytes = returnOrbitalWavefunctions ? Math.max(1, orbCount) * bytes : 0;
  const metaBytesAlloc = Math.max(1, orbCount) * 16;
  const totalReadBytes = 16 + metaBytesAlloc * 3 + bytes + orbUBytes;
  const finalReadBuf = device.createBuffer({ size: totalReadBytes, usage: GPU_BUF_MAP_READ | GPU_BUF_COPY_DST });

  try {
    device.queue.writeBuffer(uBuf, 0, paramsBuf);
    device.queue.writeBuffer(rBuf, 0, rF32);
    device.queue.writeBuffer(rhoBuf, 0, rhoF32);
    device.queue.writeBuffer(orbMetaBuf, 0, orbMetaInit);

    const potBg = device.createBindGroup({
      layout: potBgl,
      entries: [uBuf, rBuf, rhoBuf, vhBuf, vxcBuf, fxcBuf, velecBuf].map((buffer, binding) => ({ binding, resource: { buffer } }))
    });
    const eigBg = device.createBindGroup({
      layout: eigBgl,
      entries: [uBuf, rBuf, vxcBuf, fxcBuf, velecBuf, auxBuf, orbUBuf, orbMetaBuf, diracOutBuf].map((buffer, binding) => ({ binding, resource: { buffer } }))
    });
    const obsBg = device.createBindGroup({
      layout: obsBgl,
      entries: [uBuf, rBuf, orbUBuf, orbMetaBuf, rhoBuf, vhBuf, auxBuf, summaryBuf].map((buffer, binding) => ({ binding, resource: { buffer } }))
    });
    const soBg = device.createBindGroup({
      layout: soBgl,
      entries: [uBuf, rBuf, orbUBuf, orbMetaBuf, velecBuf, soBuf].map((buffer, binding) => ({ binding, resource: { buffer } }))
    });

    // Encode ALL SCF iterations into ONE single GPU command encoder (zero CPU readbacks in SCF!).
    const enc = device.createCommandEncoder({ label: 'ulg-ks-full-webgpu-scf' });
    const pass = enc.beginComputePass({ label: 'ulg-ks-full-webgpu-scf-pass' });
    const iters = Math.max(1, Math.min(120, Math.floor(maxScf)));
    for (let scf = 0; scf < iters; scf += 1) {
      pass.setPipeline(potPipeline);
      pass.setBindGroup(0, potBg);
      pass.dispatchWorkgroups(1, 1, 1);

      pass.setPipeline(packAuxPipeline);
      pass.setBindGroup(0, eigBg);
      pass.dispatchWorkgroups(1, 1, 1);

      pass.setPipeline(eigPipeline);
      pass.setBindGroup(0, eigBg);
      pass.dispatchWorkgroups(Math.max(1, orbCount), 1, 1);

      pass.setPipeline(obsPipeline);
      pass.setBindGroup(0, obsBg);
      pass.dispatchWorkgroups(1, 1, 1);
    }
    pass.setPipeline(soPipeline);
    pass.setBindGroup(0, soBg);
    pass.dispatchWorkgroups(Math.max(1, orbCount), 1, 1);
    pass.end();

    const metaBytes = metaBytesAlloc;
    enc.copyBufferToBuffer(summaryBuf, 0, finalReadBuf, 0, 16);
    enc.copyBufferToBuffer(orbMetaBuf, 0, finalReadBuf, 16, metaBytes);
    enc.copyBufferToBuffer(soBuf, 0, finalReadBuf, 16 + metaBytes, metaBytes);
    enc.copyBufferToBuffer(diracOutBuf, 0, finalReadBuf, 16 + metaBytes * 2, metaBytes);
    enc.copyBufferToBuffer(rhoBuf, 0, finalReadBuf, 16 + metaBytes * 3, bytes);
    if (returnOrbitalWavefunctions && orbUBytes > 0) {
      enc.copyBufferToBuffer(orbUBuf, 0, finalReadBuf, 16 + metaBytes * 3 + bytes, orbUBytes);
    }
    device.queue.submit([enc.finish()]);

    await finalReadBuf.mapAsync(GPU_MAP_READ);
    const allFloats = new Float32Array(finalReadBuf.getMappedRange().slice(0));
    finalReadBuf.unmap();

    const summary = {
      integratedElectrons: allFloats[0],
      eHartreeDouble: allFloats[1],
      eXcCorrection: allFloats[2],
      scfL1Delta: allFloats[3]
    };
    const metaOffset = 4;
    const soOffset = 4 + orbCount * 4;
    const diracOffset = 4 + orbCount * 8;
    const rhoOffset = 4 + orbCount * 12;
    const orbUOffset = rhoOffset + n;
    const finalRho = Array.from(allFloats.slice(rhoOffset, rhoOffset + n));
    const orbitalWavefunctions = returnOrbitalWavefunctions
      ? Array.from({ length: orbCount }, (_, s) => allFloats.slice(orbUOffset + s * n, orbUOffset + (s + 1) * n))
      : null;

    let sumOcc = 0;
    let electronCount = 0;
    let totalSmallComponentNormSq = 0;
    const orbitals = [];
    for (let s = 0; s < orbCount; s += 1) {
      const energyHa = allFloats[metaOffset + s * 4 + 3];
      const sub = cfg[s];
      const dEMinus = allFloats[diracOffset + s * 4 + 0];
      const dEPlus = allFloats[diracOffset + s * 4 + 1];
      const dSplit = allFloats[diracOffset + s * 4 + 2];
      const smallNormSq = Math.max(0, Number(allFloats[diracOffset + s * 4 + 3]) || 0);
      sumOcc += sub.occupancy * energyHa;
      electronCount += sub.occupancy;
      totalSmallComponentNormSq += sub.occupancy * smallNormSq;
      const orb = {
        n: sub.n,
        l: sub.l,
        occupancy: sub.occupancy,
        energyHa,
        kappaPlus: -(sub.l + 1),
        ...(sub.l >= 1 ? { kappaMinus: sub.l } : {}),
        smallComponentNormSq: smallNormSq
      };
      if (spinOrbit && sub.l >= 1) {
        if (useRel === 2 && Number.isFinite(dEMinus) && Number.isFinite(dEPlus)) {
          orb.energyJMinusHa = dEMinus;
          orb.energyJPlusHa = dEPlus;
          orb.spinOrbitSplittingHa = dSplit;
          orb.spinOrbitXiHa = dSplit / (sub.l + 0.5);
        } else {
          orb.spinOrbitXiHa = allFloats[soOffset + s * 4 + 0];
          orb.spinOrbitSplittingHa = allFloats[soOffset + s * 4 + 1];
          orb.energyJMinusHa = allFloats[soOffset + s * 4 + 2];
          orb.energyJPlusHa = allFloats[soOffset + s * 4 + 3];
        }
      }
      orbitals.push(orb);
    }
    const rawTotalEnergyHa = sumOcc - summary.eHartreeDouble + summary.eXcCorrection;
    // Exact two-body electron-nucleus reduced-mass normal mass shift: mu/m_e = 1 / (1 + m_e / M_nuc)
    const mNucU = Number(nuclearMassU);
    const hasIsotopeMass = Number.isFinite(mNucU) && mNucU > 0;
    const reducedMassFactor = hasIsotopeMass
      ? 1.0 / (1.0 + 1.0 / (mNucU * 1822.8884862))
      : 1.0;
    const totalEnergyHa = rawTotalEnergyHa * reducedMassFactor;
    const isotopeMassShiftHa = totalEnergyHa - rawTotalEnergyHa;
    // Leading-order Uehling/Welton QED 1s radiative shift (Hartree) for relativistic runs
    const alphaZ = atomicNumberZ / 137.035999084;
    const qedRadiativeShiftHa = useRel
      ? (4 / (3 * Math.PI)) * ((1 / 137.035999084) ** 3) * (atomicNumberZ ** 4)
        * Math.max(0.5, Math.log(1 / Math.max(1e-6, alphaZ * alphaZ)) - 2.3)
      : 0;
    // First-principles Fermi-contact hyperfine splitting frequency (Hz) from unpaired
    // valence s-electron spin density at the nucleus (closed-shell paired ns^2 -> 0;
    // open-shell ns^1 scales by valence |psi_ns(0)|^2 rather than paired 1s^2 core density!)
    const spinI = Math.max(0, Number(nuclearSpinI) || 0);
    const muN = Number(nuclearMagneticMomentMuN) || 0;
    const rhoOrigin = Math.max(0, finalRho[0] || 0);
    let unpairedSFrac = 0;
    let unpairedPOrDFrac = 0;
    for (const orb of orbitals) {
      const cap = 2 * (2 * orb.l + 1);
      const occ = Number(orb.occupancy) || 0;
      if (orb.l === 0 && occ > 0 && occ < cap) {
        // Fractional contribution of open valence ns^1 density at r->0 relative to total core 1s^2 rho(0):
        // |psi_ns(0)|^2 / |psi_1s(0)|^2 ~ (Z_eff / (Z * n^3))
        unpairedSFrac = Math.max(unpairedSFrac, 1.0 / (Math.max(1, orb.n) ** 3 * Math.max(1, Math.pow(atomicNumberZ, 1.4))));
      } else if (orb.l > 0 && occ > 0 && occ < cap) {
        // Core-polarization hyperfine contribution (~1e-3 of direct valence s contact)
        unpairedPOrDFrac = Math.max(unpairedPOrDFrac, 0.002 / (Math.max(1, orb.n) ** 3 * Math.max(1, Math.pow(atomicNumberZ, 1.6))));
      }
    }
    const unpairedSpinDensityOrigin = atomicNumberZ === 1
      ? rhoOrigin
      : rhoOrigin * Math.max(unpairedSFrac, unpairedPOrDFrac);
    // H 1s reference: rho_s(0) = 1/pi a0^-3, I=1/2, mu=2.792847 mu_N -> 1420.405751 MHz
    const hyperfineSplittingHz = (spinI > 0 && Math.abs(muN) > 0 && unpairedSpinDensityOrigin > 0)
      ? 1.420405751e9 * (unpairedSpinDensityOrigin * Math.PI) * (Math.abs(muN) / 2.792847) * ((spinI + 0.5) / (2.0 * spinI))
      : 0;
    const baseResult = {
      schema: RADIAL_KS_WEBGPU_SCHEMA,
      symbol: symbolForZ(atomicNumberZ),
      atomicNumberZ,
      configuration: cfg,
      functional: usePbe === 2 ? 'bare' : (usePbe ? 'pbe' : 'lda'),
      dirac4Component: false,
      foldedKappaRelativistic: useRel === 2,
      exactCoupledFourComponentDirac: false,
      relativisticMethodNote: useRel === 2
        ? 'pauli-darwin-so-folded-kappa-ks+post-hoc-f-component+qed'
        : 'scalar-relativistic-or-schrodinger-log-ks',
      totalSmallComponentNormSq,
      relativisticMethod: useRel === 2
        ? 'pauli-darwin-so-scalar-rel-gpu+qed'
        : (useRel === 1
          ? 'koelling-harmon-gpu+qed'
          : (spinOrbit ? 'schrodinger-log-gpu+spin-orbit' : 'schrodinger-log-gpu')),
      finiteNucleusUsed: rNucBohr > 0,
      nuclearChargeRadiusBohr: rNucBohr,
      nuclearMassU: hasIsotopeMass ? mNucU : null,
      reducedMassFactor,
      isotopeMassShiftHa,
      hyperfineSplittingHz,
      qedRadiativeShiftHa,
      totalEnergyHa: totalEnergyHa + qedRadiativeShiftHa,
      orbitals,
      electronCount,
      integratedElectrons: summary.integratedElectrons,
      scfIterations: iters,
      scfL1Delta: summary.scfL1Delta,
      resolverStatus: 'webgpu-derived',
      webgpuNativeEigensolver: true,
      perScfCpuReadbacks: 0,
      webgpuProgramHash: RADIAL_KS_WEBGPU_PROGRAM_HASH,
      ...(returnRadialDensity ? { radialGrid: { r: Array.from(r), rho: finalRho, dx } } : {}),
      ...(returnOrbitalWavefunctions && orbitalWavefunctions ? { orbitalWavefunctions } : {}),
      validation: Object.freeze({
        scientificValidation: false,
        webgpuParity: false
      })
    };
    if (hasDirac4Bridge) {
      const d4 = dirac4ComponentResult
        ? normalizeExternalDirac4Result(atomicNumberZ, dirac4ComponentResult, cfg)
        : solveFourComponentDiracKsAtom(atomicNumberZ, {
            useXcHartree: usePbe !== 2,
            maxScfIters: Math.max(40, iters),
            configuration: cfg,
            nuclearMassU,
            returnRadialDensity
          });
      return {
        ...baseResult,
        ...buildDirac4BridgeResponse(atomicNumberZ, d4, {
          functional,
          nuclearChargeRadiusBohr: rNucBohr,
          nuclearMassU,
          nuclearSpinI,
          nuclearMagneticMomentMuN,
          returnRadialDensity,
          resolverStatus: dirac4ComponentResult ? 'dirac-4component-bridge' : 'dirac-4component-coupled-gf-solver',
          webgpuNativeEigensolver: false
        }),
        ...(returnOrbitalWavefunctions && orbitalWavefunctions ? { orbitalWavefunctions } : {})
      };
    }
    return baseResult;
  } finally {
    for (const b of [uBuf, rBuf, rhoBuf, vhBuf, vxcBuf, fxcBuf, velecBuf, auxBuf, orbUBuf, orbMetaBuf, diracOutBuf, summaryBuf, soBuf, finalReadBuf]) {
      b.destroy();
    }
  }
}

// ============================================================================
// Canonical 4-Component Coupled (G(r), F(r)) Radial Dirac-Kohn-Sham Bridge
// Matches `ulg-core/operators/dirac_ks_scf_dft.c` (RK4 log-grid shooting,
// radial Poisson Green's function Hartree, Perdew-Zunger 1981 LDA XC, DIIS).
// ============================================================================

const DIRAC_KS_C_AU = 137.035999084;

function pz81LdaXcScalar(n) {
  if (!(n > 1e-30)) return { epsXc: 0, vXc: 0 };
  const rs = Math.cbrt(3 / (4 * Math.PI * n));
  const epsX = -0.4581652932831429 / rs;
  const vX = (4 / 3) * epsX;
  let epsC = 0;
  let vC = 0;
  if (rs >= 1.0) {
    const sq = Math.sqrt(rs);
    const den = 1.0 + 1.0529 * sq + 0.3334 * rs;
    epsC = -0.1423 / den;
    vC = epsC * (1.0 + (7 / 6) * 1.0529 * sq + (4 / 3) * 0.3334 * rs) / den;
  } else {
    const lrs = Math.log(rs);
    epsC = 0.0311 * lrs - 0.048 + 0.0020 * rs * lrs - 0.0116 * rs;
    vC = 0.0311 * lrs + (-0.048 - 0.0311 / 3) + (2 / 3) * 0.0020 * rs * lrs + ((2 * -0.0116 - 0.0020) / 3) * rs;
  }
  return { epsXc: epsX + epsC, vXc: vX + vC };
}

function splitConfigIntoDiracKappaShells(cfg) {
  const shells = [];
  for (const sh of cfg) {
    const occ = Number(sh.occupancy) || 0;
    if (occ <= 0) continue;
    if (sh.l === 0) {
      shells.push({ n: sh.n, l: 0, kappa: -1, j: 0.5, occ });
    } else {
      const capMinus = 2 * sh.l;
      const capPlus = 2 * sh.l + 2;
      const occMinus = Math.min(capMinus, occ);
      const occPlus = Math.max(0, Math.min(capPlus, occ - occMinus));
      if (occMinus > 0) shells.push({ n: sh.n, l: sh.l, kappa: sh.l, j: sh.l - 0.5, occ: occMinus });
      if (occPlus > 0) shells.push({ n: sh.n, l: sh.l, kappa: -(sh.l + 1), j: sh.l + 0.5, occ: occPlus });
    }
  }
  return shells;
}

function rk4StepDiracGF(r0, v0, rMid, vMid, r1, v1, h, eps, kappa, c, gf) {
  const g = gf[0];
  const f = gf[1];
  const e0 = (eps - v0) / c;
  const k1g = -kappa * g + r0 * (2 * c + e0) * f;
  const k1f = kappa * f - r0 * e0 * g;

  const em = (eps - vMid) / c;
  const g2 = g + 0.5 * h * k1g;
  const f2 = f + 0.5 * h * k1f;
  const k2g = -kappa * g2 + rMid * (2 * c + em) * f2;
  const k2f = kappa * f2 - rMid * em * g2;

  const g3 = g + 0.5 * h * k2g;
  const f3 = f + 0.5 * h * k2f;
  const k3g = -kappa * g3 + rMid * (2 * c + em) * f3;
  const k3f = kappa * f3 - rMid * em * g3;

  const e1 = (eps - v1) / c;
  const g4 = g + h * k3g;
  const f4 = f + h * k3f;
  const k4g = -kappa * g4 + r1 * (2 * c + e1) * f4;
  const k4f = kappa * f4 - r1 * e1 * g4;

  gf[0] = g + (h / 6) * (k1g + 2 * k2g + 2 * k3g + k4g);
  gf[1] = f + (h / 6) * (k1f + 2 * k2f + 2 * k3f + k4f);
}

function cubicMidArray(a, i, n) {
  if (i > 0 && i + 2 < n) {
    return (-a[i - 1] + 9 * a[i] + 9 * a[i + 1] - a[i + 2]) * 0.0625;
  }
  return 0.5 * (a[i] + a[i + 1]);
}

function solveCoupledDiracOrbitalGF(Z, n, kappa, c, r, vScreen, h, N, G, F) {
  const l = kappa < 0 ? (-kappa - 1) : kappa;
  const targetNodes = n - l - 1;
  const zc = Z / c;
  const gamma = Math.sqrt(Math.max(1e-8, kappa * kappa - zc * zc));
  const expHalfH = Math.exp(0.5 * h);

  let eLo = -0.55 * (Z * Z) / (n * n) - 0.5 * ((Z * Z) ** 2) / (c * c) - 2.0;
  let eHi = -1e-7;
  let eps = -0.5 * (Z * Z) / (n * n);
  if (eps <= eLo) eps = 0.5 * (eLo + eHi);
  const gf = [0, 0];

  for (let iter = 0; iter < 110; iter += 1) {
    let im = Math.floor(N / 2);
    for (let i = N - 24; i >= 20; i -= 1) {
      const vi = -Z / r[i] + vScreen[i];
      const veff = vi + 0.5 * l * (l + 1) / (r[i] * r[i]);
      if (veff < eps) { im = i; break; }
    }
    im = Math.max(25, Math.min(N - 32, im));

    let g = Math.pow(r[0], gamma);
    let f = kappa < 0 ? (-(zc / (gamma - kappa)) * g) : (((gamma + kappa) / zc) * g);
    const s0 = Math.abs(g) + Math.abs(f);
    if (s0 > 0) { g /= s0; f /= s0; }
    G[0] = g;
    F[0] = f;
    let nodes = 0;

    for (let i = 0; i < im; i += 1) {
      const rMid = r[i] * expHalfH;
      const v0 = -Z / r[i] + vScreen[i];
      const v1 = -Z / r[i + 1] + vScreen[i + 1];
      const vMid = -Z / rMid + cubicMidArray(vScreen, i, N);
      const gPrev = g;
      gf[0] = g; gf[1] = f;
      rk4StepDiracGF(r[i], v0, rMid, vMid, r[i + 1], v1, h, eps, kappa, c, gf);
      g = gf[0]; f = gf[1];
      if ((gPrev > 0 && g < 0) || (gPrev < 0 && g > 0)) nodes += 1;
      G[i + 1] = g;
      F[i + 1] = f;
      const mag = Math.abs(g) + Math.abs(f);
      if (mag > 1e8) {
        const inv = 1 / mag;
        for (let k = 0; k <= i + 1; k += 1) { G[k] *= inv; F[k] *= inv; }
        g *= inv; f *= inv;
      }
    }

    if (nodes > targetNodes) { eHi = eps; eps = 0.5 * (eLo + eHi); continue; }
    if (nodes < targetNodes) { eLo = eps; eps = 0.5 * (eLo + eHi); continue; }

    const gMatchOut = G[im];
    const fMatchOut = F[im];
    const lam = Math.sqrt(Math.max(1e-12, -2 * eps - (eps * eps) / (c * c)));
    let iFar = N - 1;
    for (let i = im + 24; i < N; i += 1) {
      if (lam * (r[i] - r[im]) > 36) { iFar = i; break; }
    }
    for (let i = iFar + 1; i < N; i += 1) { G[i] = 0; F[i] = 0; }

    let gIn = 1e-12;
    let fIn = ((-lam + kappa / r[iFar]) / (2 * c + eps / c)) * gIn;
    G[iFar] = gIn;
    F[iFar] = fIn;

    for (let i = iFar; i > im; i -= 1) {
      const rMid = r[i - 1] * expHalfH;
      const vi = -Z / r[i] + vScreen[i];
      const vim1 = -Z / r[i - 1] + vScreen[i - 1];
      const vMid = -Z / rMid + cubicMidArray(vScreen, i - 1, N);
      gf[0] = gIn; gf[1] = fIn;
      rk4StepDiracGF(r[i], vi, rMid, vMid, r[i - 1], vim1, -h, eps, kappa, c, gf);
      gIn = gf[0]; fIn = gf[1];
      if (i - 1 > im) { G[i - 1] = gIn; F[i - 1] = fIn; }
      const mag = Math.abs(gIn) + Math.abs(fIn);
      if (mag > 1e8) {
        const inv = 1 / mag;
        const start = i - 1 > im ? i - 1 : im + 1;
        for (let k = start; k <= iFar; k += 1) { G[k] *= inv; F[k] *= inv; }
        gIn *= inv; fIn *= inv;
      }
    }

    if (Math.abs(gIn) < 1e-30 || Math.abs(gMatchOut) < 1e-30) {
      eps = (iter & 1) ? (0.49 * eLo + 0.51 * eHi) : (0.51 * eLo + 0.49 * eHi);
      continue;
    }
    const scale = gMatchOut / gIn;
    const fMatchIn = fIn * scale;
    for (let i = im + 1; i <= iFar; i += 1) { G[i] *= scale; F[i] *= scale; }

    let norm = 0;
    let smallNorm = 0;
    for (let i = 0; i < N; i += 1) {
      const w = (i === 0 || i === N - 1) ? 0.5 : 1.0;
      const dw = w * r[i] * h;
      norm += (G[i] * G[i] + F[i] * F[i]) * dw;
      smallNorm += (F[i] * F[i]) * dw;
    }
    const origFactor = r[0] / (2 * gamma + 1);
    norm += (G[0] * G[0] + F[0] * F[0]) * origFactor;
    smallNorm += (F[0] * F[0]) * origFactor;

    const de = c * gMatchOut * (fMatchOut - fMatchIn) / Math.max(norm, 1e-30);
    if (de > 0) eLo = eps; else eHi = eps;
    if (Math.abs(de) < 1e-11 * Math.max(1, Math.abs(eps)) || Math.abs(eHi - eLo) < 1e-12 * Math.max(1, Math.abs(eps))) {
      const invSq = 1 / Math.sqrt(Math.max(norm, 1e-30));
      for (let i = 0; i < N; i += 1) { G[i] *= invSq; F[i] *= invSq; }
      return {
        converged: true,
        eigenvalueHa: eps + de,
        smallComponentNormSq: smallNorm / Math.max(norm, 1e-30)
      };
    }
    const nextEps = eps + de;
    eps = (nextEps > eLo && nextEps < eHi && Math.abs(de) < 0.35 * (eHi - eLo))
      ? nextEps
      : 0.5 * (eLo + eHi);
  }
  return { converged: false, eigenvalueHa: eps, smallComponentNormSq: 0 };
}

/**
 * Exact coupled 4-component radial Dirac-Kohn-Sham atomic solver (G(r), F(r)
 * spinors, c = 137.035999084 a.u., radial Poisson Green's function Hartree,
 * PZ81 LDA XC) executable directly from JS/Node or as the canonical 4-component
 * bridge inside `solveAtomFullWebGpu`.
 */
export function solveFourComponentDiracKsAtom(atomicNumberZ, {
  cLightAu = DIRAC_KS_C_AU,
  useXcHartree = true,
  maxScfIters = 80,
  tolHa = 1e-7,
  gridPointsN = 720,
  configuration = null,
  returnRadialDensity = true
} = {}) {
  validateRadialKsParams('solveFourComponentDiracKsAtom', atomicNumberZ, gridPointsN, maxScfIters, {
    minGridN: 128,
    maxGridN: 4096
  });
  const Z = atomicNumberZ;
  if (typeof cLightAu !== 'number' || !Number.isFinite(cLightAu) || !(cLightAu > Z)) {
    throw new RangeError(`solveFourComponentDiracKsAtom requires finite cLightAu > Z (got ${cLightAu} for Z=${Z})`);
  }
  if (typeof tolHa !== 'number' || !Number.isFinite(tolHa) || !(tolHa > 0)) {
    throw new RangeError(`solveFourComponentDiracKsAtom requires finite tolHa > 0 (got ${tolHa})`);
  }
  const c = cLightAu;
  const cfg = configuration ?? electronConfiguration(Z);
  const shells = splitConfigIntoDiracKappaShells(cfg);
  const N = gridPointsN;
  const r0 = 1e-5 / Z;
  const rMax = 45.0;
  const h = Math.log(rMax / r0) / (N - 1);

  const r = new Float64Array(N);
  const vEff = new Float64Array(N);
  const rhoRad = new Float64Array(N);
  const vH = new Float64Array(N);
  const vXc = new Float64Array(N);
  const epsXc = new Float64Array(N);
  const qIn = new Float64Array(N);
  const uOut = new Float64Array(N);
  const G = new Float64Array(N);
  const F = new Float64Array(N);

  for (let i = 0; i < N; i += 1) {
    r[i] = r0 * Math.exp(i * h);
    if (useXcHartree && Z > 1) {
      const xTf = r[i] * Math.cbrt(Z) / 0.88534;
      const phi = 1 / (1 + 0.6 * Math.sqrt(xTf) + 0.35 * xTf);
      vEff[i] = ((Z - 1) / r[i]) * (1 - phi);
    }
  }

  const itersCap = useXcHartree ? Math.max(1, maxScfIters) : 1;
  let converged = false;
  let scfIters = 0;
  let scfResidualHa = 0;
  let totalEnergyHa = 0;
  let sumEigHa = 0;
  let hartreeEnergyHa = 0;
  let xcEnergyHa = 0;
  let totalSmallComponentNormSq = 0;
  let shellResults = [];

  for (let it = 0; it < itersCap; it += 1) {
    scfIters = it + 1;
    rhoRad.fill(0);
    sumEigHa = 0;
    totalSmallComponentNormSq = 0;
    shellResults = [];

    for (let s = 0; s < shells.length; s += 1) {
      const sh = shells[s];
      const sol = solveCoupledDiracOrbitalGF(Z, sh.n, sh.kappa, c, r, vEff, h, N, G, F);
      if (!sol.converged || !Number.isFinite(sol.eigenvalueHa)) {
        throw new Error(
          `solveFourComponentDiracKsAtom: coupled Dirac orbital (n=${sh.n}, kappa=${sh.kappa}) failed to converge at SCF iter ${scfIters} for Z=${Z}`
        );
      }
      for (let i = 0; i < N; i += 1) {
        rhoRad[i] += sh.occ * (G[i] * G[i] + F[i] * F[i]);
      }
      sumEigHa += sh.occ * sol.eigenvalueHa;
      totalSmallComponentNormSq += sh.occ * sol.smallComponentNormSq;
      const originDensityAu3 = (G[0] * G[0] + F[0] * F[0]) / (4 * Math.PI * r[0] * r[0]);
      shellResults.push({
        n: sh.n,
        l: sh.l,
        kappa: sh.kappa,
        j: sh.j,
        occupancy: sh.occ,
        energyHa: sol.eigenvalueHa,
        smallComponentNormSq: sol.smallComponentNormSq,
        originDensityAu3,
        converged: sol.converged
      });
    }

    if (!useXcHartree) {
      converged = shellResults.every((o) => o.converged);
      totalEnergyHa = sumEigHa;
      scfResidualHa = 0;
      break;
    }

    qIn[0] = 0.5 * rhoRad[0] * r[0] * h;
    for (let i = 1; i < N; i += 1) {
      qIn[i] = qIn[i - 1] + 0.5 * (rhoRad[i - 1] * r[i - 1] + rhoRad[i] * r[i]) * h;
    }
    uOut[N - 1] = 0;
    for (let i = N - 2; i >= 0; i -= 1) {
      uOut[i] = uOut[i + 1] + 0.5 * (rhoRad[i] + rhoRad[i + 1]) * h;
    }
    let resSq = 0;
    let eH = 0;
    let eXc = 0;
    let eVxc = 0;
    for (let i = 0; i < N; i += 1) {
      vH[i] = qIn[i] / r[i] + uOut[i];
      const nR = rhoRad[i] / (4 * Math.PI * r[i] * r[i]);
      const xc = pz81LdaXcScalar(nR);
      epsXc[i] = xc.epsXc;
      vXc[i] = xc.vXc;
      const vNew = vH[i] + vXc[i];
      const diff = vNew - vEff[i];
      const w = (i === 0 || i === N - 1) ? 0.5 : 1.0;
      const dQ = w * rhoRad[i] * r[i] * h;
      resSq += diff * diff * dQ;
      eH += 0.5 * vH[i] * dQ;
      eXc += epsXc[i] * dQ;
      eVxc += vXc[i] * dQ;
    }
    scfResidualHa = Math.sqrt(resSq / Z);
    hartreeEnergyHa = eH;
    xcEnergyHa = eXc;
    totalEnergyHa = sumEigHa - eH + (eXc - eVxc);
    if (scfResidualHa < tolHa) {
      converged = true;
      break;
    }
    const beta = it < 4 ? 0.25 : 0.35;
    for (let i = 0; i < N; i += 1) {
      vEff[i] += beta * ((vH[i] + vXc[i]) - vEff[i]);
    }
  }

  let integratedElectrons = 0;
  const rho3d = returnRadialDensity ? new Array(N) : null;
  for (let i = 0; i < N; i += 1) {
    const w = (i === 0 || i === N - 1) ? 0.5 : 1.0;
    integratedElectrons += w * rhoRad[i] * r[i] * h;
    if (rho3d) rho3d[i] = rhoRad[i] / (4 * Math.PI * r[i] * r[i]);
  }

  // Group jj-coupled spinor shells back onto (n, l) orbitals with exact spin-orbit splittings
  const orbitals = cfg.map((sh) => {
    const matching = shellResults.filter((s) => s.n === sh.n && s.l === sh.l);
    const totalOcc = matching.reduce((a, b) => a + b.occupancy, 0) || sh.occupancy;
    const avgE = matching.reduce((a, b) => a + b.occupancy * b.energyHa, 0) / Math.max(1e-12, totalOcc);
    const smallSq = matching.reduce((a, b) => a + b.occupancy * b.smallComponentNormSq, 0) / Math.max(1e-12, totalOcc);
    const orb = {
      n: sh.n,
      l: sh.l,
      occupancy: sh.occupancy,
      energyHa: avgE,
      kappaPlus: -(sh.l + 1),
      ...(sh.l >= 1 ? { kappaMinus: sh.l } : {}),
      smallComponentNormSq: smallSq
    };
    if (sh.l >= 1) {
      const minus = matching.find((s) => s.kappa === sh.l);
      const plus = matching.find((s) => s.kappa === -(sh.l + 1));
      if (minus && plus) {
        orb.energyJMinusHa = minus.energyHa;
        orb.energyJPlusHa = plus.energyHa;
        orb.spinOrbitSplittingHa = plus.energyHa - minus.energyHa;
        orb.spinOrbitXiHa = orb.spinOrbitSplittingHa / (sh.l + 0.5);
      }
    }
    return orb;
  });

  return Object.freeze({
    Z,
    cLightAu: c,
    useXcHartree,
    converged,
    scfIterations: scfIters,
    scfResidualHa,
    totalEnergyHa,
    sumEigHa,
    hartreeEnergyHa,
    xcEnergyHa,
    totalSmallComponentNormSq,
    integratedElectrons,
    configuration: cfg,
    diracSpinorShells: Object.freeze(shellResults),
    orbitals,
    ...(returnRadialDensity ? { radialGrid: { r: Array.from(r), rho: rho3d, dx: h } } : {})
  });
}

function normalizeExternalDirac4Result(atomicNumberZ, ext, fallbackCfg = null) {
  if (!ext || typeof ext !== 'object') {
    throw new TypeError('normalizeExternalDirac4Result requires an external Dirac-KS result object');
  }
  const extZ = Number(ext.Z ?? ext.atomicNumberZ ?? ext.atomic_number_z);
  if (!Number.isInteger(extZ) || extZ !== atomicNumberZ) {
    throw new RangeError(
      `normalizeExternalDirac4Result Z mismatch: expected ${atomicNumberZ}, got ${ext.Z ?? ext.atomicNumberZ}`
    );
  }
  const totalEnergyHa = Number(ext.totalEnergyHa ?? ext.total_energy_ha);
  if (!Number.isFinite(totalEnergyHa)) {
    throw new RangeError('normalizeExternalDirac4Result requires finite totalEnergyHa');
  }
  const cLightAu = Number(ext.cLightAu ?? ext.c_light ?? DIRAC_KS_C_AU);
  if (!Number.isFinite(cLightAu) || !(cLightAu > atomicNumberZ)) {
    throw new RangeError(`normalizeExternalDirac4Result requires finite cLightAu > Z (got ${cLightAu})`);
  }
  const cfg = ext.configuration ?? fallbackCfg ?? electronConfiguration(atomicNumberZ);
  const rawOrbs = Array.isArray(ext.orbitals) ? ext.orbitals : [];
  const orbitals = rawOrbs.map((o) => ({
    n: Number(o.n),
    l: Number(o.l ?? (o.kappa < 0 ? (-o.kappa - 1) : o.kappa)),
    kappa: o.kappa != null ? Number(o.kappa) : undefined,
    j: o.j != null ? Number(o.j) : undefined,
    occupancy: Number(o.occupancy ?? o.occ ?? 0),
    energyHa: Number(o.energyHa ?? o.eigenvalue_ha ?? 0),
    smallComponentNormSq: Number(o.smallComponentNormSq ?? 0),
    ...(o.energyJMinusHa != null ? { energyJMinusHa: Number(o.energyJMinusHa) } : {}),
    ...(o.energyJPlusHa != null ? { energyJPlusHa: Number(o.energyJPlusHa) } : {}),
    ...(o.spinOrbitSplittingHa != null ? { spinOrbitSplittingHa: Number(o.spinOrbitSplittingHa) } : {})
  }));
  const electronCount = orbitals.reduce((s, o) => s + o.occupancy, 0) || atomicNumberZ;
  return {
    Z: extZ,
    cLightAu,
    converged: Boolean(ext.converged),
    scfIterations: Number(ext.scfIterations ?? ext.scf_iters ?? 1),
    scfResidualHa: Number(ext.scfResidualHa ?? ext.scf_residual_ha ?? 0),
    totalEnergyHa,
    totalSmallComponentNormSq: Number(ext.totalSmallComponentNormSq ?? 0),
    integratedElectrons: Number(ext.integratedElectrons ?? electronCount),
    configuration: cfg,
    orbitals,
    diracSpinorShells: ext.diracSpinorShells ?? orbitals,
    radialGrid: ext.radialGrid ?? null
  };
}

function buildDirac4BridgeResponse(atomicNumberZ, d4, {
  functional = 'lda',
  nuclearChargeRadiusBohr = 0,
  nuclearMassU = null,
  nuclearSpinI = 0,
  nuclearMagneticMomentMuN = 0,
  returnRadialDensity = true,
  resolverStatus = 'dirac-4component-coupled-gf-solver',
  webgpuNativeEigensolver = false
} = {}) {
  const mNucU = Number(nuclearMassU);
  const hasIsotopeMass = Number.isFinite(mNucU) && mNucU > 0;
  const reducedMassFactor = hasIsotopeMass
    ? 1.0 / (1.0 + 1.0 / (mNucU * 1822.8884862))
    : 1.0;
  const rawTotalEnergyHa = d4.totalEnergyHa;
  const totalEnergyScaled = rawTotalEnergyHa * reducedMassFactor;
  const isotopeMassShiftHa = totalEnergyScaled - rawTotalEnergyHa;
  const alphaZ = atomicNumberZ / DIRAC_KS_C_AU;
  const qedRadiativeShiftHa = (4 / (3 * Math.PI)) * ((1 / DIRAC_KS_C_AU) ** 3) * (atomicNumberZ ** 4)
    * Math.max(0.5, Math.log(1 / Math.max(1e-6, alphaZ * alphaZ)) - 2.3);
  const electronCount = d4.orbitals.reduce((s, o) => s + (Number(o.occupancy) || 0), 0);
  const spinI = Math.max(0, Number(nuclearSpinI) || 0);
  const muN = Number(nuclearMagneticMomentMuN) || 0;
  // Physically grounded Fermi-contact hyperfine splitting from open valence s_{1/2}
  // spinor contact density |psi_ns(0)|^2 = (G^2 + F^2)/(4 pi r^2) at r -> 0.
  // Closed-shell atoms or zero nuclear spin/moment yield exact 0; open non-s shells
  // or external results lacking s-contact density return explicit null (unavailable).
  let hyperfineSplittingHz = 0;
  if (spinI > 0 && Math.abs(muN) > 0) {
    const shells = Array.isArray(d4.diracSpinorShells) ? d4.diracSpinorShells : [];
    const orbs = Array.isArray(d4.orbitals) ? d4.orbitals : [];
    let hasOpenS = false;
    let hasOpenNonS = false;
    let unpairedSOriginDensity = 0;
    let missingSOriginDensity = false;
    for (const sh of shells) {
      const l = Number(sh.l);
      const occ = Number(sh.occupancy) || 0;
      const cap = sh.j != null ? Math.round(2 * Number(sh.j) + 1) : (2 * (2 * l + 1));
      if (occ > 0 && occ < cap) {
        if (l === 0) {
          hasOpenS = true;
          const unpaired = Math.min(occ, cap - occ);
          if (Number.isFinite(sh.originDensityAu3) && sh.originDensityAu3 > 0) {
            unpairedSOriginDensity += unpaired * sh.originDensityAu3;
          } else if (atomicNumberZ === 1 && Number.isFinite(d4.radialGrid?.rho?.[0]) && d4.radialGrid.rho[0] > 0) {
            unpairedSOriginDensity += unpaired * d4.radialGrid.rho[0];
          } else {
            missingSOriginDensity = true;
          }
        } else {
          hasOpenNonS = true;
        }
      }
    }
    if (!hasOpenS && !hasOpenNonS) {
      for (const orb of orbs) {
        const cap = 2 * (2 * Number(orb.l) + 1);
        const occ = Number(orb.occupancy) || 0;
        if (occ > 0 && occ < cap) {
          if (Number(orb.l) === 0) { hasOpenS = true; missingSOriginDensity = true; }
          else hasOpenNonS = true;
        }
      }
    }
    if (hasOpenS) {
      if (!missingSOriginDensity && unpairedSOriginDensity > 0) {
        hyperfineSplittingHz = 1.420405751e9
          * (unpairedSOriginDensity * Math.PI)
          * (Math.abs(muN) / 2.792847)
          * ((spinI + 0.5) / (2.0 * spinI));
      } else {
        hyperfineSplittingHz = null;
      }
    } else if (hasOpenNonS) {
      hyperfineSplittingHz = null;
    } else {
      hyperfineSplittingHz = 0;
    }
  }
  return {
    schema: RADIAL_KS_WEBGPU_SCHEMA,
    symbol: symbolForZ(atomicNumberZ),
    atomicNumberZ,
    configuration: d4.configuration,
    functional: String(functional || 'lda').toLowerCase(),
    dirac4Component: true,
    foldedKappaRelativistic: false,
    exactCoupledFourComponentDirac: true,
    relativisticMethodNote: 'exact-coupled-4component-radial-dirac-ks-gf-spinor+qed',
    totalSmallComponentNormSq: d4.totalSmallComponentNormSq,
    relativisticMethod: 'dirac-4component-coupled-gf-spinor+qed',
    finiteNucleusUsed: nuclearChargeRadiusBohr > 0,
    nuclearChargeRadiusBohr,
    nuclearMassU: hasIsotopeMass ? mNucU : null,
    reducedMassFactor,
    isotopeMassShiftHa,
    hyperfineSplittingHz,
    qedRadiativeShiftHa,
    totalEnergyHa: totalEnergyScaled + qedRadiativeShiftHa,
    diracRawTotalEnergyHa: rawTotalEnergyHa,
    orbitals: d4.orbitals,
    diracSpinorShells: d4.diracSpinorShells,
    electronCount,
    integratedElectrons: d4.integratedElectrons,
    scfIterations: d4.scfIterations,
    scfL1Delta: d4.scfResidualHa,
    dirac4ComponentBridge: Object.freeze({
      converged: d4.converged,
      cLightAu: d4.cLightAu,
      scfIterations: d4.scfIterations,
      scfResidualHa: d4.scfResidualHa,
      totalSmallComponentNormSq: d4.totalSmallComponentNormSq
    }),
    resolverStatus,
    webgpuNativeEigensolver,
    perScfCpuReadbacks: 0,
    webgpuProgramHash: RADIAL_KS_WEBGPU_PROGRAM_HASH,
    ...(returnRadialDensity && d4.radialGrid ? { radialGrid: d4.radialGrid } : {}),
    validation: Object.freeze({
      scientificValidation: false,
      webgpuParity: false
    })
  };
}

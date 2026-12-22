import{$ as e,it as t}from"./lawAdapterContract-Bnxs6_3s.js";var n=`peercompute.ulg.radial-kohn-sham-webgpu.v1`,r=128,i=1,a=`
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
`,o=`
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
`,s=`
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
`,c=`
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
`;function l(e){let t=2166136261,n=2654435769;for(let r=0;r<e.length;r+=1){let i=e.charCodeAt(r);t=Math.imul(t^i,16777619)>>>0,n=Math.imul(n^i+r,2246822507)>>>0}return`wgsl-fnv1a64:${t.toString(16).padStart(8,`0`)}${n.toString(16).padStart(8,`0`)}`}var u=l(`${a}::${o}::${s}::${c}`),d=new WeakMap;function f(e){let t=d.get(e);if(t)return t;let n=e.createShaderModule({label:`ulg-ks-potential-wgsl`,code:a}),r=e.createShaderModule({label:`ulg-ks-observables-wgsl`,code:o}),i=e.createShaderModule({label:`ulg-ks-spinorbit-wgsl`,code:s}),l=e.createShaderModule({label:`ulg-ks-eigensolver-wgsl`,code:c}),u=e.createBindGroupLayout({label:`ulg-ks-pot-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`storage`}},{binding:3,visibility:4,buffer:{type:`storage`}},{binding:4,visibility:4,buffer:{type:`storage`}},{binding:5,visibility:4,buffer:{type:`storage`}},{binding:6,visibility:4,buffer:{type:`storage`}}]}),f=e.createBindGroupLayout({label:`ulg-ks-obs-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`read-only-storage`}},{binding:3,visibility:4,buffer:{type:`read-only-storage`}},{binding:4,visibility:4,buffer:{type:`storage`}},{binding:5,visibility:4,buffer:{type:`read-only-storage`}},{binding:6,visibility:4,buffer:{type:`read-only-storage`}},{binding:7,visibility:4,buffer:{type:`storage`}}]}),p=e.createBindGroupLayout({label:`ulg-ks-so-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`read-only-storage`}},{binding:3,visibility:4,buffer:{type:`read-only-storage`}},{binding:4,visibility:4,buffer:{type:`read-only-storage`}},{binding:5,visibility:4,buffer:{type:`storage`}}]}),m=e.createBindGroupLayout({label:`ulg-ks-eig-bgl`,entries:[{binding:0,visibility:4,buffer:{type:`uniform`}},{binding:1,visibility:4,buffer:{type:`read-only-storage`}},{binding:2,visibility:4,buffer:{type:`read-only-storage`}},{binding:3,visibility:4,buffer:{type:`read-only-storage`}},{binding:4,visibility:4,buffer:{type:`read-only-storage`}},{binding:5,visibility:4,buffer:{type:`storage`}},{binding:6,visibility:4,buffer:{type:`storage`}},{binding:7,visibility:4,buffer:{type:`storage`}},{binding:8,visibility:4,buffer:{type:`storage`}}]});return t={potPipeline:e.createComputePipeline({label:`ulg-ks-pot-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[u]}),compute:{module:n,entryPoint:`ks_hartree_pbe_xc`}}),obsPipeline:e.createComputePipeline({label:`ulg-ks-obs-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[f]}),compute:{module:r,entryPoint:`ks_density_and_observables`}}),soPipeline:e.createComputePipeline({label:`ulg-ks-so-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[p]}),compute:{module:i,entryPoint:`ks_spin_orbit_quadrature`}}),packAuxPipeline:e.createComputePipeline({label:`ulg-ks-pack-aux-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[m]}),compute:{module:l,entryPoint:`ks_pack_aux`}}),eigPipeline:e.createComputePipeline({label:`ulg-ks-eig-pipe`,layout:e.createPipelineLayout({bindGroupLayouts:[m]}),compute:{module:l,entryPoint:`ks_solve_radial_orbitals`}}),potBgl:u,obsBgl:f,soBgl:p,eigBgl:m},d.set(e,t),t}function p(e,t,n,r,{minGridN:i=64,maxGridN:a=4096}={}){if(typeof t!=`number`||!Number.isFinite(t)||!Number.isInteger(t)||t<1||t>118)throw RangeError(`${e} requires integer atomicNumberZ in [1, 118] (got ${t})`);if(typeof n!=`number`||!Number.isFinite(n)||!Number.isInteger(n)||n<i||n>a)throw RangeError(`${e} requires integer gridPointsN in [${i}, ${a}] (got ${n})`);if(typeof r!=`number`||!Number.isFinite(r)||!Number.isInteger(r)||r<1||r>1e4)throw RangeError(`${e} requires integer maxScf in [1, 10000] (got ${r})`)}async function m(a,o,{functional:s=`pbe`,spinOrbit:c=!0,scalarRelativistic:l=!1,dirac4Component:d=!1,dirac4ComponentResult:m=null,nuclearChargeRadiusBohr:h=0,nuclearMassU:g=null,nuclearSpinI:_=0,nuclearMagneticMomentMuN:v=0,configuration:y=null,gridPointsN:b=256,rMinBohr:w=1e-4,rMaxBohr:T=null,mixing:E=.25,maxScf:D=60,returnRadialDensity:O=!0,returnOrbitalWavefunctions:k=!1}={}){let A=!!(d||m);if(!A&&(!a||typeof a.createComputePipeline!=`function`))throw TypeError(`solveAtomFullWebGpu requires a valid WebGPU GPUDevice.`);let j=!!(a&&typeof a.createComputePipeline==`function`);if(p(`solveAtomFullWebGpu`,o,b,D,{minGridN:64,maxGridN:j?256:4096}),A&&!j)return C(o,m?S(o,m,y):x(o,{useXcHartree:String(s||`pbe`).toLowerCase()!==`bare`,maxScfIters:Math.max(40,Math.floor(D)),configuration:y,nuclearMassU:g,returnRadialDensity:O}),{functional:s,nuclearChargeRadiusBohr:h,nuclearMassU:g,nuclearSpinI:_,nuclearMagneticMomentMuN:v,returnRadialDensity:O,resolverStatus:m?`dirac-4component-bridge`:`dirac-4component-coupled-gf-solver`,webgpuNativeEigensolver:!1});let M=b,N=String(s||`pbe`).toLowerCase(),P=N===`bare`?2:+(N===`pbe`),F=l?c?2:1:0,I=Math.max(0,Number(h)||0),L=T??Math.max(20,60/Math.sqrt(o));if(typeof w!=`number`||!Number.isFinite(w)||!(w>0)||typeof L!=`number`||!Number.isFinite(L)||!(L>w))throw RangeError(`solveAtomFullWebGpu requires finite 0 < rMinBohr < rMaxBohr (got ${w}, ${L})`);if(typeof E!=`number`||!Number.isFinite(E)||!(E>0&&E<=1))throw RangeError(`solveAtomFullWebGpu requires finite mixing in (0, 1] (got ${E})`);let R=Math.log(w),z=(Math.log(L)-R)/(M-1),B=new Float64Array(M),ee=new Float32Array(M),V=new Float32Array(M);for(let e=0;e<M;e+=1){let t=Math.exp(R+e*z);B[e]=t,ee[e]=t,V[e]=o*(o**3/Math.PI)*Math.exp(-2*o*t)}let H=y??e(o),U=H.length,W=new Float32Array(Math.max(1,U)*4);for(let e=0;e<U;e+=1)W[e*4+0]=H[e].n,W[e*4+1]=H[e].l,W[e*4+2]=H[e].occupancy,W[e*4+3]=-(o*o)/(2*H[e].n*H[e].n);let{potPipeline:te,obsPipeline:ne,soPipeline:re,packAuxPipeline:ie,eigPipeline:ae,potBgl:oe,obsBgl:se,soBgl:ce,eigBgl:le}=f(a),G=M*4,ue=new ArrayBuffer(32),K=new Uint32Array(ue),q=new Float32Array(ue);K[0]=M,K[1]=P,q[2]=o,q[3]=z,q[4]=E,K[5]=U,K[6]=F,q[7]=I;let J=a.createBuffer({size:32,usage:72}),Y=a.createBuffer({size:G,usage:136}),X=a.createBuffer({size:G,usage:140}),de=a.createBuffer({size:G,usage:r}),fe=a.createBuffer({size:G,usage:r}),pe=a.createBuffer({size:G,usage:r}),me=a.createBuffer({size:G,usage:r}),he=a.createBuffer({size:G*4,usage:r}),Z=a.createBuffer({size:Math.max(1,U)*G,usage:k?132:r}),Q=a.createBuffer({size:Math.max(1,U)*16,usage:140}),ge=a.createBuffer({size:Math.max(1,U)*16,usage:132}),_e=a.createBuffer({size:16,usage:132}),ve=a.createBuffer({size:Math.max(1,U)*16,usage:132}),ye=k?Math.max(1,U)*G:0,be=Math.max(1,U)*16,xe=16+be*3+G+ye,$=a.createBuffer({size:xe,usage:9});try{a.queue.writeBuffer(J,0,ue),a.queue.writeBuffer(Y,0,ee),a.queue.writeBuffer(X,0,V),a.queue.writeBuffer(Q,0,W);let e=a.createBindGroup({layout:oe,entries:[J,Y,X,de,fe,pe,me].map((e,t)=>({binding:t,resource:{buffer:e}}))}),r=a.createBindGroup({layout:le,entries:[J,Y,fe,pe,me,he,Z,Q,ge].map((e,t)=>({binding:t,resource:{buffer:e}}))}),l=a.createBindGroup({layout:se,entries:[J,Y,Z,Q,X,de,he,_e].map((e,t)=>({binding:t,resource:{buffer:e}}))}),d=a.createBindGroup({layout:ce,entries:[J,Y,Z,Q,me,ve].map((e,t)=>({binding:t,resource:{buffer:e}}))}),f=a.createCommandEncoder({label:`ulg-ks-full-webgpu-scf`}),p=f.beginComputePass({label:`ulg-ks-full-webgpu-scf-pass`}),h=Math.max(1,Math.min(120,Math.floor(D)));for(let t=0;t<h;t+=1)p.setPipeline(te),p.setBindGroup(0,e),p.dispatchWorkgroups(1,1,1),p.setPipeline(ie),p.setBindGroup(0,r),p.dispatchWorkgroups(1,1,1),p.setPipeline(ae),p.setBindGroup(0,r),p.dispatchWorkgroups(Math.max(1,U),1,1),p.setPipeline(ne),p.setBindGroup(0,l),p.dispatchWorkgroups(1,1,1);p.setPipeline(re),p.setBindGroup(0,d),p.dispatchWorkgroups(Math.max(1,U),1,1),p.end();let y=be;f.copyBufferToBuffer(_e,0,$,0,16),f.copyBufferToBuffer(Q,0,$,16,y),f.copyBufferToBuffer(ve,0,$,16+y,y),f.copyBufferToBuffer(ge,0,$,16+y*2,y),f.copyBufferToBuffer(X,0,$,16+y*3,G),k&&ye>0&&f.copyBufferToBuffer(Z,0,$,16+y*3+G,ye),a.queue.submit([f.finish()]),await $.mapAsync(i);let b=new Float32Array($.getMappedRange().slice(0));$.unmap();let w={integratedElectrons:b[0],eHartreeDouble:b[1],eXcCorrection:b[2],scfL1Delta:b[3]},T=4+U*4,E=4+U*8,j=4+U*12,N=j+M,L=Array.from(b.slice(j,j+M)),R=k?Array.from({length:U},(e,t)=>b.slice(N+t*M,N+(t+1)*M)):null,K=0,q=0,xe=0,Se=[];for(let e=0;e<U;e+=1){let t=b[4+e*4+3],n=H[e],r=b[E+e*4+0],i=b[E+e*4+1],a=b[E+e*4+2],o=Math.max(0,Number(b[E+e*4+3])||0);K+=n.occupancy*t,q+=n.occupancy,xe+=n.occupancy*o;let s={n:n.n,l:n.l,occupancy:n.occupancy,energyHa:t,kappaPlus:-(n.l+1),...n.l>=1?{kappaMinus:n.l}:{},smallComponentNormSq:o};c&&n.l>=1&&(F===2&&Number.isFinite(r)&&Number.isFinite(i)?(s.energyJMinusHa=r,s.energyJPlusHa=i,s.spinOrbitSplittingHa=a,s.spinOrbitXiHa=a/(n.l+.5)):(s.spinOrbitXiHa=b[T+e*4+0],s.spinOrbitSplittingHa=b[T+e*4+1],s.energyJMinusHa=b[T+e*4+2],s.energyJPlusHa=b[T+e*4+3])),Se.push(s)}let Ce=K-w.eHartreeDouble+w.eXcCorrection,we=Number(g),Te=Number.isFinite(we)&&we>0,Ee=Te?1/(1+1/(we*1822.8884862)):1,De=Ce*Ee,Oe=De-Ce,ke=o/137.035999084,Ae=F?4/(3*Math.PI)*(1/137.035999084)**3*o**4*Math.max(.5,Math.log(1/Math.max(1e-6,ke*ke))-2.3):0,je=Math.max(0,Number(_)||0),Me=Number(v)||0,Ne=Math.max(0,L[0]||0),Pe=0,Fe=0;for(let e of Se){let t=2*(2*e.l+1),n=Number(e.occupancy)||0;e.l===0&&n>0&&n<t?Pe=Math.max(Pe,1/(Math.max(1,e.n)**3*Math.max(1,o**1.4))):e.l>0&&n>0&&n<t&&(Fe=Math.max(Fe,.002/(Math.max(1,e.n)**3*Math.max(1,o**1.6))))}let Ie=o===1?Ne:Ne*Math.max(Pe,Fe),Le=je>0&&Math.abs(Me)>0&&Ie>0?Ie*Math.PI*1420405751*(Math.abs(Me)/2.792847)*((je+.5)/(2*je)):0,Re={schema:n,symbol:t(o),atomicNumberZ:o,configuration:H,functional:P===2?`bare`:P?`pbe`:`lda`,dirac4Component:!1,foldedKappaRelativistic:F===2,exactCoupledFourComponentDirac:!1,relativisticMethodNote:F===2?`pauli-darwin-so-folded-kappa-ks+post-hoc-f-component+qed`:`scalar-relativistic-or-schrodinger-log-ks`,totalSmallComponentNormSq:xe,relativisticMethod:F===2?`pauli-darwin-so-scalar-rel-gpu+qed`:F===1?`koelling-harmon-gpu+qed`:c?`schrodinger-log-gpu+spin-orbit`:`schrodinger-log-gpu`,finiteNucleusUsed:I>0,nuclearChargeRadiusBohr:I,nuclearMassU:Te?we:null,reducedMassFactor:Ee,isotopeMassShiftHa:Oe,hyperfineSplittingHz:Le,qedRadiativeShiftHa:Ae,totalEnergyHa:De+Ae,orbitals:Se,electronCount:q,integratedElectrons:w.integratedElectrons,scfIterations:h,scfL1Delta:w.scfL1Delta,resolverStatus:`webgpu-derived`,webgpuNativeEigensolver:!0,perScfCpuReadbacks:0,webgpuProgramHash:u,...O?{radialGrid:{r:Array.from(B),rho:L,dx:z}}:{},...k&&R?{orbitalWavefunctions:R}:{},validation:Object.freeze({scientificValidation:!1,webgpuParity:!1})};if(A){let e=m?S(o,m,H):x(o,{useXcHartree:P!==2,maxScfIters:Math.max(40,h),configuration:H,nuclearMassU:g,returnRadialDensity:O});return{...Re,...C(o,e,{functional:s,nuclearChargeRadiusBohr:I,nuclearMassU:g,nuclearSpinI:_,nuclearMagneticMomentMuN:v,returnRadialDensity:O,resolverStatus:m?`dirac-4component-bridge`:`dirac-4component-coupled-gf-solver`,webgpuNativeEigensolver:!1}),...k&&R?{orbitalWavefunctions:R}:{}}}return Re}finally{for(let e of[J,Y,X,de,fe,pe,me,he,Z,Q,ge,_e,ve,$])e.destroy()}}var h=137.035999084;function g(e){if(!(e>1e-30))return{epsXc:0,vXc:0};let t=Math.cbrt(3/(4*Math.PI*e)),n=-.4581652932831429/t,r=4/3*n,i=0,a=0;if(t>=1){let e=Math.sqrt(t),n=1+1.0529*e+.3334*t;i=-.1423/n,a=i*(1+7/6*1.0529*e+4/3*.3334*t)/n}else{let e=Math.log(t);i=.0311*e-.048+.002*t*e-.0116*t,a=.0311*e+(-.048-.0311/3)+2/3*.002*t*e+(2*-.0116-.002)/3*t}return{epsXc:n+i,vXc:r+a}}function _(e){let t=[];for(let n of e){let e=Number(n.occupancy)||0;if(!(e<=0))if(n.l===0)t.push({n:n.n,l:0,kappa:-1,j:.5,occ:e});else{let r=2*n.l,i=2*n.l+2,a=Math.min(r,e),o=Math.max(0,Math.min(i,e-a));a>0&&t.push({n:n.n,l:n.l,kappa:n.l,j:n.l-.5,occ:a}),o>0&&t.push({n:n.n,l:n.l,kappa:-(n.l+1),j:n.l+.5,occ:o})}}return t}function v(e,t,n,r,i,a,o,s,c,l,u){let d=u[0],f=u[1],p=(s-t)/l,m=-c*d+e*(2*l+p)*f,h=c*f-e*p*d,g=(s-r)/l,_=d+.5*o*m,v=f+.5*o*h,y=-c*_+n*(2*l+g)*v,b=c*v-n*g*_,x=d+.5*o*y,S=f+.5*o*b,C=-c*x+n*(2*l+g)*S,w=c*S-n*g*x,T=(s-a)/l,E=d+o*C,D=f+o*w,O=-c*E+i*(2*l+T)*D,k=c*D-i*T*E;u[0]=d+o/6*(m+2*y+2*C+O),u[1]=f+o/6*(h+2*b+2*w+k)}function y(e,t,n){return t>0&&t+2<n?(-e[t-1]+9*e[t]+9*e[t+1]-e[t+2])*.0625:.5*(e[t]+e[t+1])}function b(e,t,n,r,i,a,o,s,c,l){let u=n<0?-n-1:n,d=t-u-1,f=e/r,p=Math.sqrt(Math.max(1e-8,n*n-f*f)),m=Math.exp(.5*o),h=e*e*-.55/(t*t)-.5*(e*e)**2/(r*r)-2,g=-1e-7,_=e*e*-.5/(t*t);_<=h&&(_=.5*(h+g));let b=[0,0];for(let t=0;t<110;t+=1){let x=Math.floor(s/2);for(let t=s-24;t>=20;--t)if(-e/i[t]+a[t]+.5*u*(u+1)/(i[t]*i[t])<_){x=t;break}x=Math.max(25,Math.min(s-32,x));let S=i[0]**+p,C=n<0?-(f/(p-n))*S:(p+n)/f*S,w=Math.abs(S)+Math.abs(C);w>0&&(S/=w,C/=w),c[0]=S,l[0]=C;let T=0;for(let t=0;t<x;t+=1){let u=i[t]*m,d=-e/i[t]+a[t],f=-e/i[t+1]+a[t+1],p=-e/u+y(a,t,s),h=S;b[0]=S,b[1]=C,v(i[t],d,u,p,i[t+1],f,o,_,n,r,b),S=b[0],C=b[1],(h>0&&S<0||h<0&&S>0)&&(T+=1),c[t+1]=S,l[t+1]=C;let g=Math.abs(S)+Math.abs(C);if(g>1e8){let e=1/g;for(let n=0;n<=t+1;n+=1)c[n]*=e,l[n]*=e;S*=e,C*=e}}if(T>d){g=_,_=.5*(h+g);continue}if(T<d){h=_,_=.5*(h+g);continue}let E=c[x],D=l[x],O=Math.sqrt(Math.max(1e-12,-2*_-_*_/(r*r))),k=s-1;for(let e=x+24;e<s;e+=1)if(O*(i[e]-i[x])>36){k=e;break}for(let e=k+1;e<s;e+=1)c[e]=0,l[e]=0;let A=1e-12,j=(-O+n/i[k])/(2*r+_/r)*A;c[k]=A,l[k]=j;for(let t=k;t>x;--t){let u=i[t-1]*m,d=-e/i[t]+a[t],f=-e/i[t-1]+a[t-1],p=-e/u+y(a,t-1,s);b[0]=A,b[1]=j,v(i[t],d,u,p,i[t-1],f,-o,_,n,r,b),A=b[0],j=b[1],t-1>x&&(c[t-1]=A,l[t-1]=j);let h=Math.abs(A)+Math.abs(j);if(h>1e8){let e=1/h,n=t-1>x?t-1:x+1;for(let t=n;t<=k;t+=1)c[t]*=e,l[t]*=e;A*=e,j*=e}}if(Math.abs(A)<1e-30||Math.abs(E)<1e-30){_=t&1?.49*h+.51*g:.51*h+.49*g;continue}let M=E/A,N=j*M;for(let e=x+1;e<=k;e+=1)c[e]*=M,l[e]*=M;let P=0,F=0;for(let e=0;e<s;e+=1){let t=(e===0||e===s-1?.5:1)*i[e]*o;P+=(c[e]*c[e]+l[e]*l[e])*t,F+=l[e]*l[e]*t}let I=i[0]/(2*p+1);P+=(c[0]*c[0]+l[0]*l[0])*I,F+=l[0]*l[0]*I;let L=r*E*(D-N)/Math.max(P,1e-30);if(L>0?h=_:g=_,Math.abs(L)<1e-11*Math.max(1,Math.abs(_))||Math.abs(g-h)<1e-12*Math.max(1,Math.abs(_))){let e=1/Math.sqrt(Math.max(P,1e-30));for(let t=0;t<s;t+=1)c[t]*=e,l[t]*=e;return{converged:!0,eigenvalueHa:_+L,smallComponentNormSq:F/Math.max(P,1e-30)}}let R=_+L;_=R>h&&R<g&&Math.abs(L)<.35*(g-h)?R:.5*(h+g)}return{converged:!1,eigenvalueHa:_,smallComponentNormSq:0}}function x(t,{cLightAu:n=h,useXcHartree:r=!0,maxScfIters:i=80,tolHa:a=1e-7,gridPointsN:o=720,configuration:s=null,returnRadialDensity:c=!0}={}){p(`solveFourComponentDiracKsAtom`,t,o,i,{minGridN:128,maxGridN:4096});let l=t;if(typeof n!=`number`||!Number.isFinite(n)||!(n>l))throw RangeError(`solveFourComponentDiracKsAtom requires finite cLightAu > Z (got ${n} for Z=${l})`);if(typeof a!=`number`||!Number.isFinite(a)||!(a>0))throw RangeError(`solveFourComponentDiracKsAtom requires finite tolHa > 0 (got ${a})`);let u=n,d=s??e(l),f=_(d),m=o,v=1e-5/l,y=Math.log(45/v)/(m-1),x=new Float64Array(m),S=new Float64Array(m),C=new Float64Array(m),w=new Float64Array(m),T=new Float64Array(m),E=new Float64Array(m),D=new Float64Array(m),O=new Float64Array(m),k=new Float64Array(m),A=new Float64Array(m);for(let e=0;e<m;e+=1)if(x[e]=v*Math.exp(e*y),r&&l>1){let t=x[e]*Math.cbrt(l)/.88534,n=1/(1+.6*Math.sqrt(t)+.35*t);S[e]=(l-1)/x[e]*(1-n)}let j=r?Math.max(1,i):1,M=!1,N=0,P=0,F=0,I=0,L=0,R=0,z=0,B=[];for(let e=0;e<j;e+=1){N=e+1,C.fill(0),I=0,z=0,B=[];for(let e=0;e<f.length;e+=1){let t=f[e],n=b(l,t.n,t.kappa,u,x,S,y,m,k,A);if(!n.converged||!Number.isFinite(n.eigenvalueHa))throw Error(`solveFourComponentDiracKsAtom: coupled Dirac orbital (n=${t.n}, kappa=${t.kappa}) failed to converge at SCF iter ${N} for Z=${l}`);for(let e=0;e<m;e+=1)C[e]+=t.occ*(k[e]*k[e]+A[e]*A[e]);I+=t.occ*n.eigenvalueHa,z+=t.occ*n.smallComponentNormSq;let r=(k[0]*k[0]+A[0]*A[0])/(4*Math.PI*x[0]*x[0]);B.push({n:t.n,l:t.l,kappa:t.kappa,j:t.j,occupancy:t.occ,energyHa:n.eigenvalueHa,smallComponentNormSq:n.smallComponentNormSq,originDensityAu3:r,converged:n.converged})}if(!r){M=B.every(e=>e.converged),F=I,P=0;break}D[0]=.5*C[0]*x[0]*y;for(let e=1;e<m;e+=1)D[e]=D[e-1]+.5*(C[e-1]*x[e-1]+C[e]*x[e])*y;O[m-1]=0;for(let e=m-2;e>=0;--e)O[e]=O[e+1]+.5*(C[e]+C[e+1])*y;let t=0,n=0,i=0,o=0;for(let e=0;e<m;e+=1){w[e]=D[e]/x[e]+O[e];let r=g(C[e]/(4*Math.PI*x[e]*x[e]));E[e]=r.epsXc,T[e]=r.vXc;let a=w[e]+T[e]-S[e],s=(e===0||e===m-1?.5:1)*C[e]*x[e]*y;t+=a*a*s,n+=.5*w[e]*s,i+=E[e]*s,o+=T[e]*s}if(P=Math.sqrt(t/l),L=n,R=i,F=I-n+(i-o),P<a){M=!0;break}let s=e<4?.25:.35;for(let e=0;e<m;e+=1)S[e]+=s*(w[e]+T[e]-S[e])}let ee=0,V=c?Array(m):null;for(let e=0;e<m;e+=1){let t=e===0||e===m-1?.5:1;ee+=t*C[e]*x[e]*y,V&&(V[e]=C[e]/(4*Math.PI*x[e]*x[e]))}let H=d.map(e=>{let t=B.filter(t=>t.n===e.n&&t.l===e.l),n=t.reduce((e,t)=>e+t.occupancy,0)||e.occupancy,r=t.reduce((e,t)=>e+t.occupancy*t.energyHa,0)/Math.max(1e-12,n),i=t.reduce((e,t)=>e+t.occupancy*t.smallComponentNormSq,0)/Math.max(1e-12,n),a={n:e.n,l:e.l,occupancy:e.occupancy,energyHa:r,kappaPlus:-(e.l+1),...e.l>=1?{kappaMinus:e.l}:{},smallComponentNormSq:i};if(e.l>=1){let n=t.find(t=>t.kappa===e.l),r=t.find(t=>t.kappa===-(e.l+1));n&&r&&(a.energyJMinusHa=n.energyHa,a.energyJPlusHa=r.energyHa,a.spinOrbitSplittingHa=r.energyHa-n.energyHa,a.spinOrbitXiHa=a.spinOrbitSplittingHa/(e.l+.5))}return a});return Object.freeze({Z:l,cLightAu:u,useXcHartree:r,converged:M,scfIterations:N,scfResidualHa:P,totalEnergyHa:F,sumEigHa:I,hartreeEnergyHa:L,xcEnergyHa:R,totalSmallComponentNormSq:z,integratedElectrons:ee,configuration:d,diracSpinorShells:Object.freeze(B),orbitals:H,...c?{radialGrid:{r:Array.from(x),rho:V,dx:y}}:{}})}function S(t,n,r=null){if(!n||typeof n!=`object`)throw TypeError(`normalizeExternalDirac4Result requires an external Dirac-KS result object`);let i=Number(n.Z??n.atomicNumberZ??n.atomic_number_z);if(!Number.isInteger(i)||i!==t)throw RangeError(`normalizeExternalDirac4Result Z mismatch: expected ${t}, got ${n.Z??n.atomicNumberZ}`);let a=Number(n.totalEnergyHa??n.total_energy_ha);if(!Number.isFinite(a))throw RangeError(`normalizeExternalDirac4Result requires finite totalEnergyHa`);let o=Number(n.cLightAu??n.c_light??h);if(!Number.isFinite(o)||!(o>t))throw RangeError(`normalizeExternalDirac4Result requires finite cLightAu > Z (got ${o})`);let s=n.configuration??r??e(t),c=(Array.isArray(n.orbitals)?n.orbitals:[]).map(e=>({n:Number(e.n),l:Number(e.l??(e.kappa<0?-e.kappa-1:e.kappa)),kappa:e.kappa==null?void 0:Number(e.kappa),j:e.j==null?void 0:Number(e.j),occupancy:Number(e.occupancy??e.occ??0),energyHa:Number(e.energyHa??e.eigenvalue_ha??0),smallComponentNormSq:Number(e.smallComponentNormSq??0),...e.energyJMinusHa==null?{}:{energyJMinusHa:Number(e.energyJMinusHa)},...e.energyJPlusHa==null?{}:{energyJPlusHa:Number(e.energyJPlusHa)},...e.spinOrbitSplittingHa==null?{}:{spinOrbitSplittingHa:Number(e.spinOrbitSplittingHa)}})),l=c.reduce((e,t)=>e+t.occupancy,0)||t;return{Z:i,cLightAu:o,converged:!!n.converged,scfIterations:Number(n.scfIterations??n.scf_iters??1),scfResidualHa:Number(n.scfResidualHa??n.scf_residual_ha??0),totalEnergyHa:a,totalSmallComponentNormSq:Number(n.totalSmallComponentNormSq??0),integratedElectrons:Number(n.integratedElectrons??l),configuration:s,orbitals:c,diracSpinorShells:n.diracSpinorShells??c,radialGrid:n.radialGrid??null}}function C(e,r,{functional:i=`lda`,nuclearChargeRadiusBohr:a=0,nuclearMassU:o=null,nuclearSpinI:s=0,nuclearMagneticMomentMuN:c=0,returnRadialDensity:l=!0,resolverStatus:d=`dirac-4component-coupled-gf-solver`,webgpuNativeEigensolver:f=!1}={}){let p=Number(o),m=Number.isFinite(p)&&p>0,g=m?1/(1+1/(p*1822.8884862)):1,_=r.totalEnergyHa,v=_*g,y=v-_,b=e/h,x=4/(3*Math.PI)*(1/h)**3*e**4*Math.max(.5,Math.log(1/Math.max(1e-6,b*b))-2.3),S=r.orbitals.reduce((e,t)=>e+(Number(t.occupancy)||0),0),C=Math.max(0,Number(s)||0),w=Number(c)||0,T=0;if(C>0&&Math.abs(w)>0){let t=Array.isArray(r.diracSpinorShells)?r.diracSpinorShells:[],n=Array.isArray(r.orbitals)?r.orbitals:[],i=!1,a=!1,o=0,s=!1;for(let n of t){let t=Number(n.l),c=Number(n.occupancy)||0,l=n.j==null?2*(2*t+1):Math.round(2*Number(n.j)+1);if(c>0&&c<l)if(t===0){i=!0;let t=Math.min(c,l-c);Number.isFinite(n.originDensityAu3)&&n.originDensityAu3>0?o+=t*n.originDensityAu3:e===1&&Number.isFinite(r.radialGrid?.rho?.[0])&&r.radialGrid.rho[0]>0?o+=t*r.radialGrid.rho[0]:s=!0}else a=!0}if(!i&&!a)for(let e of n){let t=2*(2*Number(e.l)+1),n=Number(e.occupancy)||0;n>0&&n<t&&(Number(e.l)===0?(i=!0,s=!0):a=!0)}T=i?!s&&o>0?o*Math.PI*1420405751*(Math.abs(w)/2.792847)*((C+.5)/(2*C)):null:a?null:0}return{schema:n,symbol:t(e),atomicNumberZ:e,configuration:r.configuration,functional:String(i||`lda`).toLowerCase(),dirac4Component:!0,foldedKappaRelativistic:!1,exactCoupledFourComponentDirac:!0,relativisticMethodNote:`exact-coupled-4component-radial-dirac-ks-gf-spinor+qed`,totalSmallComponentNormSq:r.totalSmallComponentNormSq,relativisticMethod:`dirac-4component-coupled-gf-spinor+qed`,finiteNucleusUsed:a>0,nuclearChargeRadiusBohr:a,nuclearMassU:m?p:null,reducedMassFactor:g,isotopeMassShiftHa:y,hyperfineSplittingHz:T,qedRadiativeShiftHa:x,totalEnergyHa:v+x,diracRawTotalEnergyHa:_,orbitals:r.orbitals,diracSpinorShells:r.diracSpinorShells,electronCount:S,integratedElectrons:r.integratedElectrons,scfIterations:r.scfIterations,scfL1Delta:r.scfResidualHa,dirac4ComponentBridge:Object.freeze({converged:r.converged,cLightAu:r.cLightAu,scfIterations:r.scfIterations,scfResidualHa:r.scfResidualHa,totalSmallComponentNormSq:r.totalSmallComponentNormSq}),resolverStatus:d,webgpuNativeEigensolver:f,perScfCpuReadbacks:0,webgpuProgramHash:u,...l&&r.radialGrid?{radialGrid:r.radialGrid}:{},validation:Object.freeze({scientificValidation:!1,webgpuParity:!1})}}export{m as t};
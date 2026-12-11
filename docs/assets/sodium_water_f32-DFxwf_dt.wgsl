// ============================================================================
// ULG 2.0 Phase 10A — Multi-Material Reacting Sodium-Water Solver (WGSL)
// Zero-CAS Active-Grid SoA, <= 7 Storage Buffers/Stage, Bitwise Deterministic,
// Exact NIST-JANAF SRD 69 Stoichiometry (2 Na + 2 H2O -> 2 NaOH + H2).
// ============================================================================

struct SwParams {
  u0: vec4<u32>,
  u1: vec4<f32>,
  u2: vec4<f32>,
  u3: vec4<f32>,
  u4: vec4<f32>,
  u5: vec4<f32>,
  u6: vec4<f32>,
  u7: vec4<u32>,
};

const SW_M_NA: f32 = 0.02298977;
const SW_M_H2O: f32 = 0.01801528;
const SW_M_NAOH: f32 = 0.03999711;
const SW_M_H2: f32 = 0.00201588;
const SW_M_RXN: f32 = 0.08201010;
const SW_R_H2: f32 = 0.024580875;
const SW_RATIO_NA_W: f32 = 1.276126155;
const SW_RATIO_W_NA: f32 = 0.783621585;
const SW_CP_NA: f32 = 1230.0;
const SW_CP_H2O: f32 = 4184.0;
const SW_CP_NAOH: f32 = 1490.0;
const SW_CP_H2: f32 = 14304.0;
const SW_T_IGN_H2: f32 = 820.0;
const SW_H2_LHV: f32 = 1.2e8;

fn sw_is_nonfinite(x: f32) -> bool { return (bitcast<u32>(x) & 0x7F800000u) == 0x7F800000u; }
fn sw_t_ign_h2(u7_y: u32) -> f32 {
  if (u7_y == 0u) { return SW_T_IGN_H2; }
  let v = bitcast<f32>(u7_y);
  if (sw_is_nonfinite(v) || !(v > 0.0)) { return SW_T_IGN_H2; }
  return clamp(v, 200.0, 4500.0);
}
fn sw_pow_safe(b: f32, e: f32) -> f32 {
  if (e == 0.0) { return 1.0; }
  let ei = i32(trunc(e));
  if (abs(e) <= 16.0 && f32(ei) == e) {
    var n = abs(ei);
    var base = select(b, 1.0 / b, ei < 0);
    var acc = 1.0;
    for (var i = 0; i < 5; i = i + 1) {
      if ((n & 1) != 0) { acc = acc * base; }
      n = n >> 1;
      if (n == 0) { break; }
      base = base * base;
    }
    return acc;
  }
  return pow(max(abs(b), 1.0e-30), e);
}

fn sw_arrhenius_rate(T_k: f32, A_rxn: f32, Ea_R: f32) -> f32 {
  return (A_rxn * exp(max(-60.0, min(40.0, (-((Ea_R / max(T_k, 200.0))))))));
}
fn sw_water_tait_pressure(J: f32, K_w: f32) -> f32 {
  return ((K_w / 7.0) * (sw_pow_safe((1.0 / min(2.0, max(0.5, J))), 7.0) - 1.0));
}
fn sw_sodium_iso_pressure(J: f32, K_na: f32) -> f32 {
  return (K_na * ((J - 1.0) * J));
}
fn sw_sodium_iso_dp_dj(J: f32, K_na: f32) -> f32 {
  return (K_na * (J + (J - 1.0)));
}
fn sw_gas_ideal_pressure(rho_g: f32, R_spec: f32, T_k: f32) -> f32 {
  return (rho_g * (R_spec * T_k));
}
fn sw_gas_ideal_dp_drho(rho_g: f32, R_spec: f32, T_k: f32) -> f32 {
  return (R_spec * T_k);
}
fn sw_thermal_diffusivity(k_th: f32, rho: f32, cp: f32) -> f32 {
  return (k_th / max((rho * cp), 1.0));
}
fn sw_h2_flare_rate(T_k: f32, T_ign: f32, A_flare: f32) -> f32 {
  return (A_flare * (min(1.0, (max(0.0, (T_k - T_ign)) / 250.0)) * min(1.0, (max(0.0, (T_k - T_ign)) / 250.0))));
}

fn sw_bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f; let b = f - 1.0; let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}
fn sw_mat3_det(m: mat3x3<f32>) -> f32 { return dot(m[0], cross(m[1], m[2])); }
fn sw_species_cp(sp: vec4<f32>) -> f32 {
  return max(1.0e-6, sp.x * SW_CP_NA + sp.y * SW_CP_H2O + sp.z * SW_CP_NAOH + sp.w * SW_CP_H2);
}
fn sw_node_conductance(m_u: f32, C_u: f32, k_scale: f32, inv_dx: f32) -> f32 {
  let rho_s = max(m_u * inv_dx * inv_dx * inv_dx, 10.0);
  let cp_s = max(C_u / max(m_u, 1.0e-12), 200.0);
  let alpha_u = sw_thermal_diffusivity(8.0 * k_scale, rho_s, cp_s);
  return max(0.0, alpha_u * rho_s * cp_s / max(inv_dx, 1.0e-6));
}
fn sw_invert_enthalpy(H_in: f32, sp: vec4<f32>, t_melt: f32, l_fus: f32, t_boil: f32, l_vap: f32) -> vec4<f32> {
  let cp = sw_species_cp(sp);
  let q_fus = sp.x * l_fus;
  let q_vap = sp.y * l_vap;
  let h_min = cp * 200.0;
  let h_melt_lo = cp * t_melt;
  let h_melt_hi = h_melt_lo + q_fus;
  let h_boil_lo = h_melt_hi + cp * (t_boil - t_melt);
  let h_boil_hi = h_boil_lo + q_vap;
  let h_max = h_boil_hi + cp * (4500.0 - t_boil);
  let H = clamp(H_in, h_min, h_max);
  var T = 293.15; var am = 0.0; var av = 0.0;
  if (H <= h_melt_lo) {
    T = H / cp; am = 0.0; av = 0.0;
  } else if (H <= h_melt_hi) {
    T = t_melt; am = select(1.0, clamp((H - h_melt_lo) / max(q_fus, 1.0e-9), 0.0, 1.0), q_fus > 1.0e-9); av = 0.0;
  } else if (H <= h_boil_lo) {
    T = t_melt + (H - h_melt_hi) / cp; am = 1.0; av = 0.0;
  } else if (H <= h_boil_hi) {
    T = t_boil; am = 1.0; av = select(1.0, clamp((H - h_boil_lo) / max(q_vap, 1.0e-9), 0.0, 1.0), q_vap > 1.0e-9);
  } else {
    T = t_boil + (H - h_boil_hi) / cp; am = 1.0; av = 1.0;
  }
  return vec4<f32>(clamp(T, 200.0, 4500.0), am, av, H);
}
fn sw_eval_intra_rxn(M_Na: f32, M_H2O: f32, T_rxn: f32, A_eff: f32, Ea_R: f32, dt: f32) -> f32 {
  if (!(M_Na > 1.0e-9) || !(M_H2O > 1.0e-9)) { return 0.0; }
  let k_arr = sw_arrhenius_rate(T_rxn, A_eff, Ea_R);
  let geom = (2.0 * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9);
  let xi_na = M_Na / (2.0 * SW_M_NA);
  let xi_w = M_H2O / (2.0 * SW_M_H2O);
  let xi_max = min(xi_na, xi_w);
  let xi_cand = clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);
  let f_na_c = (2.0 * SW_M_NA * xi_cand) / M_Na;
  let f_w_c = (2.0 * SW_M_H2O * xi_cand) / M_H2O;
  if (!(f_na_c >= 1.0e-5) || !(f_w_c >= 1.0e-5)) { return 0.0; }
  return xi_cand;
}
fn sw_eval_face_rxn(
    M_Na_rem_src: f32, M_H2O_rem_dst: f32, T_src: f32, T_dst: f32,
    M_Na_tot_src: f32, M_H2O_tot_dst: f32, A_eff: f32, Ea_R: f32, dt: f32
) -> f32 {
  if (!(M_Na_rem_src > 1.0e-9) || !(M_H2O_rem_dst > 1.0e-9)) { return 0.0; }
  let T_face = clamp(0.5 * (T_src + T_dst), 200.0, 4500.0);
  let xi_na = M_Na_rem_src / (2.0 * SW_M_NA);
  let xi_w = M_H2O_rem_dst / (2.0 * SW_M_H2O);
  let xi_rem = min(xi_na, xi_w);
  let xi_cap = 0.08333333 * xi_rem;
  let k_arr = sw_arrhenius_rate(T_face, A_eff, Ea_R);
  let geom = (2.0 * min(M_Na_rem_src, M_H2O_rem_dst)) / max(M_Na_rem_src + M_H2O_rem_dst, 1.0e-9);
  let xi_cand = clamp(xi_rem * k_arr * geom * dt, 0.0, xi_cap);
  if (!((2.0 * SW_M_NA * xi_cand) >= 1.0e-5 * M_Na_tot_src) ||
      !((2.0 * SW_M_H2O * xi_cand) >= 1.0e-5 * M_H2O_tot_dst)) { return 0.0; }
  return xi_cand;
}
fn sw_compute_vis_rgba(sp: vec4<f32>, m_tot: f32, T_p: f32, am: f32, av: f32, q_rxn: f32) -> vec4<f32> {
  let inv_m = 1.0 / max(m_tot, 1.0e-9);
  let f_na = sp.x * inv_m; let f_h2o = sp.y * inv_m; let f_naoh = sp.z * inv_m; let f_h2 = sp.w * inv_m;
  let col_na = mix(vec3<f32>(0.84, 0.86, 0.90), vec3<f32>(0.94, 0.88, 0.78), am);
  let col_h2o = mix(vec3<f32>(0.08, 0.42, 0.78), vec3<f32>(0.80, 0.94, 1.00), av);
  let col_naoh = vec3<f32>(0.92, 0.94, 0.96);
  let col_h2 = vec3<f32>(0.65, 0.96, 1.00);
  var col = col_na * f_na + col_h2o * f_h2o + col_naoh * f_naoh + col_h2 * f_h2;
  let w_h2_vis = clamp(f_h2 * 30.0, 0.0, 0.85);
  col = mix(col, col_h2, w_h2_vis);
  let g_th = clamp((T_p - 460.0) / 720.0, 0.0, 1.0);
  let g_rxn = clamp(q_rxn / max(m_tot * 1.5e5, 1.0), 0.0, 1.0);
  let em = clamp(max(g_th, g_rxn), 0.0, 1.0);
  let bb_lo = vec3<f32>(1.0, 0.36, 0.06);
  let bb_mid = vec3<f32>(1.0, 0.78, 0.24);
  let bb_hi = vec3<f32>(1.0, 0.97, 0.88);
  let bb = select(mix(bb_mid, bb_hi, (em - 0.5) * 2.0), mix(bb_lo, bb_mid, em * 2.0), em < 0.5);
  col = mix(col, bb, em);
  return vec4<f32>(col, em);
}

// === MODULE: sw_cell_clear ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read_write> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> active_meta: array<u32>;
@group(0) @binding(3) var<storage, read_write> cell_active_id: array<u32>;
@group(0) @binding(4) var<storage, read_write> sorted_pidx: array<u32>;

@compute @workgroup_size(64)
fn sw_cell_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let gn = min(sw.u0.z, 32u); let n_grid = gn * gn * gn; let cap = sw.u0.x;
  if (i == 0u) {
    active_meta[0u] = 0u; active_meta[1u] = 1u; active_meta[2u] = 1u; active_meta[3u] = 0u;
  }
  if (i < n_grid) { cell_counts[i] = 0u; cell_active_id[i] = 0xffffffffu; }
  if (i < cap) { sorted_pidx[i] = 0xffffffffu; }
}

// === MODULE: sw_cell_count ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> cell_counts: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> active_meta: array<atomic<u32>>;

@compute @workgroup_size(64)
fn sw_cell_count(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x; let cap = sw.u0.x;
  let gn = min(sw.u0.z, 32u);
  if (pi >= cap || gn < 4u) { return; }
  let pm = p_soa[pi];
  if (pm.w <= 0.0) { return; }
  let inv_dx = sw.u1.z;
  let gx = clamp(pm.x * inv_dx, 1.1, f32(gn) - 2.1);
  let gy = clamp(pm.y * inv_dx, 1.1, f32(gn) - 2.1);
  let gz = clamp(pm.z * inv_dx, 1.1, f32(gn) - 2.1);
  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(gn) - 3));
  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(gn) - 3));
  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(gn) - 3));
  let cid = (bz * gn + by) * gn + bx;
  let prev = atomicAdd(&cell_counts[cid], 1u);
  if (prev == 256u) { atomicStore(&active_meta[3u], 1u); }
}

// === MODULE: sw_scan_blocks ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> cell_active_id: array<u32>;
@group(0) @binding(4) var<storage, read_write> block_sums: array<u32>;

var<workgroup> scan_p: array<u32, 256>;
var<workgroup> scan_a: array<u32, 256>;
var<workgroup> grp_p: array<u32, 32>;
var<workgroup> grp_a: array<u32, 32>;

@compute @workgroup_size(256)
fn sw_scan_blocks(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let gn = min(sw.u0.z, 32u); let n = gn * gn * gn;
  let nb = min((n + 511u) / 512u, 64u);
  if (gn == 0u || wgid.x >= nb) { return; }
  let base = wgid.x * 512u;
  let i0 = base + tid * 2u; let i1 = i0 + 1u;
  var c0 = 0u; if (i0 < n) { c0 = cell_counts[i0]; }
  var c1 = 0u; if (i1 < n) { c1 = cell_counts[i1]; }
  let a0 = select(0u, 1u, c0 > 0u); let a1 = select(0u, 1u, c1 > 0u);
  scan_p[tid] = c0 + c1; scan_a[tid] = a0 + a1;
  workgroupBarrier();
  if (tid < 32u) {
    var rp = 0u; var ra = 0u; let gb = tid * 8u;
    for (var k = 0u; k < 8u; k = k + 1u) {
      let vp = scan_p[gb + k]; scan_p[gb + k] = rp; rp = rp + vp;
      let va = scan_a[gb + k]; scan_a[gb + k] = ra; ra = ra + va;
    }
    grp_p[tid] = rp; grp_a[tid] = ra;
  }
  workgroupBarrier();
  if (tid == 0u) {
    var tp = 0u; var ta = 0u;
    for (var g = 0u; g < 32u; g = g + 1u) {
      let vp = grp_p[g]; grp_p[g] = tp; tp = tp + vp;
      let va = grp_a[g]; grp_a[g] = ta; ta = ta + va;
    }
    block_sums[wgid.x] = tp;
    block_sums[nb + wgid.x] = ta;
  }
  workgroupBarrier();
  let op = grp_p[tid >> 3u] + scan_p[tid];
  let oa = grp_a[tid >> 3u] + scan_a[tid];
  if (i0 < n) { cell_offsets[i0] = op; cell_active_id[i0] = select(0xffffffffu, oa, a0 > 0u); }
  if (i1 < n) { cell_offsets[i1] = op + c0; cell_active_id[i1] = select(0xffffffffu, oa + a0, a1 > 0u); }
}

// === MODULE: sw_scan_tops ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read> block_sums: array<u32>;
@group(0) @binding(3) var<storage, read_write> cell_offsets: array<u32>;
@group(0) @binding(4) var<storage, read_write> cell_cursors: array<u32>;
@group(0) @binding(5) var<storage, read_write> cell_active_id: array<u32>;
@group(0) @binding(6) var<storage, read_write> active_cids: array<u32>;
@group(0) @binding(7) var<storage, read_write> active_meta: array<u32>;

var<workgroup> top_p: array<u32, 64>;
var<workgroup> top_a: array<u32, 64>;
var<workgroup> top_total_active: u32;

@compute @workgroup_size(128)
fn sw_scan_tops(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let gn = min(sw.u0.z, 32u); let n = gn * gn * gn;
  let nb = min((n + 511u) / 512u, 64u);
  if (gn == 0u || wgid.x >= nb) { return; }
  if (tid < nb && tid < 64u) { top_p[tid] = block_sums[tid]; }
  if (tid >= 64u && (tid - 64u) < nb && (tid - 64u) < 64u) { top_a[tid - 64u] = block_sums[nb + (tid - 64u)]; }
  workgroupBarrier();
  if (tid == 0u) {
    var sp = 0u;
    for (var b = 0u; b < nb; b = b + 1u) { let v = top_p[b]; top_p[b] = sp; sp = sp + v; }
  }
  if (tid == 1u) {
    var sa = 0u;
    for (var b = 0u; b < nb; b = b + 1u) { let v = top_a[b]; top_a[b] = sa; sa = sa + v; }
    top_total_active = sa;
  }
  workgroupBarrier();
  if (wgid.x == 0u && tid == 0u) {
    active_meta[0u] = top_total_active; active_meta[1u] = 1u; active_meta[2u] = 1u;
  }
  let p_add = top_p[wgid.x]; let a_add = top_a[wgid.x];
  let base = wgid.x * 512u;
  let ac_cap = arrayLength(&active_cids);
  for (var k = 0u; k < 4u; k = k + 1u) {
    let idx = base + tid + k * 128u;
    if (idx < n) {
      let off = cell_offsets[idx] + p_add;
      cell_offsets[idx] = off;
      cell_cursors[idx] = off;
      if (cell_counts[idx] > 0u) {
        let aid = cell_active_id[idx] + a_add;
        cell_active_id[idx] = aid;
        if (aid < ac_cap) { active_cids[aid] = idx; }
      }
    }
  }
}

// === MODULE: sw_scatter_sort ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;

@compute @workgroup_size(64)
fn sw_scatter_sort(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x; let cap = sw.u0.x;
  let gn = min(sw.u0.z, 32u);
  if (pi >= cap || gn < 4u) { return; }
  let pm = p_soa[pi];
  if (pm.w <= 0.0) { return; }
  let inv_dx = sw.u1.z;
  let gx = clamp(pm.x * inv_dx, 1.1, f32(gn) - 2.1);
  let gy = clamp(pm.y * inv_dx, 1.1, f32(gn) - 2.1);
  let gz = clamp(pm.z * inv_dx, 1.1, f32(gn) - 2.1);
  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(gn) - 3));
  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(gn) - 3));
  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(gn) - 3));
  let cid = (bz * gn + by) * gn + bx;
  let slot = atomicAdd(&cell_cursors[cid], 1u);
  if (slot < cap) { sorted_pidx[slot] = pi; }
}

// === MODULE: sw_overflow_sort ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> active_meta: array<u32>;
@group(0) @binding(2) var<storage, read> active_cids: array<u32>;
@group(0) @binding(3) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(4) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(5) var<storage, read_write> sorted_pidx: array<u32>;

var<workgroup> sh_ovf_meta: vec4<u32>;
var<workgroup> sh_ovf_sort: array<u32, 256>;

@compute @workgroup_size(64)
fn sw_overflow_sort(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(num_workgroups) nwg: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  if (tid == 0u) { sh_ovf_meta = vec4<u32>(active_meta[0u], active_meta[3u], 0u, 0u); }
  let gm = workgroupUniformLoad(&sh_ovf_meta);
  if (gm.y == 0u) { return; }
  let n_act = gm.x; let cap = sw.u0.x; let stride = max(nwg.x, 1u);
  for (var aid = wgid.x; aid < n_act; aid = aid + stride) {
    if (tid == 0u) {
      let cid0 = active_cids[aid];
      sh_ovf_meta = vec4<u32>(cid0, cell_offsets[cid0], cell_counts[cid0], 0u);
    }
    let span = workgroupUniformLoad(&sh_ovf_meta);
    let start = span.y; let cnt = span.z;
    if (cnt <= 256u || start > cap || cnt > cap - start) { continue; }
    // Phase 1: 64-thread workgroup-parallel 256-element SRAM bitonic tile sort
    for (var tile = 0u; tile < cnt; tile = tile + 256u) {
      let t_len = min(256u, cnt - tile);
      for (var i = tid; i < 256u; i = i + 64u) {
        sh_ovf_sort[i] = select(0xffffffffu, sorted_pidx[start + tile + i], i < t_len);
      }
      workgroupBarrier();
      for (var k = 2u; k <= 256u; k = k << 1u) {
        for (var j = k >> 1u; j > 0u; j = j >> 1u) {
          let lo_m = j - 1u;
          for (var p = tid; p < 128u; p = p + 64u) {
            let idx = ((p & ~lo_m) << 1u) | (p & lo_m);
            let ixj = idx | j;
            let vi = sh_ovf_sort[idx]; let vj = sh_ovf_sort[ixj];
            let asc = ((idx & k) == 0u);
            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_ovf_sort[idx] = vj; sh_ovf_sort[ixj] = vi; }
          }
          workgroupBarrier();
        }
      }
      for (var i = tid; i < t_len; i = i + 64u) {
        sorted_pidx[start + tile + i] = sh_ovf_sort[i];
      }
      workgroupBarrier();
    }
    storageBarrier();
    // Phase 2: 64-thread workgroup-parallel global Batcher odd-even mergesort (exact for arbitrary cnt)
    var n_pad = 256u;
    while (n_pad < cnt) { n_pad = n_pad << 1u; }
    let half_pad = n_pad >> 1u;
    for (var p = 256u; p < n_pad; p = p << 1u) {
      let blk_mask = ~((p << 1u) - 1u);
      for (var k = p; k >= 1u; k = k >> 1u) {
        let offset = select(k, 0u, k == p);
        let lo_mask = k - 1u;
        for (var u = tid; u < half_pad; u = u + 64u) {
          let i0 = (((u & ~lo_mask) << 1u) | (u & lo_mask)) + offset;
          let i1 = i0 + k;
          if (i1 >= cnt) { break; }
          if ((i0 & blk_mask) == (i1 & blk_mask)) {
            let va = sorted_pidx[start + i0];
            let vb = sorted_pidx[start + i1];
            if (va > vb) { sorted_pidx[start + i0] = vb; sorted_pidx[start + i1] = va; }
          }
        }
        storageBarrier();
        workgroupBarrier();
      }
    }
  }
}

// === MODULE: sw_cell_reduce_p2g_react ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> active_cids: array<u32>;
@group(0) @binding(2) var<storage, read> cell_offsets: array<u32>;
@group(0) @binding(3) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(4) var<storage, read> sorted_pidx: array<u32>;
@group(0) @binding(5) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(6) var<storage, read_write> cell_corners: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> cell_chem: array<vec4<f32>>;

var<workgroup> sh_cid_span: vec4<u32>;
var<workgroup> sh_rxn: vec4<f32>;
var<workgroup> sh_pidx: array<u32, 256>;
var<workgroup> sh_red0_s: array<vec4<f32>, 32>;
var<workgroup> sh_red0_c: array<vec4<f32>, 32>;
var<workgroup> sh_red1_s: array<vec4<f32>, 32>;
var<workgroup> sh_red1_c: array<vec4<f32>, 32>;
var<workgroup> sh_fpos_m: array<vec4<f32>, 32>;
var<workgroup> sh_mv_eth: array<vec4<f32>, 32>;
var<workgroup> sh_a0_cp: array<vec4<f32>, 32>;
var<workgroup> sh_a1_h2: array<vec4<f32>, 32>;
var<workgroup> sh_a2_st: array<vec4<f32>, 32>;

@compute @workgroup_size(32)
fn sw_cell_reduce_p2g_react(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let aid = wgid.x; let tid = lid.x;
  if (tid == 0u) {
    let cid0 = active_cids[aid];
    sh_cid_span = vec4<u32>(cid0, cell_offsets[cid0], cell_counts[cid0], 0u);
  }
  let info = workgroupUniformLoad(&sh_cid_span);
  let cid = info.x; let start = info.y; let cnt = info.z;
  let gn = min(sw.u0.z, 32u);
  if (cnt == 0u || gn < 4u) { return; }
  let cap = sw.u0.x; let flags = sw.u0.w;
  let use_sram = (cnt <= 256u) && (start <= cap) && (cnt <= cap - start);
  if (use_sram) {
    var n_pad = 1u;
    while (n_pad < cnt) { n_pad = n_pad << 1u; }
    for (var idx = tid; idx < n_pad; idx = idx + 32u) {
      var v = 0xffffffffu;
      if (idx < cnt) { v = sorted_pidx[start + idx]; }
      sh_pidx[idx] = v;
    }
    workgroupBarrier();
    if (cnt > 1u) {
      for (var k = 2u; k <= n_pad; k = k << 1u) {
        for (var j = k >> 1u; j > 0u; j = j >> 1u) {
          let lo_mask = j - 1u;
          for (var p = tid; p < (n_pad >> 1u); p = p + 32u) {
            let idx = ((p & ~lo_mask) << 1u) | (p & lo_mask);
            let ixj = idx | j;
            let vi = sh_pidx[idx]; let vj = sh_pidx[ixj];
            let asc = ((idx & k) == 0u);
            if ((asc && vi > vj) || (!asc && vi < vj)) { sh_pidx[idx] = vj; sh_pidx[ixj] = vi; }
          }
          workgroupBarrier();
        }
      }
    }
  }
  // Pass A (Neumaier compensated f32): Exact cell species + thermal reduction & Arrhenius reaction
  var sp_s = vec4<f32>(0.0); var sp_c = vec4<f32>(0.0);
  var c_s = 0.0; var c_c = 0.0; var eth_s = 0.0; var eth_c = 0.0; var tmax_c = 0.0;
  for (var base = 0u; base < cnt; base = base + 32u) {
    if (base + tid < cnt) {
      var pi = cap;
      if (use_sram) { pi = sh_pidx[base + tid]; }
      else { let si = start + base + tid; if (si < cap) { pi = sorted_pidx[si]; } }
      if (pi < cap) {
        let sp = p_soa[2u * cap + pi];
        let T_p = p_soa[cap + pi].w;
        let cp_p = sw_species_cp(sp);
        let e_p = cp_p * T_p;
        let t_sp = sp_s + sp;
        sp_c = sp_c + select((sp - t_sp) + sp_s, (sp_s - t_sp) + sp, abs(sp_s) >= abs(sp));
        sp_s = t_sp;
        let t_c = c_s + cp_p;
        c_c = c_c + select((cp_p - t_c) + c_s, (c_s - t_c) + cp_p, abs(c_s) >= abs(cp_p));
        c_s = t_c;
        let t_e = eth_s + e_p;
        eth_c = eth_c + select((e_p - t_e) + eth_s, (eth_s - t_e) + e_p, abs(eth_s) >= abs(e_p));
        eth_s = t_e;
        tmax_c = max(tmax_c, T_p);
      }
    }
  }
  sh_red0_s[tid] = sp_s; sh_red0_c[tid] = sp_c;
  sh_red1_s[tid] = vec4<f32>(c_s, eth_s, tmax_c, 0.0); sh_red1_c[tid] = vec4<f32>(c_c, eth_c, 0.0, 0.0);
  workgroupBarrier();
  for (var s = 16u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      let a_s = sh_red0_s[tid]; let b_s = sh_red0_s[tid + s];
      let t0 = a_s + b_s;
      let d0 = select((b_s - t0) + a_s, (a_s - t0) + b_s, abs(a_s) >= abs(b_s));
      sh_red0_s[tid] = t0; sh_red0_c[tid] = sh_red0_c[tid] + sh_red0_c[tid + s] + d0;
      let r1a = sh_red1_s[tid]; let r1b = sh_red1_s[tid + s];
      let rc_a = sh_red1_c[tid]; let rc_b = sh_red1_c[tid + s];
      let tc = r1a.x + r1b.x; let dc = select((r1b.x - tc) + r1a.x, (r1a.x - tc) + r1b.x, abs(r1a.x) >= abs(r1b.x));
      let te = r1a.y + r1b.y; let de = select((r1b.y - te) + r1a.y, (r1a.y - te) + r1b.y, abs(r1a.y) >= abs(r1b.y));
      sh_red1_s[tid] = vec4<f32>(tc, te, max(r1a.z, r1b.z), 0.0);
      sh_red1_c[tid] = vec4<f32>(rc_a.x + rc_b.x + dc, rc_a.y + rc_b.y + de, 0.0, 0.0);
    }
    workgroupBarrier();
  }
  let dt = sw.u1.x;
  if (tid == 0u) {
    let M_sp = sh_red0_s[0u] + sh_red0_c[0u];
    let M_Na = M_sp.x; let M_H2O = M_sp.y; let M_NaOH = M_sp.z; let M_H2 = M_sp.w;
    let M_tot = M_Na + M_H2O + M_NaOH + M_H2;
    let C_cell = sh_red1_s[0u].x + sh_red1_c[0u].x; let E_cell = sh_red1_s[0u].y + sh_red1_c[0u].y;
    let T_cell = select(sw.u6.x, clamp(E_cell / max(C_cell, 1.0e-6), 200.0, 4500.0), C_cell > 1.0e-6);
    let T_rxn = clamp(0.5 * (T_cell + max(T_cell, sh_red1_s[0u].z)), 200.0, 4500.0);
    var f_Na = 0.0; var f_H2O = 0.0; var q_flare_kg = 0.0; var xi = 0.0;
    if ((flags & 4u) != 0u && M_Na > 1.0e-9 && M_H2O > 1.0e-9) {
      let k_arr = sw_arrhenius_rate(T_rxn, sw.u6.z * sw.u2.w, sw.u3.x);
      let geom = (2.0 * min(M_Na, M_H2O)) / max(M_Na + M_H2O, 1.0e-9);
      let xi_na = M_Na / (2.0 * SW_M_NA); let xi_w = M_H2O / (2.0 * SW_M_H2O);
      let xi_max = min(xi_na, xi_w);
      let xi_cand = clamp(xi_max * k_arr * geom * dt, 0.0, 0.5 * xi_max);
      let f_na_raw = min(0.5, (2.0 * SW_M_NA * xi_cand) / M_Na);
      let f_w_raw = min(0.5, (2.0 * SW_M_H2O * xi_cand) / M_H2O);
      if (f_na_raw >= 1.0e-5 && f_w_raw >= 1.0e-5) {
        if (xi_na <= xi_w) {
          f_Na = f_na_raw;
          f_H2O = min(0.5, (f_Na * (M_Na / M_H2O)) * SW_RATIO_W_NA);
          xi = (f_Na * M_Na) / (2.0 * SW_M_NA);
        } else {
          f_H2O = f_w_raw;
          f_Na = min(0.5, (f_H2O * (M_H2O / M_Na)) * SW_RATIO_NA_W);
          xi = (f_H2O * M_H2O) / (2.0 * SW_M_H2O);
        }
      }
    }
    let t_ign = sw_t_ign_h2(sw.u7.y);
    if ((flags & 1u) != 0u && T_rxn > t_ign && M_H2 > 1.0e-9 && (M_Na + M_H2O) < 0.35 * M_tot) {
      q_flare_kg = sw_h2_flare_rate(T_rxn, t_ign, 1.0) * 2.5e6 * dt;
    }
    let rxn_v = vec4<f32>(f_Na, f_H2O, q_flare_kg, xi);
    sh_rxn = rxn_v;
    if (aid < arrayLength(&cell_chem)) {
      cell_chem[aid] = vec4<f32>(M_Na, M_H2O, T_rxn, q_flare_kg);
    }
  }
  let rxn_info = workgroupUniformLoad(&sh_rxn);
  // Pass B: Multi-material stress + 27-corner quadratic B-spline P2G
  let bx = cid % gn; let by = (cid / gn) % gn; let bz = cid / (gn * gn);
  let dx = sw.u1.y; let inv_dx = sw.u1.z; let s_dx = -4.0 * dt * inv_dx;
  let k_na = sw.u3.z; let mu_na = sw.u3.w; let k_w = sw.u4.x;
  let r_h2 = sw.u4.y; let r_st = sw.u4.z; let dh_rxn = sw.u3.y;
  let cfl_v2 = (dx / max(dt, 1.0e-5)) * (dx / max(dt, 1.0e-5));
  let a_off = i32(tid % 3u); let b_off = i32((tid / 3u) % 3u); let c_off = i32(tid / 9u);
  let fa_off = f32(a_off); let fb_off = f32(b_off); let fc_off = f32(c_off);
  let ka0 = select(0.0, 0.75, a_off == 1); let ka1 = select(0.5, -1.0, a_off == 1); let ka2 = 1.5 - 0.5 * fa_off;
  let kb0 = select(0.0, 0.75, b_off == 1); let kb1 = select(0.5, -1.0, b_off == 1); let kb2 = 1.5 - 0.5 * fb_off;
  let kc0 = select(0.0, 0.75, c_off == 1); let kc1 = select(0.5, -1.0, c_off == 1); let kc2 = 1.5 - 0.5 * fc_off;
  var m_acc = 0.0; var p_acc = vec3<f32>(0.0);
  var eth_acc = 0.0; var cp_acc = 0.0; var h2_acc = 0.0; var st_acc = 0.0;
  for (var base = 0u; base < cnt; base = base + 32u) {
    let chunk = min(32u, cnt - base);
    if (tid < chunk) {
      var pi = cap;
      if (use_sram) { pi = sh_pidx[base + tid]; }
      else { let si = start + base + tid; if (si < cap) { pi = sorted_pidx[si]; } }
      if (pi < cap) {
        let pos_m = p_soa[pi]; let mass = pos_m.w;
        if (mass > 0.0) {
          let vel_T = p_soa[cap + pi];
          let sp = p_soa[2u * cap + pi];
          let ph = p_soa[3u * cap + pi];
          let f0_j = p_soa[4u * cap + pi]; let f1_pl = p_soa[5u * cap + pi]; let f2_v0 = p_soa[6u * cap + pi];
          let c0 = p_soa[7u * cap + pi].xyz; let c1 = p_soa[8u * cap + pi].xyz; let c2 = p_soa[9u * cap + pi].xyz;
          let vol0 = max(1.0e-7, f2_v0.w);
          let F = mat3x3<f32>(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);
          let det_f = sw_mat3_det(F);
          let J = select(0.5, clamp(det_f, 0.45, 2.2), det_f > 0.05);
          let inv_m = 1.0 / mass;
          let am = clamp(ph.x, 0.0, 1.0); let av = clamp(ph.y, 0.0, 1.0);
          let y_na_s = (sp.x * inv_m) * (1.0 - am);
          let y_na_l = (sp.x * inv_m) * am;
          let y_liq = (sp.y * (1.0 - av) + sp.z) * inv_m;
          let p_na = sw_sodium_iso_pressure(J, k_na);
          let p_w = max(0.0, sw_water_tait_pressure(J, k_w));
          let dm_inst = sp.x * rxn_info.x + sp.y * rxn_info.y;
          let m_h2_eff = sp.w + dm_inst * SW_R_H2;
          let m_st_eff = sp.y * av;
          let cp_p = sw_species_cp(sp);
          let T_eff = clamp(vel_T.w + (dm_inst / SW_M_RXN) * dh_rxn / cp_p, 200.0, 4500.0);
          let v_cur = max(vol0 * J, 1.0e-7);
          let p_gas_raw = sw_gas_ideal_pressure(m_h2_eff / v_cur, r_h2, T_eff) +
                          sw_gas_ideal_pressure(m_st_eff / v_cur, r_st, T_eff);
          let p_gas_cap = min(3.5e5, 0.04 * (mass / vol0) * cfl_v2);
          let p_gas = min(max(0.0, p_gas_raw), p_gas_cap);
          let p_iso = y_na_s * p_na + y_na_l * min(p_na, 0.0) - y_liq * p_w - p_gas;
          let mu_eff = y_na_s * mu_na;
          let B = F * transpose(F);
          let gj = mu_eff * pow(J, -2.0 / 3.0);
          let p_minus = p_iso - (B[0].x + B[1].y + B[2].z) * gj * (1.0 / 3.0);
          let mu_v = (1.0 - y_na_s) * min(k_w * dt * 0.15, 250.0);
          let t01 = gj * B[0].y + mu_v * (c0.y + c1.x);
          let t02 = gj * B[0].z + mu_v * (c0.z + c2.x);
          let t12 = gj * B[1].z + mu_v * (c1.z + c2.y);
          let tau0 = vec3<f32>(p_minus + gj * B[0].x + mu_v * (2.0 * c0.x), t01, t02);
          let tau1 = vec3<f32>(t01, p_minus + gj * B[1].y + mu_v * (2.0 * c1.y), t12);
          let tau2 = vec3<f32>(t02, t12, p_minus + gj * B[2].z + mu_v * (2.0 * c2.z));
          let A0 = (mass * dx) * c0 + tau0 * (vol0 * s_dx);
          let A1 = (mass * dx) * c1 + tau1 * (vol0 * s_dx);
          let A2 = (mass * dx) * c2 + tau2 * (vol0 * s_dx);
          let gx = clamp(pos_m.x * inv_dx, 1.1, f32(gn) - 2.1);
          let gy = clamp(pos_m.y * inv_dx, 1.1, f32(gn) - 2.1);
          let gz = clamp(pos_m.z * inv_dx, 1.1, f32(gn) - 2.1);
          sh_fpos_m[tid] = vec4<f32>(gx - f32(bx), gy - f32(by), gz - f32(bz), mass);
          sh_mv_eth[tid] = vec4<f32>(mass * vel_T.xyz, cp_p * vel_T.w);
          sh_a0_cp[tid] = vec4<f32>(A0, cp_p);
          sh_a1_h2[tid] = vec4<f32>(A1, m_h2_eff);
          sh_a2_st[tid] = vec4<f32>(A2, m_st_eff);
        } else { sh_fpos_m[tid] = vec4<f32>(0.0); }
      } else { sh_fpos_m[tid] = vec4<f32>(0.0); }
    }
    workgroupBarrier();
    if (tid < 27u) {
      for (var k = 0u; k < chunk; k = k + 1u) {
        let fm = sh_fpos_m[k]; let mass = fm.w;
        if (mass <= 0.0) { continue; }
        let da = fm.x - ka2; let db = fm.y - kb2; let dc = fm.z - kc2;
        let w = (ka0 + ka1 * da * da) * (kb0 + kb1 * db * db) * (kc0 + kc1 * dc * dc);
        if (w <= 0.0) { continue; }
        let mv_e = sh_mv_eth[k]; let a0_c = sh_a0_cp[k]; let a1_h = sh_a1_h2[k]; let a2_s = sh_a2_st[k];
        let aff = mv_e.xyz + a0_c.xyz * (fa_off - fm.x) + a1_h.xyz * (fb_off - fm.y) + a2_s.xyz * (fc_off - fm.z);
        m_acc = m_acc + w * mass; p_acc = p_acc + w * aff;
        eth_acc = eth_acc + w * mv_e.w; cp_acc = cp_acc + w * a0_c.w;
        h2_acc = h2_acc + w * a1_h.w; st_acc = st_acc + w * a2_s.w;
      }
    }
    workgroupBarrier();
  }
  if (tid < 27u) {
    let out_i = (aid * 27u + tid) * 2u;
    cell_corners[out_i] = vec4<f32>(p_acc, m_acc);
    cell_corners[out_i + 1u] = vec4<f32>(eth_acc, cp_acc, h2_acc, st_acc);
  }
}

// === MODULE: sw_cell_face_react ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> active_meta: array<u32>;
@group(0) @binding(2) var<storage, read> active_cids: array<u32>;
@group(0) @binding(3) var<storage, read> cell_active_id: array<u32>;
@group(0) @binding(4) var<storage, read> cell_chem: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> cell_rxn: array<vec4<f32>>;

@compute @workgroup_size(64)
fn sw_cell_face_react(@builtin(global_invocation_id) gid: vec3<u32>, @builtin(num_workgroups) nwg: vec3<u32>) {
  let gn = min(sw.u0.z, 32u);
  if (gn < 4u) { return; }
  let n_act = active_meta[0u];
  let chem_len = arrayLength(&cell_chem);
  let rxn_len = arrayLength(&cell_rxn);
  let cid_len = arrayLength(&active_cids);
  let max_aid = min(n_act, min(cid_len, min(chem_len, rxn_len)));
  let stride = max(nwg.x * 64u, 1u);
  let gn_lim = gn - 2u;
  let flags = sw.u0.w; let dt = sw.u1.x;
  let A_eff = sw.u6.z * sw.u2.w; let Ea_R = sw.u3.x;
  for (var aid = gid.x; aid < max_aid; aid = aid + stride) {
    let cid = active_cids[aid];
    let bx = cid % gn; let by = (cid / gn) % gn; let bz = cid / (gn * gn);
    let cr = cell_chem[aid];
    let q_flare_kg = cr.w;
    if (bx >= gn_lim || by >= gn_lim || bz >= gn_lim) {
      cell_rxn[aid] = vec4<f32>(0.0, 0.0, q_flare_kg, 0.0);
      continue;
    }
    let M_Na_c = cr.x; let M_H2O_c = cr.y; let T_c = cr.z;
    var f_Na = 0.0; var f_H2O = 0.0; var xi_tot = 0.0;
    if ((flags & 4u) != 0u && (M_Na_c > 1.0e-9 || M_H2O_c > 1.0e-9)) {
      let xi_self_c = sw_eval_intra_rxn(M_Na_c, M_H2O_c, T_c, A_eff, Ea_R, dt);
      var dM_Na_tot = 2.0 * SW_M_NA * xi_self_c;
      var dM_H2O_tot = 2.0 * SW_M_H2O * xi_self_c;
      let M_Na_rem_c = max(0.0, M_Na_c - dM_Na_tot);
      let M_H2O_rem_c = max(0.0, M_H2O_c - dM_H2O_tot);
      var nbrs = array<u32, 6>(0u, 0u, 0u, 0u, 0u, 0u);
      var valid = array<bool, 6>(bx > 0u, bx + 1u < gn_lim, by > 0u, by + 1u < gn_lim, bz > 0u, bz + 1u < gn_lim);
      if (bx > 0u)          { nbrs[0] = cid - 1u; }
      if (bx + 1u < gn_lim) { nbrs[1] = cid + 1u; }
      if (by > 0u)          { nbrs[2] = cid - gn; }
      if (by + 1u < gn_lim) { nbrs[3] = cid + gn; }
      if (bz > 0u)          { nbrs[4] = cid - gn * gn; }
      if (bz + 1u < gn_lim) { nbrs[5] = cid + gn * gn; }
      for (var nb_i = 0u; nb_i < 6u; nb_i = nb_i + 1u) {
        if (!valid[nb_i]) { continue; }
        let naid = cell_active_id[nbrs[nb_i]];
        if (naid == 0xffffffffu || naid >= chem_len) { continue; }
        let nr = cell_chem[naid];
        let M_Na_n = nr.x; let M_H2O_n = nr.y;
        if (!(M_Na_rem_c > 1.0e-9 && M_H2O_n > 1.0e-9) && !(M_H2O_rem_c > 1.0e-9 && M_Na_n > 1.0e-9)) { continue; }
        let T_n = nr.z;
        let xi_self_n = sw_eval_intra_rxn(M_Na_n, M_H2O_n, T_n, A_eff, Ea_R, dt);
        let M_Na_rem_n = max(0.0, M_Na_n - 2.0 * SW_M_NA * xi_self_n);
        let M_H2O_rem_n = max(0.0, M_H2O_n - 2.0 * SW_M_H2O * xi_self_n);
        if (M_Na_rem_c > 1.0e-9 && M_H2O_rem_n > 1.0e-9) {
          dM_Na_tot = dM_Na_tot + 2.0 * SW_M_NA * sw_eval_face_rxn(M_Na_rem_c, M_H2O_rem_n, T_c, T_n, M_Na_c, M_H2O_n, A_eff, Ea_R, dt);
        }
        if (M_H2O_rem_c > 1.0e-9 && M_Na_rem_n > 1.0e-9) {
          dM_H2O_tot = dM_H2O_tot + 2.0 * SW_M_H2O * sw_eval_face_rxn(M_Na_rem_n, M_H2O_rem_c, T_n, T_c, M_Na_n, M_H2O_c, A_eff, Ea_R, dt);
        }
      }
      if (M_Na_c > 1.0e-9 && dM_Na_tot > 0.0) { f_Na = min(0.75, dM_Na_tot / M_Na_c); }
      if (M_H2O_c > 1.0e-9 && dM_H2O_tot > 0.0) { f_H2O = min(0.75, dM_H2O_tot / M_H2O_c); }
      xi_tot = (f_Na * M_Na_c + f_H2O * M_H2O_c) / SW_M_RXN;
    }
    cell_rxn[aid] = vec4<f32>(f_Na, f_H2O, q_flare_kg, xi_tot);
  }
}

// === MODULE: sw_node_collect ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> cell_active_id: array<u32>;
@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> grid_a: array<vec4<f32>>;

var<workgroup> sh_aid: array<u32, 216>;

@compute @workgroup_size(4, 4, 4)
fn sw_node_collect(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>, @builtin(global_invocation_id) gid: vec3<u32>) {
  let gn = min(sw.u0.z, 32u); let n_grid = gn * gn * gn;
  if (gn < 4u) { return; }
  let lt = lid.z * 16u + lid.y * 4u + lid.x;
  let gx0 = i32(wgid.x * 4u); let gy0 = i32(wgid.y * 4u); let gz0 = i32(wgid.z * 4u);
  let gn_lim = i32(gn) - 2;
  for (var h = lt; h < 216u; h = h + 64u) {
    let hx = i32(h % 6u); let hy = i32((h / 6u) % 6u); let hz = i32(h / 36u);
    let cx = gx0 + hx - 2; let cy = gy0 + hy - 2; let cz = gz0 + hz - 2;
    var aid_v = 0xffffffffu;
    if (cx >= 0 && cy >= 0 && cz >= 0 && cx < gn_lim && cy < gn_lim && cz < gn_lim) {
      aid_v = cell_active_id[(u32(cz) * gn + u32(cy)) * gn + u32(cx)];
    }
    sh_aid[h] = aid_v;
  }
  workgroupBarrier();
  let ix = gid.x; let iy = gid.y; let iz = gid.z;
  if (ix >= gn || iy >= gn || iz >= gn) { return; }
  let n_idx = (iz * gn + iy) * gn + ix;
  let cc_len = arrayLength(&cell_corners);
  var m_acc = 0.0; var p_acc = vec3<f32>(0.0);
  var eth_acc = 0.0; var cp_acc = 0.0; var h2_acc = 0.0; var st_acc = 0.0;
  for (var dz_i = 0u; dz_i < 3u; dz_i = dz_i + 1u) {
    let c_off = 2u - dz_i; let hz_base = (lid.z + dz_i) * 36u;
    for (var dy_i = 0u; dy_i < 3u; dy_i = dy_i + 1u) {
      let b_off = 2u - dy_i; let hy_base = hz_base + (lid.y + dy_i) * 6u + lid.x;
      for (var dx_i = 0u; dx_i < 3u; dx_i = dx_i + 1u) {
        let aid = sh_aid[hy_base + dx_i];
        if (aid == 0xffffffffu) { continue; }
        let corner = (c_off * 3u + b_off) * 3u + (2u - dx_i);
        let ci = (aid * 27u + corner) * 2u;
        if (ci + 1u >= cc_len) { continue; }
        let pm = cell_corners[ci]; let th = cell_corners[ci + 1u];
        m_acc = m_acc + pm.w; p_acc = p_acc + pm.xyz;
        eth_acc = eth_acc + th.x; cp_acc = cp_acc + th.y;
        h2_acc = h2_acc + th.z; st_acc = st_acc + th.w;
      }
    }
  }
  let m = m_acc;
  if (!(m > 1.0e-12)) {
    grid_a[n_idx] = vec4<f32>(0.0, 0.0, 0.0, sw.u6.x);
    grid_a[n_grid + n_idx] = vec4<f32>(0.0);
    return;
  }
  var v = p_acc / m;
  let cp_f = cp_acc;
  let T_node = select(sw.u6.x, clamp(eth_acc / max(cp_f, 1.0e-6), 200.0, 4500.0), cp_f > 1.0e-6);
  if (sw_is_nonfinite(v.x) || sw_is_nonfinite(v.y) || sw_is_nonfinite(v.z)) { v = vec3<f32>(0.0); }
  let h2_frac = clamp(h2_acc / m, 0.0, 1.0);
  let st_frac = clamp(st_acc / m, 0.0, 1.0);
  grid_a[n_idx] = vec4<f32>(v, T_node);
  grid_a[n_grid + n_idx] = vec4<f32>(m, cp_f, h2_frac, st_frac);
}

// === MODULE: sw_grid_update_thermal ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> grid_a: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> grid_b: array<vec4<f32>>;

@compute @workgroup_size(4, 4, 4)
fn sw_grid_update_thermal(@builtin(global_invocation_id) gid: vec3<u32>) {
  let gn = min(sw.u0.z, 32u); let n_grid = gn * gn * gn; let flags = sw.u0.w;
  let ix = gid.x; let iy = gid.y; let iz = gid.z;
  if (gn < 4u || ix >= gn || iy >= gn || iz >= gn) { return; }
  let n_idx = (iz * gn + iy) * gn + ix;
  let vt = grid_a[n_idx]; let ma = grid_a[n_grid + n_idx];
  let m = ma.x; let C_i = ma.y; let h2_f = ma.z; let st_f = ma.w;
  if (!(m > 1.0e-12)) {
    grid_b[n_idx] = vec4<f32>(0.0, 0.0, 0.0, sw.u6.x);
    grid_b[n_grid + n_idx] = vec4<f32>(0.0);
    return;
  }
  let dt = sw.u1.x; let dx = sw.u1.y; let inv_dx = sw.u1.z; let g_y = sw.u1.w;
  var v = vt.xyz;
  // Real density-contrast buoyancy on H2 and steam gas nodes
  let phi_h2 = (h2_f * 150.0) / (1.0 + h2_f * 150.0);
  let phi_st = (st_f * 15.0) / (1.0 + st_f * 15.0);
  let phi_gas = min(1.0, phi_h2 + 0.65 * phi_st);
  v.y = v.y + (g_y + 24.5 * phi_gas) * dt;
  if (sw.u6.w > 0.0) { v = v * exp(-sw.u6.w * dt); }
  // Strictly symmetric energy-conserving 6-neighbor thermal conduction (q_ij === -q_ji)
  let T_pre = vt.w; var T_i = T_pre; var dT_i = 0.0;
  if ((flags & 2u) != 0u && C_i > 1.0e-6) {
    let G_i = sw_node_conductance(m, C_i, sw.u4.w, inv_dx);
    var dE = 0.0;
    var nbrs = array<u32, 6>(0u, 0u, 0u, 0u, 0u, 0u);
    var valid = array<bool, 6>(ix > 0u, ix + 1u < gn, iy > 0u, iy + 1u < gn, iz > 0u, iz + 1u < gn);
    if (ix > 0u)      { nbrs[0] = n_idx - 1u; }
    if (ix + 1u < gn) { nbrs[1] = n_idx + 1u; }
    if (iy > 0u)      { nbrs[2] = n_idx - gn; }
    if (iy + 1u < gn) { nbrs[3] = n_idx + gn; }
    if (iz > 0u)      { nbrs[4] = n_idx - gn * gn; }
    if (iz + 1u < gn) { nbrs[5] = n_idx + gn * gn; }
    for (var nb_i = 0u; nb_i < 6u; nb_i = nb_i + 1u) {
      if (!valid[nb_i]) { continue; }
      let j = nbrs[nb_i]; let maj = grid_a[n_grid + j];
      if (maj.x > 1.0e-12 && maj.y > 1.0e-6) {
        let G_j = sw_node_conductance(maj.x, maj.y, sw.u4.w, inv_dx);
        let G_ij = (2.0 * (G_i * G_j)) / max(G_i + G_j, 1.0e-12);
        let G_dt = min(G_ij * dt, 0.10 * min(C_i, maj.y));
        dE = dE + G_dt * (grid_a[j].w - T_pre);
      }
    }
    let dT_raw = dE / C_i;
    let T_unclamped = T_pre + dT_raw;
    T_i = clamp(T_unclamped, 200.0, 4500.0);
    dT_i = select(T_i - T_pre, dT_raw, T_unclamped >= 200.0 && T_unclamped <= 4500.0);
  }
  // Container wall BCs on [0, 3]^3
  if (iy <= 2u && v.y < 0.0) { v.y = 0.0; v.x = v.x * 0.96; v.z = v.z * 0.96; }
  if (iy >= gn - 3u && v.y > 0.0) { v.y = 0.0; }
  if (ix <= 2u && v.x < 0.0) { v.x = 0.0; }
  if (ix >= gn - 3u && v.x > 0.0) { v.x = 0.0; }
  if (iz <= 2u && v.z < 0.0) { v.z = 0.0; }
  if (iz >= gn - 3u && v.z > 0.0) { v.z = 0.0; }
  let v_cap = min(40.0, 0.45 * dx / max(dt, 1.0e-5));
  let spd = length(v);
  if (spd > v_cap) { v = v * (v_cap / spd); }
  grid_b[n_idx] = vec4<f32>(v, T_i);
  grid_b[n_grid + n_idx] = vec4<f32>(m, C_i, dT_i, st_f);
}

// === MODULE: sw_g2p_chem_update ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> grid_b: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> cell_active_id: array<u32>;
@group(0) @binding(3) var<storage, read> cell_rxn: array<vec4<f32>>;
@group(0) @binding(4) var<storage, read> sorted_pidx: array<u32>;
@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;

@compute @workgroup_size(64)
fn sw_g2p_chem_update(@builtin(global_invocation_id) gid: vec3<u32>) {
  let si = gid.x; let cap = sw.u0.x;
  let gn = min(sw.u0.z, 32u);
  if (si >= cap || gn < 4u) { return; }
  let pi = sorted_pidx[si];
  if (pi >= cap) { return; }
  let pos_m = p_soa[pi]; let m_tot = pos_m.w;
  if (m_tot <= 0.0) { return; }
  let n_grid = gn * gn * gn; let flags = sw.u0.w;
  let dt = sw.u1.x; let dx = sw.u1.y; let inv_dx = sw.u1.z;
  let gx = clamp(pos_m.x * inv_dx, 1.1, f32(gn) - 2.1);
  let gy = clamp(pos_m.y * inv_dx, 1.1, f32(gn) - 2.1);
  let gz = clamp(pos_m.z * inv_dx, 1.1, f32(gn) - 2.1);
  let bx = i32(clamp(i32(floor(gx - 0.5)), 0, i32(gn) - 3));
  let by = i32(clamp(i32(floor(gy - 0.5)), 0, i32(gn) - 3));
  let bz = i32(clamp(i32(floor(gz - 0.5)), 0, i32(gn) - 3));
  let cid = (u32(bz) * gn + u32(by)) * gn + u32(bx);
  let fx = gx - f32(bx); let fy = gy - f32(by); let fz = gz - f32(bz);
  let wx = max(sw_bspline_w(fx), vec3<f32>(0.0));
  let wy = max(sw_bspline_w(fy), vec3<f32>(0.0));
  let wz = max(sw_bspline_w(fz), vec3<f32>(0.0));
  let wxd = wx * (vec3<f32>(-fx, 1.0 - fx, 2.0 - fx) * (4.0 * inv_dx));
  let wyd = wy * (vec3<f32>(-fy, 1.0 - fy, 2.0 - fy) * (4.0 * inv_dx));
  let wzd = wz * (vec3<f32>(-fz, 1.0 - fz, 2.0 - fz) * (4.0 * inv_dx));
  var v_new = vec3<f32>(0.0);
  var c0 = vec3<f32>(0.0); var c1 = vec3<f32>(0.0); var c2 = vec3<f32>(0.0);
  var dt_grid = 0.0;
  for (var c = 0; c < 3; c = c + 1) {
    let z_base = u32(bz + c) * gn;
    var pv = vec3<f32>(0.0); var pc0 = vec3<f32>(0.0); var pc1 = vec3<f32>(0.0);
    var pdt = 0.0;
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let rb = (z_base + u32(by + b_i)) * gn + u32(bx);
      let g0 = grid_b[rb]; let g1 = grid_b[rb + 1u]; let g2 = grid_b[rb + 2u];
      let d0 = grid_b[n_grid + rb].z; let d1 = grid_b[n_grid + rb + 1u].z; let d2 = grid_b[n_grid + rb + 2u].z;
      let rv = wx.x * g0.xyz + wx.y * g1.xyz + wx.z * g2.xyz;
      let rc0 = wxd.x * g0.xyz + wxd.y * g1.xyz + wxd.z * g2.xyz;
      let wyb = wy[b_i];
      pv = pv + wyb * rv; pc0 = pc0 + wyb * rc0; pc1 = pc1 + wyd[b_i] * rv;
      pdt = pdt + wyb * (wx.x * d0 + wx.y * d1 + wx.z * d2);
    }
    let wzc = wz[c];
    v_new = v_new + wzc * pv; c0 = c0 + wzc * pc0; c1 = c1 + wzc * pc1; c2 = c2 + wzd[c] * pv;
    dt_grid = dt_grid + wzc * pdt;
  }
  // Exact conservative stoichiometric mass exchange from host cell
  let vel_T = p_soa[cap + pi]; let sp_old = p_soa[2u * cap + pi]; let ph = p_soa[3u * cap + pi];
  var pmeta = p_soa[11u * cap + pi];
  let T_old = vel_T.w; let am_old = clamp(ph.x, 0.0, 1.0); let av_old = clamp(ph.y, 0.0, 1.0);
  let aid = cell_active_id[cid];
  var sp = sp_old; var q_rxn_W = 0.0; var T_new = T_old; var am_new = am_old; var av_new = av_old; var H_new = ph.z;
  let cp_old = sw_species_cp(sp_old);
  var q_rxn_J = 0.0; var q_flare_J = 0.0; var reacted = false;
  let rxn_len = arrayLength(&cell_rxn);
  if (aid != 0xffffffffu && aid < rxn_len) {
    let rx = cell_rxn[aid];
    let f_Na = rx.x; let f_H2O = rx.y; let q_flare_kg = rx.z;
    if (f_Na > 0.0 || f_H2O > 0.0) {
      reacted = true;
      let d_na = sp.x * f_Na;
      let d_w = sp.y * f_H2O;
      let m_na_new = max(0.0, sp.x - d_na);
      let m_w_new = max(0.0, sp.y - d_w);
      let d_tot = d_na + d_w;
      let d_h2 = d_tot * SW_R_H2;
      let d_naoh = d_tot - d_h2;
      sp = vec4<f32>(m_na_new, m_w_new, sp.z + d_naoh, sp.w + d_h2);
      let dxi_p = d_tot / SW_M_RXN;
      q_rxn_J = dxi_p * sw.u3.y;
      q_rxn_W = q_rxn_J / max(dt, 1.0e-6);
      pmeta.y = pmeta.y + dxi_p;
    }
    if (q_flare_kg > 0.0 && sp.w > 0.0) {
      let fl_rem = max(0.0, sp.w * SW_H2_LHV - pmeta.w);
      if (fl_rem > 0.0) {
        q_flare_J = min(sp.w * q_flare_kg, fl_rem);
        pmeta.w = pmeta.w + q_flare_J;
        q_rxn_W = q_rxn_W + q_flare_J / max(dt, 1.0e-6);
      }
    }
  }
  // Enthalpy update (exact FLIP dT_grid) & exact latent-heat plateau inversion
  let cp_new = sw_species_cp(sp);
  let t_melt = sw.u5.x; let l_fus = sw.u5.y; let t_boil = sw.u5.z; let l_vap = sw.u5.w;
  var H_cur = select(cp_new * T_old + am_old * sp.x * l_fus + av_old * sp.y * l_vap, ph.z, !reacted && ph.z > 0.0);
  if ((flags & 2u) != 0u) { H_cur = H_cur + cp_old * dt_grid; }
  H_cur = H_cur + q_rxn_J + q_flare_J;
  let th_res = sw_invert_enthalpy(H_cur, sp, t_melt, l_fus, t_boil, l_vap);
  T_new = th_res.x; am_new = th_res.y; av_new = th_res.z; H_new = th_res.w;
  // Advect position within [2.05*dx, (gn-2.05)*dx]
  let lo_p = 2.05 * dx; let hi_p = (f32(gn) - 2.05) * dx;
  var x_new = pos_m.xyz + dt * v_new;
  x_new = clamp(x_new, vec3<f32>(lo_p), vec3<f32>(hi_p));
  // Deformation gradient F & J2 plasticity / fluid reset
  let f0_j = p_soa[4u * cap + pi]; let f1_pl = p_soa[5u * cap + pi]; let f2_v0 = p_soa[6u * cap + pi];
  var pl_str = f1_pl.w; let vol0 = f2_v0.w;
  let y_na_s = (sp.x / m_tot) * (1.0 - am_new);
  var nf0 = vec3<f32>(1.0, 0.0, 0.0); var nf1 = vec3<f32>(0.0, 1.0, 0.0); var nf2 = vec3<f32>(0.0, 0.0, 1.0);
  var J_new = 1.0;
  if (y_na_s > 0.25) {
    let F_old = mat3x3<f32>(f0_j.xyz, f1_pl.xyz, f2_v0.xyz);
    let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
    let C_m = mat3x3<f32>(c0, c1, c2);
    var F_n = (eye + dt * C_m) * F_old;
    let d_f = sw_mat3_det(F_n);
    J_new = select(0.5, clamp(d_f, 0.45, 2.2), d_f > 0.05);
    if (d_f > 0.05) { F_n = F_n * pow(J_new / d_f, 1.0 / 3.0); } else { F_n = eye * pow(J_new, 1.0 / 3.0); }
    let B = F_n * transpose(F_n);
    let tr3 = (B[0].x + B[1].y + B[2].z) * (1.0 / 3.0);
    let d00 = B[0].x - tr3; let d11 = B[1].y - tr3; let d22 = B[2].z - tr3;
    let dev_n2 = d00*d00 + d11*d11 + d22*d22 + 2.0*(B[0].y*B[0].y + B[0].z*B[0].z + B[1].z*B[1].z);
    let tau_eq = sw.u3.w * pow(J_new, -2.0 / 3.0) * sqrt(max(0.0, 1.5 * dev_n2));
    if (tau_eq > sw.u6.y) {
      let beta = clamp(sw.u6.y / tau_eq, 0.25, 1.0);
      let j13 = pow(J_new, 1.0 / 3.0);
      let F_iso = F_n * (1.0 / max(j13, 1.0e-5));
      F_n = (beta * F_iso + (1.0 - beta) * eye) * j13;
      let d_p = sw_mat3_det(F_n);
      if (d_p > 0.05) { F_n = F_n * pow(J_new / d_p, 1.0 / 3.0); }
      pl_str = pl_str + (1.0 - beta) * 0.5;
    }
    nf0 = F_n[0]; nf1 = F_n[1]; nf2 = F_n[2];
  } else {
    let J_prev = clamp(f0_j.w, 0.5, 2.0);
    J_new = clamp(J_prev * (1.0 + dt * (c0.x + c1.y + c2.z)), 0.5, 2.0);
    let s_j = pow(J_new, 1.0 / 3.0);
    nf0 = vec3<f32>(s_j, 0.0, 0.0); nf1 = vec3<f32>(0.0, s_j, 0.0); nf2 = vec3<f32>(0.0, 0.0, s_j);
  }
  var pflag = 0.0;
  if (sp.w > 0.002 * m_tot || av_new > 0.25) { pflag = 4.0; }
  else if (sp.z > 0.25 * m_tot) { pflag = 3.0; }
  else if (pmeta.x > 0.5) { pflag = select(1.0, 2.0, am_new >= 0.5); }
  pmeta.z = pflag;
  let vis = sw_compute_vis_rgba(sp, m_tot, T_new, am_new, av_new, q_rxn_W);
  p_soa[pi] = vec4<f32>(x_new, m_tot);
  p_soa[cap + pi] = vec4<f32>(v_new, T_new);
  p_soa[2u * cap + pi] = sp;
  p_soa[3u * cap + pi] = vec4<f32>(am_new, av_new, H_new, q_rxn_W);
  p_soa[4u * cap + pi] = vec4<f32>(nf0, J_new);
  p_soa[5u * cap + pi] = vec4<f32>(nf1, pl_str);
  p_soa[6u * cap + pi] = vec4<f32>(nf2, vol0);
  p_soa[7u * cap + pi] = vec4<f32>(c0, 0.0);
  p_soa[8u * cap + pi] = vec4<f32>(c1, 0.0);
  p_soa[9u * cap + pi] = vec4<f32>(c2, 0.0);
  p_soa[10u * cap + pi] = vis;
  p_soa[11u * cap + pi] = pmeta;
}

// === MODULE: sw_telemetry_reduce ===
@group(0) @binding(0) var<uniform> sw: SwParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> telemetry_out: array<u32>;

fn sw_t64_from_pos_f32(x: f32) -> vec2<u32> {
  let u = bitcast<u32>(x);
  let e32 = (u >> 23u) & 0xFFu;
  let fm = u & 0x7FFFFFu;
  if ((u & 0x80000000u) != 0u || e32 == 0u || e32 == 0xFFu) { return vec2<u32>(0u, 0u); }
  let e64 = e32 + 896u;
  return vec2<u32>(fm << 29u, (e64 << 20u) | (fm >> 3u));
}
fn sw_t64_add_pos(a_in: vec2<u32>, b_in: vec2<u32>) -> vec2<u32> {
  if ((a_in.x | a_in.y) == 0u) { return b_in; }
  if ((b_in.x | b_in.y) == 0u) { return a_in; }
  var a = a_in; var b = b_in;
  if (a.y < b.y || (a.y == b.y && a.x < b.x)) { a = b_in; b = a_in; }
  var ea = a.y >> 20u; let eb = b.y >> 20u;
  let diff = ea - eb;
  if (diff >= 55u) { return a; }
  let ma = vec2<u32>(a.x, (a.y & 0xFFFFFu) | 0x100000u);
  let mb = vec2<u32>(b.x, (b.y & 0xFFFFFu) | 0x100000u);
  var sb_lo = mb.x; var sb_hi = mb.y; var sticky = 0u;
  if (diff > 0u) {
    if (diff < 32u) {
      let rsh = 32u - diff;
      sticky = select(0u, 1u, (mb.x << rsh) != 0u);
      sb_lo = (mb.x >> diff) | (mb.y << rsh);
      sb_hi = mb.y >> diff;
    } else {
      let d2 = diff - 32u;
      sticky = select(0u, 1u, mb.x != 0u || (d2 > 0u && (mb.y << (32u - d2)) != 0u));
      sb_lo = select(mb.y >> d2, 0u, d2 >= 32u);
      sb_hi = 0u;
    }
  }
  var s_lo = ma.x + sb_lo;
  let c0 = select(0u, 1u, s_lo < ma.x);
  var s_hi = ma.y + sb_hi + c0;
  if ((s_hi & 0x200000u) != 0u) {
    let rb = s_lo & 1u;
    s_lo = (s_lo >> 1u) | (s_hi << 31u);
    s_hi = s_hi >> 1u;
    ea = ea + 1u;
    if (rb != 0u && (sticky != 0u || (s_lo & 1u) != 0u)) {
      s_lo = s_lo + 1u;
      if (s_lo == 0u) { s_hi = s_hi + 1u; }
      if ((s_hi & 0x200000u) != 0u) {
        s_lo = (s_lo >> 1u) | (s_hi << 31u);
        s_hi = s_hi >> 1u;
        ea = ea + 1u;
      }
    }
  }
  return vec2<u32>(s_lo, (ea << 20u) | (s_hi & 0xFFFFFu));
}
fn sw_t64_to_pos_f32_bits(a: vec2<u32>) -> u32 {
  if ((a.x | a.y) == 0u) { return 0u; }
  let e64 = a.y >> 20u;
  if (e64 <= 896u) { return 0u; }
  let e32 = e64 - 896u;
  if (e32 >= 255u) { return 0x7F800000u; }
  let sig23 = ((a.y & 0xFFFFFu) << 3u) | (a.x >> 29u);
  let rem29 = a.x & 0x1FFFFFFFu;
  let rup = (rem29 > 0x10000000u) || (rem29 == 0x10000000u && (sig23 & 1u) != 0u);
  return ((e32 << 23u) | sig23) + select(0u, 1u, rup);
}
var<workgroup> tr_m_tot_na: array<vec4<u32>, 64>;
var<workgroup> tr_m_w_oh: array<vec4<u32>, 64>;
var<workgroup> tr_m_h2_st: array<vec4<u32>, 64>;
var<workgroup> tr_b: array<vec4<f32>, 64>;
var<workgroup> tr_c: array<vec4<f32>, 64>;
var<workgroup> tr_u: array<vec4<u32>, 64>;

@compute @workgroup_size(64)
fn sw_telemetry_reduce(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let cap = sw.u0.x;
  var m_tot = vec2<u32>(0u, 0u); var m_na = vec2<u32>(0u, 0u);
  var m_h2o = vec2<u32>(0u, 0u); var m_naoh = vec2<u32>(0u, 0u);
  var m_h2 = vec2<u32>(0u, 0u); var m_st = vec2<u32>(0u, 0u);
  var t_max = 0.0; var y_h2_max = 0.0;
  var xi_tot = 0.0; var e_kin = 0.0; var e_th = 0.0; var q_tot = 0.0;
  var nans = 0u; var h_lo = 0x811c9dc5u ^ (tid * 0x9e3779b9u); var h_hi = 0x01000193u + tid; var act = 0u;
  for (var i = tid; i < cap; i = i + 64u) {
    let pm = p_soa[i]; let vt = p_soa[cap + i]; let sp = p_soa[2u * cap + i];
    let ph = p_soa[3u * cap + i]; let mt = p_soa[11u * cap + i];
    let bad = sw_is_nonfinite(pm.x) || sw_is_nonfinite(pm.y) || sw_is_nonfinite(pm.z) || sw_is_nonfinite(pm.w) ||
              sw_is_nonfinite(vt.x) || sw_is_nonfinite(vt.y) || sw_is_nonfinite(vt.z) || sw_is_nonfinite(vt.w) ||
              sw_is_nonfinite(sp.x) || sw_is_nonfinite(sp.y) || sw_is_nonfinite(sp.z) || sw_is_nonfinite(sp.w) ||
              sw_is_nonfinite(ph.z);
    if (bad) { nans = nans + 1u; }
    else if (pm.w > 0.0) {
      act = act + 1u;
      m_tot = sw_t64_add_pos(m_tot, sw_t64_from_pos_f32(pm.w));
      m_na = sw_t64_add_pos(m_na, sw_t64_from_pos_f32(sp.x));
      m_h2o = sw_t64_add_pos(m_h2o, sw_t64_from_pos_f32(sp.y));
      m_naoh = sw_t64_add_pos(m_naoh, sw_t64_from_pos_f32(sp.z));
      m_h2 = sw_t64_add_pos(m_h2, sw_t64_from_pos_f32(sp.w));
      m_st = sw_t64_add_pos(m_st, sw_t64_from_pos_f32(sp.y * clamp(ph.y, 0.0, 1.0)));
      t_max = max(t_max, vt.w);
      if (sp.w > 1.0e-7) { y_h2_max = max(y_h2_max, pm.y); }
      xi_tot = xi_tot + mt.y;
      e_kin = e_kin + 0.5 * pm.w * dot(vt.xyz, vt.xyz);
      e_th = e_th + ph.z; q_tot = q_tot + ph.w;
    }
    let w0 = bitcast<u32>(pm.x) ^ (bitcast<u32>(pm.y) * 0x9e3779b1u) ^ bitcast<u32>(pm.z);
    let w1 = bitcast<u32>(vt.w) ^ (bitcast<u32>(sp.x) * 0x85ebca77u) ^ bitcast<u32>(sp.w);
    h_lo = (h_lo ^ w0) * 0x01000193u;
    h_hi = (h_hi ^ w1) * 0x01000193u;
  }
  tr_m_tot_na[tid] = vec4<u32>(m_tot, m_na);
  tr_m_w_oh[tid] = vec4<u32>(m_h2o, m_naoh);
  tr_m_h2_st[tid] = vec4<u32>(m_h2, m_st);
  tr_b[tid] = vec4<f32>(0.0, 0.0, t_max, y_h2_max);
  tr_c[tid] = vec4<f32>(xi_tot, e_kin, e_th, q_tot);
  tr_u[tid] = vec4<u32>(nans, h_lo, h_hi, act);
  workgroupBarrier();
  for (var s = 32u; s > 0u; s = s >> 1u) {
    if (tid < s) {
      let a0 = tr_m_tot_na[tid]; let b0 = tr_m_tot_na[tid + s];
      let a1 = tr_m_w_oh[tid]; let b1 = tr_m_w_oh[tid + s];
      let a2 = tr_m_h2_st[tid]; let b2 = tr_m_h2_st[tid + s];
      tr_m_tot_na[tid] = vec4<u32>(sw_t64_add_pos(a0.xy, b0.xy), sw_t64_add_pos(a0.zw, b0.zw));
      tr_m_w_oh[tid] = vec4<u32>(sw_t64_add_pos(a1.xy, b1.xy), sw_t64_add_pos(a1.zw, b1.zw));
      tr_m_h2_st[tid] = vec4<u32>(sw_t64_add_pos(a2.xy, b2.xy), sw_t64_add_pos(a2.zw, b2.zw));
      let ob = tr_b[tid + s]; let oc = tr_c[tid + s]; let ou = tr_u[tid + s];
      tr_b[tid] = vec4<f32>(0.0, 0.0, max(tr_b[tid].z, ob.z), max(tr_b[tid].w, ob.w));
      tr_c[tid] = tr_c[tid] + oc;
      tr_u[tid] = vec4<u32>(tr_u[tid].x + ou.x, (tr_u[tid].y ^ ou.y) * 0x01000193u, (tr_u[tid].z ^ ou.z) * 0x01000193u, tr_u[tid].w + ou.w);
    }
    workgroupBarrier();
  }
  if (tid == 0u) {
    let m0 = tr_m_tot_na[0u]; let m1 = tr_m_w_oh[0u]; let m2 = tr_m_h2_st[0u];
    let rb = tr_b[0u]; let rc = tr_c[0u]; let ru = tr_u[0u];
    telemetry_out[0u] = sw_t64_to_pos_f32_bits(m0.xy); telemetry_out[1u] = sw_t64_to_pos_f32_bits(m0.zw);
    telemetry_out[2u] = sw_t64_to_pos_f32_bits(m1.xy); telemetry_out[3u] = sw_t64_to_pos_f32_bits(m1.zw);
    telemetry_out[4u] = sw_t64_to_pos_f32_bits(m2.xy); telemetry_out[5u] = sw_t64_to_pos_f32_bits(m2.zw);
    telemetry_out[6u] = bitcast<u32>(rb.z); telemetry_out[7u] = bitcast<u32>(rb.w);
    telemetry_out[8u] = bitcast<u32>(rc.x); telemetry_out[9u] = bitcast<u32>(rc.y);
    telemetry_out[10u] = bitcast<u32>(rc.z); telemetry_out[11u] = bitcast<u32>(rc.w);
    telemetry_out[12u] = ru.x; telemetry_out[13u] = ru.y;
    telemetry_out[14u] = ru.z; telemetry_out[15u] = ru.w;
  }
}

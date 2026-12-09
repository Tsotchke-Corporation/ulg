// ============================================================================
// ULG 2.0 Eshkol Law-Kernel MLS-MPM v2 (WGSL — 2.5 KiB SRAM Cell-Reduced P2G)
// Zero CAS spin loops, Active-Cell Indirect Dispatch, <= 7/8 storage bindings,
// Scale-Invariant Exact 3x3 Jacobi SVD, CFL-Consistent J2, Bitwise Deterministic.
// ============================================================================

struct MpmParams {
  grid_dims: vec4<u32>,
  counts: vec4<u32>,
  origin_dt: vec4<f32>,
  spacing_g: vec4<f32>,
  scale_fric: vec4<f32>,
  fsi0: vec4<f32>,
  fsi1: vec4<f32>,
  heat0: vec4<f32>,
  heat1: vec4<f32>,
  spawn_cfg: vec4<u32>,
  obs0: vec4<f32>,
  melt_cfg: vec4<u32>,
  interact0: vec4<f32>,
  interact1: vec4<f32>,
};

struct UnifiedMatRow {
  mech: vec4<f32>, thermo: vec4<f32>, phase: vec4<f32>, em: vec4<f32>,
  nuc: vec4<f32>, nuc2: vec4<f32>, pbr0: vec4<f32>, pbr1: vec4<f32>,
};

struct UnifiedMpmMeta {
  mat_id: u32, body_id: u32, flags: u32, source_elem_idx: u32,
};

struct UnifiedMpmParticleAoS {
  pos_m: vec4<f32>, vel_v0: vec4<f32>, f0_j: vec4<f32>, f1_ep: vec4<f32>,
  f2_r: vec4<f32>, c0_mf: vec4<f32>, c1_dm: vec4<f32>, c2_t: vec4<f32>,
};

fn eshkol_iso_pressure(J: f32, k_vol: f32) -> f32 {
  return ((k_vol * (J - 1.0)) * J);
}

fn bspline_w(f: f32) -> vec3<f32> {
  let a = 1.5 - f; let b = f - 1.0; let c = f - 0.5;
  return vec3<f32>(0.5 * a * a, 0.75 - b * b, 0.5 * c * c);
}

fn mat3_det(m: mat3x3<f32>) -> f32 { return dot(m[0], cross(m[1], m[2])); }

fn svd3x3_polar_rot(F: mat3x3<f32>) -> mat3x3<f32> {
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  var s00 = dot(F[0], F[0]); var s11 = dot(F[1], F[1]); var s22 = dot(F[2], F[2]);
  var s01 = dot(F[0], F[1]); var s02 = dot(F[0], F[2]); var s12 = dot(F[1], F[2]);
  let tr_s = s00 + s11 + s22;
  if (!(tr_s > 1.0e-12)) { return eye; }
  var v0 = vec3<f32>(1.0, 0.0, 0.0); var v1 = vec3<f32>(0.0, 1.0, 0.0); var v2 = vec3<f32>(0.0, 0.0, 1.0);
  for (var sw = 0u; sw < 6u; sw = sw + 1u) {
    if (abs(s01) > 1.0e-7 * (s00 + s11)) {
      let tau = (s11 - s00) / (2.0 * s01);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = 1.0 / sqrt(1.0 + t * t); let s = t * c;
      let ns00 = c*c*s00 - 2.0*s*c*s01 + s*s*s11; let ns11 = s*s*s00 + 2.0*s*c*s01 + c*c*s11;
      let ns02 = c*s02 - s*s12; let ns12 = s*s02 + c*s12;
      s00 = ns00; s11 = ns11; s01 = 0.0; s02 = ns02; s12 = ns12;
      let nv0 = c*v0 - s*v1; let nv1 = s*v0 + c*v1; v0 = nv0; v1 = nv1;
    }
    if (abs(s02) > 1.0e-7 * (s00 + s22)) {
      let tau = (s22 - s00) / (2.0 * s02);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = 1.0 / sqrt(1.0 + t * t); let s = t * c;
      let ns00 = c*c*s00 - 2.0*s*c*s02 + s*s*s22; let ns22 = s*s*s00 + 2.0*s*c*s02 + c*c*s22;
      let ns01 = c*s01 - s*s12; let ns12 = s*s01 + c*s12;
      s00 = ns00; s22 = ns22; s02 = 0.0; s01 = ns01; s12 = ns12;
      let nv0 = c*v0 - s*v2; let nv2 = s*v0 + c*v2; v0 = nv0; v2 = nv2;
    }
    if (abs(s12) > 1.0e-7 * (s11 + s22)) {
      let tau = (s22 - s11) / (2.0 * s12);
      let t = select(-1.0 / (-tau + sqrt(1.0 + tau * tau)), 1.0 / (tau + sqrt(1.0 + tau * tau)), tau >= 0.0);
      let c = 1.0 / sqrt(1.0 + t * t); let s = t * c;
      let ns11 = c*c*s11 - 2.0*s*c*s12 + s*s*s22; let ns22 = s*s*s11 + 2.0*s*c*s12 + c*c*s22;
      let ns01 = c*s01 - s*s02; let ns02 = s*s01 + c*s02;
      s11 = ns11; s22 = ns22; s12 = 0.0; s01 = ns01; s02 = ns02;
      let nv1 = c*v1 - s*v2; let nv2 = s*v1 + c*v2; v1 = nv1; v2 = nv2;
    }
  }
  var V = mat3x3<f32>(v0, v1, v2);
  if (mat3_det(V) < 0.0) { V[2] = -V[2]; }
  let b0 = F * V[0]; let b1 = F * V[1]; let b2 = F * V[2];
  let n0 = length(b0); let n1 = length(b1); let n2 = length(b2);
  let n_ref = max(1.0e-6, 1.0e-5 * sqrt(tr_s));
  let g0 = n0 > n_ref; let g1 = n1 > n_ref; let g2 = n2 > n_ref;
  var u0 = vec3<f32>(1.0, 0.0, 0.0); var u1 = vec3<f32>(0.0, 1.0, 0.0); var u2 = vec3<f32>(0.0, 0.0, 1.0);
  if (g0 && g1 && g2) {
    u0 = b0 / n0;
    let o1 = b1 - dot(b1, u0) * u0; u1 = o1 / max(1.0e-8, length(o1));
    let o2 = b2 - dot(b2, u0) * u0 - dot(b2, u1) * u1; u2 = o2 / max(1.0e-8, length(o2));
  } else if (g0 && g1) {
    u0 = b0 / n0; let o1 = b1 - dot(b1, u0) * u0; u1 = o1 / max(1.0e-8, length(o1)); u2 = cross(u0, u1);
  } else if (g0 && g2) {
    u0 = b0 / n0; let o2 = b2 - dot(b2, u0) * u0; u2 = o2 / max(1.0e-8, length(o2)); u1 = cross(u2, u0);
  } else if (g1 && g2) {
    u1 = b1 / n1; let o2 = b2 - dot(b2, u1) * u1; u2 = o2 / max(1.0e-8, length(o2)); u0 = cross(u1, u2);
  } else if (g0) {
    u0 = b0 / n0; let ref_v = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u0.x) < 0.9);
    u1 = normalize(cross(u0, ref_v)); u2 = cross(u0, u1);
  } else if (g1) {
    u1 = b1 / n1; let ref_v = select(vec3<f32>(0.0, 0.0, 1.0), vec3<f32>(1.0, 0.0, 0.0), abs(u1.x) < 0.9);
    u2 = normalize(cross(u1, ref_v)); u0 = cross(u1, u2);
  } else if (g2) {
    u2 = b2 / n2; let ref_v = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(u2.x) < 0.9);
    u0 = normalize(cross(u2, ref_v)); u1 = cross(u2, u0);
  } else { return eye; }
  var U = mat3x3<f32>(u0, u1, u2);
  if (mat3_det(U) < 0.0) {
    if (n0 <= n1 && n0 <= n2) { U[0] = -U[0]; }
    else if (n1 <= n0 && n1 <= n2) { U[1] = -U[1]; }
    else { U[2] = -U[2]; }
  }
  return U * transpose(V);
}

// === MODULE: aos_soa_bridge ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> aos_in: array<UnifiedMpmParticleAoS>;
@group(0) @binding(2) var<storage, read_write> p_soa: array<vec4<f32>>;

@compute @workgroup_size(64)
fn mpm_import_aos(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x; let cap = mp.counts.x;
  if (pi >= cap) { return; }
  let p = aos_in[pi];
  p_soa[pi] = p.pos_m;
  p_soa[cap + pi] = p.vel_v0;
  p_soa[2u * cap + pi] = vec4<f32>(p.c0_mf.w, p.c1_dm.w, p.f1_ep.w, p.c2_t.w);
  p_soa[3u * cap + pi] = p.f0_j;
  p_soa[4u * cap + pi] = vec4<f32>(p.f1_ep.xyz, p.f2_r.w);
  p_soa[5u * cap + pi] = vec4<f32>(p.f2_r.xyz, 0.0);
  p_soa[6u * cap + pi] = vec4<f32>(p.c0_mf.xyz, 0.0);
  p_soa[7u * cap + pi] = vec4<f32>(p.c1_dm.xyz, 0.0);
  p_soa[8u * cap + pi] = vec4<f32>(p.c2_t.xyz, 0.0);
}

// === MODULE: soa_to_aos ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> aos_out: array<UnifiedMpmParticleAoS>;

@compute @workgroup_size(64)
fn mpm_export_aos(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x; let cap = mp.counts.x;
  if (pi >= cap) { return; }
  let pos_m = p_soa[pi]; let vel_v0 = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];
  let f0_j = p_soa[3u * cap + pi]; let f1_r = p_soa[4u * cap + pi]; let f2_p = p_soa[5u * cap + pi];
  let c0 = p_soa[6u * cap + pi]; let c1 = p_soa[7u * cap + pi]; let c2 = p_soa[8u * cap + pi];
  aos_out[pi] = UnifiedMpmParticleAoS(
    pos_m, vel_v0, f0_j,
    vec4<f32>(f1_r.xyz, sth.z), vec4<f32>(f2_p.xyz, f1_r.w),
    vec4<f32>(c0.xyz, sth.x), vec4<f32>(c1.xyz, sth.y), vec4<f32>(c2.xyz, sth.w)
  );
}

// === MODULE: bin_count ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> cell_counts: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;
@group(0) @binding(4) var<storage, read_write> active_meta: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> active_cids: array<u32>;
@group(0) @binding(6) var<storage, read_write> cell_active_id: array<u32>;

@compute @workgroup_size(64)
fn mpm_bin_clear(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i == 0u) {
    atomicStore(&active_meta[0u], 0u);
    atomicStore(&active_meta[1u], 1u);
    atomicStore(&active_meta[2u], 1u);
  }
  if (i < mp.grid_dims.w) {
    atomicStore(&cell_counts[i], 0u);
    cell_active_id[i] = 0xffffffffu;
  }
  if (i < mp.counts.x) { sorted_pidx[i] = 0xffffffffu; }
}

@compute @workgroup_size(64)
fn mpm_bin_count(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let pm = p_soa[pi];
  if (pm.w <= 0.0) { return; }
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let gx = clamp((pm.x - mp.origin_dt.x) / mp.spacing_g.x, 1.1, f32(nx) - 2.1);
  let gy = clamp((pm.y - mp.origin_dt.y) / mp.spacing_g.y, 1.1, f32(ny) - 2.1);
  let gz = clamp((pm.z - mp.origin_dt.z) / mp.spacing_g.z, 1.1, f32(nz) - 2.1);
  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));
  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));
  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));
  let cid = (bz * ny + by) * nx + bx;
  let prev = atomicAdd(&cell_counts[cid], 1u);
  if (prev == 0u) {
    let aid = atomicAdd(&active_meta[0u], 1u);
    if (aid < arrayLength(&active_cids)) {
      active_cids[aid] = cid;
      cell_active_id[cid] = aid;
    }
  }
}

// === MODULE: prefix_scan ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> cell_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> cell_offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> block_sums: array<u32>;
@group(0) @binding(4) var<storage, read_write> cell_cursors: array<u32>;
@group(0) @binding(5) var<storage, read_write> cell_span: array<vec2<u32>>;

var<workgroup> scan_sh: array<u32, 528>;
fn pad_idx(i: u32) -> u32 { return i + (i >> 5u); }

@compute @workgroup_size(256)
fn mpm_scan_blocks(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let base = wgid.x * 512u; let n = mp.grid_dims.w;
  let i0 = base + tid; let i1 = base + tid + 256u;
  var v0 = 0u; if (i0 < n) { v0 = cell_counts[i0]; }
  var v1 = 0u; if (i1 < n) { v1 = cell_counts[i1]; }
  scan_sh[pad_idx(tid)] = v0; scan_sh[pad_idx(tid + 256u)] = v1;
  var off = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = pad_idx(off * (2u * tid + 1u) - 1u); let bi = pad_idx(off * (2u * tid + 2u) - 1u);
      scan_sh[bi] = scan_sh[bi] + scan_sh[ai];
    }
    off = off << 1u;
  }
  if (tid == 0u) { block_sums[wgid.x] = scan_sh[pad_idx(511u)]; scan_sh[pad_idx(511u)] = 0u; }
  for (var d = 1u; d < 512u; d = d << 1u) {
    off = off >> 1u; workgroupBarrier();
    if (tid < d) {
      let ai = pad_idx(off * (2u * tid + 1u) - 1u); let bi = pad_idx(off * (2u * tid + 2u) - 1u);
      let t = scan_sh[ai]; scan_sh[ai] = scan_sh[bi]; scan_sh[bi] = scan_sh[bi] + t;
    }
  }
  workgroupBarrier();
  if (i0 < n) { cell_offsets[i0] = scan_sh[pad_idx(tid)]; }
  if (i1 < n) { cell_offsets[i1] = scan_sh[pad_idx(tid + 256u)]; }
}

@compute @workgroup_size(256)
fn mpm_scan_block_sums(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let nb = (mp.grid_dims.w + 511u) / 512u;
  var v0 = 0u; if (tid < nb) { v0 = block_sums[tid]; }
  var v1 = 0u; if ((tid + 256u) < nb) { v1 = block_sums[tid + 256u]; }
  scan_sh[pad_idx(tid)] = v0; scan_sh[pad_idx(tid + 256u)] = v1;
  var off = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = pad_idx(off * (2u * tid + 1u) - 1u); let bi = pad_idx(off * (2u * tid + 2u) - 1u);
      scan_sh[bi] = scan_sh[bi] + scan_sh[ai];
    }
    off = off << 1u;
  }
  if (tid == 0u) { scan_sh[pad_idx(511u)] = 0u; }
  for (var d = 1u; d < 512u; d = d << 1u) {
    off = off >> 1u; workgroupBarrier();
    if (tid < d) {
      let ai = pad_idx(off * (2u * tid + 1u) - 1u); let bi = pad_idx(off * (2u * tid + 2u) - 1u);
      let t = scan_sh[ai]; scan_sh[ai] = scan_sh[bi]; scan_sh[bi] = scan_sh[bi] + t;
    }
  }
  workgroupBarrier();
  if (tid < nb) { block_sums[tid] = scan_sh[pad_idx(tid)]; }
  if ((tid + 256u) < nb) { block_sums[tid + 256u] = scan_sh[pad_idx(tid + 256u)]; }
}

@compute @workgroup_size(256)
fn mpm_scan_add_offsets(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let base = wgid.x * 512u; let n = mp.grid_dims.w; let add = block_sums[wgid.x];
  let i0 = base + tid; let i1 = base + tid + 256u;
  if (i0 < n) { let v = cell_offsets[i0] + add; cell_offsets[i0] = v; cell_cursors[i0] = v; cell_span[i0] = vec2<u32>(v, cell_counts[i0]); }
  if (i1 < n) { let v = cell_offsets[i1] + add; cell_offsets[i1] = v; cell_cursors[i1] = v; cell_span[i1] = vec2<u32>(v, cell_counts[i1]); }
}

// === MODULE: bin_scatter ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> cell_cursors: array<atomic<u32>>;
@group(0) @binding(3) var<storage, read_write> sorted_pidx: array<u32>;

@compute @workgroup_size(64)
fn mpm_bin_scatter_idx(@builtin(global_invocation_id) gid: vec3<u32>) {
  let pi = gid.x;
  if (pi >= mp.counts.x) { return; }
  let pm = p_soa[pi];
  if (pm.w <= 0.0) { return; }
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let gx = clamp((pm.x - mp.origin_dt.x) / mp.spacing_g.x, 1.1, f32(nx) - 2.1);
  let gy = clamp((pm.y - mp.origin_dt.y) / mp.spacing_g.y, 1.1, f32(ny) - 2.1);
  let gz = clamp((pm.z - mp.origin_dt.z) / mp.spacing_g.z, 1.1, f32(nz) - 2.1);
  let bx = u32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));
  let by = u32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));
  let bz = u32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));
  let cid = (bz * ny + by) * nx + bx;
  let slot = atomicAdd(&cell_cursors[cid], 1u);
  if (slot < mp.counts.x) { sorted_pidx[slot] = pi; }
}

// === MODULE: cell_sort ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> active_meta: array<u32>;
@group(0) @binding(2) var<storage, read> active_cids: array<u32>;
@group(0) @binding(3) var<storage, read> cell_span: array<vec2<u32>>;
@group(0) @binding(4) var<storage, read_write> sorted_pidx: array<u32>;

@compute @workgroup_size(64)
fn mpm_cell_sort_idx(@builtin(global_invocation_id) gid: vec3<u32>) {
  let aid = gid.x;
  if (aid >= active_meta[0u]) { return; }
  let cid = active_cids[aid];
  let sp = cell_span[cid];
  let start = sp.x; let cnt = sp.y;
  if (cnt <= 1u || start + cnt > mp.counts.x) { return; }
  var gap = 1u;
  while (gap < cnt / 3u) { gap = gap * 3u + 1u; }
  while (gap >= 1u) {
    for (var i = gap; i < cnt; i = i + 1u) {
      let key = sorted_pidx[start + i];
      var j = i;
      while (j >= gap && sorted_pidx[start + j - gap] > key) {
        sorted_pidx[start + j] = sorted_pidx[start + j - gap];
        j = j - gap;
      }
      sorted_pidx[start + j] = key;
    }
    gap = gap / 3u;
  }
}

// === MODULE: cell_reduce_p2g ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> active_cids: array<u32>;
@group(0) @binding(4) var<storage, read> cell_span: array<vec2<u32>>;
@group(0) @binding(5) var<storage, read> sorted_pidx: array<u32>;
@group(0) @binding(6) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(7) var<storage, read_write> cell_corners: array<vec4<f32>>;

var<workgroup> sh_cid_span: vec4<u32>;
var<workgroup> sh_fpos_m: array<vec4<f32>, 32>;
var<workgroup> sh_v_dt: array<vec4<f32>, 32>;
var<workgroup> sh_a0_mcp: array<vec4<f32>, 32>;
var<workgroup> sh_a1_pin: array<vec4<f32>, 32>;
var<workgroup> sh_a2_pad: array<vec4<f32>, 32>;

@compute @workgroup_size(32)
fn mpm_cell_reduce_p2g(
  @builtin(workgroup_id) wgid: vec3<u32>,
  @builtin(local_invocation_id) lid: vec3<u32>
) {
  let aid = wgid.x; let tid = lid.x;
  if (tid == 0u) {
    let cid0 = active_cids[aid];
    let sp0 = cell_span[cid0];
    sh_cid_span = vec4<u32>(cid0, sp0.x, sp0.y, 0u);
  }
  let info = workgroupUniformLoad(&sh_cid_span);
  let cid = info.x; let start = info.y; let cnt = info.z;
  if (cnt == 0u) { return; }
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let cap = mp.counts.x;
  let bx = cid % nx; let by = (cid / nx) % ny; let bz = cid / (nx * ny);
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));
  let dt = mp.origin_dt.w;
  let n_mats = max(1u, arrayLength(&materials));
  let a_off = i32(tid % 3u); let b_off = i32((tid / 3u) % 3u); let c_off = i32(tid / 9u);
  let is_center = (tid == 13u);
  var m_acc = 0.0;
  var p_acc = vec3<f32>(0.0);
  var eth_acc = 0.0; var mcp_acc = 0.0; var pinned_any = 0.0;
  for (var base = 0u; base < cnt; base = base + 32u) {
    let chunk = min(32u, cnt - base);
    if (tid < chunk) {
      let si = start + base + tid;
      var pi = cap;
      if (si < cap) { pi = sorted_pidx[si]; }
      if (pi < cap) {
        let pos_m = p_soa[pi];
        let mass = pos_m.w;
        if (mass > 0.0) {
          let vel_v0 = p_soa[cap + pi];
          let sth = p_soa[2u * cap + pi];
          let mt = mpm_meta[pi];
          let mat = materials[min(mt.mat_id, n_mats - 1u)];
          let rho0 = max(100.0, mat.mech.x);
          let k_mat = max(1.0e8, mat.mech.y);
          let g_mat = max(0.0, mat.mech.z);
          let cp_mat = max(120.0, mat.thermo.z);
          let k_th = max(0.1, mat.thermo.w);
          let m_mat = k_mat + 1.3333333 * g_mat;
          let cfl_r = dx_min / max(1.0e-5, dt);
          let stiff_scale = min(1.0, (0.14 * rho0 * cfl_r * cfl_r) / max(1.0e5, m_mat));
          let k_num = k_mat * stiff_scale; let g_num = g_mat * stiff_scale;
          let melt_f = clamp(sth.x, 0.0, 1.0); let dmg = clamp(sth.y, 0.0, 1.0);
          let vol0 = max(1.0e-7, vel_v0.w);
          let F = mat3x3<f32>(p_soa[3u * cap + pi].xyz, p_soa[4u * cap + pi].xyz, p_soa[5u * cap + pi].xyz);
          let C = mat3x3<f32>(p_soa[6u * cap + pi].xyz, p_soa[7u * cap + pi].xyz, p_soa[8u * cap + pi].xyz);
          let det_f = mat3_det(F);
          let J = select(0.35, clamp(det_f, 0.35, 3.0), det_f > 0.05);
          let intact_tens = (1.0 - melt_f) * (1.0 - dmg) * (1.0 - dmg);
          let k_vol = select(k_num * intact_tens, k_num * mix(1.0, 0.45, melt_f), J < 1.0);
          let p_iso = eshkol_iso_pressure(J, k_vol);
          let g_eff = g_num * intact_tens;
          let B = F * transpose(F);
          let j_m23 = pow(J, -2.0 / 3.0);
          let iso_diag = (B[0].x + B[1].y + B[2].z) * j_m23 * (1.0 / 3.0);
          let mu_visc = melt_f * min(k_num * dt * 0.25, 2.5e3);
          let sym_c0 = vec3<f32>(2.0*C[0].x, C[0].y+C[1].x, C[0].z+C[2].x);
          let sym_c1 = vec3<f32>(C[1].x+C[0].y, 2.0*C[1].y, C[1].z+C[2].y);
          let sym_c2 = vec3<f32>(C[2].x+C[0].z, C[2].y+C[1].z, 2.0*C[2].z);
          let tau0 = vec3<f32>(p_iso + g_eff*(B[0].x*j_m23 - iso_diag) + mu_visc*sym_c0.x, g_eff*(B[0].y*j_m23) + mu_visc*sym_c0.y, g_eff*(B[0].z*j_m23) + mu_visc*sym_c0.z);
          let tau1 = vec3<f32>(g_eff*(B[1].x*j_m23) + mu_visc*sym_c1.x, p_iso + g_eff*(B[1].y*j_m23 - iso_diag) + mu_visc*sym_c1.y, g_eff*(B[1].z*j_m23) + mu_visc*sym_c1.z);
          let tau2 = vec3<f32>(g_eff*(B[2].x*j_m23) + mu_visc*sym_c2.x, g_eff*(B[2].y*j_m23) + mu_visc*sym_c2.y, p_iso + g_eff*(B[2].z*j_m23 - iso_diag) + mu_visc*sym_c2.z);
          let A0 = mass * C[0] + tau0 * (-(dt * vol0) * (4.0 / (dx * dx)));
          let A1 = mass * C[1] + tau1 * (-(dt * vol0) * (4.0 / (dy * dy)));
          let A2 = mass * C[2] + tau2 * (-(dt * vol0) * (4.0 / (dz * dz)));
          let gx = clamp((pos_m.x - mp.origin_dt.x) / dx, 1.1, f32(nx) - 2.1);
          let gy = clamp((pos_m.y - mp.origin_dt.y) / dy, 1.1, f32(ny) - 2.1);
          let gz = clamp((pos_m.z - mp.origin_dt.z) / dz, 1.1, f32(nz) - 2.1);
          let cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
          let mcp_cond = mass * cp_mat * cond_frac;
          let dt_temp = clamp(sth.w - 300.0, -299.0, 9500.0);
          let pin_f = select(0.0, 1.0, ((mt.flags & 1u) != 0u) && (melt_f < 0.55));
          sh_fpos_m[tid] = vec4<f32>(gx - f32(bx), gy - f32(by), gz - f32(bz), mass);
          sh_v_dt[tid] = vec4<f32>(vel_v0.xyz, dt_temp);
          sh_a0_mcp[tid] = vec4<f32>(A0, mcp_cond);
          sh_a1_pin[tid] = vec4<f32>(A1, pin_f);
          sh_a2_pad[tid] = vec4<f32>(A2, 0.0);
        } else { sh_fpos_m[tid] = vec4<f32>(0.0); }
      } else { sh_fpos_m[tid] = vec4<f32>(0.0); }
    }
    workgroupBarrier();
    if (tid < 27u) {
      for (var k = 0u; k < chunk; k = k + 1u) {
        let fm = sh_fpos_m[k]; let mass = fm.w;
        if (mass <= 0.0) { continue; }
        let wx = bspline_w(fm.x); let wy = bspline_w(fm.y); let wz = bspline_w(fm.z);
        let w = wx[a_off] * wy[b_off] * wz[c_off];
        if (w <= 0.0) { continue; }
        let v_dt = sh_v_dt[k]; let a0_m = sh_a0_mcp[k]; let a1_p = sh_a1_pin[k]; let a2 = sh_a2_pad[k];
        let dpos = vec3<f32>((f32(a_off) - fm.x) * dx, (f32(b_off) - fm.y) * dy, (f32(c_off) - fm.z) * dz);
        let aff = mass * v_dt.xyz + a0_m.xyz * dpos.x + a1_p.xyz * dpos.y + a2.xyz * dpos.z;
        m_acc = m_acc + w * mass;
        p_acc = p_acc + w * aff;
        if (a0_m.w > 0.0) { let wm = w * a0_m.w; eth_acc = eth_acc + wm * v_dt.w; mcp_acc = mcp_acc + wm; }
        if (is_center && a1_p.w > 0.5) { pinned_any = 1.0; }
      }
    }
    workgroupBarrier();
  }
  if (tid < 27u) {
    let out_i = (aid * 27u + tid) * 2u;
    cell_corners[out_i] = vec4<f32>(p_acc, m_acc);
    cell_corners[out_i + 1u] = vec4<f32>(eth_acc, mcp_acc, pinned_any, 0.0);
  }
}

// === MODULE: node_collect_update ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> cell_active_id: array<u32>;
@group(0) @binding(2) var<storage, read> cell_corners: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read_write> grid_out: array<vec4<f32>>;

@compute @workgroup_size(4, 4, 4)
fn mpm_node_collect_update(@builtin(global_invocation_id) gid: vec3<u32>) {
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let ix = gid.x; let iy = gid.y; let iz = gid.z;
  if (ix >= nx || iy >= ny || iz >= nz) { return; }
  let n_idx = (iz * ny + iy) * nx + ix;
  let n_total = mp.grid_dims.w;
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  var m_acc = 0.0; var p_acc = vec3<f32>(0.0);
  var eth_acc = 0.0; var mcp_acc = 0.0; var is_pinned = false;
  let bx_min = max(0, i32(ix) - 2); let bx_max = min(i32(nx) - 3, i32(ix));
  let by_min = max(0, i32(iy) - 2); let by_max = min(i32(ny) - 3, i32(iy));
  let bz_min = max(0, i32(iz) - 2); let bz_max = min(i32(nz) - 3, i32(iz));
  for (var bz = bz_min; bz <= bz_max; bz = bz + 1) {
    let c_off = u32(i32(iz) - bz);
    for (var by = by_min; by <= by_max; by = by + 1) {
      let b_off = u32(i32(iy) - by);
      for (var bx = bx_min; bx <= bx_max; bx = bx + 1) {
        let cid = (u32(bz) * ny + u32(by)) * nx + u32(bx);
        let aid = cell_active_id[cid];
        if (aid == 0xffffffffu) { continue; }
        let a_off = u32(i32(ix) - bx);
        let corner = (c_off * 3u + b_off) * 3u + a_off;
        let ci = (aid * 27u + corner) * 2u;
        let pm = cell_corners[ci];
        let th = cell_corners[ci + 1u];
        m_acc = m_acc + pm.w;
        p_acc = p_acc + pm.xyz;
        eth_acc = eth_acc + th.x; mcp_acc = mcp_acc + th.y;
        if (th.z > 0.5) { is_pinned = true; }
      }
    }
  }
  let m = m_acc;
  if (!(m > 1.0e-12)) {
    grid_out[n_idx] = vec4<f32>(0.0);
    grid_out[n_total + n_idx] = vec4<f32>(mp.fsi1.w, 0.0, 0.0, 0.0);
    return;
  }
  var v = p_acc / m;
  if (!(abs(v.x) < 1.0e6 && abs(v.y) < 1.0e6 && abs(v.z) < 1.0e6)) { v = vec3<f32>(0.0); }
  var t_node = mp.fsi1.w; var has_t = 0.0;
  if (mcp_acc > 1.0e-30) { t_node = clamp(300.0 + (eth_acc / mcp_acc), 1.9, 10000.0); has_t = 1.0; }
  if (is_pinned) {
    grid_out[n_idx] = vec4<f32>(0.0, 0.0, 0.0, m);
    grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 1.0, 0.0);
    return;
  }
  let dt = mp.origin_dt.w;
  v.y = v.y + mp.spacing_g.w * dt;
  v = v * exp(-max(0.0, mp.scale_fric.w) * dt);
  let y_world = mp.origin_dt.y + f32(iy) * dy;
  let mu = max(0.0, mp.scale_fric.z);
  if ((iy <= 1u || y_world <= mp.scale_fric.y) && v.y < 0.0) {
    let dv_n = -v.y; v.y = 0.0;
    let vt_len = length(vec2<f32>(v.x, v.z));
    if (vt_len > 1.0e-5) { let sc = max(0.0, 1.0 - mu * dv_n / vt_len); v.x = v.x * sc; v.z = v.z * sc; }
  }
  if (iy >= ny - 2u && v.y > 0.0) { v.y = 0.0; }
  if (ix <= 1u && v.x < 0.0) { v.x = 0.0; }
  if (ix >= nx - 2u && v.x > 0.0) { v.x = 0.0; }
  if (iz <= 1u && v.z < 0.0) { v.z = 0.0; }
  if (iz >= nz - 2u && v.z > 0.0) { v.z = 0.0; }
  let dx_min = min(dx, min(dy, dz));
  let v_cap = min(65.0, 0.45 * dx_min / max(1.0e-6, dt));
  let spd = length(v);
  if (spd > v_cap) { v = v * (v_cap / spd); }
  grid_out[n_idx] = vec4<f32>(v, m);
  grid_out[n_total + n_idx] = vec4<f32>(t_node, has_t, 0.0, 0.0);
}

// === MODULE: g2p_svd ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(3) var<storage, read> sorted_pidx: array<u32>;
@group(0) @binding(4) var<storage, read> grid_out: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> p_soa: array<vec4<f32>>;

@compute @workgroup_size(64)
fn mpm_g2p_svd(@builtin(global_invocation_id) gid: vec3<u32>) {
  let si = gid.x; let cap = mp.counts.x;
  if (si >= cap) { return; }
  let pi = sorted_pidx[si];
  if (pi >= cap) { return; }
  let pos_m = p_soa[pi]; let mass = pos_m.w;
  if (mass <= 0.0) { return; }
  let vel_v0 = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];
  let mt = mpm_meta[pi];
  let mat = materials[min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u)];
  let rho0 = max(100.0, mat.mech.x); let k_mat = max(1.0e8, mat.mech.y);
  let g_mat = max(0.0, mat.mech.z); let sig_y0 = max(1.0e5, mat.mech.w);
  let t_melt = max(250.0, mat.thermo.x); let cp_mat = max(120.0, mat.thermo.z);
  let k_th = max(0.1, mat.thermo.w); let dh_fus = max(2.0e4, mat.phase.x);
  let dt = mp.origin_dt.w;
  let dx = mp.spacing_g.x; let dy = mp.spacing_g.y; let dz = mp.spacing_g.z;
  let dx_min = min(dx, min(dy, dz));
  let nx = mp.grid_dims.x; let ny = mp.grid_dims.y; let nz = mp.grid_dims.z;
  let n_total = mp.grid_dims.w;
  let gx = clamp((pos_m.x - mp.origin_dt.x) / dx, 1.1, f32(nx) - 2.1);
  let gy = clamp((pos_m.y - mp.origin_dt.y) / dy, 1.1, f32(ny) - 2.1);
  let gz = clamp((pos_m.z - mp.origin_dt.z) / dz, 1.1, f32(nz) - 2.1);
  let bx = i32(clamp(i32(floor(gx - 0.5)), 0, i32(nx) - 3));
  let by = i32(clamp(i32(floor(gy - 0.5)), 0, i32(ny) - 3));
  let bz = i32(clamp(i32(floor(gz - 0.5)), 0, i32(nz) - 3));
  let fx = gx - f32(bx); let fy = gy - f32(by); let fz = gz - f32(bz);
  let wx = bspline_w(fx); let wy = bspline_w(fy); let wz = bspline_w(fz);
  let inv_d_scale = vec3<f32>(4.0 / (dx * dx), 4.0 / (dy * dy), 4.0 / (dz * dz));
  var v_new = vec3<f32>(0.0);
  var c0 = vec3<f32>(0.0); var c1 = vec3<f32>(0.0); var c2 = vec3<f32>(0.0);
  var t_grid_sum = 0.0; var t_w_sum = 0.0;
  for (var a = 0; a < 3; a = a + 1) {
    let ix = u32(bx + a); let wa = wx[a];
    for (var b_i = 0; b_i < 3; b_i = b_i + 1) {
      let iy = u32(by + b_i); let wab = wa * wy[b_i];
      for (var c = 0; c < 3; c = c + 1) {
        let iz = u32(bz + c); let w = wab * wz[c];
        if (w <= 0.0) { continue; }
        let n_idx = (iz * ny + iy) * nx + ix;
        let vn = grid_out[n_idx].xyz; let gth = grid_out[n_total + n_idx];
        v_new = v_new + w * vn;
        let dd = vec3<f32>((f32(a) - fx) * dx, (f32(b_i) - fy) * dy, (f32(c) - fz) * dz) * inv_d_scale * w;
        c0 = c0 + vn * dd.x; c1 = c1 + vn * dd.y; c2 = c2 + vn * dd.z;
        if (gth.y > 0.5) { t_grid_sum = t_grid_sum + w * gth.x; t_w_sum = t_w_sum + w; }
      }
    }
  }
  var melt_f = clamp(sth.x, 0.0, 1.0); var dmg = clamp(sth.y, 0.0, 1.0);
  var eq_pl = max(0.0, sth.z); var t_p = max(1.9, sth.w);
  let h_sol = cp_mat * t_melt; let h_liq = h_sol + dh_fus;
  var h_cur = cp_mat * t_p + melt_f * dh_fus;
  if (t_w_sum > 1.0e-4) {
    let cond_frac = clamp((k_th / (rho0 * cp_mat)) * dt / (dx_min * dx_min) * 2.0, 0.0, 0.20);
    h_cur = max(cp_mat * 1.9, h_cur + cp_mat * ((t_grid_sum / t_w_sum) - t_p) * cond_frac);
  }
  if (h_cur <= h_sol) { melt_f = 0.0; t_p = h_cur / cp_mat; }
  else if (h_cur >= h_liq) { melt_f = 1.0; t_p = t_melt + (h_cur - h_liq) / cp_mat; }
  else { melt_f = clamp((h_cur - h_sol) / dh_fus, 0.0, 1.0); t_p = t_melt; }
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  let is_pinned = ((mt.flags & 1u) != 0u) && (melt_f < 0.55);
  if (is_pinned) {
    /* Audit #7: zero velocity & C, reset F = I, skip advection/SVD */
    p_soa[cap + pi] = vec4<f32>(0.0, 0.0, 0.0, vel_v0.w);
    p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);
    p_soa[3u * cap + pi] = vec4<f32>(1.0, 0.0, 0.0, 1.0);
    p_soa[4u * cap + pi] = vec4<f32>(0.0, 1.0, 0.0, p_soa[4u * cap + pi].w);
    p_soa[5u * cap + pi] = vec4<f32>(0.0, 0.0, 1.0, 0.0);
    p_soa[6u * cap + pi] = vec4<f32>(0.0); p_soa[7u * cap + pi] = vec4<f32>(0.0); p_soa[8u * cap + pi] = vec4<f32>(0.0);
    return;
  }
  var pos_new = pos_m.xyz + v_new * dt;
  let xmin = mp.origin_dt.x + 1.15 * dx; let xmax = mp.origin_dt.x + (f32(nx) - 2.15) * dx;
  let ymin = max(mp.scale_fric.y, mp.origin_dt.y + 1.15 * dy); let ymax = mp.origin_dt.y + (f32(ny) - 2.15) * dy;
  let zmin = mp.origin_dt.z + 1.15 * dz; let zmax = mp.origin_dt.z + (f32(nz) - 2.15) * dz;
  /* Audit #8: zero outward velocity whenever particle hits clamp boundary */
  if (pos_new.x < xmin) { pos_new.x = xmin; v_new.x = max(0.0, v_new.x); }
  else if (pos_new.x > xmax) { pos_new.x = xmax; v_new.x = min(0.0, v_new.x); }
  if (pos_new.y < ymin) { pos_new.y = ymin; v_new.y = max(0.0, v_new.y); }
  else if (pos_new.y > ymax) { pos_new.y = ymax; v_new.y = min(0.0, v_new.y); }
  if (pos_new.z < zmin) { pos_new.z = zmin; v_new.z = max(0.0, v_new.z); }
  else if (pos_new.z > zmax) { pos_new.z = zmax; v_new.z = min(0.0, v_new.z); }
  let F_old = mat3x3<f32>(p_soa[3u * cap + pi].xyz, p_soa[4u * cap + pi].xyz, p_soa[5u * cap + pi].xyz);
  let I_dtC = mat3x3<f32>(eye[0] + dt * c0, eye[1] + dt * c1, eye[2] + dt * c2);
  var F_new = I_dtC * F_old;
  let det_trial = mat3_det(F_new);
  let J_new = select(0.35, clamp(det_trial, 0.35, 3.0), det_trial > 0.05);
  if (melt_f >= 0.65 || !(det_trial > 0.05)) {
    let s_iso = pow(J_new, 1.0 / 3.0);
    F_new = mat3x3<f32>(vec3<f32>(s_iso, 0.0, 0.0), vec3<f32>(0.0, s_iso, 0.0), vec3<f32>(0.0, 0.0, s_iso));
  } else if (g_mat > 0.0) {
    /* Audit #3: CFL-consistent g_num matching stress kernel */
    let m_mat = k_mat + 1.3333333 * g_mat;
    let cfl_r = dx_min / max(1.0e-5, dt);
    let stiff_scale = min(1.0, (0.14 * rho0 * cfl_r * cfl_r) / max(1.0e5, m_mat));
    let g_num = g_mat * stiff_scale;
    let R = svd3x3_polar_rot(F_new);
    let U_sym = transpose(R) * F_new;
    let tr_e = (U_sym[0].x + U_sym[1].y + U_sym[2].z - 3.0) * (1.0 / 3.0);
    let d0 = vec3<f32>(U_sym[0].x - 1.0 - tr_e, U_sym[0].y, U_sym[0].z);
    let d1 = vec3<f32>(U_sym[1].x, U_sym[1].y - 1.0 - tr_e, U_sym[1].z);
    let d2 = vec3<f32>(U_sym[2].x, U_sym[2].y, U_sym[2].z - 1.0 - tr_e);
    let dev_norm = sqrt(max(0.0, dot(d0, d0) + dot(d1, d1) + dot(d2, d2)));
    let eps_y = sig_y0 / max(1.0e5, 2.0 * max(1.0e5, g_num));
    if (dev_norm > eps_y && dev_norm > 1.0e-6) {
      let shrink = eps_y / dev_norm;
      eq_pl = eq_pl + (dev_norm - eps_y);
      let U_ret = mat3x3<f32>(
        vec3<f32>(1.0 + tr_e + d0.x * shrink, d0.y * shrink, d0.z * shrink),
        vec3<f32>(d1.x * shrink, 1.0 + tr_e + d1.y * shrink, d1.z * shrink),
        vec3<f32>(d2.x * shrink, d2.y * shrink, 1.0 + tr_e + d2.z * shrink)
      );
      F_new = R * U_ret;
    }
  }
  p_soa[pi] = vec4<f32>(pos_new, mass);
  p_soa[cap + pi] = vec4<f32>(v_new, vel_v0.w);
  p_soa[2u * cap + pi] = vec4<f32>(melt_f, dmg, eq_pl, t_p);
  p_soa[3u * cap + pi] = vec4<f32>(F_new[0], J_new);
  p_soa[4u * cap + pi] = vec4<f32>(F_new[1], p_soa[4u * cap + pi].w);
  p_soa[5u * cap + pi] = vec4<f32>(F_new[2], 0.0);
  p_soa[6u * cap + pi] = vec4<f32>(c0, 0.0);
  p_soa[7u * cap + pi] = vec4<f32>(c1, 0.0);
  p_soa[8u * cap + pi] = vec4<f32>(c2, 0.0);
}

// === MODULE: reduce_pass1 ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> partials: array<vec4<f32>>;

var<workgroup> red_a: array<vec4<f32>, 256>;
var<workgroup> red_b: array<vec4<f32>, 256>;
var<workgroup> red_c: array<vec4<f32>, 256>;

@compute @workgroup_size(256)
fn mpm_reduce_pass1(@builtin(workgroup_id) wgid: vec3<u32>, @builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let pi = wgid.x * 256u + tid; let cap = mp.counts.x;
  var va = vec4<f32>(0.0); // active, mass, ke, max_t
  var vb = vec4<f32>(0.0); // px, py, pz, melt_mass
  var vc = vec4<f32>(0.0); // molten_cnt, frac_cnt, max_dmg, max_ep
  if (pi < cap) {
    let pm = p_soa[pi];
    if (pm.w > 0.0) {
      let vv = p_soa[cap + pi]; let sth = p_soa[2u * cap + pi];
      let mf = clamp(sth.x, 0.0, 1.0); let dm = clamp(sth.y, 0.0, 1.0);
      va = vec4<f32>(1.0, pm.w, 0.5 * pm.w * dot(vv.xyz, vv.xyz), sth.w);
      vb = vec4<f32>(pm.w * vv.x, pm.w * vv.y, pm.w * vv.z, pm.w * mf);
      vc = vec4<f32>(select(0.0, 1.0, mf >= 0.5), select(0.0, 1.0, dm >= 0.65), dm, sth.z);
    }
  }
  red_a[tid] = va; red_b[tid] = vb; red_c[tid] = vc;
  for (var s = 128u; s > 0u; s = s >> 1u) {
    workgroupBarrier();
    if (tid < s) {
      let oa = red_a[tid + s]; let oc = red_c[tid + s];
      red_a[tid] = vec4<f32>(red_a[tid].x + oa.x, red_a[tid].y + oa.y, red_a[tid].z + oa.z, max(red_a[tid].w, oa.w));
      red_b[tid] = red_b[tid] + red_b[tid + s];
      red_c[tid] = vec4<f32>(red_c[tid].x + oc.x, red_c[tid].y + oc.y, max(red_c[tid].z, oc.z), max(red_c[tid].w, oc.w));
    }
  }
  if (tid == 0u) {
    partials[wgid.x * 3u] = red_a[0u]; partials[wgid.x * 3u + 1u] = red_b[0u]; partials[wgid.x * 3u + 2u] = red_c[0u];
  }
}

// === MODULE: reduce_pass2 ===
@group(0) @binding(0) var<uniform> mp: MpmParams;
@group(0) @binding(1) var<storage, read> partials: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> metrics_out: array<vec4<f32>>;

var<workgroup> r2_a: array<vec4<f32>, 256>;
var<workgroup> r2_b: array<vec4<f32>, 256>;
var<workgroup> r2_c: array<vec4<f32>, 256>;

@compute @workgroup_size(256)
fn mpm_reduce_pass2(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x; let n_wg = (mp.counts.x + 255u) / 256u;
  var va = vec4<f32>(0.0); var vb = vec4<f32>(0.0); var vc = vec4<f32>(0.0);
  for (var i = tid; i < n_wg; i = i + 256u) {
    let pa = partials[i * 3u]; let pb = partials[i * 3u + 1u]; let pc = partials[i * 3u + 2u];
    va = vec4<f32>(va.x + pa.x, va.y + pa.y, va.z + pa.z, max(va.w, pa.w));
    vb = vb + pb;
    vc = vec4<f32>(vc.x + pc.x, vc.y + pc.y, max(vc.z, pc.z), max(vc.w, pc.w));
  }
  r2_a[tid] = va; r2_b[tid] = vb; r2_c[tid] = vc;
  for (var s = 128u; s > 0u; s = s >> 1u) {
    workgroupBarrier();
    if (tid < s) {
      let oa = r2_a[tid + s]; let oc = r2_c[tid + s];
      r2_a[tid] = vec4<f32>(r2_a[tid].x + oa.x, r2_a[tid].y + oa.y, r2_a[tid].z + oa.z, max(r2_a[tid].w, oa.w));
      r2_b[tid] = r2_b[tid] + r2_b[tid + s];
      r2_c[tid] = vec4<f32>(r2_c[tid].x + oc.x, r2_c[tid].y + oc.y, max(r2_c[tid].z, oc.z), max(r2_c[tid].w, oc.w));
    }
  }
  if (tid == 0u) { metrics_out[0u] = r2_a[0u]; metrics_out[1u] = r2_b[0u]; metrics_out[2u] = r2_c[0u]; }
}

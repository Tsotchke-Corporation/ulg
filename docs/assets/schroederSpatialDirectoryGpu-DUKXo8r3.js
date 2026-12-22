import{Fg as e}from"./src-CRkCE8TS.js";import{Mt as t,lt as n}from"./schroederSpatialMechanicsFieldView-CoHsl554.js";import{i as r}from"./lawAdapterContract-Bnxs6_3s.js";import{_ as i,g as a,m as o}from"./webgpuComputeLayout-40Q0HyHX.js";var s=`peercompute.ulg.schroeder-spatial-directory-gpu.v1`,c=1397969969,l=Object.freeze({POINTS:`points`,AABB_BODIES:`aabb-bodies`,AABB_SUBS:`aabb-subs`}),u=Object.freeze({ALWAYS:0,POS_W_GT_ZERO:1,HYBRID_BODY_INTACT:2,WORKSHOP_BODY_INTACT:3,WORKSHOP_SUB_INTACT:4}),d=512*512,f=Object.freeze({COPY_SRC:4,COPY_DST:8,UNIFORM:64,STORAGE:128});function p({bufferName:e=`ss_dir`}={}){return`
const SS_DIR_MAGIC_U32: u32 = ${n}u;
const SS_TILE_AUX_MAGIC_U32: u32 = ${c}u;
const SS_DIR_INVALID_CELL: u32 = 0xffffffffu;

fn ss_signed_order_u32(v: i32) -> u32 {
  return bitcast<u32>(v) ^ 0x80000000u;
}

fn ss_dir_is_valid() -> bool {
  if (arrayLength(&${e}) < 48u) { return false; }
  let status = ${e}[2u];
  return ${e}[0u] == SS_DIR_MAGIC_U32
    && (${e}[1u] == 1u || ${e}[1u] == 2u)
    && (status & 3u) == 3u
    && (status & 28u) == 0u;
}

fn ss_dir_cell_count() -> u32 {
  return ${e}[18u];
}

fn ss_dir_keys_offset() -> u32 {
  return ${e}[29u];
}

fn ss_dir_offsets_offset() -> u32 {
  return ${e}[30u];
}

fn ss_dir_members_offset() -> u32 {
  return ${e}[31u];
}

fn ss_dir_aux_offset() -> u32 {
  return ${e}[32u] + ${e}[17u];
}

fn ss_dir_has_tile_lut() -> bool {
  let aux = ss_dir_aux_offset();
  return (aux + 16u) <= arrayLength(&${e})
    && ${e}[aux] == SS_TILE_AUX_MAGIC_U32;
}

fn ss_dir_chart_origin() -> vec3<f32> {
  let aux = ss_dir_aux_offset();
  return vec3<f32>(
    bitcast<f32>(${e}[aux + 10u]),
    bitcast<f32>(${e}[aux + 11u]),
    bitcast<f32>(${e}[aux + 12u])
  );
}

fn ss_dir_inv_dx() -> f32 {
  let aux = ss_dir_aux_offset();
  return bitcast<f32>(${e}[aux + 14u]);
}

fn ss_dir_dx() -> f32 {
  let aux = ss_dir_aux_offset();
  return bitcast<f32>(${e}[aux + 13u]);
}

fn ss_dir_tile_min() -> vec3<i32> {
  let aux = ss_dir_aux_offset();
  return vec3<i32>(
    bitcast<i32>(${e}[aux + 5u]),
    bitcast<i32>(${e}[aux + 6u]),
    bitcast<i32>(${e}[aux + 7u])
  );
}

fn ss_dir_tile_dims() -> vec3<i32> {
  let aux = ss_dir_aux_offset();
  return vec3<i32>(
    i32(${e}[aux + 2u]),
    i32(${e}[aux + 3u]),
    i32(${e}[aux + 4u])
  );
}

fn ss_dir_pos_to_cell_clamped(p: vec3<f32>) -> vec3<i32> {
  let orig = ss_dir_chart_origin();
  let inv_dx = ss_dir_inv_dx();
  let tmin = ss_dir_tile_min();
  let tmax = tmin + ss_dir_tile_dims() - vec3<i32>(1);
  let rel = floor((p - orig) * inv_dx);
  return clamp(vec3<i32>(rel), tmin, tmax);
}

fn ss_dir_pos_to_cell_exact(p: vec3<f32>) -> vec3<i32> {
  let orig = ss_dir_chart_origin();
  let inv_dx = ss_dir_inv_dx();
  return vec3<i32>(floor((p - orig) * inv_dx));
}

// Exact Studio-compatible binary search over sorted u32x5 Schroeder keys!
fn ss_dir_find_cell_exact(chart_id: u32, level: i32, c: vec3<i32>) -> u32 {
  let cell_count = ss_dir_cell_count();
  if (cell_count == 0u) { return SS_DIR_INVALID_CELL; }
  let keys_off = ss_dir_keys_offset();
  let want = array<u32, 5>(
    chart_id,
    ss_signed_order_u32(level),
    ss_signed_order_u32(c.x),
    ss_signed_order_u32(c.y),
    ss_signed_order_u32(c.z)
  );
  var lo = 0u;
  var hi = cell_count;
  while (lo < hi) {
    let mid = lo + ((hi - lo) >> 1u);
    let base = keys_off + mid * 5u;
    var cmp = 0i;
    for (var w = 0u; w < 5u; w = w + 1u) {
      let kv = ${e}[base + w];
      if (kv < want[w]) { cmp = -1i; break; }
      if (kv > want[w]) { cmp = 1i; break; }
    }
    if (cmp == 0i) { return mid; }
    if (cmp < 0i) { lo = mid + 1u; } else { hi = mid; }
  }
  return SS_DIR_INVALID_CELL;
}

// O(1) active-tile lookup returning exact compact SSE1 cell index (0..cellCount-1) or SS_DIR_INVALID_CELL.
// Falls back cleanly to exact binary search if tile LUT is absent!
fn ss_dir_lookup_cell(c: vec3<i32>) -> u32 {
  let aux = ss_dir_aux_offset();
  if ((aux + 16u) <= arrayLength(&${e}) && ${e}[aux] == SS_TILE_AUX_MAGIC_U32) {
    let tmin = vec3<i32>(
      bitcast<i32>(${e}[aux + 5u]),
      bitcast<i32>(${e}[aux + 6u]),
      bitcast<i32>(${e}[aux + 7u])
    );
    let tdims = vec3<i32>(
      i32(${e}[aux + 2u]),
      i32(${e}[aux + 3u]),
      i32(${e}[aux + 4u])
    );
    let rel = c - tmin;
    if (rel.x < 0 || rel.y < 0 || rel.z < 0 || rel.x >= tdims.x || rel.y >= tdims.y || rel.z >= tdims.z) {
      return SS_DIR_INVALID_CELL;
    }
    // Lexicographic (cx, cy, cz) order: (ux * ny + uy) * nz + uz!
    let lut_idx = (u32(rel.x) * u32(tdims.y) + u32(rel.y)) * u32(tdims.z) + u32(rel.z);
    let lut_off = ${e}[aux + 1u];
    return ${e}[lut_off + lut_idx];
  }
  return ss_dir_find_cell_exact(${e}[aux + 8u], bitcast<i32>(${e}[aux + 9u]), c);
}

// Return [start_idx, end_idx) inside cellMembers for a valid compact SSE1 cell index.
fn ss_dir_cell_member_range(compact_cell: u32) -> vec2<u32> {
  let off_base = ss_dir_offsets_offset();
  return vec2<u32>(
    ${e}[off_base + compact_cell],
    ${e}[off_base + compact_cell + 1u]
  );
}

fn ss_dir_member_at(member_pos: u32) -> u32 {
  return ${e}[ss_dir_members_offset() + member_pos];
}

// Hoisted register-resident SSE1 + SST1 view: load ONCE before a 3x3x3 cell
// neighbor loop to eliminate ~300 redundant global header reads per particle!
struct SsDirFastView {
  has_lut: u32,
  lut_off: u32,
  off_base: u32,
  mem_base: u32,
  tmin: vec3<i32>,
  tdims: vec3<i32>,
  chart_id: u32,
  level: i32,
};

fn ss_dir_load_fast_view() -> SsDirFastView {
  let aux = ss_dir_aux_offset();
  let off_base = ss_dir_offsets_offset();
  let mem_base = ss_dir_members_offset();
  let has_lut = select(0u, 1u, (aux + 16u) <= arrayLength(&${e}) && ${e}[aux] == SS_TILE_AUX_MAGIC_U32);
  if (has_lut != 0u) {
    return SsDirFastView(
      1u,
      ${e}[aux + 1u],
      off_base,
      mem_base,
      vec3<i32>(
        bitcast<i32>(${e}[aux + 5u]),
        bitcast<i32>(${e}[aux + 6u]),
        bitcast<i32>(${e}[aux + 7u])
      ),
      vec3<i32>(
        i32(${e}[aux + 2u]),
        i32(${e}[aux + 3u]),
        i32(${e}[aux + 4u])
      ),
      ${e}[aux + 8u],
      bitcast<i32>(${e}[aux + 9u])
    );
  }
  return SsDirFastView(
    0u,
    0u,
    off_base,
    mem_base,
    vec3<i32>(0),
    vec3<i32>(0),
    ${e}[aux + 8u],
    bitcast<i32>(${e}[aux + 9u])
  );
}

fn ss_dir_lookup_cell_fast(v: SsDirFastView, c: vec3<i32>) -> u32 {
  if (v.has_lut != 0u) {
    let rel = c - v.tmin;
    if (rel.x < 0 || rel.y < 0 || rel.z < 0 || rel.x >= v.tdims.x || rel.y >= v.tdims.y || rel.z >= v.tdims.z) {
      return SS_DIR_INVALID_CELL;
    }
    let lut_idx = (u32(rel.x) * u32(v.tdims.y) + u32(rel.y)) * u32(v.tdims.z) + u32(rel.z);
    return ${e}[v.lut_off + lut_idx];
  }
  return ss_dir_find_cell_exact(v.chart_id, v.level, c);
}

fn ss_dir_cell_member_range_fast(v: SsDirFastView, compact_cell: u32) -> vec2<u32> {
  return vec2<u32>(
    ${e}[v.off_base + compact_cell],
    ${e}[v.off_base + compact_cell + 1u]
  );
}

fn ss_dir_member_at_fast(v: SsDirFastView, member_pos: u32) -> u32 {
  return ${e}[v.mem_base + member_pos];
}
`}var m=`
struct SsDirBuildParams {
  entity_count: u32,
  entity_capacity: u32,
  max_unique_cells: u32,
  max_members: u32,

  tile_nx: u32,
  tile_ny: u32,
  tile_nz: u32,
  tile_cell_count: u32,

  tile_min_x: i32,
  tile_min_y: i32,
  tile_min_z: i32,
  level: i32,

  chart_id: u32,
  generation_id: u32,
  ingestion_mode: u32,   // 0=points, 1=aabb-bodies, 2=aabb-subs
  active_filter: u32,    // SS_ACTIVE_FILTER

  entity_stride_f32: u32,
  pos_offset_f32: u32,
  keys_offset_words: u32,
  offsets_offset_words: u32,

  members_offset_words: u32,
  entity_to_cell_offset_words: u32,
  aux_offset_words: u32,
  tile_lut_offset_words: u32,

  total_dir_words: u32,
  scan_blocks: u32,
  pad0: u32,
  pad1: u32,

  chart_origin_dx: vec4<f32>, // xyz = chart origin (m), w = dx (m)
  inv_dx_aabb: vec4<f32>,     // x = 1/dx, y = aabb_pad_m (ghat + margin), z = radius_scale, w = body_stride_f32
};

const SS_DIR_MAGIC: u32 = ${n}u;
const SS_TILE_AUX_MAGIC: u32 = ${c}u;
const SS_DIR_INVALID: u32 = 0xffffffffu;

fn ss_signed_order(v: i32) -> u32 {
  return bitcast<u32>(v) ^ 0x80000000u;
}

fn ss_tile_idx_from_rel(rel: vec3<i32>, p: SsDirBuildParams) -> u32 {
  // Exact lexicographic (cx, cy, cz) order -> sorted SSE1 u32x5 keys with ZERO radix sort!
  return (u32(rel.x) * p.tile_ny + u32(rel.y)) * p.tile_nz + u32(rel.z);
}

fn ss_pos_to_rel(pos: vec3<f32>, p: SsDirBuildParams) -> vec3<i32> {
  let c = vec3<i32>(floor((pos - p.chart_origin_dx.xyz) * p.inv_dx_aabb.x));
  let tmin = vec3<i32>(p.tile_min_x, p.tile_min_y, p.tile_min_z);
  let max_rel = vec3<i32>(i32(p.tile_nx) - 1, i32(p.tile_ny) - 1, i32(p.tile_nz) - 1);
  return clamp(c - tmin, vec3<i32>(0), max_rel);
}

fn ss_quat_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

// Compute entity center + bounding radius + active flag directly from canonical entity buffers.
// Binds raw array<u32> (never array<f32>) so integer fields like MeshSubDesc.bodyIdx
// are loaded bit-exactly with ZERO subnormal float flush-to-zero (FTZ/DAZ) corruption on Vulkan/Metal!
// Returns vec4(cx, cy, cz, radius_or_neg_inactive): w < 0 means inactive/skip!
fn ss_extract_entity_sphere(
  idx: u32,
  p: SsDirBuildParams,
  entities: ptr<storage, array<u32>, read>,
  aux_bodies: ptr<storage, array<u32>, read>
) -> vec4<f32> {
  if (p.ingestion_mode == 0u) {
    let base = idx * p.entity_stride_f32 + p.pos_offset_f32;
    let px = bitcast<f32>((*entities)[base + 0u]);
    let py = bitcast<f32>((*entities)[base + 1u]);
    let pz = bitcast<f32>((*entities)[base + 2u]);
    let pw = bitcast<f32>((*entities)[base + 3u]);
    if (!(px == px && py == py && pz == pz)) {
      return vec4<f32>(0.0, 0.0, 0.0, -1.0);
    }
    if (p.active_filter == 1u && !(pw > 0.0)) {
      return vec4<f32>(0.0, 0.0, 0.0, -1.0);
    }
    return vec4<f32>(px, py, pz, 0.0);
  }
  if (p.ingestion_mode == 1u) {
    // HybridBody or WorkshopBody (32 words):
    // [0..3] = pos_m (xyz=COM, w=mass), [19] = bound_r, [21] = shape_id (Hybrid), [25] = intact_frac, [26] = render_scale (Hybrid)
    let base = idx * p.entity_stride_f32;
    let intact = bitcast<f32>((*entities)[base + 25u]);
    if (p.active_filter == 2u && intact <= 0.05) {
      return vec4<f32>(0.0, 0.0, 0.0, -1.0);
    }
    if (p.active_filter == 3u && intact < 0.05) {
      return vec4<f32>(0.0, 0.0, 0.0, -1.0);
    }
    let px = bitcast<f32>((*entities)[base + 0u]);
    let py = bitcast<f32>((*entities)[base + 1u]);
    let pz = bitcast<f32>((*entities)[base + 2u]);
    if (!(px == px && py == py && pz == pz)) {
      return vec4<f32>(0.0, 0.0, 0.0, -1.0);
    }
    var r = max(0.05, bitcast<f32>((*entities)[base + 19u]));
    if (p.active_filter == 2u) {
      // Exact HybridBody visual bound radius matching ppfContactSolverGpu bit-for-bit!
      let sid = u32(round(bitcast<f32>((*entities)[base + 21u])));
      let erode = pow(max(0.0, clamp(intact, 0.25, 1.0)), 0.3333);
      let s = max(0.02, bitcast<f32>((*entities)[base + 26u]) * erode);
      if (sid == 0u) { r = s * 1.7321; }
      else if (sid == 1u) { r = s * 1.4143; }
      else if (sid == 2u) { r = s; }
      else if (sid == 3u) { r = s * 2.13; }
      else if (sid >= 4u && sid <= 9u) { r = s * 2.06; }
      else { r = max(bitcast<f32>((*entities)[base + 19u]), s); }
    }
    return vec4<f32>(px, py, pz, r * p.inv_dx_aabb.z + p.inv_dx_aabb.y);
  }
  // ingestion_mode == 2u: Workshop MeshSubDesc (16 words = 64 B) + WorkshopBody (32 words = 128 B)
  // MeshSubDesc layout:
  //   [0..3] counts (x=vOff, y=vCnt, z=tOff, w=tCnt) [u32]
  //   [4..7] edge_meta (x=eOff, y=eCnt, z=bodyIdx, w=matIdx) [u32]
  //   [8..11] sphere_b (xyz = local center in body frame, w = bounding radius) [f32]
  let sbase = idx * 16u;
  let bi = (*entities)[sbase + 6u];
  let b_stride = max(32u, u32(round(p.inv_dx_aabb.w)));
  let bbase = bi * b_stride;
  let intact = bitcast<f32>((*aux_bodies)[bbase + 25u]);
  if (p.active_filter == 4u && intact < 0.05) {
    return vec4<f32>(0.0, 0.0, 0.0, -1.0);
  }
  let bpos = vec3<f32>(
    bitcast<f32>((*aux_bodies)[bbase + 0u]),
    bitcast<f32>((*aux_bodies)[bbase + 1u]),
    bitcast<f32>((*aux_bodies)[bbase + 2u])
  );
  let bquat = vec4<f32>(
    bitcast<f32>((*aux_bodies)[bbase + 4u]),
    bitcast<f32>((*aux_bodies)[bbase + 5u]),
    bitcast<f32>((*aux_bodies)[bbase + 6u]),
    bitcast<f32>((*aux_bodies)[bbase + 7u])
  );
  let lc = vec3<f32>(
    bitcast<f32>((*entities)[sbase + 8u]),
    bitcast<f32>((*entities)[sbase + 9u]),
    bitcast<f32>((*entities)[sbase + 10u])
  );
  let lr = max(0.01, bitcast<f32>((*entities)[sbase + 11u]));
  let wc = bpos + ss_quat_rot(bquat, lc);
  if (!(wc.x == wc.x && wc.y == wc.y && wc.z == wc.z)) {
    return vec4<f32>(0.0, 0.0, 0.0, -1.0);
  }
  return vec4<f32>(wc, lr * p.inv_dx_aabb.z + p.inv_dx_aabb.y);
}
`,h=`
${m}

@group(0) @binding(0) var<uniform> p: SsDirBuildParams;
@group(0) @binding(1) var<storage, read> entities: array<u32>;
@group(0) @binding(2) var<storage, read> aux_bodies: array<u32>;
@group(0) @binding(3) var<storage, read_write> tile_counts: array<atomic<u32>>;
@group(0) @binding(4) var<storage, read_write> tile_nonempty: array<atomic<u32>>;

@compute @workgroup_size(64)
fn ss_dir_clear_tiles(@builtin(global_invocation_id) gid: vec3<u32>) {
  let t = gid.x;
  if (t < p.tile_cell_count + 1u) {
    atomicStore(&tile_counts[t], 0u);
    atomicStore(&tile_nonempty[t], 0u);
  }
}

@compute @workgroup_size(64)
fn ss_dir_count_entities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= p.entity_count) { return; }
  let sp = ss_extract_entity_sphere(i, p, &entities, &aux_bodies);
  if (sp.w < 0.0) { return; }

  if (p.ingestion_mode == 0u) {
    let rel = ss_pos_to_rel(sp.xyz, p);
    let t = ss_tile_idx_from_rel(rel, p);
    atomicAdd(&tile_counts[t], 1u);
    atomicStore(&tile_nonempty[t], 1u);
    return;
  }

  let r = sp.w;
  let rmin = ss_pos_to_rel(sp.xyz - vec3<f32>(r), p);
  let rmax = min(ss_pos_to_rel(sp.xyz + vec3<f32>(r), p), rmin + vec3<i32>(1));
  for (var rx = rmin.x; rx <= rmax.x; rx = rx + 1) {
    for (var ry = rmin.y; ry <= rmax.y; ry = ry + 1) {
      for (var rz = rmin.z; rz <= rmax.z; rz = rz + 1) {
        let t = ss_tile_idx_from_rel(vec3<i32>(rx, ry, rz), p);
        atomicAdd(&tile_counts[t], 1u);
        atomicStore(&tile_nonempty[t], 1u);
      }
    }
  }
}
`,g=`
${m}

@group(0) @binding(0) var<uniform> p: SsDirBuildParams;
@group(0) @binding(1) var<storage, read> in_counts: array<u32>;
@group(0) @binding(2) var<storage, read> in_nonempty: array<u32>;
@group(0) @binding(3) var<storage, read_write> out_offsets: array<u32>;
@group(0) @binding(4) var<storage, read_write> out_ranks: array<u32>;
@group(0) @binding(5) var<storage, read_write> block_sums: array<vec2<u32>>;
@group(0) @binding(6) var<storage, read_write> tile_cursors: array<atomic<u32>>;

var<workgroup> sh_a: array<u32, 512>;
var<workgroup> sh_b: array<u32, 512>;

@compute @workgroup_size(256)
fn ss_dir_scan_local(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let tid = lid.x;
  let base = wid.x * 512u;
  let total = p.tile_cell_count + 1u;
  let i0 = base + tid;
  let i1 = base + tid + 256u;

  sh_a[tid] = select(0u, in_counts[i0], i0 < total);
  sh_a[tid + 256u] = select(0u, in_counts[i1], i1 < total);
  sh_b[tid] = select(0u, in_nonempty[i0], i0 < total);
  sh_b[tid + 256u] = select(0u, in_nonempty[i1], i1 < total);

  var offset = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      sh_a[bi] = sh_a[bi] + sh_a[ai];
      sh_b[bi] = sh_b[bi] + sh_b[ai];
    }
    offset = offset << 1u;
  }
  if (tid == 0u) {
    block_sums[wid.x] = vec2<u32>(sh_a[511], sh_b[511]);
    sh_a[511] = 0u;
    sh_b[511] = 0u;
  }
  for (var d = 1u; d < 512u; d = d << 1u) {
    offset = offset >> 1u;
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      let ta = sh_a[ai]; sh_a[ai] = sh_a[bi]; sh_a[bi] = sh_a[bi] + ta;
      let tb = sh_b[ai]; sh_b[ai] = sh_b[bi]; sh_b[bi] = sh_b[bi] + tb;
    }
  }
  workgroupBarrier();

  if (i0 < total) {
    out_offsets[i0] = sh_a[tid];
    out_ranks[i0] = sh_b[tid];
  }
  if (i1 < total) {
    out_offsets[i1] = sh_a[tid + 256u];
    out_ranks[i1] = sh_b[tid + 256u];
  }
}

@compute @workgroup_size(256)
fn ss_dir_scan_blocks(@builtin(local_invocation_id) lid: vec3<u32>) {
  let tid = lid.x;
  let nb = p.scan_blocks;
  let b0 = select(vec2<u32>(0u), block_sums[tid], tid < nb);
  let b1 = select(vec2<u32>(0u), block_sums[tid + 256u], tid + 256u < nb);
  sh_a[tid] = b0.x;
  sh_a[tid + 256u] = b1.x;
  sh_b[tid] = b0.y;
  sh_b[tid + 256u] = b1.y;

  var offset = 1u;
  for (var d = 256u; d > 0u; d = d >> 1u) {
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      sh_a[bi] = sh_a[bi] + sh_a[ai];
      sh_b[bi] = sh_b[bi] + sh_b[ai];
    }
    offset = offset << 1u;
  }
  if (tid == 0u) {
    sh_a[511] = 0u;
    sh_b[511] = 0u;
  }
  for (var d = 1u; d < 512u; d = d << 1u) {
    offset = offset >> 1u;
    workgroupBarrier();
    if (tid < d) {
      let ai = offset * (2u * tid + 1u) - 1u;
      let bi = offset * (2u * tid + 2u) - 1u;
      let ta = sh_a[ai]; sh_a[ai] = sh_a[bi]; sh_a[bi] = sh_a[bi] + ta;
      let tb = sh_b[ai]; sh_b[ai] = sh_b[bi]; sh_b[bi] = sh_b[bi] + tb;
    }
  }
  workgroupBarrier();

  if (tid < nb) { block_sums[tid] = vec2<u32>(sh_a[tid], sh_b[tid]); }
  if (tid + 256u < nb) { block_sums[tid + 256u] = vec2<u32>(sh_a[tid + 256u], sh_b[tid + 256u]); }
}

@compute @workgroup_size(256)
fn ss_dir_scan_add(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let tid = lid.x;
  let base = wid.x * 512u;
  let total = p.tile_cell_count + 1u;
  let add = block_sums[wid.x];
  let i0 = base + tid;
  let i1 = base + tid + 256u;
  if (i0 < total) {
    let v0 = out_offsets[i0] + add.x;
    out_offsets[i0] = v0;
    out_ranks[i0] = out_ranks[i0] + add.y;
    atomicStore(&tile_cursors[i0], v0);
  }
  if (i1 < total) {
    let v1 = out_offsets[i1] + add.x;
    out_offsets[i1] = v1;
    out_ranks[i1] = out_ranks[i1] + add.y;
    atomicStore(&tile_cursors[i1], v1);
  }
}
`,_=`
${m}

@group(0) @binding(0) var<uniform> p: SsDirBuildParams;
@group(0) @binding(1) var<storage, read> tile_counts: array<u32>;
@group(0) @binding(2) var<storage, read_write> out_offsets: array<u32>;
@group(0) @binding(3) var<storage, read_write> out_ranks: array<u32>;
@group(0) @binding(4) var<storage, read> block_sums: array<vec2<u32>>;
@group(0) @binding(5) var<storage, read_write> tile_cursors: array<atomic<u32>>;
@group(0) @binding(6) var<storage, read_write> ss_dir: array<u32>;

fn ss_dir_finalize_tile(t: u32, add: vec2<u32>) {
  let total_tiles = p.tile_cell_count;
  if (t > total_tiles) { return; }

  let off = out_offsets[t] + add.x;
  let rnk = out_ranks[t] + add.y;
  out_offsets[t] = off;
  out_ranks[t] = rnk;
  atomicStore(&tile_cursors[t], off);

  // The sentinel thread (t == total_tiles) holds the exact global totals
  // without an extra GPU barrier and writes the 48-word SSE1 + 16-word SST1 headers.
  if (t == total_tiles) {
    let unique_cells = rnk;
    let total_members = off;
    let overflow_cells = unique_cells > p.max_unique_cells;
    let overflow_members = total_members > p.max_members;
    let has_overflow = overflow_cells || overflow_members;
    let safe_cells = min(unique_cells, p.max_unique_cells);
    let safe_members = min(total_members, p.max_members);
    let status = select(
      3u,
      20u,
      has_overflow
    );
    let logical_words = p.entity_to_cell_offset_words + p.entity_capacity;
    ss_dir[0u] = SS_DIR_MAGIC;
    ss_dir[1u] = 1u;
    ss_dir[2u] = status;
    ss_dir[3u] = p.generation_id;
    ss_dir[4u] = 0u;
    ss_dir[5u] = 0u;
    ss_dir[6u] = 0u;
    ss_dir[7u] = 0u;
    ss_dir[8u] = p.generation_id;
    ss_dir[9u] = p.generation_id;
    ss_dir[10u] = 0u;
    ss_dir[11u] = p.generation_id;
    ss_dir[12u] = 1u;
    ss_dir[13u] = 1u;
    ss_dir[14u] = 1u;
    ss_dir[15u] = 1u;
    ss_dir[16u] = p.entity_count;
    ss_dir[17u] = p.entity_capacity;
    ss_dir[18u] = safe_cells;
    ss_dir[19u] = p.max_unique_cells;
    ss_dir[20u] = logical_words;
    ss_dir[21u] = select(logical_words, 0u, has_overflow);
    ss_dir[22u] = p.total_dir_words;
    ss_dir[23u] = 0u;
    ss_dir[24u] = select(0u, 1u, has_overflow);
    ss_dir[25u] = 5u;
    ss_dir[26u] = 5u;
    ss_dir[27u] = 1u;
    ss_dir[28u] = 48u;
    ss_dir[29u] = p.keys_offset_words;
    ss_dir[30u] = p.offsets_offset_words;
    ss_dir[31u] = p.members_offset_words;
    ss_dir[32u] = p.entity_to_cell_offset_words;
    ss_dir[33u] = p.generation_id;
    ss_dir[34u] = p.generation_id;
    ss_dir[35u] = p.generation_id;
    ss_dir[36u] = p.generation_id;
    ss_dir[37u] = p.entity_count;
    ss_dir[38u] = safe_cells;
    ss_dir[39u] = select(1u, 0u, has_overflow);
    ss_dir[40u] = select(0u, 1u, has_overflow);
    ss_dir[41u] = select(3u, 4u, has_overflow);
    ss_dir[42u] = (safe_cells + 63u) / 64u;
    ss_dir[43u] = 1u;
    ss_dir[44u] = 1u;
    ss_dir[45u] = 0u;
    ss_dir[46u] = 1u;
    ss_dir[47u] = p.total_dir_words;

    ss_dir[p.offsets_offset_words + safe_cells] = safe_members;

    let aux = p.aux_offset_words;
    ss_dir[aux + 0u] = SS_TILE_AUX_MAGIC;
    ss_dir[aux + 1u] = p.tile_lut_offset_words;
    ss_dir[aux + 2u] = p.tile_nx;
    ss_dir[aux + 3u] = p.tile_ny;
    ss_dir[aux + 4u] = p.tile_nz;
    ss_dir[aux + 5u] = bitcast<u32>(p.tile_min_x);
    ss_dir[aux + 6u] = bitcast<u32>(p.tile_min_y);
    ss_dir[aux + 7u] = bitcast<u32>(p.tile_min_z);
    ss_dir[aux + 8u] = p.chart_id;
    ss_dir[aux + 9u] = bitcast<u32>(p.level);
    ss_dir[aux + 10u] = bitcast<u32>(p.chart_origin_dx.x);
    ss_dir[aux + 11u] = bitcast<u32>(p.chart_origin_dx.y);
    ss_dir[aux + 12u] = bitcast<u32>(p.chart_origin_dx.z);
    ss_dir[aux + 13u] = bitcast<u32>(p.chart_origin_dx.w);
    ss_dir[aux + 14u] = bitcast<u32>(p.inv_dx_aabb.x);
    ss_dir[aux + 15u] = safe_members;
    return;
  }

  let cnt = tile_counts[t];
  if (cnt == 0u || rnk >= p.max_unique_cells) {
    ss_dir[p.tile_lut_offset_words + t] = SS_DIR_INVALID;
    return;
  }

  ss_dir[p.tile_lut_offset_words + t] = rnk;
  ss_dir[p.offsets_offset_words + rnk] = min(off, p.max_members);

  let uz = t % p.tile_nz;
  let rem = t / p.tile_nz;
  let uy = rem % p.tile_ny;
  let ux = rem / p.tile_ny;
  let cx = p.tile_min_x + i32(ux);
  let cy = p.tile_min_y + i32(uy);
  let cz = p.tile_min_z + i32(uz);

  let kbase = p.keys_offset_words + rnk * 5u;
  ss_dir[kbase + 0u] = p.chart_id;
  ss_dir[kbase + 1u] = ss_signed_order(p.level);
  ss_dir[kbase + 2u] = ss_signed_order(cx);
  ss_dir[kbase + 3u] = ss_signed_order(cy);
  ss_dir[kbase + 4u] = ss_signed_order(cz);
}

@compute @workgroup_size(256)
fn ss_dir_scan_add_and_emit(
  @builtin(local_invocation_id) lid: vec3<u32>,
  @builtin(workgroup_id) wid: vec3<u32>
) {
  let base = wid.x * 512u;
  let add = select(vec2<u32>(0u), block_sums[wid.x], p.scan_blocks > 1u);
  ss_dir_finalize_tile(base + lid.x, add);
  ss_dir_finalize_tile(base + lid.x + 256u, add);
}
`,v=`
${m}

@group(0) @binding(0) var<uniform> p: SsDirBuildParams;
@group(0) @binding(1) var<storage, read> entities: array<u32>;
@group(0) @binding(2) var<storage, read> aux_bodies: array<u32>;
@group(0) @binding(3) var<storage, read> tile_ranks: array<u32>;
@group(0) @binding(4) var<storage, read_write> tile_cursors: array<atomic<u32>>;
@group(0) @binding(5) var<storage, read_write> ss_dir: array<u32>;

@compute @workgroup_size(64)
fn ss_dir_bin_entities(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= p.entity_count) { return; }

  let sp = ss_extract_entity_sphere(i, p, &entities, &aux_bodies);
  if (sp.w < 0.0) {
    ss_dir[p.entity_to_cell_offset_words + i] = SS_DIR_INVALID;
    return;
  }

  if (p.ingestion_mode == 0u) {
    let rel = ss_pos_to_rel(sp.xyz, p);
    let t = ss_tile_idx_from_rel(rel, p);
    let slot = atomicAdd(&tile_cursors[t], 1u);
    if (slot < p.max_members) {
      ss_dir[p.members_offset_words + slot] = i;
    }
    let compact_cell = tile_ranks[t];
    ss_dir[p.entity_to_cell_offset_words + i] = select(SS_DIR_INVALID, compact_cell, compact_cell < p.max_unique_cells);
    return;
  }

  let r = sp.w;
  let rmin = ss_pos_to_rel(sp.xyz - vec3<f32>(r), p);
  let rmax = min(ss_pos_to_rel(sp.xyz + vec3<f32>(r), p), rmin + vec3<i32>(1));
  let center_rel = ss_pos_to_rel(sp.xyz, p);
  let center_t = ss_tile_idx_from_rel(center_rel, p);
  let center_compact = tile_ranks[center_t];
  ss_dir[p.entity_to_cell_offset_words + i] = select(SS_DIR_INVALID, center_compact, center_compact < p.max_unique_cells);

  for (var rx = rmin.x; rx <= rmax.x; rx = rx + 1) {
    for (var ry = rmin.y; ry <= rmax.y; ry = ry + 1) {
      for (var rz = rmin.z; rz <= rmax.z; rz = rz + 1) {
        let t = ss_tile_idx_from_rel(vec3<i32>(rx, ry, rz), p);
        let slot = atomicAdd(&tile_cursors[t], 1u);
        if (slot < p.max_members) {
          ss_dir[p.members_offset_words + slot] = i;
        }
      }
    }
  }
}
`,y=new WeakMap;function ee(e){let t=y.get(e);if(t)return t;let n=i(e,{label:`ulg-ss-dir-clear`,code:h,entryPoint:`ss_dir_clear_tiles`,bindings:[o(0,`uniform`),o(1,`read-only-storage`),o(2,`read-only-storage`),o(3,`storage`),o(4,`storage`)]}),r=i(e,{label:`ulg-ss-dir-count`,code:h,entryPoint:`ss_dir_count_entities`,bindings:[o(0,`uniform`),o(1,`read-only-storage`),o(2,`read-only-storage`),o(3,`storage`),o(4,`storage`)]}),a=[o(0,`uniform`),o(1,`read-only-storage`),o(2,`read-only-storage`),o(3,`storage`),o(4,`storage`),o(5,`storage`),o(6,`storage`)],s=i(e,{label:`ulg-ss-dir-scan-local`,code:g,entryPoint:`ss_dir_scan_local`,bindings:a}),c=i(e,{label:`ulg-ss-dir-scan-blocks`,code:g,entryPoint:`ss_dir_scan_blocks`,bindings:a}),l=i(e,{cacheKey:`ulg-ss-dir-scan-add-and-emit.v1`,label:`ulg-ss-dir-scan-add-and-emit`,code:_,entryPoint:`ss_dir_scan_add_and_emit`,bindings:[o(0,`uniform`),o(1,`read-only-storage`),o(2,`storage`),o(3,`storage`),o(4,`read-only-storage`),o(5,`storage`),o(6,`storage`)]}),u=i(e,{label:`ulg-ss-dir-bin`,code:v,entryPoint:`ss_dir_bin_entities`,bindings:[o(0,`uniform`),o(1,`read-only-storage`),o(2,`read-only-storage`),o(3,`read-only-storage`),o(4,`storage`),o(5,`storage`)]}),d=Object.freeze({clearPipe:n,countPipe:r,scanLocalPipe:s,scanBlocksPipe:c,scanAddAndEmitPipe:l,binPipe:u});return y.set(e,d),d}function te({entityCapacity:e,maxMembers:t,tileDims:n,maxUniqueCells:r=null}={}){let i=Math.max(1,Math.trunc(Number(e)||1)),a=Math.max(i,Math.trunc(Number(t)||i)),o=Math.max(1,Math.trunc(Number(n?.[0])||1)),s=Math.max(1,Math.trunc(Number(n?.[1])||1)),c=Math.max(1,Math.trunc(Number(n?.[2])||1)),l=o*s*c;if(l>d)throw RangeError(`SchroederSpatialDirectory tile cell count (${o}x${s}x${c} = ${l}) exceeds 2-level Blelloch limit (${d})`);let u=Math.max(1,Math.min(l,Math.trunc(Number(r)||Math.min(l,a)))),f=48+u*5,p=f+(u+1),m=p+a,h=m+i,g=h+16,_=g+l;return Object.freeze({entityCapacity:i,maxMembers:a,maxUniqueCells:u,tileDims:Object.freeze([o,s,c]),tileCellCount:l,headerWords:48,keysOffsetWords:48,offsetsOffsetWords:f,membersOffsetWords:p,entityToCellOffsetWords:m,auxOffsetWords:h,tileLutOffsetWords:g,totalDirWords:_,totalDirBytes:Math.max(256,Math.ceil(_*4/16)*16)})}function b(n,{label:i=`ulg-ss-directory`,chart:o=null,chartId:c=0,level:p=0,domainMinM:m=[-2,0,-2],domainMaxM:h=[2,4,2],cellSizeM:g=.25,tileDims:_=null,entityBuf:v,auxBodiesBuf:y=null,entityCount:b=0,entityCapacity:ne=null,entityStrideFloats:re=12,posFloatOffset:ie=0,ingestionMode:ae=l.POINTS,activeFilter:oe=u.ALWAYS,aabbPadM:se=0,radiusScale:ce=1,bodyStrideFloats:le=32,maxMembers:ue=null}={}){if(!n||typeof n.createBuffer!=`function`)throw TypeError(`createSchroederSpatialDirectoryBuilderGpu requires a live WebGPU GPUDevice`);if(!v)throw TypeError(`createSchroederSpatialDirectoryBuilderGpu requires an entityBuf GPUBuffer`);let de=ae===l.AABB_SUBS?2:+(ae===l.AABB_BODIES),x=Math.fround(Math.max(1e-4,Number(g)||.25)),S=[Number(m?.[0])||0,Number(m?.[1])||0,Number(m?.[2])||0],C=[Number(h?.[0])||S[0]+x,Number(h?.[1])||S[1]+x,Number(h?.[2])||S[2]+x],w=o||e({chartId:c,globalBaseLevel:0,localMinLevel:Math.min(0,Math.trunc(Number(p)||0)),localMaxLevel:Math.max(0,Math.trunc(Number(p)||0)),referenceSpacingM:x,localBaseSpacingM:x,originInParentUnits:S,label:`${i}-chart`}),T=[Number(w.originHi?.[0]??w.originInParentUnits?.[0]??S[0])+Number(w.originLo?.[0]??0),Number(w.originHi?.[1]??w.originInParentUnits?.[1]??S[1])+Number(w.originLo?.[1]??0),Number(w.originHi?.[2]??w.originInParentUnits?.[2]??S[2])+Number(w.originLo?.[2]??0)],E,D,O;for(Array.isArray(_)&&_.length===3?(E=Math.max(1,Math.trunc(Number(_[0])||1)),D=Math.max(1,Math.trunc(Number(_[1])||1)),O=Math.max(1,Math.trunc(Number(_[2])||1))):(E=Math.max(2,Math.ceil((C[0]-S[0])/x)),D=Math.max(2,Math.ceil((C[1]-S[1])/x)),O=Math.max(2,Math.ceil((C[2]-S[2])/x)));E*D*O>d;)if(E>=D&&E>=O&&E>2)E=Math.ceil(E*.5);else if(D>=O&&D>2)D=Math.ceil(D*.5);else if(O>2)O=Math.ceil(O*.5);else break;let fe=[Math.floor((S[0]-T[0])/x+1e-9),Math.floor((S[1]-T[1])/x+1e-9),Math.floor((S[2]-T[2])/x+1e-9)],k=Math.max(0,Math.trunc(Number(b)||0)),A=Math.max(1,k,Math.trunc(Number(ne)||k)),pe=de===0?A:A*8,j=te({entityCapacity:A,maxMembers:ue??pe,tileDims:[E,D,O]}),me=Math.max(16*1024*1024,Number(n.limits?.maxStorageBufferBindingSize)||128*1024*1024);if(j.totalDirBytes>me)throw RangeError(`SchroederSpatialDirectory buffer (${j.totalDirBytes} B) exceeds device maxStorageBufferBindingSize (${me} B)`);let M=Math.max(1,Math.ceil((j.tileCellCount+1)/512)),N=ee(n),P=(e,t)=>n.createBuffer({label:`${i}-${e}`,size:Math.max(64,Math.ceil(t/16)*16),usage:f.STORAGE|f.COPY_SRC|f.COPY_DST}),F=n.createBuffer({label:`${i}-params`,size:160,usage:f.UNIFORM|f.COPY_DST}),I=P(`sse1-directory`,j.totalDirBytes),L=P(`tile-counts`,(j.tileCellCount+1)*4),R=P(`tile-nonempty`,(j.tileCellCount+1)*4),z=P(`tile-offsets`,(j.tileCellCount+1)*4),B=P(`tile-ranks`,(j.tileCellCount+1)*4),V=P(`tile-cursors`,(j.tileCellCount+1)*4),H=P(`block-sums`,Math.max(512,M)*8),U=y?null:P(`dummy-aux`,64),he=y||U,ge=a(n,{layout:N.countPipe.bindGroupLayout,label:`${i}-bg-count`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:v}},{binding:2,resource:{buffer:he}},{binding:3,resource:{buffer:L}},{binding:4,resource:{buffer:R}}]}),_e=a(n,{layout:N.scanLocalPipe.bindGroupLayout,label:`${i}-bg-scan`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:L}},{binding:2,resource:{buffer:R}},{binding:3,resource:{buffer:z}},{binding:4,resource:{buffer:B}},{binding:5,resource:{buffer:H}},{binding:6,resource:{buffer:V}}]}),ve=a(n,{layout:N.scanAddAndEmitPipe.bindGroupLayout,label:`${i}-bg-scan-emit`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:L}},{binding:2,resource:{buffer:z}},{binding:3,resource:{buffer:B}},{binding:4,resource:{buffer:H}},{binding:5,resource:{buffer:V}},{binding:6,resource:{buffer:I}}]}),ye=a(n,{layout:N.binPipe.bindGroupLayout,label:`${i}-bg-bin`,entries:[{binding:0,resource:{buffer:F}},{binding:1,resource:{buffer:v}},{binding:2,resource:{buffer:he}},{binding:3,resource:{buffer:B}},{binding:4,resource:{buffer:V}},{binding:5,resource:{buffer:I}}]}),W=new ArrayBuffer(160),G=new Uint32Array(W,0,28),K=new Int32Array(W,0,28),q=new Float32Array(W,112,8),J=0,Y=k,be=Number(se)||0,X=x,Z=[...T],Q=[...fe],$=!1;function xe(e={}){return e.entityCount!==void 0&&(Y=Math.max(0,Math.min(j.entityCapacity,Math.trunc(Number(e.entityCount)||0)))),e.aabbPadM!==void 0&&Number.isFinite(Number(e.aabbPadM))&&(be=Math.max(0,Number(e.aabbPadM))),e.cellSizeM!==void 0&&Number(e.cellSizeM)>1e-4&&(X=Math.fround(Number(e.cellSizeM))),Array.isArray(e.chartOrigin)&&e.chartOrigin.length===3&&(Z=e.chartOrigin.map(e=>Number(e)||0)),Array.isArray(e.tileMin)&&e.tileMin.length===3&&(Q=e.tileMin.map(e=>Math.trunc(Number(e)||0))),J=J+1>>>0,J===0&&(J=1),G[0]=Y>>>0,G[1]=j.entityCapacity>>>0,G[2]=j.maxUniqueCells>>>0,G[3]=j.maxMembers>>>0,G[4]=E>>>0,G[5]=D>>>0,G[6]=O>>>0,G[7]=j.tileCellCount>>>0,K[8]=Q[0]|0,K[9]=Q[1]|0,K[10]=Q[2]|0,K[11]=Math.trunc(Number(p)||0)|0,G[12]=w.chartId>>>0,G[13]=J>>>0,G[14]=de>>>0,G[15]=Math.trunc(Number(oe)||0)>>>0,G[16]=Math.max(4,Math.trunc(Number(re)||12))>>>0,G[17]=Math.max(0,Math.trunc(Number(ie)||0))>>>0,G[18]=j.keysOffsetWords>>>0,G[19]=j.offsetsOffsetWords>>>0,G[20]=j.membersOffsetWords>>>0,G[21]=j.entityToCellOffsetWords>>>0,G[22]=j.auxOffsetWords>>>0,G[23]=j.tileLutOffsetWords>>>0,G[24]=j.totalDirWords>>>0,G[25]=M>>>0,G[26]=0,G[27]=0,q[0]=Z[0],q[1]=Z[1],q[2]=Z[2],q[3]=X,q[4]=1/X,q[5]=be,q[6]=Number(ce)||1,q[7]=Math.max(32,Math.trunc(Number(le)||32)),n.queue.writeBuffer(F,0,W),J}xe();let Se=Math.max(1,Math.ceil((j.tileCellCount+1)/64));function Ce(e,{entityCountOverride:t=null}={}){if($)return;let n=t===null?Y:Math.max(0,Math.min(j.entityCapacity,Math.trunc(Number(t)||0))),r=n>0?Math.ceil(n/64):0;e.setPipeline(N.clearPipe.pipeline),e.setBindGroup(0,ge),e.dispatchWorkgroups(Se),r>0&&(e.setPipeline(N.countPipe.pipeline),e.setBindGroup(0,ge),e.dispatchWorkgroups(r)),e.setPipeline(N.scanLocalPipe.pipeline),e.setBindGroup(0,_e),e.dispatchWorkgroups(M),M>1&&(e.setPipeline(N.scanBlocksPipe.pipeline),e.setBindGroup(0,_e),e.dispatchWorkgroups(1)),e.setPipeline(N.scanAddAndEmitPipe.pipeline),e.setBindGroup(0,ve),e.dispatchWorkgroups(M),r>0&&(e.setPipeline(N.binPipe.pipeline),e.setBindGroup(0,ye),e.dispatchWorkgroups(r))}function we(e,t={}){if($)return;let n=e.beginComputePass({label:`${i}-build-sse1`});Ce(n,t),n.end()}let Te=[F,I,L,R,z,B,V,H,...U?[U]:[]];return Object.freeze({schema:s,directoryAbiSchema:t,spatialAuthority:r.CANONICAL_SS_EPOCH,label:i,scaleChart:w,level:Math.trunc(Number(p)||0),layout:j,get cellSizeM(){return X},get chartOrigin(){return Object.freeze([...Z])},get tileMin(){return Object.freeze([...Q])},get generationId(){return J},get directoryBuf(){return I},writeParams:xe,encodeBuildInPass:Ce,encodeBuild:we,dispose(){if(!$){$=!0;for(let e of Te)try{e.destroy()}catch{}}}})}export{b as i,l as n,p as r,u as t};
// Canonical Reusable GPU Schroeder (SS) Spatial Directory Builder
// (`src/runtime/sph/schroederSpatialDirectoryGpu.js`, ADR-0003).
//
// Emits ULG's ONE canonical `SCHROEDER_SPATIAL_EPOCH_DIRECTORY_ABI` (`0x53534531`
// `'SSE1'`, 48-word header + lexicographically sorted `u32x5` `[chartId, signedLevel,
// signedX, signedY, signedZ]` cell keys + CSR `cellOffsets` + `cellMembers` +
// `entityToCell` reverse map) PLUS an embedded self-describing O(1) active-tile
// lookup table (`0x53535431` `'SST1'`) inside ONE single GPU storage buffer!
//
// Replaces ALL competing private Blelloch CSR grids and brute-force O(N^2) broadphase
// loops across ULG:
//   - Unified Facilities & Workshop (`spatialWorldGpu`, `workshopMeshPpfGpu`)
//   - Rigid-SPH Material Dynamics Toychest (`hybridRigidSphDynamicsGpu`, `ppfContactSolverGpu`)
//   - Particle-Rigid Dynamics (`particleRigidDynamicsGpu`)
//   - Studio Continuum (`schroederSolidFluidContactGpu` — bit-compatible `SSE1` consumer!)
//
// Strictly GPU-native:
//   - Zero per-step buffer or bind-group allocation churn
//   - Zero host readbacks on the hot path
//   - Zero single-thread serial compute bottlenecks (`@workgroup_size(64)/(256)`)
//   - `<= 6` storage buffers per pass (Apple Metal & Safari WGSL safe)
//   - Exact translation invariance anchored to `SchroederScaleChartDescriptor`!

import {
  SCHROEDER_SPATIAL_EPOCH_HEADER_WORDS,
  SCHROEDER_SPATIAL_EPOCH_KEY_WORDS,
  SCHROEDER_SPATIAL_EPOCH_MAGIC,
  SCHROEDER_SPATIAL_SORT_BOUNDED_ATLAS_U32,
  SCHROEDER_SPATIAL_EPOCH_STATUS_ADMITTED,
  SCHROEDER_SPATIAL_EPOCH_STATUS_CAPACITY_OVERFLOW,
  SCHROEDER_SPATIAL_EPOCH_STATUS_FAIL_CLOSED,
  SCHROEDER_SPATIAL_EPOCH_STATUS_READY,
  SCHROEDER_SPATIAL_EPOCH_VERSION,
  ULG_SCHROEDER_SPATIAL_EPOCH_SCHEMA
} from '../../../ulg-gpu-abi/src/schroederSpatialEpoch.js';
import {
  createSchroederScaleChartDescriptor
} from '../../../ulg-gpu-abi/src/schroederSpatialScaleAtlas.js';
import {
  computeBufferBinding,
  createCachedExplicitBindGroup,
  createCachedExplicitComputePipeline
} from '../webgpuComputeLayout.js';
import { LAW_SPATIAL_AUTHORITIES } from './lawAdapterContract.js';

export const ULG_SCHROEDER_SPATIAL_DIRECTORY_GPU_SCHEMA =
  'peercompute.ulg.schroeder-spatial-directory-gpu.v1';

// Embedded O(1) active-tile acceleration tail magic ('SST1') stored right after
// `entityToCell` inside the single canonical `SSE1` directory buffer.
export const SCHROEDER_TILE_AUX_MAGIC = 0x5353_5431;
export const SCHROEDER_TILE_AUX_WORDS = 16;

// Supported GPU entity ingestion modes into the exact same `SSE1` buffer format:
export const SS_INGESTION_MODES = Object.freeze({
  POINTS: 'points',           // 1 cell per point entity (pos at posFloatOffset in entityStrideFloats)
  AABB_BODIES: 'aabb-bodies', // <= 8 cells per rigid body AABB (HybridBody or WorkshopBody)
  AABB_SUBS: 'aabb-subs'      // <= 8 cells per Workshop sub-prim bounding sphere (MeshSubDesc + WorkshopBody)
});

// Active-filter modes for point/body ingestion (integer constants shared with WGSL)
export const SS_ACTIVE_FILTER = Object.freeze({
  ALWAYS: 0,
  POS_W_GT_ZERO: 1,          // e.g., mass or radius in pos.w > 0
  HYBRID_BODY_INTACT: 2,     // HybridBody: thermo_scale.y (float 25) > 0.05
  WORKSHOP_BODY_INTACT: 3,   // WorkshopBody: thermo.y (float 25) >= 0.05
  WORKSHOP_SUB_INTACT: 4     // MeshSubDesc: parent body thermo.y >= 0.05
});

const MAX_TILE_CELLS = 512 * 512; // 262,144 cells covered by exact 2-level Blelloch scan!
const GPU_BUF = Object.freeze({
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
});

/**
 * Shared WGSL lookup library for ANY compute shader binding ONE canonical
 * `SCHROEDER_SPATIAL_EPOCH_DIRECTORY_ABI` (`0x53534531` `'SSE1'`) storage buffer.
 *
 * Exposes BOTH:
 *   - Exact Studio-compatible binary search `ss_dir_find_cell(chart, level, cx, cy, cz)`
 *   - O(1) active-tile lookup `ss_dir_tile_lookup_cell(cx, cy, cz)` using the embedded
 *     `0x53535431` `'SST1'` tail table inside the exact same buffer (`0` extra bindings!).
 */
export function buildSchroederDirectoryLookupWgsl({ bufferName = 'ss_dir' } = {}) {
  return /* wgsl */ `
const SS_DIR_MAGIC_U32: u32 = ${SCHROEDER_SPATIAL_EPOCH_MAGIC}u;
const SS_TILE_AUX_MAGIC_U32: u32 = ${SCHROEDER_TILE_AUX_MAGIC}u;
const SS_DIR_INVALID_CELL: u32 = 0xffffffffu;

fn ss_signed_order_u32(v: i32) -> u32 {
  return bitcast<u32>(v) ^ 0x80000000u;
}

fn ss_dir_is_valid() -> bool {
  if (arrayLength(&${bufferName}) < 48u) { return false; }
  let status = ${bufferName}[2u];
  return ${bufferName}[0u] == SS_DIR_MAGIC_U32
    && (${bufferName}[1u] == 1u || ${bufferName}[1u] == 2u)
    && (status & 3u) == 3u
    && (status & 28u) == 0u;
}

fn ss_dir_cell_count() -> u32 {
  return ${bufferName}[18u];
}

fn ss_dir_keys_offset() -> u32 {
  return ${bufferName}[29u];
}

fn ss_dir_offsets_offset() -> u32 {
  return ${bufferName}[30u];
}

fn ss_dir_members_offset() -> u32 {
  return ${bufferName}[31u];
}

fn ss_dir_aux_offset() -> u32 {
  return ${bufferName}[32u] + ${bufferName}[17u];
}

fn ss_dir_has_tile_lut() -> bool {
  let aux = ss_dir_aux_offset();
  return (aux + 16u) <= arrayLength(&${bufferName})
    && ${bufferName}[aux] == SS_TILE_AUX_MAGIC_U32;
}

fn ss_dir_chart_origin() -> vec3<f32> {
  let aux = ss_dir_aux_offset();
  return vec3<f32>(
    bitcast<f32>(${bufferName}[aux + 10u]),
    bitcast<f32>(${bufferName}[aux + 11u]),
    bitcast<f32>(${bufferName}[aux + 12u])
  );
}

fn ss_dir_inv_dx() -> f32 {
  let aux = ss_dir_aux_offset();
  return bitcast<f32>(${bufferName}[aux + 14u]);
}

fn ss_dir_dx() -> f32 {
  let aux = ss_dir_aux_offset();
  return bitcast<f32>(${bufferName}[aux + 13u]);
}

fn ss_dir_tile_min() -> vec3<i32> {
  let aux = ss_dir_aux_offset();
  return vec3<i32>(
    bitcast<i32>(${bufferName}[aux + 5u]),
    bitcast<i32>(${bufferName}[aux + 6u]),
    bitcast<i32>(${bufferName}[aux + 7u])
  );
}

fn ss_dir_tile_dims() -> vec3<i32> {
  let aux = ss_dir_aux_offset();
  return vec3<i32>(
    i32(${bufferName}[aux + 2u]),
    i32(${bufferName}[aux + 3u]),
    i32(${bufferName}[aux + 4u])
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
      let kv = ${bufferName}[base + w];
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
  if ((aux + 16u) <= arrayLength(&${bufferName}) && ${bufferName}[aux] == SS_TILE_AUX_MAGIC_U32) {
    let tmin = vec3<i32>(
      bitcast<i32>(${bufferName}[aux + 5u]),
      bitcast<i32>(${bufferName}[aux + 6u]),
      bitcast<i32>(${bufferName}[aux + 7u])
    );
    let tdims = vec3<i32>(
      i32(${bufferName}[aux + 2u]),
      i32(${bufferName}[aux + 3u]),
      i32(${bufferName}[aux + 4u])
    );
    let rel = c - tmin;
    if (rel.x < 0 || rel.y < 0 || rel.z < 0 || rel.x >= tdims.x || rel.y >= tdims.y || rel.z >= tdims.z) {
      return SS_DIR_INVALID_CELL;
    }
    // Lexicographic (cx, cy, cz) order: (ux * ny + uy) * nz + uz!
    let lut_idx = (u32(rel.x) * u32(tdims.y) + u32(rel.y)) * u32(tdims.z) + u32(rel.z);
    let lut_off = ${bufferName}[aux + 1u];
    return ${bufferName}[lut_off + lut_idx];
  }
  return ss_dir_find_cell_exact(${bufferName}[aux + 8u], bitcast<i32>(${bufferName}[aux + 9u]), c);
}

// Return [start_idx, end_idx) inside cellMembers for a valid compact SSE1 cell index.
fn ss_dir_cell_member_range(compact_cell: u32) -> vec2<u32> {
  let off_base = ss_dir_offsets_offset();
  return vec2<u32>(
    ${bufferName}[off_base + compact_cell],
    ${bufferName}[off_base + compact_cell + 1u]
  );
}

fn ss_dir_member_at(member_pos: u32) -> u32 {
  return ${bufferName}[ss_dir_members_offset() + member_pos];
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
  let has_lut = select(0u, 1u, (aux + 16u) <= arrayLength(&${bufferName}) && ${bufferName}[aux] == SS_TILE_AUX_MAGIC_U32);
  if (has_lut != 0u) {
    return SsDirFastView(
      1u,
      ${bufferName}[aux + 1u],
      off_base,
      mem_base,
      vec3<i32>(
        bitcast<i32>(${bufferName}[aux + 5u]),
        bitcast<i32>(${bufferName}[aux + 6u]),
        bitcast<i32>(${bufferName}[aux + 7u])
      ),
      vec3<i32>(
        i32(${bufferName}[aux + 2u]),
        i32(${bufferName}[aux + 3u]),
        i32(${bufferName}[aux + 4u])
      ),
      ${bufferName}[aux + 8u],
      bitcast<i32>(${bufferName}[aux + 9u])
    );
  }
  return SsDirFastView(
    0u,
    0u,
    off_base,
    mem_base,
    vec3<i32>(0),
    vec3<i32>(0),
    ${bufferName}[aux + 8u],
    bitcast<i32>(${bufferName}[aux + 9u])
  );
}

fn ss_dir_lookup_cell_fast(v: SsDirFastView, c: vec3<i32>) -> u32 {
  if (v.has_lut != 0u) {
    let rel = c - v.tmin;
    if (rel.x < 0 || rel.y < 0 || rel.z < 0 || rel.x >= v.tdims.x || rel.y >= v.tdims.y || rel.z >= v.tdims.z) {
      return SS_DIR_INVALID_CELL;
    }
    let lut_idx = (u32(rel.x) * u32(v.tdims.y) + u32(rel.y)) * u32(v.tdims.z) + u32(rel.z);
    return ${bufferName}[v.lut_off + lut_idx];
  }
  return ss_dir_find_cell_exact(v.chart_id, v.level, c);
}

fn ss_dir_cell_member_range_fast(v: SsDirFastView, compact_cell: u32) -> vec2<u32> {
  return vec2<u32>(
    ${bufferName}[v.off_base + compact_cell],
    ${bufferName}[v.off_base + compact_cell + 1u]
  );
}

fn ss_dir_member_at_fast(v: SsDirFastView, member_pos: u32) -> u32 {
  return ${bufferName}[v.mem_base + member_pos];
}
`;
}

// ============================================================================
// WGSL KERNELS — CANONICAL SSE1 DIRECTORY CONSTRUCTION (5 LEAN PARALLEL PASSES)
// ============================================================================

const SS_DIR_BUILD_PARAMS_WGSL = /* wgsl */ `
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

const SS_DIR_MAGIC: u32 = ${SCHROEDER_SPATIAL_EPOCH_MAGIC}u;
const SS_TILE_AUX_MAGIC: u32 = ${SCHROEDER_TILE_AUX_MAGIC}u;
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
`;

// Pass 1 & 2: Clear tile counts + Count entity occupancy per tile cell (point or AABB <= 8 cells)
const SS_DIR_COUNT_WGSL = /* wgsl */ `
${SS_DIR_BUILD_PARAMS_WGSL}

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
`;

// Pass 3: Dual-Channel Overflow-Free 2-Level Blelloch Exclusive Scan
// Simultaneously scans BOTH:
//   - channel A: `tile_counts` -> `tile_member_offsets` (exact CSR member offsets)
//   - channel B: `tile_nonempty` -> `tile_compact_rank` (exact 0..uniqueCellCount-1 lexicographic cell ID!)
// Fully parallel (`@workgroup_size(256)`), `<= 6` storage buffers, 8 KB workgroup SRAM!
const SS_DIR_SCAN_WGSL = /* wgsl */ `
${SS_DIR_BUILD_PARAMS_WGSL}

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
`;

// Pass 4 (Fused): Add block scan offsets, initialize tile cursors, AND emit exact
// 48-word SSE1 header, sorted u32x5 cellKeys, CSR cellOffsets, SST1 tile-LUT header,
// and O(1) tileToCompactCell LUT in ONE single GPU dispatch (6 storage buffers <= 7)!
const SS_DIR_SCAN_ADD_AND_EMIT_WGSL = /* wgsl */ `
${SS_DIR_BUILD_PARAMS_WGSL}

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
      ${SCHROEDER_SPATIAL_EPOCH_STATUS_READY | SCHROEDER_SPATIAL_EPOCH_STATUS_ADMITTED}u,
      ${SCHROEDER_SPATIAL_EPOCH_STATUS_FAIL_CLOSED | SCHROEDER_SPATIAL_EPOCH_STATUS_CAPACITY_OVERFLOW}u,
      has_overflow
    );
    let logical_words = p.entity_to_cell_offset_words + p.entity_capacity;
    ss_dir[0u] = SS_DIR_MAGIC;
    ss_dir[1u] = ${SCHROEDER_SPATIAL_EPOCH_VERSION}u;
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
    ss_dir[25u] = ${SCHROEDER_SPATIAL_EPOCH_KEY_WORDS}u;
    ss_dir[26u] = ${SCHROEDER_SPATIAL_EPOCH_KEY_WORDS}u;
    ss_dir[27u] = ${SCHROEDER_SPATIAL_SORT_BOUNDED_ATLAS_U32}u;
    ss_dir[28u] = ${SCHROEDER_SPATIAL_EPOCH_HEADER_WORDS}u;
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
`;

// Pass 5: Bin entities into `ss_dir[membersOffset + slot]` and write `entityToCell[i]`
const SS_DIR_BIN_WGSL = /* wgsl */ `
${SS_DIR_BUILD_PARAMS_WGSL}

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
`;

// Cached pipelines per GPUDevice (zero recompile overhead across worlds/sessions)
const DIR_PIPELINE_CACHE = new WeakMap();

function getOrCreateDirectoryPipelines(device) {
  const cached = DIR_PIPELINE_CACHE.get(device);
  if (cached) return cached;

  const clearPipe = createCachedExplicitComputePipeline(device, {
    label: 'ulg-ss-dir-clear',
    code: SS_DIR_COUNT_WGSL,
    entryPoint: 'ss_dir_clear_tiles',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage'),
      computeBufferBinding(4, 'storage')
    ]
  });
  const countPipe = createCachedExplicitComputePipeline(device, {
    label: 'ulg-ss-dir-count',
    code: SS_DIR_COUNT_WGSL,
    entryPoint: 'ss_dir_count_entities',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'storage'),
      computeBufferBinding(4, 'storage')
    ]
  });
  const scanBindings = [
    computeBufferBinding(0, 'uniform'),
    computeBufferBinding(1, 'read-only-storage'),
    computeBufferBinding(2, 'read-only-storage'),
    computeBufferBinding(3, 'storage'),
    computeBufferBinding(4, 'storage'),
    computeBufferBinding(5, 'storage'),
    computeBufferBinding(6, 'storage')
  ];
  const scanLocalPipe = createCachedExplicitComputePipeline(device, {
    label: 'ulg-ss-dir-scan-local',
    code: SS_DIR_SCAN_WGSL,
    entryPoint: 'ss_dir_scan_local',
    bindings: scanBindings
  });
  const scanBlocksPipe = createCachedExplicitComputePipeline(device, {
    label: 'ulg-ss-dir-scan-blocks',
    code: SS_DIR_SCAN_WGSL,
    entryPoint: 'ss_dir_scan_blocks',
    bindings: scanBindings
  });
  const scanAddAndEmitPipe = createCachedExplicitComputePipeline(device, {
    cacheKey: 'ulg-ss-dir-scan-add-and-emit.v1',
    label: 'ulg-ss-dir-scan-add-and-emit',
    code: SS_DIR_SCAN_ADD_AND_EMIT_WGSL,
    entryPoint: 'ss_dir_scan_add_and_emit',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'storage'),
      computeBufferBinding(3, 'storage'),
      computeBufferBinding(4, 'read-only-storage'),
      computeBufferBinding(5, 'storage'),
      computeBufferBinding(6, 'storage')
    ]
  });
  const binPipe = createCachedExplicitComputePipeline(device, {
    label: 'ulg-ss-dir-bin',
    code: SS_DIR_BIN_WGSL,
    entryPoint: 'ss_dir_bin_entities',
    bindings: [
      computeBufferBinding(0, 'uniform'),
      computeBufferBinding(1, 'read-only-storage'),
      computeBufferBinding(2, 'read-only-storage'),
      computeBufferBinding(3, 'read-only-storage'),
      computeBufferBinding(4, 'storage'),
      computeBufferBinding(5, 'storage')
    ]
  });

  const pipes = Object.freeze({
    clearPipe,
    countPipe,
    scanLocalPipe,
    scanBlocksPipe,
    scanAddAndEmitPipe,
    binPipe
  });
  DIR_PIPELINE_CACHE.set(device, pipes);
  return pipes;
}

/**
 * Compute exact canonical `SSE1` + embedded `SST1` word offsets and buffer size
 * for a given Schroeder spatial directory capacity.
 */
export function computeSchroederDirectoryWordLayout({
  entityCapacity,
  maxMembers,
  tileDims,
  maxUniqueCells = null
} = {}) {
  const safeEntityCap = Math.max(1, Math.trunc(Number(entityCapacity) || 1));
  const safeMaxMembers = Math.max(safeEntityCap, Math.trunc(Number(maxMembers) || safeEntityCap));
  const nx = Math.max(1, Math.trunc(Number(tileDims?.[0]) || 1));
  const ny = Math.max(1, Math.trunc(Number(tileDims?.[1]) || 1));
  const nz = Math.max(1, Math.trunc(Number(tileDims?.[2]) || 1));
  const tileCellCount = nx * ny * nz;
  if (tileCellCount > MAX_TILE_CELLS) {
    throw new RangeError(
      `SchroederSpatialDirectory tile cell count (${nx}x${ny}x${nz} = ${tileCellCount}) exceeds 2-level Blelloch limit (${MAX_TILE_CELLS})`
    );
  }
  const safeMaxUniqueCells = Math.max(
    1,
    Math.min(tileCellCount, Math.trunc(Number(maxUniqueCells) || Math.min(tileCellCount, safeMaxMembers)))
  );

  const headerWords = SCHROEDER_SPATIAL_EPOCH_HEADER_WORDS; // 48
  const keysOffsetWords = headerWords;
  const offsetsOffsetWords = keysOffsetWords + safeMaxUniqueCells * SCHROEDER_SPATIAL_EPOCH_KEY_WORDS;
  const membersOffsetWords = offsetsOffsetWords + (safeMaxUniqueCells + 1);
  const entityToCellOffsetWords = membersOffsetWords + safeMaxMembers;
  const auxOffsetWords = entityToCellOffsetWords + safeEntityCap;
  const tileLutOffsetWords = auxOffsetWords + SCHROEDER_TILE_AUX_WORDS;
  const totalDirWords = tileLutOffsetWords + tileCellCount;

  return Object.freeze({
    entityCapacity: safeEntityCap,
    maxMembers: safeMaxMembers,
    maxUniqueCells: safeMaxUniqueCells,
    tileDims: Object.freeze([nx, ny, nz]),
    tileCellCount,
    headerWords,
    keysOffsetWords,
    offsetsOffsetWords,
    membersOffsetWords,
    entityToCellOffsetWords,
    auxOffsetWords,
    tileLutOffsetWords,
    totalDirWords,
    totalDirBytes: Math.max(256, Math.ceil((totalDirWords * 4) / 16) * 16)
  });
}

/**
 * Create a reusable, zero-churn GPU Schroeder (`SS`) Spatial Directory Builder
 * emitting exact `SCHROEDER_SPATIAL_EPOCH_DIRECTORY_ABI` (`0x53534531` `'SSE1'`)
 * directly on `device`.
 */
export function createSchroederSpatialDirectoryBuilderGpu(device, {
  label = 'ulg-ss-directory',
  chart = null,
  chartId = 0,
  level = 0,
  domainMinM = [-2.0, 0.0, -2.0],
  domainMaxM = [2.0, 4.0, 2.0],
  cellSizeM = 0.25,
  tileDims = null,
  entityBuf,
  auxBodiesBuf = null,
  entityCount = 0,
  entityCapacity = null,
  entityStrideFloats = 12,
  posFloatOffset = 0,
  ingestionMode = SS_INGESTION_MODES.POINTS,
  activeFilter = SS_ACTIVE_FILTER.ALWAYS,
  aabbPadM = 0.0,
  radiusScale = 1.0,
  bodyStrideFloats = 32,
  maxMembers = null
} = {}) {
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('createSchroederSpatialDirectoryBuilderGpu requires a live WebGPU GPUDevice');
  }
  if (!entityBuf) {
    throw new TypeError('createSchroederSpatialDirectoryBuilderGpu requires an entityBuf GPUBuffer');
  }

  const modeId = ingestionMode === SS_INGESTION_MODES.AABB_SUBS
    ? 2
    : (ingestionMode === SS_INGESTION_MODES.AABB_BODIES ? 1 : 0);

  const dx = Math.fround(Math.max(1e-4, Number(cellSizeM) || 0.25));
  const minM = [
    Number(domainMinM?.[0]) || 0,
    Number(domainMinM?.[1]) || 0,
    Number(domainMinM?.[2]) || 0
  ];
  const maxM = [
    Number(domainMaxM?.[0]) || (minM[0] + dx),
    Number(domainMaxM?.[1]) || (minM[1] + dx),
    Number(domainMaxM?.[2]) || (minM[2] + dx)
  ];

  // Anchor strictly to a canonical 48-OOM SchroederScaleChartDescriptor!
  const scaleChart = chart || createSchroederScaleChartDescriptor({
    chartId,
    globalBaseLevel: 0,
    localMinLevel: Math.min(0, Math.trunc(Number(level) || 0)),
    localMaxLevel: Math.max(0, Math.trunc(Number(level) || 0)),
    referenceSpacingM: dx,
    localBaseSpacingM: dx,
    originInParentUnits: minM,
    label: `${label}-chart`
  });

  const chartOrigin = [
    Number(scaleChart.originHi?.[0] ?? scaleChart.originInParentUnits?.[0] ?? minM[0]) + Number(scaleChart.originLo?.[0] ?? 0),
    Number(scaleChart.originHi?.[1] ?? scaleChart.originInParentUnits?.[1] ?? minM[1]) + Number(scaleChart.originLo?.[1] ?? 0),
    Number(scaleChart.originHi?.[2] ?? scaleChart.originInParentUnits?.[2] ?? minM[2]) + Number(scaleChart.originLo?.[2] ?? 0)
  ];

  let nx;
  let ny;
  let nz;
  if (Array.isArray(tileDims) && tileDims.length === 3) {
    nx = Math.max(1, Math.trunc(Number(tileDims[0]) || 1));
    ny = Math.max(1, Math.trunc(Number(tileDims[1]) || 1));
    nz = Math.max(1, Math.trunc(Number(tileDims[2]) || 1));
  } else {
    nx = Math.max(2, Math.ceil((maxM[0] - minM[0]) / dx));
    ny = Math.max(2, Math.ceil((maxM[1] - minM[1]) / dx));
    nz = Math.max(2, Math.ceil((maxM[2] - minM[2]) / dx));
  }
  // Enforce <= 262,144 tile cells cleanly if caller passed an oversized domain
  while (nx * ny * nz > MAX_TILE_CELLS) {
    if (nx >= ny && nx >= nz && nx > 2) nx = Math.ceil(nx * 0.5);
    else if (ny >= nz && ny > 2) ny = Math.ceil(ny * 0.5);
    else if (nz > 2) nz = Math.ceil(nz * 0.5);
    else break;
  }

  // Exact signed Schroeder cell index of domainMin relative to chartOrigin!
  // Add 1e-9 sub-ULP tolerance so double-float (originHi + originLo) roundoff
  // (~2.7e-17) when chartOrigin === minM never underflows Math.floor(0) to -1!
  const tileMin = [
    Math.floor((minM[0] - chartOrigin[0]) / dx + 1e-9),
    Math.floor((minM[1] - chartOrigin[1]) / dx + 1e-9),
    Math.floor((minM[2] - chartOrigin[2]) / dx + 1e-9)
  ];

  const safeEntityCount = Math.max(0, Math.trunc(Number(entityCount) || 0));
  const safeEntityCap = Math.max(1, safeEntityCount, Math.trunc(Number(entityCapacity) || safeEntityCount));
  const defaultMaxMembers = modeId === 0 ? safeEntityCap : safeEntityCap * 8;
  const layout = computeSchroederDirectoryWordLayout({
    entityCapacity: safeEntityCap,
    maxMembers: maxMembers ?? defaultMaxMembers,
    tileDims: [nx, ny, nz]
  });

  const maxBind = Math.max(16 * 1024 * 1024, Number(device.limits?.maxStorageBufferBindingSize) || 128 * 1024 * 1024);
  if (layout.totalDirBytes > maxBind) {
    throw new RangeError(
      `SchroederSpatialDirectory buffer (${layout.totalDirBytes} B) exceeds device maxStorageBufferBindingSize (${maxBind} B)`
    );
  }

  const scanBlocks = Math.max(1, Math.ceil((layout.tileCellCount + 1) / 512));
  const pipes = getOrCreateDirectoryPipelines(device);

  const allocStorage = (name, bytes) => device.createBuffer({
    label: `${label}-${name}`,
    size: Math.max(64, Math.ceil(bytes / 16) * 16),
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_SRC | GPU_BUF.COPY_DST
  });

  const paramsBuf = device.createBuffer({
    label: `${label}-params`,
    size: 160,
    usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST
  });
  const directoryBuf = allocStorage('sse1-directory', layout.totalDirBytes);
  const tileCountsBuf = allocStorage('tile-counts', (layout.tileCellCount + 1) * 4);
  const tileNonEmptyBuf = allocStorage('tile-nonempty', (layout.tileCellCount + 1) * 4);
  const tileOffsetsBuf = allocStorage('tile-offsets', (layout.tileCellCount + 1) * 4);
  const tileRanksBuf = allocStorage('tile-ranks', (layout.tileCellCount + 1) * 4);
  const tileCursorsBuf = allocStorage('tile-cursors', (layout.tileCellCount + 1) * 4);
  const blockSumsBuf = allocStorage('block-sums', Math.max(512, scanBlocks) * 8);
  const dummyAuxBuf = auxBodiesBuf ? null : allocStorage('dummy-aux', 64);
  const boundAuxBuf = auxBodiesBuf || dummyAuxBuf;

  const bgCount = createCachedExplicitBindGroup(device, {
    layout: pipes.countPipe.bindGroupLayout,
    label: `${label}-bg-count`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: entityBuf } },
      { binding: 2, resource: { buffer: boundAuxBuf } },
      { binding: 3, resource: { buffer: tileCountsBuf } },
      { binding: 4, resource: { buffer: tileNonEmptyBuf } }
    ]
  });
  const bgScan = createCachedExplicitBindGroup(device, {
    layout: pipes.scanLocalPipe.bindGroupLayout,
    label: `${label}-bg-scan`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: tileCountsBuf } },
      { binding: 2, resource: { buffer: tileNonEmptyBuf } },
      { binding: 3, resource: { buffer: tileOffsetsBuf } },
      { binding: 4, resource: { buffer: tileRanksBuf } },
      { binding: 5, resource: { buffer: blockSumsBuf } },
      { binding: 6, resource: { buffer: tileCursorsBuf } }
    ]
  });
  const bgScanEmit = createCachedExplicitBindGroup(device, {
    layout: pipes.scanAddAndEmitPipe.bindGroupLayout,
    label: `${label}-bg-scan-emit`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: tileCountsBuf } },
      { binding: 2, resource: { buffer: tileOffsetsBuf } },
      { binding: 3, resource: { buffer: tileRanksBuf } },
      { binding: 4, resource: { buffer: blockSumsBuf } },
      { binding: 5, resource: { buffer: tileCursorsBuf } },
      { binding: 6, resource: { buffer: directoryBuf } }
    ]
  });
  const bgBin = createCachedExplicitBindGroup(device, {
    layout: pipes.binPipe.bindGroupLayout,
    label: `${label}-bg-bin`,
    entries: [
      { binding: 0, resource: { buffer: paramsBuf } },
      { binding: 1, resource: { buffer: entityBuf } },
      { binding: 2, resource: { buffer: boundAuxBuf } },
      { binding: 3, resource: { buffer: tileRanksBuf } },
      { binding: 4, resource: { buffer: tileCursorsBuf } },
      { binding: 5, resource: { buffer: directoryBuf } }
    ]
  });

  const paramsAb = new ArrayBuffer(160);
  const paramsU32 = new Uint32Array(paramsAb, 0, 28);
  const paramsI32 = new Int32Array(paramsAb, 0, 28);
  const paramsF32 = new Float32Array(paramsAb, 112, 8);

  let generationId = 0;
  let currentEntityCount = safeEntityCount;
  let currentAabbPadM = Number(aabbPadM) || 0;
  let currentDx = dx;
  let currentChartOrigin = [...chartOrigin];
  let currentTileMin = [...tileMin];
  let disposed = false;

  function writeParams(overrides = {}) {
    if (overrides.entityCount !== undefined) {
      currentEntityCount = Math.max(0, Math.min(layout.entityCapacity, Math.trunc(Number(overrides.entityCount) || 0)));
    }
    if (overrides.aabbPadM !== undefined && Number.isFinite(Number(overrides.aabbPadM))) {
      currentAabbPadM = Math.max(0, Number(overrides.aabbPadM));
    }
    if (overrides.cellSizeM !== undefined && Number(overrides.cellSizeM) > 1e-4) {
      currentDx = Math.fround(Number(overrides.cellSizeM));
    }
    if (Array.isArray(overrides.chartOrigin) && overrides.chartOrigin.length === 3) {
      currentChartOrigin = overrides.chartOrigin.map((v) => Number(v) || 0);
    }
    if (Array.isArray(overrides.tileMin) && overrides.tileMin.length === 3) {
      currentTileMin = overrides.tileMin.map((v) => Math.trunc(Number(v) || 0));
    }

    generationId = (generationId + 1) >>> 0;
    if (generationId === 0) generationId = 1;

    paramsU32[0] = currentEntityCount >>> 0;
    paramsU32[1] = layout.entityCapacity >>> 0;
    paramsU32[2] = layout.maxUniqueCells >>> 0;
    paramsU32[3] = layout.maxMembers >>> 0;

    paramsU32[4] = nx >>> 0;
    paramsU32[5] = ny >>> 0;
    paramsU32[6] = nz >>> 0;
    paramsU32[7] = layout.tileCellCount >>> 0;

    paramsI32[8] = currentTileMin[0] | 0;
    paramsI32[9] = currentTileMin[1] | 0;
    paramsI32[10] = currentTileMin[2] | 0;
    paramsI32[11] = Math.trunc(Number(level) || 0) | 0;

    paramsU32[12] = (scaleChart.chartId >>> 0);
    paramsU32[13] = generationId >>> 0;
    paramsU32[14] = modeId >>> 0;
    paramsU32[15] = Math.trunc(Number(activeFilter) || 0) >>> 0;

    paramsU32[16] = Math.max(4, Math.trunc(Number(entityStrideFloats) || 12)) >>> 0;
    paramsU32[17] = Math.max(0, Math.trunc(Number(posFloatOffset) || 0)) >>> 0;
    paramsU32[18] = layout.keysOffsetWords >>> 0;
    paramsU32[19] = layout.offsetsOffsetWords >>> 0;

    paramsU32[20] = layout.membersOffsetWords >>> 0;
    paramsU32[21] = layout.entityToCellOffsetWords >>> 0;
    paramsU32[22] = layout.auxOffsetWords >>> 0;
    paramsU32[23] = layout.tileLutOffsetWords >>> 0;

    paramsU32[24] = layout.totalDirWords >>> 0;
    paramsU32[25] = scanBlocks >>> 0;
    paramsU32[26] = 0;
    paramsU32[27] = 0;

    paramsF32[0] = currentChartOrigin[0];
    paramsF32[1] = currentChartOrigin[1];
    paramsF32[2] = currentChartOrigin[2];
    paramsF32[3] = currentDx;

    paramsF32[4] = 1.0 / currentDx;
    paramsF32[5] = currentAabbPadM;
    paramsF32[6] = Number(radiusScale) || 1.0;
    paramsF32[7] = Math.max(32, Math.trunc(Number(bodyStrideFloats) || 32));

    device.queue.writeBuffer(paramsBuf, 0, paramsAb);
    return generationId;
  }

  writeParams();

  const wgTiles = Math.max(1, Math.ceil((layout.tileCellCount + 1) / 64));

  /**
   * Encode exact `SSE1` Schroeder Spatial Directory construction inside an
   * EXISTING open `GPUComputePassEncoder` (zero extra pass or submit overhead!).
   */
  function encodeBuildInPass(pass, { entityCountOverride = null } = {}) {
    if (disposed) return;
    const activeEntities = entityCountOverride !== null
      ? Math.max(0, Math.min(layout.entityCapacity, Math.trunc(Number(entityCountOverride) || 0)))
      : currentEntityCount;
    const wgEntities = activeEntities > 0 ? Math.ceil(activeEntities / 64) : 0;

    // 1. Clear tile counts & non-empty flags
    pass.setPipeline(pipes.clearPipe.pipeline);
    pass.setBindGroup(0, bgCount);
    pass.dispatchWorkgroups(wgTiles);

    // 2. Count entity occupancy per Schroeder cell
    if (wgEntities > 0) {
      pass.setPipeline(pipes.countPipe.pipeline);
      pass.setBindGroup(0, bgCount);
      pass.dispatchWorkgroups(wgEntities);
    }

    // 3. Dual-channel 2-level Blelloch exclusive scan (skip scanBlocks when single-block!)
    pass.setPipeline(pipes.scanLocalPipe.pipeline);
    pass.setBindGroup(0, bgScan);
    pass.dispatchWorkgroups(scanBlocks);
    if (scanBlocks > 1) {
      pass.setPipeline(pipes.scanBlocksPipe.pipeline);
      pass.setBindGroup(0, bgScan);
      pass.dispatchWorkgroups(1);
    }

    // 4. Fused scan-add + cursor init + canonical 48-word SSE1 / SST1 emission in ONE pass!
    pass.setPipeline(pipes.scanAddAndEmitPipe.pipeline);
    pass.setBindGroup(0, bgScanEmit);
    pass.dispatchWorkgroups(scanBlocks);

    // 5. Bin entity indices into CSR cellMembers & entityToCell reverse map
    if (wgEntities > 0) {
      pass.setPipeline(pipes.binPipe.pipeline);
      pass.setBindGroup(0, bgBin);
      pass.dispatchWorkgroups(wgEntities);
    }
  }

  /**
   * Convenience wrapper opening one compute pass on `encoder` to rebuild the directory.
   */
  function encodeBuild(encoder, opts = {}) {
    if (disposed) return;
    const pass = encoder.beginComputePass({ label: `${label}-build-sse1` });
    encodeBuildInPass(pass, opts);
    pass.end();
  }

  const ownedBuffers = [
    paramsBuf, directoryBuf, tileCountsBuf, tileNonEmptyBuf,
    tileOffsetsBuf, tileRanksBuf, tileCursorsBuf, blockSumsBuf,
    ...(dummyAuxBuf ? [dummyAuxBuf] : [])
  ];

  return Object.freeze({
    schema: ULG_SCHROEDER_SPATIAL_DIRECTORY_GPU_SCHEMA,
    directoryAbiSchema: ULG_SCHROEDER_SPATIAL_EPOCH_SCHEMA,
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    label,
    scaleChart,
    level: Math.trunc(Number(level) || 0),
    layout,
    get cellSizeM() { return currentDx; },
    get chartOrigin() { return Object.freeze([...currentChartOrigin]); },
    get tileMin() { return Object.freeze([...currentTileMin]); },
    get generationId() { return generationId; },
    get directoryBuf() { return directoryBuf; },
    writeParams,
    encodeBuildInPass,
    encodeBuild,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const b of ownedBuffers) {
        try { b.destroy(); } catch {}
      }
    }
  });
}

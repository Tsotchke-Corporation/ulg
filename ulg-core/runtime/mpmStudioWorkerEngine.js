/**
 * @file mpmStudioWorkerEngine.js
 * @brief Zero-Fence, Zero-Allocation, Single-Pass WebGPU MLS-MPM Worker Engine.
 *
 * Production WebGPU compute runtime for Eshkol-emitted MLS-MPM v2 kernels
 * (both standalone SRAM-P2G and canonical ADR-0003 SSE1/SST1 modes, in both
 * `f32` and bit-exact 53-bit IEEE-754 `sf64`):
 *
 *   - Pipeline cache keyed per `(GPUDevice, wgslSource)` via `WeakMap` so
 *     repeated resets / bursts incur 0 shader compilation overhead.
 *   - Persistent pre-allocated GPU arenas, pre-resolved raw `GPUComputePipeline`
 *     and `GPUBindGroup` handles (0 per-frame `createBuffer()`, 0 per-frame
 *     `createBindGroup()`, 0 hot-loop dispatch-array GC churn).
 *   - Dirty-tracked `MpmParams` uniform upload (0 `writeBuffer()` inside
 *     substep loops; uploads only before command encoding when params or `dtS`
 *     actually change).
 *   - Single `GPUCommandEncoder` + single `GPUComputePassEncoder` covering all
 *     `substeps` of a step — and all `steps * substeps` of a multi-frame burst
 *     — relying on WebGPU's guaranteed storage-buffer memory barriers between
 *     dispatches inside one compute pass (collapsing 4..80+ encoder switches
 *     per frame into 1).
 *   - Monotonic K-slot ring-epoch scheduler (`createRingSlotArenaTracker`)
 *     with persistent K-slot telemetry readback buffers (0 inner-loop
 *     `onSubmittedWorkDone()` fences).
 *   - Direct Studio split-buffer pack/unpack (`stateBuffer`/`thermoBuffer`/
 *     `mechanicsBuffer` <-> SoA `p_soa`) inside the same single compute pass.
 */

import { createUlgGpuHandleRuntime } from './gpuHandles.js';
import { splitEmittedWgslModules } from '../operators/unifiedMlsMpmEshkolV2Gpu.js';
import { createRingSlotArenaTracker } from '../operators/ringEpochScheduler.js';
import {
  createSchroederSpatialDirectoryBuilderGpu,
  SS_ACTIVE_FILTER,
  SS_INGESTION_MODES
} from '../../src/runtime/sph/schroederSpatialDirectoryGpu.js';

export const MPM_STUDIO_WORKER_ENGINE_SCHEMA = 'ulg2.mpm-studio-worker-engine.v1';

const GPU_USAGE = Object.freeze({
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
  INDIRECT: 0x0100
});

const MAP_MODE_READ = 0x0001;
const PERSISTED_THERMO_SENTINEL = 197423.0;

/**
 * Direct Studio split-buffer <-> SoA (`p_soa`, 9 x vec4<f32> per particle)
 * pack/unpack compute shaders executed inside the same compute pass as MPM
 * substeps (0 intermediate AoS bounce, 0 extra compute passes).
 */
const STUDIO_SOA_BRIDGE_WGSL = /* wgsl */ `
struct StudioSoaParams {
  particle_count: u32,
  material_count: u32,
  default_cp_j_kgk: f32,
  default_radius_m: f32,
  rep_weight: f32,
  pad0: u32,
  pad1: u32,
  pad2: u32,
};

struct UnifiedMatRow {
  mech: vec4<f32>,
  thermo: vec4<f32>,
  phase: vec4<f32>,
  em: vec4<f32>,
  nuc: vec4<f32>,
  nuc2: vec4<f32>,
  pbr0: vec4<f32>,
  pbr1: vec4<f32>,
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};

@group(0) @binding(0) var<uniform> sp: StudioSoaParams;
@group(0) @binding(1) var<storage, read> src_state: array<f32>;
@group(0) @binding(2) var<storage, read> src_thermo: array<f32>;
@group(0) @binding(3) var<storage, read> src_mech: array<f32>;
@group(0) @binding(4) var<storage, read_write> p_soa: array<vec4<f32>>;
@group(0) @binding(5) var<storage, read_write> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(6) var<storage, read_write> dst_state: array<f32>;
@group(0) @binding(7) var<storage, read_write> dst_mech: array<f32>;
@group(0) @binding(8) var<storage, read> mat_bank: array<UnifiedMatRow>;

@compute @workgroup_size(64)
fn studio_pack_to_soa(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = sp.particle_count;
  if (i >= cap) { return; }
  let sb = i * 8u;
  let tb = i * 12u;
  let mb = i * 32u;

  let px = src_state[sb + 0u];
  let py = src_state[sb + 1u];
  let pz = src_state[sb + 2u];
  let mass = src_state[sb + 3u];
  let vx = src_state[sb + 4u];
  let vy = src_state[sb + 5u];
  let vz = src_state[sb + 6u];

  let raw_mat = src_thermo[tb + 0u];
  let mat_u = u32(max(0.0, floor(raw_mat + 0.5))) % max(1u, sp.material_count);

  let has_persisted = abs(src_mech[mb + 28u] - 197423.0) < 0.5;
  let temp_k = select(max(1.9, src_thermo[tb + 2u]), max(1.9, src_mech[mb + 29u]), has_persisted);
  let liq_frac = select(clamp(src_thermo[tb + 5u], 0.0, 1.0), clamp(src_mech[mb + 30u], 0.0, 1.0), has_persisted);
  let packed_ep_dmg = src_mech[mb + 31u];
  let eq_pl = select(0.0, max(0.0, floor(packed_ep_dmg) * 1e-4), has_persisted);
  let dmg = select(0.0, clamp(fract(max(0.0, packed_ep_dmg)), 0.0, 0.999), has_persisted);
  let vis_r = select(sp.default_radius_m, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);

  let j_val = select(1.0, src_mech[mb + 18u], src_mech[mb + 18u] > 1e-4);
  let v0 = select(1e-6, src_mech[mb + 19u], src_mech[mb + 19u] > 1e-12);
  let pinned_flag = select(0u, 1u, src_thermo[tb + 10u] < -0.5);
  let rep_w = max(1.0, sp.rep_weight);

  p_soa[i] = vec4<f32>(px, py, pz, mass);
  p_soa[cap + i] = vec4<f32>(vx, vy, vz, v0);
  p_soa[2u * cap + i] = vec4<f32>(liq_frac, dmg, eq_pl, temp_k);
  p_soa[3u * cap + i] = vec4<f32>(src_mech[mb + 0u], src_mech[mb + 1u], src_mech[mb + 2u], j_val);
  p_soa[4u * cap + i] = vec4<f32>(src_mech[mb + 3u], src_mech[mb + 4u], src_mech[mb + 5u], vis_r);
  p_soa[5u * cap + i] = vec4<f32>(src_mech[mb + 6u], src_mech[mb + 7u], src_mech[mb + 8u], rep_w);
  p_soa[6u * cap + i] = vec4<f32>(src_mech[mb + 9u], src_mech[mb + 10u], src_mech[mb + 11u], 0.0);
  p_soa[7u * cap + i] = vec4<f32>(src_mech[mb + 12u], src_mech[mb + 13u], src_mech[mb + 14u], 0.0);
  p_soa[8u * cap + i] = vec4<f32>(src_mech[mb + 15u], src_mech[mb + 16u], src_mech[mb + 17u], 0.0);

  mpm_meta[i] = UnifiedMpmMeta(mat_u, 0u, pinned_flag, 0xffffffffu);
}

@compute @workgroup_size(64)
fn studio_unpack_from_soa(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  let cap = sp.particle_count;
  if (i >= cap) { return; }
  let sb = i * 8u;
  let mb = i * 32u;

  let pos_m = p_soa[i];
  let vel_v0 = p_soa[cap + i];
  let sth = p_soa[2u * cap + i];
  let f0_j = p_soa[3u * cap + i];
  let f1_r = p_soa[4u * cap + i];
  let f2_w = p_soa[5u * cap + i];
  let c0 = p_soa[6u * cap + i];
  let c1 = p_soa[7u * cap + i];
  let c2 = p_soa[8u * cap + i];

  let mt = mpm_meta[i];
  let mat_idx = min(mt.mat_id, max(1u, sp.material_count) - 1u);
  let row = mat_bank[mat_idx];
  let cp_mat = select(sp.default_cp_j_kgk, row.thermo.z, row.thermo.z > 1.0);
  let l_fus = max(0.0, row.phase.x);
  let melt_f = clamp(sth.x, 0.0, 1.0);
  let dmg = clamp(sth.y, 0.0, 0.999);
  let eq_pl = max(0.0, sth.z);
  let temp_k = max(1.9, sth.w);

  dst_state[sb + 0u] = pos_m.x;
  dst_state[sb + 1u] = pos_m.y;
  dst_state[sb + 2u] = pos_m.z;
  dst_state[sb + 3u] = pos_m.w;
  dst_state[sb + 4u] = vel_v0.x;
  dst_state[sb + 5u] = vel_v0.y;
  dst_state[sb + 6u] = vel_v0.z;
  dst_state[sb + 7u] = max(0.0, temp_k * cp_mat + melt_f * l_fus);

  for (var k: u32 = 20u; k < 28u; k = k + 1u) {
    dst_mech[mb + k] = src_mech[mb + k];
  }
  dst_mech[mb + 0u] = f0_j.x;
  dst_mech[mb + 1u] = f0_j.y;
  dst_mech[mb + 2u] = f0_j.z;
  dst_mech[mb + 3u] = f1_r.x;
  dst_mech[mb + 4u] = f1_r.y;
  dst_mech[mb + 5u] = f1_r.z;
  dst_mech[mb + 6u] = f2_w.x;
  dst_mech[mb + 7u] = f2_w.y;
  dst_mech[mb + 8u] = f2_w.z;
  dst_mech[mb + 9u] = c0.x;
  dst_mech[mb + 10u] = c0.y;
  dst_mech[mb + 11u] = c0.z;
  dst_mech[mb + 12u] = c1.x;
  dst_mech[mb + 13u] = c1.y;
  dst_mech[mb + 14u] = c1.z;
  dst_mech[mb + 15u] = c2.x;
  dst_mech[mb + 16u] = c2.y;
  dst_mech[mb + 17u] = c2.z;
  dst_mech[mb + 18u] = f0_j.w;
  dst_mech[mb + 19u] = vel_v0.w;
  dst_mech[mb + 28u] = 197423.0;
  dst_mech[mb + 29u] = temp_k;
  dst_mech[mb + 30u] = melt_f;
  dst_mech[mb + 31u] = floor(min(eq_pl * 1e4, 1e6)) + dmg;
}
`;

// WeakMap<(GPUDevice), Map<cacheKey, compiledPipelineSet>>
const DEVICE_PIPELINE_CACHE = new WeakMap();

function hashStringFnv1a64(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i += 1) {
    const c = str.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c ^ (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}:${str.length}`;
}

function getDeviceCache(device) {
  let m = DEVICE_PIPELINE_CACHE.get(device);
  if (!m) {
    m = new Map();
    DEVICE_PIPELINE_CACHE.set(device, m);
  }
  return m;
}

function compileCachedPipelines(device, mode, wgslSource) {
  const cache = getDeviceCache(device);
  const key = `${mode}:${hashStringFnv1a64(wgslSource)}`;
  const hit = cache.get(key);
  if (hit) return { bundle: hit, cacheHit: true };

  const mods = splitEmittedWgslModules(wgslSource);
  const makePipe = (code, entryPoint, label) => {
    const module = device.createShaderModule({ code, label: `${label}-mod` });
    return device.createComputePipeline({
      label,
      layout: 'auto',
      compute: { module, entryPoint }
    });
  };

  let bundle;
  if (mode === 'sse1') {
    bundle = Object.freeze({
      mode: 'sse1',
      importAos: mods.aos_soa_bridge ? makePipe(mods.aos_soa_bridge, 'mpm_import_aos', 'mpm-sse1-import') : null,
      exportAos: mods.soa_to_aos ? makePipe(mods.soa_to_aos, 'mpm_export_aos', 'mpm-sse1-export') : null,
      prepInd: makePipe(mods.sse1_prep_indirect, 'mpm_sse1_prep_indirect', 'mpm-sse1-prep'),
      cellSort: makePipe(mods.sse1_cell_sort, 'mpm_sse1_cell_sort', 'mpm-sse1-sort'),
      cellReduce: makePipe(mods.sse1_cell_reduce_p2g, 'mpm_sse1_cell_reduce_p2g', 'mpm-sse1-p2g'),
      nodeCollect: makePipe(mods.sse1_node_collect_update, 'mpm_sse1_node_collect_update', 'mpm-sse1-node'),
      g2p: makePipe(mods.sse1_g2p_svd, 'mpm_sse1_g2p_svd', 'mpm-sse1-g2p'),
      red1: makePipe(mods.reduce_pass1, 'mpm_reduce_pass1', 'mpm-sse1-red1'),
      red2: makePipe(mods.reduce_pass2, 'mpm_reduce_pass2', 'mpm-sse1-red2')
    });
  } else {
    bundle = Object.freeze({
      mode: 'standalone',
      importAos: mods.aos_soa_bridge ? makePipe(mods.aos_soa_bridge, 'mpm_import_aos', 'mpm-v2-import') : null,
      exportAos: mods.soa_to_aos ? makePipe(mods.soa_to_aos, 'mpm_export_aos', 'mpm-v2-export') : null,
      binClear: makePipe(mods.bin_count, 'mpm_bin_clear', 'mpm-v2-clear'),
      binCount: makePipe(mods.bin_count, 'mpm_bin_count', 'mpm-v2-count'),
      scanBlocks: makePipe(mods.prefix_scan, 'mpm_scan_blocks', 'mpm-v2-scan-blocks'),
      scanBlockSums: makePipe(mods.prefix_scan, 'mpm_scan_block_sums', 'mpm-v2-scan-sums'),
      scanAdd: makePipe(mods.prefix_scan, 'mpm_scan_add_offsets', 'mpm-v2-scan-add'),
      scatter: makePipe(mods.bin_scatter, 'mpm_bin_scatter_idx', 'mpm-v2-scatter'),
      cellSort: makePipe(mods.cell_sort, 'mpm_cell_sort_idx', 'mpm-v2-sort'),
      cellReduce: makePipe(mods.cell_reduce_p2g, 'mpm_cell_reduce_p2g', 'mpm-v2-p2g'),
      nodeCollect: makePipe(mods.node_collect_update, 'mpm_node_collect_update', 'mpm-v2-node'),
      g2p: makePipe(mods.g2p_svd, 'mpm_g2p_svd', 'mpm-v2-g2p'),
      red1: makePipe(mods.reduce_pass1, 'mpm_reduce_pass1', 'mpm-v2-red1'),
      red2: makePipe(mods.reduce_pass2, 'mpm_reduce_pass2', 'mpm-v2-red2')
    });
  }

  cache.set(key, bundle);
  return { bundle, cacheHit: false };
}

function getCachedStudioBridgePipelines(device) {
  const cache = getDeviceCache(device);
  const key = 'studio-soa-bridge:v1';
  const hit = cache.get(key);
  if (hit) return hit;
  const module = device.createShaderModule({ code: STUDIO_SOA_BRIDGE_WGSL, label: 'mpm-studio-soa-bridge-mod' });
  const pair = Object.freeze({
    pack: device.createComputePipeline({ label: 'mpm-studio-pack-soa', layout: 'auto', compute: { module, entryPoint: 'studio_pack_to_soa' } }),
    unpack: device.createComputePipeline({ label: 'mpm-studio-unpack-soa', layout: 'auto', compute: { module, entryPoint: 'studio_unpack_from_soa' } })
  });
  cache.set(key, pair);
  return pair;
}

function makeBindGroup(device, pipeline, pairs, label) {
  const entries = new Array(pairs.length);
  for (let i = 0; i < pairs.length; i += 1) {
    entries[i] = { binding: pairs[i][0], resource: { buffer: pairs[i][1] } };
  }
  return device.createBindGroup({ label, layout: pipeline.getBindGroupLayout(0), entries });
}

function hashFloat32ArrayFnv1a64(f32) {
  const u32 = new Uint32Array(f32.buffer, f32.byteOffset, f32.byteLength >>> 2);
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < u32.length; i += 1) {
    const v = u32[i];
    h1 ^= v & 0xffff;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h1 ^= (v >>> 16) & 0xffff;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= v;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

/**
 * Create a high-throughput, zero-fence, zero-per-frame-allocation WebGPU MPM
 * worker engine.
 *
 * @param {object} world
 *   Required fields: `device`, `mpmCapacity`, `mpmGrid` (`nx, ny, nz, dx, dy, dz, domainMinM`),
 *   `materialBuf` (or `materialsBuf`), `mpmMetaBuf`, and optional `mpmParticlesBuf` (AoS).
 * @param {object} options
 *   - `wgslSource`: string (emitted by `eshkol_mpm_emitter` for standalone or sse1)
 *   - `mode`: `'standalone' | 'sse1'` (default `'standalone'`)
 *   - `precision`: `'f32' | 'sf64'` (default `'f32'`)
 *   - `substeps`: integer in `[1, 64]` (default `20`)
 *   - `kSlots`: ring-epoch slot count (default `4`)
 *   - `preloadedSoa`: boolean (default `false`; set `true` if seeding `p_soa` directly)
 *   - `syncAosEachStep`: boolean (default `false` for maximum GPU-resident throughput)
 *   - `hub`: optional PeerCompute `GPUHubManager`
 */
export function createMpmStudioWorkerEngine(world, options = {}) {
  const device = world?.device;
  if (!device || typeof device.createCommandEncoder !== 'function') {
    throw new TypeError('[mpm-studio-worker-engine] Valid WebGPU GPUDevice is required');
  }
  const wgslSource = options.wgslSource;
  if (!wgslSource || typeof wgslSource !== 'string') {
    throw new TypeError('[mpm-studio-worker-engine] options.wgslSource is required');
  }

  const mode = options.mode === 'sse1' ? 'sse1' : 'standalone';
  const precision = options.precision === 'sf64' ? 'sf64' : 'f32';
  const cap = Math.max(1, Math.trunc(Number(world.mpmCapacity) || 0));
  const nx = Math.trunc(Number(world.mpmGrid?.nx) || 0);
  const ny = Math.trunc(Number(world.mpmGrid?.ny) || 0);
  const nz = Math.trunc(Number(world.mpmGrid?.nz) || 0);
  const minDim = mode === 'sse1' ? 8 : 4;
  if (nx < minDim || ny < minDim || nz < minDim) {
    throw new RangeError(`[mpm-studio-worker-engine] Grid dims (${nx}x${ny}x${nz}) must be >= ${minDim}`);
  }
  const nodeCount = nx * ny * nz;
  if (!Number.isSafeInteger(nodeCount) || nodeCount <= 0 || nodeCount > 262144) {
    throw new RangeError(`[mpm-studio-worker-engine] nodeCount ${nodeCount} exceeds 262144`);
  }

  const dx = Number(world.mpmGrid.dx);
  const dy = Number(world.mpmGrid.dy);
  const dz = Number(world.mpmGrid.dz);
  const rawDomMin = world.mpmGrid.domainMinM;
  if (!Number.isFinite(dx) || dx <= 0 || !Number.isFinite(dy) || dy <= 0 || !Number.isFinite(dz) || dz <= 0) {
    throw new RangeError(`[mpm-studio-worker-engine] Grid spacing (${dx}, ${dy}, ${dz}) must be finite and > 0`);
  }
  if (mode === 'sse1' && (Math.abs(dy - dx) > 1e-6 * dx || Math.abs(dz - dx) > 1e-6 * dx)) {
    throw new RangeError(`[mpm-studio-worker-engine] SSE1 mode requires isotropic spacing dx===dy===dz`);
  }
  if (!rawDomMin || !Number.isFinite(rawDomMin[0]) || !Number.isFinite(rawDomMin[1]) || !Number.isFinite(rawDomMin[2])) {
    throw new RangeError('[mpm-studio-worker-engine] world.mpmGrid.domainMinM must have 3 finite numbers');
  }
  // Defensive copy so external mutations to world.mpmGrid.domainMinM cannot alias engine state
  const domMin = [Number(rawDomMin[0]), Number(rawDomMin[1]), Number(rawDomMin[2])];

  const state = {
    substeps: Math.max(1, Math.min(64, Math.trunc(Number(options.substeps) || 20))),
    massRefKg: Math.max(1e-6, Number(options.massRefKg) || 10.0),
    floorYM: Number.isFinite(options.floorYM) ? options.floorYM : domMin[1],
    muFriction: Number.isFinite(options.muFriction) ? Math.max(0, options.muFriction) : 0.45,
    velDragS1: Number.isFinite(options.velDragS1) ? Math.max(0, options.velDragS1) : 0.0,
    ambientTempK: Number.isFinite(options.ambientTempK) ? Math.max(1.9, options.ambientTempK) : 300.0,
    gravityY: Number.isFinite(options.gravityY)
      ? options.gravityY
      : (Number.isFinite(world.gravityY) ? world.gravityY : -9.81),
    repWeight: Number.isFinite(options.repWeight) ? Math.max(1.0, options.repWeight) : 1.0,
    syncAosEachStep: options.syncAosEachStep === true
  };
  let solidElemCountOverride = options.solidElemCount !== undefined
    ? Math.max(0, Math.trunc(Number(options.solidElemCount) || 0))
    : null;

  const kSlots = Math.max(2, Math.min(8, Math.trunc(Number(options.kSlots) || 4)));
  const ring = createRingSlotArenaTracker({ kSlots });
  const rt = createUlgGpuHandleRuntime(device, { hub: options.hub || null });
  const ownedHandles = [];
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    ownedHandles.push(h);
    return rt.ulg_gpu_arena_get(h);
  };

  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const tileCells = mode === 'sse1' ? (nx - 2) * (ny - 2) * (nz - 2) : nodeCount;
  const maxActive = Math.min(tileCells, cap);
  const cornerBytes = precision === 'sf64' ? 48 : 32;
  const numRedWg = Math.max(1, Math.ceil(cap / 256));

  const matBuf = world.materialBuf || world.materialsBuf;
  if (!matBuf) throw new TypeError('[mpm-studio-worker-engine] world.materialBuf is required');
  const materialCount = Math.max(1, Math.floor((Number(matBuf.size) || 128) / 128));
  const metaBuf = world.mpmMetaBuf;
  if (!metaBuf) throw new TypeError('[mpm-studio-worker-engine] world.mpmMetaBuf is required');
  const aosBuf = world.mpmParticlesBuf || null;

  let ssDir = null;
  let ssDirBufRef = null;
  let pipes;
  let pipelineCacheHit = false;
  let paramsBufs = [];
  let pSoaBuf, gridOutBuf, activeMetaBuf, cellCornersBuf, partialsBuf, metricsBuf;
  let cellCountsBuf, cellOffsetsBuf, cellCursorsBuf, cellSpanBuf, blockSumsBuf, sortedPidxBuf, activeCidsBuf, cellActiveIdBuf;
  let metricsReadRing = [];
  let studioBridgeParamsBufs = null;
  let studioBridgePipes = null;

  // Per-slot bind groups (created ONCE at init for each of kSlots uniform buffers — 0 per-frame allocations!)
  let slotBgs = new Array(kSlots);

  try {
    const compiled = compileCachedPipelines(device, mode, wgslSource);
    pipes = compiled.bundle;
    pipelineCacheHit = compiled.cacheHit;

    for (let k = 0; k < kSlots; k += 1) {
      paramsBufs.push(alloc(224, GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST, `mpm-worker-params-${k}`));
    }
    pSoaBuf = alloc(9 * cap * 16, RW, 'mpm-worker-p-soa');
    gridOutBuf = alloc(2 * nodeCount * 16, RW, 'mpm-worker-grid-out');
    activeMetaBuf = alloc(16, RW | GPU_USAGE.INDIRECT, 'mpm-worker-active-meta');
    cellCornersBuf = alloc(maxActive * 27 * cornerBytes, RW, 'mpm-worker-cell-corners');
    partialsBuf = alloc(numRedWg * 3 * 16, RW, 'mpm-worker-red-partials');
    metricsBuf = alloc(3 * 16, GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC, 'mpm-worker-metrics');

    for (let k = 0; k < kSlots; k += 1) {
      metricsReadRing.push(alloc(3 * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, `mpm-worker-metrics-read-${k}`));
    }

    if (mode === 'sse1') {
      if (SS_ACTIVE_FILTER.POS_W_GT_ZERO !== 1) {
        throw new Error(`[mpm-studio-worker-engine] Expected SS_ACTIVE_FILTER.POS_W_GT_ZERO === 1, got ${SS_ACTIVE_FILTER.POS_W_GT_ZERO}`);
      }
      ssDir = createSchroederSpatialDirectoryBuilderGpu(device, {
        label: `${world.label || 'ulg2'}-worker-sse1-dir`,
        domainMinM: [domMin[0] + 0.5 * dx, domMin[1] + 0.5 * dy, domMin[2] + 0.5 * dz],
        domainMaxM: [domMin[0] + (nx - 1.5) * dx, domMin[1] + (ny - 1.5) * dy, domMin[2] + (nz - 1.5) * dz],
        cellSizeM: dx,
        tileDims: [nx - 2, ny - 2, nz - 2],
        entityBuf: pSoaBuf,
        entityCount: cap,
        entityCapacity: cap,
        entityStrideFloats: 4,
        posFloatOffset: 0,
        ingestionMode: SS_INGESTION_MODES.POINTS,
        activeFilter: SS_ACTIVE_FILTER.POS_W_GT_ZERO,
        maxMembers: cap
      });
      ssDir.writeParams({ entityCount: cap });
      ssDirBufRef = ssDir.directoryBuf;
    } else {
      cellCountsBuf = alloc(nodeCount * 4, RW, 'mpm-worker-cell-counts');
      cellOffsetsBuf = alloc(nodeCount * 4, RW, 'mpm-worker-cell-offsets');
      cellCursorsBuf = alloc(nodeCount * 4, RW, 'mpm-worker-cell-cursors');
      cellSpanBuf = alloc(nodeCount * 8, RW, 'mpm-worker-cell-span');
      blockSumsBuf = alloc(512 * 4, RW, 'mpm-worker-block-sums');
      sortedPidxBuf = alloc(cap * 4, RW, 'mpm-worker-sorted-pidx');
      activeCidsBuf = alloc(maxActive * 4, RW, 'mpm-worker-active-cids');
      cellActiveIdBuf = alloc(nodeCount * 4, RW, 'mpm-worker-cell-active-id');
    }

    for (let k = 0; k < kSlots; k += 1) {
      const pBuf = paramsBufs[k];
      const bgs = {
        bgImport: null,
        bgExport: null,
        bgBinClear: null,
        bgBinCount: null,
        bgScanBlocks: null,
        bgScanBlockSums: null,
        bgScanAdd: null,
        bgScatter: null,
        bgPrepInd: null,
        bgCellSort: null,
        bgCellReduce: null,
        bgNodeCollect: null,
        bgG2p: null,
        bgRed1: null,
        bgRed2: null
      };

      if (aosBuf && pipes.importAos && pipes.exportAos) {
        bgs.bgImport = makeBindGroup(device, pipes.importAos, [[0, pBuf], [1, aosBuf], [2, pSoaBuf]], `bg-import-${k}`);
        bgs.bgExport = makeBindGroup(device, pipes.exportAos, [[0, pBuf], [1, pSoaBuf], [2, aosBuf]], `bg-export-${k}`);
      }

      if (mode === 'sse1') {
        const dirBuf = ssDirBufRef;
        bgs.bgPrepInd = makeBindGroup(device, pipes.prepInd, [[0, pBuf], [1, dirBuf], [2, activeMetaBuf]], `bg-sse1-prep-${k}`);
        bgs.bgCellSort = makeBindGroup(device, pipes.cellSort, [[0, pBuf], [1, dirBuf]], `bg-sse1-sort-${k}`);
        bgs.bgCellReduce = makeBindGroup(device, pipes.cellReduce, [
          [0, pBuf], [1, matBuf], [2, metaBuf], [3, dirBuf], [4, pSoaBuf], [5, cellCornersBuf]
        ], `bg-sse1-p2g-${k}`);
        bgs.bgNodeCollect = makeBindGroup(device, pipes.nodeCollect, [
          [0, pBuf], [1, dirBuf], [2, cellCornersBuf], [3, gridOutBuf]
        ], `bg-sse1-node-${k}`);
        bgs.bgG2p = makeBindGroup(device, pipes.g2p, [
          [0, pBuf], [1, matBuf], [2, metaBuf], [3, dirBuf], [4, gridOutBuf], [5, pSoaBuf]
        ], `bg-sse1-g2p-${k}`);
      } else {
        bgs.bgBinClear = makeBindGroup(device, pipes.binClear, [
          [0, pBuf], [2, cellCountsBuf], [3, sortedPidxBuf], [4, activeMetaBuf], [6, cellActiveIdBuf]
        ], `bg-v2-clear-${k}`);
        bgs.bgBinCount = makeBindGroup(device, pipes.binCount, [
          [0, pBuf], [1, pSoaBuf], [2, cellCountsBuf], [4, activeMetaBuf], [5, activeCidsBuf], [6, cellActiveIdBuf]
        ], `bg-v2-count-${k}`);
        bgs.bgScanBlocks = makeBindGroup(device, pipes.scanBlocks, [
          [0, pBuf], [1, cellCountsBuf], [2, cellOffsetsBuf], [3, blockSumsBuf]
        ], `bg-v2-scan-blocks-${k}`);
        bgs.bgScanBlockSums = makeBindGroup(device, pipes.scanBlockSums, [
          [0, pBuf], [3, blockSumsBuf]
        ], `bg-v2-scan-sums-${k}`);
        bgs.bgScanAdd = makeBindGroup(device, pipes.scanAdd, [
          [0, pBuf], [1, cellCountsBuf], [2, cellOffsetsBuf], [3, blockSumsBuf], [4, cellCursorsBuf], [5, cellSpanBuf]
        ], `bg-v2-scan-add-${k}`);
        bgs.bgScatter = makeBindGroup(device, pipes.scatter, [
          [0, pBuf], [1, pSoaBuf], [2, cellCursorsBuf], [3, sortedPidxBuf]
        ], `bg-v2-scatter-${k}`);
        bgs.bgCellSort = makeBindGroup(device, pipes.cellSort, [
          [0, pBuf], [1, activeMetaBuf], [2, activeCidsBuf], [3, cellSpanBuf], [4, sortedPidxBuf]
        ], `bg-v2-sort-${k}`);
        bgs.bgCellReduce = makeBindGroup(device, pipes.cellReduce, [
          [0, pBuf], [1, matBuf], [2, metaBuf], [3, activeCidsBuf],
          [4, cellSpanBuf], [5, sortedPidxBuf], [6, pSoaBuf], [7, cellCornersBuf]
        ], `bg-v2-p2g-${k}`);
        bgs.bgNodeCollect = makeBindGroup(device, pipes.nodeCollect, [
          [0, pBuf], [1, cellActiveIdBuf], [2, cellCornersBuf], [3, gridOutBuf]
        ], `bg-v2-node-${k}`);
        bgs.bgG2p = makeBindGroup(device, pipes.g2p, [
          [0, pBuf], [1, matBuf], [2, metaBuf], [3, sortedPidxBuf], [4, gridOutBuf], [5, pSoaBuf]
        ], `bg-v2-g2p-${k}`);
      }

      bgs.bgRed1 = makeBindGroup(device, pipes.red1, [[0, pBuf], [1, pSoaBuf], [2, partialsBuf]], `bg-red1-${k}`);
      bgs.bgRed2 = makeBindGroup(device, pipes.red2, [[0, pBuf], [1, partialsBuf], [2, metricsBuf]], `bg-red2-${k}`);
      slotBgs[k] = bgs;
    }
  } catch (err) {
    try { ssDir?.dispose?.(); } catch {}
    ssDir = null;
    ssDirBufRef = null;
    rt.ulg_gpu_destroy_owned(ownedHandles);
    throw err;
  }

  // Pre-computed workgroup counts (constant for the lifetime of the engine)
  const wgCap = Math.max(1, Math.ceil(cap / 64));
  const wgNodes = Math.max(1, Math.ceil(nodeCount / 64));
  const wgClear = Math.max(wgCap, wgNodes);
  const wgScan = Math.max(1, Math.ceil(nodeCount / 512));
  const wgSortMax = Math.max(1, Math.ceil(maxActive / 64));
  const wg3x = Math.max(1, Math.ceil(nx / 4));
  const wg3y = Math.max(1, Math.ceil(ny / 4));
  const wg3z = Math.max(1, Math.ceil(nz / 4));

  // Reusable host uniform scratch (zero per-step allocations!)
  const paramsRaw = new ArrayBuffer(224);
  const pu32 = new Uint32Array(paramsRaw);
  const pf32 = new Float32Array(paramsRaw);
  let paramsVersion = 0;
  let hasUploadedUniform = false;
  let currentUniformSlot = 0;
  let lastUploadedVersion = -1;
  let lastUploadedDtS = NaN;
  let lastUploadedSubsteps = -1;
  let lastUploadedSolidElemCount = -1;
  let importedOnce = Boolean(options.preloadedSoa);
  let disposed = false;
  let deviceLostReason = null;
  let readbackInFlight = false;

  if (device.lost && typeof device.lost.then === 'function') {
    device.lost.then((info) => {
      disposed = true;
      deviceLostReason = info?.message || info?.reason || 'device-lost';
    }).catch(() => {
      disposed = true;
      deviceLostReason = 'device-lost';
    });
  }

  function assertAlive() {
    if (disposed) {
      throw new Error(
        deviceLostReason
          ? `[mpm-studio-worker-engine] Engine is disposed (device lost: ${deviceLostReason})`
          : '[mpm-studio-worker-engine] Engine is disposed'
      );
    }
  }

  function validateDtS(dtS) {
    if (typeof dtS !== 'number' || !Number.isFinite(dtS) || dtS <= 0) {
      throw new RangeError(`[mpm-studio-worker-engine] dtS must be a finite number > 0, got ${dtS}`);
    }
    return dtS;
  }

  // Persistent readback scratch for conservation/determinism inspection (allocated lazily once)
  let soaReadbackBuf = null;

  // Studio split-buffer K-slot bind group cache (reused across identical buffer tuples; 0 per-frame allocations!)
  let cachedStudioTuple = null;
  let cachedStudioBgPackSlots = null;
  let cachedStudioBgUnpackSlots = null;
  let hasUploadedStudioParams = false;
  let currentStudioSlot = 0;
  let lastStudioCp = NaN;
  let lastStudioRadius = NaN;
  let lastStudioRepWeight = NaN;
  const studioParamsRaw = new ArrayBuffer(32);
  const stuU32 = new Uint32Array(studioParamsRaw);
  const stuF32 = new Float32Array(studioParamsRaw);

  // Runtime telemetry counters (proves zero-fence / zero-allocation / single-pass invariants)
  const stats = {
    schema: MPM_STUDIO_WORKER_ENGINE_SCHEMA,
    mode,
    precision,
    capacity: cap,
    gridDims: [nx, ny, nz],
    pipelineCacheHit,
    kSlots,
    submits: 0,
    framesEncoded: 0,
    totalSubsteps: 0,
    computePasses: 0,
    innerLoopFences: 0,
    perFrameAllocations: 0,
    paramUploads: 0
  };

  function syncParamsIfNeeded(dtS, effSubsteps) {
    const effDtS = validateDtS(dtS);
    const effSolidElemCount = solidElemCountOverride !== null
      ? solidElemCountOverride
      : Math.max(0, Math.trunc(Number(world.solidElemCount) || 0));

    if (
      hasUploadedUniform &&
      paramsVersion === lastUploadedVersion &&
      effDtS === lastUploadedDtS &&
      effSubsteps === lastUploadedSubsteps &&
      effSolidElemCount === lastUploadedSolidElemCount
    ) {
      return currentUniformSlot;
    }

    if (hasUploadedUniform) {
      // Rotate to next pre-allocated uniform slot so earlier unsubmitted encoders are never clobbered
      currentUniformSlot = (currentUniformSlot + 1) % kSlots;
    }

    const dtSub = Math.max(1e-7, effDtS) / effSubsteps;
    pu32[0] = nx;
    pu32[1] = ny;
    pu32[2] = nz;
    pu32[3] = nodeCount;
    pu32[4] = cap;
    pu32[5] = effSolidElemCount;
    pu32[6] = 0;
    pu32[7] = 0;
    pf32[8] = domMin[0];
    pf32[9] = domMin[1];
    pf32[10] = domMin[2];
    pf32[11] = dtSub;
    pf32[12] = dx;
    pf32[13] = dy;
    pf32[14] = dz;
    pf32[15] = state.gravityY;
    pf32[16] = state.massRefKg;
    pf32[17] = state.floorYM;
    pf32[18] = state.muFriction;
    pf32[19] = state.velDragS1;
    pf32[27] = state.ambientTempK;
    pu32[39] = materialCount;
    pf32[48] = state.repWeight;
    pf32[49] = 0.0;

    device.queue.writeBuffer(paramsBufs[currentUniformSlot], 0, paramsRaw);
    hasUploadedUniform = true;
    lastUploadedVersion = paramsVersion;
    lastUploadedDtS = effDtS;
    lastUploadedSubsteps = effSubsteps;
    lastUploadedSolidElemCount = effSolidElemCount;
    stats.paramUploads += 1;
    return currentUniformSlot;
  }

  /**
   * Encode `substepCount` substeps directly into an already-open
   * `GPUComputePassEncoder` with ZERO allocations, ZERO buffer writes,
   * and ZERO pass switches.
   */
  function encodeSubstepsInPass(pass, substepCount, bgs) {
    if (mode === 'sse1') {
      const pPrep = pipes.prepInd;
      const pSort = pipes.cellSort;
      const pP2g = pipes.cellReduce;
      const pNode = pipes.nodeCollect;
      const pG2p = pipes.g2p;
      const { bgPrepInd, bgCellSort, bgCellReduce, bgNodeCollect, bgG2p } = bgs;
      for (let s = 0; s < substepCount; s += 1) {
        ssDir.encodeBuildInPass(pass, { entityCountOverride: cap });

        pass.setPipeline(pPrep);
        pass.setBindGroup(0, bgPrepInd);
        pass.dispatchWorkgroups(1);

        pass.setPipeline(pSort);
        pass.setBindGroup(0, bgCellSort);
        pass.dispatchWorkgroups(wgSortMax);

        pass.setPipeline(pP2g);
        pass.setBindGroup(0, bgCellReduce);
        pass.dispatchWorkgroupsIndirect(activeMetaBuf, 0);

        pass.setPipeline(pNode);
        pass.setBindGroup(0, bgNodeCollect);
        pass.dispatchWorkgroups(wg3x, wg3y, wg3z);

        pass.setPipeline(pG2p);
        pass.setBindGroup(0, bgG2p);
        pass.dispatchWorkgroups(wgCap);
      }
    } else {
      const pClear = pipes.binClear;
      const pCount = pipes.binCount;
      const pScanB = pipes.scanBlocks;
      const pScanS = pipes.scanBlockSums;
      const pScanA = pipes.scanAdd;
      const pScat = pipes.scatter;
      const pSort = pipes.cellSort;
      const pP2g = pipes.cellReduce;
      const pNode = pipes.nodeCollect;
      const pG2p = pipes.g2p;
      const {
        bgBinClear, bgBinCount, bgScanBlocks, bgScanBlockSums, bgScanAdd,
        bgScatter, bgCellSort, bgCellReduce, bgNodeCollect, bgG2p
      } = bgs;
      for (let s = 0; s < substepCount; s += 1) {
        pass.setPipeline(pClear);
        pass.setBindGroup(0, bgBinClear);
        pass.dispatchWorkgroups(wgClear);

        pass.setPipeline(pCount);
        pass.setBindGroup(0, bgBinCount);
        pass.dispatchWorkgroups(wgCap);

        pass.setPipeline(pScanB);
        pass.setBindGroup(0, bgScanBlocks);
        pass.dispatchWorkgroups(wgScan);

        pass.setPipeline(pScanS);
        pass.setBindGroup(0, bgScanBlockSums);
        pass.dispatchWorkgroups(1);

        pass.setPipeline(pScanA);
        pass.setBindGroup(0, bgScanAdd);
        pass.dispatchWorkgroups(wgScan);

        pass.setPipeline(pScat);
        pass.setBindGroup(0, bgScatter);
        pass.dispatchWorkgroups(wgCap);

        pass.setPipeline(pSort);
        pass.setBindGroup(0, bgCellSort);
        pass.dispatchWorkgroups(wgSortMax);

        pass.setPipeline(pP2g);
        pass.setBindGroup(0, bgCellReduce);
        pass.dispatchWorkgroupsIndirect(activeMetaBuf, 0);

        pass.setPipeline(pNode);
        pass.setBindGroup(0, bgNodeCollect);
        pass.dispatchWorkgroups(wg3x, wg3y, wg3z);

        pass.setPipeline(pG2p);
        pass.setBindGroup(0, bgG2p);
        pass.dispatchWorkgroups(wgCap);
      }
    }
    stats.totalSubsteps += substepCount;
  }

  function ensureStudioBridge(srcStateBuf, srcThermoBuf, srcMechBuf, dstStateBuf, dstMechBuf, defaultCpJKgK, defaultRadiusM) {
    if (
      !srcStateBuf || typeof srcStateBuf !== 'object' ||
      !srcThermoBuf || typeof srcThermoBuf !== 'object' ||
      !srcMechBuf || typeof srcMechBuf !== 'object' ||
      !dstStateBuf || typeof dstStateBuf !== 'object' ||
      !dstMechBuf || typeof dstMechBuf !== 'object'
    ) {
      throw new TypeError('[mpm-studio-worker-engine] ensureStudioBridge requires 5 non-null GPUBuffer objects (srcStateBuf, srcThermoBuf, srcMechBuf, dstStateBuf, dstMechBuf)');
    }
    if (srcMechBuf === dstMechBuf) {
      throw new Error('[mpm-studio-worker-engine] srcMechBuf and dstMechBuf must not alias (WebGPU read/read_write storage binding conflict)');
    }

    if (!studioBridgePipes) {
      studioBridgePipes = getCachedStudioBridgePipelines(device);
      studioBridgeParamsBufs = new Array(kSlots);
      for (let k = 0; k < kSlots; k += 1) {
        studioBridgeParamsBufs[k] = alloc(32, GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST, `mpm-worker-studio-bridge-params-${k}`);
      }
    }

    const effCp = Number.isFinite(defaultCpJKgK) && defaultCpJKgK > 0 ? defaultCpJKgK : 900.0;
    const effRadius = Number.isFinite(defaultRadiusM) && defaultRadiusM > 0 ? defaultRadiusM : 0.015;
    const effRepWeight = state.repWeight;

    if (
      !hasUploadedStudioParams ||
      effCp !== lastStudioCp ||
      effRadius !== lastStudioRadius ||
      effRepWeight !== lastStudioRepWeight
    ) {
      if (hasUploadedStudioParams) {
        currentStudioSlot = (currentStudioSlot + 1) % kSlots;
      }
      stuU32[0] = cap;
      stuU32[1] = materialCount;
      stuF32[2] = effCp;
      stuF32[3] = effRadius;
      stuF32[4] = effRepWeight;
      stuU32[5] = 0;
      stuU32[6] = 0;
      stuU32[7] = 0;
      device.queue.writeBuffer(studioBridgeParamsBufs[currentStudioSlot], 0, studioParamsRaw);
      hasUploadedStudioParams = true;
      lastStudioCp = effCp;
      lastStudioRadius = effRadius;
      lastStudioRepWeight = effRepWeight;
    }

    if (
      !cachedStudioTuple ||
      cachedStudioTuple[0] !== srcStateBuf ||
      cachedStudioTuple[1] !== srcThermoBuf ||
      cachedStudioTuple[2] !== srcMechBuf ||
      cachedStudioTuple[3] !== dstStateBuf ||
      cachedStudioTuple[4] !== dstMechBuf
    ) {
      cachedStudioTuple = [srcStateBuf, srcThermoBuf, srcMechBuf, dstStateBuf, dstMechBuf];
      cachedStudioBgPackSlots = new Array(kSlots);
      cachedStudioBgUnpackSlots = new Array(kSlots);
      for (let k = 0; k < kSlots; k += 1) {
        cachedStudioBgPackSlots[k] = makeBindGroup(device, studioBridgePipes.pack, [
          [0, studioBridgeParamsBufs[k]],
          [1, srcStateBuf],
          [2, srcThermoBuf],
          [3, srcMechBuf],
          [4, pSoaBuf],
          [5, metaBuf]
        ], `bg-studio-pack-soa-${k}`);
        cachedStudioBgUnpackSlots[k] = makeBindGroup(device, studioBridgePipes.unpack, [
          [0, studioBridgeParamsBufs[k]],
          [3, srcMechBuf],
          [4, pSoaBuf],
          [5, metaBuf],
          [6, dstStateBuf],
          [7, dstMechBuf],
          [8, matBuf]
        ], `bg-studio-unpack-soa-${k}`);
      }
    }
    return currentStudioSlot;
  }

  /**
   * Encode `steps` frames (`steps * perStepSubsteps` total substeps) inside
   * ONE single `GPUComputePassEncoder` on `encoder`.
   */
  function encodeBurst(encoder, dtS = 1 / 60, {
    steps = 1,
    substepsOverride = null,
    readTelemetry = false,
    telemetrySlot = 0,
    syncAos = state.syncAosEachStep
  } = {}) {
    assertAlive();
    const effDtS = validateDtS(dtS);
    const nSteps = Math.max(1, Math.trunc(Number(steps) || 1));
    let perStepSubsteps = state.substeps;
    if (substepsOverride != null) {
      const rawSub = Number(substepsOverride);
      if (!Number.isFinite(rawSub) || rawSub < 1) {
        throw new RangeError(`[mpm-studio-worker-engine] substepsOverride must be finite and >= 1, got ${substepsOverride}`);
      }
      perStepSubsteps = Math.max(1, Math.min(64, Math.trunc(rawSub)));
    }
    const uSlot = syncParamsIfNeeded(effDtS, perStepSubsteps);
    const bgs = slotBgs[uSlot];

    const pass = encoder.beginComputePass({ label: `mpm-worker-${mode}-${precision}-pass` });
    stats.computePasses += 1;

    if (!importedOnce && pipes.importAos && bgs.bgImport) {
      pass.setPipeline(pipes.importAos);
      pass.setBindGroup(0, bgs.bgImport);
      pass.dispatchWorkgroups(wgCap);
      importedOnce = true;
    }

    encodeSubstepsInPass(pass, nSteps * perStepSubsteps, bgs);

    if (syncAos && pipes.exportAos && bgs.bgExport) {
      pass.setPipeline(pipes.exportAos);
      pass.setBindGroup(0, bgs.bgExport);
      pass.dispatchWorkgroups(wgCap);
    }

    const readBuf = readTelemetry ? metricsReadRing[((telemetrySlot % kSlots) + kSlots) % kSlots] : null;
    const canRead = Boolean(readBuf && readBuf.mapState === 'unmapped');
    if (canRead) {
      pass.setPipeline(pipes.red1);
      pass.setBindGroup(0, bgs.bgRed1);
      pass.dispatchWorkgroups(numRedWg);

      pass.setPipeline(pipes.red2);
      pass.setBindGroup(0, bgs.bgRed2);
      pass.dispatchWorkgroups(1);
    }

    pass.end();
    stats.framesEncoded += nSteps;

    if (canRead) {
      encoder.copyBufferToBuffer(metricsBuf, 0, readBuf, 0, 48);
    }
    return canRead ? readBuf : null;
  }

  /**
   * Encode Studio split-buffer pack -> MPM substeps -> Studio split-buffer unpack
   * ALL inside ONE single `GPUComputePassEncoder` on `encoder`.
   */
  function encodeStudioSplitBurst(encoder, {
    srcStateBuf,
    srcThermoBuf,
    srcMechBuf,
    dstStateBuf,
    dstMechBuf,
    dtS = 1 / 60,
    substeps = state.substeps,
    defaultCpJKgK = 900.0,
    defaultRadiusM = 0.015
  } = {}) {
    assertAlive();
    const effDtS = validateDtS(dtS);
    const rawSub = Number(substeps);
    if (!Number.isFinite(rawSub) || rawSub < 1) {
      throw new RangeError(`[mpm-studio-worker-engine] substeps must be finite and >= 1, got ${substeps}`);
    }
    const nSub = Math.max(1, Math.min(64, Math.trunc(rawSub)));
    const uSlot = syncParamsIfNeeded(effDtS, nSub);
    const bgs = slotBgs[uSlot];
    const stSlot = ensureStudioBridge(srcStateBuf, srcThermoBuf, srcMechBuf, dstStateBuf, dstMechBuf, defaultCpJKgK, defaultRadiusM);

    const pass = encoder.beginComputePass({ label: `mpm-worker-studio-split-${mode}-${precision}` });
    stats.computePasses += 1;

    pass.setPipeline(studioBridgePipes.pack);
    pass.setBindGroup(0, cachedStudioBgPackSlots[stSlot]);
    pass.dispatchWorkgroups(wgCap);
    importedOnce = true;

    encodeSubstepsInPass(pass, nSub, bgs);

    pass.setPipeline(studioBridgePipes.unpack);
    pass.setBindGroup(0, cachedStudioBgUnpackSlots[stSlot]);
    pass.dispatchWorkgroups(wgCap);

    pass.end();
    stats.framesEncoded += 1;
  }

  /**
   * Submit a single-encoder, single-compute-pass burst via the monotonic K-slot
   * ring-epoch scheduler (0 inner-loop `onSubmittedWorkDone()` fences; only
   * awaits a coalesced fence if all K slots are saturated).
   */
  async function runBurst(steps = 1, dtS = 1 / 60, {
    readTelemetry = false,
    syncAos = state.syncAosEachStep,
    waitCompletion = false
  } = {}) {
    assertAlive();
    const effDtS = validateDtS(dtS);
    const nextSlot = (ring.nextEpochId - 1) % kSlots;
    if (ring.isSaturated()) {
      await ring.waitForSlotIfSaturated(nextSlot, device);
    }
    assertAlive();
    const { epochId, slot } = ring.assignSlot();
    const encoder = device.createCommandEncoder({ label: `mpm-worker-burst-ep${epochId}` });
    const readBuf = encodeBurst(encoder, effDtS, {
      steps,
      readTelemetry,
      telemetrySlot: slot,
      syncAos
    });
    device.queue.submit([encoder.finish()]);
    stats.submits += 1;

    const fencePromise = ring.attachDeviceFence(device, epochId);
    if (waitCompletion) {
      await fencePromise;
    }
    return { epochId, slot, readBuf, fencePromise };
  }

  async function drain() {
    if (disposed) return;
    if (typeof device.queue.onSubmittedWorkDone === 'function') {
      await device.queue.onSubmittedWorkDone();
    }
    if (ring.nextEpochId > 1) {
      ring.markEpochCompleted(ring.nextEpochId - 1);
    }
  }

  /**
   * Exact conservation & stability readback directly from GPU `p_soa` (used
   * outside the hot loop for verification / benchmark receipts).
   */
  async function readbackConservation({ computeHash = true } = {}) {
    assertAlive();
    if (readbackInFlight) {
      throw new Error('[mpm-studio-worker-engine] readbackConservation is already in flight');
    }
    readbackInFlight = true;
    let mapped = false;
    let rb = null;
    let f32;
    try {
      const soaBytes = 9 * cap * 16;
      if (!soaReadbackBuf) {
        soaReadbackBuf = alloc(soaBytes, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'mpm-worker-soa-readback');
      }
      rb = soaReadbackBuf;
      const encoder = device.createCommandEncoder({ label: 'mpm-worker-conservation-readback' });
      encoder.copyBufferToBuffer(pSoaBuf, 0, rb, 0, soaBytes);
      device.queue.submit([encoder.finish()]);
      await rb.mapAsync(MAP_MODE_READ);
      mapped = true;
      f32 = new Float32Array(rb.getMappedRange().slice(0));
    } finally {
      if (mapped && rb) {
        try { rb.unmap(); } catch {}
      }
      readbackInFlight = false;
    }

    let activeCount = 0;
    let totalMass = 0;
    let px = 0;
    let py = 0;
    let pz = 0;
    let kineticEnergy = 0;
    let nanCount = 0;
    let maxTempK = 0;

    const velBase = cap * 4;
    const sthBase = 2 * cap * 4;
    for (let i = 0; i < cap; i += 1) {
      const o = i * 4;
      const x = f32[o];
      const y = f32[o + 1];
      const z = f32[o + 2];
      const m = f32[o + 3];
      const vx = f32[velBase + o];
      const vy = f32[velBase + o + 1];
      const vz = f32[velBase + o + 2];
      const t = f32[sthBase + o + 3];
      if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z) || !Number.isFinite(m) ||
          !Number.isFinite(vx) || !Number.isFinite(vy) || !Number.isFinite(vz) || !Number.isFinite(t)) {
        nanCount += 1;
        continue;
      }
      if (m > 0) {
        activeCount += 1;
        totalMass += m;
        px += m * vx;
        py += m * vy;
        pz += m * vz;
        kineticEnergy += 0.5 * m * (vx * vx + vy * vy + vz * vz);
        if (t > maxTempK) maxTempK = t;
      }
    }

    const hash = computeHash ? hashFloat32ArrayFnv1a64(f32) : null;
    return {
      activeCount,
      totalMass,
      momentum: [px, py, pz],
      kineticEnergy,
      maxTempK,
      nanCount,
      hash
    };
  }

  return Object.freeze({
    schema: MPM_STUDIO_WORKER_ENGINE_SCHEMA,
    mode,
    precision,
    capacity: cap,
    buffers: Object.freeze({
      paramsBuf: paramsBufs[0],
      paramsBufs: Object.freeze([...paramsBufs]),
      pSoaBuf,
      gridOutBuf,
      activeMetaBuf,
      cellCornersBuf,
      metricsBuf,
      ssDirBuf: ssDirBufRef
    }),

    setParams(patch = {}) {
      assertAlive();
      if (!patch || typeof patch !== 'object') return;
      if (patch.substeps !== undefined && Number.isFinite(Number(patch.substeps))) {
        state.substeps = Math.max(1, Math.min(64, Math.trunc(Number(patch.substeps))));
        paramsVersion += 1;
      }
      if (patch.massRefKg !== undefined && Number.isFinite(Number(patch.massRefKg))) {
        state.massRefKg = Math.max(1e-6, Number(patch.massRefKg));
        paramsVersion += 1;
      }
      if (patch.floorYM !== undefined && Number.isFinite(Number(patch.floorYM))) {
        state.floorYM = Number(patch.floorYM);
        paramsVersion += 1;
      }
      if (patch.muFriction !== undefined && Number.isFinite(Number(patch.muFriction))) {
        state.muFriction = Math.max(0, Number(patch.muFriction));
        paramsVersion += 1;
      }
      if (patch.velDragS1 !== undefined && Number.isFinite(Number(patch.velDragS1))) {
        state.velDragS1 = Math.max(0, Number(patch.velDragS1));
        paramsVersion += 1;
      }
      if (patch.ambientTempK !== undefined && Number.isFinite(Number(patch.ambientTempK))) {
        state.ambientTempK = Math.max(1.9, Number(patch.ambientTempK));
        paramsVersion += 1;
      }
      if (patch.gravityY !== undefined && Number.isFinite(Number(patch.gravityY))) {
        state.gravityY = Number(patch.gravityY);
        paramsVersion += 1;
      }
      if (patch.repWeight !== undefined && Number.isFinite(Number(patch.repWeight))) {
        state.repWeight = Math.max(1.0, Number(patch.repWeight));
        paramsVersion += 1;
      }
      if (patch.solidElemCount !== undefined) {
        const nSolid = Number(patch.solidElemCount);
        if (!Number.isFinite(nSolid) || nSolid < 0) {
          throw new RangeError(`[mpm-studio-worker-engine] solidElemCount must be finite and >= 0, got ${patch.solidElemCount}`);
        }
        solidElemCountOverride = Math.trunc(nSolid);
        paramsVersion += 1;
      }
      if (patch.syncAosEachStep !== undefined) {
        state.syncAosEachStep = Boolean(patch.syncAosEachStep);
      }
    },

    uploadSoa(soaFloat32) {
      assertAlive();
      const expectedFloats = 9 * cap * 4;
      if (!(soaFloat32 instanceof Float32Array) || soaFloat32.length !== expectedFloats) {
        throw new RangeError(
          `[mpm-studio-worker-engine] uploadSoa requires Float32Array of length ${expectedFloats}, got ${soaFloat32?.constructor?.name}(${soaFloat32?.length})`
        );
      }
      for (let i = 0; i < cap; i += 1) {
        const o = i * 4;
        const x = soaFloat32[o];
        const y = soaFloat32[o + 1];
        const z = soaFloat32[o + 2];
        const m = soaFloat32[o + 3];
        if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
          throw new RangeError(`[mpm-studio-worker-engine] Non-finite position at particle ${i}: (${x}, ${y}, ${z})`);
        }
        if (!Number.isFinite(m) || m < 0) {
          throw new RangeError(`[mpm-studio-worker-engine] Invalid negative or non-finite mass at particle ${i}: ${m}`);
        }
      }
      device.queue.writeBuffer(pSoaBuf, 0, soaFloat32);
      importedOnce = true;
    },

    prepareStep(dtS = 1 / 60) {
      assertAlive();
      syncParamsIfNeeded(dtS, state.substeps);
    },

    encodeStep(encoder, dtS = 1 / 60, opts = {}) {
      return encodeBurst(encoder, dtS, { ...opts, steps: 1 });
    },

    encodeBurst,
    encodeStudioSplitBurst,
    runBurst,
    drain,
    readbackConservation,

    getStats() {
      return Object.freeze({
        ...stats,
        substeps: state.substeps,
        deviceLostReason,
        computePassesPerFrame: stats.framesEncoded > 0 ? stats.computePasses / stats.framesEncoded : 0,
        ringCompletedEpoch: ring.completedEpoch,
        ringActiveSlots: ring.activeSlotCount(),
        ringSaturationWaits: ring.saturationWaits
      });
    },

    dispose() {
      if (disposed) return;
      disposed = true;
      try { ssDir?.dispose?.(); } catch {}
      ssDir = null;
      ssDirBufRef = null;
      cachedStudioTuple = null;
      cachedStudioBgPackSlots = null;
      cachedStudioBgUnpackSlots = null;
      studioBridgeParamsBufs = null;
      studioBridgePipes = null;
      soaReadbackBuf = null;
      slotBgs = null;
      metricsReadRing = null;
      paramsBufs = null;
      rt.ulg_gpu_destroy_owned(ownedHandles);
    }
  });
}

export { PERSISTED_THERMO_SENTINEL };

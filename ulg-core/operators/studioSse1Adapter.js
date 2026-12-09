/**
 * @file studioSse1Adapter.js
 * @brief ULG 2.0 Opt-In Studio Mechanics Worker -> Canonical Eshkol SSE1/SST1
 *        MLS-MPM Engine Adapter (Step 3 — Pro Audit Hardened: C3, C4, H4, H5, H6).
 *
 * Bridges Studio's split GPU-resident particle buffer family:
 *   - sphParticleUpload.stateBuffer        (8 x f32 = 32 B / particle)
 *   - sphParticleUpload.thermoBuffer       (12 x f32 = 48 B / particle)
 *   - sphParticleUpload.identityBuffer     (1 x u32 = 4 B / particle)
 *   - mlsMpmParticleUpload.mechanicsBuffer (32 x f32 = 128 B / particle)
 *
 * directly into `createCanonicalEshkolMpmOperator` (`ironIceQuenchEshkolGpu.js`
 * ADR-0003 SSE1/SST1 + optional sparse-brick `webgpu-marching-cubes`) inside a
 * SINGLE `GPUCommandEncoder` & SINGLE `queue.submit()` with ZERO CPU particle
 * readback (`mapAsyncCount === 0`, `readbackBytes === 0`, `hostQueueFenceCount === 0`),
 * returning a `ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA` receipt that passes
 * EVERY check in `validateWorkerTier0FusedExecution`.
 *
 * Strictly DEFAULT-OFF: only invoked when `eshkolSse1Engine === true` or
 * `backend === 'eshkol-sse1'`.
 */

import {
  ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA
} from '../../ulg-gpu-abi/src/index.js';
import {
  tagWebGpuBufferDevice
} from '../../src/runtime/sph/sphGpuDeviceIdentity.js';
import {
  createCanonicalEshkolMpmOperator,
  compileEskLawModule
} from './canonicalMpmEngine.js';

export const STUDIO_ESHKOL_SSE1_ADAPTER_SCHEMA = 'ulg2.studio-eshkol-sse1-adapter.v1';
export const STUDIO_SUBMITTED_CLEANUP_SCHEMA = 'peercompute.ulg.mls-mpm-fused-submitted-cleanup-registration.v0';
const MAX_SSE1_SUBSTEPS_PER_ENCODE = 64;
const PERSISTED_THERMO_SENTINEL = 197423.0; // finite positive marker in mechanics tail [28] when SSE1 persisted T/mf/ep/dmg

const GPU_USAGE = {
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

const STUDIO_PACK_UNPACK_WGSL = /* wgsl */ `
struct AdapterParams {
  particle_count: u32,
  material_count: u32,
  default_cp_j_kgk: f32,
  default_radius_m: f32,
};

struct UnifiedMatRow {
  mech: vec4<f32>,   // [rho0, k_bulk, mu_shear, yield_pa]
  thermo: vec4<f32>, // [t_melt_k, t_boil_k, cp_solid, k_thermal]
  phase: vec4<f32>,  // [l_fus_j_kg, l_vap_j_kg, visc_pa_s, solid_flag]
  em: vec4<f32>,
  nuc: vec4<f32>,
  nuc2: vec4<f32>,
  pbr0: vec4<f32>,
  pbr1: vec4<f32>,
};

struct UnifiedMpmParticle {
  pos_m: vec4<f32>,
  vel_v0: vec4<f32>,
  f0_j: vec4<f32>,
  f1_ep: vec4<f32>,
  f2_r: vec4<f32>,
  c0_mf: vec4<f32>,
  c1_dm: vec4<f32>,
  c2_t: vec4<f32>,
};

struct UnifiedMpmMeta {
  mat_id: u32,
  body_id: u32,
  flags: u32,
  source_elem_idx: u32,
};

@group(0) @binding(0) var<uniform> ap: AdapterParams;
@group(0) @binding(1) var<storage, read> src_state: array<f32>;
@group(0) @binding(2) var<storage, read> src_thermo: array<f32>;
@group(0) @binding(3) var<storage, read> src_mech: array<f32>;
@group(0) @binding(4) var<storage, read_write> unified_p: array<UnifiedMpmParticle>;
@group(0) @binding(5) var<storage, read_write> unified_meta: array<UnifiedMpmMeta>;
@group(0) @binding(6) var<storage, read_write> dst_state: array<f32>;
@group(0) @binding(7) var<storage, read_write> dst_mech: array<f32>;
@group(0) @binding(8) var<storage, read> mat_bank: array<UnifiedMatRow>;

@compute @workgroup_size(64)
fn studio_pack_to_unified(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= ap.particle_count) { return; }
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
  let mat_u = u32(max(0.0, floor(raw_mat + 0.5))) % max(1u, ap.material_count);

  // If a prior SSE1 burst persisted evolved thermal/plastic/damage state in mechanics
  // continuation tail [28..31] (since Tier-0 preserves thermoBuffer by reference),
  // restore it cleanly so multi-burst thermal quench and plasticity never reset!
  let has_persisted = abs(src_mech[mb + 28u] - 197423.0) < 0.5;
  let temp_k = select(
    max(1.9, src_thermo[tb + 2u]),
    max(1.9, src_mech[mb + 29u]),
    has_persisted
  );
  let liq_frac = select(
    clamp(src_thermo[tb + 5u], 0.0, 1.0),
    clamp(src_mech[mb + 30u], 0.0, 1.0),
    has_persisted
  );
  let packed_ep_dmg = src_mech[mb + 31u];
  let eq_pl = select(0.0, max(0.0, floor(packed_ep_dmg) * 1e-4), has_persisted);
  let dmg = select(0.0, clamp(fract(max(0.0, packed_ep_dmg)), 0.0, 0.999), has_persisted);
  let vis_r = select(ap.default_radius_m, src_thermo[tb + 11u], src_thermo[tb + 11u] > 1e-6);

  let j_val = select(1.0, src_mech[mb + 18u], src_mech[mb + 18u] > 1e-4);
  let v0 = select(1e-6, src_mech[mb + 19u], src_mech[mb + 19u] > 1e-12);
  let pinned_flag = select(0u, 1u, src_thermo[tb + 10u] < -0.5);

  var p: UnifiedMpmParticle;
  p.pos_m = vec4<f32>(px, py, pz, mass);
  p.vel_v0 = vec4<f32>(vx, vy, vz, v0);
  p.f0_j = vec4<f32>(src_mech[mb + 0u], src_mech[mb + 1u], src_mech[mb + 2u], j_val);
  p.f1_ep = vec4<f32>(src_mech[mb + 3u], src_mech[mb + 4u], src_mech[mb + 5u], eq_pl);
  p.f2_r = vec4<f32>(src_mech[mb + 6u], src_mech[mb + 7u], src_mech[mb + 8u], vis_r);
  p.c0_mf = vec4<f32>(src_mech[mb + 9u], src_mech[mb + 10u], src_mech[mb + 11u], liq_frac);
  p.c1_dm = vec4<f32>(src_mech[mb + 12u], src_mech[mb + 13u], src_mech[mb + 14u], dmg);
  p.c2_t = vec4<f32>(src_mech[mb + 15u], src_mech[mb + 16u], src_mech[mb + 17u], temp_k);
  unified_p[i] = p;

  var m: UnifiedMpmMeta;
  m.mat_id = mat_u;
  m.body_id = 0u;
  m.flags = pinned_flag;
  m.source_elem_idx = 0xffffffffu;
  unified_meta[i] = m;
}

@compute @workgroup_size(64)
fn studio_unpack_from_unified(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= ap.particle_count) { return; }
  let sb = i * 8u;
  let mb = i * 32u;
  let p = unified_p[i];
  let m = unified_meta[i];
  let mat_idx = min(m.mat_id, max(1u, ap.material_count) - 1u);
  let row = mat_bank[mat_idx];
  let cp_mat = select(ap.default_cp_j_kgk, row.thermo.z, row.thermo.z > 1.0);
  let l_fus = max(0.0, row.phase.x);
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);

  dst_state[sb + 0u] = p.pos_m.x;
  dst_state[sb + 1u] = p.pos_m.y;
  dst_state[sb + 2u] = p.pos_m.z;
  dst_state[sb + 3u] = p.pos_m.w;
  dst_state[sb + 4u] = p.vel_v0.x;
  dst_state[sb + 5u] = p.vel_v0.y;
  dst_state[sb + 6u] = p.vel_v0.z;
  // Exact per-material specific enthalpy including Stefan latent heat of fusion
  dst_state[sb + 7u] = max(0.0, p.c2_t.w * cp_mat + melt_f * l_fus);

  // Preserve Studio mechanics tail [20..27] verbatim
  for (var k: u32 = 20u; k < 28u; k = k + 1u) {
    dst_mech[mb + k] = src_mech[mb + k];
  }
  dst_mech[mb + 0u] = p.f0_j.x;
  dst_mech[mb + 1u] = p.f0_j.y;
  dst_mech[mb + 2u] = p.f0_j.z;
  dst_mech[mb + 3u] = p.f1_ep.x;
  dst_mech[mb + 4u] = p.f1_ep.y;
  dst_mech[mb + 5u] = p.f1_ep.z;
  dst_mech[mb + 6u] = p.f2_r.x;
  dst_mech[mb + 7u] = p.f2_r.y;
  dst_mech[mb + 8u] = p.f2_r.z;
  dst_mech[mb + 9u] = p.c0_mf.x;
  dst_mech[mb + 10u] = p.c0_mf.y;
  dst_mech[mb + 11u] = p.c0_mf.z;
  dst_mech[mb + 12u] = p.c1_dm.x;
  dst_mech[mb + 13u] = p.c1_dm.y;
  dst_mech[mb + 14u] = p.c1_dm.z;
  dst_mech[mb + 15u] = p.c2_t.x;
  dst_mech[mb + 16u] = p.c2_t.y;
  dst_mech[mb + 17u] = p.c2_t.z;
  dst_mech[mb + 18u] = p.f0_j.w;
  dst_mech[mb + 19u] = p.vel_v0.w;
  // Persist evolved T, melt_f, eq_pl, dmg for seamless multi-burst continuation
  dst_mech[mb + 28u] = 197423.0;
  dst_mech[mb + 29u] = p.c2_t.w;
  dst_mech[mb + 30u] = melt_f;
  dst_mech[mb + 31u] = floor(clamp(p.f1_ep.w, 0.0, 100.0) * 1e4) + clamp(p.c1_dm.w, 0.0, 0.999);
}
`;

const devicePipelinesCache = new WeakMap();

function getAdapterPipelines(device) {
  let cached = devicePipelinesCache.get(device);
  if (cached) return cached;
  const mod = device.createShaderModule({
    label: 'ulg2-studio-sse1-adapter-wgsl',
    code: STUDIO_PACK_UNPACK_WGSL
  });
  const bgl = device.createBindGroupLayout({
    label: 'ulg2-studio-sse1-adapter-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 5, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 6, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 7, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } },
      { binding: 8, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } }
    ]
  });
  const layout = device.createPipelineLayout({ bindGroupLayouts: [bgl] });
  const packPipeline = device.createComputePipeline({
    label: 'ulg2-studio-pack-to-unified',
    layout,
    compute: { module: mod, entryPoint: 'studio_pack_to_unified' }
  });
  const unpackPipeline = device.createComputePipeline({
    label: 'ulg2-studio-unpack-from-unified',
    layout,
    compute: { module: mod, entryPoint: 'studio_unpack_from_unified' }
  });
  cached = { bgl, packPipeline, unpackPipeline };
  devicePipelinesCache.set(device, cached);
  return cached;
}

/**
 * Build a default 2-material iron-ice quench `UnifiedMatRow` bank (2 x 128B)
 * matching the EXACT ABI layout read by `eshkol_mpm_emitter.c` & `metal_bench.mm`:
 *   mech   [0..3]  = [rho0, k_bulk, mu_shear, yield_pa]
 *   thermo [4..7]  = [t_melt_k, t_boil_k, cp_solid, k_thermal]
 *   phase  [8..11] = [l_fus_j_kg, l_vap_j_kg, visc_pa_s, solid_flag]
 */
export function buildDefaultIronIceMaterialBankFloat32() {
  const arr = new Float32Array(2 * 32);
  // Row 0: Iron (Fe)
  arr[0] = 7874.0;      // mech.x = rho0 (kg/m^3)
  arr[1] = 1.70e11;     // mech.y = k_bulk (Pa)
  arr[2] = 8.20e10;     // mech.z = mu_shear (Pa)
  arr[3] = 2.50e8;      // mech.w = yield_pa (Pa)
  arr[4] = 1811.0;      // thermo.x = t_melt_k (K)
  arr[5] = 3134.0;      // thermo.y = t_boil_k (K)
  arr[6] = 449.0;       // thermo.z = cp_solid (J/(kg*K))
  arr[7] = 80.2;        // thermo.w = k_thermal (W/(m*K))
  arr[8] = 247000.0;    // phase.x = l_fus_j_kg (J/kg)
  arr[9] = 6090000.0;   // phase.y = l_vap_j_kg (J/kg)
  arr[10] = 0.005;      // phase.z = visc_pa_s (Pa*s)
  arr[11] = 1.0;        // phase.w = solid_flag

  // Row 1: H2O Ice/Water (quench medium)
  const o = 32;
  arr[o + 0] = 917.0;      // mech.x = rho0 (kg/m^3)
  arr[o + 1] = 2.20e9;     // mech.y = k_bulk (Pa)
  arr[o + 2] = 3.50e9;     // mech.z = mu_shear (Pa)
  arr[o + 3] = 1.50e6;     // mech.w = yield_pa (Pa)
  arr[o + 4] = 273.15;     // thermo.x = t_melt_k (K)
  arr[o + 5] = 373.15;     // thermo.y = t_boil_k (K)
  arr[o + 6] = 2090.0;     // thermo.z = cp_solid (J/(kg*K))
  arr[o + 7] = 2.22;       // thermo.w = k_thermal (W/(m*K))
  arr[o + 8] = 334000.0;   // phase.x = l_fus_j_kg (J/kg)
  arr[o + 9] = 2257000.0;  // phase.y = l_vap_j_kg (J/kg)
  arr[o + 10] = 0.001;     // phase.z = visc_pa_s (Pa*s)
  arr[o + 11] = 1.0;       // phase.w = solid_flag
  return arr;
}

function buildGridSpecFromArgs(args) {
  const opts = args.eshkolSse1Options || {};
  if (opts.mpmGrid) return opts.mpmGrid;
  const box = Array.isArray(args.boxDimsM) && args.boxDimsM.length === 3
    ? args.boxDimsM.map((v) => Math.max(0.05, Number(v) || 1.0))
    : [1.0, 1.0, 1.0];
  const rawDx = Number(opts.dx ?? args.gridSpacingM);
  const dx = Number.isFinite(rawDx) && rawDx > 0 ? rawDx : Math.max(box[0], box[1], box[2]) / 24;
  const nx = Math.max(8, Math.min(64, Math.ceil(box[0] / dx) + 2));
  const ny = Math.max(8, Math.min(64, Math.ceil(box[1] / dx) + 2));
  const nz = Math.max(8, Math.min(64, Math.ceil(box[2] / dx) + 2));
  const domainMinM = Array.isArray(opts.domainMinM)
    ? opts.domainMinM
    : [-0.5 * nx * dx, 0.0, -0.5 * nz * dx];
  return { nx, ny, nz, dx, dy: dx, dz: dx, domainMinM };
}

function advanceLineage(sourceUpload, sourceState, stepCount) {
  const prevTick = Number.isSafeInteger(sourceUpload?.physicsTick)
    ? sourceUpload.physicsTick
    : (Number.isSafeInteger(sourceState?.physicsTick) ? sourceState.physicsTick : (Number(sourceState?.step) || 0));
  const prevSubstep = Number.isSafeInteger(sourceUpload?.physicsSubstep)
    ? sourceUpload.physicsSubstep
    : (Number.isSafeInteger(sourceState?.physicsSubstep) ? sourceState.physicsSubstep : 0);
  const prevGen = Number.isSafeInteger(sourceUpload?.storageGeneration)
    ? sourceUpload.storageGeneration
    : (Number.isSafeInteger(sourceState?.storageGeneration) ? sourceState.storageGeneration : 0);
  const prevEpoch = Number.isSafeInteger(sourceUpload?.committedPositionEpoch)
    ? sourceUpload.committedPositionEpoch
    : (Number.isSafeInteger(sourceState?.committedPositionEpoch) ? sourceState.committedPositionEpoch : 0);
  return {
    physicsTick: prevTick + stepCount,
    physicsSubstep: prevSubstep,
    storageGeneration: prevGen + 1,
    committedPositionEpoch: prevEpoch + 1,
    ...(sourceUpload?.familyId !== undefined ? { familyId: sourceUpload.familyId } : {}),
    ...(sourceUpload?.laneId !== undefined ? { laneId: sourceUpload.laneId } : {})
  };
}

/**
 * Run an opt-in Studio Tier-0 resident sequence backed by the canonical ULG 2.0
 * Eshkol SSE1/SST1 MLS-MPM engine (with optional sparse-brick Marching Cubes).
 */
export async function runStudioEshkolSse1ResidentSequenceWebGpu(args = {}) {
  const device = args.device;
  if (!device || typeof device.createBuffer !== 'function') {
    throw new TypeError('[ulg2-studio-sse1] Valid WebGPU GPUDevice is required');
  }
  const sourceSphUpload = args.sphParticleUpload;
  const sourceMlsUpload = args.mlsMpmParticleUpload;
  if (!sourceSphUpload?.stateBuffer || !sourceSphUpload?.thermoBuffer || !sourceMlsUpload?.mechanicsBuffer) {
    throw new TypeError('[ulg2-studio-sse1] sphParticleUpload and mlsMpmParticleUpload GPU buffers are required');
  }

  const sseOpts = args.eshkolSse1Options || {};
  const stepCount = Math.max(1, Math.trunc(Number(args.stepCount) || 1));
  if (stepCount > MAX_SSE1_SUBSTEPS_PER_ENCODE) {
    throw new RangeError(
      `[ulg2-studio-sse1] stepCount=${stepCount} exceeds single-encode SSE1 limit (${MAX_SSE1_SUBSTEPS_PER_ENCODE}); split into <= 64-substep chunks`
    );
  }

  const particleCount = Math.max(
    1,
    Math.trunc(
      Number(
        sourceSphUpload.particleCount
        ?? args.sphParticleState?.particleCount
        ?? Math.floor(sourceSphUpload.stateBuffer.size / 32)
      ) || 1
    )
  );
  if (sourceSphUpload.stateBuffer.size < particleCount * 32) {
    throw new RangeError(
      `[ulg2-studio-sse1] stateBuffer (${sourceSphUpload.stateBuffer.size} B) < particleCount*32 (${particleCount * 32} B)`
    );
  }
  if (sourceSphUpload.thermoBuffer.size < particleCount * 48) {
    throw new RangeError(
      `[ulg2-studio-sse1] thermoBuffer (${sourceSphUpload.thermoBuffer.size} B) < particleCount*48 (${particleCount * 48} B)`
    );
  }
  if (sourceMlsUpload.mechanicsBuffer.size < particleCount * 128) {
    throw new RangeError(
      `[ulg2-studio-sse1] mechanicsBuffer (${sourceMlsUpload.mechanicsBuffer.size} B) < particleCount*128 (${particleCount * 128} B)`
    );
  }

  const wgslSource = sseOpts.wgslSource
    || (sseOpts.emitterMod && sseOpts.eskSource
      ? compileEskLawModule(sseOpts.emitterMod, sseOpts.eskSource, {
          target: 'sse1',
          precision: sseOpts.precision === 'sf64' ? 'sf64' : 'f32'
        })
      : null);
  if (!wgslSource) {
    throw new TypeError('[ulg2-studio-sse1] Supply eshkolSse1Options.wgslSource or { emitterMod, eskSource }');
  }

  const mpmGrid = buildGridSpecFromArgs(args);
  const dt = Number.isFinite(Number(args.dt)) && Number(args.dt) > 0 ? Number(args.dt) : (1 / 240);
  const readbackMode = args.readbackMode || 'no-full-readback';
  const gravityY = Array.isArray(args.gravityMPerS2) && Number.isFinite(Number(args.gravityMPerS2[1]))
    ? Number(args.gravityMPerS2[1])
    : (Number.isFinite(Number(sseOpts.gravityY)) ? Number(sseOpts.gravityY) : -9.81);

  const stateBytes = Math.max(32, sourceSphUpload.stateBuffer.size);
  const mechBytes = Math.max(128, sourceMlsUpload.mechanicsBuffer.size);
  let nextStateBuffer = null;
  let nextMechanicsBuffer = null;
  let unifiedPBuf = null;
  let unifiedMetaBuf = null;
  let adapterParamsBuf = null;
  let materialBuf = sseOpts.materialBuf || null;
  let ownMatBuf = false;
  let op = null;
  let submitWallMs = 0;

  try {
    nextStateBuffer = device.createBuffer({
      label: 'ulg2-studio-sse1-next-state',
      size: stateBytes,
      usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST
    });
    nextMechanicsBuffer = device.createBuffer({
      label: 'ulg2-studio-sse1-next-mechanics',
      size: mechBytes,
      usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST
    });
    tagWebGpuBufferDevice(nextStateBuffer, device);
    tagWebGpuBufferDevice(nextMechanicsBuffer, device);

    unifiedPBuf = device.createBuffer({
      label: 'ulg2-studio-sse1-unified-p',
      size: particleCount * 128,
      usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST
    });
    unifiedMetaBuf = device.createBuffer({
      label: 'ulg2-studio-sse1-unified-meta',
      size: particleCount * 16,
      usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST
    });

    let materialCount = Math.max(1, Math.trunc(Number(sseOpts.materialCount) || 2));
    if (!materialBuf) {
      const matData = sseOpts.materialBankFloat32 || buildDefaultIronIceMaterialBankFloat32();
      materialCount = Math.max(1, Math.floor(matData.length / 32));
      materialBuf = device.createBuffer({
        label: 'ulg2-studio-sse1-materials',
        size: matData.byteLength,
        usage: GPU_USAGE.STORAGE | GPU_USAGE.COPY_DST
      });
      device.queue.writeBuffer(materialBuf, 0, matData);
      ownMatBuf = true;
    }

    adapterParamsBuf = device.createBuffer({
      label: 'ulg2-studio-sse1-adapter-params',
      size: 16,
      usage: GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST
    });
    const apData = new ArrayBuffer(16);
    const apU32 = new Uint32Array(apData);
    const apF32 = new Float32Array(apData);
    apU32[0] = particleCount;
    apU32[1] = materialCount;
    apF32[2] = Number(sseOpts.defaultCpJKgK) || 449.0;
    apF32[3] = Math.max(1e-4, Number(sseOpts.defaultRadiusM) || (mpmGrid.dx * 0.45));
    device.queue.writeBuffer(adapterParamsBuf, 0, apData);

    const world = {
      device,
      label: sseOpts.label || 'studio-sse1',
      mpmCapacity: particleCount,
      mpmGrid,
      materialBuf,
      mpmMetaBuf: unifiedMetaBuf,
      mpmParticlesBuf: unifiedPBuf,
      gravityY,
      hasMpm: true
    };

    op = createCanonicalEshkolMpmOperator(world, {
      mode: 'sse1',
      wgslSource,
      substeps: stepCount,
      precision: sseOpts.precision === 'sf64' ? 'sf64' : 'f32',
      repWeight: Number(sseOpts.repWeight) || 1.0,
      syncAosEachStep: true,
      enableSparseBrickAtlas: sseOpts.enableSparseBrickAtlas !== false,
      ambientTempK: Number(sseOpts.ambientTempK) || 293.15,
      floorYM: Number.isFinite(sseOpts.floorYM) ? sseOpts.floorYM : mpmGrid.domainMinM[1],
      muFriction: Number.isFinite(sseOpts.muFriction) ? sseOpts.muFriction : 0.35,
      createSurfaceExtractor: sseOpts.createSurfaceExtractor || null,
      createSparseBrickVolumeDescriptor: sseOpts.createSparseBrickVolumeDescriptor || null,
      hub: sseOpts.hub || null
    });

    const { bgl, packPipeline, unpackPipeline } = getAdapterPipelines(device);
    const adapterBg = device.createBindGroup({
      label: 'ulg2-studio-sse1-adapter-bg',
      layout: bgl,
      entries: [
        { binding: 0, resource: { buffer: adapterParamsBuf } },
        { binding: 1, resource: { buffer: sourceSphUpload.stateBuffer } },
        { binding: 2, resource: { buffer: sourceSphUpload.thermoBuffer } },
        { binding: 3, resource: { buffer: sourceMlsUpload.mechanicsBuffer } },
        { binding: 4, resource: { buffer: unifiedPBuf } },
        { binding: 5, resource: { buffer: unifiedMetaBuf } },
        { binding: 6, resource: { buffer: nextStateBuffer } },
        { binding: 7, resource: { buffer: nextMechanicsBuffer } },
        { binding: 8, resource: { buffer: materialBuf } }
      ]
    });

    const wgP = Math.ceil(particleCount / 64);
    const t0 = performance.now();
    const encoder = device.createCommandEncoder({ label: 'ulg2-studio-sse1-resident-encoder' });

    // 1. Pack Studio split buffers -> canonical UnifiedMpmParticle on GPU
    {
      const pass = encoder.beginComputePass({ label: 'ulg2-studio-pack-pass' });
      pass.setPipeline(packPipeline);
      pass.setBindGroup(0, adapterBg);
      pass.dispatchWorkgroups(wgP);
      pass.end();
    }

    // 2. Run ALL stepCount substeps inside canonical Eshkol SSE1/SST1 MPM + Sparse-Brick Atlas
    op.encode(encoder, world, dt * stepCount, {
      readTelemetry: false,
      extractSurface: sseOpts.extractSurface === true
    });

    // 3. Unpack updated canonical particles -> fresh Studio stateBuffer + mechanicsBuffer
    {
      const pass = encoder.beginComputePass({ label: 'ulg2-studio-unpack-pass' });
      pass.setPipeline(unpackPipeline);
      pass.setBindGroup(0, adapterBg);
      pass.dispatchWorkgroups(wgP);
      pass.end();
    }

    device.queue.submit([encoder.finish()]);
    submitWallMs = performance.now() - t0;
  } catch (err) {
    try { op?.dispose?.(); } catch { /* noop */ }
    try { nextStateBuffer?.destroy?.(); } catch { /* noop */ }
    try { nextMechanicsBuffer?.destroy?.(); } catch { /* noop */ }
    try { unifiedPBuf?.destroy?.(); } catch { /* noop */ }
    try { unifiedMetaBuf?.destroy?.(); } catch { /* noop */ }
    try { adapterParamsBuf?.destroy?.(); } catch { /* noop */ }
    if (ownMatBuf) {
      try { materialBuf?.destroy?.(); } catch { /* noop */ }
    }
    throw err;
  }

  // Capture sparse-brick Marching Cubes descriptor if caller retains operator for presentation
  const bcx = Math.ceil(mpmGrid.nx / 8);
  const bcy = Math.ceil(mpmGrid.ny / 8);
  const bcz = Math.ceil(mpmGrid.nz / 8);
  const sparseBrickDescriptor = (sseOpts.retainOperator && op.handles?.rt)
    ? {
      brickSize: 8,
      brickDims: [bcx, bcy, bcz],
      totalBricks: bcx * bcy * bcz,
      brickDirBuf: op.handles.rt.ulg_gpu_arena_get(op.handles.brickDirH),
      activeBrickRowsBuf: op.handles.rt.ulg_gpu_arena_get(op.handles.activeBrickRowsH),
      atlasBuf: op.handles.rt.ulg_gpu_arena_get(op.handles.atlasH),
      candVoxelsBuf: op.handles.rt.ulg_gpu_arena_get(op.handles.candVoxelsH),
      candIndirectBuf: op.handles.rt.ulg_gpu_arena_get(op.handles.candIndirectH)
    }
    : null;

  // Register ephemeral GPU workspace cleanup matching exact Studio worker Tier-0 schema
  let submittedCleanupOwnership = 'self-on-submitted-work-done';
  let submittedCleanupRegistrationCount = 0;
  if (!sseOpts.retainOperator) {
    let cleanedUp = false;
    const cleanup = () => {
      if (cleanedUp) return;
      cleanedUp = true;
      try { op.dispose(); } catch { /* noop */ }
      try { unifiedPBuf.destroy(); } catch { /* noop */ }
      try { unifiedMetaBuf.destroy(); } catch { /* noop */ }
      try { adapterParamsBuf.destroy(); } catch { /* noop */ }
      if (ownMatBuf) {
        try { materialBuf.destroy(); } catch { /* noop */ }
      }
    };
    if (typeof args.registerFusedSubmittedCleanup === 'function') {
      const regResult = args.registerFusedSubmittedCleanup({
        schema: STUDIO_SUBMITTED_CLEANUP_SCHEMA,
        device,
        scope: 'fused-resident-sequence-temporaries',
        cleanup
      });
      if (regResult === true || regResult?.accepted === true) {
        submittedCleanupOwnership = 'caller-terminal-fence';
        submittedCleanupRegistrationCount = 1;
      } else {
        device.queue.onSubmittedWorkDone().then(cleanup, cleanup);
      }
    } else {
      device.queue.onSubmittedWorkDone().then(cleanup, cleanup);
    }
  }

  const terminalLineage = advanceLineage(sourceSphUpload, args.sphParticleState, stepCount);
  const phaseCarrierPlan =
    sourceSphUpload.phaseCarrierPlan
    ?? args.sphParticleState?.phaseCarrierPlan
    ?? sourceMlsUpload.phaseCarrierPlan
    ?? args.mlsMpmParticleState?.phaseCarrierPlan
    ?? null;
  const deferIdentityTransfer = Boolean(
    args.deferContinuationOwnershipTransfer === true && sourceSphUpload.identityBuffer
  );

  const nextSphUpload = {
    ...sourceSphUpload,
    ...terminalLineage,
    stateBuffer: nextStateBuffer,
    thermoBuffer: sourceSphUpload.thermoBuffer,
    identityBuffer: sourceSphUpload.identityBuffer,
    ...(deferIdentityTransfer
      ? {
        ownsIdentityBuffer: false,
        identityOwnership: 'deferred-source-to-continuation-transfer'
      }
      : {}),
    ...(phaseCarrierPlan ? { phaseCarrierPlan } : {})
  };
  const nextMlsUpload = {
    ...sourceMlsUpload,
    ...terminalLineage,
    mechanicsBuffer: nextMechanicsBuffer,
    ...(phaseCarrierPlan ? { phaseCarrierPlan } : {})
  };
  const nextParticleUploads = {
    sphParticleUpload: nextSphUpload,
    mlsMpmParticleUpload: nextMlsUpload
  };

  const nextSphParticleState = {
    ...(args.sphParticleState || {}),
    ...terminalLineage,
    step: terminalLineage.physicsTick,
    particleCount,
    ...(phaseCarrierPlan ? { phaseCarrierPlan } : {})
  };
  const nextMlsMpmParticleState = {
    ...(args.mlsMpmParticleState || {}),
    ...terminalLineage,
    step: terminalLineage.physicsTick,
    particleCount,
    ...(phaseCarrierPlan ? { phaseCarrierPlan } : {})
  };

  const fusedResidentSequence = {
    schema: 'peercompute.ulg.mls-mpm-fused-resident-sequence.v0',
    status: 'fused-resident-sequence-executed',
    engineBackend: 'eshkol-sse1',
    adapterSchema: STUDIO_ESHKOL_SSE1_ADAPTER_SCHEMA,
    precision: sseOpts.precision === 'sf64' ? 'sf64' : 'f32',
    repWeight: Number(sseOpts.repWeight) || 1.0,
    stepCount,
    internalPositionSubstepCount: stepCount,
    storageGenerationDelta: 1,
    committedPositionEpochDelta: 1,
    physicsTickDelta: stepCount,
    submissionMode: 'single-terminal-submission',
    commandSubmissionCount: 1,
    submissionStepCounts: [stepCount],
    maxSubstepsPerSubmission: null,
    presentationBoundaryCount: 0,
    presentationBoundaryCompletedCount: 0,
    presentationBoundaryFailureCount: 0,
    presentationQosHostQueueFenceCount: 0,
    logicalAuthorityPublicationCount: 1,
    intermediateAuthorityPublicationCount: 0,
    continuationOwnershipTransferDeferred: deferIdentityTransfer,
    submittedCleanupOwnership,
    submittedCleanupRegistrationCount,
    terminalLineageIdentity: terminalLineage
  };

  const fusedResidentSequencePreflight = {
    status: 'fused-resident-sequence-preflight-ready',
    sequenceRunnable: true,
    exactTerminalLineageReady: true,
    blockers: [],
    sidecarBlockers: [],
    engineBackend: 'eshkol-sse1'
  };

  const finalStep = {
    backend: 'eshkol-sse1',
    stepCount,
    nextParticleUploads,
    nextParticleBufferMode: 'resident-gpu-only',
    readbackMode,
    fullParticleReadbackPerformed: false,
    fullParticleReadbackFree: true,
    residentContinuationReady: true,
    mapAsyncCount: 0,
    readbackBytes: 0,
    hostQueueFenceCount: 0,
    submitWallMs,
    fusedResidentSequence,
    ...(sseOpts.retainOperator ? { eshkolSse1Operator: op, sparseBrickDescriptor } : {})
  };

  return {
    schema: ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA,
    backend: 'eshkol-sse1',
    engineBackend: 'eshkol-sse1',
    status: 'resident-steps-executed',
    stageGpuMs: null,
    gpuTimestampProfile: { status: 'not-requested' },
    stepCount,
    completedStepCount: stepCount,
    compactSummaryMode: args.compactSummaryMode || 'none',
    compactSummaryScope: args.compactSummaryScope || 'full',
    activeGridDispatchPlanRefreshMode: args.activeGridDispatchPlanRefreshMode || 'none',
    retainIntermediateSteps: Boolean(args.retainIntermediateSteps),
    retainedIntermediateStepCount: 0,
    retainedSteps: [],
    finalStep,
    stepSummaries: [],
    nextSphParticleState,
    nextMlsMpmParticleState,
    nextParticleUploads,
    nextResidentProductMass: null,
    nextParticleBufferMode: 'resident-gpu-only',
    readbackMode,
    fullParticleReadbackPerformed: false,
    fullParticleReadbackFree: true,
    residentContinuationReady: true,
    mapAsyncCount: 0,
    readbackBytes: 0,
    hostQueueFenceCount: 0,
    renderStateReadbackAvailable: false,
    fusedResidentSequence,
    fusedResidentSequencePreflight,
    gpuAuthoritativeState: true,
    ...(sseOpts.retainOperator ? { eshkolSse1Operator: op, sparseBrickDescriptor } : {})
  };
}

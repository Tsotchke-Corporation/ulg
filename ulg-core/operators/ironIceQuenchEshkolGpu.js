/**
 * @file ironIceQuenchEshkolGpu.js
 * @brief ULG 2.0 Canonical ADR-0003 SSE1/SST1-Native Eshkol Multi-Law MLS-MPM
 *        Operator + Zero-Readback Sparse-Brick `webgpu-marching-cubes` Chain
 *        + PeerCompute `GPUHubManager` Resident Stage.
 *
 * Zero private spatial grid (consumes `schroederSpatialDirectoryGpu.js` `SSE1`
 * + `SST1` directly), zero CAS spin-loops, zero `@workgroup_size(1)` kernels,
 * single `GPUCommandEncoder` & single `queue.submit()` per step/burst.
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';
import { splitEmittedWgslModules } from './unifiedMlsMpmEshkolV2Gpu.js';
import {
  createSchroederSpatialDirectoryBuilderGpu,
  SS_ACTIVE_FILTER,
  SS_INGESTION_MODES
} from '../../src/runtime/sph/schroederSpatialDirectoryGpu.js';
import {
  LAW_ADAPTER_MODES,
  LAW_FALLBACK_POLICIES,
  LAW_SPATIAL_AUTHORITIES
} from '../../src/runtime/sph/lawAdapterContract.js';

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080,
  INDIRECT: 0x0100
};

export function createSse1EshkolMpmOperator(world, options = {}) {
  const device = world.device;
  const wgslSource = options.wgslSource;
  if (!wgslSource || typeof wgslSource !== 'string') {
    throw new TypeError('[ulg2-sse1-mpm] options.wgslSource (emitted by eshkol_emit_mpm_sse1_wgsl) is required');
  }

  const cap = Math.max(1, Math.trunc(Number(world.mpmCapacity) || 0));
  const nx = Math.trunc(Number(world.mpmGrid?.nx) || 0);
  const ny = Math.trunc(Number(world.mpmGrid?.ny) || 0);
  const nz = Math.trunc(Number(world.mpmGrid?.nz) || 0);
  if (nx < 8 || ny < 8 || nz < 8) {
    throw new RangeError(`[ulg2-sse1-mpm] Grid dims (${nx}x${ny}x${nz}) must each be >= 8`);
  }
  const nodeCount = nx * ny * nz;
  if (!Number.isSafeInteger(nodeCount) || nodeCount > 262144) {
    throw new RangeError(`[ulg2-sse1-mpm] nodeCount ${nodeCount} exceeds 262144`);
  }

  const dx = Number(world.mpmGrid.dx);
  const dy = Number(world.mpmGrid.dy);
  const dz = Number(world.mpmGrid.dz);
  if (!Number.isFinite(dx) || dx <= 0 || !Number.isFinite(dy) || dy <= 0 || !Number.isFinite(dz) || dz <= 0) {
    throw new RangeError(`[ulg2-sse1-mpm] Grid spacing (${dx}, ${dy}, ${dz}) must be finite and > 0`);
  }
  if (Math.abs(dy - dx) > 1e-6 * dx || Math.abs(dz - dx) > 1e-6 * dx) {
    throw new RangeError(`[ulg2-sse1-mpm] SSE1 directory requires isotropic spacing dx===dy===dz (got ${dx}, ${dy}, ${dz})`);
  }
  const domMin = world.mpmGrid.domainMinM;
  if (!domMin || !Number.isFinite(domMin[0]) || !Number.isFinite(domMin[1]) || !Number.isFinite(domMin[2])) {
    throw new RangeError('[ulg2-sse1-mpm] world.mpmGrid.domainMinM must contain 3 finite coordinates');
  }

  const state = {
    substeps: Math.max(1, Math.min(64, Math.trunc(Number(options.substeps) || 12))),
    massRefKg: Math.max(1e-6, Number(options.massRefKg) || 1.0),
    floorYM: Number.isFinite(options.floorYM) ? options.floorYM : domMin[1],
    muFriction: Number.isFinite(options.muFriction) ? Math.max(0, options.muFriction) : 0.35,
    velDragS1: Number.isFinite(options.velDragS1) ? Math.max(0, options.velDragS1) : 0.0,
    ambientTempK: Number.isFinite(options.ambientTempK) ? Math.max(1.9, options.ambientTempK) : 293.15,
    ambientPressurePa: Number.isFinite(options.ambientPressurePa) && options.ambientPressurePa >= 0 ? options.ambientPressurePa : 101325.0,
    ambientAirRhoKgM3: Number.isFinite(options.ambientAirRhoKgM3) && options.ambientAirRhoKgM3 >= 0 ? options.ambientAirRhoKgM3 : 0.0,
    ambientHumidity: Number.isFinite(options.ambientHumidity) ? Math.max(0, Math.min(1, options.ambientHumidity)) : 0.5,
    ambientNucleiNorm: Number.isFinite(options.ambientNucleiNorm) ? Math.max(0, Math.min(1, options.ambientNucleiNorm)) : 0.0,
    ambientRadiationEnabled: options.ambientRadiationEnabled !== false,
    gravityVec: Array.isArray(options.gravityVec) && options.gravityVec.length === 3
      ? options.gravityVec.map((v, idx) => (Number.isFinite(Number(v)) ? Number(v) : (idx === 1 ? -9.81 : 0)))
      : [0, Number.isFinite(world.gravityY) ? world.gravityY : -9.81, 0],
    lawFlagsMask: Number.isInteger(options.lawFlagsMask) ? (options.lawFlagsMask >>> 0) : 0,
    repWeight: Number.isFinite(options.repWeight) ? Math.max(1.0, options.repWeight) : 1.0,
    precision: options.precision === 'sf64' ? 'sf64' : 'f32',
    syncAosEachStep: options.syncAosEachStep === true,
    enableSparseBrickAtlas: options.enableSparseBrickAtlas !== false,
    marchingCubesIsovalue: Number.isFinite(options.marchingCubesIsovalue) ? options.marchingCubesIsovalue : 0.15
  };

  const rt = createUlgGpuHandleRuntime(device, { hub: options.hub || null });
  const mods = splitEmittedWgslModules(wgslSource);
  const owned = [];
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  let ssDir = null;
  let mcExtractor = null;
  let mcVolume = null;
  let paramsH, pSoaH, gridOutH, activeMetaH, cellCornersH, partialsH, metricsH, metricsReadH;
  let brickDirH, activeBrickRowsH, atlasH, candVoxelsH, candIndirectH, ssDirH;
  let pImport, pExport, pPrepInd, pCellSort, pCellReduce, pNodeCollect, pG2p;
  let pBrickClear, pBrickMark, pBrickAlloc, pBrickPack, pRed1, pRed2;
  let bgImport, bgExport, bgPrepInd, bgCellSort, bgCellReduce, bgNodeCollect, bgG2p;
  let bgBrickClear, bgBrickMark, bgBrickAlloc, bgBrickPack, bgRed1, bgRed2;
  let materialCount = 1;

  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const tileCells = (nx - 2) * (ny - 2) * (nz - 2);
  const maxActive = Math.min(tileCells, cap);
  const cornerBytes = state.precision === 'sf64' ? 48 : 32;
  const numRedWg = Math.max(1, Math.ceil(cap / 256));
  const brickSize = 8;
  const bcx = Math.ceil(nx / brickSize);
  const bcy = Math.ceil(ny / brickSize);
  const bcz = Math.ceil(nz / brickSize);
  const totalBricks = bcx * bcy * bcz;
  const atlasCells = totalBricks * 512;

  try {
    paramsH = alloc(224, GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST, 'ulg2-sse1-params');
    pSoaH = alloc(9 * cap * 16, RW, 'ulg2-sse1-p-soa');
    gridOutH = alloc(2 * nodeCount * 16, RW, 'ulg2-sse1-grid-out');
    activeMetaH = alloc(16, RW | GPU_USAGE.INDIRECT, 'ulg2-sse1-active-meta');
    cellCornersH = alloc(maxActive * 27 * cornerBytes, RW, 'ulg2-sse1-cell-corners');
    partialsH = alloc(numRedWg * 3 * 16, RW, 'ulg2-sse1-red-partials');
    metricsH = alloc(3 * 16, GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC, 'ulg2-sse1-metrics');
    metricsReadH = alloc(3 * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'ulg2-sse1-metrics-read');

    // Sparse-brick atlas buffers matching webgpu-marching-cubes `createSparseBrickVolumeDescriptor`
    brickDirH = alloc(Math.max(16, totalBricks * 4), RW, 'ulg2-mc-brick-dir');
    activeBrickRowsH = alloc(totalBricks * 16 * 4, RW, 'ulg2-mc-active-brick-rows');
    atlasH = alloc(atlasCells * 8 * 4, RW, 'ulg2-mc-atlas');
    candVoxelsH = alloc(atlasCells * 4, RW, 'ulg2-mc-cand-voxels');
    candIndirectH = alloc(16, RW | GPU_USAGE.INDIRECT, 'ulg2-mc-cand-indirect');

    // Canonical ADR-0003 SSE1/SST1 Spatial Directory anchored at domainMin + 0.5*dx
    // so SSE1 cell (cx, cy, cz) === quadratic B-spline base node floor(g - 0.5)!
    const pSoaBuf = rt.ulg_gpu_arena_get(pSoaH);
    ssDir = createSchroederSpatialDirectoryBuilderGpu(device, {
      label: `${world.label || 'ulg2'}-mpm-sse1-dir`,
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
      activeFilter: SS_ACTIVE_FILTER.POS_W_POSITIVE,
      maxMembers: cap
    });
    ssDirH = rt.ulg_gpu_arena_wrap(ssDir.directoryBuf, 'ssDir.directoryBuf');

    const matBuf = world.materialBuf || world.materialsBuf;
    const matH = rt.ulg_gpu_arena_wrap(matBuf, 'world.materialBuf');
    materialCount = Math.max(1, Math.floor((Number(matBuf?.size) || 128) / 128));
    const metaH = rt.ulg_gpu_arena_wrap(world.mpmMetaBuf, 'world.mpmMetaBuf');
    const aosH = world.mpmParticlesBuf ? rt.ulg_gpu_arena_wrap(world.mpmParticlesBuf, 'world.mpmParticlesBuf') : null;

    // Compile all SSE1-native Eshkol WGSL pipelines (0 private scans, 0 WG(1), <= 5/8 storage bufs)
    pImport = aosH ? rt.ulg_gpu_pipeline_compile(mods.aos_soa_bridge, 'mpm_import_aos') : null;
    pExport = aosH ? rt.ulg_gpu_pipeline_compile(mods.soa_to_aos, 'mpm_export_aos') : null;
    pPrepInd = rt.ulg_gpu_pipeline_compile(mods.sse1_prep_indirect, 'mpm_sse1_prep_indirect');
    pCellSort = rt.ulg_gpu_pipeline_compile(mods.sse1_cell_sort, 'mpm_sse1_cell_sort');
    pCellReduce = rt.ulg_gpu_pipeline_compile(mods.sse1_cell_reduce_p2g, 'mpm_sse1_cell_reduce_p2g');
    pNodeCollect = rt.ulg_gpu_pipeline_compile(mods.sse1_node_collect_update, 'mpm_sse1_node_collect_update');
    pG2p = rt.ulg_gpu_pipeline_compile(mods.sse1_g2p_svd, 'mpm_sse1_g2p_svd');
    pBrickClear = rt.ulg_gpu_pipeline_compile(mods.sparse_brick_clear, 'mpm_brick_clear');
    pBrickMark = rt.ulg_gpu_pipeline_compile(mods.sparse_brick_mark, 'mpm_brick_mark');
    pBrickAlloc = rt.ulg_gpu_pipeline_compile(mods.sparse_brick_alloc, 'mpm_brick_alloc');
    pBrickPack = rt.ulg_gpu_pipeline_compile(mods.sparse_brick_pack, 'mpm_brick_pack');
    pRed1 = rt.ulg_gpu_pipeline_compile(mods.reduce_pass1, 'mpm_reduce_pass1');
    pRed2 = rt.ulg_gpu_pipeline_compile(mods.reduce_pass2, 'mpm_reduce_pass2');

    bgImport = pImport ? rt.ulg_gpu_bind_group_create(pImport, [[0, paramsH], [1, aosH], [2, pSoaH]]) : null;
    bgExport = pExport ? rt.ulg_gpu_bind_group_create(pExport, [[0, paramsH], [1, pSoaH], [2, aosH]]) : null;
    bgPrepInd = rt.ulg_gpu_bind_group_create(pPrepInd, [[0, paramsH], [1, ssDirH], [2, activeMetaH]]);
    bgCellSort = rt.ulg_gpu_bind_group_create(pCellSort, [[0, paramsH], [1, ssDirH]]);
    bgCellReduce = rt.ulg_gpu_bind_group_create(pCellReduce, [
      [0, paramsH], [1, matH], [2, metaH], [3, ssDirH], [4, pSoaH], [5, cellCornersH]
    ]);
    bgNodeCollect = rt.ulg_gpu_bind_group_create(pNodeCollect, [
      [0, paramsH], [1, ssDirH], [2, cellCornersH], [3, gridOutH]
    ]);
    bgG2p = rt.ulg_gpu_bind_group_create(pG2p, [
      [0, paramsH], [1, matH], [2, metaH], [3, ssDirH], [4, gridOutH], [5, pSoaH]
    ]);
    bgBrickClear = rt.ulg_gpu_bind_group_create(pBrickClear, [[1, brickDirH]]);
    bgBrickMark = rt.ulg_gpu_bind_group_create(pBrickMark, [[0, paramsH], [1, gridOutH], [2, brickDirH]]);
    bgBrickAlloc = rt.ulg_gpu_bind_group_create(pBrickAlloc, [
      [1, brickDirH], [2, activeBrickRowsH], [3, candIndirectH]
    ]);
    bgBrickPack = rt.ulg_gpu_bind_group_create(pBrickPack, [
      [0, paramsH], [1, gridOutH], [2, brickDirH], [3, atlasH], [4, candVoxelsH]
    ]);
    bgRed1 = rt.ulg_gpu_bind_group_create(pRed1, [[0, paramsH], [1, pSoaH], [2, partialsH]]);
    bgRed2 = rt.ulg_gpu_bind_group_create(pRed2, [[0, paramsH], [1, partialsH], [2, metricsH]]);

    // Optional direct sparse-brick webgpu-marching-cubes extractor
    if (
      state.enableSparseBrickAtlas &&
      typeof options.createSparseBrickVolumeDescriptor === 'function' &&
      typeof options.createSurfaceExtractor === 'function'
    ) {
      mcVolume = options.createSparseBrickVolumeDescriptor({
        device,
        dims: [nx, ny, nz],
        brickSize,
        directoryBuffer: rt.ulg_gpu_arena_get(brickDirH),
        directoryOffset: 0,
        directoryCount: totalBricks,
        directorySentinel: 0xffffffff,
        activeBrickRowsBuffer: rt.ulg_gpu_arena_get(activeBrickRowsH),
        activeBrickCount: totalBricks,
        activeBrickRowStrideU32: 16,
        activeBrickAtlasCellOffsetLane: 7,
        atlasBuffer: rt.ulg_gpu_arena_get(atlasH),
        atlasCellCount: atlasCells,
        atlasCellStrideFloats: 8,
        atlasScalarLane: 0,
        candidateVoxelIdsBuffer: rt.ulg_gpu_arena_get(candVoxelsH),
        candidateVoxelCount: atlasCells,
        candidateDispatchIndirectBuffer: rt.ulg_gpu_arena_get(candIndirectH),
        candidateDispatchIndirectOffsetBytes: 0,
        backgroundValue: 0.0,
        label: `${world.label || 'ulg2'}-mpm-sparse-brick-volume`
      });
      mcExtractor = options.createSurfaceExtractor({ device, volume: mcVolume });
    }
  } catch (err) {
    try { mcExtractor?.dispose?.(); } catch {}
    try { ssDir?.dispose?.(); } catch {}
    rt.ulg_gpu_destroy_owned(owned);
    throw err;
  }

  const paramsBufData = new ArrayBuffer(224);
  const pu32 = new Uint32Array(paramsBufData);
  const pf32 = new Float32Array(paramsBufData);
  let importedOnce = Boolean(options.preloadedSoa);
  let paramsWrittenOnce = false;
  let paramsDirty = true;
  let lastDtS = NaN;
  let lastGravityKey = '';
  let disposed = false;
  let readInFlight = false;
  let lastSurfaceExec = null;
  let lastTelemetry = {
    backend: 'eshkol-sse1-v2',
    precision: state.precision,
    hasReadback: false,
    activeCount: 0,
    representedEntityCount: 0,
    moltenCount: 0,
    totalMassKg: 0,
    moltenMassKg: 0,
    maxTempK: 0,
    maxDamage: 0,
    maxEqPlastic: 0,
    kineticEnergyJ: 0,
    momentumKgMS: [0, 0, 0]
  };

  function writeParams(dtS) {
    const effDtS = Number.isFinite(dtS) && dtS >= 0 ? dtS : (1 / 60);
    const dtSub = effDtS > 0 ? Math.max(1e-7, effDtS) / state.substeps : 0.0;
    const gx = Number.isFinite(state.gravityVec[0]) ? state.gravityVec[0] : 0.0;
    const gy = Number.isFinite(state.gravityVec[1])
      ? state.gravityVec[1]
      : (Number.isFinite(world.gravityY) ? world.gravityY : -9.81);
    const gz = Number.isFinite(state.gravityVec[2]) ? state.gravityVec[2] : 0.0;
    pu32[0] = nx; pu32[1] = ny; pu32[2] = nz; pu32[3] = nodeCount;
    pu32[4] = cap; pu32[5] = world.solidElemCount || 0; pu32[6] = state.lawFlagsMask >>> 0; pu32[7] = 0;
    pf32[8] = domMin[0]; pf32[9] = domMin[1]; pf32[10] = domMin[2]; pf32[11] = dtSub;
    pf32[12] = dx; pf32[13] = dy; pf32[14] = dz;
    pf32[15] = gy;
    pf32[16] = state.massRefKg;
    pf32[17] = state.floorYM;
    pf32[18] = state.muFriction;
    pf32[19] = state.velDragS1;
    pf32[20] = gx; pf32[21] = gy; pf32[22] = gz; pf32[23] = 1.0; // fsi0: explicit 3D gravity vector + sentinel
    pf32[24] = state.ambientHumidity;
    pf32[25] = state.ambientNucleiNorm;
    pf32[26] = 0.0;
    pf32[27] = state.ambientTempK;
    pu32[39] = materialCount;
    pf32[48] = state.repWeight;        // interact0.x: conservative representative sampling weight
    pf32[49] = 0.0;                    // interact0.y: default-OFF explicit buoyancy coefficient
    pf32[50] = state.ambientPressurePa; // interact0.z: ambient pressure (Pa, 0 = vacuum)
    pf32[51] = state.ambientAirRhoKgM3; // interact0.w: ambient air density (kg/m^3)
    pf32[52] = state.ambientRadiationEnabled ? 1.0 : 0.0; // interact1.x: ambient Stefan-Boltzmann cooling
    pf32[53] = 0.0; pf32[54] = 0.0; pf32[55] = 0.0;
    rt.ulg_gpu_arena_write(paramsH, paramsBufData);
    ssDir.writeParams({ entityCount: cap });
    paramsWrittenOnce = true;
    paramsDirty = false;
    lastDtS = effDtS;
    lastGravityKey = `${gx},${gy},${gz}`;
  }

  const wgCap = Math.max(1, Math.ceil(cap / 64));
  const wgSortMax = Math.max(1, Math.ceil(maxActive / 64));
  const wgBricks = Math.max(1, Math.ceil(totalBricks / 64));
  const wg3x = Math.max(1, Math.ceil(nx / 4));
  const wg3y = Math.max(1, Math.ceil(ny / 4));
  const wg3z = Math.max(1, Math.ceil(nz / 4));
  // Cover full padded brick domain (bcx*8 x bcy*8 x bcz*8) so boundary padding cells are cleared!
  const wgBrickPackX = bcx * 2;
  const wgBrickPackY = bcy * 2;
  const wgBrickPackZ = bcz * 2;
  const after = Object.freeze(Array.isArray(options.after) ? [...options.after] : []);

  const api = Object.freeze({
    id: options.id || 'unified-mlsmpm-continuum',
    lawNodeId: 'law:unified-mlsmpm-continuum:eshkol-sse1-v2',
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    adapterMode: LAW_ADAPTER_MODES.COUPLED_FIELD_PARTICLE,
    reads: Object.freeze(['ss-epoch-state', 'mls-mpm-mechanics']),
    writes: Object.freeze(['mls-mpm-mechanics', 'op-out:unified-mlsmpm-continuum']),
    accumulates: Object.freeze([]),
    pairedVolumeState: Object.freeze({ v0Lane: 'p_soa.vel_v0.w', jLane: 'p_soa.f0_j.w' }),
    conservedQuantities: Object.freeze(['mass', 'momentum', 'energy']),
    validityDomain: Object.freeze({
      schroederChartAnchored: true,
      sse1Native: true,
      zeroCasDeterministic: true,
      precision: state.precision,
      repWeight: state.repWeight
    }),
    fallbackPolicy: LAW_FALLBACK_POLICIES.DORMANT_SKIP,
    after,
    backend: 'eshkol-sse1-v2',
    precision: state.precision,
    handles: Object.freeze({
      pSoaH, gridOutH, activeMetaH, cellCornersH, metricsH,
      brickDirH, activeBrickRowsH, atlasH, candVoxelsH, candIndirectH,
      ssDir, rt
    }),

    isActive: (w) => Boolean(w && w.hasMpm && w.mpmCapacity > 0),

    setParams(patch = {}) {
      if (!patch || typeof patch !== 'object') return;
      if (patch.substeps !== undefined) {
        const v = Number(patch.substeps);
        if (!Number.isFinite(v) || v < 1) throw new RangeError(`[ulg2-sse1-mpm] Invalid substeps: ${patch.substeps}`);
        state.substeps = Math.max(1, Math.min(64, Math.trunc(v)));
        paramsDirty = true;
      }
      if (patch.repWeight !== undefined) {
        const v = Number(patch.repWeight);
        if (!Number.isFinite(v) || v < 1.0) throw new RangeError(`[ulg2-sse1-mpm] Invalid repWeight: ${patch.repWeight}`);
        state.repWeight = v;
        paramsDirty = true;
      }
      if (patch.marchingCubesIsovalue !== undefined) {
        const v = Number(patch.marchingCubesIsovalue);
        if (!Number.isFinite(v)) throw new RangeError(`[ulg2-sse1-mpm] Invalid marchingCubesIsovalue: ${patch.marchingCubesIsovalue}`);
        state.marchingCubesIsovalue = v;
      }
      if (patch.massRefKg !== undefined) {
        const v = Number(patch.massRefKg);
        if (!Number.isFinite(v) || v <= 0) throw new RangeError(`[ulg2-sse1-mpm] Invalid massRefKg: ${patch.massRefKg}`);
        state.massRefKg = Math.max(1e-6, v);
        paramsDirty = true;
      }
      if (patch.ambientTempK !== undefined) {
        const v = Number(patch.ambientTempK);
        if (Number.isFinite(v) && v >= 1.9) {
          state.ambientTempK = v;
          paramsDirty = true;
        }
      }
      if (patch.floorYM !== undefined && Number.isFinite(Number(patch.floorYM))) {
        state.floorYM = Number(patch.floorYM);
        paramsDirty = true;
      }
      if (patch.muFriction !== undefined && Number.isFinite(Number(patch.muFriction))) {
        state.muFriction = Math.max(0, Number(patch.muFriction));
        paramsDirty = true;
      }
      if (patch.velDragS1 !== undefined && Number.isFinite(Number(patch.velDragS1))) {
        state.velDragS1 = Math.max(0, Number(patch.velDragS1));
        paramsDirty = true;
      }
      if (patch.ambientPressurePa !== undefined && Number.isFinite(Number(patch.ambientPressurePa)) && Number(patch.ambientPressurePa) >= 0) {
        const nextP = Number(patch.ambientPressurePa);
        if (nextP !== state.ambientPressurePa) {
          state.ambientPressurePa = nextP;
          paramsDirty = true;
        }
      }
      if (patch.ambientAirRhoKgM3 !== undefined && Number.isFinite(Number(patch.ambientAirRhoKgM3))) {
        const nextRho = Math.max(0.0, Number(patch.ambientAirRhoKgM3));
        if (nextRho !== state.ambientAirRhoKgM3) {
          state.ambientAirRhoKgM3 = nextRho;
          paramsDirty = true;
        }
      }
      if (patch.ambientHumidity !== undefined && Number.isFinite(Number(patch.ambientHumidity))) {
        const nextRh = Math.max(0.0, Math.min(1.0, Number(patch.ambientHumidity)));
        if (nextRh !== state.ambientHumidity) {
          state.ambientHumidity = nextRh;
          paramsDirty = true;
        }
      }
      if (patch.ambientNucleiNorm !== undefined && Number.isFinite(Number(patch.ambientNucleiNorm))) {
        const nextNuc = Math.max(0.0, Math.min(1.0, Number(patch.ambientNucleiNorm)));
        if (nextNuc !== state.ambientNucleiNorm) {
          state.ambientNucleiNorm = nextNuc;
          paramsDirty = true;
        }
      }
      if (patch.ambientRadiationEnabled !== undefined) {
        const nextRad = Boolean(patch.ambientRadiationEnabled);
        if (nextRad !== state.ambientRadiationEnabled) {
          state.ambientRadiationEnabled = nextRad;
          paramsDirty = true;
        }
      }
      if (Array.isArray(patch.gravityVec) && patch.gravityVec.length === 3) {
        const nextG = patch.gravityVec.map((v, idx) => (Number.isFinite(Number(v)) ? Number(v) : (idx === 1 ? -9.81 : 0)));
        if (nextG[0] !== state.gravityVec[0] || nextG[1] !== state.gravityVec[1] || nextG[2] !== state.gravityVec[2]) {
          state.gravityVec = nextG;
          world.gravityY = nextG[1];
          paramsDirty = true;
        }
      }
      if (patch.lawFlagsMask !== undefined && Number.isInteger(patch.lawFlagsMask)) {
        const nextMask = patch.lawFlagsMask >>> 0;
        if (nextMask !== state.lawFlagsMask) {
          state.lawFlagsMask = nextMask;
          paramsDirty = true;
        }
      }
    },

    markAosDirty() {
      importedOnce = false;
    },

    prepareStep(_w, dtS) {
      if (disposed) return;
      writeParams(dtS);
    },

    encodeStep(encoder, w, dtS, opts = {}) {
      return api.encode(encoder, w, dtS, opts);
    },

    encode(encoder, w, dtS, {
      readTelemetry = false,
      extractSurface = false,
      preBurstHook = null,
      preP2gSubstepHook = null,
      postSubstepHook = null,
      postBurstHook = null
    } = {}) {
      if (disposed || cap <= 0 || (w && w.hasMpm === false)) return null;
      const effDtS = Number.isFinite(dtS) && dtS >= 0 ? dtS : (1 / 60);
      if (w && Number.isFinite(w.gravityY) && w.gravityY !== world.gravityY) {
        world.gravityY = w.gravityY;
        state.gravityVec[1] = w.gravityY;
      }
      const gKey = `${state.gravityVec[0]},${state.gravityVec[1]},${state.gravityVec[2]}`;
      if (!paramsWrittenOnce || paramsDirty || effDtS !== lastDtS || gKey !== lastGravityKey) {
        writeParams(effDtS);
      }

      // ONE unified GPUComputePassEncoder for ALL substeps (SSE1 build + coupled laws + SRAM P2G + SST1 Collect + G2P + Sparse-Brick Atlas)!
      const pass = encoder.beginComputePass({ label: 'ulg2-eshkol-sse1-mpm-pass' });
      if (typeof preBurstHook === 'function') {
        preBurstHook(pass, effDtS);
      }
      if (!importedOnce && pImport && bgImport) {
        pass.setPipeline(rt.ulg_gpu_pipeline_get(pImport));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgImport));
        pass.dispatchWorkgroups(wgCap);
        importedOnce = true;
      }

      const activeMetaBuf = rt.ulg_gpu_arena_get(activeMetaH);
      const dtSub = effDtS > 0 ? Math.max(1e-7, effDtS) / state.substeps : 0.0;
      for (let s = 0; s < state.substeps; s += 1) {
        // 1. Colin's canonical ADR-0003 SSE1/SST1 directory build (in-pass, zero extra pass!)
        ssDir.encodeBuildInPass(pass, { entityCountOverride: cap });

        // 2. Validate SSE1 header & populate indirect args
        pass.setPipeline(rt.ulg_gpu_pipeline_get(pPrepInd));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgPrepInd));
        pass.dispatchWorkgroups(1);

        // 3. Deterministic ascending pidx sort inside SSE1 cellMembers
        pass.setPipeline(rt.ulg_gpu_pipeline_get(pCellSort));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgCellSort));
        pass.dispatchWorkgroups(wgSortMax);

        // 3b. Optional coupled SSE1-native laws (e.g., Gate 2 reactions + emergent ideal-gas pressure gradient)
        if (typeof preP2gSubstepHook === 'function') {
          preP2gSubstepHook(pass, dtSub, s);
        }

        // 4. 2.5 KiB Workgroup-SRAM Cell-Reduced P2G via dispatchWorkgroupsIndirect (0 empty cells!)
        pass.setPipeline(rt.ulg_gpu_pipeline_get(pCellReduce));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgCellReduce));
        pass.dispatchWorkgroupsIndirect(activeMetaBuf, 0);

        // 5. SST1 O(1) Node Collect + Grid Update (<= 27 reads/node)
        pass.setPipeline(rt.ulg_gpu_pipeline_get(pNodeCollect));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgNodeCollect));
        pass.dispatchWorkgroups(wg3x, wg3y, wg3z);

        // 6. Cache-Coherent SSE1 G2P + Eshkol Stefan/Fourier + 3x3 Jacobi SVD
        pass.setPipeline(rt.ulg_gpu_pipeline_get(pG2p));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgG2p));
        pass.dispatchWorkgroups(wgCap);

        if (typeof postSubstepHook === 'function') {
          postSubstepHook(pass, dtSub, s);
        }
      }

      if (state.syncAosEachStep && pExport && bgExport) {
        pass.setPipeline(rt.ulg_gpu_pipeline_get(pExport));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgExport));
        pass.dispatchWorkgroups(wgCap);
      }

      if (typeof postBurstHook === 'function') {
        postBurstHook(pass, effDtS);
      }

      if (state.enableSparseBrickAtlas && (extractSurface || mcExtractor)) {
        pass.setPipeline(rt.ulg_gpu_pipeline_get(pBrickClear));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgBrickClear));
        pass.dispatchWorkgroups(wgBricks);

        pass.setPipeline(rt.ulg_gpu_pipeline_get(pBrickMark));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgBrickMark));
        pass.dispatchWorkgroups(wg3x, wg3y, wg3z);

        pass.setPipeline(rt.ulg_gpu_pipeline_get(pBrickAlloc));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgBrickAlloc));
        pass.dispatchWorkgroups(1);

        pass.setPipeline(rt.ulg_gpu_pipeline_get(pBrickPack));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgBrickPack));
        pass.dispatchWorkgroups(wgBrickPackX, wgBrickPackY, wgBrickPackZ);
      }

      const metricsReadBuf = rt.ulg_gpu_arena_get(metricsReadH);
      const canRead = Boolean(readTelemetry && !readInFlight && metricsReadBuf.mapState === 'unmapped');
      if (canRead) {
        pass.setPipeline(rt.ulg_gpu_pipeline_get(pRed1));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgRed1));
        pass.dispatchWorkgroups(numRedWg);

        pass.setPipeline(rt.ulg_gpu_pipeline_get(pRed2));
        pass.setBindGroup(0, rt.ulg_gpu_bind_group_get(bgRed2));
        pass.dispatchWorkgroups(1);
      }
      pass.end();

      if (canRead) {
        readInFlight = true;
        encoder.copyBufferToBuffer(rt.ulg_gpu_arena_get(metricsH), 0, metricsReadBuf, 0, 48);
        return async () => {
          try {
            if (disposed) return lastTelemetry;
            await metricsReadBuf.mapAsync(1);
            if (disposed) {
              try { metricsReadBuf.unmap(); } catch {}
              return lastTelemetry;
            }
            const f = new Float32Array(metricsReadBuf.getMappedRange().slice(0));
            metricsReadBuf.unmap();
            lastTelemetry = {
              backend: 'eshkol-sse1-v2',
              precision: state.precision,
              hasReadback: true,
              activeCount: Math.round(f[0]),
              totalMassKg: f[1],
              kineticEnergyJ: f[2],
              maxTempK: f[3],
              momentumKgMS: [f[4], f[5], f[6]],
              moltenMassKg: f[7],
              moltenCount: Math.round(f[8]),
              representedEntityCount: Math.round(f[9]),
              maxDamage: f[10],
              maxEqPlastic: f[11]
            };
            return lastTelemetry;
          } catch {
            try { if (metricsReadBuf.mapState === 'mapped') metricsReadBuf.unmap(); } catch {}
            return lastTelemetry;
          } finally {
            readInFlight = false;
          }
        };
      }
      return null;
    },

    /**
     * Chain Colin's real `webgpu-marching-cubes` sparse-brick extractor directly
     * onto the SAME `commandEncoder` (internalSubmitCount === 0, zero readback!).
     */
    async encodeSparseSurfaceInEncoder(encoder, { isovalue = state.marchingCubesIsovalue, vertexRowsBudget = 131072 } = {}) {
      if (disposed || !mcExtractor) return null;
      lastSurfaceExec = await mcExtractor.extractSurface({
        isovalue,
        ownsBuffer: true,
        readbackMode: 'no-full-readback',
        vertexRowsBudget,
        commandEncoder: encoder
      });
      return lastSurfaceExec;
    },

    getLastSurfaceExecution: () => lastSurfaceExec,
    getTelemetry: () => ({ ...lastTelemetry }),

    dispose() {
      if (disposed) return;
      disposed = true;
      try { mcExtractor?.dispose?.(); } catch {}
      try { ssDir.dispose(); } catch {}
      rt.ulg_gpu_destroy_owned(owned);
    }
  });

  return api;
}

export function createPeerComputeSse1MpmStage({ hub, world, wgslSource, options = {} }) {
  const op = createSse1EshkolMpmOperator(world, { ...options, hub, wgslSource });
  const stageId = 'ulg2.eshkol.sse1.mlsmpm.step';
  if (hub && typeof hub.registerResidentStageExecutor === 'function') {
    hub.registerResidentStageExecutor(stageId, ({ encoder, dt, readTelemetry = false, extractSurface = false }) => {
      op.prepareStep(world, dt);
      return op.encodeStep(encoder, world, dt, { readTelemetry, extractSurface });
    });
  }
  return {
    stageId,
    operator: op,
    async stepWithSurface({ encoder, dt, readTelemetry = false, extractSurface = true }) {
      op.prepareStep(world, dt);
      const readFn = op.encodeStep(encoder, world, dt, { readTelemetry, extractSurface });
      const surfExec = extractSurface ? await op.encodeSparseSurfaceInEncoder(encoder) : null;
      return { readFn, surfExec };
    },
    dispose() {
      if (hub && typeof hub.unregisterResidentStageExecutor === 'function') {
        try { hub.unregisterResidentStageExecutor(stageId); } catch {}
      }
      op.dispose();
    }
  };
}

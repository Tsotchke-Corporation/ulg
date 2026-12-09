/**
 * @file unifiedMlsMpmEshkolV2Gpu.js
 * @brief ULG 2.0 Proof Slice #1 drop-in operator implementing the full
 *        `UnifiedLawGraph` / `createUnifiedMlsMpmContinuumOperator` contract
 *        using Eshkol-emitted v2 zero-CAS 2.5 KiB Workgroup-SRAM Cell-Reduced
 *        P2G + Active-Cell Indirect Dispatch + synchronous opaque GPU handles +
 *        PeerCompute GPUHubManager integration.
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';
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

/**
 * Split combined Eshkol-emitted WGSL text (`// === MODULE: name ===`) into a
 * map of `{ [moduleName]: prelude + moduleBody }` so each pipeline binds only
 * its own `<= 7/8` storage buffers cleanly under WebGPU validation.
 */
export function splitEmittedWgslModules(wgslText) {
  const marker = '// === MODULE: ';
  const firstIdx = wgslText.indexOf(marker);
  if (firstIdx < 0) {
    throw new Error('[ulg2-mpm] Emitted WGSL missing module markers');
  }
  const prelude = wgslText.slice(0, firstIdx);
  const rest = wgslText.slice(firstIdx);
  const parts = rest.split(marker).filter(Boolean);
  const modules = Object.create(null);
  for (const part of parts) {
    const nl = part.indexOf('\n');
    const header = part.slice(0, nl);
    const name = header.replace(/\s*===\s*$/, '').trim();
    const body = part.slice(nl + 1);
    modules[name] = `${prelude}\n${body}`;
  }
  return modules;
}

export function createUnifiedMlsMpmEshkolV2Operator(world, options = {}) {
  const device = world.device;
  const wgslSource = options.wgslSource;
  if (!wgslSource || typeof wgslSource !== 'string') {
    throw new TypeError('[ulg2-mpm] options.wgslSource (emitted by eshkol_mpm_emitter) is required');
  }

  const cap = Math.max(1, Math.trunc(Number(world.mpmCapacity) || 0));
  const nx = Math.trunc(Number(world.mpmGrid?.nx) || 0);
  const ny = Math.trunc(Number(world.mpmGrid?.ny) || 0);
  const nz = Math.trunc(Number(world.mpmGrid?.nz) || 0);
  if (nx < 4 || ny < 4 || nz < 4) {
    throw new RangeError(`[ulg2-mpm] ERR_GRID_DIMS: grid dimensions (${nx}x${ny}x${nz}) must each be >= 4`);
  }
  const nodeCount = nx * ny * nz;
  if (!Number.isSafeInteger(nodeCount) || nodeCount <= 0 || nodeCount > 262144) {
    throw new RangeError(`[ulg2-mpm] ERR_CAPACITY: grid nodeCount ${nodeCount} exceeds 2-level scan limit 262144`);
  }

  const state = {
    substeps: Math.max(1, Math.min(64, Math.trunc(Number(options.substeps) || 20))),
    massRefKg: Math.max(1e-4, Number(options.massRefKg) || 10.0),
    floorYM: Number.isFinite(options.floorYM) ? options.floorYM : world.mpmGrid.domainMinM[1],
    muFriction: Number.isFinite(options.muFriction) ? Math.max(0, options.muFriction) : 0.45,
    velDragS1: Number.isFinite(options.velDragS1) ? Math.max(0, options.velDragS1) : 0.0,
    ambientTempK: Number.isFinite(options.ambientTempK) ? Math.max(1.9, options.ambientTempK) : 300.0,
    precision: options.precision === 'sf64' ? 'sf64' : 'f32',
    syncAosEachStep: options.syncAosEachStep !== false
  };

  const rt = createUlgGpuHandleRuntime(device, { hub: options.hub || null });
  const mods = splitEmittedWgslModules(wgslSource);
  const owned = [];

  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const maxActive = Math.min(nodeCount, cap);
  const cornerBytes = state.precision === 'sf64' ? 48 : 32;
  const numRedWg = Math.max(1, Math.ceil(cap / 256));

  const paramsH = alloc(224, GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST, 'ulg2-mpm-params');
  const pSoaH = alloc(9 * cap * 16, RW, 'ulg2-mpm-p-soa');
  const gridOutH = alloc(2 * nodeCount * 16, RW, 'ulg2-mpm-grid-out');
  const cellCountsH = alloc(nodeCount * 4, RW, 'ulg2-mpm-cell-counts');
  const cellOffsetsH = alloc(nodeCount * 4, RW, 'ulg2-mpm-cell-offsets');
  const cellCursorsH = alloc(nodeCount * 4, RW, 'ulg2-mpm-cell-cursors');
  const cellSpanH = alloc(nodeCount * 8, RW, 'ulg2-mpm-cell-span');
  const blockSumsH = alloc(512 * 4, RW, 'ulg2-mpm-block-sums');
  const sortedPidxH = alloc(cap * 4, RW, 'ulg2-mpm-sorted-pidx');
  const activeMetaH = alloc(16, RW | GPU_USAGE.INDIRECT, 'ulg2-mpm-active-meta');
  const activeCidsH = alloc(maxActive * 4, RW, 'ulg2-mpm-active-cids');
  const cellActiveIdH = alloc(nodeCount * 4, RW, 'ulg2-mpm-cell-active-id');
  const cellCornersH = alloc(maxActive * 27 * cornerBytes, RW, 'ulg2-mpm-cell-corners');
  const partialsH = alloc(numRedWg * 3 * 16, RW, 'ulg2-mpm-red-partials');
  const metricsH = alloc(3 * 16, GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC, 'ulg2-mpm-metrics');
  const metricsReadH = alloc(3 * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'ulg2-mpm-metrics-read');

  // External world buffers wrapped & validated as opaque handles (Audit #1)
  const matBuf = world.materialBuf || world.materialsBuf;
  const matH = rt.ulg_gpu_arena_wrap(matBuf, 'world.materialBuf');
  const materialCount = Math.max(1, Math.floor((Number(matBuf?.size) || 128) / 128));
  const metaH = rt.ulg_gpu_arena_wrap(world.mpmMetaBuf, 'world.mpmMetaBuf');
  const aosH = world.mpmParticlesBuf ? rt.ulg_gpu_arena_wrap(world.mpmParticlesBuf, 'world.mpmParticlesBuf') : null;

  // Compile all v2 pipelines from Eshkol-emitted WGSL modules
  const pImport = aosH ? rt.ulg_gpu_pipeline_compile(mods.aos_soa_bridge, 'mpm_import_aos') : null;
  const pExport = aosH ? rt.ulg_gpu_pipeline_compile(mods.soa_to_aos, 'mpm_export_aos') : null;
  const pBinClear = rt.ulg_gpu_pipeline_compile(mods.bin_count, 'mpm_bin_clear');
  const pBinCount = rt.ulg_gpu_pipeline_compile(mods.bin_count, 'mpm_bin_count');
  const pScanBlocks = rt.ulg_gpu_pipeline_compile(mods.prefix_scan, 'mpm_scan_blocks');
  const pScanBlockSums = rt.ulg_gpu_pipeline_compile(mods.prefix_scan, 'mpm_scan_block_sums');
  const pScanAdd = rt.ulg_gpu_pipeline_compile(mods.prefix_scan, 'mpm_scan_add_offsets');
  const pScatter = rt.ulg_gpu_pipeline_compile(mods.bin_scatter, 'mpm_bin_scatter_idx');
  const pSort = rt.ulg_gpu_pipeline_compile(mods.cell_sort, 'mpm_cell_sort_idx');
  const pCellReduce = rt.ulg_gpu_pipeline_compile(mods.cell_reduce_p2g, 'mpm_cell_reduce_p2g');
  const pNodeCollect = rt.ulg_gpu_pipeline_compile(mods.node_collect_update, 'mpm_node_collect_update');
  const pG2p = rt.ulg_gpu_pipeline_compile(mods.g2p_svd, 'mpm_g2p_svd');
  const pRed1 = rt.ulg_gpu_pipeline_compile(mods.reduce_pass1, 'mpm_reduce_pass1');
  const pRed2 = rt.ulg_gpu_pipeline_compile(mods.reduce_pass2, 'mpm_reduce_pass2');

  // Bind groups (every stage <= 7/8 storage buffers!)
  const bgImport = pImport ? rt.ulg_gpu_bind_group_create(pImport, [[0, paramsH], [1, aosH], [2, pSoaH]]) : null;
  const bgExport = pExport ? rt.ulg_gpu_bind_group_create(pExport, [[0, paramsH], [1, pSoaH], [2, aosH]]) : null;
  const bgBinClear = rt.ulg_gpu_bind_group_create(pBinClear, [
    [0, paramsH], [2, cellCountsH], [3, sortedPidxH], [4, activeMetaH], [6, cellActiveIdH]
  ]);
  const bgBinCount = rt.ulg_gpu_bind_group_create(pBinCount, [
    [0, paramsH], [1, pSoaH], [2, cellCountsH], [4, activeMetaH], [5, activeCidsH], [6, cellActiveIdH]
  ]);
  const bgScanBlocks = rt.ulg_gpu_bind_group_create(pScanBlocks, [
    [0, paramsH], [1, cellCountsH], [2, cellOffsetsH], [3, blockSumsH]
  ]);
  const bgScanBlockSums = rt.ulg_gpu_bind_group_create(pScanBlockSums, [
    [0, paramsH], [3, blockSumsH]
  ]);
  const bgScanAdd = rt.ulg_gpu_bind_group_create(pScanAdd, [
    [0, paramsH], [1, cellCountsH], [2, cellOffsetsH], [3, blockSumsH], [4, cellCursorsH], [5, cellSpanH]
  ]);
  const bgScatter = rt.ulg_gpu_bind_group_create(pScatter, [
    [0, paramsH], [1, pSoaH], [2, cellCursorsH], [3, sortedPidxH]
  ]);
  const bgSort = rt.ulg_gpu_bind_group_create(pSort, [
    [0, paramsH], [1, activeMetaH], [2, activeCidsH], [3, cellSpanH], [4, sortedPidxH]
  ]);
  const bgCellReduce = rt.ulg_gpu_bind_group_create(pCellReduce, [
    [0, paramsH], [1, matH], [2, metaH], [3, activeCidsH],
    [4, cellSpanH], [5, sortedPidxH], [6, pSoaH], [7, cellCornersH]
  ]);
  const bgNodeCollect = rt.ulg_gpu_bind_group_create(pNodeCollect, [
    [0, paramsH], [1, cellActiveIdH], [2, cellCornersH], [3, gridOutH]
  ]);
  const bgG2p = rt.ulg_gpu_bind_group_create(pG2p, [
    [0, paramsH], [1, matH], [2, metaH], [3, sortedPidxH], [4, gridOutH], [5, pSoaH]
  ]);
  const bgRed1 = rt.ulg_gpu_bind_group_create(pRed1, [[0, paramsH], [1, pSoaH], [2, partialsH]]);
  const bgRed2 = rt.ulg_gpu_bind_group_create(pRed2, [[0, paramsH], [1, partialsH], [2, metricsH]]);

  const paramsBufData = new ArrayBuffer(224);
  const pu32 = new Uint32Array(paramsBufData);
  const pf32 = new Float32Array(paramsBufData);
  let importedOnce = Boolean(options.preloadedSoa);
  let paramsWrittenOnce = false;
  let disposed = false;
  let readInFlight = false;
  let lastTelemetry = {
    backend: 'eshkol-v2',
    precision: state.precision,
    hasReadback: false,
    activeCount: 0,
    moltenCount: 0,
    fracturedCount: 0,
    totalMassKg: 0,
    moltenMassKg: 0,
    maxTempK: 0,
    maxDamage: 0,
    maxEqPlastic: 0,
    kineticEnergyJ: 0,
    momentumKgMS: [0, 0, 0]
  };

  function writeParams(dtS) {
    const dtSub = Math.max(1e-6, Number(dtS) || 1 / 60) / state.substeps;
    pu32[0] = nx; pu32[1] = ny; pu32[2] = nz; pu32[3] = nodeCount;
    pu32[4] = cap; pu32[5] = world.solidElemCount || 0; pu32[6] = 0; pu32[7] = 0;
    pf32[8] = world.mpmGrid.domainMinM[0];
    pf32[9] = world.mpmGrid.domainMinM[1];
    pf32[10] = world.mpmGrid.domainMinM[2];
    pf32[11] = dtSub;
    pf32[12] = world.mpmGrid.dx;
    pf32[13] = world.mpmGrid.dy;
    pf32[14] = world.mpmGrid.dz;
    pf32[15] = Number.isFinite(world.gravityY) ? world.gravityY : -9.81;
    pf32[16] = state.massRefKg;
    pf32[17] = state.floorYM;
    pf32[18] = state.muFriction;
    pf32[19] = state.velDragS1;
    pf32[27] = state.ambientTempK;
    pu32[39] = materialCount; // spawn_cfg.w: material bank length clamp
    rt.ulg_gpu_arena_write(paramsH, paramsBufData);
    paramsWrittenOnce = true;
  }

  const wgCap = Math.max(1, Math.ceil(cap / 64));
  const wgNodes = Math.max(1, Math.ceil(nodeCount / 64));
  const wgClear = Math.max(wgCap, wgNodes);
  const wgScan = Math.max(1, Math.ceil(nodeCount / 512));
  const wgSortActive = Math.max(1, Math.ceil(maxActive / 64));
  const wg3x = Math.max(1, Math.ceil(nx / 4));
  const wg3y = Math.max(1, Math.ceil(ny / 4));
  const wg3z = Math.max(1, Math.ceil(nz / 4));
  const after = Object.freeze(Array.isArray(options.after) ? [...options.after] : []);

  const api = Object.freeze({
    id: 'unified-mlsmpm-continuum',
    lawNodeId: 'law:unified-mlsmpm-continuum:eshkol-v2',
    spatialAuthority: LAW_SPATIAL_AUTHORITIES.CANONICAL_SS_EPOCH,
    adapterMode: LAW_ADAPTER_MODES.COUPLED_FIELD_PARTICLE,
    reads: Object.freeze(['ss-epoch-state', 'mls-mpm-mechanics']),
    writes: Object.freeze(['mls-mpm-mechanics', 'op-out:unified-mlsmpm-continuum']),
    accumulates: Object.freeze([]),
    pairedVolumeState: Object.freeze({ v0Lane: 'p_soa.vel_v0.w', jLane: 'p_soa.f0_j.w' }),
    conservedQuantities: Object.freeze(['mass', 'momentum', 'energy']),
    validityDomain: Object.freeze({
      schroederChartAnchored: true,
      zeroCasDeterministic: true,
      precision: state.precision
    }),
    fallbackPolicy: LAW_FALLBACK_POLICIES.DORMANT_SKIP,
    after,
    backend: 'eshkol-v2',
    precision: state.precision,
    handles: Object.freeze({ pSoaH, gridOutH, activeMetaH, cellCornersH, metricsH, rt }),

    isActive: (w) => Boolean(w && w.hasMpm && w.mpmCapacity > 0),

    setParams(patch = {}) {
      if (!patch || typeof patch !== 'object') return;
      if (patch.substeps !== undefined && Number.isFinite(Number(patch.substeps))) {
        state.substeps = Math.max(1, Math.min(64, Math.trunc(Number(patch.substeps))));
      }
      if (patch.massRefKg !== undefined && Number.isFinite(Number(patch.massRefKg))) {
        state.massRefKg = Math.max(1e-4, Number(patch.massRefKg));
      }
      if (patch.floorYM !== undefined && Number.isFinite(Number(patch.floorYM))) {
        state.floorYM = Number(patch.floorYM);
      }
      if (patch.muFriction !== undefined && Number.isFinite(Number(patch.muFriction))) {
        state.muFriction = Math.max(0, Number(patch.muFriction));
      }
      if (patch.velDragS1 !== undefined && Number.isFinite(Number(patch.velDragS1))) {
        state.velDragS1 = Math.max(0, Number(patch.velDragS1));
      }
      if (patch.ambientTempK !== undefined && Number.isFinite(Number(patch.ambientTempK))) {
        state.ambientTempK = Math.max(1.9, Number(patch.ambientTempK));
      }
    },

    prepareStep(_w, dtS) {
      if (disposed) return;
      writeParams(dtS);
    },

    encodeStep(encoder, w, dtS, opts = {}) {
      return api.encode(encoder, w, dtS, opts);
    },

    encode(encoder, w, dtS, { readTelemetry = false } = {}) {
      if (disposed || cap <= 0 || (w && w.hasMpm === false)) return null;
      /* Audit #12: only upload params lazily if caller skipped prepareStep() */
      if (!paramsWrittenOnce) {
        writeParams(dtS);
      }

      const encH = rt.ulg_gpu_encoder_wrap(encoder);
      const dispatches = [];
      if (!importedOnce && pImport && bgImport) {
        dispatches.push([pImport, bgImport, wgCap, 1, 1]);
        importedOnce = true;
      }
      for (let s = 0; s < state.substeps; s += 1) {
        dispatches.push([pBinClear, bgBinClear, wgClear, 1, 1]);
        dispatches.push([pBinCount, bgBinCount, wgCap, 1, 1]);
        dispatches.push([pScanBlocks, bgScanBlocks, wgScan, 1, 1]);
        dispatches.push([pScanBlockSums, bgScanBlockSums, 1, 1, 1]);
        dispatches.push([pScanAdd, bgScanAdd, wgScan, 1, 1]);
        dispatches.push([pScatter, bgScatter, wgCap, 1, 1]);
        dispatches.push([pSort, bgSort, wgSortActive, 1, 1]);
        dispatches.push({ indirect: true, pipeH: pCellReduce, bgH: bgCellReduce, indirectBufH: activeMetaH, offsetBytes: 0 });
        dispatches.push([pNodeCollect, bgNodeCollect, wg3x, wg3y, wg3z]);
        dispatches.push([pG2p, bgG2p, wgCap, 1, 1]);
      }
      if (state.syncAosEachStep && pExport && bgExport) {
        dispatches.push([pExport, bgExport, wgCap, 1, 1]);
      }

      const metricsReadBuf = rt.ulg_gpu_arena_get(metricsReadH);
      const canRead = Boolean(readTelemetry && !readInFlight && metricsReadBuf.mapState === 'unmapped');
      if (canRead) {
        dispatches.push([pRed1, bgRed1, numRedWg, 1, 1]);
        dispatches.push([pRed2, bgRed2, 1, 1, 1]);
      }
      rt.ulg_gpu_dispatch_pass(encH, dispatches, 'ulg2-eshkol-mpm-v2-batch');
      rt.ulg_gpu_encoder_release(encH);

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
              backend: 'eshkol-v2',
              precision: state.precision,
              hasReadback: true,
              activeCount: Math.round(f[0]),
              totalMassKg: f[1],
              kineticEnergyJ: f[2],
              maxTempK: f[3],
              momentumKgMS: [f[4], f[5], f[6]],
              moltenMassKg: f[7],
              moltenCount: Math.round(f[8]),
              fracturedCount: Math.round(f[9]),
              maxDamage: f[10],
              maxEqPlastic: f[11]
            };
            return lastTelemetry;
          } catch {
            /* Audit #11: never leak unhandled rejection when disposed mid-mapAsync */
            try { if (metricsReadBuf.mapState === 'mapped') metricsReadBuf.unmap(); } catch {}
            return lastTelemetry;
          } finally {
            readInFlight = false;
          }
        };
      }
      return null;
    },

    getTelemetry: () => ({ ...lastTelemetry }),

    dispose() {
      if (disposed) return;
      disposed = true;
      rt.ulg_gpu_destroy_owned(owned);
    }
  });

  return api;
}

/**
 * PeerCompute GPUHubManager resident-stage adapter (`peercompute.gpu.resident-stage-executor.v0`).
 * Plugs directly into PeerCompute's `GPUHubManager` without JSPI in the inner loop.
 */
export function createPeerComputeEshkolMpmStage({ hub, world, wgslSource, options = {} }) {
  const op = createUnifiedMlsMpmEshkolV2Operator(world, { ...options, hub, wgslSource });
  const stageId = 'ulg2.eshkol.mlsmpm.step';
  if (hub && typeof hub.registerResidentStageExecutor === 'function') {
    hub.registerResidentStageExecutor(stageId, ({ encoder, dt, readTelemetry = false }) => {
      op.prepareStep(world, dt);
      return op.encodeStep(encoder, world, dt, { readTelemetry });
    });
  }
  return {
    stageId,
    operator: op,
    runStage({ encoder, dt, readTelemetry = false }) {
      op.prepareStep(world, dt);
      return op.encodeStep(encoder, world, dt, { readTelemetry });
    },
    dispose() {
      op.dispose();
    }
  };
}

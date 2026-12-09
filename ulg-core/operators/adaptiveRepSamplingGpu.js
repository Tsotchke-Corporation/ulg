/**
 * @file adaptiveRepSamplingGpu.js
 * @brief ULG 2.0 Step 4C — Gradient-Driven Adaptive Spatial Representative
 *        Sampling (GPU-Resident Split / Merge LOD) WebGPU Operator.
 *
 * Dynamically refines high thermal/velocity gradient fronts down to
 * `repWeight = 1.0` and coarsens quiescent bulk interiors up to
 * `repWeight in [8.0 .. 64.0]` with `r_rep = r_phys * cbrt(repWeight)` and
 * exact conservation of total mass, linear momentum, center-of-mass, and total
 * energy (including kinetic-to-enthalpy dissipation during merges).
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';
import { splitEmittedWgslModules } from './unifiedMlsMpmEshkolV2Gpu.js';
import { packSf64MaterialTable } from './mpmFullSf64Gpu.js';

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

export function createAdaptiveRepSamplingOperator(device, config) {
  if (!device) throw new TypeError('[adaptive-rep-lod] GPUDevice is required');
  if (!config?.wgslSource || typeof config.wgslSource !== 'string') {
    throw new TypeError('[adaptive-rep-lod] config.wgslSource emitted by eshkol_emit_adaptive_rep_lod_wgsl is required');
  }

  const cap = Math.max(64, Math.trunc(Number(config.cap) || 8192));
  const nx = Math.max(4, Math.trunc(Number(config.nx) || 16));
  const ny = Math.max(4, Math.trunc(Number(config.ny) || 16));
  const nz = Math.max(4, Math.trunc(Number(config.nz) || 16));
  const nodeCount = nx * ny * nz;
  if (cap > 65536 || nodeCount > 65536) {
    throw new RangeError('[adaptive-rep-lod] cap and nodeCount must each be <= 65536');
  }

  const dx = Number(config.dx) || 0.01;
  const domMin = config.domMin || [0, 0, 0];
  const domMax = config.domMax || [domMin[0] + nx * dx, domMin[1] + ny * dx, domMin[2] + nz * dx];
  const materials = config.materials || [{ rho0: 1000, kBulk: 1e9, gShear: 0, cp: 2100, kCond: 2.2, tMelt: 273.15, dhFus: 3.34e5 }];
  const matCount = materials.length;

  const rt = createUlgGpuHandleRuntime(device, { hub: config.hub || null });
  const mods = splitEmittedWgslModules(config.wgslSource);
  const owned = [];
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const paramsH = alloc(80, GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST, 'lod-params');
  const matH = alloc(matCount * 16 * 4, RW, 'lod-materials');
  const pLodH = alloc(4 * cap * 16, RW, 'lod-p-soa');
  const pMetaH = alloc(cap * 16, RW, 'lod-p-meta');
  const pLodTmpH = alloc(4 * cap * 16, RW, 'lod-p-soa-tmp');
  const pMetaTmpH = alloc(cap * 16, RW, 'lod-p-meta-tmp');
  const countersH = alloc(8 * 4, RW, 'lod-counters');

  const cellCountsH = alloc(nodeCount * 4, RW, 'lod-cell-counts');
  const cellOffsetsH = alloc(nodeCount * 4, RW, 'lod-cell-offsets');
  const blockSumsH = alloc(256 * 4, RW, 'lod-block-sums');
  const cellCursorsH = alloc(nodeCount * 4, RW, 'lod-cell-cursors');
  const cellSpanH = alloc(nodeCount * 8, RW, 'lod-cell-span');
  const sortedPidxH = alloc(cap * 4, RW, 'lod-sorted-pidx');
  const cellFieldsH = alloc(2 * nodeCount * 16, RW, 'lod-cell-fields');

  const pOffsetsH = alloc(cap * 4, RW, 'lod-compact-offsets');
  const pBlockSumsH = alloc(256 * 4, RW, 'lod-compact-block-sums');

  rt.ulg_gpu_arena_write(matH, packSf64MaterialTable(materials));

  const pBinClear = rt.ulg_gpu_pipeline_compile(mods.lod_bin_clear, 'lod_bin_clear');
  const pBinCount = rt.ulg_gpu_pipeline_compile(mods.lod_bin_count, 'lod_bin_count');
  const pScanBlocks = rt.ulg_gpu_pipeline_compile(mods.lod_scan_blocks, 'lod_scan_blocks');
  const pScanSums = rt.ulg_gpu_pipeline_compile(mods.lod_scan_sums, 'lod_scan_sums');
  const pScanAdd = rt.ulg_gpu_pipeline_compile(mods.lod_scan_add, 'lod_scan_add');
  const pScatter = rt.ulg_gpu_pipeline_compile(mods.lod_bin_scatter, 'lod_bin_scatter');
  const pCellStats = rt.ulg_gpu_pipeline_compile(mods.lod_cell_stats, 'lod_cell_stats');
  const pEvalGrad = rt.ulg_gpu_pipeline_compile(mods.lod_eval_gradients, 'lod_eval_gradients');
  const pPrepSplit = rt.ulg_gpu_pipeline_compile(mods.lod_prep_split, 'lod_prep_split');
  const pSplit = rt.ulg_gpu_pipeline_compile(mods.lod_split, 'lod_split');
  const pMergeIntra = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_intra');
  const pMergeX = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_x');
  const pMergeY = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_y');
  const pMergeZ = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_z');
  const pMergeXOdd = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_x_odd');
  const pMergeYOdd = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_y_odd');
  const pMergeZOdd = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_z_odd');
  const pMergeX2 = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_x2');
  const pMergeY2 = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_y2');
  const pMergeZ2 = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_z2');
  const pMergeX2Odd = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_x2_odd');
  const pMergeY2Odd = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_y2_odd');
  const pMergeZ2Odd = rt.ulg_gpu_pipeline_compile(mods.lod_merge, 'lod_merge_z2_odd');
  const pClearMetaDst = rt.ulg_gpu_pipeline_compile(mods.lod_clear_meta_dst, 'lod_clear_meta_dst');
  const pCScanBlocks = rt.ulg_gpu_pipeline_compile(mods.lod_compact_scan_blocks, 'lod_compact_scan_blocks');
  const pCScanSums = rt.ulg_gpu_pipeline_compile(mods.lod_compact_scan_sums, 'lod_compact_scan_sums');
  const pCScatter = rt.ulg_gpu_pipeline_compile(mods.lod_compact_scatter, 'lod_compact_scatter');

  const bgBinClear = rt.ulg_gpu_bind_group_create(pBinClear, [[0, paramsH], [1, cellCountsH]]);
  const bgBinCount = rt.ulg_gpu_bind_group_create(pBinCount, [
    [0, paramsH], [1, pLodH], [2, pMetaH], [3, cellCountsH]
  ]);
  const bgScanBlocks = rt.ulg_gpu_bind_group_create(pScanBlocks, [
    [0, paramsH], [1, cellCountsH], [2, cellOffsetsH], [3, blockSumsH]
  ]);
  const bgScanSums = rt.ulg_gpu_bind_group_create(pScanSums, [[0, paramsH], [1, blockSumsH]]);
  const bgScanAdd = rt.ulg_gpu_bind_group_create(pScanAdd, [
    [0, paramsH], [1, cellCountsH], [2, cellOffsetsH], [3, blockSumsH], [4, cellCursorsH], [5, cellSpanH]
  ]);
  const bgScatter = rt.ulg_gpu_bind_group_create(pScatter, [
    [0, paramsH], [1, pMetaH], [2, cellCursorsH], [3, sortedPidxH]
  ]);
  const bgCellStats = rt.ulg_gpu_bind_group_create(pCellStats, [
    [0, paramsH], [1, pLodH], [2, cellSpanH], [3, sortedPidxH], [4, cellFieldsH]
  ]);
  const bgEvalGrad = rt.ulg_gpu_bind_group_create(pEvalGrad, [
    [0, paramsH], [1, cellFieldsH], [2, pLodH], [3, pMetaH]
  ]);
  const bgPrepSplit = rt.ulg_gpu_bind_group_create(pPrepSplit, [[0, paramsH], [1, countersH]]);
  const bgSplit = rt.ulg_gpu_bind_group_create(pSplit, [
    [0, paramsH], [1, cellFieldsH], [2, pLodH], [3, pMetaH], [4, countersH]
  ]);
  const mergeEntries = [
    [0, paramsH], [1, matH], [2, cellSpanH], [3, sortedPidxH], [4, pLodH], [5, pMetaH], [6, countersH]
  ];
  const bgMergeIntra = rt.ulg_gpu_bind_group_create(pMergeIntra, mergeEntries);
  const bgMergeX = rt.ulg_gpu_bind_group_create(pMergeX, mergeEntries);
  const bgMergeY = rt.ulg_gpu_bind_group_create(pMergeY, mergeEntries);
  const bgMergeZ = rt.ulg_gpu_bind_group_create(pMergeZ, mergeEntries);
  const bgMergeXOdd = rt.ulg_gpu_bind_group_create(pMergeXOdd, mergeEntries);
  const bgMergeYOdd = rt.ulg_gpu_bind_group_create(pMergeYOdd, mergeEntries);
  const bgMergeZOdd = rt.ulg_gpu_bind_group_create(pMergeZOdd, mergeEntries);
  const bgMergeX2 = rt.ulg_gpu_bind_group_create(pMergeX2, mergeEntries);
  const bgMergeY2 = rt.ulg_gpu_bind_group_create(pMergeY2, mergeEntries);
  const bgMergeZ2 = rt.ulg_gpu_bind_group_create(pMergeZ2, mergeEntries);
  const bgMergeX2Odd = rt.ulg_gpu_bind_group_create(pMergeX2Odd, mergeEntries);
  const bgMergeY2Odd = rt.ulg_gpu_bind_group_create(pMergeY2Odd, mergeEntries);
  const bgMergeZ2Odd = rt.ulg_gpu_bind_group_create(pMergeZ2Odd, mergeEntries);

  const bgClearMetaDst = rt.ulg_gpu_bind_group_create(pClearMetaDst, [[0, paramsH], [1, pMetaTmpH]]);
  const bgCScanBlocks = rt.ulg_gpu_bind_group_create(pCScanBlocks, [
    [0, paramsH], [1, pMetaH], [2, pOffsetsH], [3, pBlockSumsH]
  ]);
  const bgCScanSums = rt.ulg_gpu_bind_group_create(pCScanSums, [
    [0, paramsH], [1, pBlockSumsH], [2, countersH]
  ]);
  const bgCScatter = rt.ulg_gpu_bind_group_create(pCScatter, [
    [0, paramsH], [1, pLodH], [2, pMetaH], [3, pOffsetsH], [4, pBlockSumsH], [5, pLodTmpH], [6, pMetaTmpH]
  ]);

  const paramsBuf = new ArrayBuffer(80);
  const pu32 = new Uint32Array(paramsBuf);
  const pf32 = new Float32Array(paramsBuf);

  function writeParams({
    gradTThresh = 5000.0,
    gradVThresh = 25.0,
    mergeGradMax = 0.25,
    maxRepWeight = 64.0
  } = {}) {
    pu32[0] = cap;
    pu32[1] = nx;
    pu32[2] = ny;
    pu32[3] = nz;
    pu32[4] = nodeCount;
    pu32[5] = matCount;
    pu32[6] = 0; // ds_zero_mask
    pu32[7] = 0;
    pf32[8] = domMin[0]; pf32[9] = domMin[1]; pf32[10] = domMin[2]; pf32[11] = dx;
    pf32[12] = domMax[0]; pf32[13] = domMax[1]; pf32[14] = domMax[2]; pf32[15] = 1.0 / dx;
    pf32[16] = gradTThresh; pf32[17] = gradVThresh; pf32[18] = mergeGradMax; pf32[19] = maxRepWeight;
    rt.ulg_gpu_arena_write(paramsH, paramsBuf);
  }

  function uploadParticles(particles) {
    const n = Math.min(cap, particles.length);
    const pLod = new Float32Array(4 * cap * 4);
    const pMeta = new Uint32Array(cap * 4);
    for (let i = 0; i < n; i += 1) {
      const p = particles[i];
      const repW = Math.max(1.0, Number(p.repWeight) || 1.0);
      const rPhys = Number(p.rPhys) || 0.001;
      const rRep = rPhys * Math.cbrt(repW);
      const mPhys = Number(p.mPhys) || (Number(p.mass) / repW);
      const mass = Number(p.mass) || (mPhys * repW);

      const o0 = i * 4;
      pLod[o0 + 0] = p.x; pLod[o0 + 1] = p.y; pLod[o0 + 2] = p.z; pLod[o0 + 3] = mass;
      const o1 = (cap + i) * 4;
      pLod[o1 + 0] = p.vx ?? 0; pLod[o1 + 1] = p.vy ?? 0; pLod[o1 + 2] = p.vz ?? 0; pLod[o1 + 3] = p.h;
      const o2 = (2 * cap + i) * 4;
      pLod[o2 + 0] = p.tempK; pLod[o2 + 1] = repW; pLod[o2 + 2] = rPhys; pLod[o2 + 3] = rRep;
      const o3 = (3 * cap + i) * 4;
      pLod[o3 + 0] = 0; pLod[o3 + 1] = 0; pLod[o3 + 2] = 0; pLod[o3 + 3] = mPhys;

      const mo = i * 4;
      pMeta[mo + 0] = 1; // active
      pMeta[mo + 1] = p.matId ?? 0;
      pMeta[mo + 2] = 0;
      pMeta[mo + 3] = 0;
    }
    const counters = new Uint32Array([n, n, 0, 0, n, 0, 0, 0]);
    rt.ulg_gpu_arena_write(pLodH, pLod);
    rt.ulg_gpu_arena_write(pMetaH, pMeta);
    rt.ulg_gpu_arena_write(countersH, counters);
  }

  const wgNodes64 = Math.ceil(nodeCount / 64);
  const wgNodes256 = Math.ceil(nodeCount / 256);
  const wgCap64 = Math.ceil(cap / 64);
  const wgCap256 = Math.ceil(cap / 256);

  function encodeLodCycles(encoder, cycles = 1) {
    const pLodBuf = rt.ulg_gpu_arena_get(pLodH);
    const pMetaBuf = rt.ulg_gpu_arena_get(pMetaH);
    const pLodTmpBuf = rt.ulg_gpu_arena_get(pLodTmpH);
    const pMetaTmpBuf = rt.ulg_gpu_arena_get(pMetaTmpH);

    const pushRebin = (list) => {
      list.push(
        [pBinClear, bgBinClear, wgNodes64],
        [pBinCount, bgBinCount, wgCap64],
        [pScanBlocks, bgScanBlocks, wgNodes256],
        [pScanSums, bgScanSums, 1],
        [pScanAdd, bgScanAdd, wgNodes256],
        [pScatter, bgScatter, wgCap64]
      );
    };

    for (let c = 0; c < cycles; c += 1) {
      const encH = rt.ulg_gpu_encoder_wrap(encoder);
      const dispatches = [];
      pushRebin(dispatches);
      dispatches.push(
        [pCellStats, bgCellStats, wgNodes64],
        [pEvalGrad, bgEvalGrad, wgCap64],
        [pPrepSplit, bgPrepSplit, 1],
        [pSplit, bgSplit, wgCap64]
      );
      // Re-bin after split and between orthogonal merge phases so cell_span/sorted_pidx stay strictly current
      pushRebin(dispatches);
      dispatches.push(
        [pMergeIntra, bgMergeIntra, wgNodes64],
        [pMergeX, bgMergeX, wgNodes64]
      );
      pushRebin(dispatches);
      dispatches.push([pMergeXOdd, bgMergeXOdd, wgNodes64]);
      pushRebin(dispatches);
      dispatches.push(
        [pMergeIntra, bgMergeIntra, wgNodes64],
        [pMergeY, bgMergeY, wgNodes64]
      );
      pushRebin(dispatches);
      dispatches.push([pMergeYOdd, bgMergeYOdd, wgNodes64]);
      pushRebin(dispatches);
      dispatches.push(
        [pMergeIntra, bgMergeIntra, wgNodes64],
        [pMergeZ, bgMergeZ, wgNodes64]
      );
      pushRebin(dispatches);
      dispatches.push([pMergeZOdd, bgMergeZOdd, wgNodes64]);
      pushRebin(dispatches);
      dispatches.push([pMergeX2, bgMergeX2, wgNodes64]);
      pushRebin(dispatches);
      dispatches.push([pMergeX2Odd, bgMergeX2Odd, wgNodes64]);
      pushRebin(dispatches);
      dispatches.push([pMergeY2, bgMergeY2, wgNodes64]);
      pushRebin(dispatches);
      dispatches.push([pMergeY2Odd, bgMergeY2Odd, wgNodes64]);
      pushRebin(dispatches);
      dispatches.push([pMergeZ2, bgMergeZ2, wgNodes64]);
      pushRebin(dispatches);
      dispatches.push(
        [pMergeZ2Odd, bgMergeZ2Odd, wgNodes64],
        [pClearMetaDst, bgClearMetaDst, wgCap256],
        [pCScanBlocks, bgCScanBlocks, wgCap256],
        [pCScanSums, bgCScanSums, 1],
        [pCScatter, bgCScatter, wgCap256]
      );
      rt.ulg_gpu_dispatch_pass(encH, dispatches, `adaptive-lod-cycle-${c}`);
      rt.ulg_gpu_encoder_release(encH);

      encoder.copyBufferToBuffer(pLodTmpBuf, 0, pLodBuf, 0, 4 * cap * 16);
      encoder.copyBufferToBuffer(pMetaTmpBuf, 0, pMetaBuf, 0, cap * 16);
    }
  }

  async function runLodCycles(cycles = 1, paramOpts = null) {
    if (paramOpts) writeParams(paramOpts);
    const enc = device.createCommandEncoder({ label: 'adaptive-lod-cycles' });
    encodeLodCycles(enc, cycles);
    device.queue.submit([enc.finish()]);
    await device.queue.onSubmittedWorkDone();
    return readbackDiagnostics();
  }

  async function readbackDiagnostics() {
    const rbLod = device.createBuffer({ size: 4 * cap * 16, usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST });
    const rbMeta = device.createBuffer({ size: cap * 16, usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST });
    const rbCnt = device.createBuffer({ size: 32, usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST });
    const enc = device.createCommandEncoder({ label: 'adaptive-lod-readback' });
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(pLodH), 0, rbLod, 0, 4 * cap * 16);
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(pMetaH), 0, rbMeta, 0, cap * 16);
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(countersH), 0, rbCnt, 0, 32);
    device.queue.submit([enc.finish()]);

    await Promise.all([
      rbLod.mapAsync(GPUMapMode.READ),
      rbMeta.mapAsync(GPUMapMode.READ),
      rbCnt.mapAsync(GPUMapMode.READ)
    ]);
    const lod = new Float32Array(rbLod.getMappedRange().slice(0));
    const meta = new Uint32Array(rbMeta.getMappedRange().slice(0));
    const cnt = new Uint32Array(rbCnt.getMappedRange().slice(0));
    rbLod.unmap(); rbLod.destroy();
    rbMeta.unmap(); rbMeta.destroy();
    rbCnt.unmap(); rbCnt.destroy();

    let activeCount = 0;
    let totalMass = 0.0;
    let px = 0.0, py = 0.0, pz = 0.0;
    let comX = 0.0, comY = 0.0, comZ = 0.0;
    let totalEnthalpy = 0.0;
    let totalKinetic = 0.0;
    let minRepW = Infinity;
    let maxRepW = -Infinity;
    let countRep1 = 0;
    let countRepGe8 = 0;
    let maxRadiusErr = 0;
    let nanCount = 0;
    const particles = [];

    for (let i = 0; i < cap; i += 1) {
      const mo = i * 4;
      if (meta[mo + 0] === 0) continue;
      activeCount += 1;

      const o0 = i * 4;
      const o1 = (cap + i) * 4;
      const o2 = (2 * cap + i) * 4;
      const o3 = (3 * cap + i) * 4;

      const x = lod[o0 + 0], y = lod[o0 + 1], z = lod[o0 + 2], m = lod[o0 + 3];
      const vx = lod[o1 + 0], vy = lod[o1 + 1], vz = lod[o1 + 2], h = lod[o1 + 3];
      const tempK = lod[o2 + 0], repW = lod[o2 + 1], rPhys = lod[o2 + 2], rRep = lod[o2 + 3];
      const gradT = lod[o3 + 0], gradV = lod[o3 + 1], gradMetric = lod[o3 + 2];

      if (!Number.isFinite(x) || !Number.isFinite(m) || !Number.isFinite(h) ||
          !Number.isFinite(vx) || !Number.isFinite(repW) || !Number.isFinite(rRep)) {
        nanCount += 1;
      }

      totalMass += m;
      px += m * vx; py += m * vy; pz += m * vz;
      comX += m * x; comY += m * y; comZ += m * z;
      totalEnthalpy += m * h;
      totalKinetic += 0.5 * m * (vx * vx + vy * vy + vz * vz);

      if (repW < minRepW) minRepW = repW;
      if (repW > maxRepW) maxRepW = repW;
      if (repW <= 1.01) countRep1 += 1;
      if (repW >= 7.99) countRepGe8 += 1;

      const expectedR = rPhys * Math.cbrt(Math.max(1.0, repW));
      const rErr = Math.abs(rRep - expectedR) / Math.max(1e-12, expectedR);
      if (rErr > maxRadiusErr) maxRadiusErr = rErr;

      particles.push({
        x, y, z, m, vx, vy, vz, h, tempK, repW, rPhys, rRep,
        gradT, gradV, gradMetric, matId: meta[mo + 1]
      });
    }

    if (totalMass > 0) {
      comX /= totalMass; comY /= totalMass; comZ /= totalMass;
    }

    return {
      activeCount,
      liveCounter: cnt[0],
      splitCount: cnt[2],
      mergeCount: cnt[3],
      totalMass,
      momentum: [px, py, pz],
      centerOfMass: [comX, comY, comZ],
      totalEnthalpy,
      totalKinetic,
      totalEnergy: totalEnthalpy + totalKinetic,
      minRepW,
      maxRepW,
      countRep1,
      countRepGe8,
      maxRadiusErr,
      nanCount,
      particles
    };
  }

  function dispose() {
    rt.ulg_gpu_destroy_owned(owned);
  }

  return {
    cap, nx, ny, nz, nodeCount,
    writeParams,
    uploadParticles,
    encodeLodCycles,
    runLodCycles,
    readbackDiagnostics,
    dispose
  };
}

/**
 * @file mpmFullSf64Gpu.js
 * @brief ULG 2.0 Step 4A — Full-State Double-Single (`hi + lo`, 48-53 bit `sf64`)
 *        WebGPU MLS-MPM Operator with Exact Dekker/Knuth `two_sum` / Veltkamp
 *        `two_prod` Particle Coordinates, Velocities, 3x3 Deformation `F_hi/lo`,
 *        and Conservative Stefan Enthalpy Mode.
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';
import { splitEmittedWgslModules } from './unifiedMlsMpmEshkolV2Gpu.js';

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

export function splitF64ToDs(val) {
  const hi = Math.fround(val);
  const lo = Math.fround(val - hi);
  return [hi, lo];
}

export function packSf64MaterialTable(materials) {
  const count = Math.max(1, materials.length);
  const data = new Float32Array(count * 16);
  for (let i = 0; i < count; i += 1) {
    const m = materials[i];
    const o = i * 16;
    data[o + 0] = Number(m.rho0) || 1000.0;
    data[o + 1] = Number(m.kBulk) || 1.0e9;
    data[o + 2] = Number(m.gShear) || 0.0;
    data[o + 3] = Number(m.cp) || 1000.0;
    data[o + 4] = Number(m.kCond) || 1.0;
    data[o + 5] = Number(m.tMelt) || 273.15;
    data[o + 6] = Number(m.dhFus) || 0.0;
    data[o + 7] = Number(m.tBoil) || 373.15;
    data[o + 8] = Number(m.stiffnessTait) || 2.2e9;
    data[o + 9] = Number(m.gammaTait) || 7.0;
    data[o + 10] = Number(m.yieldStress) || 1.0e8;
    data[o + 11] = Number(m.condScale) || 1.0;
  }
  return data;
}

export function packSf64Particles(particles, cap) {
  const n = Math.min(cap, particles.length);
  const soa = new Float32Array(10 * cap * 4);
  for (let i = 0; i < n; i += 1) {
    const p = particles[i];
    const px = Array.isArray(p.posDsX) ? p.posDsX : splitF64ToDs(p.x ?? 0);
    const py = Array.isArray(p.posDsY) ? p.posDsY : splitF64ToDs(p.y ?? 0);
    const pz = Array.isArray(p.posDsZ) ? p.posDsZ : splitF64ToDs(p.z ?? 0);
    const hDs = Array.isArray(p.hDs) ? p.hDs : splitF64ToDs(p.h ?? 0);
    const vx = Array.isArray(p.velDsX) ? p.velDsX : splitF64ToDs(p.vx ?? 0);
    const vy = Array.isArray(p.velDsY) ? p.velDsY : splitF64ToDs(p.vy ?? 0);
    const vz = Array.isArray(p.velDsZ) ? p.velDsZ : splitF64ToDs(p.vz ?? 0);
    const mDs = Array.isArray(p.massDs) ? p.massDs : splitF64ToDs(p.mass ?? 0);

    const o0 = i * 4;
    soa[o0 + 0] = px[0]; soa[o0 + 1] = py[0]; soa[o0 + 2] = pz[0]; soa[o0 + 3] = hDs[0];
    const o1 = (cap + i) * 4;
    soa[o1 + 0] = px[1]; soa[o1 + 1] = py[1]; soa[o1 + 2] = pz[1]; soa[o1 + 3] = hDs[1];
    const o2 = (2 * cap + i) * 4;
    soa[o2 + 0] = vx[0]; soa[o2 + 1] = vy[0]; soa[o2 + 2] = vz[0]; soa[o2 + 3] = mDs[0];
    const o3 = (3 * cap + i) * 4;
    soa[o3 + 0] = vx[1]; soa[o3 + 1] = vy[1]; soa[o3 + 2] = vz[1]; soa[o3 + 3] = mDs[1];

    // Identity 3x3 deformation gradient F_hi[9], F_lo[9]
    const F = p.F || [1, 0, 0, 0, 1, 0, 0, 0, 1];
    const f00 = splitF64ToDs(F[0]); const f10 = splitF64ToDs(F[1]); const f20 = splitF64ToDs(F[2]);
    const f01 = splitF64ToDs(F[3]); const f11 = splitF64ToDs(F[4]); const f21 = splitF64ToDs(F[5]);
    const f02 = splitF64ToDs(F[6]); const f12 = splitF64ToDs(F[7]); const f22 = splitF64ToDs(F[8]);
    const J = splitF64ToDs(p.J ?? 1.0);

    const o4 = (4 * cap + i) * 4;
    soa[o4 + 0] = f00[0]; soa[o4 + 1] = f10[0]; soa[o4 + 2] = f20[0]; soa[o4 + 3] = J[0];
    const o5 = (5 * cap + i) * 4;
    soa[o5 + 0] = f01[0]; soa[o5 + 1] = f11[0]; soa[o5 + 2] = f21[0]; soa[o5 + 3] = J[1];
    const o6 = (6 * cap + i) * 4;
    soa[o6 + 0] = f02[0]; soa[o6 + 1] = f12[0]; soa[o6 + 2] = f22[0]; soa[o6 + 3] = p.meltF ?? 0.0;
    const o7 = (7 * cap + i) * 4;
    soa[o7 + 0] = f00[1]; soa[o7 + 1] = f10[1]; soa[o7 + 2] = f20[1]; soa[o7 + 3] = p.tempK ?? 300.0;
    const o8 = (8 * cap + i) * 4;
    soa[o8 + 0] = f01[1]; soa[o8 + 1] = f11[1]; soa[o8 + 2] = f21[1]; soa[o8 + 3] = p.vol0 ?? 1.0e-6;
    const o9 = (9 * cap + i) * 4;
    soa[o9 + 0] = f02[1]; soa[o9 + 1] = f12[1]; soa[o9 + 2] = f22[1]; soa[o9 + 3] = p.matId ?? 0;
  }
  return soa;
}

export function createMpmFullSf64Operator(device, config) {
  if (!device) throw new TypeError('[mpm-full-sf64] GPUDevice is required');
  if (!config?.wgslSource || typeof config.wgslSource !== 'string') {
    throw new TypeError('[mpm-full-sf64] config.wgslSource emitted by eshkol_emit_mpm_full_sf64_wgsl is required');
  }

  const cap = Math.max(1, Math.trunc(Number(config.cap) || 0));
  const nx = Math.max(4, Math.trunc(Number(config.nx) || 16));
  const ny = Math.max(4, Math.trunc(Number(config.ny) || 16));
  const nz = Math.max(4, Math.trunc(Number(config.nz) || 16));
  const nodeCount = nx * ny * nz;
  if (nodeCount > 65536) {
    throw new RangeError(`[mpm-full-sf64] nodeCount ${nodeCount} exceeds 2-level scan limit 65536`);
  }

  const dx = Number(config.dx) || 0.01;
  const domMinHi = config.domMinHi || [0, 0, 0];
  const domMinLo = config.domMinLo || [0, 0, 0];
  const materials = config.materials || [{ rho0: 1000, kBulk: 1e9, gShear: 0, cp: 4184, kCond: 0.6, tMelt: 273.15, dhFus: 3.34e5 }];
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
  const paramsH = alloc(96, GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST, 'sf64-params');
  const pSoaH = alloc(10 * cap * 16, RW, 'sf64-p-soa');
  const matH = alloc(matCount * 16 * 4, RW, 'sf64-materials');
  const cellCountsH = alloc(nodeCount * 4, RW, 'sf64-cell-counts');
  const cellOffsetsH = alloc(nodeCount * 4, RW, 'sf64-cell-offsets');
  const blockSumsH = alloc(256 * 4, RW, 'sf64-block-sums');
  const cellCursorsH = alloc(nodeCount * 4, RW, 'sf64-cell-cursors');
  const cellSpanH = alloc(nodeCount * 8, RW, 'sf64-cell-span');
  const sortedPidxH = alloc(cap * 4, RW, 'sf64-sorted-pidx');
  const gridP2gH = alloc(5 * nodeCount * 16, RW, 'sf64-grid-p2g');
  const gridOutH = alloc(3 * nodeCount * 16, RW, 'sf64-grid-out');

  rt.ulg_gpu_arena_write(matH, packSf64MaterialTable(materials));

  const pBinClear = rt.ulg_gpu_pipeline_compile(mods.sf64_bin_clear, 'sf64_bin_clear');
  const pBinCount = rt.ulg_gpu_pipeline_compile(mods.sf64_bin_count, 'sf64_bin_count');
  const pScanBlocks = rt.ulg_gpu_pipeline_compile(mods.sf64_scan_blocks, 'sf64_scan_blocks');
  const pScanSums = rt.ulg_gpu_pipeline_compile(mods.sf64_scan_sums, 'sf64_scan_sums');
  const pScanAdd = rt.ulg_gpu_pipeline_compile(mods.sf64_scan_add, 'sf64_scan_add');
  const pScatter = rt.ulg_gpu_pipeline_compile(mods.sf64_bin_scatter, 'sf64_bin_scatter');
  const pSort = rt.ulg_gpu_pipeline_compile(mods.sf64_cell_sort, 'sf64_cell_sort');
  const pP2g = rt.ulg_gpu_pipeline_compile(mods.sf64_p2g_gather, 'sf64_p2g_gather');
  const pGrid = rt.ulg_gpu_pipeline_compile(mods.sf64_grid_update, 'sf64_grid_update');
  const pG2p = rt.ulg_gpu_pipeline_compile(mods.sf64_g2p_advect, 'sf64_g2p_advect');

  const bgBinClear = rt.ulg_gpu_bind_group_create(pBinClear, [[0, paramsH], [1, cellCountsH]]);
  const bgBinCount = rt.ulg_gpu_bind_group_create(pBinCount, [[0, paramsH], [1, pSoaH], [2, cellCountsH]]);
  const bgScanBlocks = rt.ulg_gpu_bind_group_create(pScanBlocks, [
    [0, paramsH], [1, cellCountsH], [2, cellOffsetsH], [3, blockSumsH]
  ]);
  const bgScanSums = rt.ulg_gpu_bind_group_create(pScanSums, [[0, paramsH], [1, blockSumsH]]);
  const bgScanAdd = rt.ulg_gpu_bind_group_create(pScanAdd, [
    [0, paramsH], [1, cellCountsH], [2, cellOffsetsH], [3, blockSumsH], [4, cellCursorsH], [5, cellSpanH]
  ]);
  const bgScatter = rt.ulg_gpu_bind_group_create(pScatter, [
    [0, paramsH], [1, pSoaH], [2, cellCursorsH], [3, sortedPidxH]
  ]);
  const bgSort = rt.ulg_gpu_bind_group_create(pSort, [[0, paramsH], [1, cellSpanH], [2, sortedPidxH]]);
  const bgP2g = rt.ulg_gpu_bind_group_create(pP2g, [
    [0, paramsH], [1, pSoaH], [2, matH], [3, cellSpanH], [4, sortedPidxH], [5, gridP2gH]
  ]);
  const bgGrid = rt.ulg_gpu_bind_group_create(pGrid, [[0, paramsH], [1, gridP2gH], [2, gridOutH]]);
  const bgG2p = rt.ulg_gpu_bind_group_create(pG2p, [[0, paramsH], [1, matH], [2, gridOutH], [3, pSoaH]]);

  const paramsBuf = new ArrayBuffer(96);
  const pu32 = new Uint32Array(paramsBuf);
  const pf32 = new Float32Array(paramsBuf);
  let lastParams = { dt: 0.001, cflStiffCap: 0.12, enableStress: true };

  function writeParams({
    dt = 0.001,
    f32Baseline = false,
    enableStress = true,
    enableThermal = true,
    enableGridDiff = true,
    gravityY = 0.0,
    diffCoeff = 0.06,
    cflStiffCap = 0.12,
    boundaryPad = 2
  } = {}) {
    lastParams = { dt, cflStiffCap, enableStress };
    const dtDs = splitF64ToDs(dt);
    const dxDs = splitF64ToDs(dx);
    const invDxDs = splitF64ToDs(1.0 / dx);
    const flags =
      (f32Baseline ? 1 : 0) |
      (enableStress ? 2 : 0) |
      (enableThermal ? 4 : 0) |
      (enableGridDiff ? 8 : 0);
    pu32[0] = cap;
    pu32[1] = nx;
    pu32[2] = ny;
    pu32[3] = nz;
    pu32[4] = nodeCount;
    pu32[5] = matCount;
    pu32[6] = 0; // Runtime uniform XOR fence (0u)
    pu32[7] = flags;
    pf32[8] = domMinHi[0]; pf32[9] = domMinHi[1]; pf32[10] = domMinHi[2]; pf32[11] = dxDs[0];
    pf32[12] = domMinLo[0]; pf32[13] = domMinLo[1]; pf32[14] = domMinLo[2]; pf32[15] = invDxDs[0];
    pf32[16] = dtDs[0]; pf32[17] = dtDs[1]; pf32[18] = gravityY; pf32[19] = diffCoeff;
    pf32[20] = cflStiffCap; pf32[21] = boundaryPad; pf32[22] = invDxDs[1]; pf32[23] = dxDs[1];
    rt.ulg_gpu_arena_write(paramsH, paramsBuf);
  }

  function uploadParticles(particles) {
    rt.ulg_gpu_arena_write(pSoaH, packSf64Particles(particles, cap));
  }

  const wgNodes64 = Math.ceil(nodeCount / 64);
  const wgNodes256 = Math.ceil(nodeCount / 256);
  const wgPart64 = Math.ceil(cap / 64);

  function encodeSubsteps(encoder, substeps = 1, { f32Baseline = false } = {}) {
    void f32Baseline;
    const encH = rt.ulg_gpu_encoder_wrap(encoder);
    const dispatches = [];
    for (let s = 0; s < substeps; s += 1) {
      // Execute the full 10-pass P2G -> Grid -> G2P pipeline for BOTH sf64 and f32 baseline
      dispatches.push(
        [pBinClear, bgBinClear, wgNodes64],
        [pBinCount, bgBinCount, wgPart64],
        [pScanBlocks, bgScanBlocks, wgNodes256],
        [pScanSums, bgScanSums, 1],
        [pScanAdd, bgScanAdd, wgNodes256],
        [pScatter, bgScatter, wgPart64],
        [pSort, bgSort, wgNodes64],
        [pP2g, bgP2g, wgNodes64],
        [pGrid, bgGrid, wgNodes64],
        [pG2p, bgG2p, wgPart64]
      );
    }
    rt.ulg_gpu_dispatch_pass(encH, dispatches, 'sf64-mpm-substeps');
    rt.ulg_gpu_encoder_release(encH);
  }

  async function readbackDiagnostics() {
    const byteLen = 10 * cap * 16;
    const rb = device.createBuffer({
      size: byteLen,
      usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST
    });
    const enc = device.createCommandEncoder({ label: 'sf64-readback' });
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(pSoaH), 0, rb, 0, byteLen);
    device.queue.submit([enc.finish()]);
    await rb.mapAsync(GPUMapMode.READ);
    const soa = new Float32Array(rb.getMappedRange().slice(0));
    rb.unmap();
    rb.destroy();

    let totalMass = 0.0;
    let totalEnthalpy = 0.0;
    let totalKinetic = 0.0;
    let totalElastic = 0.0;
    let nanCount = 0;
    const matStats = Array.from({ length: matCount }, () => ({
      count: 0, sumTempK: 0, minTempK: Infinity, maxTempK: -Infinity,
      sumMeltF: 0, maxMeltF: 0, sumEnthalpy: 0, sumMass: 0
    }));
    const particles = [];

    for (let i = 0; i < cap; i += 1) {
      const o0 = i * 4;
      const o1 = (cap + i) * 4;
      const o2 = (2 * cap + i) * 4;
      const o3 = (3 * cap + i) * 4;
      const o4 = (4 * cap + i) * 4;
      const o5 = (5 * cap + i) * 4;
      const o6 = (6 * cap + i) * 4;
      const o7 = (7 * cap + i) * 4;
      const o8 = (8 * cap + i) * 4;
      const o9 = (9 * cap + i) * 4;

      const xHi = soa[o0 + 0], yHi = soa[o0 + 1], zHi = soa[o0 + 2], hHi = soa[o0 + 3];
      const xLo = soa[o1 + 0], yLo = soa[o1 + 1], zLo = soa[o1 + 2], hLo = soa[o1 + 3];
      const vxHi = soa[o2 + 0], vyHi = soa[o2 + 1], vzHi = soa[o2 + 2], mHi = soa[o2 + 3];
      const vxLo = soa[o3 + 0], vyLo = soa[o3 + 1], vzLo = soa[o3 + 2], mLo = soa[o3 + 3];
      const J = soa[o4 + 3] + soa[o5 + 3];
      const meltF = soa[o6 + 3];
      const tempK = soa[o7 + 3];
      const vol0 = soa[o8 + 3];
      const matId = Math.min(matCount - 1, Math.max(0, Math.round(soa[o9 + 3])));

      const m = mHi + mLo;
      if (m <= 0) continue;

      const h = hHi + hLo;
      const vx = vxHi + vxLo;
      const vy = vyHi + vyLo;
      const vz = vzHi + vzLo;
      const v2 = vx * vx + vy * vy + vz * vz;

      const f00 = soa[o4 + 0] + soa[o7 + 0], f10 = soa[o4 + 1] + soa[o7 + 1], f20 = soa[o4 + 2] + soa[o7 + 2];
      const f01 = soa[o5 + 0] + soa[o8 + 0], f11 = soa[o5 + 1] + soa[o8 + 1], f21 = soa[o5 + 2] + soa[o8 + 2];
      const f02 = soa[o6 + 0] + soa[o9 + 0], f12 = soa[o6 + 1] + soa[o9 + 1], f22 = soa[o6 + 2] + soa[o9 + 2];

      let psiEl = 0.0;
      if (lastParams.enableStress && vol0 > 0) {
        const mat = materials[matId];
        const rho0 = Number(mat.rho0) || 1000.0;
        const kBulk = Number(mat.kBulk) || 1.0e9;
        const gShear = Number(mat.gShear) || 0.0;
        const cflR = dx / Math.max(1.0e-5, lastParams.dt);
        const stiffS = Math.min(1.0, (lastParams.cflStiffCap * rho0 * cflR * cflR) / Math.max(1.0e5, kBulk + 1.3333333 * gShear));
        const kNum = kBulk * stiffS;
        const gEff = gShear * stiffS * (1.0 - meltF);
        const jClamp = Math.min(2.0, Math.max(0.5, J));
        const psiSolid = 0.5 * kNum * (jClamp - 1.0) * (jClamp - 1.0);
        const bTait = kNum * 0.08;
        const psiLiq = bTait * ((Math.pow(jClamp, -7.0) - 1.0) / 7.0 + Math.log(jClamp));
        const psiVol = (1.0 - meltF) * psiSolid + meltF * psiLiq;
        const trB = f00 * f00 + f10 * f10 + f20 * f20 + f01 * f01 + f11 * f11 + f21 * f21 + f02 * f02 + f12 * f12 + f22 * f22;
        const trBBar = Math.pow(jClamp, -2.0 / 3.0) * trB;
        const psiDev = 0.5 * gEff * Math.max(0.0, trBBar - 3.0);
        psiEl = vol0 * (psiVol + psiDev);
      }

      if (!Number.isFinite(xHi + xLo) || !Number.isFinite(h) || !Number.isFinite(v2) ||
          !Number.isFinite(tempK) || !Number.isFinite(meltF) || !Number.isFinite(J) || !Number.isFinite(psiEl)) {
        nanCount += 1;
      }

      totalMass += m;
      totalEnthalpy += m * h;
      totalKinetic += 0.5 * m * v2;
      totalElastic += psiEl;

      const ms = matStats[matId];
      ms.count += 1;
      ms.sumTempK += tempK;
      ms.minTempK = Math.min(ms.minTempK, tempK);
      ms.maxTempK = Math.max(ms.maxTempK, tempK);
      ms.sumMeltF += meltF;
      ms.maxMeltF = Math.max(ms.maxMeltF, meltF);
      ms.sumEnthalpy += m * h;
      ms.sumMass += m;

      particles.push({
        xHi, xLo, yHi, yLo, zHi, zLo,
        x: xHi + xLo, y: yHi + yLo, z: zHi + zLo,
        vx, vy, vz, h, m, tempK, meltF, J, psiEl, matId
      });
    }

    for (const ms of matStats) {
      ms.meanTempK = ms.count > 0 ? ms.sumTempK / ms.count : 0;
      ms.meanMeltF = ms.count > 0 ? ms.sumMeltF / ms.count : 0;
    }

    return {
      totalMass,
      totalEnthalpy,
      totalKinetic,
      totalElastic,
      totalEnergy: totalEnthalpy + totalKinetic + totalElastic,
      nanCount,
      matStats,
      particles
    };
  }

  function dispose() {
    rt.ulg_gpu_destroy_owned(owned);
  }

  return {
    cap,
    nx, ny, nz, nodeCount,
    writeParams,
    uploadParticles,
    encodeSubsteps,
    readbackDiagnostics,
    dispose
  };
}

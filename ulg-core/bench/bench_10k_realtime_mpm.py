#!/usr/bin/env python3
"""
bench_10k_realtime_mpm.py — Reproducible Live Chrome WebGPU + Native Metal v2
10K & 65K Real-Time MLS-MPM Benchmark & Conservation Harness.

Exercises:
  1. Live in-browser `.esk` -> `ulg_mpm_emitter.wasm` -> WGSL compilation for
     `mpm_f32`, `mpm_sf64`, `mpm_sse1_f32`, and `mpm_sse1_sf64`.
  2. `ulg-core/runtime/mpmStudioWorkerEngine.js` zero-fence, zero-per-frame-
     allocation, single-command-encoder, single-compute-pass execution at
     N = 10,000 and N = 65,536 (substeps = 20, both single-frame and 4-frame
     ring-epoch bursts), plus Studio split-buffer pack/unpack verification.
  3. Freshly compiled Native Apple Metal MSL 3.0 v2 (`mpm_metal.metal` and
     `mpm_metal_sf64.metal`) via `ulg-core/bench/metal_bench.mm --json`
     reporting hardware `GPUEndTime - GPUStartTime` timings at
     N = 10,000, 16,384, 65,536, and 262,144.
  4. Fail-closed verification of mass conservation, zero-gravity momentum
     conservation, zero NaNs, bitwise determinism, zero inner-loop fences,
     and zero per-frame GPU allocations.
"""

import http.server
import json
import math
import os
import platform
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]

HTML = """<!doctype html>
<html>
<head><meta charset="utf-8"><title>ULG 2.0 10K/65K Real-Time MPM Benchmark</title></head>
<body>
<script type="module">
import createEmitterModule from '/ulg-core/generated/ulg_mpm_emitter.mjs';
import { createMpmStudioWorkerEngine } from '/ulg-core/runtime/mpmStudioWorkerEngine.js';
import { SS_ACTIVE_FILTER } from '/src/runtime/sph/schroederSpatialDirectoryGpu.js';

function seedParticlesSoa(cap) {
  const soa = new Float32Array(cap * 9 * 4);
  const meta = new Uint32Array(cap * 4);
  const side = Math.ceil(Math.cbrt(cap));
  let mass0 = 0;
  let px0 = 0, py0 = 0, pz0 = 0;
  for (let i = 0; i < cap; i++) {
    const ix = i % side;
    const iy = Math.floor(i / side) % side;
    const iz = Math.floor(i / (side * side));
    const isHot = i >= (cap >> 1);
    const x = (isHot ? 1.75 : 0.65) + 0.85 * (ix / side);
    const y = 0.80 + 1.20 * (iy / side);
    const z = 0.65 + 1.70 * (iz / side);
    const mass = isHot ? 0.5 : 2.0;
    const vx = isHot ? -2.2 : 2.2;
    const vy = -0.5;
    const vz = 0.0;
    const vol0 = mass / (isHot ? 1000.0 : 7870.0);

    const o0 = i * 4;
    soa[o0 + 0] = x; soa[o0 + 1] = y; soa[o0 + 2] = z; soa[o0 + 3] = mass;
    const o1 = (cap + i) * 4;
    soa[o1 + 0] = vx; soa[o1 + 1] = vy; soa[o1 + 2] = vz; soa[o1 + 3] = vol0;
    const o2 = (2 * cap + i) * 4;
    soa[o2 + 0] = isHot ? 1.0 : 0.0;
    soa[o2 + 1] = 0.0;
    soa[o2 + 2] = 0.0;
    soa[o2 + 3] = isHot ? 1200.0 : 320.0;
    const o3 = (3 * cap + i) * 4;
    soa[o3 + 0] = 1.0; soa[o3 + 3] = 1.0;
    const o4 = (4 * cap + i) * 4;
    soa[o4 + 1] = 1.0; soa[o4 + 3] = 0.02;
    const o5 = (5 * cap + i) * 4;
    soa[o5 + 2] = 1.0; soa[o5 + 3] = 1.0;

    meta[i * 4 + 0] = isHot ? 1 : 0;
    meta[i * 4 + 1] = isHot ? 1 : 0;
    meta[i * 4 + 2] = 0;
    meta[i * 4 + 3] = 0xffffffff;

    mass0 += mass;
    px0 += mass * vx;
    py0 += mass * vy;
    pz0 += mass * vz;
  }
  return { soa, meta, mass0, p0: [px0, py0, pz0] };
}

function makeMaterialBank() {
  const mat = new Float32Array(2 * 32);
  // 0: Steel/Iron
  mat[0] = 7870.0; mat[1] = 1.7e11; mat[2] = 8.2e10; mat[3] = 2.5e8;
  mat[4] = 1811.0; mat[5] = 3134.0; mat[6] = 449.0;  mat[7] = 80.0;
  mat[8] = 2.47e5;
  // 1: Water/Ice
  const b = 32;
  mat[b + 0] = 1000.0; mat[b + 1] = 2.2e9; mat[b + 2] = 0.0;    mat[b + 3] = 1e6;
  mat[b + 4] = 273.15; mat[b + 5] = 373.15; mat[b + 6] = 4184.0; mat[b + 7] = 0.6;
  mat[b + 8] = 3.34e5;
  return mat;
}

function compileEsk(mod, eskSrc, fnName, useSf64) {
  const t0 = performance.now();
  const ptr = mod.ccall(fnName, 'number', ['string', 'number'], [eskSrc, useSf64 ? 1 : 0]);
  if (!ptr) throw new Error(`${fnName}(sf64=${useSf64}) returned null`);
  const wgsl = mod.UTF8ToString(ptr);
  mod._free(ptr);
  return { wgsl, compileMs: +(performance.now() - t0).toFixed(2), bytes: wgsl.length };
}

function median(arr) {
  const s = [...arr].sort((a, b) => a - b);
  return s[s.length >> 1];
}

async function benchEngineCase(device, { label, mode, precision, wgsl, cap, substeps = 20, batchSteps = 1, pipelinedFrames = 6, samples = 5 }) {
  const nx = 32, ny = 32, nz = 32;
  const dx = 3.2 / (nx - 1);
  const { soa, meta, mass0, p0 } = seedParticlesSoa(cap);
  const matData = makeMaterialBank();

  const materialBuf = device.createBuffer({
    size: matData.byteLength,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
  });
  device.queue.writeBuffer(materialBuf, 0, matData);

  const mpmMetaBuf = device.createBuffer({
    size: meta.byteLength,
    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
  });
  device.queue.writeBuffer(mpmMetaBuf, 0, meta);

  const world = {
    label,
    device,
    hasMpm: true,
    mpmCapacity: cap,
    gravityY: -9.81,
    materialBuf,
    mpmMetaBuf,
    mpmGrid: { nx, ny, nz, dx, dy: dx, dz: dx, domainMinM: [0, 0, 0] }
  };

  const engine = createMpmStudioWorkerEngine(world, {
    wgslSource: wgsl,
    mode,
    precision,
    substeps,
    kSlots: 4,
    preloadedSoa: true,
    syncAosEachStep: false,
    massRefKg: 1.0,
    floorYM: 0.05,
    muFriction: 0.45,
    velDragS1: 0.0,
    ambientTempK: 300.0
  });

  const dtS = 1 / 60;

  // 1. Warmup (stabilize GPU clock + shader caches)
  engine.uploadSoa(soa);
  await engine.runBurst(2, dtS, { waitCompletion: true });

  // 2. Timed zero-fence pipelined bursts (single drain per window amortizes Chrome IPC!)
  const sampleMs = [];
  for (let k = 0; k < samples; k++) {
    const t0 = performance.now();
    if (batchSteps > 1) {
      await engine.runBurst(batchSteps, dtS, { waitCompletion: true });
      sampleMs.push((performance.now() - t0) / batchSteps);
    } else {
      for (let f = 0; f < pipelinedFrames; f++) {
        await engine.runBurst(1, dtS, { waitCompletion: false });
      }
      await engine.drain();
      sampleMs.push((performance.now() - t0) / pipelinedFrames);
    }
  }
  const medMs = median(sampleMs);
  const minMs = Math.min(...sampleMs);
  const meanMs = sampleMs.reduce((a, b) => a + b, 0) / sampleMs.length;
  const statsAfterBench = engine.getStats();

  // 3. Bitwise determinism check (two independent 3-step runs from identical initial state)
  const hashes = [];
  let detCheck = null;
  for (let r = 0; r < 2; r++) {
    engine.uploadSoa(soa);
    await engine.runBurst(3, dtS, { waitCompletion: true });
    const c = await engine.readbackConservation({ computeHash: true });
    hashes.push(c.hash);
    if (r === 0) detCheck = c;
  }
  const relMassErr = Math.abs(detCheck.totalMass - mass0) / mass0;

  // 4. Zero-gravity free-space momentum conservation (interior collision, no boundary contact)
  engine.setParams({ gravityY: 0.0 });
  engine.uploadSoa(soa);
  await engine.runBurst(1, dtS, { waitCompletion: true });
  const freeCheck = await engine.readbackConservation({ computeHash: false });
  const p0Norm = Math.hypot(p0[0], p0[1], p0[2]);
  const dpNorm = Math.hypot(
    freeCheck.momentum[0] - p0[0],
    freeCheck.momentum[1] - p0[1],
    freeCheck.momentum[2] - p0[2]
  );
  const relMomErrFree = p0Norm > 1e-12 ? dpNorm / p0Norm : dpNorm;

  engine.dispose();
  materialBuf.destroy();
  mpmMetaBuf.destroy();

  return {
    label,
    mode,
    precision,
    cap,
    substeps,
    batchSteps,
    msPerStep: +medMs.toFixed(3),
    minMsPerStep: +minMs.toFixed(3),
    meanMsPerStep: +meanMs.toFixed(3),
    hz: +(1000 / medMs).toFixed(1),
    msPerSubstep: +(medMs / substeps).toFixed(4),
    relMassErr,
    relMomErrFree,
    nanCount: detCheck.nanCount + freeCheck.nanCount,
    bitwiseDeterministic: hashes[0] === hashes[1],
    hash0: hashes[0],
    hash1: hashes[1],
    computePassesPerFrame: +statsAfterBench.computePassesPerFrame.toFixed(3),
    innerLoopFences: statsAfterBench.innerLoopFences,
    perFrameAllocations: statsAfterBench.perFrameAllocations,
    paramUploads: statsAfterBench.paramUploads
  };
}

async function verifyStudioSplitBufferPath(device, wgslSse1F32, cap = 10000) {
  const nx = 32, ny = 32, nz = 32;
  const dx = 3.2 / (nx - 1);
  const { soa, meta, mass0 } = seedParticlesSoa(cap);
  const matData = makeMaterialBank();

  const stateIn = new Float32Array(cap * 8);
  const thermoIn = new Float32Array(cap * 12);
  const mechIn = new Float32Array(cap * 32);
  for (let i = 0; i < cap; i++) {
    const sb = i * 8, tb = i * 12, mb = i * 32;
    const o0 = i * 4, o1 = (cap + i) * 4, o2 = (2 * cap + i) * 4;
    stateIn[sb + 0] = soa[o0 + 0]; stateIn[sb + 1] = soa[o0 + 1]; stateIn[sb + 2] = soa[o0 + 2]; stateIn[sb + 3] = soa[o0 + 3];
    stateIn[sb + 4] = soa[o1 + 0]; stateIn[sb + 5] = soa[o1 + 1]; stateIn[sb + 6] = soa[o1 + 2]; stateIn[sb + 7] = 0;
    thermoIn[tb + 0] = meta[i * 4 + 0];
    thermoIn[tb + 2] = soa[o2 + 3];
    thermoIn[tb + 5] = soa[o2 + 0];
    thermoIn[tb + 11] = 0.02;
    mechIn[mb + 0] = 1; mechIn[mb + 4] = 1; mechIn[mb + 8] = 1;
    mechIn[mb + 18] = 1; mechIn[mb + 19] = soa[o1 + 3];
    mechIn[mb + 20] = 42.25; // tail sentinel preserved verbatim
  }

  const mkBuf = (arr, extra = 0) => {
    const b = device.createBuffer({
      size: arr.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC | extra
    });
    device.queue.writeBuffer(b, 0, arr);
    return b;
  };
  const srcStateBuf = mkBuf(stateIn);
  const srcThermoBuf = mkBuf(thermoIn);
  const srcMechBuf = mkBuf(mechIn);
  const dstStateBuf = mkBuf(new Float32Array(cap * 8));
  const dstMechBuf = mkBuf(new Float32Array(cap * 32));
  const materialBuf = mkBuf(matData);
  const mpmMetaBuf = mkBuf(meta);

  const engine = createMpmStudioWorkerEngine({
    label: 'studio-split-verify',
    device,
    hasMpm: true,
    mpmCapacity: cap,
    gravityY: -9.81,
    materialBuf,
    mpmMetaBuf,
    mpmGrid: { nx, ny, nz, dx, dy: dx, dz: dx, domainMinM: [0, 0, 0] }
  }, {
    wgslSource: wgslSse1F32,
    mode: 'sse1',
    precision: 'f32',
    substeps: 20,
    preloadedSoa: true
  });

  // Warmup once so shader JIT does not skew steady-state single-pass latency
  {
    const wEnc = device.createCommandEncoder({ label: 'studio-split-warmup' });
    engine.encodeStudioSplitBurst(wEnc, {
      srcStateBuf, srcThermoBuf, srcMechBuf, dstStateBuf, dstMechBuf,
      dtS: 1 / 60, substeps: 20
    });
    device.queue.submit([wEnc.finish()]);
    await device.queue.onSubmittedWorkDone();
  }
  const passesBefore = engine.getStats().computePasses;
  const t0 = performance.now();
  const enc = device.createCommandEncoder({ label: 'studio-split-single-pass' });
  engine.encodeStudioSplitBurst(enc, {
    srcStateBuf, srcThermoBuf, srcMechBuf, dstStateBuf, dstMechBuf,
    dtS: 1 / 60, substeps: 20
  });
  device.queue.submit([enc.finish()]);
  await device.queue.onSubmittedWorkDone();
  const wallMs = +(performance.now() - t0).toFixed(3);
  const passesDelta = engine.getStats().computePasses - passesBefore;

  const readState = device.createBuffer({ size: stateIn.byteLength, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const readMech = device.createBuffer({ size: mechIn.byteLength, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const cp = device.createCommandEncoder();
  cp.copyBufferToBuffer(dstStateBuf, 0, readState, 0, stateIn.byteLength);
  cp.copyBufferToBuffer(dstMechBuf, 0, readMech, 0, mechIn.byteLength);
  device.queue.submit([cp.finish()]);
  await Promise.all([readState.mapAsync(GPUMapMode.READ), readMech.mapAsync(GPUMapMode.READ)]);
  const outS = new Float32Array(readState.getMappedRange().slice(0));
  const outM = new Float32Array(readMech.getMappedRange().slice(0));
  readState.unmap(); readMech.unmap();

  let mass1 = 0, nanCount = 0, tailOk = 0, sentinelOk = 0;
  for (let i = 0; i < cap; i++) {
    const sb = i * 8, mb = i * 32;
    const m = outS[sb + 3];
    if (!Number.isFinite(outS[sb]) || !Number.isFinite(m) || !Number.isFinite(outS[sb + 7])) nanCount++;
    mass1 += m;
    if (outM[mb + 20] === 42.25) tailOk++;
    if (Math.abs(outM[mb + 28] - 197423.0) < 0.5) sentinelOk++;
  }
  engine.dispose();
  for (const b of [srcStateBuf, srcThermoBuf, srcMechBuf, dstStateBuf, dstMechBuf, materialBuf, mpmMetaBuf, readState, readMech]) {
    b.destroy();
  }
  return {
    cap,
    substeps: 20,
    wallMs,
    computePasses: passesDelta,
    relMassErr: Math.abs(mass1 - mass0) / mass0,
    nanCount,
    tailPreserved: tailOk,
    persistedThermoSentinelCount: sentinelOk
  };
}

async function verifyActiveFilterAndEngineHardening(device, wgslSse1F32, wgslF32) {
  const ssActiveFilterPosWGtZero = SS_ACTIVE_FILTER.POS_W_GT_ZERO;
  if (ssActiveFilterPosWGtZero !== 1) {
    throw new Error(`Expected SS_ACTIVE_FILTER.POS_W_GT_ZERO === 1, got ${ssActiveFilterPosWGtZero}`);
  }

  const cap = 16;
  const activeN = 8;
  const nx = 16, ny = 16, nz = 16;
  const dx = 1.6 / (nx - 1);
  const matData = makeMaterialBank();
  const meta = new Uint32Array(cap * 4);
  const soa = new Float32Array(cap * 9 * 4);
  for (let i = 0; i < cap; i++) {
    const isActive = i < activeN;
    const o0 = i * 4, o1 = (cap + i) * 4, o2 = (2 * cap + i) * 4;
    const o3 = (3 * cap + i) * 4, o4 = (4 * cap + i) * 4, o5 = (5 * cap + i) * 4;
    // Place active and inactive particles in distinct interior cells
    soa[o0 + 0] = 0.35 + (i % 4) * 0.25;
    soa[o0 + 1] = 0.55 + Math.floor(i / 4) * 0.20;
    soa[o0 + 2] = 0.55 + (isActive ? 0.0 : 0.45);
    soa[o0 + 3] = isActive ? 1.0 : 0.0; // inactive particles have mass == 0
    soa[o1 + 0] = 0.0; soa[o1 + 1] = 0.0; soa[o1 + 2] = 0.0; soa[o1 + 3] = 1.0 / 7870.0;
    soa[o2 + 3] = 300.0;
    soa[o3 + 0] = 1.0; soa[o3 + 3] = 1.0;
    soa[o4 + 1] = 1.0; soa[o4 + 3] = 0.02;
    soa[o5 + 2] = 1.0; soa[o5 + 3] = 1.0;
    meta[i * 4 + 3] = 0xffffffff;
  }

  const mkBuf = (arr) => {
    const b = device.createBuffer({
      size: arr.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC
    });
    device.queue.writeBuffer(b, 0, arr);
    return b;
  };
  const materialBuf = mkBuf(matData);
  const mpmMetaBuf = mkBuf(meta);
  const domMinOrig = [0, 0, 0];
  const world = {
    label: 'active-filter-hardening',
    device,
    hasMpm: true,
    mpmCapacity: cap,
    gravityY: 0.0,
    solidElemCount: 0,
    materialBuf,
    mpmMetaBuf,
    mpmGrid: { nx, ny, nz, dx, dy: dx, dz: dx, domainMinM: domMinOrig }
  };

  const sseEng = createMpmStudioWorkerEngine(world, {
    wgslSource: wgslSse1F32,
    mode: 'sse1',
    precision: 'f32',
    substeps: 4,
    preloadedSoa: true
  });

  // Mutate caller's domainMinM after construction to verify defensive copy
  domMinOrig[0] = 999.0;

  // 1. Validate activeFilter === SS_ACTIVE_FILTER.POS_W_GT_ZERO excludes mass <= 0 particles from ssDir
  sseEng.uploadSoa(soa);
  await sseEng.runBurst(1, 1 / 60, { waitCompletion: true });
  const dirBuf = sseEng.buffers.ssDirBuf;
  if (!dirBuf) throw new Error('Expected sseEng.buffers.ssDirBuf');
  const dirRead = device.createBuffer({
    size: dirBuf.size,
    usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
  });
  {
    const cp = device.createCommandEncoder();
    cp.copyBufferToBuffer(dirBuf, 0, dirRead, 0, dirBuf.size);
    device.queue.submit([cp.finish()]);
  }
  await dirRead.mapAsync(GPUMapMode.READ);
  const dirU32 = new Uint32Array(dirRead.getMappedRange().slice(0));
  dirRead.unmap();
  dirRead.destroy();

  const cellCount = dirU32[18];
  const offsetsOff = dirU32[30];
  const entityToCellOff = dirU32[32];
  const entityCap = dirU32[17];
  const auxOff = entityToCellOff + entityCap;
  const ingestedFromOffsets = dirU32[offsetsOff + cellCount];
  const ingestedFromAux = dirU32[auxOff + 15];
  let activeAssigned = 0;
  let inactiveUnassigned = 0;
  for (let i = 0; i < cap; i++) {
    const cidx = dirU32[entityToCellOff + i];
    if (i < activeN) {
      if (cidx < cellCount) activeAssigned++;
    } else {
      if (cidx === 0xffffffff) inactiveUnassigned++;
    }
  }

  // 2. Fail-closed checks: Studio split aliasing & null buffer validation
  const dummyState = mkBuf(new Float32Array(cap * 8));
  const dummyThermo = mkBuf(new Float32Array(cap * 12));
  const dummyMech = mkBuf(new Float32Array(cap * 32));
  const dummyDstState = mkBuf(new Float32Array(cap * 8));
  let aliasMechRejected = false;
  try {
    const e = device.createCommandEncoder();
    sseEng.encodeStudioSplitBurst(e, {
      srcStateBuf: dummyState,
      srcThermoBuf: dummyThermo,
      srcMechBuf: dummyMech,
      dstStateBuf: dummyDstState,
      dstMechBuf: dummyMech
    });
  } catch {
    aliasMechRejected = true;
  }
  let nullStudioBufRejected = false;
  try {
    const e = device.createCommandEncoder();
    sseEng.encodeStudioSplitBurst(e, {
      srcStateBuf: null,
      srcThermoBuf: dummyThermo,
      srcMechBuf: dummyMech,
      dstStateBuf: dummyDstState,
      dstMechBuf: dummyDstState
    });
  } catch {
    nullStudioBufRejected = true;
  }

  // 3. Fail-closed dtS validation (0, negative, NaN)
  let invalidDtRejected = true;
  for (const badDt of [0, -0.01, NaN, Infinity]) {
    let threw = false;
    try {
      sseEng.prepareStep(badDt);
    } catch {
      threw = true;
    }
    if (!threw) invalidDtRejected = false;
  }

  // 4. Fail-closed uploadSoa validation (wrong length, NaN pos, negative mass)
  let invalidUploadSoaRejected = true;
  const badLen = new Float32Array(16);
  const badNan = new Float32Array(soa);
  badNan[1] = NaN;
  const badNegM = new Float32Array(soa);
  badNegM[3] = -1.0;
  for (const badArr of [badLen, badNan, badNegM]) {
    let threw = false;
    try {
      sseEng.uploadSoa(badArr);
    } catch {
      threw = true;
    }
    if (!threw) invalidUploadSoaRejected = false;
  }

  // 5. substepsOverride MUST NOT mutate state.substeps
  const substepsBefore = sseEng.getStats().substeps;
  {
    const e = device.createCommandEncoder();
    sseEng.encodeBurst(e, 1 / 60, { substepsOverride: 2 });
    device.queue.submit([e.finish()]);
    await device.queue.onSubmittedWorkDone();
  }
  const substepsAfter = sseEng.getStats().substeps;
  const substepsNotMutated = (substepsBefore === 4 && substepsAfter === 4);

  // 6. Concurrent readbackConservation mutex guard
  let concurrentReadbackRejected = false;
  const rb1 = sseEng.readbackConservation({ computeHash: false });
  try {
    await sseEng.readbackConservation({ computeHash: false });
  } catch {
    concurrentReadbackRejected = true;
  }
  const rb1Res = await rb1;
  const rb2Res = await sseEng.readbackConservation({ computeHash: false });

  // 7. K-slot unsubmitted uniform isolation + world.solidElemCount change tracking
  const stEng = createMpmStudioWorkerEngine({
    ...world,
    mpmGrid: { nx, ny, nz, dx, dy: dx, dz: dx, domainMinM: [0, 0, 0] }
  }, {
    wgslSource: wgslF32,
    mode: 'standalone',
    precision: 'f32',
    substeps: 4,
    kSlots: 4,
    preloadedSoa: true
  });
  stEng.uploadSoa(soa);
  const uploadsBefore = stEng.getStats().paramUploads;
  const encA = device.createCommandEncoder();
  stEng.setParams({ gravityY: 0.0 });
  stEng.encodeBurst(encA, 1 / 60);
  const encB = device.createCommandEncoder();
  stEng.setParams({ gravityY: -20.0, solidElemCount: 3 });
  stEng.encodeBurst(encB, 1 / 30);
  device.queue.submit([encA.finish(), encB.finish()]);
  await device.queue.onSubmittedWorkDone();
  const uploadsAfter = stEng.getStats().paramUploads;
  const unsubmittedUniformIsolationOk = (uploadsAfter - uploadsBefore) === 2;
  stEng.dispose();

  // 8. setParams after dispose throws fail-closed
  sseEng.dispose();
  let postDisposeSetParamsRejected = false;
  try {
    sseEng.setParams({ gravityY: -1.0 });
  } catch {
    postDisposeSetParamsRejected = true;
  }

  for (const b of [materialBuf, mpmMetaBuf, dummyState, dummyThermo, dummyMech, dummyDstState]) {
    b.destroy();
  }

  const ok =
    ssActiveFilterPosWGtZero === 1 &&
    ingestedFromOffsets === activeN &&
    ingestedFromAux === activeN &&
    activeAssigned === activeN &&
    inactiveUnassigned === (cap - activeN) &&
    aliasMechRejected &&
    nullStudioBufRejected &&
    invalidDtRejected &&
    invalidUploadSoaRejected &&
    substepsNotMutated &&
    concurrentReadbackRejected &&
    rb1Res.activeCount === activeN &&
    rb2Res.activeCount === activeN &&
    unsubmittedUniformIsolationOk &&
    postDisposeSetParamsRejected;

  return {
    ok,
    ssActiveFilterPosWGtZero,
    ingestedFromOffsets,
    ingestedFromAux,
    activeAssigned,
    inactiveUnassigned,
    aliasMechRejected,
    nullStudioBufRejected,
    invalidDtRejected,
    invalidUploadSoaRejected,
    substepsNotMutated,
    concurrentReadbackRejected,
    unsubmittedUniformIsolationOk,
    postDisposeSetParamsRejected
  };
}

async function runAll() {
  if (!navigator.gpu) throw new Error('WebGPU unavailable');
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('No WebGPU adapter');
  const device = await adapter.requestDevice({
    requiredLimits: {
      maxStorageBuffersPerShaderStage: Math.min(10, adapter.limits.maxStorageBuffersPerShaderStage),
      maxStorageBufferBindingSize: Math.min(256 * 1024 * 1024, adapter.limits.maxStorageBufferBindingSize),
      maxBufferSize: Math.min(256 * 1024 * 1024, adapter.limits.maxBufferSize)
    }
  });
  const gpuErrors = [];
  device.addEventListener('uncapturederror', (e) => gpuErrors.push(e.error?.message || String(e.error)));

  const mod = await createEmitterModule();
  const eskStandalone = await (await fetch('/ulg-core/operators/mpm_continuum.esk')).text();
  const eskQuench = await (await fetch('/ulg-core/operators/iron_ice_quench.esk')).text();

  const cF32 = compileEsk(mod, eskStandalone, 'eshkol_mpm_compile_esk_to_wgsl_alloc', false);
  const cSf64 = compileEsk(mod, eskStandalone, 'eshkol_mpm_compile_esk_to_wgsl_alloc', true);
  const cSse1F32 = compileEsk(mod, eskQuench, 'eshkol_mpm_compile_esk_to_sse1_wgsl_alloc', false);
  const cSse1Sf64 = compileEsk(mod, eskQuench, 'eshkol_mpm_compile_esk_to_sse1_wgsl_alloc', true);

  const webgpuCases = [];
  const specs = [
    { label: 'mpm_f32_10k',         mode: 'standalone', precision: 'f32',  wgsl: cF32.wgsl,      cap: 10000, batchSteps: 1, pipelinedFrames: 8 },
    { label: 'mpm_f32_10k_b8',      mode: 'standalone', precision: 'f32',  wgsl: cF32.wgsl,      cap: 10000, batchSteps: 8 },
    { label: 'mpm_f32_65k',         mode: 'standalone', precision: 'f32',  wgsl: cF32.wgsl,      cap: 65536, batchSteps: 1, pipelinedFrames: 6 },
    { label: 'mpm_f32_65k_b6',      mode: 'standalone', precision: 'f32',  wgsl: cF32.wgsl,      cap: 65536, batchSteps: 6 },
    { label: 'mpm_sf64_10k',        mode: 'standalone', precision: 'sf64', wgsl: cSf64.wgsl,     cap: 10000, batchSteps: 1, pipelinedFrames: 4 },
    { label: 'mpm_sf64_65k',        mode: 'standalone', precision: 'sf64', wgsl: cSf64.wgsl,     cap: 65536, batchSteps: 1, pipelinedFrames: 4 },
    { label: 'mpm_sse1_f32_10k',    mode: 'sse1',       precision: 'f32',  wgsl: cSse1F32.wgsl,  cap: 10000, batchSteps: 1, pipelinedFrames: 6 },
    { label: 'mpm_sse1_f32_10k_b6', mode: 'sse1',       precision: 'f32',  wgsl: cSse1F32.wgsl,  cap: 10000, batchSteps: 6 },
    { label: 'mpm_sse1_f32_65k',    mode: 'sse1',       precision: 'f32',  wgsl: cSse1F32.wgsl,  cap: 65536, batchSteps: 1, pipelinedFrames: 4 },
    { label: 'mpm_sse1_sf64_10k',   mode: 'sse1',       precision: 'sf64', wgsl: cSse1Sf64.wgsl, cap: 10000, batchSteps: 1, pipelinedFrames: 4 },
    { label: 'mpm_sse1_sf64_65k',   mode: 'sse1',       precision: 'sf64', wgsl: cSse1Sf64.wgsl, cap: 65536, batchSteps: 1, pipelinedFrames: 4 }
  ];
  for (const s of specs) {
    webgpuCases.push(await benchEngineCase(device, s));
  }

  const studioSplitBridge = await verifyStudioSplitBufferPath(device, cSse1F32.wgsl, 10000);
  const activeFilterAndHardening = await verifyActiveFilterAndEngineHardening(device, cSse1F32.wgsl, cF32.wgsl);

  return {
    adapter: { vendor: adapter.info?.vendor || 'unknown', arch: adapter.info?.architecture || 'unknown' },
    gpuErrorCount: gpuErrors.length,
    gpuErrors,
    inBrowserCompile: {
      mpm_f32: { ms: cF32.compileMs, bytes: cF32.bytes },
      mpm_sf64: { ms: cSf64.compileMs, bytes: cSf64.bytes },
      mpm_sse1_f32: { ms: cSse1F32.compileMs, bytes: cSse1F32.bytes },
      mpm_sse1_sf64: { ms: cSse1Sf64.compileMs, bytes: cSse1Sf64.bytes }
    },
    webgpuCases,
    studioSplitBridge,
    activeFilterAndHardening
  };
}

window.__RUN_BENCH__ = runAll;
</script>
</body>
</html>
"""


class QuietHandler(http.server.BaseHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass

    def do_GET(self):
        p = self.path.split("?", 1)[0]
        if p == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        if p in ("/", "/index.html"):
            body = HTML.encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        fp = (ROOT / p.lstrip("/")).resolve()
        try:
            fp.relative_to(ROOT)
        except ValueError:
            self.send_error(403)
            return
        if not fp.is_file():
            self.send_error(404)
            return
        data = fp.read_bytes()
        ext = fp.suffix.lower()
        ct = {
            ".js": "application/javascript; charset=utf-8",
            ".mjs": "application/javascript; charset=utf-8",
            ".wasm": "application/wasm",
            ".json": "application/json",
            ".esk": "text/plain; charset=utf-8",
            ".wgsl": "text/plain; charset=utf-8",
        }.get(ext, "application/octet-stream")
        self.send_response(200)
        self.send_header("Content-Type", ct)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)


def run_native_metal_bench():
    if platform.system() != "Darwin" or not shutil.which("xcrun") or not shutil.which("clang"):
        return {"available": False, "reason": "Requires macOS with xcrun + clang"}

    with tempfile.TemporaryDirectory(prefix="ulg2_metal_bench_") as tmp:
        tmp_path = Path(tmp)
        emit_dir = tmp_path / "emit"
        emit_dir.mkdir()
        compiler_bin = tmp_path / "ulg_mpm_compile"
        metal_bench_bin = tmp_path / "metal_bench"

        subprocess.run([
            "clang", "-std=c99", "-O2", "-Wall", "-Wextra", "-Werror", "-ffp-contract=off",
            f"-I{ROOT / 'ulg-core/compiler'}",
            str(ROOT / "ulg-core/compiler/vm_wgsl_emitter.c"),
            str(ROOT / "ulg-core/compiler/eshkol_mpm_emitter.c"),
            str(ROOT / "ulg-core/compiler/ulg_mpm_compile.c"),
            "-lm", "-o", str(compiler_bin)
        ], check=True, capture_output=True, text=True)

        subprocess.run([
            str(compiler_bin),
            str(ROOT / "ulg-core/operators/mpm_continuum.esk"),
            str(emit_dir)
        ], check=True, capture_output=True, text=True)

        f32_air = tmp_path / "mpm_metal.air"
        f32_lib = tmp_path / "mpm_metal.metallib"
        sf64_air = tmp_path / "mpm_metal_sf64.air"
        sf64_lib = tmp_path / "mpm_metal_sf64.metallib"

        subprocess.run([
            "xcrun", "-sdk", "macosx", "metal", "-std=metal3.0", "-O2", "-Werror",
            "-c", str(emit_dir / "mpm_metal.metal"), "-o", str(f32_air)
        ], check=True, capture_output=True, text=True)
        subprocess.run([
            "xcrun", "-sdk", "macosx", "metallib", str(f32_air), "-o", str(f32_lib)
        ], check=True, capture_output=True, text=True)

        subprocess.run([
            "xcrun", "-sdk", "macosx", "metal", "-std=metal3.0", "-O2", "-Werror",
            "-c", str(emit_dir / "mpm_metal_sf64.metal"), "-o", str(sf64_air)
        ], check=True, capture_output=True, text=True)
        subprocess.run([
            "xcrun", "-sdk", "macosx", "metallib", str(sf64_air), "-o", str(sf64_lib)
        ], check=True, capture_output=True, text=True)

        subprocess.run([
            "clang++", "-O2", "-Wall", "-Wextra", "-Werror", "-ObjC++", "-fobjc-arc",
            "-framework", "Foundation", "-framework", "Metal",
            str(ROOT / "ulg-core/bench/metal_bench.mm"), "-o", str(metal_bench_bin)
        ], check=True, capture_output=True, text=True)

        r_f32_b1 = json.loads(subprocess.run(
            [str(metal_bench_bin), str(f32_lib), "--json", "--batch", "1"],
            check=True, capture_output=True, text=True
        ).stdout)
        r_f32_b4 = json.loads(subprocess.run(
            [str(metal_bench_bin), str(f32_lib), "--json", "--batch", "4"],
            check=True, capture_output=True, text=True
        ).stdout)
        r_sf64_b1 = json.loads(subprocess.run(
            [str(metal_bench_bin), str(sf64_lib), "--sf64", "--json", "--batch", "1"],
            check=True, capture_output=True, text=True
        ).stdout)
        return {
            "available": True,
            "device": r_f32_b1["device"],
            "f32_batch1": r_f32_b1["cases"],
            "f32_batch4": r_f32_b4["cases"],
            "sf64_batch1": r_sf64_b1["cases"],
        }


def run_chrome_webgpu_bench():
    httpd = socketserver.TCPServer(("127.0.0.1", 0), QuietHandler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    page_errors = []
    try:
        chrome_path = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
        launch_kwargs = {
            "headless": True,
            "args": ["--headless=new", "--enable-unsafe-webgpu", "--enable-features=WebGPU"],
        }
        if os.path.exists(chrome_path):
            launch_kwargs["executable_path"] = chrome_path
        with sync_playwright() as p:
            browser = p.chromium.launch(**launch_kwargs)
            page = browser.new_page()
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.goto(f"http://127.0.0.1:{port}/index.html", wait_until="load")
            res = page.evaluate("() => window.__RUN_BENCH__()")
            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()
    res["pageErrors"] = page_errors
    return res


def validate_receipts(webgpu, metal):
    failures = []
    if webgpu.get("pageErrors"):
        failures.append(f"pageErrors={webgpu['pageErrors']}")
    if webgpu.get("gpuErrorCount", 0) != 0:
        failures.append(f"gpuErrorCount={webgpu['gpuErrorCount']}: {webgpu.get('gpuErrors')}")
    for c in webgpu.get("webgpuCases", []):
        if c["nanCount"] != 0:
            failures.append(f"webgpu:{c['label']} nanCount={c['nanCount']}")
        if not math.isfinite(c["relMassErr"]) or c["relMassErr"] > 1e-6:
            failures.append(f"webgpu:{c['label']} relMassErr={c['relMassErr']}")
        if not math.isfinite(c["relMomErrFree"]) or c["relMomErrFree"] > 1e-5:
            failures.append(f"webgpu:{c['label']} relMomErrFree={c['relMomErrFree']}")
        if not c["bitwiseDeterministic"]:
            failures.append(f"webgpu:{c['label']} nondeterministic {c['hash0']} != {c['hash1']}")
        if c["innerLoopFences"] != 0:
            failures.append(f"webgpu:{c['label']} innerLoopFences={c['innerLoopFences']}")
        if c["perFrameAllocations"] != 0:
            failures.append(f"webgpu:{c['label']} perFrameAllocations={c['perFrameAllocations']}")
    sb = webgpu.get("studioSplitBridge", {})
    sb_n = sb.get("cap", 0)
    if (
        sb_n <= 0
        or sb.get("nanCount", 1) != 0
        or not math.isfinite(sb.get("relMassErr", float("nan")))
        or sb.get("relMassErr", 1) > 1e-6
        or sb.get("computePasses") != 1
        or sb.get("tailPreserved") != sb_n
        or sb.get("persistedThermoSentinelCount") != sb_n
    ):
        failures.append(f"studioSplitBridge failed: {sb}")
    af = webgpu.get("activeFilterAndHardening", {})
    if not af.get("ok"):
        failures.append(f"activeFilterAndHardening failed: {af}")
    if metal.get("available"):
        for grp in ("f32_batch1", "f32_batch4", "sf64_batch1"):
            for c in metal.get(grp, []):
                if c["nanCount"] != 0:
                    failures.append(f"metal:{grp}:{c['cap']} nanCount={c['nanCount']}")
                if not math.isfinite(c["relMassErr"]) or c["relMassErr"] > 1e-6:
                    failures.append(f"metal:{grp}:{c['cap']} relMassErr={c['relMassErr']}")
                if not c.get("freeMomFinite", True) or not math.isfinite(c["relMomErrFree"]) or c["relMomErrFree"] > 1e-5:
                    failures.append(f"metal:{grp}:{c['cap']} relMomErrFree={c['relMomErrFree']}")
                if not c["bitwiseDeterministic"]:
                    failures.append(f"metal:{grp}:{c['cap']} nondeterministic")
    return failures


def main():
    webgpu = run_chrome_webgpu_bench()
    metal = run_native_metal_bench()
    failures = validate_receipts(webgpu, metal)
    out = {
        "schema": "ulg2.bench-10k-realtime-mpm.v1",
        "ok": len(failures) == 0,
        "failures": failures,
        "webgpu": webgpu,
        "metal": metal,
    }
    print(json.dumps(out, indent=2))
    if failures:
        sys.exit(1)


if __name__ == "__main__":
    main()

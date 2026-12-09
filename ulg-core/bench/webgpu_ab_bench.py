#!/usr/bin/env python3
"""
ULG 2.0 Proof Slice #1 (v2) — Live Chrome Apple Metal-3 WebGPU Head-to-Head A/B Benchmark
Runs INSIDE real Chrome WebGPU:
  1. Compiles `mpm_continuum.esk` LIVE IN-BROWSER via `ulg_mpm_emitter.wasm`!
  2. Benchmarks `3cd88c05` `unifiedMlsMpmContinuumGpu.js` (exact live module!) HEAD-TO-HEAD
     against ULG 2.0 Eshkol-v2 (2.5 KiB Workgroup-SRAM Cell-Reduced P2G + Active-Cell
     Indirect Dispatch, `f32` fast + `sf64` exact) mounted on PeerCompute `GPUHubManager`
     at 10K, 16K, 64K, and 256K particles (20 substeps/step).
  3. Verifies bitwise SHA-256 determinism across repeated runs (3cd88c05 vs ULG 2.0).
  4. Verifies 0-ULP bit-for-bit equality of `mpm_sf64_verify.wgsl` against C99 `-ffp-contract=off`.
  5. Verifies Pro Audit fixes live on GPU: `f64_to_f32` subnormals & carry, `UnifiedLawGraph`
     contract + telemetry readback, and pinned particle invariance.
"""
import http.server
import json
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

WT = Path(__file__).resolve().parents[2]
_SIBLING_ROOT = WT.parents[2] if WT.parent.name == ".worktrees" else WT.parent
PEERCOMPUTE_ROOT = _SIBLING_ROOT / "peercompute/peercompute/src/peercompute"
GOLDEN_JSON = Path(sys.argv[1]) if len(sys.argv) > 1 else WT / "ulg-core/generated/sf64_golden.json"

BENCH_HTML = """<!doctype html>
<html><head><meta charset="utf-8"><title>ULG 2.0 Proof Slice #1 v2 A/B Benchmark</title></head>
<body><pre id="out">running...</pre>
<script type="module">
import createEmitterModule from '/ulg-core/generated/ulg_mpm_emitter.mjs';
import { createUnifiedMlsMpmContinuumOperator } from '/src/runtime/unified/operators/unifiedMlsMpmContinuumGpu.js';
import { createUnifiedLawGraph } from '/src/runtime/unified/unifiedLawGraph.js';
import { createPeerComputeEshkolMpmStage } from '/ulg-core/operators/unifiedMlsMpmEshkolV2Gpu.js';
import { GPUHubManager } from '/peercompute/gpu/GPUHubManager.js';

function seedAosParticles(cap, pinFirst = false) {
  const particles = new Float32Array(cap * 32);
  const meta = new Uint32Array(cap * 4);
  const side = Math.ceil(Math.cbrt(cap));
  let mass0 = 0;
  for (let i = 0; i < cap; i++) {
    const ix = i % side;
    const iy = Math.floor(i / side) % side;
    const iz = Math.floor(i / (side * side));
    const isHot = i >= (cap >> 1);
    const x = (isHot ? 1.75 : 0.65) + 0.85 * (ix / side);
    const y = 0.80 + 1.20 * (iy / side);
    const z = 0.65 + 1.70 * (iz / side);
    const mass = isHot ? 0.5 : 2.0;
    const vx = (pinFirst && i === 0) ? 0.0 : (isHot ? -2.2 : 2.2);
    const vy = (pinFirst && i === 0) ? 0.0 : -0.5;
    const vol0 = mass / (isHot ? 1000.0 : 7870.0);
    const po = i * 32;
    particles[po + 0] = x; particles[po + 1] = y; particles[po + 2] = z; particles[po + 3] = mass;
    particles[po + 4] = vx; particles[po + 5] = vy; particles[po + 6] = 0.0; particles[po + 7] = vol0;
    particles[po + 8] = 1; particles[po + 11] = 1;
    particles[po + 13] = 1;
    particles[po + 18] = 1; particles[po + 19] = 0.02;
    particles[po + 23] = isHot ? 1.0 : 0.0;
    particles[po + 31] = isHot ? 1200.0 : 320.0;
    const mo = i * 4;
    meta[mo + 0] = isHot ? 1 : 0;
    meta[mo + 1] = isHot ? 1 : 0;
    meta[mo + 2] = (pinFirst && i === 0) ? 1 : 0;
    meta[mo + 3] = 0xffffffff;
    mass0 += mass;
  }
  return { particles, meta, mass0 };
}

function makeMaterials() {
  const m = new Float32Array(2 * 32);
  m[0] = 7870; m[1] = 1.7e11; m[2] = 8.2e10; m[3] = 2.5e8;
  m[4] = 1811; m[5] = 3134; m[6] = 449; m[7] = 80;
  m[8] = 2.47e5;
  m[32] = 1000; m[33] = 2.2e9; m[34] = 0; m[35] = 1e6;
  m[36] = 273.15; m[37] = 373.15; m[38] = 4184; m[39] = 0.6;
  m[40] = 3.34e5;
  return m;
}

function makeMockWorld(device, cap, seed) {
  const nx = 32, ny = 32, nz = 32, nodeCount = nx * ny * nz;
  const dx = 3.2 / (nx - 1);
  const ST = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST;
  const UN = GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST;
  const mk = (arr, usage) => {
    const b = device.createBuffer({ size: Math.max(64, arr.byteLength), usage });
    device.queue.writeBuffer(b, 0, arr);
    return b;
  };
  const mpmHeader = new Uint32Array([cap, cap, 0, 0]);
  const fgridHeader = new ArrayBuffer(64);
  new Uint32Array(fgridHeader, 0, 4).set([4, 4, 4, 64]);
  new Float32Array(fgridHeader, 16, 4).set([0, 0, 0, 1/60]);
  new Float32Array(fgridHeader, 32, 4).set([0.8, 0.8, 0.8, -9.81]);

  const matsBuf = mk(makeMaterials(), ST);
  const pBuf = mk(seed.particles, ST);
  const metaBuf = mk(seed.meta, ST);
  const geomBuf = mk(new Float32Array(cap * 8), ST);
  const headerBuf = mk(mpmHeader, ST);
  const gridBuf = device.createBuffer({ size: nodeCount * 32, usage: ST });
  const meltBuf = device.createBuffer({ size: 32768 * 16, usage: ST });
  const bondsBuf = device.createBuffer({ size: 64, usage: ST });
  const xpbdBuf = device.createBuffer({ size: cap * 16, usage: ST });
  const fluidHdrBuf = mk(new Uint8Array(fgridHeader), UN);
  const fluidCellsBuf = device.createBuffer({ size: 64 * 64, usage: ST });
  const neutCellsBuf = device.createBuffer({ size: 64 * 64, usage: ST });
  const solidNodesBuf = device.createBuffer({ size: 64, usage: ST });
  const solidElemsBuf = device.createBuffer({ size: 80, usage: ST });
  const solidSpawnBuf = device.createBuffer({ size: 16, usage: ST });
  const plasmaExhBuf = device.createBuffer({ size: 16, usage: UN });

  return {
    label: 'bench-world',
    spatialAuthority: 'canonical-ss-epoch',
    simTimeS: 0,
    stepIndex: 0,
    writeGridHeader() {},
    advanceClock(dtS) { this.simTimeS += dtS; this.stepIndex += 1; },
    device,
    hasMpm: true,
    hasSolid: false,
    hasFluid: false,
    hasNeutrons: false,
    fluidPing: 0,
    neutronPing: 0,
    solidElemCount: 0,
    gravityY: -9.81,
    mpmCapacity: cap,
    mpmBondCount: 0,
    mpmGrid: { nx, ny, nz, nodeCount, domainMinM: [0, 0, 0], domainMaxM: [3.2, 3.2, 3.2], dx, dy: dx, dz: dx },
    mpmMeltGrid: { nx: 32, ny: 32, nz: 32, voxelCount: 32768, dx: 0.1, dy: 0.1, dz: 0.1 },
    materialBuf: matsBuf,
    mpmParticlesBuf: pBuf,
    mpmMetaBuf: metaBuf,
    mpmGeomBuf: geomBuf,
    mpmHeaderBuf: headerBuf,
    mpmGridBuf: gridBuf,
    mpmMeltFieldBuf: meltBuf,
    mpmBondsBuf: bondsBuf,
    mpmXpbdAccumBuf: xpbdBuf,
    gridHeaderBuf: fluidHdrBuf,
    fluidReadBuf: fluidCellsBuf,
    neutronReadBuf: neutCellsBuf,
    solidNodesBuf,
    solidElemsBuf,
    mpmSpawnStateBuf: solidSpawnBuf,
    plasmaExhaustBuf: plasmaExhBuf,
    allBufs: [matsBuf, pBuf, metaBuf, geomBuf, headerBuf, gridBuf, meltBuf, bondsBuf, xpbdBuf,
              fluidHdrBuf, fluidCellsBuf, neutCellsBuf, solidNodesBuf, solidElemsBuf, solidSpawnBuf, plasmaExhBuf],
    resetParticles(seedData) {
      device.queue.writeBuffer(pBuf, 0, seedData.particles);
      device.queue.writeBuffer(headerBuf, 0, new Uint32Array([cap, cap, 0, 0]));
    },
    destroy() {
      for (const b of this.allBufs) { try { b.destroy(); } catch {} }
    }
  };
}

async function sha256Buffer(device, gpuBuf, byteLen) {
  const rb = device.createBuffer({ size: byteLen, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const enc = device.createCommandEncoder();
  enc.copyBufferToBuffer(gpuBuf, 0, rb, 0, byteLen);
  device.queue.submit([enc.finish()]);
  await rb.mapAsync(GPUMapMode.READ);
  const bytes = new Uint8Array(rb.getMappedRange().slice(0));
  rb.unmap();
  rb.destroy();
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
  return { hex, f32: new Float32Array(bytes.buffer) };
}

async function benchBackend(device, label, cap, substeps, steps, makeOp, readTarget) {
  const seed = seedAosParticles(cap);
  const world = makeMockWorld(device, cap, seed);
  const op = makeOp(world);

  // Warmup
  for (let i = 0; i < 2; i++) {
    if (op.prepareStep) op.prepareStep(world, 1 / 60);
    const enc = device.createCommandEncoder();
    op.encodeStep(enc, world, 1 / 60, { readTelemetry: false });
    device.queue.submit([enc.finish()]);
    await device.queue.onSubmittedWorkDone();
  }

  // Timed GPU steps
  const t0 = performance.now();
  for (let i = 0; i < steps; i++) {
    if (op.prepareStep) op.prepareStep(world, 1 / 60);
    const enc = device.createCommandEncoder();
    op.encodeStep(enc, world, 1 / 60, { readTelemetry: false });
    device.queue.submit([enc.finish()]);
  }
  await device.queue.onSubmittedWorkDone();
  const t1 = performance.now();
  const wallMs = (t1 - t0) / steps;

  // Determinism & conservation check: 2 fresh runs of 3 steps from identical seed
  const hashes = [];
  let mass1 = 0;
  for (let r = 0; r < 2; r++) {
    world.resetParticles(seed);
    const op2 = makeOp(world);
    for (let s = 0; s < 3; s++) {
      if (op2.prepareStep) op2.prepareStep(world, 1 / 60);
      const enc = device.createCommandEncoder();
      op2.encodeStep(enc, world, 1 / 60, { readTelemetry: false });
      device.queue.submit([enc.finish()]);
    }
    await device.queue.onSubmittedWorkDone();
    const { buf, len, isSoa } = readTarget(world, op2);
    const res = await sha256Buffer(device, buf, len);
    hashes.push(res.hex);
    if (r === 0) {
      mass1 = 0;
      const stride = isSoa ? 4 : 32;
      for (let i = 0; i < cap; i++) mass1 += res.f32[i * stride + 3];
    }
    op2.dispose();
  }

  op.dispose();
  world.destroy();
  return {
    label,
    cap,
    substeps,
    msPerStep: Number(wallMs.toFixed(3)),
    hz: Number((1000 / wallMs).toFixed(1)),
    msPerSubstep: Number((wallMs / substeps).toFixed(4)),
    relMassErr: Math.abs(mass1 - seed.mass0) / seed.mass0,
    bitwiseDeterministic: hashes[0] === hashes[1],
    hash0: hashes[0].slice(0, 16),
    hash1: hashes[1].slice(0, 16)
  };
}

async function runSf64ParityAndSubnormals(device) {
  const wgsl = await (await fetch('/ulg-core/generated/mpm_sf64_verify.wgsl')).text();
  const golden = await (await fetch('/sf64_golden.json')).json();
  const n = golden.count;
  const jBits = new BigUint64Array(n);
  const kBits = new BigUint64Array(n);
  const expP = new BigUint64Array(n);
  const expDp = new BigUint64Array(n);
  for (let i = 0; i < n; i++) {
    jBits[i] = BigInt('0x' + golden.samples[i][0]);
    kBits[i] = BigInt('0x' + golden.samples[i][1]);
    expP[i] = BigInt('0x' + golden.samples[i][2]);
    expDp[i] = BigInt('0x' + golden.samples[i][3]);
  }
  const ST = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST;
  const sp = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(sp, 0, new Uint32Array([n, 0, 0, 0]));
  const bj = device.createBuffer({ size: n * 8, usage: ST }); device.queue.writeBuffer(bj, 0, jBits);
  const bk = device.createBuffer({ size: n * 8, usage: ST }); device.queue.writeBuffer(bk, 0, kBits);
  const bp = device.createBuffer({ size: n * 8, usage: ST });
  const bdp = device.createBuffer({ size: n * 8, usage: ST });
  const pipe = device.createComputePipeline({
    layout: 'auto',
    compute: { module: device.createShaderModule({ code: wgsl }), entryPoint: 'eval_sf64_law' }
  });
  const bg = device.createBindGroup({
    layout: pipe.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: sp } },
      { binding: 1, resource: { buffer: bj } },
      { binding: 2, resource: { buffer: bk } },
      { binding: 3, resource: { buffer: bp } },
      { binding: 4, resource: { buffer: bdp } }
    ]
  });
  const enc = device.createCommandEncoder();
  const pass = enc.beginComputePass();
  pass.setPipeline(pipe); pass.setBindGroup(0, bg); pass.dispatchWorkgroups(Math.ceil(n / 64));
  pass.end();
  const rp = device.createBuffer({ size: n * 8, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const rdp = device.createBuffer({ size: n * 8, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  enc.copyBufferToBuffer(bp, 0, rp, 0, n * 8);
  enc.copyBufferToBuffer(bdp, 0, rdp, 0, n * 8);
  device.queue.submit([enc.finish()]);
  await rp.mapAsync(GPUMapMode.READ);
  await rdp.mapAsync(GPUMapMode.READ);
  const gotP = new BigUint64Array(rp.getMappedRange().slice(0));
  const gotDp = new BigUint64Array(rdp.getMappedRange().slice(0));
  rp.unmap(); rdp.unmap();
  let maxUlpP = 0n, maxUlpDp = 0n;
  for (let i = 0; i < n; i++) {
    const dp1 = gotP[i] > expP[i] ? (gotP[i] - expP[i]) : (expP[i] - gotP[i]);
    const dp2 = gotDp[i] > expDp[i] ? (gotDp[i] - expDp[i]) : (expDp[i] - gotDp[i]);
    if (dp1 > maxUlpP) maxUlpP = dp1;
    if (dp2 > maxUlpDp) maxUlpDp = dp2;
  }

  // Audit #6 live GPU test of emitted f64_to_f32 across subnormals & carry boundaries
  const cases = [
    0.0, -0.0, 1.0, -1.5,
    Math.pow(2, -149),                // min positive f32 subnormal
    Math.pow(2, -150),                // exact half-way to 0 (ties to even -> 0)
    Math.pow(2, -150) * 1.0001,       // rounds up to 2^-149! (sh == 25!)
    Math.pow(2, -148),
    Math.pow(2, -126) - Math.pow(2, -150), // rounds UP across subnormal->normal 2^-126!
    -Math.pow(2, -126) + Math.pow(2, -150),
    Math.pow(2, -126),
    3.4028234663852886e38,            // FLT_MAX
    1e40,                             // overflow -> +Inf
    Infinity, -Infinity
  ];
  const f64Arr = new Float64Array(cases);
  const u32In = new Uint32Array(f64Arr.buffer);
  const f32Exp = new Float32Array(cases);
  const u32Exp = new Uint32Array(f32Exp.buffer);
  const subWgsl = wgsl + `
@group(0) @binding(5) var<storage, read> f64_test_in: array<vec2<u32>>;
@group(0) @binding(6) var<storage, read_write> f32_test_out: array<u32>;
@compute @workgroup_size(64)
fn test_f64_to_f32(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x >= arrayLength(&f64_test_in)) { return; }
  f32_test_out[gid.x] = bitcast<u32>(f64_to_f32(f64_test_in[gid.x]));
}
`;
  const bIn = device.createBuffer({ size: u32In.byteLength, usage: ST });
  device.queue.writeBuffer(bIn, 0, u32In);
  const bOut = device.createBuffer({ size: cases.length * 4, usage: ST });
  const bRb = device.createBuffer({ size: cases.length * 4, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const sPipe = device.createComputePipeline({
    layout: 'auto',
    compute: { module: device.createShaderModule({ code: subWgsl }), entryPoint: 'test_f64_to_f32' }
  });
  const sBg = device.createBindGroup({
    layout: sPipe.getBindGroupLayout(0),
    entries: [
      { binding: 5, resource: { buffer: bIn } },
      { binding: 6, resource: { buffer: bOut } }
    ]
  });
  const sEnc = device.createCommandEncoder();
  const sPass = sEnc.beginComputePass();
  sPass.setPipeline(sPipe); sPass.setBindGroup(0, sBg); sPass.dispatchWorkgroups(1);
  sPass.end();
  sEnc.copyBufferToBuffer(bOut, 0, bRb, 0, cases.length * 4);
  device.queue.submit([sEnc.finish()]);
  await bRb.mapAsync(GPUMapMode.READ);
  const gotU32 = new Uint32Array(bRb.getMappedRange().slice(0));
  bRb.unmap();
  let subMismatches = 0;
  for (let i = 0; i < cases.length; i++) {
    if (gotU32[i] !== u32Exp[i]) subMismatches++;
  }

  return {
    count: n,
    maxUlpPressure: Number(maxUlpP),
    maxUlpDeriv: Number(maxUlpDp),
    exact0Ulp: maxUlpP === 0n && maxUlpDp === 0n,
    f64ToF32SubnormalTests: cases.length,
    f64ToF32SubnormalExact: subMismatches === 0
  };
}

async function runAuditContractChecks(device, hub, wgslF32) {
  const cap = 256;
  const seed = seedAosParticles(cap, true);
  const world = makeMockWorld(device, cap, seed);
  const stage = createPeerComputeEshkolMpmStage({ hub, world, wgslSource: wgslF32, options: { substeps: 4, syncAosEachStep: true } });
  const op = stage.operator;
  // Validate live registration & execution through real ADR-0003 UnifiedLawGraph + LawDagEpochScheduler
  const lawGraph = createUnifiedLawGraph(world, { label: 'ulg2-adr0003-verify' });
  lawGraph.registerOperator(op);
  const graphStep = await lawGraph.executeStep(1 / 60, { readTelemetry: true });
  const contractOk = (
    op.id === 'unified-mlsmpm-continuum' &&
    op.spatialAuthority === 'canonical-ss-epoch' &&
    op.isActive(world) === true &&
    graphStep.executedOnGpu === true &&
    graphStep.activeOperators.includes('unified-mlsmpm-continuum') &&
    lawGraph.getStats().spatialAuthority === 'canonical-ss-epoch'
  );
  const telem = graphStep.telemetry['unified-mlsmpm-continuum'] || null;
  const aosRes = await sha256Buffer(device, world.mpmParticlesBuf, 128);
  // Particle 0 is pinned (flags=1, solid temp=320K): pos unchanged, vel==0, F==I (Audit #7)
  const p0 = aosRes.f32;
  const pinnedOk = (
    Math.abs(p0[0] - seed.particles[0]) < 1e-6 &&
    Math.abs(p0[1] - seed.particles[1]) < 1e-6 &&
    Math.abs(p0[2] - seed.particles[2]) < 1e-6 &&
    p0[4] === 0 && p0[5] === 0 && p0[6] === 0 &&
    p0[8] === 1 && p0[13] === 1 && p0[18] === 1
  );
  lawGraph.dispose();
  world.destroy();
  return {
    contractOk,
    adr0003EpochSchedulerSchema: lawGraph.getStats().epochSchedulerSchema,
    telemetryReadbackOk: Boolean(telem && telem.hasReadback && telem.activeCount === cap && telem.totalMassKg > 0),
    pinnedInvarianceOk: pinnedOk,
    telemetrySample: telem
  };
}

window.__RUN_BENCH__ = async () => {
  const adapter = await navigator.gpu.requestAdapter();
  const device = await adapter.requestDevice();
  const info = adapter.info || {};

  // 1. Compile mpm_continuum.esk LIVE IN BROWSER via ulg_mpm_emitter.wasm!
  const eskSrc = await (await fetch('/ulg-core/operators/mpm_continuum.esk')).text();
  const emT0 = performance.now();
  const mod = await createEmitterModule();
  const ptrF32 = mod.ccall('eshkol_mpm_compile_esk_to_wgsl_alloc', 'number', ['string', 'number'], [eskSrc, 0]);
  const wgslF32 = mod.UTF8ToString(ptrF32);
  mod._free(ptrF32);
  const compileF32Ms = Number((performance.now() - emT0).toFixed(2));

  const emT1 = performance.now();
  const ptrSf64 = mod.ccall('eshkol_mpm_compile_esk_to_wgsl_alloc', 'number', ['string', 'number'], [eskSrc, 1]);
  const wgslSf64 = mod.UTF8ToString(ptrSf64);
  mod._free(ptrSf64);
  const compileSf64Ms = Number((performance.now() - emT1).toFixed(2));

  // 2. PeerCompute GPUHubManager integration + Audit contract checks
  const hub = new GPUHubManager();
  const auditChecks = await runAuditContractChecks(device, hub, wgslF32);

  // 3. Head-to-head A/B benchmarks at 10K (Colin's exact target), 16K, 64K, and 256K particles
  const results = [];
  for (const [cap, steps] of [[10000, 10], [16384, 8], [65536, 6], [262144, 4]]) {
    const legacy = await benchBackend(
      device, '3cd88c05_legacy_cas', cap, 20, steps,
      (w) => createUnifiedMlsMpmContinuumOperator(w, { substeps: 20, xpbdIters: 0 }),
      (w) => ({ buf: w.mpmParticlesBuf, len: cap * 128, isSoa: false })
    );
    const v2f32 = await benchBackend(
      device, 'ulg2_eshkol_v2_sram_f32', cap, 20, steps,
      (w) => createPeerComputeEshkolMpmStage({ hub, world: w, wgslSource: wgslF32, options: { substeps: 20, syncAosEachStep: false } }).operator,
      (w, op) => ({ buf: op.handles.rt.ulg_gpu_arena_get(op.handles.pSoaH), len: cap * 16, isSoa: true })
    );
    results.push({
      cap,
      legacy,
      ulg2_v2_f32: v2f32,
      speedupF32: Number((legacy.msPerStep / v2f32.msPerStep).toFixed(2))
    });
  }

  // Also benchmark 10K & 64K sf64 exact end-to-end 53-bit P2G mode
  const sf64_10k = await benchBackend(
    device, 'ulg2_eshkol_v2_sram_sf64', 10000, 20, 6,
    (w) => createPeerComputeEshkolMpmStage({ hub, world: w, wgslSource: wgslSf64, options: { substeps: 20, precision: 'sf64', syncAosEachStep: false } }).operator,
    (w, op) => ({ buf: op.handles.rt.ulg_gpu_arena_get(op.handles.pSoaH), len: 10000 * 16, isSoa: true })
  );
  const sf64_64k = await benchBackend(
    device, 'ulg2_eshkol_v2_sram_sf64', 65536, 20, 4,
    (w) => createPeerComputeEshkolMpmStage({ hub, world: w, wgslSource: wgslSf64, options: { substeps: 20, precision: 'sf64', syncAosEachStep: false } }).operator,
    (w, op) => ({ buf: op.handles.rt.ulg_gpu_arena_get(op.handles.pSoaH), len: 65536 * 16, isSoa: true })
  );

  // 4. 0-ULP sf64 verification + f64_to_f32 subnormals
  const sf64Parity = await runSf64ParityAndSubnormals(device);

  return {
    adapter: { vendor: info.vendor, arch: info.architecture },
    inBrowserEskCompile: { compileF32Ms, compileSf64Ms, wgslF32Bytes: wgslF32.length, wgslSf64Bytes: wgslSf64.length },
    peercomputeGpuHubAttached: Boolean(hub),
    auditChecks,
    abResults: results,
    sf64_10k,
    sf64_64k,
    sf64Parity
  };
};
</script></body></html>
"""

class BenchHandler(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        p = self.path.split("?", 1)[0]
        if p == "/favicon.ico":
            self.send_response(204); self.end_headers(); return
        if p == "/" or p == "/bench.html":
            data = BENCH_HTML.encode("utf-8")
            ctype = "text/html"
        elif p == "/sf64_golden.json":
            data = GOLDEN_JSON.read_bytes()
            ctype = "application/json"
        elif p.startswith("/peercompute/"):
            fp = PEERCOMPUTE_ROOT / p[len("/peercompute/"):]
            if not fp.exists():
                self.send_response(404); self.end_headers(); return
            data = fp.read_bytes()
            ctype = "application/javascript" if fp.suffix in (".js", ".mjs") else "application/octet-stream"
        else:
            fp = WT / p.lstrip("/")
            if not fp.exists():
                self.send_response(404); self.end_headers(); return
            data = fp.read_bytes()
            ext = fp.suffix
            ctype = {
                ".js": "application/javascript",
                ".mjs": "application/javascript",
                ".wasm": "application/wasm",
                ".wgsl": "text/plain",
                ".esk": "text/plain",
                ".json": "application/json",
            }.get(ext, "application/octet-stream")
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
    def log_message(self, *a):
        pass

srv = socketserver.TCPServer(("127.0.0.1", 0), BenchHandler)
port = srv.server_address[1]
t = threading.Thread(target=srv.serve_forever, daemon=True)
t.start()

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
        headless=True,
        args=["--headless=new", "--enable-unsafe-webgpu", "--enable-features=WebGPU"]
    )
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
    page.on("console", lambda m: errors.append(f"CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None)
    page.goto(f"http://127.0.0.1:{port}/bench.html", wait_until="networkidle")
    try:
        res = page.evaluate("() => window.__RUN_BENCH__()")
        print(json.dumps({"ok": True, "errors": errors, "result": res}, indent=2))
    except Exception as exc:
        print(json.dumps({"ok": False, "exception": str(exc), "errors": errors}, indent=2))
        sys.exit(1)
    finally:
        browser.close()
        srv.shutdown()

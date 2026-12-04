import test from 'node:test';
import assert from 'node:assert/strict';

import {
  COMPACT_PLACEMENT_CLAIM_BINDINGS,
  COMPACT_PLACEMENT_COLLECT_BINDINGS,
  COMPACT_PLACEMENT_COMMIT_BINDINGS,
  runCompactReactionProductPlacementWebGpu,
  sphCompactReactionPlacementClaimWgsl,
  sphCompactReactionPlacementCollectWgsl,
  sphCompactReactionPlacementCommitWgsl
} from '../src/runtime/sph/sphCompactReactionPlacementGpu.js';
import { deriveCompoundClosure } from '../src/runtime/material/compoundClosure.js';
import { opticalRenderParams } from '../src/runtime/material/opticalClosure.js';
import { createResidentProductMassHandle } from '../src/runtime/sph/sphReactionGpuSummary.js';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

function createMockDevice({
  maxStorageBufferBindingSize = 134217728,
  maxComputeWorkgroupsPerDimension = 65535
} = {}) {
  const createdBuffers = [];
  const createdBindGroups = [];
  const createdPipelines = [];
  const writeBufferCalls = [];
  const submittedEncoders = [];
  const destroyedBuffers = [];
  const clearBufferCalls = [];

  const device = {
    limits: { maxStorageBufferBindingSize, maxComputeWorkgroupsPerDimension },
    createBuffer(desc) {
      const buf = {
        ...desc,
        destroyed: false,
        destroy() {
          this.destroyed = true;
          destroyedBuffers.push(this);
        }
      };
      createdBuffers.push(buf);
      return buf;
    },
    createShaderModule({ label, code }) {
      return { label, code };
    },
    createBindGroupLayout(desc) {
      return { kind: 'bgl', ...desc };
    },
    createPipelineLayout(desc) {
      return { kind: 'pl', ...desc };
    },
    createComputePipeline(desc) {
      const pipe = { kind: 'pipe', ...desc };
      createdPipelines.push(pipe);
      return pipe;
    },
    createBindGroup(desc) {
      const bg = { kind: 'bg', ...desc };
      createdBindGroups.push(bg);
      return bg;
    },
    createCommandEncoder(desc) {
      const passes = [];
      const encoder = {
        label: desc?.label,
        passes,
        clearBuffer(buffer, offset, size) {
          clearBufferCalls.push({ buffer, offset, size });
        },
        beginComputePass(passDesc) {
          const pass = {
            label: passDesc?.label,
            pipeline: null,
            bindGroup: null,
            dispatches: [],
            setPipeline(p) { this.pipeline = p; },
            setBindGroup(_idx, bg) { this.bindGroup = bg; },
            dispatchWorkgroups(x) { this.dispatches.push(x); },
            end() {}
          };
          passes.push(pass);
          return pass;
        },
        finish() {
          return { kind: 'cmd', encoder };
        }
      };
      return encoder;
    },
    queue: {
      writeBuffer(buffer, offset, data) {
        writeBufferCalls.push({ buffer, offset, byteLength: data?.byteLength ?? 0 });
      },
      submit(cmds) {
        submittedEncoders.push(...cmds);
      },
      onSubmittedWorkDone() {
        return Promise.resolve();
      }
    }
  };
  return {
    device,
    createdBuffers,
    createdBindGroups,
    createdPipelines,
    writeBufferCalls,
    submittedEncoders,
    destroyedBuffers,
    clearBufferCalls
  };
}

test('compact reaction placement WGSL obeys <= 5 storage bindings, workgroup_size(64), canonical ABI & Star Spec', () => {
  const storageCount = (bindings) => bindings.filter(
    (b) => b.buffer?.type === 'storage' || b.buffer?.type === 'read-only-storage'
  ).length;

  assert.equal(storageCount(COMPACT_PLACEMENT_COLLECT_BINDINGS), 4);
  assert.equal(storageCount(COMPACT_PLACEMENT_CLAIM_BINDINGS), 4);
  assert.equal(storageCount(COMPACT_PLACEMENT_COMMIT_BINDINGS), 5);
  assert.ok(storageCount(COMPACT_PLACEMENT_COMMIT_BINDINGS) <= 8);

  const allWgsl = [
    sphCompactReactionPlacementCollectWgsl,
    sphCompactReactionPlacementClaimWgsl,
    sphCompactReactionPlacementCommitWgsl
  ];
  for (const code of allWgsl) {
    assert.match(code, /@compute\s+@workgroup_size\(64\)/);
    assert.doesNotMatch(code, /@workgroup_size\(1\b/);
    assert.doesNotMatch(code, /\b(sodium|naoh|h2o|water|cesium|fluorine|preset)\b/i);
  }

  // Pass 1 uses NaN-safe fail-closed mass <= 0, mechanics[4] validation, & 252/254 reservation guards.
  assert.match(sphCompactReactionPlacementCollectWgsl, /!\(mass_kg <= 0\.0\) \|\| !finite_f32\(mass_kg\)/);
  assert.match(sphCompactReactionPlacementCollectWgsl, /m4\.z > 0\.0[\s\S]*m4\.w > 0\.0/);
  assert.match(sphCompactReactionPlacementCollectWgsl, /abs\(status - PHASE_COMPANION_RESERVED_STATUS\) >= 0\.5/);
  assert.match(sphCompactReactionPlacementCollectWgsl, /abs\(status - SPLIT_SPARE_RESERVED_STATUS\) >= 0\.5/);

  // Pass 2 enforces strict row4.z == 1.0, row7.z == 1.0, finite_f32, physical per-pair radius, and condensed-only fallback.
  assert.doesNotMatch(sphCompactReactionPlacementClaimWgsl, /var<storage,\s*read_write>\s+next_state/);
  assert.doesNotMatch(sphCompactReactionPlacementClaimWgsl, /var<storage,\s*read_write>\s+next_thermo/);
  assert.match(sphCompactReactionPlacementClaimWgsl, /row4\.z != 1\.0/);
  assert.match(sphCompactReactionPlacementClaimWgsl, /row7\.z != 1\.0/);
  assert.match(sphCompactReactionPlacementClaimWgsl, /4\.0 \* \(event_support_r \+ cand_r\)/);
  assert.match(sphCompactReactionPlacementClaimWgsl, /event_condensed && phase_is_condensed/);

  // Pass 3A & 3B match canonical ABI (mechanics[7]=0, J/F rescaling, one-hot thermo1, preserved thermo2.x/w).
  assert.match(sphCompactReactionPlacementCommitWgsl, /fn commit_spare_placements/);
  assert.match(sphCompactReactionPlacementCommitWgsl, /fn commit_carrier_merges/);
  assert.match(sphCompactReactionPlacementCommitWgsl, /next_mechanics\[m_base \+ 7u\] = vec4<f32>\(0\.0, 0\.0, 0\.0, 0\.0\)/);
  assert.match(sphCompactReactionPlacementCommitWgsl, /def_row2\.x \* def_scale, def_row2\.yzw/);
  assert.match(sphCompactReactionPlacementCommitWgsl, /vec4<f32>\(old_t2\.x, merged_entities, old_t2\.z, old_t2\.w\)/);
});

test('compact reaction placement encodes 4 passes in 1 submit with zero steady-state churn', async () => {
  const mock = createMockDevice();
  const productEventBuffer = { id: 'pe' };
  const nextStateBuffer = { id: 'ns' };
  const nextThermoBuffer = { id: 'nt' };
  const nextMechanicsBuffer = { id: 'nm' };

  const res1 = runCompactReactionProductPlacementWebGpu({
    device: mock.device,
    productEventBuffer,
    eventCount: 256,
    particleCount: 128,
    nextStateBuffer,
    nextThermoBuffer,
    nextMechanicsBuffer,
    boxDimsM: [2, 2, 2],
    mergeRadiusM: 0.15
  });
  assert.equal(res1?.status, 'compact-product-placement-submitted');
  assert.equal(res1?.maxStorageBindingsPerPass, 5);
  assert.equal(mock.submittedEncoders.length, 1);
  assert.equal(mock.submittedEncoders[0].encoder.passes.length, 4);
  assert.deepEqual(
    mock.submittedEncoders[0].encoder.passes.map((p) => p.dispatches[0]),
    [2, 4, 4, 2]
  );
  assert.equal(mock.createdBuffers.length, 2);
  assert.equal(mock.createdBindGroups.length, 3);
  assert.equal(mock.writeBufferCalls.length, 1);
  assert.equal(mock.clearBufferCalls.length, 1);

  // Steady-state second step with same buffers and params: zero buffer/bindGroup/writeBuffer churn.
  const res2 = runCompactReactionProductPlacementWebGpu({
    device: mock.device,
    productEventBuffer,
    eventCount: 256,
    particleCount: 128,
    nextStateBuffer,
    nextThermoBuffer,
    nextMechanicsBuffer,
    boxDimsM: [2, 2, 2],
    mergeRadiusM: 0.15
  });
  assert.equal(res2?.status, 'compact-product-placement-submitted');
  assert.equal(mock.submittedEncoders.length, 2);
  assert.equal(mock.createdBuffers.length, 2);
  assert.equal(mock.createdBindGroups.length, 3);
  assert.equal(mock.writeBufferCalls.length, 1);
  assert.equal(mock.clearBufferCalls.length, 2);

  // Growing particleCount reallocates scratch and defers old scratch destruction cleanly.
  const res3 = runCompactReactionProductPlacementWebGpu({
    device: mock.device,
    productEventBuffer,
    eventCount: 1024,
    particleCount: 512,
    nextStateBuffer,
    nextThermoBuffer,
    nextMechanicsBuffer,
    boxDimsM: [2, 2, 2],
    mergeRadiusM: 0.15
  });
  assert.equal(res3?.status, 'compact-product-placement-submitted');
  assert.equal(mock.createdBuffers.length, 3);
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(mock.destroyedBuffers.length, 1);
});

test('compact reaction placement fails closed cleanly on invalid inputs, oversized scratch, or workgroup limit', () => {
  const mockSmallBuf = createMockDevice({ maxStorageBufferBindingSize: 64 });
  const mockSmallWg = createMockDevice({ maxComputeWorkgroupsPerDimension: 4 });
  const buf = { id: 'b' };
  assert.equal(runCompactReactionProductPlacementWebGpu({ device: null }), null);
  assert.equal(runCompactReactionProductPlacementWebGpu({
    device: mockSmallBuf.device,
    productEventBuffer: buf,
    eventCount: 0,
    particleCount: 10,
    nextStateBuffer: buf,
    nextThermoBuffer: buf,
    nextMechanicsBuffer: buf
  }), null);
  assert.equal(runCompactReactionProductPlacementWebGpu({
    device: mockSmallBuf.device,
    productEventBuffer: buf,
    eventCount: 100,
    particleCount: 100,
    nextStateBuffer: buf,
    nextThermoBuffer: buf,
    nextMechanicsBuffer: buf
  }), null);
  assert.equal(runCompactReactionProductPlacementWebGpu({
    device: mockSmallWg.device,
    productEventBuffer: buf,
    eventCount: 512,
    particleCount: 64,
    nextStateBuffer: buf,
    nextThermoBuffer: buf,
    nextMechanicsBuffer: buf
  }), null);
});

test('gas-phase reduced compounds use dilute Clausius-Mossotti refractive index and matte roughness 1.0', () => {
  for (const spec of [
    { key: 'NaOH', label: 'NaOH', atomCounts: { 11: 1, 8: 1, 1: 1 } },
    { key: 'Fe2O3', label: 'Fe2O3', atomCounts: { 26: 2, 8: 3 } }
  ]) {
    const closure = deriveCompoundClosure({ ...spec, allowReducedEstimates: true });
    const gasOpt = opticalRenderParams({
      material: spec.key,
      phase: 'gas',
      properties: closure.properties
    });
    const solidOpt = opticalRenderParams({
      material: spec.key,
      phase: 'solid',
      properties: closure.properties
    });
    assert.ok(gasOpt.ior > 1.0 && gasOpt.ior < 1.02, `${spec.key} gas IOR must be dilute (~1.0005), got ${gasOpt.ior}`);
    assert.equal(gasOpt.roughness, 1.0, `${spec.key} gas roughness must be 1.0`);
    assert.ok(solidOpt.ior > 1.15, `${spec.key} solid IOR should remain condensed (${solidOpt.ior})`);
  }

  // Exact phase density lookup when phases[0] is 'gas' and condensed phase is 'liquid' (no phases[0] fallback bug!).
  const gasFirstProps = {
    electronicGapEv: 6.5,
    ior: 1.50,
    molarMassKgPerMol: 0.04,
    phases: [
      { name: 'gas', densityKgPerM3: 10.0 },
      { name: 'liquid', densityKgPerM3: 1000.0 }
    ]
  };
  const gasFirstOpt = opticalRenderParams({ material: 'TestGasFirst', phase: 'gas', properties: gasFirstProps });
  // Exact Clausius-Mossotti: densRatio = 10/1000 = 0.01, L = (2.25 - 1)/(2.25 + 2) = 0.294118 -> n = 1 + 1.5*0.01*0.294118 = 1.004412
  const expectedGasIor = 1 + 1.5 * (10 / 1000) * ((1.5 * 1.5 - 1) / (1.5 * 1.5 + 2));
  assert.ok(
    Math.abs(gasFirstOpt.ior - expectedGasIor) < 1e-6,
    `[gas, liquid] material must use liquid rhoCond (got ${gasFirstOpt.ior}, expected ${expectedGasIor})`
  );
  assert.equal(gasFirstOpt.roughness, 1.0);
});

test('createResidentProductMassHandle never fabricates zero unplaced mass for unobserved compact placement', () => {
  const handle = createResidentProductMassHandle({
    schema: 'peercompute.ulg.sph-reaction-summary-execution.v1',
    productEventRowCount: 256,
    ledgerVisibleProductMassKg: 0.25,
    ledgerUnplacedProductMassKg: 0.75,
    ledgerUnplacedGasProductMassKg: 0.15,
    compactNonSsProductPlacement: {
      schema: 'peercompute.ulg.sph-compact-reaction-product-placement.v1',
      status: 'compact-product-placement-submitted',
      particleCount: 128,
      eventCount: 256,
      maxStorageBindingsPerPass: 5
    }
  });
  assert.equal(handle.prePlacementUnplacedProductMassKg, 0.75);
  assert.equal(handle.unplacedProductMassKg, 0.75);
  assert.equal(handle.unplacedGasProductMassKg, 0.15);
  assert.equal(handle.postPlacementReadbackObserved, false);
  assert.equal(handle.postPlacementMassAccountingStatus, 'unobserved-compact-gpu-placement-upper-bound');
  assert.equal(handle.postPlacementUnplacedProductMassKg, null);
  assert.equal(handle.postPlacementPlacedProductMassKg, null);
  assert.equal(handle.postPlacementMergedProductMassKg, null);
  assert.equal(handle.compactNonSsProductPlacement?.postPlacementReadbackObserved, false);
});

test('compact reaction placement native Vulkan WebGPU proof: multi-event folding, exact conservation, reservations, gas rejection & malformed filtering', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan compact reaction placement proof',
  timeout: 120_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });
  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e)));
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });

    const res = await page.evaluate(async () => {
      const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      const { runCompactReactionProductPlacementWebGpu } = await import('/src/runtime/sph/sphCompactReactionPlacementGpu.js');

      const upload = (arr, usage) => {
        const buf = device.createBuffer({
          size: arr.byteLength,
          usage: usage | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
        });
        device.queue.writeBuffer(buf, 0, arr);
        return buf;
      };
      const readback = async (buf, byteLength) => {
        const staging = device.createBuffer({
          size: byteLength,
          usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
        });
        const enc = device.createCommandEncoder();
        enc.copyBufferToBuffer(buf, 0, staging, 0, byteLength);
        device.queue.submit([enc.finish()]);
        await staging.mapAsync(GPUMapMode.READ);
        const out = new Float32Array(staging.getMappedRange().slice(0));
        staging.unmap();
        staging.destroy();
        return out;
      };

      const setEvent = (arr, e, {
        pos = [0.5, 0.5, 0.5],
        sourceMass = 0.05,
        materialId = 10,
        phaseId = 2,
        unplacedMass = 0.02,
        molarMass = 0.04,
        tempK = 600,
        restDensity = 1500,
        thermoStatus = 1,
        uJPerKg = 400000,
        vel = [1, 0, 0],
        supportVol = 0,
        mech6 = [1e9, 1e8, 1e6, 0.3],
        mech7x = 100,
        mech7y = 1.0,
        mechStatus = 1
      }) => {
        const b = e * 32;
        arr[b + 0] = pos[0]; arr[b + 1] = pos[1]; arr[b + 2] = pos[2]; arr[b + 3] = sourceMass;
        arr[b + 4] = materialId;
        arr[b + 9] = molarMass > 0 ? (sourceMass / molarMass) : 0;
        arr[b + 11] = phaseId;
        arr[b + 12] = 0; arr[b + 13] = unplacedMass; arr[b + 14] = 0; arr[b + 15] = molarMass;
        arr[b + 16] = tempK; arr[b + 17] = restDensity; arr[b + 18] = thermoStatus; arr[b + 19] = uJPerKg;
        arr[b + 20] = vel[0]; arr[b + 21] = vel[1]; arr[b + 22] = vel[2]; arr[b + 23] = supportVol;
        arr[b + 24] = mech6[0]; arr[b + 25] = mech6[1]; arr[b + 26] = mech6[2]; arr[b + 27] = mech6[3];
        arr[b + 28] = mech7x; arr[b + 29] = mech7y; arr[b + 30] = mechStatus; arr[b + 31] = 0;
      };

      // --- Scenario 1: Multi-event folding (3 concurrent events onto slot 0), Mode-2 spare (skipping 252/254/NaN-status/NaN-mass/corrupt-m4), & malformed rejection ---
      const P1 = 10;
      const E1 = 10;
      const state1 = new Float32Array(P1 * 8);
      const thermo1 = new Float32Array(P1 * 12);
      const mech1 = new Float32Array(P1 * 32);
      const events1 = new Float32Array(E1 * 32);

      // Slot 0: active compressed liquid carrier (mat=10, phase=2, mass=0.10, J=0.8, V0=0.10/1500, F=diag(0.9283177))
      const f0 = Math.cbrt(0.8);
      state1.set([0.50, 0.50, 0.50, 0.10,  0.5, -0.2, 0.1, 300000], 0);
      thermo1.set([10, 2, 500, 1500,  0.4, 0.6, 0, 0,  0.04, 1.5e24, 1, 0.035], 0);
      mech1.set([f0, 0, 0, 0,  f0, 0, 0, 0,  f0, 7.7, 8.8, 9.9,  0, 0, 0, 0,  0, 0, 0.8, 0.10 / 1500], 0);

      // Slot 1: empty reserved 252 (split-spare)
      thermo1[1 * 12 + 10] = 252;
      // Slot 2: empty reserved 254 (phase-companion)
      thermo1[2 * 12 + 10] = 254;
      // Slot 3: empty NaN thermo status (must fail closed, never be claimed!)
      thermo1[3 * 12 + 10] = Number.NaN;
      // Slot 4: ONLY unreserved empty spare slot!
      thermo1[4 * 12 + 10] = 0;
      // Slots 5..7: active solid carrier of mat=20 (phase=1)
      for (const s of [5, 6, 7]) {
        state1.set([1.5, 0.5, 0.5, 0.20,  0, 0, 0, 200000], s * 8);
        thermo1.set([20, 1, 400, 2000,  1, 0, 0, 0,  0.04, 3e24, 1, 0.04], s * 12);
        mech1.set([1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  0, 0, 1.0, 0.20 / 2000], s * 32);
      }
      // Slot 8: corrupt NaN particle mass with status=1 (must NEVER be recruited as empty spare!)
      state1.set([0.2, 0.2, 0.2, Number.NaN,  0, 0, 0, 0], 8 * 8);
      thermo1.set([10, 2, 500, 1500,  0, 1, 0, 0,  0.04, 1e24, 1, 0.04], 8 * 12);
      // Slot 9: active carrier of mat=10 closer to Event 0 than Slot 0, but corrupt mechanics[4].z == 0 (must be skipped in Pass 1!)
      state1.set([0.51, 0.50, 0.50, 0.10,  0, 0, 0, 300000], 9 * 8);
      thermo1.set([10, 2, 500, 1500,  0, 1, 0, 0,  0.04, 1.5e24, 1, 0.035], 9 * 12);
      mech1.set([1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  0, 0, 0.0, 0.0], 9 * 32);

      // Events 0, 1, 2: ALL 3 within capture radius of Slot 0 (mat=10, phase=2) -> must ALL fold into Slot 0!
      setEvent(events1, 0, { pos: [0.51, 0.50, 0.50], materialId: 10, phaseId: 2, unplacedMass: 0.02, vel: [2.0, 0.5, 0.0], uJPerKg: 500000, tempK: 700, restDensity: 1500 });
      setEvent(events1, 1, { pos: [0.49, 0.51, 0.50], materialId: 10, phaseId: 2, unplacedMass: 0.03, vel: [-1.0, 1.0, 0.5], uJPerKg: 450000, tempK: 650, restDensity: 1500 });
      setEvent(events1, 2, { pos: [0.50, 0.49, 0.51], materialId: 10, phaseId: 2, unplacedMass: 0.01, vel: [0.0, -2.0, 1.0], uJPerKg: 600000, tempK: 800, restDensity: 1500 });
      // Event 3: new material 30 (phase=3 gas) -> must claim ONLY unreserved spare Slot 4 (NOT 1/2/3)!
      setEvent(events1, 3, { pos: [0.80, 0.80, 0.80], materialId: 30, phaseId: 3, unplacedMass: 0.005, molarMass: 0.002, vel: [0, 3, 0], uJPerKg: 900000, tempK: 1000, restDensity: 0.1 });
      // Event 4: malformed row4.z = 255 (error status) -> must reject!
      setEvent(events1, 4, { pos: [0.50, 0.50, 0.50], materialId: 10, phaseId: 2, unplacedMass: 0.05, thermoStatus: 255 });
      // Event 5: malformed row7.z = 0 (mechanics not ready) -> must reject!
      setEvent(events1, 5, { pos: [0.50, 0.50, 0.50], materialId: 10, phaseId: 2, unplacedMass: 0.05, mechStatus: 0 });
      // Event 6: malformed row3.w = 0 (zero molar mass -> zero entities) -> must reject!
      setEvent(events1, 6, { pos: [0.50, 0.50, 0.50], materialId: 10, phaseId: 2, unplacedMass: 0.05, molarMass: 0 });
      // Event 7: malformed NaN phase_id -> must reject!
      setEvent(events1, 7, { pos: [0.50, 0.50, 0.50], materialId: 10, phaseId: Number.NaN, unplacedMass: 0.05 });
      // Event 8: malformed +Infinity rest_density -> must reject!
      setEvent(events1, 8, { pos: [0.50, 0.50, 0.50], materialId: 10, phaseId: 2, unplacedMass: 0.05, restDensity: Number.POSITIVE_INFINITY });
      // Event 9: malformed +Infinity product_u -> must reject!
      setEvent(events1, 9, { pos: [0.50, 0.50, 0.50], materialId: 10, phaseId: 2, unplacedMass: 0.05, uJPerKg: Number.POSITIVE_INFINITY });

      const bState1 = upload(state1, GPUBufferUsage.STORAGE);
      const bThermo1 = upload(thermo1, GPUBufferUsage.STORAGE);
      const bMech1 = upload(mech1, GPUBufferUsage.STORAGE);
      const bEv1 = upload(events1, GPUBufferUsage.STORAGE);

      runCompactReactionProductPlacementWebGpu({
        device,
        productEventBuffer: bEv1,
        eventCount: E1,
        particleCount: P1,
        nextStateBuffer: bState1,
        nextThermoBuffer: bThermo1,
        nextMechanicsBuffer: bMech1,
        boxDimsM: [2, 2, 2],
        mergeRadiusM: 0
      });

      const outState1 = await readback(bState1, state1.byteLength);
      const outThermo1 = await readback(bThermo1, thermo1.byteLength);
      const outMech1 = await readback(bMech1, mech1.byteLength);
      const outEv1 = await readback(bEv1, events1.byteLength);
      bState1.destroy(); bThermo1.destroy(); bMech1.destroy(); bEv1.destroy();

      // --- Scenario 2: Zero spares available -> Mode-3 condensed<->condensed allowed, gas<->condensed REJECTED ---
      const P2 = 1;
      const E2 = 2;
      const state2 = new Float32Array(P2 * 8);
      const thermo2 = new Float32Array(P2 * 12);
      const mech2 = new Float32Array(P2 * 32);
      const events2 = new Float32Array(E2 * 32);
      // Slot 0: solid carrier of mat=40 (phase=1, rho=2130)
      state2.set([0.4, 0.4, 0.4, 0.10,  0, 0, 0, 200000], 0);
      thermo2.set([40, 1, 500, 2130,  1, 0, 0, 0,  0.04, 1.5e24, 1, 0.04], 0);
      mech2.set([1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  0, 0, 1.0, 0.10 / 2130], 0);
      // Event 0: liquid (phase=2) of mat=40 far away -> Mode-3 condensed<->condensed MUST merge with carrier density!
      setEvent(events2, 0, { pos: [1.6, 1.6, 1.6], materialId: 40, phaseId: 2, unplacedMass: 0.02, restDensity: 1700, vel: [0, 0, 0], uJPerKg: 500000 });
      // Event 1: gas (phase=3) of mat=40 -> MUST BE REJECTED from merging into condensed solid carrier!
      setEvent(events2, 1, { pos: [0.4, 0.4, 0.4], materialId: 40, phaseId: 3, unplacedMass: 0.02, restDensity: 0.2, vel: [0, 0, 0], uJPerKg: 900000 });

      const bState2 = upload(state2, GPUBufferUsage.STORAGE);
      const bThermo2 = upload(thermo2, GPUBufferUsage.STORAGE);
      const bMech2 = upload(mech2, GPUBufferUsage.STORAGE);
      const bEv2 = upload(events2, GPUBufferUsage.STORAGE);

      runCompactReactionProductPlacementWebGpu({
        device,
        productEventBuffer: bEv2,
        eventCount: E2,
        particleCount: P2,
        nextStateBuffer: bState2,
        nextThermoBuffer: bThermo2,
        nextMechanicsBuffer: bMech2,
        boxDimsM: [2, 2, 2],
        mergeRadiusM: 0
      });

      const outState2 = await readback(bState2, state2.byteLength);
      const outMech2 = await readback(bMech2, mech2.byteLength);
      const outEv2 = await readback(bEv2, events2.byteLength);
      bState2.destroy(); bThermo2.destroy(); bMech2.destroy(); bEv2.destroy();

      // --- Scenario 3: Atomic commit_carrier_merges guard — f32 total_energy overflow MUST leave product_events unconsumed! ---
      const P3 = 1;
      const E3 = 1;
      const state3 = new Float32Array(P3 * 8);
      const thermo3 = new Float32Array(P3 * 12);
      const mech3 = new Float32Array(P3 * 32);
      const events3 = new Float32Array(E3 * 32);
      state3.set([0.5, 0.5, 0.5, 10.0,  0, 0, 0, 300000], 0);
      thermo3.set([50, 2, 500, 1500,  0, 1, 0, 0,  0.04, 1.5e26, 1, 0.04], 0);
      mech3.set([1, 0, 0, 0,  1, 0, 0, 0,  1, 0, 0, 0,  0, 0, 0, 0,  0, 0, 1.0, 10.0 / 1500], 0);
      // Finite product_u = 3.0e38 with dm = 5.0 overflows dm * u_e to +Infinity -> new_u is non-finite -> MUST abort atomically!
      setEvent(events3, 0, { pos: [0.5, 0.5, 0.5], materialId: 50, phaseId: 2, unplacedMass: 5.0, restDensity: 1500, vel: [0, 0, 0], uJPerKg: 3.0e38 });

      const bState3 = upload(state3, GPUBufferUsage.STORAGE);
      const bThermo3 = upload(thermo3, GPUBufferUsage.STORAGE);
      const bMech3 = upload(mech3, GPUBufferUsage.STORAGE);
      const bEv3 = upload(events3, GPUBufferUsage.STORAGE);

      runCompactReactionProductPlacementWebGpu({
        device,
        productEventBuffer: bEv3,
        eventCount: E3,
        particleCount: P3,
        nextStateBuffer: bState3,
        nextThermoBuffer: bThermo3,
        nextMechanicsBuffer: bMech3,
        boxDimsM: [2, 2, 2],
        mergeRadiusM: 0
      });

      const outState3 = await readback(bState3, state3.byteLength);
      const outEv3 = await readback(bEv3, events3.byteLength);
      bState3.destroy(); bThermo3.destroy(); bMech3.destroy(); bEv3.destroy();
      device.destroy();

      return {
        status: 'ok',
        gpuErrors,
        outState1: Array.from(outState1),
        outThermo1: Array.from(outThermo1),
        outMech1: Array.from(outMech1),
        outEv1: Array.from(outEv1),
        outState2: Array.from(outState2),
        outMech2: Array.from(outMech2),
        outEv2: Array.from(outEv2),
        outState3: Array.from(outState3),
        outEv3: Array.from(outEv3)
      };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(res.status, 'ok');
    assert.deepEqual(res.gpuErrors, [], `WebGPU errors: ${res.gpuErrors.join('; ')}`);

    // Verify Scenario 1: ALL 3 concurrent events folded into Slot 0 with exact mass, momentum, U+KE, J/F & thermo parity!
    const expectedMass = 0.10 + 0.02 + 0.03 + 0.01;
    const expectedPx = 0.10 * 0.5 + 0.02 * 2.0 + 0.03 * (-1.0) + 0.01 * 0.0;
    const expectedPy = 0.10 * (-0.2) + 0.02 * 0.5 + 0.03 * 1.0 + 0.01 * (-2.0);
    const expectedPz = 0.10 * 0.1 + 0.02 * 0.0 + 0.03 * 0.5 + 0.01 * 1.0;
    const e0 = 0.10 * (300000 + 0.5 * (0.25 + 0.04 + 0.01));
    const e1 = 0.02 * (500000 + 0.5 * (4.0 + 0.25));
    const e2 = 0.03 * (450000 + 0.5 * (1.0 + 1.0 + 0.25));
    const e3 = 0.01 * (600000 + 0.5 * (4.0 + 1.0));
    const expectedTotalE = e0 + e1 + e2 + e3;

    const gotMass = res.outState1[3];
    const gotVx = res.outState1[4];
    const gotVy = res.outState1[5];
    const gotVz = res.outState1[6];
    const gotU = res.outState1[7];
    const gotTotalE = gotMass * (gotU + 0.5 * (gotVx * gotVx + gotVy * gotVy + gotVz * gotVz));

    assert.ok(Math.abs(gotMass - expectedMass) < 1e-6, `Mass mismatch: ${gotMass} vs ${expectedMass}`);
    assert.ok(Math.abs(gotMass * gotVx - expectedPx) < 1e-5, `Px mismatch`);
    assert.ok(Math.abs(gotMass * gotVy - expectedPy) < 1e-5, `Py mismatch`);
    assert.ok(Math.abs(gotMass * gotVz - expectedPz) < 1e-5, `Pz mismatch`);
    assert.ok(Math.abs(gotTotalE - expectedTotalE) / expectedTotalE < 1e-5, `Energy mismatch: ${gotTotalE} vs ${expectedTotalE}`);

    // J/F rescaling + mechanics[2].yzw preserved + thermo1 one-hot + thermo2.x/w preserved!
    const v0Old = 0.10 / 1500;
    const v0Add = 0.06 / 1500;
    const expectedV0 = v0Old + v0Add;
    const expectedJ = (0.8 * v0Old + v0Add) / expectedV0;
    const expectedF = Math.cbrt(expectedJ);
    assert.ok(Math.abs(res.outMech1[18] - expectedJ) < 1e-5, `J mismatch: ${res.outMech1[18]} vs ${expectedJ}`);
    assert.ok(Math.abs(res.outMech1[19] - expectedV0) < 1e-7, `V0 mismatch`);
    assert.ok(Math.abs(res.outMech1[0] - expectedF) < 1e-5, `F[0] mismatch`);
    assert.ok(Math.abs(res.outMech1[4] - expectedF) < 1e-5, `F[4] mismatch`);
    assert.ok(Math.abs(res.outMech1[8] - expectedF) < 1e-5, `F[8] mismatch`);
    assert.ok(Math.abs(res.outMech1[9] - 7.7) < 1e-5 && Math.abs(res.outMech1[10] - 8.8) < 1e-5 && Math.abs(res.outMech1[11] - 9.9) < 1e-5, 'mechanics[2].yzw must stay untouched');
    assert.deepEqual(res.outThermo1.slice(4, 8), [0, 1, 0, 0], 'thermo1 must reset to one-hot active phase');
    assert.ok(Math.abs(res.outThermo1[8] - 0.04) < 1e-6 && Math.abs(res.outThermo1[11] - 0.035) < 1e-6, 'thermo2.x and thermo2.w must stay unchanged on merge');

    // Events 0, 1, 2 consumed with disposition 4.0!
    for (const e of [0, 1, 2]) {
      assert.equal(res.outEv1[e * 32 + 13], 0, `Event ${e} unplaced mass must be zeroed`);
      assert.equal(res.outEv1[e * 32 + 18], 0, `Event ${e} thermo status must be zeroed`);
      assert.equal(res.outEv1[e * 32 + 31], 4, `Event ${e} disposition must be 4.0`);
    }

    // Reserved slots 1 (252), 2 (254), 3 (NaN status), 8 (NaN mass), and 9 (corrupt m4) MUST NOT be clobbered/claimed!
    assert.equal(res.outState1[1 * 8 + 3], 0, '252 split-spare slot must NOT be clobbered');
    assert.equal(res.outState1[2 * 8 + 3], 0, '254 phase-companion slot must NOT be clobbered');
    assert.equal(res.outState1[3 * 8 + 3], 0, 'NaN-status slot must NOT be claimed');
    assert.ok(Number.isNaN(res.outState1[8 * 8 + 3]), 'NaN-mass slot 8 must NOT be recruited as spare');
    assert.ok(Math.abs(res.outState1[9 * 8 + 3] - 0.10) < 1e-6, 'Corrupt m4 carrier slot 9 must NOT be claimed');
    assert.ok(Math.abs(res.outState1[4 * 8 + 3] - 0.005) < 1e-6, 'Unreserved spare slot 4 must receive Event 3');
    assert.equal(res.outThermo1[4 * 12 + 0], 30, 'Slot 4 material_id must be 30');
    assert.equal(res.outThermo1[4 * 12 + 1], 3, 'Slot 4 phase_id must be 3');
    assert.deepEqual(res.outMech1.slice(4 * 32 + 28, 4 * 32 + 32), [0, 0, 0, 0], 'Slot 4 mechanics[7] must be zero');
    assert.equal(res.outEv1[3 * 32 + 31], 3, 'Event 3 disposition must be 3.0');

    // Malformed events 4..9 MUST stay rejected (disposition == 0)!
    for (const e of [4, 5, 6, 7, 8, 9]) {
      assert.equal(res.outEv1[e * 32 + 31], 0, `Malformed event ${e} must be rejected`);
    }

    // Verify Scenario 2: Mode-3 condensed<->condensed merged using carrier density, gas<->condensed REJECTED!
    assert.ok(Math.abs(res.outState2[3] - 0.12) < 1e-6, `Scenario 2 mass must be 0.12 (gas rejected!), got ${res.outState2[3]}`);
    const expectedV0S2 = (0.10 + 0.02) / 2130;
    assert.ok(Math.abs(res.outMech2[19] - expectedV0S2) < 1e-7, `Condensed fallback must use carrier rest density 2130 (got V0=${res.outMech2[19]} vs ${expectedV0S2})`);
    assert.equal(res.outEv2[0 * 32 + 31], 5, 'Condensed fallback event disposition must be 5.0');
    assert.equal(res.outEv2[1 * 32 + 31], 0, 'Gas->condensed event must be rejected (disposition 0)');
    assert.ok(Math.abs(res.outEv2[1 * 32 + 13] - 0.02) < 1e-6, 'Rejected gas event must retain its unplaced mass');

    // Verify Scenario 3: Atomic commit_carrier_merges overflow guard leaves carrier AND product_events untouched!
    assert.ok(Math.abs(res.outState3[3] - 10.0) < 1e-6, 'Overflowing merge must leave carrier mass untouched');
    assert.ok(Math.abs(res.outEv3[13] - 5.0) < 1e-6, 'Overflowing merge must NOT consume product_events unplaced mass');
    assert.equal(res.outEv3[18], 1, 'Overflowing merge must NOT clear product_events ready status');
    assert.equal(res.outEv3[31], 0, 'Overflowing merge must leave event disposition 0');

    await ctx.close();
  } finally {
    await browser.close();
  }
});

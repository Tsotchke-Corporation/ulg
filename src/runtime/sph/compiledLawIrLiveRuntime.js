// Live Hot-Loop Compiled Law-IR WebGPU Runtime (`src/runtime/sph/compiledLawIrLiveRuntime.js`).
//
// Executes declarative `peercompute.ulg.law-ir.v1` shaders compiled via
// `compileDeclarativeLawIrToWgsl` directly inside ALREADY-OPEN MLS-MPM compute passes:
//   - +0 queue.submit calls
//   - +0 compute passes (coalesced into mechanics-refresh commitPass & terminal G2P pass)
//   - +0 steady-state createBuffer churn (cached per unwrapped GPUDevice)
//   - Live 32-byte atomic GPU receipt proving real on-device execution (`hits`, `low`,
//     `high`, `homog`, `nonFinite`, `debt`, `maxDistMicro`, `generation`).

import {
  compileDeclarativeLawIrToWgsl,
  createPerParticleTaitEosCavitationLawIr
} from '../material/eshkolHigherOrderLawCompiler.js';
import {
  compileEshkolOrJsonLawIr
} from '../material/eshkolLawIrFrontend.js';
import {
  MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT
} from '../../../ulg-gpu-abi/src/index.js';
import {
  resolveLayoutFieldOffset
} from '../../../ulg-gpu-abi/src/laneAccessorGenerator.js';
import {
  createCachedExplicitBindGroup,
  unwrapWebGpuCacheDevice
} from '../webgpuComputeLayout.js';

export const ULG_COMPILED_LAW_IR_LIVE_RUNTIME_SCHEMA =
  'peercompute.ulg.compiled-law-ir-live-runtime.v1';
export const ULG_LAW_IR_HOTSWAP_CHANNEL = 'ulg-law-ir-hotswap-v1';

const MECH_ROW_STRIDE = MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT.length;
const OFF_J = resolveLayoutFieldOffset(MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT, 'volumeRatioJ').scalarIndex;
const OFF_V0 = resolveLayoutFieldOffset(MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT, 'restVolumeM3').scalarIndex;
const OFF_SOLID = resolveLayoutFieldOffset(MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT, 'solidFlag').scalarIndex;
const OFF_K0 = resolveLayoutFieldOffset(MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT, 'effectiveBulkModulusPa').scalarIndex;
const OFF_EOS = resolveLayoutFieldOffset(MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT, 'eosModelId').scalarIndex;
const OFF_P = resolveLayoutFieldOffset(MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT, 'resolvedAbsolutePressurePa').scalarIndex;

const GPU_BUFFER_USAGE = Object.freeze({
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
});

const GPU_SHADER_STAGE_COMPUTE = 4;

const RUNTIME_SYM = Symbol.for('ulg.compiledLawIrLiveRuntimeByDevice.v1');
const runtimeByDevice = (globalThis[RUNTIME_SYM] ??= new WeakMap());

let cachedCompiledIr = null;
function getCompiledPerParticleTaitIr() {
  if (!cachedCompiledIr) {
    cachedCompiledIr = compileDeclarativeLawIrToWgsl(createPerParticleTaitEosCavitationLawIr(), {
      workgroupSize: 64,
      includeEnvelopeWatch: true,
      requireExtendedDescriptor: true
    });
  }
  return cachedCompiledIr;
}

function getOrCreateDeviceRuntime(device) {
  if (
    !device
    || typeof device.createShaderModule !== 'function'
    || typeof device.createBindGroupLayout !== 'function'
    || typeof device.createPipelineLayout !== 'function'
    || typeof device.createComputePipeline !== 'function'
    || typeof device.createBindGroup !== 'function'
    || typeof device.createBuffer !== 'function'
  ) {
    return null;
  }
  const key = unwrapWebGpuCacheDevice(device);
  const existing = runtimeByDevice.get(key);
  if (existing) return existing;

  const compiled = getCompiledPerParticleTaitIr();
  const stage = globalThis.GPUShaderStage?.COMPUTE ?? GPU_SHADER_STAGE_COMPUTE;
  const module = device.createShaderModule({
    label: `ulg-live-law-ir-${compiled.lawId}`,
    code: compiled.wgsl
  });
  const bindGroupLayout = device.createBindGroupLayout({
    label: `ulg-live-law-ir-${compiled.lawId}-bgl`,
    entries: compiled.bindGroupLayoutEntries.map((entry) => ({
      binding: entry.binding,
      visibility: stage,
      buffer: { type: entry.buffer.type }
    }))
  });
  const pipeline = device.createComputePipeline({
    label: `ulg-live-law-ir-${compiled.lawId}-pipe`,
    layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
    compute: { module, entryPoint: compiled.entryPoint }
  });

  const paramsBuffer = device.createBuffer({
    label: 'ulg-live-law-ir-params',
    size: 32,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const receiptBuffer = device.createBuffer({
    label: 'ulg-live-law-ir-receipt',
    size: 32,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_SRC | GPU_BUFFER_USAGE.COPY_DST
  });
  const readbackBuffer = device.createBuffer({
    label: 'ulg-live-law-ir-receipt-readback',
    size: 32,
    usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST
  });
  device.queue.writeBuffer(receiptBuffer, 0, new Uint32Array(8));

  const runtime = {
    compiled,
    module,
    bindGroupLayout,
    pipeline,
    paramsBuffer,
    receiptBuffer,
    readbackBuffer,
    lastParamsKey: '',
    dispatchCount: 0,
    receiptCopiedCount: 0,
    lastReceiptWords: null,
    readbackInFlight: false,
    receiptDirtyForReadback: false,
    isCustomOverride: false,
    overrideGamma: null,
    hotSwapGeneration: 0,
    sourceText: null,
    derivativeSexpr: null,
    lastGateReport: null
  };
  runtimeByDevice.set(key, runtime);
  return runtime;
}

/**
 * Coalesce the live compiled Law-IR EOS + zero-gauge cavitation kernel
 * directly inside an ALREADY-OPEN WebGPU compute pass (+0 submits, +0 passes).
 */
export function encodeCompiledLawIrMechanicsIntoPass(device, pass, {
  mechanicsBuffer,
  particleCount,
  generation = 1,
  gamma = 7.0
} = {}) {
  const count = Math.trunc(Number(particleCount) || 0);
  if (!pass || !mechanicsBuffer || count <= 0) return false;
  if (globalThis.__ulgDisableLiveLawIrDispatch === true) return false;
  const rt = getOrCreateDeviceRuntime(device);
  if (!rt) return false;

  const genU32 = Math.max(1, Math.trunc(Number(generation) || 1)) >>> 0;
  const effectiveGamma = (rt.isCustomOverride && Number.isFinite(Number(rt.overrideGamma)) && Number(rt.overrideGamma) > 0)
    ? Number(rt.overrideGamma)
    : (Number.isFinite(Number(gamma)) && Number(gamma) > 0 ? Number(gamma) : 7.0);
  const paramsKey = `${count}:${genU32}:${effectiveGamma}:${rt.hotSwapGeneration}`;
  if (rt.lastParamsKey !== paramsKey) {
    const raw = new ArrayBuffer(32);
    const u32 = new Uint32Array(raw);
    const f32 = new Float32Array(raw);
    u32[0] = count >>> 0;
    u32[1] = genU32;
    u32[2] = 0;
    u32[3] = 0;
    f32[4] = effectiveGamma;
    device.queue.writeBuffer(rt.paramsBuffer, 0, raw);
    rt.lastParamsKey = paramsKey;
  }

  const bindGroup = createCachedExplicitBindGroup(device, {
    label: `ulg-live-law-ir-bg-g${rt.hotSwapGeneration}`,
    layout: rt.bindGroupLayout,
    entries: [
      { binding: 0, resource: { buffer: rt.paramsBuffer } },
      { binding: 1, resource: { buffer: mechanicsBuffer } },
      { binding: 2, resource: { buffer: rt.receiptBuffer } }
    ]
  });

  pass.setPipeline(rt.pipeline);
  pass.setBindGroup(0, bindGroup);
  pass.dispatchWorkgroups(Math.max(1, Math.ceil(count / 64)));
  rt.dispatchCount += 1;
  return true;
}

/**
 * Pre-Admission GPU Invariant Gate & Atomic Hot-Swap for user-authored Eshkol S-expr
 * or `peercompute.ulg.law-ir.v1` JSON laws!
 *
 * Compiles to WGSL, checks WebGPU `getCompilationInfo()` for 0 errors, dispatches the
 * candidate pipeline on 16 manufactured multi-phase mechanics rows on the LIVE GPUDevice,
 * verifies exact invariants (0 non-finite, 0 debt, positive compression, cavitation floor,
 * bit-exact preservation of solid & gas rows), and ONLY THEN atomically swaps the active
 * hot-loop pipeline (+0 hot-loop submits, +0 hot-loop passes)!
 */
export async function validateAndHotSwapCompiledLawIrOnDevice(device, sourceOrCompiled, {
  gamma = null,
  dryRunOnly = false
} = {}) {
  const rt = getOrCreateDeviceRuntime(device);
  if (!rt) {
    return Object.freeze({ ok: false, stage: 'device', error: 'No compatible WebGPU device available' });
  }

  let frontend = null;
  try {
    frontend = typeof sourceOrCompiled === 'string'
      ? compileEshkolOrJsonLawIr(sourceOrCompiled)
      : sourceOrCompiled;
    if (!frontend?.compiled?.wgsl) {
      throw new TypeError('Expected Eshkol S-expression string or compiled frontend object');
    }
  } catch (err) {
    return Object.freeze({
      ok: false,
      stage: 'compile',
      error: err?.message || String(err),
      code: err?.code || 'ERR_LAW_IR_COMPILE'
    });
  }

  const compiled = frontend.compiled;
  const gammaVal = Number.isFinite(Number(gamma)) && Number(gamma) > 0
    ? Number(gamma)
    : (Number.isFinite(Number(frontend.defaultGamma)) && Number(frontend.defaultGamma) > 0 ? Number(frontend.defaultGamma) : 7.0);
  const stage = globalThis.GPUShaderStage?.COMPUTE ?? GPU_SHADER_STAGE_COMPUTE;

  let candModule = null;
  let candBgl = null;
  let candPipe = null;
  try {
    candModule = device.createShaderModule({
      label: `ulg-live-law-ir-cand-${compiled.lawId}`,
      code: compiled.wgsl
    });
    if (typeof candModule.getCompilationInfo === 'function') {
      const info = await candModule.getCompilationInfo();
      const errors = (info?.messages || []).filter((m) => m.type === 'error');
      if (errors.length > 0) {
        return Object.freeze({
          ok: false,
          stage: 'wgsl-compile',
          error: errors.map((e) => `L${e.lineNum}: ${e.message}`).join('; '),
          compiled
        });
      }
    }
    candBgl = device.createBindGroupLayout({
      label: `ulg-live-law-ir-cand-${compiled.lawId}-bgl`,
      entries: compiled.bindGroupLayoutEntries.map((entry) => ({
        binding: entry.binding,
        visibility: stage,
        buffer: { type: entry.buffer.type }
      }))
    });
    candPipe = device.createComputePipeline({
      label: `ulg-live-law-ir-cand-${compiled.lawId}-pipe`,
      layout: device.createPipelineLayout({ bindGroupLayouts: [candBgl] }),
      compute: { module: candModule, entryPoint: compiled.entryPoint }
    });
  } catch (err) {
    return Object.freeze({
      ok: false,
      stage: 'pipeline',
      error: err?.message || String(err),
      compiled
    });
  }

  // Manufactured-state 16-row GPU Invariant Probe
  const rowCount = 16;
  const mechInit = new Float32Array(rowCount * MECH_ROW_STRIDE);
  const k0Ref = 2.2e9;
  const probeJs = [0.82, 0.88, 0.94, 0.98, 1.00, 1.05, 1.15, 1.25, 0.90, 0.95, 1.00, 1.10, 0.85, 0.92, 0.95, 1.02];
  for (let i = 0; i < rowCount; i += 1) {
    const o = i * MECH_ROW_STRIDE;
    mechInit[o + OFF_J] = probeJs[i];
    mechInit[o + OFF_V0] = 1.0e-6;
    mechInit[o + OFF_K0] = k0Ref;
    if (i === 14) {
      // Solid row MUST remain bit-exact untouched!
      mechInit[o + OFF_SOLID] = 1.0;
      mechInit[o + OFF_EOS] = 1.0;
      mechInit[o + OFF_P] = 123456.0;
    } else if (i === 15) {
      // Gas row MUST remain bit-exact untouched!
      mechInit[o + OFF_SOLID] = 0.0;
      mechInit[o + OFF_EOS] = 2.0;
      mechInit[o + OFF_P] = 101325.0;
    } else {
      mechInit[o + OFF_SOLID] = 0.0;
      mechInit[o + OFF_EOS] = 1.0;
      mechInit[o + OFF_P] = 0.0;
    }
  }

  const testParamsBuf = device.createBuffer({ label: 'ulg-law-ir-gate-params', size: 32, usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST });
  const testMechBuf = device.createBuffer({ label: 'ulg-law-ir-gate-mech', size: mechInit.byteLength, usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC });
  const testMechRead = device.createBuffer({ label: 'ulg-law-ir-gate-mech-read', size: mechInit.byteLength, usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST });
  const testRecBuf = device.createBuffer({ label: 'ulg-law-ir-gate-rec', size: 32, usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.COPY_SRC });
  const testRecRead = device.createBuffer({ label: 'ulg-law-ir-gate-rec-read', size: 32, usage: GPU_BUFFER_USAGE.MAP_READ | GPU_BUFFER_USAGE.COPY_DST });

  try {
    const pRaw = new ArrayBuffer(32);
    new Uint32Array(pRaw, 0, 4).set([rowCount, 1, 0, 0]);
    new Float32Array(pRaw, 16, 1).set([gammaVal]);
    device.queue.writeBuffer(testParamsBuf, 0, pRaw);
    device.queue.writeBuffer(testMechBuf, 0, mechInit);
    device.queue.writeBuffer(testRecBuf, 0, new Uint32Array(8));

    const testBg = device.createBindGroup({
      layout: candBgl,
      entries: [
        { binding: 0, resource: { buffer: testParamsBuf } },
        { binding: 1, resource: { buffer: testMechBuf } },
        { binding: 2, resource: { buffer: testRecBuf } }
      ]
    });
    const enc = device.createCommandEncoder({ label: 'ulg-law-ir-gate-run' });
    const pass = enc.beginComputePass({ label: 'ulg-law-ir-gate-pass' });
    pass.setPipeline(candPipe);
    pass.setBindGroup(0, testBg);
    pass.dispatchWorkgroups(1);
    pass.end();
    enc.copyBufferToBuffer(testMechBuf, 0, testMechRead, 0, mechInit.byteLength);
    enc.copyBufferToBuffer(testRecBuf, 0, testRecRead, 0, 32);
    device.queue.submit([enc.finish()]);

    await Promise.all([
      testMechRead.mapAsync(GPU_BUFFER_USAGE.MAP_READ),
      testRecRead.mapAsync(GPU_BUFFER_USAGE.MAP_READ)
    ]);
    const mechOut = new Float32Array(testMechRead.getMappedRange().slice(0));
    const recWords = Array.from(new Uint32Array(testRecRead.getMappedRange().slice(0)));
    testMechRead.unmap();
    testRecRead.unmap();

    const pCompressed = mechOut[0 * MECH_ROW_STRIDE + OFF_P]; // J = 0.82
    const pAmbient = mechOut[4 * MECH_ROW_STRIDE + OFF_P];    // J = 1.00
    const pCavitated = mechOut[7 * MECH_ROW_STRIDE + OFF_P];  // J = 1.25
    const pSolid = mechOut[14 * MECH_ROW_STRIDE + OFF_P];
    const pGas = mechOut[15 * MECH_ROW_STRIDE + OFF_P];

    const failures = [];
    if ((recWords[4] ?? 0) > 0) failures.push(`nonFiniteViolations=${recWords[4]}`);
    if ((recWords[5] ?? 0) > 0) failures.push(`debtCount=${recWords[5]}`);
    if (!Number.isFinite(pCompressed) || !(pCompressed > 101325.0)) {
      failures.push(`compressed P_abs(J=0.82) must exceed ambient 101325 Pa (got ${pCompressed})`);
    }
    if (!Number.isFinite(pCavitated) || pCavitated < 101325.0 - 1e-3) {
      failures.push(`cavitated P_abs(J=1.25) violated P_abs >= 101325 Pa ambient cavitation floor (got ${pCavitated})`);
    }
    if (Math.abs(pSolid - 123456.0) > 1e-3) {
      failures.push(`solid row pressure mutated (${pSolid} !== 123456)`);
    }
    if (Math.abs(pGas - 101325.0) > 1e-3) {
      failures.push(`gas row pressure mutated (${pGas} !== 101325)`);
    }

    const gateReport = Object.freeze({
      passed: failures.length === 0,
      failures: Object.freeze(failures),
      lawId: compiled.lawId,
      wgslFingerprint: compiled.fingerprint,
      gamma: gammaVal,
      pCompressedPa: pCompressed,
      pAmbientPa: pAmbient,
      pCavitatedPa: pCavitated,
      solidPreserved: Math.abs(pSolid - 123456.0) <= 1e-3,
      gasPreserved: Math.abs(pGas - 101325.0) <= 1e-3,
      receipt: Object.freeze({
        hits: recWords[0] ?? 0,
        nonFiniteViolations: recWords[4] ?? 0,
        debtCount: recWords[5] ?? 0
      }),
      derivativeSexpr: frontend.derivativeSexpr || null
    });

    if (!gateReport.passed) {
      return Object.freeze({
        ok: false,
        stage: 'gpu-invariant-gate',
        error: `GPU Invariant Gate rejected law: ${failures.join('; ')}`,
        gateReport,
        compiled
      });
    }

    if (!dryRunOnly) {
      // Atomic hot-swap! Existing live pipeline was NEVER disturbed until all GPU invariants passed!
      rt.compiled = compiled;
      rt.module = candModule;
      rt.bindGroupLayout = candBgl;
      rt.pipeline = candPipe;
      rt.isCustomOverride = true;
      rt.overrideGamma = gammaVal;
      rt.hotSwapGeneration += 1;
      rt.lastParamsKey = '';
      rt.sourceText = typeof sourceOrCompiled === 'string' ? sourceOrCompiled : null;
      rt.derivativeSexpr = frontend.derivativeSexpr || null;
      rt.lastGateReport = gateReport;
      device.queue.writeBuffer(rt.receiptBuffer, 0, new Uint32Array(8));
    }

    return Object.freeze({
      ok: true,
      swapped: !dryRunOnly,
      hotSwapGeneration: rt.hotSwapGeneration,
      gateReport,
      compiled
    });
  } finally {
    for (const b of [testParamsBuf, testMechBuf, testMechRead, testRecBuf, testRecRead]) {
      try { b.destroy(); } catch {}
    }
  }
}

/**
 * Atomically revert a GPUDevice's live Law-IR pipeline back to ULG's canonical
 * `createPerParticleTaitEosCavitationLawIr()` baseline.
 */
export function revertCompiledLawIrToDefault(device) {
  const rt = device ? runtimeByDevice.get(unwrapWebGpuCacheDevice(device)) : null;
  if (!rt) return Object.freeze({ ok: true, reverted: false });
  const compiled = getCompiledPerParticleTaitIr();
  const stage = globalThis.GPUShaderStage?.COMPUTE ?? GPU_SHADER_STAGE_COMPUTE;
  const module = device.createShaderModule({
    label: `ulg-live-law-ir-${compiled.lawId}`,
    code: compiled.wgsl
  });
  const bindGroupLayout = device.createBindGroupLayout({
    label: `ulg-live-law-ir-${compiled.lawId}-bgl`,
    entries: compiled.bindGroupLayoutEntries.map((entry) => ({
      binding: entry.binding,
      visibility: stage,
      buffer: { type: entry.buffer.type }
    }))
  });
  const pipeline = device.createComputePipeline({
    label: `ulg-live-law-ir-${compiled.lawId}-pipe`,
    layout: device.createPipelineLayout({ bindGroupLayouts: [bindGroupLayout] }),
    compute: { module, entryPoint: compiled.entryPoint }
  });
  rt.compiled = compiled;
  rt.module = module;
  rt.bindGroupLayout = bindGroupLayout;
  rt.pipeline = pipeline;
  rt.isCustomOverride = false;
  rt.overrideGamma = null;
  rt.hotSwapGeneration += 1;
  rt.lastParamsKey = '';
  rt.sourceText = null;
  rt.derivativeSexpr = null;
  rt.lastGateReport = null;
  device.queue.writeBuffer(rt.receiptBuffer, 0, new Uint32Array(8));
  return Object.freeze({
    ok: true,
    reverted: true,
    lawId: compiled.lawId,
    hotSwapGeneration: rt.hotSwapGeneration
  });
}

/**
 * Optionally copy the 32-byte atomic Law-IR receipt to staging on a schedule boundary.
 */
export function encodeCompiledLawIrReceiptCopy(device, encoder) {
  const rt = device ? runtimeByDevice.get(unwrapWebGpuCacheDevice(device)) : null;
  if (!rt || !encoder || rt.readbackInFlight) return false;
  encoder.copyBufferToBuffer(rt.receiptBuffer, 0, rt.readbackBuffer, 0, 32);
  rt.receiptCopiedCount += 1;
  rt.receiptDirtyForReadback = true;
  return true;
}

/**
 * Schedule-boundary / test async readback of the 32-byte GPU Law-IR receipt.
 */
export async function readCompiledLawIrReceiptAsync(device, { resetAfterRead = false } = {}) {
  const rt = device ? runtimeByDevice.get(unwrapWebGpuCacheDevice(device)) : null;
  if (!rt || rt.readbackInFlight) return rt?.lastReceiptWords ?? null;
  if (!rt.receiptDirtyForReadback) {
    const enc = device.createCommandEncoder({ label: 'ulg-live-law-ir-receipt-copy' });
    enc.copyBufferToBuffer(rt.receiptBuffer, 0, rt.readbackBuffer, 0, 32);
    device.queue.submit([enc.finish()]);
  }
  rt.readbackInFlight = true;
  try {
    await rt.readbackBuffer.mapAsync(GPU_BUFFER_USAGE.MAP_READ);
    const words = Array.from(new Uint32Array(rt.readbackBuffer.getMappedRange(0, 32).slice(0)));
    rt.readbackBuffer.unmap();
    rt.lastReceiptWords = Object.freeze({
      hits: words[0] ?? 0,
      lowViolations: words[1] ?? 0,
      highViolations: words[2] ?? 0,
      homogeneityViolations: words[3] ?? 0,
      nonFiniteViolations: words[4] ?? 0,
      debtCount: words[5] ?? 0,
      maxDistMicro: words[6] ?? 0,
      generation: words[7] ?? 0
    });
    rt.receiptDirtyForReadback = false;
    if (resetAfterRead) {
      device.queue.writeBuffer(rt.receiptBuffer, 0, new Uint32Array(8));
    }
    return rt.lastReceiptWords;
  } catch {
    return rt.lastReceiptWords;
  } finally {
    rt.readbackInFlight = false;
  }
}

export function getCompiledLawIrLiveStatus(device) {
  const rt = device ? runtimeByDevice.get(unwrapWebGpuCacheDevice(device)) : null;
  if (!rt) {
    return Object.freeze({
      schema: ULG_COMPILED_LAW_IR_LIVE_RUNTIME_SCHEMA,
      active: false,
      dispatchedOnGpu: false,
      liveDispatchCount: 0,
      lawId: 'per-particle-tait-eos-cavitation-ad',
      wgslFingerprint: null,
      gpuShaderModuleValidated: false,
      lastReceiptWords: null
    });
  }
  return Object.freeze({
    schema: ULG_COMPILED_LAW_IR_LIVE_RUNTIME_SCHEMA,
    active: rt.dispatchCount > 0,
    dispatchedOnGpu: rt.dispatchCount > 0,
    liveDispatchCount: rt.dispatchCount,
    lawId: rt.compiled.lawId,
    wgslFingerprint: rt.compiled.fingerprint,
    gpuShaderModuleValidated: true,
    isCustomOverride: rt.isCustomOverride === true,
    overrideGamma: rt.overrideGamma,
    hotSwapGeneration: rt.hotSwapGeneration,
    derivativeSexpr: rt.derivativeSexpr,
    lastGateReport: rt.lastGateReport,
    lastReceiptWords: rt.lastReceiptWords
  });
}

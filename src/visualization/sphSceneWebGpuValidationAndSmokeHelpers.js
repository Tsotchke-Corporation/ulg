import {
  resolveNativeRefractionTargetSetAction,
  retireNativeRefractionTargetSet
} from './nativeSurfaceResourceLifecycle.js';

const DEFAULT_GPU_TEXTURE_USAGE = {
  COPY_SRC: globalThis.GPUTextureUsage?.COPY_SRC ?? 1,
  COPY_DST: globalThis.GPUTextureUsage?.COPY_DST ?? 2,
  TEXTURE_BINDING: globalThis.GPUTextureUsage?.TEXTURE_BINDING ?? 4,
  RENDER_ATTACHMENT: globalThis.GPUTextureUsage?.RENDER_ATTACHMENT ?? 16
};

const DEFAULT_GPU_BUFFER_USAGE = {
  MAP_READ: globalThis.GPUBufferUsage?.MAP_READ ?? 1,
  COPY_SRC: globalThis.GPUBufferUsage?.COPY_SRC ?? 4,
  COPY_DST: globalThis.GPUBufferUsage?.COPY_DST ?? 8,
  UNIFORM: globalThis.GPUBufferUsage?.UNIFORM ?? 64,
  STORAGE: globalThis.GPUBufferUsage?.STORAGE ?? 128,
  INDIRECT: globalThis.GPUBufferUsage?.INDIRECT ?? 256
};

const DEFAULT_GPU_MAP_MODE = {
  READ: globalThis.GPUMapMode?.READ ?? 1
};

const DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE = 'native-webgpu-surface-consumer';
const DEFAULT_SURFACE_DRAW_DEPTH_FORMAT = 'depth24plus';
const DEFAULT_REFRACTION_BACKFACE_DEPTH_FORMAT = 'depth32float';
const DEFAULT_READBACK_SMOKE_FORMAT = 'rgba8unorm';
const DEFAULT_OFFSCREEN_VALIDATION_SIZE_PX = 64;
const DEFAULT_OFFSCREEN_VALIDATION_MAX_ATTEMPTS = 3;
const DEFAULT_VALIDATION_MAP_TIMEOUT_MS = 1000;
const DEFAULT_NO_FULL_READBACK_MODE = 'no-full-readback';

function defaultNowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export async function runResidentWebGpuDeviceMapSmokeCheck(device, {
  source = 'cached-resident-webgpu-device',
  rendererBackend = 'three-unknown',
  sceneUserData = null,
  gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE,
  gpuMapMode = DEFAULT_GPU_MAP_MODE,
  nowMsFn = defaultNowMs
} = {}) {
  const startedAtMs = nowMsFn();
  const statusBase = {
    schema: 'peercompute.ulg.sph-resident-webgpu-device-map-smoke.v0',
    source,
    startedAtMs,
    rendererBackend,
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
  let record = {
    ...statusBase,
    status: 'pending',
    reason: 'resident WebGPU device MAP_READ smoke validation is pending',
    updatedAtMs: startedAtMs
  };
  if (sceneUserData) sceneUserData.sphResidentWebGpuDeviceMapSmoke = record;
  let readback = null;
  try {
    readback = device.createBuffer({
      label: 'ulg-sph-resident-webgpu-device-map-smoke-readback',
      size: 4,
      usage: gpuBufferUsage.MAP_READ | gpuBufferUsage.COPY_DST
    });
    const expected = 0x12345678;
    device.queue.writeBuffer(readback, 0, new Uint32Array([expected]));
    await readback.mapAsync(gpuMapMode.READ);
    const sample = new Uint32Array(readback.getMappedRange(), 0, 1)[0];
    readback.unmap();
    readback.destroy?.();
    record = {
      ...statusBase,
      status: sample === expected ? 'passed' : 'failed',
      reason: sample === expected
        ? 'resident WebGPU device MAP_READ smoke validation passed'
        : 'resident WebGPU device MAP_READ smoke validation returned an unexpected value',
      expected,
      sample,
      elapsedMs: Math.max(0, nowMsFn() - startedAtMs),
      updatedAtMs: nowMsFn()
    };
  } catch (error) {
    readback?.destroy?.();
    record = {
      ...statusBase,
      status: 'error',
      reason: error instanceof Error ? error.message : String(error),
      elapsedMs: Math.max(0, nowMsFn() - startedAtMs),
      updatedAtMs: nowMsFn()
    };
  }
  if (sceneUserData) sceneUserData.sphResidentWebGpuDeviceMapSmoke = record;
  return record;
}

export async function runResidentWebGpuDeviceTextureReadbackSmokeCheck(device, {
  source = 'cached-resident-webgpu-device',
  rendererBackend = 'three-unknown',
  publishRecordFn = (record) => record,
  isUnavailableReasonFn = (reason) => /texture readback unavailable|mapAsync|external Instance reference/i.test(String(reason || '')),
  smokeFormat = DEFAULT_READBACK_SMOKE_FORMAT,
  timeoutMs = DEFAULT_VALIDATION_MAP_TIMEOUT_MS,
  gpuTextureUsage = DEFAULT_GPU_TEXTURE_USAGE,
  gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE,
  gpuMapMode = DEFAULT_GPU_MAP_MODE,
  nowMsFn = defaultNowMs
} = {}) {
  const startedAtMs = nowMsFn();
  const statusBase = {
    schema: 'peercompute.ulg.sph-resident-webgpu-device-texture-readback-smoke.v0',
    source,
    format: smokeFormat,
    startedAtMs,
    rendererBackend,
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
  publishRecordFn({
    ...statusBase,
    status: 'pending',
    reason: 'resident WebGPU device texture readback smoke validation is pending',
    updatedAtMs: startedAtMs
  });
  let validationTexture = null;
  let readback = null;
  let mapped = false;
  let timeoutHandle = null;
  const readbackBytesPerRow = 256;
  try {
    if (
      !device?.createTexture
      || !device?.createBuffer
      || !device?.createCommandEncoder
      || !device?.queue?.submit
    ) {
      throw new Error('texture readback unavailable: resident WebGPU device lacks texture, encoder, queue, or MAP_READ support');
    }
    validationTexture = device.createTexture({
      label: 'ulg-sph-resident-webgpu-device-texture-readback-smoke-target',
      size: [1, 1],
      format: smokeFormat,
      usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.COPY_SRC
    });
    readback = device.createBuffer({
      label: 'ulg-sph-resident-webgpu-device-texture-readback-smoke-readback',
      size: readbackBytesPerRow,
      usage: gpuBufferUsage.MAP_READ | gpuBufferUsage.COPY_DST
    });
    const encoder = device.createCommandEncoder({
      label: 'ulg-sph-resident-webgpu-device-texture-readback-smoke'
    });
    const pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: validationTexture.createView(),
        clearValue: { r: 1, g: 0, b: 0, a: 1 },
        loadOp: 'clear',
        storeOp: 'store'
      }]
    });
    pass.end();
    encoder.copyTextureToBuffer(
      { texture: validationTexture },
      {
        buffer: readback,
        bytesPerRow: readbackBytesPerRow,
        rowsPerImage: 1
      },
      {
        width: 1,
        height: 1,
        depthOrArrayLayers: 1
      }
    );
    device.queue.submit([encoder.finish()]);
    const mapPromise = Promise.resolve(device.queue?.onSubmittedWorkDone?.() ?? undefined)
      .then(() => readback.mapAsync(gpuMapMode.READ));
    mapPromise.catch(() => {});
    await Promise.race([
      mapPromise,
      new Promise((_, reject) => {
        timeoutHandle = setTimeout(() => {
          reject(new Error('texture readback unavailable: resident WebGPU device texture readback smoke timed out'));
        }, timeoutMs);
      })
    ]);
    if (timeoutHandle) clearTimeout(timeoutHandle);
    mapped = true;
    const sample = Array.from(new Uint8Array(readback.getMappedRange(), 0, 4));
    const passed = sample[0] >= 200 && sample[1] <= 32 && sample[2] <= 32 && sample[3] >= 200;
    readback.unmap();
    mapped = false;
    readback.destroy?.();
    validationTexture.destroy?.();
    return publishRecordFn({
      ...statusBase,
      status: passed ? 'passed' : 'failed',
      reason: passed
        ? 'resident WebGPU device texture render/copy/MAP_READ smoke validation passed'
        : 'resident WebGPU device texture render/copy/MAP_READ smoke validation returned an unexpected pixel',
      sample,
      elapsedMs: Math.max(0, nowMsFn() - startedAtMs),
      updatedAtMs: nowMsFn()
    });
  } catch (error) {
    if (timeoutHandle) clearTimeout(timeoutHandle);
    if (mapped) {
      try {
        readback?.unmap?.();
      } catch (_) {}
    }
    readback?.destroy?.();
    validationTexture?.destroy?.();
    const reason = error instanceof Error ? error.message : String(error);
    return publishRecordFn({
      ...statusBase,
      status: isUnavailableReasonFn(reason) ? 'not-run' : 'error',
      reason,
      elapsedMs: Math.max(0, nowMsFn() - startedAtMs),
      updatedAtMs: nowMsFn()
    });
  }
}

export function clearSphResidentSurfaceRefractionTargetBindings(bridge) {
  if (!bridge) return;
  bridge.refractionTargetSet = null;
  bridge.refractionCopyTexture = null;
  bridge.refractionCopyView = null;
  bridge.refractionCopyWidth = 0;
  bridge.refractionCopyHeight = 0;
  bridge.refractionCopyFormat = null;
  bridge.refractionCopyByteLength = 0;
  bridge.refractionBackfaceTexture = null;
  bridge.refractionBackfaceView = null;
  bridge.refractionBackfaceWidth = 0;
  bridge.refractionBackfaceHeight = 0;
  bridge.refractionBackfaceByteLength = 0;
  bridge.refractionBackfaceCacheValid = false;
  bridge.refractionOpaqueDepthTexture = null;
  bridge.refractionOpaqueDepthView = null;
  bridge.refractionBindGroup = null;
  bridge.refractionBindGroupSceneColorView = null;
  bridge.refractionBindGroupEnvironmentView = null;
  bridge.refractionBindGroupBackDepthView = null;
  bridge.refractionBindGroupOpaqueDepthView = null;
}

export function destroySphResidentSurfaceRefractionTargetSet(targetSet) {
  if (!targetSet || targetSet.destroyed) return false;
  targetSet.destroyed = true;
  try { targetSet.copyTexture?.destroy?.(); } catch { /* device teardown */ }
  try { targetSet.backfaceTexture?.destroy?.(); } catch { /* device teardown */ }
  try { targetSet.opaqueDepthTexture?.destroy?.(); } catch { /* device teardown */ }
  targetSet.copyTexture = null;
  targetSet.copyView = null;
  targetSet.backfaceTexture = null;
  targetSet.backfaceView = null;
  targetSet.opaqueDepthTexture = null;
  targetSet.opaqueDepthView = null;
  return true;
}

export function retireSphResidentSurfaceRefractionTargetSet(bridge, targetSet, reason, {
  deferReleaseFn = () => false
} = {}) {
  if (!bridge || !targetSet) return false;
  targetSet.retirementStatus = 'retirement-requested';
  targetSet.retirementReason = reason;
  const retirement = retireNativeRefractionTargetSet({
    targetSet,
    status: reason,
    deferRelease: (request) => deferReleaseFn(bridge, request),
    destroyTargetSet: destroySphResidentSurfaceRefractionTargetSet,
    onRelease: ({ released: destroyed }) => {
      targetSet.retirementStatus = destroyed ? 'retired-after-liveness-boundary' : 'already-retired';
      bridge.refractionTargetRetirementPendingCount = Math.max(
        0,
        Math.round(Number(bridge.refractionTargetRetirementPendingCount) || 0) - 1
      );
      if (destroyed) {
        bridge.refractionTargetRetirementCount = Math.max(
          0,
          Math.round(Number(bridge.refractionTargetRetirementCount) || 0)
        ) + 1;
      }
    }
  });
  if (retirement.deferred) {
    targetSet.retirementStatus = 'retirement-liveness-pending';
    bridge.refractionTargetRetirementPendingCount = Math.max(
      0,
      Math.round(Number(bridge.refractionTargetRetirementPendingCount) || 0)
    ) + 1;
    return true;
  }
  return false;
}

export function detachSphResidentSurfaceRefractionTargetSet(bridge, reason, {
  deferReleaseFn = () => false
} = {}) {
  const targetSet = bridge?.refractionTargetSet || null;
  if (!targetSet) {
    clearSphResidentSurfaceRefractionTargetBindings(bridge);
    return null;
  }
  clearSphResidentSurfaceRefractionTargetBindings(bridge);
  retireSphResidentSurfaceRefractionTargetSet(bridge, targetSet, reason, {
    deferReleaseFn
  });
  return targetSet;
}

export function ensureSphResidentSurfaceRefractionTargetSet(bridge, width, height, {
  resourceReleaseBlocked = false,
  provisionalReceipt = null,
  deferReleaseFn = () => false,
  refractionBackfaceDepthFormat = DEFAULT_REFRACTION_BACKFACE_DEPTH_FORMAT,
  depthFormat = DEFAULT_SURFACE_DRAW_DEPTH_FORMAT,
  gpuTextureUsage = DEFAULT_GPU_TEXTURE_USAGE
} = {}) {
  const action = resolveNativeRefractionTargetSetAction({
    required: true,
    activeTargetSet: bridge?.refractionTargetSet ?? null,
    device: bridge?.device ?? null,
    width,
    height,
    colorFormat: bridge?.format ?? null,
    depthFormat: refractionBackfaceDepthFormat,
    resourceReleaseBlocked
  });
  bridge.refractionTargetLifecycleStatus = action.status;
  if (action.reuse) {
    bridge.refractionTargetLifecycleReason = null;
    return bridge.refractionTargetSet;
  }
  const previousTargetSet = bridge?.refractionTargetSet ?? null;
  if (!action.create || !bridge?.refractiveBackfacePipeline) {
    if (action.retireActive) {
      if (provisionalReceipt && previousTargetSet) {
        clearSphResidentSurfaceRefractionTargetBindings(bridge);
        provisionalReceipt.deferredRefractionTargetSets.add(previousTargetSet);
      } else {
        detachSphResidentSurfaceRefractionTargetSet(
          bridge,
          'native-refraction-target-set-replaced',
          { deferReleaseFn }
        );
      }
    }
    return null;
  }
  let copyTexture = null;
  let backfaceTexture = null;
  let opaqueDepthTexture = null;
  try {
    copyTexture = bridge.device.createTexture({
      label: 'ulg-sph-resident-surface-draw-refraction-copy',
      size: [action.width, action.height, 1],
      format: action.colorFormat,
      usage: gpuTextureUsage.TEXTURE_BINDING | gpuTextureUsage.COPY_DST
    });
    backfaceTexture = bridge.device.createTexture({
      label: 'ulg-sph-resident-surface-draw-refraction-backface-depth',
      size: [action.width, action.height, 1],
      format: action.depthFormat,
      usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.TEXTURE_BINDING
    });
    opaqueDepthTexture = bridge.device.createTexture({
      label: 'ulg-sph-resident-surface-draw-refraction-opaque-depth',
      size: [action.width, action.height, 1],
      format: depthFormat,
      usage: gpuTextureUsage.TEXTURE_BINDING | gpuTextureUsage.COPY_DST
    });
    const copyView = copyTexture.createView();
    const backfaceView = backfaceTexture.createView();
    const opaqueDepthView = opaqueDepthTexture.createView();
    const targetSet = {
      schema: 'peercompute.ulg.native-refraction-target-set.v0',
      generation: Math.max(
        0,
        Math.round(Number(bridge.refractionTargetGeneration) || 0)
      ) + 1,
      device: bridge.device,
      width: action.width,
      height: action.height,
      colorFormat: action.colorFormat,
      depthFormat: action.depthFormat,
      copyTexture,
      copyView,
      backfaceTexture,
      backfaceView,
      opaqueDepthTexture,
      opaqueDepthView,
      destroyed: false,
      retirementStatus: 'active'
    };
    if (action.retireActive && previousTargetSet) {
      if (provisionalReceipt) {
        clearSphResidentSurfaceRefractionTargetBindings(bridge);
        provisionalReceipt.deferredRefractionTargetSets.add(previousTargetSet);
      } else {
        detachSphResidentSurfaceRefractionTargetSet(
          bridge,
          'native-refraction-target-set-replaced',
          { deferReleaseFn }
        );
      }
    }
    provisionalReceipt?.newRefractionTargetSets.add(targetSet);
    bridge.refractionTargetGeneration = targetSet.generation;
    bridge.refractionTargetSet = targetSet;
    bridge.refractionCopyTexture = targetSet.copyTexture;
    bridge.refractionCopyView = targetSet.copyView;
    bridge.refractionCopyWidth = targetSet.width;
    bridge.refractionCopyHeight = targetSet.height;
    bridge.refractionCopyFormat = targetSet.colorFormat;
    bridge.refractionCopyByteLength = targetSet.width * targetSet.height * 4;
    bridge.refractionBackfaceTexture = targetSet.backfaceTexture;
    bridge.refractionBackfaceView = targetSet.backfaceView;
    bridge.refractionOpaqueDepthTexture = targetSet.opaqueDepthTexture;
    bridge.refractionOpaqueDepthView = targetSet.opaqueDepthView;
    bridge.refractionBackfaceWidth = targetSet.width;
    bridge.refractionBackfaceHeight = targetSet.height;
    bridge.refractionBackfaceByteLength =
      targetSet.width * targetSet.height * Float32Array.BYTES_PER_ELEMENT;
    bridge.refractionBackfaceCacheValid = false;
    bridge.refractionBindGroup = null;
    bridge.refractionTargetLifecycleStatus = 'target-set-created';
    bridge.refractionTargetLifecycleReason = null;
    return targetSet;
  } catch (error) {
    try { copyTexture?.destroy?.(); } catch { /* device teardown */ }
    try { backfaceTexture?.destroy?.(); } catch { /* device teardown */ }
    try { opaqueDepthTexture?.destroy?.(); } catch { /* device teardown */ }
    bridge.refractionTargetLifecycleStatus = 'target-set-create-error';
    bridge.refractionTargetLifecycleReason = error instanceof Error
      ? error.message
      : String(error);
    return null;
  }
}

export function releaseSphResidentSurfaceRefractionTargetsWhenOpaque(bridge, width, height, {
  resourceReleaseBlocked = false,
  provisionalReceipt = null,
  deferReleaseFn = () => false,
  refractionBackfaceDepthFormat = DEFAULT_REFRACTION_BACKFACE_DEPTH_FORMAT
} = {}) {
  const action = resolveNativeRefractionTargetSetAction({
    required: false,
    activeTargetSet: bridge?.refractionTargetSet ?? null,
    device: bridge?.device ?? null,
    width,
    height,
    colorFormat: bridge?.format ?? null,
    depthFormat: refractionBackfaceDepthFormat,
    resourceReleaseBlocked
  });
  bridge.refractionTargetLifecycleStatus = action.status;
  bridge.refractionTargetLifecycleReason = null;
  if (action.retireActive) {
    const targetSet = bridge?.refractionTargetSet ?? null;
    if (provisionalReceipt && targetSet) {
      clearSphResidentSurfaceRefractionTargetBindings(bridge);
      provisionalReceipt.deferredRefractionTargetSets.add(targetSet);
    } else {
      detachSphResidentSurfaceRefractionTargetSet(
        bridge,
        'native-refraction-target-set-released-opaque-only',
        { deferReleaseFn }
      );
    }
  } else if (!bridge?.refractionTargetSet) {
    clearSphResidentSurfaceRefractionTargetBindings(bridge);
  }
  return action;
}

export function commitSphResidentSurfaceRefractionBackfaceCache(bridge, {
  drawState,
  additionalSurfaceDraws,
  refractiveDraws,
  additionalRefractiveDraws,
  viewProjection
} = {}) {
  void additionalSurfaceDraws;
  bridge.refractionBackfaceCacheValid = true;
  bridge.refractionBackfaceCacheSurfaceInputBuffer = drawState?.surfaceInputBuffer || null;
  bridge.refractionBackfaceCacheDrawIndirectRowsBuffer = drawState?.drawIndirectRowsBuffer || null;
  bridge.refractionBackfaceCacheSurfaceGenerationId =
    drawState?.surfaceDrawExecution?.compactPositionRowsSurfaceGenerationId ?? null;
  bridge.refractionBackfaceCachePrimaryIndirectOffsets = refractiveDraws.map(
    (draw) => draw.indirectOffsetBytes
  );
  bridge.refractionBackfaceCacheAdditionalDraws = additionalRefractiveDraws.map((draw) => ({
    surfaceKey: draw.surfaceKey,
    surfaceInputBuffer: draw.surfaceInputBuffer,
    surfaceGenerationId: draw.surfaceGenerationId,
    drawIndirectRowsBuffer: draw.drawIndirectRowsBuffer
  }));
  bridge.refractionBackfaceCacheViewProjection = bridge.refractionBackfaceCacheViewProjection
    instanceof Float32Array
    ? bridge.refractionBackfaceCacheViewProjection
    : new Float32Array(16);
  bridge.refractionBackfaceCacheViewProjection.set(viewProjection?.elements || []);
}

export function syncVisibleGpuConsumerDiagnosticsToRenderState(renderState, surfaceDraw) {
  if (!renderState || !surfaceDraw) return;
  renderState.surfaceDrawVisibleGpuConsumerReady =
    Boolean(surfaceDraw.surfaceDrawVisibleGpuConsumerReady);
  renderState.surfaceDrawVisibleGpuConsumerStatus =
    surfaceDraw.surfaceDrawVisibleGpuConsumerStatus ?? null;
  renderState.surfaceDrawVisibleGpuConsumerReason =
    surfaceDraw.surfaceDrawVisibleGpuConsumerReason ?? null;
  renderState.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportSelected =
    Boolean(surfaceDraw.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportSelected);
  renderState.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportRoute =
    surfaceDraw.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportRoute ?? null;
  renderState.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportThread =
    surfaceDraw.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportThread ?? null;
  renderState.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportDeviceScope =
    surfaceDraw.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportDeviceScope ?? null;
  renderState.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportStatus =
    surfaceDraw.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportStatus ?? null;
  renderState.surfaceDrawVisibleGpuConsumerPixelValidationStatus =
    surfaceDraw.surfaceDrawVisibleGpuConsumerPixelValidationStatus ?? null;
  renderState.surfaceDrawVisibleGpuConsumerValidated =
    surfaceDraw.surfaceDrawVisibleGpuConsumerValidated ?? null;
  renderState.surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted =
    surfaceDraw.surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted ?? null;
  renderState.surfaceDrawVisibleGpuConsumerForegroundProofValidated =
    surfaceDraw.surfaceDrawVisibleGpuConsumerForegroundProofValidated ?? null;
  renderState.surfaceDrawVisibleGpuConsumerSameQueueStructuralSubmissionAdmitted =
    surfaceDraw.surfaceDrawVisibleGpuConsumerSameQueueStructuralSubmissionAdmitted ?? null;
  renderState.surfaceDrawVisibleGpuConsumerSameQueueForegroundSubmissionValidated =
    surfaceDraw.surfaceDrawVisibleGpuConsumerSameQueueForegroundSubmissionValidated ?? null;
  renderState.surfaceDrawVisibleGpuConsumerOffscreenForegroundValidated =
    surfaceDraw.surfaceDrawVisibleGpuConsumerOffscreenForegroundValidated ?? null;
  renderState.surfaceDrawVisibleGpuConsumerBrowserFrameForegroundValidated =
    surfaceDraw.surfaceDrawVisibleGpuConsumerBrowserFrameForegroundValidated ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeReadbackFallbackValidated =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeReadbackFallbackValidated ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeReadbackSmokeValidationStatus =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeReadbackSmokeValidationStatus ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationStatus =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationStatus ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationNonzeroPixelCount =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationNonzeroPixelCount ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundProofKind =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundProofKind ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundValidationStatus =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundValidationStatus ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundGpuFenceSatisfied =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundGpuFenceSatisfied ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSameQueueSubmissionBoundary =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSameQueueSubmissionBoundary ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSubmittedDrawCount =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSubmittedDrawCount ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundResourceGeneration =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundResourceGeneration ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeActiveResourceGeneration =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeActiveResourceGeneration ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationResourceGeneration =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationResourceGeneration ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativePixelValidationSource =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativePixelValidationSource ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativePixelValidationNonzeroPixelCount =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativePixelValidationNonzeroPixelCount ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativePixelValidationResourceGeneration =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativePixelValidationResourceGeneration ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeDeviceMapSmokeStatus =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeDeviceMapSmokeStatus ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeStatus =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeStatus ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeReason =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeReason ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeValidationBlockerFamily =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeValidationBlockerFamily ?? null;
  renderState.surfaceDrawVisibleGpuConsumerNativeTextureReadbackUnavailable =
    surfaceDraw.surfaceDrawVisibleGpuConsumerNativeTextureReadbackUnavailable ?? null;
}

export function publishSphNativeWebGpuSurfaceConsumerPixelValidationRecord(bridge, {
  status = 'not-run',
  reason = null,
  sample = null,
  source = null,
  width = null,
  height = null,
  nonzeroPixelCount = null,
  pixelCount = null,
  resourceGeneration = null,
  nativeConsumer = null,
  sceneUserData = null,
  surfaceDraw = null,
  renderState = null,
  resolveHandoffFn = null,
  resolveVisibleConsumerFn = null,
  resolveCapabilityFn = null,
  assignVisibleConsumerFn = null,
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
  noFullReadbackMode = DEFAULT_NO_FULL_READBACK_MODE,
  nowMsFn = defaultNowMs
} = {}) {
  if (!bridge || bridge.rendererBridge !== nativeConsumerBridgeMode) return;
  const normalizedStatus = String(status || 'not-run');
  const normalizedSource = source == null ? null : String(source);
  bridge.pixelValidationStatus = normalizedStatus;
  bridge.nativeWebGpuSurfaceConsumerPixelValidationStatus = normalizedStatus;
  bridge.pixelValidationReason = reason;
  bridge.nativeWebGpuSurfaceConsumerPixelValidationReason = reason;
  bridge.pixelValidationSource = normalizedSource;
  bridge.nativeWebGpuSurfaceConsumerPixelValidationSource = normalizedSource;
  bridge.pixelValidationWidth = width ?? bridge.pixelValidationWidth ?? null;
  bridge.pixelValidationHeight = height ?? bridge.pixelValidationHeight ?? null;
  bridge.pixelValidationNonzeroPixelCount = nonzeroPixelCount;
  bridge.pixelValidationPixelCount = pixelCount;
  bridge.pixelValidationResourceGeneration = Number.isFinite(Number(resourceGeneration))
    ? Math.max(0, Math.round(Number(resourceGeneration)))
    : null;
  if (sample) bridge.pixelValidationSample = sample;

  if (nativeConsumer) {
    nativeConsumer.pixelValidationStatus = normalizedStatus;
    nativeConsumer.pixelValidationReason = reason;
    nativeConsumer.pixelValidationSample = sample;
    nativeConsumer.pixelValidationSource = normalizedSource;
    nativeConsumer.pixelValidationWidth = bridge.pixelValidationWidth ?? null;
    nativeConsumer.pixelValidationHeight = bridge.pixelValidationHeight ?? null;
    nativeConsumer.pixelValidationNonzeroPixelCount = nonzeroPixelCount;
    nativeConsumer.pixelValidationPixelCount = pixelCount;
    nativeConsumer.pixelValidationResourceGeneration =
      bridge.pixelValidationResourceGeneration;
    nativeConsumer.updatedAtMs = nowMsFn();
    if (sceneUserData) sceneUserData.sphNativeWebGpuSurfaceConsumer = nativeConsumer;
  }

  if (surfaceDraw) {
    surfaceDraw.renderBridgePixelValidationStatus = normalizedStatus;
    surfaceDraw.renderBridgeNativeWebGpuSurfaceConsumerPixelValidationStatus = normalizedStatus;
    surfaceDraw.renderBridgePixelValidationReason = reason;
    surfaceDraw.renderBridgePixelValidationSource = normalizedSource;
    surfaceDraw.renderBridgePixelValidationWidth = bridge.pixelValidationWidth ?? null;
    surfaceDraw.renderBridgePixelValidationHeight = bridge.pixelValidationHeight ?? null;
    surfaceDraw.renderBridgePixelValidationNonzeroPixelCount = nonzeroPixelCount;
    surfaceDraw.renderBridgePixelValidationPixelCount = pixelCount;
    surfaceDraw.renderBridgePixelValidationResourceGeneration =
      bridge.pixelValidationResourceGeneration;
    if (sample) surfaceDraw.renderBridgePixelValidationSample = sample;
    if (resolveHandoffFn && resolveVisibleConsumerFn && resolveCapabilityFn && assignVisibleConsumerFn) {
      const gpuBufferHandoff = resolveHandoffFn({
        surfaceDraw,
        readbackMode: noFullReadbackMode
      });
      const visibleGpuConsumer = resolveVisibleConsumerFn({
        handoff: gpuBufferHandoff,
        rendererCapability: resolveCapabilityFn({
          bridge,
          surfaceDraw,
          pixelValidationStatus: normalizedStatus,
          pixelValidationReason: reason
        }),
        renderBridgeMode: bridge.rendererBridge,
        renderBridgeStatus: bridge.status,
        pixelValidationStatus: normalizedStatus
      });
      assignVisibleConsumerFn(surfaceDraw, visibleGpuConsumer);
    }
  }

  if (renderState) {
    renderState.surfaceDrawRenderBridgePixelValidationStatus = normalizedStatus;
    renderState.surfaceDrawRenderBridgeNativeWebGpuSurfaceConsumerPixelValidationStatus =
      normalizedStatus;
    renderState.surfaceDrawRenderBridgePixelValidationReason = reason;
    renderState.surfaceDrawRenderBridgePixelValidationSource = normalizedSource;
    renderState.surfaceDrawRenderBridgePixelValidationWidth = bridge.pixelValidationWidth ?? null;
    renderState.surfaceDrawRenderBridgePixelValidationHeight = bridge.pixelValidationHeight ?? null;
    renderState.surfaceDrawRenderBridgePixelValidationNonzeroPixelCount = nonzeroPixelCount;
    renderState.surfaceDrawRenderBridgePixelValidationPixelCount = pixelCount;
    renderState.surfaceDrawRenderBridgePixelValidationResourceGeneration =
      bridge.pixelValidationResourceGeneration;
    if (sample) renderState.surfaceDrawRenderBridgePixelValidationSample = sample;
    syncVisibleGpuConsumerDiagnosticsToRenderState(renderState, surfaceDraw);
  }
}

export function publishSphNativeWebGpuSurfaceConsumerBrowserFrameValidationRecord({
  bridge = null,
  surfaceDraw = null,
  sceneUserData = null,
  status = 'not-run',
  reason = null,
  source = 'browser-frame',
  width = null,
  height = null,
  nonzeroPixelCount = null,
  pixelCount = null,
  sample = null,
  publishPixelValidationFn = () => {},
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
  nowMsFn = defaultNowMs
} = {}) {
  const schema = 'peercompute.ulg.sph-native-webgpu-browser-frame-validation.v0';
  if (!bridge || bridge.rendererBridge !== nativeConsumerBridgeMode) {
    return {
      schema,
      status: 'browser-frame-validation-blocked-native-bridge-not-ready',
      reason: 'browser-frame validation requires the engine-owned native WebGPU surface consumer bridge'
    };
  }
  const normalizedStatus = status === 'passed'
    ? 'passed'
    : (status === 'failed'
      ? 'failed'
      : (
        status === 'unsupported' || status === 'capture-unsupported'
          ? 'unsupported'
          : 'not-run'
      ));
  const normalizedReason = reason || (
    normalizedStatus === 'passed'
      ? 'browser-frame validation observed nonzero pixels inside the native WebGPU canvas region'
      : (normalizedStatus === 'failed'
        ? 'browser-frame validation did not observe visible pixels inside the native WebGPU canvas region'
        : (normalizedStatus === 'unsupported'
          ? 'browser-frame validation capture is unsupported for this native WebGPU canvas path'
          : 'browser-frame validation did not run'))
  );
  const activeResourceGeneration = bridge.activeSurfaceResourceOwner?.generation
    ?? bridge.nativeSurfaceResourceGeneration
    ?? surfaceDraw?.renderBridgeNativeSurfaceResourceGeneration
    ?? surfaceDraw?.nativeSurfaceResourceGeneration
    ?? null;
  publishPixelValidationFn(bridge, {
    status: normalizedStatus,
    reason: normalizedReason,
    sample,
    source,
    width,
    height,
    nonzeroPixelCount,
    pixelCount,
    resourceGeneration: activeResourceGeneration
  });
  const result = {
    schema,
    status: normalizedStatus === 'passed'
      ? 'browser-frame-validation-passed'
      : (normalizedStatus === 'failed'
        ? 'browser-frame-validation-failed'
        : (normalizedStatus === 'unsupported'
          ? 'browser-frame-validation-capture-unsupported'
          : 'browser-frame-validation-not-run')),
    reason: normalizedReason,
    source,
    width: width ?? null,
    height: height ?? null,
    nonzeroPixelCount: nonzeroPixelCount ?? null,
    pixelCount: pixelCount ?? null,
    resourceGeneration: activeResourceGeneration,
    visibleGpuConsumerReady: Boolean(surfaceDraw?.surfaceDrawVisibleGpuConsumerReady),
    visibleGpuConsumerStatus: surfaceDraw?.surfaceDrawVisibleGpuConsumerStatus ?? null,
    visibleGpuConsumerReason: surfaceDraw?.surfaceDrawVisibleGpuConsumerReason ?? null,
    updatedAtMs: nowMsFn()
  };
  if (sceneUserData) sceneUserData.sphNativeWebGpuBrowserFrameValidation = result;
  return result;
}

export function beginSphNativeWebGpuSurfaceConsumerPixelValidationPass(
  bridge,
  encoder,
  {
    drawCount = 0,
    sourceTexture = null,
    sourceOrigin = null,
    provisionalReceipt = null,
    ensurePixelValidationTextureFn = () => null,
    publishPixelValidationFn = () => {},
    flushDeferredReleasesFn = () => {},
    nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
    gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE,
    gpuMapMode = DEFAULT_GPU_MAP_MODE
  } = {}
) {
  if (bridge?.rendererBridge !== nativeConsumerBridgeMode) return null;
  if (!(drawCount > 0)) {
    publishPixelValidationFn(bridge, {
      status: 'failed',
      reason: 'native WebGPU surface consumer submitted no drawable surface draws'
    });
    return null;
  }
  if (bridge.enableRuntimePixelReadback !== true) {
    publishPixelValidationFn(bridge, {
      status: 'not-run',
      reason: 'native WebGPU runtime pixel readback is disabled; browser harness composited-frame analysis owns visible-output validation'
    });
    return null;
  }
  if (bridge.pixelValidationPending) return null;
  if (
    bridge.pixelValidationStatus === 'passed'
    && bridge.pixelValidationFormat === bridge.format
  ) {
    return null;
  }
  const validationTexture = sourceTexture ? null : ensurePixelValidationTextureFn(bridge);
  const copyTexture = sourceTexture || validationTexture;
  if (!bridge.device?.createBuffer || !encoder?.copyTextureToBuffer || !copyTexture) {
    publishPixelValidationFn(bridge, {
      status: 'error',
      reason: 'native WebGPU surface consumer pixel validation lacks canvas or offscreen texture-copy support'
    });
    return null;
  }

  const readbackBytesPerRow = 256;
  const readbackSizeBytes = readbackBytesPerRow;
  const origin = sourceOrigin || (
    sourceTexture
      ? {
          x: Math.max(0, Math.floor(((bridge.canvas?.width || 1) - 1) / 2)),
          y: Math.max(0, Math.floor(((bridge.canvas?.height || 1) - 1) / 2)),
          z: 0
        }
      : { x: 0, y: 0, z: 0 }
  );
  try {
    if (!bridge.pixelValidationReadbackBuffer) {
      bridge.pixelValidationReadbackBuffer = bridge.device.createBuffer({
        label: 'ulg-sph-native-webgpu-surface-consumer-pixel-readback',
        size: readbackSizeBytes,
        usage: gpuBufferUsage.MAP_READ | gpuBufferUsage.COPY_DST
      });
      provisionalReceipt?.newDestroyableResources.set(
        bridge.pixelValidationReadbackBuffer,
        { kind: 'candidate-pixel-validation-readback-buffer' }
      );
    }
    const serial = (bridge.pixelValidationSerial || 0) + 1;
    bridge.pixelValidationSerial = serial;
    bridge.pixelValidationPending = true;
    bridge.pixelValidationWidth = 1;
    bridge.pixelValidationHeight = 1;
    bridge.pixelValidationFormat = bridge.format;
    if (provisionalReceipt) {
      bridge.pixelValidationStatus = 'pending';
      bridge.nativeWebGpuSurfaceConsumerPixelValidationStatus = 'pending';
      bridge.pixelValidationReason =
        'native WebGPU surface consumer pixel validation readback is pending';
      bridge.nativeWebGpuSurfaceConsumerPixelValidationReason =
        bridge.pixelValidationReason;
    } else {
      publishPixelValidationFn(bridge, {
        status: 'pending',
        reason: 'native WebGPU surface consumer pixel validation readback is pending'
      });
    }
    if (!sourceTexture) {
      const validationPass = encoder.beginRenderPass({
        colorAttachments: [{
          view: validationTexture.createView(),
          clearValue: bridge.backgroundClearValue || { r: 0.094, g: 0.133, b: 0.169, a: 1 },
          loadOp: 'clear',
          storeOp: 'store'
        }]
      });
      validationPass.end();
    }
    encoder.copyTextureToBuffer(
      {
        texture: copyTexture,
        origin
      },
      {
        buffer: bridge.pixelValidationReadbackBuffer,
        bytesPerRow: readbackBytesPerRow,
        rowsPerImage: 1
      },
      {
        width: 1,
        height: 1,
        depthOrArrayLayers: 1
      }
    );
    return () => {
      const readbackBuffer = bridge.pixelValidationReadbackBuffer;
      const validationTextureForReadback = validationTexture;
      Promise.resolve(bridge.device?.queue?.onSubmittedWorkDone?.() ?? undefined)
        .then(() => readbackBuffer.mapAsync(gpuMapMode.READ))
        .then(() => {
          if (bridge.pixelValidationSerial !== serial || bridge.pixelValidationAbandoned) {
            readbackBuffer.unmap();
            if (bridge.pixelValidationAbandoned) {
              bridge.pixelValidationPending = false;
              readbackBuffer.destroy?.();
              validationTextureForReadback?.destroy?.();
            }
            return;
          }
          const mappedRange = readbackBuffer.getMappedRange();
          const sample = Array.from(new Uint8Array(mappedRange, 0, 4));
          readbackBuffer.unmap();
          bridge.pixelValidationPending = false;
          const nonzero = sample.some((channel) => channel > 0);
          const source = sourceTexture
            ? 'native canvas current texture'
            : 'offscreen validation texture';
          publishPixelValidationFn(bridge, {
            status: nonzero ? 'passed' : 'failed',
            reason: nonzero
              ? `same-device ${source} readback observed nonzero pixels after surface draw submission`
              : `same-device ${source} readback returned transparent black after surface draw submission`,
            sample
          });
          flushDeferredReleasesFn(bridge, {
            reason: 'native-webgpu-surface-pixel-validation-settled'
          });
        })
        .catch((error) => {
          if (bridge.pixelValidationSerial !== serial) return;
          bridge.pixelValidationPending = false;
          if (bridge.pixelValidationAbandoned) {
            readbackBuffer?.destroy?.();
            validationTextureForReadback?.destroy?.();
            flushDeferredReleasesFn(bridge, {
              reason: 'native-webgpu-surface-pixel-validation-abandoned'
            });
            return;
          }
          const message = error instanceof Error ? error.message : String(error);
          if (/external Instance reference no longer exists|mapAsync/i.test(message)) {
            publishPixelValidationFn(bridge, {
              status: 'not-run',
              reason: `native WebGPU surface consumer pixel validation readback unavailable in this browser: ${message}`
            });
            flushDeferredReleasesFn(bridge, {
              reason: 'native-webgpu-surface-pixel-validation-unavailable'
            });
            return;
          }
          publishPixelValidationFn(bridge, {
            status: 'error',
            reason: message
          });
          flushDeferredReleasesFn(bridge, {
            reason: 'native-webgpu-surface-pixel-validation-error'
          });
        });
    };
  } catch (error) {
    bridge.pixelValidationPending = false;
    const reason = error instanceof Error ? error.message : String(error);
    if (provisionalReceipt) {
      bridge.pixelValidationStatus = 'error';
      bridge.nativeWebGpuSurfaceConsumerPixelValidationStatus = 'error';
      bridge.pixelValidationReason = reason;
      bridge.nativeWebGpuSurfaceConsumerPixelValidationReason = reason;
      provisionalReceipt.pixelValidationError = reason;
    } else {
      publishPixelValidationFn(bridge, {
        status: 'error',
        reason
      });
    }
    return null;
  }
}

export function refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridgeRecord(bridge, {
  surfaceDraw = null,
  renderState = null,
  resolveHandoffFn = null,
  resolveVisibleConsumerFn = null,
  resolveCapabilityFn = null,
  assignVisibleConsumerFn = null,
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
  noFullReadbackMode = DEFAULT_NO_FULL_READBACK_MODE
} = {}) {
  if (
    !bridge
    || bridge.rendererBridge !== nativeConsumerBridgeMode
    || !surfaceDraw
  ) {
    return null;
  }
  const gpuBufferHandoff = resolveHandoffFn({
    surfaceDraw,
    readbackMode: noFullReadbackMode
  });
  const visibleGpuConsumer = resolveVisibleConsumerFn({
    handoff: gpuBufferHandoff,
    rendererCapability: resolveCapabilityFn({
      bridge,
      surfaceDraw
    }),
    renderBridgeMode: bridge.rendererBridge,
    renderBridgeStatus: bridge.status,
    pixelValidationStatus: bridge.pixelValidationStatus ?? 'not-run'
  });
  assignVisibleConsumerFn(surfaceDraw, visibleGpuConsumer);
  syncVisibleGpuConsumerDiagnosticsToRenderState(renderState, surfaceDraw);
  return visibleGpuConsumer;
}

export function publishSphNativeWebGpuSurfaceConsumerReadbackSmokeValidationRecord(bridge, {
  status = 'not-run',
  reason = null,
  sample = null,
  nativeConsumer = null,
  sceneUserData = null,
  surfaceDraw = null,
  renderState = null,
  refreshVisibleConsumerFn = () => {},
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
  nowMsFn = defaultNowMs
} = {}) {
  if (!bridge || bridge.rendererBridge !== nativeConsumerBridgeMode) return;
  const normalizedStatus = String(status || 'not-run');
  const normalizedSample = Array.isArray(sample) ? [...sample] : null;
  bridge.readbackSmokeValidationStatus = normalizedStatus;
  bridge.nativeWebGpuSurfaceConsumerReadbackSmokeValidationStatus = normalizedStatus;
  bridge.readbackSmokeValidationReason = reason;
  bridge.nativeWebGpuSurfaceConsumerReadbackSmokeValidationReason = reason;
  bridge.readbackSmokeValidationSample = normalizedSample;

  if (nativeConsumer) {
    nativeConsumer.readbackSmokeValidationStatus = normalizedStatus;
    nativeConsumer.readbackSmokeValidationReason = reason;
    nativeConsumer.readbackSmokeValidationSample = normalizedSample;
    nativeConsumer.updatedAtMs = nowMsFn();
    if (sceneUserData) sceneUserData.sphNativeWebGpuSurfaceConsumer = nativeConsumer;
  }

  if (surfaceDraw) {
    surfaceDraw.renderBridgeReadbackSmokeValidationStatus = normalizedStatus;
    surfaceDraw.renderBridgeReadbackSmokeValidationReason = reason;
    surfaceDraw.renderBridgeReadbackSmokeValidationSample = normalizedSample;
    surfaceDraw.renderBridgeReadbackSmokeValidationAttemptCount =
      bridge.readbackSmokeValidationAttemptCount ?? null;
  }

  if (renderState) {
    renderState.surfaceDrawRenderBridgeReadbackSmokeValidationStatus = normalizedStatus;
    renderState.surfaceDrawRenderBridgeReadbackSmokeValidationReason = reason;
    renderState.surfaceDrawRenderBridgeReadbackSmokeValidationSample = normalizedSample;
    renderState.surfaceDrawRenderBridgeReadbackSmokeValidationAttemptCount =
      bridge.readbackSmokeValidationAttemptCount ?? null;
  }
  refreshVisibleConsumerFn(bridge);
}

export function beginSphNativeWebGpuSurfaceConsumerReadbackSmokeValidationPass(bridge, encoder, {
  publishReadbackSmokeFn = () => {},
  isUnavailableReasonFn = (reason) => /texture readback unavailable|mapAsync|external Instance reference/i.test(String(reason || '')),
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
  smokeFormat = DEFAULT_READBACK_SMOKE_FORMAT,
  maxAttempts = DEFAULT_OFFSCREEN_VALIDATION_MAX_ATTEMPTS,
  timeoutMs = DEFAULT_VALIDATION_MAP_TIMEOUT_MS,
  gpuTextureUsage = DEFAULT_GPU_TEXTURE_USAGE,
  gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE,
  gpuMapMode = DEFAULT_GPU_MAP_MODE
} = {}) {
  if (bridge?.rendererBridge !== nativeConsumerBridgeMode) return null;
  if (bridge.readbackSmokeValidationPending) return null;
  if (
    bridge.readbackSmokeValidationStatus === 'passed'
    && bridge.readbackSmokeValidationFormat === smokeFormat
  ) {
    return null;
  }
  const attemptCount = Math.max(0, Math.round(Number(bridge.readbackSmokeValidationAttemptCount) || 0));
  if (
    attemptCount >= maxAttempts
    && bridge.readbackSmokeValidationStatus
    && bridge.readbackSmokeValidationStatus !== 'pending'
  ) {
    return null;
  }
  if (!bridge.device?.createBuffer || !bridge.device?.createTexture || !encoder?.copyTextureToBuffer) {
    publishReadbackSmokeFn(bridge, {
      status: 'error',
      reason: 'native WebGPU readback smoke validation lacks texture-copy or MAP_READ support'
    });
    return null;
  }
  const readbackBytesPerRow = 256;
  const readbackSizeBytes = readbackBytesPerRow;
  let validationTexture = null;
  let readbackBuffer = null;
  try {
    validationTexture = bridge.device.createTexture({
      label: 'ulg-sph-native-webgpu-surface-consumer-readback-smoke-target',
      size: [1, 1],
      format: smokeFormat,
      usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.COPY_SRC
    });
    readbackBuffer = bridge.device.createBuffer({
      label: 'ulg-sph-native-webgpu-surface-consumer-readback-smoke-readback',
      size: readbackSizeBytes,
      usage: gpuBufferUsage.MAP_READ | gpuBufferUsage.COPY_DST
    });
    const serial = (bridge.readbackSmokeValidationSerial || 0) + 1;
    bridge.readbackSmokeValidationSerial = serial;
    bridge.readbackSmokeValidationPending = true;
    bridge.readbackSmokeValidationFormat = smokeFormat;
    bridge.readbackSmokeValidationAttemptCount = attemptCount + 1;
    publishReadbackSmokeFn(bridge, {
      status: 'pending',
      reason: 'native WebGPU same-device readback smoke validation is pending'
    });
    const pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: validationTexture.createView(),
        clearValue: { r: 0.25, g: 0.5, b: 0.75, a: 1 },
        loadOp: 'clear',
        storeOp: 'store'
      }]
    });
    pass.end();
    encoder.copyTextureToBuffer(
      { texture: validationTexture },
      {
        buffer: readbackBuffer,
        bytesPerRow: readbackBytesPerRow,
        rowsPerImage: 1
      },
      {
        width: 1,
        height: 1,
        depthOrArrayLayers: 1
      }
    );
    return () => {
      let settled = false;
      const timeoutHandle = setTimeout(() => {
        if (settled || bridge.readbackSmokeValidationSerial !== serial) return;
        settled = true;
        bridge.readbackSmokeValidationPending = false;
        readbackBuffer?.destroy?.();
        validationTexture?.destroy?.();
        publishReadbackSmokeFn(bridge, {
          status: 'not-run',
          reason: 'texture readback unavailable: native WebGPU same-device readback smoke validation timed out'
        });
      }, timeoutMs);
      Promise.resolve(bridge.device?.queue?.onSubmittedWorkDone?.() ?? undefined)
        .then(() => readbackBuffer.mapAsync(gpuMapMode.READ))
        .then(() => {
          if (settled) return;
          settled = true;
          clearTimeout(timeoutHandle);
          if (bridge.readbackSmokeValidationSerial !== serial) {
            readbackBuffer.unmap();
            readbackBuffer.destroy?.();
            validationTexture.destroy?.();
            return;
          }
          const mappedRange = readbackBuffer.getMappedRange();
          const sample = Array.from(new Uint8Array(mappedRange, 0, 4));
          readbackBuffer.unmap();
          readbackBuffer.destroy?.();
          validationTexture.destroy?.();
          bridge.readbackSmokeValidationPending = false;
          const nonzero = sample.some((channel) => channel > 0);
          publishReadbackSmokeFn(bridge, {
            status: nonzero ? 'passed' : 'failed',
            reason: nonzero
              ? 'same-device offscreen clear readback smoke validation observed nonzero pixels'
              : 'same-device offscreen clear readback smoke validation returned transparent black',
            sample
          });
        })
        .catch((error) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeoutHandle);
          if (bridge.readbackSmokeValidationSerial !== serial) return;
          bridge.readbackSmokeValidationPending = false;
          readbackBuffer?.destroy?.();
          validationTexture?.destroy?.();
          const message = error instanceof Error ? error.message : String(error);
          publishReadbackSmokeFn(bridge, {
            status: isUnavailableReasonFn(message) ? 'not-run' : 'error',
            reason: isUnavailableReasonFn(message)
              ? `texture readback unavailable: native WebGPU same-device readback smoke validation unavailable in this browser: ${message}`
              : message
          });
        });
    };
  } catch (error) {
    bridge.readbackSmokeValidationPending = false;
    readbackBuffer?.destroy?.();
    validationTexture?.destroy?.();
    const message = error instanceof Error ? error.message : String(error);
    publishReadbackSmokeFn(bridge, {
      status: isUnavailableReasonFn(message) ? 'not-run' : 'error',
      reason: isUnavailableReasonFn(message)
        ? `texture readback unavailable: native WebGPU same-device readback smoke validation unavailable in this browser: ${message}`
        : message
    });
    return null;
  }
}

export function ensureSphNativeWebGpuSurfaceOffscreenValidationTargetsForBridge(bridge, {
  sizePx = DEFAULT_OFFSCREEN_VALIDATION_SIZE_PX,
  depthFormat = DEFAULT_SURFACE_DRAW_DEPTH_FORMAT,
  gpuTextureUsage = DEFAULT_GPU_TEXTURE_USAGE
} = {}) {
  if (!bridge?.device || !bridge?.format) return null;
  const widthPx = sizePx;
  const heightPx = sizePx;
  if (
    bridge.offscreenValidationTexture
    && bridge.offscreenValidationDepthTexture
    && bridge.offscreenValidationTextureFormat === bridge.format
    && bridge.offscreenValidationWidth === widthPx
    && bridge.offscreenValidationHeight === heightPx
  ) {
    return {
      texture: bridge.offscreenValidationTexture,
      depthTexture: bridge.offscreenValidationDepthTexture,
      widthPx,
      heightPx
    };
  }
  bridge.offscreenValidationTexture?.destroy?.();
  bridge.offscreenValidationDepthTexture?.destroy?.();
  bridge.offscreenValidationTexture = bridge.device.createTexture({
    label: 'ulg-sph-native-webgpu-surface-consumer-offscreen-validation-target',
    size: [widthPx, heightPx],
    format: bridge.format,
    usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.COPY_SRC
  });
  bridge.offscreenValidationDepthTexture = bridge.device.createTexture({
    label: 'ulg-sph-native-webgpu-surface-consumer-offscreen-validation-depth',
    size: [widthPx, heightPx],
    format: depthFormat,
    usage: gpuTextureUsage.RENDER_ATTACHMENT
  });
  bridge.offscreenValidationTextureFormat = bridge.format;
  bridge.offscreenValidationWidth = widthPx;
  bridge.offscreenValidationHeight = heightPx;
  return {
    texture: bridge.offscreenValidationTexture,
    depthTexture: bridge.offscreenValidationDepthTexture,
    widthPx,
    heightPx
  };
}

export function prepareSphNativeWebGpuSurfaceForegroundValidationGenerationRecord(
  bridge,
  generation,
  {
    reason = 'native-surface-resource-generation-prepared',
    invalidateFrameFn = () => {},
    nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE
  } = {}
) {
  if (bridge?.rendererBridge !== nativeConsumerBridgeMode) return null;
  const normalizedGeneration = Number.isFinite(Number(generation))
    ? Math.max(0, Math.round(Number(generation)))
    : null;
  if (normalizedGeneration == null) return null;
  if (bridge.offscreenValidationTargetResourceGeneration === normalizedGeneration) {
    return normalizedGeneration;
  }
  bridge.offscreenValidationTargetResourceGeneration = normalizedGeneration;
  bridge.offscreenValidationStatus = 'not-run';
  bridge.nativeWebGpuSurfaceConsumerOffscreenValidationStatus = 'not-run';
  bridge.offscreenValidationReason = reason;
  bridge.nativeWebGpuSurfaceConsumerOffscreenValidationReason = reason;
  bridge.offscreenValidationResourceGeneration = null;
  bridge.offscreenValidationNonzeroPixelCount = null;
  bridge.offscreenValidationPixelCount = null;
  if (!bridge.offscreenValidationPending) {
    bridge.offscreenValidationAttemptCount = 0;
  }
  invalidateFrameFn(bridge, `${reason}:${normalizedGeneration}`);
  return normalizedGeneration;
}

export function beginSphNativeWebGpuSurfaceConsumerOffscreenValidationPass(
  bridge,
  encoder,
  {
    drawCount = 0,
    opaqueDraws = [],
    transparentDraws = [],
    vaporDraws = [],
    schroederProxyExecutor = null,
    ensureOffscreenTargetsFn = () => null,
    publishOffscreenValidationFn = () => {},
    flushDeferredReleasesFn = () => {},
    invalidateFrameFn = () => {},
    nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
    maxAttempts = DEFAULT_OFFSCREEN_VALIDATION_MAX_ATTEMPTS,
    timeoutMs = DEFAULT_VALIDATION_MAP_TIMEOUT_MS,
    gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE,
    gpuMapMode = DEFAULT_GPU_MAP_MODE
  } = {}
) {
  if (bridge?.rendererBridge !== nativeConsumerBridgeMode) return null;
  const validationResourceGeneration = Number.isFinite(Number(
    bridge.offscreenValidationTargetResourceGeneration
    ?? bridge.activeSurfaceResourceOwner?.generation
    ?? bridge.nativeSurfaceResourceGeneration
  ))
    ? Math.max(0, Math.round(Number(
      bridge.offscreenValidationTargetResourceGeneration
      ?? bridge.activeSurfaceResourceOwner?.generation
      ?? bridge.nativeSurfaceResourceGeneration
    )))
    : null;
  if (validationResourceGeneration == null) {
    publishOffscreenValidationFn(bridge, {
      status: 'not-run',
      reason: 'native WebGPU offscreen validation requires an exact surface resource generation'
    });
    return null;
  }
  if (!(drawCount > 0)) {
    publishOffscreenValidationFn(bridge, {
      status: 'failed',
      reason: 'native WebGPU offscreen validation submitted no drawable surface draws',
      resourceGeneration: validationResourceGeneration
    });
    return null;
  }
  if (bridge.offscreenValidationPending) return null;
  if (
    bridge.offscreenValidationStatus === 'passed'
    && bridge.offscreenValidationTextureFormat === bridge.format
    && bridge.offscreenValidationResourceGeneration === validationResourceGeneration
  ) {
    return null;
  }
  const attemptCount = bridge.offscreenValidationAttemptResourceGeneration
    === validationResourceGeneration
    ? Math.max(0, Math.round(Number(bridge.offscreenValidationAttemptCount) || 0))
    : 0;
  if (
    attemptCount >= maxAttempts
    && bridge.offscreenValidationStatus
    && bridge.offscreenValidationStatus !== 'pending'
  ) {
    return null;
  }
  const drawState = bridge.drawState;
  const targets = ensureOffscreenTargetsFn(bridge);
  if (
    !targets?.texture
    || !targets?.depthTexture
    || !drawState?.bindGroup
    || !drawState?.drawIndirectRowsBuffer
    || !bridge.opaquePipeline
    || !bridge.refractivePipeline
    || (vaporDraws.length > 0 && !bridge.vaporPipeline)
    || ((opaqueDraws.length > 0 || transparentDraws.length > 0) && !bridge.refractionDummyBindGroup)
    || !encoder?.copyTextureToBuffer
    || !bridge.device?.createBuffer
  ) {
    publishOffscreenValidationFn(bridge, {
      status: 'error',
      reason: 'native WebGPU offscreen validation lacks retained draw buffers, pipelines, or texture-copy support'
    });
    return null;
  }
  const widthPx = targets.widthPx;
  const heightPx = targets.heightPx;
  const readbackBytesPerRow = widthPx * 4;
  const readbackSizeBytes = readbackBytesPerRow * heightPx;
  try {
    if (
      !bridge.offscreenValidationReadbackBuffer
      || bridge.offscreenValidationReadbackBufferSize !== readbackSizeBytes
    ) {
      bridge.offscreenValidationReadbackBuffer?.destroy?.();
      bridge.offscreenValidationReadbackBuffer = bridge.device.createBuffer({
        label: 'ulg-sph-native-webgpu-surface-consumer-offscreen-validation-readback',
        size: readbackSizeBytes,
        usage: gpuBufferUsage.MAP_READ | gpuBufferUsage.COPY_DST
      });
      bridge.offscreenValidationReadbackBufferSize = readbackSizeBytes;
    }
    const serial = (bridge.offscreenValidationSerial || 0) + 1;
    bridge.offscreenValidationSerial = serial;
    bridge.offscreenValidationPending = true;
    bridge.offscreenValidationPendingResourceGeneration = validationResourceGeneration;
    bridge.offscreenValidationAttemptResourceGeneration = validationResourceGeneration;
    bridge.offscreenValidationAttemptCount = attemptCount + 1;
    publishOffscreenValidationFn(bridge, {
      status: 'pending',
      reason: 'native WebGPU offscreen surface draw validation readback is pending',
      width: widthPx,
      height: heightPx,
      resourceGeneration: validationResourceGeneration
    });
    const validationPass = encoder.beginRenderPass({
      colorAttachments: [{
        view: targets.texture.createView(),
        clearValue: { r: 0, g: 0, b: 0, a: 0 },
        loadOp: 'clear',
        storeOp: 'store'
      }],
      depthStencilAttachment: {
        view: targets.depthTexture.createView(),
        depthClearValue: 1,
        depthLoadOp: 'clear',
        depthStoreOp: 'store'
      }
    });
    if (opaqueDraws.length > 0) {
      validationPass.setPipeline(bridge.opaquePipeline);
      validationPass.setBindGroup(0, drawState.bindGroup);
      validationPass.setBindGroup(1, bridge.refractionDummyBindGroup);
      for (const draw of opaqueDraws) {
        validationPass.drawIndirect(drawState.drawIndirectRowsBuffer, draw.indirectOffsetBytes);
      }
    }
    if (transparentDraws.length > 0) {
      validationPass.setPipeline(bridge.refractivePipeline);
      validationPass.setBindGroup(0, drawState.bindGroup);
      validationPass.setBindGroup(1, bridge.refractionDummyBindGroup);
      for (const draw of transparentDraws) {
        validationPass.drawIndirect(drawState.drawIndirectRowsBuffer, draw.indirectOffsetBytes);
      }
    }
    if (vaporDraws.length > 0) {
      validationPass.setPipeline(bridge.vaporPipeline);
      validationPass.setBindGroup(0, drawState.bindGroup);
      validationPass.setBindGroup(1, bridge.refractionDummyBindGroup);
      for (const draw of vaporDraws) {
        validationPass.drawIndirect(drawState.drawIndirectRowsBuffer, draw.indirectOffsetBytes);
      }
    }
    bridge.lastSchroederRenderProxyNativeOffscreenValidationSubmitStatus =
      schroederProxyExecutor?.ready
        ? 'excluded-from-primary-surface-foreground-proof'
        : null;
    bridge.lastSchroederRenderProxyNativeOffscreenValidationDrawCommandCount = 0;
    bridge.lastSchroederRenderProxyNativeOffscreenValidationDrawInstanceCount = 0;
    validationPass.end();
    encoder.copyTextureToBuffer(
      { texture: targets.texture },
      {
        buffer: bridge.offscreenValidationReadbackBuffer,
        bytesPerRow: readbackBytesPerRow,
        rowsPerImage: heightPx
      },
      {
        width: widthPx,
        height: heightPx,
        depthOrArrayLayers: 1
      }
    );
    return () => {
      const readbackBuffer = bridge.offscreenValidationReadbackBuffer;
      const validationTextureForReadback = targets.texture;
      const validationDepthTextureForReadback = targets.depthTexture;
      let settled = false;
      const timeoutHandle = setTimeout(() => {
        if (settled || bridge.offscreenValidationSerial !== serial) return;
        settled = true;
        bridge.offscreenValidationPending = false;
        bridge.offscreenValidationPendingResourceGeneration = null;
        readbackBuffer?.destroy?.();
        validationTextureForReadback?.destroy?.();
        validationDepthTextureForReadback?.destroy?.();
        if (bridge.offscreenValidationReadbackBuffer === readbackBuffer) {
          bridge.offscreenValidationReadbackBuffer = null;
          bridge.offscreenValidationReadbackBufferSize = 0;
        }
        if (bridge.offscreenValidationTexture === validationTextureForReadback) {
          bridge.offscreenValidationTexture = null;
        }
        if (bridge.offscreenValidationDepthTexture === validationDepthTextureForReadback) {
          bridge.offscreenValidationDepthTexture = null;
        }
        publishOffscreenValidationFn(bridge, {
          status: 'not-run',
          reason: 'texture readback unavailable: native WebGPU offscreen surface draw validation timed out',
          width: widthPx,
          height: heightPx,
          resourceGeneration: validationResourceGeneration
        });
        flushDeferredReleasesFn(bridge, {
          reason: 'native-webgpu-surface-offscreen-validation-timeout'
        });
      }, timeoutMs);
      Promise.resolve(bridge.device?.queue?.onSubmittedWorkDone?.() ?? undefined)
        .then(() => readbackBuffer.mapAsync(gpuMapMode.READ))
        .then(() => {
          if (settled) return;
          settled = true;
          clearTimeout(timeoutHandle);
          if (bridge.offscreenValidationSerial !== serial || bridge.offscreenValidationAbandoned) {
            readbackBuffer.unmap();
            if (bridge.offscreenValidationAbandoned) {
              bridge.offscreenValidationPending = false;
              readbackBuffer.destroy?.();
              validationTextureForReadback?.destroy?.();
              validationDepthTextureForReadback?.destroy?.();
            }
            return;
          }
          const mappedRange = readbackBuffer.getMappedRange();
          const bytes = new Uint8Array(mappedRange, 0, readbackSizeBytes);
          let nonzeroPixelCount = 0;
          let sample = null;
          for (let y = 0; y < heightPx; y += 1) {
            const rowOffset = y * readbackBytesPerRow;
            for (let x = 0; x < widthPx; x += 1) {
              const offset = rowOffset + x * 4;
              const pixelNonzero = (
                bytes[offset] > 0
                || bytes[offset + 1] > 0
                || bytes[offset + 2] > 0
                || bytes[offset + 3] > 0
              );
              if (pixelNonzero) {
                nonzeroPixelCount += 1;
                if (!sample) sample = Array.from(bytes.slice(offset, offset + 4));
              }
            }
          }
          readbackBuffer.unmap();
          bridge.offscreenValidationPending = false;
          bridge.offscreenValidationPendingResourceGeneration = null;
          const currentTargetGeneration = bridge.offscreenValidationTargetResourceGeneration
            ?? bridge.activeSurfaceResourceOwner?.generation
            ?? bridge.nativeSurfaceResourceGeneration
            ?? null;
          if (Number(currentTargetGeneration) !== validationResourceGeneration) {
            bridge.offscreenValidationAttemptCount = 0;
            publishOffscreenValidationFn(bridge, {
              status: 'not-run',
              reason: 'native surface generation changed during offscreen foreground validation',
              width: widthPx,
              height: heightPx,
              resourceGeneration: currentTargetGeneration
            });
            invalidateFrameFn(
              bridge,
              'native-surface-generation-changed-during-foreground-validation'
            );
            return;
          }
          const pixelCount = widthPx * heightPx;
          publishOffscreenValidationFn(bridge, {
            status: nonzeroPixelCount > 0 ? 'passed' : 'failed',
            reason: nonzeroPixelCount > 0
              ? `offscreen same-device surface draw validation observed ${nonzeroPixelCount}/${pixelCount} nonzero pixels`
              : 'offscreen same-device surface draw validation returned transparent black for every sampled pixel',
            sample,
            nonzeroPixelCount,
            pixelCount,
            width: widthPx,
            height: heightPx,
            resourceGeneration: validationResourceGeneration
          });
          flushDeferredReleasesFn(bridge, {
            reason: 'native-webgpu-surface-offscreen-validation-settled'
          });
        })
        .catch((error) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeoutHandle);
          if (bridge.offscreenValidationSerial !== serial) return;
          bridge.offscreenValidationPending = false;
          bridge.offscreenValidationPendingResourceGeneration = null;
          if (bridge.offscreenValidationAbandoned) {
            readbackBuffer?.destroy?.();
            validationTextureForReadback?.destroy?.();
            validationDepthTextureForReadback?.destroy?.();
            flushDeferredReleasesFn(bridge, {
              reason: 'native-webgpu-surface-offscreen-validation-abandoned'
            });
            return;
          }
          const message = error instanceof Error ? error.message : String(error);
          if (/external Instance reference no longer exists|mapAsync/i.test(message)) {
            publishOffscreenValidationFn(bridge, {
              status: 'not-run',
              reason: `native WebGPU offscreen validation readback unavailable in this browser: ${message}`,
              width: widthPx,
              height: heightPx,
              resourceGeneration: validationResourceGeneration
            });
            flushDeferredReleasesFn(bridge, {
              reason: 'native-webgpu-surface-offscreen-validation-unavailable'
            });
            return;
          }
          publishOffscreenValidationFn(bridge, {
            status: 'error',
            reason: message,
            width: widthPx,
            height: heightPx,
            resourceGeneration: validationResourceGeneration
          });
          flushDeferredReleasesFn(bridge, {
            reason: 'native-webgpu-surface-offscreen-validation-error'
          });
        });
    };
  } catch (error) {
    bridge.offscreenValidationPending = false;
    bridge.offscreenValidationPendingResourceGeneration = null;
    publishOffscreenValidationFn(bridge, {
      status: 'error',
      reason: error instanceof Error ? error.message : String(error),
      width: widthPx,
      height: heightPx,
      resourceGeneration: validationResourceGeneration
    });
    return null;
  }
}

export function scheduleSphNativeWebGpuSurfaceValidationPendingTimeoutForBridge(bridge, {
  publishReadbackSmokeFn = () => {},
  publishOffscreenValidationFn = () => {},
  flushDeferredReleasesFn = () => {},
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
  offscreenValidationSizePx = DEFAULT_OFFSCREEN_VALIDATION_SIZE_PX,
  timeoutMs = DEFAULT_VALIDATION_MAP_TIMEOUT_MS
} = {}) {
  if (bridge?.rendererBridge !== nativeConsumerBridgeMode) return;
  if (bridge.nativeSurfaceValidationPendingTimeoutHandle != null) return;
  const readbackSerial = bridge.readbackSmokeValidationSerial ?? null;
  const offscreenSerial = bridge.offscreenValidationSerial ?? null;
  bridge.nativeSurfaceValidationPendingTimeoutHandle = setTimeout(() => {
    bridge.nativeSurfaceValidationPendingTimeoutHandle = null;
    if (
      bridge.readbackSmokeValidationPending
      && bridge.readbackSmokeValidationSerial === readbackSerial
    ) {
      bridge.readbackSmokeValidationPending = false;
      publishReadbackSmokeFn(bridge, {
        status: 'not-run',
        reason: 'texture readback unavailable: native WebGPU same-device readback smoke validation timed out'
      });
    }
    if (
      bridge.offscreenValidationPending
      && bridge.offscreenValidationSerial === offscreenSerial
    ) {
      bridge.offscreenValidationPending = false;
      publishOffscreenValidationFn(bridge, {
        status: 'not-run',
        reason: 'texture readback unavailable: native WebGPU offscreen surface draw validation timed out',
        width: bridge.offscreenValidationWidth ?? offscreenValidationSizePx,
        height: bridge.offscreenValidationHeight ?? offscreenValidationSizePx
      });
      flushDeferredReleasesFn(bridge, {
        reason: 'native-webgpu-surface-validation-pending-timeout'
      });
    }
  }, timeoutMs);
}

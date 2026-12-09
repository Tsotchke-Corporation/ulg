import {
  cancelQueueOrderedCleanupClaim
} from '../runtime/webgpuComputeLayout.js';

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

const DEFAULT_NATIVE_CANVAS_USAGE =
  DEFAULT_GPU_TEXTURE_USAGE.RENDER_ATTACHMENT
  | DEFAULT_GPU_TEXTURE_USAGE.COPY_SRC
  | DEFAULT_GPU_TEXTURE_USAGE.COPY_DST;

const DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE = 'native-webgpu-surface-consumer';
const DEFAULT_SURFACE_DRAW_DEPTH_FORMAT = 'depth24plus';
const DEFAULT_OFFSCREEN_VALIDATION_SIZE_PX = 64;
const DEFAULT_CAMERA_SNAPSHOT_ABSOLUTE_TOLERANCE = 1e-6;
const DEFAULT_CAMERA_SNAPSHOT_STALE_ERROR_CODE = 'ERR_NATIVE_SURFACE_CAMERA_SNAPSHOT_STALE';

function defaultNowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function sphNativeSurfaceCandidatePresentationNumberList(value) {
  return Array.from(value || [], (entry) => Number(entry));
}

function defaultNumberListsMatch(a, b, { absoluteTolerance = 0 } = {}) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const left = Number(a[i]);
    const right = Number(b[i]);
    if (!Number.isFinite(left) || !Number.isFinite(right)) {
      if (!Object.is(left, right)) return false;
      continue;
    }
    if (Math.abs(left - right) > absoluteTolerance) return false;
  }
  return true;
}

export function detachStagedSphNativeSurfaceCandidatePresentationReadbackBuffer(
  targets,
  reason = 'candidate-presentation-readback-detached'
) {
  const readbackBuffer = targets?.readbackBuffer ?? null;
  if (!targets || !readbackBuffer) return null;
  targets.readbackBuffer = null;
  targets.readbackInUse = false;
  targets.readbackPoisoned = true;
  targets.readbackReplacementReason = reason;
  const detached = targets.detachedReadbackBuffers instanceof Set
    ? targets.detachedReadbackBuffers
    : new Set();
  targets.detachedReadbackBuffers = detached;
  detached.add(readbackBuffer);
  const pendingMap = targets.pendingReadbackMapPromise;
  const destroyAfterMapSettles = () => {
    if (targets.pendingReadbackMapPromise === pendingMap) {
      targets.pendingReadbackMapPromise = null;
      targets.readbackMapPending = false;
    }
    detached.delete(readbackBuffer);
    try { readbackBuffer.unmap?.(); } catch { /* not mapped or device lost */ }
    try { readbackBuffer.destroy?.(); } catch { /* device teardown */ }
  };
  if (pendingMap?.then) {
    Promise.resolve(pendingMap).then(
      destroyAfterMapSettles,
      destroyAfterMapSettles
    );
  } else {
    destroyAfterMapSettles();
  }
  return readbackBuffer;
}

export function releaseStagedSphNativeSurfaceCandidatePresentationTargetsRecord(
  recordOrTargets = null,
  reason = 'candidate-presentation-targets-released',
  {
    force = false,
    stagingTargetSet = null
  } = {}
) {
  const record = (
    recordOrTargets?.kind === 'reuse'
    || recordOrTargets?.kind === 'fresh'
  ) ? recordOrTargets : null;
  const targets = record
    ? record.candidatePresentationTargets
    : recordOrTargets;
  if (!targets) return false;
  const ownerRecord = record || targets.candidateRecord || null;
  if (targets.released) return false;
  if (targets.retireRequested && !force) return true;
  const queue = targets.device?.queue ?? null;
  if (
    !force
    && targets.submittedAtMs != null
    && typeof queue?.onSubmittedWorkDone === 'function'
  ) {
    targets.retireRequested = true;
    targets.releaseReason = reason;
    targets.presentationResourceRetirementPending = true;
    if (targets.readbackMapPending) {
      detachStagedSphNativeSurfaceCandidatePresentationReadbackBuffer(
        targets,
        `${reason}:map-pending`
      );
    }
    targets.presentationResourceRetirementFence = Promise.resolve(
      queue.onSubmittedWorkDone()
    ).then(
      () => releaseStagedSphNativeSurfaceCandidatePresentationTargetsRecord(
        targets,
        reason,
        { force: true, stagingTargetSet }
      ),
      () => releaseStagedSphNativeSurfaceCandidatePresentationTargetsRecord(
        targets,
        reason,
        { force: true, stagingTargetSet }
      )
    );
    return true;
  }
  if (ownerRecord?.candidatePresentationTargets === targets) {
    ownerRecord.candidatePresentationTargets = null;
  }
  stagingTargetSet?.delete(targets);
  targets.released = true;
  targets.retireRequested = false;
  targets.presentationResourceRetirementPending = false;
  targets.releaseReason = reason;
  targets.presentationProofInUse = false;
  targets.readbackInUse = false;
  if (targets.readbackMapPending) {
    detachStagedSphNativeSurfaceCandidatePresentationReadbackBuffer(
      targets,
      `${reason}:map-pending`
    );
  } else {
    try { targets.readbackBuffer?.destroy?.(); } catch { /* device teardown */ }
    targets.readbackBuffer = null;
  }
  try { targets.texture?.destroy?.(); } catch { /* device teardown */ }
  try { targets.depthTexture?.destroy?.(); } catch { /* device teardown */ }
  try { targets.baseTexture?.destroy?.(); } catch { /* device teardown */ }
  try { targets.diffCounterBuffer?.destroy?.(); } catch { /* device teardown */ }
  targets.texture = null;
  targets.textureView = null;
  targets.depthTexture = null;
  targets.depthView = null;
  targets.baseTexture = null;
  targets.baseView = null;
  targets.diffCounterBuffer = null;
  targets.diffBindGroup = null;
  targets.diffPipeline = null;
  return true;
}

export function ensureStagedSphNativeSurfaceCandidatePresentationTargetsRecord(record, bridge, {
  nextSerialFn = () => 1,
  createDiffPipelineFn = () => null,
  releaseTargetsFn = releaseStagedSphNativeSurfaceCandidatePresentationTargetsRecord,
  stagingTargetSet = null,
  depthFormat = DEFAULT_SURFACE_DRAW_DEPTH_FORMAT,
  gpuTextureUsage = DEFAULT_GPU_TEXTURE_USAGE,
  gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE
} = {}) {
  if (!record) return null;
  const diagnosticPixelProofEnabled =
    bridge?.enableRuntimePixelReadback === true;
  const device = bridge?.device || null;
  const format = bridge?.format || null;
  const width = Math.max(1, Math.round(Number(bridge?.canvas?.width) || 0));
  const height = Math.max(1, Math.round(Number(bridge?.canvas?.height) || 0));
  const diagnosticPixelResourceCapability = Boolean(
    !diagnosticPixelProofEnabled
    || (
      device?.createBuffer
      && device?.createComputePipeline
      && device?.createShaderModule
      && device?.createBindGroup
    )
  );
  if (
    !device?.createTexture
    || !diagnosticPixelResourceCapability
    || !format
    || !(width > 0)
    || !(height > 0)
  ) {
    return null;
  }
  const byteLength = Uint32Array.BYTES_PER_ELEMENT;
  const current = record.candidatePresentationTargets ?? null;
  if (
    current?.device === device
    && current.format === format
    && current.width === width
    && current.height === height
    && current.diagnosticPixelProofEnabled === diagnosticPixelProofEnabled
    && current.texture
    && current.depthTexture
    && (
      !diagnosticPixelProofEnabled
      || (
        current.baseTexture
        && current.diffPipeline
        && current.diffBindGroup
        && current.diffCounterBuffer
        && current.readbackBuffer
      )
    )
    && current.readbackPoisoned !== true
    && current.readbackInUse !== true
    && current.presentationProofInUse !== true
    && current.retireRequested !== true
    && current.released !== true
  ) {
    return current;
  }
  releaseTargetsFn(
    record,
    'candidate-presentation-targets-replaced'
  );
  const serial = nextSerialFn();
  const targets = {
    schema: 'peercompute.ulg.sph-native-surface-candidate-presentation-staging.v0',
    serial,
    device,
    format,
    width,
    height,
    byteLength,
    diagnosticPixelProofEnabled,
    texture: null,
    textureView: null,
    depthTexture: null,
    depthView: null,
    baseTexture: null,
    baseView: null,
    diffPipeline: null,
    diffBindGroup: null,
    diffCounterBuffer: null,
    readbackBuffer: null,
    presentationProofInUse: false,
    readbackInUse: false,
    readbackMapPending: false,
    pendingReadbackMapPromise: null,
    detachedReadbackBuffers: new Set(),
    readbackPoisoned: false,
    readbackReplacementReason: null,
    retireRequested: false,
    presentationResourceRetirementPending: false,
    resourceGeneration: null,
    submittedAtMs: null,
    submittedQueue: null,
    presentedAtMs: null,
    presentationCopySubmittedQueue: null,
    released: false,
    candidateRecord: record,
    candidateBridge: bridge
  };
  try {
    targets.texture = device.createTexture({
      label: `ulg-sph-native-surface-candidate-presentation-staging-${serial}`,
      size: [width, height, 1],
      format,
      usage: gpuTextureUsage.RENDER_ATTACHMENT
        | gpuTextureUsage.COPY_SRC
        | gpuTextureUsage.TEXTURE_BINDING
    });
    targets.textureView = targets.texture.createView();
    targets.depthTexture = device.createTexture({
      label: `ulg-sph-native-surface-candidate-presentation-depth-${serial}`,
      size: [width, height, 1],
      format: depthFormat,
      usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.COPY_SRC
    });
    targets.depthView = targets.depthTexture.createView();
    if (diagnosticPixelProofEnabled) {
      targets.baseTexture = device.createTexture({
        label: `ulg-sph-native-surface-candidate-presentation-base-${serial}`,
        size: [width, height, 1],
        format,
        usage: gpuTextureUsage.RENDER_ATTACHMENT
          | gpuTextureUsage.TEXTURE_BINDING
      });
      targets.baseView = targets.baseTexture.createView();
      const diff = createDiffPipelineFn(device);
      targets.diffPipeline = diff.pipeline;
      targets.diffCounterBuffer = device.createBuffer({
        label: `ulg-sph-native-surface-candidate-presentation-diff-counter-${serial}`,
        size: byteLength,
        usage: gpuBufferUsage.STORAGE
          | gpuBufferUsage.COPY_SRC
          | gpuBufferUsage.COPY_DST
      });
      targets.diffBindGroup = device.createBindGroup({
        label: `ulg-sph-native-surface-candidate-presentation-diff-bind-group-${serial}`,
        layout: targets.diffPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: targets.baseView },
          { binding: 1, resource: targets.textureView },
          { binding: 2, resource: { buffer: targets.diffCounterBuffer } }
        ]
      });
      targets.readbackBuffer = device.createBuffer({
        label: `ulg-sph-native-surface-candidate-presentation-diff-readback-${serial}`,
        size: byteLength,
        usage: gpuBufferUsage.MAP_READ | gpuBufferUsage.COPY_DST
      });
    }
  } catch (error) {
    void error;
    try { targets.texture?.destroy?.(); } catch { /* allocation cleanup */ }
    try { targets.depthTexture?.destroy?.(); } catch { /* allocation cleanup */ }
    try { targets.baseTexture?.destroy?.(); } catch { /* allocation cleanup */ }
    try { targets.diffCounterBuffer?.destroy?.(); } catch { /* allocation cleanup */ }
    try { targets.readbackBuffer?.destroy?.(); } catch { /* allocation cleanup */ }
    return null;
  }
  record.candidatePresentationTargets = targets;
  stagingTargetSet?.add(targets);
  return targets;
}

export function createStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord(
  targets,
  reason = 'foreground-validation-readback-created',
  { gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE } = {}
) {
  if (!targets?.device?.createBuffer || !(targets.byteLength > 0)) {
    throw new TypeError('staged native foreground validation readback target is incomplete');
  }
  const generation = Math.max(
    1,
    Math.round(Number(targets.readbackGeneration) || 0) + 1
  );
  const readbackBuffer = targets.device.createBuffer({
    label: `ulg-sph-staged-native-surface-foreground-validation-readback-pool-${generation}`,
    size: targets.byteLength,
    usage: gpuBufferUsage.MAP_READ | gpuBufferUsage.COPY_DST
  });
  targets.readbackBuffer = readbackBuffer;
  targets.readbackGeneration = generation;
  targets.readbackInUse = false;
  targets.readbackStatus = 'idle';
  targets.readbackReplacementReason = reason;
  return readbackBuffer;
}

export function replaceStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord(
  targets,
  reason = 'foreground-validation-readback-replaced',
  {
    knownLostDeviceSet = null,
    gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE
  } = {}
) {
  if (!targets || targets.released) return null;
  const previous = targets.readbackBuffer || null;
  targets.readbackBuffer = null;
  targets.readbackInUse = false;
  targets.readbackStatus = 'poisoned';
  targets.readbackReplacementReason = reason;
  try { previous?.destroy?.(); } catch { /* device teardown */ }
  if (knownLostDeviceSet?.has(targets.device)) return null;
  return createStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord(
    targets,
    reason,
    { gpuBufferUsage }
  );
}

export function ensureStagedSphNativeSurfaceCandidateForegroundValidationTargetsRecord({
  device,
  format,
  currentTargets = null,
  releaseCurrentFn = () => {},
  stagingTargetSet = null,
  releaseStagingTargetsFn = () => {},
  sizePx = DEFAULT_OFFSCREEN_VALIDATION_SIZE_PX,
  depthFormat = DEFAULT_SURFACE_DRAW_DEPTH_FORMAT,
  gpuTextureUsage = DEFAULT_GPU_TEXTURE_USAGE,
  gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE
} = {}) {
  const width = sizePx;
  const height = sizePx;
  const bytesPerRow = width * 4;
  const byteLength = bytesPerRow * height;
  if (
    currentTargets?.device === device
    && currentTargets.format === format
    && currentTargets.width === width
    && currentTargets.height === height
    && currentTargets.byteLength === byteLength
    && currentTargets.readbackBuffer
    && currentTargets.released !== true
  ) {
    return currentTargets;
  }
  releaseCurrentFn();
  for (const targets of [...(stagingTargetSet || [])]) {
    releaseStagingTargetsFn(
      targets,
      'sph-phase-scene-dispose'
    );
  }
  const targets = {
    device,
    format,
    width,
    height,
    bytesPerRow,
    byteLength,
    readbackBuffer: null,
    readbackGeneration: 0,
    readbackInUse: false,
    readbackStatus: 'initializing',
    readbackReplacementReason: null,
    released: false,
    texture: device.createTexture({
      label: 'ulg-sph-staged-native-surface-foreground-validation-target',
      size: [width, height],
      format,
      usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.COPY_SRC
    }),
    depthTexture: device.createTexture({
      label: 'ulg-sph-staged-native-surface-foreground-validation-depth',
      size: [width, height],
      format: depthFormat,
      usage: gpuTextureUsage.RENDER_ATTACHMENT | gpuTextureUsage.COPY_SRC
    })
  };
  createStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord(
    targets,
    'foreground-validation-readback-created',
    { gpuBufferUsage }
  );
  return targets;
}

export function resolveSphNativeSurfaceCandidatePresentationStagingCapabilityRecord(bridge, {
  proxyEnabled = false,
  sceneBackgroundImageUrl = null,
  activeRenderBridge = null,
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
  nativeCanvasUsage = DEFAULT_NATIVE_CANVAS_USAGE
} = {}) {
  const width = Math.max(1, Math.round(Number(bridge?.canvas?.width) || 0));
  const height = Math.max(1, Math.round(Number(bridge?.canvas?.height) || 0));
  const limit = Number(bridge?.device?.limits?.maxTextureDimension2D);
  const diagnosticPixelProofEnabled =
    bridge?.enableRuntimePixelReadback === true;
  const backgroundUrl = sceneBackgroundImageUrl || null;
  const backgroundMrtReady = !backgroundUrl || Boolean(
    bridge?.backgroundImageTexture
    && bridge?.backgroundImageRenderer?.stagedMrtPipeline
    && bridge?.backgroundImageRenderer?.stagedMrtBindGroup
  );
  const maxColorAttachments = Number(
    bridge?.device?.limits?.maxColorAttachments
  );
  const dualColorAttachmentSupported = !Number.isFinite(maxColorAttachments)
    || maxColorAttachments >= 2;
  const diagnosticPixelCapability = Boolean(
    !diagnosticPixelProofEnabled
    || (
      bridge?.device?.createBuffer
      && bridge?.device?.createComputePipeline
      && bridge?.device?.createShaderModule
      && bridge?.device?.createBindGroup
      && backgroundMrtReady
      && dualColorAttachmentSupported
    )
  );
  const backgroundStateStable = backgroundUrl
    ? Boolean(
      (
        bridge?.backgroundImageTexture
        && bridge?.backgroundImageTextureUrl === backgroundUrl
        && !bridge?.envMapPendingUrl
        && (
          bridge?.envMapUrl === backgroundUrl
          || bridge?.envMapFailedUrl === backgroundUrl
        )
      )
      || (
        !diagnosticPixelProofEnabled
        && (
          !activeRenderBridge
          || bridge?.backgroundImageFailedUrl === backgroundUrl
          || (!bridge?.backgroundImageTexture && !bridge?.envMapPendingUrl)
        )
      )
    )
    : Boolean(
      !bridge?.backgroundImageTexture
      && !bridge?.backgroundImageTextureUrl
      && !bridge?.envMapTexture
      && !bridge?.envMapUrl
      && !bridge?.envMapPendingUrl
    );
  const currentCanvasConfiguration = Boolean(
    bridge?.configuredCanvasWidth === width
    && bridge?.configuredCanvasHeight === height
    && bridge?.configuredFormat === bridge?.format
    && bridge?.configuredDevice === bridge?.device
    && bridge?.configuredUsage === nativeCanvasUsage
  );
  const capable = Boolean(
    bridge?.rendererBridge === nativeConsumerBridgeMode
    && bridge?.device?.createTexture
    && diagnosticPixelCapability
    && bridge?.context
    && bridge?.format
    && width > 0
    && height > 0
    && backgroundStateStable
    && currentCanvasConfiguration
    && (!Number.isFinite(limit) || (width <= limit && height <= limit))
  );
  return {
    schema: 'peercompute.ulg.sph-native-surface-candidate-presentation-staging-capability.v0',
    capable,
    reason: capable
      ? null
      : (!backgroundStateStable
          ? 'candidate staged presentation waits for a stable retained background/environment snapshot'
          : (diagnosticPixelProofEnabled && !backgroundMrtReady
            ? 'candidate staged presentation requires the exact dual-target background binding'
            : (diagnosticPixelProofEnabled && !dualColorAttachmentSupported
              ? 'candidate staged presentation requires two color attachments'
              : (!currentCanvasConfiguration
                ? 'candidate staged presentation requires a current COPY_DST native canvas configuration'
                : (Number.isFinite(limit) && (width > limit || height > limit)
                  ? 'candidate staged presentation exceeds maxTextureDimension2D'
                  : (diagnosticPixelProofEnabled && !diagnosticPixelCapability
                    ? 'candidate staged presentation diagnostic proof lacks same-device compute or buffer capability'
                    : 'candidate staged presentation lacks same-device texture or canvas capability')))))),
    width,
    height,
    format: bridge?.format ?? null,
    maxTextureDimension2D: Number.isFinite(limit) ? limit : null,
    stagedPresentationBytes: width * height
      * (diagnosticPixelProofEnabled ? 12 : 8),
    diagnosticPixelProofEnabled,
    diagnosticPixelCapability,
    proxyEnabled: proxyEnabled === true,
    backgroundUrl,
    backgroundStateStable,
    backgroundMrtReady,
    maxColorAttachments: Number.isFinite(maxColorAttachments)
      ? maxColorAttachments
      : null,
    dualColorAttachmentSupported,
    currentCanvasConfiguration
  };
}

export function isolateSphNativeSurfaceCandidatePresentationResourcesRecord(bridge, {
  record = null,
  beginProvisionalResourceReceiptFn = () => null
} = {}) {
  if (!record) return null;
  if (record.candidatePresentationResourcesIsolated) return record;
  const provisionalReceipt = beginProvisionalResourceReceiptFn(record, bridge);
  const previousBridge = record.kind === 'reuse'
    ? record.previousBridge
    : null;
  if (previousBridge && provisionalReceipt) {
    if (
      bridge.depthTexture
      && bridge.depthTexture === previousBridge.depthTexture
    ) {
      provisionalReceipt.deferredDepthTextures.add(bridge.depthTexture);
    }
    if (
      bridge.refractionTargetSet
      && bridge.refractionTargetSet === previousBridge.refractionTargetSet
    ) {
      provisionalReceipt.deferredRefractionTargetSets.add(
        bridge.refractionTargetSet
      );
    }
    const boxUniformBuffer = bridge.boxWireframe?.uniformBuffer ?? null;
    if (
      boxUniformBuffer
      && boxUniformBuffer === previousBridge.boxWireframe?.uniformBuffer
    ) {
      provisionalReceipt.deferredDestroyableResources.set(
        boxUniformBuffer,
        {
          kind: 'superseded-box-wireframe-uniform-buffer',
          reason: 'native-box-wireframe-uniform-replaced-after-composite-submit'
        }
      );
    }
    const schroederProxyExecutor =
      bridge.schroederRenderProxyNativeExecutor ?? null;
    if (
      schroederProxyExecutor
      && schroederProxyExecutor === previousBridge.schroederRenderProxyNativeExecutor
    ) {
      provisionalReceipt.deferredDestroyableResources.set(
        schroederProxyExecutor,
        {
          kind: 'superseded-schroeder-render-proxy-native-executor',
          reason:
            'native-schroeder-render-proxy-executor-replaced-after-composite-submit'
        }
      );
    }
  }
  bridge.depthTexture = null;
  bridge.depthView = null;
  bridge.depthAttachmentReady = false;
  bridge.refractionTargetSet = null;
  bridge.refractionCopyTexture = null;
  bridge.refractionCopyView = null;
  bridge.refractionCopyWidth = 0;
  bridge.refractionCopyHeight = 0;
  bridge.refractionCopyFormat = null;
  bridge.refractionBackfaceTexture = null;
  bridge.refractionBackfaceView = null;
  bridge.refractionBackfaceWidth = 0;
  bridge.refractionBackfaceHeight = 0;
  bridge.refractionOpaqueDepthTexture = null;
  bridge.refractionOpaqueDepthView = null;
  bridge.refractionBindGroup = null;
  bridge.refractionBindGroupSceneColorView = null;
  bridge.refractionBindGroupEnvironmentView = null;
  bridge.refractionBindGroupBackDepthView = null;
  bridge.refractionBindGroupOpaqueDepthView = null;
  bridge.refractionBackfaceCacheValid = false;
  bridge.boxWireframe = null;
  bridge.schroederRenderProxyNativeExecutor = null;
  bridge.schroederRenderProxyNativeExecutorSignature = null;
  bridge.schroederRenderProxyNativeExecutorDevice = null;
  bridge.schroederRenderProxyNativeExecutorFormat = null;
  record.candidatePresentationResourcesIsolated = true;
  return record;
}

export function createSphNativeSurfaceCandidateSchroederProxyPlanRecord({
  bridge,
  residentDraw = null,
  candidateProxyInputs = null,
  diagnosticDrawPlan = null,
  overlayEnabled = false,
  refreshExecutorFn = () => null,
  drawInstanceCountFn = () => 0
} = {}) {
  const suppressed = diagnosticDrawPlan?.suppressSchroederProxyDraws === true;
  const residentRenderSource =
    candidateProxyInputs?.residentRenderSource
    ?? bridge?.residentRenderSource
    ?? residentDraw?.residentRenderSource
    ?? null;
  const drawSource =
    candidateProxyInputs?.drawSource
    ?? residentRenderSource?.schroederRenderProxyDrawSource
    ?? null;
  const residentExecution =
    candidateProxyInputs?.residentExecution ?? null;
  const finalStep =
    candidateProxyInputs?.finalStep
    ?? residentExecution?.finalStep
    ?? null;
  const sourceReady =
    drawSource?.status === 'schroeder-render-proxy-draw-source-ready';
  const drawableBatchCount = Math.max(
    0,
    Math.round(Number(drawSource?.drawBatchCount) || 0)
  );
  const drawableProxyCount = Math.max(
    0,
    Math.round(Number(drawSource?.drawableProxyCount) || 0)
  );
  const actualDrawBatchCount = Array.isArray(drawSource?.drawBatches)
    ? drawSource.drawBatches.length
    : 0;
  const sourceDrawable = Boolean(
    sourceReady
    && (
      drawableBatchCount > 0
      || drawableProxyCount > 0
      || actualDrawBatchCount > 0
    )
  );
  const proxyRequired = Boolean(
    overlayEnabled
    && !suppressed
    && sourceDrawable
  );
  const executor = overlayEnabled && !suppressed && sourceDrawable
    ? refreshExecutorFn(bridge, {
      surfaceDraw: residentDraw,
      reason: 'native-surface-candidate-schroeder-proxy-stage',
      candidateLocal: true,
      exactDrawSource: drawSource,
      exactResidentExecution: residentExecution,
      exactFinalStep: finalStep,
      exactResidentRenderSource: residentRenderSource
    })
    : null;
  const drawCommands = Array.isArray(executor?.drawCommands)
    ? executor.drawCommands
    : [];
  const commandLineage = Object.freeze(
    drawCommands.map((command) => Object.freeze({
      command,
      bindGroup: command?.bindGroup ?? null,
      retainedBuffer: command?.retainedBuffer ?? null,
      retainedBufferRef: command?.retainedBufferRef ?? null,
      retainedBufferByteLength:
        command?.retainedBufferByteLength ?? null,
      rowCount: command?.rowCount ?? null,
      strideFloats: command?.strideFloats ?? null,
      drawVertexCount: command?.drawVertexCount ?? null,
      drawInstanceCount: command?.drawInstanceCount ?? null
    }))
  );
  const ready = Boolean(
    executor?.ready
    && executor.inputDrawSource === drawSource
    && executor.retainedBufferOwner
      === bridge?.schroederRenderProxyLocalRetainedBufferResolver
        ?.retainedBufferOwner
    && drawCommands.length > 0
  );
  if (proxyRequired && !ready) {
    throw new TypeError(
      executor?.blocker
      || executor?.status
      || 'candidate Schroeder proxy source is ready but its exact retained-buffer executor is unavailable'
    );
  }
  const plan = Object.freeze({
    schema: 'peercompute.ulg.sph-native-surface-candidate-schroeder-proxy-plan.v0',
    status: proxyRequired
      ? 'candidate-schroeder-proxy-ready'
      : (
        overlayEnabled && !suppressed
          ? (
            sourceReady
              ? 'candidate-schroeder-proxy-not-required-source-empty'
              : 'candidate-schroeder-proxy-not-required-source-not-ready'
          )
          : 'candidate-schroeder-proxy-not-requested'
      ),
    overlayEnabled: overlayEnabled === true,
    suppressed,
    sourceReady,
    sourceDrawable,
    drawableBatchCount,
    drawableProxyCount,
    actualDrawBatchCount,
    proxyRequired,
    ready,
    residentRenderSource,
    residentExecution,
    finalStep,
    drawSource,
    localResolver:
      bridge?.schroederRenderProxyLocalRetainedBufferResolver ?? null,
    retainedBufferOwner:
      bridge?.schroederRenderProxyLocalRetainedBufferResolver
        ?.retainedBufferOwner ?? null,
    backendSelection:
      bridge?.schroederRenderProxyBackendSelection ?? null,
    executor,
    executorSignature:
      bridge?.schroederRenderProxyNativeExecutorSignature ?? null,
    executorDevice:
      bridge?.schroederRenderProxyNativeExecutorDevice ?? null,
    executorFormat:
      bridge?.schroederRenderProxyNativeExecutorFormat ?? null,
    drawCommands,
    commandLineage,
    drawCommandCount: drawCommands.length,
    drawInstanceCount: drawInstanceCountFn(executor),
    nativeGridSpacingM: drawSource?.nativeGridSpacingM ?? null,
    frameCopyReadbackRequired: false,
    fullParticleReadbackRequired: false
  });
  if (bridge) bridge.nativeSurfaceCandidateSchroederProxyPlan = plan;
  return plan;
}

export function validateSphNativeSurfaceCandidateSchroederProxySubmission({
  snapshot,
  targets
} = {}) {
  const plan = snapshot?.schroederProxyPlan ?? null;
  const receipt = targets?.schroederProxySubmitReceipt ?? null;
  if (!plan) {
    return {
      valid: false,
      completeForCandidate: false,
      reason: 'candidate staged presentation is missing its exact Schroeder proxy plan'
    };
  }
  if (!plan.proxyRequired) {
    return {
      valid: true,
      completeForCandidate: true,
      reason: null,
      plan,
      receipt
    };
  }
  const valid = Boolean(
    receipt?.status === 'candidate-schroeder-proxy-submitted'
    && receipt.plan === plan
    && receipt.executor === plan.executor
    && receipt.drawSource === plan.drawSource
    && receipt.localResolver === plan.localResolver
    && receipt.retainedBufferOwner === plan.retainedBufferOwner
    && receipt.executorSignature === plan.executorSignature
    && receipt.commandLineage === plan.commandLineage
    && receipt.drawCommandCount === plan.drawCommandCount
    && receipt.drawInstanceCount === plan.drawInstanceCount
    && receipt.drawCommandCount > 0
    && receipt.drawInstanceCount > 0
  );
  return {
    valid,
    completeForCandidate: valid,
    reason: valid
      ? null
      : 'candidate staged presentation did not submit its exact ready Schroeder proxy executor',
    plan,
    receipt
  };
}

export function buildSphNativeSurfaceCandidatePresentationSnapshot({
  bridge,
  residentDraw = null,
  record = null,
  targets = null,
  candidateGeneration = null,
  cameraProjectionElements = null,
  cameraWorldElements = null,
  cameraViewProjectionElements = null,
  cameraPosition = null,
  sceneLightingMode = null,
  sceneLightingProfile = null,
  sceneBackgroundImageUrl = null,
  nativeSurfaceDebugMode = 'none',
  proxyOverlayEnabled = false,
  dims = null
} = {}) {
  const lighting = sceneLightingProfile || {};
  return Object.freeze({
    schema: 'peercompute.ulg.sph-native-surface-candidate-presentation-snapshot.v0',
    record,
    residentDraw,
    targets,
    candidateGeneration,
    targetSerial: targets?.serial ?? null,
    device: bridge?.device ?? null,
    context: bridge?.context ?? null,
    canvas: bridge?.canvas ?? null,
    width: bridge?.canvas?.width ?? null,
    height: bridge?.canvas?.height ?? null,
    format: bridge?.format ?? null,
    configuredCanvasWidth: bridge?.configuredCanvasWidth ?? null,
    configuredCanvasHeight: bridge?.configuredCanvasHeight ?? null,
    configuredFormat: bridge?.configuredFormat ?? null,
    configuredDevice: bridge?.configuredDevice ?? null,
    configuredUsage: bridge?.configuredUsage ?? null,
    configuredAlphaMode: bridge?.configuredAlphaMode ?? null,
    cameraProjection: sphNativeSurfaceCandidatePresentationNumberList(
      cameraProjectionElements
    ),
    cameraWorld: sphNativeSurfaceCandidatePresentationNumberList(
      cameraWorldElements
    ),
    cameraViewProjection: sphNativeSurfaceCandidatePresentationNumberList(
      cameraViewProjectionElements
    ),
    cameraPosition: [
      Number(cameraPosition?.x ?? cameraPosition?.[0]),
      Number(cameraPosition?.y ?? cameraPosition?.[1]),
      Number(cameraPosition?.z ?? cameraPosition?.[2])
    ],
    lightingMode: sceneLightingMode,
    lightingProfile: [
      Number(lighting.ambientIntensity),
      Number(lighting.hemisphereIntensity),
      Number(lighting.keyIntensity),
      Number(lighting.fillIntensity),
      Number(lighting.environmentIntensity),
      Number(lighting.nativeContainerWireOpacity),
      Number(lighting.nativeAmbientSuppression),
      Number(lighting.nativeDirectSuppression),
      Number(lighting.nativeEnvironmentSuppression)
    ],
    backgroundUrl: sceneBackgroundImageUrl || null,
    backgroundImageTexture: bridge?.backgroundImageTexture ?? null,
    backgroundImageTextureUrl: bridge?.backgroundImageTextureUrl ?? null,
    backgroundImageRendererBindGroup:
      bridge?.backgroundImageRenderer?.bindGroup ?? null,
    backgroundImageRendererStagedMrtBindGroup:
      bridge?.backgroundImageRenderer?.stagedMrtBindGroup ?? null,
    environmentTexture: bridge?.envMapTexture ?? null,
    environmentUrl: bridge?.envMapUrl ?? null,
    environmentFailedUrl: bridge?.envMapFailedUrl ?? null,
    environmentPendingUrl: bridge?.envMapPendingUrl ?? null,
    nativeSurfaceDebugMode,
    diagnosticFilter: bridge?.__ulgProbeNativeSurfaceDrawFilter ?? null,
    diagnosticFilterToken: bridge?.lastNativeSurfaceDiagnosticDrawFilterToken ?? null,
    proxyOverlayEnabled: proxyOverlayEnabled === true,
    schroederProxyPlan:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan ?? null,
    schroederProxyResidentRenderSource:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.residentRenderSource ?? null,
    schroederProxyResidentExecution:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.residentExecution ?? null,
    schroederProxyFinalStep:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan?.finalStep ?? null,
    schroederProxyDrawSource:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan?.drawSource ?? null,
    schroederProxyLocalResolver:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.localResolver ?? null,
    schroederProxyRetainedBufferOwner:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.retainedBufferOwner ?? null,
    schroederProxyBackendSelection:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.backendSelection ?? null,
    schroederProxyExecutor:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan?.executor ?? null,
    schroederProxyExecutorSignature:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.executorSignature ?? null,
    schroederProxyExecutorDevice:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.executorDevice ?? null,
    schroederProxyExecutorFormat:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.executorFormat ?? null,
    schroederProxyDrawCommands:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.drawCommands ?? null,
    schroederProxyCommandLineage:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.commandLineage ?? null,
    schroederProxyNativeGridSpacingM:
      bridge?.nativeSurfaceCandidateSchroederProxyPlan
        ?.nativeGridSpacingM ?? null,
    boxWireframeSuppressed:
      bridge?.lastNativeSurfaceDiagnosticBoxWireframeSuppressed === true,
    domainDimensions: [
      Number(dims?.[0]),
      Number(dims?.[1]),
      Number(dims?.[2])
    ],
    sourceInputBuffer: bridge?.drawState?.surfaceInputBuffer ?? null,
    sourceIndirectBuffer: bridge?.drawState?.drawIndirectRowsBuffer ?? null,
    sourceBindGroup: bridge?.drawState?.bindGroup ?? null,
    sourceDrawOrder: bridge?.drawState?.drawOrder ?? null,
    sourceAdditionalDraws: bridge?.drawState?.additionalSurfaceDraws ?? null,
    sourceInputLayout: bridge?.drawState?.surfaceInputLayout ?? null,
    sourceCompactPositionDrawState:
      bridge?.drawState?.compactPositionDrawState ?? null
  });
}

const PRESENTATION_SNAPSHOT_SCALAR_KEYS = Object.freeze([
  'record',
  'residentDraw',
  'targets',
  'candidateGeneration',
  'targetSerial',
  'device',
  'context',
  'canvas',
  'width',
  'height',
  'format',
  'configuredCanvasWidth',
  'configuredCanvasHeight',
  'configuredFormat',
  'configuredDevice',
  'configuredUsage',
  'configuredAlphaMode',
  'lightingMode',
  'backgroundUrl',
  'backgroundImageTexture',
  'backgroundImageTextureUrl',
  'backgroundImageRendererBindGroup',
  'backgroundImageRendererStagedMrtBindGroup',
  'environmentTexture',
  'environmentUrl',
  'environmentFailedUrl',
  'environmentPendingUrl',
  'nativeSurfaceDebugMode',
  'diagnosticFilter',
  'diagnosticFilterToken',
  'proxyOverlayEnabled',
  'schroederProxyPlan',
  'schroederProxyResidentRenderSource',
  'schroederProxyResidentExecution',
  'schroederProxyFinalStep',
  'schroederProxyDrawSource',
  'schroederProxyLocalResolver',
  'schroederProxyRetainedBufferOwner',
  'schroederProxyBackendSelection',
  'schroederProxyExecutor',
  'schroederProxyExecutorSignature',
  'schroederProxyExecutorDevice',
  'schroederProxyExecutorFormat',
  'schroederProxyDrawCommands',
  'schroederProxyCommandLineage',
  'schroederProxyNativeGridSpacingM',
  'boxWireframeSuppressed',
  'sourceInputBuffer',
  'sourceIndirectBuffer',
  'sourceBindGroup',
  'sourceDrawOrder',
  'sourceAdditionalDraws',
  'sourceInputLayout',
  'sourceCompactPositionDrawState'
]);

const PRESENTATION_SNAPSHOT_CAMERA_KEYS = new Set([
  'cameraProjection',
  'cameraWorld',
  'cameraViewProjection',
  'cameraPosition'
]);

const PRESENTATION_SNAPSHOT_VECTOR_KEYS = Object.freeze([
  'cameraProjection',
  'cameraWorld',
  'cameraViewProjection',
  'cameraPosition',
  'lightingProfile',
  'domainDimensions'
]);

export function validateSphNativeSurfaceCandidatePresentationSnapshotRecord({
  snapshot,
  currentSnapshot = null,
  numberListsMatchFn = defaultNumberListsMatch,
  cameraAbsoluteTolerance = DEFAULT_CAMERA_SNAPSHOT_ABSOLUTE_TOLERANCE,
  cameraStaleErrorCode = DEFAULT_CAMERA_SNAPSHOT_STALE_ERROR_CODE
} = {}) {
  if (!snapshot || snapshot.schema
    !== 'peercompute.ulg.sph-native-surface-candidate-presentation-snapshot.v0') {
    return { current: false, reason: 'candidate staged presentation is missing its snapshot' };
  }
  const current = currentSnapshot;
  if (!current) {
    return { current: false, reason: 'candidate staged presentation is missing its current snapshot' };
  }
  for (const key of PRESENTATION_SNAPSHOT_SCALAR_KEYS) {
    if (!Object.is(snapshot[key], current[key])) {
      return {
        current: false,
        changedKey: key,
        cameraOnly: false,
        failureCode: null,
        reason: `candidate staged presentation snapshot changed at ${key}`
      };
    }
  }
  for (const key of PRESENTATION_SNAPSHOT_VECTOR_KEYS) {
    if (!numberListsMatchFn(
      snapshot[key],
      current[key],
      {
        absoluteTolerance: PRESENTATION_SNAPSHOT_CAMERA_KEYS.has(key)
          ? cameraAbsoluteTolerance
          : 0
      }
    )) {
      return {
        current: false,
        changedKey: key,
        cameraOnly: PRESENTATION_SNAPSHOT_CAMERA_KEYS.has(key),
        failureCode: PRESENTATION_SNAPSHOT_CAMERA_KEYS.has(key)
          ? cameraStaleErrorCode
          : null,
        reason: `candidate staged presentation snapshot changed at ${key}`
      };
    }
  }
  return { current: true, reason: null, snapshot: current };
}

export function retireStagedSphNativeSurfaceCandidatePresentationAfterCopyRecord({
  bridge,
  targets,
  reason = 'candidate-staged-presentation-copy-complete',
  releaseTargetsFn = () => {}
} = {}) {
  if (!targets || targets.released) return;
  const queue = bridge?.device?.queue ?? null;
  const sameQueueSubmissionBoundary = Boolean(
    queue
    && targets.device === bridge?.device
    && targets.submittedQueue === queue
    && targets.presentationCopySubmittedQueue === queue
    && targets.presentedAtMs != null
  );
  if (!sameQueueSubmissionBoundary) {
    releaseTargetsFn(
      targets,
      `${reason}:same-queue-boundary-unproved`
    );
    return;
  }
  targets.presentationCopyFencePending = false;
  targets.presentationResourceRetirementBoundary = 'same-queue-submit';
  releaseTargetsFn(
    targets,
    reason,
    { force: true }
  );
}

export function presentStagedSphNativeSurfaceCandidateCompositeRecord({
  bridge,
  residentDraw,
  record,
  candidateGeneration,
  foregroundValidation,
  bridgeRecord = null,
  renderState = null,
  validateSnapshotFn = () => ({ current: false, reason: 'snapshot validator unavailable' }),
  beginPixelValidationFn = () => null,
  markFirstFrameSubmittedFn = () => {},
  publishSurfaceDrawDiagnosticsFn = () => {},
  publishRenderStateDiagnosticsFn = () => {},
  trackSubmitFenceFn = () => {},
  retireAfterCopyFn = () => {},
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
  nativeCanvasUsage = DEFAULT_NATIVE_CANVAS_USAGE,
  nowMsFn = defaultNowMs
} = {}) {
  const stagedPresentation = foregroundValidation?.stagedPresentation
    ?? bridge?.nativeSurfaceCandidateStagedPresentation
    ?? null;
  const targets = stagedPresentation?.targets ?? null;
  const diagnosticPixelForegroundValidated = Boolean(
    foregroundValidation?.foregroundProofKind
      === 'base-composite-color-difference'
    && stagedPresentation?.foregroundProofKind
      === 'base-composite-color-difference'
    && Number(
      stagedPresentation?.changedPixelCount
      ?? foregroundValidation?.changedPixelCount
    ) > 0
  );
  const sameQueueStructuralSubmissionAdmitted = Boolean(
    foregroundValidation?.foregroundProofKind
      === 'same-queue-private-staged-composite-submission'
    && stagedPresentation?.foregroundProofKind
      === 'same-queue-private-staged-composite-submission'
    && foregroundValidation?.sameQueueSubmissionBoundary === true
    && stagedPresentation?.sameQueueSubmissionBoundary === true
    && targets?.submittedQueue === bridge?.device?.queue
    && Number(foregroundValidation?.submittedDrawCount) > 0
    && stagedPresentation?.submittedDrawCount
      === foregroundValidation?.submittedDrawCount
    && targets?.submittedDrawCount
      === foregroundValidation?.submittedDrawCount
  );
  const candidateAdmissionSatisfied = Boolean(
    diagnosticPixelForegroundValidated
    || sameQueueStructuralSubmissionAdmitted
  );
  const schroederProxySubmission =
    validateSphNativeSurfaceCandidateSchroederProxySubmission({
      snapshot:
        stagedPresentation?.presentationSnapshot
        ?? targets?.presentationSnapshot,
      targets
    });
  const reject = (reason, {
    failureCode = null,
    changedKey = null,
    cameraOnly = false
  } = {}) => ({
    submitted: false,
    status: 'candidate-staged-presentation-pre-copy-rejected',
    reason,
    failureCode,
    changedKey,
    cameraOnly
  });
  if (
    !bridge
    || !record
    || !bridgeRecord
    || !targets
    || targets.released
    || bridgeRecord.candidate !== record.renderBridgeCandidate
    || bridgeRecord.residentDrawRecord !== record
    || bridgeRecord.residentDraw !== residentDraw
    || bridgeRecord.activation?.committedBridge !== bridge
    || bridgeRecord.candidatePresentationTargets !== targets
    || targets.candidateRecord !== bridgeRecord
    || targets.candidateBridge !== record.renderBridgeCandidate
    || foregroundValidation?.status !== 'passed'
    || !candidateAdmissionSatisfied
    || !schroederProxySubmission.valid
    || stagedPresentation.candidateGeneration !== candidateGeneration
    || targets.resourceGeneration !== candidateGeneration
    || targets.presentationSerial !== stagedPresentation.validationSerial
    || targets.presentationProofInUse
    || targets.readbackInUse
    || targets.readbackMapPending
    || targets.readbackPoisoned
    || bridge.rendererBridge !== nativeConsumerBridgeMode
    || bridge.device !== targets.device
    || bridge.format !== targets.format
    || bridge.canvas?.width !== targets.width
    || bridge.canvas?.height !== targets.height
    || bridge.configuredCanvasWidth !== targets.width
    || bridge.configuredCanvasHeight !== targets.height
    || bridge.configuredDevice !== bridge.device
    || bridge.configuredFormat !== bridge.format
    || bridge.configuredUsage !== nativeCanvasUsage
    || !bridge.context?.getCurrentTexture
    || !targets.texture
  ) {
    return reject('candidate staged presentation resources or canvas configuration are no longer current');
  }
  const snapshot = validateSnapshotFn({
    snapshot: stagedPresentation.presentationSnapshot ?? targets.presentationSnapshot,
    bridge,
    residentDraw,
    record: bridgeRecord,
    targets,
    candidateGeneration
  });
  if (!snapshot.current) {
    return reject(snapshot.reason, {
      failureCode: snapshot.failureCode,
      changedKey: snapshot.changedKey,
      cameraOnly: snapshot.cameraOnly
    });
  }
  let submitted = false;
  try {
    const canvasTexture = bridge.context.getCurrentTexture();
    if (!canvasTexture) return reject('native canvas did not yield a current texture for staged presentation');
    const postAcquireSnapshot = validateSnapshotFn({
      snapshot: stagedPresentation.presentationSnapshot ?? targets.presentationSnapshot,
      bridge,
      residentDraw,
      record: bridgeRecord,
      targets,
      candidateGeneration
    });
    if (!postAcquireSnapshot.current) {
      return reject(postAcquireSnapshot.reason, {
        failureCode: postAcquireSnapshot.failureCode,
        changedKey: postAcquireSnapshot.changedKey,
        cameraOnly: postAcquireSnapshot.cameraOnly
      });
    }
    const presentationCopySubmitStartedAtMs = nowMsFn();
    const encoder = bridge.device.createCommandEncoder({
      label: 'ulg-sph-native-surface-candidate-staged-composite-present'
    });
    encoder.copyTextureToTexture(
      { texture: targets.texture },
      { texture: canvasTexture },
      [targets.width, targets.height, 1]
    );
    const completeNativePixelValidation = beginPixelValidationFn(
      bridge,
      encoder,
      {
        drawCount: Math.max(0, Math.round(Number(targets.submittedDrawCount) || 0)),
        sourceTexture: canvasTexture
      }
    );
    const presentationCopyQueue = bridge.device.queue;
    presentationCopyQueue.submit([encoder.finish()]);
    submitted = true;
    targets.presentationCopySubmittedQueue = presentationCopyQueue;
    if (
      bridgeRecord.candidateStageCleanupClaim
      && typeof bridgeRecord.candidatePreCopyDiscardCleanup === 'function'
      && bridgeRecord.candidateStageCleanupClaimStatus === 'registered'
    ) {
      try {
        cancelQueueOrderedCleanupClaim(
          bridgeRecord.candidateStageCleanupClaim,
          bridgeRecord.candidatePresentationTargets?.device,
          {
            producerOutput: bridgeRecord,
            cleanup: bridgeRecord.candidatePreCopyDiscardCleanup
          }
        );
        bridgeRecord.candidateStageCleanupClaimStatus =
          'cancelled-after-canvas-copy';
      } catch (error) {
        bridgeRecord.candidateStageCleanupClaimStatus =
          'canvas-copy-claim-cancel-error';
        bridgeRecord.candidateStageCleanupClaimError =
          error instanceof Error ? error.message : String(error);
      }
    }
    markFirstFrameSubmittedFn(bridge);
    const presentationCopySubmittedAtMs = nowMsFn();
    const presentationTiming = stagedPresentation.timing
      ? Object.freeze({
        ...stagedPresentation.timing,
        status: 'presented',
        presentationCopySubmittedAtMs,
        presentationCopySubmitMs: Math.max(
          0,
          presentationCopySubmittedAtMs - presentationCopySubmitStartedAtMs
        )
      })
      : null;
    bridge.frameCount = Math.max(0, Math.round(Number(bridge.frameCount) || 0)) + 1;
    bridge.lastRenderStatus =
      'native-webgpu-surface-consumer-candidate-staged-composite-presented';
    bridge.nativeSurfaceCompositeFirstFrameSubmitted = true;
    bridge.nativeSurfaceCompositeFirstFrameSubmittedAtMs = nowMsFn();
    bridge.nativeSurfaceCandidatePresentationCopyCount = Math.max(
      0,
      Math.round(Number(bridge.nativeSurfaceCandidatePresentationCopyCount) || 0)
    ) + 1;
    bridge.nativeSurfaceCandidatePresentationPostAdmissionGeometrySubmitCount = 0;
    bridge.nativeSurfaceCandidateStagedPresentationStatus =
      'candidate-staged-presentation-canvas-copy-submitted';
    bridge.nativeSurfaceCandidateStagedPresentationReason = null;
    bridge.nativeSurfaceCandidateStagedPresentationTiming = presentationTiming;
    targets.presentedAtMs = nowMsFn();
    targets.presentedBridge = bridge;
    targets.presentationTiming = presentationTiming;
    targets.presentationCopyCount = Math.max(
      0,
      Math.round(Number(targets.presentationCopyCount) || 0)
    ) + 1;
    if (residentDraw) {
      residentDraw.renderBridgeFrameCount = bridge.frameCount;
      residentDraw.renderBridgeLastRenderStatus = bridge.lastRenderStatus;
      residentDraw.sceneCommitStatus = 'native-surface-composite-first-frame-submitted';
      publishSurfaceDrawDiagnosticsFn(residentDraw, bridge);
    }
    if (renderState) {
      renderState.surfaceDrawRenderBridgeFrameCount = bridge.frameCount;
      renderState.surfaceDrawRenderBridgeLastRenderStatus = bridge.lastRenderStatus;
      publishRenderStateDiagnosticsFn(renderState, bridge);
    }
    trackSubmitFenceFn(bridge, {
      reason: 'native-surface-candidate-staged-composite-canvas-copy',
      renderStatus: bridge.lastRenderStatus
    });
    completeNativePixelValidation?.();
    retireAfterCopyFn({
      bridge,
      targets
    });
    return {
      submitted: true,
      status: bridge.lastRenderStatus,
      reason: null,
      targets
    };
  } catch (error) {
    if (submitted) {
      bridge.nativeSurfaceCompositePostSubmitStatus = 'committed-with-post-submit-error';
      bridge.nativeSurfaceCompositePostSubmitReason =
        error instanceof Error ? error.message : String(error);
      return {
        submitted: true,
        status: 'native-webgpu-surface-consumer-candidate-staged-composite-presented-post-submit-error',
        reason: bridge.nativeSurfaceCompositePostSubmitReason,
        targets
      };
    }
    return reject(error instanceof Error ? error.message : String(error));
  }
}

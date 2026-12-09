import {
  nativeSurfacePreviousOwnerLineageMatches,
  resolveNativeSurfaceResidentStepSignature
} from './nativeSurfaceResourceLifecycle.js';

const DEFAULT_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE = 'native-webgpu-surface-consumer';
const DEFAULT_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_SIZE_PX = 64;

function defaultNowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function nativeSurfaceTemperatureLineageState(temperatureRows) {
  return {
    temperatureRowsBuffer: temperatureRows?.temperatureRowsBuffer ?? null,
    temperatureRowsBufferByteLength:
      temperatureRows?.temperatureRowsBufferByteLength ?? null,
    temperatureRowsBufferRowCount:
      temperatureRows?.temperatureRowsBufferRowCount ?? null,
    temperatureRowsStrideFloats:
      temperatureRows?.temperatureRowsStrideFloats ?? null,
    temperatureRowsSchema: temperatureRows?.temperatureRowsSchema ?? null,
    temperatureRowsLayoutName:
      temperatureRows?.temperatureRowsLayoutName ?? null,
    encoding: temperatureRows?.encoding ?? null,
    semantic: temperatureRows?.semantic ?? null,
    surfaceGenerationId: temperatureRows?.surfaceGenerationId ?? null,
    volumeGenerationId: temperatureRows?.volumeGenerationId ?? null,
    temperatureRowsOwnership:
      temperatureRows?.temperatureRowsOwnership ?? null,
    coverage: temperatureRows?.coverage ?? null,
    coverageFingerprint: JSON.stringify(temperatureRows?.coverage ?? null)
  };
}

export function validateSchroederNativeSurfaceTemperatureRecord(record, {
  bufferPublications = null,
  destroyMethodAuthenticatedFn = null
} = {}) {
  if (!record || record.active !== true) return false;
  const state = nativeSurfaceTemperatureLineageState(record.temperatureRows);
  const destroyAuthenticated = typeof destroyMethodAuthenticatedFn === 'function'
    ? destroyMethodAuthenticatedFn(record.temperatureRows, record.destroyMethod)
    : record.temperatureRows?.destroy === record.destroyMethod;
  const publicationMatches = bufferPublications
    ? bufferPublications.get(record.temperatureRowsBuffer) === record
    : true;
  return Boolean(
    state.temperatureRowsBuffer === record.temperatureRowsBuffer
    && state.temperatureRowsBufferByteLength
      === record.temperatureRowsBufferByteLength
    && state.temperatureRowsBufferRowCount
      === record.temperatureRowsBufferRowCount
    && state.temperatureRowsStrideFloats
      === record.temperatureRowsStrideFloats
    && state.temperatureRowsSchema === record.temperatureRowsSchema
    && state.temperatureRowsLayoutName === record.temperatureRowsLayoutName
    && state.encoding === record.encoding
    && state.semantic === record.semantic
    && state.surfaceGenerationId === record.surfaceGenerationId
    && state.volumeGenerationId === record.volumeGenerationId
    && state.temperatureRowsOwnership === record.temperatureRowsOwnership
    && state.coverage === record.coverage
    && state.coverageFingerprint === record.coverageFingerprint
    && destroyAuthenticated
    && publicationMatches
  );
}

export function nativeSurfaceTemperatureAttachmentState(surfaceDraw) {
  return {
    compactTemperatureRowsBuffer:
      surfaceDraw?.compactTemperatureRowsBuffer ?? null,
    compactTemperatureRowsBufferRetained:
      surfaceDraw?.compactTemperatureRowsBufferRetained ?? null,
    compactTemperatureRowsBufferByteLength:
      surfaceDraw?.compactTemperatureRowsBufferByteLength ?? null,
    compactTemperatureRowsBufferRowCount:
      surfaceDraw?.compactTemperatureRowsBufferRowCount ?? null,
    compactTemperatureRowsStrideFloats:
      surfaceDraw?.compactTemperatureRowsStrideFloats ?? null,
    compactTemperatureRowsSchema:
      surfaceDraw?.compactTemperatureRowsSchema ?? null,
    compactTemperatureRowsLayoutName:
      surfaceDraw?.compactTemperatureRowsLayoutName ?? null,
    compactTemperatureRowsEncoding:
      surfaceDraw?.compactTemperatureRowsEncoding ?? null,
    compactTemperatureRowsSemantic:
      surfaceDraw?.compactTemperatureRowsSemantic ?? null,
    compactTemperatureRowsSurfaceGenerationId:
      surfaceDraw?.compactTemperatureRowsSurfaceGenerationId ?? null,
    compactTemperatureRowsVolumeGenerationId:
      surfaceDraw?.compactTemperatureRowsVolumeGenerationId ?? null,
    compactTemperatureRowsCoverageSchema:
      surfaceDraw?.compactTemperatureRowsCoverageSchema ?? null,
    compactTemperatureRowsCoverageComplete:
      surfaceDraw?.compactTemperatureRowsCoverageComplete ?? null,
    compactTemperatureRowsCoverageRowCount:
      surfaceDraw?.compactTemperatureRowsCoverageRowCount ?? null,
    compactTemperatureRowsOwnership:
      surfaceDraw?.compactTemperatureRowsOwnership ?? null,
    compactTemperatureRowsAdditionalSubmitCount:
      surfaceDraw?.compactTemperatureRowsAdditionalSubmitCount ?? null
  };
}

export function nativeSurfaceTemperatureAttachmentFingerprint(state) {
  return JSON.stringify({
    ...state,
    compactTemperatureRowsBuffer: state?.compactTemperatureRowsBuffer
      ? 'exact-buffer-reference'
      : null
  });
}

export function validateSchroederNativeSurfaceTemperatureAttachmentRecord(surfaceDraw, {
  attachment = null,
  activeSurfaceAdmission = null,
  validateSurfaceDrawAdmissionFn = null,
  validateTemperatureRecordFn = null
} = {}) {
  const temperatureRecord = attachment?.temperatureRecord ?? null;
  const state = nativeSurfaceTemperatureAttachmentState(surfaceDraw);
  const coverage = temperatureRecord?.coverage ?? null;
  const drawAdmitted = typeof validateSurfaceDrawAdmissionFn === 'function'
    ? validateSurfaceDrawAdmissionFn(surfaceDraw)
    : true;
  const tempValid = typeof validateTemperatureRecordFn === 'function'
    ? validateTemperatureRecordFn(temperatureRecord)
    : validateSchroederNativeSurfaceTemperatureRecord(temperatureRecord);
  return Boolean(
    attachment
    && attachment.surfaceDraw === surfaceDraw
    && attachment.surfaceAdmission === activeSurfaceAdmission
    && drawAdmitted
    && tempValid
    && attachment.temperatureRecord.descriptor
      === attachment.surfaceAdmission.descriptor
    && attachment.temperatureRecord.rawExecution
      === attachment.surfaceAdmission.rawExecution
    && attachment.temperatureRecord.sourceFamily
      === attachment.surfaceAdmission.sourceFamily
    && attachment.temperatureRecord.translation
      === attachment.surfaceAdmission.translation
    && attachment.surfaceAdmission.translation?.nativeSurfaceTemperatureRows
      === attachment.temperatureRecord.temperatureRows
    && state.compactTemperatureRowsBuffer
      === temperatureRecord.temperatureRowsBuffer
    && state.compactTemperatureRowsBufferRetained === true
    && state.compactTemperatureRowsBufferByteLength
      === temperatureRecord.temperatureRowsBufferByteLength
    && state.compactTemperatureRowsBufferRowCount
      === temperatureRecord.temperatureRowsBufferRowCount
    && state.compactTemperatureRowsStrideFloats
      === temperatureRecord.temperatureRowsStrideFloats
    && state.compactTemperatureRowsSchema
      === temperatureRecord.temperatureRowsSchema
    && state.compactTemperatureRowsLayoutName
      === temperatureRecord.temperatureRowsLayoutName
    && state.compactTemperatureRowsEncoding === temperatureRecord.encoding
    && state.compactTemperatureRowsSemantic === temperatureRecord.semantic
    && state.compactTemperatureRowsSurfaceGenerationId
      === temperatureRecord.surfaceGenerationId
    && state.compactTemperatureRowsVolumeGenerationId
      === temperatureRecord.volumeGenerationId
    && state.compactTemperatureRowsCoverageSchema
      === (coverage?.schema ?? null)
    && state.compactTemperatureRowsCoverageComplete
      === (coverage?.complete === true)
    && state.compactTemperatureRowsCoverageRowCount
      === (coverage?.rowCount ?? 0)
    && state.compactTemperatureRowsOwnership
      === temperatureRecord.temperatureRowsOwnership
    && state.compactTemperatureRowsAdditionalSubmitCount
      === attachment.additionalSubmitCount
    && nativeSurfaceTemperatureAttachmentFingerprint(state)
      === attachment.stateFingerprint
  );
}

export function sphResidentSurfaceRefractionBackfaceCacheHit(bridge, {
  drawState,
  refractiveDraws = [],
  additionalRefractiveDraws = [],
  viewProjection
} = {}) {
  if (
    !bridge?.refractionBackfaceCacheValid
    || bridge.refractionBackfaceCacheSurfaceInputBuffer !== drawState?.surfaceInputBuffer
    || bridge.refractionBackfaceCacheDrawIndirectRowsBuffer !== drawState?.drawIndirectRowsBuffer
    || bridge.refractionBackfaceCacheSurfaceGenerationId
      !== (drawState?.surfaceDrawExecution?.compactPositionRowsSurfaceGenerationId ?? null)
  ) {
    return false;
  }
  const cachedPrimaryOffsets = bridge.refractionBackfaceCachePrimaryIndirectOffsets;
  if (!Array.isArray(cachedPrimaryOffsets) || cachedPrimaryOffsets.length !== refractiveDraws.length) {
    return false;
  }
  for (let index = 0; index < refractiveDraws.length; index += 1) {
    if (cachedPrimaryOffsets[index] !== refractiveDraws[index].indirectOffsetBytes) return false;
  }
  const cachedAdditional = bridge.refractionBackfaceCacheAdditionalDraws;
  if (!Array.isArray(cachedAdditional) || cachedAdditional.length !== additionalRefractiveDraws.length) {
    return false;
  }
  for (let index = 0; index < additionalRefractiveDraws.length; index += 1) {
    const cached = cachedAdditional[index];
    const currentDraw = additionalRefractiveDraws[index];
    if (
      cached.surfaceKey !== currentDraw.surfaceKey
      || cached.surfaceInputBuffer !== currentDraw.surfaceInputBuffer
      || cached.surfaceGenerationId !== currentDraw.surfaceGenerationId
      || cached.drawIndirectRowsBuffer !== currentDraw.drawIndirectRowsBuffer
    ) {
      return false;
    }
  }
  const current = viewProjection?.elements ?? (ArrayBuffer.isView(viewProjection) || Array.isArray(viewProjection) ? viewProjection : null);
  const cached = bridge.refractionBackfaceCacheViewProjection;
  if (!current || !(cached instanceof Float32Array) || cached.length !== 16) return false;
  for (let index = 0; index < 16; index += 1) {
    // Ignore sub-pixel OrbitControls damping noise; a larger camera change
    // invalidates the cached rear surface on the next frame.
    if (Math.abs(Number(cached[index]) - Number(current[index])) > 1e-6) return false;
  }
  return true;
}

export function resolveSphNativeWebGpuSurfaceVisibleConsumerCapability({
  bridge = null,
  surfaceDraw = null,
  rendererCapability = null,
  pixelValidationStatus = null,
  pixelValidationReason = null,
  sceneRendererBackend = null,
  deviceMapSmoke = null,
  deviceTextureReadbackSmoke = null
} = {}) {
  return {
    ...rendererCapability,
    status: surfaceDraw?.renderBridgeCapabilityStatus
      ?? rendererCapability?.status
      ?? 'native-webgpu-surface-consumer-supported',
    reason: surfaceDraw?.renderBridgeCapabilityReason
      ?? rendererCapability?.reason
      ?? null,
    rendererBackend: surfaceDraw?.renderBridgeRendererBackend
      ?? rendererCapability?.rendererBackend
      ?? sceneRendererBackend
      ?? null,
    visibleNoReadbackSupported: true,
    nativeSurfaceConsumerSupported: true,
    nativeSurfaceConsumerRuntimeValidated: true,
    nativeSurfaceConsumerPixelValidationStatus:
      pixelValidationStatus
      ?? bridge?.pixelValidationStatus
      ?? bridge?.nativeWebGpuSurfaceConsumerPixelValidationStatus
      ?? surfaceDraw?.renderBridgeNativeWebGpuSurfaceConsumerPixelValidationStatus
      ?? rendererCapability?.nativeSurfaceConsumerPixelValidationStatus
      ?? 'not-run',
    nativeSurfaceConsumerPixelValidationReason:
      pixelValidationReason
      ?? bridge?.pixelValidationReason
      ?? bridge?.nativeWebGpuSurfaceConsumerPixelValidationReason
      ?? surfaceDraw?.renderBridgePixelValidationReason
      ?? rendererCapability?.nativeSurfaceConsumerPixelValidationReason
      ?? null,
    nativeSurfaceConsumerPixelValidationSource:
      bridge?.pixelValidationSource
      ?? surfaceDraw?.renderBridgePixelValidationSource
      ?? rendererCapability?.nativeSurfaceConsumerPixelValidationSource
      ?? null,
    nativeSurfaceConsumerPixelValidationNonzeroPixelCount:
      bridge?.pixelValidationNonzeroPixelCount
      ?? surfaceDraw?.renderBridgePixelValidationNonzeroPixelCount
      ?? rendererCapability?.nativeSurfaceConsumerPixelValidationNonzeroPixelCount
      ?? null,
    nativeSurfaceConsumerPixelValidationResourceGeneration:
      bridge?.pixelValidationResourceGeneration
      ?? surfaceDraw?.renderBridgePixelValidationResourceGeneration
      ?? rendererCapability?.nativeSurfaceConsumerPixelValidationResourceGeneration
      ?? null,
    nativeSurfaceConsumerReadbackSmokeValidationStatus:
      bridge?.readbackSmokeValidationStatus
      ?? surfaceDraw?.renderBridgeReadbackSmokeValidationStatus
      ?? rendererCapability?.nativeSurfaceConsumerReadbackSmokeValidationStatus
      ?? null,
    nativeSurfaceConsumerReadbackSmokeValidationReason:
      bridge?.readbackSmokeValidationReason
      ?? surfaceDraw?.renderBridgeReadbackSmokeValidationReason
      ?? rendererCapability?.nativeSurfaceConsumerReadbackSmokeValidationReason
      ?? null,
    nativeSurfaceConsumerOffscreenValidationStatus:
      bridge?.offscreenValidationStatus
      ?? surfaceDraw?.renderBridgeOffscreenValidationStatus
      ?? rendererCapability?.nativeSurfaceConsumerOffscreenValidationStatus
      ?? null,
    nativeSurfaceConsumerOffscreenValidationReason:
      bridge?.offscreenValidationReason
      ?? surfaceDraw?.renderBridgeOffscreenValidationReason
      ?? rendererCapability?.nativeSurfaceConsumerOffscreenValidationReason
      ?? null,
    nativeSurfaceConsumerOffscreenValidationNonzeroPixelCount:
      bridge?.offscreenValidationNonzeroPixelCount
      ?? surfaceDraw?.renderBridgeOffscreenValidationNonzeroPixelCount
      ?? rendererCapability?.nativeSurfaceConsumerOffscreenValidationNonzeroPixelCount
      ?? null,
    nativeSurfaceConsumerOffscreenValidationResourceGeneration:
      bridge?.offscreenValidationResourceGeneration
      ?? surfaceDraw?.renderBridgeOffscreenValidationResourceGeneration
      ?? rendererCapability?.nativeSurfaceConsumerOffscreenValidationResourceGeneration
      ?? null,
    nativeSurfaceConsumerCandidateForegroundProofKind:
      bridge?.nativeSurfaceCandidateForegroundProofKind
      ?? surfaceDraw?.renderBridgeCandidateForegroundProofKind
      ?? rendererCapability
        ?.nativeSurfaceConsumerCandidateForegroundProofKind
      ?? null,
    nativeSurfaceConsumerCandidateForegroundValidationStatus:
      bridge?.nativeSurfaceCandidateForegroundValidationStatus
      ?? rendererCapability
        ?.nativeSurfaceConsumerCandidateForegroundValidationStatus
      ?? null,
    nativeSurfaceConsumerCandidateForegroundGpuFenceSatisfied:
      bridge?.nativeSurfaceCandidateForegroundGpuFenceSatisfied
      ?? surfaceDraw?.renderBridgeCandidateForegroundGpuFenceSatisfied
      ?? rendererCapability
        ?.nativeSurfaceConsumerCandidateForegroundGpuFenceSatisfied
      ?? null,
    nativeSurfaceConsumerCandidateForegroundSameQueueSubmissionBoundary:
      bridge?.nativeSurfaceCandidateForegroundSameQueueSubmissionBoundary
      ?? surfaceDraw
        ?.renderBridgeCandidateForegroundSameQueueSubmissionBoundary
      ?? rendererCapability
        ?.nativeSurfaceConsumerCandidateForegroundSameQueueSubmissionBoundary
      ?? null,
    nativeSurfaceConsumerCandidateForegroundSubmittedDrawCount:
      bridge?.nativeSurfaceCandidateForegroundSubmittedDrawCount
      ?? surfaceDraw?.renderBridgeCandidateForegroundSubmittedDrawCount
      ?? rendererCapability
        ?.nativeSurfaceConsumerCandidateForegroundSubmittedDrawCount
      ?? null,
    nativeSurfaceConsumerCandidateForegroundResourceGeneration:
      bridge?.nativeSurfaceCandidateForegroundResourceGeneration
      ?? surfaceDraw?.renderBridgeCandidateForegroundResourceGeneration
      ?? rendererCapability
        ?.nativeSurfaceConsumerCandidateForegroundResourceGeneration
      ?? null,
    nativeSurfaceConsumerCandidateSchroederProxySubmission:
      bridge?.nativeSurfaceCandidateSchroederProxySubmission
      ?? rendererCapability
        ?.nativeSurfaceConsumerCandidateSchroederProxySubmission
      ?? null,
    nativeSurfaceConsumerActiveResourceGeneration:
      bridge?.activeSurfaceResourceOwner?.generation
      ?? bridge?.nativeSurfaceResourceGeneration
      ?? surfaceDraw?.renderBridgeNativeSurfaceResourceGeneration
      ?? surfaceDraw?.nativeSurfaceResourceGeneration
      ?? rendererCapability?.nativeSurfaceConsumerActiveResourceGeneration
      ?? null,
    nativeSurfaceConsumerDeviceMapSmokeStatus:
      deviceMapSmoke?.status
      ?? rendererCapability?.nativeSurfaceConsumerDeviceMapSmokeStatus
      ?? null,
    nativeSurfaceConsumerDeviceTextureReadbackSmokeStatus:
      deviceTextureReadbackSmoke?.status
      ?? rendererCapability?.nativeSurfaceConsumerDeviceTextureReadbackSmokeStatus
      ?? null,
    nativeSurfaceConsumerDeviceTextureReadbackSmokeReason:
      deviceTextureReadbackSmoke?.reason
      ?? rendererCapability?.nativeSurfaceConsumerDeviceTextureReadbackSmokeReason
      ?? null,
    nativeSurfaceConsumerRenderedFrameCount:
      bridge?.frameCount
      ?? surfaceDraw?.renderBridgeFrameCount
      ?? rendererCapability?.nativeSurfaceConsumerRenderedFrameCount
      ?? 0
  };
}

export function stagedSphNativeSurfaceCandidateDrawPlan(bridge, {
  residentSurfaceDrawOrderFn,
  residentSurfaceDrawPipelineKeyFn
} = {}) {
  const drawState = bridge?.drawState || null;
  const additionalSurfaceDraws = Array.isArray(drawState?.additionalSurfaceDraws)
    ? drawState.additionalSurfaceDraws
    : [];
  const drawOrder = Array.isArray(drawState?.drawOrder) && drawState.drawOrder.length
    ? drawState.drawOrder
    : (typeof residentSurfaceDrawOrderFn === 'function'
      ? residentSurfaceDrawOrderFn(
          Array.from(
            { length: Math.max(0, Math.round(Number(drawState?.surfaceCount) || 0)) },
            (_, surfaceIndex) => ({ surfaceIndex })
          ),
          { indirectStrideBytes: drawState?.indirectStrideBytes }
        )
      : []);
  const pipelineKey = typeof residentSurfaceDrawPipelineKeyFn === 'function'
    ? residentSurfaceDrawPipelineKeyFn
    : ((draw) => draw?.pipelineKey ?? 'opaque-depth-write');
  return {
    drawState,
    drawOrder,
    additionalSurfaceDraws,
    opaqueDraws: drawOrder.filter(
      (draw) => pipelineKey(draw) === 'opaque-depth-write'
    ),
    refractiveDraws: drawOrder.filter(
      (draw) => pipelineKey(draw) === 'refractive-depth-write'
    ),
    vaporDraws: drawOrder.filter(
      (draw) => pipelineKey(draw) === 'vapor-alpha-blend'
    ),
    additionalOpaqueDraws: additionalSurfaceDraws.filter(
      (draw) => pipelineKey(draw) === 'opaque-depth-write'
    ),
    additionalRefractiveDraws: additionalSurfaceDraws.filter(
      (draw) => pipelineKey(draw) === 'refractive-depth-write'
    ),
    additionalVaporDraws: additionalSurfaceDraws.filter(
      (draw) => pipelineKey(draw) === 'vapor-alpha-blend'
    )
  };
}

export function buildStagedSphNativeSurfaceCandidateValidationResult({
  status,
  reason = null,
  candidateGeneration,
  serial,
  startedAtMs,
  drawCount = 0,
  foregroundProofKind = null,
  gpuFenceSatisfied = false,
  sameQueueSubmissionBoundary = false,
  queueCompletionFenceRequested = false,
  hostQueueFenceCount = 0,
  gpuCompletionClaimed = false,
  submittedDrawCount = 0,
  changedPixelCount = null,
  nonzeroPixelCount = 0,
  pixelCount = 0,
  sample = null,
  validationTransaction = null,
  timing = null,
  snapshotTimingFn = null,
  width = DEFAULT_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_SIZE_PX,
  height = DEFAULT_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_SIZE_PX,
  nowMsFn = defaultNowMs
} = {}) {
  return {
    schema:
      'peercompute.ulg.sph-staged-native-surface-foreground-validation.v0',
    status,
    reason,
    resourceGeneration: candidateGeneration,
    serial,
    drawCount,
    foregroundProofKind,
    gpuFenceSatisfied: gpuFenceSatisfied === true,
    sameQueueSubmissionBoundary: sameQueueSubmissionBoundary === true,
    queueCompletionFenceRequested:
      queueCompletionFenceRequested === true,
    hostQueueFenceCount: Math.max(
      0,
      Math.round(Number(hostQueueFenceCount) || 0)
    ),
    gpuCompletionClaimed: gpuCompletionClaimed === true,
    submittedDrawCount: Math.max(
      0,
      Math.round(Number(submittedDrawCount) || 0)
    ),
    changedPixelCount: changedPixelCount != null
      && Number.isFinite(Number(changedPixelCount))
      ? Math.max(0, Math.round(Number(changedPixelCount)))
      : null,
    nonzeroPixelCount,
    pixelCount,
    sample: Array.isArray(sample) ? [...sample] : null,
    validationTransaction,
    timing: typeof snapshotTimingFn === 'function'
      ? snapshotTimingFn(timing, { status, startedAtMs })
      : timing,
    width,
    height,
    elapsedMs: Math.max(0, nowMsFn() - startedAtMs),
    visibleCanvasTouched: false,
    currentTextureRequested: false,
    candidateLocal: true,
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
}

export function sphNativeSurfaceCandidateCommandFamilyKey({
  bridge = null,
  plan = null,
  targets = null,
  diagnosticPixelProofEnabled = false
} = {}) {
  const drawState = plan?.drawState ?? bridge?.drawState ?? null;
  const proxyPlan = bridge?.nativeSurfaceCandidateSchroederProxyPlan ?? null;
  return [
    'peercompute.ulg.sph-native-surface-command-family.v0',
    bridge?.rendererBridge ?? 'missing-bridge',
    bridge?.format ?? 'missing-format',
    bridge?.configuredFormat ?? 'missing-configured-format',
    targets?.format ?? 'missing-target-format',
    targets?.width ?? 0,
    targets?.height ?? 0,
    drawState?.surfaceInputLayout ?? 'missing-input-layout',
    drawState?.directCompactPositionDraw === true ? 1 : 0,
    drawState?.compactPositionDrawState?.strideFloats ?? 0,
    plan?.opaqueDraws?.length ?? 0,
    plan?.refractiveDraws?.length ?? 0,
    plan?.vaporDraws?.length ?? 0,
    plan?.additionalOpaqueDraws?.length ?? 0,
    plan?.additionalRefractiveDraws?.length ?? 0,
    plan?.additionalVaporDraws?.length ?? 0,
    bridge?.backgroundImageRenderer ? 1 : 0,
    bridge?.envMapTexture ? 1 : 0,
    bridge?.boxWireframe ? 1 : 0,
    proxyPlan?.proxyRequired === true ? 1 : 0,
    proxyPlan?.drawCommandCount ?? 0,
    diagnosticPixelProofEnabled ? 1 : 0
  ].join('|');
}

export function applySphNativeWebGpuSurfaceConsumerCandidateForegroundProof(
  bridge,
  {
    status = 'not-run',
    reason = null,
    foregroundProofKind = null,
    gpuFenceSatisfied = false,
    sameQueueSubmissionBoundary = false,
    submittedDrawCount = 0,
    resourceGeneration = null
  } = {},
  {
    bridgeMode = DEFAULT_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
    nativeConsumer = null,
    sceneUserData = null,
    residentSurfaceDraw = null,
    residentRenderState = null,
    nowMsFn = defaultNowMs
  } = {}
) {
  if (!bridge || bridge.rendererBridge !== bridgeMode) {
    return null;
  }
  const normalizedStatus = String(status || 'not-run');
  const normalizedSubmittedDrawCount = Math.max(
    0,
    Math.round(Number(submittedDrawCount) || 0)
  );
  const normalizedResourceGeneration = Number.isFinite(
    Number(resourceGeneration)
  )
    ? Math.max(0, Math.round(Number(resourceGeneration)))
    : null;
  bridge.nativeSurfaceCandidateForegroundValidationStatus =
    normalizedStatus;
  bridge.nativeSurfaceCandidateForegroundValidationReason = reason;
  bridge.nativeSurfaceCandidateForegroundProofKind =
    foregroundProofKind;
  bridge.nativeSurfaceCandidateForegroundGpuFenceSatisfied =
    gpuFenceSatisfied === true;
  bridge.nativeSurfaceCandidateForegroundSameQueueSubmissionBoundary =
    sameQueueSubmissionBoundary === true;
  bridge.nativeSurfaceCandidateForegroundSubmittedDrawCount =
    normalizedSubmittedDrawCount;
  bridge.nativeSurfaceCandidateForegroundResourceGeneration =
    normalizedResourceGeneration;

  if (nativeConsumer) {
    nativeConsumer.candidateForegroundValidationStatus =
      normalizedStatus;
    nativeConsumer.candidateForegroundValidationReason = reason;
    nativeConsumer.candidateForegroundProofKind = foregroundProofKind;
    nativeConsumer.candidateForegroundGpuFenceSatisfied =
      gpuFenceSatisfied === true;
    nativeConsumer.candidateForegroundSameQueueSubmissionBoundary =
      sameQueueSubmissionBoundary === true;
    nativeConsumer.candidateForegroundSubmittedDrawCount =
      normalizedSubmittedDrawCount;
    nativeConsumer.candidateForegroundResourceGeneration =
      normalizedResourceGeneration;
    nativeConsumer.nativeSurfaceConsumerCandidateForegroundProofKind =
      foregroundProofKind;
    nativeConsumer
      .nativeSurfaceConsumerCandidateForegroundGpuFenceSatisfied =
        gpuFenceSatisfied === true;
    nativeConsumer
      .nativeSurfaceConsumerCandidateForegroundSameQueueSubmissionBoundary =
        sameQueueSubmissionBoundary === true;
    nativeConsumer
      .nativeSurfaceConsumerCandidateForegroundSubmittedDrawCount =
        normalizedSubmittedDrawCount;
    nativeConsumer
      .nativeSurfaceConsumerCandidateForegroundResourceGeneration =
        normalizedResourceGeneration;
    nativeConsumer.updatedAtMs = nowMsFn();
    if (sceneUserData) {
      sceneUserData.sphNativeWebGpuSurfaceConsumer = nativeConsumer;
    }
  }

  if (residentSurfaceDraw) {
    residentSurfaceDraw.renderBridgeCandidateForegroundValidationStatus =
      normalizedStatus;
    residentSurfaceDraw.renderBridgeCandidateForegroundValidationReason =
      reason;
    residentSurfaceDraw.renderBridgeCandidateForegroundProofKind =
      foregroundProofKind;
    residentSurfaceDraw
      .renderBridgeCandidateForegroundGpuFenceSatisfied =
        gpuFenceSatisfied === true;
    residentSurfaceDraw
      .renderBridgeCandidateForegroundSameQueueSubmissionBoundary =
        sameQueueSubmissionBoundary === true;
    residentSurfaceDraw
      .renderBridgeCandidateForegroundSubmittedDrawCount =
        normalizedSubmittedDrawCount;
    residentSurfaceDraw
      .renderBridgeCandidateForegroundResourceGeneration =
        normalizedResourceGeneration;
  }

  if (residentRenderState) {
    residentRenderState
      .surfaceDrawRenderBridgeCandidateForegroundValidationStatus =
        normalizedStatus;
    residentRenderState
      .surfaceDrawRenderBridgeCandidateForegroundValidationReason =
        reason;
    residentRenderState
      .surfaceDrawRenderBridgeCandidateForegroundProofKind =
        foregroundProofKind;
    residentRenderState
      .surfaceDrawRenderBridgeCandidateForegroundGpuFenceSatisfied =
        gpuFenceSatisfied === true;
    residentRenderState
      .surfaceDrawRenderBridgeCandidateForegroundSameQueueSubmissionBoundary =
        sameQueueSubmissionBoundary === true;
    residentRenderState
      .surfaceDrawRenderBridgeCandidateForegroundSubmittedDrawCount =
        normalizedSubmittedDrawCount;
    residentRenderState
      .surfaceDrawRenderBridgeCandidateForegroundResourceGeneration =
        normalizedResourceGeneration;
  }
  return {
    status: normalizedStatus,
    reason,
    foregroundProofKind,
    gpuFenceSatisfied: gpuFenceSatisfied === true,
    sameQueueSubmissionBoundary:
      sameQueueSubmissionBoundary === true,
    submittedDrawCount: normalizedSubmittedDrawCount,
    resourceGeneration: normalizedResourceGeneration
  };
}

export function applySphNativeWebGpuSurfaceConsumerOffscreenValidation(
  bridge,
  {
    status = 'not-run',
    reason = null,
    sample = null,
    nonzeroPixelCount = null,
    pixelCount = null,
    width = null,
    height = null,
    resourceGeneration = null
  } = {},
  {
    bridgeMode = DEFAULT_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
    nativeConsumer = null,
    sceneUserData = null,
    residentSurfaceDraw = null,
    residentRenderState = null,
    nowMsFn = defaultNowMs
  } = {}
) {
  if (!bridge || bridge.rendererBridge !== bridgeMode) return false;
  const normalizedStatus = String(status || 'not-run');
  const normalizedSample = Array.isArray(sample) ? [...sample] : null;
  bridge.offscreenValidationStatus = normalizedStatus;
  bridge.nativeWebGpuSurfaceConsumerOffscreenValidationStatus = normalizedStatus;
  bridge.offscreenValidationReason = reason;
  bridge.nativeWebGpuSurfaceConsumerOffscreenValidationReason = reason;
  bridge.offscreenValidationSample = normalizedSample;
  bridge.offscreenValidationNonzeroPixelCount = nonzeroPixelCount;
  bridge.offscreenValidationPixelCount = pixelCount;
  bridge.offscreenValidationResourceGeneration = Number.isFinite(Number(resourceGeneration))
    ? Math.max(0, Math.round(Number(resourceGeneration)))
    : null;
  bridge.offscreenValidationWidth = width ?? bridge.offscreenValidationWidth ?? null;
  bridge.offscreenValidationHeight = height ?? bridge.offscreenValidationHeight ?? null;

  if (nativeConsumer) {
    nativeConsumer.offscreenValidationStatus = normalizedStatus;
    nativeConsumer.offscreenValidationReason = reason;
    nativeConsumer.offscreenValidationSample = normalizedSample;
    nativeConsumer.offscreenValidationNonzeroPixelCount = nonzeroPixelCount;
    nativeConsumer.offscreenValidationPixelCount = pixelCount;
    nativeConsumer.offscreenValidationResourceGeneration =
      bridge.offscreenValidationResourceGeneration;
    nativeConsumer.offscreenValidationWidth = bridge.offscreenValidationWidth ?? null;
    nativeConsumer.offscreenValidationHeight = bridge.offscreenValidationHeight ?? null;
    nativeConsumer.updatedAtMs = nowMsFn();
    if (sceneUserData) {
      sceneUserData.sphNativeWebGpuSurfaceConsumer = nativeConsumer;
    }
  }

  if (residentSurfaceDraw) {
    residentSurfaceDraw.renderBridgeOffscreenValidationStatus = normalizedStatus;
    residentSurfaceDraw.renderBridgeNativeWebGpuSurfaceConsumerOffscreenValidationStatus =
      normalizedStatus;
    residentSurfaceDraw.renderBridgeOffscreenValidationReason = reason;
    residentSurfaceDraw.renderBridgeOffscreenValidationSample = normalizedSample;
    residentSurfaceDraw.renderBridgeOffscreenValidationNonzeroPixelCount = nonzeroPixelCount;
    residentSurfaceDraw.renderBridgeOffscreenValidationPixelCount = pixelCount;
    residentSurfaceDraw.renderBridgeOffscreenValidationResourceGeneration =
      bridge.offscreenValidationResourceGeneration;
    residentSurfaceDraw.renderBridgeOffscreenValidationWidth = bridge.offscreenValidationWidth ?? null;
    residentSurfaceDraw.renderBridgeOffscreenValidationHeight = bridge.offscreenValidationHeight ?? null;
    residentSurfaceDraw.renderBridgeOffscreenValidationAttemptCount =
      bridge.offscreenValidationAttemptCount ?? null;
  }

  if (residentRenderState) {
    residentRenderState.surfaceDrawRenderBridgeOffscreenValidationStatus = normalizedStatus;
    residentRenderState.surfaceDrawRenderBridgeNativeWebGpuSurfaceConsumerOffscreenValidationStatus =
      normalizedStatus;
    residentRenderState.surfaceDrawRenderBridgeOffscreenValidationReason = reason;
    residentRenderState.surfaceDrawRenderBridgeOffscreenValidationSample = normalizedSample;
    residentRenderState.surfaceDrawRenderBridgeOffscreenValidationNonzeroPixelCount = nonzeroPixelCount;
    residentRenderState.surfaceDrawRenderBridgeOffscreenValidationPixelCount = pixelCount;
    residentRenderState.surfaceDrawRenderBridgeOffscreenValidationResourceGeneration =
      bridge.offscreenValidationResourceGeneration;
    residentRenderState.surfaceDrawRenderBridgeOffscreenValidationWidth =
      bridge.offscreenValidationWidth ?? null;
    residentRenderState.surfaceDrawRenderBridgeOffscreenValidationHeight =
      bridge.offscreenValidationHeight ?? null;
    residentRenderState.surfaceDrawRenderBridgeOffscreenValidationAttemptCount =
      bridge.offscreenValidationAttemptCount ?? null;
  }
  return true;
}

export function nativeSurfaceCompletionHandoffExactInteger(value) {
  return typeof value === 'number'
    && Number.isSafeInteger(value)
    && value >= 0
    ? value
    : null;
}

export function nativeSurfaceCompletionHandoffMatches(expected, actual) {
  return expected == null || expected === actual;
}

export function buildSphNativeSurfaceCandidateValidationSchedulerPublicState(
  state,
  {
    terminalRequest = null,
    terminalResult = null,
    terminalFailure = null,
    completionHandoffs = null,
    nowMsFn = defaultNowMs
  } = {}
) {
  if (!state) return null;
  const latestEntry = completionHandoffs?.get?.(state.latestToken) || null;
  const latestReceipt = latestEntry?.receipt || null;
  const receiptMatchesLatest = latestReceipt?.requestToken === state.latestToken
    && latestReceipt?.lifecycleGeneration === state.lifecycleGeneration;
  const terminalRequestToken = nativeSurfaceCompletionHandoffExactInteger(
    terminalRequest?.token
  );
  const terminalLifecycleGeneration = nativeSurfaceCompletionHandoffExactInteger(
    terminalRequest?.lifecycleGeneration
  );
  const terminalEntry = terminalRequestToken == null
    ? null
    : (completionHandoffs?.get?.(terminalRequestToken) || null);
  const terminalReceipt = terminalEntry?.receipt || null;
  const terminalReceiptMatchesRequest = Boolean(
    terminalRequestToken != null
    && terminalLifecycleGeneration != null
    && terminalReceipt?.requestToken === terminalRequestToken
    && terminalReceipt?.lifecycleGeneration === terminalLifecycleGeneration
  );
  const terminalIsCurrentLatest = Boolean(
    terminalReceiptMatchesRequest
    && terminalRequestToken === state.latestToken
    && terminalLifecycleGeneration === state.lifecycleGeneration
  );
  return {
    ...state,
    latestCandidateRequestToken: receiptMatchesLatest
      ? latestReceipt.requestToken
      : null,
    latestCandidateGeneration: receiptMatchesLatest
      ? latestReceipt.candidateGeneration
      : null,
    latestCandidateLifecycleGeneration: receiptMatchesLatest
      ? latestReceipt.lifecycleGeneration
      : null,
    latestCandidateSourceResidentExecutionGeneration: receiptMatchesLatest
      ? latestReceipt.sourceResidentExecutionGeneration
      : null,
    latestCandidateSourceResidentStepsSignature: receiptMatchesLatest
      ? latestReceipt.sourceResidentStepsSignature
      : null,
    latestCandidateSourceResidentStepSignature: receiptMatchesLatest
      ? latestReceipt.sourceResidentStepSignature
      : null,
    latestCandidateSourceResidentExecutionGenerationMatchesCurrent:
      receiptMatchesLatest
        ? latestReceipt.sourceResidentExecutionGenerationMatchesCurrent === true
        : false,
    latestCandidateCompletionSettled: receiptMatchesLatest
      ? latestEntry?.settled === true
      : false,
    terminalStatus: terminalResult?.status ?? null,
    terminalReason: terminalResult?.reason ?? null,
    terminalFailureCode: terminalFailure?.failureCode ?? null,
    terminalFailureChangedKey: terminalFailure?.changedKey ?? null,
    terminalFailureCameraOnly: terminalFailure?.cameraOnly === true,
    terminalRequestToken: terminalReceiptMatchesRequest
      ? terminalReceipt.requestToken
      : null,
    terminalCandidateGeneration: terminalReceiptMatchesRequest
      ? terminalReceipt.candidateGeneration
      : null,
    terminalLifecycleGeneration: terminalReceiptMatchesRequest
      ? terminalReceipt.lifecycleGeneration
      : null,
    terminalSourceResidentExecutionGeneration: terminalReceiptMatchesRequest
      ? terminalReceipt.sourceResidentExecutionGeneration
      : null,
    terminalSourceResidentStepsSignature: terminalReceiptMatchesRequest
      ? terminalReceipt.sourceResidentStepsSignature
      : null,
    terminalSourceResidentStepSignature: terminalReceiptMatchesRequest
      ? terminalReceipt.sourceResidentStepSignature
      : null,
    terminalSourceResidentExecutionGenerationMatchesCurrent:
      terminalReceiptMatchesRequest
        ? terminalReceipt.sourceResidentExecutionGenerationMatchesCurrent === true
        : false,
    terminalReceiptMatchesRequest,
    terminalIsCurrentLatest,
    updatedAtMs: nowMsFn()
  };
}

export function lookupSphNativeSurfaceCandidateValidationCompletion({
  completionHandoffs = null,
  sceneLifecycleGeneration = null,
  requestToken = null,
  lifecycleGeneration = null,
  candidateGeneration = null,
  sourceResidentExecutionGeneration = null,
  sourceResidentStepsSignature = null,
  sourceResidentStepSignature = null
} = {}) {
  const normalizedRequestToken = nativeSurfaceCompletionHandoffExactInteger(
    requestToken
  );
  const normalizedLifecycleGeneration = nativeSurfaceCompletionHandoffExactInteger(
    lifecycleGeneration
  );
  const normalizedCandidateGeneration = nativeSurfaceCompletionHandoffExactInteger(
    candidateGeneration
  );
  if (
    normalizedRequestToken == null
    || normalizedLifecycleGeneration == null
    || normalizedCandidateGeneration == null
  ) {
    return null;
  }
  const entry = completionHandoffs?.get?.(normalizedRequestToken);
  const receipt = entry?.receipt || null;
  if (
    !receipt
    || receipt.lifecycleGeneration !== normalizedLifecycleGeneration
    || receipt.candidateGeneration !== normalizedCandidateGeneration
    || receipt.sceneLifecycleGeneration !== sceneLifecycleGeneration
    || !nativeSurfaceCompletionHandoffMatches(
      sourceResidentExecutionGeneration,
      receipt.sourceResidentExecutionGeneration
    )
    || !nativeSurfaceCompletionHandoffMatches(
      sourceResidentStepsSignature,
      receipt.sourceResidentStepsSignature
    )
    || !nativeSurfaceCompletionHandoffMatches(
      sourceResidentStepSignature,
      receipt.sourceResidentStepSignature
    )
  ) {
    return null;
  }
  return Object.freeze({
    ...receipt,
    status: entry.settled
      ? 'native-surface-candidate-completion-handoff-settled'
      : 'native-surface-candidate-completion-handoff-pending',
    completion: entry.completion
  });
}

export function evaluateSphNativeSurfaceCandidatePublicationAdmission(
  item,
  schedulerContext,
  {
    running = true,
    originatingRenderTransactionCurrent = false,
    originatingTransactionSupersededReason = 'originating resident render transaction was superseded',
    sceneLifecycleGeneration = null,
    residentNativeSurfaceResourceGeneration = null,
    stagedResidentDrawRecord = null,
    stagedRenderBridgeRecord = null,
    deviceKnownLost = false,
    currentPublishedSurfaceDraw = null,
    currentPublishedRenderBridge = null,
    mlsMpmResidentSteps = null,
    mlsMpmResidentStep = null,
    mlsMpmResidentExecutionGeneration = null,
    mlsMpmResidentStepsSignature = null,
    mlsMpmResidentStepSignature = null,
    sphGpuParticleUpload = null,
    mlsMpmGpuParticleUpload = null,
    sphGpuParticleState = null,
    workerOffscreenPresentationBridge = null,
    resolveWorkerLaneSourceFn = null,
    resolveFinalContinuationFn = null
  } = {}
) {
  const preparation = item?.preparation || null;
  const record = preparation?.record || null;
  const bridge = preparation?.renderBridgeCandidate || null;
  const lineage = item?.lineage || null;
  const currentWorkerLaneNativeSurfacePresentationAdmission =
    typeof resolveWorkerLaneSourceFn === 'function'
      ? resolveWorkerLaneSourceFn({
          residentSteps: mlsMpmResidentSteps,
          source: lineage?.workerLaneNativeSurfacePresentationSource ?? null
        })
      : { ready: false, source: null };
  const currentWorkerLaneNativeSurfacePresentationSource =
    currentWorkerLaneNativeSurfacePresentationAdmission.ready === true
      ? currentWorkerLaneNativeSurfacePresentationAdmission.source
      : null;
  const currentFinalStep = mlsMpmResidentSteps?.finalStep
    || mlsMpmResidentStep
    || null;
  const currentFinalStepSignature =
    resolveNativeSurfaceResidentStepSignature({
      finalStep: currentFinalStep,
      standaloneStepSignature: mlsMpmResidentStepSignature
    });
  const currentRenderContinuation = typeof resolveFinalContinuationFn === 'function'
    ? resolveFinalContinuationFn({
        sourceStep: currentFinalStep,
        residentExecution: mlsMpmResidentSteps
      })
    : { exists: false, uploads: null };
  const currentNextParticleUploads = currentRenderContinuation.exists
    ? currentRenderContinuation.uploads
    : (
      currentWorkerLaneNativeSurfacePresentationSource
        ? {
            sphParticleUpload:
              currentWorkerLaneNativeSurfacePresentationSource.sphParticleUpload,
            mlsMpmParticleUpload:
              currentWorkerLaneNativeSurfacePresentationSource.mlsMpmParticleUpload
          }
        : mlsMpmResidentSteps?.nextParticleUploads
      || currentFinalStep?.nextParticleUploads
      || null
    );
  const currentNextSphUpload =
    currentNextParticleUploads?.sphParticleUpload
    || sphGpuParticleUpload
    || null;
  const currentNextMlsMpmUpload =
    currentNextParticleUploads?.mlsMpmParticleUpload
    || mlsMpmGpuParticleUpload
    || null;
  const currentNextSphParticleState =
    currentWorkerLaneNativeSurfacePresentationSource?.sphParticleState
    || mlsMpmResidentSteps?.nextSphParticleState
    || sphGpuParticleState
    || null;
  const currentNextMlsMpmParticleState =
    currentWorkerLaneNativeSurfacePresentationSource?.mlsMpmParticleState
    || mlsMpmResidentSteps?.nextMlsMpmParticleState
    || currentFinalStep?.nextMlsMpmParticleState
    || null;
  const blockers = [];
  const block = (condition, reason) => {
    if (condition && !blockers.includes(reason)) blockers.push(reason);
  };
  block(running === false, 'scene is disposed or stopped');
  block(
    !originatingRenderTransactionCurrent,
    originatingTransactionSupersededReason
  );
  block(
    item?.sceneLifecycleGeneration !== sceneLifecycleGeneration,
    'scene lifecycle generation changed'
  );
  block(
    schedulerContext?.isLatest?.() !== true,
    'candidate is not the latest scheduler request'
  );
  block(
    preparation?.candidateGeneration !== residentNativeSurfaceResourceGeneration,
    'candidate resource generation is not latest'
  );
  block(
    stagedResidentDrawRecord !== record,
    'staged resident-draw record identity changed'
  );
  block(
    stagedRenderBridgeRecord !== preparation?.renderBridgeRecord,
    'staged render-bridge record identity changed'
  );
  block(
    record?.commitPreparation !== preparation,
    'candidate commit preparation identity changed'
  );
  block(record?.device !== preparation?.device, 'candidate device identity changed');
  block(bridge?.device !== preparation?.device, 'candidate bridge device changed');
  block(bridge?.format !== item?.bridgeFormat, 'candidate bridge format changed');
  block(bridge?.context !== item?.bridgeContext, 'candidate presentation context changed');
  block(deviceKnownLost, 'candidate device is known lost');
  block(bridge?.deviceLost === true, 'candidate bridge is device-lost');
  block(bridge?.released === true, 'candidate bridge is released');
  const expectedPublishedSurfaceDraw = Object.prototype.hasOwnProperty.call(
    item || {},
    'expectedPublishedSurfaceDraw'
  )
    ? item.expectedPublishedSurfaceDraw
    : (preparation?.previousResidentSurfaceDraw ?? null);
  block(
    currentPublishedSurfaceDraw !== expectedPublishedSurfaceDraw,
    'published resident surface changed while candidate validated'
  );
  block(
    currentPublishedRenderBridge
      !== preparation?.previousResidentRenderBridge,
    'published render bridge changed while candidate validated'
  );
  block(
    !nativeSurfacePreviousOwnerLineageMatches({
      previousBridge: preparation?.previousResidentRenderBridge ?? null,
      expectedOwner: preparation?.previousSurfaceResourceOwner ?? null
    }),
    'previous surface resource owner changed while candidate validated'
  );
  block(
    lineage?.residentSteps != null
      && mlsMpmResidentSteps !== lineage.residentSteps,
    'resident execution identity changed while candidate validated'
  );
  block(
    lineage?.finalStep != null
      && mlsMpmResidentStep !== lineage.finalStep
      && mlsMpmResidentSteps?.finalStep !== lineage.finalStep,
    'resident final-step identity changed while candidate validated'
  );
  block(
    lineage?.residentExecutionGeneration != null
      && mlsMpmResidentExecutionGeneration
        !== lineage.residentExecutionGeneration,
    'resident execution generation changed while candidate validated'
  );
  block(
    lineage?.residentStepsSignature != null
      && mlsMpmResidentStepsSignature !== lineage.residentStepsSignature,
    'resident execution signature changed while candidate validated'
  );
  block(
    lineage?.residentStepSignature != null
      && currentFinalStepSignature !== lineage.residentStepSignature,
    'resident step signature changed while candidate validated'
  );
  block(
    lineage?.nextSphParticleState != null
      && currentNextSphParticleState !== lineage.nextSphParticleState,
    'candidate SPH particle-state identity changed'
  );
  block(
    lineage?.nextMlsMpmParticleState != null
      && currentNextMlsMpmParticleState
        !== lineage.nextMlsMpmParticleState,
    'candidate mechanics particle-state identity changed'
  );
  block(
    lineage?.nextSphUpload != null
      && currentNextSphUpload !== lineage.nextSphUpload,
    'candidate SPH upload authority changed'
  );
  block(
    lineage?.nextMlsMpmUpload != null
      && currentNextMlsMpmUpload !== lineage.nextMlsMpmUpload,
    'candidate mechanics upload authority changed'
  );
  for (const [field, label] of [
    ['stateBuffer', 'state'],
    ['thermoBuffer', 'thermo'],
    ['identityBuffer', 'identity'],
    ['mechanicsBuffer', 'mechanics']
  ]) {
    block(
      lineage?.nextSphUpload?.[field] != null
        && currentNextSphUpload?.[field] !== lineage.nextSphUpload[field],
      `candidate SPH ${label} buffer identity changed`
    );
    block(
      lineage?.nextMlsMpmUpload?.[field] != null
        && currentNextMlsMpmUpload?.[field]
          !== lineage.nextMlsMpmUpload[field],
      `candidate mechanics ${label} buffer identity changed`
    );
  }
  block(
    workerOffscreenPresentationBridge !== item?.workerPresentationBridge,
    'worker presentation bridge identity changed'
  );
  block(
    item?.workerDisplayOwnerEpoch != null
      && workerOffscreenPresentationBridge?.displayOwnerEpoch
        !== item.workerDisplayOwnerEpoch,
    'worker display-owner epoch changed while candidate validated'
  );
  block(
    item?.workerLifecycleGeneration != null
      && workerOffscreenPresentationBridge?.lifecycleGeneration
        !== item.workerLifecycleGeneration,
    'worker presentation lifecycle changed while candidate validated'
  );
  return {
    schema: 'peercompute.ulg.sph-native-surface-publication-admission.v0',
    status: blockers.length
      ? 'native-surface-publication-blocked'
      : 'native-surface-publication-admitted',
    admitted: blockers.length === 0,
    reason: blockers[0] || null,
    blockers,
    requestToken: schedulerContext?.token ?? null,
    candidateGeneration: preparation?.candidateGeneration ?? null,
    sceneLifecycleGeneration: item?.sceneLifecycleGeneration ?? null
  };
}

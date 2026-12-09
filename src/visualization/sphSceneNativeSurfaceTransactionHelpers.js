import {
  cancelQueueOrderedCleanupClaim,
  releaseSubmittedWorkCleanupQueueOrdered,
  sealQueueOrderedFinalConsumerCapability,
  unwrapWebGpuCacheDevice
} from '../runtime/webgpuComputeLayout.js';
import {
  SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH
} from './nativeSurfaceMaterialWgsl.js';
import {
  createNativeSurfaceProvisionalResourceReceipt,
  createNativeSurfaceResourceOwner,
  nativeSurfaceDrawStateUsesExecution,
  prepareNativeSurfaceBridgeForForcedDisposal,
  resolveAdditionalNativeSurfaceGenerationAttempt,
  resolveNativeSurfaceSubmitFailureAction,
  settleNativeSurfaceProvisionalResourceReceipt,
  shouldCommitAdditionalNativeSurfaceCandidate,
  takeNativeSurfaceResourceOwners
} from './nativeSurfaceResourceLifecycle.js';
import {
  encodeNativeSurfaceTemperatureRowsWebGpu
} from './nativeSurfaceTemperatureWgsl.js';
import {
  nativeSurfaceTemperatureAttachmentFingerprint,
  nativeSurfaceTemperatureAttachmentState,
  nativeSurfaceTemperatureLineageState
} from './sphSceneCandidateValidationHelpers.js';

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

function defaultNowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function stageSphNativeSurfaceRenderBridgeCandidateRecord(candidate, record, {
  stagedCandidatesMap = null
} = {}) {
  if (candidate && record) {
    record.candidate = candidate;
    record.firstFrameSubmitted = false;
    record.firstFrameSubmittedAtMs = null;
    record.candidatePreCopyDiscardCleanupAction = null;
    record.candidatePreCopyDiscardCleanup = () => {
      const cleanupAction = record.candidatePreCopyDiscardCleanupAction;
      if (typeof cleanupAction !== 'function') {
        throw new TypeError(
          'candidate pre-copy discard cleanup lacks its exact terminal action'
        );
      }
      record.candidatePreCopyDiscardCleanupAction = null;
      cleanupAction();
    };
    record.candidateStageCleanupClaim = null;
    record.candidateStageSubmissionReceipt = null;
    record.candidateStageCleanupClaimStatus = 'not-registered';
    stagedCandidatesMap?.set(candidate, record);
  }
  return candidate;
}

export function beginSphNativeSurfaceProvisionalResourceReceiptRecord(record, bridge, {
  nativeConsumer = null
} = {}) {
  if (!record || !bridge || record.provisionalResourceReceipt) {
    return record?.provisionalResourceReceipt ?? null;
  }
  record.provisionalResourceReceipt =
    createNativeSurfaceProvisionalResourceReceipt(bridge);
  const receipt = record.provisionalResourceReceipt;
  if (nativeConsumer && nativeConsumer.context === bridge.context) {
    receipt.nativeConsumer = nativeConsumer;
    receipt.nativeConsumerSnapshot = new Map();
    for (const key of Reflect.ownKeys(nativeConsumer)) {
      receipt.nativeConsumerSnapshot.set(key, nativeConsumer[key]);
    }
  }
  receipt.nativeContextReconfigured = false;
  receipt.nativeExternalStateRestored = false;
  return record.provisionalResourceReceipt;
}

export function settleSphNativeSurfaceProvisionalResourceReceiptRecord(
  record,
  {
    committed = false,
    deferResourceReleaseFn = () => false,
    destroyRefractionTargetSetFn = () => false,
    retireRefractionTargetSetFn = () => false,
    nativeCanvasUsage = DEFAULT_NATIVE_CANVAS_USAGE
  } = {}
) {
  const receipt = record?.provisionalResourceReceipt ?? null;
  if (!receipt || receipt.settled) return false;
  const bridge = receipt.bridge;
  const retirementBridge =
    record?.activation?.committedBridge
    ?? receipt.retirementBridge
    ?? bridge;
  receipt.retirementBridge = retirementBridge;
  const settlement = settleNativeSurfaceProvisionalResourceReceipt(
    receipt,
    {
      committed,
      destroyDepthTexture(texture) {
        texture?.destroy?.();
      },
      retireDepthTexture(texture) {
        const release = () => texture?.destroy?.();
        if (!deferResourceReleaseFn(retirementBridge, {
          release,
          status: 'native-depth-texture-replaced-after-composite-submit'
        })) {
          release();
        }
      },
      destroyRefractionTargetSet(targetSet) {
        destroyRefractionTargetSetFn(targetSet);
      },
      retireRefractionTargetSet(targetSet) {
        retireRefractionTargetSetFn(
          retirementBridge,
          targetSet,
          'native-refraction-target-set-replaced-after-composite-submit'
        );
      },
      destroyResource(resource) {
        resource?.destroy?.();
      },
      retireResource(resource, metadata) {
        const release = () => resource?.destroy?.();
        const status = metadata?.reason
          || `native-${metadata?.kind || 'gpu-resource'}-replaced-after-composite-submit`;
        if (!deferResourceReleaseFn(retirementBridge, {
          release,
          status,
          requiresLivenessBoundary: true
        })) {
          release();
        }
      }
    }
  );
  if (!committed && !receipt.nativeExternalStateRestored) {
    const externalErrors = [];
    const nativeConsumer = receipt.nativeConsumer;
    const nativeConsumerSnapshot = receipt.nativeConsumerSnapshot;
    try {
      if (nativeConsumer && nativeConsumerSnapshot instanceof Map) {
        for (const key of Reflect.ownKeys(nativeConsumer)) {
          if (!nativeConsumerSnapshot.has(key)) delete nativeConsumer[key];
        }
        for (const [key, value] of nativeConsumerSnapshot) {
          nativeConsumer[key] = value;
        }
      }
    } catch (error) {
      externalErrors.push({
        kind: 'restore-native-consumer-state',
        reason: error instanceof Error ? error.message : String(error)
      });
    }
    try {
      if (receipt.nativeContextReconfigured && bridge.context?.configure) {
        bridge.context.configure({
          device: bridge.configuredDevice || bridge.device,
          format: bridge.configuredFormat || bridge.format,
          usage: bridge.configuredUsage ?? nativeCanvasUsage,
          alphaMode: bridge.configuredAlphaMode || 'opaque'
        });
      }
    } catch (error) {
      externalErrors.push({
        kind: 'restore-native-context-configuration',
        reason: error instanceof Error ? error.message : String(error)
      });
    }
    receipt.nativeExternalStateRestored = externalErrors.length === 0;
    if (externalErrors.length > 0) {
      settlement.errors.push(...externalErrors);
      receipt.settlementErrors.push(...externalErrors);
      receipt.settled = false;
      settlement.settled = false;
    }
  }
  if (settlement.errors.length > 0) {
    retirementBridge.nativeSurfaceProvisionalResourceSettlementStatus =
      committed
        ? 'committed-with-resource-retirement-error'
        : 'rolled-back-with-resource-destroy-error';
    retirementBridge.nativeSurfaceProvisionalResourceSettlementErrors =
      settlement.errors;
  }
  if (!settlement.settled) {
    retirementBridge.nativeSurfacePendingProvisionalResourceReceipt = receipt;
    retirementBridge.nativeSurfacePendingProvisionalResourceCleanupCount =
      settlement.pendingCleanupCount;
  } else if (
    retirementBridge.nativeSurfacePendingProvisionalResourceReceipt === receipt
  ) {
    retirementBridge.nativeSurfacePendingProvisionalResourceReceipt = null;
    retirementBridge.nativeSurfacePendingProvisionalResourceCleanupCount = 0;
  }
  return settlement.settled;
}

export function activateSphNativeSurfaceRenderBridgeCandidateRecord(candidate, {
  stagedCandidatesMap,
  activeTransactionsMap,
  currentPublishedBridge = null,
  setPublishedBridgeFn = () => {},
  beginProvisionalReceiptFn = () => null
} = {}) {
  const record = stagedCandidatesMap?.get(candidate);
  if (!record) return candidate;
  if (record.activation) return record.activation.committedBridge;
  let committedBridge = candidate;
  if (record.kind === 'reuse') {
    const previousBridge = record.previousBridge;
    const opticalGpuBufferUpdate = record.opticalGpuBufferUpdate;
    candidate.opticalGpuBufferUpdateStatus = opticalGpuBufferUpdate.status;
    if (candidate.drawState) {
      candidate.drawState.opticalGpuBufferUpdateStatus =
        opticalGpuBufferUpdate.status;
    }
    const changedProperties = [];
    for (const key of Reflect.ownKeys(candidate)) {
      if (Object.is(previousBridge[key], candidate[key])) continue;
      changedProperties.push({
        key,
        hadOwnProperty: Object.prototype.hasOwnProperty.call(
          previousBridge,
          key
        ),
        value: previousBridge[key]
      });
    }
    Object.assign(previousBridge, candidate);
    committedBridge = previousBridge;
    record.activation = {
      committedBridge,
      previousPublishedBridge: currentPublishedBridge,
      changedProperties,
      opticalGpuBufferReplaced: record.opticalGpuBufferUpdateRequired
    };
  } else {
    record.activation = {
      committedBridge,
      previousPublishedBridge: currentPublishedBridge,
      changedProperties: [],
      opticalGpuBufferUpdated: false
    };
  }
  setPublishedBridgeFn(committedBridge);
  activeTransactionsMap?.set(committedBridge, record);
  const provisionalReceipt = beginProvisionalReceiptFn(record, committedBridge);
  if (
    provisionalReceipt
    && record.opticalGpuBufferUpdateRequired
    && record.nextOpticalGpuBuffers
    && record.previousOpticalGpuBuffers
  ) {
    provisionalReceipt.newDestroyableResources.set(
      record.nextOpticalGpuBuffers.recordsBuffer,
      { kind: 'candidate-optical-records-buffer' }
    );
    provisionalReceipt.newDestroyableResources.set(
      record.nextOpticalGpuBuffers.spectralSamplesBuffer,
      { kind: 'candidate-optical-spectral-buffer' }
    );
    provisionalReceipt.deferredDestroyableResources.set(
      record.previousOpticalGpuBuffers.recordsBuffer,
      {
        kind: 'superseded-optical-records-buffer',
        reason: 'native-optical-records-buffer-replaced-after-composite-submit'
      }
    );
    provisionalReceipt.deferredDestroyableResources.set(
      record.previousOpticalGpuBuffers.spectralSamplesBuffer,
      {
        kind: 'superseded-optical-spectral-buffer',
        reason: 'native-optical-spectral-buffer-replaced-after-composite-submit'
      }
    );
    record.candidateAllocationsTransferred = true;
  }
  return committedBridge;
}

export function rollbackSphNativeSurfaceRenderBridgeCandidateRecord(candidate, {
  stagedCandidatesMap,
  activeTransactionsMap,
  settleProvisionalReceiptFn = () => false,
  setPublishedBridgeFn = () => {}
} = {}) {
  const record = stagedCandidatesMap?.get(candidate);
  const activation = record?.activation ?? null;
  if (!record || !activation) return false;
  if (!resolveNativeSurfaceSubmitFailureAction({
    primaryFrameSubmitted: record.firstFrameSubmitted
  }).rollbackAllowed) return false;
  settleProvisionalReceiptFn(record, { committed: false });
  if (record.kind === 'reuse') {
    const previousBridge = record.previousBridge;
    for (const property of activation.changedProperties) {
      if (property.hadOwnProperty) {
        previousBridge[property.key] = property.value;
      } else {
        delete previousBridge[property.key];
      }
    }
  }
  setPublishedBridgeFn(activation.previousPublishedBridge);
  activeTransactionsMap?.delete(activation.committedBridge);
  record.activation = null;
  return true;
}

export function discardSphNativeSurfaceRenderBridgeCandidateRecord(
  candidate,
  reason = 'native-surface-render-bridge-candidate-discarded',
  {
    queueOrderedCleanup = false,
    stagedCandidatesMap,
    rollbackCandidateFn = () => false,
    settleProvisionalReceiptFn = () => false,
    releasePresentationTargetsFn = () => {},
    releaseSurfaceDrawResourcesFn = () => {}
  } = {}
) {
  const record = stagedCandidatesMap?.get(candidate);
  if (!record) return;
  if (!resolveNativeSurfaceSubmitFailureAction({
    primaryFrameSubmitted: record.firstFrameSubmitted
  }).discardAllowed) return false;
  const stagedPresentationTargets = record.candidatePresentationTargets ?? null;
  const rolledBack = rollbackCandidateFn(candidate);
  stagedCandidatesMap.delete(candidate);
  const cleanup = () => {
    if (record.candidateDiscardCleanupCompleted) return;
    record.candidateDiscardCleanupCompleted = true;
    if (!rolledBack) {
      settleProvisionalReceiptFn(record, { committed: false });
    }
    releasePresentationTargetsFn(
      stagedPresentationTargets,
      reason,
      { force: queueOrderedCleanup === true }
    );
    if (record.kind !== 'fresh') {
      if (!record.candidateAllocationsTransferred) {
        for (const resource of record.candidateAllocations || []) {
          try { resource?.destroy?.(); } catch { /* device teardown */ }
        }
      }
      record.candidateAllocations?.clear?.();
      return;
    }
    releaseSurfaceDrawResourcesFn({
      renderBridge: candidate,
      status: reason,
      deferNativeValidationRelease: false
    });
  };
  const stageFence = queueOrderedCleanup !== true
    && stagedPresentationTargets?.submittedAtMs != null
    && stagedPresentationTargets?.device?.queue?.onSubmittedWorkDone;
  if (typeof stageFence === 'function') {
    record.candidateDiscardCleanupPending = true;
    Promise.resolve(stageFence.call(stagedPresentationTargets.device.queue)).then(
      () => {
        record.candidateDiscardCleanupPending = false;
        cleanup();
      },
      () => {
        record.candidateDiscardCleanupPending = false;
        cleanup();
      }
    );
    return true;
  }
  cleanup();
  return true;
}

export function discardStagedSphResidentSurfaceDrawCandidateRecord(
  residentDraw,
  additionalPlan = null,
  reason = 'staged-native-surface-composite-discarded',
  {
    stagedDrawCandidatesMap,
    transactionRecordForBridgeFn = () => null,
    discardStagedAdditionalDrawsFn = () => {},
    discardRenderBridgeCandidateFn = () => {},
    releaseUncommittedResourcesFn = () => {}
  } = {}
) {
  const record = stagedDrawCandidatesMap?.get(residentDraw);
  if (!record) return;
  const renderBridgeRecord = transactionRecordForBridgeFn(
    record.renderBridgeCandidate
  );
  if (
    record.firstFrameSubmitted === true
    || renderBridgeRecord?.firstFrameSubmitted === true
  ) {
    return false;
  }
  stagedDrawCandidatesMap.delete(residentDraw);
  const cleanupCandidate = ({ queueOrderedCleanup = false } = {}) => {
    discardStagedAdditionalDrawsFn(
      additionalPlan,
      record.device,
      reason,
      { queueOrderedCleanup }
    );
    discardRenderBridgeCandidateFn(
      record.renderBridgeCandidate,
      reason,
      { queueOrderedCleanup }
    );
    releaseUncommittedResourcesFn({
      device: record.device,
      translation: record.translation,
      nativeSurfaceTemperatureRows: record.nativeSurfaceTemperatureRows,
      extensionSurfaceResult: record.extensionSurfaceResult,
      reason,
      queueOrderedCleanup
    });
  };
  const stagedPresentationTargets =
    renderBridgeRecord?.candidatePresentationTargets ?? null;
  const producerClaim = renderBridgeRecord?.candidateStageCleanupClaim ?? null;
  const submissionReceipt =
    renderBridgeRecord?.candidateStageSubmissionReceipt ?? null;
  const cleanup = renderBridgeRecord?.candidatePreCopyDiscardCleanup ?? null;
  const exactPreCopyStageFinalConsumer = Boolean(
    renderBridgeRecord
    && producerClaim
    && submissionReceipt
    && typeof cleanup === 'function'
    && renderBridgeRecord.candidateStageCleanupClaimStatus === 'registered'
    && renderBridgeRecord.candidate === record.renderBridgeCandidate
    && renderBridgeRecord.residentDraw === residentDraw
    && renderBridgeRecord.residentDrawRecord === record
    && stagedPresentationTargets
    && stagedPresentationTargets.candidateRecord === renderBridgeRecord
    && stagedPresentationTargets.candidateBridge === record.renderBridgeCandidate
    && stagedPresentationTargets.device === record.device
    && stagedPresentationTargets.submittedQueue === record.device?.queue
    && stagedPresentationTargets.submittedAtMs != null
    && stagedPresentationTargets.presentationCopySubmittedQueue == null
    && stagedPresentationTargets.presentedAtMs == null
  );
  if (exactPreCopyStageFinalConsumer) {
    renderBridgeRecord.candidatePreCopyDiscardCleanupAction = () => {
      cleanupCandidate({ queueOrderedCleanup: true });
    };
    try {
      const queueOrderedFinalConsumer = sealQueueOrderedFinalConsumerCapability(
        submissionReceipt,
        record.device,
        {
          finalConsumerOwner: renderBridgeRecord,
          producerClaims: [producerClaim]
        }
      );
      renderBridgeRecord.candidateStageCleanupClaimStatus = 'sealed';
      renderBridgeRecord.candidateStageCleanupReceipt =
        releaseSubmittedWorkCleanupQueueOrdered(
          record.device,
          cleanup,
          {
            queueOrderedFinalConsumer,
            producerClaim,
            producerOutput: renderBridgeRecord,
            producerFamily: 'sph-scene-native-surface-candidate-stage'
          }
        );
      renderBridgeRecord.candidateStageCleanupClaimStatus = 'consumed';
      return true;
    } catch (error) {
      renderBridgeRecord.candidatePreCopyDiscardCleanupAction = null;
      renderBridgeRecord.candidateStageCleanupClaimStatus =
        'queue-ordered-cleanup-error';
      renderBridgeRecord.candidateStageCleanupClaimError =
        error instanceof Error ? error.message : String(error);
      throw error;
    }
  }
  if (
    renderBridgeRecord
    && producerClaim
    && typeof cleanup === 'function'
    && renderBridgeRecord.candidateStageCleanupClaimStatus === 'registered'
  ) {
    cancelQueueOrderedCleanupClaim(
      producerClaim,
      record.device,
      {
        producerOutput: renderBridgeRecord,
        cleanup
      }
    );
    renderBridgeRecord.candidateStageCleanupClaimStatus = 'cancelled';
  }
  cleanupCandidate();
  return true;
}

export function prepareStagedSphResidentSurfaceDrawCandidateCommitRecord(
  residentDraw,
  additionalPlan,
  {
    stagedDrawCandidatesMap,
    stagedRenderBridgeCandidatesMap,
    proxyOverlayEnabled = false,
    discardCandidateFn = () => {},
    resolveProxyBackendSelectionFn = () => null,
    nextResourceGenerationFn = () => 1,
    prepareForegroundValidationGenerationFn = () => null,
    nowMsFn = defaultNowMs
  } = {}
) {
  const record = stagedDrawCandidatesMap?.get(residentDraw);
  if (!record) {
    throw new TypeError('staged native surface draw candidate is required');
  }
  if (!additionalPlan?.staged || additionalPlan.complete !== true) {
    discardCandidateFn(
      residentDraw,
      additionalPlan,
      'incomplete-native-surface-composite-discarded'
    );
    throw new TypeError(
      additionalPlan?.reason
      || 'complete staged additional surface composite is required'
    );
  }
  const proxyDrawSourceForReselect =
    record.renderBridgeCandidate?.residentRenderSource
      ?.schroederRenderProxyDrawSource
    ?? record.renderBridgeCandidate?.schroederRenderProxyDrawSource
    ?? null;
  let reselectedProxyBackend = null;
  try {
    if (proxyDrawSourceForReselect) {
      reselectedProxyBackend = resolveProxyBackendSelectionFn({
        drawSource: proxyDrawSourceForReselect,
        rendererCapability: record.visibleConsumerRendererCapability,
        renderBridgeMode: residentDraw.visibleRendererBridge,
        renderBridgeStatus: residentDraw.renderBridgeStatus,
        pixelValidationStatus:
          record.renderBridgeCandidate?.pixelValidationStatus ?? 'not-run',
        backendPreference: proxyOverlayEnabled ? 'auto' : 'disabled',
        source: 'resident-native-surface-complete-composite-commit'
      });
    }
  } catch (error) {
    discardCandidateFn(
      residentDraw,
      additionalPlan,
      'native-surface-composite-proxy-preflight-failed'
    );
    throw error;
  }
  const preparedResourceOwner = createNativeSurfaceResourceOwner({
    generation: nextResourceGenerationFn(),
    surfaceDraw: residentDraw,
    surfaceDrawExecution: record.surfaceDrawExecution,
    surfaceVerticesExecution: record.surfaceVerticesExecution,
    translation: record.translation,
    extensionSurfaceResult: record.extensionSurfaceResult
  });
  if (!preparedResourceOwner) {
    discardCandidateFn(
      residentDraw,
      additionalPlan,
      'native-surface-composite-resource-owner-preflight-failed'
    );
    throw new TypeError(
      'native surface composite resource owner preflight failed'
    );
  }
  prepareForegroundValidationGenerationFn(
    record.renderBridgeCandidate,
    preparedResourceOwner.generation,
    { reason: 'native-surface-successor-candidate-validation' }
  );
  const preparation = {
    schema: 'peercompute.ulg.sph-native-surface-candidate-commit-preparation.v0',
    residentDraw,
    additionalPlan,
    record,
    reselectedProxyBackend,
    preparedResourceOwner,
    candidateGeneration: preparedResourceOwner.generation,
    device: record.device,
    renderBridgeCandidate: record.renderBridgeCandidate,
    renderBridgeRecord:
      stagedRenderBridgeCandidatesMap?.get(record.renderBridgeCandidate) ?? null,
    previousResidentSurfaceDraw: record.previousResidentSurfaceDraw,
    previousResidentRenderBridge: record.previousResidentRenderBridge,
    previousSurfaceResourceOwner:
      record.previousResidentRenderBridge?.activeSurfaceResourceOwner ?? null,
    residentExecutionGeneration:
      residentDraw.sourceResidentExecutionGeneration ?? null,
    residentExecutionSignature:
      residentDraw.sourceResidentExecutionSignature ?? null,
    residentStepSignature: residentDraw.sourceResidentStepSignature ?? null,
    preparedAtMs: nowMsFn()
  };
  record.commitPreparation = preparation;
  residentDraw.nativeSurfaceCandidateGeneration = preparedResourceOwner.generation;
  residentDraw.nativeSurfaceCandidateCommitStatus =
    'native-surface-candidate-prepared-for-presentation-admission';
  return preparation;
}

export function destroyExtensionSurfaceTranslationOnceRecord(translation, reason, {
  releasedResourceObjects,
  translationAdmissionRecords,
  temperatureAttachmentRecords,
  resolveTemperatureRetirementFn = () => ({ exactTemperatureRows: null, exactDestroyMethod: null, strayTemperatureRows: null }),
  destroyTemperatureRowsOnceFn = () => {},
  markProgressFn = () => {}
} = {}) {
  if (!translation || typeof translation !== 'object') return;
  if (releasedResourceObjects?.has(translation)) return;
  releasedResourceObjects?.add(translation);
  const surfaceAdmission =
    translationAdmissionRecords?.get(translation) ?? null;
  const admittedSurfaceDraw = surfaceAdmission?.surfaceDraw ?? null;
  const temperatureAttachment =
    temperatureAttachmentRecords?.get(
      admittedSurfaceDraw ?? translation.surfaceDraw
    ) ?? null;
  const temperatureRetirement = resolveTemperatureRetirementFn({
    translation,
    temperatureRecord: temperatureAttachment?.temperatureRecord ?? null
  });
  if (surfaceAdmission) surfaceAdmission.active = false;
  const cleanupSteps = [
    () => destroyTemperatureRowsOnceFn(
      temperatureRetirement.exactTemperatureRows,
      temperatureRetirement.exactDestroyMethod
    ),
    () => destroyTemperatureRowsOnceFn(
      temperatureRetirement.strayTemperatureRows
    ),
    () => translation.releaseExtensionSurfaceBufferLeases?.({ status: reason }),
    () => translation.destroyExtensionSurfaceBuffers?.({
      releaseLeases: true,
      reason
    })
  ];
  for (const cleanup of cleanupSteps) {
    try {
      cleanup();
    } catch (error) {
      markProgressFn('extension-surface-translation-release-error', {
        stage: 'native-surface-resource-retirement',
        reason: error instanceof Error ? error.message : String(error)
      });
    }
  }
}

export function attachNativeSurfaceTemperatureRowsToTranslationRecord(
  translation,
  temperatureRows,
  {
    additionalSubmitCount = 1,
    drawAdmissionRecords,
    temperatureLineageRecords,
    temperatureAttachmentRecords,
    hasSpatialLineageClaimFn = () => false,
    validateDrawAdmissionFn = () => false,
    validateTemperatureRecordFn = () => false
  } = {}
) {
  if (!translation?.surfaceDraw || !temperatureRows?.temperatureRowsBuffer) {
    throw new TypeError(
      'native surface translation and encoded temperature rows are required'
    );
  }
  const surfaceAdmission = drawAdmissionRecords?.get(
    translation.surfaceDraw
  ) ?? null;
  const publicSourceFamily =
    translation.schroederSpatialSourceFamily
    ?? translation.surfaceDraw?.schroederSpatialSourceFamily
    ?? null;
  const sourceFamily = surfaceAdmission?.sourceFamily ?? publicSourceFamily;
  const hasPublicSuccessorClaim = Boolean(
    hasSpatialLineageClaimFn(translation)
    || hasSpatialLineageClaimFn(translation.surfaceDraw)
  );
  if (surfaceAdmission || hasPublicSuccessorClaim) {
    const temperatureRecord =
      temperatureLineageRecords?.get(temperatureRows);
    if (
      !surfaceAdmission
      || !validateDrawAdmissionFn(translation.surfaceDraw)
      || !validateTemperatureRecordFn(temperatureRecord)
      || temperatureRecord.sourceFamily !== sourceFamily
      || temperatureRecord.descriptor !== surfaceAdmission.descriptor
      || temperatureRecord.rawExecution !== surfaceAdmission.rawExecution
    ) {
      throw new TypeError(
        'native successor surface temperature rows failed exact lineage admission'
      );
    }
  }
  const coverage = temperatureRows.coverage || null;
  const metadata = {
    compactTemperatureRowsBufferRetained: true,
    compactTemperatureRowsBufferByteLength:
      temperatureRows.temperatureRowsBufferByteLength ?? 0,
    compactTemperatureRowsBufferRowCount:
      temperatureRows.temperatureRowsBufferRowCount ?? 0,
    compactTemperatureRowsStrideFloats:
      temperatureRows.temperatureRowsStrideFloats ?? 1,
    compactTemperatureRowsSchema: temperatureRows.temperatureRowsSchema ?? null,
    compactTemperatureRowsLayoutName: temperatureRows.temperatureRowsLayoutName ?? null,
    compactTemperatureRowsEncoding: temperatureRows.encoding ?? null,
    compactTemperatureRowsSemantic: temperatureRows.semantic ?? null,
    compactTemperatureRowsSurfaceGenerationId:
      temperatureRows.surfaceGenerationId ?? null,
    compactTemperatureRowsVolumeGenerationId:
      temperatureRows.volumeGenerationId ?? null,
    compactTemperatureRowsCoverageSchema: coverage?.schema ?? null,
    compactTemperatureRowsCoverageComplete: coverage?.complete === true,
    compactTemperatureRowsCoverageRowCount: coverage?.rowCount ?? 0,
    compactTemperatureRowsOwnership:
      temperatureRows.temperatureRowsOwnership ?? 'ulg-owned-generation-buffer',
    compactTemperatureRowsAdditionalSubmitCount: Math.max(
      0,
      Math.round(Number(additionalSubmitCount) || 0)
    )
  };
  translation.nativeSurfaceTemperatureRows = temperatureRows;
  Object.assign(translation, metadata);
  Object.assign(translation.surfaceVertices || {}, metadata);
  Object.assign(translation.surfaceDraw, metadata, {
    compactTemperatureRowsBuffer: temperatureRows.temperatureRowsBuffer
  });
  if (sourceFamily) {
    temperatureAttachmentRecords?.set(
      translation.surfaceDraw,
      {
        surfaceDraw: translation.surfaceDraw,
        surfaceAdmission: drawAdmissionRecords?.get(translation.surfaceDraw),
        temperatureRecord: temperatureLineageRecords?.get(temperatureRows),
        additionalSubmitCount: metadata.compactTemperatureRowsAdditionalSubmitCount,
        stateFingerprint: nativeSurfaceTemperatureAttachmentFingerprint(
          nativeSurfaceTemperatureAttachmentState(translation.surfaceDraw)
        )
      }
    );
  }
  return translation;
}

export function attachAdditionalNativeSurfaceDrawsToBridge({
  device,
  bridge,
  entries = [],
  generation = null,
  expectedCount = null,
  stageOnly = false,
  highestAttemptedGeneration = 0,
  setHighestAttemptedGenerationFn = () => {},
  currentTranslations = [],
  currentTranslationBridge = null,
  commitAttachedStateFn = () => {},
  discardEntriesFn = () => {},
  retireTranslationListFn = () => {},
  resolveNativeDrawInputFn = () => ({ layout: 'unavailable' }),
  invalidateFrameFn = () => {},
  gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE
} = {}) {
  const generationAttempt = resolveAdditionalNativeSurfaceGenerationAttempt({
    highestAttemptedGeneration,
    generation
  });
  if (generationAttempt.stale) {
    discardEntriesFn(
      entries.filter((entry) => entry?.translation),
      device,
      'additional-native-surface-draw-stale-generation-discarded'
    );
    return bridge?.drawState?.additionalSurfaceDraws || [];
  }
  setHighestAttemptedGenerationFn(generationAttempt.highestAttemptedGeneration);
  const previousDraws = bridge?.drawState?.additionalSurfaceDraws || [];
  if (!bridge?.drawState) {
    discardEntriesFn(
      entries.filter((entry) => entry?.translation),
      device,
      'additional-native-surface-draw-discarded-no-active-draw-state'
    );
    return previousDraws;
  }
  if (!device?.createBindGroup || !bridge.bindGroupLayout || !bridge.opticalGpuBuffers?.recordsBuffer) {
    discardEntriesFn(
      entries.filter((entry) => entry?.translation),
      device,
      'additional-native-surface-draw-discarded-bridge-incomplete'
    );
    return previousDraws;
  }
  bridge.additionalSurfaceCameraBuffers = bridge.additionalSurfaceCameraBuffers || new Map();
  const draws = [];
  const acceptedEntries = [];
  const discardedEntries = [];
  const createdCameraBuffers = [];
  const discardCreatedCameraBuffers = () => {
    for (const { surfaceKey, cameraBuffer } of createdCameraBuffers) {
      if (bridge.additionalSurfaceCameraBuffers.get(surfaceKey) === cameraBuffer) {
        bridge.additionalSurfaceCameraBuffers.delete(surfaceKey);
      }
      cameraBuffer?.destroy?.();
    }
  };
  const primarySourceFamily = bridge?.drawState?.surfaceDrawExecution
    ?.schroederSpatialSourceFamily ?? null;
  try {
    for (const entry of entries) {
      const execution = entry?.translation?.surfaceDraw || null;
      if (
        !execution?.drawIndirectRowsBuffer
        || (execution.schroederSpatialSourceFamily ?? null) !== primarySourceFamily
      ) {
        discardedEntries.push(entry);
        continue;
      }
      const nativeDrawInput = resolveNativeDrawInputFn(execution);
      if (
        nativeDrawInput.layout !== 'webgpu-marching-cubes-compact-position-rows'
        || !nativeDrawInput.buffer
        || !nativeDrawInput.compactPositionDrawState
      ) {
        discardedEntries.push(entry);
        continue;
      }
      const surfaceKey = String(entry.surfaceKey || `surface:${entry.surfaceIndex ?? draws.length}`);
      let cameraBuffer = bridge.additionalSurfaceCameraBuffers.get(surfaceKey);
      if (!cameraBuffer) {
        cameraBuffer = device.createBuffer({
          label: `ulg-sph-additional-surface-camera-${surfaceKey}`,
          size: SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH,
          usage: gpuBufferUsage.UNIFORM | gpuBufferUsage.COPY_DST
        });
        bridge.additionalSurfaceCameraBuffers.set(surfaceKey, cameraBuffer);
        createdCameraBuffers.push({ surfaceKey, cameraBuffer });
      }
      const bindGroup = device.createBindGroup({
        label: `ulg-sph-additional-surface-bind-group-${surfaceKey}`,
        layout: bridge.bindGroupLayout,
        entries: [
          { binding: 0, resource: { buffer: nativeDrawInput.buffer } },
          { binding: 1, resource: { buffer: cameraBuffer } },
          { binding: 2, resource: { buffer: bridge.opticalGpuBuffers.recordsBuffer } },
          { binding: 3, resource: { buffer: bridge.opticalGpuBuffers.spectralSamplesBuffer } },
          {
            binding: 4,
            resource: {
              buffer: nativeDrawInput.normalBuffer || bridge.fieldGradientDummyBuffer
            }
          },
          {
            binding: 5,
            resource: {
              buffer: nativeDrawInput.temperatureBuffer || bridge.temperatureDummyBuffer
            }
          }
        ]
      });
      const surface = (Array.isArray(execution.surfaces) ? execution.surfaces[0] : null) || {};
      draws.push({
        surfaceKey,
        surfaceDrawExecution: execution,
        schroederSpatialSourceFamily:
          execution.schroederSpatialSourceFamily ?? null,
        bindGroup,
        cameraBuffer,
        surfaceInputBuffer: nativeDrawInput.buffer,
        packedNormalBuffer: nativeDrawInput.normalBuffer || null,
        surfaceGenerationId: execution.compactPositionRowsSurfaceGenerationId ?? null,
        temperatureBuffer: nativeDrawInput.temperatureBuffer || null,
        temperatureBufferByteLength: nativeDrawInput.temperatureBufferByteLength || 0,
        temperatureRowCount: nativeDrawInput.temperatureRowCount || 0,
        temperatureSurfaceGenerationId:
          nativeDrawInput.temperatureSurfaceGenerationId ?? null,
        drawIndirectRowsBuffer: execution.drawIndirectRowsBuffer,
        compactPositionDrawState: nativeDrawInput.compactPositionDrawState,
        depthWriteFlag: Number(surface.depthWriteFlag ?? entry.depthWriteFlag ?? 1),
        transparencyClassId: Number(surface.transparencyClassId ?? entry.transparencyClassId ?? 0),
        renderOrder: Number(surface.renderOrder ?? entry.renderOrder ?? 0)
      });
      acceptedEntries.push({
        translation: entry.translation,
        extensionSurfaceResult: entry.extensionSurfaceResult ?? null
      });
    }
  } catch (error) {
    discardCreatedCameraBuffers();
    discardEntriesFn(
      entries.filter((entry) => entry?.translation),
      device,
      'additional-native-surface-draw-candidate-build-error'
    );
    bridge.additionalSurfaceAttachStatus = 'additional-native-surface-draw-candidate-build-error';
    bridge.additionalSurfaceAttachReason = error instanceof Error ? error.message : String(error);
    return previousDraws;
  }
  draws.sort((a, b) => a.renderOrder - b.renderOrder);
  const requiresCompleteCandidate = expectedCount != null
    && Number.isFinite(Number(expectedCount));
  const requiredInputCount = requiresCompleteCandidate
    ? Math.max(0, Math.round(Number(expectedCount)))
    : entries.length;
  if (!shouldCommitAdditionalNativeSurfaceCandidate({
    inputCount: requiredInputCount,
    acceptedCount: acceptedEntries.length,
    requireComplete: requiresCompleteCandidate
  })) {
    discardCreatedCameraBuffers();
    discardEntriesFn(
      entries.filter((entry) => entry?.translation),
      device,
      'additional-native-surface-draw-candidate-incomplete-after-validation'
    );
    bridge.additionalSurfaceAttachStatus =
      'additional-native-surface-draw-candidate-incomplete-after-validation';
    bridge.additionalSurfaceAttachReason =
      `complete composite requires ${requiredInputCount} additional surfaces; ${acceptedEntries.length} were admitted`;
    if (stageOnly) {
      return {
        staged: true,
        complete: false,
        draws: previousDraws,
        acceptedEntries: [],
        createdCameraBuffers: [],
        generation,
        expectedCount: requiredInputCount,
        acceptedCount: acceptedEntries.length,
        reason: bridge.additionalSurfaceAttachReason
      };
    }
    return previousDraws;
  }
  if (stageOnly) {
    bridge.drawState.additionalSurfaceDraws = draws;
    bridge.additionalSurfaceAttachStatus =
      'additional-native-surface-draw-composite-staged';
    bridge.additionalSurfaceAttachReason = null;
    return {
      staged: true,
      complete: true,
      bridge,
      draws,
      acceptedEntries,
      createdCameraBuffers,
      generation,
      expectedCount: requiredInputCount,
      acceptedCount: acceptedEntries.length,
      reason: null
    };
  }
  const retiredTranslations = currentTranslations;
  const retirementBridge = currentTranslationBridge || bridge;
  bridge.drawState.additionalSurfaceDraws = draws;
  commitAttachedStateFn({
    acceptedEntries,
    bridge: acceptedEntries.length ? bridge : null,
    generation: Number.isFinite(generation) ? generation : null
  });
  invalidateFrameFn(bridge, 'additional-native-surface-draws-attached');
  retireTranslationListFn(
    retiredTranslations,
    retirementBridge,
    'additional-native-surface-draw-swapped'
  );
  discardEntriesFn(
    discardedEntries,
    device,
    'additional-native-surface-draw-discarded-invalid-input'
  );
  bridge.additionalSurfaceAttachStatus = 'additional-native-surface-draws-attached';
  bridge.additionalSurfaceAttachReason = null;
  return draws;
}

export function publishSphNativeWebGpuSurfaceDeferredResourceReleaseRecord(renderBridge, {
  status = 'native-webgpu-surface-resource-release-idle',
  reason = null,
  activeRenderBridge = null,
  sceneUserData = null,
  rendererBackend = null,
  surfaceDraw = null,
  renderState = null,
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE,
  nowMsFn = defaultNowMs
} = {}) {
  if (!renderBridge || renderBridge.rendererBridge !== nativeConsumerBridgeMode) return;
  const queue = Array.isArray(renderBridge.nativeSurfaceDeferredResourceReleases)
    ? renderBridge.nativeSurfaceDeferredResourceReleases
    : [];
  renderBridge.nativeSurfaceDeferredResourceReleaseStatus = status;
  renderBridge.nativeSurfaceDeferredResourceReleaseReason = reason;
  renderBridge.nativeSurfaceDeferredResourceReleasePending = queue.length;
  const telemetry = {
    schema: 'peercompute.ulg.sph-native-webgpu-surface-deferred-resource-release.v0',
    status,
    reason,
    pendingReleaseCount: queue.length,
    pixelValidationPending: Boolean(renderBridge.pixelValidationPending),
    offscreenValidationPending: Boolean(renderBridge.offscreenValidationPending),
    submitFencePending: Boolean(renderBridge.nativeSurfaceConsumerSubmitFencePending),
    submitFenceTimedOut: Boolean(renderBridge.nativeSurfaceConsumerSubmitFenceTimedOut),
    submitFenceFailed: Boolean(renderBridge.nativeSurfaceConsumerSubmitFenceFailed),
    submitFenceSerial: renderBridge.nativeSurfaceConsumerSubmitFenceSerial ?? null,
    activeGeneration: renderBridge.activeSurfaceResourceOwner?.generation ?? null,
    retiringGenerationCount: Array.isArray(renderBridge.retiredSurfaceResourceOwners)
      ? renderBridge.retiredSurfaceResourceOwners.length
      : 0,
    rendererBackend,
    updatedAtMs: nowMsFn(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
  if (renderBridge !== activeRenderBridge) return telemetry;
  if (sceneUserData) sceneUserData.sphNativeWebGpuSurfaceDeferredResourceRelease = telemetry;
  if (surfaceDraw) {
    surfaceDraw.renderBridgeNativeSurfaceDeferredResourceReleaseStatus = status;
    surfaceDraw.renderBridgeNativeSurfaceDeferredResourceReleaseReason = reason;
    surfaceDraw.renderBridgeNativeSurfaceDeferredResourceReleasePending = queue.length;
  }
  if (renderState) {
    renderState.surfaceDrawRenderBridgeNativeSurfaceDeferredResourceReleaseStatus = status;
    renderState.surfaceDrawRenderBridgeNativeSurfaceDeferredResourceReleaseReason = reason;
    renderState.surfaceDrawRenderBridgeNativeSurfaceDeferredResourceReleasePending = queue.length;
  }
  return telemetry;
}

export function flushSphNativeWebGpuSurfaceDeferredResourceReleasesRecord(renderBridge, {
  reason = 'native-webgpu-surface-validation-settled',
  isReleaseBlockedFn = () => false,
  publishDeferredReleaseFn = () => {},
  releaseResourcesFn = () => {},
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE
} = {}) {
  if (!renderBridge || renderBridge.rendererBridge !== nativeConsumerBridgeMode) return;
  if (isReleaseBlockedFn(renderBridge)) {
    publishDeferredReleaseFn(renderBridge, {
      status: 'native-webgpu-surface-resource-release-waiting-liveness',
      reason
    });
    return;
  }
  const queue = Array.isArray(renderBridge.nativeSurfaceDeferredResourceReleases)
    ? renderBridge.nativeSurfaceDeferredResourceReleases
    : [];
  if (!queue.length) {
    publishDeferredReleaseFn(renderBridge, {
      status: 'native-webgpu-surface-resource-release-idle',
      reason
    });
    return;
  }
  renderBridge.nativeSurfaceDeferredResourceReleases = [];
  publishDeferredReleaseFn(renderBridge, {
    status: 'native-webgpu-surface-resource-release-flushing',
    reason
  });
  for (const request of queue) {
    if (typeof request.release === 'function') {
      request.release();
      continue;
    }
    releaseResourcesFn({
      surfaceDraw: request.surfaceDraw ?? null,
      resourceOwner: request.resourceOwner ?? null,
      renderBridge: request.renderBridge ?? null,
      clearOverlay: Boolean(request.clearOverlay),
      removeCanvas: Boolean(request.removeCanvas),
      status: request.status ?? 'native-webgpu-surface-deferred-resource-release',
      deferNativeValidationRelease: false
    });
  }
  publishDeferredReleaseFn(renderBridge, {
    status: 'native-webgpu-surface-resource-release-flushed',
    reason
  });
}

export function forceDrainSphNativeWebGpuSurfaceDeferredResourceReleasesRecord(renderBridge, reason, {
  publishDeferredReleaseFn = () => {},
  releaseResourcesFn = () => {},
  nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE
} = {}) {
  if (renderBridge?.rendererBridge !== nativeConsumerBridgeMode) return;
  const queue = prepareNativeSurfaceBridgeForForcedDisposal(renderBridge);
  publishDeferredReleaseFn(renderBridge, {
    status: 'native-webgpu-surface-resource-release-force-disposing',
    reason
  });
  for (const request of queue) {
    if (typeof request.release === 'function') {
      request.release();
      continue;
    }
    releaseResourcesFn({
      surfaceDraw: request.surfaceDraw ?? null,
      resourceOwner: request.resourceOwner ?? null,
      renderBridge: request.renderBridge === renderBridge
        ? null
        : (request.renderBridge ?? null),
      clearOverlay: false,
      removeCanvas: false,
      status: request.status ?? 'native-webgpu-surface-forced-deferred-resource-release',
      deferNativeValidationRelease: false
    });
  }
}

export function releaseSphResidentSurfaceDrawResourcesRecord({
  surfaceDraw = null,
  resourceOwner = null,
  renderBridge = null,
  validationBridge = null,
  clearOverlay = false,
  removeCanvas = false,
  status = 'surface-draw-overlay-resources-released',
  deferNativeValidationRelease = true,
  forceNativeRelease = false,
  forceDrainFn = () => {},
  isReleaseBlockedFn = () => false,
  deferReleaseFn = () => false,
  releasedResourceObjects = null,
  markProgressFn = () => {},
  destroyExtensionTranslationOnceFn = () => {},
  releaseExtensionResultOnceFn = () => {},
  additionalTranslationBridge = null,
  releaseAdditionalTranslationsFn = () => {},
  scene = null,
  clearOverlayCanvasFn = () => {},
  destroyRefractionTargetSetFn = () => {},
  clearRefractionTargetBindingsFn = () => {},
  activeRenderBridge = null,
  cherenkovDevice = null,
  disposeCherenkovRendererFn = () => {}
} = {}) {
  const nativeValidationBridge = renderBridge || validationBridge;
  if (forceNativeRelease) {
    forceDrainFn(nativeValidationBridge, status);
  }
  if (
    deferNativeValidationRelease
    && isReleaseBlockedFn(nativeValidationBridge)
    && deferReleaseFn(nativeValidationBridge, {
      surfaceDraw,
      resourceOwner,
      renderBridge,
      clearOverlay,
      removeCanvas,
      status
    })
  ) {
    return;
  }
  const releaseResourceObjectOnce = (resource, release) => {
    if (!resource || typeof resource !== 'object') return;
    if (releasedResourceObjects?.has(resource)) return;
    releasedResourceObjects?.add(resource);
    try {
      release(resource);
    } catch (error) {
      markProgressFn('native-surface-resource-release-error', {
        stage: 'native-surface-resource-retirement',
        reason: error instanceof Error ? error.message : String(error)
      });
    }
  };
  const releaseSurfaceDrawBundle = (bundle, {
    exactTranslation = null,
    exactSurfaceDrawExecution = null,
    exactSurfaceVerticesExecution = null,
    exactExtensionSurfaceResult = null
  } = {}) => {
    if (!bundle) return;
    const publicTranslation = bundle.extensionSurfaceTranslation ?? null;
    const translation = exactTranslation ?? publicTranslation;
    if (translation) {
      destroyExtensionTranslationOnceFn(translation, status);
      if (publicTranslation && publicTranslation !== translation) {
        destroyExtensionTranslationOnceFn(publicTranslation, status);
      }
      if (
        exactSurfaceDrawExecution
        && bundle.surfaceDraw
        && bundle.surfaceDraw !== exactSurfaceDrawExecution
      ) {
        releaseResourceObjectOnce(bundle.surfaceDraw, (execution) => {
          execution.releaseSurfaceDrawBufferLeases?.({ status });
          execution.destroySurfaceDrawBuffers?.({
            releaseLeases: true,
            reason: status
          });
        });
      }
      if (
        exactSurfaceVerticesExecution
        && bundle.surfaceVertices
        && bundle.surfaceVertices !== exactSurfaceVerticesExecution
      ) {
        releaseResourceObjectOnce(bundle.surfaceVertices, (execution) => {
          execution.releaseSurfaceVertexBufferLeases?.({ status });
          execution.destroySurfaceVertexBuffers?.({
            releaseLeases: true,
            reason: status
          });
        });
      }
    } else {
      releaseResourceObjectOnce(
        exactSurfaceDrawExecution ?? bundle.surfaceDraw,
        (execution) => {
          execution.releaseSurfaceDrawBufferLeases?.({ status });
          execution.destroySurfaceDrawBuffers?.({ releaseLeases: true, reason: status });
        }
      );
      releaseResourceObjectOnce(
        exactSurfaceVerticesExecution ?? bundle.surfaceVertices,
        (execution) => {
          execution.releaseSurfaceVertexBufferLeases?.({ status });
          execution.destroySurfaceVertexBuffers?.({ releaseLeases: true, reason: status });
        }
      );
    }
    releaseResourceObjectOnce(bundle.renderFieldExecution, (execution) => {
      execution.releaseRenderFieldBufferLeases?.({ status });
      execution.destroyRenderFieldBuffers?.({ releaseLeases: true, reason: status });
    });
    releaseExtensionResultOnceFn(
      exactExtensionSurfaceResult ?? bundle.extensionSurfaceResult
    );
    if (
      exactExtensionSurfaceResult
      && bundle.extensionSurfaceResult
      && bundle.extensionSurfaceResult !== exactExtensionSurfaceResult
    ) {
      releaseExtensionResultOnceFn(bundle.extensionSurfaceResult);
    }
  };
  const releaseOwner = (owner) => {
    if (!owner || typeof owner !== 'object') return;
    if (releasedResourceObjects?.has(owner)) return;
    releasedResourceObjects?.add(owner);
    if (owner.surfaceDraw) {
      releaseSurfaceDrawBundle(owner.surfaceDraw, {
        exactTranslation: owner.translation,
        exactSurfaceDrawExecution: owner.surfaceDrawExecution,
        exactSurfaceVerticesExecution: owner.surfaceVerticesExecution,
        exactExtensionSurfaceResult: owner.extensionSurfaceResult
      });
    } else {
      destroyExtensionTranslationOnceFn(owner.translation, status);
      releaseExtensionResultOnceFn(owner.extensionSurfaceResult);
    }
  };
  const bridgeOwners = renderBridge
    ? takeNativeSurfaceResourceOwners(renderBridge, { includeActive: true })
    : [];
  if (renderBridge) {
    renderBridge.released = true;
    renderBridge.envMapPendingUrl = null;
    if (additionalTranslationBridge === renderBridge) {
      releaseAdditionalTranslationsFn(status, renderBridge);
    }
    if (renderBridge.threeSurfaceGroup) {
      scene?.remove?.(renderBridge.threeSurfaceGroup);
      renderBridge.threeSurfaceGroup.traverse?.((object) => {
        if (!object?.isMesh && !object?.isPoints) return;
        object.geometry?.dispose?.();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          material?.map?.dispose?.();
          material?.alphaMap?.dispose?.();
          material?.dispose?.();
        }
      });
      renderBridge.threeSurfaceGroup = null;
      renderBridge.threeMeshes = [];
      renderBridge.threeMeshCount = 0;
    }
    if (clearOverlay) clearOverlayCanvasFn(renderBridge);
    renderBridge.cameraBuffer?.destroy?.();
    renderBridge.opticalGpuBuffers?.recordsBuffer?.destroy?.();
    renderBridge.opticalGpuBuffers?.spectralSamplesBuffer?.destroy?.();
    renderBridge.fieldGradientDummyBuffer?.destroy?.();
    renderBridge.temperatureDummyBuffer?.destroy?.();
    renderBridge.refractionDummyTexture?.destroy?.();
    renderBridge.refractionBackfaceDummyTexture?.destroy?.();
    destroyRefractionTargetSetFn(renderBridge.refractionTargetSet);
    clearRefractionTargetBindingsFn(renderBridge);
    renderBridge.envDummyTexture?.destroy?.();
    renderBridge.envMapTexture?.destroy?.();
    renderBridge.backgroundImageTexture?.destroy?.();
    renderBridge.backgroundImageRenderer?.uniformBuffer?.destroy?.();
    for (const texture of renderBridge.retiredBackgroundImageTextures || []) {
      texture?.destroy?.();
    }
    renderBridge.boxWireframe?.uniformBuffer?.destroy?.();
    for (const buffer of renderBridge.additionalSurfaceCameraBuffers?.values?.() || []) {
      buffer?.destroy?.();
    }
    renderBridge.additionalSurfaceCameraBuffers?.clear?.();
    renderBridge.depthTexture?.destroy?.();
    renderBridge.oitAccumTexture?.destroy?.();
    renderBridge.oitRevealTexture?.destroy?.();
    if (renderBridge.pixelValidationPending) {
      renderBridge.pixelValidationAbandoned = true;
    } else {
      renderBridge.pixelValidationTexture?.destroy?.();
      renderBridge.pixelValidationReadbackBuffer?.destroy?.();
    }
    if (renderBridge.offscreenValidationPending) {
      renderBridge.offscreenValidationAbandoned = true;
    } else {
      renderBridge.offscreenValidationTexture?.destroy?.();
      renderBridge.offscreenValidationDepthTexture?.destroy?.();
      renderBridge.offscreenValidationReadbackBuffer?.destroy?.();
    }
    if (renderBridge.renderRowsBufferOwned) {
      renderBridge.renderRowsBuffer?.destroy?.();
    }
    renderBridge.drawState = null;
    renderBridge.renderRowDrawState = null;
    renderBridge.cameraBuffer = null;
    renderBridge.opticalGpuBuffers = null;
    renderBridge.fieldGradientDummyBuffer = null;
    renderBridge.temperatureDummyBuffer = null;
    renderBridge.refractionDummyTexture = null;
    renderBridge.refractionBackfaceDummyTexture = null;
    renderBridge.refractionBackfaceDummyView = null;
    renderBridge.refractionOpaqueDepthDummyTexture = null;
    renderBridge.refractionOpaqueDepthDummyView = null;
    renderBridge.envDummyTexture = null;
    renderBridge.envMapTexture = null;
    renderBridge.envMapView = null;
    renderBridge.envMapFailedUrl = null;
    renderBridge.backgroundImageTexture = null;
    renderBridge.backgroundImageRenderer = null;
    renderBridge.retiredBackgroundImageTextures = null;
    renderBridge.boxWireframe = null;
    renderBridge.additionalSurfaceCameraBuffers = null;
    renderBridge.depthTexture = null;
    renderBridge.oitAccumTexture = null;
    renderBridge.oitRevealTexture = null;
    renderBridge.pixelValidationTexture = null;
    renderBridge.pixelValidationReadbackBuffer = null;
    renderBridge.offscreenValidationTexture = null;
    renderBridge.offscreenValidationDepthTexture = null;
    renderBridge.offscreenValidationReadbackBuffer = null;
    renderBridge.renderRowsBuffer = null;
    renderBridge.renderRowsBufferOwned = false;
    const releasedBridgeDevice = renderBridge.device
      ? unwrapWebGpuCacheDevice(renderBridge.device)
      : null;
    const activeBridgeStillUsesCherenkovDevice = Boolean(
      activeRenderBridge
      && activeRenderBridge !== renderBridge
      && activeRenderBridge.device
      && unwrapWebGpuCacheDevice(activeRenderBridge.device) === cherenkovDevice
    );
    if (
      releasedBridgeDevice
      && cherenkovDevice
      && releasedBridgeDevice === cherenkovDevice
      && !activeBridgeStillUsesCherenkovDevice
    ) {
      disposeCherenkovRendererFn();
    }
    renderBridge.device = null;
    renderBridge.status = status;
    renderBridge.lastRenderStatus = status;
    if (removeCanvas && renderBridge.canvas?.parentNode) {
      renderBridge.canvas.parentNode.removeChild(renderBridge.canvas);
    }
    if (renderBridge === activeRenderBridge && scene?.userData) {
      scene.userData.sphResidentSurfaceDrawRenderBridge = renderBridge;
    }
  }
  releaseOwner(resourceOwner);
  for (const owner of bridgeOwners) releaseOwner(owner);
  releaseSurfaceDrawBundle(surfaceDraw);
}

export function releasePreviousSphResidentSurfaceDrawResourcesRecord(
  previousSurfaceDraw,
  previousRenderBridge,
  {
    activeSurfaceDraw = null,
    activeRenderBridge = null,
    retireResourceOwnerFn = () => {},
    publishDeferredReleaseFn = () => {},
    releaseResourcesFn = () => {},
    nativeConsumerBridgeMode = DEFAULT_NATIVE_CONSUMER_BRIDGE_MODE
  } = {}
) {
  if (!previousSurfaceDraw && !previousRenderBridge) return;
  if (previousRenderBridge && previousRenderBridge === activeRenderBridge) {
    const previousSurfaceDrawExecution = previousSurfaceDraw?.surfaceDraw ?? null;
    const retiredOwners = takeNativeSurfaceResourceOwners(previousRenderBridge);
    const activeOwner = previousRenderBridge.activeSurfaceResourceOwner ?? null;
    const activeExecution = activeOwner?.surfaceDrawExecution ?? null;
    const drawStateExecution = previousRenderBridge.drawState
      ?.surfaceDrawExecution ?? null;
    const retainedSharedExecutionOwners = [];
    const retiredExecutions = new Set();
    for (const owner of retiredOwners) {
      if (
        owner?.surfaceDrawExecution
        && (
          owner.surfaceDrawExecution === activeExecution
          || owner.surfaceDrawExecution === drawStateExecution
        )
      ) {
        retainedSharedExecutionOwners.push(owner);
        continue;
      }
      retiredExecutions.add(owner?.surfaceDrawExecution ?? null);
      retireResourceOwnerFn(
        previousRenderBridge,
        owner,
        'native-webgpu-surface-generation-retired-after-bridge-swap'
      );
    }
    if (retainedSharedExecutionOwners.length > 0) {
      const pendingOwners = Array.isArray(
        previousRenderBridge.retiredSurfaceResourceOwners
      )
        ? previousRenderBridge.retiredSurfaceResourceOwners
        : [];
      for (const owner of retainedSharedExecutionOwners) {
        if (!pendingOwners.includes(owner)) pendingOwners.push(owner);
      }
      previousRenderBridge.retiredSurfaceResourceOwners = pendingOwners;
    }
    if (
      previousRenderBridge.rendererBridge === nativeConsumerBridgeMode
      && previousSurfaceDrawExecution
      && (
        activeOwner?.surfaceDrawExecution === previousSurfaceDrawExecution
        || nativeSurfaceDrawStateUsesExecution(
          previousRenderBridge.drawState,
          previousSurfaceDrawExecution
        )
      )
    ) {
      previousRenderBridge.nativeSurfaceActiveGenerationRetained = true;
      previousRenderBridge.nativeSurfaceActiveGenerationRetentionReason =
        'surface-draw-metadata-swapped-engine-bridge-active-generation';
      publishDeferredReleaseFn(previousRenderBridge, {
        status: 'native-webgpu-surface-active-generation-retained',
        reason: previousRenderBridge.nativeSurfaceActiveGenerationRetentionReason
      });
      return;
    }
    if (retiredExecutions.has(previousSurfaceDrawExecution)) return;
    releaseResourcesFn({
      surfaceDraw: previousSurfaceDraw,
      renderBridge: null,
      validationBridge: previousRenderBridge,
      clearOverlay: false,
      status: 'surface-draw-metadata-swapped-engine-bridge-retained'
    });
    return;
  }
  if (
    previousSurfaceDraw === activeSurfaceDraw
    && previousRenderBridge === activeRenderBridge
  ) {
    return;
  }
  releaseResourcesFn({
    surfaceDraw: previousSurfaceDraw,
    renderBridge: previousRenderBridge,
    clearOverlay: false,
    status: 'surface-draw-overlay-swapped-out'
  });
}

export function encodeAndSubmitNativeSurfaceTemperatureRowsRecord({
  device,
  extensionExecution,
  descriptor,
  translation = null,
  commandBufferBatch = null,
  label = 'ulg-native-surface-temperature',
  drawAdmissionRecords = null,
  temperatureBufferPublications = null,
  temperatureLineageRecords = null,
  hasSpatialLineageClaimFn = () => false,
  validateBufferVolumeSuccessorLineageFn = () => false,
  validateExtensionExecutionSuccessorLineageFn = () => false,
  validateDrawAdmissionFn = () => false
} = {}) {
  const rawExecution = extensionExecution?.extensionExecution || extensionExecution;
  const result = rawExecution?.result || null;
  const surfaceAdmission = drawAdmissionRecords?.get(
    translation?.surfaceDraw
  ) ?? null;
  const publicSourceFamily =
    descriptor?.schroederSpatialSourceFamily
    ?? translation?.schroederSpatialSourceFamily
    ?? translation?.surfaceDraw?.schroederSpatialSourceFamily
    ?? null;
  const sourceFamily = surfaceAdmission?.sourceFamily ?? publicSourceFamily;
  const hasPublicSuccessorClaim = Boolean(
    hasSpatialLineageClaimFn(descriptor)
    || hasSpatialLineageClaimFn(translation)
    || hasSpatialLineageClaimFn(translation?.surfaceDraw)
  );
  if (surfaceAdmission || hasPublicSuccessorClaim) {
    if (
      !surfaceAdmission
      || !sourceFamily
      || surfaceAdmission.descriptor !== descriptor
      || surfaceAdmission.rawExecution !== rawExecution
      || !validateBufferVolumeSuccessorLineageFn(
        descriptor,
        { device, sourceFamily }
      )
      || !validateExtensionExecutionSuccessorLineageFn(
        rawExecution,
        { device, sourceFamily, descriptor }
      )
      || translation?.schroederSpatialSourceFamily !== sourceFamily
      || !validateDrawAdmissionFn(translation?.surfaceDraw)
    ) {
      throw new TypeError(
        'native surface temperature encoding requires exact active successor extraction and surface lineage'
      );
    }
  }
  const positionDescriptor = result?.outputDescriptors?.rows?.position
    || result?.rowMetadata?.position
    || null;
  const positionBuffer = positionDescriptor?.buffer
    || result?.outputDescriptors?.retainedBuffers?.position
    || result?.buffer
    || null;
  const actualVertexCounterBuffer = result?.actualVertexCounterBuffer
    || result?.vertexCounterBuffer
    || null;
  const conservativeVertexRowCount = Math.max(
    0,
    Math.round(Number(positionDescriptor?.rowCount ?? result?.vertexCount) || 0)
  );
  const positionStrideFloats = Math.max(
    0,
    Math.round(Number(
      positionDescriptor?.rowStrideFloats ?? result?.vertexStrideFloats
    ) || 0)
  );
  const positionBufferByteLength = Math.max(
    0,
    Math.round(Number(
      positionDescriptor?.bufferByteLength
        ?? result?.bufferByteLength
        ?? positionBuffer?.size
    ) || 0)
  );
  const actualVertexCounterBufferByteLength = Math.max(
    0,
    Math.round(Number(
      result?.actualVertexCounterBufferByteLength
        ?? result?.vertexCounterBufferByteLength
        ?? actualVertexCounterBuffer?.size
    ) || 0)
  );
  if (!Object.prototype.hasOwnProperty.call(result || {}, 'surfaceGenerationId')) {
    throw new TypeError('native surface result must author surfaceGenerationId');
  }
  if (!Object.prototype.hasOwnProperty.call(result || {}, 'volumeGenerationId')) {
    throw new TypeError('native surface result must author volumeGenerationId');
  }
  if (
    !positionBuffer
    || !actualVertexCounterBuffer
    || conservativeVertexRowCount <= 0
    || positionStrideFloats < 3
  ) {
    throw new TypeError(
      'native surface temperature encoding requires compact positions and the GPU vertex counter'
    );
  }
  const sharedCommandEncoder = commandBufferBatch?.commandEncoder ?? null;
  const commandEncoder = sharedCommandEncoder || device.createCommandEncoder({
    label: `${label}-command-encoder`
  });
  let temperatureRows = null;
  try {
    temperatureRows = encodeNativeSurfaceTemperatureRowsWebGpu({
      device,
      commandEncoder,
      compactPositions: {
        buffer: positionBuffer,
        byteLength: positionBufferByteLength,
        rowCount: conservativeVertexRowCount,
        strideFloats: positionStrideFloats,
        surfaceGenerationId: result.surfaceGenerationId,
        volumeGenerationId: result.volumeGenerationId
      },
      actualVertexCounter: {
        buffer: actualVertexCounterBuffer,
        byteLength: actualVertexCounterBufferByteLength
      },
      renderField: {
        buffer: descriptor?.scalarBuffer || null,
        byteLength: descriptor?.scalarBufferByteLength,
        dims: descriptor?.dims,
        scalarStrides: descriptor?.scalarStrides,
        scalarOffsetFloats: descriptor?.scalarOffset ?? 0,
        volumeGenerationId: result.volumeGenerationId
      },
      generation: {
        surfaceGenerationId: result.surfaceGenerationId,
        volumeGenerationId: result.volumeGenerationId
      },
      label
    });
    let pendingTemperatureRecord = null;
    let destroyMethod = null;
    if (sourceFamily) {
      if (typeof temperatureRows.destroy !== 'function') {
        throw new TypeError(
          'native successor surface temperature rows require an authenticated destroy method'
        );
      }
      const destroyTemperatureRows = temperatureRows.destroy.bind(temperatureRows);
      destroyMethod = (...args) => {
        if (pendingTemperatureRecord) {
          pendingTemperatureRecord.active = false;
        }
        return destroyTemperatureRows(...args);
      };
      temperatureRows.destroy = destroyMethod;
      if (temperatureRows.destroy !== destroyMethod) {
        throw new TypeError(
          'native successor surface temperature destroy method is not writable'
        );
      }
    }
    if (commandBufferBatch?.entries && Array.isArray(commandBufferBatch.entries)) {
      commandBufferBatch.entries.push({
        commandBuffer: sharedCommandEncoder ? null : commandEncoder.finish(),
        temperatureRows
      });
    } else {
      device.queue.submit([commandEncoder.finish()]);
    }
    temperatureRows.integrationSubmitCount = 1;
    temperatureRows.integrationSubmitStatus =
      'native-surface-temperature-command-submitted';
    if (sourceFamily) {
      const lineageState = nativeSurfaceTemperatureLineageState(temperatureRows);
      const record = {
        active: true,
        device,
        sourceFamily,
        descriptor,
        rawExecution,
        result,
        positionBuffer,
        actualVertexCounterBuffer,
        scalarBuffer: descriptor.scalarBuffer,
        surfaceGenerationId: result.surfaceGenerationId,
        volumeGenerationId: result.volumeGenerationId,
        temperatureRows,
        translation,
        destroyMethod,
        ...lineageState
      };
      pendingTemperatureRecord = record;
      const priorRecord = temperatureBufferPublications?.get(
        record.temperatureRowsBuffer
      );
      if (priorRecord && priorRecord !== record) priorRecord.active = false;
      temperatureBufferPublications?.set(record.temperatureRowsBuffer, record);
      temperatureLineageRecords?.set(temperatureRows, record);
    }
    return temperatureRows;
  } catch (error) {
    temperatureRows?.destroy?.();
    throw error;
  }
}

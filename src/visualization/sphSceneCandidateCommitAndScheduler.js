import {
  schroederSolidRigidFamilyForUpload
} from '../runtime/sph/schroederSolidRigidLane.js';
import {
  mlsMpmGpuParticleUploadMatchesDevice,
  sphGpuParticleUploadExactEnergyRows,
  sphGpuParticleUploadMatchesDevice
} from '../runtime/sph/sphGpuBuffers.js';
import {
  clearSphNuclearCherenkovState,
  encodeSphNuclearDecayAndCherenkovTick,
  latestSphNuclearCherenkovState,
  nuclearCherenkovDescriptorSignature,
  seedSphNuclearCherenkovSources
} from '../runtime/sph/sphNuclearCherenkovGpu.js';
import {
  unwrapWebGpuCacheDevice
} from '../runtime/webgpuComputeLayout.js';
import {
  createNativeSurfaceCommittedFinisher,
  createNativeSurfaceLatestValidationScheduler,
  installNativeSurfaceResourceOwner,
  markNativeSurfaceDeviceLostForCurrentOwners,
  nativeSurfaceBridgeFailureReason,
  resolveNativeSurfaceSubmitFailureAction,
  resolveNativeSurfaceSubmitSynchronization,
  resolveNativeSurfaceSuccessorPromotion
} from './nativeSurfaceResourceLifecycle.js';

export function tickPageNativeNuclearCherenkovForExecutionRecord(ctx, activeDevice, executionResult, totalDtS) {
  const sphUpload =
    executionResult?.nextParticleUploads?.sphParticleUpload
    ?? executionResult?.finalStep?.nextParticleUploads?.sphParticleUpload
    ?? executionResult?.sphParticleUpload
    ?? null;
  const resolvedDevice = sphUpload?.device || activeDevice;
  if (!resolvedDevice) return null;
  const unwrappedDevice = unwrapWebGpuCacheDevice(resolvedDevice);
  const hasSources = Boolean(
    ctx.currentNuclearCherenkovSources
    && Array.isArray(ctx.currentNuclearCherenkovSources.sources)
    && ctx.currentNuclearCherenkovSources.sources.length > 0
  );
  if (!hasSources) {
    if (latestSphNuclearCherenkovState(unwrappedDevice)?.activeSourceCount > 0) {
      clearSphNuclearCherenkovState(unwrappedDevice);
    }
    ctx.sphNativeNuclearDevices.delete(unwrappedDevice);
    ctx.sphNativeNuclearSeedResetPending = false;
    return null;
  }
  if (
    !sphUpload?.stateBuffer
    || !sphUpload?.identityBuffer
    || !(Number(sphUpload.particleCount) > 0)
    || !sphGpuParticleUploadMatchesDevice(sphUpload, resolvedDevice)
  ) {
    return null;
  }
  try {
    ctx.sphNativeNuclearDevices.add(unwrappedDevice);
    // Rely strictly on the rigid family bound to THIS upload (never fall back to
    // a stale cross-preset global family that hasn't been GC-finalized yet).
    const activeRigidFamily = schroederSolidRigidFamilyForUpload(sphUpload) ?? null;
    const wantSig = nuclearCherenkovDescriptorSignature(ctx.currentNuclearCherenkovSources);
    const existingState = latestSphNuclearCherenkovState(unwrappedDevice);
    if (
      ctx.sphNativeNuclearSeedResetPending
      || !(existingState?.activeSourceCount > 0)
      || (wantSig && existingState?.descriptorSignature !== wantSig)
    ) {
      seedSphNuclearCherenkovSources(unwrappedDevice, {
        nuclearDescriptor: ctx.currentNuclearCherenkovSources
      });
      ctx.sphNativeNuclearSeedResetPending = false;
    }
    const exactEnergyRec = sphGpuParticleUploadExactEnergyRows(sphUpload);
    const nuclearEncoder = unwrappedDevice.createCommandEncoder({
      label: 'ulg-page-native-nuclear-decay-and-cherenkov-step-tick'
    });
    const nuclearStatus = encodeSphNuclearDecayAndCherenkovTick(
      unwrappedDevice,
      nuclearEncoder,
      {
        stateBuffer: sphUpload.stateBuffer,
        identityBuffer: sphUpload.identityBuffer,
        exactEnergyBuffer: exactEnergyRec?.energyBuffer ?? null,
        rigidFamily: activeRigidFamily,
        particleCount: sphUpload.particleCount,
        dtS: Math.max(0, Number(totalDtS) || 0),
        nuclearDescriptor: ctx.currentNuclearCherenkovSources
      }
    );
    if (nuclearStatus) {
      unwrappedDevice.queue.submit([nuclearEncoder.finish()]);
      ctx.scene.userData.sphNuclearCherenkovStatus = nuclearStatus;
      globalThis.__ulgNuclearCherenkovStatus = nuclearStatus;
    }
    return nuclearStatus;
  } catch {
    return latestSphNuclearCherenkovState(unwrappedDevice)?.lastSnapshot ?? null;
  }
}

export async function commitStagedSphResidentSurfaceDrawCandidateRecord(ctx, 
  residentDraw,
  additionalPlan,
  {
    preparation = null,
    foregroundValidation: suppliedForegroundValidation = null,
    publicationAdmission = null
  } = {}
) {
  const resolvedPreparation = preparation
    || ctx.prepareStagedSphResidentSurfaceDrawCandidateCommit(
      residentDraw,
      additionalPlan
    );
  const {
    record,
    preparedResourceOwner
  } = resolvedPreparation;
  let {
    reselectedProxyBackend
  } = resolvedPreparation;
  if (
    resolvedPreparation.residentDraw !== residentDraw
    || resolvedPreparation.additionalPlan !== additionalPlan
    || ctx.stagedSphResidentSurfaceDrawCandidates.get(residentDraw) !== record
    || record.commitPreparation !== resolvedPreparation
    || record.renderBridgeCandidate !== resolvedPreparation.renderBridgeCandidate
    || ctx.stagedSphNativeSurfaceRenderBridgeCandidates.get(
      resolvedPreparation.renderBridgeCandidate
    ) !== resolvedPreparation.renderBridgeRecord
    || record.device !== resolvedPreparation.device
  ) {
    throw new TypeError(
      'staged native surface candidate commit preparation is stale'
    );
  }
  const foregroundValidation = suppliedForegroundValidation
    || await ctx.validateStagedSphNativeSurfaceCandidateForeground({
      bridge: record.renderBridgeCandidate,
      candidateGeneration: preparedResourceOwner.generation,
      candidateProxyInputs: resolvedPreparation.candidateProxyInputs ?? null
    });
  if (typeof publicationAdmission === 'function') {
    const admission = publicationAdmission({
      preparation: resolvedPreparation,
      foregroundValidation,
      residentDraw,
      additionalPlan,
      record
    });
    if (admission !== true && admission?.admitted !== true) {
      const error = new TypeError(
        admission?.reason
        || 'native surface candidate lost exact publication lineage'
      );
      error.code = 'ERR_NATIVE_SURFACE_PUBLICATION_LINEAGE';
      error.nativeSurfacePublicationAdmission = admission || null;
      throw error;
    }
  }
  const successorPromotion = resolveNativeSurfaceSuccessorPromotion({
    candidateGeneration: preparedResourceOwner.generation,
    latestCandidateGeneration: ctx.sphResidentNativeSurfaceResourceGeneration,
    foregroundValidationStatus: foregroundValidation.status,
    foregroundValidationGeneration:
      foregroundValidation.resourceGeneration,
    foregroundValidationNonzeroPixelCount:
      foregroundValidation.nonzeroPixelCount,
    foregroundValidationProofKind:
      foregroundValidation.foregroundProofKind,
    foregroundValidationGpuFenceSatisfied:
      foregroundValidation.gpuFenceSatisfied,
    foregroundValidationSameQueueSubmissionBoundary:
      foregroundValidation.sameQueueSubmissionBoundary,
    foregroundValidationSubmittedDrawCount:
      foregroundValidation.submittedDrawCount
  });
  record.foregroundValidation = foregroundValidation;
  record.successorPromotion = successorPromotion;
  residentDraw.nativeSurfaceCandidateForegroundValidation =
    foregroundValidation;
  residentDraw.nativeSurfaceSuccessorPromotion = successorPromotion;
  record.renderBridgeCandidate.nativeSurfaceSuccessorPromotion =
    successorPromotion;
  ctx.scene.userData.sphNativeSurfaceSuccessorPromotion = successorPromotion;
  ctx.renderer.userData.sphNativeSurfaceSuccessorPromotion = successorPromotion;
  if (!successorPromotion.promoteCandidate) {
    residentDraw.sceneCommitStatus =
      'native-surface-successor-retained-previous-presentation';
    ctx.discardStagedSphResidentSurfaceDrawCandidate(
      residentDraw,
      additionalPlan,
      successorPromotion.status
    );
    const error = new TypeError(
      foregroundValidation.reason
      || successorPromotion.reason
      || 'native surface successor failed presentation admission validation'
    );
    error.code = 'ERR_NATIVE_SURFACE_SUCCESSOR_NOT_PROMOTED';
    error.nativeSurfaceSuccessorPromotion = successorPromotion;
    throw error;
  }
  const validatedProxyDrawSource =
    record.renderBridgeCandidate?.residentRenderSource
      ?.schroederRenderProxyDrawSource
    ?? record.renderBridgeCandidate?.schroederRenderProxyDrawSource
    ?? null;
  if (validatedProxyDrawSource) {
    reselectedProxyBackend = ctx.resolveSchroederRenderProxyBackendSelection({
      drawSource: validatedProxyDrawSource,
      rendererCapability: {
        ...record.visibleConsumerRendererCapability,
        nativeSurfaceConsumerCandidateForegroundValidationStatus:
          foregroundValidation.status,
        nativeSurfaceConsumerCandidateForegroundProofKind:
          foregroundValidation.foregroundProofKind,
        nativeSurfaceConsumerCandidateForegroundGpuFenceSatisfied:
          foregroundValidation.gpuFenceSatisfied === true,
        nativeSurfaceConsumerCandidateForegroundSameQueueSubmissionBoundary:
          foregroundValidation.sameQueueSubmissionBoundary === true,
        nativeSurfaceConsumerCandidateForegroundSubmittedDrawCount:
          foregroundValidation.submittedDrawCount,
        nativeSurfaceConsumerCandidateForegroundResourceGeneration:
          foregroundValidation.resourceGeneration,
        nativeSurfaceConsumerCandidateSchroederProxySubmission:
          foregroundValidation.schroederProxySubmission ?? null
      },
      renderBridgeMode: residentDraw.visibleRendererBridge,
      renderBridgeStatus: residentDraw.renderBridgeStatus,
      pixelValidationStatus:
        record.renderBridgeCandidate?.pixelValidationStatus ?? 'not-run',
      backendPreference:
        ctx.scene.userData.sphSchroederRenderProxyOverlayEnabled === true
          ? 'auto'
          : 'disabled',
      source:
        'resident-native-surface-same-queue-composite-submission-admitted'
    });
  }
  const previousPublishedSurfaceDraw = ctx.sphResidentSurfaceDraw;
  let renderBridge = null;
  let firstFrameSubmitted = false;
  const committedFinisher = createNativeSurfaceCommittedFinisher();
  const postSubmitErrors = committedFinisher.errors;
  const recordPostSubmitError = committedFinisher.record;
  const bestEffortPostSubmit = committedFinisher.run;
  try {
    renderBridge = ctx.activateSphNativeSurfaceRenderBridgeCandidate(
      record.renderBridgeCandidate
    );
    ctx.prepareSphNativeWebGpuSurfaceForegroundValidationGeneration(
      renderBridge,
      preparedResourceOwner.generation,
      { reason: 'native-surface-complete-composite-provisional-generation' }
    );
    ctx.sphResidentSurfaceDraw = residentDraw;
    ctx.scene.userData.sphResidentSurfaceDraw = residentDraw;
    const stagedPresentation = foregroundValidation.stagedPresentation
      ? ctx.presentStagedSphNativeSurfaceCandidateComposite({
        bridge: renderBridge,
        residentDraw,
        record,
        candidateGeneration: preparedResourceOwner.generation,
        foregroundValidation
      })
      : null;
    firstFrameSubmitted = stagedPresentation
      ? stagedPresentation.submitted === true
      : ctx.renderSphResidentSurfaceDrawOverlay({
        reason: 'native-webgpu-surface-complete-composite-provisional-commit',
        allowSerializedRefreshCommit: true
      });
    if (!firstFrameSubmitted) {
      const failureReason = stagedPresentation?.reason
        || renderBridge?.lastRenderSkipReason
        || 'native surface staged composite visible copy was not submitted';
      const error = new TypeError(
        stagedPresentation?.failureCode
          ? `${stagedPresentation.failureCode}: ${failureReason}`
          : failureReason
      );
      if (stagedPresentation?.failureCode) {
        error.code = stagedPresentation.failureCode;
        error.nativeSurfaceCandidatePresentationChangedKey =
          stagedPresentation.changedKey ?? null;
        error.nativeSurfaceCandidatePresentationCameraOnly =
          stagedPresentation.cameraOnly === true;
      }
      throw error;
    }
  } catch (error) {
    // Preserve the structured, pre-submit failure classification on the
    // exact staged record. The generic latest-wins scheduler intentionally
    // serializes terminal failures to strings, so this is the only place a
    // mounted recovery can distinguish the narrowly retryable camera
    // snapshot drift from every other fail-closed publication error.
    record.nativeSurfaceCandidateTerminalFailure = Object.freeze({
      schema: 'peercompute.ulg.sph-native-surface-candidate-terminal-failure.v0',
      failureCode: typeof error?.code === 'string' ? error.code : null,
      changedKey: error?.nativeSurfaceCandidatePresentationChangedKey ?? null,
      cameraOnly:
        error?.nativeSurfaceCandidatePresentationCameraOnly === true,
      reason: error instanceof Error ? error.message : String(error),
      recordedAtMs: ctx.nowMs()
    });
    const transactionRecord =
      ctx.sphNativeSurfaceRenderBridgeTransactionRecord(
        record.renderBridgeCandidate
      );
    const failureAction = resolveNativeSurfaceSubmitFailureAction({
      primaryFrameSubmitted: Boolean(
        transactionRecord?.firstFrameSubmitted
        || record.firstFrameSubmitted
      )
    });
    if (!failureAction.committed) {
      ctx.sphResidentSurfaceDraw = previousPublishedSurfaceDraw;
      ctx.scene.userData.sphResidentSurfaceDraw = previousPublishedSurfaceDraw;
      ctx.rollbackSphNativeSurfaceRenderBridgeCandidate(
        record.renderBridgeCandidate
      );
      ctx.discardStagedSphResidentSurfaceDrawCandidate(
        residentDraw,
        additionalPlan,
        'native-surface-composite-first-frame-failed'
      );
      try {
        ctx.renderSphResidentSurfaceDrawOverlay({
          reason: 'native-webgpu-surface-prior-composite-restored',
          allowSerializedRefreshCommit: true
        });
      } catch {
        // The exact prior bundle remains published even if the device cannot
        // accept the best-effort redraw during this refresh.
      }
      throw error;
    }
    // queue.submit is the point of no return. A diagnostic exception after
    // that latch must flow into the committed no-throw finisher below.
    renderBridge = transactionRecord?.activation?.committedBridge
      ?? renderBridge
      ?? record.renderBridgeCandidate;
    recordPostSubmitError('first-frame-post-submit-tail', error);
  }

  const fallbackAdditionalPublication = {
    draws: additionalPlan.draws,
    retiredTranslations: ctx.sphResidentAdditionalNativeSurfaceTranslations,
    retirementBridge:
      ctx.sphResidentAdditionalNativeSurfaceTranslationBridge || renderBridge
  };
  const finalizedBridge = bestEffortPostSubmit(
    'render-bridge-finalize',
    () => ctx.finalizeSphNativeSurfaceRenderBridgeCandidate(
      record.renderBridgeCandidate
    )
  );
  if (finalizedBridge) renderBridge = finalizedBridge;
  // Even an injected finalizer failure cannot strand the committed receipt
  // or leave the bridge in either staging map.
  const remainingBridgeRecord =
    ctx.stagedSphNativeSurfaceRenderBridgeCandidates.get(
      record.renderBridgeCandidate
    ) ?? null;
  if (remainingBridgeRecord) {
    bestEffortPostSubmit('render-bridge-resource-settlement', () => {
      ctx.settleSphNativeSurfaceProvisionalResourceReceipt(
        remainingBridgeRecord,
        { committed: true }
      );
    });
    ctx.activeSphNativeSurfaceRenderBridgeTransactions.delete(renderBridge);
    ctx.stagedSphNativeSurfaceRenderBridgeCandidates.delete(
      record.renderBridgeCandidate
    );
  }

  bestEffortPostSubmit('resource-owner-install', () => {
    ctx.installSphNativeWebGpuSurfaceResourceOwner(renderBridge, {
      surfaceDraw: residentDraw,
      surfaceDrawExecution: record.surfaceDrawExecution,
      surfaceVerticesExecution: record.surfaceVerticesExecution,
      translation: record.translation,
      extensionSurfaceResult: record.extensionSurfaceResult,
      resourceOwner: preparedResourceOwner
    });
  });
  if (renderBridge.activeSurfaceResourceOwner !== preparedResourceOwner) {
    bestEffortPostSubmit('resource-owner-install-fallback', () => {
      installNativeSurfaceResourceOwner(renderBridge, preparedResourceOwner);
      residentDraw.nativeSurfaceResourceGeneration =
        preparedResourceOwner.generation;
      residentDraw.renderBridgeNativeSurfaceResourceGeneration =
        preparedResourceOwner.generation;
    });
  }

  let additionalPublication = bestEffortPostSubmit(
    'additional-surface-publication',
    () => ctx.publishStagedAdditionalNativeSurfaceDraws(
      additionalPlan,
      renderBridge
    )
  );
  if (!additionalPublication) {
    bestEffortPostSubmit('additional-surface-publication-fallback', () => {
      renderBridge.drawState.additionalSurfaceDraws = additionalPlan.draws;
      ctx.sphResidentAdditionalNativeSurfaceTranslations =
        additionalPlan.acceptedEntries;
      ctx.sphResidentAdditionalNativeSurfaceTranslationBridge =
        additionalPlan.acceptedEntries.length ? renderBridge : null;
      if (Number.isFinite(additionalPlan.generation)) {
        ctx.sphResidentAdditionalNativeSurfaceAttachedGeneration =
          additionalPlan.generation;
      }
      renderBridge.additionalSurfaceAttachStatus =
        'additional-native-surface-complete-composite-committed';
      renderBridge.additionalSurfaceAttachReason = null;
    });
    additionalPublication = fallbackAdditionalPublication;
  }
  if (reselectedProxyBackend) {
    bestEffortPostSubmit('proxy-backend-publication', () => {
      ctx.scene.userData.schroederRenderProxyBackendSelection =
        reselectedProxyBackend;
      ctx.renderer.userData.schroederRenderProxyBackendSelection =
        reselectedProxyBackend;
    });
  }
  ctx.stagedSphResidentSurfaceDrawCandidates.delete(residentDraw);
  residentDraw.sceneCommitStatus =
    'native-surface-complete-composite-committed';
  // A candidate's direct commit frame is allowed to stand in for the
  // post-publication redraw only when it demonstrably drew the complete
  // composite.  Debug clear-only and diagnostic-filtered frames are valid
  // submissions, but intentionally do not contain the normal composite.
  const firstFrameAlreadyIncludesPublishedAdditionalDraws = Boolean(
    firstFrameSubmitted
    && renderBridge?.lastNativeSurfaceDebugMode !== 'clear-only'
    && renderBridge?.lastNativeSurfaceDiagnosticDrawFilterActive !== true
    && Number(
      renderBridge?.lastNativeSurfaceDiagnosticSelectedAdditionalDrawCount
    ) === additionalPlan.draws.length
    && renderBridge?.drawState?.additionalSurfaceDraws === additionalPlan.draws
    && additionalPublication?.draws === additionalPlan.draws
    && (
      !foregroundValidation.stagedPresentation
      || foregroundValidation.stagedPresentation
        ?.schroederProxySubmission?.completeForCandidate === true
    )
  );
  bestEffortPostSubmit('additional-surface-retirement', () => {
    ctx.settlePublishedAdditionalNativeSurfaceDraws(
      renderBridge,
      additionalPublication,
      { firstFrameAlreadyIncludesPublishedAdditionalDraws }
    );
  });
  bestEffortPostSubmit('presentation-admission-publication', () => {
    ctx.publishSphNativeWebGpuSurfaceConsumerCandidateForegroundProof(
      renderBridge,
      {
        status: foregroundValidation.status,
        reason: foregroundValidation.reason,
        foregroundProofKind: foregroundValidation.foregroundProofKind,
        gpuFenceSatisfied: foregroundValidation.gpuFenceSatisfied,
        sameQueueSubmissionBoundary:
          foregroundValidation.sameQueueSubmissionBoundary,
        submittedDrawCount: foregroundValidation.submittedDrawCount,
        resourceGeneration: foregroundValidation.resourceGeneration
      }
    );
    if (
      foregroundValidation.foregroundProofKind
        === 'base-composite-color-difference'
    ) {
      ctx.publishSphNativeWebGpuSurfaceConsumerOffscreenValidation(renderBridge, {
      status: foregroundValidation.status,
      reason: foregroundValidation.reason,
      sample: foregroundValidation.sample,
      nonzeroPixelCount: foregroundValidation.nonzeroPixelCount,
      pixelCount: foregroundValidation.pixelCount,
      width: foregroundValidation.width,
      height: foregroundValidation.height,
      resourceGeneration: foregroundValidation.resourceGeneration
      });
    }
  });
  bestEffortPostSubmit('visible-consumer-publication', () => {
    ctx.refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridge(renderBridge);
  });
  bestEffortPostSubmit('previous-composite-retirement', () => {
    ctx.releasePreviousSphResidentSurfaceDrawResources(
      record.previousResidentSurfaceDraw,
      record.previousResidentRenderBridge
    );
  });
  if (postSubmitErrors.length > 0) {
    renderBridge.nativeSurfaceCompositePostSubmitStatus =
      'committed-with-post-submit-error';
    renderBridge.nativeSurfaceCompositePostSubmitReason =
      postSubmitErrors.map((entry) => `${entry.stage}: ${entry.reason}`).join('; ');
    renderBridge.nativeSurfaceCompositePostSubmitErrors = postSubmitErrors;
    residentDraw.renderBridgePostSubmitStatus =
      renderBridge.nativeSurfaceCompositePostSubmitStatus;
    residentDraw.renderBridgePostSubmitReason =
      renderBridge.nativeSurfaceCompositePostSubmitReason;
  }
  return {
    residentDraw,
    renderBridge,
    additionalSurfaceDraws: additionalPlan.draws
  };
}

export function admitSchroederNativeSurfaceTranslationRecord(ctx, {
  device,
  translation,
  sourceFamily,
  descriptor,
  rawExecution
} = {}) {
  if (!sourceFamily) return null;
  if (!ctx.validateUlgWebGpuMarchingCubesSurfaceSuccessorLineage(
    translation,
    {
      device,
      sourceFamily,
      descriptor,
      extensionExecution: rawExecution
    }
  )) {
    throw new TypeError(
      'native successor surface translation failed exact lineage admission'
    );
  }
  const record = {
    active: true,
    device,
    translation,
    surfaceDraw: translation.surfaceDraw,
    sourceFamily,
    descriptor,
    rawExecution
  };
  ctx.schroederNativeSurfaceDrawAdmissionRecords.set(
    translation.surfaceDraw,
    record
  );
  ctx.schroederNativeSurfaceTranslationAdmissionRecords.set(
    translation,
    record
  );
  return record;
}

export function publishStagedAdditionalNativeSurfaceDrawsRecord(ctx, plan, committedBridge) {
  if (!plan?.staged || plan.complete !== true || !committedBridge?.drawState) {
    throw new TypeError(
      'complete staged additional native surface composite is required'
    );
  }
  const retiredTranslations = ctx.sphResidentAdditionalNativeSurfaceTranslations;
  const retirementBridge =
    ctx.sphResidentAdditionalNativeSurfaceTranslationBridge
    || committedBridge;
  committedBridge.drawState.additionalSurfaceDraws = plan.draws;
  ctx.sphResidentAdditionalNativeSurfaceTranslations = plan.acceptedEntries;
  ctx.sphResidentAdditionalNativeSurfaceTranslationBridge =
    plan.acceptedEntries.length ? committedBridge : null;
  if (Number.isFinite(plan.generation)) {
    ctx.sphResidentAdditionalNativeSurfaceAttachedGeneration = plan.generation;
  }
  committedBridge.additionalSurfaceAttachStatus =
    'additional-native-surface-complete-composite-committed';
  committedBridge.additionalSurfaceAttachReason = null;
  return {
    draws: plan.draws,
    retiredTranslations,
    retirementBridge
  };
}

export function settlePublishedAdditionalNativeSurfaceDrawsRecord(ctx, 
  committedBridge,
  publication,
  { firstFrameAlreadyIncludesPublishedAdditionalDraws = false } = {}
) {
  const completeCompositeAlreadySubmitted = Boolean(
    firstFrameAlreadyIncludesPublishedAdditionalDraws
    && publication?.draws === committedBridge?.drawState?.additionalSurfaceDraws
  );
  if (!completeCompositeAlreadySubmitted) {
    ctx.invalidateSphNativeWebGpuSurfaceFrame(
      committedBridge,
      'complete-native-surface-composite-committed'
    );
  }
  committedBridge.additionalSurfacePublicationRedrawStatus =
    completeCompositeAlreadySubmitted
      ? 'not-required-first-frame-included-complete-staged-composite'
      : 'invalidated-for-post-publication-composite-redraw';
  ctx.retireAdditionalNativeSurfaceTranslationList(
    publication?.retiredTranslations || [],
    publication?.retirementBridge || committedBridge,
    'additional-native-surface-composite-swapped'
  );
  return publication?.draws || [];
}

export function retainSchroederRenderProxyRetainedBufferOwnerRecord(ctx, localResolver) {
  const owner = localResolver?.retainedBufferOwner ?? null;
  const releaseRetainedBuffers = localResolver?.releaseRetainedBuffers;
  if (
    !owner
    || (typeof owner !== 'object' && typeof owner !== 'function')
    || typeof releaseRetainedBuffers !== 'function'
  ) {
    return null;
  }
  let ownerLease = ctx.schroederRenderProxyRetainedBufferOwnerLeases.get(owner);
  if (!ownerLease) {
    ownerLease = {
      owner,
      leaseCount: 0,
      releaseRetainedBuffers,
      released: false
    };
    ctx.schroederRenderProxyRetainedBufferOwnerLeases.set(owner, ownerLease);
  }
  ownerLease.leaseCount += 1;
  const buffers = Object.freeze(
    [...(localResolver.retainedBufferResolver?.values?.() || [])]
      .map((entry) => entry?.buffer || entry?.gpuBuffer || null)
      .filter(Boolean)
  );
  let closed = false;
  let releasing = false;
  const lease = {
    schema:
      'peercompute.ulg.sph-schroeder-render-proxy-retained-buffer-lease.v0',
    owner,
    buffers,
    release(options = {}) {
      if (closed || releasing) return false;
      if (ownerLease.leaseCount <= 1 && !ownerLease.released) {
        releasing = true;
        try {
          ownerLease.releaseRetainedBuffers(options);
        } finally {
          releasing = false;
        }
      }
      closed = true;
      ctx.activeSchroederRenderProxyRetainedBufferLeases.delete(lease);
      ownerLease.leaseCount = Math.max(0, ownerLease.leaseCount - 1);
      if (ownerLease.leaseCount === 0 && !ownerLease.released) {
        ownerLease.released = true;
        ctx.schroederRenderProxyRetainedBufferOwnerLeases.delete(owner);
      }
      return true;
    }
  };
  ctx.activeSchroederRenderProxyRetainedBufferLeases.add(lease);
  return Object.freeze(lease);
}

export function refreshSchroederRenderProxyNativeExecutorForBridgeRecord(ctx, bridge, {
  surfaceDraw = ctx.sphResidentSurfaceDraw,
  reason = 'native-surface-render-pass',
  candidateLocal = false,
  exactDrawSource = undefined,
  exactResidentExecution = undefined,
  exactFinalStep = undefined,
  exactResidentRenderSource = undefined
} = {}) {
  if (!bridge || bridge.rendererBridge !== ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE) {
    return null;
  }
  // No-overlay policy: the Schroeder render proxy is a diagnostic marker
  // layer drawn onto the production canvas. It is opt-in only - and when
  // disabled it must not even build an executor (its signature-cached draw
  // commands bind retained buffers once and were observed frozen at the
  // drop's initial position for the whole run).
  if (ctx.scene.userData.sphSchroederRenderProxyOverlayEnabled !== true) {
    bridge.schroederRenderProxyNativeExecutor?.destroy?.();
    bridge.schroederRenderProxyNativeExecutor = null;
    bridge.schroederRenderProxyNativeExecutorSignature = null;
    bridge.schroederRenderProxyCandidateLocal = candidateLocal === true;
    return null;
  }
  const drawSource = candidateLocal
    ? (exactDrawSource ?? null)
    : (
      ctx.scene.userData.schroederRenderProxyDrawSource
      || ctx.renderer.userData?.schroederRenderProxyDrawSource
      || bridge.schroederRenderProxyDrawSource
      || surfaceDraw?.schroederRenderProxyDrawSource
      || null
    );
  const residentExecution = candidateLocal
    ? (exactResidentExecution ?? null)
    : ctx.mlsMpmResidentSteps;
  const finalStep = candidateLocal
    ? (exactFinalStep ?? residentExecution?.finalStep ?? null)
    : (ctx.mlsMpmResidentSteps?.finalStep || ctx.mlsMpmResidentStep || null);
  bridge.schroederRenderProxyDrawSource = drawSource;
  const localResolver = ctx.createSchroederRenderProxyLocalRetainedBufferResolver({
    residentExecution,
    finalStep,
    source: reason
  });
  bridge.schroederRenderProxyLocalRetainedBufferResolver = localResolver;
  const rendererCapability = ctx.resolveSphNativeWebGpuSurfaceVisibleConsumerCapability({
    bridge,
    surfaceDraw
  });
  const backendSelection = ctx.resolveSchroederRenderProxyBackendSelection({
    drawSource,
    rendererCapability,
    renderBridgeMode: bridge.rendererBridge,
    renderBridgeStatus: bridge.status,
    pixelValidationStatus: bridge.pixelValidationStatus ?? 'not-run',
    source: reason
  });
  bridge.schroederRenderProxyBackendSelection = backendSelection;
  bridge.schroederRenderProxyCandidateLocal = candidateLocal === true;
  bridge.schroederRenderProxyExactResidentExecution =
    candidateLocal ? residentExecution : null;
  bridge.schroederRenderProxyExactFinalStep =
    candidateLocal ? finalStep : null;
  bridge.schroederRenderProxyExactResidentRenderSource =
    candidateLocal ? (exactResidentRenderSource ?? null) : null;
  if (!candidateLocal) {
    ctx.scene.userData.schroederRenderProxyBackendSelection = backendSelection;
    ctx.renderer.userData.schroederRenderProxyBackendSelection = backendSelection;
  }

  const signature = ctx.schroederRenderProxyNativeExecutorSignature({
    drawSource,
    backendSelection,
    localResolver,
    bridge,
    residentExecutionGeneration:
      exactResidentRenderSource?.residentExecutionGeneration
      ?? residentExecution?.residentExecutionGeneration
      ?? ctx.mlsMpmResidentExecutionGeneration,
    residentStepsSignature:
      exactResidentRenderSource?.residentStepsSignature
      ?? residentExecution?.signature
      ?? ctx.mlsMpmResidentStepsSignature,
    residentStepSignature:
      exactResidentRenderSource?.residentStepSignature
      ?? finalStep?.signature
      ?? ctx.mlsMpmResidentStepSignature
  });
  const previousExecutor = bridge.schroederRenderProxyNativeExecutor || null;
  if (
    previousExecutor?.ready
    && bridge.schroederRenderProxyNativeExecutorSignature === signature
    && bridge.schroederRenderProxyNativeExecutorDevice === bridge.device
    && bridge.schroederRenderProxyNativeExecutorFormat === bridge.format
  ) {
    bridge.schroederRenderProxyNativeExecutorReused = true;
    ctx.publishSchroederRenderProxyNativeExecutorBridgeDiagnostics(bridge, {
      localResolver,
      backendSelection,
      executor: previousExecutor
    });
    return previousExecutor;
  }

  let retainedBufferLease = null;
  const executor = ctx.createSchroederRenderProxyNativeWebGpuExecutor({
    drawSource,
    backendSelection,
    device: bridge.device,
    format: bridge.format,
    depthFormat: ctx.SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
    retainedBufferResolver: localResolver.retainedBufferResolver,
    retainedBufferOwner: localResolver.retainedBufferOwner,
    releaseRetainedBuffers: (options = {}) => (
      retainedBufferLease?.release(options)
      ?? localResolver.releaseRetainedBuffers?.(options)
    ),
    cameraBuffer: candidateLocal
      ? null
      : (previousExecutor?.cameraBuffer || null),
    adoptCameraBuffer: candidateLocal
      ? false
      : previousExecutor?.cameraBufferOwned === true,
    source: reason
  });
  if (executor?.ready) {
    retainedBufferLease =
      ctx.retainSchroederRenderProxyRetainedBufferOwner(localResolver);
    executor.retainedBufferLease = retainedBufferLease;
    executor.candidateLocal = candidateLocal === true;
    executor.exactResidentExecution = candidateLocal
      ? residentExecution
      : null;
    executor.exactFinalStep = candidateLocal ? finalStep : null;
    executor.exactResidentRenderSource = candidateLocal
      ? (exactResidentRenderSource ?? null)
      : null;
    ctx.sphNativeSurfaceProvisionalResourceReceipt(bridge)
      ?.newDestroyableResources.set(
        executor,
        { kind: 'candidate-schroeder-render-proxy-native-executor' }
      );
  }
  previousExecutor?.destroy?.({ preserveCameraBuffer: executor?.cameraBuffer || null });
  bridge.schroederRenderProxyNativeExecutor = executor;
  bridge.schroederRenderProxyNativeExecutorSignature = signature;
  bridge.schroederRenderProxyNativeExecutorDevice = bridge.device;
  bridge.schroederRenderProxyNativeExecutorFormat = bridge.format;
  bridge.schroederRenderProxyNativeExecutorReused = false;
  ctx.publishSchroederRenderProxyNativeExecutorBridgeDiagnostics(bridge, {
    localResolver,
    backendSelection,
    executor
  });
  return executor;
}

export function watchSphWebGpuDeviceLossRecord(ctx, device) {
  if (!device?.lost?.then || ctx.nativeWebGpuKnownLostDeviceSet?.has(device)) return device;
  if (ctx.nativeWebGpuDeviceLostWatchSet?.has(device)) return device;
  ctx.nativeWebGpuDeviceLostWatchSet?.add(device);
  device.lost.then((info) => {
    ctx.nativeWebGpuKnownLostDeviceSet?.add(device);
    const reason = ctx.describeSphNativeWebGpuDeviceLost(info);
    ctx.sphNativeSurfaceCandidateValidationScheduler?.deviceLost?.(reason);
    ctx.clearSphNativeSurfaceCandidateCompletionHandoffs();
    if (
      ctx.sphNativeSurfaceCandidateForegroundValidationTargets?.device === device
    ) {
      ctx.releaseStagedSphNativeSurfaceCandidateForegroundValidationTargets();
    }
    ctx.releaseStagedSphNativeSurfaceCandidatePresentationTargetsForDevice(
      device,
      'candidate-presentation-device-lost'
    );
    const deviceLostInfo = {
      reason: info?.reason ?? null,
      message: info?.message ?? null
    };
    const loss = markNativeSurfaceDeviceLostForCurrentOwners({
      device,
      consumers: [
        ctx.renderer.userData?.sphNativeWebGpuSurfaceConsumer || null,
        ctx.scene.userData?.sphNativeWebGpuSurfaceConsumer || null
      ],
      renderBridge: ctx.sphResidentSurfaceDrawRenderBridge,
      reason,
      info: deviceLostInfo,
      updatedAtMs: ctx.nowMs()
    });
    ctx.scene.userData.sphNativeWebGpuSurfaceDeviceLoss = loss;
    ctx.renderer.userData.sphNativeWebGpuSurfaceDeviceLoss = loss;
    const pendingResidentExecutions = [
      ctx.pendingMlsMpmResidentStep,
      ctx.pendingMlsMpmResidentSteps
    ].filter(Boolean);
    const latestPendingResidentExecution = pendingResidentExecutions.find((pending) => (
      pending?.requestState
      && ctx.mlsMpmResidentPublicationRequestGate.isLatest(pending.requestState.requestToken)
    )) || null;
    const latestPendingResidentDevice = latestPendingResidentExecution?.device
      || (latestPendingResidentExecution?.deviceRequestKey === device ? device : null);
    const lostDeviceOwnsPublishedResidentExecution = Boolean(
      ctx.residentExecutionMatchesDevice(ctx.mlsMpmResidentSteps, device)
      || ctx.residentExecutionMatchesDevice(ctx.mlsMpmResidentStep, device)
    );
    const lostDeviceOwnsLatestPendingResidentExecution = latestPendingResidentDevice === device;
    const replacementResidentExecutionPending = Boolean(
      latestPendingResidentDevice && latestPendingResidentDevice !== device
    );
    if (
      lostDeviceOwnsLatestPendingResidentExecution
      || (lostDeviceOwnsPublishedResidentExecution && !replacementResidentExecutionPending)
    ) {
      ctx.advanceMlsMpmResidentExecutionGeneration('resident-webgpu-device-lost');
    }
    if (lostDeviceOwnsPublishedResidentExecution) {
      ctx.clearMlsMpmResidentExecutionArtifacts({ deferDevice: device });
    }
    if (sphGpuParticleUploadMatchesDevice(ctx.sphGpuParticleUpload, device)) {
      ctx.clearSphGpuParticleUpload();
    }
    if (mlsMpmGpuParticleUploadMatchesDevice(ctx.mlsMpmGpuParticleUpload, device)) {
      ctx.clearMlsMpmGpuParticleUpload();
    }
    if (ctx.thermalResponseGraphUploadMatchesDevice(ctx.sphThermalResponseGraphUpload, device)) {
      ctx.clearSphThermalResponseGraphUpload();
    }
    if (ctx.uploadedMechanicsMaterialPhaseRecordsMatch(
      ctx.mlsMpmMechanicsMaterialPhaseUpload,
      ctx.mlsMpmMechanicsMaterialTable,
      device
    )) {
      ctx.clearMlsMpmMechanicsMaterialPhaseUpload();
    }
    if (loss.renderBridgeUpdated) {
      ctx.publishResidentSurfaceDrawRenderBridgeDiagnostics(ctx.sphResidentSurfaceDraw, ctx.sphResidentSurfaceDrawRenderBridge);
      ctx.publishResidentRenderStateSurfaceDrawRenderBridgeDiagnostics(
        ctx.sphResidentRenderState,
        ctx.sphResidentSurfaceDrawRenderBridge
      );
    }
  }).catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    for (const currentConsumer of [
      ctx.renderer.userData?.sphNativeWebGpuSurfaceConsumer || null,
      ctx.scene.userData?.sphNativeWebGpuSurfaceConsumer || null
    ]) {
      if (currentConsumer?.device !== device) continue;
      currentConsumer.deviceLostWatchError = message;
      currentConsumer.updatedAtMs = ctx.nowMs();
    }
  });
  return device;
}

export function ensureSphNativeSurfaceCandidateValidationSchedulerRecord(ctx) {
  if (ctx.sphNativeSurfaceCandidateValidationScheduler) {
    return ctx.sphNativeSurfaceCandidateValidationScheduler;
  }
  ctx.sphNativeSurfaceCandidateValidationScheduler =
    createNativeSurfaceLatestValidationScheduler({
      validate: async (item, schedulerContext) => ctx.validateStagedSphNativeSurfaceCandidateForeground({
        bridge: item.preparation.renderBridgeCandidate,
        candidateGeneration: item.preparation.candidateGeneration,
        candidateProxyInputs: item.preparation.candidateProxyInputs ?? null,
        candidateValidationItem: item,
        candidateValidationSchedulerContext: schedulerContext
      }),
      publish: (item, foregroundValidation, schedulerContext) =>
        ctx.runSphNativeSurfacePublicationLane(async () => {
          const result = await ctx.commitStagedSphResidentSurfaceDrawCandidate(
            item.residentDraw,
            item.additionalPlan,
            {
              preparation: item.preparation,
              foregroundValidation,
              publicationAdmission: () =>
                ctx.resolveSphNativeSurfaceCandidatePublicationAdmission(
                  item,
                  schedulerContext
                )
            }
          );
          // commitStaged... performs the last admission check immediately
          // before its synchronous point-of-no-return. Once that admission
          // succeeds, finish the receipt, lineage and display-owner tail in
          // the same publication transaction. Rechecking the originating
          // guard after the awaited commit can observe a newer request even
          // though this candidate is already installed, which would leave a
          // half-published bridge without its exact receipt/bookkeeping.
          // The refresh that built this candidate has already returned and
          // may have marked the last committed presentation stale. Publish
          // the immutable source receipt captured by that refresh alongside
          // the candidate, never metadata inferred from a later global.
          ctx.applyResidentRenderSourceMetadata(
            result.residentDraw,
            item.residentRenderSource
          );
          ctx.applyResidentRenderSourceMetadata(
            result.renderBridge,
            item.residentRenderSource
          );
          if (ctx.sphResidentRenderState) {
            ctx.applyResidentRenderSourceMetadata(
              ctx.sphResidentRenderState,
              item.residentRenderSource
            );
            ctx.sphResidentRenderState.surfaceDrawSourceResidentExecutionGeneration =
              result.residentDraw.sourceResidentExecutionGeneration ?? null;
            ctx.sphResidentRenderState.surfaceDrawSourceResidentCurrentExecutionGeneration =
              result.residentDraw.sourceResidentCurrentExecutionGeneration ?? null;
            ctx.sphResidentRenderState.surfaceDrawSourceResidentExecutionGenerationMatchesCurrent =
              result.residentDraw.sourceResidentExecutionGenerationMatchesCurrent ?? null;
            ctx.sphResidentRenderState.surfaceDrawSourceResidentNextStep =
              result.residentDraw.sourceResidentNextStep ?? null;
            ctx.sphResidentRenderState.surfaceDrawSourceResidentNextTimeS =
              result.residentDraw.sourceResidentNextTimeS ?? null;
            ctx.sphResidentRenderState.surfaceDrawSourceResidentRetainedPrevious =
              Boolean(result.residentDraw.sourceResidentRetainedPrevious);
            ctx.sphResidentRenderState.surfaceDrawSourceResidentRetentionReason =
              result.residentDraw.sourceResidentRetentionReason ?? null;
            ctx.sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentExecutionGeneration =
              result.renderBridge.sourceResidentExecutionGeneration ?? null;
            ctx.sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentExecutionGenerationMatchesCurrent =
              result.renderBridge.sourceResidentExecutionGenerationMatchesCurrent ?? null;
            ctx.sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentNextStep =
              result.renderBridge.sourceResidentNextStep ?? null;
            ctx.sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentNextTimeS =
              result.renderBridge.sourceResidentNextTimeS ?? null;
            ctx.sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentRetainedPrevious =
              Boolean(result.renderBridge.sourceResidentRetainedPrevious);
            ctx.sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentRetentionReason =
              result.renderBridge.sourceResidentRetentionReason ?? null;
            ctx.scene.userData.sphResidentRenderState = ctx.sphResidentRenderState;
          }
          // The originating refresh can still be completing its asynchronous
          // diagnostic tail. Record the exact committed identities before it
          // reaches its final placeholder publication, so that tail can use
          // this private receipt as a compare-and-swap key rather than
          // overwriting the just-published current source.
          item.publicationReceipt = Object.freeze({
            schema:
              'peercompute.ulg.sph-native-surface-candidate-publication-receipt.v0',
            requestToken: schedulerContext?.token ?? null,
            lifecycleGeneration: schedulerContext?.lifecycleGeneration ?? null,
            candidateGeneration: item.preparation?.candidateGeneration ?? null,
            sceneLifecycleGeneration: ctx.sphNativeSurfaceSceneLifecycleGeneration,
            sourceResidentExecutionGeneration:
              item.residentRenderSource?.residentExecutionGeneration ?? null,
            sourceResidentStepsSignature:
              item.residentRenderSource?.residentStepsSignature ?? null,
            sourceResidentStepSignature:
              item.residentRenderSource?.residentStepSignature ?? null,
            residentDraw: result.residentDraw,
            renderBridge: result.renderBridge,
            publishedAtMs: ctx.nowMs()
          });
          // A seeded lane normally owns presentation. The one exception is
          // an exact terminal compact-snapshot mirror: it is sourced from
          // the just-committed worker schedule, so the validated native
          // surface is current rather than the old page-device t=0 image.
          const workerLaneNativeSurfaceSnapshotHandoff =
            item.residentRenderSource
              ?.workerLaneNativeSurfaceSnapshotHandoff
            || null;
          const exactWorkerLaneNativeSurfaceSnapshot = Boolean(
            workerLaneNativeSurfaceSnapshotHandoff?.status
              === 'worker-lane-native-surface-presentation-source-admitted'
            && typeof workerLaneNativeSurfaceSnapshotHandoff?.requestId
              === 'string'
            && workerLaneNativeSurfaceSnapshotHandoff.requestId
              === workerLaneNativeSurfaceSnapshotHandoff.cacheKey
            && workerLaneNativeSurfaceSnapshotHandoff?.scheduleId
              === ctx.mlsMpmResidentSteps?.workerOwnedResidentLane?.scheduleId
            && workerLaneNativeSurfaceSnapshotHandoff?.laneId
              === ctx.mlsMpmResidentSteps?.workerOwnedResidentLane?.laneId
            && workerLaneNativeSurfaceSnapshotHandoff?.stateKey
              === ctx.mlsMpmResidentSteps?.workerOwnedResidentLane?.stateKey
            && Number(workerLaneNativeSurfaceSnapshotHandoff?.sourceStep)
              === Number(
                ctx.mlsMpmResidentSteps?.workerOwnedResidentLane
                  ?.committedPresentation?.sphStep
              ) + 1
            && Math.abs(
              Number(workerLaneNativeSurfaceSnapshotHandoff?.sourceTimeS)
              - Number(
                ctx.mlsMpmResidentSteps?.workerOwnedResidentLane?.laneSimTimeS
              )
            ) <= 1e-9
            && ctx.mlsMpmResidentSteps?.workerOwnedResidentLane
              ?.gpuFence?.authorityAdmissionReady === true
            && ctx.mlsMpmResidentSteps?.workerOwnedResidentLane
              ?.committedPresentation?.stateManagerCommittedPresentation === true
          );
          const committedWorkerOwnedIsosurfaceDisplayActive =
            ctx.workerOwnedIsosurfaceDisplayActive(ctx.mlsMpmResidentSteps);
          const workerLaneOwnsPresentation =
            ctx.workerLanePresentationHoldsDisplay({
              activeWorkerPresentation: Boolean(
              // Live preview pins the display to the worker canvas even
              // when an exact committed snapshot is available on the
              // native path — see the owner selection in
              // refreshSphResidentRenderState.
                ctx.scene.userData.sphWorkerLaneLivePreviewRequested === true
                || committedWorkerOwnedIsosurfaceDisplayActive
                || !exactWorkerLaneNativeSurfaceSnapshot
              ),
              laneSeeded: ctx.workerSchroederLaneState?.seeded === true,
              lanePoisoned: ctx.workerSchroederLaneState?.poisoned === true,
              explicitMainThreadPresentationRequested:
                item.explicitMainThreadSurfaceDrawBridgeRequested === true
            });
          const workerDisplayOwnerCommit = workerLaneOwnsPresentation
            ? null
            : item.workerPresentationBridge?.setDisplayOwner?.({
              owner: 'main-native',
              epoch: Math.max(
                Number(item.workerPresentationBridge.displayOwnerEpoch) || 0,
                Number(item.workerDisplayOwnerEpoch) || 0
              ),
              reason:
                'validated native surface first frame submitted before ownership handoff',
              revealWhenContentReady: false,
              expectedOwner: item.workerDisplayOwner,
              expectedEpoch: item.workerDisplayOwnerEpoch,
              expectedLifecycleGeneration:
                item.workerLifecycleGeneration
            }) || null;
          const committedDisplayOwner =
            item.workerPresentationBridge?.displayOwner ?? 'main-native';
          const committedNativeSurfacePresentationAvailable = Boolean(
            result?.residentDraw?.visibleRendererBridge
              === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
            && result?.residentDraw
              ?.surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted === true
            && result?.renderBridge?.rendererBridge
              === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
            && ctx.hasVisibleResidentSurfaceDrawBridge(result.renderBridge)
            && !nativeSurfaceBridgeFailureReason(result.renderBridge)
          );
          ctx.scene.userData.sphMainThreadSurfaceDrawDisplayOwnership = {
            ...(ctx.scene.userData.sphMainThreadSurfaceDrawDisplayOwnership || {}),
            displayOwner: committedDisplayOwner,
            requestedDisplayOwner: 'main-native',
            mainNativeDisplayOwnershipDeferred:
              committedDisplayOwner !== 'main-native',
            committedNativeSurfacePresentationAvailable,
            nativeFirstFrameSubmittedBeforeOwnershipHandoff: true,
            workerDisplayOwnerStatus:
              workerDisplayOwnerCommit?.status ?? null,
            displayOwnerEpoch:
              workerDisplayOwnerCommit?.displayOwnerEpoch
              ?? item.workerPresentationBridge?.displayOwnerEpoch
              ?? null,
            updatedAtMs: ctx.nowMs()
          };
          item.residentDraw.nativeSurfaceCandidateCommitStatus =
            'native-surface-candidate-published-after-presentation-admission';
          return result;
        }),
      discard: (item, { reason }) => {
        item.residentDraw.nativeSurfaceCandidateCommitStatus =
          'native-surface-candidate-discarded-before-publication';
        item.residentDraw.nativeSurfaceCandidateDiscardReason = reason;
        return ctx.discardStagedSphResidentSurfaceDrawCandidate(
          item.residentDraw,
          item.additionalPlan,
          reason
        );
      },
      onStateChange: ctx.publishSphNativeSurfaceCandidateValidationSchedulerState
    });
  return ctx.sphNativeSurfaceCandidateValidationScheduler;
}

export function scheduleStagedSphResidentSurfaceDrawCandidateValidationRecord(ctx, {
  residentDraw,
  additionalPlan,
  lineage,
  residentRenderSource,
  explicitMainThreadSurfaceDrawBridgeRequested = false,
  publicationGuard
}) {
  if (!residentRenderSource?.schema) {
    throw new TypeError(
      'native surface validation scheduling requires resident render source metadata'
    );
  }
  if (!ctx.sphNativeSurfaceCandidateOriginPublicationIsCurrent({ publicationGuard })) {
    throw new TypeError(
      'native surface validation scheduling requires a current render transaction guard'
    );
  }
  ctx.applyResidentRenderSourceMetadata(residentDraw, residentRenderSource);
  const stagedCandidateRecord =
    ctx.stagedSphResidentSurfaceDrawCandidates.get(residentDraw) ?? null;
  if (stagedCandidateRecord?.renderBridgeCandidate) {
    ctx.applyResidentRenderSourceMetadata(
      stagedCandidateRecord.renderBridgeCandidate,
      residentRenderSource
    );
  }
  const preparation = ctx.prepareStagedSphResidentSurfaceDrawCandidateCommit(
    residentDraw,
    additionalPlan
  );
  preparation.candidateProxyInputs = Object.freeze({
    schema:
      'peercompute.ulg.sph-native-surface-candidate-schroeder-proxy-inputs.v0',
    residentRenderSource,
    drawSource:
      residentRenderSource.schroederRenderProxyDrawSource ?? null,
    residentExecution: lineage?.residentSteps ?? null,
    finalStep:
      lineage?.finalStep
      ?? lineage?.residentSteps?.finalStep
      ?? null,
    residentExecutionGeneration:
      lineage?.residentExecutionGeneration ?? null,
    residentStepsSignature:
      lineage?.residentStepsSignature ?? null,
    residentStepSignature:
      lineage?.residentStepSignature ?? null
  });
  const item = {
    schema: 'peercompute.ulg.sph-native-surface-validation-scheduled-item.v0',
    residentDraw,
    additionalPlan,
    preparation,
    lineage,
    residentRenderSource,
    explicitMainThreadSurfaceDrawBridgeRequested:
      explicitMainThreadSurfaceDrawBridgeRequested === true,
    publicationGuard,
    sceneLifecycleGeneration: ctx.sphNativeSurfaceSceneLifecycleGeneration,
    bridgeFormat: preparation.renderBridgeCandidate?.format ?? null,
    bridgeContext: preparation.renderBridgeCandidate?.context ?? null,
    workerPresentationBridge: ctx.workerOffscreenPresentationBridge,
    workerDisplayOwner:
      ctx.workerOffscreenPresentationBridge?.displayOwner ?? null,
    workerDisplayOwnerEpoch:
      ctx.workerOffscreenPresentationBridge?.displayOwnerEpoch ?? null,
    workerLifecycleGeneration:
      ctx.workerOffscreenPresentationBridge?.lifecycleGeneration ?? null
  };
  const request = ctx.ensureSphNativeSurfaceCandidateValidationScheduler().enqueue(item);
  const scheduler = ctx.ensureSphNativeSurfaceCandidateValidationScheduler();
  preparation.record.validationRequestToken = request.token;
  preparation.record.validationRequestLifecycleGeneration =
    request.lifecycleGeneration;
  preparation.record.validationCompletionHandoff =
    ctx.retainSphNativeSurfaceCandidateCompletionHandoff({
      request,
      preparation,
      residentRenderSource
    });
  // enqueue() synchronously publishes its scheduler counters before the
  // completion receipt exists in our private handoff map. Republish after
  // retaining that receipt so a render-only recovery observing this refresh
  // can atomically bind the latest scheduler identity to the same exact
  // resident source; it must never fall back to a retained prior draw.
  if (preparation.record.validationCompletionHandoff) {
    ctx.publishSphNativeSurfaceCandidateValidationSchedulerState(
      scheduler.snapshot(request.status, null)
    );
  }
  residentDraw.nativeSurfaceCandidateValidationRequest = {
    schema: request.schema,
    status: request.status,
    token: request.token,
    lifecycleGeneration: request.lifecycleGeneration,
    candidateGeneration: preparation.candidateGeneration
  };
  request.completion.then((result) => {
    if (!ctx.sphNativeSurfaceCandidateOriginPublicationIsCurrent(item)) return;
    residentDraw.nativeSurfaceCandidateValidationResult = result;
    ctx.markSphResidentRenderProgress(
      'native-surface-candidate-validation-settled',
      {
        stage: 'native-marching-cubes',
        requestToken: request.token,
        candidateGeneration: preparation.candidateGeneration,
        status: result.status,
        reason: result.reason,
        published: result.published
      }
    );
    ctx.publishSphNativeSurfaceCandidateValidationSchedulerState(
      ctx.ensureSphNativeSurfaceCandidateValidationScheduler().snapshot(
        result.status,
        result.reason
      ),
      {
        terminalRequest: request,
        terminalResult: result,
        terminalFailure:
          item.preparation?.record?.nativeSurfaceCandidateTerminalFailure
          || null
      }
    );
    // commitStagedSphResidentSurfaceDrawCandidate has already submitted the
    // exact runtime-admitted native surface before this completion
    // resolves. The normal animation loop owns the Three scene redraw; a
    // second whole-viewport submission here only contends with the next
    // resident batch and is not part of the presentation-admission contract.
  }).catch(() => {});
  return {
    ...residentDraw.nativeSurfaceCandidateValidationRequest,
    scheduledItem: item,
    completion: request.completion
  };
}

export function createSphResidentRenderRowsWebGpuOverlayBridgeRecord(ctx, {
  device,
  renderRowsExecution,
  smoothingLengthM = null,
  bridgeMode = ctx.SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE
} = {}) {
  const schema = 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0';
  const requestedBridgeMode = String(bridgeMode || ctx.SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE).trim().toLowerCase();
  const requestedSphereBridge = requestedBridgeMode === ctx.SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE
    || requestedBridgeMode === 'webgpu-spheres';
  const rendererBridge = requestedSphereBridge
    ? ctx.SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE
    : ctx.SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE;
  const bridgeStatus = requestedSphereBridge
    ? ctx.SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_STATUS
    : ctx.SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_STATUS;
  const visibleRenderSource = requestedSphereBridge
    ? 'resident-render-rows-webgpu-instanced-spheres'
    : 'resident-render-rows-webgpu-points';
  const particleCount = Math.max(0, Math.round(Number(renderRowsExecution?.particleCount) || 0));
  const renderRowsBuffer = renderRowsExecution?.renderRowsBuffer || null;
  if (!device?.createRenderPipeline || !device.queue?.writeBuffer || !renderRowsBuffer || particleCount <= 0) {
    return {
      schema,
      status: 'webgpu-render-row-overlay-unavailable',
      reason: 'retained GPU render-row buffer is required for the WebGPU render-row overlay',
      rendererBridge,
      visibleRenderSource: 'three-marching-cubes-fallback',
      overlayPolicy: ctx.resolveSceneResidentSurfaceDrawOverlayPolicy(),
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
  }
  try {
    const gpu = ctx.navigatorRef?.gpu || globalThis.navigator?.gpu;
    const canvas = ctx.ensureSphResidentSurfaceDrawOverlayCanvas();
    const context = canvas?.getContext?.('webgpu');
    if (!canvas || !context || !gpu?.getPreferredCanvasFormat) {
      return {
        schema,
        status: 'webgpu-render-row-overlay-unavailable',
        reason: 'WebGPU canvas context unavailable',
        rendererBridge,
        visibleRenderSource: 'three-marching-cubes-fallback',
        overlayPolicy: ctx.resolveSceneResidentSurfaceDrawOverlayPolicy(),
        scientificValidation: false,
        sphValidation: false,
        surfaceExtractionValidation: false,
        fullPhysicsValidation: false
      };
    }
    const format = gpu.getPreferredCanvasFormat();
    ctx.resizeSphResidentSurfaceDrawOverlayCanvas({ canvas });
    context.configure({
      device,
      format,
      usage: ctx.GPU_TEXTURE_USAGE.RENDER_ATTACHMENT,
      alphaMode: 'premultiplied'
    });
    const module = device.createShaderModule({
      label: 'ulg-sph-resident-render-row-overlay',
      code: ctx.SPH_RESIDENT_RENDER_ROW_OVERLAY_WGSL
    });
    const bindGroupLayout = device.createBindGroupLayout({
      label: 'ulg-sph-resident-render-row-overlay-bind-group-layout',
      entries: [
        {
          binding: 0,
          visibility: ctx.GPU_SHADER_STAGE.VERTEX,
          buffer: { type: 'read-only-storage' }
        },
        {
          binding: 1,
          visibility: ctx.GPU_SHADER_STAGE.VERTEX,
          buffer: { type: 'uniform' }
        }
      ]
    });
    const pipelineLayout = device.createPipelineLayout({
      label: 'ulg-sph-resident-render-row-overlay-pipeline-layout',
      bindGroupLayouts: [bindGroupLayout]
    });
    const pipeline = device.createRenderPipeline({
      label: 'ulg-sph-resident-render-row-overlay-pipeline',
      layout: pipelineLayout,
      vertex: {
        module,
        entryPoint: 'vs_main'
      },
      fragment: {
        module,
        entryPoint: 'fs_main',
        targets: [{
          format,
          blend: {
            color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
            alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
          }
        }]
      },
      primitive: {
        topology: 'triangle-list',
        cullMode: 'none'
      }
    });
    const cameraBuffer = device.createBuffer({
      label: 'ulg-sph-resident-render-row-overlay-camera',
      size: ctx.SPH_RENDER_ROW_WEBGPU_OVERLAY_CAMERA_FLOATS * Float32Array.BYTES_PER_ELEMENT,
      usage: ctx.GPU_BUFFER_USAGE.UNIFORM | ctx.GPU_BUFFER_USAGE.COPY_DST
    });
    const bindGroup = device.createBindGroup({
      label: 'ulg-sph-resident-render-row-overlay-bind-group',
      layout: bindGroupLayout,
      entries: [
        { binding: 0, resource: { buffer: renderRowsBuffer } },
        { binding: 1, resource: { buffer: cameraBuffer } }
      ]
    });
    const smoothingLength = Number.isFinite(Number(smoothingLengthM)) && Number(smoothingLengthM) > 0
      ? Number(smoothingLengthM)
      : 0.08;
    const radiusPx = requestedSphereBridge
      ? Math.max(8, Math.min(22, smoothingLength * 128))
      : Math.max(6, Math.min(16, smoothingLength * 96));
    const bridge = {
      schema,
      status: bridgeStatus,
      rendererBridge,
      visibleRenderSource,
      reason: null,
      overlayPolicy: ctx.resolveSceneResidentSurfaceDrawOverlayPolicy(),
      canvas,
      context,
      device,
      format,
      pipeline,
      cameraBuffer,
      renderRowsBuffer,
      renderRowsBufferOwned: Boolean(renderRowsExecution?.renderRowsBufferOwned),
      renderRowDrawState: {
        bindGroup,
        particleCount,
        radiusPx,
        requestedSphereBridge,
        mode: rendererBridge,
        renderRowsBuffer,
        renderRowsBufferByteLength: renderRowsExecution?.renderRowsBufferByteLength ?? 0,
        readbackMode: renderRowsExecution?.readbackMode ?? null,
        renderRowsReadback: Boolean(renderRowsExecution?.renderRowsReadback)
      },
      drawOrderingPolicy: 'webgpu-instanced-render-row-submission',
      drawOrderCount: 1,
      drawOrderSurfaceIndices: [],
      drawOrderIndirectOffsets: [],
      depthPolicy: 'opaque-canvas-overlay-no-three-depth-sharing',
      depthAttachmentFormat: null,
      depthAttachmentReady: false,
      transparencyCompositeMode: 'opaque-canvas-alpha-quads',
      oitAccumFormat: null,
      oitRevealFormat: null,
      oitTargetsReady: false,
      lastOpaqueDrawCount: 0,
      lastTransparentDrawCount: particleCount,
      opticalRenderSource: 'render-row-material-phase-fallback',
      opticalRecordCount: 0,
      opticalRecordStrideFloats: 0,
      opticalSpectralSampleCount: 0,
      opticalSpectralSampleStrideFloats: 0,
      temporalSwapPolicy: ctx.SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY,
      retainedPreviousOverlay: false,
      frameCount: 0,
      lastRenderStatus: 'webgpu-render-row-overlay-pending',
      vertexCount: particleCount * 6,
      triangleCount: particleCount * 2,
      pointCount: particleCount,
      sphereBridgeRequested: requestedSphereBridge,
      sphereBridgeUsed: requestedSphereBridge,
      renderRowsReadback: Boolean(renderRowsExecution?.renderRowsReadback),
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
    ctx.sphResidentSurfaceDrawRenderBridge = bridge;
    ctx.scene.userData.sphResidentSurfaceDrawRenderBridge = bridge;
    ctx.suppressThreeSurfaceMeshesForResidentOverlay('resident-render-row-webgpu-overlay-active');
    return bridge;
  } catch (error) {
    return {
      schema,
      status: 'webgpu-render-row-overlay-error',
      reason: error instanceof Error ? error.message : String(error),
      rendererBridge,
      visibleRenderSource: 'three-marching-cubes-fallback',
      overlayPolicy: ctx.resolveSceneResidentSurfaceDrawOverlayPolicy(),
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
  }
}

export function trackResidentSurfaceDrawSubmitFenceRecord(ctx, bridge, {
  reason = 'resident-surface-draw-submit',
  renderStatus = bridge?.lastRenderStatus ?? null
} = {}) {
  const submitSynchronization = resolveNativeSurfaceSubmitSynchronization({
    rendererBridge: bridge?.rendererBridge ?? null
  });
  if (!submitSynchronization.requiresCpuQueueFence) {
    bridge.lastSubmitFenceStatus = 'same-queue-submission-boundary';
    bridge.lastSubmitFenceReason = reason;
    bridge.nativeSurfaceConsumerSubmitFencePending = false;
    bridge.nativeSurfaceConsumerSubmitFenceTimedOut = false;
    bridge.nativeSurfaceConsumerSubmitFenceFailed = false;
    bridge.nativeSurfaceConsumerSubmitFenceExceededBudget = false;
    bridge.nativeSurfaceConsumerSubmitFenceReason = submitSynchronization.reason;
    bridge.nativeSurfaceConsumerRafBlockedReason = null;
    bridge.nativeSurfaceConsumerInFlightSubmitCount = 0;
    const telemetry = ctx.publishResidentSurfaceDrawSubmitFence(
      'resident-surface-draw-submit-same-queue-submission-boundary',
      {
        reason,
        renderStatus,
        requiresCpuQueueFence: false,
        sameQueueSubmissionBoundary: true,
        resourceRetirementSafeAfterSubmit: true
      }
    );
    ctx.flushSphNativeWebGpuSurfaceDeferredResourceReleases(bridge, {
      reason: 'native-webgpu-surface-submit-boundary'
    });
    return null;
  }
  if (typeof bridge?.device?.queue?.onSubmittedWorkDone !== 'function') {
    bridge.lastSubmitFenceStatus = 'unsupported';
    ctx.publishResidentSurfaceDrawSubmitFence('resident-surface-draw-submit-fence-unsupported', {
      reason,
      renderStatus
    });
    return null;
  }
  const serial = ctx.residentSurfaceDrawSubmitFenceSerial + 1;
  ctx.residentSurfaceDrawSubmitFenceSerial = serial;
  const startedAtMs = ctx.nowMs();
  bridge.lastSubmitFenceSerial = serial;
  bridge.lastSubmitFenceStatus = 'pending';
  ctx.publishResidentSurfaceDrawSubmitFence('resident-surface-draw-submit-fence-pending', {
    reason,
    renderStatus,
    startedAtMs
  });
  const queueFence = bridge.device.queue.onSubmittedWorkDone()
    .then(
      () => ({ status: 'resolved' }),
      (error) => ({ status: 'error', error })
    );
  let fence = null;
  const publishFenceSettlement = (status, extra = {}) => {
    if (
      ctx.residentSurfaceDrawSubmitFence === fence
      && ctx.residentSurfaceDrawSubmitFenceSerial === serial
    ) {
      return ctx.publishResidentSurfaceDrawSubmitFence(status, { serial, ...extra });
    }
    return {
      schema: 'peercompute.ulg.sph-resident-surface-draw-submit-fence.v0',
      status,
      serial,
      residentGpuRefreshInFlightCount: ctx.residentGpuRefreshInFlightCount,
      residentGpuWorkInFlightCount: ctx.residentGpuWorkInFlightCount,
      rendererBackend: ctx.scene.userData.sphRendererBackend ?? ctx.rendererBackendName(),
      updatedAtMs: ctx.nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false,
      ...extra
    };
  };
  fence = queueFence
    .then((result = { status: 'resolved' }) => {
      const elapsedMs = Math.max(0, ctx.nowMs() - startedAtMs);
      if (result.status === 'error') {
        const error = result.error;
        const message = error instanceof Error ? error.message : String(error);
        bridge.lastSubmitFenceStatus = 'error';
        bridge.lastSubmitFenceReason = message;
        const errorTelemetry = publishFenceSettlement(
          'resident-surface-draw-submit-fence-error',
          {
          reason,
          renderStatus,
          elapsedMs,
          error: message
          }
        );
        if (ctx.residentSurfaceDrawSubmitFence === fence) ctx.residentSurfaceDrawSubmitFence = null;
        return errorTelemetry;
      }
      bridge.lastSubmitFenceStatus = 'resolved';
      bridge.lastSubmitFenceElapsedMs = elapsedMs;
      const resolvedTelemetry = publishFenceSettlement(
        'resident-surface-draw-submit-fence-resolved', {
        reason,
        renderStatus,
        elapsedMs
      });
      if (ctx.residentSurfaceDrawSubmitFence === fence) ctx.residentSurfaceDrawSubmitFence = null;
      return resolvedTelemetry;
    });
  ctx.residentSurfaceDrawSubmitFence = fence;
  bridge.lastSubmitFence = fence;
  return fence;
}

export async function awaitResidentSurfaceDrawSubmitFenceRecord(ctx, {
  reason = 'resident-gpu-work-before-compute',
  stage = 'resident-compute'
} = {}) {
  const fence = ctx.residentSurfaceDrawSubmitFence;
  if (!fence) {
    return ctx.publishResidentSurfaceDrawSubmitFence('resident-surface-draw-submit-fence-skip-no-pending-submit', {
      reason,
      stage
    });
  }
  const serial = ctx.residentSurfaceDrawSubmitFenceSerial;
  const startedAtMs = ctx.nowMs();
  ctx.publishResidentSurfaceDrawSubmitFence('resident-surface-draw-submit-fence-waiting', {
    reason,
    stage,
    serial,
    startedAtMs
  });
  try {
    const result = await fence;
    if (result?.status === 'resident-surface-draw-submit-fence-error') {
      throw new Error(result.error || 'resident surface draw submit fence failed');
    }
    return ctx.publishResidentSurfaceDrawSubmitFence('resident-surface-draw-submit-fence-awaited', {
      reason,
      stage,
      serial,
      elapsedMs: Math.max(0, ctx.nowMs() - startedAtMs)
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    ctx.publishResidentSurfaceDrawSubmitFence('resident-surface-draw-submit-fence-await-error', {
      reason,
      stage,
      serial,
      error: message
    });
    throw error;
  }
}

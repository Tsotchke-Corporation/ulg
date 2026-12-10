import {
  ULG_PEERCOMPUTE_RENDER_OWNERSHIP_MODES
} from '../runtime/peercomputeRenderOwnershipPolicy.js';
import {
  webGpuBufferDevice
} from '../runtime/sph/sphGpuDeviceIdentity.js';
import {
  cancelQueueOrderedCleanupClaim
} from '../runtime/webgpuComputeLayout.js';
import {
  buildWorkerOffscreenMechanicsStagePayload,
  buildWorkerOffscreenRetainedCompactSnapshotBlockedStatus,
  buildWorkerOffscreenRetainedCompactSnapshotExportRequest,
  buildWorkerOffscreenRetainedCompactSnapshotExportSignature,
  buildWorkerOffscreenRetainedStateContinuationStatus,
  buildWorkerOffscreenRetainedStatePromotionAdmissionBlockedStatus,
  buildWorkerOffscreenRetainedStatePromotionAdmissionFailedStatus,
  buildWorkerOffscreenRetainedStatePromotionCandidateRecord
} from './sphSceneWorkerOffscreenHelpers.js';

export function publishWorkerOffscreenPresentationStatusRecord(ctx, status = null) {
  const nextStatus = status || ctx.workerOffscreenPresentationBridge?.status || null;
  ctx.scene.userData.sphWorkerOffscreenPresentation = nextStatus;
  ctx.renderer.userData.sphWorkerOffscreenPresentation = nextStatus;
  const canvasOwnership = ctx.applySphPresentationCanvasOwnership({
    mainCanvas: ctx.renderer.domElement,
    workerCanvasVisible: Boolean(
      nextStatus?.displayOwner === 'worker'
      && nextStatus?.displayCanvasVisible === true
    )
  });
  ctx.scene.userData.sphPresentationCanvasOwnership = canvasOwnership;
  ctx.renderer.userData.sphPresentationCanvasOwnership = canvasOwnership;
  if (nextStatus?.workerOffscreenRenderRows) {
    ctx.publishWorkerOffscreenRenderRowsStatus(nextStatus.workerOffscreenRenderRows);
  }
  if (nextStatus?.workerOffscreenResidentStage) {
    ctx.publishWorkerOffscreenResidentStageStatus(nextStatus.workerOffscreenResidentStage);
  }
  if (
    ctx.TERMINAL_WORKER_PRESENTATION_FAILURE_RE.test(String(nextStatus?.status || ''))
  ) {
    ctx.wakeWorkerOffscreenStatusWaiters(
      ctx.workerOffscreenResidentStageStatusWaiters,
      nextStatus
    );
    ctx.wakeWorkerOffscreenStatusWaiters(
      ctx.workerOffscreenRenderRowsStatusWaiters,
      nextStatus
    );
  }
  return nextStatus;
}

export function maybeRequestWorkerOffscreenRetainedCompactSnapshotExportRecord(ctx, {
  admission = ctx.currentWorkerOffscreenRetainedStatePromotionAdmission(),
  continuationStatus = ctx.currentWorkerOffscreenRetainedStateContinuationStatus(),
  reason = 'presentation-worker-retained-continuation-compact-snapshot-export'
} = {}) {
  const policy = ctx.scene.userData.sphPeerComputeRenderOwnershipPolicy || ctx.sceneRenderOwnershipPolicy || null;
  if (policy?.retainedCompactSnapshotExportRequested !== true) {
    return ctx.currentWorkerOffscreenRetainedCompactSnapshotStatus();
  }
  if (
    continuationStatus?.status !== 'presentation-worker-retained-state-continuation-completed'
    || continuationStatus?.workerRetainedContinuationApplied !== true
    || !admission?.laneId
    || !admission?.stateKey
  ) {
    return ctx.currentWorkerOffscreenRetainedCompactSnapshotStatus();
  }
  const signature = buildWorkerOffscreenRetainedCompactSnapshotExportSignature(
    admission,
    continuationStatus
  );
  const current = ctx.currentWorkerOffscreenRetainedCompactSnapshotStatus();
  if (
    ctx.workerOffscreenRetainedCompactSnapshotExportSignature === signature
    && current
    && /exported|started|submit-posted|blocked|failed|timeout|local-materialization-ready/.test(String(current.status || ''))
  ) {
    return current;
  }
  if (typeof ctx.workerOffscreenPresentationBridge?.exportRetainedCompactSnapshot !== 'function') {
    ctx.workerOffscreenRetainedCompactSnapshotExportSignature = signature;
    return ctx.publishWorkerOffscreenRetainedCompactSnapshotStatus(
      buildWorkerOffscreenRetainedCompactSnapshotBlockedStatus({
        admission,
        reason,
        exportSchema: ctx.ULG_PRESENTATION_WORKER_RETAINED_COMPACT_SNAPSHOT_EXPORT_SCHEMA,
        nowMsFn: ctx.nowMs
      })
    );
  }
  const currentSphState = ctx.sphGpuParticleState || ctx.scene.userData.sphGpuParticleState || null;
  const currentMlsState = ctx.mlsMpmGpuParticleState || ctx.scene.userData.mlsMpmGpuParticleState || null;
  ctx.workerOffscreenRetainedCompactSnapshotExportSignature = signature;
  const submitted = ctx.workerOffscreenPresentationBridge.exportRetainedCompactSnapshot(
    buildWorkerOffscreenRetainedCompactSnapshotExportRequest({
      admission,
      continuationStatus,
      currentSphState,
      currentMlsState,
      reason
    })
  );
  return ctx.publishWorkerOffscreenRetainedCompactSnapshotStatus(submitted);
}

export function maybeRunWorkerOffscreenRetainedStateContinuationRecord(ctx, {
  admission = ctx.currentWorkerOffscreenRetainedStatePromotionAdmission(),
  candidate = ctx.currentWorkerOffscreenRetainedStatePromotionCandidate(),
  reason = 'presentation-worker-retained-state-admission-continuation'
} = {}) {
  if (!admission) return ctx.publishWorkerOffscreenRetainedStateContinuationStatus(null);
  const signature = ctx.buildWorkerOffscreenRetainedStateContinuationSignature(admission);
  const base = (status, extra = {}) => buildWorkerOffscreenRetainedStateContinuationStatus({
    status,
    admission,
    candidate,
    reason,
    portableMaterialization: ctx.workerRetainedPortableMaterializationStatusFrom(admission),
    extra,
    nowMsFn: ctx.nowMs
  });
  if (
    admission.status !== 'presentation-worker-retained-state-promotion-admission-published'
    || admission.committed !== true
    || admission.continuationRequired !== true
  ) {
    ctx.workerOffscreenRetainedStateContinuationSignature = null;
    return ctx.publishWorkerOffscreenRetainedStateContinuationStatus(base(
      'presentation-worker-retained-state-continuation-blocked-admission-not-ready',
      { blocker: 'published-committed-continuation-admission-required' }
    ));
  }
  if (
    !admission.hotBufferKey
    || !admission.laneId
    || !admission.stateKey
    || admission.continuationProtocol !== 'same-worker-lane-retained-buffer-ref'
  ) {
    ctx.workerOffscreenRetainedStateContinuationSignature = null;
    return ctx.publishWorkerOffscreenRetainedStateContinuationStatus(base(
      'presentation-worker-retained-state-continuation-blocked-contract-incomplete',
      { blocker: 'same-worker-hot-buffer-lane-state-contract-required' }
    ));
  }
  const current = ctx.currentWorkerOffscreenRetainedStateContinuationStatus();
  if (
    ctx.workerOffscreenRetainedStateContinuationPromise
    && ctx.workerOffscreenRetainedStateContinuationSignature === signature
  ) {
    return ctx.publishWorkerOffscreenRetainedStateContinuationStatus(base(
      'presentation-worker-retained-state-continuation-joining-in-flight',
      {
        inFlight: true,
        sequence: current?.sequence ?? null,
        continuationPlanStatus: current?.continuationPlanStatus ?? null
      }
    ));
  }
  if (
    ctx.workerOffscreenRetainedStateContinuationCompletedSignature === signature
    && current?.status === 'presentation-worker-retained-state-continuation-completed'
  ) {
    return current;
  }
  if (ctx.workerOffscreenRetainedStateContinuationPromise) {
    return ctx.publishWorkerOffscreenRetainedStateContinuationStatus(base(
      'presentation-worker-retained-state-continuation-deferred-in-flight',
      {
        inFlight: true,
        pendingSignature: signature,
        activeSignature: ctx.workerOffscreenRetainedStateContinuationSignature
      }
    ));
  }
  const continuationPlan = ctx.workerOffscreenRetainedStateContinuationPlanFromAdmission(admission);
  if (continuationPlan?.status !== 'same-worker-retained-continuation-ready') {
    ctx.workerOffscreenRetainedStateContinuationSignature = null;
    return ctx.publishWorkerOffscreenRetainedStateContinuationStatus(base(
      'presentation-worker-retained-state-continuation-blocked-plan-not-ready',
      {
        blocker: continuationPlan?.blocker || 'same-worker-retained-continuation-plan-required',
        continuationPlan,
        continuationPlanStatus: continuationPlan?.status || null,
        continuationPlanBlocker: continuationPlan?.blocker || null,
        useWorkerRetainedInput: continuationPlan?.useWorkerRetainedInput === true
      }
    ));
  }
  const sequence = ctx.workerOffscreenRetainedStateContinuationSequence + 1;
  ctx.workerOffscreenRetainedStateContinuationSequence = sequence;
  ctx.workerOffscreenRetainedStateContinuationSignature = signature;
  const runningStatus = ctx.publishWorkerOffscreenRetainedStateContinuationStatus(base(
    'presentation-worker-retained-state-continuation-running',
    {
      inFlight: true,
      sequence,
      continuationPlan,
      continuationPlanStatus: continuationPlan.status,
      useWorkerRetainedInput: continuationPlan.useWorkerRetainedInput === true
    }
  ));
  ctx.workerOffscreenRetainedStateContinuationPromise = ctx.runWorkerOffscreenMechanicsStageChainOnPresentationDevice({
    reason,
    timeoutMs: 7000,
    laneId: admission.laneId,
    stateKey: admission.stateKey,
    sourceSphParticleState: ctx.sphGpuParticleState || ctx.scene.userData.sphGpuParticleState || null,
    sourceMlsMpmParticleState: ctx.mlsMpmGpuParticleState || ctx.scene.userData.mlsMpmGpuParticleState || null,
    sourceSignature: `${admission.sourceSignature || candidate?.sourceSignature || admission.hotBufferKey}|retained-continuation:${admission.hotBufferKey}`,
    sourceMode: 'admitted-worker-retained-g2p-input',
    sourceCpuStateStale: Boolean(candidate?.sourceCpuStateStale),
    latestResidentOutputCpuStateStale: candidate?.latestResidentOutputCpuStateStale ?? null,
    autoRun: true,
    useWorkerRetainedG2pInput: true,
    workerRetainedContinuationAdmission: admission,
    workerRetainedContinuationPlan: continuationPlan
  }).then((chainStatus) => {
    const completed = chainStatus?.status === 'worker-offscreen-mechanics-stage-chain-completed';
    const applied = chainStatus?.workerRetainedContinuationApplied === true;
    if (completed && applied) {
      ctx.workerOffscreenRetainedStateContinuationCompletedSignature = signature;
    }
    const continuationStatus = ctx.publishWorkerOffscreenRetainedStateContinuationStatus(base(
      completed && applied
        ? 'presentation-worker-retained-state-continuation-completed'
        : 'presentation-worker-retained-state-continuation-blocked',
      {
        inFlight: false,
        sequence,
        chainStatus: chainStatus?.status || null,
        chain: chainStatus || null,
        sameWorkerGpuHandoff: chainStatus?.sameWorkerGpuHandoff ?? null,
        continuationPlan,
        continuationPlanStatus: continuationPlan.status,
        useWorkerRetainedInput: continuationPlan.useWorkerRetainedInput === true,
        workerRetainedContinuationApplied: applied,
        workerRetainedContinuationInputStatus:
          chainStatus?.workerRetainedContinuationInputStatus || null,
        blocker: completed && applied
          ? null
          : (chainStatus?.blocker || chainStatus?.workerRetainedContinuationInputStatus || 'retained-continuation-not-applied')
      }
    ));
    if (completed && applied) {
      ctx.maybeRequestWorkerOffscreenRetainedCompactSnapshotExport({
        admission,
        continuationStatus,
        reason: 'presentation-worker-retained-continuation-completed'
      });
    }
    return continuationStatus;
  }).catch((error) => ctx.publishWorkerOffscreenRetainedStateContinuationStatus(base(
    'presentation-worker-retained-state-continuation-failed',
    {
      inFlight: false,
      sequence,
      continuationPlan,
      continuationPlanStatus: continuationPlan.status,
      errorName: error instanceof Error ? error.name : null,
      errorMessage: error instanceof Error ? error.message : String(error)
    }
  ))).finally(() => {
    if (ctx.workerOffscreenRetainedStateContinuationSignature === signature) {
      ctx.workerOffscreenRetainedStateContinuationPromise = null;
    }
  });
  return runningStatus;
}

export function maybeAdmitWorkerOffscreenRetainedStatePromotionCandidateRecord(ctx, {
  candidate = ctx.currentWorkerOffscreenRetainedStatePromotionCandidate(),
  reason = 'worker-offscreen-retained-state-promotion-candidate'
} = {}) {
  if (candidate?.status !== ctx.ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_READY_STATUS) {
    ctx.workerOffscreenRetainedStatePromotionAdmissionSignature = null;
    ctx.publishWorkerOffscreenRetainedStateContinuationStatus(null);
    return ctx.publishWorkerOffscreenRetainedStatePromotionAdmission(null);
  }
  const signature = ctx.buildWorkerOffscreenRetainedStatePromotionAdmissionSignature(candidate);
  const currentAdmission = ctx.currentWorkerOffscreenRetainedStatePromotionAdmission();
  if (
    signature
    && ctx.workerOffscreenRetainedStatePromotionAdmissionSignature === signature
    && currentAdmission?.committed === true
  ) {
    return currentAdmission;
  }
  const host = ctx.resolveSceneResidentAuthorityHost();
  if (typeof host?.admitPresentationWorkerRetainedStatePromotionCandidate !== 'function') {
    ctx.workerOffscreenRetainedStatePromotionAdmissionSignature = signature;
    return ctx.publishWorkerOffscreenRetainedStatePromotionAdmission(
      buildWorkerOffscreenRetainedStatePromotionAdmissionBlockedStatus({
        reason,
        signature,
        nowMsFn: ctx.nowMs
      })
    );
  }
  try {
    const admission = host.admitPresentationWorkerRetainedStatePromotionCandidate({
      candidate,
      workerModuleUrl: '/workers/ulg-mechanics-resident-stage.worker.js',
      sourceTaskId: candidate.sourceSignature || candidate.chainAutoStatus || null,
      taskId: `ulg:presentation-worker-retained-state-promotion:${candidate.stateKey || candidate.sourceSignature || signature}`
    });
    ctx.workerOffscreenRetainedStatePromotionAdmissionSignature = signature;
    const publishedAdmission = ctx.publishWorkerOffscreenRetainedStatePromotionAdmission({
      ...admission,
      reason,
      candidateSignature: signature
    });
    ctx.maybeRunWorkerOffscreenRetainedStateContinuation({
      admission: publishedAdmission,
      candidate,
      reason: 'presentation-worker-retained-state-admission-published'
    });
    return publishedAdmission;
  } catch (error) {
    ctx.workerOffscreenRetainedStatePromotionAdmissionSignature = signature;
    return ctx.publishWorkerOffscreenRetainedStatePromotionAdmission(
      buildWorkerOffscreenRetainedStatePromotionAdmissionFailedStatus({
        reason,
        signature,
        error,
        nowMsFn: ctx.nowMs
      })
    );
  }
}

export function refreshWorkerOffscreenRetainedStatePromotionCandidateRecord(ctx, {
  reason = 'worker-offscreen-retained-state-promotion-refresh',
  chainAutoStatus = ctx.scene.userData.sphWorkerOffscreenResidentStageChainAuto || null,
  chainStatus = chainAutoStatus?.chain || ctx.scene.userData.sphWorkerOffscreenResidentStageChain || null
} = {}) {
  if (
    ctx.workerOffscreenRetainedStateContinuationPromise
    || ctx.currentWorkerOffscreenRetainedStateContinuationStatus()?.inFlight === true
  ) {
    return ctx.currentWorkerOffscreenRetainedStatePromotionCandidate();
  }
  const autoStatus = chainAutoStatus || ctx.scene.userData.sphWorkerOffscreenResidentStageChainAuto || null;
  const chain = chainStatus || autoStatus?.chain || ctx.scene.userData.sphWorkerOffscreenResidentStageChain || null;
  const chainCompleted = (
    autoStatus?.status === 'presentation-worker-mechanics-stage-chain-auto-completed'
    || chain?.status === 'worker-offscreen-mechanics-stage-chain-completed'
  );
  if (!chainCompleted) {
    ctx.publishWorkerOffscreenRetainedStatePromotionAdmission(null);
    ctx.publishWorkerOffscreenRetainedStateContinuationStatus(null);
    return ctx.publishWorkerOffscreenRetainedStatePromotionCandidate(null);
  }
  const published = ctx.publishWorkerOffscreenRetainedStatePromotionCandidate(
    buildWorkerOffscreenRetainedStatePromotionCandidateRecord({
      reason,
      autoStatus,
      chain,
      renderRows: ctx.currentWorkerOffscreenRenderRowsStatus(),
      residentStage: ctx.currentWorkerOffscreenResidentStageStatus(),
      candidateSchema: ctx.ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_SCHEMA,
      readyStatus: ctx.ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_READY_STATUS,
      pendingAdmissionStatus: ctx.ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_PENDING_ADMISSION_STATUS,
      admissionBridgeSchema: ctx.ULG_RESIDENT_STATE_COMMIT_ADMISSION_SCHEMA,
      compactSnapshotSchema: ctx.ULG_REMOTE_TASK_GRAPH_COMPACT_BUFFER_SNAPSHOT_SCHEMA,
      nowMsFn: ctx.nowMs
    })
  );
  ctx.maybeAdmitWorkerOffscreenRetainedStatePromotionCandidate({
    candidate: published,
    reason
  });
  return published;
}

export function refreshWorkerOffscreenRetainedGpuBufferHandoffRecord(ctx, {
  renderRowsExecution = null,
  surfaceDraw = null,
  deviceResult = null,
  reason = 'resident-render-refresh'
} = {}) {
  if (!ctx.workerOffscreenPresentationBridge?.resolveRetainedGpuBufferHandoff) {
    return ctx.publishWorkerOffscreenRetainedGpuBufferHandoffStatus(null);
  }
  const status = ctx.workerOffscreenPresentationBridge.resolveRetainedGpuBufferHandoff({
    retainedRenderRowsBufferAvailable: Boolean(renderRowsExecution?.renderRowsBuffer),
    retainedRenderRowsBufferByteLength: renderRowsExecution?.renderRowsBufferByteLength ?? 0,
    retainedSurfaceDrawBufferAvailable: Boolean(
      surfaceDraw?.drawRowsBufferRetained
      || surfaceDraw?.compactedVertexRowsBufferRetained
      || surfaceDraw?.compactPositionRowsBufferRetained
    ),
    retainedSurfaceDrawBufferByteLength:
      surfaceDraw?.drawRowsBufferByteLength
      ?? surfaceDraw?.compactedVertexRowsBufferByteLength
      ?? surfaceDraw?.compactPositionRowsBufferByteLength
      ?? 0,
    gpuBufferStructuredCloneSupported: false,
    gpuBufferStructuredCloneProbeStatus:
      'gpubuffer-worker-structured-clone-blocked-local-https-probe',
    gpuBufferStructuredCloneProbeReason:
      "local HTTPS Playwright probe threw DataCloneError: GPUBuffer object could not be cloned",
    workerPresentationDeviceOwner: 'worker-owned-presentation-device',
    residentBufferDeviceOwner: deviceResult?.rendererOwnedDevice
      ? 'main-thread-renderer-owned-resident-device'
      : 'main-thread-resident-device',
    reason
  });
  return ctx.publishWorkerOffscreenRetainedGpuBufferHandoffStatus(status);
}

export function submitWorkerOffscreenRenderRowsRecord(ctx, {
  decoded = null,
  sphParticleState = null,
  reason = 'resident-render-rows-refresh',
  suppressWorkerDrawForExplicitMainThreadBridge = false
} = {}) {
  if (!ctx.workerOffscreenPresentationBridge?.drawRenderRows) {
    return ctx.publishWorkerOffscreenRenderRowsStatus(null);
  }
  if (suppressWorkerDrawForExplicitMainThreadBridge) {
    // An explicitly selected main-thread bridge owns the visible output for
    // this refresh; clear the worker-presented canvas (it sits above the
    // main-thread canvas) so stale worker sprites do not occlude it.
    ctx.workerOffscreenPresentationBridge.clearPresentation?.({
      backgroundColor: ctx.sceneBackgroundColorHex,
      reason: `explicit-main-thread-bridge:${reason}`
    });
    return ctx.publishWorkerOffscreenRenderRowsStatus({
      status: 'worker-offscreen-render-rows-suppressed-explicit-main-thread-bridge',
      reason: 'explicit main-thread surface-draw bridge owns the visible output',
      particleCount: sphParticleState?.particleCount ?? 0,
      inputTransferBytes: 0
    });
  }
  const positionsM = decoded?.positionsM || null;
  const policy = ctx.scene.userData.sphPeerComputeRenderOwnershipPolicy || null;
  const useResidentProducer =
    policy?.effectiveMode === ULG_PEERCOMPUTE_RENDER_OWNERSHIP_MODES.WORKER_OWNED_RESIDENT_RENDER_PRODUCER
    && typeof ctx.workerOffscreenPresentationBridge.drawResidentRenderProducer === 'function';
  const canUseResidentParticleStateProducer = Boolean(
    useResidentProducer
    && typeof ctx.workerOffscreenPresentationBridge.drawResidentParticleStateProducer === 'function'
    && sphParticleState?.state instanceof Float32Array
    && sphParticleState?.thermo instanceof Float32Array
    && Math.max(0, Math.floor(Number(sphParticleState?.particleCount) || 0)) > 0
    // Stale CPU arrays under GPU-resident continuation would freeze the
    // worker canvas at the packed t=0 positions (content-hash cache is
    // reused forever); prefer fresh render rows whenever this refresh
    // actually decoded them. Pinned-no-full diagnostic refreshes carry no
    // fresh rows, so the cached producer frame remains the honest output.
    && (sphParticleState?.cpuStateStale !== true || !(positionsM?.length > 0))
  );
  const drawFn = useResidentProducer
    ? ctx.workerOffscreenPresentationBridge.drawResidentRenderProducer.bind(ctx.workerOffscreenPresentationBridge)
    : ctx.workerOffscreenPresentationBridge.drawRenderRows.bind(ctx.workerOffscreenPresentationBridge);
  if (!canUseResidentParticleStateProducer && (!positionsM || positionsM.length <= 0)) {
    return ctx.publishWorkerOffscreenRenderRowsStatus(
      drawFn({
        positionsM,
        reason: useResidentProducer
          ? `worker-owned-resident-render-producer:${reason}`
          : reason
      })
    );
  }
  const backingMinPx = Math.max(
    1,
    Math.min(Number(ctx.renderer.domElement?.width) || ctx.width, Number(ctx.renderer.domElement?.height) || ctx.height)
  );
  const commonDrawOptions = {
    viewProjectionMatrix: ctx.workerOffscreenViewProjectionMatrix(),
    boxDimsM: [...ctx.dims],
    // Display arbitration: fresh row/producer draws carry the sim step so
    // the worker can reject presenting anything older than what is
    // already on screen.
    sphStep: Number.isFinite(Number(sphParticleState?.step)) ? Number(sphParticleState.step) : null,
    radiusScalePx: Math.max(48, Math.min(240, backingMinPx * 0.14)),
    fallbackPointSizePx: Math.max(3, Math.min(8, backingMinPx * 0.008)),
    minPointSizePx: 2,
    maxPointSizePx: Math.max(12, Math.min(28, backingMinPx * 0.035)),
    reason: useResidentProducer
      ? `worker-owned-resident-render-producer:${reason}`
      : reason
  };
  const particlePhaseIds = !canUseResidentParticleStateProducer && Array.isArray(decoded?.rows)
    ? decoded.rows.map((row) => row?.phaseId)
    : null;
  const residentParticleStateColorRows = canUseResidentParticleStateProducer
    ? ctx.workerResidentParticleStateProducerColorRows(decoded, {
        sphParticleState,
        materialProperties: ctx.currentMaterialProperties,
        reactionTable: ctx.sphReactionTable
      })
    : null;
  const residentParticleStateSourceCache = canUseResidentParticleStateProducer
    ? ctx.workerResidentParticleStateProducerSourceCacheDescriptor(
        sphParticleState,
        residentParticleStateColorRows
      )
    : null;
  const status = canUseResidentParticleStateProducer
    ? ctx.workerOffscreenPresentationBridge.drawResidentParticleStateProducer({
        sphParticleState,
        materialColorRows: residentParticleStateColorRows,
        sourceCacheKey: residentParticleStateSourceCache?.key ?? null,
        sourceCacheKeyStrategy: residentParticleStateSourceCache?.strategy ?? null,
        sourceCpuStateStale: residentParticleStateSourceCache?.cpuStateStale ?? null,
        ...commonDrawOptions
      })
    : drawFn({
        positionsM,
        colorsRgb: decoded.colorsRgb || null,
        particleRadiiM: decoded.particleRadiiM || null,
        particlePhaseIds,
        sourceCacheKey: useResidentProducer
          ? ctx.workerResidentRenderProducerSourceCacheKey(decoded, particlePhaseIds)
          : null,
        ...commonDrawOptions
      });
  return ctx.publishWorkerOffscreenRenderRowsStatus(status);
}

export function maybeRunWorkerOffscreenResidentStageChainAutoRecord(ctx, {
  reason = 'policy-auto-presentation-worker-resident-stage-chain',
  sourceExecution = null,
  force = false,
  retryIndex = 0,
  retryLimit = 0,
  retryDelayMs = 100
} = {}) {
  const policy = ctx.scene.userData.sphPeerComputeRenderOwnershipPolicy
    || ctx.sceneRenderOwnershipPolicy
    || null;
  if (policy?.presentationWorkerResidentStagesRequested !== true) return null;
  const source = ctx.workerOffscreenResidentStageChainAutoSource({ sourceExecution });
  const presentationStatus = ctx.currentWorkerOffscreenPresentationStatus();
  const signature = source.sourceSignature
    ? [
        source.sourceSignature,
        policy.presentationWorkerResidentStageTransport || 'transport-pending'
      ].join('|')
    : null;
  const base = (status, extra = {}) => ctx.workerOffscreenResidentStageChainAutoBaseStatus({
    status,
    reason,
    policy,
    presentationStatus,
    source,
    sequence: extra.sequence ?? (ctx.workerOffscreenResidentStageChainAutoSequence || null),
    retryIndex,
    extra
  });
  const mainThreadSurfaceDrawRouteSelected = Boolean(
    ctx.isMainThreadResidentSurfaceDrawBridgeMode(
      ctx.residentSurfaceDrawDiagnosticModeDefault
    )
    || ctx.scene.userData.sphMainThreadSurfaceDrawDisplayOwnership?.requested
      === true
  );
  if (mainThreadSurfaceDrawRouteSelected) {
    return ctx.publishWorkerOffscreenResidentStageChainAutoStatus(base(
      'presentation-worker-mechanics-stage-chain-auto-suppressed-main-thread-display-owner',
      {
        blocker: 'main-thread-surface-draw-display-owns-visible-output',
        mainThreadSurfaceDrawRouteSelected: true,
        configuredSurfaceDrawDiagnosticMode:
          ctx.residentSurfaceDrawDiagnosticModeDefault || null
      }
    ));
  }
  if (policy.presentationWorkerResidentStagesReady !== true) {
    return ctx.publishWorkerOffscreenResidentStageChainAutoStatus(base(
      'presentation-worker-mechanics-stage-chain-auto-blocked-policy-not-ready',
      { blocker: 'presentation-worker-resident-stage-policy-not-ready' }
    ));
  }
  if (
    !source.sphParticleState?.state
    || !source.sphParticleState?.thermo
    || !source.mlsMpmParticleState?.mechanics
    || !signature
  ) {
    return ctx.publishWorkerOffscreenResidentStageChainAutoStatus(base(
      'presentation-worker-mechanics-stage-chain-auto-blocked-state-unavailable',
      { blocker: 'cloneable-sph-and-mls-mpm-particle-state-required' }
    ));
  }
  const presentationReady = Boolean(
    ctx.workerOffscreenPresentationBridge?.runResidentStageOnPresentationDevice
    && presentationStatus?.canvasTransferred
    && presentationStatus?.workerReady
    && presentationStatus?.status !== 'worker-offscreen-presentation-disposed'
  );
  if (!presentationReady) {
    const pending = ctx.publishWorkerOffscreenResidentStageChainAutoStatus(base(
      'presentation-worker-mechanics-stage-chain-auto-pending-presentation-worker',
      { blocker: 'worker-offscreen-presentation-ready-required' }
    ));
    if (retryIndex < retryLimit && ctx.running) {
      setTimeout(() => {
        if (!ctx.running) return;
        ctx.maybeRunWorkerOffscreenResidentStageChainAuto({
          reason,
          sourceExecution,
          force,
          retryIndex: retryIndex + 1,
          retryLimit,
          retryDelayMs
        });
      }, Math.max(25, Number(retryDelayMs) || 100));
    }
    return pending;
  }
  if (
    !force
    && ctx.workerOffscreenResidentStageChainAutoPromise
    && ctx.workerOffscreenResidentStageChainAutoSignature === signature
  ) {
    return ctx.publishWorkerOffscreenResidentStageChainAutoStatus(base(
      'presentation-worker-mechanics-stage-chain-auto-joining-in-flight',
      { inFlight: true }
    ));
  }
  if (!force && ctx.workerOffscreenResidentStageChainAutoPromise) {
    const deferred = ctx.publishWorkerOffscreenResidentStageChainAutoStatus(base(
      'presentation-worker-mechanics-stage-chain-auto-deferred-in-flight',
      {
        inFlight: true,
        pendingSourceSignature: signature,
        activeSourceSignature: ctx.workerOffscreenResidentStageChainAutoSignature
      }
    ));
    if (retryIndex < retryLimit && ctx.running) {
      setTimeout(() => {
        if (!ctx.running) return;
        ctx.maybeRunWorkerOffscreenResidentStageChainAuto({
          reason,
          sourceExecution,
          force,
          retryIndex: retryIndex + 1,
          retryLimit,
          retryDelayMs
        });
      }, Math.max(25, Number(retryDelayMs) || 100));
    }
    return deferred;
  }
  if (
    !force
    && ctx.workerOffscreenResidentStageChainAutoCompletedSignature === signature
  ) {
    return ctx.scene.userData.sphWorkerOffscreenResidentStageChainAuto || base(
      'presentation-worker-mechanics-stage-chain-auto-cache-hit'
    );
  }
  const sequence = ctx.workerOffscreenResidentStageChainAutoSequence + 1;
  ctx.workerOffscreenResidentStageChainAutoSequence = sequence;
  const runGeneration = ctx.mlsMpmResidentExecutionGeneration;
  ctx.workerOffscreenResidentStageChainAutoSignature = signature;
  const runningStatus = ctx.publishWorkerOffscreenResidentStageChainAutoStatus(base(
    'presentation-worker-mechanics-stage-chain-auto-running',
    {
      sequence,
      inFlight: true,
      residentExecutionGeneration: runGeneration
    }
  ));
  ctx.workerOffscreenResidentStageChainAutoPromise = ctx.runWorkerOffscreenMechanicsStageChainOnPresentationDevice({
    reason,
    timeoutMs: 7000,
    laneId: 'ulg:scene:presentation-worker-auto-mechanics-chain',
    stateKey: `ulg:scene:presentation-worker-auto-mechanics-chain:${sequence}`,
    sourceSphParticleState: source.sphParticleState,
    sourceMlsMpmParticleState: source.mlsMpmParticleState,
    sourceSignature: source.sourceSignature,
    sourceMode: source.sourceMode,
    sourceCpuStateStale: source.sourceCpuStateStale,
    latestResidentOutputCpuStateStale: source.latestResidentOutputCpuStateStale,
    autoRun: true
  }).then((chainStatus) => {
    const stale = runGeneration !== ctx.mlsMpmResidentExecutionGeneration;
    const completed = chainStatus?.status === 'worker-offscreen-mechanics-stage-chain-completed';
    if (!stale && completed) {
      ctx.workerOffscreenResidentStageChainAutoCompletedSignature = signature;
    }
    return ctx.publishWorkerOffscreenResidentStageChainAutoStatus(base(
      stale
        ? 'presentation-worker-mechanics-stage-chain-auto-stale-discarded'
        : (completed
          ? 'presentation-worker-mechanics-stage-chain-auto-completed'
          : 'presentation-worker-mechanics-stage-chain-auto-blocked'),
      {
        sequence,
        inFlight: false,
        residentExecutionGeneration: runGeneration,
        currentResidentExecutionGeneration: ctx.mlsMpmResidentExecutionGeneration,
        stale,
        chainStatus: chainStatus?.status ?? null,
        chain: chainStatus || null,
        sameWorkerGpuHandoff: chainStatus?.sameWorkerGpuHandoff ?? null,
        blocker: chainStatus?.blocker ?? null
      }
    ));
  }).catch((error) => ctx.publishWorkerOffscreenResidentStageChainAutoStatus(base(
    'presentation-worker-mechanics-stage-chain-auto-failed',
    {
      sequence,
      inFlight: false,
      residentExecutionGeneration: runGeneration,
      errorName: error instanceof Error ? error.name : null,
      errorMessage: error instanceof Error ? error.message : String(error)
    }
  ))).finally(() => {
    if (ctx.workerOffscreenResidentStageChainAutoSignature === signature) {
      ctx.workerOffscreenResidentStageChainAutoPromise = null;
    }
  });
  return runningStatus;
}

export function workerOffscreenMechanicsStagePayloadRecord(ctx, {
  stageId,
  laneId,
  stateKey,
  timeoutMs,
  taskIdPrefix,
  sourceSphParticleState = null,
  sourceMlsMpmParticleState = null,
  useWorkerRetainedG2pInput = false,
  workerRetainedContinuationAdmission = null,
  workerRetainedContinuationPlan = null
}) {
  const currentSphState = sourceSphParticleState
    || ctx.sphGpuParticleState
    || ctx.scene.userData.sphGpuParticleState
    || null;
  const currentMlsState = sourceMlsMpmParticleState
    || ctx.mlsMpmGpuParticleState
    || ctx.scene.userData.mlsMpmGpuParticleState
    || null;
  return buildWorkerOffscreenMechanicsStagePayload({
    stageId,
    laneId,
    stateKey,
    timeoutMs,
    taskIdPrefix,
    currentSphState,
    currentMlsState,
    dims: ctx.dims,
    retainedCompactSnapshotExportRequested:
      ctx.scene.userData.sphPeerComputeRenderOwnershipPolicy?.retainedCompactSnapshotExportRequested === true,
    presentationWorkerRenderRetainedStageOutput:
      ctx.workerOffscreenRetainedStageOutputRenderRequest({
        stageId,
        laneId,
        stateKey,
        sphParticleState: currentSphState,
        mlsMpmParticleState: currentMlsState,
        reason: `presentation-worker-retained-stage-output:${stageId}`
      }),
    useWorkerRetainedG2pInput,
    workerRetainedContinuationAdmission,
    workerRetainedContinuationPlan
  });
}

export async function runWorkerOffscreenMechanicsStageChainOnPresentationDeviceRecord(ctx, {
  reason = 'scene-api-run-mechanics-stage-chain-on-presentation-device',
  timeoutMs = 7000,
  laneId = 'ulg:scene:presentation-worker-mechanics-chain',
  stateKey = 'ulg:scene:presentation-worker-mechanics-chain-state',
  sourceSphParticleState = null,
  sourceMlsMpmParticleState = null,
  sourceSignature = null,
  sourceMode = null,
  sourceCpuStateStale = null,
  latestResidentOutputCpuStateStale = null,
  autoRun = false,
  useWorkerRetainedG2pInput = false,
  workerRetainedContinuationAdmission = null,
  workerRetainedContinuationPlan = null
} = {}) {
  const currentSphState = sourceSphParticleState
    || ctx.sphGpuParticleState
    || ctx.scene.userData.sphGpuParticleState
    || null;
  const currentMlsState = sourceMlsMpmParticleState
    || ctx.mlsMpmGpuParticleState
    || ctx.scene.userData.mlsMpmGpuParticleState
    || null;
  const chainStatus = {
    schema: 'peercompute.ulg.presentation-worker-mechanics-stage-chain.v0',
    status: 'worker-offscreen-mechanics-stage-chain-running',
    reason,
    laneId,
    stateKey,
    stageIds: ['p2g', 'gridUpdate', 'g2p'],
    stages: [],
    autoRun: Boolean(autoRun),
    sourceSignature: sourceSignature || (
      ctx.sphGpuParticleSignature(currentSphState) && ctx.mlsMpmGpuParticleSignature(currentMlsState)
        ? `${ctx.sphGpuParticleSignature(currentSphState)}|${ctx.mlsMpmGpuParticleSignature(currentMlsState)}`
        : null
    ),
    sourceMode: sourceMode || 'scene-cpu-state',
    sourceStep: currentSphState?.step ?? currentMlsState?.step ?? null,
    sourceTime: currentSphState?.time ?? currentMlsState?.time ?? null,
    sourceCpuStateStale: sourceCpuStateStale ?? Boolean(
      currentSphState?.cpuStateStale || currentMlsState?.cpuStateStale
    ),
    latestResidentOutputCpuStateStale:
      latestResidentOutputCpuStateStale ?? null,
    workerRetainedContinuationRequested: useWorkerRetainedG2pInput === true,
    workerRetainedContinuationAdmissionStatus:
      workerRetainedContinuationAdmission?.status || null,
    workerRetainedContinuationAdmissionCommitted:
      workerRetainedContinuationAdmission?.committed === true,
    workerRetainedContinuationSourceHotBufferKey:
      workerRetainedContinuationAdmission?.hotBufferKey
      || workerRetainedContinuationPlan?.sourceHotBufferKey
      || null,
    workerRetainedContinuationPlanStatus:
      workerRetainedContinuationPlan?.status || null,
    workerRetainedContinuationUseWorkerRetainedInput:
      workerRetainedContinuationPlan?.useWorkerRetainedInput === true
      || useWorkerRetainedG2pInput === true,
    authoritativeStateMutation: false,
    statePromotionStatus: 'not-promoted-worker-local-output-awaiting-state-manager-admission',
    statePromotionReason:
      'presentation-worker retained output can render locally; authoritative state mutation waits for StateManager admission of worker-local retained refs',
    updatedAtMs: ctx.nowMs(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
  ctx.scene.userData.sphWorkerOffscreenResidentStageChain = chainStatus;
  ctx.renderer.userData.sphWorkerOffscreenResidentStageChain = chainStatus;
  if (
    !currentSphState?.state
    || !currentSphState?.thermo
    || !currentMlsState?.mechanics
  ) {
    chainStatus.status = 'worker-offscreen-mechanics-stage-chain-blocked-state-unavailable';
    chainStatus.reason = 'resident SPH and MLS-MPM particle state buffers are required';
    chainStatus.updatedAtMs = ctx.nowMs();
    return chainStatus;
  }
  for (const stageId of chainStatus.stageIds) {
    const payload = ctx.workerOffscreenMechanicsStagePayload({
      stageId,
      laneId,
      stateKey,
      timeoutMs,
      taskIdPrefix: `${laneId}:${stateKey}`,
      sourceSphParticleState: currentSphState,
      sourceMlsMpmParticleState: currentMlsState,
      useWorkerRetainedG2pInput,
      workerRetainedContinuationAdmission,
      workerRetainedContinuationPlan
    });
    const submitted = ctx.submitWorkerOffscreenResidentStageOnPresentationDevice({
      payload,
      reason: `${reason}:${stageId}`
    });
    if (!/submit-posted|started|completed/.test(String(submitted?.status || ''))) {
      const compact = ctx.compactWorkerOffscreenResidentStageStatus(submitted);
      chainStatus.stages.push(compact);
      chainStatus.status = 'worker-offscreen-mechanics-stage-chain-blocked';
      chainStatus.blocker = submitted?.status || 'resident-stage-submit-blocked';
      chainStatus.updatedAtMs = ctx.nowMs();
      return chainStatus;
    }
    const completed = await ctx.waitForWorkerOffscreenResidentStageTerminal(stageId, timeoutMs);
    const compact = ctx.compactWorkerOffscreenResidentStageStatus(completed);
    chainStatus.stages.push(compact);
    chainStatus.updatedAtMs = ctx.nowMs();
    if (
      compact.status !== 'worker-offscreen-resident-stage-on-presentation-device-completed'
      || compact.gpuFenceSatisfied !== true
    ) {
      chainStatus.status = 'worker-offscreen-mechanics-stage-chain-blocked';
      chainStatus.blocker = compact.status || 'resident-stage-not-completed';
      return chainStatus;
    }
  }
  chainStatus.status = 'worker-offscreen-mechanics-stage-chain-completed';
  chainStatus.workerDeviceSource = 'offscreen-presentation-worker-device';
  chainStatus.sameWorkerGpuHandoff = chainStatus.stages.every((stage) => stage.sameWorkerGpuHandoff === true);
  const p2gStage = chainStatus.stages.find((stage) => stage.stageId === 'p2g') || null;
  chainStatus.workerRetainedContinuationInputStatus =
    p2gStage?.workerRetainedContinuationInputStatus || null;
  chainStatus.workerRetainedContinuationApplied =
    p2gStage?.workerRetainedContinuationInputStatus === 'applied-worker-retained-g2p-input';
  chainStatus.updatedAtMs = ctx.nowMs();
  return chainStatus;
}

export function destroyCapturedMlsMpmResidentExecutionArtifactsRecord(ctx, {
  residentSteps = null,
  residentStep = null,
  p2gGridProjection = null,
  gridUpdate = null,
  g2pReconstruction = null,
  preserveResidentProductMassHandles = [],
  preserveBuffers = [],
  queueOrderedFinalConsumer = null
} = {}) {
  if (residentSteps) {
    ctx.destroyMlsMpmResidentStepsBuffers(residentSteps, {
      preserveResidentProductMassHandles,
      preserveBuffers,
      queueOrderedFinalConsumer
    });
  } else if (residentStep) {
    ctx.destroyMlsMpmResidentStepBuffers(residentStep, {
      preserveResidentProductMassHandles,
      preserveBuffers,
      queueOrderedFinalConsumer
    });
  } else {
    const preserved = new Set((preserveBuffers || []).filter(Boolean));
    const destroyUnlessPreserved = (buffer) => {
      if (!buffer || preserved.has(buffer)) return;
      buffer.destroy?.();
    };
    destroyUnlessPreserved(p2gGridProjection?.gpuResult?.gridBuffer);
    destroyUnlessPreserved(p2gGridProjection?.gridBuffer);
    destroyUnlessPreserved(gridUpdate?.gpuResult?.updatedGridBuffer);
    destroyUnlessPreserved(gridUpdate?.updatedGridBuffer);
    if (g2pReconstruction?.destroyOutputParticleBuffers) {
      g2pReconstruction.destroyOutputParticleBuffers();
    } else {
      g2pReconstruction?.gpuResult?.destroyOutputParticleBuffers?.();
    }
  }
}

export function clearMlsMpmResidentExecutionArtifactsRecord(ctx, {
  preserveResidentProductMassHandles = [],
  preserveBuffers = [],
  deferDevice = null,
  queueOrderedFinalConsumer = null
} = {}) {
  const captured = {
    residentSteps: ctx.mlsMpmResidentSteps,
    residentStep: ctx.mlsMpmResidentStep,
    p2gGridProjection: ctx.mlsMpmP2gGridProjection,
    gridUpdate: ctx.mlsMpmGridUpdate,
    g2pReconstruction: ctx.mlsMpmG2pReconstruction
  };
  const activeSchroederProxyExecutorBuffers =
    ctx.sphResidentSurfaceDrawRenderBridge?.schroederRenderProxyNativeExecutor?.drawCommands
      ?.map((command) => command?.retainedBuffer)
      .filter(Boolean)
    || [];
  const leasedSchroederProxyExecutorBuffers =
    [...ctx.activeSchroederRenderProxyRetainedBufferLeases]
      .flatMap((lease) => lease?.buffers || [])
      .filter(Boolean);
  const persistentPressureGasCellBuffer = ctx.pressureInterfaceGasCellFieldImportBuffer(
    ctx.sphResidentPressureInterfaceState
      ?.pressureInterfaceGasCellFieldImportPublication
      ?.pressureInterfaceGasCellFieldImport
  );
  const capturedResidentExecution = captured.residentSteps || captured.residentStep || null;
  const queueOrderedCleanupRecord =
    capturedResidentExecution
      ? ctx.residentExecutionCleanupClaimRecords.get(capturedResidentExecution)
        ?? null
      : null;
  const effectiveQueueOrderedFinalConsumer =
    queueOrderedFinalConsumer
    ?? queueOrderedCleanupRecord?.finalConsumer
    ?? null;
  const normalizedPreserveBuffers = [...new Set([
    ...(preserveBuffers || []).filter(Boolean),
    ...(
      effectiveQueueOrderedFinalConsumer
        ? []
        : activeSchroederProxyExecutorBuffers
    ),
    ...(
      effectiveQueueOrderedFinalConsumer
        ? []
        : leasedSchroederProxyExecutorBuffers
    ),
    persistentPressureGasCellBuffer
  ].filter(Boolean))];
  const normalizedPreserveResidentProductMassHandles = [...new Set(
    (preserveResidentProductMassHandles || []).filter(Boolean)
  )];
  const capturedResidentFinalStep = capturedResidentExecution?.finalStep || capturedResidentExecution;
  const capturedResidentUploads = capturedResidentExecution?.nextParticleUploads
    || capturedResidentFinalStep?.nextParticleUploads
    || null;
  const capturedSchroederSuccessorSourceFamilies =
    ctx.schroederSpatialSuccessorSourceFamiliesFromResidentExecution(
      capturedResidentExecution
    );
  const capturedResidentDevice = webGpuBufferDevice(
    capturedResidentUploads?.sphParticleUpload?.stateBuffer
  )
    || webGpuBufferDevice(capturedResidentUploads?.mlsMpmParticleUpload?.mechanicsBuffer)
    || webGpuBufferDevice(
      captured.p2gGridProjection?.gpuResult?.gridBuffer
      || captured.p2gGridProjection?.gridBuffer
    )
    || webGpuBufferDevice(
      captured.gridUpdate?.gpuResult?.updatedGridBuffer
      || captured.gridUpdate?.updatedGridBuffer
    )
    || webGpuBufferDevice(
      captured.g2pReconstruction?.gpuResult?.stateBuffer
      || captured.g2pReconstruction?.stateBuffer
    );
  ctx.mlsMpmP2gGridProjection = null;
  ctx.mlsMpmP2gGridProjectionSignature = null;
  ctx.scene.userData.mlsMpmP2gGridProjection = null;
  ctx.mlsMpmGridUpdate = null;
  ctx.mlsMpmGridUpdateSignature = null;
  ctx.scene.userData.mlsMpmGridUpdate = null;
  ctx.mlsMpmG2pReconstruction = null;
  ctx.mlsMpmG2pReconstructionSignature = null;
  ctx.scene.userData.mlsMpmG2pReconstruction = null;
  ctx.mlsMpmResidentStep = null;
  ctx.mlsMpmResidentStepSignature = null;
  ctx.scene.userData.mlsMpmResidentStep = null;
  ctx.mlsMpmResidentSteps = null;
  ctx.mlsMpmResidentStepsSignature = null;
  ctx.scene.userData.mlsMpmResidentSteps = null;
  ctx.scene.userData.schroederPhaseVolumeDiagnostics = null;
  ctx.scene.userData.schroederPhaseVolumeAssignmentOverlayFeedback = null;
  ctx.schroederParticleStorageAdoptionGuardState = null;
  ctx.scene.userData.schroederRenderSource = null;
  ctx.scene.userData.schroederRenderProxyDescriptorPlan = null;
  ctx.scene.userData.schroederRenderProxyVisibleConsumer = null;
  ctx.scene.userData.schroederRenderProxyDrawSource = null;
  ctx.scene.userData.schroederRenderProxyBackendSelection = null;
  ctx.renderer.userData.schroederPhaseVolumeDiagnostics = null;
  ctx.renderer.userData.schroederPhaseVolumeAssignmentOverlayFeedback = null;
  ctx.renderer.userData.schroederRenderSource = null;
  ctx.renderer.userData.schroederRenderProxyDescriptorPlan = null;
  ctx.renderer.userData.schroederRenderProxyVisibleConsumer = null;
  ctx.renderer.userData.schroederRenderProxyDrawSource = null;
  ctx.renderer.userData.schroederRenderProxyBackendSelection = null;
  if (queueOrderedCleanupRecord) {
    queueOrderedCleanupRecord.cleanupState.preserveBuffers =
      normalizedPreserveBuffers;
    queueOrderedCleanupRecord.cleanupState
      .preserveResidentProductMassHandles =
        normalizedPreserveResidentProductMassHandles;
  }
  const cleanup = queueOrderedCleanupRecord?.cleanup
    ?? (() => ctx.destroyCapturedMlsMpmResidentExecutionArtifacts({
      ...captured,
      preserveResidentProductMassHandles:
        normalizedPreserveResidentProductMassHandles,
      preserveBuffers: normalizedPreserveBuffers
    }));
  const cleanupDevice = capturedResidentDevice || deferDevice;
  const scheduleCleanup = () => {
    if (queueOrderedCleanupRecord) {
      queueOrderedCleanupRecord.cleanupState
        .queueOrderedFinalConsumer =
          effectiveQueueOrderedFinalConsumer;
    }
    const exactQueueOrderedCleanup = Boolean(
      queueOrderedCleanupRecord
      && effectiveQueueOrderedFinalConsumer
    );
    if (queueOrderedCleanupRecord && !exactQueueOrderedCleanup) {
      cancelQueueOrderedCleanupClaim(
        queueOrderedCleanupRecord.producerClaim,
        cleanupDevice,
        {
          producerOutput: queueOrderedCleanupRecord.producerOutput,
          cleanup
        }
      );
    }
    const scheduled = ctx.residentGpuArtifactRetirementBarrier.retire({
      device: cleanupDevice,
      cleanup,
      submissionObserved: true,
      ...(exactQueueOrderedCleanup
        ? {
            queueOrderedFinalConsumer:
              effectiveQueueOrderedFinalConsumer,
            producerClaim:
              queueOrderedCleanupRecord.producerClaim,
            producerOutput:
              queueOrderedCleanupRecord.producerOutput,
            producerFamily: 'sph-scene-resident-execution'
          }
        : {})
    });
    if (queueOrderedCleanupRecord) {
      ctx.residentExecutionCleanupClaimRecords.delete(
        queueOrderedCleanupRecord.producerOutput
      );
    }
    return scheduled;
  };
  if (capturedSchroederSuccessorSourceFamilies.length === 0) {
    scheduleCleanup();
    return;
  }

  const pendingCleanup = {
    cleanupDevice,
    cleanup,
    sourceFamilies: capturedSchroederSuccessorSourceFamilies,
    retirementPromises: [],
    status: 'successor-source-family-retirement-requested'
  };
  ctx.pendingSchroederSuccessorRetirementCleanups.add(pendingCleanup);
  const publishRetirementStatus = (status, extra = {}) => {
    pendingCleanup.status = status;
    const summary = {
      schema:
        'peercompute.ulg.sph-scene-successor-source-family-retirement.v0',
      status,
      sourceFamilyCount:
        capturedSchroederSuccessorSourceFamilies.length,
      pendingCleanupCount:
        ctx.pendingSchroederSuccessorRetirementCleanups.size,
      ...extra
    };
    ctx.scene.userData.schroederSuccessorSourceFamilyRetirement = summary;
    ctx.renderer.userData.schroederSuccessorSourceFamilyRetirement = summary;
  };
  const maxRetirementFenceAttempts = 3;
  const requestRetirement = (ownerFence, attempt = 1) => {
    try {
      pendingCleanup.retirementPromises =
        capturedSchroederSuccessorSourceFamilies.map(
          (sourceFamily) =>
            ctx.retireSchroederSpatialSuccessorSourceFamilyAfterLeases(
              sourceFamily,
              {
                device: cleanupDevice,
                reason: 'scene resident execution cleared or superseded',
                after: ownerFence
              }
            )
        );
    } catch (error) {
      publishRetirementStatus(
        'successor-source-family-retirement-request-failed',
        {
          attempt,
          error: error instanceof Error ? error.message : String(error)
        }
      );
      return;
    }
    publishRetirementStatus(
      'successor-source-family-retirement-pending',
      { attempt }
    );
    Promise.all(pendingCleanup.retirementPromises).then(
      (receipts) => {
        const settled = receipts.every(
          (receipt) => receipt?.settled === true
        );
        if (!settled && attempt < maxRetirementFenceAttempts) {
          let replacementFence;
          try {
            replacementFence = cleanupDevice?.queue
              ?.onSubmittedWorkDone?.();
          } catch (error) {
            replacementFence = Promise.reject(error);
          }
          if (replacementFence?.then) {
            publishRetirementStatus(
              'successor-source-family-retirement-fence-retrying',
              {
                attempt,
                receiptStatuses: receipts.map(
                  (receipt) => receipt?.status ?? 'missing-receipt'
                )
              }
            );
            requestRetirement(replacementFence, attempt + 1);
            return;
          }
        }
        if (!settled) {
          publishRetirementStatus(
            'successor-source-family-retirement-fence-retry-required',
            {
              attempt,
              receiptStatuses: receipts.map(
                (receipt) => receipt?.status ?? 'missing-receipt'
              )
            }
          );
          return;
        }
        scheduleCleanup();
        ctx.pendingSchroederSuccessorRetirementCleanups.delete(pendingCleanup);
        publishRetirementStatus(
          'successor-source-family-retired-cleanup-scheduled',
          {
            attempt,
            receiptStatuses: receipts.map(
              (receipt) => receipt?.status ?? 'missing-receipt'
            ),
            pendingCleanupCount:
              ctx.pendingSchroederSuccessorRetirementCleanups.size
          }
        );
      },
      (error) => {
        publishRetirementStatus(
          'successor-source-family-retirement-failed',
          {
            attempt,
            error: error instanceof Error ? error.message : String(error)
          }
        );
      }
    );
  };
  // Mounted draw work owns exact source-family leases, and the generic
  // resident artifact barrier below owns remaining scene submissions. The
  // already-drained owner path can therefore start from a settled fence.
  requestRetirement(Promise.resolve());
}

export function advanceMlsMpmResidentExecutionGenerationRecord(ctx, reason = 'resident-state-reset') {
  const supersededPendingExecutions = [
    ctx.pendingMlsMpmResidentStep?.promise,
    ctx.pendingMlsMpmResidentSteps?.promise
  ].filter(Boolean);
  const supersededPublishedExecutions = [
    ctx.mlsMpmResidentStep,
    ctx.mlsMpmResidentSteps
  ].filter(Boolean);
  const previousSettlement = ctx.mlsMpmResidentExecutionGenerationHandoffPromise;
  ctx.mlsMpmResidentExecutionGeneration += 1;
  ctx.mlsMpmResidentPublicationRequestGate.invalidate();
  ctx.pendingMlsMpmResidentStep = null;
  ctx.pendingMlsMpmResidentSteps = null;
  if (
    previousSettlement?.then
    || supersededPendingExecutions.length > 0
    || supersededPublishedExecutions.length > 0
  ) {
    const handoffSerial =
      ctx.mlsMpmResidentExecutionGenerationHandoffSerial + 1;
    ctx.mlsMpmResidentExecutionGenerationHandoffSerial = handoffSerial;
    const handoffPromise = ctx.settleSupersededMlsMpmResidentExecutions({
      previousSettlement,
      pendingExecutions: supersededPendingExecutions,
      publishedExecutions: supersededPublishedExecutions
    });
    handoffPromise.catch(() => {});
    ctx.mlsMpmResidentExecutionGenerationHandoffPromise = handoffPromise;
    ctx.scene.userData.mlsMpmResidentExecutionGenerationHandoff = {
      schema:
        'peercompute.ulg.sph-scene-resident-execution-generation-handoff.v0',
      status: 'resident-execution-generation-handoff-pending',
      reason,
      generation: ctx.mlsMpmResidentExecutionGeneration,
      handoffSerial,
      pendingExecutionCount: supersededPendingExecutions.length,
      publishedExecutionCount: supersededPublishedExecutions.length,
      updatedAtMs: ctx.nowMs(),
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
    handoffPromise.then(
      () => {
        if (
          ctx.mlsMpmResidentExecutionGenerationHandoffPromise !== handoffPromise
        ) return;
        ctx.mlsMpmResidentExecutionGenerationHandoffPromise = null;
        ctx.scene.userData.mlsMpmResidentExecutionGenerationHandoff = {
          ...ctx.scene.userData.mlsMpmResidentExecutionGenerationHandoff,
          status: 'resident-execution-generation-handoff-complete',
          updatedAtMs: ctx.nowMs()
        };
      },
      (error) => {
        if (
          ctx.mlsMpmResidentExecutionGenerationHandoffPromise !== handoffPromise
        ) return;
        ctx.scene.userData.mlsMpmResidentExecutionGenerationHandoff = {
          ...ctx.scene.userData.mlsMpmResidentExecutionGenerationHandoff,
          status: 'resident-execution-generation-handoff-failed',
          error: error instanceof Error ? error.message : String(error),
          updatedAtMs: ctx.nowMs()
        };
      }
    );
  }
  ctx.schroederPhaseVolumeAssignmentOverlayFeedback
    ?.releaseSchroederPhaseVolumeOverlayTransfer?.({
      reason: `phase-volume-overlay-generation-invalidated:${reason}`
    });
  ctx.schroederPhaseVolumeAssignmentOverlayFeedback = null;
  ctx.scene.userData.schroederPhaseVolumeAssignmentOverlayFeedback = null;
  ctx.renderer.userData.schroederPhaseVolumeAssignmentOverlayFeedback = null;
  ctx.scene.userData.mlsMpmResidentExecutionGeneration = ctx.mlsMpmResidentExecutionGeneration;
  ctx.scene.userData.mlsMpmResidentExecutionInvalidation = {
    schema: 'peercompute.ulg.sph-scene-resident-execution-invalidation.v0',
    status: 'resident-execution-generation-advanced',
    reason,
    generation: ctx.mlsMpmResidentExecutionGeneration,
    updatedAtMs: ctx.nowMs(),
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
  return ctx.mlsMpmResidentExecutionGeneration;
}

export function createWorkerLanePageTimingRecord(scheduleFunctionEnteredAtMs) {
  return {
    scheduleFunctionEnteredAtMs,
    hierarchyConfigurationReadyAtMs: null,
    targetProviderAuthorityReadyAtMs: null,
    residentStepOptionVariantsReadyAtMs: null,
    staticTargetConfigurationReadyAtMs: null,
    prospectiveTargetConfigurationReadyAtMs: null,
    targetScheduleAuthorityReadyAtMs: null,
    renderRequestReadyAtMs: null,
    scheduleDispatchPostedAtMs: null,
    scheduleTerminalReceivedAtMs: null,
    authorityCommitCompletedAtMs: null,
    presentationAdmissionPostedAtMs: null,
    presentationTerminalReceivedAtMs: null,
    laneExecutionReturnedAtMs: null
  };
}

export function createFreshWorkerSchroederLaneStateRecord({
  laneId,
  dynamicReactionRoutingAllowed = false,
  particleGasLedgerActionableLatch = false,
  spatialKeyChurnCumulativeTotals = null,
  supersededLane = null,
  sceneIncarnation = null,
  bridgeLifecycleGeneration = null,
  configurationSignature = null
} = {}) {
  return {
    schema: 'peercompute.ulg.sph-scene-worker-schroeder-lane-state.v1',
    laneId,
    stateKey: `${laneId}:state`,
    seeded: false,
    poisoned: false,
    seedLineage: null,
    terminalLineage: null,
    terminalParticleCount: null,
    terminalPhaseLaneCount: null,
    pendingTargetScheduleAuthority: null,
    pendingDynamicLawObservation: null,
    inFlightDynamicLawTargetScheduleRequestId: null,
    lastConsumedDynamicLawTargetScheduleRequestId: null,
    dynamicReactionRoutingAllowed: dynamicReactionRoutingAllowed === true,
    dynamicReactionActivation: Object.freeze({
      state: 'dormant',
      transitionFingerprint: null,
      committedScheduleId: null
    }),
    dynamicReactionActivationReceipt: null,
    retainedProductGasTransitionReceipt: null,
    particleGasLedgerActionableLatch: particleGasLedgerActionableLatch === true,
    simTimeS: 0,
    completedStepTotal: 0,
    spatialKeyChurnCumulativeTotals,
    supersededLane,
    sceneIncarnation,
    bridgeLifecycleGeneration,
    configurationSignature
  };
}

import {
  ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA
} from '../../ulg-gpu-abi/src/index.js';
import { createGpuReadbackTelemetry } from '../runtime/sph/sphGpuReadbackTelemetry.js';
import {
  ULG_WORKER_LANE_COMPUTE_MANAGER_COMPLETION_SCHEMA,
  ULG_WORKER_OFFSCREEN_COMMITTED_RESIDENT_SCHEDULE_PRESENTATION_SCHEMA,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_ENQUEUED_STATUS,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_GEOMETRY,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_SCHEMA
} from './offscreenPresentationBridge.js';

const DEFAULT_SCHROEDER_WORKER_LANE_AUTHORITY_SCHEMA =
  'peercompute.ulg.schroeder-worker-lane-authority.v0';
const DEFAULT_PRESENTATION_WORKER_RETAINED_COMPACT_SNAPSHOT_EXPORT_SCHEMA =
  'peercompute.ulg.presentation-worker-retained-compact-snapshot-export.v0';
const DEFAULT_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_SCHEMA =
  'peercompute.ulg.presentation-worker-retained-state-promotion-candidate.v0';
const DEFAULT_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_READY_STATUS =
  'presentation-worker-retained-state-promotion-candidate-ready';
const DEFAULT_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_PENDING_ADMISSION_STATUS =
  'pending-state-manager-admission-worker-local-retained-refs';
const DEFAULT_REMOTE_TASK_GRAPH_COMPACT_BUFFER_SNAPSHOT_SCHEMA =
  'peercompute.ulg.remote-task-graph-compact-buffer-snapshot.v0';
const DEFAULT_RESIDENT_STATE_COMMIT_ADMISSION_SCHEMA =
  'peercompute.ulg.resident-state-commit-admission.v0';

function defaultNowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export function buildWorkerOffscreenRetainedCompactSnapshotExportSignature(
  admission = null,
  continuationStatus = null
) {
  return [
    admission?.hotBufferKey || 'hot-buffer-unknown',
    admission?.laneId || 'lane-unknown',
    admission?.stateKey || 'state-unknown',
    continuationStatus?.sequence ?? 'sequence-unknown',
    continuationStatus?.chainStatus || 'chain-unknown'
  ].join('|');
}

export function buildWorkerOffscreenRetainedCompactSnapshotBlockedStatus({
  admission = null,
  reason = 'presentation-worker-retained-continuation-compact-snapshot-export',
  exportSchema = DEFAULT_PRESENTATION_WORKER_RETAINED_COMPACT_SNAPSHOT_EXPORT_SCHEMA,
  nowMsFn = defaultNowMs
} = {}) {
  return {
    schema: exportSchema,
    status: 'presentation-worker-retained-compact-snapshot-export-blocked-bridge-unavailable',
    reason,
    laneId: admission?.laneId || null,
    stateKey: admission?.stateKey || null,
    cacheKey: admission?.cacheKey || null,
    sourceStageId: 'g2p',
    portableSnapshotAvailable: false,
    crossPeerReplayReady: false,
    compactBufferSnapshot: null,
    updatedAtMs: nowMsFn(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
}

export function buildWorkerOffscreenRetainedCompactSnapshotExportRequest({
  admission = null,
  continuationStatus = null,
  currentSphState = null,
  currentMlsState = null,
  reason = 'presentation-worker-retained-continuation-compact-snapshot-export'
} = {}) {
  const admissionSameDeviceRetainedBufferImport =
    admission?.sameDeviceRetainedBufferImport
    || admission?.localSameDeviceRetainedBufferImport
    || admission?.workerRetainedAccessContract?.sameDeviceRetainedBufferImport
    || admission?.workerRetainedBufferImport?.sameDeviceRetainedBufferImport
    || admission?.workerRetainedBufferImport?.workerRetainedAccessContract?.sameDeviceRetainedBufferImport
    || null;
  return {
    laneId: admission?.laneId,
    stateKey: admission?.stateKey,
    cacheKey: admission?.cacheKey || admission?.sourceSignature || admission?.hotBufferKey || null,
    sourceStageId: 'g2p',
    particleCount: currentSphState?.particleCount ?? currentMlsState?.particleCount ?? null,
    stateStrideFloats: currentSphState?.stateStrideFloats ?? 8,
    thermoStrideFloats: currentSphState?.thermoStrideFloats ?? 12,
    mechanicsStrideFloats: currentMlsState?.mechanicsStrideFloats ?? null,
    step: continuationStatus?.chain?.sourceStep ?? currentSphState?.step ?? currentMlsState?.step ?? null,
    time: continuationStatus?.chain?.sourceTime ?? currentSphState?.time ?? currentMlsState?.time ?? null,
    dimension: currentSphState?.dimension ?? 3,
    smoothingLengthM: currentSphState?.smoothingLengthM ?? 0,
    timeoutMs: 7000,
    localMaterializationSource: {
      schema: 'peercompute.ulg.presentation-worker-retained-local-materialization-source.v0',
      status: continuationStatus?.status || null,
      source: 'presentation-worker-retained-state-continuation',
      hotBufferKey: admission?.hotBufferKey || null,
      sourceHotBufferKey: admission?.hotBufferKey || null,
      cacheKey: admission?.cacheKey || null,
      stateKey: admission?.stateKey || null,
      laneId: admission?.laneId || null,
      sourceStageId: 'g2p',
      workerRetainedContinuationApplied:
        continuationStatus?.workerRetainedContinuationApplied === true,
      useWorkerRetainedInput: continuationStatus?.useWorkerRetainedInput === true,
      consumerMode: continuationStatus?.continuationPlan?.consumerMode || 'same-worker-lane-retained-buffer-ref',
      workerRetainedBufferRefs: admission?.workerRetainedBufferRefs || admission?.retainedBufferRefs || [],
      retainedBufferRefs: admission?.retainedBufferRefs || admission?.workerRetainedBufferRefs || [],
      sameDeviceRetainedBufferImport: admissionSameDeviceRetainedBufferImport,
      localSameDeviceRetainedBufferImport: admissionSameDeviceRetainedBufferImport,
      sameDeviceRetainedBufferImportAvailable: Boolean(admissionSameDeviceRetainedBufferImport),
      portableSnapshotRequired: admission?.portableSnapshotRequired !== false,
      portableMaterializationContract: admission?.portableMaterializationContract || null,
      crossPeerReplayStatus:
        admission?.crossPeerReplayStatus || 'blocked-portable-compact-buffer-snapshot-required',
      crossPeerReplayBlocker:
        admission?.crossPeerReplayBlocker || 'worker-retained-gpu-handles-are-not-cross-peer-portable'
    },
    reason
  };
}

export function buildWorkerOffscreenRetainedStateContinuationPlan({
  admission = null,
  host = null
} = {}) {
  if (!admission || typeof admission !== 'object') return null;
  if (typeof host?.planWorkerRetainedContinuation !== 'function') {
    return {
      schema: 'peercompute.ulg.worker-retained-continuation-plan.v0',
      status: 'blocked-worker-retained-continuation',
      blocker: 'resident-authority-host-continuation-planner-unavailable',
      sourceHotBufferKey: admission.hotBufferKey || null,
      requestedLaneId: admission.laneId || null,
      requestedStateKey: admission.stateKey || null,
      useWorkerRetainedInput: false,
      authoritativeStateMutation: false
    };
  }
  return host.planWorkerRetainedContinuation({
    hotBufferKey: admission.hotBufferKey,
    workerRetainedAccessContract: admission.workerRetainedAccessContract || null,
    requiredOutputFamilies: ['sph-particle-state', 'mls-mpm-mechanics'],
    consumerStageId: 'p2g',
    consumerLawNodeId: 'ulg-mls-mpm-mechanics-p2g-stage',
    requestedLaneId: admission.laneId || null,
    requestedStateKey: admission.stateKey || null,
    requireWorkerRunner: false
  });
}

export function buildWorkerOffscreenRetainedStateContinuationStatus({
  status,
  admission = null,
  candidate = null,
  reason = 'presentation-worker-retained-state-admission-continuation',
  portableMaterialization = {},
  extra = {},
  nowMsFn = defaultNowMs
} = {}) {
  return {
    schema: 'peercompute.ulg.presentation-worker-retained-state-continuation.v0',
    status,
    reason,
    admissionStatus: admission?.status || null,
    admissionCommitted: admission?.committed === true,
    admissionAccepted: admission?.accepted === true,
    candidateStatus: candidate?.status || null,
    hotBufferKey: admission?.hotBufferKey || null,
    sourceHotBufferKey: admission?.hotBufferKey || null,
    laneId: admission?.laneId || null,
    stateKey: admission?.stateKey || null,
    sourceSignature: admission?.sourceSignature || candidate?.sourceSignature || null,
    sourceMode: 'admitted-worker-retained-g2p-input',
    continuationProtocol: admission?.continuationProtocol || null,
    authoritativeStateMutation: false,
    portableState: portableMaterialization.portableState,
    portableSnapshotRequired: portableMaterialization.portableSnapshotRequired,
    portableSnapshotAvailable: portableMaterialization.portableSnapshotAvailable,
    requiredPortableSnapshotSchema: portableMaterialization.requiredPortableSnapshotSchema,
    portableMaterializationStatus: portableMaterialization.status,
    portableMaterializationBlocker: portableMaterialization.crossPeerReplayBlocker,
    portableMaterializationContract: portableMaterialization.contract,
    crossPeerReplayReady: portableMaterialization.crossPeerReplayReady,
    crossPeerReplayStatus: portableMaterialization.crossPeerReplayStatus,
    crossPeerReplayBlocker: portableMaterialization.crossPeerReplayBlocker,
    updatedAtMs: nowMsFn(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false,
    ...extra
  };
}

export function buildWorkerOffscreenRetainedStatePromotionAdmissionBlockedStatus({
  reason = 'worker-offscreen-retained-state-promotion-candidate',
  signature = null,
  nowMsFn = defaultNowMs
} = {}) {
  return {
    schema: 'peercompute.ulg.presentation-worker-retained-state-promotion-admission.v0',
    status: 'presentation-worker-retained-state-promotion-admission-blocked-host-unavailable',
    accepted: false,
    committed: false,
    reason,
    blocker: 'resident-authority-host-admission-method-unavailable',
    candidateSignature: signature,
    stateManagerAdmissionRequired: true,
    authoritativeStateMutation: false,
    portableState: false,
    updatedAtMs: nowMsFn(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
}

export function buildWorkerOffscreenRetainedStatePromotionAdmissionFailedStatus({
  reason = 'worker-offscreen-retained-state-promotion-candidate',
  signature = null,
  error = null,
  nowMsFn = defaultNowMs
} = {}) {
  return {
    schema: 'peercompute.ulg.presentation-worker-retained-state-promotion-admission.v0',
    status: 'presentation-worker-retained-state-promotion-admission-failed',
    accepted: false,
    committed: false,
    reason,
    blocker: 'resident-authority-host-admission-threw',
    candidateSignature: signature,
    errorName: error instanceof Error ? error.name : null,
    errorMessage: error instanceof Error ? error.message : String(error),
    stateManagerAdmissionRequired: true,
    authoritativeStateMutation: false,
    portableState: false,
    updatedAtMs: nowMsFn(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
}

export function buildWorkerOffscreenRetainedStatePromotionCandidateRecord({
  reason = 'worker-offscreen-retained-state-promotion-refresh',
  autoStatus = null,
  chain = null,
  renderRows = null,
  residentStage = null,
  candidateSchema = DEFAULT_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_SCHEMA,
  readyStatus = DEFAULT_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_READY_STATUS,
  pendingAdmissionStatus = DEFAULT_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_PENDING_ADMISSION_STATUS,
  admissionBridgeSchema = DEFAULT_RESIDENT_STATE_COMMIT_ADMISSION_SCHEMA,
  compactSnapshotSchema = DEFAULT_REMOTE_TASK_GRAPH_COMPACT_BUFFER_SNAPSHOT_SCHEMA,
  nowMsFn = defaultNowMs
} = {}) {
  const retainedBufferRefs = Array.isArray(residentStage?.residentStageRetainedBufferRefs)
    ? [...residentStage.residentStageRetainedBufferRefs]
    : [];
  const retainedOutputReady = Boolean(
    renderRows?.producerSourceKind === 'worker-retained-resident-stage-output'
    && renderRows?.producerSourceTransport === 'worker-retained-resident-stage-output'
    && renderRows?.sourceStageId === 'g2p'
    && renderRows?.retainedParticleStateStatus === 'worker-retained-particle-state-ready'
  );
  const fenceSatisfied = residentStage?.residentStageGpuFence?.fenceSatisfied === true;
  const sameWorkerGpuHandoff = (
    autoStatus?.sameWorkerGpuHandoff
    ?? chain?.sameWorkerGpuHandoff
    ?? residentStage?.residentStageGpuFence?.sameWorkerGpuHandoff
    ?? null
  );
  const ready = Boolean(
    retainedOutputReady
    && residentStage?.stageId === 'g2p'
    && fenceSatisfied
    && sameWorkerGpuHandoff === true
  );
  const status = ready
    ? readyStatus
    : 'presentation-worker-retained-state-promotion-candidate-blocked';
  const blocker = ready
    ? null
    : (!retainedOutputReady
      ? 'worker-retained-g2p-render-output-required'
      : (residentStage?.stageId !== 'g2p'
        ? 'worker-resident-terminal-g2p-stage-required'
        : (!fenceSatisfied
          ? 'worker-resident-stage-gpu-fence-required'
          : 'same-worker-gpu-handoff-required')));
  return {
    schema: candidateSchema,
    status,
    reason,
    blocker,
    admissionStatus: ready
      ? 'pending-state-manager-admission'
      : `blocked-${blocker || 'unknown'}`,
    admissionBridgeSchema,
    stateManagerAdmissionRequired: true,
    authoritativeStateMutation: false,
    portableState: false,
    portableSnapshotRequired: true,
    portableSnapshotAvailable: false,
    requiredPortableSnapshotSchema: compactSnapshotSchema,
    portableMaterializationStatus: 'blocked-portable-compact-buffer-snapshot-required',
    portableMaterializationBlocker: 'worker-retained-gpu-handles-are-not-cross-peer-portable',
    crossPeerReplayReady: false,
    crossPeerReplayStatus: 'blocked-portable-compact-buffer-snapshot-required',
    crossPeerReplayBlocker: 'worker-retained-gpu-handles-are-not-cross-peer-portable',
    statePromotionStatus: ready
      ? pendingAdmissionStatus
      : 'not-promoted-worker-local-output-awaiting-promotion-prerequisites',
    statePromotionReason:
      'presentation-worker retained output renders locally; authoritative state mutation waits for StateManager admission of worker-local retained refs',
    laneId: chain?.laneId ?? residentStage?.laneId ?? null,
    stateKey: chain?.stateKey ?? residentStage?.stateKey ?? null,
    sourceSignature: autoStatus?.sourceSignature ?? chain?.sourceSignature ?? null,
    sourceMode: autoStatus?.sourceMode ?? chain?.sourceMode ?? null,
    sourceStep: autoStatus?.sourceStep ?? chain?.sourceStep ?? null,
    sourceTime: autoStatus?.sourceTime ?? chain?.sourceTime ?? null,
    sourceStageId: renderRows?.sourceStageId ?? residentStage?.stageId ?? null,
    chainStatus: chain?.status ?? autoStatus?.chainStatus ?? null,
    chainAutoStatus: autoStatus?.status ?? null,
    renderRowsStatus: renderRows?.status ?? null,
    renderRowsParticleCount: renderRows?.particleCount ?? null,
    retainedParticleStateStatus: renderRows?.retainedParticleStateStatus ?? null,
    producerSourceKind: renderRows?.producerSourceKind ?? null,
    producerSourceTransport: renderRows?.producerSourceTransport ?? null,
    sourceTransferBytes: renderRows?.sourceTransferBytes ?? null,
    sourceStateTransferBytes: renderRows?.sourceStateTransferBytes ?? null,
    residentStageStatus: residentStage?.status ?? null,
    gpuFenceSatisfied: fenceSatisfied,
    gpuFenceStatus: residentStage?.residentStageGpuFence?.status ?? null,
    queueCompletionStatus: residentStage?.residentStageGpuFence?.queueCompletionStatus ?? null,
    queueCompletionMethod: residentStage?.residentStageGpuFence?.queueCompletionMethod ?? null,
    sameWorkerGpuHandoff,
    retainedBufferRefs,
    retainedBufferRefCount: retainedBufferRefs.length,
    workerPrivateGpuBufferHandles: retainedBufferRefs.length > 0,
    mainThreadGpuBufferImportAvailable: false,
    updatedAtMs: nowMsFn(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
}

export function buildWorkerOffscreenResidentStageRenderStateFields({
  status = null,
  chainStatus = null,
  chainAutoStatus = null,
  promotionCandidate = null,
  promotionAdmission = null,
  retainedStateContinuation = null,
  retainedCompactSnapshot = null,
  portableMaterializationStatusFromFn = null
} = {}) {
  const resolvePortable = (record) => (
    record && typeof portableMaterializationStatusFromFn === 'function'
      ? portableMaterializationStatusFromFn(record)
      : null
  );
  const promotionCandidatePortable = resolvePortable(promotionCandidate);
  const promotionAdmissionPortable = resolvePortable(promotionAdmission);
  const retainedStateContinuationPortable = resolvePortable(retainedStateContinuation);
  return {
    workerOffscreenResidentStage: status || null,
    workerOffscreenResidentStageStatus: status?.status ?? null,
    workerOffscreenResidentStageReason: status?.reason ?? null,
    workerOffscreenResidentStageInputTransport: status?.inputTransport ?? null,
    workerOffscreenResidentStageStageId: status?.stageId ?? null,
    workerOffscreenResidentStageLaneId: status?.laneId ?? null,
    workerOffscreenResidentStageStateKey: status?.stateKey ?? null,
    workerOffscreenResidentStageWorkerDeviceSource: status?.workerDeviceSource ?? null,
    workerOffscreenResidentStageWorkerDeviceProvided:
      status?.workerDeviceProvided ?? null,
    workerOffscreenResidentStageRetainedBufferRefCount:
      Array.isArray(status?.residentStageRetainedBufferRefs)
        ? status.residentStageRetainedBufferRefs.length
        : null,
    workerOffscreenResidentStageGpuFenceSatisfied:
      status?.residentStageGpuFence?.fenceSatisfied ?? null,
    workerOffscreenResidentStageGpuFenceStatus:
      status?.residentStageGpuFence?.status ?? null,
    workerOffscreenResidentStageQueueCompletionStatus:
      status?.residentStageGpuFence?.queueCompletionStatus ?? null,
    workerOffscreenResidentStageQueueCompletionMethod:
      status?.residentStageGpuFence?.queueCompletionMethod ?? null,
    workerOffscreenResidentStageQueueCompletionFallbackFrom:
      status?.residentStageGpuFence?.queueCompletionFallbackFrom ?? null,
    workerOffscreenResidentStageQueueCompletionErrorMessage:
      status?.residentStageGpuFence?.queueCompletionErrorMessage ?? null,
    workerOffscreenResidentStageCpuQueueFenceBypassed:
      status?.residentStageGpuFence?.cpuQueueFenceBypassed ?? null,
    workerOffscreenResidentStageSameWorkerGpuHandoff:
      status?.residentStageGpuFence?.sameWorkerGpuHandoff ?? null,
    workerOffscreenResidentStageSummaryStatus:
      status?.residentStageSummary?.status ?? null,
    workerOffscreenResidentStageSummaryStageId:
      status?.residentStageSummary?.stageId ?? null,
    workerOffscreenResidentStageElapsedMs:
      status?.elapsedMs ?? null,
    workerOffscreenResidentStageTimeoutMs:
      status?.timeoutMs ?? null,
    workerOffscreenResidentStageErrorName:
      status?.errorName ?? null,
    workerOffscreenResidentStageErrorMessage:
      status?.errorMessage ?? null,
    workerOffscreenResidentStageChain: chainStatus,
    workerOffscreenResidentStageChainStatus:
      chainStatus?.status ?? null,
    workerOffscreenResidentStageChainStageCount:
      Array.isArray(chainStatus?.stages) ? chainStatus.stages.length : null,
    workerOffscreenResidentStageChainSameWorkerGpuHandoff:
      chainStatus?.sameWorkerGpuHandoff ?? null,
    workerOffscreenResidentStageChainAuto: chainAutoStatus,
    workerOffscreenResidentStageChainAutoStatus:
      chainAutoStatus?.status ?? null,
    workerOffscreenResidentStageChainAutoReason:
      chainAutoStatus?.reason ?? null,
    workerOffscreenResidentStageChainAutoRequested:
      chainAutoStatus?.requested ?? null,
    workerOffscreenResidentStageChainAutoPolicyReady:
      chainAutoStatus?.policyReady ?? null,
    workerOffscreenResidentStageChainAutoPresentationReady:
      chainAutoStatus?.presentationReady ?? null,
    workerOffscreenResidentStageChainAutoSourceSignature:
      chainAutoStatus?.sourceSignature ?? null,
    workerOffscreenResidentStageChainAutoSourceMode:
      chainAutoStatus?.sourceMode ?? null,
    workerOffscreenResidentStageChainAutoSourceCpuStateStale:
      chainAutoStatus?.sourceCpuStateStale ?? null,
    workerOffscreenResidentStageChainAutoLatestResidentOutputCpuStateStale:
      chainAutoStatus?.latestResidentOutputCpuStateStale ?? null,
    workerOffscreenResidentStageChainAutoAuthoritativeStateMutation:
      chainAutoStatus?.authoritativeStateMutation ?? null,
    workerOffscreenResidentStageChainAutoStatePromotionStatus:
      chainAutoStatus?.statePromotionStatus ?? null,
    workerOffscreenResidentStageChainAutoChainStatus:
      chainAutoStatus?.chainStatus ?? null,
    workerOffscreenResidentStageChainAutoSameWorkerGpuHandoff:
      chainAutoStatus?.sameWorkerGpuHandoff ?? null,
    workerOffscreenResidentStageChainAutoSequence:
      chainAutoStatus?.sequence ?? null,
    workerOffscreenResidentStageChainAutoRetryIndex:
      chainAutoStatus?.retryIndex ?? null,
    workerOffscreenRetainedStatePromotionCandidate: promotionCandidate,
    workerOffscreenRetainedStatePromotionCandidateStatus:
      promotionCandidate?.status ?? null,
    workerOffscreenRetainedStatePromotionCandidateAdmissionStatus:
      promotionCandidate?.admissionStatus ?? null,
    workerOffscreenRetainedStatePromotionCandidateStatePromotionStatus:
      promotionCandidate?.statePromotionStatus ?? null,
    workerOffscreenRetainedStatePromotionCandidateAuthoritativeStateMutation:
      promotionCandidate?.authoritativeStateMutation ?? null,
    workerOffscreenRetainedStatePromotionCandidateStateManagerAdmissionRequired:
      promotionCandidate?.stateManagerAdmissionRequired ?? null,
    workerOffscreenRetainedStatePromotionCandidatePortableSnapshotRequired:
      promotionCandidatePortable?.portableSnapshotRequired ?? null,
    workerOffscreenRetainedStatePromotionCandidatePortableSnapshotAvailable:
      promotionCandidatePortable?.portableSnapshotAvailable ?? null,
    workerOffscreenRetainedStatePromotionCandidateCrossPeerReplayStatus:
      promotionCandidatePortable?.crossPeerReplayStatus ?? null,
    workerOffscreenRetainedStatePromotionCandidateCrossPeerReplayBlocker:
      promotionCandidatePortable?.crossPeerReplayBlocker ?? null,
    workerOffscreenRetainedStatePromotionCandidateSameWorkerGpuHandoff:
      promotionCandidate?.sameWorkerGpuHandoff ?? null,
    workerOffscreenRetainedStatePromotionCandidateSourceStageId:
      promotionCandidate?.sourceStageId ?? null,
    workerOffscreenRetainedStatePromotionCandidateRetainedBufferRefCount:
      promotionCandidate?.retainedBufferRefCount ?? null,
    workerOffscreenRetainedStatePromotionCandidateGpuFenceSatisfied:
      promotionCandidate?.gpuFenceSatisfied ?? null,
    workerOffscreenRetainedStatePromotionCandidateRenderRowsStatus:
      promotionCandidate?.renderRowsStatus ?? null,
    workerOffscreenRetainedStatePromotionCandidateSourceStateTransferBytes:
      promotionCandidate?.sourceStateTransferBytes ?? null,
    workerOffscreenRetainedStatePromotionCandidateSourceTransferBytes:
      promotionCandidate?.sourceTransferBytes ?? null,
    workerOffscreenRetainedStatePromotionAdmission: promotionAdmission,
    workerOffscreenRetainedStatePromotionAdmissionStatus:
      promotionAdmission?.status ?? null,
    workerOffscreenRetainedStatePromotionAdmissionAccepted:
      promotionAdmission?.accepted ?? null,
    workerOffscreenRetainedStatePromotionAdmissionCommitted:
      promotionAdmission?.committed ?? null,
    workerOffscreenRetainedStatePromotionAdmissionReason:
      promotionAdmission?.reason ?? null,
    workerOffscreenRetainedStatePromotionAdmissionBlocker:
      promotionAdmission?.blocker ?? null,
    workerOffscreenRetainedStatePromotionAdmissionScope:
      promotionAdmission?.commitDeltaScope ?? null,
    workerOffscreenRetainedStatePromotionAdmissionTaskId:
      promotionAdmission?.commitDeltaTaskId ?? null,
    workerOffscreenRetainedStatePromotionAdmissionHotBufferKey:
      promotionAdmission?.hotBufferKey ?? null,
    workerOffscreenRetainedStatePromotionAdmissionStatePromotionStatus:
      promotionAdmission?.statePromotionStatus ?? null,
    workerOffscreenRetainedStatePromotionAdmissionContinuationRequired:
      promotionAdmission?.continuationRequired ?? null,
    workerOffscreenRetainedStatePromotionAdmissionPortableState:
      promotionAdmission?.portableState ?? null,
    workerOffscreenRetainedStatePromotionAdmissionPortableSnapshotRequired:
      promotionAdmissionPortable?.portableSnapshotRequired ?? null,
    workerOffscreenRetainedStatePromotionAdmissionPortableSnapshotAvailable:
      promotionAdmissionPortable?.portableSnapshotAvailable ?? null,
    workerOffscreenRetainedStatePromotionAdmissionPortableMaterializationStatus:
      promotionAdmissionPortable?.status ?? null,
    workerOffscreenRetainedStatePromotionAdmissionCrossPeerReplayStatus:
      promotionAdmissionPortable?.crossPeerReplayStatus ?? null,
    workerOffscreenRetainedStatePromotionAdmissionCrossPeerReplayBlocker:
      promotionAdmissionPortable?.crossPeerReplayBlocker ?? null,
    workerOffscreenRetainedStatePromotionAdmissionAuthoritativeStateMutation:
      promotionAdmission?.authoritativeStateMutation ?? null,
    workerOffscreenRetainedStateContinuation: retainedStateContinuation,
    workerOffscreenRetainedStateContinuationStatus:
      retainedStateContinuation?.status ?? null,
    workerOffscreenRetainedStateContinuationHotBufferKey:
      retainedStateContinuation?.hotBufferKey ?? null,
    workerOffscreenRetainedStateContinuationSourceHotBufferKey:
      retainedStateContinuation?.sourceHotBufferKey ?? null,
    workerOffscreenRetainedStateContinuationAdmissionStatus:
      retainedStateContinuation?.admissionStatus ?? null,
    workerOffscreenRetainedStateContinuationAdmissionCommitted:
      retainedStateContinuation?.admissionCommitted ?? null,
    workerOffscreenRetainedStateContinuationPlanStatus:
      retainedStateContinuation?.continuationPlanStatus ?? null,
    workerOffscreenRetainedStateContinuationUseWorkerRetainedInput:
      retainedStateContinuation?.useWorkerRetainedInput ?? null,
    workerOffscreenRetainedStateContinuationInputStatus:
      retainedStateContinuation?.workerRetainedContinuationInputStatus ?? null,
    workerOffscreenRetainedStateContinuationApplied:
      retainedStateContinuation?.workerRetainedContinuationApplied ?? null,
    workerOffscreenRetainedStateContinuationChainStatus:
      retainedStateContinuation?.chainStatus ?? null,
    workerOffscreenRetainedStateContinuationBlocker:
      retainedStateContinuation?.blocker ?? null,
    workerOffscreenRetainedStateContinuationPortableState:
      retainedStateContinuation?.portableState ?? null,
    workerOffscreenRetainedStateContinuationPortableSnapshotRequired:
      retainedStateContinuationPortable?.portableSnapshotRequired ?? null,
    workerOffscreenRetainedStateContinuationPortableSnapshotAvailable:
      retainedStateContinuationPortable?.portableSnapshotAvailable ?? null,
    workerOffscreenRetainedStateContinuationPortableMaterializationStatus:
      retainedStateContinuationPortable?.status ?? null,
    workerOffscreenRetainedStateContinuationCrossPeerReplayStatus:
      retainedStateContinuationPortable?.crossPeerReplayStatus ?? null,
    workerOffscreenRetainedStateContinuationCrossPeerReplayBlocker:
      retainedStateContinuationPortable?.crossPeerReplayBlocker ?? null,
    workerOffscreenRetainedStateContinuationAuthoritativeStateMutation:
      retainedStateContinuation?.authoritativeStateMutation ?? null,
    workerOffscreenRetainedCompactSnapshot: retainedCompactSnapshot,
    workerOffscreenRetainedCompactSnapshotStatus:
      retainedCompactSnapshot?.status ?? null,
    workerOffscreenRetainedCompactSnapshotReason:
      retainedCompactSnapshot?.reason ?? null,
    workerOffscreenRetainedCompactSnapshotSchema:
      retainedCompactSnapshot?.compactBufferSnapshot?.schema
      || retainedCompactSnapshot?.compactBufferSnapshotSchema
      || null,
    workerOffscreenRetainedCompactSnapshotAvailable:
      retainedCompactSnapshot?.portableSnapshotAvailable ?? null,
    workerOffscreenRetainedCompactSnapshotCrossPeerReplayReady:
      retainedCompactSnapshot?.crossPeerReplayReady ?? null,
    workerOffscreenRetainedCompactSnapshotParticleCount:
      retainedCompactSnapshot?.particleCount ?? null,
    workerOffscreenRetainedCompactSnapshotReadbackByteLength:
      retainedCompactSnapshot?.readbackByteLength ?? null,
    workerOffscreenRetainedCompactSnapshotSphStateByteLength:
      retainedCompactSnapshot?.sphStateByteLength ?? null,
    workerOffscreenRetainedCompactSnapshotSphThermoByteLength:
      retainedCompactSnapshot?.sphThermoByteLength ?? null,
    workerOffscreenRetainedCompactSnapshotMlsMpmMechanicsByteLength:
      retainedCompactSnapshot?.mlsMpmMechanicsByteLength ?? null,
    workerOffscreenRetainedCompactSnapshotErrorMessage:
      retainedCompactSnapshot?.errorMessage ?? null
  };
}

export function buildSphRendererInitStatusRecord({
  status = null,
  reason = null,
  requestedRendererBackend = null,
  rendererBackend = null,
  rendererReady = false,
  renderer = null,
  peerComputeRenderOwnershipPolicy = null,
  configuredWorkerOffscreenPresentation = false,
  configuredRetainedGpuBufferHandoff = false,
  workerOffscreenPresentation = null,
  workerOffscreenRenderRows = null,
  workerOffscreenRetainedGpuBufferHandoff = null,
  workerOffscreenResidentStage = null,
  rendererOwnedResidentDevicePolicy = null,
  threeWebGpuRendererRequiredLimits = null,
  deviceLimits = null,
  rendererInitError = null
} = {}) {
  return {
    schema: 'peercompute.ulg.sph-three-renderer-init.v0',
    status,
    reason,
    requestedRendererBackend,
    rendererBackend,
    rendererReady,
    rendererIsWebGPU: Boolean(renderer?.isWebGPURenderer),
    rendererIsNativeWebGPU: Boolean(renderer?.isNativeWebGPURenderer),
    rendererPresentationRequested: Boolean(renderer?.userData?.sphWebGpuPresentationRequested),
    rendererPresentationEnabled: renderer?.userData?.sphWebGpuPresentationEnabled !== false,
    rendererPresentationBlocked: Boolean(renderer?.userData?.sphWebGpuPresentationBlocked),
    rendererPresentationBlockReason: renderer?.userData?.sphWebGpuPresentationBlockReason || null,
    rendererPresentationPolicy: renderer?.userData?.sphWebGpuPresentationPolicy || null,
    rendererPresentationUnsafeDiagnosticOverride: Boolean(
      renderer?.userData?.sphWebGpuPresentationUnsafeDiagnosticOverride
    ),
    rendererSurfaceBufferPresentationRequested: Boolean(
      renderer?.userData?.sphThreeWebGpuSurfaceBufferPresentationRequested
    ),
    rendererSurfaceBufferPresentationEnabled: Boolean(
      renderer?.userData?.sphThreeWebGpuSurfaceBufferPresentationEnabled
    ),
    peerComputeRenderOwnershipPolicy: peerComputeRenderOwnershipPolicy || null,
    peerComputeRenderOwnershipStatus:
      peerComputeRenderOwnershipPolicy?.status ?? null,
    peerComputeRenderOwnershipRequestedMode:
      peerComputeRenderOwnershipPolicy?.requestedMode ?? null,
    peerComputeRenderOwnershipEffectiveMode:
      peerComputeRenderOwnershipPolicy?.effectiveMode ?? null,
    peerComputeRenderOwnershipInputTransport:
      peerComputeRenderOwnershipPolicy?.inputTransport ?? null,
    peerComputeRenderOwnershipConfiguredByPeerCompute:
      peerComputeRenderOwnershipPolicy?.configuredByPeerCompute ?? null,
    peerComputeRenderOwnershipTransitionalRenderRowsActive:
      peerComputeRenderOwnershipPolicy?.transitionalRenderRowsActive ?? null,
    peerComputeRenderOwnershipWorkerOwnedResidentProducerSourceTransferRequired:
      peerComputeRenderOwnershipPolicy?.workerOwnedResidentProducerSourceTransferRequired ?? null,
    peerComputeRenderOwnershipPresentationWorkerRetainedOutputPresentationOnlyRequested:
      peerComputeRenderOwnershipPolicy?.presentationWorkerRetainedOutputPresentationOnlyRequested ?? null,
    peerComputeRenderOwnershipPresentationWorkerRetainedOutputPresentationOnlyReady:
      peerComputeRenderOwnershipPolicy?.presentationWorkerRetainedOutputPresentationOnlyReady ?? null,
    peerComputeRenderOwnershipStatePromotionMode:
      peerComputeRenderOwnershipPolicy?.statePromotionMode ?? null,
    peerComputeRenderOwnershipAuthoritativeStateMutationExpected:
      peerComputeRenderOwnershipPolicy?.authoritativeStateMutationExpected ?? null,
    peerComputeRenderOwnershipPresentationWorkerResidentStagesRequested:
      peerComputeRenderOwnershipPolicy?.presentationWorkerResidentStagesRequested ?? null,
    peerComputeRenderOwnershipPresentationWorkerResidentStagesReady:
      peerComputeRenderOwnershipPolicy?.presentationWorkerResidentStagesReady ?? null,
    peerComputeRenderOwnershipPresentationWorkerResidentStagesPending:
      peerComputeRenderOwnershipPolicy?.presentationWorkerResidentStagesPending ?? null,
    peerComputeRenderOwnershipPresentationWorkerResidentStageTransport:
      peerComputeRenderOwnershipPolicy?.presentationWorkerResidentStageTransport ?? null,
    peerComputeRenderOwnershipResidentComputeManagerMode:
      peerComputeRenderOwnershipPolicy?.residentComputeManagerMode ?? null,
    peerComputeRenderOwnershipResidentComputeManagerModeExplicit:
      peerComputeRenderOwnershipPolicy?.residentComputeManagerModeExplicit ?? null,
    workerOffscreenPresentationRequested: configuredWorkerOffscreenPresentation,
    workerOffscreenRetainedGpuBufferHandoffRequested: configuredRetainedGpuBufferHandoff,
    workerOffscreenPresentation,
    workerOffscreenPresentationStatus:
      workerOffscreenPresentation?.status ?? null,
    workerOffscreenPresentationTransport:
      workerOffscreenPresentation?.transport ?? null,
    workerOffscreenPresentationFrameCopyBackRejected:
      workerOffscreenPresentation?.frameCopyBackRejected ?? null,
    workerOffscreenRenderRows,
    workerOffscreenRenderRowsStatus:
      workerOffscreenRenderRows?.status ?? null,
    workerOffscreenRenderRowsInputTransport:
      workerOffscreenRenderRows?.inputTransport ?? null,
    workerOffscreenRenderRowsFrameCopyBackRejected:
      workerOffscreenRenderRows?.frameCopyBackRejected ?? null,
    workerOffscreenRetainedGpuBufferHandoff,
    workerOffscreenRetainedGpuBufferHandoffStatus:
      workerOffscreenRetainedGpuBufferHandoff?.status ?? null,
    workerOffscreenRetainedGpuBufferHandoffPlanChangeRequired:
      workerOffscreenRetainedGpuBufferHandoff?.planChangeRequired ?? null,
    workerOffscreenResidentStage,
    workerOffscreenResidentStageStatus:
      workerOffscreenResidentStage?.status ?? null,
    workerOffscreenResidentStageInputTransport:
      workerOffscreenResidentStage?.inputTransport ?? null,
    workerOffscreenResidentStageWorkerDeviceSource:
      workerOffscreenResidentStage?.workerDeviceSource ?? null,
    rendererDeviceSource: renderer?.userData?.sphWebGpuDeviceSource || null,
    rendererDevicePreflight: renderer?.userData?.sphWebGpuDevicePreflight || null,
    rendererBackendDeviceReady: Boolean(
      renderer?.backend?.device
      || renderer?.userData?.sphNativeWebGpuSurfaceConsumer?.device
    ),
    rendererOwnedResidentDevicePolicy,
    requiredLimits: renderer?.isWebGPURenderer && threeWebGpuRendererRequiredLimits
      ? { ...threeWebGpuRendererRequiredLimits }
      : null,
    deviceLimits: renderer?.isWebGPURenderer ? deviceLimits : null,
    error: rendererInitError,
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };
}

export function buildWorkerOffscreenResidentStageChainAutoBaseStatus({
  status,
  reason,
  policy = null,
  presentationStatus = null,
  bridge = null,
  source = null,
  sequence = null,
  retryIndex = 0,
  extra = {},
  nowMsFn = defaultNowMs
} = {}) {
  const requested = policy?.presentationWorkerResidentStagesRequested === true;
  const policyReady = policy?.presentationWorkerResidentStagesReady === true;
  const presentationReady = Boolean(
    bridge?.runResidentStageOnPresentationDevice
    && presentationStatus?.canvasTransferred
    && presentationStatus?.workerReady
    && presentationStatus?.status !== 'worker-offscreen-presentation-disposed'
  );
  return {
    schema: 'peercompute.ulg.presentation-worker-mechanics-stage-chain-auto.v0',
    status,
    reason,
    requested,
    policyReady,
    policyTransport: policy?.presentationWorkerResidentStageTransport ?? null,
    presentationReady,
    canvasTransferred: presentationStatus?.canvasTransferred ?? null,
    workerReady: presentationStatus?.workerReady ?? null,
    sourceSignature: source?.sourceSignature ?? null,
    sourceMode: source?.sourceMode ?? null,
    sourceStep: source?.sourceStep ?? null,
    sourceTime: source?.sourceTime ?? null,
    sourceCpuStateStale: source?.sourceCpuStateStale ?? null,
    latestResidentOutputCpuStateStale:
      source?.latestResidentOutputCpuStateStale ?? null,
    latestResidentOutputAvailable:
      source?.latestResidentOutputAvailable ?? null,
    latestResidentOutputUsed:
      source?.latestResidentOutputUsed ?? null,
    authoritativeStateMutation: false,
    statePromotionStatus: 'not-promoted-worker-local-output-awaiting-state-manager-admission',
    statePromotionReason:
      'presentation-worker retained output can render locally; authoritative state mutation waits for StateManager admission of worker-local retained refs',
    sequence,
    retryIndex,
    updatedAtMs: nowMsFn(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false,
    ...extra
  };
}

export function buildWorkerOffscreenMechanicsStageRecord(stageId) {
  if (stageId === 'p2g') {
    return {
      id: 'p2g',
      lawNodeId: 'ulg-mls-mpm-mechanics-p2g-stage',
      runtimeTarget: 'gpu-hub-resident-stage-worker',
      reads: ['sph-particle-state', 'mls-mpm-mechanics'],
      writes: ['mls-mpm-grid']
    };
  }
  if (stageId === 'gridUpdate') {
    return {
      id: 'gridUpdate',
      lawNodeId: 'ulg-mls-mpm-mechanics-gridUpdate-stage',
      runtimeTarget: 'gpu-hub-resident-stage-worker',
      reads: ['mls-mpm-grid'],
      writes: ['mls-mpm-grid']
    };
  }
  return {
    id: 'g2p',
    lawNodeId: 'ulg-mls-mpm-mechanics-g2p-stage',
    runtimeTarget: 'gpu-hub-resident-stage-worker',
    reads: ['mls-mpm-grid', 'sph-particle-state', 'mls-mpm-mechanics'],
    writes: ['sph-particle-state', 'mls-mpm-mechanics']
  };
}

export function buildWorkerOffscreenMechanicsStagePayload({
  stageId,
  laneId,
  stateKey,
  timeoutMs,
  taskIdPrefix,
  currentSphState = null,
  currentMlsState = null,
  dims = [1, 1, 1],
  retainedCompactSnapshotExportRequested = false,
  presentationWorkerRenderRetainedStageOutput = null,
  useWorkerRetainedG2pInput = false,
  workerRetainedContinuationAdmission = null,
  workerRetainedContinuationPlan = null
} = {}) {
  return {
    timeoutMs,
    stage: buildWorkerOffscreenMechanicsStageRecord(stageId),
    lease: {
      laneId,
      stateKey,
      queueFencePolicy: 'queue.onSubmittedWorkDone-before-admission'
    },
    context: {
      ulgMechanicsResidentStageWorker: {
        schema: 'peercompute.ulg.mechanics-resident-stage-worker-context.v0',
        taskIdPrefix,
        preferWebGpu: true,
        readbackMode: 'no-full-readback',
        useWorkerRetainedG2pInput: useWorkerRetainedG2pInput === true,
        workerRetainedContinuationAdmission: workerRetainedContinuationAdmission
          ? {
              schema: workerRetainedContinuationAdmission.schema || null,
              status: workerRetainedContinuationAdmission.status || null,
              hotBufferKey: workerRetainedContinuationAdmission.hotBufferKey || null,
              laneId: workerRetainedContinuationAdmission.laneId || null,
              stateKey: workerRetainedContinuationAdmission.stateKey || null,
              sourceSignature: workerRetainedContinuationAdmission.sourceSignature || null,
              continuationProtocol: workerRetainedContinuationAdmission.continuationProtocol || null,
              committed: workerRetainedContinuationAdmission.committed === true,
              portableState: workerRetainedContinuationAdmission.portableState === true,
              authoritativeStateMutation:
                workerRetainedContinuationAdmission.authoritativeStateMutation === true
            }
          : null,
        workerRetainedContinuationPlan: workerRetainedContinuationPlan
          ? {
              schema: workerRetainedContinuationPlan.schema || null,
              status: workerRetainedContinuationPlan.status || null,
              sourceHotBufferKey: workerRetainedContinuationPlan.sourceHotBufferKey || null,
              requestedLaneId: workerRetainedContinuationPlan.requestedLaneId || null,
              requestedStateKey: workerRetainedContinuationPlan.requestedStateKey || null,
              useWorkerRetainedInput: workerRetainedContinuationPlan.useWorkerRetainedInput === true,
              consumerMode: workerRetainedContinuationPlan.consumerMode || null,
              workerRetainedBufferRefCount:
                workerRetainedContinuationPlan.workerRetainedBufferRefCount ?? null
            }
          : null,
        common: {
          sphParticleState: currentSphState,
          mlsMpmParticleState: currentMlsState,
          gridSpacingM: currentSphState?.smoothingLengthM ?? currentMlsState?.gridSpacingM ?? 1,
          boxDimsM: [...dims],
          dt: currentMlsState?.mechanicsDtS ?? 0.0005,
          gravityMPerS2: currentMlsState?.gravityMPerS2 || [0, -9.80665, 0],
          cflFactor: currentMlsState?.gridCflFactor ?? 10,
          retainedCompactSnapshotExportRequested: retainedCompactSnapshotExportRequested === true,
          captureRetainedCompactSnapshotExportSources: retainedCompactSnapshotExportRequested === true,
          presentationWorkerRenderRetainedStageOutput
        }
      }
    }
  };
}

export async function waitForWorkerLaneSeedTerminalStatus({
  bridge = null,
  laneId,
  timeoutMs,
  terminalBridgeFailureFn = () => null,
  nowMsFn = defaultNowMs,
  pollIntervalMs = 25
} = {}) {
  const startedAt = nowMsFn();
  while (nowMsFn() - startedAt < timeoutMs) {
    const status = bridge?.residentStageStatus || null;
    if (
      status?.stageId === 'schroederLaneSeed'
      && status?.laneId === laneId
      && /-completed$|-failed$|-timeout$|-blocked-/.test(String(status.status || ''))
    ) {
      return status;
    }
    if (
      /worker-offscreen-resident-stage-on-presentation-device-(?:not-requested|blocked-worker-unavailable)/
        .test(String(status?.status || ''))
    ) {
      return status;
    }
    const bridgeFailure = terminalBridgeFailureFn(bridge);
    if (bridgeFailure) {
      return {
        status: 'worker-offscreen-resident-stage-on-presentation-device-blocked-worker-unavailable',
        reason: bridgeFailure.reason || bridgeFailure.status || 'presentation worker unavailable',
        stageId: 'schroederLaneSeed',
        laneId
      };
    }
    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }
  return null;
}

export async function waitForWorkerLaneScheduleTerminalStatus({
  bridge = null,
  scheduleId,
  laneId,
  timeoutMs,
  waiters = null,
  terminalBridgeFailureFn = () => null,
  waitForStatusChangeFn = null,
  nowMsFn = defaultNowMs
} = {}) {
  const startedAt = nowMsFn();
  while (nowMsFn() - startedAt < timeoutMs) {
    const status = bridge?.residentStageStatus || null;
    if (status?.residentScheduleResult?.scheduleId === scheduleId) return status;
    if (
      /worker-offscreen-resident-schedule-on-presentation-device-(?:failed|timeout|not-requested)$|worker-offscreen-resident-schedule-on-presentation-device-blocked-/
        .test(String(status?.status || ''))
      && (status?.laneId == null || status.laneId === laneId)
    ) {
      return status;
    }
    const bridgeFailure = terminalBridgeFailureFn(bridge);
    if (bridgeFailure) {
      return {
        status: 'worker-offscreen-resident-schedule-on-presentation-device-blocked-worker-unavailable',
        reason: bridgeFailure.reason || bridgeFailure.status || 'presentation worker unavailable',
        scheduleId,
        laneId
      };
    }
    if (typeof waitForStatusChangeFn === 'function') {
      await waitForStatusChangeFn({
        waiters,
        currentStatus: status,
        readStatus: () => (
          terminalBridgeFailureFn(bridge)
          || bridge?.residentStageStatus
          || null
        ),
        timeoutMs: timeoutMs - (nowMsFn() - startedAt)
      });
    } else {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  return null;
}

export async function waitForWorkerLaneCommittedPresentationStatus({
  bridge = null,
  scheduleId,
  laneId,
  stateKey,
  storageGeneration,
  physicsTick,
  completedStepCount,
  timeoutMs = 15000,
  waiters = null,
  terminalBridgeFailureFn = () => null,
  waitForStatusChangeFn = null,
  nowMsFn = defaultNowMs
} = {}) {
  const startedAt = nowMsFn();
  while (nowMsFn() - startedAt < timeoutMs) {
    const status =
      bridge?.committedResidentSchedulePresentationStatus || null;
    const identityMatches = Boolean(
      status?.scheduleId === scheduleId
      && status?.laneId === laneId
      && status?.stateKey === stateKey
      && Number(status?.residentExecutionGeneration)
        === Number(storageGeneration)
      && Number(status?.sphStep) === Number(physicsTick)
      && Number(status?.stepOrdinal) === Number(completedStepCount)
    );
    if (
      identityMatches
      && (
        status?.status
          === 'worker-offscreen-resident-particle-state-producer-rendered'
        || (
          status?.schema
            === ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_SCHEMA
          && status?.status
            === ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_ENQUEUED_STATUS
          && status?.presentationGeometry
            === ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_GEOMETRY
          && status?.sourceCapturedBeforePhysicsContinuation === true
        )
      )
      && status?.committedPresentationSchema
        === ULG_WORKER_OFFSCREEN_COMMITTED_RESIDENT_SCHEDULE_PRESENTATION_SCHEMA
      && status?.committedPresentationStatus
        === 'state-manager-committed-resident-schedule-presentation-admission'
      && status?.residentScheduleCandidatePresentation === true
      && status?.stateManagerCommittedPresentation === true
      && status?.authorityStatus
        === 'state-manager-committed-worker-schedule'
      && status?.computeManagerCompletionSchema
        === ULG_WORKER_LANE_COMPUTE_MANAGER_COMPLETION_SCHEMA
      && typeof status?.computeManagerLeaseId === 'string'
      && status.computeManagerLeaseId.length > 0
      && status?.computeManagerLeaseStatus === 'completed'
      && status?.computeManagerFenceSatisfied === true
      && status?.stateManagerCommitStatus === 'committed'
      && status?.stateManagerCommitAccepted === true
      && status?.terminalScheduleFence === true
      && status?.terminalFenceScope === 'resident-schedule-terminal'
      && status?.terminalFenceSatisfied === true
      && status?.terminalFenceAuthorityAdmissionReady === true
      && status?.producerSourceKind
        === 'worker-retained-resident-stage-output'
      && status?.producerSourceTransport
        === 'worker-retained-resident-stage-output'
      && status?.sourceStageId === 'schroederSameLevelMechanics'
      && status?.retainedParticleStateStatus
        === 'worker-retained-particle-state-ready'
    ) {
      return status;
    }
    if (
      identityMatches
      && /(?:blocked|failed)/.test(String(status?.status || ''))
    ) {
      return status;
    }
    const bridgeFailure = terminalBridgeFailureFn(bridge);
    if (bridgeFailure) {
      return {
        status: 'state-manager-committed-resident-schedule-presentation-blocked-worker-unavailable',
        reason: bridgeFailure.reason || bridgeFailure.status || 'presentation worker unavailable',
        scheduleId,
        laneId,
        stateKey,
        residentExecutionGeneration: storageGeneration,
        sphStep: physicsTick,
        stepOrdinal: completedStepCount
      };
    }
    if (typeof waitForStatusChangeFn === 'function') {
      await waitForStatusChangeFn({
        waiters,
        currentStatus: status,
        readStatus: () => (
          terminalBridgeFailureFn(bridge)
          || bridge?.committedResidentSchedulePresentationStatus
          || null
        ),
        timeoutMs: timeoutMs - (nowMsFn() - startedAt)
      });
    } else {
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }
  return null;
}

export function buildWorkerLaneResidentExecutionFromScheduleResult({
  lane,
  requestedReadbackMode,
  compactSummaryMode = null,
  compactSummaryScope = null,
  workerLaneAuthoritySchema = DEFAULT_SCHROEDER_WORKER_LANE_AUTHORITY_SCHEMA
}) {
  const result = lane.scheduleResult;
  const sealedAbsentReasons = {
    finalStep:
      'worker lane retains post-step state worker-side; page-device finalStep artifacts (stageTiming, diagnostics, p2gGridProjection, gridUpdate, g2pReconstruction, reaction/thermal summaries) do not exist',
    nextParticleUploads:
      'continuation buffers are retained INSIDE the worker lane; no page-device uploads exist',
    nextSphParticleState:
      'no CPU particle rows were read back; the lane is the continuation authority',
    nextMlsMpmParticleState:
      'no CPU mechanics rows were read back; the lane is the continuation authority',
    localRetainedRenderBuffers:
      'render sources are worker-retained; presentation flows through resident render candidates',
    portableSummary:
      'the scene-publication portable summary is not produced by the worker lane route',
    renderLod:
      'the scene-publication render LOD is not produced by the worker lane route',
    levelAssignment:
      'the level assignment is retained on the worker lane record',
    activeNodeList:
      'active-node artifacts are retained on the worker lane record',
    lawQueue:
      'law-queue artifacts remain worker-retained; only their compact hierarchy-stage summary crosses the authority boundary',
    reactionProductPlacement:
      'product-placement evidence is scene-publication-only and did not run on the worker lane',
    schroederPressureInterfaceOwnerScope:
      'pressure-interface owner-scope diagnostics are scene-publication-only'
  };
  const perStepSummaries = result.perStepSummaries ?? null;
  const authority = lane.workerLaneAuthority ?? null;
  const executionRouteReceipt =
    authority?.executionRouteAdmission?.receipt
    ?? authority?.executionRouteReceipt
    ?? null;
  const executionRoute = executionRouteReceipt?.execution ?? null;
  const spatialKeyChurnObservation =
    result.spatialKeyChurnObservation ?? null;
  const compactSpatialKeyChurnObservation = spatialKeyChurnObservation
    ? {
        schema: spatialKeyChurnObservation.schema ?? null,
        scheduleId: spatialKeyChurnObservation.scheduleId ?? null,
        laneId: spatialKeyChurnObservation.laneId ?? null,
        stateKey: spatialKeyChurnObservation.stateKey ?? null,
        status: spatialKeyChurnObservation.status ?? null,
        reason: spatialKeyChurnObservation.reason ?? null,
        requested: spatialKeyChurnObservation.requested === true,
        applicable: spatialKeyChurnObservation.applicable === true,
        ready: spatialKeyChurnObservation.ready === true,
        diagnosticOnly:
          spatialKeyChurnObservation.diagnosticOnly === true,
        authorityBearing:
          spatialKeyChurnObservation.authorityBearing === true,
        sampleStage: spatialKeyChurnObservation.sampleStage ?? null,
        aggregationCadence:
          spatialKeyChurnObservation.aggregationCadence ?? null,
        expectedStepCount:
          spatialKeyChurnObservation.expectedStepCount ?? null,
        expectedFineSubstepCount:
          spatialKeyChurnObservation.expectedFineSubstepCount ?? null,
        expectedRecordCount:
          spatialKeyChurnObservation.expectedRecordCount ?? null,
        decodedRecordCount:
          spatialKeyChurnObservation.decodedRecordCount ?? null,
        observedRecordCount:
          spatialKeyChurnObservation.observedRecordCount ?? null,
        firstRejectedRecordOrdinal:
          spatialKeyChurnObservation.firstRejectedRecordOrdinal ?? null,
        firstRejectedDiagnostic:
          spatialKeyChurnObservation.firstRejectedDiagnostic
            ? structuredClone(
                spatialKeyChurnObservation.firstRejectedDiagnostic
              )
            : null,
        scheduleTotals: spatialKeyChurnObservation.scheduleTotals
          ? {
              ...spatialKeyChurnObservation.scheduleTotals,
              maxAbsCellDelta: Array.isArray(
                spatialKeyChurnObservation.scheduleTotals.maxAbsCellDelta
              )
                ? [
                    ...spatialKeyChurnObservation.scheduleTotals
                      .maxAbsCellDelta
                  ]
                : null,
              measuredDescriptorChangeFields: Array.isArray(
                spatialKeyChurnObservation.scheduleTotals
                  .measuredDescriptorChangeFields
              )
                ? [
                    ...spatialKeyChurnObservation.scheduleTotals
                      .measuredDescriptorChangeFields
                  ]
                : []
            }
          : null,
        derived: spatialKeyChurnObservation.derived
          ? { ...spatialKeyChurnObservation.derived }
          : null,
        diagnosticCost: spatialKeyChurnObservation.diagnosticCost
          ? { ...spatialKeyChurnObservation.diagnosticCost }
          : null
      }
    : null;
  const compactGpuFence = result.gpuFence
    ? {
        ...result.gpuFence,
        spatialKeyChurnObservation: compactSpatialKeyChurnObservation
      }
    : null;
  return {
    schema: ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA,
    backend: 'webgpu',
    status: 'resident-steps-executed',
    schroederSimulation: true,
    workerOwnedResidentLane: {
      schema: 'peercompute.ulg.sph-scene-worker-owned-resident-lane-execution.v0',
      laneId: lane.laneId,
      stateKey: lane.stateKey,
      scheduleId: lane.scheduleId,
      residentScheduleStatus: result.status ?? null,
      terminalStatus: lane.terminalStatus,
      laneSeededThisSchedule: lane.laneSeededThisSchedule === true,
      seedLineage: lane.seedLineage ? { ...lane.seedLineage } : null,
      requestedStepCount: result.requestedStepCount ?? null,
      completedStepCount: result.completedStepCount ?? null,
      cancelled: result.cancelled === true,
      controlPlaneYieldReceipt: result.controlPlaneYieldReceipt
        ? { ...result.controlPlaneYieldReceipt }
        : null,
      scheduleFunctionEnteredAtMs:
        result.scheduleFunctionEnteredAtMs ?? null,
      scheduleFirstStepStartedAtMs:
        result.scheduleFirstStepStartedAtMs ?? null,
      scheduleLastStepEndedAtMs:
        result.scheduleLastStepEndedAtMs ?? null,
      tailTerminalFenceDoneAtMs: result.tailTerminalFenceDoneAtMs ?? null,
      submitCensus: result.submitCensus ?? null,
      submitCensusDeviceMs: result.submitCensusDeviceMs ?? null,
      submitBurstObservation: result.submitBurstObservation ?? null,
      productHistoryLiveBoundObservation:
        result.productHistoryLiveBoundObservation ?? null,
      lawActivationReceipt: result.lawActivationReceipt ?? null,
      spatialKeyChurnObservation: compactSpatialKeyChurnObservation,
      spatialKeyChurnCumulativeTotals:
        lane.spatialKeyChurnCumulativeTotals
          ? {
              ...lane.spatialKeyChurnCumulativeTotals,
              maxAbsCellDelta: [
                ...lane.spatialKeyChurnCumulativeTotals.maxAbsCellDelta
              ],
              derived: lane.spatialKeyChurnCumulativeTotals.derived
                ? { ...lane.spatialKeyChurnCumulativeTotals.derived }
                : null
            }
          : null,
      dynamicReactionActivation:
        lane.dynamicReactionActivation ?? null,
      dynamicReactionActivationReceipt:
        lane.dynamicReactionActivationReceipt ?? null,
      retainedProductGasTransitionReceipt:
        lane.retainedProductGasTransitionReceipt ?? null,
      particleGasLedgerActionableLatch:
        lane.particleGasLedgerActionableLatch === true,
      resultAssembledAtMs: result.resultAssembledAtMs ?? null,
      workerLanePageTiming: lane.workerLanePageTiming
        ? { ...lane.workerLanePageTiming }
        : null,
      progressEverySteps: result.progressEverySteps ?? null,
      finalEpochIdentity: result.finalEpochIdentity ?? null,
      finalEpochSeal: result.finalEpochSeal ?? null,
      perStepSummaries,
      phaseVolumeSurfaceStress:
        perStepSummaries?.phaseVolumeSurfaceStress ?? null,
      twoLevelMechanics:
        perStepSummaries?.twoLevelMechanics ?? null,
      gpuFence: compactGpuFence,
      retainedBufferRefs: Array.isArray(result.retainedBufferRefs)
        ? [...result.retainedBufferRefs]
        : [],
      hierarchyStageSummary:
        perStepSummaries?.lastStep?.hierarchyStageSummary ?? null,
      executionRoute: executionRouteReceipt
        ? {
            schema: executionRouteReceipt.schema ?? null,
            status: executionRouteReceipt.status ?? null,
            route: executionRouteReceipt.route ?? null,
            routeDecisionStatus:
              executionRouteReceipt.routeDecisionStatus ?? null,
            transition: executionRouteReceipt.transition ?? null,
            blockers: Array.isArray(executionRouteReceipt.blockers)
              ? [...executionRouteReceipt.blockers]
              : [],
            requestedStepCount:
              executionRoute?.requestedStepCount ?? null,
            completedStepCount:
              executionRoute?.completedStepCount ?? null,
            atomicSchedule: executionRoute?.atomicSchedule === true,
            submissionMode: executionRoute?.submissionMode ?? null,
            commandSubmissionCount:
              executionRoute?.commandSubmissionCount ?? null,
            submissionStepCounts: Array.isArray(
              executionRoute?.submissionStepCounts
            )
              ? [...executionRoute.submissionStepCounts]
              : null,
            maxSubstepsPerSubmission:
              executionRoute?.maxSubstepsPerSubmission ?? null,
            presentationBoundaryCount:
              executionRoute?.presentationBoundaryCount ?? null,
            presentationBoundaryCompletedCount:
              executionRoute?.presentationBoundaryCompletedCount ?? null,
            presentationBoundaryFailureCount:
              executionRoute?.presentationBoundaryFailureCount ?? null,
            presentationQosHostQueueFenceCount:
              executionRoute?.presentationQosHostQueueFenceCount ?? null,
            logicalAuthorityPublicationCount:
              executionRoute?.logicalAuthorityPublicationCount ?? null,
            intermediateAuthorityPublicationCount:
              executionRoute?.intermediateAuthorityPublicationCount ?? null,
            internalPositionSubstepCount:
              executionRoute?.internalPositionSubstepCount ?? null,
            fullParticleReadbackPerformed:
              executionRoute?.fullParticleReadbackPerformed === true,
            fullParticleReadbackFree:
              executionRoute?.fullParticleReadbackFree === true,
            mapAsyncCount: executionRoute?.mapAsyncCount ?? null,
            readbackBytes: executionRoute?.readbackBytes ?? null,
            residentContinuationReady:
              executionRoute?.residentContinuationReady === true,
            terminalFenceSatisfied:
              executionRoute?.terminalFenceSatisfied === true
          }
        : null,
      committedPresentation: lane.committedPresentation
        ? { ...lane.committedPresentation }
        : null,
      authority: authority
        ? {
            schema: authority.schema,
            status: authority.status,
            authority: authority.authority,
            executionOwner: authority.executionOwner,
            taskId: authority.taskId,
            computeManagerLeaseId:
              authority.gpuResidentLaneExecution?.lease?.leaseId ?? null,
            computeManagerLeaseStatus:
              authority.gpuResidentLaneExecution?.lease?.status ?? null,
            computeManagerFenceSatisfied:
              authority.gpuResidentLaneExecution?.gpuFence?.fenceSatisfied === true,
            stateManagerCommitStatus:
              authority.stateManagerCommit?.status ?? null
          }
        : null,
      laneCompletedStepTotal: lane.laneCompletedStepTotal,
      laneSimTimeS: lane.laneSimTimeS
    },
    stepCount: result.requestedStepCount ?? null,
    completedStepCount: result.completedStepCount ?? 0,
    cancelled: result.cancelled === true,
    finalEpochIdentity: result.finalEpochIdentity ?? null,
    perStepSummaries,
    phaseVolumeSurfaceStressRequired:
      perStepSummaries?.phaseVolumeSurfaceStress?.required === true,
    phaseVolumeSurfaceStressExpectedSubmissionCount:
      perStepSummaries?.phaseVolumeSurfaceStress
        ?.expectedSubmissionCount ?? null,
    phaseVolumeSurfaceStressSubmissionCount:
      perStepSummaries?.phaseVolumeSurfaceStress
        ?.exactSubmissionCount ?? null,
    phaseVolumeSurfaceStressSubmissionEvidenceComplete:
      perStepSummaries?.phaseVolumeSurfaceStress
        ?.submissionEvidenceComplete === true,
    phaseVolumeSurfaceStressWorkerEvidence:
      perStepSummaries?.phaseVolumeSurfaceStress ?? null,
    twoLevelMechanicsWorkerEvidence:
      perStepSummaries?.twoLevelMechanics ?? null,
    gpuFence: compactGpuFence,
    workerLaneSimTime: {
      schema: 'peercompute.ulg.sph-scene-worker-lane-sim-time.v0',
      timeS: lane.laneSimTimeS,
      dtS: lane.dtS,
      completedStepCount: result.completedStepCount ?? 0,
      laneCompletedStepTotal: lane.laneCompletedStepTotal
    },
    compactSummaryMode,
    compactSummaryScope,
    retainIntermediateSteps: false,
    retainedIntermediateStepCount: 0,
    retainedSteps: [],
    stepSummaries: [],
    finalStep: null,
    nextParticleUploads: null,
    nextSphParticleState: null,
    nextMlsMpmParticleState: null,
    nextResidentProductMass: null,
    nextParticleBufferMode: 'worker-lane-retained',
    readbackMode: requestedReadbackMode,
    fullParticleReadbackPerformed: false,
    fullParticleReadbackFree: true,
    residentContinuationReady: false,
    renderStateReadbackAvailable: false,
    portableSummary: null,
    renderLod: null,
    localRetainedRenderBuffers: null,
    schroederLocalRetainedRenderBuffers: null,
    levelAssignment: null,
    activeNodeList: null,
    activeNodeIndex: null,
    activeNodeSortedIndex: null,
    lawQueue: null,
    lawNeighborCandidates: null,
    crossLevelCoupling: null,
    conservationSummary: null,
    phaseVolumeMigration: null,
    reactionProductPlacementAccumulatorStatus:
      'worker-owned-resident-lane-scene-publication-sealed-absent',
    reactionProductPlacementProvenance: null,
    schroederPressureInterfaceOwnerScope: null,
    schroederPressureInterfaceOwnerScopeStatus:
      'worker-owned-resident-lane-scene-publication-sealed-absent',
    workerLaneSealedAbsentFields: sealedAbsentReasons,
    computeManagerTask: authority
      ? {
          schema: workerLaneAuthoritySchema,
          status: authority.status,
          laneId: lane.laneId,
          stateKey: lane.stateKey,
          domainKey: authority.residentSequenceLaneContract?.domainKey ?? null,
          acceptedTaskId: authority.taskId,
          computeManagerLeaseId:
            authority.gpuResidentLaneExecution?.lease?.leaseId ?? null,
          gpuFenceSatisfied: authority.gpuFence?.fenceSatisfied === true,
          stateManagerCommitAccepted:
            authority.stateManagerCommit?.accepted === true,
          stateManagerCommitStatus:
            authority.stateManagerCommit?.status ?? null
        }
      : null,
    commitDelta: authority?.commitDelta ?? null,
    stateManagerCommit: authority?.stateManagerCommit ?? null,
    gpuResidentLaneExecution:
      authority?.gpuResidentLaneExecution ?? null,
    residentSequenceLaneContract:
      authority?.residentSequenceLaneContract ?? null,
    ...createGpuReadbackTelemetry({
      scope: 'sph-phase-scene-worker-owned-resident-lane'
    }),
    gpuAuthoritativeState: Boolean(authority),
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

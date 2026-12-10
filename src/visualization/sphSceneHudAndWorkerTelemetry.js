import {
  MLS_MPM_ACTIVE_GRID_PLAN_REFRESH_MODE_EVERY_STEP,
  MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_EVERY_STEP,
  normalizeMlsMpmActiveGridPlanRefreshMode,
  normalizeMlsMpmResidentCompactSummaryMode
} from '../runtime/sph/sphMlsMpmGpuStep.js';
import {
  MLS_MPM_RESIDENT_SUMMARY_SCOPE_FULL,
  normalizeMlsMpmResidentSummaryScope
} from '../runtime/sph/sphMlsMpmGpuSummary.js';
import {
  SCHROEDER_REACTION_ACTIVATION_POLICY_SHADOW,
  normalizeSchroederReactionActivationPolicy
} from '../runtime/sph/schroederDynamicLawRoutingContract.js';
import {
  ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA
} from '../runtime/sph/sphSpatialGasLedgerEosGpu.js';

const DEFAULT_READBACK_MODE = 'no-full-readback';
const DEFAULT_REMOTE_COMPACT_SNAPSHOT_SCHEMA =
  'peercompute.ulg.remote-task-graph-compact-buffer-snapshot.v0';
const DEFAULT_WORKER_RETAINED_PORTABLE_MATERIALIZATION_SCHEMA =
  'peercompute.ulg.worker-retained-portable-materialization-contract.v0';
const DEFAULT_SPATIAL_GAS_EPOCH_IDENTITY_FIELDS = Object.freeze([
  'storageGeneration',
  'physicsTick',
  'physicsSubstep',
  'positionEpoch',
  'topologyEpoch',
  'chartEpoch',
  'levelEpoch',
  'supportEpoch'
]);

export function compactWorkerOffscreenRetainedCompactSnapshotStatus(status = null) {
  if (!status || typeof status !== 'object') return status;
  const { compactBufferSnapshot = null, ...summary } = status;
  return {
    ...summary,
    compactBufferSnapshot: null,
    compactBufferSnapshotSchema:
      compactBufferSnapshot?.schema
      || status.compactBufferSnapshotSchema
      || null,
    compactBufferSnapshotStatus:
      compactBufferSnapshot?.status ?? null,
    compactBufferSnapshotStep:
      Number.isFinite(Number(compactBufferSnapshot?.step))
        ? Number(compactBufferSnapshot.step)
        : null,
    compactBufferSnapshotTime:
      Number.isFinite(Number(compactBufferSnapshot?.time))
        ? Number(compactBufferSnapshot.time)
        : null,
    compactBufferSnapshotTopologyEpoch:
      Number.isSafeInteger(Number(compactBufferSnapshot?.topologyEpoch))
        ? Number(compactBufferSnapshot.topologyEpoch)
        : null,
    compactBufferSnapshotSharedSlotIdentityVerified:
      compactBufferSnapshot?.sharedSlotIdentityVerified === true
  };
}

export function buildPeerComputeRenderOwnershipPolicyRenderStateFields(policy = null) {
  return {
    peerComputeRenderOwnershipPolicy: policy,
    peerComputeRenderOwnershipPolicyStatus: policy?.status ?? null,
    peerComputeRenderOwnershipPolicyReason: policy?.reason ?? null,
    peerComputeRenderOwnershipPolicyRequestedMode: policy?.requestedMode ?? null,
    peerComputeRenderOwnershipPolicyEffectiveMode: policy?.effectiveMode ?? null,
    peerComputeRenderOwnershipPolicyInputTransport: policy?.inputTransport ?? null,
    peerComputeRenderOwnershipPolicyDisplayTransport: policy?.displayTransport ?? null,
    peerComputeRenderOwnershipPolicyConfiguredByPeerCompute:
      policy?.configuredByPeerCompute ?? null,
    peerComputeRenderOwnershipWorkerOffscreenPresentationRequested:
      policy?.workerOffscreenPresentationRequested ?? null,
    peerComputeRenderOwnershipRetainedGpuBufferHandoffRequested:
      policy?.retainedGpuBufferHandoffRequested ?? null,
    peerComputeRenderOwnershipRetainedCompactSnapshotExportRequested:
      policy?.retainedCompactSnapshotExportRequested ?? null,
    peerComputeRenderOwnershipWorkerOwnedResidentProducerRequested:
      policy?.workerOwnedResidentProducerRequested ?? null,
    peerComputeRenderOwnershipWorkerOffscreenRenderRowsUpgradedToWorkerOwnedResidentProducer:
      policy?.workerOffscreenRenderRowsUpgradedToWorkerOwnedResidentProducer ?? null,
    peerComputeRenderOwnershipWorkerOwnedResidentProducerPending:
      policy?.workerOwnedResidentProducerPending ?? null,
    peerComputeRenderOwnershipWorkerOwnedResidentProducerSourceTransferRequired:
      policy?.workerOwnedResidentProducerSourceTransferRequired ?? null,
    peerComputeRenderOwnershipPresentationWorkerRetainedOutputPresentationOnlyRequested:
      policy?.presentationWorkerRetainedOutputPresentationOnlyRequested ?? null,
    peerComputeRenderOwnershipPresentationWorkerRetainedOutputPresentationOnlyReady:
      policy?.presentationWorkerRetainedOutputPresentationOnlyReady ?? null,
    peerComputeRenderOwnershipStatePromotionMode:
      policy?.statePromotionMode ?? null,
    peerComputeRenderOwnershipAuthoritativeStateMutationExpected:
      policy?.authoritativeStateMutationExpected ?? null,
    peerComputeRenderOwnershipPresentationWorkerResidentStagesRequested:
      policy?.presentationWorkerResidentStagesRequested ?? null,
    peerComputeRenderOwnershipPresentationWorkerResidentStagesReady:
      policy?.presentationWorkerResidentStagesReady ?? null,
    peerComputeRenderOwnershipPresentationWorkerResidentStagesPending:
      policy?.presentationWorkerResidentStagesPending ?? null,
    peerComputeRenderOwnershipPresentationWorkerResidentStageTransport:
      policy?.presentationWorkerResidentStageTransport ?? null,
    peerComputeRenderOwnershipResidentPlaybackUseCase:
      policy?.residentPlaybackUseCase ?? null,
    peerComputeRenderOwnershipResidentStepsPerScheduleOverride:
      policy?.residentStepsPerScheduleOverride ?? null,
    peerComputeRenderOwnershipResidentStepsPerScheduleMax:
      policy?.residentStepsPerScheduleMax ?? null,
    peerComputeRenderOwnershipResidentParticleBridgeTargetBatchTimeS:
      policy?.residentParticleBridgeTargetBatchTimeS ?? null,
    peerComputeRenderOwnershipResidentInterfaceRefreshMode:
      policy?.residentInterfaceRefreshMode ?? null,
    peerComputeRenderOwnershipResidentComputeManagerMode:
      policy?.residentComputeManagerMode ?? null,
    peerComputeRenderOwnershipResidentComputeManagerModeExplicit:
      policy?.residentComputeManagerModeExplicit ?? null,
    peerComputeRenderOwnershipTransitionalRenderRowsActive:
      policy?.transitionalRenderRowsActive ?? null,
    peerComputeRenderOwnershipFrameCopyBackRejected:
      policy?.frameCopyBackRejected ?? null
  };
}

export function buildWorkerOffscreenPresentationRenderStateFields(status = null) {
  return {
    workerOffscreenPresentationStatus: status?.status ?? null,
    // `status` is the bridge's latest event and can transiently contain a
    // render-completion event. Publish ownership and visibility as stable
    // semantic fields instead of asking verification to infer them from an
    // overloaded event string.
    workerOffscreenPresentationDisplayOwner: status?.displayOwner ?? null,
    workerOffscreenPresentationDisplayCanvasVisible:
      status?.displayCanvasVisible ?? null,
    workerOffscreenPresentationReason: status?.reason ?? null,
    workerOffscreenPresentationTransport: status?.transport ?? null,
    workerOffscreenPresentationDisplayHandoff: status?.displayHandoff ?? null,
    workerOffscreenPresentationFrameCopyBackRejected:
      status?.frameCopyBackRejected ?? null,
    workerOffscreenPresentationCopiedBytesPerFrame:
      status?.copiedBytesPerFrame ?? null,
    workerOffscreenPresentationCopiedBytesPerSecond:
      status?.copiedBytesPerSecond ?? null,
    workerOffscreenPresentationCanvasTransferred:
      status?.canvasTransferred ?? null,
    workerOffscreenPresentationWorkerReady:
      status?.workerReady ?? null,
    workerOffscreenPresentationReadyEver:
      status?.readyEver ?? null,
    workerOffscreenPresentationReadyFrameCount:
      status?.readyFrameCount ?? null,
    workerOffscreenPresentationContextStatus:
      status?.contextStatus ?? null,
    workerOffscreenPresentationFrameCount:
      status?.frameCount ?? null
  };
}

export function resolveWorkerOffscreenRetainedStageOutputStatusForParticleState(
  status = null,
  sphParticleState = null,
  { requireSourceStepMatch = false } = {}
) {
  const particleCount = Math.max(0, Math.floor(Number(sphParticleState?.particleCount) || 0));
  if (
    particleCount <= 0
    || status?.producerSourceKind !== 'worker-retained-resident-stage-output'
    || status?.producerSourceTransport !== 'worker-retained-resident-stage-output'
    || status?.sourceStageId !== 'g2p'
    || status?.retainedParticleStateStatus !== 'worker-retained-particle-state-ready'
    || Math.max(0, Math.floor(Number(status?.particleCount) || 0)) !== particleCount
  ) {
    return null;
  }
  const step = sphParticleState?.step ?? 'unknown';
  const sourceStepMatchesCurrent = String(status?.sourceCacheKey || '').includes(`sphStep:${step}`);
  if (requireSourceStepMatch && !sourceStepMatchesCurrent) return null;
  return {
    ...status,
    sourceStepMatchesCurrent
  };
}

export function workerRetainedPortableMaterializationStatusFrom(source = null, {
  contractSchema = DEFAULT_WORKER_RETAINED_PORTABLE_MATERIALIZATION_SCHEMA,
  requiredSnapshotSchema = DEFAULT_REMOTE_COMPACT_SNAPSHOT_SCHEMA
} = {}) {
  const contract = source?.portableMaterializationContract
    || source?.workerRetainedAccessContract?.portableMaterializationContract
    || source?.workerRetainedBufferImport?.portableMaterializationContract
    || source?.workerRetainedBufferImport?.workerRetainedAccessContract?.portableMaterializationContract
    || null;
  const status = source?.portableMaterializationStatus
    || source?.workerRetainedAccessContract?.portableMaterializationStatus
    || contract?.status
    || 'blocked-portable-compact-buffer-snapshot-required';
  const blocker = source?.portableMaterializationBlocker
    || source?.crossPeerReplayBlocker
    || source?.workerRetainedAccessContract?.portableMaterializationBlocker
    || source?.workerRetainedAccessContract?.crossPeerReplayBlocker
    || contract?.crossPeerReplayBlocker
    || 'worker-retained-gpu-handles-are-not-cross-peer-portable';
  return {
    schema: contract?.schema || contractSchema,
    status,
    portableState: source?.portableState === true || contract?.portableState === true,
    portableSnapshotRequired: source?.portableSnapshotRequired === true
      || source?.workerRetainedAccessContract?.portableSnapshotRequired === true
      || contract?.portableSnapshotRequired === true,
    portableSnapshotAvailable: source?.portableSnapshotAvailable === true
      || source?.workerRetainedAccessContract?.portableSnapshotAvailable === true
      || contract?.portableSnapshotAvailable === true,
    requiredPortableSnapshotSchema: source?.requiredPortableSnapshotSchema
      || source?.workerRetainedAccessContract?.requiredPortableSnapshotSchema
      || contract?.requiredSnapshotSchema
      || requiredSnapshotSchema,
    crossPeerReplayReady: source?.crossPeerReplayReady === true
      || source?.workerRetainedAccessContract?.crossPeerReplayReady === true
      || contract?.crossPeerReplayReady === true,
    crossPeerReplayStatus: source?.crossPeerReplayStatus
      || source?.workerRetainedAccessContract?.crossPeerReplayStatus
      || contract?.crossPeerReplayStatus
      || status,
    crossPeerReplayBlocker: blocker,
    contract
  };
}

export function buildWorkerOffscreenRetainedStateContinuationSignature(admission = null) {
  if (!admission) return null;
  return [
    admission.schema || 'schema-unknown',
    admission.status || 'status-unknown',
    admission.hotBufferKey || 'hot-buffer-unknown',
    admission.laneId || 'lane-unknown',
    admission.stateKey || 'state-unknown',
    admission.sourceSignature || 'source-unknown',
    admission.continuationProtocol || 'protocol-unknown'
  ].join('|');
}

export function buildWorkerOffscreenRetainedStatePromotionAdmissionSignature(candidate = null) {
  if (!candidate) return null;
  return [
    candidate.schema || 'schema-unknown',
    candidate.status || 'status-unknown',
    candidate.laneId || 'lane-unknown',
    candidate.stateKey || 'state-unknown',
    candidate.sourceSignature || 'source-unknown',
    candidate.sourceStageId || 'stage-unknown',
    candidate.retainedBufferRefCount ?? 'refs-unknown',
    candidate.gpuFenceSatisfied === true ? 'fence-ok' : 'fence-missing',
    candidate.sameWorkerGpuHandoff === true ? 'handoff-ok' : 'handoff-missing'
  ].join('|');
}

export function buildWorkerOffscreenRenderRowsRenderStateFields(status = null) {
  return {
    workerOffscreenRenderRows: status || null,
    workerOffscreenRenderRowsStatus: status?.status ?? null,
    workerOffscreenRenderRowsReason: status?.reason ?? null,
    workerOffscreenRenderRowsSchema: status?.schema ?? null,
    workerOffscreenRenderRowsInputTransport: status?.inputTransport ?? null,
    workerOffscreenRenderRowsDisplayTransport: status?.displayTransport ?? null,
    workerOffscreenRenderRowsDisplayHandoff: status?.displayHandoff ?? null,
    workerOffscreenRenderRowsFrameCopyBackRejected:
      status?.frameCopyBackRejected ?? null,
    workerOffscreenRenderRowsCopiedBytesPerFrame:
      status?.copiedBytesPerFrame ?? null,
    workerOffscreenRenderRowsCopiedBytesPerSecond:
      status?.copiedBytesPerSecond ?? null,
    workerOffscreenRenderRowsParticleCount:
      status?.particleCount ?? null,
    workerOffscreenRenderRowsInputTransferBytes:
      status?.inputTransferBytes ?? null,
    workerOffscreenRenderRowsParticleBufferByteLength:
      status?.particleBufferByteLength ?? null,
    workerOffscreenRenderRowsWorkerLocalProduced:
      status?.workerLocalRenderRowsProduced ?? null,
    workerOffscreenRenderRowsProducerSourceKind:
      status?.producerSourceKind ?? null,
    workerOffscreenRenderRowsProducerSourceTransport:
      status?.producerSourceTransport ?? null,
    workerOffscreenRenderRowsSourceStageId:
      status?.sourceStageId ?? null,
    workerOffscreenRenderRowsRetainedParticleStateStatus:
      status?.retainedParticleStateStatus ?? null,
    workerOffscreenRenderRowsRetainedStageOutputPreserved:
      status?.retainedStageOutputPreservedByResidentRenderAssembly ?? null,
    workerOffscreenRenderRowsSkippedLegacyDrawForRetainedStageOutput:
      status?.skippedLegacyDrawForRetainedStageOutput ?? null,
    workerOffscreenRenderRowsSourceTransferBytes:
      status?.sourceTransferBytes ?? null,
    workerOffscreenRenderRowsSourceStateTransferBytes:
      status?.sourceStateTransferBytes ?? null,
    workerOffscreenRenderRowsSourceCacheKey:
      status?.sourceCacheKey ?? null,
    workerOffscreenRenderRowsSourceCacheStatus:
      status?.sourceCacheStatus ?? null,
    workerOffscreenRenderRowsSourceCacheKeyStrategy:
      status?.sourceCacheKeyStrategy ?? null,
    workerOffscreenRenderRowsSourceCacheMissReason:
      status?.sourceCacheMissReason ?? null,
    workerOffscreenRenderRowsSourceCpuStateStale:
      status?.sourceCpuStateStale ?? null,
    workerOffscreenRenderRowsSourceCacheHit:
      status?.sourceCacheHit ?? null,
    workerOffscreenRenderRowsSourceRowsPacked:
      status?.sourceRowsPacked ?? null,
    workerOffscreenRenderRowsCanvasTransferred:
      status?.canvasTransferred ?? null,
    workerOffscreenRenderRowsWorkerReady:
      status?.workerReady ?? null,
    workerOffscreenRenderRowsReadyEver:
      status?.readyEver ?? null,
    workerOffscreenRenderRowsReadyFrameCount:
      status?.readyFrameCount ?? null,
    workerOffscreenRenderRowsFrameCount:
      status?.frameCount ?? null,
    workerOffscreenRenderRowsContextStatus:
      status?.contextStatus ?? null
  };
}

export function buildWorkerOffscreenRetainedGpuBufferHandoffRenderStateFields(status = null) {
  return {
    workerOffscreenRetainedGpuBufferHandoff: status || null,
    workerOffscreenRetainedGpuBufferHandoffStatus: status?.status ?? null,
    workerOffscreenRetainedGpuBufferHandoffReason: status?.reason ?? null,
    workerOffscreenRetainedGpuBufferHandoffInputTransport: status?.inputTransport ?? null,
    workerOffscreenRetainedGpuBufferHandoffPreferredReplacementTransport:
      status?.preferredReplacementTransport ?? null,
    workerOffscreenRetainedGpuBufferHandoffFrameCopyBackRejected:
      status?.frameCopyBackRejected ?? null,
    workerOffscreenRetainedGpuBufferHandoffPlanChangeRequired:
      status?.planChangeRequired ?? null,
    workerOffscreenRetainedGpuBufferHandoffPresentationReady:
      status?.presentationReady ?? null,
    workerOffscreenRetainedGpuBufferHandoffCrossOriginIsolated:
      status?.crossOriginIsolated ?? null,
    workerOffscreenRetainedGpuBufferHandoffStructuredCloneSupported:
      status?.gpuBufferStructuredCloneSupported ?? null,
    workerOffscreenRetainedGpuBufferHandoffProbeStatus:
      status?.gpuBufferStructuredCloneProbeStatus ?? null,
    workerOffscreenRetainedGpuBufferHandoffRetainedRenderRowsBufferAvailable:
      status?.retainedRenderRowsBufferAvailable ?? null,
    workerOffscreenRetainedGpuBufferHandoffRetainedRenderRowsBufferByteLength:
      status?.retainedRenderRowsBufferByteLength ?? null,
    workerOffscreenRetainedGpuBufferHandoffRetainedSurfaceDrawBufferAvailable:
      status?.retainedSurfaceDrawBufferAvailable ?? null,
    workerOffscreenRetainedGpuBufferHandoffRetainedSurfaceDrawBufferByteLength:
      status?.retainedSurfaceDrawBufferByteLength ?? null,
    workerOffscreenRetainedGpuBufferHandoffWorkerPresentationDeviceOwner:
      status?.workerPresentationDeviceOwner ?? null,
    workerOffscreenRetainedGpuBufferHandoffResidentBufferDeviceOwner:
      status?.residentBufferDeviceOwner ?? null,
    workerOffscreenRetainedGpuBufferHandoffSameDeviceOwner:
      status?.sameDeviceOwner ?? null
  };
}

export function sphGpuParticleSignature(packed) {
  if (!packed) return null;
  return [
    packed.particleCount,
    packed.step,
    packed.time,
    packed.state?.byteLength ?? 0,
    packed.thermo?.byteLength ?? 0,
    packed.identity?.byteLength ?? 0,
    packed.identityRevision ?? 'no-particle-identity-revision',
    packed.identityRequired === true ? 1 : 0,
    packed.cpuIdentityStale === true ? 1 : 0
  ].join('|');
}

export function mlsMpmGpuParticleSignature(packed) {
  if (!packed) return null;
  return [
    packed.particleCount,
    packed.step,
    packed.time,
    packed.mechanics?.byteLength ?? 0,
    packed.mechanicsDtS ?? 0,
    packed.mechanicalSubsteps ?? 1,
    packed.soundSpeedScale ?? 0,
    packed.minGasSoundSpeedMPerS ?? 0
  ].join('|');
}

export function sphReactionTableSignature(table = null) {
  if (!table) return 'no-reaction-table';
  return [
    table.gasConstitutiveSchema ?? '',
    table.gasConstitutiveOffsetVec4 ?? 0,
    table.combinedRecordCount ?? 0,
    Array.from(table.combinedRecords || []).join(','),
    Array.from(table.gasConstitutiveRecords || []).join(','),
    table.reactionCount ?? 0,
    table.reactionHeaderCount ?? 0,
    table.reactantTermCount ?? 0,
    table.productTermCount ?? 0,
    table.gasProductCount ?? 0,
    table.atomTermCount ?? 0,
    table.productPhaseCount ?? 0,
    Array.from(table.records || []).join(','),
    Array.from(table.productPhaseRecords || []).join(','),
    Array.from(table.reactionHeaders || []).join(','),
    Array.from(table.reactantTermRecords || []).join(','),
    Array.from(table.productTermRecords || []).join(','),
    Array.from(table.gasProductRecords || []).join(','),
    Array.from(table.atomTermRecords || []).join(',')
  ].join('|');
}

export function buildPressureInterfaceGasCellFieldImportSignature(
  importDescriptor = null,
  {
    expectedDevice = null,
    epochIdentityFields = DEFAULT_SPATIAL_GAS_EPOCH_IDENTITY_FIELDS,
    inspectAuthorityFn,
    exactAuthoritySignatureIdFn,
    retainedGasCellSourceFn,
    epochIdentityFn,
    generationIdFn
  } = {}
) {
  const exactAuthority = typeof inspectAuthorityFn === 'function'
    ? inspectAuthorityFn(importDescriptor, { expectedDevice })
    : {
      exactAuthorityObserved: false,
      graphSafeForLegacyFallback: true,
      legacyImportDescriptor: importDescriptor
    };
  if (exactAuthority.exactAuthorityObserved) {
    const description = exactAuthority.exactAuthorityDescription;
    return [
      ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA,
      exactAuthority.status,
      `exactIdentity=${exactAuthoritySignatureIdFn(exactAuthority.exactAuthoritySource)}`,
      description?.releaseStatusObserved ?? null,
      description?.releaseScheduledObserved === true ? 'release-scheduled' : 'not-release-scheduled',
      description?.releasedObserved === true ? 'released' : 'not-released',
      description?.terminalObserved === true ? 'terminal' : 'not-terminal',
      description?.consumerBorrowedObserved === true ? 'borrowed' : 'not-borrowed',
      description?.consumerSubmittedObserved === true ? 'submitted' : 'not-submitted',
      description?.executionGeneration ?? null,
      description?.storageGeneration ?? null,
      description?.spatialGenerationId ?? null,
      ...epochIdentityFields.map(
        (field) => description?.epochIdentity?.[field] ?? null
      )
    ].join('|');
  }
  if (!exactAuthority.graphSafeForLegacyFallback) {
    return 'blocked-unsafe-pressure-interface-gas-cell-field-import';
  }
  const legacyDescriptor = exactAuthority.legacyImportDescriptor;
  const importSchema = legacyDescriptor?.schema;
  if (!importSchema) return 'no-pressure-interface-gas-cell-field-import';
  const retainedSource = typeof retainedGasCellSourceFn === 'function'
    ? retainedGasCellSourceFn(legacyDescriptor)
    : null;
  const epochIdentity = typeof epochIdentityFn === 'function'
    ? epochIdentityFn(legacyDescriptor)
    : null;
  const generationId = typeof generationIdFn === 'function'
    ? generationIdFn(legacyDescriptor)
    : null;
  return [
    importSchema,
    legacyDescriptor.status ?? null,
    legacyDescriptor.stateKey ?? retainedSource?.stateKey ?? null,
    legacyDescriptor.sourceTaskId ?? retainedSource?.sourceTaskId ?? null,
    legacyDescriptor.deviceId ?? retainedSource?.deviceId ?? null,
    legacyDescriptor.lifecycleStatus
      ?? retainedSource?.lifecycleStatus
      ?? retainedSource?.releaseStatus
      ?? legacyDescriptor.spatialGasLedgerEosExecution?.releaseStatus
      ?? null,
    generationId,
    ...epochIdentityFields.map((field) => epochIdentity?.[field] ?? null),
    legacyDescriptor.sourceHotBufferKey ?? null,
    legacyDescriptor.pressureInterfaceGasPressureCellRowCount ?? 0,
    ...(legacyDescriptor.retainedGasPressureBufferRefs || []),
    ...(legacyDescriptor.workerRetainedGasPressureBufferRefs || [])
  ].join('|');
}

export function residentProductMassSignature(
  residentProductMass = null,
  {
    publicationRevalidation = false,
    normalizeAuthorityForPublicationRevalidationFn
  } = {}
) {
  if (!residentProductMass?.schema) return 'no-resident-product-mass';
  const productEventRowCountAuthority = publicationRevalidation
    && typeof normalizeAuthorityForPublicationRevalidationFn === 'function'
    ? normalizeAuthorityForPublicationRevalidationFn(
        residentProductMass.productEventRowCountAuthority ?? null
      )
    : residentProductMass.productEventRowCountAuthority ?? null;
  return [
    residentProductMass.schema,
    residentProductMass.status ?? null,
    residentProductMass.source ?? null,
    residentProductMass.productEventRowCount ?? 0,
    residentProductMass.productEventBufferByteLength ?? 0,
    residentProductMass.productEventGenerationCount ?? 0,
    productEventRowCountAuthority,
    residentProductMass.productEventLiveCountAuthority?.generation ?? null,
    residentProductMass.productEventLiveCountAuthority?.seal ?? null,
    residentProductMass.gasSpeciesLedgerCount ?? 0,
    ...(residentProductMass.retainedProductBufferRefs || []),
    ...(residentProductMass.workerRetainedProductBufferRefs || [])
  ].join('|');
}

export function normalizeResidentStepCount(value) {
  const count = Number(value);
  return Number.isFinite(count) ? Math.max(1, Math.round(count)) : 1;
}

export function buildMlsMpmResidentStepSignature({
  sphParticleState = null,
  mlsMpmParticleState = null,
  gridSpacingM = sphParticleState?.smoothingLengthM ?? 0,
  dt = mlsMpmParticleState?.mechanicsDtS ?? 0,
  gravityMPerS2 = mlsMpmParticleState?.gravityMPerS2 ?? [0, -9.80665, 0],
  cflFactor = mlsMpmParticleState?.gridCflFactor || 0.6,
  readbackMode = DEFAULT_READBACK_MODE,
  pressureInterfaceForceSolver = null,
  pressureInterfaceGasCellFieldImport = null,
  residentProductMass = null,
  residentProductMassPublicationRevalidation = false,
  wallTemperaturesK = null,
  wallReservoirAuthority = null,
  ambientTemperatureK = null,
  thermalEnvironmentAuthority = null,
  physicalLawGroups = null,
  internalPressureScale = 1,
  ambientPressurePa = 0,
  ambientPressureEvidence = null,
  dims = [1, 1, 1],
  fuseNoFullResidentMechanicsSequence = false,
  fuseNoFullResidentMechanicsActiveGrid = false,
  fuseNoFullResidentActiveGrid = false,
  measureFusedSequenceQueueFence = false,
  contactKinematicsParticleBinMetadataReadback = false,
  reactionParticleBinMetadataReadback = false,
  activeGridDispatchPlanRefreshMode = null,
  activeGridSafetyCells = undefined,
  fusedActiveGridSafetyCells = undefined,
  helpers = {}
} = {}) {
  const sphSignature = sphGpuParticleSignature(sphParticleState);
  const mlsSignature = mlsMpmGpuParticleSignature(mlsMpmParticleState);
  if (!sphSignature || !mlsSignature) return null;
  const normalizedReadbackMode = typeof helpers.normalizeResidentReadbackMode === 'function'
    ? helpers.normalizeResidentReadbackMode(readbackMode)
    : String(readbackMode || DEFAULT_READBACK_MODE);
  const activeGridSafetyValue = fusedActiveGridSafetyCells ?? activeGridSafetyCells;
  const normalizedActiveGridSafetyCells = Number.isFinite(Number(activeGridSafetyValue)) && Number(activeGridSafetyValue) > 0
    ? Math.max(1, Math.round(Number(activeGridSafetyValue)))
    : 'default';
  const normalizedActiveGridDispatchPlanRefreshMode = normalizeMlsMpmActiveGridPlanRefreshMode(
    activeGridDispatchPlanRefreshMode ?? MLS_MPM_ACTIVE_GRID_PLAN_REFRESH_MODE_EVERY_STEP
  );
  return [
    sphSignature,
    mlsSignature,
    gridSpacingM,
    dt,
    gravityMPerS2.join(','),
    cflFactor,
    normalizedReadbackMode,
    internalPressureScale,
    ambientPressurePa,
    typeof helpers.ambientPressureEvidenceSignature === 'function'
      ? helpers.ambientPressureEvidenceSignature(ambientPressureEvidence)
      : 'no-ambient-pressure-evidence',
    JSON.stringify(wallTemperaturesK || {}),
    wallReservoirAuthority?.schema ?? 'no-wall-reservoir-authority',
    wallReservoirAuthority?.model ?? 'legacy-fixed-wall-model',
    wallReservoirAuthority?.exchangeEnabled === false
      ? 'wall-exchange-disabled'
      : 'wall-exchange-enabled',
    ambientTemperatureK ?? 'thermal-default',
    thermalEnvironmentAuthority?.schema ?? 'no-thermal-environment-authority',
    thermalEnvironmentAuthority?.source ?? 'no-thermal-environment-source',
    typeof helpers.physicalLawGroupsSignature === 'function'
      ? helpers.physicalLawGroupsSignature(physicalLawGroups)
      : JSON.stringify(physicalLawGroups || {}),
    typeof helpers.reactionTableSignature === 'function'
      ? helpers.reactionTableSignature()
      : 'no-reaction-table',
    typeof helpers.pressureInterfaceForceSolverSignature === 'function'
      ? helpers.pressureInterfaceForceSolverSignature(pressureInterfaceForceSolver)
      : 'no-pressure-interface-force-solver',
    typeof helpers.pressureInterfaceGasCellFieldImportSignature === 'function'
      ? helpers.pressureInterfaceGasCellFieldImportSignature(pressureInterfaceGasCellFieldImport)
      : 'no-pressure-interface-gas-cell-field-import',
    typeof helpers.residentProductMassSignature === 'function'
      ? helpers.residentProductMassSignature(residentProductMass, {
          publicationRevalidation:
            residentProductMassPublicationRevalidation === true
        })
      : residentProductMassSignature(residentProductMass, {
          publicationRevalidation:
            residentProductMassPublicationRevalidation === true
        }),
    dims.join(','),
    `fuseSeq=${Boolean(fuseNoFullResidentMechanicsSequence) ? 1 : 0}`,
    `activeGrid=${Boolean(fuseNoFullResidentMechanicsActiveGrid || fuseNoFullResidentActiveGrid) ? 1 : 0}`,
    `activeGridPlanRefresh=${normalizedActiveGridDispatchPlanRefreshMode}`,
    `activeGridSafety=${normalizedActiveGridSafetyCells}`,
    `queueFence=${Boolean(measureFusedSequenceQueueFence) ? 1 : 0}`,
    `contactBinMetadataReadback=${Boolean(contactKinematicsParticleBinMetadataReadback) ? 1 : 0}`,
    `reactionBinMetadataReadback=${Boolean(reactionParticleBinMetadataReadback) ? 1 : 0}`
  ].join('|');
}

export function buildMlsMpmResidentStepsSignature({
  stepSignature,
  stepCount = 1,
  retainIntermediateSteps = false,
  compactSummaryMode = MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_EVERY_STEP,
  compactSummaryScope = MLS_MPM_RESIDENT_SUMMARY_SCOPE_FULL,
  residentSourceMode = 'cpu-packed-state',
  schroederSimulation = false,
  reactionActivationPolicy = SCHROEDER_REACTION_ACTIVATION_POLICY_SHADOW,
  contactJacobiIterations = null,
  contactCleanupPassBudget = null,
  contactInnerRounds = null,
  schroederSelectedLevel = 0,
  schroederMinLevel = null,
  schroederMaxLevel = null,
  schroederSpatialArenaCount = null,
  schroederTileCellCount = null,
  schroederEnablePortableSummary = false,
  schroederEnableTwoLevelMechanics = false,
  schroederEnableMechanicsFieldPairV2 = false,
  schroederTwoLevelMechanicsAuthority = 'observation',
  schroederTwoLevelFineSubstepCount = 1,
  schroederSpatialKeyChurnProfile = false,
  schroederPressureInterfaceOwnerScopeDiagnosticReadback = false,
  schroederEnableActiveNodeIndex = false,
  schroederEnableActiveNodeSortedIndex = false,
  schroederWorkerHierarchyConfig = null,
  schroederLawNeighborTraversalPolicyMode = null,
  schroederPhaseVolumeAssignmentOverlayFeedbackStatus = null,
  schroederPhaseVolumeAssignmentOverlayFeedbackRowCount = 0,
  schroederPhaseVolumeAssignmentOverlayFeedbackGeneration = null,
  schroederStateDeltaMergeAdmissionStatus = null,
  schroederStateDeltaMergeAdmissionRowCount = 0,
  schroederPhaseVolumeMigrationAdmissionStatus = null,
  schroederPhaseVolumeMigrationAdmissionRowCount = 0,
  schroederPhaseVolumeSplitMergeAdmissionStatus = null,
  schroederPhaseVolumeSplitMergeAdmissionRowCount = 0,
  schroederParticleStorageMaterializationPolicyEnabled = false,
  schroederParticleStorageAllocatorAdmissionStatus = null,
  schroederParticleStorageAllocationRowCount = 0,
  schroederParticleStorageSlotAssignmentAdmissionStatus = null,
  schroederParticleStorageSlotAssignmentRowCount = 0,
  schroederParticleStorageMaterializationAdmissionStatus = null,
  schroederParticleStorageMaterializationRowCount = 0,
  schroederParticleStorageRequiredCapacity = 0
} = {}) {
  if (!stepSignature) return null;
  return [
    stepSignature,
    normalizeResidentStepCount(stepCount),
    Boolean(retainIntermediateSteps),
    normalizeMlsMpmResidentCompactSummaryMode(compactSummaryMode),
    normalizeMlsMpmResidentSummaryScope(compactSummaryScope),
    residentSourceMode,
    `ss=${Boolean(schroederSimulation) ? 1 : 0}`,
    `reactionActivationPolicy=${normalizeSchroederReactionActivationPolicy(
      reactionActivationPolicy,
      SCHROEDER_REACTION_ACTIVATION_POLICY_SHADOW
    )}`,
    `contactJacobi=${contactJacobiIterations ?? 'preset'}`,
    `contactCleanup=${contactCleanupPassBudget ?? 'preset'}`,
    `contactInnerRounds=${contactInnerRounds ?? 'preset'}`,
    `ssLevel=${Math.round(Number(schroederSelectedLevel) || 0)}`,
    `ssMin=${schroederMinLevel ?? 'default'}`,
    `ssMax=${schroederMaxLevel ?? 'default'}`,
    `ssArenas=${schroederSpatialArenaCount ?? 'default'}`,
    `ssTile=${schroederTileCellCount ?? 'default'}`,
    `ssPortable=${Boolean(schroederEnablePortableSummary) ? 1 : 0}`,
    `ssTwoLevel=${Boolean(schroederEnableTwoLevelMechanics) ? 1 : 0}`,
    `ssMechanicsFieldPairV2=${Boolean(
      schroederEnableMechanicsFieldPairV2
    ) ? 1 : 0}`,
    `ssTwoLevelAuthority=${schroederTwoLevelMechanicsAuthority || 'observation'}`,
    `ssTwoLevelSubsteps=${Math.max(1, Math.round(Number(schroederTwoLevelFineSubstepCount) || 1))}`,
    `ssSpatialKeyChurnProfile=${Boolean(
      schroederSpatialKeyChurnProfile
    ) ? 1 : 0}`,
    `ssOwnerScopeDiagnosticReadback=${Boolean(
      schroederPressureInterfaceOwnerScopeDiagnosticReadback
    ) ? 1 : 0}`,
    `ssIndex=${Boolean(schroederEnableActiveNodeIndex) ? 1 : 0}`,
    `ssSorted=${Boolean(schroederEnableActiveNodeSortedIndex) ? 1 : 0}`,
    `ssWorkerHierarchy=${schroederWorkerHierarchyConfig?.signature || 'none'}`,
    `ssTraversal=${schroederLawNeighborTraversalPolicyMode || 'default'}`,
    `ssPvFeedback=${schroederPhaseVolumeAssignmentOverlayFeedbackStatus || 'none'}`,
    `ssPvFeedbackRows=${Math.max(0, Math.round(Number(
      schroederPhaseVolumeAssignmentOverlayFeedbackRowCount
    ) || 0))}`,
    `ssPvFeedbackGeneration=${schroederPhaseVolumeAssignmentOverlayFeedbackGeneration ?? 'none'}`,
    `ssStateMergeAdmission=${schroederStateDeltaMergeAdmissionStatus || 'none'}`,
    `ssStateMergeAdmissionRows=${Math.max(0, Math.round(Number(
      schroederStateDeltaMergeAdmissionRowCount
    ) || 0))}`,
    `ssPvAdmission=${schroederPhaseVolumeMigrationAdmissionStatus || 'none'}`,
    `ssPvAdmissionRows=${Math.max(0, Math.round(Number(
      schroederPhaseVolumeMigrationAdmissionRowCount
    ) || 0))}`,
    `ssPvSplitMergeAdmission=${schroederPhaseVolumeSplitMergeAdmissionStatus || 'none'}`,
    `ssPvSplitMergeAdmissionRows=${Math.max(0, Math.round(Number(
      schroederPhaseVolumeSplitMergeAdmissionRowCount
    ) || 0))}`,
    `ssParticleStoragePolicy=${Boolean(schroederParticleStorageMaterializationPolicyEnabled) ? 1 : 0}`,
    `ssParticleStorageAllocatorAdmission=${schroederParticleStorageAllocatorAdmissionStatus || 'none'}`,
    `ssParticleStorageAllocationRows=${Math.max(0, Math.round(Number(
      schroederParticleStorageAllocationRowCount
    ) || 0))}`,
    `ssParticleStorageSlotAdmission=${schroederParticleStorageSlotAssignmentAdmissionStatus || 'none'}`,
    `ssParticleStorageSlotRows=${Math.max(0, Math.round(Number(
      schroederParticleStorageSlotAssignmentRowCount
    ) || 0))}`,
    `ssParticleStorageMaterializationAdmission=${schroederParticleStorageMaterializationAdmissionStatus || 'none'}`,
    `ssParticleStorageMaterializationRows=${Math.max(0, Math.round(Number(
      schroederParticleStorageMaterializationRowCount
    ) || 0))}`,
    `ssParticleStorageRequiredCapacity=${Math.max(0, Math.round(Number(
      schroederParticleStorageRequiredCapacity
    ) || 0))}`
  ].join('|');
}

export function residentContinuationBuffersFromExecution(
  execution = null,
  { schroederPhaseVolumeAssignmentOverlayFeedback = null } = {}
) {
  const activeGridPlanBuffers = (hint = null) => [
    hint?.dispatchArgsBuffer,
    hint?.metadataBuffer
  ].filter(Boolean);
  const residentProductMassBuffers = (handle = null) => [
    handle?.productEventBuffer
  ].filter(Boolean);
  const residentProductMassBuffersFromStep = (step = null) => [
    ...residentProductMassBuffers(step?.residentProductMass),
    ...residentProductMassBuffers(step?.emittedResidentProductMass),
    ...residentProductMassBuffers(step?.inputResidentProductMass),
    ...residentProductMassBuffers(step?.nextParticleUploads?.residentProductMass),
    ...residentProductMassBuffers(step?.reactionStep?.residentProductMass),
    ...residentProductMassBuffers(step?.reactionStep?.result?.residentProductMass)
  ];
  const schroederGasCellImportBuffersFromStep = (step = null) => {
    const importDescriptor = step?.schroederFarAggregateGasCellImport?.result
      || step?.schroederFarAggregateGasCellImport
      || null;
    return [
      importDescriptor?.gasPressureCellsBuffer,
      importDescriptor?.pressureInterfaceGasPressureCellsBuffer,
      importDescriptor?.retainedGasPressureCellsBuffer,
      step?.schroederPressureInterfaceGasCellFieldImportPromotion
        ?.pressureInterfaceGasCellFieldImport
        ?.gasPressureCellsBuffer
    ].filter(Boolean);
  };
  return [
    execution?.nextParticleUploads?.sphParticleUpload?.stateBuffer,
    execution?.nextParticleUploads?.sphParticleUpload?.thermoBuffer,
    execution?.nextParticleUploads?.sphParticleUpload?.identityBuffer,
    execution?.nextParticleUploads?.sphParticleUpload?.dispersedMediumOpticsBuffer,
    execution?.nextParticleUploads?.sphParticleUpload?.materialPropertyBankWarmInputBuffer,
    execution?.nextParticleUploads?.sphParticleUpload?.materialPropertyBankParticleSizeBuffer,
    execution?.nextParticleUploads?.mlsMpmParticleUpload?.mechanicsBuffer,
    execution?.nextParticleUploads?.mlsMpmParticleUpload?.materialPropertyBankWarmInputBuffer,
    execution?.nextParticleUploads?.mlsMpmParticleUpload?.materialPropertyBankParticleSizeBuffer,
    ...residentProductMassBuffers(execution?.nextParticleUploads?.residentProductMass),
    ...residentProductMassBuffers(execution?.nextResidentProductMass),
    ...activeGridPlanBuffers(execution?.nextParticleUploads?.activeGridDispatchPlanHint),
    ...activeGridPlanBuffers(execution?.nextSphParticleState?.residentActiveGridDispatchPlanHint),
    execution?.finalStep?.nextParticleUploads?.sphParticleUpload?.stateBuffer,
    execution?.finalStep?.nextParticleUploads?.sphParticleUpload?.thermoBuffer,
    execution?.finalStep?.nextParticleUploads?.sphParticleUpload?.identityBuffer,
    execution?.finalStep?.nextParticleUploads?.sphParticleUpload?.dispersedMediumOpticsBuffer,
    execution?.finalStep?.nextParticleUploads?.sphParticleUpload?.materialPropertyBankWarmInputBuffer,
    execution?.finalStep?.nextParticleUploads?.sphParticleUpload?.materialPropertyBankParticleSizeBuffer,
    execution?.finalStep?.nextParticleUploads?.mlsMpmParticleUpload?.mechanicsBuffer,
    execution?.finalStep?.nextParticleUploads?.mlsMpmParticleUpload?.materialPropertyBankWarmInputBuffer,
    execution?.finalStep?.nextParticleUploads?.mlsMpmParticleUpload?.materialPropertyBankParticleSizeBuffer,
    ...residentProductMassBuffersFromStep(execution?.finalStep),
    ...(execution?.retainedSteps || []).flatMap((step) => residentProductMassBuffersFromStep(step)),
    ...schroederGasCellImportBuffersFromStep(execution?.finalStep),
    ...(execution?.retainedSteps || []).flatMap((step) => schroederGasCellImportBuffersFromStep(step)),
    schroederPhaseVolumeAssignmentOverlayFeedback?.phaseVolumeAssignmentOverlay?.levelUpdateBuffer,
    execution?.schroederPhaseVolumeNextTickAssignmentOverlay?.levelUpdateBuffer,
    execution?.finalStep?.schroederPhaseVolumeNextTickAssignmentOverlay?.levelUpdateBuffer,
    execution?.schroederPhaseVolumeAssignmentOverlayFeedback
      ?.phaseVolumeAssignmentOverlay
      ?.levelUpdateBuffer,
    execution?.finalStep
      ?.schroederPhaseVolumeAssignmentOverlayFeedback
      ?.phaseVolumeAssignmentOverlay
      ?.levelUpdateBuffer,
    ...activeGridPlanBuffers(execution?.finalStep?.nextParticleUploads?.activeGridDispatchPlanHint),
    ...activeGridPlanBuffers(execution?.finalStep?.residentActiveGridDispatchPlanHint)
  ].filter(Boolean);
}

export function schroederRenderProxyNativeExecutorSignature({
  drawSource = null,
  backendSelection = null,
  localResolver = null,
  bridge = null,
  residentExecutionGeneration = null,
  residentStepsSignature = null,
  residentStepSignature = null
} = {}) {
  const resolvedDrawSource = drawSource?.schroederRenderProxyDrawSource || drawSource || null;
  const selection = backendSelection?.schroederRenderProxyBackendSelection || backendSelection || null;
  const drawBatches = Array.isArray(resolvedDrawSource?.drawBatches)
    ? resolvedDrawSource.drawBatches
    : [];
  const retainedRefs = Array.isArray(localResolver?.retainedBufferRefs)
    ? localResolver.retainedBufferRefs
    : [];
  const retainedBufferResolver = localResolver?.retainedBufferResolver || null;
  const retainedRefSignature = retainedRefs.map((ref) => {
    const entry = retainedBufferResolver instanceof Map
      ? retainedBufferResolver.get(ref)
      : retainedBufferResolver?.[ref];
    return [
      ref,
      entry?.rowCount ?? '',
      entry?.strideFloats ?? '',
      entry?.byteLength ?? ''
    ].join(':');
  }).join(',');
  const drawBatchSignature = drawBatches.map((batch) => [
    batch?.proxyClass ?? '',
    batch?.proxyRole ?? '',
    batch?.proxyCount ?? '',
    batch?.nativeGridSpacingM ?? '',
    batch?.sourceRef?.retainedBufferRef ?? '',
    batch?.sourceRef?.rowCount ?? '',
    batch?.sourceRef?.strideFloats ?? '',
    batch?.sourceRef?.byteLength ?? ''
  ].join(':')).join('|');
  return [
    bridge?.rendererBridge ?? '',
    bridge?.format ?? '',
    residentExecutionGeneration ?? '',
    residentStepsSignature ?? '',
    residentStepSignature ?? '',
    resolvedDrawSource?.status ?? '',
    resolvedDrawSource?.drawBatchCount ?? 0,
    resolvedDrawSource?.drawableProxyCount ?? 0,
    resolvedDrawSource?.nativeGridSpacingM ?? '',
    selection?.status ?? '',
    selection?.selectedBackend ?? '',
    selection?.nativeSubmitReady === true ? 'submit-ready' : 'submit-blocked',
    localResolver?.status ?? '',
    retainedRefSignature,
    drawBatchSignature
  ].join('||');
}

export function buildResidentSurfaceDrawUnavailableRecord(reason, {
  renderFieldExecution = null,
  surfaceVerticesExecution = null,
  overlayPolicy = null,
  readbackMode = DEFAULT_READBACK_MODE
} = {}) {
  return {
    schema: 'peercompute.ulg.sph-resident-surface-draw.v0',
    status: 'resident-surface-draw-unavailable',
    reason,
    overlayPolicy,
    overlayPolicyStatus: overlayPolicy?.status ?? null,
    overlayPolicyMode: overlayPolicy?.mode ?? null,
    sourceRenderFieldSchema: renderFieldExecution?.schema ?? null,
    sourceSurfaceVertexSchema: surfaceVerticesExecution?.schema ?? null,
    surfaceDrawSchema: null,
    surfaceCount: renderFieldExecution?.surfaceCount ?? surfaceVerticesExecution?.surfaceCount ?? 0,
    activeSurfaceCount: 0,
    vertexCount: 0,
    triangleCount: 0,
    sourceVertexRowCount: 0,
    drawRowsBufferRetained: false,
    drawRowsBufferByteLength: 0,
    drawIndirectRowsBufferRetained: false,
    drawIndirectRowsBufferByteLength: 0,
    drawAggregateIndirectRowsBufferRetained: false,
    drawAggregateIndirectRowsBufferByteLength: 0,
    compactedVertexRowsBufferRetained: false,
    compactedVertexRowsBufferByteLength: 0,
    readbackMode,
    surfaceDrawReadback: false,
    surfaceDrawSummaryReadback: false,
    surfaceDrawSummaryReadbackByteLength: 0,
    fullSurfaceDrawReadback: false,
    compactionMode: null,
    renderFieldBufferMode: 'not-retained',
    surfaceDrawInputBuffersReleased: false,
    visibleRendererBridge: 'pending-three-webgpu-binding',
    visibleRenderSource: 'three-marching-cubes-fallback',
    renderBridgeSchema: null,
    renderBridgeStatus: null,
    renderBridgeReason: null,
    renderBridgeFrameCount: 0,
    renderBridgeLastRenderStatus: null,
    renderBridgeDrawOrderingPolicy: null,
    renderBridgeDrawOrderCount: 0,
    renderBridgeDrawOrderSurfaceIndices: [],
    renderBridgeDrawOrderIndirectOffsets: [],
    renderBridgeDepthPolicy: null,
    renderBridgeDepthAttachmentFormat: null,
    renderBridgeDepthAttachmentReady: false,
    renderBridgeTransparencyCompositeMode: null,
    renderBridgeOitAccumFormat: null,
    renderBridgeOitRevealFormat: null,
    renderBridgeOitTargetsReady: false,
    renderBridgeLastOpaqueDrawCount: 0,
    renderBridgeLastTransparentDrawCount: 0,
    renderBridgeOpticalRenderSource: null,
    renderBridgeOpticalRecordCount: 0,
    renderBridgeOpticalRecordStrideFloats: 0,
    renderBridgeOpticalSpectralSampleCount: 0,
    renderBridgeOpticalSpectralSampleStrideFloats: 0,
    renderBridgeTemporalSwapPolicy: null,
    renderBridgeRetainedPreviousOverlay: false,
    scientificValidation: false,
    sphValidation: false,
    surfaceExtractionValidation: false,
    fullPhysicsValidation: false
  };
}

export function recordOptInSphCadenceTimelineEvent(
  events,
  kind,
  status,
  timestampMs,
  extra = {}
) {
  if (!Array.isArray(events) || events.length >= 10_000) return;
  const event = {
    kind: kind ?? null,
    status: status ?? null,
    timestampMs: Number(timestampMs)
  };
  for (const field of [
    'stage',
    'currentStage',
    'scheduleId',
    'laneId',
    'stateKey',
    'stepCount',
    'requestedStepCount',
    'completedStepCount',
    'surfaceCount',
    'totalFieldCells',
    'maxFieldCellCount',
    'nativeMarchingCubesSurfaceTableBudgetStatus',
    'nativeMarchingCubesSurfaceTableMaxResolution',
    'surfaceIndex',
    'surfaceKey',
    'pendingSurfaceCount',
    'submittedSurfaceCount',
    'submitCount',
    'yieldForPresentation',
    'final',
    'candidateGeneration',
    'requestToken'
  ]) {
    const value = extra?.[field];
    if (
      value == null
      || typeof value === 'string'
      || typeof value === 'number'
      || typeof value === 'boolean'
    ) {
      event[field] = value ?? null;
    }
  }
  events.push(event);
}

export function resolveWorkerOffscreenResidentStageChainAutoSource({
  sourceExecution = null,
  mlsMpmResidentSteps = null,
  mlsMpmResidentStep = null,
  baseSphState = null,
  baseMlsState = null
} = {}) {
  const latestSphState = sourceExecution?.nextSphParticleState
    || sourceExecution?.finalStep?.nextSphParticleState
    || sourceExecution?.nextParticleState
    || mlsMpmResidentSteps?.nextSphParticleState
    || mlsMpmResidentStep?.nextSphParticleState
    || null;
  const latestMlsState = sourceExecution?.nextMlsMpmParticleState
    || sourceExecution?.finalStep?.nextMlsMpmParticleState
    || sourceExecution?.nextMlsMpmParticleState
    || mlsMpmResidentSteps?.nextMlsMpmParticleState
    || mlsMpmResidentStep?.nextMlsMpmParticleState
    || null;
  const latestResidentOutputCpuStateStale = Boolean(
    latestSphState?.cpuStateStale || latestMlsState?.cpuStateStale
  );
  const useLatestResidentOutput = Boolean(
    latestSphState?.state
    && latestSphState?.thermo
    && latestMlsState?.mechanics
    && !latestResidentOutputCpuStateStale
  );
  const sourceSphState = useLatestResidentOutput ? latestSphState : baseSphState;
  const sourceMlsState = useLatestResidentOutput ? latestMlsState : baseMlsState;
  const sourceMode = useLatestResidentOutput
    ? 'latest-resident-output-cloneable-state'
    : (latestResidentOutputCpuStateStale
      ? 'scene-cpu-state-fallback-after-no-full-resident-output'
      : 'scene-cpu-state');
  const sphSignature = sphGpuParticleSignature(sourceSphState);
  const mlsSignature = mlsMpmGpuParticleSignature(sourceMlsState);
  return {
    sphParticleState: sourceSphState,
    mlsMpmParticleState: sourceMlsState,
    sphSignature,
    mlsSignature,
    sourceSignature: sphSignature && mlsSignature
      ? `${sphSignature}|${mlsSignature}`
      : null,
    sourceMode,
    sourceStep: sourceSphState?.step ?? sourceMlsState?.step ?? null,
    sourceTime: sourceSphState?.time ?? sourceMlsState?.time ?? null,
    sourceCpuStateStale: Boolean(sourceSphState?.cpuStateStale || sourceMlsState?.cpuStateStale),
    latestResidentOutputCpuStateStale,
    latestResidentOutputAvailable: Boolean(latestSphState && latestMlsState),
    latestResidentOutputUsed: useLatestResidentOutput
  };
}

export function workerLaneFallbackError(reason, detail = null) {
  const error = new Error(
    `worker-owned resident lane unavailable: ${reason}${detail ? ` (${detail})` : ''}`
  );
  error.workerLaneFallbackReason = reason;
  error.workerLaneFallbackDetail = detail ?? null;
  return error;
}

export function resolveWorkerLaneRouteAdmission({
  mountPolicy = null,
  policyAdmission = null,
  bridge = null,
  bridgeFailure = null,
  computeManager: laneComputeManager = null,
  residentStateManager: laneStateManager = null,
  requireManagers = true,
  resolvePolicyAdmissionFn
} = {}) {
  const resolvedPolicyAdmission = policyAdmission
    || (typeof resolvePolicyAdmissionFn === 'function'
      ? resolvePolicyAdmissionFn(mountPolicy)
      : { requested: false, eligible: false, reason: 'policy-unavailable', detail: null });
  if (!resolvedPolicyAdmission.eligible) return resolvedPolicyAdmission;
  if (!bridge || bridge.disposed || !bridge.worker || bridgeFailure) {
    return {
      requested: true,
      eligible: false,
      reason: 'worker-lane-bridge-unavailable',
      detail: bridgeFailure
        ? (String(bridgeFailure.reason || '').startsWith(bridgeFailure.status)
          ? bridgeFailure.reason
          : `${bridgeFailure.status}: ${bridgeFailure.reason}`)
        : (bridge?.status?.status ?? 'worker offscreen presentation bridge was not created')
    };
  }
  if (requireManagers) {
    for (const method of [
      'acquireGpuResidentLaneLease',
      'completeGpuResidentLaneLease',
      'rejectGpuResidentLaneLease',
      'commitDelta'
    ]) {
      if (typeof laneComputeManager?.[method] !== 'function') {
        return {
          requested: true,
          eligible: false,
          reason: 'worker-lane-compute-manager-authority-unavailable',
          detail: `resident ComputeManager lacks ${method}()`
        };
      }
    }
    if (!laneStateManager) {
      return {
        requested: true,
        eligible: false,
        reason: 'worker-lane-state-manager-authority-unavailable',
        detail: 'resident StateManager is required for worker schedule commits'
      };
    }
  }
  return { requested: true, eligible: true, reason: null, detail: null };
}

export function workerLaneSeedLineageFromUpload(sphParticleUpload = null) {
  const words = {};
  const missing = [];
  for (const field of [
    'storageGeneration',
    'physicsTick',
    'physicsSubstep',
    'positionEpoch',
    'topologyEpoch',
    'chartEpoch',
    'levelEpoch',
    'supportEpoch'
  ]) {
    const value = Number(sphParticleUpload?.[field]);
    if (Number.isSafeInteger(value) && value >= 0) {
      words[field] = value;
    } else {
      missing.push(field);
    }
  }
  return { words, missing };
}

export function workerLaneFailClosedReasonFromStatus(status = null) {
  if (status?.residentScheduleError?.reason) {
    return String(status.residentScheduleError.reason);
  }
  const match = String(status?.errorMessage || '').match(
    /failed closed: ([a-z0-9-]+)/i
  );
  if (match) return match[1];
  return String(status?.status || 'worker-lane-terminal-status-missing');
}

export function createWorkerLaneSpatialKeyChurnCumulativeTotals() {
  return {
    schema:
      'peercompute.ulg.sph-scene-worker-spatial-key-churn-cumulative.v0',
    diagnosticOnly: true,
    authorityBearing: false,
    committedScheduleCount: 0,
    requestedScheduleCount: 0,
    completeScheduleCount: 0,
    rejectedScheduleCount: 0,
    notApplicableScheduleCount: 0,
    notRequestedScheduleCount: 0,
    expectedRecordCount: 0,
    decodedRecordCount: 0,
    observedRecordCount: 0,
    visitedParticleCount: 0,
    priorActiveParticleCount: 0,
    successorActiveParticleCount: 0,
    comparedActiveParticleCount: 0,
    activatedParticleCount: 0,
    deactivatedParticleCount: 0,
    movedParticleCount: 0,
    spatialKeyChangedParticleCount: 0,
    spatialKeyUnchangedParticleCount: 0,
    cellXChangedParticleCount: 0,
    cellYChangedParticleCount: 0,
    cellZChangedParticleCount: 0,
    invalidPriorParticleCount: 0,
    invalidSuccessorParticleCount: 0,
    dormantParticleCount: 0,
    zeroSpatialKeyChangeRecordCount: 0,
    nonzeroSpatialKeyChangeRecordCount: 0,
    mapAsyncCount: 0,
    readbackByteLength: 0,
    additionalQueueSubmissionCount: 0,
    additionalHostQueueFenceCount: 0,
    maxAbsCellDelta: [0, 0, 0],
    sampleTotalsValid: true,
    counterSaturated: false,
    firstScheduleId: null,
    lastScheduleId: null,
    lastStatus: null,
    lastReason: null
  };
}

export function addWorkerLaneSpatialKeyChurnCounter(totals, field, value) {
  const increment = Number(value);
  if (
    !Number.isSafeInteger(increment)
    || increment < 0
    || !Number.isSafeInteger(totals[field])
    || totals[field] < 0
  ) {
    totals.sampleTotalsValid = false;
    return;
  }
  if (totals[field] > Number.MAX_SAFE_INTEGER - increment) {
    totals[field] = Number.MAX_SAFE_INTEGER;
    totals.counterSaturated = true;
    totals.sampleTotalsValid = false;
    return;
  }
  totals[field] += increment;
}

export function commitWorkerLaneSpatialKeyChurnCumulativeTotals({
  totals,
  observation = null,
  requested = false,
  scheduleId = null,
  laneId = null,
  stateKey = null,
  authorityStatus = null,
  terminalFenceSatisfied = false,
  terminalFenceAuthorityAdmissionReady = false
} = {}) {
  if (!totals) return;
  addWorkerLaneSpatialKeyChurnCounter(
    totals,
    'committedScheduleCount',
    1
  );
  if (totals.firstScheduleId == null) totals.firstScheduleId = scheduleId;
  const observationRequested = requested === true;
  addWorkerLaneSpatialKeyChurnCounter(
    totals,
    observationRequested
      ? 'requestedScheduleCount'
      : 'notRequestedScheduleCount',
    1
  );
  const identityAdmitted = Boolean(
    authorityStatus === 'state-manager-committed-worker-schedule'
    && terminalFenceSatisfied === true
    && terminalFenceAuthorityAdmissionReady === true
    && observation
    && observation.scheduleId === scheduleId
    && observation.laneId === laneId
    && observation.stateKey === stateKey
    && observation.requested === observationRequested
  );
  const admittedObservation = identityAdmitted ? observation : null;
  const status = admittedObservation?.status ?? (
    observationRequested
      ? 'spatial-key-churn-observation-rejected-unadmitted'
      : 'spatial-key-churn-observation-not-requested'
  );
  const expectedRecordCount = Number(admittedObservation?.expectedRecordCount);
  const decodedRecordCount = Number(admittedObservation?.decodedRecordCount);
  const observedRecordCount = Number(admittedObservation?.observedRecordCount);
  const recordCountsComplete = Boolean(
    Number.isSafeInteger(expectedRecordCount)
    && expectedRecordCount >= 0
    && Number.isSafeInteger(decodedRecordCount)
    && decodedRecordCount === expectedRecordCount
    && Number.isSafeInteger(observedRecordCount)
    && observedRecordCount === expectedRecordCount
  );
  if (
    observationRequested
    && admittedObservation?.applicable === true
    && admittedObservation?.ready === true
    && status === 'spatial-key-churn-observation-ready'
    && recordCountsComplete
  ) {
    addWorkerLaneSpatialKeyChurnCounter(
      totals,
      'completeScheduleCount',
      1
    );
  } else if (
    observationRequested
    && status === 'spatial-key-churn-observation-not-applicable'
    && admittedObservation?.applicable === false
    && admittedObservation?.ready === true
  ) {
    addWorkerLaneSpatialKeyChurnCounter(
      totals,
      'notApplicableScheduleCount',
      1
    );
  } else if (observationRequested) {
    addWorkerLaneSpatialKeyChurnCounter(
      totals,
      'rejectedScheduleCount',
      1
    );
  }
  for (const field of [
    'expectedRecordCount',
    'decodedRecordCount',
    'observedRecordCount'
  ]) {
    addWorkerLaneSpatialKeyChurnCounter(
      totals,
      field,
      admittedObservation?.[field] ?? 0
    );
  }
  for (const field of [
    'mapAsyncCount',
    'readbackByteLength',
    'additionalQueueSubmissionCount',
    'additionalHostQueueFenceCount'
  ]) {
    addWorkerLaneSpatialKeyChurnCounter(
      totals,
      field,
      admittedObservation?.diagnosticCost?.[field] ?? 0
    );
  }
  const scheduleTotals = (
    admittedObservation?.ready === true
    && admittedObservation?.applicable === true
    && status === 'spatial-key-churn-observation-ready'
    && recordCountsComplete
    && admittedObservation?.scheduleTotals
  ) || null;
  if (scheduleTotals) {
    for (const field of [
      'visitedParticleCount',
      'priorActiveParticleCount',
      'successorActiveParticleCount',
      'comparedActiveParticleCount',
      'activatedParticleCount',
      'deactivatedParticleCount',
      'movedParticleCount',
      'spatialKeyChangedParticleCount',
      'spatialKeyUnchangedParticleCount',
      'cellXChangedParticleCount',
      'cellYChangedParticleCount',
      'cellZChangedParticleCount',
      'invalidPriorParticleCount',
      'invalidSuccessorParticleCount',
      'dormantParticleCount',
      'zeroSpatialKeyChangeRecordCount',
      'nonzeroSpatialKeyChangeRecordCount'
    ]) {
      addWorkerLaneSpatialKeyChurnCounter(
        totals,
        field,
        scheduleTotals[field] ?? 0
      );
    }
    for (let axis = 0; axis < 3; axis += 1) {
      const axisDelta = Number(scheduleTotals.maxAbsCellDelta?.[axis]);
      if (Number.isSafeInteger(axisDelta) && axisDelta >= 0) {
        totals.maxAbsCellDelta[axis] = Math.max(
          totals.maxAbsCellDelta[axis],
          axisDelta
        );
      }
    }
  }
  totals.lastScheduleId = scheduleId;
  totals.lastStatus = status;
  totals.lastReason = admittedObservation?.reason ?? (
    identityAdmitted ? null : 'diagnostic-receipt-or-authority-identity-mismatch'
  );
}

export function workerLaneSpatialKeyChurnCumulativeSnapshot(totals) {
  if (!totals) return null;
  const compared = totals.comparedActiveParticleCount;
  const observedRecords = totals.observedRecordCount;
  const coverageComplete = Boolean(
    totals.sampleTotalsValid === true
    && totals.counterSaturated !== true
    && totals.requestedScheduleCount > 0
    && totals.rejectedScheduleCount === 0
    && totals.requestedScheduleCount
      === totals.completeScheduleCount + totals.notApplicableScheduleCount
  );
  const sampleCoverageComplete = Boolean(
    coverageComplete
    && totals.completeScheduleCount > 0
    && observedRecords > 0
  );
  return {
    ...totals,
    maxAbsCellDelta: [...totals.maxAbsCellDelta],
    coverageComplete,
    sampleCoverageComplete,
    derived: sampleCoverageComplete ? {
      spatialKeyChangeRatio: compared > 0
        ? totals.spatialKeyChangedParticleCount / compared
        : 0,
      zeroSpatialKeyChangeRecordRatio: observedRecords > 0
        ? totals.zeroSpatialKeyChangeRecordCount / observedRecords
        : 0
    } : null
  };
}

export function buildCompactWorkerOffscreenResidentStageStatus(status = null) {
  return {
    status: status?.status ?? null,
    stageId: status?.stageId ?? null,
    reason: status?.reason ?? null,
    summaryStatus: status?.residentStageSummary?.status ?? null,
    summaryBackend: status?.residentStageSummary?.backend ?? null,
    summaryWebGpuStatus:
      status?.residentStageSummary?.workerWebGpuStatus
      ?? status?.residentStageSummary?.webgpuStatus?.status
      ?? null,
    workerRetainedContinuationInputStatus:
      status?.residentStageSummary?.workerRetainedContinuationInputStatus ?? null,
    workerRetainedThermoInputStatus:
      status?.residentStageSummary?.workerRetainedThermoInputStatus ?? null,
    gpuFenceStatus: status?.residentStageGpuFence?.status ?? null,
    gpuFenceSatisfied: status?.residentStageGpuFence?.fenceSatisfied ?? null,
    queueCompletionStatus: status?.residentStageGpuFence?.queueCompletionStatus ?? null,
    queueCompletionMethod: status?.residentStageGpuFence?.queueCompletionMethod ?? null,
    sameWorkerGpuHandoff: status?.residentStageGpuFence?.sameWorkerGpuHandoff ?? null,
    retainedBufferRefCount: Array.isArray(status?.residentStageRetainedBufferRefs)
      ? status.residentStageRetainedBufferRefs.length
      : null,
    errorName: status?.errorName ?? null,
    errorMessage: status?.errorMessage ?? null
  };
}

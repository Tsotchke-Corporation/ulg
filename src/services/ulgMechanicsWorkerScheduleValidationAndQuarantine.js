import {
  ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA
} from '../../ulg-gpu-abi/src/index.js';
import {
  SPH_GPU_PARTICLE_IDENTITY_UINTS,
  SPH_GPU_PARTICLE_STATE_FLOATS,
  SPH_GPU_PARTICLE_THERMO_FLOATS,
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA
} from '../runtime/sph/sphGpuBuffers.js';
import {
  webGpuBufferDevice
} from '../runtime/sph/sphGpuDeviceIdentity.js';
import {
  SPH_REACTION_MOTION_ENVELOPE_MAX_EXACT_COUNT
} from '../runtime/sph/sphReactionMotionEnvelope.js';
import {
  isExactWorkerTier0PresentationQosBoundaryProof
} from '../runtime/sph/sphWorkerPresentationQos.js';
import {
  canReleaseSchroederSpatialEpochGenerationQueueOrderedAfterFinalConsumer,
  releaseSchroederSpatialEpochGenerationAfterQueue,
  releaseSchroederSpatialEpochGenerationQueueOrderedAfterFinalConsumer
} from '../runtime/sph/schroederSpatialEpochGpu.js';
import {
  ULG_SPH_PHASE_CARRIER_PLAN_V2_SCHEMA,
  WORKER_GPU_BUFFER_USAGE,
  normalizeString,
  phaseCarrierPlansEqual
} from './ulgMechanicsWorkerTransportAndSnapshotHelpers.js';

export const WORKER_NO_FULL_READBACK_MODE = 'no-full-readback';
export const WORKER_SCHROEDER_SPATIAL_EPOCH_STAGE_ID = 'schroederSpatialEpoch';
export const WORKER_SCHROEDER_SAME_LEVEL_MECHANICS_STAGE_ID =
  'schroederSameLevelMechanics';
export const WORKER_RESIDENT_SCHEDULE_ERROR_SCHEMA_DEFAULT =
  'peercompute.ulg.worker-resident-schedule-error.v0';
export const WORKER_SCHEDULE_LAW_ACTIVATION_RECEIPT_SCHEMA_DEFAULT =
  'peercompute.ulg.worker-schedule-law-activation-receipt.v1';
export const WORKER_TIER0_TOPOLOGY_ATTESTATION_SCHEMA_DEFAULT =
  'peercompute.ulg.worker-tier0-topology-attestation.v0';
export const WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_REPLACEMENT_SCHEMA =
  'peercompute.ulg.sph-fresh-dispersed-medium-optics-replacement.v0';
export const WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_INCOMPLETE_ERROR_CODE =
  'ERR_SPH_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_INCOMPLETE';
export const WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_QUARANTINE_SCHEMA_DEFAULT =
  'peercompute.ulg.worker-fresh-dispersed-medium-optics-commit-quarantine.v0';
export const WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_INCOMPLETE_REASON_DEFAULT =
  'fresh-dispersed-medium-optics-commit-retirement-incomplete';
export const WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_REJECTION_QUARANTINE_SCHEMA_DEFAULT =
  'peercompute.ulg.worker-fresh-dispersed-medium-optics-rejection-quarantine.v0';
export const WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_REJECTION_INCOMPLETE_REASON_DEFAULT =
  'fresh-dispersed-medium-optics-rejection-incomplete';

export const SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS = Object.freeze([
  'storageGeneration',
  'physicsTick',
  'physicsSubstep',
  'positionEpoch',
  'topologyEpoch',
  'chartEpoch',
  'levelEpoch',
  'supportEpoch'
]);

export const SCHROEDER_EPOCH_ADVANCING_IDENTITY_WORD_FIELDS = Object.freeze([
  'physicsTick',
  'positionEpoch'
]);

export const WORKER_RESIDENT_SCHEDULE_PRIVATE_STAGE_RESULT_SCHEMA =
  'peercompute.ulg.worker-resident-schedule-private-stage-result.v0';

export const WORKER_RESIDENT_SCHEDULE_PRIVATE_RETURN_STAGE_IDS = Object.freeze(
  new Set([
    WORKER_SCHROEDER_SPATIAL_EPOCH_STAGE_ID,
    WORKER_SCHROEDER_SAME_LEVEL_MECHANICS_STAGE_ID
  ])
);

export function workerResidentScheduleNowMs() {
  return typeof globalThis.performance?.now === 'function'
    ? globalThis.performance.now()
    : Date.now();
}

export function poisonWorkerResidentScheduleLane(record, detail = null) {
  if (!record || typeof record !== 'object') return null;
  const poison = Object.freeze({
    schema: 'peercompute.ulg.worker-resident-schedule-lane-poison.v0',
    status: 'worker-resident-schedule-lane-poisoned',
    reason: detail?.reason || 'resident-schedule-terminal-authority-failed',
    scheduleId: detail?.scheduleId ?? null,
    stepOrdinal: detail?.stepOrdinal ?? null,
    terminalGpuFence: detail?.terminalGpuFence
      ? structuredClone(detail.terminalGpuFence)
      : null
  });
  record.residentSchedulePoison = poison;
  return poison;
}

export function workerResidentScheduleError(reason, detail = null, {
  scheduleId = null,
  stepOrdinal = null,
  stageId = null,
  laneState = null,
  errorSchema = WORKER_RESIDENT_SCHEDULE_ERROR_SCHEMA_DEFAULT
} = {}) {
  const message = `Worker resident schedule failed closed: ${reason}${
    detail ? ` (${detail})` : ''
  }`;
  const error = new Error(message);
  error.code = `ERR_ULG_WORKER_RESIDENT_SCHEDULE_${
    reason.replace(/-/g, '_').toUpperCase()
  }`;
  error.reason = reason;
  error.residentScheduleError = {
    schema: errorSchema,
    scheduleId,
    stepOrdinal,
    stageId,
    reason,
    message,
    laneState
  };
  return error;
}

export function privateWorkerResidentScheduleStageRefDescriptors(
  stageId,
  rawResult = null
) {
  if (stageId === WORKER_SCHROEDER_SPATIAL_EPOCH_STAGE_ID) {
    return [
      [
        rawResult?.directoryBufferRef,
        'epochGeneration.execution.directoryBuffer'
      ],
      [
        rawResult?.sourceBufferRef,
        'epochGeneration.execution.sourceBuffer'
      ],
      [
        rawResult?.levelAssignmentBufferRef,
        'levelAssignment.assignmentBuffer'
      ]
    ];
  }
  if (stageId === WORKER_SCHROEDER_SAME_LEVEL_MECHANICS_STAGE_ID) {
    return [
      [
        rawResult?.postStep?.stateBufferRef,
        'nextParticleUploads.sphParticleUpload.stateBuffer'
      ],
      [
        rawResult?.postStep?.thermoBufferRef,
        'nextParticleUploads.sphParticleUpload.thermoBuffer'
      ],
      [
        rawResult?.postStep?.identityBufferRef,
        'nextParticleUploads.sphParticleUpload.identityBuffer'
      ],
      [
        rawResult?.postStep?.mechanicsBufferRef,
        'nextParticleUploads.mlsMpmParticleUpload.mechanicsBuffer'
      ]
    ];
  }
  return [];
}

export function privateWorkerResidentScheduleStageResult({
  stageId,
  rawResult,
  record,
  payload,
  callLaneKey,
  activeSchedule,
  workerQueueFence
} = {}) {
  const laneId = normalizeString(
    payload?.lease?.laneId ?? payload?.lane?.laneId,
    null
  );
  const stateKey = normalizeString(
    payload?.lease?.stateKey ?? payload?.lane?.stateKey,
    null
  );
  if (
    !activeSchedule
    || activeSchedule.laneKey !== callLaneKey
    || record?.key !== callLaneKey
    || !WORKER_RESIDENT_SCHEDULE_PRIVATE_RETURN_STAGE_IDS.has(stageId)
  ) {
    throw workerResidentScheduleError(
      'schedule-private-stage-authority-invalid',
      `${stageId || 'unknown-stage'} is not owned by the active worker schedule lane`,
      {
        scheduleId: activeSchedule?.scheduleId ?? null,
        stageId
      }
    );
  }
  const retainedBufferRefs = [];
  for (const [descriptor, expectedPath] of
    privateWorkerResidentScheduleStageRefDescriptors(stageId, rawResult)) {
    if (
      descriptor?.schema
        !== 'peercompute.ulg.worker-retained-buffer-ref.v0'
      || descriptor.stageId !== stageId
      || descriptor.path !== expectedPath
      || normalizeString(descriptor.ref, null) == null
      || record.retainedBuffers.has(descriptor.ref) !== true
    ) {
      throw workerResidentScheduleError(
        'schedule-private-stage-retained-ref-invalid',
        `${stageId} did not retain its exact ${expectedPath} descriptor`,
        {
          scheduleId: activeSchedule.scheduleId,
          stageId
        }
      );
    }
    retainedBufferRefs.push(descriptor.ref);
  }
  const exactRetainedBufferRefs = [...new Set(retainedBufferRefs)];
  const privateStageReceipt = Object.freeze({
    schema: WORKER_RESIDENT_SCHEDULE_PRIVATE_STAGE_RESULT_SCHEMA,
    status: 'worker-resident-schedule-private-stage-result-ready',
    stageId,
    scheduleId: activeSchedule.scheduleId,
    laneId,
    stateKey,
    cloneableResultReturned: false,
    copyBudgetComputed: false,
    gasPressureTransportGraphInspected: false,
    retainedRefEnumeration: 'canonical-stage-descriptors',
    retainedBufferRefCount: exactRetainedBufferRefs.length,
    retainedBufferRegistryEntryCount: record.retainedBuffers.size
  });
  const commonValue = {
    schema: rawResult?.schema ?? null,
    status: rawResult?.status ?? null,
    backend: rawResult?.backend ?? null,
    readbackMode: rawResult?.readbackMode ?? null,
    gpuFence: rawResult?.gpuFence ?? workerQueueFence ?? null,
    workerResidentStage: privateStageReceipt
  };
  const value = stageId === WORKER_SCHROEDER_SPATIAL_EPOCH_STAGE_ID
    ? {
        ...commonValue,
        epochQueueIntervalMs: rawResult?.epochQueueIntervalMs ?? null,
        epochQueueTimeline: rawResult?.epochQueueTimeline ?? null,
        epochSeal: rawResult?.epochSeal ?? null,
        epochStepOrdinal: rawResult?.epochStepOrdinal ?? null,
        levelAssignmentSource: rawResult?.levelAssignmentSource ?? null
      }
    : {
        ...commonValue,
        epochConsumed: rawResult?.epochConsumed === true,
        epochReleaseScheduled: rawResult?.epochReleaseScheduled === true,
        epochReleaseMode: rawResult?.epochReleaseMode ?? null,
        residentStepSummary: rawResult?.residentStepSummary ?? null,
        hierarchyStageSummary: rawResult?.hierarchyStageSummary ?? null,
        postStep: rawResult?.postStep ?? null
      };
  return {
    value,
    retainedBufferRefs: exactRetainedBufferRefs,
    gpuFence:
      rawResult?.gpuFence
      || rawResult?.gpuFenceReport
      || workerQueueFence
      || null,
    privateWorkerResidentScheduleStage: privateStageReceipt
  };
}

export function workerResidentScheduleEpochIdentity(seal = null) {
  if (!seal || typeof seal !== 'object') return null;
  return Object.fromEntries(SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS.map(
    (field) => [field, seal[field] ?? null]
  ));
}

export function workerResidentScheduleRegressedIdentityWords(previousSeal, currentSeal) {
  return SCHROEDER_EPOCH_ADVANCING_IDENTITY_WORD_FIELDS.filter((field) => {
    const previous = Number(previousSeal?.[field]);
    const current = Number(currentSeal?.[field]);
    return !(Number.isFinite(previous)
      && Number.isFinite(current)
      && current > previous);
  });
}

export function workerResidentScheduleLaneStateSnapshot(record, {
  laneId = null,
  stateKey = null
} = {}) {
  const lane = record?.schroederLane || null;
  return {
    schema: 'peercompute.ulg.worker-resident-schedule-lane-state.v0',
    laneId,
    stateKey,
    laneRetained: Boolean(lane),
    epochRetained: Boolean(lane?.epochGeneration),
    epochConsumed: lane?.epochConsumed === true,
    epochReleaseScheduled: lane?.epochReleaseScheduled === true,
    epochReleasedWithoutMechanicsStep:
      lane?.epochReleasedWithoutMechanicsStep === true,
    epochGenerationId: lane?.epochSeal?.generationId ?? null,
    epochIdentity: workerResidentScheduleEpochIdentity(lane?.epochSeal),
    epochStepOrdinal: lane?.stepOrdinal ?? null,
    particleCount: lane?.particleCount ?? null,
    postStepUploadsRetained: Boolean(lane?.sphParticleUpload?.stateBuffer),
    successorSourceFamilyRetained: Boolean(lane?.successorSourceFamily),
    laneSeedRetained: Boolean(lane?.laneSeed),
    laneSeedConsumed: lane?.laneSeed?.consumed === true,
    executionMode: lane?.executionMode ?? null,
    tier0ContinuationIdentity: lane?.tier0ContinuationIdentity
      ? { ...lane.tier0ContinuationIdentity }
      : null,
    nextScheduleTargetAuthoritySourceScheduleId:
      lane?.nextScheduleTargetAuthority?.sourceScheduleId ?? null,
    nextScheduleTargetAuthorityRequestId:
      lane?.nextScheduleTargetAuthority?.targetScheduleRequestId ?? null,
    nextScheduleTargetAuthorityFingerprint:
      lane?.nextScheduleTargetAuthority?.requestFingerprint ?? null,
    nextScheduleLawActivationObservationStatus:
      lane?.nextScheduleLawActivationObservation?.status ?? null,
    nextScheduleLawActivationObservationTriggered:
      lane?.nextScheduleLawActivationObservation?.triggered ?? null,
    nextScheduleLawActivationObservationSourceScheduleId:
      lane?.nextScheduleLawActivationObservation?.sourceScheduleId ?? null,
    nextScheduleLawActivationObservationTargetScheduleRequestId:
      lane?.nextScheduleLawActivationObservation
        ?.targetScheduleRequestId ?? null,
    lastConsumedDynamicLawTargetScheduleRequestId:
      lane?.lastConsumedDynamicLawTargetScheduleRequestId ?? null,
    freshDispersedMediumOpticsRejectionQuarantined: Boolean(
      record?.poisonedFreshDispersedMediumOpticsReplacement
    ),
    freshDispersedMediumOpticsRejectionAttemptCount:
      record?.poisonedFreshDispersedMediumOpticsReplacement
        ?.attemptCount ?? 0,
    freshDispersedMediumOpticsRejectionReceiptStatus:
      record?.poisonedFreshDispersedMediumOpticsReplacement
        ?.rejectionReceiptStatus ?? null,
    freshDispersedMediumOpticsCommitQuarantined: Boolean(
      record?.poisonedFreshDispersedMediumOpticsCommit
    ),
    freshDispersedMediumOpticsCommitAttemptCount:
      record?.poisonedFreshDispersedMediumOpticsCommit?.attemptCount ?? 0,
    freshDispersedMediumOpticsCommitReceiptStatus:
      record?.poisonedFreshDispersedMediumOpticsCommit
        ?.commitReceiptStatus ?? null
  };
}

export function exactWorkerScheduleLineageIdentity(upload = null) {
  if (!upload || typeof upload !== 'object') return null;
  const identity = {};
  for (const field of SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS) {
    const value = upload[field];
    if (
      !Number.isSafeInteger(value)
      || value < 0
      || value > 0xffff_ffff
    ) return null;
    identity[field] = value;
  }
  if (
    identity.storageGeneration < 1
    || (
      upload.bufferFamilyGeneration != null
      && upload.bufferFamilyGeneration !== identity.storageGeneration
    )
  ) return null;
  return identity;
}

export function exactWorkerScheduleParticleFamilyLineage({
  sphParticleUpload = null,
  mlsMpmParticleUpload = null
} = {}) {
  const sph = exactWorkerScheduleLineageIdentity(sphParticleUpload);
  const mlsMpm = exactWorkerScheduleLineageIdentity(mlsMpmParticleUpload);
  if (!sph || !mlsMpm) return null;
  return SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS.every(
    (field) => sph[field] === mlsMpm[field]
  ) ? sph : null;
}

export function exactWorkerParticleGasLedgerCandidateSource({
  lane = null,
  device = null
} = {}) {
  const sphUpload = lane?.sphParticleUpload ?? null;
  const mlsMpmUpload = lane?.mlsMpmParticleUpload ?? null;
  const particleCount = Number(sphUpload?.particleCount);
  const stateStrideBytes =
    SPH_GPU_PARTICLE_STATE_FLOATS * Float32Array.BYTES_PER_ELEMENT;
  const thermoStrideBytes =
    SPH_GPU_PARTICLE_THERMO_FLOATS * Float32Array.BYTES_PER_ELEMENT;
  const declaredStateStrideBytes = Number(
    sphUpload?.stateStrideBytes ?? stateStrideBytes
  );
  const declaredThermoStrideBytes = Number(
    sphUpload?.thermoStrideBytes ?? thermoStrideBytes
  );
  const stateByteLength = particleCount * stateStrideBytes;
  const thermoByteLength = particleCount * thermoStrideBytes;
  const declaredStateByteLength = Number(sphUpload?.stateBufferByteLength);
  const declaredThermoByteLength = Number(sphUpload?.thermoBufferByteLength);
  const stateBuffer = sphUpload?.stateBuffer ?? null;
  const thermoBuffer = sphUpload?.thermoBuffer ?? null;
  return Boolean(
    device
    && sphUpload?.schema === ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA
    && sphUpload?.status === 'webgpu-uploaded'
    && sphUpload?.destroyed !== true
    && mlsMpmUpload?.schema === ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA
    && mlsMpmUpload?.status === 'webgpu-uploaded'
    && mlsMpmUpload?.destroyed !== true
    && exactWorkerScheduleParticleFamilyLineage({
      sphParticleUpload: sphUpload,
      mlsMpmParticleUpload: mlsMpmUpload
    })
    && Number.isSafeInteger(particleCount)
    && particleCount > 0
    && particleCount <= SPH_REACTION_MOTION_ENVELOPE_MAX_EXACT_COUNT
    && Number(mlsMpmUpload.particleCount) === particleCount
    && Number(lane?.sphParticleState?.particleCount) === particleCount
    && Number(lane?.mlsMpmParticleState?.particleCount) === particleCount
    && declaredStateStrideBytes === stateStrideBytes
    && declaredThermoStrideBytes === thermoStrideBytes
    && Number.isSafeInteger(declaredStateByteLength)
    && declaredStateByteLength >= stateByteLength
    && declaredStateByteLength % stateStrideBytes === 0
    && Number.isSafeInteger(declaredThermoByteLength)
    && declaredThermoByteLength >= thermoByteLength
    && declaredThermoByteLength % thermoStrideBytes === 0
    && stateBuffer
    && thermoBuffer
    && stateBuffer !== thermoBuffer
    && stateBuffer.destroyed !== true
    && thermoBuffer.destroyed !== true
    && (
      !Number.isFinite(Number(stateBuffer.size))
      || Number(stateBuffer.size) >= declaredStateByteLength
    )
    && (
      !Number.isFinite(Number(thermoBuffer.size))
      || Number(thermoBuffer.size) >= declaredThermoByteLength
    )
    && webGpuBufferDevice(stateBuffer) === device
    && webGpuBufferDevice(thermoBuffer) === device
  );
}

export function expectedWorkerTier0TerminalLineage(
  source,
  stepCount,
  { allowSingleStep = false } = {}
) {
  if (!source) return null;
  const count = Number(stepCount);
  const minCount = allowSingleStep === true ? 1 : 2;
  if (
    !Number.isSafeInteger(count)
    || count < minCount
    || source.storageGeneration > 0xffff_fffe
    || source.positionEpoch > 0xffff_fffe
    || source.physicsTick > 0xffff_ffff - count
  ) return null;
  return Object.freeze({
    storageGeneration: source.storageGeneration + 1,
    physicsTick: source.physicsTick + count,
    physicsSubstep: 0,
    positionEpoch: source.positionEpoch + 1,
    topologyEpoch: source.topologyEpoch,
    chartEpoch: source.chartEpoch,
    levelEpoch: source.levelEpoch,
    supportEpoch: source.supportEpoch
  });
}

export function workerScheduleLineageMismatchFields(actual, expected) {
  if (!actual || !expected) return [...SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS];
  return SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS.filter(
    (field) => actual[field] !== expected[field]
  );
}

export function workerTier0LawsQuiescentPhaseCarrierPlan(plan = null) {
  if (!plan || typeof plan !== 'object') return false;
  const lineageCapacity = Number(plan.lineageCapacity);
  return Boolean(
    plan.schema === ULG_SPH_PHASE_CARRIER_PLAN_V2_SCHEMA
    && plan.status === 'phase-lane-capacity-ready'
    && Number.isSafeInteger(lineageCapacity)
    && lineageCapacity > 0
    && Number(plan.primaryCapacity) === lineageCapacity
    && Number(plan.phaseLaneCount) === 1
    && Number(plan.phaseLaneStride) === lineageCapacity
    && Number(plan.companionStart) === lineageCapacity
    && Number(plan.companionCapacity) === 0
    && Number(plan.particleCapacity) === lineageCapacity
    && plan.phaseCompanionLanesRequired === false
  );
}

export function workerDispersedMediumOpticsFourLanePhaseCarrierPlan(
  plan = null,
  particleCount = null
) {
  const lineageCapacity = Number(plan?.lineageCapacity);
  const resolvedParticleCount = Number(
    particleCount ?? plan?.particleCapacity
  );
  return Boolean(
    plan?.schema === ULG_SPH_PHASE_CARRIER_PLAN_V2_SCHEMA
    && plan.status === 'phase-lane-capacity-ready'
    && Number.isSafeInteger(lineageCapacity)
    && lineageCapacity > 0
    && Number(plan.primaryCapacity) === lineageCapacity
    && Number(plan.phaseLaneCount) === 4
    && Number(plan.phaseLaneStride) === lineageCapacity
    && Number(plan.companionStart) === lineageCapacity
    && Number(plan.companionCapacity) === lineageCapacity * 3
    && Number(plan.particleCapacity) === lineageCapacity * 4
    && resolvedParticleCount === Number(plan.particleCapacity)
    && plan.stableLaneAddress
      === 'phaseLane*phaseLaneStride+lineageIndex'
    && plan.phaseCompanionLanesRequired === true
  );
}

export function workerScheduleRequiresPhaseCarrierOneToFourMaterialization({
  phaseCarrierPlan = null,
  scheduleLawActivation = null,
  canonicalRouteSelected = false,
  tier0ContinuationIdentityPresent = false
} = {}) {
  return Boolean(
    canonicalRouteSelected === true
    && tier0ContinuationIdentityPresent === true
    && workerTier0LawsQuiescentPhaseCarrierPlan(phaseCarrierPlan)
    && scheduleLawActivation?.schema
      === WORKER_SCHEDULE_LAW_ACTIVATION_RECEIPT_SCHEMA_DEFAULT
    && scheduleLawActivation.activationAuthority
      === 'schedule-config-static-declaration-no-readback'
    && (
      scheduleLawActivation.thermal === true
      || scheduleLawActivation.reaction === true
      || scheduleLawActivation.dispersedMediumOptics === true
    )
  );
}

function workerEshkolSse1PhaseCarrierPlanMatchesParticleFamily(
  plan,
  sphParticleUpload,
  mlsMpmParticleUpload
) {
  const sphParticleCount = Number(sphParticleUpload?.particleCount);
  const mlsMpmParticleCount = Number(mlsMpmParticleUpload?.particleCount);
  const planValid = workerTier0LawsQuiescentPhaseCarrierPlan(plan)
    || workerDispersedMediumOpticsFourLanePhaseCarrierPlan(plan, sphParticleCount);
  return Boolean(
    planValid
    && sphParticleUpload?.schema === ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA
    && sphParticleUpload?.status === 'webgpu-uploaded'
    && sphParticleUpload?.destroyed !== true
    && mlsMpmParticleUpload?.schema === ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA
    && mlsMpmParticleUpload?.status === 'webgpu-uploaded'
    && mlsMpmParticleUpload?.destroyed !== true
    && Number.isSafeInteger(sphParticleCount)
    && sphParticleCount > 0
    && mlsMpmParticleCount === sphParticleCount
    && sphParticleCount === Number(plan.particleCapacity)
  );
}

export function workerTier0PhaseCarrierPlanMatchesParticleFamily(
  plan,
  sphParticleUpload,
  mlsMpmParticleUpload
) {
  const sphParticleCount = Number(sphParticleUpload?.particleCount);
  const mlsMpmParticleCount = Number(mlsMpmParticleUpload?.particleCount);
  return Boolean(
    workerTier0LawsQuiescentPhaseCarrierPlan(plan)
    && sphParticleUpload?.schema
      === ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA
    && sphParticleUpload?.status === 'webgpu-uploaded'
    && sphParticleUpload?.destroyed !== true
    && mlsMpmParticleUpload?.schema
      === ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA
    && mlsMpmParticleUpload?.status === 'webgpu-uploaded'
    && mlsMpmParticleUpload?.destroyed !== true
    && Number.isSafeInteger(sphParticleCount)
    && sphParticleCount > 0
    && mlsMpmParticleCount === sphParticleCount
    && Number(plan.lineageCapacity) === sphParticleCount
    && Number(plan.primaryCapacity) === sphParticleCount
    && Number(plan.particleCapacity) === sphParticleCount
  );
}

export function workerTier0TopologyAttestation({
  phaseCarrierPlan = null,
  sourceSphUpload = null,
  sourceMlsUpload = null,
  device = null,
  gpuBufferUsage = WORKER_GPU_BUFFER_USAGE,
  attestationSchema = WORKER_TIER0_TOPOLOGY_ATTESTATION_SCHEMA_DEFAULT,
  allowMultiLaw = false
} = {}) {
  const planEligible = workerTier0LawsQuiescentPhaseCarrierPlan(phaseCarrierPlan)
    || (allowMultiLaw === true && workerDispersedMediumOpticsFourLanePhaseCarrierPlan(
      phaseCarrierPlan,
      sourceSphUpload?.particleCount
    ));
  if (!planEligible) return null;
  const identityBufferPresent = Boolean(sourceSphUpload?.identityBuffer);
  const sourceBuffers = [
    sourceSphUpload?.stateBuffer,
    sourceSphUpload?.thermoBuffer,
    sourceSphUpload?.identityBuffer,
    sourceMlsUpload?.mechanicsBuffer
  ].filter(Boolean);
  const exactFourBufferFamily = sourceBuffers.length === 4
    && new Set(sourceBuffers).size === 4;
  const exactFourBufferDeviceFamily = Boolean(
    device
    && exactFourBufferFamily
    && sourceBuffers.every((buffer) => webGpuBufferDevice(buffer) === device)
  );
  const planMatchesParticleFamily = allowMultiLaw === true
    ? workerEshkolSse1PhaseCarrierPlanMatchesParticleFamily(
      phaseCarrierPlan,
      sourceSphUpload,
      sourceMlsUpload
    )
    : workerTier0PhaseCarrierPlanMatchesParticleFamily(
      phaseCarrierPlan,
      sourceSphUpload,
      sourceMlsUpload
    );
  const sourceParticleCount = Number(sourceSphUpload?.particleCount);
  const identityStrideBytes = Number(sourceSphUpload?.identityStrideBytes);
  const identityBufferByteLength = Number(
    sourceSphUpload?.identityBufferByteLength
  );
  const identityBufferSize = Number(sourceSphUpload?.identityBuffer?.size);
  const identityUsage = Number(sourceSphUpload?.identityBuffer?.usage);
  const identityRevision = String(
    sourceSphUpload?.identityRevision ?? ''
  ).trim();
  const expectedIdentityByteLength = Number.isSafeInteger(sourceParticleCount)
    && sourceParticleCount > 0
    ? sourceParticleCount
      * SPH_GPU_PARTICLE_IDENTITY_UINTS
      * Uint32Array.BYTES_PER_ELEMENT
    : null;
  const identityStorageUsage = Boolean(
    Number.isSafeInteger(identityUsage)
    && (identityUsage & gpuBufferUsage.STORAGE) === gpuBufferUsage.STORAGE
  );
  const identityDeviceMatched = Boolean(
    identityBufferPresent
    && device
    && webGpuBufferDevice(sourceSphUpload.identityBuffer) === device
  );
  const identityAuthorityComplete = Boolean(
    identityBufferPresent
    && sourceSphUpload?.identitySchema
      === ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA
    && identityStrideBytes
      === SPH_GPU_PARTICLE_IDENTITY_UINTS * Uint32Array.BYTES_PER_ELEMENT
    && identityRevision
    && identityBufferByteLength === expectedIdentityByteLength
    && Number.isSafeInteger(identityBufferSize)
    && identityBufferSize >= expectedIdentityByteLength
    && identityStorageUsage
    && identityDeviceMatched
  );
  return Object.freeze({
    schema: attestationSchema,
    status: exactFourBufferFamily
      && exactFourBufferDeviceFamily
      && planMatchesParticleFamily
      && identityAuthorityComplete
      ? 'tier0-topology-quiescence-attested'
      : 'tier0-topology-quiescence-incomplete',
    phaseCarrierPlanSchema: phaseCarrierPlan.schema,
    phaseCarrierPlanStatus: phaseCarrierPlan.status,
    lineageCapacity: Number(phaseCarrierPlan.lineageCapacity),
    primaryCapacity: Number(phaseCarrierPlan.primaryCapacity),
    phaseLaneCount: Number(phaseCarrierPlan.phaseLaneCount),
    phaseLaneStride: Number(phaseCarrierPlan.phaseLaneStride),
    companionStart: Number(phaseCarrierPlan.companionStart),
    companionCapacity: Number(phaseCarrierPlan.companionCapacity),
    particleCapacity: Number(phaseCarrierPlan.particleCapacity),
    sourceParticleCount,
    phaseCompanionLanesRequired:
      phaseCarrierPlan.phaseCompanionLanesRequired === true,
    identityBufferRequired: true,
    identityBufferPresent,
    identitySchema: sourceSphUpload?.identitySchema ?? null,
    identityStrideBytes,
    identityRevision: identityRevision || null,
    identityBufferByteLength,
    identityBufferSize,
    identityStorageUsage,
    identityDeviceMatched,
    identityAuthorityComplete,
    exactFourBufferFamily,
    exactFourBufferDeviceFamily,
    planMatchesParticleFamily
  });
}

export function transferPhaseCarrierAuxiliaryBufferOwnership({
  sourceUploads = null,
  terminalUploads = null
} = {}) {
  const pairs = [
    [sourceUploads?.sphParticleUpload, terminalUploads?.sphParticleUpload],
    [sourceUploads?.mlsMpmParticleUpload, terminalUploads?.mlsMpmParticleUpload]
  ];
  const fields = [
    [
      'materialPropertyBankWarmInputBuffer',
      'ownsMaterialPropertyBankWarmInputBuffer'
    ],
    [
      'materialPropertyBankParticleSizeBuffer',
      'ownsMaterialPropertyBankParticleSizeBuffer'
    ]
  ];
  const transfers = [];
  const uniquelyOwned = new Set();
  const aliased = new Set();
  for (const [source, terminal] of pairs) {
    if (!source || !terminal) {
      throw new TypeError(
        'Phase-carrier auxiliary ownership transfer requires both particle upload descriptors'
      );
    }
    for (const [bufferField, ownershipField] of fields) {
      const sourceBuffer = source[bufferField] ?? null;
      const terminalBuffer = terminal[bufferField] ?? null;
      if (terminalBuffer !== sourceBuffer) {
        throw new RangeError(
          `Phase-carrier auxiliary ownership transfer rejected ${bufferField} alias drift`
        );
      }
      const owned = Boolean(
        sourceBuffer && source[ownershipField] !== false
      );
      if (sourceBuffer) aliased.add(sourceBuffer);
      if (owned && uniquelyOwned.has(sourceBuffer)) {
        throw new RangeError(
          'Phase-carrier auxiliary ownership transfer rejected duplicate source ownership'
        );
      }
      if (owned) uniquelyOwned.add(sourceBuffer);
      transfers.push({ source, terminal, ownershipField, sourceBuffer, owned });
    }
  }
  if (transfers.some(
    ({ source, terminal }) => Object.isFrozen(source) || Object.isFrozen(terminal)
  )) {
    throw new TypeError(
      'Phase-carrier auxiliary ownership transfer requires mutable upload ownership descriptors'
    );
  }
  const previous = transfers.map(({ source, terminal, ownershipField }) => ({
    source,
    terminal,
    ownershipField,
    sourceOwned: source[ownershipField],
    terminalOwned: terminal[ownershipField]
  }));
  let rolledBack = false;
  const rollback = () => {
    if (rolledBack) return true;
    for (const mutation of [...previous].reverse()) {
      mutation.source[mutation.ownershipField] = mutation.sourceOwned;
      mutation.terminal[mutation.ownershipField] = mutation.terminalOwned;
    }
    rolledBack = true;
    return true;
  };
  try {
    for (const {
      source,
      terminal,
      ownershipField,
      sourceBuffer,
      owned
    } of transfers) {
      source[ownershipField] = false;
      terminal[ownershipField] = Boolean(sourceBuffer && owned);
    }
  } catch (error) {
    try { rollback(); } catch {}
    throw error;
  }
  const receipt = {
    schema:
      'peercompute.ulg.worker-phase-carrier-auxiliary-ownership-transfer.v0',
    status: 'phase-carrier-auxiliary-ownership-transferred',
    aliasedAuxiliaryBufferCount: aliased.size,
    transferredOwnedBufferCount: uniquelyOwned.size,
    borrowedAuxiliaryBufferCount: Math.max(
      0,
      aliased.size - uniquelyOwned.size
    ),
    sourceOwnershipCleared: true,
    terminalOwnershipAdopted: true
  };
  Object.defineProperty(receipt, 'rollbackOwnershipTransfer', {
    value: rollback,
    enumerable: false,
    configurable: false,
    writable: false
  });
  return Object.freeze(receipt);
}

export function exactWorkerFreshDispersedMediumOpticsCommitReceipt(
  receipt,
  replacementSchema = WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_REPLACEMENT_SCHEMA
) {
  if (
    !receipt
    || typeof receipt !== 'object'
    || Object.getPrototypeOf(receipt) !== Object.prototype
    || !Object.isFrozen(receipt)
    || Reflect.ownKeys(receipt).length !== 6
    || receipt.schema !== replacementSchema
    || receipt.status !== 'fresh-dispersed-medium-optics-committed'
    || typeof receipt.sourceChildReplaced !== 'boolean'
    || !Number.isSafeInteger(receipt.intermediateChildCount)
    || receipt.intermediateChildCount < 0
    || !Number.isSafeInteger(receipt.retirementErrorCount)
    || receipt.retirementErrorCount !== 0
    || receipt.targetChildAuthenticated !== true
  ) return false;
  return true;
}

export function exactWorkerFreshDispersedMediumOpticsRejectionReceipt(
  receipt,
  replacementSchema = WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_REPLACEMENT_SCHEMA
) {
  if (
    !receipt
    || typeof receipt !== 'object'
    || Object.getPrototypeOf(receipt) !== Object.prototype
    || !Object.isFrozen(receipt)
    || receipt.schema !== replacementSchema
    || (
      receipt.status !== 'fresh-dispersed-medium-optics-rejected'
      && receipt.status
        !== 'fresh-dispersed-medium-optics-rejection-incomplete'
    )
    || typeof receipt.sourceChildPreserved !== 'boolean'
    || !Number.isSafeInteger(receipt.intermediateChildCount)
    || receipt.intermediateChildCount < 0
    || !Number.isSafeInteger(receipt.rejectionErrorCount)
    || receipt.rejectionErrorCount < 0
    || receipt.targetChildAuthenticated !== true
    || typeof receipt.targetChildRetirementRequested !== 'boolean'
    || (
      receipt.rejectionErrorCount === 0
        ? receipt.status !== 'fresh-dispersed-medium-optics-rejected'
        : receipt.status
          !== 'fresh-dispersed-medium-optics-rejection-incomplete'
    )
  ) return false;
  return true;
}

export function requireWorkerFreshDispersedMediumOpticsCommitReceipt(receipt) {
  if (!exactWorkerFreshDispersedMediumOpticsCommitReceipt(receipt)) {
    const error = new TypeError(
      'Worker fresh dispersed-medium optics commit returned an invalid receipt'
    );
    error.reason = 'fresh-dispersed-medium-optics-commit-receipt-invalid';
    throw error;
  }
  return receipt;
}

export function attemptWorkerFreshDispersedMediumOpticsCommitRecord({
  finalStep,
  sourceSphUpload,
  targetSphUpload,
  commitReplacementFn
} = {}) {
  let receipt = null;
  let error = null;
  try {
    receipt = commitReplacementFn({
      finalStep,
      sourceSphUpload,
      targetSphUpload
    });
    requireWorkerFreshDispersedMediumOpticsCommitReceipt(receipt);
  } catch (cause) {
    error = cause;
  }
  const receiptValid = exactWorkerFreshDispersedMediumOpticsCommitReceipt(
    receipt
  );
  return Object.freeze({
    clean: Boolean(error == null && receiptValid),
    receiptValid,
    receipt,
    error
  });
}

export function exactWorkerFreshDispersedMediumOpticsCommitRetryAuthority(
  error,
  {
    incompleteErrorCode = WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_INCOMPLETE_ERROR_CODE,
    replacementSchema = WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_REPLACEMENT_SCHEMA
  } = {}
) {
  const receipt = error?.commitReceipt ?? null;
  const authority =
    error?.freshDispersedMediumOpticsCommitRetryAuthority ?? null;
  if (
    error?.code !== incompleteErrorCode
    || error?.retryAuthorityRetained !== true
    || receipt?.schema !== replacementSchema
    || receipt?.status
      !== 'fresh-dispersed-medium-optics-commit-incomplete-quarantined'
    || receipt?.retryAuthorityRetained !== true
    || !Object.isFrozen(receipt)
    || authority?.schema
      !== 'peercompute.ulg.sph-fresh-dispersed-medium-optics-commit-retry-authority.v0'
    || authority?.status
      !== 'fresh-dispersed-medium-optics-commit-retry-authority-retained'
    || !Object.isFrozen(authority)
    || typeof authority.retryCommit !== 'function'
    || !authority.finalStep
    || !authority.sourceSphUpload
    || !authority.targetSphUpload
    || authority.finalStep.nextParticleUploads?.sphParticleUpload
      !== authority.targetSphUpload
  ) return null;
  return authority;
}

export function retainWorkerFreshDispersedMediumOpticsCommitQuarantine(
  record,
  {
    finalStep,
    sourceSphUpload,
    targetSphUpload,
    holder = 'canonical-resident-step',
    tier0Execution = null,
    commit,
    scheduleId = null,
    stepOrdinal = null
  } = {},
  {
    poison = true,
    quarantineSchema = WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_QUARANTINE_SCHEMA_DEFAULT,
    incompleteReason = WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_COMMIT_INCOMPLETE_REASON_DEFAULT
  } = {}
) {
  const previous =
    record?.poisonedFreshDispersedMediumOpticsCommit ?? null;
  const sameTuple = Boolean(
    previous
    && previous.finalStep === finalStep
    && previous.sourceSphUpload === sourceSphUpload
    && previous.targetSphUpload === targetSphUpload
  );
  if (previous && !sameTuple) {
    poisonWorkerResidentScheduleLane(record, {
      reason: 'fresh-dispersed-medium-optics-commit-quarantine-conflict',
      scheduleId: previous.scheduleId,
      stepOrdinal: previous.stepOrdinal
    });
    return previous;
  }
  const observedReceipt =
    commit?.receipt ?? commit?.error?.commitReceipt ?? null;
  const reportedAttemptCount = Number(
    observedReceipt?.retirementAttemptCount
  );
  const receiptAttemptCount = Number.isSafeInteger(reportedAttemptCount)
    && reportedAttemptCount > 0
    ? reportedAttemptCount
    : 0;
  const quarantine = {
    schema: quarantineSchema,
    status: 'worker-fresh-dispersed-medium-optics-commit-quarantined',
    attemptCount: sameTuple
      ? Math.max(previous.attemptCount + 1, receiptAttemptCount)
      : Math.max(1, receiptAttemptCount),
    holder,
    scheduleId: scheduleId ?? previous?.scheduleId ?? null,
    stepOrdinal: stepOrdinal ?? previous?.stepOrdinal ?? null,
    commitReceiptValid: commit?.receiptValid === true,
    commitReceiptStatus: observedReceipt?.status ?? null,
    commitErrorCount:
      Number.isSafeInteger(observedReceipt?.retirementErrorCount)
        ? observedReceipt.retirementErrorCount
        : null,
    commitErrorMessage: commit?.error == null
      ? null
      : (commit.error instanceof Error
          ? commit.error.message
          : String(commit.error))
  };
  Object.defineProperties(quarantine, {
    finalStep: {
      value: finalStep,
      enumerable: false,
      configurable: false,
      writable: false
    },
    sourceSphUpload: {
      value: sourceSphUpload,
      enumerable: false,
      configurable: false,
      writable: false
    },
    targetSphUpload: {
      value: targetSphUpload,
      enumerable: false,
      configurable: false,
      writable: false
    },
    commitReceipt: {
      value: observedReceipt,
      enumerable: false,
      configurable: false,
      writable: false
    },
    commitError: {
      value: commit?.error ?? null,
      enumerable: false,
      configurable: false,
      writable: false
    }
  });
  Object.freeze(quarantine);
  record.poisonedFreshDispersedMediumOpticsCommit = quarantine;
  if (holder === 'tier0-fused-execution') {
    record.poisonedTier0Execution ??= tier0Execution ?? { finalStep };
  } else {
    record.poisonedCanonicalResidentStep ??= finalStep;
  }
  if (poison) {
    poisonWorkerResidentScheduleLane(record, {
      reason: commit?.error?.reason ?? incompleteReason,
      scheduleId,
      stepOrdinal
    });
  }
  return quarantine;
}

export function attemptWorkerFreshDispersedMediumOpticsRejectionRecord({
  finalStep,
  sourceSphUpload,
  targetSphUpload,
  rejectReplacementFn
} = {}) {
  let receipt = null;
  let error = null;
  try {
    receipt = rejectReplacementFn({
      finalStep,
      sourceSphUpload,
      targetSphUpload
    });
  } catch (cause) {
    error = cause;
  }
  const receiptValid = exactWorkerFreshDispersedMediumOpticsRejectionReceipt(
    receipt
  );
  const clean = Boolean(
    error == null
    && receiptValid
    && receipt.status === 'fresh-dispersed-medium-optics-rejected'
    && receipt.rejectionErrorCount === 0
    && receipt.targetChildRetirementRequested === true
  );
  return Object.freeze({ clean, receiptValid, receipt, error });
}

export function workerFreshDispersedMediumOpticsQuarantineDiagnostic(
  quarantine
) {
  return Object.freeze({
    schema: quarantine.schema,
    status: quarantine.status,
    attemptCount: quarantine.attemptCount,
    holder: quarantine.holder,
    scheduleId: quarantine.scheduleId,
    stepOrdinal: quarantine.stepOrdinal,
    rejectionReceiptValid: quarantine.rejectionReceiptValid,
    rejectionReceiptStatus: quarantine.rejectionReceiptStatus,
    rejectionErrorCount: quarantine.rejectionErrorCount,
    rejectionErrorMessage: quarantine.rejectionErrorMessage
  });
}

export function retainWorkerFreshDispersedMediumOpticsQuarantine(
  record,
  {
    finalStep,
    sourceSphUpload,
    targetSphUpload,
    holder = 'canonical-resident-step',
    rejection,
    scheduleId = null,
    stepOrdinal = null
  } = {},
  {
    poison = true,
    quarantineSchema = WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_REJECTION_QUARANTINE_SCHEMA_DEFAULT,
    incompleteReason = WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_REJECTION_INCOMPLETE_REASON_DEFAULT
  } = {}
) {
  const previous =
    record?.poisonedFreshDispersedMediumOpticsReplacement ?? null;
  const sameTuple = Boolean(
    previous
    && previous.finalStep === finalStep
    && previous.sourceSphUpload === sourceSphUpload
    && previous.targetSphUpload === targetSphUpload
  );
  const quarantine = {
    schema: quarantineSchema,
    status: 'worker-fresh-dispersed-medium-optics-rejection-quarantined',
    attemptCount: sameTuple ? previous.attemptCount + 1 : 1,
    holder,
    scheduleId: scheduleId ?? previous?.scheduleId ?? null,
    stepOrdinal: stepOrdinal ?? previous?.stepOrdinal ?? null,
    rejectionReceiptValid: rejection?.receiptValid === true,
    rejectionReceiptStatus: rejection?.receipt?.status ?? null,
    rejectionErrorCount:
      Number.isSafeInteger(rejection?.receipt?.rejectionErrorCount)
        ? rejection.receipt.rejectionErrorCount
        : null,
    rejectionErrorMessage: rejection?.error == null
      ? null
      : (rejection.error instanceof Error
          ? rejection.error.message
          : String(rejection.error))
  };
  Object.defineProperties(quarantine, {
    finalStep: {
      value: finalStep,
      enumerable: false,
      configurable: false,
      writable: false
    },
    sourceSphUpload: {
      value: sourceSphUpload,
      enumerable: false,
      configurable: false,
      writable: false
    },
    targetSphUpload: {
      value: targetSphUpload,
      enumerable: false,
      configurable: false,
      writable: false
    },
    rejectionReceipt: {
      value: rejection?.receipt ?? null,
      enumerable: false,
      configurable: false,
      writable: false
    },
    rejectionError: {
      value: rejection?.error ?? null,
      enumerable: false,
      configurable: false,
      writable: false
    }
  });
  Object.freeze(quarantine);
  record.poisonedFreshDispersedMediumOpticsReplacement = quarantine;
  if (holder === 'tier0-fused-execution') {
    record.poisonedTier0Execution ??= { finalStep };
  } else {
    record.poisonedCanonicalResidentStep ??= finalStep;
  }
  if (poison) {
    poisonWorkerResidentScheduleLane(record, {
      reason: incompleteReason,
      scheduleId,
      stepOrdinal
    });
  }
  return quarantine;
}

export function workerFreshDispersedMediumOpticsRejectionIncompleteError(
  quarantine,
  cause = null,
  incompleteReason = WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_REJECTION_INCOMPLETE_REASON_DEFAULT
) {
  const error = new Error(
    'Fresh dispersed-medium optics rejection did not return literal clean retirement evidence'
  );
  error.name = 'WorkerFreshDispersedMediumOpticsRejectionIncompleteError';
  error.code = 'ERR_WORKER_FRESH_DISPERSED_MEDIUM_OPTICS_REJECTION_INCOMPLETE';
  error.reason = incompleteReason;
  error.freshDispersedMediumOpticsRejection =
    workerFreshDispersedMediumOpticsQuarantineDiagnostic(quarantine);
  if (cause != null) error.cause = cause;
  return error;
}

export function requireCleanWorkerFreshDispersedMediumOpticsRejectionRecord({
  record,
  finalStep,
  sourceSphUpload,
  targetSphUpload,
  holder = 'canonical-resident-step',
  scheduleId = null,
  stepOrdinal = null,
  cause = null,
  attemptRejectionFn
} = {}) {
  const rejection = attemptRejectionFn({
    finalStep,
    sourceSphUpload,
    targetSphUpload
  });
  if (rejection.clean === true) return rejection.receipt;
  const quarantine = retainWorkerFreshDispersedMediumOpticsQuarantine(
    record,
    {
      finalStep,
      sourceSphUpload,
      targetSphUpload,
      holder,
      rejection,
      scheduleId,
      stepOrdinal
    }
  );
  throw workerFreshDispersedMediumOpticsRejectionIncompleteError(
    quarantine,
    cause ?? rejection.error
  );
}

export function restoreWorkerContinuationSidecarOwnershipRecord({
  finalStep = null,
  sourceUploads = null,
  unadoptedUploads = null,
  record = null,
  scheduleId = null,
  stepOrdinal = null,
  isReplacementPendingFn = () => false,
  transferTopologyStableOpticsOwnershipFn = () => null,
  requireCleanRejectionFn
} = {}) {
  const sourceSph = sourceUploads?.sphParticleUpload ?? null;
  const unadoptedSph = unadoptedUploads?.sphParticleUpload ?? null;
  let auxiliaryOwnershipTransfer = null;
  const sourceIdentitySnapshot = {
    ownsIdentityBuffer: sourceSph?.ownsIdentityBuffer,
    identityOwnership: sourceSph?.identityOwnership
  };
  const unadoptedIdentitySnapshot = {
    ownsIdentityBuffer: unadoptedSph?.ownsIdentityBuffer,
    identityOwnership: unadoptedSph?.identityOwnership
  };
  let dispersedMediumOwnershipTransfer = null;
  const freshDispersedMediumReplacementPending =
    isReplacementPendingFn({
      finalStep,
      sourceSphUpload: sourceSph,
      targetSphUpload: unadoptedSph
    });
  try {
    if (!freshDispersedMediumReplacementPending) {
      auxiliaryOwnershipTransfer =
        transferPhaseCarrierAuxiliaryBufferOwnership({
          sourceUploads: unadoptedUploads,
          terminalUploads: sourceUploads
        });
      dispersedMediumOwnershipTransfer =
        transferTopologyStableOpticsOwnershipFn({
          sourceSphUpload: unadoptedSph,
          targetSphUpload: sourceSph
        });
    }
    if (
      unadoptedSph?.identityBuffer
      && unadoptedSph.identityBuffer === sourceSph?.identityBuffer
      && unadoptedSph.ownsIdentityBuffer === true
    ) {
      unadoptedSph.ownsIdentityBuffer = false;
      unadoptedSph.identityOwnership =
        'rolled-back-unadopted-resident-continuation';
      sourceSph.ownsIdentityBuffer = true;
      sourceSph.identityOwnership =
        'restored-after-unadopted-resident-continuation';
    }
    if (freshDispersedMediumReplacementPending) {
      requireCleanRejectionFn({
        record,
        finalStep,
        sourceSphUpload: sourceSph,
        targetSphUpload: unadoptedSph,
        scheduleId,
        stepOrdinal
      });
    }
  } catch (error) {
    try {
      sourceSph.ownsIdentityBuffer =
        sourceIdentitySnapshot.ownsIdentityBuffer;
      sourceSph.identityOwnership =
        sourceIdentitySnapshot.identityOwnership;
      unadoptedSph.ownsIdentityBuffer =
        unadoptedIdentitySnapshot.ownsIdentityBuffer;
      unadoptedSph.identityOwnership =
        unadoptedIdentitySnapshot.identityOwnership;
    } catch {}
    try {
      dispersedMediumOwnershipTransfer?.rollback?.();
    } catch {}
    try {
      auxiliaryOwnershipTransfer?.rollbackOwnershipTransfer?.();
    } catch {}
    throw error;
  }
  return true;
}

export function exactCloneSafeWorkerValueEquals(
  left,
  right,
  seen = new WeakMap()
) {
  if (Object.is(left, right)) return true;
  if (left == null || right == null) return false;
  if (ArrayBuffer.isView(left) || ArrayBuffer.isView(right)) {
    if (
      !ArrayBuffer.isView(left)
      || !ArrayBuffer.isView(right)
      || left.constructor !== right.constructor
      || left.byteLength !== right.byteLength
    ) return false;
    const leftBytes = new Uint8Array(
      left.buffer,
      left.byteOffset,
      left.byteLength
    );
    const rightBytes = new Uint8Array(
      right.buffer,
      right.byteOffset,
      right.byteLength
    );
    return leftBytes.every((value, index) => value === rightBytes[index]);
  }
  if (left instanceof ArrayBuffer || right instanceof ArrayBuffer) {
    if (
      !(left instanceof ArrayBuffer)
      || !(right instanceof ArrayBuffer)
      || left.byteLength !== right.byteLength
    ) return false;
    const leftBytes = new Uint8Array(left);
    const rightBytes = new Uint8Array(right);
    return leftBytes.every((value, index) => value === rightBytes[index]);
  }
  if (typeof left !== 'object' || typeof right !== 'object') return false;
  if (seen.has(left)) return seen.get(left) === right;
  seen.set(left, right);
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left)
      && Array.isArray(right)
      && left.length === right.length
      && left.every((value, index) => exactCloneSafeWorkerValueEquals(
        value,
        right[index],
        seen
      ));
  }
  const leftPrototype = Object.getPrototypeOf(left);
  const rightPrototype = Object.getPrototypeOf(right);
  if (
    leftPrototype !== rightPrototype
    || (leftPrototype !== Object.prototype && leftPrototype !== null)
  ) return false;
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return leftKeys.length === rightKeys.length
    && leftKeys.every((key, index) => (
      key === rightKeys[index]
      && exactCloneSafeWorkerValueEquals(left[key], right[key], seen)
    ));
}

export function persistWorkerScheduleResidentStepOptionsRecord(
  lane,
  requested = null,
  {
    scheduleId = null,
    laneId = null,
    stateKey = null,
    seedSnapshotsMap = null,
    importReferenceReactionTableColdInputFn = (effective) => effective
  } = {}
) {
  if (!lane || !requested || typeof requested !== 'object') return;
  const previous = lane.residentStepOptions || {};
  const carriedResidentProductMass = previous.residentProductMass ?? null;
  const previousSeed = previous.dispersedMediumOpticsSeedRows ?? null;
  const requestedSeed = requested.dispersedMediumOpticsSeedRows ?? null;
  let immutableSeedSnapshot =
    seedSnapshotsMap?.get(lane) ?? null;
  const rejectSeedDrift = (detail) => {
    throw workerResidentScheduleError(
      'static-dispersed-medium-optics-seed-authority-drift',
      detail,
      {
        scheduleId,
        stepOrdinal: 0,
        stageId: 'schedule-route-selection',
        laneState: {
          laneId,
          stateKey
        }
      }
    );
  };
  if (immutableSeedSnapshot) {
    if (
      previousSeed
      && !exactCloneSafeWorkerValueEquals(
        previousSeed,
        immutableSeedSnapshot
      )
    ) {
      rejectSeedDrift('the retained worker-local seed was mutated');
    }
    if (
      requestedSeed
      && !exactCloneSafeWorkerValueEquals(
        requestedSeed,
        immutableSeedSnapshot
      )
    ) {
      rejectSeedDrift('a later schedule replaced the immutable seed declaration');
    }
  } else if (previousSeed || requestedSeed) {
    if (
      previousSeed
      && requestedSeed
      && !exactCloneSafeWorkerValueEquals(previousSeed, requestedSeed)
    ) {
      rejectSeedDrift('the first scheduled seed conflicts with the lane seed');
    }
    immutableSeedSnapshot = structuredClone(previousSeed ?? requestedSeed);
    seedSnapshotsMap?.set(lane, immutableSeedSnapshot);
  }
  const retainedSeed = previousSeed ?? requestedSeed;
  const thermalMaterialTable = requested.thermalMaterialTable ?? previous.thermalMaterialTable ?? null;
  const reactionTables = {};
  for (const key of ['reactionTable', 'reactionActivationWatchTable']) {
    const effective = Object.prototype.hasOwnProperty.call(requested, key)
      ? requested[key]
      : previous[key];
    if (effective?.coldReferenceRecipe || effective?.heatProxyGauge) {
      reactionTables[key] = importReferenceReactionTableColdInputFn(
        effective, thermalMaterialTable, previous[key]
      );
    }
  }
  lane.residentStepOptions = {
    ...previous,
    ...requested,
    ...reactionTables,
    ...(retainedSeed
      ? { dispersedMediumOpticsSeedRows: retainedSeed }
      : {}),
    thermalStepOptions: {
      ...(previous.thermalStepOptions || {}),
      ...(requested.thermalStepOptions || {})
    },
    reactionStepOptions: {
      ...(previous.reactionStepOptions || {}),
      ...(requested.reactionStepOptions || {})
    },
    mechanicsRefreshOptions: {
      ...(previous.mechanicsRefreshOptions || {}),
      ...(requested.mechanicsRefreshOptions || {})
    },
    ...(carriedResidentProductMass
      ? { residentProductMass: carriedResidentProductMass }
      : {})
  };
}

export function validateWorkerTier0FusedExecution(execution, {
  device,
  stepCount,
  sourceSphUpload,
  sourceMlsUpload,
  sourceLineage,
  expectedLineage,
  phaseCarrierPlan,
  presentationBoundaryAudit = null,
  registeredSubmittedCleanupCount = 0,
  rejectedSubmittedCleanupCount = 0
} = {}) {
  const failures = [];
  const finalStep = execution?.finalStep ?? null;
  const fused = execution?.fusedResidentSequence
    ?? finalStep?.fusedResidentSequence
    ?? null;
  const preflight = execution?.fusedResidentSequencePreflight ?? null;
  const nextUploads = execution?.nextParticleUploads
    ?? finalStep?.nextParticleUploads
    ?? null;
  const nextSphUpload = nextUploads?.sphParticleUpload ?? null;
  const nextMlsUpload = nextUploads?.mlsMpmParticleUpload ?? null;
  const targetLineage = exactWorkerScheduleParticleFamilyLineage({
    sphParticleUpload: nextSphUpload,
    mlsMpmParticleUpload: nextMlsUpload
  });
  const exactBuffers = [
    nextSphUpload?.stateBuffer,
    nextSphUpload?.thermoBuffer,
    nextSphUpload?.identityBuffer,
    nextMlsUpload?.mechanicsBuffer
  ].filter(Boolean);
  if (execution?.schema !== ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA) {
    failures.push('execution-schema');
  }
  if (execution?.status !== 'resident-steps-executed') {
    failures.push('execution-status');
  }
  if (
    execution?.stepCount !== stepCount
    || execution?.completedStepCount !== stepCount
  ) failures.push('execution-step-count');
  if (
    fused?.schema !== 'peercompute.ulg.mls-mpm-fused-resident-sequence.v0'
    || fused.status !== 'fused-resident-sequence-executed'
    || fused.stepCount !== stepCount
    || fused.internalPositionSubstepCount !== stepCount
    || fused.storageGenerationDelta !== 1
    || fused.committedPositionEpochDelta !== 1
    || fused.physicsTickDelta !== stepCount
  ) failures.push('fused-sequence-receipt');
  const submissionStepCounts = fused?.submissionStepCounts;
  const commandSubmissionCount = fused?.commandSubmissionCount;
  const submissionStepsExact = Boolean(
    Array.isArray(submissionStepCounts)
    && Number.isSafeInteger(commandSubmissionCount)
    && commandSubmissionCount > 0
    && submissionStepCounts.length === commandSubmissionCount
    && submissionStepCounts.every(
      (count) => Number.isSafeInteger(count) && count > 0
    )
    && submissionStepCounts.reduce((sum, count) => sum + count, 0)
      === stepCount
  );
  const presentationBoundaryCount = fused?.presentationBoundaryCount;
  const presentationBoundaryCompletedCount =
    fused?.presentationBoundaryCompletedCount;
  const presentationBoundaryFailureCount =
    fused?.presentationBoundaryFailureCount;
  const presentationBoundaryCountsExact = Boolean(
    Number.isSafeInteger(presentationBoundaryCount)
    && presentationBoundaryCount >= 0
    && Number.isSafeInteger(presentationBoundaryCompletedCount)
    && presentationBoundaryCompletedCount >= 0
    && Number.isSafeInteger(presentationBoundaryFailureCount)
    && presentationBoundaryFailureCount >= 0
    && presentationBoundaryCount === commandSubmissionCount - 1
    && presentationBoundaryCompletedCount + presentationBoundaryFailureCount
      === presentationBoundaryCount
    && Number.isSafeInteger(fused?.presentationQosHostQueueFenceCount)
    && fused.presentationQosHostQueueFenceCount
      === presentationBoundaryCompletedCount
  );
  const singleSubmission = fused?.submissionMode
    === 'single-terminal-submission';
  const presentationQosChunks = fused?.submissionMode
    === 'queue-ordered-presentation-qos-chunks';
  if (
    !submissionStepsExact
    || !presentationBoundaryCountsExact
    || fused?.logicalAuthorityPublicationCount !== 1
    || fused?.intermediateAuthorityPublicationCount !== 0
    || (
      singleSubmission
        ? commandSubmissionCount !== 1
          || submissionStepCounts[0] !== stepCount
          || fused?.maxSubstepsPerSubmission != null
          || presentationBoundaryCount !== 0
        : !presentationQosChunks
          || commandSubmissionCount <= 1
          || !Number.isSafeInteger(fused?.maxSubstepsPerSubmission)
          || fused.maxSubstepsPerSubmission <= 0
          || fused.maxSubstepsPerSubmission >= stepCount
          || submissionStepCounts.some(
            (count) => count > fused.maxSubstepsPerSubmission
          )
    )
  ) failures.push('fused-submission-authority');
  const observedBoundaryInvocations = Array.isArray(
    presentationBoundaryAudit?.invocations
  )
    ? presentationBoundaryAudit.invocations
    : [];
  let observedCompletedSubsteps = 0;
  const observedBoundariesExact = observedBoundaryInvocations.every(
    (observation, index) => {
      const metadata = observation?.metadata;
      const submissionStepCount = submissionStepCounts?.[index];
      observedCompletedSubsteps += Number(submissionStepCount) || 0;
      return metadata
        && Object.getPrototypeOf(metadata) === Object.prototype
        && Object.isFrozen(metadata)
        && Object.keys(metadata).length === 4
        && Object.hasOwn(metadata, 'submissionOrdinal')
        && Object.hasOwn(metadata, 'completedSubstepCount')
        && Object.hasOwn(metadata, 'totalSubstepCount')
        && Object.hasOwn(metadata, 'chunkStepCount')
        && metadata.submissionOrdinal === index + 1
        && metadata.completedSubstepCount === observedCompletedSubsteps
        && metadata.totalSubstepCount === stepCount
        && metadata.chunkStepCount === submissionStepCount
        && typeof observation.completed === 'boolean'
        && (
          observation.completed !== true
          || isExactWorkerTier0PresentationQosBoundaryProof(
            observation.receipt,
            metadata,
            Number.isSafeInteger(fused?.maxSubstepsPerSubmission) && fused.maxSubstepsPerSubmission > 0
              ? { maxSubstepsPerSubmission: fused.maxSubstepsPerSubmission }
              : undefined
          )
        );
    }
  );
  if (
    !observedBoundariesExact
    || observedBoundaryInvocations.length !== presentationBoundaryCount
    || Number(presentationBoundaryAudit?.completedCount ?? 0)
      !== presentationBoundaryCompletedCount
    || Number(presentationBoundaryAudit?.failureCount ?? 0)
      !== presentationBoundaryFailureCount
  ) failures.push('fused-presentation-boundary-observation');
  if (
    preflight?.status !== 'fused-resident-sequence-preflight-ready'
    || preflight.sequenceRunnable !== true
    || (preflight.blockers || []).length !== 0
    || (preflight.sidecarBlockers || []).length !== 0
  ) failures.push('fused-preflight');
  if (
    execution?.readbackMode !== WORKER_NO_FULL_READBACK_MODE
    || execution.fullParticleReadbackPerformed !== false
    || execution.fullParticleReadbackFree !== true
    || execution.residentContinuationReady !== true
    || Number(execution.mapAsyncCount) !== 0
    || Number(execution.readbackBytes) !== 0
    || Number(execution.hostQueueFenceCount) !== 0
  ) failures.push('readback-or-continuation');
  if (
    finalStep?.nextParticleUploads !== nextUploads
    || finalStep?.residentContinuationReady !== true
    || finalStep?.fullParticleReadbackFree !== true
  ) failures.push('terminal-step-publication');
  if (
    workerScheduleLineageMismatchFields(targetLineage, expectedLineage)
      .length > 0
    || workerScheduleLineageMismatchFields(
      fused?.terminalLineageIdentity,
      expectedLineage
    ).length > 0
  ) failures.push('terminal-lineage');
  const isEshkolSse1MultiLaw = (
    execution?.backend === 'eshkol-sse1'
    && fused?.engineBackend === 'eshkol-sse1'
    && fused?.multiLawSse1 === true
  );
  const thermoBufferUpdatedOk = (isEshkolSse1MultiLaw && fused?.thermoBufferUpdated === true)
    ? (
      Boolean(nextSphUpload?.thermoBuffer)
      && nextSphUpload.thermoBuffer !== sourceSphUpload?.thermoBuffer
    )
    : (nextSphUpload?.thermoBuffer === sourceSphUpload?.thermoBuffer);
  if (
    nextSphUpload?.stateBuffer === sourceSphUpload?.stateBuffer
    || nextMlsUpload?.mechanicsBuffer === sourceMlsUpload?.mechanicsBuffer
    || !thermoBufferUpdatedOk
    || nextSphUpload?.identityBuffer !== sourceSphUpload?.identityBuffer
  ) failures.push('terminal-buffer-family');
  if (
    exactBuffers.length !== 4
    || new Set(exactBuffers).size !== 4
    || exactBuffers.some((buffer) => webGpuBufferDevice(buffer) !== device)
  ) failures.push('terminal-buffer-device');
  if (
    (!isEshkolSse1MultiLaw && !workerTier0LawsQuiescentPhaseCarrierPlan(phaseCarrierPlan))
    || !phaseCarrierPlan
    || !(isEshkolSse1MultiLaw
      ? workerEshkolSse1PhaseCarrierPlanMatchesParticleFamily(
        phaseCarrierPlan,
        nextSphUpload,
        nextMlsUpload
      )
      : workerTier0PhaseCarrierPlanMatchesParticleFamily(
        phaseCarrierPlan,
        nextSphUpload,
        nextMlsUpload
      ))
    || (!isEshkolSse1MultiLaw && !workerTier0LawsQuiescentPhaseCarrierPlan(
      nextSphUpload?.phaseCarrierPlan
    ))
    || (!isEshkolSse1MultiLaw && !workerTier0LawsQuiescentPhaseCarrierPlan(
      nextMlsUpload?.phaseCarrierPlan
    ))
    || !phaseCarrierPlansEqual(
      phaseCarrierPlan,
      nextSphUpload?.phaseCarrierPlan
    )
    || !phaseCarrierPlansEqual(
      phaseCarrierPlan,
      nextMlsUpload?.phaseCarrierPlan
    )
  ) failures.push('phase-carrier-plan');
  if (
    sourceSphUpload?.identityBuffer
    && (
      fused?.continuationOwnershipTransferDeferred !== true
      || nextSphUpload?.ownsIdentityBuffer !== false
      || nextSphUpload?.identityOwnership
        !== 'deferred-source-to-continuation-transfer'
    )
  ) failures.push('identity-ownership-deferral');
  if (
    fused?.submittedCleanupOwnership !== 'caller-terminal-fence'
    || fused?.submittedCleanupRegistrationCount !== 1
    || registeredSubmittedCleanupCount !== 1
    || rejectedSubmittedCleanupCount !== 0
  ) failures.push('submitted-cleanup-ownership');
  return {
    valid: failures.length === 0,
    failures,
    finalStep,
    fused,
    preflight,
    nextUploads,
    nextSphUpload,
    nextMlsUpload,
    sourceLineage,
    targetLineage,
    exactBuffers
  };
}

export function releaseWorkerResidentScheduleUnconsumedStepEpochRecord(
  record,
  stepSeal,
  {
    releaseSuccessorLease = false,
    queueOrderedAfterLastSubmission = false,
    releaseSuccessorLeaseQuietlyFn = () => {}
  } = {}
) {
  const lane = record?.schroederLane || null;
  if (!stepSeal || !lane?.epochGeneration || lane.epochConsumed === true) {
    return { required: false, confirmed: true, scheduled: false };
  }
  if (lane.epochSeal?.generationId !== stepSeal.generationId) {
    return { required: true, confirmed: false, scheduled: false };
  }
  const generation = lane.epochGeneration;
  if (releaseSuccessorLease) {
    releaseSuccessorLeaseQuietlyFn(
      lane.successorConsumption,
      lane.device
    );
    lane.successorConsumption = null;
  }
  let scheduled = false;
  try {
    scheduled = queueOrderedAfterLastSubmission
      && canReleaseSchroederSpatialEpochGenerationQueueOrderedAfterFinalConsumer(
        generation,
        lane.device
      )
      ? releaseSchroederSpatialEpochGenerationQueueOrderedAfterFinalConsumer(
          generation,
          lane.device
        ) === true
      : releaseSchroederSpatialEpochGenerationAfterQueue(
          generation,
          lane.device
        ) === true;
  } catch {
    scheduled = false;
  }
  const confirmed = Boolean(
    scheduled
    || generation.releaseScheduled === true
    || generation.releasePromise != null
    || generation.execution?.released === true
  );
  lane.epochConsumed = confirmed;
  lane.epochReleasedWithoutMechanicsStep = confirmed;
  lane.epochReleaseScheduled = confirmed;
  lane.epochReleasePromise = generation.releasePromise ?? null;
  return { required: true, confirmed, scheduled };
}

export function advanceWorkerScheduleChainBatchStepState({
  stepOrdinal,
  stepCount,
  residentStepSummary
} = {}) {
  const expectedMaxBatchSteps = Math.max(1, stepCount - (stepOrdinal - 1));
  if (residentStepSummary?.levelChainMechanicsEnabled !== true) {
    return Object.freeze({
      valid: true,
      isChainBatch: false,
      chainBatchAttemptedSteps: null,
      chainBatchCompletedSteps: null,
      expectedMaxBatchSteps,
      completedStepCount: stepOrdinal,
      nextStepOrdinal: stepOrdinal,
      chainBatchScheduleCompleted: false
    });
  }
  const hasAttempted = residentStepSummary.chainBatchAttemptedStepCount !== undefined
    && residentStepSummary.chainBatchAttemptedStepCount !== null;
  const attemptedRaw = residentStepSummary.chainBatchAttemptedStepCount;
  if (hasAttempted && (!Number.isSafeInteger(attemptedRaw) || attemptedRaw < 1)) {
    return Object.freeze({
      valid: false,
      reason: 'schedule-chain-batch-step-count-invalid',
      chainBatchAttemptedSteps: attemptedRaw,
      chainBatchStepCount: residentStepSummary.chainBatchStepCount ?? null,
      expectedMaxBatchSteps
    });
  }
  const chainBatchAttemptedSteps = hasAttempted ? attemptedRaw : null;
  const hasStepCount = residentStepSummary.chainBatchStepCount !== undefined
    && residentStepSummary.chainBatchStepCount !== null;
  const upperBound = chainBatchAttemptedSteps != null
    ? Math.min(expectedMaxBatchSteps, chainBatchAttemptedSteps)
    : expectedMaxBatchSteps;
  if (hasAttempted || hasStepCount) {
    const acceptedRaw = residentStepSummary.chainBatchStepCount;
    if (!Number.isSafeInteger(acceptedRaw) || acceptedRaw < 1 || acceptedRaw > upperBound) {
      return Object.freeze({
        valid: false,
        reason: 'schedule-chain-batch-step-count-invalid',
        chainBatchAttemptedSteps,
        chainBatchStepCount: acceptedRaw ?? null,
        expectedMaxBatchSteps: upperBound
      });
    }
    const completedStepCount = (stepOrdinal - 1) + acceptedRaw;
    return Object.freeze({
      valid: true,
      isChainBatch: true,
      chainBatchAttemptedSteps,
      chainBatchCompletedSteps: acceptedRaw,
      expectedMaxBatchSteps: upperBound,
      completedStepCount,
      nextStepOrdinal: completedStepCount,
      chainBatchScheduleCompleted: completedStepCount >= stepCount
    });
  }
  return Object.freeze({
    valid: true,
    isChainBatch: false,
    chainBatchAttemptedSteps: null,
    chainBatchCompletedSteps: null,
    expectedMaxBatchSteps,
    completedStepCount: stepOrdinal,
    nextStepOrdinal: stepOrdinal,
    chainBatchScheduleCompleted: false
  });
}

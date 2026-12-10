import {
  SCHROEDER_CROSS_LEVEL_REFLUX_LEDGER_HEADER_WORDS,
  decodeSchroederCrossLevelRefluxTerminalHeader
} from '../../ulg-gpu-abi/src/schroederCrossLevelRefluxLedger.js';
import {
  SCHROEDER_FROZEN_SPATIAL_KEY_CHURN_BYTE_LENGTH,
  decodeSchroederFrozenSpatialKeyChurnRecord
} from '../../ulg-gpu-abi/src/schroederFrozenSpatialKeyChurn.js';
import {
  ULG_SCHROEDER_FROZEN_SPATIAL_KEY_CHURN_COPY_SCHEMA
} from '../runtime/sph/schroederFrozenLevelAssignmentRefreshGpu.js';
import {
  SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_BYTE_LENGTH,
  SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_GROUP_CAPACITY,
  SCHROEDER_FUSED_TERMINAL_REFLUX_REFINEMENT_LADDER,
  ULG_SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_COPY_SCHEMA,
  ULG_SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_GROUP_COPY_SCHEMA,
  isSchroederFusedTerminalRefluxHeaderFullyAdmitted
} from '../runtime/sph/schroederFusedFineSubstepGpu.js';
import {
  WORKER_GPU_MAP_MODE
} from './ulgMechanicsWorkerTransportAndSnapshotHelpers.js';
import {
  SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS,
  WORKER_RESIDENT_SCHEDULE_PRIVATE_STAGE_RESULT_SCHEMA,
  WORKER_SCHROEDER_SPATIAL_EPOCH_STAGE_ID,
  workerResidentScheduleError,
  workerResidentScheduleNowMs
} from './ulgMechanicsWorkerScheduleValidationAndQuarantine.js';

export const WORKER_RESIDENT_SCHEDULE_QUEUE_DRAIN_INTERVAL_STEPS_DEFAULT = 16;
export const WORKER_RESIDENT_SCHEDULE_TERMINAL_REFLUX_RECEIPT_SCHEMA_DEFAULT =
  'peercompute.ulg.worker-resident-schedule-terminal-reflux-receipt.v0';
export const WORKER_RESIDENT_SCHEDULE_SPATIAL_KEY_CHURN_OBSERVATION_SCHEMA_DEFAULT =
  'peercompute.ulg.worker-resident-schedule-spatial-key-churn-observation.v0';

export const WORKER_TERMINAL_REFLUX_GROUP_BYTE_LENGTH =
  SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_GROUP_CAPACITY
  * SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_BYTE_LENGTH;

export function requireWorkerResidentScheduleDeferredStageAdmission(result, {
  scheduleId,
  stepOrdinal,
  stageId,
  laneId,
  stateKey
} = {}) {
  const privateStage = result?.privateWorkerResidentScheduleStage ?? null;
  const expectedRetainedBufferRefCount =
    stageId === WORKER_SCHROEDER_SPATIAL_EPOCH_STAGE_ID ? 3 : 4;
  if (
    privateStage?.schema
      !== WORKER_RESIDENT_SCHEDULE_PRIVATE_STAGE_RESULT_SCHEMA
    || privateStage.status
      !== 'worker-resident-schedule-private-stage-result-ready'
    || privateStage.stageId !== stageId
    || privateStage.scheduleId !== scheduleId
    || privateStage.laneId !== laneId
    || privateStage.stateKey !== stateKey
    || privateStage.cloneableResultReturned !== false
    || privateStage.copyBudgetComputed !== false
    || privateStage.gasPressureTransportGraphInspected !== false
    || privateStage.retainedRefEnumeration
      !== 'canonical-stage-descriptors'
    || privateStage.retainedBufferRefCount
      !== (result?.retainedBufferRefs?.length ?? -1)
    || privateStage.retainedBufferRefCount
      !== expectedRetainedBufferRefCount
    || result?.value?.workerResidentStage !== privateStage
  ) {
    throw workerResidentScheduleError(
      'schedule-private-stage-result-missing',
      `${stageId || 'unknown-stage'} did not return the exact private schedule stage result`,
      { scheduleId, stepOrdinal, stageId }
    );
  }
  const fence = result?.gpuFence || result?.value?.gpuFence || null;
  if (
    result?.value?.backend !== 'webgpu'
    || fence?.required !== true
    || fence?.fenceSatisfied !== false
    || fence?.residentScheduleTerminalFenceDeferred !== true
    || fence?.queueCompletionMethod !== 'same-worker-webgpu-queue-in-order'
  ) {
    throw workerResidentScheduleError(
      'schedule-stage-terminal-fence-deferral-missing',
      `${stageId || 'unknown-stage'} did not return the private WebGPU schedule deferral attestation`,
      { scheduleId, stepOrdinal, stageId }
    );
  }
  return fence;
}

export async function completeWorkerResidentScheduleQueueDrainCheckpoint({
  workerDevice,
  scheduleId,
  laneId,
  stateKey,
  completedStepCount,
  fencePromise = null,
  checkpointIntervalSteps = WORKER_RESIDENT_SCHEDULE_QUEUE_DRAIN_INTERVAL_STEPS_DEFAULT
} = {}) {
  const normalizedCompletedStepCount = Math.max(
    0,
    Math.floor(Number(completedStepCount) || 0)
  );
  const queue = workerDevice?.queue || null;
  const base = {
    schema: 'peercompute.compute.gpu-fence-report.v0',
    required: true,
    source: 'ulg-mechanics-resident-stage-worker',
    scope: 'resident-schedule-queue-drain-checkpoint',
    terminalScheduleFence: false,
    scheduleId,
    laneId,
    stateKey,
    completedStepCount: normalizedCompletedStepCount,
    checkpointIntervalSteps,
    authorityAdmissionReady: false,
    stateManagerCommitReady: false
  };
  if (typeof queue?.onSubmittedWorkDone !== 'function') {
    return {
      ...base,
      fenceSatisfied: false,
      status: 'worker-queue-drain-checkpoint-unavailable',
      reason: 'worker-webgpu-device-queue-missing-at-resident-schedule-checkpoint',
      queueCompletionStatus: 'queue-completion-unavailable',
      queueCompletionMethod: null
    };
  }
  const startedAtMs = workerResidentScheduleNowMs();
  try {
    await (fencePromise ?? queue.onSubmittedWorkDone());
  } catch (error) {
    return {
      ...base,
      fenceSatisfied: false,
      status: 'gpu-queue-drain-checkpoint-unsatisfied',
      reason: 'resident-schedule-checkpoint-worker-queue-completion-error',
      queueCompletionStatus: 'queue-completion-error',
      queueCompletionMethod: 'worker-device.queue.onSubmittedWorkDone',
      queueCompletionErrorName: error instanceof Error ? error.name : null,
      queueCompletionErrorMessage:
        error instanceof Error ? error.message : String(error),
      elapsedMs: Math.max(0, workerResidentScheduleNowMs() - startedAtMs)
    };
  }
  return {
    ...base,
    fenceSatisfied: true,
    status: 'gpu-queue-drain-checkpoint-satisfied',
    reason: 'resident-schedule-checkpoint-worker-queue-completion-evidenced',
    queueCompletionStatus: 'queue-work-completed',
    queueCompletionMethod: 'worker-device.queue.onSubmittedWorkDone',
    elapsedMs: Math.max(0, workerResidentScheduleNowMs() - startedAtMs)
  };
}

export function failedQueueDrainCheckpointTerminalFence(checkpoint, {
  scheduleId,
  laneId,
  stateKey,
  completedStepCount
} = {}) {
  return {
    schema: 'peercompute.compute.gpu-fence-report.v0',
    required: true,
    source: 'ulg-mechanics-resident-stage-worker',
    scope: 'resident-schedule-terminal',
    terminalScheduleFence: true,
    terminalDerivedFromQueueDrainCheckpoint: true,
    scheduleId,
    laneId,
    stateKey,
    completedStepCount: Math.max(
      0,
      Math.floor(Number(completedStepCount) || 0)
    ),
    fenceSatisfied: false,
    status: 'gpu-fence-unsatisfied',
    reason: 'resident-schedule-queue-drain-checkpoint-unsatisfied',
    queueCompletionStatus:
      checkpoint?.queueCompletionStatus || 'queue-completion-error',
    queueCompletionMethod: checkpoint?.queueCompletionMethod || null,
    queueCompletionErrorName: checkpoint?.queueCompletionErrorName || null,
    queueCompletionErrorMessage:
      checkpoint?.queueCompletionErrorMessage || checkpoint?.reason || null,
    authorityAdmissionReady: false,
    queueDrainCheckpoint: checkpoint || null
  };
}

export function terminalCflIntervalRejectTrace(decoded = null, words = null) {
  const tag = Number(decoded?.statusCaptureSentinel) >>> 0;
  if (tag === 0xffff_fffe) {
    return {
      schema: 'peercompute.ulg.schroeder-cfl-interval-reject-trace.v0',
      status: 'capture-interrupted-before-tag-publication',
      tag,
      headerEvidenceRepurposed: true,
      rawPayloadWords: null
    };
  }
  if ((tag >>> 24) !== 0xc7) return null;
  const payloadWords = words instanceof Uint32Array && words.length >= 136
    ? Array.from(words.slice(125, 136), (value) => value >>> 0)
    : null;
  const payloadFloats = payloadWords == null
    ? null
    : Array.from(new Float32Array(Uint32Array.from(payloadWords).buffer));
  const stageCode = (tag >>> 22) & 0x3;
  const stage = [
    'fine-validator',
    'coarse-validator',
    'global-interval-seal',
    'unknown'
  ][stageCode];
  const priorRegimeCode = (tag >>> 17) & 0x3;
  const priorRegime = [
    'inside-numeric-guard',
    'inside-physical-audit-band',
    'outside-physical-audit',
    'invalid-or-not-applicable'
  ][priorRegimeCode];
  const base = {
    schema: 'peercompute.ulg.schroeder-cfl-interval-reject-trace.v0',
    status: payloadFloats == null
      ? 'capture-tag-published-payload-unavailable'
      : 'capture-complete',
    tag,
    stage,
    stageCode,
    phaseIntervalValid: ((tag >>> 21) & 1) === 1,
    fullIntervalValid: ((tag >>> 20) & 1) === 1,
    localIntervalOverlap: ((tag >>> 19) & 1) === 1,
    priorRegime,
    priorRegimeCode,
    fieldOrdinalOverflow: ((tag >>> 16) & 1) === 1,
    fieldOrdinal: stageCode === 2 ? null : tag & 0xffff,
    headerEvidenceRepurposed: true,
    rawPayloadWords: payloadWords
  };
  if (payloadFloats == null) return base;
  if (stageCode === 2) {
    return {
      ...base,
      globalAlphaInterval: {
        lower: payloadFloats[0],
        upper: payloadFloats[1]
      }
    };
  }
  return {
    ...base,
    priorVelocityMPerS: payloadFloats.slice(0, 3),
    phaseDeltaVelocityMPerS: payloadFloats.slice(3, 6),
    fullDeltaVelocityMPerS: payloadFloats.slice(6, 9),
    maximumVelocityMPerS: payloadFloats[9],
    correctionCeilingMPerS: payloadFloats[10]
  };
}

export function terminalRefluxReceiptDiagnostic(decoded = null, words = null) {
  if (!decoded) return null;
  const cflIntervalRejectTrace = terminalCflIntervalRejectTrace(
    decoded,
    words
  );
  return {
    structuralValid: decoded.structuralValid === true,
    admitted: decoded.admitted === true,
    terminalAdmitted: decoded.terminalAdmitted === true,
    failClosed: decoded.failClosed === true,
    statusFlags: decoded.statusFlags ?? null,
    phase: decoded.phase ?? null,
    completionOrdinal: decoded.completionOrdinal ?? null,
    committedFineSubstepCount:
      decoded.committedFineSubstepCount ?? null,
    consumedFineSubstepCount:
      decoded.consumedFineSubstepCount ?? null,
    fineSubstepCount: decoded.fineSubstepCount ?? null,
    fineLevel: decoded.fineLevel ?? null,
    coarseLevel: decoded.coarseLevel ?? null,
    macroOwnerId: decoded.macroOwnerId ?? null,
    macroOwnerGeneration: decoded.macroOwnerGeneration ?? null,
    terminalReceiptState: decoded.terminalReceiptState ?? null,
    terminalReceiptToken: decoded.terminalReceiptToken ?? null,
    publicationToken: decoded.publicationToken ?? null,
    mutationRollbackCount: decoded.mutationRollbackCount ?? null,
    correctionClampCount: decoded.correctionClampCount ?? null,
    cflRejectCount: decoded.cflRejectCount ?? null,
    invalidCount: decoded.invalidCount ?? null,
    keyMismatchCount: decoded.keyMismatchCount ?? null,
    routeRejectCount: decoded.routeRejectCount ?? null,
    boundaryRejectCount: decoded.boundaryRejectCount ?? null,
    chartRejectCount: decoded.chartRejectCount ?? null,
    positivityStatus: decoded.positivityStatus ?? null,
    cflStatus: decoded.cflStatus ?? null,
    massComStatus: decoded.massComStatus ?? null,
    momentumStatus: decoded.momentumStatus ?? null,
    angularMomentumStatus: decoded.angularMomentumStatus ?? null,
    energyStatus: decoded.energyStatus ?? null,
    capturedOperationCount: decoded.capturedOperationCount ?? null,
    expectedOperationCount: decoded.expectedOperationCount ?? null,
    finalP2gAuthorityStatus: decoded.finalP2gAuthorityStatus ?? null,
    finalG2pAuthorityStatus: decoded.finalG2pAuthorityStatus ?? null,
    particleHeatStatus: decoded.particleHeatStatus ?? null,
    exactCountStatus: decoded.exactCountStatus ?? null,
    publicationStatus: decoded.publicationStatus ?? null,
    authorityRejectCount: decoded.authorityRejectCount
      ? { ...decoded.authorityRejectCount }
      : null,
    receiptRejectCount: decoded.receiptRejectCount
      ? { ...decoded.receiptRejectCount }
      : null,
    fineReceiptConsumeCount: decoded.fineReceiptConsumeCount ?? null,
    coarseReceiptConsumeCount: decoded.coarseReceiptConsumeCount ?? null,
    localHeatStatus: decoded.heatSplit?.localHeatStatus ?? null,
    routeHeatStatus: decoded.heatSplit?.routeHeatStatus ?? null,
    statusCaptureSentinel: decoded.statusCaptureSentinel ?? null,
    statusCaptureMissingCount:
      cflIntervalRejectTrace == null
        ? decoded.statusCaptureMissingCount ?? null
        : null,
    cflIntervalRejectTrace,
    headerEvidenceRepurposed:
      cflIntervalRejectTrace?.headerEvidenceRepurposed === true,
    maxFineCflRatio: decoded.maxFineCflRatio ?? null,
    maxCoarseCflRatio: decoded.maxCoarseCflRatio ?? null,
    operatorSplitValid: cflIntervalRejectTrace == null
      ? decoded.operatorSplit?.valid === true
      : null,
    phaseVolumeTransportValid:
      cflIntervalRejectTrace == null
        ? decoded.phaseVolumeTransport?.valid === true
        : null,
    ambientBoundaryValid: cflIntervalRejectTrace == null
      ? decoded.ambientBoundary?.valid === true
      : null
  };
}

export function cloneWorkerTerminalRefluxReceiptGroup(group) {
  const scalars = (source, fields) => Object.fromEntries(fields.map(
    (field) => [field, source?.[field] ?? null]
  ));
  return {
    ...scalars(group, [
      'schema', 'status', 'scheduleId', 'laneId', 'stateKey', 'stepOrdinal',
      'targetOffsetBytes', 'targetByteLength', 'childCount',
      'outerCompletionOrdinal', 'outerMacroDt', 'summedMacroDt'
    ]),
    outerIdentity: scalars(group?.outerIdentity,
      SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS),
    publicClock: scalars(group?.publicClock, [
      'physicsTick', 'physicsSubstep', 'step', 'time',
      'sourceSlot', 'slot', 'nextSlot'
    ]),
    children: Array.isArray(group?.children)
      && group.children.length <= SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_GROUP_CAPACITY
      ? group.children.map((child) => ({
          ...scalars(child, [
            'schema', 'status', 'scheduleId', 'laneId', 'stateKey',
            'stepOrdinal', 'childOrdinal', 'targetOffsetBytes',
            'targetByteLength', 'completionOrdinal', 'macroOwnerId',
            'ownerGeneration', 'rootGenerationId', 'macroDt', 'fineDt',
            'fineSubstepCount', 'fineLevel', 'coarseLevel',
            'queueSubmissionStatus'
          ]),
          sourceIdentity: scalars(child?.sourceIdentity,
            SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS)
        }))
      : null
  };
}

export function workerTerminalRefluxGroupMatchesExpectation(group, expectation) {
  const count = group?.childCount;
  const outerDt = expectation?.expectedOuterMacroDt;
  const baseOffset = (expectation?.stepOrdinal - 1)
    * WORKER_TERMINAL_REFLUX_GROUP_BYTE_LENGTH;
  const positiveFinite = (value) => typeof value === 'number'
    && Number.isFinite(value) && value > 0;
  const u32 = (value, minimum = 0) => Number.isSafeInteger(value)
    && value >= minimum && value <= 0xffff_ffff && !Object.is(value, -0);
  const identityValid = (identity) => SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS.every(
    (field) => u32(identity?.[field])
  );
  const clock = group?.publicClock;
  if (
    group?.schema !== ULG_SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_GROUP_COPY_SCHEMA
    || group.status !== 'terminal-reflux-group-copies-submitted-unverified'
    || group.scheduleId !== expectation?.scheduleId
    || group.laneId !== expectation?.laneId
    || group.stateKey !== expectation?.stateKey
    || group.stepOrdinal !== expectation?.stepOrdinal
    || group.targetOffsetBytes !== baseOffset
    || group.targetByteLength !== WORKER_TERMINAL_REFLUX_GROUP_BYTE_LENGTH
    || (count !== 1 && !SCHROEDER_FUSED_TERMINAL_REFLUX_REFINEMENT_LADDER.includes(count))
    || !Array.isArray(group.children) || group.children.length !== count
    || !u32(group.outerCompletionOrdinal, 1)
    || group.outerCompletionOrdinal !== expectation.expectedOuterCompletionOrdinal
    || !identityValid(group.outerIdentity)
    || !SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS.every((field) => (
      group.outerIdentity[field] === expectation.expectedOuterIdentity?.[field]
    ))
    || !positiveFinite(outerDt)
    || !Object.is(group.outerMacroDt, outerDt)
    || !Object.is(group.summedMacroDt, outerDt)
    || !u32(clock?.physicsTick, 1)
    || clock.physicsTick !== group.outerIdentity.physicsTick + 1
    || !Object.is(clock.physicsSubstep, 0)
    || !u32(clock.step, 1)
    || typeof clock.time !== 'number' || !Number.isFinite(clock.time) || clock.time < 0
    || (clock.sourceSlot !== 0 && clock.sourceSlot !== 1)
    || clock.slot !== (clock.sourceSlot ^ 1)
    || clock.nextSlot !== clock.slot
    || !Object.keys(clock).every((field) => (
      Object.is(clock[field], expectation.expectedPublicClock?.[field])
    ))
  ) return false;
  const owners = new Set();
  for (let index = 0; index < count; index += 1) {
    const child = group.children[index];
    const ownerKey = `${child?.macroOwnerId}:${child?.ownerGeneration}`;
    if (
      child?.schema !== ULG_SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_COPY_SCHEMA
      || child.status !== 'terminal-reflux-header-copy-submitted-unverified'
      || child.queueSubmissionStatus !== 'copy-submitted-unverified'
      || child.scheduleId !== group.scheduleId || child.laneId !== group.laneId
      || child.stateKey !== group.stateKey || child.stepOrdinal !== group.stepOrdinal
      || child.childOrdinal !== index + 1
      || child.targetOffsetBytes !== baseOffset
        + index * SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_BYTE_LENGTH
      || child.targetByteLength !== SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_BYTE_LENGTH
      || !['completionOrdinal', 'macroOwnerId', 'ownerGeneration', 'rootGenerationId']
        .every((field) => u32(child[field], 1))
      || child.rootGenerationId !== child.completionOrdinal
      || owners.has(ownerKey)
      || (count === 1 && child.completionOrdinal !== group.outerCompletionOrdinal)
      || (count !== 1 && child.completionOrdinal === group.outerCompletionOrdinal)
      || child.fineSubstepCount !== expectation.expectedFineSubstepCount
      || child.fineLevel !== expectation.expectedFineLevel
      || child.coarseLevel !== expectation.expectedCoarseLevel
      || !positiveFinite(child.macroDt) || !positiveFinite(child.fineDt)
      || !Object.is(child.macroDt, outerDt / count)
      || !Object.is(child.fineDt, child.macroDt / child.fineSubstepCount)
      || !identityValid(child.sourceIdentity)
      || child.sourceIdentity.physicsTick !== group.outerIdentity.physicsTick
      || (index === 0 && !SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS.every((field) => (
        child.sourceIdentity[field] === group.outerIdentity[field]
      )))
    ) return false;
    owners.add(ownerKey);
  }
  return Object.is((outerDt / count) * count, outerDt);
}

export async function readWorkerResidentScheduleTerminalRefluxReceipt({
  required = false,
  buffer = null,
  expectations = [],
  scheduleId,
  laneId,
  stateKey,
  completedStepCount,
  gpuMapMode = WORKER_GPU_MAP_MODE,
  receiptSchema = WORKER_RESIDENT_SCHEDULE_TERMINAL_REFLUX_RECEIPT_SCHEMA_DEFAULT
} = {}) {
  const expectedStepCount = Math.max(
    0,
    Math.floor(Number(completedStepCount) || 0)
  );
  const base = {
    schema: receiptSchema,
    required: required === true,
    scheduleId,
    laneId,
    stateKey,
    expectedStepCount,
    observedStepCount: 0,
    admittedStepCount: 0,
    firstRejectedStepOrdinal: null,
    allStepsAdmitted: required !== true
  };
  if (required !== true) {
    return {
      ...base,
      status: 'terminal-reflux-receipt-not-required',
      reason: null
    };
  }
  const expectedByteLength = expectedStepCount
    * WORKER_TERMINAL_REFLUX_GROUP_BYTE_LENGTH;
  const expectationCount = Array.isArray(expectations)
    ? expectations.length
    : 0;
  if (
    expectedStepCount < 1
    || !buffer
    || buffer.destroyed === true
    || !Array.isArray(expectations)
    || expectationCount !== expectedStepCount
    || Number(buffer.size) < expectedByteLength
    || typeof buffer.mapAsync !== 'function'
    || typeof buffer.getMappedRange !== 'function'
  ) {
    return {
      ...base,
      status: 'terminal-reflux-receipt-rejected',
      reason: 'terminal-reflux-receipt-ring-incomplete',
      firstRejectedStepOrdinal:
        expectationCount < expectedStepCount
          ? expectationCount + 1
          : 1
    };
  }
  let copiedBytes = null;
  try {
    await buffer.mapAsync(gpuMapMode.READ, 0, expectedByteLength);
    const mapped = buffer.getMappedRange(0, expectedByteLength);
    copiedBytes = new Uint8Array(mapped).slice();
  } catch (error) {
    return {
      ...base,
      status: 'terminal-reflux-receipt-rejected',
      reason: 'terminal-reflux-receipt-map-failed',
      mapErrorName: error instanceof Error ? error.name : null,
      mapErrorMessage: error instanceof Error ? error.message : String(error),
      firstRejectedStepOrdinal: 1
    };
  } finally {
    try { buffer.unmap?.(); } catch {}
  }
  let admittedStepCount = 0;
  let observedChildCount = 0;
  let admittedChildCount = 0;
  let firstRejectedStepOrdinal = null;
  let firstRejectedChildOrdinal = null;
  let firstRejectedDiagnostic = null;
  for (let index = 0; index < expectations.length; index += 1) {
    const expectation = expectations[index] ?? null;
    const stepOrdinal = index + 1;
    const group = expectation?.copyReceipt ?? null;
    let admitted = expectation?.stepOrdinal === stepOrdinal
      && workerTerminalRefluxGroupMatchesExpectation(group, {
        ...expectation, scheduleId, laneId, stateKey
      });
    const children = Array.isArray(group?.children)
      && group.children.length <= SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_GROUP_CAPACITY
      ? group.children : [];
    for (let childIndex = 0; childIndex < children.length; childIndex += 1) {
      const child = children[childIndex];
      const offset = index * WORKER_TERMINAL_REFLUX_GROUP_BYTE_LENGTH
        + childIndex * SCHROEDER_FUSED_TERMINAL_REFLUX_RECEIPT_BYTE_LENGTH;
      const words = new Uint32Array(
        copiedBytes.buffer,
        copiedBytes.byteOffset + offset,
        SCHROEDER_CROSS_LEVEL_REFLUX_LEDGER_HEADER_WORDS
      );
      const decoded = decodeSchroederCrossLevelRefluxTerminalHeader(words);
      observedChildCount += 1;
      const childAdmitted = Boolean(
        isSchroederFusedTerminalRefluxHeaderFullyAdmitted(decoded, {
          expectedFineSubstepCount: expectation.expectedFineSubstepCount
        })
        && decoded.completionOrdinal === child.completionOrdinal
        && decoded.macroOwnerId === child.macroOwnerId
        && decoded.macroOwnerGeneration === child.ownerGeneration
        && decoded.fineSubstepCount === child.fineSubstepCount
        && decoded.fineLevel === child.fineLevel
        && decoded.coarseLevel === child.coarseLevel
      );
      if (childAdmitted) admittedChildCount += 1;
      else {
        admitted = false;
        if (firstRejectedStepOrdinal == null) {
          firstRejectedStepOrdinal = stepOrdinal;
          firstRejectedChildOrdinal = childIndex + 1;
          firstRejectedDiagnostic = {
            ...terminalRefluxReceiptDiagnostic(decoded, words),
            childOrdinal: childIndex + 1,
            childCount: group.childCount,
            macroDt: child.macroDt,
            fineDt: child.fineDt,
            rootGenerationId: child.rootGenerationId
          };
        }
      }
    }
    if (admitted) {
      admittedStepCount += 1;
    } else if (firstRejectedStepOrdinal == null) {
      firstRejectedStepOrdinal = stepOrdinal;
      firstRejectedDiagnostic = { reason: 'terminal-reflux-group-invalid' };
    }
  }
  const allStepsAdmitted = admittedStepCount === expectedStepCount
    && firstRejectedStepOrdinal == null;
  return {
    ...base,
    status: allStepsAdmitted
      ? 'terminal-reflux-schedule-receipt-admitted'
      : 'terminal-reflux-receipt-rejected',
    reason: allStepsAdmitted
      ? null
      : 'one-or-more-terminal-reflux-headers-rejected',
    observedStepCount: expectations.length,
    admittedStepCount,
    observedChildCount,
    admittedChildCount,
    firstRejectedStepOrdinal,
    firstRejectedChildOrdinal,
    firstRejectedDiagnostic,
    allStepsAdmitted
  };
}

export async function readWorkerResidentScheduleSpatialKeyChurnObservation({
  requested = false,
  applicable = false,
  buffer = null,
  expectations = [],
  scheduleId,
  laneId,
  stateKey,
  completedStepCount,
  fineSubstepCount,
  gpuMapMode = WORKER_GPU_MAP_MODE,
  observationSchema = WORKER_RESIDENT_SCHEDULE_SPATIAL_KEY_CHURN_OBSERVATION_SCHEMA_DEFAULT
} = {}) {
  const expectedStepCount = Math.max(
    0,
    Math.floor(Number(completedStepCount) || 0)
  );
  const expectedFineSubstepCount = Math.max(
    0,
    Math.floor(Number(fineSubstepCount) || 0)
  );
  const expectedRecordCount = expectedStepCount * expectedFineSubstepCount;
  const base = {
    schema: observationSchema,
    requested: requested === true,
    diagnosticOnly: true,
    authorityBearing: false,
    scheduleId,
    laneId,
    stateKey,
    applicable: applicable === true,
    sampleStage: 'frozen-fine-substep-position-refresh',
    aggregationCadence:
      'gpu-every-fine-refresh-host-once-after-schedule-terminal-fence',
    expectedStepCount,
    expectedFineSubstepCount,
    expectedRecordCount,
    observedRecordCount: 0,
    ready: requested !== true
  };
  if (requested !== true) {
    return {
      ...base,
      status: 'spatial-key-churn-observation-not-requested',
      reason: null,
      diagnosticCost: {
        additionalQueueSubmissionCount: 0,
        additionalHostQueueFenceCount: 0,
        mapAsyncCount: 0,
        readbackByteLength: 0,
        fullParticleReadbackPerformed: false
      }
    };
  }
  if (applicable !== true) {
    return {
      ...base,
      status: 'spatial-key-churn-observation-not-applicable',
      reason: 'route-has-no-canonical-frozen-fine-refresh',
      ready: true,
      diagnosticCost: {
        additionalQueueSubmissionCount: 0,
        additionalHostQueueFenceCount: 0,
        mapAsyncCount: 0,
        readbackByteLength: 0,
        fullParticleReadbackPerformed: false
      }
    };
  }
  const expectedByteLength =
    expectedRecordCount * SCHROEDER_FROZEN_SPATIAL_KEY_CHURN_BYTE_LENGTH;
  if (
    expectedRecordCount < 1
    || !buffer
    || buffer.destroyed === true
    || !Array.isArray(expectations)
    || expectations.length !== expectedRecordCount
    || Number(buffer.size) < expectedByteLength
    || typeof buffer.mapAsync !== 'function'
    || typeof buffer.getMappedRange !== 'function'
  ) {
    return {
      ...base,
      status: 'spatial-key-churn-observation-rejected',
      reason: 'spatial-key-churn-ring-incomplete',
      diagnosticCost: {
        additionalQueueSubmissionCount: 0,
        additionalHostQueueFenceCount: 0,
        mapAsyncCount: 0,
        readbackByteLength: 0,
        fullParticleReadbackPerformed: false
      }
    };
  }
  let copiedBytes = null;
  try {
    await buffer.mapAsync(gpuMapMode.READ, 0, expectedByteLength);
    copiedBytes = new Uint8Array(
      buffer.getMappedRange(0, expectedByteLength)
    ).slice();
  } catch (error) {
    return {
      ...base,
      status: 'spatial-key-churn-observation-rejected',
      reason: 'spatial-key-churn-map-failed',
      mapErrorName: error instanceof Error ? error.name : null,
      mapErrorMessage: error instanceof Error ? error.message : String(error),
      diagnosticCost: {
        additionalQueueSubmissionCount: 0,
        additionalHostQueueFenceCount: 0,
        mapAsyncCount: 1,
        readbackByteLength: expectedByteLength,
        fullParticleReadbackPerformed: false
      }
    };
  } finally {
    try { buffer.unmap?.(); } catch {}
  }
  const records = [];
  let firstRejectedRecordOrdinal = null;
  let firstRejectedDiagnostic = null;
  const sumFields = [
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
    'dormantParticleCount'
  ];
  const totals = Object.fromEntries(sumFields.map((field) => [field, 0]));
  let admittedRecordCount = 0;
  let zeroSpatialKeyChangeRecordCount = 0;
  let nonzeroSpatialKeyChangeRecordCount = 0;
  const maxAbsCellDelta = [0, 0, 0];
  for (let index = 0; index < expectedRecordCount; index += 1) {
    const recordOrdinal = index + 1;
    const offset = index * SCHROEDER_FROZEN_SPATIAL_KEY_CHURN_BYTE_LENGTH;
    const words = new Uint32Array(
      copiedBytes.buffer,
      copiedBytes.byteOffset + offset,
      SCHROEDER_FROZEN_SPATIAL_KEY_CHURN_BYTE_LENGTH
        / Uint32Array.BYTES_PER_ELEMENT
    );
    let decoded;
    try {
      decoded = decodeSchroederFrozenSpatialKeyChurnRecord(words);
    } catch (error) {
      return {
        ...base,
        status: 'spatial-key-churn-observation-rejected',
        reason: 'spatial-key-churn-record-decode-failed',
        decodedRecordCount: records.length,
        observedRecordCount: admittedRecordCount,
        firstRejectedRecordOrdinal: recordOrdinal,
        decodeErrorName: error instanceof Error ? error.name : null,
        decodeErrorMessage: error instanceof Error
          ? error.message
          : String(error),
        scheduleTotals: null,
        derived: null,
        diagnosticCost: {
          encodedIntoExistingSubmissions: true,
          additionalQueueSubmissionCount: 0,
          terminalFenceReused: true,
          additionalHostQueueFenceCount: 0,
          mapAsyncCount: 1,
          readbackByteLength: expectedByteLength,
          fullParticleReadbackPerformed: false
        }
      };
    }
    const expectation = expectations[index] ?? null;
    const copyReceipt = expectation?.copyReceipt ?? null;
    const admissionChecks = {
      expectationOrdinal:
        expectation?.recordOrdinal === recordOrdinal,
      copySchema:
        copyReceipt?.schema
          === ULG_SCHROEDER_FROZEN_SPATIAL_KEY_CHURN_COPY_SCHEMA,
      copyStatus:
        copyReceipt?.status
          === 'frozen-spatial-key-churn-copy-encoded-unverified',
      copyScheduleId: copyReceipt?.scheduleId === scheduleId,
      copyLaneId: copyReceipt?.laneId === laneId,
      copyStateKey: copyReceipt?.stateKey === stateKey,
      copyRecordOrdinal: copyReceipt?.recordOrdinal === recordOrdinal,
      copyStepOrdinal:
        copyReceipt?.stepOrdinal === expectation?.stepOrdinal,
      copyFineSubstepOrdinal:
        copyReceipt?.fineSubstepOrdinal === expectation?.fineSubstepOrdinal,
      particleCount:
        copyReceipt?.expectedParticleCount === decoded.particleCount,
      physicsSubstep:
        copyReceipt?.expectedPhysicsSubstep === decoded.fineSubstepOrdinal,
      priorPositionEpoch:
        copyReceipt?.expectedPriorPositionEpoch === decoded.priorPositionEpoch,
      successorPositionEpoch:
        copyReceipt?.expectedSuccessorPositionEpoch
          === decoded.successorPositionEpoch,
      topologyEpoch:
        copyReceipt?.expectedTopologyEpoch === decoded.topologyEpoch,
      chartEpoch: copyReceipt?.expectedChartEpoch === decoded.chartEpoch,
      levelEpoch: copyReceipt?.expectedLevelEpoch === decoded.levelEpoch,
      supportEpoch: copyReceipt?.expectedSupportEpoch === decoded.supportEpoch,
      targetOffset: copyReceipt?.targetOffsetBytes === offset,
      targetByteLength:
        copyReceipt?.targetByteLength
          === SCHROEDER_FROZEN_SPATIAL_KEY_CHURN_BYTE_LENGTH,
      structuralRecord: decoded.structuralValid === true,
      recordStepOrdinal: decoded.stepOrdinal === expectation?.stepOrdinal,
      recordFineSubstepOrdinal:
        decoded.fineSubstepOrdinal === expectation?.fineSubstepOrdinal
    };
    const failedChecks = Object.entries(admissionChecks)
      .filter(([, ready]) => ready !== true)
      .map(([name]) => name);
    const admitted = failedChecks.length === 0;
    records.push({
      ...decoded,
      recordOrdinal,
      admitted
    });
    if (!admitted && firstRejectedRecordOrdinal == null) {
      firstRejectedRecordOrdinal = recordOrdinal;
      firstRejectedDiagnostic = {
        schema:
          'peercompute.ulg.worker-resident-schedule-spatial-key-churn-rejection.v0',
        recordOrdinal,
        failedChecks,
        decoded: {
          structuralValid: decoded.structuralValid,
          countRelationsValid: decoded.countRelationsValid,
          status: decoded.status,
          flags: decoded.flags,
          stepOrdinal: decoded.stepOrdinal,
          fineSubstepOrdinal: decoded.fineSubstepOrdinal,
          particleCount: decoded.particleCount,
          visitedParticleCount: decoded.visitedParticleCount,
          priorActiveParticleCount: decoded.priorActiveParticleCount,
          successorActiveParticleCount: decoded.successorActiveParticleCount,
          comparedActiveParticleCount: decoded.comparedActiveParticleCount,
          activatedParticleCount: decoded.activatedParticleCount,
          deactivatedParticleCount: decoded.deactivatedParticleCount,
          movedParticleCount: decoded.movedParticleCount,
          spatialKeyChangedParticleCount:
            decoded.spatialKeyChangedParticleCount,
          spatialKeyUnchangedParticleCount:
            decoded.spatialKeyUnchangedParticleCount,
          invalidPriorParticleCount: decoded.invalidPriorParticleCount,
          invalidSuccessorParticleCount: decoded.invalidSuccessorParticleCount,
          dormantParticleCount: decoded.dormantParticleCount,
          priorPositionEpoch: decoded.priorPositionEpoch,
          successorPositionEpoch: decoded.successorPositionEpoch,
          topologyEpoch: decoded.topologyEpoch,
          chartEpoch: decoded.chartEpoch,
          levelEpoch: decoded.levelEpoch,
          supportEpoch: decoded.supportEpoch,
          checksum: decoded.checksum,
          expectedChecksum: decoded.expectedChecksum
        },
        copyReceipt: copyReceipt == null
          ? null
          : {
              schema: copyReceipt.schema ?? null,
              status: copyReceipt.status ?? null,
              scheduleId: copyReceipt.scheduleId ?? null,
              laneId: copyReceipt.laneId ?? null,
              stateKey: copyReceipt.stateKey ?? null,
              recordOrdinal: copyReceipt.recordOrdinal ?? null,
              stepOrdinal: copyReceipt.stepOrdinal ?? null,
              fineSubstepOrdinal: copyReceipt.fineSubstepOrdinal ?? null,
              expectedParticleCount:
                copyReceipt.expectedParticleCount ?? null,
              expectedPhysicsSubstep:
                copyReceipt.expectedPhysicsSubstep ?? null,
              expectedPriorPositionEpoch:
                copyReceipt.expectedPriorPositionEpoch ?? null,
              expectedSuccessorPositionEpoch:
                copyReceipt.expectedSuccessorPositionEpoch ?? null,
              expectedTopologyEpoch:
                copyReceipt.expectedTopologyEpoch ?? null,
              expectedChartEpoch: copyReceipt.expectedChartEpoch ?? null,
              expectedLevelEpoch: copyReceipt.expectedLevelEpoch ?? null,
              expectedSupportEpoch: copyReceipt.expectedSupportEpoch ?? null,
              targetOffsetBytes: copyReceipt.targetOffsetBytes ?? null,
              targetByteLength: copyReceipt.targetByteLength ?? null
            }
      };
    }
    if (admitted) {
      admittedRecordCount += 1;
      for (const field of sumFields) totals[field] += decoded[field];
      if (decoded.spatialKeyChangedParticleCount === 0) {
        zeroSpatialKeyChangeRecordCount += 1;
      } else {
        nonzeroSpatialKeyChangeRecordCount += 1;
      }
      for (let axis = 0; axis < 3; axis += 1) {
        maxAbsCellDelta[axis] = Math.max(
          maxAbsCellDelta[axis],
          decoded.maxAbsCellDelta[axis]
        );
      }
    }
  }
  const ready = firstRejectedRecordOrdinal == null;
  const compared = totals.comparedActiveParticleCount;
  return {
    ...base,
    status: ready
      ? 'spatial-key-churn-observation-ready'
      : 'spatial-key-churn-observation-rejected',
    reason: ready ? null : 'one-or-more-spatial-key-churn-records-rejected',
    ready,
    decodedRecordCount: records.length,
    observedRecordCount: admittedRecordCount,
    firstRejectedRecordOrdinal,
    firstRejectedDiagnostic,
    records,
    scheduleTotals: ready ? {
      ...totals,
      zeroSpatialKeyChangeRecordCount,
      nonzeroSpatialKeyChangeRecordCount,
      maxAbsCellDelta,
      descriptorChangesFrozenByConstruction: true,
      measuredDescriptorChangeFields: []
    } : null,
    derived: ready ? {
      spatialKeyChangeRatio: compared > 0
        ? totals.spatialKeyChangedParticleCount / compared
        : 0,
      zeroSpatialKeyChangeRecordRatio: records.length > 0
        ? zeroSpatialKeyChangeRecordCount / records.length
        : 0
    } : null,
    diagnosticCost: {
      encodedIntoExistingSubmissions: true,
      additionalQueueSubmissionCount: 0,
      terminalFenceReused: true,
      additionalHostQueueFenceCount: 0,
      mapAsyncCount: 1,
      readbackByteLength: expectedByteLength,
      fullParticleReadbackPerformed: false
    }
  };
}

export async function completeWorkerResidentScheduleTerminalFence({
  workerDevice,
  scheduleId,
  laneId,
  stateKey,
  completedStepCount,
  workMayHaveBeenSubmitted = false,
  terminalRefluxReceiptRequired = false,
  terminalRefluxRingBuffer = null,
  terminalRefluxExpectations = [],
  spatialKeyChurnObservationRequested = false,
  spatialKeyChurnObservationApplicable = false,
  spatialKeyChurnRingBuffer = null,
  spatialKeyChurnExpectations = [],
  spatialKeyChurnFineSubstepCount = 0,
  observationSchema = WORKER_RESIDENT_SCHEDULE_SPATIAL_KEY_CHURN_OBSERVATION_SCHEMA_DEFAULT
} = {}) {
  const normalizedCompletedStepCount = Math.max(
    0,
    Math.floor(Number(completedStepCount) || 0)
  );
  const unavailableSpatialKeyChurnObservation = (reason) => ({
    schema: observationSchema,
    requested: spatialKeyChurnObservationRequested === true,
    diagnosticOnly: true,
    authorityBearing: false,
    scheduleId,
    laneId,
    stateKey,
    applicable: spatialKeyChurnObservationApplicable === true,
    status: spatialKeyChurnObservationRequested === true
      ? 'spatial-key-churn-observation-terminal-fence-unsatisfied'
      : 'spatial-key-churn-observation-not-requested',
    reason: spatialKeyChurnObservationRequested === true ? reason : null,
    ready: spatialKeyChurnObservationRequested !== true,
    expectedStepCount: normalizedCompletedStepCount,
    expectedFineSubstepCount: spatialKeyChurnFineSubstepCount,
    expectedRecordCount:
      normalizedCompletedStepCount * spatialKeyChurnFineSubstepCount,
    observedRecordCount: 0,
    diagnosticCost: {
      additionalQueueSubmissionCount: 0,
      additionalHostQueueFenceCount: 0,
      mapAsyncCount: 0,
      readbackByteLength: 0,
      fullParticleReadbackPerformed: false
    }
  });
  if (!workMayHaveBeenSubmitted) {
    return {
      schema: 'peercompute.compute.gpu-fence-report.v0',
      required: true,
      fenceSatisfied: false,
      status: 'gpu-fence-unsatisfied-no-schedule-submissions',
      reason: 'resident schedule terminated without an authoritative GPU step',
      queueCompletionStatus: 'queue-work-not-submitted',
      queueCompletionMethod: null,
      source: 'ulg-mechanics-resident-stage-worker',
      scope: 'resident-schedule-terminal',
      terminalScheduleFence: true,
      authorityAdmissionReady: false,
      scheduleId,
      laneId,
      stateKey,
      completedStepCount: 0,
      spatialKeyChurnObservation:
        unavailableSpatialKeyChurnObservation(
          'resident-schedule-terminated-without-submissions'
        )
    };
  }
  const queue = workerDevice?.queue || null;
  const base = {
    schema: 'peercompute.compute.gpu-fence-report.v0',
    required: true,
    source: 'ulg-mechanics-resident-stage-worker',
    scope: 'resident-schedule-terminal',
    terminalScheduleFence: true,
    scheduleId,
    laneId,
    stateKey,
    completedStepCount: normalizedCompletedStepCount
  };
  if (typeof queue?.onSubmittedWorkDone !== 'function') {
    return {
      ...base,
      fenceSatisfied: false,
      status: 'worker-queue-fence-unavailable',
      reason: 'worker-webgpu-device-queue-missing-at-resident-schedule-terminal',
      queueCompletionStatus: 'queue-completion-unavailable',
      queueCompletionMethod: null,
      authorityAdmissionReady: false,
      spatialKeyChurnObservation:
        unavailableSpatialKeyChurnObservation(
          'worker-device-queue-completion-unavailable'
        )
    };
  }
  try {
    await queue.onSubmittedWorkDone();
  } catch (error) {
    return {
      ...base,
      fenceSatisfied: false,
      status: 'gpu-fence-unsatisfied',
      reason: 'resident-schedule-terminal-worker-queue-completion-error',
      queueCompletionStatus: 'queue-completion-error',
      queueCompletionMethod: 'worker-device.queue.onSubmittedWorkDone',
      queueCompletionErrorName: error instanceof Error ? error.name : null,
      queueCompletionErrorMessage:
        error instanceof Error ? error.message : String(error),
      authorityAdmissionReady: false,
      spatialKeyChurnObservation:
        unavailableSpatialKeyChurnObservation(
          'worker-device-queue-completion-error'
        )
    };
  }
  const terminalRefluxReceipt =
    await readWorkerResidentScheduleTerminalRefluxReceipt({
      required: terminalRefluxReceiptRequired,
      buffer: terminalRefluxRingBuffer,
      expectations: terminalRefluxExpectations,
      scheduleId,
      laneId,
      stateKey,
      completedStepCount: normalizedCompletedStepCount
    });
  const spatialKeyChurnObservation =
    await readWorkerResidentScheduleSpatialKeyChurnObservation({
      requested: spatialKeyChurnObservationRequested,
      applicable: spatialKeyChurnObservationApplicable,
      buffer: spatialKeyChurnRingBuffer,
      expectations: spatialKeyChurnExpectations,
      scheduleId,
      laneId,
      stateKey,
      completedStepCount: normalizedCompletedStepCount,
      fineSubstepCount: spatialKeyChurnFineSubstepCount
    });
  const authorityAdmissionReady = Boolean(
    terminalRefluxReceiptRequired !== true
    || terminalRefluxReceipt.allStepsAdmitted === true
  );
  return {
    ...base,
    fenceSatisfied: true,
    status: authorityAdmissionReady
      ? 'gpu-fence-satisfied'
      : 'gpu-fence-satisfied-authority-rejected',
    reason: authorityAdmissionReady
      ? 'resident-schedule-terminal-worker-queue-completion-evidenced'
      : 'resident-schedule-terminal-reflux-receipt-rejected',
    queueCompletionStatus: 'queue-work-completed',
    queueCompletionMethod: 'worker-device.queue.onSubmittedWorkDone',
    authorityAdmissionReady,
    terminalRefluxReceipt,
    spatialKeyChurnObservation
  };
}

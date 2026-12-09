import {
  resolveNativeSurfaceSubmitSynchronization
} from './nativeSurfaceResourceLifecycle.js';
import {
  nativeSurfaceCompletionHandoffExactInteger,
  sphNativeSurfaceCandidateCommandFamilyKey
} from './sphSceneCandidateValidationHelpers.js';
import {
  detachStagedSphNativeSurfaceCandidatePresentationReadbackBuffer,
  validateSphNativeSurfaceCandidateSchroederProxySubmission
} from './sphSceneStagedCandidatePresentation.js';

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

const DEFAULT_VALIDATION_MAP_TIMEOUT_MS = 1000;
const DEFAULT_COMPLETION_HANDOFF_LIMIT = 32;

function defaultNowMs() {
  return typeof performance !== 'undefined' && typeof performance.now === 'function'
    ? performance.now()
    : Date.now();
}

export async function runStagedSphNativeSurfaceCandidateForegroundPresentationValidation({
  bridge,
  candidateGeneration,
  candidateProxyInputs = null,
  candidateValidationItem = null,
  candidateValidationSchedulerContext = null,
  isRunningFn = () => true,
  nextSerialFn = () => 1,
  resolveStagingCapabilityFn = () => ({ capable: false }),
  stagedDrawPlanFn = () => ({
    opaqueDraws: [],
    refractiveDraws: [],
    vaporDraws: [],
    additionalOpaqueDraws: [],
    additionalRefractiveDraws: [],
    additionalVaporDraws: []
  }),
  buildValidationResultFn = (payload) => payload,
  isolatePresentationResourcesFn = () => null,
  ensurePresentationTargetsFn = () => null,
  commandFamilyAttestations = null,
  runValidationTransactionFn = null,
  renderOverlayFn = () => null,
  resolvePublicationAdmissionFn = () => ({ admitted: false }),
  snapshotPresentationFn = () => null,
  submitPreparedCandidateSubmissionFn = () => null,
  discardPreparedCandidateSubmissionFn = () => false,
  createCommandFamilyAttestationFn = () => null,
  knownLostDeviceSet = null,
  validationMapTimeoutMs = DEFAULT_VALIDATION_MAP_TIMEOUT_MS,
  gpuMapMode = DEFAULT_GPU_MAP_MODE,
  nowMsFn = defaultNowMs
} = {}) {
  const diagnosticPixelProofEnabled =
    bridge?.enableRuntimePixelReadback === true;
  const capability = resolveStagingCapabilityFn(bridge);
  if (!capability?.capable) return null;
  const startedAtMs = nowMsFn();
  const serial = nextSerialFn();
  const timing = {
    schema: 'peercompute.ulg.sph-native-surface-candidate-presentation-timing.v0',
    serial,
    candidateGeneration,
    startedAtMs,
    targetAllocationMs: null,
    stageRenderEncodeMs: null,
    postScopeStageSubmitMs: null,
    stageRenderSubmitMs: null,
    errorScopesMs: null,
    queueFenceMs: null,
    mapMs: null,
    proofTotalMs: null,
    presentationCopySubmitMs: null,
    status: 'running'
  };
  const plan = stagedDrawPlanFn(bridge);
  const drawCount = plan.opaqueDraws.length
    + plan.refractiveDraws.length
    + plan.vaporDraws.length
    + plan.additionalOpaqueDraws.length
    + plan.additionalRefractiveDraws.length
    + plan.additionalVaporDraws.length;
  if (!(drawCount > 0)) {
    return buildValidationResultFn({
      status: 'failed',
      reason: 'staged native presentation received no candidate surface draws',
      candidateGeneration,
      serial,
      startedAtMs,
      drawCount,
      timing,
      width: capability.width,
      height: capability.height
    });
  }
  const record = isolatePresentationResourcesFn(bridge);
  const targetAllocationStartedAtMs = nowMsFn();
  const targets = ensurePresentationTargetsFn(record, bridge);
  timing.targetAllocationMs = Math.max(
    0,
    nowMsFn() - targetAllocationStartedAtMs
  );
  if (!record || !targets) return null;
  if (
    targets.presentationProofInUse
    || (diagnosticPixelProofEnabled && targets.readbackInUse)
    || targets.released
  ) {
    return buildValidationResultFn({
      status: 'not-run',
      reason: 'candidate staged presentation target is unavailable or already leased',
      candidateGeneration,
      serial,
      startedAtMs,
      drawCount,
      timing,
      width: capability.width,
      height: capability.height
    });
  }
  const device = bridge.device;
  const commandFamilyKey = sphNativeSurfaceCandidateCommandFamilyKey({
    bridge,
    plan,
    targets,
    diagnosticPixelProofEnabled
  });
  const commandFamilyAttestation = diagnosticPixelProofEnabled
    ? null
    : commandFamilyAttestations?.get(commandFamilyKey) ?? null;
  targets.presentationProofInUse = true;
  targets.resourceGeneration = candidateGeneration;
  targets.presentationSerial = serial;
  targets.submittedAtMs = null;
  targets.submittedQueue = null;
  targets.submittedDrawCount = 0;
  targets.presentedAtMs = null;
  targets.presentationCopySubmittedQueue = null;
  targets.presentationSnapshot = null;
  targets.presentationSnapshotCapturedAtMs = null;
  let stagedPresentationSnapshot = null;
  let validationTransaction = null;
  try {
    validationTransaction = await runValidationTransactionFn({
      device,
      transaction: () => {
        const stageRenderEncodeStartedAtMs = nowMsFn();
        try {
          const renderedStage = renderOverlayFn({
            reason: 'native-surface-candidate-private-staged-composite',
            bridgeOverride: bridge,
            surfaceDrawOverride: record.residentDraw ?? null,
            presentationTarget: targets,
            stageOnly: true,
            deferStageSubmitUntilValidation:
              !diagnosticPixelProofEnabled,
            candidateProxyInputs,
            preparedStagePublicationAdmission: () => (
              resolvePublicationAdmissionFn(
                candidateValidationItem,
                candidateValidationSchedulerContext
              )
            ),
            onStageInputsFrozen: () => {
              const snapshot = snapshotPresentationFn({
                bridge,
                residentDraw: record.residentDraw ?? null,
                record,
                targets,
                candidateGeneration
              });
              stagedPresentationSnapshot = snapshot;
              targets.presentationSnapshot = snapshot;
              targets.presentationSnapshotCapturedAtMs = nowMsFn();
              return snapshot;
            }
          });
          if (
            !renderedStage
            || !stagedPresentationSnapshot
            || targets.presentationSnapshot !== stagedPresentationSnapshot
          ) {
            throw new TypeError(
              bridge.nativeSurfaceCandidateStagedCompositeReason
              || bridge.reason
              || bridge.lastRenderStatus
              || 'candidate staged composite did not submit'
            );
          }
          if (!diagnosticPixelProofEnabled) {
            if (
              renderedStage.schema
                !== 'peercompute.ulg.sph-native-surface-prepared-candidate-submission.v0'
              || renderedStage.status
                !== 'native-surface-candidate-command-prepared'
              || targets.submittedAtMs != null
              || targets.submittedQueue != null
            ) {
              throw new TypeError(
                'candidate staged composite did not return one unsubmitted prepared command receipt'
              );
            }
            return renderedStage;
          }
          return {
            targets,
            serial,
            candidateGeneration,
            byteLength: targets.byteLength,
            submittedQueue: targets.submittedQueue,
            presentationSnapshot: stagedPresentationSnapshot
          };
        } finally {
          timing.stageRenderEncodeMs = Math.max(
            0,
            nowMsFn() - stageRenderEncodeStartedAtMs
          );
          if (diagnosticPixelProofEnabled) {
            timing.stageRenderSubmitMs = timing.stageRenderEncodeMs;
          }
        }
      },
      submitPreparedTransaction: diagnosticPixelProofEnabled
        ? null
        : (preparedReceipt) => {
            const stageSubmitStartedAtMs = nowMsFn();
            try {
              const submitted = submitPreparedCandidateSubmissionFn(
                preparedReceipt,
                device
              );
              if (
                !submitted
                || submitted.targets !== targets
                || submitted.presentationSnapshot
                  !== stagedPresentationSnapshot
              ) {
                throw new TypeError(
                  'prepared candidate stage returned a foreign submission receipt'
                );
              }
              return submitted;
            } finally {
              timing.postScopeStageSubmitMs = Math.max(
                0,
                nowMsFn() - stageSubmitStartedAtMs
              );
              timing.stageRenderSubmitMs = Math.max(
                0,
                Number(timing.stageRenderEncodeMs) || 0
              ) + timing.postScopeStageSubmitMs;
            }
          },
      startCompletion: (submission) => {
        if (!diagnosticPixelProofEnabled) return null;
        const submittedTargets = submission?.targets || null;
        const submittedPresentationSnapshot =
          submission?.presentationSnapshot ?? null;
        const readbackBuffer = targets.readbackBuffer;
        const mapTiming = {
          startedAtMs: null,
          settledAtMs: null,
          deadlineAtMs: null
        };
        const startFailure = (reason) => ({
          submittedTargets,
          submittedPresentationSnapshot,
          readbackBuffer,
          mapTiming,
          mapPromise: null,
          mapOutcome: null,
          mapStartError: new TypeError(reason)
        });
        if (
          submittedTargets !== targets
          || !submittedPresentationSnapshot
          || submittedPresentationSnapshot !== targets.presentationSnapshot
          || record.candidatePresentationTargets !== targets
          || targets.candidateRecord !== record
          || targets.candidateBridge !== bridge
          || targets.released
          || targets.retireRequested
          || targets.presentationProofInUse !== true
          || targets.readbackPoisoned === true
          || targets.readbackInUse !== true
          || targets.submittedAtMs == null
          || targets.resourceGeneration !== candidateGeneration
          || targets.presentationSerial !== serial
          || readbackBuffer == null
          || knownLostDeviceSet?.has(device)
          || isRunningFn() === false
        ) {
          return startFailure(
            'candidate staged presentation proof lineage changed before map request'
          );
        }
        const mapOutcome = {
          settled: false,
          status: 'pending',
          error: null,
          settledAtMs: null,
          timeoutHandle: null,
          promise: null,
          resolve: null
        };
        mapOutcome.promise = new Promise((resolve) => {
          mapOutcome.resolve = resolve;
        });
        const settleMapOutcome = (status, error = null) => {
          if (mapOutcome.settled) return false;
          mapOutcome.settled = true;
          mapOutcome.status = status;
          mapOutcome.error = error;
          mapOutcome.settledAtMs = nowMsFn();
          if (mapOutcome.timeoutHandle != null) {
            clearTimeout(mapOutcome.timeoutHandle);
            mapOutcome.timeoutHandle = null;
          }
          mapOutcome.resolve?.({ status, error });
          return true;
        };
        const settleMapTimeout = () => {
          if (!mapOutcome.settled) {
            mapTiming.settledAtMs = nowMsFn();
          }
          if (!settleMapOutcome('timeout')) return false;
          detachStagedSphNativeSurfaceCandidatePresentationReadbackBuffer(
            targets,
            'candidate-presentation-color-difference-map-timeout'
          );
          return true;
        };
        if (diagnosticPixelProofEnabled) {
          try {
            const mapRequestedAtMs = nowMsFn();
            mapTiming.startedAtMs = mapRequestedAtMs;
            mapTiming.deadlineAtMs = mapRequestedAtMs + validationMapTimeoutMs;
            const mapPromise = Promise.resolve(
              readbackBuffer.mapAsync(
                gpuMapMode.READ,
                0,
                targets.byteLength
              )
            ).then(
              () => {
                const mapSettledAtMs = nowMsFn();
                if (!mapOutcome.settled) {
                  mapTiming.settledAtMs = mapSettledAtMs;
                }
                if (mapSettledAtMs >= mapTiming.deadlineAtMs) {
                  settleMapTimeout();
                  return 'timeout';
                }
                settleMapOutcome('mapped');
                return 'mapped';
              },
              (error) => {
                if (!mapOutcome.settled) {
                  mapTiming.settledAtMs = nowMsFn();
                }
                settleMapOutcome('map-error', error);
                throw error;
              }
            );
            mapPromise.catch(() => {});
            let timeoutHandle = null;
            targets.readbackMapPending = true;
            targets.pendingReadbackMapPromise = mapPromise;
            timeoutHandle = setTimeout(
              settleMapTimeout,
              Math.max(0, mapTiming.deadlineAtMs - nowMsFn())
            );
            mapOutcome.timeoutHandle = timeoutHandle;
            return {
              submittedTargets,
              submittedPresentationSnapshot,
              readbackBuffer,
              mapTiming,
              mapPromise,
              mapOutcome,
              mapStartError: null
            };
          } catch (error) {
            settleMapOutcome('map-start-error', error);
            return {
              submittedTargets,
              submittedPresentationSnapshot,
              readbackBuffer,
              mapTiming,
              mapPromise: null,
              mapOutcome,
              mapStartError: error
            };
          }
        }
        return startFailure(
          'candidate staged presentation diagnostic map was not started'
        );
      },
      completeTransaction: async (submission, completionStart) => {
        const submittedTargets = submission?.targets || null;
        const submittedPresentationSnapshot =
          submission?.presentationSnapshot ?? null;
        if (!diagnosticPixelProofEnabled) {
          const queue = device?.queue ?? null;
          const submitSynchronization =
            resolveNativeSurfaceSubmitSynchronization({
              rendererBridge: bridge?.rendererBridge ?? null
            });
          if (
            submitSynchronization.sameQueueSubmissionBoundary !== true
            || submitSynchronization.requiresCpuQueueFence === true
            || queue == null
            || targets.device !== device
            || targets.submittedQueue !== queue
            || submission?.submittedQueue !== queue
          ) {
            throw new TypeError(
              'candidate staged presentation requires one exact same-queue submission boundary'
            );
          }
          timing.queueFenceMs = 0;
          if (
            submittedTargets !== targets
            || !submittedPresentationSnapshot
            || submittedPresentationSnapshot !== targets.presentationSnapshot
            || record.candidatePresentationTargets !== targets
            || targets.candidateRecord !== record
            || targets.candidateBridge !== bridge
            || targets.released
            || targets.retireRequested
            || targets.presentationProofInUse !== true
            || targets.submittedAtMs == null
            || targets.resourceGeneration !== candidateGeneration
            || targets.presentationSerial !== serial
            || knownLostDeviceSet?.has(device)
            || isRunningFn() === false
          ) {
            throw new TypeError(
              'candidate staged presentation proof lineage changed after same-queue submission'
            );
          }
          const submittedDrawCount = Math.max(
            0,
            Math.round(Number(targets.submittedDrawCount) || 0)
          );
          if (!(submittedDrawCount > 0)) {
            throw new TypeError(
              'candidate staged presentation same-queue receipt has no submitted draws'
            );
          }
          return {
            status: 'same-queue-submitted',
            sameQueueSubmissionBoundary: true,
            queueCompletionFenceRequested: false,
            hostQueueFenceCount: 0,
            gpuCompletionClaimed: false,
            gpuFenceSatisfied: false,
            submittedDrawCount,
            width: targets.width,
            height: targets.height,
            presentationSnapshot: submittedPresentationSnapshot
          };
        }
        const submittedReadbackBuffer = completionStart?.readbackBuffer ?? null;
        const mapPromise = completionStart?.mapPromise ?? null;
        const mapTiming = completionStart?.mapTiming ?? null;
        const mapOutcome = completionStart?.mapOutcome ?? null;
        if (completionStart?.mapStartError) {
          throw completionStart.mapStartError;
        }
        if (typeof mapOutcome?.promise?.then !== 'function') {
          throw new TypeError(
            'candidate staged presentation proof lacks a map outcome handle'
          );
        }
        let mapped = false;
        try {
          const mapOutcomeResult = await mapOutcome.promise;
          if (mapOutcomeResult?.status === 'timeout') {
            return {
              status: 'not-run',
              reason: 'candidate staged presentation color-difference proof timed out',
              width: targets.width,
              height: targets.height
            };
          }
          if (mapOutcomeResult?.status !== 'mapped') {
            throw mapOutcomeResult?.error || new TypeError(
              'candidate staged presentation map request failed before proof admission'
            );
          }
          if (
            submittedTargets !== targets
            || !submittedPresentationSnapshot
            || submittedPresentationSnapshot !== targets.presentationSnapshot
            || record.candidatePresentationTargets !== targets
            || targets.candidateRecord !== record
            || targets.candidateBridge !== bridge
            || targets.released
            || targets.retireRequested
            || targets.presentationProofInUse !== true
            || targets.readbackPoisoned === true
            || targets.readbackInUse !== true
            || targets.submittedAtMs == null
            || targets.resourceGeneration !== candidateGeneration
            || targets.presentationSerial !== serial
            || targets.readbackBuffer == null
            || targets.readbackBuffer !== submittedReadbackBuffer
            || completionStart?.submittedTargets !== submittedTargets
            || completionStart?.submittedPresentationSnapshot
              !== submittedPresentationSnapshot
            || typeof mapPromise?.then !== 'function'
            || !Number.isFinite(Number(mapTiming?.startedAtMs))
            || knownLostDeviceSet?.has(device)
            || isRunningFn() === false
          ) {
            throw new TypeError(
              'candidate staged presentation proof lineage changed before mapping'
            );
          }
          mapped = true;
          if (
            submittedTargets !== targets
            || record.candidatePresentationTargets !== targets
            || targets.candidateRecord !== record
            || targets.candidateBridge !== bridge
            || targets.readbackBuffer !== submittedReadbackBuffer
            || targets.released
            || targets.retireRequested
            || targets.presentationProofInUse !== true
            || targets.readbackPoisoned === true
            || targets.readbackInUse !== true
            || targets.submittedAtMs == null
            || targets.resourceGeneration !== candidateGeneration
            || targets.presentationSerial !== serial
          ) {
            throw new TypeError(
              'candidate staged presentation proof lineage changed while mapping'
            );
          }
          const changedPixelCount = new Uint32Array(
            submittedReadbackBuffer.getMappedRange(0, targets.byteLength)
          )[0] ?? 0;
          submittedReadbackBuffer.unmap();
          mapped = false;
          targets.readbackInUse = false;
          return {
            status: 'mapped',
            changedPixelCount,
            width: targets.width,
            height: targets.height,
            presentationSnapshot: submittedPresentationSnapshot
          };
        } finally {
          if (mapOutcome?.timeoutHandle != null) {
            clearTimeout(mapOutcome.timeoutHandle);
            mapOutcome.timeoutHandle = null;
          }
          if (Number.isFinite(Number(mapTiming?.startedAtMs))) {
            timing.mapMs = Math.max(
              0,
              Number(
                mapTiming?.settledAtMs
                ?? mapOutcome?.settledAtMs
                ?? nowMsFn()
              )
                - Number(mapTiming.startedAtMs)
            );
          }
          if (mapped) {
            try { submittedReadbackBuffer?.unmap(); } catch { /* device teardown */ }
          }
          if (
            targets.pendingReadbackMapPromise === mapPromise
            && targets.readbackPoisoned !== true
          ) {
            targets.pendingReadbackMapPromise = null;
            targets.readbackMapPending = false;
          }
        }
      },
      discardTransaction: (submission, completionStart) => {
        if (discardPreparedCandidateSubmissionFn(submission)) {
          targets.readbackInUse = false;
          return null;
        }
        const submittedTargets = submission?.targets || null;
        const submittedReadbackBuffer = completionStart?.readbackBuffer ?? null;
        const mapOutcome = completionStart?.mapOutcome ?? null;
        if (mapOutcome?.timeoutHandle != null) {
          clearTimeout(mapOutcome.timeoutHandle);
          mapOutcome.timeoutHandle = null;
        }
        if (
          submittedTargets === targets
          && submittedReadbackBuffer
          && targets.readbackBuffer === submittedReadbackBuffer
          && typeof completionStart?.mapPromise?.then === 'function'
        ) {
          detachStagedSphNativeSurfaceCandidatePresentationReadbackBuffer(
            targets,
            'candidate-presentation-command-or-scope-failed-after-map-start'
          );
        } else if (
          submittedTargets === targets
          && targets.readbackBuffer
        ) {
          targets.readbackInUse = false;
          targets.readbackPoisoned = true;
          targets.readbackReplacementReason =
            'candidate-presentation-map-not-started-after-submission';
        } else {
          targets.readbackInUse = false;
        }
        return null;
      },
      commandFamilyAttestation,
      commandFamilyKey
    });
    timing.errorScopesMs = validationTransaction.errorScopesMs ?? null;
    const transactionEvidence = {
      schema: validationTransaction.schema,
      status: validationTransaction.status,
      ok: validationTransaction.ok,
      errorScopeSupported: validationTransaction.errorScopeSupported,
      errorScopeMode: validationTransaction.errorScopeMode,
      commandFamilyAttestationUsed:
        validationTransaction.commandFamilyAttestationUsed === true,
      commandFamilyKey: validationTransaction.commandFamilyKey,
      pushedFilters: [...validationTransaction.pushedFilters],
      errorScopesMs: validationTransaction.errorScopesMs ?? null,
      preparedTransactionRequested:
        validationTransaction.preparedTransactionRequested === true,
      preparedTransactionSubmitted:
        validationTransaction.preparedTransactionSubmitted === true,
      errors: validationTransaction.errors.map((error) => ({ ...error })),
      reason: validationTransaction.reason,
      transactionValueDiscarded: validationTransaction.transactionValueDiscarded
    };
    if (!validationTransaction.ok) {
      return buildValidationResultFn({
        status: 'error',
        reason: validationTransaction.reason
          || 'candidate staged presentation command was rejected',
        candidateGeneration,
        serial,
        startedAtMs,
        drawCount,
        validationTransaction: transactionEvidence,
        timing,
        width: targets.width,
        height: targets.height
      });
    }
    const proof = validationTransaction.transactionValue;
    const expectedProofStatus = diagnosticPixelProofEnabled
      ? 'mapped'
      : 'same-queue-submitted';
    if (proof?.status !== expectedProofStatus) {
      return buildValidationResultFn({
        status: proof?.status || 'not-run',
        reason: proof?.reason
          || 'candidate staged presentation did not produce a current proof',
        candidateGeneration,
        serial,
        startedAtMs,
        drawCount,
        validationTransaction: transactionEvidence,
        timing,
        width: proof?.width ?? targets.width,
        height: proof?.height ?? targets.height
      });
    }
    const changedPixelCount = diagnosticPixelProofEnabled
      ? Math.max(0, Math.round(Number(proof.changedPixelCount) || 0))
      : null;
    const submittedDrawCount = Math.max(
      0,
      Math.round(Number(
        proof.submittedDrawCount
        ?? targets.submittedDrawCount
      ) || 0)
    );
    const sameQueueSubmissionBoundary = Boolean(
      !diagnosticPixelProofEnabled
      && proof.sameQueueSubmissionBoundary === true
    );
    const gpuFenceSatisfied = false;
    const presentationSnapshot = proof.presentationSnapshot
      ?? targets.presentationSnapshot
      ?? null;
    if (!presentationSnapshot) {
      return buildValidationResultFn({
        status: 'error',
        reason: 'candidate staged presentation lost its synchronous input snapshot',
        candidateGeneration,
        serial,
        startedAtMs,
        drawCount,
        validationTransaction: transactionEvidence,
        timing,
        width: targets.width,
        height: targets.height
      });
    }
    const pixelCount = targets.width * targets.height;
    const schroederProxySubmission =
      validateSphNativeSurfaceCandidateSchroederProxySubmission({
        snapshot: presentationSnapshot,
        targets
      });
    const primaryProofSatisfied = diagnosticPixelProofEnabled
      ? changedPixelCount > 0
      : sameQueueSubmissionBoundary && submittedDrawCount > 0;
    const status = primaryProofSatisfied && schroederProxySubmission.valid
      ? 'passed'
      : 'failed';
    const reason = !schroederProxySubmission.valid
      ? schroederProxySubmission.reason
      : (
        diagnosticPixelProofEnabled
          ? (
            changedPixelCount > 0
              ? `candidate staged presentation differs from its base at ${changedPixelCount}/${pixelCount} pixels`
              : 'candidate staged presentation has no foreground color difference from its base'
          )
          : (
            status === 'passed'
              ? `candidate staged presentation submitted ${submittedDrawCount} draws on the exact ordered queue`
              : 'candidate staged presentation lacks an exact same-queue submission boundary or submitted draws'
          )
      );
    let commandFamilyAttestationStatus = commandFamilyAttestation
      ? 'validated-command-family-cache-hit'
      : 'validated-command-family-cache-miss';
    if (
      status === 'passed'
      && !diagnosticPixelProofEnabled
      && !commandFamilyAttestation
    ) {
      const issuedAttestation = createCommandFamilyAttestationFn({
        device,
        commandFamilyKey,
        validationTransaction
      });
      commandFamilyAttestations?.set(commandFamilyKey, issuedAttestation);
      commandFamilyAttestationStatus =
        'validated-command-family-cache-miss-attested';
    }
    transactionEvidence.commandFamilyAttestationStatus =
      commandFamilyAttestationStatus;
    const validationResult = {
      ...buildValidationResultFn({
        status,
        reason,
        candidateGeneration,
        serial,
        startedAtMs,
        drawCount,
        foregroundProofKind: diagnosticPixelProofEnabled
          ? 'base-composite-color-difference'
          : 'same-queue-private-staged-composite-submission',
        gpuFenceSatisfied,
        sameQueueSubmissionBoundary,
        queueCompletionFenceRequested:
          proof.queueCompletionFenceRequested === true,
        hostQueueFenceCount: proof.hostQueueFenceCount ?? 0,
        gpuCompletionClaimed: proof.gpuCompletionClaimed === true,
        submittedDrawCount,
        changedPixelCount:
          diagnosticPixelProofEnabled ? changedPixelCount : null,
        nonzeroPixelCount:
          diagnosticPixelProofEnabled ? changedPixelCount : 0,
        pixelCount: diagnosticPixelProofEnabled ? pixelCount : 0,
        sample: diagnosticPixelProofEnabled ? [changedPixelCount] : null,
        validationTransaction: transactionEvidence,
        timing,
        width: targets.width,
        height: targets.height
      }),
      schroederProxySubmission
    };
    const stagedPresentation = Object.freeze({
      schema: 'peercompute.ulg.sph-native-surface-candidate-staged-presentation.v0',
      targets,
      targetSerial: targets.serial,
      validationSerial: serial,
      candidateGeneration,
      width: targets.width,
      height: targets.height,
      format: targets.format,
      foregroundProofKind: validationResult.foregroundProofKind,
      gpuFenceSatisfied,
      sameQueueSubmissionBoundary,
      queueCompletionFenceRequested:
        validationResult.queueCompletionFenceRequested,
      hostQueueFenceCount: validationResult.hostQueueFenceCount,
      gpuCompletionClaimed: validationResult.gpuCompletionClaimed,
      submittedDrawCount,
      changedPixelCount:
        diagnosticPixelProofEnabled ? changedPixelCount : null,
      submittedAtMs: targets.submittedAtMs,
      timing: validationResult.timing,
      presentationSnapshot,
      schroederProxySubmission,
      sourceCanvasConfiguration: {
        width: bridge.configuredCanvasWidth,
        height: bridge.configuredCanvasHeight,
        format: bridge.configuredFormat,
        usage: bridge.configuredUsage
      }
    });
    bridge.nativeSurfaceCandidateStagedPresentation = stagedPresentation;
    bridge.nativeSurfaceCandidateForegroundProofKind =
      validationResult.foregroundProofKind;
    bridge.nativeSurfaceCandidateForegroundGpuFenceSatisfied =
      gpuFenceSatisfied;
    bridge.nativeSurfaceCandidateForegroundSameQueueSubmissionBoundary =
      sameQueueSubmissionBoundary;
    bridge.nativeSurfaceCandidateForegroundSubmittedDrawCount =
      submittedDrawCount;
    bridge.nativeSurfaceCandidateForegroundResourceGeneration =
      candidateGeneration;
    bridge.nativeSurfaceCandidateSchroederProxySubmission =
      schroederProxySubmission;
    bridge.nativeSurfaceCandidateStagedPresentationStatus = status === 'passed'
      ? 'candidate-staged-presentation-ready-for-exact-publication'
      : (
        diagnosticPixelProofEnabled
          ? 'candidate-staged-presentation-rejected-no-foreground-difference'
          : 'candidate-staged-presentation-rejected-incomplete-same-queue-proof'
      );
    return {
      ...validationResult,
      stagedPresentation
    };
  } catch (error) {
    targets.readbackInUse = false;
    return buildValidationResultFn({
      status: 'error',
      reason: error instanceof Error ? error.message : String(error),
      candidateGeneration,
      serial,
      startedAtMs,
      drawCount,
      timing,
      width: targets.width,
      height: targets.height
    });
  } finally {
    targets.presentationProofInUse = false;
  }
}

export function retainSphNativeSurfaceCandidateCompletionHandoffEntry({
  request,
  preparation,
  residentRenderSource,
  sceneLifecycleGeneration: rawSceneLifecycleGeneration,
  completionHandoffs,
  handoffLimit = DEFAULT_COMPLETION_HANDOFF_LIMIT,
  nowMsFn = defaultNowMs
} = {}) {
  const requestToken = nativeSurfaceCompletionHandoffExactInteger(request?.token);
  const lifecycleGeneration = nativeSurfaceCompletionHandoffExactInteger(
    request?.lifecycleGeneration
  );
  const candidateGeneration = nativeSurfaceCompletionHandoffExactInteger(
    preparation?.candidateGeneration
  );
  const sceneLifecycleGeneration = nativeSurfaceCompletionHandoffExactInteger(
    rawSceneLifecycleGeneration
  );
  if (
    requestToken == null
    || lifecycleGeneration == null
    || candidateGeneration == null
    || sceneLifecycleGeneration == null
    || !request?.completion
    || typeof request.completion.then !== 'function'
  ) {
    return null;
  }
  const receipt = Object.freeze({
    schema: 'peercompute.ulg.sph-native-surface-candidate-completion-handoff.v0',
    requestToken,
    lifecycleGeneration,
    candidateGeneration,
    sceneLifecycleGeneration,
    sourceResidentExecutionGeneration:
      residentRenderSource?.residentExecutionGeneration ?? null,
    sourceResidentStepsSignature:
      residentRenderSource?.residentStepsSignature ?? null,
    sourceResidentStepSignature:
      residentRenderSource?.residentStepSignature ?? null,
    sourceResidentExecutionGenerationMatchesCurrent:
      residentRenderSource?.residentExecutionGenerationMatchesCurrent === true,
    scheduledAtMs: nowMsFn()
  });
  const entry = {
    receipt,
    completion: null,
    settled: false
  };
  entry.completion = Promise.resolve(request.completion).then((result) => {
    const status = result?.status
      ?? 'native-surface-candidate-completion-unknown';
    const record = preparation?.record || null;
    const recordMatchesReceipt = Boolean(
      preparation?.candidateGeneration === candidateGeneration
      && record?.validationRequestToken === requestToken
      && record?.validationRequestLifecycleGeneration === lifecycleGeneration
    );
    const terminalFailure = status === 'failed' && recordMatchesReceipt
      && record?.nativeSurfaceCandidateTerminalFailure?.schema
        === 'peercompute.ulg.sph-native-surface-candidate-terminal-failure.v0'
      ? record.nativeSurfaceCandidateTerminalFailure
      : null;
    return Object.freeze({
      ...receipt,
      status,
      reason: result?.reason ?? null,
      published: result?.published === true,
      discarded: result?.discarded === true,
      terminalStatus: status,
      terminalFailureCode: terminalFailure?.failureCode ?? null,
      terminalFailureChangedKey: terminalFailure?.changedKey ?? null,
      terminalFailureCameraOnly: terminalFailure?.cameraOnly === true,
      terminalReceiptMatchesRequest: recordMatchesReceipt,
      terminalRequestToken: recordMatchesReceipt ? requestToken : null,
      terminalCandidateGeneration: recordMatchesReceipt
        ? candidateGeneration
        : null,
      terminalLifecycleGeneration: recordMatchesReceipt
        ? lifecycleGeneration
        : null,
      settledAtMs: nowMsFn()
    });
  });
  entry.completion.then(() => {
    entry.settled = true;
  }).catch(() => {
    entry.settled = true;
  });
  completionHandoffs?.set(requestToken, entry);
  while (completionHandoffs && completionHandoffs.size > handoffLimit) {
    const oldestToken = completionHandoffs.keys().next().value;
    if (oldestToken == null) break;
    completionHandoffs.delete(oldestToken);
  }
  return receipt;
}

export function ensureResidentFieldRowsBufferPoolRecord({
  device = null,
  surfaceTable = null,
  requiredByteLength = 0,
  currentPool = null,
  poolKind = 'render-field',
  summarizePoolFn = (pool) => pool,
  gpuBufferUsage = DEFAULT_GPU_BUFFER_USAGE
} = {}) {
  const isMaterialInterface = poolKind === 'material-interface';
  const prefix = isMaterialInterface
    ? 'material-interface-source-field-rows-buffer-pool'
    : 'render-field-rows-buffer-pool';
  const bufferLabel = isMaterialInterface
    ? 'ulg-sph-material-interface-source-field-cells-pooled'
    : 'ulg-sph-render-field-cells-pooled';
  const unavailableReason = isMaterialInterface
    ? 'WebGPU device and positive material-interface source-field byte length are required'
    : 'WebGPU device and positive render-field byte length are required';
  const replacedReason = isMaterialInterface
    ? 'existing pooled material-interface source-field buffer did not match device or byte-length requirements'
    : 'existing pooled render-field buffer did not match device or byte-length requirements';
  const createdReason = isMaterialInterface
    ? 'created pooled material-interface source-field buffer'
    : 'created pooled render-field buffer';

  if (!device?.createBuffer || requiredByteLength <= 0) {
    return {
      pool: currentPool,
      buffer: null,
      byteLength: 0,
      status: `${prefix}-unavailable`,
      reason: unavailableReason,
      reused: false,
      summary: summarizePoolFn(null, {
        device,
        requiredByteLength
      })
    };
  }
  const canReuse = Boolean(
    currentPool?.buffer
    && currentPool.device === device
    && currentPool.byteLength >= requiredByteLength
  );
  if (canReuse) {
    currentPool.reuseCount += 1;
    currentPool.status = `${prefix}-reused`;
    currentPool.lastReason = null;
    currentPool.surfaceCount = surfaceTable?.surfaceCount ?? 0;
    currentPool.totalFieldCells = surfaceTable?.totalFieldCells ?? 0;
    const summary = summarizePoolFn(currentPool, {
      device,
      requiredByteLength,
      reused: true
    });
    return {
      pool: currentPool,
      buffer: currentPool.buffer,
      byteLength: currentPool.byteLength,
      status: currentPool.status,
      reason: null,
      reused: true,
      summary
    };
  }
  const previous = currentPool;
  if (previous?.buffer) {
    previous.buffer.destroy?.();
  }
  const buffer = device.createBuffer({
    label: bufferLabel,
    size: requiredByteLength,
    usage: gpuBufferUsage.STORAGE | gpuBufferUsage.COPY_SRC | gpuBufferUsage.COPY_DST
  });
  const nextPool = {
    status: previous ? `${prefix}-replaced` : `${prefix}-created`,
    buffer,
    device,
    byteLength: requiredByteLength,
    surfaceCount: surfaceTable?.surfaceCount ?? 0,
    totalFieldCells: surfaceTable?.totalFieldCells ?? 0,
    reuseCount: previous?.reuseCount ?? 0,
    createCount: (previous?.createCount ?? 0) + 1,
    replaceCount: previous ? (previous.replaceCount ?? 0) + 1 : 0,
    lastReason: previous ? replacedReason : createdReason
  };
  const summary = summarizePoolFn(nextPool, {
    device,
    requiredByteLength,
    reused: false
  });
  return {
    pool: nextPool,
    buffer,
    byteLength: requiredByteLength,
    status: nextPool.status,
    reason: nextPool.lastReason,
    reused: false,
    summary
  };
}

export function pressureConsumerQueueEvidenceFromExecution(execution = null) {
  const candidates = [
    execution,
    execution?.gridUpdate,
    execution?.finalStep,
    execution?.finalStep?.gridUpdate
  ];
  for (const candidate of candidates) {
    const status = candidate?.queueCompletionStatus ?? null;
    const method = candidate?.queueCompletionMethod ?? null;
    if (status || method) return { status, method };
  }
  return null;
}

export function pressureUploadCompletionStatusFromConsumer(consumerQueueEvidence = null) {
  const status = consumerQueueEvidence?.status ?? null;
  if (status === 'queue-work-completed' || status === 'readback-map-completed') {
    return 'ordered-before-consumer-queue-completed';
  }
  if (status) return `ordered-before-consumer-${status}`;
  return 'queue-write-enqueued-consumer-completion-unavailable';
}

export function applyPressureInterfaceForceRowsConsumerQueueEvidence(upload = null, consumerQueueEvidence = null) {
  if (!upload) return null;
  const evidence = consumerQueueEvidence || null;
  upload.pressureInterfaceForceRowsConsumerQueueCompletionStatus = evidence?.status ?? null;
  upload.pressureInterfaceForceRowsConsumerQueueCompletionMethod = evidence?.method ?? null;
  upload.pressureInterfaceForceRowsUploadQueueCompletionStatus = pressureUploadCompletionStatusFromConsumer(evidence);
  upload.pressureInterfaceForceRowsUploadQueueCompletionMethod = evidence?.method
    ? `queue.writeBuffer -> ${evidence.method}`
    : 'queue.writeBuffer';
  upload.queueCompletionStatus = upload.pressureInterfaceForceRowsUploadQueueCompletionStatus;
  upload.queueCompletionMethod = upload.pressureInterfaceForceRowsUploadQueueCompletionMethod;
  return upload;
}

export function destroyTemporaryPressureInterfaceForceRowsUploadRecord({
  upload = null,
  execution = null,
  reason = 'temporary-pressure-interface-force-rows-cleanup'
} = {}) {
  if (!upload) return null;
  const consumerQueueEvidence = pressureConsumerQueueEvidenceFromExecution(execution);
  applyPressureInterfaceForceRowsConsumerQueueEvidence(upload, consumerQueueEvidence);
  const destroyEvent = upload.destroy?.({ reason }) ?? null;
  upload.pressureInterfaceForceRowsUploadCleanupStatus = destroyEvent?.status ?? 'destroy-noop-no-destroy-fn';
  upload.pressureInterfaceForceRowsUploadDestroyStatus = destroyEvent?.status ?? null;
  return {
    pressureInterfaceForceRowsTemporaryUploadStatus: upload.status ?? null,
    pressureInterfaceForceRowsTemporaryUploadQueueCompletionStatus: upload.pressureInterfaceForceRowsUploadQueueCompletionStatus ?? null,
    pressureInterfaceForceRowsTemporaryUploadQueueCompletionMethod: upload.pressureInterfaceForceRowsUploadQueueCompletionMethod ?? null,
    pressureInterfaceForceRowsTemporaryUploadConsumerQueueCompletionStatus: upload.pressureInterfaceForceRowsConsumerQueueCompletionStatus ?? null,
    pressureInterfaceForceRowsTemporaryUploadConsumerQueueCompletionMethod: upload.pressureInterfaceForceRowsConsumerQueueCompletionMethod ?? null,
    pressureInterfaceForceRowsTemporaryUploadCleanupStatus: upload.pressureInterfaceForceRowsUploadCleanupStatus ?? null,
    pressureInterfaceForceRowsTemporaryUploadDestroyStatus: upload.pressureInterfaceForceRowsUploadDestroyStatus ?? null,
    pressureInterfaceForceRowsTemporaryUploadLeaseStatus: upload.residentBufferLeaseLedgerStatus ?? null,
    pressureInterfaceForceRowsTemporaryUploadLeaseActiveCount: upload.residentBufferLeaseActiveLeaseCount ?? 0,
    pressureInterfaceForceRowsTemporaryUploadLeaseSummary: upload.residentBufferLeaseSummary ?? null
  };
}

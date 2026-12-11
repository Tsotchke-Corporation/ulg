// Extracted pure leaf module from src/visualization/sphPhaseScene.js.

import {
  ULG_SPH_GPU_REACTION_TABLE_SCHEMA
} from '../../ulg-gpu-abi/src/index.js';
import {
  normalizeSchroederReactionActivationPolicy,
  SCHROEDER_REACTION_ACTIVATION_POLICY_SHADOW
} from '../runtime/sph/schroederDynamicLawRoutingContract.js';
import {
  sphGpuParticleStateHasGasCandidateIndication
} from '../runtime/sph/sphGpuBuffers.js';
import {
  buildMlsMpmMechanicsMaterialTable
} from '../runtime/sph/sphMechanicsMaterialTable.js';
import {
  latestSphNuclearCherenkovState
} from '../runtime/sph/sphNuclearCherenkovGpu.js';
import {
  resolveSphThermalEnvironmentAuthority,
  resolveSphWallReservoirAuthority
} from '../runtime/thermalEnvironmentAuthority.js';
import {
  cancelQueueOrderedCleanupClaim,
  registerQueueOrderedCleanupClaim,
  submitQueueOrderedWork,
  unwrapWebGpuCacheDevice
} from '../runtime/webgpuComputeLayout.js';
import {
  validateSphNativeSurfaceCandidateSchroederProxySubmission
} from './sphSceneStagedCandidatePresentation.js';

export function finishStagedOverlayProofRecord(ctx, localState) {
          const candidateStageRecord =
            ctx.sphNativeSurfaceRenderBridgeTransactionRecord(localState.bridge);
          const candidateStageCleanup =
            candidateStageRecord?.candidatePreCopyDiscardCleanup ?? null;
          const candidateResidentDrawRecord =
            candidateStageRecord?.residentDrawRecord ?? null;
          const candidateCommitPreparation =
            candidateResidentDrawRecord?.commitPreparation ?? null;
          const candidateProvisionalReceipt =
            candidateStageRecord?.provisionalResourceReceipt ?? null;
          if (
            !candidateStageRecord
            || candidateStageRecord.candidate !== localState.bridge
            || candidateStageRecord.residentDraw !== localState.renderSurfaceDraw
            || candidateStageRecord.candidatePresentationTargets
              !== localState.presentationTarget
            || localState.presentationTarget?.candidateRecord !== candidateStageRecord
            || localState.presentationTarget?.candidateBridge !== localState.bridge
            || candidateStageRecord.candidateStageCleanupClaim != null
            || candidateStageRecord.candidateStageSubmissionReceipt != null
            || typeof candidateStageCleanup !== 'function'
          ) {
            throw new TypeError(
              'candidate stage submission lacks exact private cleanup ownership'
            );
          }
          const presentationSnapshot =
            localState.presentationTarget.presentationSnapshot ?? null;
          const additionalResourceManifest = Object.freeze(
            localState.additionalSurfaceDraws.map((draw) => Object.freeze({
              draw,
              surfaceDrawExecution: draw?.surfaceDrawExecution ?? null,
              schroederSpatialSourceFamily:
                draw?.schroederSpatialSourceFamily ?? null,
              bindGroup: draw?.bindGroup ?? null,
              cameraBuffer: draw?.cameraBuffer ?? null,
              surfaceInputBuffer: draw?.surfaceInputBuffer ?? null,
              packedNormalBuffer: draw?.packedNormalBuffer ?? null,
              temperatureBuffer: draw?.temperatureBuffer ?? null,
              drawIndirectRowsBuffer:
                draw?.drawIndirectRowsBuffer ?? null,
              compactPositionDrawState:
                draw?.compactPositionDrawState ?? null
            }))
          );
          const bridgeResourceManifest = Object.freeze({
            drawState: localState.drawState,
            bindGroup: localState.drawState.bindGroup,
            surfaceDrawExecution: localState.drawState.surfaceDrawExecution,
            surfaceInputBuffer: localState.drawState.surfaceInputBuffer,
            drawIndirectRowsBuffer: localState.drawState.drawIndirectRowsBuffer,
            drawOrder: localState.drawState.drawOrder,
            sourceAdditionalSurfaceDraws:
              localState.drawState.additionalSurfaceDraws,
            compactPositionDrawState:
              localState.drawState.compactPositionDrawState,
            cameraBuffer: localState.bridge.cameraBuffer,
            opaquePipeline: localState.bridge.opaquePipeline,
            refractivePipeline: localState.bridge.refractivePipeline,
            vaporPipeline: localState.bridge.vaporPipeline,
            refractiveBackfacePipeline:
              localState.bridge.refractiveBackfacePipeline,
            refractionDummyBindGroup: localState.bridge.refractionDummyBindGroup,
            refractionTargetSet: localState.bridge.refractionTargetSet,
            refractionCopyTexture: localState.bridge.refractionCopyTexture,
            refractionCopyView: localState.bridge.refractionCopyView,
            refractionBackfaceTexture: localState.bridge.refractionBackfaceTexture,
            refractionBackfaceView: localState.bridge.refractionBackfaceView,
            refractionBindGroup: localState.bridge.refractionBindGroup,
            boxWireframe: localState.bridge.boxWireframe,
            boxWireframeUniformBuffer:
              localState.bridge.boxWireframe?.uniformBuffer ?? null,
            boxWireframeBindGroup:
              localState.bridge.boxWireframe?.bindGroup ?? null,
            backgroundImageTexture: localState.bridge.backgroundImageTexture,
            backgroundImageRenderer: localState.bridge.backgroundImageRenderer,
            backgroundImageBindGroup:
              localState.bridge.backgroundImageRenderer?.bindGroup ?? null,
            backgroundImageStagedMrtBindGroup:
              localState.bridge.backgroundImageRenderer?.stagedMrtBindGroup ?? null,
            backgroundImageUniformBuffer:
              localState.bridge.backgroundImageRenderer?.uniformBuffer ?? null,
            environmentTexture: localState.bridge.envMapTexture,
            opticalRecordsBuffer: localState.bridge.opticalGpuBuffers?.recordsBuffer ?? null,
            packedNormalBuffer: localState.drawState.packedNormalBuffer ?? null,
            cherenkovVolumetricRenderer: localState.stagedCherenkovRendererUsed,
            cherenkovSourcesBuffer: localState.stagedCherenkovSourcesBufferUsed,
            schroederProxyPlan: localState.candidateSchroederProxyPlan,
            schroederProxyExecutor: localState.schroederProxyExecutor,
            schroederProxyDrawCommands:
              localState.candidateSchroederProxyPlan?.drawCommands ?? null,
            schroederProxyCommandLineage:
              localState.candidateSchroederProxyPlan?.commandLineage ?? null
          });
          const targetResourceManifest = Object.freeze({
            texture: localState.presentationTarget.texture,
            textureView: localState.presentationTarget.textureView,
            depthTexture: localState.presentationTarget.depthTexture,
            depthView: localState.presentationTarget.depthView,
            baseTexture: localState.presentationTarget.baseTexture,
            baseView: localState.presentationTarget.baseView,
            diffPipeline: localState.presentationTarget.diffPipeline,
            diffBindGroup: localState.presentationTarget.diffBindGroup,
            diffCounterBuffer: localState.presentationTarget.diffCounterBuffer,
            readbackBuffer: localState.presentationTarget.readbackBuffer
          });
          const candidateGeneration =
            localState.presentationTarget.resourceGeneration;
          const presentationSerial =
            localState.presentationTarget.presentationSerial;
          const rejectPreparedStage = (reason) => ({
            valid: false,
            reason
          });
          const validatePreparedStage = () => {
            const publicationAdmission =
              localState.preparedStagePublicationAdmission?.();
            if (publicationAdmission?.admitted !== true) {
              return rejectPreparedStage(
                publicationAdmission?.reason
                || 'prepared candidate stage lost latest publication authority'
              );
            }
            if (
              ctx.running === false
              || ctx.nativeWebGpuKnownLostDeviceSet?.has(localState.bridge.device)
              || localState.bridge.device !== localState.presentationTarget.device
              || localState.submittedQueue !== localState.bridge.device.queue
              || localState.bridge.context == null
              || localState.bridge.format !== localState.presentationTarget.format
              || localState.bridge.canvas?.width !== localState.presentationTarget.width
              || localState.bridge.canvas?.height !== localState.presentationTarget.height
              || localState.bridge.configuredCanvasWidth !== localState.presentationTarget.width
              || localState.bridge.configuredCanvasHeight !== localState.presentationTarget.height
              || localState.bridge.configuredDevice !== localState.bridge.device
              || localState.bridge.configuredFormat !== localState.bridge.format
              || localState.bridge.configuredUsage
                !== ctx.SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE
            ) {
              return rejectPreparedStage(
                'prepared candidate stage device or canvas configuration changed'
              );
            }
            if (
              ctx.stagedSphNativeSurfaceRenderBridgeCandidates.get(localState.bridge)
                !== candidateStageRecord
              || ctx.stagedSphResidentSurfaceDrawCandidates.get(localState.renderSurfaceDraw)
                !== candidateResidentDrawRecord
              || candidateResidentDrawRecord?.commitPreparation
                !== candidateCommitPreparation
              || candidateCommitPreparation?.renderBridgeCandidate !== localState.bridge
              || candidateCommitPreparation?.renderBridgeRecord
                !== candidateStageRecord
              || candidateCommitPreparation?.residentDraw
                !== localState.renderSurfaceDraw
              || candidateCommitPreparation?.candidateGeneration
                !== candidateGeneration
              || candidateGeneration
                !== ctx.sphResidentNativeSurfaceResourceGeneration
              || candidateStageRecord.candidate !== localState.bridge
              || candidateStageRecord.residentDraw !== localState.renderSurfaceDraw
              || candidateStageRecord.residentDrawRecord
                !== candidateResidentDrawRecord
              || candidateStageRecord.candidatePresentationResourcesIsolated
                !== true
              || candidateStageRecord.candidatePresentationTargets
                !== localState.presentationTarget
              || candidateStageRecord.firstFrameSubmitted === true
              || candidateStageRecord.candidateDiscardCleanupCompleted === true
              || candidateStageRecord.candidateStageCleanupClaim != null
              || candidateStageRecord.candidateStageSubmissionReceipt != null
              || candidateStageRecord.candidateStageCleanupClaimStatus
                !== 'not-registered'
              || candidateProvisionalReceipt == null
              || candidateStageRecord.provisionalResourceReceipt
                !== candidateProvisionalReceipt
              || candidateProvisionalReceipt.bridge !== localState.bridge
              || candidateProvisionalReceipt.settled === true
            ) {
              return rejectPreparedStage(
                'prepared candidate stage transaction lineage changed'
              );
            }
            if (
              localState.presentationTarget.candidateRecord !== candidateStageRecord
              || localState.presentationTarget.candidateBridge !== localState.bridge
              || localState.presentationTarget.resourceGeneration !== candidateGeneration
              || localState.presentationTarget.presentationSerial !== presentationSerial
              || localState.presentationTarget.presentationSnapshot
                !== presentationSnapshot
              || localState.presentationTarget.presentationProofInUse !== true
              || localState.presentationTarget.readbackInUse === true
              || localState.presentationTarget.readbackMapPending === true
              || localState.presentationTarget.readbackPoisoned === true
              || localState.presentationTarget.released === true
              || localState.presentationTarget.retireRequested === true
              || localState.presentationTarget.submittedAtMs != null
              || localState.presentationTarget.submittedQueue != null
              || localState.presentationTarget.presentationCopySubmittedQueue != null
              || localState.presentationTarget.presentedAtMs != null
              || localState.presentationTarget.stageSubmissionReceipt != null
            ) {
              return rejectPreparedStage(
                'prepared candidate stage target lease changed'
              );
            }
            for (const [key, value] of Object.entries(targetResourceManifest)) {
              if (!Object.is(localState.presentationTarget[key], value)) {
                return rejectPreparedStage(
                  `prepared candidate stage target resource changed at ${key}`
                );
              }
            }
            const currentBridgeResourceManifest = {
              drawState: localState.bridge.drawState,
              bindGroup: localState.drawState.bindGroup,
              surfaceDrawExecution: localState.drawState.surfaceDrawExecution,
              surfaceInputBuffer: localState.drawState.surfaceInputBuffer,
              drawIndirectRowsBuffer: localState.drawState.drawIndirectRowsBuffer,
              drawOrder: localState.drawState.drawOrder,
              sourceAdditionalSurfaceDraws:
                localState.drawState.additionalSurfaceDraws,
              compactPositionDrawState:
                localState.drawState.compactPositionDrawState,
              cameraBuffer: localState.bridge.cameraBuffer,
              opaquePipeline: localState.bridge.opaquePipeline,
              refractivePipeline: localState.bridge.refractivePipeline,
              vaporPipeline: localState.bridge.vaporPipeline,
              refractiveBackfacePipeline:
                localState.bridge.refractiveBackfacePipeline,
              refractionDummyBindGroup: localState.bridge.refractionDummyBindGroup,
              refractionTargetSet: localState.bridge.refractionTargetSet,
              refractionCopyTexture: localState.bridge.refractionCopyTexture,
              refractionCopyView: localState.bridge.refractionCopyView,
              refractionBackfaceTexture: localState.bridge.refractionBackfaceTexture,
              refractionBackfaceView: localState.bridge.refractionBackfaceView,
              refractionBindGroup: localState.bridge.refractionBindGroup,
              boxWireframe: localState.bridge.boxWireframe,
              boxWireframeUniformBuffer:
                localState.bridge.boxWireframe?.uniformBuffer ?? null,
              boxWireframeBindGroup:
                localState.bridge.boxWireframe?.bindGroup ?? null,
              backgroundImageTexture: localState.bridge.backgroundImageTexture,
              backgroundImageRenderer: localState.bridge.backgroundImageRenderer,
              backgroundImageBindGroup:
                localState.bridge.backgroundImageRenderer?.bindGroup ?? null,
              backgroundImageStagedMrtBindGroup:
                localState.bridge.backgroundImageRenderer?.stagedMrtBindGroup ?? null,
              backgroundImageUniformBuffer:
                localState.bridge.backgroundImageRenderer?.uniformBuffer ?? null,
              environmentTexture: localState.bridge.envMapTexture,
              opticalRecordsBuffer: localState.bridge.opticalGpuBuffers?.recordsBuffer ?? null,
              packedNormalBuffer: localState.drawState.packedNormalBuffer ?? null,
              cherenkovVolumetricRenderer: localState.stagedCherenkovRendererUsed
                ? ctx.sphNativeCherenkovVolumetricRenderer
                : null,
              cherenkovSourcesBuffer: localState.stagedCherenkovSourcesBufferUsed && localState.bridge.device
                ? (latestSphNuclearCherenkovState(unwrapWebGpuCacheDevice(localState.bridge.device))?.cherenkovSourcesBuffer ?? null)
                : null,
              schroederProxyPlan:
                localState.bridge.nativeSurfaceCandidateSchroederProxyPlan,
              schroederProxyExecutor:
                localState.candidateSchroederProxyPlan?.executor ?? null,
              schroederProxyDrawCommands:
                localState.candidateSchroederProxyPlan?.drawCommands ?? null,
              schroederProxyCommandLineage:
                localState.candidateSchroederProxyPlan?.commandLineage ?? null
            };
            for (const [key, value] of Object.entries(
              bridgeResourceManifest
            )) {
              if (!Object.is(currentBridgeResourceManifest[key], value)) {
                return rejectPreparedStage(
                  `prepared candidate stage encoded resource manifest changed at ${key}`
                );
              }
            }
            if (
              additionalResourceManifest.length
                !== localState.additionalSurfaceDraws.length
              || additionalResourceManifest.some((entry, index) => {
                const draw = localState.additionalSurfaceDraws[index];
                return draw !== entry.draw
                  || draw?.surfaceDrawExecution
                    !== entry.surfaceDrawExecution
                  || draw?.schroederSpatialSourceFamily
                    !== entry.schroederSpatialSourceFamily
                  || draw?.bindGroup !== entry.bindGroup
                  || draw?.cameraBuffer !== entry.cameraBuffer
                  || draw?.surfaceInputBuffer !== entry.surfaceInputBuffer
                  || draw?.packedNormalBuffer !== entry.packedNormalBuffer
                  || draw?.temperatureBuffer !== entry.temperatureBuffer
                  || draw?.drawIndirectRowsBuffer
                    !== entry.drawIndirectRowsBuffer
                  || draw?.compactPositionDrawState
                    !== entry.compactPositionDrawState;
              })
            ) {
              return rejectPreparedStage(
                'prepared candidate stage additional-surface manifest changed'
              );
            }
            const primarySourceFamily = localState.drawState.surfaceDrawExecution
              ?.schroederSpatialSourceFamily ?? null;
            if (
              !ctx.validateSchroederNativeSurfaceDrawForFrame(
                localState.drawState.surfaceDrawExecution
              )
              || localState.additionalSurfaceDraws.some((draw) => {
                const additionalFamily =
                  draw?.schroederSpatialSourceFamily ?? null;
                if (!primarySourceFamily && !additionalFamily) return false;
                return !draw?.surfaceDrawExecution
                  || additionalFamily !== primarySourceFamily
                  || !ctx.validateSchroederNativeSurfaceDrawForFrame(
                    draw.surfaceDrawExecution
                  );
              })
            ) {
              return rejectPreparedStage(
                'prepared candidate stage source lineage is no longer live'
              );
            }
            const snapshotValidation =
              ctx.validateSphNativeSurfaceCandidatePresentationSnapshot({
                snapshot: presentationSnapshot,
                bridge: localState.bridge,
                residentDraw: localState.renderSurfaceDraw,
                record: candidateStageRecord,
                targets: localState.presentationTarget,
                candidateGeneration
              });
            if (!snapshotValidation.current) {
              return rejectPreparedStage(snapshotValidation.reason);
            }
            const proxyValidation =
              validateSphNativeSurfaceCandidateSchroederProxySubmission({
                snapshot: presentationSnapshot,
                targets: localState.presentationTarget
              });
            if (!proxyValidation.valid) {
              return rejectPreparedStage(proxyValidation.reason);
            }
            const proxyLease =
              localState.candidateSchroederProxyPlan?.executor?.retainedBufferLease
              ?? null;
            if (
              localState.candidateSchroederProxyPlan?.proxyRequired === true
              && (
                !proxyLease
                || !ctx.activeSchroederRenderProxyRetainedBufferLeases.has(
                  proxyLease
                )
              )
            ) {
              return rejectPreparedStage(
                'prepared candidate stage lost its proxy retained-buffer lease'
              );
            }
            if (
              localState.preparedStageBufferWrites.length
                !== 1 + additionalResourceManifest.length
              || localState.preparedStageBufferWrites[0]?.buffer
                !== bridgeResourceManifest.cameraBuffer
              || additionalResourceManifest.some((entry, index) => (
                localState.preparedStageBufferWrites[index + 1]?.buffer
                  !== entry.cameraBuffer
              ))
            ) {
              return rejectPreparedStage(
                'prepared candidate stage camera write manifest changed'
              );
            }
            return true;
          };
          const submitCandidateStage = () => {
            let producerClaim = null;
            try {
              producerClaim = registerQueueOrderedCleanupClaim(
                ctx.nativeSurfaceCandidateStageCleanupClaimIssuer,
                localState.bridge.device,
                {
                  producerOutput: candidateStageRecord,
                  cleanup: candidateStageCleanup
                }
              );
              candidateStageRecord.candidateStageCleanupClaim = producerClaim;
              candidateStageRecord.candidateStageCleanupClaimStatus =
                'registered';
              for (const write of localState.preparedStageBufferWrites) {
                localState.submittedQueue.writeBuffer(
                  write.buffer,
                  write.bufferOffset,
                  write.payloadBytes
                );
              }
              const submissionReceipt = submitQueueOrderedWork(
                localState.bridge.device,
                [localState.commandBuffer]
              );
              candidateStageRecord.candidateStageSubmissionReceipt =
                submissionReceipt;
              localState.presentationTarget.stageSubmissionReceipt = submissionReceipt;
            } catch (error) {
              if (producerClaim) {
                cancelQueueOrderedCleanupClaim(
                  producerClaim,
                  localState.bridge.device,
                  {
                    producerOutput: candidateStageRecord,
                    cleanup: candidateStageCleanup
                  }
                );
              }
              candidateStageRecord.candidateStageCleanupClaimStatus =
                'cancelled-after-submit-error';
              candidateStageRecord.candidateStageCleanupClaim = null;
              throw error;
            }
            localState.primaryFrameSubmitted = true;
            localState.bridge.lastRenderStatus =
              'native-webgpu-surface-candidate-staged-composite-submitted';
            localState.presentationTarget.submittedAtMs = ctx.nowMs();
            localState.presentationTarget.submittedQueue = localState.submittedQueue;
            localState.presentationTarget.submittedDrawCount = localState.submittedDrawCount;
            localState.presentationTarget.backgroundImageDrawn =
              Boolean(localState.backgroundImageDrawn);
            localState.bridge.nativeSurfaceCandidateStageSubmissionCount = Math.max(
              0,
              Math.round(
                Number(localState.bridge.nativeSurfaceCandidateStageSubmissionCount) || 0
              )
            ) + 1;
            localState.bridge.nativeSurfaceCandidateStageSubmittedAtMs =
              localState.presentationTarget.submittedAtMs;
            localState.bridge.lastTransparentCompositeMode = localState.nativeSurfaceClearOnly
              ? 'native-debug-clear-only'
              : 'disabled-opaque-pbr';
            localState.bridge.transparencyCompositeMode =
              localState.bridge.lastTransparentCompositeMode;
            localState.bridge.nativeSurfaceCandidateStagedCompositeStatus =
              'native-surface-candidate-staged-composite-submitted';
            localState.bridge.nativeSurfaceCandidateStagedCompositeReason = null;
            return {
              targets: localState.presentationTarget,
              serial: presentationSerial,
              candidateGeneration,
              byteLength: localState.presentationTarget.byteLength,
              submittedQueue: localState.submittedQueue,
              presentationSnapshot
            };
          };
          if (localState.deferStageSubmitUntilValidation) {
            return ctx.createSphNativeSurfacePreparedCandidateSubmission({
              device: localState.bridge.device,
              validate: validatePreparedStage,
              submit: submitCandidateStage,
              discard: () => {
                localState.bridge.nativeSurfaceCandidateStagedCompositeStatus =
                  'native-surface-candidate-prepared-command-discarded';
                localState.bridge.nativeSurfaceCandidateStagedCompositeReason =
                  'candidate command was discarded before queue submission';
              }
            });
          }
          submitCandidateStage();
          return true;
        }

export async function validateStagedSphNativeSurfaceCandidateForegroundLegacyReadbackRecord(ctx, {
    bridge,
    candidateGeneration
  } = {}) {
    const startedAtMs = ctx.nowMs();
    const serial = ctx.sphNativeSurfaceCandidateForegroundValidationSerial + 1;
    ctx.sphNativeSurfaceCandidateForegroundValidationSerial = serial;
    if (bridge?.enableRuntimePixelReadback !== true) {
      return ctx.stagedSphNativeSurfaceCandidateValidationResult({
        status: 'not-run',
        reason:
          'legacy staged native foreground runtime pixel readback is disabled',
        candidateGeneration,
        serial,
        startedAtMs
      });
    }
    const plan = ctx.stagedSphNativeSurfaceCandidateDrawPlan(bridge);
    const drawCount = plan.opaqueDraws.length
      + plan.refractiveDraws.length
      + plan.vaporDraws.length
      + plan.additionalOpaqueDraws.length
      + plan.additionalRefractiveDraws.length
      + plan.additionalVaporDraws.length;
    const device = bridge?.device || null;
    const format = bridge?.format || null;
    if (
      bridge?.rendererBridge !== ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
      || !device?.createCommandEncoder
      || !device?.queue?.submit
      || !plan.drawState?.bindGroup
      || !plan.drawState?.drawIndirectRowsBuffer
      || !bridge.opaquePipeline
      || !bridge.refractivePipeline
      || !bridge.refractionDummyBindGroup
      || !format
    ) {
      return ctx.stagedSphNativeSurfaceCandidateValidationResult({
        status: 'error',
        reason: 'staged native foreground validation lacks a complete candidate draw pipeline',
        candidateGeneration,
        serial,
        startedAtMs,
        drawCount
      });
    }
    if (drawCount === 0) {
      return ctx.stagedSphNativeSurfaceCandidateValidationResult({
        status: 'failed',
        reason: 'staged native foreground validation received no draw descriptors',
        candidateGeneration,
        serial,
        startedAtMs,
        drawCount
      });
    }
    if (
      (plan.vaporDraws.length > 0 || plan.additionalVaporDraws.length > 0)
      && !bridge.vaporPipeline
    ) {
      return ctx.stagedSphNativeSurfaceCandidateValidationResult({
        status: 'error',
        reason: 'staged native vapor foreground validation lacks its render pipeline',
        candidateGeneration,
        serial,
        startedAtMs,
        drawCount
      });
    }
    let targets = null;
    try {
      const validationTransaction =
        await ctx.runSphNativeSurfaceCandidateValidationTransaction({
          device,
          transaction: () => {
            targets =
              ctx.ensureStagedSphNativeSurfaceCandidateForegroundValidationTargets(
                device,
                format
              );
            if (targets.readbackInUse) {
              throw new TypeError(
                'staged native foreground validation readback pool is already in use'
              );
            }
            const readbackBuffer = targets.readbackBuffer;
            const readbackGeneration = targets.readbackGeneration;
            if (!readbackBuffer) {
              throw new TypeError(
                'staged native foreground validation readback buffer is unavailable'
              );
            }
            targets.readbackInUse = true;
            targets.readbackStatus = 'encoding';
            try {
              ctx.camera.updateMatrixWorld?.();
              ctx.camera.matrixWorldInverse?.copy?.(ctx.camera.matrixWorld)?.invert?.();
              const viewProjection = new ctx.Three.Matrix4().multiplyMatrices(
                ctx.camera.projectionMatrix,
                ctx.camera.matrixWorldInverse
              );
              const inverseViewProjection = new ctx.Three.Matrix4()
                .copy(viewProjection)
                .invert();
              if (
                plan.drawState.surfaceInputLayout
                === 'webgpu-marching-cubes-compact-position-rows'
              ) {
                device.queue.writeBuffer(
                  bridge.cameraBuffer,
                  0,
                  ctx.compactPositionCameraUniformPayload({
                    viewProjection,
                    inverseViewProjection,
                    compactPositionDrawState:
                      plan.drawState.compactPositionDrawState,
                    cameraPosition: [
                      ctx.camera.position.x,
                      ctx.camera.position.y,
                      ctx.camera.position.z
                    ],
                    lightingProfile: ctx.sceneLightingProfile
                  })
                );
              } else {
                device.queue.writeBuffer(
                  bridge.cameraBuffer,
                  0,
                  new Float32Array(viewProjection.elements)
                );
              }
              for (const additionalDraw of plan.additionalSurfaceDraws) {
                device.queue.writeBuffer(
                  additionalDraw.cameraBuffer,
                  0,
                  ctx.compactPositionCameraUniformPayload({
                    viewProjection,
                    inverseViewProjection,
                    compactPositionDrawState:
                      additionalDraw.compactPositionDrawState,
                    cameraPosition: [
                      ctx.camera.position.x,
                      ctx.camera.position.y,
                      ctx.camera.position.z
                    ],
                    lightingProfile: ctx.sceneLightingProfile
                  })
                );
              }
              const encoder = device.createCommandEncoder({
                label: 'ulg-sph-staged-native-surface-foreground-validation'
              });
              const pass = encoder.beginRenderPass({
                colorAttachments: [{
                  view: targets.texture.createView(),
                  clearValue: { r: 0, g: 0, b: 0, a: 0 },
                  loadOp: 'clear',
                  storeOp: 'store'
                }],
                depthStencilAttachment: {
                  view: targets.depthTexture.createView(),
                  depthClearValue: 1,
                  depthLoadOp: 'clear',
                  depthStoreOp: 'store'
                }
              });
              const drawPrimary = (pipeline, draws) => {
                if (!draws.length) return;
                pass.setPipeline(pipeline);
                pass.setBindGroup(0, plan.drawState.bindGroup);
                pass.setBindGroup(1, bridge.refractionDummyBindGroup);
                for (const draw of draws) {
                  pass.drawIndirect(
                    plan.drawState.drawIndirectRowsBuffer,
                    draw.indirectOffsetBytes
                  );
                }
              };
              const drawAdditional = (pipeline, draws) => {
                if (!draws.length) return;
                pass.setPipeline(pipeline);
                pass.setBindGroup(1, bridge.refractionDummyBindGroup);
                for (const draw of draws) {
                  pass.setBindGroup(0, draw.bindGroup);
                  pass.drawIndirect(draw.drawIndirectRowsBuffer, 0);
                }
              };
              drawPrimary(bridge.opaquePipeline, plan.opaqueDraws);
              drawAdditional(bridge.opaquePipeline, plan.additionalOpaqueDraws);
              drawPrimary(bridge.refractivePipeline, plan.refractiveDraws);
              drawAdditional(
                bridge.refractivePipeline,
                plan.additionalRefractiveDraws
              );
              drawPrimary(bridge.vaporPipeline, plan.vaporDraws);
              drawAdditional(bridge.vaporPipeline, plan.additionalVaporDraws);
              pass.end();
              encoder.copyTextureToBuffer(
                { texture: targets.texture },
                {
                  buffer: readbackBuffer,
                  bytesPerRow: targets.bytesPerRow,
                  rowsPerImage: targets.height
                },
                {
                  width: targets.width,
                  height: targets.height,
                  depthOrArrayLayers: 1
                }
              );
              device.queue.submit([encoder.finish()]);
              targets.readbackStatus = 'submitted';
              return {
                targets,
                readbackBuffer,
                readbackGeneration,
                width: targets.width,
                height: targets.height,
                byteLength: targets.byteLength
              };
            } catch (error) {
              ctx.replaceStagedSphNativeSurfaceCandidateForegroundReadbackBuffer(
                targets,
                'foreground-validation-submission-failed'
              );
              throw error;
            }
          },
          completeTransaction: async (submission) => {
            const {
              targets: submittedTargets,
              readbackBuffer,
              readbackGeneration,
              width,
              height,
              byteLength
            } = submission || {};
            if (
              submittedTargets !== ctx.sphNativeSurfaceCandidateForegroundValidationTargets
              || submittedTargets?.device !== device
              || submittedTargets?.readbackBuffer !== readbackBuffer
              || submittedTargets?.readbackGeneration !== readbackGeneration
              || ctx.nativeWebGpuKnownLostDeviceSet?.has(device)
              || ctx.running === false
            ) {
              throw new TypeError(
                'staged native foreground validation readback lineage changed before mapping'
              );
            }
            let mapped = false;
            try {
              submittedTargets.readbackStatus = 'mapping';
              const mapPromise = Promise.resolve(
                readbackBuffer.mapAsync(
                  ctx.GPU_MAP_MODE.READ,
                  0,
                  byteLength
                )
              ).then(() => 'mapped');
              let timeoutHandle = null;
              const timeoutPromise = new Promise((resolve) => {
                timeoutHandle = setTimeout(
                  () => resolve('timeout'),
                  ctx.SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS
                );
              });
              const mapStatus = await Promise.race([
                mapPromise,
                timeoutPromise
              ]);
              clearTimeout(timeoutHandle);
              if (mapStatus !== 'mapped') {
                mapPromise.catch(() => {});
                ctx.replaceStagedSphNativeSurfaceCandidateForegroundReadbackBuffer(
                  submittedTargets,
                  'foreground-validation-map-timeout'
                );
                return {
                  status: 'not-run',
                  reason:
                    'staged native foreground validation timed out before publication',
                  width,
                  height,
                  readbackGeneration
                };
              }
              mapped = true;
              if (
                submittedTargets !== ctx.sphNativeSurfaceCandidateForegroundValidationTargets
                || submittedTargets.readbackBuffer !== readbackBuffer
                || submittedTargets.readbackGeneration !== readbackGeneration
                || ctx.nativeWebGpuKnownLostDeviceSet?.has(device)
                || ctx.running === false
              ) {
                throw new TypeError(
                  'staged native foreground validation readback lineage changed while mapping'
                );
              }
              const bytes = Uint8Array.from(new Uint8Array(
                readbackBuffer.getMappedRange(0, byteLength)
              ));
              readbackBuffer.unmap();
              mapped = false;
              submittedTargets.readbackInUse = false;
              submittedTargets.readbackStatus = 'idle';
              return {
                status: 'mapped',
                bytes,
                width,
                height,
                readbackGeneration
              };
            } finally {
              if (mapped) {
                try { readbackBuffer?.unmap?.(); } catch { /* device teardown */ }
              }
            }
          },
          discardTransaction: (submission) => {
            const submittedTargets = submission?.targets || null;
            if (!submittedTargets) return null;
            if (
              submittedTargets.readbackBuffer === submission.readbackBuffer
              && submittedTargets.readbackGeneration === submission.readbackGeneration
            ) {
              return ctx.replaceStagedSphNativeSurfaceCandidateForegroundReadbackBuffer(
                submittedTargets,
                'foreground-validation-command-or-map-failed'
              );
            }
            return null;
          }
        });
      const validationTransactionEvidence = {
        schema: validationTransaction.schema,
        status: validationTransaction.status,
        ok: validationTransaction.ok,
        errorScopeSupported: validationTransaction.errorScopeSupported,
        pushedFilters: [...validationTransaction.pushedFilters],
        errors: validationTransaction.errors.map((error) => ({ ...error })),
        reason: validationTransaction.reason,
        transactionValueDiscarded:
          validationTransaction.transactionValueDiscarded,
        transactionStatus:
          validationTransaction.transactionValue?.status ?? null,
        transactionByteLength:
          validationTransaction.transactionValue?.bytes?.byteLength ?? 0
      };
      if (!validationTransaction.ok) {
        const scopedReason = validationTransaction.errors
          .map((error) => [
            error.filter || error.source,
            error.name,
            error.message
          ].filter(Boolean).join(': '))
          .join('; ');
        return ctx.stagedSphNativeSurfaceCandidateValidationResult({
          status: 'error',
          reason:
            `staged native foreground validation command rejected: ${scopedReason}`,
          candidateGeneration,
          serial,
          startedAtMs,
          drawCount,
          validationTransaction: validationTransactionEvidence,
          width: targets?.width,
          height: targets?.height
        });
      }
      const validationReadback = validationTransaction.transactionValue;
      if (validationReadback?.status !== 'mapped') {
        return ctx.stagedSphNativeSurfaceCandidateValidationResult({
          status: validationReadback?.status || 'not-run',
          reason: validationReadback?.reason
            || 'staged native foreground validation did not produce current-attempt bytes',
          candidateGeneration,
          serial,
          startedAtMs,
          drawCount,
          validationTransaction: validationTransactionEvidence,
          width: validationReadback?.width ?? targets?.width,
          height: validationReadback?.height ?? targets?.height
        });
      }
      const bytes = validationReadback.bytes;
      let nonzeroPixelCount = 0;
      let sample = null;
      for (let offset = 0; offset < bytes.length; offset += 4) {
        if (
          bytes[offset] > 0
          || bytes[offset + 1] > 0
          || bytes[offset + 2] > 0
          || bytes[offset + 3] > 0
        ) {
          nonzeroPixelCount += 1;
          if (!sample) sample = Array.from(bytes.slice(offset, offset + 4));
        }
      }
      const pixelCount = validationReadback.width * validationReadback.height;
      const status = nonzeroPixelCount > 0 ? 'passed' : 'failed';
      const reason = nonzeroPixelCount > 0
        ? `staged foreground validation observed ${nonzeroPixelCount}/${pixelCount} nonzero pixels`
        : 'staged foreground validation returned transparent black for every sampled pixel';
      bridge.offscreenValidationStatus = status;
      bridge.nativeWebGpuSurfaceConsumerOffscreenValidationStatus = status;
      bridge.offscreenValidationReason = reason;
      bridge.nativeWebGpuSurfaceConsumerOffscreenValidationReason = reason;
      bridge.offscreenValidationSample = sample;
      bridge.offscreenValidationNonzeroPixelCount = nonzeroPixelCount;
      bridge.offscreenValidationPixelCount = pixelCount;
      bridge.offscreenValidationResourceGeneration = candidateGeneration;
      bridge.offscreenValidationTargetResourceGeneration = candidateGeneration;
      bridge.offscreenValidationAttemptResourceGeneration = candidateGeneration;
      bridge.offscreenValidationAttemptCount = 1;
      bridge.offscreenValidationTextureFormat = format;
      bridge.offscreenValidationWidth = validationReadback.width;
      bridge.offscreenValidationHeight = validationReadback.height;
      bridge.offscreenValidationPending = false;
      return ctx.stagedSphNativeSurfaceCandidateValidationResult({
        status,
        reason,
        candidateGeneration,
        serial,
        startedAtMs,
        drawCount,
        nonzeroPixelCount,
        pixelCount,
        sample,
        validationTransaction: validationTransactionEvidence,
        width: validationReadback.width,
        height: validationReadback.height
      });
    } catch (error) {
      if (
        ctx.nativeWebGpuKnownLostDeviceSet?.has(device)
        || ctx.running === false
      ) {
        ctx.releaseStagedSphNativeSurfaceCandidateForegroundValidationTargets();
      } else if (
        targets === ctx.sphNativeSurfaceCandidateForegroundValidationTargets
        && targets?.readbackInUse
      ) {
        ctx.replaceStagedSphNativeSurfaceCandidateForegroundReadbackBuffer(
          targets,
          'foreground-validation-unexpected-failure'
        );
      }
      return ctx.stagedSphNativeSurfaceCandidateValidationResult({
        status: 'error',
        reason: error instanceof Error ? error.message : String(error),
        candidateGeneration,
        serial,
        startedAtMs,
        drawCount,
        width: targets?.width,
        height: targets?.height
      });
    }
  }

export function setParticlesRecord(ctx, {
    positionsM,
    colorsRgb,
    particleRadiiM = null,
    materials = null,
    emissiveByMaterial = null,
    emissiveTemperatureByMaterial = null,
    materialProperties = null,
    reactions = null,
    reactionContactRadiusM = null,
    sphGpuParticleState: nextSphGpuParticleState = null,
    mlsMpmGpuParticleState: nextMlsMpmGpuParticleState = null,
    renderDomainCounts = null,
    physicalLawGroups = null,
    requestedPhysicalLawGroups = null,
    reactionActivationPolicy = null,
    surfaceTensionLawAdmission = null,
    wallTemperaturesK = null,
    wallReservoirAuthority = null,
    ambientTemperatureK = null,
    thermalEnvironmentAuthority = null,
    nuclearCherenkovSources = null,
    nuclearCherenkovSnapshot = null,
    staticTableCache = null
  }) {
    const timingStartMs = ctx.nowMs();
    const residentExecutionGeneration = ctx.advanceMlsMpmResidentExecutionGeneration('set-particles');
    const nextSphParticleGasSeedActionable = Boolean(
      nextSphGpuParticleState
      && (
        nextSphGpuParticleState.cpuStateStale === true
        || nextSphGpuParticleState.status === 'gpu-resident-unread-ready'
        || sphGpuParticleStateHasGasCandidateIndication(
          nextSphGpuParticleState
        )
      )
    );
    const stageMs = {};
    const measure = (name, fn) => {
      const startMs = ctx.nowMs();
      try {
        return fn();
      } finally {
        stageMs[name] = Math.max(0, ctx.nowMs() - startMs);
      }
    };
    const skipCpuSurfaceGeometry = ctx.useResidentThreeSurfaceBridgeByDefault;
    const batches = measure('surfaceBatching', () => (
      skipCpuSurfaceGeometry
        ? []
        : ctx.createContinuousSurfaceBatches({
          positionsM,
          colorsRgb,
          particleRadiiM,
          materials,
          renderDomainCounts,
          boxEdgeM: ctx.boxEdgeM,
          boxDimsM: ctx.dims,
          smoothingLengthM: nextSphGpuParticleState?.smoothingLengthM ?? null
        })
    ));
    const cpuSurfaceBatches = measure('cpuSurfaceMerge', () => (
      skipCpuSurfaceGeometry
        ? []
        : ctx.mergeSameMaterialPhaseSurfaceBatchesForRenderField(batches, {
          phasePredicate: (phase) => String(phase || '').toLowerCase() === 'liquid'
        })
    ));
    const residentSeedBatches = measure('residentSurfaceSeedBatches', () => (
      skipCpuSurfaceGeometry
        ? ctx.createResidentMaterialSeedSurfaceBatches({
          materials,
          positionsM,
          colorsRgb,
          particleRadiiM,
          renderDomainCounts,
          smoothingLengthM: nextSphGpuParticleState?.smoothingLengthM ?? null
        })
        : []
    ));
    ctx.currentMaterialProperties = materialProperties || null;
    ctx.currentRenderDomainCounts = ctx.normalizeRenderDomainCounts(renderDomainCounts);
    ctx.currentPhysicalLawGroups = ctx.normalizePhysicalLawGroups(physicalLawGroups);
    ctx.currentRequestedPhysicalLawGroups = ctx.normalizePhysicalLawGroups(
      requestedPhysicalLawGroups ?? physicalLawGroups
    );
    ctx.currentReactionActivationPolicy =
      normalizeSchroederReactionActivationPolicy(
        reactionActivationPolicy,
        SCHROEDER_REACTION_ACTIVATION_POLICY_SHADOW
      );
    ctx.currentSurfaceTensionLawAdmission = surfaceTensionLawAdmission || null;
    ctx.currentPhysicalLawGroups.surfaceTension = Boolean(
      ctx.currentPhysicalLawGroups.surfaceTension
      && ctx.currentRequestedPhysicalLawGroups.surfaceTension
      && ctx.currentRequestedPhysicalLawGroups.mechanics
      && ctx.currentSurfaceTensionLawAdmission?.admitted === true
    );
    ctx.currentWallReservoirAuthority =
      wallTemperaturesK != null || wallReservoirAuthority != null
        ? resolveSphWallReservoirAuthority({
            wallTemperaturesK:
              wallTemperaturesK == null ? undefined : wallTemperaturesK,
            wallReservoirAuthority,
            source: 'sph-phase-scene-particle-state'
          })
        : null;
    ctx.currentWallTemperaturesK = ctx.currentWallReservoirAuthority
      ? { ...ctx.currentWallReservoirAuthority.faces }
      : null;
    ctx.currentThermalEnvironmentAuthority =
      ambientTemperatureK != null || thermalEnvironmentAuthority != null
        ? resolveSphThermalEnvironmentAuthority({
            ambientTemperatureK:
              ambientTemperatureK == null ? undefined : ambientTemperatureK,
            thermalEnvironmentAuthority,
            source: 'sph-phase-scene-particle-state'
          })
        : null;
    ctx.currentAmbientTemperatureK =
      ctx.currentThermalEnvironmentAuthority?.ambientTemperatureK;
    const renderDomainPositionBounds = ctx.renderDomainPositionBoundsFromPositions(positionsM, ctx.currentRenderDomainCounts);
    ctx.scene.userData.sphRenderDomainCounts = ctx.currentRenderDomainCounts ? { ...ctx.currentRenderDomainCounts } : null;
    ctx.scene.userData.sphRenderDomainPositionBounds = renderDomainPositionBounds;
    ctx.scene.userData.sphPhysicalLawGroups = { ...ctx.currentPhysicalLawGroups };
    ctx.scene.userData.sphRequestedPhysicalLawGroups = {
      ...ctx.currentRequestedPhysicalLawGroups
    };
    ctx.scene.userData.sphReactionActivationPolicy =
      ctx.currentReactionActivationPolicy;
    ctx.scene.userData.sphSurfaceTensionLawAdmission =
      ctx.currentSurfaceTensionLawAdmission;
    ctx.scene.userData.sphThermalEnvironmentAuthority =
      ctx.currentThermalEnvironmentAuthority;
    ctx.scene.userData.sphWallReservoirAuthority =
      ctx.currentWallReservoirAuthority;
    ctx.currentNuclearCherenkovSources =
      nuclearCherenkovSources && Array.isArray(nuclearCherenkovSources.sources) && nuclearCherenkovSources.sources.length > 0
        ? nuclearCherenkovSources
        : null;
    ctx.sphNativeNuclearSeedResetPending = true;
    if (!ctx.currentNuclearCherenkovSources && ctx.sphNativeNuclearDevices.size > 0) {
      ctx.clearAllPageNativeNuclearDevices();
      ctx.sphNativeNuclearSeedResetPending = false;
    }
    ctx.scene.userData.sphNuclearCherenkovStatus = nuclearCherenkovSnapshot ?? null;
    globalThis.__ulgNuclearCherenkovStatus = nuclearCherenkovSnapshot ?? null;
    const collectiveOpticalInputs = measure(
      'collectiveOpticalStaticInputs',
      () => ctx.sphCollectiveOpticalStaticInputsFromViewState({
        materialProperties: materialProperties || {},
        materials: (skipCpuSurfaceGeometry
          ? residentSeedBatches
          : batches).map((batch) => batch?.descriptor ?? batch),
        initialParticleSpacing: {
          materialPropertyBankGpuWarmInputTable:
            nextSphGpuParticleState?.materialPropertyBankWarmInputTable ?? null
        }
      })
    );
    ctx.collectiveOpticalRouteDescriptors =
      collectiveOpticalInputs.collectiveOpticalRouteDescriptors;
    ctx.collectiveOpticalGpuTable =
      collectiveOpticalInputs.collectiveOpticalGpuTable;
    ctx.sphDispersedMediumOpticalClosureTable =
      collectiveOpticalInputs.dispersedMediumOpticalClosureTable;
    const phaseCarrierPlan = nextSphGpuParticleState?.phaseCarrierPlan ?? null;
    const dispersedMediumProducerTopologyReady = Boolean(
      phaseCarrierPlan?.schema === 'peercompute.ulg.sph-phase-carrier-plan.v2'
      && phaseCarrierPlan.status === 'phase-lane-capacity-ready'
      && Number(phaseCarrierPlan.phaseLaneCount) === 4
      && phaseCarrierPlan.phaseCompanionLanesRequired === true
      && ctx.sphDispersedMediumOpticalClosureTable?.readyRowCount > 0
    );
    const prospectiveDispersedMediumProducerTopologyReady = Boolean(
      phaseCarrierPlan?.schema === 'peercompute.ulg.sph-phase-carrier-plan.v2'
      && phaseCarrierPlan.status === 'phase-lane-capacity-ready'
      && Number(phaseCarrierPlan.phaseLaneCount) === 1
      && phaseCarrierPlan.phaseCompanionLanesRequired === false
      && ctx.sphDispersedMediumOpticalClosureTable?.readyRowCount > 0
    );
    const candidateDispersedMediumOpticsSeedRows =
      dispersedMediumProducerTopologyReady
        ? measure('dispersedMediumOpticsSeedRows', () => (
            ctx.buildSphDispersedMediumOpticsProducerSeedRowsFromParticleState({
              sphParticleState: nextSphGpuParticleState,
              opticalClosureTable: ctx.sphDispersedMediumOpticalClosureTable
            })
          ))
        : null;
    const candidateProspectiveDispersedMediumOpticsSeedRows =
      prospectiveDispersedMediumProducerTopologyReady
        ? measure('prospectiveDispersedMediumOpticsSeedRows', () => (
            ctx.buildSphDispersedMediumOpticsProducerSeedRowsForProspectiveFourLaneMaterialization({
              sphParticleState: nextSphGpuParticleState,
              opticalClosureTable: ctx.sphDispersedMediumOpticalClosureTable
            })
          ))
        : null;
    ctx.sphDispersedMediumOpticsSeedRows =
      candidateDispersedMediumOpticsSeedRows?.readyRowCount > 0
        ? candidateDispersedMediumOpticsSeedRows
        : null;
    ctx.sphProspectiveFourLaneDispersedMediumOpticsSeedRows =
      candidateProspectiveDispersedMediumOpticsSeedRows?.readyRowCount > 0
        ? candidateProspectiveDispersedMediumOpticsSeedRows
        : null;
    ctx.scene.userData.sphCollectiveOpticalRouteDescriptors =
      ctx.collectiveOpticalRouteDescriptors;
    ctx.scene.userData.sphCollectiveOpticalGpuTable =
      ctx.collectiveOpticalGpuTable;
    ctx.scene.userData.sphDispersedMediumOpticalClosureTable =
      ctx.sphDispersedMediumOpticalClosureTable;
    ctx.scene.userData.sphDispersedMediumOpticsSeedRows =
      ctx.sphDispersedMediumOpticsSeedRows;
    ctx.scene.userData.sphProspectiveFourLaneDispersedMediumOpticsSeedRows =
      ctx.sphProspectiveFourLaneDispersedMediumOpticsSeedRows;
    const liveThermalMaterialTable = measure('thermalMaterialTable', () => (
      materialProperties
        ? ctx.buildSphThermalMaterialTable(materialProperties, {
            materialPropertyBankGpuWarmInputTable:
              nextSphGpuParticleState?.materialPropertyBankWarmInputTable ?? null
          })
        : null
    ));
    const staticThermalMaterialTableMatches = ctx.thermalMaterialTablesExactlyEqual(
      staticTableCache?.thermalMaterialTable,
      liveThermalMaterialTable
    );
    const staticThermalMaterialTableRowHash =
      staticTableCache?.thermalMaterialTable?.cache?.rowHash ?? null;
    const staticThermalTrioLineageMatches = Boolean(
      staticThermalMaterialTableRowHash
      && staticTableCache?.thermalClosureGraphSet
        ?.sourceThermalMaterialTableRowHash === staticThermalMaterialTableRowHash
      && staticTableCache?.thermalPhaseResponseTable
        ?.sourceThermalMaterialTableRowHash === staticThermalMaterialTableRowHash
    );
    const staticThermalTrioAdmitted = Boolean(
      staticThermalMaterialTableMatches
      && staticThermalTrioLineageMatches
      && staticTableCache?.thermalClosureGraphSet?.schema
      && staticTableCache?.thermalPhaseResponseTable?.schema
    );
    const staticThermalTrioAdmissionStatus = staticThermalTrioAdmitted
      ? 'admitted'
      : !staticTableCache?.thermalMaterialTable
      ? 'not-requested'
      : !staticThermalMaterialTableMatches
      ? 'thermal-material-table-content-mismatch'
      : !staticThermalTrioLineageMatches
      ? 'thermal-trio-lineage-mismatch'
      : 'thermal-trio-incomplete';
    ctx.sphThermalMaterialTable = staticThermalTrioAdmitted
      ? staticTableCache.thermalMaterialTable
      : liveThermalMaterialTable;
    ctx.sphThermalClosureGraphBuffers = measure('thermalClosureGraphs', () => (
      staticThermalTrioAdmitted
        ? staticTableCache.thermalClosureGraphSet
        : ctx.sphThermalMaterialTable
        ? ctx.buildSphThermalClosureGraphBuffers(ctx.sphThermalMaterialTable)
        : null
    ));
    ctx.sphThermalPhaseResponseTable = measure('thermalPhaseResponse', () => (
      staticThermalTrioAdmitted
        ? staticTableCache.thermalPhaseResponseTable
        : ctx.sphThermalMaterialTable && ctx.sphThermalClosureGraphBuffers
        ? ctx.buildSphThermalPhaseResponseTable(ctx.sphThermalMaterialTable, ctx.sphThermalClosureGraphBuffers)
        : null
    ));
    ctx.mlsMpmMechanicsMaterialTable = measure('mechanicsMaterialTable', () => (
      materialProperties
        ? buildMlsMpmMechanicsMaterialTable(materialProperties, {
          soundSpeedScale: nextMlsMpmGpuParticleState?.soundSpeedScale,
          cflMaxSoundSpeedMPerS: nextMlsMpmGpuParticleState?.cflMaxSoundSpeedMPerS,
          liquidCflMaxSoundSpeedMPerS: nextMlsMpmGpuParticleState?.liquidCflMaxSoundSpeedMPerS,
          minGasSoundSpeedMPerS: nextMlsMpmGpuParticleState?.minGasSoundSpeedMPerS,
          viscosityEnabled: ctx.currentPhysicalLawGroups.viscosity,
          mlsMpmArtificialViscosityAlpha: nextMlsMpmGpuParticleState?.mlsMpmArtificialViscosityAlpha,
          viscosityLengthM: nextMlsMpmGpuParticleState?.viscosityLengthM
            ?? nextMlsMpmGpuParticleState?.gridSpacingM
            ?? nextSphGpuParticleState?.smoothingLengthM,
          surfaceTensionEnabled: ctx.currentPhysicalLawGroups.surfaceTension,
          materialPropertyBankGpuWarmInputTable:
            nextSphGpuParticleState?.materialPropertyBankWarmInputTable ?? null
        })
        : null
    ));
    const nextMechanicsMaterialPhaseSignature = ctx.mlsMpmMechanicsMaterialPhaseSignature();
    if (
      ctx.mlsMpmMechanicsMaterialPhaseUpload
      && ctx.mlsMpmMechanicsMaterialPhaseUploadSignature !== nextMechanicsMaterialPhaseSignature
    ) {
      ctx.clearMlsMpmMechanicsMaterialPhaseUpload();
    }
    const nextThermalResponseGraphSignature = ctx.sphThermalResponseGraphSignature();
    if (
      ctx.sphThermalResponseGraphUpload
      && ctx.sphThermalResponseGraphUploadSignature !== nextThermalResponseGraphSignature
    ) {
      ctx.clearSphThermalResponseGraphUpload();
    }
    const liveReactionTable = measure('reactionTable', () => (
      materialProperties
        ? ctx.buildSphReactionTableFromViewState({
            reactions,
            materialProperties,
            reactionContactRadiusM,
            sphGpuParticleState: nextSphGpuParticleState,
            mlsMpmGpuParticleState: nextMlsMpmGpuParticleState
          }, { thermalMaterialTable: ctx.sphThermalMaterialTable })
        : null
    ));
    const staticReactionTableAdmitted = Boolean(
      staticTableCache?.reactionTable?.schema === ULG_SPH_GPU_REACTION_TABLE_SCHEMA
      && ctx.reactionTablesExactlyEqual(staticTableCache.reactionTable, liveReactionTable)
    );
    const staticReactionTableAdmissionStatus = staticReactionTableAdmitted
      ? 'admitted'
      : !staticTableCache?.reactionTable
      ? 'not-requested'
      : 'reaction-table-content-mismatch';
    ctx.sphReactionTable = staticReactionTableAdmitted
      ? staticTableCache.reactionTable
      : liveReactionTable;
    const residentFieldBatches = measure('residentSurfaceBatches', () => (
      skipCpuSurfaceGeometry
        ? ctx.createResidentRenderSurfaceBatches({
          particleBatches: residentSeedBatches,
          materialProperties,
          reactionTable: ctx.sphReactionTable,
          smoothingLengthM: nextSphGpuParticleState?.smoothingLengthM ?? null
        })
        : ctx.createResidentRenderSurfaceBatches({
          particleBatches: batches,
          materialProperties,
          reactionTable: ctx.sphReactionTable,
          smoothingLengthM: nextSphGpuParticleState?.smoothingLengthM ?? null
        })
    ));
    const sameMaterialDomainMergeDiagnostics =
      ctx.sameMaterialDomainMergeDiagnosticsFromBatches(residentFieldBatches);
    const nextSurfaceBatchIdentitySignature = ctx.residentSurfaceBatchIdentitySignature(residentFieldBatches);
    measure('opticalState', () => ctx.rebuildOpticalStateForSurfaceBatchesWithCache(residentFieldBatches, {
      materialProperties,
      cachedOpticalGpuTable: staticTableCache?.opticalGpuTable || null,
      materialPropertyBankGpuWarmInputTable:
        nextSphGpuParticleState?.materialPropertyBankWarmInputTable ?? null
    }));
    const residentSurfaceState = measure('residentSurfaceTable', () => (
      skipCpuSurfaceGeometry
        ? ctx.captureResidentRenderSurfaceState({
          particleBatches: residentSeedBatches,
          fieldBatches: residentFieldBatches,
          emissiveByMaterial,
          emissiveTemperatureByMaterial,
          materialProperties
        })
        : ctx.captureResidentRenderSurfaceState({
          particleBatches: batches,
          fieldBatches: residentFieldBatches,
          emissiveByMaterial,
          emissiveTemperatureByMaterial,
          materialProperties
        })
    ));
    ctx.scene.userData.sphThermalMaterialTable = ctx.sphThermalMaterialTable;
    ctx.scene.userData.sphThermalClosureGraphBuffers = ctx.sphThermalClosureGraphBuffers;
    ctx.scene.userData.sphThermalPhaseResponseTable = ctx.sphThermalPhaseResponseTable;
    ctx.scene.userData.sphSameMaterialDomainMergeDiagnostics = sameMaterialDomainMergeDiagnostics;
    ctx.scene.userData.sphThermalResponseGraphUpload = ctx.sphThermalResponseGraphUpload;
    ctx.scene.userData.mlsMpmMechanicsMaterialTable = ctx.mlsMpmMechanicsMaterialTable;
    ctx.scene.userData.mlsMpmMechanicsMaterialPhaseUpload = ctx.mlsMpmMechanicsMaterialPhaseUpload;
    ctx.scene.userData.sphReactionTable = ctx.sphReactionTable;
    if (ctx.shouldRetainResidentSurfaceDrawOverlay({
      previousSurfaceBatchSignature: ctx.currentSurfaceBatchIdentitySignature,
      nextSurfaceBatchSignature: nextSurfaceBatchIdentitySignature,
      hasResidentSurfaceDraw: Boolean(ctx.sphResidentSurfaceDraw),
      hasResidentRenderBridge: ctx.hasVisibleResidentSurfaceDrawBridge(ctx.sphResidentSurfaceDrawRenderBridge),
      allowEmptySurfaceSignature: skipCpuSurfaceGeometry
    })) {
      ctx.markSphResidentSurfaceDrawOverlayRetained('cpu-particle-sync-pending-resident-overlay-refresh');
    } else {
      ctx.clearSphResidentSurfaceDrawArtifacts();
    }
    ctx.currentSurfaceBatchIdentitySignature = nextSurfaceBatchIdentitySignature;
    ctx.publishSphResidentMaterialInterfaceState(null);
    ctx.sphResidentRenderState = null;
    ctx.scene.userData.sphResidentRenderState = null;
    ctx.publishSphResidentPressureInterfaceState(null);
    ctx.destroyPressureInterfaceForceRowsUpload();
    ctx.clearSphGpuParticleUpload();
    if (ctx.workerSchroederLaneState) {
      // Particle contents are not part of the clone-safe configuration
      // signature. Commit replacement and retained-lane invalidation at the
      // same boundary so equal-shaped presets cannot reuse old GPU state.
      ctx.workerSchroederLaneState.poisoned = true;
    }
    ctx.sphGpuParticleState = nextSphGpuParticleState;
    ctx.sphParticleGasSeedActionable = nextSphParticleGasSeedActionable;
    ctx.scene.userData.sphGpuParticleState = ctx.sphGpuParticleState;
    ctx.scene.userData.sphParticleGasSeedActionable =
      ctx.sphParticleGasSeedActionable;
    ctx.clearMlsMpmGpuParticleUpload();
    ctx.mlsMpmGpuParticleState = nextMlsMpmGpuParticleState;
    ctx.scene.userData.mlsMpmGpuParticleState = ctx.mlsMpmGpuParticleState;
    ctx.mlsMpmMechanicsPrediction = null;
    ctx.mlsMpmMechanicsPredictionSignature = null;
    ctx.scene.userData.mlsMpmMechanicsPrediction = null;
    ctx.clearMlsMpmResidentExecutionArtifacts();
    ctx.maybeRunWorkerOffscreenResidentStageChainAuto({
      reason: 'set-particles-initial-state-published',
      retryLimit: 40
    });
    measure('surfaceApply', () => {
      if (skipCpuSurfaceGeometry) {
        ctx.releaseThreeSurfaceSuppression('set-particles-three-resident-bridge-fast-path');
        for (const surface of ctx.surfaces.values()) {
          surface.mesh.visible = false;
          surface.mesh.userData.renderSource = 'cpu-surface-skipped-three-resident-bridge';
          surface.mesh.userData.surfaceInactiveFrameCount = 0;
        }
        ctx.scene.userData.sphSurfaceApplyTiming = {
          schema: 'peercompute.ulg.sph-surface-apply-timing.v0',
          status: 'cpu-surface-skipped-three-resident-bridge',
          reason: 'Three resident render-row bridge is the selected surface renderer',
          totalMs: 0,
          totals: {
            ensureSurfaceMs: 0,
            materialMs: 0,
            resetMs: 0,
            addBallMs: 0,
            updateMs: 0,
            hideInactiveMs: 0
          },
          details: [],
          surfaceCount: 0,
          renderSource: 'three-resident-render-row-bridge',
          scientificValidation: false,
          sphValidation: false,
          fullPhysicsValidation: false
        };
        return;
      }
      ctx.applySurfaceBatches(cpuSurfaceBatches, {
        emissiveByMaterial,
        emissiveTemperatureByMaterial,
        materialProperties,
        renderSource: 'cpu-particles'
      });
    });
    const presentationRefresh = skipCpuSurfaceGeometry
      ? {
        schema: 'peercompute.ulg.sph-scene-presentation-refresh.v0',
        status: 'presentation-refresh-skipped-three-resident-bridge',
        reason: 'CPU surface apply skipped; resident render refresh owns visible particles',
        requestedFrameCount: 0,
        completedFrameCount: 0,
        immediateRefresh: false,
        lastRefresh: null,
        updatedAtMs: ctx.nowMs(),
        scientificValidation: false,
        sphValidation: false,
        fullPhysicsValidation: false
      }
      : ctx.forceViewportRefreshBurst({
        reason: 'set-particles-cpu-surface-apply',
        frameCount: 2
      });
    ctx.scene.userData.sphSetParticlesTiming = {
      schema: 'peercompute.ulg.sph-scene-set-particles-timing.v0',
      totalMs: Math.max(0, ctx.nowMs() - timingStartMs),
      stageMs,
      particleCount: positionsM?.length ? positionsM.length / 3 : 0,
      renderDomainCounts: ctx.currentRenderDomainCounts ? { ...ctx.currentRenderDomainCounts } : null,
      renderDomainPositionBounds,
      sameMaterialDomainMergeDiagnostics,
      surfaceBatchCount: batches.length,
      cpuSurfaceBatchCount: cpuSurfaceBatches.length,
      residentSurfaceBatchCount: residentFieldBatches.length,
      residentSurfaceTableCellCount: residentSurfaceState.surfaceTableTotalFieldCells,
      materialCount: materialProperties ? Object.keys(materialProperties).length : 0,
      reactionCount: ctx.sphReactionTable?.reactionCount ?? 0,
      thermalMaterialCount: ctx.sphThermalMaterialTable?.materialCount ?? 0,
      opticalRecordCount: ctx.opticalGpuTable?.recordCount ?? 0,
      staticTableCacheStatus: staticTableCache?.status || null,
      staticTableCacheFamilies: staticTableCache?.restoredFamilies || [],
      staticThermalTrioAdmitted,
      staticThermalTrioAdmissionStatus,
      staticReactionTableAdmitted,
      staticReactionTableAdmissionStatus,
      surfaceApplyTiming: ctx.scene.userData.sphSurfaceApplyTiming || null,
      presentationRefresh,
      residentExecutionGeneration,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }

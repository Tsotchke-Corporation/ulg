// Extracted pure leaf module from src/visualization/sphPhaseScene.js.

import {
  clearSphNuclearCherenkovState,
  latestSphNuclearCherenkovState,
  nuclearCherenkovDescriptorSignature,
  seedSphNuclearCherenkovSources
} from '../runtime/sph/sphNuclearCherenkovGpu.js';
import {
  unwrapWebGpuCacheDevice
} from '../runtime/webgpuComputeLayout.js';
import {
  resolveNativeSurfacePreSubmitDrawStateLiveness,
  resolveNativeSurfaceSubmitFailureAction
} from './nativeSurfaceResourceLifecycle.js';
import {
  sphResidentSurfaceRefractionBackfaceCacheHit
} from './sphSceneCandidateValidationHelpers.js';
import {
  validateSphNativeSurfaceCandidateSchroederProxySubmission
} from './sphSceneStagedCandidatePresentation.js';
import {
  finishStagedOverlayProofRecord
} from './sphSceneStagedOverlayProofAndParticlesRunners.js';
import {
  commitSphResidentSurfaceRefractionBackfaceCache
} from './sphSceneWebGpuValidationAndSmokeHelpers.js';

export function renderSphResidentSurfaceDrawOverlayRecord(ctx, {
    reason = 'animation-frame',
    allowSerializedRefreshCommit = false,
    bridgeOverride = null,
    surfaceDrawOverride = null,
    presentationTarget = null,
    stageOnly = false,
    deferStageSubmitUntilValidation = false,
    candidateProxyInputs = null,
    preparedStagePublicationAdmission = null,
    onStageInputsFrozen = null
  } = {}) {
    const bridge = bridgeOverride || ctx.sphResidentSurfaceDrawRenderBridge;
    const renderSurfaceDraw = surfaceDrawOverride || ctx.sphResidentSurfaceDraw;
    if (stageOnly && presentationTarget?.presentationProofInUse !== true) {
      throw new TypeError(
        'candidate staged presentation requires an exclusive proof-resource lease'
      );
    }
    if (deferStageSubmitUntilValidation && !stageOnly) {
      throw new TypeError(
        'deferred native surface submission is reserved for a private candidate stage'
      );
    }
    ctx.retrySphNativeSurfacePendingProvisionalResourceReceipt(bridge);
    if (bridge) {
      bridge.renderAttemptCount = Math.max(0, Math.round(Number(bridge.renderAttemptCount) || 0)) + 1;
      bridge.lastRenderAttemptReason = reason;
      bridge.lastRenderAttemptAtMs = ctx.nowMs();
    }
    const serializedRefreshCommitAllowed = Boolean(
      allowSerializedRefreshCommit
      && ctx.residentGpuRefreshInFlightCount === 1
      && ctx.residentGpuWorkInFlightCount === 0
    );
    if (
      bridge
      && ctx.residentGpuSubmissionPaused()
      && !serializedRefreshCommitAllowed
    ) {
      const status = 'resident-surface-draw-skipped-resident-gpu-work-in-flight';
      const preservesSceneSubmittedRenderStatus = ctx.isThreeResidentRenderRowBridgeMode(bridge.rendererBridge);
      if (preservesSceneSubmittedRenderStatus) {
        bridge.lastRenderStatusPreservedAfterGpuWorkInFlight = true;
        bridge.lastRenderStatusPreservedReason = status;
      } else {
        bridge.lastRenderStatus = status;
      }
      bridge.renderSkipCount = Math.max(0, Math.round(Number(bridge.renderSkipCount) || 0)) + 1;
      bridge.lastRenderSkipStatus = status;
      bridge.lastRenderSkipReason = 'resident GPU compute is using the WebGPU queue';
      if (!stageOnly) {
        ctx.scene.userData.sphResidentSurfaceDrawRenderSkip = {
          schema: 'peercompute.ulg.sph-resident-surface-draw-render-skip.v0',
          status,
          reason: bridge.lastRenderSkipReason,
          residentGpuRefreshInFlightCount: ctx.residentGpuRefreshInFlightCount,
          residentGpuWorkInFlightCount: ctx.residentGpuWorkInFlightCount,
          rendererBackend: ctx.scene.userData.sphRendererBackend ?? ctx.rendererBackendName(),
          updatedAtMs: ctx.nowMs(),
          scientificValidation: false,
          sphValidation: false,
          fullPhysicsValidation: false
        };
        if (ctx.sphResidentSurfaceDraw) {
          if (!preservesSceneSubmittedRenderStatus) {
            ctx.sphResidentSurfaceDraw.renderBridgeLastRenderStatus = status;
          }
          ctx.sphResidentSurfaceDraw.renderBridgeLastRenderSkipReason = bridge.lastRenderSkipReason;
          ctx.publishResidentSurfaceDrawRenderBridgeDiagnostics(ctx.sphResidentSurfaceDraw, bridge);
        }
        if (ctx.sphResidentRenderState) {
          if (!preservesSceneSubmittedRenderStatus) {
            ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastRenderStatus = status;
          }
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastRenderSkipReason = bridge.lastRenderSkipReason;
          ctx.publishResidentRenderStateSurfaceDrawRenderBridgeDiagnostics(ctx.sphResidentRenderState, bridge);
        }
        if (bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE) {
          ctx.scheduleSphNativeWebGpuSurfaceConsumerFrame({
            reason: 'native-webgpu-surface-consumer-retry-after-gpu-work'
          });
        }
      }
      return false;
    }
    const rowDrawState = bridge?.renderRowDrawState;
    if (bridge?.device && bridge?.context && rowDrawState?.bindGroup && rowDrawState?.particleCount > 0) {
      try {
        ctx.resizeSphResidentSurfaceDrawOverlayCanvas(bridge);
        ctx.camera.updateMatrixWorld?.();
        ctx.camera.matrixWorldInverse?.copy?.(ctx.camera.matrixWorld)?.invert?.();
        const viewProjection = new ctx.Three.Matrix4().multiplyMatrices(ctx.camera.projectionMatrix, ctx.camera.matrixWorldInverse);
        const cameraPayload = new Float32Array(ctx.SPH_RENDER_ROW_WEBGPU_OVERLAY_CAMERA_FLOATS);
        cameraPayload.set(viewProjection.elements, 0);
        cameraPayload[16] = bridge.canvas?.width || 1;
        cameraPayload[17] = bridge.canvas?.height || 1;
        cameraPayload[18] = Number.isFinite(Number(rowDrawState.radiusPx)) && Number(rowDrawState.radiusPx) > 0
          ? Number(rowDrawState.radiusPx)
          : 4;
        cameraPayload[19] = rowDrawState.mode === ctx.SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE ? 1 : 0;
        bridge.device.queue.writeBuffer(bridge.cameraBuffer, 0, cameraPayload);
        const encoder = bridge.device.createCommandEncoder({ label: 'ulg-sph-resident-render-row-overlay' });
        const pass = encoder.beginRenderPass({
          colorAttachments: [{
            view: bridge.context.getCurrentTexture().createView(),
            clearValue: bridge.backgroundClearValue || { r: 0.094, g: 0.133, b: 0.169, a: 1 },
            loadOp: 'clear',
            storeOp: 'store'
          }]
        });
        pass.setPipeline(bridge.pipeline);
        pass.setBindGroup(0, rowDrawState.bindGroup);
        pass.draw(6, rowDrawState.particleCount);
        pass.end();
        bridge.device.queue.submit([encoder.finish()]);
        ctx.trackResidentSurfaceDrawSubmitFence(bridge, {
          reason: 'resident-render-row-overlay-submit',
          renderStatus: rowDrawState.mode === ctx.SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE
            ? 'webgpu-render-row-spheres-rendered'
            : 'webgpu-render-row-points-rendered'
        });
        bridge.frameCount += 1;
        bridge.lastRenderStatus = rowDrawState.mode === ctx.SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE
          ? 'webgpu-render-row-spheres-rendered'
          : 'webgpu-render-row-points-rendered';
        bridge.lastOpaqueDrawCount = 0;
        bridge.lastTransparentDrawCount = rowDrawState.particleCount;
        bridge.lastTransparentCompositeMode = 'opaque-canvas-alpha-quads';
        if (ctx.sphResidentSurfaceDraw) {
          ctx.sphResidentSurfaceDraw.renderBridgeFrameCount = bridge.frameCount;
          ctx.sphResidentSurfaceDraw.renderBridgeLastRenderStatus = bridge.lastRenderStatus;
          ctx.sphResidentSurfaceDraw.renderBridgeDepthAttachmentReady = false;
          ctx.sphResidentSurfaceDraw.renderBridgeDepthPolicy = bridge.depthPolicy ?? null;
          ctx.sphResidentSurfaceDraw.renderBridgeDepthAttachmentFormat = null;
          ctx.sphResidentSurfaceDraw.renderBridgeOitTargetsReady = false;
          ctx.sphResidentSurfaceDraw.renderBridgeTransparencyCompositeMode = bridge.lastTransparentCompositeMode;
          ctx.sphResidentSurfaceDraw.renderBridgeLastOpaqueDrawCount = bridge.lastOpaqueDrawCount;
          ctx.sphResidentSurfaceDraw.renderBridgeLastTransparentDrawCount = bridge.lastTransparentDrawCount;
          ctx.sphResidentSurfaceDraw.renderBridgeTemporalSwapPolicy = bridge.temporalSwapPolicy ?? null;
          ctx.sphResidentSurfaceDraw.renderBridgeRetainedPreviousOverlay = Boolean(bridge.retainedPreviousOverlay);
        }
        if (ctx.sphResidentRenderState) {
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeFrameCount = bridge.frameCount;
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastRenderStatus = bridge.lastRenderStatus;
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeDepthAttachmentReady = false;
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeDepthPolicy = bridge.depthPolicy ?? null;
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeDepthAttachmentFormat = null;
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeOitTargetsReady = false;
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeTransparencyCompositeMode = bridge.lastTransparentCompositeMode;
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastOpaqueDrawCount = bridge.lastOpaqueDrawCount;
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastTransparentDrawCount = bridge.lastTransparentDrawCount;
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeTemporalSwapPolicy = bridge.temporalSwapPolicy ?? null;
          ctx.sphResidentRenderState.surfaceDrawRenderBridgeRetainedPreviousOverlay = Boolean(bridge.retainedPreviousOverlay);
        }
        return true;
      } catch (error) {
        bridge.lastRenderStatus = 'webgpu-render-row-overlay-render-error';
        bridge.reason = error instanceof Error ? error.message : String(error);
        return false;
      }
    }
    const drawState = bridge?.drawState;
    if (!bridge?.device || !bridge?.context || !drawState?.bindGroup || !drawState?.drawIndirectRowsBuffer) {
      if (bridge) {
        const status = 'resident-surface-draw-skipped-missing-draw-state';
        const preservesSceneSubmittedRenderStatus = ctx.isThreeResidentRenderRowBridgeMode(bridge.rendererBridge);
        bridge.renderSkipCount = Math.max(0, Math.round(Number(bridge.renderSkipCount) || 0)) + 1;
        bridge.lastRenderSkipStatus = status;
        bridge.lastRenderSkipReason = 'retained draw bind group or indirect buffer is unavailable';
        if (preservesSceneSubmittedRenderStatus) {
          bridge.lastRenderStatusPreservedAfterMissingDrawState = true;
          bridge.lastRenderStatusPreservedReason = status;
        } else {
          bridge.lastRenderStatus = status;
        }
        if (!stageOnly) {
          if (ctx.sphResidentSurfaceDraw) {
            if (!preservesSceneSubmittedRenderStatus) {
              ctx.sphResidentSurfaceDraw.renderBridgeLastRenderStatus = status;
            }
            ctx.sphResidentSurfaceDraw.renderBridgeLastRenderSkipReason = bridge.lastRenderSkipReason;
            ctx.publishResidentSurfaceDrawRenderBridgeDiagnostics(ctx.sphResidentSurfaceDraw, bridge);
          }
          if (ctx.sphResidentRenderState) {
            if (!preservesSceneSubmittedRenderStatus) {
              ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastRenderStatus = status;
            }
            ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastRenderSkipReason = bridge.lastRenderSkipReason;
            ctx.publishResidentRenderStateSurfaceDrawRenderBridgeDiagnostics(ctx.sphResidentRenderState, bridge);
          }
          if (bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE) {
            ctx.scheduleSphNativeWebGpuSurfaceConsumerFrame({
              reason: 'native-webgpu-surface-consumer-retry-after-missing-draw-state'
            });
          }
        }
      }
      return false;
    }
    const frameSurfaceLineageValid = Boolean(
      ctx.validateSchroederNativeSurfaceDrawForFrame(
        drawState.surfaceDrawExecution
      )
      && (
        !Array.isArray(drawState.additionalSurfaceDraws)
        || drawState.additionalSurfaceDraws.every((draw) => {
          const primaryFamily = drawState.surfaceDrawExecution
            ?.schroederSpatialSourceFamily ?? null;
          const additionalFamily = draw?.schroederSpatialSourceFamily ?? null;
          if (!primaryFamily && !additionalFamily) return true;
          return Boolean(
            draw?.surfaceDrawExecution
            && additionalFamily === primaryFamily
            && ctx.validateSchroederNativeSurfaceDrawForFrame(
              draw.surfaceDrawExecution
            )
          );
        })
      )
    );
    if (!frameSurfaceLineageValid) {
      const status = 'resident-surface-draw-skipped-invalid-successor-lineage';
      bridge.renderSkipCount = Math.max(
        0,
        Math.round(Number(bridge.renderSkipCount) || 0)
      ) + 1;
      bridge.lastRenderStatus = status;
      bridge.lastRenderSkipStatus = status;
      bridge.lastRenderSkipReason =
        'primary or additional successor surface lineage is no longer active';
      if (!stageOnly) {
        if (ctx.sphResidentSurfaceDraw) {
          ctx.sphResidentSurfaceDraw.renderBridgeLastRenderStatus = status;
          ctx.sphResidentSurfaceDraw.renderBridgeLastRenderSkipReason =
            bridge.lastRenderSkipReason;
        }
        ctx.scheduleSphNativeWebGpuSurfaceConsumerFrame({
          reason: 'native-webgpu-surface-consumer-retry-after-lineage-invalidation'
        });
      }
      return false;
    }
    let primaryFrameSubmitted = false;
    const preparedStageBufferWrites = [];
    const writeStageCameraBuffer = (buffer, data) => {
      if (!deferStageSubmitUntilValidation) {
        bridge.device.queue.writeBuffer(buffer, 0, data);
        return;
      }
      const payloadIsView = ArrayBuffer.isView(data);
      const payloadIsArrayBuffer = data instanceof ArrayBuffer;
      if (!buffer || (!payloadIsView && !payloadIsArrayBuffer)) {
        throw new TypeError(
          'prepared candidate camera write requires an exact buffer and BufferSource payload'
        );
      }
      const payloadBytes = Uint8Array.from(new Uint8Array(
        payloadIsView ? data.buffer : data,
        payloadIsView ? data.byteOffset : 0,
        data.byteLength
      ));
      preparedStageBufferWrites.push(Object.freeze({
        buffer,
        bufferOffset: 0,
        payloadBytes
      }));
    };
    try {
      if (!stageOnly) {
        ctx.resizeSphResidentSurfaceDrawOverlayCanvas(bridge);
      }
      const nativeContextReconfigured = !stageOnly
        ? ctx.configureSphNativeWebGpuSurfaceConsumerForCurrentCanvas(bridge, {
          reason
        })
        : false;
      if (
        stageOnly
        && (
          !presentationTarget?.texture
          || !presentationTarget?.textureView
          || !presentationTarget?.depthView
          || presentationTarget.device !== bridge.device
          || presentationTarget.format !== bridge.format
          || presentationTarget.width !== bridge.canvas?.width
          || presentationTarget.height !== bridge.canvas?.height
          || bridge.configuredCanvasWidth !== bridge.canvas?.width
          || bridge.configuredCanvasHeight !== bridge.canvas?.height
          || bridge.configuredFormat !== bridge.format
          || bridge.configuredDevice !== bridge.device
          || bridge.configuredUsage !== ctx.SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE
        )
      ) {
        throw new TypeError(
          'candidate staged presentation target does not match the current native canvas'
        );
      }
      const depthView = presentationTarget?.depthView
        || ctx.ensureSphResidentSurfaceDrawDepthView(bridge);
      ctx.camera.updateMatrixWorld?.();
      ctx.camera.matrixWorldInverse?.copy?.(ctx.camera.matrixWorld)?.invert?.();
      const viewProjection = new ctx.Three.Matrix4().multiplyMatrices(ctx.camera.projectionMatrix, ctx.camera.matrixWorldInverse);
      const inverseViewProjection = new ctx.Three.Matrix4().copy(viewProjection).invert();
      const sourceAdditionalSurfaceDraws = Array.isArray(drawState.additionalSurfaceDraws)
        ? drawState.additionalSurfaceDraws
        : [];
      const sourceDrawOrder = Array.isArray(drawState.drawOrder) && drawState.drawOrder.length
        ? drawState.drawOrder
        : ctx.residentSurfaceDrawOrder(
          Array.from({ length: drawState.surfaceCount }, (_, surfaceIndex) => ({ surfaceIndex })),
          { indirectStrideBytes: drawState.indirectStrideBytes }
        );
      const diagnosticDrawPlan = ctx.resolveSphNativeSurfaceDiagnosticDrawPlan({
        drawOrder: sourceDrawOrder,
        additionalSurfaceDraws: sourceAdditionalSurfaceDraws,
        filter: bridge.__ulgProbeNativeSurfaceDrawFilter
      });
      const additionalSurfaceDraws = diagnosticDrawPlan.additionalSurfaceDraws;
      const drawOrder = diagnosticDrawPlan.drawOrder;
      bridge.lastNativeSurfaceDiagnosticDrawFilterActive = diagnosticDrawPlan.active;
      bridge.lastNativeSurfaceDiagnosticDrawFilterToken = diagnosticDrawPlan.token;
      bridge.lastNativeSurfaceDiagnosticSourcePrimaryDrawCount =
        diagnosticDrawPlan.sourcePrimaryDrawCount;
      bridge.lastNativeSurfaceDiagnosticSourceAdditionalDrawCount =
        diagnosticDrawPlan.sourceAdditionalDrawCount;
      bridge.lastNativeSurfaceDiagnosticSelectedPrimaryDrawCount =
        diagnosticDrawPlan.selectedPrimaryDrawCount;
      bridge.lastNativeSurfaceDiagnosticSelectedAdditionalDrawCount =
        diagnosticDrawPlan.selectedAdditionalDrawCount;
      bridge.lastNativeSurfaceDiagnosticSelectedAdditionalSurfaceKeys =
        diagnosticDrawPlan.selectedAdditionalSurfaceKeys;
      bridge.lastNativeSurfaceDiagnosticBackgroundSuppressed =
        diagnosticDrawPlan.suppressBackgroundImage;
      bridge.lastNativeSurfaceDiagnosticBoxWireframeSuppressed =
        diagnosticDrawPlan.suppressBoxWireframe;
      bridge.lastNativeSurfaceDiagnosticSchroederProxySuppressed =
        diagnosticDrawPlan.suppressSchroederProxyDraws;
      const additionalOpaqueDraws = additionalSurfaceDraws
        .filter((draw) => ctx.residentSurfaceDrawPipelineKey(draw) === 'opaque-depth-write');
      const additionalRefractiveDraws = additionalSurfaceDraws
        .filter((draw) => ctx.residentSurfaceDrawPipelineKey(draw) === 'refractive-depth-write');
      const additionalVaporDraws = additionalSurfaceDraws
        .filter((draw) => ctx.residentSurfaceDrawPipelineKey(draw) === 'vapor-alpha-blend');
      const opaqueDraws = drawOrder.filter((draw) => ctx.residentSurfaceDrawPipelineKey(draw) === 'opaque-depth-write');
      const refractiveDraws = drawOrder.filter((draw) => ctx.residentSurfaceDrawPipelineKey(draw) === 'refractive-depth-write');
      const vaporDraws = drawOrder.filter((draw) => ctx.residentSurfaceDrawPipelineKey(draw) === 'vapor-alpha-blend');
        ctx.updateResidentSurfaceDrawRenderBridgeDiagnostics(bridge, {
          viewProjection,
          drawOrder,
          opaqueDraws: [...opaqueDraws, ...additionalOpaqueDraws],
          refractiveDraws: [...refractiveDraws, ...additionalRefractiveDraws],
          vaporDraws: [...vaporDraws, ...additionalVaporDraws]
        });
        const nativeSurfaceDebugMode = bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
          ? ctx.resolveSphNativeWebGpuSurfaceConsumerDebugMode({ bridge })
          : 'none';
        const nativeSurfaceClearOnly = nativeSurfaceDebugMode === 'clear-only';
        bridge.nativeSurfaceDebugMode = nativeSurfaceDebugMode;
        bridge.lastNativeSurfaceDebugMode = nativeSurfaceDebugMode;
        bridge.lastNativeSurfaceDebugStatus = nativeSurfaceClearOnly
          ? 'native-webgpu-surface-consumer-debug-clear-only'
          : null;
        bridge.lastNativeSurfaceDebugSkippedDrawCount = nativeSurfaceClearOnly
          ? opaqueDraws.length + refractiveDraws.length + vaporDraws.length
            + additionalSurfaceDraws.length
          : null;
        bridge.lastNativeSurfaceDebugClearValue = nativeSurfaceClearOnly
          ? { ...ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_CLEAR_SENTINEL_VALUE }
          : null;
        bridge.lastNativeContextReconfigured = nativeContextReconfigured;
        bridge.lastRenderSkipStatus = null;
        bridge.lastRenderSkipReason = null;
      const diagnosticPixelProofEnabled =
        bridge?.enableRuntimePixelReadback === true;
      const stagedCompositeProof = Boolean(
        stageOnly
        && diagnosticPixelProofEnabled
        && presentationTarget?.baseTexture
        && presentationTarget?.baseView
        && presentationTarget?.depthView
        && presentationTarget?.diffPipeline
        && presentationTarget?.diffBindGroup
        && presentationTarget?.diffCounterBuffer
        && presentationTarget?.readbackBuffer
      );
      const candidateSchroederProxyPlan = stageOnly
        ? ctx.createSphNativeSurfaceCandidateSchroederProxyPlan({
          bridge,
          residentDraw: renderSurfaceDraw,
          candidateProxyInputs,
          diagnosticDrawPlan
        })
        : null;
      if (stageOnly) {
        presentationTarget.schroederProxyPlan =
          candidateSchroederProxyPlan;
        presentationTarget.schroederProxySubmitReceipt = null;
      }
      const schroederProxyExecutor = stageOnly
        ? candidateSchroederProxyPlan?.executor
        : (
          bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
            && !nativeSurfaceClearOnly
            && !diagnosticDrawPlan.suppressSchroederProxyDraws
            ? ctx.refreshSchroederRenderProxyNativeExecutorForBridge(bridge, {
              surfaceDraw: renderSurfaceDraw,
              reason: 'native-surface-render-pass'
            })
            : null
        );
      const schroederProxyDrawCommandCount =
        !nativeSurfaceClearOnly && schroederProxyExecutor?.ready && Array.isArray(schroederProxyExecutor.drawCommands)
          ? schroederProxyExecutor.drawCommands.length
          : 0;
      if (!schroederProxyExecutor?.ready) {
        bridge.lastSchroederRenderProxyNativeSubmitStatus = schroederProxyExecutor?.status ?? null;
        bridge.lastSchroederRenderProxyNativeDrawCommandCount = 0;
        bridge.lastSchroederRenderProxyNativeDrawInstanceCount = 0;
        bridge.schroederRenderProxyNativeCameraUpdateStatus = null;
      }
        const submittedDrawCount = nativeSurfaceClearOnly
        ? 0
        : opaqueDraws.length + refractiveDraws.length + vaporDraws.length
          + additionalOpaqueDraws.length + additionalRefractiveDraws.length
          + additionalVaporDraws.length + schroederProxyDrawCommandCount;
        bridge.lastSubmittedDrawCount = submittedDrawCount;
        const nativeSurfaceValidationCadence =
          ctx.resolveSphNativeWebGpuSurfaceValidationCadence({
            bridge,
            submittedDrawCount,
            debugClearOnly: nativeSurfaceClearOnly,
            bridgeFormat: bridge.format
          });
        bridge.nativeSurfaceValidationCadenceStatus = nativeSurfaceValidationCadence.status;
        bridge.nativeSurfaceValidationCadenceReason = nativeSurfaceValidationCadence.reason;
        bridge.nativeSurfaceValidationEncoderRequired =
          nativeSurfaceValidationCadence.validationEncoderRequired;
        bridge.nativeSurfaceValidationScope = nativeSurfaceValidationCadence.validationScope;
        bridge.nativeSurfaceReadbackSmokeValidationNeeded =
          nativeSurfaceValidationCadence.readbackSmokeValidationNeeded;
        bridge.nativeSurfaceOffscreenValidationEligible =
          nativeSurfaceValidationCadence.offscreenValidationEligible;
        bridge.nativeSurfaceOffscreenValidationNeeded =
          nativeSurfaceValidationCadence.offscreenValidationNeeded;
        bridge.nativeSurfaceOffscreenValidationSkippedReason =
          nativeSurfaceValidationCadence.offscreenValidationSkippedReason;
        if (!stageOnly) {
          ctx.ensureSphResidentSurfaceEnvMap(bridge);
        }
        if (stageOnly && typeof onStageInputsFrozen === 'function') {
          const snapshot = onStageInputsFrozen({
            bridge,
            residentDraw: renderSurfaceDraw,
            presentationTarget,
            viewProjection,
            inverseViewProjection,
            drawState,
            diagnosticDrawPlan,
            opaqueDraws,
            refractiveDraws,
            vaporDraws,
            additionalOpaqueDraws,
            additionalRefractiveDraws,
            additionalVaporDraws,
            lightingProfile: ctx.sceneLightingProfile,
            nativeSurfaceDebugMode
          });
          if (!snapshot) {
            throw new TypeError(
              'candidate staged presentation did not freeze its encode inputs'
            );
          }
          presentationTarget.presentationSnapshot = snapshot;
          presentationTarget.presentationSnapshotCapturedAtMs = ctx.nowMs();
        }
        if (drawState.surfaceInputLayout === 'webgpu-marching-cubes-compact-position-rows') {
          writeStageCameraBuffer(
            bridge.cameraBuffer,
            ctx.compactPositionCameraUniformPayload({
              viewProjection,
              inverseViewProjection,
              compactPositionDrawState: drawState.compactPositionDrawState,
              cameraPosition: [ctx.camera.position.x, ctx.camera.position.y, ctx.camera.position.z],
              lightingProfile: ctx.sceneLightingProfile
            })
          );
        } else {
          writeStageCameraBuffer(
            bridge.cameraBuffer,
            new Float32Array(viewProjection.elements)
          );
        }
        for (const additionalDraw of additionalSurfaceDraws) {
          writeStageCameraBuffer(
            additionalDraw.cameraBuffer,
            ctx.compactPositionCameraUniformPayload({
              viewProjection,
              inverseViewProjection,
              compactPositionDrawState: additionalDraw.compactPositionDrawState,
              cameraPosition: [ctx.camera.position.x, ctx.camera.position.y, ctx.camera.position.z],
              lightingProfile: ctx.sceneLightingProfile
            })
          );
        }
        const encoder = bridge.device.createCommandEncoder({ label: stageOnly
          ? 'ulg-sph-native-surface-candidate-presentation-staging'
          : 'ulg-sph-resident-surface-draw-overlay' });
        const canvasTexture = presentationTarget?.texture
          || bridge.context.getCurrentTexture();
        const canvasView = presentationTarget?.textureView || canvasTexture.createView();
        const surfaceTextureWidth = stageOnly
          ? presentationTarget.width
          : (canvasTexture.width || bridge.canvas?.width || 1);
        const surfaceTextureHeight = stageOnly
          ? presentationTarget.height
          : (canvasTexture.height || bridge.canvas?.height || 1);
        let baseBackgroundImageDrawn = false;
        if (stagedCompositeProof) {
          const stagedBackgroundClearValue = nativeSurfaceClearOnly
            ? ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_CLEAR_SENTINEL_VALUE
            : (bridge.backgroundClearValue || { r: 0, g: 0, b: 0, a: 1 });
          const basePass = encoder.beginRenderPass({
            // Initialize the baseline and private composite together.  The
            // exact foreground proof still compares two distinct textures,
            // but no longer needs a full-screen base->composite texture copy
            // before candidate geometry.
            colorAttachments: [{
              view: presentationTarget.baseView,
              clearValue: stagedBackgroundClearValue,
              loadOp: 'clear',
              storeOp: 'store'
            }, {
              view: canvasView,
              clearValue: stagedBackgroundClearValue,
              loadOp: 'clear',
              storeOp: 'store'
            }],
            depthStencilAttachment: {
              // The baseline only draws background with a depth-always,
              // depth-write-disabled pipeline. Reuse the candidate depth;
              // the opaque pass below clears it before candidate geometry.
              view: depthView,
              depthClearValue: 1,
              depthLoadOp: 'clear',
              depthStoreOp: 'store'
            }
          });
          baseBackgroundImageDrawn = !nativeSurfaceClearOnly
            && !diagnosticDrawPlan.suppressBackgroundImage
            && ctx.drawSphNativeSurfaceBackgroundImage(bridge, basePass, {
              stagedMrt: true
            });
          const stagedBackgroundDrawMissing = Boolean(
            !nativeSurfaceClearOnly
            && !diagnosticDrawPlan.suppressBackgroundImage
            && ctx.sceneBackgroundImageUrl
            && !baseBackgroundImageDrawn
          );
          // The baseline starts with background only.  After the opaque
          // candidate pass establishes its depth, the static box is rendered
          // into both baseline and composite using that same depth.  This
          // preserves normal chrome ordering while keeping the box itself out
          // of the foreground color-difference proof.
          basePass.end();
          if (
            stagedBackgroundDrawMissing
          ) {
            throw new TypeError(
              'candidate staged presentation lacks its exact dual-target background draw'
            );
          }
        }
        const stagedStaticBoxRequired = Boolean(
          stagedCompositeProof
          && depthView
          && !nativeSurfaceClearOnly
          && !diagnosticDrawPlan.suppressBoxWireframe
        );
        const opaquePass = encoder.beginRenderPass({
          colorAttachments: [{
            view: canvasView,
            clearValue: nativeSurfaceClearOnly
              ? ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_CLEAR_SENTINEL_VALUE
              : (bridge.backgroundClearValue || { r: 0, g: 0, b: 0, a: 1 }),
            loadOp: stagedCompositeProof ? 'load' : 'clear',
            storeOp: 'store'
          }],
        depthStencilAttachment: depthView
          ? {
              view: depthView,
              depthClearValue: 1,
              depthLoadOp: 'clear',
              depthStoreOp: 'store'
            }
          : undefined
        });
        const backgroundImageDrawn = stagedCompositeProof
          ? baseBackgroundImageDrawn
          : (!nativeSurfaceClearOnly
          && !diagnosticDrawPlan.suppressBackgroundImage
          && ctx.drawSphNativeSurfaceBackgroundImage(bridge, opaquePass));
        bridge.lastBackgroundImageDrawn = Boolean(backgroundImageDrawn);
        opaquePass.setPipeline(bridge.opaquePipeline || bridge.pipeline);
        opaquePass.setBindGroup(0, drawState.bindGroup);
        if (bridge.refractionDummyBindGroup) {
          opaquePass.setBindGroup(1, bridge.refractionDummyBindGroup);
        }
        if (!nativeSurfaceClearOnly) {
          for (const draw of opaqueDraws) {
            opaquePass.drawIndirect(drawState.drawIndirectRowsBuffer, draw.indirectOffsetBytes);
          }
          for (const additionalDraw of additionalOpaqueDraws) {
            opaquePass.setBindGroup(0, additionalDraw.bindGroup);
            opaquePass.drawIndirect(additionalDraw.drawIndirectRowsBuffer, 0);
          }
        }
      let schroederProxySubmit = null;
      if (schroederProxyExecutor?.ready && !nativeSurfaceClearOnly) {
        const cameraUpdate = schroederProxyExecutor.updateCamera({
          viewProjection,
          viewportWidth: bridge.canvas?.width || 1,
          viewportHeight: bridge.canvas?.height || 1,
          nativeGridSpacingM:
            bridge.schroederRenderProxyDrawSource?.nativeGridSpacingM
            ?? ctx.scene.userData.schroederRenderProxyDrawSource?.nativeGridSpacingM
            ?? 1
        });
        bridge.schroederRenderProxyNativeCameraUpdateStatus = cameraUpdate.status;
        schroederProxySubmit = schroederProxyExecutor.execute(opaquePass);
        bridge.lastSchroederRenderProxyNativeSubmitStatus = schroederProxySubmit.status;
        bridge.lastSchroederRenderProxyNativeDrawCommandCount =
          schroederProxySubmit.drawCommandCount;
        bridge.lastSchroederRenderProxyNativeDrawInstanceCount =
          schroederProxySubmit.drawInstanceCount;
        if (stageOnly) {
          presentationTarget.schroederProxySubmitReceipt = Object.freeze({
            schema:
              'peercompute.ulg.sph-native-surface-candidate-schroeder-proxy-submit.v0',
            status: 'candidate-schroeder-proxy-submitted',
            plan: candidateSchroederProxyPlan,
            executor: schroederProxyExecutor,
            drawSource: candidateSchroederProxyPlan?.drawSource ?? null,
            localResolver:
              candidateSchroederProxyPlan?.localResolver ?? null,
            retainedBufferOwner:
              candidateSchroederProxyPlan?.retainedBufferOwner ?? null,
            executorSignature:
              candidateSchroederProxyPlan?.executorSignature ?? null,
            commandLineage:
              candidateSchroederProxyPlan?.commandLineage ?? null,
            drawCommandCount:
              schroederProxySubmit.drawCommandCount,
            drawInstanceCount:
              schroederProxySubmit.drawInstanceCount,
            nativeGridSpacingM:
              candidateSchroederProxyPlan?.nativeGridSpacingM ?? null
          });
        }
      } else if (stageOnly) {
        presentationTarget.schroederProxySubmitReceipt = Object.freeze({
          schema:
            'peercompute.ulg.sph-native-surface-candidate-schroeder-proxy-submit.v0',
          status: candidateSchroederProxyPlan?.proxyRequired
            ? 'candidate-schroeder-proxy-required-not-submitted'
            : 'candidate-schroeder-proxy-not-required',
          plan: candidateSchroederProxyPlan,
          executor: schroederProxyExecutor ?? null,
          drawSource: candidateSchroederProxyPlan?.drawSource ?? null,
          localResolver:
            candidateSchroederProxyPlan?.localResolver ?? null,
          retainedBufferOwner:
            candidateSchroederProxyPlan?.retainedBufferOwner ?? null,
          executorSignature:
            candidateSchroederProxyPlan?.executorSignature ?? null,
          commandLineage:
            candidateSchroederProxyPlan?.commandLineage ?? null,
          drawCommandCount: 0,
          drawInstanceCount: 0,
          nativeGridSpacingM:
            candidateSchroederProxyPlan?.nativeGridSpacingM ?? null
        });
      }
      if (
        stageOnly
        && !validateSphNativeSurfaceCandidateSchroederProxySubmission({
          snapshot: {
            schroederProxyPlan: candidateSchroederProxyPlan
          },
          targets: presentationTarget
        }).valid
      ) {
        throw new TypeError(
          'candidate staged presentation did not encode its exact Schroeder proxy plan'
        );
      }
        if (stagedStaticBoxRequired) {
          // The composite box shares the already-open opaque pass.  It is
          // still encoded after every candidate/proxy draw and retains the
          // exact `less-equal` depth behavior of the former standalone pass.
          ctx.drawSphNativeSurfaceBoxWireframe(bridge, opaquePass, viewProjection);
        }
        opaquePass.end();
        if (stagedStaticBoxRequired) {
          // The native normal path draws the box after opaque geometry with
          // `less-equal` depth testing.  The composite layer above is part of
          // that opaque pass; encode only the baseline's matching chrome in a
          // second pass so the full-resolution diff remains foreground-only.
          const stagedBaseBoxPass = encoder.beginRenderPass({
            colorAttachments: [{
              view: presentationTarget.baseView,
              loadOp: 'load',
              storeOp: 'store'
            }],
            depthStencilAttachment: {
              view: depthView,
              depthLoadOp: 'load',
              depthStoreOp: 'store'
            }
          });
          ctx.drawSphNativeSurfaceBoxWireframe(
            bridge,
            stagedBaseBoxPass,
            viewProjection
          );
          stagedBaseBoxPass.end();
        }
        const refractionTargetsRequired = Boolean(
          !nativeSurfaceClearOnly
          && (refractiveDraws.length > 0 || additionalRefractiveDraws.length > 0)
        );
        if (!refractionTargetsRequired) {
          ctx.releaseSphResidentSurfaceRefractionTargetsWhenOpaque(
            bridge,
            surfaceTextureWidth,
            surfaceTextureHeight
          );
        }
        let refractionBindGroup = bridge.refractionDummyBindGroup || null;
        let refractionBackfaceView = null;
        let refractionBackfaceCacheHit = false;
        let refractionBackfacePassDrawCount = 0;
        if (
          bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
          && !nativeSurfaceClearOnly
          && bridge.refractionBindGroupLayout
          && bridge.refractionSampler
          && refractionTargetsRequired
        ) {
          refractionBackfaceView = ctx.ensureSphResidentSurfaceRefractionBackfaceDepth(
            bridge,
            surfaceTextureWidth,
            surfaceTextureHeight
          );
          refractionBackfaceCacheHit = Boolean(
            refractionBackfaceView
            && sphResidentSurfaceRefractionBackfaceCacheHit(bridge, {
              drawState,
              additionalSurfaceDraws,
              refractiveDraws,
              additionalRefractiveDraws,
              viewProjection
            })
          );
          if (refractionBackfaceView && !refractionBackfaceCacheHit) {
            const backfacePass = encoder.beginRenderPass({
              colorAttachments: [],
              depthStencilAttachment: {
                view: refractionBackfaceView,
                depthClearValue: 1,
                depthLoadOp: 'clear',
                depthStoreOp: 'store'
              }
            });
            backfacePass.setPipeline(bridge.refractiveBackfacePipeline);
            backfacePass.setBindGroup(0, drawState.bindGroup);
            backfacePass.setBindGroup(1, bridge.refractionDummyBindGroup);
            for (const draw of refractiveDraws) {
              backfacePass.drawIndirect(drawState.drawIndirectRowsBuffer, draw.indirectOffsetBytes);
            }
            for (const additionalDraw of additionalRefractiveDraws) {
              backfacePass.setBindGroup(0, additionalDraw.bindGroup);
              backfacePass.drawIndirect(additionalDraw.drawIndirectRowsBuffer, 0);
            }
            backfacePass.end();
            refractionBackfacePassDrawCount =
              refractiveDraws.length + additionalRefractiveDraws.length;
            commitSphResidentSurfaceRefractionBackfaceCache(bridge, {
              drawState,
              additionalSurfaceDraws,
              refractiveDraws,
              additionalRefractiveDraws,
              viewProjection
            });
          }
          const copyTexture = ctx.ensureSphResidentSurfaceRefractionCopy(
            bridge,
            surfaceTextureWidth,
            surfaceTextureHeight
          );
          if (copyTexture) {
            encoder.copyTextureToTexture(
              { texture: canvasTexture },
              { texture: copyTexture },
              [surfaceTextureWidth, surfaceTextureHeight, 1]
            );
            const activeOpaqueDepthTexture = stageOnly
              ? presentationTarget?.depthTexture
              : bridge.depthTexture;
            const opaqueDepthCopyTexture = bridge.refractionOpaqueDepthTexture || null;
            let opaqueDepthView = bridge.refractionOpaqueDepthDummyView;
            if (activeOpaqueDepthTexture && opaqueDepthCopyTexture && bridge.refractionOpaqueDepthView) {
              encoder.copyTextureToTexture(
                { texture: activeOpaqueDepthTexture },
                { texture: opaqueDepthCopyTexture },
                [surfaceTextureWidth, surfaceTextureHeight, 1]
              );
              opaqueDepthView = bridge.refractionOpaqueDepthView;
            }
            const sceneColorView = bridge.refractionCopyView || copyTexture.createView();
            const environmentView = bridge.envMapView || bridge.envDummyView;
            const backDepthView = refractionBackfaceView || bridge.refractionBackfaceDummyView;
            if (
              bridge.refractionBindGroup
              && bridge.refractionBindGroupSceneColorView === sceneColorView
              && bridge.refractionBindGroupEnvironmentView === environmentView
              && bridge.refractionBindGroupBackDepthView === backDepthView
              && bridge.refractionBindGroupOpaqueDepthView === opaqueDepthView
            ) {
              refractionBindGroup = bridge.refractionBindGroup;
            } else {
              refractionBindGroup = bridge.device.createBindGroup({
                label: 'ulg-sph-resident-surface-draw-refraction-bind-group',
                layout: bridge.refractionBindGroupLayout,
                entries: [
                  { binding: 0, resource: sceneColorView },
                  { binding: 1, resource: bridge.refractionSampler },
                  { binding: 2, resource: environmentView },
                  { binding: 3, resource: bridge.envSampler },
                  { binding: 4, resource: backDepthView },
                  { binding: 5, resource: opaqueDepthView }
                ]
              });
              bridge.refractionBindGroup = refractionBindGroup;
              bridge.refractionBindGroupSceneColorView = sceneColorView;
              bridge.refractionBindGroupEnvironmentView = environmentView;
              bridge.refractionBindGroupBackDepthView = backDepthView;
              bridge.refractionBindGroupOpaqueDepthView = opaqueDepthView;
            }
          }
        }
        bridge.lastRefractionBackfaceCacheHit = refractionBackfaceCacheHit;
        bridge.lastRefractionBackfacePassDrawCount = refractionBackfacePassDrawCount;
        bridge.refractionBackfaceAdditionalSubmitCount = 0;
        bridge.refractionBackfaceDepthFormat =
          ctx.SPH_RESIDENT_SURFACE_REFRACTION_BACKFACE_DEPTH_FORMAT;
        bridge.refractionBackfaceStatus = refractionBackfaceView
          ? (refractionBackfaceCacheHit
              ? 'native-refractive-backface-depth-cache-hit'
              : 'native-refractive-backface-depth-rendered')
          : (refractionTargetsRequired
              ? 'native-refractive-backface-depth-required-unavailable'
              : 'native-refractive-backface-depth-not-required');
        let stagedCherenkovRendererUsed = null;
        let stagedCherenkovSourcesBufferUsed = null;
        if ((
          refractiveDraws.length > 0
          || additionalRefractiveDraws.length > 0
        ) && !nativeSurfaceClearOnly) {
          const refractivePass = encoder.beginRenderPass({
            colorAttachments: [{
              view: canvasView,
              loadOp: 'load',
              storeOp: 'store'
            }],
            depthStencilAttachment: depthView
              ? {
                  view: depthView,
                  depthLoadOp: 'load',
                  depthStoreOp: 'store'
                }
              : undefined
          });
          refractivePass.setPipeline(bridge.refractivePipeline);
          refractivePass.setBindGroup(0, drawState.bindGroup);
          if (refractionBindGroup) {
            refractivePass.setBindGroup(1, refractionBindGroup);
          }
          for (const draw of refractiveDraws) {
            refractivePass.drawIndirect(drawState.drawIndirectRowsBuffer, draw.indirectOffsetBytes);
          }
          for (const additionalDraw of additionalRefractiveDraws) {
            refractivePass.setBindGroup(0, additionalDraw.bindGroup);
            refractivePass.drawIndirect(additionalDraw.drawIndirectRowsBuffer, 0);
          }
          if (
            refractionBackfaceView
            && depthView
            && bridge.device
            && bridge.format
            && bridge.opticalGpuBuffers?.recordsBuffer
          ) {
            const hasPageNativeNuclearSources = Boolean(
              ctx.currentNuclearCherenkovSources
              && Array.isArray(ctx.currentNuclearCherenkovSources.sources)
              && ctx.currentNuclearCherenkovSources.sources.length > 0
            );
            const nuclearStagingIsolated = Boolean(stageOnly || deferStageSubmitUntilValidation);
            const unwrappedBridgeDevice = unwrapWebGpuCacheDevice(bridge.device);
            if (!hasPageNativeNuclearSources) {
              if (!nuclearStagingIsolated && latestSphNuclearCherenkovState(unwrappedBridgeDevice)?.activeSourceCount > 0) {
                clearSphNuclearCherenkovState(unwrappedBridgeDevice);
                ctx.sphNativeNuclearDevices.delete(unwrappedBridgeDevice);
              }
            } else {
              let nuclearState = latestSphNuclearCherenkovState(unwrappedBridgeDevice);
              const wantNuclearSig = nuclearCherenkovDescriptorSignature(
                ctx.currentNuclearCherenkovSources
              );
              const needsSeed = Boolean(
                ctx.sphNativeNuclearSeedResetPending
                || !(nuclearState?.activeSourceCount > 0)
                || (wantNuclearSig && nuclearState?.descriptorSignature !== wantNuclearSig)
              );
              if (needsSeed && !nuclearStagingIsolated) {
                ctx.sphNativeNuclearDevices.add(unwrappedBridgeDevice);
                seedSphNuclearCherenkovSources(unwrappedBridgeDevice, {
                  nuclearDescriptor: ctx.currentNuclearCherenkovSources
                });
                ctx.sphNativeNuclearSeedResetPending = false;
                nuclearState = latestSphNuclearCherenkovState(unwrappedBridgeDevice);
              }
              const wantRendererKey = `${bridge.format}:${ctx.SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT}`;
              const preExistingMatchingRenderer = Boolean(
                ctx.sphNativeCherenkovVolumetricRenderer
                && ctx.sphNativeCherenkovVolumetricRendererDevice === unwrappedBridgeDevice
                && ctx.sphNativeCherenkovVolumetricRendererKey === wantRendererKey
              );
              // During transactional staging (stageOnly / deferStageSubmitUntilValidation), never
              // mutate live nuclear state, allocate/dispose renderers, or render stale pre-reset
              // centroids; only reuse an already-pre-existing matching renderer with ephemeral bg1.
              const nuclearStateReady = Boolean(
                nuclearState?.activeSourceCount > 0
                && nuclearState.cherenkovSourcesBuffer
                && (!nuclearStagingIsolated || (!needsSeed && preExistingMatchingRenderer))
              );
              if (nuclearStateReady) {
                const chRenderer = nuclearStagingIsolated
                  ? ctx.sphNativeCherenkovVolumetricRenderer
                  : ctx.ensureSphNativeCherenkovVolumetricRenderer(
                      unwrappedBridgeDevice,
                      bridge.format,
                      ctx.SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT
                    );
                if (chRenderer) {
                  let drewCherenkov = false;
                  if (drawState.surfaceInputLayout === 'webgpu-marching-cubes-compact-position-rows') {
                    for (const draw of refractiveDraws) {
                      if (chRenderer.draw(refractivePass, {
                        compactPositionRowsBuffer: drawState.surfaceInputBuffer,
                        compactNormalRowsBuffer: drawState.packedNormalBuffer || null,
                        drawIndirectRowsBuffer: drawState.drawIndirectRowsBuffer,
                        drawIndirectOffsetBytes: draw.indirectOffsetBytes,
                        cameraUniformBuffer: bridge.cameraBuffer,
                        opticalRecordsBuffer: bridge.opticalGpuBuffers.recordsBuffer,
                        backDepthView: refractionBackfaceView,
                        cherenkovSourcesBuffer: nuclearState.cherenkovSourcesBuffer,
                        cacheBg1: !nuclearStagingIsolated
                      })) {
                        drewCherenkov = true;
                      }
                    }
                  }
                  for (const additionalDraw of additionalRefractiveDraws) {
                    if (chRenderer.draw(refractivePass, {
                      compactPositionRowsBuffer: additionalDraw.surfaceInputBuffer,
                      compactNormalRowsBuffer: additionalDraw.packedNormalBuffer || null,
                      drawIndirectRowsBuffer: additionalDraw.drawIndirectRowsBuffer,
                      drawIndirectOffsetBytes: 0,
                      cameraUniformBuffer: additionalDraw.cameraBuffer,
                      opticalRecordsBuffer: bridge.opticalGpuBuffers.recordsBuffer,
                      backDepthView: refractionBackfaceView,
                      cherenkovSourcesBuffer: nuclearState.cherenkovSourcesBuffer,
                      cacheBg1: !nuclearStagingIsolated
                    })) {
                      drewCherenkov = true;
                    }
                  }
                  if (drewCherenkov) {
                    stagedCherenkovRendererUsed = chRenderer;
                    stagedCherenkovSourcesBufferUsed = nuclearState.cherenkovSourcesBuffer;
                  }
                }
              }
            }
          }
          refractivePass.end();
        }
        if ((vaporDraws.length > 0 || additionalVaporDraws.length > 0) && !nativeSurfaceClearOnly) {
          const vaporPass = encoder.beginRenderPass({
            colorAttachments: [{
              view: canvasView,
              loadOp: 'load',
              storeOp: 'store'
            }],
            depthStencilAttachment: depthView
              ? {
                  view: depthView,
                  depthLoadOp: 'load',
                  depthStoreOp: 'store'
                }
              : undefined
          });
          vaporPass.setPipeline(bridge.vaporPipeline);
          vaporPass.setBindGroup(0, drawState.bindGroup);
          if (bridge.refractionDummyBindGroup) {
            vaporPass.setBindGroup(1, bridge.refractionDummyBindGroup);
          }
          for (const draw of vaporDraws) {
            vaporPass.drawIndirect(drawState.drawIndirectRowsBuffer, draw.indirectOffsetBytes);
          }
          for (const additionalDraw of additionalVaporDraws) {
            vaporPass.setBindGroup(0, additionalDraw.bindGroup);
            vaporPass.drawIndirect(additionalDraw.drawIndirectRowsBuffer, 0);
          }
          if (!stagedCompositeProof && depthView && !diagnosticDrawPlan.suppressBoxWireframe) {
            ctx.drawSphNativeSurfaceBoxWireframe(bridge, vaporPass, viewProjection);
          }
          vaporPass.end();
        } else if (
          !nativeSurfaceClearOnly
          && !stagedCompositeProof
          && depthView
          && !diagnosticDrawPlan.suppressBoxWireframe
        ) {
          const boxPass = encoder.beginRenderPass({
            colorAttachments: [{
              view: canvasView,
              loadOp: 'load',
              storeOp: 'store'
            }],
            depthStencilAttachment: {
              view: depthView,
              depthLoadOp: 'load',
              depthStoreOp: 'store'
            }
          });
          ctx.drawSphNativeSurfaceBoxWireframe(bridge, boxPass, viewProjection);
          boxPass.end();
        }
        if (stageOnly && diagnosticPixelProofEnabled) {
          if (
            !stagedCompositeProof
            || !presentationTarget.diffPipeline
            || !presentationTarget.diffBindGroup
            || !presentationTarget.diffCounterBuffer
            || !presentationTarget.readbackBuffer
            || presentationTarget.presentationProofInUse !== true
            || presentationTarget.readbackInUse
          ) {
            throw new TypeError(
              'candidate staged presentation color-difference proof resources are unavailable'
            );
          }
          // Keep the exact counter reset inside the candidate command buffer.
          // Besides avoiding a separate queue write, this makes the reset,
          // full-resolution diff, and readback copy one ordered submission.
          encoder.clearBuffer(
            presentationTarget.diffCounterBuffer,
            0,
            presentationTarget.byteLength
          );
          presentationTarget.readbackInUse = true;
          const diffPass = encoder.beginComputePass({
            label: 'ulg-sph-native-surface-candidate-presentation-diff'
          });
          diffPass.setPipeline(presentationTarget.diffPipeline);
          diffPass.setBindGroup(0, presentationTarget.diffBindGroup);
          diffPass.dispatchWorkgroups(
            Math.ceil(presentationTarget.width / 8),
            Math.ceil(presentationTarget.height / 8)
          );
          diffPass.end();
          encoder.copyBufferToBuffer(
            presentationTarget.diffCounterBuffer,
            0,
            presentationTarget.readbackBuffer,
            0,
            presentationTarget.byteLength
          );
        }
        const nativeSurfacePixelValidationDrawCount = nativeSurfaceClearOnly
          ? 1
          : submittedDrawCount;
        const completeNativePixelValidation = !stageOnly
          && bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
          ? ctx.beginSphNativeWebGpuSurfaceConsumerPixelValidation(
            bridge,
            encoder,
            {
              drawCount: nativeSurfacePixelValidationDrawCount,
              sourceTexture: canvasTexture
            }
          )
          : null;
        const submittedQueue = bridge.device.queue;
        const commandBuffer = encoder.finish();
        if (stageOnly) {
          return finishStagedOverlayProofRecord(ctx, {
            get additionalSurfaceDraws() { return additionalSurfaceDraws; },
            get backgroundImageDrawn() { return backgroundImageDrawn; },
            get bridge() { return bridge; },
            get candidateSchroederProxyPlan() { return candidateSchroederProxyPlan; },
            get commandBuffer() { return commandBuffer; },
            get deferStageSubmitUntilValidation() { return deferStageSubmitUntilValidation; },
            set deferStageSubmitUntilValidation(value) { deferStageSubmitUntilValidation = value; },
            get drawState() { return drawState; },
            get nativeSurfaceClearOnly() { return nativeSurfaceClearOnly; },
            get preparedStageBufferWrites() { return preparedStageBufferWrites; },
            get preparedStagePublicationAdmission() { return preparedStagePublicationAdmission; },
            set preparedStagePublicationAdmission(value) { preparedStagePublicationAdmission = value; },
            get presentationTarget() { return presentationTarget; },
            set presentationTarget(value) { presentationTarget = value; },
            get primaryFrameSubmitted() { return primaryFrameSubmitted; },
            set primaryFrameSubmitted(value) { primaryFrameSubmitted = value; },
            get renderSurfaceDraw() { return renderSurfaceDraw; },
            get schroederProxyExecutor() { return schroederProxyExecutor; },
            get stagedCherenkovRendererUsed() { return stagedCherenkovRendererUsed; },
            set stagedCherenkovRendererUsed(value) { stagedCherenkovRendererUsed = value; },
            get stagedCherenkovSourcesBufferUsed() { return stagedCherenkovSourcesBufferUsed; },
            set stagedCherenkovSourcesBufferUsed(value) { stagedCherenkovSourcesBufferUsed = value; },
            get submittedDrawCount() { return submittedDrawCount; },
            get submittedQueue() { return submittedQueue; }
          });
        }
        submittedQueue.submit([commandBuffer]);
        primaryFrameSubmitted = true;
        if (!stageOnly) ctx.markSphNativeSurfaceRenderBridgeFirstFrameSubmitted(bridge);
        if (!stageOnly) bridge.frameCount += 1;
        bridge.lastRenderStatus = stageOnly
          ? 'native-webgpu-surface-candidate-staged-composite-submitted'
          : (nativeSurfaceClearOnly
          ? 'native-webgpu-surface-consumer-debug-clear-rendered'
          : (bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
          ? 'native-webgpu-surface-consumer-rendered'
          : 'webgpu-overlay-rendered'));
        if (stageOnly) {
          presentationTarget.submittedAtMs = ctx.nowMs();
          presentationTarget.submittedQueue = submittedQueue;
          presentationTarget.submittedDrawCount = submittedDrawCount;
          presentationTarget.backgroundImageDrawn = Boolean(backgroundImageDrawn);
          bridge.nativeSurfaceCandidateStageSubmissionCount = Math.max(
            0,
            Math.round(Number(bridge.nativeSurfaceCandidateStageSubmissionCount) || 0)
          ) + 1;
          bridge.nativeSurfaceCandidateStageSubmittedAtMs =
            presentationTarget.submittedAtMs;
        } else {
          bridge.nativeSurfaceCompositeFirstFrameSubmitted = true;
          bridge.nativeSurfaceCompositeFirstFrameSubmittedAtMs = ctx.nowMs();
        }
        if (!stageOnly && ctx.sphResidentSurfaceDraw) {
          ctx.sphResidentSurfaceDraw.renderBridgeFrameCount = bridge.frameCount;
          ctx.sphResidentSurfaceDraw.renderBridgeLastRenderStatus =
            bridge.lastRenderStatus;
          ctx.sphResidentSurfaceDraw.sceneCommitStatus =
            'native-surface-composite-first-frame-submitted';
        }
        if (!stageOnly) {
          ctx.trackResidentSurfaceDrawSubmitFence(bridge, {
            reason: 'resident-surface-draw-overlay-submit',
            renderStatus: nativeSurfaceClearOnly
              ? 'native-webgpu-surface-consumer-debug-clear-rendered'
              : (bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
              ? 'native-webgpu-surface-consumer-rendered'
              : 'webgpu-overlay-rendered')
          });
        }
        completeNativePixelValidation?.();
        if (
          !stageOnly
          &&
          bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
          && nativeSurfaceValidationCadence.validationEncoderRequired
        ) {
          const validationEncoder = bridge.device.createCommandEncoder({
            label: 'ulg-sph-native-webgpu-surface-draw-validation'
          });
          const validationCompletions = [];
          if (nativeSurfaceValidationCadence.readbackSmokeValidationNeeded) {
            const completeNativeReadbackSmokeValidation =
              ctx.beginSphNativeWebGpuSurfaceConsumerReadbackSmokeValidation(bridge, validationEncoder);
            if (completeNativeReadbackSmokeValidation) {
              validationCompletions.push(completeNativeReadbackSmokeValidation);
            }
          }
          if (nativeSurfaceValidationCadence.offscreenValidationNeeded) {
            const completeNativeOffscreenValidation =
              ctx.beginSphNativeWebGpuSurfaceConsumerOffscreenValidation(
                bridge,
                validationEncoder,
                  {
                    drawCount: submittedDrawCount,
                    opaqueDraws,
                    transparentDraws: refractiveDraws,
                    vaporDraws,
                    schroederProxyExecutor
                }
              );
            if (completeNativeOffscreenValidation) {
              validationCompletions.push(completeNativeOffscreenValidation);
            }
          }
          if (validationCompletions.length > 0) {
            bridge.device.queue.submit([validationEncoder.finish()]);
            for (const completeValidation of validationCompletions) {
              completeValidation();
            }
            ctx.scheduleSphNativeWebGpuSurfaceValidationPendingTimeout(bridge);
          }
        }
        if (stageOnly) {
          bridge.lastTransparentCompositeMode = nativeSurfaceClearOnly
            ? 'native-debug-clear-only'
            : 'disabled-opaque-pbr';
          bridge.transparencyCompositeMode = bridge.lastTransparentCompositeMode;
          bridge.nativeSurfaceCandidateStagedCompositeStatus =
            'native-surface-candidate-staged-composite-submitted';
          bridge.nativeSurfaceCandidateStagedCompositeReason = null;
          return true;
        }
        bridge.lastTransparentCompositeMode = nativeSurfaceClearOnly
          ? 'native-debug-clear-only'
          : 'disabled-opaque-pbr';
        bridge.transparencyCompositeMode = bridge.lastTransparentCompositeMode;
        if (nativeSurfaceClearOnly) {
          bridge.lastOpaqueDrawCount = 0;
          bridge.lastRefractiveDrawCount = 0;
          bridge.lastVaporDrawCount = 0;
          bridge.lastTransparentDrawCount = 0;
        }
      if (ctx.sphResidentSurfaceDraw) {
        ctx.sphResidentSurfaceDraw.renderBridgeFrameCount = bridge.frameCount;
        ctx.sphResidentSurfaceDraw.renderBridgeLastRenderStatus = bridge.lastRenderStatus;
        ctx.sphResidentSurfaceDraw.renderBridgeDepthAttachmentReady = Boolean(bridge.depthAttachmentReady);
        ctx.sphResidentSurfaceDraw.renderBridgeDepthPolicy = bridge.depthPolicy ?? null;
        ctx.sphResidentSurfaceDraw.renderBridgeDepthAttachmentFormat = bridge.depthAttachmentFormat ?? null;
        ctx.sphResidentSurfaceDraw.renderBridgeOitTargetsReady = Boolean(bridge.oitTargetsReady);
        ctx.sphResidentSurfaceDraw.renderBridgeTransparencyCompositeMode = bridge.lastTransparentCompositeMode;
        ctx.sphResidentSurfaceDraw.renderBridgeOitAccumFormat = bridge.oitAccumFormat ?? null;
        ctx.sphResidentSurfaceDraw.renderBridgeOitRevealFormat = bridge.oitRevealFormat ?? null;
        ctx.sphResidentSurfaceDraw.renderBridgeLastOpaqueDrawCount = bridge.lastOpaqueDrawCount;
        ctx.sphResidentSurfaceDraw.renderBridgeLastTransparentDrawCount = bridge.lastTransparentDrawCount;
        ctx.sphResidentSurfaceDraw.renderBridgeTemporalSwapPolicy = bridge.temporalSwapPolicy ?? null;
        ctx.sphResidentSurfaceDraw.renderBridgeRetainedPreviousOverlay = Boolean(bridge.retainedPreviousOverlay);
        ctx.sphResidentSurfaceDraw.renderBridgePixelValidationStatus = bridge.pixelValidationStatus ?? 'not-run';
        ctx.sphResidentSurfaceDraw.renderBridgeNativeWebGpuSurfaceConsumerPixelValidationStatus =
          bridge.nativeWebGpuSurfaceConsumerPixelValidationStatus ?? null;
        ctx.publishResidentSurfaceDrawRenderBridgeDiagnostics(ctx.sphResidentSurfaceDraw, bridge);
        if (bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE) {
          const gpuBufferHandoff = ctx.resolveResidentSurfaceBufferHandoff({
            surfaceDraw: ctx.sphResidentSurfaceDraw,
            readbackMode: ctx.RESIDENT_NO_FULL_READBACK_MODE
          });
          const visibleGpuConsumer = ctx.resolveResidentSurfaceVisibleGpuConsumer({
            handoff: gpuBufferHandoff,
            rendererCapability: ctx.resolveSphNativeWebGpuSurfaceVisibleConsumerCapability({
              bridge,
              surfaceDraw: ctx.sphResidentSurfaceDraw
            }),
            renderBridgeMode: bridge.rendererBridge,
            renderBridgeStatus: bridge.status,
            pixelValidationStatus: bridge.pixelValidationStatus ?? 'not-run'
          });
          ctx.assignResidentSurfaceVisibleGpuConsumer(ctx.sphResidentSurfaceDraw, visibleGpuConsumer);
        }
      }
      if (ctx.sphResidentRenderState) {
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeFrameCount = bridge.frameCount;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastRenderStatus = bridge.lastRenderStatus;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeDepthAttachmentReady = Boolean(bridge.depthAttachmentReady);
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeDepthPolicy = bridge.depthPolicy ?? null;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeDepthAttachmentFormat = bridge.depthAttachmentFormat ?? null;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeOitTargetsReady = Boolean(bridge.oitTargetsReady);
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeTransparencyCompositeMode = bridge.lastTransparentCompositeMode;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeOitAccumFormat = bridge.oitAccumFormat ?? null;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeOitRevealFormat = bridge.oitRevealFormat ?? null;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastOpaqueDrawCount = bridge.lastOpaqueDrawCount;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastTransparentDrawCount = bridge.lastTransparentDrawCount;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeTemporalSwapPolicy = bridge.temporalSwapPolicy ?? null;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeRetainedPreviousOverlay = Boolean(bridge.retainedPreviousOverlay);
        ctx.sphResidentRenderState.surfaceDrawRenderBridgePixelValidationStatus = bridge.pixelValidationStatus ?? 'not-run';
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeNativeWebGpuSurfaceConsumerPixelValidationStatus =
          bridge.nativeWebGpuSurfaceConsumerPixelValidationStatus ?? null;
        ctx.publishResidentRenderStateSurfaceDrawRenderBridgeDiagnostics(ctx.sphResidentRenderState, bridge);
        if (ctx.sphResidentSurfaceDraw) {
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerReady =
            Boolean(ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerReady);
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerStatus =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerStatus ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerReason =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerReason ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportSelected =
            Boolean(ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportSelected);
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportRoute =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportRoute ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportThread =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportThread ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportDeviceScope =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportDeviceScope ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportStatus =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportStatus ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerPixelValidationStatus =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerPixelValidationStatus ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerValidated =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerValidated ?? null;
          ctx.sphResidentRenderState
            .surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted =
              ctx.sphResidentSurfaceDraw
                .surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted ?? null;
          ctx.sphResidentRenderState
            .surfaceDrawVisibleGpuConsumerForegroundProofValidated =
              ctx.sphResidentSurfaceDraw
                .surfaceDrawVisibleGpuConsumerForegroundProofValidated ?? null;
          ctx.sphResidentRenderState
            .surfaceDrawVisibleGpuConsumerSameQueueStructuralSubmissionAdmitted =
              ctx.sphResidentSurfaceDraw
                .surfaceDrawVisibleGpuConsumerSameQueueStructuralSubmissionAdmitted
                ?? null;
          ctx.sphResidentRenderState
            .surfaceDrawVisibleGpuConsumerSameQueueForegroundSubmissionValidated =
              ctx.sphResidentSurfaceDraw
                .surfaceDrawVisibleGpuConsumerSameQueueForegroundSubmissionValidated
                ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerOffscreenForegroundValidated =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerOffscreenForegroundValidated ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerBrowserFrameForegroundValidated =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerBrowserFrameForegroundValidated ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeReadbackFallbackValidated =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeReadbackFallbackValidated ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeReadbackSmokeValidationStatus =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeReadbackSmokeValidationStatus ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationStatus =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationStatus ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationNonzeroPixelCount =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationNonzeroPixelCount ?? null;
          ctx.sphResidentRenderState
            .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundProofKind =
              ctx.sphResidentSurfaceDraw
                .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundProofKind
                ?? null;
          ctx.sphResidentRenderState
            .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundValidationStatus =
              ctx.sphResidentSurfaceDraw
                .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundValidationStatus
                ?? null;
          ctx.sphResidentRenderState
            .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundGpuFenceSatisfied =
              ctx.sphResidentSurfaceDraw
                .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundGpuFenceSatisfied
                ?? null;
          ctx.sphResidentRenderState
            .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSameQueueSubmissionBoundary =
              ctx.sphResidentSurfaceDraw
                .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSameQueueSubmissionBoundary
                ?? null;
          ctx.sphResidentRenderState
            .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSubmittedDrawCount =
              ctx.sphResidentSurfaceDraw
                .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSubmittedDrawCount
                ?? null;
          ctx.sphResidentRenderState
            .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundResourceGeneration =
              ctx.sphResidentSurfaceDraw
                .surfaceDrawVisibleGpuConsumerNativeCandidateForegroundResourceGeneration
                ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeActiveResourceGeneration =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeActiveResourceGeneration ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationResourceGeneration =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationResourceGeneration ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativePixelValidationSource =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativePixelValidationSource ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativePixelValidationNonzeroPixelCount =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativePixelValidationNonzeroPixelCount ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativePixelValidationResourceGeneration =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativePixelValidationResourceGeneration ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeDeviceMapSmokeStatus =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeDeviceMapSmokeStatus ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeStatus =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeStatus ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeReason =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeReason ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeValidationBlockerFamily =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeValidationBlockerFamily ?? null;
          ctx.sphResidentRenderState.surfaceDrawVisibleGpuConsumerNativeTextureReadbackUnavailable =
            ctx.sphResidentSurfaceDraw.surfaceDrawVisibleGpuConsumerNativeTextureReadbackUnavailable ?? null;
        }
      }
      return true;
    } catch (error) {
      const failureAction = resolveNativeSurfaceSubmitFailureAction({
        primaryFrameSubmitted
      });
      if (failureAction.committed) {
        const postSubmitReason =
          error instanceof Error ? error.message : String(error);
        bridge.nativeSurfaceCompositePostSubmitStatus =
          'committed-with-post-submit-error';
        bridge.nativeSurfaceCompositePostSubmitReason = postSubmitReason;
        bridge.nativeSurfaceCompositePostSubmitErrorCount = Math.max(
          0,
          Math.round(
            Number(bridge.nativeSurfaceCompositePostSubmitErrorCount) || 0
          )
        ) + 1;
        if (ctx.sphResidentSurfaceDraw) {
          ctx.sphResidentSurfaceDraw.sceneCommitStatus =
            'native-surface-composite-first-frame-submitted';
          ctx.sphResidentSurfaceDraw.renderBridgePostSubmitStatus =
            bridge.nativeSurfaceCompositePostSubmitStatus;
          ctx.sphResidentSurfaceDraw.renderBridgePostSubmitReason =
            postSubmitReason;
        }
        try {
          if (bridge.pixelValidationPending) {
            bridge.pixelValidationPending = false;
            ctx.publishSphNativeWebGpuSurfaceConsumerPixelValidation(bridge, {
              status: 'error',
              reason: postSubmitReason
            });
          }
        } catch {
          // Validation telemetry cannot reverse an already submitted frame.
        }
        try {
          if (bridge.offscreenValidationPending) {
            bridge.offscreenValidationPending = false;
            ctx.publishSphNativeWebGpuSurfaceConsumerOffscreenValidation(bridge, {
              status: 'error',
              reason: postSubmitReason
            });
          }
        } catch {
          // Validation telemetry cannot reverse an already submitted frame.
        }
        return failureAction.renderResult;
      }
      bridge.lastRenderStatus = 'webgpu-overlay-render-error';
      bridge.reason = error instanceof Error ? error.message : String(error);
      const provisionalReceipt =
        ctx.sphNativeSurfaceProvisionalResourceReceipt(bridge);
      if (
        bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
        && bridge.pixelValidationPending
      ) {
        bridge.pixelValidationPending = false;
        if (provisionalReceipt) {
          bridge.pixelValidationStatus = 'error';
          bridge.nativeWebGpuSurfaceConsumerPixelValidationStatus = 'error';
          bridge.pixelValidationReason = bridge.reason;
          bridge.nativeWebGpuSurfaceConsumerPixelValidationReason =
            bridge.reason;
        } else {
          ctx.publishSphNativeWebGpuSurfaceConsumerPixelValidation(bridge, {
            status: 'error',
            reason: bridge.reason
          });
        }
      }
      if (
        bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
        && bridge.offscreenValidationPending
      ) {
        bridge.offscreenValidationPending = false;
        if (provisionalReceipt) {
          bridge.offscreenValidationStatus = 'error';
          bridge.offscreenValidationReason = bridge.reason;
        } else {
          ctx.publishSphNativeWebGpuSurfaceConsumerOffscreenValidation(bridge, {
            status: 'error',
            reason: bridge.reason
          });
        }
      }
      if (
        bridge.rendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
        && !provisionalReceipt
      ) {
        ctx.flushSphNativeWebGpuSurfaceDeferredResourceReleases(bridge, {
          reason: 'native-webgpu-surface-render-error'
        });
      }
      const preSubmitDrawStateLiveness =
        resolveNativeSurfacePreSubmitDrawStateLiveness({
          provisionalTransactionActive: Boolean(
            ctx.sphNativeSurfaceRenderBridgeTransactionRecord(bridge)
          ),
          committedDrawStateAvailable: Boolean(
            drawState?.bindGroup
            && drawState?.drawIndirectRowsBuffer
          )
        });
      bridge.nativeSurfacePreSubmitDrawStateLiveness =
        preSubmitDrawStateLiveness;
      if (preSubmitDrawStateLiveness.clearDrawState) {
        bridge.drawState = null;
      } else {
        bridge.nativeSurfacePreSubmitRetainedDrawStateCount = Math.max(
          0,
          Math.round(
            Number(bridge.nativeSurfacePreSubmitRetainedDrawStateCount) || 0
          )
        ) + 1;
        // Keep the on-demand native loop dirty until the exact committed
        // bundle submits again. This makes getCurrentTexture/context/resize
        // failures transient instead of permanently converting every retry
        // into a missing-draw-state skip.
        ctx.nativeSurfaceStateDirty = true;
      }
      if (ctx.sphResidentSurfaceDraw) {
        ctx.sphResidentSurfaceDraw.renderBridgeLastRenderStatus = bridge.lastRenderStatus;
        ctx.sphResidentSurfaceDraw.renderBridgeReason = bridge.reason;
      }
      if (ctx.sphResidentRenderState) {
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeLastRenderStatus = bridge.lastRenderStatus;
        ctx.sphResidentRenderState.surfaceDrawRenderBridgeReason = bridge.reason;
      }
      return false;
    }
  }

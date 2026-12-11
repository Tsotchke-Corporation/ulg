// Extracted pure leaf module from src/visualization/sphPhaseScene.js.

import {
  resolveNativeSurfaceCompositeDescriptorAdmission
} from './nativeSurfaceResourceLifecycle.js';

export async function runResidentGpuRenderFieldPhaseRecord(ctx, localState) {
  if (localState.renderFieldSource === 'resident-gpu-render-field') {
        const shouldUseWorkerOwnedParticleStatePresentationOnly = Boolean(
          localState.shouldUseResidentRenderRowBridge
          && localState.renderRowReadbackPlan.workerOwnedResidentParticleStateProducerPresentationOnly
          && !localState.hasRenderRowsReadback
        );
        if (shouldUseWorkerOwnedParticleStatePresentationOnly) {
          localState.renderFieldExecution?.releaseRenderFieldBufferLeases?.({
            status: 'released-after-worker-owned-particle-state-producer'
          });
          localState.renderFieldExecution?.destroyRenderFieldBuffers?.({
            releaseLeases: true,
            reason: 'worker-owned-particle-state-producer-presentation-cleanup'
          });
          localState.nextResidentSurfaceDraw = ctx.residentSurfaceDrawUnavailable(
            'worker-owned resident particle-state producer owns the presented canvas; main-thread Three render-row readback skipped',
            { renderFieldExecution: localState.renderFieldExecution, overlayPolicy: localState.surfaceOverlayPolicy }
          );
          localState.nextResidentSurfaceDraw.status = 'resident-render-worker-owned-particle-state-producer-presented';
          localState.nextResidentSurfaceDraw.diagnosticOnly = false;
          localState.nextResidentSurfaceDraw.diagnosticMode = localState.requestedSurfaceDrawDiagnosticMode;
          localState.nextResidentSurfaceDraw.requestedDiagnosticMode = localState.rawSurfaceDrawDiagnosticMode;
          localState.nextResidentSurfaceDraw.diagnosticFallbackReason =
            'worker-owned resident particle-state producer is the visible presentation path';
          localState.nextResidentSurfaceDraw.activeSurfaceCount = 0;
          localState.nextResidentSurfaceDraw.vertexCount = localState.nextSphParticleState?.particleCount ?? 0;
          localState.nextResidentSurfaceDraw.triangleCount = 0;
          localState.nextResidentSurfaceDraw.renderFieldBufferMode = 'released-after-worker-owned-particle-state-producer';
          localState.nextResidentSurfaceDraw.visibleRendererBridge = 'worker-owned-resident-particle-state-producer';
          localState.nextResidentSurfaceDraw.visibleRenderSource = 'worker-owned-resident-particle-state-producer';
          localState.nextResidentSurfaceDraw.surfaceDrawReadback = false;
          localState.nextResidentSurfaceDraw.surfaceDrawSummaryReadback = false;
          localState.nextResidentSurfaceDraw.surfaceDrawSummarySkipped = true;
          localState.nextResidentSurfaceDraw.surfaceDrawSummaryReadbackByteLength = 0;
          localState.nextResidentSurfaceDraw.renderBridgeSchema = null;
          localState.nextResidentSurfaceDraw.renderBridgeStatus = 'worker-owned-resident-particle-state-producer-pending';
          localState.nextResidentSurfaceDraw.renderBridgeReason =
            'presentation worker will render directly from the resident particle state transfer';
          localState.nextResidentSurfaceDraw.renderBridgeFrameCount = ctx.currentWorkerOffscreenPresentationStatus()?.frameCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeLastRenderStatus =
            ctx.currentWorkerOffscreenRenderRowsStatus()?.status ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeThreeMeshCount = 0;
          localState.nextResidentSurfaceDraw.renderBridgeThreeGeometryByteLength = 0;
          localState.nextResidentSurfaceDraw.renderBridgeEngineIntegration = 'worker-owned-presented-canvas';
          localState.nextResidentSurfaceDraw.renderBridgeReused = false;
          localState.nextResidentSurfaceDraw.renderBridgeUpdateCount = 0;
          localState.nextResidentSurfaceDraw.renderBridgeRenderRowsBufferRetained = false;
          localState.nextResidentSurfaceDraw.renderBridgeRenderRowsBufferByteLength = 0;
          localState.nextResidentSurfaceDraw.renderBridgeDrawOrderingPolicy = null;
          localState.nextResidentSurfaceDraw.renderBridgeDrawOrderCount = 0;
          localState.nextResidentSurfaceDraw.renderBridgeDrawOrderSurfaceIndices = [];
          localState.nextResidentSurfaceDraw.renderBridgeDrawOrderIndirectOffsets = [];
          localState.nextResidentSurfaceDraw.renderBridgeParticleRenderMode = 'worker-owned-particle-state';
          localState.nextResidentSurfaceDraw.renderBridgeSphereSizingMode = null;
          localState.nextResidentSurfaceDraw.renderBridgeSphereVariableSize = false;
          localState.nextResidentSurfaceDraw.renderBridgeSpherePbrMaterialSource = null;
          localState.nextResidentSurfaceDraw.renderBridgeSphereClosurePbr = false;
          localState.nextResidentSurfaceDraw.renderBridgeTemporalSwapPolicy = null;
          localState.nextResidentSurfaceDraw.renderBridgeRetainedPreviousOverlay = false;
          localState.nextResidentSurfaceDraw.renderRowsReadbackRequestedMode = localState.requestedRenderRowsReadbackModeFromCaller;
          localState.nextResidentSurfaceDraw.renderRowsReadbackEffectiveMode = localState.requestedRenderRowsReadbackMode;
          localState.nextResidentSurfaceDraw.renderRowsReadbackCoercionReason = localState.renderRowsReadbackModeCoercionReason;
          localState.nextResidentSurfaceDraw.renderRowsReadbackForcedForThreeBridge = false;
          localState.nextResidentSurfaceDraw.renderRowsReadbackForcedForWorkerOffscreenPresentation = false;
          localState.nextResidentSurfaceDraw.renderRowsReadbackForcedForWorkerOwnedResidentProducer = false;
          localState.nextResidentSurfaceDraw.renderRowsReadbackRetainedPreviousBridge = false;
          localState.nextResidentSurfaceDraw.workerOwnedResidentParticleStateProducerPresentationOnly = true;
          localState.nextResidentSurfaceDraw.renderRowsParticleScaleStability =
            localState.renderRowsExecution.particleScaleStability ?? null;
          localState.nextResidentSurfaceDraw.renderRowsParticleScaleStabilityStatus =
            localState.renderRowsExecution.particleScaleStability?.status ?? null;
        } else if (localState.shouldUseResidentRenderRowBridge) {
          localState.renderFieldExecution?.releaseRenderFieldBufferLeases?.({
            status: localState.shouldUseWebGpuRenderRowOverlayBridge
              ? 'retained-for-webgpu-render-row-overlay'
              : 'released-after-three-render-row-points'
          });
          localState.renderFieldExecution?.destroyRenderFieldBuffers?.({
            releaseLeases: true,
            reason: localState.shouldUseWebGpuRenderRowOverlayBridge
              ? 'webgpu-render-row-overlay-cleanup'
              : 'three-render-row-points-cleanup'
          });
          let renderBridgeRetainedPrevious = false;
          const renderBridge = localState.retainPreviousThreeRenderRowBridgeNoFull && !localState.hasRenderRowsReadback
            ? localState.previousResidentRenderBridge
            : (localState.shouldUseWebGpuRenderRowOverlayBridge
              ? ctx.createSphResidentRenderRowsWebGpuOverlayBridge({
              device: localState.resolvedDeviceResult.device,
              renderRowsExecution: localState.renderRowsExecution,
              smoothingLengthM: localState.nextSphParticleState?.smoothingLengthM ?? null,
              bridgeMode: localState.requestedSurfaceDrawDiagnosticMode
            })
              : ctx.createSphResidentRenderRowsThreePointBridge({
              decoded: localState.decoded,
              renderRowsExecution: localState.renderRowsExecution,
              smoothingLengthM: localState.nextSphParticleState?.smoothingLengthM ?? null,
              bridgeMode: localState.requestedSurfaceDrawDiagnosticMode
            }));
          if (localState.retainPreviousThreeRenderRowBridgeNoFull && renderBridge === localState.previousResidentRenderBridge) {
            renderBridgeRetainedPrevious = true;
            renderBridge.temporalSwapPolicy = ctx.SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY;
            renderBridge.retainedPreviousOverlay = true;
            renderBridge.retentionReason = localState.renderRowsReadbackModeCoercionReason;
            renderBridge.lastRenderStatus = `${renderBridge.rendererBridge || 'three-render-row'}-retained-no-full-readback`;
            ctx.sphResidentSurfaceDrawRenderBridge = renderBridge;
            ctx.scene.userData.sphResidentSurfaceDrawRenderBridge = renderBridge;
          }
          const renderBridgeReady = renderBridge?.status === ctx.SPH_THREE_RENDER_ROW_POINTS_BRIDGE_STATUS
            || renderBridge?.status === ctx.SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_STATUS
            || renderBridge?.status === ctx.SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_STATUS
            || renderBridge?.status === ctx.SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_STATUS;
          localState.renderRowsBufferTransferredToBridge = Boolean(
            renderBridgeReady
            && localState.shouldUseWebGpuRenderRowOverlayBridge
            && renderBridge?.renderRowsBufferOwned
          );
          localState.nextResidentSurfaceDraw = ctx.residentSurfaceDrawUnavailable(
            renderBridgeReady
              ? `resident render rows are displayed through a ${renderBridge.rendererBridge} bridge`
              : (renderBridge?.reason || 'resident render-row Three bridge unavailable'),
            { renderFieldExecution: localState.renderFieldExecution, overlayPolicy: localState.surfaceOverlayPolicy }
          );
          localState.nextResidentSurfaceDraw.status = renderBridgeReady
            ? (renderBridgeRetainedPrevious
              ? 'resident-render-row-three-bridge-retained-no-full-readback'
              : (renderBridge.rendererBridge === ctx.SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE
              ? 'resident-render-row-webgpu-spheres-built'
              : (renderBridge.rendererBridge === ctx.SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE
                ? 'resident-render-row-webgpu-points-built'
                : (renderBridge.rendererBridge === ctx.SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE
                  ? 'resident-render-row-spheres-built'
                  : 'resident-render-row-points-built'))))
            : 'resident-render-row-points-unavailable';
          localState.nextResidentSurfaceDraw.diagnosticOnly = false;
          localState.nextResidentSurfaceDraw.diagnosticMode = localState.requestedSurfaceDrawDiagnosticMode;
          localState.nextResidentSurfaceDraw.requestedDiagnosticMode = localState.rawSurfaceDrawDiagnosticMode;
          localState.nextResidentSurfaceDraw.diagnosticFallbackReason = localState.webGpuRenderRowOverlayRequestedButDisabled
            ? 'webgpu-render-row-overlay-disabled-pending-pixel-validation'
            : null;
          localState.nextResidentSurfaceDraw.activeSurfaceCount = 0;
          localState.nextResidentSurfaceDraw.vertexCount = renderBridge?.pointCount ?? renderBridge?.vertexCount ?? 0;
          localState.nextResidentSurfaceDraw.triangleCount = renderBridge?.triangleCount ?? 0;
          localState.nextResidentSurfaceDraw.renderFieldBufferMode = localState.shouldUseWebGpuRenderRowOverlayBridge
            ? 'retained-render-row-webgpu-overlay-buffer'
            : 'released-after-three-render-row-points';
          localState.nextResidentSurfaceDraw.visibleRendererBridge = renderBridgeReady
            ? renderBridge.rendererBridge
            : 'three-marching-cubes-fallback';
          localState.nextResidentSurfaceDraw.visibleRenderSource = renderBridgeReady
            ? renderBridge.visibleRenderSource
            : 'three-marching-cubes-fallback';
          localState.nextResidentSurfaceDraw.surfaceDrawReadback = Boolean(localState.renderRowsExecution.renderRowsReadback);
          localState.nextResidentSurfaceDraw.surfaceDrawSummaryReadback = false;
          localState.nextResidentSurfaceDraw.surfaceDrawSummarySkipped = true;
          localState.nextResidentSurfaceDraw.surfaceDrawSummaryReadbackByteLength = 0;
          localState.nextResidentSurfaceDraw.renderBridgeSchema = renderBridge?.schema ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeStatus = renderBridge?.status ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeReason = renderBridge?.reason ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeFrameCount = renderBridge?.frameCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeLastRenderStatus = renderBridge?.lastRenderStatus ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeThreeMeshCount = renderBridge?.threeMeshCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeThreeGeometryByteLength = renderBridge?.threeGeometryByteLength ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeEngineIntegration = renderBridge?.engineIntegration ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeReused = Boolean(renderBridge?.threeRenderBridgeReused);
          localState.nextResidentSurfaceDraw.renderBridgeUpdateCount = renderBridge?.updateCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeRenderRowsBufferRetained = Boolean(renderBridge?.renderRowsBuffer);
          localState.nextResidentSurfaceDraw.renderBridgeRenderRowsBufferByteLength = renderBridge?.renderRowDrawState?.renderRowsBufferByteLength ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeDrawOrderingPolicy = renderBridge?.drawOrderingPolicy ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeDrawOrderCount = renderBridge?.drawOrderCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeDrawOrderSurfaceIndices = [...(renderBridge?.drawOrderSurfaceIndices || [])];
          localState.nextResidentSurfaceDraw.renderBridgeDrawOrderIndirectOffsets = [...(renderBridge?.drawOrderIndirectOffsets || [])];
          localState.nextResidentSurfaceDraw.renderBridgeDepthPolicy = renderBridge?.depthPolicy ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeDepthAttachmentFormat = renderBridge?.depthAttachmentFormat ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeDepthAttachmentReady = Boolean(renderBridge?.depthAttachmentReady);
          localState.nextResidentSurfaceDraw.renderBridgeTransparencyCompositeMode =
            renderBridge?.lastTransparentCompositeMode
            || renderBridge?.transparencyCompositeMode
            || null;
          localState.nextResidentSurfaceDraw.renderBridgeOitAccumFormat = renderBridge?.oitAccumFormat ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeOitRevealFormat = renderBridge?.oitRevealFormat ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeOitTargetsReady = Boolean(renderBridge?.oitTargetsReady);
          localState.nextResidentSurfaceDraw.renderBridgeLastOpaqueDrawCount = renderBridge?.lastOpaqueDrawCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeLastTransparentDrawCount = renderBridge?.lastTransparentDrawCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeNativeSurfaceDebugMode =
            renderBridge?.lastNativeSurfaceDebugMode
            || renderBridge?.nativeSurfaceDebugMode
            || 'none';
          localState.nextResidentSurfaceDraw.renderBridgeNativeSurfaceDebugStatus =
            renderBridge?.lastNativeSurfaceDebugStatus ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeNativeSurfaceDebugSkippedDrawCount =
            renderBridge?.lastNativeSurfaceDebugSkippedDrawCount ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeNativeSurfaceDebugClearValue =
            renderBridge?.lastNativeSurfaceDebugClearValue ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeNativeSurfaceDeferredResourceReleaseStatus =
            renderBridge?.nativeSurfaceDeferredResourceReleaseStatus ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeNativeSurfaceDeferredResourceReleaseReason =
            renderBridge?.nativeSurfaceDeferredResourceReleaseReason ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeNativeSurfaceDeferredResourceReleasePending =
            renderBridge?.nativeSurfaceDeferredResourceReleasePending ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeOpticalRenderSource = renderBridge?.opticalRenderSource ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeOpticalRecordCount = renderBridge?.opticalRecordCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeOpticalRecordStrideFloats = renderBridge?.opticalRecordStrideFloats ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeOpticalSpectralSampleCount = renderBridge?.opticalSpectralSampleCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeOpticalSpectralSampleStrideFloats = renderBridge?.opticalSpectralSampleStrideFloats ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeParticleRenderMode = renderBridge?.particleRenderMode ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeSphereMaterialKeys = [...(renderBridge?.sphereBridgeMaterialKeys || [])];
          localState.nextResidentSurfaceDraw.renderBridgeSphereMaterialSummaries =
            Array.isArray(renderBridge?.sphereBridgeMaterialSummaries)
              ? renderBridge.sphereBridgeMaterialSummaries.map((summary) => ({ ...summary }))
              : [];
          localState.nextResidentSurfaceDraw.renderBridgeSphereSizingMode = renderBridge?.sphereBridgeSizingMode ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeSphereVariableSize = Boolean(renderBridge?.sphereBridgeVariableSize);
          localState.nextResidentSurfaceDraw.renderBridgeSpherePbrMaterialSource =
            renderBridge?.sphereBridgePbrMaterialSource ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeSphereClosurePbr = Boolean(renderBridge?.sphereBridgeClosurePbr);
          localState.nextResidentSurfaceDraw.renderBridgeSphereTransmissionProxyCount = renderBridge?.sphereBridgeTransmissionProxyCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeSphereFallbackColorCount = renderBridge?.sphereBridgeFallbackColorCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeSphereMetallicVisibilityProxyCount =
            renderBridge?.sphereBridgeMetallicVisibilityProxyCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeSphereMaterialRendererProxyCount =
            renderBridge?.sphereBridgeMaterialRendererProxyCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeSphereGeometryProxyCount = renderBridge?.sphereBridgeGeometryProxyCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeSphereReusedMeshCount = renderBridge?.sphereBridgeReusedMeshCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeSphereCreatedMeshCount = renderBridge?.sphereBridgeCreatedMeshCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeSphereDisposedMeshCount = renderBridge?.sphereBridgeDisposedMeshCount ?? 0;
          localState.nextResidentSurfaceDraw.renderBridgeMinParticleRadiusM = renderBridge?.minParticleRadiusM ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeMaxParticleRadiusM = renderBridge?.maxParticleRadiusM ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeTemporalSwapPolicy = renderBridge?.temporalSwapPolicy ?? null;
          localState.nextResidentSurfaceDraw.renderBridgeRetainedPreviousOverlay = Boolean(renderBridge?.retainedPreviousOverlay);
          if (renderBridgeRetainedPrevious) {
            localState.nextResidentSurfaceDraw.temporalSwapPolicy = ctx.SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY;
            localState.nextResidentSurfaceDraw.retainedPreviousOverlay = true;
            localState.nextResidentSurfaceDraw.retentionReason =
              localState.renderRowsReadbackModeCoercionReason
              || 'previous Three render-row bridge retained for no-full render refresh';
          }
          localState.nextResidentSurfaceDraw.renderRowsReadbackRequestedMode = localState.requestedRenderRowsReadbackModeFromCaller;
          localState.nextResidentSurfaceDraw.renderRowsReadbackEffectiveMode = localState.requestedRenderRowsReadbackMode;
          localState.nextResidentSurfaceDraw.renderRowsReadbackCoercionReason = localState.renderRowsReadbackModeCoercionReason;
          localState.nextResidentSurfaceDraw.renderRowsReadbackForcedForThreeBridge = Boolean(
            localState.shouldUseThreeRenderRowPointsBridge
            && localState.requestedRenderRowsReadbackModeFromCaller === ctx.RESIDENT_NO_FULL_READBACK_MODE
            && localState.requestedRenderRowsReadbackMode === ctx.RESIDENT_FULL_READBACK_MODE
          );
          localState.nextResidentSurfaceDraw.renderRowsReadbackForcedForWorkerOffscreenPresentation = Boolean(
            localState.renderRowReadbackPlan.workerOffscreenPresentationReadbackRequired
            && localState.requestedRenderRowsReadbackModeFromCaller === ctx.RESIDENT_NO_FULL_READBACK_MODE
            && localState.requestedRenderRowsReadbackMode === ctx.RESIDENT_FULL_READBACK_MODE
          );
          localState.nextResidentSurfaceDraw.renderRowsReadbackForcedForWorkerOwnedResidentProducer = Boolean(
            localState.renderRowReadbackPlan.workerOwnedResidentRenderProducerReadbackRequired
            && localState.requestedRenderRowsReadbackModeFromCaller === ctx.RESIDENT_NO_FULL_READBACK_MODE
            && localState.requestedRenderRowsReadbackMode === ctx.RESIDENT_FULL_READBACK_MODE
          );
          localState.nextResidentSurfaceDraw.renderRowsReadbackRetainedPreviousBridge = renderBridgeRetainedPrevious;
          localState.nextResidentSurfaceDraw.presentationWorkerRetainedOutputPresentationOnlyReadbackFree = Boolean(
            localState.renderRowReadbackPlan.presentationWorkerRetainedOutputPresentationOnlyReadbackFree
          );
              localState.nextResidentSurfaceDraw.renderRowsParticleScaleStability =
                localState.renderRowsExecution.particleScaleStability ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleStabilityStatus =
              localState.renderRowsExecution.particleScaleStability?.status ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleCapAppliedCount =
              localState.renderRowsExecution.particleScaleStability?.capAppliedCount ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleCapAppliedCountKnown =
              localState.renderRowsExecution.particleScaleStability?.capAppliedCountKnown
              ?? (localState.renderRowsExecution.particleScaleStability?.capAppliedCount != null);
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleMaxRadiusGrowthRatioAllowed =
              localState.renderRowsExecution.particleScaleStability?.maxRadiusGrowthRatioAllowed ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleMaxVolumeRatioJAllowed =
              localState.renderRowsExecution.particleScaleStability?.maxVolumeRatioJAllowed ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleMaxSupportRadiusSmoothingRatioAllowed =
              localState.renderRowsExecution.particleScaleStability?.maxSupportRadiusSmoothingRatioAllowed ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleMaxSupportRadiusM =
              localState.renderRowsExecution.particleScaleStability?.maxSupportRadiusM ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleMaxGasRadiusSmoothingRatioAllowed =
              localState.renderRowsExecution.particleScaleStability?.maxGasRadiusSmoothingRatioAllowed ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleMaxGasParticleRadiusM =
              localState.renderRowsExecution.particleScaleStability?.maxGasParticleRadiusM ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleSupportRadiusPolicyAppliedInShader =
              localState.renderRowsExecution.particleScaleStability?.supportRadiusPolicyAppliedInShader ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleMaxRawRadiusGrowthRatio =
              localState.renderRowsExecution.particleScaleStability?.maxRawRadiusGrowthRatio ?? null;
            localState.nextResidentSurfaceDraw.renderRowsParticleScaleMaxEffectiveRadiusGrowthRatio =
              localState.renderRowsExecution.particleScaleStability?.maxEffectiveRadiusGrowthRatio ?? null;
            localState.nextResidentSurfaceDraw.renderRowsDecodedMaxVolumeRatioJ =
              localState.decodedRenderRowsSummary?.maxVolumeRatioJ ?? null;
            localState.nextResidentSurfaceDraw.renderRowsDecodedVolumeRatioCapBoundary =
              localState.decodedRenderRowsSummary?.volumeRatioCapBoundary ?? null;
            localState.nextResidentSurfaceDraw.renderRowsDecodedVolumeRatioCapBoundaryCount =
              localState.decodedRenderRowsSummary?.volumeRatioCapBoundaryCount ?? null;
            localState.nextResidentSurfaceDraw.renderRowsDecodedVolumeRatioCapBoundaryMaterialPhaseCounts =
              localState.decodedRenderRowsSummary?.volumeRatioCapBoundaryMaterialPhaseCounts ?? null;
          } else if (
          !localState.shouldBuildRetainedSurfaceDrawDiagnostics
          && !localState.renderFieldExecution?.renderFieldReadback
          && (localState.renderFieldSurfaceSummary || localState.renderFieldSurfaceSummarySkipped)
        ) {
          const renderFieldHandoffReady = Boolean(
            localState.shouldRetainRenderFieldBufferHandoff
            && localState.renderFieldSurfaceSummarySkipped
            && localState.renderFieldExecution?.fieldRowsBuffer
            && localState.renderFieldExecution?.surfaceBuffer
          );
          if (renderFieldHandoffReady) {
            localState.nextResidentSurfaceDraw = ctx.residentSurfaceDrawUnavailable(
              'resident render-field buffers retained for engine direct-consumer handoff without compact summary readback',
              { renderFieldExecution: localState.renderFieldExecution, overlayPolicy: localState.surfaceOverlayPolicy }
            );
            localState.nextResidentSurfaceDraw.status = 'resident-render-field-buffers-retained';
            localState.nextResidentSurfaceDraw.reason = localState.renderFieldSurfaceSummarySkipped?.reason
              || localState.nextResidentSurfaceDraw.reason;
            localState.nextResidentSurfaceDraw.sourceRenderFieldBackend = localState.renderFieldExecution.backend ?? null;
            localState.nextResidentSurfaceDraw.renderFieldExecution = localState.renderFieldExecution;
            localState.nextResidentSurfaceDraw.activeSurfaceCount = 0;
            localState.nextResidentSurfaceDraw.vertexCount = 0;
            localState.nextResidentSurfaceDraw.triangleCount = 0;
            localState.nextResidentSurfaceDraw.renderFieldBufferMode = 'retained-render-field-buffers-no-summary';
            localState.nextResidentSurfaceDraw.renderFieldRowsBufferRetained = true;
            localState.nextResidentSurfaceDraw.renderFieldRowsBufferByteLength = localState.renderFieldExecution.fieldRowByteLength ?? 0;
            localState.nextResidentSurfaceDraw.renderFieldRowsBufferBorrowed =
              Boolean(localState.renderFieldExecution.fieldRowsBufferBorrowed);
            localState.nextResidentSurfaceDraw.renderFieldRowsBufferReused =
              Boolean(localState.renderFieldExecution.fieldRowsBufferReused);
            localState.nextResidentSurfaceDraw.renderFieldRowsBufferPoolStatus =
              localState.renderFieldExecution.renderFieldRowsBufferPoolStatus ?? null;
            localState.nextResidentSurfaceDraw.renderFieldRowsBufferPoolReason =
              localState.renderFieldExecution.renderFieldRowsBufferPoolReason ?? null;
            localState.nextResidentSurfaceDraw.renderFieldRowsBufferPoolReused =
              Boolean(localState.renderFieldExecution.renderFieldRowsBufferPoolReused);
            localState.nextResidentSurfaceDraw.renderFieldRowsBufferPoolByteLength =
              localState.renderFieldExecution.renderFieldRowsBufferPoolByteLength ?? 0;
            localState.nextResidentSurfaceDraw.renderFieldRowsBufferPoolSummary =
              localState.renderFieldExecution.renderFieldRowsBufferPoolSummary ?? null;
            localState.nextResidentSurfaceDraw.renderFieldSurfaceBufferRetained = true;
            localState.nextResidentSurfaceDraw.renderFieldSurfaceBufferByteLength = localState.renderFieldExecution.surfaceBufferByteLength ?? 0;
            const renderFieldBufferVolumeDescriptors = ctx.createRenderFieldBufferVolumeDescriptors({
              device: localState.resolvedDeviceResult.device,
              renderFieldExecution: localState.renderFieldExecution
            });
            const renderFieldBufferVolumeDescriptorSummary =
              ctx.summarizeRenderFieldBufferVolumeDescriptors(renderFieldBufferVolumeDescriptors);
            const nativeSurfaceCompositeDescriptorAdmission =
              resolveNativeSurfaceCompositeDescriptorAdmission({
                descriptorCount:
                  renderFieldBufferVolumeDescriptorSummary.descriptorCount,
                readyCount:
                  renderFieldBufferVolumeDescriptorSummary.readyCount,
                blockedCount:
                  renderFieldBufferVolumeDescriptorSummary.blockedCount,
                surfaceRecordCount: Array.isArray(
                  localState.renderFieldExecution?.surfaceTable?.metadata
                )
                  ? localState.renderFieldExecution.surfaceTable.metadata.length
                  : 0
              });
            ctx.scene.userData.sphRenderFieldBufferVolumeDescriptorSummary = renderFieldBufferVolumeDescriptorSummary;
            localState.nextResidentSurfaceDraw.renderFieldBufferVolumeDescriptorSchema =
              renderFieldBufferVolumeDescriptorSummary.schema;
            localState.nextResidentSurfaceDraw.renderFieldBufferVolumeDescriptorStatus =
              renderFieldBufferVolumeDescriptorSummary.status;
            localState.nextResidentSurfaceDraw.renderFieldBufferVolumeDescriptorCount =
              renderFieldBufferVolumeDescriptorSummary.descriptorCount;
            localState.nextResidentSurfaceDraw.renderFieldBufferVolumeDescriptorReadyCount =
              renderFieldBufferVolumeDescriptorSummary.readyCount;
            localState.nextResidentSurfaceDraw.renderFieldBufferVolumeDescriptorBlockedCount =
              renderFieldBufferVolumeDescriptorSummary.blockedCount;
            localState.nextResidentSurfaceDraw.renderFieldBufferVolumeDescriptorNativeConsumerKind =
              renderFieldBufferVolumeDescriptorSummary.nativeConsumerKind;
            localState.nextResidentSurfaceDraw.renderFieldBufferVolumeDescriptorNativeRequiredAdapter =
              renderFieldBufferVolumeDescriptorSummary.nativeRequiredAdapter;
            localState.nextResidentSurfaceDraw.renderFieldBufferVolumeDescriptors =
              renderFieldBufferVolumeDescriptorSummary.descriptors;
            localState.nextResidentSurfaceDraw.nativeSurfaceCompositeDescriptorAdmissionStatus =
              nativeSurfaceCompositeDescriptorAdmission.status;
            localState.nextResidentSurfaceDraw.nativeSurfaceCompositeDescriptorAdmissionReason =
              nativeSurfaceCompositeDescriptorAdmission.reason;
            if (
              localState.shouldUseNativeWebGpuSurfaceConsumerBridge
              && !nativeSurfaceCompositeDescriptorAdmission.complete
            ) {
              const unavailable = ctx.residentSurfaceDrawUnavailable(
                nativeSurfaceCompositeDescriptorAdmission.reason,
                { renderFieldExecution: localState.renderFieldExecution, overlayPolicy: localState.surfaceOverlayPolicy }
              );
              Object.assign(unavailable, {
                nativeSurfaceCompositeDescriptorAdmissionStatus:
                  nativeSurfaceCompositeDescriptorAdmission.status,
                nativeSurfaceCompositeDescriptorAdmissionReason:
                  nativeSurfaceCompositeDescriptorAdmission.reason,
                renderFieldBufferVolumeDescriptorSchema:
                  renderFieldBufferVolumeDescriptorSummary.schema,
                renderFieldBufferVolumeDescriptorStatus:
                  renderFieldBufferVolumeDescriptorSummary.status,
                renderFieldBufferVolumeDescriptorCount:
                  renderFieldBufferVolumeDescriptorSummary.descriptorCount,
                renderFieldBufferVolumeDescriptorReadyCount:
                  renderFieldBufferVolumeDescriptorSummary.readyCount,
                renderFieldBufferVolumeDescriptorBlockedCount:
                  renderFieldBufferVolumeDescriptorSummary.blockedCount,
                renderFieldBufferVolumeDescriptors:
                  renderFieldBufferVolumeDescriptorSummary.descriptors
              });
              localState.nextResidentSurfaceDraw = unavailable;
            }
            const nativeDescriptor = (
              !localState.shouldUseNativeWebGpuSurfaceConsumerBridge
              || nativeSurfaceCompositeDescriptorAdmission.complete
            )
              ? renderFieldBufferVolumeDescriptors.find(
                  (descriptor) => descriptor?.ok
                )
              : null;
            const nativeSurfaceRecord = nativeDescriptor
              ? localState.renderFieldExecution?.surfaceTable?.metadata?.[nativeDescriptor.surfaceIndex]
              : null;
            const shouldAttemptNativeMarchingCubesRenderFieldExtraction = Boolean(
              localState.nativeSurfaceExtractionDeferralPolicy.nativeSurfaceExtractionEffectiveAllowed
              && nativeDescriptor
              && nativeSurfaceRecord
              && (
                localState.shouldUseNativeWebGpuSurfaceConsumerBridge
                || !localState.shouldUseThreeWebGpuSurfaceBufferHandoffBridge
              )
            );
            let nativeMarchingCubesSurfaceDrawReady = false;
            if (
              nativeDescriptor
              && nativeSurfaceRecord
              && !shouldAttemptNativeMarchingCubesRenderFieldExtraction
            ) {
              localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionSchema =
                'peercompute.ulg.sph-native-marching-cubes-extraction.v0';
              localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionAllowed =
                localState.nativeSurfaceExtractionDeferralPolicy.nativeSurfaceExtractionEffectiveAllowed;
              localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionAllowedByCaller =
                localState.nativeSurfaceExtractionAllowed;
              localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionDeferralPolicy =
                localState.nativeSurfaceExtractionDeferralPolicy;
              localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionStatus =
                'native-marching-cubes-render-field-extraction-skipped';
              localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionReason =
                localState.nativeSurfaceExtractionDeferralPolicy.previousNativeSurfaceVisible
                  ? 'native marching-cubes extraction deferred while a runtime-admitted native presentation remains bound'
                  : localState.nativeSurfaceExtractionAllowed === false
                  ? 'native marching-cubes extraction deferred while resident MLS-MPM continuation work is expected'
                  : localState.requestedThreeWebGpuSurfaceBufferCapability?.reason
                || 'Three WebGPU surface-buffer presentation is not runtime validated; retaining render-field buffers for an engine direct consumer without invoking native marching cubes';
              ctx.markSphResidentRenderProgress('native-marching-cubes-render-field-extraction-skipped', {
                stage: 'native-marching-cubes',
                surfaceIndex: nativeDescriptor.surfaceIndex,
                surfaceKey: nativeDescriptor.surfaceKey,
                nativeSurfaceExtractionAllowed:
                  localState.nativeSurfaceExtractionDeferralPolicy.nativeSurfaceExtractionEffectiveAllowed,
                nativeSurfaceExtractionAllowedByCaller: localState.nativeSurfaceExtractionAllowed,
                nativeSurfaceExtractionDeferralPolicyStatus:
                  localState.nativeSurfaceExtractionDeferralPolicy.status,
                reason: localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionReason
              });
            }
            if (shouldAttemptNativeMarchingCubesRenderFieldExtraction) {
              let stagedNativeSurfaceDrawArtifact = null;
              let stagedAdditionalSurfacePlan = null;
              let stagedAdditionalUnattachedEntries = [];
              let nativeSurfaceExtractionSubmissionBatch =
                localState.shouldUseNativeWebGpuSurfaceConsumerBridge
                  ? {
                      commandEncoder: localState.resolvedDeviceResult.device.createCommandEncoder({
                        label: 'ulg-native-surface-composite-extraction-1'
                      }),
                      retirements: [],
                      submitted: false,
                      pendingSurfaceCount: 0,
                      submittedSurfaceCount: 0,
                      submitCount: 0
                    }
                  : null;
              const nativeSurfaceTemperatureSubmissionBatch = {
                entries: [],
                commandEncoder:
                  nativeSurfaceExtractionSubmissionBatch?.commandEncoder ?? null
              };
              const resetNativeSurfaceExtractionSubmissionBatch = () => {
                if (!nativeSurfaceExtractionSubmissionBatch) return;
                nativeSurfaceExtractionSubmissionBatch.commandEncoder =
                  localState.resolvedDeviceResult.device.createCommandEncoder({
                    label:
                      `ulg-native-surface-composite-extraction-${nativeSurfaceExtractionSubmissionBatch.submitCount + 1}`
                  });
                nativeSurfaceExtractionSubmissionBatch.retirements = [];
                nativeSurfaceExtractionSubmissionBatch.submitted = false;
                nativeSurfaceExtractionSubmissionBatch.pendingSurfaceCount = 0;
                nativeSurfaceTemperatureSubmissionBatch.entries = [];
                nativeSurfaceTemperatureSubmissionBatch.commandEncoder =
                  nativeSurfaceExtractionSubmissionBatch.commandEncoder;
              };
              const submitNativeSurfaceExtractionSlice = async ({
                yieldForPresentation = false,
                final = false
              } = {}) => {
                const pendingSurfaceCount = Math.max(
                  0,
                  Math.round(Number(
                    nativeSurfaceExtractionSubmissionBatch?.pendingSurfaceCount
                  ) || 0)
                );
                const temperatureEntries =
                  nativeSurfaceTemperatureSubmissionBatch.entries;
                if (
                  pendingSurfaceCount === 0
                  && temperatureEntries.length === 0
                ) {
                  return false;
                }
                const commandBuffers = [];
                if (nativeSurfaceExtractionSubmissionBatch) {
                  commandBuffers.push(
                    nativeSurfaceExtractionSubmissionBatch.commandEncoder.finish()
                  );
                }
                commandBuffers.push(
                  ...temperatureEntries.map(
                    ({ commandBuffer }) => commandBuffer
                  ).filter(Boolean)
                );
                localState.resolvedDeviceResult.device.queue.submit(commandBuffers);
                if (nativeSurfaceExtractionSubmissionBatch) {
                  nativeSurfaceExtractionSubmissionBatch.submitted = true;
                  nativeSurfaceExtractionSubmissionBatch.submitCount += 1;
                  nativeSurfaceExtractionSubmissionBatch.submittedSurfaceCount +=
                    pendingSurfaceCount;
                  for (const retire of
                    nativeSurfaceExtractionSubmissionBatch.retirements) {
                    retire();
                  }
                  nativeSurfaceExtractionSubmissionBatch.retirements = [];
                }
                for (const { temperatureRows } of temperatureEntries) {
                  temperatureRows.integrationSubmitStatus =
                    'native-surface-temperature-paced-command-submitted';
                }
                if (nativeSurfaceExtractionSubmissionBatch) {
                  nativeSurfaceExtractionSubmissionBatch.pendingSurfaceCount = 0;
                }
                nativeSurfaceTemperatureSubmissionBatch.entries = [];
                ctx.markSphResidentRenderProgress(
                  'native-marching-cubes-extraction-slice-submitted',
                  {
                    stage: 'native-marching-cubes',
                    pendingSurfaceCount,
                    submittedSurfaceCount:
                      nativeSurfaceExtractionSubmissionBatch
                        ?.submittedSurfaceCount ?? pendingSurfaceCount,
                    submitCount:
                      nativeSurfaceExtractionSubmissionBatch?.submitCount ?? 1,
                    yieldForPresentation: Boolean(yieldForPresentation),
                    final: Boolean(final)
                  }
                );
                if (yieldForPresentation) {
                  if (
                    typeof localState.resolvedDeviceResult.device.queue
                      .onSubmittedWorkDone === 'function'
                  ) {
                    await localState.resolvedDeviceResult.device.queue.onSubmittedWorkDone();
                  }
                  localState.throwIfResidentRenderRefreshStale();
                  if (typeof globalThis.requestAnimationFrame === 'function') {
                    await new Promise((resolve) => {
                      globalThis.requestAnimationFrame(() => resolve());
                    });
                  }
                  localState.throwIfResidentRenderRefreshStale();
                }
                if (!final && nativeSurfaceExtractionSubmissionBatch) {
                  resetNativeSurfaceExtractionSubmissionBatch();
                }
                return true;
              };
              try {
                ctx.markSphResidentRenderProgress('native-marching-cubes-render-field-extraction-started', {
                  stage: 'native-marching-cubes',
                  surfaceIndex: nativeDescriptor.surfaceIndex,
                  surfaceKey: nativeDescriptor.surfaceKey,
                  dims: nativeDescriptor.dims,
                  scalarLayoutName: nativeDescriptor.scalarLayoutName,
                  isovalue: nativeDescriptor.isovalue,
                  surfaceExtractionIsovalueSource:
                    nativeDescriptor.surfaceExtractionIsovalueSource ?? null,
                  surfaceExtractionPolicyStatus: nativeDescriptor.surfaceExtractionPolicyStatus ?? null,
                  surfaceExtractionPolicyApplied:
                    nativeDescriptor.surfaceExtractionPolicyApplied ?? null,
                  surfaceExtractionPolicyApplicationStatus:
                    nativeDescriptor.surfaceExtractionPolicyApplicationStatus ?? null,
                  surfaceExtractionPolicyRole: nativeDescriptor.surfaceExtractionPolicyRole ?? null,
                  surfaceExtractionPolicyIsovaluePolicy:
                    nativeDescriptor.surfaceExtractionPolicyIsovaluePolicy ?? null
                });
                const nativeExtraction = await ctx.extractNativeMarchingCubesSurfaceForRenderFieldDescriptor({
                  device: localState.resolvedDeviceResult.device,
                  descriptor: nativeDescriptor,
                  commandEncoder:
                    nativeSurfaceExtractionSubmissionBatch?.commandEncoder ?? null,
                  isovalue: nativeDescriptor.isovalue,
                  vertexRowsBudget: localState.nativeMarchingCubesVertexRowsBudget,
                  materialPayload: {
                    material: nativeSurfaceRecord.material ?? null,
                    phase: nativeSurfaceRecord.phase ?? null,
                    renderKey: nativeSurfaceRecord.renderKey ?? null,
                    surfaceKey: nativeSurfaceRecord.surfaceKey ?? null
                  },
                  pbrPayload: nativeSurfaceRecord.opticalState || null
                });
                const extensionExecution = nativeExtraction.extensionExecution;
                const primaryExtractionRetirement = extensionExecution
                  ?.extensionExecution?.result?.retireTemporaryResourcesAfterSubmit;
                if (
                  nativeSurfaceExtractionSubmissionBatch
                  && typeof primaryExtractionRetirement === 'function'
                ) {
                  nativeSurfaceExtractionSubmissionBatch.retirements.push(
                    primaryExtractionRetirement
                  );
                }
                if (!localState.renderRefreshPublicationIsCurrent()) {
                  ctx.releaseUncommittedNativeSurfaceResources({
                    device: localState.resolvedDeviceResult.device,
                    extensionSurfaceResult:
                      extensionExecution?.extensionExecution?.result ?? null,
                    reason: 'stale-native-marching-cubes-primary-extraction'
                  });
                  throw localState.staleResidentRenderRefreshError();
                }
                if (extensionExecution?.extensionExecution?.ok === true) {
                  let nativeSurfaceTemperatureRows = null;
                  const nativeSurfaceDraw = await ctx.refreshSphResidentSurfaceDrawFromExtension({
                    extensionExecution,
                    schroederSpatialSourceFamily:
                      nativeDescriptor.schroederSpatialSourceFamily ?? null,
                    device: localState.resolvedDeviceResult.device,
                    surfaceIndex: nativeSurfaceRecord.index ?? nativeDescriptor.surfaceIndex,
                    materialId: nativeSurfaceRecord.materialId ?? 0,
                    phaseId: nativeSurfaceRecord.phaseId ?? 0,
                    opticalStateId: nativeSurfaceRecord.opticalStateId ?? 0,
                    material: nativeSurfaceRecord.material ?? null,
                    phase: nativeSurfaceRecord.phase ?? null,
                    renderKey: nativeSurfaceRecord.renderKey ?? null,
                    surfaceKey: nativeSurfaceRecord.surfaceKey ?? nativeDescriptor.surfaceKey ?? null,
                    density: nativeSurfaceRecord.strength ?? 0,
                    isolation: nativeDescriptor.isovalue ?? nativeSurfaceRecord.isolation ?? null,
                    sourceVoxelLinearIndex: nativeDescriptor.fieldOffset ?? 0,
                    transparencyClassId: nativeSurfaceRecord.transparencyClassId ?? 0,
                    depthWriteFlag: nativeSurfaceRecord.depthWriteFlag ?? 1,
                    renderOrder: nativeSurfaceRecord.renderOrder ?? null,
                    positionTransform: nativeDescriptor.positionTransform ?? null,
                    positionTransformResolution: nativeDescriptor.dims?.[0] ?? nativeSurfaceRecord.resolution ?? null,
                    fieldPadding: nativeDescriptor.fieldPadding ?? localState.renderFieldExecution.fieldPadding ?? null,
                    refEdgeM: nativeDescriptor.refEdgeM ?? localState.renderFieldExecution.refEdgeM ?? null,
                    positionGridBias: nativeDescriptor.positionTransformGridBias ?? -0.5,
                    positionClampMinM: [0, 0, 0],
                    positionClampMaxM: [...ctx.dims],
                    readbackMode: ctx.RESIDENT_NO_FULL_READBACK_MODE,
                    rendererOwnedDevice: Boolean(localState.resolvedDeviceResult.rendererOwnedDevice),
                    renderBridgeMode: localState.shouldUseNativeWebGpuSurfaceConsumerBridge
                      ? ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
                      : (localState.shouldUseThreeWebGpuSurfaceBufferBridge
                        ? ctx.SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE
                        : ctx.SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE),
                    materialProperties: localState.materialProperties,
                    waitForQueueCompletion: !localState.shouldUseNativeWebGpuSurfaceConsumerBridge,
                    emissiveTemperatureK: nativeSurfaceRecord.emissiveTemperatureK ?? 0,
                    nativeSurfaceTemperatureRows,
                    nativeSurfaceTemperatureCommandBufferBatch:
                      nativeSurfaceTemperatureSubmissionBatch,
                    schroederSpatialSourceDescriptor: nativeDescriptor,
                    deferSceneCommit:
                      localState.shouldUseNativeWebGpuSurfaceConsumerBridge,
                    publicationGuard: localState.renderRefreshPublicationIsCurrent
                  });
                  localState.throwIfResidentRenderRefreshStale();
                  const stagedPrimarySurfaceCandidate =
                    localState.shouldUseNativeWebGpuSurfaceConsumerBridge
                      ? ctx.stagedSphResidentSurfaceDrawCandidate(nativeSurfaceDraw)
                      : null;
                  stagedNativeSurfaceDrawArtifact =
                    localState.shouldUseNativeWebGpuSurfaceConsumerBridge
                      ? nativeSurfaceDraw
                      : null;
                  if (
                    localState.shouldUseNativeWebGpuSurfaceConsumerBridge
                    && !stagedPrimarySurfaceCandidate
                  ) {
                    throw new TypeError(
                      nativeSurfaceDraw?.reason
                      || nativeSurfaceDraw?.candidateStatus
                      || 'native primary surface must remain staged until the complete composite is ready'
                    );
                  }
                  if (nativeSurfaceExtractionSubmissionBatch) {
                    nativeSurfaceExtractionSubmissionBatch.pendingSurfaceCount += 1;
                  }
                  localState.nextResidentSurfaceDraw = Object.assign(nativeSurfaceDraw, {
                    sourceRenderFieldSchema: localState.renderFieldExecution.schema,
                    sourceRenderFieldBackend: localState.renderFieldExecution.backend ?? null,
                    renderFieldBufferMode: 'native-marching-cubes-buffer-volume-extracted',
                    renderFieldRowsBufferRetained: false,
                    renderFieldRowsBufferByteLength: 0,
                    renderFieldRowsBufferBorrowed: Boolean(localState.renderFieldExecution.fieldRowsBufferBorrowed),
                    renderFieldRowsBufferReused: Boolean(localState.renderFieldExecution.fieldRowsBufferReused),
                    renderFieldRowsBufferPoolStatus:
                      localState.renderFieldExecution.renderFieldRowsBufferPoolStatus ?? null,
                    renderFieldRowsBufferPoolReason:
                      localState.renderFieldExecution.renderFieldRowsBufferPoolReason ?? null,
                    renderFieldRowsBufferPoolReused:
                      Boolean(localState.renderFieldExecution.renderFieldRowsBufferPoolReused),
                    renderFieldRowsBufferPoolByteLength:
                      localState.renderFieldExecution.renderFieldRowsBufferPoolByteLength ?? 0,
                    renderFieldRowsBufferPoolSummary:
                      localState.renderFieldExecution.renderFieldRowsBufferPoolSummary ?? null,
                    renderFieldSurfaceBufferRetained: false,
                    renderFieldSurfaceBufferByteLength: 0,
                    renderFieldBufferVolumeDescriptorSchema: renderFieldBufferVolumeDescriptorSummary.schema,
                    renderFieldBufferVolumeDescriptorStatus: renderFieldBufferVolumeDescriptorSummary.status,
                    renderFieldBufferVolumeDescriptorCount: renderFieldBufferVolumeDescriptorSummary.descriptorCount,
                    renderFieldBufferVolumeDescriptorReadyCount: renderFieldBufferVolumeDescriptorSummary.readyCount,
                    renderFieldBufferVolumeDescriptorBlockedCount: renderFieldBufferVolumeDescriptorSummary.blockedCount,
                    renderFieldBufferVolumeDescriptorNativeConsumerKind:
                      renderFieldBufferVolumeDescriptorSummary.nativeConsumerKind,
                    renderFieldBufferVolumeDescriptorNativeRequiredAdapter:
                      renderFieldBufferVolumeDescriptorSummary.nativeRequiredAdapter,
                    renderFieldBufferVolumeDescriptors: renderFieldBufferVolumeDescriptorSummary.descriptors,
                    nativeMarchingCubesExtractionAllowed:
                      localState.nativeSurfaceExtractionDeferralPolicy.nativeSurfaceExtractionEffectiveAllowed,
                    nativeMarchingCubesExtractionAllowedByCaller: localState.nativeSurfaceExtractionAllowed,
                    nativeMarchingCubesExtractionDeferralPolicy:
                      localState.nativeSurfaceExtractionDeferralPolicy,
                    nativeMarchingCubesExtractionSchema: nativeExtraction.schema,
                    nativeMarchingCubesExtractionStatus: nativeExtraction.status,
                    nativeMarchingCubesExtractionElapsedMs: nativeExtraction.elapsedMs ?? null,
                    nativeMarchingCubesExtensionExecutionElapsedMs:
                      nativeExtraction.extensionExecutionElapsedMs ?? null,
                    nativeMarchingCubesTotalElapsedMs: ctx.finiteNumberOrNull(nativeExtraction.elapsedMs)
                      != null && ctx.finiteNumberOrNull(nativeSurfaceDraw.extensionSurfaceRefreshElapsedMs) != null
                      ? ctx.finiteNumberOrNull(nativeExtraction.elapsedMs)
                        + ctx.finiteNumberOrNull(nativeSurfaceDraw.extensionSurfaceRefreshElapsedMs)
                      : null,
                    nativeMarchingCubesVolumeSchema: nativeExtraction.volumeSchema,
                    nativeMarchingCubesVolumeSourceType: nativeExtraction.volumeSourceType,
                    nativeMarchingCubesVolumeScalarLayoutName: nativeExtraction.volumeScalarLayoutName,
                    nativeMarchingCubesExtractionIsovalue: nativeExtraction.isovalue ?? null,
                    nativeMarchingCubesSurfaceExtractionIsovalueSource:
                      nativeExtraction.surfaceExtractionIsovalueSource ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyStatus:
                      nativeExtraction.surfaceExtractionPolicyStatus ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyApplied:
                      nativeExtraction.surfaceExtractionPolicyApplied ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyApplicationStatus:
                      nativeExtraction.surfaceExtractionPolicyApplicationStatus ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyApplicationReason:
                      nativeExtraction.surfaceExtractionPolicyApplicationReason ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyRequestedIsovalue:
                      nativeExtraction.surfaceExtractionPolicyRequestedIsovalue ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyRendererAuthority:
                      nativeExtraction.surfaceExtractionPolicyRendererAuthority ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyStrictSourceOfTruth:
                      nativeExtraction.surfaceExtractionPolicyStrictSourceOfTruth ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyRole:
                      nativeExtraction.surfaceExtractionPolicyRole ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyMaterial:
                      nativeExtraction.surfaceExtractionPolicyMaterial ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyPhase:
                      nativeExtraction.surfaceExtractionPolicyPhase ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyIsovaluePolicy:
                      nativeExtraction.surfaceExtractionPolicyIsovaluePolicy ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicySmoothingRadiusM:
                      nativeExtraction.surfaceExtractionPolicySmoothingRadiusM ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyVoxelSizeM:
                      nativeExtraction.surfaceExtractionPolicyVoxelSizeM ?? null,
                    nativeMarchingCubesSurfaceExtractionPolicyNormalScaleM:
                      nativeExtraction.surfaceExtractionPolicyNormalScaleM ?? null,
                    nativeMarchingCubesAdapterCacheStatus: nativeExtraction.adapterCacheStatus ?? null,
                    nativeMarchingCubesAdapterCacheReason: nativeExtraction.adapterCacheReason ?? null,
                    nativeMarchingCubesAdapterCacheHit: Boolean(nativeExtraction.adapterCacheHit),
                    nativeMarchingCubesAdapterCacheEntryCount: nativeExtraction.adapterCacheEntryCount ?? null,
                    nativeMarchingCubesAdapterCacheHitCount: nativeExtraction.adapterCacheHitCount ?? null,
                    nativeMarchingCubesAdapterCacheMissCount: nativeExtraction.adapterCacheMissCount ?? null,
                    nativeMarchingCubesAdapterCacheReleaseCount: nativeExtraction.adapterCacheReleaseCount ?? null,
                    nativeMarchingCubesAdapterCacheSummary: nativeExtraction.adapterCacheSummary ?? null
                  });
                  nativeMarchingCubesSurfaceDrawReady =
                    !localState.shouldUseNativeWebGpuSurfaceConsumerBridge;
                  // Extract every other ok descriptor (steam, ice, iron, any
                  // second material/phase) BEFORE the render-field buffers
                  // are destroyed, and attach each as its own draw with its
                  // own material/phase/optical ids so per-material PBR
                  // records resolve in the shared surface shader.
                  if (localState.shouldUseNativeWebGpuSurfaceConsumerBridge) {
                    const additionalGeneration = ctx.nextAdditionalNativeSurfaceGeneration();
                    const additionalDescriptors = renderFieldBufferVolumeDescriptors
                      .filter((additionalDescriptor) =>
                        additionalDescriptor !== nativeDescriptor);
                    await submitNativeSurfaceExtractionSlice({
                      yieldForPresentation: additionalDescriptors.length > 0,
                      final: additionalDescriptors.length === 0
                    });
                    const additionalEntries = [];
                    stagedAdditionalUnattachedEntries = additionalEntries;
                    for (const [additionalDescriptorIndex, additionalDescriptor]
                      of additionalDescriptors.entries()) {
                      const additionalRecord =
                        localState.renderFieldExecution?.surfaceTable?.metadata?.[additionalDescriptor.surfaceIndex];
                      if (!additionalRecord) continue;
                      let additionalTranslation = null;
                      let additionalSurfaceResult = null;
                      let additionalTemperatureRows = null;
                      try {
                        const additionalExtraction =
                          await ctx.extractNativeMarchingCubesSurfaceForRenderFieldDescriptor({
                            device: localState.resolvedDeviceResult.device,
                            descriptor: additionalDescriptor,
                            commandEncoder:
                              nativeSurfaceExtractionSubmissionBatch?.commandEncoder
                              ?? null,
                            isovalue: additionalDescriptor.isovalue,
                            vertexRowsBudget: localState.nativeMarchingCubesVertexRowsBudget,
                            materialPayload: {
                              material: additionalRecord.material ?? null,
                              phase: additionalRecord.phase ?? null,
                              renderKey: additionalRecord.renderKey ?? null,
                              surfaceKey: additionalRecord.surfaceKey ?? null
                            },
                            pbrPayload: additionalRecord.opticalState || null
                          });
                        const additionalWrapped = additionalExtraction?.extensionExecution;
                        const additionalExtractionRetirement = additionalWrapped
                          ?.extensionExecution?.result
                          ?.retireTemporaryResourcesAfterSubmit;
                        if (
                          nativeSurfaceExtractionSubmissionBatch
                          && typeof additionalExtractionRetirement === 'function'
                        ) {
                          nativeSurfaceExtractionSubmissionBatch.retirements.push(
                            additionalExtractionRetirement
                          );
                        }
                        additionalSurfaceResult = additionalWrapped?.extensionExecution?.result ?? null;
                        localState.throwIfResidentRenderRefreshStale();
                        if (additionalWrapped?.extensionExecution?.ok !== true) {
                          ctx.releaseUncommittedNativeSurfaceResources({
                            device: localState.resolvedDeviceResult.device,
                            extensionSurfaceResult: additionalSurfaceResult,
                            reason: 'additional-native-surface-extraction-not-ready'
                          });
                          continue;
                        }
                        const additionalSourceFamily =
                          additionalDescriptor.schroederSpatialSourceFamily
                          ?? null;
                        additionalTranslation = await ctx.buildWebGpuMarchingCubesExtensionSurfaceRowsWebGpu({
                            device: localState.resolvedDeviceResult.device,
                            extensionExecution: additionalWrapped.extensionExecution,
                            schroederSpatialSourceFamily: additionalSourceFamily,
                            surfaceIndex: additionalRecord.index ?? additionalDescriptor.surfaceIndex,
                            materialId: additionalRecord.materialId ?? 0,
                            phaseId: additionalRecord.phaseId ?? 0,
                            opticalStateId: additionalRecord.opticalStateId ?? 0,
                            material: additionalRecord.material ?? null,
                            phase: additionalRecord.phase ?? null,
                            renderKey: additionalRecord.renderKey ?? null,
                            surfaceKey: additionalRecord.surfaceKey
                              ?? additionalDescriptor.surfaceKey
                              ?? null,
                            density: additionalRecord.strength ?? 0,
                            isolation: additionalDescriptor.isovalue
                              ?? additionalRecord.isolation
                              ?? null,
                            sourceVoxelLinearIndex: additionalDescriptor.fieldOffset ?? 0,
                            transparencyClassId: additionalRecord.transparencyClassId ?? 0,
                            depthWriteFlag: additionalRecord.depthWriteFlag ?? 1,
                            renderOrder: additionalRecord.renderOrder ?? null,
                            positionTransform: additionalDescriptor.positionTransform ?? null,
                            positionTransformResolution:
                              additionalDescriptor.dims?.[0] ?? additionalRecord.resolution ?? null,
                            fieldPadding: additionalDescriptor.fieldPadding
                              ?? localState.renderFieldExecution.fieldPadding
                              ?? null,
                            refEdgeM: additionalDescriptor.refEdgeM
                              ?? localState.renderFieldExecution.refEdgeM
                              ?? null,
                            positionGridBias: additionalDescriptor.positionTransformGridBias ?? -0.5,
                            positionClampMinM: additionalSourceFamily
                              ? null
                              : [0, 0, 0],
                            positionClampMaxM: additionalSourceFamily
                              ? null
                              : [...ctx.dims],
                            readbackMode: ctx.RESIDENT_NO_FULL_READBACK_MODE,
                            compactSummaryReadback: false,
                            translateVertexRows: false,
                            allowExtensionDrawIndirectBuffer: true,
                            retainVertexRowsBuffer: true,
                            retainDrawRowsBuffer: true,
                            retainDrawIndirectRowsBuffer: true,
                            waitForQueueCompletion: false
                          });
                        localState.throwIfResidentRenderRefreshStale();
                        if (additionalSourceFamily) {
                          ctx.admitSchroederNativeSurfaceTranslation({
                            device: localState.resolvedDeviceResult.device,
                            translation: additionalTranslation,
                            sourceFamily: additionalSourceFamily,
                            descriptor: additionalDescriptor,
                            rawExecution: additionalWrapped.extensionExecution
                          });
                        }
                        additionalTemperatureRows =
                          ctx.encodeAndSubmitNativeSurfaceTemperatureRows({
                            device: localState.resolvedDeviceResult.device,
                            extensionExecution: additionalWrapped,
                            descriptor: additionalDescriptor,
                            translation: additionalTranslation,
                            commandBufferBatch:
                              nativeSurfaceTemperatureSubmissionBatch,
                            label:
                              `ulg-native-surface-temperature-${additionalDescriptor.surfaceIndex}`
                          });
                        ctx.attachNativeSurfaceTemperatureRowsToTranslation(
                          additionalTranslation,
                          additionalTemperatureRows,
                          {
                            additionalSubmitCount:
                              additionalTemperatureRows.integrationSubmitCount ?? 1
                          }
                        );
                        if (!additionalTranslation?.surfaceDraw) {
                          ctx.releaseUncommittedNativeSurfaceResources({
                            device: localState.resolvedDeviceResult.device,
                            translation: additionalTranslation,
                            nativeSurfaceTemperatureRows: additionalTemperatureRows,
                            extensionSurfaceResult: additionalSurfaceResult,
                            reason: 'additional-native-surface-translation-not-ready'
                          });
                          continue;
                        }
                        additionalTranslation.surfaceDraw.emissiveTemperatureK =
                          Math.max(0, Number(additionalRecord.emissiveTemperatureK) || 0);
                        additionalEntries.push({
                          translation: additionalTranslation,
                          extensionSurfaceResult: additionalSurfaceResult,
                          surfaceKey: additionalRecord.surfaceKey
                            ?? additionalDescriptor.surfaceKey
                            ?? null,
                          surfaceIndex: additionalDescriptor.surfaceIndex,
                          renderOrder: additionalRecord.renderOrder ?? 0,
                          transparencyClassId: additionalRecord.transparencyClassId ?? 0,
                          depthWriteFlag: additionalRecord.depthWriteFlag ?? 1
                        });
                        if (nativeSurfaceExtractionSubmissionBatch) {
                          nativeSurfaceExtractionSubmissionBatch.pendingSurfaceCount += 1;
                        }
                        await submitNativeSurfaceExtractionSlice({
                          yieldForPresentation:
                            additionalDescriptorIndex
                              < additionalDescriptors.length - 1,
                          final:
                            additionalDescriptorIndex
                              === additionalDescriptors.length - 1
                        });
                      } catch (additionalError) {
                        if (additionalTemperatureRows) {
                          nativeSurfaceTemperatureSubmissionBatch.entries =
                            nativeSurfaceTemperatureSubmissionBatch.entries.filter(
                              ({ temperatureRows }) => (
                                temperatureRows !== additionalTemperatureRows
                              )
                            );
                        }
                        ctx.releaseUncommittedNativeSurfaceResources({
                          device: localState.resolvedDeviceResult.device,
                          translation: additionalTranslation,
                          nativeSurfaceTemperatureRows: additionalTemperatureRows,
                          extensionSurfaceResult: additionalSurfaceResult,
                          reason: 'additional-native-surface-extraction-error'
                        });
                        if (
                          additionalError?.code === 'ERR_RESIDENT_RENDER_REFRESH_STALE'
                          || !localState.renderRefreshPublicationIsCurrent()
                        ) {
                          throw additionalError?.code === 'ERR_RESIDENT_RENDER_REFRESH_STALE'
                            ? additionalError
                            : localState.staleResidentRenderRefreshError();
                        }
                        ctx.markSphResidentRenderProgress('additional-native-surface-extraction-failed', {
                          stage: 'native-marching-cubes',
                          surfaceIndex: additionalDescriptor.surfaceIndex,
                          surfaceKey: additionalDescriptor.surfaceKey ?? null,
                          reason: String(additionalError?.message || additionalError).slice(0, 200)
                        });
                        if (nativeSurfaceExtractionSubmissionBatch) {
                          throw additionalError;
                        }
                      }
                    }
                    await submitNativeSurfaceExtractionSlice({ final: true });
                    stagedAdditionalSurfacePlan = ctx.attachAdditionalNativeSurfaceDraws({
                      device: localState.resolvedDeviceResult.device,
                      bridge:
                        stagedPrimarySurfaceCandidate.renderBridgeCandidate,
                      entries: additionalEntries,
                      generation: additionalGeneration,
                      expectedCount: additionalDescriptors.length,
                      stageOnly: true
                    });
                    // The staged plan owns every entry after attachment. Before
                    // this point an aborted descriptor loop must release the
                    // already-pushed translations itself.
                    stagedAdditionalUnattachedEntries = [];
                    if (stagedAdditionalSurfacePlan.complete !== true) {
                      ctx.discardStagedSphResidentSurfaceDrawCandidate(
                        nativeSurfaceDraw,
                        stagedAdditionalSurfacePlan,
                        'incomplete-native-surface-composite-retained-previous'
                      );
                      throw new TypeError(
                        stagedAdditionalSurfacePlan.reason
                        || 'native surface composite is incomplete'
                      );
                    }
                    const stagedAdditionalDraws =
                      stagedAdditionalSurfacePlan.draws;
                    localState.nextResidentSurfaceDraw.additionalNativeSurfaceDrawCount =
                      stagedAdditionalDraws.length;
                    ctx.markSphResidentRenderProgress('additional-native-surface-draws-staged', {
                      stage: 'native-marching-cubes',
                      surfaceCount: stagedAdditionalDraws.length,
                      requestedCount: additionalDescriptors.length
                    });
                    // Retire the borrowed render-field source and publish all
                    // diagnostics before the presentation point of no return.
                    // The compact translations above own everything consumed
                    // by the native renderer after this point.
                    localState.renderFieldExecution?.releaseRenderFieldBufferLeases?.({
                      status: 'released-after-native-marching-cubes-buffer-volume-extraction'
                    });
                    localState.renderFieldExecution?.destroyRenderFieldBuffers?.({
                      releaseLeases: true,
                      reason: 'native-marching-cubes-buffer-volume-extraction-complete'
                    });
                    ctx.markSphResidentRenderProgress('native-marching-cubes-render-field-extraction-complete', {
                      stage: 'native-marching-cubes',
                      surfaceIndex: nativeDescriptor.surfaceIndex,
                      status: nativeSurfaceDraw.status,
                      sourceVertexRowCount: nativeSurfaceDraw.sourceVertexRowCount ?? null,
                      compactedVertexRowsBufferRetained: nativeSurfaceDraw.compactedVertexRowsBufferRetained,
                      drawRowsBufferRetained: nativeSurfaceDraw.drawRowsBufferRetained,
                      drawIndirectRowsBufferRetained: nativeSurfaceDraw.drawIndirectRowsBufferRetained,
                      extractionElapsedMs: nativeExtraction.elapsedMs ?? null,
                      translationElapsedMs: nativeSurfaceDraw.extensionSurfaceTranslationElapsedMs ?? null,
                      surfaceDrawRefreshElapsedMs: nativeSurfaceDraw.extensionSurfaceRefreshElapsedMs ?? null
                    });
                    // Foreground validation is candidate-local and may wait on
                    // a GPU map. Transfer candidate ownership to the bounded
                    // latest-wins scheduler, retain the prior presentation, and
                    // let the refresh return after extraction instead of
                    // blocking physics continuation on that map.
                    const candidateValidationRequest =
                      ctx.scheduleStagedSphResidentSurfaceDrawCandidateValidation({
                        residentDraw: nativeSurfaceDraw,
                        additionalPlan: stagedAdditionalSurfacePlan,
                        residentRenderSource: localState.residentRenderSource,
                        explicitMainThreadSurfaceDrawBridgeRequested: localState.explicitMainThreadSurfaceDrawBridgeRequested,
                        lineage: {
                          residentSteps: localState.residentSteps,
                          workerLaneNativeSurfacePresentationSource:
                            localState.admittedWorkerLaneNativeSurfaceSource,
                          finalStep: localState.finalStep,
                          residentExecutionGeneration:
                            ctx.mlsMpmResidentExecutionGeneration,
                          residentStepsSignature:
                            localState.residentSteps?.signature
                            ?? ctx.mlsMpmResidentStepsSignature,
                          residentStepSignature:
                            localState.finalStep?.signature
                            ?? ctx.mlsMpmResidentStepSignature,
                          nextSphParticleState: localState.nextSphParticleState,
                          nextMlsMpmParticleState: localState.nextMlsMpmParticleState,
                          nextSphUpload: localState.nextSphUpload,
                          nextMlsMpmUpload: localState.nextMlsMpmUpload
                        },
                        publicationGuard: localState.renderRefreshPublicationIsCurrent
                      });
                    localState.nativeMarchingCubesCandidateValidationRequest =
                      candidateValidationRequest;
                    localState.nativeMarchingCubesCandidateValidationPending = true;
                    stagedNativeSurfaceDrawArtifact = null;
                    stagedAdditionalSurfacePlan = null;
                    localState.nextResidentSurfaceDraw = ctx.residentSurfaceDrawUnavailable(
                      'native surface successor is validating while the last runtime-admitted presentation remains bound',
                      {
                        renderFieldExecution: localState.renderFieldExecution,
                        overlayPolicy: localState.surfaceOverlayPolicy
                      }
                    );
                    localState.nextResidentSurfaceDraw.nativeSurfaceCandidateValidationPending = true;
                    localState.nextResidentSurfaceDraw.nativeSurfaceCandidateValidationRequest = {
                      schema: candidateValidationRequest.schema,
                      status: candidateValidationRequest.status,
                      token: candidateValidationRequest.token,
                      lifecycleGeneration:
                        candidateValidationRequest.lifecycleGeneration,
                      candidateGeneration:
                        candidateValidationRequest.candidateGeneration
                    };
                    ctx.assignResidentSurfaceVisibleGpuConsumer(
                      localState.nextResidentSurfaceDraw,
                      candidateValidationRequest.scheduledItem.preparation
                        .record.visibleGpuConsumer
                    );
                    localState.nextResidentSurfaceDraw
                      .nativeSurfaceCandidateVisibleGpuConsumerStatus =
                        'candidate-input-ready-awaiting-presentation-admission';
                    candidateValidationRequest.scheduledItem.pendingSurfaceDraw =
                      localState.nextResidentSurfaceDraw;
                    candidateValidationRequest.scheduledItem.expectedPublishedSurfaceDraw =
                      localState.committedNativeSurfacePresentationAvailable
                        ? localState.previousResidentSurfaceDraw
                        : localState.nextResidentSurfaceDraw;
                    localState.nextResidentSurfaceDraw.temporalSwapPolicy =
                      ctx.SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY;
                    ctx.markSphResidentRenderProgress(
                      'native-surface-candidate-validation-enqueued',
                      {
                        stage: 'native-marching-cubes',
                        requestToken: candidateValidationRequest.token,
                        candidateGeneration:
                          candidateValidationRequest.candidateGeneration,
                        priorPresentationRetained:
                          localState.committedNativeSurfacePresentationAvailable
                      }
                    );
                  } else {
                    localState.renderFieldExecution?.releaseRenderFieldBufferLeases?.({
                      status: 'released-after-native-marching-cubes-buffer-volume-extraction'
                    });
                    localState.renderFieldExecution?.destroyRenderFieldBuffers?.({
                      releaseLeases: true,
                      reason: 'native-marching-cubes-buffer-volume-extraction-complete'
                    });
                    ctx.markSphResidentRenderProgress('native-marching-cubes-render-field-extraction-complete', {
                      stage: 'native-marching-cubes',
                      surfaceIndex: nativeDescriptor.surfaceIndex,
                      status: nativeSurfaceDraw.status,
                      sourceVertexRowCount: nativeSurfaceDraw.sourceVertexRowCount ?? null,
                      compactedVertexRowsBufferRetained: nativeSurfaceDraw.compactedVertexRowsBufferRetained,
                      drawRowsBufferRetained: nativeSurfaceDraw.drawRowsBufferRetained,
                      drawIndirectRowsBufferRetained: nativeSurfaceDraw.drawIndirectRowsBufferRetained,
                      extractionElapsedMs: nativeExtraction.elapsedMs ?? null,
                      translationElapsedMs: nativeSurfaceDraw.extensionSurfaceTranslationElapsedMs ?? null,
                      surfaceDrawRefreshElapsedMs: nativeSurfaceDraw.extensionSurfaceRefreshElapsedMs ?? null
                    });
                  }
                } else {
                  if (
                    nativeSurfaceExtractionSubmissionBatch
                    && nativeSurfaceExtractionSubmissionBatch.submitted !== true
                  ) {
                    for (const retire of
                      nativeSurfaceExtractionSubmissionBatch.retirements) {
                      try {
                        retire();
                      } catch {}
                    }
                    nativeSurfaceExtractionSubmissionBatch.retirements = [];
                  }
                  ctx.releaseUncommittedNativeSurfaceResources({
                    device: localState.resolvedDeviceResult.device,
                    extensionSurfaceResult: extensionExecution?.extensionExecution?.result ?? null,
                    reason: 'native-marching-cubes-primary-extraction-not-ready'
                  });
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionSchema = nativeExtraction.schema;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionAllowed =
                    localState.nativeSurfaceExtractionDeferralPolicy.nativeSurfaceExtractionEffectiveAllowed;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionAllowedByCaller =
                    localState.nativeSurfaceExtractionAllowed;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionDeferralPolicy =
                    localState.nativeSurfaceExtractionDeferralPolicy;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionStatus = nativeExtraction.status;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionReason =
                    nativeExtraction.reason || extensionExecution?.summary?.reason || null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionErrorName = nativeExtraction.errorName ?? null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionErrorStatus = nativeExtraction.errorStatus ?? null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionErrorStage = nativeExtraction.errorStage ?? null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionErrorStack = nativeExtraction.errorStack ?? null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesAdapterCacheStatus =
                    nativeExtraction.adapterCacheStatus ?? null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesAdapterCacheReason =
                    nativeExtraction.adapterCacheReason ?? null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesAdapterCacheHit =
                    Boolean(nativeExtraction.adapterCacheHit);
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesAdapterCacheEntryCount =
                    nativeExtraction.adapterCacheEntryCount ?? null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesAdapterCacheHitCount =
                    nativeExtraction.adapterCacheHitCount ?? null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesAdapterCacheMissCount =
                    nativeExtraction.adapterCacheMissCount ?? null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesAdapterCacheReleaseCount =
                    nativeExtraction.adapterCacheReleaseCount ?? null;
                  localState.nextResidentSurfaceDraw.nativeMarchingCubesAdapterCacheSummary =
                    nativeExtraction.adapterCacheSummary ?? null;
                  ctx.markSphResidentRenderProgress('native-marching-cubes-render-field-extraction-blocked', {
                    stage: 'native-marching-cubes',
                    surfaceIndex: nativeDescriptor.surfaceIndex,
                    status: nativeExtraction.status,
                    reason: localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionReason,
                    errorStage: localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionErrorStage
                  });
                }
              } catch (error) {
                if (
                  nativeSurfaceExtractionSubmissionBatch
                  && nativeSurfaceExtractionSubmissionBatch.submitted !== true
                ) {
                  for (const retire of
                    nativeSurfaceExtractionSubmissionBatch.retirements) {
                    try {
                      retire();
                    } catch {}
                  }
                  nativeSurfaceExtractionSubmissionBatch.retirements = [];
                }
                for (const entry of stagedAdditionalUnattachedEntries) {
                  ctx.releaseUncommittedNativeSurfaceResources({
                    device: localState.resolvedDeviceResult.device,
                    translation: entry?.translation ?? null,
                    extensionSurfaceResult:
                      entry?.extensionSurfaceResult ?? null,
                    reason: 'unattached-additional-native-surface-abort'
                  });
                }
                stagedAdditionalUnattachedEntries = [];
                if (stagedNativeSurfaceDrawArtifact) {
                  ctx.discardStagedSphResidentSurfaceDrawCandidate(
                    stagedNativeSurfaceDrawArtifact,
                    stagedAdditionalSurfacePlan,
                    'native-surface-composite-build-error-retained-previous'
                  );
                }
                for (const releaseRenderField of [
                  () => localState.renderFieldExecution?.releaseRenderFieldBufferLeases?.({
                    status: 'released-after-native-surface-composite-build-error'
                  }),
                  () => localState.renderFieldExecution?.destroyRenderFieldBuffers?.({
                    releaseLeases: true,
                    reason: 'native-surface-composite-build-error'
                  })
                ]) {
                  try {
                    releaseRenderField();
                  } catch (releaseError) {
                    if (localState.renderRefreshPublicationIsCurrent()) {
                      try {
                        ctx.markSphResidentRenderProgress('native-surface-render-field-release-error', {
                          stage: 'native-marching-cubes',
                          reason: releaseError instanceof Error
                            ? releaseError.message
                            : String(releaseError)
                        });
                      } catch {}
                    }
                  }
                }
                if (
                  error?.code === 'ERR_RESIDENT_RENDER_REFRESH_STALE'
                  || !localState.renderRefreshPublicationIsCurrent()
                ) {
                  throw error?.code === 'ERR_RESIDENT_RENDER_REFRESH_STALE'
                    ? error
                    : localState.staleResidentRenderRefreshError();
                }
                const nativeExtractionFailureReason =
                  error instanceof Error ? error.message : String(error);
                localState.nextResidentSurfaceDraw = ctx.residentSurfaceDrawUnavailable(
                  nativeExtractionFailureReason,
                  {
                    renderFieldExecution: localState.renderFieldExecution,
                    overlayPolicy: localState.surfaceOverlayPolicy
                  }
                );
                localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionAllowed =
                  localState.nativeSurfaceExtractionDeferralPolicy.nativeSurfaceExtractionEffectiveAllowed;
                localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionAllowedByCaller =
                  localState.nativeSurfaceExtractionAllowed;
                localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionDeferralPolicy =
                  localState.nativeSurfaceExtractionDeferralPolicy;
                localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionStatus =
                  'native-marching-cubes-render-field-extraction-error';
                localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionReason =
                  nativeExtractionFailureReason;
                ctx.markSphResidentRenderProgress('native-marching-cubes-render-field-extraction-error', {
                  stage: 'native-marching-cubes',
                  surfaceIndex: nativeDescriptor.surfaceIndex,
                  reason: localState.nextResidentSurfaceDraw.nativeMarchingCubesExtractionReason
                });
              }
            }
            if (
              !nativeMarchingCubesSurfaceDrawReady
              && !localState.nativeMarchingCubesCandidateValidationPending
            ) {
              localState.nextResidentSurfaceDraw.visibleRendererBridge = ctx.SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE;
              localState.nextResidentSurfaceDraw.visibleRenderSource = 'resident-render-field-buffers';
              localState.nextResidentSurfaceDraw.surfaceDrawReadback = false;
              localState.nextResidentSurfaceDraw.surfaceDrawSummaryReadback = false;
              localState.nextResidentSurfaceDraw.surfaceDrawSummarySkipped = true;
              localState.nextResidentSurfaceDraw.surfaceDrawSummaryReadbackByteLength = 0;
            }
            const gpuBufferHandoff = ctx.resolveResidentSurfaceBufferHandoff({
              surfaceDraw: localState.nextResidentSurfaceDraw,
              readbackMode: ctx.RESIDENT_NO_FULL_READBACK_MODE
            });
            const gpuBufferHandoffDefaultReason = gpuBufferHandoff.handoffKind === 'surface-draw-buffers'
              ? (localState.nextResidentSurfaceDraw.directCompactPositionDraw
                ? 'native marching-cubes extension produced retained compact position rows for the engine-owned direct consumer path'
                : 'native marching-cubes extension produced retained ULG surface buffers for the engine-owned direct consumer path')
              : 'retained render-field and surface buffers are ready for the engine-owned marching-cubes/direct-consumer path';
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffSchema = gpuBufferHandoff.schema;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffReady = gpuBufferHandoff.ready;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffStatus = gpuBufferHandoff.status;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffReason =
              gpuBufferHandoff.reason
              || gpuBufferHandoffDefaultReason;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffKind = gpuBufferHandoff.handoffKind;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffInputSchema =
              gpuBufferHandoff.directConsumerInputSchema;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffRequiresSurfaceExtraction =
              gpuBufferHandoff.requiresSurfaceExtraction;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffSurfaceExtractionInputKind =
              gpuBufferHandoff.surfaceExtractionInputKind;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffSurfaceExtractionInputLayout =
              gpuBufferHandoff.surfaceExtractionInputLayout;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffSurfaceExtractionConsumerKind =
              gpuBufferHandoff.surfaceExtractionConsumerKind;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffSurfaceExtractionRequiredAdapter =
              gpuBufferHandoff.surfaceExtractionRequiredAdapter;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffSurfaceExtractionBridgeStatus =
              gpuBufferHandoff.surfaceExtractionBridgeStatus;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffSurfaceExtractionBridgeReason =
              gpuBufferHandoff.surfaceExtractionBridgeReason;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffReadbackMode = ctx.RESIDENT_NO_FULL_READBACK_MODE;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffNoFullReadback = gpuBufferHandoff.noFullReadback;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffNoSummaryReadback = gpuBufferHandoff.noSummaryReadback;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffUpperBoundVertexCount =
              gpuBufferHandoff.upperBoundVertexCount;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffUpperBoundTriangleCount =
              gpuBufferHandoff.upperBoundTriangleCount;
            localState.nextResidentSurfaceDraw.surfaceDrawGpuBufferHandoffConservativeDrawRange =
              gpuBufferHandoff.conservativeDrawRange;
            const surfaceDrawRendererCapability = {
              status: localState.nextResidentSurfaceDraw.renderBridgeCapabilityStatus
                ?? localState.requestedThreeWebGpuSurfaceBufferCapability?.status
                ?? null,
              reason: localState.nextResidentSurfaceDraw.renderBridgeCapabilityReason
                ?? localState.requestedThreeWebGpuSurfaceBufferCapability?.reason
                ?? null,
              rendererBackend: localState.nextResidentSurfaceDraw.renderBridgeRendererBackend
                ?? localState.requestedThreeWebGpuSurfaceBufferCapability?.rendererBackend
                ?? ctx.scene.userData.sphRendererBackend
                ?? null,
              visibleNoReadbackSupported: Boolean(
                localState.nextResidentSurfaceDraw.renderBridgeVisibleNoReadbackSupported
                ?? localState.requestedThreeWebGpuSurfaceBufferCapability?.visibleNoReadbackSupported
              ),
              nativeSurfaceConsumerSupported: Boolean(
                localState.nextResidentSurfaceDraw.renderBridgeNativeWebGpuSurfaceConsumer
                ?? localState.requestedThreeWebGpuSurfaceBufferCapability?.nativeSurfaceConsumerSupported
              ),
              nativeSurfaceConsumerRuntimeValidated: Boolean(
                localState.nextResidentSurfaceDraw.renderBridgeNativeWebGpuSurfaceConsumerRuntimeValidated
                ?? localState.requestedThreeWebGpuSurfaceBufferCapability?.nativeSurfaceConsumerRuntimeValidated
              ),
                nativeSurfaceConsumerPixelValidationStatus:
                  localState.nextResidentSurfaceDraw.renderBridgeNativeWebGpuSurfaceConsumerPixelValidationStatus
                  ?? localState.requestedThreeWebGpuSurfaceBufferCapability?.nativeSurfaceConsumerPixelValidationStatus
                  ?? null,
              nativeSurfaceConsumerPixelValidationReason:
                localState.nextResidentSurfaceDraw.renderBridgePixelValidationReason
                ?? localState.requestedThreeWebGpuSurfaceBufferCapability?.nativeSurfaceConsumerPixelValidationReason
                ?? null
            };
            const visibleConsumerRendererCapability =
              localState.nextResidentSurfaceDraw.visibleRendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
                ? ctx.resolveSphNativeWebGpuSurfaceVisibleConsumerCapability({
                  bridge: ctx.sphResidentSurfaceDrawRenderBridge,
                  surfaceDraw: localState.nextResidentSurfaceDraw,
                  rendererCapability: surfaceDrawRendererCapability
                })
                : surfaceDrawRendererCapability;
            // A scheduler-owned placeholder deliberately exposes no candidate
            // GPU handles. Its candidate-local visible-consumer receipt was
            // copied above, however, and must remain available to describe the
            // exact import that is awaiting presentation admission. Replacing
            // it with the placeholder's unavailable handoff would erase that
            // safe readiness evidence while the candidate is still live.
            if (!localState.nativeMarchingCubesCandidateValidationPending) {
              const visibleGpuConsumer = ctx.resolveResidentSurfaceVisibleGpuConsumer({
                handoff: gpuBufferHandoff,
                rendererCapability: visibleConsumerRendererCapability,
                renderBridgeMode: localState.nextResidentSurfaceDraw.visibleRendererBridge,
                renderBridgeStatus: localState.nextResidentSurfaceDraw.renderBridgeStatus,
                pixelValidationStatus: localState.nextResidentSurfaceDraw.renderBridgePixelValidationStatus ?? 'not-run'
              });
              ctx.assignResidentSurfaceVisibleGpuConsumer(localState.nextResidentSurfaceDraw, visibleGpuConsumer);
            }
            if (
              !nativeMarchingCubesSurfaceDrawReady
              && !localState.nativeMarchingCubesCandidateValidationPending
            ) {
              localState.nextResidentSurfaceDraw.fullSurfaceDrawReadback = false;
              localState.nextResidentSurfaceDraw.renderBridgeSchema = 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0';
              localState.nextResidentSurfaceDraw.renderBridgeStatus = 'resident-render-field-buffers-retained-no-overlay';
              localState.nextResidentSurfaceDraw.renderBridgeReason =
                'engine direct-consumer integration will consume resident render-field buffers without overlay';
              localState.nextResidentSurfaceDraw.renderBridgeEngineIntegration =
                'engine-resident-render-field-buffer-handoff-no-overlay';
            }
          } else {
            localState.renderFieldExecution?.releaseRenderFieldBufferLeases?.({
              status: localState.renderFieldSurfaceSummarySkipped
                ? 'released-after-render-field-summary-skipped'
                : 'released-after-render-field-summary'
            });
            localState.renderFieldExecution?.destroyRenderFieldBuffers?.({
              releaseLeases: true,
              reason: localState.renderFieldSurfaceSummarySkipped
                ? 'render-field-summary-skipped-cleanup'
                : 'render-field-summary-only-cleanup'
            });
            localState.nextResidentSurfaceDraw = ctx.residentSurfaceDrawUnavailable(
              localState.renderFieldSurfaceSummarySkipped?.reason
                || 'resident render-field compact summary available; surface vertex overlay deferred',
              { renderFieldExecution: localState.renderFieldExecution, overlayPolicy: localState.surfaceOverlayPolicy }
            );
            localState.nextResidentSurfaceDraw.status = localState.renderFieldSurfaceSummarySkipped
              ? 'resident-surface-draw-summary-skipped'
              : 'resident-surface-draw-summary-only';
            localState.nextResidentSurfaceDraw.activeSurfaceCount = localState.renderFieldSurfaceSummary?.activeSurfaceCount ?? 0;
            localState.nextResidentSurfaceDraw.vertexCount = 0;
            localState.nextResidentSurfaceDraw.triangleCount = 0;
            localState.nextResidentSurfaceDraw.renderFieldBufferMode = localState.renderFieldSurfaceSummarySkipped
              ? 'released-after-render-field-summary-skipped'
              : 'released-after-render-field-summary';
            localState.nextResidentSurfaceDraw.visibleRendererBridge = localState.renderFieldSurfaceSummarySkipped
              ? 'summary-skipped-no-overlay'
              : 'summary-only-no-overlay';
            localState.nextResidentSurfaceDraw.visibleRenderSource = localState.renderFieldSurfaceSummarySkipped
              ? 'resident-render-field-summary-skipped'
              : 'resident-render-field-compact-summary';
            localState.nextResidentSurfaceDraw.surfaceDrawSummaryReadback = Boolean(
              localState.renderFieldSurfaceSummary?.renderFieldSurfaceSummaryReadback
            );
            localState.nextResidentSurfaceDraw.surfaceDrawSummarySkipped = Boolean(localState.renderFieldSurfaceSummarySkipped);
          }
        } else if (localState.shouldBuildRetainedSurfaceDrawDiagnostics) {
          const renderFieldTotalCells = Math.max(0, Math.round(Number(
            localState.renderFieldExecution?.totalFieldCells ?? localState.surfaceTable?.totalFieldCells
          ) || 0));
          const diagnosticOverBudget = Boolean(
            (localState.requestedSurfaceDrawDiagnosticMode === 'metadata' || localState.shouldUseRetainedSurfaceDrawBridge)
            && renderFieldTotalCells > localState.requestedSurfaceDrawDiagnosticMaxFieldCells
          );
          if (diagnosticOverBudget) {
            localState.renderFieldExecution?.releaseRenderFieldBufferLeases?.({
              status: 'released-after-surface-draw-diagnostic-budget-skip'
            });
            localState.renderFieldExecution?.destroyRenderFieldBuffers?.({
              releaseLeases: true,
              reason: 'surface-draw-diagnostic-field-cell-budget-skip'
            });
            localState.nextResidentSurfaceDraw = ctx.residentSurfaceDrawUnavailable(
              `surface draw diagnostic metadata skipped: render field has ${renderFieldTotalCells} cells, over budget ${localState.requestedSurfaceDrawDiagnosticMaxFieldCells}`,
              { renderFieldExecution: localState.renderFieldExecution, overlayPolicy: localState.surfaceOverlayPolicy }
            );
            localState.nextResidentSurfaceDraw.status = 'resident-surface-draw-diagnostic-skipped';
            localState.nextResidentSurfaceDraw.diagnosticOnly = true;
            localState.nextResidentSurfaceDraw.diagnosticMode = localState.requestedSurfaceDrawDiagnosticMode;
            localState.nextResidentSurfaceDraw.diagnosticSkipped = true;
            localState.nextResidentSurfaceDraw.diagnosticSkipReason = 'surface-draw-diagnostic-field-cell-budget-exceeded';
            localState.nextResidentSurfaceDraw.diagnosticFieldCellCount = renderFieldTotalCells;
            localState.nextResidentSurfaceDraw.diagnosticMaxFieldCells = localState.requestedSurfaceDrawDiagnosticMaxFieldCells;
            localState.nextResidentSurfaceDraw.diagnosticMaxResolution = localState.requestedSurfaceDrawDiagnosticMaxResolution;
            localState.nextResidentSurfaceDraw.diagnosticSurfaceTableMaxResolution = localState.diagnosticSurfaceTableMaxResolution;
            localState.nextResidentSurfaceDraw.renderFieldBufferMode = 'released-after-surface-draw-diagnostic-budget-skip';
            localState.nextResidentSurfaceDraw.visibleRendererBridge = 'diagnostic-skipped-no-overlay';
            localState.nextResidentSurfaceDraw.visibleRenderSource = 'resident-surface-draw-diagnostic-skipped';
            localState.nextResidentSurfaceDraw.renderBridgeSchema = 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0';
            localState.nextResidentSurfaceDraw.renderBridgeStatus = localState.surfaceOverlayPolicy.status;
            localState.nextResidentSurfaceDraw.renderBridgeReason = localState.surfaceOverlayPolicy.reason || ctx.SPH_THREE_WEBGPU_BINDING_REASON;
          } else {
            ctx.markSphResidentRenderProgress('resident-render-surface-draw-diagnostic-started', {
              stage: 'surface-draw-diagnostic',
              surfaceCount: localState.renderFieldExecution.surfaceCount,
              totalFieldCells: renderFieldTotalCells,
              diagnosticMaxFieldCells: localState.requestedSurfaceDrawDiagnosticMaxFieldCells,
              diagnosticSurfaceTableMaxResolution: localState.diagnosticSurfaceTableMaxResolution
            });
            const surfaceDrawBridgeMode = localState.shouldUseThreeCompactSurfaceDrawBridge
              ? ctx.SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE
              : (localState.shouldUseThreeWebGpuSurfaceBufferBridge
                ? ctx.SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE
                : (localState.shouldUseNativeWebGpuSurfaceConsumerBridge
                  ? ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
                  : (
                    localState.shouldUseExplicitResidentSurfaceBufferHandoffBridge
                    || localState.shouldAutoRetainSurfaceBufferHandoff
                  )
                    ? ctx.SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
                    : null));
            localState.nextResidentSurfaceDraw = await ctx.buildSphResidentSurfaceDrawBridge({
              device: localState.resolvedDeviceResult.device,
              renderFieldExecution: localState.renderFieldExecution,
              buildDrawMetadata: !(
                localState.requestedSurfaceDrawDiagnosticMode === 'metadata'
                && !localState.surfaceOverlayPolicy.enabled
              ),
              renderBridgeMode: surfaceDrawBridgeMode,
              materialProperties: localState.materialProperties,
              rendererOwnedDevice: Boolean(localState.resolvedDeviceResult.rendererOwnedDevice),
              publicationGuard: localState.renderRefreshPublicationIsCurrent
            });
            localState.throwIfResidentRenderRefreshStale();
            ctx.markSphResidentRenderProgress('resident-render-surface-draw-diagnostic-complete', {
              stage: 'surface-draw-diagnostic',
              surfaceCount: localState.nextResidentSurfaceDraw?.surfaceCount ?? 0,
              activeSurfaceCount: localState.nextResidentSurfaceDraw?.activeSurfaceCount ?? null,
              vertexCount: localState.nextResidentSurfaceDraw?.vertexCount ?? null,
              triangleCount: localState.nextResidentSurfaceDraw?.triangleCount ?? null,
              status: localState.nextResidentSurfaceDraw?.status ?? null
            });
            if (
              localState.requestedSurfaceDrawDiagnosticMode === 'metadata'
              && !localState.surfaceOverlayPolicy.enabled
              && localState.nextResidentSurfaceDraw?.status
              && localState.nextResidentSurfaceDraw.status !== 'resident-surface-draw-unavailable'
            ) {
              localState.nextResidentSurfaceDraw.diagnosticOnly = true;
              localState.nextResidentSurfaceDraw.diagnosticMode = localState.requestedSurfaceDrawDiagnosticMode;
              localState.nextResidentSurfaceDraw.diagnosticFieldCellCount = renderFieldTotalCells;
              localState.nextResidentSurfaceDraw.diagnosticMaxFieldCells = localState.requestedSurfaceDrawDiagnosticMaxFieldCells;
              localState.nextResidentSurfaceDraw.diagnosticMaxResolution = localState.requestedSurfaceDrawDiagnosticMaxResolution;
              localState.nextResidentSurfaceDraw.diagnosticSurfaceTableMaxResolution = localState.diagnosticSurfaceTableMaxResolution;
              localState.nextResidentSurfaceDraw.visibleRendererBridge = 'diagnostic-only-no-overlay';
              localState.nextResidentSurfaceDraw.visibleRenderSource = 'resident-surface-draw-diagnostic-buffers';
              localState.nextResidentSurfaceDraw.renderBridgeStatus = localState.surfaceOverlayPolicy.status;
              localState.nextResidentSurfaceDraw.renderBridgeReason = localState.surfaceOverlayPolicy.reason || ctx.SPH_THREE_WEBGPU_BINDING_REASON;
            }
            if (
              localState.nextResidentSurfaceDraw?.visibleRendererBridge === 'webgpu-storage-indirect-overlay'
              || localState.nextResidentSurfaceDraw?.visibleRendererBridge === 'three-compact-surface-geometry'
              || localState.nextResidentSurfaceDraw?.visibleRendererBridge === ctx.SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE
              || localState.nextResidentSurfaceDraw?.visibleRendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
              || localState.nextResidentSurfaceDraw?.visibleRendererBridge === ctx.SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
              || localState.nextResidentSurfaceDraw?.visibleRendererBridge === ctx.SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
            ) {
              const suppressionReason = localState.nextResidentSurfaceDraw.visibleRendererBridge === 'three-compact-surface-geometry'
                ? 'resident-surface-draw-three-compact-active'
                : (localState.nextResidentSurfaceDraw.visibleRendererBridge === ctx.SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE
                  ? 'resident-surface-draw-three-webgpu-buffers-active'
                  : (localState.nextResidentSurfaceDraw.visibleRendererBridge === ctx.SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
                    ? 'resident-surface-draw-native-webgpu-consumer-active'
                    : 'resident-surface-draw-overlay-active'));
              ctx.suppressThreeSurfaceMeshesForResidentOverlay(
                suppressionReason
              );
            }
          }
        } else {
          localState.renderFieldExecution?.releaseRenderFieldBufferLeases?.({
            status: 'released-after-three-marching-cubes-readback'
          });
          localState.renderFieldExecution?.destroyRenderFieldBuffers?.({
            releaseLeases: true,
            reason: 'three-marching-cubes-readback-cleanup'
          });
          localState.nextResidentSurfaceDraw = ctx.residentSurfaceDrawUnavailable(
            localState.surfaceOverlayPolicy.reason || ctx.SPH_THREE_WEBGPU_BINDING_REASON,
            { renderFieldExecution: localState.renderFieldExecution, overlayPolicy: localState.surfaceOverlayPolicy }
          );
          localState.nextResidentSurfaceDraw.visibleRendererBridge = 'three-marching-cubes';
          localState.nextResidentSurfaceDraw.visibleRenderSource = 'three-managed-render-field-readback';
          localState.nextResidentSurfaceDraw.renderFieldBufferMode = 'released-after-three-marching-cubes-readback';
          localState.nextResidentSurfaceDraw.renderBridgeSchema = 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0';
          localState.nextResidentSurfaceDraw.renderBridgeStatus = localState.surfaceOverlayPolicy.status;
          localState.nextResidentSurfaceDraw.renderBridgeReason = localState.surfaceOverlayPolicy.reason || ctx.SPH_THREE_WEBGPU_BINDING_REASON;
        }
      } else {
        localState.nextResidentSurfaceDraw = ctx.residentSurfaceDrawUnavailable(
          localState.renderFieldExecution?.reason || 'render field fell back to render rows',
          { renderFieldExecution: localState.renderFieldExecution }
        );
      }
}

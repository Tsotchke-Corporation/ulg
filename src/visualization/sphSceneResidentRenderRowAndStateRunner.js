// Extracted pure leaf module from src/visualization/sphPhaseScene.js.

import {
  ULG_SPH_GPU_RENDER_FIELD_SCHEMA
} from '../../ulg-gpu-abi/src/index.js';
import {
  encodeSchroederSolidIsosurfaceFieldSplatWebGpu
} from '../runtime/sph/schroederSolidIsosurfaceFieldGpu.js';
import {
  encodeSphLiquidIsosurfaceSmoothWebGpu
} from '../runtime/sph/sphLiquidSurfaceSmoothGpu.js';
import {
  ensureSchroederSolidRigidFamilyForUpload
} from '../runtime/sph/schroederSolidRigidLane.js';

export async function runResidentRenderRowBridgePhaseRecord(ctx, localState) {
  if (localState.shouldUseResidentRenderRowBridge) {
        const renderRowBridgeIsSphereMode = localState.requestedSurfaceDrawDiagnosticMode === ctx.SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE
          || localState.requestedSurfaceDrawDiagnosticMode === 'three-spheres'
          || localState.requestedSurfaceDrawDiagnosticMode === ctx.SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE
          || localState.requestedSurfaceDrawDiagnosticMode === 'webgpu-spheres';
        const renderRowBridgeBackend = localState.shouldUseWebGpuRenderRowOverlayBridge
          ? (renderRowBridgeIsSphereMode
            ? 'render-rows-webgpu-overlay-spheres'
            : 'render-rows-webgpu-overlay-points')
          : (renderRowBridgeIsSphereMode
            ? 'render-rows-three-sphere-bridge'
            : 'render-rows-three-point-bridge');
        const renderRowBridgeStatus = localState.shouldUseWebGpuRenderRowOverlayBridge
          ? (renderRowBridgeIsSphereMode
            ? 'render-field-skipped-webgpu-render-row-spheres'
            : 'render-field-skipped-webgpu-render-row-points')
          : (renderRowBridgeIsSphereMode
            ? 'render-field-skipped-three-render-row-spheres'
            : 'render-field-skipped-three-render-row-points');
        const renderRowBridgeLabel = localState.shouldUseWebGpuRenderRowOverlayBridge
          ? (renderRowBridgeIsSphereMode
            ? 'WebGPU render-row sphere overlay'
            : 'WebGPU render-row point overlay')
          : (renderRowBridgeIsSphereMode
            ? 'Three sphere bridge'
            : 'Three point bridge');
        localState.renderFieldExecution = {
          schema: ULG_SPH_GPU_RENDER_FIELD_SCHEMA,
          backend: renderRowBridgeBackend,
          status: renderRowBridgeStatus,
          reason: localState.shouldUseWebGpuRenderRowOverlayBridge
            ? `${renderRowBridgeLabel} renders directly from the retained GPU render-row buffer`
            : `${renderRowBridgeLabel} renders directly from GPU render-row readback`,
          surfaceCount: localState.fieldBatches.length,
          totalFieldCells: 0,
          maxFieldCellCount: 0,
          productEventCount: localState.productEventCount,
          productEventBufferBound: false,
          productEventBufferByteLength: 0,
          renderFieldInputSource: 'resident-render-rows',
          renderFieldReadback: false,
          readbackMode: ctx.RESIDENT_NO_FULL_READBACK_MODE,
          fieldRowByteLength: 0,
          normalHotLoopReadbackFree: localState.shouldUseWebGpuRenderRowOverlayBridge,
          scientificValidation: false,
          sphValidation: false,
          phaseChangeValidation: false,
          fullPhysicsValidation: false
        };
        localState.materialInterfaceField = {
          schema: 'peercompute.ulg.sph-material-interface-field.v0',
          status: localState.shouldUseWebGpuRenderRowOverlayBridge
            ? (renderRowBridgeIsSphereMode
              ? 'material-interface-field-skipped-webgpu-render-row-spheres'
              : 'material-interface-field-skipped-webgpu-render-row-points')
            : (renderRowBridgeIsSphereMode
              ? 'material-interface-field-skipped-three-render-row-spheres'
              : 'material-interface-field-skipped-three-render-row-points'),
          reason: `${renderRowBridgeLabel} does not need a material-interface surface field`,
          sourceRenderFieldSchema: localState.renderFieldExecution.schema,
          sourceRenderFieldStatus: localState.renderFieldExecution.status,
          sourceRenderFieldReadback: false,
          sourceRenderFieldReadbackMode: localState.renderFieldExecution.readbackMode,
          surfaceCount: localState.fieldBatches.length,
          readySurfaceCount: 0,
          totalSurfaceAreaM2: 0,
          elementCount: 0,
          elements: [],
          gpuAuthoritativeState: true,
          compactRenderReadback: true,
          scientificValidation: false,
          sphValidation: false,
          surfaceExtractionValidation: false,
          fullPhysicsValidation: false
        };
        ctx.publishSphResidentMaterialInterfaceState(localState.materialInterfaceField);
        ctx.markSphResidentRenderProgress(
          localState.shouldUseWebGpuRenderRowOverlayBridge
            ? 'resident-render-field-skipped-webgpu-render-row-overlay'
            : 'resident-render-field-skipped-three-points',
          {
            stage: 'render-field',
            surfaceCount: localState.fieldBatches.length,
            particleCount: localState.renderRowsExecution.particleCount
          }
        );
      } else {
        try {
          const shouldUseRenderFieldRowsBufferPool = Boolean(
            localState.shouldRetainRenderFieldBufferHandoff
            && localState.shouldUseNativeWebGpuSurfaceConsumerBridge
            && localState.visibleRenderFieldReadbackMode === ctx.RESIDENT_NO_FULL_READBACK_MODE
          );
          const renderFieldRowsBufferPool = shouldUseRenderFieldRowsBufferPool
            ? ctx.ensureResidentRenderFieldRowsBufferPool({
              device: localState.resolvedDeviceResult.device,
              surfaceTable: localState.surfaceTable
            })
            : null;
          if (!shouldUseRenderFieldRowsBufferPool) {
            ctx.destroyResidentRenderFieldRowsBufferPool('render-field-rows-buffer-pool-route-disabled');
          }
          const buildRenderFieldForRows = () => {
            // Splash-shard smear interval: the SIMULATED time advanced since
            // the previous field build, clamped to a quarter second so a
            // large seek cannot smear everything away. The wall clock is the
            // wrong basis -- a paused or stepped simulation has not moved, so
            // its field must not smear (W5 first-schedule truthfulness fix;
            // see sphResidentLastRenderFieldSimTimeS). An unknown sim time
            // contributes zero smear rather than a fabricated interval.
            const nowBuildSimTimeS = ctx.finiteNumberOrNull(
              localState.nextSphParticleState?.time ?? localState.nextMlsMpmParticleState?.time
            );
            const renderSmearDtS = (
              nowBuildSimTimeS != null
              && ctx.sphResidentLastRenderFieldSimTimeS != null
            )
              ? Math.min(
                Math.max(nowBuildSimTimeS - ctx.sphResidentLastRenderFieldSimTimeS, 0),
                0.25
              )
              : 0;
            if (nowBuildSimTimeS != null) {
              ctx.sphResidentLastRenderFieldSimTimeS = nowBuildSimTimeS;
            }
            const successorFieldLineageEligible = Boolean(
              localState.schroederSpatialSourceFamily
              && !localState.productEventBuffer
              && localState.productEventCount === 0
              && localState.renderRowsExecution?.schroederSpatialSourceFamily
                === localState.schroederSpatialSourceFamily
            );
            // FIELD-0. The source-local builder falls back to the dense gather
            // internally whenever it refuses, forwarding the same options, so
            // this swap cannot lose a field -- the worst case is the cost we
            // already pay.
            const buildRenderField = ctx.enableSourceLocalRenderField
              ? (options) => ctx.buildSphRenderFieldSourceLocalWebGpu({
                ...options,
                sourceLocalMode: ctx.SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_PRODUCTION
              })
              : ctx.buildSphRenderFieldWebGpu;
            return buildRenderField({
            device: localState.resolvedDeviceResult.device,
            renderRows: localState.renderRowsExecution.renderRows,
            renderRowsBuffer: localState.renderRowsExecution.renderRowsBuffer || null,
            renderRowsSource: successorFieldLineageEligible
              || localState.renderRowsExecution.dispersedMediumOptics
              ? localState.renderRowsExecution
              : null,
            dispersedMediumOptics:
              localState.renderRowsExecution.dispersedMediumOptics ?? null,
            dispersedMediumOpticsRows:
              localState.renderRowsExecution.dispersedMediumOpticsRows ?? null,
            schroederSpatialSourceFamily: successorFieldLineageEligible
              ? localState.schroederSpatialSourceFamily
              : null,
            productEventBuffer: localState.productEventBuffer,
            productEventCount: localState.productEventCount,
            productEventSource: localState.residentProductMass,
            surfaceTable: localState.surfaceTable,
            particleCount: localState.renderRowsExecution.particleCount,
            fieldPadding: ctx.FIELD_PADDING,
            refEdgeM: ctx.refEdgeM,
            renderSmearDtS,
            readbackMode: localState.visibleRenderFieldReadbackMode,
            retainFieldRowsBuffer: true,
            retainSurfaceBuffer: true,
            waitForQueueCompletion: localState.visibleRenderFieldReadbackMode !== ctx.RESIDENT_NO_FULL_READBACK_MODE
              || (localState.shouldRetainRenderFieldBufferHandoff && !localState.shouldUseNativeWebGpuSurfaceConsumerBridge),
            deferCleanup: localState.visibleRenderFieldReadbackMode === ctx.RESIDENT_NO_FULL_READBACK_MODE,
            useQueueFenceForCleanup: false,
            targetFieldRowsBuffer: renderFieldRowsBufferPool?.buffer || null,
            targetFieldRowsBufferByteLength: renderFieldRowsBufferPool?.byteLength ?? null
            });
          };
          // PROF-0. renderFieldMs and its neighbours are host enqueue times.
          // That is why FIELD-0's dense-versus-source-local question stayed
          // unanswerable: the dense gather reported about 1.1 ms for roughly
          // 131M cell visits, which is not a plausible device cost, and work
          // that only moved between stages read as a speedup. When the
          // queue-stage recorder is active each render stage is fenced on both
          // sides, so device cost lands in renderRefreshStageGpuMs and cannot
          // migrate from one stage into another unnoticed.
          const renderRefreshStageRecorder = ctx.resolveResidentGpuQueueStageRecorder(
            localState.resolvedDeviceResult?.device ?? null
          );
          const timedRenderRefreshStage = async (key, stage, runStage) => {
            const startedAtMs = ctx.nowMs();
            try {
              return renderRefreshStageRecorder?.active === true
                ? await renderRefreshStageRecorder.measureQueueStage({
                  stage,
                  producerId: `sph-render-refresh:${stage}`,
                  spanClass: 'render-refresh-queue-stage'
                }, runStage)
                : await runStage();
            } finally {
              localState.renderRefreshMarkStage(key, startedAtMs);
            }
          };
          const timedBuildRenderFieldForRows = async () => timedRenderRefreshStage(
            'renderFieldMs',
            'renderField',
            buildRenderFieldForRows
          );
          const timedSummarizeRenderFieldSurfaces = async (options) => timedRenderRefreshStage(
            'renderFieldSurfaceSummaryMs',
            'renderFieldSurfaceSummary',
            () => ctx.summarizeSphRenderFieldSurfacesWebGpu(options)
          );
          const timedBuildPhysicsMaterialInterfaceField = async (options) => timedRenderRefreshStage(
            'materialInterfaceMs',
            'materialInterface',
            () => ctx.buildSphPhysicsMaterialInterfaceFieldWebGpu(options)
          );
        const renderFieldHasPositiveDensity = (execution) => {
          if (!(execution?.fieldRows instanceof Float32Array) || execution.fieldRows.length === 0) return true;
          for (let index = 0; index < execution.fieldRows.length; index += 4) {
            if (execution.fieldRows[index] > 0) return true;
          }
          return false;
        };
        ctx.markSphResidentRenderProgress('resident-render-field-started', {
          stage: 'render-field',
          surfaceCount: localState.surfaceTable.surfaceCount,
          totalFieldCells: localState.surfaceTable.totalFieldCells,
          maxFieldCellCount: localState.surfaceTable.maxFieldCellCount,
          readbackMode: localState.visibleRenderFieldReadbackMode
        });
        localState.renderFieldExecution = await timedBuildRenderFieldForRows();
        localState.rejectStaleRenderFieldContinuation(
          'stale-resident-render-refresh-after-render-field-build'
        );
        if (
          localState.nextSphParticleState?.rigidBodies?.bodies?.length > 0
          && localState.renderFieldExecution?.fieldRowsBuffer
          && localState.resolvedDeviceResult?.device
          && (localState.nextSphUpload?.identityBuffer || ctx.sphGpuParticleUpload?.identityBuffer)
        ) {
          try {
            const t0SolidFamily = ensureSchroederSolidRigidFamilyForUpload(
              localState.nextSphUpload || ctx.sphGpuParticleUpload,
              localState.nextSphParticleState.rigidBodies,
              localState.resolvedDeviceResult.device
            );
            if (t0SolidFamily) {
              const solidSplatEncoder = localState.resolvedDeviceResult.device.createCommandEncoder({
                label: 'ulg-t0-solid-isosurface-field-splat'
              });
              const solidSplatHandle = encodeSchroederSolidIsosurfaceFieldSplatWebGpu({
                device: localState.resolvedDeviceResult.device,
                encoder: solidSplatEncoder,
                family: t0SolidFamily,
                renderField: localState.renderFieldExecution
              });
              if (solidSplatHandle) {
                localState.resolvedDeviceResult.device.queue.submit([solidSplatEncoder.finish()]);
                solidSplatHandle.destroy?.();
              }
            }
          } catch {
            // Best-effort T=0 coherent rigid solid splat; worker lane handles live steps.
          }
        }
        if (
          localState.renderFieldExecution?.fieldRowsBuffer
          && localState.resolvedDeviceResult?.device
        ) {
          try {
            const liquidSmoothEncoder = localState.resolvedDeviceResult.device.createCommandEncoder({
              label: 'ulg-t0-liquid-isosurface-field-smooth'
            });
            const liquidSmoothHandle = encodeSphLiquidIsosurfaceSmoothWebGpu({
              device: localState.resolvedDeviceResult.device,
              encoder: liquidSmoothEncoder,
              renderField: localState.renderFieldExecution
            });
            if (liquidSmoothHandle) {
              localState.resolvedDeviceResult.device.queue.submit([liquidSmoothEncoder.finish()]);
              liquidSmoothHandle.destroy?.();
            }
          } catch {
            // Best-effort T=0 smooth liquid reconstruction; worker lane handles live steps.
          }
        }
        if (
          localState.schroederSpatialSourceFamily
          && localState.renderFieldExecution.schroederSpatialSourceFamily == null
        ) {
          localState.renderFieldExecution.schroederSpatialLineageMode = localState.productEventBuffer
            || localState.productEventCount > 0
            ? 'noncanonical-composite-product-events'
            : 'noncanonical-render-source';
          localState.renderFieldExecution.schroederSpatialLineageBlocker = localState.productEventBuffer
            || localState.productEventCount > 0
            ? 'authenticated-product-event-lineage-required'
            : 'authenticated-successor-render-row-lineage-unavailable';
        }
        localState.renderFieldExecution.renderFieldRowsBufferPoolStatus = renderFieldRowsBufferPool?.status ?? null;
        localState.renderFieldExecution.renderFieldRowsBufferPoolReason = renderFieldRowsBufferPool?.reason ?? null;
        localState.renderFieldExecution.renderFieldRowsBufferPoolReused = Boolean(renderFieldRowsBufferPool?.reused);
        localState.renderFieldExecution.renderFieldRowsBufferPoolByteLength = renderFieldRowsBufferPool?.byteLength ?? 0;
        localState.renderFieldExecution.renderFieldRowsBufferPoolSummary = renderFieldRowsBufferPool?.summary ?? null;
        ctx.markSphResidentRenderProgress('resident-render-field-complete', {
          stage: 'render-field',
          surfaceCount: localState.renderFieldExecution.surfaceCount,
          totalFieldCells: localState.renderFieldExecution.totalFieldCells,
          maxFieldCellCount: localState.renderFieldExecution.maxFieldCellCount ?? null,
          renderFieldReadback: Boolean(localState.renderFieldExecution.renderFieldReadback),
          queueCompletionStatus: localState.renderFieldExecution.queueCompletionStatus ?? null,
          queueCompletionMethod: localState.renderFieldExecution.queueCompletionMethod ?? null
        });
        if (
          !renderFieldHasPositiveDensity(localState.renderFieldExecution)
          && localState.renderRowsExecution.renderRowsReadback === false
          && localState.renderRowsExecution.particleCount > 0
        ) {
          localState.renderFieldExecution?.releaseRenderFieldBufferLeases?.({
            status: 'released-before-empty-field-row-readback-retry'
          });
          localState.renderFieldExecution?.destroyRenderFieldBuffers?.({
            releaseLeases: true,
            reason: 'empty-render-field-row-readback-retry'
          });
          localState.destroyRenderRowsExecutionOnce(localState.renderRowsExecution);
          ctx.markSphResidentRenderProgress('resident-render-rows-retry-started', {
            stage: 'render-rows',
            reason: 'empty-field-after-no-row-readback'
          });
          localState.renderRowsExecution = await localState.timedExtractRenderRowsForMode('full-parity-readback');
          if (!localState.renderRefreshPublicationIsCurrent()) {
            localState.destroyRenderRowsExecutionOnce(localState.renderRowsExecution);
            localState.renderRowsExecution = null;
            localState.discardStaleRenderFieldExecution(
              'stale-resident-render-refresh-after-render-row-retry'
            );
            throw localState.staleResidentRenderRefreshError();
          }
          ctx.applyResidentRenderSourceMetadata(localState.renderRowsExecution, localState.residentRenderSource);
          ctx.markSphResidentRenderProgress('resident-render-rows-retry-complete', {
            stage: 'render-rows',
            particleCount: localState.renderRowsExecution.particleCount,
            readbackMode: localState.renderRowsExecution.readbackMode ?? null,
            renderRowsReadback: Boolean(localState.renderRowsExecution.renderRowsReadback)
          });
          if (localState.renderRowsExecution.renderRows instanceof Float32Array && localState.renderRowsExecution.renderRows.length > 0) {
            localState.decoded = ctx.decodeSphRenderRows(localState.renderRowsExecution.renderRows, {
              materialProperties: localState.materialProperties || {},
              reactionTable: ctx.sphReactionTable
            });
            localState.decodedRenderRowsSummary = ctx.summarizeDecodedRenderRows(localState.decoded);
          }
          ctx.markSphResidentRenderProgress('resident-render-field-retry-started', {
            stage: 'render-field',
            reason: 'empty-field-after-no-row-readback',
            surfaceCount: localState.surfaceTable.surfaceCount,
            totalFieldCells: localState.surfaceTable.totalFieldCells
          });
          localState.renderFieldExecution = await timedBuildRenderFieldForRows();
          localState.rejectStaleRenderFieldContinuation(
            'stale-resident-render-refresh-after-render-field-retry'
          );
          ctx.markSphResidentRenderProgress('resident-render-field-retry-complete', {
            stage: 'render-field',
            surfaceCount: localState.renderFieldExecution.surfaceCount,
            totalFieldCells: localState.renderFieldExecution.totalFieldCells,
            renderFieldReadback: Boolean(localState.renderFieldExecution.renderFieldReadback)
          });
          localState.renderFieldExecution.emptyFieldRetryReadback = true;
          localState.renderFieldExecution.emptyFieldRetryReason = 'empty-field-after-no-row-readback';
        }
        if (
          (localState.renderFieldExecution.fieldRows instanceof Float32Array && localState.renderFieldExecution.fieldRows.length > 0)
          || localState.renderFieldExecution.fieldRowsBuffer
        ) {
          localState.renderFieldCpuParitySummary = ctx.summarizeRenderFieldCpuParity({
            renderRowsExecution: localState.renderRowsExecution,
            renderFieldExecution: localState.renderFieldExecution,
            surfaceTable: localState.surfaceTable
          });
          const shouldSkipRenderFieldSurfaceSummary = Boolean(
            localState.requestedRenderFieldSurfaceSummaryMode === 'skip'
            && !localState.renderFieldExecution.renderFieldReadback
          );
          if (shouldSkipRenderFieldSurfaceSummary) {
            localState.renderFieldSurfaceSummarySkipped = {
              schema: 'peercompute.ulg.sph-render-field-surface-summary-skip.v0',
              status: 'render-field-surface-summary-skipped',
              mode: localState.requestedRenderFieldSurfaceSummaryMode,
              reason: 'caller requested no compact surface-summary readback for routine no-full resident render refresh',
              renderFieldReadback: Boolean(localState.renderFieldExecution.renderFieldReadback),
              readbackMode: localState.renderFieldExecution.readbackMode ?? null,
              fieldRowsBufferRetained: Boolean(localState.renderFieldExecution.fieldRowsBuffer),
              surfaceBufferRetained: Boolean(localState.renderFieldExecution.surfaceBuffer),
              surfaceCount: localState.surfaceTable.surfaceCount,
              scientificValidation: false,
              sphValidation: false,
              surfaceExtractionValidation: false,
              fullPhysicsValidation: false
            };
          } else if (localState.renderFieldExecution.fieldRowsBuffer) {
            ctx.markSphResidentRenderProgress('resident-render-field-summary-started', {
              stage: 'render-field-summary',
              surfaceCount: localState.renderFieldExecution.surfaceCount,
              totalFieldCells: localState.renderFieldExecution.totalFieldCells
            });
            localState.renderFieldSurfaceSummary = await timedSummarizeRenderFieldSurfaces({
              device: localState.resolvedDeviceResult.device,
              renderField: localState.renderFieldExecution,
              fieldRowsBuffer: localState.renderFieldExecution.fieldRowsBuffer,
              surfaceBuffer: localState.renderFieldExecution.surfaceBuffer || null
            });
            localState.rejectStaleRenderFieldContinuation(
              'stale-resident-render-refresh-after-surface-summary'
            );
            ctx.markSphResidentRenderProgress('resident-render-field-summary-complete', {
              stage: 'render-field-summary',
              surfaceCount: localState.renderFieldSurfaceSummary?.surfaceCount ?? localState.renderFieldExecution.surfaceCount,
              activeSurfaceCount: localState.renderFieldSurfaceSummary?.activeSurfaceCount ?? null,
              activeCellCount: localState.renderFieldSurfaceSummary?.activeCellCount ?? null,
              queueCompletionStatus: localState.renderFieldSurfaceSummary?.queueCompletionStatus ?? null,
              queueCompletionMethod: localState.renderFieldSurfaceSummary?.queueCompletionMethod ?? null
            });
            if (
              !localState.renderFieldExecution.renderFieldReadback
              && localState.renderFieldSurfaceSummary?.activeSurfaceCount === 0
              && localState.renderRowsExecution.renderRowsReadback === false
              && localState.renderRowsExecution.particleCount > 0
            ) {
              localState.renderFieldExecution?.releaseRenderFieldBufferLeases?.({
                status: 'released-before-empty-summary-row-readback-retry'
              });
              localState.renderFieldExecution?.destroyRenderFieldBuffers?.({
                releaseLeases: true,
                reason: 'empty-render-field-summary-row-readback-retry'
              });
              localState.destroyRenderRowsExecutionOnce(localState.renderRowsExecution);
              ctx.markSphResidentRenderProgress('resident-render-rows-retry-started', {
                stage: 'render-rows',
                reason: 'empty-summary-after-no-row-readback'
              });
              localState.renderRowsExecution = await localState.timedExtractRenderRowsForMode('full-parity-readback');
              if (!localState.renderRefreshPublicationIsCurrent()) {
                localState.destroyRenderRowsExecutionOnce(localState.renderRowsExecution);
                localState.renderRowsExecution = null;
                localState.discardStaleRenderFieldExecution(
                  'stale-resident-render-refresh-after-summary-render-row-retry'
                );
                throw localState.staleResidentRenderRefreshError();
              }
              ctx.applyResidentRenderSourceMetadata(localState.renderRowsExecution, localState.residentRenderSource);
              ctx.markSphResidentRenderProgress('resident-render-rows-retry-complete', {
                stage: 'render-rows',
                particleCount: localState.renderRowsExecution.particleCount,
                readbackMode: localState.renderRowsExecution.readbackMode ?? null,
                renderRowsReadback: Boolean(localState.renderRowsExecution.renderRowsReadback)
              });
              if (localState.renderRowsExecution.renderRows instanceof Float32Array && localState.renderRowsExecution.renderRows.length > 0) {
                localState.decoded = ctx.decodeSphRenderRows(localState.renderRowsExecution.renderRows, {
                  materialProperties: localState.materialProperties || {},
                  reactionTable: ctx.sphReactionTable
                });
                localState.decodedRenderRowsSummary = ctx.summarizeDecodedRenderRows(localState.decoded);
              }
              ctx.markSphResidentRenderProgress('resident-render-field-retry-started', {
                stage: 'render-field',
                reason: 'empty-summary-after-no-row-readback',
                surfaceCount: localState.surfaceTable.surfaceCount,
                totalFieldCells: localState.surfaceTable.totalFieldCells
              });
              localState.renderFieldExecution = await timedBuildRenderFieldForRows();
              localState.rejectStaleRenderFieldContinuation(
                'stale-resident-render-refresh-after-summary-render-field-retry'
              );
              ctx.markSphResidentRenderProgress('resident-render-field-retry-complete', {
                stage: 'render-field',
                surfaceCount: localState.renderFieldExecution.surfaceCount,
                totalFieldCells: localState.renderFieldExecution.totalFieldCells,
                renderFieldReadback: Boolean(localState.renderFieldExecution.renderFieldReadback)
              });
              localState.renderFieldExecution.emptyFieldRetryReadback = true;
              localState.renderFieldExecution.emptyFieldRetryReason = 'empty-summary-after-no-row-readback';
              localState.renderFieldSurfaceSummary = localState.renderFieldExecution.fieldRowsBuffer
                ? await timedSummarizeRenderFieldSurfaces({
                  device: localState.resolvedDeviceResult.device,
                  renderField: localState.renderFieldExecution,
                  fieldRowsBuffer: localState.renderFieldExecution.fieldRowsBuffer,
                  surfaceBuffer: localState.renderFieldExecution.surfaceBuffer || null
                })
                : null;
              localState.rejectStaleRenderFieldContinuation(
                'stale-resident-render-refresh-after-retry-surface-summary'
              );
            }
          } else if (localState.renderFieldExecution.fieldRows instanceof Float32Array && localState.renderFieldExecution.fieldRows.length > 0) {
            localState.renderFieldSurfaceSummary = null;
          }
          if (localState.renderFieldExecution.renderFieldReadback) {
            localState.materialInterfaceField = await timedBuildPhysicsMaterialInterfaceField({
              device: localState.resolvedDeviceResult.device,
              renderField: localState.renderFieldExecution,
              fieldRowsBuffer: localState.renderFieldExecution.fieldRowsBuffer || null,
              surfaceBuffer: localState.renderFieldExecution.surfaceBuffer || null,
              source: 'resident-render-refresh-physics-material-interface-extractor',
              sourceCadence: 'visual-render-refresh',
              candidateReadbackMode: 'compact-active-readback'
            });
            localState.rejectStaleRenderFieldContinuation(
              'stale-resident-render-refresh-after-material-interface-field'
            );
            localState.materialInterfaceField.renderRowsReadback = Boolean(localState.renderRowsExecution.renderRowsReadback);
            localState.materialInterfaceField.renderRowsReadbackMode = localState.renderRowsExecution.readbackMode ?? null;
            localState.materialInterfaceField.renderFieldReadback = Boolean(localState.renderFieldExecution.renderFieldReadback);
            localState.materialInterfaceField.renderFieldReadbackMode = localState.renderFieldExecution.readbackMode ?? null;
            localState.materialInterfaceField.renderFieldQueueCompletionStatus = localState.renderFieldExecution.queueCompletionStatus ?? null;
            localState.materialInterfaceField.renderFieldQueueCompletionMethod = localState.renderFieldExecution.queueCompletionMethod ?? null;
            localState.materialInterfaceField.gpuAuthoritativeState = true;
            ctx.publishSphResidentMaterialInterfaceState(localState.materialInterfaceField);
            const surfaceFields = localState.renderFieldExecution.fieldRows instanceof Float32Array && localState.renderFieldExecution.fieldRows.length > 0
              ? ctx.splitSphRenderFieldBySurface(localState.renderFieldExecution)
              : [];
            const surfaceBoundsByKey = new Map(localState.fieldBatches.map((batch) => [batch.surfaceKey, {
              bounds: batch.bounds,
              paddingM: ctx.surfaceBoundsPaddingMForBatch(batch)
            }]));
            ctx.applySurfaceFields(surfaceFields, {
              emissiveByMaterial: localState.decoded.emissiveByMaterial,
              emissiveTemperatureByMaterial: localState.decoded.emissiveTemperatureByMaterial ?? null,
              materialProperties: localState.materialProperties,
              renderSource: localState.renderFieldSource,
              renderRowsExecution: localState.renderRowsExecution,
              renderFieldExecution: localState.renderFieldExecution,
              surfaceBoundsByKey
            });
          } else {
            localState.materialInterfaceField = {
              schema: 'peercompute.ulg.sph-material-interface-field.v0',
              status: localState.renderFieldSurfaceSummarySkipped
                ? 'material-interface-field-gpu-resident-summary-skipped'
                : 'material-interface-field-gpu-resident-summary-only',
              reason: localState.renderFieldSurfaceSummarySkipped?.reason
                || 'no-full render refresh produced compact render-field summary without CPU material-interface readback',
              sourceRenderFieldSchema: localState.renderFieldExecution.schema,
              sourceRenderFieldStatus: localState.renderFieldExecution.status,
              sourceRenderFieldReadback: Boolean(localState.renderFieldExecution.renderFieldReadback),
              sourceRenderFieldReadbackMode: localState.renderFieldExecution.readbackMode ?? null,
              renderFieldSurfaceSummaryMode: localState.requestedRenderFieldSurfaceSummaryMode,
              renderFieldSurfaceSummaryStatus: localState.renderFieldSurfaceSummary?.status ?? null,
              renderFieldSurfaceSummaryActiveSurfaceCount: localState.renderFieldSurfaceSummary?.activeSurfaceCount ?? 0,
              renderFieldSurfaceSummaryActiveCellCount: localState.renderFieldSurfaceSummary?.activeCellCount ?? 0,
              renderFieldSurfaceSummarySkipped: Boolean(localState.renderFieldSurfaceSummarySkipped),
              renderFieldSurfaceSummarySkipReason: localState.renderFieldSurfaceSummarySkipped?.reason ?? null,
              surfaceCount: localState.surfaceTable.surfaceCount,
              readySurfaceCount: localState.renderFieldSurfaceSummary?.activeSurfaceCount ?? 0,
              totalSurfaceAreaM2: 0,
              elementCount: 0,
              elements: [],
              gpuAuthoritativeState: true,
              compactRenderReadback: true,
              scientificValidation: false,
              sphValidation: false,
              surfaceExtractionValidation: false,
              fullPhysicsValidation: false
            };
            ctx.publishSphResidentMaterialInterfaceState(localState.materialInterfaceField);
          }
        } else {
          localState.materialInterfaceField = {
            schema: 'peercompute.ulg.sph-material-interface-field.v0',
            status: 'material-interface-field-gpu-resident-summary-pending',
            sourceRenderFieldSchema: localState.renderFieldExecution.schema,
            sourceRenderFieldStatus: localState.renderFieldExecution.status,
            sourceRenderFieldReadback: Boolean(localState.renderFieldExecution.renderFieldReadback),
            surfaceCount: localState.surfaceTable.surfaceCount,
            readySurfaceCount: 0,
            totalSurfaceAreaM2: 0,
            elementCount: 0,
            elements: [],
            scientificValidation: false,
            sphValidation: false,
            surfaceExtractionValidation: false,
            fullPhysicsValidation: false
          };
        }
      } catch (fieldError) {
        if (
          fieldError?.code === 'ERR_RESIDENT_RENDER_REFRESH_STALE'
          || !localState.renderRefreshPublicationIsCurrent()
        ) {
          localState.discardStaleMaterialInterfaceField(
            'stale-resident-render-refresh-material-interface-cleanup'
          );
          localState.discardStaleRenderFieldExecution(
            'stale-resident-render-refresh-render-field-cleanup'
          );
          throw fieldError?.code === 'ERR_RESIDENT_RENDER_REFRESH_STALE'
            ? fieldError
            : localState.staleResidentRenderRefreshError();
        }
        localState.renderFieldSource = 'resident-gpu-render-rows';
        const fieldErrorReason = fieldError instanceof Error ? fieldError.message : String(fieldError);
        const cpuFallbackGeometryAvailable = ctx.hasCpuSurfaceGeometryBatches(localState.particleBatches);
        ctx.markSphResidentRenderProgress('resident-render-field-fallback-to-render-rows', {
          stage: 'render-field',
          reason: fieldErrorReason,
          cpuFallbackGeometryAvailable
        });
        if (cpuFallbackGeometryAvailable) {
          ctx.applySurfaceBatches(localState.particleBatches, {
            emissiveByMaterial: localState.decoded.emissiveByMaterial,
            emissiveTemperatureByMaterial: localState.decoded.emissiveTemperatureByMaterial ?? null,
            materialProperties: localState.materialProperties,
            renderSource: localState.renderFieldSource,
            renderRowsExecution: localState.renderRowsExecution
          });
        } else {
          ctx.suppressThreeSurfaceMeshesForResidentOverlay('resident-render-field-fallback-no-cpu-surface-geometry');
        }
        localState.renderFieldExecution = {
          schema: ULG_SPH_GPU_RENDER_FIELD_SCHEMA,
          backend: 'cpu-fallback',
          status: 'render-field-fallback-to-render-rows',
          reason: fieldErrorReason,
          cpuFallbackGeometryAvailable,
          surfaceCount: localState.surfaceTable.surfaceCount,
          totalFieldCells: localState.surfaceTable.totalFieldCells,
          productEventCount: 0,
          productEventBufferBound: false,
          productEventBufferByteLength: 0,
          renderFieldInputSource: null,
          renderFieldReadback: false,
          scientificValidation: false,
          sphValidation: false,
          phaseChangeValidation: false,
          fullPhysicsValidation: false
        };
      }
      }
}

export function buildSphResidentRenderStateRecord(ctx, localState) {
  return {
        schema: 'peercompute.ulg.sph-resident-render-state.v0',
        status: localState.renderFieldSource === 'resident-gpu-render-field'
          ? 'resident-render-field-applied'
          : 'resident-render-rows-applied',
        source: localState.renderFieldSource,
        sourceExecutionSchema: localState.renderFieldSource === 'resident-gpu-render-field'
          ? localState.renderFieldExecution.schema
          : localState.renderRowsExecution.schema,
        backend: localState.renderFieldSource === 'resident-gpu-render-field'
          ? localState.renderFieldExecution.backend
          : localState.renderRowsExecution.backend,
        particleCount: localState.decoded.particleCount,
        surfaceCount: localState.fieldBatches.length,
        rowStrideFloats: localState.renderRowsExecution.rowStrideFloats,
        renderRowByteLength: localState.renderRowsExecution.renderRowByteLength,
        renderRowsReadbackByteLength: localState.renderRowsExecution.renderRowsReadbackByteLength ?? localState.renderRowsExecution.renderRows?.byteLength ?? 0,
        renderRowsReadback: Boolean(localState.renderRowsExecution.renderRowsReadback),
        renderRowsReadbackMode: localState.renderRowsExecution.readbackMode ?? null,
        renderRowsReadbackRequestedMode: localState.requestedRenderRowsReadbackModeFromCaller,
        renderRowsReadbackEffectiveMode: localState.requestedRenderRowsReadbackMode,
        renderRowsReadbackCoercionReason: localState.renderRowsReadbackModeCoercionReason,
        renderRowsReadbackForcedForThreeBridge: Boolean(
          localState.shouldUseThreeRenderRowPointsBridge
          && localState.requestedRenderRowsReadbackModeFromCaller === ctx.RESIDENT_NO_FULL_READBACK_MODE
          && localState.requestedRenderRowsReadbackMode === ctx.RESIDENT_FULL_READBACK_MODE
        ),
        renderRowsReadbackForcedForWorkerOffscreenPresentation: Boolean(
          localState.renderRowReadbackPlan.workerOffscreenPresentationReadbackRequired
          && localState.requestedRenderRowsReadbackModeFromCaller === ctx.RESIDENT_NO_FULL_READBACK_MODE
          && localState.requestedRenderRowsReadbackMode === ctx.RESIDENT_FULL_READBACK_MODE
        ),
        renderRowsReadbackForcedForWorkerOwnedResidentProducer: Boolean(
          localState.renderRowReadbackPlan.workerOwnedResidentRenderProducerReadbackRequired
          && localState.requestedRenderRowsReadbackModeFromCaller === ctx.RESIDENT_NO_FULL_READBACK_MODE
          && localState.requestedRenderRowsReadbackMode === ctx.RESIDENT_FULL_READBACK_MODE
        ),
        renderRowsReadbackWorkerOffscreenPresentationRequired: Boolean(
          localState.renderRowReadbackPlan.workerOffscreenPresentationReadbackRequired
        ),
        renderRowsReadbackWorkerOwnedResidentProducerRequired: Boolean(
          localState.renderRowReadbackPlan.workerOwnedResidentRenderProducerReadbackRequired
        ),
        renderRowsReadbackWorkerOwnedResidentParticleStateProducerReadbackFree: Boolean(
          localState.renderRowReadbackPlan.workerOwnedResidentParticleStateProducerReadbackFree
        ),
        renderRowsReadbackWorkerOwnedResidentParticleStateProducerPresentationOnly: Boolean(
          localState.renderRowReadbackPlan.workerOwnedResidentParticleStateProducerPresentationOnly
        ),
        presentationWorkerRetainedOutputPresentationOnlyReadbackFree: Boolean(
          localState.renderRowReadbackPlan.presentationWorkerRetainedOutputPresentationOnlyReadbackFree
        ),
        renderRowsReadbackRetainedPreviousBridge: Boolean(
          ctx.sphResidentSurfaceDraw?.renderRowsReadbackRetainedPreviousBridge
        ),
          renderRowsGpuHandoffCopy: Boolean(localState.renderRowsExecution.renderRowsGpuHandoffCopy),
          renderRowsHandoffMode: localState.renderRowsExecution.renderRowsHandoffMode ?? null,
          renderRowsParticleScaleStability: localState.renderRowsExecution.particleScaleStability ?? null,
          renderRowsParticleScaleStabilityStatus:
            localState.renderRowsExecution.particleScaleStability?.status ?? null,
          renderRowsParticleScaleCapAppliedCount:
            localState.renderRowsExecution.particleScaleStability?.capAppliedCount ?? null,
          renderRowsParticleScaleCapAppliedCountKnown:
            localState.renderRowsExecution.particleScaleStability?.capAppliedCountKnown
            ?? (localState.renderRowsExecution.particleScaleStability?.capAppliedCount != null),
          renderRowsParticleScaleMaxRadiusGrowthRatioAllowed:
            localState.renderRowsExecution.particleScaleStability?.maxRadiusGrowthRatioAllowed ?? null,
          renderRowsParticleScaleMaxVolumeRatioJAllowed:
            localState.renderRowsExecution.particleScaleStability?.maxVolumeRatioJAllowed ?? null,
          renderRowsParticleScaleMaxSupportRadiusSmoothingRatioAllowed:
            localState.renderRowsExecution.particleScaleStability?.maxSupportRadiusSmoothingRatioAllowed ?? null,
          renderRowsParticleScaleMaxSupportRadiusM:
            localState.renderRowsExecution.particleScaleStability?.maxSupportRadiusM ?? null,
          renderRowsParticleScaleMaxGasRadiusSmoothingRatioAllowed:
            localState.renderRowsExecution.particleScaleStability?.maxGasRadiusSmoothingRatioAllowed ?? null,
          renderRowsParticleScaleMaxGasParticleRadiusM:
            localState.renderRowsExecution.particleScaleStability?.maxGasParticleRadiusM ?? null,
          renderRowsParticleScaleSupportRadiusPolicyAppliedInShader:
            localState.renderRowsExecution.particleScaleStability?.supportRadiusPolicyAppliedInShader ?? null,
          renderRowsParticleScaleMaxRawRadiusGrowthRatio:
            localState.renderRowsExecution.particleScaleStability?.maxRawRadiusGrowthRatio ?? null,
          renderRowsParticleScaleMaxEffectiveRadiusGrowthRatio:
            localState.renderRowsExecution.particleScaleStability?.maxEffectiveRadiusGrowthRatio ?? null,
          renderRowsDecodedSummary: localState.decodedRenderRowsSummary,
        renderRowsDecodedMaterialPhaseCounts: localState.decodedRenderRowsSummary?.materialPhaseCounts ?? null,
        renderRowsDecodedMaterialPhaseDomainCounts: localState.decodedRenderRowsSummary?.materialPhaseDomainCounts ?? null,
        renderRowsDecodedMaterialPhaseDomainBounds: localState.decodedRenderRowsSummary?.materialPhaseDomainBounds ?? null,
        renderRowsDecodedPositionCount: localState.decodedRenderRowsSummary?.positionCount ?? null,
        renderRowsDecodedTotalMassKg: localState.decodedRenderRowsSummary?.totalMassKg ?? null,
        renderRowsDecodedCenterOfMassM: localState.decodedRenderRowsSummary?.centerOfMassM ?? null,
        renderRowsDecodedPositionBoundsM: localState.decodedRenderRowsSummary?.positionBoundsM ?? null,
        renderRowsDecodedMinParticleRadiusM: localState.decodedRenderRowsSummary?.minParticleRadiusM ?? null,
        renderRowsDecodedMaxParticleRadiusM: localState.decodedRenderRowsSummary?.maxParticleRadiusM ?? null,
        renderRowsDecodedMaxVolumeRatioJ: localState.decodedRenderRowsSummary?.maxVolumeRatioJ ?? null,
        renderRowsDecodedVolumeRatioCapBoundary:
          localState.decodedRenderRowsSummary?.volumeRatioCapBoundary ?? null,
        renderRowsDecodedVolumeRatioCapBoundaryCount:
          localState.decodedRenderRowsSummary?.volumeRatioCapBoundaryCount ?? null,
        renderRowsDecodedVolumeRatioCapBoundaryMaterialPhaseCounts:
          localState.decodedRenderRowsSummary?.volumeRatioCapBoundaryMaterialPhaseCounts ?? null,
        renderRowsDecodedVolumeRatioCapBoundaryRows:
          localState.decodedRenderRowsSummary?.volumeRatioCapBoundaryRows ?? null,
        renderRowsDecodedSampleRows: localState.decodedRenderRowsSummary?.sampleRows ?? null,
        renderFieldCellStrideFloats: localState.renderFieldExecution?.rowStrideFloats ?? null,
        renderFieldByteLength: localState.renderFieldExecution?.fieldRowByteLength ?? 0,
        renderFieldReadback: Boolean(localState.renderFieldExecution?.renderFieldReadback),
        renderFieldReadbackMode: localState.renderFieldExecution?.readbackMode ?? null,
        renderFieldReadbackRequestedMode: localState.renderFieldReadbackMode ?? null,
        renderFieldReadbackEffectiveMode: localState.visibleRenderFieldReadbackMode,
        renderFieldReadbackModeCoercionReason: localState.renderFieldReadbackModeCoercionReason,
        renderFieldStatus: localState.renderFieldExecution?.status ?? null,
        renderFieldReason: localState.renderFieldExecution?.reason ?? null,
        renderFieldBackend: localState.renderFieldExecution?.backend ?? null,
        renderFieldInputSource: localState.renderFieldExecution?.renderFieldInputSource ?? null,
        renderFieldCpuFallbackGeometryAvailable: localState.renderFieldExecution
          ? localState.renderFieldExecution.cpuFallbackGeometryAvailable === true
          : null,
        renderFieldCpuParitySummary: localState.renderFieldCpuParitySummary,
        renderFieldEmptyRetryReadback: Boolean(localState.renderFieldExecution?.emptyFieldRetryReadback),
        renderFieldEmptyRetryReason: localState.renderFieldExecution?.emptyFieldRetryReason ?? null,
        renderFieldSurfaceCount: localState.renderFieldExecution?.surfaceCount ?? localState.surfaceTable.surfaceCount,
        renderFieldTotalCells: localState.renderFieldExecution?.totalFieldCells ?? localState.surfaceTable.totalFieldCells,
        renderFieldSurfaceSummaryStatus: localState.renderFieldSurfaceSummary?.status ?? null,
        renderFieldSurfaceSummaryReadback: Boolean(localState.renderFieldSurfaceSummary?.renderFieldSurfaceSummaryReadback),
        renderFieldSurfaceSummaryMode: localState.requestedRenderFieldSurfaceSummaryMode,
        renderFieldSurfaceSummaryRequestedMode: localState.renderFieldSurfaceSummaryRequestedMode,
        renderFieldSurfaceSummaryModeCoercionReason: localState.renderFieldSurfaceSummaryModeCoercionReason,
        renderFieldSurfaceSummarySkipped: Boolean(localState.renderFieldSurfaceSummarySkipped),
        renderFieldSurfaceSummarySkipReason: localState.renderFieldSurfaceSummarySkipped?.reason ?? null,
        renderFieldSurfaceSummaryByteLength: localState.renderFieldSurfaceSummary?.summaryRowsByteLength ?? 0,
        renderFieldSurfaceSummaryActiveSurfaceCount: localState.renderFieldSurfaceSummary?.activeSurfaceCount ?? 0,
        renderFieldSurfaceSummaryActiveCellCount: localState.renderFieldSurfaceSummary?.activeCellCount ?? 0,
        renderFieldSurfaceSummaryMaxDensity: localState.renderFieldSurfaceSummary?.maxDensity ?? null,
        renderFieldSurfaceSummarySurfaces: Array.isArray(localState.renderFieldSurfaceSummary?.surfaces)
          ? localState.renderFieldSurfaceSummary.surfaces.map((surface) => ({
            surfaceKey: surface.surfaceKey ?? null,
            material: surface.material ?? null,
            phase: surface.phase ?? null,
            renderKey: surface.renderKey ?? null,
            particleRadiusScale: surface.particleRadiusScale ?? null,
            particleRadiusPolicyStatus: surface.particleRadiusPolicyStatus ?? null,
            particleRadiusPolicyMode: surface.particleRadiusPolicyMode ?? null,
            particleRadiusContinuityFloorEligible:
              surface.particleRadiusContinuityFloorEligible ?? null,
            particleRadiusContinuityFloorApplied:
              surface.particleRadiusContinuityFloorApplied ?? null,
            particleRadiusScaleRequested: surface.particleRadiusScaleRequested ?? null,
            particleRadiusContinuityFloorScale:
              surface.particleRadiusContinuityFloorScale ?? null,
            particleRadiusContinuityFloorScaleUnbounded:
              surface.particleRadiusContinuityFloorScaleUnbounded ?? null,
            particleRadiusContinuityRepresentativeRadiusM:
              surface.particleRadiusContinuityRepresentativeRadiusM ?? null,
            particleRadiusContinuitySmoothingLengthM:
              surface.particleRadiusContinuitySmoothingLengthM ?? null,
            particleRadiusContinuitySupportMultiplier:
              surface.particleRadiusContinuitySupportMultiplier ?? null,
            particleRadiusContinuitySupportTargetIsoradiusM:
              surface.particleRadiusContinuitySupportTargetIsoradiusM ?? null,
            particleRadiusContinuitySamplingCellSizeM:
              surface.particleRadiusContinuitySamplingCellSizeM ?? null,
            particleRadiusContinuitySamplingMarginM:
              surface.particleRadiusContinuitySamplingMarginM ?? null,
            particleRadiusContinuityTargetIsoradiusM:
              surface.particleRadiusContinuityTargetIsoradiusM ?? null,
            surfaceIndex: surface.surfaceIndex ?? null,
            activeCellCount: surface.activeCellCount ?? 0,
            maxDensity: surface.maxDensity ?? null,
            isolation: surface.isolation ?? null,
            boundsCenterM: surface.boundsCenterM ? [...surface.boundsCenterM] : null,
            boundsRadiusM: surface.boundsRadiusM ?? null,
            status: surface.status ?? null
          }))
          : [],
        surfaceDrawDiagnosticMode: localState.requestedSurfaceDrawDiagnosticMode,
        surfaceDrawRequestedDiagnosticMode: localState.rawSurfaceDrawDiagnosticMode,
        surfaceDrawDiagnosticFallbackReason: localState.surfaceDrawDiagnosticFallbackReason,
        surfaceDrawDiagnosticPresentationModeSchema: localState.surfaceDrawDiagnosticPresentationMode.schema,
        surfaceDrawDiagnosticCompactVertexBlocked: Boolean(
          localState.surfaceDrawDiagnosticPresentationMode.compactVertexPresentationBlocked
        ),
        surfaceDrawDiagnosticWebGpuRenderRowOverlayBlocked: Boolean(
          localState.surfaceDrawDiagnosticPresentationMode.webGpuRenderRowOverlayBlocked
        ),
        surfaceDrawDiagnosticMaxFieldCells: localState.requestedSurfaceDrawDiagnosticMaxFieldCells,
        surfaceDrawDiagnosticMaxResolution: localState.requestedSurfaceDrawDiagnosticMaxResolution,
        surfaceDrawDiagnosticSurfaceTableMaxResolution: localState.diagnosticSurfaceTableMaxResolution,
        surfaceDrawNativeMarchingCubesSurfaceTableBudgetStatus:
          localState.nativeMarchingCubesSurfaceTableBudgetStatus,
        surfaceDrawNativeMarchingCubesSurfaceTableMaxResolution:
          localState.nativeMarchingCubesSurfaceTableMaxResolution,
        surfaceDrawNativeMarchingCubesMaxVertexRowsBufferByteLength:
          localState.requestedNativeMarchingCubesMaxVertexRowsBufferByteLength,
        surfaceDrawNativeMarchingCubesEstimatedMaxVertexRowsBufferByteLength:
          localState.nativeMarchingCubesEstimatedMaxVertexRowsBufferByteLength,
        surfaceDrawDiagnosticsBuilt: Boolean(
          localState.requestedSurfaceDrawDiagnosticMode === 'metadata'
          && localState.nextResidentSurfaceDraw?.status
          && localState.nextResidentSurfaceDraw.status !== 'resident-surface-draw-unavailable'
          && localState.nextResidentSurfaceDraw.status !== 'resident-surface-draw-diagnostic-skipped'
        ),
          surfaceDrawDiagnosticsSkipped: Boolean(ctx.sphResidentSurfaceDraw?.diagnosticSkipped),
          surfaceDrawDiagnosticsSkipReason: ctx.sphResidentSurfaceDraw?.diagnosticSkipReason ?? null,
          surfaceDrawDiagnosticFieldCellCount: ctx.sphResidentSurfaceDraw?.diagnosticFieldCellCount ?? null,
          renderFieldBufferMode: ctx.sphResidentSurfaceDraw?.renderFieldBufferMode ?? null,
          surfaceDrawRenderFieldRowsBufferRetained: Boolean(
            ctx.sphResidentSurfaceDraw?.renderFieldRowsBufferRetained
          ),
          surfaceDrawRenderFieldRowsBufferByteLength:
            ctx.sphResidentSurfaceDraw?.renderFieldRowsBufferByteLength ?? 0,
          surfaceDrawRenderFieldRowsBufferBorrowed:
            ctx.sphResidentSurfaceDraw?.renderFieldRowsBufferBorrowed ?? null,
          surfaceDrawRenderFieldRowsBufferReused:
            ctx.sphResidentSurfaceDraw?.renderFieldRowsBufferReused ?? null,
          surfaceDrawRenderFieldRowsBufferPoolStatus:
            ctx.sphResidentSurfaceDraw?.renderFieldRowsBufferPoolStatus ?? null,
          surfaceDrawRenderFieldRowsBufferPoolReason:
            ctx.sphResidentSurfaceDraw?.renderFieldRowsBufferPoolReason ?? null,
          surfaceDrawRenderFieldRowsBufferPoolReused:
            ctx.sphResidentSurfaceDraw?.renderFieldRowsBufferPoolReused ?? null,
          surfaceDrawRenderFieldRowsBufferPoolByteLength:
            ctx.sphResidentSurfaceDraw?.renderFieldRowsBufferPoolByteLength ?? 0,
          surfaceDrawRenderFieldSurfaceBufferRetained: Boolean(
            ctx.sphResidentSurfaceDraw?.renderFieldSurfaceBufferRetained
          ),
          surfaceDrawRenderFieldSurfaceBufferByteLength:
            ctx.sphResidentSurfaceDraw?.renderFieldSurfaceBufferByteLength ?? 0,
        surfaceDrawRenderFieldBufferVolumeDescriptorSchema:
          ctx.sphResidentSurfaceDraw?.renderFieldBufferVolumeDescriptorSchema ?? null,
        surfaceDrawRenderFieldBufferVolumeDescriptorStatus:
          ctx.sphResidentSurfaceDraw?.renderFieldBufferVolumeDescriptorStatus ?? null,
        surfaceDrawRenderFieldBufferVolumeDescriptorCount:
          ctx.sphResidentSurfaceDraw?.renderFieldBufferVolumeDescriptorCount ?? 0,
        surfaceDrawRenderFieldBufferVolumeDescriptorReadyCount:
          ctx.sphResidentSurfaceDraw?.renderFieldBufferVolumeDescriptorReadyCount ?? 0,
        surfaceDrawRenderFieldBufferVolumeDescriptorBlockedCount:
          ctx.sphResidentSurfaceDraw?.renderFieldBufferVolumeDescriptorBlockedCount ?? 0,
        surfaceDrawRenderFieldBufferVolumeDescriptorNativeConsumerKind:
          ctx.sphResidentSurfaceDraw?.renderFieldBufferVolumeDescriptorNativeConsumerKind ?? null,
        surfaceDrawRenderFieldBufferVolumeDescriptorNativeRequiredAdapter:
          ctx.sphResidentSurfaceDraw?.renderFieldBufferVolumeDescriptorNativeRequiredAdapter ?? null,
        surfaceDrawRenderFieldBufferVolumeDescriptors:
          ctx.sphResidentSurfaceDraw?.renderFieldBufferVolumeDescriptors || [],
        surfaceDrawNativeMarchingCubesExtractionSchema:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesExtractionSchema ?? null,
        surfaceDrawNativeMarchingCubesExtractionAllowed:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesExtractionAllowed ?? null,
        surfaceDrawNativeMarchingCubesExtractionStatus:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesExtractionStatus ?? null,
        surfaceDrawNativeMarchingCubesExtractionReason:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesExtractionReason ?? null,
        surfaceDrawNativeMarchingCubesExtractionElapsedMs:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesExtractionElapsedMs ?? null,
        surfaceDrawNativeMarchingCubesExtensionExecutionElapsedMs:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesExtensionExecutionElapsedMs ?? null,
        surfaceDrawNativeMarchingCubesTotalElapsedMs:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesTotalElapsedMs ?? null,
        surfaceDrawNativeMarchingCubesExtractionErrorName:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesExtractionErrorName ?? null,
        surfaceDrawNativeMarchingCubesExtractionErrorStatus:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesExtractionErrorStatus ?? null,
        surfaceDrawNativeMarchingCubesExtractionErrorStage:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesExtractionErrorStage ?? null,
        surfaceDrawNativeMarchingCubesExtractionErrorStack:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesExtractionErrorStack ?? null,
        surfaceDrawNativeMarchingCubesVolumeSchema:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesVolumeSchema ?? null,
        surfaceDrawNativeMarchingCubesVolumeSourceType:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesVolumeSourceType ?? null,
        surfaceDrawNativeMarchingCubesVolumeScalarLayoutName:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesVolumeScalarLayoutName ?? null,
        surfaceDrawNativeMarchingCubesAdapterCacheStatus:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesAdapterCacheStatus ?? null,
        surfaceDrawNativeMarchingCubesAdapterCacheReason:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesAdapterCacheReason ?? null,
        surfaceDrawNativeMarchingCubesAdapterCacheHit:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesAdapterCacheHit ?? null,
        surfaceDrawNativeMarchingCubesAdapterCacheEntryCount:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesAdapterCacheEntryCount ?? null,
        surfaceDrawNativeMarchingCubesAdapterCacheHitCount:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesAdapterCacheHitCount ?? null,
        surfaceDrawNativeMarchingCubesAdapterCacheMissCount:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesAdapterCacheMissCount ?? null,
        surfaceDrawNativeMarchingCubesAdapterCacheReleaseCount:
          ctx.sphResidentSurfaceDraw?.nativeMarchingCubesAdapterCacheReleaseCount ?? null,
        surfaceDrawExtensionSurfaceAdapterExecutionStatus:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceAdapterExecutionStatus ?? null,
        surfaceDrawExtensionSurfaceRawExecutionStatus:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceRawExecutionStatus ?? null,
        surfaceDrawExtensionSurfaceRawVertexCount:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceRawVertexCount ?? null,
        surfaceDrawExtensionSurfacePositionTransformStatus:
          ctx.sphResidentSurfaceDraw?.extensionSurfacePositionTransformStatus ?? null,
        surfaceDrawExtensionSurfacePositionTransform:
          ctx.sphResidentSurfaceDraw?.extensionSurfacePositionTransform ?? null,
        surfaceDrawExtensionSurfaceTranslationPipelineCacheStatus:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceTranslationPipelineCacheStatus ?? null,
        surfaceDrawExtensionSurfaceTranslationPipelineCreated:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceTranslationPipelineCreated ?? null,
        surfaceDrawExtensionSurfaceTranslationBindGroupCreated:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceTranslationBindGroupCreated ?? null,
        surfaceDrawExtensionSurfaceTranslationCommandEncoderCreated:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceTranslationCommandEncoderCreated ?? null,
        surfaceDrawExtensionSurfaceTranslationWorkgroupCountX:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceTranslationWorkgroupCountX ?? null,
        surfaceDrawExtensionSurfaceTranslationSubmissionObserved:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceTranslationSubmissionObserved ?? null,
        surfaceDrawExtensionSurfaceDirectCompactPositionDrawIndirectSource:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceDirectCompactPositionDrawIndirectSource ?? null,
        surfaceDrawExtensionSurfaceDrawIndirectRowsOwnership:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceDrawIndirectRowsOwnership ?? null,
        surfaceDrawExtensionSurfaceDrawIndirectBufferRetained:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceDrawIndirectBufferRetained ?? null,
        surfaceDrawExtensionSurfaceDrawIndirectBufferByteLength:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceDrawIndirectBufferByteLength ?? null,
        surfaceDrawExtensionSurfaceQueueCompletionStatus:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceQueueCompletionStatus ?? null,
        surfaceDrawExtensionSurfaceQueueCompletionMethod:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceQueueCompletionMethod ?? null,
        surfaceDrawExtensionSurfaceHotLoopGpuTranslationRequired:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceHotLoopGpuTranslationRequired ?? null,
        surfaceDrawExtensionSurfaceVertexRowsBufferClearStatus:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceVertexRowsBufferClearStatus ?? null,
        surfaceDrawExtensionSurfaceTranslationElapsedMs:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceTranslationElapsedMs ?? null,
        surfaceDrawExtensionSurfaceRenderBridgeBuildElapsedMs:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceRenderBridgeBuildElapsedMs ?? null,
        surfaceDrawExtensionSurfaceRefreshElapsedMs:
          ctx.sphResidentSurfaceDraw?.extensionSurfaceRefreshElapsedMs ?? null,
        surfaceDrawOverlayPolicyStatus: ctx.sphResidentSurfaceDraw?.overlayPolicyStatus
          ?? localState.surfaceOverlayPolicy.status
          ?? null,
        surfaceDrawOverlayPolicyMode: ctx.sphResidentSurfaceDraw?.overlayPolicyMode
          ?? localState.surfaceOverlayPolicy.mode
          ?? null,
        surfaceDrawOverlayPolicyEnabled: Boolean(localState.surfaceOverlayPolicy.enabled),
        surfaceDrawSchema: ctx.sphResidentSurfaceDraw?.schema ?? null,
        surfaceDrawStatus: ctx.sphResidentSurfaceDraw?.status ?? null,
        surfaceDrawReason: ctx.sphResidentSurfaceDraw?.reason ?? null,
        surfaceDrawSourceRenderFieldSchema: ctx.sphResidentSurfaceDraw?.sourceRenderFieldSchema ?? null,
        surfaceDrawSourceSurfaceVertexSchema: ctx.sphResidentSurfaceDraw?.sourceSurfaceVertexSchema ?? null,
        surfaceDrawSurfaceDrawSchema: ctx.sphResidentSurfaceDraw?.surfaceDrawSchema ?? null,
        surfaceDrawSurfaceCount: ctx.sphResidentSurfaceDraw?.surfaceCount ?? 0,
        surfaceDrawActiveSurfaceCount: ctx.sphResidentSurfaceDraw?.activeSurfaceCount ?? null,
        surfaceDrawVertexCount: ctx.sphResidentSurfaceDraw?.vertexCount ?? null,
        surfaceDrawTriangleCount: ctx.sphResidentSurfaceDraw?.triangleCount ?? null,
        surfaceDrawSourceVertexRowCount: ctx.sphResidentSurfaceDraw?.sourceVertexRowCount ?? 0,
        surfaceDrawSourceVertexCounterMode: ctx.sphResidentSurfaceDraw?.sourceVertexCounterMode ?? null,
        surfaceDrawSourceVertexCounterBufferBound: Boolean(ctx.sphResidentSurfaceDraw?.sourceVertexCounterBufferBound),
        surfaceDrawSourceVertexCounterBufferByteLength:
          ctx.sphResidentSurfaceDraw?.sourceVertexCounterBufferByteLength ?? 0,
        surfaceDrawVertexRowsBufferRetained: Boolean(ctx.sphResidentSurfaceDraw?.surfaceVertexRowsBufferRetained),
        surfaceDrawVertexRowsBufferByteLength: ctx.sphResidentSurfaceDraw?.surfaceVertexRowsBufferByteLength ?? 0,
        surfaceDrawRowsBufferRetained: Boolean(ctx.sphResidentSurfaceDraw?.drawRowsBufferRetained),
        surfaceDrawRowsBufferByteLength: ctx.sphResidentSurfaceDraw?.drawRowsBufferByteLength ?? 0,
        surfaceDrawIndirectSchema: ctx.sphResidentSurfaceDraw?.drawIndirectSchema ?? null,
        surfaceDrawIndirectRowStrideUints: ctx.sphResidentSurfaceDraw?.drawIndirectRowStrideUints ?? 0,
        surfaceDrawIndirectRowsBufferRetained: Boolean(ctx.sphResidentSurfaceDraw?.drawIndirectRowsBufferRetained),
        surfaceDrawIndirectRowsBufferByteLength: ctx.sphResidentSurfaceDraw?.drawIndirectRowsBufferByteLength ?? 0,
        surfaceDrawAggregateIndirectRowsBufferRetained: Boolean(
          ctx.sphResidentSurfaceDraw?.drawAggregateIndirectRowsBufferRetained
        ),
        surfaceDrawAggregateIndirectRowsBufferByteLength:
          ctx.sphResidentSurfaceDraw?.drawAggregateIndirectRowsBufferByteLength ?? 0,
        surfaceDrawCompactedVertexRowsBufferRetained: Boolean(ctx.sphResidentSurfaceDraw?.compactedVertexRowsBufferRetained),
        surfaceDrawCompactedVertexRowsBufferByteLength: ctx.sphResidentSurfaceDraw?.compactedVertexRowsBufferByteLength ?? 0,
        surfaceDrawCompactPositionRowsBufferRetained:
          Boolean(ctx.sphResidentSurfaceDraw?.compactPositionRowsBufferRetained),
        surfaceDrawCompactPositionRowsBufferByteLength:
          ctx.sphResidentSurfaceDraw?.compactPositionRowsBufferByteLength ?? 0,
        surfaceDrawCompactPositionRowsBufferRowCount:
          ctx.sphResidentSurfaceDraw?.compactPositionRowsBufferRowCount ?? 0,
        surfaceDrawCompactPositionRowsVertexCount:
          ctx.sphResidentSurfaceDraw?.compactPositionRowsVertexCount ?? 0,
        surfaceDrawCompactPositionRowsStrideFloats:
          ctx.sphResidentSurfaceDraw?.compactPositionRowsStrideFloats ?? 0,
        surfaceDrawCompactPositionRowsStrideBytes:
          ctx.sphResidentSurfaceDraw?.compactPositionRowsStrideBytes ?? 0,
        surfaceDrawCompactPositionRowsFormat:
          ctx.sphResidentSurfaceDraw?.compactPositionRowsFormat ?? null,
        surfaceDrawDirectCompactPositionDraw:
          Boolean(ctx.sphResidentSurfaceDraw?.directCompactPositionDraw),
        surfaceDrawLeaseStatus: ctx.sphResidentSurfaceDraw?.residentBufferLeaseLedgerStatus ?? null,
        surfaceDrawLeaseResourceCount: ctx.sphResidentSurfaceDraw?.residentBufferLeaseResourceCount ?? 0,
        surfaceDrawLeaseActiveCount: ctx.sphResidentSurfaceDraw?.residentBufferLeaseActiveLeaseCount ?? 0,
        surfaceDrawLeaseSummary: localState.surfaceDrawLeaseSummary,
        surfaceDrawReadback: Boolean(ctx.sphResidentSurfaceDraw?.surfaceDrawReadback),
        surfaceDrawSummaryReadback: Boolean(ctx.sphResidentSurfaceDraw?.surfaceDrawSummaryReadback),
        surfaceDrawSummaryReadbackByteLength: ctx.sphResidentSurfaceDraw?.surfaceDrawSummaryReadbackByteLength ?? 0,
        surfaceDrawWorkerOwnedResidentParticleStateProducerPresentationOnly: Boolean(
          ctx.sphResidentSurfaceDraw?.workerOwnedResidentParticleStateProducerPresentationOnly
        ),
        surfaceDrawGpuOnlyHandoff: Boolean(ctx.sphResidentSurfaceDraw?.surfaceDrawGpuOnlyHandoff),
        surfaceDrawGpuOnlyHandoffStatus: ctx.sphResidentSurfaceDraw?.surfaceDrawGpuOnlyHandoffStatus ?? null,
        surfaceDrawGpuOnlyHandoffReason: ctx.sphResidentSurfaceDraw?.surfaceDrawGpuOnlyHandoffReason ?? null,
        surfaceDrawGpuOnlyUpperBoundVertexCount: ctx.sphResidentSurfaceDraw?.surfaceDrawGpuOnlyUpperBoundVertexCount ?? null,
        surfaceDrawGpuOnlyUpperBoundTriangleCount: ctx.sphResidentSurfaceDraw?.surfaceDrawGpuOnlyUpperBoundTriangleCount ?? null,
        surfaceDrawGpuOnlyAggregateIndirectReady: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuOnlyAggregateIndirectReady
        ),
        surfaceDrawGpuOnlyAggregateDrawRangeExact: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuOnlyAggregateDrawRangeExact
        ),
        surfaceDrawGpuOnlyDrawRangeConservative: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuOnlyDrawRangeConservative
        ),
        surfaceDrawGpuBufferHandoffReady: Boolean(ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffReady),
        surfaceDrawGpuBufferHandoffStatus: ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffStatus ?? null,
        surfaceDrawGpuBufferHandoffReason: ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffReason ?? null,
        surfaceDrawGpuBufferHandoffKind: ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffKind ?? null,
        surfaceDrawGpuBufferHandoffInputSchema:
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffInputSchema ?? null,
        surfaceDrawGpuBufferHandoffRequiresSurfaceExtraction: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffRequiresSurfaceExtraction
        ),
        surfaceDrawGpuBufferHandoffSurfaceExtractionInputKind:
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffSurfaceExtractionInputKind ?? null,
        surfaceDrawGpuBufferHandoffSurfaceExtractionInputLayout:
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffSurfaceExtractionInputLayout ?? null,
        surfaceDrawGpuBufferHandoffSurfaceExtractionConsumerKind:
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffSurfaceExtractionConsumerKind ?? null,
        surfaceDrawGpuBufferHandoffSurfaceExtractionRequiredAdapter:
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffSurfaceExtractionRequiredAdapter ?? null,
        surfaceDrawGpuBufferHandoffSurfaceExtractionBridgeStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffSurfaceExtractionBridgeStatus ?? null,
        surfaceDrawGpuBufferHandoffSurfaceExtractionBridgeReason:
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffSurfaceExtractionBridgeReason ?? null,
        surfaceDrawGpuBufferHandoffReadbackMode: ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffReadbackMode ?? null,
        surfaceDrawGpuBufferHandoffNoFullReadback: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffNoFullReadback
        ),
        surfaceDrawGpuBufferHandoffNoSummaryReadback: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffNoSummaryReadback
        ),
        surfaceDrawGpuBufferHandoffUpperBoundVertexCount:
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffUpperBoundVertexCount ?? null,
        surfaceDrawGpuBufferHandoffUpperBoundTriangleCount:
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffUpperBoundTriangleCount ?? null,
        surfaceDrawGpuBufferHandoffConservativeDrawRange: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawGpuBufferHandoffConservativeDrawRange
        ),
        surfaceDrawVisibleGpuConsumerSchema:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerSchema ?? null,
        surfaceDrawVisibleGpuConsumerReady: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerReady
        ),
        surfaceDrawVisibleGpuConsumerStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerStatus ?? null,
        surfaceDrawVisibleGpuConsumerReason:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerReason ?? null,
        surfaceDrawVisibleGpuConsumerInputReady: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerInputReady
        ),
        surfaceDrawVisibleGpuConsumerInputKind:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerInputKind ?? null,
        surfaceDrawVisibleGpuConsumerInputStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerInputStatus ?? null,
        surfaceDrawVisibleGpuConsumerInputSchema:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerInputSchema ?? null,
        surfaceDrawVisibleGpuConsumerRuntimeReady: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerRuntimeReady
        ),
        surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportSelected: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportSelected
        ),
        surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportRoute:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportRoute ?? null,
        surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportThread:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportThread ?? null,
        surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportDeviceScope:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportDeviceScope ?? null,
        surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerSameDeviceMainThreadImportStatus ?? null,
        surfaceDrawVisibleGpuConsumerRenderBridgeMode:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerRenderBridgeMode ?? null,
        surfaceDrawVisibleGpuConsumerRenderBridgeStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerRenderBridgeStatus ?? null,
        surfaceDrawVisibleGpuConsumerRenderBridgeBound: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerRenderBridgeBound
        ),
        surfaceDrawVisibleGpuConsumerRendererCapabilityStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerRendererCapabilityStatus ?? null,
        surfaceDrawVisibleGpuConsumerRendererCapabilityReason:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerRendererCapabilityReason ?? null,
        surfaceDrawVisibleGpuConsumerRendererBackend:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerRendererBackend ?? null,
        surfaceDrawVisibleGpuConsumerVisibleNoReadbackSupported: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerVisibleNoReadbackSupported
        ),
        surfaceDrawVisibleGpuConsumerPixelValidationRequired: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerPixelValidationRequired
        ),
        surfaceDrawVisibleGpuConsumerPixelValidationRequiredForForegroundProof:
          Boolean(
            ctx.sphResidentSurfaceDraw
              ?.surfaceDrawVisibleGpuConsumerPixelValidationRequiredForForegroundProof
          ),
        surfaceDrawVisibleGpuConsumerPixelValidationStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerPixelValidationStatus ?? null,
        surfaceDrawVisibleGpuConsumerPixelValidated: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerPixelValidated
        ),
        surfaceDrawVisibleGpuConsumerValidated: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerValidated
        ),
        surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted: Boolean(
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted
        ),
        surfaceDrawVisibleGpuConsumerForegroundProofValidated: Boolean(
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerForegroundProofValidated
        ),
        surfaceDrawVisibleGpuConsumerSameQueueStructuralSubmissionAdmitted: Boolean(
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerSameQueueStructuralSubmissionAdmitted
        ),
        surfaceDrawVisibleGpuConsumerSameQueueForegroundSubmissionValidated: false,
        surfaceDrawVisibleGpuConsumerOffscreenForegroundValidated: Boolean(
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerOffscreenForegroundValidated
        ),
        surfaceDrawVisibleGpuConsumerBrowserFrameForegroundValidated: Boolean(
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerBrowserFrameForegroundValidated
        ),
        surfaceDrawVisibleGpuConsumerNativeReadbackFallbackValidated: Boolean(
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerNativeReadbackFallbackValidated
        ),
        surfaceDrawVisibleGpuConsumerNativeReadbackSmokeValidationStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerNativeReadbackSmokeValidationStatus ?? null,
        surfaceDrawVisibleGpuConsumerNativeOffscreenValidationStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationStatus ?? null,
        surfaceDrawVisibleGpuConsumerNativeOffscreenValidationNonzeroPixelCount:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationNonzeroPixelCount
          ?? null,
        surfaceDrawVisibleGpuConsumerNativeCandidateForegroundProofKind:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundProofKind
          ?? null,
        surfaceDrawVisibleGpuConsumerNativeCandidateForegroundValidationStatus:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundValidationStatus
          ?? null,
        surfaceDrawVisibleGpuConsumerNativeCandidateForegroundGpuFenceSatisfied:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundGpuFenceSatisfied
          ?? null,
        surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSameQueueSubmissionBoundary:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSameQueueSubmissionBoundary
          ?? null,
        surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSubmittedDrawCount:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundSubmittedDrawCount
          ?? null,
        surfaceDrawVisibleGpuConsumerNativeCandidateForegroundResourceGeneration:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativeCandidateForegroundResourceGeneration
          ?? null,
        surfaceDrawVisibleGpuConsumerNativeActiveResourceGeneration:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativeActiveResourceGeneration
          ?? null,
        surfaceDrawVisibleGpuConsumerNativeOffscreenValidationResourceGeneration:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativeOffscreenValidationResourceGeneration
          ?? null,
        surfaceDrawVisibleGpuConsumerNativePixelValidationSource:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativePixelValidationSource
          ?? null,
        surfaceDrawVisibleGpuConsumerNativePixelValidationNonzeroPixelCount:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativePixelValidationNonzeroPixelCount
          ?? null,
        surfaceDrawVisibleGpuConsumerNativePixelValidationResourceGeneration:
          ctx.sphResidentSurfaceDraw
            ?.surfaceDrawVisibleGpuConsumerNativePixelValidationResourceGeneration
          ?? null,
        surfaceDrawVisibleGpuConsumerNativeDeviceMapSmokeStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerNativeDeviceMapSmokeStatus ?? null,
        surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeStatus:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeStatus ?? null,
        surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeReason:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerNativeDeviceTextureReadbackSmokeReason ?? null,
        surfaceDrawVisibleGpuConsumerNativeValidationBlockerFamily:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerNativeValidationBlockerFamily ?? null,
        surfaceDrawVisibleGpuConsumerNativeTextureReadbackUnavailable:
          ctx.sphResidentSurfaceDraw?.surfaceDrawVisibleGpuConsumerNativeTextureReadbackUnavailable ?? null,
        fullSurfaceDrawReadback: Boolean(ctx.sphResidentSurfaceDraw?.fullSurfaceDrawReadback),
        surfaceDrawReadbackMode: ctx.sphResidentSurfaceDraw?.readbackMode ?? null,
        surfaceDrawCompactionMode: ctx.sphResidentSurfaceDraw?.compactionMode ?? null,
        surfaceDrawDiagnosticOnly: Boolean(ctx.sphResidentSurfaceDraw?.diagnosticOnly),
        surfaceDrawDiagnosticOnlyMode: ctx.sphResidentSurfaceDraw?.diagnosticMode ?? null,
        surfaceDrawInputBuffersReleased: Boolean(ctx.sphResidentSurfaceDraw?.surfaceDrawInputBuffersReleased),
        surfaceDrawVisibleRenderSource: ctx.sphResidentSurfaceDraw?.visibleRenderSource ?? null,
        surfaceDrawVisibleRendererBridge: ctx.sphResidentSurfaceDraw?.visibleRendererBridge ?? null,
        surfaceDrawRenderBridgeSchema: ctx.sphResidentSurfaceDraw?.renderBridgeSchema ?? null,
        surfaceDrawRenderBridgeStatus: ctx.sphResidentSurfaceDraw?.renderBridgeStatus ?? null,
        surfaceDrawRenderBridgeReason: ctx.sphResidentSurfaceDraw?.renderBridgeReason ?? null,
        surfaceDrawRenderBridgeCapabilitySchema: ctx.sphResidentSurfaceDraw?.renderBridgeCapabilitySchema ?? null,
        surfaceDrawRenderBridgeCapabilityStatus: ctx.sphResidentSurfaceDraw?.renderBridgeCapabilityStatus ?? null,
        surfaceDrawRenderBridgeCapabilityReason: ctx.sphResidentSurfaceDraw?.renderBridgeCapabilityReason ?? null,
        surfaceDrawRenderBridgeRendererBackend: ctx.sphResidentSurfaceDraw?.renderBridgeRendererBackend ?? ctx.scene.userData.sphRendererBackend ?? null,
        surfaceDrawRenderBridgeBackendBufferBindingAvailable: Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeBackendBufferBindingAvailable),
        surfaceDrawRenderBridgeSameDeviceGpuBufferGeometrySupported: Boolean(
          ctx.sphResidentSurfaceDraw?.renderBridgeSameDeviceGpuBufferGeometrySupported
        ),
        surfaceDrawRenderBridgeVisibleNoReadbackSupported: Boolean(
          ctx.sphResidentSurfaceDraw?.renderBridgeVisibleNoReadbackSupported
        ),
        surfaceDrawRenderBridgeRequestedThreeCompactReadbackBridge: Boolean(
          ctx.sphResidentSurfaceDraw?.renderBridgeRequestedThreeCompactReadbackBridge
        ),
        surfaceDrawRenderBridgeFrameCount: ctx.sphResidentSurfaceDraw?.renderBridgeFrameCount ?? 0,
        surfaceDrawRenderBridgeLastRenderStatus: ctx.sphResidentSurfaceDraw?.renderBridgeLastRenderStatus ?? null,
        surfaceDrawRenderBridgeThreeMeshCount: ctx.sphResidentSurfaceDraw?.renderBridgeThreeMeshCount ?? 0,
        surfaceDrawRenderBridgeThreeGeometryByteLength: ctx.sphResidentSurfaceDraw?.renderBridgeThreeGeometryByteLength ?? 0,
        surfaceDrawRenderBridgeEngineIntegration: ctx.sphResidentSurfaceDraw?.renderBridgeEngineIntegration
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.engineIntegration
          ?? null,
        surfaceDrawRenderBridgeExternalGpuBufferGeometry:
          Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeExternalGpuBufferGeometry),
        surfaceDrawRenderBridgeExternalGpuBufferByteLength:
          ctx.sphResidentSurfaceDraw?.renderBridgeExternalGpuBufferByteLength ?? 0,
        surfaceDrawRenderBridgeExternalGpuBufferInputLayout:
          ctx.sphResidentSurfaceDraw?.renderBridgeExternalGpuBufferInputLayout ?? null,
        surfaceDrawRenderBridgeExternalGpuBufferVertexRowStrideFloats:
          ctx.sphResidentSurfaceDraw?.renderBridgeExternalGpuBufferVertexRowStrideFloats ?? 0,
        surfaceDrawRenderBridgeExternalGpuBufferNormalAttribute:
          Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeExternalGpuBufferNormalAttribute),
        surfaceDrawRenderBridgeExternalGpuBufferNormalAttributeDisabledReason:
          ctx.sphResidentSurfaceDraw?.renderBridgeExternalGpuBufferNormalAttributeDisabledReason ?? null,
        surfaceDrawRenderBridgeExternalGpuBufferIndirect:
          Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeExternalGpuBufferIndirect),
        surfaceDrawRenderBridgeExternalGpuBufferIndirectRuntimeValidated:
          Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeExternalGpuBufferIndirectRuntimeValidated),
        surfaceDrawRenderBridgeExternalGpuBufferIndirectDisabledReason:
          ctx.sphResidentSurfaceDraw?.renderBridgeExternalGpuBufferIndirectDisabledReason ?? null,
        surfaceDrawRenderBridgeCompactPositionDirectInput:
          Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeCompactPositionDirectInput),
        surfaceDrawRenderBridgeCompactPositionDirectInputByteLength:
          ctx.sphResidentSurfaceDraw?.renderBridgeCompactPositionDirectInputByteLength ?? 0,
        surfaceDrawRenderBridgeCompactPositionDirectInputVertexCount:
          ctx.sphResidentSurfaceDraw?.renderBridgeCompactPositionDirectInputVertexCount ?? 0,
        surfaceDrawRenderBridgeNativeWebGpuSurfaceConsumer:
          Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeNativeWebGpuSurfaceConsumer),
        surfaceDrawRenderBridgeNativeWebGpuSurfaceConsumerEngineIntegration:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeWebGpuSurfaceConsumerEngineIntegration ?? null,
        surfaceDrawRenderBridgeNativeWebGpuSurfaceConsumerRuntimeValidated:
          Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeNativeWebGpuSurfaceConsumerRuntimeValidated),
        surfaceDrawRenderBridgeNativeWebGpuSurfaceConsumerPixelValidationStatus:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeWebGpuSurfaceConsumerPixelValidationStatus ?? null,
        surfaceDrawRenderBridgeNativeWebGpuSurfaceConsumerOffscreenValidationStatus:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeWebGpuSurfaceConsumerOffscreenValidationStatus ?? null,
        surfaceDrawRenderBridgeOffscreenValidationStatus:
          ctx.sphResidentSurfaceDraw?.renderBridgeOffscreenValidationStatus ?? null,
        surfaceDrawRenderBridgeOffscreenValidationReason:
          ctx.sphResidentSurfaceDraw?.renderBridgeOffscreenValidationReason ?? null,
        surfaceDrawRenderBridgeOffscreenValidationSample:
          Array.isArray(ctx.sphResidentSurfaceDraw?.renderBridgeOffscreenValidationSample)
            ? [...ctx.sphResidentSurfaceDraw.renderBridgeOffscreenValidationSample]
            : null,
        surfaceDrawRenderBridgeOffscreenValidationNonzeroPixelCount:
          ctx.sphResidentSurfaceDraw?.renderBridgeOffscreenValidationNonzeroPixelCount ?? null,
        surfaceDrawRenderBridgeOffscreenValidationPixelCount:
          ctx.sphResidentSurfaceDraw?.renderBridgeOffscreenValidationPixelCount ?? null,
        surfaceDrawRenderBridgeOffscreenValidationWidth:
          ctx.sphResidentSurfaceDraw?.renderBridgeOffscreenValidationWidth ?? null,
        surfaceDrawRenderBridgeOffscreenValidationHeight:
          ctx.sphResidentSurfaceDraw?.renderBridgeOffscreenValidationHeight ?? null,
        surfaceDrawRenderBridgeOffscreenValidationAttemptCount:
          ctx.sphResidentSurfaceDraw?.renderBridgeOffscreenValidationAttemptCount ?? null,
        surfaceDrawRenderBridgeNativeSurfaceValidationCadenceStatus:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeSurfaceValidationCadenceStatus
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.nativeSurfaceValidationCadenceStatus
          ?? null,
        surfaceDrawRenderBridgeNativeSurfaceValidationCadenceReason:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeSurfaceValidationCadenceReason
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.nativeSurfaceValidationCadenceReason
          ?? null,
        surfaceDrawRenderBridgeNativeSurfaceValidationEncoderRequired:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeSurfaceValidationEncoderRequired
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.nativeSurfaceValidationEncoderRequired
          ?? null,
        surfaceDrawRenderBridgeNativeSurfaceValidationScope:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeSurfaceValidationScope
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.nativeSurfaceValidationScope
          ?? null,
        surfaceDrawRenderBridgeNativeSurfaceReadbackSmokeValidationNeeded:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeSurfaceReadbackSmokeValidationNeeded
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.nativeSurfaceReadbackSmokeValidationNeeded
          ?? null,
        surfaceDrawRenderBridgeNativeSurfaceOffscreenValidationEligible:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeSurfaceOffscreenValidationEligible
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.nativeSurfaceOffscreenValidationEligible
          ?? null,
        surfaceDrawRenderBridgeNativeSurfaceOffscreenValidationNeeded:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeSurfaceOffscreenValidationNeeded
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.nativeSurfaceOffscreenValidationNeeded
          ?? null,
        surfaceDrawRenderBridgeNativeSurfaceOffscreenValidationSkippedReason:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeSurfaceOffscreenValidationSkippedReason
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.nativeSurfaceOffscreenValidationSkippedReason
          ?? null,
        surfaceDrawRenderBridgeReused: Boolean(
          ctx.sphResidentSurfaceDraw?.renderBridgeReused
          || ctx.sphResidentSurfaceDrawRenderBridge?.threeRenderBridgeReused
        ),
        surfaceDrawRenderBridgeUpdateCount: ctx.sphResidentSurfaceDraw?.renderBridgeUpdateCount
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.updateCount
          ?? 0,
        surfaceDrawRenderBridgeNativeSurfaceReuseStatus:
          ctx.sphResidentSurfaceDraw?.renderBridgeNativeSurfaceReuseStatus
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.nativeSurfaceRenderBridgeReuseStatus
          ?? null,
        surfaceDrawRenderBridgeRenderRowsBufferRetained: Boolean(
          ctx.sphResidentSurfaceDraw?.renderBridgeRenderRowsBufferRetained
        ),
        surfaceDrawRenderBridgeRenderRowsBufferByteLength: ctx.sphResidentSurfaceDraw?.renderBridgeRenderRowsBufferByteLength ?? 0,
        surfaceDrawRenderBridgeDrawOrderingPolicy: ctx.sphResidentSurfaceDraw?.renderBridgeDrawOrderingPolicy ?? null,
        surfaceDrawRenderBridgeDrawOrderCount: ctx.sphResidentSurfaceDraw?.renderBridgeDrawOrderCount ?? 0,
        surfaceDrawRenderBridgeDrawOrderSurfaceIndices: [...(ctx.sphResidentSurfaceDraw?.renderBridgeDrawOrderSurfaceIndices || [])],
        surfaceDrawRenderBridgeDrawOrderIndirectOffsets: [...(ctx.sphResidentSurfaceDraw?.renderBridgeDrawOrderIndirectOffsets || [])],
        surfaceDrawRenderBridgeCanvasWidth: ctx.sphResidentSurfaceDraw?.renderBridgeCanvasWidth ?? null,
        surfaceDrawRenderBridgeCanvasHeight: ctx.sphResidentSurfaceDraw?.renderBridgeCanvasHeight ?? null,
        surfaceDrawRenderBridgeCanvasCssWidth: ctx.sphResidentSurfaceDraw?.renderBridgeCanvasCssWidth ?? null,
        surfaceDrawRenderBridgeCanvasCssHeight: ctx.sphResidentSurfaceDraw?.renderBridgeCanvasCssHeight ?? null,
        surfaceDrawRenderBridgeCanvasClientWidth: ctx.sphResidentSurfaceDraw?.renderBridgeCanvasClientWidth ?? null,
        surfaceDrawRenderBridgeCanvasClientHeight: ctx.sphResidentSurfaceDraw?.renderBridgeCanvasClientHeight ?? null,
        surfaceDrawRenderBridgeDevicePixelRatio: ctx.sphResidentSurfaceDraw?.renderBridgeDevicePixelRatio ?? null,
        surfaceDrawRenderBridgeCanvasResizePixelRatio:
          ctx.sphResidentSurfaceDraw?.renderBridgeCanvasResizePixelRatio ?? null,
        surfaceDrawRenderBridgeConfiguredCanvasWidth:
          ctx.sphResidentSurfaceDraw?.renderBridgeConfiguredCanvasWidth ?? null,
        surfaceDrawRenderBridgeConfiguredCanvasHeight:
          ctx.sphResidentSurfaceDraw?.renderBridgeConfiguredCanvasHeight ?? null,
        surfaceDrawRenderBridgeContextConfigureCount:
          ctx.sphResidentSurfaceDraw?.renderBridgeContextConfigureCount ?? null,
        surfaceDrawRenderBridgeLastContextConfigureReason:
          ctx.sphResidentSurfaceDraw?.renderBridgeLastContextConfigureReason ?? null,
        surfaceDrawRenderBridgeLastNativeContextReconfigured:
          ctx.sphResidentSurfaceDraw?.renderBridgeLastNativeContextReconfigured ?? null,
        surfaceDrawRenderBridgeLastDrawOrderCount: ctx.sphResidentSurfaceDraw?.renderBridgeLastDrawOrderCount ?? null,
        surfaceDrawRenderBridgePrimarySurfaceIndex:
          ctx.sphResidentSurfaceDraw?.renderBridgePrimarySurfaceIndex ?? null,
        surfaceDrawRenderBridgePrimaryBoundsCenterM:
          ctx.sphResidentSurfaceDraw?.renderBridgePrimaryBoundsCenterM ?? null,
        surfaceDrawRenderBridgePrimaryBoundsRadiusM:
          ctx.sphResidentSurfaceDraw?.renderBridgePrimaryBoundsRadiusM ?? null,
        surfaceDrawRenderBridgePrimaryBoundsClipCenter:
          ctx.sphResidentSurfaceDraw?.renderBridgePrimaryBoundsClipCenter ?? null,
        surfaceDrawRenderBridgePrimaryBoundsClipW:
          ctx.sphResidentSurfaceDraw?.renderBridgePrimaryBoundsClipW ?? null,
        surfaceDrawRenderBridgePrimaryBoundsNdcCenter:
          ctx.sphResidentSurfaceDraw?.renderBridgePrimaryBoundsNdcCenter ?? null,
        surfaceDrawRenderBridgePrimaryBoundsInFront:
          ctx.sphResidentSurfaceDraw?.renderBridgePrimaryBoundsInFront ?? null,
        surfaceDrawRenderBridgePrimaryBoundsCenterInsideClip:
          ctx.sphResidentSurfaceDraw?.renderBridgePrimaryBoundsCenterInsideClip ?? null,
        surfaceDrawRenderBridgePrimaryBoundsMaybeVisible:
          ctx.sphResidentSurfaceDraw?.renderBridgePrimaryBoundsMaybeVisible ?? null,
        surfaceDrawRenderBridgeDepthPolicy: ctx.sphResidentSurfaceDraw?.renderBridgeDepthPolicy ?? null,
        surfaceDrawRenderBridgeDepthAttachmentFormat: ctx.sphResidentSurfaceDraw?.renderBridgeDepthAttachmentFormat ?? null,
        surfaceDrawRenderBridgeDepthAttachmentReady: Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeDepthAttachmentReady),
        surfaceDrawRenderBridgeTransparencyCompositeMode: ctx.sphResidentSurfaceDraw?.renderBridgeTransparencyCompositeMode ?? null,
        surfaceDrawRenderBridgeOitAccumFormat: ctx.sphResidentSurfaceDraw?.renderBridgeOitAccumFormat ?? null,
        surfaceDrawRenderBridgeOitRevealFormat: ctx.sphResidentSurfaceDraw?.renderBridgeOitRevealFormat ?? null,
        surfaceDrawRenderBridgeOitTargetsReady: Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeOitTargetsReady),
        surfaceDrawRenderBridgeLastOpaqueDrawCount: ctx.sphResidentSurfaceDraw?.renderBridgeLastOpaqueDrawCount ?? 0,
        surfaceDrawRenderBridgeLastTransparentDrawCount: ctx.sphResidentSurfaceDraw?.renderBridgeLastTransparentDrawCount ?? 0,
        surfaceDrawRenderBridgeOpticalRenderSource: ctx.sphResidentSurfaceDraw?.renderBridgeOpticalRenderSource ?? null,
        surfaceDrawRenderBridgeOpticalRecordCount: ctx.sphResidentSurfaceDraw?.renderBridgeOpticalRecordCount ?? 0,
        surfaceDrawRenderBridgeOpticalRecordStrideFloats: ctx.sphResidentSurfaceDraw?.renderBridgeOpticalRecordStrideFloats ?? 0,
        surfaceDrawRenderBridgeOpticalSpectralSampleCount: ctx.sphResidentSurfaceDraw?.renderBridgeOpticalSpectralSampleCount ?? 0,
        surfaceDrawRenderBridgeOpticalSpectralSampleStrideFloats: ctx.sphResidentSurfaceDraw?.renderBridgeOpticalSpectralSampleStrideFloats ?? 0,
        surfaceDrawRenderBridgeParticleRenderMode:
          ctx.sphResidentSurfaceDraw?.renderBridgeParticleRenderMode ?? null,
        surfaceDrawRenderBridgeSphereMaterialKeys: [...(ctx.sphResidentSurfaceDraw?.renderBridgeSphereMaterialKeys || [])],
        surfaceDrawRenderBridgeSphereMaterialSummaries:
          Array.isArray(ctx.sphResidentSurfaceDraw?.renderBridgeSphereMaterialSummaries)
            ? ctx.sphResidentSurfaceDraw.renderBridgeSphereMaterialSummaries.map((summary) => ({ ...summary }))
            : [],
        surfaceDrawRenderBridgeSphereSizingMode:
          ctx.sphResidentSurfaceDraw?.renderBridgeSphereSizingMode ?? null,
        surfaceDrawRenderBridgeSphereVariableSize:
          Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeSphereVariableSize),
        surfaceDrawRenderBridgeSpherePbrMaterialSource:
          ctx.sphResidentSurfaceDraw?.renderBridgeSpherePbrMaterialSource ?? null,
        surfaceDrawRenderBridgeSphereClosurePbr:
          Boolean(ctx.sphResidentSurfaceDraw?.renderBridgeSphereClosurePbr),
        surfaceDrawRenderBridgeSphereTransmissionProxyCount: ctx.sphResidentSurfaceDraw?.renderBridgeSphereTransmissionProxyCount ?? 0,
        surfaceDrawRenderBridgeSphereFallbackColorCount: ctx.sphResidentSurfaceDraw?.renderBridgeSphereFallbackColorCount ?? 0,
        surfaceDrawRenderBridgeSphereMetallicVisibilityProxyCount:
          ctx.sphResidentSurfaceDraw?.renderBridgeSphereMetallicVisibilityProxyCount ?? 0,
        surfaceDrawRenderBridgeSphereMaterialRendererProxyCount:
          ctx.sphResidentSurfaceDraw?.renderBridgeSphereMaterialRendererProxyCount ?? 0,
        surfaceDrawRenderBridgeSphereGeometryProxyCount: ctx.sphResidentSurfaceDraw?.renderBridgeSphereGeometryProxyCount ?? 0,
        surfaceDrawRenderBridgeSphereReusedMeshCount: ctx.sphResidentSurfaceDraw?.renderBridgeSphereReusedMeshCount ?? 0,
        surfaceDrawRenderBridgeSphereCreatedMeshCount: ctx.sphResidentSurfaceDraw?.renderBridgeSphereCreatedMeshCount ?? 0,
        surfaceDrawRenderBridgeSphereDisposedMeshCount: ctx.sphResidentSurfaceDraw?.renderBridgeSphereDisposedMeshCount ?? 0,
        surfaceDrawRenderBridgeMinParticleRadiusM: ctx.sphResidentSurfaceDraw?.renderBridgeMinParticleRadiusM ?? null,
        surfaceDrawRenderBridgeMaxParticleRadiusM: ctx.sphResidentSurfaceDraw?.renderBridgeMaxParticleRadiusM ?? null,
        surfaceDrawRenderBridgeTemporalSwapPolicy: ctx.sphResidentSurfaceDraw?.renderBridgeTemporalSwapPolicy
          ?? ctx.sphResidentSurfaceDrawRenderBridge?.temporalSwapPolicy
          ?? null,
        surfaceDrawRenderBridgeRetainedPreviousOverlay: Boolean(
          ctx.sphResidentSurfaceDraw?.renderBridgeRetainedPreviousOverlay
          || ctx.sphResidentSurfaceDrawRenderBridge?.retainedPreviousOverlay
        ),
        ...ctx.peerComputeRenderOwnershipPolicyRenderStateFields(),
        ...ctx.workerOffscreenPresentationRenderStateFields(),
        ...ctx.workerOffscreenRenderRowsRenderStateFields(),
        ...ctx.workerOffscreenRetainedGpuBufferHandoffRenderStateFields(),
        ...ctx.workerOffscreenResidentStageRenderStateFields(),
        renderRowsBufferRetained: Boolean(localState.renderRowsExecution.renderRowsBufferRetained),
        renderRowsBufferByteLength: localState.renderRowsExecution.renderRowsBufferByteLength ?? 0,
        productEventCount: localState.productEventCount,
        productEventCountAuthority:
          localState.renderFieldExecution?.productEventCountAuthority ?? null,
        productEventControlAuthentication:
          localState.renderFieldExecution?.productEventControlAuthentication ?? null,
        productEventControlHostObserved:
          localState.renderFieldExecution?.productEventControlHostObserved ?? null,
        productEventRowCapacity:
          localState.renderFieldExecution?.productEventRowCapacity
          ?? localState.residentProductMass?.productEventRowCapacity
          ?? localState.productEventCount,
        productEventCountHostKnown:
          localState.renderFieldExecution?.productEventCountHostKnown ?? true,
        productEventCountAuthorityGeneration:
          localState.residentProductMass?.productEventLiveCountAuthority?.generation
          ?? null,
        productEventCountAuthoritySeal:
          localState.residentProductMass?.productEventLiveCountAuthority?.seal ?? null,
        productEventBufferBound: Boolean(localState.renderFieldExecution?.productEventBufferBound),
        productEventBufferByteLength: localState.renderFieldExecution?.productEventBufferByteLength ?? 0,
        residentProductMassStatus: localState.residentProductMass?.status ?? null,
        residentProductMassEosCouplingStatus: localState.residentProductMass?.eosCouplingStatus ?? null,
        productEventSurfaceCount: localState.productEventSurfaceBatches.length,
        productEventSurfaceKeys: localState.productEventSurfaceBatches.map((batch) => batch.surfaceKey),
        compactRenderReadback: Boolean(localState.renderRowsExecution.compactRenderReadback),
        normalHotLoopReadbackFree: Boolean(
          localState.renderRowsExecution.normalHotLoopReadbackFree
          && localState.renderFieldExecution?.normalHotLoopReadbackFree
          && ctx.sphResidentSurfaceDraw?.surfaceDrawReadback === false
        ),
        residentSurfaceTableStatus: ctx.sphResidentRenderSurfaceState?.status ?? null,
        residentSurfaceTableSurfaceCount: ctx.sphResidentRenderSurfaceState?.surfaceTableSurfaceCount ?? 0,
        residentSurfaceTableTotalFieldCells: ctx.sphResidentRenderSurfaceState?.surfaceTableTotalFieldCells ?? 0,
        materialKeys: [...new Set([
          ...localState.fieldBatches.map((batch) => batch.material),
          ...localState.decodedMaterialKeys,
          ...Object.keys(localState.materialProperties || {})
        ].filter(Boolean))],
        phaseKeys: [...new Set([
          ...localState.fieldBatches.map((batch) => batch.phase),
          ...localState.decodedPhaseKeys
        ].filter(Boolean))],
        gasPressureSummaryStatus: localState.renderGasPressureSummary?.status ?? localState.gasPressureSummary?.status ?? null,
        gasPressureSummarySource: localState.renderGasPressureSummary?.source ?? localState.gasPressureSummary?.source ?? null,
        gasPressureSummaryInputStatus: localState.gasPressureSummary?.status ?? null,
        gasPressureSummaryInputSource: localState.gasPressureSummary?.source ?? null,
        residentPressureOpticalStateApplied: localState.fieldBatches
          .some((batch) => Boolean(batch?.descriptor?.opticalState)),
        materialInterfaceField: localState.materialInterfaceFieldSummary,
        materialInterfaceFieldSchema: localState.materialInterfaceField?.schema ?? null,
        materialInterfaceFieldStatus: localState.materialInterfaceField?.status ?? null,
        materialInterfaceReadySurfaceCount: localState.materialInterfaceField?.readySurfaceCount ?? 0,
        materialInterfaceTotalSurfaceAreaM2: localState.materialInterfaceField?.totalSurfaceAreaM2 ?? 0,
        ...localState.pressureInterfaceStateFields,
        gpuAuthoritativeState: true,
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
}

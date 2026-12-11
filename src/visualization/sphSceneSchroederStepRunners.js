// Extracted pure leaf module from src/visualization/sphPhaseScene.js.

import {
  ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA
} from '../../ulg-gpu-abi/src/index.js';
import {
  tagWebGpuBufferDevice
} from '../runtime/sph/sphGpuDeviceIdentity.js';
import {
  createGpuReadbackTelemetry,
  mergeGpuReadbackTelemetry
} from '../runtime/sph/sphGpuReadbackTelemetry.js';
import {
  SPH_GPU_REACTION_PRODUCT_PLACEMENT_SUMMARY_FLOATS
} from '../runtime/sph/sphReactionGpuSummary.js';
import {
  deferSubmittedWorkCleanup
} from '../runtime/webgpuComputeLayout.js';

export const compactSchroederSuccessorEpochEvidenceForSceneRecord = (ctx, localState, 
          sourceFamily = null
        ) => {
          if (
            !sourceFamily
            || typeof sourceFamily !== 'object'
            || !ctx.isFinalizedSchroederSpatialSuccessorSourceFamily(sourceFamily)
          ) return null;
          // Keep benchmark evidence scalar-only.  The source family owns live
          // GPU buffers and remains module-private; this compact record only
          // preserves the authenticated public epoch lineage needed to explain
          // a reaction-placement position-epoch floor.
          return {
            schema: sourceFamily.schema ?? null,
            status: sourceFamily.status ?? null,
            ready: sourceFamily.ready === true,
            admitted: sourceFamily.admitted === true,
            authenticated: sourceFamily.authenticated === true,
            deviceId: sourceFamily.deviceId ?? null,
            sourceFamily: sourceFamily.sourceFamily ?? null,
            sourceFamilyRole: sourceFamily.sourceFamilyRole ?? null,
            publicationAuthority: sourceFamily.publicationAuthority ?? null,
            exactBufferFamilyAuthenticated:
              sourceFamily.exactBufferFamilyAuthenticated === true,
            storageAllocationAuthenticated:
              sourceFamily.storageAllocationAuthenticated === true,
            topologyTransitionAuthenticated:
              sourceFamily.topologyTransitionAuthenticated === true,
            sourceGenerationId: sourceFamily.sourceGenerationId ?? null,
            ancestorSpatialGenerationId:
              sourceFamily.ancestorSpatialGenerationId ?? null,
            positionAuthority: sourceFamily.positionAuthority ?? null,
            positionEpochFloorAuthenticated:
              sourceFamily.positionEpochFloorAuthenticated === true,
            positionEpochFloor: sourceFamily.positionEpochFloor ?? null,
            positionTransitionAuthenticated:
              sourceFamily.positionTransitionAuthenticated === true,
            positionChanged: sourceFamily.positionChanged === true,
            sourceEpochIdentity:
              localState.compactSchroederSuccessorEpochIdentityForScene(
                sourceFamily.sourceEpochIdentity
              ),
            successorEpochIdentity:
              localState.compactSchroederSuccessorEpochIdentityForScene(
                sourceFamily.successorEpochIdentity
              )
          };
        };

export const compactSchroederSameLevelMechanicsForSceneRecord = (ctx, localState, result = null) => {
          if (!result) return null;
          const successorEpochEvidence =
            compactSchroederSuccessorEpochEvidenceForSceneRecord(ctx, localState, 
              result.schroederSpatialSuccessorSourceFamily
              ?? result.residentStep?.schroederSpatialSuccessorSourceFamily
              ?? null
            );
          const readbackTelemetry =
            ctx.compactPageVisibleGpuReadbackTelemetry(result);
          return {
            schema: result.schema ?? null,
            status: result.status ?? null,
            backend: result.backend ?? null,
            readbackMode: result.readbackMode ?? null,
            selectedLevel: result.selectedLevel ?? null,
            phaseVolumeSurfaceStressSubmission:
              ctx.compactPhaseVolumeSurfaceStressSubmissionForScene(
                result.residentStep
              ),
            mechanicsGridSpacingM: result.mechanicsGridSpacingM ?? null,
            nativeGridSpacingM: result.nativeGridSpacingM ?? null,
            readbackTelemetrySchema:
              result.readbackTelemetrySchema ?? null,
            readbackTelemetryScope:
              result.readbackTelemetryScope ?? null,
            ...readbackTelemetry,
            fullParticleReadbackPerformed:
              result.fullParticleReadbackPerformed === true,
            fullParticleReadbackFree:
              result.fullParticleReadbackFree === true,
            residentContinuationReady:
              result.residentContinuationReady === true,
            mechanicsFieldPairV2Enabled:
              result.mechanicsFieldPairV2Enabled === true,
            mechanicsFieldConstructionMode:
              result.mechanicsFieldConstructionMode ?? null,
            canonicalEpochControllerSummary:
              result.twoLevelMechanics
                ?.canonicalEpochControllerSummary ?? null,
            spatialEpochGeneration: result.spatialEpochGeneration ? {
              schema: result.spatialEpochGeneration.schema ?? null,
              status: result.spatialEpochGeneration.status ?? null,
              reason: result.spatialEpochGeneration.reason ?? null,
              ready: result.spatialEpochGeneration.ready === true,
              selected: result.spatialEpochGeneration.selected === true,
              mechanicsFieldPairV2Enabled:
                result.spatialEpochGeneration.mechanicsFieldPairV2Enabled === true,
              mechanicsFieldConstructionMode:
                result.spatialEpochGeneration.mechanicsFieldConstructionMode ?? null,
              mechanicsFieldTopologySuccessorCount:
                result.spatialEpochGeneration
                  .mechanicsFieldTopologySuccessorCount ?? 0,
              generationId: result.spatialEpochGeneration.generationId ?? null,
              storageGeneration: result.spatialEpochGeneration.storageGeneration ?? null,
              positionEpoch: result.spatialEpochGeneration.positionEpoch ?? null,
              topologyEpoch: result.spatialEpochGeneration.topologyEpoch ?? null,
              directoryBuildCount:
                result.spatialEpochGeneration.directoryBuildCount ?? 0,
              privateLookupBuildCount:
                result.spatialEpochGeneration.privateLookupBuildCount ?? 0,
              runtimeCapacity: result.spatialEpochGeneration.runtimeCapacity ?? null,
              directArenaCount:
                result.spatialEpochGeneration.directArenaCount ?? null,
              arenaCapacity: result.spatialEpochGeneration.arenaCapacity ?? null,
              runtimeCacheHit: result.spatialEpochGeneration.runtimeCacheHit === true,
              backpressureWaitCount:
                result.spatialEpochGeneration.backpressureWaitCount ?? 0,
              backpressureWaitMs:
                result.spatialEpochGeneration.backpressureWaitMs ?? 0,
              backpressureStatus:
                result.spatialEpochGeneration.backpressureStatus ?? null,
              releaseScheduled:
                result.spatialEpochGeneration.releaseScheduled === true,
              releaseStatus: result.spatialEpochGeneration.releaseStatus ?? null
            } : null,
            spatialEpochTransaction: result.spatialEpochTransaction ? {
              schema: result.spatialEpochTransaction.schema ?? null,
              status: result.spatialEpochTransaction.status ?? null,
              state: result.spatialEpochTransaction.state ?? null,
              generationId: result.spatialEpochTransaction.generationId ?? null,
              deviceId: result.spatialEpochTransaction.deviceId ?? null,
              epochIdentity: result.spatialEpochTransaction.epochIdentity
                ? { ...result.spatialEpochTransaction.epochIdentity }
                : null,
              requiredReaderIds: [
                ...(result.spatialEpochTransaction.requiredReaderIds || [])
              ],
              admittedReaders: Array.isArray(
                result.spatialEpochTransaction.admittedReaders
              )
                ? result.spatialEpochTransaction.admittedReaders.map(
                  (reader) => ({ ...reader })
                )
                : [],
              proposalSeal: result.spatialEpochTransaction.proposalSeal
                ? { ...result.spatialEpochTransaction.proposalSeal }
                : null,
              commitStatus:
                result.spatialEpochTransaction.commitStatus ?? null,
              nextStateBufferRetained:
                result.spatialEpochTransaction.nextStateBufferRetained === true,
              abortReason: result.spatialEpochTransaction.abortReason ?? null,
              releaseFailureReason:
                result.spatialEpochTransaction.releaseFailureReason ?? null,
              legacyLookupRecords: Array.isArray(
                result.spatialEpochTransaction.legacyLookupRecords
              )
                ? result.spatialEpochTransaction.legacyLookupRecords.map(
                  (record) => ({ ...record })
                )
                : [],
              counters: result.spatialEpochTransaction.counters
                ? { ...result.spatialEpochTransaction.counters }
                : null,
              successorEpochEvidence
            } : null,
            successorEpochEvidence,
            activeNodeConsumerStatus: result.activeNodeConsumerStatus ?? null,
            activeNodeIndexStatus: result.activeNodeIndexStatus ?? null,
            activeNodeSortedIndexStatus: result.activeNodeSortedIndexStatus ?? null,
            phaseVolumeMigrationStatus: result.phaseVolumeMigrationStatus ?? null,
            phaseVolumeMigrationParticleCount:
              result.phaseVolumeMigration?.particleCount ?? null,
            phaseVolumeLevelUpdateStatus: result.phaseVolumeLevelUpdateStatus ?? null,
            phaseVolumeLevelUpdateConsumerStatus:
              result.phaseVolumeLevelUpdateConsumerStatus ?? null,
            phaseVolumeLevelUpdateRetainedBuffer:
              result.phaseVolumeLevelUpdateRetainedBuffer === true,
            phaseVolumeLevelUpdateRowCount:
              result.phaseVolumeLevelUpdateRowCount ?? 0,
            phaseVolumeAssignmentOverlayStatus: result.phaseVolumeAssignmentOverlayStatus ?? null,
            phaseVolumeAssignmentOverlayConsumerStatus:
              result.phaseVolumeAssignmentOverlayConsumerStatus ?? null,
            phaseVolumeAssignmentOverlayEnabled:
              result.phaseVolumeAssignmentOverlayEnabled === true,
            phaseVolumeAssignmentOverlayIndexRequired:
              result.phaseVolumeAssignmentOverlayIndexRequired === true,
            phaseVolumeAssignmentOverlayIndexEnabled:
              result.phaseVolumeAssignmentOverlayIndexEnabled === true,
            phaseVolumeLevelSelectionSource:
              result.phaseVolumeLevelSelectionSource ?? null,
            phaseVolumeAssignmentOverlayFeedbackStatus:
              result.phaseVolumeAssignmentOverlayFeedbackStatus ?? null,
            phaseVolumeAssignmentOverlayFeedbackReady:
              result.phaseVolumeAssignmentOverlayFeedbackReady === true,
            phaseVolumeAssignmentOverlayFeedbackRows:
              result.phaseVolumeAssignmentOverlayFeedback?.levelUpdateRowCount ?? 0,
            phaseVolumeNextTickAssignmentOverlayStatus:
              result.phaseVolumeNextTickAssignmentOverlayStatus ?? null,
            phaseVolumeNextTickAssignmentOverlayConsumerStatus:
              result.phaseVolumeNextTickAssignmentOverlayConsumerStatus ?? null,
            // Storage-chain per-step accounting (already read back inside the
            // chain on the hot path) - the conservation battery's raw signal.
            particleStorageCountSummary:
              result.particleStorageCountSummary?.countSummary
                ? { ...result.particleStorageCountSummary.countSummary }
                : null,
            particleStorageAdoptionDelta:
              result.particleStorageCountSummary?.admittedParticleCountDelta ?? null,
            particleStorageCompactionLiveCount:
              result.particleStorageCompaction?.liveParticleCount ?? null,
            particleStorageAdoptionSkipped:
              result.particleStorageAdoptionSkipped === true,
            particleStorageAdoptionNoTopologyChange:
              result.particleStorageAdoptionNoTopologyChange === true,
            particleStorageAdoptionTornGroupDetected:
              result.particleStorageAdoptionTornGroupDetected === true,
            phaseVolumeDiagnosticSummaryStatus:
              result.phaseVolumeDiagnosticSummaryStatus ?? null,
            phaseVolumeDiagnosticSummaryConsumerStatus:
              result.phaseVolumeDiagnosticSummaryConsumerStatus ?? null,
            phaseVolumeDiagnosticSummary:
              result.phaseVolumeDiagnosticSummary ?? null,
            lawQueueStatus: result.lawQueueStatus ?? null,
            lawQueueConsumerStatus: result.lawQueueConsumerStatus ?? null,
            lawNeighborCandidateStatus: result.lawNeighborCandidateStatus ?? null,
            lawNeighborCandidateConsumerStatus:
              result.lawNeighborCandidateConsumerStatus ?? null,
            pressureInterfaceOwnerScopeStatus:
              result.pressureInterfaceOwnerScopeStatus ?? null,
            pressureInterfaceOwnerScopeEligible:
              result.pressureInterfaceOwnerScope?.eligible === true,
            pressureInterfaceOwnerScopeExactNearSourceReady:
              result.pressureInterfaceOwnerScope?.exactNearSourceReady === true,
            pressureInterfaceOwnerScopeSampleSequenceIndex:
              result.pressureInterfaceOwnerScope?.sampleSequenceIndex ?? null,
            pressureInterfaceOwnerScopeSampleCadence:
              result.pressureInterfaceOwnerScope?.sampleCadence ?? null,
            pressureInterfaceOwnerScopeDiagnosticOnly:
              result.pressureInterfaceOwnerScopeDiagnosticOnly === true,
            pressureInterfaceOwnerScopeBorrowedSpatialGeneration:
              result.pressureInterfaceOwnerScope?.borrowedSpatialGeneration === true,
            pressureInterfaceOwnerScopeDirectoryBuildCount:
              result.pressureInterfaceOwnerScope?.directoryBuildCount ?? 0,
            pressureInterfaceOwnerScopeCompactDiagnosticReadback:
              result.pressureInterfaceOwnerScope
                ?.compactDiagnosticReadbackPerformed === true,
            pressureInterfaceOwnerScopeCandidateReadbackMode:
              result.pressureInterfaceOwnerScope
                ?.materialInterfaceCandidateReadbackMode ?? null,
            pressureInterfaceOwnerScopeForceRowsApplied:
              result.pressureInterfaceOwnerScopeForceRowsApplied === true,
            crossLevelCouplingStatus: result.crossLevelCouplingStatus ?? null,
            conservativeTransferStatus: result.conservativeTransferStatus ?? null,
            stateMutationStatus: result.stateMutationStatus ?? null,
            stateAuthorityStatus: result.stateAuthorityStatus ?? null,
            portableSummaryStatus: result.portableSummaryStatus ?? result.portableSummary?.status ?? null,
            renderLodStatus: result.renderLodStatus ?? result.portableSummary?.renderLodStatus ?? null,
            localRetainedRenderBufferStatus:
              result.localRetainedRenderBuffers?.status
              ?? result.schroederLocalRetainedRenderBuffers?.status
              ?? null,
            localRetainedRenderBufferRefCount:
              result.localRetainedRenderBuffers?.retainedBufferRefCount
              ?? result.schroederLocalRetainedRenderBuffers?.retainedBufferRefCount
              ?? 0,
            fullParticleReadbackRequired: result.fullParticleReadbackRequired === true,
            fullPhysicsValidation: false
          };
        };

export const attachSchroederSceneStepArtifactsRecord = (ctx, localState, step, schroederResult) => {
          if (!step || !schroederResult) return step;
          const compact = compactSchroederSameLevelMechanicsForSceneRecord(ctx, localState, schroederResult);
          step.schroederSimulation = true;
          step.schroederSameLevelMechanics = compact;
          step.schroederSameLevelMechanicsStatus = compact?.status ?? null;
          step.schroederSpatialEpochTransaction =
            compact?.spatialEpochTransaction
            ?? step.schroederSpatialEpochTransaction
            ?? null;
          step.schroederLevelAssignment = schroederResult.levelAssignment ?? null;
          step.schroederActiveNodeList = schroederResult.activeNodeList ?? null;
          step.schroederLawQueue = schroederResult.lawQueue ?? null;
          step.schroederLawNeighborCandidates = schroederResult.lawNeighborCandidates ?? null;
          if (schroederResult.activeNodeCompaction) {
            ctx.sphResidentSchroederActiveNodeCompaction = schroederResult.activeNodeCompaction;
          }
          // Gate 3 -- "a 700x phase-volume expansion can migrate about three
          // hierarchy levels" -- has a purpose-built GPU instrument
          // (SCHROEDER_PHASE_VOLUME_DIAGNOSTIC_SUMMARY_ROW_LAYOUT) whose row 10
          // is maxPositiveLevelDelta. The hierarchy publishes the raw row and
          // nothing decoded it, so the gate's own measurement was one hop from
          // visible. Named here rather than shipped as a bare float array.
          const phaseSummary = schroederResult.phaseVolumeDiagnosticSummary;
          const summaryRow = Array.isArray(phaseSummary?.summaryRows)
            ? phaseSummary.summaryRows
            : null;
          if (phaseSummary) {
            ctx.sphResidentSchroederPhaseVolumeMigration = {
              schema: 'peercompute.ulg.sph-phase-volume-migration-summary.v0',
              status: phaseSummary.status ?? null,
              diagnosticStatus: phaseSummary.diagnosticStatus ?? null,
              readbackPolicy: phaseSummary.readbackPolicy ?? null,
              compactSummaryReadbackPerformed:
                phaseSummary.compactSummaryReadbackPerformed ?? null,
              summaryRowCount: phaseSummary.summaryRowCount ?? null,
              // Null rather than 0 when no row came back: "no migration" and
              // "nobody read the counter" are opposite conclusions.
              ...(summaryRow && summaryRow.length >= 22
                ? {
                  migrationRowCount: summaryRow[0],
                  activeUpdateCount: summaryRow[1],
                  coarsenEligibleCount: summaryRow[2],
                  refineRequiredCount: summaryRow[3],
                  minSourceLevelId: summaryRow[6],
                  maxSourceLevelId: summaryRow[7],
                  minTargetLevelId: summaryRow[8],
                  maxTargetLevelId: summaryRow[9],
                  maxPositiveLevelDelta: summaryRow[10],
                  maxNegativeLevelDelta: summaryRow[11],
                  // These two separate the two possible root causes of a zero
                  // level delta: if represented/rest is ~1 the mechanics never
                  // expands, and the defect is upstream in the EOS/phase change;
                  // if it is large the expansion is real and the level mapping
                  // is what fails to move.
                  totalRestVolumeM3: summaryRow[12],
                  totalRepresentedVolumeM3: summaryRow[13],
                  representedOverRest: summaryRow[12] > 0
                    ? summaryRow[13] / summaryRow[12]
                    : null,
                  steamExpansionCandidateCount: summaryRow[18],
                  admittedUpdateCount: summaryRow[19],
                  visibleMigrationCount: summaryRow[21]
                }
                : {
                  migrationRowCount: null,
                  maxPositiveLevelDelta: null,
                  steamExpansionCandidateCount: null,
                  admittedUpdateCount: null,
                  visibleMigrationCount: null
                })
            };
          }
          if (schroederResult.lawNeighborCandidates) {
            const traversal = schroederResult.lawNeighborCandidates;
            ctx.sphResidentSchroederLawNeighborTraversal = {
              schema: 'peercompute.ulg.schroeder-law-neighbor-traversal-summary.v0',
              traversalPolicyStatus: traversal.traversalPolicyStatus ?? null,
              appliedTraversalIndexMode: traversal.appliedTraversalIndexMode ?? null,
              diagnosticCountersAvailable: traversal.diagnosticCountersAvailable === true,
              // The RESOLVED index state as the kernel saw it, not the scene
              // flag. They disagree: the hierarchy nulls the bucket index when
              // the compact mechanics view is active, so the scene can report
              // the index enabled while the kernel was handed null.
              resolvedActiveNodeIndexEnabled: traversal.activeNodeIndexEnabled === true,
              resolvedActiveNodeSortedIndexEnabled:
                traversal.activeNodeSortedIndexEnabled === true,
              activeNodeIndexConsumerStatus: traversal.activeNodeIndexConsumerStatus ?? null,
              lawQueueCount: traversal.lawQueueCount ?? null,
              neighborCandidateCount: traversal.neighborCandidateCount ?? null,
              // Null, not zero, when the counters were not read back. The
              // policy yields 0 for an unmeasured ratio, and "the fallback
              // never fired" and "nobody counted" are opposite conclusions
              // from the same number -- which is the whole reason this
              // measurement was worth wiring.
              ...(traversal.diagnosticCountersAvailable === true
                ? {
                  bucketHitRatio: traversal.bucketHitRatio ?? null,
                  exactFallbackScanRatio: traversal.exactFallbackScanRatio ?? null,
                  bucketPressureRatio: traversal.bucketPressureRatio ?? null,
                  exactFallbackScanCount: traversal.exactFallbackScanCount ?? null,
                  bucketSelectedCount: traversal.bucketSelectedCount ?? null
                }
                : {
                  bucketHitRatio: null,
                  exactFallbackScanRatio: null,
                  bucketPressureRatio: null,
                  exactFallbackScanCount: null,
                  bucketSelectedCount: null
                })
            };
          }
          step.schroederPressureInterfaceOwnerScope =
            schroederResult.pressureInterfaceOwnerScope ?? null;
          step.schroederPressureInterfaceOwnerScopeStatus =
            schroederResult.pressureInterfaceOwnerScopeStatus ?? null;
          step.schroederPressureInterfaceOwnerScopeForceRowsApplied =
            schroederResult.pressureInterfaceOwnerScopeForceRowsApplied === true;
          step.schroederPhaseVolumeAssignmentOverlayFeedback =
            schroederResult.phaseVolumeAssignmentOverlayFeedback ?? null;
          step.schroederPhaseVolumeNextTickAssignmentOverlay =
            schroederResult.schroederPhaseVolumeNextTickAssignmentOverlay ?? null;
          step.phaseVolumeMigration = schroederResult.phaseVolumeMigration ?? null;
          step.schroederPhaseVolumeMigration = schroederResult.phaseVolumeMigration ?? null;
          step.phaseVolumeMigrationStatus = schroederResult.phaseVolumeMigrationStatus ?? null;
          step.phaseVolumeLevelUpdate = schroederResult.phaseVolumeLevelUpdate ?? null;
          step.schroederPhaseVolumeLevelUpdate = schroederResult.phaseVolumeLevelUpdate ?? null;
          step.phaseVolumeLevelUpdateStatus = schroederResult.phaseVolumeLevelUpdateStatus ?? null;
          step.phaseVolumeNextTickAssignmentOverlay =
            schroederResult.phaseVolumeNextTickAssignmentOverlay ?? null;
          step.phaseVolumeNextTickAssignmentOverlayStatus =
            schroederResult.phaseVolumeNextTickAssignmentOverlayStatus ?? null;
          step.phaseVolumeNextTickAssignmentOverlayConsumerStatus =
            schroederResult.phaseVolumeNextTickAssignmentOverlayConsumerStatus ?? null;
          step.phaseVolumeDiagnosticSummary =
            schroederResult.phaseVolumeDiagnosticSummary ?? null;
          step.schroederPhaseVolumeDiagnosticSummary =
            schroederResult.phaseVolumeDiagnosticSummary ?? null;
          step.phaseVolumeDiagnosticSummaryStatus =
            schroederResult.phaseVolumeDiagnosticSummaryStatus ?? null;
          step.schroederPhaseVolumeDiagnosticSummaryStatus =
            schroederResult.phaseVolumeDiagnosticSummaryStatus ?? null;
          step.schroederPortableSummary = schroederResult.portableSummary ?? null;
          step.portableSummary = schroederResult.portableSummary ?? null;
          step.renderLod = schroederResult.portableSummary?.renderLod ?? null;
          // The hierarchy seals these ownership references on the original
          // step. Keep that owner (including its non-enumerable cleanup
          // capabilities) instead of rewriting or cloning the step here.
          const retainedRenderBuffers = schroederResult.localRetainedRenderBuffers ?? null;
          if (step.localRetainedRenderBuffers !== retainedRenderBuffers
              || step.schroederLocalRetainedRenderBuffers !== retainedRenderBuffers) {
            throw new TypeError('Scene hierarchy render ownership does not match its resident step');
          }
          return step;
        };

export const runSchroederSceneResidentStepsRecord = async (ctx, localState, baseOptions) => {
          const count = localState.normalizedStepCount;
          const priorPublishedResidentExecution =
            ctx.mlsMpmResidentSteps || ctx.mlsMpmResidentStep || null;
          const priorResidentExecutionCleanupRecord =
            priorPublishedResidentExecution
              ? ctx.residentExecutionCleanupClaimRecords.get(
                  priorPublishedResidentExecution
                ) ?? null
              : null;
          let priorResidentExecutionFinalConsumer =
            priorResidentExecutionCleanupRecord?.finalConsumer
            ?? null;
          let currentSphParticleState = baseOptions.sphParticleState;
          let currentMlsMpmParticleState = baseOptions.mlsMpmParticleState;
          let currentSphParticleUpload = baseOptions.sphParticleUpload ?? null;
          let currentMlsMpmParticleUpload = baseOptions.mlsMpmParticleUpload ?? null;
          let currentSchroederSpatialSuccessorSourceFamily =
            baseOptions.schroederSpatialSuccessorSourceFamily
            ?? baseOptions.nextParticleUploads
              ?.schroederSpatialSuccessorSourceFamily
            ?? null;
          let currentResidentProductMass =
            baseOptions.residentProductMass
            ?? baseOptions.nextParticleUploads?.residentProductMass
            ?? null;
          let currentSourceSlot = currentSphParticleUpload?.slot ?? 0;
          let finalStep = null;
          let finalSchroederResult = null;
          let pressureInterfaceOwnerScopeDiagnosticSample = null;
          let pressureInterfaceOwnerScopeDiagnosticSkipReason = null;
          const retainedSteps = [];
          const stepSummaries = [];
          const schroederStepSummaries = [];
          const schroederSpatialEpochReleaseSettlements = [];
          const schroederSuccessorSourceFamilyRetirementSettlements = [];
          const schroederSuccessorSourceFamilyRetirementReceipts = [];
          // Compact per-step input provenance: catches silent chaining breaks
          // where a step re-consumes the packed CPU state instead of the
          // previous step's retained output (sim time advances, state does
          // not - the numeric motion gate reads this trail to explain why).
          const uploadProvenance = [];
          let currentPhaseVolumeAssignmentOverlayFeedback =
            localState.cachedSchroederPhaseVolumeAssignmentOverlayFeedback;
          let finalPhaseVolumeAssignmentOverlayFeedback = null;
          const productPlacementAccumulatorByteLength = Math.max(
            0,
            Math.round(Number(baseOptions.reactionTable?.productTermCount) || 0)
              * SPH_GPU_REACTION_PRODUCT_PLACEMENT_SUMMARY_FLOATS
              * Float32Array.BYTES_PER_ELEMENT
          );
          const shouldAccumulateProductPlacement = localState.requestedReadbackMode === 'no-full-readback'
            && localState.requestedCompactSummaryMode !== ctx.MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_NONE
            && (baseOptions.reactionTable?.reactionCount ?? 0) > 0
            && Boolean(baseOptions.thermalMaterialTable)
            && productPlacementAccumulatorByteLength > 0;
          const pressureInterfaceOwnerScopeDiagnosticRequested = Boolean(
            baseOptions
              .schroederPressureInterfaceOwnerScopeDiagnosticReadback === true
            && localState.requestedSchroederTwoLevelMechanicsAuthority !== 'authoritative'
            && (baseOptions.pressureFeedback || baseOptions.gasPressureSummary)
          );
          const pressureInterfaceOwnerScopeDiagnosticSampleIndex =
            pressureInterfaceOwnerScopeDiagnosticRequested ? 0 : null;
          const pressureInterfaceOwnerScopeDiagnosticCadence =
            'once-per-resident-batch-first-substep-before-integration';
          const productPlacementAccumulatorBuffer = shouldAccumulateProductPlacement
            ? tagWebGpuBufferDevice(localState.resolvedDeviceResult.device.createBuffer({
                label: 'ulg-sph-scene-schroeder-product-placement-sequence-accumulator',
                size: Math.max(4, productPlacementAccumulatorByteLength),
                usage: ctx.GPU_BUFFER_USAGE.STORAGE | ctx.GPU_BUFFER_USAGE.COPY_SRC | ctx.GPU_BUFFER_USAGE.COPY_DST
              }), localState.resolvedDeviceResult.device)
            : null;
          let productPlacementAccumulatorDestroyed = false;
          let productPlacementSuccessfulDispatchCount = 0;
          let productPlacementDispatchEvidenceComplete = true;
          const destroyProductPlacementAccumulator = () => {
            if (!productPlacementAccumulatorBuffer || productPlacementAccumulatorDestroyed) return;
            productPlacementAccumulatorDestroyed = true;
            productPlacementAccumulatorBuffer.destroy?.();
          };
          if (productPlacementAccumulatorBuffer) {
            localState.resolvedDeviceResult.device.queue.writeBuffer(
              productPlacementAccumulatorBuffer,
              0,
              new Uint8Array(productPlacementAccumulatorByteLength)
            );
          }
          try {
          localState.markResidentStepsProgress('resident-steps-schroeder-sequence-started', {
            stepCount: count,
            selectedLevel: localState.requestedSchroederSelectedLevel,
            baseGridSpacingM: localState.requestedSchroederBaseGridSpacingM,
            phaseVolumeAssignmentOverlayFeedbackStatus:
              localState.cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.status,
            phaseVolumeAssignmentOverlayFeedbackReady:
              localState.cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.ready === true
          });
          for (let index = 0; index < count; index += 1) {
            const summarizeStep = localState.requestedCompactSummaryMode !== ctx.MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_NONE
              && (
                localState.requestedCompactSummaryMode !== ctx.MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_FINAL_ONLY
                || index === count - 1
              );
            localState.markResidentStepsProgress('resident-steps-schroeder-step-started', {
              stepIndex: index,
              selectedLevel: localState.requestedSchroederSelectedLevel,
              summarizeStep,
              phaseVolumeAssignmentOverlayFeedbackStatus:
                currentPhaseVolumeAssignmentOverlayFeedback?.status ?? null,
              phaseVolumeAssignmentOverlayFeedbackReady:
                currentPhaseVolumeAssignmentOverlayFeedback?.ready === true,
              phaseVolumeAssignmentOverlayFeedbackRows:
                currentPhaseVolumeAssignmentOverlayFeedback?.levelUpdateRowCount ?? 0
            });
            const stepPhaseVolumeAssignmentOverlay =
              currentPhaseVolumeAssignmentOverlayFeedback?.ready === true
                ? currentPhaseVolumeAssignmentOverlayFeedback.phaseVolumeAssignmentOverlay
                : null;
            uploadProvenance.push({
              index,
              sphUploadStatus: currentSphParticleUpload?.status ?? null,
              sphUploadSourceStage: currentSphParticleUpload?.sourceStage ?? null,
              sphUploadStateBufferBound: Boolean(currentSphParticleUpload?.stateBuffer),
              mlsUploadStatus: currentMlsMpmParticleUpload?.status ?? null,
              mlsUploadMechanicsBufferBound: Boolean(currentMlsMpmParticleUpload?.mechanicsBuffer),
              sourceStateStep: currentSphParticleState?.step ?? null,
              sourceStateParticleCount: currentSphParticleState?.particleCount ?? null,
              sourceStateCpuLen: currentSphParticleState?.state?.length ?? null,
              requestedStepReadbackMode: localState.requestedReadbackMode ?? null
            });
            const residentStepOptions = {
              ...baseOptions,
              ...(typeof localState.spatialMechanicalProposalRunner === 'function'
                ? { spatialMechanicalProposalRunner: localState.spatialMechanicalProposalRunner }
                : {}),
              ...(typeof localState.spatialThermalProposalRunner === 'function'
                ? { spatialThermalProposalRunner: localState.spatialThermalProposalRunner }
                : {}),
              ...(typeof localState.spatialThermalProposalObserver === 'function'
                ? { spatialThermalProposalObserver: localState.spatialThermalProposalObserver }
                : {}),
              // PROF-0. The demo mount reads ?residentGpuTimestampProfile=1 and
              // uses it to negotiate the 'timestamp-query' device feature at
              // first acquisition, then forwards it here -- where it was
              // computed into enableResidentGpuTimestampProfiling and then
              // never passed on. Without this hop the URL parameter negotiates
              // the feature and nothing ever writes a timestamp.
              residentGpuTimestampProfilingRequested:
                ctx.enableResidentGpuTimestampProfiling,
              // The pass-level profiler above times compute passes it owns.
              // This recorder times whole stages -- including the ones assembled
              // from several passes plus a submit -- by fencing on the queue,
              // which is the only measurement that covers the enqueue-to-idle
              // interval the host clock mistakes for the stage cost.
              gpuTimestampRecorder:
                ctx.resolveResidentGpuQueueStageRecorder(localState.resolvedDeviceResult?.device ?? null),
              sphParticleState: currentSphParticleState,
              mlsMpmParticleState: currentMlsMpmParticleState,
              sphParticleUpload: currentSphParticleUpload,
              mlsMpmParticleUpload: currentMlsMpmParticleUpload,
              residentProductMass: currentResidentProductMass,
              sourceSlot: currentSourceSlot,
              compactSummaryScope: localState.requestedCompactSummaryScope,
              compactSummaryReadbackClassification:
                localState.requestedCompactSummaryMode
                  === ctx.MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_FINAL_ONLY
                && summarizeStep
                  ? 'final-diagnostic'
                  : 'unclassified',
              sequenceIndex: index,
              sequenceStepCount: count,
              reactionStepOptions: {
                ...(baseOptions.reactionStepOptions || {}),
                // Schroeder owns its resident sequence loop instead of using
                // runMlsMpmResidentStepsWithOptionalWebGpu, so mirror that
                // loop's final-only compact reaction safety evidence here.
                readCompactReactionSummary: summarizeStep,
                readReactionGasSpeciesSummary: summarizeStep,
                readReactionProductInventory: summarizeStep,
                readReactionAtomResidual: summarizeStep,
                ...(productPlacementAccumulatorBuffer ? {
                  productPlacementAccumulatorBuffer,
                  readReactionProductPlacementSummary: index === count - 1,
                  reactionProductPlacementReadbackCadence:
                    'schroeder-scene-resident-sequence-final-only',
                  // Only claim prior placement passes that returned evidence
                  // proving they dispatched into this sequence accumulator.
                  reactionProductPlacementSourceSummaryCount:
                    productPlacementSuccessfulDispatchCount + 1
                } : {})
              },
              onResidentStageProgress(progress = {}) {
                if (localState.schroederHierarchyHostTiming) {
                  try {
                    localState.schroederHierarchyHostTiming.recordStageEvent(progress);
                  } catch {
                    // Diagnostic timing must never alter hierarchy execution.
                  }
                }
                localState.markResidentStepsProgress(progress.status || 'resident-steps-schroeder-inner-progress', {
                  innerProgress: progress,
                  currentStage: progress.stage ?? null,
                  stepIndex: progress.stepIndex ?? progress.sequenceIndex ?? index,
                  stageElapsedMs: progress.elapsedMs ?? null
                });
              }
            };
            if (!summarizeStep) residentStepOptions.summaryRunner = null;
            const preIntegrationMaterialInterfaceStartedAtMs = ctx.nowMs();
            const pressureInterfaceOwnerScopeDiagnosticSampleSlot = Boolean(
              pressureInterfaceOwnerScopeDiagnosticRequested
              && index === pressureInterfaceOwnerScopeDiagnosticSampleIndex
            );
            const pressureInterfaceOwnerScopeDiagnosticBlockedByOverlay = Boolean(
              pressureInterfaceOwnerScopeDiagnosticSampleSlot
              && stepPhaseVolumeAssignmentOverlay
            );
            if (pressureInterfaceOwnerScopeDiagnosticBlockedByOverlay) {
              pressureInterfaceOwnerScopeDiagnosticSkipReason =
                'phase-volume-assignment-overlay-requires-overlay-capable-exact-near-adapter';
            }
            const shouldBuildPreIntegrationMaterialInterfaceField = Boolean(
              pressureInterfaceOwnerScopeDiagnosticSampleSlot
              && !pressureInterfaceOwnerScopeDiagnosticBlockedByOverlay
            );
            const preIntegrationMaterialInterfaceField =
              !shouldBuildPreIntegrationMaterialInterfaceField
                ? null
                : await ctx.refreshSphResidentMaterialInterfaceState({
                  preferWebGpu: true,
                  navigatorRef: localState.overrideNavigatorRef,
                  device: localState.resolvedDeviceResult.device,
                  deviceResult: localState.resolvedDeviceResult,
                  residentSteps: {
                    nextSphParticleState: currentSphParticleState,
                    nextMlsMpmParticleState: currentMlsMpmParticleState,
                    nextParticleUploads: {
                      sphParticleUpload: currentSphParticleUpload,
                      mlsMpmParticleUpload: currentMlsMpmParticleUpload
                    },
                    // A truthy empty envelope prevents the extractor from
                    // borrowing the prior batch's final step while it proves
                    // this substep's immutable pre-integration family.
                    finalStep: {}
                  },
                  materialProperties: ctx.currentMaterialProperties,
                  gasPressureSummary: baseOptions.gasPressureSummary || null,
                  source: 'schroeder-pre-integration-generation-owner-scope',
                  sourceCadence: pressureInterfaceOwnerScopeDiagnosticCadence,
                  candidateReadbackMode: 'compact-active-readback',
                  publishState: false
                });
            if (preIntegrationMaterialInterfaceField) {
              preIntegrationMaterialInterfaceField.spatialEpochOwnerScopeEphemeral = true;
              preIntegrationMaterialInterfaceField.spatialEpochOwnerScopeBuildMs =
                ctx.nowMs() - preIntegrationMaterialInterfaceStartedAtMs;
              preIntegrationMaterialInterfaceField.spatialEpochOwnerScopeSampleSequenceIndex =
                index;
              preIntegrationMaterialInterfaceField.spatialEpochOwnerScopeSampleSequenceStepCount =
                count;
              preIntegrationMaterialInterfaceField.spatialEpochOwnerScopeSampleCadence =
                pressureInterfaceOwnerScopeDiagnosticCadence;
              residentStepOptions.materialInterfaceField =
                preIntegrationMaterialInterfaceField;
              residentStepOptions.algorithmMaterialContactRows =
                currentMlsMpmParticleState?.algorithmMaterialContactRows
                ?? baseOptions.algorithmMaterialContactRows
                ?? null;
            }
            let schroederResult;
            let schroederHierarchyHostTimingCall = null;
            let successorSourceFamilyConsumption = null;
            const hierarchyQueueOrderedTransfer =
              ctx.resolveSchroederSceneHierarchyQueueOrderedTransfer({
                priorStep:
                  index === 0
                    ? (
                        priorResidentExecutionCleanupRecord
                          ?.finalConsumer
                          ? null
                          : priorPublishedResidentExecution
                            ?.finalStep
                            ?? priorPublishedResidentExecution
                            ?? null
                      )
                    : finalStep,
                additionalProducerClaims:
                  index === 0
                  && priorResidentExecutionCleanupRecord
                  && !priorResidentExecutionCleanupRecord
                    .finalConsumer
                    ? [
                        priorResidentExecutionCleanupRecord
                          .producerClaim
                      ]
                    : [],
                enableTwoLevelMechanics:
                  localState.requestedSchroederEnableTwoLevelMechanics,
                enableMechanicsFieldPairV2:
                  localState.requestedSchroederEnableMechanicsFieldPairV2,
                enableCanonicalSingleLevelQueueOrderedCleanup: !summarizeStep,
                twoLevelMechanicsAuthority:
                  localState.requestedSchroederTwoLevelMechanicsAuthority,
                readbackMode: localState.requestedReadbackMode,
                // Instrumented diagnostics may inject a proposal runner. The
                // hierarchy deliberately refuses to mint production cleanup
                // authority for that foreign family, so do not request the
                // capability in the first place. Its ordinary deferred
                // cleanup remains valid outside the production hot loop.
                residentStepOptions
              });
            try {
              if (currentSchroederSpatialSuccessorSourceFamily) {
                successorSourceFamilyConsumption =
                  ctx.beginSchroederSpatialSuccessorSourceFamilyConsumption({
                    sourceFamily:
                      currentSchroederSpatialSuccessorSourceFamily,
                    device: localState.resolvedDeviceResult.device,
                    particleCount:
                      currentSphParticleUpload?.particleCount,
                    stateBuffer:
                      currentSphParticleUpload?.stateBuffer,
                    thermoBuffer:
                      currentSphParticleUpload?.thermoBuffer,
                    identityBuffer:
                      currentSphParticleUpload?.identityBuffer,
                    mechanicsBuffer:
                      currentMlsMpmParticleUpload?.mechanicsBuffer,
                    consumerStage:
                      'schroeder-scene-resident-step-source-family',
                    retirementReason:
                      `schroeder scene resident continuation superseded at step ${index}`,
                    // refreshMlsMpmResidentSteps has already drained the
                    // mounted surface-submit queue. The active compute lease
                    // below is the remaining exact ownership gate.
                    ownerFence: Promise.resolve()
                  });
              }
              schroederHierarchyHostTimingCall =
                localState.schroederHierarchyHostTiming?.beginHierarchyCall(index)
                ?? null;
              schroederResult = await ctx.runSchroederSameLevelMechanicsWebGpu({
              device: localState.resolvedDeviceResult.device,
              queueOrderedProducerClaims:
                hierarchyQueueOrderedTransfer.producerClaims,
              sphParticleState: currentSphParticleState,
              mlsMpmParticleState: currentMlsMpmParticleState,
              sphParticleUpload: currentSphParticleUpload,
              mlsMpmParticleUpload: currentMlsMpmParticleUpload,
              ...(successorSourceFamilyConsumption?.levelAssignment
                ? {
                    levelAssignment:
                      successorSourceFamilyConsumption.levelAssignment,
                    levelAssignmentSourceFamily:
                      successorSourceFamilyConsumption.sourceFamily,
                    levelAssignmentSourceFamilyLease:
                      successorSourceFamilyConsumption.sourceFamilyLease
                  }
                : {}),
              selectedLevel: localState.requestedSchroederSelectedLevel,
              baseGridSpacingM: localState.requestedSchroederBaseGridSpacingM,
              spatialEpochArenaCount: localState.requestedSchroederSpatialArenaCount,
              enableTwoLevelMechanics: localState.requestedSchroederEnableTwoLevelMechanics,
              ...(localState.requestedSchroederEnableLevelChainMechanics
                ? { enableLevelChainMechanics: true }
                : {}),
              enableMechanicsFieldPairV2:
                localState.requestedSchroederEnableMechanicsFieldPairV2,
              enableCanonicalSingleLevelQueueOrderedCleanup:
                hierarchyQueueOrderedTransfer.exactCanonicalSingleLevelRoute,
              twoLevelMechanicsAuthority: localState.requestedSchroederTwoLevelMechanicsAuthority,
              twoLevelFineSubstepCount: localState.requestedSchroederTwoLevelFineSubstepCount,
              gpuTimestampRecorder: localState.schroederGpuTimestampRecorder
                ?? localState.schroederHierarchyHostTiming
                ?? ctx.resolveResidentGpuQueueStageRecorder(localState.resolvedDeviceResult?.device ?? null),
              ...(localState.requestedSchroederMinLevel !== null ? { minLevel: localState.requestedSchroederMinLevel } : {}),
              ...(localState.requestedSchroederMaxLevel !== null ? { maxLevel: localState.requestedSchroederMaxLevel } : {}),
              ...(localState.requestedSchroederTileCellCount !== null ? { tileCellCount: localState.requestedSchroederTileCellCount } : {}),
              ...(stepPhaseVolumeAssignmentOverlay
                ? { phaseVolumeAssignmentOverlay: stepPhaseVolumeAssignmentOverlay }
                : {}),
              ...(localState.requestedSchroederStateDeltaMergeAdmission
                ? { stateDeltaMergeAdmission: localState.requestedSchroederStateDeltaMergeAdmission }
                : {}),
              ...(localState.requestedSchroederPhaseVolumeMigrationAdmission
                ? { phaseVolumeMigrationAdmission: localState.requestedSchroederPhaseVolumeMigrationAdmission }
                : {}),
              ...(localState.requestedSchroederPhaseVolumeSplitMergeAdmission
                ? { phaseVolumeSplitMergeAdmission: localState.requestedSchroederPhaseVolumeSplitMergeAdmission }
                : {}),
              ...(localState.requestedSchroederParticleStorageAllocatorAdmission
                ? { particleStorageAllocatorAdmission: localState.requestedSchroederParticleStorageAllocatorAdmission }
                : {}),
              enablePhaseSlotRefinement: localState.schroederEnablePhaseSlotRefinement,
              enableLiquidPhaseSlotRefinement: Boolean(
                localState.schroederEnablePhaseSlotRefinement && localState.schroederEnableLiquidPhaseSlotRefinement
              ),
              ...(localState.requestedSchroederParticleStorageFreeList && !localState.schroederEnablePhaseSlotRefinement
                ? { particleStorageFreeList: localState.requestedSchroederParticleStorageFreeList }
                : {}),
              ...(localState.requestedSchroederParticleStorageSlotAssignmentAdmission
                ? { particleStorageSlotAssignmentAdmission: localState.requestedSchroederParticleStorageSlotAssignmentAdmission }
                : {}),
              ...(localState.requestedSchroederParticleStorageMaterializationAdmission
                ? { particleStorageMaterializationAdmission: localState.requestedSchroederParticleStorageMaterializationAdmission }
                : {}),
              enablePortableSummary: localState.requestedSchroederEnablePortableSummary,
              portableSummaryPeerComputeUseCase: localState.schroederPortableSummaryPeerComputeUseCase,
              enableActiveNodeIndex: localState.requestedSchroederEnableActiveNodeIndex,
              enableActiveNodeSortedIndex: localState.requestedSchroederEnableActiveNodeSortedIndex,
              ...(localState.schroederActiveNodeSortedIndexPolicyMode !== undefined
                ? { activeNodeSortedIndexPolicyMode: localState.schroederActiveNodeSortedIndexPolicyMode }
                : {}),
              ...(localState.schroederLawNeighborTraversalPolicyMode !== undefined
                ? { lawNeighborTraversalPolicyMode: localState.schroederLawNeighborTraversalPolicyMode }
                : {}),
              lawNeighborCandidateReadbackMode: localState.schroederLawNeighborCandidateReadbackMode,
              // Priority 3 evidence, rides the same diagnostic opt-in as the
              // traversal counters so it costs nothing in a normal frame.
              measureActiveNodeCompaction: Boolean(localState.schroederLawNeighborCandidateReadbackMode),
              enableCrossLevelCoupling: Boolean(localState.schroederEnableCrossLevelCoupling),
              enablePhaseVolumeMigration: Boolean(localState.schroederEnablePhaseVolumeMigration),
              phaseVolumeDiagnosticReadbackMode: summarizeStep
                ? ctx.SCHROEDER_COMPACT_PHASE_VOLUME_DIAGNOSTIC_READBACK_MODE
                : ctx.SCHROEDER_NO_FULL_READBACK_MODE,
              enableLawQueue: Boolean(localState.schroederEnableLawQueue),
              enableLawNeighborCandidates: Boolean(localState.schroederEnableLawNeighborCandidates),
              enablePressureInterfaceOwnerScope:
                shouldBuildPreIntegrationMaterialInterfaceField,
              particleStorageAdoptionOscillationGuard: ctx.schroederParticleStorageAdoptionGuardState,
              boxDimsM: ctx.dims,
              dt: localState.effectiveDt,
              gravityMPerS2: localState.effectiveGravity,
              cflFactor: localState.cflFactor,
              readbackMode: localState.requestedReadbackMode,
              residentStepRunner: ctx.runMlsMpmResidentStepWithOptionalWebGpu,
              residentStepOptions
              });
              if (schroederHierarchyHostTimingCall) {
                localState.schroederHierarchyHostTiming.endHierarchyCall(
                  schroederHierarchyHostTimingCall
                );
                schroederHierarchyHostTimingCall = null;
              }
              if (
                index === 0
                && priorResidentExecutionCleanupRecord
                && !priorResidentExecutionCleanupRecord
                  .finalConsumer
              ) {
                priorResidentExecutionFinalConsumer =
                  schroederResult
                    ?.queueOrderedFinalConsumerCapability
                  ?? null;
                priorResidentExecutionCleanupRecord.finalConsumer =
                  priorResidentExecutionFinalConsumer;
              }
            } catch (error) {
              if (schroederHierarchyHostTimingCall) {
                try {
                  localState.schroederHierarchyHostTiming.endHierarchyCall(
                    schroederHierarchyHostTimingCall,
                    { failed: true }
                  );
                } catch {
                  // Diagnostic timing must never mask the hierarchy failure.
                }
                schroederHierarchyHostTimingCall = null;
              }
              if (
                preIntegrationMaterialInterfaceField?.spatialEpochOwnerScopeEphemeral === true
                && preIntegrationMaterialInterfaceField
                  .spatialEpochOwnerScopeCleanupScheduled !== true
              ) {
                preIntegrationMaterialInterfaceField
                  .spatialEpochOwnerScopeCleanupScheduled = true;
                const cleanupOwnerScopeField = () => {
                  preIntegrationMaterialInterfaceField
                    .destroyMaterialInterfaceFieldBuffers?.({
                      reason: 'schroeder-scene-owner-scope-call-failed'
                    });
                  preIntegrationMaterialInterfaceField
                    .spatialEpochOwnerScopeCleanupCompleted = true;
                };
                const blockOwnerScopeCleanup = (reason) => {
                  preIntegrationMaterialInterfaceField
                    .spatialEpochOwnerScopeCleanupBlockedReason =
                      reason instanceof Error ? reason.message : String(reason);
                };
                try {
                  const cleanupFence = localState.resolvedDeviceResult.device?.queue
                    ?.onSubmittedWorkDone?.();
                  if (!cleanupFence || typeof cleanupFence.then !== 'function') {
                    blockOwnerScopeCleanup('queue completion fence unavailable');
                  } else {
                    Promise.resolve(cleanupFence).then(
                      cleanupOwnerScopeField,
                      blockOwnerScopeCleanup
                    );
                  }
                } catch (cleanupFenceError) {
                  blockOwnerScopeCleanup(cleanupFenceError);
                }
              }
              throw error;
            } finally {
              if (successorSourceFamilyConsumption) {
                let exactConsumerFence;
                const hierarchyOwnerCompletion =
                  schroederResult?.schroederSpatialEpochReleasePromise;
                if (
                  hierarchyOwnerCompletion
                  && typeof hierarchyOwnerCompletion.then === 'function'
                ) {
                  exactConsumerFence =
                    Promise.resolve(hierarchyOwnerCompletion).then(
                      (confirmed) => {
                        if (confirmed !== true) {
                          throw new Error(
                            'Schroeder hierarchy owner completion did not confirm successor-source consumption'
                          );
                        }
                        return true;
                      }
                    );
                } else {
                  try {
                    exactConsumerFence = localState.resolvedDeviceResult.device.queue
                      .onSubmittedWorkDone();
                  } catch (error) {
                    exactConsumerFence = Promise.reject(error);
                  }
                }
                const releasePromise =
                  successorSourceFamilyConsumption.releaseAfter(
                    exactConsumerFence
                  );
                schroederSuccessorSourceFamilyRetirementSettlements.push({
                  index,
                  sourceFamily:
                    successorSourceFamilyConsumption.sourceFamily,
                  releasePromise,
                  retirementPromise:
                    successorSourceFamilyConsumption.retirementPromise
                });
              }
            }
            const nextPhaseVolumeAssignmentOverlayFeedback =
              ctx.createSchroederPhaseVolumeAssignmentOverlayFeedbackCacheEntry({
                residentExecution: schroederResult,
                residentExecutionGeneration: localState.executionGeneration,
                currentResidentExecutionGeneration: ctx.mlsMpmResidentExecutionGeneration,
                source: 'schroeder-same-level-resident-step'
              });
            const nextPhaseVolumeAssignmentOverlayFeedbackSummary =
              ctx.summarizeSchroederPhaseVolumeAssignmentOverlayFeedback(
                nextPhaseVolumeAssignmentOverlayFeedback
              );
            schroederResult.phaseVolumeAssignmentOverlayFeedback =
              nextPhaseVolumeAssignmentOverlayFeedbackSummary;
            schroederResult.phaseVolumeAssignmentOverlayFeedbackStatus =
              nextPhaseVolumeAssignmentOverlayFeedbackSummary.status;
            schroederResult.phaseVolumeAssignmentOverlayFeedbackReady =
              nextPhaseVolumeAssignmentOverlayFeedbackSummary.ready === true;
            schroederResult.phaseVolumeAssignmentOverlayFeedbackConsumerStatus =
              stepPhaseVolumeAssignmentOverlay
                ? 'cached-phase-volume-assignment-overlay-consumed-by-schroeder-same-level-step'
                : 'no-cached-phase-volume-assignment-overlay-for-schroeder-same-level-step';
            const step = attachSchroederSceneStepArtifactsRecord(ctx, localState, schroederResult.residentStep, schroederResult);
            if (!step) {
              throw new Error('Schroeder same-level scene runner did not return a resident step');
            }
            const productPlacementDispatchProven = Boolean(
              Number(step.diagnostics?.reactionProductPlacementAccumulatorByteLength)
                === productPlacementAccumulatorByteLength
              && (
                step.diagnostics?.reactionProductPlacementProvenance?.available === true
                || step.diagnostics?.reactionProductPlacementProvenanceStatus
                  === 'product-placement-provenance-gpu-resident-not-read'
              )
            );
            if (productPlacementDispatchProven) {
              productPlacementSuccessfulDispatchCount += 1;
            } else if (productPlacementAccumulatorBuffer) {
              productPlacementDispatchEvidenceComplete = false;
            }
            step.sequenceIndex = index;
            step.schroederSequenceIndex = index;
            step.schroederSequenceStepCount = count;
            const compactSchroederStep = compactSchroederSameLevelMechanicsForSceneRecord(ctx, localState, schroederResult);
            if (shouldBuildPreIntegrationMaterialInterfaceField) {
              pressureInterfaceOwnerScopeDiagnosticSample =
                schroederResult.pressureInterfaceOwnerScope ?? null;
            }
            stepSummaries.push({
              index,
              backend: step.backend,
              status: step.status,
              stageStatus: { ...(step.stageStatus || {}) },
              stageBackends: { ...(step.stageBackends || {}) },
              readbackMode: step.readbackMode ?? null,
              residentProductMassGridCouplingStatus:
                step.residentProductMassGridCouplingStatus ?? null,
              residentProductMassInputProductEventCountAuthority:
                step.residentProductMassInputProductEventCountAuthority ?? null,
              residentProductMassInputProductEventRowCapacity:
                step.residentProductMassInputProductEventRowCapacity ?? null,
              residentProductMassInputProductEventCountHostKnown:
                step.residentProductMassInputProductEventCountHostKnown ?? null,
              residentProductMassProductEventDispatchMode:
                step.residentProductMassProductEventDispatchMode ?? null,
              schroederSimulation: true,
              schroederStatus: compactSchroederStep?.status ?? null,
              schroederSelectedLevel: compactSchroederStep?.selectedLevel ?? null,
              schroederRenderLodStatus: compactSchroederStep?.renderLodStatus ?? null,
              schroederLocalRetainedRenderBufferStatus:
                compactSchroederStep?.localRetainedRenderBufferStatus ?? null,
              phaseVolumeAssignmentOverlayFeedbackStatus:
                compactSchroederStep?.phaseVolumeAssignmentOverlayFeedbackStatus ?? null,
              phaseVolumeAssignmentOverlayFeedbackReady:
                compactSchroederStep?.phaseVolumeAssignmentOverlayFeedbackReady === true,
              phaseVolumeSurfaceStressSubmission:
                compactSchroederStep?.phaseVolumeSurfaceStressSubmission ?? null
            });
            schroederStepSummaries.push(compactSchroederStep);
            schroederSpatialEpochReleaseSettlements.push({
              index,
              step,
              releasePromise:
                schroederResult.schroederSpatialEpochReleasePromise,
              currentTransactionSummary:
                schroederResult.currentSchroederSpatialEpochTransactionSummary,
              currentGenerationSummary:
                schroederResult.currentSchroederSpatialEpochGenerationSummary,
              artifactRetirementPromise:
                schroederResult.schroederHierarchyArtifactRetirementPromise,
              currentArtifactLedgerSummary:
                schroederResult.currentSchroederHierarchyArtifactLedgerSummary
            });
            localState.markResidentStepsProgress('resident-steps-schroeder-step-complete', {
              stepIndex: index,
              backend: step.backend,
              stageTiming: step.stageTiming || null,
              schroederStatus: compactSchroederStep?.status ?? null,
              renderLodStatus: compactSchroederStep?.renderLodStatus ?? null,
              phaseVolumeAssignmentOverlayFeedbackStatus:
                compactSchroederStep?.phaseVolumeAssignmentOverlayFeedbackStatus ?? null,
              phaseVolumeAssignmentOverlayFeedbackReady:
                compactSchroederStep?.phaseVolumeAssignmentOverlayFeedbackReady === true
            });
            const carriedResidentProductMass =
              step.nextParticleUploads?.residentProductMass
              ?? step.residentProductMass
              ?? null;
            const priorStepQueueOrderedFinalConsumer = finalStep
              ? ctx.resolveSchroederSceneHierarchyQueueOrderedTransfer({
                  currentResult: schroederResult,
                  enableTwoLevelMechanics:
                    localState.requestedSchroederEnableTwoLevelMechanics,
                  enableMechanicsFieldPairV2:
                    localState.requestedSchroederEnableMechanicsFieldPairV2,
                  enableCanonicalSingleLevelQueueOrderedCleanup: true,
                  twoLevelMechanicsAuthority:
                    localState.requestedSchroederTwoLevelMechanicsAuthority,
                  readbackMode: localState.requestedReadbackMode
                }).finalConsumer
              : null;
            if (finalStep && !localState.retainIntermediateSteps) {
              ctx.destroyMlsMpmResidentStepBuffers(finalStep, {
                preserveResidentProductMass: carriedResidentProductMass,
                preserveResidentProductMassHandles: [
                  step.emittedResidentProductMass,
                  carriedResidentProductMass
                ].filter(Boolean),
                destroyInputResidentProductMass: true,
                preserveBuffers: ctx.retainedContinuationBuffersFromUploads(step.nextParticleUploads),
                queueOrderedFinalConsumer:
                  priorStepQueueOrderedFinalConsumer
              });
            } else if (finalStep) {
              if (priorStepQueueOrderedFinalConsumer) {
                Object.defineProperty(
                  finalStep,
                  'queueOrderedHierarchyFinalConsumerCapability',
                  {
                    value: priorStepQueueOrderedFinalConsumer,
                    enumerable: false,
                    configurable: false,
                    writable: false
                  }
                );
              }
              retainedSteps.push(finalStep);
            }
            finalStep = step;
            finalSchroederResult = schroederResult;
            {
              // Oscillation guard bookkeeping: remember the adopted
              // merge/split summary for the next step; while the guard is
              // tripping (adoption skipped), keep it armed so repeated
              // reversal proposals stay suppressed until the pattern breaks.
              const stepAdoptionForGuard = step.schroederParticleStorageAdoption;
              if (stepAdoptionForGuard?.adopted === true
                && Math.round(Number(stepAdoptionForGuard.admittedParticleCountDelta) || 0) !== 0) {
                ctx.schroederParticleStorageAdoptionGuardState = {
                  admittedParticleCountDelta: stepAdoptionForGuard.admittedParticleCountDelta,
                  authoritativeParticleCount: stepAdoptionForGuard.authoritativeParticleCount
                };
              } else if (!schroederResult?.particleStorageAdoptionOscillationDetected) {
                ctx.schroederParticleStorageAdoptionGuardState = null;
              }
            }
            {
              const provenanceEntry = uploadProvenance[uploadProvenance.length - 1];
              if (provenanceEntry) {
                provenanceEntry.stepReadbackMode = step.readbackMode ?? null;
                provenanceEntry.stepStateLen = step.state?.length ?? null;
                provenanceEntry.stepThermalStateLen =
                  (step.thermalStep?.result || step.thermalStep)?.state?.length ?? null;
                provenanceEntry.stepReactionStateLen =
                  (step.reactionStep?.result || step.reactionStep)?.state?.length ?? null;
                const stepAdoption = step.schroederParticleStorageAdoption || null;
                provenanceEntry.stepAdopted = stepAdoption?.adopted ?? null;
                provenanceEntry.stepAdoptSourceCount = stepAdoption?.sourceParticleCount ?? null;
                provenanceEntry.stepAdoptDelta = stepAdoption?.admittedParticleCountDelta ?? null;
                provenanceEntry.stepAdoptAuthCount = stepAdoption?.authoritativeParticleCount ?? null;
                const stepCountSummary =
                  schroederResult?.particleStorageCountSummary?.countSummary
                  || step.schroederParticleStorageMaterialization?.countSummary
                  || null;
                provenanceEntry.stepCountSummary = stepCountSummary
                  ? {
                    rows: stepCountSummary.materializationRowCount ?? null,
                    admittedRows: stepCountSummary.admittedRowCount ?? null,
                    written: stepCountSummary.writtenTargetSlotCount ?? null,
                    appended: stepCountSummary.appendedTargetSlotCount ?? null,
                    freed: stepCountSummary.freedSourceSlotCount ?? null,
                    delta: stepCountSummary.admittedParticleCountDelta ?? null,
                    blocked: stepCountSummary.blockedRowCount ?? null
                  }
                  : null;
              }
            }
            currentSphParticleState = ctx.cloneSphParticleStateForNext(currentSphParticleState, step);
            currentMlsMpmParticleState = ctx.cloneMlsMpmParticleStateForNext(currentMlsMpmParticleState, step);
            currentSphParticleUpload = step.nextParticleUploads?.sphParticleUpload ?? null;
            currentMlsMpmParticleUpload = step.nextParticleUploads?.mlsMpmParticleUpload ?? null;
            currentSchroederSpatialSuccessorSourceFamily =
              step.schroederSpatialSuccessorSourceFamily
              ?? step.nextParticleUploads
                ?.schroederSpatialSuccessorSourceFamily
              ?? null;
            currentResidentProductMass = carriedResidentProductMass;
            currentSourceSlot = step.particlePingPong?.nextSlot ?? (currentSourceSlot === 0 ? 1 : 0);
            currentPhaseVolumeAssignmentOverlayFeedback =
              nextPhaseVolumeAssignmentOverlayFeedback.ready
                ? nextPhaseVolumeAssignmentOverlayFeedback
                : null;
            finalPhaseVolumeAssignmentOverlayFeedback = currentPhaseVolumeAssignmentOverlayFeedback;
          }
          let execution = null;
          const successorRetirementSettlementPromise =
            schroederSuccessorSourceFamilyRetirementSettlements.length === 0
              ? Promise.resolve([])
              : Promise.all(
                schroederSuccessorSourceFamilyRetirementSettlements.map(
                  ({ releasePromise }) => releasePromise
                )
              ).then(() => Promise.all(
                schroederSuccessorSourceFamilyRetirementSettlements.map(
                  ({ retirementPromise }) => retirementPromise
                )
              )).then((retirementReceipts) => retirementReceipts.map(
                (receipt, receiptIndex) => {
                  if (receipt?.settled !== true) {
                    throw new Error(
                      `Schroeder successor source-family retirement did not settle: ${receipt?.status || 'missing-receipt'}`
                    );
                  }
                  return {
                    index:
                      schroederSuccessorSourceFamilyRetirementSettlements[
                        receiptIndex
                      ].index,
                    schema: receipt.schema ?? null,
                    status: receipt.status ?? null,
                    settled: receipt.settled === true,
                    retired: receipt.retired === true,
                    quarantined: receipt.quarantined === true,
                    remainingLeaseCount: receipt.remainingLeaseCount ?? null,
                    sourceGenerationId: receipt.sourceGenerationId ?? null,
                    deviceId: receipt.deviceId ?? null
                  };
                }
              ));
          const spatialEpochSettlementPromise =
            schroederSpatialEpochReleaseSettlements.length === 0
              ? Promise.resolve([])
              : ctx.settleSchroederSpatialEpochBatchEvidence({
                settlements: schroederSpatialEpochReleaseSettlements,
                expectedCount: count
              });
          const compactFinalSchroeder = schroederStepSummaries.at(-1)
            ?? compactSchroederSameLevelMechanicsForSceneRecord(ctx, localState, finalSchroederResult);
          const finalPhaseVolumeAssignmentOverlayFeedbackSummary =
            ctx.summarizeSchroederPhaseVolumeAssignmentOverlayFeedback(
              finalPhaseVolumeAssignmentOverlayFeedback
            );
          localState.markResidentStepsProgress('resident-steps-schroeder-sequence-complete', {
            completedStepCount: stepSummaries.length,
            backend: finalStep?.backend || 'webgpu',
            schroederStatus: compactFinalSchroeder?.status ?? null,
            renderLodStatus: compactFinalSchroeder?.renderLodStatus ?? null,
            phaseVolumeAssignmentOverlayFeedbackStatus:
              finalPhaseVolumeAssignmentOverlayFeedbackSummary.status,
            phaseVolumeAssignmentOverlayFeedbackReady:
              finalPhaseVolumeAssignmentOverlayFeedbackSummary.ready === true
          });
          const rawFinalProductPlacementProvenance =
            finalStep?.diagnostics?.reactionProductPlacementProvenance ?? null;
          const finalProductPlacementSourceCountVerified = Boolean(
            productPlacementAccumulatorBuffer
            && productPlacementDispatchEvidenceComplete
            && rawFinalProductPlacementProvenance?.available === true
            && productPlacementSuccessfulDispatchCount === count
            && Number(rawFinalProductPlacementProvenance.sourceSummaryCount)
              === productPlacementSuccessfulDispatchCount
          );
          const finalProductPlacementProvenance = finalProductPlacementSourceCountVerified
            ? rawFinalProductPlacementProvenance
            : null;
          const productPlacementEvidenceIncomplete = Boolean(
            productPlacementAccumulatorBuffer
            && !productPlacementDispatchEvidenceComplete
          );
          const phaseVolumeSurfaceStressRequired =
            ctx.currentPhysicalLawGroups?.surfaceTension === true;
          const phaseVolumeSurfaceStressSubmissionCount =
            stepSummaries.reduce((count, summary, index) => (
              count + (
                ctx.exactPhaseVolumeSurfaceStressSubmissionForScene(
                  summary.phaseVolumeSurfaceStressSubmission,
                  schroederStepSummaries[index]
                )
                  ? 1
                  : 0
              )
            ), 0);
          const phaseVolumeSurfaceStressSubmissionEvidenceComplete = Boolean(
            phaseVolumeSurfaceStressRequired
            && stepSummaries.length === count
            && phaseVolumeSurfaceStressSubmissionCount === count
          );
          if (productPlacementEvidenceIncomplete && finalStep?.diagnostics) {
            const status = 'schroeder-scene-product-placement-dispatch-evidence-incomplete';
            finalStep.diagnostics.reactionProductPlacementProvenance = null;
            finalStep.diagnostics.reactionProductPlacementProvenanceStatus = status;
            finalStep.diagnostics.reactionProductPlacementMechanicsRefreshStatus =
              'product-placement-provenance-not-available-unproven-sequence';
            finalStep.diagnostics.reactionProductPlacementMechanicsRefreshCarried = false;
            finalStep.reactionProductPlacementMechanicsRefreshStatus =
              'product-placement-provenance-not-available-unproven-sequence';
            finalStep.reactionProductPlacementMechanicsRefreshCarried = false;
            const finalReactionResult = finalStep.reactionStep?.result || finalStep.reactionStep;
            if (finalReactionResult?.reactionSummary) {
              finalReactionResult.reactionSummary.productPlacementProvenance = null;
              finalReactionResult.reactionSummary.productPlacementProvenanceStatus = status;
            }
          }
          const schroederSequenceReadbackTelemetry =
            mergeGpuReadbackTelemetry(
              [
                ...schroederStepSummaries.map((summary, index) => ({
                  source: `schroeder-step-${index}`,
                  telemetry: summary
                })),
                {
                  source: 'scene-coordinator',
                  telemetry: createGpuReadbackTelemetry({
                    scope: 'sph-phase-scene-schroeder-sequence-coordinator'
                  })
                }
              ],
              { scope: 'sph-phase-scene-schroeder-resident-sequence' }
            );
          const sequenceFullParticleReadbackPerformed =
            schroederStepSummaries.some(
              (summary) => summary?.fullParticleReadbackPerformed === true
            );
          const sequenceFullParticleReadbackFree = Boolean(
            schroederStepSummaries.length === count
            && schroederStepSummaries.every(
              (summary) => summary?.fullParticleReadbackFree === true
            )
          );
          const sequenceResidentContinuationReady = Boolean(
            sequenceFullParticleReadbackFree
            && compactFinalSchroeder?.residentContinuationReady === true
            && finalStep?.residentContinuationReady === true
          );
          const schroederHierarchyHostTimingSnapshot =
            localState.schroederHierarchyHostTiming?.snapshot() ?? null;
          ctx.scene.userData.schroederHierarchyHostTiming =
            schroederHierarchyHostTimingSnapshot;
          execution = {
            schema: ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA,
            backend: finalStep?.backend || 'webgpu',
            status: 'resident-steps-executed',
            schroederSimulation: true,
            schroederSameLevelSequenceStatus: 'schroeder-same-level-resident-steps-executed',
            schroederSameLevelMechanics: compactFinalSchroeder,
            schroederSameLevelMechanicsSummaries: schroederStepSummaries,
            schroederHierarchyHostTiming:
              schroederHierarchyHostTimingSnapshot,
            schroederSpatialEpochTransactionSummaries:
              schroederStepSummaries
                .map((summary) => summary?.spatialEpochTransaction || null)
                .filter(Boolean),
            schroederHierarchyArtifactLedgerSummaries:
              schroederStepSummaries
                .map((summary) => summary?.hierarchyArtifactLedger || null)
                .filter(Boolean),
            schroederSpatialEpochReleaseSettlementScheduledCount:
              schroederSpatialEpochReleaseSettlements.length,
            schroederSpatialEpochReleaseSettlementCount: 0,
            schroederSpatialEpochReleaseSettlementStatus:
              schroederSpatialEpochReleaseSettlements.length === 0
                ? 'not-required'
                : 'pending-background-owner-settlement',
            schroederSpatialEpochReleaseSettlementError: null,
            schroederSpatialEpochReleaseSettlementComplete:
              schroederSpatialEpochReleaseSettlements.length === 0,
            schroederSuccessorSourceFamilyRetirementScheduledCount:
              schroederSuccessorSourceFamilyRetirementSettlements.length,
            schroederSuccessorSourceFamilyRetirementCount: 0,
            schroederSuccessorSourceFamilyRetirementStatus:
              schroederSuccessorSourceFamilyRetirementSettlements.length === 0
                ? 'not-required'
                : 'pending-background-retirement',
            schroederSuccessorSourceFamilyRetirementError: null,
            schroederSuccessorSourceFamilyRetirementComplete:
              schroederSuccessorSourceFamilyRetirementSettlements.length === 0,
            schroederSuccessorSourceFamilyRetirementReceipts: [],
            schroederHierarchyArtifactLedgerSettlementCount: 0,
            schroederHierarchyArtifactLedgerSettlementStatus:
              schroederSpatialEpochReleaseSettlements.length === 0
                ? 'not-required'
                : 'pending-background-owner-settlement',
            schroederHierarchyArtifactLedgerSettlementError: null,
            schroederHierarchyArtifactLedgerSettlementComplete:
              schroederSpatialEpochReleaseSettlements.length === 0,
            schroederPressureInterfaceOwnerScope:
              pressureInterfaceOwnerScopeDiagnosticSample,
            schroederPressureInterfaceOwnerScopeStatus:
              pressureInterfaceOwnerScopeDiagnosticSample?.status ?? null,
            schroederPressureInterfaceOwnerScopeDiagnosticRequested:
              pressureInterfaceOwnerScopeDiagnosticRequested,
            schroederPressureInterfaceOwnerScopeDiagnosticSampleCount:
              pressureInterfaceOwnerScopeDiagnosticSample ? 1 : 0,
            schroederPressureInterfaceOwnerScopeDiagnosticAttemptCount:
              pressureInterfaceOwnerScopeDiagnosticSample ? 1 : 0,
            schroederPressureInterfaceOwnerScopeDiagnosticEligibleCount:
              pressureInterfaceOwnerScopeDiagnosticSample?.eligible === true ? 1 : 0,
            schroederPressureInterfaceOwnerScopeDiagnosticSubmittedCount:
              pressureInterfaceOwnerScopeDiagnosticSample?.status
                === 'schroeder-pressure-interface-owner-scope-submitted' ? 1 : 0,
            schroederPressureInterfaceOwnerScopeDiagnosticBorrowedCount:
              pressureInterfaceOwnerScopeDiagnosticSample?.borrowedSpatialGeneration === true
                ? 1
                : 0,
            schroederPressureInterfaceOwnerScopeCompactDiagnosticReadbackCount:
              pressureInterfaceOwnerScopeDiagnosticSample
                ?.compactDiagnosticReadbackPerformed === true ? 1 : 0,
            schroederPressureInterfaceOwnerScopeFullParticleReadbackPerformed: false,
            schroederPressureInterfaceOwnerScopeDiagnosticSampleIndex:
              pressureInterfaceOwnerScopeDiagnosticSampleIndex,
            schroederPressureInterfaceOwnerScopeDiagnosticCadence:
              pressureInterfaceOwnerScopeDiagnosticCadence,
            schroederPressureInterfaceOwnerScopeDiagnosticSkipped:
              pressureInterfaceOwnerScopeDiagnosticSkipReason !== null,
            schroederPressureInterfaceOwnerScopeDiagnosticSkipReason:
              pressureInterfaceOwnerScopeDiagnosticSkipReason,
            schroederPhaseVolumeNextTickAssignmentOverlay:
              finalPhaseVolumeAssignmentOverlayFeedback?.phaseVolumeAssignmentOverlay ?? null,
            schroederPhaseVolumeAssignmentOverlayFeedback:
              finalPhaseVolumeAssignmentOverlayFeedbackSummary,
            phaseVolumeAssignmentOverlayFeedback:
              finalPhaseVolumeAssignmentOverlayFeedbackSummary,
            phaseVolumeAssignmentOverlayFeedbackStatus:
              finalPhaseVolumeAssignmentOverlayFeedbackSummary.status,
            phaseVolumeAssignmentOverlayFeedbackReady:
              finalPhaseVolumeAssignmentOverlayFeedbackSummary.ready === true,
            stepCount: count,
            completedStepCount: stepSummaries.length,
            compactSummaryMode: localState.requestedCompactSummaryMode,
            compactSummaryScope: localState.requestedCompactSummaryScope,
            activeGridDispatchPlanRefreshMode: localState.requestedActiveGridDispatchPlanRefreshMode,
            retainIntermediateSteps: localState.retainIntermediateSteps,
            retainedIntermediateStepCount: retainedSteps.length,
            retainedSteps,
            finalStep,
            stepSummaries,
            phaseVolumeSurfaceStressRequired,
            phaseVolumeSurfaceStressExpectedSubmissionCount:
              phaseVolumeSurfaceStressRequired ? count : 0,
            phaseVolumeSurfaceStressSubmissionCount,
            phaseVolumeSurfaceStressSubmissionEvidenceComplete,
            schroederUploadProvenance: uploadProvenance,
            nextSphParticleState: currentSphParticleState,
            nextMlsMpmParticleState: currentMlsMpmParticleState,
            nextParticleUploads: finalStep?.nextParticleUploads ?? null,
            nextResidentProductMass: currentResidentProductMass,
            nextParticleBufferMode: finalStep?.nextParticleBufferMode ?? 'not-available',
            readbackMode: finalStep?.readbackMode ?? localState.requestedReadbackMode,
            fullParticleReadbackPerformed:
              sequenceFullParticleReadbackPerformed,
            fullParticleReadbackFree:
              sequenceFullParticleReadbackFree,
            residentContinuationReady:
              sequenceResidentContinuationReady,
            ...schroederSequenceReadbackTelemetry,
            renderStateReadbackAvailable: finalStep?.renderStateReadbackAvailable ?? false,
            portableSummary: finalSchroederResult?.portableSummary ?? null,
            renderLod: finalSchroederResult?.portableSummary?.renderLod ?? null,
            localRetainedRenderBuffers: finalSchroederResult?.localRetainedRenderBuffers ?? null,
            schroederLocalRetainedRenderBuffers:
              finalSchroederResult?.schroederLocalRetainedRenderBuffers
              || finalSchroederResult?.localRetainedRenderBuffers
              || null,
            levelAssignment: finalSchroederResult?.levelAssignment ?? null,
            activeNodeList: finalSchroederResult?.activeNodeList ?? null,
            activeNodeIndex: finalSchroederResult?.activeNodeIndex ?? null,
            activeNodeSortedIndex: finalSchroederResult?.activeNodeSortedIndex ?? null,
            lawQueue: finalSchroederResult?.lawQueue ?? null,
            lawNeighborCandidates: finalSchroederResult?.lawNeighborCandidates ?? null,
            crossLevelCoupling: finalSchroederResult?.crossLevelCoupling ?? null,
            conservationSummary: finalSchroederResult?.conservationSummary ?? null,
            phaseVolumeMigration: finalSchroederResult?.phaseVolumeMigration ?? null,
            schroederPhaseVolumeMigration: finalSchroederResult?.phaseVolumeMigration ?? null,
            phaseVolumeMigrationStatus:
              finalSchroederResult?.phaseVolumeMigrationStatus ?? null,
            phaseVolumeLevelUpdate: finalSchroederResult?.phaseVolumeLevelUpdate ?? null,
            schroederPhaseVolumeLevelUpdate:
              finalSchroederResult?.phaseVolumeLevelUpdate ?? null,
            phaseVolumeLevelUpdateStatus:
              finalSchroederResult?.phaseVolumeLevelUpdateStatus ?? null,
            phaseVolumeLevelUpdateConsumerStatus:
              finalSchroederResult?.phaseVolumeLevelUpdateConsumerStatus ?? null,
            phaseVolumeNextTickAssignmentOverlay:
              finalSchroederResult?.phaseVolumeNextTickAssignmentOverlay ?? null,
            phaseVolumeNextTickAssignmentOverlayStatus:
              finalSchroederResult?.phaseVolumeNextTickAssignmentOverlayStatus ?? null,
            phaseVolumeNextTickAssignmentOverlayConsumerStatus:
              finalSchroederResult?.phaseVolumeNextTickAssignmentOverlayConsumerStatus ?? null,
            phaseVolumeDiagnosticSummary:
              finalSchroederResult?.phaseVolumeDiagnosticSummary ?? null,
            schroederPhaseVolumeDiagnosticSummary:
              finalSchroederResult?.phaseVolumeDiagnosticSummary ?? null,
            phaseVolumeDiagnosticSummaryStatus:
              finalSchroederResult?.phaseVolumeDiagnosticSummaryStatus ?? null,
            schroederPhaseVolumeDiagnosticSummaryStatus:
              finalSchroederResult?.phaseVolumeDiagnosticSummaryStatus ?? null,
            phaseVolumeDiagnosticSummaryConsumerStatus:
              finalSchroederResult?.phaseVolumeDiagnosticSummaryConsumerStatus ?? null,
            residentAuthorityLedgerStatus: finalStep?.residentAuthorityLedgerStatus ?? null,
            residentAuthorityFamilyOwners: finalStep?.residentAuthorityFamilyOwners || finalStep?.residentAuthoritySummary?.familyOwners || {},
            residentAuthorityWarnings: [...(finalStep?.residentAuthorityWarnings || [])],
            residentAuthorityBlockers: [...(finalStep?.residentAuthorityBlockers || [])],
            residentBufferLeaseLedgerStatus: finalStep?.residentBufferLeaseLedgerStatus ?? null,
            residentBufferLeaseResourceCount: finalStep?.residentBufferLeaseResourceCount ?? 0,
            residentBufferLeaseActiveLeaseCount: finalStep?.residentBufferLeaseActiveLeaseCount ?? 0,
            residentBufferLeaseWarnings: [...(finalStep?.residentBufferLeaseWarnings || [])],
            residentBufferLeaseBlockers: [...(finalStep?.residentBufferLeaseBlockers || [])],
            reactionProductPlacementAccumulatorStatus:
              finalProductPlacementProvenance?.status
              ?? (productPlacementEvidenceIncomplete
                  ? 'schroeder-scene-product-placement-dispatch-evidence-incomplete'
                  : (rawFinalProductPlacementProvenance
                  ? 'schroeder-scene-product-placement-source-count-unproven'
                  : (productPlacementAccumulatorBuffer
                      ? 'schroeder-scene-product-placement-accumulator-not-read'
                      : 'schroeder-scene-product-placement-accumulator-not-run'))),
            reactionProductPlacementAccumulatorByteLength:
              productPlacementAccumulatorBuffer ? productPlacementAccumulatorByteLength : 0,
            reactionProductPlacementReadbackCadence: productPlacementAccumulatorBuffer
              ? 'schroeder-scene-resident-sequence-final-only'
              : null,
            reactionProductPlacementSuccessfulDispatchCount:
              productPlacementSuccessfulDispatchCount,
            reactionProductPlacementDispatchEvidenceComplete:
              productPlacementAccumulatorBuffer
                ? productPlacementDispatchEvidenceComplete
                : null,
            reactionProductPlacementSourceCountVerified:
              finalProductPlacementSourceCountVerified,
            reactionProductPlacementProvenance:
              finalProductPlacementProvenance,
            gpuAuthoritativeState: false,
            scientificValidation: false,
            sphValidation: false,
            phaseChangeValidation: false,
            fullPhysicsValidation: false
          };
          execution.schroederPhaseVolumeDiagnostics =
            ctx.summarizeSchroederPhaseVolumeDiagnosticStatus(execution);
          successorRetirementSettlementPromise.then(
            (retirementReceipts) => {
              schroederSuccessorSourceFamilyRetirementReceipts.splice(
                0,
                schroederSuccessorSourceFamilyRetirementReceipts.length,
                ...retirementReceipts
              );
              execution.schroederSuccessorSourceFamilyRetirementCount =
                retirementReceipts.length;
              execution.schroederSuccessorSourceFamilyRetirementStatus =
                'background-retirement-complete';
              execution.schroederSuccessorSourceFamilyRetirementError = null;
              execution.schroederSuccessorSourceFamilyRetirementComplete =
                retirementReceipts.length
                  === schroederSuccessorSourceFamilyRetirementSettlements.length
                && retirementReceipts.every((receipt) => (
                  receipt.settled === true
                  && receipt.remainingLeaseCount === 0
                ));
              execution.schroederSuccessorSourceFamilyRetirementReceipts =
                retirementReceipts.map((receipt) => ({ ...receipt }));
              localState.markResidentStepsProgress(
                'resident-steps-schroeder-successor-retirement-complete',
                { retirementCount: retirementReceipts.length }
              );
            },
            (error) => {
              const reason =
                error instanceof Error ? error.message : String(error);
              execution.schroederSuccessorSourceFamilyRetirementStatus =
                'background-retirement-failed';
              execution.schroederSuccessorSourceFamilyRetirementError =
                reason;
              execution.schroederSuccessorSourceFamilyRetirementComplete =
                false;
              localState.markResidentStepsProgress(
                'resident-steps-schroeder-successor-retirement-failed',
                { reason }
              );
            }
          );
          spatialEpochSettlementPromise.then(
            (settledSpatialEpochs) => {
              for (const settlement of settledSpatialEpochs) {
                const { transactionSummary } = settlement;
                const previousCompact =
                  schroederStepSummaries[settlement.index] || null;
                const generationSummary = settlement.generationSummary;
                const settledTransactionSummary = {
                  ...transactionSummary,
                  successorEpochEvidence:
                    previousCompact?.successorEpochEvidence ?? null
                };
                const settledCompact = {
                  ...previousCompact,
                  spatialEpochGeneration: generationSummary,
                  spatialEpochTransaction: settledTransactionSummary,
                  hierarchyArtifactLedger: settlement.artifactLedgerSummary
                };
                schroederStepSummaries[settlement.index] = settledCompact;
                settlement.step.schroederSameLevelMechanics = settledCompact;
                settlement.step.schroederSpatialEpochTransaction =
                  settledTransactionSummary;
                settlement.step.schroederHierarchyArtifactLedgerSummary =
                  settlement.artifactLedgerSummary;
              }
              execution.schroederSameLevelMechanics =
                schroederStepSummaries.at(-1) ?? null;
              execution.schroederSameLevelMechanicsSummaries =
                schroederStepSummaries;
              execution.schroederSpatialEpochTransactionSummaries =
                schroederStepSummaries
                  .map((summary) => summary?.spatialEpochTransaction || null)
                  .filter(Boolean);
              execution.schroederHierarchyArtifactLedgerSummaries =
                schroederStepSummaries
                  .map((summary) => summary?.hierarchyArtifactLedger || null)
                  .filter(Boolean);
              execution.schroederSpatialEpochReleaseSettlementCount =
                settledSpatialEpochs.length;
              execution.schroederSpatialEpochReleaseSettlementStatus =
                'background-owner-settlement-complete';
              execution.schroederSpatialEpochReleaseSettlementError = null;
              execution.schroederSpatialEpochReleaseSettlementComplete =
                settledSpatialEpochs.length === count
                && schroederStepSummaries.every((summary) => (
                  summary?.spatialEpochTransaction?.state === 'released'
                  && summary?.spatialEpochTransaction?.counters?.releaseCount
                    === 1
                ));
              execution.schroederHierarchyArtifactLedgerSettlementCount =
                schroederStepSummaries.filter(
                  (summary) => summary?.hierarchyArtifactLedger?.safe === true
                ).length;
              execution.schroederHierarchyArtifactLedgerSettlementStatus =
                'background-owner-settlement-complete';
              execution.schroederHierarchyArtifactLedgerSettlementError =
                null;
              execution.schroederHierarchyArtifactLedgerSettlementComplete =
                schroederStepSummaries.length === count
                && schroederStepSummaries.every(
                  (summary) => summary?.hierarchyArtifactLedger?.safe === true
                );
              localState.markResidentStepsProgress(
                'resident-steps-schroeder-owner-settlement-complete',
                { settlementCount: settledSpatialEpochs.length }
              );
            },
            (error) => {
              const reason =
                error instanceof Error ? error.message : String(error);
              execution.schroederSpatialEpochReleaseSettlementStatus =
                'background-owner-settlement-failed';
              execution.schroederSpatialEpochReleaseSettlementError = reason;
              execution.schroederSpatialEpochReleaseSettlementComplete =
                false;
              execution.schroederHierarchyArtifactLedgerSettlementStatus =
                'background-owner-settlement-failed';
              execution.schroederHierarchyArtifactLedgerSettlementError =
                reason;
              execution.schroederHierarchyArtifactLedgerSettlementComplete =
                false;
              localState.markResidentStepsProgress(
                'resident-steps-schroeder-owner-settlement-failed',
                { reason }
              );
            }
          );
          const backgroundSettlementPromise = Promise.all([
            successorRetirementSettlementPromise,
            spatialEpochSettlementPromise
          ]).then(() => true);
          backgroundSettlementPromise.catch(() => {});
          Object.defineProperties(execution, {
            queueOrderedPriorResidentExecutionFinalConsumer: {
              value: priorResidentExecutionFinalConsumer,
              enumerable: false
            },
            schroederSuccessorSourceFamilyRetirementPromise: {
              value: successorRetirementSettlementPromise,
              enumerable: false,
              configurable: true
            },
            schroederSpatialEpochSettlementPromise: {
              value: spatialEpochSettlementPromise,
              enumerable: false,
              configurable: true
            },
            schroederBackgroundSettlementPromise: {
              value: backgroundSettlementPromise,
              enumerable: false,
              configurable: true
            }
          });
          return execution;
          } finally {
            if (productPlacementAccumulatorBuffer) {
              deferSubmittedWorkCleanup(
                localState.resolvedDeviceResult.device,
                destroyProductPlacementAccumulator
              );
            }
          }
          };

export const runGenericResidentStepsWithSuccessorRetirementRecord = async (ctx, localState, 
          options
        ) => {
          const sourceFamily =
            options.schroederSpatialSuccessorSourceFamily
            ?? options.nextParticleUploads
              ?.schroederSpatialSuccessorSourceFamily
            ?? null;
          if (!sourceFamily) {
            return ctx.runMlsMpmResidentStepsWithOptionalWebGpu(options);
          }
          const consumption =
            ctx.beginSchroederSpatialSuccessorSourceFamilyConsumption({
              sourceFamily,
              device: localState.resolvedDeviceResult.device,
              consumerStage:
                'generic-scene-resident-steps-successor-source-family',
              retirementReason:
                'generic scene resident continuation superseded',
              ownerFence: Promise.resolve()
            });
          let result;
          let releasePromise;
          try {
            result = await ctx.runMlsMpmResidentStepsWithOptionalWebGpu(options);
          } finally {
            let exactConsumerFence;
            try {
              exactConsumerFence = localState.resolvedDeviceResult.device.queue
                .onSubmittedWorkDone();
            } catch (error) {
              exactConsumerFence = Promise.reject(error);
            }
            releasePromise = consumption.releaseAfter(exactConsumerFence);
            releasePromise.catch(() => {});
          }
          const retirementSettlementPromise = Promise.all([
            releasePromise,
            consumption.retirementPromise
          ]);
          result.schroederSuccessorSourceFamilyRetirement = {
            schema: null,
            status: 'pending-background-retirement',
            settled: false,
            retired: false,
            quarantined: false,
            sourceGenerationId: sourceFamily.sourceGenerationId ?? null,
            releaseStatus: null,
            remainingLeaseCount: null,
            error: null
          };
          retirementSettlementPromise.then(
            ([releaseReceipt, retirementReceipt]) => {
              if (retirementReceipt?.settled !== true) {
                throw new Error(
                  `Generic resident successor retirement did not settle: ${retirementReceipt?.status || 'missing-receipt'}`
                );
              }
              result.schroederSuccessorSourceFamilyRetirement = {
                schema: retirementReceipt.schema ?? null,
                status: retirementReceipt.status ?? null,
                settled: true,
                retired: retirementReceipt.retired === true,
                quarantined: retirementReceipt.quarantined === true,
                sourceGenerationId:
                  retirementReceipt.sourceGenerationId ?? null,
                releaseStatus: releaseReceipt?.status ?? null,
                remainingLeaseCount:
                  releaseReceipt?.remainingLeaseCount ?? null,
                error: null
              };
            },
            (error) => {
              result.schroederSuccessorSourceFamilyRetirement = {
                ...result.schroederSuccessorSourceFamilyRetirement,
                status: 'background-retirement-failed',
                settled: false,
                error:
                  error instanceof Error ? error.message : String(error)
              };
            }
          ).catch((error) => {
            result.schroederSuccessorSourceFamilyRetirement = {
              ...result.schroederSuccessorSourceFamilyRetirement,
              status: 'background-retirement-failed',
              settled: false,
              error: error instanceof Error ? error.message : String(error)
            };
          });
          Object.defineProperty(
            result,
            'schroederSuccessorSourceFamilyRetirementPromise',
            {
              value: retirementSettlementPromise,
              enumerable: false
            }
          );
          return result;
        };

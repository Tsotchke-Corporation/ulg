import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_BYTE_LENGTH,
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_VERTEX_COUNT,
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL,
  SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL,
  buildNativeSurfaceCameraInteractionState,
  clampSurfaceMeshToWorldBounds,
  compactPositionCameraUniformPayload,
  createSphSurfaceDrawExecutionFromSurfaceVertices,
  finiteSurfaceBounds,
  finiteVector3,
  normalizeVector3ForUniform,
  packNativeSurfaceBoxWireframeUniforms,
  resolveCompactPositionSurfaceDrawState,
  resolveNativeSurfaceDrawInput,
  retainedSurfaceMeshBoundsStatus,
  settleNativeSurfaceCameraDampingForPresentationState,
  summarizeThreeCompactSurfaceVertexRows,
  surfaceBoundsPaddingMFromRadius,
  surfaceMeshWorldBounds
} from '../src/visualization/sphSceneWgslAndCameraMath.js';

import {
  averageBatchColor,
  computeClosureDerivedEmissiveTemperatureK,
  diagnosticRenderFieldResolutionForBudget,
  hasCpuSurfaceGeometryBatches,
  materialKeysFromReactionTable,
  nativeMarchingCubesDescriptorSignature,
  opticalTableMatchesMaterialBankWarmInputs,
  productMaterialKeysFromReactionTable,
  renderFieldRowsBufferByteLengthForSurfaceTable,
  resolveWorkerBackgroundImageUrl,
  summarizeDecodedRenderRows,
  summarizeNativeMarchingCubesAdapterCache,
  summarizeRenderFieldBufferVolumeDescriptors,
  summarizeResidentRenderFieldRowsBufferPool
} from '../src/visualization/sphSceneOpticalAndSurfaceHelpers.js';

import {
  addWorkerLaneSpatialKeyChurnCounter,
  buildCompactWorkerOffscreenResidentStageStatus,
  buildMlsMpmResidentStepSignature,
  buildMlsMpmResidentStepsSignature,
  buildPeerComputeRenderOwnershipPolicyRenderStateFields,
  buildResidentSurfaceDrawUnavailableRecord,
  buildWorkerOffscreenPresentationRenderStateFields,
  commitWorkerLaneSpatialKeyChurnCumulativeTotals,
  compactWorkerOffscreenRetainedCompactSnapshotStatus,
  createWorkerLaneSpatialKeyChurnCumulativeTotals,
  mlsMpmGpuParticleSignature,
  normalizeResidentStepCount,
  recordOptInSphCadenceTimelineEvent,
  resolveWorkerLaneRouteAdmission,
  resolveWorkerOffscreenResidentStageChainAutoSource,
  schroederRenderProxyNativeExecutorSignature,
  sphGpuParticleSignature,
  sphReactionTableSignature,
  workerLaneFailClosedReasonFromStatus,
  workerLaneFallbackError,
  workerLaneSeedLineageFromUpload,
  workerLaneSpatialKeyChurnCumulativeSnapshot
} from '../src/visualization/sphSceneHudAndWorkerTelemetry.js';

import {
  applySphNativeWebGpuSurfaceConsumerCandidateForegroundProof,
  applySphNativeWebGpuSurfaceConsumerOffscreenValidation,
  buildSphNativeSurfaceCandidateValidationSchedulerPublicState,
  buildStagedSphNativeSurfaceCandidateValidationResult,
  evaluateSphNativeSurfaceCandidatePublicationAdmission,
  lookupSphNativeSurfaceCandidateValidationCompletion,
  nativeSurfaceCompletionHandoffExactInteger,
  nativeSurfaceTemperatureAttachmentFingerprint,
  nativeSurfaceTemperatureAttachmentState,
  nativeSurfaceTemperatureLineageState,
  resolveSphNativeWebGpuSurfaceVisibleConsumerCapability,
  sphNativeSurfaceCandidateCommandFamilyKey,
  sphResidentSurfaceRefractionBackfaceCacheHit,
  stagedSphNativeSurfaceCandidateDrawPlan,
  validateSchroederNativeSurfaceTemperatureAttachmentRecord,
  validateSchroederNativeSurfaceTemperatureRecord
} from '../src/visualization/sphSceneCandidateValidationHelpers.js';

import {
  buildSphRendererInitStatusRecord,
  buildWorkerLaneResidentExecutionFromScheduleResult,
  buildWorkerOffscreenMechanicsStagePayload,
  buildWorkerOffscreenMechanicsStageRecord,
  buildWorkerOffscreenResidentStageChainAutoBaseStatus,
  buildWorkerOffscreenResidentStageRenderStateFields,
  buildWorkerOffscreenRetainedCompactSnapshotBlockedStatus,
  buildWorkerOffscreenRetainedCompactSnapshotExportRequest,
  buildWorkerOffscreenRetainedCompactSnapshotExportSignature,
  buildWorkerOffscreenRetainedStateContinuationPlan,
  buildWorkerOffscreenRetainedStateContinuationStatus,
  buildWorkerOffscreenRetainedStatePromotionAdmissionBlockedStatus,
  buildWorkerOffscreenRetainedStatePromotionAdmissionFailedStatus,
  buildWorkerOffscreenRetainedStatePromotionCandidateRecord,
  waitForWorkerLaneCommittedPresentationStatus,
  waitForWorkerLaneScheduleTerminalStatus,
  waitForWorkerLaneSeedTerminalStatus
} from '../src/visualization/sphSceneWorkerOffscreenHelpers.js';

import {
  buildSphResidentSurfaceDrawRenderBridge,
  configureSphNativeWebGpuSurfaceConsumerCanvas,
  ensureSphNativeSurfaceBackgroundRendererPipeline,
  ensureSphNativeSurfaceBoxWireframePipeline,
  ensureSphNativeWebGpuSurfaceConsumerRecord,
  ensureSphNativeWebGpuSurfacePixelValidationTextureForBridge,
  ensureSphResidentSurfaceDrawDepthViewTarget,
  ensureSphResidentSurfaceDrawOitTargetsForBridge
} from '../src/visualization/sphSceneWebGpuBridgeBuilders.js';

import {
  beginSphNativeWebGpuSurfaceConsumerOffscreenValidationPass,
  beginSphNativeWebGpuSurfaceConsumerPixelValidationPass,
  beginSphNativeWebGpuSurfaceConsumerReadbackSmokeValidationPass,
  clearSphResidentSurfaceRefractionTargetBindings,
  commitSphResidentSurfaceRefractionBackfaceCache,
  destroySphResidentSurfaceRefractionTargetSet,
  detachSphResidentSurfaceRefractionTargetSet,
  ensureSphNativeWebGpuSurfaceOffscreenValidationTargetsForBridge,
  ensureSphResidentSurfaceRefractionTargetSet,
  prepareSphNativeWebGpuSurfaceForegroundValidationGenerationRecord,
  publishSphNativeWebGpuSurfaceConsumerBrowserFrameValidationRecord,
  publishSphNativeWebGpuSurfaceConsumerPixelValidationRecord,
  publishSphNativeWebGpuSurfaceConsumerReadbackSmokeValidationRecord,
  refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridgeRecord,
  releaseSphResidentSurfaceRefractionTargetsWhenOpaque,
  retireSphResidentSurfaceRefractionTargetSet,
  runResidentWebGpuDeviceMapSmokeCheck,
  runResidentWebGpuDeviceTextureReadbackSmokeCheck,
  scheduleSphNativeWebGpuSurfaceValidationPendingTimeoutForBridge,
  syncVisibleGpuConsumerDiagnosticsToRenderState
} from '../src/visualization/sphSceneWebGpuValidationAndSmokeHelpers.js';

import {
  buildSphNativeSurfaceCandidatePresentationSnapshot,
  createSphNativeSurfaceCandidateSchroederProxyPlanRecord,
  createStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord,
  detachStagedSphNativeSurfaceCandidatePresentationReadbackBuffer,
  ensureStagedSphNativeSurfaceCandidateForegroundValidationTargetsRecord,
  ensureStagedSphNativeSurfaceCandidatePresentationTargetsRecord,
  isolateSphNativeSurfaceCandidatePresentationResourcesRecord,
  presentStagedSphNativeSurfaceCandidateCompositeRecord,
  releaseStagedSphNativeSurfaceCandidatePresentationTargetsRecord,
  replaceStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord,
  resolveSphNativeSurfaceCandidatePresentationStagingCapabilityRecord,
  retireStagedSphNativeSurfaceCandidatePresentationAfterCopyRecord,
  sphNativeSurfaceCandidatePresentationNumberList,
  validateSphNativeSurfaceCandidatePresentationSnapshotRecord,
  validateSphNativeSurfaceCandidateSchroederProxySubmission
} from '../src/visualization/sphSceneStagedCandidatePresentation.js';

import {
  applyPressureInterfaceForceRowsConsumerQueueEvidence,
  destroyTemporaryPressureInterfaceForceRowsUploadRecord,
  ensureResidentFieldRowsBufferPoolRecord,
  pressureConsumerQueueEvidenceFromExecution,
  pressureUploadCompletionStatusFromConsumer,
  retainSphNativeSurfaceCandidateCompletionHandoffEntry,
  runStagedSphNativeSurfaceCandidateForegroundPresentationValidation
} from '../src/visualization/sphSceneForegroundValidationRunner.js';

import {
  activateSphNativeSurfaceRenderBridgeCandidateRecord,
  attachAdditionalNativeSurfaceDrawsToBridge,
  attachNativeSurfaceTemperatureRowsToTranslationRecord,
  beginSphNativeSurfaceProvisionalResourceReceiptRecord,
  destroyExtensionSurfaceTranslationOnceRecord,
  discardSphNativeSurfaceRenderBridgeCandidateRecord,
  discardStagedSphResidentSurfaceDrawCandidateRecord,
  encodeAndSubmitNativeSurfaceTemperatureRowsRecord,
  flushSphNativeWebGpuSurfaceDeferredResourceReleasesRecord,
  forceDrainSphNativeWebGpuSurfaceDeferredResourceReleasesRecord,
  prepareStagedSphResidentSurfaceDrawCandidateCommitRecord,
  publishSphNativeWebGpuSurfaceDeferredResourceReleaseRecord,
  releasePreviousSphResidentSurfaceDrawResourcesRecord,
  releaseSphResidentSurfaceDrawResourcesRecord,
  rollbackSphNativeSurfaceRenderBridgeCandidateRecord,
  settleSphNativeSurfaceProvisionalResourceReceiptRecord,
  stageSphNativeSurfaceRenderBridgeCandidateRecord
} from '../src/visualization/sphSceneNativeSurfaceTransactionHelpers.js';

import {
  SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE,
  SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
  buildSphResidentSurfaceDrawBridgeRecord,
  extractNativeMarchingCubesSurfaceForRenderFieldDescriptorRecord,
  getNativeMarchingCubesAdapterForDescriptorRecord,
  refreshSphResidentSurfaceDrawFromExtensionRecord
} from '../src/visualization/sphSceneSurfaceBridgeAndExtensionRunners.js';

import {
  publishMlsMpmResidentStepArtifactsRecord,
  refreshMlsMpmG2pReconstructionRecord,
  refreshMlsMpmGpuParticleBuffersRecord,
  refreshMlsMpmGridUpdateRecord,
  refreshMlsMpmMechanicsPredictionRecord,
  refreshMlsMpmP2gGridProjectionRecord,
  refreshSphGpuParticleBuffersRecord
} from '../src/visualization/sphSceneMlsMpmStageRunners.js';

import {
  admitPressureInterfaceForceSolverForGridUploadRecord,
  applyOpticalGpuRowToDrawTargetRecord,
  blockedPressureInterfaceForceRowsUploadRecord,
  borrowPressureInterfaceForceRowsForStageRecord,
  publishSphResidentPressureInterfaceStateRecord,
  refreshOpticalGpuLookupRecord
} from '../src/visualization/sphSceneInterfaceAndOpticalRunners.js';

import {
  admitSchroederNativeSurfaceTranslationRecord,
  awaitResidentSurfaceDrawSubmitFenceRecord,
  createSphResidentRenderRowsWebGpuOverlayBridgeRecord,
  ensureSphNativeSurfaceCandidateValidationSchedulerRecord,
  publishStagedAdditionalNativeSurfaceDrawsRecord,
  tickPageNativeNuclearCherenkovForExecutionRecord,
  trackResidentSurfaceDrawSubmitFenceRecord,
  watchSphWebGpuDeviceLossRecord
} from '../src/visualization/sphSceneCandidateCommitAndScheduler.js';

import {
  advanceMlsMpmResidentExecutionGenerationRecord,
  clearMlsMpmResidentExecutionArtifactsRecord,
  createFreshWorkerSchroederLaneStateRecord,
  createWorkerLanePageTimingRecord,
  publishWorkerOffscreenPresentationStatusRecord,
  workerOffscreenMechanicsStagePayloadRecord
} from '../src/visualization/sphSceneWorkerOffscreenContinuationRunners.js';

import {
  runWorkerLaneSchroederResidentScheduleRecord
} from '../src/visualization/sphSceneWorkerLaneScheduleRunner.js';

import {
  beginResidentGpuWorkRecord,
  captureSkippedResidentRenderSurfaceStateRecord,
  createResidentRenderSurfaceStateRecord,
  publishRendererInitStatusRecord,
  setBackgroundColorRecord,
  setLightingModeRecord
} from '../src/visualization/sphSceneSurfaceBatchAndStateRunners.js';

import {
  ULG_SPH_PHASE_CARRIER_PLAN_V1_SCHEMA,
  ULG_SPH_PHASE_CARRIER_PLAN_V2_SCHEMA,
  captureUlgMechanicsResidentStageWorkerCompactSnapshotExportSources,
  cloneAndDeepFreezeWorkerScheduleValue,
  cloneFloat32Rows,
  clonePhaseCarrierPlanForParticleCount,
  cloneableValueRecord,
  collectLaneOwnedGpuBuffers,
  compactSnapshotExportSourcesBlocked,
  exactGasPressureTransportGraphRecords,
  exactGasPressureTransportRawAliasIssue,
  isGasPressureBufferRef,
  laneKeyFor,
  phaseCarrierPlansEqual,
  retainedRefsForStageResult,
  workerStageCopyBudget
} from '../src/services/ulgMechanicsWorkerTransportAndSnapshotHelpers.js';

import {
  applyWorkerRetainedContinuationInput,
  applyWorkerRetainedThermoInput,
  compactWorkerPhaseVolumeSurfaceStressSubmission,
  compactWorkerResidentProductHistoryEvidence,
  ensureWorkerRetainedThermoBuffer,
  exactWorkerPhaseVolumeSurfaceStressSubmission,
  pressureSummaryWithGasCellEosProducer,
  quarantineWorkerRetainedGasCellFieldImport,
  retainedThermalOutput,
  stageUsesSphThermo
} from '../src/services/ulgMechanicsWorkerGasAndRetentionHelpers.js';

import {
  SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS,
  advanceWorkerScheduleChainBatchStepState,
  exactCloneSafeWorkerValueEquals,
  exactWorkerScheduleLineageIdentity,
  expectedWorkerTier0TerminalLineage,
  poisonWorkerResidentScheduleLane,
  transferPhaseCarrierAuxiliaryBufferOwnership,
  workerDispersedMediumOpticsFourLanePhaseCarrierPlan,
  workerResidentScheduleError,
  workerResidentScheduleLaneStateSnapshot,
  workerResidentScheduleRegressedIdentityWords,
  workerScheduleRequiresPhaseCarrierOneToFourMaterialization,
  workerTier0LawsQuiescentPhaseCarrierPlan
} from '../src/services/ulgMechanicsWorkerScheduleValidationAndQuarantine.js';

import {
  WORKER_TERMINAL_REFLUX_GROUP_BYTE_LENGTH,
  cloneWorkerTerminalRefluxReceiptGroup,
  completeWorkerResidentScheduleQueueDrainCheckpoint,
  completeWorkerResidentScheduleTerminalFence,
  failedQueueDrainCheckpointTerminalFence,
  readWorkerResidentScheduleSpatialKeyChurnObservation,
  readWorkerResidentScheduleTerminalRefluxReceipt,
  requireWorkerResidentScheduleDeferredStageAdmission,
  terminalCflIntervalRejectTrace,
  terminalRefluxReceiptDiagnostic
} from '../src/services/ulgMechanicsWorkerTerminalFenceAndRefluxHelpers.js';

import {
  RESIDENT_PRODUCT_EVENT_COMPACTION_THRESHOLD_BYTES,
  describeResidentProductHistoryArenaIdentity,
  isSameResidentProductMass,
  residentProductMassSourceByteLengths,
  residentProductMassSourceRowCounts,
  resolveResidentProductExactHistoryLayout
} from '../src/runtime/sph/sphMlsMpmProductHistoryArena.js';

import {
  acquireResidentProductExactHistoryRead,
  acquireResidentProductHistoryRead,
  mergeResidentProductMassBuffersWebGpu,
  resolveResidentProductG2pHistoryPublication,
  resolveResidentProductMassMergeSourceCapture
} from '../src/runtime/sph/sphMlsMpmProductHistoryMerge.js';

import {
  SPH_DISPERSED_MEDIUM_OPTICS_REMAP_REQUIRED_ERROR_CODE,
  SPH_DISPERSED_MEDIUM_OPTICS_ROW_STRIDE_FLOATS,
  isFreshSphDispersedMediumOpticsReplacementPending,
  isSphReactionPlacementContinuationAdoptionRecord,
  sphDispersedMediumOpticsRemapRequiredError,
  sphReactionPlacementContinuationAdoptionLivenessRecord,
  transferMaterialPropertyBankAuxiliaryOwnership
} from '../src/runtime/sph/sphMlsMpmOpticsAndContinuation.js';

import {
  createFusedP2gParamsArrayRecord,
  fusedSchroederActiveNodeFilterMetadata,
  resolveFusedSchroederMechanicsLevelView
} from '../src/runtime/sph/sphMlsMpmFusedSpatialAndParams.js';

import {
  assertPackedInputs,
  executionBackend,
  hasRetainedStageBuffers,
  retainedSchroederParticleStorageMaterializationBuffers,
  stageStatus
} from '../src/runtime/sph/sphMlsMpmStepDiagnosticsAndAdoption.js';

import {
  createMlsMpmMechanicsG2pStageComputeTaskRecord,
  createMlsMpmMechanicsGridUpdateStageComputeTaskRecord,
  createMlsMpmMechanicsP2gStageComputeTaskRecord,
  createMlsMpmResidentStepComputeTaskRecord
} from '../src/runtime/sph/sphMlsMpmMechanicsStageTasks.js';

import {
  createSphGasCellEosProducerStageComputeTaskRecord,
  createSphPressureInterfaceStageComputeTaskRecord,
  sharedSpatialPressureSolverAuthorityReady
} from '../src/runtime/sph/sphMlsMpmGasEosAndPressureStageTasks.js';

import {
  buildMechanicsWorkerCompactPublicationCandidateRecord,
  createSphReactionProductStageComputeTaskRecord,
  createSphThermalPhaseStageComputeTaskRecord,
  stripMechanicsStageTaskRuntimeFields
} from '../src/runtime/sph/sphMlsMpmStageLaneAndPublicationHelpers.js';

import {
  validateStagedSphNativeSurfaceCandidateForegroundLegacyReadbackRecord
} from '../src/visualization/sphSceneStagedOverlayProofAndParticlesRunners.js';

import {
  renderSphResidentSurfaceDrawOverlayRecord
} from '../src/visualization/sphSceneOverlayRenderPassRunner.js';

import {
  compactSchroederSameLevelMechanicsForSceneRecord,
  compactSchroederSuccessorEpochEvidenceForSceneRecord
} from '../src/visualization/sphSceneSchroederStepRunners.js';

import {
  runResidentGpuRenderFieldPhaseRecord
} from '../src/visualization/sphSceneResidentRenderFieldRunner.js';

import {
  runResidentRenderRowBridgePhaseRecord
} from '../src/visualization/sphSceneResidentRenderRowAndStateRunner.js';

import {
  SPH_GPU_RENDER_FIELD_CELL_FLOATS,
  SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS,
  SPH_RENDER_ROW_MAX_VOLUME_RATIO_J
} from '../src/runtime/sph/sphRenderGpuKernel.js';
import {
  SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH
} from '../src/visualization/nativeSurfaceMaterialWgsl.js';
import {
  ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME,
  ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA
} from '../src/visualization/nativeSurfaceTemperatureWgsl.js';
import {
  ULG_WORKER_LANE_COMPUTE_MANAGER_COMPLETION_SCHEMA,
  ULG_WORKER_OFFSCREEN_COMMITTED_RESIDENT_SCHEDULE_PRESENTATION_SCHEMA
} from '../src/visualization/offscreenPresentationBridge.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TRACK_7D_PURE_LEAF_MODULES = Object.freeze([
  'src/visualization/sphSceneWorkerOffscreenHelpers.js',
  'src/visualization/sphSceneWebGpuBridgeBuilders.js',
  'src/visualization/sphSceneWebGpuValidationAndSmokeHelpers.js',
  'src/visualization/sphSceneStagedCandidatePresentation.js',
  'src/visualization/sphSceneForegroundValidationRunner.js',
  'src/visualization/sphSceneNativeSurfaceTransactionHelpers.js'
]);
const ROUND_2_SPH_PURE_LEAF_MODULES = Object.freeze([
  'src/visualization/sphSceneSurfaceBridgeAndExtensionRunners.js',
  'src/visualization/sphSceneMlsMpmStageRunners.js',
  'src/visualization/sphSceneInterfaceAndOpticalRunners.js',
  'src/visualization/sphSceneCandidateCommitAndScheduler.js',
  'src/visualization/sphSceneWorkerOffscreenContinuationRunners.js',
  'src/visualization/sphSceneWorkerLaneScheduleRunner.js',
  'src/visualization/sphSceneSurfaceBatchAndStateRunners.js'
]);
const ROUND_2_WORKER_PURE_LEAF_MODULES = Object.freeze([
  'src/services/ulgMechanicsWorkerTransportAndSnapshotHelpers.js',
  'src/services/ulgMechanicsWorkerGasAndRetentionHelpers.js',
  'src/services/ulgMechanicsWorkerScheduleValidationAndQuarantine.js',
  'src/services/ulgMechanicsWorkerTerminalFenceAndRefluxHelpers.js'
]);
const ROUND_3_SPH_PURE_LEAF_MODULES = Object.freeze([
  'src/visualization/sphSceneStagedOverlayProofAndParticlesRunners.js',
  'src/visualization/sphSceneOverlayRenderPassRunner.js',
  'src/visualization/sphSceneSchroederStepRunners.js',
  'src/visualization/sphSceneResidentRenderFieldRunner.js',
  'src/visualization/sphSceneResidentRenderRowAndStateRunner.js'
]);
const ROUND_3_MLS_MPM_PURE_LEAF_MODULES = Object.freeze([
  'src/runtime/sph/sphMlsMpmProductHistoryArena.js',
  'src/runtime/sph/sphMlsMpmProductHistoryMerge.js',
  'src/runtime/sph/sphMlsMpmOpticsAndContinuation.js',
  'src/runtime/sph/sphMlsMpmFusedSpatialAndParams.js',
  'src/runtime/sph/sphMlsMpmStepDiagnosticsAndAdoption.js',
  'src/runtime/sph/sphMlsMpmMechanicsStageTasks.js',
  'src/runtime/sph/sphMlsMpmGasEosAndPressureStageTasks.js',
  'src/runtime/sph/sphMlsMpmStageLaneAndPublicationHelpers.js'
]);
const EXTRACTED_LEAF_MODULES = Object.freeze([
  'src/visualization/sphSceneWgslAndCameraMath.js',
  'src/visualization/sphSceneOpticalAndSurfaceHelpers.js',
  'src/visualization/sphSceneHudAndWorkerTelemetry.js',
  'src/visualization/sphSceneCandidateValidationHelpers.js',
  ...TRACK_7D_PURE_LEAF_MODULES,
  ...ROUND_2_SPH_PURE_LEAF_MODULES,
  ...ROUND_3_SPH_PURE_LEAF_MODULES
]);
const ALL_PEERCOMPUTE_FREE_LEAF_MODULES = Object.freeze([
  ...TRACK_7D_PURE_LEAF_MODULES,
  ...ROUND_2_SPH_PURE_LEAF_MODULES,
  ...ROUND_2_WORKER_PURE_LEAF_MODULES,
  ...ROUND_3_SPH_PURE_LEAF_MODULES,
  ...ROUND_3_MLS_MPM_PURE_LEAF_MODULES
]);
const SPH_PHASE_SCENE_MAX_LINES = 16500;
const ULG_MECHANICS_WORKER_MAX_LINES = 14500;
const SPH_MLS_MPM_GPU_STEP_MAX_LINES = 24000;

function walkJsFiles(dirPath) {
  const results = [];
  for (const entry of readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkJsFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      results.push(full);
    }
  }
  return results.sort();
}

function extractRelativeImportSpecifiers(source) {
  const specifiers = [];
  const regex = /(?:import|export)\s+(?:[^'"]*?\s+from\s+)?['"]([^'"]+)['"]/g;
  let match;
  while ((match = regex.exec(source)) !== null) {
    specifiers.push(match[1]);
  }
  return specifiers;
}

function findCircularSccs(filePaths) {
  const normalized = filePaths.map((file) => path.normalize(file));
  const nodeSet = new Set(normalized);
  const adj = new Map(normalized.map((file) => [file, []]));
  for (const file of normalized) {
    const source = readFileSync(file, 'utf8');
    for (const spec of extractRelativeImportSpecifiers(source)) {
      if (!spec.startsWith('.')) continue;
      const target = path.normalize(path.resolve(path.dirname(file), spec));
      if (nodeSet.has(target)) {
        adj.get(file).push(target);
      }
    }
  }

  let index = 0;
  const stack = [];
  const onStack = new Set();
  const indices = new Map();
  const lowlink = new Map();
  const circularSccs = [];

  function strongConnect(v) {
    indices.set(v, index);
    lowlink.set(v, index);
    index += 1;
    stack.push(v);
    onStack.add(v);

    for (const w of adj.get(v) || []) {
      if (!indices.has(w)) {
        strongConnect(w);
        lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v), indices.get(w)));
      }
    }

    if (lowlink.get(v) === indices.get(v)) {
      const component = [];
      while (true) {
        const w = stack.pop();
        onStack.delete(w);
        component.push(w);
        if (w === v) break;
      }
      if (component.length > 1 || (adj.get(v) || []).includes(v)) {
        circularSccs.push(component.map((item) => path.relative(REPO_ROOT, item)));
      }
    }
  }

  for (const file of normalized) {
    if (!indices.has(file)) strongConnect(file);
  }
  return circularSccs;
}

test('sphPhaseScene.js, sphMlsMpmGpuStep.js, and ulgMechanicsResidentStage.worker.js stay below line caps and all extracted leaf modules pass node --check under 2000 LOC', () => {
  const allLeafModules = [
    ...EXTRACTED_LEAF_MODULES,
    ...ROUND_2_WORKER_PURE_LEAF_MODULES,
    ...ROUND_3_MLS_MPM_PURE_LEAF_MODULES
  ];
  const allCheckedFiles = [
    'src/visualization/sphPhaseScene.js',
    'src/services/ulgMechanicsResidentStage.worker.js',
    'src/runtime/sph/sphMlsMpmGpuStep.js',
    ...allLeafModules
  ];
  for (const relPath of allCheckedFiles) {
    const fullPath = path.join(REPO_ROOT, relPath);
    execFileSync(process.execPath, ['--check', fullPath], { stdio: 'pipe' });
  }
  const monolithLineCount = readFileSync(
    path.join(REPO_ROOT, 'src/visualization/sphPhaseScene.js'),
    'utf8'
  ).split('\n').length;
  assert.ok(
    monolithLineCount < SPH_PHASE_SCENE_MAX_LINES,
    `src/visualization/sphPhaseScene.js must remain strictly below ${SPH_PHASE_SCENE_MAX_LINES} lines (observed ${monolithLineCount})`
  );
  const workerLineCount = readFileSync(
    path.join(REPO_ROOT, 'src/services/ulgMechanicsResidentStage.worker.js'),
    'utf8'
  ).split('\n').length;
  assert.ok(
    workerLineCount < ULG_MECHANICS_WORKER_MAX_LINES,
    `src/services/ulgMechanicsResidentStage.worker.js must remain strictly below ${ULG_MECHANICS_WORKER_MAX_LINES} lines (observed ${workerLineCount})`
  );
  const mlsMpmLineCount = readFileSync(
    path.join(REPO_ROOT, 'src/runtime/sph/sphMlsMpmGpuStep.js'),
    'utf8'
  ).split('\n').length;
  assert.ok(
    mlsMpmLineCount < SPH_MLS_MPM_GPU_STEP_MAX_LINES,
    `src/runtime/sph/sphMlsMpmGpuStep.js must remain strictly below ${SPH_MLS_MPM_GPU_STEP_MAX_LINES} lines (observed ${mlsMpmLineCount})`
  );
  for (const relPath of allLeafModules) {
    const lineCount = readFileSync(path.join(REPO_ROOT, relPath), 'utf8').split('\n').length;
    assert.ok(
      lineCount <= 2000,
      `${relPath} must remain a compact leaf module <= 2000 lines (observed ${lineCount})`
    );
  }
});

test('extracted leaf modules have zero Three.js, DOM, self/postMessage, peercomputeCore, or monolith back-edge dependencies', () => {
  const peercomputeFreeSet = new Set(ALL_PEERCOMPUTE_FREE_LEAF_MODULES);
  const selfFreeSet = new Set([
    ...ROUND_2_WORKER_PURE_LEAF_MODULES,
    ...ROUND_3_SPH_PURE_LEAF_MODULES,
    ...ROUND_3_MLS_MPM_PURE_LEAF_MODULES
  ]);
  const allLeafModules = [
    ...EXTRACTED_LEAF_MODULES,
    ...ROUND_2_WORKER_PURE_LEAF_MODULES,
    ...ROUND_3_MLS_MPM_PURE_LEAF_MODULES
  ];
  for (const relPath of allLeafModules) {
    const startPath = path.normalize(path.join(REPO_ROOT, relPath));
    const visited = new Set();
    const queue = [startPath];
    while (queue.length > 0) {
      const current = queue.pop();
      if (visited.has(current)) continue;
      visited.add(current);
      const source = readFileSync(current, 'utf8');
      if (current === startPath) {
        assert.doesNotMatch(
          source,
          /\bdocument\.|\bwindow\.|\bHTMLElement\b|\bHTMLCanvasElement\b/,
          `${relPath} must remain DOM-free for pure-Node execution`
        );
        assert.doesNotMatch(
          source,
          /\bTHREE\b/,
          `${relPath} must never reference THREE globals`
        );
        if (selfFreeSet.has(relPath)) {
          assert.doesNotMatch(
            source,
            /\bself\.|\bpostMessage\b/,
            `${relPath} must never reference worker self/postMessage globals`
          );
        }
      }
      for (const spec of extractRelativeImportSpecifiers(source)) {
        assert.equal(
          spec === 'three' || spec.startsWith('three/') || spec === 'three-webgpu-marching-cubes',
          false,
          `${relPath} transitively imports Three.js specifier "${spec}" via ${path.relative(REPO_ROOT, current)}`
        );
        if (spec.startsWith('.')) {
          const target = path.normalize(path.resolve(path.dirname(current), spec));
          const targetRel = path.relative(REPO_ROOT, target);
          assert.notEqual(
            targetRel,
            'src/visualization/sphPhaseScene.js',
            `${relPath} must never import sphPhaseScene.js`
          );
          assert.notEqual(
            targetRel,
            'src/visualization/sphPhaseSceneContracts.js',
            `${relPath} must never import Three-coupled sphPhaseSceneContracts.js`
          );
          assert.notEqual(
            targetRel,
            'src/services/ulgMechanicsResidentStage.worker.js',
            `${relPath} must never import ulgMechanicsResidentStage.worker.js`
          );
          if (peercomputeFreeSet.has(relPath)) {
            assert.notEqual(
              targetRel,
              'src/runtime/sph/sphMlsMpmGpuStep.js',
              `${relPath} must never import sphMlsMpmGpuStep.js`
            );
            assert.notEqual(
              targetRel,
              'src/runtime/peercomputeCore.js',
              `${relPath} must remain independent of src/runtime/peercomputeCore.js`
            );
          }
          if (target.startsWith(`${REPO_ROOT}${path.sep}`) && existsSync(target)) {
            queue.push(target);
          }
        }
      }
    }
  }
});

test('static import graph confirms 0 circular SCCs across all of src/visualization/, src/runtime/, and src/services/', () => {
  const vizFiles = walkJsFiles(path.join(REPO_ROOT, 'src', 'visualization'));
  const runtimeFiles = walkJsFiles(path.join(REPO_ROOT, 'src', 'runtime'));
  const serviceFiles = walkJsFiles(path.join(REPO_ROOT, 'src', 'services'));
  const allFiles = [...vizFiles, ...runtimeFiles, ...serviceFiles];
  assert.ok(allFiles.length >= 500, `expected >= 500 JS modules, got ${allFiles.length}`);
  const circularSccs = findCircularSccs(allFiles);
  assert.deepEqual(
    circularSccs,
    [],
    `expected 0 circular SCCs across src/visualization/, src/runtime/, and src/services/, found: ${JSON.stringify(circularSccs)}`
  );
});

test('sphSceneWgslAndCameraMath WGSL syntax templates, camera uniforms, bounds math, and damping settle', () => {
  // WGSL templates: entry points, bindings, and balanced braces
  for (const [name, wgsl] of [
    ['SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL', SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL],
    ['SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL', SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL]
  ]) {
    assert.ok(wgsl.length > 200, `${name} must be non-empty`);
    const opens = (wgsl.match(/\{/g) || []).length;
    const closes = (wgsl.match(/\}/g) || []).length;
    assert.equal(opens, closes, `${name} must have balanced braces`);
  }
  assert.match(SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL, /struct BoxParams/);
  assert.match(SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL, /@vertex[\s\S]*fn vs_main/);
  assert.match(SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL, /@fragment[\s\S]*fn fs_main/);
  assert.equal(SPH_NATIVE_SURFACE_BOX_WIREFRAME_VERTEX_COUNT, 24);
  assert.equal(SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_BYTE_LENGTH, 96);
  assert.match(SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL, /@compute @workgroup_size\(8, 8, 1\)/);
  assert.match(SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL, /workgroupBarrier\(\)/);
  assert.match(SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL, /atomicAdd\(&changed_pixels\.value/);

  // Vector & uniform packing math
  assert.deepEqual(finiteVector3([1, Number.NaN, 3], [0, 2, 0]), [1, 2, 3]);
  const unit = normalizeVector3ForUniform([3, 4, 0]);
  assert.ok(Math.abs(unit[0] - 0.6) < 1e-12 && Math.abs(unit[1] - 0.8) < 1e-12 && unit[2] === 0);
  assert.deepEqual(normalizeVector3ForUniform([0, 0, 0], [0, 1, 0]), [0, 1, 0]);

  const identityMat4 = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1
  ];
  const boxUniforms = packNativeSurfaceBoxWireframeUniforms({
    viewProjection: { elements: identityMat4 },
    dims: [0.4, 0.5, 0.6],
    colorRgb: [0.2, 0.7, 0.9],
    opacity: 0.55
  });
  assert.equal(boxUniforms.byteLength, 96);
  assert.ok(Math.abs(boxUniforms[0] - 1) < 1e-6);
  assert.ok(Math.abs(boxUniforms[16] - 0.4) < 1e-6);
  assert.ok(Math.abs(boxUniforms[17] - 0.5) < 1e-6);
  assert.ok(Math.abs(boxUniforms[18] - 0.6) < 1e-6);
  assert.ok(Math.abs(boxUniforms[23] - 0.55) < 1e-6);

  // Compact-position draw state & 320-byte uniform payload packing
  const drawState = resolveCompactPositionSurfaceDrawState({
    sourceVertexRowCount: 90,
    compactPositionRowsStrideFloats: 4,
    surfaces: [{
      surfaceIndex: 2,
      triangleCount: 30,
      materialId: 7,
      phaseId: 1,
      boundsCenterM: [0.1, 0.2, 0.3],
      boundsRadiusM: 0.15,
      emissiveTemperatureK: 1850
    }],
    positionTransform: { enabled: true, scaleM: 0.5, originM: [0.01, 0.02, 0.03], gridBias: 0.25 },
    positionClamp: { enabled: true, minM: [0, 0, 0], maxM: [0.5, 0.5, 0.5] }
  });
  assert.equal(drawState.vertexCount, 90);
  assert.equal(drawState.surfaceIndex, 2);
  assert.equal(drawState.positionTransformEnabled, 1);
  assert.equal(drawState.emissiveTemperatureK, 1850);

  const payload = compactPositionCameraUniformPayload({
    viewProjection: identityMat4,
    inverseViewProjection: identityMat4,
    compactPositionDrawState: drawState,
    cameraPosition: [1.5, 2.5, 3.5],
    lightingProfile: {
      nativeAmbientSuppression: 0.25,
      nativeDirectSuppression: 0.5,
      nativeEnvironmentSuppression: 0.75
    }
  });
  assert.equal(payload.byteLength, SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH);
  const view = new DataView(payload);
  assert.equal(view.getUint32(64 + 0, true), 90);
  assert.equal(view.getUint32(64 + 8, true), 2);
  assert.ok(Math.abs(view.getFloat32(64 + 88, true) - 0.25) < 1e-6);
  assert.ok(Math.abs(view.getFloat32(64 + 176, true) - 1.5) < 1e-6);
  assert.ok(Math.abs(view.getFloat32(64 + 188, true) - 1850) < 1e-3);
  assert.ok(Math.abs(view.getFloat32(256 + 0, true) - 1) < 1e-6);

  // Native surface draw input resolution (invalid lineage vs compact-position + temperature)
  const rejected = resolveNativeSurfaceDrawInput({}, { successorSurfaceLineageReady: false });
  assert.equal(rejected.layout, 'successor-surface-lineage-invalid');
  const fakeBuf = { label: 'pos' };
  const fakeNorm = { label: 'norm' };
  const fakeTemp = { label: 'temp' };
  const resolved = resolveNativeSurfaceDrawInput({
    directCompactPositionDraw: true,
    sourceVertexRowCount: 7,
    compactPositionRowsBuffer: fakeBuf,
    compactPositionRowsBufferByteLength: 7 * 16,
    compactPositionRowsSurfaceGenerationId: 12,
    compactPositionRowsVolumeGenerationId: 4,
    compactNormalRowsBuffer: fakeNorm,
    compactNormalRowsBufferByteLength: 7 * 4,
    compactNormalRowsBufferRowCount: 7,
    compactNormalRowsSchema: 'peercompute.webgpu-marching-cubes.packed-normal-rows.v0',
    compactNormalRowsLayoutName: 'peercompute.webgpu-marching-cubes.layout.normal-octahedral-snorm16x2.v0',
    compactNormalRowsEncoding: 'octahedral-snorm16x2',
    compactNormalRowsSemantic: 'oriented-scalar-gradient',
    compactNormalRowsSourceSemantic: 'scalar-gradient',
    compactNormalRowsNormalSign: -1,
    compactNormalRowsAdditionalSubmitCount: 0,
    compactNormalRowsSurfaceGenerationId: 12,
    compactNormalRowsVolumeGenerationId: 4,
    compactTemperatureRowsBuffer: fakeTemp,
    compactTemperatureRowsBufferByteLength: 7 * 4,
    compactTemperatureRowsBufferRowCount: 7,
    compactTemperatureRowsSchema: ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA,
    compactTemperatureRowsLayoutName: ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME,
    compactTemperatureRowsEncoding: 'f32-kelvin',
    compactTemperatureRowsSemantic: 'density-weighted-render-field-temperature-k',
    compactTemperatureRowsCoverageComplete: true,
    compactTemperatureRowsAdditionalSubmitCount: 1,
    compactTemperatureRowsSurfaceGenerationId: 12,
    compactTemperatureRowsVolumeGenerationId: 4
  });
  assert.equal(resolved.layout, 'webgpu-marching-cubes-compact-position-rows');
  assert.equal(resolved.sourceVertexRowCount, 6);
  assert.equal(resolved.normalAttribute, true);
  assert.equal(resolved.temperatureAttribute, true);

  // Compact vertex row summarization
  const vertexRows = new Float32Array(SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS * 3);
  for (let i = 0; i < 3; i += 1) {
    vertexRows[i * SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS + 0] = 1;
    vertexRows[i * SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS + 15] = 1;
  }
  const rowSummary = summarizeThreeCompactSurfaceVertexRows(vertexRows);
  assert.equal(rowSummary.vertexCount, 3);
  assert.equal(rowSummary.triangleCount, 1);
  assert.equal(rowSummary.activeSurfaceCount, 1);
  const execSummary = createSphSurfaceDrawExecutionFromSurfaceVertices({ vertexRows });
  assert.equal(execSummary.status, 'surface-draw-metadata-ready');

  // Mesh world bounds & clamping
  const mesh = {
    geometry: {
      attributes: {
        position: {
          array: new Float32Array([-2, 0, 0, 2, 0, 0]),
          count: 2,
          itemSize: 3,
          needsUpdate: false
        }
      },
      drawRange: { start: 0, count: 2 }
    }
  };
  assert.equal(finiteSurfaceBounds({ min: [0, 0, 0], max: [1, 1, 1] }).max[0], 1);
  assert.equal(finiteSurfaceBounds({ min: [Number.NaN, 0, 0], max: [1, 1, 1] }), null);
  const beforeBounds = surfaceMeshWorldBounds(mesh, { refEdgeM: 1, fieldPadding: 0.22 });
  assert.ok(beforeBounds.max[0] > 1.0);
  const clipStatusBefore = retainedSurfaceMeshBoundsStatus(
    mesh,
    { bounds: { min: [0, 0, 0], max: [1, 1, 1] }, paddingM: 0.05 },
    { refEdgeM: 1, fieldPadding: 0.22 }
  );
  assert.equal(clipStatusBefore.within, false);
  const clamped = clampSurfaceMeshToWorldBounds(mesh, {
    minWorld: [0, 0, 0],
    maxWorld: [1, 1, 1],
    refEdgeM: 1,
    fieldPadding: 0.22
  });
  assert.equal(clamped.clampedVertexCount, 2);
  assert.equal(mesh.geometry.attributes.position.needsUpdate, true);
  assert.equal(surfaceBoundsPaddingMFromRadius(0.02), 0.06);
  assert.equal(surfaceBoundsPaddingMFromRadius(0.2), 0.15);

  // Camera damping settlement state machine
  const interaction = buildNativeSurfaceCameraInteractionState({
    active: false,
    sequence: 4,
    startSequence: 2,
    endSequence: 2,
    dampingSettledEndSequence: 1,
    lastEvent: 'end',
    lastEventAtMs: 100
  });
  let settledSeq = null;
  const mockControls = { enableDamping: true, update() { return true; } };
  const settleResult = settleNativeSurfaceCameraDampingForPresentationState({
    interaction,
    expectedInteractionEndSequence: 2,
    dampingSettledEndSequence: 1,
    controls: mockControls,
    onSettled: (seq) => { settledSeq = seq; },
    nowMsFn: () => 250
  });
  assert.equal(settleResult.status, 'native-surface-camera-damping-settled');
  assert.equal(settleResult.settled, true);
  assert.equal(settleResult.controlsChanged, true);
  assert.equal(settledSeq, 2);
  assert.equal(mockControls.enableDamping, true);
});

test('sphSceneOpticalAndSurfaceHelpers color, thermal emission, row summary, and descriptor helpers', () => {
  // Batch color averaging & clamping
  assert.deepEqual(averageBatchColor({ averageColorRgb: [1.5, -0.2, 0.5] }), [1, 0, 0.5]);
  const avg = averageBatchColor({
    count: 2,
    colorsRgb: new Float32Array([0.2, 0.4, 0.6, 0.8, 0.6, 0.4])
  });
  assert.ok(Math.abs(avg[0] - 0.5) < 1e-6 && Math.abs(avg[1] - 0.5) < 1e-6 && Math.abs(avg[2] - 0.5) < 1e-6);
  assert.equal(hasCpuSurfaceGeometryBatches([{ count: 1, normalizedPositions: [0, 0, 0], colorsRgb: [1, 1, 1] }]), true);

  // Closure-derived thermal emission temperature (blackbody band matching)
  const ironProps = {
    transitions: [
      { from: 'solid', to: 'liquid', temperatureK: 1811 },
      { from: 'liquid', to: 'gas', temperatureK: 3134 }
    ]
  };
  const waterProps = {
    transitions: [
      { from: 'solid', to: 'liquid', temperatureK: 273.15 },
      { from: 'liquid', to: 'gas', temperatureK: 373.15 }
    ]
  };
  assert.equal(
    computeClosureDerivedEmissiveTemperatureK({ phase: 'liquid', properties: ironProps, liveMaxTemperatureK: 2050 }),
    2050
  );
  assert.equal(
    computeClosureDerivedEmissiveTemperatureK({ phase: 'liquid', properties: ironProps, liveMaxTemperatureK: 300 }),
    1811
  );
  assert.equal(
    computeClosureDerivedEmissiveTemperatureK({ phase: 'gas', properties: ironProps, liveMaxTemperatureK: 3400 }),
    3400
  );
  // Water solid must NOT glow when molten iron raises global liveMaxTemperatureK to 2000K
  assert.equal(
    computeClosureDerivedEmissiveTemperatureK({ phase: 'solid', properties: waterProps, liveMaxTemperatureK: 2000 }),
    0
  );

  // Render-field resolution budget & byte length
  assert.equal(diagnosticRenderFieldResolutionForBudget(4, { maxFieldCells: 8_000, maxResolution: 64 }), 12);
  assert.equal(
    renderFieldRowsBufferByteLengthForSurfaceTable({ totalFieldCells: 100 }),
    100 * SPH_GPU_RENDER_FIELD_CELL_FLOATS * Float32Array.BYTES_PER_ELEMENT
  );

  // Decoded render row summarization (mass-weighted COM + volume-ratio cap detection)
  const decodedSummary = summarizeDecodedRenderRows({
    rows: [
      {
        index: 0,
        materialId: 1,
        material: 'h2o',
        phaseId: 1,
        phase: 'liquid',
        renderDomainId: 0,
        positionM: [0, 0, 0],
        massKg: 1,
        particleRadiusM: 0.01,
        volumeRatioJ: 1.0,
        temperatureK: 300,
        pressurePa: 101325,
        status: 1
      },
      {
        index: 1,
        materialId: 1,
        material: 'h2o',
        phaseId: 1,
        phase: 'liquid',
        renderDomainId: 0,
        positionM: [3, 0, 0],
        massKg: 2,
        particleRadiusM: 0.02,
        volumeRatioJ: SPH_RENDER_ROW_MAX_VOLUME_RATIO_J,
        temperatureK: 310,
        pressurePa: 101325,
        status: 1
      }
    ]
  });
  assert.equal(decodedSummary.particleCount, 2);
  assert.ok(Math.abs(decodedSummary.centerOfMassM[0] - 2.0) < 1e-12);
  assert.equal(decodedSummary.volumeRatioCapBoundary, true);
  assert.equal(decodedSummary.volumeRatioCapBoundaryCount, 1);

  // Descriptor / reaction key / URL / cache summary helpers
  assert.equal(
    resolveWorkerBackgroundImageUrl('assets/sky.jpg', 'https://example.test/app/index.html'),
    'https://example.test/app/assets/sky.jpg'
  );
  assert.equal(resolveWorkerBackgroundImageUrl('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
  assert.deepEqual(
    [...materialKeysFromReactionTable({ metadata: [{ a: 'fe', b: 'o2', product: 'fe2o3' }] })].sort(),
    ['fe', 'fe2o3', 'o2']
  );
  assert.deepEqual(
    [...productMaterialKeysFromReactionTable({ metadata: [{ a: 'fe', b: 'o2', product: 'fe2o3' }] })],
    ['fe2o3']
  );
  const descSummary = summarizeRenderFieldBufferVolumeDescriptors([{ ok: true, surfaceKey: 'h2o|liquid' }, { ok: false, surfaceKey: 'fe|solid' }]);
  assert.equal(descSummary.status, 'render-field-buffer-volume-descriptors-partial');
  assert.equal(descSummary.readyCount, 1);
  assert.equal(descSummary.blockedCount, 1);
  assert.match(nativeMarchingCubesDescriptorSignature({ surfaceIndex: 3, surfaceKey: 'fe|liquid', dims: [32, 32, 32] }), /dims=32x32x32/);
  assert.equal(opticalTableMatchesMaterialBankWarmInputs({ materialPropertyBankPbrWarmInputRowCount: 0 }, null), true);
  assert.equal(summarizeResidentRenderFieldRowsBufferPool(null).status, 'render-field-rows-buffer-pool-empty');
  assert.equal(summarizeNativeMarchingCubesAdapterCache(null).status, 'native-marching-cubes-adapter-cache-unavailable');
});

test('sphSceneHudAndWorkerTelemetry signatures, snapshot compaction, spatial-key churn, and cadence events', () => {
  // Compact snapshot stripping
  const compacted = compactWorkerOffscreenRetainedCompactSnapshotStatus({
    status: 'snapshot-ready',
    compactBufferSnapshot: {
      schema: 'peercompute.ulg.remote-task-graph-compact-buffer-snapshot.v0',
      status: 'captured',
      step: 42,
      time: 0.42,
      topologyEpoch: 7,
      sharedSlotIdentityVerified: true,
      payloadBytes: new Uint8Array(64)
    }
  });
  assert.equal(compacted.compactBufferSnapshot, null);
  assert.equal(compacted.compactBufferSnapshotStep, 42);
  assert.equal(compacted.compactBufferSnapshotSharedSlotIdentityVerified, true);

  // Signatures & HUD fields
  const sphSig = sphGpuParticleSignature({ particleCount: 512, step: 10, time: 0.1, state: { byteLength: 8192 }, thermo: { byteLength: 4096 } });
  const mlsSig = mlsMpmGpuParticleSignature({ particleCount: 512, step: 10, time: 0.1, mechanics: { byteLength: 16384 }, mechanicsDtS: 0.001 });
  assert.match(sphSig, /^512\|10\|0\.1\|8192\|4096/);
  assert.match(mlsSig, /^512\|10\|0\.1\|16384/);
  const stepSig = buildMlsMpmResidentStepSignature({
    sphParticleState: { particleCount: 512, step: 10, time: 0.1, smoothingLengthM: 0.02 },
    mlsMpmParticleState: { particleCount: 512, step: 10, time: 0.1, mechanicsDtS: 0.001 },
    dims: [0.4, 0.4, 0.4]
  });
  const stepsSig = buildMlsMpmResidentStepsSignature({ stepSignature: stepSig, stepCount: 4, schroederSimulation: true });
  assert.ok(stepsSig.includes('|4|') && stepsSig.includes('|ss=1|'));
  assert.equal(normalizeResidentStepCount(0), 1);
  assert.equal(sphReactionTableSignature(null), 'no-reaction-table');
  assert.ok(schroederRenderProxyNativeExecutorSignature({ residentExecutionGeneration: 5 }).includes('||5||'));
  assert.equal(buildPeerComputeRenderOwnershipPolicyRenderStateFields({ effectiveMode: 'worker' }).peerComputeRenderOwnershipPolicyEffectiveMode, 'worker');
  assert.equal(buildWorkerOffscreenPresentationRenderStateFields({ displayOwner: 'worker' }).workerOffscreenPresentationDisplayOwner, 'worker');
  assert.equal(buildResidentSurfaceDrawUnavailableRecord('test-reason').status, 'resident-surface-draw-unavailable');
  assert.equal(buildCompactWorkerOffscreenResidentStageStatus({ status: 'ok', stageId: 'g2p' }).stageId, 'g2p');
  assert.equal(resolveWorkerOffscreenResidentStageChainAutoSource({ baseSphState: { step: 3 }, baseMlsState: { step: 3 } }).sourceStep, 3);

  // Worker-lane errors, admission, seed lineage
  const err = workerLaneFallbackError('lane-timeout', '500ms');
  assert.equal(err.workerLaneFallbackReason, 'lane-timeout');
  assert.equal(workerLaneFailClosedReasonFromStatus({ errorMessage: 'worker failed closed: stale-epoch' }), 'stale-epoch');
  assert.deepEqual(
    workerLaneSeedLineageFromUpload({
      storageGeneration: 1, physicsTick: 2, physicsSubstep: 0,
      positionEpoch: 3, topologyEpoch: 4, chartEpoch: 5, levelEpoch: 6, supportEpoch: 7
    }).missing,
    []
  );
  assert.equal(
    resolveWorkerLaneRouteAdmission({
      policyAdmission: { requested: true, eligible: true },
      bridge: null
    }).reason,
    'worker-lane-bridge-unavailable'
  );

  // Spatial-key churn cumulative accumulator + saturation guard
  const totals = createWorkerLaneSpatialKeyChurnCumulativeTotals();
  commitWorkerLaneSpatialKeyChurnCumulativeTotals({
    totals,
    requested: true,
    scheduleId: 'sched-1',
    laneId: 'lane-1',
    stateKey: 'state-1',
    authorityStatus: 'state-manager-committed-worker-schedule',
    terminalFenceSatisfied: true,
    terminalFenceAuthorityAdmissionReady: true,
    observation: {
      scheduleId: 'sched-1',
      laneId: 'lane-1',
      stateKey: 'state-1',
      requested: true,
      applicable: true,
      ready: true,
      status: 'spatial-key-churn-observation-ready',
      expectedRecordCount: 4,
      decodedRecordCount: 4,
      observedRecordCount: 4,
      scheduleTotals: {
        comparedActiveParticleCount: 100,
        spatialKeyChangedParticleCount: 25,
        zeroSpatialKeyChangeRecordCount: 1,
        maxAbsCellDelta: [2, 1, 0]
      }
    }
  });
  const snap = workerLaneSpatialKeyChurnCumulativeSnapshot(totals);
  assert.equal(snap.coverageComplete, true);
  assert.equal(snap.sampleCoverageComplete, true);
  assert.equal(snap.derived.spatialKeyChangeRatio, 0.25);
  assert.equal(snap.derived.zeroSpatialKeyChangeRecordRatio, 0.25);
  assert.deepEqual(snap.maxAbsCellDelta, [2, 1, 0]);
  addWorkerLaneSpatialKeyChurnCounter(totals, 'visitedParticleCount', Number.MAX_SAFE_INTEGER);
  addWorkerLaneSpatialKeyChurnCounter(totals, 'visitedParticleCount', 1);
  assert.equal(totals.counterSaturated, true);
  assert.equal(totals.sampleTotalsValid, false);

  // Cadence timeline bounded event capture
  const events = [];
  recordOptInSphCadenceTimelineEvent(events, 'resident-render', 'started', 1234, { stage: 'g2p', nested: { ignored: true } });
  assert.equal(events.length, 1);
  assert.equal(events[0].stage, 'g2p');
  assert.equal('nested' in events[0], false);
});

test('sphSceneCandidateValidationHelpers lineage checks, backface cache, and publication admission', () => {
  // Temperature record + attachment lineage verification
  const tempBuffer = { label: 'temp-rows' };
  const destroyFn = () => {};
  const coverage = { schema: 'cov.v0', complete: true, rowCount: 30 };
  const tempRows = {
    temperatureRowsBuffer: tempBuffer,
    temperatureRowsBufferByteLength: 120,
    temperatureRowsBufferRowCount: 30,
    temperatureRowsStrideFloats: 1,
    temperatureRowsSchema: ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA,
    temperatureRowsLayoutName: ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME,
    encoding: 'f32-kelvin',
    semantic: 'density-weighted-render-field-temperature-k',
    surfaceGenerationId: 7,
    volumeGenerationId: 3,
    temperatureRowsOwnership: 'scene-owned',
    coverage,
    destroy: destroyFn
  };
  const lineage = nativeSurfaceTemperatureLineageState(tempRows);
  const descriptor = { id: 'desc' };
  const rawExecution = { id: 'raw' };
  const sourceFamily = { id: 'fam' };
  const translation = { nativeSurfaceTemperatureRows: tempRows };
  const tempRecord = {
    active: true,
    temperatureRows: tempRows,
    destroyMethod: destroyFn,
    descriptor,
    rawExecution,
    sourceFamily,
    translation,
    ...lineage
  };
  const publications = new Map([[tempBuffer, tempRecord]]);
  assert.equal(validateSchroederNativeSurfaceTemperatureRecord(tempRecord, { bufferPublications: publications }), true);

  const surfaceDraw = {
    compactTemperatureRowsBuffer: tempBuffer,
    compactTemperatureRowsBufferRetained: true,
    compactTemperatureRowsBufferByteLength: 120,
    compactTemperatureRowsBufferRowCount: 30,
    compactTemperatureRowsStrideFloats: 1,
    compactTemperatureRowsSchema: ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA,
    compactTemperatureRowsLayoutName: ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME,
    compactTemperatureRowsEncoding: 'f32-kelvin',
    compactTemperatureRowsSemantic: 'density-weighted-render-field-temperature-k',
    compactTemperatureRowsSurfaceGenerationId: 7,
    compactTemperatureRowsVolumeGenerationId: 3,
    compactTemperatureRowsCoverageSchema: 'cov.v0',
    compactTemperatureRowsCoverageComplete: true,
    compactTemperatureRowsCoverageRowCount: 30,
    compactTemperatureRowsOwnership: 'scene-owned',
    compactTemperatureRowsAdditionalSubmitCount: 1
  };
  const attachState = nativeSurfaceTemperatureAttachmentState(surfaceDraw);
  const surfaceAdmission = { descriptor, rawExecution, sourceFamily, translation };
  const attachment = {
    surfaceDraw,
    surfaceAdmission,
    temperatureRecord: tempRecord,
    additionalSubmitCount: 1,
    stateFingerprint: nativeSurfaceTemperatureAttachmentFingerprint(attachState)
  };
  assert.equal(
    validateSchroederNativeSurfaceTemperatureAttachmentRecord(surfaceDraw, {
      attachment,
      activeSurfaceAdmission: surfaceAdmission,
      validateTemperatureRecordFn: (rec) => validateSchroederNativeSurfaceTemperatureRecord(rec, { bufferPublications: publications })
    }),
    true
  );

  // Refraction backface cache hit vs camera drift invalidation
  const inputBuf = {};
  const indirectBuf = {};
  const vp = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  const cacheBridge = {
    refractionBackfaceCacheValid: true,
    refractionBackfaceCacheSurfaceInputBuffer: inputBuf,
    refractionBackfaceCacheDrawIndirectRowsBuffer: indirectBuf,
    refractionBackfaceCacheSurfaceGenerationId: 9,
    refractionBackfaceCachePrimaryIndirectOffsets: [0],
    refractionBackfaceCacheAdditionalDraws: [],
    refractionBackfaceCacheViewProjection: vp
  };
  const drawStateArg = {
    surfaceInputBuffer: inputBuf,
    drawIndirectRowsBuffer: indirectBuf,
    surfaceDrawExecution: { compactPositionRowsSurfaceGenerationId: 9 }
  };
  const vpTinyDelta = new Float32Array(vp);
  vpTinyDelta[0] += 5e-7;
  assert.equal(
    sphResidentSurfaceRefractionBackfaceCacheHit(cacheBridge, {
      drawState: drawStateArg,
      refractiveDraws: [{ indirectOffsetBytes: 0 }],
      additionalRefractiveDraws: [],
      viewProjection: { elements: vpTinyDelta }
    }),
    true
  );
  const vpLargeDelta = new Float32Array(vp);
  vpLargeDelta[0] += 1e-3;
  assert.equal(
    sphResidentSurfaceRefractionBackfaceCacheHit(cacheBridge, {
      drawState: drawStateArg,
      refractiveDraws: [{ indirectOffsetBytes: 0 }],
      additionalRefractiveDraws: [],
      viewProjection: { elements: vpLargeDelta }
    }),
    false
  );

  // Foreground proof, offscreen validation, capability projection, draw plan, command key, and scheduler state
  const bridge = { rendererBridge: 'native-webgpu-surface-consumer', format: 'bgra8unorm' };
  const proof = applySphNativeWebGpuSurfaceConsumerCandidateForegroundProof(bridge, {
    status: 'passed',
    foregroundProofKind: 'same-queue-fence',
    gpuFenceSatisfied: true,
    submittedDrawCount: 4,
    resourceGeneration: 3
  });
  assert.equal(proof.status, 'passed');
  assert.equal(applySphNativeWebGpuSurfaceConsumerOffscreenValidation(bridge, { status: 'passed', nonzeroPixelCount: 12 }), true);
  assert.equal(resolveSphNativeWebGpuSurfaceVisibleConsumerCapability({ bridge }).nativeSurfaceConsumerOffscreenValidationNonzeroPixelCount, 12);
  const plan = stagedSphNativeSurfaceCandidateDrawPlan({
    drawState: { drawOrder: [{ pipelineKey: 'opaque-depth-write' }, { pipelineKey: 'refractive-depth-write' }] }
  });
  assert.equal(plan.opaqueDraws.length, 1);
  assert.equal(plan.refractiveDraws.length, 1);
  assert.match(sphNativeSurfaceCandidateCommandFamilyKey({ bridge, plan }), /native-webgpu-surface-consumer/);
  assert.equal(buildStagedSphNativeSurfaceCandidateValidationResult({ status: 'passed', candidateGeneration: 3, serial: 1, startedAtMs: 100, nowMsFn: () => 125 }).elapsedMs, 25);

  // Exact integer handoff guards & lookup
  assert.equal(nativeSurfaceCompletionHandoffExactInteger(0), 0);
  assert.equal(nativeSurfaceCompletionHandoffExactInteger('0'), null);
  assert.equal(nativeSurfaceCompletionHandoffExactInteger(-1), null);
  const handoffs = new Map([[11, {
    settled: true,
    completion: Promise.resolve({ status: 'published' }),
    receipt: { requestToken: 11, lifecycleGeneration: 2, candidateGeneration: 5, sceneLifecycleGeneration: 1 }
  }]]);
  assert.equal(
    buildSphNativeSurfaceCandidateValidationSchedulerPublicState(
      { latestToken: 11, lifecycleGeneration: 2 },
      { completionHandoffs: handoffs, nowMsFn: () => 500 }
    ).latestCandidateGeneration,
    5
  );
  assert.equal(
    lookupSphNativeSurfaceCandidateValidationCompletion({
      completionHandoffs: handoffs,
      sceneLifecycleGeneration: 1,
      requestToken: 11,
      lifecycleGeneration: 2,
      candidateGeneration: 5
    }).status,
    'native-surface-candidate-completion-handoff-settled'
  );

  // Publication admission: clean admit vs multi-blocker fail-closed rejection
  const device = { id: 'gpu-1' };
  const context = { id: 'ctx-1' };
  const renderBridgeRecord = { id: 'rb-rec' };
  const renderBridgeCandidate = { device, format: 'bgra8unorm', context, deviceLost: false, released: false };
  const record = { device, commitPreparation: null };
  const preparation = {
    record,
    renderBridgeCandidate,
    renderBridgeRecord,
    candidateGeneration: 8,
    device,
    previousResidentSurfaceDraw: null,
    previousResidentRenderBridge: null,
    previousSurfaceResourceOwner: null
  };
  record.commitPreparation = preparation;
  const item = {
    preparation,
    sceneLifecycleGeneration: 1,
    bridgeFormat: 'bgra8unorm',
    bridgeContext: context,
    workerPresentationBridge: null
  };
  const admitted = evaluateSphNativeSurfaceCandidatePublicationAdmission(
    item,
    { token: 4, isLatest: () => true },
    {
      running: true,
      originatingRenderTransactionCurrent: true,
      sceneLifecycleGeneration: 1,
      residentNativeSurfaceResourceGeneration: 8,
      stagedResidentDrawRecord: record,
      stagedRenderBridgeRecord: renderBridgeRecord
    }
  );
  assert.equal(admitted.admitted, true);
  assert.deepEqual(admitted.blockers, []);

  const blocked = evaluateSphNativeSurfaceCandidatePublicationAdmission(
    item,
    { token: 4, isLatest: () => false },
    {
      running: false,
      originatingRenderTransactionCurrent: false,
      sceneLifecycleGeneration: 2,
      residentNativeSurfaceResourceGeneration: 9,
      stagedResidentDrawRecord: null,
      stagedRenderBridgeRecord: null,
      deviceKnownLost: true
    }
  );
  assert.equal(blocked.admitted, false);
  assert.ok(blocked.blockers.includes('scene is disposed or stopped'));
  assert.ok(blocked.blockers.includes('originating resident render transaction was superseded'));
  assert.ok(blocked.blockers.includes('candidate device is known lost'));
});

test('sphSceneWorkerOffscreenHelpers continuation plans, promotion records, stage payloads, and worker-lane waiters', async () => {
  const admission = {
    status: 'presentation-worker-retained-state-admitted',
    ready: true,
    admitted: true,
    signature: 'promo-sig-1',
    candidateSignature: 'promo-sig-1',
    laneId: 'lane-a',
    stateKey: 'state-a',
    sourceSignature: 'src-sig-1',
    step: 12,
    time: 0.12,
    particleCount: 256,
    sharedSlotIdentityVerified: true,
    workerRenderRetainedStateReady: true,
    workerPresentationOwnsVisibleRender: true
  };
  const continuationStatus = buildWorkerOffscreenRetainedStateContinuationStatus({
    status: 'presentation-worker-retained-state-continuation-ready',
    admission,
    candidate: { signature: 'promo-sig-1' },
    portableMaterialization: { status: 'portable-ready', ready: true, materializationKind: 'compact-snapshot' },
    nowMsFn: () => 500
  });
  assert.equal(continuationStatus.status, 'presentation-worker-retained-state-continuation-ready');
  assert.equal(continuationStatus.sourceSignature, 'src-sig-1');
  assert.equal(continuationStatus.laneId, 'lane-a');
  assert.equal(continuationStatus.updatedAtMs, 500);

  const exportSig = buildWorkerOffscreenRetainedCompactSnapshotExportSignature(admission, continuationStatus);
  assert.ok(exportSig.includes('lane-a'));

  const blockedExport = buildWorkerOffscreenRetainedCompactSnapshotBlockedStatus({
    admission: null,
    nowMsFn: () => 510
  });
  assert.equal(blockedExport.portableSnapshotAvailable, false);
  assert.equal(blockedExport.crossPeerReplayReady, false);
  assert.equal(blockedExport.updatedAtMs, 510);

  const exportReq = buildWorkerOffscreenRetainedCompactSnapshotExportRequest({
    admission,
    continuationStatus,
    currentSphState: { particleCount: 256, step: 12, time: 0.12 },
    currentMlsState: { particleCount: 256, step: 12, time: 0.12 }
  });
  assert.equal(exportReq.laneId, 'lane-a');
  assert.equal(exportReq.stateKey, 'state-a');

  const contPlan = buildWorkerOffscreenRetainedStateContinuationPlan({
    admission,
    host: {
      supportsPresentationWorkerRetainedStateContinuation: true,
      hasWorkerPresentationBridge: true
    }
  });
  assert.equal(typeof contPlan.status, 'string');

  const promoBlocked = buildWorkerOffscreenRetainedStatePromotionAdmissionBlockedStatus({
    signature: 'sig-blk',
    nowMsFn: () => 520
  });
  assert.equal(promoBlocked.accepted, false);
  assert.equal(promoBlocked.candidateSignature, 'sig-blk');

  const promoFailed = buildWorkerOffscreenRetainedStatePromotionAdmissionFailedStatus({
    signature: 'sig-fail',
    error: new Error('admission boom'),
    nowMsFn: () => 525
  });
  assert.equal(promoFailed.accepted, false);
  assert.match(promoFailed.errorMessage, /admission boom/);

  const promoCandidate = buildWorkerOffscreenRetainedStatePromotionCandidateRecord({
    autoStatus: { status: 'chain-auto-ready', sourceSignature: 'src-1', step: 10 },
    chain: {
      ready: true,
      status: 'worker-offscreen-resident-stage-chain-ready',
      laneId: 'lane-a',
      stateKey: 'state-a',
      step: 10,
      time: 0.1,
      particleCount: 128,
      sharedSlotIdentityVerified: true
    },
    renderRows: { ready: true, particleCount: 128 },
    residentStage: { status: 'resident-stage-ready' },
    nowMsFn: () => 530
  });
  assert.equal(promoCandidate.laneId, 'lane-a');
  assert.equal(promoCandidate.updatedAtMs, 530);

  const stageFields = buildWorkerOffscreenResidentStageRenderStateFields({
    status: { status: 'stage-ready', stageId: 'g2p', laneId: 'lane-a' },
    chainStatus: { status: 'chain-ready', ready: true },
    chainAutoStatus: { status: 'auto-ready', sequence: 3 },
    promotionCandidate: promoCandidate,
    promotionAdmission: promoBlocked,
    retainedStateContinuation: continuationStatus,
    retainedCompactSnapshot: blockedExport
  });
  assert.equal(stageFields.workerOffscreenResidentStageStatus, 'stage-ready');
  assert.equal(stageFields.workerOffscreenResidentStageChainAutoSequence, 3);

  const initRecord = buildSphRendererInitStatusRecord({
    status: 'ready',
    requestedRendererBackend: 'webgpu',
    rendererBackend: 'native-webgpu',
    rendererReady: true,
    renderer: { isNativeWebGPURenderer: true }
  });
  assert.equal(initRecord.status, 'ready');
  assert.equal(initRecord.rendererBackend, 'native-webgpu');
  assert.equal(initRecord.rendererReady, true);

  const autoBase = buildWorkerOffscreenResidentStageChainAutoBaseStatus({
    status: 'auto-running',
    reason: 'test',
    sequence: 7,
    retryIndex: 1,
    nowMsFn: () => 550
  });
  assert.equal(autoBase.status, 'auto-running');
  assert.equal(autoBase.sequence, 7);
  assert.equal(autoBase.retryIndex, 1);

  const stageRec = buildWorkerOffscreenMechanicsStageRecord('p2g');
  assert.equal(stageRec.id, 'p2g');
  assert.equal(stageRec.lawNodeId, 'ulg-mls-mpm-mechanics-p2g-stage');
  const stagePayload = buildWorkerOffscreenMechanicsStagePayload({
    stageId: 'p2g',
    laneId: 'lane-a',
    stateKey: 'state-a',
    timeoutMs: 2500,
    taskIdPrefix: 'task',
    currentSphState: { particleCount: 64, step: 2, time: 0.02, smoothingLengthM: 0.01 },
    currentMlsState: { particleCount: 64, step: 2, time: 0.02, mechanicsDtS: 0.001 },
    dims: [0.4, 0.4, 0.4]
  });
  assert.equal(stagePayload.lease.laneId, 'lane-a');
  assert.equal(stagePayload.lease.stateKey, 'state-a');
  assert.equal(stagePayload.stage.id, 'p2g');

  // Async worker-lane waiters (terminal seed, terminal schedule, committed presentation)
  let seedCalls = 0;
  const seedBridge = {
    get residentStageStatus() {
      seedCalls += 1;
      return {
        stageId: 'schroederLaneSeed',
        laneId: 'lane-a',
        status: seedCalls >= 2
          ? 'worker-offscreen-resident-stage-on-presentation-device-completed'
          : 'worker-offscreen-resident-stage-on-presentation-device-pending'
      };
    }
  };
  const seedStatus = await waitForWorkerLaneSeedTerminalStatus({
    bridge: seedBridge,
    laneId: 'lane-a',
    timeoutMs: 500,
    pollIntervalMs: 1
  });
  assert.equal(seedStatus.status, 'worker-offscreen-resident-stage-on-presentation-device-completed');

  const schedStatus = await waitForWorkerLaneScheduleTerminalStatus({
    bridge: {
      residentStageStatus: {
        status: 'worker-offscreen-resident-schedule-on-presentation-device-completed',
        laneId: 'lane-a',
        residentScheduleResult: { scheduleId: 'sched-9' }
      }
    },
    scheduleId: 'sched-9',
    laneId: 'lane-a',
    timeoutMs: 500
  });
  assert.equal(schedStatus.residentScheduleResult.scheduleId, 'sched-9');

  const committedStatus = await waitForWorkerLaneCommittedPresentationStatus({
    bridge: {
      committedResidentSchedulePresentationStatus: {
        scheduleId: 'sched-9',
        laneId: 'lane-a',
        stateKey: 'state-a',
        residentExecutionGeneration: 4,
        sphStep: 10,
        stepOrdinal: 2,
        status: 'worker-offscreen-resident-particle-state-producer-rendered',
        committedPresentationSchema: ULG_WORKER_OFFSCREEN_COMMITTED_RESIDENT_SCHEDULE_PRESENTATION_SCHEMA,
        committedPresentationStatus: 'state-manager-committed-resident-schedule-presentation-admission',
        residentScheduleCandidatePresentation: true,
        stateManagerCommittedPresentation: true,
        authorityStatus: 'state-manager-committed-worker-schedule',
        computeManagerCompletionSchema: ULG_WORKER_LANE_COMPUTE_MANAGER_COMPLETION_SCHEMA,
        computeManagerLeaseId: 'lease-42',
        computeManagerLeaseStatus: 'completed',
        computeManagerFenceSatisfied: true,
        stateManagerCommitStatus: 'committed',
        stateManagerCommitAccepted: true,
        terminalScheduleFence: true,
        terminalFenceScope: 'resident-schedule-terminal',
        terminalFenceSatisfied: true,
        terminalFenceAuthorityAdmissionReady: true,
        producerSourceKind: 'worker-retained-resident-stage-output',
        producerSourceTransport: 'worker-retained-resident-stage-output',
        sourceStageId: 'schroederSameLevelMechanics',
        retainedParticleStateStatus: 'worker-retained-particle-state-ready'
      }
    },
    scheduleId: 'sched-9',
    laneId: 'lane-a',
    stateKey: 'state-a',
    storageGeneration: 4,
    physicsTick: 10,
    completedStepCount: 2,
    timeoutMs: 500
  });
  assert.equal(committedStatus.status, 'worker-offscreen-resident-particle-state-producer-rendered');

  const residentExec = buildWorkerLaneResidentExecutionFromScheduleResult({
    lane: {
      laneId: 'lane-a',
      stateKey: 'state-a',
      laneCompletedStepTotal: 2,
      scheduleResult: {
        scheduleId: 'sched-9',
        completedStepCount: 2,
        stepCount: 2
      }
    },
    requestedReadbackMode: 'no-full-readback'
  });
  assert.equal(residentExec.nextParticleBufferMode, 'worker-lane-retained');
  assert.equal(residentExec.fullParticleReadbackFree, true);
  assert.equal(residentExec.workerLaneSealedAbsentFields.finalStep.includes('worker lane'), true);
});

test('sphSceneWebGpuBridgeBuilders consumer setup, pipelines, targets, and render bridge assembly', () => {
  const createdTextures = [];
  const createdBuffers = [];
  const mockDevice = {
    queue: { writeBuffer() {}, submit() {} },
    createShaderModule(desc) { return { label: desc?.label || 'shader' }; },
    createBindGroupLayout(desc) { return { label: desc?.label || 'bgl' }; },
    createPipelineLayout(desc) { return { label: desc?.label || 'pl' }; },
    createRenderPipeline(desc) { return { label: desc?.label || 'rp', getBindGroupLayout: () => ({ label: 'auto-bgl' }) }; },
    createSampler(desc) { return { label: desc?.label || 'sampler' }; },
    createBindGroup(desc) { return { label: desc?.label || 'bg', entries: desc?.entries || [] }; },
    createBuffer(desc) {
      const buf = { label: desc?.label || 'buf', size: desc?.size || 0, destroyed: false, destroy() { this.destroyed = true; } };
      createdBuffers.push(buf);
      return buf;
    },
    createTexture(desc) {
      const tex = {
        label: desc?.label || 'tex',
        size: desc?.size,
        format: desc?.format,
        destroyed: false,
        createView() { return { texture: tex }; },
        destroy() { this.destroyed = true; }
      };
      createdTextures.push(tex);
      return tex;
    }
  };

  // Blocked device -> structured blocked status
  const blockedConsumer = ensureSphNativeWebGpuSurfaceConsumerRecord({
    device: null,
    renderer: { isNativeWebGPURenderer: true, userData: {}, domElement: {} },
    sceneUserData: {}
  });
  assert.equal(blockedConsumer.status, 'native-webgpu-surface-consumer-blocked-device');

  // Ready consumer + same-device reuse
  let configureCalls = 0;
  const mockContext = {
    configure() { configureCalls += 1; },
    getCurrentTexture() { return { createView: () => ({ view: 'canvas-view' }) }; }
  };
  const mockCanvas = {
    width: 320,
    height: 180,
    getContext(kind) { return kind === 'webgpu' ? mockContext : null; }
  };
  const mockRenderer = {
    isNativeWebGPURenderer: true,
    domElement: mockCanvas,
    userData: {},
    getPixelRatio: () => 1,
    setPixelRatio() {},
    setSize(w, h) { mockCanvas.width = w; mockCanvas.height = h; }
  };
  const sceneUserData = {};
  const consumer = ensureSphNativeWebGpuSurfaceConsumerRecord({
    device: mockDevice,
    renderer: mockRenderer,
    sceneUserData,
    navigatorRef: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } },
    width: 320,
    height: 180,
    nowMsFn: () => 100
  });
  assert.equal(consumer.status, 'native-webgpu-surface-consumer-context-ready');
  assert.equal(configureCalls, 1);

  const reusedConsumer = ensureSphNativeWebGpuSurfaceConsumerRecord({
    device: mockDevice,
    renderer: mockRenderer,
    sceneUserData,
    navigatorRef: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } },
    width: 320,
    height: 180,
    nowMsFn: () => 120
  });
  assert.equal(reusedConsumer, consumer);
  assert.equal(reusedConsumer.sameDeviceTransition, true);
  assert.equal(configureCalls, 1);

  // Canvas reconfiguration tracking
  const bridge = {
    rendererBridge: 'native-webgpu-surface-consumer',
    device: mockDevice,
    canvas: mockCanvas,
    context: mockContext,
    format: 'bgra8unorm',
    configuredCanvasWidth: 160,
    configuredCanvasHeight: 90,
    configuredFormat: 'bgra8unorm',
    configuredDevice: mockDevice,
    configuredUsage: 0x10 | 0x01,
    configuredAlphaMode: 'opaque'
  };
  const provisionalReceipt = {
    nativeContextReconfigured: false,
    newDestroyableResources: new Map(),
    deferredDestroyableResources: new Map(),
    newDepthTextures: new Set(),
    deferredDepthTextures: new Set(),
    newRefractionTargetSets: new Set(),
    deferredRefractionTargetSets: new Set(),
    retainedDestroyableResources: new Set(),
    retiredRefractionTargetSets: []
  };
  assert.equal(
    configureSphNativeWebGpuSurfaceConsumerCanvas(bridge, {
      nativeConsumer: consumer,
      sceneUserData,
      provisionalReceipt,
      nowMsFn: () => 140
    }),
    true
  );
  assert.equal(provisionalReceipt.nativeContextReconfigured, true);
  assert.equal(configureSphNativeWebGpuSurfaceConsumerCanvas(bridge, { nativeConsumer: consumer }), false);

  // Background pipeline, depth target, wireframe pipeline, OIT targets, pixel validation texture
  const bgPipe = ensureSphNativeSurfaceBackgroundRendererPipeline(bridge, { provisionalReceipt });
  assert.ok(bgPipe?.pipeline && bgPipe?.uniformBuffer);
  const depthView = ensureSphResidentSurfaceDrawDepthViewTarget(bridge, { provisionalReceipt });
  assert.ok(depthView?.texture);
  const wirePipe = ensureSphNativeSurfaceBoxWireframePipeline(bridge, {
    provisionalReceipt,
    boxWireframeWgsl: SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL
  });
  assert.ok(wirePipe?.pipeline && wirePipe?.uniformBuffer);
  const oitTargets = ensureSphResidentSurfaceDrawOitTargetsForBridge(bridge);
  assert.ok(oitTargets?.accumView && oitTargets?.revealView);
  assert.ok(bridge.oitAccumTexture && bridge.oitRevealTexture);
  const pxTex = ensureSphNativeWebGpuSurfacePixelValidationTextureForBridge(bridge, { provisionalReceipt });
  assert.ok(pxTex);
  assert.equal(ensureSphNativeWebGpuSurfacePixelValidationTextureForBridge(bridge), pxTex);
  assert.ok(createdTextures.length >= 4 && createdBuffers.length >= 2);

  // Render bridge builder fail-closed when overlay policy is disabled
  const disabledBridge = buildSphResidentSurfaceDrawRenderBridge({
    device: mockDevice,
    resolveOverlayPolicyFn: () => ({ enabled: false, status: 'policy-disabled', reason: 'test-disabled' })
  });
  assert.equal(disabledBridge.status, 'policy-disabled');
});

test('sphSceneWebGpuValidationAndSmokeHelpers smoke checks, refraction targets, and validation passes', async () => {
  // Map smoke check (writes 0x12345678 and reads back) + texture readback smoke check (red clear pixel)
  const smokeDevice = {
    createBuffer(desc) {
      const byteLength = Math.max(4, Number(desc?.size) || 4);
      const isTextureSmoke = String(desc?.label || '').includes('texture-readback-smoke');
      const backing = new Uint8Array(byteLength);
      if (isTextureSmoke) {
        backing[0] = 255;
        backing[1] = 0;
        backing[2] = 0;
        backing[3] = 255;
      }
      return {
        label: desc?.label,
        size: byteLength,
        _backing: backing,
        async mapAsync() {},
        getMappedRange() { return backing.buffer; },
        unmap() {},
        destroy() {}
      };
    },
    createTexture(desc) {
      return {
        label: desc?.label,
        size: desc?.size,
        format: desc?.format,
        createView() { return { view: true }; },
        destroy() {}
      };
    },
    createCommandEncoder() {
      return {
        copyBufferToBuffer() {},
        copyTextureToBuffer() {},
        beginRenderPass() {
          return {
            setPipeline() {},
            setBindGroup() {},
            draw() {},
            drawIndirect() {},
            end() {}
          };
        },
        finish() { return { commandBuffer: true }; }
      };
    },
    queue: {
      writeBuffer(buf, offset, data) {
        if (buf?._backing && data) {
          const bytes = new Uint8Array(data.buffer, data.byteOffset || 0, data.byteLength);
          buf._backing.set(bytes, offset || 0);
        }
      },
      submit() {},
      onSubmittedWorkDone: async () => {}
    }
  };
  const mapSmoke = await runResidentWebGpuDeviceMapSmokeCheck(smokeDevice, {
    nowMsFn: () => 200
  });
  assert.equal(mapSmoke.status, 'passed');
  assert.equal(mapSmoke.sample, 0x12345678);

  const texSmoke = await runResidentWebGpuDeviceTextureReadbackSmokeCheck(smokeDevice, {
    nowMsFn: () => 210
  });
  assert.equal(texSmoke.status, 'passed');

  // Refraction target lifecycle & backface cache commit
  const bridge = {
    rendererBridge: 'native-webgpu-surface-consumer',
    device: smokeDevice,
    format: 'bgra8unorm',
    canvas: { width: 64, height: 64 },
    refractiveBackfacePipeline: { label: 'mock-refraction-backface-pipeline' }
  };
  const targetSet = ensureSphResidentSurfaceRefractionTargetSet(bridge, 64, 64);
  assert.ok(targetSet?.backfaceTexture && targetSet?.copyTexture && targetSet?.opaqueDepthTexture);
  assert.equal(ensureSphResidentSurfaceRefractionTargetSet(bridge, 64, 64), targetSet);

  commitSphResidentSurfaceRefractionBackfaceCache(bridge, {
    drawState: {
      surfaceInputBuffer: { id: 'in' },
      drawIndirectRowsBuffer: { id: 'ind' },
      surfaceDrawExecution: { compactPositionRowsSurfaceGenerationId: 5 }
    },
    additionalSurfaceDraws: [],
    refractiveDraws: [{ indirectOffsetBytes: 0 }],
    additionalRefractiveDraws: [],
    viewProjection: { elements: new Float32Array(16) }
  });
  assert.equal(bridge.refractionBackfaceCacheValid, true);
  assert.equal(bridge.refractionBackfaceCacheSurfaceGenerationId, 5);

  // Opaque release & retirement
  const deferred = [];
  const opaqueAction = releaseSphResidentSurfaceRefractionTargetsWhenOpaque(bridge, 64, 64, {
    resourceReleaseBlocked: true,
    deferReleaseFn: (_b, item) => { deferred.push(item); return true; }
  });
  assert.equal(opaqueAction.retireActive, true);
  assert.equal(opaqueAction.deferRetirement, true);
  assert.equal(deferred.length, 1);
  assert.equal(bridge.refractionTargetSet, null);
  assert.equal(retireSphResidentSurfaceRefractionTargetSet(bridge, targetSet, 'manual-retire'), false);
  assert.equal(destroySphResidentSurfaceRefractionTargetSet(targetSet), false);
  clearSphResidentSurfaceRefractionTargetBindings(bridge);
  assert.equal(bridge.refractionBackfaceCacheValid, false);
  assert.equal(detachSphResidentSurfaceRefractionTargetSet(bridge, 'already-null'), null);

  // Pixel validation, browser-frame validation, readback smoke, offscreen targets & pending timeout
  const renderState = {};
  const surfaceDraw = {
    surfaceDrawVisibleGpuConsumerReady: true,
    surfaceDrawVisibleGpuConsumerStatus: 'ready',
    surfaceDrawVisibleGpuConsumerPixelValidationStatus: 'passed',
    surfaceDrawVisibleGpuConsumerNativeOffscreenValidationStatus: 'passed'
  };
  syncVisibleGpuConsumerDiagnosticsToRenderState(renderState, surfaceDraw);
  assert.equal(renderState.surfaceDrawVisibleGpuConsumerReady, true);
  assert.equal(renderState.surfaceDrawVisibleGpuConsumerPixelValidationStatus, 'passed');

  publishSphNativeWebGpuSurfaceConsumerPixelValidationRecord(bridge, {
    status: 'passed',
    width: 1,
    height: 1,
    nonzeroPixelCount: 1,
    pixelCount: 1,
    resourceGeneration: 5,
    surfaceDraw,
    renderState,
    nowMsFn: () => 220
  });
  assert.equal(bridge.pixelValidationStatus, 'passed');
  assert.equal(renderState.surfaceDrawRenderBridgePixelValidationStatus, 'passed');

  const browserRec = publishSphNativeWebGpuSurfaceConsumerBrowserFrameValidationRecord({
    bridge,
    surfaceDraw,
    status: 'passed',
    nonzeroPixelCount: 16,
    pixelCount: 16,
    nowMsFn: () => 225
  });
  assert.equal(browserRec.status, 'browser-frame-validation-passed');

  publishSphNativeWebGpuSurfaceConsumerReadbackSmokeValidationRecord(bridge, {
    status: 'passed',
    surfaceDraw,
    renderState,
    nowMsFn: () => 230
  });
  assert.equal(bridge.readbackSmokeValidationStatus, 'passed');
  assert.equal(renderState.surfaceDrawRenderBridgeReadbackSmokeValidationStatus, 'passed');

  const refreshed = refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridgeRecord(bridge, {
    surfaceDraw,
    renderState,
    resolveHandoffFn: () => ({ status: 'handoff-ready' }),
    resolveCapabilityFn: () => ({ ready: true }),
    resolveVisibleConsumerFn: () => ({ status: 'refreshed' }),
    assignVisibleConsumerFn: (sd, vc) => { sd.visibleGpuConsumer = vc; return vc; }
  });
  assert.equal(refreshed.status, 'refreshed');

  const offscreenTargets = ensureSphNativeWebGpuSurfaceOffscreenValidationTargetsForBridge(bridge, { sizePx: 32 });
  assert.equal(offscreenTargets.widthPx, 32);
  assert.equal(offscreenTargets.heightPx, 32);

  let invalidated = false;
  const preparedGen = prepareSphNativeWebGpuSurfaceForegroundValidationGenerationRecord(bridge, 9, {
    invalidateFrameFn: () => { invalidated = true; }
  });
  assert.equal(invalidated, true);
  assert.equal(preparedGen, 9);
  assert.equal(bridge.offscreenValidationTargetResourceGeneration, 9);

  // Verify pass helpers reject cleanly on ineligible inputs without throwing
  assert.equal(beginSphNativeWebGpuSurfaceConsumerPixelValidationPass(null, null), null);
  assert.equal(beginSphNativeWebGpuSurfaceConsumerReadbackSmokeValidationPass(null, null), null);
  assert.equal(beginSphNativeWebGpuSurfaceConsumerOffscreenValidationPass(null, null), null);
  assert.equal(scheduleSphNativeWebGpuSurfaceValidationPendingTimeoutForBridge(null), undefined);
});

test('sphSceneStagedCandidatePresentation targets, isolation, snapshots, drift validation, and composite submit', () => {
  assert.deepEqual(sphNativeSurfaceCandidatePresentationNumberList([1, '2', 3]), [1, 2, 3]);
  assert.deepEqual(sphNativeSurfaceCandidatePresentationNumberList(null), []);

  const createdTextures = [];
  const createdBuffers = [];
  const mockDevice = {
    createTexture(desc) {
      const tex = { label: desc?.label, size: desc?.size, format: desc?.format, destroyed: false, createView() { return { tex }; }, destroy() { this.destroyed = true; } };
      createdTextures.push(tex);
      return tex;
    },
    createBuffer(desc) {
      const buf = { label: desc?.label, size: desc?.size, destroyed: false, destroy() { this.destroyed = true; } };
      createdBuffers.push(buf);
      return buf;
    },
    createBindGroup(desc) { return { label: desc?.label, entries: desc?.entries }; },
    createCommandEncoder() {
      return {
        copyTextureToTexture() {},
        finish() { return { cb: true }; }
      };
    },
    queue: { submit() {} }
  };
  const bridge = {
    rendererBridge: 'native-webgpu-surface-consumer',
    device: mockDevice,
    format: 'bgra8unorm',
    canvas: { width: 64, height: 48 },
    context: {
      getCurrentTexture() { return { width: 64, height: 48, format: 'bgra8unorm' }; }
    },
    configuredCanvasWidth: 64,
    configuredCanvasHeight: 48,
    configuredFormat: 'bgra8unorm',
    configuredDevice: mockDevice,
    configuredUsage: 0x10 | 0x02 | 0x01
  };
  const stagingTargetSet = new Set();
  const record = {};

  // Target creation, readback detach/replace, and release
  const targets = ensureStagedSphNativeSurfaceCandidatePresentationTargetsRecord(record, bridge, {
    nextSerialFn: () => 4,
    stagingTargetSet
  });
  assert.equal(targets.width, 64);
  assert.equal(targets.height, 48);
  assert.equal(stagingTargetSet.has(targets), true);

  const detachedBuf = detachStagedSphNativeSurfaceCandidatePresentationReadbackBuffer(targets, 'test-detach');
  assert.equal(detachedBuf, null);

  const fgTargets = ensureStagedSphNativeSurfaceCandidateForegroundValidationTargetsRecord({
    device: mockDevice,
    format: 'bgra8unorm',
    stagingTargetSet,
    sizePx: 32
  });
  assert.equal(fgTargets.width, 32);
  assert.equal(fgTargets.height, 32);
  const rb1 = createStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord(fgTargets, 'initial');
  assert.ok(rb1);
  const rb2 = replaceStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord(fgTargets, 'replace');
  assert.ok(rb2 && rb2 !== rb1);
  assert.equal(rb1.destroyed, true);

  // Capability resolution & resource isolation
  const capability = resolveSphNativeSurfaceCandidatePresentationStagingCapabilityRecord(bridge);
  assert.equal(capability.capable, true);

  const isolated = isolateSphNativeSurfaceCandidatePresentationResourcesRecord(bridge, { record });
  assert.equal(isolated, record);
  assert.equal(record.candidatePresentationResourcesIsolated, true);

  // Schroeder proxy plan & submission validation
  const proxyPlan = createSphNativeSurfaceCandidateSchroederProxyPlanRecord({
    bridge,
    residentDraw: { schroederProxyOverlay: null },
    overlayEnabled: false
  });
  assert.equal(proxyPlan.proxyRequired, false);
  const proxyValid = validateSphNativeSurfaceCandidateSchroederProxySubmission({
    snapshot: { schroederProxyPlan: proxyPlan },
    targets
  });
  assert.equal(proxyValid.valid, true);

  // Snapshot construction + exact match, camera-only drift, and scalar mismatch validation
  const baseSnap = buildSphNativeSurfaceCandidatePresentationSnapshot({
    bridge,
    residentDraw: { surfaceKey: 'h2o|liquid' },
    record,
    targets,
    candidateGeneration: 7,
    cameraProjectionElements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    cameraWorldElements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    cameraViewProjectionElements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    cameraPositionElements: [0, 0, 2]
  });
  assert.equal(
    validateSphNativeSurfaceCandidatePresentationSnapshotRecord({ snapshot: baseSnap, currentSnapshot: baseSnap }).current,
    true
  );
  const cameraDrifted = {
    ...baseSnap,
    cameraPosition: [0, 0, 2.5]
  };
  const camCheck = validateSphNativeSurfaceCandidatePresentationSnapshotRecord({
    snapshot: baseSnap,
    currentSnapshot: cameraDrifted
  });
  assert.equal(camCheck.current, false);
  assert.equal(camCheck.cameraOnly, true);

  const scalarDrifted = { ...baseSnap, width: 128 };
  const scalarCheck = validateSphNativeSurfaceCandidatePresentationSnapshotRecord({
    snapshot: baseSnap,
    currentSnapshot: scalarDrifted
  });
  assert.equal(scalarCheck.current, false);
  assert.equal(scalarCheck.cameraOnly, false);

  // Composite present reject when validation not ready, then release & retire
  const rejectedPresent = presentStagedSphNativeSurfaceCandidateCompositeRecord({
    bridge,
    residentDraw: {},
    record,
    candidateGeneration: 7,
    foregroundValidation: { status: 'failed', reason: 'test-fail' }
  });
  assert.equal(rejectedPresent.submitted, false);
  assert.equal(rejectedPresent.status, 'candidate-staged-presentation-pre-copy-rejected');

  let releasedAfterCopy = false;
  retireStagedSphNativeSurfaceCandidatePresentationAfterCopyRecord({
    bridge,
    targets,
    releaseTargetsFn: () => { releasedAfterCopy = true; }
  });
  assert.equal(releasedAfterCopy, true);

  releaseStagedSphNativeSurfaceCandidatePresentationTargetsRecord(targets, 'test-cleanup', {
    force: true,
    stagingTargetSet
  });
  assert.equal(stagingTargetSet.has(targets), false);
  assert.ok(createdTextures.length > 0 && createdBuffers.length > 0);
});

test('sphSceneForegroundValidationRunner foreground proof, handoff retention, field pool, and pressure queue evidence', async () => {
  // 1. Foreground validation runner returns null when staging incapable, and fails closed when 0 candidate draws
  const incapable = await runStagedSphNativeSurfaceCandidateForegroundPresentationValidation({
    bridge: null,
    candidateGeneration: 3,
    isRunningFn: () => true,
    nextSerialFn: () => 1,
    nowMsFn: () => 300
  });
  assert.equal(incapable, null);
  const zeroDraws = await runStagedSphNativeSurfaceCandidateForegroundPresentationValidation({
    bridge: { enableRuntimePixelReadback: false },
    candidateGeneration: 3,
    isRunningFn: () => true,
    nextSerialFn: () => 1,
    resolveStagingCapabilityFn: () => ({ capable: true }),
    nowMsFn: () => 300
  });
  assert.equal(zeroDraws.status, 'failed');
  assert.match(zeroDraws.reason, /no candidate surface draws/);

  // 2. Completion handoff entry retention, settlement, and bounded eviction
  const completionHandoffs = new Map();
  let resolveDone;
  const completionPromise = new Promise((resolve) => { resolveDone = resolve; });
  const receipt = retainSphNativeSurfaceCandidateCompletionHandoffEntry({
    request: { token: 1, lifecycleGeneration: 2, completion: completionPromise },
    preparation: { candidateGeneration: 5 },
    residentRenderSource: 'scene-resident',
    sceneLifecycleGeneration: 1,
    completionHandoffs,
    handoffLimit: 2,
    nowMsFn: () => 400
  });
  assert.equal(receipt.requestToken, 1);
  assert.equal(completionHandoffs.size, 1);
  const handoffEntry = completionHandoffs.get(1);
  assert.equal(handoffEntry.settled, false);
  resolveDone({ status: 'published', published: true });
  const settledResult = await handoffEntry.completion;
  await Promise.resolve();
  assert.equal(handoffEntry.settled, true);
  assert.equal(settledResult.status, 'published');
  assert.equal(settledResult.published, true);

  // Eviction when exceeding handoffLimit
  retainSphNativeSurfaceCandidateCompletionHandoffEntry({
    request: { token: 2, lifecycleGeneration: 2, completion: Promise.resolve({ status: 'ok' }) },
    preparation: { candidateGeneration: 6 },
    residentRenderSource: 'scene-resident',
    sceneLifecycleGeneration: 1,
    completionHandoffs,
    handoffLimit: 2,
    nowMsFn: () => 410
  });
  retainSphNativeSurfaceCandidateCompletionHandoffEntry({
    request: { token: 3, lifecycleGeneration: 2, completion: Promise.resolve({ status: 'ok' }) },
    preparation: { candidateGeneration: 7 },
    residentRenderSource: 'scene-resident',
    sceneLifecycleGeneration: 1,
    completionHandoffs,
    handoffLimit: 2,
    nowMsFn: () => 420
  });
  assert.equal(completionHandoffs.size, 2);
  assert.equal(completionHandoffs.has(1), false);

  // 3. Resident field rows buffer pool create / reuse / grow-replace
  const createdPoolBuffers = [];
  const poolDevice = {
    createBuffer(desc) {
      const buf = { label: desc?.label, size: desc?.size, destroyed: false, destroy() { this.destroyed = true; } };
      createdPoolBuffers.push(buf);
      return buf;
    }
  };
  const unavailablePool = ensureResidentFieldRowsBufferPoolRecord({
    device: null,
    surfaceTable: null,
    requiredByteLength: 0
  });
  assert.equal(unavailablePool.status, 'render-field-rows-buffer-pool-unavailable');

  const created = ensureResidentFieldRowsBufferPoolRecord({
    device: poolDevice,
    surfaceTable: { surfaceCount: 1, totalFieldCells: 64 },
    requiredByteLength: 1024,
    poolKind: 'render-field'
  });
  assert.equal(created.status, 'render-field-rows-buffer-pool-created');
  assert.equal(created.pool.buffer.size >= 1024, true);

  const reused = ensureResidentFieldRowsBufferPoolRecord({
    device: poolDevice,
    surfaceTable: { surfaceCount: 1, totalFieldCells: 64 },
    requiredByteLength: 512,
    currentPool: created.pool,
    poolKind: 'render-field'
  });
  assert.equal(reused.status, 'render-field-rows-buffer-pool-reused');
  assert.equal(reused.pool.buffer, created.pool.buffer);

  const replaced = ensureResidentFieldRowsBufferPoolRecord({
    device: poolDevice,
    surfaceTable: { surfaceCount: 2, totalFieldCells: 4096 },
    requiredByteLength: 65536,
    currentPool: reused.pool,
    poolKind: 'material-interface'
  });
  assert.equal(replaced.status, 'material-interface-source-field-rows-buffer-pool-replaced');
  assert.equal(created.pool.buffer.destroyed, true);

  // 4. Pressure interface force rows consumer queue evidence & temporary upload cleanup
  const evidence = pressureConsumerQueueEvidenceFromExecution({
    gridUpdate: {
      queueCompletionStatus: 'queue-work-completed',
      queueCompletionMethod: 'queue.onSubmittedWorkDone'
    }
  });
  assert.equal(evidence.status, 'queue-work-completed');
  assert.equal(pressureUploadCompletionStatusFromConsumer(evidence), 'ordered-before-consumer-queue-completed');

  const upload = {
    status: 'temporary-uploaded',
    destroyed: false,
    destroy({ reason } = {}) {
      this.destroyed = true;
      this.destroyReason = reason;
      return { status: 'temporary-destroyed', reason };
    }
  };
  applyPressureInterfaceForceRowsConsumerQueueEvidence(upload, evidence);
  assert.equal(upload.pressureInterfaceForceRowsConsumerQueueCompletionStatus, 'queue-work-completed');
  assert.equal(upload.queueCompletionStatus, 'ordered-before-consumer-queue-completed');

  const cleanup = destroyTemporaryPressureInterfaceForceRowsUploadRecord({
    upload,
    execution: {
      gridUpdate: {
        queueCompletionStatus: 'queue-work-completed',
        queueCompletionMethod: 'queue.onSubmittedWorkDone'
      }
    },
    reason: 'unit-test-cleanup'
  });
  assert.equal(upload.destroyed, true);
  assert.equal(cleanup.pressureInterfaceForceRowsTemporaryUploadDestroyStatus, 'temporary-destroyed');
});

test('sphSceneNativeSurfaceTransactionHelpers staging, activation, rollback, deferred releases, and temperature submission', () => {
  const stagedCandidatesMap = new Map();
  const activeTransactionsMap = new Map();
  const stagedDrawCandidatesMap = new Map();
  const oldBridge = { id: 'old-bridge', rendererBridge: 'native-webgpu-surface-consumer' };
  const candidateBridge = { id: 'cand-bridge', rendererBridge: 'native-webgpu-surface-consumer', device: { id: 'dev' } };
  let publishedBridge = oldBridge;

  // Stage -> activate -> rollback lifecycle
  const txRecord = { id: 'tx-rec', candidateGeneration: 10 };
  const stagedCandidate = stageSphNativeSurfaceRenderBridgeCandidateRecord(
    candidateBridge,
    txRecord,
    { stagedCandidatesMap }
  );
  assert.equal(stagedCandidate, candidateBridge);
  assert.equal(stagedCandidatesMap.get(candidateBridge), txRecord);
  assert.equal(txRecord.candidate, candidateBridge);

  const provisional = beginSphNativeSurfaceProvisionalResourceReceiptRecord(txRecord, candidateBridge);
  assert.ok(provisional);

  const activated = activateSphNativeSurfaceRenderBridgeCandidateRecord(candidateBridge, {
    stagedCandidatesMap,
    activeTransactionsMap,
    currentPublishedBridge: publishedBridge,
    setPublishedBridgeFn: (next) => { publishedBridge = next; },
    beginProvisionalReceiptFn: () => provisional
  });
  assert.equal(activated, candidateBridge);
  assert.equal(publishedBridge, candidateBridge);

  const rolledBack = rollbackSphNativeSurfaceRenderBridgeCandidateRecord(candidateBridge, {
    stagedCandidatesMap,
    activeTransactionsMap,
    settleProvisionalReceiptFn: (rec, opts) => settleSphNativeSurfaceProvisionalResourceReceiptRecord(rec, opts),
    setPublishedBridgeFn: (next) => { publishedBridge = next; }
  });
  assert.equal(rolledBack, true);
  assert.equal(publishedBridge, oldBridge);

  // Discard candidate & staged draw candidate
  const discarded = discardSphNativeSurfaceRenderBridgeCandidateRecord(candidateBridge, 'test-discard', {
    stagedCandidatesMap,
    rollbackCandidateFn: () => false,
    settleProvisionalReceiptFn: () => true,
    releaseResourcesFn: () => {}
  });
  assert.equal(discarded, true);

  const drawRec = { id: 'draw-rec', renderBridge: candidateBridge };
  stagedDrawCandidatesMap.set(drawRec, { record: drawRec, renderBridgeCandidate: candidateBridge });
  assert.equal(
    discardStagedSphResidentSurfaceDrawCandidateRecord(drawRec, null, 'test-draw-discard', {
      stagedDrawCandidatesMap,
      releaseResourcesFn: () => {}
    }),
    true
  );

  // Commit preparation fails closed (throws TypeError) when draw candidate is not staged
  assert.throws(
    () => prepareStagedSphResidentSurfaceDrawCandidateCommitRecord(drawRec, null, {
      stagedDrawCandidatesMap,
      stagedRenderBridgeCandidatesMap: stagedCandidatesMap
    }),
    /staged native surface draw candidate is required/
  );

  // Idempotent translation destroy
  const releasedResourceObjects = new WeakSet();
  let destroyCount = 0;
  const translation = {
    destroyExtensionSurfaceBuffers() { destroyCount += 1; }
  };
  destroyExtensionSurfaceTranslationOnceRecord(translation, 'first-destroy', {
    releasedResourceObjects,
    translationAdmissionRecords: new WeakMap(),
    temperatureAttachmentRecords: new WeakMap()
  });
  destroyExtensionSurfaceTranslationOnceRecord(translation, 'duplicate-destroy', {
    releasedResourceObjects,
    translationAdmissionRecords: new WeakMap(),
    temperatureAttachmentRecords: new WeakMap()
  });
  assert.equal(releasedResourceObjects.has(translation), true);
  assert.equal(destroyCount, 1);

  // Temperature attachment fails closed (throws TypeError) when temperatureRows is absent
  assert.throws(
    () => attachNativeSurfaceTemperatureRowsToTranslationRecord(translation, null, {
      drawAdmissionRecords: new WeakMap(),
      temperatureLineageRecords: new WeakMap(),
      temperatureAttachmentRecords: new WeakMap()
    }),
    /native surface translation and encoded temperature rows are required/
  );

  // Additional draws attach returns empty draw list when bridge has no active drawState
  const emptyAdditional = attachAdditionalNativeSurfaceDrawsToBridge({
    device: null,
    bridge: candidateBridge,
    entries: [],
    generation: 2
  });
  assert.deepEqual(emptyAdditional, []);

  // Deferred resource release publish, flush, and force-drain
  const deferredBridge = {
    rendererBridge: 'native-webgpu-surface-consumer',
    nativeSurfaceDeferredResourceReleases: [{ reason: 'stale-prev' }]
  };
  const publishedDeferred = publishSphNativeWebGpuSurfaceDeferredResourceReleaseRecord(deferredBridge, {
    status: 'native-webgpu-surface-resource-release-queued',
    reason: 'validation-in-flight',
    activeRenderBridge: deferredBridge,
    nowMsFn: () => 600
  });
  assert.equal(publishedDeferred.status, 'native-webgpu-surface-resource-release-queued');
  assert.equal(publishedDeferred.pendingReleaseCount, 1);

  let flushReleasedCount = 0;
  flushSphNativeWebGpuSurfaceDeferredResourceReleasesRecord(deferredBridge, {
    isReleaseBlockedFn: () => false,
    releaseResourcesFn: () => { flushReleasedCount += 1; }
  });
  assert.equal(flushReleasedCount, 1);
  assert.equal(deferredBridge.nativeSurfaceDeferredResourceReleases.length, 0);

  deferredBridge.nativeSurfaceDeferredResourceReleases = [{ reason: 'forced-drain' }];
  let forceReleasedCount = 0;
  forceDrainSphNativeWebGpuSurfaceDeferredResourceReleasesRecord(deferredBridge, 'dispose', {
    releaseResourcesFn: () => { forceReleasedCount += 1; }
  });
  assert.equal(forceReleasedCount, 1);

  // Release surface draw resources & previous draw resources safely on empty objects
  const releasedCalls = [];
  releaseSphResidentSurfaceDrawResourcesRecord({
    surfaceDraw: {},
    renderBridge: {},
    status: 'unit-test-released'
  });
  releasePreviousSphResidentSurfaceDrawResourcesRecord(
    { id: 'prev-draw' },
    { id: 'prev-bridge' },
    {
      activeSurfaceDraw: { id: 'next-draw' },
      activeRenderBridge: { id: 'next-bridge' },
      releaseResourcesFn: (payload) => { releasedCalls.push(payload); }
    }
  );
  assert.equal(releasedCalls.length, 1);
  assert.equal(releasedCalls[0].status, 'surface-draw-overlay-swapped-out');

  // Temperature encode/submit fails closed (throws TypeError) when surfaceGenerationId is absent
  assert.throws(
    () => encodeAndSubmitNativeSurfaceTemperatureRowsRecord({
      device: null,
      extensionExecution: null,
      descriptor: null
    }),
    /native surface result must author surfaceGenerationId/
  );
});

test('sphSceneSurfaceBridgeAndExtensionRunners adapter cache hit/miss, blocked extraction, and device-missing surface fail-closed', async () => {
  const device = { id: 'mock-gpu-device' };
  const scalarBuffer = { label: 'scalar-buf' };
  const cacheByDevice = new WeakMap();
  const caches = new Set();
  const scene = { userData: {} };
  let createdAdapters = 0;
  const ctx = {
    scene,
    renderer: { userData: {} },
    nativeWebGpuKnownLostDeviceSet: new WeakSet(),
    sphNativeMarchingCubesAdapterCacheByDevice: cacheByDevice,
    sphNativeMarchingCubesAdapterCaches: caches,
    getOpticalGpuTableFn: () => null,
    getCurrentMaterialPropertiesFn: () => ({}),
    getResidentSurfaceDrawFn: () => null,
    setResidentSurfaceDrawFn: () => {},
    getResidentSurfaceDrawRenderBridgeFn: () => null,
    setResidentSurfaceDrawRenderBridgeFn: () => {},
    nowMsFn: () => 1234,
    nativeMarchingCubesDescriptorSignatureFn: (d) => `sig:${d?.id ?? 'none'}`,
    summarizeNativeMarchingCubesAdapterCacheFn: (c, extra = {}) => ({
      entryCount: c?.entries?.size ?? 0,
      hitCount: c?.hitCount ?? 0,
      missCount: c?.missCount ?? 0,
      releaseCount: c?.releaseCount ?? 0,
      ...extra
    }),
    createUlgWebGpuMarchingCubesExtensionAdapterFn: ({ volume }) => {
      createdAdapters += 1;
      return { id: `wrapper-${createdAdapters}`, volume };
    },
    createMarchingCubesSurfaceAdapterFn: () => ({}),
    createWebGpuMarchingCubesExtensionVolumeFromUlgDescriptorFn: (d) => ({
      schema: 'volume.v0',
      sourceType: 'buffer',
      scalarLayoutName: 'compact',
      id: d?.id
    }),
    releaseNativeMarchingCubesAdapterCacheEntryFn: async () => {},
    markSphResidentRenderProgressFn: () => {},
    residentSurfaceDrawUnavailableFn: (reason) => ({
      schema: 'peercompute.ulg.sph-resident-surface-draw.v0',
      status: 'resident-surface-draw-unavailable',
      reason
    }),
    resolveSceneResidentSurfaceDrawOverlayPolicyFn: () => ({ mode: 'none', status: 'ok' }),
    releaseExtensionSurfaceResultOnceFn: () => {}
  };

  const miss = await getNativeMarchingCubesAdapterForDescriptorRecord({
    device,
    descriptor: { id: 'd1', scalarBuffer }
  }, ctx);
  assert.equal(miss.cacheHit, false);
  assert.equal(miss.cacheStatus, 'native-marching-cubes-adapter-cache-miss-created');
  assert.equal(createdAdapters, 1);

  const hit = await getNativeMarchingCubesAdapterForDescriptorRecord({
    device,
    descriptor: { id: 'd1', scalarBuffer }
  }, ctx);
  assert.equal(hit.cacheHit, true);
  assert.equal(hit.cacheStatus, 'native-marching-cubes-adapter-cache-hit');
  assert.equal(createdAdapters, 1);

  const blocked = await extractNativeMarchingCubesSurfaceForRenderFieldDescriptorRecord({
    device,
    descriptor: { ok: false, status: 'not-ready', reason: 'no scalar field' }
  }, ctx);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.status, 'native-marching-cubes-render-field-descriptor-blocked');

  const noRenderField = await buildSphResidentSurfaceDrawBridgeRecord({
    device,
    renderFieldExecution: null,
    renderBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
  }, ctx);
  assert.equal(noRenderField.status, 'resident-surface-draw-unavailable');

  const noDeviceExt = await refreshSphResidentSurfaceDrawFromExtensionRecord({
    extensionExecution: {},
    device: null,
    deviceResult: null
  }, ctx);
  assert.equal(noDeviceExt.status, 'resident-extension-surface-draw-unavailable');
  assert.equal(noDeviceExt.visibleRendererBridge, SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE);
});

test('sphSceneMlsMpmStageRunners fail-closed empty-state clears and artifact publication', async () => {
  let clearedSph = 0;
  let clearedMls = 0;
  let sphUpload = { id: 'old-sph' };
  let mlsUpload = { id: 'old-mls' };
  let prediction = { id: 'old-pred' };
  let p2g = { id: 'old-p2g' };
  let gridUpdate = { id: 'old-grid' };
  let g2p = { id: 'old-g2p' };
  const scene = { userData: {} };
  const renderer = { userData: {} };
  const ctx = {
    scene,
    renderer,
    mlsMpmResidentExecutionGeneration: 2,
    SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE: 'native-webgpu-surface-consumer',
    get sphGpuParticleState() { return null; },
    get mlsMpmGpuParticleState() { return null; },
    get mlsMpmMechanicsPrediction() { return prediction; },
    set mlsMpmMechanicsPrediction(v) { prediction = v; },
    set mlsMpmMechanicsPredictionSignature(_v) {},
    get mlsMpmP2gGridProjection() { return p2g; },
    set mlsMpmP2gGridProjection(v) { p2g = v; },
    set mlsMpmP2gGridProjectionSignature(_v) {},
    get mlsMpmGridUpdate() { return gridUpdate; },
    set mlsMpmGridUpdate(v) { gridUpdate = v; },
    set mlsMpmGridUpdateSignature(_v) {},
    get mlsMpmG2pReconstruction() { return g2p; },
    set mlsMpmG2pReconstruction(v) { g2p = v; },
    set mlsMpmG2pReconstructionSignature(_v) {},
    get mlsMpmResidentStep() { return null; },
    set mlsMpmResidentStep(_v) {},
    get mlsMpmResidentSteps() { return null; },
    set mlsMpmResidentSteps(_v) {},
    set mlsMpmResidentStepSignature(_v) {},
    set mlsMpmResidentStepsSignature(_v) {},
    get sphGpuParticleUpload() { return sphUpload; },
    set sphGpuParticleUpload(v) { sphUpload = v; },
    get mlsMpmGpuParticleUpload() { return mlsUpload; },
    set mlsMpmGpuParticleUpload(v) { mlsUpload = v; },
    get sphResidentSurfaceDraw() { return null; },
    get sphResidentSurfaceDrawRenderBridge() { return null; },
    get sphResidentRenderState() { return null; },
    get currentRenderDomainCounts() { return null; },
    get schroederPhaseVolumeAssignmentOverlayFeedback() { return null; },
    set schroederPhaseVolumeAssignmentOverlayFeedback(_v) {},
    clearSphGpuParticleUpload: () => { clearedSph += 1; sphUpload = null; },
    clearMlsMpmGpuParticleUpload: () => { clearedMls += 1; mlsUpload = null; },
    finiteNumberOrNull: (v) => (Number.isFinite(Number(v)) ? Number(v) : null),
    createSchroederPhaseVolumeAssignmentOverlayFeedbackCacheEntry: () => ({ ready: false, residentExecutionGeneration: 2 }),
    currentPressureInterfaceForceSolver: () => null,
    currentPressureInterfaceForceRowsBuffer: () => null,
    currentPressureInterfaceGridForceAdmission: () => null,
    mlsMpmResidentStepSignatureFor: () => 'sig-step-1',
    createResidentRenderSourceMetadata: () => ({ schema: 'render-src.v0', status: 'ready' }),
    summarizeSchroederPhaseVolumeDiagnosticStatus: () => ({ status: 'none' }),
    summarizeSchroederPhaseVolumeAssignmentOverlayFeedback: () => null,
    maybeRunWorkerOffscreenResidentStageChainAuto: () => {},
    tickPageNativeNuclearCherenkovForExecution: () => {}
  };

  assert.equal(await refreshSphGpuParticleBuffersRecord(ctx, {}), null);
  assert.equal(clearedSph, 1);
  assert.equal(await refreshMlsMpmGpuParticleBuffersRecord(ctx, {}), null);
  assert.equal(clearedMls, 1);
  assert.equal(await refreshMlsMpmMechanicsPredictionRecord(ctx, { particleState: null }), null);
  assert.equal(prediction, null);
  assert.equal(await refreshMlsMpmP2gGridProjectionRecord(ctx, { particleState: null }), null);
  assert.equal(p2g, null);
  assert.equal(await refreshMlsMpmGridUpdateRecord(ctx, { p2gGridProjection: null }), null);
  assert.equal(gridUpdate, null);
  assert.equal(await refreshMlsMpmG2pReconstructionRecord(ctx, { gridUpdate: null }), null);
  assert.equal(g2p, null);

  const stepArtifact = {
    schema: 'step.v0',
    status: 'resident-step-executed',
    gridUpdate: { status: 'grid-updated' },
    g2pReconstruction: { status: 'g2p-done' }
  };
  publishMlsMpmResidentStepArtifactsRecord(ctx, stepArtifact, 'sig-published');
  assert.equal(scene.userData.mlsMpmResidentStep, stepArtifact);
  assert.equal(stepArtifact.signature, 'sig-published');
  assert.equal(scene.userData.mlsMpmGridUpdate.status, 'grid-updated');
  assert.equal(scene.userData.mlsMpmG2pReconstruction.status, 'g2p-done');
});

test('sphSceneInterfaceAndOpticalRunners blocked uploads, force admission, and optical target application', async () => {
  let publishedPressure = null;
  const scene = { userData: {} };
  const ctx = {
    scene,
    preferWebGpuOpticalLookup: true,
    opticalGpuLookupGeneration: 1,
    get opticalGpuTable() { return null; },
    get opticalGpuLookup() { return { signature: 'sig-opt-1', execution: { signature: 'sig-opt-1', status: 'cached' } }; },
    set opticalGpuLookup(v) { scene.userData._lookup = v; },
    currentOpticalGpuDrawTargetSignature: () => 'no-optical-gpu-draw-targets',
    get sphResidentPressureInterfaceState() { return publishedPressure; },
    set sphResidentPressureInterfaceState(v) { publishedPressure = v; },
    get sphResidentRenderState() { return null; },
    get pressureInterfaceForceRowsUpload() { return null; },
    currentPressureInterfaceForceSolver: () => null,
    currentPressureInterfaceForceRowsBuffer: () => null,
    currentPressureInterfaceForceRowsUpload: () => null,
    currentPressureInterfaceGridForceAdmission: () => null,
    pressureInterfaceGridForceUploadAdmission: () => ({
      schema: 'admission.v0',
      status: 'blocked',
      approved: false,
      solverApproved: false,
      descriptorStatus: 'missing',
      sourceHotBufferKey: null
    }),
    pressureInterfaceGasCellFieldImportBuffer: () => null,
    destroyPressureInterfaceForceRowsUpload: () => {},
    publishPressureInterfaceForceRowsUpload: () => {},
    set pressureInterfaceForceRowsUpload(_v) {},
    set pressureInterfaceForceRowsUploadSignature(_v) {},
    pressureInterfaceForceRowsUploadApproved: () => false,
    pressureInterfaceRenderStateFields: (state) => ({ pressureStatus: state?.status ?? null }),
    Three: { LinearSRGBColorSpace: 'srgb-linear' },
    SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE: 'three-render-row-spheres',
    nowMs: () => 456,
    clamp: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
    renderAlphaFromOpticalResponse: () => 0.72,
    renderDepthWriteFromOpticalResponse: () => false,
    materialListOf: (obj) => (Array.isArray(obj) ? obj : (obj ? [obj] : [])),
    resolveSceneSurfaceMaterialRenderPolicy: () => ({ opacityFloor: 0.1 }),
    applySurfaceRenderOrdering: () => ({ renderOrder: 3 }),
    stabilizeSurfaceMeshMaterialForRenderer: () => {},
    stabilizeRenderRowSphereBridgeMaterial: () => {},
    rendererBackendName: () => 'webgpu',
    pressureInterfaceForceSolverAllowsGridApplication: () => false,
    pressureInterfaceGridForceAdmissionAllowsApplication: () => ({ approved: false })
  };

  const staleLookup = await refreshOpticalGpuLookupRecord(ctx, { publicationGuard: () => false });
  assert.equal(staleLookup.execution.status, 'optical-gpu-lookup-refresh-stale');
  assert.equal(staleLookup.execution.stale, true);
  const cachedLookup = await refreshOpticalGpuLookupRecord(ctx, {});
  assert.equal(cachedLookup.signature, 'sig-opt-1');

  const blockedUpload = blockedPressureInterfaceForceRowsUploadRecord(ctx, {
    pressureInterfaceForceSolver: { status: 'blocked', schema: 'solver.v0' },
    signature: 'sig-p',
    forceRowCount: 4
  });
  assert.equal(blockedUpload.status, 'blocked-pressure-interface-grid-force-admission-required');
  assert.equal(blockedUpload.forceRowCount, 4);

  const blockedSolver = { status: 'blocked' };
  const admission = admitPressureInterfaceForceSolverForGridUploadRecord(ctx, {
    pressureInterfaceForceSolver: blockedSolver,
    pressureInterfaceGridForceAdmission: { status: 'denied' }
  });
  assert.equal(admission, blockedSolver);

  const published = publishSphResidentPressureInterfaceStateRecord(ctx, {
    status: 'pressure-ready'
  });
  assert.equal(published.status, 'pressure-ready');
  assert.equal(scene.userData.sphResidentPressureInterfaceState, published);

  assert.equal(borrowPressureInterfaceForceRowsForStageRecord(ctx, { consumerStage: 'gridUpdate' }), null);

  const targetMesh = {
    material: {
      color: { setRGB() {} },
      emissive: { setRGB() {} },
      opacity: 1,
      transparent: false,
      roughness: 0.5,
      metalness: 0,
      userData: {},
      needsUpdate: false
    },
    userData: {}
  };
  applyOpticalGpuRowToDrawTargetRecord(ctx, targetMesh, {
    baseColorLinear: [0.3, 0.5, 0.7],
    emissiveLinear: [0.1, 0.0, 0.0],
    emissiveIntensity: 0.2,
    alpha: 0.72,
    roughness: 0.35,
    metalness: 0.1
  }, { material: 'water', phase: 'liquid' });
  assert.equal(targetMesh.material.transparent, true);
  assert.equal(targetMesh.material.opacity, 0.72);
});

test('sphSceneCandidateCommitAndScheduler submit fence tracking, validation scheduler, device-loss guard, and overlay fail-closed', async () => {
  let submitFence = null;
  let submitFenceSerial = 0;
  let validationScheduler = null;
  const lostWatchSet = new WeakSet();
  const knownLostSet = new WeakSet();
  const scene = { userData: {} };
  const ctx = {
    scene,
    renderer: { userData: {} },
    get residentSurfaceDrawSubmitFence() { return submitFence; },
    set residentSurfaceDrawSubmitFence(v) { submitFence = v; },
    get residentSurfaceDrawSubmitFenceSerial() { return submitFenceSerial; },
    set residentSurfaceDrawSubmitFenceSerial(v) { submitFenceSerial = v; },
    get sphNativeSurfaceCandidateValidationScheduler() { return validationScheduler; },
    set sphNativeSurfaceCandidateValidationScheduler(v) { validationScheduler = v; },
    get sphResidentSurfaceDrawRenderBridge() { return null; },
    get sphResidentAdditionalNativeSurfaceTranslations() { return []; },
    set sphResidentAdditionalNativeSurfaceTranslations(_v) {},
    get sphResidentAdditionalNativeSurfaceTranslationBridge() { return null; },
    set sphResidentAdditionalNativeSurfaceTranslationBridge(_v) {},
    set sphResidentAdditionalNativeSurfaceAttachedGeneration(_v) {},
    get currentNuclearCherenkovSources() { return null; },
    nativeWebGpuDeviceLostWatchSet: lostWatchSet,
    nativeWebGpuKnownLostDeviceSet: knownLostSet,
    schroederNativeSurfaceTranslationAdmissionRecords: new WeakMap(),
    SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE: 'webgpu-render-row-points',
    SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_STATUS: 'webgpu-render-row-points-ready',
    SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE: 'webgpu-render-row-spheres',
    SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_STATUS: 'webgpu-render-row-spheres-ready',
    nowMs: () => 999,
    publishResidentSurfaceDrawSubmitFence: (status, extra = {}) => {
      const record = { status, ...extra };
      scene.userData.submitFence = record;
      return record;
    },
    flushSphNativeWebGpuSurfaceDeferredResourceReleases: () => {},
    publishSphNativeSurfaceCandidateValidationSchedulerState: () => {},
    resolveSceneResidentSurfaceDrawOverlayPolicy: () => ({ mode: 'none', status: 'ok' }),
    validateUlgWebGpuMarchingCubesSurfaceSuccessorLineage: () => false
  };

  let resolveDone;
  const device = {
    queue: {
      onSubmittedWorkDone: () => new Promise((resolve) => { resolveDone = resolve; })
    },
    lost: new Promise(() => {})
  };
  watchSphWebGpuDeviceLossRecord(ctx, device);
  assert.equal(lostWatchSet.has(device), true);

  const bridge = { device, rendererBridge: 'webgpu-three-surface-buffer' };
  const trackedFence = trackResidentSurfaceDrawSubmitFenceRecord(ctx, bridge, { reason: 'unit-test' });
  assert.ok(trackedFence instanceof Promise);
  assert.equal(bridge.lastSubmitFenceSerial, 1);
  assert.equal(bridge.lastSubmitFenceStatus, 'pending');
  resolveDone();
  const awaited = await awaitResidentSurfaceDrawSubmitFenceRecord(ctx);
  assert.equal(bridge.lastSubmitFenceStatus, 'resolved');
  assert.equal(awaited.status, 'resident-surface-draw-submit-fence-awaited');

  const scheduler = ensureSphNativeSurfaceCandidateValidationSchedulerRecord(ctx);
  assert.equal(typeof scheduler.enqueue, 'function');
  assert.equal(validationScheduler, scheduler);

  const overlayBridge = createSphResidentRenderRowsWebGpuOverlayBridgeRecord(ctx, {
    device: null,
    renderRowsExecution: null
  });
  assert.equal(overlayBridge.status, 'webgpu-render-row-overlay-unavailable');

  assert.equal(tickPageNativeNuclearCherenkovForExecutionRecord(ctx, null, null, 0), null);

  assert.throws(
    () => admitSchroederNativeSurfaceTranslationRecord(ctx, {
      device,
      translation: {},
      sourceFamily: { id: 'fam-1' },
      descriptor: {}
    }),
    /lineage admission/
  );

  assert.throws(
    () => publishStagedAdditionalNativeSurfaceDrawsRecord(ctx, null, null),
    /complete staged additional native surface composite is required/
  );
});

test('sphSceneWorkerOffscreenContinuationRunners timing/lane-state factories, stage payload, and generation advancement', () => {
  const timing = createWorkerLanePageTimingRecord(42);
  assert.equal(timing.scheduleFunctionEnteredAtMs, 42);
  assert.equal(timing.laneExecutionReturnedAtMs, null);

  const laneState = createFreshWorkerSchroederLaneStateRecord({
    laneId: 'lane-42',
    dynamicReactionRoutingAllowed: true,
    particleGasLedgerActionableLatch: true,
    sceneIncarnation: 3,
    bridgeLifecycleGeneration: 1,
    configurationSignature: 'cfg-1'
  });
  assert.equal(laneState.laneId, 'lane-42');
  assert.equal(laneState.stateKey, 'lane-42:state');
  assert.equal(laneState.dynamicReactionRoutingAllowed, true);
  assert.equal(laneState.dynamicReactionActivation.state, 'dormant');
  assert.equal(Object.isFrozen(laneState.dynamicReactionActivation), true);

  let gen = 5;
  let cleared = 0;
  const scene = { userData: {} };
  const renderer = { userData: {} };
  const ctx = {
    scene,
    renderer,
    dims: [0.2, 0.2, 0.2],
    get mlsMpmResidentExecutionGeneration() { return gen; },
    set mlsMpmResidentExecutionGeneration(v) { gen = v; },
    get mlsMpmResidentExecutionGenerationHandoffSerial() { return 0; },
    set mlsMpmResidentExecutionGenerationHandoffSerial(_v) {},
    get mlsMpmResidentExecutionGenerationHandoffPromise() { return null; },
    set mlsMpmResidentExecutionGenerationHandoffPromise(_v) {},
    get sphGpuParticleState() { return { particleCount: 4 }; },
    get mlsMpmGpuParticleState() { return { particleCount: 4 }; },
    get sphReactionTable() { return null; },
    get workerOffscreenPresentationBridge() { return null; },
    get sceneRenderOwnershipPolicy() { return { mode: 'main-thread' }; },
    get schroederPhaseVolumeAssignmentOverlayFeedback() { return null; },
    set schroederPhaseVolumeAssignmentOverlayFeedback(_v) {},
    get sphNativeNuclearSeedResetPending() { return false; },
    set sphNativeNuclearSeedResetPending(_v) {},
    get sphResidentRenderState() { return null; },
    get mlsMpmResidentStep() { return null; },
    get mlsMpmResidentSteps() { return null; },
    set mlsMpmResidentStep(_v) {},
    set mlsMpmResidentSteps(_v) {},
    set mlsMpmResidentStepSignature(_v) {},
    set mlsMpmResidentStepsSignature(_v) {},
    set pendingMlsMpmResidentStep(_v) {},
    set pendingMlsMpmResidentSteps(_v) {},
    set mlsMpmP2gGridProjection(_v) {},
    set mlsMpmP2gGridProjectionSignature(_v) {},
    set mlsMpmGridUpdate(_v) {},
    set mlsMpmGridUpdateSignature(_v) {},
    set mlsMpmG2pReconstruction(_v) {},
    set mlsMpmG2pReconstructionSignature(_v) {},
    set schroederParticleStorageAdoptionGuardState(_v) {},
    residentExecutionCleanupClaimRecords: new WeakMap(),
    residentGpuArtifactRetirementBarrier: {
      retire: ({ cleanup }) => {
        cleanup?.();
        return { retired: true };
      }
    },
    activeSchroederRenderProxyRetainedBufferLeases: new Set(),
    pendingSchroederSuccessorRetirementCleanups: new Set(),
    mlsMpmResidentPublicationRequestGate: { invalidate() {} },
    sphNativeNuclearDevices: new Set(),
    TERMINAL_WORKER_PRESENTATION_FAILURE_RE: /terminal|failed/,
    isMainThreadResidentSurfaceDrawBridgeMode: () => false,
    applySphPresentationCanvasOwnership: () => ({ owner: 'main' }),
    publishWorkerOffscreenRenderRowsStatus: () => {},
    publishWorkerOffscreenResidentStageStatus: () => {},
    wakeWorkerOffscreenStatusWaiters: () => {},
    workerOffscreenResidentStageStatusWaiters: new Set(),
    workerOffscreenRenderRowsStatusWaiters: new Set(),
    pressureInterfaceGasCellFieldImportBuffer: () => null,
    workerOffscreenRetainedStageOutputRenderRequest: () => null,
    destroyCapturedMlsMpmResidentExecutionArtifacts: () => { cleared += 1; },
    nowMs: () => 777,
    clearMlsMpmResidentExecutionArtifacts: () => {},
    clearSphGpuParticleUpload: () => {},
    clearMlsMpmGpuParticleUpload: () => {},
    clearSphThermalResponseGraphUpload: () => {},
    clearMlsMpmMechanicsMaterialPhaseUpload: () => {},
    settleSupersededMlsMpmResidentExecutions: () => null,
    schroederSpatialSuccessorSourceFamiliesFromResidentExecution: () => [],
    retireSchroederSpatialSuccessorSourceFamilyAfterLeases: () => {},
    destroyMlsMpmResidentStepBuffers: () => {},
    destroyMlsMpmResidentStepsBuffers: () => {}
  };

  const nextGen = advanceMlsMpmResidentExecutionGenerationRecord(ctx, 'unit-reset');
  assert.equal(nextGen, 6);
  assert.equal(scene.userData.mlsMpmResidentExecutionGeneration, 6);
  assert.equal(scene.userData.mlsMpmResidentExecutionInvalidation.reason, 'unit-reset');

  clearMlsMpmResidentExecutionArtifactsRecord(ctx, { reason: 'unit-clear' });
  assert.equal(cleared, 1);

  const stagePayload = workerOffscreenMechanicsStagePayloadRecord(ctx, {
    stageId: 'p2g',
    laneId: 'lane-1',
    stateKey: 'state-1',
    timeoutMs: 1000,
    taskIdPrefix: 'unit'
  });
  assert.equal(stagePayload.stage.id, 'p2g');
  assert.equal(stagePayload.lease.laneId, 'lane-1');

  const presStatus = publishWorkerOffscreenPresentationStatusRecord(ctx, {
    status: 'worker-presentation-ready'
  });
  assert.equal(presStatus.status, 'worker-presentation-ready');
});

test('sphSceneWorkerLaneScheduleRunner fails closed when worker bridge is unavailable', async () => {
  const ctx = {
    nowMs: () => 100,
    workerOffscreenPresentationBridge: null,
    terminalWorkerOffscreenBridgeFailure: () => null,
    workerLaneFallbackError: (code, reason) => {
      const err = new Error(`${code}: ${reason}`);
      err.code = code;
      return err;
    }
  };
  await assert.rejects(
    () => runWorkerLaneSchroederResidentScheduleRecord(ctx, { stepCount: 2 }),
    /worker-lane-bridge-unavailable/
  );
});

test('sphSceneSurfaceBatchAndStateRunners lighting, background color, renderer init, and surface state builders', () => {
  let bgHex = '#112233';
  let lightingMode = 'studio';
  let lightingProfile = null;
  let rendererInitStatus = 'initializing';
  let workCount = 0;
  let lastRefreshBurst = null;
  let surfaceStateRef = null;
  const scene = { userData: {}, background: null };
  const renderer = {
    userData: {},
    toneMappingExposure: 1.0,
    isWebGPURenderer: false,
    domElement: { style: {} },
    setClearColor() {}
  };
  const container = { style: {} };
  const ctx = {
    scene,
    renderer,
    container,
    dims: [0.2, 0.2, 0.2],
    Three: {
      Color: class MockColor {
        constructor(hex) {
          this.hex = hex;
        }
      }
    },
    get sceneBackgroundColorHex() { return bgHex; },
    set sceneBackgroundColorHex(v) { bgHex = v; },
    get sceneBackgroundImageUrl() { return null; },
    get sceneLightingMode() { return lightingMode; },
    set sceneLightingMode(v) { lightingMode = v; },
    get sceneLightingProfile() { return lightingProfile; },
    set sceneLightingProfile(v) { lightingProfile = v; },
    get rendererInitStatus() { return rendererInitStatus; },
    set rendererInitStatus(v) { rendererInitStatus = v; },
    requestedRendererBackend: 'webgpu',
    rendererReady: true,
    rendererInitError: null,
    configuredWorkerOffscreenPresentation: false,
    configuredRetainedGpuBufferHandoff: false,
    enableThreeWebGpuResidentDevice: true,
    threeWebGpuRendererRequiredLimits: null,
    get currentRenderDomainCounts() { return null; },
    get residentGpuWorkInFlightCount() { return workCount; },
    set residentGpuWorkInFlightCount(v) { workCount = v; },
    set nativeSurfaceStateDirty(_v) {},
    get sphResidentRenderSurfaceState() { return surfaceStateRef; },
    set sphResidentRenderSurfaceState(v) { surfaceStateRef = v; },
    get sphResidentSurfaceDrawRenderBridge() { return null; },
    get sphResidentSurfaceDraw() { return null; },
    get workerOffscreenPresentationBridge() { return null; },
    get sceneRenderOwnershipPolicy() { return null; },
    ambientLight: { intensity: 1 },
    hemisphereLight: { intensity: 1 },
    key: { intensity: 1 },
    fill: { intensity: 1 },
    box: { material: { opacity: 1 } },
    gridMaterials: [{ opacity: 1 }],
    SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT: 'no-full-readback',
    normalizeSphSceneBackgroundColorHex: (v) => String(v || '#000000').toLowerCase(),
    normalizeSphSceneLightingMode: (v) => String(v || 'studio'),
    resolveSphSceneLightingProfile: () => ({
      ambientIntensity: 0.9,
      hemisphereIntensity: 0.45,
      keyIntensity: 1.4,
      fillIntensity: 0.6,
      environmentIntensity: 0.8,
      nativeAmbientSuppression: 0,
      nativeDirectSuppression: 0,
      nativeEnvironmentSuppression: 0,
      containerWireOpacity: 0.35,
      containerGridOpacity: 0.25,
      nativeContainerWireOpacity: 0.35
    }),
    invalidateSphNativeWebGpuSurfaceFrame: () => {},
    forceViewportRefreshBurst: (opts) => { lastRefreshBurst = opts; },
    resolveThreeWebGpuRendererOwnedResidentDevicePolicy: () => ({ status: 'ok' }),
    currentWorkerOffscreenPresentationStatus: () => null,
    currentWorkerOffscreenRenderRowsStatus: () => null,
    currentWorkerOffscreenRetainedGpuBufferHandoffStatus: () => null,
    currentWorkerOffscreenResidentStageStatus: () => null,
    resolveResidentExtensionSurfaceRendererCapability: () => ({ supported: true }),
    resolveSceneSurfaceMaterialRenderPolicy: () => ({}),
    residentGpuArtifactRetirementBarrier: { acquire: () => () => {} },
    publishResidentGpuWorkInFlight: () => {},
    createRenderFieldSurfaceTableForBatches: (batches) => ({
      surfaceCount: batches.length,
      totalFieldCells: batches.length * 8
    }),
    residentSurfaceBatchIdentitySignature: () => 'sig-id',
    residentSurfaceBatchOpticalSignature: () => 'sig-opt',
    rendererBackendName: () => 'webgpu',
    nowMs: () => 555
  };

  const colorResult = setBackgroundColorRecord(ctx, '#ABCDEF');
  assert.equal(colorResult.status, 'scene-background-color-applied');
  assert.equal(colorResult.color, '#abcdef');
  assert.equal(bgHex, '#abcdef');
  assert.equal(lastRefreshBurst?.reason, 'background-color:background-color-control');

  const lightResult = setLightingModeRecord(ctx, 'bright');
  assert.equal(lightResult.status, 'scene-lighting-mode-applied');
  assert.equal(lightResult.mode, 'bright');
  assert.equal(ctx.key.intensity, 1.4);

  const initRec = publishRendererInitStatusRecord(ctx, 'ready');
  assert.equal(initRec.status, 'ready');
  assert.equal(scene.userData.sphRendererInit.status, 'ready');

  const releaseWork = beginResidentGpuWorkRecord(ctx);
  assert.equal(workCount, 1);
  releaseWork();
  releaseWork();
  assert.equal(workCount, 0);

  const skipped = captureSkippedResidentRenderSurfaceStateRecord(ctx, {
    status: 'resident-render-surface-batches-skipped-direct-gpu-render',
    reason: 'direct-gpu'
  });
  assert.equal(skipped.status, 'resident-render-surface-batches-skipped-direct-gpu-render');

  const surfaceState = createResidentRenderSurfaceStateRecord(ctx, {
    fieldBatches: [{ material: 'water', phase: 'liquid', count: 8 }],
    materialProperties: { water: {} }
  });
  assert.equal(surfaceState.surfaceCount, 1);
  assert.equal(surfaceState.surfaceTableTotalFieldCells, 8);
});

test('ulgMechanicsWorkerTransportAndSnapshotHelpers phase plans, transport graph, cloneable boundary, and snapshot capture', async () => {
  const v2Plan = {
    schema: ULG_SPH_PHASE_CARRIER_PLAN_V2_SCHEMA,
    status: 'phase-lane-capacity-ready',
    lineageCapacity: 16,
    primaryCapacity: 16,
    phaseLaneCount: 4,
    phaseLaneStride: 16,
    companionStart: 16,
    companionCapacity: 48,
    particleCapacity: 64,
    stableLaneAddress: 'phaseLane*phaseLaneStride+lineageIndex',
    phaseCompanionLanesRequired: true
  };
  const clonedV2 = clonePhaseCarrierPlanForParticleCount(v2Plan, 64);
  assert.equal(phaseCarrierPlansEqual(v2Plan, clonedV2), true);
  assert.throws(() => clonePhaseCarrierPlanForParticleCount(v2Plan, 32), RangeError);

  const v1Plan = {
    schema: ULG_SPH_PHASE_CARRIER_PLAN_V1_SCHEMA,
    status: 'phase-companion-capacity-ready',
    primaryCapacity: 8,
    companionStart: 8,
    companionCapacity: 8,
    particleCapacity: 16
  };
  assert.equal(clonePhaseCarrierPlanForParticleCount(v1Plan, 16).particleCapacity, 16);

  const frozen = cloneAndDeepFreezeWorkerScheduleValue({ nested: { a: [1, 2] } });
  assert.equal(Object.isFrozen(frozen), true);
  assert.equal(Object.isFrozen(frozen.nested), true);

  assert.equal(laneKeyFor({ lease: { laneId: 'L1', stateKey: 'S1' } }), 'L1|S1');
  assert.equal(isGasPressureBufferRef('resident-gas-pressure-cells-buffer'), true);
  assert.equal(isGasPressureBufferRef('sph-state-buffer'), false);

  const graph = exactGasPressureTransportGraphRecords({
    retainedGasCellFieldSource: { gasPressureCellsBuffer: {} }
  });
  const rawIssue = exactGasPressureTransportRawAliasIssue(graph);
  assert.equal(rawIssue?.kind, 'raw-alias');
  assert.equal(rawIssue?.key, 'gasPressureCellsBuffer');

  const fakeBuf = { mapAsync: async () => {}, destroy() {} };
  const owned = new Set();
  collectLaneOwnedGpuBuffers({ a: fakeBuf, b: [fakeBuf] }, owned);
  assert.equal(owned.size, 1);

  const laneRec = {
    key: 'L1|S1',
    nextBufferOrdinal: 1,
    retainedBuffers: new Map(),
    scheduleRetainedBufferRefBySlot: new Map()
  };
  const clonedVal = cloneableValueRecord({ buf: fakeBuf, fn: () => 1, ok: 7 }, laneRec, 'g2p');
  assert.equal(clonedVal.ok, 7);
  assert.equal(clonedVal.fn, null);
  assert.equal(clonedVal.buf.schema, 'peercompute.ulg.worker-retained-buffer-ref.v0');

  const rows = cloneFloat32Rows([1, 2, 3, 4], 3);
  assert.deepEqual([...rows], [1, 2, 3]);

  const budget = workerStageCopyBudget({
    result: { stateBufferByteLength: 256, readbackMode: 'no-full-readback' }
  });
  assert.equal(budget.retainedBytes, 256);
  assert.equal(budget.readbackBytes, 0);

  assert.deepEqual(
    retainedRefsForStageResult('g2p', { stateBufferByteLength: 64, mechanicsBufferByteLength: 64 }),
    ['sph-state-buffer', 'mls-mpm-mechanics-buffer']
  );

  const blockedCap = await captureUlgMechanicsResidentStageWorkerCompactSnapshotExportSources({
    record: null,
    laneId: 'L1',
    stateKey: 'S1'
  });
  assert.equal(blockedCap.status, 'worker-retained-compact-snapshot-export-sources-blocked');
  assert.equal(
    compactSnapshotExportSourcesBlocked({ reason: 'test' }).exportOwnedSourceReady,
    false
  );
});

test('ulgMechanicsWorkerGasAndRetentionHelpers thermo retention, continuation, stress submissions, and quarantine', () => {
  assert.equal(stageUsesSphThermo('p2g'), true);
  assert.equal(stageUsesSphThermo('gridUpdate'), false);

  const data = {
    pressureInterfaceGasCellFieldImport: { x: 1 },
    gasCellFieldImport: { x: 1 },
    pressureInterfaceGasCellFieldAdmission: { x: 1 }
  };
  quarantineWorkerRetainedGasCellFieldImport(data);
  assert.equal(data.pressureInterfaceGasCellFieldImport, null);

  const record = {
    stageResults: {
      thermalPhase: { thermoBuffer: { id: 'tb' } },
      gasCellEosProducer: {
        gasCellField: { localPressureGradientReady: true, cells: [{ p: 101325 }] }
      }
    }
  };
  assert.equal(retainedThermalOutput(record).thermoBuffer.id, 'tb');
  const summary = pressureSummaryWithGasCellEosProducer(record, null);
  assert.equal(summary.gasCellField.localPressureGradientReady, true);

  const thermoMissing = ensureWorkerRetainedThermoBuffer({
    data: {},
    record: {},
    workerDeviceResult: null
  });
  assert.equal(thermoMissing.status, 'blocked-worker-retained-thermo-input-missing');

  const appliedThermo = applyWorkerRetainedThermoInput({
    stageId: 'p2g',
    data: { preferWebGpu: true },
    record: { retainedThermoBuffer: { id: 'retained-tb' }, retainedThermoBufferByteLength: 128 },
    workerDeviceResult: null
  });
  assert.equal(appliedThermo.applied, true);

  const blockedCont = applyWorkerRetainedContinuationInput({
    stageId: 'p2g',
    data: { useWorkerRetainedG2pInput: true },
    record: { stageResults: {} },
    workerDeviceResult: null
  });
  assert.equal(blockedCont.status, 'blocked-worker-retained-g2p-input-missing');

  const compactStress = compactWorkerPhaseVolumeSurfaceStressSubmission({
    phaseVolumeSurfaceStressSubmission: {
      schema: 'peercompute.ulg.schroeder-phase-volume-surface-stress-submission.v2',
      status: 'eighteen-pass-central-bond-surface-stress-submitted-unverified',
      requested: true,
      submitted: true,
      dispatchCount: 18,
      entryPoints: ['a']
    }
  });
  assert.equal(compactStress.dispatchCount, 18);
  assert.equal(exactWorkerPhaseVolumeSurfaceStressSubmission(compactStress, { selectedLevel: 0 }), false);

  const prodHistory = compactWorkerResidentProductHistoryEvidence({
    residentProductMass: { productEventBufferRetained: true, productEventRowCount: 5 }
  });
  assert.equal(prodHistory.productEventRowCount, 5);
});

test('ulgMechanicsWorkerScheduleValidationAndQuarantine lineage, phase plans, ownership transfer, and chain batch state', () => {
  const err = workerResidentScheduleError('test-failure', 'detail', { scheduleId: 'sched-1' });
  assert.equal(err.code, 'ERR_ULG_WORKER_RESIDENT_SCHEDULE_TEST_FAILURE');
  assert.equal(err.residentScheduleError.scheduleId, 'sched-1');

  const identity = Object.fromEntries(
    SCHROEDER_EPOCH_IDENTITY_WORD_FIELDS.map((field) => [field, field === 'storageGeneration' ? 1 : 2])
  );
  const parsed = exactWorkerScheduleLineageIdentity(identity);
  assert.deepEqual(parsed, identity);

  const terminal = expectedWorkerTier0TerminalLineage(parsed, 4);
  assert.equal(terminal.storageGeneration, 2);
  assert.equal(terminal.physicsTick, 6);
  assert.equal(terminal.positionEpoch, 3);

  assert.deepEqual(
    workerResidentScheduleRegressedIdentityWords({ physicsTick: 5, positionEpoch: 2 }, { physicsTick: 5, positionEpoch: 3 }),
    ['physicsTick']
  );

  const quiescentPlan = {
    schema: ULG_SPH_PHASE_CARRIER_PLAN_V2_SCHEMA,
    status: 'phase-lane-capacity-ready',
    lineageCapacity: 8,
    primaryCapacity: 8,
    phaseLaneCount: 1,
    phaseLaneStride: 8,
    companionStart: 8,
    companionCapacity: 0,
    particleCapacity: 8,
    phaseCompanionLanesRequired: false
  };
  assert.equal(workerTier0LawsQuiescentPhaseCarrierPlan(quiescentPlan), true);
  assert.equal(workerDispersedMediumOpticsFourLanePhaseCarrierPlan(quiescentPlan), false);
  assert.equal(
    workerScheduleRequiresPhaseCarrierOneToFourMaterialization({
      phaseCarrierPlan: quiescentPlan,
      scheduleLawActivation: {
        schema: 'peercompute.ulg.worker-schedule-law-activation-receipt.v1',
        activationAuthority: 'schedule-config-static-declaration-no-readback',
        thermal: true
      },
      canonicalRouteSelected: true,
      tier0ContinuationIdentityPresent: true
    }),
    true
  );

  const warmBuf = { id: 'warm' };
  const srcSph = {
    materialPropertyBankWarmInputBuffer: warmBuf,
    ownsMaterialPropertyBankWarmInputBuffer: true,
    materialPropertyBankParticleSizeBuffer: null
  };
  const dstSph = {
    materialPropertyBankWarmInputBuffer: warmBuf,
    ownsMaterialPropertyBankWarmInputBuffer: false,
    materialPropertyBankParticleSizeBuffer: null
  };
  const srcMls = { materialPropertyBankWarmInputBuffer: null, materialPropertyBankParticleSizeBuffer: null };
  const dstMls = { materialPropertyBankWarmInputBuffer: null, materialPropertyBankParticleSizeBuffer: null };
  const transfer = transferPhaseCarrierAuxiliaryBufferOwnership({
    sourceUploads: { sphParticleUpload: srcSph, mlsMpmParticleUpload: srcMls },
    terminalUploads: { sphParticleUpload: dstSph, mlsMpmParticleUpload: dstMls }
  });
  assert.equal(transfer.transferredOwnedBufferCount, 1);
  assert.equal(srcSph.ownsMaterialPropertyBankWarmInputBuffer, false);
  assert.equal(dstSph.ownsMaterialPropertyBankWarmInputBuffer, true);
  transfer.rollbackOwnershipTransfer();
  assert.equal(srcSph.ownsMaterialPropertyBankWarmInputBuffer, true);

  assert.equal(exactCloneSafeWorkerValueEquals(new Float32Array([1, 2]), new Float32Array([1, 2])), true);
  assert.equal(exactCloneSafeWorkerValueEquals(new Float32Array([1, 2]), new Float32Array([1, 3])), false);

  const laneRec = {};
  const poison = poisonWorkerResidentScheduleLane(laneRec, { reason: 'unit-poison', scheduleId: 's1' });
  assert.equal(poison.status, 'worker-resident-schedule-lane-poisoned');
  assert.equal(workerResidentScheduleLaneStateSnapshot(laneRec, { laneId: 'l1' }).laneId, 'l1');

  const chainStep = advanceWorkerScheduleChainBatchStepState({
    stepOrdinal: 1,
    stepCount: 4,
    residentStepSummary: {
      levelChainMechanicsEnabled: true,
      chainBatchAttemptedStepCount: 2,
      chainBatchStepCount: 2
    }
  });
  assert.equal(chainStep.valid, true);
  assert.equal(chainStep.completedStepCount, 2);
});

test('ulgMechanicsWorkerTerminalFenceAndRefluxHelpers drain checkpoints, terminal fences, reflux diagnostics, and churn observations', async () => {
  assert.ok(WORKER_TERMINAL_REFLUX_GROUP_BYTE_LENGTH > 0);

  assert.throws(
    () => requireWorkerResidentScheduleDeferredStageAdmission({}, {
      scheduleId: 's1',
      stepOrdinal: 1,
      stageId: 'schroederSpatialEpoch',
      laneId: 'l1',
      stateKey: 'k1'
    }),
    /schedule-private-stage-result-missing/
  );

  const checkpoint = await completeWorkerResidentScheduleQueueDrainCheckpoint({
    workerDevice: { queue: { onSubmittedWorkDone: async () => {} } },
    scheduleId: 's1',
    laneId: 'l1',
    stateKey: 'k1',
    completedStepCount: 16
  });
  assert.equal(checkpoint.fenceSatisfied, true);
  assert.equal(checkpoint.status, 'gpu-queue-drain-checkpoint-satisfied');

  const failedTerm = failedQueueDrainCheckpointTerminalFence(checkpoint, {
    scheduleId: 's1',
    laneId: 'l1',
    stateKey: 'k1',
    completedStepCount: 16
  });
  assert.equal(failedTerm.fenceSatisfied, false);
  assert.equal(failedTerm.terminalDerivedFromQueueDrainCheckpoint, true);

  const interruptedTrace = terminalCflIntervalRejectTrace({ statusCaptureSentinel: 0xffff_fffe });
  assert.equal(interruptedTrace.status, 'capture-interrupted-before-tag-publication');
  const diag = terminalRefluxReceiptDiagnostic({
    structuralValid: true,
    admitted: false,
    statusCaptureSentinel: 0xffff_fffe
  });
  assert.equal(diag.headerEvidenceRepurposed, true);

  const clonedGroup = cloneWorkerTerminalRefluxReceiptGroup({
    schema: 'group.v0',
    childCount: 1,
    children: [{ childOrdinal: 1 }]
  });
  assert.equal(clonedGroup.children.length, 1);

  const noReflux = await readWorkerResidentScheduleTerminalRefluxReceipt({
    required: false,
    scheduleId: 's1',
    laneId: 'l1',
    stateKey: 'k1',
    completedStepCount: 2
  });
  assert.equal(noReflux.allStepsAdmitted, true);

  const noChurn = await readWorkerResidentScheduleSpatialKeyChurnObservation({
    requested: false,
    scheduleId: 's1',
    laneId: 'l1',
    stateKey: 'k1',
    completedStepCount: 2,
    fineSubstepCount: 2
  });
  assert.equal(noChurn.ready, true);

  const termFence = await completeWorkerResidentScheduleTerminalFence({
    workerDevice: { queue: { onSubmittedWorkDone: async () => {} } },
    scheduleId: 's1',
    laneId: 'l1',
    stateKey: 'k1',
    completedStepCount: 2,
    workMayHaveBeenSubmitted: true
  });
  assert.equal(termFence.fenceSatisfied, true);
  assert.equal(termFence.authorityAdmissionReady, true);
});

test('sphMlsMpmProductHistoryArena identity, source counts, byte lengths, and exact layout resolution', () => {
  assert.equal(RESIDENT_PRODUCT_EVENT_COMPACTION_THRESHOLD_BYTES, 262144);
  const evBuf = { label: 'ev' };
  const ctrlBuf = { label: 'ctrl' };
  const handleA = {
    productEventBuffer: evBuf,
    productEventBufferByteLength: 256,
    productEventRowCount: 4,
    productEventControlBuffer: ctrlBuf
  };
  const handleB = { ...handleA };
  assert.equal(isSameResidentProductMass(handleA, handleB), true);
  assert.equal(isSameResidentProductMass(handleA, null), false);
  assert.deepEqual(residentProductMassSourceRowCounts(handleA), [4]);
  assert.deepEqual(residentProductMassSourceByteLengths(handleA), [256]);
  assert.equal(resolveResidentProductExactHistoryLayout(null), null);
  assert.equal(describeResidentProductHistoryArenaIdentity(handleA), null);
});

test('sphMlsMpmProductHistoryMerge fail-closed reads, publication resolution, and merge guard', async () => {
  assert.throws(
    () => acquireResidentProductHistoryRead(null, { device: null }),
    /original counted and borrowable owner/
  );
  assert.throws(
    () => acquireResidentProductExactHistoryRead(null, { device: null }),
    /Exact history consumption requires its original owner/
  );
  assert.throws(
    () => resolveResidentProductG2pHistoryPublication(null, { device: null }),
    /original G2P producer and arena owner/
  );
  assert.throws(
    () => resolveResidentProductMassMergeSourceCapture(null, null),
    /Unknown exact product-history merge capture/
  );
  const merged = await mergeResidentProductMassBuffersWebGpu({
    device: null,
    previousResidentProductMass: null,
    nextResidentProductMass: null
  });
  assert.equal(merged, null);
});

test('sphMlsMpmOpticsAndContinuation remap error, ownership transfer rollback, and continuation liveness', () => {
  assert.equal(SPH_DISPERSED_MEDIUM_OPTICS_ROW_STRIDE_FLOATS, 8);
  const remapErr = sphDispersedMediumOpticsRemapRequiredError('remap-required-test');
  assert.equal(remapErr.code, SPH_DISPERSED_MEDIUM_OPTICS_REMAP_REQUIRED_ERROR_CODE);
  assert.equal(isFreshSphDispersedMediumOpticsReplacementPending({}), false);
  const opticsCtx = {
    ULG_SPH_REACTION_PLACEMENT_CONTINUATION_ADOPTION_SCHEMA: 'peercompute.ulg.sph-reaction-placement-continuation-adoption.v0',
    reactionPlacementContinuationAdoptionRecords: new WeakMap()
  };
  assert.equal(isSphReactionPlacementContinuationAdoptionRecord(opticsCtx, null), false);
  assert.throws(
    () => sphReactionPlacementContinuationAdoptionLivenessRecord(opticsCtx, null),
    /unknown or structurally copied placement continuation adoption/
  );

  const warmBuf = { label: 'warm' };
  const baseAux = {
    materialPropertyBankWarmInputBuffer: null,
    materialPropertyBankWarmInputRowCount: 0,
    ownsMaterialPropertyBankWarmInputBuffer: false,
    materialPropertyBankParticleSizeBuffer: null,
    materialPropertyBankParticleSizeRowCount: 0,
    ownsMaterialPropertyBankParticleSizeBuffer: false
  };
  const sourceSphUpload = {
    ...baseAux,
    materialPropertyBankWarmInputBuffer: warmBuf,
    materialPropertyBankWarmInputRowCount: 4,
    ownsMaterialPropertyBankWarmInputBuffer: true
  };
  const targetSphUpload = {
    ...baseAux,
    materialPropertyBankWarmInputBuffer: warmBuf,
    materialPropertyBankWarmInputRowCount: 4,
    ownsMaterialPropertyBankWarmInputBuffer: false
  };
  const sourceMlsMpmUpload = { ...baseAux };
  const targetMlsMpmUpload = { ...baseAux };
  const transfer = transferMaterialPropertyBankAuxiliaryOwnership({
    sourceSphUpload,
    sourceMlsMpmUpload,
    targetSphUpload,
    targetMlsMpmUpload
  });
  assert.equal(transfer.transferredOwnedBufferCount, 1);
  assert.equal(sourceSphUpload.ownsMaterialPropertyBankWarmInputBuffer, false);
  assert.equal(targetSphUpload.ownsMaterialPropertyBankWarmInputBuffer, true);
  transfer.rollback();
  assert.equal(sourceSphUpload.ownsMaterialPropertyBankWarmInputBuffer, true);
  assert.equal(targetSphUpload.ownsMaterialPropertyBankWarmInputBuffer, false);
});

test('sphMlsMpmFusedSpatialAndParams packs P2G params and resolves Schroeder level view and filter metadata', () => {
  const ctx = {
    finiteNumber: (v, fallback = 0) => (Number.isFinite(Number(v)) ? Number(v) : fallback),
    FUSED_P2G_PARAMS_BYTES: 160,
    FUSED_ACTIVE_SOURCE_V2_P2G_PARAMS_BYTES: 208
  };
  const gridSpec = {
    gridNodeCount: 512,
    gridDims: [8, 8, 8],
    shift: 3,
    gridSpacingM: 0.05,
    invGridSpacingM: 20,
    originM: [0, 0, 0]
  };
  const buf = createFusedP2gParamsArrayRecord(ctx, gridSpec, 64, 0.001, 1);
  assert.equal(buf.byteLength, 160);
  const dv = new DataView(buf);
  assert.equal(dv.getUint32(0, true), 64);
  assert.equal(dv.getUint32(4, true), 512);
  assert.equal(dv.getUint32(8, true), 8);

  const levelView = resolveFusedSchroederMechanicsLevelView(
    { mechanicsLevelViews: [{ selectedLevel: 0, mechanicsView: { id: 'mv0' } }] },
    0
  );
  assert.equal(levelView.mechanicsViewPublished, true);
  assert.equal(levelView.mechanicsView.id, 'mv0');
  assert.equal(levelView.mechanicsLevelViewCount, 1);
  const filterMeta = fusedSchroederActiveNodeFilterMetadata(null);
  assert.equal(filterMeta.enabled, false);
});

test('sphMlsMpmStepDiagnosticsAndAdoption validates packed inputs, stage status, backend, and retained buffers', () => {
  assert.throws(
    () => assertPackedInputs({ sphParticleState: null, mlsMpmParticleState: null }),
    /packed/i
  );
  assert.equal(stageStatus({ status: 'completed' }), 'completed');
  assert.equal(stageStatus(null), 'missing');
  assert.equal(executionBackend([{ backend: 'webgpu' }, { backend: 'webgpu' }]), 'webgpu');
  assert.equal(hasRetainedStageBuffers({}), false);
  const matBufs = retainedSchroederParticleStorageMaterializationBuffers(null);
  assert.equal(matBufs.source, null);
  assert.equal(matBufs.stateBufferByteLength, 0);
  assert.equal(matBufs.identityRequired, false);
});

test('sphMlsMpmMechanicsStageTasks constructs resident step and P2G/GridUpdate/G2P stage task contracts', () => {
  const ctx = {
    NO_FULL_READBACK_MODE: 'no-full-readback',
    FULL_READBACK_MODE: 'full-readback',
    SAME_DEVICE_QUEUE_ORDERING_FENCE_POLICY: 'same-device-queue-ordering',
    ULG_MLS_MPM_RESIDENT_COMPUTE_TASK_SCHEMA: 'peercompute.ulg.mls-mpm-resident-compute-task.v0',
    ULG_MLS_MPM_MECHANICS_P2G_STAGE_TASK_SCHEMA: 'peercompute.ulg.mls-mpm-mechanics-p2g-stage-task.v0',
    ULG_MLS_MPM_MECHANICS_GRID_UPDATE_STAGE_TASK_SCHEMA: 'peercompute.ulg.mls-mpm-mechanics-grid-update-stage-task.v0',
    ULG_MLS_MPM_MECHANICS_G2P_STAGE_TASK_SCHEMA: 'peercompute.ulg.mls-mpm-mechanics-g2p-stage-task.v0',
    EXACT_GAS_PRESSURE_MECHANICS_P2G_READ_FAMILIES: [],
    P2G_STAGE_ID: 'p2g',
    GRID_UPDATE_STAGE_ID: 'gridUpdate',
    G2P_STAGE_ID: 'g2p',
    finiteNumber: (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d),
    uniqueNonEmptyStrings: (arr) => [...new Set((arr || []).filter((x) => typeof x === 'string' && x.length > 0))],
    normalizeReadbackMode: (m) => m || 'no-full-readback',
    normalizeMlsMpmResidentCompactSummaryMode: (m) => m || 'none',
    normalizeMlsMpmResidentCompactSummaryScope: (s) => s || 'all',
    normalizeSphImplicitPressureOptions: (o) => o || null,
    summarizeMlsMpmResidentHotLoopBudget: () => ({ hotLoopReadbackFree: true }),
    createResidentLawGraphNodeTaskRef: ({ stageId }) => ({ stageId }),
    createResidentGpuFenceRequirement: () => ({ schema: 'peercompute.compute.gpu-fence-requirement.v0' }),
    createResidentGpuLaneTaskDescriptor: (o) => ({ runtime: 'js', module: o.modulePath, exportName: o.exportName, data: o.data }),
    computeResidentLaneTaskCopyBudget: () => ({ readbackBytes: 0, retainedBytes: 0 }),
    estimatedPackedBytes: () => 0,
    estimateResidentGpuLaneCopyBudget: () => ({ readbackBytes: 0, retainedBytes: 0 })
  };
  const stepTask = createMlsMpmResidentStepComputeTaskRecord(ctx, {
    modulePath: './sphMlsMpmGpuStep.js',
    taskId: 't-step',
    laneId: 'lane-1',
    stateKey: 'state-1',
    domainKey: 'dom-1'
  });
  assert.equal(stepTask.exportName, 'runMlsMpmResidentStepComputeTask');
  const p2gTask = createMlsMpmMechanicsP2gStageComputeTaskRecord(ctx, {
    modulePath: './sphMlsMpmGpuStep.js',
    taskId: 't-p2g',
    laneId: 'lane-1',
    stateKey: 'state-1'
  });
  assert.equal(p2gTask.exportName, 'runMlsMpmMechanicsP2gStageComputeTask');
  const gridTask = createMlsMpmMechanicsGridUpdateStageComputeTaskRecord(ctx, {
    modulePath: './sphMlsMpmGpuStep.js',
    taskId: 't-grid',
    laneId: 'lane-1',
    stateKey: 'state-1'
  });
  assert.equal(gridTask.exportName, 'runMlsMpmMechanicsGridUpdateStageComputeTask');
  const g2pTask = createMlsMpmMechanicsG2pStageComputeTaskRecord(ctx, {
    modulePath: './sphMlsMpmGpuStep.js',
    taskId: 't-g2p',
    laneId: 'lane-1',
    stateKey: 'state-1'
  });
  assert.equal(g2pTask.exportName, 'runMlsMpmMechanicsG2pStageComputeTask');
});

test('sphMlsMpmGasEosAndPressureStageTasks validates spatial pressure authority and builds stage tasks', () => {
  assert.equal(sharedSpatialPressureSolverAuthorityReady(null), false);
  const ctx = {
    NO_FULL_READBACK_MODE: 'no-full-readback',
    FULL_READBACK_MODE: 'full-readback',
    SAME_DEVICE_QUEUE_ORDERING_FENCE_POLICY: 'same-device-queue-ordering',
    GAS_CELL_EOS_PRODUCER_STAGE_ID: 'gasCellEosProducer',
    PRESSURE_INTERFACE_STAGE_ID: 'pressureInterface',
    ULG_SPH_GAS_CELL_EOS_PRODUCER_STAGE_TASK_SCHEMA: 'peercompute.ulg.sph-gas-cell-eos-producer-stage-task.v0',
    ULG_SPH_PRESSURE_INTERFACE_STAGE_TASK_SCHEMA: 'peercompute.ulg.sph-pressure-interface-stage-task.v0',
    SPH_GAS_PRESSURE_CELL_FLOATS: 16,
    SPH_PRESSURE_INTERFACE_FORCE_FLOATS: 4,
    finiteNumber: (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d),
    uniqueNonEmptyStrings: (arr) => [...new Set((arr || []).filter((x) => typeof x === 'string' && x.length > 0))],
    normalizeReadbackMode: (m) => m || 'no-full-readback',
    estimatedGasCellEosRowCount: () => 8,
    retainedGasCellImportGraph: () => null,
    retainedGasCellSourceFromImportGraph: () => null,
    isExactSphSpatialGasPressureAuthoritySource: () => false,
    retainedGasCellFieldMetadataFromImport: () => ({ localGasCellFieldReady: false }),
    createPressureInterfaceSourceKeyReplayDescriptor: () => null,
    createResidentLawGraphNodeTaskRef: ({ stageId }) => ({ stageId }),
    createResidentGpuFenceRequirement: () => ({ schema: 'peercompute.compute.gpu-fence-requirement.v0' }),
    createResidentGpuLaneTaskDescriptor: (o) => ({ runtime: 'js', module: o.modulePath, exportName: o.exportName, data: o.data }),
    computeResidentLaneTaskCopyBudget: () => ({ readbackBytes: 0, retainedBytes: 0 }),
    pressureInterfaceStageRetainedBufferRefs: () => []
  };
  const eosTask = createSphGasCellEosProducerStageComputeTaskRecord(ctx, {
    modulePath: './sphMlsMpmGpuStep.js',
    taskId: 't-eos',
    laneId: 'lane-1',
    stateKey: 'state-1'
  });
  assert.equal(eosTask.exportName, 'runSphGasCellEosProducerStageComputeTask');
  const piTask = createSphPressureInterfaceStageComputeTaskRecord(ctx, {
    modulePath: './sphMlsMpmGpuStep.js',
    taskId: 't-pi',
    laneId: 'lane-1',
    stateKey: 'state-1'
  });
  assert.equal(piTask.exportName, 'runSphPressureInterfaceStageComputeTask');
});

test('sphMlsMpmStageLaneAndPublicationHelpers strips runtime fields and builds thermal/reaction tasks and publication candidates', () => {
  const stripped = stripMechanicsStageTaskRuntimeFields({
    defaultRunner: () => {},
    device: { id: 'dev' },
    deviceResult: { device: {} },
    navigatorRef: {},
    laneId: 'lane-1',
    step: 3
  });
  assert.deepEqual(stripped, { laneId: 'lane-1', step: 3 });

  const ctx = {
    NO_FULL_READBACK_MODE: 'no-full-readback',
    FULL_READBACK_MODE: 'full-readback',
    SAME_DEVICE_QUEUE_ORDERING_FENCE_POLICY: 'same-device-queue-ordering',
    THERMAL_PHASE_STAGE_ID: 'thermalPhase',
    REACTION_PRODUCT_STAGE_ID: 'reactionProduct',
    ULG_SPH_THERMAL_PHASE_STAGE_TASK_SCHEMA: 'peercompute.ulg.sph-thermal-phase-stage-task.v0',
    ULG_SPH_REACTION_PRODUCT_STAGE_TASK_SCHEMA: 'peercompute.ulg.sph-reaction-product-stage-task.v0',
    ULG_MLS_MPM_MECHANICS_WORKER_COMPACT_PUBLICATION_CANDIDATE_SCHEMA: 'peercompute.ulg.mls-mpm-mechanics-worker-compact-publication-candidate.v0',
    ULG_MLS_MPM_MECHANICS_STAGE_LANE_CONTRACT_SCHEMA: 'peercompute.ulg.mls-mpm-mechanics-stage-lane-contract.v0',
    MECHANICS_STAGE_ORDER: ['p2g', 'gridUpdate', 'g2p'],
    finiteNumber: (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d),
    uniqueNonEmptyStrings: (arr) => [...new Set((arr || []).filter((x) => typeof x === 'string' && x.length > 0))],
    normalizeReadbackMode: (m) => m || 'no-full-readback',
    createResidentLawGraphNodeTaskRef: ({ stageId }) => ({ stageId }),
    createResidentGpuFenceRequirement: () => ({ schema: 'peercompute.compute.gpu-fence-requirement.v0' }),
    createResidentGpuLaneTaskDescriptor: (o) => ({ runtime: 'js', module: o.modulePath, exportName: o.exportName, data: o.data }),
    computeResidentLaneTaskCopyBudget: () => ({ readbackBytes: 0, retainedBytes: 0 }),
    stageStatus: (s) => s?.status ?? 'missing',
    uniqueNonEmptyStrings: (arr) => [...new Set((arr || []).filter((x) => typeof x === 'string' && x.length > 0))],
    normalizeSameDeviceRetainedBufferImportDescriptor: () => null,
    normalizePressureInterfaceGasCellFieldImport: () => null
  };
  const thermalTask = createSphThermalPhaseStageComputeTaskRecord(ctx, {
    modulePath: './sphMlsMpmGpuStep.js',
    taskId: 't-therm',
    laneId: 'lane-1',
    stateKey: 'state-1'
  });
  assert.equal(thermalTask.exportName, 'runSphThermalPhaseStageComputeTask');
  const reactionTask = createSphReactionProductStageComputeTaskRecord(ctx, {
    modulePath: './sphMlsMpmGpuStep.js',
    taskId: 't-react',
    laneId: 'lane-1',
    stateKey: 'state-1'
  });
  assert.equal(reactionTask.exportName, 'runSphReactionProductStageComputeTask');

  const candidate = buildMechanicsWorkerCompactPublicationCandidateRecord(ctx, {
    laneId: 'lane-1',
    stateKey: 'state-1',
    stageExecution: null,
    stageSummaries: []
  });
  assert.equal(candidate, null);
});

test('sphSceneStagedOverlayProofAndParticlesRunners fails closed on disabled legacy readback and updates serial via setter', async () => {
  let serial = 4;
  const ctx = {
    nowMs: () => 1234,
    get sphNativeSurfaceCandidateForegroundValidationSerial() { return serial; },
    set sphNativeSurfaceCandidateForegroundValidationSerial(v) { serial = v; },
    stagedSphNativeSurfaceCandidateValidationResult: (payload) => payload
  };
  const result = await validateStagedSphNativeSurfaceCandidateForegroundLegacyReadbackRecord(ctx, {
    bridge: { enableRuntimePixelReadback: false },
    candidateGeneration: 9
  });
  assert.equal(serial, 5);
  assert.equal(result.status, 'not-run');
  assert.equal(result.candidateGeneration, 9);
  assert.equal(result.serial, 5);
});

test('sphSceneOverlayRenderPassRunner rejects unleased stageOnly and pauses when resident GPU work is in flight', () => {
  assert.throws(
    () => renderSphResidentSurfaceDrawOverlayRecord({}, { stageOnly: true, presentationTarget: null }),
    /exclusive proof-resource lease/
  );
  const bridge = { rendererBridge: 'native-webgpu-surface-consumer', renderAttemptCount: 0 };
  const ctx = {
    scene: { userData: {} },
    sphResidentSurfaceDrawRenderBridge: bridge,
    sphResidentSurfaceDraw: null,
    sphResidentRenderState: null,
    retrySphNativeSurfacePendingProvisionalResourceReceipt: () => {},
    nowMs: () => 500,
    residentGpuRefreshInFlightCount: 0,
    residentGpuWorkInFlightCount: 1,
    residentGpuSubmissionPaused: () => true,
    isThreeResidentRenderRowBridgeMode: () => false,
    rendererBackendName: () => 'webgpu',
    publishSphNativeWebGpuSurfaceConsumerDiagnostics: () => {}
  };
  const rendered = renderSphResidentSurfaceDrawOverlayRecord(ctx, { reason: 'unit-paused' });
  assert.equal(rendered, false);
  assert.equal(bridge.renderAttemptCount, 1);
  assert.equal(bridge.lastRenderStatus, 'resident-surface-draw-skipped-resident-gpu-work-in-flight');
});

test('sphSceneSchroederStepRunners compacts successor epoch and same-level mechanics evidence fail-closed', () => {
  const ctx = {
    isFinalizedSchroederSpatialSuccessorSourceFamily: () => false,
    compactPageVisibleGpuReadbackTelemetry: () => ({ readbackFree: true }),
    compactPhaseVolumeSurfaceStressSubmissionForScene: () => null,
    exactPhaseVolumeSurfaceStressSubmissionForScene: () => false,
    summarizeSchroederPhaseVolumeDiagnosticStatus: () => null
  };
  assert.equal(compactSchroederSuccessorEpochEvidenceForSceneRecord(ctx, {}, null), null);
  assert.equal(compactSchroederSameLevelMechanicsForSceneRecord(ctx, {}, null), null);
  const compacted = compactSchroederSameLevelMechanicsForSceneRecord(ctx, {}, {
    schema: 'peercompute.ulg.schroeder-same-level-mechanics.v0',
    status: 'completed',
    backend: 'webgpu',
    selectedLevel: 0,
    fullParticleReadbackFree: true
  });
  assert.equal(compacted.status, 'completed');
  assert.equal(compacted.selectedLevel, 0);
  assert.equal(compacted.readbackFree, true);
  assert.equal(compacted.fullParticleReadbackFree, true);
});

test('sphSceneResidentRenderFieldRunner handles non-resident source path and writes back localState cleanly', async () => {
  let nextResidentSurfaceDraw = null;
  let capturedReason = null;
  const ctx = {
    residentSurfaceDrawUnavailable: (reason) => {
      capturedReason = reason;
      return { status: 'unavailable', reason };
    }
  };
  const localState = {
    renderFieldSource: 'cpu-fallback',
    renderFieldExecution: null,
    surfaceOverlayPolicy: null,
    get nextResidentSurfaceDraw() { return nextResidentSurfaceDraw; },
    set nextResidentSurfaceDraw(v) { nextResidentSurfaceDraw = v; }
  };
  await runResidentGpuRenderFieldPhaseRecord(ctx, localState);
  assert.ok(nextResidentSurfaceDraw);
  assert.equal(nextResidentSurfaceDraw.status, 'unavailable');
  assert.ok(typeof capturedReason === 'string' && capturedReason.length > 0);
});

test('sphSceneResidentRenderRowAndStateRunner populates renderFieldExecution on worker-owned render-row bridge skip', async () => {
  let renderFieldExecution = null;
  let materialInterfaceField = 'stale';
  let renderRowsExecution = { particleCount: 4 };
  let decoded = null;
  let decodedRenderRowsSummary = null;
  let renderFieldCpuParitySummary = null;
  let renderFieldSurfaceSummarySkipped = false;
  let renderFieldSurfaceSummary = null;
  let renderFieldSource = null;
  let publishedInterface = null;
  let markedPhase = null;
  const ctx = {
    SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE: 'three-render-row-spheres',
    SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE: 'webgpu-render-row-spheres',
    RESIDENT_NO_FULL_READBACK_MODE: 'no-full-readback',
    RESIDENT_FULL_READBACK_MODE: 'full-readback',
    nowMs: () => 42,
    finiteNumberOrNull: (v) => (Number.isFinite(Number(v)) ? Number(v) : null),
    applyResidentRenderSourceMetadata: (v) => v,
    decodeSphRenderRows: () => ({ positionsM: new Float32Array(0) }),
    summarizeDecodedRenderRows: () => ({ rowCount: 0 }),
    publishSphResidentMaterialInterfaceState: (v) => { publishedInterface = v; },
    markSphResidentRenderProgress: (phase) => { markedPhase = phase; },
    runSphRenderRowsWithOptionalWebGpu: async () => ({ status: 'ok', renderRowCount: 0, rowStrideFloats: 12 })
  };
  const localState = {
    shouldUseResidentRenderRowBridge: true,
    requestedSurfaceDrawDiagnosticMode: 'webgpu-spheres',
    shouldUseWebGpuRenderRowOverlayBridge: true,
    fieldBatches: [],
    productEventCount: 0,
    skipRenderRowsExtractionForWorkerOwnedParticleStatePresentation: true,
    nextSphParticleState: { particleCount: 4, simTimeS: 0.1 },
    resolvedDeviceResult: { device: null },
    nextSphUpload: null,
    nextMlsMpmUpload: null,
    renderRowsGpuInput: null,
    requestedRenderRowsReadbackMode: 'no-full-readback',
    opticalGpuTable: null,
    materialProperties: {},
    renderSourceMetadata: null,
    get renderFieldExecution() { return renderFieldExecution; },
    set renderFieldExecution(v) { renderFieldExecution = v; },
    get materialInterfaceField() { return materialInterfaceField; },
    set materialInterfaceField(v) { materialInterfaceField = v; },
    get renderRowsExecution() { return renderRowsExecution; },
    set renderRowsExecution(v) { renderRowsExecution = v; },
    get decoded() { return decoded; },
    set decoded(v) { decoded = v; },
    get decodedRenderRowsSummary() { return decodedRenderRowsSummary; },
    set decodedRenderRowsSummary(v) { decodedRenderRowsSummary = v; },
    get renderFieldCpuParitySummary() { return renderFieldCpuParitySummary; },
    set renderFieldCpuParitySummary(v) { renderFieldCpuParitySummary = v; },
    get renderFieldSurfaceSummarySkipped() { return renderFieldSurfaceSummarySkipped; },
    set renderFieldSurfaceSummarySkipped(v) { renderFieldSurfaceSummarySkipped = v; },
    get renderFieldSurfaceSummary() { return renderFieldSurfaceSummary; },
    set renderFieldSurfaceSummary(v) { renderFieldSurfaceSummary = v; },
    get renderFieldSource() { return renderFieldSource; },
    set renderFieldSource(v) { renderFieldSource = v; }
  };
  await runResidentRenderRowBridgePhaseRecord(ctx, localState);
  assert.ok(renderFieldExecution);
  assert.equal(renderFieldExecution.backend, 'render-rows-webgpu-overlay-spheres');
  assert.equal(renderFieldExecution.status, 'render-field-skipped-webgpu-render-row-spheres');
  assert.equal(materialInterfaceField.status, 'material-interface-field-skipped-webgpu-render-row-spheres');
  assert.equal(publishedInterface.status, 'material-interface-field-skipped-webgpu-render-row-spheres');
  assert.equal(markedPhase, 'resident-render-field-skipped-webgpu-render-row-overlay');
});

import * as THREE from 'three';
import * as THREE_WEBGPU from 'three/webgpu';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  SCHROEDER_ACTIVE_NODE_ROW_LAYOUT,
  SCHROEDER_HIERARCHY_AGGREGATE_NODE_ROW_LAYOUT,
  SCHROEDER_PHASE_VOLUME_DIAGNOSTIC_SUMMARY_ROW_LAYOUT,
  SPH_DISPERSED_MEDIUM_OPTICAL_CLOSURE_ROW_LANES,
  SPH_DISPERSED_MEDIUM_OPTICAL_MORPHOLOGY_MODEL,
  ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA,
  ULG_SCHROEDER_FAR_AGGREGATE_GAS_CELL_IMPORT_EXECUTION_SCHEMA,
  ULG_SCHROEDER_FAR_AGGREGATE_GAS_CELL_IMPORT_SCHEMA,
  ULG_SCHROEDER_PHASE_VOLUME_DIAGNOSTIC_SUMMARY_EXECUTION_SCHEMA,
  ULG_SCHROEDER_PHASE_VOLUME_LEVEL_UPDATE_ASSIGNMENT_OVERLAY_SCHEMA,
  ULG_SCHROEDER_PORTABLE_SUMMARY_SCHEMA,
  ULG_SCHROEDER_RENDER_LOD_SUMMARY_SCHEMA,
  SPH_DISPERSED_MEDIUM_OPTICAL_CLOSURE_STATUS,
  ULG_SPH_GPU_RENDER_FIELD_SCHEMA,
  ULG_SPH_DISPERSED_MEDIUM_OPTICAL_CLOSURE_TABLE_SCHEMA,
  ULG_SPH_GPU_REACTION_TABLE_SCHEMA,
  ULG_SPH_INTERFACE_SOURCE_KEY_SCHEMA
} from '../../ulg-gpu-abi/src/index.js';
import {
  createBufferVolumeDescriptor as createWebGpuMarchingCubesBufferVolumeDescriptor,
  createMarchingCubesSurfaceAdapter
} from 'three-webgpu-marching-cubes';
import {
  GPU_PHASE_IDS,
  OPTICAL_GPU_RECORD_LAYOUT,
  buildOpticalGpuLookupQueries,
  buildOpticalGpuTable,
  decodeOpticalGpuLookupOutputRows,
  gpuPhaseId,
  requestOpticalGpuDevice,
  runOpticalGpuLookupWithOptionalWebGpu,
  sampleOpticalGpuTableCpu,
  stableOpticalMaterialId,
  stableOpticalStateId,
  stableOpticalStateKey,
  uploadOpticalGpuTable
} from '../runtime/material/opticalGpuBuffers.js';
import { createWarmClosureMissBridge } from '../runtime/material/warmClosureMissBridge.js';
import { startLiveClientDerivationPeerMesh } from '../services/clientDerivationPeers.js';
import {
  SPH_GPU_PARTICLE_IDENTITY_UINTS,
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA,
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA,
  destroyMlsMpmGpuParticleBuffers,
  destroySphGpuParticleBuffers,
  mlsMpmGpuParticleUploadMatchesDevice,
  sphGpuParticleStateHasGasCandidateIndication,
  sphGpuParticleUploadAdvertisesDispersedMediumOptics,
  sphGpuParticleUploadExactEnergyRows,
  sphGpuParticleUploadMatchesDevice,
  sphParticleStateRequiresExplicitIdentity,
  uploadMlsMpmGpuParticleBuffers,
  uploadSphGpuParticleBuffers
} from '../runtime/sph/sphGpuBuffers.js';
import {
  clearSphNuclearCherenkovState,
  createSphCherenkovVolumetricRenderer,
  encodeSphNuclearDecayAndCherenkovTick,
  latestSphNuclearCherenkovState,
  nuclearCherenkovDescriptorSignature,
  seedSphNuclearCherenkovSources
} from '../runtime/sph/sphNuclearCherenkovGpu.js';
import {
  schroederSolidRigidFamilyForUpload
} from '../runtime/sph/schroederSolidRigidLane.js';
import { exportSphExactParticleMassColdInput } from '../runtime/sph/sphExactMassParticleSeed.js';
import {
  SCHROEDER_SPATIAL_MECHANICAL_CLEANUP_PASS_BUDGET_MAX,
  SCHROEDER_SPATIAL_MECHANICAL_CLEANUP_PASS_BUDGET_MIN,
  SCHROEDER_SPATIAL_MECHANICAL_INTERACTIVE_CLEANUP_PASS_BUDGET,
  SCHROEDER_SPATIAL_MECHANICAL_JACOBI_ITERATIONS_MAX,
  SCHROEDER_SPATIAL_MECHANICAL_JACOBI_ITERATIONS_MIN
} from '../runtime/sph/schroederSpatialMechanicalProposalsGpu.js';
import { runMlsMpmMechanicsPredictWithOptionalWebGpu } from '../runtime/sph/sphMechanicsGpuKernel.js';
import { runMlsMpmP2gGridProjectionWithOptionalWebGpu } from '../runtime/sph/sphGridGpuKernel.js';
import {
  createDirectResidentPressureInterfaceGridForceAdmission,
  SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_ENTRY_POINTS,
  ULG_SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_SUBMISSION_SCHEMA,
  ULG_SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_SUBMISSION_STATUS,
  ULG_PRESSURE_INTERFACE_GRID_FORCE_CONSUMPTION_ADMISSION_SCHEMA,
  pressureInterfaceForceSolverAllowsGridApplication,
  pressureInterfaceGridForceAdmissionAllowsApplication,
  runMlsMpmGridUpdateWithOptionalWebGpu
} from '../runtime/sph/sphGridUpdateGpuKernel.js';
import { runMlsMpmG2pWithOptionalWebGpu } from '../runtime/sph/sphG2pGpuKernel.js';
import {
  SPH_REACTION_MOTION_ENVELOPE_MAX_EXACT_COUNT
} from '../runtime/sph/sphReactionMotionEnvelope.js';
import {
  ULG_PRESSURE_INTERFACE_GAS_CELL_FIELD_ADMISSION_SCHEMA,
  ULG_PRESSURE_INTERFACE_GAS_CELL_FIELD_IMPORT_SCHEMA,
  MLS_MPM_ACTIVE_GRID_PLAN_REFRESH_MODE_EVERY_STEP,
  MLS_MPM_ACTIVE_GRID_PLAN_REFRESH_MODE_FINAL_ONLY,
  MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_EVERY_STEP,
  MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_FINAL_ONLY,
  MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_NONE,
  cloneMlsMpmParticleStateForNext,
  cloneSphParticleStateForNext,
  createMlsMpmResidentStepGpuFenceReport,
  createSchroederAdoptedParticleStorageDescriptorFromStep,
  destroyMlsMpmResidentStepBuffers,
  destroyMlsMpmResidentStepsBuffers,
  isExactQuiescentSphReactionTable,
  normalizePressureInterfaceGasCellFieldImport,
  normalizeMlsMpmActiveGridPlanRefreshMode,
  normalizeMlsMpmResidentCompactSummaryMode,
  retainedContinuationBuffersFromUploads,
  retainedGasCellFieldMetadataFromImport,
  runMlsMpmResidentStepWithOptionalWebGpu,
  runMlsMpmResidentStepsWithOptionalWebGpu,
  submitMlsMpmResidentStepsComputeTask
} from '../runtime/sph/sphMlsMpmGpuStep.js';
import {
  ULG_SCHROEDER_WORKER_LANE_AUTHORITY_SCHEMA,
  createSchroederTargetScheduleAuthority,
  createSchroederTargetScheduleConfiguration,
  createSchroederTargetScheduleProviderAuthority,
  createSchroederWorkerHierarchyConfig,
  WORKER_RESIDENT_STEP_OPTION_FIELDS,
  createSchroederWorkerResidentStepOptions,
  estimateSchroederWorkerLaneSeedUploadBytes,
  runSchroederWorkerLaneScheduleWithAuthority,
  schroederParticleGasLedgerActionableForResidentStepOptions
} from '../runtime/sph/schroederWorkerLaneControlPlane.js';
import {
  createWorkerTier0PresentationQosPlan
} from '../runtime/sph/sphWorkerPresentationQos.js';
import {
  SCHROEDER_PROSPECTIVE_DYNAMIC_LAW_TRANSITION_KIND,
  schroederTargetScheduleSuccessorGasBoundaryActionable,
  schroederTargetScheduleSuccessorReactionExecutionRequired
} from '../runtime/sph/schroederTargetScheduleAuthority.js';
import {
  SCHROEDER_DYNAMIC_LAW_ROUTING_AUTHORITY,
  SCHROEDER_DYNAMIC_LAW_ROUTING_EXECUTION_GATE,
  SCHROEDER_DYNAMIC_LAW_ROUTING_SHADOW_ONLY,
  SCHROEDER_REACTION_ACTIVATION_POLICY_AUTHORITATIVE,
  SCHROEDER_REACTION_ACTIVATION_POLICY_SHADOW,
  normalizeSchroederReactionActivationPolicy
} from '../runtime/sph/schroederDynamicLawRoutingContract.js';
import {
  SCHROEDER_COMPACT_PHASE_VOLUME_DIAGNOSTIC_READBACK_MODE,
  SCHROEDER_NO_FULL_READBACK_MODE,
  SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILIES,
  createSchroederParticleStorageFreeListPlan,
  runSchroederSameLevelMechanicsWebGpu
} from '../runtime/sph/schroederHierarchyGpu.js';
import {
  createSchroederHierarchyHostTimingAccumulator
} from '../runtime/sph/schroederHierarchyHostTiming.js';
import {
  acquireSchroederSpatialSuccessorSourceFamilyLease,
  isFinalizedSchroederSpatialSuccessorSourceFamily,
  releaseSchroederSpatialSuccessorSourceFamilyLease,
  releaseSchroederSpatialSuccessorSourceFamilyLeaseAfter,
  retireSchroederSpatialSuccessorSourceFamilyAfterLeases,
  resolveSchroederSpatialSuccessorSourceFamily
} from '../runtime/sph/schroederSpatialSuccessorSourceFamily.js';
import {
  MLS_MPM_RESIDENT_SUMMARY_SCOPE_FULL,
  MLS_MPM_RESIDENT_SUMMARY_SCOPE_PARTICLE_VISUAL,
  normalizeMlsMpmResidentSummaryScope
} from '../runtime/sph/sphMlsMpmGpuSummary.js';
import {
  ULG_SPH_GPU_THERMAL_RESPONSE_GRAPH_BUFFER_SET_SCHEMA,
  buildSphThermalClosureGraphBuffers,
  buildSphThermalMaterialTable,
  buildSphThermalPhaseResponseTable,
  destroySphThermalResponseGraphBuffers,
  thermalResponseGraphUploadMatchesDevice,
  uploadSphThermalResponseGraphBuffers
} from '../runtime/sph/sphThermalGpuKernel.js';
import {
  buildSphDispersedMediumOpticsProducerSeedRowsForProspectiveFourLaneMaterialization,
  buildSphDispersedMediumOpticsProducerSeedRowsFromParticleState
} from '../runtime/sph/sphDispersedMediumOpticsProducerGpu.js';
import {
  COLLECTIVE_DISPERSED_MEDIUM_OPTICAL_ROUTE_SCHEMA,
  collectiveOpticalRouteDescriptor
} from '../runtime/sph/sphOpticalRouteIdentity.js';
import {
  buildSphReactionTableFromViewState,
  reactionTablesExactlyEqual,
  sphCollectiveOpticalStaticInputsFromViewState,
  thermalMaterialTablesExactlyEqual
} from '../runtime/sph/sphStaticTableInputs.js';
import {
  SPH_GPU_REACTION_PRODUCT_PLACEMENT_SUMMARY_FLOATS
} from '../runtime/sph/sphReactionGpuSummary.js';
import {
  createGpuReadbackTelemetry,
  mergeGpuReadbackTelemetry,
  normalizePageVisibleGpuReadbackTelemetry
} from '../runtime/sph/sphGpuReadbackTelemetry.js';
import {
  residentProductMassDevice,
  residentProductMassMatchesDevice,
  tagWebGpuBufferDevice,
  webGpuDeviceId,
  webGpuBufferDevice
} from '../runtime/sph/sphGpuDeviceIdentity.js';
import {
  ULG_SPH_GAS_PRESSURE_AUTHORITY_TELEMETRY_SCHEMA,
  ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA,
  ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_V1,
  ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_V2,
  ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_V3,
  ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_V4,
  describeSphSpatialGasPressureAuthority,
  isExactSphSpatialGasPressureAuthoritySource
} from '../runtime/sph/sphSpatialGasLedgerEosGpu.js';
import { buildMlsMpmMechanicsMaterialTable } from '../runtime/sph/sphMechanicsMaterialTable.js';
import {
  ULG_MLS_MPM_MECHANICS_MATERIAL_PHASE_UPLOAD_SCHEMA,
  destroyMlsMpmMechanicsMaterialPhaseUpload,
  uploadedMechanicsMaterialPhaseRecordsMatch,
  uploadMlsMpmMechanicsMaterialPhaseRecords
} from '../runtime/sph/sphMechanicsRefreshGpuKernel.js';
import {
  SPH_GPU_RENDER_FIELD_CELL_FLOATS,
  SPH_GPU_RENDER_ROW_FLOATS,
  SPH_GPU_RENDER_SURFACE_DRAW_INDIRECT_UINTS,
  SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS,
  buildSphRenderFieldSurfaceTable,
  buildSphRenderFieldWebGpu,
  buildSphRenderMaterialMap,
  buildSphPhysicsMaterialInterfaceFieldWebGpu,
  buildSphRenderSurfaceDrawMetadataWebGpu,
  buildSphRenderSurfaceVerticesWebGpu,
  decodeSphRenderRows,
  extractSphRenderRowsWebGpu,
  SPH_RENDER_ROW_MAX_VOLUME_RATIO_J,
  splitSphRenderFieldBySurface,
  summarizeSphResidentParticleUploadWebGpu,
  summarizeSphRenderFieldSurfacesWebGpu
} from '../runtime/sph/sphRenderGpuKernel.js';
import {
  ensureSchroederSolidRigidFamilyForUpload
} from '../runtime/sph/schroederSolidRigidLane.js';
import {
  encodeSchroederSolidIsosurfaceFieldSplatWebGpu
} from '../runtime/sph/schroederSolidIsosurfaceFieldGpu.js';
import {
  buildSphRenderFieldSourceLocalWebGpu,
  SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_PRODUCTION
} from '../runtime/sph/sphRenderFieldSourceLocalGpu.js';
import {
  createSphGpuQueueStageRecorder
} from '../runtime/sph/sphGpuTimestampProfiler.js';
import {
  buildSphMaterialInterfaceSourceFieldLocalWebGpu
} from '../runtime/sph/sphMaterialInterfaceSourceFieldLocalGpu.js';
import {
  bindUlgWebGpuMarchingCubesVolumeSuccessorLineage,
  buildWebGpuMarchingCubesExtensionSurfaceRowsWebGpu,
  createUlgWebGpuMarchingCubesExtensionAdapter,
  createUlgRenderFieldBufferVolumeDescriptor,
  hasSchroederSpatialLineageClaim,
  validateUlgRenderFieldBufferVolumeSuccessorLineage,
  validateUlgWebGpuMarchingCubesExtensionExecutionSuccessorLineage,
  validateUlgWebGpuMarchingCubesSurfaceSuccessorLineage
} from '../runtime/sph/sphMarchingCubesSurfaceAdapter.js';
import {
  gasPressureInterfaceCouplingSummary,
  gasPressureInterfaceForcePreview,
  gasPressureInterfaceForceSolver,
  gasPressureSummaryFromResidentThermalPhase
} from '../runtime/sphPhaseDemo.js';
import { opticalRenderParams } from '../runtime/material/opticalClosure.js';
import {
  addResidentBufferLease,
  createResidentBufferLeaseLedger,
  destroyResidentBufferWithLease,
  registerResidentBufferResource,
  releaseResidentBufferLease,
  summarizeResidentBufferLeaseLedger
} from '../runtime/residentBufferLease.js';
import {
  ULG_RESIDENT_STATE_COMMIT_ADMISSION_SCHEMA,
  readResidentStepsCommittedWarmDelta
} from '../runtime/peercomputeResidentCommitBridge.js';
import {
  ULG_PEERCOMPUTE_RENDER_OWNERSHIP_MODES,
  resolvePeerComputeRenderOwnershipPolicy
} from '../runtime/peercomputeRenderOwnershipPolicy.js';
import {
  cancelQueueOrderedCleanupClaim,
  createQueueOrderedCleanupClaimIssuer,
  deferSubmittedWorkCleanup,
  registerQueueOrderedCleanupClaim,
  releaseSubmittedWorkCleanupQueueOrdered,
  sealQueueOrderedFinalConsumerCapability,
  submitQueueOrderedWork,
  submitQueueOrderedFinalConsumerWork,
  unwrapWebGpuCacheDevice
} from '../runtime/webgpuComputeLayout.js';
import {
  resolveSphThermalEnvironmentAuthority,
  resolveSphWallReservoirAuthority
} from '../runtime/thermalEnvironmentAuthority.js';
import {
  ULG_WORKER_LANE_COMPUTE_MANAGER_COMPLETION_SCHEMA,
  ULG_WORKER_OFFSCREEN_COMMITTED_RESIDENT_SCHEDULE_PRESENTATION_SCHEMA,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_ENQUEUED_STATUS,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_GEOMETRY,
  ULG_WORKER_OFFSCREEN_RESIDENT_ISOSURFACE_PRESENTATION_SCHEMA,
  createUlgWorkerOffscreenPresentationBridge
} from './offscreenPresentationBridge.js';
import {
  createNativeSurfaceCommittedFinisher,
  createNativeSurfaceLatestValidationScheduler,
  createNativeSurfaceProvisionalResourceReceipt,
  createNativeSurfaceResourceOwner,
  installNativeSurfaceResourceOwner,
  markNativeSurfaceDeviceLostForCurrentOwners,
  nativeSurfaceBridgeFailureReason,
  nativeSurfaceDrawStateUsesExecution,
  nativeSurfacePreviousOwnerLineageMatches,
  prepareNativeSurfaceBridgeForForcedDisposal,
  rendererCanvasResizeRequired,
  resolveNativeSurfaceBridgeDeviceAdmission,
  resolveNativeSurfaceConsumerDeviceTransition,
  resolveNativeSurfaceCompositeDescriptorAdmission,
  resolveNativeSurfaceAnimationFramePolicy,
  resolveNativeSurfacePreSubmitDrawStateLiveness,
  resolveNativeSurfaceSubmitFailureAction,
  resolveNativeSurfaceSubmitSynchronization,
  settleNativeSurfaceProvisionalResourceReceipt,
  retireNativeRefractionTargetSet,
  resolveAdditionalNativeSurfaceGenerationAttempt,
  resolveNativeRefractionTargetSetAction,
  resolveNativeSurfaceResourceReleaseAction,
  resolveNativeSurfaceResidentStepSignature,
  resolveNativeSurfaceSuccessorPromotion,
  shouldCommitAdditionalNativeSurfaceCandidate,
  takeNativeSurfaceResourceOwners
} from './nativeSurfaceResourceLifecycle.js';
import {
  SPH_NATIVE_WEBGPU_BACKGROUND_WGSL,
  SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH,
  SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_WGSL,
  SPH_RESIDENT_SURFACE_DRAW_OVERLAY_WGSL
} from './nativeSurfaceMaterialWgsl.js';
import {
  ULG_NATIVE_SURFACE_TEMPERATURE_ROWS_SCHEMA,
  ULG_NATIVE_SURFACE_TEMPERATURE_LAYOUT_NAME,
  encodeNativeSurfaceTemperatureRowsWebGpu
} from './nativeSurfaceTemperatureWgsl.js';

export {
  SPH_NATIVE_WEBGPU_BACKGROUND_WGSL,
  SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_CAMERA_UNIFORM_BYTE_LENGTH,
  SPH_RESIDENT_SURFACE_DRAW_COMPACT_POSITION_WGSL,
  SPH_RESIDENT_SURFACE_DRAW_OVERLAY_WGSL
} from './nativeSurfaceMaterialWgsl.js';

import {
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_BYTE_LENGTH,
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_FLOATS,
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_VERTEX_COUNT,
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL,
  SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL,
  buildNativeSurfaceCameraInteractionState,
  clampSurfaceMeshToWorldBounds as clampSurfaceMeshToWorldBoundsHelper,
  compactPositionCameraUniformPayload as compactPositionCameraUniformPayloadHelper,
  createSphSurfaceDrawExecutionFromSurfaceVertices as createSphSurfaceDrawExecutionFromSurfaceVerticesHelper,
  finiteSurfaceBounds,
  packNativeSurfaceBoxWireframeUniforms,
  resolveNativeSurfaceDrawInput as resolveNativeSurfaceDrawInputHelper,
  retainedSurfaceMeshBoundsStatus as retainedSurfaceMeshBoundsStatusHelper,
  settleNativeSurfaceCameraDampingForPresentationState,
  summarizeThreeCompactSurfaceVertexRows as summarizeThreeCompactSurfaceVertexRowsHelper,
  surfaceBoundsPaddingMFromRadius,
  surfaceMeshWorldBounds as surfaceMeshWorldBoundsHelper
} from './sphSceneWgslAndCameraMath.js';

export {
  SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL,
  SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL
} from './sphSceneWgslAndCameraMath.js';

import {
  colorForResidentSurfaceDescriptor as colorForResidentSurfaceDescriptorHelper,
  cpuSurfaceRadiusForBatch as cpuSurfaceRadiusForBatchHelper,
  createRenderFieldBufferVolumeDescriptorSummary as createRenderFieldBufferVolumeDescriptorSummaryHelper,
  createRenderFieldBufferVolumeDescriptors as createRenderFieldBufferVolumeDescriptorsHelper,
  createRenderFieldSurfaceTableForBatches as createRenderFieldSurfaceTableForBatchesHelper,
  createResidentRenderSurfaceBatches as createResidentRenderSurfaceBatchesHelper,
  diagnosticRenderFieldResolutionForBudget as diagnosticRenderFieldResolutionForBudgetHelper,
  hasCpuSurfaceGeometryBatches,
  materialKeysFromReactionTable as materialKeysFromReactionTableHelper,
  nativeMarchingCubesDescriptorSignature,
  opticalTableCoversSurfaceBatches as opticalTableCoversSurfaceBatchesHelper,
  opticalTableMatchesMaterialBankWarmInputs,
  productMaterialKeysFromReactionTable as productMaterialKeysFromReactionTableHelper,
  renderFieldRowsBufferByteLengthForSurfaceTable,
  resolveWorkerBackgroundImageUrl,
  summarizeDecodedRenderRows,
  summarizeNativeMarchingCubesAdapterCache,
  summarizeRenderFieldBufferVolumeDescriptors,
  summarizeRenderFieldCpuParity,
  summarizeResidentMaterialInterfaceSourceFieldRowsBufferPool as summarizeResidentMaterialInterfaceSourceFieldRowsBufferPoolHelper,
  summarizeResidentRenderFieldRowsBufferPool as summarizeResidentRenderFieldRowsBufferPoolHelper,
  surfaceRadiusMForBatch as surfaceRadiusMForBatchHelper
} from './sphSceneOpticalAndSurfaceHelpers.js';

import {
  buildCompactWorkerOffscreenResidentStageStatus,
  buildMlsMpmResidentStepSignature,
  buildMlsMpmResidentStepsSignature,
  buildPeerComputeRenderOwnershipPolicyRenderStateFields,
  buildPressureInterfaceGasCellFieldImportSignature,
  buildResidentSurfaceDrawUnavailableRecord,
  buildWorkerOffscreenPresentationRenderStateFields,
  buildWorkerOffscreenRenderRowsRenderStateFields,
  buildWorkerOffscreenRetainedGpuBufferHandoffRenderStateFields,
  buildWorkerOffscreenRetainedStateContinuationSignature,
  buildWorkerOffscreenRetainedStatePromotionAdmissionSignature,
  commitWorkerLaneSpatialKeyChurnCumulativeTotals,
  compactWorkerOffscreenRetainedCompactSnapshotStatus,
  createWorkerLaneSpatialKeyChurnCumulativeTotals,
  mlsMpmGpuParticleSignature,
  normalizeResidentStepCount,
  recordOptInSphCadenceTimelineEvent,
  residentContinuationBuffersFromExecution as residentContinuationBuffersFromExecutionHelper,
  residentProductMassSignature as residentProductMassSignatureHelper,
  resolveWorkerLaneRouteAdmission,
  resolveWorkerOffscreenResidentStageChainAutoSource,
  resolveWorkerOffscreenRetainedStageOutputStatusForParticleState,
  schroederRenderProxyNativeExecutorSignature as schroederRenderProxyNativeExecutorSignatureHelper,
  sphGpuParticleSignature,
  sphReactionTableSignature as sphReactionTableSignatureHelper,
  workerLaneFailClosedReasonFromStatus,
  workerLaneFallbackError,
  workerLaneSeedLineageFromUpload,
  workerLaneSpatialKeyChurnCumulativeSnapshot,
  workerRetainedPortableMaterializationStatusFrom as workerRetainedPortableMaterializationStatusFromHelper
} from './sphSceneHudAndWorkerTelemetry.js';

import {
  applySphNativeWebGpuSurfaceConsumerCandidateForegroundProof,
  applySphNativeWebGpuSurfaceConsumerOffscreenValidation,
  buildSphNativeSurfaceCandidateValidationSchedulerPublicState,
  buildStagedSphNativeSurfaceCandidateValidationResult,
  evaluateSphNativeSurfaceCandidatePublicationAdmission,
  lookupSphNativeSurfaceCandidateValidationCompletion,
  nativeSurfaceTemperatureAttachmentFingerprint,
  nativeSurfaceTemperatureAttachmentState,
  nativeSurfaceTemperatureLineageState,
  resolveSphNativeWebGpuSurfaceVisibleConsumerCapability as resolveSphNativeWebGpuSurfaceVisibleConsumerCapabilityHelper,
  sphNativeSurfaceCandidateCommandFamilyKey,
  sphResidentSurfaceRefractionBackfaceCacheHit,
  stagedSphNativeSurfaceCandidateDrawPlan as stagedSphNativeSurfaceCandidateDrawPlanHelper,
  validateSchroederNativeSurfaceTemperatureAttachmentRecord,
  validateSchroederNativeSurfaceTemperatureRecord as validateSchroederNativeSurfaceTemperatureRecordHelper
} from './sphSceneCandidateValidationHelpers.js';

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
} from './sphSceneWorkerOffscreenHelpers.js';

import {
  buildSphResidentSurfaceDrawRenderBridge,
  configureSphNativeWebGpuSurfaceConsumerCanvas,
  ensureSphNativeSurfaceBackgroundRendererPipeline,
  ensureSphNativeSurfaceBoxWireframePipeline,
  ensureSphNativeWebGpuSurfaceConsumerRecord,
  ensureSphNativeWebGpuSurfacePixelValidationTextureForBridge,
  ensureSphResidentSurfaceDrawDepthViewTarget,
  ensureSphResidentSurfaceDrawOitTargetsForBridge
} from './sphSceneWebGpuBridgeBuilders.js';

import {
  beginSphNativeWebGpuSurfaceConsumerOffscreenValidationPass,
  beginSphNativeWebGpuSurfaceConsumerPixelValidationPass,
  beginSphNativeWebGpuSurfaceConsumerReadbackSmokeValidationPass,
  clearSphResidentSurfaceRefractionTargetBindings,
  commitSphResidentSurfaceRefractionBackfaceCache,
  destroySphResidentSurfaceRefractionTargetSet,
  detachSphResidentSurfaceRefractionTargetSet as detachSphResidentSurfaceRefractionTargetSetHelper,
  ensureSphNativeWebGpuSurfaceOffscreenValidationTargetsForBridge,
  ensureSphResidentSurfaceRefractionTargetSet as ensureSphResidentSurfaceRefractionTargetSetHelper,
  prepareSphNativeWebGpuSurfaceForegroundValidationGenerationRecord,
  publishSphNativeWebGpuSurfaceConsumerBrowserFrameValidationRecord,
  publishSphNativeWebGpuSurfaceConsumerPixelValidationRecord,
  publishSphNativeWebGpuSurfaceConsumerReadbackSmokeValidationRecord,
  refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridgeRecord,
  releaseSphResidentSurfaceRefractionTargetsWhenOpaque as releaseSphResidentSurfaceRefractionTargetsWhenOpaqueHelper,
  retireSphResidentSurfaceRefractionTargetSet as retireSphResidentSurfaceRefractionTargetSetHelper,
  runResidentWebGpuDeviceMapSmokeCheck,
  runResidentWebGpuDeviceTextureReadbackSmokeCheck,
  scheduleSphNativeWebGpuSurfaceValidationPendingTimeoutForBridge
} from './sphSceneWebGpuValidationAndSmokeHelpers.js';

import {
  buildSphNativeSurfaceCandidatePresentationSnapshot,
  createSphNativeSurfaceCandidateSchroederProxyPlanRecord,
  createStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord,
  ensureStagedSphNativeSurfaceCandidateForegroundValidationTargetsRecord,
  ensureStagedSphNativeSurfaceCandidatePresentationTargetsRecord,
  isolateSphNativeSurfaceCandidatePresentationResourcesRecord,
  presentStagedSphNativeSurfaceCandidateCompositeRecord,
  releaseStagedSphNativeSurfaceCandidatePresentationTargetsRecord,
  replaceStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord,
  resolveSphNativeSurfaceCandidatePresentationStagingCapabilityRecord,
  retireStagedSphNativeSurfaceCandidatePresentationAfterCopyRecord,
  validateSphNativeSurfaceCandidatePresentationSnapshotRecord,
  validateSphNativeSurfaceCandidateSchroederProxySubmission
} from './sphSceneStagedCandidatePresentation.js';

import {
  applyPressureInterfaceForceRowsConsumerQueueEvidence,
  destroyTemporaryPressureInterfaceForceRowsUploadRecord,
  ensureResidentFieldRowsBufferPoolRecord,
  pressureConsumerQueueEvidenceFromExecution,
  retainSphNativeSurfaceCandidateCompletionHandoffEntry,
  runStagedSphNativeSurfaceCandidateForegroundPresentationValidation
} from './sphSceneForegroundValidationRunner.js';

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
} from './sphSceneNativeSurfaceTransactionHelpers.js';

import {
  buildSphResidentSurfaceDrawBridgeRecord,
  extractNativeMarchingCubesSurfaceForRenderFieldDescriptorRecord,
  getNativeMarchingCubesAdapterForDescriptorRecord,
  refreshSphResidentSurfaceDrawFromExtensionRecord
} from './sphSceneSurfaceBridgeAndExtensionRunners.js';

import {
  animateRecord,
  applySurfaceBatchesRecord,
  applySurfaceFieldsRecord,
  beginResidentGpuWorkRecord,
  captureSkippedResidentRenderSurfaceStateRecord,
  createMaterialInterfaceSurfaceTableForResidentStateRecord,
  createRenderFieldSurfaceTableForBatchesRecord,
  createResidentRenderSurfaceBatchesRecord,
  createResidentRenderSurfaceStateRecord,
  debugSphResidentParticleUploadRecord,
  forceViewportRefreshBurstRecord,
  materialInterfaceSeedSourcesFromResidentParticleStateRecord,
  publishRendererInitStatusRecord,
  rebuildOpticalStateForSurfaceBatchesWithCacheRecord,
  refreshSphResidentRenderStateRecord,
  renderSceneFrameRecord,
  seedResidentMaterialInterfaceSurfaceTableRecord,
  setBackgroundColorRecord,
  setBackgroundImageRecord,
  setLightingModeRecord,
  startSphResidentRenderRefreshRequestRecord,
  streamPreviewCameraIfLivePreviewOwnsDisplayRecord
} from './sphSceneSurfaceBatchAndStateRunners.js';

import {
  runWorkerLaneSchroederResidentScheduleRecord
} from './sphSceneWorkerLaneScheduleRunner.js';

import {
  advanceMlsMpmResidentExecutionGenerationRecord,
  clearMlsMpmResidentExecutionArtifactsRecord,
  destroyCapturedMlsMpmResidentExecutionArtifactsRecord,
  maybeAdmitWorkerOffscreenRetainedStatePromotionCandidateRecord,
  maybeRequestWorkerOffscreenRetainedCompactSnapshotExportRecord,
  maybeRunWorkerOffscreenResidentStageChainAutoRecord,
  maybeRunWorkerOffscreenRetainedStateContinuationRecord,
  publishWorkerOffscreenPresentationStatusRecord,
  refreshWorkerOffscreenRetainedGpuBufferHandoffRecord,
  refreshWorkerOffscreenRetainedStatePromotionCandidateRecord,
  runWorkerOffscreenMechanicsStageChainOnPresentationDeviceRecord,
  submitWorkerOffscreenRenderRowsRecord,
  workerOffscreenMechanicsStagePayloadRecord
} from './sphSceneWorkerOffscreenContinuationRunners.js';

import {
  admitSchroederNativeSurfaceTranslationRecord,
  awaitResidentSurfaceDrawSubmitFenceRecord,
  commitStagedSphResidentSurfaceDrawCandidateRecord,
  createSphResidentRenderRowsWebGpuOverlayBridgeRecord,
  ensureSphNativeSurfaceCandidateValidationSchedulerRecord,
  publishStagedAdditionalNativeSurfaceDrawsRecord,
  refreshSchroederRenderProxyNativeExecutorForBridgeRecord,
  retainSchroederRenderProxyRetainedBufferOwnerRecord,
  scheduleStagedSphResidentSurfaceDrawCandidateValidationRecord,
  settlePublishedAdditionalNativeSurfaceDrawsRecord,
  tickPageNativeNuclearCherenkovForExecutionRecord,
  trackResidentSurfaceDrawSubmitFenceRecord,
  watchSphWebGpuDeviceLossRecord
} from './sphSceneCandidateCommitAndScheduler.js';

import {
  admitPressureInterfaceForceSolverForGridUploadRecord,
  applyOpticalGpuLookupExecutionRecord,
  applyOpticalGpuRowToDrawTargetRecord,
  blockedPressureInterfaceForceRowsUploadRecord,
  borrowPressureInterfaceForceRowsForStageRecord,
  destroyPressureInterfaceForceRowsUploadRecord,
  promoteSchroederPressureInterfaceGasCellFieldImportFromResidentExecutionRecord,
  publishSphResidentPressureInterfaceStateRecord,
  refreshOpticalGpuLookupRecord,
  refreshSphResidentMaterialInterfaceStateRecord,
  refreshSphResidentPressureInterfaceStateRecord,
  requestCachedOpticalGpuDeviceRecord,
  uploadPressureInterfaceForceRowsBufferRecord
} from './sphSceneInterfaceAndOpticalRunners.js';

import {
  publishMlsMpmResidentStepArtifactsRecord,
  refreshMlsMpmG2pReconstructionRecord,
  refreshMlsMpmGpuParticleBuffersRecord,
  refreshMlsMpmGridUpdateRecord,
  refreshMlsMpmMechanicsMaterialPhaseUploadRecord,
  refreshMlsMpmMechanicsPredictionRecord,
  refreshMlsMpmP2gGridProjectionRecord,
  refreshMlsMpmResidentStepRecord,
  refreshSphGpuParticleBuffersRecord,
  refreshSphThermalResponseGraphBuffersRecord
} from './sphSceneMlsMpmStageRunners.js';

import {
  FIELD_PADDING,
  GPU_BUFFER_USAGE,
  GPU_MAP_MODE,
  GPU_SHADER_STAGE,
  GPU_TEXTURE_USAGE,
  RESIDENT_FULL_READBACK_MODE,
  RESIDENT_NO_FULL_READBACK_MODE,
  RESIDENT_RENDER_FIELD_MAX_RESOLUTION,
  SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE,
  SPH_NATIVE_MARCHING_CUBES_MAX_VERTICES_PER_VOXEL,
  SPH_NATIVE_MARCHING_CUBES_VERTEX_ROWS_BYTE_BUDGET_DEFAULT,
  SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_ABSOLUTE_TOLERANCE,
  SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_STALE_ERROR_CODE,
  SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE,
  SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
  SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_STATUS,
  SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_CLEAR_SENTINEL_VALUE,
  SPH_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_MAX_ATTEMPTS,
  SPH_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_SIZE_PX,
  SPH_NATIVE_WEBGPU_SURFACE_READBACK_SMOKE_FORMAT,
  SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS,
  SPH_PHASE_RENDER_MODE,
  SPH_PHASE_RENDER_ORDER,
  SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
  SPH_RENDER_FIELD_RADIUS_FLOOR_CELLS,
  SPH_RENDER_FIELD_RADIUS_FLOOR_MAX_PARTICLES,
  SPH_RENDER_ROW_WEBGPU_OVERLAY_CAMERA_FLOATS,
  SPH_RESIDENT_RENDER_ROW_OVERLAY_WGSL,
  SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE,
  SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
  SPH_RESIDENT_SURFACE_DRAW_OIT_ACCUM_FORMAT,
  SPH_RESIDENT_SURFACE_DRAW_OIT_REVEAL_FORMAT,
  SPH_RESIDENT_SURFACE_DRAW_OVERLAY_MODE_DEFAULT,
  SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY,
  SPH_RESIDENT_SURFACE_REFRACTION_BACKFACE_DEPTH_FORMAT,
  SPH_SCENE_BACKGROUND_COLOR_DEFAULT,
  SPH_SCENE_LIGHTING_MODE_DEFAULT,
  SPH_SCENE_LIGHTING_PROFILES,
  SPH_SPARSE_RENDER_FIELD_RESOLUTION_MIN,
  SPH_SPATIAL_GAS_EPOCH_IDENTITY_FIELDS,
  SPH_SURFACE_DRAW_DIAGNOSTIC_MAX_FIELD_CELLS_DEFAULT,
  SPH_SURFACE_DRAW_DIAGNOSTIC_MAX_RESOLUTION_DEFAULT,
  SPH_SURFACE_RADIUS_SCALE_DEFAULT,
  SPH_SURFACE_VERTEX_ROW_INDEX,
  SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE,
  SPH_THREE_COMPACT_VERTEX_BRIDGE_STATUS,
  SPH_THREE_RENDER_ROW_POINTS_BRIDGE_MODE,
  SPH_THREE_RENDER_ROW_POINTS_BRIDGE_STATUS,
  SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE,
  SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_STATUS,
  SPH_THREE_RENDER_ROW_SPHERES_MAX_INSTANCES,
  SPH_THREE_WEBGPU_BINDING_REASON,
  SPH_THREE_WEBGPU_RENDERER_OWNED_RESIDENT_DEVICE_ENABLED,
  SPH_THREE_WEBGPU_RENDERER_PRESENTATION_ENABLED,
  SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE,
  SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_STATUS,
  SPH_THREE_WEBGPU_SURFACE_BUFFER_INDIRECT_RUNTIME_VALIDATED,
  SPH_THREE_WEBGPU_SURFACE_BUFFER_PRESENTATION_ENABLED,
  SPH_WEBGPU_RENDER_ROW_OVERLAY_PRESENTATION_ENABLED,
  SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE,
  SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_STATUS,
  SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE,
  SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_STATUS,
  SPH_WORKER_OWNED_ISOSURFACE_FIELD_RESOLUTION,
  ULG_PRESENTATION_WORKER_RETAINED_COMPACT_SNAPSHOT_EXPORT_SCHEMA,
  ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_READY_STATUS,
  ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_SCHEMA,
  ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_PENDING_ADMISSION_STATUS,
  ULG_REMOTE_TASK_GRAPH_COMPACT_BUFFER_SNAPSHOT_SCHEMA,
  ULG_WORKER_LANE_NATIVE_SURFACE_PRESENTATION_SOURCE_SCHEMA,
  ULG_WORKER_RETAINED_PORTABLE_MATERIALIZATION_CONTRACT_SCHEMA,
  WORKER_RESIDENT_PARTICLE_STATE_COLOR_ROW_FLOATS,
  activeThreeNamespace,
  setActiveThreeNamespace,
  adaptiveCpuSurfaceConfig,
  applyCollectiveOpticalDepthPresentationToGpuTable,
  applyResidentRenderSourceMetadata,
  applySphPresentationCanvasOwnership,
  applySurfaceRenderOrdering,
  assignResidentSurfaceVisibleGpuConsumer,
  averageRenderRowColorSrgb,
  beginSchroederSpatialSuccessorSourceFamilyConsumption,
  buildGgxPrefilteredLatlongMips,
  buildResidentCollectiveOpticalRouteDescriptorSet,
  buildSchroederPressureInterfaceGasCellFieldImportPublicationFromResidentExecution,
  buildSphResidentPressureInterfaceStateSummary,
  canReuseSphNativeSurfaceDrawRenderBridge,
  canonicalMaterialKeyByStableId,
  canonicalizeResidentRenderSurfaceBatchMaterials,
  clamp,
  closureDerivedSurfaceOpticalPresentation,
  cohortRangesFromRenderDomainCounts,
  collectiveOpticalDepthIsosurfacePresentation,
  compactMaterialInterfaceFieldSummary,
  compactPageVisibleGpuReadbackTelemetry,
  compactPhaseVolumeSurfaceStressSubmissionForScene,
  compactResidentBufferLeaseSummary,
  compactResidentSurfaceDrawSurfaces,
  cpuMarchingCubesCellSizeM,
  cpuMarchingCubesRadiusFloorM,
  createContinuousSurfaceBatches,
  createLatestSceneRefreshRequestGate,
  createNativeWebGpuCanvasRenderer,
  createOpticalGpuLookupForSurfaceBatches,
  createOpticalGpuTableForSurfaceBatches,
  createProductEventSurfaceBatches,
  createResidentGpuArtifactRetirementBarrier,
  createResidentMaterialSeedSurfaceBatches,
  createResidentRenderSourceMetadata,
  createSchroederPhaseVolumeAssignmentOverlayFeedbackCacheEntry,
  createSchroederRenderProxyLocalRetainedBufferResolver,
  createSchroederRenderProxyNativeWebGpuExecutor,
  createSphNativeSurfaceCommandFamilyAttestation,
  createSphNativeSurfacePreparedCandidateSubmission,
  createThreeWebGpuExternalIndirectBufferAttribute,
  createThreeWebGpuExternalInterleavedBufferAttribute,
  createThreeWebGpuResidentBridgeMaterialProxy,
  createThreeWebGpuSurfaceBufferMaterialProxy,
  discardSphNativeSurfacePreparedCandidateSubmission,
  emissiveAuthorityValueForSurface,
  emptyBounds,
  estimateNativeMarchingCubesVertexRowsByteLengthForResolution,
  exactPhaseVolumeSurfaceStressSubmissionForScene,
  finiteNumberOrNull,
  hideRenderFieldSurfaceAfterGrace,
  inspectExactSphSpatialGasPressureAuthorityImport,
  isMainThreadResidentSurfaceDrawBridgeMode,
  isNativeWebGpuTextureReadbackUnavailableReason,
  isThreeResidentRenderRowBridgeMode,
  isThreeResidentSurfaceBridgeMode,
  isWebGpuResidentRenderRowBridgeMode,
  makeSurfaceMaterial,
  markMlsMpmResidentExecutionStale,
  materialKeyForSurfaceMaterialId,
  materialPropertiesForSurfaceDescriptor,
  materialPropertiesLookup,
  mergeSameMaterialPhaseSurfaceBatchesForRenderField,
  mlsMpmAmbientPressureEvidenceSignature,
  nativeMarchingCubesRenderFieldResolutionForVertexRowsBudget,
  nativeMarchingCubesVertexRowsBudgetPerSurface,
  nativeSurfaceBackgroundCoverScale,
  nativeSurfaceTemperatureAttachmentIsRequired,
  nativeSurfaceTemperatureDestroyMethodIsAuthenticated,
  normalizePhysicalLawGroups,
  normalizeRenderDomainCounts,
  normalizeRenderDomainId,
  normalizeResidentProductMassAuthorityForPublicationRevalidation,
  normalizeResidentReadbackMode,
  normalizeResidentSurfaceDrawOverlayMode,
  normalizeSphRendererBackend,
  normalizeSphSceneBackgroundColorHex,
  normalizeSphSceneLightingMode,
  normalizeSurfaceRadiusForRenderField,
  nowMs,
  opticalCoverageKey,
  opticalGpuTableBindingLayoutSignature,
  opticalGpuTableBufferContentsEqual,
  opticalParamsFromGpuTableRecord,
  opticalPathLengthMForSurfaceBatch,
  opticalQueryForDescriptor,
  opticalSignatureForMaterial,
  packedNormalRowsCoverCompactPositionPrefix,
  phaseFromGpuPhaseId,
  physicalLawGroupsSignature,
  pressureFeedbackFromGasPressureSummary,
  pressureInterfaceExactAuthoritySignatureId,
  pressureInterfaceForceRowsUploadFields,
  pressureInterfaceGasCellFieldImportBuffer,
  pressureInterfaceGasCellFieldImportEpochIdentity,
  pressureInterfaceGasCellFieldImportGenerationId,
  pressureInterfaceGasCellFieldImportReadyForScene,
  pressureInterfaceRenderStateFields,
  pressureInterfaceRetainedGasCellSource,
  pressureInterfaceSpatialGasSpeciesLedgerFromSummary,
  pressureInterfaceSpatialGasSpeciesLedgerReady,
  publishResidentRenderStateSurfaceDrawRenderBridgeDiagnostics,
  publishResidentSurfaceDrawRenderBridgeDiagnostics,
  publishScenePressureInterfaceGasCellFieldImportSource,
  renderAlphaFromOpticalResponse,
  renderDepthWriteFromOpticalResponse,
  renderDescriptorForSurfaceRecord,
  renderDescriptorOf,
  renderDomainExtractionOptions,
  renderDomainPositionBoundsFromPositions,
  renderFieldBatchNeedsAliasSafeResolution,
  renderKeyForMaterialPhase,
  renderLayerFromOpticalResponse,
  renderOrderFromOpticalResponse,
  residentRenderFieldReadbackModeForSurfaceOverlay,
  residentRenderGasPressureSummary,
  residentSpatialEpochU32,
  residentSurfaceBatchIdentitySignature,
  residentSurfaceBatchOpticalSignature,
  residentSurfaceDrawOrder,
  residentSurfaceDrawPipelineKey,
  resolveExtensionSurfaceRenderBridgePlan,
  resolveMaterialInterfaceSurfaceTablePolicy,
  resolveMlsMpmAmbientPressureEvidence,
  resolveNativeSurfaceTemperatureRetirement,
  resolveOpticalSurfaceVisibility,
  resolveRenderFieldParticleRadiusPolicy,
  resolveRenderFieldSurfaceVisibility,
  resolveRenderRowSphereBridgeContract,
  resolveResidentExtensionSurfaceRendererCapability,
  resolveResidentRenderRowBridgeReadbackPlan,
  resolveResidentSurfaceBufferHandoff,
  resolveResidentSurfaceDrawOverlayPolicy,
  resolveResidentSurfaceVisibleGpuConsumer,
  resolveSchroederNativeSurfaceAdmissionMode,
  resolveSchroederRenderFinalContinuation,
  resolveSchroederRenderProxyBackendSelection,
  resolveSchroederSceneHierarchyQueueOrderedTransfer,
  resolveSphMaterialInterfacePreIntegrationProvenance,
  resolveSphNativeSurfaceDiagnosticDrawPlan,
  resolveSphNativeSurfaceExtractionDeferralPolicy,
  resolveSphNativeWebGpuSurfaceConsumerDebugMode,
  resolveSphNativeWebGpuSurfaceValidationCadence,
  resolveSphSceneCameraPose,
  resolveSphSceneLightingProfile,
  resolveSphScenePixelRatio,
  resolveSphSceneThermalStepOptions,
  resolveSphSceneViewportSize,
  resolveSphSchroederHierarchyContactAdmission,
  resolveSphSurfaceDrawDiagnosticPresentationMode,
  resolveSphSurfaceDrawRefreshContinuityMode,
  resolveSphSurfaceRendererMaterialPolicy,
  resolveSphWorkerLanePolicyAdmission,
  resolveThreeWebGpuPresentationPolicy,
  resolveThreeWebGpuRendererOwnedResidentDevicePolicy,
  resolveThreeWebGpuRendererRequiredLimits,
  resolveThreeWebGpuSurfaceBufferDrawRecords,
  resolveWorkerLaneNativeSurfacePresentationSource,
  resolveWorkerSchedulePresentationDisplayOwner,
  runSphNativeSurfaceCandidateValidationTransaction,
  sameMaterialDomainMergeDiagnosticsFromBatches,
  schroederRenderContinuationRequiresSourceFamily,
  schroederSpatialSuccessorSourceFamiliesFromResidentExecution,
  scopedResidentComputeLaneId,
  selectPressureInterfaceGridForceAdmissionForExecutionMode,
  settleSchroederSpatialEpochBatchEvidence,
  settleSupersededMlsMpmResidentExecutions,
  shouldRetainResidentSurfaceDrawOverlay,
  sphNativeSurfaceCandidatePresentationNumberListsMatch,
  sphResidentRenderRefreshPublicationIsCurrent,
  sphereEmissiveIntensityForTemperature,
  stabilizeRenderRowSphereBridgeMaterial,
  stabilizeSurfaceMeshMaterialForRenderer,
  submitSceneGasCellEosProducerStageForPressureInterface,
  submitSceneSpatialGasLedgerProducerStageForPressureInterface,
  submitSchroederSceneTerminalCleanupBoundary,
  submitSphNativeSurfacePreparedCandidateSubmission,
  summarizeRenderRowSphereBridgeMaterial,
  summarizeSchroederPhaseVolumeAssignmentOverlayFeedback,
  summarizeSchroederPhaseVolumeDiagnosticStatus,
  summarizeThreeWebGpuDeviceLimits,
  surfaceConfigForDescriptor,
  surfaceRadiusMetersFromRenderFieldRadius,
  surfaceRadiusScaleForRenderBatch,
  updateResidentSurfaceDrawRenderBridgeDiagnostics,
  workerLanePresentationHoldsDisplay,
  workerOwnedIsosurfaceDisplayActive,
  workerResidentParticleStateProducerColorRows,
  workerResidentParticleStateProducerSourceCacheDescriptor,
  workerResidentRenderProducerSourceCacheKey
} from './sphPhaseSceneContracts.js';
import {
  setParticlesRecord,
  validateStagedSphNativeSurfaceCandidateForegroundLegacyReadbackRecord
} from './sphSceneStagedOverlayProofAndParticlesRunners.js';
import {
  renderSphResidentSurfaceDrawOverlayRecord
} from './sphSceneOverlayRenderPassRunner.js';
import {
  attachSchroederSceneStepArtifactsRecord,
  compactSchroederSameLevelMechanicsForSceneRecord,
  compactSchroederSuccessorEpochEvidenceForSceneRecord,
  runGenericResidentStepsWithSuccessorRetirementRecord,
  runSchroederSceneResidentStepsRecord
} from './sphSceneSchroederStepRunners.js';
import {
  runResidentGpuRenderFieldPhaseRecord
} from './sphSceneResidentRenderFieldRunner.js';
import {
  buildSphResidentRenderStateRecord,
  runResidentRenderRowBridgePhaseRecord
} from './sphSceneResidentRenderRowAndStateRunner.js';

export {
  resolveSphSceneThermalStepOptions,
  SPH_SCENE_BACKGROUND_COLOR_DEFAULT,
  SPH_SCENE_LIGHTING_MODE_DEFAULT,
  SPH_SCENE_LIGHTING_MODE_DARK_LAB,
  compactPageVisibleGpuReadbackTelemetry,
  pageVisibleProductionHotLoopHostDependencyEvidence,
  normalizeResidentProductMassAuthorityForPublicationRevalidation,
  markMlsMpmResidentExecutionStale,
  settleSupersededMlsMpmResidentExecutions,
  schroederHierarchyArtifactLedgerSettlementEvidence,
  settleSchroederSpatialEpochBatchEvidence,
  SPH_SCENE_LIGHTING_PROFILES,
  ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_SCHEMA,
  ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_READY_STATUS,
  ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_PENDING_ADMISSION_STATUS,
  ULG_REMOTE_TASK_GRAPH_COMPACT_BUFFER_SNAPSHOT_SCHEMA,
  ULG_WORKER_RETAINED_PORTABLE_MATERIALIZATION_CONTRACT_SCHEMA,
  ULG_PRESENTATION_WORKER_RETAINED_COMPACT_SNAPSHOT_EXPORT_SCHEMA,
  ULG_SPH_SCENE_SCHROEDER_PHASE_VOLUME_DIAGNOSTIC_STATUS_SCHEMA,
  ULG_SPH_SCENE_SCHROEDER_PHASE_VOLUME_ASSIGNMENT_OVERLAY_FEEDBACK_SCHEMA,
  ULG_SPH_SCENE_SCHROEDER_RENDER_SOURCE_SCHEMA,
  ULG_SPH_SCENE_SCHROEDER_RENDER_PROXY_DESCRIPTOR_PLAN_SCHEMA,
  ULG_SPH_SCENE_SCHROEDER_RENDER_PROXY_DESCRIPTOR_SCHEMA,
  ULG_SPH_SCENE_SCHROEDER_RENDER_PROXY_VISIBLE_CONSUMER_SCHEMA,
  ULG_SPH_SCENE_SCHROEDER_RENDER_PROXY_DRAW_SOURCE_SCHEMA,
  ULG_SPH_SCENE_SCHROEDER_RENDER_PROXY_BACKEND_SELECTION_SCHEMA,
  ULG_SPH_SCENE_SCHROEDER_RENDER_PROXY_NATIVE_EXECUTOR_SCHEMA,
  ULG_SPH_SCENE_SCHROEDER_SOURCE_KEY_REPLAY_DIAGNOSTICS_SCHEMA,
  SPH_SCHROEDER_RENDER_PROXY_ACTIVE_NODE_FLOATS,
  SPH_SCHROEDER_RENDER_PROXY_AGGREGATE_NODE_FLOATS,
  SPH_SCHROEDER_RENDER_PROXY_NATIVE_CAMERA_FLOATS,
  SPH_SCHROEDER_RENDER_PROXY_NATIVE_BATCH_FLOATS,
  normalizeSphSceneBackgroundColorHex,
  normalizeSphSceneLightingMode,
  resolveSphSceneLightingProfile,
  nativeSurfaceBackgroundCoverScale,
  createSchroederPhaseVolumeAssignmentOverlayFeedbackCacheEntry,
  summarizeSchroederPhaseVolumeAssignmentOverlayFeedback,
  summarizeSchroederPhaseVolumeDiagnosticStatus,
  validateSchroederRenderProxyFinalCommittedFamilyRefs,
  schroederRenderContinuationRequiresSourceFamily,
  schroederSpatialSuccessorSourceFamiliesFromResidentExecution,
  beginSchroederSpatialSuccessorSourceFamilyConsumption,
  createSchroederRenderSourceMetadata,
  createSchroederRenderProxyDescriptorPlan,
  resolveSchroederRenderProxyVisibleConsumer,
  createSchroederRenderProxyDrawSource,
  resolveSchroederRenderProxyBackendSelection,
  createSchroederRenderProxyLocalRetainedBufferResolver,
  createSchroederRenderProxyNativeCameraUniformPayload,
  createSchroederRenderProxyNativeWebGpuExecutor,
  SPH_PHASE_RENDER_MODE,
  SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
  SPH_PHASE_RENDER_ORDER,
  SPH_RENDER_FIELD_VISIBILITY_HYSTERESIS,
  SPH_SURFACE_INACTIVE_GRACE_FRAMES,
  SPH_SURFACE_RADIUS_SCALE_DEFAULT,
  SPH_SPARSE_SURFACE_RADIUS_SCALE_MIN,
  SPH_H2O_LIQUID_CONTINUITY_RADIUS_SCALE_MAX,
  SPH_GAS_CONTINUITY_RADIUS_SCALE_MAX,
  SPH_REACTION_PRODUCT_LIQUID_CONTINUITY_RADIUS_SCALE_MAX,
  SPH_SPARSE_SURFACE_RADIUS_SCALE_MAX_PARTICLES,
  SPH_SPARSE_RENDER_FIELD_RESOLUTION_MIN,
  SPH_CPU_MARCHING_CUBES_RESOLUTION_MIN,
  SPH_CPU_MARCHING_CUBES_RADIUS_FLOOR_CELLS,
  SPH_RENDER_FIELD_RADIUS_FLOOR_CELLS,
  SPH_RENDER_FIELD_RADIUS_FLOOR_MAX_PARTICLES,
  SPH_VAPOR_SURFACE_OPTICAL_DEPTH_SHOW,
  SPH_VAPOR_SURFACE_OPTICAL_DEPTH_HIDE,
  SPH_VAPOR_SURFACE_SCATTER_SHOW_PER_M,
  SPH_DEFAULT_OPTICAL_PATH_LENGTH_M,
  SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
  SPH_RESIDENT_SURFACE_REFRACTION_BACKFACE_DEPTH_FORMAT,
  SPH_RESIDENT_SURFACE_DRAW_OIT_ACCUM_FORMAT,
  SPH_RESIDENT_SURFACE_DRAW_OIT_REVEAL_FORMAT,
  SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY,
  SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS,
  SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_STALE_ERROR_CODE,
  SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_ABSOLUTE_TOLERANCE,
  sphNativeSurfaceCandidatePresentationNumberListsMatch,
  SPH_SURFACE_DRAW_DIAGNOSTIC_MAX_FIELD_CELLS_DEFAULT,
  SPH_SURFACE_DRAW_DIAGNOSTIC_MAX_RESOLUTION_DEFAULT,
  SPH_MATERIAL_INTERFACE_MAX_FIELD_CELLS_DEFAULT,
  SPH_MATERIAL_INTERFACE_MAX_RESOLUTION_DEFAULT,
  SPH_NATIVE_MARCHING_CUBES_MAX_VERTICES_PER_VOXEL,
  SPH_NATIVE_MARCHING_CUBES_VERTEX_ROWS_BYTE_BUDGET_DEFAULT,
  SPH_SCENE_MAX_DEVICE_PIXEL_RATIO,
  workerResidentParticleStateProducerColorRows,
  workerResidentParticleStateProducerSourceCacheDescriptor,
  workerResidentParticleStateProducerSourceCacheKey,
  resolveSphScenePixelRatio,
  normalizeSphRendererBackend,
  createNativeWebGpuCanvasRenderer,
  resolveThreeWebGpuRendererRequiredLimits,
  resolveThreeWebGpuPresentationPolicy,
  summarizeThreeWebGpuDeviceLimits,
  resolveSphSceneViewportSize,
  resolveSphSurfaceRendererMaterialPolicy,
  rendererOwnedCpuRenderRowsFallbackAllowed,
  resolveRenderFieldCpuParityDispersedMediumAdmission,
  SPH_RESIDENT_SURFACE_DRAW_OVERLAY_MODE_DEFAULT,
  resolveSphSurfaceDrawDiagnosticPresentationMode,
  resolveSphSurfaceDrawRefreshContinuityMode,
  resolveSphNativeSurfaceExtractionDeferralPolicy,
  resolveRenderRowSphereBridgeContract,
  resolveResidentRenderRowBridgeReadbackPlan,
  resolveSphNativeWebGpuSurfaceValidationCadence,
  createSphNativeSurfaceCommandFamilyAttestation,
  runSphNativeSurfaceCandidateValidationTransaction,
  resolveThreeWebGpuRendererOwnedResidentDevicePolicy,
  resolveResidentExtensionSurfaceRendererCapability,
  resolveExtensionSurfaceRenderBridgePlan,
  resolveResidentSurfaceBufferHandoff,
  resolveResidentSurfaceVisibleGpuConsumer,
  createThreeWebGpuExternalInterleavedBufferAttribute,
  createThreeWebGpuExternalIndirectBufferAttribute,
  resolveThreeWebGpuSurfaceBufferDrawRecords,
  normalizeResidentSurfaceDrawOverlayMode,
  resolveResidentSurfaceDrawOverlayPolicy,
  residentRenderFieldReadbackModeForSurfaceOverlay,
  selectPressureInterfaceGridForceAdmissionForExecutionMode,
  resolveMlsMpmAmbientPressureEvidence,
  createLatestSceneRefreshRequestGate,
  sphResidentRenderRefreshPublicationIsCurrent,
  resolveSphMaterialInterfacePreIntegrationProvenance,
  createResidentGpuArtifactRetirementBarrier,
  resolveSchroederSceneHierarchyQueueOrderedTransfer,
  submitSchroederSceneTerminalCleanupBoundary,
  mlsMpmAmbientPressureEvidenceSignature,
  buildSchroederSourceKeyReplayDiagnostics,
  inspectExactSphSpatialGasPressureAuthorityImport,
  pressureInterfaceGasCellFieldImportReadyForScene,
  selectSchroederPressureInterfaceGasCellFieldImportFromResidentExecution,
  buildSchroederPressureInterfaceGasCellFieldImportPublicationFromResidentExecution,
  submitSceneSpatialGasLedgerProducerStageForPressureInterface,
  submitSceneGasCellEosProducerStageForPressureInterface,
  publishScenePressureInterfaceGasCellFieldImportSource,
  buildSphResidentPressureInterfaceStateSummary,
  SPH_RESIDENT_SURFACE_DRAW_OIT_COMPOSITE_WGSL,
  SPH_RESIDENT_RENDER_ROW_OVERLAY_WGSL,
  SPH_SCHROEDER_RENDER_PROXY_NATIVE_WGSL,
  SPH_WORKER_OWNED_ISOSURFACE_FIELD_RESOLUTION,
  SPH_NATIVE_RENDER_FIELD_TOTAL_CELLS_BUDGET_DEFAULT,
  estimateNativeMarchingCubesVertexRowsByteLengthForResolution,
  nativeMarchingCubesVertexRowsBudgetPerSurface,
  nativeMarchingCubesRenderFieldResolutionForVertexRowsBudget,
  normalizeSurfaceRadiusForRenderField,
  surfaceRadiusMetersFromRenderFieldRadius,
  cpuMarchingCubesCellSizeM,
  cpuMarchingCubesRadiusFloorM,
  emissiveAuthorityValueForSurface,
  buildResidentCollectiveOpticalRouteDescriptorSet,
  residentRenderGasPressureSummary,
  applyResidentWaterVaporOpticalStateToSurfaceBatches,
  materialKeyForSurfaceMaterialId,
  renderDescriptorForSurfaceRecord,
  canonicalizeResidentRenderSurfaceBatchMaterials,
  materialPropertiesForSurfaceDescriptor,
  stableSurfaceRenderOrder,
  surfaceObjectRenderOrder,
  resolveRenderFieldSurfaceVisibility,
  hideRenderFieldSurfaceAfterGrace,
  resolveOpticalSurfaceVisibility,
  closureDerivedSurfaceOpticalPresentation,
  collectiveOpticalDepthIsosurfacePresentation,
  sphereEmissiveIntensityForTemperature,
  renderAlphaFromOpticalResponse,
  hasAdmittedClosureRefraction,
  renderDepthWriteFromOpticalResponse,
  renderLayerFromOpticalResponse,
  renderOrderFromOpticalResponse,
  residentSurfaceDrawOrder,
  residentSurfaceDrawPipelineKey,
  resolveSphNativeSurfaceDiagnosticDrawPlan,
  ULG_WORKER_LANE_NATIVE_SURFACE_PRESENTATION_SOURCE_SCHEMA,
  resolveWorkerLaneNativeSurfacePresentationSource,
  createResidentRenderSourceMetadata,
  applyResidentRenderSourceMetadata,
  createThreeWebGpuResidentBridgeMaterialProxy,
  stabilizeSurfaceMeshMaterialForRenderer,
  buildGgxPrefilteredLatlongMips,
  stabilizeRenderRowSphereBridgeMaterial,
  summarizeRenderRowSphereBridgeMaterial,
  opticalPathLengthMForSurfaceBatch,
  createContinuousSurfaceBatches,
  createResidentMaterialSeedSurfaceBatches,
  mergeSameMaterialPhaseSurfaceBatchesForRenderField,
  createProductEventSurfaceBatches,
  createOpticalGpuTableForSurfaceBatches,
  applyCollectiveOpticalDepthPresentationToGpuTable,
  createOpticalGpuLookupForSurfaceBatches,
  residentSurfaceBatchIdentitySignature,
  residentSurfaceBatchOpticalSignature,
  opticalGpuTableBindingLayoutSignature,
  opticalGpuTableBufferContentsEqual,
  canReuseSphNativeSurfaceDrawRenderBridge,
  shouldRetainResidentSurfaceDrawOverlay,
  surfaceRadiusScaleForRenderBatch,
  resolveRenderFieldParticleRadiusPolicy,
  renderFieldBatchNeedsAliasSafeResolution,
  packedNormalRowsCoverCompactPositionPrefix,
  resolveSchroederNativeSurfaceAdmissionMode,
  resolveSphSchroederHierarchyContactAdmission,
  resolveSphWorkerLanePolicyAdmission,
  nativeSurfaceTemperatureDestroyMethodIsAuthenticated,
  nativeSurfaceTemperatureAttachmentIsRequired,
  resolveNativeSurfaceTemperatureRetirement,
  resolveSphSceneCameraPose,
  applySphPresentationCanvasOwnership,
  workerOwnedIsosurfaceDisplayActive,
  workerLanePresentationHoldsDisplay,
  resolveWorkerSchedulePresentationDisplayOwner
} from './sphPhaseSceneContracts.js';

export function createSphPhaseScene(container, {
  // Opt-in per-stage mechanics tracing (sphStageMechanicsTracer.js). Off by
  // default: every snapshot is an extra submit plus a fixed-size map, which
  // serializes the post-mechanics stage pipeline.
  stageMechanicsTraceEnabled = false,
  boxEdgeM = 10,
  boxDimsM = null,
  surfaceRadiusM = null,
  surfaceRadiusScale = SPH_SURFACE_RADIUS_SCALE_DEFAULT,
  preserveDrawingBuffer = false,
  rendererBackend = 'webgl',
  rendererWebGpuPresentation = SPH_THREE_WEBGPU_RENDERER_PRESENTATION_ENABLED,
  rendererWebGpuResidentDevice = SPH_THREE_WEBGPU_RENDERER_OWNED_RESIDENT_DEVICE_ENABLED,
  rendererWebGpuPresentationUnsafe = false,
  rendererWebGpuSurfaceBufferPresentation = SPH_THREE_WEBGPU_SURFACE_BUFFER_PRESENTATION_ENABLED,
  rendererWebGpuDeviceResult = null,
  preferWebGpuOpticalLookup = true,
  residentGpuTimestampProfiling = false,
  emitResidentRenderProgressConsole = false,
  // FIELD-0. Route the visible render field through the particle-parallel
  // source-local splat instead of the dense per-cell gather. On by default as
  // of 2026-07-26: parity against the gather is verified numerically, and the
  // swap is now measured rather than assumed -- device render-field cost per
  // build 24.3 ms dense versus 3.8 ms splat, renderRefreshTotalMs 40.8 versus
  // 16.7, identical 466,033-triangle output, n=15. Pass false to force the
  // dense gather; the splat also falls back to it internally on any refusal.
  sourceLocalRenderField = true,
  nativeRenderFieldMaxTotalCells = null,
  nativeMarchingCubesVertexRowsByteBudget = null,
  residentSurfaceDrawOverlay = SPH_RESIDENT_SURFACE_DRAW_OVERLAY_MODE_DEFAULT,
  residentSurfaceDrawDiagnosticMode = 'auto',
  backgroundColor = SPH_SCENE_BACKGROUND_COLOR_DEFAULT,
  lightingMode = SPH_SCENE_LIGHTING_MODE_DEFAULT,
  nativeSurfacePixelValidation = false,
  workerOffscreenPresentation = false,
  presentationPlaying = false,
  workerParticleOverlay = false,
  renderOwnershipPolicy = null,
  materialInterfaceSurfaceTablePolicy = null,
  residentAuthorityHost = null,
  a6PeerRelayUrl = '',
  a6PeerRoomId = '',
  a6PeerIceServers = [],
  a6PeerIceTransportPolicy = 'all',
  cameraPositionNormalized = null,
  cameraTargetNormalized = null,
  navigatorRef = globalThis.navigator
} = {}) {
  const surfaceBatchStateRunnerCtx = {
    get FIELD_PADDING() { return FIELD_PADDING; },
    get RESIDENT_RENDER_FIELD_MAX_RESOLUTION() { return RESIDENT_RENDER_FIELD_MAX_RESOLUTION; },
    get SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE() { return SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE; },
    get SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT() { return SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT; },
    get SPH_RENDER_FIELD_RADIUS_FLOOR_CELLS() { return SPH_RENDER_FIELD_RADIUS_FLOOR_CELLS; },
    get SPH_RENDER_FIELD_RADIUS_FLOOR_MAX_PARTICLES() { return SPH_RENDER_FIELD_RADIUS_FLOOR_MAX_PARTICLES; },
    get SPH_SPARSE_RENDER_FIELD_RESOLUTION_MIN() { return SPH_SPARSE_RENDER_FIELD_RESOLUTION_MIN; },
    get Three() { return Three; },
    get adaptiveCpuSurfaceConfig() { return adaptiveCpuSurfaceConfig; },
    get ambientLight() { return ambientLight; },
    get animate() { return animate; },
    get applyCollectiveOpticalDepthPresentationToGpuTable() { return applyCollectiveOpticalDepthPresentationToGpuTable; },
    get applySceneEnvironmentFromBackgroundImage() { return applySceneEnvironmentFromBackgroundImage; },
    get box() { return box; },
    get buildResidentCollectiveOpticalRouteDescriptorSet() { return buildResidentCollectiveOpticalRouteDescriptorSet; },
    get buildSphRenderMaterialMap() { return buildSphRenderMaterialMap; },
    get camera() { return camera; },
    get canonicalMaterialKeyByStableId() { return canonicalMaterialKeyByStableId; },
    get canonicalizeResidentRenderSurfaceBatchMaterials() { return canonicalizeResidentRenderSurfaceBatchMaterials; },
    get captureResidentRenderSurfaceState() { return captureResidentRenderSurfaceState; },
    get clampSurfaceMeshToContainer() { return clampSurfaceMeshToContainer; },
    get closureDerivedSurfaceOpticalPresentation() { return closureDerivedSurfaceOpticalPresentation; },
    get collectiveOpticalDepthIsosurfacePresentation() { return collectiveOpticalDepthIsosurfacePresentation; },
    get collectiveOpticalRouteDescriptors() { return collectiveOpticalRouteDescriptors; },
    get configuredRetainedGpuBufferHandoff() { return configuredRetainedGpuBufferHandoff; },
    get configuredWorkerOffscreenPresentation() { return configuredWorkerOffscreenPresentation; },
    get container() { return container; },
    get controls() { return controls; },
    get cpuMarchingCubesCellSizeM() { return cpuMarchingCubesCellSizeM; },
    get cpuSurfaceRadiusForBatch() { return cpuSurfaceRadiusForBatch; },
    get createOpticalGpuLookupForSurfaceBatches() { return createOpticalGpuLookupForSurfaceBatches; },
    get createOpticalGpuTableForSurfaceBatches() { return createOpticalGpuTableForSurfaceBatches; },
    get createProductEventSurfaceBatches() { return createProductEventSurfaceBatches; },
    get createRenderFieldSurfaceTableForBatches() { return createRenderFieldSurfaceTableForBatches; },
    get createRenderFieldSurfaceTableForBatchesHelper() { return createRenderFieldSurfaceTableForBatchesHelper; },
    get createResidentMaterialSeedSurfaceBatches() { return createResidentMaterialSeedSurfaceBatches; },
    get createResidentRenderSurfaceBatches() { return createResidentRenderSurfaceBatches; },
    get createResidentRenderSurfaceBatchesHelper() { return createResidentRenderSurfaceBatchesHelper; },
    get createResidentRenderSurfaceState() { return createResidentRenderSurfaceState; },
    get currentMaterialProperties() { return currentMaterialProperties; },
    get currentRenderDomainCounts() { return currentRenderDomainCounts; },
    get currentWorkerOffscreenPresentationStatus() { return currentWorkerOffscreenPresentationStatus; },
    get currentWorkerOffscreenRenderRowsStatus() { return currentWorkerOffscreenRenderRowsStatus; },
    get currentWorkerOffscreenResidentStageStatus() { return currentWorkerOffscreenResidentStageStatus; },
    get currentWorkerOffscreenRetainedGpuBufferHandoffStatus() { return currentWorkerOffscreenRetainedGpuBufferHandoffStatus; },
    get diagnosticRenderFieldResolutionForBudget() { return diagnosticRenderFieldResolutionForBudget; },
    get emissiveAuthorityValueForSurface() { return emissiveAuthorityValueForSurface; },
    get emptyBounds() { return emptyBounds; },
    get enableThreeWebGpuResidentDevice() { return enableThreeWebGpuResidentDevice; },
    get ensureSurface() { return ensureSurface; },
    get fill() { return fill; },
    get forceViewportRefreshBurst() { return forceViewportRefreshBurst; },
    get gridMaterials() { return gridMaterials; },
    get hemisphereLight() { return hemisphereLight; },
    get hideSurfaceAfterGrace() { return hideSurfaceAfterGrace; },
    get invalidateSphNativeWebGpuSurfaceFrame() { return invalidateSphNativeWebGpuSurfaceFrame; },
    get key() { return key; },
    get lastPostedPreviewAppearanceSignature() { return lastPostedPreviewAppearanceSignature; },
    set lastPostedPreviewAppearanceSignature(value) { lastPostedPreviewAppearanceSignature = value; },
    get lastPostedPreviewViewProjection() { return lastPostedPreviewViewProjection; },
    set lastPostedPreviewViewProjection(value) { lastPostedPreviewViewProjection = value; },
    get markCurrentRenderFieldSurfaceBoundsDiagnostic() { return markCurrentRenderFieldSurfaceBoundsDiagnostic; },
    get markSurfaceActive() { return markSurfaceActive; },
    get materialInterfaceSeedSourcesFromResidentParticleState() { return materialInterfaceSeedSourcesFromResidentParticleState; },
    get materialKeyForSurfaceMaterialId() { return materialKeyForSurfaceMaterialId; },
    get materialPropertiesForSurfaceDescriptor() { return materialPropertiesForSurfaceDescriptor; },
    get materialPropertiesLookup() { return materialPropertiesLookup; },
    get mergeSameMaterialPhaseSurfaceBatchesForRenderField() { return mergeSameMaterialPhaseSurfaceBatchesForRenderField; },
    get mlsMpmResidentExecutionGeneration() { return mlsMpmResidentExecutionGeneration; },
    get mlsMpmResidentStep() { return mlsMpmResidentStep; },
    get mlsMpmResidentSteps() { return mlsMpmResidentSteps; },
    get nativeRenderFieldMaxTotalCells() { return nativeRenderFieldMaxTotalCells; },
    get nativeSurfaceCameraDirty() { return nativeSurfaceCameraDirty; },
    set nativeSurfaceCameraDirty(value) { nativeSurfaceCameraDirty = value; },
    get nativeSurfaceStateDirty() { return nativeSurfaceStateDirty; },
    set nativeSurfaceStateDirty(value) { nativeSurfaceStateDirty = value; },
    get navigatorRef() { return navigatorRef; },
    get normalizeRenderDomainId() { return normalizeRenderDomainId; },
    get normalizeSphSceneBackgroundColorHex() { return normalizeSphSceneBackgroundColorHex; },
    get normalizeSphSceneLightingMode() { return normalizeSphSceneLightingMode; },
    get normalizeSurfaceRadiusForRenderField() { return normalizeSurfaceRadiusForRenderField; },
    get nowMs() { return nowMs; },
    get opticalCoverageKey() { return opticalCoverageKey; },
    get opticalGpuLookup() { return opticalGpuLookup; },
    set opticalGpuLookup(value) { opticalGpuLookup = value; },
    get opticalGpuLookupGeneration() { return opticalGpuLookupGeneration; },
    set opticalGpuLookupGeneration(value) { opticalGpuLookupGeneration = value; },
    get opticalGpuTable() { return opticalGpuTable; },
    set opticalGpuTable(value) { opticalGpuTable = value; },
    get opticalParamsFromGpuTableRecord() { return opticalParamsFromGpuTableRecord; },
    get opticalQueryForDescriptor() { return opticalQueryForDescriptor; },
    get opticalTableCoversSurfaceBatches() { return opticalTableCoversSurfaceBatches; },
    get opticalTableMatchesMaterialBankWarmInputs() { return opticalTableMatchesMaterialBankWarmInputs; },
    get phaseFromGpuPhaseId() { return phaseFromGpuPhaseId; },
    get publishRendererInitStatus() { return publishRendererInitStatus; },
    get publishResidentGpuWorkInFlight() { return publishResidentGpuWorkInFlight; },
    get publishSphResidentRenderRefreshSchedulerState() { return publishSphResidentRenderRefreshSchedulerState; },
    get radiusScale() { return radiusScale; },
    get rebuildOpticalStateForSurfaceBatches() { return rebuildOpticalStateForSurfaceBatches; },
    get refEdgeM() { return refEdgeM; },
    get refreshSphResidentRenderStateUnserialized() { return refreshSphResidentRenderStateUnserialized; },
    get refreshViewportAndOverlay() { return refreshViewportAndOverlay; },
    get releaseThreeSurfaceSuppression() { return releaseThreeSurfaceSuppression; },
    get renderDepthWriteFromOpticalResponse() { return renderDepthWriteFromOpticalResponse; },
    get renderDescriptorForSurfaceRecord() { return renderDescriptorForSurfaceRecord; },
    get renderDescriptorOf() { return renderDescriptorOf; },
    get renderDomainExtractionOptions() { return renderDomainExtractionOptions; },
    get renderFieldBatchNeedsAliasSafeResolution() { return renderFieldBatchNeedsAliasSafeResolution; },
    get renderKeyForMaterialPhase() { return renderKeyForMaterialPhase; },
    get renderLayerFromOpticalResponse() { return renderLayerFromOpticalResponse; },
    get renderOrderFromOpticalResponse() { return renderOrderFromOpticalResponse; },
    get renderSceneFrame() { return renderSceneFrame; },
    get renderSphResidentSurfaceDrawOverlay() { return renderSphResidentSurfaceDrawOverlay; },
    get renderer() { return renderer; },
    get rendererBackendName() { return rendererBackendName; },
    get rendererInitError() { return rendererInitError; },
    set rendererInitError(value) { rendererInitError = value; },
    get rendererInitStatus() { return rendererInitStatus; },
    set rendererInitStatus(value) { rendererInitStatus = value; },
    get rendererReady() { return rendererReady; },
    set rendererReady(value) { rendererReady = value; },
    get requestCachedOpticalGpuDevice() { return requestCachedOpticalGpuDevice; },
    get requestedRendererBackend() { return requestedRendererBackend; },
    get residentGpuArtifactRetirementBarrier() { return residentGpuArtifactRetirementBarrier; },
    get residentGpuRefreshInFlightCount() { return residentGpuRefreshInFlightCount; },
    get residentGpuSubmissionPaused() { return residentGpuSubmissionPaused; },
    get residentGpuWorkInFlightCount() { return residentGpuWorkInFlightCount; },
    set residentGpuWorkInFlightCount(value) { residentGpuWorkInFlightCount = value; },
    get residentSurfaceBatchIdentitySignature() { return residentSurfaceBatchIdentitySignature; },
    get residentSurfaceBatchOpticalSignature() { return residentSurfaceBatchOpticalSignature; },
    get residentSurfaceDrawBackgroundClearValue() { return residentSurfaceDrawBackgroundClearValue; },
    get resolveOpticalSurfaceVisibility() { return resolveOpticalSurfaceVisibility; },
    get resolveRenderFieldParticleRadiusPolicy() { return resolveRenderFieldParticleRadiusPolicy; },
    get resolveRenderFieldSurfaceVisibility() { return resolveRenderFieldSurfaceVisibility; },
    get resolveResidentExtensionSurfaceRendererCapability() { return resolveResidentExtensionSurfaceRendererCapability; },
    get resolveSceneSurfaceMaterialRenderPolicy() { return resolveSceneSurfaceMaterialRenderPolicy; },
    get resolveSphSceneLightingProfile() { return resolveSphSceneLightingProfile; },
    get resolveThreeWebGpuRendererOwnedResidentDevicePolicy() { return resolveThreeWebGpuRendererOwnedResidentDevicePolicy; },
    get resolveWorkerBackgroundImageUrl() { return resolveWorkerBackgroundImageUrl; },
    get resolvedMaterialInterfaceSurfaceTablePolicy() { return resolvedMaterialInterfaceSurfaceTablePolicy; },
    get retainedSurfaceMeshBoundsStatus() { return retainedSurfaceMeshBoundsStatus; },
    get running() { return running; },
    get scene() { return scene; },
    get sceneBackgroundColorHex() { return sceneBackgroundColorHex; },
    set sceneBackgroundColorHex(value) { sceneBackgroundColorHex = value; },
    get sceneBackgroundImageUrl() { return sceneBackgroundImageUrl; },
    set sceneBackgroundImageUrl(value) { sceneBackgroundImageUrl = value; },
    get sceneLightingMode() { return sceneLightingMode; },
    set sceneLightingMode(value) { sceneLightingMode = value; },
    get sceneLightingProfile() { return sceneLightingProfile; },
    set sceneLightingProfile(value) { sceneLightingProfile = value; },
    get scheduleEnvironmentMap() { return scheduleEnvironmentMap; },
    get setBackgroundColor() { return setBackgroundColor; },
    get settleSphResidentRenderRefreshWaiters() { return settleSphResidentRenderRefreshWaiters; },
    get sphDispersedMediumOpticalClosureTable() { return sphDispersedMediumOpticalClosureTable; },
    get sphGpuParticleState() { return sphGpuParticleState; },
    get sphReactionTable() { return sphReactionTable; },
    get sphResidentRenderRefreshActive() { return sphResidentRenderRefreshActive; },
    set sphResidentRenderRefreshActive(value) { sphResidentRenderRefreshActive = value; },
    get sphResidentRenderRefreshPublicationIsCurrent() { return sphResidentRenderRefreshPublicationIsCurrent; },
    get sphResidentRenderRefreshQueuedLatest() { return sphResidentRenderRefreshQueuedLatest; },
    set sphResidentRenderRefreshQueuedLatest(value) { sphResidentRenderRefreshQueuedLatest = value; },
    get sphResidentRenderRefreshReplacedCount() { return sphResidentRenderRefreshReplacedCount; },
    set sphResidentRenderRefreshReplacedCount(value) { sphResidentRenderRefreshReplacedCount = value; },
    get sphResidentRenderRefreshSerial() { return sphResidentRenderRefreshSerial; },
    set sphResidentRenderRefreshSerial(value) { sphResidentRenderRefreshSerial = value; },
    get sphResidentRenderSurfaceState() { return sphResidentRenderSurfaceState; },
    set sphResidentRenderSurfaceState(value) { sphResidentRenderSurfaceState = value; },
    get sphResidentSurfaceDrawRenderBridge() { return sphResidentSurfaceDrawRenderBridge; },
    get sphereEmissiveIntensityForTemperature() { return sphereEmissiveIntensityForTemperature; },
    get startSphResidentRenderRefreshRequest() { return startSphResidentRenderRefreshRequest; },
    get streamPreviewCameraIfLivePreviewOwnsDisplay() { return streamPreviewCameraIfLivePreviewOwnsDisplay; },
    get summarizeSphResidentParticleUploadWebGpu() { return summarizeSphResidentParticleUploadWebGpu; },
    get summarizeThreeWebGpuDeviceLimits() { return summarizeThreeWebGpuDeviceLimits; },
    get surfaceConfigForDescriptor() { return surfaceConfigForDescriptor; },
    get surfaceRadiusM() { return surfaceRadiusM; },
    get surfaceRadiusMetersFromRenderFieldRadius() { return surfaceRadiusMetersFromRenderFieldRadius; },
    get surfaceRadiusScaleForRenderBatch() { return surfaceRadiusScaleForRenderBatch; },
    get surfaces() { return surfaces; },
    get threeWebGpuRendererRequiredLimits() { return threeWebGpuRendererRequiredLimits; },
    get workerOffscreenNativeSurfaceAppearance() { return workerOffscreenNativeSurfaceAppearance; },
    get workerOffscreenPresentationBridge() { return workerOffscreenPresentationBridge; },
    get workerOffscreenViewProjectionMatrix() { return workerOffscreenViewProjectionMatrix; },
    get workerSchroederLaneState() { return workerSchroederLaneState; }
  };

  const workerLaneScheduleRunnerCtx = {
    get SCHROEDER_PROSPECTIVE_DYNAMIC_LAW_TRANSITION_KIND() { return SCHROEDER_PROSPECTIVE_DYNAMIC_LAW_TRANSITION_KIND; },
    get a6PeerIceServers() { return a6PeerIceServers; },
    get a6PeerIceTransportPolicy() { return a6PeerIceTransportPolicy; },
    get a6PeerRelayUrl() { return a6PeerRelayUrl; },
    get a6PeerRoomId() { return a6PeerRoomId; },
    get commitWorkerLaneSpatialKeyChurnCumulativeTotals() { return commitWorkerLaneSpatialKeyChurnCumulativeTotals; },
    get createSchroederTargetScheduleAuthority() { return createSchroederTargetScheduleAuthority; },
    get createSchroederTargetScheduleConfiguration() { return createSchroederTargetScheduleConfiguration; },
    get createSchroederTargetScheduleProviderAuthority() { return createSchroederTargetScheduleProviderAuthority; },
    get createSchroederWorkerHierarchyConfig() { return createSchroederWorkerHierarchyConfig; },
    get createSchroederWorkerResidentStepOptions() { return createSchroederWorkerResidentStepOptions; },
    get createWarmClosureMissBridge() { return createWarmClosureMissBridge; },
    get createWorkerLaneSpatialKeyChurnCumulativeTotals() { return createWorkerLaneSpatialKeyChurnCumulativeTotals; },
    get currentMaterialProperties() { return currentMaterialProperties; },
    get currentNuclearCherenkovSources() { return currentNuclearCherenkovSources; },
    get estimateSchroederWorkerLaneSeedUploadBytes() { return estimateSchroederWorkerLaneSeedUploadBytes; },
    get isExactQuiescentSphReactionTable() { return isExactQuiescentSphReactionTable; },
    get nowMs() { return nowMs; },
    get residentAuthorityHost() { return residentAuthorityHost; },
    get resolveWorkerSchedulePresentationDisplayOwner() { return resolveWorkerSchedulePresentationDisplayOwner; },
    get runSchroederWorkerLaneScheduleWithAuthority() { return runSchroederWorkerLaneScheduleWithAuthority; },
    get scene() { return scene; },
    get schroederParticleGasLedgerActionableForResidentStepOptions() { return schroederParticleGasLedgerActionableForResidentStepOptions; },
    get schroederTargetScheduleSuccessorGasBoundaryActionable() { return schroederTargetScheduleSuccessorGasBoundaryActionable; },
    get schroederTargetScheduleSuccessorReactionExecutionRequired() { return schroederTargetScheduleSuccessorReactionExecutionRequired; },
    get stageMechanicsTraceEnabled() { return stageMechanicsTraceEnabled; },
    get startLiveClientDerivationPeerMesh() { return startLiveClientDerivationPeerMesh; },
    get terminalWorkerOffscreenBridgeFailure() { return terminalWorkerOffscreenBridgeFailure; },
    get waitForWorkerLaneCommittedPresentation() { return waitForWorkerLaneCommittedPresentation; },
    get waitForWorkerLaneScheduleTerminal() { return waitForWorkerLaneScheduleTerminal; },
    get waitForWorkerLaneSeedTerminal() { return waitForWorkerLaneSeedTerminal; },
    get workerLaneFailClosedReasonFromStatus() { return workerLaneFailClosedReasonFromStatus; },
    get workerLaneFallbackError() { return workerLaneFallbackError; },
    get workerLaneNativeSurfacePresentationRequested() { return workerLaneNativeSurfacePresentationRequested; },
    get workerLaneSeedLineageFromUpload() { return workerLaneSeedLineageFromUpload; },
    get workerLaneSpatialKeyChurnCumulativeSnapshot() { return workerLaneSpatialKeyChurnCumulativeSnapshot; },
    get workerOffscreenPresentationBridge() { return workerOffscreenPresentationBridge; },
    get workerOffscreenRetainedStageOutputRenderRequest() { return workerOffscreenRetainedStageOutputRenderRequest; },
    get workerSchroederLaneBridgeReference() { return workerSchroederLaneBridgeReference; },
    set workerSchroederLaneBridgeReference(value) { workerSchroederLaneBridgeReference = value; },
    get workerSchroederLaneScheduleSequence() { return workerSchroederLaneScheduleSequence; },
    set workerSchroederLaneScheduleSequence(value) { workerSchroederLaneScheduleSequence = value; },
    get workerSchroederLaneSequence() { return workerSchroederLaneSequence; },
    set workerSchroederLaneSequence(value) { workerSchroederLaneSequence = value; },
    get workerSchroederLaneState() { return workerSchroederLaneState; },
    set workerSchroederLaneState(value) { workerSchroederLaneState = value; },
    get workerSchroederSceneIncarnation() { return workerSchroederSceneIncarnation; }
  };

  const workerOffscreenContinuationCtx = {
    get TERMINAL_WORKER_PRESENTATION_FAILURE_RE() { return TERMINAL_WORKER_PRESENTATION_FAILURE_RE; },
    get ULG_PRESENTATION_WORKER_RETAINED_COMPACT_SNAPSHOT_EXPORT_SCHEMA() { return ULG_PRESENTATION_WORKER_RETAINED_COMPACT_SNAPSHOT_EXPORT_SCHEMA; },
    get ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_READY_STATUS() { return ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_READY_STATUS; },
    get ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_SCHEMA() { return ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_CANDIDATE_SCHEMA; },
    get ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_PENDING_ADMISSION_STATUS() { return ULG_PRESENTATION_WORKER_RETAINED_STATE_PROMOTION_PENDING_ADMISSION_STATUS; },
    get ULG_REMOTE_TASK_GRAPH_COMPACT_BUFFER_SNAPSHOT_SCHEMA() { return ULG_REMOTE_TASK_GRAPH_COMPACT_BUFFER_SNAPSHOT_SCHEMA; },
    get ULG_RESIDENT_STATE_COMMIT_ADMISSION_SCHEMA() { return ULG_RESIDENT_STATE_COMMIT_ADMISSION_SCHEMA; },
    get activeSchroederRenderProxyRetainedBufferLeases() { return activeSchroederRenderProxyRetainedBufferLeases; },
    get applySphPresentationCanvasOwnership() { return applySphPresentationCanvasOwnership; },
    get buildWorkerOffscreenRetainedStateContinuationSignature() { return buildWorkerOffscreenRetainedStateContinuationSignature; },
    get buildWorkerOffscreenRetainedStatePromotionAdmissionSignature() { return buildWorkerOffscreenRetainedStatePromotionAdmissionSignature; },
    get compactWorkerOffscreenResidentStageStatus() { return compactWorkerOffscreenResidentStageStatus; },
    get currentMaterialProperties() { return currentMaterialProperties; },
    get currentWorkerOffscreenPresentationStatus() { return currentWorkerOffscreenPresentationStatus; },
    get currentWorkerOffscreenRenderRowsStatus() { return currentWorkerOffscreenRenderRowsStatus; },
    get currentWorkerOffscreenResidentStageStatus() { return currentWorkerOffscreenResidentStageStatus; },
    get currentWorkerOffscreenRetainedCompactSnapshotStatus() { return currentWorkerOffscreenRetainedCompactSnapshotStatus; },
    get currentWorkerOffscreenRetainedStateContinuationStatus() { return currentWorkerOffscreenRetainedStateContinuationStatus; },
    get currentWorkerOffscreenRetainedStatePromotionAdmission() { return currentWorkerOffscreenRetainedStatePromotionAdmission; },
    get currentWorkerOffscreenRetainedStatePromotionCandidate() { return currentWorkerOffscreenRetainedStatePromotionCandidate; },
    get destroyCapturedMlsMpmResidentExecutionArtifacts() { return destroyCapturedMlsMpmResidentExecutionArtifacts; },
    get destroyMlsMpmResidentStepBuffers() { return destroyMlsMpmResidentStepBuffers; },
    get destroyMlsMpmResidentStepsBuffers() { return destroyMlsMpmResidentStepsBuffers; },
    get dims() { return dims; },
    get height() { return height; },
    get isMainThreadResidentSurfaceDrawBridgeMode() { return isMainThreadResidentSurfaceDrawBridgeMode; },
    get maybeAdmitWorkerOffscreenRetainedStatePromotionCandidate() { return maybeAdmitWorkerOffscreenRetainedStatePromotionCandidate; },
    get maybeRequestWorkerOffscreenRetainedCompactSnapshotExport() { return maybeRequestWorkerOffscreenRetainedCompactSnapshotExport; },
    get maybeRunWorkerOffscreenResidentStageChainAuto() { return maybeRunWorkerOffscreenResidentStageChainAuto; },
    get maybeRunWorkerOffscreenRetainedStateContinuation() { return maybeRunWorkerOffscreenRetainedStateContinuation; },
    get mlsMpmG2pReconstruction() { return mlsMpmG2pReconstruction; },
    set mlsMpmG2pReconstruction(value) { mlsMpmG2pReconstruction = value; },
    set mlsMpmG2pReconstructionSignature(value) { mlsMpmG2pReconstructionSignature = value; },
    get mlsMpmGpuParticleSignature() { return mlsMpmGpuParticleSignature; },
    get mlsMpmGpuParticleState() { return mlsMpmGpuParticleState; },
    get mlsMpmGridUpdate() { return mlsMpmGridUpdate; },
    set mlsMpmGridUpdate(value) { mlsMpmGridUpdate = value; },
    set mlsMpmGridUpdateSignature(value) { mlsMpmGridUpdateSignature = value; },
    get mlsMpmP2gGridProjection() { return mlsMpmP2gGridProjection; },
    set mlsMpmP2gGridProjection(value) { mlsMpmP2gGridProjection = value; },
    set mlsMpmP2gGridProjectionSignature(value) { mlsMpmP2gGridProjectionSignature = value; },
    get mlsMpmResidentExecutionGeneration() { return mlsMpmResidentExecutionGeneration; },
    set mlsMpmResidentExecutionGeneration(value) { mlsMpmResidentExecutionGeneration = value; },
    get mlsMpmResidentExecutionGenerationHandoffPromise() { return mlsMpmResidentExecutionGenerationHandoffPromise; },
    set mlsMpmResidentExecutionGenerationHandoffPromise(value) { mlsMpmResidentExecutionGenerationHandoffPromise = value; },
    get mlsMpmResidentExecutionGenerationHandoffSerial() { return mlsMpmResidentExecutionGenerationHandoffSerial; },
    set mlsMpmResidentExecutionGenerationHandoffSerial(value) { mlsMpmResidentExecutionGenerationHandoffSerial = value; },
    get mlsMpmResidentPublicationRequestGate() { return mlsMpmResidentPublicationRequestGate; },
    get mlsMpmResidentStep() { return mlsMpmResidentStep; },
    set mlsMpmResidentStep(value) { mlsMpmResidentStep = value; },
    set mlsMpmResidentStepSignature(value) { mlsMpmResidentStepSignature = value; },
    get mlsMpmResidentSteps() { return mlsMpmResidentSteps; },
    set mlsMpmResidentSteps(value) { mlsMpmResidentSteps = value; },
    set mlsMpmResidentStepsSignature(value) { mlsMpmResidentStepsSignature = value; },
    get nowMs() { return nowMs; },
    get pendingMlsMpmResidentStep() { return pendingMlsMpmResidentStep; },
    set pendingMlsMpmResidentStep(value) { pendingMlsMpmResidentStep = value; },
    get pendingMlsMpmResidentSteps() { return pendingMlsMpmResidentSteps; },
    set pendingMlsMpmResidentSteps(value) { pendingMlsMpmResidentSteps = value; },
    get pendingSchroederSuccessorRetirementCleanups() { return pendingSchroederSuccessorRetirementCleanups; },
    get pressureInterfaceGasCellFieldImportBuffer() { return pressureInterfaceGasCellFieldImportBuffer; },
    get publishWorkerOffscreenRenderRowsStatus() { return publishWorkerOffscreenRenderRowsStatus; },
    get publishWorkerOffscreenResidentStageChainAutoStatus() { return publishWorkerOffscreenResidentStageChainAutoStatus; },
    get publishWorkerOffscreenResidentStageStatus() { return publishWorkerOffscreenResidentStageStatus; },
    get publishWorkerOffscreenRetainedCompactSnapshotStatus() { return publishWorkerOffscreenRetainedCompactSnapshotStatus; },
    get publishWorkerOffscreenRetainedGpuBufferHandoffStatus() { return publishWorkerOffscreenRetainedGpuBufferHandoffStatus; },
    get publishWorkerOffscreenRetainedStateContinuationStatus() { return publishWorkerOffscreenRetainedStateContinuationStatus; },
    get publishWorkerOffscreenRetainedStatePromotionAdmission() { return publishWorkerOffscreenRetainedStatePromotionAdmission; },
    get publishWorkerOffscreenRetainedStatePromotionCandidate() { return publishWorkerOffscreenRetainedStatePromotionCandidate; },
    get renderer() { return renderer; },
    get residentExecutionCleanupClaimRecords() { return residentExecutionCleanupClaimRecords; },
    get residentGpuArtifactRetirementBarrier() { return residentGpuArtifactRetirementBarrier; },
    get residentSurfaceDrawDiagnosticModeDefault() { return residentSurfaceDrawDiagnosticModeDefault; },
    get resolveSceneResidentAuthorityHost() { return resolveSceneResidentAuthorityHost; },
    get retireSchroederSpatialSuccessorSourceFamilyAfterLeases() { return retireSchroederSpatialSuccessorSourceFamilyAfterLeases; },
    get runWorkerOffscreenMechanicsStageChainOnPresentationDevice() { return runWorkerOffscreenMechanicsStageChainOnPresentationDevice; },
    get running() { return running; },
    get scene() { return scene; },
    get sceneBackgroundColorHex() { return sceneBackgroundColorHex; },
    get sceneRenderOwnershipPolicy() { return sceneRenderOwnershipPolicy; },
    set schroederParticleStorageAdoptionGuardState(value) { schroederParticleStorageAdoptionGuardState = value; },
    get schroederPhaseVolumeAssignmentOverlayFeedback() { return schroederPhaseVolumeAssignmentOverlayFeedback; },
    set schroederPhaseVolumeAssignmentOverlayFeedback(value) { schroederPhaseVolumeAssignmentOverlayFeedback = value; },
    get schroederSpatialSuccessorSourceFamiliesFromResidentExecution() { return schroederSpatialSuccessorSourceFamiliesFromResidentExecution; },
    get settleSupersededMlsMpmResidentExecutions() { return settleSupersededMlsMpmResidentExecutions; },
    get sphGpuParticleSignature() { return sphGpuParticleSignature; },
    get sphGpuParticleState() { return sphGpuParticleState; },
    get sphReactionTable() { return sphReactionTable; },
    get sphResidentPressureInterfaceState() { return sphResidentPressureInterfaceState; },
    get sphResidentSurfaceDrawRenderBridge() { return sphResidentSurfaceDrawRenderBridge; },
    get submitWorkerOffscreenResidentStageOnPresentationDevice() { return submitWorkerOffscreenResidentStageOnPresentationDevice; },
    get waitForWorkerOffscreenResidentStageTerminal() { return waitForWorkerOffscreenResidentStageTerminal; },
    get wakeWorkerOffscreenStatusWaiters() { return wakeWorkerOffscreenStatusWaiters; },
    get width() { return width; },
    get workerOffscreenMechanicsStagePayload() { return workerOffscreenMechanicsStagePayload; },
    get workerOffscreenPresentationBridge() { return workerOffscreenPresentationBridge; },
    get workerOffscreenRenderRowsStatusWaiters() { return workerOffscreenRenderRowsStatusWaiters; },
    get workerOffscreenResidentStageChainAutoBaseStatus() { return workerOffscreenResidentStageChainAutoBaseStatus; },
    get workerOffscreenResidentStageChainAutoCompletedSignature() { return workerOffscreenResidentStageChainAutoCompletedSignature; },
    set workerOffscreenResidentStageChainAutoCompletedSignature(value) { workerOffscreenResidentStageChainAutoCompletedSignature = value; },
    get workerOffscreenResidentStageChainAutoPromise() { return workerOffscreenResidentStageChainAutoPromise; },
    set workerOffscreenResidentStageChainAutoPromise(value) { workerOffscreenResidentStageChainAutoPromise = value; },
    get workerOffscreenResidentStageChainAutoSequence() { return workerOffscreenResidentStageChainAutoSequence; },
    set workerOffscreenResidentStageChainAutoSequence(value) { workerOffscreenResidentStageChainAutoSequence = value; },
    get workerOffscreenResidentStageChainAutoSignature() { return workerOffscreenResidentStageChainAutoSignature; },
    set workerOffscreenResidentStageChainAutoSignature(value) { workerOffscreenResidentStageChainAutoSignature = value; },
    get workerOffscreenResidentStageChainAutoSource() { return workerOffscreenResidentStageChainAutoSource; },
    get workerOffscreenResidentStageStatusWaiters() { return workerOffscreenResidentStageStatusWaiters; },
    get workerOffscreenRetainedCompactSnapshotExportSignature() { return workerOffscreenRetainedCompactSnapshotExportSignature; },
    set workerOffscreenRetainedCompactSnapshotExportSignature(value) { workerOffscreenRetainedCompactSnapshotExportSignature = value; },
    get workerOffscreenRetainedStageOutputRenderRequest() { return workerOffscreenRetainedStageOutputRenderRequest; },
    get workerOffscreenRetainedStateContinuationCompletedSignature() { return workerOffscreenRetainedStateContinuationCompletedSignature; },
    set workerOffscreenRetainedStateContinuationCompletedSignature(value) { workerOffscreenRetainedStateContinuationCompletedSignature = value; },
    get workerOffscreenRetainedStateContinuationPlanFromAdmission() { return workerOffscreenRetainedStateContinuationPlanFromAdmission; },
    get workerOffscreenRetainedStateContinuationPromise() { return workerOffscreenRetainedStateContinuationPromise; },
    set workerOffscreenRetainedStateContinuationPromise(value) { workerOffscreenRetainedStateContinuationPromise = value; },
    get workerOffscreenRetainedStateContinuationSequence() { return workerOffscreenRetainedStateContinuationSequence; },
    set workerOffscreenRetainedStateContinuationSequence(value) { workerOffscreenRetainedStateContinuationSequence = value; },
    get workerOffscreenRetainedStateContinuationSignature() { return workerOffscreenRetainedStateContinuationSignature; },
    set workerOffscreenRetainedStateContinuationSignature(value) { workerOffscreenRetainedStateContinuationSignature = value; },
    get workerOffscreenRetainedStatePromotionAdmissionSignature() { return workerOffscreenRetainedStatePromotionAdmissionSignature; },
    set workerOffscreenRetainedStatePromotionAdmissionSignature(value) { workerOffscreenRetainedStatePromotionAdmissionSignature = value; },
    get workerOffscreenViewProjectionMatrix() { return workerOffscreenViewProjectionMatrix; },
    get workerResidentParticleStateProducerColorRows() { return workerResidentParticleStateProducerColorRows; },
    get workerResidentParticleStateProducerSourceCacheDescriptor() { return workerResidentParticleStateProducerSourceCacheDescriptor; },
    get workerResidentRenderProducerSourceCacheKey() { return workerResidentRenderProducerSourceCacheKey; },
    get workerRetainedPortableMaterializationStatusFrom() { return workerRetainedPortableMaterializationStatusFrom; }
  };

  const candidateCommitSchedulerCtx = {
    get GPU_BUFFER_USAGE() { return GPU_BUFFER_USAGE; },
    get GPU_SHADER_STAGE() { return GPU_SHADER_STAGE; },
    get GPU_TEXTURE_USAGE() { return GPU_TEXTURE_USAGE; },
    get SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE() { return SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE; },
    get SPH_RENDER_ROW_WEBGPU_OVERLAY_CAMERA_FLOATS() { return SPH_RENDER_ROW_WEBGPU_OVERLAY_CAMERA_FLOATS; },
    get SPH_RESIDENT_RENDER_ROW_OVERLAY_WGSL() { return SPH_RESIDENT_RENDER_ROW_OVERLAY_WGSL; },
    get SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT() { return SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT; },
    get SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY() { return SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY; },
    get SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE() { return SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE; },
    get SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_STATUS() { return SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_STATUS; },
    get SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE() { return SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE; },
    get SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_STATUS() { return SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_STATUS; },
    get activateSphNativeSurfaceRenderBridgeCandidate() { return activateSphNativeSurfaceRenderBridgeCandidate; },
    get activeSchroederRenderProxyRetainedBufferLeases() { return activeSchroederRenderProxyRetainedBufferLeases; },
    get activeSphNativeSurfaceRenderBridgeTransactions() { return activeSphNativeSurfaceRenderBridgeTransactions; },
    get advanceMlsMpmResidentExecutionGeneration() { return advanceMlsMpmResidentExecutionGeneration; },
    get applyResidentRenderSourceMetadata() { return applyResidentRenderSourceMetadata; },
    get clearMlsMpmGpuParticleUpload() { return clearMlsMpmGpuParticleUpload; },
    get clearMlsMpmMechanicsMaterialPhaseUpload() { return clearMlsMpmMechanicsMaterialPhaseUpload; },
    get clearMlsMpmResidentExecutionArtifacts() { return clearMlsMpmResidentExecutionArtifacts; },
    get clearSphGpuParticleUpload() { return clearSphGpuParticleUpload; },
    get clearSphNativeSurfaceCandidateCompletionHandoffs() { return clearSphNativeSurfaceCandidateCompletionHandoffs; },
    get clearSphThermalResponseGraphUpload() { return clearSphThermalResponseGraphUpload; },
    get commitStagedSphResidentSurfaceDrawCandidate() { return commitStagedSphResidentSurfaceDrawCandidate; },
    get createSchroederRenderProxyLocalRetainedBufferResolver() { return createSchroederRenderProxyLocalRetainedBufferResolver; },
    get createSchroederRenderProxyNativeWebGpuExecutor() { return createSchroederRenderProxyNativeWebGpuExecutor; },
    get currentNuclearCherenkovSources() { return currentNuclearCherenkovSources; },
    get describeSphNativeWebGpuDeviceLost() { return describeSphNativeWebGpuDeviceLost; },
    get discardStagedSphResidentSurfaceDrawCandidate() { return discardStagedSphResidentSurfaceDrawCandidate; },
    get ensureSphNativeSurfaceCandidateValidationScheduler() { return ensureSphNativeSurfaceCandidateValidationScheduler; },
    get ensureSphResidentSurfaceDrawOverlayCanvas() { return ensureSphResidentSurfaceDrawOverlayCanvas; },
    get finalizeSphNativeSurfaceRenderBridgeCandidate() { return finalizeSphNativeSurfaceRenderBridgeCandidate; },
    get flushSphNativeWebGpuSurfaceDeferredResourceReleases() { return flushSphNativeWebGpuSurfaceDeferredResourceReleases; },
    get hasVisibleResidentSurfaceDrawBridge() { return hasVisibleResidentSurfaceDrawBridge; },
    get installSphNativeWebGpuSurfaceResourceOwner() { return installSphNativeWebGpuSurfaceResourceOwner; },
    get invalidateSphNativeWebGpuSurfaceFrame() { return invalidateSphNativeWebGpuSurfaceFrame; },
    get markSphResidentRenderProgress() { return markSphResidentRenderProgress; },
    get mlsMpmGpuParticleUpload() { return mlsMpmGpuParticleUpload; },
    get mlsMpmMechanicsMaterialPhaseUpload() { return mlsMpmMechanicsMaterialPhaseUpload; },
    get mlsMpmMechanicsMaterialTable() { return mlsMpmMechanicsMaterialTable; },
    get mlsMpmResidentExecutionGeneration() { return mlsMpmResidentExecutionGeneration; },
    get mlsMpmResidentPublicationRequestGate() { return mlsMpmResidentPublicationRequestGate; },
    get mlsMpmResidentStep() { return mlsMpmResidentStep; },
    get mlsMpmResidentStepSignature() { return mlsMpmResidentStepSignature; },
    get mlsMpmResidentSteps() { return mlsMpmResidentSteps; },
    get mlsMpmResidentStepsSignature() { return mlsMpmResidentStepsSignature; },
    get nativeWebGpuDeviceLostWatchSet() { return nativeWebGpuDeviceLostWatchSet; },
    get nativeWebGpuKnownLostDeviceSet() { return nativeWebGpuKnownLostDeviceSet; },
    get navigatorRef() { return navigatorRef; },
    get nowMs() { return nowMs; },
    get pendingMlsMpmResidentStep() { return pendingMlsMpmResidentStep; },
    get pendingMlsMpmResidentSteps() { return pendingMlsMpmResidentSteps; },
    get prepareSphNativeWebGpuSurfaceForegroundValidationGeneration() { return prepareSphNativeWebGpuSurfaceForegroundValidationGeneration; },
    get prepareStagedSphResidentSurfaceDrawCandidateCommit() { return prepareStagedSphResidentSurfaceDrawCandidateCommit; },
    get presentStagedSphNativeSurfaceCandidateComposite() { return presentStagedSphNativeSurfaceCandidateComposite; },
    get publishResidentRenderStateSurfaceDrawRenderBridgeDiagnostics() { return publishResidentRenderStateSurfaceDrawRenderBridgeDiagnostics; },
    get publishResidentSurfaceDrawRenderBridgeDiagnostics() { return publishResidentSurfaceDrawRenderBridgeDiagnostics; },
    get publishResidentSurfaceDrawSubmitFence() { return publishResidentSurfaceDrawSubmitFence; },
    get publishSchroederRenderProxyNativeExecutorBridgeDiagnostics() { return publishSchroederRenderProxyNativeExecutorBridgeDiagnostics; },
    get publishSphNativeSurfaceCandidateValidationSchedulerState() { return publishSphNativeSurfaceCandidateValidationSchedulerState; },
    get publishSphNativeWebGpuSurfaceConsumerCandidateForegroundProof() { return publishSphNativeWebGpuSurfaceConsumerCandidateForegroundProof; },
    get publishSphNativeWebGpuSurfaceConsumerOffscreenValidation() { return publishSphNativeWebGpuSurfaceConsumerOffscreenValidation; },
    get publishStagedAdditionalNativeSurfaceDraws() { return publishStagedAdditionalNativeSurfaceDraws; },
    get refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridge() { return refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridge; },
    get releasePreviousSphResidentSurfaceDrawResources() { return releasePreviousSphResidentSurfaceDrawResources; },
    get releaseStagedSphNativeSurfaceCandidateForegroundValidationTargets() { return releaseStagedSphNativeSurfaceCandidateForegroundValidationTargets; },
    get releaseStagedSphNativeSurfaceCandidatePresentationTargetsForDevice() { return releaseStagedSphNativeSurfaceCandidatePresentationTargetsForDevice; },
    get renderSphResidentSurfaceDrawOverlay() { return renderSphResidentSurfaceDrawOverlay; },
    get renderer() { return renderer; },
    get rendererBackendName() { return rendererBackendName; },
    get residentExecutionMatchesDevice() { return residentExecutionMatchesDevice; },
    get residentGpuRefreshInFlightCount() { return residentGpuRefreshInFlightCount; },
    get residentGpuWorkInFlightCount() { return residentGpuWorkInFlightCount; },
    get residentSurfaceDrawSubmitFence() { return residentSurfaceDrawSubmitFence; },
    set residentSurfaceDrawSubmitFence(value) { residentSurfaceDrawSubmitFence = value; },
    get residentSurfaceDrawSubmitFenceSerial() { return residentSurfaceDrawSubmitFenceSerial; },
    set residentSurfaceDrawSubmitFenceSerial(value) { residentSurfaceDrawSubmitFenceSerial = value; },
    get resizeSphResidentSurfaceDrawOverlayCanvas() { return resizeSphResidentSurfaceDrawOverlayCanvas; },
    get resolveSceneResidentSurfaceDrawOverlayPolicy() { return resolveSceneResidentSurfaceDrawOverlayPolicy; },
    get resolveSchroederRenderProxyBackendSelection() { return resolveSchroederRenderProxyBackendSelection; },
    get resolveSphNativeSurfaceCandidatePublicationAdmission() { return resolveSphNativeSurfaceCandidatePublicationAdmission; },
    get resolveSphNativeWebGpuSurfaceVisibleConsumerCapability() { return resolveSphNativeWebGpuSurfaceVisibleConsumerCapability; },
    get retainSchroederRenderProxyRetainedBufferOwner() { return retainSchroederRenderProxyRetainedBufferOwner; },
    get retainSphNativeSurfaceCandidateCompletionHandoff() { return retainSphNativeSurfaceCandidateCompletionHandoff; },
    get retireAdditionalNativeSurfaceTranslationList() { return retireAdditionalNativeSurfaceTranslationList; },
    get rollbackSphNativeSurfaceRenderBridgeCandidate() { return rollbackSphNativeSurfaceRenderBridgeCandidate; },
    get runSphNativeSurfacePublicationLane() { return runSphNativeSurfacePublicationLane; },
    get scene() { return scene; },
    get schroederNativeSurfaceDrawAdmissionRecords() { return schroederNativeSurfaceDrawAdmissionRecords; },
    get schroederNativeSurfaceTranslationAdmissionRecords() { return schroederNativeSurfaceTranslationAdmissionRecords; },
    get schroederRenderProxyNativeExecutorSignature() { return schroederRenderProxyNativeExecutorSignature; },
    get schroederRenderProxyRetainedBufferOwnerLeases() { return schroederRenderProxyRetainedBufferOwnerLeases; },
    get settlePublishedAdditionalNativeSurfaceDraws() { return settlePublishedAdditionalNativeSurfaceDraws; },
    get settleSphNativeSurfaceProvisionalResourceReceipt() { return settleSphNativeSurfaceProvisionalResourceReceipt; },
    get sphGpuParticleUpload() { return sphGpuParticleUpload; },
    get sphNativeNuclearDevices() { return sphNativeNuclearDevices; },
    get sphNativeNuclearSeedResetPending() { return sphNativeNuclearSeedResetPending; },
    set sphNativeNuclearSeedResetPending(value) { sphNativeNuclearSeedResetPending = value; },
    get sphNativeSurfaceCandidateForegroundValidationTargets() { return sphNativeSurfaceCandidateForegroundValidationTargets; },
    get sphNativeSurfaceCandidateOriginPublicationIsCurrent() { return sphNativeSurfaceCandidateOriginPublicationIsCurrent; },
    get sphNativeSurfaceCandidateValidationScheduler() { return sphNativeSurfaceCandidateValidationScheduler; },
    set sphNativeSurfaceCandidateValidationScheduler(value) { sphNativeSurfaceCandidateValidationScheduler = value; },
    get sphNativeSurfaceProvisionalResourceReceipt() { return sphNativeSurfaceProvisionalResourceReceipt; },
    get sphNativeSurfaceRenderBridgeTransactionRecord() { return sphNativeSurfaceRenderBridgeTransactionRecord; },
    get sphNativeSurfaceSceneLifecycleGeneration() { return sphNativeSurfaceSceneLifecycleGeneration; },
    set sphResidentAdditionalNativeSurfaceAttachedGeneration(value) { sphResidentAdditionalNativeSurfaceAttachedGeneration = value; },
    get sphResidentAdditionalNativeSurfaceTranslationBridge() { return sphResidentAdditionalNativeSurfaceTranslationBridge; },
    set sphResidentAdditionalNativeSurfaceTranslationBridge(value) { sphResidentAdditionalNativeSurfaceTranslationBridge = value; },
    get sphResidentAdditionalNativeSurfaceTranslations() { return sphResidentAdditionalNativeSurfaceTranslations; },
    set sphResidentAdditionalNativeSurfaceTranslations(value) { sphResidentAdditionalNativeSurfaceTranslations = value; },
    get sphResidentNativeSurfaceResourceGeneration() { return sphResidentNativeSurfaceResourceGeneration; },
    get sphResidentRenderState() { return sphResidentRenderState; },
    get sphResidentSurfaceDraw() { return sphResidentSurfaceDraw; },
    set sphResidentSurfaceDraw(value) { sphResidentSurfaceDraw = value; },
    get sphResidentSurfaceDrawRenderBridge() { return sphResidentSurfaceDrawRenderBridge; },
    set sphResidentSurfaceDrawRenderBridge(value) { sphResidentSurfaceDrawRenderBridge = value; },
    get sphThermalResponseGraphUpload() { return sphThermalResponseGraphUpload; },
    get stagedSphNativeSurfaceRenderBridgeCandidates() { return stagedSphNativeSurfaceRenderBridgeCandidates; },
    get stagedSphResidentSurfaceDrawCandidates() { return stagedSphResidentSurfaceDrawCandidates; },
    get suppressThreeSurfaceMeshesForResidentOverlay() { return suppressThreeSurfaceMeshesForResidentOverlay; },
    get thermalResponseGraphUploadMatchesDevice() { return thermalResponseGraphUploadMatchesDevice; },
    get uploadedMechanicsMaterialPhaseRecordsMatch() { return uploadedMechanicsMaterialPhaseRecordsMatch; },
    get validateStagedSphNativeSurfaceCandidateForeground() { return validateStagedSphNativeSurfaceCandidateForeground; },
    get validateUlgWebGpuMarchingCubesSurfaceSuccessorLineage() { return validateUlgWebGpuMarchingCubesSurfaceSuccessorLineage; },
    get workerLanePresentationHoldsDisplay() { return workerLanePresentationHoldsDisplay; },
    get workerOffscreenPresentationBridge() { return workerOffscreenPresentationBridge; },
    get workerOwnedIsosurfaceDisplayActive() { return workerOwnedIsosurfaceDisplayActive; },
    get workerSchroederLaneState() { return workerSchroederLaneState; }
  };

  const interfaceOpticalRunnerCtx = {
    get FIELD_PADDING() { return FIELD_PADDING; },
    get GPU_BUFFER_USAGE() { return GPU_BUFFER_USAGE; },
    get SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT() { return SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT; },
    get SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE() { return SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE; },
    get Three() { return Three; },
    get ULG_PRESSURE_INTERFACE_GRID_FORCE_CONSUMPTION_ADMISSION_SCHEMA() { return ULG_PRESSURE_INTERFACE_GRID_FORCE_CONSUMPTION_ADMISSION_SCHEMA; },
    get admitPressureInterfaceForceSolverForGridUpload() { return admitPressureInterfaceForceSolverForGridUpload; },
    get admitSphSceneWebGpuDeviceResult() { return admitSphSceneWebGpuDeviceResult; },
    get applyOpticalGpuLookupExecution() { return applyOpticalGpuLookupExecution; },
    get applyOpticalGpuRowToDrawTarget() { return applyOpticalGpuRowToDrawTarget; },
    get applyPressureInterfaceUploadFields() { return applyPressureInterfaceUploadFields; },
    get applySurfaceRenderOrdering() { return applySurfaceRenderOrdering; },
    get blockedPressureInterfaceForceRowsUpload() { return blockedPressureInterfaceForceRowsUpload; },
    get boxEdgeM() { return boxEdgeM; },
    get buildSchroederPressureInterfaceGasCellFieldImportPublicationFromResidentExecution() { return buildSchroederPressureInterfaceGasCellFieldImportPublicationFromResidentExecution; },
    get buildSphMaterialInterfaceSourceFieldLocalWebGpu() { return buildSphMaterialInterfaceSourceFieldLocalWebGpu; },
    get buildSphPhysicsMaterialInterfaceFieldWebGpu() { return buildSphPhysicsMaterialInterfaceFieldWebGpu; },
    get buildSphResidentPressureInterfaceStateSummary() { return buildSphResidentPressureInterfaceStateSummary; },
    get clamp() { return clamp; },
    get clearCachedOpticalGpuDeviceResult() { return clearCachedOpticalGpuDeviceResult; },
    get collectOpticalGpuDrawTargetsForRow() { return collectOpticalGpuDrawTargetsForRow; },
    get createContinuousSurfaceBatches() { return createContinuousSurfaceBatches; },
    get createDirectResidentPressureInterfaceGridForceAdmission() { return createDirectResidentPressureInterfaceGridForceAdmission; },
    get createMaterialInterfaceSurfaceTableForResidentState() { return createMaterialInterfaceSurfaceTableForResidentState; },
    get createProductEventSurfaceBatches() { return createProductEventSurfaceBatches; },
    get createResidentRenderSurfaceBatches() { return createResidentRenderSurfaceBatches; },
    get createResidentRenderSurfaceState() { return createResidentRenderSurfaceState; },
    get currentMaterialProperties() { return currentMaterialProperties; },
    get currentOpticalGpuDrawTargetSignature() { return currentOpticalGpuDrawTargetSignature; },
    get currentPressureInterfaceForceRowsUpload() { return currentPressureInterfaceForceRowsUpload; },
    get currentPressureInterfaceForceSolver() { return currentPressureInterfaceForceSolver; },
    get currentPressureInterfaceGridForceAdmission() { return currentPressureInterfaceGridForceAdmission; },
    get currentRenderDomainCounts() { return currentRenderDomainCounts; },
    get decodeSphRenderRows() { return decodeSphRenderRows; },
    get destroyPressureInterfaceForceRowsUpload() { return destroyPressureInterfaceForceRowsUpload; },
    get dims() { return dims; },
    get enableResidentGpuTimestampProfiling() { return enableResidentGpuTimestampProfiling; },
    get enableThreeWebGpuResidentDevice() { return enableThreeWebGpuResidentDevice; },
    get ensureResidentMaterialInterfaceSourceFieldRowsBufferPool() { return ensureResidentMaterialInterfaceSourceFieldRowsBufferPool; },
    get extractSphRenderRowsWebGpu() { return extractSphRenderRowsWebGpu; },
    get gasPressureInterfaceCouplingSummary() { return gasPressureInterfaceCouplingSummary; },
    get gasPressureInterfaceForcePreview() { return gasPressureInterfaceForcePreview; },
    get gasPressureInterfaceForceSolver() { return gasPressureInterfaceForceSolver; },
    get materialListOf() { return materialListOf; },
    get mlsMpmGpuParticleUpload() { return mlsMpmGpuParticleUpload; },
    get mlsMpmResidentStep() { return mlsMpmResidentStep; },
    get mlsMpmResidentSteps() { return mlsMpmResidentSteps; },
    get nativeWebGpuSurfaceConsumerDeviceResult() { return nativeWebGpuSurfaceConsumerDeviceResult; },
    get navigatorRef() { return navigatorRef; },
    get normalizePressureInterfaceGasCellFieldImport() { return normalizePressureInterfaceGasCellFieldImport; },
    get nowMs() { return nowMs; },
    set opticalGpuDeviceResultDevice(value) { opticalGpuDeviceResultDevice = value; },
    get opticalGpuDeviceResultPromise() { return opticalGpuDeviceResultPromise; },
    set opticalGpuDeviceResultPromise(value) { opticalGpuDeviceResultPromise = value; },
    get opticalGpuDrawDescriptorForNode() { return opticalGpuDrawDescriptorForNode; },
    get opticalGpuLookup() { return opticalGpuLookup; },
    set opticalGpuLookup(value) { opticalGpuLookup = value; },
    get opticalGpuLookupGeneration() { return opticalGpuLookupGeneration; },
    get opticalGpuTable() { return opticalGpuTable; },
    get pendingOpticalGpuLookup() { return pendingOpticalGpuLookup; },
    set pendingOpticalGpuLookup(value) { pendingOpticalGpuLookup = value; },
    get preferWebGpuOpticalLookup() { return preferWebGpuOpticalLookup; },
    get pressureFeedbackFromGasPressureSummary() { return pressureFeedbackFromGasPressureSummary; },
    get pressureInterfaceForceRowsFromSolver() { return pressureInterfaceForceRowsFromSolver; },
    get pressureInterfaceForceRowsUpload() { return pressureInterfaceForceRowsUpload; },
    set pressureInterfaceForceRowsUpload(value) { pressureInterfaceForceRowsUpload = value; },
    get pressureInterfaceForceRowsUploadApproved() { return pressureInterfaceForceRowsUploadApproved; },
    get pressureInterfaceForceRowsUploadSignature() { return pressureInterfaceForceRowsUploadSignature; },
    set pressureInterfaceForceRowsUploadSignature(value) { pressureInterfaceForceRowsUploadSignature = value; },
    get pressureInterfaceForceSolverAllowsGridApplication() { return pressureInterfaceForceSolverAllowsGridApplication; },
    get pressureInterfaceForceSolverSignature() { return pressureInterfaceForceSolverSignature; },
    get pressureInterfaceGasCellFieldImportBuffer() { return pressureInterfaceGasCellFieldImportBuffer; },
    get pressureInterfaceGasCellFieldImportReadyForScene() { return pressureInterfaceGasCellFieldImportReadyForScene; },
    get pressureInterfaceGridForceAdmissionAllowsApplication() { return pressureInterfaceGridForceAdmissionAllowsApplication; },
    get pressureInterfaceGridForceUploadAdmission() { return pressureInterfaceGridForceUploadAdmission; },
    get pressureInterfaceRenderStateFields() { return pressureInterfaceRenderStateFields; },
    get pressureInterfaceSpatialGasSpeciesLedgerFromSummary() { return pressureInterfaceSpatialGasSpeciesLedgerFromSummary; },
    get pressureInterfaceSpatialGasSpeciesLedgerReady() { return pressureInterfaceSpatialGasSpeciesLedgerReady; },
    get publishPressureInterfaceForceRowsUpload() { return publishPressureInterfaceForceRowsUpload; },
    get publishScenePressureInterfaceGasCellFieldImportSource() { return publishScenePressureInterfaceGasCellFieldImportSource; },
    get publishSphResidentMaterialInterfaceState() { return publishSphResidentMaterialInterfaceState; },
    get publishSphResidentPressureInterfaceState() { return publishSphResidentPressureInterfaceState; },
    get rebuildOpticalStateForSurfaceBatches() { return rebuildOpticalStateForSurfaceBatches; },
    get refEdgeM() { return refEdgeM; },
    get renderAlphaFromOpticalResponse() { return renderAlphaFromOpticalResponse; },
    get renderDepthWriteFromOpticalResponse() { return renderDepthWriteFromOpticalResponse; },
    get renderDomainExtractionOptions() { return renderDomainExtractionOptions; },
    get renderer() { return renderer; },
    get rendererBackendName() { return rendererBackendName; },
    get rendererInitPromise() { return rendererInitPromise; },
    get rendererOwnedWebGpuDeviceResult() { return rendererOwnedWebGpuDeviceResult; },
    get rendererReady() { return rendererReady; },
    get requestCachedOpticalGpuDevice() { return requestCachedOpticalGpuDevice; },
    get residentGpuArtifactRetirementBarrier() { return residentGpuArtifactRetirementBarrier; },
    get resolveSceneResidentAuthorityHost() { return resolveSceneResidentAuthorityHost; },
    get resolveSceneSurfaceMaterialRenderPolicy() { return resolveSceneSurfaceMaterialRenderPolicy; },
    get resolveSchroederRenderFinalContinuation() { return resolveSchroederRenderFinalContinuation; },
    get resolveSchroederSpatialSuccessorSourceFamily() { return resolveSchroederSpatialSuccessorSourceFamily; },
    get resolveSphMaterialInterfacePreIntegrationProvenance() { return resolveSphMaterialInterfacePreIntegrationProvenance; },
    get resolveThreeWebGpuRendererOwnedResidentDevicePolicy() { return resolveThreeWebGpuRendererOwnedResidentDevicePolicy; },
    get retainedGasCellFieldMetadataFromImport() { return retainedGasCellFieldMetadataFromImport; },
    get runResidentWebGpuDeviceMapSmoke() { return runResidentWebGpuDeviceMapSmoke; },
    get runResidentWebGpuDeviceTextureReadbackSmoke() { return runResidentWebGpuDeviceTextureReadbackSmoke; },
    get running() { return running; },
    get scene() { return scene; },
    get schroederRenderContinuationRequiresSourceFamily() { return schroederRenderContinuationRequiresSourceFamily; },
    get seedResidentMaterialInterfaceSurfaceTable() { return seedResidentMaterialInterfaceSurfaceTable; },
    get selectPressureInterfaceGridForceAdmissionForExecutionMode() { return selectPressureInterfaceGridForceAdmissionForExecutionMode; },
    get sphGpuParticleState() { return sphGpuParticleState; },
    get sphGpuParticleUpload() { return sphGpuParticleUpload; },
    get sphReactionTable() { return sphReactionTable; },
    get sphResidentMaterialInterfaceState() { return sphResidentMaterialInterfaceState; },
    get sphResidentPressureInterfaceState() { return sphResidentPressureInterfaceState; },
    set sphResidentPressureInterfaceState(value) { sphResidentPressureInterfaceState = value; },
    get sphResidentRenderState() { return sphResidentRenderState; },
    get sphResidentRenderSurfaceState() { return sphResidentRenderSurfaceState; },
    set sphResidentRenderSurfaceState(value) { sphResidentRenderSurfaceState = value; },
    get stabilizeRenderRowSphereBridgeMaterial() { return stabilizeRenderRowSphereBridgeMaterial; },
    get stabilizeSurfaceMeshMaterialForRenderer() { return stabilizeSurfaceMeshMaterialForRenderer; },
    get submitSceneGasCellEosProducerStageForPressureInterface() { return submitSceneGasCellEosProducerStageForPressureInterface; },
    get submitSceneSpatialGasLedgerProducerStageForPressureInterface() { return submitSceneSpatialGasLedgerProducerStageForPressureInterface; },
    get uploadPressureInterfaceForceRowsBuffer() { return uploadPressureInterfaceForceRowsBuffer; },
    get useNativeWebGpuRenderer() { return useNativeWebGpuRenderer; }
  };

  const mlsMpmStageRunnerCtx = {
    get SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE() { return SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE; },
    get SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT() { return SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT; },
    get ULG_MLS_MPM_MECHANICS_MATERIAL_PHASE_UPLOAD_SCHEMA() { return ULG_MLS_MPM_MECHANICS_MATERIAL_PHASE_UPLOAD_SCHEMA; },
    get ULG_SPH_GPU_THERMAL_RESPONSE_GRAPH_BUFFER_SET_SCHEMA() { return ULG_SPH_GPU_THERMAL_RESPONSE_GRAPH_BUFFER_SET_SCHEMA; },
    get admitSphSceneWebGpuDeviceResult() { return admitSphSceneWebGpuDeviceResult; },
    get awaitResidentSurfaceDrawSubmitFence() { return awaitResidentSurfaceDrawSubmitFence; },
    get beginResidentGpuWork() { return beginResidentGpuWork; },
    get borrowPressureInterfaceForceRowsForStage() { return borrowPressureInterfaceForceRowsForStage; },
    get clearCachedOpticalGpuDeviceResult() { return clearCachedOpticalGpuDeviceResult; },
    get clearMlsMpmGpuParticleUpload() { return clearMlsMpmGpuParticleUpload; },
    get clearMlsMpmMechanicsMaterialPhaseUpload() { return clearMlsMpmMechanicsMaterialPhaseUpload; },
    get clearMlsMpmResidentExecutionArtifacts() { return clearMlsMpmResidentExecutionArtifacts; },
    get clearSphGpuParticleUpload() { return clearSphGpuParticleUpload; },
    get clearSphThermalResponseGraphUpload() { return clearSphThermalResponseGraphUpload; },
    get cohortRangesFromRenderDomainCounts() { return cohortRangesFromRenderDomainCounts; },
    get createResidentRenderSourceMetadata() { return createResidentRenderSourceMetadata; },
    get createSchroederPhaseVolumeAssignmentOverlayFeedbackCacheEntry() { return createSchroederPhaseVolumeAssignmentOverlayFeedbackCacheEntry; },
    get currentAmbientTemperatureK() { return currentAmbientTemperatureK; },
    get currentPhysicalLawGroups() { return currentPhysicalLawGroups; },
    get currentPressureInterfaceForceRowsBuffer() { return currentPressureInterfaceForceRowsBuffer; },
    get currentPressureInterfaceForceSolver() { return currentPressureInterfaceForceSolver; },
    get currentPressureInterfaceGasCellFieldImport() { return currentPressureInterfaceGasCellFieldImport; },
    get currentPressureInterfaceGridForceAdmission() { return currentPressureInterfaceGridForceAdmission; },
    get currentReactionActivationPolicy() { return currentReactionActivationPolicy; },
    get currentRenderDomainCounts() { return currentRenderDomainCounts; },
    get currentThermalEnvironmentAuthority() { return currentThermalEnvironmentAuthority; },
    get currentWallReservoirAuthority() { return currentWallReservoirAuthority; },
    get currentWallTemperaturesK() { return currentWallTemperaturesK; },
    get destroyCapturedMlsMpmResidentExecutionArtifacts() { return destroyCapturedMlsMpmResidentExecutionArtifacts; },
    get destroyMlsMpmMechanicsMaterialPhaseUpload() { return destroyMlsMpmMechanicsMaterialPhaseUpload; },
    get destroyMlsMpmResidentStepBuffers() { return destroyMlsMpmResidentStepBuffers; },
    get destroySphThermalResponseGraphBuffers() { return destroySphThermalResponseGraphBuffers; },
    get destroyTemporaryPressureInterfaceForceRowsUpload() { return destroyTemporaryPressureInterfaceForceRowsUpload; },
    get dims() { return dims; },
    get enableResidentGpuTimestampProfiling() { return enableResidentGpuTimestampProfiling; },
    get finiteNumberOrNull() { return finiteNumberOrNull; },
    get markResidentExecutionStale() { return markResidentExecutionStale; },
    get maybeRunWorkerOffscreenResidentStageChainAuto() { return maybeRunWorkerOffscreenResidentStageChainAuto; },
    get mlsMpmG2pReconstruction() { return mlsMpmG2pReconstruction; },
    set mlsMpmG2pReconstruction(value) { mlsMpmG2pReconstruction = value; },
    get mlsMpmG2pReconstructionSignature() { return mlsMpmG2pReconstructionSignature; },
    set mlsMpmG2pReconstructionSignature(value) { mlsMpmG2pReconstructionSignature = value; },
    get mlsMpmG2pReconstructionSignatureFor() { return mlsMpmG2pReconstructionSignatureFor; },
    get mlsMpmGpuParticleSignature() { return mlsMpmGpuParticleSignature; },
    get mlsMpmGpuParticleState() { return mlsMpmGpuParticleState; },
    get mlsMpmGpuParticleUpload() { return mlsMpmGpuParticleUpload; },
    set mlsMpmGpuParticleUpload(value) { mlsMpmGpuParticleUpload = value; },
    get mlsMpmGpuParticleUploadRequestGate() { return mlsMpmGpuParticleUploadRequestGate; },
    get mlsMpmGpuParticleUploadSignature() { return mlsMpmGpuParticleUploadSignature; },
    set mlsMpmGpuParticleUploadSignature(value) { mlsMpmGpuParticleUploadSignature = value; },
    get mlsMpmGridUpdate() { return mlsMpmGridUpdate; },
    set mlsMpmGridUpdate(value) { mlsMpmGridUpdate = value; },
    get mlsMpmGridUpdateSignature() { return mlsMpmGridUpdateSignature; },
    set mlsMpmGridUpdateSignature(value) { mlsMpmGridUpdateSignature = value; },
    get mlsMpmGridUpdateSignatureFor() { return mlsMpmGridUpdateSignatureFor; },
    get mlsMpmMechanicsMaterialPhaseSignature() { return mlsMpmMechanicsMaterialPhaseSignature; },
    get mlsMpmMechanicsMaterialPhaseUpload() { return mlsMpmMechanicsMaterialPhaseUpload; },
    set mlsMpmMechanicsMaterialPhaseUpload(value) { mlsMpmMechanicsMaterialPhaseUpload = value; },
    get mlsMpmMechanicsMaterialPhaseUploadGeneration() { return mlsMpmMechanicsMaterialPhaseUploadGeneration; },
    set mlsMpmMechanicsMaterialPhaseUploadGeneration(value) { mlsMpmMechanicsMaterialPhaseUploadGeneration = value; },
    get mlsMpmMechanicsMaterialPhaseUploadRequestGate() { return mlsMpmMechanicsMaterialPhaseUploadRequestGate; },
    get mlsMpmMechanicsMaterialPhaseUploadSignature() { return mlsMpmMechanicsMaterialPhaseUploadSignature; },
    set mlsMpmMechanicsMaterialPhaseUploadSignature(value) { mlsMpmMechanicsMaterialPhaseUploadSignature = value; },
    get mlsMpmMechanicsMaterialTable() { return mlsMpmMechanicsMaterialTable; },
    get mlsMpmMechanicsPrediction() { return mlsMpmMechanicsPrediction; },
    set mlsMpmMechanicsPrediction(value) { mlsMpmMechanicsPrediction = value; },
    get mlsMpmMechanicsPredictionSignature() { return mlsMpmMechanicsPredictionSignature; },
    set mlsMpmMechanicsPredictionSignature(value) { mlsMpmMechanicsPredictionSignature = value; },
    get mlsMpmMechanicsPredictionSignatureFor() { return mlsMpmMechanicsPredictionSignatureFor; },
    get mlsMpmP2gGridProjection() { return mlsMpmP2gGridProjection; },
    set mlsMpmP2gGridProjection(value) { mlsMpmP2gGridProjection = value; },
    get mlsMpmP2gGridProjectionRequestGate() { return mlsMpmP2gGridProjectionRequestGate; },
    get mlsMpmP2gGridProjectionSignature() { return mlsMpmP2gGridProjectionSignature; },
    set mlsMpmP2gGridProjectionSignature(value) { mlsMpmP2gGridProjectionSignature = value; },
    get mlsMpmP2gGridProjectionSignatureFor() { return mlsMpmP2gGridProjectionSignatureFor; },
    get mlsMpmResidentExecutionGeneration() { return mlsMpmResidentExecutionGeneration; },
    get mlsMpmResidentExecutionGenerationHandoffPromise() { return mlsMpmResidentExecutionGenerationHandoffPromise; },
    get mlsMpmResidentPublicationRequestGate() { return mlsMpmResidentPublicationRequestGate; },
    get mlsMpmResidentStep() { return mlsMpmResidentStep; },
    set mlsMpmResidentStep(value) { mlsMpmResidentStep = value; },
    get mlsMpmResidentStepSignature() { return mlsMpmResidentStepSignature; },
    set mlsMpmResidentStepSignature(value) { mlsMpmResidentStepSignature = value; },
    get mlsMpmResidentStepSignatureFor() { return mlsMpmResidentStepSignatureFor; },
    get mlsMpmResidentSteps() { return mlsMpmResidentSteps; },
    set mlsMpmResidentSteps(value) { mlsMpmResidentSteps = value; },
    set mlsMpmResidentStepsSignature(value) { mlsMpmResidentStepsSignature = value; },
    get nativeWebGpuKnownLostDeviceSet() { return nativeWebGpuKnownLostDeviceSet; },
    get nativeWebGpuSurfaceConsumerDeviceResult() { return nativeWebGpuSurfaceConsumerDeviceResult; },
    get navigatorRef() { return navigatorRef; },
    get normalizePhysicalLawGroups() { return normalizePhysicalLawGroups; },
    get normalizeResidentReadbackMode() { return normalizeResidentReadbackMode; },
    get opticalGpuDeviceResultDevice() { return opticalGpuDeviceResultDevice; },
    get pendingMlsMpmG2pReconstruction() { return pendingMlsMpmG2pReconstruction; },
    set pendingMlsMpmG2pReconstruction(value) { pendingMlsMpmG2pReconstruction = value; },
    get pendingMlsMpmGpuParticleUpload() { return pendingMlsMpmGpuParticleUpload; },
    set pendingMlsMpmGpuParticleUpload(value) { pendingMlsMpmGpuParticleUpload = value; },
    get pendingMlsMpmGridUpdate() { return pendingMlsMpmGridUpdate; },
    set pendingMlsMpmGridUpdate(value) { pendingMlsMpmGridUpdate = value; },
    get pendingMlsMpmMechanicsMaterialPhaseUpload() { return pendingMlsMpmMechanicsMaterialPhaseUpload; },
    set pendingMlsMpmMechanicsMaterialPhaseUpload(value) { pendingMlsMpmMechanicsMaterialPhaseUpload = value; },
    get pendingMlsMpmMechanicsPrediction() { return pendingMlsMpmMechanicsPrediction; },
    set pendingMlsMpmMechanicsPrediction(value) { pendingMlsMpmMechanicsPrediction = value; },
    get pendingMlsMpmP2gGridProjection() { return pendingMlsMpmP2gGridProjection; },
    set pendingMlsMpmP2gGridProjection(value) { pendingMlsMpmP2gGridProjection = value; },
    get pendingMlsMpmResidentStep() { return pendingMlsMpmResidentStep; },
    set pendingMlsMpmResidentStep(value) { pendingMlsMpmResidentStep = value; },
    get pendingSphGpuParticleUpload() { return pendingSphGpuParticleUpload; },
    set pendingSphGpuParticleUpload(value) { pendingSphGpuParticleUpload = value; },
    get pendingSphThermalResponseGraphUpload() { return pendingSphThermalResponseGraphUpload; },
    set pendingSphThermalResponseGraphUpload(value) { pendingSphThermalResponseGraphUpload = value; },
    get pressureFeedbackFromGasPressureSummary() { return pressureFeedbackFromGasPressureSummary; },
    get pressureInterfaceForceRowsUploadApproved() { return pressureInterfaceForceRowsUploadApproved; },
    get publishMlsMpmResidentStepArtifacts() { return publishMlsMpmResidentStepArtifacts; },
    get refreshMlsMpmGpuParticleBuffers() { return refreshMlsMpmGpuParticleBuffers; },
    get refreshMlsMpmMechanicsMaterialPhaseUpload() { return refreshMlsMpmMechanicsMaterialPhaseUpload; },
    get refreshSphGpuParticleBuffers() { return refreshSphGpuParticleBuffers; },
    get refreshSphThermalResponseGraphBuffers() { return refreshSphThermalResponseGraphBuffers; },
    get renderer() { return renderer; },
    get rendererOwnedWebGpuDeviceResult() { return rendererOwnedWebGpuDeviceResult; },
    get requestCachedOpticalGpuDevice() { return requestCachedOpticalGpuDevice; },
    get residentContinuationBuffersFromExecution() { return residentContinuationBuffersFromExecution; },
    get residentExecutionCleanupClaimIssuer() { return residentExecutionCleanupClaimIssuer; },
    get residentExecutionCleanupClaimRecords() { return residentExecutionCleanupClaimRecords; },
    get residentExecutionGenerationIsStale() { return residentExecutionGenerationIsStale; },
    get residentExecutionMatchesDevice() { return residentExecutionMatchesDevice; },
    get residentParticleUploadGeneration() { return residentParticleUploadGeneration; },
    get residentProductMassHandlesFromExecution() { return residentProductMassHandlesFromExecution; },
    get residentSpatialEpochU32() { return residentSpatialEpochU32; },
    get resolveMlsMpmAmbientPressureEvidence() { return resolveMlsMpmAmbientPressureEvidence; },
    get resolveSphNativeWebGpuSurfaceVisibleConsumerCapability() { return resolveSphNativeWebGpuSurfaceVisibleConsumerCapability; },
    get resolveSphSceneThermalStepOptions() { return resolveSphSceneThermalStepOptions; },
    get retireMlsMpmGpuParticleUpload() { return retireMlsMpmGpuParticleUpload; },
    get retireMlsMpmMechanicsMaterialPhaseUpload() { return retireMlsMpmMechanicsMaterialPhaseUpload; },
    get retireSphGpuParticleUpload() { return retireSphGpuParticleUpload; },
    get retireSphThermalResponseGraphUpload() { return retireSphThermalResponseGraphUpload; },
    get runMlsMpmG2pWithOptionalWebGpu() { return runMlsMpmG2pWithOptionalWebGpu; },
    get runMlsMpmGridUpdateWithOptionalWebGpu() { return runMlsMpmGridUpdateWithOptionalWebGpu; },
    get runMlsMpmResidentStepWithOptionalWebGpu() { return runMlsMpmResidentStepWithOptionalWebGpu; },
    get running() { return running; },
    get scene() { return scene; },
    get sceneRenderOwnershipPolicy() { return sceneRenderOwnershipPolicy; },
    get schroederPhaseVolumeAssignmentOverlayFeedback() { return schroederPhaseVolumeAssignmentOverlayFeedback; },
    set schroederPhaseVolumeAssignmentOverlayFeedback(value) { schroederPhaseVolumeAssignmentOverlayFeedback = value; },
    get sphDispersedMediumOpticalClosureTable() { return sphDispersedMediumOpticalClosureTable; },
    get sphDispersedMediumOpticsSeedRows() { return sphDispersedMediumOpticsSeedRows; },
    get sphGpuParticleSignature() { return sphGpuParticleSignature; },
    get sphGpuParticleState() { return sphGpuParticleState; },
    get sphGpuParticleUpload() { return sphGpuParticleUpload; },
    set sphGpuParticleUpload(value) { sphGpuParticleUpload = value; },
    get sphGpuParticleUploadRequestGate() { return sphGpuParticleUploadRequestGate; },
    get sphGpuParticleUploadSignature() { return sphGpuParticleUploadSignature; },
    set sphGpuParticleUploadSignature(value) { sphGpuParticleUploadSignature = value; },
    get sphReactionTable() { return sphReactionTable; },
    get sphResidentRenderState() { return sphResidentRenderState; },
    get sphResidentSurfaceDraw() { return sphResidentSurfaceDraw; },
    get sphResidentSurfaceDrawRenderBridge() { return sphResidentSurfaceDrawRenderBridge; },
    get sphThermalClosureGraphBuffers() { return sphThermalClosureGraphBuffers; },
    get sphThermalMaterialTable() { return sphThermalMaterialTable; },
    get sphThermalPhaseResponseTable() { return sphThermalPhaseResponseTable; },
    get sphThermalResponseGraphSignature() { return sphThermalResponseGraphSignature; },
    get sphThermalResponseGraphUpload() { return sphThermalResponseGraphUpload; },
    set sphThermalResponseGraphUpload(value) { sphThermalResponseGraphUpload = value; },
    get sphThermalResponseGraphUploadGeneration() { return sphThermalResponseGraphUploadGeneration; },
    set sphThermalResponseGraphUploadGeneration(value) { sphThermalResponseGraphUploadGeneration = value; },
    get sphThermalResponseGraphUploadRequestGate() { return sphThermalResponseGraphUploadRequestGate; },
    get sphThermalResponseGraphUploadSignature() { return sphThermalResponseGraphUploadSignature; },
    set sphThermalResponseGraphUploadSignature(value) { sphThermalResponseGraphUploadSignature = value; },
    get stageMechanicsTraceEnabled() { return stageMechanicsTraceEnabled; },
    get summarizeSchroederPhaseVolumeAssignmentOverlayFeedback() { return summarizeSchroederPhaseVolumeAssignmentOverlayFeedback; },
    get summarizeSchroederPhaseVolumeDiagnosticStatus() { return summarizeSchroederPhaseVolumeDiagnosticStatus; },
    get thermalResponseGraphUploadMatchesDevice() { return thermalResponseGraphUploadMatchesDevice; },
    get tickPageNativeNuclearCherenkovForExecution() { return tickPageNativeNuclearCherenkovForExecution; },
    get uploadMlsMpmMechanicsMaterialPhaseRecords() { return uploadMlsMpmMechanicsMaterialPhaseRecords; },
    get uploadPressureInterfaceForceRowsBuffer() { return uploadPressureInterfaceForceRowsBuffer; },
    get uploadSphThermalResponseGraphBuffers() { return uploadSphThermalResponseGraphBuffers; },
    get uploadedMechanicsMaterialPhaseRecordsMatch() { return uploadedMechanicsMaterialPhaseRecordsMatch; }
  };
  const stagedOverlayProofAndParticlesCtx = {
    get activeSchroederRenderProxyRetainedBufferLeases() { return activeSchroederRenderProxyRetainedBufferLeases; },
    get advanceMlsMpmResidentExecutionGeneration() { return advanceMlsMpmResidentExecutionGeneration; },
    get applySurfaceBatches() { return applySurfaceBatches; },
    get boxEdgeM() { return boxEdgeM; },
    set boxEdgeM(value) { boxEdgeM = value; },
    get buildSphDispersedMediumOpticsProducerSeedRowsForProspectiveFourLaneMaterialization() { return buildSphDispersedMediumOpticsProducerSeedRowsForProspectiveFourLaneMaterialization; },
    get buildSphDispersedMediumOpticsProducerSeedRowsFromParticleState() { return buildSphDispersedMediumOpticsProducerSeedRowsFromParticleState; },
    get buildSphReactionTableFromViewState() { return buildSphReactionTableFromViewState; },
    get buildSphThermalClosureGraphBuffers() { return buildSphThermalClosureGraphBuffers; },
    get buildSphThermalMaterialTable() { return buildSphThermalMaterialTable; },
    get buildSphThermalPhaseResponseTable() { return buildSphThermalPhaseResponseTable; },
    get camera() { return camera; },
    get captureResidentRenderSurfaceState() { return captureResidentRenderSurfaceState; },
    get clearAllPageNativeNuclearDevices() { return clearAllPageNativeNuclearDevices; },
    get clearMlsMpmGpuParticleUpload() { return clearMlsMpmGpuParticleUpload; },
    get clearMlsMpmMechanicsMaterialPhaseUpload() { return clearMlsMpmMechanicsMaterialPhaseUpload; },
    get clearMlsMpmResidentExecutionArtifacts() { return clearMlsMpmResidentExecutionArtifacts; },
    get clearSphGpuParticleUpload() { return clearSphGpuParticleUpload; },
    get clearSphResidentSurfaceDrawArtifacts() { return clearSphResidentSurfaceDrawArtifacts; },
    get clearSphThermalResponseGraphUpload() { return clearSphThermalResponseGraphUpload; },
    get collectiveOpticalGpuTable() { return collectiveOpticalGpuTable; },
    set collectiveOpticalGpuTable(value) { collectiveOpticalGpuTable = value; },
    get collectiveOpticalRouteDescriptors() { return collectiveOpticalRouteDescriptors; },
    set collectiveOpticalRouteDescriptors(value) { collectiveOpticalRouteDescriptors = value; },
    get compactPositionCameraUniformPayload() { return compactPositionCameraUniformPayload; },
    get createContinuousSurfaceBatches() { return createContinuousSurfaceBatches; },
    get createResidentMaterialSeedSurfaceBatches() { return createResidentMaterialSeedSurfaceBatches; },
    get createResidentRenderSurfaceBatches() { return createResidentRenderSurfaceBatches; },
    get createSphNativeSurfacePreparedCandidateSubmission() { return createSphNativeSurfacePreparedCandidateSubmission; },
    get currentAmbientTemperatureK() { return currentAmbientTemperatureK; },
    set currentAmbientTemperatureK(value) { currentAmbientTemperatureK = value; },
    get currentMaterialProperties() { return currentMaterialProperties; },
    set currentMaterialProperties(value) { currentMaterialProperties = value; },
    get currentNuclearCherenkovSources() { return currentNuclearCherenkovSources; },
    set currentNuclearCherenkovSources(value) { currentNuclearCherenkovSources = value; },
    get currentPhysicalLawGroups() { return currentPhysicalLawGroups; },
    set currentPhysicalLawGroups(value) { currentPhysicalLawGroups = value; },
    get currentReactionActivationPolicy() { return currentReactionActivationPolicy; },
    set currentReactionActivationPolicy(value) { currentReactionActivationPolicy = value; },
    get currentRenderDomainCounts() { return currentRenderDomainCounts; },
    set currentRenderDomainCounts(value) { currentRenderDomainCounts = value; },
    get currentRequestedPhysicalLawGroups() { return currentRequestedPhysicalLawGroups; },
    set currentRequestedPhysicalLawGroups(value) { currentRequestedPhysicalLawGroups = value; },
    get currentSurfaceBatchIdentitySignature() { return currentSurfaceBatchIdentitySignature; },
    set currentSurfaceBatchIdentitySignature(value) { currentSurfaceBatchIdentitySignature = value; },
    get currentSurfaceTensionLawAdmission() { return currentSurfaceTensionLawAdmission; },
    set currentSurfaceTensionLawAdmission(value) { currentSurfaceTensionLawAdmission = value; },
    get currentThermalEnvironmentAuthority() { return currentThermalEnvironmentAuthority; },
    set currentThermalEnvironmentAuthority(value) { currentThermalEnvironmentAuthority = value; },
    get currentWallReservoirAuthority() { return currentWallReservoirAuthority; },
    set currentWallReservoirAuthority(value) { currentWallReservoirAuthority = value; },
    get currentWallTemperaturesK() { return currentWallTemperaturesK; },
    set currentWallTemperaturesK(value) { currentWallTemperaturesK = value; },
    get destroyPressureInterfaceForceRowsUpload() { return destroyPressureInterfaceForceRowsUpload; },
    get dims() { return dims; },
    get ensureStagedSphNativeSurfaceCandidateForegroundValidationTargets() { return ensureStagedSphNativeSurfaceCandidateForegroundValidationTargets; },
    get forceViewportRefreshBurst() { return forceViewportRefreshBurst; },
    get GPU_MAP_MODE() { return GPU_MAP_MODE; },
    get hasVisibleResidentSurfaceDrawBridge() { return hasVisibleResidentSurfaceDrawBridge; },
    get markSphResidentSurfaceDrawOverlayRetained() { return markSphResidentSurfaceDrawOverlayRetained; },
    get maybeRunWorkerOffscreenResidentStageChainAuto() { return maybeRunWorkerOffscreenResidentStageChainAuto; },
    get mergeSameMaterialPhaseSurfaceBatchesForRenderField() { return mergeSameMaterialPhaseSurfaceBatchesForRenderField; },
    get mlsMpmGpuParticleState() { return mlsMpmGpuParticleState; },
    set mlsMpmGpuParticleState(value) { mlsMpmGpuParticleState = value; },
    get mlsMpmMechanicsMaterialPhaseSignature() { return mlsMpmMechanicsMaterialPhaseSignature; },
    get mlsMpmMechanicsMaterialPhaseUpload() { return mlsMpmMechanicsMaterialPhaseUpload; },
    set mlsMpmMechanicsMaterialPhaseUpload(value) { mlsMpmMechanicsMaterialPhaseUpload = value; },
    get mlsMpmMechanicsMaterialPhaseUploadSignature() { return mlsMpmMechanicsMaterialPhaseUploadSignature; },
    set mlsMpmMechanicsMaterialPhaseUploadSignature(value) { mlsMpmMechanicsMaterialPhaseUploadSignature = value; },
    get mlsMpmMechanicsMaterialTable() { return mlsMpmMechanicsMaterialTable; },
    set mlsMpmMechanicsMaterialTable(value) { mlsMpmMechanicsMaterialTable = value; },
    get mlsMpmMechanicsPrediction() { return mlsMpmMechanicsPrediction; },
    set mlsMpmMechanicsPrediction(value) { mlsMpmMechanicsPrediction = value; },
    get mlsMpmMechanicsPredictionSignature() { return mlsMpmMechanicsPredictionSignature; },
    set mlsMpmMechanicsPredictionSignature(value) { mlsMpmMechanicsPredictionSignature = value; },
    get nativeSurfaceCandidateStageCleanupClaimIssuer() { return nativeSurfaceCandidateStageCleanupClaimIssuer; },
    get nativeWebGpuKnownLostDeviceSet() { return nativeWebGpuKnownLostDeviceSet; },
    get normalizePhysicalLawGroups() { return normalizePhysicalLawGroups; },
    get normalizeRenderDomainCounts() { return normalizeRenderDomainCounts; },
    get nowMs() { return nowMs; },
    get opticalGpuTable() { return opticalGpuTable; },
    set opticalGpuTable(value) { opticalGpuTable = value; },
    get publishSphResidentMaterialInterfaceState() { return publishSphResidentMaterialInterfaceState; },
    get publishSphResidentPressureInterfaceState() { return publishSphResidentPressureInterfaceState; },
    get reactionTablesExactlyEqual() { return reactionTablesExactlyEqual; },
    get rebuildOpticalStateForSurfaceBatchesWithCache() { return rebuildOpticalStateForSurfaceBatchesWithCache; },
    get releaseStagedSphNativeSurfaceCandidateForegroundValidationTargets() { return releaseStagedSphNativeSurfaceCandidateForegroundValidationTargets; },
    get releaseThreeSurfaceSuppression() { return releaseThreeSurfaceSuppression; },
    get renderDomainPositionBoundsFromPositions() { return renderDomainPositionBoundsFromPositions; },
    get replaceStagedSphNativeSurfaceCandidateForegroundReadbackBuffer() { return replaceStagedSphNativeSurfaceCandidateForegroundReadbackBuffer; },
    get residentSurfaceBatchIdentitySignature() { return residentSurfaceBatchIdentitySignature; },
    get running() { return running; },
    set running(value) { running = value; },
    get runSphNativeSurfaceCandidateValidationTransaction() { return runSphNativeSurfaceCandidateValidationTransaction; },
    get sameMaterialDomainMergeDiagnosticsFromBatches() { return sameMaterialDomainMergeDiagnosticsFromBatches; },
    get scene() { return scene; },
    get sceneLightingProfile() { return sceneLightingProfile; },
    set sceneLightingProfile(value) { sceneLightingProfile = value; },
    get shouldRetainResidentSurfaceDrawOverlay() { return shouldRetainResidentSurfaceDrawOverlay; },
    get SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE() { return SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE; },
    get SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE() { return SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE; },
    get SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS() { return SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS; },
    get sphCollectiveOpticalStaticInputsFromViewState() { return sphCollectiveOpticalStaticInputsFromViewState; },
    get sphDispersedMediumOpticalClosureTable() { return sphDispersedMediumOpticalClosureTable; },
    set sphDispersedMediumOpticalClosureTable(value) { sphDispersedMediumOpticalClosureTable = value; },
    get sphDispersedMediumOpticsSeedRows() { return sphDispersedMediumOpticsSeedRows; },
    set sphDispersedMediumOpticsSeedRows(value) { sphDispersedMediumOpticsSeedRows = value; },
    get sphGpuParticleState() { return sphGpuParticleState; },
    set sphGpuParticleState(value) { sphGpuParticleState = value; },
    get sphNativeCherenkovVolumetricRenderer() { return sphNativeCherenkovVolumetricRenderer; },
    set sphNativeCherenkovVolumetricRenderer(value) { sphNativeCherenkovVolumetricRenderer = value; },
    get sphNativeNuclearDevices() { return sphNativeNuclearDevices; },
    get sphNativeNuclearSeedResetPending() { return sphNativeNuclearSeedResetPending; },
    set sphNativeNuclearSeedResetPending(value) { sphNativeNuclearSeedResetPending = value; },
    get sphNativeSurfaceCandidateForegroundValidationSerial() { return sphNativeSurfaceCandidateForegroundValidationSerial; },
    set sphNativeSurfaceCandidateForegroundValidationSerial(value) { sphNativeSurfaceCandidateForegroundValidationSerial = value; },
    get sphNativeSurfaceCandidateForegroundValidationTargets() { return sphNativeSurfaceCandidateForegroundValidationTargets; },
    set sphNativeSurfaceCandidateForegroundValidationTargets(value) { sphNativeSurfaceCandidateForegroundValidationTargets = value; },
    get sphNativeSurfaceRenderBridgeTransactionRecord() { return sphNativeSurfaceRenderBridgeTransactionRecord; },
    get sphParticleGasSeedActionable() { return sphParticleGasSeedActionable; },
    set sphParticleGasSeedActionable(value) { sphParticleGasSeedActionable = value; },
    get sphProspectiveFourLaneDispersedMediumOpticsSeedRows() { return sphProspectiveFourLaneDispersedMediumOpticsSeedRows; },
    set sphProspectiveFourLaneDispersedMediumOpticsSeedRows(value) { sphProspectiveFourLaneDispersedMediumOpticsSeedRows = value; },
    get sphReactionTable() { return sphReactionTable; },
    set sphReactionTable(value) { sphReactionTable = value; },
    get sphResidentNativeSurfaceResourceGeneration() { return sphResidentNativeSurfaceResourceGeneration; },
    set sphResidentNativeSurfaceResourceGeneration(value) { sphResidentNativeSurfaceResourceGeneration = value; },
    get sphResidentRenderState() { return sphResidentRenderState; },
    set sphResidentRenderState(value) { sphResidentRenderState = value; },
    get sphResidentSurfaceDraw() { return sphResidentSurfaceDraw; },
    set sphResidentSurfaceDraw(value) { sphResidentSurfaceDraw = value; },
    get sphResidentSurfaceDrawRenderBridge() { return sphResidentSurfaceDrawRenderBridge; },
    set sphResidentSurfaceDrawRenderBridge(value) { sphResidentSurfaceDrawRenderBridge = value; },
    get sphThermalClosureGraphBuffers() { return sphThermalClosureGraphBuffers; },
    set sphThermalClosureGraphBuffers(value) { sphThermalClosureGraphBuffers = value; },
    get sphThermalMaterialTable() { return sphThermalMaterialTable; },
    set sphThermalMaterialTable(value) { sphThermalMaterialTable = value; },
    get sphThermalPhaseResponseTable() { return sphThermalPhaseResponseTable; },
    set sphThermalPhaseResponseTable(value) { sphThermalPhaseResponseTable = value; },
    get sphThermalResponseGraphSignature() { return sphThermalResponseGraphSignature; },
    get sphThermalResponseGraphUpload() { return sphThermalResponseGraphUpload; },
    set sphThermalResponseGraphUpload(value) { sphThermalResponseGraphUpload = value; },
    get sphThermalResponseGraphUploadSignature() { return sphThermalResponseGraphUploadSignature; },
    set sphThermalResponseGraphUploadSignature(value) { sphThermalResponseGraphUploadSignature = value; },
    get stagedSphNativeSurfaceCandidateDrawPlan() { return stagedSphNativeSurfaceCandidateDrawPlan; },
    get stagedSphNativeSurfaceCandidateValidationResult() { return stagedSphNativeSurfaceCandidateValidationResult; },
    get stagedSphNativeSurfaceRenderBridgeCandidates() { return stagedSphNativeSurfaceRenderBridgeCandidates; },
    get stagedSphResidentSurfaceDrawCandidates() { return stagedSphResidentSurfaceDrawCandidates; },
    get surfaces() { return surfaces; },
    get thermalMaterialTablesExactlyEqual() { return thermalMaterialTablesExactlyEqual; },
    get Three() { return Three; },
    get useResidentThreeSurfaceBridgeByDefault() { return useResidentThreeSurfaceBridgeByDefault; },
    get validateSchroederNativeSurfaceDrawForFrame() { return validateSchroederNativeSurfaceDrawForFrame; },
    get validateSphNativeSurfaceCandidatePresentationSnapshot() { return validateSphNativeSurfaceCandidatePresentationSnapshot; },
    get workerSchroederLaneState() { return workerSchroederLaneState; },
    set workerSchroederLaneState(value) { workerSchroederLaneState = value; }
  };
  const overlayRenderPassRunnerCtx = {
    get activeSchroederRenderProxyRetainedBufferLeases() { return activeSchroederRenderProxyRetainedBufferLeases; },
    get assignResidentSurfaceVisibleGpuConsumer() { return assignResidentSurfaceVisibleGpuConsumer; },
    get beginSphNativeWebGpuSurfaceConsumerOffscreenValidation() { return beginSphNativeWebGpuSurfaceConsumerOffscreenValidation; },
    get beginSphNativeWebGpuSurfaceConsumerPixelValidation() { return beginSphNativeWebGpuSurfaceConsumerPixelValidation; },
    get beginSphNativeWebGpuSurfaceConsumerReadbackSmokeValidation() { return beginSphNativeWebGpuSurfaceConsumerReadbackSmokeValidation; },
    get camera() { return camera; },
    get compactPositionCameraUniformPayload() { return compactPositionCameraUniformPayload; },
    get configureSphNativeWebGpuSurfaceConsumerForCurrentCanvas() { return configureSphNativeWebGpuSurfaceConsumerForCurrentCanvas; },
    get createSphNativeSurfaceCandidateSchroederProxyPlan() { return createSphNativeSurfaceCandidateSchroederProxyPlan; },
    get createSphNativeSurfacePreparedCandidateSubmission() { return createSphNativeSurfacePreparedCandidateSubmission; },
    get currentNuclearCherenkovSources() { return currentNuclearCherenkovSources; },
    set currentNuclearCherenkovSources(value) { currentNuclearCherenkovSources = value; },
    get drawSphNativeSurfaceBackgroundImage() { return drawSphNativeSurfaceBackgroundImage; },
    get drawSphNativeSurfaceBoxWireframe() { return drawSphNativeSurfaceBoxWireframe; },
    get ensureSphNativeCherenkovVolumetricRenderer() { return ensureSphNativeCherenkovVolumetricRenderer; },
    get ensureSphResidentSurfaceDrawDepthView() { return ensureSphResidentSurfaceDrawDepthView; },
    get ensureSphResidentSurfaceEnvMap() { return ensureSphResidentSurfaceEnvMap; },
    get ensureSphResidentSurfaceRefractionBackfaceDepth() { return ensureSphResidentSurfaceRefractionBackfaceDepth; },
    get ensureSphResidentSurfaceRefractionCopy() { return ensureSphResidentSurfaceRefractionCopy; },
    get flushSphNativeWebGpuSurfaceDeferredResourceReleases() { return flushSphNativeWebGpuSurfaceDeferredResourceReleases; },
    get isThreeResidentRenderRowBridgeMode() { return isThreeResidentRenderRowBridgeMode; },
    get markSphNativeSurfaceRenderBridgeFirstFrameSubmitted() { return markSphNativeSurfaceRenderBridgeFirstFrameSubmitted; },
    get nativeSurfaceCandidateStageCleanupClaimIssuer() { return nativeSurfaceCandidateStageCleanupClaimIssuer; },
    get nativeSurfaceStateDirty() { return nativeSurfaceStateDirty; },
    set nativeSurfaceStateDirty(value) { nativeSurfaceStateDirty = value; },
    get nativeWebGpuKnownLostDeviceSet() { return nativeWebGpuKnownLostDeviceSet; },
    get nowMs() { return nowMs; },
    get publishResidentRenderStateSurfaceDrawRenderBridgeDiagnostics() { return publishResidentRenderStateSurfaceDrawRenderBridgeDiagnostics; },
    get publishResidentSurfaceDrawRenderBridgeDiagnostics() { return publishResidentSurfaceDrawRenderBridgeDiagnostics; },
    get publishSphNativeWebGpuSurfaceConsumerOffscreenValidation() { return publishSphNativeWebGpuSurfaceConsumerOffscreenValidation; },
    get publishSphNativeWebGpuSurfaceConsumerPixelValidation() { return publishSphNativeWebGpuSurfaceConsumerPixelValidation; },
    get refreshSchroederRenderProxyNativeExecutorForBridge() { return refreshSchroederRenderProxyNativeExecutorForBridge; },
    get releaseSphResidentSurfaceRefractionTargetsWhenOpaque() { return releaseSphResidentSurfaceRefractionTargetsWhenOpaque; },
    get rendererBackendName() { return rendererBackendName; },
    get RESIDENT_NO_FULL_READBACK_MODE() { return RESIDENT_NO_FULL_READBACK_MODE; },
    get residentGpuRefreshInFlightCount() { return residentGpuRefreshInFlightCount; },
    set residentGpuRefreshInFlightCount(value) { residentGpuRefreshInFlightCount = value; },
    get residentGpuSubmissionPaused() { return residentGpuSubmissionPaused; },
    get residentGpuWorkInFlightCount() { return residentGpuWorkInFlightCount; },
    set residentGpuWorkInFlightCount(value) { residentGpuWorkInFlightCount = value; },
    get residentSurfaceDrawOrder() { return residentSurfaceDrawOrder; },
    get residentSurfaceDrawPipelineKey() { return residentSurfaceDrawPipelineKey; },
    get resizeSphResidentSurfaceDrawOverlayCanvas() { return resizeSphResidentSurfaceDrawOverlayCanvas; },
    get resolveResidentSurfaceBufferHandoff() { return resolveResidentSurfaceBufferHandoff; },
    get resolveResidentSurfaceVisibleGpuConsumer() { return resolveResidentSurfaceVisibleGpuConsumer; },
    get resolveSphNativeSurfaceDiagnosticDrawPlan() { return resolveSphNativeSurfaceDiagnosticDrawPlan; },
    get resolveSphNativeWebGpuSurfaceConsumerDebugMode() { return resolveSphNativeWebGpuSurfaceConsumerDebugMode; },
    get resolveSphNativeWebGpuSurfaceValidationCadence() { return resolveSphNativeWebGpuSurfaceValidationCadence; },
    get resolveSphNativeWebGpuSurfaceVisibleConsumerCapability() { return resolveSphNativeWebGpuSurfaceVisibleConsumerCapability; },
    get retrySphNativeSurfacePendingProvisionalResourceReceipt() { return retrySphNativeSurfacePendingProvisionalResourceReceipt; },
    get running() { return running; },
    set running(value) { running = value; },
    get scene() { return scene; },
    get sceneBackgroundImageUrl() { return sceneBackgroundImageUrl; },
    set sceneBackgroundImageUrl(value) { sceneBackgroundImageUrl = value; },
    get sceneLightingProfile() { return sceneLightingProfile; },
    set sceneLightingProfile(value) { sceneLightingProfile = value; },
    get scheduleSphNativeWebGpuSurfaceConsumerFrame() { return scheduleSphNativeWebGpuSurfaceConsumerFrame; },
    get scheduleSphNativeWebGpuSurfaceValidationPendingTimeout() { return scheduleSphNativeWebGpuSurfaceValidationPendingTimeout; },
    get SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE() { return SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE; },
    get SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE() { return SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE; },
    get SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_CLEAR_SENTINEL_VALUE() { return SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_CLEAR_SENTINEL_VALUE; },
    get SPH_RENDER_ROW_WEBGPU_OVERLAY_CAMERA_FLOATS() { return SPH_RENDER_ROW_WEBGPU_OVERLAY_CAMERA_FLOATS; },
    get SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT() { return SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT; },
    get SPH_RESIDENT_SURFACE_REFRACTION_BACKFACE_DEPTH_FORMAT() { return SPH_RESIDENT_SURFACE_REFRACTION_BACKFACE_DEPTH_FORMAT; },
    get SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE() { return SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE; },
    get sphNativeCherenkovVolumetricRenderer() { return sphNativeCherenkovVolumetricRenderer; },
    set sphNativeCherenkovVolumetricRenderer(value) { sphNativeCherenkovVolumetricRenderer = value; },
    get sphNativeCherenkovVolumetricRendererDevice() { return sphNativeCherenkovVolumetricRendererDevice; },
    set sphNativeCherenkovVolumetricRendererDevice(value) { sphNativeCherenkovVolumetricRendererDevice = value; },
    get sphNativeCherenkovVolumetricRendererKey() { return sphNativeCherenkovVolumetricRendererKey; },
    set sphNativeCherenkovVolumetricRendererKey(value) { sphNativeCherenkovVolumetricRendererKey = value; },
    get sphNativeNuclearDevices() { return sphNativeNuclearDevices; },
    get sphNativeNuclearSeedResetPending() { return sphNativeNuclearSeedResetPending; },
    set sphNativeNuclearSeedResetPending(value) { sphNativeNuclearSeedResetPending = value; },
    get sphNativeSurfaceProvisionalResourceReceipt() { return sphNativeSurfaceProvisionalResourceReceipt; },
    get sphNativeSurfaceRenderBridgeTransactionRecord() { return sphNativeSurfaceRenderBridgeTransactionRecord; },
    get sphResidentNativeSurfaceResourceGeneration() { return sphResidentNativeSurfaceResourceGeneration; },
    set sphResidentNativeSurfaceResourceGeneration(value) { sphResidentNativeSurfaceResourceGeneration = value; },
    get sphResidentRenderState() { return sphResidentRenderState; },
    set sphResidentRenderState(value) { sphResidentRenderState = value; },
    get sphResidentSurfaceDraw() { return sphResidentSurfaceDraw; },
    set sphResidentSurfaceDraw(value) { sphResidentSurfaceDraw = value; },
    get sphResidentSurfaceDrawRenderBridge() { return sphResidentSurfaceDrawRenderBridge; },
    set sphResidentSurfaceDrawRenderBridge(value) { sphResidentSurfaceDrawRenderBridge = value; },
    get stagedSphNativeSurfaceRenderBridgeCandidates() { return stagedSphNativeSurfaceRenderBridgeCandidates; },
    get stagedSphResidentSurfaceDrawCandidates() { return stagedSphResidentSurfaceDrawCandidates; },
    get Three() { return Three; },
    get trackResidentSurfaceDrawSubmitFence() { return trackResidentSurfaceDrawSubmitFence; },
    get updateResidentSurfaceDrawRenderBridgeDiagnostics() { return updateResidentSurfaceDrawRenderBridgeDiagnostics; },
    get validateSchroederNativeSurfaceDrawForFrame() { return validateSchroederNativeSurfaceDrawForFrame; },
    get validateSphNativeSurfaceCandidatePresentationSnapshot() { return validateSphNativeSurfaceCandidatePresentationSnapshot; }
  };
  const schroederStepRunnersCtx = {
    get beginSchroederSpatialSuccessorSourceFamilyConsumption() { return beginSchroederSpatialSuccessorSourceFamilyConsumption; },
    get cloneMlsMpmParticleStateForNext() { return cloneMlsMpmParticleStateForNext; },
    get cloneSphParticleStateForNext() { return cloneSphParticleStateForNext; },
    get compactPageVisibleGpuReadbackTelemetry() { return compactPageVisibleGpuReadbackTelemetry; },
    get compactPhaseVolumeSurfaceStressSubmissionForScene() { return compactPhaseVolumeSurfaceStressSubmissionForScene; },
    get createSchroederPhaseVolumeAssignmentOverlayFeedbackCacheEntry() { return createSchroederPhaseVolumeAssignmentOverlayFeedbackCacheEntry; },
    get currentMaterialProperties() { return currentMaterialProperties; },
    set currentMaterialProperties(value) { currentMaterialProperties = value; },
    get currentPhysicalLawGroups() { return currentPhysicalLawGroups; },
    set currentPhysicalLawGroups(value) { currentPhysicalLawGroups = value; },
    get destroyMlsMpmResidentStepBuffers() { return destroyMlsMpmResidentStepBuffers; },
    get dims() { return dims; },
    get enableResidentGpuTimestampProfiling() { return enableResidentGpuTimestampProfiling; },
    get exactPhaseVolumeSurfaceStressSubmissionForScene() { return exactPhaseVolumeSurfaceStressSubmissionForScene; },
    get GPU_BUFFER_USAGE() { return GPU_BUFFER_USAGE; },
    get isFinalizedSchroederSpatialSuccessorSourceFamily() { return isFinalizedSchroederSpatialSuccessorSourceFamily; },
    get MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_FINAL_ONLY() { return MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_FINAL_ONLY; },
    get MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_NONE() { return MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_NONE; },
    get mlsMpmResidentExecutionGeneration() { return mlsMpmResidentExecutionGeneration; },
    set mlsMpmResidentExecutionGeneration(value) { mlsMpmResidentExecutionGeneration = value; },
    get mlsMpmResidentStep() { return mlsMpmResidentStep; },
    set mlsMpmResidentStep(value) { mlsMpmResidentStep = value; },
    get mlsMpmResidentSteps() { return mlsMpmResidentSteps; },
    set mlsMpmResidentSteps(value) { mlsMpmResidentSteps = value; },
    get nowMs() { return nowMs; },
    get refreshSphResidentMaterialInterfaceState() { return refreshSphResidentMaterialInterfaceState; },
    get residentExecutionCleanupClaimRecords() { return residentExecutionCleanupClaimRecords; },
    get resolveResidentGpuQueueStageRecorder() { return resolveResidentGpuQueueStageRecorder; },
    get resolveSchroederSceneHierarchyQueueOrderedTransfer() { return resolveSchroederSceneHierarchyQueueOrderedTransfer; },
    get retainedContinuationBuffersFromUploads() { return retainedContinuationBuffersFromUploads; },
    get runMlsMpmResidentStepsWithOptionalWebGpu() { return runMlsMpmResidentStepsWithOptionalWebGpu; },
    get runMlsMpmResidentStepWithOptionalWebGpu() { return runMlsMpmResidentStepWithOptionalWebGpu; },
    get runSchroederSameLevelMechanicsWebGpu() { return runSchroederSameLevelMechanicsWebGpu; },
    get scene() { return scene; },
    get SCHROEDER_COMPACT_PHASE_VOLUME_DIAGNOSTIC_READBACK_MODE() { return SCHROEDER_COMPACT_PHASE_VOLUME_DIAGNOSTIC_READBACK_MODE; },
    get SCHROEDER_NO_FULL_READBACK_MODE() { return SCHROEDER_NO_FULL_READBACK_MODE; },
    get schroederParticleStorageAdoptionGuardState() { return schroederParticleStorageAdoptionGuardState; },
    set schroederParticleStorageAdoptionGuardState(value) { schroederParticleStorageAdoptionGuardState = value; },
    get settleSchroederSpatialEpochBatchEvidence() { return settleSchroederSpatialEpochBatchEvidence; },
    get sphResidentSchroederActiveNodeCompaction() { return sphResidentSchroederActiveNodeCompaction; },
    set sphResidentSchroederActiveNodeCompaction(value) { sphResidentSchroederActiveNodeCompaction = value; },
    get sphResidentSchroederLawNeighborTraversal() { return sphResidentSchroederLawNeighborTraversal; },
    set sphResidentSchroederLawNeighborTraversal(value) { sphResidentSchroederLawNeighborTraversal = value; },
    get sphResidentSchroederPhaseVolumeMigration() { return sphResidentSchroederPhaseVolumeMigration; },
    set sphResidentSchroederPhaseVolumeMigration(value) { sphResidentSchroederPhaseVolumeMigration = value; },
    get summarizeSchroederPhaseVolumeAssignmentOverlayFeedback() { return summarizeSchroederPhaseVolumeAssignmentOverlayFeedback; },
    get summarizeSchroederPhaseVolumeDiagnosticStatus() { return summarizeSchroederPhaseVolumeDiagnosticStatus; }
  };
  const residentRenderFieldRunnerCtx = {
    get admitSchroederNativeSurfaceTranslation() { return admitSchroederNativeSurfaceTranslation; },
    get assignResidentSurfaceVisibleGpuConsumer() { return assignResidentSurfaceVisibleGpuConsumer; },
    get attachAdditionalNativeSurfaceDraws() { return attachAdditionalNativeSurfaceDraws; },
    get attachNativeSurfaceTemperatureRowsToTranslation() { return attachNativeSurfaceTemperatureRowsToTranslation; },
    get buildSphResidentSurfaceDrawBridge() { return buildSphResidentSurfaceDrawBridge; },
    get buildWebGpuMarchingCubesExtensionSurfaceRowsWebGpu() { return buildWebGpuMarchingCubesExtensionSurfaceRowsWebGpu; },
    get createRenderFieldBufferVolumeDescriptors() { return createRenderFieldBufferVolumeDescriptors; },
    get createSphResidentRenderRowsThreePointBridge() { return createSphResidentRenderRowsThreePointBridge; },
    get createSphResidentRenderRowsWebGpuOverlayBridge() { return createSphResidentRenderRowsWebGpuOverlayBridge; },
    get currentWorkerOffscreenPresentationStatus() { return currentWorkerOffscreenPresentationStatus; },
    get currentWorkerOffscreenRenderRowsStatus() { return currentWorkerOffscreenRenderRowsStatus; },
    get dims() { return dims; },
    get discardStagedSphResidentSurfaceDrawCandidate() { return discardStagedSphResidentSurfaceDrawCandidate; },
    get encodeAndSubmitNativeSurfaceTemperatureRows() { return encodeAndSubmitNativeSurfaceTemperatureRows; },
    get extractNativeMarchingCubesSurfaceForRenderFieldDescriptor() { return extractNativeMarchingCubesSurfaceForRenderFieldDescriptor; },
    get finiteNumberOrNull() { return finiteNumberOrNull; },
    get markSphResidentRenderProgress() { return markSphResidentRenderProgress; },
    get mlsMpmResidentExecutionGeneration() { return mlsMpmResidentExecutionGeneration; },
    set mlsMpmResidentExecutionGeneration(value) { mlsMpmResidentExecutionGeneration = value; },
    get mlsMpmResidentStepSignature() { return mlsMpmResidentStepSignature; },
    set mlsMpmResidentStepSignature(value) { mlsMpmResidentStepSignature = value; },
    get mlsMpmResidentStepsSignature() { return mlsMpmResidentStepsSignature; },
    set mlsMpmResidentStepsSignature(value) { mlsMpmResidentStepsSignature = value; },
    get nextAdditionalNativeSurfaceGeneration() { return nextAdditionalNativeSurfaceGeneration; },
    get refreshSphResidentSurfaceDrawFromExtension() { return refreshSphResidentSurfaceDrawFromExtension; },
    get releaseUncommittedNativeSurfaceResources() { return releaseUncommittedNativeSurfaceResources; },
    get RESIDENT_FULL_READBACK_MODE() { return RESIDENT_FULL_READBACK_MODE; },
    get RESIDENT_NO_FULL_READBACK_MODE() { return RESIDENT_NO_FULL_READBACK_MODE; },
    get residentSurfaceDrawUnavailable() { return residentSurfaceDrawUnavailable; },
    get resolveResidentSurfaceBufferHandoff() { return resolveResidentSurfaceBufferHandoff; },
    get resolveResidentSurfaceVisibleGpuConsumer() { return resolveResidentSurfaceVisibleGpuConsumer; },
    get resolveSphNativeWebGpuSurfaceVisibleConsumerCapability() { return resolveSphNativeWebGpuSurfaceVisibleConsumerCapability; },
    get scene() { return scene; },
    get scheduleStagedSphResidentSurfaceDrawCandidateValidation() { return scheduleStagedSphResidentSurfaceDrawCandidateValidation; },
    get SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE() { return SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE; },
    get SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE() { return SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE; },
    get SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE() { return SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE; },
    get SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY() { return SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY; },
    get SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE() { return SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE; },
    get SPH_THREE_RENDER_ROW_POINTS_BRIDGE_STATUS() { return SPH_THREE_RENDER_ROW_POINTS_BRIDGE_STATUS; },
    get SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE() { return SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE; },
    get SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_STATUS() { return SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_STATUS; },
    get SPH_THREE_WEBGPU_BINDING_REASON() { return SPH_THREE_WEBGPU_BINDING_REASON; },
    get SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE() { return SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE; },
    get SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE() { return SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE; },
    get SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_STATUS() { return SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_STATUS; },
    get SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE() { return SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE; },
    get SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_STATUS() { return SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_STATUS; },
    get sphResidentSurfaceDrawRenderBridge() { return sphResidentSurfaceDrawRenderBridge; },
    set sphResidentSurfaceDrawRenderBridge(value) { sphResidentSurfaceDrawRenderBridge = value; },
    get stagedSphResidentSurfaceDrawCandidate() { return stagedSphResidentSurfaceDrawCandidate; },
    get summarizeRenderFieldBufferVolumeDescriptors() { return summarizeRenderFieldBufferVolumeDescriptors; },
    get suppressThreeSurfaceMeshesForResidentOverlay() { return suppressThreeSurfaceMeshesForResidentOverlay; }
  };
  const residentRenderRowAndStateRunnerCtx = {
    get applyResidentRenderSourceMetadata() { return applyResidentRenderSourceMetadata; },
    get applySurfaceBatches() { return applySurfaceBatches; },
    get applySurfaceFields() { return applySurfaceFields; },
    get buildSphPhysicsMaterialInterfaceFieldWebGpu() { return buildSphPhysicsMaterialInterfaceFieldWebGpu; },
    get buildSphRenderFieldSourceLocalWebGpu() { return buildSphRenderFieldSourceLocalWebGpu; },
    get buildSphRenderFieldWebGpu() { return buildSphRenderFieldWebGpu; },
    get decodeSphRenderRows() { return decodeSphRenderRows; },
    get destroyResidentRenderFieldRowsBufferPool() { return destroyResidentRenderFieldRowsBufferPool; },
    get enableSourceLocalRenderField() { return enableSourceLocalRenderField; },
    get ensureResidentRenderFieldRowsBufferPool() { return ensureResidentRenderFieldRowsBufferPool; },
    get FIELD_PADDING() { return FIELD_PADDING; },
    get finiteNumberOrNull() { return finiteNumberOrNull; },
    get hasCpuSurfaceGeometryBatches() { return hasCpuSurfaceGeometryBatches; },
    get markSphResidentRenderProgress() { return markSphResidentRenderProgress; },
    get nowMs() { return nowMs; },
    get peerComputeRenderOwnershipPolicyRenderStateFields() { return peerComputeRenderOwnershipPolicyRenderStateFields; },
    get publishSphResidentMaterialInterfaceState() { return publishSphResidentMaterialInterfaceState; },
    get refEdgeM() { return refEdgeM; },
    get RESIDENT_FULL_READBACK_MODE() { return RESIDENT_FULL_READBACK_MODE; },
    get RESIDENT_NO_FULL_READBACK_MODE() { return RESIDENT_NO_FULL_READBACK_MODE; },
    get resolveResidentGpuQueueStageRecorder() { return resolveResidentGpuQueueStageRecorder; },
    get scene() { return scene; },
    get SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_PRODUCTION() { return SPH_RENDER_FIELD_SOURCE_LOCAL_MODE_PRODUCTION; },
    get SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE() { return SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE; },
    get SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE() { return SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE; },
    get sphGpuParticleUpload() { return sphGpuParticleUpload; },
    set sphGpuParticleUpload(value) { sphGpuParticleUpload = value; },
    get sphReactionTable() { return sphReactionTable; },
    set sphReactionTable(value) { sphReactionTable = value; },
    get sphResidentLastRenderFieldSimTimeS() { return sphResidentLastRenderFieldSimTimeS; },
    set sphResidentLastRenderFieldSimTimeS(value) { sphResidentLastRenderFieldSimTimeS = value; },
    get sphResidentRenderSurfaceState() { return sphResidentRenderSurfaceState; },
    set sphResidentRenderSurfaceState(value) { sphResidentRenderSurfaceState = value; },
    get sphResidentSurfaceDraw() { return sphResidentSurfaceDraw; },
    set sphResidentSurfaceDraw(value) { sphResidentSurfaceDraw = value; },
    get sphResidentSurfaceDrawRenderBridge() { return sphResidentSurfaceDrawRenderBridge; },
    set sphResidentSurfaceDrawRenderBridge(value) { sphResidentSurfaceDrawRenderBridge = value; },
    get splitSphRenderFieldBySurface() { return splitSphRenderFieldBySurface; },
    get summarizeDecodedRenderRows() { return summarizeDecodedRenderRows; },
    get summarizeRenderFieldCpuParity() { return summarizeRenderFieldCpuParity; },
    get summarizeSphRenderFieldSurfacesWebGpu() { return summarizeSphRenderFieldSurfacesWebGpu; },
    get suppressThreeSurfaceMeshesForResidentOverlay() { return suppressThreeSurfaceMeshesForResidentOverlay; },
    get surfaceBoundsPaddingMForBatch() { return surfaceBoundsPaddingMForBatch; },
    get workerOffscreenPresentationRenderStateFields() { return workerOffscreenPresentationRenderStateFields; },
    get workerOffscreenRenderRowsRenderStateFields() { return workerOffscreenRenderRowsRenderStateFields; },
    get workerOffscreenResidentStageRenderStateFields() { return workerOffscreenResidentStageRenderStateFields; },
    get workerOffscreenRetainedGpuBufferHandoffRenderStateFields() { return workerOffscreenRetainedGpuBufferHandoffRenderStateFields; }
  };

  if (typeof presentationPlaying !== 'boolean') {
    throw new TypeError('presentationPlaying must be a boolean');
  }
  const dims = boxDimsM ?? [boxEdgeM, boxEdgeM, boxEdgeM];
  const refEdgeM = Math.max(dims[0], dims[1], dims[2]);
  const residentSurfaceDrawOverlayMode = normalizeResidentSurfaceDrawOverlayMode(residentSurfaceDrawOverlay);
  const residentSurfaceDrawDiagnosticModeDefault = String(residentSurfaceDrawDiagnosticMode || 'auto').trim().toLowerCase();
  const workerLaneNativeSurfacePresentationRequested = Boolean(
    workerParticleOverlay !== true
    && residentSurfaceDrawDiagnosticModeDefault
      === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
  );
  const useResidentThreeSurfaceBridgeByDefault = isThreeResidentSurfaceBridgeMode(residentSurfaceDrawDiagnosticModeDefault);
  const requestedRendererBackend = normalizeSphRendererBackend(rendererBackend);
  const useNativeWebGpuRenderer = requestedRendererBackend === 'native-webgpu';
  const enableNativeSurfacePixelValidation = Boolean(nativeSurfacePixelValidation);
  const enableThreeWebGpuResidentDevice = Boolean(rendererWebGpuResidentDevice);
  const enableResidentGpuTimestampProfiling = Boolean(
    residentGpuTimestampProfiling
  );
  const enableSourceLocalRenderField = Boolean(sourceLocalRenderField);
  const requestedThreeWebGpuPresentation = Boolean(rendererWebGpuPresentation);
  const requestedThreeWebGpuSurfaceBufferPresentation = Boolean(rendererWebGpuSurfaceBufferPresentation);
  const resolvedMaterialInterfaceSurfaceTablePolicy = resolveMaterialInterfaceSurfaceTablePolicy(
    materialInterfaceSurfaceTablePolicy
      ?? residentAuthorityHost?.materialInterfaceSurfaceTablePolicy
      ?? null
  );
  const threeWebGpuRendererRequiredLimits = resolveThreeWebGpuRendererRequiredLimits({
    rendererWebGpuResidentDevice: enableThreeWebGpuResidentDevice
  });
  const threeWebGpuAppOwnedDevice = rendererWebGpuDeviceResult?.device || null;
  const threeWebGpuRendererDeviceSource = threeWebGpuAppOwnedDevice
    ? 'app-owned-resident-webgpu-device'
    : 'three-internal-webgpu-device';
  const webGpuRendererAvailable = requestedRendererBackend === 'webgpu'
    && Boolean(navigatorRef?.gpu || globalThis.navigator?.gpu);
  const threeWebGpuPresentationPolicy = resolveThreeWebGpuPresentationPolicy({
    webGpuRendererAvailable,
    requestedPresentation: requestedThreeWebGpuPresentation,
    rendererWebGpuResidentDevice: enableThreeWebGpuResidentDevice,
    unsafeDiagnosticOverride: rendererWebGpuPresentationUnsafe
  });
  const canUseThreeWebGpuRenderer = !useNativeWebGpuRenderer
    && webGpuRendererAvailable
    && !threeWebGpuPresentationPolicy.blocked;
  const enableThreeWebGpuPresentation = threeWebGpuPresentationPolicy.enabled;
  const enableThreeWebGpuSurfaceBufferPresentation = Boolean(
    requestedThreeWebGpuSurfaceBufferPresentation
    && canUseThreeWebGpuRenderer
  );
  const Three = canUseThreeWebGpuRenderer ? THREE_WEBGPU : THREE;
  setActiveThreeNamespace(Three);
  let residentSurfaceDrawOverlayPolicy = null;
  function resolveSceneResidentSurfaceDrawOverlayPolicy({ refresh = false } = {}) {
    if (refresh || !residentSurfaceDrawOverlayPolicy) {
      residentSurfaceDrawOverlayPolicy = resolveResidentSurfaceDrawOverlayPolicy({
        mode: residentSurfaceDrawOverlayMode,
        container,
        navigatorRef
      });
      scene.userData.sphResidentSurfaceDrawOverlayPolicy = residentSurfaceDrawOverlayPolicy;
    }
    return residentSurfaceDrawOverlayPolicy;
  }
  function resolveSceneSurfaceMaterialRenderPolicy() {
    const policy = resolveSphSurfaceRendererMaterialPolicy({
      rendererBackend: rendererBackendName(),
      navigatorRef,
      container
    });
    scene.userData.sphSurfaceMaterialRenderPolicy = policy;
    return policy;
  }
  let radiusScale = surfaceRadiusScale; // mutable so the blob-size control is live (no rebuild)
  let currentWallTemperaturesK = null;
  let currentWallReservoirAuthority = null;
  let currentAmbientTemperatureK;
  let currentThermalEnvironmentAuthority = null;
  const scene = new Three.Scene();
  scene.userData.sphResidentGpuTimestampProfilingRequested =
    enableResidentGpuTimestampProfiling;
  // PROF-0. The gpuTimestampRecorder contract has 17 consumer modules and 51
  // call sites across the resident and Schroeder paths, and nothing in the tree
  // ever constructed one, so every consumer took its inert branch permanently.
  // This is the missing producer. It brackets each stage with
  // queue.onSubmittedWorkDone, which serialises the pipeline and therefore
  // changes the thing it measures -- it exists only while
  // ?residentGpuTimestampProfile=1 is set, and never in a production frame.
  let sphResidentGpuQueueStageRecorder = null;
  let sphResidentGpuQueueStageRecorderDevice = null;
  // Priority 3's gating measurement. The traversal policy computes
  // exactFallbackScanRatio against its threshold on every law-neighbour run and
  // nothing ever surfaced the number, so "how often does the O(N) fallback
  // actually fire" stayed unanswerable while the answer was being computed.
  let sphResidentSchroederLawNeighborTraversal = null;
  let sphResidentSchroederActiveNodeCompaction = null;
  let sphResidentSchroederPhaseVolumeMigration = null;
  const resolveResidentGpuQueueStageRecorder = (device = null) => {
    if (!enableResidentGpuTimestampProfiling || !device) return null;
    if (sphResidentGpuQueueStageRecorder
      && sphResidentGpuQueueStageRecorderDevice === device) {
      return sphResidentGpuQueueStageRecorder;
    }
    sphResidentGpuQueueStageRecorderDevice = device;
    sphResidentGpuQueueStageRecorder = createSphGpuQueueStageRecorder({
      device,
      label: 'ulg-sph-scene-resident-queue-stage-recorder'
    });
    return sphResidentGpuQueueStageRecorder;
  };
  let sceneLightingMode = normalizeSphSceneLightingMode(lightingMode);
  let sceneLightingProfile = resolveSphSceneLightingProfile(sceneLightingMode);
  scene.environmentIntensity = sceneLightingProfile.environmentIntensity;
  let sceneResidentAuthorityHost = residentAuthorityHost || null;
  scene.userData.residentAuthorityHost = sceneResidentAuthorityHost;
  scene.userData.sphMaterialInterfaceSurfaceTablePolicy = resolvedMaterialInterfaceSurfaceTablePolicy;
  let sceneRenderOwnershipPolicy = null;
  function resolveSceneRenderOwnershipPolicy(policy = null) {
    sceneRenderOwnershipPolicy = resolvePeerComputeRenderOwnershipPolicy({
      peercomputePolicy:
        policy
        || renderOwnershipPolicy
        || sceneResidentAuthorityHost?.renderOwnershipPolicy
        || null,
      workerOffscreenPresentationRequested: workerOffscreenPresentation,
      workerOwnedResidentProducerReady: true,
      upgradeWorkerOffscreenRenderRowsWhenReady: true,
      workerOwnedResidentProducerSourceTransferRequiredOverride: true,
      source: 'sph-phase-scene'
    });
    scene.userData.sphPeerComputeRenderOwnershipPolicy = sceneRenderOwnershipPolicy;
    return sceneRenderOwnershipPolicy;
  }
  resolveSceneRenderOwnershipPolicy();
  const configuredWorkerOffscreenPresentation = Boolean(
    sceneRenderOwnershipPolicy?.workerOffscreenPresentationRequested
  );
  const configuredRetainedGpuBufferHandoff = Boolean(
    sceneRenderOwnershipPolicy?.retainedGpuBufferHandoffRequested
  );
  function setResidentAuthorityHost(host = null) {
    sceneResidentAuthorityHost = host || null;
    scene.userData.residentAuthorityHost = sceneResidentAuthorityHost;
    if (sceneResidentAuthorityHost?.materialInterfaceSurfaceTablePolicy) {
      scene.userData.sphMaterialInterfaceSurfaceTablePolicy = resolveMaterialInterfaceSurfaceTablePolicy(
        sceneResidentAuthorityHost.materialInterfaceSurfaceTablePolicy
      );
    }
    resolveSceneRenderOwnershipPolicy(sceneResidentAuthorityHost?.renderOwnershipPolicy || null);
    return sceneResidentAuthorityHost;
  }
  function resolveSceneResidentAuthorityHost(host = null) {
    return host || sceneResidentAuthorityHost || globalThis.__ulgResidentAuthorityHost || null;
  }
  let sceneBackgroundColorHex = normalizeSphSceneBackgroundColorHex(backgroundColor);
  let sceneBackgroundImageUrl = null;
  function residentSurfaceDrawBackgroundClearValue() {
    // Native WebGPU canvases are opaque. While the same-canvas image texture is
    // loading, clear to opaque black instead of depending on CSS transparency.
    if (sceneBackgroundImageUrl) {
      return { r: 0, g: 0, b: 0, a: 1 };
    }
    // Parse the display-space hex directly (Three.Color may convert managed
    // colors to linear; the native canvas clear wants raw display channels).
    const hex = String(sceneBackgroundColorHex || SPH_SCENE_BACKGROUND_COLOR_DEFAULT).replace('#', '');
    return {
      r: parseInt(hex.slice(0, 2), 16) / 255 || 0,
      g: parseInt(hex.slice(2, 4), 16) / 255 || 0,
      b: parseInt(hex.slice(4, 6), 16) / 255 || 0,
      a: 1
    };
  }
  function workerOffscreenNativeSurfaceAppearance() {
    return {
      lightingProfile: { ...sceneLightingProfile },
      backgroundImageUrl: sceneBackgroundImageUrl || null,
      backgroundColor: sceneBackgroundColorHex,
      // Native non-sRGB canvas clear values are display channels, including
      // opaque black while a background image loads.
      backgroundClearValue: residentSurfaceDrawBackgroundClearValue()
    };
  }
  scene.background = new Three.Color(sceneBackgroundColorHex);
  scene.userData.sphSceneBackgroundColor = {
    schema: 'peercompute.ulg.sph-scene-background-color.v0',
    status: 'scene-background-color-applied',
    reason: 'scene-initialization',
    color: sceneBackgroundColorHex,
    updatedAtMs: nowMs(),
    scientificValidation: false,
    sphValidation: false,
    fullPhysicsValidation: false
  };

  const initialViewport = resolveSphSceneViewportSize(container);
  const width = initialViewport.width;
  const height = initialViewport.height;
  const camera = new Three.PerspectiveCamera(46, width / height, 0.05, 500);
  // Blended resident surfaces must be ordered back-to-front from the live
  // viewpoint. Read the camera at draw time rather than caching it: the order
  // has to follow rotation, which is exactly the case that was wrong.
  const residentSurfaceCameraPositionM = () => {
    const position = camera?.position;
    if (
      !Number.isFinite(position?.x)
      || !Number.isFinite(position?.y)
      || !Number.isFinite(position?.z)
    ) return null;
    return [position.x, position.y, position.z];
  };
  // Preserve the whole-box framing by default. A scenario may instead supply
  // a box-normalized presentation pose; this changes only the view, never the
  // simulation geometry or its world-space authority.
  const center = new Three.Vector3(dims[0] / 2, dims[1] / 2, dims[2] / 2);
  let sceneCameraPose = resolveSphSceneCameraPose({
    boxDimsM: dims,
    positionNormalized: cameraPositionNormalized,
    targetNormalized: cameraTargetNormalized,
    fovYDegrees: camera.fov,
    aspect: camera.aspect
  });
  const cameraTarget = new Three.Vector3(...sceneCameraPose.targetM);
  camera.position.set(...sceneCameraPose.positionM);
  camera.lookAt(cameraTarget);
  scene.userData.sphSceneCameraPose = sceneCameraPose;

  const renderer = useNativeWebGpuRenderer
    ? createNativeWebGpuCanvasRenderer({
      documentRef: container.ownerDocument,
      width,
      height,
      preserveDrawingBuffer
    })
    : (canUseThreeWebGpuRenderer
    ? new Three.WebGPURenderer({
      antialias: true,
      preserveDrawingBuffer: Boolean(preserveDrawingBuffer),
      requiredLimits: threeWebGpuRendererRequiredLimits,
      ...(threeWebGpuAppOwnedDevice ? { device: threeWebGpuAppOwnedDevice } : {})
    })
    : new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: Boolean(preserveDrawingBuffer) }));
  renderer.userData = {
    ...(renderer.userData || {}),
    sphRequestedRendererBackend: requestedRendererBackend,
    sphThreeNamespace: Three,
    sphWebGpuPresentationRequested: requestedThreeWebGpuPresentation,
    sphWebGpuPresentationEnabled: canUseThreeWebGpuRenderer && enableThreeWebGpuPresentation,
    sphWebGpuPresentationBlocked: threeWebGpuPresentationPolicy.blocked,
    sphWebGpuPresentationBlockReason: threeWebGpuPresentationPolicy.reason,
    sphWebGpuPresentationPolicy: threeWebGpuPresentationPolicy,
    sphWebGpuPresentationUnsafeDiagnosticOverride: Boolean(rendererWebGpuPresentationUnsafe),
    sphThreeWebGpuSurfaceBufferPresentationRequested: requestedThreeWebGpuSurfaceBufferPresentation,
    sphThreeWebGpuSurfaceBufferPresentationEnabled: enableThreeWebGpuSurfaceBufferPresentation,
    sphNativeWebGpuPresentationRequested: useNativeWebGpuRenderer,
    sphNativeWebGpuPresentationEnabled: useNativeWebGpuRenderer,
    sphWebGpuDeviceSource: threeWebGpuRendererDeviceSource,
    sphWebGpuDevicePreflight: rendererWebGpuDeviceResult
      ? {
        status: rendererWebGpuDeviceResult.status ?? null,
        reason: rendererWebGpuDeviceResult.reason ?? null,
        requiredLimits: rendererWebGpuDeviceResult.requiredLimits || null,
        adapterLimits: rendererWebGpuDeviceResult.adapterLimits || null,
        appOwnedDevice: Boolean(threeWebGpuAppOwnedDevice)
      }
      : null
  };
  let rendererReady = useNativeWebGpuRenderer || !renderer.isWebGPURenderer;
  let rendererInitStatus = rendererReady
    ? (useNativeWebGpuRenderer ? 'native-webgpu-renderer-ready' : 'three-webgl-renderer-ready')
    : 'three-webgpu-renderer-initializing';
  let rendererInitError = null;
  let rendererInitPromise = null;
  let workerOffscreenPresentationBridge = null;
  let scenePresentationPlaying = presentationPlaying;
  // W4b: scene-side state of the SS worker lane (one lane per admission; a
  // failed/timed-out lane is poisoned and the next attempt seeds a fresh
  // lane id so the retained worker record can never be half-adopted).
  let workerSchroederLaneState = null;
  let workerSchroederLaneBridgeReference = null;
  const workerSchroederSceneIncarnation = (() => {
    try {
      const uuid = globalThis.crypto?.randomUUID?.();
      if (typeof uuid === 'string' && uuid.length > 0) return uuid;
    } catch {
      // The time/random fallback still prevents counter-only warm-key reuse
      // in browsers that expose Crypto without randomUUID permission.
    }
    return `${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 12)}`;
  })();
  let workerSchroederLaneSequence = 0;
  let workerSchroederLaneScheduleSequence = 0;
  let workerOffscreenResidentStageChainAutoPromise = null;
  let workerOffscreenResidentStageChainAutoSignature = null;
  let workerOffscreenResidentStageChainAutoCompletedSignature = null;
  let workerOffscreenResidentStageChainAutoSequence = 0;
  let workerOffscreenRetainedStatePromotionAdmissionSignature = null;
  let workerOffscreenRetainedStateContinuationPromise = null;
  let workerOffscreenRetainedStateContinuationSignature = null;
  let workerOffscreenRetainedStateContinuationCompletedSignature = null;
  let workerOffscreenRetainedStateContinuationSequence = 0;
  let workerOffscreenRetainedCompactSnapshotExportSignature = null;
  const workerOffscreenResidentStageStatusWaiters = new Set();
  const workerOffscreenRenderRowsStatusWaiters = new Set();
  const TERMINAL_WORKER_PRESENTATION_FAILURE_RE =
    /^worker-offscreen-presentation-(?:worker-error$|device-lost$|transfer-error$|blocked-|error$)/;
  const terminalWorkerOffscreenBridgeFailure = (
    bridge = workerOffscreenPresentationBridge
  ) => {
    if (bridge?.terminalWorkerFailure) return bridge.terminalWorkerFailure;
    const status = bridge?.status || null;
    if (
      TERMINAL_WORKER_PRESENTATION_FAILURE_RE.test(String(status?.status || ''))
    ) {
      return {
        status: status.status,
        reason: status?.reason || status.status
      };
    }
    return null;
  };
  const wakeWorkerOffscreenStatusWaiters = (waiters, status) => {
    for (const waiter of [...waiters]) waiter(status);
  };
  const waitForWorkerOffscreenStatusChange = ({
    waiters,
    currentStatus,
    readStatus,
    timeoutMs
  }) => {
    const latest = readStatus();
    if (latest !== currentStatus) return Promise.resolve(latest);
    return new Promise((resolve) => {
      let settled = false;
      let timeoutId = null;
      const finish = (status) => {
        if (settled) return;
        settled = true;
        if (timeoutId != null) clearTimeout(timeoutId);
        waiters.delete(finish);
        resolve(status);
      };
      waiters.add(finish);
      timeoutId = setTimeout(
        () => finish(null),
        Math.max(1, Math.floor(Number(timeoutMs) || 1))
      );
      const afterSubscription = readStatus();
      if (afterSubscription !== currentStatus) finish(afterSubscription);
    });
  };
  // Compact snapshots contain the full packed particle rows. Keep the latest
  // exact payload private to this scene so probes/status overlays never clone
  // megabytes of Float32 data on every sample. Public diagnostics retain only
  // scalar identity/byte-count evidence.
  let workerOffscreenRetainedCompactSnapshotPayload = null;
  function publishWorkerOffscreenRetainedGpuBufferHandoffStatus(status = null) {
    const nextStatus = status
      || workerOffscreenPresentationBridge?.retainedGpuBufferHandoffStatus
      || null;
    scene.userData.sphWorkerOffscreenRetainedGpuBufferHandoff = nextStatus;
    renderer.userData.sphWorkerOffscreenRetainedGpuBufferHandoff = nextStatus;
    return nextStatus;
  }
  function publishWorkerOffscreenResidentStageStatus(status = null) {
    const nextStatus = status
      || workerOffscreenPresentationBridge?.residentStageStatus
      || currentWorkerOffscreenPresentationStatus()?.workerOffscreenResidentStage
      || null;
    scene.userData.sphWorkerOffscreenResidentStage = nextStatus;
    renderer.userData.sphWorkerOffscreenResidentStage = nextStatus;
    wakeWorkerOffscreenStatusWaiters(
      workerOffscreenResidentStageStatusWaiters,
      nextStatus
    );
    refreshWorkerOffscreenRetainedStatePromotionCandidate({
      reason: 'worker-offscreen-resident-stage-status'
    });
    return nextStatus;
  }
  function publishWorkerOffscreenRetainedCompactSnapshotStatus(status = null) {
    const nextStatus = status
      || workerOffscreenPresentationBridge?.retainedCompactSnapshotStatus
      || currentWorkerOffscreenPresentationStatus()?.workerOffscreenRetainedCompactSnapshot
      || null;
    if (
      nextStatus?.compactBufferSnapshot?.schema
        === ULG_REMOTE_TASK_GRAPH_COMPACT_BUFFER_SNAPSHOT_SCHEMA
    ) {
      workerOffscreenRetainedCompactSnapshotPayload = nextStatus;
    } else if (
      /(?:submit-posted|started)$/.test(String(nextStatus?.status || ''))
    ) {
      workerOffscreenRetainedCompactSnapshotPayload = null;
    }
    const compactStatus =
      compactWorkerOffscreenRetainedCompactSnapshotStatus(nextStatus);
    scene.userData.sphWorkerOffscreenRetainedCompactSnapshot = compactStatus;
    renderer.userData.sphWorkerOffscreenRetainedCompactSnapshot = compactStatus;
    return compactStatus;
  }
  function publishWorkerOffscreenRenderRowsStatus(status = null) {
    const nextStatus = status
      || workerOffscreenPresentationBridge?.renderRowsStatus
      || currentWorkerOffscreenPresentationStatus()?.workerOffscreenRenderRows
      || null;
    scene.userData.sphWorkerOffscreenRenderRows = nextStatus;
    renderer.userData.sphWorkerOffscreenRenderRows = nextStatus;
    wakeWorkerOffscreenStatusWaiters(
      workerOffscreenRenderRowsStatusWaiters,
      nextStatus
    );
    refreshWorkerOffscreenRetainedStatePromotionCandidate({
      reason: 'worker-offscreen-render-rows-status'
    });
    return nextStatus;
  }
  function publishWorkerOffscreenRetainedStatePromotionCandidate(candidate = null) {
    scene.userData.sphWorkerOffscreenRetainedStatePromotionCandidate = candidate;
    renderer.userData.sphWorkerOffscreenRetainedStatePromotionCandidate = candidate;
    return candidate;
  }
  function publishWorkerOffscreenRetainedStatePromotionAdmission(admission = null) {
    scene.userData.sphWorkerOffscreenRetainedStatePromotionAdmission = admission;
    renderer.userData.sphWorkerOffscreenRetainedStatePromotionAdmission = admission;
    return admission;
  }
  function publishWorkerOffscreenRetainedStateContinuationStatus(status = null) {
    scene.userData.sphWorkerOffscreenRetainedStateContinuation = status;
    renderer.userData.sphWorkerOffscreenRetainedStateContinuation = status;
    return status;
  }
  function publishWorkerOffscreenPresentationStatus(...args) {
    return publishWorkerOffscreenPresentationStatusRecord(workerOffscreenContinuationCtx, ...args);
  }
  function currentWorkerOffscreenPresentationStatus() {
    return scene.userData.sphWorkerOffscreenPresentation
      || workerOffscreenPresentationBridge?.status
      || null;
  }
  function peerComputeRenderOwnershipPolicyRenderStateFields() {
    const policy = scene.userData.sphPeerComputeRenderOwnershipPolicy || null;
    return buildPeerComputeRenderOwnershipPolicyRenderStateFields(policy);
  }
  function workerOffscreenPresentationRenderStateFields() {
    return buildWorkerOffscreenPresentationRenderStateFields(
      currentWorkerOffscreenPresentationStatus()
    );
  }
  function currentWorkerOffscreenRenderRowsStatus() {
    return scene.userData.sphWorkerOffscreenRenderRows
      || workerOffscreenPresentationBridge?.renderRowsStatus
      || currentWorkerOffscreenPresentationStatus()?.workerOffscreenRenderRows
      || null;
  }
  function workerOffscreenRetainedStageOutputStatusForParticleState(
    sphParticleState = null,
    { requireSourceStepMatch = false } = {}
  ) {
    return resolveWorkerOffscreenRetainedStageOutputStatusForParticleState(
      currentWorkerOffscreenRenderRowsStatus(),
      sphParticleState,
      { requireSourceStepMatch }
    );
  }
  function workerOffscreenRetainedStageOutputMatchesParticleState(sphParticleState = null) {
    return Boolean(workerOffscreenRetainedStageOutputStatusForParticleState(
      sphParticleState,
      { requireSourceStepMatch: true }
    ));
  }
  function workerOffscreenRetainedStageOutputAvailableForParticleState(sphParticleState = null) {
    return workerOffscreenRetainedStageOutputStatusForParticleState(sphParticleState) || null;
  }
  function currentWorkerOffscreenRetainedStatePromotionCandidate() {
    return scene.userData.sphWorkerOffscreenRetainedStatePromotionCandidate
      || renderer.userData.sphWorkerOffscreenRetainedStatePromotionCandidate
      || null;
  }
  function currentWorkerOffscreenRetainedStatePromotionAdmission() {
    return scene.userData.sphWorkerOffscreenRetainedStatePromotionAdmission
      || renderer.userData.sphWorkerOffscreenRetainedStatePromotionAdmission
      || null;
  }
  function currentWorkerOffscreenRetainedStateContinuationStatus() {
    return scene.userData.sphWorkerOffscreenRetainedStateContinuation
      || renderer.userData.sphWorkerOffscreenRetainedStateContinuation
      || null;
  }
  function currentWorkerOffscreenRetainedCompactSnapshotStatus() {
    return scene.userData.sphWorkerOffscreenRetainedCompactSnapshot
      || renderer.userData.sphWorkerOffscreenRetainedCompactSnapshot
      || compactWorkerOffscreenRetainedCompactSnapshotStatus(
        workerOffscreenPresentationBridge?.retainedCompactSnapshotStatus
      )
      || null;
  }
  function currentWorkerOffscreenRetainedCompactSnapshotPayload() {
    return workerOffscreenRetainedCompactSnapshotPayload;
  }
  function workerRetainedPortableMaterializationStatusFrom(source = null) {
    return workerRetainedPortableMaterializationStatusFromHelper(source, {
      contractSchema: ULG_WORKER_RETAINED_PORTABLE_MATERIALIZATION_CONTRACT_SCHEMA,
      requiredSnapshotSchema: ULG_REMOTE_TASK_GRAPH_COMPACT_BUFFER_SNAPSHOT_SCHEMA
    });
  }
  function maybeRequestWorkerOffscreenRetainedCompactSnapshotExport(...args) {
    return maybeRequestWorkerOffscreenRetainedCompactSnapshotExportRecord(workerOffscreenContinuationCtx, ...args);
  }
  function workerOffscreenRetainedStateContinuationPlanFromAdmission(admission = null) {
    return buildWorkerOffscreenRetainedStateContinuationPlan({
      admission,
      host: resolveSceneResidentAuthorityHost()
    });
  }
  function maybeRunWorkerOffscreenRetainedStateContinuation(...args) {
    return maybeRunWorkerOffscreenRetainedStateContinuationRecord(workerOffscreenContinuationCtx, ...args);
  }
  function maybeAdmitWorkerOffscreenRetainedStatePromotionCandidate(...args) {
    return maybeAdmitWorkerOffscreenRetainedStatePromotionCandidateRecord(workerOffscreenContinuationCtx, ...args);
  }
  function refreshWorkerOffscreenRetainedStatePromotionCandidate(...args) {
    return refreshWorkerOffscreenRetainedStatePromotionCandidateRecord(workerOffscreenContinuationCtx, ...args);
  }
  function workerOffscreenRenderRowsRenderStateFields() {
    return buildWorkerOffscreenRenderRowsRenderStateFields(
      currentWorkerOffscreenRenderRowsStatus()
    );
  }
  function currentWorkerOffscreenRetainedGpuBufferHandoffStatus() {
    return scene.userData.sphWorkerOffscreenRetainedGpuBufferHandoff
      || workerOffscreenPresentationBridge?.retainedGpuBufferHandoffStatus
      || null;
  }
  function workerOffscreenRetainedGpuBufferHandoffRenderStateFields() {
    return buildWorkerOffscreenRetainedGpuBufferHandoffRenderStateFields(
      currentWorkerOffscreenRetainedGpuBufferHandoffStatus()
    );
  }
  function currentWorkerOffscreenResidentStageStatus() {
    return scene.userData.sphWorkerOffscreenResidentStage
      || workerOffscreenPresentationBridge?.residentStageStatus
      || currentWorkerOffscreenPresentationStatus()?.workerOffscreenResidentStage
      || null;
  }
  function workerOffscreenResidentStageRenderStateFields() {
    return buildWorkerOffscreenResidentStageRenderStateFields({
      status: currentWorkerOffscreenResidentStageStatus(),
      chainStatus: scene.userData.sphWorkerOffscreenResidentStageChain || null,
      chainAutoStatus: scene.userData.sphWorkerOffscreenResidentStageChainAuto || null,
      promotionCandidate: currentWorkerOffscreenRetainedStatePromotionCandidate(),
      promotionAdmission: currentWorkerOffscreenRetainedStatePromotionAdmission(),
      retainedStateContinuation: currentWorkerOffscreenRetainedStateContinuationStatus(),
      retainedCompactSnapshot: currentWorkerOffscreenRetainedCompactSnapshotStatus(),
      portableMaterializationStatusFromFn: workerRetainedPortableMaterializationStatusFrom
    });
  }
  function refreshWorkerOffscreenRetainedGpuBufferHandoff(...args) {
    return refreshWorkerOffscreenRetainedGpuBufferHandoffRecord(workerOffscreenContinuationCtx, ...args);
  }
  function workerOffscreenViewProjectionMatrix() {
    camera.updateProjectionMatrix?.();
    camera.updateMatrixWorld?.(true);
    const matrix = new Three.Matrix4();
    matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    return new Float32Array(matrix.elements);
  }
  function submitWorkerOffscreenRenderRows(...args) {
    return submitWorkerOffscreenRenderRowsRecord(workerOffscreenContinuationCtx, ...args);
  }
  function setBackgroundImage(...args) {
    return setBackgroundImageRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function setBackgroundColor(...args) {
    return setBackgroundColorRecord(surfaceBatchStateRunnerCtx, ...args);
  }
  setBackgroundColor(sceneBackgroundColorHex, { reason: 'renderer-initialization', refresh: false });
  renderer.setPixelRatio(resolveSphScenePixelRatio(window.devicePixelRatio));
  renderer.setSize(width, height, false);
  renderer.domElement.style.position = 'absolute';
  if (useNativeWebGpuRenderer) {
    renderer.domElement.style.left = '0';
    renderer.domElement.style.top = '0';
    renderer.domElement.style.right = 'auto';
    renderer.domElement.style.bottom = 'auto';
    // Chromium's native WebGPU screenshot path can expose an exactly full-viewport absolute canvas
    // as transparent. Keep the native canvas off that compositor edge case while still filling the
    // scene for presentation and pointer controls.
    renderer.domElement.style.width = 'calc(100% - 1px)';
    renderer.domElement.style.height = 'calc(100% - 1px)';
  } else {
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
  }
  renderer.domElement.style.display = 'block';
  renderer.outputColorSpace = Three.SRGBColorSpace;
  renderer.toneMapping = Three.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  container.appendChild(renderer.domElement);
  workerOffscreenPresentationBridge = createUlgWorkerOffscreenPresentationBridge({
    requested: configuredWorkerOffscreenPresentation,
    presentationPlaying: scenePresentationPlaying,
    retainedGpuBufferHandoffRequested: configuredRetainedGpuBufferHandoff,
    container,
    width,
    height,
    devicePixelRatio: resolveSphScenePixelRatio(window.devicePixelRatio),
    backgroundColor: sceneBackgroundColorHex,
    clearAlpha: 0,
    navigatorRef,
    windowRef: window,
    onStatus: publishWorkerOffscreenPresentationStatus,
    onRenderRowsStatus: publishWorkerOffscreenRenderRowsStatus,
    onRetainedGpuBufferHandoffStatus: publishWorkerOffscreenRetainedGpuBufferHandoffStatus,
    onResidentStageStatus: publishWorkerOffscreenResidentStageStatus,
    onRetainedCompactSnapshotStatus: publishWorkerOffscreenRetainedCompactSnapshotStatus,
    // W4b: accepted (newest-version) resident-schedule render candidates from
    // bridge.residentRenderCandidateMailbox drive presentation policy. The
    // pixels are drawn worker-locally through the existing worker-offscreen
    // draw path (the presentation worker consumes the same candidates from
    // its own mailbox); the page side records the candidate truthfully and
    // claims worker display ownership once, without ever blocking the
    // schedule.
    onResidentRenderCandidate: (candidate) => {
      scene.userData.sphWorkerLaneRenderCandidate = {
        schema: 'peercompute.ulg.sph-scene-worker-lane-render-candidate.v0',
        version: candidate?.version ?? null,
        epochIdentity: candidate?.epochIdentity ?? null,
        updatedAtMs: nowMs()
      };
      const bridge = workerOffscreenPresentationBridge;
      const explicitMainThreadPresentationRequested = Boolean(
        scene.userData.sphMainThreadSurfaceDrawDisplayOwnership?.requested
          === true
        && scene.userData.sphMainThreadSurfaceDrawDisplayOwnership?.explicit
          === true
      );
      if (
        bridge
        && !bridge.disposed
        && bridge.displayOwner !== 'worker'
        && workerLanePresentationHoldsDisplay({
          activeWorkerPresentation: Boolean(
            !workerLaneNativeSurfacePresentationRequested
            || workerOwnedIsosurfaceDisplayActive(mlsMpmResidentSteps)
          ),
          laneSeeded: workerSchroederLaneState?.seeded === true,
          lanePoisoned: workerSchroederLaneState?.poisoned === true,
          explicitMainThreadPresentationRequested
        })
      ) {
        bridge.setDisplayOwner({
          owner: 'worker',
          reason: 'worker-lane-resident-render-candidate'
        });
      }
      try {
        // Diagnostic seal (same pattern as globalThis.__ulgContactSolverSeal):
        // the candidate consumer's truthful view of presentation state.
        globalThis.__ulgWorkerLanePresentation = {
          schema: 'peercompute.ulg.sph-scene-worker-lane-presentation-seal.v0',
          candidateVersion: candidate?.version ?? null,
          displayOwner: bridge?.displayOwner ?? null,
          displayOwnerEpoch: bridge?.displayOwnerEpoch ?? null,
          displayOwnerContentReady: bridge?.displayOwnerContentReady ?? null,
          laneSeeded: workerSchroederLaneState?.seeded === true,
          updatedAtMs: nowMs()
        };
      } catch {
        // Diagnostic exposure must never affect presentation.
      }
    }
  });
  publishWorkerOffscreenPresentationStatus();
  function rendererBackendName() {
    if (renderer.isNativeWebGPURenderer) return 'native-webgpu';
    if (renderer.isWebGPURenderer) {
      if (renderer.backend?.isWebGPUBackend) return 'three-webgpu';
      if (renderer.backend?.isWebGLBackend) return 'three-webgpu-webgl-fallback';
      return 'three-webgpu';
    }
    return renderer.isWebGLRenderer ? 'three-webgl' : 'three-unknown';
  }
  function publishRendererInitStatus(...args) {
    return publishRendererInitStatusRecord(surfaceBatchStateRunnerCtx, ...args);
  }
  scene.userData.sphRendererBackend = renderer.isWebGPURenderer
    ? 'three-webgpu'
    : renderer.isNativeWebGPURenderer
    ? 'native-webgpu'
    : renderer.isWebGLRenderer
    ? 'three-webgl'
    : 'three-unknown';
  scene.userData.sphResidentExtensionSurfaceRendererCapability = resolveResidentExtensionSurfaceRendererCapability({
    renderer
  });
  publishRendererInitStatus(rendererInitStatus);
  if (renderer.isWebGPURenderer) {
    rendererInitPromise = renderer.init().then(() => {
      rendererReady = renderer.userData?.sphWebGpuPresentationEnabled !== false;
      rendererInitError = null;
      const status = rendererReady
        ? 'three-webgpu-renderer-ready'
        : 'three-webgpu-renderer-device-ready-presentation-disabled';
      const reason = rendererReady
        ? null
        : 'scene presentation is disabled pending the Three WebGPU presentation lifetime fix';
      publishRendererInitStatus(status, reason);
      if (rendererReady) {
        scheduleEnvironmentMap();
        requestAnimationFrame(() => {
          if (running) forceViewportRefreshBurst({ reason: 'three-webgpu-renderer-ready', frameCount: 2 });
        });
      }
      return scene.userData.sphRendererInit;
    }).catch((error) => {
      rendererReady = false;
      rendererInitError = error instanceof Error ? error.message : String(error);
      publishRendererInitStatus('three-webgpu-renderer-error', rendererInitError);
      return scene.userData.sphRendererInit;
    });
  }
  resolveSceneResidentSurfaceDrawOverlayPolicy();

  let pmrem = null;
  let environment = null;
  let environmentRequested = false;
  function scheduleEnvironmentMap() {
    if (environmentRequested || !running) return;
    environmentRequested = true;
    const run = () => {
      if (!running || environment) return;
      if (!rendererReady || renderer.isWebGPURenderer || renderer.isNativeWebGPURenderer) {
        environmentRequested = false;
        return;
      }
      pmrem = new THREE.PMREMGenerator(renderer);
      environment = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = environment.texture;
    };
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(run, { timeout: 5000 });
    } else {
      window.setTimeout(run, 1500);
    }
  }

  // Sphere-lane consistency with the native lane's env map: an active
  // background image becomes the Three scene environment (equirect), so
  // MeshPhysicalMaterial reflections carry the same image; clearing restores
  // the RoomEnvironment stand-in.
  let backgroundEnvironmentTexture = null;
  let backgroundEnvironmentLoadGeneration = 0;
  function applySceneEnvironmentFromBackgroundImage(url) {
    backgroundEnvironmentLoadGeneration += 1;
    const loadGeneration = backgroundEnvironmentLoadGeneration;
    try {
      if (!url) {
        if (backgroundEnvironmentTexture) {
          try { backgroundEnvironmentTexture.dispose?.(); } catch { /* replaced */ }
          backgroundEnvironmentTexture = null;
          scene.environment = environment?.texture || null;
        }
        return;
      }
      new THREE.TextureLoader().load(url, (texture) => {
        if (
          !running
          || backgroundEnvironmentLoadGeneration !== loadGeneration
          || sceneBackgroundImageUrl !== url
        ) {
          texture.dispose?.();
          return;
        }
        texture.mapping = THREE.EquirectangularReflectionMapping;
        texture.colorSpace = THREE.SRGBColorSpace;
        try { backgroundEnvironmentTexture?.dispose?.(); } catch { /* replaced */ }
        backgroundEnvironmentTexture = texture;
        scene.environment = texture;
      });
    } catch { /* non-browser lanes keep the analytic environment */ }
  }

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.screenSpacePanning = true;
  controls.enablePan = true;
  controls.enableZoom = true;
  controls.target.copy(cameraTarget);
  let sceneCameraUserInteracted = false;
  let nativeSurfaceCameraDirty = true;
  let nativeSurfaceStateDirty = true;
  // Native candidate presentation must never guess whether OrbitControls is
  // still receiving input. Keep that lifecycle in the scene, next to the
  // controller which owns it, so playback can hold a current GPU source while
  // the user drags without consuming its post-interaction proof budget.
  let nativeSurfaceCameraInteractionActive = false;
  let nativeSurfaceCameraInteractionSequence = 0;
  let nativeSurfaceCameraInteractionStartSequence = 0;
  let nativeSurfaceCameraInteractionEndSequence = 0;
  let nativeSurfaceCameraDampingSettledEndSequence = null;
  let nativeSurfaceCameraLastInteractionEvent = 'initial';
  let nativeSurfaceCameraLastInteractionEventAtMs = nowMs();

  function nativeSurfaceCameraInteractionState() {
    return buildNativeSurfaceCameraInteractionState({
      active: nativeSurfaceCameraInteractionActive,
      sequence: nativeSurfaceCameraInteractionSequence,
      startSequence: nativeSurfaceCameraInteractionStartSequence,
      endSequence: nativeSurfaceCameraInteractionEndSequence,
      dampingSettledEndSequence: nativeSurfaceCameraDampingSettledEndSequence,
      lastEvent: nativeSurfaceCameraLastInteractionEvent,
      lastEventAtMs: nativeSurfaceCameraLastInteractionEventAtMs
    });
  }

  function publishNativeSurfaceCameraInteractionState() {
    const state = nativeSurfaceCameraInteractionState();
    scene.userData.sphNativeSurfaceCameraInteraction = state;
    return state;
  }

  function updateNativeSurfaceCameraInteraction({ active, event }) {
    nativeSurfaceCameraInteractionActive = active === true;
    nativeSurfaceCameraInteractionSequence += 1;
    if (nativeSurfaceCameraInteractionActive) {
      nativeSurfaceCameraInteractionStartSequence += 1;
    } else {
      nativeSurfaceCameraInteractionEndSequence += 1;
    }
    nativeSurfaceCameraLastInteractionEvent = event;
    nativeSurfaceCameraLastInteractionEventAtMs = nowMs();
    nativeSurfaceCameraDirty = true;
    return publishNativeSurfaceCameraInteractionState();
  }

  controls.addEventListener?.('start', () => {
    sceneCameraUserInteracted = true;
    updateNativeSurfaceCameraInteraction({
      active: true,
      event: 'start'
    });
  });
  controls.addEventListener?.('end', () => {
    updateNativeSurfaceCameraInteraction({
      active: false,
      event: 'end'
    });
  });
  controls.addEventListener?.('change', () => {
    nativeSurfaceCameraDirty = true;
  });

  function settleNativeSurfaceCameraDampingForPresentation({
    expectedInteractionEndSequence = null
  } = {}) {
    const status = settleNativeSurfaceCameraDampingForPresentationState({
      interaction: nativeSurfaceCameraInteractionState(),
      expectedInteractionEndSequence,
      dampingSettledEndSequence: nativeSurfaceCameraDampingSettledEndSequence,
      controls,
      camera,
      onSettled: (endSequence) => {
        nativeSurfaceCameraDampingSettledEndSequence = endSequence;
        nativeSurfaceCameraDirty = true;
      },
      publishInteractionState: publishNativeSurfaceCameraInteractionState,
      nowMsFn: nowMs
    });
    if (status.status === 'native-surface-camera-damping-settled') {
      scene.userData.sphNativeSurfaceCameraDampingSettle = status;
    }
    return status;
  }

  function invalidateSphNativeWebGpuSurfaceFrame(bridge, reason = 'native-surface-state-changed') {
    if (
      bridge?.rendererBridge !== SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
      || bridge !== sphResidentSurfaceDrawRenderBridge
    ) return false;
    nativeSurfaceStateDirty = true;
    bridge.nativeSurfaceAnimationFrameInvalidationReason = reason;
    bridge.nativeSurfaceAnimationFrameInvalidatedAtMs = nowMs();
    return true;
  }

  // Bright, fairly even illumination so the non-emissive surfaces (ice/water) read clearly; a
  // hemisphere light gives a soft sky/ground fill on top of the flat ambient, and two directional
  // lights (key + fill) shape the surfaces without leaving any face in the dark.
  const ambientLight = new Three.AmbientLight(0xffffff, sceneLightingProfile.ambientIntensity);
  scene.add(ambientLight);
  const hemisphereLight = new Three.HemisphereLight(
    0xddffff,
    0x202a30,
    sceneLightingProfile.hemisphereIntensity
  );
  scene.add(hemisphereLight);
  const key = new Three.DirectionalLight(0xffffff, sceneLightingProfile.keyIntensity);
  key.position.set(4, 8, 6);
  scene.add(key);
  const fill = new Three.DirectionalLight(0xbfe9ff, sceneLightingProfile.fillIntensity);
  fill.position.set(-6, 3, -4);
  scene.add(fill);

  // Sealed-box domain wireframe (the full Lx×Ly×Lz box) + a floor grid sized to the footprint.
  const boxGeom = new Three.BoxGeometry(dims[0], dims[1], dims[2]);
  const box = new Three.LineSegments(
    new Three.EdgesGeometry(boxGeom),
    new Three.LineBasicMaterial({
      color: 0x36d6a4,
      transparent: true,
      opacity: sceneLightingProfile.containerWireOpacity,
      depthWrite: false
    })
  );
  box.position.set(dims[0] / 2, dims[1] / 2, dims[2] / 2);
  box.renderOrder = SPH_PHASE_RENDER_ORDER.containerWire;
  box.userData.renderLayer = 'container-wire';
  scene.add(box);
  const gridFootprint = Math.max(dims[0], dims[2]);
  const grid = new Three.GridHelper(gridFootprint, 20, 0x1d8b6d, 0x0d332b);
  grid.position.set(dims[0] / 2, 0, dims[2] / 2);
  const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material];
  for (const material of gridMaterials) {
    if (!material) continue;
    material.transparent = true;
    material.depthWrite = false;
    material.depthTest = true;
    material.opacity = sceneLightingProfile.containerGridOpacity;
  }
  grid.renderOrder = SPH_PHASE_RENDER_ORDER.containerWire - 1;
  grid.userData.renderLayer = 'container-grid';
  scene.add(grid);

  const surfaces = new Map();
  let opticalGpuTable = buildOpticalGpuTable([]);
  let collectiveOpticalRouteDescriptors = Object.freeze([]);
  let collectiveOpticalGpuTable = buildOpticalGpuTable([]);
  let sphDispersedMediumOpticalClosureTable = null;
  let sphDispersedMediumOpticsSeedRows = null;
  let sphProspectiveFourLaneDispersedMediumOpticsSeedRows = null;
  let opticalGpuLookup = createOpticalGpuLookupForSurfaceBatches(opticalGpuTable, []);
  let opticalGpuLookupGeneration = 0;
  let pendingOpticalGpuLookup = null;
  const initialResidentWebGpuDeviceResult = rendererWebGpuDeviceResult?.device
    ? rendererWebGpuDeviceResult
    : null;
  let opticalGpuDeviceResultPromise = initialResidentWebGpuDeviceResult
    ? Promise.resolve(initialResidentWebGpuDeviceResult)
    : null;
  let opticalGpuDeviceResultDevice = initialResidentWebGpuDeviceResult?.device || null;
  const nativeWebGpuDeviceLostWatchSet = typeof WeakSet === 'function' ? new WeakSet() : null;
  const nativeWebGpuKnownLostDeviceSet = typeof WeakSet === 'function' ? new WeakSet() : null;
  let sphGpuParticleState = null;
  // Exact CPU seed evidence is captured transactionally by setParticles.
  // Worker-owned no-readback schedules then use their monotonic lane latch;
  // they never rescan stale or size-divergent CPU arrays between schedules.
  let sphParticleGasSeedActionable = false;
  let sphGpuParticleUpload = null;
  let sphGpuParticleUploadSignature = null;
  let pendingSphGpuParticleUpload = null;
  const sphGpuParticleUploadRequestGate = createLatestSceneRefreshRequestGate();
  let mlsMpmGpuParticleState = null;
  let mlsMpmGpuParticleUpload = null;
  let mlsMpmGpuParticleUploadSignature = null;
  let pendingMlsMpmGpuParticleUpload = null;
  const mlsMpmGpuParticleUploadRequestGate = createLatestSceneRefreshRequestGate();
  let residentParticleUploadGeneration = 0;
  let mlsMpmMechanicsPrediction = null;
  let mlsMpmMechanicsPredictionSignature = null;
  let pendingMlsMpmMechanicsPrediction = null;
  let mlsMpmP2gGridProjection = null;
  let mlsMpmP2gGridProjectionSignature = null;
  let pendingMlsMpmP2gGridProjection = null;
  const mlsMpmP2gGridProjectionRequestGate = createLatestSceneRefreshRequestGate();
  let mlsMpmGridUpdate = null;
  let mlsMpmGridUpdateSignature = null;
  let pendingMlsMpmGridUpdate = null;
  let mlsMpmG2pReconstruction = null;
  let mlsMpmG2pReconstructionSignature = null;
  let pendingMlsMpmG2pReconstruction = null;
  let mlsMpmResidentStep = null;
  let mlsMpmResidentStepSignature = null;
  let pendingMlsMpmResidentStep = null;
  let mlsMpmResidentSteps = null;
  let mlsMpmResidentStepsSignature = null;
  let pendingMlsMpmResidentSteps = null;
  const mlsMpmResidentPublicationRequestGate = createLatestSceneRefreshRequestGate();
  const residentGpuArtifactRetirementBarrier = createResidentGpuArtifactRetirementBarrier();
  const residentExecutionCleanupClaimIssuer =
    createQueueOrderedCleanupClaimIssuer({
      producerFamily: 'sph-scene-resident-execution'
    });
  const nativeSurfaceCandidateStageCleanupClaimIssuer =
    createQueueOrderedCleanupClaimIssuer({
      producerFamily: 'sph-scene-native-surface-candidate-stage'
    });
  const nativeSurfaceCommandFamilyAttestations = new Map();
  const residentExecutionCleanupClaimRecords = new WeakMap();
  const pendingSchroederSuccessorRetirementCleanups = new Set();
  let mlsMpmResidentExecutionGeneration = 0;
  let mlsMpmResidentExecutionGenerationHandoffPromise = null;
  let mlsMpmResidentExecutionGenerationHandoffSerial = 0;
  let schroederPhaseVolumeAssignmentOverlayFeedback = null;
  // Previous adopted merge/split summary for the orchestrator's
  // oscillation guard (see particleStorageAdoptionOscillationGuard).
  let schroederParticleStorageAdoptionGuardState = null;
  let sphThermalMaterialTable = null;
  let sphThermalClosureGraphBuffers = null;
  let sphThermalPhaseResponseTable = null;
  let sphThermalResponseGraphUpload = null;
  let sphThermalResponseGraphUploadSignature = null;
  let pendingSphThermalResponseGraphUpload = null;
  let sphThermalResponseGraphUploadGeneration = 0;
  const sphThermalResponseGraphUploadRequestGate = createLatestSceneRefreshRequestGate();
  let mlsMpmMechanicsMaterialTable = null;
  let mlsMpmMechanicsMaterialPhaseUpload = null;
  let mlsMpmMechanicsMaterialPhaseUploadSignature = null;
  let pendingMlsMpmMechanicsMaterialPhaseUpload = null;
  let mlsMpmMechanicsMaterialPhaseUploadGeneration = 0;
  const mlsMpmMechanicsMaterialPhaseUploadRequestGate = createLatestSceneRefreshRequestGate();
  let sphReactionTable = null;
  let currentMaterialProperties = null;
  let currentRenderDomainCounts = null;
  let currentPhysicalLawGroups = null;
  let currentRequestedPhysicalLawGroups = null;
  let currentReactionActivationPolicy =
    SCHROEDER_REACTION_ACTIVATION_POLICY_SHADOW;
  let currentSurfaceTensionLawAdmission = null;
  let currentNuclearCherenkovSources = null;
  let sphNativeNuclearSeedResetPending = false;
  const sphNativeNuclearDevices = new Set();
  let sphNativeCherenkovVolumetricRenderer = null;
  let sphNativeCherenkovVolumetricRendererDevice = null;
  let sphNativeCherenkovVolumetricRendererKey = null;

  function disposeSphNativeCherenkovVolumetricRenderer() {
    const rendererToDispose = sphNativeCherenkovVolumetricRenderer;
    sphNativeCherenkovVolumetricRenderer = null;
    sphNativeCherenkovVolumetricRendererDevice = null;
    sphNativeCherenkovVolumetricRendererKey = null;
    try {
      rendererToDispose?.dispose?.();
    } catch {
      // Ignore teardown errors on lost/poisoned devices.
    }
  }

  function ensureSphNativeCherenkovVolumetricRenderer(activeDevice, colorFormat, depthFormat) {
    if (!activeDevice || !colorFormat || !depthFormat) return null;
    const unwrappedDevice = unwrapWebGpuCacheDevice(activeDevice);
    const key = `${colorFormat}:${depthFormat}`;
    if (
      sphNativeCherenkovVolumetricRenderer
      && sphNativeCherenkovVolumetricRendererDevice === unwrappedDevice
      && sphNativeCherenkovVolumetricRendererKey === key
    ) {
      return sphNativeCherenkovVolumetricRenderer;
    }
    disposeSphNativeCherenkovVolumetricRenderer();
    const created = createSphCherenkovVolumetricRenderer(unwrappedDevice, {
      colorFormat,
      depthFormat
    });
    sphNativeCherenkovVolumetricRenderer = created;
    sphNativeCherenkovVolumetricRendererDevice = unwrappedDevice;
    sphNativeCherenkovVolumetricRendererKey = key;
    return created;
  }

  function clearAllPageNativeNuclearDevices() {
    for (const trackedDevice of sphNativeNuclearDevices) {
      try {
        clearSphNuclearCherenkovState(trackedDevice);
      } catch {
        // Ignore teardown-race clear errors on lost devices.
      }
    }
    sphNativeNuclearDevices.clear();
  }

  function tickPageNativeNuclearCherenkovForExecution(...args) {
    return tickPageNativeNuclearCherenkovForExecutionRecord(candidateCommitSchedulerCtx, ...args);
  }
  let sphResidentMaterialInterfaceState = null;
  let sphResidentRenderState = null;
  let sphResidentPressureInterfaceState = null;
  let sphResidentSurfaceDraw = null;
  let sphResidentSurfaceDrawRenderBridge = null;
  function setLightingMode(...args) {
    return setLightingModeRecord(surfaceBatchStateRunnerCtx, ...args);
  }
  setLightingMode(sceneLightingMode, { reason: 'scene-initialization', refresh: false });
  let sphResidentNativeSurfaceResourceGeneration = 0;
  const releasedSphResidentSurfaceResourceObjects = new WeakSet();
  const schroederNativeSurfaceTemperatureLineageRecords = new WeakMap();
  const schroederNativeSurfaceTemperatureBufferPublications = new WeakMap();
  const schroederNativeSurfaceDrawAdmissionRecords = new WeakMap();
  const schroederNativeSurfaceTranslationAdmissionRecords = new WeakMap();
  const schroederNativeSurfaceTemperatureAttachmentRecords = new WeakMap();
  const stagedSphNativeSurfaceRenderBridgeCandidates = new WeakMap();
  const activeSphNativeSurfaceRenderBridgeTransactions = new WeakMap();
  const stagedSphResidentSurfaceDrawCandidates = new WeakMap();
  const schroederRenderProxyRetainedBufferOwnerLeases = new WeakMap();
  const activeSchroederRenderProxyRetainedBufferLeases = new Set();
  let sphNativeSurfaceCandidateForegroundValidationTargets = null;
  // Staged-composite targets are deliberately candidate-owned.  A global
  // pool would let a later candidate invalidate a still-mapping predecessor
  // and, more importantly, blur the source identity of the eventual canvas
  // copy.  The set only makes device-loss and scene shutdown cleanup
  // enumerable; it is never a reuse cache.
  const sphNativeSurfaceCandidatePresentationStagingTargetSet = new Set();
  // Pipelines are immutable device objects. Candidate textures, counters,
  // bind groups, and readback buffers deliberately remain candidate-private,
  // but rebuilding the same diff pipeline for every current-source attempt
  // needlessly serializes the presentation hot path.
  const sphNativeSurfaceCandidatePresentationDiffPipelineCache = new WeakMap();
  // The box's uniform/bind group belongs to a candidate, while the render
  // pipeline is immutable for one device+color format. Keep that distinction
  // explicit so isolation never aliases mutable presentation state.
  const sphNativeSurfaceBoxWireframePipelineCache = new WeakMap();
  let sphNativeSurfaceCandidateForegroundValidationSerial = 0;
  let sphNativeSurfaceCandidatePresentationStagingSerial = 0;
  let sphNativeSurfaceCandidateValidationScheduler = null;
  // Candidate validation deliberately stays asynchronous with respect to the
  // render refresh.  Keep a small, scene-private completion index so the
  // mounted playback owner can wait on the exact candidate it just produced
  // without polling a frame behind publication.  Promises never enter a
  // render-state or surface-draw diagnostic object.
  const sphNativeSurfaceCandidateCompletionHandoffs = new Map();
  const SPH_NATIVE_SURFACE_CANDIDATE_COMPLETION_HANDOFF_LIMIT = 16;
  let sphNativeSurfacePublicationTail = Promise.resolve();
  let sphNativeSurfaceSceneLifecycleGeneration = 1;
  let sphResidentRenderSurfaceState = null;
  let sphResidentRenderFieldRowsBufferPool = null;
  // Secondary native surfaces (every ok render-field descriptor beyond the
  // primary): each carries its own compact-position translation, per-surface
  // camera uniform (material/phase/optical ids -> per-material PBR lookup),
  // bind group, and indirect draw. Attached to the primary bridge's drawState
  // so the ONE native render pass draws all materials - no overlay.
  let sphResidentAdditionalNativeSurfaceTranslations = [];
  let sphResidentAdditionalNativeSurfaceTranslationBridge = null;
  function stageSphNativeSurfaceRenderBridgeCandidate(candidate, record) {
    return stageSphNativeSurfaceRenderBridgeCandidateRecord(candidate, record, {
      stagedCandidatesMap: stagedSphNativeSurfaceRenderBridgeCandidates
    });
  }
  function sphNativeSurfaceRenderBridgeTransactionRecord(bridge) {
    return stagedSphNativeSurfaceRenderBridgeCandidates.get(bridge)
      ?? activeSphNativeSurfaceRenderBridgeTransactions.get(bridge)
      ?? null;
  }
  function markSphNativeSurfaceRenderBridgeFirstFrameSubmitted(bridge) {
    const record = sphNativeSurfaceRenderBridgeTransactionRecord(bridge);
    if (!record) return null;
    record.firstFrameSubmitted = true;
    record.firstFrameSubmittedAtMs = nowMs();
    if (record.residentDrawRecord) {
      record.residentDrawRecord.firstFrameSubmitted = true;
      record.residentDrawRecord.firstFrameSubmittedAtMs =
        record.firstFrameSubmittedAtMs;
    }
    return record;
  }
  function beginSphNativeSurfaceProvisionalResourceReceipt(record, bridge) {
    return beginSphNativeSurfaceProvisionalResourceReceiptRecord(record, bridge, {
      nativeConsumer: renderer.userData?.sphNativeWebGpuSurfaceConsumer ?? null
    });
  }
  function sphNativeSurfaceProvisionalResourceReceipt(bridge) {
    return activeSphNativeSurfaceRenderBridgeTransactions.get(bridge)
      ?.provisionalResourceReceipt
      ?? stagedSphNativeSurfaceRenderBridgeCandidates.get(bridge)
        ?.provisionalResourceReceipt
      ?? null;
  }
  function settleSphNativeSurfaceProvisionalResourceReceipt(
    record,
    { committed = false } = {}
  ) {
    return settleSphNativeSurfaceProvisionalResourceReceiptRecord(record, {
      committed,
      deferResourceReleaseFn: deferSphNativeWebGpuSurfaceResourceRelease,
      destroyRefractionTargetSetFn: destroySphResidentSurfaceRefractionTargetSet,
      retireRefractionTargetSetFn: retireSphResidentSurfaceRefractionTargetSet,
      nativeCanvasUsage: SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE
    });
  }
  function retrySphNativeSurfacePendingProvisionalResourceReceipt(bridge) {
    const receipt = bridge?.nativeSurfacePendingProvisionalResourceReceipt;
    if (!receipt) return false;
    if (receipt.settled) {
      bridge.nativeSurfacePendingProvisionalResourceReceipt = null;
      bridge.nativeSurfacePendingProvisionalResourceCleanupCount = 0;
      return false;
    }
    return settleSphNativeSurfaceProvisionalResourceReceipt(
      {
        provisionalResourceReceipt: receipt,
        activation: { committedBridge: bridge }
      },
      { committed: receipt.committed }
    );
  }
  function activateSphNativeSurfaceRenderBridgeCandidate(candidate) {
    return activateSphNativeSurfaceRenderBridgeCandidateRecord(candidate, {
      stagedCandidatesMap: stagedSphNativeSurfaceRenderBridgeCandidates,
      activeTransactionsMap: activeSphNativeSurfaceRenderBridgeTransactions,
      currentPublishedBridge: sphResidentSurfaceDrawRenderBridge,
      setPublishedBridgeFn: (committedBridge) => {
        sphResidentSurfaceDrawRenderBridge = committedBridge;
        scene.userData.sphResidentSurfaceDrawRenderBridge = committedBridge;
      },
      beginProvisionalReceiptFn: beginSphNativeSurfaceProvisionalResourceReceipt
    });
  }
  function finalizeSphNativeSurfaceRenderBridgeCandidate(candidate) {
    const record = stagedSphNativeSurfaceRenderBridgeCandidates.get(candidate);
    if (!record) return candidate;
    const committedBridge = record.activation?.committedBridge ?? candidate;
    settleSphNativeSurfaceProvisionalResourceReceipt(record, {
      committed: true
    });
    activeSphNativeSurfaceRenderBridgeTransactions.delete(committedBridge);
    stagedSphNativeSurfaceRenderBridgeCandidates.delete(candidate);
    return committedBridge;
  }
  function rollbackSphNativeSurfaceRenderBridgeCandidate(candidate) {
    return rollbackSphNativeSurfaceRenderBridgeCandidateRecord(candidate, {
      stagedCandidatesMap: stagedSphNativeSurfaceRenderBridgeCandidates,
      activeTransactionsMap: activeSphNativeSurfaceRenderBridgeTransactions,
      settleProvisionalReceiptFn: settleSphNativeSurfaceProvisionalResourceReceipt,
      setPublishedBridgeFn: (previousPublishedBridge) => {
        sphResidentSurfaceDrawRenderBridge = previousPublishedBridge;
        scene.userData.sphResidentSurfaceDrawRenderBridge = previousPublishedBridge;
      }
    });
  }
  function commitSphNativeSurfaceRenderBridgeCandidate(candidate) {
    const committedBridge = activateSphNativeSurfaceRenderBridgeCandidate(
      candidate
    );
    finalizeSphNativeSurfaceRenderBridgeCandidate(candidate);
    return committedBridge;
  }
  function discardSphNativeSurfaceRenderBridgeCandidate(
    candidate,
    reason = 'native-surface-render-bridge-candidate-discarded',
    { queueOrderedCleanup = false } = {}
  ) {
    return discardSphNativeSurfaceRenderBridgeCandidateRecord(candidate, reason, {
      queueOrderedCleanup,
      stagedCandidatesMap: stagedSphNativeSurfaceRenderBridgeCandidates,
      rollbackCandidateFn: rollbackSphNativeSurfaceRenderBridgeCandidate,
      settleProvisionalReceiptFn: settleSphNativeSurfaceProvisionalResourceReceipt,
      releasePresentationTargetsFn: releaseStagedSphNativeSurfaceCandidatePresentationTargets,
      releaseSurfaceDrawResourcesFn: releaseSphResidentSurfaceDrawResources
    });
  }
  function stageSphResidentSurfaceDrawCandidate(residentDraw, record) {
    stagedSphResidentSurfaceDrawCandidates.set(residentDraw, record);
    const renderBridgeRecord = stagedSphNativeSurfaceRenderBridgeCandidates.get(
      record?.renderBridgeCandidate
    ) ?? null;
    if (renderBridgeRecord) {
      renderBridgeRecord.residentDraw = residentDraw;
      renderBridgeRecord.residentDrawRecord = record;
    }
    residentDraw.sceneCommitStatus =
      'native-surface-composite-staged-not-presented';
    return residentDraw;
  }
  function stagedSphResidentSurfaceDrawCandidate(residentDraw) {
    return stagedSphResidentSurfaceDrawCandidates.get(residentDraw) ?? null;
  }
  function discardStagedSphResidentSurfaceDrawCandidate(
    residentDraw,
    additionalPlan = null,
    reason = 'staged-native-surface-composite-discarded'
  ) {
    return discardStagedSphResidentSurfaceDrawCandidateRecord(
      residentDraw,
      additionalPlan,
      reason,
      {
        stagedDrawCandidatesMap: stagedSphResidentSurfaceDrawCandidates,
        transactionRecordForBridgeFn: sphNativeSurfaceRenderBridgeTransactionRecord,
        discardStagedAdditionalDrawsFn: discardStagedAdditionalNativeSurfaceDraws,
        discardRenderBridgeCandidateFn: discardSphNativeSurfaceRenderBridgeCandidate,
        releaseUncommittedResourcesFn: releaseUncommittedNativeSurfaceResources
      }
    );
  }
  function prepareStagedSphResidentSurfaceDrawCandidateCommit(
    residentDraw,
    additionalPlan
  ) {
    return prepareStagedSphResidentSurfaceDrawCandidateCommitRecord(
      residentDraw,
      additionalPlan,
      {
        stagedDrawCandidatesMap: stagedSphResidentSurfaceDrawCandidates,
        stagedRenderBridgeCandidatesMap: stagedSphNativeSurfaceRenderBridgeCandidates,
        proxyOverlayEnabled: scene.userData.sphSchroederRenderProxyOverlayEnabled === true,
        discardCandidateFn: discardStagedSphResidentSurfaceDrawCandidate,
        resolveProxyBackendSelectionFn: resolveSchroederRenderProxyBackendSelection,
        nextResourceGenerationFn: nextNativeSurfaceResourceGeneration,
        prepareForegroundValidationGenerationFn:
          prepareSphNativeWebGpuSurfaceForegroundValidationGeneration,
        nowMsFn: nowMs
      }
    );
  }

  async function commitStagedSphResidentSurfaceDrawCandidate(...args) {
    return commitStagedSphResidentSurfaceDrawCandidateRecord(candidateCommitSchedulerCtx, ...args);
  }
  function nextNativeSurfaceResourceGeneration() {
    sphResidentNativeSurfaceResourceGeneration += 1;
    return sphResidentNativeSurfaceResourceGeneration;
  }
  function releaseExtensionSurfaceResultOnce(extensionSurfaceResult) {
    if (!extensionSurfaceResult || typeof extensionSurfaceResult !== 'object') return;
    if (releasedSphResidentSurfaceResourceObjects.has(extensionSurfaceResult)) return;
    releasedSphResidentSurfaceResourceObjects.add(extensionSurfaceResult);
    try {
      extensionSurfaceResult.release?.();
    } catch (error) {
      markSphResidentRenderProgress('extension-surface-result-release-error', {
        stage: 'native-surface-resource-retirement',
        reason: error instanceof Error ? error.message : String(error)
      });
    }
  }
  function destroyNativeSurfaceTemperatureRowsOnce(
    temperatureRows,
    destroyMethod = temperatureRows?.destroy
  ) {
    if (!temperatureRows || typeof temperatureRows !== 'object') return false;
    if (releasedSphResidentSurfaceResourceObjects.has(temperatureRows)) {
      return false;
    }
    releasedSphResidentSurfaceResourceObjects.add(temperatureRows);
    if (typeof destroyMethod === 'function') {
      destroyMethod.call(temperatureRows);
    }
    return true;
  }
  function destroyExtensionSurfaceTranslationOnce(translation, reason) {
    return destroyExtensionSurfaceTranslationOnceRecord(translation, reason, {
      releasedResourceObjects: releasedSphResidentSurfaceResourceObjects,
      translationAdmissionRecords: schroederNativeSurfaceTranslationAdmissionRecords,
      temperatureAttachmentRecords: schroederNativeSurfaceTemperatureAttachmentRecords,
      resolveTemperatureRetirementFn: resolveNativeSurfaceTemperatureRetirement,
      destroyTemperatureRowsOnceFn: destroyNativeSurfaceTemperatureRowsOnce,
      markProgressFn: markSphResidentRenderProgress
    });
  }
  function validateSchroederNativeSurfaceTemperatureRecord(record) {
    return validateSchroederNativeSurfaceTemperatureRecordHelper(record, {
      bufferPublications: schroederNativeSurfaceTemperatureBufferPublications,
      destroyMethodAuthenticatedFn: nativeSurfaceTemperatureDestroyMethodIsAuthenticated
    });
  }
  function admitSchroederNativeSurfaceTranslation(...args) {
    return admitSchroederNativeSurfaceTranslationRecord(candidateCommitSchedulerCtx, ...args);
  }
  function validateSchroederNativeSurfaceDrawAdmission(surfaceDraw) {
    const record = schroederNativeSurfaceDrawAdmissionRecords.get(surfaceDraw);
    return Boolean(
      record
      && record.active === true
      && record.surfaceDraw === surfaceDraw
      && record.translation?.surfaceDraw === surfaceDraw
      && validateUlgWebGpuMarchingCubesSurfaceSuccessorLineage(
        surfaceDraw,
        {
          device: record.device,
          sourceFamily: record.sourceFamily,
          descriptor: record.descriptor,
          extensionExecution: record.rawExecution
        }
      )
    );
  }
  function validateSchroederNativeSurfaceTemperatureAttachment(surfaceDraw) {
    return validateSchroederNativeSurfaceTemperatureAttachmentRecord(surfaceDraw, {
      attachment:
        schroederNativeSurfaceTemperatureAttachmentRecords.get(surfaceDraw) ?? null,
      activeSurfaceAdmission:
        schroederNativeSurfaceDrawAdmissionRecords.get(surfaceDraw) ?? null,
      validateSurfaceDrawAdmissionFn: validateSchroederNativeSurfaceDrawAdmission,
      validateTemperatureRecordFn: validateSchroederNativeSurfaceTemperatureRecord
    });
  }
  function validateSchroederNativeSurfaceDrawForFrame(surfaceDraw) {
    const privateAdmission =
      schroederNativeSurfaceDrawAdmissionRecords.get(surfaceDraw) ?? null;
    const admissionMode = resolveSchroederNativeSurfaceAdmissionMode({
      hasPrivateAdmission: Boolean(privateAdmission),
      artifact: surfaceDraw
    });
    if (admissionMode === 'legacy') return true;
    // A privately admitted successor cannot downgrade itself into the legacy
    // path by deleting a mutable public echo, and a legacy draw cannot acquire
    // successor privileges by forging one.
    if (admissionMode !== 'successor') return false;
    return Boolean(
      validateSchroederNativeSurfaceDrawAdmission(surfaceDraw)
      && (
        !nativeSurfaceTemperatureAttachmentIsRequired(
          surfaceDraw,
          schroederNativeSurfaceTemperatureAttachmentRecords.has(surfaceDraw)
        )
        || validateSchroederNativeSurfaceTemperatureAttachment(surfaceDraw)
      )
    );
  }
  function attachNativeSurfaceTemperatureRowsToTranslation(
    translation,
    temperatureRows,
    { additionalSubmitCount = 1 } = {}
  ) {
    return attachNativeSurfaceTemperatureRowsToTranslationRecord(
      translation,
      temperatureRows,
      {
        additionalSubmitCount,
        drawAdmissionRecords: schroederNativeSurfaceDrawAdmissionRecords,
        temperatureLineageRecords: schroederNativeSurfaceTemperatureLineageRecords,
        temperatureAttachmentRecords: schroederNativeSurfaceTemperatureAttachmentRecords,
        hasSpatialLineageClaimFn: hasSchroederSpatialLineageClaim,
        validateDrawAdmissionFn: validateSchroederNativeSurfaceDrawAdmission,
        validateTemperatureRecordFn: validateSchroederNativeSurfaceTemperatureRecord
      }
    );
  }
  function releaseUncommittedNativeSurfaceResources({
    device = null,
    translation = null,
    nativeSurfaceTemperatureRows = null,
    extensionSurfaceResult = null,
    reason = 'uncommitted-native-surface-resources-released',
    queueOrderedCleanup = false
  } = {}) {
    const release = () => {
      destroyExtensionSurfaceTranslationOnce(translation, reason);
      destroyNativeSurfaceTemperatureRowsOnce(nativeSurfaceTemperatureRows);
      releaseExtensionSurfaceResultOnce(extensionSurfaceResult);
    };
    if (queueOrderedCleanup === true) {
      release();
      return;
    }
    if (typeof device?.queue?.onSubmittedWorkDone === 'function') {
      deferSubmittedWorkCleanup(device, release);
      return;
    }
    release();
  }
  let sphResidentAdditionalNativeSurfaceGenerationCounter = 0;
  let sphResidentAdditionalNativeSurfaceAttachedGeneration = 0;
  let sphResidentAdditionalNativeSurfaceHighestAttemptedGeneration = 0;
  function nextAdditionalNativeSurfaceGeneration() {
    sphResidentAdditionalNativeSurfaceGenerationCounter += 1;
    return sphResidentAdditionalNativeSurfaceGenerationCounter;
  }
  function destroyAdditionalNativeSurfaceTranslationList(list, reason) {
    for (const item of list) {
      const translation = item?.translation || item;
      destroyExtensionSurfaceTranslationOnce(translation, reason);
      releaseExtensionSurfaceResultOnce(item?.extensionSurfaceResult ?? null);
    }
  }
  function retireAdditionalNativeSurfaceTranslationList(
    list,
    bridge,
    reason = 'additional-native-surface-draw-swapped'
  ) {
    if (!list.length) return;
    const release = () => destroyAdditionalNativeSurfaceTranslationList(list, reason);
    if (deferSphNativeWebGpuSurfaceResourceRelease(bridge, { release, status: reason })) return;
    release();
  }
  function discardAdditionalNativeSurfaceEntries(
    entries,
    device,
    reason = 'additional-native-surface-draw-discarded',
    { queueOrderedCleanup = false } = {}
  ) {
    if (!entries.length) return;
    const release = () => destroyAdditionalNativeSurfaceTranslationList(entries, reason);
    if (queueOrderedCleanup === true) {
      release();
      return;
    }
    if (typeof device?.queue?.onSubmittedWorkDone === 'function') {
      deferSubmittedWorkCleanup(device, release);
      return;
    }
    release();
  }
  function releaseAdditionalNativeSurfaceTranslations(
    reason = 'additional-native-surface-draw-swapped',
    bridge = sphResidentSurfaceDrawRenderBridge
  ) {
    const retired = sphResidentAdditionalNativeSurfaceTranslations;
    const retirementBridge = sphResidentAdditionalNativeSurfaceTranslationBridge || bridge;
    sphResidentAdditionalNativeSurfaceTranslations = [];
    sphResidentAdditionalNativeSurfaceTranslationBridge = null;
    retireAdditionalNativeSurfaceTranslationList(retired, retirementBridge, reason);
  }
  function attachAdditionalNativeSurfaceDraws(options = {}) {
    return attachAdditionalNativeSurfaceDrawsToBridge({
      ...options,
      highestAttemptedGeneration: sphResidentAdditionalNativeSurfaceHighestAttemptedGeneration,
      setHighestAttemptedGenerationFn: (nextGen) => {
        sphResidentAdditionalNativeSurfaceHighestAttemptedGeneration = nextGen;
      },
      currentTranslations: sphResidentAdditionalNativeSurfaceTranslations,
      currentTranslationBridge: sphResidentAdditionalNativeSurfaceTranslationBridge,
      commitAttachedStateFn: ({ acceptedEntries, bridge: nextBridge, generation }) => {
        sphResidentAdditionalNativeSurfaceTranslations = acceptedEntries;
        sphResidentAdditionalNativeSurfaceTranslationBridge = nextBridge;
        if (generation != null) {
          sphResidentAdditionalNativeSurfaceAttachedGeneration = generation;
        }
      },
      discardEntriesFn: discardAdditionalNativeSurfaceEntries,
      retireTranslationListFn: retireAdditionalNativeSurfaceTranslationList,
      resolveNativeDrawInputFn: resolveNativeSurfaceDrawInput,
      invalidateFrameFn: invalidateSphNativeWebGpuSurfaceFrame,
      gpuBufferUsage: GPU_BUFFER_USAGE
    });
  }
  function publishStagedAdditionalNativeSurfaceDraws(...args) {
    return publishStagedAdditionalNativeSurfaceDrawsRecord(candidateCommitSchedulerCtx, ...args);
  }
  function settlePublishedAdditionalNativeSurfaceDraws(...args) {
    return settlePublishedAdditionalNativeSurfaceDrawsRecord(candidateCommitSchedulerCtx, ...args);
  }
  function commitStagedAdditionalNativeSurfaceDraws(plan, committedBridge) {
    const publication = publishStagedAdditionalNativeSurfaceDraws(
      plan,
      committedBridge
    );
    return settlePublishedAdditionalNativeSurfaceDraws(
      committedBridge,
      publication
    );
  }
  function discardStagedAdditionalNativeSurfaceDraws(
    plan,
    device,
    reason = 'staged-additional-native-surface-composite-discarded',
    { queueOrderedCleanup = false } = {}
  ) {
    if (!plan?.staged) return;
    for (const { surfaceKey, cameraBuffer } of plan.createdCameraBuffers || []) {
      if (
        plan.bridge?.additionalSurfaceCameraBuffers?.get(surfaceKey)
          === cameraBuffer
      ) {
        plan.bridge.additionalSurfaceCameraBuffers.delete(surfaceKey);
      }
      cameraBuffer?.destroy?.();
    }
    discardAdditionalNativeSurfaceEntries(
      plan.acceptedEntries || [],
      device,
      reason,
      { queueOrderedCleanup }
    );
  }
  let sphResidentMaterialInterfaceSourceFieldRowsBufferPool = null;
  // Simulated time of the state the last visible render field was built from.
  // The splash-shard smear interval is measured against THIS clock, never the
  // wall clock: the field must represent the simulation, and between two
  // builds the simulation only moved by its own dt. Wall time asserted motion
  // that never happened -- measured on iron-ice: a stepped schedule advances
  // sim t by ~15 ms while the wall waits seconds, so every post-first build
  // smeared the molten iron by the 250 ms clamp times its internal velocity
  // dispersion (~19x the whole metaball support at 0.05 m/s) and the block
  // collapsed to a nub with physics calm. null = no field built yet.
  let sphResidentLastRenderFieldSimTimeS = null;
  const sphNativeMarchingCubesAdapterCacheByDevice = new WeakMap();
  const sphNativeMarchingCubesAdapterCaches = new Set();
  let pressureInterfaceForceRowsUpload = null;
  let pressureInterfaceForceRowsUploadSignature = null;
  let currentSurfaceBatchIdentitySignature = 'empty';
  scene.userData.opticalGpuTable = opticalGpuTable;
  scene.userData.opticalGpuLookup = opticalGpuLookup;
  scene.userData.opticalGpuLookupExecution = null;
  scene.userData.opticalGpuLookupDrawState = null;
  scene.userData.sphGpuParticleState = null;
  scene.userData.sphGpuParticleUpload = null;
  scene.userData.mlsMpmGpuParticleState = null;
  scene.userData.mlsMpmGpuParticleUpload = null;
  scene.userData.mlsMpmMechanicsPrediction = null;
  scene.userData.mlsMpmP2gGridProjection = null;
  scene.userData.mlsMpmGridUpdate = null;
  scene.userData.mlsMpmG2pReconstruction = null;
  scene.userData.mlsMpmResidentStep = null;
  scene.userData.mlsMpmResidentSteps = null;
  scene.userData.schroederPhaseVolumeDiagnostics = null;
  scene.userData.schroederPhaseVolumeAssignmentOverlayFeedback = null;
  scene.userData.schroederRenderSource = null;
  scene.userData.schroederRenderProxyDescriptorPlan = null;
  scene.userData.schroederRenderProxyVisibleConsumer = null;
  scene.userData.schroederRenderProxyDrawSource = null;
  scene.userData.schroederRenderProxyBackendSelection = null;
  renderer.userData.schroederPhaseVolumeDiagnostics = null;
  renderer.userData.schroederPhaseVolumeAssignmentOverlayFeedback = null;
  renderer.userData.schroederRenderSource = null;
  renderer.userData.schroederRenderProxyDescriptorPlan = null;
  renderer.userData.schroederRenderProxyVisibleConsumer = null;
  renderer.userData.schroederRenderProxyDrawSource = null;
  renderer.userData.schroederRenderProxyBackendSelection = null;
  scene.userData.mlsMpmResidentRequestedReadbackMode = SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT;
  scene.userData.sphThermalMaterialTable = null;
  scene.userData.sphThermalClosureGraphBuffers = null;
  scene.userData.sphThermalPhaseResponseTable = null;
  scene.userData.sphThermalResponseGraphUpload = null;
  scene.userData.mlsMpmMechanicsMaterialTable = null;
  scene.userData.mlsMpmMechanicsMaterialPhaseUpload = null;
  scene.userData.sphReactionTable = null;
  scene.userData.sphRenderDomainCounts = null;
  scene.userData.sphPhysicalLawGroups = null;
  scene.userData.sphResidentMaterialInterfaceState = null;
  scene.userData.sphResidentRenderState = null;
  scene.userData.sphResidentPressureInterfaceState = null;
  scene.userData.sphResidentSurfaceDraw = null;
  scene.userData.sphResidentSurfaceDrawRenderBridge = null;
  scene.userData.sphResidentRenderSurfaceState = null;
  scene.userData.sphResidentRenderFieldRowsBufferPool = null;
  scene.userData.sphResidentMaterialInterfaceSourceFieldRowsBufferPool = null;
  scene.userData.sphNativeMarchingCubesAdapterCache = null;
  scene.userData.sphPressureInterfaceForceRowsUpload = null;

  function markSurfaceActive(surface) {
    surface.inactiveFrameCount = 0;
    surface.mesh.userData.surfaceInactiveFrameCount = 0;
  }

  function hideSurfaceAfterGrace(surface, renderSource, options = {}) {
    return hideRenderFieldSurfaceAfterGrace(surface, renderSource, options);
  }

  function materialListOf(material) {
    if (Array.isArray(material)) return material.filter(Boolean);
    return material ? [material] : [];
  }

  function isOpticalGpuDrawTarget(node) {
    if (!node?.material) return false;
    const renderMode = node.userData?.renderMode;
    return renderMode === SPH_PHASE_RENDER_MODE
      || renderMode === SPH_THREE_RENDER_ROW_POINTS_BRIDGE_MODE
      || renderMode === SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE
      || renderMode === 'resident-surface-draw-three-compact'
      || renderMode === 'resident-surface-draw-three-webgpu-buffers';
  }

  function opticalGpuDrawDescriptorForNode(node, fallback = {}) {
    const userData = node?.userData || {};
    if (
      !userData.materialKey
      && !userData.renderKey
      && !userData.phase
      && !fallback.material
      && !fallback.renderKey
      && !fallback.phase
    ) {
      return null;
    }
    return renderDescriptorOf({
      renderKey: userData.renderKey ?? fallback.renderKey ?? fallback.material,
      material: userData.materialKey ?? fallback.material,
      phase: userData.phase ?? fallback.phase,
      opticalState: userData.opticalState ?? fallback.opticalState ?? null,
      renderDomainId: userData.renderDomainId ?? fallback.renderDomainId ?? 0,
      renderDomainKey: userData.renderDomainKey ?? fallback.renderDomainKey ?? null
    });
  }

  function opticalGpuDrawTargetMatchesRow(node, row, surfaceKey) {
    const userData = node?.userData || {};
    if (surfaceKey && userData.surfaceKey === surfaceKey) return true;
    const descriptor = opticalGpuDrawDescriptorForNode(node, row);
    if (!descriptor) return false;
    if (surfaceKey && descriptor.surfaceKey === surfaceKey) return true;
    if (row.material && descriptor.material !== row.material) return false;
    if (row.phase && descriptor.phase !== row.phase) return false;
    const rowStateKey = stableOpticalStateKey(row.opticalState);
    return (descriptor.opticalStateKey || 'default') === rowStateKey;
  }

  function collectOpticalGpuDrawTargetsForRow(row, surfaceKey) {
    const targets = [];
    const seen = new Set();
    const addTarget = (node) => {
      if (!isOpticalGpuDrawTarget(node) || seen.has(node.uuid)) return;
      seen.add(node.uuid);
      targets.push(node);
    };
    const surface = surfaceKey ? surfaces.get(surfaceKey) : null;
    addTarget(surface?.mesh);
    scene.traverse((node) => {
      if (opticalGpuDrawTargetMatchesRow(node, row, surfaceKey)) addTarget(node);
    });
    return targets;
  }

  function currentOpticalGpuDrawTargetSignature() {
    const entries = [];
    scene.traverse((node) => {
      if (!isOpticalGpuDrawTarget(node)) return;
      const descriptor = opticalGpuDrawDescriptorForNode(node);
      entries.push([
        node.userData?.surfaceKey ?? descriptor?.surfaceKey ?? 'surface-unspecified',
        node.userData?.renderMode ?? 'render-mode-unspecified',
        node.userData?.renderSource ?? 'render-source-unspecified',
        node.visible ? 1 : 0,
        node.uuid
      ].join(':'));
    });
    return entries.length > 0 ? entries.sort().join('|') : 'no-optical-gpu-draw-targets';
  }

  function applyOpticalGpuRowToDrawTarget(...args) {
    return applyOpticalGpuRowToDrawTargetRecord(interfaceOpticalRunnerCtx, ...args);
  }

  function applyOpticalGpuLookupExecution(...args) {
    return applyOpticalGpuLookupExecutionRecord(interfaceOpticalRunnerCtx, ...args);
  }

  function ensureOpticalGpuDrawStateCurrent() {
    const execution = opticalGpuLookup?.execution;
    if (!execution?.schema || !execution.outputs) return scene.userData.opticalGpuLookupDrawState;
    const targetSignature = currentOpticalGpuDrawTargetSignature();
    const drawState = scene.userData.opticalGpuLookupDrawState;
    if (
      drawState?.sourceExecutionSignature === (execution.signature || null)
      && drawState?.targetSignature === targetSignature
    ) {
      return drawState;
    }
    applyOpticalGpuLookupExecution(execution, opticalGpuLookup, { targetSignature });
    return scene.userData.opticalGpuLookupDrawState;
  }

  function rendererOwnedWebGpuDeviceResult() {
    const policy = resolveThreeWebGpuRendererOwnedResidentDevicePolicy({
      renderer,
      requested: enableThreeWebGpuResidentDevice,
      unsafeDiagnosticOverride: renderer.userData?.sphWebGpuPresentationUnsafeDiagnosticOverride
    });
    scene.userData.sphThreeWebGpuRendererOwnedResidentDevicePolicy = policy;
    if (!policy.rendererOwnedDeviceAllowed) {
      return null;
    }
    return {
      status: 'webgpu-renderer-owned-device-ready',
      reason: policy.reason,
      device: renderer.backend.device,
      rendererBackend: rendererBackendName(),
      rendererOwnedDevice: true,
      appOwnedRendererDevice: Boolean(threeWebGpuAppOwnedDevice),
      rendererDeviceSource: threeWebGpuRendererDeviceSource,
      rendererOwnedResidentDevicePolicy: policy,
      rendererPresentationEnabled: true,
      requiredLimits: { ...threeWebGpuRendererRequiredLimits },
      deviceLimits: summarizeThreeWebGpuDeviceLimits(renderer.backend?.device)
    };
  }

  function nativeWebGpuSurfaceConsumerDeviceResult() {
    if (!renderer?.isNativeWebGPURenderer) return null;
    const nativeConsumer = renderer.userData?.sphNativeWebGpuSurfaceConsumer
      || scene.userData?.sphNativeWebGpuSurfaceConsumer
      || null;
    const nativeDevice = nativeConsumer?.device || nativeConsumer?.gpuDevice || null;
    if (!nativeDevice || nativeConsumer?.deviceLost) return null;
    if (
      !nativeDevice.queue?.submit
      || !nativeDevice.createBuffer
      || !nativeDevice.createCommandEncoder
      || !nativeDevice.createRenderPipeline
    ) {
      return null;
    }
    return {
      status: 'webgpu-native-surface-consumer-device-ready',
      reason: 'reusing native WebGPU surface consumer resident device',
      device: nativeDevice,
      rendererBackend: rendererBackendName(),
      rendererOwnedDevice: false,
      nativeWebGpuSurfaceConsumerDevice: true,
      nativeWebGpuSurfaceConsumerStatus: nativeConsumer?.status ?? null,
      rendererOwnedResidentDevicePolicy: scene.userData.sphThreeWebGpuRendererOwnedResidentDevicePolicy
        || null,
      rendererPresentationEnabled: true,
      requiredLimits: null,
      deviceLimits: summarizeThreeWebGpuDeviceLimits(nativeDevice)
    };
  }

  async function runResidentWebGpuDeviceMapSmoke(device, {
    source = 'cached-resident-webgpu-device'
  } = {}) {
    return runResidentWebGpuDeviceMapSmokeCheck(device, {
      source,
      rendererBackend: rendererBackendName(),
      sceneUserData: scene.userData,
      gpuBufferUsage: GPU_BUFFER_USAGE,
      gpuMapMode: GPU_MAP_MODE,
      nowMsFn: nowMs
    });
  }

  function publishResidentWebGpuDeviceTextureReadbackSmoke(record) {
    scene.userData.sphResidentWebGpuDeviceTextureReadbackSmoke = record;
    if (sphResidentSurfaceDrawRenderBridge?.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE) {
      refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridge(sphResidentSurfaceDrawRenderBridge);
    }
    return record;
  }

  async function runResidentWebGpuDeviceTextureReadbackSmoke(device, {
    source = 'cached-resident-webgpu-device'
  } = {}) {
    return runResidentWebGpuDeviceTextureReadbackSmokeCheck(device, {
      source,
      rendererBackend: rendererBackendName(),
      publishRecordFn: publishResidentWebGpuDeviceTextureReadbackSmoke,
      isUnavailableReasonFn: isNativeWebGpuTextureReadbackUnavailableReason,
      smokeFormat: SPH_NATIVE_WEBGPU_SURFACE_READBACK_SMOKE_FORMAT,
      timeoutMs: SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS,
      gpuTextureUsage: GPU_TEXTURE_USAGE,
      gpuBufferUsage: GPU_BUFFER_USAGE,
      gpuMapMode: GPU_MAP_MODE,
      nowMsFn: nowMs
    });
  }

  function clearCachedOpticalGpuDeviceResult({
    device = null,
    requestPromise = null
  } = {}) {
    if (requestPromise && opticalGpuDeviceResultPromise !== requestPromise) return false;
    if (device && opticalGpuDeviceResultDevice !== device) return false;
    opticalGpuDeviceResultPromise = null;
    opticalGpuDeviceResultDevice = null;
    return true;
  }

  function requestCachedOpticalGpuDevice(...args) {
    return requestCachedOpticalGpuDeviceRecord(interfaceOpticalRunnerCtx, ...args);
  }

  async function refreshOpticalGpuLookup(...args) {
    return refreshOpticalGpuLookupRecord(interfaceOpticalRunnerCtx, ...args);
  }

  function retireSphGpuParticleUpload(upload) {
    if (upload?.status !== 'webgpu-uploaded') return false;
    const device = webGpuBufferDevice(upload.stateBuffer)
      || webGpuBufferDevice(upload.thermoBuffer);
    return residentGpuArtifactRetirementBarrier.retire({
      device,
      cleanup: () => destroySphGpuParticleBuffers(upload)
    });
  }

  function retireMlsMpmGpuParticleUpload(upload) {
    if (upload?.status !== 'webgpu-uploaded') return false;
    const device = webGpuBufferDevice(upload.mechanicsBuffer);
    return residentGpuArtifactRetirementBarrier.retire({
      device,
      cleanup: () => destroyMlsMpmGpuParticleBuffers(upload)
    });
  }

  function retireSphThermalResponseGraphUpload(upload) {
    if (upload?.status !== 'webgpu-uploaded') return false;
    const device = webGpuBufferDevice(upload.responseRecordBuffer)
      || webGpuBufferDevice(upload.responseBuffer)
      || webGpuBufferDevice(upload.graphNodeBuffer)
      || webGpuBufferDevice(upload.graphSampleBuffer);
    return residentGpuArtifactRetirementBarrier.retire({
      device,
      cleanup: () => destroySphThermalResponseGraphBuffers(upload)
    });
  }

  function retireMlsMpmMechanicsMaterialPhaseUpload(upload) {
    if (upload?.status !== 'webgpu-uploaded') return false;
    const device = webGpuBufferDevice(upload.recordsBuffer || upload.materialPhaseBuffer);
    return residentGpuArtifactRetirementBarrier.retire({
      device,
      cleanup: () => destroyMlsMpmMechanicsMaterialPhaseUpload(upload)
    });
  }

  function clearSphGpuParticleUpload({ invalidatePending = true } = {}) {
    if (invalidatePending) {
      sphGpuParticleUploadRequestGate.invalidate();
      residentParticleUploadGeneration += 1;
      pendingSphGpuParticleUpload = null;
    }
    const retiredUpload = sphGpuParticleUpload;
    sphGpuParticleUpload = null;
    sphGpuParticleUploadSignature = null;
    scene.userData.sphGpuParticleUpload = null;
    retireSphGpuParticleUpload(retiredUpload);
  }

  function clearMlsMpmGpuParticleUpload({ invalidatePending = true } = {}) {
    if (invalidatePending) {
      mlsMpmGpuParticleUploadRequestGate.invalidate();
      residentParticleUploadGeneration += 1;
      pendingMlsMpmGpuParticleUpload = null;
    }
    const retiredUpload = mlsMpmGpuParticleUpload;
    mlsMpmGpuParticleUpload = null;
    mlsMpmGpuParticleUploadSignature = null;
    scene.userData.mlsMpmGpuParticleUpload = null;
    retireMlsMpmGpuParticleUpload(retiredUpload);
  }

  function clearSphThermalResponseGraphUpload({ invalidatePending = true } = {}) {
    if (invalidatePending) {
      sphThermalResponseGraphUploadRequestGate.invalidate();
      sphThermalResponseGraphUploadGeneration += 1;
      pendingSphThermalResponseGraphUpload = null;
    }
    const retiredUpload = sphThermalResponseGraphUpload;
    sphThermalResponseGraphUpload = null;
    sphThermalResponseGraphUploadSignature = null;
    scene.userData.sphThermalResponseGraphUpload = null;
    retireSphThermalResponseGraphUpload(retiredUpload);
  }

  function clearMlsMpmMechanicsMaterialPhaseUpload({ invalidatePending = true } = {}) {
    if (invalidatePending) {
      mlsMpmMechanicsMaterialPhaseUploadRequestGate.invalidate();
      mlsMpmMechanicsMaterialPhaseUploadGeneration += 1;
      pendingMlsMpmMechanicsMaterialPhaseUpload = null;
    }
    const retiredUpload = mlsMpmMechanicsMaterialPhaseUpload;
    mlsMpmMechanicsMaterialPhaseUpload = null;
    mlsMpmMechanicsMaterialPhaseUploadSignature = null;
    scene.userData.mlsMpmMechanicsMaterialPhaseUpload = null;
    retireMlsMpmMechanicsMaterialPhaseUpload(retiredUpload);
  }

  function sphReactionTableSignature(table = sphReactionTable) {
    return sphReactionTableSignatureHelper(table);
  }

  function pressureInterfaceForceSolverSignature(solver = sphResidentRenderState?.pressureInterfaceForceSolver) {
    if (!solver?.schema) return 'no-pressure-interface-force-solver';
    const rows = solver.forceRowValues instanceof Float32Array
      ? solver.forceRowValues
      : (solver.forceRows instanceof Float32Array ? solver.forceRows : null);
    return [
      solver.schema,
      solver.status ?? null,
      solver.forceCouplingStatus ?? null,
      solver.forceApplicationStatus ?? null,
      solver.forceRowCount ?? 0,
      solver.conservationStatus ?? null,
      solver.conservationResidualMagnitudeN ?? 0,
      rows ? Array.from(rows).join(',') : 'no-force-rows'
    ].join('|');
  }

  function pressureInterfaceForceRowsFromSolver(solver = null) {
    const rows = solver?.forceRowValues instanceof Float32Array
      ? solver.forceRowValues
      : (solver?.forceRows instanceof Float32Array ? solver.forceRows : null);
    if (!(rows instanceof Float32Array)) return null;
    const forceRowCount = Math.max(0, Math.round(Number(solver?.forceRowCount) || 0));
    const strideFloats = Math.max(1, Math.round(Number(solver?.forceRowStrideFloats) || 16));
    if (forceRowCount > 0 && rows.length < forceRowCount * strideFloats) return null;
    return rows;
  }

  function currentPressureInterfaceGridForceAdmission() {
    return sphResidentPressureInterfaceState?.pressureInterfaceGridForceAdmission
      ?? sphResidentRenderState?.pressureInterfaceGridForceAdmission
      ?? scene.userData.sphPressureInterfaceGridForceAdmission
      ?? mlsMpmResidentSteps?.pressureInterfaceSameFrameGridForceAdmission
      ?? null;
  }

  function pressureInterfaceGridForceUploadAdmission({
    pressureInterfaceForceSolver = null,
    pressureInterfaceGridForceAdmission = currentPressureInterfaceGridForceAdmission(),
    forceRowCount = 0,
    device = null
  } = {}) {
    const admission = pressureInterfaceGridForceAdmissionAllowsApplication({
      pressureInterfaceGridForceAdmission,
      pressureInterfaceForceSolver,
      forceRowCount,
      consumerDeviceId: webGpuDeviceId(device)
    });
    const solverApproved = pressureInterfaceForceSolverAllowsGridApplication(pressureInterfaceForceSolver);
    return {
      ...admission,
      schema: ULG_PRESSURE_INTERFACE_GRID_FORCE_CONSUMPTION_ADMISSION_SCHEMA,
      solverApproved,
      approved: admission.approved === true && solverApproved
    };
  }

  function admitPressureInterfaceForceSolverForGridUpload(...args) {
    return admitPressureInterfaceForceSolverForGridUploadRecord(interfaceOpticalRunnerCtx, ...args);
  }

  function blockedPressureInterfaceForceRowsUpload(...args) {
    return blockedPressureInterfaceForceRowsUploadRecord(interfaceOpticalRunnerCtx, ...args);
  }

  function pressureInterfaceForceRowsUploadApproved({
    pressureInterfaceForceSolver = null,
    pressureInterfaceGridForceAdmission = currentPressureInterfaceGridForceAdmission(),
    forceRowCount = 0,
    device = null
  } = {}) {
    return pressureInterfaceGridForceUploadAdmission({
      pressureInterfaceForceSolver,
      pressureInterfaceGridForceAdmission,
      forceRowCount,
      device
    }).approved === true;
  }

  function applyPressureInterfaceUploadFields(target, upload = pressureInterfaceForceRowsUpload) {
    if (!target) return target;
    Object.assign(target, pressureInterfaceForceRowsUploadFields(upload));
    return target;
  }

  function publishSphResidentMaterialInterfaceState(state) {
    if (
      sphResidentMaterialInterfaceState
      && sphResidentMaterialInterfaceState !== state
      && typeof sphResidentMaterialInterfaceState.destroyMaterialInterfaceFieldBuffers === 'function'
    ) {
      sphResidentMaterialInterfaceState.destroyMaterialInterfaceFieldBuffers({
        reason: 'resident-material-interface-state-replaced'
      });
    }
    sphResidentMaterialInterfaceState = state || null;
    scene.userData.sphResidentMaterialInterfaceState = sphResidentMaterialInterfaceState;
    return sphResidentMaterialInterfaceState;
  }

  function publishSurfaceMaterialRendererProxySummary(reason = 'surface-material-policy-refresh') {
    const surfaceMeshes = [...surfaces.values()]
      .map((surface) => surface?.mesh)
      .filter(Boolean);
    const proxyMeshes = surfaceMeshes.filter((mesh) => mesh.material?.userData?.surfaceMaterialRendererProxy);
    const summary = {
      schema: 'peercompute.ulg.sph-surface-material-renderer-proxy-summary.v0',
      status: proxyMeshes.length > 0
        ? 'surface-material-renderer-proxy-active'
        : 'surface-material-renderer-proxy-inactive',
      reason,
      materialRenderPolicy: scene.userData.sphSurfaceMaterialRenderPolicy || null,
      surfaceCount: surfaceMeshes.length,
      proxyCount: proxyMeshes.length,
      proxySurfaceKeys: proxyMeshes.map((mesh) => mesh.userData?.surfaceKey || mesh.userData?.renderKey || 'unknown'),
      proxyMaterials: proxyMeshes.map((mesh) => mesh.userData?.materialKey || mesh.userData?.renderKey || 'unknown'),
      updatedAtMs: nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false
    };
    scene.userData.sphSurfaceMaterialRendererProxySummary = summary;
    return summary;
  }

  function publishSphResidentPressureInterfaceState(...args) {
    return publishSphResidentPressureInterfaceStateRecord(interfaceOpticalRunnerCtx, ...args);
  }

  function promoteSchroederPressureInterfaceGasCellFieldImportFromResidentExecution(...args) {
    return promoteSchroederPressureInterfaceGasCellFieldImportFromResidentExecutionRecord(interfaceOpticalRunnerCtx, ...args);
  }

  function currentPressureInterfaceForceSolver() {
    return sphResidentPressureInterfaceState?.pressureInterfaceForceSolver
      ?? sphResidentRenderState?.pressureInterfaceForceSolver
      ?? null;
  }

  function currentPressureInterfaceForceRowsUpload(solver = currentPressureInterfaceForceSolver()) {
    if (!solver?.schema || !pressureInterfaceForceRowsUpload?.buffer) return null;
    const signature = pressureInterfaceForceSolverSignature(solver);
    if (pressureInterfaceForceRowsUploadSignature !== signature) return null;
    return pressureInterfaceForceRowsUpload;
  }

  function currentPressureInterfaceForceRowsBuffer(solver = currentPressureInterfaceForceSolver()) {
    return currentPressureInterfaceForceRowsUpload(solver)?.buffer ?? null;
  }

  function currentPressureInterfaceGasCellFieldImport() {
    return sphResidentPressureInterfaceState?.pressureInterfaceGasCellFieldImport
      ?? sphResidentRenderState?.pressureInterfaceGasCellFieldImport
      ?? scene.userData.sphPressureInterfaceGasCellFieldImport
      ?? null;
  }

  function pressureInterfaceGasCellFieldImportSignature(importDescriptor = currentPressureInterfaceGasCellFieldImport()) {
    return buildPressureInterfaceGasCellFieldImportSignature(importDescriptor, {
      expectedDevice: opticalGpuDeviceResultDevice,
      epochIdentityFields: SPH_SPATIAL_GAS_EPOCH_IDENTITY_FIELDS,
      inspectAuthorityFn: inspectExactSphSpatialGasPressureAuthorityImport,
      exactAuthoritySignatureIdFn: pressureInterfaceExactAuthoritySignatureId,
      retainedGasCellSourceFn: pressureInterfaceRetainedGasCellSource,
      epochIdentityFn: pressureInterfaceGasCellFieldImportEpochIdentity,
      generationIdFn: pressureInterfaceGasCellFieldImportGenerationId
    });
  }

  function residentProductMassSignature(
    residentProductMass = null,
    { publicationRevalidation = false } = {}
  ) {
    return residentProductMassSignatureHelper(residentProductMass, {
      publicationRevalidation,
      normalizeAuthorityForPublicationRevalidationFn:
        normalizeResidentProductMassAuthorityForPublicationRevalidation
    });
  }

  function borrowPressureInterfaceForceRowsForStage(...args) {
    return borrowPressureInterfaceForceRowsForStageRecord(interfaceOpticalRunnerCtx, ...args);
  }

  function destroyPressureInterfaceForceRowsUpload() {
    return destroyPressureInterfaceForceRowsUploadRecord(interfaceOpticalRunnerCtx);
  }

  function publishPressureInterfaceForceRowsUpload(upload = pressureInterfaceForceRowsUpload) {
    // A consumer lease may finish after a newer pressure solve has replaced
    // this upload.  Update the captured old object, but never resurrect its
    // fields as current scene authority.
    if (upload !== pressureInterfaceForceRowsUpload) return upload;
    scene.userData.sphPressureInterfaceForceRowsUpload = upload;
    applyPressureInterfaceUploadFields(sphResidentPressureInterfaceState, upload);
    if (!sphResidentRenderState) return;
    applyPressureInterfaceUploadFields(sphResidentRenderState, upload);
  }

  function destroyTemporaryPressureInterfaceForceRowsUpload(options = {}) {
    return destroyTemporaryPressureInterfaceForceRowsUploadRecord(options);
  }

  function uploadPressureInterfaceForceRowsBuffer(...args) {
    return uploadPressureInterfaceForceRowsBufferRecord(interfaceOpticalRunnerCtx, ...args);
  }

  async function refreshSphResidentMaterialInterfaceState(...args) {
    return refreshSphResidentMaterialInterfaceStateRecord(interfaceOpticalRunnerCtx, ...args);
  }

  async function refreshSphResidentPressureInterfaceState(...args) {
    return refreshSphResidentPressureInterfaceStateRecord(interfaceOpticalRunnerCtx, ...args);
  }

  function sphThermalResponseGraphSignature({
    thermalMaterialTable = sphThermalMaterialTable,
    thermalClosureGraphBuffers = sphThermalClosureGraphBuffers,
    thermalPhaseResponseTable = sphThermalPhaseResponseTable
  } = {}) {
    const graphBank = thermalClosureGraphBuffers?.graphBank;
    if (!thermalMaterialTable || !graphBank || !thermalPhaseResponseTable) return null;
    return [
      thermalMaterialTable.materialCount ?? 0,
      thermalMaterialTable.segmentCount ?? 0,
      thermalPhaseResponseTable.materialCount ?? 0,
      thermalPhaseResponseTable.responseCount ?? 0,
      graphBank.graphCount ?? 0,
      graphBank.nodeCount ?? 0,
      graphBank.sampleCount ?? 0,
      Array.from(thermalPhaseResponseTable.records || []).join(','),
      Array.from(thermalPhaseResponseTable.responses || []).join(','),
      Array.from(graphBank.nodeRows || []).join(','),
      Array.from(graphBank.sampleRows || []).join(',')
    ].join('|');
  }

  function mlsMpmMechanicsMaterialPhaseSignature({
    mechanicsMaterialTable = mlsMpmMechanicsMaterialTable
  } = {}) {
    if (!mechanicsMaterialTable?.schema || !mechanicsMaterialTable.records) return null;
    return [
      mechanicsMaterialTable.schema,
      mechanicsMaterialTable.phaseRecordCount ?? 0,
      mechanicsMaterialTable.records.byteLength ?? 0,
      Array.from(mechanicsMaterialTable.records || []).join(',')
    ].join('|');
  }

  function mlsMpmMechanicsPredictionSignatureFor({
    sphParticleState = sphGpuParticleState,
    mlsMpmParticleState = mlsMpmGpuParticleState,
    dt = 4e-4,
    gravityMPerS2 = [0, -9.80665, 0]
  } = {}) {
    const sphSignature = sphGpuParticleSignature(sphParticleState);
    const mlsSignature = mlsMpmGpuParticleSignature(mlsMpmParticleState);
    if (!sphSignature || !mlsSignature) return null;
    return [
      sphSignature,
      mlsSignature,
      dt,
      gravityMPerS2.join(','),
      dims.join(',')
    ].join('|');
  }

  function mlsMpmP2gGridProjectionSignatureFor({
    sphParticleState = sphGpuParticleState,
    mlsMpmParticleState = mlsMpmGpuParticleState,
    gridSpacingM = sphGpuParticleState?.smoothingLengthM ?? 0,
    internalPressureScale = normalizePhysicalLawGroups(currentPhysicalLawGroups).eos ? 1 : 0,
    ambientPressurePa = 0,
    ambientPressureEvidence = null
  } = {}) {
    const sphSignature = sphGpuParticleSignature(sphParticleState);
    const mlsSignature = mlsMpmGpuParticleSignature(mlsMpmParticleState);
    if (!sphSignature || !mlsSignature) return null;
    return [
      sphSignature,
      mlsSignature,
      gridSpacingM,
      internalPressureScale,
      ambientPressurePa,
      mlsMpmAmbientPressureEvidenceSignature(ambientPressureEvidence),
      dims.join(',')
    ].join('|');
  }

  function mlsMpmGridUpdateSignatureFor({
    p2gGridProjection = mlsMpmP2gGridProjection,
    dt = mlsMpmGpuParticleState?.mechanicsDtS ?? p2gGridProjection?.dt ?? 0,
    gravityMPerS2 = mlsMpmGpuParticleState?.gravityMPerS2 ?? [0, -9.80665, 0],
    cflFactor = mlsMpmGpuParticleState?.gridCflFactor || 0.6,
    pressureInterfaceForceSolver = null
  } = {}) {
    if (!p2gGridProjection?.schema) return null;
    return [
      p2gGridProjection.signature ?? [
        p2gGridProjection.schema,
        p2gGridProjection.backend,
        p2gGridProjection.gridNodeCount,
        p2gGridProjection.gridSpacingM,
        p2gGridProjection.dt ?? 0
      ].join(':'),
      dt,
      gravityMPerS2.join(','),
      cflFactor,
      pressureInterfaceForceSolverSignature(pressureInterfaceForceSolver),
      dims.join(',')
    ].join('|');
  }

  function mlsMpmG2pReconstructionSignatureFor({
    sphParticleState = sphGpuParticleState,
    mlsMpmParticleState = mlsMpmGpuParticleState,
    gridUpdate = mlsMpmGridUpdate,
    dt = gridUpdate?.dt ?? mlsMpmParticleState?.mechanicsDtS ?? 0
  } = {}) {
    const sphSignature = sphGpuParticleSignature(sphParticleState);
    const mlsSignature = mlsMpmGpuParticleSignature(mlsMpmParticleState);
    if (!sphSignature || !mlsSignature || !gridUpdate?.schema) return null;
    return [
      sphSignature,
      mlsSignature,
      gridUpdate.signature ?? `${gridUpdate.schema}|${gridUpdate.backend}|${gridUpdate.gridNodeCount}|${gridUpdate.dt ?? 0}`,
      dt,
      dims.join(',')
    ].join('|');
  }

  function mlsMpmResidentStepSignatureFor(options = {}) {
    const sphParticleState = options.sphParticleState ?? sphGpuParticleState;
    const mlsMpmParticleState = options.mlsMpmParticleState ?? mlsMpmGpuParticleState;
    const physicalLawGroups = options.physicalLawGroups ?? currentPhysicalLawGroups;
    return buildMlsMpmResidentStepSignature({
      ...options,
      sphParticleState,
      mlsMpmParticleState,
      readbackMode: options.readbackMode ?? SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
      pressureInterfaceGasCellFieldImport:
        Object.prototype.hasOwnProperty.call(options, 'pressureInterfaceGasCellFieldImport')
          ? options.pressureInterfaceGasCellFieldImport
          : currentPressureInterfaceGasCellFieldImport(),
      wallTemperaturesK: options.wallTemperaturesK ?? currentWallTemperaturesK,
      wallReservoirAuthority: options.wallReservoirAuthority ?? currentWallReservoirAuthority,
      ambientTemperatureK: options.ambientTemperatureK ?? currentAmbientTemperatureK,
      thermalEnvironmentAuthority:
        options.thermalEnvironmentAuthority ?? currentThermalEnvironmentAuthority,
      physicalLawGroups,
      internalPressureScale:
        options.internalPressureScale ?? (normalizePhysicalLawGroups(physicalLawGroups).eos ? 1 : 0),
      dims,
      helpers: {
        normalizeResidentReadbackMode,
        ambientPressureEvidenceSignature: mlsMpmAmbientPressureEvidenceSignature,
        physicalLawGroupsSignature,
        reactionTableSignature: sphReactionTableSignature,
        pressureInterfaceForceSolverSignature,
        pressureInterfaceGasCellFieldImportSignature,
        residentProductMassSignature
      }
    });
  }

  function mlsMpmResidentStepsSignatureFor(options = {}) {
    const stepSignature = mlsMpmResidentStepSignatureFor(options);
    return buildMlsMpmResidentStepsSignature({
      ...options,
      stepSignature
    });
  }

  function residentContinuationBuffersFromExecution(execution = null) {
    return residentContinuationBuffersFromExecutionHelper(execution, {
      schroederPhaseVolumeAssignmentOverlayFeedback
    });
  }

  function residentProductMassHandlesFromExecution(execution = null) {
    const finalStep = execution?.finalStep || execution || null;
    // Preserve only canonical continuation views. Retained, input, and emitted
    // handles are historical generations even when their physical arena
    // buffer aliases the continuation and must be released during replacement.
    return [...new Set([
      execution?.nextResidentProductMass,
      execution?.nextParticleUploads?.residentProductMass,
      finalStep?.nextParticleUploads?.residentProductMass,
      finalStep?.residentProductMass
    ].filter(Boolean))];
  }

  function destroyCapturedMlsMpmResidentExecutionArtifacts(...args) {
    return destroyCapturedMlsMpmResidentExecutionArtifactsRecord(workerOffscreenContinuationCtx, ...args);
  }

  function clearMlsMpmResidentExecutionArtifacts(...args) {
    return clearMlsMpmResidentExecutionArtifactsRecord(workerOffscreenContinuationCtx, ...args);
  }

  function residentExecutionMatchesDevice(execution, device) {
    if (!execution || !device) return false;
    const finalStep = execution.finalStep || execution;
    const uploads = execution.nextParticleUploads || finalStep.nextParticleUploads || null;
    if (
      !sphGpuParticleUploadMatchesDevice(uploads?.sphParticleUpload, device)
      || !mlsMpmGpuParticleUploadMatchesDevice(uploads?.mlsMpmParticleUpload, device)
    ) return false;
    const residentProductMass = uploads?.residentProductMass
      || execution.nextResidentProductMass
      || finalStep.residentProductMass
      || null;
    if (!residentProductMass?.productEventBuffer) return true;
    return residentProductMassMatchesDevice(residentProductMass, device)
      && residentProductMassDevice(residentProductMass) === device;
  }

  function advanceMlsMpmResidentExecutionGeneration(...args) {
    return advanceMlsMpmResidentExecutionGenerationRecord(workerOffscreenContinuationCtx, ...args);
  }

  function residentExecutionGenerationIsStale(startGeneration) {
    return !running || startGeneration !== mlsMpmResidentExecutionGeneration;
  }

  function markResidentExecutionStale(execution, startGeneration, reason = 'resident-execution-generation-stale') {
    return markMlsMpmResidentExecutionStale(execution, {
      startGeneration,
      currentGeneration: mlsMpmResidentExecutionGeneration,
      reason
    });
  }

  function sphNativeWebGpuSurfaceValidationPending(renderBridge) {
    return Boolean(
      renderBridge?.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
      && (renderBridge.pixelValidationPending || renderBridge.offscreenValidationPending)
    );
  }

  function installSphNativeWebGpuSurfaceResourceOwner(renderBridge, {
    surfaceDraw = null,
    surfaceDrawExecution = surfaceDraw?.surfaceDraw ?? null,
    surfaceVerticesExecution = surfaceDraw?.surfaceVertices ?? null,
    translation = surfaceDraw?.extensionSurfaceTranslation ?? null,
    extensionSurfaceResult = surfaceDraw?.extensionSurfaceResult ?? null,
    resourceOwner = null
  } = {}) {
    if (
      renderBridge?.rendererBridge !== SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
      || !surfaceDrawExecution
    ) {
      return null;
    }
    const owner = resourceOwner || createNativeSurfaceResourceOwner({
        generation: nextNativeSurfaceResourceGeneration(),
        surfaceDraw,
        surfaceDrawExecution,
        surfaceVerticesExecution,
        translation,
        extensionSurfaceResult
      });
    installNativeSurfaceResourceOwner(renderBridge, owner);
    prepareSphNativeWebGpuSurfaceForegroundValidationGeneration(
      renderBridge,
      owner.generation,
      { reason: 'native-surface-resource-owner-installed' }
    );
    surfaceDraw.nativeSurfaceResourceGeneration = owner.generation;
    surfaceDraw.renderBridgeNativeSurfaceResourceGeneration = owner.generation;
    renderBridge.nativeSurfaceActiveGenerationRetained = false;
    renderBridge.nativeSurfaceActiveGenerationRetentionReason = null;
    return owner;
  }

  function sphNativeWebGpuSurfaceReleaseAction(renderBridge, surfaceDrawExecution = null) {
    return resolveNativeSurfaceResourceReleaseAction({
      drawState: renderBridge?.drawState ?? null,
      surfaceDrawExecution,
      validationPending: sphNativeWebGpuSurfaceValidationPending(renderBridge)
    });
  }

  function sphNativeWebGpuSurfaceResourceReleaseBlocked(renderBridge) {
    if (renderBridge?.nativeSurfaceForceDisposing) return false;
    return sphNativeWebGpuSurfaceReleaseAction(renderBridge).defer;
  }

  function publishSphNativeWebGpuSurfaceDeferredResourceRelease(renderBridge, options = {}) {
    return publishSphNativeWebGpuSurfaceDeferredResourceReleaseRecord(renderBridge, {
      ...options,
      activeRenderBridge: sphResidentSurfaceDrawRenderBridge,
      sceneUserData: scene.userData,
      rendererBackend: scene.userData.sphRendererBackend ?? rendererBackendName(),
      surfaceDraw: sphResidentSurfaceDraw,
      renderState: sphResidentRenderState,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      nowMsFn: nowMs
    });
  }

  function deferSphNativeWebGpuSurfaceResourceRelease(renderBridge, releaseRequest) {
    if (!sphNativeWebGpuSurfaceResourceReleaseBlocked(renderBridge)) return false;
    const queue = Array.isArray(renderBridge.nativeSurfaceDeferredResourceReleases)
      ? renderBridge.nativeSurfaceDeferredResourceReleases
      : [];
    queue.push({
      ...releaseRequest,
      requestedAtMs: nowMs()
    });
    renderBridge.nativeSurfaceDeferredResourceReleases = queue;
    renderBridge.nativeSurfaceDeferredResourceReleaseSerial =
      Math.max(0, Math.round(Number(renderBridge.nativeSurfaceDeferredResourceReleaseSerial) || 0)) + 1;
    publishSphNativeWebGpuSurfaceDeferredResourceRelease(renderBridge, {
      status: 'native-webgpu-surface-resource-release-deferred-liveness-pending',
      reason: releaseRequest?.status ?? null
    });
    return true;
  }

  function flushSphNativeWebGpuSurfaceDeferredResourceReleases(renderBridge, {
    reason = 'native-webgpu-surface-validation-settled'
  } = {}) {
    return flushSphNativeWebGpuSurfaceDeferredResourceReleasesRecord(renderBridge, {
      reason,
      isReleaseBlockedFn: sphNativeWebGpuSurfaceResourceReleaseBlocked,
      publishDeferredReleaseFn: publishSphNativeWebGpuSurfaceDeferredResourceRelease,
      releaseResourcesFn: releaseSphResidentSurfaceDrawResources,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
    });
  }

  function forceDrainSphNativeWebGpuSurfaceDeferredResourceReleases(renderBridge, reason) {
    return forceDrainSphNativeWebGpuSurfaceDeferredResourceReleasesRecord(renderBridge, reason, {
      publishDeferredReleaseFn: publishSphNativeWebGpuSurfaceDeferredResourceRelease,
      releaseResourcesFn: releaseSphResidentSurfaceDrawResources,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
    });
  }

  function releaseSphResidentSurfaceDrawResources(options = {}) {
    return releaseSphResidentSurfaceDrawResourcesRecord({
      ...options,
      forceDrainFn: forceDrainSphNativeWebGpuSurfaceDeferredResourceReleases,
      isReleaseBlockedFn: sphNativeWebGpuSurfaceResourceReleaseBlocked,
      deferReleaseFn: deferSphNativeWebGpuSurfaceResourceRelease,
      releasedResourceObjects: releasedSphResidentSurfaceResourceObjects,
      markProgressFn: markSphResidentRenderProgress,
      destroyExtensionTranslationOnceFn: destroyExtensionSurfaceTranslationOnce,
      releaseExtensionResultOnceFn: releaseExtensionSurfaceResultOnce,
      additionalTranslationBridge: sphResidentAdditionalNativeSurfaceTranslationBridge,
      releaseAdditionalTranslationsFn: releaseAdditionalNativeSurfaceTranslations,
      scene,
      clearOverlayCanvasFn: clearSphResidentSurfaceDrawOverlayCanvas,
      destroyRefractionTargetSetFn: destroySphResidentSurfaceRefractionTargetSet,
      clearRefractionTargetBindingsFn: clearSphResidentSurfaceRefractionTargetBindings,
      activeRenderBridge: sphResidentSurfaceDrawRenderBridge,
      cherenkovDevice: sphNativeCherenkovVolumetricRendererDevice,
      disposeCherenkovRendererFn: disposeSphNativeCherenkovVolumetricRenderer
    });
  }

  function retireSphNativeWebGpuSurfaceResourceOwner(renderBridge, owner, status) {
    if (!owner) return;
    const release = () => releaseSphResidentSurfaceDrawResources({
      resourceOwner: owner,
      renderBridge: null,
      clearOverlay: false,
      status,
      deferNativeValidationRelease: false
    });
    if (deferSphNativeWebGpuSurfaceResourceRelease(renderBridge, { release, status })) return;
    release();
  }

  function releasePreviousSphResidentSurfaceDrawResources(previousSurfaceDraw, previousRenderBridge) {
    return releasePreviousSphResidentSurfaceDrawResourcesRecord(
      previousSurfaceDraw,
      previousRenderBridge,
      {
        activeSurfaceDraw: sphResidentSurfaceDraw,
        activeRenderBridge: sphResidentSurfaceDrawRenderBridge,
        retireResourceOwnerFn: retireSphNativeWebGpuSurfaceResourceOwner,
        publishDeferredReleaseFn: publishSphNativeWebGpuSurfaceDeferredResourceRelease,
        releaseResourcesFn: releaseSphResidentSurfaceDrawResources,
        nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
      }
    );
  }

  function hasVisibleResidentSurfaceDrawBridge(renderBridge = sphResidentSurfaceDrawRenderBridge) {
    return Boolean(
      renderBridge?.drawState
      || renderBridge?.renderRowDrawState
      || renderBridge?.threeSurfaceGroup
      || renderBridge?.threeMeshCount > 0
    );
  }

  function schroederRenderProxyNativeExecutorDrawInstanceCount(executor) {
    return Array.isArray(executor?.drawCommands)
      ? executor.drawCommands.reduce(
        (sum, command) => sum + Math.max(0, Math.round(Number(command?.drawInstanceCount) || 0)),
        0
      )
      : 0;
  }

  function schroederRenderProxyNativeExecutorSignature({
    drawSource = null,
    backendSelection = null,
    localResolver = null,
    bridge = null,
    residentExecutionGeneration =
      mlsMpmResidentExecutionGeneration,
    residentStepsSignature = mlsMpmResidentStepsSignature,
    residentStepSignature = mlsMpmResidentStepSignature
  } = {}) {
    return schroederRenderProxyNativeExecutorSignatureHelper({
      drawSource,
      backendSelection,
      localResolver,
      bridge,
      residentExecutionGeneration,
      residentStepsSignature,
      residentStepSignature
    });
  }

  function retainSchroederRenderProxyRetainedBufferOwner(...args) {
    return retainSchroederRenderProxyRetainedBufferOwnerRecord(candidateCommitSchedulerCtx, ...args);
  }

  function publishSchroederRenderProxyNativeExecutorBridgeDiagnostics(
    bridge,
    {
      localResolver = bridge?.schroederRenderProxyLocalRetainedBufferResolver || null,
      backendSelection = bridge?.schroederRenderProxyBackendSelection || null,
      executor = bridge?.schroederRenderProxyNativeExecutor || null
    } = {}
  ) {
    if (!bridge) return;
    bridge.schroederRenderProxyLocalResolverStatus = localResolver?.status ?? null;
    bridge.schroederRenderProxyLocalResolverRetainedBufferRefCount =
      localResolver?.retainedBufferRefCount ?? 0;
    bridge.schroederRenderProxyBackendSelection = backendSelection || null;
    bridge.schroederRenderProxyBackendSelectionStatus = backendSelection?.status ?? null;
    bridge.schroederRenderProxyBackendSelectionReady = Boolean(backendSelection?.ready);
    bridge.schroederRenderProxyNativeExecutorStatus = executor?.status ?? null;
    bridge.schroederRenderProxyNativeExecutorReady = Boolean(executor?.ready);
    bridge.schroederRenderProxyNativeExecutorDrawCommandCount = Array.isArray(executor?.drawCommands)
      ? executor.drawCommands.length
      : 0;
    bridge.schroederRenderProxyNativeExecutorDrawInstanceCount =
      schroederRenderProxyNativeExecutorDrawInstanceCount(executor);
  }

  function refreshSchroederRenderProxyNativeExecutorForBridge(...args) {
    return refreshSchroederRenderProxyNativeExecutorForBridgeRecord(candidateCommitSchedulerCtx, ...args);
  }

  function retainedPreviousSurfaceDrawOverlay(surfaceDraw, renderBridge, reason) {
    if (!surfaceDraw || !hasVisibleResidentSurfaceDrawBridge(renderBridge)) return surfaceDraw;
    return {
      ...surfaceDraw,
      visibleRendererBridge: renderBridge.rendererBridge || 'webgpu-storage-indirect-overlay',
      visibleRenderSource: 'retained-previous-resident-surface-draw-buffers',
      renderBridgeSchema: renderBridge.schema ?? surfaceDraw.renderBridgeSchema ?? null,
      renderBridgeStatus: 'retained-previous-webgpu-storage-indirect-overlay',
      renderBridgeReason: reason || surfaceDraw.reason || renderBridge.reason || null,
      renderBridgeFrameCount: renderBridge.frameCount ?? 0,
      renderBridgeLastRenderStatus: renderBridge.lastRenderStatus ?? null,
      renderBridgeDrawOrderingPolicy: renderBridge.drawOrderingPolicy ?? null,
      renderBridgeDrawOrderCount: renderBridge.drawOrderCount ?? 0,
      renderBridgeDrawOrderSurfaceIndices: [...(renderBridge.drawOrderSurfaceIndices || [])],
      renderBridgeDrawOrderIndirectOffsets: [...(renderBridge.drawOrderIndirectOffsets || [])],
      renderBridgeDepthPolicy: renderBridge.depthPolicy ?? null,
      renderBridgeDepthAttachmentFormat: renderBridge.depthAttachmentFormat ?? null,
      renderBridgeDepthAttachmentReady: Boolean(renderBridge.depthAttachmentReady),
      renderBridgeTransparencyCompositeMode: renderBridge.lastTransparentCompositeMode
        || renderBridge.transparencyCompositeMode
        || null,
      renderBridgeOitAccumFormat: renderBridge.oitAccumFormat ?? null,
      renderBridgeOitRevealFormat: renderBridge.oitRevealFormat ?? null,
      renderBridgeOitTargetsReady: Boolean(renderBridge.oitTargetsReady),
      renderBridgeLastOpaqueDrawCount: renderBridge.lastOpaqueDrawCount ?? 0,
      renderBridgeLastTransparentDrawCount: renderBridge.lastTransparentDrawCount ?? 0,
      renderBridgeOpticalRenderSource: renderBridge.opticalRenderSource ?? null,
      renderBridgeOpticalRecordCount: renderBridge.opticalRecordCount ?? 0,
      renderBridgeOpticalRecordStrideFloats: renderBridge.opticalRecordStrideFloats ?? 0,
      renderBridgeOpticalSpectralSampleCount: renderBridge.opticalSpectralSampleCount ?? 0,
      renderBridgeOpticalSpectralSampleStrideFloats: renderBridge.opticalSpectralSampleStrideFloats ?? 0,
      renderBridgeTemporalSwapPolicy: SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY,
      renderBridgeRetainedPreviousOverlay: true
    };
  }

  function markSphResidentSurfaceDrawOverlayRetained(reason) {
    if (hasVisibleResidentSurfaceDrawBridge(sphResidentSurfaceDrawRenderBridge)) {
      sphResidentSurfaceDrawRenderBridge.temporalSwapPolicy = SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY;
      sphResidentSurfaceDrawRenderBridge.retainedPreviousOverlay = true;
      sphResidentSurfaceDrawRenderBridge.retentionReason = reason;
      scene.userData.sphResidentSurfaceDrawRenderBridge = sphResidentSurfaceDrawRenderBridge;
    }
    if (sphResidentSurfaceDraw) {
      sphResidentSurfaceDraw = retainedPreviousSurfaceDrawOverlay(
        sphResidentSurfaceDraw,
        sphResidentSurfaceDrawRenderBridge,
        reason
      );
      scene.userData.sphResidentSurfaceDraw = sphResidentSurfaceDraw;
    }
  }

  function clearSphResidentSurfaceDrawArtifacts({ clearOverlay = true, removeCanvas = false } = {}) {
    sphNativeSurfaceCandidateValidationScheduler?.invalidate?.(
      'resident surface artifacts cleared before candidate publication'
    );
    for (const targets of [...sphNativeSurfaceCandidatePresentationStagingTargetSet]) {
      releaseStagedSphNativeSurfaceCandidatePresentationTargets(
        targets,
        'resident-surface-artifacts-cleared-before-candidate-presentation'
      );
    }
    clearSphNativeSurfaceCandidateCompletionHandoffs();
    cancelSphNativeWebGpuSurfaceConsumerFrame();
    sphResidentSurfaceDrawRenderBridge?.schroederRenderProxyNativeExecutor?.destroy?.();
    const forceNativeRelease = Boolean(
      nativeSurfaceBridgeFailureReason(sphResidentSurfaceDrawRenderBridge)
    );
    releaseSphResidentSurfaceDrawResources({
      surfaceDraw: sphResidentSurfaceDraw,
      renderBridge: sphResidentSurfaceDrawRenderBridge,
      clearOverlay,
      removeCanvas,
      status: clearOverlay ? 'surface-draw-overlay-cleared' : 'surface-draw-overlay-resources-released',
      forceNativeRelease
    });
    sphResidentSurfaceDraw = null;
    scene.userData.sphResidentSurfaceDraw = null;
    sphResidentSurfaceDrawRenderBridge = null;
    scene.userData.sphResidentSurfaceDrawRenderBridge = null;
  }

  function resetResidentStateForParticleReset({
    reason = 'particle-reset',
    clearOverlay = true
  } = {}) {
    if (workerSchroederLaneState) {
      // Particle contents are not part of the clone-safe lane configuration
      // signature. A scene reset must therefore abandon the retained worker
      // lane explicitly; otherwise an equal-sized reset can continue from the
      // pre-reset GPU buffers instead of seeding the new particle state.
      workerSchroederLaneState.poisoned = true;
    }
    advanceMlsMpmResidentExecutionGeneration(reason);
    cancelQueuedSphResidentRenderRefresh(
      `resident render refresh queue invalidated by ${reason}`
    );
    clearMlsMpmResidentExecutionArtifacts();
    clearSphGpuParticleUpload();
    clearMlsMpmGpuParticleUpload();
    clearSphResidentSurfaceDrawArtifacts({ clearOverlay });
    publishSphResidentMaterialInterfaceState(null);
    publishSphResidentPressureInterfaceState(null);
    destroyPressureInterfaceForceRowsUpload();
    sphResidentRenderState = null;
    scene.userData.sphResidentRenderState = null;
    scene.userData.mlsMpmResidentSchroederAdoptedParticleStoragePublication = null;
    scene.userData.sphSchroederAdoptedParticleStorage = null;
    scene.userData.sphResidentReset = {
      schema: 'peercompute.ulg.sph-resident-reset.v0',
      status: 'resident-state-reset',
      reason,
      clearOverlay: Boolean(clearOverlay),
      updatedAtMs: nowMs(),
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
    return scene.userData.sphResidentReset;
  }

  function clearSphResidentSurfaceDrawOverlayCanvas(
    bridge = sphResidentSurfaceDrawRenderBridge,
    {
      producerClaims = [],
      finalConsumerOwner = null
    } = {}
  ) {
    try {
      if (!bridge?.device || !bridge?.context) return null;
      resizeSphResidentSurfaceDrawOverlayCanvas(bridge);
      const encoder = bridge.device.createCommandEncoder({ label: 'ulg-sph-resident-surface-draw-overlay-clear' });
      const pass = encoder.beginRenderPass({
        colorAttachments: [{
          view: bridge.context.getCurrentTexture().createView(),
          clearValue: { r: 0, g: 0, b: 0, a: 0 },
          loadOp: 'clear',
          storeOp: 'store'
        }]
      });
      pass.end();
      return submitSchroederSceneTerminalCleanupBoundary({
        device: bridge.device,
        commandBuffers: [encoder.finish()],
        finalConsumerOwner,
        producerClaims
      });
    } catch {
      // Clearing the optional overlay is best-effort; the WebGL fallback remains authoritative.
      return null;
    }
  }

  function ensureSphResidentSurfaceDrawOverlayCanvas() {
    const existing = sphResidentSurfaceDrawRenderBridge?.canvas;
    if (existing) return existing;
    if (typeof container.ownerDocument?.createElement !== 'function') return null;
    const canvas = container.ownerDocument.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '2';
    canvas.style.background = 'transparent';
    container.appendChild(canvas);
    return canvas;
  }

  function resizeSphResidentSurfaceDrawOverlayCanvas(bridge = sphResidentSurfaceDrawRenderBridge) {
    const canvas = bridge?.canvas;
    if (!canvas) return;
    const ownerWindow = canvas.ownerDocument?.defaultView || container.ownerDocument?.defaultView || globalThis;
    const rect = canvas.getBoundingClientRect?.();
    const rectWidth = Number(rect?.width);
    const rectHeight = Number(rect?.height);
    const clientWidth = Number(canvas.clientWidth);
    const clientHeight = Number(canvas.clientHeight);
    const w = Math.max(1, Math.floor(
      (Number.isFinite(rectWidth) && rectWidth > 0 ? rectWidth : 0)
      || (Number.isFinite(clientWidth) && clientWidth > 0 ? clientWidth : 0)
      || container.clientWidth
      || width
      || canvas.width
      || 1
    ));
    const h = Math.max(1, Math.floor(
      (Number.isFinite(rectHeight) && rectHeight > 0 ? rectHeight : 0)
      || (Number.isFinite(clientHeight) && clientHeight > 0 ? clientHeight : 0)
      || container.clientHeight
      || height
      || canvas.height
      || 1
    ));
    const pixelRatio = resolveSphScenePixelRatio(ownerWindow.devicePixelRatio ?? globalThis.devicePixelRatio);
    const pixelWidth = Math.max(1, Math.floor(w * pixelRatio));
    const pixelHeight = Math.max(1, Math.floor(h * pixelRatio));
    const nativeMainCanvas = Boolean(
      bridge.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
      && canvas === renderer.domElement
    );
    if (!nativeMainCanvas) {
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    }
    bridge.lastCanvasCssWidth = w;
    bridge.lastCanvasCssHeight = h;
    bridge.lastCanvasResizePixelRatio = pixelRatio;
  }

  function describeSphNativeWebGpuDeviceLost(info) {
    if (!info) return 'native WebGPU device lost';
    if (typeof info === 'string') return info;
    const reason = info.reason ? `reason=${info.reason}` : null;
    const message = info.message ? `message=${info.message}` : null;
    return [reason, message].filter(Boolean).join(' ') || 'native WebGPU device lost';
  }

  function watchSphWebGpuDeviceLoss(...args) {
    return watchSphWebGpuDeviceLossRecord(candidateCommitSchedulerCtx, ...args);
  }

  function watchSphNativeWebGpuSurfaceConsumerDevice(consumer) {
    const device = consumer?.device || consumer?.gpuDevice || null;
    if (!consumer || !device?.lost?.then) return consumer;
    if (nativeWebGpuKnownLostDeviceSet?.has(device)) {
      consumer.deviceLost = true;
      consumer.deviceLostReason = consumer.deviceLostReason
        || 'native WebGPU device is already known lost';
      consumer.updatedAtMs = nowMs();
      return consumer;
    }
    watchSphWebGpuDeviceLoss(device);
    return consumer;
  }

  function admitSphSceneWebGpuDeviceResult(result) {
    const device = result?.device || null;
    if (!device) return result || null;
    watchSphWebGpuDeviceLoss(device);
    if (!nativeWebGpuKnownLostDeviceSet?.has(device)) return result;
    return {
      ...result,
      status: 'webgpu-known-lost-device-blocked',
      reason: 'native WebGPU device is already known lost',
      device: null,
      knownLostDeviceBlocked: true
    };
  }

  function ensureSphNativeWebGpuSurfaceConsumer({ device } = {}) {
    return ensureSphNativeWebGpuSurfaceConsumerRecord({
      device,
      renderer,
      sceneUserData: scene.userData,
      container,
      navigatorRef,
      width,
      height,
      knownLostDeviceSet: nativeWebGpuKnownLostDeviceSet,
      watchConsumerDeviceFn: watchSphNativeWebGpuSurfaceConsumerDevice,
      resolvePixelRatioFn: resolveSphScenePixelRatio,
      nativeCanvasUsage: SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE,
      nowMsFn: nowMs
    });
  }

  function configureSphNativeWebGpuSurfaceConsumerForCurrentCanvas(bridge, {
    reason = 'native-webgpu-surface-consumer-draw'
  } = {}) {
    return configureSphNativeWebGpuSurfaceConsumerCanvas(bridge, {
      reason,
      nativeConsumer: renderer.userData?.sphNativeWebGpuSurfaceConsumer || null,
      sceneUserData: scene.userData,
      provisionalReceipt: sphNativeSurfaceProvisionalResourceReceipt(bridge),
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      nativeCanvasUsage: SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE,
      nowMsFn: nowMs
    });
  }

  function retireSphResidentSurfaceRefractionTargetSet(bridge, targetSet, reason) {
    return retireSphResidentSurfaceRefractionTargetSetHelper(bridge, targetSet, reason, {
      deferReleaseFn: deferSphNativeWebGpuSurfaceResourceRelease
    });
  }

  function detachSphResidentSurfaceRefractionTargetSet(bridge, reason) {
    return detachSphResidentSurfaceRefractionTargetSetHelper(bridge, reason, {
      deferReleaseFn: deferSphNativeWebGpuSurfaceResourceRelease
    });
  }

  function ensureSphResidentSurfaceRefractionTargetSet(bridge, width, height) {
    return ensureSphResidentSurfaceRefractionTargetSetHelper(bridge, width, height, {
      resourceReleaseBlocked: sphNativeWebGpuSurfaceResourceReleaseBlocked(bridge),
      provisionalReceipt: sphNativeSurfaceProvisionalResourceReceipt(bridge),
      deferReleaseFn: deferSphNativeWebGpuSurfaceResourceRelease,
      refractionBackfaceDepthFormat: SPH_RESIDENT_SURFACE_REFRACTION_BACKFACE_DEPTH_FORMAT,
      depthFormat: SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
      gpuTextureUsage: GPU_TEXTURE_USAGE
    });
  }

  function releaseSphResidentSurfaceRefractionTargetsWhenOpaque(bridge, width, height) {
    return releaseSphResidentSurfaceRefractionTargetsWhenOpaqueHelper(bridge, width, height, {
      resourceReleaseBlocked: sphNativeWebGpuSurfaceResourceReleaseBlocked(bridge),
      provisionalReceipt: sphNativeSurfaceProvisionalResourceReceipt(bridge),
      deferReleaseFn: deferSphNativeWebGpuSurfaceResourceRelease,
      refractionBackfaceDepthFormat: SPH_RESIDENT_SURFACE_REFRACTION_BACKFACE_DEPTH_FORMAT
    });
  }

  function ensureSphResidentSurfaceRefractionCopy(bridge, width, height) {
    return ensureSphResidentSurfaceRefractionTargetSet(bridge, width, height)?.copyTexture || null;
  }

  function ensureSphResidentSurfaceRefractionBackfaceDepth(bridge, width, height) {
    return ensureSphResidentSurfaceRefractionTargetSet(bridge, width, height)?.backfaceView || null;
  }

  function ensureSphNativeSurfaceBackgroundRenderer(bridge) {
    return ensureSphNativeSurfaceBackgroundRendererPipeline(bridge, {
      provisionalReceipt: sphNativeSurfaceProvisionalResourceReceipt(bridge),
      depthFormat: SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
      gpuBufferUsage: GPU_BUFFER_USAGE
    });
  }

  function retireSphNativeSurfaceBackgroundTexture(bridge, texture, reason) {
    if (!texture || texture === bridge?.backgroundImageTexture) return false;
    const release = () => {
      try { texture.destroy?.(); } catch { /* device teardown */ }
    };
    if (deferSphNativeWebGpuSurfaceResourceRelease(bridge, {
      status: reason || 'native-background-texture-retired',
      requiresLivenessBoundary: true,
      release
    })) {
      return true;
    }
    release();
    return false;
  }

  function uploadSphNativeSurfaceBackgroundImage(bridge, image, url) {
    if (!bridge?.device || !image || sceneBackgroundImageUrl !== url) return false;
    let texture = null;
    try {
      const renderer = ensureSphNativeSurfaceBackgroundRenderer(bridge);
      if (!renderer) return false;
      const sourceWidth = Math.max(1, Number(image.naturalWidth || image.width) || 1);
      const sourceHeight = Math.max(1, Number(image.naturalHeight || image.height) || 1);
      const maxDeviceDimension = Math.max(
        1,
        Math.floor(Number(bridge.device.limits?.maxTextureDimension2D) || 2048)
      );
      const maxUploadDimension = Math.min(2048, maxDeviceDimension);
      const resizeScale = Math.min(1, maxUploadDimension / Math.max(sourceWidth, sourceHeight));
      const width = Math.max(1, Math.round(sourceWidth * resizeScale));
      const height = Math.max(1, Math.round(sourceHeight * resizeScale));
      const uploadCanvas = document.createElement('canvas');
      uploadCanvas.width = width;
      uploadCanvas.height = height;
      const context2d = uploadCanvas.getContext('2d');
      if (!context2d) return false;
      context2d.drawImage(image, 0, 0, width, height);
      const imagePixels = context2d.getImageData(0, 0, width, height).data;
      const sourceBytesPerRow = width * 4;
      const uploadBytesPerRow = Math.ceil(sourceBytesPerRow / 256) * 256;
      let uploadPixels = imagePixels;
      if (uploadBytesPerRow !== sourceBytesPerRow) {
        uploadPixels = new Uint8Array(uploadBytesPerRow * height);
        for (let row = 0; row < height; row += 1) {
          uploadPixels.set(
            imagePixels.subarray(row * sourceBytesPerRow, (row + 1) * sourceBytesPerRow),
            row * uploadBytesPerRow
          );
        }
      }
      texture = bridge.device.createTexture({
        label: 'ulg-sph-native-surface-background-image',
        size: [width, height, 1],
        format: 'rgba8unorm',
        usage: GPU_TEXTURE_USAGE.TEXTURE_BINDING | GPU_TEXTURE_USAGE.COPY_DST
      });
      bridge.device.queue.writeTexture(
        { texture },
        uploadPixels,
        { bytesPerRow: uploadBytesPerRow, rowsPerImage: height },
        [width, height, 1]
      );
      const bindGroupEntries = [
        { binding: 0, resource: texture.createView() },
        { binding: 1, resource: renderer.sampler },
        { binding: 2, resource: { buffer: renderer.uniformBuffer } }
      ];
      const bindGroup = bridge.device.createBindGroup({
        label: 'ulg-sph-native-surface-background',
        layout: renderer.pipeline.getBindGroupLayout(0),
        entries: bindGroupEntries
      });
      const stagedMrtBindGroup = bridge.device.createBindGroup({
        label: 'ulg-sph-native-surface-background-staged-mrt',
        layout: renderer.stagedMrtPipeline.getBindGroupLayout(0),
        entries: bindGroupEntries
      });
      const previousTexture = bridge.backgroundImageTexture;
      bridge.backgroundImageTexture = texture;
      bridge.backgroundImageTextureUrl = url;
      bridge.backgroundImageTextureWidth = width;
      bridge.backgroundImageTextureHeight = height;
      bridge.backgroundImageGpuStatus = 'native-opaque-background-image-ready';
      bridge.backgroundImageGpuReason = null;
      renderer.bindGroup = bindGroup;
      renderer.stagedMrtBindGroup = stagedMrtBindGroup;
      renderer.imageWidth = width;
      renderer.imageHeight = height;
      renderer.coverScaleKey = null;
      texture = null;
      retireSphNativeSurfaceBackgroundTexture(
        bridge,
        previousTexture,
        'native-background-texture-replaced'
      );
      return true;
    } catch (error) {
      texture?.destroy?.();
      bridge.backgroundImageGpuStatus = 'native-opaque-background-image-upload-failed';
      bridge.backgroundImageGpuReason = error instanceof Error ? error.message : String(error);
      return false;
    }
  }

  function drawSphNativeSurfaceBackgroundImage(
    bridge,
    pass,
    { stagedMrt = false } = {}
  ) {
    const renderer = bridge?.backgroundImageRenderer;
    const pipeline = stagedMrt
      ? renderer?.stagedMrtPipeline
      : renderer?.pipeline;
    const bindGroup = stagedMrt
      ? renderer?.stagedMrtBindGroup
      : renderer?.bindGroup;
    if (!pipeline || !bindGroup || !bridge?.backgroundImageTexture) return false;
    const coverScaleKey = [
      renderer.imageWidth,
      renderer.imageHeight,
      bridge.canvas?.width || 1,
      bridge.canvas?.height || 1
    ].join(':');
    if (renderer.coverScaleKey !== coverScaleKey) {
      const coverScale = nativeSurfaceBackgroundCoverScale({
        imageWidth: renderer.imageWidth,
        imageHeight: renderer.imageHeight,
        canvasWidth: bridge.canvas?.width,
        canvasHeight: bridge.canvas?.height
      });
      bridge.device.queue.writeBuffer(
        renderer.uniformBuffer,
        0,
        new Float32Array([coverScale[0], coverScale[1], 0, 0])
      );
      renderer.coverScaleKey = coverScaleKey;
      bridge.backgroundImageCoverScale = coverScale;
    }
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.draw(3);
    bridge.backgroundImageDrawCount = Math.max(
      0,
      Math.round(Number(bridge.backgroundImageDrawCount) || 0)
    ) + 1;
    bridge.backgroundImageGpuStatus = 'native-opaque-background-image-rendered';
    return true;
  }

  // Prefiltered environment map from the scene background image: 256x128
  // latlong with a GGX importance-sampled mip chain (split-sum prefilter,
  // Karis N=V=R), so roughness-indexed lookups return the correctly shaped
  // specular lobe instead of a box blur. Filtering runs in linear light and
  // re-encodes to the display gamma the sampling WGSL decodes. The photo is
  // treated as a latlong panorama so reflections carry its palette and large
  // features. Rebuilds only when the background-image URL changes; clearing
  // the image restores the 1x1 dummy and the analytic hemisphere fallback.
  function rebuildSphResidentSurfaceRefractionDummyBindGroup(bridge) {
    if (!bridge?.device || !bridge.refractionBindGroupLayout) return;
    bridge.refractionDummyBindGroup = bridge.device.createBindGroup({
      label: 'ulg-sph-resident-surface-draw-refraction-dummy-bind-group',
      layout: bridge.refractionBindGroupLayout,
      entries: [
        { binding: 0, resource: bridge.refractionDummyTexture.createView() },
        { binding: 1, resource: bridge.refractionSampler },
        { binding: 2, resource: bridge.envMapView || bridge.envDummyView },
        { binding: 3, resource: bridge.envSampler },
        { binding: 4, resource: bridge.refractionBackfaceDummyView },
        { binding: 5, resource: bridge.refractionOpaqueDepthDummyView }
      ]
    });
  }

  function ensureSphResidentSurfaceEnvMap(bridge) {
    if (!bridge?.device || !bridge.envSampler) return;
    const url = sceneBackgroundImageUrl;
    if (!url) {
      const provisionalReceipt =
        sphNativeSurfaceProvisionalResourceReceipt(bridge);
      bridge.envMapUrl = null;
      bridge.envMapPendingUrl = null;
      bridge.envMapFailedUrl = null;
      const previousEnvMap = bridge.envMapTexture;
      bridge.envMapTexture = null;
      bridge.envMapView = null;
      if (provisionalReceipt && previousEnvMap) {
        provisionalReceipt.deferredDestroyableResources.set(
          previousEnvMap,
          {
            kind: 'superseded-environment-map-texture',
            reason: 'native-environment-map-cleared-after-composite-submit'
          }
        );
      } else {
        retireSphNativeSurfaceBackgroundTexture(
          bridge,
          previousEnvMap,
          'native-environment-map-cleared'
        );
      }
      const backgroundTexture = bridge.backgroundImageTexture;
      bridge.backgroundImageTexture = null;
      bridge.backgroundImageTextureUrl = null;
      bridge.backgroundImageGpuStatus = 'native-opaque-background-image-cleared';
      bridge.backgroundImageGpuReason = null;
      if (bridge.backgroundImageRenderer) {
        bridge.backgroundImageRenderer.bindGroup = null;
        bridge.backgroundImageRenderer.stagedMrtBindGroup = null;
      }
      if (provisionalReceipt && backgroundTexture) {
        provisionalReceipt.deferredDestroyableResources.set(
          backgroundTexture,
          {
            kind: 'superseded-background-image-texture',
            reason: 'native-background-texture-cleared-after-composite-submit'
          }
        );
      } else {
        retireSphNativeSurfaceBackgroundTexture(
          bridge,
          backgroundTexture,
          'native-background-texture-cleared'
        );
      }
      rebuildSphResidentSurfaceRefractionDummyBindGroup(bridge);
      return;
    }
    const backgroundReady = bridge.backgroundImageTextureUrl === url
      && Boolean(bridge.backgroundImageTexture);
    if (
      (bridge.envMapUrl === url && backgroundReady)
      || (bridge.envMapUrl === url && bridge.backgroundImageFailedUrl === url)
      || bridge.envMapPendingUrl === url
      || (bridge.envMapFailedUrl === url && (
        backgroundReady || bridge.backgroundImageFailedUrl === url
      ))
    ) return;
    if (typeof Image === 'undefined' || typeof document === 'undefined') return;
    bridge.envMapPendingUrl = url;
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      if (
        bridge.released
        || bridge !== sphResidentSurfaceDrawRenderBridge
        || bridge.envMapPendingUrl !== url
      ) return;
      bridge.envMapPendingUrl = null;
      if (sceneBackgroundImageUrl !== url || !bridge.device) return;
      if (uploadSphNativeSurfaceBackgroundImage(bridge, image, url)) {
        bridge.backgroundImageFailedUrl = null;
      } else {
        bridge.backgroundImageFailedUrl = url;
      }
      let texture = null;
      try {
        const baseWidth = 256;
        const baseHeight = 128;
        const mipLevelCount = 9; // 256 -> 1 in halvings; height clamps at 1
        const envSampleCount = 64;
        const canvas2d = document.createElement('canvas');
        canvas2d.width = baseWidth;
        canvas2d.height = baseHeight;
        const ctx = canvas2d.getContext('2d', { willReadFrequently: true });
        ctx.drawImage(image, 0, 0, baseWidth, baseHeight);
        const basePixels = ctx.getImageData(0, 0, baseWidth, baseHeight);
        const prefilterStartMs = nowMs();
        const levels = buildGgxPrefilteredLatlongMips({
          pixels: basePixels.data,
          width: baseWidth,
          height: baseHeight,
          mipLevelCount,
          sampleCount: envSampleCount
        });
        const prefilterMs = Math.max(0, nowMs() - prefilterStartMs);
        texture = bridge.device.createTexture({
          label: 'ulg-sph-resident-surface-draw-env-map',
          size: [baseWidth, baseHeight, 1],
          format: 'rgba8unorm',
          mipLevelCount,
          usage: GPU_TEXTURE_USAGE.TEXTURE_BINDING | GPU_TEXTURE_USAGE.COPY_DST
        });
        for (let level = 0; level < levels.length; level += 1) {
          bridge.device.queue.writeTexture(
            { texture, mipLevel: level },
            levels[level].pixels,
            { bytesPerRow: levels[level].width * 4, rowsPerImage: levels[level].height },
            [levels[level].width, levels[level].height, 1]
          );
        }
        const previousEnvMap = bridge.envMapTexture;
        bridge.envMapTexture = texture;
        bridge.envMapView = texture.createView();
        bridge.envMapUrl = url;
        bridge.envMapFailedUrl = null;
        retireSphNativeSurfaceBackgroundTexture(
          bridge,
          previousEnvMap,
          'native-environment-map-replaced'
        );
        rebuildSphResidentSurfaceRefractionDummyBindGroup(bridge);
        texture = null;
        markSphResidentRenderProgress('surface-env-map-built', {
          stage: 'surface-env-map',
          url,
          width: baseWidth,
          height: baseHeight,
          mipLevelCount,
          prefilter: 'ggx-importance-split-sum',
          prefilterSampleCount: envSampleCount,
          prefilterMs
        });
      } catch (error) {
        if (texture) {
          if (bridge.envMapTexture === texture) {
            bridge.envMapTexture = null;
            bridge.envMapView = null;
            bridge.envMapUrl = null;
          }
          try { texture.destroy?.(); } catch { /* failed candidate cleanup */ }
        }
        bridge.envMapFailedUrl = url;
        try {
          rebuildSphResidentSurfaceRefractionDummyBindGroup(bridge);
        } catch { /* keep the analytic fallback after a failed candidate */ }
        markSphResidentRenderProgress('surface-env-map-build-failed', {
          stage: 'surface-env-map',
          url,
          reason: error instanceof Error ? error.message : String(error)
        });
      }
      invalidateSphNativeWebGpuSurfaceFrame(
        bridge,
        'native-surface-background-or-environment-image-loaded'
      );
    };
    image.onerror = () => {
      if (
        bridge.released
        || bridge !== sphResidentSurfaceDrawRenderBridge
        || bridge.envMapPendingUrl !== url
        || sceneBackgroundImageUrl !== url
      ) return;
      bridge.envMapPendingUrl = null;
      bridge.envMapFailedUrl = url;
      bridge.backgroundImageFailedUrl = url;
      markSphResidentRenderProgress('surface-env-map-image-load-failed', {
        stage: 'surface-env-map',
        url
      });
    };
    image.src = url;
  }

  function ensureSphResidentSurfaceDrawDepthView(bridge = sphResidentSurfaceDrawRenderBridge) {
    return ensureSphResidentSurfaceDrawDepthViewTarget(bridge, {
      provisionalReceipt: sphNativeSurfaceProvisionalResourceReceipt(bridge),
      depthFormat: SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
      gpuTextureUsage: GPU_TEXTURE_USAGE
    });
  }

  // Box wireframe chrome for the native surface path: the classic three.js
  // scene draws the container as LineSegments; the native consumer draws the
  // same 12 edges in its own opaque pass so the fluid has spatial context.
  function ensureSphNativeSurfaceBoxWireframe(bridge = sphResidentSurfaceDrawRenderBridge) {
    return ensureSphNativeSurfaceBoxWireframePipeline(bridge, {
      pipelineCache: sphNativeSurfaceBoxWireframePipelineCache,
      provisionalReceipt: sphNativeSurfaceProvisionalResourceReceipt(bridge),
      boxWireframeWgsl: SPH_NATIVE_SURFACE_BOX_WIREFRAME_WGSL,
      uniformByteLength: SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_BYTE_LENGTH,
      uniformFloats: SPH_NATIVE_SURFACE_BOX_WIREFRAME_UNIFORM_FLOATS,
      depthFormat: SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
      gpuBufferUsage: GPU_BUFFER_USAGE
    });
  }

  function drawSphNativeSurfaceBoxWireframe(bridge, pass, viewProjection) {
    const wireframe = ensureSphNativeSurfaceBoxWireframe(bridge);
    if (!wireframe) return false;
    const params = packNativeSurfaceBoxWireframeUniforms({
      target: wireframe.paramsArray,
      viewProjection,
      dims,
      opacity: sceneLightingProfile.nativeContainerWireOpacity
    });
    bridge.device.queue.writeBuffer(wireframe.uniformBuffer, 0, params);
    pass.setPipeline(wireframe.pipeline);
    pass.setBindGroup(0, wireframe.bindGroup);
    pass.draw(SPH_NATIVE_SURFACE_BOX_WIREFRAME_VERTEX_COUNT);
    return true;
  }

  function ensureSphResidentSurfaceDrawOitTargets(bridge = sphResidentSurfaceDrawRenderBridge) {
    return ensureSphResidentSurfaceDrawOitTargetsForBridge(bridge, {
      oitAccumFormat: SPH_RESIDENT_SURFACE_DRAW_OIT_ACCUM_FORMAT,
      oitRevealFormat: SPH_RESIDENT_SURFACE_DRAW_OIT_REVEAL_FORMAT,
      gpuTextureUsage: GPU_TEXTURE_USAGE
    });
  }

  function ensureSphNativeWebGpuSurfacePixelValidationTexture(bridge = sphResidentSurfaceDrawRenderBridge) {
    return ensureSphNativeWebGpuSurfacePixelValidationTextureForBridge(bridge, {
      provisionalReceipt: sphNativeSurfaceProvisionalResourceReceipt(bridge),
      gpuTextureUsage: GPU_TEXTURE_USAGE
    });
  }

  function publishSphNativeWebGpuSurfaceConsumerPixelValidation(bridge, options = {}) {
    return publishSphNativeWebGpuSurfaceConsumerPixelValidationRecord(bridge, {
      ...options,
      nativeConsumer: renderer.userData?.sphNativeWebGpuSurfaceConsumer || null,
      sceneUserData: scene.userData,
      surfaceDraw: sphResidentSurfaceDraw,
      renderState: sphResidentRenderState,
      resolveHandoffFn: resolveResidentSurfaceBufferHandoff,
      resolveVisibleConsumerFn: resolveResidentSurfaceVisibleGpuConsumer,
      resolveCapabilityFn: resolveSphNativeWebGpuSurfaceVisibleConsumerCapability,
      assignVisibleConsumerFn: assignResidentSurfaceVisibleGpuConsumer,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      noFullReadbackMode: RESIDENT_NO_FULL_READBACK_MODE,
      nowMsFn: nowMs
    });
  }

  function publishSphNativeWebGpuSurfaceConsumerBrowserFrameValidation(options = {}) {
    return publishSphNativeWebGpuSurfaceConsumerBrowserFrameValidationRecord({
      ...options,
      bridge: sphResidentSurfaceDrawRenderBridge,
      surfaceDraw: sphResidentSurfaceDraw,
      sceneUserData: scene.userData,
      publishPixelValidationFn: publishSphNativeWebGpuSurfaceConsumerPixelValidation,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      nowMsFn: nowMs
    });
  }

  function resolveSphNativeWebGpuSurfaceVisibleConsumerCapability({
    bridge = sphResidentSurfaceDrawRenderBridge,
    surfaceDraw = sphResidentSurfaceDraw,
    rendererCapability = null,
    pixelValidationStatus = null,
    pixelValidationReason = null
  } = {}) {
    return resolveSphNativeWebGpuSurfaceVisibleConsumerCapabilityHelper({
      bridge,
      surfaceDraw,
      rendererCapability,
      pixelValidationStatus,
      pixelValidationReason,
      sceneRendererBackend: scene.userData.sphRendererBackend ?? null,
      deviceMapSmoke: scene.userData.sphResidentWebGpuDeviceMapSmoke ?? null,
      deviceTextureReadbackSmoke:
        scene.userData.sphResidentWebGpuDeviceTextureReadbackSmoke ?? null
    });
  }

  function beginSphNativeWebGpuSurfaceConsumerPixelValidation(bridge, encoder, options = {}) {
    return beginSphNativeWebGpuSurfaceConsumerPixelValidationPass(bridge, encoder, {
      ...options,
      provisionalReceipt: sphNativeSurfaceProvisionalResourceReceipt(bridge),
      ensurePixelValidationTextureFn: ensureSphNativeWebGpuSurfacePixelValidationTexture,
      publishPixelValidationFn: publishSphNativeWebGpuSurfaceConsumerPixelValidation,
      flushDeferredReleasesFn: flushSphNativeWebGpuSurfaceDeferredResourceReleases,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      gpuBufferUsage: GPU_BUFFER_USAGE,
      gpuMapMode: GPU_MAP_MODE
    });
  }

  function refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridge(bridge) {
    return refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridgeRecord(bridge, {
      surfaceDraw: sphResidentSurfaceDraw,
      renderState: sphResidentRenderState,
      resolveHandoffFn: resolveResidentSurfaceBufferHandoff,
      resolveVisibleConsumerFn: resolveResidentSurfaceVisibleGpuConsumer,
      resolveCapabilityFn: resolveSphNativeWebGpuSurfaceVisibleConsumerCapability,
      assignVisibleConsumerFn: assignResidentSurfaceVisibleGpuConsumer,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      noFullReadbackMode: RESIDENT_NO_FULL_READBACK_MODE
    });
  }

  function publishSphNativeWebGpuSurfaceConsumerReadbackSmokeValidation(bridge, options = {}) {
    return publishSphNativeWebGpuSurfaceConsumerReadbackSmokeValidationRecord(bridge, {
      ...options,
      nativeConsumer: renderer.userData?.sphNativeWebGpuSurfaceConsumer || null,
      sceneUserData: scene.userData,
      surfaceDraw: sphResidentSurfaceDraw,
      renderState: sphResidentRenderState,
      refreshVisibleConsumerFn: refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridge,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      nowMsFn: nowMs
    });
  }

  function beginSphNativeWebGpuSurfaceConsumerReadbackSmokeValidation(bridge, encoder) {
    return beginSphNativeWebGpuSurfaceConsumerReadbackSmokeValidationPass(bridge, encoder, {
      publishReadbackSmokeFn: publishSphNativeWebGpuSurfaceConsumerReadbackSmokeValidation,
      isUnavailableReasonFn: isNativeWebGpuTextureReadbackUnavailableReason,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      smokeFormat: SPH_NATIVE_WEBGPU_SURFACE_READBACK_SMOKE_FORMAT,
      maxAttempts: SPH_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_MAX_ATTEMPTS,
      timeoutMs: SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS,
      gpuTextureUsage: GPU_TEXTURE_USAGE,
      gpuBufferUsage: GPU_BUFFER_USAGE,
      gpuMapMode: GPU_MAP_MODE
    });
  }

  function ensureSphNativeWebGpuSurfaceOffscreenValidationTargets(bridge = sphResidentSurfaceDrawRenderBridge) {
    return ensureSphNativeWebGpuSurfaceOffscreenValidationTargetsForBridge(bridge, {
      sizePx: SPH_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_SIZE_PX,
      depthFormat: SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
      gpuTextureUsage: GPU_TEXTURE_USAGE
    });
  }

  function releaseStagedSphNativeSurfaceCandidatePresentationTargets(
    recordOrTargets = null,
    reason = 'candidate-presentation-targets-released',
    { force = false } = {}
  ) {
    return releaseStagedSphNativeSurfaceCandidatePresentationTargetsRecord(
      recordOrTargets,
      reason,
      {
        force,
        stagingTargetSet: sphNativeSurfaceCandidatePresentationStagingTargetSet
      }
    );
  }

  function releaseStagedSphNativeSurfaceCandidatePresentationTargetsForDevice(
    device,
    reason = 'candidate-presentation-device-lost'
  ) {
    for (const targets of [...sphNativeSurfaceCandidatePresentationStagingTargetSet]) {
      if (targets?.device === device) {
        releaseStagedSphNativeSurfaceCandidatePresentationTargets(
          targets,
          reason,
          { force: true }
        );
      }
    }
    // A known-lost device must never retain an apparently reusable pipeline.
    // New candidates are admitted only on a new device identity.
    sphNativeSurfaceCandidatePresentationDiffPipelineCache.delete(device);
    sphNativeSurfaceBoxWireframePipelineCache.delete(device);
  }

  function createStagedSphNativeSurfaceCandidatePresentationDiffPipeline(device) {
    const cached = sphNativeSurfaceCandidatePresentationDiffPipelineCache.get(device);
    if (cached?.module && cached?.pipeline) return cached;
    const module = device.createShaderModule({
      label: 'ulg-sph-native-surface-candidate-presentation-diff-wgsl',
      code: SPH_STAGED_CANDIDATE_PRESENTATION_DIFF_WGSL
    });
    const pipeline = device.createComputePipeline({
      label: 'ulg-sph-native-surface-candidate-presentation-diff',
      layout: 'auto',
      compute: { module, entryPoint: 'main' }
    });
    const created = { module, pipeline };
    sphNativeSurfaceCandidatePresentationDiffPipelineCache.set(device, created);
    return created;
  }

  function ensureStagedSphNativeSurfaceCandidatePresentationTargets(record, bridge) {
    return ensureStagedSphNativeSurfaceCandidatePresentationTargetsRecord(record, bridge, {
      nextSerialFn: () => {
        sphNativeSurfaceCandidatePresentationStagingSerial += 1;
        return sphNativeSurfaceCandidatePresentationStagingSerial;
      },
      createDiffPipelineFn: createStagedSphNativeSurfaceCandidatePresentationDiffPipeline,
      releaseTargetsFn: releaseStagedSphNativeSurfaceCandidatePresentationTargets,
      stagingTargetSet: sphNativeSurfaceCandidatePresentationStagingTargetSet,
      depthFormat: SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
      gpuTextureUsage: GPU_TEXTURE_USAGE,
      gpuBufferUsage: GPU_BUFFER_USAGE
    });
  }

  function releaseStagedSphNativeSurfaceCandidateForegroundValidationTargets() {
    const targets = sphNativeSurfaceCandidateForegroundValidationTargets;
    if (!targets) return;
    targets.released = true;
    targets.readbackInUse = false;
    try { targets.texture?.destroy?.(); } catch { /* device teardown */ }
    try { targets.depthTexture?.destroy?.(); } catch { /* device teardown */ }
    try { targets.readbackBuffer?.destroy?.(); } catch { /* device teardown */ }
    sphNativeSurfaceCandidateForegroundValidationTargets = null;
  }

  function createStagedSphNativeSurfaceCandidateForegroundReadbackBuffer(
    targets,
    reason = 'foreground-validation-readback-created'
  ) {
    return createStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord(
      targets,
      reason,
      { gpuBufferUsage: GPU_BUFFER_USAGE }
    );
  }

  function replaceStagedSphNativeSurfaceCandidateForegroundReadbackBuffer(
    targets,
    reason = 'foreground-validation-readback-replaced'
  ) {
    return replaceStagedSphNativeSurfaceCandidateForegroundReadbackBufferRecord(
      targets,
      reason,
      {
        knownLostDeviceSet: nativeWebGpuKnownLostDeviceSet,
        gpuBufferUsage: GPU_BUFFER_USAGE
      }
    );
  }

  function ensureStagedSphNativeSurfaceCandidateForegroundValidationTargets(
    device,
    format
  ) {
    const targets = ensureStagedSphNativeSurfaceCandidateForegroundValidationTargetsRecord({
      device,
      format,
      currentTargets: sphNativeSurfaceCandidateForegroundValidationTargets,
      releaseCurrentFn: releaseStagedSphNativeSurfaceCandidateForegroundValidationTargets,
      stagingTargetSet: sphNativeSurfaceCandidatePresentationStagingTargetSet,
      releaseStagingTargetsFn: releaseStagedSphNativeSurfaceCandidatePresentationTargets,
      sizePx: SPH_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_SIZE_PX,
      depthFormat: SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
      gpuTextureUsage: GPU_TEXTURE_USAGE,
      gpuBufferUsage: GPU_BUFFER_USAGE
    });
    sphNativeSurfaceCandidateForegroundValidationTargets = targets;
    return targets;
  }

  function stagedSphNativeSurfaceCandidateDrawPlan(bridge) {
    return stagedSphNativeSurfaceCandidateDrawPlanHelper(bridge, {
      residentSurfaceDrawOrderFn: residentSurfaceDrawOrder,
      residentSurfaceDrawPipelineKeyFn: residentSurfaceDrawPipelineKey
    });
  }

  function snapshotStagedSphNativeSurfaceCandidatePresentationTiming(
    timing = null,
    { status = 'not-run', startedAtMs = null } = {}
  ) {
    if (!timing || typeof timing !== 'object') return null;
    const completedAtMs = nowMs();
    const originAtMs = Number.isFinite(Number(startedAtMs))
      ? Number(startedAtMs)
      : Number(timing.startedAtMs);
    return Object.freeze({
      ...timing,
      status,
      completedAtMs,
      proofTotalMs: Number.isFinite(originAtMs)
        ? Math.max(0, completedAtMs - originAtMs)
        : null
    });
  }

  function stagedSphNativeSurfaceCandidateValidationResult(options = {}) {
    return {
      ...buildStagedSphNativeSurfaceCandidateValidationResult({
        ...options,
        snapshotTimingFn: snapshotStagedSphNativeSurfaceCandidatePresentationTiming,
        width: options.width ?? SPH_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_SIZE_PX,
        height: options.height ?? SPH_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_SIZE_PX,
        nowMsFn: nowMs
      }),
      visibleCanvasTouched: false,
      currentTextureRequested: false,
      candidateLocal: true
    };
  }

  async function validateStagedSphNativeSurfaceCandidateForegroundLegacyReadback(...args) {
    return validateStagedSphNativeSurfaceCandidateForegroundLegacyReadbackRecord(stagedOverlayProofAndParticlesCtx, ...args);
  }

  function resolveSphNativeSurfaceCandidatePresentationStagingCapability(bridge) {
    return resolveSphNativeSurfaceCandidatePresentationStagingCapabilityRecord(bridge, {
      proxyEnabled: scene.userData.sphSchroederRenderProxyOverlayEnabled === true,
      sceneBackgroundImageUrl,
      activeRenderBridge: sphResidentSurfaceDrawRenderBridge,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      nativeCanvasUsage: SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE
    });
  }

  function isolateSphNativeSurfaceCandidatePresentationResources(bridge) {
    return isolateSphNativeSurfaceCandidatePresentationResourcesRecord(bridge, {
      record: sphNativeSurfaceRenderBridgeTransactionRecord(bridge),
      beginProvisionalResourceReceiptFn: beginSphNativeSurfaceProvisionalResourceReceipt
    });
  }

  function createSphNativeSurfaceCandidateSchroederProxyPlan(options = {}) {
    return createSphNativeSurfaceCandidateSchroederProxyPlanRecord({
      ...options,
      overlayEnabled: scene.userData.sphSchroederRenderProxyOverlayEnabled === true,
      refreshExecutorFn: refreshSchroederRenderProxyNativeExecutorForBridge,
      drawInstanceCountFn: schroederRenderProxyNativeExecutorDrawInstanceCount
    });
  }

  function snapshotSphNativeSurfaceCandidatePresentation({
    bridge,
    residentDraw = null,
    record = null,
    targets = null,
    candidateGeneration = null
  } = {}) {
    camera.updateMatrixWorld?.();
    camera.matrixWorldInverse?.copy?.(camera.matrixWorld)?.invert?.();
    const cameraViewProjection = camera?.projectionMatrix && camera?.matrixWorldInverse
      ? new Three.Matrix4().multiplyMatrices(
        camera.projectionMatrix,
        camera.matrixWorldInverse
      )
      : null;
    return buildSphNativeSurfaceCandidatePresentationSnapshot({
      bridge,
      residentDraw,
      record,
      targets,
      candidateGeneration,
      cameraProjectionElements: camera.projectionMatrix?.elements,
      cameraWorldElements: camera.matrixWorld?.elements,
      cameraViewProjectionElements: cameraViewProjection?.elements,
      cameraPosition: camera.position,
      sceneLightingMode,
      sceneLightingProfile,
      sceneBackgroundImageUrl,
      nativeSurfaceDebugMode: resolveSphNativeWebGpuSurfaceConsumerDebugMode({ bridge }),
      proxyOverlayEnabled: scene.userData.sphSchroederRenderProxyOverlayEnabled === true,
      dims
    });
  }

  function validateSphNativeSurfaceCandidatePresentationSnapshot({
    snapshot,
    bridge,
    residentDraw = null,
    record = null,
    targets = null,
    candidateGeneration = null
  } = {}) {
    return validateSphNativeSurfaceCandidatePresentationSnapshotRecord({
      snapshot,
      currentSnapshot: snapshotSphNativeSurfaceCandidatePresentation({
        bridge,
        residentDraw,
        record,
        targets,
        candidateGeneration
      }),
      numberListsMatchFn: sphNativeSurfaceCandidatePresentationNumberListsMatch,
      cameraAbsoluteTolerance: SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_ABSOLUTE_TOLERANCE,
      cameraStaleErrorCode: SPH_NATIVE_SURFACE_CAMERA_SNAPSHOT_STALE_ERROR_CODE
    });
  }

  async function validateStagedSphNativeSurfaceCandidateForegroundPresentation({
    bridge,
    candidateGeneration,
    candidateProxyInputs = null,
    candidateValidationItem = null,
    candidateValidationSchedulerContext = null
  } = {}) {
    return runStagedSphNativeSurfaceCandidateForegroundPresentationValidation({
      bridge,
      candidateGeneration,
      candidateProxyInputs,
      candidateValidationItem,
      candidateValidationSchedulerContext,
      isRunningFn: () => running,
      nextSerialFn: () => {
        sphNativeSurfaceCandidateForegroundValidationSerial += 1;
        return sphNativeSurfaceCandidateForegroundValidationSerial;
      },
      resolveStagingCapabilityFn: resolveSphNativeSurfaceCandidatePresentationStagingCapability,
      stagedDrawPlanFn: stagedSphNativeSurfaceCandidateDrawPlan,
      buildValidationResultFn: stagedSphNativeSurfaceCandidateValidationResult,
      isolatePresentationResourcesFn: isolateSphNativeSurfaceCandidatePresentationResources,
      ensurePresentationTargetsFn: ensureStagedSphNativeSurfaceCandidatePresentationTargets,
      commandFamilyAttestations: nativeSurfaceCommandFamilyAttestations,
      runValidationTransactionFn: runSphNativeSurfaceCandidateValidationTransaction,
      renderOverlayFn: renderSphResidentSurfaceDrawOverlay,
      resolvePublicationAdmissionFn: resolveSphNativeSurfaceCandidatePublicationAdmission,
      snapshotPresentationFn: snapshotSphNativeSurfaceCandidatePresentation,
      submitPreparedCandidateSubmissionFn: submitSphNativeSurfacePreparedCandidateSubmission,
      discardPreparedCandidateSubmissionFn: discardSphNativeSurfacePreparedCandidateSubmission,
      createCommandFamilyAttestationFn: createSphNativeSurfaceCommandFamilyAttestation,
      knownLostDeviceSet: nativeWebGpuKnownLostDeviceSet,
      validationMapTimeoutMs: SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS,
      gpuMapMode: GPU_MAP_MODE,
      nowMsFn: nowMs
    });
  }

  async function validateStagedSphNativeSurfaceCandidateForeground(args = {}) {
    const stagedPresentation =
      await validateStagedSphNativeSurfaceCandidateForegroundPresentation(args);
    if (stagedPresentation) return stagedPresentation;
    if (args?.bridge?.enableRuntimePixelReadback === true) {
      return validateStagedSphNativeSurfaceCandidateForegroundLegacyReadback(args);
    }
    const startedAtMs = nowMs();
    return stagedSphNativeSurfaceCandidateValidationResult({
      status: 'not-run',
      reason:
        'candidate staged presentation is unavailable and runtime pixel readback is disabled',
      candidateGeneration: args?.candidateGeneration ?? null,
      serial: null,
      startedAtMs
    });
  }

  function retireStagedSphNativeSurfaceCandidatePresentationAfterCopy(options = {}) {
    return retireStagedSphNativeSurfaceCandidatePresentationAfterCopyRecord({
      ...options,
      releaseTargetsFn: releaseStagedSphNativeSurfaceCandidatePresentationTargets
    });
  }

  function presentStagedSphNativeSurfaceCandidateComposite({
    bridge,
    residentDraw,
    record,
    candidateGeneration,
    foregroundValidation
  } = {}) {
    return presentStagedSphNativeSurfaceCandidateCompositeRecord({
      bridge,
      residentDraw,
      record,
      candidateGeneration,
      foregroundValidation,
      bridgeRecord: record?.renderBridgeCandidate
        ? sphNativeSurfaceRenderBridgeTransactionRecord(record.renderBridgeCandidate)
        : null,
      renderState: sphResidentRenderState,
      validateSnapshotFn: validateSphNativeSurfaceCandidatePresentationSnapshot,
      beginPixelValidationFn: beginSphNativeWebGpuSurfaceConsumerPixelValidation,
      markFirstFrameSubmittedFn: markSphNativeSurfaceRenderBridgeFirstFrameSubmitted,
      publishSurfaceDrawDiagnosticsFn: publishResidentSurfaceDrawRenderBridgeDiagnostics,
      publishRenderStateDiagnosticsFn: publishResidentRenderStateSurfaceDrawRenderBridgeDiagnostics,
      trackSubmitFenceFn: trackResidentSurfaceDrawSubmitFence,
      retireAfterCopyFn: retireStagedSphNativeSurfaceCandidatePresentationAfterCopy,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      nativeCanvasUsage: SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE,
      nowMsFn: nowMs
    });
  }

  function prepareSphNativeWebGpuSurfaceForegroundValidationGeneration(
    bridge,
    generation,
    { reason = 'native-surface-resource-generation-prepared' } = {}
  ) {
    return prepareSphNativeWebGpuSurfaceForegroundValidationGenerationRecord(bridge, generation, {
      reason,
      invalidateFrameFn: invalidateSphNativeWebGpuSurfaceFrame,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
    });
  }

  function publishSphNativeWebGpuSurfaceConsumerCandidateForegroundProof(
    bridge,
    proofOptions = {}
  ) {
    return applySphNativeWebGpuSurfaceConsumerCandidateForegroundProof(
      bridge,
      proofOptions,
      {
        bridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
        nativeConsumer: renderer.userData?.sphNativeWebGpuSurfaceConsumer ?? null,
        sceneUserData: scene.userData,
        residentSurfaceDraw: sphResidentSurfaceDraw,
        residentRenderState: sphResidentRenderState,
        nowMsFn: nowMs
      }
    );
  }

  function publishSphNativeWebGpuSurfaceConsumerOffscreenValidation(
    bridge,
    validationOptions = {}
  ) {
    const updated = applySphNativeWebGpuSurfaceConsumerOffscreenValidation(
      bridge,
      validationOptions,
      {
        bridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
        nativeConsumer: renderer.userData?.sphNativeWebGpuSurfaceConsumer || null,
        sceneUserData: scene.userData,
        residentSurfaceDraw: sphResidentSurfaceDraw,
        residentRenderState: sphResidentRenderState,
        nowMsFn: nowMs
      }
    );
    if (updated) {
      refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridge(bridge);
    }
  }

  function publishSphNativeSurfaceCandidateValidationSchedulerState(
    state,
    {
      terminalRequest = null,
      terminalResult = null,
      terminalFailure = null
    } = {}
  ) {
    const publicState = buildSphNativeSurfaceCandidateValidationSchedulerPublicState(
      state,
      {
        terminalRequest,
        terminalResult,
        terminalFailure,
        completionHandoffs: sphNativeSurfaceCandidateCompletionHandoffs,
        nowMsFn: nowMs
      }
    );
    if (!publicState) return null;
    scene.userData.sphNativeSurfaceCandidateValidationScheduler = publicState;
    renderer.userData.sphNativeSurfaceCandidateValidationScheduler = publicState;
    if (sphResidentRenderState) {
      sphResidentRenderState.nativeSurfaceCandidateValidationScheduler = publicState;
    }
    return publicState;
  }

  function nativeSurfaceCompletionHandoffExactInteger(value) {
    return typeof value === 'number'
      && Number.isSafeInteger(value)
      && value >= 0
      ? value
      : null;
  }

  function clearSphNativeSurfaceCandidateCompletionHandoffs() {
    sphNativeSurfaceCandidateCompletionHandoffs.clear();
  }

  function retainSphNativeSurfaceCandidateCompletionHandoff(options = {}) {
    return retainSphNativeSurfaceCandidateCompletionHandoffEntry({
      ...options,
      sceneLifecycleGeneration: sphNativeSurfaceSceneLifecycleGeneration,
      completionHandoffs: sphNativeSurfaceCandidateCompletionHandoffs,
      handoffLimit: SPH_NATIVE_SURFACE_CANDIDATE_COMPLETION_HANDOFF_LIMIT,
      nowMsFn: nowMs
    });
  }

  function getSphNativeSurfaceCandidateValidationCompletion(options = {}) {
    return lookupSphNativeSurfaceCandidateValidationCompletion({
      ...options,
      completionHandoffs: sphNativeSurfaceCandidateCompletionHandoffs,
      sceneLifecycleGeneration: sphNativeSurfaceSceneLifecycleGeneration
    });
  }

  function sphNativeSurfaceCandidateOriginPublicationIsCurrent(item) {
    if (typeof item?.publicationGuard !== 'function') return false;
    try {
      return item.publicationGuard() === true;
    } catch {
      return false;
    }
  }

  function resolveSphNativeSurfaceCandidatePublicationAdmission(
    item,
    schedulerContext
  ) {
    const preparation = item?.preparation || null;
    const bridge = preparation?.renderBridgeCandidate || null;
    const originatingRenderTransactionCurrent =
      sphNativeSurfaceCandidateOriginPublicationIsCurrent(item);
    return evaluateSphNativeSurfaceCandidatePublicationAdmission(
      item,
      schedulerContext,
      {
        running,
        originatingRenderTransactionCurrent,
        originatingTransactionSupersededReason:
          'originating resident render transaction was superseded',
        sceneLifecycleGeneration: sphNativeSurfaceSceneLifecycleGeneration,
        residentNativeSurfaceResourceGeneration:
          sphResidentNativeSurfaceResourceGeneration,
        stagedResidentDrawRecord:
          stagedSphResidentSurfaceDrawCandidates.get(item?.residentDraw) ?? null,
        stagedRenderBridgeRecord:
          stagedSphNativeSurfaceRenderBridgeCandidates.get(bridge) ?? null,
        deviceKnownLost: Boolean(nativeWebGpuKnownLostDeviceSet?.has(preparation?.device)),
        currentPublishedSurfaceDraw: sphResidentSurfaceDraw,
        currentPublishedRenderBridge: sphResidentSurfaceDrawRenderBridge,
        mlsMpmResidentSteps,
        mlsMpmResidentStep,
        mlsMpmResidentExecutionGeneration,
        mlsMpmResidentStepsSignature,
        mlsMpmResidentStepSignature,
        sphGpuParticleUpload,
        mlsMpmGpuParticleUpload,
        sphGpuParticleState,
        workerOffscreenPresentationBridge,
        resolveWorkerLaneSourceFn: resolveWorkerLaneNativeSurfacePresentationSource,
        resolveFinalContinuationFn: resolveSchroederRenderFinalContinuation
      }
    );
  }

  function runSphNativeSurfacePublicationLane(callback) {
    const publication = sphNativeSurfacePublicationTail
      .catch(() => null)
      .then(callback);
    sphNativeSurfacePublicationTail = publication.catch(() => null);
    return publication;
  }

  function ensureSphNativeSurfaceCandidateValidationScheduler() {
    return ensureSphNativeSurfaceCandidateValidationSchedulerRecord(candidateCommitSchedulerCtx);
  }

  function scheduleStagedSphResidentSurfaceDrawCandidateValidation(...args) {
    return scheduleStagedSphResidentSurfaceDrawCandidateValidationRecord(candidateCommitSchedulerCtx, ...args);
  }

  function beginSphNativeWebGpuSurfaceConsumerOffscreenValidation(bridge, encoder, options = {}) {
    return beginSphNativeWebGpuSurfaceConsumerOffscreenValidationPass(bridge, encoder, {
      ...options,
      ensureOffscreenTargetsFn: ensureSphNativeWebGpuSurfaceOffscreenValidationTargets,
      publishOffscreenValidationFn: publishSphNativeWebGpuSurfaceConsumerOffscreenValidation,
      flushDeferredReleasesFn: flushSphNativeWebGpuSurfaceDeferredResourceReleases,
      invalidateFrameFn: invalidateSphNativeWebGpuSurfaceFrame,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      maxAttempts: SPH_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_MAX_ATTEMPTS,
      timeoutMs: SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS,
      gpuBufferUsage: GPU_BUFFER_USAGE,
      gpuMapMode: GPU_MAP_MODE
    });
  }

  function scheduleSphNativeWebGpuSurfaceValidationPendingTimeout(bridge) {
    return scheduleSphNativeWebGpuSurfaceValidationPendingTimeoutForBridge(bridge, {
      publishReadbackSmokeFn: publishSphNativeWebGpuSurfaceConsumerReadbackSmokeValidation,
      publishOffscreenValidationFn: publishSphNativeWebGpuSurfaceConsumerOffscreenValidation,
      flushDeferredReleasesFn: flushSphNativeWebGpuSurfaceDeferredResourceReleases,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      offscreenValidationSizePx: SPH_NATIVE_WEBGPU_SURFACE_OFFSCREEN_VALIDATION_SIZE_PX,
      timeoutMs: SPH_NATIVE_WEBGPU_SURFACE_VALIDATION_MAP_TIMEOUT_MS
    });
  }

  function createSphResidentSurfaceDrawThreeCompactBridge({
    surfaceDrawExecution,
    materialProperties = currentMaterialProperties
  } = {}) {
    const compactedRows = surfaceDrawExecution?.compactedVertexRows;
    const rowStride = SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS;
    const schema = 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0';
    const rendererBridge = 'three-compact-surface-geometry';
    if (!(compactedRows instanceof Float32Array) || compactedRows.length < rowStride) {
      return {
        schema,
        status: 'three-compact-surface-geometry-unavailable',
        reason: 'compact surface vertex readback rows are required for the Three bridge',
        rendererBridge,
        visibleRenderSource: 'three-marching-cubes-fallback',
        overlayPolicy: resolveSceneResidentSurfaceDrawOverlayPolicy(),
        scientificValidation: false,
        sphValidation: false,
        surfaceExtractionValidation: false,
        fullPhysicsValidation: false
      };
    }

    const rowCount = Math.floor(compactedRows.length / rowStride);
    const activeRowsBySurface = new Map();
    for (let rowIndex = 0; rowIndex < rowCount; rowIndex += 1) {
      const offset = rowIndex * rowStride;
      if (!(compactedRows[offset + SPH_SURFACE_VERTEX_ROW_INDEX.status] > 0)) continue;
      const surfaceIndex = Math.max(0, Math.round(Number(
        compactedRows[offset + SPH_SURFACE_VERTEX_ROW_INDEX.surfaceIndex]
      ) || 0));
      let rows = activeRowsBySurface.get(surfaceIndex);
      if (!rows) {
        rows = [];
        activeRowsBySurface.set(surfaceIndex, rows);
      }
      rows.push(rowIndex);
    }

    const sourceSurfaces = Array.isArray(surfaceDrawExecution?.surfaces)
      ? surfaceDrawExecution.surfaces
      : [];
    const surfaceRecords = sourceSurfaces.length
      ? sourceSurfaces
      : [...activeRowsBySurface.keys()].sort((a, b) => a - b).map((surfaceIndex) => ({ surfaceIndex }));
    const materialMap = buildSphRenderMaterialMap(materialProperties || {}, sphReactionTable);
    const materialRenderPolicy = resolveSceneSurfaceMaterialRenderPolicy();
    const group = new Three.Group();
    group.name = 'ulg-sph-resident-surface-draw-three-compact';
    group.frustumCulled = false;
    const meshes = [];
    let totalVertexCount = 0;
    let totalTriangleCount = 0;
    let geometryByteLength = 0;
    let surfaceMaterialRendererProxyCount = 0;

    for (let recordIndex = 0; recordIndex < surfaceRecords.length; recordIndex += 1) {
      const sourceSurface = surfaceRecords[recordIndex] || {};
      const surfaceIndex = Math.max(0, Math.round(Number(sourceSurface.surfaceIndex ?? recordIndex) || 0));
      const explicitVertexOffset = Number(sourceSurface.vertexOffset);
      const explicitVertexCount = Math.max(0, Math.round(Number(sourceSurface.vertexCount) || 0));
      const rowIndices = [];
      const hasExplicitVertexRange = sourceSurface.vertexOffset != null
        && Number.isFinite(explicitVertexOffset)
        && explicitVertexOffset >= 0
        && explicitVertexCount > 0;
      if (hasExplicitVertexRange) {
        const start = Math.max(0, Math.round(explicitVertexOffset));
        const end = Math.min(rowCount, start + explicitVertexCount);
        for (let rowIndex = start; rowIndex < end; rowIndex += 1) {
          const offset = rowIndex * rowStride;
          if (compactedRows[offset + SPH_SURFACE_VERTEX_ROW_INDEX.status] > 0) rowIndices.push(rowIndex);
        }
      } else {
        rowIndices.push(...(activeRowsBySurface.get(surfaceIndex) || []));
      }
      if (rowIndices.length < 3) continue;

      const alignedVertexCount = rowIndices.length - (rowIndices.length % 3);
      if (alignedVertexCount < 3) continue;
      const positions = new Float32Array(alignedVertexCount * 3);
      const normals = new Float32Array(alignedVertexCount * 3);
      let normalMagnitude = 0;
      for (let vertexIndex = 0; vertexIndex < alignedVertexCount; vertexIndex += 1) {
        const rowOffset = rowIndices[vertexIndex] * rowStride;
        const vectorOffset = vertexIndex * 3;
        positions[vectorOffset] = compactedRows[rowOffset + SPH_SURFACE_VERTEX_ROW_INDEX.positionXM];
        positions[vectorOffset + 1] = compactedRows[rowOffset + SPH_SURFACE_VERTEX_ROW_INDEX.positionYM];
        positions[vectorOffset + 2] = compactedRows[rowOffset + SPH_SURFACE_VERTEX_ROW_INDEX.positionZM];
        const nx = compactedRows[rowOffset + SPH_SURFACE_VERTEX_ROW_INDEX.normalX];
        const ny = compactedRows[rowOffset + SPH_SURFACE_VERTEX_ROW_INDEX.normalY];
        const nz = compactedRows[rowOffset + SPH_SURFACE_VERTEX_ROW_INDEX.normalZ];
        normals[vectorOffset] = nx;
        normals[vectorOffset + 1] = ny;
        normals[vectorOffset + 2] = nz;
        normalMagnitude += Math.abs(nx) + Math.abs(ny) + Math.abs(nz);
      }

      const descriptor = renderDescriptorForSurfaceRecord(sourceSurface, surfaceIndex, {
        materialProperties,
        reactionTable: sphReactionTable,
        materialMap
      });
      const properties = materialPropertiesForSurfaceDescriptor(descriptor, materialProperties);
      const geometry = new Three.BufferGeometry();
      geometry.setAttribute('position', new Three.BufferAttribute(positions, 3));
      geometry.setAttribute('normal', new Three.BufferAttribute(normals, 3));
      geometry.setDrawRange(0, alignedVertexCount);
      if (!(normalMagnitude > 0)) geometry.computeVertexNormals();
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();

      const material = makeSurfaceMaterial(descriptor, properties);
      stabilizeSurfaceMeshMaterialForRenderer(material, {
        descriptor,
        rendererMaterialPolicy: materialRenderPolicy,
        bridgeMode: rendererBridge
      });
      if (material.userData.surfaceMaterialRendererProxy) surfaceMaterialRendererProxyCount += 1;

      const mesh = new Three.Mesh(geometry, material);
      mesh.name = `ulg-sph-three-compact-${descriptor.surfaceKey}`;
      mesh.frustumCulled = false;
      mesh.visible = true;
      mesh.userData.renderMode = 'resident-surface-draw-three-compact';
      mesh.userData.renderSource = 'resident-surface-draw-three-compact-vertices';
      mesh.userData.surfaceKey = descriptor.surfaceKey;
      mesh.userData.materialKey = descriptor.material;
      mesh.userData.renderKey = descriptor.renderKey;
      mesh.userData.phase = descriptor.phase;
      mesh.userData.materialId = Number.isFinite(Number(sourceSurface.materialId))
        ? Math.round(Number(sourceSurface.materialId))
        : null;
      mesh.userData.phaseId = Number.isFinite(Number(sourceSurface.phaseId))
        ? Math.round(Number(sourceSurface.phaseId))
        : null;
      mesh.userData.surfaceIndex = surfaceIndex;
      mesh.userData.surfaceDrawVertexOffset = hasExplicitVertexRange
        ? Math.max(0, Math.round(explicitVertexOffset))
        : null;
      mesh.userData.surfaceDrawVertexCount = alignedVertexCount;
      mesh.userData.surfaceDrawTriangleCount = alignedVertexCount / 3;
      mesh.userData.surfaceDrawSource = surfaceDrawExecution.schema ?? null;
      mesh.userData.optical = mesh.material.userData.optical;
      mesh.userData.surfaceMaterialRendererPolicy = mesh.material.userData.surfaceMaterialRendererPolicy || null;
      mesh.userData.surfaceMaterialRendererProxy = Boolean(mesh.material.userData.surfaceMaterialRendererProxy);
      mesh.userData.surfaceMaterialRendererProxyReason = mesh.material.userData.surfaceMaterialRendererProxyReason || null;
      applySurfaceRenderOrdering(mesh, mesh.material.userData.optical, descriptor);
      group.add(mesh);
      meshes.push(mesh);
      totalVertexCount += alignedVertexCount;
      totalTriangleCount += alignedVertexCount / 3;
      geometryByteLength += positions.byteLength + normals.byteLength;
    }

    if (meshes.length > 0) {
      scene.add(group);
      suppressThreeSurfaceMeshesForResidentOverlay('resident-surface-draw-three-compact-active');
    }
    const status = meshes.length > 0
      ? SPH_THREE_COMPACT_VERTEX_BRIDGE_STATUS
      : 'three-compact-surface-geometry-empty';
    const bridge = {
      schema,
      status,
      rendererBridge,
      visibleRenderSource: meshes.length > 0
        ? 'resident-surface-draw-three-compact-vertices'
        : 'resident-surface-draw-three-compact-empty',
      reason: meshes.length > 0 ? null : 'compact surface vertex readback had no active triangle rows',
      overlayPolicy: resolveSceneResidentSurfaceDrawOverlayPolicy(),
      threeSurfaceGroup: group,
      threeMeshes: meshes,
      threeMeshCount: meshes.length,
      threeGeometryByteLength: geometryByteLength,
      frameCount: 0,
      lastRenderStatus: meshes.length > 0 ? 'three-compact-surface-geometry-submitted' : 'three-compact-surface-geometry-empty',
      drawOrderingPolicy: 'three-scene-render-order-depth-policy',
      drawOrderCount: meshes.length,
      drawOrderSurfaceIndices: meshes.map((mesh) => mesh.userData.surfaceIndex),
      drawOrderIndirectOffsets: [],
      depthPolicy: 'three-managed-depth-buffer',
      depthAttachmentFormat: null,
      depthAttachmentReady: true,
      transparencyCompositeMode: 'three-material-depth-sort',
      oitAccumFormat: null,
      oitRevealFormat: null,
      oitTargetsReady: false,
      lastOpaqueDrawCount: meshes.filter((mesh) => mesh.material?.depthWrite).length,
      lastTransparentDrawCount: meshes.filter((mesh) => !mesh.material?.depthWrite).length,
      opticalRenderSource: 'closure-derived-three-materials',
      opticalRecordCount: opticalGpuTable?.recordCount ?? 0,
      opticalRecordStrideFloats: opticalGpuTable?.recordStrideFloats ?? 0,
      opticalSpectralSampleCount: opticalGpuTable?.spectralSampleCount ?? 0,
      opticalSpectralSampleStrideFloats: opticalGpuTable?.spectralSampleStrideFloats ?? 0,
      materialRenderPolicy,
      materialRendererProxyCount: surfaceMaterialRendererProxyCount,
      temporalSwapPolicy: null,
      retainedPreviousOverlay: false,
      vertexCount: totalVertexCount,
      triangleCount: totalTriangleCount,
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
    if (meshes.length > 0) {
      sphResidentSurfaceDrawRenderBridge = bridge;
      scene.userData.sphResidentSurfaceDrawRenderBridge = bridge;
    }
    return bridge;
  }

  function createSphResidentRenderRowsThreePointBridge({
    decoded,
    renderRowsExecution,
    smoothingLengthM = null,
    bridgeMode = SPH_THREE_RENDER_ROW_POINTS_BRIDGE_MODE
  } = {}) {
    const positionsM = decoded?.positionsM;
    const colorsRgb = decoded?.colorsRgb;
    const schema = 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0';
    const requestedBridgeMode = String(bridgeMode || SPH_THREE_RENDER_ROW_POINTS_BRIDGE_MODE).trim().toLowerCase();
    if (!(positionsM instanceof Float32Array) || positionsM.length < 3) {
      return {
        schema,
        status: 'three-render-row-points-unavailable',
        reason: 'full render-row positions are required for the Three point bridge',
        rendererBridge: requestedBridgeMode,
        visibleRenderSource: 'three-marching-cubes-fallback',
        overlayPolicy: resolveSceneResidentSurfaceDrawOverlayPolicy(),
        scientificValidation: false,
        sphValidation: false,
        surfaceExtractionValidation: false,
        fullPhysicsValidation: false
      };
    }
    const pointCount = Math.floor(positionsM.length / 3);
    const requiredFloats = pointCount * 3;
    const smoothingLength = Number.isFinite(Number(smoothingLengthM)) && Number(smoothingLengthM) > 0
      ? Number(smoothingLengthM)
      : 0.08;
    const requestedSphereBridge = requestedBridgeMode === SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE
      || requestedBridgeMode === 'three-spheres';
    const useSphereBridge = requestedSphereBridge && pointCount <= SPH_THREE_RENDER_ROW_SPHERES_MAX_INSTANCES;
    let rendererBridge = useSphereBridge
      ? SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE
      : SPH_THREE_RENDER_ROW_POINTS_BRIDGE_MODE;
    let bridgeStatus = useSphereBridge
      ? SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_STATUS
      : SPH_THREE_RENDER_ROW_POINTS_BRIDGE_STATUS;
    let visibleRenderSource = useSphereBridge
      ? 'resident-render-rows-three-instanced-spheres'
      : 'resident-render-rows-three-points';
    let renderObject = null;
    let renderReason = requestedSphereBridge && !useSphereBridge
      ? `sphere bridge skipped above ${SPH_THREE_RENDER_ROW_SPHERES_MAX_INSTANCES} render-row instances`
      : null;
    let geometryByteLength = positionsM.byteLength;
    let lastOpaqueDrawCount = 0;
    let lastTransparentDrawCount = 1;
    let transparencyCompositeMode = 'three-points-alpha-depth-sort';
    let drawOrderingPolicy = 'three-points-depth-policy';
    let group = null;
    let bridgeReused = false;
    let bridgeUpdateCount = 0;
    let threeMeshes = null;
    let bridgeMaterialKeys = [];
    let bridgeMaterialSummaries = [];
    let minParticleRadiusM = null;
    let maxParticleRadiusM = null;
    let sphereBridgeTransmissionProxyCount = 0;
    let sphereBridgeFallbackColorCount = 0;
    let sphereBridgeMetallicVisibilityProxyCount = 0;
    let sphereBridgeMaterialRendererProxyCount = 0;
    let sphereBridgeGeometryProxyCount = 0;
    const materialRenderPolicy = resolveSceneSurfaceMaterialRenderPolicy();
    const useThreeWebGpuResidentBridgeMaterialProxy = Boolean(materialRenderPolicy.rendererIsWebGPU);
    const renderRowSphereBridgeContract = resolveRenderRowSphereBridgeContract({
      sphereBridgeUsed: useSphereBridge,
      materialRendererProxy: useThreeWebGpuResidentBridgeMaterialProxy
    });
    const previousBridge = sphResidentSurfaceDrawRenderBridge;

    if (useSphereBridge) {
      const fallbackSphereRadius = Math.max(0.025, Math.min(0.16, smoothingLength * 0.32));
      const rowData = Array.isArray(decoded?.rows) ? decoded.rows : [];
      const groupsBySurface = new Map();
      for (let index = 0; index < pointCount; index += 1) {
        const descriptor = renderDescriptorOf(decoded?.materials?.[index] || rowData[index] || null);
        let entry = groupsBySurface.get(descriptor.surfaceKey);
        if (!entry) {
          entry = { descriptor, indices: [] };
          groupsBySurface.set(descriptor.surfaceKey, entry);
        }
        entry.indices.push(index);
      }
      group = previousBridge?.rendererBridge === SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE
        ? previousBridge.threeSurfaceGroup || null
        : null;
      const previousMeshesBySurfaceKey = new Map();
      let reusedSphereMeshCount = 0;
      let createdSphereMeshCount = 0;
      let disposedSphereMeshCount = 0;
      const disposeSphereMaterial = (material) => {
        if (Array.isArray(material)) {
          for (const item of material) item?.dispose?.();
        } else {
          material?.dispose?.();
        }
      };
      const disposeSphereMesh = (mesh) => {
        if (!mesh) return;
        group?.remove(mesh);
        mesh.geometry?.dispose?.();
        disposeSphereMaterial(mesh.material);
        disposedSphereMeshCount += 1;
      };
      if (group) {
        for (const child of [...group.children]) {
          const key = child?.userData?.surfaceKey;
          if (key && child.isInstancedMesh) previousMeshesBySurfaceKey.set(key, child);
          else disposeSphereMesh(child);
        }
        bridgeReused = true;
        bridgeUpdateCount = Math.max(0, Math.round(Number(previousBridge.updateCount) || 0)) + 1;
      } else {
        group = new Three.Group();
        group.name = 'ulg-sph-resident-render-row-three-spheres';
        group.frustumCulled = false;
        scene.add(group);
      }
      if (previousBridge?.threeSurfaceGroup && previousBridge.threeSurfaceGroup !== group) {
        previousBridge.threeSurfaceGroup.visible = false;
      }
      const temp = new Three.Object3D();
      const meshes = [];
      let transparentGroups = 0;
      let opaqueGroups = 0;
      for (const entry of groupsBySurface.values()) {
        const { descriptor, indices } = entry;
        const surfaceKey = descriptor.surfaceKey || `${descriptor.material || 'unknown'}:${descriptor.phase || 'unknown'}:${descriptor.renderDomainKey || 'domain'}`;
        const properties = materialPropertiesForSurfaceDescriptor(descriptor, currentMaterialProperties);
        const cachedOptics = opticalParamsFromGpuTableRecord(opticalGpuTable, descriptor);
        const nextOptics = cachedOptics || opticalRenderParams(opticalQueryForDescriptor(descriptor, properties));
        const nextMaterialSignature = opticalSignatureForMaterial(nextOptics);
        const bridgeFallbackColorSrgb = averageRenderRowColorSrgb(colorsRgb, indices, descriptor);
        const prepareSphereMaterial = (sourceMaterial) => {
          if (!sourceMaterial) return sourceMaterial;
          sourceMaterial.userData.renderRowSphereMaterialSignature = nextMaterialSignature;
          stabilizeRenderRowSphereBridgeMaterial(sourceMaterial, {
            descriptor,
            fallbackColorSrgb: bridgeFallbackColorSrgb
          });
          if (!useThreeWebGpuResidentBridgeMaterialProxy) return sourceMaterial;
          if (
            sourceMaterial.userData.surfaceMaterialRendererProxyReason
            === 'three-webgpu-render-row-spheres-basic-material-pipeline-proxy'
          ) {
            sphereBridgeMaterialRendererProxyCount += 1;
            return sourceMaterial;
          }
          const proxyMaterial = createThreeWebGpuResidentBridgeMaterialProxy(sourceMaterial, {
            descriptor,
            fallbackColorSrgb: bridgeFallbackColorSrgb,
            bridgeMode: SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE,
            proxyReason: 'three-webgpu-render-row-spheres-basic-material-pipeline-proxy'
          });
          proxyMaterial.userData.renderRowSphereMaterialSignature = nextMaterialSignature;
          if (proxyMaterial.userData.surfaceMaterialRendererProxy) {
            sphereBridgeMaterialRendererProxyCount += 1;
          }
          return proxyMaterial;
        };
        let mesh = previousMeshesBySurfaceKey.get(surfaceKey) || null;
        previousMeshesBySurfaceKey.delete(surfaceKey);
        const instanceCapacity = Math.max(0, Math.round(Number(mesh?.instanceMatrix?.count) || Number(mesh?.count) || 0));
        const canReuseMesh = Boolean(
          mesh?.isInstancedMesh
          && mesh.geometry
          && mesh.material
          && instanceCapacity >= indices.length
        );
        if (!canReuseMesh) {
          if (mesh) disposeSphereMesh(mesh);
          const sphereGeometry = useThreeWebGpuResidentBridgeMaterialProxy
            && typeof Three.OctahedronGeometry === 'function'
            ? new Three.OctahedronGeometry(1, 0)
            : new Three.SphereGeometry(1, 8, 6);
          if (useThreeWebGpuResidentBridgeMaterialProxy) {
            sphereGeometry.userData.threeWebGpuMappedBufferSafeProxy = true;
            sphereBridgeGeometryProxyCount += 1;
          }
          const sourceMaterial = makeSurfaceMaterial(descriptor, properties, nextOptics);
          const material = prepareSphereMaterial(sourceMaterial);
          if (material !== sourceMaterial) sourceMaterial.dispose?.();
          mesh = new Three.InstancedMesh(sphereGeometry, material, indices.length);
          mesh.name = `ulg-sph-three-render-row-spheres-${surfaceKey}`;
          mesh.frustumCulled = false;
          group.add(mesh);
          createdSphereMeshCount += 1;
        } else {
          reusedSphereMeshCount += 1;
        }
        let material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        const previousMaterialSignature = material?.userData?.renderRowSphereMaterialSignature
          || opticalSignatureForMaterial(material?.userData?.optical);
        if (previousMaterialSignature !== nextMaterialSignature) {
          const sourceReplacementMaterial = makeSurfaceMaterial(descriptor, properties, nextOptics);
          const replacementMaterial = prepareSphereMaterial(sourceReplacementMaterial);
          const oldMaterial = mesh.material;
          mesh.material = replacementMaterial;
          disposeSphereMaterial(oldMaterial);
          if (replacementMaterial !== sourceReplacementMaterial) sourceReplacementMaterial.dispose?.();
          material = replacementMaterial;
        } else {
          const preparedMaterial = prepareSphereMaterial(material);
          if (preparedMaterial !== material) {
            const oldMaterial = mesh.material;
            mesh.material = preparedMaterial;
            disposeSphereMaterial(oldMaterial);
            material = preparedMaterial;
          }
        }
        const emissive = emissiveAuthorityValueForSurface(
          decoded?.emissiveByMaterial,
          descriptor
        );
        if (emissive && material.emissive) {
          material.emissive.setRGB(emissive[0], emissive[1], emissive[2], Three.SRGBColorSpace);
          material.emissiveIntensity = sphereEmissiveIntensityForTemperature(
            emissiveAuthorityValueForSurface(
              decoded?.emissiveTemperatureByMaterial,
              descriptor
            )
          );
        } else if (material.emissive) {
          material.emissive.setRGB(0, 0, 0);
          material.emissiveIntensity = 0;
        }
        applySurfaceRenderOrdering(mesh, material.userData.optical, descriptor);
        mesh.count = indices.length;
        mesh.userData.renderMode = SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE;
        mesh.userData.renderSource = visibleRenderSource;
        mesh.userData.surfaceKey = surfaceKey;
        mesh.userData.pointCount = indices.length;
        mesh.userData.materialKey = descriptor.material;
        mesh.userData.renderKey = descriptor.renderKey;
        mesh.userData.phase = descriptor.phase;
        mesh.userData.optical = material.userData.optical;
        mesh.userData.opticalState = descriptor.opticalState || null;
        mesh.userData.opticalStateKey = descriptor.opticalStateKey || 'default';
        mesh.userData.renderDomainId = descriptor.renderDomainId;
        mesh.userData.renderDomainKey = descriptor.renderDomainKey;
        mesh.userData.renderRowSphereTransmissionProxy = Boolean(material.userData.renderRowSphereTransmissionProxy);
        mesh.userData.renderRowSpherePreservedTransmission =
          Boolean(material.userData.renderRowSpherePreservedTransmission);
        mesh.userData.renderRowSphereFallbackColor = material.userData.renderRowSphereFallbackColor || null;
        mesh.userData.renderRowSphereFallbackReason = material.userData.renderRowSphereFallbackReason || null;
        mesh.userData.renderRowSphereMetallicVisibilityProxy =
          Boolean(material.userData.renderRowSphereMetallicVisibilityProxy);
        mesh.userData.renderRowSphereMetallicDisplayProxy =
          Boolean(material.userData.renderRowSphereMetallicDisplayProxy);
        mesh.userData.surfaceMaterialRendererProxy = Boolean(material.userData.surfaceMaterialRendererProxy);
        mesh.userData.surfaceMaterialRendererProxyReason = material.userData.surfaceMaterialRendererProxyReason || null;
        mesh.userData.renderRowSphereGeometryProxy = Boolean(mesh.geometry?.userData?.threeWebGpuMappedBufferSafeProxy);
        mesh.userData.renderRowSphereSizingMode = renderRowSphereBridgeContract.sphereBridgeSizingMode;
        mesh.userData.renderRowSpherePbrMaterialSource =
          renderRowSphereBridgeContract.sphereBridgePbrMaterialSource;
        mesh.userData.renderRowSphereClosurePbr =
          renderRowSphereBridgeContract.sphereBridgeClosurePbr;
        if (material.userData.renderRowSphereTransmissionProxy) sphereBridgeTransmissionProxyCount += 1;
        if (material.userData.renderRowSphereFallbackColor) sphereBridgeFallbackColorCount += 1;
        if (material.userData.renderRowSphereMetallicVisibilityProxy) sphereBridgeMetallicVisibilityProxyCount += 1;
        const materialSummary = summarizeRenderRowSphereBridgeMaterial(mesh, material);
        if (materialSummary) bridgeMaterialSummaries.push(materialSummary);
        let groupMinRadius = Number.POSITIVE_INFINITY;
        let groupMaxRadius = Number.NEGATIVE_INFINITY;
        for (let localIndex = 0; localIndex < indices.length; localIndex += 1) {
          const index = indices[localIndex];
          const offset = index * 3;
          const rowRadius = Number(rowData[index]?.particleRadiusM);
          const particleRadius = Number.isFinite(rowRadius) && rowRadius > 0
            ? rowRadius
            : fallbackSphereRadius;
          groupMinRadius = Math.min(groupMinRadius, particleRadius);
          groupMaxRadius = Math.max(groupMaxRadius, particleRadius);
          minParticleRadiusM = minParticleRadiusM == null
            ? particleRadius
            : Math.min(minParticleRadiusM, particleRadius);
          maxParticleRadiusM = maxParticleRadiusM == null
            ? particleRadius
            : Math.max(maxParticleRadiusM, particleRadius);
          temp.position.set(positionsM[offset], positionsM[offset + 1], positionsM[offset + 2]);
          temp.scale.setScalar(particleRadius);
          temp.updateMatrix();
          mesh.setMatrixAt(localIndex, temp.matrix);
        }
        temp.scale.setScalar(1);
        mesh.instanceMatrix.needsUpdate = true;
        mesh.userData.sphereRadiusM = Number.isFinite(groupMaxRadius) ? groupMaxRadius : fallbackSphereRadius;
        mesh.userData.minParticleRadiusM = Number.isFinite(groupMinRadius) ? groupMinRadius : fallbackSphereRadius;
        mesh.userData.maxParticleRadiusM = Number.isFinite(groupMaxRadius) ? groupMaxRadius : fallbackSphereRadius;
        mesh.computeBoundingSphere?.();
        meshes.push(mesh);
        bridgeMaterialKeys.push(descriptor.material || descriptor.renderKey || 'unknown');
        geometryByteLength += (
          mesh.geometry?.attributes?.position?.array?.byteLength || 0
        ) + indices.length * 16 * Float32Array.BYTES_PER_ELEMENT;
        if (material.transparent || material.depthWrite === false) transparentGroups += 1;
        else opaqueGroups += 1;
      }
      for (const staleMesh of previousMeshesBySurfaceKey.values()) disposeSphereMesh(staleMesh);
      threeMeshes = meshes;
      renderObject = meshes[0] || null;
      lastOpaqueDrawCount = opaqueGroups;
      lastTransparentDrawCount = transparentGroups;
      transparencyCompositeMode = 'three-instanced-spheres-material-pbr-depth-buffer';
      drawOrderingPolicy = 'three-instanced-spheres-material-pbr-depth-policy';
      group.userData.sphereBridgeTransmissionProxyCount = sphereBridgeTransmissionProxyCount;
      group.userData.sphereBridgeFallbackColorCount = sphereBridgeFallbackColorCount;
      group.userData.sphereBridgeMetallicVisibilityProxyCount = sphereBridgeMetallicVisibilityProxyCount;
      group.userData.sphereBridgeMaterialRendererProxyCount = sphereBridgeMaterialRendererProxyCount;
      group.userData.sphereBridgeGeometryProxyCount = sphereBridgeGeometryProxyCount;
      group.userData.sphereBridgeReusedMeshCount = reusedSphereMeshCount;
      group.userData.sphereBridgeCreatedMeshCount = createdSphereMeshCount;
      group.userData.sphereBridgeDisposedMeshCount = disposedSphereMeshCount;
      group.userData.sphereBridgeMaterialSummaries = bridgeMaterialSummaries;
    } else {
      let positions = null;
      let colors = null;
      let geometry = null;
      let points = null;
      const previousPoints = previousBridge?.rendererBridge === SPH_THREE_RENDER_ROW_POINTS_BRIDGE_MODE
        ? previousBridge?.threeMeshes?.[0]
        : null;
      const previousGeometry = previousPoints?.geometry || null;
      const previousPosition = previousGeometry?.getAttribute?.('position') || null;
      const previousColor = previousGeometry?.getAttribute?.('color') || null;
      if (
        previousPoints?.isPoints
        && previousPosition?.array instanceof Float32Array
        && previousColor?.array instanceof Float32Array
        && previousPosition.array.length >= requiredFloats
        && previousColor.array.length >= requiredFloats
      ) {
        points = previousPoints;
        geometry = previousGeometry;
        positions = previousPosition.array;
        colors = previousColor.array;
        group = previousBridge.threeSurfaceGroup || null;
        bridgeReused = true;
        bridgeUpdateCount = Math.max(0, Math.round(Number(previousBridge.updateCount) || 0)) + 1;
      } else {
        positions = new Float32Array(requiredFloats);
        colors = new Float32Array(requiredFloats);
        geometry = new Three.BufferGeometry();
        geometry.setAttribute('position', new Three.BufferAttribute(positions, 3));
        geometry.setAttribute('color', new Three.BufferAttribute(colors, 3));
      }
      positions.set(positionsM.subarray(0, requiredFloats), 0);
      if (positions.length > requiredFloats) positions.fill(0, requiredFloats);
      if (colorsRgb instanceof Float32Array && colorsRgb.length >= requiredFloats) {
        colors.set(colorsRgb.subarray(0, requiredFloats), 0);
      } else {
        for (let index = 0; index < pointCount; index += 1) {
          const offset = index * 3;
          colors[offset] = 0.25;
          colors[offset + 1] = 0.55;
          colors[offset + 2] = 1.0;
        }
      }
      if (colors.length > requiredFloats) colors.fill(0, requiredFloats);
      geometryByteLength += colors.byteLength;
      const positionAttribute = geometry.getAttribute('position');
      const colorAttribute = geometry.getAttribute('color');
      positionAttribute.needsUpdate = true;
      colorAttribute.needsUpdate = true;
      geometry.setDrawRange(0, pointCount);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      if (!points) {
        const pointSize = Math.max(0.025, Math.min(0.18, smoothingLength * 0.45));
        const material = new Three.PointsMaterial({
          size: pointSize,
          sizeAttenuation: true,
          vertexColors: true,
          transparent: true,
          opacity: 0.82,
          depthWrite: false,
          depthTest: true
        });
        material.userData.optical = {
          alpha: material.opacity,
          transparencyClassId: 1,
          depthWriteFlag: 0
        };
        points = new Three.Points(geometry, material);
        points.name = 'ulg-sph-three-render-row-points';
        points.frustumCulled = false;
        points.renderOrder = 1200;
      }
      points.userData.renderMode = SPH_THREE_RENDER_ROW_POINTS_BRIDGE_MODE;
      points.userData.renderSource = visibleRenderSource;
      points.userData.pointCount = pointCount;
      renderObject = points;
      threeMeshes = [points];
    }
    if (!group) {
      group = new Three.Group();
      group.name = useSphereBridge
        ? 'ulg-sph-resident-render-row-three-spheres'
        : 'ulg-sph-resident-render-row-three-points';
      group.frustumCulled = false;
      if (renderObject) group.add(renderObject);
      scene.add(group);
    } else if (renderObject && renderObject.parent !== group) {
      group.add(renderObject);
    }
    group.visible = true;
    suppressThreeSurfaceMeshesForResidentOverlay('resident-render-row-three-points-active');
    const bridge = bridgeReused && previousBridge ? previousBridge : {};
    Object.assign(bridge, {
      schema,
      status: bridgeStatus,
      rendererBridge,
      visibleRenderSource,
      reason: renderReason,
      overlayPolicy: resolveSceneResidentSurfaceDrawOverlayPolicy(),
      threeSurfaceGroup: group,
      threeMeshes: threeMeshes || (renderObject ? [renderObject] : []),
      threeMeshCount: (threeMeshes || (renderObject ? [renderObject] : [])).length,
      threeGeometryByteLength: geometryByteLength,
      frameCount: 0,
      lastRenderStatus: useSphereBridge
        ? 'three-render-row-spheres-submitted'
        : 'three-render-row-points-submitted',
      drawOrderingPolicy,
      drawOrderCount: Math.max(1, (threeMeshes || []).length),
      drawOrderSurfaceIndices: [],
      drawOrderIndirectOffsets: [],
      depthPolicy: 'three-managed-depth-buffer',
      depthAttachmentFormat: null,
      depthAttachmentReady: true,
      transparencyCompositeMode,
      oitAccumFormat: null,
      oitRevealFormat: null,
      oitTargetsReady: false,
      lastOpaqueDrawCount,
      lastTransparentDrawCount,
      opticalRenderSource: useSphereBridge
        ? (useThreeWebGpuResidentBridgeMaterialProxy
          ? 'render-row-material-webgpu-basic-proxy'
          : 'render-row-material-pbr')
        : 'render-row-vertex-colors',
      opticalRecordCount: opticalGpuTable?.recordCount ?? 0,
      opticalRecordStrideFloats: opticalGpuTable?.recordStrideFloats ?? 0,
      opticalSpectralSampleCount: opticalGpuTable?.spectralSampleCount ?? 0,
      opticalSpectralSampleStrideFloats: opticalGpuTable?.spectralSampleStrideFloats ?? 0,
      materialRenderPolicy,
      temporalSwapPolicy: null,
      retainedPreviousOverlay: false,
      vertexCount: pointCount,
      triangleCount: 0,
      pointCount,
      particleRenderMode: renderRowSphereBridgeContract.particleRenderMode,
      sphereBridgeRequested: requestedSphereBridge,
      sphereBridgeUsed: useSphereBridge,
      sphereBridgeSizingMode: renderRowSphereBridgeContract.sphereBridgeSizingMode,
      sphereBridgeVariableSize: renderRowSphereBridgeContract.sphereBridgeVariableSize,
      sphereBridgePbrMaterialSource: renderRowSphereBridgeContract.sphereBridgePbrMaterialSource,
      sphereBridgeClosurePbr: renderRowSphereBridgeContract.sphereBridgeClosurePbr,
      pointsVertexColorOnly: renderRowSphereBridgeContract.pointsVertexColorOnly,
      sphereBridgeMaxInstances: SPH_THREE_RENDER_ROW_SPHERES_MAX_INSTANCES,
      sphereBridgeMaterialKeys: bridgeMaterialKeys,
      sphereBridgeMaterialSummaries: bridgeMaterialSummaries,
      sphereBridgeTransmissionProxyCount,
      sphereBridgeFallbackColorCount,
      sphereBridgeMetallicVisibilityProxyCount,
      sphereBridgeMaterialRendererProxyCount,
      sphereBridgeGeometryProxyCount,
      sphereBridgeReusedMeshCount: useSphereBridge
        ? (group?.userData?.sphereBridgeReusedMeshCount ?? 0)
        : 0,
      sphereBridgeCreatedMeshCount: useSphereBridge
        ? (group?.userData?.sphereBridgeCreatedMeshCount ?? 0)
        : 0,
      sphereBridgeDisposedMeshCount: useSphereBridge
        ? (group?.userData?.sphereBridgeDisposedMeshCount ?? 0)
        : 0,
      minParticleRadiusM,
      maxParticleRadiusM,
      renderRowsReadback: Boolean(renderRowsExecution?.renderRowsReadback),
      engineIntegration: 'three-renderer-owned-scene-object',
      threeRenderBridgeReused: bridgeReused,
      updateCount: bridgeUpdateCount,
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    });
    sphResidentSurfaceDrawRenderBridge = bridge;
    scene.userData.sphResidentSurfaceDrawRenderBridge = bridge;
    return bridge;
  }

  function createSphResidentRenderRowsWebGpuOverlayBridge(...args) {
    return createSphResidentRenderRowsWebGpuOverlayBridgeRecord(candidateCommitSchedulerCtx, ...args);
  }

  function summarizeThreeCompactSurfaceVertexRows(compactedRows, surfaces = []) {
    return summarizeThreeCompactSurfaceVertexRowsHelper(compactedRows, surfaces, {
      surfaceVertexRowIndex: SPH_SURFACE_VERTEX_ROW_INDEX
    });
  }

  function createSphSurfaceDrawExecutionFromSurfaceVertices(surfaceVerticesExecution) {
    return createSphSurfaceDrawExecutionFromSurfaceVerticesHelper(surfaceVerticesExecution, {
      readbackMode: RESIDENT_FULL_READBACK_MODE,
      surfaceVertexRowIndex: SPH_SURFACE_VERTEX_ROW_INDEX
    });
  }

  function createSphResidentSurfaceDrawThreeWebGpuBufferBridge({
    surfaceDrawExecution,
    materialProperties = currentMaterialProperties,
    rendererCapability = null
  } = {}) {
    const schema = 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0';
    const rendererBridge = SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE;
    const capability = rendererCapability || resolveResidentExtensionSurfaceRendererCapability({
      renderer,
      renderBridgeMode: rendererBridge,
      readbackMode: RESIDENT_NO_FULL_READBACK_MODE
    });
    if (!capability.visibleNoReadbackSupported) {
      return {
        schema,
        status: 'three-webgpu-surface-buffers-unavailable',
        reason: capability.reason || 'Three WebGPU same-device buffer geometry is unavailable',
        rendererBridge,
        visibleRenderSource: 'webgpu-marching-cubes-extension-same-device-surface',
        overlayPolicy: resolveSceneResidentSurfaceDrawOverlayPolicy(),
        scientificValidation: false,
        sphValidation: false,
        surfaceExtractionValidation: false,
        fullPhysicsValidation: false
      };
    }
    const vertexRowsBuffer = surfaceDrawExecution?.compactedVertexRowsBuffer || null;
    const vertexRowsBufferByteLength = Math.max(0, Math.round(Number(
      surfaceDrawExecution?.compactedVertexRowsBufferByteLength
    ) || 0));
    const rowStride = SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS;
    const sourceVertexRowCount = Math.max(
      0,
      Math.floor(Number(
        surfaceDrawExecution?.sourceVertexRowCount
          ?? surfaceDrawExecution?.vertexCount
          ?? (vertexRowsBufferByteLength / (rowStride * Float32Array.BYTES_PER_ELEMENT))
      ) || 0)
    );
    if (!vertexRowsBuffer || sourceVertexRowCount < 3) {
      return {
        schema,
        status: 'three-webgpu-surface-buffers-unavailable',
        reason: 'retained compact vertex row GPUBuffer with at least one triangle is required',
        rendererBridge,
        visibleRenderSource: 'webgpu-marching-cubes-extension-same-device-surface',
        overlayPolicy: resolveSceneResidentSurfaceDrawOverlayPolicy(),
        scientificValidation: false,
        sphValidation: false,
        surfaceExtractionValidation: false,
        fullPhysicsValidation: false
      };
    }

    const positionBinding = createThreeWebGpuExternalInterleavedBufferAttribute({
      renderer,
      buffer: vertexRowsBuffer,
      count: sourceVertexRowCount,
      stride: rowStride,
      itemSize: 3,
      offset: SPH_SURFACE_VERTEX_ROW_INDEX.positionXM,
      name: 'position'
    });
    const useExternalNormalAttribute = false;
    const normalBinding = useExternalNormalAttribute ? {
      attribute: new Three.InterleavedBufferAttribute(
        positionBinding.interleavedBuffer,
        3,
        SPH_SURFACE_VERTEX_ROW_INDEX.normalX,
        false
      )
    } : null;
    if (normalBinding) normalBinding.attribute.name = 'normal';

    const drawRecords = resolveThreeWebGpuSurfaceBufferDrawRecords({
      surfaceDrawExecution,
      rowStride
    });
    const aggregateIndirectBuffer = surfaceDrawExecution?.drawAggregateIndirectRowsBuffer || null;
    const aggregateIndirectBinding = (
      SPH_THREE_WEBGPU_SURFACE_BUFFER_INDIRECT_RUNTIME_VALIDATED
      &&
      drawRecords.conservativeNoReadbackDrawRange
      && surfaceDrawExecution?.drawAggregateIndirectRowsBufferRetained
      && surfaceDrawExecution?.surfaceDrawGpuOnlyAggregateIndirectReady
      && aggregateIndirectBuffer
    )
      ? createThreeWebGpuExternalIndirectBufferAttribute({
        renderer,
        buffer: aggregateIndirectBuffer,
        itemSize: SPH_GPU_RENDER_SURFACE_DRAW_INDIRECT_UINTS,
        name: 'ulg-sph-surface-draw-aggregate-indirect'
      })
      : null;
    const sourceSurfaces = drawRecords.records;
    const materialMap = buildSphRenderMaterialMap(materialProperties || {}, sphReactionTable);
    const materialRenderPolicy = resolveSceneSurfaceMaterialRenderPolicy();
    const group = new Three.Group();
    group.name = 'ulg-sph-resident-surface-draw-three-webgpu-buffers';
    group.frustumCulled = false;
    const meshes = [];
    let totalVertexCount = 0;
    let totalTriangleCount = 0;
    let opaqueDrawCount = 0;
    let transparentDrawCount = 0;
    let surfaceMaterialRendererProxyCount = 0;
    const fallbackCenter = new Three.Vector3(dims[0] * 0.5, dims[1] * 0.5, dims[2] * 0.5);
    const fallbackRadius = Math.max(1e-6, Math.hypot(dims[0], dims[1], dims[2]) * 0.5);

    for (let recordIndex = 0; recordIndex < sourceSurfaces.length; recordIndex += 1) {
      const sourceSurface = sourceSurfaces[recordIndex] || {};
      const vertexOffset = Math.max(0, Math.floor(Number(sourceSurface.vertexOffset) || 0));
      const requestedVertexCount = Math.max(0, Math.floor(Number(sourceSurface.vertexCount) || 0));
      const vertexCount = Math.min(sourceVertexRowCount - vertexOffset, requestedVertexCount);
      const alignedVertexCount = vertexCount - (vertexCount % 3);
      if (alignedVertexCount < 3) continue;

      const descriptor = renderDescriptorForSurfaceRecord(sourceSurface, recordIndex, {
        materialProperties,
        reactionTable: sphReactionTable,
        materialMap
      });
      const properties = materialPropertiesForSurfaceDescriptor(descriptor, materialProperties);
      const geometry = new Three.BufferGeometry();
      geometry.setAttribute('position', positionBinding.attribute);
      if (normalBinding) geometry.setAttribute('normal', normalBinding.attribute);
      if (aggregateIndirectBinding && drawRecords.conservativeNoReadbackDrawRange) {
        geometry.setIndirect(aggregateIndirectBinding.attribute, 0);
      }
      geometry.setDrawRange(vertexOffset, alignedVertexCount);
      const boundsCenter = Array.isArray(sourceSurface.boundsCenterM)
        ? new Three.Vector3(
          Number(sourceSurface.boundsCenterM[0]) || 0,
          Number(sourceSurface.boundsCenterM[1]) || 0,
          Number(sourceSurface.boundsCenterM[2]) || 0
        )
        : fallbackCenter.clone();
      const boundsRadius = Number.isFinite(Number(sourceSurface.boundsRadiusM)) && Number(sourceSurface.boundsRadiusM) > 0
        ? Number(sourceSurface.boundsRadiusM)
        : fallbackRadius;
      geometry.boundingSphere = new Three.Sphere(boundsCenter.clone(), boundsRadius);
      geometry.boundingBox = new Three.Box3(
        boundsCenter.clone().subScalar(boundsRadius),
        boundsCenter.clone().addScalar(boundsRadius)
      );

      let material = makeSurfaceMaterial(descriptor, properties);
      stabilizeSurfaceMeshMaterialForRenderer(material, {
        descriptor,
        rendererMaterialPolicy: materialRenderPolicy,
        bridgeMode: rendererBridge
      });
      material = createThreeWebGpuSurfaceBufferMaterialProxy(material, {
        descriptor
      });
      if (material.userData.surfaceMaterialRendererProxy) surfaceMaterialRendererProxyCount += 1;

      const mesh = new Three.Mesh(geometry, material);
      mesh.name = `ulg-sph-three-webgpu-buffers-${descriptor.surfaceKey}`;
      mesh.frustumCulled = false;
      mesh.visible = true;
      mesh.userData.renderMode = 'resident-surface-draw-three-webgpu-buffers';
      mesh.userData.renderSource = 'resident-surface-draw-three-webgpu-external-buffer';
      mesh.userData.surfaceKey = descriptor.surfaceKey;
      mesh.userData.materialKey = descriptor.material;
      mesh.userData.renderKey = descriptor.renderKey;
      mesh.userData.phase = descriptor.phase;
      mesh.userData.materialId = Number.isFinite(Number(sourceSurface.materialId))
        ? Math.round(Number(sourceSurface.materialId))
        : null;
      mesh.userData.phaseId = Number.isFinite(Number(sourceSurface.phaseId))
        ? Math.round(Number(sourceSurface.phaseId))
        : null;
      mesh.userData.surfaceIndex = Math.max(0, Math.round(Number(sourceSurface.surfaceIndex ?? recordIndex) || 0));
      mesh.userData.surfaceDrawVertexOffset = vertexOffset;
      mesh.userData.surfaceDrawVertexCount = alignedVertexCount;
      mesh.userData.surfaceDrawTriangleCount = alignedVertexCount / 3;
      mesh.userData.surfaceDrawIndirect = Boolean(aggregateIndirectBinding && drawRecords.conservativeNoReadbackDrawRange);
      mesh.userData.surfaceDrawSource = surfaceDrawExecution.schema ?? null;
      mesh.userData.gpuBufferGeometry = true;
      mesh.userData.optical = mesh.material.userData.optical;
      mesh.userData.surfaceMaterialRendererPolicy = mesh.material.userData.surfaceMaterialRendererPolicy || null;
      mesh.userData.surfaceMaterialRendererProxy = Boolean(mesh.material.userData.surfaceMaterialRendererProxy);
      mesh.userData.surfaceMaterialRendererProxyReason = mesh.material.userData.surfaceMaterialRendererProxyReason || null;
      applySurfaceRenderOrdering(mesh, mesh.material.userData.optical, descriptor);
      if (mesh.material?.depthWrite) opaqueDrawCount += 1;
      else transparentDrawCount += 1;
      group.add(mesh);
      meshes.push(mesh);
      totalVertexCount += alignedVertexCount;
      totalTriangleCount += alignedVertexCount / 3;
    }

    if (meshes.length > 0) {
      scene.add(group);
      suppressThreeSurfaceMeshesForResidentOverlay('resident-surface-draw-three-webgpu-buffers-active');
    }
    const status = meshes.length > 0
      ? SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_STATUS
      : 'three-webgpu-surface-buffers-empty';
    const bridge = {
      schema,
      status,
      rendererBridge,
      visibleRenderSource: meshes.length > 0
        ? 'resident-surface-draw-three-webgpu-external-buffer'
        : 'resident-surface-draw-three-webgpu-external-buffer-empty',
      reason: meshes.length > 0 ? null : 'retained surface draw metadata had no active triangle rows',
      overlayPolicy: resolveSceneResidentSurfaceDrawOverlayPolicy(),
      threeSurfaceGroup: group,
      threeMeshes: meshes,
      threeMeshCount: meshes.length,
      threeGeometryByteLength: 0,
      externalGpuBufferGeometry: true,
      externalGpuBufferByteLength: vertexRowsBufferByteLength,
      externalGpuBufferVertexRowStrideFloats: rowStride,
      externalGpuBufferNormalAttribute: Boolean(normalBinding),
      externalGpuBufferNormalAttributeDisabledReason: normalBinding
        ? null
        : 'Three WebGPU surface-buffer diagnostic uses unlit basic material and omits external normals until pipeline validation passes',
      externalGpuBufferIndirect: Boolean(aggregateIndirectBinding),
      externalGpuBufferIndirectRuntimeValidated: SPH_THREE_WEBGPU_SURFACE_BUFFER_INDIRECT_RUNTIME_VALIDATED,
      externalGpuBufferIndirectDisabledReason: SPH_THREE_WEBGPU_SURFACE_BUFFER_INDIRECT_RUNTIME_VALIDATED
        ? null
        : 'Three WebGPU indirect storage draw binding is disabled until browser console and pixel validation pass',
      externalGpuBufferIndirectByteLength: aggregateIndirectBinding
        ? (surfaceDrawExecution?.drawAggregateIndirectRowsBufferByteLength ?? 0)
        : 0,
      conservativeNoReadbackDrawRange: Boolean(drawRecords.conservativeNoReadbackDrawRange),
      conservativeNoReadbackDrawRangeUsesIndirect: Boolean(
        drawRecords.conservativeNoReadbackDrawRange
        && aggregateIndirectBinding
      ),
      drawRecordsStatus: drawRecords.status,
      drawRecordsReason: drawRecords.reason,
      aggregateVertexCount: drawRecords.aggregateVertexCount,
      frameCount: 0,
      lastRenderStatus: meshes.length > 0
        ? 'three-webgpu-surface-buffers-submitted'
        : 'three-webgpu-surface-buffers-empty',
      drawOrderingPolicy: drawRecords.conservativeNoReadbackDrawRange
        ? 'three-webgpu-external-buffer-conservative-aggregate-draw-range'
        : 'three-webgpu-external-buffer-scene-render-order',
      drawOrderCount: meshes.length,
      drawOrderSurfaceIndices: meshes.map((mesh) => mesh.userData.surfaceIndex),
      drawOrderIndirectOffsets: [],
      depthPolicy: 'three-webgpu-managed-depth-buffer',
      depthAttachmentFormat: null,
      depthAttachmentReady: true,
      transparencyCompositeMode: 'three-webgpu-material-depth-sort',
      oitAccumFormat: null,
      oitRevealFormat: null,
      oitTargetsReady: false,
      lastOpaqueDrawCount: opaqueDrawCount,
      lastTransparentDrawCount: transparentDrawCount,
      opticalRenderSource: 'closure-derived-three-materials',
      opticalRecordCount: opticalGpuTable?.recordCount ?? 0,
      opticalRecordStrideFloats: opticalGpuTable?.recordStrideFloats ?? 0,
      opticalSpectralSampleCount: opticalGpuTable?.spectralSampleCount ?? 0,
      opticalSpectralSampleStrideFloats: opticalGpuTable?.spectralSampleStrideFloats ?? 0,
      materialRenderPolicy,
      materialRendererProxyCount: surfaceMaterialRendererProxyCount,
      temporalSwapPolicy: null,
      retainedPreviousOverlay: false,
      vertexCount: totalVertexCount,
      triangleCount: totalTriangleCount,
      scientificValidation: false,
      sphValidation: false,
      surfaceExtractionValidation: false,
      fullPhysicsValidation: false
    };
    if (meshes.length > 0) {
      sphResidentSurfaceDrawRenderBridge = bridge;
      scene.userData.sphResidentSurfaceDrawRenderBridge = bridge;
    }
    return bridge;
  }

  function compactPositionCameraUniformPayload({
    viewProjection,
    inverseViewProjection,
    compactPositionDrawState,
    cameraPosition = null,
    lightingProfile = SPH_SCENE_LIGHTING_PROFILES.normal
  } = {}) {
    return compactPositionCameraUniformPayloadHelper({
      viewProjection,
      inverseViewProjection,
      compactPositionDrawState,
      cameraPosition,
      lightingProfile
    });
  }

  function resolveNativeSurfaceDrawInput(surfaceDrawExecution = {}) {
    const successorSurfaceAdmission =
      schroederNativeSurfaceDrawAdmissionRecords.get(surfaceDrawExecution)
      ?? null;
    const successorSurfaceLineageReady =
      validateSchroederNativeSurfaceDrawForFrame(surfaceDrawExecution);
    return resolveNativeSurfaceDrawInputHelper(surfaceDrawExecution, {
      successorSurfaceAdmission,
      successorSurfaceLineageReady,
      validateTemperatureAttachment:
        validateSchroederNativeSurfaceTemperatureAttachment,
      checkNormalPrefix: packedNormalRowsCoverCompactPositionPrefix
    });
  }

  function createSphResidentSurfaceDrawNativeWebGpuConsumerBridge({
    surfaceDrawExecution,
    rendererCapability = null
  } = {}) {
    const schema = 'peercompute.ulg.sph-resident-surface-draw-render-bridge.v0';
    const rendererBridge = SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE;
    if (!rendererCapability?.nativeSurfaceConsumerSupported) {
      return {
        schema,
        status: 'native-webgpu-surface-consumer-unavailable',
        reason: rendererCapability?.reason || 'native WebGPU surface consumer is not runtime validated',
        rendererBridge,
        visibleRenderSource: 'resident-surface-draw-native-webgpu-consumer',
        overlayPolicy: resolveSceneResidentSurfaceDrawOverlayPolicy(),
        engineIntegration: 'native-webgpu-engine-main-canvas-no-overlay',
        scientificValidation: false,
        sphValidation: false,
        surfaceExtractionValidation: false,
        fullPhysicsValidation: false
      };
    }
    const nativeInput = resolveNativeSurfaceDrawInput(surfaceDrawExecution);
    if (!nativeInput.buffer || nativeInput.sourceVertexRowCount < 3) {
      return {
        schema,
        status: 'native-webgpu-surface-consumer-unavailable',
        reason: 'retained ULG surface vertex rows or compact marching-cubes position rows with at least one triangle are required',
        rendererBridge,
        visibleRenderSource: 'resident-surface-draw-native-webgpu-consumer',
        overlayPolicy: resolveSceneResidentSurfaceDrawOverlayPolicy(),
        engineIntegration: 'native-webgpu-engine-main-canvas-no-overlay',
        scientificValidation: false,
        sphValidation: false,
        surfaceExtractionValidation: false,
        fullPhysicsValidation: false
      };
    }
    const nativeConsumer = renderer.userData?.sphNativeWebGpuSurfaceConsumer || null;
    return createSphResidentSurfaceDrawRenderBridge({
      device: nativeConsumer?.device || nativeConsumer?.gpuDevice || null,
      surfaceDrawExecution,
      nativeConsumer
    });
  }

  function createSphResidentSurfaceDrawRenderBridge({
    device,
    surfaceDrawExecution,
    nativeConsumer = null
  } = {}) {
    return buildSphResidentSurfaceDrawRenderBridge({
      device,
      surfaceDrawExecution,
      nativeConsumer,
      navigatorRef,
      previousBridge: sphResidentSurfaceDrawRenderBridge,
      opticalGpuTable,
      currentMaterialProperties,
      enableNativeSurfacePixelValidation,
      resolveOverlayPolicyFn: resolveSceneResidentSurfaceDrawOverlayPolicy,
      resolveNativeDrawInputFn: resolveNativeSurfaceDrawInput,
      ensureOverlayCanvasFn: ensureSphResidentSurfaceDrawOverlayCanvas,
      resizeOverlayCanvasFn: resizeSphResidentSurfaceDrawOverlayCanvas,
      opticalGpuTableBindingLayoutSignatureFn: opticalGpuTableBindingLayoutSignature,
      retryPendingProvisionalResourceReceiptFn: retrySphNativeSurfacePendingProvisionalResourceReceipt,
      canReuseNativeBridgeFn: canReuseSphNativeSurfaceDrawRenderBridge,
      opticalGpuTableBufferContentsEqualFn: opticalGpuTableBufferContentsEqual,
      residentSurfaceDrawOrderFn: residentSurfaceDrawOrder,
      residentSurfaceCameraPositionMFn: residentSurfaceCameraPositionM,
      compactResidentSurfaceDrawSurfacesFn: compactResidentSurfaceDrawSurfaces,
      resolveNativeSurfaceDebugModeFn: resolveSphNativeWebGpuSurfaceConsumerDebugMode,
      backgroundClearValueFn: residentSurfaceDrawBackgroundClearValue,
      stageRenderBridgeCandidateFn: stageSphNativeSurfaceRenderBridgeCandidate,
      nativeConsumerBridgeMode: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
      nativeConsumerBridgeStatus: SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_STATUS,
      nativeCanvasUsage: SPH_NATIVE_WEBGPU_SURFACE_CANVAS_USAGE,
      depthFormat: SPH_RESIDENT_SURFACE_DRAW_DEPTH_FORMAT,
      refractionBackfaceDepthFormat: SPH_RESIDENT_SURFACE_REFRACTION_BACKFACE_DEPTH_FORMAT,
      temporalSwapPolicy: SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY,
      gpuTextureUsage: GPU_TEXTURE_USAGE,
      gpuBufferUsage: GPU_BUFFER_USAGE,
      gpuShaderStage: GPU_SHADER_STAGE
    });
  }

  let nativeWebGpuSurfaceConsumerRaf = null;
  let nativeWebGpuSurfaceConsumerRafHost = null;

  function scheduleSphNativeWebGpuSurfaceConsumerFrame({
    reason = 'native-webgpu-surface-consumer-raf'
  } = {}) {
    const bridge = sphResidentSurfaceDrawRenderBridge;
    const rafHost = container.ownerDocument?.defaultView || globalThis;
    if (bridge) bridge.lastNativeSurfaceConsumerRafScheduleReason = reason;
    if (bridge?.rendererBridge !== SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE) {
      if (bridge) bridge.nativeSurfaceConsumerRafBlockedReason = 'non-native-surface-consumer-bridge';
      return;
    }
    if (
      !running
    ) {
      bridge.nativeSurfaceConsumerRafBlockedReason = 'scene-not-running';
      return;
    }
    if (nativeWebGpuSurfaceConsumerRaf != null) {
      bridge.nativeSurfaceConsumerRafBlockedReason = 'raf-already-pending';
      bridge.nativeSurfaceConsumerRafSustain = true;
      return;
    }
    if (typeof rafHost?.requestAnimationFrame !== 'function') {
      bridge.nativeSurfaceConsumerRafBlockedReason = 'request-animation-frame-unavailable';
      return;
    }
    bridge.nativeSurfaceConsumerRafSustain = true;
    bridge.nativeSurfaceConsumerRafBlockedReason = null;
    bridge.lastNativeSurfaceConsumerRafReason = reason;
    nativeWebGpuSurfaceConsumerRafHost = rafHost;
    nativeWebGpuSurfaceConsumerRaf = rafHost.requestAnimationFrame(() => {
      nativeWebGpuSurfaceConsumerRaf = null;
      nativeWebGpuSurfaceConsumerRafHost = null;
      if (!running || sphResidentSurfaceDrawRenderBridge !== bridge) return;
      renderSphResidentSurfaceDrawOverlay({ reason });
      if (bridge.nativeSurfaceConsumerContinuousRaf === true) {
        scheduleSphNativeWebGpuSurfaceConsumerFrame({ reason });
      }
    });
  }

  function cancelSphNativeWebGpuSurfaceConsumerFrame() {
    if (nativeWebGpuSurfaceConsumerRaf == null) return;
    const rafHost = nativeWebGpuSurfaceConsumerRafHost || container.ownerDocument?.defaultView || globalThis;
    rafHost.cancelAnimationFrame?.(nativeWebGpuSurfaceConsumerRaf);
    nativeWebGpuSurfaceConsumerRaf = null;
    nativeWebGpuSurfaceConsumerRafHost = null;
  }

  function renderSphResidentSurfaceDrawOverlay(...args) {
    return renderSphResidentSurfaceDrawOverlayRecord(overlayRenderPassRunnerCtx, ...args);
  }

  function publishMlsMpmResidentStepArtifacts(...args) {
    return publishMlsMpmResidentStepArtifactsRecord(mlsMpmStageRunnerCtx, ...args);
  }

  async function refreshSphGpuParticleBuffers(...args) {
    return refreshSphGpuParticleBuffersRecord(mlsMpmStageRunnerCtx, ...args);
  }

  async function refreshMlsMpmGpuParticleBuffers(...args) {
    return refreshMlsMpmGpuParticleBuffersRecord(mlsMpmStageRunnerCtx, ...args);
  }

  async function refreshSphThermalResponseGraphBuffers(...args) {
    return refreshSphThermalResponseGraphBuffersRecord(mlsMpmStageRunnerCtx, ...args);
  }

  async function refreshMlsMpmMechanicsMaterialPhaseUpload(...args) {
    return refreshMlsMpmMechanicsMaterialPhaseUploadRecord(mlsMpmStageRunnerCtx, ...args);
  }

  async function refreshMlsMpmMechanicsPrediction(...args) {
    return refreshMlsMpmMechanicsPredictionRecord(mlsMpmStageRunnerCtx, ...args);
  }

  async function refreshMlsMpmP2gGridProjection(...args) {
    return refreshMlsMpmP2gGridProjectionRecord(mlsMpmStageRunnerCtx, ...args);
  }

  async function refreshMlsMpmGridUpdate(...args) {
    return refreshMlsMpmGridUpdateRecord(mlsMpmStageRunnerCtx, ...args);
  }

  async function refreshMlsMpmG2pReconstruction(...args) {
    return refreshMlsMpmG2pReconstructionRecord(mlsMpmStageRunnerCtx, ...args);
  }

  async function refreshMlsMpmResidentStep(...args) {
    return refreshMlsMpmResidentStepRecord(mlsMpmStageRunnerCtx, ...args);
  }

  async function refreshMlsMpmResidentSteps({
    preferWebGpu = true,
    force = false,
    computeManager = null,
    residentComputeManagerMode = null,
    computeTaskModulePath = null,
    computeTaskLaneId = 'ulg:sph-resident:scene',
    computeTaskStateKey = null,
    computeTaskDomainKey = 'sph-phase-scene',
    residentStateManager = null,
    residentAuthorityHost = null,
    sameDeviceHotBufferPublisher = null,
    requireSameDeviceHotBufferSourcePublication = false,
    requireStateManagerCommit = null,
    navigatorRef: overrideNavigatorRef = navigatorRef,
    device = null,
    deviceResult = null,
    gridSpacingM = sphGpuParticleState?.smoothingLengthM,
    dt = mlsMpmGpuParticleState?.mechanicsDtS ?? 0,
    gravityMPerS2 = mlsMpmGpuParticleState?.gravityMPerS2 ?? [0, -9.80665, 0],
    cflFactor = mlsMpmGpuParticleState?.gridCflFactor || 0.6,
    phaseVolumeMaxImpulseFraction = null,
    readbackMode = SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
    parityTolerances = undefined,
    p2gRunner = undefined,
    gridUpdateRunner = undefined,
    g2pRunner = undefined,
    spatialMechanicalProposalRunner = undefined,
    spatialMechanicalProposalCapture = null,
    spatialThermalProposalRunner = undefined,
    spatialThermalProposalObserver = undefined,
    stepCount = 1,
    workerLaneProgressEverySteps = 1,
    retainIntermediateSteps = false,
    continueFromResidentState = false,
    compactSummaryMode = null,
    compactSummaryScope = null,
    fuseNoFullResidentMechanicsSequence = false,
    fuseNoFullResidentMechanicsActiveGrid = false,
    fuseNoFullResidentActiveGrid = false,
    measureFusedSequenceQueueFence = false,
    activeGridDispatchPlanRefreshMode = null,
    activeGridSafetyCells = undefined,
    fusedActiveGridSafetyCells = undefined,
    schroederSimulation = false,
    // Interactive contact-solver knobs (demo URL: contactSolver,
    // contactJacobiIterations, contactCleanupPasses). The interactive route
    // presets 512 cleanup passes. Contact is a required SS law: requesting SS
    // with contactSolver=0 is rejected instead of changing execution routes.
    schroederContactSolverEnabled = true,
    schroederContactJacobiIterations = null,
    schroederContactCleanupPassBudget = null,
    schroederContactInnerRounds = null,
    schroederSelectedLevel = 0,
    schroederBaseGridSpacingM = null,
    schroederMinLevel = null,
    schroederMaxLevel = null,
    schroederSpatialArenaCount = null,
    schroederTileCellCount = null,
    schroederEnablePortableSummary = true,
    schroederEnableTwoLevelMechanics = false,
    schroederEnableLevelChainMechanics = false,
    schroederEnableMechanicsFieldPairV2 = false,
    schroederTwoLevelMechanicsAuthority = 'observation',
    schroederTwoLevelFineSubstepCount = 1,
    schroederSpatialKeyChurnProfile = false,
    schroederPressureInterfaceOwnerScopeDiagnosticReadback = false,
    schroederGpuTimestampRecorder = null,
    collectSchroederHierarchyHostTiming = false,
    schroederPortableSummaryPeerComputeUseCase = 'scene-native-schroeder-render-lod',
    schroederEnableActiveNodeIndex = false,
    schroederEnableActiveNodeSortedIndex = false,
    schroederActiveNodeSortedIndexPolicyMode = undefined,
    schroederLawNeighborTraversalPolicyMode = undefined,
    schroederLawNeighborCandidateReadbackMode = null,
    // Slice 5's production authority is the single-level exact-near epoch.
    // Later hierarchy/overlay and legacy queue families remain explicit
    // opt-ins until their own immutable-epoch contracts are complete.
    schroederEnableCrossLevelCoupling = false,
    schroederEnablePhaseVolumeMigration = false,
    schroederEnableLawQueue = false,
    schroederEnableLawNeighborCandidates = false,
    schroederStateDeltaMergeAdmission = null,
    schroederPhaseVolumeMigrationAdmission = null,
    schroederEnableParticleStorageMaterialization = false,
    schroederEnablePhaseSlotRefinement = false,
    schroederEnableLiquidPhaseSlotRefinement = false,
    schroederParticleStorageAdmissionRowBudget = null,
    schroederParticleStorageRequiredCapacity = null,
    schroederParticleStorageCapacityMargin = null,
    schroederParticleStorageFreeListSlotCapacity = null,
    schroederParticleStorageFreeListAvailableSlotCount = null,
    schroederParticleStorageFreeListMaxSlotsPerRow = 2,
    schroederPhaseVolumeSplitMergeAdmission = null,
    schroederParticleStorageAllocatorAdmission = null,
    schroederParticleStorageFreeList = null,
    schroederParticleStorageSlotAssignmentAdmission = null,
    schroederParticleStorageMaterializationAdmission = null,
    thermalStepOptions: thermalStepOptionOverrides = null,
    contactKinematicsParticleBinMetadataReadback = false,
    contactCleanupProfileReadback = false,
    reactionParticleBinMetadataReadback = false,
    emitResidentProgressConsole = true,
    pressureInterfaceForceSolver = currentPressureInterfaceForceSolver(),
    pressureInterfaceForceRowsBuffer = currentPressureInterfaceForceRowsBuffer(pressureInterfaceForceSolver),
    pressureInterfaceGridForceAdmission = currentPressureInterfaceGridForceAdmission(),
    ambientPressurePa = null,
    ambientReferenceDensityKgPerM3 = undefined,
    gasPressureSummary = null,
    pressureFeedback = null,
    pressureInterfaceGasCellFieldImport = currentPressureInterfaceGasCellFieldImport(),
    pressureInterfaceGasCellFieldAdmission = null,
    // M4 submit burst: K worker-lane steps per queue.submit flush. The
    // worker derives eligibility from its law-activation receipt and simply
    // ignores the request (with a declared blocker) on any lane where a law
    // family or diagnostic could observe submit boundaries.
    mechanicsSubmitBurstSteps = null,
    // A1: size each Tier-0 presentation chunk from the measured frame period
    // so simulated time keeps up with wall time (off: the shared 2-substep
    // QoS chunk).
    tier0RealtimePacing = false,
    // Diagnostic: per-step canonical spatial-authority evidence readback
    // (rejection counters). Production runs never read this; a fail-closed
    // GPU rollback is host-invisible without it.
    observeCanonicalSpatialAuthority = false,
    // Explicit consumer gate for the compact mechanics view on the fused
    // canonical route; false selects the plain V1 full-grid variant.
    consumeCompactMechanicsView = true,
    // Explicit worker-canvas live preview: mid-schedule uncommitted draws
    // of the lane's retained state at a throttled cadence, with the worker
    // canvas owning the display. The committed terminal presentation stays
    // the only authority-bearing draw.
    workerLiveParticlePreview = false,
    eshkolSse1Engine = false,
    backend = null,
    eshkolSse1Options = null
  } = {}) {
    if (!sphGpuParticleState || !mlsMpmGpuParticleState) {
      clearMlsMpmResidentExecutionArtifacts();
      return null;
    }
    // Recorded scene-wide because display ownership is also selected from
    // refresh paths that never see this refresh's arguments (the render-state
    // owner selection and the post-first-frame native handoff). Those setters
    // must not steal the display back from the worker canvas between
    // schedules while a live preview is requested, or every mid-schedule
    // preview draws onto a hidden canvas.
    scene.userData.sphWorkerLaneLivePreviewRequested =
      workerLiveParticlePreview === true;
    const lawGroups = normalizePhysicalLawGroups(currentPhysicalLawGroups);
    const effectiveDt = lawGroups.mechanics ? dt : 0;
    const effectiveGravity = lawGroups.gravity ? gravityMPerS2 : [0, 0, 0];
    const effectiveInternalPressureScale = lawGroups.eos ? 1 : 0;
    const requestedPhaseVolumeMaxImpulseFraction =
      phaseVolumeMaxImpulseFraction == null
        ? null
        : Number(phaseVolumeMaxImpulseFraction);
    if (
      requestedPhaseVolumeMaxImpulseFraction != null
      && (
        !Number.isFinite(requestedPhaseVolumeMaxImpulseFraction)
        || requestedPhaseVolumeMaxImpulseFraction < 0
      )
    ) {
      throw new RangeError(
        'phaseVolumeMaxImpulseFraction must be finite and nonnegative'
      );
    }
    const resolvedAmbientPressureEvidence = resolveMlsMpmAmbientPressureEvidence({
      ambientPressurePa,
      gasPressureSummary,
      pressureFeedback
    });
    const effectiveAmbientPressurePa = resolvedAmbientPressureEvidence.ambientPressurePa;
    const pressureInterfaceForceRowCount = Math.max(0, Math.round(Number(pressureInterfaceForceSolver?.forceRowCount) || 0));
    const pressureInterfaceGridForceApproved = lawGroups.pressure && pressureInterfaceForceRowsUploadApproved({
      pressureInterfaceForceSolver,
      pressureInterfaceGridForceAdmission,
      forceRowCount: pressureInterfaceForceRowCount,
      device: device || deviceResult?.device || webGpuBufferDevice(pressureInterfaceForceRowsBuffer)
    });
    const effectivePressureInterfaceForceSolver = pressureInterfaceGridForceApproved ? pressureInterfaceForceSolver : null;
    const effectivePressureInterfaceForceRowsBuffer = pressureInterfaceGridForceApproved ? pressureInterfaceForceRowsBuffer : null;
    const effectivePressureInterfaceGridForceAdmission = pressureInterfaceGridForceApproved ? pressureInterfaceGridForceAdmission : null;
    const effectiveThermalMaterialTable = lawGroups.thermal ? sphThermalMaterialTable : null;
    const effectiveDispersedMediumOpticsSeedRows = Boolean(
      effectiveThermalMaterialTable
      && mlsMpmMechanicsMaterialTable
    )
      ? (
          sphDispersedMediumOpticsSeedRows
          ?? sphProspectiveFourLaneDispersedMediumOpticsSeedRows
        )
      : null;
    let authoritativeDynamicReactionRouting = false;
    let effectiveReactionActivationWatchTable = null;
    if (
      schroederSimulation === true
      && currentReactionActivationPolicy
        === SCHROEDER_REACTION_ACTIVATION_POLICY_AUTHORITATIVE
      && currentRequestedPhysicalLawGroups?.reactions === true
      && sphReactionTable != null
    ) {
      const dormantReactionCount = sphReactionTable.reactionCount;
      if (
        !Number.isSafeInteger(dormantReactionCount)
        || Object.is(dormantReactionCount, -0)
        || dormantReactionCount < 0
        || dormantReactionCount
          > SPH_REACTION_MOTION_ENVELOPE_MAX_EXACT_COUNT
      ) {
        throw new RangeError(
          'authoritative dormant reaction watch count is outside the exact f32/u32 domain'
        );
      }
      if (dormantReactionCount === 0) {
        if (!isExactQuiescentSphReactionTable(sphReactionTable)) {
          throw new RangeError(
            'zero-count authoritative dormant reaction watch table is not the exact empty artifact'
          );
        }
      } else {
        authoritativeDynamicReactionRouting = true;
        effectiveReactionActivationWatchTable = sphReactionTable;
      }
    }
    const effectiveReactionTable = authoritativeDynamicReactionRouting
      ? null
      : lawGroups.reactions
        ? sphReactionTable
        : null;
    const resolvedSceneThermalStepOptions =
      resolveSphSceneThermalStepOptions({
        wallTemperaturesK: currentWallTemperaturesK,
        wallReservoirAuthority: currentWallReservoirAuthority,
        ambientTemperatureK: currentAmbientTemperatureK,
        thermalEnvironmentAuthority: currentThermalEnvironmentAuthority,
        overrides: thermalStepOptionOverrides
      });
    // Only an explicit authoritative policy provisions a dormant descriptor.
    // The reactions checkbox remains hard user intent: unchecked means no
    // executable table and no watcher. Shadow/default preserves static
    // execution, while the authoritative SS lane starts dormant and may
    // consume only its presealed active successor.
    scene.userData.sphDynamicReactionRoutingPolicy = Object.freeze({
      schema: 'peercompute.ulg.sph-scene-dynamic-reaction-routing-policy.v0',
      status: authoritativeDynamicReactionRouting
        ? 'authoritative-dormant-watch-ready'
        : currentRequestedPhysicalLawGroups?.reactions === false
          ? 'hard-user-off'
          : 'static-or-shadow-policy',
      policy: currentReactionActivationPolicy,
      requestedReaction: currentRequestedPhysicalLawGroups?.reactions === true,
      executableReaction: effectiveReactionTable != null,
      dormantWatch: effectiveReactionActivationWatchTable != null
    });
    const normalizedStepCount = normalizeResidentStepCount(stepCount);
    const requestedWorkerLaneProgressEverySteps =
      normalizeResidentStepCount(workerLaneProgressEverySteps);
    const requestedReadbackMode = normalizeResidentReadbackMode(readbackMode);
    const requestedCompactSummaryMode = normalizeMlsMpmResidentCompactSummaryMode(
      compactSummaryMode ?? (
        requestedReadbackMode === RESIDENT_NO_FULL_READBACK_MODE
          ? MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_NONE
          : MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_EVERY_STEP
      )
    );
    const requestedCompactSummaryScope = normalizeMlsMpmResidentSummaryScope(
      compactSummaryScope ?? (
        requestedReadbackMode === RESIDENT_NO_FULL_READBACK_MODE
          ? MLS_MPM_RESIDENT_SUMMARY_SCOPE_PARTICLE_VISUAL
          : MLS_MPM_RESIDENT_SUMMARY_SCOPE_FULL
      )
    );
    const requestedFuseNoFullResidentMechanicsSequence = Boolean(fuseNoFullResidentMechanicsSequence);
    const requestedFuseNoFullResidentMechanicsActiveGrid = Boolean(
      fuseNoFullResidentMechanicsActiveGrid || fuseNoFullResidentActiveGrid
    );
    const requestedMeasureFusedSequenceQueueFence = Boolean(measureFusedSequenceQueueFence);
    const requestedSchroederContactSolverEnabled =
      schroederContactSolverEnabled !== false;
    const schroederHierarchyContactAdmission =
      resolveSphSchroederHierarchyContactAdmission({
        schroederSimulation: Boolean(schroederSimulation),
        contactSolver: requestedSchroederContactSolverEnabled
      });
    if (
      schroederHierarchyContactAdmission.hierarchyRequested
      && !schroederHierarchyContactAdmission.admitted
    ) {
      throw new RangeError(
        'Schroeder hierarchy requires the canonical contact solver; '
        + 'disable SS before selecting the contact-off diagnostic.'
      );
    }
    const requestedSchroederSimulation =
      schroederHierarchyContactAdmission.admitted;
    const clampContactKnob = (value, min, max, fallback) => {
      const numeric = Number(value);
      if (value == null || !Number.isFinite(numeric)) return fallback;
      return Math.min(max, Math.max(min, Math.round(numeric)));
    };
    const requestedContactJacobiIterations = clampContactKnob(
      schroederContactJacobiIterations,
      SCHROEDER_SPATIAL_MECHANICAL_JACOBI_ITERATIONS_MIN,
      SCHROEDER_SPATIAL_MECHANICAL_JACOBI_ITERATIONS_MAX,
      SCHROEDER_SPATIAL_MECHANICAL_JACOBI_ITERATIONS_MAX
    );
    const requestedContactCleanupPassBudget = clampContactKnob(
      schroederContactCleanupPassBudget,
      SCHROEDER_SPATIAL_MECHANICAL_CLEANUP_PASS_BUDGET_MIN,
      SCHROEDER_SPATIAL_MECHANICAL_CLEANUP_PASS_BUDGET_MAX,
      SCHROEDER_SPATIAL_MECHANICAL_INTERACTIVE_CLEANUP_PASS_BUDGET
    );
    const requestedContactInnerRounds = clampContactKnob(
      schroederContactInnerRounds,
      1,
      16,
      1
    );
    const requestedCollectSchroederHierarchyHostTiming = Boolean(
      collectSchroederHierarchyHostTiming
    );
    const requestedSchroederSelectedLevel = Math.round(Number(schroederSelectedLevel) || 0);
    const requestedSchroederBaseGridSpacingM = Number.isFinite(Number(schroederBaseGridSpacingM))
      && Number(schroederBaseGridSpacingM) > 0
      ? Number(schroederBaseGridSpacingM)
      : gridSpacingM;
    const requestedSchroederMinLevel = Number.isFinite(Number(schroederMinLevel))
      ? Math.round(Number(schroederMinLevel))
      : null;
    const requestedSchroederMaxLevel = Number.isFinite(Number(schroederMaxLevel))
      ? Math.round(Number(schroederMaxLevel))
      : null;
    const requestedSchroederSpatialArenaCount = schroederSpatialArenaCount == null
      ? null
      : Math.round(Number(schroederSpatialArenaCount));
    if (
      requestedSchroederSimulation
      && schroederSpatialArenaCount != null
      && (
        !Number.isInteger(requestedSchroederSpatialArenaCount)
        || requestedSchroederSpatialArenaCount < 1
        || requestedSchroederSpatialArenaCount > 8
      )
    ) {
      throw new RangeError(
        'schroederSpatialArenaCount must be an integer in [1, 8]'
      );
    }
    const requestedSchroederTileCellCount = Number.isFinite(Number(schroederTileCellCount))
      && Number(schroederTileCellCount) > 0
      ? Math.max(1, Math.round(Number(schroederTileCellCount)))
      : null;
    const requestedSchroederEnablePortableSummary = Boolean(schroederEnablePortableSummary);
    const requestedSchroederEnableTwoLevelMechanics = Boolean(schroederEnableTwoLevelMechanics);
    const requestedSchroederEnableLevelChainMechanics = Boolean(schroederEnableLevelChainMechanics);
    const requestedSchroederEnableMechanicsFieldPairV2 =
      Boolean(schroederEnableMechanicsFieldPairV2);
    const requestedSchroederTwoLevelMechanicsAuthority =
      String(schroederTwoLevelMechanicsAuthority || 'observation').trim().toLowerCase() === 'authoritative'
        ? 'authoritative'
        : 'observation';
    const requestedSchroederTwoLevelFineSubstepCount = Math.max(
      requestedSchroederTwoLevelMechanicsAuthority === 'authoritative' ? 2 : 1,
      Math.round(Number(schroederTwoLevelFineSubstepCount) || 2)
    );
    const requestedSchroederSpatialKeyChurnProfile =
      schroederSpatialKeyChurnProfile === true;
    const requestedSchroederPressureInterfaceOwnerScopeDiagnosticReadback =
      Boolean(schroederPressureInterfaceOwnerScopeDiagnosticReadback);
    const requestedSchroederEnableActiveNodeIndex = Boolean(schroederEnableActiveNodeIndex);
    const requestedSchroederEnableActiveNodeSortedIndex = Boolean(schroederEnableActiveNodeSortedIndex);
    let requestedSchroederWorkerHierarchyConfig =
      createSchroederWorkerHierarchyConfig({
        selectedLevel: requestedSchroederSelectedLevel,
        baseGridSpacingM: requestedSchroederBaseGridSpacingM,
        minLevel: requestedSchroederMinLevel,
        maxLevel: requestedSchroederMaxLevel,
        tileCellCount: requestedSchroederTileCellCount,
        spatialArenaCount: requestedSchroederSpatialArenaCount,
        enableTwoLevelMechanics: requestedSchroederEnableTwoLevelMechanics,
        ...(requestedSchroederEnableLevelChainMechanics
          ? { enableLevelChainMechanics: true }
          : {}),
        twoLevelMechanicsAuthority:
          requestedSchroederTwoLevelMechanicsAuthority,
        twoLevelFineSubstepCount:
          requestedSchroederTwoLevelFineSubstepCount,
        enableMechanicsFieldPairV2:
          requestedSchroederEnableMechanicsFieldPairV2,
        enablePortableSummary: requestedSchroederEnablePortableSummary,
        enableActiveNodeIndex: requestedSchroederEnableActiveNodeIndex,
        enableActiveNodeSortedIndex:
          requestedSchroederEnableActiveNodeSortedIndex,
        activeNodeSortedIndexPolicyMode:
          schroederActiveNodeSortedIndexPolicyMode,
        lawNeighborTraversalPolicyMode:
          schroederLawNeighborTraversalPolicyMode,
        lawNeighborCandidateReadbackMode:
          schroederLawNeighborCandidateReadbackMode,
        enableLawQueue: Boolean(schroederEnableLawQueue),
        enableLawNeighborCandidates:
          Boolean(schroederEnableLawNeighborCandidates),
        enableCrossLevelCoupling:
          Boolean(schroederEnableCrossLevelCoupling),
        enablePhaseVolumeMigration:
          Boolean(schroederEnablePhaseVolumeMigration)
      });
    const schroederAdmissionResidentAuthorityHost =
      requestedSchroederSimulation
        ? resolveSceneResidentAuthorityHost(residentAuthorityHost)
        : null;
    const schroederAdmissionPolicy =
      schroederAdmissionResidentAuthorityHost?.schroederSimulationPolicy
      || schroederAdmissionResidentAuthorityHost?.schroederPolicy
      || null;
    const schroederPackedParticleCount = (() => {
      // Resident continuation can grow the particle count past the CPU-packed
      // scene state (e.g. reaction products), and the Schroeder execution
      // consumes the continuation state when available. Admission row budgets
      // must cover the larger of the two or fail-closed row checks block the
      // whole particle-storage chain.
      const continuationCount = continueFromResidentState
        && requestedReadbackMode === RESIDENT_NO_FULL_READBACK_MODE
        ? Math.max(0, Math.round(Number(
          mlsMpmResidentSteps?.nextSphParticleState?.particleCount
            ?? mlsMpmResidentSteps?.nextMlsMpmParticleState?.particleCount
            ?? 0
        ) || 0))
        : 0;
      const explicitCount = Math.max(0, Math.round(Number(
        sphGpuParticleState?.particleCount
          ?? mlsMpmGpuParticleState?.particleCount
          ?? 0
      ) || 0));
      if (explicitCount > 0 || continuationCount > 0) {
        return Math.max(explicitCount, continuationCount);
      }
      const stateStrideFloats = Math.max(0, Math.floor(Number(sphGpuParticleState?.stateStrideFloats) || 0));
      const stateLength = Math.max(0, Math.floor(Number(sphGpuParticleState?.state?.length) || 0));
      return stateStrideFloats > 0 ? Math.floor(stateLength / stateStrideFloats) : 0;
    })();
    const schroederDefaultAdmissionRowBudget = Math.max(1, schroederPackedParticleCount);
    const schroederAdmissionPolicyNumber = (keys = [], fallback = schroederDefaultAdmissionRowBudget) => {
      if (!schroederAdmissionPolicy || typeof schroederAdmissionPolicy !== 'object') return fallback;
      for (const key of keys) {
        if (!Object.prototype.hasOwnProperty.call(schroederAdmissionPolicy, key)) continue;
        const number = Number(schroederAdmissionPolicy[key]);
        if (Number.isFinite(number) && number > 0) return Math.max(1, Math.round(number));
      }
      return fallback;
    };
    const schroederAdmissionPolicyBoolean = (keys = [], fallback = false) => {
      if (!schroederAdmissionPolicy || typeof schroederAdmissionPolicy !== 'object') return fallback;
      for (const key of keys) {
        if (!Object.prototype.hasOwnProperty.call(schroederAdmissionPolicy, key)) continue;
        const value = schroederAdmissionPolicy[key];
        if (typeof value === 'boolean') return value;
        const normalized = String(value).trim().toLowerCase();
        if (!normalized) return fallback;
        return !['0', 'false', 'off', 'no', 'manual', 'disabled'].includes(normalized);
      }
      return fallback;
    };
    // Configured row budgets are minimum headroom, not caps: the pipeline's
    // fail-closed admission checks require one admitted row per source
    // particle, so every budget floors at the packed particle count.
    const schroederStateDeltaMergeAdmissionRowBudget = Math.max(
      schroederDefaultAdmissionRowBudget,
      schroederAdmissionPolicyNumber([
        'stateDeltaMergeAdmissionRowBudget',
        'schroederStateDeltaMergeAdmissionRowBudget',
        'stateDeltaRowBudget',
        'admissionRowBudget'
      ])
    );
    const schroederPhaseVolumeMigrationAdmissionRowBudget = Math.max(
      schroederDefaultAdmissionRowBudget,
      schroederAdmissionPolicyNumber([
        'phaseVolumeMigrationAdmissionRowBudget',
        'schroederPhaseVolumeMigrationAdmissionRowBudget',
        'phaseVolumeMigrationRowBudget',
        'admissionRowBudget'
      ])
    );
    const requestedSchroederEnableParticleStorageMaterialization = requestedSchroederSimulation && Boolean(
      schroederEnablePhaseVolumeMigration
      && (
        schroederEnableParticleStorageMaterialization || schroederEnablePhaseSlotRefinement
      || schroederAdmissionPolicyBoolean([
        'enableParticleStorageMaterialization',
        'schroederEnableParticleStorageMaterialization',
        'particleStorageMaterialization',
        'enableParticleStorageAdoption',
        'adoptMaterializedParticleStorage'
      ], false)
      )
    );
    const resolvedSchroederParticleStorageAdmissionRowBudget = Math.max(
      schroederDefaultAdmissionRowBudget,
      schroederAdmissionPolicyNumber([
        'particleStorageAdmissionRowBudget',
        'schroederParticleStorageAdmissionRowBudget',
        'particleStorageRowBudget',
        'particleStorageMaterializationRowBudget',
        'admissionRowBudget'
      ], Math.max(1, Math.round(Number(schroederParticleStorageAdmissionRowBudget) || 0) || schroederDefaultAdmissionRowBudget))
    );
    const resolvedSchroederParticleStorageCapacityMargin = schroederAdmissionPolicyNumber([
      'particleStorageCapacityMargin',
      'schroederParticleStorageCapacityMargin',
      'particleStorageFreeSlotMargin'
    ], Math.max(1, Math.round(Number(schroederParticleStorageCapacityMargin) || 0) || resolvedSchroederParticleStorageAdmissionRowBudget));
    const resolvedSchroederParticleStorageRequiredCapacity = schroederAdmissionPolicyNumber([
      'particleStorageRequiredCapacity',
      'schroederParticleStorageRequiredCapacity',
      'requiredParticleCapacity'
    ], Math.max(
      schroederPackedParticleCount + resolvedSchroederParticleStorageCapacityMargin,
      schroederPackedParticleCount + resolvedSchroederParticleStorageAdmissionRowBudget,
      resolvedSchroederParticleStorageAdmissionRowBudget
    ));
    const resolvedSchroederParticleStorageFreeListAvailableSlotCount = schroederAdmissionPolicyNumber([
      'particleStorageFreeListAvailableSlotCount',
      'schroederParticleStorageFreeListAvailableSlotCount',
      'particleStorageAvailableSlotCount',
      'availableSlotCount'
    ], Math.max(
      resolvedSchroederParticleStorageAdmissionRowBudget,
      resolvedSchroederParticleStorageRequiredCapacity - schroederPackedParticleCount
    ));
    const resolvedSchroederParticleStorageFreeListSlotCapacity = schroederAdmissionPolicyNumber([
      'particleStorageFreeListSlotCapacity',
      'schroederParticleStorageFreeListSlotCapacity',
      'particleStorageSlotCapacity',
      'slotCapacity'
    ], Math.max(
      resolvedSchroederParticleStorageRequiredCapacity,
      schroederPackedParticleCount + resolvedSchroederParticleStorageFreeListAvailableSlotCount
    ));
    const resolvedSchroederParticleStorageFreeListMaxSlotsPerRow = schroederAdmissionPolicyNumber([
      'particleStorageFreeListMaxSlotsPerRow',
      'schroederParticleStorageFreeListMaxSlotsPerRow',
      'maxSlotsPerRow'
    ], Math.max(1, Math.round(Number(schroederParticleStorageFreeListMaxSlotsPerRow) || 2)));
    const schroederAdmissionCacheKey = [
      'ulg:scene:schroeder-admission',
      schroederPortableSummaryPeerComputeUseCase || 'default-use-case',
      computeTaskDomainKey || 'scene'
    ].join(':');
    const schroederAdmissionStateKey = computeTaskStateKey || computeTaskDomainKey || 'sph-phase-scene';
    let schroederStateDeltaMergeAdmissionPublication = null;
    let schroederPhaseVolumeMigrationAdmissionPublication = null;
    let requestedSchroederStateDeltaMergeAdmission =
      requestedSchroederSimulation
      && Boolean(schroederEnableCrossLevelCoupling)
      && schroederStateDeltaMergeAdmission
      && typeof schroederStateDeltaMergeAdmission === 'object'
        ? schroederStateDeltaMergeAdmission
        : null;
    if (
      requestedSchroederSimulation
      && Boolean(schroederEnableCrossLevelCoupling)
      && !requestedSchroederStateDeltaMergeAdmission
      && typeof schroederAdmissionResidentAuthorityHost?.publishSchroederStateDeltaMergeAdmission === 'function'
    ) {
      try {
        schroederStateDeltaMergeAdmissionPublication =
          schroederAdmissionResidentAuthorityHost.publishSchroederStateDeltaMergeAdmission({
            cacheKey: `${schroederAdmissionCacheKey}:state-delta-merge`,
            stateKey: schroederAdmissionStateKey,
            peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
            stateDeltaRowCount: schroederStateDeltaMergeAdmissionRowBudget,
            sourceTaskId: computeTaskLaneId,
            sourceNodeId: 'sph-phase-scene-schroeder-scheduler',
            sourceStage: 'schroederCrossLevelStateDelta',
            source: {
              schema: 'peercompute.ulg.sph-scene-schroeder-admission-request.v0',
              status: 'schroeder-state-delta-merge-admission-requested',
              particleCount: schroederPackedParticleCount,
              stateDeltaRowCount: schroederStateDeltaMergeAdmissionRowBudget,
              peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
              outputFamilies: ['schroeder-hierarchy-state-delta']
            }
          });
        requestedSchroederStateDeltaMergeAdmission =
          schroederStateDeltaMergeAdmissionPublication?.schroederStateDeltaMergeAdmission || null;
      } catch (error) {
        schroederStateDeltaMergeAdmissionPublication = {
          schema: 'peercompute.ulg.schroeder-state-delta-merge-admission-publication-error.v0',
          status: 'schroeder-state-delta-merge-admission-publication-error',
          blocker: error instanceof Error ? error.message : String(error)
        };
      }
    }
    const requestedSchroederStateDeltaMergeAdmissionRowCount = Math.max(
      0,
      Math.round(Number(
        requestedSchroederStateDeltaMergeAdmission?.schroederStateDeltaRowCount
          ?? requestedSchroederStateDeltaMergeAdmission?.stateDeltaRowCount
          ?? 0
      ) || 0)
    );
    let requestedSchroederPhaseVolumeMigrationAdmission =
      requestedSchroederSimulation
      && Boolean(schroederEnablePhaseVolumeMigration)
      && schroederPhaseVolumeMigrationAdmission
      && typeof schroederPhaseVolumeMigrationAdmission === 'object'
        ? schroederPhaseVolumeMigrationAdmission
        : null;
    if (
      requestedSchroederSimulation
      && Boolean(schroederEnablePhaseVolumeMigration)
      && !requestedSchroederPhaseVolumeMigrationAdmission
      && typeof schroederAdmissionResidentAuthorityHost?.publishSchroederPhaseVolumeMigrationAdmission === 'function'
    ) {
      try {
        schroederPhaseVolumeMigrationAdmissionPublication =
          schroederAdmissionResidentAuthorityHost.publishSchroederPhaseVolumeMigrationAdmission({
            cacheKey: `${schroederAdmissionCacheKey}:phase-volume-migration`,
            stateKey: schroederAdmissionStateKey,
            peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
            migrationRowCount: schroederPhaseVolumeMigrationAdmissionRowBudget,
            sourceTaskId: computeTaskLaneId,
            sourceNodeId: 'sph-phase-scene-schroeder-scheduler',
            sourceStage: 'schroederPhaseVolumeMigration',
            source: {
              schema: 'peercompute.ulg.sph-scene-schroeder-admission-request.v0',
              status: 'schroeder-phase-volume-migration-admission-requested',
              particleCount: schroederPackedParticleCount,
              migrationRowCount: schroederPhaseVolumeMigrationAdmissionRowBudget,
              peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
              outputFamilies: ['schroeder-phase-volume-migration']
            }
          });
        requestedSchroederPhaseVolumeMigrationAdmission =
          schroederPhaseVolumeMigrationAdmissionPublication?.schroederPhaseVolumeMigrationAdmission || null;
      } catch (error) {
        schroederPhaseVolumeMigrationAdmissionPublication = {
          schema: 'peercompute.ulg.schroeder-phase-volume-migration-admission-publication-error.v0',
          status: 'schroeder-phase-volume-migration-admission-publication-error',
          blocker: error instanceof Error ? error.message : String(error)
        };
      }
    }
    const requestedSchroederPhaseVolumeMigrationAdmissionRowCount = Math.max(
      0,
      Math.round(Number(
        requestedSchroederPhaseVolumeMigrationAdmission?.schroederPhaseVolumeMigrationRowCount
          ?? requestedSchroederPhaseVolumeMigrationAdmission?.migrationRowCount
          ?? 0
      ) || 0)
    );
    let schroederPhaseVolumeSplitMergeAdmissionPublication = null;
    let schroederParticleStorageAllocatorAdmissionPublication = null;
    let schroederParticleStorageSlotAssignmentAdmissionPublication = null;
    let schroederParticleStorageMaterializationAdmissionPublication = null;
    let requestedSchroederPhaseVolumeSplitMergeAdmission =
      requestedSchroederSimulation
      && schroederPhaseVolumeSplitMergeAdmission
      && typeof schroederPhaseVolumeSplitMergeAdmission === 'object'
        ? schroederPhaseVolumeSplitMergeAdmission
        : null;
    if (
      requestedSchroederEnableParticleStorageMaterialization
      && !requestedSchroederPhaseVolumeSplitMergeAdmission
      && typeof schroederAdmissionResidentAuthorityHost?.publishSchroederPhaseVolumeSplitMergeAdmission === 'function'
    ) {
      try {
        schroederPhaseVolumeSplitMergeAdmissionPublication =
          schroederAdmissionResidentAuthorityHost.publishSchroederPhaseVolumeSplitMergeAdmission({
            cacheKey: `${schroederAdmissionCacheKey}:phase-volume-split-merge`,
            stateKey: schroederAdmissionStateKey,
            peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
            proposalRowCount: resolvedSchroederParticleStorageAdmissionRowBudget,
            sourceTaskId: computeTaskLaneId,
            sourceNodeId: 'sph-phase-scene-schroeder-scheduler',
            sourceStage: 'schroederPhaseVolumeSplitMerge',
            source: {
              schema: 'peercompute.ulg.sph-scene-schroeder-admission-request.v0',
              status: 'schroeder-phase-volume-split-merge-admission-requested',
              particleCount: schroederPackedParticleCount,
              proposalRowCount: resolvedSchroederParticleStorageAdmissionRowBudget,
              peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
              outputFamilies: ['schroeder-phase-volume-split-merge-apply']
            }
          });
        requestedSchroederPhaseVolumeSplitMergeAdmission =
          schroederPhaseVolumeSplitMergeAdmissionPublication?.schroederPhaseVolumeSplitMergeAdmission || null;
      } catch (error) {
        schroederPhaseVolumeSplitMergeAdmissionPublication = {
          schema: 'peercompute.ulg.schroeder-phase-volume-split-merge-admission-publication-error.v0',
          status: 'schroeder-phase-volume-split-merge-admission-publication-error',
          blocker: error instanceof Error ? error.message : String(error)
        };
      }
    }
    const requestedSchroederPhaseVolumeSplitMergeAdmissionRowCount = Math.max(
      0,
      Math.round(Number(
        requestedSchroederPhaseVolumeSplitMergeAdmission?.schroederPhaseVolumeSplitMergeProposalRowCount
          ?? requestedSchroederPhaseVolumeSplitMergeAdmission?.proposalRowCount
          ?? requestedSchroederPhaseVolumeSplitMergeAdmission?.applyRowCount
          ?? 0
      ) || 0)
    );
    let requestedSchroederParticleStorageAllocatorAdmission =
      requestedSchroederSimulation
      && schroederParticleStorageAllocatorAdmission
      && typeof schroederParticleStorageAllocatorAdmission === 'object'
        ? schroederParticleStorageAllocatorAdmission
        : null;
    if (
      requestedSchroederEnableParticleStorageMaterialization
      && !requestedSchroederParticleStorageAllocatorAdmission
      && typeof schroederAdmissionResidentAuthorityHost?.publishSchroederParticleStorageAllocatorAdmission === 'function'
    ) {
      try {
        schroederParticleStorageAllocatorAdmissionPublication =
          schroederAdmissionResidentAuthorityHost.publishSchroederParticleStorageAllocatorAdmission({
            cacheKey: `${schroederAdmissionCacheKey}:particle-storage-allocator`,
            stateKey: schroederAdmissionStateKey,
            peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
            allocationRowCount: resolvedSchroederParticleStorageAdmissionRowBudget,
            // Approved capacity ceiling: the allocator admission check requires
            // this to cover requiredParticleCapacity, or every allocation row
            // blocks fail-closed and no slot movement ever happens.
            currentParticleCapacity: resolvedSchroederParticleStorageRequiredCapacity,
            requiredParticleCapacity: resolvedSchroederParticleStorageRequiredCapacity,
            targetStateFamilies: SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILIES,
            sourceTaskId: computeTaskLaneId,
            sourceNodeId: 'sph-phase-scene-schroeder-scheduler',
            sourceStage: 'schroederParticleStorageAllocator',
            source: {
              schema: 'peercompute.ulg.sph-scene-schroeder-admission-request.v0',
              status: 'schroeder-particle-storage-allocator-admission-requested',
              particleCount: schroederPackedParticleCount,
              allocationRowCount: resolvedSchroederParticleStorageAdmissionRowBudget,
              // Approved capacity ceiling: the allocator admission check requires
            // this to cover requiredParticleCapacity, or every allocation row
            // blocks fail-closed and no slot movement ever happens.
            currentParticleCapacity: resolvedSchroederParticleStorageRequiredCapacity,
              requiredParticleCapacity: resolvedSchroederParticleStorageRequiredCapacity,
              peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
              outputFamilies: ['schroeder-particle-storage-allocation'],
              targetStateFamilies: SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILIES
            }
          });
        requestedSchroederParticleStorageAllocatorAdmission =
          schroederParticleStorageAllocatorAdmissionPublication?.schroederParticleStorageAllocatorAdmission || null;
      } catch (error) {
        schroederParticleStorageAllocatorAdmissionPublication = {
          schema: 'peercompute.ulg.schroeder-particle-storage-allocator-admission-publication-error.v0',
          status: 'schroeder-particle-storage-allocator-admission-publication-error',
          blocker: error instanceof Error ? error.message : String(error)
        };
      }
    }
    const requestedSchroederParticleStorageAllocationRowCount = Math.max(
      0,
      Math.round(Number(
        requestedSchroederParticleStorageAllocatorAdmission?.schroederParticleStorageAllocationRowCount
          ?? requestedSchroederParticleStorageAllocatorAdmission?.allocationRowCount
          ?? requestedSchroederParticleStorageAllocatorAdmission?.applyRowCount
          ?? 0
      ) || 0)
    );
    const requestedSchroederParticleStorageRequiredCapacity = Math.max(
      0,
      Math.round(Number(
        requestedSchroederParticleStorageAllocatorAdmission?.requiredParticleCapacity
          ?? requestedSchroederParticleStorageAllocatorAdmission?.particleCapacity
          ?? (requestedSchroederEnableParticleStorageMaterialization
            ? resolvedSchroederParticleStorageRequiredCapacity
            : 0)
          ?? 0
      ) || 0)
    );
    const requestedSchroederParticleStorageFreeList =
      requestedSchroederSimulation
      && schroederParticleStorageFreeList
      && typeof schroederParticleStorageFreeList === 'object'
        ? schroederParticleStorageFreeList
        : (requestedSchroederEnableParticleStorageMaterialization
            ? createSchroederParticleStorageFreeListPlan({
                baseSlotIndex: schroederPackedParticleCount,
                slotCapacity: resolvedSchroederParticleStorageFreeListSlotCapacity,
                availableSlotCount: resolvedSchroederParticleStorageFreeListAvailableSlotCount,
                maxSlotsPerRow: resolvedSchroederParticleStorageFreeListMaxSlotsPerRow
              })
            : null);
    let requestedSchroederParticleStorageSlotAssignmentAdmission =
      requestedSchroederSimulation
      && schroederParticleStorageSlotAssignmentAdmission
      && typeof schroederParticleStorageSlotAssignmentAdmission === 'object'
        ? schroederParticleStorageSlotAssignmentAdmission
        : null;
    if (
      requestedSchroederEnableParticleStorageMaterialization
      && !requestedSchroederParticleStorageSlotAssignmentAdmission
      && typeof schroederAdmissionResidentAuthorityHost?.publishSchroederParticleStorageSlotAssignmentAdmission === 'function'
    ) {
      try {
        schroederParticleStorageSlotAssignmentAdmissionPublication =
          schroederAdmissionResidentAuthorityHost.publishSchroederParticleStorageSlotAssignmentAdmission({
            cacheKey: `${schroederAdmissionCacheKey}:particle-storage-slot-assignment`,
            stateKey: schroederAdmissionStateKey,
            peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
            slotAssignmentRowCount: resolvedSchroederParticleStorageAdmissionRowBudget,
            targetStateFamilies: SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILIES,
            sourceTaskId: computeTaskLaneId,
            sourceNodeId: 'sph-phase-scene-schroeder-scheduler',
            sourceStage: 'schroederParticleStorageSlotAssignment',
            source: {
              schema: 'peercompute.ulg.sph-scene-schroeder-admission-request.v0',
              status: 'schroeder-particle-storage-slot-assignment-admission-requested',
              particleCount: schroederPackedParticleCount,
              slotAssignmentRowCount: resolvedSchroederParticleStorageAdmissionRowBudget,
              peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
              outputFamilies: ['schroeder-particle-storage-slot-assignment'],
              targetStateFamilies: SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILIES,
              freeListStatus: requestedSchroederParticleStorageFreeList?.status ?? null
            }
          });
        requestedSchroederParticleStorageSlotAssignmentAdmission =
          schroederParticleStorageSlotAssignmentAdmissionPublication?.schroederParticleStorageSlotAssignmentAdmission || null;
      } catch (error) {
        schroederParticleStorageSlotAssignmentAdmissionPublication = {
          schema: 'peercompute.ulg.schroeder-particle-storage-slot-assignment-admission-publication-error.v0',
          status: 'schroeder-particle-storage-slot-assignment-admission-publication-error',
          blocker: error instanceof Error ? error.message : String(error)
        };
      }
    }
    const requestedSchroederParticleStorageSlotAssignmentRowCount = Math.max(
      0,
      Math.round(Number(
        requestedSchroederParticleStorageSlotAssignmentAdmission?.schroederParticleStorageSlotAssignmentRowCount
          ?? requestedSchroederParticleStorageSlotAssignmentAdmission?.slotAssignmentRowCount
          ?? requestedSchroederParticleStorageSlotAssignmentAdmission?.allocationRowCount
          ?? 0
      ) || 0)
    );
    let requestedSchroederParticleStorageMaterializationAdmission =
      requestedSchroederSimulation
      && schroederParticleStorageMaterializationAdmission
      && typeof schroederParticleStorageMaterializationAdmission === 'object'
        ? schroederParticleStorageMaterializationAdmission
        : null;
    if (
      requestedSchroederEnableParticleStorageMaterialization
      && !requestedSchroederParticleStorageMaterializationAdmission
      && typeof schroederAdmissionResidentAuthorityHost?.publishSchroederParticleStorageMaterializationAdmission === 'function'
    ) {
      try {
        schroederParticleStorageMaterializationAdmissionPublication =
          schroederAdmissionResidentAuthorityHost.publishSchroederParticleStorageMaterializationAdmission({
            cacheKey: `${schroederAdmissionCacheKey}:particle-storage-materialization`,
            stateKey: schroederAdmissionStateKey,
            peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
            materializationRowCount: resolvedSchroederParticleStorageAdmissionRowBudget,
            requiredParticleCapacity: resolvedSchroederParticleStorageRequiredCapacity,
            targetStateFamilies: SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILIES,
            sourceTaskId: computeTaskLaneId,
            sourceNodeId: 'sph-phase-scene-schroeder-scheduler',
            sourceStage: 'schroederParticleStorageMaterialization',
            source: {
              schema: 'peercompute.ulg.sph-scene-schroeder-admission-request.v0',
              status: 'schroeder-particle-storage-materialization-admission-requested',
              particleCount: schroederPackedParticleCount,
              materializationRowCount: resolvedSchroederParticleStorageAdmissionRowBudget,
              requiredParticleCapacity: resolvedSchroederParticleStorageRequiredCapacity,
              peerComputeUseCase: schroederPortableSummaryPeerComputeUseCase,
              outputFamilies: ['schroeder-particle-storage-materialization'],
              targetStateFamilies: SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILIES,
              slotAssignmentAdmissionStatus:
                requestedSchroederParticleStorageSlotAssignmentAdmission?.status ?? null
            }
          });
        requestedSchroederParticleStorageMaterializationAdmission =
          schroederParticleStorageMaterializationAdmissionPublication?.schroederParticleStorageMaterializationAdmission || null;
      } catch (error) {
        schroederParticleStorageMaterializationAdmissionPublication = {
          schema: 'peercompute.ulg.schroeder-particle-storage-materialization-admission-publication-error.v0',
          status: 'schroeder-particle-storage-materialization-admission-publication-error',
          blocker: error instanceof Error ? error.message : String(error)
        };
      }
    }
    if (schroederEnablePhaseSlotRefinement) {
      requestedSchroederWorkerHierarchyConfig = createSchroederWorkerHierarchyConfig({
        ...requestedSchroederWorkerHierarchyConfig,
        enablePhaseSlotRefinement: true,
        ...(schroederEnableLiquidPhaseSlotRefinement ? { enableLiquidPhaseSlotRefinement: true } : {}),
        phaseSlotRefinementAdmissions: {
          phaseVolumeSplitMergeAdmission: requestedSchroederPhaseVolumeSplitMergeAdmission,
          particleStorageAllocatorAdmission: requestedSchroederParticleStorageAllocatorAdmission,
          particleStorageSlotAssignmentAdmission: requestedSchroederParticleStorageSlotAssignmentAdmission,
          particleStorageMaterializationAdmission: requestedSchroederParticleStorageMaterializationAdmission
        }
      });
    }
    const requestedSchroederParticleStorageMaterializationRowCount = Math.max(
      0,
      Math.round(Number(
        requestedSchroederParticleStorageMaterializationAdmission?.schroederParticleStorageMaterializationRowCount
          ?? requestedSchroederParticleStorageMaterializationAdmission?.assignmentRowCount
          ?? 0
      ) || 0)
    );
    const cachedSchroederPhaseVolumeAssignmentOverlayFeedback =
      requestedSchroederSimulation
      && Boolean(schroederEnablePhaseVolumeMigration)
      && schroederPhaseVolumeAssignmentOverlayFeedback?.ready === true
      && schroederPhaseVolumeAssignmentOverlayFeedback?.phaseVolumeAssignmentOverlay
      && schroederPhaseVolumeAssignmentOverlayFeedback.currentResidentExecutionGeneration
        === mlsMpmResidentExecutionGeneration
        ? schroederPhaseVolumeAssignmentOverlayFeedback
        : null;
    const cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary =
      summarizeSchroederPhaseVolumeAssignmentOverlayFeedback(
        cachedSchroederPhaseVolumeAssignmentOverlayFeedback
      );
    const requestedContactKinematicsParticleBinMetadataReadback = Boolean(
      contactKinematicsParticleBinMetadataReadback
    );
    const requestedContactCleanupProfileReadback = Boolean(
      contactCleanupProfileReadback
    );
    const requestedReactionParticleBinMetadataReadback = Boolean(
      reactionParticleBinMetadataReadback
    );
    const requestedResidentComputeManagerMode = (() => {
      const rawMode = String(residentComputeManagerMode || '').trim().toLowerCase();
      if (
        rawMode === 'direct'
        || rawMode === 'inline'
        || rawMode === 'local'
        || rawMode === 'same-device'
        || rawMode === 'same-thread'
        || rawMode === 'resident-direct'
      ) {
        return 'direct';
      }
      if (
        rawMode === 'compute-manager'
        || rawMode === 'computemanager'
        || rawMode === 'peercompute'
        || rawMode === 'peer-compute'
        || rawMode === 'task'
        || rawMode === 'task-submit'
        || rawMode === 'task-submission'
        || rawMode === 'state-manager'
      ) {
        return 'compute-manager';
      }
      return computeManager ? 'compute-manager' : 'direct';
    })();
    const requestedActiveGridDispatchPlanRefreshMode = normalizeMlsMpmActiveGridPlanRefreshMode(
      activeGridDispatchPlanRefreshMode ?? (
        requestedReadbackMode === RESIDENT_NO_FULL_READBACK_MODE
        && requestedCompactSummaryMode === MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_NONE
          ? MLS_MPM_ACTIVE_GRID_PLAN_REFRESH_MODE_FINAL_ONLY
          : MLS_MPM_ACTIVE_GRID_PLAN_REFRESH_MODE_EVERY_STEP
      )
    );
    const activeGridSafetyValue = fusedActiveGridSafetyCells ?? activeGridSafetyCells;
    const normalizedActiveGridSafetyCells = Number.isFinite(Number(activeGridSafetyValue)) && Number(activeGridSafetyValue) > 0
      ? Math.max(1, Math.round(Number(activeGridSafetyValue)))
      : undefined;
    const residentExecutionPolicy = {
      schema: 'peercompute.ulg.sph-scene-resident-execution-policy.v0',
      fuseNoFullResidentMechanicsSequence: requestedFuseNoFullResidentMechanicsSequence,
      fuseNoFullResidentMechanicsActiveGrid: requestedFuseNoFullResidentMechanicsActiveGrid,
      measureFusedSequenceQueueFence: requestedMeasureFusedSequenceQueueFence,
      activeGridDispatchPlanRefreshMode: requestedActiveGridDispatchPlanRefreshMode,
      activeGridSafetyCells: normalizedActiveGridSafetyCells ?? null,
      compactSummaryMode: requestedCompactSummaryMode,
      residentComputeManagerMode: requestedResidentComputeManagerMode,
      residentComputeManagerActive: Boolean(
        computeManager
        && typeof computeManager.submitTask === 'function'
        && requestedResidentComputeManagerMode !== 'direct'
      ),
      contactKinematicsParticleBinMetadataReadback:
        requestedContactKinematicsParticleBinMetadataReadback,
      contactCleanupProfileReadback:
        requestedContactCleanupProfileReadback,
      residentGpuTimestampProfilingRequested:
        enableResidentGpuTimestampProfiling,
      reactionParticleBinMetadataReadback:
        requestedReactionParticleBinMetadataReadback,
      schroederSimulation: requestedSchroederSimulation,
      schroederSpatialKeyChurnProfileRequested:
        requestedSchroederSpatialKeyChurnProfile,
      schroederSelectedLevel: requestedSchroederSelectedLevel,
      schroederSpatialArenaCount: requestedSchroederSpatialArenaCount,
      schroederPortableSummaryEnabled: requestedSchroederEnablePortableSummary,
      schroederParticleStorageMaterializationPolicyEnabled:
        requestedSchroederEnableParticleStorageMaterialization,
      schroederParticleStorageAdmissionRowBudget:
        resolvedSchroederParticleStorageAdmissionRowBudget,
      schroederActiveNodeIndexEnabled: requestedSchroederEnableActiveNodeIndex,
      schroederActiveNodeSortedIndexEnabled: requestedSchroederEnableActiveNodeSortedIndex,
      // Published so a probe can tell "the law-neighbour path was off" from
      // "it ran and reported nothing". An ss=1 run with both URL flags set
      // produced no law-queue evidence at all, and without these two there was
      // no way to tell which of those it was.
      schroederLawNeighborTraversal: sphResidentSchroederLawNeighborTraversal,
      schroederActiveNodeCompaction: sphResidentSchroederActiveNodeCompaction,
      schroederPhaseVolumeMigration: sphResidentSchroederPhaseVolumeMigration,
      schroederLawQueueEnabled: Boolean(schroederEnableLawQueue),
      schroederLawNeighborCandidatesEnabled: Boolean(schroederEnableLawNeighborCandidates),
      schroederWorkerHierarchyConfig:
        requestedSchroederWorkerHierarchyConfig,
      schroederPhaseVolumeAssignmentOverlayFeedbackStatus:
        cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.status,
      schroederPhaseVolumeAssignmentOverlayFeedbackReady:
        cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.ready === true,
      schroederPhaseVolumeAssignmentOverlayFeedbackRows:
        cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.levelUpdateRowCount ?? 0,
      schroederStateDeltaMergeAdmissionStatus:
        requestedSchroederStateDeltaMergeAdmission?.status ?? null,
      schroederStateDeltaMergeAdmissionRows:
        requestedSchroederStateDeltaMergeAdmissionRowCount,
      schroederStateDeltaMergeAdmissionPublicationStatus:
        schroederStateDeltaMergeAdmissionPublication?.status ?? (
          requestedSchroederStateDeltaMergeAdmission ? 'explicit-admission-supplied' : null
        ),
      schroederStateDeltaMergeAdmissionSourceHotBufferKey:
        requestedSchroederStateDeltaMergeAdmission?.sourceHotBufferKey
        || requestedSchroederStateDeltaMergeAdmission?.hotBufferKey
        || null,
      schroederPhaseVolumeMigrationAdmissionStatus:
        requestedSchroederPhaseVolumeMigrationAdmission?.status ?? null,
      schroederPhaseVolumeMigrationAdmissionRows:
        requestedSchroederPhaseVolumeMigrationAdmissionRowCount,
      schroederPhaseVolumeMigrationAdmissionPublicationStatus:
        schroederPhaseVolumeMigrationAdmissionPublication?.status ?? (
          requestedSchroederPhaseVolumeMigrationAdmission ? 'explicit-admission-supplied' : null
        ),
      schroederPhaseVolumeMigrationAdmissionSourceHotBufferKey:
        requestedSchroederPhaseVolumeMigrationAdmission?.sourceHotBufferKey
        || requestedSchroederPhaseVolumeMigrationAdmission?.hotBufferKey
        || null,
      schroederPhaseVolumeSplitMergeAdmissionStatus:
        requestedSchroederPhaseVolumeSplitMergeAdmission?.status ?? null,
      schroederPhaseVolumeSplitMergeAdmissionRows:
        requestedSchroederPhaseVolumeSplitMergeAdmissionRowCount,
      schroederPhaseVolumeSplitMergeAdmissionPublicationStatus:
        schroederPhaseVolumeSplitMergeAdmissionPublication?.status ?? (
          requestedSchroederPhaseVolumeSplitMergeAdmission ? 'explicit-admission-supplied' : null
        ),
      schroederPhaseVolumeSplitMergeAdmissionSourceHotBufferKey:
        requestedSchroederPhaseVolumeSplitMergeAdmission?.sourceHotBufferKey
        || requestedSchroederPhaseVolumeSplitMergeAdmission?.hotBufferKey
        || null,
      schroederParticleStorageAllocatorAdmissionStatus:
        requestedSchroederParticleStorageAllocatorAdmission?.status ?? null,
      schroederParticleStorageAllocationRows:
        requestedSchroederParticleStorageAllocationRowCount,
      schroederParticleStorageRequiredCapacity:
        requestedSchroederParticleStorageRequiredCapacity,
      schroederParticleStorageAllocatorAdmissionPublicationStatus:
        schroederParticleStorageAllocatorAdmissionPublication?.status ?? (
          requestedSchroederParticleStorageAllocatorAdmission ? 'explicit-admission-supplied' : null
        ),
      schroederParticleStorageAllocatorAdmissionSourceHotBufferKey:
        requestedSchroederParticleStorageAllocatorAdmission?.sourceHotBufferKey
        || requestedSchroederParticleStorageAllocatorAdmission?.hotBufferKey
        || null,
      schroederParticleStorageFreeListStatus:
        requestedSchroederParticleStorageFreeList?.status ?? null,
      schroederParticleStorageFreeListSlotCapacity:
        requestedSchroederParticleStorageFreeList?.slotCapacity ?? null,
      schroederParticleStorageFreeListAvailableSlotCount:
        requestedSchroederParticleStorageFreeList?.availableSlotCount ?? null,
      schroederParticleStorageSlotAssignmentAdmissionStatus:
        requestedSchroederParticleStorageSlotAssignmentAdmission?.status ?? null,
      schroederParticleStorageSlotAssignmentRows:
        requestedSchroederParticleStorageSlotAssignmentRowCount,
      schroederParticleStorageSlotAssignmentAdmissionPublicationStatus:
        schroederParticleStorageSlotAssignmentAdmissionPublication?.status ?? (
          requestedSchroederParticleStorageSlotAssignmentAdmission ? 'explicit-admission-supplied' : null
        ),
      schroederParticleStorageSlotAssignmentAdmissionSourceHotBufferKey:
        requestedSchroederParticleStorageSlotAssignmentAdmission?.sourceHotBufferKey
        || requestedSchroederParticleStorageSlotAssignmentAdmission?.hotBufferKey
        || null,
      schroederParticleStorageMaterializationAdmissionStatus:
        requestedSchroederParticleStorageMaterializationAdmission?.status ?? null,
      schroederParticleStorageMaterializationRows:
        requestedSchroederParticleStorageMaterializationRowCount,
      schroederParticleStorageMaterializationAdmissionPublicationStatus:
        schroederParticleStorageMaterializationAdmissionPublication?.status ?? (
          requestedSchroederParticleStorageMaterializationAdmission ? 'explicit-admission-supplied' : null
        ),
      schroederParticleStorageMaterializationAdmissionSourceHotBufferKey:
        requestedSchroederParticleStorageMaterializationAdmission?.sourceHotBufferKey
        || requestedSchroederParticleStorageMaterializationAdmission?.hotBufferKey
        || null
    };
    scene.userData.mlsMpmResidentRequestedReadbackMode = requestedReadbackMode;
    scene.userData.mlsMpmResidentCompactSummaryMode = requestedCompactSummaryMode;
    const continuationUploads = mlsMpmResidentSteps?.nextParticleUploads ?? null;
    const continuationAvailable = Boolean(
      continueFromResidentState
      && requestedReadbackMode === RESIDENT_NO_FULL_READBACK_MODE
      && mlsMpmResidentSteps?.nextSphParticleState
      && mlsMpmResidentSteps?.nextMlsMpmParticleState
      && continuationUploads?.sphParticleUpload?.status === 'webgpu-uploaded'
      && continuationUploads?.mlsMpmParticleUpload?.status === 'webgpu-uploaded'
    );
    const continuationResidentProductMass = continuationAvailable
      ? (continuationUploads?.residentProductMass
          || mlsMpmResidentSteps?.nextResidentProductMass
          || mlsMpmResidentSteps?.finalStep?.residentProductMass
          || null)
      : null;
    const sourceSphParticleState = continuationAvailable
      ? mlsMpmResidentSteps.nextSphParticleState
      : sphGpuParticleState;
    const sourceMlsMpmParticleState = continuationAvailable
      ? mlsMpmResidentSteps.nextMlsMpmParticleState
      : mlsMpmGpuParticleState;
    // This is a shared state/law predicate, not a preset switch. Exact seed
    // evidence was captured once at setParticles; retained schedules never
    // rescan stale CPU rows. A dormant reaction watch is read-only and must
    // not eject liquid-only schedules from Tier 0.
    const requestedParticleGasLedgerActionable = Boolean(
      requestedSchroederSimulation
      && (
        schroederParticleGasLedgerActionableForResidentStepOptions({
          residentStepOptions: {
            thermalMaterialTable: effectiveThermalMaterialTable,
            reactionTable: effectiveReactionTable
          }
        })
        || sphParticleGasSeedActionable
      )
    );
    const residentSourceMode = continuationAvailable
      ? 'previous-gpu-resident-output'
      : 'cpu-packed-state';
    const signatureArgs = {
      sphParticleState: sourceSphParticleState,
      mlsMpmParticleState: sourceMlsMpmParticleState,
      gridSpacingM,
      dt: effectiveDt,
      gravityMPerS2: effectiveGravity,
      cflFactor,
      readbackMode: requestedReadbackMode,
      stepCount: normalizedStepCount,
      retainIntermediateSteps,
      compactSummaryMode: requestedCompactSummaryMode,
      compactSummaryScope: requestedCompactSummaryScope,
      residentSourceMode,
      pressureInterfaceForceSolver: effectivePressureInterfaceForceSolver,
      pressureInterfaceGasCellFieldImport,
      residentProductMass: continuationResidentProductMass,
      internalPressureScale: effectiveInternalPressureScale,
      ambientPressurePa: effectiveAmbientPressurePa,
      ambientPressureEvidence: resolvedAmbientPressureEvidence,
      mechanicsSubmitBurstSteps,
      tier0RealtimePacing,
      wallTemperaturesK:
        resolvedSceneThermalStepOptions.wallTemperaturesK,
      wallReservoirAuthority:
        resolvedSceneThermalStepOptions.wallReservoirAuthority,
      ambientTemperatureK:
        resolvedSceneThermalStepOptions.ambientTemperatureK,
      thermalEnvironmentAuthority:
        resolvedSceneThermalStepOptions.thermalEnvironmentAuthority,
      physicalLawGroups: lawGroups,
      reactionActivationPolicy: currentReactionActivationPolicy,
      fuseNoFullResidentMechanicsSequence: requestedFuseNoFullResidentMechanicsSequence,
      fuseNoFullResidentMechanicsActiveGrid: requestedFuseNoFullResidentMechanicsActiveGrid,
      measureFusedSequenceQueueFence: requestedMeasureFusedSequenceQueueFence,
      contactKinematicsParticleBinMetadataReadback:
        requestedContactKinematicsParticleBinMetadataReadback,
      contactCleanupProfileReadback:
        requestedContactCleanupProfileReadback,
      residentGpuTimestampProfilingRequested:
        enableResidentGpuTimestampProfiling,
      reactionParticleBinMetadataReadback:
        requestedReactionParticleBinMetadataReadback,
      activeGridDispatchPlanRefreshMode: requestedActiveGridDispatchPlanRefreshMode,
      activeGridSafetyCells: normalizedActiveGridSafetyCells,
      schroederSimulation: requestedSchroederSimulation,
      contactSolverEnabled: requestedSchroederContactSolverEnabled,
      contactJacobiIterations: requestedContactJacobiIterations,
      contactCleanupPassBudget: requestedContactCleanupPassBudget,
      contactInnerRounds: requestedContactInnerRounds,
      schroederSelectedLevel: requestedSchroederSelectedLevel,
      schroederMinLevel: requestedSchroederMinLevel,
      schroederMaxLevel: requestedSchroederMaxLevel,
      schroederSpatialArenaCount: requestedSchroederSpatialArenaCount,
      schroederTileCellCount: requestedSchroederTileCellCount,
      schroederEnablePortableSummary: requestedSchroederEnablePortableSummary,
      schroederEnableTwoLevelMechanics: requestedSchroederEnableTwoLevelMechanics,
      schroederEnableMechanicsFieldPairV2:
        requestedSchroederEnableMechanicsFieldPairV2,
      schroederTwoLevelMechanicsAuthority: requestedSchroederTwoLevelMechanicsAuthority,
      schroederTwoLevelFineSubstepCount: requestedSchroederTwoLevelFineSubstepCount,
      schroederSpatialKeyChurnProfile:
        requestedSchroederSpatialKeyChurnProfile,
      schroederPressureInterfaceOwnerScopeDiagnosticReadback:
        requestedSchroederPressureInterfaceOwnerScopeDiagnosticReadback,
      schroederEnableActiveNodeIndex: requestedSchroederEnableActiveNodeIndex,
      schroederEnableActiveNodeSortedIndex: requestedSchroederEnableActiveNodeSortedIndex,
      schroederWorkerHierarchyConfig:
        requestedSchroederWorkerHierarchyConfig,
      schroederLawNeighborTraversalPolicyMode,
      schroederPhaseVolumeAssignmentOverlayFeedbackStatus:
        cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.ready
          ? cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.status
          : null,
      schroederPhaseVolumeAssignmentOverlayFeedbackRowCount:
        cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.ready
          ? cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.levelUpdateRowCount
          : 0,
      schroederPhaseVolumeAssignmentOverlayFeedbackGeneration:
        cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.ready
          ? cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.residentExecutionGeneration
          : null,
      schroederStateDeltaMergeAdmissionStatus:
        requestedSchroederStateDeltaMergeAdmission?.status ?? null,
      schroederStateDeltaMergeAdmissionRowCount:
        requestedSchroederStateDeltaMergeAdmissionRowCount,
      schroederPhaseVolumeMigrationAdmissionStatus:
        requestedSchroederPhaseVolumeMigrationAdmission?.status ?? null,
      schroederPhaseVolumeMigrationAdmissionRowCount:
        requestedSchroederPhaseVolumeMigrationAdmissionRowCount,
      schroederPhaseVolumeSplitMergeAdmissionStatus:
        requestedSchroederPhaseVolumeSplitMergeAdmission?.status ?? null,
      schroederPhaseVolumeSplitMergeAdmissionRowCount:
        requestedSchroederPhaseVolumeSplitMergeAdmissionRowCount,
      schroederParticleStorageMaterializationPolicyEnabled:
        requestedSchroederEnableParticleStorageMaterialization,
      schroederParticleStorageAllocatorAdmissionStatus:
        requestedSchroederParticleStorageAllocatorAdmission?.status ?? null,
      schroederParticleStorageAllocationRowCount:
        requestedSchroederParticleStorageAllocationRowCount,
      schroederParticleStorageSlotAssignmentAdmissionStatus:
        requestedSchroederParticleStorageSlotAssignmentAdmission?.status ?? null,
      schroederParticleStorageSlotAssignmentRowCount:
        requestedSchroederParticleStorageSlotAssignmentRowCount,
      schroederParticleStorageMaterializationAdmissionStatus:
        requestedSchroederParticleStorageMaterializationAdmission?.status ?? null,
      schroederParticleStorageMaterializationRowCount:
        requestedSchroederParticleStorageMaterializationRowCount,
      schroederParticleStorageRequiredCapacity:
        requestedSchroederParticleStorageRequiredCapacity
    };
    const signature = mlsMpmResidentStepsSignatureFor(signatureArgs);
    // Worker-lane identity is invariant to per-schedule batch size (e.g. a
    // 1-step paused bootstrap followed by batched playback on the same lane).
    const workerLaneConfigurationSignature = mlsMpmResidentStepsSignatureFor({
      ...signatureArgs,
      stepCount: 1
    });
    const executionGeneration = mlsMpmResidentExecutionGeneration;
    const executionGenerationHandoffPromise =
      mlsMpmResidentExecutionGenerationHandoffPromise;
    const residentStepsStartedAtMs = nowMs();
    const residentStepsStageMs = {};
    const schroederHierarchyHostTiming =
      requestedSchroederSimulation
      && requestedCollectSchroederHierarchyHostTiming
        ? createSchroederHierarchyHostTimingAccumulator()
        : null;
    scene.userData.schroederHierarchyHostTimingAccumulator =
      schroederHierarchyHostTiming;
    scene.userData.schroederHierarchyHostTiming =
      schroederHierarchyHostTiming?.snapshot() ?? null;
    const residentStepsIncrementStage = (key, elapsedMs) => {
      const elapsed = Number(elapsedMs);
      if (!Number.isFinite(elapsed)) return;
      residentStepsStageMs[key] = (Number(residentStepsStageMs[key]) || 0) + elapsed;
    };
    const residentStepsMarkStage = (key, startedAtMs) => {
      residentStepsIncrementStage(key, nowMs() - startedAtMs);
    };
    const markResidentStepsProgress = (status, extra = {}) => {
      const updatedAtMs = nowMs();
      scene.userData.mlsMpmResidentStepsProgress = {
        schema: 'peercompute.ulg.sph-scene-resident-steps-progress.v0',
        status,
        signature,
        residentExecutionGeneration: executionGeneration,
        currentResidentExecutionGeneration: mlsMpmResidentExecutionGeneration,
        stepCount: normalizedStepCount,
        readbackMode: requestedReadbackMode,
        compactSummaryMode: requestedCompactSummaryMode,
        compactSummaryScope: requestedCompactSummaryScope,
        residentSourceMode,
        continueFromResidentState: Boolean(continueFromResidentState),
        residentExecutionPolicy,
        updatedAtMs,
        ...extra
      };
      const cadenceTimelineEvents =
        globalThis.__ulgSphCadenceTimelineEvents;
      if (Array.isArray(cadenceTimelineEvents)) {
        recordOptInSphCadenceTimelineEvent(
          cadenceTimelineEvents,
          'resident-steps',
          status,
          updatedAtMs,
          extra
        );
      }
      if (emitResidentProgressConsole) {
        const progressStage = extra.stage || extra.currentStage || extra.innerProgress?.stage || null;
        const progressStep = extra.stepIndex ?? extra.sequenceIndex ?? extra.innerProgress?.stepIndex ?? extra.innerProgress?.sequenceIndex ?? null;
        const progressSuffix = [
        progressStep !== null && progressStep !== undefined ? `step=${progressStep}` : null,
        progressStage ? `stage=${progressStage}` : null,
        Number.isFinite(Number(extra.innerProgress?.particleCount))
          ? `particles=${Number(extra.innerProgress.particleCount)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.activeGridNodeCount))
          ? `activeGridNodes=${Number(extra.innerProgress.activeGridNodeCount)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.fullGridNodeCount))
          ? `fullGridNodes=${Number(extra.innerProgress.fullGridNodeCount)}`
          : null,
        Array.isArray(extra.innerProgress?.gridDims)
          ? `gridDims=${extra.innerProgress.gridDims.join('x')}`
          : null,
        typeof extra.innerProgress?.canonicalSpatialAuthority === 'boolean'
          ? `canonicalSpatial=${extra.innerProgress.canonicalSpatialAuthority ? 1 : 0}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.elementCount))
          ? `elements=${Number(extra.innerProgress.elementCount)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.contactPolicyRowCount))
          ? `policies=${Number(extra.innerProgress.contactPolicyRowCount)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.levelCount))
          ? `levels=${Number(extra.innerProgress.levelCount)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.sourceCount))
          ? `sources=${Number(extra.innerProgress.sourceCount)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.sourceCapacity))
          ? `sourceCapacity=${Number(extra.innerProgress.sourceCapacity)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.cellCapacity))
          ? `cellCapacity=${Number(extra.innerProgress.cellCapacity)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.actualCellCount))
          ? `cells=${Number(extra.innerProgress.actualCellCount)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.keyOrderViolationCount))
          ? `keyOrderViolations=${Number(extra.innerProgress.keyOrderViolationCount)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.cellOffsetViolationCount))
          ? `offsetViolations=${Number(extra.innerProgress.cellOffsetViolationCount)}`
          : null,
        extra.innerProgress?.firstKeyOrderViolationIndex != null
          && Number.isFinite(Number(extra.innerProgress.firstKeyOrderViolationIndex))
          ? `firstKeyViolation=${Number(extra.innerProgress.firstKeyOrderViolationIndex)}`
          : null,
        extra.innerProgress?.minimumMemberIndex != null
          && Number.isFinite(Number(extra.innerProgress.minimumMemberIndex))
          ? `memberMin=${Number(extra.innerProgress.minimumMemberIndex)}`
          : null,
        extra.innerProgress?.maximumMemberIndex != null
          && Number.isFinite(Number(extra.innerProgress.maximumMemberIndex))
          ? `memberMax=${Number(extra.innerProgress.maximumMemberIndex)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.baseGridSpacingM))
          ? `baseSpacing=${Number(extra.innerProgress.baseGridSpacingM)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.minLevelSpacingM))
          ? `minSpacing=${Number(extra.innerProgress.minLevelSpacingM)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.maxSupportRadiusM))
          ? `support=${Number(extra.innerProgress.maxSupportRadiusM)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.resolvedSearchRadiusM))
          ? `searchRadius=${Number(extra.innerProgress.resolvedSearchRadiusM)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.maximumCentroidAbsM))
          ? `centroidAbs=${Number(extra.innerProgress.maximumCentroidAbsM)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.maximumCentroidCellMagnitude))
          ? `centroidCells=${Number(extra.innerProgress.maximumCentroidCellMagnitude)}`
          : null,
        Number.isFinite(Number(extra.innerProgress?.maximumQueryRadiusCells))
          ? `queryRadiusCells=${Number(extra.innerProgress.maximumQueryRadiusCells)}`
          : null
        ].filter(Boolean).join(' ');
        console.debug?.(
          `[sph-resident-progress] ${status}${
            progressSuffix ? ` ${progressSuffix}` : ''
          }`
        );
      }
    };
    const requestedResidentDeviceCandidate = preferWebGpu
      ? (device
        || deviceResult?.device
        || rendererOwnedWebGpuDeviceResult()?.device
        || nativeWebGpuSurfaceConsumerDeviceResult()?.device
        || opticalGpuDeviceResultDevice
        || null)
      : null;
    const requestedResidentDevice = nativeWebGpuKnownLostDeviceSet?.has(requestedResidentDeviceCandidate)
      ? null
      : requestedResidentDeviceCandidate;
    const deviceRequestKey = requestedResidentDevice || overrideNavigatorRef || null;
    const requestToken = mlsMpmResidentPublicationRequestGate.begin();
    if (
      !force
      && mlsMpmResidentStepsSignature === signature
      && mlsMpmResidentSteps
      && (
        !preferWebGpu
        || residentExecutionMatchesDevice(mlsMpmResidentSteps, requestedResidentDevice)
      )
    ) {
      markResidentStepsProgress('resident-steps-cache-hit');
      return mlsMpmResidentSteps;
    }
    if (
      pendingMlsMpmResidentSteps?.generation === executionGeneration
      && pendingMlsMpmResidentSteps.signature === signature
      && pendingMlsMpmResidentSteps.deviceRequestKey === deviceRequestKey
    ) {
      markResidentStepsProgress('resident-steps-joining-pending-promise', {
        pendingSignature: pendingMlsMpmResidentSteps.signature
      });
      pendingMlsMpmResidentSteps.requestState.requestToken = requestToken;
      return pendingMlsMpmResidentSteps.promise;
    }
    const requestState = { requestToken };
    const residentRequestBecameStale = () => (
      residentExecutionGenerationIsStale(executionGeneration)
      || !mlsMpmResidentPublicationRequestGate.isLatest(requestState.requestToken)
    );
    const staleBeforeCompute = (reason) => markResidentExecutionStale({
      status: 'resident-steps-stale-before-compute',
      signature,
      backend: 'not-run-stale',
      completedStepCount: 0,
      requestedStepCount: normalizedStepCount
    }, executionGeneration, reason);
    // Pin only newly submitted work. Cache hits and joins do not create a
    // second consumer; the operation they reuse already owns any required
    // continuation borrow.
    if (continuationResidentProductMass) {
      continuationResidentProductMass.__ulgActiveBorrowCount =
        (continuationResidentProductMass.__ulgActiveBorrowCount | 0) + 1;
    }
    let continuationBorrowReleased = false;
    const releaseContinuationBorrow = () => {
      if (continuationBorrowReleased || !continuationResidentProductMass) return;
      continuationBorrowReleased = true;
      continuationResidentProductMass.__ulgActiveBorrowCount =
        Math.max(0, (continuationResidentProductMass.__ulgActiveBorrowCount | 0) - 1);
    };
    markResidentStepsProgress('resident-steps-submitted');
    let releaseResidentGpuWork = null;
    const promise = (async () => {
      if (executionGenerationHandoffPromise?.then) {
        markResidentStepsProgress(
          'resident-steps-awaiting-prior-generation-handoff'
        );
        await executionGenerationHandoffPromise;
        markResidentStepsProgress(
          'resident-steps-prior-generation-handoff-complete'
        );
        if (residentRequestBecameStale()) {
          releaseContinuationBorrow();
          return staleBeforeCompute(
            'resident execution invalidated while awaiting prior generation handoff'
          );
        }
      }
      releaseResidentGpuWork = beginResidentGpuWork({
        reason: 'mls-mpm-resident-steps',
        stage: 'mls-mpm-resident-steps'
      });
      markResidentStepsProgress('resident-steps-awaiting-surface-draw-queue-idle');
      const surfaceDrawSubmitFenceStartedAtMs = nowMs();
      const surfaceDrawSubmitFenceStatus = await awaitResidentSurfaceDrawSubmitFence({
        reason: 'mls-mpm-resident-steps-before-compute',
        stage: 'mls-mpm-resident-steps'
      });
      residentStepsMarkStage('surfaceDrawSubmitFenceMs', surfaceDrawSubmitFenceStartedAtMs);
      markResidentStepsProgress('resident-steps-surface-draw-queue-idle', {
        surfaceDrawSubmitFenceStatus: surfaceDrawSubmitFenceStatus?.status ?? null,
        surfaceDrawSubmitFenceElapsedMs: surfaceDrawSubmitFenceStatus?.elapsedMs ?? null
      });
      if (residentRequestBecameStale()) {
        releaseContinuationBorrow();
        return staleBeforeCompute('resident execution invalidated while awaiting surface draw fence');
      }
      markResidentStepsProgress('resident-steps-requesting-device');
      const deviceAcquireStartedAtMs = nowMs();
      const resolvedDeviceResult = admitSphSceneWebGpuDeviceResult(
        preferWebGpu && !device && !deviceResult
          ? await requestCachedOpticalGpuDevice(overrideNavigatorRef)
          : (device
            ? { status: 'webgpu-device-ready', reason: 'provided device', device }
            : deviceResult)
      );
      residentStepsMarkStage('deviceAcquireMs', deviceAcquireStartedAtMs);
      markResidentStepsProgress('resident-steps-device-ready', {
        deviceStatus: resolvedDeviceResult?.status ?? null,
        deviceReason: resolvedDeviceResult?.reason ?? null
      });
      if (residentRequestBecameStale()) {
        releaseContinuationBorrow();
        return staleBeforeCompute('resident execution invalidated during device acquisition');
      }
      if (resolvedDeviceResult?.knownLostDeviceBlocked) {
        releaseContinuationBorrow();
        return staleBeforeCompute('known-lost device rejected before resident compute');
      }
      if (pendingMlsMpmResidentSteps?.requestState === requestState) {
        pendingMlsMpmResidentSteps.device = resolvedDeviceResult?.device || null;
      }
      if (
        continuationAvailable
        && (
          !sphGpuParticleUploadMatchesDevice(
            continuationUploads.sphParticleUpload,
            resolvedDeviceResult?.device
          )
          || !mlsMpmGpuParticleUploadMatchesDevice(
            continuationUploads.mlsMpmParticleUpload,
            resolvedDeviceResult?.device
          )
          || (
            continuationResidentProductMass?.productEventBuffer
            && (
              !residentProductMassMatchesDevice(
                continuationResidentProductMass,
                resolvedDeviceResult?.device
              )
              || residentProductMassDevice(continuationResidentProductMass)
                !== resolvedDeviceResult?.device
            )
          )
        )
      ) {
        const continuationDevice = webGpuBufferDevice(
          continuationUploads.sphParticleUpload?.stateBuffer
        ) || residentProductMassDevice(continuationResidentProductMass);
        releaseContinuationBorrow();
        clearMlsMpmResidentExecutionArtifacts({ deferDevice: continuationDevice });
        scene.userData.mlsMpmResidentContinuationDeviceMismatch = {
          schema: 'peercompute.ulg.sph-scene-resident-continuation-device-mismatch.v0',
          status: 'resident-continuation-retired-cross-device',
          reason: 'GPU-resident continuation belongs to a different device',
          updatedAtMs: nowMs(),
          scientificValidation: false,
          sphValidation: false,
          fullPhysicsValidation: false
        };
        return staleBeforeCompute('GPU-resident continuation belongs to a different device');
      }
      const workerLanePreparationAdmission = requestedSchroederSimulation
        ? workerLaneRouteAdmission({
            computeManager,
            residentStateManager
          })
        : null;
      const workerLaneDeviceOwnsStaticPreparation =
        workerLanePreparationAdmission?.eligible === true;
      const existingWorkerSeedLineage = workerLaneSeedLineageFromUpload(
        sphGpuParticleUpload
      );
      const workerLaneNeedsLineageUpload = Boolean(
        workerLaneDeviceOwnsStaticPreparation
        && workerSchroederLaneState?.seeded !== true
        && existingWorkerSeedLineage.missing.length > 0
      );
      const sphUploadStartedAtMs = nowMs();
      const resolvedSphUpload = continuationAvailable
        ? continuationUploads.sphParticleUpload
        : (workerLaneDeviceOwnsStaticPreparation && !workerLaneNeedsLineageUpload)
        ? sphGpuParticleUpload
        : preferWebGpu
        ? await refreshSphGpuParticleBuffers({
          preferWebGpu,
          navigatorRef: overrideNavigatorRef,
          device,
          deviceResult: resolvedDeviceResult,
          authorityGeneration: executionGeneration
        })
        : sphGpuParticleUpload;
      residentStepsMarkStage('sphUploadMs', sphUploadStartedAtMs);
      markResidentStepsProgress('resident-steps-sph-upload-ready', {
        uploadStatus: resolvedSphUpload?.status ?? null,
        particleCount: resolvedSphUpload?.particleCount ?? sourceSphParticleState?.particleCount ?? null
      });
      if (residentRequestBecameStale()) {
        releaseContinuationBorrow();
        return staleBeforeCompute('resident execution invalidated during SPH particle upload');
      }
      const mlsUploadStartedAtMs = nowMs();
      const resolvedMlsUpload = continuationAvailable
        ? continuationUploads.mlsMpmParticleUpload
        : workerLaneDeviceOwnsStaticPreparation
        ? mlsMpmGpuParticleUpload
        : preferWebGpu
        ? await refreshMlsMpmGpuParticleBuffers({
          preferWebGpu,
          navigatorRef: overrideNavigatorRef,
          device,
          deviceResult: resolvedDeviceResult,
          authorityGeneration: executionGeneration
        })
        : mlsMpmGpuParticleUpload;
      residentStepsMarkStage('mlsUploadMs', mlsUploadStartedAtMs);
      markResidentStepsProgress('resident-steps-mls-upload-ready', {
        uploadStatus: resolvedMlsUpload?.status ?? null
      });
      if (residentRequestBecameStale()) {
        releaseContinuationBorrow();
        return staleBeforeCompute('resident execution invalidated during MLS-MPM particle upload');
      }
      const thermalUploadStartedAtMs = nowMs();
      const resolvedThermalResponseGraphUpload = (
        preferWebGpu && !workerLaneDeviceOwnsStaticPreparation
      )
        ? await refreshSphThermalResponseGraphBuffers({
          preferWebGpu,
          navigatorRef: overrideNavigatorRef,
          device,
          deviceResult: resolvedDeviceResult,
          authorityGeneration: executionGeneration
        })
        : (workerLaneDeviceOwnsStaticPreparation
            ? null
            : sphThermalResponseGraphUpload);
      residentStepsMarkStage('thermalUploadMs', thermalUploadStartedAtMs);
      markResidentStepsProgress('resident-steps-thermal-upload-ready', {
        uploadStatus: resolvedThermalResponseGraphUpload?.status
          ?? (workerLaneDeviceOwnsStaticPreparation
            ? 'deferred-to-worker-lane-device'
            : null),
        graphCount: resolvedThermalResponseGraphUpload?.graphCount ?? null
      });
      const mechanicsMaterialUploadStartedAtMs = nowMs();
      const resolvedMechanicsMaterialPhaseUpload = (
        preferWebGpu && !workerLaneDeviceOwnsStaticPreparation
      )
        ? await refreshMlsMpmMechanicsMaterialPhaseUpload({
          preferWebGpu,
          navigatorRef: overrideNavigatorRef,
          device,
          deviceResult: resolvedDeviceResult,
          authorityGeneration: executionGeneration
        })
        : (workerLaneDeviceOwnsStaticPreparation
            ? null
            : mlsMpmMechanicsMaterialPhaseUpload);
      residentStepsMarkStage('mechanicsMaterialUploadMs', mechanicsMaterialUploadStartedAtMs);
      markResidentStepsProgress('resident-steps-mechanics-material-upload-ready', {
        uploadStatus: resolvedMechanicsMaterialPhaseUpload?.status
          ?? (workerLaneDeviceOwnsStaticPreparation
            ? 'deferred-to-worker-lane-device'
            : null),
        phaseRecordCount: resolvedMechanicsMaterialPhaseUpload?.phaseRecordCount ?? null
      });
      if (residentRequestBecameStale()) {
        releaseContinuationBorrow();
        return staleBeforeCompute('resident execution invalidated during GPU upload preparation');
      }
      const pressureRowsOwnerDevice = webGpuBufferDevice(effectivePressureInterfaceForceRowsBuffer);
      const pressureRowsDeviceMatches = (
        !effectivePressureInterfaceForceRowsBuffer
        || pressureRowsOwnerDevice === resolvedDeviceResult?.device
      ) && (
        !effectivePressureInterfaceForceSolver
        || pressureInterfaceForceRowsUploadApproved({
          pressureInterfaceForceSolver: effectivePressureInterfaceForceSolver,
          pressureInterfaceGridForceAdmission: effectivePressureInterfaceGridForceAdmission,
          forceRowCount: Math.max(
            0,
            Math.round(Number(effectivePressureInterfaceForceSolver?.forceRowCount) || 0)
          ),
          device: resolvedDeviceResult?.device || null
        })
      );
      const devicePressureInterfaceForceSolver = (
        pressureRowsDeviceMatches && !workerLaneDeviceOwnsStaticPreparation
      )
        ? effectivePressureInterfaceForceSolver
        : null;
      const devicePressureInterfaceForceRowsBuffer = (
        pressureRowsDeviceMatches && !workerLaneDeviceOwnsStaticPreparation
      )
        ? effectivePressureInterfaceForceRowsBuffer
        : null;
      const devicePressureInterfaceGridForceAdmission = (
        pressureRowsDeviceMatches && !workerLaneDeviceOwnsStaticPreparation
      )
        ? effectivePressureInterfaceGridForceAdmission
        : null;
      if (!pressureRowsDeviceMatches && !workerLaneDeviceOwnsStaticPreparation) {
        scene.userData.sphPressureInterfaceForceRowsDeviceMismatch = {
          schema: 'peercompute.ulg.sph-pressure-interface-force-rows-device-mismatch.v0',
          status: 'pressure-interface-force-rows-rejected-cross-device',
          producerDeviceId: webGpuDeviceId(pressureRowsOwnerDevice),
          consumerDeviceId: webGpuDeviceId(resolvedDeviceResult?.device),
          updatedAtMs: nowMs(),
          scientificValidation: false,
          sphValidation: false,
          fullPhysicsValidation: false
        };
      } else {
        scene.userData.sphPressureInterfaceForceRowsDeviceMismatch = null;
      }
      let resolvedPressureForceRowsUpload = null;
      let pressureForceRowsBorrow = null;
      try {
        markResidentStepsProgress('resident-steps-borrowing-pressure-rows', {
          pressureSolverStatus: devicePressureInterfaceForceSolver?.status ?? null,
          pressureRowsRetained: Boolean(devicePressureInterfaceForceRowsBuffer)
        });
        const pressureRowsStartedAtMs = nowMs();
        pressureForceRowsBorrow = borrowPressureInterfaceForceRowsForStage({
          pressureInterfaceForceSolver: devicePressureInterfaceForceSolver,
          pressureInterfaceForceRowsBuffer: devicePressureInterfaceForceRowsBuffer,
          consumerStage: 'mls-mpm-resident-steps-grid-update',
          reason: 'retained-pressure-interface-force-rows-resident-steps'
        });
        resolvedPressureForceRowsUpload = devicePressureInterfaceForceRowsBuffer
          ? null
          : uploadPressureInterfaceForceRowsBuffer({
            pressureInterfaceForceSolver: devicePressureInterfaceForceSolver,
            pressureInterfaceGridForceAdmission: devicePressureInterfaceGridForceAdmission,
            device: device || resolvedDeviceResult?.device || null,
            retainInScene: false
          });
        residentStepsMarkStage('pressureRowsMs', pressureRowsStartedAtMs);
        markResidentStepsProgress('resident-steps-running-kernels', {
          pressureRowsUploadStatus: resolvedPressureForceRowsUpload?.status ?? null,
          pressureRowsRetained: Boolean(devicePressureInterfaceForceRowsBuffer)
        });
        const residentStepsOptions = {
          sphParticleState: sourceSphParticleState,
          mlsMpmParticleState: sourceMlsMpmParticleState,
          sphParticleUpload: resolvedSphUpload,
          mlsMpmParticleUpload: resolvedMlsUpload,
          schroederSpatialSuccessorSourceFamily:
            continuationUploads?.schroederSpatialSuccessorSourceFamily
            ?? null,
          gridSpacingM,
          boxDimsM: dims,
          dt: effectiveDt,
          gravityMPerS2: effectiveGravity,
          internalPressureScale: effectiveInternalPressureScale,
          ambientPressurePa: effectiveAmbientPressurePa,
          ambientReferenceDensityKgPerM3,
          // Preset identity does not choose the gas path. Every SS schedule
          // presents its current particles to the shared candidate union;
          // phase and thermodynamic rows decide whether publication is empty.
          gasPressureMechanicsBoundaryEnabled:
            requestedSchroederSimulation === true,
          particleGasLedgerActionable:
            requestedParticleGasLedgerActionable,
          mechanicsSubmitBurstSteps,
          tier0RealtimePacing,
          cflFactor,
          ...(requestedPhaseVolumeMaxImpulseFraction == null
            ? {}
            : {
                phaseVolumeMaxImpulseFraction:
                  requestedPhaseVolumeMaxImpulseFraction
              }),
          preferWebGpu,
          pressureInterfaceForceRowsBuffer: devicePressureInterfaceForceRowsBuffer
            ?? resolvedPressureForceRowsUpload?.buffer
            ?? null,
          pressureInterfaceForceSolver: devicePressureInterfaceForceSolver,
          pressureInterfaceGridForceAdmission: devicePressureInterfaceGridForceAdmission,
          residentProductMass: continuationResidentProductMass,
          pressureFeedback: pressureFeedback || pressureFeedbackFromGasPressureSummary(gasPressureSummary),
          gasPressureSummary,
          pressureInterfaceGasCellFieldImport,
          pressureInterfaceGasCellFieldAdmission,
          contactKinematicsParticleBinMetadataReadback:
            requestedContactKinematicsParticleBinMetadataReadback,
          // Interactive contact-solver preset (clamped): the demo route
          // declares its own sealed budget instead of inheriting the
          // batch/native default. contactSolverEnabled=false declares the
          // explicit contact-free bulk profile (worker enforces
          // eligibility against its law-activation receipt).
          contactSolverEnabled: requestedSchroederContactSolverEnabled,
          consumeCompactMechanicsView:
            consumeCompactMechanicsView !== false,
          observeCanonicalSpatialAuthority:
            observeCanonicalSpatialAuthority === true,
          contactJacobiIterations: requestedContactJacobiIterations,
          contactCleanupPassBudget: requestedContactCleanupPassBudget,
          contactInnerRounds: requestedContactInnerRounds,
          contactCleanupProfileReadback:
            requestedContactCleanupProfileReadback,
          residentGpuTimestampProfilingRequested:
            enableResidentGpuTimestampProfiling,
          reactionParticleBinMetadataReadback:
            requestedReactionParticleBinMetadataReadback,
          navigatorRef: overrideNavigatorRef,
          device,
          deviceResult: resolvedDeviceResult,
          stageMechanicsTraceEnabled,
          readbackMode: requestedReadbackMode,
          thermalMaterialTable: effectiveThermalMaterialTable,
          mechanicsMaterialTable: mlsMpmMechanicsMaterialTable,
          ...(effectiveDispersedMediumOpticsSeedRows
            ? {
                dispersedMediumOpticalClosureTable:
                  sphDispersedMediumOpticalClosureTable,
                dispersedMediumOpticsSeedRows:
                  effectiveDispersedMediumOpticsSeedRows
              }
            : {}),
          thermalStepOptions: {
            thermalClosureGraphSet: sphThermalClosureGraphBuffers,
            thermalClosureGraphBank: sphThermalClosureGraphBuffers?.graphBank ?? null,
            thermalPhaseResponseTable: sphThermalPhaseResponseTable,
            thermalResponseGraphUpload: resolvedThermalResponseGraphUpload,
            ...resolvedSceneThermalStepOptions,
            ...(resolvedSceneThermalStepOptions.thermalPotentialEnabled !== false
              && (
                resolvedSceneThermalStepOptions.thermalPotentialEnabled === true
                || sourceSphParticleState?.thermalPotentialEnabled === true
              )
              && lawGroups.thermal === true
              && requestedSchroederSimulation === true
              && effectiveThermalMaterialTable != null
              ? { thermalPotentialEnabled: true }
              : {})
          },
          mechanicsRefreshOptions: {
            mechanicsMaterialPhaseUpload: resolvedMechanicsMaterialPhaseUpload
          },
          reactionTable: effectiveReactionTable,
          reactionStepOptions: {
            thermalClosureGraphSet: sphThermalClosureGraphBuffers,
            thermalClosureGraphBank: sphThermalClosureGraphBuffers?.graphBank ?? null,
            thermalPhaseResponseTable: sphThermalPhaseResponseTable,
            thermalResponseGraphUpload: resolvedThermalResponseGraphUpload,
            allowCompactNonSsProductPlacement: !requestedSchroederSimulation
          },
          cohortRanges: cohortRangesFromRenderDomainCounts(currentRenderDomainCounts),
          parityTolerances,
          p2gRunner,
          gridUpdateRunner,
          g2pRunner,
          spatialMechanicalProposalCapture,
          ...(eshkolSse1Engine === true || backend === 'eshkol-sse1'
            ? {
                eshkolSse1Engine: true,
                backend: 'eshkol-sse1',
                physicalLawGroups: {
                  ...lawGroups,
                  surfaceTension: Boolean(
                    (currentRequestedPhysicalLawGroups?.surfaceTension ?? lawGroups.surfaceTension)
                    && lawGroups.mechanics
                  ),
                  reactions: Boolean(
                    currentRequestedPhysicalLawGroups?.reactions ?? lawGroups.reactions
                  )
                },
                ...(eshkolSse1Options ? { eshkolSse1Options } : {})
              }
            : {}),
          stepCount: normalizedStepCount,
          compactSummaryMode: requestedCompactSummaryMode,
          compactSummaryScope: requestedCompactSummaryScope,
          retainIntermediateSteps,
          onResidentStageProgress(progress = {}) {
            markResidentStepsProgress(progress.status || 'resident-steps-inner-progress', {
              innerProgress: progress,
              currentStage: progress.stage ?? null,
              stepIndex: progress.stepIndex ?? progress.sequenceIndex ?? null,
              stageElapsedMs: progress.elapsedMs ?? null
            });
          },
          onDeviceLost() {
            clearCachedOpticalGpuDeviceResult({
              device: device || resolvedDeviceResult?.device || null
            });
          },
          fuseNoFullResidentMechanicsSequence: requestedFuseNoFullResidentMechanicsSequence,
          fuseNoFullResidentMechanicsActiveGrid: requestedFuseNoFullResidentMechanicsActiveGrid,
          measureFusedSequenceQueueFence: requestedMeasureFusedSequenceQueueFence,
          activeGridDispatchPlanRefreshMode: requestedActiveGridDispatchPlanRefreshMode,
          activeGridSafetyCells: normalizedActiveGridSafetyCells,
          schroederPressureInterfaceOwnerScopeDiagnosticReadback:
            requestedSchroederPressureInterfaceOwnerScopeDiagnosticReadback
        };
        const compactSchroederSuccessorEpochIdentityForScene = (identity = null) => {
          if (!identity || typeof identity !== 'object') return null;
          return {
            storageGeneration: identity.storageGeneration ?? null,
            physicsTick: identity.physicsTick ?? null,
            physicsSubstep: identity.physicsSubstep ?? null,
            positionEpoch: identity.positionEpoch ?? null,
            topologyEpoch: identity.topologyEpoch ?? null,
            chartEpoch: identity.chartEpoch ?? null,
            levelEpoch: identity.levelEpoch ?? null,
            supportEpoch: identity.supportEpoch ?? null
          };
        };
        const schroederStepLocalState = {
            get cachedSchroederPhaseVolumeAssignmentOverlayFeedback() { return cachedSchroederPhaseVolumeAssignmentOverlayFeedback; },
            get cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary() { return cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary; },
            get cflFactor() { return cflFactor; },
            set cflFactor(value) { cflFactor = value; },
            get compactSchroederSuccessorEpochIdentityForScene() { return compactSchroederSuccessorEpochIdentityForScene; },
            get effectiveDt() { return effectiveDt; },
            get effectiveGravity() { return effectiveGravity; },
            get executionGeneration() { return executionGeneration; },
            get markResidentStepsProgress() { return markResidentStepsProgress; },
            get normalizedStepCount() { return normalizedStepCount; },
            get overrideNavigatorRef() { return overrideNavigatorRef; },
            set overrideNavigatorRef(value) { overrideNavigatorRef = value; },
            get requestedActiveGridDispatchPlanRefreshMode() { return requestedActiveGridDispatchPlanRefreshMode; },
            get requestedCompactSummaryMode() { return requestedCompactSummaryMode; },
            get requestedCompactSummaryScope() { return requestedCompactSummaryScope; },
            get requestedReadbackMode() { return requestedReadbackMode; },
            get requestedSchroederBaseGridSpacingM() { return requestedSchroederBaseGridSpacingM; },
            get requestedSchroederEnableActiveNodeIndex() { return requestedSchroederEnableActiveNodeIndex; },
            get requestedSchroederEnableActiveNodeSortedIndex() { return requestedSchroederEnableActiveNodeSortedIndex; },
            get requestedSchroederEnableLevelChainMechanics() { return requestedSchroederEnableLevelChainMechanics; },
            get requestedSchroederEnableMechanicsFieldPairV2() { return requestedSchroederEnableMechanicsFieldPairV2; },
            get requestedSchroederEnablePortableSummary() { return requestedSchroederEnablePortableSummary; },
            get requestedSchroederEnableTwoLevelMechanics() { return requestedSchroederEnableTwoLevelMechanics; },
            get requestedSchroederMaxLevel() { return requestedSchroederMaxLevel; },
            get requestedSchroederMinLevel() { return requestedSchroederMinLevel; },
            get requestedSchroederParticleStorageAllocatorAdmission() { return requestedSchroederParticleStorageAllocatorAdmission; },
            set requestedSchroederParticleStorageAllocatorAdmission(value) { requestedSchroederParticleStorageAllocatorAdmission = value; },
            get requestedSchroederParticleStorageFreeList() { return requestedSchroederParticleStorageFreeList; },
            get requestedSchroederParticleStorageMaterializationAdmission() { return requestedSchroederParticleStorageMaterializationAdmission; },
            set requestedSchroederParticleStorageMaterializationAdmission(value) { requestedSchroederParticleStorageMaterializationAdmission = value; },
            get requestedSchroederParticleStorageSlotAssignmentAdmission() { return requestedSchroederParticleStorageSlotAssignmentAdmission; },
            set requestedSchroederParticleStorageSlotAssignmentAdmission(value) { requestedSchroederParticleStorageSlotAssignmentAdmission = value; },
            get requestedSchroederPhaseVolumeMigrationAdmission() { return requestedSchroederPhaseVolumeMigrationAdmission; },
            set requestedSchroederPhaseVolumeMigrationAdmission(value) { requestedSchroederPhaseVolumeMigrationAdmission = value; },
            get requestedSchroederPhaseVolumeSplitMergeAdmission() { return requestedSchroederPhaseVolumeSplitMergeAdmission; },
            set requestedSchroederPhaseVolumeSplitMergeAdmission(value) { requestedSchroederPhaseVolumeSplitMergeAdmission = value; },
            get requestedSchroederSelectedLevel() { return requestedSchroederSelectedLevel; },
            get requestedSchroederSpatialArenaCount() { return requestedSchroederSpatialArenaCount; },
            get requestedSchroederStateDeltaMergeAdmission() { return requestedSchroederStateDeltaMergeAdmission; },
            set requestedSchroederStateDeltaMergeAdmission(value) { requestedSchroederStateDeltaMergeAdmission = value; },
            get requestedSchroederTileCellCount() { return requestedSchroederTileCellCount; },
            get requestedSchroederTwoLevelFineSubstepCount() { return requestedSchroederTwoLevelFineSubstepCount; },
            get requestedSchroederTwoLevelMechanicsAuthority() { return requestedSchroederTwoLevelMechanicsAuthority; },
            get resolvedDeviceResult() { return resolvedDeviceResult; },
            get retainIntermediateSteps() { return retainIntermediateSteps; },
            set retainIntermediateSteps(value) { retainIntermediateSteps = value; },
            get schroederActiveNodeSortedIndexPolicyMode() { return schroederActiveNodeSortedIndexPolicyMode; },
            set schroederActiveNodeSortedIndexPolicyMode(value) { schroederActiveNodeSortedIndexPolicyMode = value; },
            get schroederEnableCrossLevelCoupling() { return schroederEnableCrossLevelCoupling; },
            set schroederEnableCrossLevelCoupling(value) { schroederEnableCrossLevelCoupling = value; },
            get schroederEnableLawNeighborCandidates() { return schroederEnableLawNeighborCandidates; },
            set schroederEnableLawNeighborCandidates(value) { schroederEnableLawNeighborCandidates = value; },
            get schroederEnableLawQueue() { return schroederEnableLawQueue; },
            set schroederEnableLawQueue(value) { schroederEnableLawQueue = value; },
            get schroederEnableLiquidPhaseSlotRefinement() { return schroederEnableLiquidPhaseSlotRefinement; },
            set schroederEnableLiquidPhaseSlotRefinement(value) { schroederEnableLiquidPhaseSlotRefinement = value; },
            get schroederEnablePhaseSlotRefinement() { return schroederEnablePhaseSlotRefinement; },
            set schroederEnablePhaseSlotRefinement(value) { schroederEnablePhaseSlotRefinement = value; },
            get schroederEnablePhaseVolumeMigration() { return schroederEnablePhaseVolumeMigration; },
            set schroederEnablePhaseVolumeMigration(value) { schroederEnablePhaseVolumeMigration = value; },
            get schroederGpuTimestampRecorder() { return schroederGpuTimestampRecorder; },
            set schroederGpuTimestampRecorder(value) { schroederGpuTimestampRecorder = value; },
            get schroederHierarchyHostTiming() { return schroederHierarchyHostTiming; },
            get schroederLawNeighborCandidateReadbackMode() { return schroederLawNeighborCandidateReadbackMode; },
            set schroederLawNeighborCandidateReadbackMode(value) { schroederLawNeighborCandidateReadbackMode = value; },
            get schroederLawNeighborTraversalPolicyMode() { return schroederLawNeighborTraversalPolicyMode; },
            set schroederLawNeighborTraversalPolicyMode(value) { schroederLawNeighborTraversalPolicyMode = value; },
            get schroederPortableSummaryPeerComputeUseCase() { return schroederPortableSummaryPeerComputeUseCase; },
            set schroederPortableSummaryPeerComputeUseCase(value) { schroederPortableSummaryPeerComputeUseCase = value; },
            get spatialMechanicalProposalRunner() { return spatialMechanicalProposalRunner; },
            set spatialMechanicalProposalRunner(value) { spatialMechanicalProposalRunner = value; },
            get spatialThermalProposalObserver() { return spatialThermalProposalObserver; },
            set spatialThermalProposalObserver(value) { spatialThermalProposalObserver = value; },
            get spatialThermalProposalRunner() { return spatialThermalProposalRunner; },
            set spatialThermalProposalRunner(value) { spatialThermalProposalRunner = value; }
          };
          const compactSchroederSuccessorEpochEvidenceForScene = (...args) => compactSchroederSuccessorEpochEvidenceForSceneRecord(schroederStepRunnersCtx, schroederStepLocalState, ...args);
          const compactSchroederSameLevelMechanicsForScene = (...args) => compactSchroederSameLevelMechanicsForSceneRecord(schroederStepRunnersCtx, schroederStepLocalState, ...args);
          const attachSchroederSceneStepArtifacts = (...args) => attachSchroederSceneStepArtifactsRecord(schroederStepRunnersCtx, schroederStepLocalState, ...args);
          const runSchroederSceneResidentSteps = (...args) => runSchroederSceneResidentStepsRecord(schroederStepRunnersCtx, schroederStepLocalState, ...args);
          const runGenericResidentStepsWithSuccessorRetirement = (...args) => runGenericResidentStepsWithSuccessorRetirementRecord(schroederStepRunnersCtx, schroederStepLocalState, ...args);
        let execution = null;
        let workerLaneRouteExecution = false;
        const kernelsStartedAtMs = nowMs();
        if (
          computeManager
          && typeof computeManager.submitTask === 'function'
          && requestedResidentComputeManagerMode !== 'direct'
          && !requestedSchroederSimulation
        ) {
          const continuationTaskStateKey = continueFromResidentState
            ? (mlsMpmResidentSteps?.computeManagerTask?.stateKey
              || mlsMpmResidentSteps?.stateManagerCommit?.stateKey
              || mlsMpmResidentSteps?.commitDelta?.payload?.stateKey
              || null)
            : null;
          const taskStateKey = computeTaskStateKey
            || continuationTaskStateKey
            || `ulg:sph-resident-state:${signature}`;
          const taskStateKeySource = computeTaskStateKey
            ? 'caller-provided'
            : (continuationTaskStateKey
                ? 'previous-continuation-lane-state-key'
                : 'signature-derived-initial-state-key');
          const effectiveComputeTaskLaneId = scopedResidentComputeLaneId(computeTaskLaneId, taskStateKey);
          const resolvedComputeTaskModulePath = computeTaskModulePath
            || computeManager.ulgResidentComputeTaskModulePath
            || 'src/runtime/sph/sphMlsMpmGpuStep.js';
          markResidentStepsProgress('resident-steps-compute-manager-task-submitted', {
            laneId: effectiveComputeTaskLaneId,
            requestedLaneId: computeTaskLaneId,
            stateKey: taskStateKey,
            stateKeySource: taskStateKeySource
          });
          const submission = await submitMlsMpmResidentStepsComputeTask({
            computeManager,
            ...residentStepsOptions,
            modulePath: resolvedComputeTaskModulePath,
            taskId: `ulg:sph-resident-steps:${signature}`,
            laneId: effectiveComputeTaskLaneId,
            stateKey: taskStateKey,
            domainKey: computeTaskDomainKey
          });
          execution = submission?.result
            || submission?.taskResult
            || submission?.execution
            || submission?.value
            || submission;
          if (!execution?.finalStep) {
            throw new Error('ComputeManager resident-steps task did not return an inline execution envelope for scene-local publication');
          }
          const shouldRequireStateManagerCommit = requireStateManagerCommit ?? Boolean(residentStateManager);
          let stateManagerCommit = null;
          if (residentStateManager) {
            stateManagerCommit = readResidentStepsCommittedWarmDelta(residentStateManager, {
              delta: execution.commitDelta,
              taskId: `ulg:sph-resident-steps:${signature}`,
              scope: execution.commitDelta?.scope || 'ulg-sph-resident-pass-dag'
            });
            execution.stateManagerCommit = {
              ...stateManagerCommit,
              warmEntry: stateManagerCommit.warmEntry
                ? {
                    version: stateManagerCommit.warmEntry.version ?? null,
                    ts: stateManagerCommit.warmEntry.ts ?? null,
                    payloadSchema: stateManagerCommit.warmEntry.payload?.schema ?? null,
                    payloadStateKey: stateManagerCommit.warmEntry.payload?.stateKey ?? null,
                    payloadCompletedStepCount: stateManagerCommit.warmEntry.payload?.completedStepCount ?? null
                  }
                : null
            };
            if (!stateManagerCommit.accepted) {
              markResidentStepsProgress('resident-steps-state-manager-commit-rejected', {
                reason: stateManagerCommit.reason,
                issues: stateManagerCommit.issues
              });
              if (shouldRequireStateManagerCommit) {
                throw new Error(`ComputeManager resident-steps StateManager commit was not accepted: ${stateManagerCommit.reason || 'missing-commit'}`);
              }
            } else {
              markResidentStepsProgress('resident-steps-state-manager-commit-accepted', {
                taskId: stateManagerCommit.taskId,
                stateKey: stateManagerCommit.stateKey,
                warmEntryVersion: stateManagerCommit.warmEntryVersion
              });
            }
          } else if (shouldRequireStateManagerCommit) {
            throw new Error('ComputeManager resident-steps publication requires a StateManager commit, but no residentStateManager was provided');
          }
          execution.computeManagerTask = {
            schema: 'peercompute.ulg.sph-scene-resident-compute-manager-task.v0',
            status: stateManagerCommit?.accepted
              ? 'state-manager-committed-inline-execution-returned'
              : 'inline-execution-returned',
            laneId: effectiveComputeTaskLaneId,
            requestedLaneId: computeTaskLaneId,
            stateKey: taskStateKey,
            stateKeySource: taskStateKeySource,
            domainKey: computeTaskDomainKey,
            submissionStatus: submission?.status ?? null,
            acceptedTaskId: submission?.acceptedTaskId ?? submission?.taskId ?? null,
            solverId: execution?.peerComputeSolverTask?.solverId ?? submission?.solverId ?? null,
            solverTaskCreated: execution?.peerComputeSolverTask?.created === true,
            solverTaskStatus: execution?.peerComputeSolverTask?.status ?? null,
            solverTaskSchema: execution?.peerComputeSolverTask?.solverTaskSchema ?? null,
            solverTaskAffinityKey: execution?.peerComputeSolverTask?.affinityKey ?? null,
            solverTaskWarmDeltaScope: execution?.peerComputeSolverTask?.warmDeltaScope ?? null,
            stateManagerCommitAccepted: stateManagerCommit?.accepted ?? false,
            stateManagerCommitStatus: stateManagerCommit?.status ?? null,
            stateManagerCommitReason: stateManagerCommit?.reason ?? null
          };
          markResidentStepsProgress('resident-steps-compute-manager-task-complete', {
            backend: execution?.backend ?? null,
            completedStepCount: execution?.completedStepCount ?? null,
            laneId: effectiveComputeTaskLaneId,
            requestedLaneId: computeTaskLaneId,
            stateManagerCommitStatus: stateManagerCommit?.status ?? null
          });
        } else if (requestedSchroederSimulation) {
          // W4b: the worker-owned resident lane routes AHEAD of the direct
          // scene-resident path. Once an admitted worker schedule starts, its
          // private buffers may advance even when the authority commit later
          // fails. A page-side retry would therefore consume stale source rows
          // and, for authoritative two-level mechanics, lacks the worker's
          // same-device S9-C/material uploads. Preserve the worker failure and
          // stop; never disguise it with a second direct execution.
          const workerLaneAdmission = workerLanePreparationAdmission
            || workerLaneRouteAdmission({
              computeManager,
              residentStateManager
            });
          const resolveCachedWorkerResidentStepOptions = (input, factory) => {
            const ignoredNestedGpuKeys = new Set([
              'thermalResponseGraphUpload',
              'mechanicsMaterialPhaseUpload'
            ]);
            const shallowWorkerOptionEqual = (left, right, depth = 0) => {
              if (Object.is(left, right)) return true;
              if (left == null || right == null) return false;
              if (typeof left !== 'object' || typeof right !== 'object') return false;
              if (ArrayBuffer.isView(left) || ArrayBuffer.isView(right)) return false;
              if (depth >= 8) return false;
              if (Array.isArray(left) || Array.isArray(right)) {
                if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
                  return false;
                }
                for (let i = 0; i < left.length; i += 1) {
                  if (!shallowWorkerOptionEqual(left[i], right[i], depth + 1)) return false;
                }
                return true;
              }
              const leftProto = Object.getPrototypeOf(left);
              const rightProto = Object.getPrototypeOf(right);
              if (
                (leftProto !== Object.prototype && leftProto !== null)
                || (rightProto !== Object.prototype && rightProto !== null)
              ) {
                return false;
              }
              const leftKeys = Object.keys(left).filter((k) => !ignoredNestedGpuKeys.has(k));
              const rightKeys = Object.keys(right).filter((k) => !ignoredNestedGpuKeys.has(k));
              if (leftKeys.length !== rightKeys.length) return false;
              for (let i = 0; i < leftKeys.length; i += 1) {
                const key = leftKeys[i];
                if (!Object.prototype.hasOwnProperty.call(right, key)) return false;
                if (!shallowWorkerOptionEqual(left[key], right[key], depth + 1)) return false;
              }
              return true;
            };
            const snapshotOptionField = (value, depth = 0) => {
              if (value == null || typeof value !== 'object' || ArrayBuffer.isView(value) || depth >= 8) {
                return value;
              }
              if (Array.isArray(value)) {
                return value.map((entry) => snapshotOptionField(entry, depth + 1));
              }
              const proto = Object.getPrototypeOf(value);
              if (proto !== Object.prototype && proto !== null) return value;
              const copy = {};
              for (const [k, v] of Object.entries(value)) {
                if (ignoredNestedGpuKeys.has(k)) continue;
                copy[k] = snapshotOptionField(v, depth + 1);
              }
              return copy;
            };
            const prior = workerSchroederLaneState?.cachedWorkerResidentStepOptionsEntry ?? null;
            if (
              prior
              && !workerSchroederLaneState.poisoned
              && workerSchroederLaneState.configurationSignature === workerLaneConfigurationSignature
              && WORKER_RESIDENT_STEP_OPTION_FIELDS.every((field) =>
                shallowWorkerOptionEqual(
                  input[field],
                  prior.snapshot[field],
                  0
                )
              )
            ) {
              return prior.cloned;
            }
            const cloned = factory();
            const snapshot = {};
            for (const field of WORKER_RESIDENT_STEP_OPTION_FIELDS) {
              snapshot[field] = snapshotOptionField(input[field], 0);
            }
            if (workerSchroederLaneState && !workerSchroederLaneState.poisoned) {
              workerSchroederLaneState.cachedWorkerResidentStepOptionsEntry = {
                snapshot,
                cloned
              };
            }
            return cloned;
          };
          const workerLaneScheduleArgs = {
            configurationSignature: workerLaneConfigurationSignature,
            stepCount: normalizedStepCount,
            progressEverySteps: requestedWorkerLaneProgressEverySteps,
            workerLiveParticlePreview: workerLiveParticlePreview === true,
            sphParticleState: sourceSphParticleState,
            mlsMpmParticleState: sourceMlsMpmParticleState,
            sphParticleUpload: resolvedSphUpload,
            gridSpacingM,
            boxDimsM: dims,
            dt: effectiveDt,
            gravityMPerS2: effectiveGravity,
            cflFactor,
            selectedLevel: requestedSchroederSelectedLevel,
            baseGridSpacingM: requestedSchroederBaseGridSpacingM,
            minLevel: requestedSchroederMinLevel,
            maxLevel: requestedSchroederMaxLevel,
            tileCellCount: requestedSchroederTileCellCount,
            spatialArenaCount: requestedSchroederSpatialArenaCount,
            enableMechanicsFieldPairV2:
              requestedSchroederEnableMechanicsFieldPairV2,
            enableTwoLevelMechanics:
              requestedSchroederEnableTwoLevelMechanics,
            ...(requestedSchroederEnableLevelChainMechanics
              ? { enableLevelChainMechanics: true }
              : {}),
            twoLevelMechanicsAuthority:
              requestedSchroederTwoLevelMechanicsAuthority,
            twoLevelFineSubstepCount:
              requestedSchroederTwoLevelFineSubstepCount,
            spatialKeyChurnProfileRequested:
              requestedSchroederSpatialKeyChurnProfile,
            hierarchyConfig: requestedSchroederWorkerHierarchyConfig,
            residentStepOptions: resolveCachedWorkerResidentStepOptions(
              {
                ...residentStepsOptions,
                reactionActivationWatchTable:
                  effectiveReactionActivationWatchTable
              },
              () => createSchroederWorkerResidentStepOptions({
                ...residentStepsOptions,
                reactionActivationWatchTable:
                  effectiveReactionActivationWatchTable
              })
            ),
            dynamicReactionRoutingAllowed:
              authoritativeDynamicReactionRouting,
            requestedReadbackMode,
            markResidentStepsProgress,
            computeManager,
            residentStateManager,
            computeTaskDomainKey
          };
          if (workerLaneAdmission.eligible) {
            try {
              const lane = await runWorkerLaneSchroederResidentSchedule(
                workerLaneScheduleArgs
              );
              execution = workerLaneResidentExecutionFromScheduleResult({
                lane,
                requestedReadbackMode,
                compactSummaryMode: requestedCompactSummaryMode,
                compactSummaryScope: requestedCompactSummaryScope
              });
              scene.userData.sphWorkerLaneLastFallback = null;
              workerLaneRouteExecution = true;
            } catch (workerLaneError) {
              if (workerSchroederLaneState) {
                // A schedule whose authority commit failed has physically
                // advanced worker-private buffers but was not admitted as the
                // next authoritative state. Never continue that split-brain
                // lane; the next attempt must seed a fresh generation.
                workerSchroederLaneState.poisoned = true;
              }
              const fallbackReason =
                workerLaneError?.workerLaneFallbackReason
                || 'worker-lane-schedule-error';
              const fallbackDetail =
                workerLaneError?.workerLaneFallbackDetail
                ?? (workerLaneError instanceof Error
                  ? workerLaneError.message
                  : String(workerLaneError));
              scene.userData.sphWorkerLaneLastFallback = {
                schema: 'peercompute.ulg.sph-scene-worker-lane-fallback.v0',
                status: 'worker-lane-failed-closed-no-direct-fallback',
                reason: fallbackReason,
                detail: fallbackDetail
              };
              markResidentStepsProgress('resident-steps-worker-lane-failed-closed', {
                reason: fallbackReason,
                detail: fallbackDetail
              });
              throw workerLaneError;
            }
          } else if (workerLaneAdmission.requested) {
            // A requested worker-owned renderer is part of the acceptance
            // contract. Running a direct page route here would neither satisfy
            // that contract nor share the worker-private retained state.
            scene.userData.sphWorkerLaneLastFallback = {
              schema: 'peercompute.ulg.sph-scene-worker-lane-fallback.v0',
              status: 'worker-lane-admission-failed-closed-no-direct-fallback',
              reason: workerLaneAdmission.reason,
              detail: workerLaneAdmission.detail
            };
            markResidentStepsProgress('resident-steps-worker-lane-admission-failed-closed', {
              reason: workerLaneAdmission.reason,
              detail: workerLaneAdmission.detail
            });
            throw workerLaneFallbackError(
              workerLaneAdmission.reason,
              workerLaneAdmission.detail
            );
          } else {
            // Worker lane not requested: this IS the direct route, not a
            // fallback — no seal. A requested-but-unready lane was rejected
            // by the fail-closed branch above.
            execution = await runSchroederSceneResidentSteps(
              residentStepsOptions
            );
          }
        } else {
          execution = await runGenericResidentStepsWithSuccessorRetirement(
            residentStepsOptions
          );
        }
        execution.residentComputeManagerMode = workerLaneRouteExecution
          ? 'worker-owned-resident-lane'
          : (requestedSchroederSimulation
            ? 'direct-schroeder-scene'
            : requestedResidentComputeManagerMode);
        execution.residentComputeManagerActive = Boolean(execution.computeManagerTask);
        residentStepsMarkStage('kernelsWallMs', kernelsStartedAtMs);
        markResidentStepsProgress('resident-steps-kernels-complete', {
          backend: execution?.backend ?? null,
          completedStepCount: execution?.completedStepCount ?? null,
          stageTiming: execution?.finalStep?.stageTiming || null
        });
        const postKernelPublicationStartedAtMs = nowMs();
        execution.requestedReadbackMode = requestedReadbackMode;
        execution.compactSummaryMode = requestedCompactSummaryMode;
        execution.compactSummaryScope = requestedCompactSummaryScope;
        execution.residentSourceMode = residentSourceMode;
        execution.continuedFromResidentState = continuationAvailable;
        execution.continuationAvailable = Boolean(execution.nextParticleUploads);
        execution.physicalLawGroups = { ...lawGroups };
        execution.ambientPressureEvidence = resolvedAmbientPressureEvidence;
        execution.ambientPressureSource = resolvedAmbientPressureEvidence.source;
        execution.ambientPressurePa = effectiveAmbientPressurePa;
        execution.residentExecutionPolicy = residentExecutionPolicy;
        if (execution.finalStep) {
          execution.finalStep.requestedReadbackMode = requestedReadbackMode;
          execution.finalStep.compactSummaryMode = requestedCompactSummaryMode;
          execution.finalStep.ambientPressurePa = effectiveAmbientPressurePa;
          execution.finalStep.ambientPressureEvidence = resolvedAmbientPressureEvidence;
          execution.finalStep.ambientPressureSource = resolvedAmbientPressureEvidence.source;
        }
        for (const summary of execution.stepSummaries ?? []) {
          summary.requestedReadbackMode = requestedReadbackMode;
          summary.compactSummaryMode = requestedCompactSummaryMode;
          summary.ambientPressurePa = effectiveAmbientPressurePa;
          summary.ambientPressureSource = resolvedAmbientPressureEvidence.source;
        }
        execution.signature = signature;
        // Seal the contact-solver knobs for this resident execution: the
        // requested URL values, the clamped values actually declared, and the
        // per-run seal reported back by the step (or the explicit skipped
        // record when the pair-contact solve did not run).
        {
          const finalStep = execution.finalStep || null;
          const runSealCandidates = [
            finalStep?.spatialMechanicalSolverBudget,
            finalStep?.residentStep?.spatialMechanicalSolverBudget,
            finalStep?.schroederSameLevelMechanics
              ?.spatialMechanicalSolverBudget,
            finalStep?.schroederSameLevelMechanics?.residentStep
              ?.spatialMechanicalSolverBudget
          ];
          execution.contactSolverBudgetSeal = Object.freeze({
            schema: 'peercompute.ulg.sph-demo-contact-solver-budget-seal.v1',
            contactSolver: requestedSchroederContactSolverEnabled ? 1 : 0,
            requested: Object.freeze({
              jacobiIterations: schroederContactJacobiIterations ?? null,
              cleanupPassBudget: schroederContactCleanupPassBudget ?? null,
              innerRounds: schroederContactInnerRounds ?? null
            }),
            clamped: Object.freeze({
              jacobiIterations: requestedContactJacobiIterations,
              cleanupPassBudget: requestedContactCleanupPassBudget,
              innerRounds: requestedContactInnerRounds
            }),
            run: runSealCandidates.find((candidate) => candidate != null)
              ?? Object.freeze({
                schema:
                  'peercompute.ulg.mls-mpm-resident-contact-solver-budget-seal.v1',
                skipped: true,
                reason: requestedSchroederContactSolverEnabled
                  ? 'canonical-spatial-route-not-active'
                  : 'contact-solver-disabled-by-request'
              })
          });
          try {
            globalThis.__ulgContactSolverSeal =
              execution.contactSolverBudgetSeal;
          } catch {
            // Diagnostic seal exposure must never affect the physics step.
          }
        }
        const pressureRowsConsumerQueueEvidence = pressureConsumerQueueEvidenceFromExecution(execution);
        const pressureRowsLeaseEvidence = pressureForceRowsBorrow?.release(
          'released-after-mls-mpm-resident-steps-complete',
          pressureRowsConsumerQueueEvidence
        );
        if (pressureRowsLeaseEvidence) Object.assign(execution, pressureRowsLeaseEvidence);
        const pressureRowsTemporaryUploadCleanupEvidence = destroyTemporaryPressureInterfaceForceRowsUpload({
          upload: resolvedPressureForceRowsUpload,
          execution,
          reason: 'temporary-pressure-interface-force-rows-resident-steps-complete'
        });
        if (pressureRowsTemporaryUploadCleanupEvidence) {
          Object.assign(execution, pressureRowsTemporaryUploadCleanupEvidence);
          resolvedPressureForceRowsUpload = null;
        }
        const publicationRevalidationSignature =
          mlsMpmResidentStepsSignatureFor({
            sphParticleState: sourceSphParticleState,
            mlsMpmParticleState: sourceMlsMpmParticleState,
            gridSpacingM,
            dt: effectiveDt,
            gravityMPerS2: effectiveGravity,
            cflFactor,
            readbackMode: requestedReadbackMode,
            stepCount: normalizedStepCount,
            retainIntermediateSteps,
            compactSummaryMode: requestedCompactSummaryMode,
            compactSummaryScope: requestedCompactSummaryScope,
            residentSourceMode,
            pressureInterfaceForceSolver: effectivePressureInterfaceForceSolver,
            pressureInterfaceGasCellFieldImport,
            residentProductMass: continuationResidentProductMass,
            residentProductMassPublicationRevalidation: true,
            internalPressureScale: effectiveInternalPressureScale,
            ambientPressurePa: effectiveAmbientPressurePa,
            ambientPressureEvidence: resolvedAmbientPressureEvidence,
            mechanicsSubmitBurstSteps,
            tier0RealtimePacing,
            wallTemperaturesK:
              resolvedSceneThermalStepOptions.wallTemperaturesK,
            wallReservoirAuthority:
              resolvedSceneThermalStepOptions.wallReservoirAuthority,
            ambientTemperatureK:
              resolvedSceneThermalStepOptions.ambientTemperatureK,
            thermalEnvironmentAuthority:
              resolvedSceneThermalStepOptions.thermalEnvironmentAuthority,
            physicalLawGroups: lawGroups,
            reactionActivationPolicy: currentReactionActivationPolicy,
            fuseNoFullResidentMechanicsSequence: requestedFuseNoFullResidentMechanicsSequence,
            fuseNoFullResidentMechanicsActiveGrid: requestedFuseNoFullResidentMechanicsActiveGrid,
            measureFusedSequenceQueueFence: requestedMeasureFusedSequenceQueueFence,
            contactKinematicsParticleBinMetadataReadback:
              requestedContactKinematicsParticleBinMetadataReadback,
            contactCleanupProfileReadback:
              requestedContactCleanupProfileReadback,
            residentGpuTimestampProfilingRequested:
              enableResidentGpuTimestampProfiling,
            reactionParticleBinMetadataReadback:
              requestedReactionParticleBinMetadataReadback,
            activeGridDispatchPlanRefreshMode: requestedActiveGridDispatchPlanRefreshMode,
            activeGridSafetyCells: normalizedActiveGridSafetyCells,
            schroederSimulation: requestedSchroederSimulation,
            contactSolverEnabled: requestedSchroederContactSolverEnabled,
            contactJacobiIterations: requestedContactJacobiIterations,
            contactCleanupPassBudget: requestedContactCleanupPassBudget,
            contactInnerRounds: requestedContactInnerRounds,
            schroederSelectedLevel: requestedSchroederSelectedLevel,
            schroederMinLevel: requestedSchroederMinLevel,
            schroederMaxLevel: requestedSchroederMaxLevel,
            schroederSpatialArenaCount: requestedSchroederSpatialArenaCount,
            schroederTileCellCount: requestedSchroederTileCellCount,
            schroederEnablePortableSummary: requestedSchroederEnablePortableSummary,
            schroederEnableTwoLevelMechanics: requestedSchroederEnableTwoLevelMechanics,
            schroederEnableMechanicsFieldPairV2:
              requestedSchroederEnableMechanicsFieldPairV2,
            schroederTwoLevelMechanicsAuthority: requestedSchroederTwoLevelMechanicsAuthority,
            schroederTwoLevelFineSubstepCount: requestedSchroederTwoLevelFineSubstepCount,
            schroederSpatialKeyChurnProfile:
              requestedSchroederSpatialKeyChurnProfile,
            schroederPressureInterfaceOwnerScopeDiagnosticReadback:
              requestedSchroederPressureInterfaceOwnerScopeDiagnosticReadback,
            schroederEnableActiveNodeIndex: requestedSchroederEnableActiveNodeIndex,
            schroederEnableActiveNodeSortedIndex: requestedSchroederEnableActiveNodeSortedIndex,
            schroederWorkerHierarchyConfig:
              requestedSchroederWorkerHierarchyConfig,
            schroederLawNeighborTraversalPolicyMode,
            schroederPhaseVolumeAssignmentOverlayFeedbackStatus:
              cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.ready
                ? cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.status
                : null,
            schroederPhaseVolumeAssignmentOverlayFeedbackRowCount:
              cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.ready
                ? cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.levelUpdateRowCount
                : 0,
            schroederPhaseVolumeAssignmentOverlayFeedbackGeneration:
              cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.ready
                ? cachedSchroederPhaseVolumeAssignmentOverlayFeedbackSummary.residentExecutionGeneration
                : null,
            schroederStateDeltaMergeAdmissionStatus:
              requestedSchroederStateDeltaMergeAdmission?.status ?? null,
            schroederStateDeltaMergeAdmissionRowCount:
              requestedSchroederStateDeltaMergeAdmissionRowCount,
            schroederPhaseVolumeMigrationAdmissionStatus:
              requestedSchroederPhaseVolumeMigrationAdmission?.status ?? null,
            schroederPhaseVolumeMigrationAdmissionRowCount:
              requestedSchroederPhaseVolumeMigrationAdmissionRowCount,
            schroederPhaseVolumeSplitMergeAdmissionStatus:
              requestedSchroederPhaseVolumeSplitMergeAdmission?.status ?? null,
            schroederPhaseVolumeSplitMergeAdmissionRowCount:
              requestedSchroederPhaseVolumeSplitMergeAdmissionRowCount,
            schroederParticleStorageMaterializationPolicyEnabled:
              requestedSchroederEnableParticleStorageMaterialization,
            schroederParticleStorageAllocatorAdmissionStatus:
              requestedSchroederParticleStorageAllocatorAdmission?.status ?? null,
            schroederParticleStorageAllocationRowCount:
              requestedSchroederParticleStorageAllocationRowCount,
            schroederParticleStorageSlotAssignmentAdmissionStatus:
              requestedSchroederParticleStorageSlotAssignmentAdmission?.status ?? null,
            schroederParticleStorageSlotAssignmentRowCount:
              requestedSchroederParticleStorageSlotAssignmentRowCount,
            schroederParticleStorageMaterializationAdmissionStatus:
              requestedSchroederParticleStorageMaterializationAdmission?.status ?? null,
            schroederParticleStorageMaterializationRowCount:
              requestedSchroederParticleStorageMaterializationRowCount,
            schroederParticleStorageRequiredCapacity:
              requestedSchroederParticleStorageRequiredCapacity
          });
        const publicationGenerationStale =
          residentExecutionGenerationIsStale(executionGeneration);
        const publicationRequestLatest =
          mlsMpmResidentPublicationRequestGate.isLatest(
            requestState.requestToken
          );
        execution.residentPublicationRevalidation = {
          schema:
            'peercompute.ulg.sph-scene-resident-publication-revalidation.v0',
          status:
            !publicationGenerationStale
            && publicationRequestLatest
            && publicationRevalidationSignature === signature
              ? 'resident-publication-current'
              : 'resident-publication-stale',
          generationStale: publicationGenerationStale,
          requestLatest: publicationRequestLatest,
          signatureMatches:
            publicationRevalidationSignature === signature,
          submittedSignature: signature,
          revalidatedSignature: publicationRevalidationSignature
        };
        if (
          publicationGenerationStale
          || !publicationRequestLatest
          || publicationRevalidationSignature !== signature
        ) {
          // Same live-continuation hazard as the single-step stale discard:
          // a no-emission schedule passes the published product-mass handle
          // through, so tearing this execution down bare would destroy the
          // buffer the published continuation still submits from.
          destroyMlsMpmResidentStepsBuffers(execution, {
            preserveResidentProductMassHandles:
              residentProductMassHandlesFromExecution(
                mlsMpmResidentSteps || mlsMpmResidentStep
              ),
            preserveBuffers: residentContinuationBuffersFromExecution(
              mlsMpmResidentSteps || mlsMpmResidentStep
            )
          });
          const staleExecution = markResidentExecutionStale(execution, executionGeneration);
          staleExecution.staleReason = !mlsMpmResidentPublicationRequestGate.isLatest(
            requestState.requestToken
          )
            ? 'superseded-by-newer-scene-refresh'
            : 'scene-input-changed-before-publication';
          return staleExecution;
        }
        const sameDeviceHotBufferPublisherFn = sameDeviceHotBufferPublisher
          || residentAuthorityHost?.publishSameDeviceHotBufferSource
          || null;
        const sameDevicePublicationStateManagerAccepted = execution?.computeManagerTask?.stateManagerCommitAccepted === true
          || execution?.stateManagerCommit?.accepted === true
          || execution?.stateManagerCommit?.status === 'committed';
        const sameDevicePublicationUploadsReady = Boolean(
          execution?.nextParticleUploads?.sphParticleUpload?.status === 'webgpu-uploaded'
          && execution?.nextParticleUploads?.sphParticleUpload?.stateBuffer
          && execution?.nextParticleUploads?.sphParticleUpload?.thermoBuffer
          && execution?.nextParticleUploads?.mlsMpmParticleUpload?.status === 'webgpu-uploaded'
          && execution?.nextParticleUploads?.mlsMpmParticleUpload?.mechanicsBuffer
        );
        const sameDevicePublicationStatusBase = {
          schema: 'peercompute.ulg.sph-scene-same-device-hot-buffer-source-publication.v0',
          sourceStage: 'resident-steps',
          sourceMode: computeManager
            ? 'mounted-resident-compute-manager-output'
            : 'scene-local-resident-output',
          stateKey: execution?.computeManagerTask?.stateKey || computeTaskStateKey || null,
          sourceTaskId: execution?.computeManagerTask?.acceptedTaskId
            || execution?.commitDelta?.taskId
            || `ulg:sph-resident-steps:${signature}`,
          sourceNodeId: execution?.lawGraphNode?.nodeId || 'ulg-mls-mpm-sph-resident-pass-dag',
          uploadsReady: sameDevicePublicationUploadsReady,
          stateManagerCommitAccepted: sameDevicePublicationStateManagerAccepted,
          publisherAvailable: typeof sameDeviceHotBufferPublisherFn === 'function',
          computeManagerOwned: Boolean(computeManager)
        };
        let sameDeviceHotBufferSourcePublication = null;
        const finalStepForAdoptedParticleStorage = execution?.finalStep || execution || null;
        const schroederAdoptedParticleStorageDescriptor =
          execution?.schroederAdoptedParticleStorageDescriptor
          || execution?.finalStep?.schroederAdoptedParticleStorageDescriptor
          || execution?.commitDelta?.payload?.schroederAdoptedParticleStorageDescriptor
          || (
            finalStepForAdoptedParticleStorage?.schroederParticleStorageAdoption?.adopted === true
              ? createSchroederAdoptedParticleStorageDescriptorFromStep(
                  finalStepForAdoptedParticleStorage,
                  {
                    gpuFence:
                      execution?.gpuFence
                      || execution?.gpuFenceReport
                      || finalStepForAdoptedParticleStorage?.gpuFence
                      || finalStepForAdoptedParticleStorage?.gpuFenceReport
                      || createMlsMpmResidentStepGpuFenceReport(finalStepForAdoptedParticleStorage, {
                        stateKey: sameDevicePublicationStatusBase.stateKey,
                        laneId: execution?.computeManagerTask?.laneId || computeTaskLaneId || null
                      }),
                    stateKey: sameDevicePublicationStatusBase.stateKey,
                    source: 'sph-scene-resident-steps-adopted-particle-storage',
                    taskId: sameDevicePublicationStatusBase.sourceTaskId
                  }
                )
              : null
          );
        if (schroederAdoptedParticleStorageDescriptor) {
          execution.schroederAdoptedParticleStorageDescriptor =
            schroederAdoptedParticleStorageDescriptor;
          if (execution.finalStep) {
            execution.finalStep.schroederAdoptedParticleStorageDescriptor =
              schroederAdoptedParticleStorageDescriptor;
          }
        }
        if (
          typeof sameDeviceHotBufferPublisherFn === 'function'
          && computeManager
          && sameDevicePublicationStateManagerAccepted
          && sameDevicePublicationUploadsReady
        ) {
          try {
            sameDeviceHotBufferSourcePublication = sameDeviceHotBufferPublisherFn.call(residentAuthorityHost || null, {
              cacheKey: `ulg:sph-resident-steps:${signature}`,
              stateKey: sameDevicePublicationStatusBase.stateKey,
              hotBufferKeyPrefix: 'ulg:sph-resident-same-device-source',
              sphPacked: execution.nextSphParticleState,
              mlsMpmPacked: execution.nextMlsMpmParticleState,
              sphUpload: execution.nextParticleUploads.sphParticleUpload,
              mlsMpmUpload: execution.nextParticleUploads.mlsMpmParticleUpload,
              particleCount: execution.nextSphParticleState?.particleCount
                ?? execution.nextMlsMpmParticleState?.particleCount
                ?? execution.nextParticleUploads.sphParticleUpload?.particleCount
                ?? null,
              step: execution.nextSphParticleState?.step ?? execution.nextMlsMpmParticleState?.step ?? null,
              time: execution.nextSphParticleState?.time ?? execution.nextMlsMpmParticleState?.time ?? null,
              sourceSchema: execution.computeTaskResultSchema || execution.schema || null,
              sourceMode: sameDevicePublicationStatusBase.sourceMode,
              sourceTaskId: sameDevicePublicationStatusBase.sourceTaskId,
              sourceNodeId: sameDevicePublicationStatusBase.sourceNodeId,
              sourceStage: sameDevicePublicationStatusBase.sourceStage
            });
            execution.sameDeviceHotBufferSourcePublication = sameDeviceHotBufferSourcePublication;
            execution.sameDeviceRetainedBufferImport = sameDeviceHotBufferSourcePublication?.sameDeviceRetainedBufferImport || null;
            if (execution.finalStep) {
              execution.finalStep.sameDeviceHotBufferSourcePublication = sameDeviceHotBufferSourcePublication;
              execution.finalStep.sameDeviceRetainedBufferImport = execution.sameDeviceRetainedBufferImport;
              if (execution.finalStep.g2pReconstruction && execution.sameDeviceRetainedBufferImport) {
                execution.finalStep.g2pReconstruction.sameDeviceRetainedBufferImport = {
                  ...execution.sameDeviceRetainedBufferImport
                };
                if (execution.finalStep.g2pReconstruction.gpuResult) {
                  execution.finalStep.g2pReconstruction.gpuResult.sameDeviceRetainedBufferImport = {
                    ...execution.sameDeviceRetainedBufferImport
                  };
                }
              }
            }
            scene.userData.mlsMpmResidentSameDeviceHotBufferSourcePublication = sameDeviceHotBufferSourcePublication;
            markResidentStepsProgress('resident-steps-same-device-hot-buffer-source-published', {
              hotBufferKey: sameDeviceHotBufferSourcePublication?.hotBufferKey ?? null,
              sourceTaskId: sameDevicePublicationStatusBase.sourceTaskId
            });
          } catch (error) {
            const failure = {
              ...sameDevicePublicationStatusBase,
              status: 'same-device-hot-buffer-source-publication-failed',
              error: error instanceof Error ? error.message : String(error)
            };
            execution.sameDeviceHotBufferSourcePublication = failure;
            scene.userData.mlsMpmResidentSameDeviceHotBufferSourcePublication = failure;
            markResidentStepsProgress('resident-steps-same-device-hot-buffer-source-publication-failed', {
              error: failure.error
            });
            if (requireSameDeviceHotBufferSourcePublication) throw error;
          }
        } else {
          const skipReason = !sameDevicePublicationStatusBase.publisherAvailable
            ? 'same-device-publisher-unavailable'
            : !sameDevicePublicationStatusBase.computeManagerOwned
            ? 'resident-output-not-compute-manager-owned'
            : !sameDevicePublicationStatusBase.stateManagerCommitAccepted
            ? 'state-manager-commit-not-accepted'
            : !sameDevicePublicationStatusBase.uploadsReady
            ? 'webgpu-output-handles-unavailable'
            : 'same-device-publication-not-required';
          const skipped = {
            ...sameDevicePublicationStatusBase,
            status: 'same-device-hot-buffer-source-publication-skipped',
            reason: skipReason
          };
          execution.sameDeviceHotBufferSourcePublication = skipped;
          scene.userData.mlsMpmResidentSameDeviceHotBufferSourcePublication = skipped;
          if (requireSameDeviceHotBufferSourcePublication) {
            throw new Error(`ComputeManager resident-steps same-device source publication skipped: ${skipReason}`);
          }
        }
        const schroederAdoptedParticleStoragePublisherFn =
          residentAuthorityHost?.publishSchroederAdoptedParticleStorageDescriptor || null;
        const schroederAdoptedParticleStorageStatusBase = {
          schema: 'peercompute.ulg.sph-scene-schroeder-adopted-particle-storage-publication.v0',
          sourceStage: 'resident-steps',
          sourceMode: sameDevicePublicationStatusBase.sourceMode,
          stateKey:
            schroederAdoptedParticleStorageDescriptor?.stateKey
            || sameDevicePublicationStatusBase.stateKey
            || null,
          sourceTaskId: sameDevicePublicationStatusBase.sourceTaskId,
          sourceNodeId: sameDevicePublicationStatusBase.sourceNodeId,
          descriptorAvailable: Boolean(schroederAdoptedParticleStorageDescriptor),
          descriptorStatus: schroederAdoptedParticleStorageDescriptor?.status || null,
          descriptorReady: schroederAdoptedParticleStorageDescriptor?.ready === true,
          adopted: schroederAdoptedParticleStorageDescriptor?.adopted === true,
          uploadsReady: sameDevicePublicationUploadsReady,
          publisherAvailable: typeof schroederAdoptedParticleStoragePublisherFn === 'function',
          rawGpuBufferPeerComputeTransfer: false,
          localResolverExpected: true,
          localRetainedBufferMode: 'host-local-same-device-only'
        };
        let schroederAdoptedParticleStoragePublication = null;
        if (
          typeof schroederAdoptedParticleStoragePublisherFn === 'function'
          && schroederAdoptedParticleStorageDescriptor?.ready === true
          && sameDevicePublicationUploadsReady
        ) {
          try {
            schroederAdoptedParticleStoragePublication =
              schroederAdoptedParticleStoragePublisherFn.call(residentAuthorityHost || null, {
                cacheKey: `ulg:sph-resident-schroeder-adopted-storage:${signature}`,
                stateKey: schroederAdoptedParticleStorageStatusBase.stateKey,
                hotBufferKeyPrefix: 'ulg:sph-resident-schroeder-adopted-storage',
                descriptor: schroederAdoptedParticleStorageDescriptor,
                sourceTaskId: sameDevicePublicationStatusBase.sourceTaskId,
                sourceNodeId: sameDevicePublicationStatusBase.sourceNodeId,
                sourceStage: 'resident-steps-schroeder-adopted-particle-storage',
                sphParticleUpload: execution.nextParticleUploads.sphParticleUpload,
                mlsMpmParticleUpload: execution.nextParticleUploads.mlsMpmParticleUpload,
                residentExecution: execution,
                finalStep: execution.finalStep || null
              });
            execution.schroederAdoptedParticleStoragePublication =
              schroederAdoptedParticleStoragePublication;
            execution.schroederAdoptedParticleStorageContinuationHotBufferKey =
              schroederAdoptedParticleStoragePublication?.hotBufferKey || null;
            if (execution.finalStep) {
              execution.finalStep.schroederAdoptedParticleStoragePublication =
                schroederAdoptedParticleStoragePublication;
              execution.finalStep.schroederAdoptedParticleStorageContinuationHotBufferKey =
                schroederAdoptedParticleStoragePublication?.hotBufferKey || null;
            }
            scene.userData.mlsMpmResidentSchroederAdoptedParticleStoragePublication =
              schroederAdoptedParticleStoragePublication;
            markResidentStepsProgress('resident-steps-schroeder-adopted-particle-storage-published', {
              hotBufferKey: schroederAdoptedParticleStoragePublication?.hotBufferKey ?? null,
              publicationStatus: schroederAdoptedParticleStoragePublication?.status ?? null,
              localResolverStatus:
                schroederAdoptedParticleStoragePublication
                  ?.schroederAdoptedParticleStorageLocalRetainedBufferResolverStatus ?? null,
              localResolverReady:
                schroederAdoptedParticleStoragePublication
                  ?.schroederAdoptedParticleStorageLocalRetainedBufferResolverReady === true,
              rawGpuBufferPeerComputeTransfer: false
            });
          } catch (error) {
            const failure = {
              ...schroederAdoptedParticleStorageStatusBase,
              status: 'schroeder-adopted-particle-storage-publication-failed',
              error: error instanceof Error ? error.message : String(error)
            };
            execution.schroederAdoptedParticleStoragePublication = failure;
            scene.userData.mlsMpmResidentSchroederAdoptedParticleStoragePublication = failure;
            markResidentStepsProgress('resident-steps-schroeder-adopted-particle-storage-publication-failed', {
              error: failure.error
            });
          }
        } else {
          const skipReason = !schroederAdoptedParticleStorageStatusBase.publisherAvailable
            ? 'schroeder-adopted-particle-storage-publisher-unavailable'
            : !schroederAdoptedParticleStorageStatusBase.descriptorReady
            ? 'schroeder-adopted-particle-storage-descriptor-unavailable'
            : !schroederAdoptedParticleStorageStatusBase.uploadsReady
            ? 'schroeder-adopted-particle-storage-local-uploads-unavailable'
            : 'schroeder-adopted-particle-storage-publication-not-required';
          const skipped = {
            ...schroederAdoptedParticleStorageStatusBase,
            status: 'schroeder-adopted-particle-storage-publication-skipped',
            reason: skipReason
          };
          execution.schroederAdoptedParticleStoragePublication = skipped;
          scene.userData.mlsMpmResidentSchroederAdoptedParticleStoragePublication = skipped;
        }
        const schroederPressureInterfaceGasCellFieldImportPromotion =
          promoteSchroederPressureInterfaceGasCellFieldImportFromResidentExecution(execution, {
            source: 'resident-steps-schroeder-pressure-interface-gas-cell-import-promotion',
            sourceCadence: requestedSchroederSimulation
              ? 'schroeder-same-level-resident-step-completed'
              : 'resident-step-completed'
          });
        if (schroederPressureInterfaceGasCellFieldImportPromotion) {
          markResidentStepsProgress('resident-steps-schroeder-pressure-interface-gas-cell-import-promoted', {
            status: schroederPressureInterfaceGasCellFieldImportPromotion.status,
            sourceHotBufferKey:
              schroederPressureInterfaceGasCellFieldImportPromotion
                .pressureInterfaceGasCellFieldImportSourceHotBufferKey || null,
            rowCount:
              schroederPressureInterfaceGasCellFieldImportPromotion
                .pressureInterfaceGasPressureCellRowCount ?? 0
          });
        }
        const artifactClearStartedAtMs = nowMs();
        clearMlsMpmResidentExecutionArtifacts({
          preserveResidentProductMassHandles:
            residentProductMassHandlesFromExecution(execution),
          preserveBuffers: residentContinuationBuffersFromExecution(execution),
          deferDevice: device || resolvedDeviceResult?.device || null
        });
        residentStepsMarkStage('artifactClearMs', artifactClearStartedAtMs);
        markResidentStepsProgress('resident-steps-publishing-artifacts', {
          backend: execution?.backend ?? null,
          completedStepCount: execution?.completedStepCount ?? null
        });
        const artifactPublishStartedAtMs = nowMs();
        publishMlsMpmResidentStepArtifacts(execution.finalStep, signature, {
          stepsExecution: execution,
          stepsSignature: signature,
          queueOrderedCleanupEligible:
            !workerLaneRouteExecution
            && resolveSchroederSceneHierarchyQueueOrderedTransfer({
                currentResult: execution?.finalStep ?? execution,
                enableTwoLevelMechanics:
                  requestedSchroederEnableTwoLevelMechanics,
                enableMechanicsFieldPairV2:
                  requestedSchroederEnableMechanicsFieldPairV2,
                enableCanonicalSingleLevelQueueOrderedCleanup: true,
                twoLevelMechanicsAuthority:
                  requestedSchroederTwoLevelMechanicsAuthority,
                readbackMode: requestedReadbackMode
              }).currentResultQueueOrderedCleanupEligible
        });
        if (!workerLaneRouteExecution) {
          tickPageNativeNuclearCherenkovForExecution(
            device || resolvedDeviceResult?.device || null,
            execution,
            Math.max(0, Number(effectiveDt) || 0)
              * Math.max(0, Number(execution?.completedStepCount) || 0)
          );
        }
        residentStepsMarkStage('artifactPublishMs', artifactPublishStartedAtMs);
        markResidentStepsProgress('resident-steps-published', {
          backend: execution?.backend ?? null,
          completedStepCount: execution?.completedStepCount ?? null
        });
        residentStepsMarkStage('postKernelPublicationMs', postKernelPublicationStartedAtMs);
        const residentStepsWallMs = nowMs() - residentStepsStartedAtMs;
        const residentStepsTiming = {
          schema: 'peercompute.ulg.sph-scene-resident-steps-timing.v0',
          status: 'resident-steps-timing-collected',
          totalWallMs: residentStepsWallMs,
          stageMs: { ...residentStepsStageMs },
          surfaceDrawSubmitFenceStatus: surfaceDrawSubmitFenceStatus?.status ?? null,
          surfaceDrawSubmitFenceElapsedMs: surfaceDrawSubmitFenceStatus?.elapsedMs ?? null,
          continuationAvailable,
          residentSourceMode,
          scientificValidation: false,
          sphValidation: false,
          fullPhysicsValidation: false
        };
        execution.residentStepsTiming = residentStepsTiming;
        execution.residentStepsWallMs = residentStepsWallMs;
        execution.residentStepsStageMs = residentStepsTiming.stageMs;
        execution.residentStepsSurfaceDrawSubmitFenceMs =
          residentStepsStageMs.surfaceDrawSubmitFenceMs ?? null;
        execution.residentStepsDeviceAcquireMs = residentStepsStageMs.deviceAcquireMs ?? null;
        execution.residentStepsSphUploadMs = residentStepsStageMs.sphUploadMs ?? null;
        execution.residentStepsMlsUploadMs = residentStepsStageMs.mlsUploadMs ?? null;
        execution.residentStepsThermalUploadMs = residentStepsStageMs.thermalUploadMs ?? null;
        execution.residentStepsMechanicsMaterialUploadMs =
          residentStepsStageMs.mechanicsMaterialUploadMs ?? null;
        execution.residentStepsPressureRowsMs = residentStepsStageMs.pressureRowsMs ?? null;
        execution.residentStepsKernelsWallMs = residentStepsStageMs.kernelsWallMs ?? null;
        execution.residentStepsPostKernelPublicationMs =
          residentStepsStageMs.postKernelPublicationMs ?? null;
        execution.residentStepsArtifactClearMs = residentStepsStageMs.artifactClearMs ?? null;
        execution.residentStepsArtifactPublishMs = residentStepsStageMs.artifactPublishMs ?? null;
        return execution;
      } finally {
        releaseContinuationBorrow();
        pressureForceRowsBorrow?.release('released-after-mls-mpm-resident-steps-cleanup');
        destroyTemporaryPressureInterfaceForceRowsUpload({
          upload: resolvedPressureForceRowsUpload,
          reason: 'temporary-pressure-interface-force-rows-resident-steps-cleanup'
        });
      }
    })().finally(() => {
      releaseContinuationBorrow();
      releaseResidentGpuWork?.();
    });
    pendingMlsMpmResidentSteps = {
      signature,
      promise,
      generation: executionGeneration,
      deviceRequestKey,
      device: requestedResidentDevice,
      requestState
    };
    try {
      const execution = await promise;
      markResidentStepsProgress('resident-steps-complete', {
        backend: execution?.backend ?? null,
        completedStepCount: execution?.completedStepCount ?? null
      });
      return execution;
    } catch (error) {
      markResidentStepsProgress('resident-steps-error', {
        error: error instanceof Error ? error.message : String(error)
      });
      throw error;
    } finally {
      if (pendingMlsMpmResidentSteps?.promise === promise) pendingMlsMpmResidentSteps = null;
    }
  }

  function ensureSurface(descriptorOrKey, properties = null, configOverride = null, opticsOverride = null) {
    const descriptor = renderDescriptorOf(descriptorOrKey);
    const key = descriptor.surfaceKey;
    const config = configOverride || surfaceConfigForDescriptor(descriptor.renderKey, descriptor.phase);
    const optics = opticsOverride || opticalRenderParams(opticalQueryForDescriptor(descriptor, properties));
    const opticalSignature = opticalSignatureForMaterial(optics);
    const materialRenderPolicy = resolveSceneSurfaceMaterialRenderPolicy();
    let surface = surfaces.get(key);
    if (surface) {
      if (
        surface.opticalSignature !== opticalSignature
        || surface.materialPolicySignature !== materialRenderPolicy.signature
        || surface.config.resolution !== config.resolution
        || surface.config.isolation !== config.isolation
        || surface.config.subtract !== config.subtract
        || surface.config.maxPolyCount !== config.maxPolyCount
      ) {
        scene.remove(surface.mesh);
        surface.mesh.geometry?.dispose?.();
        surface.mesh.material.dispose();
        surfaces.delete(key);
        publishSurfaceMaterialRendererProxySummary('surface-material-disposed-for-refresh');
      } else {
        return surface;
      }
    }
    const material = makeSurfaceMaterial(descriptor, properties, optics);
    stabilizeSurfaceMeshMaterialForRenderer(material, {
      descriptor,
      rendererMaterialPolicy: materialRenderPolicy,
      bridgeMode: 'cpu-marching-cubes'
    });
    const mesh = new MarchingCubes(
      config.resolution,
      material,
      false,
      true,
      config.maxPolyCount
    );
    mesh.isolation = config.isolation;
    // Isotropic scale (a single scalar) so metaballs render as spheres, not ellipsoids. With the
    // refEdge-normalized positions above, this maps field-axis [pad, 1-pad] onto world [0, refEdge];
    // a particle at box-axis coordinate L lands at world L because L/refEdge ≤ 1. Position is
    // refEdge/2 on every axis (the field origin maps to world 0 on each axis).
    mesh.scale.setScalar(refEdgeM / (2 * (1 - 2 * FIELD_PADDING)));
    mesh.position.set(refEdgeM / 2, refEdgeM / 2, refEdgeM / 2);
    mesh.frustumCulled = false;
    mesh.visible = false;
    mesh.userData.renderMode = SPH_PHASE_RENDER_MODE;
    mesh.userData.surfaceKey = descriptor.surfaceKey;
    mesh.userData.materialKey = descriptor.material;
    mesh.userData.renderKey = descriptor.renderKey;
    mesh.userData.phase = descriptor.phase;
    mesh.userData.optical = mesh.material.userData.optical;
    mesh.userData.surfaceMaterialRendererPolicy = mesh.material.userData.surfaceMaterialRendererPolicy || null;
    mesh.userData.surfaceMaterialRendererProxy = Boolean(mesh.material.userData.surfaceMaterialRendererProxy);
    mesh.userData.surfaceMaterialRendererProxyReason = mesh.material.userData.surfaceMaterialRendererProxyReason || null;
    applySurfaceRenderOrdering(mesh, mesh.material.userData.optical, descriptor);
    scene.add(mesh);
    surface = {
      mesh,
      config,
      properties,
      descriptor,
      opticalSignature,
      materialPolicySignature: materialRenderPolicy.signature,
      inactiveFrameCount: 0
    };
    surfaces.set(key, surface);
    publishSurfaceMaterialRendererProxySummary('surface-material-created');
    return surface;
  }

  function clampSurfaceMeshToWorldBounds(mesh, options = {}) {
    return clampSurfaceMeshToWorldBoundsHelper(mesh, {
      ...options,
      refEdgeM,
      fieldPadding: FIELD_PADDING
    });
  }

  function clampSurfaceMeshToContainer(mesh) {
    const result = clampSurfaceMeshToWorldBounds(mesh, {
      minWorld: dims.map(() => 0),
      maxWorld: dims,
      insideStatus: 'inside-container',
      clippedStatus: 'clipped-to-container'
    });
    mesh.userData.surfaceBoxClipStatus = result.status;
    mesh.userData.surfaceBoxClipVertexCount = result.clampedVertexCount;
    return result;
  }

  function surfaceMeshWorldBounds(mesh) {
    return surfaceMeshWorldBoundsHelper(mesh, { refEdgeM, fieldPadding: FIELD_PADDING });
  }

  function retainedSurfaceMeshBoundsStatus(mesh, clip = null) {
    return retainedSurfaceMeshBoundsStatusHelper(mesh, clip, {
      refEdgeM,
      fieldPadding: FIELD_PADDING
    });
  }

  function surfaceBoundsPaddingMForBatch(batch) {
    return surfaceBoundsPaddingMFromRadius(surfaceRadiusMForBatch(batch));
  }

  function clampSurfaceMeshToSurfaceBounds(mesh, clip = null) {
    const bounds = finiteSurfaceBounds(clip?.bounds);
    const paddingM = Number(clip?.paddingM);
    if (!bounds || !Number.isFinite(paddingM)) {
      mesh.userData.surfaceBoundsClipStatus = 'surface-bounds-clip-unavailable';
      mesh.userData.surfaceBoundsClipVertexCount = 0;
      mesh.userData.surfaceBoundsClipPaddingM = null;
      return { status: 'surface-bounds-clip-unavailable', clampedVertexCount: 0 };
    }
    const result = clampSurfaceMeshToWorldBounds(mesh, {
      minWorld: bounds.min.map((value) => value - paddingM),
      maxWorld: bounds.max.map((value) => value + paddingM),
      insideStatus: 'inside-surface-bounds',
      clippedStatus: 'clipped-to-surface-bounds'
    });
    mesh.userData.surfaceBoundsClipStatus = result.status;
    mesh.userData.surfaceBoundsClipVertexCount = result.clampedVertexCount;
    mesh.userData.surfaceBoundsClipPaddingM = paddingM;
    return result;
  }

  function markCurrentRenderFieldSurfaceBoundsDiagnostic(mesh, clip = null) {
    const paddingM = Number(clip?.paddingM);
    mesh.userData.surfaceBoundsClipStatus = 'surface-bounds-diagnostic-current-render-field';
    mesh.userData.surfaceBoundsClipVertexCount = 0;
    mesh.userData.surfaceBoundsClipPaddingM = Number.isFinite(paddingM) ? paddingM : null;
    return { status: mesh.userData.surfaceBoundsClipStatus, clampedVertexCount: 0 };
  }

  function rebuildOpticalStateForSurfaceBatches(batches, {
    materialProperties = null,
    materialPropertyBankGpuWarmInputTable = null
  } = {}) {
    opticalGpuTable = createOpticalGpuTableForSurfaceBatches(batches, {
      materialProperties,
      materialPropertyBankGpuWarmInputTable,
      dispersedMediumOpticalClosureTable:
        sphDispersedMediumOpticalClosureTable
    });
    opticalGpuLookup = createOpticalGpuLookupForSurfaceBatches(opticalGpuTable, batches);
    opticalGpuLookupGeneration += 1;
    scene.userData.opticalGpuTable = opticalGpuTable;
    scene.userData.opticalGpuLookup = opticalGpuLookup;
    scene.userData.opticalGpuLookupExecution = null;
    scene.userData.opticalGpuLookupDrawState = null;
  }

  function opticalTableCoversSurfaceBatches(table, batches = []) {
    return opticalTableCoversSurfaceBatchesHelper(table, batches, {
      opticalCoverageKeyFn: opticalCoverageKey,
      opticalPathLengthMForSurfaceBatchFn: opticalPathLengthMForSurfaceBatch
    });
  }

  function rebuildOpticalStateForSurfaceBatchesWithCache(...args) {
    return rebuildOpticalStateForSurfaceBatchesWithCacheRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function applySurfaceBatches(...args) {
    return applySurfaceBatchesRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function surfaceRadiusMForBatch(batch) {
    return surfaceRadiusMForBatchHelper(batch, {
      surfaceRadiusM,
      radiusScale,
      surfaceRadiusScaleForRenderBatchFn: surfaceRadiusScaleForRenderBatch
    });
  }

  function cpuSurfaceRadiusForBatch(batch, config) {
    return cpuSurfaceRadiusForBatchHelper(batch, config, {
      refEdgeM,
      surfaceRadiusM,
      radiusScale,
      defaultResolution: surfaceConfigForDescriptor(null, 'liquid').resolution,
      surfaceRadiusScaleForRenderBatchFn: surfaceRadiusScaleForRenderBatch,
      cpuMarchingCubesRadiusFloorMFn: cpuMarchingCubesRadiusFloorM,
      cpuMarchingCubesCellSizeMFn: cpuMarchingCubesCellSizeM
    });
  }

  function diagnosticRenderFieldResolutionForBudget(surfaceCount, {
    maxFieldCells = SPH_SURFACE_DRAW_DIAGNOSTIC_MAX_FIELD_CELLS_DEFAULT,
    maxResolution = SPH_SURFACE_DRAW_DIAGNOSTIC_MAX_RESOLUTION_DEFAULT
  } = {}) {
    return diagnosticRenderFieldResolutionForBudgetHelper(surfaceCount, {
      maxFieldCells,
      maxResolution,
      residentRenderFieldMaxResolution: RESIDENT_RENDER_FIELD_MAX_RESOLUTION
    });
  }

  function createRenderFieldSurfaceTableForBatches(...args) {
    return createRenderFieldSurfaceTableForBatchesRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function createMaterialInterfaceSurfaceTableForResidentState(...args) {
    return createMaterialInterfaceSurfaceTableForResidentStateRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function materialKeysFromReactionTable(
    reactionTable = null,
    materialProperties = null
  ) {
    return materialKeysFromReactionTableHelper(reactionTable, materialProperties, {
      canonicalMaterialKeyByStableIdFn: canonicalMaterialKeyByStableId
    });
  }

  function productMaterialKeysFromReactionTable(
    reactionTable = null,
    materialProperties = null
  ) {
    return productMaterialKeysFromReactionTableHelper(reactionTable, materialProperties, {
      canonicalMaterialKeyByStableIdFn: canonicalMaterialKeyByStableId
    });
  }

  function colorForResidentSurfaceDescriptor(descriptor, materialProperties) {
    return colorForResidentSurfaceDescriptorHelper(descriptor, materialProperties, {
      materialPropertiesForSurfaceDescriptorFn: materialPropertiesForSurfaceDescriptor,
      opticalQueryForDescriptorFn: opticalQueryForDescriptor
    });
  }

  function createResidentRenderSurfaceBatches(...args) {
    return createResidentRenderSurfaceBatchesRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function materialInterfaceSeedSourcesFromResidentParticleState(...args) {
    return materialInterfaceSeedSourcesFromResidentParticleStateRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function seedResidentMaterialInterfaceSurfaceTable(...args) {
    return seedResidentMaterialInterfaceSurfaceTableRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function createResidentRenderSurfaceState(...args) {
    return createResidentRenderSurfaceStateRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function captureResidentRenderSurfaceState(options = {}) {
    sphResidentRenderSurfaceState = createResidentRenderSurfaceState(options);
    scene.userData.sphResidentRenderSurfaceState = sphResidentRenderSurfaceState;
    return sphResidentRenderSurfaceState;
  }

  function captureSkippedResidentRenderSurfaceState(...args) {
    return captureSkippedResidentRenderSurfaceStateRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function applySurfaceFields(...args) {
    return applySurfaceFieldsRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function suppressThreeSurfaceMeshesForResidentOverlay(reason = 'resident-surface-draw-overlay-active') {
    let hiddenCount = 0;
    for (const surface of surfaces.values()) {
      if (!surface?.mesh) continue;
      if (surface.mesh.visible) hiddenCount += 1;
      surface.mesh.visible = false;
      surface.mesh.userData.suppressedByResidentSurfaceDrawOverlay = true;
      surface.mesh.userData.suppressedByResidentSurfaceDrawOverlayReason = reason;
    }
    scene.userData.sphThreeSurfaceSuppression = {
      schema: 'peercompute.ulg.sph-three-surface-suppression.v0',
      status: 'suppressed-for-resident-surface-draw-overlay',
      reason,
      hiddenCount,
      surfaceCount: surfaces.size
    };
    return scene.userData.sphThreeSurfaceSuppression;
  }

  function releaseThreeSurfaceSuppression(reason = 'three-render-field-readback-active') {
    let releasedCount = 0;
    for (const surface of surfaces.values()) {
      if (surface?.mesh?.userData?.suppressedByResidentSurfaceDrawOverlay) {
        releasedCount += 1;
        surface.mesh.userData.suppressedByResidentSurfaceDrawOverlay = false;
        surface.mesh.userData.suppressedByResidentSurfaceDrawOverlayReason = null;
      }
    }
    scene.userData.sphThreeSurfaceSuppression = {
      schema: 'peercompute.ulg.sph-three-surface-suppression.v0',
      status: 'not-suppressed',
      reason,
      releasedCount,
      surfaceCount: surfaces.size
    };
    return scene.userData.sphThreeSurfaceSuppression;
  }

  // Colours are precomputed by the demo (closure-backed incandescence from the radiation closure
  // for hot matter and intrinsic colour from the optical closure). The renderer reconstructs a
  // continuous density surface from particles, but it does not invent material colour.
  function setParticles(...args) {
    return setParticlesRecord(stagedOverlayProofAndParticlesCtx, ...args);
  }

  function residentSurfaceDrawUnavailable(reason, {
    renderFieldExecution = null,
    surfaceVerticesExecution = null,
    overlayPolicy = null
  } = {}) {
    return buildResidentSurfaceDrawUnavailableRecord(reason, {
      renderFieldExecution,
      surfaceVerticesExecution,
      overlayPolicy: overlayPolicy || resolveSceneResidentSurfaceDrawOverlayPolicy(),
      readbackMode: SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT
    });
  }

  function markSphResidentRenderProgress(status, extra = {}) {
    const timestampMs = nowMs();
    const progress = {
      schema: 'peercompute.ulg.sph-scene-resident-render-progress.v0',
      status,
      timestampMs,
      ...extra
    };
    scene.userData.sphResidentRenderProgress = progress;
    const cadenceTimelineEvents = globalThis.__ulgSphCadenceTimelineEvents;
    if (Array.isArray(cadenceTimelineEvents)) {
      recordOptInSphCadenceTimelineEvent(
        cadenceTimelineEvents,
        'resident-render',
        status,
        timestampMs,
        extra
      );
    }
    if (emitResidentRenderProgressConsole) {
      const progressStage = extra.stage || extra.currentStage || null;
      const progressSuffix = [
        progressStage ? `stage=${progressStage}` : null,
        extra.surfaceCount !== undefined ? `surfaces=${extra.surfaceCount}` : null,
        extra.totalFieldCells !== undefined ? `cells=${extra.totalFieldCells}` : null
      ].filter(Boolean).join(' ');
      console.debug?.(
        `[sph-render-progress] ${status}${progressSuffix ? ` ${progressSuffix}` : ''}`
      );
    }
    return progress;
  }

  function createRenderFieldBufferVolumeDescriptors({
    device,
    renderFieldExecution,
    algorithmMaterialSurfaceExtractionRows = mlsMpmGpuParticleState?.algorithmMaterialSurfaceExtractionRows ?? null
  } = {}) {
    return createRenderFieldBufferVolumeDescriptorsHelper({
      device,
      renderFieldExecution,
      algorithmMaterialSurfaceExtractionRows
    });
  }

  function createRenderFieldBufferVolumeDescriptorSummary({
    device,
    renderFieldExecution,
    algorithmMaterialSurfaceExtractionRows = mlsMpmGpuParticleState?.algorithmMaterialSurfaceExtractionRows ?? null
  } = {}) {
    return createRenderFieldBufferVolumeDescriptorSummaryHelper({
      device,
      renderFieldExecution,
      algorithmMaterialSurfaceExtractionRows
    });
  }

  function summarizeResidentRenderFieldRowsBufferPool(pool = sphResidentRenderFieldRowsBufferPool, extra = {}) {
    return summarizeResidentRenderFieldRowsBufferPoolHelper(pool, extra);
  }

  function destroyResidentRenderFieldRowsBufferPool(reason = 'render-field-rows-buffer-pool-destroy') {
    if (sphResidentRenderFieldRowsBufferPool?.buffer) {
      sphResidentRenderFieldRowsBufferPool.buffer.destroy?.();
      sphResidentRenderFieldRowsBufferPool.status = 'render-field-rows-buffer-pool-destroyed';
      sphResidentRenderFieldRowsBufferPool.lastReason = reason;
    }
    sphResidentRenderFieldRowsBufferPool = null;
    scene.userData.sphResidentRenderFieldRowsBufferPool = null;
  }

  function ensureResidentRenderFieldRowsBufferPool({ device, surfaceTable } = {}) {
    const result = ensureResidentFieldRowsBufferPoolRecord({
      device,
      surfaceTable,
      requiredByteLength: renderFieldRowsBufferByteLengthForSurfaceTable(surfaceTable),
      currentPool: sphResidentRenderFieldRowsBufferPool,
      poolKind: 'render-field',
      summarizePoolFn: summarizeResidentRenderFieldRowsBufferPool,
      gpuBufferUsage: GPU_BUFFER_USAGE
    });
    sphResidentRenderFieldRowsBufferPool = result.pool;
    if (result.buffer) {
      scene.userData.sphResidentRenderFieldRowsBufferPool = result.summary;
    }
    return {
      buffer: result.buffer,
      byteLength: result.byteLength,
      status: result.status,
      reason: result.reason,
      reused: result.reused,
      summary: result.summary
    };
  }

  function summarizeResidentMaterialInterfaceSourceFieldRowsBufferPool(
    pool = sphResidentMaterialInterfaceSourceFieldRowsBufferPool,
    extra = {}
  ) {
    return summarizeResidentMaterialInterfaceSourceFieldRowsBufferPoolHelper(pool, extra);
  }

  function destroyResidentMaterialInterfaceSourceFieldRowsBufferPool(
    reason = 'material-interface-source-field-rows-buffer-pool-destroy'
  ) {
    if (sphResidentMaterialInterfaceSourceFieldRowsBufferPool?.buffer) {
      sphResidentMaterialInterfaceSourceFieldRowsBufferPool.buffer.destroy?.();
      sphResidentMaterialInterfaceSourceFieldRowsBufferPool.status =
        'material-interface-source-field-rows-buffer-pool-destroyed';
      sphResidentMaterialInterfaceSourceFieldRowsBufferPool.lastReason = reason;
    }
    sphResidentMaterialInterfaceSourceFieldRowsBufferPool = null;
    scene.userData.sphResidentMaterialInterfaceSourceFieldRowsBufferPool = null;
  }

  function ensureResidentMaterialInterfaceSourceFieldRowsBufferPool({ device, surfaceTable } = {}) {
    const result = ensureResidentFieldRowsBufferPoolRecord({
      device,
      surfaceTable,
      requiredByteLength: renderFieldRowsBufferByteLengthForSurfaceTable(surfaceTable),
      currentPool: sphResidentMaterialInterfaceSourceFieldRowsBufferPool,
      poolKind: 'material-interface',
      summarizePoolFn: summarizeResidentMaterialInterfaceSourceFieldRowsBufferPool,
      gpuBufferUsage: GPU_BUFFER_USAGE
    });
    sphResidentMaterialInterfaceSourceFieldRowsBufferPool = result.pool;
    if (result.buffer) {
      scene.userData.sphResidentMaterialInterfaceSourceFieldRowsBufferPool = result.summary;
    }
    return {
      buffer: result.buffer,
      byteLength: result.byteLength,
      status: result.status,
      reason: result.reason,
      reused: result.reused,
      summary: result.summary
    };
  }

  function createWebGpuMarchingCubesExtensionVolumeFromUlgDescriptor(descriptor) {
    return createWebGpuMarchingCubesBufferVolumeDescriptor({
      device: descriptor.device,
      scalarBuffer: descriptor.scalarBuffer,
      dims: descriptor.dims,
      scalarStrides: descriptor.scalarStrides,
      scalarOffset: descriptor.scalarOffset,
      bufferByteLength: descriptor.scalarBufferByteLength,
      scalarType: descriptor.scalarType || 'f32',
      normalSign: descriptor.normalSign,
      label: descriptor.label || `ulg-sph-native-mc-${descriptor.surfaceKey || descriptor.surfaceIndex || 0}`,
      source: descriptor.source || 'ulg-render-field-density-storage-buffer'
    });
  }

  async function releaseNativeMarchingCubesAdapterCacheEntry(entry, reason = 'native-marching-cubes-cache-release') {
    if (!entry) return;
    entry.released = true;
    entry.releaseReason = reason;
    const adapter = entry.wrapper?.adapter || null;
    try {
      await adapter?.release?.({ destroyDevice: false });
    } catch (error) {
      entry.releaseError = error instanceof Error ? error.message : String(error);
    }
  }

  function flushNativeMarchingCubesAdapterCaches(reason = 'native-marching-cubes-cache-flush') {
    for (const cache of sphNativeMarchingCubesAdapterCaches) {
      const entryCount = cache.entries.size;
      for (const entry of cache.entries.values()) {
        void releaseNativeMarchingCubesAdapterCacheEntry(entry, reason);
      }
      cache.entries.clear();
      cache.releaseCount += entryCount;
      cache.lastStatus = 'native-marching-cubes-adapter-cache-flushed';
      cache.lastReason = reason;
    }
    sphNativeMarchingCubesAdapterCaches.clear();
    scene.userData.sphNativeMarchingCubesAdapterCache = null;
  }


  const surfaceBridgeExtensionRunnerCtx = {
    scene,
    renderer,
    nativeWebGpuKnownLostDeviceSet,
    sphNativeMarchingCubesAdapterCacheByDevice,
    sphNativeMarchingCubesAdapterCaches,
    getOpticalGpuTableFn: () => opticalGpuTable,
    getCurrentMaterialPropertiesFn: () => currentMaterialProperties,
    getResidentSurfaceDrawFn: () => sphResidentSurfaceDraw,
    setResidentSurfaceDrawFn: (value) => { sphResidentSurfaceDraw = value; },
    getResidentSurfaceDrawRenderBridgeFn: () => sphResidentSurfaceDrawRenderBridge,
    setResidentSurfaceDrawRenderBridgeFn: (value) => { sphResidentSurfaceDrawRenderBridge = value; },
    nowMsFn: nowMs,
    nativeMarchingCubesDescriptorSignatureFn: nativeMarchingCubesDescriptorSignature,
    summarizeNativeMarchingCubesAdapterCacheFn: summarizeNativeMarchingCubesAdapterCache,
    createUlgWebGpuMarchingCubesExtensionAdapterFn: createUlgWebGpuMarchingCubesExtensionAdapter,
    createMarchingCubesSurfaceAdapterFn: createMarchingCubesSurfaceAdapter,
    createWebGpuMarchingCubesExtensionVolumeFromUlgDescriptorFn:
      createWebGpuMarchingCubesExtensionVolumeFromUlgDescriptor,
    releaseNativeMarchingCubesAdapterCacheEntryFn: releaseNativeMarchingCubesAdapterCacheEntry,
    bindUlgWebGpuMarchingCubesVolumeSuccessorLineageFn:
      bindUlgWebGpuMarchingCubesVolumeSuccessorLineage,
    markSphResidentRenderProgressFn: markSphResidentRenderProgress,
    residentSurfaceDrawUnavailableFn: residentSurfaceDrawUnavailable,
    resolveSceneResidentSurfaceDrawOverlayPolicyFn: resolveSceneResidentSurfaceDrawOverlayPolicy,
    ensureSphNativeWebGpuSurfaceConsumerFn: ensureSphNativeWebGpuSurfaceConsumer,
    resolveResidentExtensionSurfaceRendererCapabilityFn:
      resolveResidentExtensionSurfaceRendererCapability,
    createRenderFieldBufferVolumeDescriptorSummaryFn: createRenderFieldBufferVolumeDescriptorSummary,
    buildSphRenderSurfaceVerticesWebGpuFn: buildSphRenderSurfaceVerticesWebGpu,
    createSphSurfaceDrawExecutionFromSurfaceVerticesFn:
      createSphSurfaceDrawExecutionFromSurfaceVertices,
    buildSphRenderSurfaceDrawMetadataWebGpuFn: buildSphRenderSurfaceDrawMetadataWebGpu,
    createSphResidentSurfaceDrawThreeCompactBridgeFn: createSphResidentSurfaceDrawThreeCompactBridge,
    createSphResidentSurfaceDrawThreeWebGpuBufferBridgeFn:
      createSphResidentSurfaceDrawThreeWebGpuBufferBridge,
    createSphResidentSurfaceDrawNativeWebGpuConsumerBridgeFn:
      createSphResidentSurfaceDrawNativeWebGpuConsumerBridge,
    createSphResidentSurfaceDrawRenderBridgeFn: createSphResidentSurfaceDrawRenderBridge,
    resolveResidentSurfaceBufferHandoffFn: resolveResidentSurfaceBufferHandoff,
    compactResidentSurfaceDrawSurfacesFn: compactResidentSurfaceDrawSurfaces,
    resolveSphNativeWebGpuSurfaceVisibleConsumerCapabilityFn:
      resolveSphNativeWebGpuSurfaceVisibleConsumerCapability,
    resolveResidentSurfaceVisibleGpuConsumerFn: resolveResidentSurfaceVisibleGpuConsumer,
    assignResidentSurfaceVisibleGpuConsumerFn: assignResidentSurfaceVisibleGpuConsumer,
    resolveSchroederRenderProxyBackendSelectionFn: resolveSchroederRenderProxyBackendSelection,
    commitSphNativeSurfaceRenderBridgeCandidateFn: commitSphNativeSurfaceRenderBridgeCandidate,
    installSphNativeWebGpuSurfaceResourceOwnerFn: installSphNativeWebGpuSurfaceResourceOwner,
    discardSphNativeSurfaceRenderBridgeCandidateFn: discardSphNativeSurfaceRenderBridgeCandidate,
    releaseExtensionSurfaceResultOnceFn: releaseExtensionSurfaceResultOnce,
    clearSphResidentSurfaceDrawArtifactsFn: clearSphResidentSurfaceDrawArtifacts,
    normalizeResidentReadbackModeFn: normalizeResidentReadbackMode,
    resolveExtensionSurfaceRenderBridgePlanFn: resolveExtensionSurfaceRenderBridgePlan,
    buildWebGpuMarchingCubesExtensionSurfaceRowsWebGpuFn:
      buildWebGpuMarchingCubesExtensionSurfaceRowsWebGpu,
    admitSchroederNativeSurfaceTranslationFn: admitSchroederNativeSurfaceTranslation,
    encodeAndSubmitNativeSurfaceTemperatureRowsFn: encodeAndSubmitNativeSurfaceTemperatureRows,
    attachNativeSurfaceTemperatureRowsToTranslationFn:
      attachNativeSurfaceTemperatureRowsToTranslation,
    stageSphResidentSurfaceDrawCandidateFn: stageSphResidentSurfaceDrawCandidate,
    renderSphResidentSurfaceDrawOverlayFn: renderSphResidentSurfaceDrawOverlay,
    refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridgeFn:
      refreshSphNativeWebGpuSurfaceVisibleConsumerFromBridge,
    releasePreviousSphResidentSurfaceDrawResourcesFn: releasePreviousSphResidentSurfaceDrawResources,
    releaseUncommittedNativeSurfaceResourcesFn: releaseUncommittedNativeSurfaceResources
  };

  async function getNativeMarchingCubesAdapterForDescriptor(options = {}) {
    return getNativeMarchingCubesAdapterForDescriptorRecord(
      options,
      surfaceBridgeExtensionRunnerCtx
    );
  }

  async function extractNativeMarchingCubesSurfaceForRenderFieldDescriptor(options = {}) {
    return extractNativeMarchingCubesSurfaceForRenderFieldDescriptorRecord(
      options,
      surfaceBridgeExtensionRunnerCtx
    );
  }

  function encodeAndSubmitNativeSurfaceTemperatureRows(options = {}) {
    return encodeAndSubmitNativeSurfaceTemperatureRowsRecord({
      ...options,
      drawAdmissionRecords: schroederNativeSurfaceDrawAdmissionRecords,
      temperatureBufferPublications: schroederNativeSurfaceTemperatureBufferPublications,
      temperatureLineageRecords: schroederNativeSurfaceTemperatureLineageRecords,
      hasSpatialLineageClaimFn: hasSchroederSpatialLineageClaim,
      validateBufferVolumeSuccessorLineageFn: validateUlgRenderFieldBufferVolumeSuccessorLineage,
      validateExtensionExecutionSuccessorLineageFn:
        validateUlgWebGpuMarchingCubesExtensionExecutionSuccessorLineage,
      validateDrawAdmissionFn: validateSchroederNativeSurfaceDrawAdmission
    });
  }

  async function buildSphResidentSurfaceDrawBridge(options = {}) {
    return buildSphResidentSurfaceDrawBridgeRecord(
      options,
      surfaceBridgeExtensionRunnerCtx
    );
  }

  async function refreshSphResidentSurfaceDrawFromExtension(options = {}) {
    return refreshSphResidentSurfaceDrawFromExtensionRecord(
      options,
      surfaceBridgeExtensionRunnerCtx
    );
  }

  // Render-field production uses a reusable GPU buffer. Keep one active build
  // and one replaceable latest request so no caller can rewrite the field while
  // extraction is live, without accumulating a stale FIFO backlog.
  let sphResidentRenderRefreshActive = null;
  let sphResidentRenderRefreshQueuedLatest = null;
  let sphResidentRenderRefreshSerial = 0;
  let sphResidentRenderRefreshReplacedCount = 0;

  function publishSphResidentRenderRefreshSchedulerState(
    status,
    request = null,
    reason = null
  ) {
    const state = {
      schema: 'peercompute.ulg.sph-resident-render-refresh-scheduler.v0',
      status,
      reason,
      serial: request?.serial ?? sphResidentRenderRefreshSerial,
      activeSerial: sphResidentRenderRefreshActive?.serial ?? null,
      queuedLatestSerial: sphResidentRenderRefreshQueuedLatest?.serial ?? null,
      activeCount: sphResidentRenderRefreshActive ? 1 : 0,
      queuedCount: sphResidentRenderRefreshQueuedLatest ? 1 : 0,
      replacedCount: sphResidentRenderRefreshReplacedCount,
      updatedAtMs: nowMs()
    };
    scene.userData.sphResidentRenderRefreshSerialization = state;
    renderer.userData.sphResidentRenderRefreshSerialization = state;
    return state;
  }

  function settleSphResidentRenderRefreshWaiters(request, method, value) {
    for (const waiter of request?.waiters || []) {
      try { waiter?.[method]?.(value); } catch { /* promise settlement */ }
    }
    request.waiters.length = 0;
  }

  function startSphResidentRenderRefreshRequest(...args) {
    return startSphResidentRenderRefreshRequestRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function cancelQueuedSphResidentRenderRefresh(
    reason = 'resident render refresh queue invalidated'
  ) {
    const queued = sphResidentRenderRefreshQueuedLatest;
    sphResidentRenderRefreshQueuedLatest = null;
    if (queued) {
      queued.options = null;
      queued.releaseQueuedResidentArtifactLease?.();
      queued.releaseQueuedResidentArtifactLease = null;
      const error = new TypeError(reason);
      error.code = 'ERR_RESIDENT_RENDER_REFRESH_INVALIDATED';
      settleSphResidentRenderRefreshWaiters(queued, 'reject', error);
    }
    publishSphResidentRenderRefreshSchedulerState(
      'resident-render-refresh-invalidated',
      queued,
      reason
    );
  }

  async function refreshSphResidentRenderState(...args) {
    return refreshSphResidentRenderStateRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  async function refreshSphResidentRenderStateUnserialized({
    preferWebGpu = true,
    navigatorRef: overrideNavigatorRef = navigatorRef,
    device = null,
    deviceResult = null,
    residentSteps = mlsMpmResidentSteps,
    workerLaneNativeSurfacePresentationSource = null,
    materialProperties = currentMaterialProperties,
    gasPressureSummary = null,
    renderFieldReadbackMode = null,
    renderRowsReadbackMode = null,
    renderFieldSurfaceSummaryMode = 'auto',
    surfaceDrawDiagnosticMode = 'auto',
    surfaceDrawDiagnosticModeExplicit = false,
    surfaceDrawDiagnosticMaxFieldCells = SPH_SURFACE_DRAW_DIAGNOSTIC_MAX_FIELD_CELLS_DEFAULT,
    surfaceDrawDiagnosticMaxResolution = SPH_SURFACE_DRAW_DIAGNOSTIC_MAX_RESOLUTION_DEFAULT,
    nativeMarchingCubesMaxVertexRowsBufferByteLength =
      SPH_NATIVE_MARCHING_CUBES_VERTEX_ROWS_BYTE_BUDGET_DEFAULT,
    nativeMarchingCubesMaxResolution = RESIDENT_RENDER_FIELD_MAX_RESOLUTION,
    surfaceDrawOverlayPolicyOverride = null,
    residentAuthorityHost = null,
    pressureInterfaceGasCellFieldAdmission = null,
    pressureInterfaceGasCellFieldImport = currentPressureInterfaceGasCellFieldImport(),
    pressureInterfaceGasCellFieldImportStateKey = null,
    diagnosticGasProducerRefresh = false,
    skipPressureInterfaceRefresh = false,
    allowNativeSurfaceExtraction = true,
    publicationGuard = null
  } = {}) {
    const releaseResidentArtifactLease = residentGpuArtifactRetirementBarrier.acquire();
    try {
    const renderRefreshResidentExecutionGeneration = mlsMpmResidentExecutionGeneration;
    const callerRenderRefreshPublicationIsCurrent = () => {
      if (typeof publicationGuard !== 'function') return true;
      try {
        return publicationGuard() === true;
      } catch {
        return false;
      }
    };
    const renderRefreshPublicationIsCurrent = () => (
      sphResidentRenderRefreshPublicationIsCurrent({
        running,
        residentExecutionGeneration: renderRefreshResidentExecutionGeneration,
        currentResidentExecutionGeneration: mlsMpmResidentExecutionGeneration,
        callerPublicationCurrent: callerRenderRefreshPublicationIsCurrent()
      })
    );
    const staleResidentRenderRefreshState = (reason =
      'resident render publication guard rejected stale work') => ({
      schema: 'peercompute.ulg.sph-resident-render-state.v0',
      status: 'resident-render-refresh-stale',
      source: 'resident-render-refresh',
      reason,
      particleCount: residentSteps?.nextSphParticleState?.particleCount
        ?? residentSteps?.finalStep?.nextSphParticleState?.particleCount
        ?? 0,
      stale: true,
      gpuAuthoritativeState: false,
      compactRenderReadback: false,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    });
    const staleResidentRenderRefreshError = () => {
      const error = new Error(
        'resident render publication guard rejected stale work'
      );
      error.code = 'ERR_RESIDENT_RENDER_REFRESH_STALE';
      return error;
    };
    const throwIfResidentRenderRefreshStale = () => {
      if (!renderRefreshPublicationIsCurrent()) {
        throw staleResidentRenderRefreshError();
      }
    };
    if (!renderRefreshPublicationIsCurrent()) {
      return staleResidentRenderRefreshState();
    }
    // A worker-owned SS schedule intentionally keeps its authoritative next
    // particle buffers private to the worker.  Native surface presentation is
    // allowed to consume only an exact, terminal compact-snapshot mirror.  The
    // mirror is presentation-only: never publish it back into resident law or
    // continuation state.
    const workerLaneNativeSurfacePresentationAdmission =
      resolveWorkerLaneNativeSurfacePresentationSource({
        residentSteps,
        source: workerLaneNativeSurfacePresentationSource
      });
    const admittedWorkerLaneNativeSurfaceSource =
      workerLaneNativeSurfacePresentationAdmission.ready === true
        ? workerLaneNativeSurfacePresentationAdmission.source
        : null;
    const workerLaneNativeSurfaceSnapshotHandoff =
      admittedWorkerLaneNativeSurfaceSource
        ? Object.freeze({
            schema:
              ULG_WORKER_LANE_NATIVE_SURFACE_PRESENTATION_SOURCE_SCHEMA,
            status: 'worker-lane-native-surface-presentation-source-admitted',
            scheduleId: admittedWorkerLaneNativeSurfaceSource.scheduleId,
            laneId: admittedWorkerLaneNativeSurfaceSource.laneId,
            stateKey: admittedWorkerLaneNativeSurfaceSource.stateKey,
            requestId: admittedWorkerLaneNativeSurfaceSource.requestId ?? null,
            cacheKey: admittedWorkerLaneNativeSurfaceSource.cacheKey ?? null,
            sourceStep: admittedWorkerLaneNativeSurfaceSource.sourceStep,
            sourceTimeS: admittedWorkerLaneNativeSurfaceSource.sourceTimeS,
            particleCount: admittedWorkerLaneNativeSurfaceSource.particleCount,
            sharedSlotIdentityVerified: true,
            workerLineageMetadataStatus:
              admittedWorkerLaneNativeSurfaceSource.workerLineageMetadataStatus,
            terminalCompactSnapshotReadback: true
          })
        : null;
    const renderResidentSteps = admittedWorkerLaneNativeSurfaceSource
      ? {
          ...residentSteps,
          nextSphParticleState:
            admittedWorkerLaneNativeSurfaceSource.sphParticleState,
          nextMlsMpmParticleState:
            admittedWorkerLaneNativeSurfaceSource.mlsMpmParticleState,
          nextParticleUploads: {
            sphParticleUpload:
              admittedWorkerLaneNativeSurfaceSource.sphParticleUpload,
            mlsMpmParticleUpload:
              admittedWorkerLaneNativeSurfaceSource.mlsMpmParticleUpload
          },
          workerLaneNativeSurfaceSnapshotHandoff
        }
      : residentSteps;
    const nativeBridgeFailure = nativeSurfaceBridgeFailureReason(
      sphResidentSurfaceDrawRenderBridge
    );
    let nativeBridgeRecoveryDeviceResult = null;
    if (nativeBridgeFailure) {
      nativeBridgeRecoveryDeviceResult = admitSphSceneWebGpuDeviceResult(device
        ? { status: 'webgpu-device-ready', reason: 'provided device', device }
        : (deviceResult || (
          preferWebGpu ? await requestCachedOpticalGpuDevice(overrideNavigatorRef) : null
        )));
      if (!renderRefreshPublicationIsCurrent()) {
        return staleResidentRenderRefreshState();
      }
      const nativeBridgeAdmission = resolveNativeSurfaceBridgeDeviceAdmission({
        renderBridge: sphResidentSurfaceDrawRenderBridge,
        device: nativeBridgeRecoveryDeviceResult?.device || null,
        deviceKnownLost: Boolean(
          nativeBridgeRecoveryDeviceResult?.device
          && nativeWebGpuKnownLostDeviceSet?.has(nativeBridgeRecoveryDeviceResult.device)
        )
      });
      scene.userData.sphNativeSurfaceBridgeDeviceAdmission = nativeBridgeAdmission;
      if (!nativeBridgeAdmission.admitted) {
        throw new Error(`resident render refresh blocked: ${nativeBridgeFailure}`);
      }
      clearSphResidentSurfaceDrawArtifacts({ clearOverlay: true });
    }
    const renderRefreshStartedAtMs = nowMs();
    const renderRefreshStageMs = {};
    const renderRefreshIncrementStage = (key, elapsedMs) => {
      const elapsed = Number(elapsedMs);
      if (!Number.isFinite(elapsed)) return;
      renderRefreshStageMs[key] = (Number(renderRefreshStageMs[key]) || 0) + elapsed;
    };
    const renderRefreshMarkStage = (key, startedAtMs) => {
      renderRefreshIncrementStage(key, nowMs() - startedAtMs);
    };
    const nativeSurfaceExtractionAllowed = allowNativeSurfaceExtraction !== false;
    const effectiveResidentAuthorityHost = resolveSceneResidentAuthorityHost(residentAuthorityHost);
    const previousResidentSurfaceDraw = sphResidentSurfaceDraw;
    const previousResidentRenderBridge = sphResidentSurfaceDrawRenderBridge;
    const surfaceDrawRefreshContinuityMode = resolveSphSurfaceDrawRefreshContinuityMode({
      requestedMode: surfaceDrawDiagnosticMode,
      previousVisibleRendererBridge: previousResidentSurfaceDraw?.visibleRendererBridge
        || previousResidentRenderBridge?.rendererBridge
        || null,
      previousBridgeVisible: Boolean(
        previousResidentSurfaceDraw?.visibleRendererBridge
        === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
        && previousResidentSurfaceDraw
          ?.surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted === true
        && previousResidentRenderBridge?.rendererBridge
        === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
        && hasVisibleResidentSurfaceDrawBridge(previousResidentRenderBridge)
      )
    });
    const surfaceDrawDiagnosticModeForRefresh =
      surfaceDrawRefreshContinuityMode.effectiveMode;
    scene.userData.sphSurfaceDrawRefreshContinuityMode = surfaceDrawRefreshContinuityMode;
    renderer.userData.sphSurfaceDrawRefreshContinuityMode = surfaceDrawRefreshContinuityMode;
    const finalStep = renderResidentSteps?.finalStep || mlsMpmResidentStep || null;
    const finalMechanicsStageTaskChain = finalStep?.mechanicsStageTaskChain || null;
    const finalGasCellEosImport = finalMechanicsStageTaskChain
      ?.gasCellEosProducerImportPublication
      ?.pressureInterfaceGasCellFieldImport
      || null;
    const pressureInterfaceGasCellFieldImportForRefresh = finalGasCellEosImport
      || pressureInterfaceGasCellFieldImport;
    const pressureInterfaceGasCellFieldImportStateKeyForRefresh = finalGasCellEosImport
      ? (finalMechanicsStageTaskChain?.gpuResidentLaneStagePlanStateKey || null)
      : pressureInterfaceGasCellFieldImportStateKey;
    const pressureInterfaceGasCellFieldImportExpectedSourceTaskId = finalGasCellEosImport
      ? (finalGasCellEosImport.sourceTaskId
        || (finalMechanicsStageTaskChain?.taskIdPrefix
          ? `${finalMechanicsStageTaskChain.taskIdPrefix}:gasCellEosProducer`
          : null))
      : null;
    const selectedRenderContinuation =
      resolveSchroederRenderFinalContinuation({
        sourceStep: finalStep,
        residentExecution: renderResidentSteps
      });
    const selectedNextParticleUploads = selectedRenderContinuation.exists
      ? selectedRenderContinuation.uploads
      : (
        renderResidentSteps?.nextParticleUploads
        || finalStep?.nextParticleUploads
        || null
      );
    const nextSphParticleState = renderResidentSteps?.nextSphParticleState || sphGpuParticleState;
    const nextMlsMpmParticleState = renderResidentSteps?.nextMlsMpmParticleState
      || finalStep?.nextMlsMpmParticleState
      || null;
    const nextSphUpload = selectedNextParticleUploads?.sphParticleUpload
      || sphGpuParticleUpload
      || null;
    const nextMlsMpmUpload = selectedNextParticleUploads?.mlsMpmParticleUpload
      || mlsMpmGpuParticleUpload
      || null;
    const renderOwnershipPolicyForRefresh =
      scene.userData.sphPeerComputeRenderOwnershipPolicy || sceneRenderOwnershipPolicy || null;
    const residentRenderSource = createResidentRenderSourceMetadata({
      residentSteps: renderResidentSteps,
      finalStep,
      residentExecutionGeneration: renderResidentSteps?.residentExecutionGeneration
        ?? finalStep?.residentExecutionGeneration
        ?? mlsMpmResidentExecutionGeneration,
      currentResidentExecutionGeneration: mlsMpmResidentExecutionGeneration,
      stepsSignature: renderResidentSteps?.signature ?? mlsMpmResidentStepsSignature,
      stepSignature: finalStep?.signature ?? mlsMpmResidentStepSignature,
      renderOwnershipPolicy: renderOwnershipPolicyForRefresh,
      // Live proxy-backend inputs from the previous tick's bound bridge:
      // without them the selection is computed against a null capability and
      // flip-flops to blocked-renderer-capability every metadata pass until
      // the surface-draw reselect runs.
      schroederRenderProxyRendererCapability: (
        sphResidentSurfaceDrawRenderBridge?.rendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
          ? resolveSphNativeWebGpuSurfaceVisibleConsumerCapability({
            bridge: sphResidentSurfaceDrawRenderBridge,
            surfaceDraw: sphResidentSurfaceDraw
          })
          : null
      ),
      schroederRenderProxyRenderBridgeMode: sphResidentSurfaceDraw?.visibleRendererBridge ?? null,
      schroederRenderProxyRenderBridgeStatus: sphResidentSurfaceDraw?.renderBridgeStatus ?? null,
      schroederRenderProxyPixelValidationStatus:
        sphResidentSurfaceDrawRenderBridge?.pixelValidationStatus ?? 'not-run',
      schroederRenderProxyBackendPreference:
        scene.userData.sphSchroederRenderProxyOverlayEnabled === true ? 'auto' : 'disabled',
      source: 'resident-render-refresh'
    });
    scene.userData.schroederRenderSource = residentRenderSource.schroederRenderSource || null;
    renderer.userData.schroederRenderSource = residentRenderSource.schroederRenderSource || null;
    scene.userData.schroederRenderProxyDescriptorPlan =
      residentRenderSource.schroederRenderProxyDescriptorPlan || null;
    renderer.userData.schroederRenderProxyDescriptorPlan =
      residentRenderSource.schroederRenderProxyDescriptorPlan || null;
    scene.userData.schroederRenderProxyVisibleConsumer =
      residentRenderSource.schroederRenderProxyVisibleConsumer || null;
    renderer.userData.schroederRenderProxyVisibleConsumer =
      residentRenderSource.schroederRenderProxyVisibleConsumer || null;
    scene.userData.schroederRenderProxyDrawSource =
      residentRenderSource.schroederRenderProxyDrawSource || null;
    renderer.userData.schroederRenderProxyDrawSource =
      residentRenderSource.schroederRenderProxyDrawSource || null;
    scene.userData.schroederRenderProxyBackendSelection =
      residentRenderSource.schroederRenderProxyBackendSelection || null;
    renderer.userData.schroederRenderProxyBackendSelection =
      residentRenderSource.schroederRenderProxyBackendSelection || null;
    markSphResidentRenderProgress('resident-render-refresh-started', {
      stage: 'resident-render-refresh',
      particleCount: nextSphParticleState?.particleCount ?? 0,
      hasResidentUpload: nextSphUpload?.status === 'webgpu-uploaded',
      renderFieldReadbackMode,
      renderRowsReadbackMode,
      renderFieldSurfaceSummaryMode,
      surfaceDrawDiagnosticMode,
      nativeSurfaceExtractionAllowed
    });
    const presentationWorkerRetainedOutputBypassedForNativeConsumer =
      String(surfaceDrawDiagnosticModeForRefresh || '').toLowerCase()
      === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE;
    // An explicitly selected main-thread bridge mode (URL surfaceDraw= or the
    // render-mode menu) must win over the auto render-ownership policy;
    // otherwise the worker-owned presentation keeps display ownership and
    // render-option changes have no visible effect.
    const explicitMainThreadSurfaceDrawBridgeRequested = Boolean(
      surfaceDrawDiagnosticModeExplicit
      && isMainThreadResidentSurfaceDrawBridgeMode(surfaceDrawDiagnosticMode)
    );
    const committedWorkerOwnedIsosurfaceDisplayActive =
      workerOwnedIsosurfaceDisplayActive(residentSteps);
    // W4b: while the seeded worker lane is the active SS route, the lane's
    // render candidates are the ONLY live presentation source (the page
    // device receives no per-step state, so any main-canvas consumer would
    // freeze on the pre-lane snapshot). An AUTO-resolved native consumer
    // must not take display ownership from the explicitly requested
    // worker-owned producer; an EXPLICIT surfaceDraw main-thread selection
    // still wins below.
    const workerLaneCandidatePresentationActive =
      workerLanePresentationHoldsDisplay({
        activeWorkerPresentation: Boolean(
          workerLaneRouteAdmission({ requireManagers: false }).eligible === true
          && (
        !admittedWorkerLaneNativeSurfaceSource
        || committedWorkerOwnedIsosurfaceDisplayActive
          )
        ),
        laneSeeded: workerSchroederLaneState?.seeded === true,
        lanePoisoned: workerSchroederLaneState?.poisoned === true,
        explicitMainThreadPresentationRequested:
          explicitMainThreadSurfaceDrawBridgeRequested
      });
    // The native WebGPU surface consumer paints the MAIN canvas even when it
    // was reached by defaulting (auto-resolve) rather than an explicit URL
    // selection. Letting the worker-presented particle canvas keep drawing on
    // top of it is a banned overlay: under GPU-resident continuation the
    // worker's producer cache re-renders the packed t=0 particle snapshot
    // forever, freezing stale sprites over the live surface.
    const mainThreadSurfaceDrawDisplayOwnershipRequested = Boolean(
      explicitMainThreadSurfaceDrawBridgeRequested
      || (
        presentationWorkerRetainedOutputBypassedForNativeConsumer
        && !workerLaneCandidatePresentationActive
      )
    );
    const presentationDisplayOwnerEpoch = Math.max(
      0,
      Math.round(Number(
        renderResidentSteps?.residentExecutionGeneration
        ?? finalStep?.residentExecutionGeneration
        ?? mlsMpmResidentExecutionGeneration
      ) || 0)
    );
    const committedNativeSurfacePresentationAvailable = Boolean(
      previousResidentSurfaceDraw?.visibleRendererBridge
        === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
      && previousResidentSurfaceDraw
        ?.surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted === true
      && previousResidentRenderBridge?.rendererBridge
        === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
      && hasVisibleResidentSurfaceDrawBridge(previousResidentRenderBridge)
      && !nativeSurfaceBridgeFailureReason(previousResidentRenderBridge)
    );
    const mainNativeDisplayOwnershipDeferred = Boolean(
      mainThreadSurfaceDrawDisplayOwnershipRequested
      && !committedNativeSurfacePresentationAvailable
      && !admittedWorkerLaneNativeSurfaceSource
    );
    // A live preview or exact committed worker isosurface keeps the display
    // across schedule boundaries. Handing ownership to main-native after each
    // compact snapshot resets the bridge's content-ready latch and clears the
    // worker canvas, destroying the actual worker presentation.
    const workerLaneWorkerPresentationHoldsDisplay =
      workerLanePresentationHoldsDisplay({
        activeWorkerPresentation: Boolean(
        scene.userData.sphWorkerLaneLivePreviewRequested === true
        || committedWorkerOwnedIsosurfaceDisplayActive
        ),
        laneSeeded: workerSchroederLaneState?.seeded === true,
        lanePoisoned: workerSchroederLaneState?.poisoned === true,
        explicitMainThreadPresentationRequested:
          explicitMainThreadSurfaceDrawBridgeRequested
      });
    const effectivePresentationDisplayOwner =
      mainThreadSurfaceDrawDisplayOwnershipRequested
      && !mainNativeDisplayOwnershipDeferred
      && !workerLaneWorkerPresentationHoldsDisplay
        ? 'main-native'
        : 'worker';
    const effectivePresentationDisplayOwnerEpoch = Math.max(
      presentationDisplayOwnerEpoch,
      Math.max(
        0,
        Math.round(Number(
          workerOffscreenPresentationBridge?.displayOwnerEpoch
        ) || 0)
      )
    );
    const workerOffscreenDisplayOwner = workerOffscreenPresentationBridge?.setDisplayOwner?.({
      owner: effectivePresentationDisplayOwner,
      epoch: effectivePresentationDisplayOwnerEpoch,
      reason: mainNativeDisplayOwnershipDeferred
        ? 'native presentation intent deferred until validated first submit'
        : 'resident-render-display-ownership-selection',
      revealWhenContentReady: effectivePresentationDisplayOwner === 'worker'
    }) || null;
    scene.userData.sphMainThreadSurfaceDrawDisplayOwnership = {
      schema: 'peercompute.ulg.sph-main-thread-surface-draw-display-ownership.v0',
      requested: mainThreadSurfaceDrawDisplayOwnershipRequested,
      explicit: explicitMainThreadSurfaceDrawBridgeRequested,
      surfaceDrawDiagnosticMode: surfaceDrawDiagnosticMode || null,
      effectiveSurfaceDrawDiagnosticMode: surfaceDrawDiagnosticModeForRefresh || null,
      continuityStatus: surfaceDrawRefreshContinuityMode.status,
      displayOwner: effectivePresentationDisplayOwner,
      requestedDisplayOwner:
        mainThreadSurfaceDrawDisplayOwnershipRequested ? 'main-native' : 'worker',
      mainNativeDisplayOwnershipDeferred,
      committedNativeSurfacePresentationAvailable,
      displayOwnerEpoch: effectivePresentationDisplayOwnerEpoch,
      workerCanvasVisible: workerOffscreenDisplayOwner?.displayCanvasVisible ?? null,
      workerDisplayOwnerStatus: workerOffscreenDisplayOwner?.status ?? null,
      updatedAtMs: nowMs()
    };
    const committedWorkerOwnedIsosurfacePresentationStatus =
      committedWorkerOwnedIsosurfaceDisplayActive
        && !explicitMainThreadSurfaceDrawBridgeRequested
        ? {
            ...(
              currentWorkerOffscreenRenderRowsStatus()
              || residentSteps?.workerOwnedResidentLane?.committedPresentation
              || {}
            ),
            sourceStepMatchesCurrent: true
          }
        : null;
    const presentationWorkerRetainedOutputStatus =
      committedWorkerOwnedIsosurfacePresentationStatus
      || ((
        renderOwnershipPolicyForRefresh
          ?.presentationWorkerRetainedOutputPresentationOnlyReady === true
        && !presentationWorkerRetainedOutputBypassedForNativeConsumer
        && !explicitMainThreadSurfaceDrawBridgeRequested
      )
        // The worker may only keep display ownership when its retained stage
        // output is for the CURRENT step; a stale output (worker stages not
        // running, e.g. under two-level authority) must fall through to the
        // compact render-row transfer so fresh particle data reaches the
        // worker-owned canvas every refresh.
        ? workerOffscreenRetainedStageOutputStatusForParticleState(
            nextSphParticleState,
            { requireSourceStepMatch: true }
          )
        : null);
    if (presentationWorkerRetainedOutputStatus) {
      const preservedWorkerRenderRowsStatus = publishWorkerOffscreenRenderRowsStatus({
        ...presentationWorkerRetainedOutputStatus,
        retainedStageOutputPreservedByResidentRenderAssembly: true,
        skippedLegacyDrawForRetainedStageOutput: true
      });
      const reason =
        'presentation-worker retained output already owns display; main-thread render-row readback skipped';
      const surfaceOverlayPolicy = surfaceDrawOverlayPolicyOverride?.schema
        ? surfaceDrawOverlayPolicyOverride
        : resolveSceneResidentSurfaceDrawOverlayPolicy({ refresh: true });
      sphResidentSurfaceDraw = residentSurfaceDrawUnavailable(reason, {
        overlayPolicy: surfaceOverlayPolicy
      });
      sphResidentSurfaceDraw.status = 'resident-render-presentation-worker-retained-output-preserved';
      sphResidentSurfaceDraw.source = 'presentation-worker-retained-output';
      sphResidentSurfaceDraw.visibleRendererBridge = 'worker-owned-presented-canvas';
      sphResidentSurfaceDraw.visibleRenderSource = 'presentation-worker-retained-output';
      sphResidentSurfaceDraw.surfaceDrawReadback = false;
      sphResidentSurfaceDraw.surfaceDrawSummaryReadback = false;
      sphResidentSurfaceDraw.surfaceDrawSummarySkipped = true;
      sphResidentSurfaceDraw.surfaceDrawSummaryReadbackByteLength = 0;
      sphResidentSurfaceDraw.workerOffscreenRetainedStageOutputPreserved = true;
      sphResidentSurfaceDraw.workerOffscreenRetainedStageOutputSourceStepMatchesCurrent =
        presentationWorkerRetainedOutputStatus.sourceStepMatchesCurrent ?? null;
      applyResidentRenderSourceMetadata(sphResidentSurfaceDraw, residentRenderSource);
      scene.userData.sphResidentSurfaceDraw = sphResidentSurfaceDraw;
      sphResidentRenderState = {
        schema: 'peercompute.ulg.sph-resident-render-state.v0',
        status: 'resident-render-presentation-worker-retained-output-preserved',
        source: 'presentation-worker-retained-output',
        reason,
        backend: preservedWorkerRenderRowsStatus?.producerSourceKind || 'worker-retained-resident-stage-output',
        particleCount: presentationWorkerRetainedOutputStatus.particleCount ?? nextSphParticleState?.particleCount ?? 0,
        surfaceCount: 0,
        rowStrideFloats: null,
        renderRowByteLength: 0,
        renderRowsReadbackByteLength: 0,
        renderRowsReadback: false,
        renderRowsReadbackMode: RESIDENT_NO_FULL_READBACK_MODE,
        renderRowsReadbackRequestedMode: renderRowsReadbackMode ?? SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT,
        renderRowsReadbackEffectiveMode: RESIDENT_NO_FULL_READBACK_MODE,
        renderRowsReadbackCoercionReason:
          'presentation-worker-retained-output-presentation-only-preserves-worker-frame',
        renderRowsReadbackForcedForThreeBridge: false,
        renderRowsReadbackForcedForWorkerOffscreenPresentation: false,
        renderRowsReadbackForcedForWorkerOwnedResidentProducer: false,
        renderRowsReadbackWorkerOffscreenPresentationRequired: false,
        renderRowsReadbackWorkerOwnedResidentProducerRequired: false,
        renderRowsReadbackWorkerOwnedResidentParticleStateProducerReadbackFree: false,
        renderRowsReadbackRetainedPreviousBridge: false,
        renderRowsGpuHandoffCopy: false,
        renderRowsHandoffMode: 'presentation-worker-retained-output',
        presentationWorkerRetainedOutputPresentationOnlyReadbackFree: true,
        workerOffscreenRetainedStageOutputPreserved: true,
        workerOffscreenRetainedStageOutputSourceStepMatchesCurrent:
          presentationWorkerRetainedOutputStatus.sourceStepMatchesCurrent ?? null,
        surfaceDrawStatus: sphResidentSurfaceDraw.status,
        surfaceDrawSource: sphResidentSurfaceDraw.source,
        surfaceDrawReadback: false,
        surfaceDrawVisibleRendererBridge: sphResidentSurfaceDraw.visibleRendererBridge,
        surfaceDrawVisibleRenderSource: sphResidentSurfaceDraw.visibleRenderSource,
        gpuAuthoritativeState: true,
        compactRenderReadback: false,
        normalHotLoopReadbackFree: true,
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false,
        ...peerComputeRenderOwnershipPolicyRenderStateFields(),
        ...workerOffscreenPresentationRenderStateFields(),
        ...workerOffscreenRenderRowsRenderStateFields(),
        ...workerOffscreenRetainedGpuBufferHandoffRenderStateFields(),
        ...workerOffscreenResidentStageRenderStateFields(),
        workerOffscreenRenderRowsRetainedStageOutputPreserved: true,
        workerOffscreenRenderRowsSkippedLegacyDrawForRetainedStageOutput: true
      };
      applyResidentRenderSourceMetadata(sphResidentRenderState, residentRenderSource);
      scene.userData.sphResidentRenderState = sphResidentRenderState;
      markSphResidentRenderProgress('resident-render-presentation-worker-retained-output-preserved', {
        stage: 'resident-render-refresh',
        particleCount: sphResidentRenderState.particleCount,
        renderRowsReadback: false,
        surfaceDrawReadback: false,
        sourceStepMatchesCurrent:
          presentationWorkerRetainedOutputStatus.sourceStepMatchesCurrent ?? null
      });
      return sphResidentRenderState;
    }
    if (!nextSphParticleState?.schema || nextSphUpload?.status !== 'webgpu-uploaded') {
      sphResidentRenderState = {
        schema: 'peercompute.ulg.sph-resident-render-state.v0',
        status: 'resident-render-rows-unavailable',
        source: 'cpu-particles',
        reason: 'retained resident SPH buffers are not available',
        particleCount: nextSphParticleState?.particleCount ?? 0,
        surfaceDrawVisibleRenderSource: sphResidentSurfaceDraw?.visibleRenderSource ?? null,
        surfaceDrawVisibleRendererBridge: sphResidentSurfaceDraw?.visibleRendererBridge ?? null,
        surfaceDrawRenderBridgeStatus: sphResidentSurfaceDrawRenderBridge?.status ?? null,
        surfaceDrawRenderBridgeTemporalSwapPolicy: sphResidentSurfaceDrawRenderBridge?.temporalSwapPolicy ?? null,
        surfaceDrawRenderBridgeRetainedPreviousOverlay: Boolean(sphResidentSurfaceDrawRenderBridge?.retainedPreviousOverlay),
        ...peerComputeRenderOwnershipPolicyRenderStateFields(),
        ...workerOffscreenPresentationRenderStateFields(),
        ...workerOffscreenRenderRowsRenderStateFields(),
        ...workerOffscreenRetainedGpuBufferHandoffRenderStateFields(),
        ...workerOffscreenResidentStageRenderStateFields(),
        gpuAuthoritativeState: false,
        compactRenderReadback: false,
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      applyResidentRenderSourceMetadata(sphResidentRenderState, residentRenderSource);
      sphResidentRenderState.surfaceDrawSourceResidentExecutionGeneration =
        sphResidentSurfaceDraw?.sourceResidentExecutionGeneration ?? null;
      sphResidentRenderState.surfaceDrawSourceResidentCurrentExecutionGeneration =
        sphResidentSurfaceDraw?.sourceResidentCurrentExecutionGeneration ?? null;
      sphResidentRenderState.surfaceDrawSourceResidentExecutionGenerationMatchesCurrent =
        sphResidentSurfaceDraw?.sourceResidentExecutionGenerationMatchesCurrent ?? null;
      sphResidentRenderState.surfaceDrawSourceResidentNextStep =
        sphResidentSurfaceDraw?.sourceResidentNextStep ?? null;
      sphResidentRenderState.surfaceDrawSourceResidentNextTimeS =
        sphResidentSurfaceDraw?.sourceResidentNextTimeS ?? null;
      sphResidentRenderState.surfaceDrawSourceResidentRetainedPrevious =
        Boolean(sphResidentSurfaceDraw?.sourceResidentRetainedPrevious);
      sphResidentRenderState.surfaceDrawSourceResidentRetentionReason =
        sphResidentSurfaceDraw?.sourceResidentRetentionReason ?? null;
      sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentExecutionGeneration =
        sphResidentSurfaceDrawRenderBridge?.sourceResidentExecutionGeneration ?? null;
      sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentExecutionGenerationMatchesCurrent =
        sphResidentSurfaceDrawRenderBridge?.sourceResidentExecutionGenerationMatchesCurrent ?? null;
      sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentNextStep =
        sphResidentSurfaceDrawRenderBridge?.sourceResidentNextStep ?? null;
      sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentNextTimeS =
        sphResidentSurfaceDrawRenderBridge?.sourceResidentNextTimeS ?? null;
      sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentRetainedPrevious =
        Boolean(sphResidentSurfaceDrawRenderBridge?.sourceResidentRetainedPrevious);
      sphResidentRenderState.surfaceDrawRenderBridgeSourceResidentRetentionReason =
        sphResidentSurfaceDrawRenderBridge?.sourceResidentRetentionReason ?? null;
      scene.userData.sphResidentRenderState = sphResidentRenderState;
      markSphResidentRenderProgress('resident-render-refresh-unavailable', {
        stage: 'resident-render-refresh',
        reason: sphResidentRenderState.reason,
        particleCount: sphResidentRenderState.particleCount
      });
      return sphResidentRenderState;
    }
      const deviceAcquireStartedAtMs = nowMs();
      const resolvedDeviceResult = admitSphSceneWebGpuDeviceResult(nativeBridgeRecoveryDeviceResult || (
        device
          ? { status: 'webgpu-device-ready', reason: 'provided device', device }
          : (deviceResult || (preferWebGpu ? await requestCachedOpticalGpuDevice(overrideNavigatorRef) : null))
      ));
    if (!renderRefreshPublicationIsCurrent()) {
      return staleResidentRenderRefreshState();
    }
    renderRefreshMarkStage('deviceAcquireMs', deviceAcquireStartedAtMs);
    if (!resolvedDeviceResult?.device) {
      sphResidentRenderState = {
        schema: 'peercompute.ulg.sph-resident-render-state.v0',
        status: 'resident-render-webgpu-unavailable',
        source: 'cpu-particles',
        reason: resolvedDeviceResult?.reason || 'WebGPU render-row extraction not available',
        particleCount: nextSphParticleState.particleCount,
        surfaceDrawVisibleRenderSource: sphResidentSurfaceDraw?.visibleRenderSource ?? null,
        surfaceDrawVisibleRendererBridge: sphResidentSurfaceDraw?.visibleRendererBridge ?? null,
        surfaceDrawRenderBridgeStatus: sphResidentSurfaceDrawRenderBridge?.status ?? null,
        surfaceDrawRenderBridgeTemporalSwapPolicy: sphResidentSurfaceDrawRenderBridge?.temporalSwapPolicy ?? null,
        surfaceDrawRenderBridgeRetainedPreviousOverlay: Boolean(sphResidentSurfaceDrawRenderBridge?.retainedPreviousOverlay),
        ...peerComputeRenderOwnershipPolicyRenderStateFields(),
        ...workerOffscreenPresentationRenderStateFields(),
        ...workerOffscreenRenderRowsRenderStateFields(),
        ...workerOffscreenRetainedGpuBufferHandoffRenderStateFields(),
        ...workerOffscreenResidentStageRenderStateFields(),
        gpuAuthoritativeState: false,
        compactRenderReadback: false,
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      scene.userData.sphResidentRenderState = sphResidentRenderState;
      markSphResidentRenderProgress('resident-render-refresh-webgpu-unavailable', {
        stage: 'resident-render-refresh',
        reason: sphResidentRenderState.reason,
        particleCount: sphResidentRenderState.particleCount
      });
      return sphResidentRenderState;
    }
    const retainedRenderProductMass = finalStep?.residentProductMass
      || finalStep?.reactionStep?.result?.residentProductMass
      || finalStep?.reactionStep?.residentProductMass
      || null;
    const retainedRenderSourceCrossDevice = Boolean(
      !sphGpuParticleUploadMatchesDevice(nextSphUpload, resolvedDeviceResult.device)
      || (
        nextMlsMpmUpload?.status === 'webgpu-uploaded'
        && !mlsMpmGpuParticleUploadMatchesDevice(nextMlsMpmUpload, resolvedDeviceResult.device)
      )
      || (
        retainedRenderProductMass?.productEventBuffer
        && (
          !residentProductMassMatchesDevice(retainedRenderProductMass, resolvedDeviceResult.device)
          || residentProductMassDevice(retainedRenderProductMass) !== resolvedDeviceResult.device
        )
      )
    );
    if (retainedRenderSourceCrossDevice) {
      const reason = 'retained resident render buffers belong to a different WebGPU device';
      markSphResidentSurfaceDrawOverlayRetained(reason);
      sphResidentRenderState = {
        schema: 'peercompute.ulg.sph-resident-render-state.v0',
        status: 'resident-render-cross-device-source-blocked',
        source: 'retained-previous-resident-surface-draw',
        reason,
        particleCount: nextSphParticleState.particleCount,
        surfaceDrawVisibleRenderSource: sphResidentSurfaceDraw?.visibleRenderSource ?? null,
        surfaceDrawVisibleRendererBridge: sphResidentSurfaceDraw?.visibleRendererBridge ?? null,
        surfaceDrawRenderBridgeStatus: sphResidentSurfaceDrawRenderBridge?.status ?? null,
        gpuAuthoritativeState: false,
        compactRenderReadback: false,
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      applyResidentRenderSourceMetadata(sphResidentRenderState, residentRenderSource);
      scene.userData.sphResidentRenderState = sphResidentRenderState;
      markSphResidentRenderProgress('resident-render-cross-device-source-blocked', {
        stage: 'resident-render-refresh',
        reason,
        particleCount: sphResidentRenderState.particleCount
      });
      return sphResidentRenderState;
    }
    let renderRowsExecution = null;
    let renderRowsBufferTransferredToBridge = false;
    const cleanedRenderRowsExecutions = new WeakSet();
    const destroyRenderRowsExecutionOnce = (execution = renderRowsExecution) => {
      if (!execution || (typeof execution !== 'object' && typeof execution !== 'function')) return false;
      if (cleanedRenderRowsExecutions.has(execution)) return false;
      cleanedRenderRowsExecutions.add(execution);
      execution.destroyRenderRowsBuffer?.();
      return true;
    };
    const pauseThreeWebGpuFramesForResidentRefresh = Boolean(
      renderer?.isWebGPURenderer
      && rendererReady
      && resolvedDeviceResult.rendererOwnedDevice
    );
    const fenceResidentRenderRefreshQueue = Boolean(
      resolvedDeviceResult.device?.queue
      && typeof resolvedDeviceResult.device.queue.onSubmittedWorkDone === 'function'
      && pauseThreeWebGpuFramesForResidentRefresh
    );
    try {
      markSphResidentRenderProgress('resident-render-device-ready', {
        stage: 'resident-render-refresh',
        particleCount: nextSphParticleState.particleCount,
        deviceStatus: resolvedDeviceResult.status ?? null,
        rendererOwnedDevice: Boolean(resolvedDeviceResult.rendererOwnedDevice)
      });
      if (pauseThreeWebGpuFramesForResidentRefresh) {
        residentGpuRefreshInFlightCount += 1;
        scene.userData.sphResidentGpuRefreshInFlight = {
          schema: 'peercompute.ulg.sph-resident-gpu-refresh-in-flight.v0',
          status: 'resident-gpu-refresh-in-flight',
          reason: 'pausing Three WebGPU presentation while resident compute uses the renderer-owned device',
          count: residentGpuRefreshInFlightCount,
          rendererOwnedDevice: Boolean(resolvedDeviceResult.rendererOwnedDevice),
          nativeWebGpuRenderer: Boolean(renderer?.isNativeWebGPURenderer),
          updatedAtMs: nowMs()
        };
        markSphResidentRenderProgress('resident-render-renderer-owned-device-pause-started', {
          stage: 'renderer-owned-device-pause',
          rendererOwnedDevice: Boolean(resolvedDeviceResult.rendererOwnedDevice),
          nativeWebGpuRenderer: Boolean(renderer?.isNativeWebGPURenderer)
        });
        try {
          if (typeof globalThis.requestAnimationFrame === 'function') {
            await new Promise((resolve) => globalThis.requestAnimationFrame(() => resolve()));
          }
        } catch (pauseError) {
          throwIfResidentRenderRefreshStale();
          markSphResidentRenderProgress('resident-render-renderer-owned-device-pause-error', {
            stage: 'renderer-owned-device-pause',
            rendererOwnedDevice: true,
            reason: pauseError instanceof Error ? pauseError.message : String(pauseError)
          });
        }
        throwIfResidentRenderRefreshStale();
        markSphResidentRenderProgress('resident-render-renderer-owned-device-pause-complete', {
          stage: 'renderer-owned-device-pause',
          rendererOwnedDevice: Boolean(resolvedDeviceResult.rendererOwnedDevice),
          nativeWebGpuRenderer: Boolean(renderer?.isNativeWebGPURenderer),
          queueFenceStatus: 'skipped',
          queueFenceMethod: 'requestAnimationFrame-presentation-drain'
        });
      }
      const reactionResult = finalStep?.reactionStep?.result || finalStep?.reactionStep || null;
      const reactionSummary = reactionResult?.reactionSummary || null;
      const residentProductMass = finalStep?.residentProductMass || reactionResult?.residentProductMass || null;
      const productEventBuffer = residentProductMass?.productEventBuffer || reactionSummary?.productEventBuffer || null;
      const productEventCount = Math.max(0, Math.round(Number(
        residentProductMass?.productEventRowCount ?? reactionSummary?.productEventRowCount
      ) || 0));
      const schroederSpatialSourceFamily =
        selectedNextParticleUploads?.schroederSpatialSuccessorSourceFamily
        ?? (
          renderResidentSteps?.nextParticleUploads === selectedNextParticleUploads
            ? renderResidentSteps?.schroederSpatialSuccessorSourceFamily
            : null
        )
        ?? (
          finalStep?.nextParticleUploads === selectedNextParticleUploads
            ? finalStep?.schroederSpatialSuccessorSourceFamily
            : null
        )
        ?? null;
      const schroederSourceFamilyRequired =
        schroederRenderContinuationRequiresSourceFamily({
          sourceStep: finalStep,
          residentExecution: renderResidentSteps,
          uploads: selectedNextParticleUploads,
          renderOnlyWorkerSnapshotAdmitted: Boolean(
            admittedWorkerLaneNativeSurfaceSource
          )
        });
      if (
        selectedRenderContinuation.exists
        && schroederSourceFamilyRequired
        && !schroederSpatialSourceFamily
      ) {
        throw new TypeError(
          'final successor render uploads require their exact source-family authority'
        );
      }
      if (schroederSpatialSourceFamily) {
        resolveSchroederSpatialSuccessorSourceFamily(
          schroederSpatialSourceFamily,
          {
            device: resolvedDeviceResult.device,
            particleCount: nextSphUpload?.particleCount,
            stateBuffer: nextSphUpload?.stateBuffer,
            thermoBuffer: nextSphUpload?.thermoBuffer,
            identityBuffer: nextSphUpload?.identityBuffer,
            mechanicsBuffer: nextMlsMpmUpload?.mechanicsBuffer
          }
        );
      }
      const extractRenderRowsForMode = (readbackMode) => {
        return extractSphRenderRowsWebGpu({
          device: resolvedDeviceResult.device,
          sphParticleState: nextSphParticleState,
          mlsMpmParticleState: nextMlsMpmParticleState,
          sphParticleUpload: nextSphUpload,
          mlsMpmParticleUpload: nextMlsMpmUpload,
          sourceStateBuffer: nextSphUpload.stateBuffer,
          sourceThermoBuffer: nextSphUpload.thermoBuffer,
          sourceIdentityBuffer: nextSphUpload.identityBuffer || null,
          sourceMechanicsBuffer: nextMlsMpmUpload?.mechanicsBuffer || null,
          schroederSpatialSourceFamily,
          retainRenderRowsBuffer: true,
          readbackMode,
          ...renderDomainExtractionOptions(currentRenderDomainCounts)
        });
      };
      const timedExtractRenderRowsForMode = async (readbackMode) => {
        const startedAtMs = nowMs();
        try {
          return await extractRenderRowsForMode(readbackMode);
        } finally {
          renderRefreshMarkStage('renderRowsMs', startedAtMs);
        }
      };
      let requestedRenderFieldSurfaceSummaryMode = ['auto', 'readback', 'skip'].includes(
        String(renderFieldSurfaceSummaryMode || '').toLowerCase()
      )
        ? String(renderFieldSurfaceSummaryMode || '').toLowerCase()
        : 'auto';
      const renderFieldSurfaceSummaryRequestedMode = requestedRenderFieldSurfaceSummaryMode;
      const rawSurfaceDrawDiagnosticMode = [
        'auto',
        'metadata',
        'off',
        SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE,
        SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE,
        SPH_THREE_RENDER_ROW_POINTS_BRIDGE_MODE,
        SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE,
        SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE,
        SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE,
        SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE,
        SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE,
        'three-points',
        'three-spheres',
        'three',
        'webgpu-points',
        'webgpu-spheres'
      ].includes(
        String(surfaceDrawDiagnosticModeForRefresh || '').toLowerCase()
      )
        ? String(surfaceDrawDiagnosticModeForRefresh || '').toLowerCase()
        : 'auto';
      const webGpuRenderRowOverlayRequestedButDisabled = Boolean(
        !SPH_WEBGPU_RENDER_ROW_OVERLAY_PRESENTATION_ENABLED
        && isWebGpuResidentRenderRowBridgeMode(rawSurfaceDrawDiagnosticMode)
      );
      const surfaceDrawDiagnosticPresentationMode = resolveSphSurfaceDrawDiagnosticPresentationMode({
        requestedMode: rawSurfaceDrawDiagnosticMode,
        webGpuRenderRowOverlayRequestedButDisabled
      });
      const normalizedSurfaceDrawDiagnosticMode = surfaceDrawDiagnosticPresentationMode.effectiveMode;
      const requestedThreeWebGpuSurfaceBufferBridge = normalizedSurfaceDrawDiagnosticMode
        === SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE;
      const requestedNativeWebGpuSurfaceConsumerBridge = normalizedSurfaceDrawDiagnosticMode
        === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE;
      const requestedNativeWebGpuSurfaceConsumer = requestedNativeWebGpuSurfaceConsumerBridge
        ? ensureSphNativeWebGpuSurfaceConsumer({ device: resolvedDeviceResult.device })
        : null;
      const requestedThreeWebGpuSurfaceBufferCapability = requestedThreeWebGpuSurfaceBufferBridge
        || requestedNativeWebGpuSurfaceConsumerBridge
        ? resolveResidentExtensionSurfaceRendererCapability({
          renderer,
          renderBridgeMode: requestedNativeWebGpuSurfaceConsumerBridge
            ? SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
            : SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE,
          readbackMode: RESIDENT_NO_FULL_READBACK_MODE,
          device: resolvedDeviceResult.device,
          nativeWebGpuSurfaceConsumer: requestedNativeWebGpuSurfaceConsumer
        })
        : null;
      if (requestedThreeWebGpuSurfaceBufferCapability) {
        scene.userData.sphResidentExtensionSurfaceRendererCapability = requestedThreeWebGpuSurfaceBufferCapability;
      }
      const threeWebGpuSurfaceBufferRetainResidentHandoff = Boolean(
        (requestedThreeWebGpuSurfaceBufferBridge || requestedNativeWebGpuSurfaceConsumerBridge)
        && !requestedThreeWebGpuSurfaceBufferCapability?.visibleNoReadbackSupported
      );
      const requestedSurfaceDrawDiagnosticMode = normalizedSurfaceDrawDiagnosticMode;
      const surfaceDrawDiagnosticFallbackReason = surfaceDrawDiagnosticPresentationMode.fallbackReason
        || (threeWebGpuSurfaceBufferRetainResidentHandoff && !requestedNativeWebGpuSurfaceConsumerBridge
          ? `three-webgpu-surface-buffers-retained-resident-handoff: ${requestedThreeWebGpuSurfaceBufferCapability?.reason ?? 'same-device GPUBuffer geometry unavailable'}`
          : null);
      let renderFieldSurfaceSummaryModeCoercionReason = null;
      if (
        (threeWebGpuSurfaceBufferRetainResidentHandoff || requestedNativeWebGpuSurfaceConsumerBridge)
        && requestedRenderFieldSurfaceSummaryMode === 'auto'
      ) {
        requestedRenderFieldSurfaceSummaryMode = 'skip';
        renderFieldSurfaceSummaryModeCoercionReason = requestedNativeWebGpuSurfaceConsumerBridge
          ? 'native-webgpu-surface-consumer request retains render-field buffers without compact summary readback'
          : 'three-webgpu-surface-buffers request is blocked from visible presentation; retaining render-field buffers without compact summary readback';
      }
      const shouldUseWebGpuRenderRowOverlayBridge = isWebGpuResidentRenderRowBridgeMode(
        requestedSurfaceDrawDiagnosticMode
      );
      const shouldUseThreeRenderRowPointsBridge = requestedSurfaceDrawDiagnosticMode === SPH_THREE_RENDER_ROW_POINTS_BRIDGE_MODE
        || requestedSurfaceDrawDiagnosticMode === 'three-points'
        || requestedSurfaceDrawDiagnosticMode === SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE
        || requestedSurfaceDrawDiagnosticMode === 'three-spheres'
        || requestedSurfaceDrawDiagnosticMode === 'three';
      const shouldUseResidentRenderRowBridge = shouldUseThreeRenderRowPointsBridge
        || shouldUseWebGpuRenderRowOverlayBridge;
      const shouldUseThreeCompactSurfaceDrawBridge =
        requestedSurfaceDrawDiagnosticMode === SPH_THREE_COMPACT_VERTEX_BRIDGE_MODE;
      const shouldUseThreeWebGpuSurfaceBufferBridge =
        requestedSurfaceDrawDiagnosticMode === SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE
        && !threeWebGpuSurfaceBufferRetainResidentHandoff;
      const shouldUseNativeWebGpuSurfaceConsumerBridge =
        requestedSurfaceDrawDiagnosticMode === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE;
      const nativeSurfaceExtractionDeferralPolicy =
        resolveSphNativeSurfaceExtractionDeferralPolicy({
          nativeSurfaceConsumerRequested: shouldUseNativeWebGpuSurfaceConsumerBridge,
          nativeSurfaceExtractionAllowed,
          previousNativeSurfaceVisible: committedNativeSurfacePresentationAvailable
        });
      const shouldUseThreeWebGpuSurfaceBufferHandoffBridge = Boolean(
        threeWebGpuSurfaceBufferRetainResidentHandoff
        && !shouldUseNativeWebGpuSurfaceConsumerBridge
      );
      const shouldUseExplicitResidentSurfaceBufferHandoffBridge =
        requestedSurfaceDrawDiagnosticMode === SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE;
      const requestedRenderRowsReadbackModeFromCaller = renderRowsReadbackMode === RESIDENT_FULL_READBACK_MODE
        || renderRowsReadbackMode === RESIDENT_NO_FULL_READBACK_MODE
        ? renderRowsReadbackMode
        : SPH_PHASE_RESIDENT_READBACK_MODE_DEFAULT;
      const requestedThreeRenderRowBridgeMode = (
        requestedSurfaceDrawDiagnosticMode === SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE
        || requestedSurfaceDrawDiagnosticMode === 'three-spheres'
      )
        ? SPH_THREE_RENDER_ROW_SPHERES_BRIDGE_MODE
        : SPH_THREE_RENDER_ROW_POINTS_BRIDGE_MODE;
      const previousThreeRenderRowBridgeVisible = Boolean(
        previousResidentRenderBridge
        && previousResidentRenderBridge.rendererBridge === requestedThreeRenderRowBridgeMode
        && hasVisibleResidentSurfaceDrawBridge(previousResidentRenderBridge)
      );
      const useWorkerOwnedResidentRenderProducer =
        scene.userData.sphPeerComputeRenderOwnershipPolicy?.effectiveMode
        === ULG_PEERCOMPUTE_RENDER_OWNERSHIP_MODES.WORKER_OWNED_RESIDENT_RENDER_PRODUCER
        && !mainThreadSurfaceDrawDisplayOwnershipRequested;
      // Callers that explicitly pin no-full rows (diagnostic refreshes)
      // cannot receive fresh rows anyway; for them the stale producer frame
      // is the accepted presentation and the fallback must not force a
      // full readback into a pinned-no-full refresh.
      const callerPinnedNoFullRenderRows =
        renderRowsReadbackMode === RESIDENT_NO_FULL_READBACK_MODE;
      const useWorkerOwnedResidentParticleStateProducer = Boolean(
        useWorkerOwnedResidentRenderProducer
        && nextSphParticleState?.state instanceof Float32Array
        && nextSphParticleState?.thermo instanceof Float32Array
        && Math.max(0, Math.floor(Number(nextSphParticleState?.particleCount) || 0)) > 0
        // Under GPU-resident continuation the CPU arrays are stale (they
        // stay at the packed t=0 state), so the producer's content-hash
        // cache would render the initial positions forever while sim time
        // advances. Fall through to the compact render-row transfer, which
        // reads back fresh GPU rows at the visual cadence.
        && (nextSphParticleState?.cpuStateStale !== true || callerPinnedNoFullRenderRows)
      );
      const renderRowReadbackPlan = resolveResidentRenderRowBridgeReadbackPlan({
        requestedRenderRowsReadbackMode: requestedRenderRowsReadbackModeFromCaller,
        useThreeRenderRowBridge: shouldUseThreeRenderRowPointsBridge,
        useWebGpuRenderRowOverlayBridge: shouldUseWebGpuRenderRowOverlayBridge,
        // When a main-thread presenter (native WebGPU surface consumer or an
        // explicit main-thread bridge) owns the display, the worker canvas is
        // suppressed for this refresh — planning a worker render-row transfer
        // would coerce a full physics readback purely to feed a draw that is
        // then discarded.
        useWorkerOffscreenPresentation:
          configuredWorkerOffscreenPresentation
          && !mainThreadSurfaceDrawDisplayOwnershipRequested,
        usePresentationWorkerRetainedOutputPresentationOnly:
          scene.userData.sphPeerComputeRenderOwnershipPolicy
            ?.presentationWorkerRetainedOutputPresentationOnlyReady === true
          && !mainThreadSurfaceDrawDisplayOwnershipRequested,
        workerOffscreenRetainedStageOutputAvailable: Boolean(
          workerOffscreenRetainedStageOutputAvailableForParticleState(nextSphParticleState)
        ),
        useWorkerOwnedResidentRenderProducer,
        useWorkerOwnedResidentParticleStateProducer,
        previousThreeRenderRowBridgeVisible
      });
      const {
        requestedRenderRowsReadbackMode,
        renderRowsReadbackModeCoercionReason,
        retainPreviousThreeRenderRowBridgeNoFull
      } = renderRowReadbackPlan;
      const skipRenderRowsExtractionForWorkerOwnedParticleStatePresentation = Boolean(
        renderRowReadbackPlan.workerOwnedResidentParticleStateProducerPresentationOnly
      );
      const requestedSurfaceDrawDiagnosticMaxFieldCells = Math.max(
        1,
        Math.round(Number(surfaceDrawDiagnosticMaxFieldCells) || SPH_SURFACE_DRAW_DIAGNOSTIC_MAX_FIELD_CELLS_DEFAULT)
      );
      const requestedSurfaceDrawDiagnosticMaxResolution = Math.max(
        2,
        Math.round(Number(surfaceDrawDiagnosticMaxResolution) || SPH_SURFACE_DRAW_DIAGNOSTIC_MAX_RESOLUTION_DEFAULT)
      );
      const activeDeviceStorageLimit = Number(
        device?.limits?.maxStorageBufferBindingSize
        ?? deviceResult?.device?.limits?.maxStorageBufferBindingSize
      );
      const activeCapabilities = globalThis.__ulgPeerComputeCapabilities || null;
      const capabilityMcBudget = Number(
        nativeMarchingCubesVertexRowsByteBudget
        ?? activeCapabilities?.recommendedMarchingCubesVertexBudgetBytes
      );
      const capabilityTotalFieldCells = Number(
        nativeRenderFieldMaxTotalCells
        ?? activeCapabilities?.recommendedRenderFieldMaxTotalCells
      );
      const isSingleDeviceMobileProfile = Boolean(
        activeCapabilities?.singleDeviceMobileMode
        || activeCapabilities?.compactMobileGpuMode
        || activeCapabilities?.isMobile
      );
      const rawRequestedNativeMcBudget = Math.max(
        SPH_GPU_RENDER_SURFACE_VERTEX_FLOATS * Float32Array.BYTES_PER_ELEMENT,
        Math.round(
          Number(nativeMarchingCubesMaxVertexRowsBufferByteLength)
          || SPH_NATIVE_MARCHING_CUBES_VERTEX_ROWS_BYTE_BUDGET_DEFAULT
        )
      );
      // Apply capability/launch-param MC clamping strictly on mobile single-device
      // profiles or explicit launch-param overrides so desktop workstations/laptops
      // keep the full 256 MB default budget and honor explicit caller overrides.
      const explicitLaunchMcBudget = Number(nativeMarchingCubesVertexRowsByteBudget);
      const capabilityClampedMcBudget =
        Number.isFinite(explicitLaunchMcBudget) && explicitLaunchMcBudget > 0
          ? Math.min(rawRequestedNativeMcBudget, Math.floor(explicitLaunchMcBudget))
          : (isSingleDeviceMobileProfile && Number.isFinite(capabilityMcBudget) && capabilityMcBudget > 0
              ? Math.min(rawRequestedNativeMcBudget, Math.floor(capabilityMcBudget))
              : rawRequestedNativeMcBudget);
      const mobileConservativeCap =
        Number.isFinite(activeDeviceStorageLimit) && activeDeviceStorageLimit > 0
          ? (isSingleDeviceMobileProfile
              ? Math.min(32 * 1024 * 1024, Math.floor(activeDeviceStorageLimit * 0.35))
              : (activeDeviceStorageLimit <= 134_217_728
                  ? Math.floor(activeDeviceStorageLimit * 0.5)
                  : activeDeviceStorageLimit))
          : (isSingleDeviceMobileProfile ? 32 * 1024 * 1024 : null);
      const requestedNativeMarchingCubesMaxVertexRowsBufferByteLength =
        Number.isFinite(mobileConservativeCap) && mobileConservativeCap > 0
          ? Math.min(capabilityClampedMcBudget, Math.floor(mobileConservativeCap))
          : capabilityClampedMcBudget;
      const requestedNativeRenderFieldMaxTotalCells =
        Number.isFinite(capabilityTotalFieldCells) && capabilityTotalFieldCells >= 8
          ? Math.floor(capabilityTotalFieldCells)
          : (isSingleDeviceMobileProfile ? 280_000 : undefined);
      const requestedNativeMarchingCubesMaxResolution = Math.max(
        2,
        Math.min(
          RESIDENT_RENDER_FIELD_MAX_RESOLUTION,
          Math.round(Number(nativeMarchingCubesMaxResolution)
            || RESIDENT_RENDER_FIELD_MAX_RESOLUTION)
        )
      );
      markSphResidentRenderProgress('resident-render-rows-started', {
        stage: 'render-rows',
        particleCount: nextSphParticleState.particleCount,
        readbackMode: requestedRenderRowsReadbackMode,
        skipRenderRowsExtractionForWorkerOwnedParticleStatePresentation
      });
      if (skipRenderRowsExtractionForWorkerOwnedParticleStatePresentation) {
        renderRowsExecution = {
          schema: 'peercompute.ulg.sph-gpu-render-rows.v0',
          backend: 'worker-owned-resident-particle-state-producer',
          status: 'render-rows-skipped-worker-owned-particle-state-producer',
          reason: 'worker-owned presentation renders directly from resident SPH particle state and thermo rows',
          particleCount: nextSphParticleState.particleCount,
          rowLayout: [],
          rowStrideFloats: 0,
          renderRowByteLength: 0,
          renderRows: new Float32Array(),
          renderRowsReadback: false,
          renderRowsReadbackByteLength: 0,
          renderRowsBufferRetained: false,
          renderRowsBufferByteLength: 0,
          renderRowsGpuHandoffCopy: false,
          renderRowsHandoffMode: 'worker-owned-resident-particle-state-producer',
          readbackMode: RESIDENT_NO_FULL_READBACK_MODE,
          queueCompletionStatus: 'render-row-extraction-skipped',
          queueCompletionMethod: 'worker-owned-resident-particle-state-producer',
          compactRenderReadback: false,
          normalHotLoopReadbackFree: true,
          workerOwnedResidentParticleStateProducerPresentationOnly: true,
          scientificValidation: false,
          sphValidation: false,
          phaseChangeValidation: false,
          fullPhysicsValidation: false,
          destroyRenderRowsBuffer() {}
        };
        renderRefreshIncrementStage('renderRowsMs', 0);
        markSphResidentRenderProgress(
          'resident-render-rows-skipped-worker-owned-particle-state-producer',
          {
            stage: 'render-rows',
            particleCount: renderRowsExecution.particleCount,
            readbackMode: renderRowsExecution.readbackMode,
            queueCompletionStatus: renderRowsExecution.queueCompletionStatus
          }
        );
      } else {
        renderRowsExecution = await timedExtractRenderRowsForMode(requestedRenderRowsReadbackMode);
        if (!renderRefreshPublicationIsCurrent()) {
          destroyRenderRowsExecutionOnce(renderRowsExecution);
          renderRowsExecution = null;
          throw staleResidentRenderRefreshError();
        }
      }
      applyResidentRenderSourceMetadata(renderRowsExecution, residentRenderSource);
      markSphResidentRenderProgress('resident-render-rows-complete', {
        stage: 'render-rows',
        particleCount: renderRowsExecution.particleCount,
        readbackMode: renderRowsExecution.readbackMode ?? null,
        renderRowsReadback: Boolean(renderRowsExecution.renderRowsReadback),
        queueCompletionStatus: renderRowsExecution.queueCompletionStatus ?? null,
        queueCompletionMethod: renderRowsExecution.queueCompletionMethod ?? null
      });
      const hasRenderRowsReadback = renderRowsExecution.renderRows instanceof Float32Array
        && renderRowsExecution.renderRows.length > 0;
      let decoded = null;
      let particleBatches = [];
      if (hasRenderRowsReadback) {
        decoded = decodeSphRenderRows(renderRowsExecution.renderRows, {
          materialProperties: materialProperties || {},
          reactionTable: sphReactionTable
        });
        particleBatches = shouldUseResidentRenderRowBridge
          ? []
          : createContinuousSurfaceBatches({
            positionsM: decoded.positionsM,
            colorsRgb: decoded.colorsRgb,
            materials: decoded.materials,
            particleRadiiM: decoded.particleRadiiM,
            boxEdgeM,
            boxDimsM: dims,
            smoothingLengthM: nextSphParticleState?.smoothingLengthM ?? null
          });
      } else {
        particleBatches = sphResidentRenderSurfaceState?.particleBatches || [];
      }
      const productEventSurfaceBatches = shouldUseResidentRenderRowBridge
        ? []
        : createProductEventSurfaceBatches({
          baseBatches: particleBatches,
          reactionSummary,
          reactionTable: sphReactionTable,
          materialProperties,
          smoothingLengthM: nextSphParticleState?.smoothingLengthM ?? null
        });
      const residentSurfaceTableReuseCandidate = !shouldUseResidentRenderRowBridge
        && !hasRenderRowsReadback
        && productEventSurfaceBatches.length === 0
        && sphResidentRenderSurfaceState?.surfaceTable?.schema;
      const candidateFieldBatches = shouldUseResidentRenderRowBridge
        ? []
        : (residentSurfaceTableReuseCandidate
          ? sphResidentRenderSurfaceState.fieldBatches
          : createResidentRenderSurfaceBatches({
            particleBatches,
            productEventSurfaceBatches,
            materialProperties,
            reactionTable: sphReactionTable,
            smoothingLengthM: nextSphParticleState?.smoothingLengthM ?? null
          }));
      const renderGasPressureSummary = residentRenderGasPressureSummary({
        baselineSummary: gasPressureSummary,
        residentStep: finalStep,
        fieldBatches: candidateFieldBatches,
        materialProperties
      });
      const fieldBatches = shouldUseResidentRenderRowBridge
        ? []
        : candidateFieldBatches;
      const nextResidentSurfaceBatchSignature = residentSurfaceBatchIdentitySignature(fieldBatches);
      const nextResidentSurfaceBatchOpticalSignature = residentSurfaceBatchOpticalSignature(fieldBatches);
      const canReuseResidentSurfaceTable = Boolean(
        residentSurfaceTableReuseCandidate
        && sphResidentRenderSurfaceState?.signature === nextResidentSurfaceBatchSignature
      );
      const residentSurfaceOpticalValuesChanged = Boolean(
        sphResidentRenderSurfaceState?.opticalSignature
        !== nextResidentSurfaceBatchOpticalSignature
      );
      if (!decoded) {
        decoded = {
          schema: 'peercompute.ulg.sph-gpu-render-rows-decoded.v0',
          status: 'render-rows-decode-skipped-resident-no-full-readback',
          particleCount: nextSphParticleState.particleCount,
          positionsM: new Float32Array(),
          colorsRgb: new Float32Array(),
          materials: fieldBatches.map((batch) => batch.descriptor),
          rows: [],
          emissiveByMaterial: sphResidentRenderSurfaceState?.emissiveByMaterial || {}
        };
      }
      if (
        (!canReuseResidentSurfaceTable || residentSurfaceOpticalValuesChanged)
        && !shouldUseResidentRenderRowBridge
      ) {
        rebuildOpticalStateForSurfaceBatches(fieldBatches, { materialProperties });
      }
      if (!canReuseResidentSurfaceTable && !shouldUseResidentRenderRowBridge) {
        captureResidentRenderSurfaceState({
          particleBatches,
          fieldBatches,
          emissiveByMaterial: decoded.emissiveByMaterial,
          emissiveTemperatureByMaterial: decoded.emissiveTemperatureByMaterial ?? null,
          materialProperties
        });
      } else if (residentSurfaceOpticalValuesChanged && !shouldUseResidentRenderRowBridge) {
        // Keep the existing field geometry/table allocation, whose binding ids
        // are structural, while publishing the new live optical descriptors.
        // The native bridge updates its existing optical buffers in place.
        sphResidentRenderSurfaceState.fieldBatches = fieldBatches;
        sphResidentRenderSurfaceState.opticalSignature = nextResidentSurfaceBatchOpticalSignature;
        const opticalBatchBySurfaceKey = new Map(fieldBatches.map((batch) => [
          batch.surfaceKey,
          batch
        ]));
        const priorSurfaceTable = sphResidentRenderSurfaceState.surfaceTable;
        if (Array.isArray(priorSurfaceTable?.metadata)) {
          sphResidentRenderSurfaceState.surfaceTable = {
            ...priorSurfaceTable,
            metadata: priorSurfaceTable.metadata.map((row) => {
              const batch = opticalBatchBySurfaceKey.get(row.surfaceKey);
              if (!batch) return row;
              return {
                ...row,
                opticalState: batch.descriptor?.opticalState || null,
                opticalStateKey: batch.descriptor?.opticalStateKey || 'default',
                opticalStateId: batch.descriptor?.opticalStateId ?? row.opticalStateId ?? 0
              };
            })
          };
        }
        scene.userData.sphResidentRenderSurfaceState = sphResidentRenderSurfaceState;
      }
      const residentSurfaceTable = shouldUseResidentRenderRowBridge
        ? {
          schema: 'peercompute.ulg.sph-render-surface-table.v0',
          status: shouldUseWebGpuRenderRowOverlayBridge
            ? 'surface-table-skipped-webgpu-render-row-overlay'
            : 'surface-table-skipped-three-render-row-points',
          surfaceCount: 0,
          totalFieldCells: 0,
          maxFieldCellCount: 0,
          metadata: [],
          records: new Float32Array()
        }
        : (canReuseResidentSurfaceTable
          ? sphResidentRenderSurfaceState.surfaceTable
          : sphResidentRenderSurfaceState.surfaceTable);
      let decodedRenderRowsSummary = summarizeDecodedRenderRows(decoded);
      const decodedMaterialKeys = decodedRenderRowsSummary
        ? [...new Set(Object.keys(decodedRenderRowsSummary.materialPhaseCounts || {})
          .map((key) => key.split('|')[0])
          .filter((key) => key && key !== 'unknown'))]
        : [];
      const decodedPhaseKeys = decodedRenderRowsSummary
        ? [...new Set(Object.keys(decodedRenderRowsSummary.materialPhaseCounts || {})
          .map((key) => key.split('|')[1])
          .filter((key) => key && key !== 'unknown'))]
        : [];
      let renderFieldExecution = null;
      let materialInterfaceField = null;
      const discardStaleRenderFieldExecution = (reason) => {
        const staleExecution = renderFieldExecution;
        renderFieldExecution = null;
        staleExecution?.releaseRenderFieldBufferLeases?.({
          status: 'released-after-stale-resident-render-refresh'
        });
        staleExecution?.destroyRenderFieldBuffers?.({
          releaseLeases: true,
          reason
        });
      };
      const discardStaleMaterialInterfaceField = (reason) => {
        const staleField = materialInterfaceField;
        materialInterfaceField = null;
        staleField?.destroyMaterialInterfaceFieldBuffers?.({ reason });
      };
      const rejectStaleRenderFieldContinuation = (reason) => {
        if (renderRefreshPublicationIsCurrent()) return;
        discardStaleMaterialInterfaceField(reason);
        discardStaleRenderFieldExecution(reason);
        throw staleResidentRenderRefreshError();
      };
      let renderFieldCpuParitySummary = null;
      let renderFieldSurfaceSummary = null;
      let renderFieldSurfaceSummarySkipped = null;
      let renderFieldSource = 'resident-gpu-render-field';
      let nextResidentSurfaceDraw = null;
      // Candidate validation is scheduled while building the surface draw,
      // but its pending state also governs the later publication/retirement
      // block. Keep the flag in refresh-wide scope so the placeholder cannot
      // be replaced by the error path before the latest candidate settles.
      let nativeMarchingCubesCandidateValidationPending = false;
      let nativeMarchingCubesCandidateValidationRequest = null;
      const surfaceOverlayPolicy = surfaceDrawOverlayPolicyOverride?.schema
        ? surfaceDrawOverlayPolicyOverride
        : resolveSceneResidentSurfaceDrawOverlayPolicy({ refresh: true });
      let visibleRenderFieldReadbackMode = renderFieldReadbackMode === 'full-parity-readback'
        || renderFieldReadbackMode === 'no-full-readback'
        ? renderFieldReadbackMode
        : residentRenderFieldReadbackModeForSurfaceOverlay(surfaceOverlayPolicy.enabled);
      let renderFieldReadbackModeCoercionReason = null;
      if (
        (threeWebGpuSurfaceBufferRetainResidentHandoff || shouldUseNativeWebGpuSurfaceConsumerBridge)
        && visibleRenderFieldReadbackMode !== RESIDENT_NO_FULL_READBACK_MODE
      ) {
        visibleRenderFieldReadbackMode = RESIDENT_NO_FULL_READBACK_MODE;
        renderFieldReadbackModeCoercionReason = shouldUseNativeWebGpuSurfaceConsumerBridge
          ? 'native-webgpu-surface-consumer requires a retained no-full-readback render-field handoff'
          : 'three-webgpu-surface-buffers request is retained as an engine direct-consumer handoff; render field stays GPU-resident';
      }
      const shouldAutoRetainSurfaceBufferHandoff = Boolean(
        requestedSurfaceDrawDiagnosticMode === 'auto'
        && requestedRenderFieldSurfaceSummaryMode === 'skip'
        && requestedRenderRowsReadbackModeFromCaller === RESIDENT_NO_FULL_READBACK_MODE
        && visibleRenderFieldReadbackMode === RESIDENT_NO_FULL_READBACK_MODE
        && !shouldUseResidentRenderRowBridge
      );
      const shouldRetainRenderFieldBufferHandoff = Boolean(
        (
          shouldUseExplicitResidentSurfaceBufferHandoffBridge
          || shouldAutoRetainSurfaceBufferHandoff
          || shouldUseThreeWebGpuSurfaceBufferHandoffBridge
          || shouldUseNativeWebGpuSurfaceConsumerBridge
        )
        && requestedRenderFieldSurfaceSummaryMode === 'skip'
        && visibleRenderFieldReadbackMode === RESIDENT_NO_FULL_READBACK_MODE
        && !shouldUseResidentRenderRowBridge
      );
      const shouldUseRetainedSurfaceDrawBridge = shouldUseThreeCompactSurfaceDrawBridge
        || shouldUseThreeWebGpuSurfaceBufferBridge
        || (
          shouldUseExplicitResidentSurfaceBufferHandoffBridge
          && !shouldRetainRenderFieldBufferHandoff
        );
      const useDiagnosticSurfaceTable = requestedSurfaceDrawDiagnosticMode === 'metadata'
        || shouldUseRetainedSurfaceDrawBridge
        || surfaceOverlayPolicy.enabled;
      const diagnosticSurfaceTableMaxResolution = useDiagnosticSurfaceTable
        ? diagnosticRenderFieldResolutionForBudget(fieldBatches.length, {
          maxFieldCells: requestedSurfaceDrawDiagnosticMaxFieldCells,
          maxResolution: requestedSurfaceDrawDiagnosticMaxResolution
        })
        : null;
      const useNativeMarchingCubesSurfaceTableBudget = Boolean(
        shouldRetainRenderFieldBufferHandoff
        && shouldUseNativeWebGpuSurfaceConsumerBridge
        && nativeSurfaceExtractionAllowed
        && !useDiagnosticSurfaceTable
        && !shouldUseResidentRenderRowBridge
      );
      const nativeMarchingCubesSurfaceTableMaxResolution = useNativeMarchingCubesSurfaceTableBudget
        ? nativeMarchingCubesRenderFieldResolutionForVertexRowsBudget(fieldBatches.length, {
          maxVertexRowsBufferByteLength: requestedNativeMarchingCubesMaxVertexRowsBufferByteLength,
          maxStorageBufferBindingSize: activeDeviceStorageLimit,
          maxResolution: requestedNativeMarchingCubesMaxResolution,
          maxTotalFieldCells: requestedNativeRenderFieldMaxTotalCells,
          vertexRowsBudgetEnforcedByExtraction: true
        })
        : null;
      const nativeMarchingCubesVertexRowsBudget = useNativeMarchingCubesSurfaceTableBudget
        ? nativeMarchingCubesVertexRowsBudgetPerSurface(fieldBatches.length, {
          maxVertexRowsBufferByteLength: requestedNativeMarchingCubesMaxVertexRowsBufferByteLength,
          maxStorageBufferBindingSize: activeDeviceStorageLimit
        })
        : 0;
      const residentBudgetedSurfaceTable = useNativeMarchingCubesSurfaceTableBudget
        ? createRenderFieldSurfaceTableForBatches(fieldBatches, {
          maxResolution: nativeMarchingCubesSurfaceTableMaxResolution,
          // Use the whole vertex-rows budget: the budgeted resolution is a
          // memory bound, and the CPU-era base resolutions (16-18) are far
          // below what the GPU path renders smoothly.
          minResolution: nativeMarchingCubesSurfaceTableMaxResolution,
          maxTotalFieldCells: requestedNativeRenderFieldMaxTotalCells
        })
        : residentSurfaceTable;
      const nativeMarchingCubesSurfaceTableBudgetStatus = useNativeMarchingCubesSurfaceTableBudget
        ? (nativeMarchingCubesSurfaceTableMaxResolution < RESIDENT_RENDER_FIELD_MAX_RESOLUTION
          ? 'native-marching-cubes-surface-table-resolution-budgeted'
          : 'native-marching-cubes-surface-table-resolution-uncapped')
        : 'native-marching-cubes-surface-table-budget-inactive';
      const nativeMarchingCubesEstimatedMaxVertexRowsBufferByteLength =
        useNativeMarchingCubesSurfaceTableBudget
          ? estimateNativeMarchingCubesVertexRowsByteLengthForResolution(
            nativeMarchingCubesSurfaceTableMaxResolution,
            fieldBatches.length
          )
          : 0;
      const surfaceTable = useDiagnosticSurfaceTable
        ? createRenderFieldSurfaceTableForBatches(fieldBatches, {
          maxResolution: diagnosticSurfaceTableMaxResolution
        })
        : residentBudgetedSurfaceTable;
      markSphResidentRenderProgress('resident-render-surface-table-ready', {
        stage: 'surface-table',
        surfaceCount: surfaceTable.surfaceCount,
        totalFieldCells: surfaceTable.totalFieldCells,
        maxFieldCellCount: surfaceTable.maxFieldCellCount,
        diagnosticMode: requestedSurfaceDrawDiagnosticMode,
        diagnosticMaxFieldCells: requestedSurfaceDrawDiagnosticMaxFieldCells,
        diagnosticMaxResolution: requestedSurfaceDrawDiagnosticMaxResolution,
        diagnosticSurfaceTableMaxResolution,
        nativeMarchingCubesSurfaceTableBudgetStatus,
        nativeMarchingCubesSurfaceTableMaxResolution,
        nativeMarchingCubesMaxVertexRowsBufferByteLength:
          requestedNativeMarchingCubesMaxVertexRowsBufferByteLength,
        nativeMarchingCubesMaxResolution: requestedNativeMarchingCubesMaxResolution,
        nativeMarchingCubesEstimatedMaxVertexRowsBufferByteLength,
        overlayPolicyStatus: surfaceOverlayPolicy.status ?? null
      });
      const shouldBuildRetainedSurfaceDrawDiagnostics = Boolean(
        surfaceOverlayPolicy.enabled
        || requestedSurfaceDrawDiagnosticMode === 'metadata'
        || shouldUseRetainedSurfaceDrawBridge
      );
      await runResidentRenderRowBridgePhaseRecord(residentRenderRowAndStateRunnerCtx, {
        get decoded() { return decoded; },
        set decoded(value) { decoded = value; },
        get decodedRenderRowsSummary() { return decodedRenderRowsSummary; },
        set decodedRenderRowsSummary(value) { decodedRenderRowsSummary = value; },
        get destroyRenderRowsExecutionOnce() { return destroyRenderRowsExecutionOnce; },
        get discardStaleMaterialInterfaceField() { return discardStaleMaterialInterfaceField; },
        get discardStaleRenderFieldExecution() { return discardStaleRenderFieldExecution; },
        get fieldBatches() { return fieldBatches; },
        get materialInterfaceField() { return materialInterfaceField; },
        set materialInterfaceField(value) { materialInterfaceField = value; },
        get materialProperties() { return materialProperties; },
        set materialProperties(value) { materialProperties = value; },
        get nextMlsMpmParticleState() { return nextMlsMpmParticleState; },
        get nextSphParticleState() { return nextSphParticleState; },
        get nextSphUpload() { return nextSphUpload; },
        get particleBatches() { return particleBatches; },
        set particleBatches(value) { particleBatches = value; },
        get productEventBuffer() { return productEventBuffer; },
        get productEventCount() { return productEventCount; },
        get rejectStaleRenderFieldContinuation() { return rejectStaleRenderFieldContinuation; },
        get renderFieldCpuParitySummary() { return renderFieldCpuParitySummary; },
        set renderFieldCpuParitySummary(value) { renderFieldCpuParitySummary = value; },
        get renderFieldExecution() { return renderFieldExecution; },
        set renderFieldExecution(value) { renderFieldExecution = value; },
        get renderFieldSource() { return renderFieldSource; },
        set renderFieldSource(value) { renderFieldSource = value; },
        get renderFieldSurfaceSummary() { return renderFieldSurfaceSummary; },
        set renderFieldSurfaceSummary(value) { renderFieldSurfaceSummary = value; },
        get renderFieldSurfaceSummarySkipped() { return renderFieldSurfaceSummarySkipped; },
        set renderFieldSurfaceSummarySkipped(value) { renderFieldSurfaceSummarySkipped = value; },
        get renderRefreshMarkStage() { return renderRefreshMarkStage; },
        get renderRefreshPublicationIsCurrent() { return renderRefreshPublicationIsCurrent; },
        get renderRowsExecution() { return renderRowsExecution; },
        set renderRowsExecution(value) { renderRowsExecution = value; },
        get requestedRenderFieldSurfaceSummaryMode() { return requestedRenderFieldSurfaceSummaryMode; },
        set requestedRenderFieldSurfaceSummaryMode(value) { requestedRenderFieldSurfaceSummaryMode = value; },
        get requestedSurfaceDrawDiagnosticMode() { return requestedSurfaceDrawDiagnosticMode; },
        get residentProductMass() { return residentProductMass; },
        get residentRenderSource() { return residentRenderSource; },
        get resolvedDeviceResult() { return resolvedDeviceResult; },
        get schroederSpatialSourceFamily() { return schroederSpatialSourceFamily; },
        get shouldRetainRenderFieldBufferHandoff() { return shouldRetainRenderFieldBufferHandoff; },
        get shouldUseNativeWebGpuSurfaceConsumerBridge() { return shouldUseNativeWebGpuSurfaceConsumerBridge; },
        get shouldUseResidentRenderRowBridge() { return shouldUseResidentRenderRowBridge; },
        get shouldUseWebGpuRenderRowOverlayBridge() { return shouldUseWebGpuRenderRowOverlayBridge; },
        get staleResidentRenderRefreshError() { return staleResidentRenderRefreshError; },
        get surfaceTable() { return surfaceTable; },
        get timedExtractRenderRowsForMode() { return timedExtractRenderRowsForMode; },
        get visibleRenderFieldReadbackMode() { return visibleRenderFieldReadbackMode; },
        set visibleRenderFieldReadbackMode(value) { visibleRenderFieldReadbackMode = value; }
      });
      const surfaceDrawBuildStartedAtMs = nowMs();
      await runResidentGpuRenderFieldPhaseRecord(residentRenderFieldRunnerCtx, {
        get admittedWorkerLaneNativeSurfaceSource() { return admittedWorkerLaneNativeSurfaceSource; },
        get committedNativeSurfacePresentationAvailable() { return committedNativeSurfacePresentationAvailable; },
        get decoded() { return decoded; },
        set decoded(value) { decoded = value; },
        get decodedRenderRowsSummary() { return decodedRenderRowsSummary; },
        set decodedRenderRowsSummary(value) { decodedRenderRowsSummary = value; },
        get diagnosticSurfaceTableMaxResolution() { return diagnosticSurfaceTableMaxResolution; },
        get explicitMainThreadSurfaceDrawBridgeRequested() { return explicitMainThreadSurfaceDrawBridgeRequested; },
        get finalStep() { return finalStep; },
        get hasRenderRowsReadback() { return hasRenderRowsReadback; },
        get materialProperties() { return materialProperties; },
        set materialProperties(value) { materialProperties = value; },
        get nativeMarchingCubesCandidateValidationPending() { return nativeMarchingCubesCandidateValidationPending; },
        set nativeMarchingCubesCandidateValidationPending(value) { nativeMarchingCubesCandidateValidationPending = value; },
        get nativeMarchingCubesCandidateValidationRequest() { return nativeMarchingCubesCandidateValidationRequest; },
        set nativeMarchingCubesCandidateValidationRequest(value) { nativeMarchingCubesCandidateValidationRequest = value; },
        get nativeMarchingCubesVertexRowsBudget() { return nativeMarchingCubesVertexRowsBudget; },
        get nativeSurfaceExtractionAllowed() { return nativeSurfaceExtractionAllowed; },
        get nativeSurfaceExtractionDeferralPolicy() { return nativeSurfaceExtractionDeferralPolicy; },
        get nextMlsMpmParticleState() { return nextMlsMpmParticleState; },
        get nextMlsMpmUpload() { return nextMlsMpmUpload; },
        get nextResidentSurfaceDraw() { return nextResidentSurfaceDraw; },
        set nextResidentSurfaceDraw(value) { nextResidentSurfaceDraw = value; },
        get nextSphParticleState() { return nextSphParticleState; },
        get nextSphUpload() { return nextSphUpload; },
        get previousResidentRenderBridge() { return previousResidentRenderBridge; },
        get previousResidentSurfaceDraw() { return previousResidentSurfaceDraw; },
        get rawSurfaceDrawDiagnosticMode() { return rawSurfaceDrawDiagnosticMode; },
        get renderFieldExecution() { return renderFieldExecution; },
        set renderFieldExecution(value) { renderFieldExecution = value; },
        get renderFieldSource() { return renderFieldSource; },
        set renderFieldSource(value) { renderFieldSource = value; },
        get renderFieldSurfaceSummary() { return renderFieldSurfaceSummary; },
        set renderFieldSurfaceSummary(value) { renderFieldSurfaceSummary = value; },
        get renderFieldSurfaceSummarySkipped() { return renderFieldSurfaceSummarySkipped; },
        set renderFieldSurfaceSummarySkipped(value) { renderFieldSurfaceSummarySkipped = value; },
        get renderRefreshPublicationIsCurrent() { return renderRefreshPublicationIsCurrent; },
        get renderRowReadbackPlan() { return renderRowReadbackPlan; },
        get renderRowsBufferTransferredToBridge() { return renderRowsBufferTransferredToBridge; },
        set renderRowsBufferTransferredToBridge(value) { renderRowsBufferTransferredToBridge = value; },
        get renderRowsExecution() { return renderRowsExecution; },
        set renderRowsExecution(value) { renderRowsExecution = value; },
        get renderRowsReadbackModeCoercionReason() { return renderRowsReadbackModeCoercionReason; },
        get requestedRenderRowsReadbackMode() { return requestedRenderRowsReadbackMode; },
        get requestedRenderRowsReadbackModeFromCaller() { return requestedRenderRowsReadbackModeFromCaller; },
        get requestedSurfaceDrawDiagnosticMaxFieldCells() { return requestedSurfaceDrawDiagnosticMaxFieldCells; },
        get requestedSurfaceDrawDiagnosticMaxResolution() { return requestedSurfaceDrawDiagnosticMaxResolution; },
        get requestedSurfaceDrawDiagnosticMode() { return requestedSurfaceDrawDiagnosticMode; },
        get requestedThreeWebGpuSurfaceBufferCapability() { return requestedThreeWebGpuSurfaceBufferCapability; },
        get residentRenderSource() { return residentRenderSource; },
        get residentSteps() { return residentSteps; },
        set residentSteps(value) { residentSteps = value; },
        get resolvedDeviceResult() { return resolvedDeviceResult; },
        get retainPreviousThreeRenderRowBridgeNoFull() { return retainPreviousThreeRenderRowBridgeNoFull; },
        get shouldAutoRetainSurfaceBufferHandoff() { return shouldAutoRetainSurfaceBufferHandoff; },
        get shouldBuildRetainedSurfaceDrawDiagnostics() { return shouldBuildRetainedSurfaceDrawDiagnostics; },
        get shouldRetainRenderFieldBufferHandoff() { return shouldRetainRenderFieldBufferHandoff; },
        get shouldUseExplicitResidentSurfaceBufferHandoffBridge() { return shouldUseExplicitResidentSurfaceBufferHandoffBridge; },
        get shouldUseNativeWebGpuSurfaceConsumerBridge() { return shouldUseNativeWebGpuSurfaceConsumerBridge; },
        get shouldUseResidentRenderRowBridge() { return shouldUseResidentRenderRowBridge; },
        get shouldUseRetainedSurfaceDrawBridge() { return shouldUseRetainedSurfaceDrawBridge; },
        get shouldUseThreeCompactSurfaceDrawBridge() { return shouldUseThreeCompactSurfaceDrawBridge; },
        get shouldUseThreeRenderRowPointsBridge() { return shouldUseThreeRenderRowPointsBridge; },
        get shouldUseThreeWebGpuSurfaceBufferBridge() { return shouldUseThreeWebGpuSurfaceBufferBridge; },
        get shouldUseThreeWebGpuSurfaceBufferHandoffBridge() { return shouldUseThreeWebGpuSurfaceBufferHandoffBridge; },
        get shouldUseWebGpuRenderRowOverlayBridge() { return shouldUseWebGpuRenderRowOverlayBridge; },
        get staleResidentRenderRefreshError() { return staleResidentRenderRefreshError; },
        get surfaceOverlayPolicy() { return surfaceOverlayPolicy; },
        get surfaceTable() { return surfaceTable; },
        get throwIfResidentRenderRefreshStale() { return throwIfResidentRenderRefreshStale; },
        get webGpuRenderRowOverlayRequestedButDisabled() { return webGpuRenderRowOverlayRequestedButDisabled; }
      });
      renderRefreshMarkStage('surfaceDrawMs', surfaceDrawBuildStartedAtMs);
      applyResidentRenderSourceMetadata(renderFieldExecution, residentRenderSource);
      let retainingPreviousResidentSurfaceDraw = Boolean(
        nextResidentSurfaceDraw?.renderRowsReadbackRetainedPreviousBridge
      );
      const nativeCandidatePublishedDuringRefresh = Boolean(
        nativeMarchingCubesCandidateValidationPending
        && nativeMarchingCubesCandidateValidationRequest?.scheduledItem
          ?.publicationReceipt?.schema
          === 'peercompute.ulg.sph-native-surface-candidate-publication-receipt.v0'
        && nativeMarchingCubesCandidateValidationRequest.scheduledItem
          .publicationReceipt.requestToken
          === nativeMarchingCubesCandidateValidationRequest.token
        && nativeMarchingCubesCandidateValidationRequest.scheduledItem
          .publicationReceipt.lifecycleGeneration
          === nativeMarchingCubesCandidateValidationRequest.lifecycleGeneration
        && nativeMarchingCubesCandidateValidationRequest.scheduledItem
          .publicationReceipt.candidateGeneration
          === nativeMarchingCubesCandidateValidationRequest.candidateGeneration
        && nativeMarchingCubesCandidateValidationRequest.scheduledItem
          .publicationReceipt.sceneLifecycleGeneration
          === sphNativeSurfaceSceneLifecycleGeneration
        && nativeMarchingCubesCandidateValidationRequest.scheduledItem
          .publicationReceipt.sourceResidentExecutionGeneration
          === residentRenderSource.residentExecutionGeneration
        && nativeMarchingCubesCandidateValidationRequest.scheduledItem
          .publicationReceipt.sourceResidentStepsSignature
          === residentRenderSource.residentStepsSignature
        && nativeMarchingCubesCandidateValidationRequest.scheduledItem
          .publicationReceipt.sourceResidentStepSignature
          === residentRenderSource.residentStepSignature
        && nativeMarchingCubesCandidateValidationRequest.scheduledItem
          .publicationReceipt.residentDraw === sphResidentSurfaceDraw
        && nativeMarchingCubesCandidateValidationRequest.scheduledItem
          .publicationReceipt.renderBridge === sphResidentSurfaceDrawRenderBridge
      );
      if (nativeCandidatePublishedDuringRefresh) {
        // Candidate publication can finish while this refresh is completing
        // its diagnostic/optical tail. Its receipt is an exact CAS key; retain
        // that committed source instead of writing this refresh's stale
        // pending placeholder back over it.
        nextResidentSurfaceDraw = sphResidentSurfaceDraw;
        retainingPreviousResidentSurfaceDraw = false;
      }
      const nativeSurfaceDeferredFieldHandoffPolicy =
        resolveSphNativeSurfaceExtractionDeferralPolicy({
          nativeSurfaceConsumerRequested: shouldUseNativeWebGpuSurfaceConsumerBridge,
          nativeSurfaceExtractionAllowed,
          previousNativeSurfaceVisible: committedNativeSurfacePresentationAvailable,
          deferredRenderFieldHandoff: Boolean(
            nextResidentSurfaceDraw?.status === 'resident-render-field-buffers-retained'
            && nextResidentSurfaceDraw?.visibleRendererBridge
              === SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
            && nextResidentSurfaceDraw?.nativeMarchingCubesExtractionStatus
              === 'native-marching-cubes-render-field-extraction-skipped'
          )
        });
      if (
        shouldUseNativeWebGpuSurfaceConsumerBridge
        && (
          nextResidentSurfaceDraw?.status === 'resident-surface-draw-unavailable'
          || nativeSurfaceDeferredFieldHandoffPolicy.retainPreviousNativeSurface
        )
        && committedNativeSurfacePresentationAvailable
      ) {
        const deferredRenderFieldHandoff =
          nativeSurfaceDeferredFieldHandoffPolicy.retainPreviousNativeSurface;
        const replacementReason = deferredRenderFieldHandoff
          ? nativeSurfaceDeferredFieldHandoffPolicy.reason
          : nextResidentSurfaceDraw.reason
          || renderFieldExecution?.reason
          || 'native WebGPU refresh produced no replacement surface geometry';
        if (deferredRenderFieldHandoff) {
          renderFieldExecution?.releaseRenderFieldBufferLeases?.({
            status: 'released-after-deferred-native-render-field-handoff'
          });
          renderFieldExecution?.destroyRenderFieldBuffers?.({
            releaseLeases: true,
            reason: 'deferred-native-render-field-handoff-retained-previous-presentation'
          });
          markSphResidentRenderProgress(
            'native-surface-deferred-render-field-handoff-retained-previous',
            {
              stage: 'native-marching-cubes',
              policyStatus: nativeSurfaceDeferredFieldHandoffPolicy.status,
              reason: replacementReason
            }
          );
        }
        nextResidentSurfaceDraw = previousResidentSurfaceDraw;
        nextResidentSurfaceDraw.temporalSwapPolicy = SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY;
        nextResidentSurfaceDraw.retainedPreviousOverlay = true;
        nextResidentSurfaceDraw.retentionReason = replacementReason;
        nextResidentSurfaceDraw.renderBridgeRetainedPreviousOverlay = true;
        nextResidentSurfaceDraw.nativeMarchingCubesExtractionDeferralPolicy =
          nativeSurfaceDeferredFieldHandoffPolicy;
        nextResidentSurfaceDraw.nativeMarchingCubesExtractionDeferredForPresentation =
          deferredRenderFieldHandoff;
        nextResidentSurfaceDraw.renderBridgeLastRenderStatus =
          previousResidentRenderBridge.lastRenderStatus || 'native-webgpu-surface-consumer-retained';
        previousResidentRenderBridge.temporalSwapPolicy = SPH_RESIDENT_SURFACE_DRAW_TEMPORAL_SWAP_POLICY;
        previousResidentRenderBridge.retainedPreviousOverlay = true;
        previousResidentRenderBridge.retentionReason = replacementReason;
        previousResidentRenderBridge.nativeMarchingCubesExtractionDeferralPolicy =
          nativeSurfaceDeferredFieldHandoffPolicy;
        previousResidentRenderBridge.nativeMarchingCubesExtractionDeferredForPresentation =
          deferredRenderFieldHandoff;
        scene.userData.sphResidentSurfaceDrawRenderBridge = previousResidentRenderBridge;
        retainingPreviousResidentSurfaceDraw = true;
      }
      if (
        nextResidentSurfaceDraw?.visibleRendererBridge === 'webgpu-storage-indirect-overlay'
        || nextResidentSurfaceDraw?.visibleRendererBridge === 'three-compact-surface-geometry'
        || nextResidentSurfaceDraw?.visibleRendererBridge === SPH_THREE_WEBGPU_SURFACE_BUFFER_BRIDGE_MODE
        || nextResidentSurfaceDraw?.visibleRendererBridge === SPH_NATIVE_WEBGPU_SURFACE_CONSUMER_BRIDGE_MODE
        || nextResidentSurfaceDraw?.visibleRendererBridge === SPH_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
        || nextResidentSurfaceDraw?.visibleRendererBridge === SPH_EXTENSION_RESIDENT_SURFACE_BUFFER_HANDOFF_MODE
        || nextResidentSurfaceDraw?.visibleRendererBridge === 'three-render-row-points'
        || nextResidentSurfaceDraw?.visibleRendererBridge === 'three-render-row-spheres'
        || nextResidentSurfaceDraw?.visibleRendererBridge === SPH_WEBGPU_RENDER_ROW_POINTS_BRIDGE_MODE
        || nextResidentSurfaceDraw?.visibleRendererBridge === SPH_WEBGPU_RENDER_ROW_SPHERES_BRIDGE_MODE
        || nativeMarchingCubesCandidateValidationPending
      ) {
        if (retainingPreviousResidentSurfaceDraw) {
          const surfaceRetentionReason = nextResidentSurfaceDraw.retentionReason
            || 'previous surface draw retained during current resident render refresh';
          nextResidentSurfaceDraw.residentRenderSourceStaleAfterPublish = true;
          nextResidentSurfaceDraw.residentRenderSourceStaleReason = surfaceRetentionReason;
          nextResidentSurfaceDraw.residentRenderSourceStaleAgainst = residentRenderSource;
          nextResidentSurfaceDraw.sourceResidentRenderSourceStatus = 'resident-render-source-stale-or-unknown';
          nextResidentSurfaceDraw.sourceResidentCurrentExecutionGeneration =
            residentRenderSource.currentResidentExecutionGeneration;
          nextResidentSurfaceDraw.sourceResidentExecutionGenerationMatchesCurrent = false;
          nextResidentSurfaceDraw.sourceResidentRetainedPrevious = true;
          nextResidentSurfaceDraw.sourceResidentRetentionReason = surfaceRetentionReason;
          if (previousResidentRenderBridge) {
            const bridgeRetentionReason = previousResidentRenderBridge.retentionReason
              || 'previous render bridge retained during current resident render refresh';
            previousResidentRenderBridge.residentRenderSourceStaleAfterPublish = true;
            previousResidentRenderBridge.residentRenderSourceStaleReason = bridgeRetentionReason;
            previousResidentRenderBridge.residentRenderSourceStaleAgainst = residentRenderSource;
            previousResidentRenderBridge.sourceResidentRenderSourceStatus = 'resident-render-source-stale-or-unknown';
            previousResidentRenderBridge.sourceResidentCurrentExecutionGeneration =
              residentRenderSource.currentResidentExecutionGeneration;
            previousResidentRenderBridge.sourceResidentExecutionGenerationMatchesCurrent = false;
            previousResidentRenderBridge.sourceResidentRetainedPrevious = true;
            previousResidentRenderBridge.sourceResidentRetentionReason = bridgeRetentionReason;
            nextResidentSurfaceDraw.renderBridgeSourceResidentExecutionGeneration =
              previousResidentRenderBridge.sourceResidentExecutionGeneration ?? null;
            nextResidentSurfaceDraw.renderBridgeSourceResidentExecutionGenerationMatchesCurrent =
              previousResidentRenderBridge.sourceResidentExecutionGenerationMatchesCurrent ?? null;
            nextResidentSurfaceDraw.renderBridgeSourceResidentNextStep =
              previousResidentRenderBridge.sourceResidentNextStep ?? null;
            nextResidentSurfaceDraw.renderBridgeSourceResidentNextTimeS =
              previousResidentRenderBridge.sourceResidentNextTimeS ?? null;
            nextResidentSurfaceDraw.renderBridgeSourceResidentRetainedPrevious =
              Boolean(previousResidentRenderBridge.sourceResidentRetainedPrevious);
            nextResidentSurfaceDraw.renderBridgeSourceResidentRetentionReason =
              previousResidentRenderBridge.sourceResidentRetentionReason ?? null;
          }
        } else {
          applyResidentRenderSourceMetadata(nextResidentSurfaceDraw, residentRenderSource);
          applyResidentRenderSourceMetadata(sphResidentSurfaceDrawRenderBridge, residentRenderSource);
          nextResidentSurfaceDraw.renderBridgeSourceResidentExecutionGeneration =
            sphResidentSurfaceDrawRenderBridge?.sourceResidentExecutionGeneration ?? null;
          nextResidentSurfaceDraw.renderBridgeSourceResidentExecutionGenerationMatchesCurrent =
            sphResidentSurfaceDrawRenderBridge?.sourceResidentExecutionGenerationMatchesCurrent ?? null;
          nextResidentSurfaceDraw.renderBridgeSourceResidentNextStep =
            sphResidentSurfaceDrawRenderBridge?.sourceResidentNextStep ?? null;
          nextResidentSurfaceDraw.renderBridgeSourceResidentNextTimeS =
            sphResidentSurfaceDrawRenderBridge?.sourceResidentNextTimeS ?? null;
          nextResidentSurfaceDraw.renderBridgeSourceResidentRetainedPrevious =
            Boolean(sphResidentSurfaceDrawRenderBridge?.sourceResidentRetainedPrevious);
          nextResidentSurfaceDraw.renderBridgeSourceResidentRetentionReason =
            sphResidentSurfaceDrawRenderBridge?.sourceResidentRetentionReason ?? null;
        }
        sphResidentSurfaceDraw = nextResidentSurfaceDraw;
        scene.userData.sphResidentSurfaceDraw = sphResidentSurfaceDraw;
        if (
          !retainingPreviousResidentSurfaceDraw
          && !nativeMarchingCubesCandidateValidationPending
        ) {
          releasePreviousSphResidentSurfaceDrawResources(previousResidentSurfaceDraw, previousResidentRenderBridge);
        }
      } else {
        clearSphResidentSurfaceDrawArtifacts();
        applyResidentRenderSourceMetadata(nextResidentSurfaceDraw, residentRenderSource);
        sphResidentSurfaceDraw = nextResidentSurfaceDraw;
        scene.userData.sphResidentSurfaceDraw = sphResidentSurfaceDraw;
      }
      markSphResidentRenderProgress('resident-render-optical-lookup-started', {
        stage: 'optical-lookup',
        source: 'resident-render-refresh'
      });
      const opticalLookupStartedAtMs = nowMs();
      const skipOpticalLookupForWorkerPresentation = Boolean(
        sphResidentSurfaceDraw
          ?.workerOwnedResidentParticleStateProducerPresentationOnly
      );
      const opticalDrawTargetSignature =
        currentOpticalGpuDrawTargetSignature();
      const opticalLookupHasNoDrawTargets =
        opticalDrawTargetSignature === 'no-optical-gpu-draw-targets';
      const cachedOpticalExecution = opticalGpuLookup.execution;
      const opticalLookupCacheHit = Boolean(
        cachedOpticalExecution?.signature === opticalGpuLookup.signature
        && !(
          cachedOpticalExecution.opticalLookupSkippedNoDrawTargets
          && !opticalLookupHasNoDrawTargets
        )
        && !(
          cachedOpticalExecution.opticalLookupSkippedWorkerOwnedPresentation
          && !skipOpticalLookupForWorkerPresentation
        )
      );
      if (!opticalLookupCacheHit) {
        await refreshOpticalGpuLookup({
          // The resident no-readback route already owns a CPU optical-table
          // reference for material uniforms. Running the parity-only GPU lookup
          // here would immediately map its result back to the host, so reserve
          // that diagnostic route for explicitly CPU-visible render refreshes.
          preferWebGpu: Boolean(
            preferWebGpu
            && visibleRenderFieldReadbackMode !== RESIDENT_NO_FULL_READBACK_MODE
          ),
          skipWhenNoDrawTargets: skipOpticalLookupForWorkerPresentation,
          skipForWorkerOwnedParticleStatePresentation:
            skipOpticalLookupForWorkerPresentation,
          navigatorRef: overrideNavigatorRef,
          device,
          deviceResult: resolvedDeviceResult,
          publicationGuard: renderRefreshPublicationIsCurrent
        });
      }
      throwIfResidentRenderRefreshStale();
      renderRefreshMarkStage('opticalLookupMs', opticalLookupStartedAtMs);
      markSphResidentRenderProgress('resident-render-optical-lookup-complete', {
        stage: 'optical-lookup',
        source: 'resident-render-refresh'
      });
      const materialInterfaceReadyForPressure = Boolean(
        materialInterfaceField?.schema
          === 'peercompute.ulg.sph-material-interface-field.v0'
        && (materialInterfaceField.readySurfaceCount || 0) > 0
        && (materialInterfaceField.totalSurfaceAreaM2 || 0) > 0
      );
      const shouldSkipPressureInterfaceRefresh = Boolean(
        skipPressureInterfaceRefresh
        || (
          (configuredWorkerOffscreenPresentation || useWorkerOwnedResidentRenderProducer)
          && diagnosticGasProducerRefresh !== true
        )
        || (
          surfaceOverlayPolicy.enabled
          && visibleRenderFieldReadbackMode === RESIDENT_NO_FULL_READBACK_MODE
        )
        || (
          visibleRenderFieldReadbackMode === RESIDENT_NO_FULL_READBACK_MODE
          && !materialInterfaceReadyForPressure
        )
      );
      markSphResidentRenderProgress('resident-render-pressure-interface-started', {
        stage: 'pressure-interface',
        source: 'resident-render-refresh',
        skipped: shouldSkipPressureInterfaceRefresh
      });
      const pressureInterfaceStartedAtMs = nowMs();
      const pressureInterfaceState = shouldSkipPressureInterfaceRefresh
        ? {
          schema: 'peercompute.ulg.sph-pressure-interface-state.v0',
          status: 'pressure-interface-refresh-skipped',
          source: 'resident-render-validation',
          sourceCadence: 'visual-render-refresh',
          reason: skipPressureInterfaceRefresh
            ? 'validation render refresh requested pressure-interface skip'
            : !materialInterfaceReadyForPressure
              ? 'resident no-readback render refresh has no pressure-ready material interface'
              : 'resident overlay render refresh skips pressure-interface producer work'
        }
        : await refreshSphResidentPressureInterfaceState({
          preferWebGpu,
          navigatorRef: overrideNavigatorRef,
          device: device || resolvedDeviceResult?.device || null,
          deviceResult: resolvedDeviceResult,
          materialInterfaceField,
          gasPressureSummary,
          residentProductMass,
          reactionSummary,
          reactionTable: sphReactionTable,
          residentAuthorityHost: effectiveResidentAuthorityHost,
          pressureInterfaceGasCellFieldAdmission,
          pressureInterfaceGasCellFieldImport: pressureInterfaceGasCellFieldImportForRefresh,
          pressureInterfaceGasCellFieldImportStateKey:
            pressureInterfaceGasCellFieldImportStateKeyForRefresh,
          pressureInterfaceGasCellFieldImportExpectedSourceTaskId,
          residentComputeManagerMode:
            residentSteps?.residentComputeManagerMode
            || finalStep?.residentComputeManagerMode
            || scene.userData.sphPeerComputeRenderOwnershipPolicy?.residentComputeManagerMode
            || null,
          diagnosticGasProducerRefresh,
          source: 'resident-render-field-pressure-interface-producer',
          sourceCadence: 'visual-render-refresh',
          publicationGuard: renderRefreshPublicationIsCurrent
        });
      throwIfResidentRenderRefreshStale();
      renderRefreshMarkStage('pressureInterfaceMs', pressureInterfaceStartedAtMs);
      markSphResidentRenderProgress('resident-render-pressure-interface-complete', {
        stage: 'pressure-interface',
        source: 'resident-render-refresh',
        skipped: shouldSkipPressureInterfaceRefresh,
        status: pressureInterfaceState?.status ?? null
      });
      const retainedStageOutputAlreadyRenderedStatus = mainThreadSurfaceDrawDisplayOwnershipRequested
        ? null
        : (
          scene.userData.sphPeerComputeRenderOwnershipPolicy
            ?.presentationWorkerRetainedOutputPresentationOnlyReady === true
        )
          ? workerOffscreenRetainedStageOutputAvailableForParticleState(nextSphParticleState)
          : (workerOffscreenRetainedStageOutputMatchesParticleState(nextSphParticleState)
            ? currentWorkerOffscreenRenderRowsStatus()
            : null);
      const retainedStageOutputAlreadyRendered = Boolean(retainedStageOutputAlreadyRenderedStatus);
      const workerOffscreenRenderRowsStartedAtMs = nowMs();
      const workerOffscreenRenderRowsStatus = retainedStageOutputAlreadyRendered
        ? publishWorkerOffscreenRenderRowsStatus({
            ...retainedStageOutputAlreadyRenderedStatus,
            retainedStageOutputPreservedByResidentRenderAssembly: true,
            skippedLegacyDrawForRetainedStageOutput: true
          })
        : submitWorkerOffscreenRenderRows({
            decoded,
            sphParticleState: nextSphParticleState,
            reason: 'resident-render-state-assembly',
            // The suppression clears AND hides the worker canvas until the
            // next committed receipt; while a live preview holds the display
            // that would blank every mid-schedule preview draw.
            suppressWorkerDrawForExplicitMainThreadBridge:
              mainThreadSurfaceDrawDisplayOwnershipRequested
              && !(
                scene.userData.sphWorkerLaneLivePreviewRequested === true
                && workerSchroederLaneState?.seeded === true
                && workerSchroederLaneState.poisoned !== true
              )
          });
      const workerOffscreenRetainedGpuBufferHandoffStatus = refreshWorkerOffscreenRetainedGpuBufferHandoff({
        renderRowsExecution,
        surfaceDraw: sphResidentSurfaceDraw,
        deviceResult: resolvedDeviceResult,
        reason: 'resident-render-state-assembly'
      });
      renderRefreshMarkStage('workerOffscreenRenderRowsMs', workerOffscreenRenderRowsStartedAtMs);
      if (configuredWorkerOffscreenPresentation) {
        markSphResidentRenderProgress('resident-render-worker-offscreen-render-rows-submitted', {
          stage: 'worker-offscreen-render-rows',
          source: 'resident-render-refresh',
          status: workerOffscreenRenderRowsStatus?.status ?? null,
          particleCount: workerOffscreenRenderRowsStatus?.particleCount ?? null,
          inputTransferBytes: workerOffscreenRenderRowsStatus?.inputTransferBytes ?? null,
          frameCopyBackRejected: workerOffscreenRenderRowsStatus?.frameCopyBackRejected ?? null,
          retainedStageOutputPreserved: retainedStageOutputAlreadyRendered
        });
        markSphResidentRenderProgress('resident-render-worker-offscreen-retained-gpubuffer-handoff-resolved', {
          stage: 'worker-offscreen-retained-gpubuffer-handoff',
          source: 'resident-render-refresh',
          status: workerOffscreenRetainedGpuBufferHandoffStatus?.status ?? null,
          reason: workerOffscreenRetainedGpuBufferHandoffStatus?.reason ?? null,
          planChangeRequired: workerOffscreenRetainedGpuBufferHandoffStatus?.planChangeRequired ?? null,
          retainedRenderRowsBufferAvailable:
            workerOffscreenRetainedGpuBufferHandoffStatus?.retainedRenderRowsBufferAvailable ?? null,
          retainedSurfaceDrawBufferAvailable:
            workerOffscreenRetainedGpuBufferHandoffStatus?.retainedSurfaceDrawBufferAvailable ?? null
        });
      }
      markSphResidentRenderProgress('resident-render-state-assembly-started', {
        stage: 'resident-render-state',
        source: 'resident-render-refresh',
        surfaceDrawBridge: sphResidentSurfaceDraw?.visibleRendererBridge ?? null,
        pressureInterfaceStatus: pressureInterfaceState?.status ?? null
      });
      const pressureInterfaceStateFields = pressureInterfaceRenderStateFields(pressureInterfaceState);
      const materialInterfaceFieldSummary = compactMaterialInterfaceFieldSummary(materialInterfaceField);
      const surfaceDrawLeaseSummary = compactResidentBufferLeaseSummary(
        sphResidentSurfaceDraw?.residentBufferLeaseSummary
      );
      const renderStateAssemblyStartedAtMs = nowMs();
      markSphResidentRenderProgress('resident-render-state-assembly-fields-ready', {
        stage: 'resident-render-state',
        source: 'resident-render-refresh',
        surfaceDrawBridge: sphResidentSurfaceDraw?.visibleRendererBridge ?? null,
        pressureInterfaceStatus: pressureInterfaceStateFields.residentPressureInterfaceStateStatus ?? null
      });
      sphResidentRenderState = buildSphResidentRenderStateRecord(residentRenderRowAndStateRunnerCtx, {
        get decoded() { return decoded; },
        set decoded(value) { decoded = value; },
        get decodedMaterialKeys() { return decodedMaterialKeys; },
        get decodedPhaseKeys() { return decodedPhaseKeys; },
        get decodedRenderRowsSummary() { return decodedRenderRowsSummary; },
        set decodedRenderRowsSummary(value) { decodedRenderRowsSummary = value; },
        get diagnosticSurfaceTableMaxResolution() { return diagnosticSurfaceTableMaxResolution; },
        get fieldBatches() { return fieldBatches; },
        get gasPressureSummary() { return gasPressureSummary; },
        set gasPressureSummary(value) { gasPressureSummary = value; },
        get materialInterfaceField() { return materialInterfaceField; },
        set materialInterfaceField(value) { materialInterfaceField = value; },
        get materialInterfaceFieldSummary() { return materialInterfaceFieldSummary; },
        get materialProperties() { return materialProperties; },
        set materialProperties(value) { materialProperties = value; },
        get nativeMarchingCubesEstimatedMaxVertexRowsBufferByteLength() { return nativeMarchingCubesEstimatedMaxVertexRowsBufferByteLength; },
        get nativeMarchingCubesSurfaceTableBudgetStatus() { return nativeMarchingCubesSurfaceTableBudgetStatus; },
        get nativeMarchingCubesSurfaceTableMaxResolution() { return nativeMarchingCubesSurfaceTableMaxResolution; },
        get nextResidentSurfaceDraw() { return nextResidentSurfaceDraw; },
        set nextResidentSurfaceDraw(value) { nextResidentSurfaceDraw = value; },
        get pressureInterfaceStateFields() { return pressureInterfaceStateFields; },
        get productEventCount() { return productEventCount; },
        get productEventSurfaceBatches() { return productEventSurfaceBatches; },
        get rawSurfaceDrawDiagnosticMode() { return rawSurfaceDrawDiagnosticMode; },
        get renderFieldCpuParitySummary() { return renderFieldCpuParitySummary; },
        set renderFieldCpuParitySummary(value) { renderFieldCpuParitySummary = value; },
        get renderFieldExecution() { return renderFieldExecution; },
        set renderFieldExecution(value) { renderFieldExecution = value; },
        get renderFieldReadbackMode() { return renderFieldReadbackMode; },
        set renderFieldReadbackMode(value) { renderFieldReadbackMode = value; },
        get renderFieldReadbackModeCoercionReason() { return renderFieldReadbackModeCoercionReason; },
        set renderFieldReadbackModeCoercionReason(value) { renderFieldReadbackModeCoercionReason = value; },
        get renderFieldSource() { return renderFieldSource; },
        set renderFieldSource(value) { renderFieldSource = value; },
        get renderFieldSurfaceSummary() { return renderFieldSurfaceSummary; },
        set renderFieldSurfaceSummary(value) { renderFieldSurfaceSummary = value; },
        get renderFieldSurfaceSummaryModeCoercionReason() { return renderFieldSurfaceSummaryModeCoercionReason; },
        set renderFieldSurfaceSummaryModeCoercionReason(value) { renderFieldSurfaceSummaryModeCoercionReason = value; },
        get renderFieldSurfaceSummaryRequestedMode() { return renderFieldSurfaceSummaryRequestedMode; },
        get renderFieldSurfaceSummarySkipped() { return renderFieldSurfaceSummarySkipped; },
        set renderFieldSurfaceSummarySkipped(value) { renderFieldSurfaceSummarySkipped = value; },
        get renderGasPressureSummary() { return renderGasPressureSummary; },
        get renderRowReadbackPlan() { return renderRowReadbackPlan; },
        get renderRowsExecution() { return renderRowsExecution; },
        set renderRowsExecution(value) { renderRowsExecution = value; },
        get renderRowsReadbackModeCoercionReason() { return renderRowsReadbackModeCoercionReason; },
        get requestedNativeMarchingCubesMaxVertexRowsBufferByteLength() { return requestedNativeMarchingCubesMaxVertexRowsBufferByteLength; },
        get requestedRenderFieldSurfaceSummaryMode() { return requestedRenderFieldSurfaceSummaryMode; },
        set requestedRenderFieldSurfaceSummaryMode(value) { requestedRenderFieldSurfaceSummaryMode = value; },
        get requestedRenderRowsReadbackMode() { return requestedRenderRowsReadbackMode; },
        get requestedRenderRowsReadbackModeFromCaller() { return requestedRenderRowsReadbackModeFromCaller; },
        get requestedSurfaceDrawDiagnosticMaxFieldCells() { return requestedSurfaceDrawDiagnosticMaxFieldCells; },
        get requestedSurfaceDrawDiagnosticMaxResolution() { return requestedSurfaceDrawDiagnosticMaxResolution; },
        get requestedSurfaceDrawDiagnosticMode() { return requestedSurfaceDrawDiagnosticMode; },
        get residentProductMass() { return residentProductMass; },
        get shouldUseThreeRenderRowPointsBridge() { return shouldUseThreeRenderRowPointsBridge; },
        get surfaceDrawDiagnosticFallbackReason() { return surfaceDrawDiagnosticFallbackReason; },
        get surfaceDrawDiagnosticPresentationMode() { return surfaceDrawDiagnosticPresentationMode; },
        get surfaceDrawLeaseSummary() { return surfaceDrawLeaseSummary; },
        get surfaceOverlayPolicy() { return surfaceOverlayPolicy; },
        get surfaceTable() { return surfaceTable; },
        get visibleRenderFieldReadbackMode() { return visibleRenderFieldReadbackMode; },
        set visibleRenderFieldReadbackMode(value) { visibleRenderFieldReadbackMode = value; }
      });
      renderRefreshMarkStage('renderStateAssemblyMs', renderStateAssemblyStartedAtMs);
      const renderRefreshTotalMs = nowMs() - renderRefreshStartedAtMs;
      const renderRefreshTiming = {
        schema: 'peercompute.ulg.sph-resident-render-refresh-timing.v0',
        status: 'resident-render-refresh-timing-collected',
        totalMs: renderRefreshTotalMs,
        stageMs: { ...renderRefreshStageMs },
        pressureInterfaceSkipped: shouldSkipPressureInterfaceRefresh,
        workerOffscreenRetainedStageOutputPreserved: retainedStageOutputAlreadyRendered,
        scientificValidation: false,
        sphValidation: false,
        fullPhysicsValidation: false
      };
      sphResidentRenderState.renderRefreshTiming = renderRefreshTiming;
      sphResidentRenderState.renderRefreshTotalMs = renderRefreshTotalMs;
      sphResidentRenderState.renderRefreshStageMs = renderRefreshTiming.stageMs;
      sphResidentRenderState.renderRefreshDeviceAcquireMs = renderRefreshStageMs.deviceAcquireMs ?? null;
      sphResidentRenderState.renderRefreshRenderRowsMs = renderRefreshStageMs.renderRowsMs ?? null;
      sphResidentRenderState.renderRefreshRenderFieldMs = renderRefreshStageMs.renderFieldMs ?? null;
      // PROF-0. Device-side cost for every stage the recorder fenced, in both
      // the physics step and this render refresh. Null when profiling was not
      // requested, so an absent measurement never reads as a zero one.
      sphResidentRenderState.residentGpuQueueStageStats =
        sphResidentGpuQueueStageRecorder?.active === true
          ? sphResidentGpuQueueStageRecorder.stageGpuStats()
          : null;
      sphResidentRenderState.residentGpuQueueStageSpanCount =
        sphResidentGpuQueueStageRecorder?.spanCount() ?? null;
      sphResidentRenderState.renderRefreshRenderFieldSurfaceSummaryMs =
        renderRefreshStageMs.renderFieldSurfaceSummaryMs ?? null;
      sphResidentRenderState.renderRefreshMaterialInterfaceMs = renderRefreshStageMs.materialInterfaceMs ?? null;
      sphResidentRenderState.renderRefreshSurfaceDrawMs = renderRefreshStageMs.surfaceDrawMs ?? null;
      sphResidentRenderState.renderRefreshOpticalLookupMs = renderRefreshStageMs.opticalLookupMs ?? null;
      sphResidentRenderState.renderRefreshPressureInterfaceMs = renderRefreshStageMs.pressureInterfaceMs ?? null;
      sphResidentRenderState.renderRefreshWorkerOffscreenRenderRowsMs =
        renderRefreshStageMs.workerOffscreenRenderRowsMs ?? null;
      sphResidentRenderState.renderRefreshRenderStateAssemblyMs =
        renderRefreshStageMs.renderStateAssemblyMs ?? null;
      scene.userData.sphResidentRenderState = sphResidentRenderState;
      markSphResidentRenderProgress('resident-render-state-published', {
        stage: 'resident-render-state',
        source: 'resident-render-refresh',
        status: sphResidentRenderState.status,
        surfaceDrawBridge: sphResidentRenderState.surfaceDrawVisibleRendererBridge,
        gpuBufferHandoffReady: sphResidentRenderState.surfaceDrawGpuBufferHandoffReady
      });
      return sphResidentRenderState;
    } catch (error) {
      if (
        error?.code === 'ERR_RESIDENT_RENDER_REFRESH_STALE'
        || !renderRefreshPublicationIsCurrent()
      ) {
        return staleResidentRenderRefreshState(
          error instanceof Error ? error.message : undefined
        );
      }
      const message = error instanceof Error ? error.message : String(error);
      sphResidentRenderState = {
        schema: 'peercompute.ulg.sph-resident-render-state.v0',
        status: 'resident-render-rows-error',
        source: 'cpu-particles',
        reason: message,
        particleCount: nextSphParticleState.particleCount,
        rendererOwnedDevice: Boolean(resolvedDeviceResult?.rendererOwnedDevice),
        surfaceDrawVisibleRenderSource: sphResidentSurfaceDraw?.visibleRenderSource ?? null,
        surfaceDrawVisibleRendererBridge: sphResidentSurfaceDraw?.visibleRendererBridge ?? null,
        surfaceDrawRenderBridgeStatus: sphResidentSurfaceDrawRenderBridge?.status ?? null,
        surfaceDrawRenderBridgeEngineIntegration: sphResidentSurfaceDrawRenderBridge?.engineIntegration ?? null,
        surfaceDrawRenderBridgeReused: Boolean(sphResidentSurfaceDrawRenderBridge?.threeRenderBridgeReused),
        surfaceDrawRenderBridgeUpdateCount: sphResidentSurfaceDrawRenderBridge?.updateCount ?? 0,
        surfaceDrawRenderBridgeTemporalSwapPolicy: sphResidentSurfaceDrawRenderBridge?.temporalSwapPolicy ?? null,
        surfaceDrawRenderBridgeRetainedPreviousOverlay: Boolean(sphResidentSurfaceDrawRenderBridge?.retainedPreviousOverlay),
        ...peerComputeRenderOwnershipPolicyRenderStateFields(),
        ...workerOffscreenPresentationRenderStateFields(),
        ...workerOffscreenRenderRowsRenderStateFields(),
        ...workerOffscreenRetainedGpuBufferHandoffRenderStateFields(),
        ...workerOffscreenResidentStageRenderStateFields(),
        gpuAuthoritativeState: false,
        compactRenderReadback: false,
        scientificValidation: false,
        sphValidation: false,
        phaseChangeValidation: false,
        fullPhysicsValidation: false
      };
      scene.userData.sphResidentRenderState = sphResidentRenderState;
      markSphResidentRenderProgress('resident-render-refresh-error', {
        stage: 'resident-render-refresh',
        reason: message,
        rendererOwnedDevice: Boolean(resolvedDeviceResult?.rendererOwnedDevice),
        particleCount: nextSphParticleState.particleCount
      });
      return sphResidentRenderState;
    } finally {
      if (fenceResidentRenderRefreshQueue) {
        const queueFenceStartedAtMs = nowMs();
        if (renderRefreshPublicationIsCurrent()) {
          markSphResidentRenderProgress('resident-render-queue-fence-started', {
            stage: 'resident-render-refresh-queue-fence',
            rendererOwnedDevice: Boolean(resolvedDeviceResult.rendererOwnedDevice),
            nativeWebGpuRenderer: Boolean(renderer?.isNativeWebGPURenderer)
          });
        }
        try {
          await resolvedDeviceResult.device.queue.onSubmittedWorkDone();
          if (renderRefreshPublicationIsCurrent()) {
            markSphResidentRenderProgress('resident-render-queue-fence-complete', {
              stage: 'resident-render-refresh-queue-fence',
              rendererOwnedDevice: Boolean(resolvedDeviceResult.rendererOwnedDevice),
              nativeWebGpuRenderer: Boolean(renderer?.isNativeWebGPURenderer),
              queueFenceStatus: 'resolved',
              queueFenceMethod: 'queue.onSubmittedWorkDone',
              queueFenceMs: Math.max(0, nowMs() - queueFenceStartedAtMs)
            });
          }
        } catch (queueFenceError) {
          if (renderRefreshPublicationIsCurrent()) {
            markSphResidentRenderProgress('resident-render-queue-fence-error', {
              stage: 'resident-render-refresh-queue-fence',
              rendererOwnedDevice: Boolean(resolvedDeviceResult.rendererOwnedDevice),
              nativeWebGpuRenderer: Boolean(renderer?.isNativeWebGPURenderer),
              queueFenceStatus: 'error',
              queueFenceMethod: 'queue.onSubmittedWorkDone',
              reason: queueFenceError instanceof Error ? queueFenceError.message : String(queueFenceError)
            });
          }
        }
      }
      if (pauseThreeWebGpuFramesForResidentRefresh) {
        residentGpuRefreshInFlightCount = Math.max(0, residentGpuRefreshInFlightCount - 1);
        if (renderRefreshPublicationIsCurrent()) {
          scene.userData.sphResidentGpuRefreshInFlight = {
            schema: 'peercompute.ulg.sph-resident-gpu-refresh-in-flight.v0',
            status: residentGpuRefreshInFlightCount > 0
              ? 'resident-gpu-refresh-in-flight'
              : 'resident-gpu-refresh-idle',
            reason: null,
            count: residentGpuRefreshInFlightCount,
            rendererOwnedDevice: Boolean(resolvedDeviceResult.rendererOwnedDevice),
            nativeWebGpuRenderer: Boolean(renderer?.isNativeWebGPURenderer),
            updatedAtMs: nowMs()
          };
        }
      }
      if (!renderRowsBufferTransferredToBridge) {
        destroyRenderRowsExecutionOnce(renderRowsExecution);
      }
    }
    } finally {
      releaseResidentArtifactLease();
    }
  }

  async function debugSphResidentParticleUpload(...args) {
    return debugSphResidentParticleUploadRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  let running = true;
  let residentGpuRefreshInFlightCount = 0;
  let residentGpuWorkInFlightCount = 0;
  let residentSurfaceDrawSubmitFence = null;
  let residentSurfaceDrawSubmitFenceSerial = 0;

  function publishResidentGpuWorkInFlight(status, extra = {}) {
    scene.userData.sphResidentGpuWorkInFlight = {
      schema: 'peercompute.ulg.sph-resident-gpu-work-in-flight.v0',
      status,
      residentGpuRefreshInFlightCount,
      residentGpuWorkInFlightCount,
      rendererBackend: scene.userData.sphRendererBackend ?? rendererBackendName(),
      updatedAtMs: nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false,
      ...extra
    };
    return scene.userData.sphResidentGpuWorkInFlight;
  }

  function beginResidentGpuWork(...args) {
    return beginResidentGpuWorkRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function residentGpuSubmissionPaused() {
    return residentGpuRefreshInFlightCount > 0 || residentGpuWorkInFlightCount > 0;
  }

  function publishResidentSurfaceDrawSubmitFence(status, extra = {}) {
    scene.userData.sphResidentSurfaceDrawSubmitFence = {
      schema: 'peercompute.ulg.sph-resident-surface-draw-submit-fence.v0',
      status,
      serial: residentSurfaceDrawSubmitFenceSerial,
      residentGpuRefreshInFlightCount,
      residentGpuWorkInFlightCount,
      rendererBackend: scene.userData.sphRendererBackend ?? rendererBackendName(),
      updatedAtMs: nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false,
      ...extra
    };
    return scene.userData.sphResidentSurfaceDrawSubmitFence;
  }

  function trackResidentSurfaceDrawSubmitFence(...args) {
    return trackResidentSurfaceDrawSubmitFenceRecord(candidateCommitSchedulerCtx, ...args);
  }

  async function awaitResidentSurfaceDrawSubmitFence(...args) {
    return awaitResidentSurfaceDrawSubmitFenceRecord(candidateCommitSchedulerCtx, ...args);
  }

  function renderSceneFrame(...args) {
    return renderSceneFrameRecord(surfaceBatchStateRunnerCtx, ...args);
  }
  let lastPostedPreviewViewProjection = null;
  let lastPostedPreviewAppearanceSignature = null;
  function streamPreviewCameraIfLivePreviewOwnsDisplay() {
    return streamPreviewCameraIfLivePreviewOwnsDisplayRecord(surfaceBatchStateRunnerCtx);
  }
  function animate() {
    return animateRecord(surfaceBatchStateRunnerCtx);
  }
  animate();

  function resize({ reason = 'resize' } = {}) {
    const viewport = resolveSphSceneViewportSize(container, {
      fallbackWidth: width,
      fallbackHeight: height
    });
    const w = viewport.width;
    const h = viewport.height;
    const pixelRatio = resolveSphScenePixelRatio(window.devicePixelRatio);
    camera.aspect = viewport.aspect;
    if (
      !sceneCameraUserInteracted
      && sceneCameraPose.positionNormalized
      && sceneCameraPose.targetNormalized
    ) {
      sceneCameraPose = resolveSphSceneCameraPose({
        boxDimsM: dims,
        positionNormalized: sceneCameraPose.positionNormalized,
        targetNormalized: sceneCameraPose.targetNormalized,
        fovYDegrees: camera.fov,
        aspect: camera.aspect
      });
      camera.position.set(...sceneCameraPose.positionM);
      cameraTarget.set(...sceneCameraPose.targetM);
      controls.target.copy(cameraTarget);
      camera.lookAt(cameraTarget);
      scene.userData.sphSceneCameraPose = sceneCameraPose;
    }
    camera.updateProjectionMatrix();
    const currentPixelRatio = renderer.getPixelRatio?.() ?? null;
    const rendererResizeRequired = rendererCanvasResizeRequired({
      canvasWidth: renderer.domElement?.width ?? 0,
      canvasHeight: renderer.domElement?.height ?? 0,
      width: w,
      height: h,
      pixelRatio,
      currentPixelRatio
    });
    if (rendererResizeRequired) {
      if (!Number.isFinite(Number(currentPixelRatio)) || Math.abs(Number(currentPixelRatio) - pixelRatio) > 1e-6) {
        renderer.setPixelRatio(pixelRatio);
      }
      renderer.setSize(w, h, false);
    }
    resizeSphResidentSurfaceDrawOverlayCanvas();
    workerOffscreenPresentationBridge?.resize?.({
      width: w,
      height: h,
      devicePixelRatio: pixelRatio,
      reason
    });
    const drawingBufferSize = renderer.getDrawingBufferSize?.(new Three.Vector2());
    scene.userData.sphViewportResize = {
      schema: 'peercompute.ulg.sph-scene-viewport-resize.v0',
      status: 'viewport-resized',
      reason,
      cssWidth: w,
      cssHeight: h,
      backingWidth: drawingBufferSize?.x ?? renderer.domElement?.width ?? null,
      backingHeight: drawingBufferSize?.y ?? renderer.domElement?.height ?? null,
      pixelRatio,
      rendererResizeRequired,
      rendererResizeApplied: rendererResizeRequired,
      containerClientWidth: viewport.clientWidth || null,
      containerClientHeight: viewport.clientHeight || null,
      containerRectWidth: viewport.rectWidth || null,
      containerRectHeight: viewport.rectHeight || null,
      visualViewportWidth: viewport.visualViewportWidth || null,
      visualViewportHeight: viewport.visualViewportHeight || null,
      workerOffscreenPresentation: currentWorkerOffscreenPresentationStatus(),
      updatedAtMs: nowMs(),
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false
    };
    return scene.userData.sphViewportResize;
  }

  function refreshViewportAndOverlay({ reason = 'manual-refresh' } = {}) {
    try {
      const resizeStatus = resize({ reason });
      controls.update();
      const rendered = renderSceneFrame({ reason });
      const surfaceOverlayRendered = rendered
        ? renderSphResidentSurfaceDrawOverlay({ reason })
        : false;
      const rect = renderer.domElement?.getBoundingClientRect?.();
      const drawingBufferSize = renderer.getDrawingBufferSize?.(new Three.Vector2());
      const status = {
        schema: 'peercompute.ulg.sph-scene-viewport-refresh.v0',
        status: rendered ? 'viewport-refresh-rendered' : 'viewport-refresh-skipped-renderer-not-ready',
        reason,
        width: drawingBufferSize?.x ?? renderer.domElement?.width ?? null,
        height: drawingBufferSize?.y ?? renderer.domElement?.height ?? null,
        cssWidth: rect?.width ?? resizeStatus?.cssWidth ?? null,
        cssHeight: rect?.height ?? resizeStatus?.cssHeight ?? null,
        pixelRatio: resizeStatus?.pixelRatio ?? resolveSphScenePixelRatio(window.devicePixelRatio),
        resizeStatus,
        overlayCanvasWidth: sphResidentSurfaceDrawRenderBridge?.canvas?.width ?? null,
        overlayCanvasHeight: sphResidentSurfaceDrawRenderBridge?.canvas?.height ?? null,
        workerOffscreenPresentation: currentWorkerOffscreenPresentationStatus(),
        surfaceOverlayRenderAttempted: Boolean(rendered),
        surfaceOverlayRendered: surfaceOverlayRendered === true,
        surfaceOverlayLastRenderStatus:
          sphResidentSurfaceDrawRenderBridge?.lastRenderStatus ?? null,
        updatedAtMs: nowMs(),
        scientificValidation: false,
        sphValidation: false,
        fullPhysicsValidation: false
      };
      scene.userData.sphViewportRefresh = status;
      return status;
    } catch (error) {
      const status = {
        schema: 'peercompute.ulg.sph-scene-viewport-refresh.v0',
        status: 'viewport-refresh-error',
        reason,
        error: error instanceof Error ? error.message : String(error),
        updatedAtMs: nowMs(),
        scientificValidation: false,
        sphValidation: false,
        fullPhysicsValidation: false
      };
      scene.userData.sphViewportRefresh = status;
      return status;
    }
  }

  function forceViewportRefreshBurst(...args) {
    return forceViewportRefreshBurstRecord(surfaceBatchStateRunnerCtx, ...args);
  }

  function scheduleVisibilityResumeRefresh(reason, frameCount = 2) {
    if (!running) return;
    forceViewportRefreshBurst({ reason, frameCount });
  }

  function handleVisibilityChange() {
    if (container.ownerDocument?.visibilityState === 'visible') {
      scheduleVisibilityResumeRefresh('document-visibility-visible');
    }
  }

  function handlePageShow() {
    scheduleVisibilityResumeRefresh('window-pageshow');
  }

  function handleWindowResize() {
    scheduleVisibilityResumeRefresh('window-resize', 1);
  }

  function handleVisualViewportResize() {
    scheduleVisibilityResumeRefresh('visual-viewport-resize', 2);
  }

  function handleOrientationChange() {
    scheduleVisibilityResumeRefresh('window-orientationchange', 3);
  }

  let resizeObserver = null;
  if (typeof ResizeObserver === 'function') {
    resizeObserver = new ResizeObserver(() => {
      scheduleVisibilityResumeRefresh('container-resize-observer', 1);
    });
    resizeObserver.observe(container);
  }

  window.addEventListener('resize', handleWindowResize);
  window.visualViewport?.addEventListener?.('resize', handleVisualViewportResize);
  window.visualViewport?.addEventListener?.('scroll', handleVisualViewportResize);
  window.addEventListener('orientationchange', handleOrientationChange);
  container.ownerDocument?.addEventListener?.('visibilitychange', handleVisibilityChange);
  window.addEventListener('pageshow', handlePageShow);

  function dispose() {
    running = false;
    sphNativeSurfaceSceneLifecycleGeneration += 1;
    cancelQueuedSphResidentRenderRefresh(
      'resident render refresh cancelled by scene disposal'
    );
    sphNativeSurfaceCandidateValidationScheduler?.dispose?.(
      'native surface validation cancelled by scene disposal'
    );
    clearSphNativeSurfaceCandidateCompletionHandoffs();
    backgroundEnvironmentLoadGeneration += 1;
    resizeObserver?.disconnect?.();
    window.removeEventListener('resize', handleWindowResize);
    window.visualViewport?.removeEventListener?.('resize', handleVisualViewportResize);
    window.visualViewport?.removeEventListener?.('scroll', handleVisualViewportResize);
    window.removeEventListener('orientationchange', handleOrientationChange);
    container.ownerDocument?.removeEventListener?.('visibilitychange', handleVisibilityChange);
    window.removeEventListener('pageshow', handlePageShow);
    controls.dispose();
    for (const { mesh } of surfaces.values()) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    environment?.dispose?.();
    pmrem?.dispose?.();
    backgroundEnvironmentTexture?.dispose?.();
    backgroundEnvironmentTexture = null;
    container.style.backgroundImage = '';
    container.style.backgroundSize = '';
    container.style.backgroundPosition = '';
    container.style.backgroundRepeat = '';
    const terminalResidentExecution =
      mlsMpmResidentSteps || mlsMpmResidentStep || null;
    const terminalCleanupRecord =
      terminalResidentExecution
        ? residentExecutionCleanupClaimRecords.get(
            terminalResidentExecution
          ) ?? null
        : null;
    const terminalHierarchyClaims = Array.isArray(
      terminalResidentExecution?.finalStep
        ?.schroederHierarchyArtifactTransferCleanupClaims
      ?? terminalResidentExecution
        ?.schroederHierarchyArtifactTransferCleanupClaims
    )
      ? (
          terminalResidentExecution?.finalStep
            ?.schroederHierarchyArtifactTransferCleanupClaims
          ?? terminalResidentExecution
            .schroederHierarchyArtifactTransferCleanupClaims
        )
      : [];
    const terminalProducerClaims =
      terminalCleanupRecord
      && !terminalCleanupRecord.finalConsumer
        ? [
            terminalCleanupRecord.producerClaim,
            ...terminalHierarchyClaims
          ]
        : [];
    const terminalFinalConsumer =
      terminalProducerClaims.length > 0
        ? clearSphResidentSurfaceDrawOverlayCanvas(
            sphResidentSurfaceDrawRenderBridge,
            {
              producerClaims: terminalProducerClaims,
              finalConsumerOwner: terminalResidentExecution
            }
          )
        : terminalCleanupRecord?.finalConsumer ?? null;
    if (terminalCleanupRecord && terminalFinalConsumer) {
      terminalCleanupRecord.finalConsumer =
        terminalFinalConsumer;
    }
    if (terminalFinalConsumer) {
      schroederPhaseVolumeAssignmentOverlayFeedback
        ?.releaseSchroederPhaseVolumeOverlayTransfer?.({
          reason: 'phase-volume-overlay-scene-terminal-submit',
          queueOrderedFinalConsumer: terminalFinalConsumer
        });
      schroederPhaseVolumeAssignmentOverlayFeedback = null;
      publishSphResidentPressureInterfaceState(null, {
        queueOrderedFinalConsumer: terminalFinalConsumer
      });
    }
    clearSphGpuParticleUpload();
    clearMlsMpmGpuParticleUpload();
    clearSphThermalResponseGraphUpload();
    clearMlsMpmMechanicsMaterialPhaseUpload();
    clearMlsMpmResidentExecutionArtifacts({
      queueOrderedFinalConsumer: terminalFinalConsumer
    });
    clearSphResidentSurfaceDrawArtifacts({
      clearOverlay: !terminalFinalConsumer
    });
    releaseStagedSphNativeSurfaceCandidateForegroundValidationTargets();
    flushNativeMarchingCubesAdapterCaches('sph-phase-scene-dispose');
    publishSphResidentMaterialInterfaceState(null);
    publishSphResidentPressureInterfaceState(null);
    destroyPressureInterfaceForceRowsUpload();
    destroyResidentMaterialInterfaceSourceFieldRowsBufferPool(
      'sph-phase-scene-dispose'
    );
    if (sphResidentSurfaceDrawRenderBridge?.canvas?.parentNode) {
      sphResidentSurfaceDrawRenderBridge.canvas.parentNode.removeChild(sphResidentSurfaceDrawRenderBridge.canvas);
    }
    workerOffscreenPresentationBridge?.dispose?.();
    workerOffscreenPresentationBridge = null;
    disposeSphNativeCherenkovVolumetricRenderer();
    clearAllPageNativeNuclearDevices();
    sphNativeNuclearSeedResetPending = false;
    currentNuclearCherenkovSources = null;
    scene.userData.sphNuclearCherenkovStatus = null;
    globalThis.__ulgNuclearCherenkovStatus = null;
    sphResidentSurfaceDrawRenderBridge = null;
    scene.userData.sphResidentSurfaceDrawRenderBridge = null;
    renderer.dispose();
    if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
  }

  function publishWorkerOffscreenResidentStageChainAutoStatus(status = null) {
    const nextStatus = status || scene.userData.sphWorkerOffscreenResidentStageChainAuto || null;
    scene.userData.sphWorkerOffscreenResidentStageChainAuto = nextStatus;
    renderer.userData.sphWorkerOffscreenResidentStageChainAuto = nextStatus;
    refreshWorkerOffscreenRetainedStatePromotionCandidate({
      reason: 'worker-offscreen-resident-stage-chain-auto-status',
      chainAutoStatus: nextStatus
    });
    return nextStatus;
  }

  function workerOffscreenResidentStageChainAutoSource({
    sourceExecution = null
  } = {}) {
    return resolveWorkerOffscreenResidentStageChainAutoSource({
      sourceExecution,
      mlsMpmResidentSteps,
      mlsMpmResidentStep,
      baseSphState: sphGpuParticleState || scene.userData.sphGpuParticleState || null,
      baseMlsState: mlsMpmGpuParticleState || scene.userData.mlsMpmGpuParticleState || null
    });
  }

  function workerOffscreenResidentStageChainAutoBaseStatus(options = {}) {
    return buildWorkerOffscreenResidentStageChainAutoBaseStatus({
      ...options,
      bridge: workerOffscreenPresentationBridge,
      nowMsFn: nowMs
    });
  }

  function maybeRunWorkerOffscreenResidentStageChainAuto(...args) {
    return maybeRunWorkerOffscreenResidentStageChainAutoRecord(workerOffscreenContinuationCtx, ...args);
  }

  function submitWorkerOffscreenResidentStageOnPresentationDevice({
    payload = null,
    reason = 'scene-api-run-resident-stage-on-presentation-device'
  } = {}) {
    if (!workerOffscreenPresentationBridge?.runResidentStageOnPresentationDevice) {
      return publishWorkerOffscreenResidentStageStatus({
        status: 'worker-offscreen-resident-stage-on-presentation-device-blocked-bridge-unavailable',
        reason,
        inputTransport: null,
        workerReady: false
      });
    }
    return publishWorkerOffscreenResidentStageStatus(
      workerOffscreenPresentationBridge.runResidentStageOnPresentationDevice({
        payload,
        reason
      })
    );
  }

  function workerOffscreenMechanicsStageRecord(stageId) {
    return buildWorkerOffscreenMechanicsStageRecord(stageId);
  }

  let cachedWorkerOffscreenRenderTableState = null;

  function workerOffscreenRetainedStageOutputRenderRequest({
    stageId,
    laneId,
    stateKey,
    sphParticleState = null,
    mlsMpmParticleState = null,
    reason = 'presentation-worker-retained-stage-output-render'
  } = {}) {
    // g2p is the legacy retained-chain output; schroederSameLevelMechanics is
    // the W4b worker-lane post-step output (the SS lane retains its uploads
    // on the same worker record contract).
    if (stageId !== 'g2p' && stageId !== 'schroederSameLevelMechanics') return null;
    // A main-thread presenter (native WebGPU surface consumer or an explicit
    // main-thread bridge) owns the visible output; the presentation worker
    // must not paint retained stage particles over it (no-overlay policy).
    // The W4b worker lane is exempt: under the explicit worker-owned
    // resident-producer policy the lane's candidates are the ONLY live
    // presentation source (the page-side bridge has no per-step readback to
    // draw from), so a main-thread ownership REQUEST that can never commit a
    // live frame must not blank the worker canvas.
    if (
      stageId !== 'schroederSameLevelMechanics'
      && scene.userData.sphMainThreadSurfaceDrawDisplayOwnership?.requested === true
    ) return null;
    const particleCount = Math.max(0, Math.floor(Number(sphParticleState?.particleCount) || 0));
    if (particleCount <= 0) return null;
    const backingMinPx = Math.max(
      1,
      Math.min(Number(renderer.domElement?.width) || width, Number(renderer.domElement?.height) || height)
    );
    const stateStrideFloats = Math.max(1, Math.floor(Number(sphParticleState?.stateStrideFloats) || 8));
    const thermoStrideFloats = Math.max(12, Math.floor(Number(sphParticleState?.thermoStrideFloats) || 12));
    const workerOwnedIsosurfaceBatches =
      stageId === 'schroederSameLevelMechanics'
      && workerLaneNativeSurfacePresentationRequested
      && Array.isArray(sphResidentRenderSurfaceState?.fieldBatches)
        ? sphResidentRenderSurfaceState.fieldBatches
        : [];
    const renderTableCacheHit = Boolean(
      cachedWorkerOffscreenRenderTableState
      && cachedWorkerOffscreenRenderTableState.sphParticleState === sphParticleState
      && cachedWorkerOffscreenRenderTableState.materialProperties === currentMaterialProperties
      && cachedWorkerOffscreenRenderTableState.reactionTable === sphReactionTable
      && cachedWorkerOffscreenRenderTableState.batches === workerOwnedIsosurfaceBatches
      && cachedWorkerOffscreenRenderTableState.batchRefs.length === workerOwnedIsosurfaceBatches.length
      && cachedWorkerOffscreenRenderTableState.batchRefs.every(
        (batch, idx) => batch === workerOwnedIsosurfaceBatches[idx]
      )
      && cachedWorkerOffscreenRenderTableState.fieldResolution
        === SPH_WORKER_OWNED_ISOSURFACE_FIELD_RESOLUTION
    );
    let materialColorRows;
    let workerOwnedIsosurfaceSurfaceTable;
    let workerOwnedIsosurfaceBudget;
    if (renderTableCacheHit) {
      materialColorRows = cachedWorkerOffscreenRenderTableState.materialColorRows;
      workerOwnedIsosurfaceSurfaceTable =
        cachedWorkerOffscreenRenderTableState.workerOwnedIsosurfaceSurfaceTable;
      workerOwnedIsosurfaceBudget =
        cachedWorkerOffscreenRenderTableState.workerOwnedIsosurfaceBudget;
    } else {
      materialColorRows = workerResidentParticleStateProducerColorRows(null, {
        sphParticleState,
        materialProperties: currentMaterialProperties,
        reactionTable: sphReactionTable
      });
      const workerActiveStorageLimit = Number(
        globalThis.__ulgActiveWebGpuLimits?.maxStorageBufferBindingSize
        ?? globalThis.__ulgPeerComputeCapabilities?.webgpu?.maxStorageBufferBindingSizeBytes
        ?? 0
      );
      workerOwnedIsosurfaceSurfaceTable =
        workerOwnedIsosurfaceBatches.length > 0
          ? createRenderFieldSurfaceTableForBatches(
              workerOwnedIsosurfaceBatches,
              {
                maxResolution: SPH_WORKER_OWNED_ISOSURFACE_FIELD_RESOLUTION,
                minResolution: SPH_WORKER_OWNED_ISOSURFACE_FIELD_RESOLUTION,
                maxStorageBufferBindingSize: workerActiveStorageLimit || null
              }
            )
          : null;
      const effectiveWorkerFieldRes = workerOwnedIsosurfaceSurfaceTable?.descriptors?.[0]?.resolution
        ?? SPH_WORKER_OWNED_ISOSURFACE_FIELD_RESOLUTION;
      const workerActiveCapabilities = globalThis.__ulgPeerComputeCapabilities || null;
      const isWorkerSingleDeviceMobileProfile = Boolean(
        workerActiveCapabilities?.singleDeviceMobileMode
        || workerActiveCapabilities?.compactMobileGpuMode
        || workerActiveCapabilities?.isMobile
      );
      const explicitWorkerLaunchMcBudget = Number(nativeMarchingCubesVertexRowsByteBudget);
      const capabilityWorkerMcBudget = Number(
        workerActiveCapabilities?.recommendedMarchingCubesVertexBudgetBytes
      );
      // Keep desktop workstations & laptops on the untouched 256 MB default budget
      // while honoring explicit caller overrides and clamping mobile profiles.
      const workerMcBudgetBytes =
        Number.isFinite(explicitWorkerLaunchMcBudget) && explicitWorkerLaunchMcBudget > 0
          ? Math.floor(explicitWorkerLaunchMcBudget)
          : (isWorkerSingleDeviceMobileProfile && Number.isFinite(capabilityWorkerMcBudget) && capabilityWorkerMcBudget > 0
              ? Math.floor(capabilityWorkerMcBudget)
              : undefined);
      workerOwnedIsosurfaceBudget = workerOwnedIsosurfaceSurfaceTable
        ? Math.max(
            3,
            Math.floor(
              Math.min(
                nativeMarchingCubesVertexRowsBudgetPerSurface(
                  workerOwnedIsosurfaceSurfaceTable.surfaceCount,
                  {
                    ...(workerMcBudgetBytes ? { maxVertexRowsBufferByteLength: workerMcBudgetBytes } : {}),
                    maxStorageBufferBindingSize: workerActiveStorageLimit || null
                  }
                ),
                SPH_NATIVE_MARCHING_CUBES_MAX_VERTICES_PER_VOXEL
                  * (effectiveWorkerFieldRes - 1) ** 3
              ) / 3
            ) * 3
          )
        : 0;
      cachedWorkerOffscreenRenderTableState = {
        sphParticleState,
        materialProperties: currentMaterialProperties,
        reactionTable: sphReactionTable,
        batches: workerOwnedIsosurfaceBatches,
        batchRefs: workerOwnedIsosurfaceBatches.slice(),
        fieldResolution: SPH_WORKER_OWNED_ISOSURFACE_FIELD_RESOLUTION,
        materialColorRows,
        workerOwnedIsosurfaceSurfaceTable,
        workerOwnedIsosurfaceBudget
      };
    }
    return {
      schema: 'peercompute.ulg.presentation-worker-retained-stage-output-render-request.v0',
      enabled: true,
      sourceStageId: stageId,
      reason,
      laneId,
      stateKey,
      // Display arbitration: the presentation worker only presents this
      // retained output if it is not older than the newest already
      // presented state (the retained lane can lag the authoritative chain).
      sphStep: Number.isFinite(Number(sphParticleState?.step)) ? Number(sphParticleState.step) : null,
      particleCount,
      stateStrideFloats,
      thermoStrideFloats,
      stateByteLength:
        sphParticleState?.state?.byteLength
        || particleCount * stateStrideFloats * Float32Array.BYTES_PER_ELEMENT,
      thermoByteLength:
        sphParticleState?.thermo?.byteLength
        || particleCount * thermoStrideFloats * Float32Array.BYTES_PER_ELEMENT,
      colorRowCount: Math.floor(materialColorRows.length / WORKER_RESIDENT_PARTICLE_STATE_COLOR_ROW_FLOATS),
      colorRowsByteLength: materialColorRows.byteLength,
      materialColorRows,
      sourceCacheKey: [
        'peercompute.ulg.presentation-worker-retained-stage-output-render.v0',
        `lane:${laneId || 'default'}`,
        `state:${stateKey || 'default'}`,
        `stage:${stageId}`,
        `count:${particleCount}`,
        `sphStep:${sphParticleState?.step ?? 'unknown'}`,
        `mlsStep:${mlsMpmParticleState?.step ?? 'unknown'}`,
        `colors:${materialColorRows.length}`
      ].join('|'),
      viewProjectionMatrix: workerOffscreenViewProjectionMatrix(),
      ...(workerOwnedIsosurfaceSurfaceTable
        ? {
            workerOwnedIsosurface: {
              schema:
                'peercompute.ulg.worker-offscreen-resident-isosurface-request.v0',
              enabled: true,
              geometryMode: 'true-isosurface',
              producer:
                'worker-retained-state-to-field-to-marching-cubes-indirect',
              materialAgnostic: true,
              scenarioAgnostic: true,
              readbackMode: 'no-full-readback',
              // Forward the exact optical table already used by the native
              // page renderer. This is a serializable view, not a second
              // material derivation; the worker snapshots it at admission.
              nativeSurfaceMaterial: {
                schema: 'peercompute.ulg.worker-native-surface-material.v0',
                opticalTable: {
                  schema: opticalGpuTable.schema,
                  recordCount: opticalGpuTable.recordCount,
                  recordStrideFloats: opticalGpuTable.recordStrideFloats,
                  recordStrideBytes: opticalGpuTable.recordStrideBytes,
                  spectralSampleCount: opticalGpuTable.spectralSampleCount,
                  spectralSampleStrideFloats: opticalGpuTable.spectralSampleStrideFloats,
                  spectralSampleStrideBytes: opticalGpuTable.spectralSampleStrideBytes,
                  records: opticalGpuTable.records,
                  spectralSamples: opticalGpuTable.spectralSamples
                },
                ...workerOffscreenNativeSurfaceAppearance()
              },
              surfaceTable: workerOwnedIsosurfaceSurfaceTable,
              surfaceCount: workerOwnedIsosurfaceSurfaceTable.surfaceCount,
              totalFieldCells:
                workerOwnedIsosurfaceSurfaceTable.totalFieldCells,
              fieldResolution:
                SPH_WORKER_OWNED_ISOSURFACE_FIELD_RESOLUTION,
              fieldPadding: FIELD_PADDING,
              refEdgeM,
              renderSmearDtS: 0,
              vertexRowsBudget: workerOwnedIsosurfaceBudget,
              viewProjectionMatrix: workerOffscreenViewProjectionMatrix(),
              cameraPositionM: camera.position.toArray(),
              boxDimsM: [...dims],
              nuclearCherenkovSources: currentNuclearCherenkovSources
            }
          }
        : {}),
      boxDimsM: [...dims],
      radiusScalePx: Math.max(48, Math.min(240, backingMinPx * 0.14)),
      fallbackPointSizePx: Math.max(3, Math.min(8, backingMinPx * 0.008)),
      minPointSizePx: 2,
      maxPointSizePx: Math.max(12, Math.min(28, backingMinPx * 0.035)),
      fallbackRadiusM: 0.02,
      fallbackColorRgb: [1, 1, 1],
      alpha: 0.92,
      width: Number(renderer.domElement?.width) || width,
      height: Number(renderer.domElement?.height) || height,
      cssWidth: width,
      cssHeight: height,
      pixelRatio: resolveSphScenePixelRatio(window.devicePixelRatio),
      backgroundColor: sceneBackgroundColorHex,
      clearAlpha: 0,
      authoritativeStateMutation: false,
      scientificValidation: false,
      sphValidation: false,
      fullPhysicsValidation: false
    };
  }

  function workerOffscreenMechanicsStagePayload(...args) {
    return workerOffscreenMechanicsStagePayloadRecord(workerOffscreenContinuationCtx, ...args);
  }

  // --- W4b: SS worker-owned resident lane (scene-side driver) ---
  //
  // The keystone route: seed a fresh worker lane once per admission from the
  // W4a cloneable descriptor contract (lineage words from the scene's LIVE
  // uploads, W1 adopted-storage rematerialization shapes, packed CPU rows),
  // then drive run-resident-schedule-on-presentation-device batches and adopt
  // the truthful terminal envelope. Fail-closed at every step: any missing
  // word, rejected seed, failed or timed-out schedule throws a typed
  // workerLaneFallbackError. The caller preserves that exact reason and does
  // not retry against stale page-owned rows.
  function workerLaneRouteAdmission({
    computeManager: laneComputeManager = null,
    residentStateManager: laneStateManager = null,
    requireManagers = true
  } = {}) {
    const mountPolicy = renderOwnershipPolicy
      || sceneResidentAuthorityHost?.renderOwnershipPolicy
      || null;
    return resolveWorkerLaneRouteAdmission({
      mountPolicy,
      bridge: workerOffscreenPresentationBridge,
      bridgeFailure: terminalWorkerOffscreenBridgeFailure(workerOffscreenPresentationBridge),
      computeManager: laneComputeManager,
      residentStateManager: laneStateManager,
      requireManagers,
      resolvePolicyAdmissionFn: resolveSphWorkerLanePolicyAdmission
    });
  }
  async function waitForWorkerLaneSeedTerminal({ laneId, timeoutMs }) {
    return waitForWorkerLaneSeedTerminalStatus({
      bridge: workerOffscreenPresentationBridge,
      laneId,
      timeoutMs,
      terminalBridgeFailureFn: terminalWorkerOffscreenBridgeFailure,
      nowMsFn: nowMs
    });
  }
  async function waitForWorkerLaneScheduleTerminal({ scheduleId, laneId, timeoutMs }) {
    return waitForWorkerLaneScheduleTerminalStatus({
      bridge: workerOffscreenPresentationBridge,
      scheduleId,
      laneId,
      timeoutMs,
      waiters: workerOffscreenResidentStageStatusWaiters,
      terminalBridgeFailureFn: terminalWorkerOffscreenBridgeFailure,
      waitForStatusChangeFn: waitForWorkerOffscreenStatusChange,
      nowMsFn: nowMs
    });
  }
  async function waitForWorkerLaneCommittedPresentation(options = {}) {
    return waitForWorkerLaneCommittedPresentationStatus({
      ...options,
      bridge: workerOffscreenPresentationBridge,
      waiters: workerOffscreenRenderRowsStatusWaiters,
      terminalBridgeFailureFn: terminalWorkerOffscreenBridgeFailure,
      waitForStatusChangeFn: waitForWorkerOffscreenStatusChange,
      nowMsFn: nowMs
    });
  }

  async function runWorkerLaneSchroederResidentSchedule(...args) {
    return runWorkerLaneSchroederResidentScheduleRecord(workerLaneScheduleRunnerCtx, ...args);
  }
  // Adopt the worker lane's truthful terminal envelope into the published
  // execution shape. Everything page-device or scene-publication-only is
  // sealed ABSENT with a named reason — candidates + the mailbox own
  // presentation, the lane owns continuation state, and NOTHING is read
  // back.
  function workerLaneResidentExecutionFromScheduleResult({
    lane,
    requestedReadbackMode,
    compactSummaryMode = null,
    compactSummaryScope = null
  }) {
    return buildWorkerLaneResidentExecutionFromScheduleResult({
      lane,
      requestedReadbackMode,
      compactSummaryMode,
      compactSummaryScope,
      workerLaneAuthoritySchema: ULG_SCHROEDER_WORKER_LANE_AUTHORITY_SCHEMA
    });
  }

  function compactWorkerOffscreenResidentStageStatus(status = null) {
    return buildCompactWorkerOffscreenResidentStageStatus(status);
  }

  async function waitForWorkerOffscreenResidentStageTerminal(stageId, timeoutMs) {
    const startedAt = nowMs();
    while (nowMs() - startedAt < timeoutMs) {
      const status = currentWorkerOffscreenResidentStageStatus();
      if (
        status?.stageId === stageId
        && /completed|failed|timeout|blocked/.test(String(status.status || ''))
      ) {
        return status;
      }
      await new Promise((resolve) => setTimeout(resolve, 50));
    }
    return currentWorkerOffscreenResidentStageStatus();
  }

  async function runWorkerOffscreenMechanicsStageChainOnPresentationDevice(...args) {
    return runWorkerOffscreenMechanicsStageChainOnPresentationDeviceRecord(workerOffscreenContinuationCtx, ...args);
  }

  function setSurfaceRadiusScale(scale) {
    if (Number.isFinite(scale) && scale > 0) radiusScale = scale;
  }

  function setPresentationPlaying(playing) {
    if (!running || typeof playing !== 'boolean') return false;
    const result = workerOffscreenPresentationBridge?.setPresentationPlaying(playing);
    if (result === false || result?.disposed === true) return false;
    scenePresentationPlaying = playing;
    return true;
  }

  return {
    setParticles,
    setPresentationPlaying,
    setSurfaceRadiusScale,
    setBackgroundColor,
    setBackgroundImage,
    setLightingMode,
    getLightingMode() {
      return scene.userData.sphSceneLighting || null;
    },
    getBackgroundColor() {
      return sceneBackgroundColorHex;
    },
    getBackgroundImage() {
      return scene.userData.sphSceneBackgroundImage || null;
    },
    runWorkerOffscreenResidentStageOnPresentationDevice({
      payload = null,
      reason = 'scene-api-run-resident-stage-on-presentation-device'
    } = {}) {
      return submitWorkerOffscreenResidentStageOnPresentationDevice({ payload, reason });
    },
    runWorkerOffscreenMechanicsStageChainOnPresentationDevice,
    getWorkerOffscreenResidentStageStatus() {
      return currentWorkerOffscreenResidentStageStatus();
    },
    getWorkerOffscreenResidentStageChainStatus() {
      return scene.userData.sphWorkerOffscreenResidentStageChain || null;
    },
    getWorkerOffscreenResidentStageChainAutoStatus() {
      return scene.userData.sphWorkerOffscreenResidentStageChainAuto || null;
    },
    getWorkerOffscreenRetainedStatePromotionCandidate() {
      return currentWorkerOffscreenRetainedStatePromotionCandidate();
    },
    getWorkerOffscreenRetainedStatePromotionAdmission() {
      return currentWorkerOffscreenRetainedStatePromotionAdmission();
    },
    getWorkerOffscreenRetainedStateContinuationStatus() {
      return currentWorkerOffscreenRetainedStateContinuationStatus();
    },
    getWorkerOffscreenRetainedCompactSnapshotStatus() {
      // Explicit callers (checkpoint capture and the terminal native-surface
      // bridge) requested the portable rows and need the exact payload. The
      // scene/renderer userData mirrors remain compact scalar telemetry.
      return currentWorkerOffscreenRetainedCompactSnapshotPayload()
        || currentWorkerOffscreenRetainedCompactSnapshotStatus();
    },
    exportWorkerOffscreenRetainedCompactSnapshot(options = {}) {
      if (
        typeof workerOffscreenPresentationBridge?.exportRetainedCompactSnapshot
          !== 'function'
      ) {
        return publishWorkerOffscreenRetainedCompactSnapshotStatus({
          schema: ULG_PRESENTATION_WORKER_RETAINED_COMPACT_SNAPSHOT_EXPORT_SCHEMA,
          status:
            'presentation-worker-retained-compact-snapshot-export-blocked-bridge-unavailable',
          reason:
            options?.reason
            || 'scene-api-worker-retained-compact-snapshot-export',
          laneId: options?.laneId ?? null,
          stateKey: options?.stateKey ?? null,
          cacheKey: options?.cacheKey ?? null,
          sourceStageId: options?.sourceStageId ?? null,
          portableSnapshotAvailable: false,
          crossPeerReplayReady: false,
          compactBufferSnapshot: null,
          updatedAtMs: nowMs(),
          scientificValidation: false,
          sphValidation: false,
          fullPhysicsValidation: false
        });
      }
      return workerOffscreenPresentationBridge.exportRetainedCompactSnapshot({
        ...options,
        // This API is the exact worker-lane diagnostic path. It must never
        // relabel a page-local snapshot as worker-retained evidence.
        allowLocalMaterializationBypass: false
      });
    },
    refreshViewportAndOverlay,
    dispose,
    scene,
    camera,
    getBoxDimensionsM() {
      return [...dims];
    },
    getOpticalGpuTable() {
      return opticalGpuTable;
    },
    getCollectiveOpticalRouteDescriptors() {
      return collectiveOpticalRouteDescriptors;
    },
    getCollectiveOpticalGpuTable() {
      return collectiveOpticalGpuTable;
    },
    getDispersedMediumOpticalClosureTable() {
      return sphDispersedMediumOpticalClosureTable;
    },
    getSphDispersedMediumOpticalClosureTable() {
      return sphDispersedMediumOpticalClosureTable;
    },
    getDispersedMediumOpticsSeedRows() {
      return sphDispersedMediumOpticsSeedRows;
    },
    getProspectiveFourLaneDispersedMediumOpticsSeedRows() {
      return sphProspectiveFourLaneDispersedMediumOpticsSeedRows;
    },
    getOpticalGpuLookup() {
      return opticalGpuLookup;
    },
    getSphThermalMaterialTable() {
      return sphThermalMaterialTable;
    },
    getSphThermalClosureGraphBuffers() {
      return sphThermalClosureGraphBuffers;
    },
    getSphThermalPhaseResponseTable() {
      return sphThermalPhaseResponseTable;
    },
    getSphThermalResponseGraphUpload() {
      return sphThermalResponseGraphUpload;
    },
    getMlsMpmMechanicsMaterialTable() {
      return mlsMpmMechanicsMaterialTable;
    },
    getMlsMpmMechanicsMaterialPhaseUpload() {
      return mlsMpmMechanicsMaterialPhaseUpload;
    },
    getSphReactionTable() {
      return sphReactionTable;
    },
    getOpticalGpuDrawState() {
      return ensureOpticalGpuDrawStateCurrent();
    },
    getSphGpuParticleState() {
      return sphGpuParticleState;
    },
    getSphGpuParticleUpload() {
      return sphGpuParticleUpload;
    },
    getMlsMpmGpuParticleState() {
      return mlsMpmGpuParticleState;
    },
    getMlsMpmGpuParticleUpload() {
      return mlsMpmGpuParticleUpload;
    },
    getMlsMpmMechanicsPrediction() {
      return mlsMpmMechanicsPrediction;
    },
    getMlsMpmP2gGridProjection() {
      return mlsMpmP2gGridProjection;
    },
    getMlsMpmGridUpdate() {
      return mlsMpmGridUpdate;
    },
    getMlsMpmG2pReconstruction() {
      return mlsMpmG2pReconstruction;
    },
    getMlsMpmResidentStep() {
      return mlsMpmResidentStep;
    },
    getMlsMpmResidentSteps() {
      return mlsMpmResidentSteps;
    },
    getSchroederPhaseVolumeDiagnostics() {
      return scene.userData.schroederPhaseVolumeDiagnostics || null;
    },
    getSchroederPhaseVolumeAssignmentOverlayFeedback() {
      return scene.userData.schroederPhaseVolumeAssignmentOverlayFeedback || null;
    },
    getSchroederRenderSource() {
      return scene.userData.schroederRenderSource || null;
    },
    getSchroederRenderProxyDescriptorPlan() {
      return scene.userData.schroederRenderProxyDescriptorPlan || null;
    },
    getSchroederRenderProxyVisibleConsumer() {
      return scene.userData.schroederRenderProxyVisibleConsumer || null;
    },
    getSchroederRenderProxyDrawSource() {
      return scene.userData.schroederRenderProxyDrawSource || null;
    },
    getSchroederRenderProxyBackendSelection() {
      return scene.userData.schroederRenderProxyBackendSelection || null;
    },
    getMlsMpmResidentRequestedReadbackMode() {
      return scene.userData.mlsMpmResidentRequestedReadbackMode;
    },
    getSphResidentRenderState() {
      return sphResidentRenderState;
    },
    getSphResidentMaterialInterfaceState() {
      return sphResidentMaterialInterfaceState;
    },
    getSphResidentPressureInterfaceState() {
      return sphResidentPressureInterfaceState;
    },
    getSphResidentSurfaceDraw() {
      return sphResidentSurfaceDraw;
    },
    getSphResidentSurfaceDrawRenderBridge() {
      return sphResidentSurfaceDrawRenderBridge;
    },
    getNativeSurfaceCameraInteractionState() {
      return nativeSurfaceCameraInteractionState();
    },
    settleNativeSurfaceCameraDampingForPresentation,
    getSphNativeSurfaceCandidateValidationCompletion,
    getWorkerOffscreenPresentation() {
      return currentWorkerOffscreenPresentationStatus();
    },
    getPeerComputeRenderOwnershipPolicy() {
      return scene.userData.sphPeerComputeRenderOwnershipPolicy || null;
    },
    publishSphNativeWebGpuSurfaceConsumerBrowserFrameValidation,
    getSphResidentSurfaceDrawOverlayPolicy() {
      return resolveSceneResidentSurfaceDrawOverlayPolicy();
    },
    getResidentAuthorityHost() {
      return resolveSceneResidentAuthorityHost();
    },
    setResidentAuthorityHost,
    resetResidentStateForParticleReset,
    refreshOpticalGpuLookup,
    refreshSphGpuParticleBuffers,
    refreshMlsMpmGpuParticleBuffers,
    refreshMlsMpmMechanicsPrediction,
    refreshMlsMpmP2gGridProjection,
    refreshMlsMpmGridUpdate,
    refreshMlsMpmG2pReconstruction,
    refreshMlsMpmResidentStep,
    refreshMlsMpmResidentSteps,
    refreshSphResidentMaterialInterfaceState,
    refreshSphResidentPressureInterfaceState,
    refreshSphResidentSurfaceDrawFromExtension,
    refreshSphResidentRenderState,
    debugSphResidentParticleUpload,
    requestOpticalGpuDevice: requestCachedOpticalGpuDevice
  };
}

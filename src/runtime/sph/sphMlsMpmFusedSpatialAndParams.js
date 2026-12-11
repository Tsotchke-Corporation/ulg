// Extracted pure leaf module from src/runtime/sph/sphMlsMpmGpuStep.js.

import {
  SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_HEADER_WORDS,
  SCHROEDER_SPATIAL_EPOCH_V2_REVERSE_CELL_PLUS_ONE,
  SCHROEDER_SPATIAL_EPOCH_V2_VERSION,
  SCHROEDER_SPATIAL_MECHANICS_FIELD_PRESSURE_CONSUMER_LOCAL,
  SCHROEDER_SPATIAL_MECHANICS_FIELD_SOURCE_AUTHORITY_V2,
  SCHROEDER_SPATIAL_MECHANICS_FIELD_VIEW_DISPATCH_OFFSET_WORDS,
  SCHROEDER_SPATIAL_MECHANICS_FIELD_VIEW_HEADER_WORDS,
  SCHROEDER_SPATIAL_MECHANICS_VIEW_ACTIVE_WORK_IDENTITY,
  SCHROEDER_SPATIAL_MECHANICS_VIEW_DIRECTORY_VERSION_V1,
  SCHROEDER_SPATIAL_MECHANICS_VIEW_DIRECTORY_VERSION_V2,
  SCHROEDER_SPATIAL_MECHANICS_VIEW_DISPATCH_OFFSET_WORDS,
  SCHROEDER_SPATIAL_MECHANICS_VIEW_HEADER_OFFSET_WORDS,
  SCHROEDER_SPATIAL_MECHANICS_VIEW_HEADER_WORDS,
  SCHROEDER_SPATIAL_MECHANICS_VIEW_NODE_OFFSET_WORDS,
  SCHROEDER_SPATIAL_SOURCE_ADAPTER_EXACT_NEAR_QUERY,
  ULG_SCHROEDER_SPATIAL_EPOCH_V2_SCHEMA,
  ULG_SCHROEDER_SPATIAL_MECHANICS_FIELD_VIEW_SCHEMA,
  ULG_SCHROEDER_SPATIAL_MECHANICS_VIEW_SCHEMA,
  validateSchroederSpatialActiveSourceViewDescriptor,
  validateSchroederSpatialMechanicsFieldViewDescriptor,
  validateSchroederSpatialMechanicsViewDescriptor
} from '../../../ulg-gpu-abi/src/index.js';
import {
  SCHROEDER_MECHANICS_SPATIAL_AUTHORITY_EVIDENCE_BYTES,
  SCHROEDER_MECHANICS_SPATIAL_AUTHORITY_EVIDENCE_LAYOUT,
  SCHROEDER_MECHANICS_SPATIAL_AUTHORITY_EVIDENCE_MAGIC,
  SCHROEDER_SPATIAL_EPOCH_WITH_MECHANICS_EVIDENCE_BYTES
} from '../../../ulg-gpu-abi/src/schroederMechanicsSpatialAuthorityWgsl.js';
import {
  validateSchroederCanonicalParticleContinuation
} from './schroederFusedFineSubstepGpu.js';
import {
  SPH_GPU_PARTICLE_IDENTITY_UINTS,
  SPH_GPU_PARTICLE_STATE_FLOATS
} from './sphGpuBuffers.js';
import {
  webGpuDeviceMismatchInfo
} from './sphGpuDeviceIdentity.js';

export function createFusedP2gParamsArrayRecord(ctx, 
  gridSpec,
  particleCount,
  dt,
  internalPressureScale = 1,
  schroederLevelFilter = null,
  schroederActiveNodeFilter = null,
  gridDensityPressureEnabled = false,
  ambientPressurePa = 0,
  externalGaugePressurePa = 0,
  externalGaugePressureEnabled = false,
  mechanicsFieldMutation = null,
  pressureRequiredConsumerMask =
    SCHROEDER_SPATIAL_MECHANICS_FIELD_PRESSURE_CONSUMER_LOCAL,
  mechanicsFieldTemporalCoarsePredictor = null
) {
  const filterEnabled = schroederLevelFilter?.enabled === true;
  const activeNodeFilterEnabled = schroederActiveNodeFilter?.enabled === true;
  const activeSourceV2 =
    schroederActiveNodeFilter?.activeSourceP2gEnabled === true;
  const temporalCoarseEnabled =
    mechanicsFieldTemporalCoarsePredictor?.enabled === true;
  const temporalCoarseSuccessorDt = temporalCoarseEnabled
    ? ctx.finiteNumber(
        mechanicsFieldTemporalCoarsePredictor?.successorThetaDt,
        Number.NaN
      )
    : 0;
  if (temporalCoarseEnabled && (
    !activeSourceV2
    || !(temporalCoarseSuccessorDt > ctx.finiteNumber(dt, 0))
  )) {
    throw new RangeError(
      'temporal coarse predictor requires ActiveSource-v2 and a successor theta dt greater than the current projection dt'
    );
  }
  const buffer = new ArrayBuffer(activeSourceV2
    ? ctx.FUSED_ACTIVE_SOURCE_V2_P2G_PARAMS_BYTES
    : ctx.FUSED_P2G_PARAMS_BYTES);
  const view = new DataView(buffer);
  view.setUint32(0, particleCount, true);
  view.setUint32(4, gridSpec.gridNodeCount, true);
  view.setUint32(8, gridSpec.gridDims[0], true);
  view.setUint32(12, gridSpec.gridDims[1], true);
  view.setUint32(16, gridSpec.gridDims[2], true);
  view.setUint32(20, gridSpec.shift, true);
  view.setFloat32(24, gridSpec.gridSpacingM, true);
  view.setFloat32(28, gridSpec.invGridSpacingM, true);
  view.setFloat32(32, ctx.finiteNumber(dt, 0), true);
  view.setUint32(36, 0, true);
  view.setFloat32(40, ctx.finiteNumber(internalPressureScale, 1), true);
  view.setUint32(44, filterEnabled ? 1 : 0, true);
  view.setInt32(48, filterEnabled ? Math.round(ctx.finiteNumber(schroederLevelFilter.selectedLevel, 0)) : 0, true);
  view.setUint32(52, Math.max(1, Math.round(ctx.finiteNumber(
    schroederLevelFilter?.assignmentStrideFloats,
    ctx.SCHROEDER_LEVEL_ASSIGNMENT_FLOATS
  ))), true);
  view.setUint32(56, activeNodeFilterEnabled ? 1 : 0, true);
  view.setUint32(60, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.storageGeneration,
    0
  ))), true);
  view.setUint32(64, gridDensityPressureEnabled ? 1 : 0, true);
  // ambient_pressure_pa: gauge reference for the ideal-gas partial pressure
  // (0 = vacuum box). See P2gProjectionParams in ulg-gpu-abi/src/wgsl.js.
  view.setFloat32(68, Math.max(0, ctx.finiteNumber(ambientPressurePa, 0)), true);
  view.setFloat32(72, ctx.finiteNumber(externalGaugePressurePa, 0), true);
  view.setUint32(76, externalGaugePressureEnabled === true ? 1 : 0, true);
  view.setUint32(80, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.positionEpoch,
    0
  ))), true);
  view.setUint32(84, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.topologyEpoch,
    0
  ))), true);
  view.setUint32(88, schroederActiveNodeFilter?.required === true ? 1 : 0, true);
  view.setUint32(92, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.generationId,
    0
  ))), true);
  view.setUint32(96, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.deviceOrdinal,
    0
  ))), true);
  view.setUint32(100, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.laneOrdinal,
    0
  ))), true);
  view.setUint32(104, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.leaseToken,
    0
  ))), true);
  view.setUint32(108, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.sourceFamilyId,
    0
  ))), true);
  view.setUint32(112, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.physicsTick,
    0
  ))), true);
  view.setUint32(116, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.physicsSubstep,
    0
  ))), true);
  view.setUint32(120, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.chartEpoch,
    0
  ))), true);
  view.setUint32(124, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.levelEpoch,
    0
  ))), true);
  view.setUint32(128, Math.max(0, Math.round(ctx.finiteNumber(
    schroederActiveNodeFilter?.supportEpoch,
    0
  ))), true);
  view.setUint32(132, schroederLevelFilter?.spatialEvidenceEnabled === true ? 1 : 0, true);
  view.setUint32(136, schroederActiveNodeFilter?.mechanicsViewEnabled === true
    ? Math.max(0, Math.round(ctx.finiteNumber(
        schroederActiveNodeFilter.sourceRowLayoutId,
        0
      )))
    : 0, true);
  view.setUint32(140, schroederActiveNodeFilter?.mechanicsViewEnabled === true
    ? Math.max(0, Math.round(ctx.finiteNumber(
        schroederActiveNodeFilter.completionOrdinal,
        0
      )))
    : 0, true);
  view.setUint32(144, Math.max(0, Math.round(ctx.finiteNumber(
    mechanicsFieldMutation?.expectedOrdinal,
    0
  ))), true);
  view.setUint32(148, Math.max(0, Math.round(ctx.finiteNumber(
    mechanicsFieldMutation?.outputOrdinal,
    0
  ))), true);
  view.setUint32(152, Math.max(0, Math.round(ctx.finiteNumber(
    mechanicsFieldMutation?.expectedEncoding,
    0
  ))), true);
  view.setUint32(156, Math.max(0, Math.round(ctx.finiteNumber(
    pressureRequiredConsumerMask,
    SCHROEDER_SPATIAL_MECHANICS_FIELD_PRESSURE_CONSUMER_LOCAL
  ))), true);
  if (activeSourceV2) {
    view.setUint32(160, schroederActiveNodeFilter.activeSourcePhysicalCapacity, true);
    view.setUint32(164, schroederActiveNodeFilter.activeSourceActiveCapacity, true);
    view.setUint32(168, schroederActiveNodeFilter.activeSourceViewWordLength, true);
    view.setUint32(
      172,
      schroederActiveNodeFilter.activeSourceActiveToPhysicalOffsetWords,
      true
    );
    view.setUint32(
      176,
      schroederActiveNodeFilter.activeSourcePhysicalToActiveOffsetWords,
      true
    );
    view.setUint32(180, schroederActiveNodeFilter.activeSourceFingerprint, true);
    view.setUint32(184, schroederActiveNodeFilter.activeSourceDispatchXLimit, true);
    view.setUint32(188, SCHROEDER_SPATIAL_ACTIVE_SOURCE_VIEW_HEADER_WORDS, true);
    view.setUint32(192, temporalCoarseEnabled ? 1 : 0, true);
    view.setFloat32(196, temporalCoarseSuccessorDt, true);
    view.setUint32(200, 0, true);
    view.setUint32(204, 0, true);
  }
  return buffer;
}

export function createFusedActiveP2gParamsArrayRecord(ctx, 
  gridSpec,
  particleCount,
  dt,
  internalPressureScale,
  activeGridDispatch,
  schroederLevelFilter = null,
  schroederActiveNodeFilter = null,
  gridDensityPressureEnabled = false,
  ambientPressurePa = 0,
  externalGaugePressurePa = 0,
  externalGaugePressureEnabled = false
) {
  const buffer = new ArrayBuffer(ctx.FUSED_ACTIVE_P2G_PARAMS_BYTES);
  new Uint8Array(buffer).set(new Uint8Array(createFusedP2gParamsArrayRecord(ctx, 
    gridSpec,
    particleCount,
    dt,
    internalPressureScale,
    schroederLevelFilter,
    schroederActiveNodeFilter,
    gridDensityPressureEnabled,
    ambientPressurePa,
    externalGaugePressurePa,
    externalGaugePressureEnabled
  )));
  const view = new DataView(buffer);
  view.setUint32(144, activeGridDispatch.activeStart[0], true);
  view.setUint32(148, activeGridDispatch.activeStart[1], true);
  view.setUint32(152, activeGridDispatch.activeStart[2], true);
  view.setUint32(156, activeGridDispatch.activeCount[0], true);
  view.setUint32(160, activeGridDispatch.activeCount[1], true);
  view.setUint32(164, activeGridDispatch.activeCount[2], true);
  view.setUint32(168, activeGridDispatch.activeNodeCount, true);
  view.setUint32(172, 0, true);
  return buffer;
}

function fusedCanonicalSpatialAuthorityError(status, reason) {
  const error = new Error(`Canonical fused resident mechanics rejected: ${reason}`);
  error.code = 'ERR_CANONICAL_SPATIAL_AUTHORITY_REJECTED';
  error.status = status;
  return error;
}

export function assertCanonicalSpatialMechanicalProposalGenerationRecord(ctx, {
  device,
  generation,
  selectedLevel
} = {}) {
  if (
    typeof selectedLevel !== 'number'
    || !Number.isInteger(selectedLevel)
    || selectedLevel < -0x8000_0000
    || selectedLevel > 0x7fff_ffff
  ) {
    throw fusedCanonicalSpatialAuthorityError(
      'canonical-spatial-selected-level-rejected',
      'an exact i32 selected Schroeder level is required'
    );
  }
  const execution = generation?.execution || null;
  const directoryV2 = execution?.schema === ULG_SCHROEDER_SPATIAL_EPOCH_V2_SCHEMA
    && execution?.abiVersion === SCHROEDER_SPATIAL_EPOCH_V2_VERSION
    && execution?.reverseEncoding
      === SCHROEDER_SPATIAL_EPOCH_V2_REVERSE_CELL_PLUS_ONE;
  const activeSourceView = directoryV2
    ? (generation?.activeSourceView ?? execution?.activeSourceView ?? null)
    : null;
  const directoryBuffer = execution?.directoryBuffer || null;
  const evidenceBuffer = execution?.evidenceBuffer || null;
  const directoryMismatch = directoryBuffer
    ? webGpuDeviceMismatchInfo({ buffer: directoryBuffer, device })
    : { mismatch: false };
  const evidenceMismatch = evidenceBuffer
    ? webGpuDeviceMismatchInfo({ buffer: evidenceBuffer, device })
    : { mismatch: false };
  const evidenceBufferTooSmall = Number.isFinite(Number(evidenceBuffer?.size))
    && Number(evidenceBuffer.size) < SCHROEDER_SPATIAL_EPOCH_WITH_MECHANICS_EVIDENCE_BYTES;
  const overlayRejected = generation?.source?.phaseVolumeAssignmentOverlayEnabled === true;
  let activeSourceRejected = false;
  if (directoryV2) {
    let activeSourceAdmission = { admitted: false };
    try {
      activeSourceAdmission = validateSchroederSpatialActiveSourceViewDescriptor(
        activeSourceView,
        {
          physicalSourceCount: execution?.physicalSourceCount,
          physicalSourceCapacity: execution?.physicalSourceCapacity,
          activeSourceCapacity: execution?.activeSourceCapacity,
          sourceBuffer: execution?.sourceBuffer,
          activeSourceViewBuffer: execution?.activeSourceViewBuffer,
          generationId: execution?.generationId,
          deviceOrdinal: execution?.deviceOrdinal,
          laneOrdinal: execution?.laneOrdinal,
          leaseToken: execution?.leaseToken,
          sourceFamilyId: execution?.sourceFamilyId,
          storageGeneration: execution?.storageGeneration,
          physicsTick: execution?.physicsTick,
          physicsSubstep: execution?.physicsSubstep,
          positionEpoch: execution?.positionEpoch,
          topologyEpoch: execution?.topologyEpoch,
          chartEpoch: execution?.chartEpoch,
          levelEpoch: execution?.levelEpoch,
          supportEpoch: execution?.supportEpoch,
          buildOrdinal: execution?.buildOrdinal
        }
      );
    } catch {
      activeSourceAdmission = { admitted: false };
    }
    activeSourceRejected = activeSourceAdmission.admitted !== true
      || generation?.activeSourceViewRuntime !== activeSourceView?.ownerRuntime
      || activeSourceView?.ownerRuntime?.isExecutionSubmitted?.(activeSourceView)
        !== true
      || execution?.activeSourceView !== activeSourceView
      || execution?.activeSourceViewBuffer
        !== activeSourceView?.activeSourceViewBuffer;
  }
  const schemaRejected = generation?.schema
      !== ctx.SCHROEDER_SPATIAL_EPOCH_GENERATION_SCHEMA
    || (
      execution?.schema !== ctx.SCHROEDER_SPATIAL_EPOCH_SCHEMA
      && !directoryV2
    )
    || activeSourceRejected;
  const queryProfileRejected = execution?.sourceAdapterId
      !== SCHROEDER_SPATIAL_SOURCE_ADAPTER_EXACT_NEAR_QUERY
    || execution?.exactNearQueryProfile?.ready !== true
    || execution?.queryGeometryEvidence !== execution.exactNearQueryProfile;
  const released = execution?.released === true;
  const status = directoryMismatch.mismatch || evidenceMismatch.mismatch
    ? 'canonical-spatial-directory-rejected-device'
    : (evidenceBufferTooSmall
        ? 'canonical-spatial-directory-rejected-evidence-capacity'
        : (overlayRejected
            ? 'canonical-spatial-directory-rejected-overlay-authority'
            : (schemaRejected
                ? 'canonical-spatial-directory-rejected-schema'
                : (queryProfileRejected
                    ? 'canonical-spatial-directory-rejected-query-geometry'
                    : (released
                        ? 'canonical-spatial-directory-rejected-released-generation'
                        : null)))));
  if (
    status
    || generation?.selected !== true
    || generation?.ready !== true
    || execution?.submitPerformed !== true
    || !directoryBuffer
    || !evidenceBuffer
  ) {
    const resolvedStatus = status
      || 'canonical-spatial-directory-requested-but-unavailable';
    throw fusedCanonicalSpatialAuthorityError(
      resolvedStatus,
      `spatial authority was rejected before proposal submission: ${resolvedStatus}`
    );
  }
  return true;
}

export function createFusedSchroederLevelAssignmentBindingRecord(ctx, {
  device,
  schroederLevelAssignment = null,
  schroederSelectedLevel = null,
  canonicalSpatialAuthority = false,
  schroederSpatialDirectory = null,
  observeCanonicalSpatialAuthority = false,
  labelPrefix = 'ulg-mls-mpm-fused'
} = {}) {
  if (canonicalSpatialAuthority === true) {
    if (
      typeof schroederSelectedLevel !== 'number'
      || !Number.isInteger(schroederSelectedLevel)
      || schroederSelectedLevel < -0x8000_0000
      || schroederSelectedLevel > 0x7fff_ffff
    ) {
      throw fusedCanonicalSpatialAuthorityError(
        'canonical-spatial-selected-level-rejected',
        'an exact i32 selected Schroeder level is required'
      );
    }
    const selectedLevel = schroederSelectedLevel;
    const buffer = schroederSpatialDirectory?.evidenceBuffer ?? null;
    if (!buffer) {
      throw fusedCanonicalSpatialAuthorityError(
        'canonical-spatial-directory-rejected-evidence-capacity',
        'generation-owned authority evidence storage is required'
      );
    }
    return {
      enabled: true,
      selectedLevel,
      assignmentStrideFloats: ctx.SCHROEDER_LEVEL_ASSIGNMENT_FLOATS,
      assignmentBuffer: buffer,
      ownsAssignmentBuffer: false,
      retainedAssignmentBuffer: false,
      assignmentBufferByteLength: 0,
      assignmentBufferSource: null,
      authorityBindingBuffer: buffer,
      authorityBindingMode: 'canonical-spatial-epoch',
      oldLevelAssignmentLookupRemoved: true,
      spatialEvidenceEnabled: observeCanonicalSpatialAuthority === true,
      spatialEvidenceBufferByteLength: SCHROEDER_MECHANICS_SPATIAL_AUTHORITY_EVIDENCE_BYTES
    };
  }
  const selectedLevel = Math.round(ctx.finiteNumber(
    schroederSelectedLevel ?? schroederLevelAssignment?.selectedLevel,
    0
  ));
  const assignmentStrideFloats = Math.max(1, Math.round(ctx.finiteNumber(
    schroederLevelAssignment?.assignmentStrideFloats,
    ctx.SCHROEDER_LEVEL_ASSIGNMENT_FLOATS
  )));
  if (assignmentStrideFloats !== ctx.SCHROEDER_LEVEL_ASSIGNMENT_FLOATS) {
    throw new RangeError('Fused resident mechanics Schroeder filtering requires the current level-assignment row layout');
  }
  if (!schroederLevelAssignment) {
    const buffer = ctx.sharedZeroPlaceholderBuffer(
      device,
      `${labelPrefix}-empty-schroeder-level-assignments`,
      ctx.SCHROEDER_LEVEL_ASSIGNMENT_FLOATS * Float32Array.BYTES_PER_ELEMENT,
      ctx.GPU_BUFFER_USAGE.STORAGE | ctx.GPU_BUFFER_USAGE.COPY_DST
    );
    return {
      enabled: false,
      selectedLevel: 0,
      assignmentStrideFloats,
      assignmentBuffer: buffer,
      // Shared per device now, so destroying it would pull the binding out
      // from under every later substep. Only the dummy row is shared; the
      // uploaded assignment buffer below is still owned per call.
      ownsAssignmentBuffer: false,
      retainedAssignmentBuffer: false,
      assignmentBufferByteLength: ctx.SCHROEDER_LEVEL_ASSIGNMENT_FLOATS * Float32Array.BYTES_PER_ELEMENT,
      assignmentBufferSource: 'dummy-schroeder-level-assignment-row',
      authorityBindingBuffer: buffer,
      authorityBindingMode: 'precanonical-unfiltered',
      oldLevelAssignmentLookupRemoved: false,
      spatialEvidenceEnabled: false,
      spatialEvidenceBufferByteLength: 0
    };
  }
  const retainedBuffer = schroederLevelAssignment.assignmentBuffer ?? schroederLevelAssignment.buffer ?? null;
  if (retainedBuffer) {
    return {
      enabled: true,
      selectedLevel,
      assignmentStrideFloats,
      assignmentBuffer: retainedBuffer,
      ownsAssignmentBuffer: false,
      retainedAssignmentBuffer: true,
      assignmentBufferByteLength: schroederLevelAssignment.assignmentBufferByteLength
        ?? schroederLevelAssignment.assignmentByteLength
        ?? 0,
      assignmentBufferSource: 'retained-schroeder-level-assignment-buffer',
      authorityBindingBuffer: retainedBuffer,
      authorityBindingMode: 'precanonical-level-assignment',
      oldLevelAssignmentLookupRemoved: false,
      spatialEvidenceEnabled: false,
      spatialEvidenceBufferByteLength: 0
    };
  }
  const assignments = schroederLevelAssignment.assignments instanceof Float32Array
    ? schroederLevelAssignment.assignments
    : null;
  if (assignments) {
    const buffer = ctx.writeGpuBuffer(
      device,
      `${labelPrefix}-schroeder-level-assignments-upload`,
      assignments,
      ctx.GPU_BUFFER_USAGE.STORAGE | ctx.GPU_BUFFER_USAGE.COPY_DST
    );
    return {
      enabled: true,
      selectedLevel,
      assignmentStrideFloats,
      assignmentBuffer: buffer,
      ownsAssignmentBuffer: true,
      retainedAssignmentBuffer: false,
      assignmentBufferByteLength: assignments.byteLength,
      assignmentBufferSource: 'uploaded-schroeder-level-assignment-rows',
      authorityBindingBuffer: buffer,
      authorityBindingMode: 'precanonical-level-assignment',
      oldLevelAssignmentLookupRemoved: false,
      spatialEvidenceEnabled: false,
      spatialEvidenceBufferByteLength: 0
    };
  }
  throw new TypeError('Fused resident mechanics Schroeder filtering requires retained assignment buffer or assignment rows');
}

export function fusedSchroederLevelFilterMetadataRecord(ctx, filter = null) {
  return {
    enabled: filter?.enabled === true,
    selectedLevel: filter?.enabled === true ? filter.selectedLevel : null,
    assignmentStrideFloats: filter?.assignmentStrideFloats ?? ctx.SCHROEDER_LEVEL_ASSIGNMENT_FLOATS,
    retainedAssignmentBuffer: filter?.retainedAssignmentBuffer === true,
    assignmentBufferByteLength: filter?.assignmentBufferByteLength ?? 0,
    assignmentBufferSource: filter?.assignmentBufferSource ?? null,
    authorityBindingMode: filter?.authorityBindingMode ?? 'precanonical-unfiltered',
    oldLevelAssignmentLookupRemoved: filter?.oldLevelAssignmentLookupRemoved === true,
    spatialEvidenceEnabled: filter?.spatialEvidenceEnabled === true,
    spatialEvidenceBufferByteLength: filter?.spatialEvidenceBufferByteLength ?? 0
  };
}

export function resolveFusedSchroederMechanicsLevelView(
  schroederSpatialEpochGeneration,
  selectedLevel
) {
  const mechanicsLevelViews = Array.isArray(
    schroederSpatialEpochGeneration?.mechanicsLevelViews
  )
    ? schroederSpatialEpochGeneration.mechanicsLevelViews
    : [];
  if (mechanicsLevelViews.length > 0) {
    const normalizedSelectedLevel = Number(selectedLevel);
    const matched = mechanicsLevelViews.find((entry) => (
      Number.isInteger(normalizedSelectedLevel)
      && Number(entry?.selectedLevel) === normalizedSelectedLevel
    )) || null;
    // The historical top-level aliases point at the first compact level. They
    // remain valid for a one-level generation only; using them for a missing
    // level in a two-level generation would silently bind the wrong field.
    const resolved = matched || (
      mechanicsLevelViews.length === 1 ? mechanicsLevelViews[0] : null
    );
    return {
      mechanicsView: resolved?.mechanicsView || null,
      mechanicsViewRuntime: resolved?.mechanicsViewRuntime || null,
      mechanicsViewPublished: resolved
        ? Boolean(resolved.mechanicsView || resolved.mechanicsViewRuntime)
        : mechanicsLevelViews.some((entry) => Boolean(
            entry?.mechanicsView || entry?.mechanicsViewRuntime
          )),
      mechanicsFieldView: resolved?.mechanicsFieldView || null,
      mechanicsFieldViewRuntime: resolved?.mechanicsFieldViewRuntime || null,
      mechanicsFieldViewPublished: resolved
        ? Boolean(
            resolved.mechanicsFieldView || resolved.mechanicsFieldViewRuntime
          )
        : mechanicsLevelViews.some((entry) => Boolean(
            entry?.mechanicsFieldView || entry?.mechanicsFieldViewRuntime
          )),
      mechanicsLevelViewCount: mechanicsLevelViews.length,
      matchedSelectedLevel: matched?.selectedLevel ?? null,
      source: matched
        ? 'generation-mechanics-level-view-exact-match'
        : (resolved
            ? 'generation-mechanics-level-view-one-level-alias'
            : 'generation-mechanics-level-view-missing-exact-match')
    };
  }
  const mechanicsView = schroederSpatialEpochGeneration?.mechanicsView || null;
  const mechanicsViewRuntime =
    schroederSpatialEpochGeneration?.mechanicsViewRuntime || null;
  const mechanicsFieldView =
    schroederSpatialEpochGeneration?.mechanicsFieldView || null;
  const mechanicsFieldViewRuntime =
    schroederSpatialEpochGeneration?.mechanicsFieldViewRuntime || null;
  return {
    mechanicsView,
    mechanicsViewRuntime,
    mechanicsViewPublished: Boolean(mechanicsView || mechanicsViewRuntime),
    mechanicsFieldView,
    mechanicsFieldViewRuntime,
    mechanicsFieldViewPublished: Boolean(
      mechanicsFieldView || mechanicsFieldViewRuntime
    ),
    mechanicsLevelViewCount: mechanicsView || mechanicsFieldView ? 1 : 0,
    matchedSelectedLevel:
      mechanicsView?.selectedLevel ?? mechanicsFieldView?.selectedLevel ?? null,
    source: mechanicsView || mechanicsFieldView
      ? 'generation-one-level-top-level-alias'
      : 'generation-mechanics-level-view-not-published'
  };
}

export function createFusedSchroederActiveNodeBindingRecord(ctx, {
  device,
  schroederSpatialEpochGeneration = null,
  canonicalSpatialRequired = false,
  gridSpec = null,
  selectedLevel = null,
  particleStateBuffer = null,
  particleIdentityBuffer = null,
  canonicalParticleContinuation = null,
  // Explicit consumer gate for the compact mechanics view. When false the
  // binding presents the plain canonical V1 directory route (full-grid
  // geometry, generation-owned evidence buffer) even when the generation
  // published a compact view; the field/active-source sub-modes derive
  // from the view and turn off with it.
  consumeCompactMechanicsView = true,
  labelPrefix = 'ulg-mls-mpm-fused'
} = {}) {
  const execution = schroederSpatialEpochGeneration?.execution || null;
  const directoryV2 = execution?.schema === ULG_SCHROEDER_SPATIAL_EPOCH_V2_SCHEMA
    && execution?.abiVersion === SCHROEDER_SPATIAL_EPOCH_V2_VERSION
    && execution?.reverseEncoding
      === SCHROEDER_SPATIAL_EPOCH_V2_REVERSE_CELL_PLUS_ONE;
  const activeSourceView = directoryV2
    ? (
        schroederSpatialEpochGeneration?.activeSourceView
        ?? execution?.activeSourceView
        ?? null
      )
    : null;
  const directoryBuffer = execution?.directoryBuffer || null;
  const evidenceBuffer = execution?.evidenceBuffer || null;
  const activeSourceBuffer = activeSourceView?.activeSourceViewBuffer ?? null;
  const mechanicsLevelView = resolveFusedSchroederMechanicsLevelView(
    schroederSpatialEpochGeneration,
    selectedLevel
  );
  const {
    mechanicsView,
    mechanicsViewRuntime,
    mechanicsViewPublished,
    mechanicsFieldView,
    mechanicsFieldViewRuntime,
    mechanicsFieldViewPublished
  } = mechanicsLevelView;
  const directoryDeviceMismatch = directoryBuffer
    ? webGpuDeviceMismatchInfo({ buffer: directoryBuffer, device })
    : { mismatch: false, sourceDeviceId: null, consumerDeviceId: null };
  const evidenceDeviceMismatch = evidenceBuffer
    ? webGpuDeviceMismatchInfo({ buffer: evidenceBuffer, device })
    : { mismatch: false, sourceDeviceId: null, consumerDeviceId: null };
  const activeSourceDeviceMismatch = activeSourceBuffer
    ? webGpuDeviceMismatchInfo({ buffer: activeSourceBuffer, device })
    : { mismatch: false, sourceDeviceId: null, consumerDeviceId: null };
  const deviceMismatch = directoryDeviceMismatch.mismatch
    ? directoryDeviceMismatch
    : (evidenceDeviceMismatch.mismatch
        ? evidenceDeviceMismatch
        : activeSourceDeviceMismatch);
  const evidenceBufferTooSmall = Number.isFinite(Number(evidenceBuffer?.size))
    && Number(evidenceBuffer.size) < SCHROEDER_SPATIAL_EPOCH_WITH_MECHANICS_EVIDENCE_BYTES;
  const continuationStateAdmitted = canonicalParticleContinuation != null
    && canonicalParticleContinuation?.macroAuthority?.generation
      === schroederSpatialEpochGeneration
    && validateSchroederCanonicalParticleContinuation(
      device,
      canonicalParticleContinuation,
      {
        macroAuthority: canonicalParticleContinuation.macroAuthority,
        stateBuffer: particleStateBuffer,
        identityBuffer: particleIdentityBuffer
      }
    );
  let mechanicsViewAdmission = null;
  let mechanicsViewDeviceMismatch = { mismatch: false, sourceDeviceId: null, consumerDeviceId: null };
  let mechanicsViewOwnerAdmitted = false;
  let mechanicsViewShapeAdmitted = false;
  let mechanicsFieldViewAdmission = null;
  let mechanicsFieldViewDeviceMismatch = {
    mismatch: false,
    sourceDeviceId: null,
    consumerDeviceId: null
  };
  let mechanicsFieldViewOwnerAdmitted = false;
  let mechanicsFieldViewShapeAdmitted = false;
  let activeSourceAdmission = null;
  let activeSourceOwnerAdmitted = !directoryV2;
  if (directoryV2) {
    try {
      activeSourceAdmission = validateSchroederSpatialActiveSourceViewDescriptor(
        activeSourceView,
        {
          physicalSourceCount: execution?.physicalSourceCount,
          physicalSourceCapacity: execution?.physicalSourceCapacity,
          activeSourceCapacity: execution?.activeSourceCapacity,
          sourceBuffer: execution?.sourceBuffer,
          activeSourceViewBuffer: execution?.activeSourceViewBuffer,
          generationId: execution?.generationId,
          deviceOrdinal: execution?.deviceOrdinal,
          laneOrdinal: execution?.laneOrdinal,
          leaseToken: execution?.leaseToken,
          sourceFamilyId: execution?.sourceFamilyId,
          storageGeneration: execution?.storageGeneration,
          physicsTick: execution?.physicsTick,
          physicsSubstep: execution?.physicsSubstep,
          positionEpoch: execution?.positionEpoch,
          topologyEpoch: execution?.topologyEpoch,
          chartEpoch: execution?.chartEpoch,
          levelEpoch: execution?.levelEpoch,
          supportEpoch: execution?.supportEpoch,
          buildOrdinal: execution?.buildOrdinal
        }
      );
      activeSourceOwnerAdmitted =
        schroederSpatialEpochGeneration?.activeSourceViewRuntime
          === activeSourceView?.ownerRuntime
        && activeSourceView?.ownerRuntime?.ownsExecution?.(activeSourceView)
          === true
        && activeSourceView?.ownerRuntime?.isExecutionSubmitted?.(
          activeSourceView
        ) === true
        && execution?.activeSourceView === activeSourceView
        && execution?.activeSourceViewBuffer === activeSourceBuffer;
    } catch {
      activeSourceOwnerAdmitted = false;
    }
  }
  if (mechanicsViewPublished) {
    mechanicsViewDeviceMismatch = mechanicsView?.mechanicsViewBuffer
      ? webGpuDeviceMismatchInfo({ buffer: mechanicsView.mechanicsViewBuffer, device })
      : mechanicsViewDeviceMismatch;
    mechanicsViewAdmission = validateSchroederSpatialMechanicsViewDescriptor(
      mechanicsView,
      {
        generationId: execution?.generationId,
        deviceOrdinal: execution?.deviceOrdinal,
        laneOrdinal: execution?.laneOrdinal,
        leaseToken: execution?.leaseToken,
        sourceFamilyId: execution?.sourceFamilyId,
        storageGeneration: execution?.storageGeneration,
        physicsTick: execution?.physicsTick,
        physicsSubstep: execution?.physicsSubstep,
        positionEpoch: execution?.positionEpoch,
        topologyEpoch: execution?.topologyEpoch,
        chartEpoch: execution?.chartEpoch,
        levelEpoch: execution?.levelEpoch,
        supportEpoch: execution?.supportEpoch,
        sourceCount: execution?.sourceCount,
        physicalSourceCount: execution?.physicalSourceCount
          ?? execution?.sourceCount,
        sourceRowLayoutId: execution?.sourceRowLayoutId,
        ...(directoryV2 ? {
          directorySchema: ULG_SCHROEDER_SPATIAL_EPOCH_V2_SCHEMA,
          directoryAbiVersion:
            SCHROEDER_SPATIAL_MECHANICS_VIEW_DIRECTORY_VERSION_V2,
          sourceAuthorityVersion:
            SCHROEDER_SPATIAL_MECHANICS_VIEW_DIRECTORY_VERSION_V2,
          sourceWorkIdentity:
            SCHROEDER_SPATIAL_MECHANICS_VIEW_ACTIVE_WORK_IDENTITY
        } : {}),
        selectedLevel,
        gridNodeCount: gridSpec?.gridNodeCount,
        gridDims: gridSpec?.gridDims,
        gridShift: gridSpec?.shift,
        gridSpacingM: Math.fround(Number(gridSpec?.gridSpacingM))
      }
    );
    try {
      mechanicsViewOwnerAdmitted = mechanicsViewRuntime === mechanicsView?.ownerRuntime
        && mechanicsViewRuntime?.ownsExecution?.(mechanicsView) === true
        && mechanicsViewRuntime?.isExecutionSubmitted?.(mechanicsView) === true
        && schroederSpatialEpochGeneration?.runtime === execution?.ownerRuntime
        && schroederSpatialEpochGeneration?.runtime?.ownsExecution?.(execution) === true
        && schroederSpatialEpochGeneration?.runtime?.isExecutionSubmitted?.(execution)
          === true;
    } catch {
      mechanicsViewOwnerAdmitted = false;
    }
    const expectedByteLength = Number(mechanicsView?.layout?.byteLength);
    const expectedCapacityWords = SCHROEDER_SPATIAL_MECHANICS_VIEW_NODE_OFFSET_WORDS
      + Math.max(0, Math.floor(ctx.finiteNumber(gridSpec?.gridNodeCount, 0)));
    mechanicsViewShapeAdmitted = mechanicsView?.schema
        === ULG_SCHROEDER_SPATIAL_MECHANICS_VIEW_SCHEMA
      && mechanicsView?.sourceBuffer === execution?.sourceBuffer
      && (
        schroederSpatialEpochGeneration?.source?.sourceStateBuffer
          === particleStateBuffer
        || continuationStateAdmitted
      )
      && mechanicsView?.directoryBuffer === directoryBuffer
      && (!directoryV2 || (
        mechanicsView?.spatialExecution === execution
        && mechanicsView?.activeSourceView === activeSourceView
        && mechanicsView?.activeSourceViewBuffer === activeSourceBuffer
        && mechanicsView?.activeSourceCountAuthority
          === execution?.activeSourceCountAuthority
      ))
      && mechanicsView?.mechanicsViewBuffer === mechanicsView?.indirectDispatchBuffer
      && mechanicsView?.indirectDispatchOffsetBytes
        === SCHROEDER_SPATIAL_MECHANICS_VIEW_DISPATCH_OFFSET_WORDS * Uint32Array.BYTES_PER_ELEMENT
      && mechanicsView?.completionOrdinal === execution?.buildOrdinal
      && mechanicsView?.layout?.nodeOffsetWords
        === SCHROEDER_SPATIAL_MECHANICS_VIEW_NODE_OFFSET_WORDS
      && mechanicsView?.layout?.headerOffsetWords
        === SCHROEDER_SPATIAL_MECHANICS_VIEW_HEADER_OFFSET_WORDS
      && mechanicsView?.layout?.headerWords
        === SCHROEDER_SPATIAL_MECHANICS_VIEW_HEADER_WORDS
      && mechanicsView?.layout?.dispatchOffsetWords
        === SCHROEDER_SPATIAL_MECHANICS_VIEW_DISPATCH_OFFSET_WORDS
      && mechanicsView?.layout?.nodeCapacity === gridSpec?.gridNodeCount
      && mechanicsView?.layout?.occupancyWordCount
        === Math.ceil(Math.max(0, ctx.finiteNumber(gridSpec?.gridNodeCount, 0)) / 32)
      && mechanicsView?.layout?.wordLength === expectedCapacityWords
      && Number.isSafeInteger(expectedByteLength)
      && expectedByteLength === expectedCapacityWords * Uint32Array.BYTES_PER_ELEMENT
      && (!Number.isFinite(Number(mechanicsView?.mechanicsViewBuffer?.size))
        || Number(mechanicsView.mechanicsViewBuffer.size) >= expectedByteLength);
  }
  if (mechanicsFieldViewPublished) {
    const fieldViewDeviceMismatch = mechanicsFieldView?.fieldViewBuffer
      ? webGpuDeviceMismatchInfo({ buffer: mechanicsFieldView.fieldViewBuffer, device })
      : mechanicsFieldViewDeviceMismatch;
    const stableOrderDeviceMismatch = mechanicsFieldView?.stableCandidateOrderBuffer
      ? webGpuDeviceMismatchInfo({
          buffer: mechanicsFieldView.stableCandidateOrderBuffer,
          device
        })
      : mechanicsFieldViewDeviceMismatch;
    mechanicsFieldViewDeviceMismatch = fieldViewDeviceMismatch.mismatch
      ? fieldViewDeviceMismatch
      : stableOrderDeviceMismatch;
    mechanicsFieldViewAdmission = validateSchroederSpatialMechanicsFieldViewDescriptor(
      mechanicsFieldView,
      {
        generationId: execution?.generationId,
        deviceOrdinal: execution?.deviceOrdinal,
        laneOrdinal: execution?.laneOrdinal,
        leaseToken: execution?.leaseToken,
        sourceFamilyId: execution?.sourceFamilyId,
        storageGeneration: execution?.storageGeneration,
        physicsTick: execution?.physicsTick,
        physicsSubstep: execution?.physicsSubstep,
        positionEpoch: execution?.positionEpoch,
        topologyEpoch: execution?.topologyEpoch,
        chartEpoch: execution?.chartEpoch,
        levelEpoch: execution?.levelEpoch,
        supportEpoch: execution?.supportEpoch,
        completionOrdinal: execution?.buildOrdinal,
        sourceCount: execution?.sourceCount,
        physicalSourceCount: execution?.physicalSourceCount
          ?? execution?.sourceCount,
        sourceRowLayoutId: execution?.sourceRowLayoutId,
        identityStrideWords: SPH_GPU_PARTICLE_IDENTITY_UINTS,
        selectedLevel,
        gridNodeCount: gridSpec?.gridNodeCount,
        gridDims: gridSpec?.gridDims,
        gridShift: gridSpec?.shift,
        gridSpacingM: Math.fround(Number(gridSpec?.gridSpacingM))
      }
    );
    try {
      mechanicsFieldViewOwnerAdmitted =
        mechanicsFieldViewRuntime === mechanicsFieldView?.ownerRuntime
        && mechanicsFieldViewRuntime?.ownsExecution?.(mechanicsFieldView) === true
        && mechanicsFieldViewRuntime?.isExecutionSubmitted?.(mechanicsFieldView) === true;
    } catch {
      mechanicsFieldViewOwnerAdmitted = false;
    }
    const fieldLayout = mechanicsFieldView?.layout || null;
    const expectedFieldByteLength = Number(fieldLayout?.byteLength);
    mechanicsFieldViewShapeAdmitted =
      mechanicsFieldView?.schema
        === ULG_SCHROEDER_SPATIAL_MECHANICS_FIELD_VIEW_SCHEMA
      && mechanicsFieldView?.sourceBuffer === execution?.sourceBuffer
      && mechanicsFieldView?.identityBuffer === particleIdentityBuffer
      && mechanicsFieldView?.parentMechanicsView === mechanicsView
      && (!directoryV2 || (
        mechanicsFieldView?.sourceAuthorityVersion
          === SCHROEDER_SPATIAL_MECHANICS_FIELD_SOURCE_AUTHORITY_V2
        && mechanicsFieldView?.spatialExecution === execution
        && mechanicsFieldView?.directoryBuffer === directoryBuffer
        && mechanicsFieldView?.activeSourceView === activeSourceView
        && mechanicsFieldView?.activeSourceViewBuffer === activeSourceBuffer
        && mechanicsFieldView?.activeSourceCountAuthority
          === execution?.activeSourceCountAuthority
        && mechanicsFieldView?.candidateCount === null
        && mechanicsFieldView?.stableCandidateOrderCount === null
        && mechanicsFieldView?.stableCandidateOrderCountAuthority?.buffer
          === activeSourceBuffer
        && mechanicsFieldView?.stableCandidateOrderCountAuthority?.offsetWords
          === 43
      ))
      && mechanicsFieldView?.fieldViewBuffer === mechanicsFieldView?.indirectDispatchBuffer
      && mechanicsFieldView?.indirectDispatchOffsetBytes
        === SCHROEDER_SPATIAL_MECHANICS_FIELD_VIEW_DISPATCH_OFFSET_WORDS
          * Uint32Array.BYTES_PER_ELEMENT
      && fieldLayout?.headerWords
        === SCHROEDER_SPATIAL_MECHANICS_FIELD_VIEW_HEADER_WORDS
      && fieldLayout?.sourceCapacity >= execution?.sourceCount
      && fieldLayout?.fieldCapacity >= mechanicsFieldView?.candidateCount
      && mechanicsFieldView?.stableCandidateOrderBuffer
      && mechanicsFieldView?.stableCandidateOrderCount
        === mechanicsFieldView?.candidateCount
      && mechanicsFieldView?.stableCandidateOrderPolicy
        === 'stable-radix-equal-key-preserves-particle-stencil-candidate-order'
      && mechanicsFieldView?.ownsStableCandidateOrderBuffer === false
      && (!Number.isFinite(Number(
        mechanicsFieldView?.stableCandidateOrderBuffer?.size
      )) || Number(mechanicsFieldView.stableCandidateOrderBuffer.size)
        >= mechanicsFieldView.candidateCount * Uint32Array.BYTES_PER_ELEMENT)
      && Number.isSafeInteger(expectedFieldByteLength)
      && expectedFieldByteLength === fieldLayout?.wordLength * Uint32Array.BYTES_PER_ELEMENT
      && (!Number.isFinite(Number(mechanicsFieldView?.fieldViewBuffer?.size))
        || Number(mechanicsFieldView.fieldViewBuffer.size) >= expectedFieldByteLength);
  }
  const mechanicsViewRejected = mechanicsViewPublished && (
    mechanicsViewAdmission?.admitted !== true
    || mechanicsViewDeviceMismatch.mismatch
    || !mechanicsViewOwnerAdmitted
    || !mechanicsViewShapeAdmitted
  );
  const mechanicsFieldViewRejected = mechanicsFieldViewPublished && (
    mechanicsFieldViewAdmission?.admitted !== true
    || mechanicsFieldViewDeviceMismatch.mismatch
    || !mechanicsFieldViewOwnerAdmitted
    || !mechanicsFieldViewShapeAdmitted
  );
  const activeSourceRejected = directoryV2 && (
    activeSourceAdmission?.admitted !== true
    || !activeSourceOwnerAdmitted
    || activeSourceDeviceMismatch.mismatch
    || !activeSourceBuffer
  );
  const schemaRejected = schroederSpatialEpochGeneration != null && (
    schroederSpatialEpochGeneration?.schema !== ctx.SCHROEDER_SPATIAL_EPOCH_GENERATION_SCHEMA
    || (
      execution?.schema !== ctx.SCHROEDER_SPATIAL_EPOCH_SCHEMA
      && !directoryV2
    )
  );
  const overlayRejected =
    schroederSpatialEpochGeneration?.source?.phaseVolumeAssignmentOverlayEnabled === true;
  const released = execution?.released === true;
  const queryProfileRejected = schroederSpatialEpochGeneration != null && (
    execution?.sourceAdapterId !== SCHROEDER_SPATIAL_SOURCE_ADAPTER_EXACT_NEAR_QUERY
    || execution?.exactNearQueryProfile?.ready !== true
    || execution?.queryGeometryEvidence !== execution?.exactNearQueryProfile
  );
  const canonicalIntent = canonicalSpatialRequired === true
    || schroederSpatialEpochGeneration?.selected === true;
  const enabled = schroederSpatialEpochGeneration?.selected === true
    && schroederSpatialEpochGeneration?.ready === true
    && !overlayRejected
    && execution?.submitPerformed === true
    && Boolean(directoryBuffer)
    && Boolean(evidenceBuffer)
    && !deviceMismatch.mismatch
    && !evidenceBufferTooSmall
    && !schemaRejected
    && !activeSourceRejected
    && !queryProfileRejected
    && !mechanicsViewRejected
    && !mechanicsFieldViewRejected
    && !released;
  if (!enabled) {
    const rejectionStatus = (() => {
      if (deviceMismatch.mismatch) {
        return 'canonical-spatial-directory-rejected-device';
      }
      if (activeSourceRejected) {
        return activeSourceAdmission?.status
          ?? 'canonical-spatial-active-source-rejected-owner';
      }
      if (mechanicsViewRejected) {
        if (mechanicsViewDeviceMismatch.mismatch) {
          return 'canonical-spatial-mechanics-view-rejected-device';
        }
        if (mechanicsViewAdmission?.admitted !== true) {
          return mechanicsViewAdmission?.status;
        }
        return mechanicsViewOwnerAdmitted
          ? 'canonical-spatial-mechanics-view-rejected-shape'
          : 'canonical-spatial-mechanics-view-rejected-owner';
      }
      if (mechanicsFieldViewRejected) {
        if (mechanicsFieldViewDeviceMismatch.mismatch) {
          return 'canonical-spatial-mechanics-field-view-rejected-device';
        }
        if (mechanicsFieldViewAdmission?.admitted !== true) {
          return mechanicsFieldViewAdmission?.status;
        }
        return mechanicsFieldViewOwnerAdmitted
          ? 'canonical-spatial-mechanics-field-view-rejected-shape'
          : 'canonical-spatial-mechanics-field-view-rejected-owner';
      }
      if (evidenceBufferTooSmall) {
        return 'canonical-spatial-directory-rejected-evidence-capacity';
      }
      if (overlayRejected) {
        return 'canonical-spatial-directory-rejected-overlay-authority';
      }
      if (schemaRejected) return 'canonical-spatial-directory-rejected-schema';
      if (queryProfileRejected) {
        return 'canonical-spatial-directory-rejected-query-geometry';
      }
      if (released) {
        return 'canonical-spatial-directory-rejected-released-generation';
      }
      return canonicalIntent
        ? 'canonical-spatial-directory-requested-but-unavailable'
        : 'canonical-spatial-directory-not-provided';
    })();
    if (canonicalIntent) {
      throw fusedCanonicalSpatialAuthorityError(
        rejectionStatus,
        `spatial authority was rejected before submission: ${rejectionStatus}`
      );
    }
    const buffer = ctx.sharedZeroPlaceholderBuffer(
      device,
      `${labelPrefix}-empty-schroeder-spatial-directory`,
      48 * Uint32Array.BYTES_PER_ELEMENT,
      ctx.GPU_BUFFER_USAGE.STORAGE | ctx.GPU_BUFFER_USAGE.COPY_DST
    );
    return {
      enabled: false,
      required: canonicalSpatialRequired === true,
      storageGeneration: 0,
      positionEpoch: 0,
      topologyEpoch: 0,
      deviceOrdinal: 0,
      laneOrdinal: 0,
      leaseToken: 0,
      sourceFamilyId: 0,
      physicsTick: 0,
      physicsSubstep: 0,
      chartEpoch: 0,
      levelEpoch: 0,
      supportEpoch: 0,
      activeNodeBuffer: buffer,
      directoryAbiVersion: SCHROEDER_SPATIAL_MECHANICS_VIEW_DIRECTORY_VERSION_V1,
      activeSourceV2Enabled: false,
      activeSourceP2gEnabled: false,
      activeSourceDenseSingleLevelEnabled: false,
      activeSourceView: null,
      activeSourceBuffer: null,
      activeSourceQueryMinLevel: null,
      activeSourceQueryMaxLevel: null,
      activeSourceCompletionOrdinal: 0,
      activeSourceActiveDispatchOffsetBytes: 0,
      evidenceBuffer: null,
      mechanicsViewEnabled: false,
      mechanicsViewBuffer: null,
      mechanicsViewIndirectDispatchBuffer: null,
      mechanicsViewIndirectDispatchOffsetBytes: 0,
      sourceRowLayoutId: 0,
      completionOrdinal: 0,
      mechanicsFieldViewEnabled: false,
      mechanicsFieldViewBuffer: null,
      mechanicsFieldViewIndirectDispatchBuffer: null,
      mechanicsFieldViewIndirectDispatchOffsetBytes: 0,
      // Shared per device; see the note on the dummy level assignments.
      ownsActiveNodeBuffer: false,
      retainedActiveNodeBuffer: false,
      activeNodeBufferByteLength: 48 * Uint32Array.BYTES_PER_ELEMENT,
      activeNodeBufferSource: 'dummy-schroeder-spatial-directory',
      evidenceBufferByteLength: 0,
      evidenceBufferSource: null,
      sourceDeviceId: deviceMismatch.sourceDeviceId,
      consumerDeviceId: deviceMismatch.consumerDeviceId,
      hostBindingAdmitted: false,
      hostBindingFallback: true,
      gpuAdmissionObserved: false,
      gpuAdmissionStatus: 'not-applicable-host-binding-fallback',
      gpuFallbackObserved: null,
      status: rejectionStatus
    };
  }
  const mechanicsViewEnabled = consumeCompactMechanicsView !== false
    && mechanicsViewPublished
    && mechanicsViewAdmission?.admitted === true
    && mechanicsViewOwnerAdmitted
    && mechanicsViewShapeAdmitted
    && !mechanicsViewDeviceMismatch.mismatch;
  const authorityEvidenceBuffer = mechanicsViewEnabled
    ? mechanicsView.mechanicsViewBuffer
    : evidenceBuffer;
  const mechanicsFieldViewEnabled = mechanicsViewEnabled
    && mechanicsFieldViewPublished
    && mechanicsFieldViewAdmission?.admitted === true
    && mechanicsFieldViewOwnerAdmitted
    && mechanicsFieldViewShapeAdmitted
    && !mechanicsFieldViewDeviceMismatch.mismatch;
  return {
    enabled: true,
    required: canonicalSpatialRequired === true,
    storageGeneration: execution.storageGeneration,
    positionEpoch: execution.positionEpoch,
    topologyEpoch: execution.topologyEpoch,
    deviceOrdinal: execution.deviceOrdinal,
    laneOrdinal: execution.laneOrdinal,
    leaseToken: execution.leaseToken,
    sourceFamilyId: execution.sourceFamilyId,
    physicsTick: execution.physicsTick,
    physicsSubstep: execution.physicsSubstep,
    chartEpoch: execution.chartEpoch,
    levelEpoch: execution.levelEpoch,
    supportEpoch: execution.supportEpoch,
    generationId: execution.generationId,
    activeNodeBuffer: directoryBuffer,
    directoryAbiVersion: directoryV2
      ? SCHROEDER_SPATIAL_MECHANICS_VIEW_DIRECTORY_VERSION_V2
      : SCHROEDER_SPATIAL_MECHANICS_VIEW_DIRECTORY_VERSION_V1,
    activeSourceV2Enabled: directoryV2,
    activeSourceP2gEnabled: directoryV2 && mechanicsFieldViewEnabled,
    activeSourceDenseSingleLevelEnabled: directoryV2
      && mechanicsViewEnabled
      && Number.isInteger(activeSourceView?.queryMinLevel)
      && activeSourceView.queryMinLevel === selectedLevel
      && activeSourceView.queryMaxLevel === selectedLevel
      && execution?.queryMinLevel === selectedLevel
      && execution?.queryMaxLevel === selectedLevel,
    activeSourceView: directoryV2 ? activeSourceView : null,
    activeSourceBuffer: directoryV2 ? activeSourceBuffer : null,
    activeSourceQueryMinLevel: directoryV2
      ? activeSourceView.queryMinLevel
      : null,
    activeSourceQueryMaxLevel: directoryV2
      ? activeSourceView.queryMaxLevel
      : null,
    activeSourceCompletionOrdinal: directoryV2
      ? activeSourceView.buildOrdinal
      : 0,
    activeSourceActiveDispatchOffsetBytes: directoryV2
      ? activeSourceView.activeDispatchOffsetBytes
      : 0,
    activeSourceCandidateDispatchOffsetBytes: directoryV2
      ? activeSourceView.candidateDispatchOffsetBytes
      : 0,
    activeSourcePhysicalDispatchOffsetBytes: directoryV2
      ? activeSourceView.physicalDispatchOffsetBytes
      : 0,
    activeSourcePhysicalCapacity: directoryV2
      ? activeSourceView.physicalSourceCapacity
      : 0,
    activeSourceActiveCapacity: directoryV2
      ? activeSourceView.activeSourceCapacity
      : 0,
    activeSourceViewWordLength: directoryV2
      ? activeSourceView.layout.wordLength
      : 0,
    activeSourceActiveToPhysicalOffsetWords: directoryV2
      ? activeSourceView.layout.activeToPhysicalOffsetWords
      : 0,
    activeSourcePhysicalToActiveOffsetWords: directoryV2
      ? activeSourceView.layout.physicalToActiveOffsetWords
      : 0,
    activeSourceFingerprint: directoryV2
      ? activeSourceView.sourceFingerprint
      : 0,
    activeSourceDispatchXLimit: directoryV2
      ? activeSourceView.layout?.dispatchXLimit
        ?? activeSourceView.dispatchXLimit
        ?? device?.limits?.maxComputeWorkgroupsPerDimension
        ?? 65535
      : 0,
    evidenceBuffer: authorityEvidenceBuffer,
    mechanicsViewEnabled,
    mechanicsViewExecution: mechanicsViewEnabled ? mechanicsView : null,
    mechanicsViewBuffer: mechanicsViewEnabled ? mechanicsView.mechanicsViewBuffer : null,
    mechanicsViewIndirectDispatchBuffer: mechanicsViewEnabled
      ? mechanicsView.indirectDispatchBuffer
      : null,
    mechanicsViewIndirectDispatchOffsetBytes: mechanicsViewEnabled
      ? mechanicsView.indirectDispatchOffsetBytes
      : 0,
    mechanicsViewNodeCapacity: mechanicsViewEnabled ? mechanicsView.nodeCapacity : 0,
    mechanicsViewByteLength: mechanicsViewEnabled ? mechanicsView.layout.byteLength : 0,
    sourceRowLayoutId: mechanicsViewEnabled ? mechanicsView.sourceRowLayoutId : 0,
    completionOrdinal: mechanicsViewEnabled ? mechanicsView.completionOrdinal : 0,
    mechanicsFieldViewEnabled,
    mechanicsFieldViewExecution: mechanicsFieldViewEnabled
      ? mechanicsFieldView
      : null,
    mechanicsFieldViewBuffer: mechanicsFieldViewEnabled
      ? mechanicsFieldView.fieldViewBuffer
      : null,
    mechanicsFieldViewIndirectDispatchBuffer: mechanicsFieldViewEnabled
      ? mechanicsFieldView.indirectDispatchBuffer
      : null,
    mechanicsFieldViewIndirectDispatchOffsetBytes: mechanicsFieldViewEnabled
      ? mechanicsFieldView.indirectDispatchOffsetBytes
      : 0,
    mechanicsFieldViewByteLength: mechanicsFieldViewEnabled
      ? mechanicsFieldView.layout.byteLength
      : 0,
    mechanicsFieldViewLayout: mechanicsFieldViewEnabled
      ? mechanicsFieldView.layout
      : null,
    mechanicsFieldSourceDispatchWorkgroups: mechanicsFieldViewEnabled
      ? mechanicsFieldView.sourceDispatchWorkgroups
      : null,
    mechanicsFieldCandidateDispatchWorkgroups: mechanicsFieldViewEnabled
      ? mechanicsFieldView.candidateDispatchWorkgroups
      : null,
    mechanicsFieldIndirectDispatchDimensions:
      mechanicsFieldViewEnabled ? 2 : 0,
    mechanicsFieldIndirectDispatchLinearization:
      mechanicsFieldViewEnabled
        ? 'linearGroup=workgroup.x+workgroup.y*dispatchX'
        : null,
    ownsActiveNodeBuffer: false,
    retainedActiveNodeBuffer: true,
    activeNodeBufferByteLength: execution.layout?.byteLength
      ?? directoryBuffer.size
      ?? 0,
    activeNodeBufferSource: 'retained-schroeder-spatial-directory',
    evidenceBufferByteLength: mechanicsViewEnabled
      ? mechanicsView.layout.byteLength
      : (execution.evidenceBufferByteLength
        ?? evidenceBuffer.size
        ?? SCHROEDER_SPATIAL_EPOCH_WITH_MECHANICS_EVIDENCE_BYTES),
    evidenceBufferSource: mechanicsViewEnabled
      ? 'generation-owned-schroeder-compact-mechanics-view-buffer'
      : 'generation-owned-schroeder-spatial-evidence-buffer',
    sourceDeviceId: deviceMismatch.sourceDeviceId,
    consumerDeviceId: deviceMismatch.consumerDeviceId,
    hostBindingAdmitted: true,
    hostBindingFallback: false,
    gpuAdmissionObserved: false,
    gpuAdmissionStatus: 'shader-validates-at-dispatch-no-host-readback',
    gpuFallbackObserved: null,
    status: mechanicsViewEnabled
      ? 'canonical-spatial-compact-mechanics-view-bound-for-grid-dispatch'
      : 'canonical-spatial-directory-bound-for-p2g-level-admission'
  };
}

export function fusedSchroederActiveNodeFilterMetadata(filter = null) {
  return {
    enabled: filter?.enabled === true,
    required: filter?.required === true,
    generationId: filter?.generationId ?? null,
    storageGeneration: filter?.storageGeneration ?? null,
    positionEpoch: filter?.positionEpoch ?? null,
    topologyEpoch: filter?.topologyEpoch ?? null,
    deviceOrdinal: filter?.deviceOrdinal ?? null,
    laneOrdinal: filter?.laneOrdinal ?? null,
    leaseToken: filter?.leaseToken ?? null,
    sourceFamilyId: filter?.sourceFamilyId ?? null,
    physicsTick: filter?.physicsTick ?? null,
    physicsSubstep: filter?.physicsSubstep ?? null,
    chartEpoch: filter?.chartEpoch ?? null,
    levelEpoch: filter?.levelEpoch ?? null,
    supportEpoch: filter?.supportEpoch ?? null,
    sourceDeviceId: filter?.sourceDeviceId ?? null,
    consumerDeviceId: filter?.consumerDeviceId ?? null,
    status: filter?.status ?? null,
    hostBindingAdmitted: filter?.hostBindingAdmitted === true,
    hostBindingFallback: filter?.hostBindingFallback === true,
    gpuAdmissionObserved: filter?.gpuAdmissionObserved === true,
    gpuAdmissionStatus: filter?.gpuAdmissionStatus ?? null,
    gpuFallbackObserved: filter?.gpuFallbackObserved ?? null,
    retainedDirectoryBuffer: filter?.retainedActiveNodeBuffer === true,
    directoryBufferByteLength: filter?.activeNodeBufferByteLength ?? 0,
    directoryBufferSource: filter?.activeNodeBufferSource ?? null,
    evidenceBufferByteLength: filter?.evidenceBufferByteLength ?? 0,
    evidenceBufferSource: filter?.evidenceBufferSource ?? null,
    directoryAbiVersion: filter?.directoryAbiVersion ?? null,
    activeSourceP2gEnabled: filter?.activeSourceP2gEnabled === true,
    activeSourceDispatchMode: filter?.activeSourceP2gEnabled === true
      ? 'gpu-authored-active-source-indirect'
      : null,
    activeSourceActiveDispatchOffsetBytes:
      filter?.activeSourceActiveDispatchOffsetBytes ?? 0,
    activeSourcePhysicalCapacity: filter?.activeSourcePhysicalCapacity ?? 0,
    activeSourceActiveCapacity: filter?.activeSourceActiveCapacity ?? 0,
    activeSourceWorkIdentity: filter?.activeSourceP2gEnabled === true
      ? 'gpu-active-ordinal-to-physical'
      : null,
    mechanicsViewEnabled: filter?.mechanicsViewEnabled === true,
    mechanicsViewNodeCapacity: filter?.mechanicsViewNodeCapacity ?? 0,
    mechanicsViewByteLength: filter?.mechanicsViewByteLength ?? 0,
    mechanicsViewIndirectDispatchOffsetBytes:
      filter?.mechanicsViewIndirectDispatchOffsetBytes ?? 0,
    mechanicsViewSourceRowLayoutId: filter?.sourceRowLayoutId ?? 0,
    mechanicsViewCompletionOrdinal: filter?.completionOrdinal ?? 0,
    mechanicsFieldViewEnabled: filter?.mechanicsFieldViewEnabled === true,
    mechanicsFieldViewByteLength: filter?.mechanicsFieldViewByteLength ?? 0,
    mechanicsFieldViewIndirectDispatchOffsetBytes:
      filter?.mechanicsFieldViewIndirectDispatchOffsetBytes ?? 0,
    mechanicsFieldViewFieldCapacity:
      filter?.mechanicsFieldViewLayout?.fieldCapacity ?? 0,
    mechanicsFieldSourceDispatchWorkgroups:
      filter?.mechanicsFieldSourceDispatchWorkgroups
        ? [...filter.mechanicsFieldSourceDispatchWorkgroups]
        : null,
    mechanicsFieldCandidateDispatchWorkgroups:
      filter?.mechanicsFieldCandidateDispatchWorkgroups
        ? [...filter.mechanicsFieldCandidateDispatchWorkgroups]
        : null,
    mechanicsFieldIndirectDispatchDimensions:
      filter?.mechanicsFieldIndirectDispatchDimensions ?? 0,
    mechanicsFieldIndirectDispatchLinearization:
      filter?.mechanicsFieldIndirectDispatchLinearization ?? null,
    retainedActiveNodeBuffer: filter?.retainedActiveNodeBuffer === true,
    activeNodeBufferByteLength: filter?.activeNodeBufferByteLength ?? 0,
    activeNodeBufferSource: filter?.activeNodeBufferSource ?? null
  };
}

function decodeCanonicalSpatialAuthorityEvidenceRecord(ctx, words, {
  particleCount,
  generationId
} = {}) {
  const layout = SCHROEDER_MECHANICS_SPATIAL_AUTHORITY_EVIDENCE_LAYOUT;
  const value = (name) => words?.[layout[name]] ?? 0;
  const expectedParticleCount = Math.max(0, Math.round(ctx.finiteNumber(particleCount, 0)));
  const expectedGenerationId = Math.max(0, Math.round(ctx.finiteNumber(generationId, 0)));
  const identityMatches = value('magic') === SCHROEDER_MECHANICS_SPATIAL_AUTHORITY_EVIDENCE_MAGIC
    && value('generationId') === expectedGenerationId;
  // The observed P2G authenticator writes stage flags into word 7: +1 for
  // the directory header check, +2 for the query-geometry check.
  const p2gAdmitted = value('p2gAttempted') === expectedParticleCount
    && value('p2gDirectoryAdmitted') === 3
    && value('p2gReverseAdmitted') === expectedParticleCount
    && value('p2gHeaderRejected') === 0
    && value('p2gReverseRejected') === 0
    && value('p2gComplete') === 1;
  const g2pAdmitted = value('g2pAttempted') === expectedParticleCount
    && value('g2pDirectoryAdmitted') === expectedParticleCount
    && value('g2pReverseAdmitted') === expectedParticleCount
    && value('g2pHeaderRejected') === 0
    && value('g2pReverseRejected') === 0
    && value('g2pComplete') === 1;
  const selectedDecisionsAgree = value('p2gSelected') === value('g2pSelected');
  const admitted = identityMatches && p2gAdmitted && g2pAdmitted && selectedDecisionsAgree;
  return {
    schema: 'peercompute.ulg.schroeder-mechanics-spatial-authority-evidence.v0',
    status: admitted
      ? 'canonical-spatial-authority-admitted'
      : 'canonical-spatial-authority-fail-closed',
    observed: true,
    admitted,
    identityMatches,
    selectedDecisionsAgree,
    expectedParticleCount,
    expectedGenerationId,
    words: Array.from(words || []),
    counters: Object.fromEntries(Object.keys(layout).map((name) => [name, value(name)]))
  };
}

export async function readCanonicalSpatialAuthorityEvidenceRecord(ctx, readbackBuffer, context) {
  await readbackBuffer.mapAsync(ctx.GPU_MAP_MODE.READ);
  try {
    const words = new Uint32Array(
      readbackBuffer.getMappedRange(0, SCHROEDER_SPATIAL_EPOCH_WITH_MECHANICS_EVIDENCE_BYTES)
    ).slice();
    return decodeCanonicalSpatialAuthorityEvidenceRecord(ctx, words, context);
  } finally {
    readbackBuffer.unmap();
  }
}

export function createFusedGridUpdateParamsArrayRecord(ctx, {
  gridSpec,
  dt,
  gravityMPerS2,
  boxDimsM,
  cflFactor,
  pressureInterfaceForceRowCount = 0,
  mechanicsFieldMutation = null
}) {
  // The mechanics-field grid-update kernels bound to this buffer read a
  // 256-byte GridUpdateParams view (A1 dispatch snapshot at bytes 240..255);
  // the zero tail leaves their direct-dispatch guard inert on this path.
  const buffer = new ArrayBuffer(ctx.FUSED_GRID_UPDATE_PARAMS_BYTES);
  const view = new DataView(buffer);
  view.setUint32(0, gridSpec.gridNodeCount, true);
  view.setUint32(4, gridSpec.gridDims[0], true);
  view.setUint32(8, gridSpec.gridDims[1], true);
  view.setUint32(12, gridSpec.gridDims[2], true);
  view.setUint32(16, gridSpec.shift, true);
  view.setUint32(20, pressureInterfaceForceRowCount, true);
  view.setUint32(24, Math.max(0, Math.round(ctx.finiteNumber(
    mechanicsFieldMutation?.expectedOrdinal,
    0
  ))), true);
  view.setUint32(28, Math.max(0, Math.round(ctx.finiteNumber(
    mechanicsFieldMutation?.outputOrdinal,
    0
  ))), true);
  view.setFloat32(32, gridSpec.gridSpacingM, true);
  view.setFloat32(36, ctx.finiteNumber(dt, 0), true);
  view.setFloat32(40, gravityMPerS2[0], true);
  view.setFloat32(44, gravityMPerS2[1], true);
  view.setFloat32(48, gravityMPerS2[2], true);
  view.setFloat32(52, boxDimsM[0], true);
  view.setFloat32(56, boxDimsM[1], true);
  view.setFloat32(60, boxDimsM[2], true);
  view.setFloat32(64, ctx.finiteNumber(cflFactor, ctx.DEFAULT_CFL_FACTOR), true);
  view.setFloat32(68, 0, true);
  view.setFloat32(72, 1, true);
  view.setFloat32(76, 1e-6, true);
  return buffer;
}

export function createFusedActiveGridUpdateParamsArrayRecord(ctx, {
  gridSpec,
  dt,
  gravityMPerS2,
  boxDimsM,
  cflFactor,
  pressureInterfaceForceRowCount = 0,
  activeGridDispatch
}) {
  const buffer = new ArrayBuffer(ctx.FUSED_GRID_UPDATE_PARAMS_BYTES);
  new Uint8Array(buffer).set(new Uint8Array(createFusedGridUpdateParamsArrayRecord(ctx, {
    gridSpec,
    dt,
    gravityMPerS2,
    boxDimsM,
    cflFactor,
    pressureInterfaceForceRowCount
  })));
  const view = new DataView(buffer);
  view.setUint32(80, activeGridDispatch.activeStart[0], true);
  view.setUint32(84, activeGridDispatch.activeStart[1], true);
  view.setUint32(88, activeGridDispatch.activeStart[2], true);
  view.setUint32(92, activeGridDispatch.activeCount[0], true);
  view.setUint32(96, activeGridDispatch.activeCount[1], true);
  view.setUint32(100, activeGridDispatch.activeCount[2], true);
  view.setUint32(104, activeGridDispatch.activeNodeCount, true);
  return buffer;
}

export function createFusedG2pParamsArrayRecord(ctx, {
  particleCount,
  gridSpec,
  dt,
  boxDimsM,
  internalPressureScale,
  liquidWallDampingAlpha = 0,
  liquidWallDampingDistanceM = 0,
  schroederLevelFilter = null,
  schroederSpatialDirectory = null,
  mechanicsFieldMutationOrdinal = null
}) {
  // Canonical mode reads the same immutable directory/reverse membership as
  // P2G. Pre-canonical mode remains an explicit assignment-row pipeline.
  const levelFilterEnabled = schroederLevelFilter?.enabled === true;
  const canonicalSpatialAuthority = schroederSpatialDirectory?.enabled === true;
  const activeSourceV2 =
    schroederSpatialDirectory?.activeSourceP2gEnabled === true;
  const buffer = new ArrayBuffer(
    activeSourceV2
      ? ctx.FUSED_ACTIVE_SOURCE_V2_G2P_PARAMS_BYTES
      : (canonicalSpatialAuthority ? ctx.FUSED_CANONICAL_G2P_PARAMS_BYTES : 80)
  );
  const view = new DataView(buffer);
  view.setUint32(0, particleCount, true);
  view.setUint32(4, gridSpec.gridNodeCount, true);
  view.setUint32(8, gridSpec.gridDims[0], true);
  view.setUint32(12, gridSpec.gridDims[1], true);
  view.setUint32(16, gridSpec.gridDims[2], true);
  view.setUint32(20, gridSpec.shift, true);
  view.setUint32(24, levelFilterEnabled ? 1 : 0, true);
  view.setInt32(28, levelFilterEnabled ? Math.round(ctx.finiteNumber(schroederLevelFilter.selectedLevel, 0)) : -1, true);
  view.setFloat32(32, gridSpec.gridSpacingM, true);
  view.setFloat32(36, gridSpec.invGridSpacingM, true);
  view.setFloat32(40, ctx.finiteNumber(dt, 0), true);
  view.setFloat32(44, boxDimsM[0], true);
  view.setFloat32(48, boxDimsM[1], true);
  view.setFloat32(52, boxDimsM[2], true);
  view.setFloat32(56, ctx.finiteNumber(internalPressureScale, 1), true);
  view.setFloat32(60, Math.min(Math.max(ctx.finiteNumber(liquidWallDampingAlpha, 0), 0), 1), true);
  view.setFloat32(64, Math.max(ctx.finiteNumber(liquidWallDampingDistanceM, 0), 0), true);
  view.setUint32(68, Math.max(1, Math.round(ctx.finiteNumber(
    schroederLevelFilter?.assignmentStrideFloats,
    ctx.SCHROEDER_LEVEL_ASSIGNMENT_FLOATS
  ))), true);
  view.setUint32(72, levelFilterEnabled ? 1 : 0, true);
  if (canonicalSpatialAuthority) {
    view.setUint32(76, 1, true);
    view.setUint32(80, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.storageGeneration,
      0
    ))), true);
    view.setUint32(84, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.positionEpoch,
      0
    ))), true);
    view.setUint32(88, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.topologyEpoch,
      0
    ))), true);
    view.setUint32(92, schroederSpatialDirectory.required === true ? 1 : 0, true);
    view.setUint32(96, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.generationId,
      0
    ))), true);
    view.setUint32(100, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.deviceOrdinal,
      0
    ))), true);
    view.setUint32(104, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.laneOrdinal,
      0
    ))), true);
    view.setUint32(108, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.leaseToken,
      0
    ))), true);
    view.setUint32(112, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.sourceFamilyId,
      0
    ))), true);
    view.setUint32(116, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.physicsTick,
      0
    ))), true);
    view.setUint32(120, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.physicsSubstep,
      0
    ))), true);
    view.setUint32(124, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.chartEpoch,
      0
    ))), true);
    view.setUint32(128, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.levelEpoch,
      0
    ))), true);
    view.setUint32(132, Math.max(0, Math.round(ctx.finiteNumber(
      schroederSpatialDirectory.supportEpoch,
      0
    ))), true);
    view.setUint32(136, schroederLevelFilter?.spatialEvidenceEnabled === true ? 1 : 0, true);
    view.setUint32(140, Math.max(0, Math.round(ctx.finiteNumber(
      mechanicsFieldMutationOrdinal,
      0
    ))), true);
    if (activeSourceV2) {
      view.setUint32(144, schroederSpatialDirectory.activeSourcePhysicalCapacity, true);
      view.setUint32(148, schroederSpatialDirectory.activeSourceActiveCapacity, true);
      view.setUint32(152, schroederSpatialDirectory.activeSourceViewWordLength, true);
      view.setUint32(
        156,
        schroederSpatialDirectory.activeSourceActiveToPhysicalOffsetWords,
        true
      );
      view.setUint32(
        160,
        schroederSpatialDirectory.activeSourcePhysicalToActiveOffsetWords,
        true
      );
      view.setUint32(164, schroederSpatialDirectory.activeSourceFingerprint, true);
      view.setUint32(168, schroederSpatialDirectory.activeSourceDispatchXLimit, true);
      view.setUint32(172, schroederSpatialDirectory.completionOrdinal, true);
    }
  }
  return buffer;
}

function clampInteger(value, min, max) {
  return Math.max(min, Math.min(max, Math.round(Number(value) || 0)));
}

function normalizePositionBoundsMRecord(ctx, bounds) {
  if (
    bounds?.status
    && !['position-bounds-ready', 'resident-active-grid-predicted-bounds'].includes(bounds.status)
  ) {
    return null;
  }
  const min = bounds?.min;
  const max = bounds?.max;
  if (!Array.isArray(min) || !Array.isArray(max) || min.length < 3 || max.length < 3) return null;
  const normalizedMin = [
    ctx.finiteNumber(min[0], Number.NaN),
    ctx.finiteNumber(min[1], Number.NaN),
    ctx.finiteNumber(min[2], Number.NaN)
  ];
  const normalizedMax = [
    ctx.finiteNumber(max[0], Number.NaN),
    ctx.finiteNumber(max[1], Number.NaN),
    ctx.finiteNumber(max[2], Number.NaN)
  ];
  if (
    !normalizedMin.every(Number.isFinite)
    || !normalizedMax.every(Number.isFinite)
    || normalizedMin.some((value, axis) => value > normalizedMax[axis])
  ) {
    return null;
  }
  return {
    status: bounds.status || 'position-bounds-ready',
    min: normalizedMin,
    max: normalizedMax,
    massKg: Number.isFinite(bounds.massKg) ? bounds.massKg : null
  };
}

function computePackedSphStateMotionSummaryRecord(ctx, sphParticleState) {
  if (sphParticleState?.cpuStateStale) return null;
  const state = sphParticleState?.state;
  const particleCount = Math.max(0, Math.round(Number(sphParticleState?.particleCount) || 0));
  if (!(state instanceof Float32Array) || particleCount <= 0) return null;
  const min = [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
  const max = [Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY];
  let massKg = 0;
  let maxSpeedMPerS = 0;
  for (let index = 0; index < particleCount; index += 1) {
    const offset = index * SPH_GPU_PARTICLE_STATE_FLOATS;
    const x = state[offset];
    const y = state[offset + 1];
    const z = state[offset + 2];
    const mass = state[offset + 3];
    if (![x, y, z, mass].every(Number.isFinite) || !(mass > 0)) continue;
    min[0] = Math.min(min[0], x);
    min[1] = Math.min(min[1], y);
    min[2] = Math.min(min[2], z);
    max[0] = Math.max(max[0], x);
    max[1] = Math.max(max[1], y);
    max[2] = Math.max(max[2], z);
    massKg += mass;
    const vx = ctx.finiteNumber(state[offset + 4], 0);
    const vy = ctx.finiteNumber(state[offset + 5], 0);
    const vz = ctx.finiteNumber(state[offset + 6], 0);
    maxSpeedMPerS = Math.max(maxSpeedMPerS, Math.hypot(vx, vy, vz));
  }
  if (!(massKg > 0) || !min.every(Number.isFinite) || !max.every(Number.isFinite)) return null;
  return {
    boundsM: {
      status: 'position-bounds-ready',
      min,
      max,
      massKg
    },
    maxSpeedMPerS
  };
}

export function predictedResidentBoundsFromActiveGridDispatchRecord(ctx, activeGridDispatch) {
  const bounds = normalizePositionBoundsMRecord(ctx, activeGridDispatch?.sourcePositionBoundsM);
  const expansion = Array.isArray(activeGridDispatch?.predictedMotionM)
    ? activeGridDispatch.predictedMotionM
    : activeGridDispatch?.predictedExpansionM;
  if (!bounds || !Array.isArray(expansion) || expansion.length < 3) return null;
  const predicted = normalizePositionBoundsMRecord(ctx, {
    status: 'position-bounds-ready',
    min: [0, 1, 2].map((axis) => bounds.min[axis] - Math.max(0, ctx.finiteNumber(expansion[axis], 0))),
    max: [0, 1, 2].map((axis) => bounds.max[axis] + Math.max(0, ctx.finiteNumber(expansion[axis], 0))),
    massKg: bounds.massKg
  });
  return predicted ? { ...predicted, status: 'resident-active-grid-predicted-bounds' } : null;
}

export function residentBoundsContinuationFromStepRecord(ctx, step, activeGridDispatch = null, source = null) {
  const compactBounds = normalizePositionBoundsMRecord(ctx, step?.diagnostics?.nextPositionBoundsM);
  if (compactBounds) {
    return {
      boundsM: compactBounds,
      maxSpeedMPerS: ctx.finiteNumber(step?.diagnostics?.maxSpeedMPerS, null),
      source: 'compact-gpu-summary-next-bounds'
    };
  }
  const stepBounds = normalizePositionBoundsMRecord(ctx, step?.residentPositionBoundsM);
  if (stepBounds) {
    return {
      boundsM: stepBounds,
      maxSpeedMPerS: ctx.finiteNumber(step?.residentMaxSpeedMPerS, null),
      source: step?.residentPositionBoundsSource || 'resident-step-bounds'
    };
  }
  const predictedBounds = predictedResidentBoundsFromActiveGridDispatchRecord(ctx, activeGridDispatch);
  if (predictedBounds) {
    return {
      boundsM: predictedBounds,
      maxSpeedMPerS: ctx.finiteNumber(activeGridDispatch?.maxSpeedMPerS, null),
      source: 'active-grid-predicted-bounds'
    };
  }
  const sourceBounds = normalizePositionBoundsMRecord(ctx, source?.residentPositionBoundsM);
  return {
    boundsM: sourceBounds,
    maxSpeedMPerS: ctx.finiteNumber(source?.residentMaxSpeedMPerS, null),
    source: sourceBounds ? 'source-resident-bounds' : null
  };
}

function fullGridDispatchMetadataRecord(ctx, { status, reason = null, gridSpec, requested = false }) {
  return {
    schema: ctx.ULG_MLS_MPM_FUSED_ACTIVE_GRID_DISPATCH_SCHEMA,
    status,
    reason,
    requested,
    useActiveGrid: false,
    fullGridNodeCount: gridSpec.gridNodeCount,
    activeNodeCount: gridSpec.gridNodeCount,
    activeGridRatio: 1,
    activeStart: [0, 0, 0],
    activeCount: [...gridSpec.gridDims],
    gridDims: [...gridSpec.gridDims],
    safetyCells: 0,
    boundsSource: null,
    sourcePositionBoundsM: null,
    predictedMotionM: [0, 0, 0],
    safetyMarginM: [0, 0, 0],
    predictedExpansionM: [0, 0, 0]
  };
}

export function compactMechanicsViewDispatchMetadataRecord(ctx, { gridSpec }) {
  return {
    schema: ctx.ULG_MLS_MPM_FUSED_ACTIVE_GRID_DISPATCH_SCHEMA,
    status: 'canonical-compact-mechanics-view-dispatch-ready',
    reason: null,
    requested: true,
    mode: 'canonical-compact-mechanics-view',
    compactMechanicsView: true,
    useActiveGrid: true,
    fullGridNodeCount: gridSpec.gridNodeCount,
    activeNodeCount: null,
    activeNodeCountKnown: false,
    activeNodeCapacity: gridSpec.gridNodeCount,
    activeGridRatio: null,
    activeStart: null,
    activeCount: null,
    activeEnd: null,
    gridDims: [...gridSpec.gridDims],
    safetyCells: 0,
    boundsSource: 'ss-spatial-mechanics-view-v1',
    sourcePositionBoundsM: null,
    predictedMotionM: null,
    safetyMarginM: null,
    predictedExpansionM: null
  };
}

export function resolveFusedActiveGridDispatchRecord(ctx, {
  requested,
  sphParticleState,
  gridSpec,
  dt,
  stepCount,
  gravityMPerS2,
  safetyCells = ctx.DEFAULT_FUSED_ACTIVE_GRID_SAFETY_CELLS
}) {
  if (!requested) {
    return fullGridDispatchMetadataRecord(ctx, {
      status: 'active-grid-dispatch-not-requested',
      gridSpec,
      requested: false
    });
  }
  const residentBounds = normalizePositionBoundsMRecord(ctx, 
    sphParticleState?.residentPositionBoundsM
      || sphParticleState?.nextPositionBoundsM
      || sphParticleState?.positionBoundsM
  );
  const packedSummary = computePackedSphStateMotionSummaryRecord(ctx, sphParticleState);
  const boundsM = residentBounds || packedSummary?.boundsM || null;
  const boundsSource = residentBounds ? 'resident-position-bounds' : (packedSummary ? 'cpu-packed-state' : null);
  if (!boundsM) {
    return fullGridDispatchMetadataRecord(ctx, {
      status: 'active-grid-dispatch-fallback-full',
      reason: 'position-bounds-unavailable',
      gridSpec,
      requested: true
    });
  }
  const dtSeconds = Math.abs(ctx.finiteNumber(dt, 0));
  const count = Math.max(1, Math.round(ctx.finiteNumber(stepCount, 1)));
  const horizonS = dtSeconds * count;
  const gravity = ctx.finiteVector3(gravityMPerS2, ctx.DEFAULT_GRAVITY_M_PER_S2);
  const residentMaxSpeed = ctx.finiteNumber(sphParticleState?.residentMaxSpeedMPerS, Number.NaN);
  const maxSpeedMPerS = Number.isFinite(residentMaxSpeed)
    ? residentMaxSpeed
    : ctx.finiteNumber(packedSummary?.maxSpeedMPerS, 0);
  const dx = gridSpec.gridSpacingM;
  const resolvedSafetyCells = Math.max(1, Math.round(ctx.finiteNumber(
    safetyCells == null ? ctx.DEFAULT_FUSED_ACTIVE_GRID_SAFETY_CELLS : safetyCells,
    ctx.DEFAULT_FUSED_ACTIVE_GRID_SAFETY_CELLS
  )));
  const predictedMotionM = gravity.map((component) => {
    return maxSpeedMPerS * horizonS + 0.5 * Math.abs(component) * horizonS * horizonS;
  });
  const safetyMarginM = [resolvedSafetyCells * dx, resolvedSafetyCells * dx, resolvedSafetyCells * dx];
  const predictedExpansionM = predictedMotionM.map((motionM, axis) => motionM + safetyMarginM[axis]);
  const activeStart = [0, 0, 0];
  const activeEnd = [0, 0, 0];
  for (let axis = 0; axis < 3; axis += 1) {
    const rawNodeMin = Math.floor((boundsM.min[axis] - predictedExpansionM[axis]) / dx - 0.5) - 1;
    const rawNodeMax = Math.floor((boundsM.max[axis] + predictedExpansionM[axis]) / dx - 0.5) + 3;
    activeStart[axis] = clampInteger(rawNodeMin + gridSpec.shift, 0, gridSpec.gridDims[axis] - 1);
    activeEnd[axis] = clampInteger(rawNodeMax + gridSpec.shift, activeStart[axis], gridSpec.gridDims[axis] - 1);
  }
  const activeCount = activeEnd.map((end, axis) => Math.max(1, end - activeStart[axis] + 1));
  const activeNodeCount = activeCount[0] * activeCount[1] * activeCount[2];
  const activeGridRatio = activeNodeCount / Math.max(1, gridSpec.gridNodeCount);
  if (!(activeNodeCount > 0) || activeNodeCount >= gridSpec.gridNodeCount) {
    return {
      ...fullGridDispatchMetadataRecord(ctx, {
        status: 'active-grid-dispatch-fallback-full',
        reason: 'active-grid-covers-full-domain',
        gridSpec,
        requested: true
      }),
      safetyCells: resolvedSafetyCells,
      boundsSource,
      sourcePositionBoundsM: boundsM,
      predictedMotionM,
      safetyMarginM,
      predictedExpansionM
    };
  }
  return {
    schema: ctx.ULG_MLS_MPM_FUSED_ACTIVE_GRID_DISPATCH_SCHEMA,
    status: 'active-grid-dispatch-ready',
    requested: true,
    useActiveGrid: true,
    fullGridNodeCount: gridSpec.gridNodeCount,
    activeNodeCount,
    activeGridRatio,
    activeStart,
    activeCount,
    activeEnd,
    gridDims: [...gridSpec.gridDims],
    safetyCells: resolvedSafetyCells,
    boundsSource,
    sourcePositionBoundsM: boundsM,
    predictedMotionM,
    safetyMarginM,
    predictedExpansionM,
    maxSpeedMPerS,
    horizonS
  };
}

export function pressureInterfaceGridForceBlockedFields() {
  return {
    pressureInterfaceForceSolverSchema: null,
    pressureInterfaceForceSolverStatus: null,
    pressureInterfaceForceCouplingStatus: 'pressure-interface-grid-force-rows-unavailable',
    pressureInterfaceForceApplicationStatus: 'blocked-pressure-force-rows-unavailable',
    pressureInterfaceForceRowCount: 0,
    pressureInterfaceAppliedImpulseNSeconds: [0, 0, 0],
    pressureInterfaceAppliedImpulseMagnitudeNSeconds: 0,
    pressureInterfaceAppliedImpulseSource: 'no-pressure-interface-force-rows',
    pressureInterfaceImpulseProofStatus: 'not-submitted-no-pressure-interface-force-rows',
    pressureInterfaceForceConsumerStatus: 'blocked-pressure-force-rows-unavailable'
  };
}

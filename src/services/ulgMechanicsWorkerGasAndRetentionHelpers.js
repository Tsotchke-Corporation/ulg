import {
  MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
  SPH_GPU_PARTICLE_IDENTITY_UINTS,
  SPH_GPU_PARTICLE_STATE_FLOATS,
  SPH_GPU_PARTICLE_THERMO_FLOATS,
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
  ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA,
  destroyMlsMpmGpuParticleBuffers,
  destroySphGpuParticleBuffers,
  uploadMlsMpmGpuParticleBuffers,
  uploadSphGpuParticleBuffers
} from '../runtime/sph/sphGpuBuffers.js';
import {
  importSphExactParticleMassColdInput
} from '../runtime/sph/sphExactMassParticleSeed.js';
import {
  ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_RETIRED_SCHEMAS,
  ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_DEFAULT,
  WORKER_GPU_BUFFER_USAGE,
  WORKER_GPU_MAP_MODE,
  cloneFloat32Rows,
  exactGasPressureTransportApprovedAdmissions,
  exactGasPressureTransportExactSources,
  exactGasPressureTransportGraphCapture,
  exactGasPressureTransportGraphRecords,
  exactGasPressureTransportMaterializedValue,
  exactGasPressureTransportOwnDataProperty,
  exactGasPressureTransportProtectedSchemaIssue,
  exactGasPressureTransportRawAliasIssue,
  firstPositiveInteger,
  isGasPressureBufferRef,
  normalizeString,
  phaseCarrierPlansEqual,
  resolveWorkerPhaseCarrierPlan,
  retainedG2pOutput,
  retainedGasPressureBufferRefsFrom,
  uniqueStringList,
  workerRetainedGasPressureBufferRefsFrom,
  writeWorkerStorageBuffer
} from './ulgMechanicsWorkerTransportAndSnapshotHelpers.js';

export const WORKER_SCHROEDER_LANE_SEED_STAGE_ID = 'schroederLaneSeed';
export const WORKER_ADOPTED_STORAGE_REMATERIALIZATION_STAGE_ID_SET = Object.freeze(
  new Set(['p2g', WORKER_SCHROEDER_LANE_SEED_STAGE_ID])
);
export const ULG_SPH_GAS_PRESSURE_AUTHORITY_TELEMETRY_SCHEMA_DEFAULT =
  'peercompute.ulg.sph-gas-pressure-authority-telemetry.v1';

export function pressureInterfaceLocalGasCellFieldReadyFromOptionsRecord(
  options = {},
  graphCapture = null,
  {
    isExactAuthoritySourceFn = () => false,
    describeAuthorityFn = () => null,
    normalizePressureInterfaceGasCellFieldImportFn = () => ({}),
    currentSchema = ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_DEFAULT,
    retiredSchemas = ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_RETIRED_SCHEMAS
  } = {}
) {
  const importValue = options.pressureInterfaceGasCellFieldImport || options.gasCellFieldImport || null;
  let stableImportValue = importValue;
  if (importValue && typeof importValue === 'object') {
    const capture = graphCapture?.root === importValue
      ? graphCapture
      : exactGasPressureTransportGraphCapture(importValue);
    if (capture.error || !capture.graph) return false;
    const importGraph = capture.graph;
    if (exactGasPressureTransportProtectedSchemaIssue(importGraph, {
      isExactAuthoritySourceFn,
      currentSchema,
      retiredSchemas
    })) {
      return false;
    }
    const exactSources = exactGasPressureTransportExactSources(
      importGraph,
      isExactAuthoritySourceFn
    );
    if (exactSources.length > 1) return false;
    const exactSource = exactSources[0] || null;
    if (exactSource) {
      let schemaProperty;
      try {
        schemaProperty = exactGasPressureTransportOwnDataProperty(
          importGraph,
          exactSource,
          'schema'
        );
      } catch {
        return false;
      }
      if (
        !schemaProperty.present
        || schemaProperty.value !== currentSchema
        || exactGasPressureTransportRawAliasIssue(importGraph)
      ) return false;
      let approvedAdmissions;
      try {
        approvedAdmissions =
          exactGasPressureTransportApprovedAdmissions(importGraph);
      } catch {
        return false;
      }
      if (
        approvedAdmissions.length !== 1
        || approvedAdmissions[0].retainedSource !== exactSource
      ) return false;
      const workerDevice = options.deviceResult?.device || options.device || null;
      if (!workerDevice) return false;
      const description = describeAuthorityFn(
        exactSource,
        { device: workerDevice }
      );
      return Boolean(
        description?.readyObserved === true
        && description.deviceAuthenticated === true
        && description.releaseScheduledObserved !== true
        && description.releasedObserved !== true
        && description.terminalObserved !== true
        && description.consumerSubmittedObserved !== true
        && description.consumerBorrowedObserved !== true
      );
    }
    stableImportValue = exactGasPressureTransportMaterializedValue(
      importGraph,
      importValue,
      new Map(),
      isExactAuthoritySourceFn
    );
  }
  const normalizedImport = normalizePressureInterfaceGasCellFieldImportFn(
    stableImportValue
  );
  if (
    normalizedImport?.importReady === true
    && (
      normalizedImport.localPressureGradientReady === true
      || normalizedImport.retainedLocalPressureGradientReady === true
      || normalizedImport.gpuPressureAuthorityReady === true
    )
  ) {
    return true;
  }
  const retainedSource = stableImportValue?.retainedGasCellFieldSource
    || stableImportValue?.pressureInterfaceGasCellFieldAdmission?.retainedGasCellFieldSource
    || null;
  const rowCount = firstPositiveInteger([
    stableImportValue?.pressureInterfaceGasPressureCellRowCount,
    stableImportValue?.gasPressureCellRowCount,
    retainedSource?.pressureInterfaceGasPressureCellRowCount
  ]);
  const retainedRowsDescriptorReady = Boolean(
    stableImportValue
      && rowCount > 0
      && (
        workerRetainedGasPressureBufferRefsFrom(stableImportValue).length > 0
        || retainedGasPressureBufferRefsFrom(stableImportValue).length > 0
      )
  );
  if (retainedRowsDescriptorReady) return true;
  const importedField = stableImportValue?.gasCellFieldSnapshot
    || stableImportValue?.gasCellField
    || null;
  const gasCellField = importedField
    || options.pressureFeedback?.gasCellField
    || options.gasPressureSummary?.gasCellField
    || options.pressureSummary?.gasCellField
    || options.gasCellField
    || null;
  return gasCellField?.localPressureGradientReady === true
    && Array.isArray(gasCellField?.cells)
    && gasCellField.cells.length > 0;
}

export function synchronizePressureInterfaceRetainedInputRefsRecord(
  data = {},
  {
    localGasCellFieldReadyFn = (opts) => pressureInterfaceLocalGasCellFieldReadyFromOptionsRecord(opts)
  } = {}
) {
  if (!localGasCellFieldReadyFn(data)) return false;
  let synchronized = false;
  for (const requirement of [data.gpuFenceRequirement, data.gpuResidentLane]) {
    if (!requirement || typeof requirement !== 'object') continue;
    requirement.retainedBufferRefs = [...new Set([
      ...(Array.isArray(requirement.retainedBufferRefs)
        ? requirement.retainedBufferRefs
        : []),
      'resident-gas-pressure-cells-buffer'
    ])];
    synchronized = true;
  }
  return synchronized;
}

export function retainedThermalOutput(record) {
  const thermal = record?.stageResults?.thermalPhase || null;
  const source = thermal?.gpuResult || thermal;
  if (!source?.stateBuffer && !source?.thermoBuffer) return null;
  return source;
}

export function gasCellEosProducerGasCellField(record) {
  const result = record?.stageResults?.gasCellEosProducer || null;
  return result?.gasCellFieldSnapshot
    || result?.gasCellField
    || result?.pressureFeedback?.gasCellField
    || null;
}

export function workerCpuSeededGasPressureAuthority(record) {
  const result = record?.stageResults?.gasCellEosProducer || null;
  if (!result || typeof result !== 'object') return null;
  let descriptor;
  try {
    descriptor = Object.getOwnPropertyDescriptor(
      result,
      'cpuSeededGasPressureAuthority'
    );
  } catch {
    return null;
  }
  return descriptor && Object.hasOwn(descriptor, 'value')
    ? descriptor.value
    : null;
}

export function retainedGasCellEosProducerSourceRecord(
  record,
  {
    isExactAuthoritySourceFn = () => false,
    describeAuthorityFn = () => null,
    currentSchema = ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_DEFAULT,
    retiredSchemas = ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_RETIRED_SCHEMAS
  } = {}
) {
  const result = record?.stageResults?.gasCellEosProducer || null;
  const source = result?.retainedGasCellFieldSource || null;
  const exactIdentity = isExactAuthoritySourceFn(source);
  if (exactIdentity) {
    let sourceGraph;
    try {
      sourceGraph = exactGasPressureTransportGraphRecords(result);
    } catch {
      return null;
    }
    if (
      exactGasPressureTransportProtectedSchemaIssue(sourceGraph, {
        isExactAuthoritySourceFn,
        currentSchema,
        retiredSchemas
      })
      || exactGasPressureTransportRawAliasIssue(sourceGraph)
    ) return null;
    const exactSources = exactGasPressureTransportExactSources(
      sourceGraph,
      isExactAuthoritySourceFn
    );
    if (exactSources.length !== 1 || exactSources[0] !== source) return null;
    let rowCapacity;
    let rowStrideFloats;
    let rowByteLength;
    let resultReady;
    let sourceReady;
    let deviceId;
    let computeTaskId;
    let pressureFieldMode;
    let pressureFieldResolution;
    try {
      const valueFor = (candidate, key) => (
        exactGasPressureTransportOwnDataProperty(
          sourceGraph,
          candidate,
          key
        ).value
      );
      rowCapacity = firstPositiveInteger([
        valueFor(result, 'pressureInterfaceGasPressureCellRowCapacity'),
        valueFor(result, 'gasPressureCellRowCapacity'),
        valueFor(source, 'pressureInterfaceGasPressureCellRowCapacity'),
        valueFor(source, 'gasPressureCellRowCapacity')
      ]);
      rowStrideFloats = firstPositiveInteger([
        valueFor(result, 'pressureInterfaceGasPressureCellRowStrideFloats'),
        valueFor(source, 'pressureInterfaceGasPressureCellRowStrideFloats')
      ]);
      rowByteLength = firstPositiveInteger([
        valueFor(result, 'pressureInterfaceGasPressureCellRowByteLength'),
        valueFor(source, 'pressureInterfaceGasPressureCellRowByteLength')
      ], rowCapacity * rowStrideFloats * Float32Array.BYTES_PER_ELEMENT);
      resultReady = valueFor(result, 'retainedGasCellFieldSourceReady');
      sourceReady = valueFor(source, 'ready');
      deviceId = valueFor(source, 'deviceId')
        || valueFor(result, 'deviceId')
        || null;
      computeTaskId = valueFor(result, 'computeTaskId') || null;
      pressureFieldMode = valueFor(source, 'pressureFieldMode') || null;
      pressureFieldResolution =
        valueFor(source, 'pressureFieldResolution') || null;
    } catch {
      return null;
    }
    const description = describeAuthorityFn(source);
    if (
      resultReady !== true
      || sourceReady !== true
      || !description
      || description.releaseScheduledObserved === true
      || description.releasedObserved === true
      || description.terminalObserved === true
      || description.consumerBorrowedObserved === true
      || description.consumerSubmittedObserved === true
      || rowCapacity <= 0
      || rowStrideFloats !== 12
    ) return null;
    return {
      result,
      source,
      description,
      rowCount: 0,
      rowCapacity,
      rowStrideFloats,
      rowByteLength,
      deviceId,
      computeTaskId,
      pressureFieldMode,
      pressureFieldResolution,
      exactV4: true
    };
  }
  const rowStrideFloats = firstPositiveInteger([
    result?.pressureInterfaceGasPressureCellRowStrideFloats,
    source?.pressureInterfaceGasPressureCellRowStrideFloats
  ]);
  const buffer = result?.gasPressureCellsBuffer
    || result?.retainedGasPressureCellsBuffer
    || source?.gasPressureCellsBuffer
    || source?.retainedGasPressureCellsBuffer
    || source?.pressureInterfaceGasPressureCellsBuffer
    || null;
  const rowCount = firstPositiveInteger([
    result?.pressureInterfaceGasPressureCellRowCount,
    source?.pressureInterfaceGasPressureCellRowCount
  ]);
  if (
    result?.retainedGasCellFieldSourceReady !== true
    || source?.schema !== 'peercompute.ulg.sph-retained-gas-cell-eos-source.v1'
    || source?.ready !== true
    || source?.localPressureGradientReady !== true
    || !buffer
    || rowCount <= 0
    || rowStrideFloats !== 12
  ) return null;
  return {
    result,
    source,
    buffer,
    controlBuffer: null,
    rowCount,
    rowCapacity: rowCount,
    rowStrideFloats,
    exactV4: false
  };
}

export function retainedGasCellEosProducerPressureImportRecord(
  record,
  {
    retainedSourceFn = (rec) => retainedGasCellEosProducerSourceRecord(rec)
  } = {}
) {
  const retained = retainedSourceFn(record);
  if (!retained) return null;
  const {
    result,
    source,
    rowCount,
    rowCapacity,
    rowStrideFloats,
    rowByteLength: retainedRowByteLength,
    deviceId,
    computeTaskId,
    pressureFieldMode,
    pressureFieldResolution,
    exactV4
  } = retained;
  const rowByteLength = exactV4
    ? retainedRowByteLength
    : firstPositiveInteger([
        result.pressureInterfaceGasPressureCellRowByteLength,
        source.pressureInterfaceGasPressureCellRowByteLength
      ], rowCapacity * rowStrideFloats * Float32Array.BYTES_PER_ELEMENT);
  const sourceKey = `ulg-worker:${record.key}:gasCellEosProducer:retained-gas-pressure`;
  if (exactV4) {
    const admission = {
      schema: 'peercompute.ulg.pressure-interface-gas-cell-field-admission.v0',
      status: 'pressure-interface-gas-cell-field-consumption-approved',
      gasCellFieldConsumptionApproved: true,
      sourceHotBufferKey: sourceKey,
      sourceTaskId: computeTaskId,
      sourceStage: 'gasCellEosProducer',
      retainedGasCellFieldSource: source,
      pressureInterfaceGasPressureCellRowCount: 0,
      pressureInterfaceGasPressureCellRowCapacity: rowCapacity,
      gasPressureCellLogicalCountGpuAuthored: true,
      pressureInterfaceGasPressureCellRowStrideFloats: rowStrideFloats,
      pressureInterfaceGasPressureCellRowByteLength: rowByteLength,
      pressureFieldMode,
      pressureFieldResolution,
      gasPressureAuthorityTransport: 'same-worker-exact-opaque-v4',
      stateManagerAdmitted: true,
      authoritativeStateMutation: false
    };
    return {
      schema: 'peercompute.ulg.pressure-interface-gas-cell-field-import.v0',
      status: 'pressure-interface-gas-cell-field-import-ready',
      sourceHotBufferKey: sourceKey,
      sourceTaskId: computeTaskId,
      sourceStage: 'gasCellEosProducer',
      sameDevice: true,
      deviceId,
      retainedGasCellFieldSource: source,
      pressureInterfaceGasPressureCellRowCount: 0,
      pressureInterfaceGasPressureCellRowCapacity: rowCapacity,
      gasPressureCellLogicalCountGpuAuthored: true,
      pressureInterfaceGasPressureCellRowStrideFloats: rowStrideFloats,
      pressureInterfaceGasPressureCellRowByteLength: rowByteLength,
      pressureInterfaceGasPressureCellRowsBufferRetained: true,
      gasPressureAuthorityTransport: 'same-worker-exact-opaque-v4',
      pressureInterfaceGasCellFieldAdmission: admission,
      authoritativeStateMutation: false
    };
  }
  const buffer = retained.buffer;
  const retainedRefs = uniqueStringList([
    ...(result.retainedGasPressureBufferRefs || []),
    ...(source.retainedGasPressureBufferRefs || []),
    'resident-gas-pressure-cells-buffer'
  ]);
  const workerRefs = uniqueStringList([
    ...(result.workerRetainedGasPressureBufferRefs || []),
    ...(source.workerRetainedGasPressureBufferRefs || [])
  ]);
  const admission = {
    schema: 'peercompute.ulg.pressure-interface-gas-cell-field-admission.v0',
    status: 'pressure-interface-gas-cell-field-consumption-approved',
    gasCellFieldConsumptionApproved: true,
    sourceHotBufferKey: sourceKey,
    sourceTaskId: result.computeTaskId || null,
    sourceStage: 'gasCellEosProducer',
    retainedGasPressureBufferRefs: retainedRefs,
    workerRetainedGasPressureBufferRefs: workerRefs,
    retainedGasCellFieldSource: source,
    pressureInterfaceGasPressureCellRowCount: rowCount,
    pressureInterfaceGasPressureCellRowCapacity: rowCapacity,
    gasPressureCellLogicalCountGpuAuthored: false,
    pressureInterfaceGasPressureCellRowStrideFloats: rowStrideFloats,
    pressureInterfaceGasPressureCellRowByteLength: rowByteLength,
    pressureFieldMode: source.pressureFieldMode || null,
    pressureFieldResolution: source.pressureFieldResolution || null,
    stateManagerAdmitted: true,
    authoritativeStateMutation: false
  };
  return {
    schema: 'peercompute.ulg.pressure-interface-gas-cell-field-import.v0',
    status: 'pressure-interface-gas-cell-field-import-ready',
    sourceHotBufferKey: sourceKey,
    sourceTaskId: result.computeTaskId || null,
    sourceStage: 'gasCellEosProducer',
    sameDevice: true,
    deviceId: source.deviceId || result.deviceId || null,
    gasPressureCellsBuffer: buffer,
    retainedGasPressureCellsBuffer: buffer,
    pressureInterfaceGasPressureCellsBuffer: buffer,
    pressureInterfaceGasPressureCellRowCount: rowCount,
    pressureInterfaceGasPressureCellRowCapacity: rowCapacity,
    gasPressureCellLogicalCountGpuAuthored: false,
    pressureInterfaceGasPressureCellRowStrideFloats: rowStrideFloats,
    pressureInterfaceGasPressureCellRowByteLength: rowByteLength,
    pressureInterfaceGasPressureCellRowsBufferRetained: true,
    retainedGasPressureBufferRefs: retainedRefs,
    workerRetainedGasPressureBufferRefs: workerRefs,
    retainedGasCellFieldSource: source,
    pressureInterfaceGasCellFieldAdmission: admission,
    releaseAfterFinalConsumerQueue:
      result.releaseAfterFinalConsumerQueue
      || source.releaseAfterFinalConsumerQueue
      || null,
    authoritativeStateMutation: false
  };
}

export function pressureSummaryWithGasCellEosProducer(record, pressureSummary = null) {
  const gasCellField = gasCellEosProducerGasCellField(record);
  if (!gasCellField?.localPressureGradientReady) return pressureSummary;
  const base = pressureSummary && typeof pressureSummary === 'object'
    ? pressureSummary
    : {
        schema: 'peercompute.ulg.sph-sealed-gas-pressure-summary.v0',
        status: 'worker-gas-cell-eos-producer-pressure-summary-local',
        source: 'worker-gas-cell-eos-producer-stage'
      };
  return {
    ...base,
    gasCellField,
    pressureFeedback: base.pressureFeedback && typeof base.pressureFeedback === 'object'
      ? {
          ...base.pressureFeedback,
          gasCellField
        }
      : base.pressureFeedback
  };
}

export function pressureFeedbackWithGasCellEosProducer(record, pressureFeedback = null) {
  const gasCellField = gasCellEosProducerGasCellField(record);
  if (!gasCellField?.localPressureGradientReady) return pressureFeedback;
  if (!pressureFeedback || typeof pressureFeedback !== 'object') return null;
  return {
    ...pressureFeedback,
    schema: pressureFeedback.schema || 'peercompute.ulg.sph-gas-pressure-feedback.v0',
    status: pressureFeedback.status || 'worker-gas-cell-eos-producer-pressure-feedback-local',
    gasCellField
  };
}

export function gasCellEosProducerRetainedGasPressureBuffer(record) {
  const result = record?.stageResults?.gasCellEosProducer || null;
  return result?.gasPressureCellsBuffer || result?.pressureInterfaceGasPressureCellsBuffer || null;
}

export function pressureInterfaceRetainedGasPressureBuffer(record) {
  const result = record?.stageResults?.pressureInterface || null;
  return result?.pressureInterfaceGasCellFieldImport?.retainedGasPressureCellsBuffer
    || result?.pressureInterfaceGasCellFieldImport?.gasPressureCellsBuffer
    || result?.pressureInterfaceGasCellFieldImport?.pressureInterfaceGasPressureCellsBuffer
    || result?.gasPressureCellsBuffer
    || result?.pressureInterfaceGasPressureCellsBuffer
    || result?.pressureInterfaceForceSolver?.gasPressureCellsBuffer
    || null;
}

export function resolveRetainedGasPressureBufferFromWorkerRefs(record, refs = []) {
  for (const ref of uniqueStringList(refs).filter(isGasPressureBufferRef)) {
    const buffer = record?.retainedBuffers?.get?.(ref);
    if (buffer) return { ref, buffer, source: 'worker-retained-buffer-ref' };
  }
  return null;
}

export function resolveRetainedGasPressureBufferFromGenericRefs(record, refs = []) {
  if (!uniqueStringList(refs).some(isGasPressureBufferRef)) return null;
  const gasCellEosBuffer = gasCellEosProducerRetainedGasPressureBuffer(record);
  if (gasCellEosBuffer) {
    return {
      ref: 'resident-gas-pressure-cells-buffer',
      buffer: gasCellEosBuffer,
      source: 'worker-retained-gas-cell-eos-output'
    };
  }
  const pressureInterfaceBuffer = pressureInterfaceRetainedGasPressureBuffer(record);
  if (pressureInterfaceBuffer) {
    return {
      ref: 'resident-gas-pressure-cells-buffer',
      buffer: pressureInterfaceBuffer,
      source: 'worker-retained-pressure-interface-import'
    };
  }
  return null;
}

export function previousWorkerResidentProductMass(record) {
  const reactionResult = record?.stageResults?.reactionProduct || null;
  const candidate = reactionResult?.residentProductMass
    || reactionResult?.reactionSummary?.residentProductMass
    || null;
  if (
    !candidate
    || candidate.productEventBufferRetained !== true
    || firstPositiveInteger([candidate.productEventRowCount]) <= 0
  ) return null;
  const bufferCandidate = candidate.productEventBuffer || null;
  const bufferRef = bufferCandidate?.schema === 'peercompute.ulg.worker-retained-buffer-ref.v0'
    ? bufferCandidate.ref
    : null;
  const buffer = bufferRef
    ? record?.retainedBuffers?.get?.(bufferRef) || null
    : bufferCandidate;
  if (!buffer) return null;
  return buffer === bufferCandidate
    ? candidate
    : { ...candidate, productEventBuffer: buffer };
}

export function quarantineWorkerRetainedGasCellFieldImport(data) {
  data.pressureInterfaceGasCellFieldImport = null;
  data.gasCellFieldImport = null;
  data.pressureInterfaceGasCellFieldAdmission = null;
}

export function applyWorkerRetainedGasCellFieldImportRecord({
  stageId,
  data,
  record,
  graphCacheByStageData = null,
  isExactAuthoritySourceFn = () => false,
  describeAuthorityFn = () => null,
  currentSchema = ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_DEFAULT,
  retiredSchemas = ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_RETIRED_SCHEMAS,
  telemetrySchema = ULG_SPH_GAS_PRESSURE_AUTHORITY_TELEMETRY_SCHEMA_DEFAULT
}) {
  if (stageId !== 'pressureInterface') return null;
  const importValue = data?.pressureInterfaceGasCellFieldImport || data?.gasCellFieldImport || null;
  if (!importValue || typeof importValue !== 'object') return null;
  const cachedCapture = graphCacheByStageData?.get(data);
  const graphCapture = cachedCapture?.root === importValue
    ? cachedCapture
    : exactGasPressureTransportGraphCapture(importValue);
  const importGraph = graphCapture.graph;
  if (graphCapture.error || !importGraph) {
    const error = graphCapture.error;
    quarantineWorkerRetainedGasCellFieldImport(data);
    return {
      status: 'blocked-gas-pressure-authority-wrapper-accessor',
      applied: false,
      requested: true,
      graphRejected: true,
      errorCode: error?.code || null
    };
  }
  const protectedSchemaIssue =
    exactGasPressureTransportProtectedSchemaIssue(importGraph, {
      isExactAuthoritySourceFn,
      currentSchema,
      retiredSchemas
    });
  if (protectedSchemaIssue) {
    quarantineWorkerRetainedGasCellFieldImport(data);
    const status = protectedSchemaIssue.kind === 'accessor'
      ? 'blocked-gas-pressure-authority-schema-accessor'
      : (protectedSchemaIssue.kind === 'inspection'
          ? 'blocked-gas-pressure-authority-schema-inspection'
          : (protectedSchemaIssue.kind === 'exact-schema-mismatch'
              ? 'blocked-exact-gas-pressure-authority-schema-mismatch'
              : (protectedSchemaIssue.kind === 'forged-current-schema'
                  ? 'blocked-forged-exact-v4-gas-pressure-authority-schema'
                  : 'blocked-retired-gas-pressure-authority-schema')));
    return {
      status,
      applied: false,
      requested: true,
      schemaRejected: true,
      schemaIssue: protectedSchemaIssue.kind,
      sourceSchema: protectedSchemaIssue.schema || null,
      errorCode: protectedSchemaIssue.error?.code || null
    };
  }
  const exactSources = exactGasPressureTransportExactSources(
    importGraph,
    isExactAuthoritySourceFn
  );
  if (exactSources.length > 1) {
    quarantineWorkerRetainedGasCellFieldImport(data);
    return {
      status: 'blocked-ambiguous-exact-v4-gas-pressure-authority',
      applied: false,
      requested: true,
      exactAuthorityRejected: true,
      exactAuthorityCount: exactSources.length
    };
  }
  const exactRetainedSource = exactSources[0] || null;
  if (exactRetainedSource) {
    let schemaProperty;
    try {
      schemaProperty = exactGasPressureTransportOwnDataProperty(
        importGraph,
        exactRetainedSource,
        'schema'
      );
    } catch (error) {
      quarantineWorkerRetainedGasCellFieldImport(data);
      return {
        status: 'blocked-exact-gas-pressure-authority-schema-accessor',
        applied: false,
        requested: true,
        schemaRejected: true,
        errorCode: error?.code || null
      };
    }
    if (
      !schemaProperty.present
      || schemaProperty.value !== currentSchema
    ) {
      quarantineWorkerRetainedGasCellFieldImport(data);
      return {
        status: 'blocked-exact-gas-pressure-authority-schema-mismatch',
        applied: false,
        requested: true,
        schemaRejected: true
      };
    }
    const rawAliasIssue = exactGasPressureTransportRawAliasIssue(importGraph);
    if (rawAliasIssue) {
      quarantineWorkerRetainedGasCellFieldImport(data);
      return {
        status: rawAliasIssue.kind === 'accessor'
          ? 'blocked-exact-v4-gas-pressure-authority-raw-alias-accessor'
          : 'blocked-exact-v4-gas-pressure-authority-raw-alias',
        applied: false,
        requested: true,
        rawAliasRejected: true,
        rawAliasKey: rawAliasIssue.key,
        rawAliasIssue: rawAliasIssue.kind
      };
    }
    const retainedSource = exactRetainedSource;
    const workerDevice = data.deviceResult?.device || data.device || null;
    const description = workerDevice
      ? describeAuthorityFn(
          retainedSource,
          { device: workerDevice }
        )
      : null;
    if (!workerDevice || description?.deviceAuthenticated !== true) {
      quarantineWorkerRetainedGasCellFieldImport(data);
      return {
        status: workerDevice
          ? 'blocked-exact-v4-gas-pressure-authority-device-mismatch'
          : 'blocked-exact-v4-gas-pressure-authority-device-unavailable',
        applied: false,
        requested: true,
        deviceRejected: true
      };
    }
    const rowCapacity = firstPositiveInteger([
      description.pressureCellCapacity
    ]);
    const rowStrideFloats = firstPositiveInteger([
      description.pressureCellStrideFloats
    ]);
    let deviceId;
    try {
      const valueFor = (candidate, key) => (
        exactGasPressureTransportOwnDataProperty(
          importGraph,
          candidate,
          key
        ).value
      );
      deviceId = valueFor(retainedSource, 'deviceId') || null;
    } catch (error) {
      quarantineWorkerRetainedGasCellFieldImport(data);
      return {
        status: error?.code === 'ERR_ULG_WORKER_GAS_AUTHORITY_ACCESSOR'
          ? 'blocked-exact-v4-gas-pressure-authority-readiness-accessor'
          : 'blocked-exact-v4-gas-pressure-authority-readiness-inspection',
        applied: false,
        requested: true,
        readinessRejected: true,
        errorCode: error?.code || null
      };
    }
    if (
      !description
      || description.releaseScheduledObserved === true
      || description.releasedObserved === true
      || description.terminalObserved === true
      || description.consumerSubmittedObserved === true
      || description.consumerBorrowedObserved === true
      || rowCapacity <= 0
      || rowStrideFloats !== 12
    ) {
      quarantineWorkerRetainedGasCellFieldImport(data);
      return {
        status: 'blocked-exact-v4-gas-pressure-authority-unavailable',
        applied: false,
        requested: true
      };
    }
    let approvedAdmissions;
    try {
      approvedAdmissions =
        exactGasPressureTransportApprovedAdmissions(importGraph);
    } catch (error) {
      quarantineWorkerRetainedGasCellFieldImport(data);
      return {
        status: error?.code === 'ERR_ULG_WORKER_GAS_AUTHORITY_ACCESSOR'
          ? 'blocked-exact-v4-gas-pressure-authority-admission-accessor'
          : 'blocked-exact-v4-gas-pressure-authority-admission-inspection',
        applied: false,
        requested: true,
        admissionRejected: true,
        errorCode: error?.code || null
      };
    }
    if (approvedAdmissions.length !== 1) {
      quarantineWorkerRetainedGasCellFieldImport(data);
      return {
        status: approvedAdmissions.length === 0
          ? 'blocked-exact-v4-gas-pressure-authority-admission-missing'
          : 'blocked-exact-v4-gas-pressure-authority-admission-ambiguous',
        applied: false,
        requested: true,
        admissionRejected: true,
        approvedAdmissionCount: approvedAdmissions.length
      };
    }
    const [{ admission, retainedSource: admittedSource }] =
      approvedAdmissions;
    if (admittedSource !== retainedSource) {
      quarantineWorkerRetainedGasCellFieldImport(data);
      return {
        status: 'blocked-exact-v4-gas-pressure-authority-admission-identity-mismatch',
        applied: false,
        requested: true,
        admissionRejected: true
      };
    }
    const nextImport = {
      schema: 'peercompute.ulg.pressure-interface-gas-cell-field-import.v0',
      status: 'pressure-interface-gas-cell-field-import-ready',
      sameDevice: true,
      deviceId,
      retainedGasCellFieldSource: retainedSource,
      pressureInterfaceGasPressureCellRowCount: 0,
      pressureInterfaceGasPressureCellRowCapacity: rowCapacity,
      gasPressureCellLogicalCountGpuAuthored: true,
      pressureInterfaceGasPressureCellRowStrideFloats: rowStrideFloats,
      pressureInterfaceGasPressureCellRowByteLength:
        rowCapacity * rowStrideFloats * Float32Array.BYTES_PER_ELEMENT,
      pressureInterfaceGasPressureCellRowsBufferRetained: true,
      gasPressureAuthorityTransport: 'same-worker-exact-opaque-v4',
      pressureInterfaceGasCellFieldAdmission: admission,
      authoritativeStateMutation: false
    };
    data.pressureInterfaceGasCellFieldImport = nextImport;
    data.gasCellFieldImport = nextImport;
    data.pressureInterfaceGasCellFieldAdmission = admission;
    return {
      status: 'applied-worker-retained-gas-cell-field-import',
      applied: true,
      requested: true,
      resolvedSource: 'worker-retained-exact-opaque-v4-authority',
      exactGasPressureAuthority: true,
      pressureInterfaceGasPressureCellRowCount: 0,
      pressureInterfaceGasPressureCellRowCapacity: rowCapacity,
      pressureInterfaceGasPressureCellRowStrideFloats: rowStrideFloats,
      pressureInterfaceGasPressureCellRowByteLength:
        rowCapacity * rowStrideFloats * Float32Array.BYTES_PER_ELEMENT
    };
  }
  const stableImportValue = exactGasPressureTransportMaterializedValue(
    importGraph,
    importValue,
    new Map(),
    isExactAuthoritySourceFn
  );
  const retainedSource = stableImportValue.retainedGasCellFieldSource
    || stableImportValue.pressureInterfaceGasCellFieldAdmission
      ?.retainedGasCellFieldSource
    || null;
  if (
    stableImportValue.schema === telemetrySchema
    || retainedSource?.schema === telemetrySchema
    || stableImportValue.telemetryOnly === true
    || retainedSource?.telemetryOnly === true
    || stableImportValue.bindable === false
    || retainedSource?.bindable === false
  ) {
    return {
      status: 'blocked-gas-pressure-authority-telemetry-non-bindable',
      applied: false,
      requested: true,
      telemetryRejected: true
    };
  }
  const existingBufferCandidate = stableImportValue.retainedGasPressureCellsBuffer
    || stableImportValue.gasPressureCellsBuffer
    || stableImportValue.pressureInterfaceGasPressureCellsBuffer
    || stableImportValue.retainedGasCellFieldSource?.gasPressureCellsBuffer
    || stableImportValue.retainedGasCellFieldSource?.retainedGasPressureCellsBuffer
    || stableImportValue.retainedGasCellFieldSource
      ?.pressureInterfaceGasPressureCellsBuffer
    || null;
  const existingBufferRef = existingBufferCandidate?.schema
    === 'peercompute.ulg.worker-retained-buffer-ref.v0'
    ? existingBufferCandidate.ref
    : null;
  const existingBuffer = existingBufferRef
    ? record?.retainedBuffers?.get?.(existingBufferRef) || null
    : existingBufferCandidate;
  if (existingBuffer && !existingBufferRef) {
    return {
      status: 'pressure-interface-gas-cell-import-buffer-already-present',
      applied: false,
      retainedGasPressureCellsBuffer: true
    };
  }
  const workerRefs = workerRetainedGasPressureBufferRefsFrom(
    stableImportValue
  );
  const retainedRefs = retainedGasPressureBufferRefsFrom(stableImportValue);
  const resolved = existingBuffer
    ? { ref: existingBufferRef, buffer: existingBuffer, source: 'worker-retained-buffer-ref-descriptor' }
    : resolveRetainedGasPressureBufferFromWorkerRefs(record, workerRefs)
    || resolveRetainedGasPressureBufferFromGenericRefs(record, retainedRefs)
    || resolveRetainedGasPressureBufferFromGenericRefs(record, workerRefs);
  const rowCount = firstPositiveInteger([
    stableImportValue.pressureInterfaceGasPressureCellRowCount,
    stableImportValue.gasPressureCellRowCount,
    retainedSource?.pressureInterfaceGasPressureCellRowCount
  ]);
  const rowStrideFloats = firstPositiveInteger([
    stableImportValue.pressureInterfaceGasPressureCellRowStrideFloats,
    stableImportValue.gasPressureCellRowStrideFloats,
    retainedSource?.pressureInterfaceGasPressureCellRowStrideFloats
  ], 12);
  const rowByteLength = firstPositiveInteger([
    stableImportValue.pressureInterfaceGasPressureCellRowByteLength,
    stableImportValue.gasPressureCellRowByteLength,
    retainedSource?.pressureInterfaceGasPressureCellRowByteLength
  ], rowCount * rowStrideFloats * Float32Array.BYTES_PER_ELEMENT);
  if (!resolved?.buffer || rowCount <= 0) {
    return {
      status: resolved?.buffer
        ? 'blocked-worker-retained-gas-cell-row-metadata-missing'
        : 'blocked-worker-retained-gas-cell-buffer-missing',
      applied: false,
      requested: true,
      workerRetainedGasPressureBufferRefs: workerRefs,
      retainedGasPressureBufferRefs: retainedRefs,
      pressureInterfaceGasPressureCellRowCount: rowCount,
      pressureInterfaceGasPressureCellRowByteLength: rowByteLength
    };
  }
  const nextImport = {
    ...stableImportValue,
    status: stableImportValue.status
      || 'pressure-interface-gas-cell-field-import-ready',
    retainedGasPressureCellsBuffer: resolved.buffer,
    gasPressureCellsBuffer: resolved.buffer,
    pressureInterfaceGasPressureCellsBuffer: resolved.buffer,
    pressureInterfaceGasPressureCellRowCount: rowCount,
    pressureInterfaceGasPressureCellRowStrideFloats: rowStrideFloats,
    pressureInterfaceGasPressureCellRowByteLength: rowByteLength,
    pressureInterfaceGasPressureCellRowsBufferRetained: true,
    gasPressureCellRowsBufferRetained: true,
    workerRetainedGasPressureBufferRefs: workerRefs,
    retainedGasPressureBufferRefs: retainedRefs,
    retainedGasCellFieldSource: retainedSource
      ? {
          ...retainedSource,
          pressureInterfaceGasPressureCellRowsBufferRetained: true,
          workerRetainedGasPressureBufferRefs: workerRefs,
          retainedGasPressureBufferRefs: retainedRefs
        }
      : retainedSource
  };
  data.pressureInterfaceGasCellFieldImport = nextImport;
  data.gasCellFieldImport = nextImport;
  data.pressureInterfaceGasCellFieldAdmission =
    nextImport.pressureInterfaceGasCellFieldAdmission
    || nextImport.gasCellFieldAdmission
    || nextImport.admission
    || data.pressureInterfaceGasCellFieldAdmission
    || null;
  return {
    status: 'applied-worker-retained-gas-cell-field-import',
    applied: true,
    requested: true,
    resolvedRef: resolved.ref,
    resolvedSource: resolved.source,
    workerRetainedGasPressureBufferRefs: workerRefs,
    retainedGasPressureBufferRefs: retainedRefs,
    pressureInterfaceGasPressureCellRowCount: rowCount,
    pressureInterfaceGasPressureCellRowStrideFloats: rowStrideFloats,
    pressureInterfaceGasPressureCellRowByteLength: rowByteLength
  };
}

export function stageUsesSphThermo(stageId) {
  return stageId === 'p2g' || stageId === 'g2p' || stageId === 'thermalPhase' || stageId === 'reactionProduct';
}

export function ensureWorkerRetainedThermoBuffer({ data, record, workerDeviceResult }) {
  if (record.retainedThermoBuffer) {
    return {
      status: 'worker-retained-thermo-ready',
      thermoBuffer: record.retainedThermoBuffer,
      sourceStage: record.retainedThermoBufferSourceStage || 'worker-retained-lane',
      thermoBufferByteLength: record.retainedThermoBufferByteLength || data?.sphParticleState?.thermo?.byteLength || null,
      seededFromCpu: record.retainedThermoBufferSeededFromCpu === true,
      copySrc: record.retainedThermoBufferCopySrc === true
    };
  }
  const uploadedThermoBuffer = data?.sphParticleUpload?.status === 'webgpu-uploaded'
    ? data.sphParticleUpload.thermoBuffer
    : null;
  if (uploadedThermoBuffer) {
    record.retainedThermoBuffer = uploadedThermoBuffer;
    record.retainedThermoBufferByteLength = data?.sphParticleState?.thermo?.byteLength || 0;
    record.retainedThermoBufferSourceStage = 'input-upload';
    record.retainedThermoBufferSeededFromCpu = false;
    record.retainedThermoBufferCopySrc = false;
    record.retainedThermoSnapshotRows = cloneFloat32Rows(data?.sphParticleState?.thermo);
    return {
      status: 'worker-retained-thermo-ready',
      thermoBuffer: record.retainedThermoBuffer,
      sourceStage: record.retainedThermoBufferSourceStage,
      thermoBufferByteLength: record.retainedThermoBufferByteLength || null,
      seededFromCpu: false,
      copySrc: false
    };
  }
  const device = workerDeviceResult?.device || data?.deviceResult?.device || null;
  const thermo = data?.sphParticleState?.thermo;
  const thermoBuffer = writeWorkerStorageBuffer(
    device,
    'ulg-worker-retained-sph-thermo-seed',
    thermo
  );
  if (!thermoBuffer) {
    return {
      status: 'blocked-worker-retained-thermo-input-missing',
      thermoBuffer: null,
      sourceStage: null,
      thermoBufferByteLength: thermo?.byteLength || null,
      seededFromCpu: false
    };
  }
  record.retainedThermoBuffer = thermoBuffer;
  record.retainedThermoBufferByteLength = thermo?.byteLength || 0;
  record.retainedThermoBufferSourceStage = 'cpu-seed';
  record.retainedThermoBufferSeededFromCpu = true;
  record.retainedThermoBufferCopySrc = true;
  record.retainedThermoSnapshotRows = cloneFloat32Rows(thermo);
  return {
    status: 'worker-retained-thermo-ready',
    thermoBuffer: record.retainedThermoBuffer,
    sourceStage: record.retainedThermoBufferSourceStage,
    thermoBufferByteLength: record.retainedThermoBufferByteLength || null,
    seededFromCpu: true,
    copySrc: true
  };
}

export function applyWorkerRetainedThermoInput({ stageId, data, record, workerDeviceResult }) {
  if (data?.preferWebGpu !== true || !stageUsesSphThermo(stageId)) return null;
  const thermo = ensureWorkerRetainedThermoBuffer({ data, record, workerDeviceResult });
  if (!thermo.thermoBuffer) {
    return {
      status: thermo.status,
      applied: false,
      stageId,
      thermoBufferByteLength: thermo.thermoBufferByteLength,
      seededFromCpu: false
    };
  }
  data.sphParticleUpload = {
    ...(data.sphParticleUpload || {}),
    schema: data.sphParticleUpload?.schema || 'peercompute.ulg.worker-retained-sph-particle-upload.v0',
    status: 'webgpu-uploaded',
    workerRetainedThermo: true,
    thermoBuffer: thermo.thermoBuffer
  };
  return {
    status: 'applied-worker-retained-thermo-input',
    applied: true,
    stageId,
    sourceStage: thermo.sourceStage,
    thermoBufferByteLength: thermo.thermoBufferByteLength,
    seededFromCpu: thermo.seededFromCpu,
    thermoBufferCopySrc: thermo.copySrc === true
  };
}

export function recordWorkerRetainedThermoOutput({ stageId, rawResult, record }) {
  const source = rawResult?.gpuResult || rawResult;
  if (!source?.thermoBuffer) return null;
  record.retainedThermoBuffer = source.thermoBuffer;
  record.retainedThermoBufferByteLength = source.thermoBufferByteLength || record.retainedThermoBufferByteLength || 0;
  record.retainedThermoBufferSourceStage = stageId;
  record.retainedThermoBufferSeededFromCpu = false;
  record.retainedThermoBufferCopySrc = true;
  record.retainedThermoSnapshotRows = null;
  return {
    status: 'adopted-worker-retained-thermo-output',
    stageId,
    thermoBufferByteLength: record.retainedThermoBufferByteLength || null,
    seededFromCpu: false
  };
}

export function applyWorkerAdoptedStorageRematerialization({
  stageId,
  data,
  record,
  workerDeviceResult,
  schroederLaneSeedStageId = WORKER_SCHROEDER_LANE_SEED_STAGE_ID,
  rematerializationStageIds = WORKER_ADOPTED_STORAGE_REMATERIALIZATION_STAGE_ID_SET
}) {
  const seed = data?.schroederAdoptedParticleStorageWorkerRematerializationSeed || null;
  const requested = data?.useSchroederAdoptedParticleStorageWorkerRematerialization === true;
  if (!requested || !rematerializationStageIds.has(stageId)) return null;
  const hotBufferKey = normalizeString(seed?.hotBufferKey, null);
  if (!seed || seed.ready !== true || !hotBufferKey) {
    return {
      status: 'blocked-worker-adopted-storage-rematerialization-seed-not-ready',
      requested: true,
      applied: false,
      hotBufferKey
    };
  }
  const device = workerDeviceResult?.device || data?.deviceResult?.device || null;
  if (!device) {
    return {
      status: 'blocked-worker-adopted-storage-rematerialization-device-missing',
      requested: true,
      applied: false,
      hotBufferKey
    };
  }
  const sourceStep = data?.sphParticleState?.step;
  const sourceTime = data?.sphParticleState?.time;
  if (
    !Number.isSafeInteger(sourceStep)
    || sourceStep < 0
    || sourceStep >= 0xffff_ffff
    || Object.is(sourceStep, -0)
    || !Number.isFinite(sourceTime)
    || sourceTime < 0
    || Object.is(sourceTime, -0)
    || !Object.is(data?.mlsMpmParticleState?.step, sourceStep)
    || !Object.is(data?.mlsMpmParticleState?.time, sourceTime)
  ) {
    return {
      status: 'blocked-worker-adopted-storage-rematerialization-source-clock-invalid',
      requested: true,
      applied: false,
      hotBufferKey
    };
  }
  let retained = record.adoptedStorageRematerialization || null;
  if (
    data.schroederLaneSeed?.eshkolSse1Engine !== true
    && (data.sphParticleState?.exactMass || data.sphParticleState?.coldExactMassInput)
  ) {
    if (
      stageId !== schroederLaneSeedStageId
      || sourceStep !== 0
      || sourceTime !== 0
      || retained
      || record.schroederLane
    ) {
      throw new TypeError('Exact cold inventory can initialize only a new zero-clock worker lane');
    }
    importSphExactParticleMassColdInput(data.sphParticleState, data.sphParticleState.coldExactMassInput);
    const sph = uploadSphGpuParticleBuffers(device, data.sphParticleState,
      { initialStorageGeneration: (data.schroederLaneSeed ?? data).lineage?.storageGeneration ?? null });
    let mls;
    try {
      mls = uploadMlsMpmGpuParticleBuffers(device, data.mlsMpmParticleState,
        { initialStorageGeneration: (data.schroederLaneSeed ?? data).lineage?.storageGeneration ?? null });
      for (const upload of [sph, mls]) Object.assign(upload, {
        workerRetained: true, sourceStage: 'schroeder-adopted-particle-storage-worker-rematerialization',
        step: 0, time: 0, slot: 0, sourceSlot: 0, nextSlot: 0
      });
      data.sphParticleUpload = sph;
      data.mlsMpmParticleUpload = mls;
      record.adoptedStorageRematerialization = {
        hotBufferKey,
        sourceStep,
        sourceTime,
        exactColdOwner: true,
        sphParticleUpload: sph,
        mlsMpmParticleUpload: mls,
        phaseCarrierPlan: sph.phaseCarrierPlan
      };
      record.phaseCarrierPlan = sph.phaseCarrierPlan;
      return {
        status: 'worker-rematerialized-adopted-storage',
        requested: true,
        applied: true,
        hotBufferKey,
        particleCount: sph.particleCount,
        exactColdInventory: true,
        rawGpuBufferPeerComputeTransfer: false
      };
    } catch (error) {
      destroySphGpuParticleBuffers(sph);
      if (mls) destroyMlsMpmGpuParticleBuffers(mls);
      throw error;
    }
  }
  let reused = false;
  const identityRequired = seed.identityRequired === true;
  const identityRevision = normalizeString(seed.identityRevision, null);
  const packedParticleCount = Math.max(0, Math.floor(Number(data?.sphParticleState?.particleCount) || 0));
  const authoritativeParticleCount = Math.max(0, Math.floor(Number(seed.authoritativeParticleCount) || 0));
  const outputParticleCapacity = Math.max(
    authoritativeParticleCount,
    Math.floor(Number(seed.outputParticleCapacity) || authoritativeParticleCount)
  );
  if (authoritativeParticleCount > 0 && packedParticleCount !== authoritativeParticleCount) {
    return {
      status: 'blocked-worker-adopted-storage-rematerialization-row-count-mismatch',
      requested: true,
      applied: false,
      hotBufferKey,
      packedParticleCount,
      authoritativeParticleCount
    };
  }
  let phaseCarrierPlan = null;
  try {
    phaseCarrierPlan = resolveWorkerPhaseCarrierPlan({
      data,
      seed,
      particleCount: packedParticleCount
    });
  } catch (error) {
    return {
      status: 'blocked-worker-adopted-storage-rematerialization-phase-carrier-plan-mismatch',
      requested: true,
      applied: false,
      hotBufferKey,
      packedParticleCount,
      errorName: error instanceof Error ? error.name : null,
      errorMessage: error instanceof Error ? error.message : String(error)
    };
  }
  if (
    retained
    && retained.hotBufferKey === hotBufferKey
    && retained.identityRequired === identityRequired
    && (!identityRequired || retained.identityRevision === identityRevision)
    && phaseCarrierPlansEqual(retained.phaseCarrierPlan, phaseCarrierPlan)
  ) {
    if (
      !Object.is(retained.sourceStep, sourceStep)
      || !Object.is(retained.sourceTime, sourceTime)
    ) {
      return {
        status: 'blocked-worker-adopted-storage-rematerialization-retained-clock-mismatch',
        requested: true,
        applied: false,
        hotBufferKey
      };
    }
    reused = true;
  } else {
    const state = data?.sphParticleState?.state;
    const thermo = data?.sphParticleState?.thermo;
    const mechanics = data?.mlsMpmParticleState?.mechanics;
    if (!ArrayBuffer.isView(state) || !ArrayBuffer.isView(thermo) || !ArrayBuffer.isView(mechanics)) {
      return {
        status: 'blocked-worker-adopted-storage-rematerialization-packed-rows-missing',
        requested: true,
        applied: false,
        hotBufferKey
      };
    }
    const identity = data?.sphParticleState?.identity;
    if (identityRequired) {
      const expectedIdentityStrideBytes = SPH_GPU_PARTICLE_IDENTITY_UINTS * Uint32Array.BYTES_PER_ELEMENT;
      const fourBufferRowsStale = data?.sphParticleState?.cpuStateStale === true
        || data?.sphParticleState?.cpuIdentityStale === true
        || data?.mlsMpmParticleState?.cpuStateStale === true;
      const fourBufferRowsComplete = state.length
          >= outputParticleCapacity * SPH_GPU_PARTICLE_STATE_FLOATS
        && thermo.length >= outputParticleCapacity * SPH_GPU_PARTICLE_THERMO_FLOATS
        && mechanics.length >= outputParticleCapacity * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS
        && identity instanceof Uint32Array
        && identity.length >= outputParticleCapacity * SPH_GPU_PARTICLE_IDENTITY_UINTS;
      const identityContractAccepted = seed.particleIdentityMutationApproved === true
        && seed.requiresAuthoritativeFourBufferRows === true
        && seed.identitySchema === ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA
        && seed.identityStrideBytes === expectedIdentityStrideBytes;
      if (fourBufferRowsStale || !fourBufferRowsComplete || !identityContractAccepted) {
        return {
          status: 'blocked-worker-adopted-storage-rematerialization-authoritative-four-buffer-snapshot-required',
          requested: true,
          applied: false,
          hotBufferKey,
          identityRequired: true,
          fourBufferRowsStale,
          fourBufferRowsComplete,
          identityContractAccepted,
          outputParticleCapacity
        };
      }
    }
    if (retained) {
      retained.stateBuffer?.destroy?.();
      retained.thermoBuffer?.destroy?.();
      retained.mechanicsBuffer?.destroy?.();
      retained.identityBuffer?.destroy?.();
    }
    retained = {
      hotBufferKey,
      sourceStep,
      sourceTime,
      seedSchema: seed.schema || null,
      materializationMode: seed.materializationMode || 'peer-local-gpu-rematerialization-from-descriptor-seed',
      particleCount: packedParticleCount,
      authoritativeParticleCount: authoritativeParticleCount || packedParticleCount,
      outputParticleCapacity,
      identityRequired,
      identityRevision,
      identitySchema: identityRequired ? seed.identitySchema : null,
      identityStrideBytes: identityRequired ? seed.identityStrideBytes : 0,
      phaseCarrierPlan: phaseCarrierPlan ? { ...phaseCarrierPlan } : null,
      stateBuffer: writeWorkerStorageBuffer(device, 'ulg-worker-adopted-storage-state', state),
      thermoBuffer: writeWorkerStorageBuffer(device, 'ulg-worker-adopted-storage-thermo', thermo),
      mechanicsBuffer: writeWorkerStorageBuffer(device, 'ulg-worker-adopted-storage-mechanics', mechanics),
      identityBuffer: identityRequired
        ? writeWorkerStorageBuffer(device, 'ulg-worker-adopted-storage-identity', identity)
        : null,
      stateBufferByteLength: state.byteLength,
      thermoBufferByteLength: thermo.byteLength,
      mechanicsBufferByteLength: mechanics.byteLength,
      identityBufferByteLength: identityRequired ? identity.byteLength : 0
    };
    if (
      !retained.stateBuffer
      || !retained.thermoBuffer
      || !retained.mechanicsBuffer
      || (identityRequired && !retained.identityBuffer)
    ) {
      retained.stateBuffer?.destroy?.();
      retained.thermoBuffer?.destroy?.();
      retained.mechanicsBuffer?.destroy?.();
      retained.identityBuffer?.destroy?.();
      return {
        status: 'blocked-worker-adopted-storage-rematerialization-buffer-create-failed',
        requested: true,
        applied: false,
        hotBufferKey
      };
    }
    record.adoptedStorageRematerialization = retained;
  }
  record.phaseCarrierPlan = retained.phaseCarrierPlan
    ? { ...retained.phaseCarrierPlan }
    : null;
  data.sphParticleUpload = {
    schema: ULG_SPH_GPU_PARTICLE_BUFFER_SET_SCHEMA,
    status: 'webgpu-uploaded',
    workerRetained: true,
    sourceStage: 'schroeder-adopted-particle-storage-worker-rematerialization',
    step: retained.sourceStep,
    time: retained.sourceTime,
    slot: 0,
    sourceSlot: 0,
    nextSlot: 0,
    particleCount: retained.particleCount,
    stateStrideBytes:
      SPH_GPU_PARTICLE_STATE_FLOATS * Float32Array.BYTES_PER_ELEMENT,
    thermoStrideBytes:
      SPH_GPU_PARTICLE_THERMO_FLOATS * Float32Array.BYTES_PER_ELEMENT,
    stateBufferByteLength: retained.stateBufferByteLength,
    thermoBufferByteLength: retained.thermoBufferByteLength,
    stateBuffer: retained.stateBuffer,
    thermoBuffer: retained.thermoBuffer,
    identityBuffer: retained.identityBuffer,
    identityRequired: retained.identityRequired,
    identityRevision: retained.identityRevision,
    identitySchema: retained.identitySchema,
    identityStrideBytes: retained.identityStrideBytes,
    identityBufferByteLength: retained.identityBufferByteLength,
    phaseCarrierPlan: retained.phaseCarrierPlan ? { ...retained.phaseCarrierPlan } : null,
    renderDomainKeys: { ...(seed.renderDomainKeys || {}) }
  };
  data.mlsMpmParticleUpload = {
    schema: ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SET_SCHEMA,
    status: 'webgpu-uploaded',
    workerRetained: true,
    sourceStage: 'schroeder-adopted-particle-storage-worker-rematerialization',
    step: retained.sourceStep,
    time: retained.sourceTime,
    slot: 0,
    sourceSlot: 0,
    nextSlot: 0,
    particleCount: retained.particleCount,
    mechanicsStrideBytes:
      MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS * Float32Array.BYTES_PER_ELEMENT,
    mechanicsBufferByteLength: retained.mechanicsBufferByteLength,
    phaseCarrierPlan: retained.phaseCarrierPlan ? { ...retained.phaseCarrierPlan } : null,
    mechanicsBuffer: retained.mechanicsBuffer
  };
  return {
    status: 'worker-rematerialized-adopted-storage',
    requested: true,
    applied: true,
    reusedRetainedBuffers: reused,
    hotBufferKey,
    materializationMode: retained.materializationMode,
    particleCount: retained.particleCount,
    authoritativeParticleCount: retained.authoritativeParticleCount,
    stateBufferByteLength: retained.stateBufferByteLength,
    thermoBufferByteLength: retained.thermoBufferByteLength,
    mechanicsBufferByteLength: retained.mechanicsBufferByteLength,
    identityRequired: retained.identityRequired,
    identityRevision: retained.identityRevision,
    identityBufferByteLength: retained.identityBufferByteLength,
    phaseCarrierPlan: retained.phaseCarrierPlan ? { ...retained.phaseCarrierPlan } : null,
    phaseCarrierPlanPropagatedToUploads: Boolean(
      retained.phaseCarrierPlan
      && phaseCarrierPlansEqual(data.sphParticleUpload.phaseCarrierPlan, retained.phaseCarrierPlan)
      && phaseCarrierPlansEqual(data.mlsMpmParticleUpload.phaseCarrierPlan, retained.phaseCarrierPlan)
    ),
    rawGpuBufferPeerComputeTransfer: false
  };
}

export function applyWorkerRetainedContinuationInput({
  stageId,
  data,
  record,
  workerDeviceResult
}) {
  const requested = data?.useWorkerRetainedG2pInput === true;
  if (!requested || stageId !== 'p2g') return null;
  const source = retainedG2pOutput(record);
  if (!source) {
    return {
      status: 'blocked-worker-retained-g2p-input-missing',
      requested: true,
      sourceStage: 'g2p'
    };
  }
  const thermo = ensureWorkerRetainedThermoBuffer({ data, record, workerDeviceResult });
  if (!thermo.thermoBuffer) {
    return {
      status: 'blocked-worker-retained-thermo-upload-missing',
      requested: true,
      sourceStage: 'g2p',
      thermoInputStatus: thermo.status
    };
  }
  data.sphParticleUpload = {
    ...(data.sphParticleUpload || {}),
    schema: data.sphParticleUpload?.schema || 'peercompute.ulg.worker-retained-sph-particle-upload.v0',
    status: 'webgpu-uploaded',
    workerRetained: true,
    sourceStage: 'g2p',
    particleCount: data?.sphParticleState?.particleCount ?? source.particleCount ?? null,
    stateBuffer: source.stateBuffer,
    thermoBuffer: record.retainedThermoBuffer
  };
  data.mlsMpmParticleUpload = {
    schema: 'peercompute.ulg.worker-retained-mls-mpm-particle-upload.v0',
    status: 'webgpu-uploaded',
    workerRetained: true,
    sourceStage: 'g2p',
    particleCount: data?.mlsMpmParticleState?.particleCount ?? data?.sphParticleState?.particleCount ?? null,
    mechanicsBuffer: source.mechanicsBuffer
  };
  return {
    status: 'applied-worker-retained-g2p-input',
    requested: true,
    sourceStage: 'g2p',
    stateBufferByteLength: source.stateBufferByteLength ?? null,
    mechanicsBufferByteLength: source.mechanicsBufferByteLength ?? null,
    thermoBufferRetained: true,
    thermoBufferSourceStage: thermo.sourceStage,
    thermoBufferSeededFromCpu: thermo.seededFromCpu,
    thermoBufferCopySrc: thermo.copySrc === true
  };
}

export function compactWorkerPhaseVolumeSurfaceStressSubmission(step = null) {
  const submission = step?.gridUpdate?.phaseVolumeSurfaceStressSubmission
    ?? step?.phaseVolumeSurfaceStressSubmission
    ?? null;
  if (!submission) return null;
  return {
    schema: submission.schema ?? null,
    status: submission.status ?? null,
    requested: submission.requested === true,
    submitted: submission.submitted === true,
    dispatchCount: submission.dispatchCount ?? null,
    entryPoints: [...(submission.entryPoints || [])],
    lifecycleDispatchCount: submission.lifecycleDispatchCount ?? null,
    lifecycleMode: submission.lifecycleMode ?? null,
    ambientBuoyancyMode: submission.ambientBuoyancyMode ?? null,
    generationId: submission.generationId ?? null,
    selectedLevel: submission.selectedLevel ?? null,
    levelRole: submission.levelRole ?? null,
    twoLevel: submission.twoLevel === true,
    fieldCompletionOrdinal: submission.fieldCompletionOrdinal ?? null,
    materialTableSchema: submission.materialTableSchema ?? null,
    phaseRecordCount: submission.phaseRecordCount ?? null,
    positiveSurfaceTensionPhaseRecordCount:
      submission.positiveSurfaceTensionPhaseRecordCount ?? null,
    surfaceTensionCoefficientStatus:
      submission.surfaceTensionCoefficientStatus ?? null,
    authority: submission.authority ?? null,
    verification: submission.verification ?? null
  };
}

export function compactWorkerResidentProductHistoryEvidence(step = null) {
  const residentProductMass = step?.nextParticleUploads?.residentProductMass
    ?? step?.residentProductMass
    ?? null;
  if (!residentProductMass) return null;
  const countAuthority = residentProductMass.productEventLiveCountAuthority
    ?? null;
  return {
    schema:
      'peercompute.ulg.worker-resident-product-history-evidence.v0',
    status: 'worker-resident-product-history-evidence-ready',
    residentProductMassStatus:
      step?.residentProductMassStatus
      ?? residentProductMass.status
      ?? null,
    productEventBufferRetained:
      residentProductMass.productEventBufferRetained === true,
    productEventBufferByteLength:
      residentProductMass.productEventBufferByteLength ?? null,
    productEventRowCount:
      residentProductMass.productEventRowCount ?? null,
    compactionStatus:
      residentProductMass.productEventCompactionStatus ?? null,
    gpuCommitStatus:
      residentProductMass.productEventGpuCommitStatus ?? null,
    arenaStatus:
      residentProductMass.productEventHistoryArenaStatus ?? null,
    generation: countAuthority?.generation ?? null,
    seal: countAuthority?.seal ?? null,
    gridCouplingStatus:
      step?.residentProductMassGridCouplingStatus ?? null,
    countAuthority:
      step?.residentProductMassInputProductEventCountAuthority ?? null,
    rowCapacity:
      step?.residentProductMassInputProductEventRowCapacity ?? null,
    countHostKnown:
      step?.residentProductMassInputProductEventCountHostKnown ?? null,
    dispatchMode:
      step?.residentProductMassProductEventDispatchMode ?? null
  };
}

export function exactWorkerPhaseVolumeSurfaceStressSubmission(
  submission,
  { generationId = null, selectedLevel = null } = {}
) {
  return Boolean(
    submission?.schema
      === 'peercompute.ulg.schroeder-phase-volume-surface-stress-submission.v2'
    && submission?.status
      === 'eighteen-pass-central-bond-surface-stress-submitted-unverified'
    && submission.requested === true
    && submission.submitted === true
    && Number(submission.dispatchCount) === 18
    && Array.isArray(submission.entryPoints)
    && submission.entryPoints.join('|') === [
      'stage_surface_stress_x_even',
      'stage_surface_stress_x_odd',
      'stage_surface_stress_y_even',
      'stage_surface_stress_y_odd',
      'stage_surface_stress_z_even',
      'stage_surface_stress_z_odd',
      'stage_surface_stress_xy_positive_even',
      'stage_surface_stress_xy_positive_odd',
      'stage_surface_stress_xy_negative_even',
      'stage_surface_stress_xy_negative_odd',
      'stage_surface_stress_xz_positive_even',
      'stage_surface_stress_xz_positive_odd',
      'stage_surface_stress_xz_negative_even',
      'stage_surface_stress_xz_negative_odd',
      'stage_surface_stress_yz_positive_even',
      'stage_surface_stress_yz_positive_odd',
      'stage_surface_stress_yz_negative_even',
      'stage_surface_stress_yz_negative_odd'
    ].join('|')
    && (
      (Number(submission.lifecycleDispatchCount) === 21
        && submission.lifecycleMode
          === 'standalone-s9ab-initialize-ambient-eighteen-central-bonds-validate-commit'
        && submission.ambientBuoyancyMode
          === 'field-local-s9ab-current-volume-ambient-source')
      || (Number(submission.lifecycleDispatchCount) === 18
        && submission.lifecycleMode
          === 'integrated-s9c-transport-eighteen-central-bonds-validate-commit'
        && submission.ambientBuoyancyMode
          === 'integrated-s9c-current-volume-ambient-source')
    )
    && submission.levelRole === 'single'
    && submission.twoLevel === false
    && Number(submission.fieldCompletionOrdinal) >= 1
    && Number(submission.phaseRecordCount) > 0
    && Number(submission.positiveSurfaceTensionPhaseRecordCount) > 0
    && submission.surfaceTensionCoefficientStatus
      === 'positive-surface-tension-coefficient-ready'
    && submission.verification === 'queue-submitted-no-full-readback'
    && submission.authority
      === 'exact-s9-phase-volume-moment-and-mechanics-material-records'
    && Number(submission.selectedLevel) === Number(selectedLevel)
    && (
      generationId == null
      || String(submission.generationId) === String(generationId)
    )
  );
}

export function captureWorkerLaneFingerprint(
  device,
  sphUpload,
  stepCount = 1,
  {
    gpuBufferUsage = WORKER_GPU_BUFFER_USAGE,
    gpuMapMode = WORKER_GPU_MAP_MODE
  } = {}
) {
  const target = globalThis.__ulgFingerprintStep;
  if (!Number.isInteger(target)) return;
  const fingerprint = (globalThis.__ulgLaneFingerprint ??= { adopted: 0, capture: null, missed: null });
  const before = fingerprint.adopted;
  fingerprint.adopted += Math.max(1, Math.round(Number(stepCount) || 1));
  if (!fingerprint.capture && !fingerprint.missed && before < target && fingerprint.adopted > target) {
    fingerprint.missed = { target, before, after: fingerprint.adopted };
  }
  if (fingerprint.adopted !== target || fingerprint.capture || !device || !sphUpload?.stateBuffer) return;
  const encoder = device.createCommandEncoder();
  const copy = (buffer) => {
    if (!buffer?.size) return null;
    const out = device.createBuffer({ size: buffer.size, usage: gpuBufferUsage.MAP_READ | gpuBufferUsage.COPY_DST });
    encoder.copyBufferToBuffer(buffer, 0, out, 0, buffer.size);
    return out;
  };
  fingerprint.capture = {
    step: target,
    particleCount: sphUpload.particleCount ?? null,
    stateStrideFloats: Number.isFinite(sphUpload.stateStrideBytes) ? sphUpload.stateStrideBytes / 4 : null,
    state: copy(sphUpload.stateBuffer),
    thermo: copy(sphUpload.thermoBuffer)
  };
  device.queue.submit([encoder.finish()]);
  fingerprint.read ??= async () => {
    const capture = fingerprint.capture;
    if (!capture) return null;
    if (capture.result) return capture.result;
    const exportRaw = globalThis.__ulgFingerprintExport === true;
    const raw = {};
    const hashKeep = async (buffer, key) => {
      if (!buffer) return null;
      await buffer.mapAsync(gpuMapMode.READ);
      const bytes = buffer.getMappedRange().slice(0);
      buffer.unmap();
      if (exportRaw) raw[key] = Array.from(new Float32Array(bytes));
      const words = new Uint32Array(bytes);
      let h = 0x811c9dc5;
      for (const word of words) {
        for (let k = 0; k < 4; k++) {
          h ^= (word >>> (8 * k)) & 0xff;
          h = Math.imul(h, 0x01000193) >>> 0;
        }
      }
      return { bytes: words.byteLength, hash: h.toString(16) };
    };
    capture.result = {
      step: capture.step,
      particleCount: capture.particleCount,
      stateStrideFloats: capture.stateStrideFloats ?? null,
      state: await hashKeep(capture.state, 'state'),
      thermo: await hashKeep(capture.thermo, 'thermo'),
      ...(exportRaw ? { raw } : {})
    };
    return capture.result;
  };
}

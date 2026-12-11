// Extracted pure leaf module from src/runtime/sph/sphMlsMpmGpuStep.js.

import {
  SCHROEDER_SPATIAL_SOURCE_ADAPTER_EXACT_NEAR_QUERY,
  ULG_SCHROEDER_SPATIAL_EXACT_NEAR_VIEW_SCHEMA,
  ULG_SPH_PRESSURE_INTERFACE_FORCE_SOLVER_SCHEMA
} from '../../../ulg-gpu-abi/src/index.js';
import {
  requestOpticalGpuDevice
} from '../material/opticalGpuBuffers.js';
import {
  deferSubmittedWorkCleanup
} from '../webgpuComputeLayout.js';
import {
  createSphCpuSeededGasPressureAuthorityGpu,
  discardSphCpuSeededGasPressureAuthorityGpu,
  isExactSphCpuSeededGasPressureAuthorityGpu
} from './sphCpuSeededGasPressureAuthorityGpu.js';
import {
  createGpuReadbackTelemetryAccumulator
} from './sphGpuReadbackTelemetry.js';

function createSphGasCellEosProducerStageTaskEvidenceRecord(ctx, result = {}, {
  computeTaskId = null,
  lawGraphNode = null,
  gpuFenceRequirement = null,
  cpuSeededGasPressureAuthority = null,
  cpuSeededGasPressureAuthorityDevice = null
} = {}) {
  const acceptedBackend = result?.backend === 'webgpu' || result?.backend === 'cpu-reference';
  const retainedFieldReady = ctx.retainedGasCellEosProducerSourceReady(result);
  const exactV4AuthorityReady = Boolean(
    retainedFieldReady
    && result?.retainedGasCellFieldSource?.schema
      === ctx.ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA
    && ctx.isExactSphSpatialGasPressureAuthoritySource(
      result.retainedGasCellFieldSource
    )
  );
  const cpuSeededGasPressureAuthorityReady = Boolean(
    cpuSeededGasPressureAuthorityDevice
    && isExactSphCpuSeededGasPressureAuthorityGpu(
      cpuSeededGasPressureAuthority
        || result?.cpuSeededGasPressureAuthority,
      cpuSeededGasPressureAuthorityDevice
    )
  );
  const observedFieldReady = !exactV4AuthorityReady && (retainedFieldReady || (
    result?.gasCellField?.localPressureGradientReady === true
    && Array.isArray(result?.gasCellField?.cells)
    && result.gasCellField.cells.length > 0
  ) || result?.localPressureGradientReady === true);
  const fieldReady = exactV4AuthorityReady
    || cpuSeededGasPressureAuthorityReady
    || observedFieldReady;
  const rowCount = Math.max(0, ctx.finiteNumber(result?.pressureInterfaceGasPressureCellRowCount, 0));
  const rowCapacity = Math.max(0, ctx.finiteNumber(
    result?.pressureInterfaceGasPressureCellRowCapacity
      ?? result?.gasPressureCellRowCapacity
      ?? result?.exactGasPressureAuthorityDescription?.pressureCellCapacity
      ?? result?.retainedGasCellFieldSource
        ?.pressureInterfaceGasPressureCellRowCapacity
      ?? result?.retainedGasCellFieldSource?.gasPressureCellRowCapacity,
    0
  ));
  const logicalRowAuthorityReady = exactV4AuthorityReady
    ? rowCapacity > 0
    : rowCount > 0;
  const passed = acceptedBackend && fieldReady && logicalRowAuthorityReady;
  return {
    schema: ctx.ULG_SPH_GAS_CELL_EOS_PRODUCER_STAGE_TASK_EVIDENCE_SCHEMA,
    passed,
    status: passed ? 'gas-cell-eos-producer-stage-task-evidence-pass' : 'gas-cell-eos-producer-stage-task-evidence-fail',
    reason: passed
      ? (exactV4AuthorityReady
          ? 'resident-gas-cell-eos-producer-stage-issued-exact-gpu-pressure-authority'
          : cpuSeededGasPressureAuthorityReady
            ? 'resident-gas-cell-eos-producer-stage-issued-exact-cpu-seeded-gpu-pressure-authority'
          : 'resident-gas-cell-eos-producer-stage-produced-local-pressure-field')
      : (!acceptedBackend
          ? 'gas-cell-eos-producer-stage-backend-invalid'
          : (result?.gasCellField?.localPressureGradientStatus || result?.status || 'gas-cell-eos-producer-stage-field-unavailable')),
    computeTaskId,
    lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-resident-gas-cell-eos-law',
    solverId: lawGraphNode?.solverId || 'ulg-sph-gas-cell-eos-producer-stage',
    stageId: 'gasCellEosProducer',
    executionSource: result?.executionSource
      || 'deriveLocalGasCellPressureFieldFromSpatialGasLedger',
    backend: result?.backend || null,
    acceptedBackend,
    executionStatus: result?.status || null,
    readbackMode: result?.readbackMode || null,
    fullReadbackPerformed: result?.fullReadbackPerformed === true,
    normalHotLoopReadbackFree: result?.normalHotLoopReadbackFree === true,
    localPressureGradientReady:
      observedFieldReady || cpuSeededGasPressureAuthorityReady,
    retainedLocalPressureGradientReady:
      retainedFieldReady && !exactV4AuthorityReady,
    gpuPressureAuthorityReady:
      exactV4AuthorityReady || cpuSeededGasPressureAuthorityReady,
    gasPressureCellLogicalCountGpuAuthored: exactV4AuthorityReady,
    hostMaterializedRowCount: Math.max(0, ctx.finiteNumber(result?.hostMaterializedRowCount, 0)),
    localPressureGradientStatus: result?.localPressureGradientStatus
      || result?.gasCellField?.localPressureGradientStatus
      || null,
    pressureFieldMode: result?.pressureFieldMode
      || result?.gasCellField?.pressureFieldMode
      || null,
    pressureFieldResolution: result?.pressureFieldResolution
      || result?.gasCellField?.pressureFieldResolution
      || null,
    pressureInterfaceGasPressureCellRowCount: rowCount,
    pressureInterfaceGasPressureCellRowCapacity: rowCapacity,
    pressureInterfaceGasPressureCellRowStrideFloats: Math.max(0, ctx.finiteNumber(result?.pressureInterfaceGasPressureCellRowStrideFloats, 0)),
    pressureInterfaceGasPressureCellRowByteLength: Math.max(0, ctx.finiteNumber(result?.pressureInterfaceGasPressureCellRowByteLength, 0)),
    pressureInterfaceGasPressureCellRowsBufferRetained: result?.pressureInterfaceGasPressureCellRowsBufferRetained === true,
    retainedGasCellFieldSourceReady: result?.retainedGasCellFieldSourceReady === true,
    retainedGasCellFieldSourceStatus: result?.retainedGasCellFieldSourceStatus || null,
    spatialGasSpeciesLedgerSchema: result?.spatialGasSpeciesLedgerSchema
      || result?.gasCellField?.spatialGasSpeciesLedgerSchema
      || null,
    spatialGasSpeciesLedgerStatus: result?.spatialGasSpeciesLedgerStatus
      || result?.gasCellField?.spatialGasSpeciesLedgerStatus
      || null,
    gpuFenceRequired: gpuFenceRequirement?.required === true,
    readFamilies: ['resident-spatial-gas-species-ledger', 'resident-product-mass'],
    candidateWriteFamilies: ['resident-gas-pressure'],
    authoritativeWriteFamilies: [],
    mustNotWriteFamilies: ['pressure-interface-force-rows', 'sph-particle-state', 'mls-mpm-mechanics', 'sph-thermo-phase'],
    promotionStatus: 'gas-cell-eos-producer-stage-task-evidence-only-not-authoritative',
    scientificValidation: false,
    gasValidation: result?.gasValidation === true
      || result?.gasCellField?.gasValidation === true,
    fullPhysicsValidation: false
  };
}

function createSphGasCellEosProducerStageGpuFenceReportRecord(ctx, 
  result = {},
  requirement = {},
  {
    cpuSeededGasPressureAuthority = null,
    cpuSeededGasPressureAuthorityDevice = null
  } = {}
) {
  const required = requirement?.required === true;
  const exactV4Authority = Boolean(
    result?.retainedGasCellFieldSource
    && ctx.isExactSphSpatialGasPressureAuthoritySource(
      result.retainedGasCellFieldSource
    )
  );
  const exactCpuSeededAuthority = Boolean(
    cpuSeededGasPressureAuthorityDevice
    && isExactSphCpuSeededGasPressureAuthorityGpu(
      cpuSeededGasPressureAuthority
        || result?.cpuSeededGasPressureAuthority,
      cpuSeededGasPressureAuthorityDevice
    )
  );
  const delegatedToFinalConsumerOwner = Boolean(
    result?.backend === 'webgpu'
    && result?.queueCompletionStatus === 'queue-submitted-no-host-wait'
    && (exactV4Authority || exactCpuSeededAuthority)
  );
  const webgpuCompleted = result?.backend !== 'webgpu'
    || result?.queueCompletionStatus === 'queue-work-completed'
    || delegatedToFinalConsumerOwner;
  const fenceSatisfied = !required || webgpuCompleted;
  return {
    schema: ctx.PEERCOMPUTE_GPU_FENCE_REPORT_SCHEMA,
    required,
    fenceSatisfied,
    status: fenceSatisfied ? 'gpu-fence-satisfied' : 'gpu-fence-unsatisfied',
    reason: fenceSatisfied
      ? (required
          ? (delegatedToFinalConsumerOwner
              ? 'gas-cell-eos-producer-ordered-before-final-pressure-consumer-owner-fence'
              : 'gas-cell-eos-producer-stage-queue-completion-evidenced')
          : 'gpu-fence-not-required')
      : 'gas-cell-eos-producer-stage-queue-completion-not-evidenced',
    laneId: requirement?.laneId || null,
    stateKey: requirement?.stateKey || null,
    source: 'ulg-sph-gas-cell-eos-producer-stage-compute-task',
    backend: result?.backend || null,
    readbackMode: result?.readbackMode || null,
    fullReadbackPerformed: result?.fullReadbackPerformed === true,
    queueCompletionStatus: result?.queueCompletionStatus || null,
    queueCompletionMethod: result?.queueCompletionMethod || null,
    fenceDelegatedToFinalConsumerOwner: delegatedToFinalConsumerOwner,
    fenceDelegationAuthority: exactV4Authority
      ? 'exact-v4-gas-pressure-authority'
      : exactCpuSeededAuthority
        ? 'exact-cpu-seeded-gas-pressure-authority'
        : null
  };
}

export function createSphGasCellEosProducerStageComputeTaskRecord(ctx, {
  modulePath,
  taskId = null,
  taskFamily = 'ulg-sph-gas-cell-eos-producer-stage',
  solverId = 'ulg-sph-gas-cell-eos-producer-stage',
  owner = 'ulg-resident-gas-cell-eos-law',
  lawGraphId = 'peercompute.ulg.local-sph-law-closure-graph',
  lawGraphNodeId = 'ulg-resident-gas-cell-eos-law',
  laneId = 'ulg:gas-cell-eos-producer-stage:active',
  stateKey = 'ulg:gas-cell-eos-producer-stage-state',
  domainKey = null,
  localExecution = 'inline',
  queueFencePolicy = 'queue.onSubmittedWorkDone-before-admission',
  readFamilies = ['resident-spatial-gas-species-ledger', 'resident-product-mass'],
  writeFamilies = ['resident-gas-pressure'],
  retainedBufferRefs = ['resident-gas-pressure-cells-buffer'],
  returnEnvelope = true,
  suppressCommitDelta = true,
  ...stageOptions
} = {}) {
  if (typeof modulePath !== 'string' || modulePath.trim() === '') {
    throw new Error('createSphGasCellEosProducerStageComputeTask requires a modulePath for the ULG gas-cell EOS producer stage task handler');
  }
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuResidentLaneId: _ignoredLaneId,
    gpuResidentLaneStateKey: _ignoredLaneStateKey,
    gpuResidentLaneDomainKey: _ignoredLaneDomainKey,
    ...taskStageOptions
  } = stageOptions;
  const readbackMode = taskStageOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE;
  const estimatedRows = ctx.estimatedGasCellEosRowCount(taskStageOptions);
  const retainedBytes = estimatedRows * ctx.SPH_GAS_PRESSURE_CELL_FLOATS * Float32Array.BYTES_PER_ELEMENT;
  const producerImportGraph = ctx.retainedGasCellImportGraph(
    taskStageOptions.spatialGasLedgerProducerResult || null
  );
  const producerRetainedGasCellFieldSource =
    ctx.retainedGasCellSourceFromImportGraph(producerImportGraph);
  const exactOpaqueProducerHandoff = Boolean(
    producerRetainedGasCellFieldSource
    && ctx.isExactSphSpatialGasPressureAuthoritySource(
      producerRetainedGasCellFieldSource
    )
  );
  const opaqueCpuSeededDirectHandoff = Boolean(
    taskStageOptions.preferWebGpu === true
    && readbackMode === ctx.NO_FULL_READBACK_MODE
    && taskStageOptions.retainGasPressureCellsBuffer !== false
  );
  const effectiveRetainedBufferRefs = exactOpaqueProducerHandoff
    || opaqueCpuSeededDirectHandoff
    ? []
    : retainedBufferRefs;
  const retainedProducerHandoff = Boolean(
    taskStageOptions.spatialGasLedgerProducerResult?.retainedGasCellFieldSourceReady === true
    || exactOpaqueProducerHandoff
    || taskStageOptions.retainedSpatialGasLedgerSource?.schema
      === ctx.ULG_SPH_RETAINED_SPATIAL_GAS_LEDGER_SOURCE_SCHEMA_EXACT
  );
  const requiresGpuLane = taskStageOptions.preferWebGpu === true
    || readbackMode === ctx.NO_FULL_READBACK_MODE
    || retainedProducerHandoff
    || taskStageOptions.spatialGasSpeciesLedger?.spatialGasSourceBufferRetained === true
    || taskStageOptions.gasPressureSummary?.spatialGasSpeciesLedger?.spatialGasSourceBufferRetained === true
    || taskStageOptions.pressureSummary?.spatialGasSpeciesLedger?.spatialGasSourceBufferRetained === true;
  const lawGraphNode = ctx.createResidentLawGraphNodeTaskRef({
    graphId: lawGraphId,
    nodeId: lawGraphNodeId,
    solverId,
    readFamilies,
    writeFamilies,
    requiredClosures: ['ideal-gas-law', 'spatial-gas-species-ledger'],
    validationGates: [
      'spatial-gas-species-ledger-ready',
      'ideal-gas-law-per-cell',
      'gpu-fence-report'
    ],
    cachePolicy: 'hot-gas-cell-eos-stage-gpu-lane-or-cpu-oracle'
  });
  const copyBudget = {
    schema: 'peercompute.compute.gpu-resident-lane-copy-budget.v0',
    uploadBytes: requiresGpuLane && !retainedProducerHandoff ? retainedBytes : 0,
    readbackBytes: 0,
    retainedBytes,
    compactSummaryBytes: 0,
    fullReadbackReason: readbackMode === ctx.NO_FULL_READBACK_MODE ? null : 'gas-cell-eos-producer-stage-full-readback-mode'
  };
  const gpuFence = requiresGpuLane
    ? ctx.createResidentGpuFenceRequirement({
        laneId,
        stateKey,
        queueFencePolicy,
        retainedBufferRefs: effectiveRetainedBufferRefs,
        source: 'ulg-sph-gas-cell-eos-producer-stage-compute-task',
        required: true
      })
    : null;
  const gpuResidentLane = requiresGpuLane
    ? ctx.createResidentGpuLaneTaskDescriptor({
        laneId,
        stateKey,
        domainKey,
        solverId,
        owner,
        localExecution,
        readFamilies,
        writeFamilies,
        retainedBufferRefs: effectiveRetainedBufferRefs,
        queueFencePolicy,
        copyBudget
      })
    : null;
  const id = taskId || `ulg-sph-gas-cell-eos-producer-stage:${ctx.finiteNumber(taskStageOptions.sphParticleState?.step, 0)}`;
  return {
    schema: ctx.ULG_SPH_GAS_CELL_EOS_PRODUCER_STAGE_COMPUTE_TASK_SCHEMA,
    id,
    runtime: 'js',
    taskFamily,
    solverId,
    module: modulePath,
    exportName: 'runSphGasCellEosProducerStageComputeTask',
    returnEnvelope,
    suppressCommitDelta,
    residency: requiresGpuLane ? 'gpu-lane' : 'cpu-oracle',
    lawGraphNode,
    readFamilies: [...readFamilies],
    writeFamilies: [...writeFamilies],
    expectedOutputFamilies: [...writeFamilies],
    ...(requiresGpuLane ? {
      webgpu: {
        residency: 'gpu-lane',
        requiresQueueFence: true,
        laneId,
        stateKey,
        domainKey,
        queueFencePolicy,
        retainedBufferRefs: [...effectiveRetainedBufferRefs],
        copyBudget: { ...copyBudget }
      },
      gpuFence,
      gpuResidentLane
    } : {}),
    data: {
      ...taskStageOptions,
      readbackMode,
      retainGasPressureCellsBuffer: taskStageOptions.retainGasPressureCellsBuffer ?? true,
      gpuFenceRequirement: gpuFence,
      gpuResidentLane,
      lawGraphNode,
      computeTaskSchema: ctx.ULG_SPH_GAS_CELL_EOS_PRODUCER_STAGE_COMPUTE_TASK_SCHEMA,
      computeTaskId: id,
      expectedOutputFamilies: [...writeFamilies],
      gasCellEosProducerStageTask: true
    }
  };
}

function finalizeSphGasCellEosProducerStageTaskResultRecord(ctx, result, {
  computeTaskSchema,
  computeTaskId,
  lawGraphNode,
  gpuFenceRequirement,
  gpuResidentLane,
  expectedOutputFamilies,
  gasCellEosProducerStageTask,
  cpuSeededGasPressureAuthority = null,
  cpuSeededGasPressureAuthorityDevice = null
} = {}) {
  const fenceRequirement = gpuFenceRequirement || gpuResidentLane || { required: false };
  const gpuFence = createSphGasCellEosProducerStageGpuFenceReportRecord(ctx, 
    result,
    fenceRequirement,
    {
      cpuSeededGasPressureAuthority,
      cpuSeededGasPressureAuthorityDevice
    }
  );
  const gasCellEosProducerStageTaskEvidence = createSphGasCellEosProducerStageTaskEvidenceRecord(ctx, 
    result,
    {
      computeTaskId,
      lawGraphNode,
      gpuFenceRequirement: fenceRequirement,
      cpuSeededGasPressureAuthority,
      cpuSeededGasPressureAuthorityDevice
    }
  );
  return {
    ...result,
    computeTaskResultSchema: ctx.ULG_SPH_GAS_CELL_EOS_PRODUCER_STAGE_COMPUTE_TASK_RESULT_SCHEMA,
    computeTaskSchema,
    computeTaskId,
    lawGraphNode,
    gpuFence,
    gpuFenceReport: gpuFence,
    gpuResidentLaneRequirement: gpuResidentLane || null,
    expectedOutputFamilies: [...(expectedOutputFamilies || [])],
    gasCellEosProducerStageTask: gasCellEosProducerStageTask === true,
    gasCellEosProducerStageTaskEvidence,
    gasCellEosProducerStageTaskAuthority: {
      schema: 'peercompute.ulg.gas-cell-eos-producer-stage-task-authority.v0',
      status: 'compute-manager-owned-non-mutating-gas-cell-eos-producer-stage-task',
      taskId: computeTaskId,
      lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-resident-gas-cell-eos-law',
      solverId: lawGraphNode?.solverId || 'ulg-sph-gas-cell-eos-producer-stage',
      readFamilies: [...(lawGraphNode?.readFamilies || ['resident-spatial-gas-species-ledger', 'resident-product-mass'])],
      writeFamilies: [...(lawGraphNode?.writeFamilies || ['resident-gas-pressure'])],
      commitDeltaSuppressed: true,
      authoritativeStateMutation: false,
      pressureInterfaceMutationApproved: false,
      gpuFenceRequired: fenceRequirement?.required === true,
      gpuFenceSatisfied: gpuFence.fenceSatisfied === true
    }
  };
}

export async function runSphGasCellEosProducerStageComputeTaskRecord(ctx, data = {}) {
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuFenceRequirement = null,
    gpuResidentLane = null,
    lawGraphNode = null,
    computeTaskSchema = ctx.ULG_SPH_GAS_CELL_EOS_PRODUCER_STAGE_COMPUTE_TASK_SCHEMA,
    computeTaskId = null,
    expectedOutputFamilies = [],
    gasCellEosProducerStageTask = true,
    gasCellEosProducerRunner = ctx.deriveLocalGasCellPressureFieldFromSpatialGasLedger,
    ...stageOptions
  } = data || {};
  const readbackMode = stageOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE;
  const readbackTelemetry = createGpuReadbackTelemetryAccumulator({
    scope: 'sph-gas-cell-eos-producer-stage'
  });
  const finalizeTaskResult = (
    result,
    {
      cpuSeededGasPressureAuthority = null,
      cpuSeededGasPressureAuthorityDevice = null
    } = {}
  ) => finalizeSphGasCellEosProducerStageTaskResultRecord(ctx, 
    {
      ...result,
      ...readbackTelemetry.snapshot(),
      ...(result?.stageOneHostIndependent === false
        ? {
            normalHotLoopReadbackFree:
              result.normalHotLoopReadbackFree === true,
            productionHotLoopHostDependencyFree: false,
            stageOneHostIndependent: false,
            pressureRowsHostMaterialized:
              result.pressureRowsHostMaterialized === true
          }
        : {})
    },
    {
      computeTaskSchema,
      computeTaskId,
      lawGraphNode,
      gpuFenceRequirement,
      gpuResidentLane,
      expectedOutputFamilies,
      gasCellEosProducerStageTask,
      cpuSeededGasPressureAuthority,
      cpuSeededGasPressureAuthorityDevice
    }
  );
  const producerResult = stageOptions.spatialGasLedgerProducerResult || null;
  const producerImportGraph = ctx.retainedGasCellImportGraph(producerResult);
  const producerRetainedGasCellFieldSource =
    ctx.retainedGasCellSourceFromImportGraph(producerImportGraph);
  const producerRetainedSourceSchema = ctx.retainedGasCellImportRecordValue(
    producerImportGraph,
    producerRetainedGasCellFieldSource,
    'schema'
  );
  const exactGasPressureAuthorityIdentity = Boolean(
    producerRetainedGasCellFieldSource
    && ctx.isExactSphSpatialGasPressureAuthoritySource(
      producerRetainedGasCellFieldSource
    )
  );
  const exactV4GasPressureAuthority = Boolean(
    exactGasPressureAuthorityIdentity
    && producerRetainedSourceSchema
      === ctx.ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA
  );
  const retainedExecution = exactGasPressureAuthorityIdentity
    ? null
    : producerResult?.spatialGasLedgerEosExecution || null;
  const handoffDevice =
    stageOptions.deviceResult?.device || stageOptions.device || null;
  const exactGasPressureAuthorityObservation = exactV4GasPressureAuthority
    ? ctx.describeSphSpatialGasPressureAuthority(
        producerRetainedGasCellFieldSource,
        handoffDevice ? { device: handoffDevice } : {}
      )
    : null;
  const exactGasPressureAuthorityDescription = exactV4GasPressureAuthority
    ? (handoffDevice
        ? exactGasPressureAuthorityObservation
        : producerResult?.exactGasPressureAuthorityDescription
          || exactGasPressureAuthorityObservation)
    : null;
  const exactV4GasPressureAuthorityReady = Boolean(
    exactV4GasPressureAuthority
    && ctx.retainedGasCellEosProducerSourceReady(producerResult)
    && exactGasPressureAuthorityObservation?.readyObserved === true
    && exactGasPressureAuthorityObservation.consumerSubmittedObserved !== true
    && exactGasPressureAuthorityObservation.consumerBorrowedObserved !== true
    && exactGasPressureAuthorityObservation.releaseScheduledObserved !== true
    && exactGasPressureAuthorityObservation.releasedObserved !== true
    && exactGasPressureAuthorityObservation.terminalObserved !== true
    && (
      !handoffDevice
      || exactGasPressureAuthorityObservation.deviceAuthenticated === true
    )
  );
  const producerAliasObservation = ctx.retainedGasCellImportAliasObservation(
    producerImportGraph
  );
  const legacyV1GasPressureAuthority = Boolean(
    !exactGasPressureAuthorityIdentity
    && producerRetainedSourceSchema
      === ctx.ULG_SPH_RETAINED_GAS_CELL_EOS_SOURCE_SCHEMA_V1
    && !producerAliasObservation.accessorRejected
    && retainedExecution?.ready === true
    && producerAliasObservation.pressureAlias
  );
  if (
    readbackMode === ctx.NO_FULL_READBACK_MODE
    && producerResult?.retainedGasCellFieldSourceReady === true
    && (exactV4GasPressureAuthorityReady || legacyV1GasPressureAuthority)
  ) {
    const retainedGasPressureBufferRefs = exactV4GasPressureAuthority
      ? []
      : ['resident-gas-pressure-cells-buffer'];
    const retainedGasCellFieldSource = exactV4GasPressureAuthority
      ? producerRetainedGasCellFieldSource
      : {
          ...producerRetainedGasCellFieldSource,
          stateKey:
            gpuResidentLane?.stateKey
            || gpuFenceRequirement?.stateKey
            || stageOptions.stateKey
            || producerResult?.stateKey
            || null,
          sourceTaskId:
            computeTaskId
            || stageOptions.sourceTaskId
            || producerResult?.sourceTaskId
            || null,
          sourceStage: ctx.GAS_CELL_EOS_PRODUCER_STAGE_ID,
          retainedGasPressureBufferRefs,
          workerRetainedGasPressureBufferRefs: [],
          stateManagerAdmissionRequired: true
        };
    const result = {
      schema: ctx.ULG_SPH_GAS_CELL_EOS_PRODUCER_STAGE_COMPUTE_TASK_RESULT_SCHEMA,
      backend: 'webgpu',
      status: 'gas-cell-eos-producer-stage-ready',
      reason: null,
      executionSource: 'retained-same-device-spatial-gas-ledger-eos-gpu-handoff',
      readbackMode,
      fullReadbackPerformed: false,
      normalHotLoopReadbackFree: true,
      webgpuStatus: {
        status: 'webgpu-retained-gas-cell-eos-source-forwarded',
        fallback: null
      },
      queueCompletionStatus:
        producerResult?.queueCompletionStatus
        || retainedExecution?.queueCompletionStatus
        || 'queue-submitted-no-host-wait',
      queueCompletionMethod:
        producerResult?.queueCompletionMethod
        || retainedExecution?.queueCompletionMethod
        || 'same-device-queue-order',
      stateKey:
        gpuResidentLane?.stateKey
        || gpuFenceRequirement?.stateKey
        || stageOptions.stateKey
        || producerResult?.stateKey
        || null,
      sourceTaskId:
        computeTaskId
        || stageOptions.sourceTaskId
        || producerResult?.sourceTaskId
        || null,
      deviceId: retainedGasCellFieldSource.deviceId || null,
      spatialGenerationId: exactV4GasPressureAuthority
        ? exactGasPressureAuthorityDescription?.spatialGenerationId ?? null
        : retainedExecution?.spatialGenerationId
          ?? producerResult?.spatialGenerationId
          ?? producerResult?.retainedSpatialGasLedgerSource
            ?.spatialEpochGenerationId
          ?? null,
      sourceSpatialGasLedgerGenerationId: exactV4GasPressureAuthority
        ? exactGasPressureAuthorityDescription?.spatialGenerationId ?? null
        : retainedGasCellFieldSource.sourceSpatialGasLedgerGenerationId
          ?? retainedExecution?.spatialGenerationId
          ?? null,
      epochIdentity: exactV4GasPressureAuthority
        ? exactGasPressureAuthorityDescription?.epochIdentity || null
        : retainedGasCellFieldSource.sourceSpatialGasLedger?.epochIdentity
          || producerResult?.retainedSpatialGasLedgerSource?.epochIdentity
          || retainedExecution?.retainedSpatialGasLedgerSource?.epochIdentity
          || null,
      gasCellField: null,
      gasCellFieldSnapshot: null,
      gasPressureCellRows: null,
      gasPressureCellRowCount:
        exactV4GasPressureAuthority
          ? 0
          : producerResult.pressureInterfaceGasPressureCellRowCount,
      gasPressureCellRowCapacity: exactV4GasPressureAuthority
        ? exactGasPressureAuthorityDescription?.pressureCellCapacity || 0
        : producerResult.pressureInterfaceGasPressureCellRowCount,
      gasPressureCellLogicalCountGpuAuthored: exactV4GasPressureAuthority,
      gasPressureCellRowStrideFloats: exactV4GasPressureAuthority
        ? exactGasPressureAuthorityDescription?.pressureCellStrideFloats || 0
        : producerResult.pressureInterfaceGasPressureCellRowStrideFloats,
      gasPressureCellRowByteLength: exactV4GasPressureAuthority
        ? (exactGasPressureAuthorityDescription?.pressureCellCapacity || 0)
          * (exactGasPressureAuthorityDescription?.pressureCellStrideFloats || 0)
          * Float32Array.BYTES_PER_ELEMENT
        : producerResult.pressureInterfaceGasPressureCellRowByteLength,
      gasPressureCellRowsBufferRetained: !exactV4GasPressureAuthority,
      pressureInterfaceGasPressureCellRowCount:
        exactV4GasPressureAuthority
          ? 0
          : producerResult.pressureInterfaceGasPressureCellRowCount,
      pressureInterfaceGasPressureCellRowCapacity:
        exactV4GasPressureAuthority
          ? exactGasPressureAuthorityDescription?.pressureCellCapacity || 0
          : retainedGasCellFieldSource
              .pressureInterfaceGasPressureCellRowCapacity
            ?? retainedGasCellFieldSource.gasPressureCellRowCapacity
            ?? producerResult.pressureInterfaceGasPressureCellRowCount,
      pressureInterfaceGasPressureCellRowStrideFloats:
        exactV4GasPressureAuthority
          ? exactGasPressureAuthorityDescription?.pressureCellStrideFloats || 0
          : producerResult.pressureInterfaceGasPressureCellRowStrideFloats,
      pressureInterfaceGasPressureCellRowByteLength:
        exactV4GasPressureAuthority
          ? (exactGasPressureAuthorityDescription?.pressureCellCapacity || 0)
            * (exactGasPressureAuthorityDescription?.pressureCellStrideFloats || 0)
            * Float32Array.BYTES_PER_ELEMENT
          : producerResult.pressureInterfaceGasPressureCellRowByteLength,
      pressureInterfaceGasPressureCellRowsBufferRetained:
        !exactV4GasPressureAuthority,
      retainedGasPressureBufferRefs,
      workerRetainedGasPressureBufferRefs: [],
      retainedGasCellFieldSourceSchema: retainedGasCellFieldSource.schema,
      retainedGasCellFieldSourceStatus: retainedGasCellFieldSource.status,
      retainedGasCellFieldSourceReady: true,
      retainedGasCellFieldSource,
      exactGasPressureAuthorityDescription: exactV4GasPressureAuthority
        ? exactGasPressureAuthorityDescription
        : null,
      retainedSourceFamilies: ['resident-gas-pressure'],
      mapAsyncCount: producerResult?.mapAsyncCount
        || retainedExecution?.mapAsyncCount
        || 0,
      hostMaterializedRowCount: producerResult?.hostMaterializedRowCount
        || retainedExecution?.hostMaterializedRowCount
        || 0,
      queueCompletionFenceWaited:
        producerResult?.queueCompletionFenceWaited === true
        || retainedExecution?.queueCompletionFenceWaited === true,
      ...(exactV4GasPressureAuthority ? {} : {
        gasPressureCellsBuffer: producerResult.gasPressureCellsBuffer,
        retainedGasPressureCellsBuffer:
          producerResult.retainedGasPressureCellsBuffer
          || producerResult.gasPressureCellsBuffer,
        retainedSpatialGasLedgerSource:
          producerResult.retainedSpatialGasLedgerSource,
        spatialGasLedgerEosExecution: retainedExecution,
        releaseAfterFinalConsumerQueue:
          retainedExecution?.releaseAfterFinalConsumerQueue || null,
        destroyGasPressureCellsBuffer:
          retainedExecution?.releaseAfterFinalConsumerQueue || null
      })
    };
    const finalResult = finalizeTaskResult(result);
    if (exactV4GasPressureAuthority) return finalResult;
    Object.defineProperties(finalResult, {
      releaseAttempted: {
        enumerable: true,
        get() { return retainedExecution.releaseAttempted === true; }
      },
      releaseScheduled: {
        enumerable: true,
        get() { return retainedExecution.releaseScheduled === true; }
      },
      releasePromise: {
        enumerable: true,
        get() { return retainedExecution.releasePromise || null; }
      },
      released: {
        enumerable: true,
        get() { return retainedExecution.released === true; }
      },
      releaseQuarantined: {
        enumerable: true,
        get() { return retainedExecution.releaseQuarantined === true; }
      },
      releaseStatus: {
        enumerable: true,
        get() { return retainedExecution.releaseStatus || null; }
      },
      releaseError: {
        enumerable: true,
        get() { return retainedExecution.releaseError || null; }
      },
      terminal: {
        enumerable: true,
        get() { return retainedExecution.terminal === true; }
      },
      deferredCleanupReadbackTelemetrySnapshot: {
        enumerable: true,
        value: () => retainedExecution
          .deferredCleanupReadbackTelemetrySnapshot()
      }
    });
    return finalResult;
  }
  const pressureSummary = stageOptions.gasPressureSummary || stageOptions.pressureSummary || null;
  const gasCellField = gasCellEosProducerRunner({
    pressureSummary,
    spatialGasSpeciesLedger: stageOptions.spatialGasSpeciesLedger || pressureSummary?.spatialGasSpeciesLedger || null,
    boxDimsM: stageOptions.boxDimsM || pressureSummary?.boxDimsM || null,
    fallbackTemperatureK: ctx.finiteNumber(stageOptions.fallbackTemperatureK, 293.15),
    source: stageOptions.source || 'resident-gas-cell-eos-producer-stage'
  });
  const packedGasPressureCells = ctx.packGasPressureCellRows(gasCellField);
  const localPressureGradientReady = gasCellField?.localPressureGradientReady === true
    && packedGasPressureCells.rowCount > 0;
  let backend = 'cpu-reference';
  let webgpuStatus = null;
  let queueCompletionStatus = 'not-submitted';
  let queueCompletionMethod = null;
  let cpuSeededGasPressureAuthority = null;
  let cpuSeededGasPressureAuthorityDevice = null;
  if (
    stageOptions.preferWebGpu === true
    && readbackMode === ctx.NO_FULL_READBACK_MODE
    && localPressureGradientReady
    && stageOptions.retainGasPressureCellsBuffer !== false
  ) {
    let deviceResult = stageOptions.deviceResult || null;
    if (!deviceResult?.device && stageOptions.device?.createBuffer) {
      deviceResult = { status: 'webgpu-ready-supplied-device', device: stageOptions.device };
    }
    if (!deviceResult?.device && (stageOptions.navigatorRef || globalThis.navigator)) {
      deviceResult = await requestOpticalGpuDevice(stageOptions.navigatorRef || globalThis.navigator);
    }
    if (deviceResult?.device?.createBuffer && deviceResult.device.queue?.writeBuffer) {
      try {
        const authority = createSphCpuSeededGasPressureAuthorityGpu(
          deviceResult.device,
          {
            rows: packedGasPressureCells.rows,
            rowCount: packedGasPressureCells.rowCount,
            rowStrideFloats: packedGasPressureCells.rowStrideFloats,
            label: 'ulg-sph-gas-cell-eos-cpu-seeded-pressure'
          }
        );
        if (!isExactSphCpuSeededGasPressureAuthorityGpu(
          authority,
          deviceResult.device
        )) {
          discardSphCpuSeededGasPressureAuthorityGpu(
            authority,
            deviceResult.device
          );
          throw new Error(
            'CPU-seeded gas-pressure authority failed exact same-device authentication'
          );
        }
        cpuSeededGasPressureAuthority = authority;
        cpuSeededGasPressureAuthorityDevice = deviceResult.device;
        queueCompletionStatus = 'queue-submitted-no-host-wait';
        queueCompletionMethod = 'queue.writeBuffer';
        backend = 'webgpu';
        webgpuStatus = {
          status: 'webgpu-uploaded-opaque-cpu-seeded-gas-pressure-authority',
          fallback: null,
          deviceStatus: deviceResult.status || null
        };
      } catch (error) {
        if (cpuSeededGasPressureAuthority) {
          try {
            discardSphCpuSeededGasPressureAuthorityGpu(
              cpuSeededGasPressureAuthority,
              cpuSeededGasPressureAuthorityDevice
            );
          } catch {
            // Preserve the construction/authentication failure.
          }
        }
        cpuSeededGasPressureAuthority = null;
        cpuSeededGasPressureAuthorityDevice = null;
        webgpuStatus = {
          status: 'webgpu-failed',
          fallback: 'cpu-reference',
          reason: error?.message || String(error)
        };
        queueCompletionStatus = 'not-submitted';
        queueCompletionMethod = null;
        backend = 'cpu-reference';
      }
    } else {
      webgpuStatus = {
        status: 'blocked-webgpu-unavailable',
        fallback: 'cpu-reference',
        reason: deviceResult?.reason || deviceResult?.status || 'webgpu-device-unavailable'
      };
    }
  }
  const exactCpuSeededAuthorityReady = Boolean(
    cpuSeededGasPressureAuthorityDevice
    && isExactSphCpuSeededGasPressureAuthorityGpu(
      cpuSeededGasPressureAuthority,
      cpuSeededGasPressureAuthorityDevice
    )
  );
  const exposeHostPressureData = backend !== 'webgpu'
    || readbackMode !== ctx.NO_FULL_READBACK_MODE;
  const result = {
    schema: ctx.ULG_SPH_GAS_CELL_EOS_PRODUCER_STAGE_COMPUTE_TASK_RESULT_SCHEMA,
    backend,
    status: localPressureGradientReady
      ? 'gas-cell-eos-producer-stage-ready'
      : 'gas-cell-eos-producer-stage-blocked',
    reason: localPressureGradientReady ? null : gasCellField?.localPressureGradientStatus || 'local-gas-cell-pressure-field-unavailable',
    executionSource: 'deriveLocalGasCellPressureFieldFromSpatialGasLedger',
    readbackMode,
    fullReadbackPerformed: false,
    ...readbackTelemetry.snapshot(),
    normalHotLoopReadbackFree: readbackMode === ctx.NO_FULL_READBACK_MODE,
    productionHotLoopHostDependencyFree: false,
    stageOneHostIndependent: false,
    pressureRowsHostMaterialized: true,
    webgpuStatus,
    queueCompletionStatus,
    queueCompletionMethod,
    queueCompletionFenceWaited: false,
    hostMaterializedRowCount: packedGasPressureCells.rowCount,
    hostMaterializedRowByteLength: packedGasPressureCells.rowByteLength,
    localPressureGradientReady,
    localPressureGradientStatus:
      gasCellField?.localPressureGradientStatus || null,
    pressureFieldMode: gasCellField?.pressureFieldMode || null,
    pressureFieldResolution: gasCellField?.pressureFieldResolution || null,
    spatialGasSpeciesLedgerSchema:
      gasCellField?.spatialGasSpeciesLedgerSchema || null,
    spatialGasSpeciesLedgerStatus:
      gasCellField?.spatialGasSpeciesLedgerStatus || null,
    gasValidation: gasCellField?.gasValidation === true,
    gasPressureCellRowCount: packedGasPressureCells.rowCount,
    gasPressureCellRowCapacity: packedGasPressureCells.rowCount,
    gasPressureCellLogicalCountGpuAuthored: false,
    gasPressureCellRowStrideFloats: packedGasPressureCells.rowStrideFloats,
    gasPressureCellRowByteLength: packedGasPressureCells.rowByteLength,
    gasPressureCellRowsBufferRetained: false,
    pressureInterfaceGasPressureCellRowCount: packedGasPressureCells.rowCount,
    pressureInterfaceGasPressureCellRowCapacity:
      packedGasPressureCells.rowCount,
    pressureInterfaceGasPressureCellRowStrideFloats: packedGasPressureCells.rowStrideFloats,
    pressureInterfaceGasPressureCellRowByteLength: packedGasPressureCells.rowByteLength,
    pressureInterfaceGasPressureCellRowsBufferRetained: false,
    cpuSeededGasPressureAuthorityStatus: exactCpuSeededAuthorityReady
      ? 'exact-same-device-cpu-seeded-gas-pressure-authority-retained-in-worker-realm'
      : 'cpu-seeded-gas-pressure-authority-not-retained',
    cpuSeededGasPressureQueueWriteBufferCount:
      exactCpuSeededAuthorityReady ? 1 : 0,
    retainedGasPressureBufferRefs: [],
    workerRetainedGasPressureBufferRefs: [],
    retainedGasCellFieldSourceSchema: null,
    retainedGasCellFieldSourceStatus: exactCpuSeededAuthorityReady
      ? 'direct-v0-source-retired-opaque-cpu-seeded-authority-internal'
      : 'retained-gas-cell-field-source-not-applicable',
    retainedGasCellFieldSourceReady: false,
    retainedSourceFamilies: exactCpuSeededAuthorityReady
      ? ['resident-gas-pressure']
      : [],
    ...(exposeHostPressureData
      ? {
          gasCellField,
          gasCellFieldSnapshot: gasCellField,
          gasPressureCellRows: packedGasPressureCells.rows
        }
      : {})
  };
  if (exactCpuSeededAuthorityReady) {
    Object.defineProperty(result, 'cpuSeededGasPressureAuthority', {
      enumerable: false,
      configurable: false,
      writable: false,
      value: cpuSeededGasPressureAuthority
    });
  }
  try {
    const finalResult = finalizeTaskResult(result, {
      cpuSeededGasPressureAuthority,
      cpuSeededGasPressureAuthorityDevice
    });
    if (exactCpuSeededAuthorityReady) {
      Object.defineProperty(finalResult, 'cpuSeededGasPressureAuthority', {
        enumerable: false,
        configurable: false,
        writable: false,
        value: cpuSeededGasPressureAuthority
      });
    }
    return finalResult;
  } catch (error) {
    if (exactCpuSeededAuthorityReady) {
      try {
        discardSphCpuSeededGasPressureAuthorityGpu(
          cpuSeededGasPressureAuthority,
          cpuSeededGasPressureAuthorityDevice
        );
      } catch {
        // Preserve the task finalization failure.
      }
    }
    throw error;
  }
}

export function submitSphGasCellEosProducerStageComputeTaskRecord(ctx, { computeManager, ...taskOptions } = {}) {
  if (!computeManager || typeof computeManager.submitTask !== 'function') {
    throw new Error('submitSphGasCellEosProducerStageComputeTask requires a ComputeManager-compatible submitTask() method');
  }
  return computeManager.submitTask(createSphGasCellEosProducerStageComputeTaskRecord(ctx, taskOptions));
}

export function sharedSpatialPressureSolverAuthorityReady(solver = null) {
  const hostAdmissionStatus = solver?.schroederSpatialExactNearHostAdmissionStatus;
  const directoryOwnership = solver?.schroederSpatialExactNearDirectoryOwnership;
  const spatialIndexStatus = solver?.pressureInterfaceSpatialIndexStatus;
  const gpuFallbackObserved = solver?.schroederSpatialExactNearGpuFallbackObserved;
  const selectedAuthorityCoherent = (
    hostAdmissionStatus === 'schroeder-spatial-exact-near-shared-generation-selected'
    && solver?.schroederSpatialExactNearSelected === true
    && directoryOwnership === 'borrowed-caller-owned-canonical-generation'
  ) || (
    typeof hostAdmissionStatus === 'string'
    && hostAdmissionStatus.startsWith(
      'schroeder-spatial-exact-near-shared-generation-rejected-'
    )
    && solver?.schroederSpatialExactNearSelected === false
    && directoryOwnership
      === 'borrowed-caller-owned-canonical-generation-rejected'
  );
  return solver?.schroederSpatialExactNearViewSchema
      === ULG_SCHROEDER_SPATIAL_EXACT_NEAR_VIEW_SCHEMA
    && solver?.schroederSpatialExactNearGenerationSupplied === true
    && typeof hostAdmissionStatus === 'string'
    && hostAdmissionStatus.startsWith(
      'schroeder-spatial-exact-near-shared-generation-'
    )
    && solver?.schroederSpatialExactNearBorrowedGeneration === true
    && selectedAuthorityCoherent
    && solver?.schroederSpatialExactNearConsumerReleaseAuthority === 'generation-owner'
    && solver?.schroederSpatialExactNearGpuQueryEvidenceRequired === true
    && solver?.schroederSpatialExactNearGpuQueryEvidenceSourceAdapterId
      === SCHROEDER_SPATIAL_SOURCE_ADAPTER_EXACT_NEAR_QUERY
    && solver?.schroederSpatialExactNearGpuQueryEvidenceEnforcementStatus
      === 'shader-validates-query-tail-at-dispatch-no-host-readback'
    && solver?.schroederSpatialExactNearArenaReleaseStatus
      === 'borrowed-generation-release-owned-by-caller'
    && solver?.schroederSpatialExactNearDirectoryBuildCount === 0
    && solver?.schroederSpatialExactNearPrivateParticleBinBuildSuppressed === true
    && solver?.schroederSpatialExactNearPrivateParticleBinBuildCount === 0
    && solver?.schroederSpatialExactNearFixedCandidateBuildCount === 0
    && solver?.schroederSpatialExactNearExhaustiveParticleScanCount === 0
    && solver?.interfaceContactKinematicsParticleBinGridEnabled === false
    && (gpuFallbackObserved === null || gpuFallbackObserved === false)
    && (
      spatialIndexStatus === 'pressure-interface-canonical-spatial-epoch-selected'
      || spatialIndexStatus
        === 'pressure-interface-shared-spatial-generation-rejected-fail-closed'
    );
}

function createSphPressureInterfaceStageTaskEvidenceRecord(ctx, pressureResult = {}, {
  computeTaskId = null,
  lawGraphNode = null,
  gpuFenceRequirement = null,
  sharedSpatialGenerationRequired = false
} = {}) {
  const solver = pressureResult?.pressureInterfaceForceSolver || pressureResult || {};
  const preview = pressureResult?.pressureInterfaceForcePreview || null;
  const acceptedBackend = pressureResult?.backend === 'webgpu' || pressureResult?.backend === 'cpu-reference';
  const solverBackendConsistent = solver?.backend == null
    || solver.backend === pressureResult?.backend;
  const forceRowCount = solver?.forceRowCount ?? pressureResult?.forceRowCount;
  const forceRowStrideFloats = solver?.forceRowStrideFloats
    ?? pressureResult?.forceRowStrideFloats
    ?? ctx.SPH_PRESSURE_INTERFACE_FORCE_FLOATS;
  const forceRowByteLength = pressureResult?.forceRowByteLength
    ?? solver?.forceRowByteLength
    ?? 0;
  const forceRowShapeReady = Number.isSafeInteger(forceRowCount)
    && forceRowCount > 0
    && Number.isSafeInteger(forceRowStrideFloats)
    && forceRowStrideFloats === ctx.SPH_PRESSURE_INTERFACE_FORCE_FLOATS;
  const expectedForceRowFloatCount = forceRowShapeReady
    ? forceRowCount * forceRowStrideFloats
    : 0;
  const expectedForceRowByteLength = expectedForceRowFloatCount
    * Float32Array.BYTES_PER_ELEMENT;
  const decodedForceRows = solver?.forceRowValues instanceof Float32Array
    ? solver.forceRowValues
    : (solver?.forceRows instanceof Float32Array ? solver.forceRows : null);
  const decodedForceRowsPresent = forceRowShapeReady
    && decodedForceRows instanceof Float32Array
    && decodedForceRows.length === expectedForceRowFloatCount
    && forceRowByteLength === expectedForceRowByteLength;
  const retainedForceRowsPresent = forceRowShapeReady
    && forceRowByteLength === expectedForceRowByteLength
    && (
      Boolean(pressureResult?.forceRowsBuffer || pressureResult?.pressureInterfaceForceRowsBuffer)
      || pressureResult?.pressureInterfaceForceRowsBufferRetained === true
      || solver?.forceRowsBufferRetained === true
    );
  const forceRowsPresent = decodedForceRowsPresent || retainedForceRowsPresent;
  const sharedSpatialAuthorityPassed = sharedSpatialGenerationRequired !== true
    || sharedSpatialPressureSolverAuthorityReady(solver);
  const passed = acceptedBackend
    && solverBackendConsistent
    && solver?.schema === ULG_SPH_PRESSURE_INTERFACE_FORCE_SOLVER_SCHEMA
    && solver?.status === 'pressure-interface-force-solver-ready'
    && forceRowsPresent
    && sharedSpatialAuthorityPassed;
  return {
    schema: ctx.ULG_SPH_PRESSURE_INTERFACE_STAGE_TASK_EVIDENCE_SCHEMA,
    passed,
    status: passed ? 'pressure-interface-stage-task-evidence-pass' : 'pressure-interface-stage-task-evidence-fail',
    reason: passed
      ? 'pressure-interface-stage-produced-force-rows'
      : (!acceptedBackend
        ? 'pressure-interface-stage-task-backend-invalid'
        : (!sharedSpatialAuthorityPassed
            ? 'pressure-interface-shared-spatial-authority-invalid'
            : (solver?.status || 'pressure-interface-force-solver-not-ready'))),
    computeTaskId,
    lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-pressure-interface-force-law',
    solverId: lawGraphNode?.solverId || 'ulg-sph-pressure-interface-stage',
    stageId: ctx.PRESSURE_INTERFACE_STAGE_ID,
    executionSource: pressureResult?.executionSource || 'gasPressureInterfaceForceSolver',
    backend: pressureResult?.backend || null,
    acceptedBackend,
    executionStatus: pressureResult?.status || null,
    readbackMode: pressureResult?.readbackMode || null,
    fullReadbackPerformed: pressureResult?.fullReadbackPerformed === true,
    normalHotLoopReadbackFree: pressureResult?.normalHotLoopReadbackFree === true,
    pressureFeedbackStatus: pressureResult?.pressureFeedback?.status || null,
    pressureInterfaceCouplingStatus: pressureResult?.pressureInterfaceCoupling?.status || null,
    pressureInterfaceForcePreviewSchema: preview?.schema || null,
    pressureInterfaceForcePreviewStatus: preview?.status || null,
    pressureInterfaceForceSolverSchema: solver?.schema || null,
    pressureInterfaceForceSolverStatus: solver?.status || null,
    pressureInterfaceForceSolverBackendConsistent: solverBackendConsistent,
    sharedSpatialGenerationRequired: sharedSpatialGenerationRequired === true,
    sharedSpatialAuthorityPassed,
    schroederSpatialExactNearViewSchema:
      solver?.schroederSpatialExactNearViewSchema || null,
    schroederSpatialExactNearGenerationSupplied:
      solver?.schroederSpatialExactNearGenerationSupplied === true,
    schroederSpatialExactNearPrivateParticleBinBuildSuppressed:
      solver?.schroederSpatialExactNearPrivateParticleBinBuildSuppressed === true,
    schroederSpatialExactNearPrivateParticleBinBuildCount:
      ctx.finiteNumberOrNull(solver?.schroederSpatialExactNearPrivateParticleBinBuildCount),
    schroederSpatialExactNearGpuQueryEvidenceRequired:
      solver?.schroederSpatialExactNearGpuQueryEvidenceRequired === true,
    schroederSpatialExactNearGpuQueryEvidenceSourceAdapterId:
      ctx.finiteNumberOrNull(
        solver?.schroederSpatialExactNearGpuQueryEvidenceSourceAdapterId
      ),
    schroederSpatialExactNearGpuQueryEvidenceEnforcementStatus:
      solver?.schroederSpatialExactNearGpuQueryEvidenceEnforcementStatus ?? null,
    schroederSpatialExactNearGpuFallbackObserved:
      solver?.schroederSpatialExactNearGpuFallbackObserved ?? null,
    algorithmContactPairResponseSchema: solver?.algorithmContactPairResponseSchema || null,
    algorithmContactPairResponseStatus: solver?.algorithmContactPairResponseStatus || null,
    algorithmContactPolicyRowsSchema: solver?.algorithmContactPolicyRowsSchema || null,
    algorithmContactPolicyRowsStatus: solver?.algorithmContactPolicyRowsStatus || null,
    algorithmContactPolicyRowCount: ctx.finiteNumber(solver?.algorithmContactPolicyRowCount, 0),
    algorithmContactForceRowCount: ctx.finiteNumberOrNull(solver?.algorithmContactForceRowCount),
    algorithmContactPairKeys: Array.isArray(solver?.algorithmContactPairKeys) ? [...solver.algorithmContactPairKeys] : [],
    maxAlgorithmContactPressurePa: ctx.finiteNumberOrNull(solver?.maxAlgorithmContactPressurePa),
    interfaceContactKinematicsStatus: solver?.interfaceContactKinematicsStatus || null,
    interfaceContactKinematicsRowCount: ctx.finiteNumber(solver?.interfaceContactKinematicsRowCount, 0),
    interfaceContactKinematicsReadyCount:
      ctx.finiteNumberOrNull(solver?.interfaceContactKinematicsReadyCount),
    interfaceContactKinematicsDomainPairReadyCount: ctx.finiteNumberOrNull(
      solver?.interfaceContactKinematicsDomainPairReadyCount
        ?? pressureResult?.interfaceContactKinematicsDomainPairReadyCount
    ),
    interfaceContactKinematicsGpuDerivationEligible: solver?.interfaceContactKinematicsGpuDerivationEligible === true,
    interfaceContactKinematicsGpuDerived: solver?.interfaceContactKinematicsGpuDerived === true,
    interfaceContactKinematicsDerivationStatus: solver?.interfaceContactKinematicsDerivationStatus || null,
    interfaceContactKinematicsParticleSourceStatus: solver?.interfaceContactKinematicsParticleSourceStatus || null,
    interfaceContactKinematicsParticleCount: ctx.finiteNumber(solver?.interfaceContactKinematicsParticleCount, 0),
    interfaceContactKinematicsParticleBinGridStatus: solver?.interfaceContactKinematicsParticleBinGridStatus || null,
    interfaceContactKinematicsParticleBinGridEnabled: solver?.interfaceContactKinematicsParticleBinGridEnabled === true,
    interfaceContactKinematicsParticleBinGridCellCount: ctx.finiteNumber(solver?.interfaceContactKinematicsParticleBinGridCellCount, 0),
    interfaceContactKinematicsParticleBinGridBinCapacity: ctx.finiteNumber(solver?.interfaceContactKinematicsParticleBinGridBinCapacity, 0),
    interfaceContactKinematicsParticleBinGridAverageOccupancy: ctx.finiteNumber(solver?.interfaceContactKinematicsParticleBinGridAverageOccupancy, 0),
    interfaceContactKinematicsParticleBinGridEstimatedOverflowRisk: solver?.interfaceContactKinematicsParticleBinGridEstimatedOverflowRisk === true,
    interfaceContactKinematicsParticleBinGridIndexBufferByteLength: ctx.finiteNumber(solver?.interfaceContactKinematicsParticleBinGridIndexBufferByteLength, 0),
    interfaceContactKinematicsParticleBinOverflowStatus: solver?.interfaceContactKinematicsParticleBinOverflowStatus || null,
    interfaceContactKinematicsParticleBinOverflowCount: solver?.interfaceContactKinematicsParticleBinOverflowCount ?? null,
    interfaceSourceKeySchema: solver?.interfaceSourceKeySchema || pressureResult?.interfaceSourceKeySchema || null,
    interfaceSourceKeyStatus: solver?.interfaceSourceKeyStatus || pressureResult?.interfaceSourceKeyStatus || null,
    interfaceSourceKeyConsumerStatus:
      solver?.interfaceSourceKeyConsumerStatus || pressureResult?.interfaceSourceKeyConsumerStatus || null,
    interfaceSourceKeyRowCount: ctx.finiteNumber(
      solver?.interfaceSourceKeyRowCount ?? pressureResult?.interfaceSourceKeyRowCount,
      0
    ),
    interfaceSourceKeyReadyCount: ctx.finiteNumber(
      solver?.interfaceSourceKeyReadyCount ?? pressureResult?.interfaceSourceKeyReadyCount,
      0
    ),
    interfaceSourceKeyBufferObserved: solver?.interfaceSourceKeyBufferObserved === true
      || pressureResult?.interfaceSourceKeyBufferObserved === true,
    interfaceSourceKeyBufferConsumed: solver?.interfaceSourceKeyBufferConsumed === true
      || pressureResult?.interfaceSourceKeyBufferConsumed === true,
    interfaceSourceKeySurfaceIndexFallbackEnabled:
      solver?.interfaceSourceKeySurfaceIndexFallbackEnabled
      ?? pressureResult?.interfaceSourceKeySurfaceIndexFallbackEnabled
      ?? null,
    pressureFieldMode: solver?.pressureFieldMode || pressureResult?.pressureFeedback?.pressureFieldMode || null,
    pressureFieldResolution: solver?.pressureFieldResolution || pressureResult?.pressureFeedback?.pressureFieldResolution || null,
    pressureGradientStatus: solver?.pressureGradientStatus || pressureResult?.pressureFeedback?.pressureGradientStatus || null,
    localPressureGradientReady: solver?.localPressureGradientReady === true,
    localPressureGradientStatus: solver?.localPressureGradientStatus
      || pressureResult?.pressureFeedback?.localPressureGradientStatus
      || null,
    localPressureGradientForceCouplingStatus: solver?.localPressureGradientForceCouplingStatus
      || pressureResult?.pressureFeedback?.localPressureGradientForceCouplingStatus
      || null,
    pressureInterfaceGasCellFieldAdmissionSchema: pressureResult?.pressureInterfaceGasCellFieldAdmissionSchema || null,
    pressureInterfaceGasCellFieldAdmissionStatus: pressureResult?.pressureInterfaceGasCellFieldAdmissionStatus || null,
    pressureInterfaceGasCellFieldAdmissionApproved: pressureResult?.pressureInterfaceGasCellFieldAdmissionApproved === true,
    pressureInterfaceGasCellFieldConsumerStatus: pressureResult?.pressureInterfaceGasCellFieldConsumerStatus || null,
    pressureInterfaceGasCellFieldImportSchema: pressureResult?.pressureInterfaceGasCellFieldImportSchema || null,
    pressureInterfaceGasCellFieldImportStatus: pressureResult?.pressureInterfaceGasCellFieldImportStatus || null,
    pressureInterfaceGasCellFieldImportReady: pressureResult?.pressureInterfaceGasCellFieldImportReady === true,
    pressureInterfaceGasCellFieldImportSourceHotBufferKey: pressureResult?.pressureInterfaceGasCellFieldImportSourceHotBufferKey || null,
    pressureInterfaceGasCellFieldImportRetainedLocalPressureGradientReady:
      pressureResult?.pressureInterfaceGasCellFieldImportRetainedLocalPressureGradientReady === true,
    pressureInterfaceGasCellFieldImportRetainedGasPressureCellsBuffer:
      pressureResult?.pressureInterfaceGasCellFieldImportRetainedGasPressureCellsBuffer === true,
    pressureInterfaceGasPressureCellRowCount: ctx.finiteNumber(
      pressureResult?.pressureInterfaceGasPressureCellRowCount,
      0
    ),
    pressureInterfaceGasPressureCellRowCapacity: ctx.finiteNumber(
      pressureResult?.pressureInterfaceGasPressureCellRowCapacity,
      0
    ),
    pressureInterfaceGasPressureCellLogicalCountGpuAuthored:
      pressureResult
        ?.pressureInterfaceGasPressureCellLogicalCountGpuAuthored === true,
    pressureInterfaceGasPressureAuthorityReady:
      pressureResult?.pressureInterfaceGasPressureAuthorityReady === true,
    pressureInterfaceGasPressureCellRowStrideFloats: ctx.finiteNumber(
      pressureResult?.pressureInterfaceGasPressureCellRowStrideFloats,
      0
    ),
    pressureInterfaceGasPressureCellRowByteLength: ctx.finiteNumber(
      pressureResult?.pressureInterfaceGasPressureCellRowByteLength,
      0
    ),
    pressureInterfaceForceRowCount: forceRowShapeReady ? forceRowCount : 0,
    pressureInterfaceForceRowShapeReady: forceRowShapeReady,
    pressureInterfaceForceRowsDecoded: decodedForceRowsPresent,
    pressureInterfaceForceRowsRetained: retainedForceRowsPresent,
    pressureInterfaceForceRowsPresent: forceRowsPresent,
    pressureInterfaceConservationStatus: solver?.conservationStatus || null,
    pressureInterfaceConservationResidualMagnitudeN: ctx.finiteNumber(solver?.conservationResidualMagnitudeN, 0),
    gpuFenceRequired: gpuFenceRequirement?.required === true,
    readFamilies: ['resident-gas-pressure', 'sph-material-interface-field'],
    candidateWriteFamilies: ['pressure-interface-force-rows'],
    authoritativeWriteFamilies: [],
    mustNotWriteFamilies: ['sph-particle-state', 'mls-mpm-mechanics', 'sph-thermo-phase', 'resident-product-mass'],
    promotionStatus: 'pressure-interface-stage-task-evidence-only-not-authoritative',
    scientificValidation: false,
    gasValidation: false,
    sphValidation: false,
    pressureInterfaceValidation: false,
    fullPhysicsValidation: false
  };
}

function createSphPressureInterfaceStageGpuFenceReportRecord(ctx, pressureResult = {}, requirement = {}) {
  const required = requirement?.required === true;
  const delegatedToGenerationOwner = Boolean(
    required && requirement?.authority === 'generation-owner'
  );
  const webgpuCompleted = pressureResult?.backend !== 'webgpu'
    || pressureResult?.fullReadbackPerformed === true
    || pressureResult?.queueCompletionStatus === 'queue-work-completed';
  const fenceSatisfied = !required || webgpuCompleted;
  return {
    schema: ctx.PEERCOMPUTE_GPU_FENCE_REPORT_SCHEMA,
    required,
    fenceSatisfied,
    delegatedToGenerationOwner,
    status: fenceSatisfied
      ? 'gpu-fence-satisfied'
      : (delegatedToGenerationOwner
          ? 'gpu-fence-delegated-pending'
          : 'gpu-fence-unsatisfied'),
    reason: fenceSatisfied
      ? (required ? 'pressure-interface-stage-queue-completion-evidenced' : 'gpu-fence-not-required')
      : (delegatedToGenerationOwner
          ? 'pressure-interface-stage-final-consumer-fence-owned-by-spatial-generation-owner'
          : 'pressure-interface-stage-queue-completion-not-evidenced'),
    authority: requirement?.authority ?? 'consumer',
    laneId: requirement?.laneId || null,
    stateKey: requirement?.stateKey || null,
    source: 'ulg-sph-pressure-interface-stage-compute-task',
    backend: pressureResult?.backend || null,
    readbackMode: pressureResult?.readbackMode || null,
    fullReadbackPerformed: pressureResult?.fullReadbackPerformed === true
  };
}

export function createSphPressureInterfaceStageComputeTaskRecord(ctx, {
  modulePath,
  taskId = null,
  taskFamily = 'ulg-sph-pressure-interface-stage',
  solverId = 'ulg-sph-pressure-interface-stage',
  owner = 'ulg-pressure-interface-force-law',
  lawGraphId = 'peercompute.ulg.local-sph-law-closure-graph',
  lawGraphNodeId = 'ulg-pressure-interface-force-law',
  laneId = 'ulg:pressure-interface-stage:active',
  stateKey = 'ulg:pressure-interface-stage-state',
  domainKey = null,
  localExecution = 'inline',
  queueFencePolicy = 'queue.onSubmittedWorkDone-before-admission',
  readFamilies = ['resident-gas-pressure', 'sph-material-interface-field'],
  writeFamilies = ['pressure-interface-force-rows'],
  retainedBufferRefs = ['pressure-interface-force-rows-buffer'],
  returnEnvelope = true,
  suppressCommitDelta = true,
  ...stageOptions
} = {}) {
  if (typeof modulePath !== 'string' || modulePath.trim() === '') {
    throw new Error('createSphPressureInterfaceStageComputeTask requires a modulePath for the ULG pressure/interface stage task handler');
  }
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuResidentLaneId: _ignoredLaneId,
    gpuResidentLaneStateKey: _ignoredLaneStateKey,
    gpuResidentLaneDomainKey: _ignoredLaneDomainKey,
    ...taskStageOptions
  } = stageOptions;
  const readbackMode = taskStageOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE;
  const resolvedRetainedBufferRefs = ctx.pressureInterfaceStageRetainedBufferRefs(retainedBufferRefs, taskStageOptions);
  const resolvedPressureReadFamilies = ctx.uniqueNonEmptyStrings([
    ...readFamilies,
    ...(taskStageOptions.schroederSpatialEpochGeneration != null
      ? ['schroeder-spatial-epoch']
      : [])
  ]);
  const requiresGpuLane = taskStageOptions.preferWebGpu === true
    || readbackMode === ctx.NO_FULL_READBACK_MODE
    || taskStageOptions.materialInterfaceField?.sourceRenderFieldReadback === false;
  const lawGraphNode = ctx.createResidentLawGraphNodeTaskRef({
    graphId: lawGraphId,
    nodeId: lawGraphNodeId,
    solverId,
    readFamilies: resolvedPressureReadFamilies,
    writeFamilies,
    requiredClosures: ['resident-gas-pressure-summary', 'material-interface-field'],
    validationGates: [
      'pressure-interface-force-row-conservation',
      'material-interface-normal-area-ledger',
      'gpu-fence-report'
    ],
    cachePolicy: 'hot-pressure-interface-stage-gpu-lane-or-cpu-oracle'
  });
  const gpuFence = requiresGpuLane
    ? ctx.createResidentGpuFenceRequirement({
        laneId,
        stateKey,
        queueFencePolicy,
        retainedBufferRefs: resolvedRetainedBufferRefs,
        source: 'ulg-sph-pressure-interface-stage-compute-task',
        required: true
      })
    : null;
  const gpuResidentLane = requiresGpuLane
    ? ctx.createResidentGpuLaneTaskDescriptor({
        laneId,
        stateKey,
        domainKey,
        solverId,
        owner,
        localExecution,
        readFamilies: resolvedPressureReadFamilies,
        writeFamilies,
        retainedBufferRefs: resolvedRetainedBufferRefs,
        queueFencePolicy,
        copyBudget: ctx.computeResidentLaneTaskCopyBudget({
          ...taskStageOptions,
          readbackMode,
          gpuResidentLaneCopyBudget: stageOptions.gpuResidentLaneCopyBudget
        })
      })
    : null;
  const id = taskId || `ulg-sph-pressure-interface-stage:${ctx.finiteNumber(taskStageOptions.sphParticleState?.step, 0)}`;
  const pressureInterfaceSourceKeyReplayDescriptor = ctx.createPressureInterfaceSourceKeyReplayDescriptor({
    materialInterfaceField: taskStageOptions.materialInterfaceField || null,
    retainedBufferRefs: resolvedRetainedBufferRefs,
    sourceTaskId: id
  });
  const portableReplayInputDescriptors = [
    pressureInterfaceSourceKeyReplayDescriptor
  ].filter(Boolean);
  return {
    schema: ctx.ULG_SPH_PRESSURE_INTERFACE_STAGE_COMPUTE_TASK_SCHEMA,
    id,
    runtime: 'js',
    taskFamily,
    solverId,
    module: modulePath,
    exportName: 'runSphPressureInterfaceStageComputeTask',
    returnEnvelope,
    suppressCommitDelta,
    residency: requiresGpuLane ? 'gpu-lane' : 'cpu-oracle',
    lawGraphNode,
    readFamilies: [...resolvedPressureReadFamilies],
    writeFamilies: [...writeFamilies],
    expectedOutputFamilies: [...writeFamilies],
    portableReplayInputDescriptors,
    portableReplayDescriptorOnly: portableReplayInputDescriptors.length > 0,
    ...(requiresGpuLane ? {
      webgpu: {
        residency: 'gpu-lane',
        requiresQueueFence: true,
        laneId,
        stateKey,
        domainKey,
        queueFencePolicy,
        retainedBufferRefs: [...resolvedRetainedBufferRefs],
        copyBudget: { ...gpuResidentLane.copyBudget }
      },
      gpuFence,
      gpuResidentLane
    } : {}),
    data: {
      ...taskStageOptions,
      readbackMode,
      gpuFenceRequirement: gpuFence,
      gpuResidentLane,
      lawGraphNode,
      pressureInterfaceSourceKeyReplayDescriptor,
      portableReplayInputDescriptors,
      computeTaskSchema: ctx.ULG_SPH_PRESSURE_INTERFACE_STAGE_COMPUTE_TASK_SCHEMA,
      computeTaskId: id,
      expectedOutputFamilies: [...writeFamilies],
      pressureInterfaceStageTask: true
    }
  };
}

export async function runSphPressureInterfaceStageComputeTaskRecord(ctx, data = {}) {
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuFenceRequirement = null,
    gpuResidentLane = null,
    lawGraphNode = null,
    computeTaskSchema = ctx.ULG_SPH_PRESSURE_INTERFACE_STAGE_COMPUTE_TASK_SCHEMA,
    computeTaskId = null,
    expectedOutputFamilies = [],
    pressureInterfaceStageTask = true,
    pressureInterfaceForceSolverRunner = ctx.gasPressureInterfaceForceSolver,
    pressureInterfaceForceRowsWebGpuRunner = ctx.runSphPressureInterfaceForceRowsWebGpu,
    ...stageOptions
  } = data || {};
  const cpuSeededGasPressureAuthority =
    stageOptions.cpuSeededGasPressureAuthority || null;
  const suppliedPressureDevice = stageOptions.deviceResult?.device
    || stageOptions.device
    || null;
  const cpuSeededGasPressureAuthorityReady = Boolean(
    cpuSeededGasPressureAuthority
    && suppliedPressureDevice
    && isExactSphCpuSeededGasPressureAuthorityGpu(
      cpuSeededGasPressureAuthority,
      suppliedPressureDevice
    )
  );
  const sharedSpatialGenerationRequired =
    stageOptions.schroederSpatialEpochGeneration != null;
  const sharedSpatialFenceDelegatedToGenerationOwner = Boolean(
    sharedSpatialGenerationRequired
    && stageOptions.sharedSpatialFenceAuthority === 'generation-owner'
  );
  if (
    sharedSpatialGenerationRequired
    && (
      stageOptions.preferWebGpu !== true
      || typeof pressureInterfaceForceRowsWebGpuRunner !== 'function'
    )
  ) {
    throw new Error(
      'A supplied Schroeder spatial generation requires the local WebGPU pressure/interface runner'
    );
  }
  const pressureInterfaceGasCellFieldImport = ctx.normalizePressureInterfaceGasCellFieldImport(
    stageOptions.pressureInterfaceGasCellFieldImport
      || stageOptions.gasCellFieldImport
      || null,
    {
      device: stageOptions.deviceResult?.device || stageOptions.device || null
    }
  );
  const pressureSummaryInput = stageOptions.gasPressureSummary || stageOptions.pressureSummary || null;
  const importedGasCellFieldForFeedback = pressureInterfaceGasCellFieldImport.importReady
    ? (
        pressureInterfaceGasCellFieldImport.gasCellField
        || ctx.retainedGasCellFieldMetadataFromImport(pressureInterfaceGasCellFieldImport)
      )
    : null;
  const pressureSummaryForFeedback = importedGasCellFieldForFeedback && pressureSummaryInput
    ? {
        ...pressureSummaryInput,
        gasCellField: importedGasCellFieldForFeedback
      }
    : pressureSummaryInput;
  const pressureFeedback = stageOptions.pressureFeedback
    ? ctx.pressureFeedbackWithImportedGasCellField(stageOptions.pressureFeedback, pressureInterfaceGasCellFieldImport)
    : ctx.gasPressureFeedbackSummary({
        pressureSummary: pressureSummaryForFeedback,
        boxDimsM: stageOptions.boxDimsM || null,
        source: stageOptions.source || 'pressure-interface-stage',
        materialInterfaceField: stageOptions.materialInterfaceField || null
      });
  const pressureInterfaceCoupling = stageOptions.pressureInterfaceCoupling || ctx.gasPressureInterfaceCouplingSummary({
    pressureFeedback,
    materialInterfaceField: stageOptions.materialInterfaceField || null
  });
  const pressureInterfaceForcePreview = stageOptions.pressureInterfaceForcePreview || ctx.gasPressureInterfaceForcePreview({
    pressureFeedback,
    materialInterfaceField: stageOptions.materialInterfaceField || null,
    pressureInterfaceCoupling,
    algorithmMaterialContactRows: stageOptions.algorithmMaterialContactRows || null,
    algorithmContactPairResponseScale: stageOptions.algorithmContactPairResponseScale,
    algorithmContactMaxPressurePa: stageOptions.algorithmContactMaxPressurePa
  });
  const pressureInterfaceGasCellFieldAdmission = stageOptions.pressureInterfaceGasCellFieldAdmission
    || stageOptions.gasPressureCellFieldAdmission
    || pressureInterfaceGasCellFieldImport.pressureInterfaceGasCellFieldAdmission
    || null;
  const localPressureGradientReady = pressureFeedback?.gasCellField?.localPressureGradientReady === true
    || pressureInterfaceGasCellFieldImport.retainedLocalPressureGradientReady === true;
  const gpuPressureAuthorityReady =
    pressureInterfaceGasCellFieldImport.gpuPressureAuthorityReady === true;
  const pressureFieldAuthorityReady =
    localPressureGradientReady
    || gpuPressureAuthorityReady
    || cpuSeededGasPressureAuthorityReady;
  const pressureInterfaceGasCellFieldAdmissionApproved = !pressureFieldAuthorityReady
    || cpuSeededGasPressureAuthorityReady
    || ctx.isPressureInterfaceGasCellFieldAdmissionApproved(pressureInterfaceGasCellFieldAdmission);
  const pressureInterfaceGasCellFieldAdmissionStatus = pressureFieldAuthorityReady
    ? (pressureInterfaceGasCellFieldAdmissionApproved
        ? 'pressure-interface-gas-cell-field-consumption-approved'
        : 'pressure-interface-gas-cell-field-admission-required')
    : 'not-required-uniform-pressure-field';
  const pressureInterfaceGasCellFieldConsumerStatus = pressureFieldAuthorityReady
    ? (pressureInterfaceGasCellFieldAdmissionApproved
        ? (cpuSeededGasPressureAuthorityReady
            ? 'admitted-exact-cpu-seeded-gas-pressure-authority-consumer-ready'
            : gpuPressureAuthorityReady
            ? 'admitted-exact-gpu-gas-pressure-authority-consumer-ready'
            : 'admitted-local-gas-cell-field-consumer-ready')
        : 'blocked-local-gas-cell-field-admission-required')
    : 'uniform-pressure-field-no-local-gas-cell-admission-required';
  let pressureResult = null;
  let webgpuStatus = null;
  let pressureResultDevice = stageOptions.device?.createBuffer
    ? stageOptions.device
    : null;
  const rejectSharedSpatialPressureResult = (message) => {
    if (pressureResult && typeof pressureResult === 'object') {
      const rejectedResult = pressureResult;
      let cleanupPerformed = false;
      const cleanup = () => {
        if (cleanupPerformed) return false;
        cleanupPerformed = true;
        rejectedResult.destroyOwnerScopeTemporaryBuffers?.({
          reason: 'shared-spatial-pressure-result-rejected-after-webgpu-return'
        });
        rejectedResult.destroyForceRowsBuffer?.();
        rejectedResult.destroyGasPressureCellsBuffer?.();
        return true;
      };
      deferSubmittedWorkCleanup(pressureResultDevice, cleanup);
    }
    throw new Error(message);
  };
  if (
    stageOptions.preferWebGpu === true
    && typeof pressureInterfaceForceRowsWebGpuRunner === 'function'
  ) {
    let deviceResult = stageOptions.deviceResult || null;
    if (!deviceResult?.device && stageOptions.device?.createBuffer) {
      deviceResult = { status: 'webgpu-ready-supplied-device', device: stageOptions.device };
    }
    if (!deviceResult?.device && (stageOptions.navigatorRef || globalThis.navigator)) {
      deviceResult = await requestOpticalGpuDevice(stageOptions.navigatorRef || globalThis.navigator);
    }
    if (deviceResult?.device?.createBuffer && deviceResult.device.queue?.writeBuffer) {
      pressureResultDevice = deviceResult.device;
      try {
        if (
          cpuSeededGasPressureAuthority
          && !isExactSphCpuSeededGasPressureAuthorityGpu(
            cpuSeededGasPressureAuthority,
            deviceResult.device
          )
        ) {
          throw new Error(
            'Pressure/interface CPU-seeded gas authority failed exact same-device authentication'
          );
        }
        pressureResult = await pressureInterfaceForceRowsWebGpuRunner({
          device: deviceResult.device,
          cpuSeededGasPressureAuthority,
          pressureFeedback,
          pressureInterfaceCoupling,
          pressureInterfaceForcePreview,
          materialInterfaceField: stageOptions.materialInterfaceField || null,
          algorithmMaterialContactRows: stageOptions.algorithmMaterialContactRows || null,
          algorithmContactPairResponseScale: stageOptions.algorithmContactPairResponseScale,
          algorithmContactMaxPressurePa: stageOptions.algorithmContactMaxPressurePa,
          sphParticleState: stageOptions.sphParticleState || null,
          sphParticleUpload: stageOptions.sphParticleUpload || null,
          particleStateBuffer: stageOptions.particleStateBuffer || stageOptions.sourceStateBuffer || stageOptions.sphParticleUpload?.stateBuffer || null,
          particleThermoBuffer: stageOptions.particleThermoBuffer || stageOptions.sourceThermoBuffer || stageOptions.sphParticleUpload?.thermoBuffer || null,
          particleIdentityBuffer: stageOptions.particleIdentityBuffer || stageOptions.sphParticleUpload?.identityBuffer || null,
          particleCount: stageOptions.particleCount ?? stageOptions.sphParticleState?.particleCount ?? stageOptions.sphParticleUpload?.particleCount ?? null,
          boxDimsM: stageOptions.boxDimsM || null,
          schroederLawQueue: stageOptions.schroederLawQueue || null,
          schroederLawNeighborCandidates: stageOptions.schroederLawNeighborCandidates || null,
          schroederActiveNodeList: stageOptions.schroederActiveNodeList || null,
          schroederSpatialEpochGeneration:
            stageOptions.schroederSpatialEpochGeneration ?? null,
          sharedSpatialFenceAuthority:
            stageOptions.sharedSpatialFenceAuthority ?? 'consumer',
          retainedGasPressureCellsBuffer: pressureInterfaceGasCellFieldImport.retainedGasPressureCellsBuffer,
          retainedGasPressureCellRowCount:
            pressureInterfaceGasCellFieldImport.pressureInterfaceGasPressureCellRowCount,
          retainedGasPressureCellRowCapacity:
            pressureInterfaceGasCellFieldImport.pressureInterfaceGasPressureCellRowCapacity,
          retainedGasPressureCellRowStrideFloats:
            pressureInterfaceGasCellFieldImport.pressureInterfaceGasPressureCellRowStrideFloats,
          retainedGasPressureCellRowByteLength:
            pressureInterfaceGasCellFieldImport.pressureInterfaceGasPressureCellRowByteLength,
          retainedPressureFieldMode: pressureInterfaceGasCellFieldImport.pressureFieldMode,
          retainedPressureFieldResolution: pressureInterfaceGasCellFieldImport.pressureFieldResolution,
          retainedLocalPressureGradientStatus:
            pressureInterfaceGasCellFieldImport.localPressureGradientStatus,
          retainedGasPressureCellImport:
            pressureInterfaceGasCellFieldImport.importReady === true
              ? pressureInterfaceGasCellFieldImport
              : null,
          retainForceRowsBuffer: stageOptions.retainForceRowsBuffer !== false,
          contactKinematicsParticleBinMetadataReadback:
            stageOptions.contactKinematicsParticleBinMetadataReadback === true,
          measureGpuQueueFence:
            stageOptions.measureGpuQueueFence === true
            || stageOptions.measureFusedSequenceQueueFence === true,
          onGpuStageProgress:
            typeof stageOptions.onGpuStageProgress === 'function'
              ? stageOptions.onGpuStageProgress
              : null,
          readbackMode: stageOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE
        });
        webgpuStatus = {
          status: 'webgpu-executed',
          fallback: null,
          deviceStatus: deviceResult.status || null
        };
      } catch (error) {
        if (cpuSeededGasPressureAuthority) {
          try {
            discardSphCpuSeededGasPressureAuthorityGpu(
              cpuSeededGasPressureAuthority,
              deviceResult.device
            );
          } catch {
            // The pressure kernel may already have retired the exact owner.
          }
          throw error;
        }
        if (sharedSpatialGenerationRequired) throw error;
        webgpuStatus = {
          status: 'webgpu-failed',
          fallback: 'cpu-reference',
          reason: error?.message || String(error)
        };
        pressureResult = null;
      }
    } else {
      if (cpuSeededGasPressureAuthority) {
        throw new Error(
          'An exact CPU-seeded gas-pressure authority requires its same WebGPU device'
        );
      }
      if (sharedSpatialGenerationRequired) {
        throw new Error(
          deviceResult?.reason
            || 'A supplied Schroeder spatial generation cannot fall back without a local WebGPU device'
        );
      }
      webgpuStatus = {
        status: 'blocked-webgpu-unavailable',
        fallback: 'cpu-reference',
        reason: deviceResult?.reason || deviceResult?.status || 'webgpu-device-unavailable'
      };
    }
  } else if (cpuSeededGasPressureAuthority) {
    throw new Error(
      'An exact CPU-seeded gas-pressure authority cannot use the CPU pressure fallback'
    );
  }
  if (
    sharedSpatialGenerationRequired
    && (
      pressureResult?.backend !== 'webgpu'
      || pressureResult?.status !== 'pressure-interface-stage-solver-ready'
      || !pressureResult.pressureInterfaceForceSolver
      || typeof pressureResult.pressureInterfaceForceSolver !== 'object'
      || pressureResult.pressureInterfaceForceSolver.schema
        !== ULG_SPH_PRESSURE_INTERFACE_FORCE_SOLVER_SCHEMA
      || pressureResult.pressureInterfaceForceSolver.status
        !== 'pressure-interface-force-solver-ready'
      || pressureResult.pressureInterfaceForceSolver.backend !== 'webgpu'
    )
  ) {
    rejectSharedSpatialPressureResult(
      'A supplied Schroeder spatial generation requires a valid local WebGPU pressure/interface solver result'
    );
  }
  if (
    sharedSpatialGenerationRequired
    && !sharedSpatialPressureSolverAuthorityReady(
      pressureResult.pressureInterfaceForceSolver
    )
  ) {
    rejectSharedSpatialPressureResult(
      'A supplied Schroeder spatial generation requires exact-near borrowed-generation authority with every private and fallback lookup suppressed'
    );
  }
  const pressureInterfaceForceSolver = pressureResult?.pressureInterfaceForceSolver || await pressureInterfaceForceSolverRunner({
    pressureFeedback,
    materialInterfaceField: stageOptions.materialInterfaceField || null,
    pressureInterfaceCoupling,
    algorithmMaterialContactRows: stageOptions.algorithmMaterialContactRows || null,
    algorithmContactPairResponseScale: stageOptions.algorithmContactPairResponseScale,
    algorithmContactMaxPressurePa: stageOptions.algorithmContactMaxPressurePa
  });
  const forceRowValues = pressureInterfaceForceSolver?.forceRowValues instanceof Float32Array
    ? pressureInterfaceForceSolver.forceRowValues
    : new Float32Array(0);
  const pressureResultIdentity = pressureResult && typeof pressureResult === 'object'
    ? pressureResult
    : {};
  pressureResult = Object.assign(pressureResultIdentity, {
    schema: pressureResult?.schema
      || ctx.ULG_SPH_PRESSURE_INTERFACE_STAGE_COMPUTE_TASK_RESULT_SCHEMA,
    backend: pressureResult?.backend || 'cpu-reference',
    status: pressureInterfaceForceSolver?.status === 'pressure-interface-force-solver-ready'
      ? 'pressure-interface-stage-solver-ready'
      : 'pressure-interface-stage-solver-blocked',
    readbackMode: stageOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE,
    fullReadbackPerformed: pressureResult?.fullReadbackPerformed === true,
    normalHotLoopReadbackFree: pressureResult?.normalHotLoopReadbackFree ?? true,
    webgpuStatus,
    pressureFeedback,
    pressureInterfaceCoupling,
    pressureInterfaceForcePreview,
    pressureInterfaceForceSolver,
    materialInterfaceField: stageOptions.materialInterfaceField || null,
    interfaceSourceKeySchema: pressureInterfaceForceSolver?.interfaceSourceKeySchema
      ?? stageOptions.materialInterfaceField?.interfaceSourceKeySchema
      ?? null,
    interfaceSourceKeyStatus: pressureInterfaceForceSolver?.interfaceSourceKeyStatus
      ?? stageOptions.materialInterfaceField?.interfaceSourceKeyStatus
      ?? null,
    interfaceSourceKeyConsumerStatus: pressureInterfaceForceSolver?.interfaceSourceKeyConsumerStatus ?? null,
    interfaceSourceKeyRowCount: pressureInterfaceForceSolver?.interfaceSourceKeyRowCount
      ?? stageOptions.materialInterfaceField?.interfaceSourceKeyRowCount
      ?? 0,
    interfaceSourceKeyReadyCount: pressureInterfaceForceSolver?.interfaceSourceKeyReadyCount
      ?? stageOptions.materialInterfaceField?.interfaceSourceKeyReadyCount
      ?? 0,
    interfaceSourceKeyBufferObserved: pressureInterfaceForceSolver?.interfaceSourceKeyBufferObserved === true
      || stageOptions.materialInterfaceField?.interfaceSourceKeyBufferRetained === true,
    interfaceSourceKeyBufferConsumed: pressureInterfaceForceSolver?.interfaceSourceKeyBufferConsumed === true,
    interfaceSourceKeySurfaceIndexFallbackEnabled:
      pressureInterfaceForceSolver?.interfaceSourceKeySurfaceIndexFallbackEnabled
      ?? stageOptions.materialInterfaceField?.interfaceSourceKeySurfaceIndexFallbackEnabled
      ?? null,
    pressureInterfaceGasCellFieldAdmission,
    pressureInterfaceGasCellFieldAdmissionSchema: pressureInterfaceGasCellFieldAdmission?.schema || null,
    pressureInterfaceGasCellFieldAdmissionStatus,
    pressureInterfaceGasCellFieldAdmissionApproved,
    pressureInterfaceGasCellFieldConsumerStatus,
    pressureInterfaceGasCellFieldImport,
    pressureInterfaceGasCellFieldImportSchema: pressureInterfaceGasCellFieldImport.schema,
    pressureInterfaceGasCellFieldImportStatus: pressureInterfaceGasCellFieldImport.status,
    pressureInterfaceGasCellFieldImportReady: pressureInterfaceGasCellFieldImport.importReady === true,
    pressureInterfaceGasCellFieldImportSourceHotBufferKey: pressureInterfaceGasCellFieldImport.sourceHotBufferKey || null,
    pressureInterfaceGasCellFieldImportRetainedGasPressureBufferRefs: [...pressureInterfaceGasCellFieldImport.retainedGasPressureBufferRefs],
    pressureInterfaceGasCellFieldImportWorkerRetainedGasPressureBufferRefs:
      [...pressureInterfaceGasCellFieldImport.workerRetainedGasPressureBufferRefs],
    pressureInterfaceGasCellFieldImportRetainedLocalPressureGradientReady:
      pressureInterfaceGasCellFieldImport.retainedLocalPressureGradientReady === true,
    pressureInterfaceGasCellFieldImportRetainedGasPressureCellsBuffer:
      Boolean(pressureInterfaceGasCellFieldImport.retainedGasPressureCellsBuffer),
    pressureInterfaceGasPressureCellRowCount:
      ctx.finiteNumber(
        pressureResult?.gasPressureCellRowCount
          ?? pressureInterfaceForceSolver?.gasPressureCellRowCount
          ?? pressureInterfaceGasCellFieldImport
            .pressureInterfaceGasPressureCellRowCount,
        0
      ),
    pressureInterfaceGasPressureCellRowCapacity:
      ctx.finiteNumber(
        pressureResult?.gasPressureCellRowCapacity
          ?? pressureInterfaceForceSolver?.gasPressureCellRowCapacity
          ?? pressureInterfaceGasCellFieldImport
            .pressureInterfaceGasPressureCellRowCapacity,
        0
      ),
    pressureInterfaceGasPressureCellLogicalCountGpuAuthored:
      pressureResult?.gasPressureCellLogicalCountGpuAuthored === true
      || pressureInterfaceForceSolver?.gasPressureCellLogicalCountGpuAuthored === true
      || pressureInterfaceGasCellFieldImport
        .gasPressureCellLogicalCountGpuAuthored === true,
    pressureInterfaceGasPressureAuthorityReady:
      gpuPressureAuthorityReady || cpuSeededGasPressureAuthorityReady,
    pressureInterfaceGasPressureCellRowStrideFloats:
      ctx.finiteNumber(
        pressureResult?.gasPressureCellRowStrideFloats
          ?? pressureInterfaceForceSolver?.gasPressureCellRowStrideFloats
          ?? pressureInterfaceGasCellFieldImport
            .pressureInterfaceGasPressureCellRowStrideFloats,
        0
      ),
    pressureInterfaceGasPressureCellRowByteLength:
      ctx.finiteNumber(
        pressureResult?.gasPressureCellRowByteLength
          ?? pressureInterfaceForceSolver?.gasPressureCellRowByteLength
          ?? pressureInterfaceGasCellFieldImport
            .pressureInterfaceGasPressureCellRowByteLength,
        0
      ),
    forceRowCount: ctx.finiteNumber(pressureInterfaceForceSolver?.forceRowCount, 0),
    forceRowStrideFloats: ctx.finiteNumber(pressureInterfaceForceSolver?.forceRowStrideFloats, ctx.SPH_PRESSURE_INTERFACE_FORCE_FLOATS),
    forceRowByteLength: pressureResult?.forceRowByteLength ?? forceRowValues.byteLength,
    forceRowValues,
    pressureInterfaceForceRowsRetained: pressureResult?.pressureInterfaceForceRowsRetained === true || forceRowValues.byteLength > 0,
    pressureInterfaceForceRowsBufferByteLength: pressureResult?.forceRowsBufferByteLength ?? pressureResult?.forceRowByteLength ?? forceRowValues.byteLength,
    pressureInterfaceForceRowsBufferRetained: Boolean(pressureResult?.forceRowsBuffer || pressureResult?.pressureInterfaceForceRowsBuffer)
      || pressureInterfaceForceSolver?.forceRowsBufferRetained === true,
    algorithmContactPairResponseSchema: pressureInterfaceForceSolver?.algorithmContactPairResponseSchema || null,
    algorithmContactPairResponseStatus: pressureInterfaceForceSolver?.algorithmContactPairResponseStatus || null,
    algorithmContactPolicyRowsSchema: pressureInterfaceForceSolver?.algorithmContactPolicyRowsSchema || null,
    algorithmContactPolicyRowsStatus: pressureInterfaceForceSolver?.algorithmContactPolicyRowsStatus || null,
    algorithmContactPolicyRowCount: ctx.finiteNumber(pressureInterfaceForceSolver?.algorithmContactPolicyRowCount, 0),
    algorithmContactForceRowCount: ctx.finiteNumberOrNull(
      pressureInterfaceForceSolver?.algorithmContactForceRowCount
    ),
    algorithmContactPairKeys: Array.isArray(pressureInterfaceForceSolver?.algorithmContactPairKeys)
      ? [...pressureInterfaceForceSolver.algorithmContactPairKeys]
      : [],
    maxAlgorithmContactPressurePa: ctx.finiteNumberOrNull(
      pressureInterfaceForceSolver?.maxAlgorithmContactPressurePa
    ),
    interfaceContactKinematicsStatus: pressureInterfaceForceSolver?.interfaceContactKinematicsStatus || null,
    interfaceContactKinematicsRowCount: ctx.finiteNumber(pressureInterfaceForceSolver?.interfaceContactKinematicsRowCount, 0),
    interfaceContactKinematicsReadyCount: ctx.finiteNumberOrNull(
      pressureInterfaceForceSolver?.interfaceContactKinematicsReadyCount
    ),
    interfaceContactKinematicsDomainPairReadyCount: ctx.finiteNumberOrNull(
      pressureInterfaceForceSolver?.interfaceContactKinematicsDomainPairReadyCount
        ?? pressureResult?.interfaceContactKinematicsDomainPairReadyCount
    ),
    interfaceContactKinematicsGpuDerivationEligible: pressureInterfaceForceSolver?.interfaceContactKinematicsGpuDerivationEligible === true,
    interfaceContactKinematicsGpuDerived: pressureInterfaceForceSolver?.interfaceContactKinematicsGpuDerived === true,
    interfaceContactKinematicsDerivationStatus: pressureInterfaceForceSolver?.interfaceContactKinematicsDerivationStatus || null,
    interfaceContactKinematicsParticleSourceStatus: pressureInterfaceForceSolver?.interfaceContactKinematicsParticleSourceStatus || null,
    interfaceContactKinematicsParticleCount: ctx.finiteNumber(pressureInterfaceForceSolver?.interfaceContactKinematicsParticleCount, 0),
    interfaceContactKinematicsParticleBinGridStatus: pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridStatus || null,
    interfaceContactKinematicsParticleBinGridEnabled: pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridEnabled === true,
    interfaceContactKinematicsParticleBinGridCellCount: ctx.finiteNumber(pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridCellCount, 0),
    interfaceContactKinematicsParticleBinGridBinCapacity: ctx.finiteNumber(pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridBinCapacity, 0),
    interfaceContactKinematicsParticleBinGridAverageOccupancy: ctx.finiteNumber(pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridAverageOccupancy, 0),
    interfaceContactKinematicsParticleBinGridEstimatedOverflowRisk: pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridEstimatedOverflowRisk === true,
    interfaceContactKinematicsParticleBinGridIndexBufferByteLength: ctx.finiteNumber(pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridIndexBufferByteLength, 0),
    interfaceContactKinematicsParticleBinOverflowStatus: pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinOverflowStatus || null,
    interfaceContactKinematicsParticleBinOverflowCount: pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinOverflowCount ?? null
  });
  const suppliedFenceRequirement = gpuFenceRequirement || gpuResidentLane || {};
  const fenceRequirement = sharedSpatialGenerationRequired
    ? {
        ...suppliedFenceRequirement,
        required: true,
        ...(sharedSpatialFenceDelegatedToGenerationOwner
          ? { authority: 'generation-owner' }
          : {})
      }
    : (gpuFenceRequirement || gpuResidentLane || { required: false });
  const gpuFence = createSphPressureInterfaceStageGpuFenceReportRecord(ctx, pressureResult, fenceRequirement);
  const pressureInterfaceStageTaskEvidence = createSphPressureInterfaceStageTaskEvidenceRecord(ctx, pressureResult, {
    computeTaskId,
    lawGraphNode,
    gpuFenceRequirement: fenceRequirement,
    sharedSpatialGenerationRequired
  });
  if (
    sharedSpatialGenerationRequired
    && !sharedSpatialFenceDelegatedToGenerationOwner
    && (
      pressureInterfaceStageTaskEvidence.passed !== true
      || pressureInterfaceStageTaskEvidence.sharedSpatialAuthorityPassed !== true
      || gpuFence.schema !== ctx.PEERCOMPUTE_GPU_FENCE_REPORT_SCHEMA
      || gpuFence.required !== true
      || gpuFence.fenceSatisfied !== true
      || gpuFence.status !== 'gpu-fence-satisfied'
    )
  ) {
    rejectSharedSpatialPressureResult(
      'A supplied Schroeder spatial generation requires complete WebGPU pressure/interface force-row and queue-fence evidence'
    );
  }
  return Object.assign(pressureResult, {
    computeTaskResultSchema: ctx.ULG_SPH_PRESSURE_INTERFACE_STAGE_COMPUTE_TASK_RESULT_SCHEMA,
    computeTaskSchema,
    computeTaskId,
    lawGraphNode,
    gpuFence,
    gpuFenceReport: gpuFence,
    gpuResidentLaneRequirement: gpuResidentLane || null,
    expectedOutputFamilies: [...expectedOutputFamilies],
    pressureInterfaceStageTask: pressureInterfaceStageTask === true,
    pressureInterfaceStageTaskEvidence,
    pressureInterfaceStageTaskAuthority: {
      schema: 'peercompute.ulg.pressure-interface-stage-task-authority.v0',
      status: 'compute-manager-owned-non-mutating-pressure-interface-stage-task',
      taskId: computeTaskId,
      lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-pressure-interface-force-law',
      solverId: lawGraphNode?.solverId || 'ulg-sph-pressure-interface-stage',
      readFamilies: [...(lawGraphNode?.readFamilies || ['resident-gas-pressure', 'sph-material-interface-field'])],
      writeFamilies: [...(lawGraphNode?.writeFamilies || ['pressure-interface-force-rows'])],
      pressureInterfaceGasCellFieldAdmissionRequired: localPressureGradientReady,
      pressureInterfaceGasCellFieldAdmissionApproved,
      pressureInterfaceGasCellFieldImportReady: pressureInterfaceGasCellFieldImport.importReady === true,
      pressureInterfaceGasCellFieldImportRetainedLocalPressureGradientReady:
        pressureInterfaceGasCellFieldImport.retainedLocalPressureGradientReady === true,
      commitDeltaSuppressed: true,
      authoritativeStateMutation: false,
      gridForceApplicationApproved: false,
      gpuFenceRequired: gpuFence.required === true,
      gpuFenceSatisfied: gpuFence.fenceSatisfied === true,
      gpuFenceDelegatedToGenerationOwner:
        sharedSpatialFenceDelegatedToGenerationOwner,
      gpuFenceDelegationStatus: sharedSpatialFenceDelegatedToGenerationOwner
        ? 'pending-generation-owner-final-consumer-fence'
        : null
    }
  });
}

export function submitSphPressureInterfaceStageComputeTaskRecord(ctx, { computeManager, ...taskOptions } = {}) {
  if (!computeManager || typeof computeManager.submitTask !== 'function') {
    throw new Error('submitSphPressureInterfaceStageComputeTask requires a ComputeManager-compatible submitTask() method');
  }
  return computeManager.submitTask(createSphPressureInterfaceStageComputeTaskRecord(ctx, taskOptions));
}

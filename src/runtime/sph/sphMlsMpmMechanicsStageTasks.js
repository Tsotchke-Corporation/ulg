// Extracted pure leaf module from src/runtime/sph/sphMlsMpmGpuStep.js.

import {
  ULG_MLS_MPM_GPU_RESIDENT_STEP_EXECUTION_SCHEMA,
  ULG_MLS_MPM_GPU_RESIDENT_STEP_SCHEMA,
  ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA
} from '../../../ulg-gpu-abi/src/index.js';
import {
  residentProductMassDevice
} from './sphGpuDeviceIdentity.js';
import {
  createGpuReadbackTelemetry,
  mergeGpuReadbackTelemetry
} from './sphGpuReadbackTelemetry.js';
import {
  exactGasPressureMechanicsP2gProductSourceIsolationCertified,
  MLS_MPM_MECHANICS_FIELD_MODE_REQUIRED,
  runMlsMpmP2gGridProjectionWithOptionalWebGpu
} from './sphGridGpuKernel.js';
import {
  observeResidentProductHistoryLiveRowBound
} from './sphMlsMpmProductHistoryArena.js';
import {
  mergeResidentComputeTaskFenceTelemetry
} from './sphMlsMpmStepDiagnosticsAndAdoption.js';

export function createMlsMpmResidentStepComputeTaskRecord(ctx, {
  modulePath,
  taskId = null,
  taskFamily = 'ulg-mls-mpm-sph-resident-step',
  solverId = 'ulg-mls-mpm-sph-resident-step',
  owner = 'ulg-sph-resident-step',
  lawGraphId = 'peercompute.ulg.local-sph-law-closure-graph',
  lawGraphNodeId = 'ulg-mls-mpm-sph-resident-step',
  laneId = 'ulg:sph-resident:active',
  stateKey = 'ulg:sph-resident-state',
  domainKey = null,
  localExecution = 'inline',
  queueFencePolicy = ctx.SAME_DEVICE_QUEUE_ORDERING_FENCE_POLICY,
  readFamilies = ['sph-particle-state', 'mls-mpm-mechanics', 'resident-product-mass', 'pressure-interface-force-rows'],
  writeFamilies = ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'resident-product-mass'],
  retainedBufferRefs = ['sph-state-buffer', 'sph-thermo-buffer', 'mls-mpm-mechanics-buffer'],
  returnEnvelope = true,
  suppressCommitDelta = false,
  ...residentStepOptions
} = {}) {
  if (typeof modulePath !== 'string' || modulePath.trim() === '') {
    throw new Error('createMlsMpmResidentStepComputeTask requires a modulePath for the ULG resident step task handler');
  }
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuResidentLaneId: _ignoredLaneId,
    gpuResidentLaneStateKey: _ignoredLaneStateKey,
    gpuResidentLaneDomainKey: _ignoredLaneDomainKey,
    ...taskStepOptions
  } = residentStepOptions;
  const requestedTaskDispersedMediumOpticsSeedRows =
    taskStepOptions.dispersedMediumOpticsSeedRows ?? null;
  if (requestedTaskDispersedMediumOpticsSeedRows != null) {
    taskStepOptions.dispersedMediumOpticsSeedRows =
      requestedTaskDispersedMediumOpticsSeedRows?.rows
      ?? requestedTaskDispersedMediumOpticsSeedRows;
  }
  const readbackMode = taskStepOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE;
  const hotLoopBudget = ctx.summarizeMlsMpmResidentHotLoopBudget({
    ...taskStepOptions,
    readbackMode,
    gpuResidentLaneCopyBudget: residentStepOptions.gpuResidentLaneCopyBudget
  });
  const laneCopyBudget = hotLoopBudget.copyBudget;
  const lawGraphNode = ctx.createResidentLawGraphNodeTaskRef({
    graphId: lawGraphId,
    nodeId: lawGraphNodeId,
    solverId,
    readFamilies,
    writeFamilies
  });
  lawGraphNode.hotLoopBudget = hotLoopBudget;
  const gpuFence = ctx.createResidentGpuFenceRequirement({
    laneId,
    stateKey,
    queueFencePolicy,
    retainedBufferRefs,
    source: 'ulg-mls-mpm-resident-step-compute-task'
  });
  const gpuResidentLane = ctx.createResidentGpuLaneTaskDescriptor({
    laneId,
    stateKey,
    domainKey,
    solverId,
    owner,
    localExecution,
    readFamilies,
    writeFamilies,
    retainedBufferRefs,
    queueFencePolicy,
    copyBudget: laneCopyBudget
  });
  gpuResidentLane.hotLoopBudget = hotLoopBudget;
  const id = taskId || `ulg-mls-mpm-resident-step:${ctx.finiteNumber(taskStepOptions.sphParticleState?.step ?? taskStepOptions.mlsMpmParticleState?.step, 0)}`;
  return {
    schema: ctx.ULG_MLS_MPM_RESIDENT_COMPUTE_TASK_SCHEMA,
    id,
    runtime: 'js',
    taskFamily,
    solverId,
    module: modulePath,
    exportName: 'runMlsMpmResidentStepComputeTask',
    returnEnvelope,
    suppressCommitDelta,
    residency: 'gpu-lane',
    lawGraphNode,
    readFamilies: [...readFamilies],
    writeFamilies: [...writeFamilies],
    expectedOutputFamilies: [...writeFamilies],
    webgpu: {
      residency: 'gpu-lane',
      requiresQueueFence: false,
      requiresSameDeviceQueueOrdering: true,
      laneId,
      stateKey,
      domainKey,
      queueFencePolicy,
      retainedBufferRefs: [...retainedBufferRefs],
      copyBudget: { ...laneCopyBudget },
      hotLoopBudget
    },
    gpuFence,
    gpuResidentLane,
    data: {
      ...taskStepOptions,
      readbackMode,
      gpuFenceRequirement: gpuFence,
      gpuResidentLane,
      lawGraphNode,
      hotLoopBudget,
      computeTaskSchema: ctx.ULG_MLS_MPM_RESIDENT_COMPUTE_TASK_SCHEMA
    }
  };
}

export async function runMlsMpmResidentStepComputeTaskRecord(ctx, data = {}) {
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuFenceRequirement = null,
    gpuResidentLane = null,
    lawGraphNode = null,
    computeTaskSchema = ctx.ULG_MLS_MPM_RESIDENT_COMPUTE_TASK_SCHEMA,
    ...residentStepOptions
  } = data || {};
  const resolvedFenceRequirement = gpuFenceRequirement || gpuResidentLane || {};
  const fenceDevice = residentStepOptions.device || residentStepOptions.deviceResult?.device || null;
  const step = await ctx.runMlsMpmResidentStepWithOptionalWebGpu({
    ...residentStepOptions,
    gpuResidentLaneManager: null
  });
  await ctx.awaitResidentComputeTaskQueueFence(
    step,
    resolvedFenceRequirement,
    fenceDevice
  );
  mergeResidentComputeTaskFenceTelemetry(
    step,
    step.computeTaskQueueFence
  );
  const gpuFence = ctx.createMlsMpmResidentStepGpuFenceReport(
    step,
    resolvedFenceRequirement
  );
  const schroederAdoptedParticleStorageDescriptor =
    ctx.createSchroederAdoptedParticleStorageDescriptorFromStep(step, {
      gpuFence,
      stateKey: gpuFence?.stateKey || gpuResidentLane?.stateKey || null,
      source: 'ulg-mls-mpm-resident-step-compute-task',
      taskId: null
    });
  return {
    ...step,
    schema: step?.schema || ULG_MLS_MPM_GPU_RESIDENT_STEP_SCHEMA,
    computeTaskResultSchema: ctx.ULG_MLS_MPM_RESIDENT_COMPUTE_TASK_RESULT_SCHEMA,
    computeTaskSchema,
    lawGraphNode,
    gpuFence,
    gpuFenceReport: gpuFence,
    gpuResidentLaneRequirement: gpuResidentLane || null,
    schroederAdoptedParticleStorageDescriptor,
    schroederParticleStorageContinuationAvailable:
      schroederAdoptedParticleStorageDescriptor?.ready === true,
    schroederParticleStorageRawGpuBufferTransferDetected:
      schroederAdoptedParticleStorageDescriptor?.rawGpuBufferTransferDetected === true
  };
}

export function submitMlsMpmResidentStepComputeTaskRecord(ctx, { computeManager, ...taskOptions } = {}) {
  if (!computeManager || typeof computeManager.submitTask !== 'function') {
    throw new Error('submitMlsMpmResidentStepComputeTask requires a ComputeManager-compatible submitTask() method');
  }
  return computeManager.submitTask(createMlsMpmResidentStepComputeTaskRecord(ctx, taskOptions));
}

export function createMlsMpmResidentStepsComputeTaskRecord(ctx, {
  modulePath,
  taskId = null,
  taskFamily = 'ulg-mls-mpm-sph-resident-steps',
  solverId = 'ulg-mls-mpm-sph-resident-steps',
  owner = 'ulg-sph-resident-steps',
  lawGraphId = 'peercompute.ulg.local-sph-law-closure-graph',
  lawGraphNodeId = 'ulg-mls-mpm-sph-resident-pass-dag',
  laneId = 'ulg:sph-resident:active',
  stateKey = 'ulg:sph-resident-state',
  domainKey = null,
  localExecution = 'inline',
  queueFencePolicy = ctx.SAME_DEVICE_QUEUE_ORDERING_FENCE_POLICY,
  readFamilies = ['sph-particle-state', 'mls-mpm-mechanics', 'resident-product-mass', 'pressure-interface-force-rows'],
  writeFamilies = ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'resident-product-mass'],
  retainedBufferRefs = ['sph-state-buffer', 'sph-thermo-buffer', 'mls-mpm-mechanics-buffer'],
  returnEnvelope = true,
  suppressCommitDelta = false,
  emitCommitDelta = true,
  commitDeltaScope = 'ulg-sph-resident-pass-dag',
  commitDeltaStateKey = null,
  ...residentStepOptions
} = {}) {
  if (typeof modulePath !== 'string' || modulePath.trim() === '') {
    throw new Error('createMlsMpmResidentStepsComputeTask requires a modulePath for the ULG resident steps task handler');
  }
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuResidentLaneId: _ignoredLaneId,
    gpuResidentLaneStateKey: _ignoredLaneStateKey,
    gpuResidentLaneDomainKey: _ignoredLaneDomainKey,
    ...taskStepOptions
  } = residentStepOptions;
  const readbackMode = taskStepOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE;
  const stepCount = Math.max(1, Math.round(ctx.finiteNumber(taskStepOptions.stepCount, 1)));
  const exactTerminalLineageRequired =
    taskStepOptions.requireLawsQuiescentSingleLanePhaseCarrierPlan === true;
  let exactTerminalLineageReady = null;
  if (exactTerminalLineageRequired) {
    try {
      exactTerminalLineageReady = Boolean(
        ctx.fusedResidentSequenceTerminalLineageIdentity({
          sphParticleUpload: taskStepOptions.sphParticleUpload,
          mlsMpmParticleUpload: taskStepOptions.mlsMpmParticleUpload,
          stepCount
        })
      );
    } catch {
      exactTerminalLineageReady = false;
    }
  }
  const compactSummaryMode = ctx.normalizeMlsMpmResidentCompactSummaryMode(taskStepOptions.compactSummaryMode);
  const activeGridDispatchPlanRefreshMode = ctx.normalizeMlsMpmActiveGridPlanRefreshMode(
    taskStepOptions.activeGridDispatchPlanRefreshMode
  );
  const activeGridDispatchPolicy = ctx.createResidentActiveGridDispatchPolicy({
    requested: Boolean(
      taskStepOptions.fuseNoFullResidentMechanicsActiveGrid
      || taskStepOptions.fuseNoFullResidentActiveGrid
    ) && !exactTerminalLineageRequired,
    fusedResidentSequence: Boolean(taskStepOptions.fuseNoFullResidentMechanicsSequence),
    stepCount,
    readbackMode,
    compactSummaryMode,
    activeGridDispatchPlanRefreshMode,
    safetyCells: taskStepOptions.activeGridSafetyCells ?? taskStepOptions.fusedActiveGridSafetyCells
  });
  const phaseCarrierFamily = ctx.exactPhaseCarrierFamilyDescriptors({
    sphParticleUpload: taskStepOptions.sphParticleUpload,
    sphParticleState: taskStepOptions.sphParticleState,
    mlsMpmParticleUpload: taskStepOptions.mlsMpmParticleUpload,
    mlsMpmParticleState: taskStepOptions.mlsMpmParticleState
  });
  const residentSequenceSidecarBlockers = ctx.fusedResidentSequenceSidecarBlockers({
    thermalMaterialTable: taskStepOptions.thermalMaterialTable,
    reactionTable: taskStepOptions.reactionTable,
    dispersedMediumOpticalClosureTable:
      taskStepOptions.dispersedMediumOpticalClosureTable,
    dispersedMediumOpticsSeedRows:
      taskStepOptions.dispersedMediumOpticsSeedRows,
    pressureInterfaceForceRowsBuffer: taskStepOptions.pressureInterfaceForceRowsBuffer,
    pressureInterfaceForceSolver: taskStepOptions.pressureInterfaceForceSolver,
    residentProductMass: taskStepOptions.residentProductMass ?? taskStepOptions.nextParticleUploads?.residentProductMass ?? null,
    phaseCarrierFamily,
    requireLawsQuiescentSingleLanePhaseCarrierPlan:
      taskStepOptions.requireLawsQuiescentSingleLanePhaseCarrierPlan === true
  });
  const exactFourLanePhaseCarrierPlan =
    ctx.exactFourLanePhaseCarrierFamilyPlan(phaseCarrierFamily);
  const phaseCarrierTransferSidecarRequired =
    residentSequenceSidecarBlockers.includes(
      'phase-carrier-transfer-sidecar'
    );
  const thermalSidecarFusionAvailable = Boolean(
    taskStepOptions.fuseThermalSidecarResidentSequence !== false
    && taskStepOptions.thermalMaterialTable
    && taskStepOptions.mechanicsMaterialTable
    && (taskStepOptions.thermalStepRunner == null || taskStepOptions.thermalStepRunner === ctx.runSphThermalStepWebGpu)
    && (
      taskStepOptions.mechanicsRefreshRunner == null
      || taskStepOptions.mechanicsRefreshRunner === ctx.runMlsMpmMechanicsRefreshWithOptionalWebGpu
      )
    && (
      !phaseCarrierTransferSidecarRequired
      || (
        exactFourLanePhaseCarrierPlan
        && (
          taskStepOptions.phaseCarrierTransferRunner == null
          || taskStepOptions.phaseCarrierTransferRunner
            === ctx.runSphPhaseCarrierTransferWebGpu
        )
        && taskStepOptions.phaseCarrierTransferOptions
          ?.absolutePressureAuthority !== true
      )
    )
  );
  const opticsProducerFusionAvailable =
    ctx.dispersedMediumOpticsProducerFusionAvailable({
      sidecarBlockers: residentSequenceSidecarBlockers,
      exactFourLanePhaseCarrierPlan,
      sphParticleUpload: taskStepOptions.sphParticleUpload,
      dispersedMediumOpticalClosureTable:
        taskStepOptions.dispersedMediumOpticalClosureTable,
      dispersedMediumOpticsSeedRows:
        taskStepOptions.dispersedMediumOpticsSeedRows
    });
  const ambientBuoyancyExecution =
    ctx.resolvePhaseVolumeAmbientBuoyancyExecution({
      canonicalSpatialRequired:
        taskStepOptions.canonicalSpatialRequired === true,
      schroederSpatialEpochGeneration:
        taskStepOptions.schroederSpatialEpochGeneration ?? null,
      mechanicsMaterialTable: taskStepOptions.mechanicsMaterialTable,
      ambientPressurePa: taskStepOptions.ambientPressurePa,
      ambientReferenceDensityKgPerM3: taskStepOptions.ambientReferenceDensityKgPerM3,
      gravityMPerS2: taskStepOptions.gravityMPerS2,
      residentProductMass:
        taskStepOptions.residentProductMass
        ?? taskStepOptions.nextParticleUploads?.residentProductMass
        ?? null
    });
  const ambientBuoyancyRequested = ambientBuoyancyExecution.requested;
  const ambientBuoyancyRequired = ambientBuoyancyExecution.required;
  const residentSequenceLaneContract = ctx.createResidentSequenceLaneContract({
    laneId,
    stateKey,
    domainKey,
    stepCount,
    readbackMode,
    compactSummaryMode,
    queueFencePolicy,
    readFamilies,
    writeFamilies,
    retainedBufferRefs,
    activeGridDispatchPolicy,
    fusedResidentSequence: Boolean(taskStepOptions.fuseNoFullResidentMechanicsSequence),
    sidecarBlockers: residentSequenceSidecarBlockers,
    thermalSidecarFusionAvailable,
    dispersedMediumOpticsProducerFusionAvailable:
      opticsProducerFusionAvailable,
    surfaceStressRequired:
      taskStepOptions.mechanicsMaterialTable?.surfaceTensionEnabled === true,
    ambientBuoyancyRequested,
    ambientBuoyancyRequired,
    ambientBuoyancySkipReason: ambientBuoyancyExecution.skipReason,
    exactTerminalLineageRequired,
    exactTerminalLineageReady,
    implicitPressureRequired: Boolean(
      ctx.normalizeSphImplicitPressureOptions(
        taskStepOptions.mlsMpmParticleState?.implicitPressure
      )
    )
  });
  const hotLoopBudget = ctx.summarizeMlsMpmResidentHotLoopBudget({
    ...taskStepOptions,
    readbackMode,
    stepCount,
    compactSummaryMode,
    activeGridDispatchPolicy,
    gpuResidentLaneCopyBudget: residentStepOptions.gpuResidentLaneCopyBudget
  });
  const laneCopyBudget = hotLoopBudget.copyBudget;
  const lawGraphNode = ctx.createResidentLawGraphNodeTaskRef({
    graphId: lawGraphId,
    nodeId: lawGraphNodeId,
    solverId,
    readFamilies,
    writeFamilies
  });
  lawGraphNode.activeGridDispatchPolicy = activeGridDispatchPolicy;
  lawGraphNode.residentSequenceLaneContract = residentSequenceLaneContract;
  lawGraphNode.hotLoopBudget = hotLoopBudget;
  const gpuFence = ctx.createResidentGpuFenceRequirement({
    laneId,
    stateKey,
    queueFencePolicy,
    retainedBufferRefs,
    source: 'ulg-mls-mpm-resident-steps-compute-task'
  });
  const gpuResidentLane = ctx.createResidentGpuLaneTaskDescriptor({
    laneId,
    stateKey,
    domainKey,
    solverId,
    owner,
    localExecution,
    readFamilies,
    writeFamilies,
    retainedBufferRefs,
    queueFencePolicy,
    copyBudget: laneCopyBudget,
    activeGridDispatchPolicy,
    residentSequenceLaneContract
  });
  gpuResidentLane.hotLoopBudget = hotLoopBudget;
  const id = taskId || `ulg-mls-mpm-resident-steps:${ctx.finiteNumber(taskStepOptions.sphParticleState?.step ?? taskStepOptions.mlsMpmParticleState?.step, 0)}:${stepCount}`;
  return {
    schema: ctx.ULG_MLS_MPM_RESIDENT_STEPS_COMPUTE_TASK_SCHEMA,
    id,
    runtime: 'js',
    taskFamily,
    solverId,
    module: modulePath,
    exportName: 'runMlsMpmResidentStepsComputeTask',
    returnEnvelope,
    suppressCommitDelta,
    residency: 'gpu-lane',
    lawGraphNode,
    readFamilies: [...readFamilies],
    writeFamilies: [...writeFamilies],
    expectedOutputFamilies: [...writeFamilies],
    webgpu: {
      residency: 'gpu-lane',
      requiresQueueFence: false,
      requiresSameDeviceQueueOrdering: true,
      laneId,
      stateKey,
      domainKey,
      queueFencePolicy,
      retainedBufferRefs: [...retainedBufferRefs],
      copyBudget: { ...laneCopyBudget },
      hotLoopBudget,
      activeGridDispatchPolicy,
      residentSequenceLaneContract
    },
    gpuFence,
    gpuResidentLane,
    data: {
      ...taskStepOptions,
      stepCount,
      readbackMode,
      compactSummaryMode,
      activeGridDispatchPlanRefreshMode,
      activeGridDispatchPolicy,
      residentSequenceLaneContract,
      hotLoopBudget,
      gpuFenceRequirement: gpuFence,
      gpuResidentLane,
      lawGraphNode,
      computeTaskSchema: ctx.ULG_MLS_MPM_RESIDENT_STEPS_COMPUTE_TASK_SCHEMA,
      computeTaskId: id,
      emitCommitDelta,
      commitDeltaScope,
      commitDeltaStateKey: commitDeltaStateKey || stateKey,
      expectedOutputFamilies: [...writeFamilies]
    }
  };
}

function createMlsMpmResidentStepsSolverTaskBridgeMetadataRecord(ctx, baseTask, solverTask = null, {
  status = null,
  reason = null
} = {}) {
  const solverData = solverTask?.data && typeof solverTask.data === 'object' ? solverTask.data : {};
  return {
    schema: ctx.ULG_MLS_MPM_RESIDENT_STEPS_SOLVER_TASK_BRIDGE_SCHEMA,
    status: status || (solverTask ? 'solver-task-created' : 'direct-ulg-task'),
    created: Boolean(solverTask),
    reason: reason || null,
    solverTaskSchema: solverData.schema || null,
    solverId: solverTask?.solverId || baseTask?.solverId || null,
    taskFamily: solverTask?.taskFamily || baseTask?.taskFamily || null,
    runtime: solverTask?.runtime || baseTask?.runtime || null,
    module: solverTask?.module || baseTask?.module || null,
    exportName: solverTask?.exportName || baseTask?.exportName || null,
    affinityKey: solverTask?.affinityKey || null,
    warmDeltaScope: solverData.scope || solverData.solver?.warmDelta?.scope || null,
    placementHint: solverTask?.placementHint || null
  };
}

export function createMlsMpmResidentStepsSolverComputeTaskRecord(ctx, {
  computeManager = null,
  ...taskOptions
} = {}) {
  const baseTask = createMlsMpmResidentStepsComputeTaskRecord(ctx, taskOptions);
  const solverRegistry = computeManager?.solverRegistry;
  if (!solverRegistry || typeof solverRegistry.createTask !== 'function') {
    const bridge = createMlsMpmResidentStepsSolverTaskBridgeMetadataRecord(ctx, baseTask, null, {
      status: 'direct-ulg-task',
      reason: 'solver-registry-unavailable'
    });
    return {
      ...baseTask,
      peerComputeSolverTask: bridge,
      data: {
        ...baseTask.data,
        peerComputeSolverTask: bridge
      }
    };
  }

  let solverTask = null;
  try {
    const stateKey = baseTask.gpuResidentLane?.stateKey
      || baseTask.data?.commitDeltaStateKey
      || baseTask.webgpu?.stateKey
      || baseTask.id;
    solverTask = solverRegistry.createTask(baseTask.solverId, {
      id: baseTask.id,
      stateKey,
      scope: baseTask.data?.commitDeltaScope || 'ulg-sph-resident-pass-dag',
      input: {
        stateKey,
        laneId: baseTask.gpuResidentLane?.laneId || baseTask.webgpu?.laneId || null,
        domainKey: baseTask.gpuResidentLane?.domainKey || baseTask.webgpu?.domainKey || null,
        stepCount: baseTask.data?.stepCount ?? null,
        readbackMode: baseTask.data?.readbackMode || null,
        activeGridDispatchPolicy: baseTask.data?.activeGridDispatchPolicy || null,
        residentSequenceLaneContract: baseTask.data?.residentSequenceLaneContract || null,
        computeTaskSchema: baseTask.schema,
        lawGraphNodeId: baseTask.lawGraphNode?.nodeId || null
      },
      data: baseTask.data,
      webgpu: baseTask.webgpu
    });
  } catch (error) {
    const bridge = createMlsMpmResidentStepsSolverTaskBridgeMetadataRecord(ctx, baseTask, null, {
      status: 'direct-ulg-task',
      reason: error instanceof Error ? error.message : String(error)
    });
    return {
      ...baseTask,
      peerComputeSolverTask: bridge,
      data: {
        ...baseTask.data,
        peerComputeSolverTask: bridge
      }
    };
  }

  const bridge = createMlsMpmResidentStepsSolverTaskBridgeMetadataRecord(ctx, baseTask, solverTask);
  return {
    ...baseTask,
    ...solverTask,
    schema: baseTask.schema,
    id: baseTask.id,
    taskFamily: baseTask.taskFamily,
    solverId: baseTask.solverId,
    runtime: solverTask.runtime || baseTask.runtime,
    module: solverTask.module || baseTask.module,
    exportName: solverTask.exportName || baseTask.exportName,
    returnEnvelope: baseTask.returnEnvelope,
    suppressCommitDelta: baseTask.suppressCommitDelta,
    residency: baseTask.residency,
    lawGraphNode: baseTask.lawGraphNode,
    readFamilies: [...baseTask.readFamilies],
    writeFamilies: [...baseTask.writeFamilies],
    expectedOutputFamilies: [...baseTask.expectedOutputFamilies],
    webgpu: baseTask.webgpu,
    gpuFence: baseTask.gpuFence,
    gpuResidentLane: baseTask.gpuResidentLane,
    peerComputeSolverTask: bridge,
    data: {
      ...(solverTask.data || {}),
      ...baseTask.data,
      peerComputeSolverTask: bridge
    }
  };
}

export async function runMlsMpmResidentStepsComputeTaskRecord(ctx, data = {}) {
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuFenceRequirement = null,
    gpuResidentLane = null,
    lawGraphNode = null,
    computeTaskSchema = ctx.ULG_MLS_MPM_RESIDENT_STEPS_COMPUTE_TASK_SCHEMA,
    computeTaskId = null,
    peerComputeSolverTask = null,
    activeGridDispatchPolicy = null,
    residentSequenceLaneContract = null,
    emitCommitDelta = true,
    commitDeltaScope = 'ulg-sph-resident-pass-dag',
    commitDeltaStateKey = null,
    expectedOutputFamilies = [],
    ...residentStepOptions
  } = data || {};
  const resolvedFenceRequirement = gpuFenceRequirement || gpuResidentLane || {};
  const fenceDevice = residentStepOptions.device || residentStepOptions.deviceResult?.device || null;
  const execution = await ctx.runMlsMpmResidentStepsWithOptionalWebGpu({
    ...residentStepOptions,
    gpuResidentLaneManager: null
  });
  await ctx.awaitResidentComputeTaskQueueFence(
    execution,
    resolvedFenceRequirement,
    fenceDevice
  );
  const computeTaskQueueFence =
    execution?.finalStep?.computeTaskQueueFence
    || execution?.computeTaskQueueFence
    || null;
  const completedResidentProductMass =
    execution?.nextParticleUploads?.residentProductMass
    ?? execution?.nextResidentProductMass
    ?? execution?.finalStep?.residentProductMass
    ?? execution?.residentProductMass
    ?? null;
  const completedProductLiveBound =
    completedResidentProductMass?.productEventLiveRowCountUpperBound
    ?? completedResidentProductMass?.productEventRowCount
    ?? 0;
  const observedProductDevice =
    residentProductMassDevice(completedResidentProductMass)
    || fenceDevice
    || null;
  if (
    computeTaskQueueFence?.fenceSatisfied === true
    && computeTaskQueueFence?.completed === true
    && observedProductDevice
    && (!fenceDevice || observedProductDevice === fenceDevice)
    && completedResidentProductMass
    && completedProductLiveBound >= 32768
  ) {
    const productHistoryLiveBoundObservation =
      await observeResidentProductHistoryLiveRowBound(
        observedProductDevice,
        completedResidentProductMass
      );
    if (
      productHistoryLiveBoundObservation
      && execution
      && typeof execution === 'object'
      && !Object.isFrozen(execution)
    ) {
      execution.productHistoryLiveBoundObservation =
        productHistoryLiveBoundObservation;
      if (productHistoryLiveBoundObservation.cacheHit === false) {
        Object.assign(execution, mergeGpuReadbackTelemetry([
          {
            source: 'resident-execution-before-product-history-bound-observation',
            telemetry: execution
          },
          {
            source: 'product-history-live-row-bound-observation',
            telemetry: createGpuReadbackTelemetry({
              scope: 'mls-mpm-resident-product-history-live-row-bound',
              mapAsyncCount: 1,
              readbackBytes: productHistoryLiveBoundObservation.readbackByteLength || 4,
              hostQueueFenceCount: 0
            })
          }
        ], {
          scope: 'mls-mpm-resident-compute-task'
        }));
      }
    }
  }
  mergeResidentComputeTaskFenceTelemetry(
    execution,
    computeTaskQueueFence
  );
  const gpuFence = ctx.createMlsMpmResidentStepGpuFenceReport(
    execution?.finalStep || execution,
    resolvedFenceRequirement
  );
  const result = {
    ...execution,
    schema: execution?.schema || ULG_MLS_MPM_GPU_RESIDENT_STEPS_EXECUTION_SCHEMA,
    computeTaskResultSchema: ctx.ULG_MLS_MPM_RESIDENT_STEPS_COMPUTE_TASK_RESULT_SCHEMA,
    computeTaskSchema,
    lawGraphNode,
    peerComputeSolverTask,
    activeGridDispatchPolicy,
    residentSequenceLaneContract,
    gpuFence,
    gpuFenceReport: gpuFence,
    gpuResidentLaneRequirement: gpuResidentLane || null
  };
  result.schroederAdoptedParticleStorageDescriptor =
    ctx.createSchroederAdoptedParticleStorageDescriptorFromStep(execution?.finalStep || execution, {
      gpuFence,
      stateKey: gpuFence?.stateKey || gpuResidentLane?.stateKey || commitDeltaStateKey || null,
      source: 'ulg-mls-mpm-resident-steps-compute-task',
      taskId: computeTaskId
    });
  result.schroederParticleStorageContinuationAvailable =
    result.schroederAdoptedParticleStorageDescriptor?.ready === true;
  result.schroederParticleStorageRawGpuBufferTransferDetected =
    result.schroederAdoptedParticleStorageDescriptor?.rawGpuBufferTransferDetected === true;
  if (emitCommitDelta !== false) {
    result.commitDelta = ctx.createMlsMpmResidentStepsCommitDelta(result, {
      taskId: computeTaskId,
      scope: commitDeltaScope,
      stateKey: commitDeltaStateKey,
      lawGraphNode,
      outputFamilies: expectedOutputFamilies,
      gpuResidentLane,
      residentSequenceLaneContract
    });
  }
  return result;
}

export function submitMlsMpmResidentStepsComputeTaskRecord(ctx, { computeManager, ...taskOptions } = {}) {
  if (!computeManager || typeof computeManager.submitTask !== 'function') {
    throw new Error('submitMlsMpmResidentStepsComputeTask requires a ComputeManager-compatible submitTask() method');
  }
  return computeManager.submitTask(createMlsMpmResidentStepsSolverComputeTaskRecord(ctx, {
    computeManager,
    ...taskOptions
  }));
}

function createMlsMpmMechanicsP2gStageTaskEvidenceRecord(ctx, projection = {}, {
  computeTaskId = null,
  lawGraphNode = null,
  gpuFenceRequirement = null
} = {}) {
  const backend = projection?.backend || null;
  const acceptedBackend = ['cpu', 'cpu-reference', 'webgpu'].includes(String(backend || ''));
  const exactGasPressureMechanicsBoundaryRequired =
    projection?.gasPressureMechanicsBoundaryRequired === true;
  const pressureSuppressed = ctx.finiteNumber(projection?.internalPressureScale, 1) === 0;
  const productSuppressed = ctx.finiteNumber(projection?.residentProductMassInputProductEventCount, 0) === 0
    && !projection?.residentProductMass;
  const productEventRowCapacity = projection
    ?.residentProductMassInputProductEventRowCapacity;
  const productRowsAdvertised = Boolean(
    projection?.residentProductMass !== null
    && projection?.residentProductMass !== undefined
  ) || (
    Number.isSafeInteger(productEventRowCapacity)
    && productEventRowCapacity > 0
  );
  const exactProductSourceIsolationCertified = Boolean(
    exactGasPressureMechanicsBoundaryRequired
    && exactGasPressureMechanicsP2gProductSourceIsolationCertified(
      projection,
      {
        productRowsAdvertised,
        productEventRowCapacity
      }
    )
  );
  const pressureModeAccepted = exactGasPressureMechanicsBoundaryRequired
    ? projection?.externalGaugePressureEnabled !== true
    : pressureSuppressed;
  const productModeAccepted = exactGasPressureMechanicsBoundaryRequired
    ? exactProductSourceIsolationCertified
    : productSuppressed;
  const gridNodeStrideBytes = ctx.finiteNumber(
    projection?.gridNodeStrideBytes,
    ctx.finiteNumber(projection?.gridNodeStrideFloats, 0) * Float32Array.BYTES_PER_ELEMENT
  );
  const gridProjected = projection?.status === 'projected'
    && ctx.finiteNumber(projection?.gridNodeCount, 0) > 0
    && gridNodeStrideBytes > 0;
  const passed = Boolean(
    projection
      && acceptedBackend
      && pressureModeAccepted
      && productModeAccepted
      && gridProjected
  );
  return {
    schema: ctx.ULG_MLS_MPM_MECHANICS_P2G_STAGE_TASK_EVIDENCE_SCHEMA,
    passed,
    status: passed ? 'mechanics-p2g-stage-task-evidence-ready' : 'mechanics-p2g-stage-task-evidence-failed',
    reason: passed
      ? 'compute-manager-owned-p2g-stage-task-ready'
      : !acceptedBackend
        ? 'mechanics-p2g-stage-task-backend-invalid'
        : !pressureModeAccepted
          ? 'mechanics-p2g-stage-task-pressure-not-suppressed'
          : !productModeAccepted
            ? 'mechanics-p2g-stage-task-product-input-not-suppressed'
            : 'mechanics-p2g-stage-task-grid-output-missing',
    computeTaskId,
    lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-mls-mpm-mechanics-law',
    solverId: lawGraphNode?.solverId || 'ulg-mls-mpm-mechanics-p2g-stage',
    stageId: 'p2g',
    executionSource: 'runMlsMpmP2gGridProjectionWithOptionalWebGpu',
    backend,
    acceptedBackend,
    kernelScope: projection?.kernelScope || null,
    readbackMode: projection?.readbackMode || null,
    fullReadbackPerformed: projection?.fullReadbackPerformed === true,
    normalHotLoopReadbackFree: projection?.normalHotLoopReadbackFree === true,
    gridNodeCount: ctx.finiteNumber(projection?.gridNodeCount, 0),
    gridNodeStrideBytes,
    gridBufferRetained: Boolean(projection?.gridBuffer || projection?.gpuResult?.gridBuffer),
    pressureInterface: {
      suppressed: pressureSuppressed,
      internalPressureScale: ctx.finiteNumber(projection?.internalPressureScale, 1)
    },
    productInput: {
      suppressed: productSuppressed,
      exactProductSourceIsolationCertified,
      sourceIsolationMode: exactProductSourceIsolationCertified
        ? (productRowsAdvertised
            ? 'gpu-authenticated-gas-only-product-route'
            : 'particle-only-no-product-source')
        : null,
      exactGasOnlyRouteCertified:
        exactProductSourceIsolationCertified && productRowsAdvertised,
      productEventCount: ctx.finiteNumber(projection?.residentProductMassInputProductEventCount, 0),
      residentProductMassStatus: projection?.residentProductMassStatus || null
    },
    webgpuStatus: projection?.webgpuStatus ? { ...projection.webgpuStatus } : null,
    webgpuParityStatus: projection?.webgpuParity?.status || null,
    gpuFenceRequired: gpuFenceRequirement?.required === true,
    readFamilies: [
      ...(lawGraphNode?.readFamilies
        || ['sph-particle-state', 'mls-mpm-mechanics'])
    ],
    transientWriteFamilies: ['mls-mpm-grid'],
    authoritativeWriteFamilies: [],
    mustNotWriteFamilies: ['sph-thermo-phase', 'resident-product-mass', 'pressure-interface-force-rows'],
    promotionStatus: 'stage-task-evidence-only-not-authoritative',
    scientificValidation: false,
    fullPhysicsValidation: false
  };
}

function createMlsMpmMechanicsP2gStageGpuFenceReportRecord(ctx, projection = {}, requirement = {}) {
  const required = requirement?.required === true;
  const webgpuStatus = projection?.webgpuStatus?.status || null;
  const webgpuCompleted = projection?.backend !== 'webgpu'
    || projection?.fullReadbackPerformed === true
    || webgpuStatus === 'webgpu-executed'
    || webgpuStatus === 'webgpu-executed-no-full-readback';
  const fenceSatisfied = !required || webgpuCompleted;
  return {
    schema: ctx.PEERCOMPUTE_GPU_FENCE_REPORT_SCHEMA,
    required,
    fenceSatisfied,
    status: fenceSatisfied ? 'gpu-fence-satisfied' : 'gpu-fence-unsatisfied',
    reason: fenceSatisfied
      ? (required ? 'mechanics-p2g-stage-queue-completion-evidenced' : 'gpu-fence-not-required')
      : 'mechanics-p2g-stage-queue-completion-not-evidenced',
    laneId: requirement?.laneId || null,
    stateKey: requirement?.stateKey || null,
    source: 'ulg-mls-mpm-mechanics-p2g-stage-compute-task',
    backend: projection?.backend || null,
    webgpuStatus,
    readbackMode: projection?.readbackMode || null,
    fullReadbackPerformed: projection?.fullReadbackPerformed === true
  };
}

export function createMlsMpmMechanicsP2gStageComputeTaskRecord(ctx, {
  modulePath,
  taskId = null,
  taskFamily = 'ulg-mls-mpm-mechanics-p2g-stage',
  solverId = 'ulg-mls-mpm-mechanics-p2g-stage',
  owner = 'ulg-mls-mpm-mechanics-law',
  lawGraphId = 'peercompute.ulg.local-sph-law-closure-graph',
  lawGraphNodeId = 'ulg-mls-mpm-mechanics-law',
  laneId = 'ulg:mechanics-p2g-stage:active',
  stateKey = 'ulg:mechanics-p2g-stage-state',
  domainKey = null,
  localExecution = 'inline',
  queueFencePolicy = 'queue.onSubmittedWorkDone-before-admission',
  readFamilies = ['sph-particle-state', 'mls-mpm-mechanics'],
  writeFamilies = ['mls-mpm-grid'],
  retainedBufferRefs = ['mls-mpm-p2g-grid-buffer'],
  returnEnvelope = true,
  suppressCommitDelta = true,
  ...stageOptions
} = {}) {
  if (typeof modulePath !== 'string' || modulePath.trim() === '') {
    throw new Error('createMlsMpmMechanicsP2gStageComputeTask requires a modulePath for the ULG mechanics P2G stage task handler');
  }
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuResidentLaneId: _ignoredLaneId,
    gpuResidentLaneStateKey: _ignoredLaneStateKey,
    gpuResidentLaneDomainKey: _ignoredLaneDomainKey,
    residentProductMass,
    internalPressureScale,
    ...taskStageOptions
  } = stageOptions;
  const exactGasPressureMechanicsBoundaryRequired =
    taskStageOptions.gasPressureMechanicsBoundaryRequired === true;
  const resolvedReadFamilies = ctx.uniqueNonEmptyStrings([
    ...readFamilies,
    ...(exactGasPressureMechanicsBoundaryRequired
      ? ctx.EXACT_GAS_PRESSURE_MECHANICS_P2G_READ_FAMILIES
      : [])
  ]);
  const resolvedRetainedBufferRefs = exactGasPressureMechanicsBoundaryRequired
    ? retainedBufferRefs.filter(
        (ref) => ref !== 'mls-mpm-p2g-grid-buffer'
      )
    : [...retainedBufferRefs];
  const readbackMode = taskStageOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE;
  const laneCopyBudget = ctx.computeResidentLaneTaskCopyBudget({
    ...taskStageOptions,
    readbackMode,
    gpuResidentLaneCopyBudget: stageOptions.gpuResidentLaneCopyBudget
  });
  const requiresGpuLane = taskStageOptions.preferWebGpu === true
    || readbackMode === ctx.NO_FULL_READBACK_MODE
    || Boolean(taskStageOptions.sphParticleUpload || taskStageOptions.mlsMpmParticleUpload);
  const lawGraphNode = ctx.createResidentLawGraphNodeTaskRef({
    graphId: lawGraphId,
    nodeId: lawGraphNodeId,
    solverId,
    readFamilies: resolvedReadFamilies,
    writeFamilies,
    requiredClosures: ['mechanics-material-table'],
    validationGates: [
      'mechanics-child-p2g-stage-evidence',
      'mechanics-p2g-stage-task-evidence',
      'cpu-reference-oracle-parity',
      'gpu-fence-report'
    ],
    cachePolicy: 'hot-p2g-stage-gpu-lane-or-cpu-oracle'
  });
  const gpuFence = requiresGpuLane
    ? ctx.createResidentGpuFenceRequirement({
        laneId,
        stateKey,
        queueFencePolicy,
        retainedBufferRefs: resolvedRetainedBufferRefs,
        source: 'ulg-mls-mpm-mechanics-p2g-stage-compute-task',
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
        readFamilies: resolvedReadFamilies,
        writeFamilies,
        retainedBufferRefs: resolvedRetainedBufferRefs,
        queueFencePolicy,
        copyBudget: laneCopyBudget
      })
    : null;
  const id = taskId || `ulg-mls-mpm-mechanics-p2g-stage:${ctx.finiteNumber(taskStageOptions.sphParticleState?.step ?? taskStageOptions.mlsMpmParticleState?.step, 0)}`;
  return {
    schema: ctx.ULG_MLS_MPM_MECHANICS_P2G_STAGE_COMPUTE_TASK_SCHEMA,
    id,
    runtime: 'js',
    taskFamily,
    solverId,
    module: modulePath,
    exportName: 'runMlsMpmMechanicsP2gStageComputeTask',
    returnEnvelope,
    suppressCommitDelta,
    residency: requiresGpuLane ? 'gpu-lane' : 'cpu-oracle',
    lawGraphNode,
    readFamilies: [...resolvedReadFamilies],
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
        retainedBufferRefs: [...resolvedRetainedBufferRefs],
        copyBudget: { ...laneCopyBudget }
      },
      gpuFence,
      gpuResidentLane
    } : {}),
    data: {
      ...taskStageOptions,
      readbackMode,
      residentProductMass: exactGasPressureMechanicsBoundaryRequired
        ? residentProductMass
        : null,
      internalPressureScale: exactGasPressureMechanicsBoundaryRequired
        ? ctx.finiteNumber(internalPressureScale, 1)
        : 0,
      externalGaugePressurePa: exactGasPressureMechanicsBoundaryRequired
        ? 0
        : taskStageOptions.externalGaugePressurePa,
      externalGaugePressureEnabled: exactGasPressureMechanicsBoundaryRequired
        ? false
        : taskStageOptions.externalGaugePressureEnabled,
      mechanicsFieldMode: exactGasPressureMechanicsBoundaryRequired
        ? MLS_MPM_MECHANICS_FIELD_MODE_REQUIRED
        : taskStageOptions.mechanicsFieldMode,
      retainGridBuffer: exactGasPressureMechanicsBoundaryRequired
        ? false
        : (taskStageOptions.retainGridBuffer ?? true),
      gpuFenceRequirement: gpuFence,
      gpuResidentLane,
      lawGraphNode,
      computeTaskSchema: ctx.ULG_MLS_MPM_MECHANICS_P2G_STAGE_COMPUTE_TASK_SCHEMA,
      computeTaskId: id,
      expectedOutputFamilies: [...writeFamilies],
      mechanicsP2gStageTask: true
    }
  };
}

export async function runMlsMpmMechanicsP2gStageComputeTaskRecord(ctx, data = {}) {
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuFenceRequirement = null,
    gpuResidentLane = null,
    lawGraphNode = null,
    computeTaskSchema = ctx.ULG_MLS_MPM_MECHANICS_P2G_STAGE_COMPUTE_TASK_SCHEMA,
    computeTaskId = null,
    expectedOutputFamilies = [],
    mechanicsP2gStageTask = true,
    ...stageOptions
  } = data || {};
  const exactGasPressureMechanicsBoundaryRequired =
    stageOptions.gasPressureMechanicsBoundaryRequired === true;
  const rawProjection = await runMlsMpmP2gGridProjectionWithOptionalWebGpu({
    ...stageOptions,
    residentProductMass: exactGasPressureMechanicsBoundaryRequired
      ? stageOptions.residentProductMass
      : null,
    internalPressureScale: exactGasPressureMechanicsBoundaryRequired
      ? ctx.finiteNumber(stageOptions.internalPressureScale, 1)
      : 0,
    externalGaugePressurePa: exactGasPressureMechanicsBoundaryRequired
      ? 0
      : stageOptions.externalGaugePressurePa,
    externalGaugePressureEnabled: exactGasPressureMechanicsBoundaryRequired
      ? false
      : stageOptions.externalGaugePressureEnabled,
    mechanicsFieldMode: exactGasPressureMechanicsBoundaryRequired
      ? MLS_MPM_MECHANICS_FIELD_MODE_REQUIRED
      : stageOptions.mechanicsFieldMode,
    retainGridBuffer: exactGasPressureMechanicsBoundaryRequired
      ? false
      : (stageOptions.retainGridBuffer ?? true)
  });
  const projection = exactGasPressureMechanicsBoundaryRequired
    ? {
        ...rawProjection,
        gasPressureMechanicsBoundaryRequired: true,
        uniformGaugePressureSuppressedByExactGasPressureBoundary: true
      }
    : rawProjection;
  const fenceRequirement = gpuFenceRequirement || gpuResidentLane || { required: false };
  const gpuFence = createMlsMpmMechanicsP2gStageGpuFenceReportRecord(ctx, projection, fenceRequirement);
  const mechanicsP2gStageTaskEvidence = createMlsMpmMechanicsP2gStageTaskEvidenceRecord(ctx, projection, {
    computeTaskId,
    lawGraphNode,
    gpuFenceRequirement: fenceRequirement
  });
  return {
    ...projection,
    schema: projection?.schema || ULG_MLS_MPM_GPU_RESIDENT_STEP_EXECUTION_SCHEMA,
    computeTaskResultSchema: ctx.ULG_MLS_MPM_MECHANICS_P2G_STAGE_COMPUTE_TASK_RESULT_SCHEMA,
    computeTaskSchema,
    computeTaskId,
    lawGraphNode,
    gpuFence,
    gpuFenceReport: gpuFence,
    gpuResidentLaneRequirement: gpuResidentLane || null,
    expectedOutputFamilies: [...expectedOutputFamilies],
    mechanicsP2gStageTask: mechanicsP2gStageTask === true,
    mechanicsP2gStageTaskEvidence,
    mechanicsP2gStageTaskAuthority: {
      schema: 'peercompute.ulg.mechanics-p2g-stage-task-authority.v0',
      status: 'compute-manager-owned-non-mutating-p2g-stage-task',
      taskId: computeTaskId,
      lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-mls-mpm-mechanics-law',
      solverId: lawGraphNode?.solverId || 'ulg-mls-mpm-mechanics-p2g-stage',
      readFamilies: [...(lawGraphNode?.readFamilies || ['sph-particle-state', 'mls-mpm-mechanics'])],
      writeFamilies: [...(lawGraphNode?.writeFamilies || ['mls-mpm-grid'])],
      commitDeltaSuppressed: true,
      authoritativeStateMutation: false,
      gpuFenceRequired: gpuFenceRequirement?.required === true,
      gpuFenceSatisfied: gpuFence.fenceSatisfied === true
    }
  };
}

export function submitMlsMpmMechanicsP2gStageComputeTaskRecord(ctx, { computeManager, ...taskOptions } = {}) {
  if (!computeManager || typeof computeManager.submitTask !== 'function') {
    throw new Error('submitMlsMpmMechanicsP2gStageComputeTask requires a ComputeManager-compatible submitTask() method');
  }
  return computeManager.submitTask(createMlsMpmMechanicsP2gStageComputeTaskRecord(ctx, taskOptions));
}

function createMlsMpmMechanicsGridUpdateStageTaskEvidenceRecord(ctx, update = {}, {
  computeTaskId = null,
  lawGraphNode = null,
  gpuFenceRequirement = null
} = {}) {
  const backend = update?.backend || null;
  const acceptedBackend = ['cpu', 'cpu-reference', 'webgpu'].includes(String(backend || ''));
  const pressureSuppressed = ctx.finiteNumber(update?.pressureInterfaceForceRowCount, 0) === 0
    && ctx.finiteNumber(update?.pressureInterfaceAppliedImpulseMagnitudeNSeconds, 0) === 0
    && (!update?.pressureInterfaceForceSolverStatus || update.pressureInterfaceForceApplicationStatus === 'not-applied');
  const pressureApproved = update?.pressureInterfaceGridForceAdmissionApproved === true
    && update?.pressureInterfaceForceApplicationStatus === 'pressure-interface-grid-force-consumer-applied'
    && update?.pressureInterfaceForceConsumerStatus === 'grid-momentum-impulse-consumed'
    && update?.pressureInterfaceImpulseProofStatus === 'actual-grid-node-impulse'
    && ctx.finiteNumber(update?.pressureInterfaceForceRowCount, 0) > 0;
  const pressureSubmittedRetained =
    update?.readbackMode === ctx.NO_FULL_READBACK_MODE
    && update?.pressureInterfaceGridForceAdmissionApproved === true
    && update?.pressureInterfaceForceApplicationStatus
      === 'pressure-interface-grid-force-consumer-submitted-unverified'
    && update?.pressureInterfaceForceConsumerStatus
      === 'grid-momentum-impulse-submitted-unverified-no-full-readback'
    && update?.pressureInterfaceImpulseProofStatus
      === 'submitted-retained-pressure-force-row-buffer-to-gpu-grid-update-no-full-readback'
    && (
      update?.pressureInterfaceForceRowsBufferSubmitted === true
      || update?.gpuResult?.pressureInterfaceForceRowsBufferSubmitted === true
    )
    && ctx.finiteNumber(update?.pressureInterfaceForceRowCount, 0) > 0;
  const exactGasPressureBoundarySubmitted = Boolean(
    update?.gasPressureMechanicsBoundaryRequired === true
    && update?.readbackMode === ctx.NO_FULL_READBACK_MODE
    && update?.backend === 'webgpu'
    && update?.gasPressureBoundarySubmitted === true
    && update?.gasPressureBoundarySubmission?.submitted === true
    && update?.gasPressureBoundarySubmission
      ?.authorityRetiredQueueOrdered === true
    && update?.gasPressureBoundarySubmission
      ?.temporaryBuffersRetiredQueueOrdered === true
    && ctx.finiteNumber(
      update?.gasPressureBoundarySubmission?.hostQueueFenceCount,
      0
    ) === 0
    && ctx.finiteNumber(
      update?.gasPressureBoundarySubmission?.mapAsyncCount,
      0
    ) === 0
    && ctx.finiteNumber(
      update?.gasPressureBoundarySubmission?.hostLogicalCountReadCount,
      0
    ) === 0
  );
  const gridNodeStrideBytes = ctx.finiteNumber(
    update?.gridNodeStrideBytes,
    ctx.finiteNumber(update?.gridNodeStrideFloats, 0) * Float32Array.BYTES_PER_ELEMENT
  );
  const exactMechanicsFieldGridSubmitted = Boolean(
    exactGasPressureBoundarySubmitted
    && update?.status === 'submitted-unverified'
    && update?.mechanicsFieldMode === MLS_MPM_MECHANICS_FIELD_MODE_REQUIRED
    && update?.mechanicsFieldViewEnabled === true
    && update?.gridStateAuthority
      === 'schroeder-spatial-mechanics-field-view-v1'
    && update?.denseGridAuthoritative === false
    && update?.fieldStateUpdateSubmittedInPlace === true
    && ctx.finiteNumber(update?.gridNodeCount, 0) > 0
    && gridNodeStrideBytes > 0
  );
  const gridUpdated = (
    update?.status === 'updated'
    || exactMechanicsFieldGridSubmitted
  )
    && ctx.finiteNumber(update?.gridNodeCount, 0) > 0
    && gridNodeStrideBytes > 0;
  const passed = Boolean(
    update
      && acceptedBackend
      && (
        pressureSuppressed
        || pressureApproved
        || pressureSubmittedRetained
        || exactGasPressureBoundarySubmitted
      )
      && gridUpdated
  );
  return {
    schema: ctx.ULG_MLS_MPM_MECHANICS_GRID_UPDATE_STAGE_TASK_EVIDENCE_SCHEMA,
    passed,
    status: passed ? 'mechanics-grid-update-stage-task-evidence-ready' : 'mechanics-grid-update-stage-task-evidence-failed',
    reason: passed
      ? 'compute-manager-owned-grid-update-stage-task-ready'
      : !acceptedBackend
        ? 'mechanics-grid-update-stage-task-backend-invalid'
        : !(
            pressureSuppressed
            || pressureApproved
            || pressureSubmittedRetained
            || exactGasPressureBoundarySubmitted
          )
          ? 'mechanics-grid-update-stage-task-pressure-interface-not-admitted-or-suppressed'
          : 'mechanics-grid-update-stage-task-grid-output-missing',
    computeTaskId,
    lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-mls-mpm-mechanics-law',
    solverId: lawGraphNode?.solverId || 'ulg-mls-mpm-mechanics-grid-update-stage',
    stageId: 'gridUpdate',
    executionSource: 'runMlsMpmGridUpdateWithOptionalWebGpu',
    backend,
    acceptedBackend,
    kernelScope: update?.kernelScope || null,
    readbackMode: update?.readbackMode || null,
    fullReadbackPerformed: update?.fullReadbackPerformed === true,
    normalHotLoopReadbackFree: update?.normalHotLoopReadbackFree === true,
    gridNodeCount: ctx.finiteNumber(update?.gridNodeCount, 0),
    gridNodeStrideBytes,
    updatedGridBufferRetained: Boolean(update?.updatedGridBuffer || update?.gpuResult?.updatedGridBuffer),
    exactMechanicsFieldGridSubmitted,
    pressureInterface: {
      suppressed: pressureSuppressed,
      admittedAndApproved: pressureApproved,
      retainedBufferSubmittedAndApproved: pressureSubmittedRetained,
      exactGasPressureBoundarySubmitted,
      gridForceAdmissionStatus: update?.pressureInterfaceGridForceAdmissionStatus || null,
      gridForceAdmissionApproved: update?.pressureInterfaceGridForceAdmissionApproved === true,
      gridForceAdmissionSourceHotBufferKey: update?.pressureInterfaceGridForceAdmissionSourceHotBufferKey || null,
      forceRowCount: ctx.finiteNumber(update?.pressureInterfaceForceRowCount, 0),
      appliedImpulseMagnitudeNSeconds: ctx.finiteNumber(update?.pressureInterfaceAppliedImpulseMagnitudeNSeconds, 0),
      applicationStatus: update?.pressureInterfaceForceApplicationStatus || null
    },
    webgpuStatus: update?.webgpuStatus ? { ...update.webgpuStatus } : null,
    webgpuParityStatus: update?.webgpuParity?.status || null,
    queueCompletionStatus: update?.queueCompletionStatus || null,
    queueCompletionMethod: update?.queueCompletionMethod || null,
    gpuFenceRequired: gpuFenceRequirement?.required === true,
    readFamilies: [
      ...(lawGraphNode?.readFamilies || ['mls-mpm-grid'])
    ],
    transientReadFamilies: [
      ...(lawGraphNode?.readFamilies || ['mls-mpm-grid'])
    ],
    transientWriteFamilies: ['mls-mpm-grid'],
    authoritativeWriteFamilies: [],
    mustNotWriteFamilies: ['sph-particle-state', 'mls-mpm-mechanics', 'sph-thermo-phase', 'resident-product-mass', 'pressure-interface-force-rows'],
    promotionStatus: 'stage-task-evidence-only-not-authoritative',
    scientificValidation: false,
    fullPhysicsValidation: false
  };
}

function createMlsMpmMechanicsGridUpdateStageGpuFenceReportRecord(ctx, update = {}, requirement = {}) {
  const required = requirement?.required === true;
  const queueEvidenceStatus = update?.queueCompletionStatus || null;
  const exactBoundaryQueueOrdered = Boolean(
    update?.gasPressureMechanicsBoundaryRequired === true
    && update?.backend === 'webgpu'
    && update?.gasPressureBoundarySubmitted === true
    && update?.gasPressureBoundarySubmission?.submitted === true
    && update?.gasPressureBoundarySubmission
      ?.authorityRetiredQueueOrdered === true
    && update?.gasPressureBoundarySubmission
      ?.temporaryBuffersRetiredQueueOrdered === true
    && ctx.finiteNumber(
      update?.gasPressureBoundarySubmission?.hostQueueFenceCount,
      0
    ) === 0
  );
  const webgpuCompleted = update?.backend !== 'webgpu'
    || update?.fullReadbackPerformed === true
    || queueEvidenceStatus === 'readback-map-completed'
    || queueEvidenceStatus === 'queue-submitted-cleanup-deferred'
    || exactBoundaryQueueOrdered;
  const fenceSatisfied = !required || webgpuCompleted;
  return {
    schema: ctx.PEERCOMPUTE_GPU_FENCE_REPORT_SCHEMA,
    required,
    fenceSatisfied,
    status: fenceSatisfied ? 'gpu-fence-satisfied' : 'gpu-fence-unsatisfied',
    reason: fenceSatisfied
      ? (required ? 'mechanics-grid-update-stage-queue-completion-evidenced' : 'gpu-fence-not-required')
      : 'mechanics-grid-update-stage-queue-completion-not-evidenced',
    laneId: requirement?.laneId || null,
    stateKey: requirement?.stateKey || null,
    source: 'ulg-mls-mpm-mechanics-grid-update-stage-compute-task',
    backend: update?.backend || null,
    readbackMode: update?.readbackMode || null,
    fullReadbackPerformed: update?.fullReadbackPerformed === true,
    queueCompletionStatus: queueEvidenceStatus,
    queueCompletionMethod: update?.queueCompletionMethod || null,
    structuralQueueOrdering: exactBoundaryQueueOrdered
  };
}

export function createMlsMpmMechanicsGridUpdateStageComputeTaskRecord(ctx, {
  modulePath,
  taskId = null,
  taskFamily = 'ulg-mls-mpm-mechanics-grid-update-stage',
  solverId = 'ulg-mls-mpm-mechanics-grid-update-stage',
  owner = 'ulg-mls-mpm-mechanics-law',
  lawGraphId = 'peercompute.ulg.local-sph-law-closure-graph',
  lawGraphNodeId = 'ulg-mls-mpm-mechanics-law',
  laneId = 'ulg:mechanics-grid-update-stage:active',
  stateKey = 'ulg:mechanics-grid-update-stage-state',
  domainKey = null,
  localExecution = 'inline',
  queueFencePolicy = 'queue.onSubmittedWorkDone-before-admission',
  readFamilies = ['mls-mpm-grid'],
  writeFamilies = ['mls-mpm-grid'],
  retainedBufferRefs = ['mls-mpm-grid-update-buffer'],
  returnEnvelope = true,
  suppressCommitDelta = true,
  ...stageOptions
} = {}) {
  if (typeof modulePath !== 'string' || modulePath.trim() === '') {
    throw new Error('createMlsMpmMechanicsGridUpdateStageComputeTask requires a modulePath for the ULG mechanics grid-update stage task handler');
  }
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuResidentLaneId: _ignoredLaneId,
    gpuResidentLaneStateKey: _ignoredLaneStateKey,
    gpuResidentLaneDomainKey: _ignoredLaneDomainKey,
    ...taskStageOptions
  } = stageOptions;
  const exactGasPressureMechanicsBoundaryRequired =
    taskStageOptions.gasPressureMechanicsBoundaryRequired === true;
  const resolvedReadFamilies = ctx.uniqueNonEmptyStrings([
    ...readFamilies,
    ...(exactGasPressureMechanicsBoundaryRequired
      ? ctx.EXACT_GAS_PRESSURE_MECHANICS_GRID_READ_FAMILIES
      : [])
  ]);
  const resolvedRetainedBufferRefs = exactGasPressureMechanicsBoundaryRequired
    ? retainedBufferRefs.filter(
        (ref) => ref !== 'mls-mpm-grid-update-buffer'
      )
    : [...retainedBufferRefs];
  const readbackMode = taskStageOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE;
  const requiresGpuLane = taskStageOptions.preferWebGpu === true
    || readbackMode === ctx.NO_FULL_READBACK_MODE
    || Boolean(taskStageOptions.p2gGridBuffer);
  const lawGraphNode = ctx.createResidentLawGraphNodeTaskRef({
    graphId: lawGraphId,
    nodeId: lawGraphNodeId,
    solverId,
    readFamilies: resolvedReadFamilies,
    writeFamilies,
    requiredClosures: ['mechanics-material-table'],
    validationGates: [
      'mechanics-child-grid-update-stage-evidence',
      'mechanics-grid-update-stage-task-evidence',
      'cpu-reference-oracle-parity',
      'gpu-fence-report'
    ],
    cachePolicy: 'hot-grid-update-stage-gpu-lane-or-cpu-oracle'
  });
  const gpuFence = requiresGpuLane
    ? ctx.createResidentGpuFenceRequirement({
        laneId,
        stateKey,
        queueFencePolicy,
        retainedBufferRefs: resolvedRetainedBufferRefs,
        source: 'ulg-mls-mpm-mechanics-grid-update-stage-compute-task',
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
        readFamilies: resolvedReadFamilies,
        writeFamilies,
        retainedBufferRefs: resolvedRetainedBufferRefs,
        queueFencePolicy,
        copyBudget: {
          schema: 'peercompute.compute.gpu-resident-lane-copy-budget.v0',
          uploadBytes: 0,
          readbackBytes: 0,
          retainedBytes: exactGasPressureMechanicsBoundaryRequired
            ? 0
            : Math.max(
                0,
                ctx.finiteNumber(
                  taskStageOptions.p2gGridProjection?.gridNodeCount,
                  0
                )
              ) * Math.max(
                0,
                ctx.finiteNumber(
                  taskStageOptions.p2gGridProjection?.gridNodeStrideBytes,
                  0
                )
              ),
          compactSummaryBytes: 0,
          fullReadbackReason: readbackMode === ctx.NO_FULL_READBACK_MODE ? null : 'grid-update-stage-full-readback-mode'
        }
      })
    : null;
  const id = taskId || `ulg-mls-mpm-mechanics-grid-update-stage:${ctx.finiteNumber(taskStageOptions.p2gGridProjection?.sourceStep, 0)}`;
  return {
    schema: ctx.ULG_MLS_MPM_MECHANICS_GRID_UPDATE_STAGE_COMPUTE_TASK_SCHEMA,
    id,
    runtime: 'js',
    taskFamily,
    solverId,
    module: modulePath,
    exportName: 'runMlsMpmMechanicsGridUpdateStageComputeTask',
    returnEnvelope,
    suppressCommitDelta,
    residency: requiresGpuLane ? 'gpu-lane' : 'cpu-oracle',
    lawGraphNode,
    readFamilies: [...resolvedReadFamilies],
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
        retainedBufferRefs: [...resolvedRetainedBufferRefs],
        copyBudget: { ...gpuResidentLane.copyBudget }
      },
      gpuFence,
      gpuResidentLane
    } : {}),
    data: {
      ...taskStageOptions,
      readbackMode,
      retainUpdatedGridBuffer: taskStageOptions.retainUpdatedGridBuffer ?? true,
      gpuFenceRequirement: gpuFence,
      gpuResidentLane,
      lawGraphNode,
      computeTaskSchema: ctx.ULG_MLS_MPM_MECHANICS_GRID_UPDATE_STAGE_COMPUTE_TASK_SCHEMA,
      computeTaskId: id,
      expectedOutputFamilies: [...writeFamilies],
      mechanicsGridUpdateStageTask: true
    }
  };
}

export async function runMlsMpmMechanicsGridUpdateStageComputeTaskRecord(ctx, data = {}) {
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuFenceRequirement = null,
    gpuResidentLane = null,
    workerExactPressureGridHandoffRequired = false,
    lawGraphNode = null,
    computeTaskSchema = ctx.ULG_MLS_MPM_MECHANICS_GRID_UPDATE_STAGE_COMPUTE_TASK_SCHEMA,
    computeTaskId = null,
    expectedOutputFamilies = [],
    mechanicsGridUpdateStageTask = true,
    ...stageOptions
  } = data || {};
  const update = await ctx.runMlsMpmGridUpdateWithOptionalWebGpu({
    ...stageOptions,
    retainUpdatedGridBuffer: stageOptions.retainUpdatedGridBuffer ?? true
  });
  const exactGasPressureMechanicsBoundaryRequired =
    stageOptions.gasPressureMechanicsBoundaryRequired === true;
  if (
    workerExactPressureGridHandoffRequired === true
    && update?.backend !== 'webgpu'
  ) {
    const fallbackReason = update?.webgpuStatus?.reason
      || 'exact retained pressure force rows were not submitted by WebGPU';
    throw new Error(
      `Exact worker pressure-to-grid handoff cannot fall back to CPU: ${fallbackReason}`
    );
  }
  const updateWithBoundary = exactGasPressureMechanicsBoundaryRequired
    ? {
        ...update,
        gasPressureMechanicsBoundaryRequired: true
      }
    : update;
  const fenceRequirement = gpuFenceRequirement || gpuResidentLane || { required: false };
  const gpuFence = createMlsMpmMechanicsGridUpdateStageGpuFenceReportRecord(ctx, updateWithBoundary, fenceRequirement);
  const mechanicsGridUpdateStageTaskEvidence = createMlsMpmMechanicsGridUpdateStageTaskEvidenceRecord(ctx, updateWithBoundary, {
    computeTaskId,
    lawGraphNode,
    gpuFenceRequirement: fenceRequirement
  });
  return {
    ...updateWithBoundary,
    computeTaskResultSchema: ctx.ULG_MLS_MPM_MECHANICS_GRID_UPDATE_STAGE_COMPUTE_TASK_RESULT_SCHEMA,
    computeTaskSchema,
    computeTaskId,
    lawGraphNode,
    gpuFence,
    gpuFenceReport: gpuFence,
    gpuResidentLaneRequirement: gpuResidentLane || null,
    expectedOutputFamilies: [...expectedOutputFamilies],
    mechanicsGridUpdateStageTask: mechanicsGridUpdateStageTask === true,
    mechanicsGridUpdateStageTaskEvidence,
    mechanicsGridUpdateStageTaskAuthority: {
      schema: 'peercompute.ulg.mechanics-grid-update-stage-task-authority.v0',
      status: 'compute-manager-owned-non-mutating-grid-update-stage-task',
      taskId: computeTaskId,
      lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-mls-mpm-mechanics-law',
      solverId: lawGraphNode?.solverId || 'ulg-mls-mpm-mechanics-grid-update-stage',
      readFamilies: [...(lawGraphNode?.readFamilies || ['mls-mpm-grid'])],
      writeFamilies: [...(lawGraphNode?.writeFamilies || ['mls-mpm-grid'])],
      commitDeltaSuppressed: true,
      authoritativeStateMutation: false,
      gpuFenceRequired: gpuFenceRequirement?.required === true,
      gpuFenceSatisfied: gpuFence.fenceSatisfied === true
    }
  };
}

export function submitMlsMpmMechanicsGridUpdateStageComputeTaskRecord(ctx, { computeManager, ...taskOptions } = {}) {
  if (!computeManager || typeof computeManager.submitTask !== 'function') {
    throw new Error('submitMlsMpmMechanicsGridUpdateStageComputeTask requires a ComputeManager-compatible submitTask() method');
  }
  return computeManager.submitTask(createMlsMpmMechanicsGridUpdateStageComputeTaskRecord(ctx, taskOptions));
}

function createMlsMpmMechanicsG2pStageTaskEvidenceRecord(ctx, reconstruction = {}, {
  computeTaskId = null,
  lawGraphNode = null,
  gpuFenceRequirement = null
} = {}) {
  const backend = reconstruction?.backend || null;
  const acceptedBackend = ['cpu', 'cpu-reference', 'webgpu'].includes(String(backend || ''));
  const exactGasPressureMechanicsBoundaryRequired =
    reconstruction?.gasPressureMechanicsBoundaryRequired === true;
  const pressureSuppressed = ctx.finiteNumber(reconstruction?.internalPressureScale, 1) === 0;
  const stateOutputPresent = Boolean(
    (
      reconstruction?.state instanceof Float32Array
      && reconstruction.state.length > 0
    )
    || (
      reconstruction?.stateBuffer
      && ctx.finiteNumber(reconstruction?.stateBufferByteLength, 0) > 0
    )
  );
  const mechanicsOutputPresent = Boolean(
    (
      reconstruction?.mechanics instanceof Float32Array
      && reconstruction.mechanics.length > 0
    )
    || (
      reconstruction?.mechanicsBuffer
      && ctx.finiteNumber(reconstruction?.mechanicsBufferByteLength, 0) > 0
    )
  );
  const particlesReconstructed = reconstruction?.status === 'reconstructed'
    && ctx.finiteNumber(reconstruction?.particleCount, 0) > 0
    && stateOutputPresent
    && mechanicsOutputPresent;
  const passed = Boolean(
    reconstruction
      && acceptedBackend
      && (pressureSuppressed || exactGasPressureMechanicsBoundaryRequired)
      && particlesReconstructed
  );
  return {
    schema: ctx.ULG_MLS_MPM_MECHANICS_G2P_STAGE_TASK_EVIDENCE_SCHEMA,
    passed,
    status: passed ? 'mechanics-g2p-stage-task-evidence-ready' : 'mechanics-g2p-stage-task-evidence-failed',
    reason: passed
      ? 'compute-manager-owned-g2p-stage-task-ready'
      : !acceptedBackend
        ? 'mechanics-g2p-stage-task-backend-invalid'
        : !pressureSuppressed && !exactGasPressureMechanicsBoundaryRequired
          ? 'mechanics-g2p-stage-task-pressure-not-suppressed'
          : 'mechanics-g2p-stage-task-particle-output-missing',
    computeTaskId,
    lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-mls-mpm-mechanics-law',
    solverId: lawGraphNode?.solverId || 'ulg-mls-mpm-mechanics-g2p-stage',
    stageId: 'g2p',
    executionSource: 'runMlsMpmG2pWithOptionalWebGpu',
    backend,
    acceptedBackend,
    kernelScope: reconstruction?.kernelScope || null,
    readbackMode: reconstruction?.readbackMode || null,
    fullReadbackPerformed: reconstruction?.fullReadbackPerformed === true,
    normalHotLoopReadbackFree: reconstruction?.normalHotLoopReadbackFree === true,
    particleCount: ctx.finiteNumber(reconstruction?.particleCount, 0),
    gridNodeCount: ctx.finiteNumber(reconstruction?.gridNodeCount, 0),
    outputBuffersRetained: Boolean(reconstruction?.retainedOutputParticleBuffers || reconstruction?.stateBuffer || reconstruction?.mechanicsBuffer),
    stateOutputPresent,
    mechanicsOutputPresent,
    pressureInterface: {
      suppressed: pressureSuppressed,
      exactGasPressureMechanicsBoundaryRequired,
      internalPressureScale: ctx.finiteNumber(reconstruction?.internalPressureScale, 1)
    },
    webgpuStatus: reconstruction?.webgpuStatus ? { ...reconstruction.webgpuStatus } : null,
    webgpuParityStatus: reconstruction?.webgpuParity?.status || null,
    gpuFenceRequired: gpuFenceRequirement?.required === true,
    readFamilies: [
      ...(lawGraphNode?.readFamilies
        || ['sph-particle-state', 'mls-mpm-mechanics', 'mls-mpm-grid'])
    ],
    transientReadFamilies: ['mls-mpm-grid'],
    transientWriteFamilies: [],
    candidateWriteFamilies: ['sph-particle-state', 'mls-mpm-mechanics'],
    authoritativeWriteFamilies: [],
    mustNotWriteFamilies: ['sph-thermo-phase', 'resident-product-mass', 'pressure-interface-force-rows'],
    promotionStatus: 'stage-task-evidence-only-not-authoritative',
    scientificValidation: false,
    fullPhysicsValidation: false
  };
}

function createMlsMpmMechanicsG2pStageGpuFenceReportRecord(ctx, reconstruction = {}, requirement = {}) {
  const required = requirement?.required === true;
  const webgpuStatus = reconstruction?.webgpuStatus?.status || null;
  const webgpuCompleted = reconstruction?.backend !== 'webgpu'
    || reconstruction?.fullReadbackPerformed === true
    || webgpuStatus === 'webgpu-executed'
    || webgpuStatus === 'webgpu-executed-no-full-readback';
  const fenceSatisfied = !required || webgpuCompleted;
  return {
    schema: ctx.PEERCOMPUTE_GPU_FENCE_REPORT_SCHEMA,
    required,
    fenceSatisfied,
    status: fenceSatisfied ? 'gpu-fence-satisfied' : 'gpu-fence-unsatisfied',
    reason: fenceSatisfied
      ? (required ? 'mechanics-g2p-stage-queue-completion-evidenced' : 'gpu-fence-not-required')
      : 'mechanics-g2p-stage-queue-completion-not-evidenced',
    laneId: requirement?.laneId || null,
    stateKey: requirement?.stateKey || null,
    source: 'ulg-mls-mpm-mechanics-g2p-stage-compute-task',
    backend: reconstruction?.backend || null,
    webgpuStatus,
    readbackMode: reconstruction?.readbackMode || null,
    fullReadbackPerformed: reconstruction?.fullReadbackPerformed === true
  };
}

export function createMlsMpmMechanicsG2pStageComputeTaskRecord(ctx, {
  modulePath,
  taskId = null,
  taskFamily = 'ulg-mls-mpm-mechanics-g2p-stage',
  solverId = 'ulg-mls-mpm-mechanics-g2p-stage',
  owner = 'ulg-mls-mpm-mechanics-law',
  lawGraphId = 'peercompute.ulg.local-sph-law-closure-graph',
  lawGraphNodeId = 'ulg-mls-mpm-mechanics-law',
  laneId = 'ulg:mechanics-g2p-stage:active',
  stateKey = 'ulg:mechanics-g2p-stage-state',
  domainKey = null,
  localExecution = 'inline',
  queueFencePolicy = 'queue.onSubmittedWorkDone-before-admission',
  readFamilies = ['sph-particle-state', 'mls-mpm-mechanics', 'mls-mpm-grid'],
  writeFamilies = ['sph-particle-state', 'mls-mpm-mechanics'],
  retainedBufferRefs = ['sph-state-buffer', 'mls-mpm-mechanics-buffer'],
  returnEnvelope = true,
  suppressCommitDelta = true,
  ...stageOptions
} = {}) {
  if (typeof modulePath !== 'string' || modulePath.trim() === '') {
    throw new Error('createMlsMpmMechanicsG2pStageComputeTask requires a modulePath for the ULG mechanics G2P stage task handler');
  }
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuResidentLaneId: _ignoredLaneId,
    gpuResidentLaneStateKey: _ignoredLaneStateKey,
    gpuResidentLaneDomainKey: _ignoredLaneDomainKey,
    internalPressureScale,
    ...taskStageOptions
  } = stageOptions;
  const exactGasPressureMechanicsBoundaryRequired =
    taskStageOptions.gasPressureMechanicsBoundaryRequired === true;
  const resolvedReadFamilies = ctx.uniqueNonEmptyStrings([
    ...readFamilies,
    ...(exactGasPressureMechanicsBoundaryRequired
      ? ctx.EXACT_GAS_PRESSURE_MECHANICS_G2P_READ_FAMILIES
      : [])
  ]);
  const readbackMode = taskStageOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE;
  const requiresGpuLane = taskStageOptions.preferWebGpu === true
    || readbackMode === ctx.NO_FULL_READBACK_MODE
    || Boolean(taskStageOptions.sphParticleUpload || taskStageOptions.mlsMpmParticleUpload || taskStageOptions.updatedGridBuffer);
  const lawGraphNode = ctx.createResidentLawGraphNodeTaskRef({
    graphId: lawGraphId,
    nodeId: lawGraphNodeId,
    solverId,
    readFamilies: resolvedReadFamilies,
    writeFamilies,
    requiredClosures: ['mechanics-material-table'],
    validationGates: [
      'mechanics-child-g2p-stage-evidence',
      'mechanics-g2p-stage-task-evidence',
      'cpu-reference-oracle-parity',
      'gpu-fence-report'
    ],
    cachePolicy: 'hot-g2p-stage-gpu-lane-or-cpu-oracle'
  });
  const gpuFence = requiresGpuLane
    ? ctx.createResidentGpuFenceRequirement({
        laneId,
        stateKey,
        queueFencePolicy,
        retainedBufferRefs,
        source: 'ulg-mls-mpm-mechanics-g2p-stage-compute-task',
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
        readFamilies: resolvedReadFamilies,
        writeFamilies,
        retainedBufferRefs,
        queueFencePolicy,
        copyBudget: ctx.computeResidentLaneTaskCopyBudget({
          ...taskStageOptions,
          readbackMode,
          gpuResidentLaneCopyBudget: stageOptions.gpuResidentLaneCopyBudget
        })
      })
    : null;
  const id = taskId || `ulg-mls-mpm-mechanics-g2p-stage:${ctx.finiteNumber(taskStageOptions.sphParticleState?.step ?? taskStageOptions.mlsMpmParticleState?.step, 0)}`;
  return {
    schema: ctx.ULG_MLS_MPM_MECHANICS_G2P_STAGE_COMPUTE_TASK_SCHEMA,
    id,
    runtime: 'js',
    taskFamily,
    solverId,
    module: modulePath,
    exportName: 'runMlsMpmMechanicsG2pStageComputeTask',
    returnEnvelope,
    suppressCommitDelta,
    residency: requiresGpuLane ? 'gpu-lane' : 'cpu-oracle',
    lawGraphNode,
    readFamilies: [...resolvedReadFamilies],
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
        retainedBufferRefs: [...retainedBufferRefs],
        copyBudget: { ...gpuResidentLane.copyBudget }
      },
      gpuFence,
      gpuResidentLane
    } : {}),
    data: {
      ...taskStageOptions,
      readbackMode,
      internalPressureScale: exactGasPressureMechanicsBoundaryRequired
        ? ctx.finiteNumber(internalPressureScale, 1)
        : 0,
      retainOutputParticleBuffers: taskStageOptions.retainOutputParticleBuffers ?? true,
      gpuFenceRequirement: gpuFence,
      gpuResidentLane,
      lawGraphNode,
      computeTaskSchema: ctx.ULG_MLS_MPM_MECHANICS_G2P_STAGE_COMPUTE_TASK_SCHEMA,
      computeTaskId: id,
      expectedOutputFamilies: [...writeFamilies],
      mechanicsG2pStageTask: true
    }
  };
}

export async function runMlsMpmMechanicsG2pStageComputeTaskRecord(ctx, data = {}) {
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuFenceRequirement = null,
    gpuResidentLane = null,
    lawGraphNode = null,
    computeTaskSchema = ctx.ULG_MLS_MPM_MECHANICS_G2P_STAGE_COMPUTE_TASK_SCHEMA,
    computeTaskId = null,
    expectedOutputFamilies = [],
    mechanicsG2pStageTask = true,
    sameDeviceRetainedBufferImport = null,
    ...stageOptions
  } = data || {};
  const exactGasPressureMechanicsBoundaryRequired =
    stageOptions.gasPressureMechanicsBoundaryRequired === true;
  const rawReconstruction = await ctx.runMlsMpmG2pWithOptionalWebGpu({
    ...stageOptions,
    internalPressureScale: exactGasPressureMechanicsBoundaryRequired
      ? ctx.finiteNumber(stageOptions.internalPressureScale, 1)
      : 0,
    retainOutputParticleBuffers: stageOptions.retainOutputParticleBuffers ?? true
  });
  const reconstruction = exactGasPressureMechanicsBoundaryRequired
    ? {
        ...rawReconstruction,
        gasPressureMechanicsBoundaryRequired: true
      }
    : rawReconstruction;
  const fenceRequirement = gpuFenceRequirement || gpuResidentLane || { required: false };
  const gpuFence = createMlsMpmMechanicsG2pStageGpuFenceReportRecord(ctx, reconstruction, fenceRequirement);
  const mechanicsG2pStageTaskEvidence = createMlsMpmMechanicsG2pStageTaskEvidenceRecord(ctx, reconstruction, {
    computeTaskId,
    lawGraphNode,
    gpuFenceRequirement: fenceRequirement
  });
  return {
    ...reconstruction,
    computeTaskResultSchema: ctx.ULG_MLS_MPM_MECHANICS_G2P_STAGE_COMPUTE_TASK_RESULT_SCHEMA,
    computeTaskSchema,
    computeTaskId,
    lawGraphNode,
    gpuFence,
    gpuFenceReport: gpuFence,
    gpuResidentLaneRequirement: gpuResidentLane || null,
    ...(sameDeviceRetainedBufferImport ? {
      sameDeviceRetainedBufferImport: { ...sameDeviceRetainedBufferImport }
    } : {}),
    expectedOutputFamilies: [...expectedOutputFamilies],
    mechanicsG2pStageTask: mechanicsG2pStageTask === true,
    mechanicsG2pStageTaskEvidence,
    mechanicsG2pStageTaskAuthority: {
      schema: 'peercompute.ulg.mechanics-g2p-stage-task-authority.v0',
      status: 'compute-manager-owned-non-mutating-g2p-stage-task',
      taskId: computeTaskId,
      lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-mls-mpm-mechanics-law',
      solverId: lawGraphNode?.solverId || 'ulg-mls-mpm-mechanics-g2p-stage',
      readFamilies: [...(lawGraphNode?.readFamilies || ['sph-particle-state', 'mls-mpm-mechanics', 'mls-mpm-grid'])],
      writeFamilies: [...(lawGraphNode?.writeFamilies || ['sph-particle-state', 'mls-mpm-mechanics'])],
      commitDeltaSuppressed: true,
      authoritativeStateMutation: false,
      gpuFenceRequired: gpuFenceRequirement?.required === true,
      gpuFenceSatisfied: gpuFence.fenceSatisfied === true
    }
  };
}

export function submitMlsMpmMechanicsG2pStageComputeTaskRecord(ctx, { computeManager, ...taskOptions } = {}) {
  if (!computeManager || typeof computeManager.submitTask !== 'function') {
    throw new Error('submitMlsMpmMechanicsG2pStageComputeTask requires a ComputeManager-compatible submitTask() method');
  }
  return computeManager.submitTask(createMlsMpmMechanicsG2pStageComputeTaskRecord(ctx, taskOptions));
}

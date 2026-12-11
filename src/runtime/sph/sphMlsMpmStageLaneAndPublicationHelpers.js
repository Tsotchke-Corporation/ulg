// Extracted pure leaf module from src/runtime/sph/sphMlsMpmGpuStep.js.

function createSphThermalPhaseStageTaskEvidenceRecord(ctx, thermalExecution = {}, {
  computeTaskId = null,
  lawGraphNode = null,
  gpuFenceRequirement = null
} = {}) {
  const result = thermalExecution?.result || thermalExecution || {};
  const backend = thermalExecution?.backend || result?.backend || null;
  const stateOutputPresent = Boolean(result?.stateBuffer || result?.state instanceof Float32Array || result?.state?.length > 0);
  const thermoOutputPresent = Boolean(result?.thermoBuffer || result?.thermo instanceof Float32Array || result?.thermo?.length > 0);
  const acceptedBackend = backend === 'webgpu' || backend === 'cpu-reference';
  const passed = acceptedBackend && thermoOutputPresent;
  return {
    schema: ctx.ULG_SPH_THERMAL_PHASE_STAGE_TASK_EVIDENCE_SCHEMA,
    passed,
    status: passed ? 'thermal-phase-stage-task-evidence-pass' : 'thermal-phase-stage-task-evidence-fail',
    reason: passed
      ? 'thermal-phase-stage-task-produced-thermo-output'
      : (!acceptedBackend ? 'thermal-phase-stage-task-backend-invalid' : 'thermal-phase-stage-task-thermo-output-missing'),
    computeTaskId,
    lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-thermal-phase-law',
    solverId: lawGraphNode?.solverId || 'ulg-sph-thermal-phase-stage',
    stageId: 'thermalPhase',
    executionSource: 'runSphThermalStepWithOptionalWebGpu',
    backend,
    acceptedBackend,
    executionStatus: thermalExecution?.status || result?.status || null,
    readbackMode: result?.readbackMode || thermalExecution?.readbackMode || null,
    fullReadbackPerformed: result?.fullReadbackPerformed === true,
    normalHotLoopReadbackFree: result?.normalHotLoopReadbackFree === true,
    particleCount: ctx.finiteNumber(result?.particleCount, 0),
    outputBuffersRetained: Boolean(result?.retainedOutputParticleBuffers || result?.stateBuffer || result?.thermoBuffer),
    stateOutputPresent,
    thermoOutputPresent,
    webgpuStatus: thermalExecution?.webgpuStatus ? { ...thermalExecution.webgpuStatus } : null,
    webgpuParityStatus: thermalExecution?.webgpuParity?.status || null,
    gpuFenceRequired: gpuFenceRequirement?.required === true,
    readFamilies: ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics'],
    candidateWriteFamilies: ['sph-thermo-phase'],
    authoritativeWriteFamilies: [],
    mustNotWriteFamilies: ['mls-mpm-mechanics', 'resident-product-mass', 'pressure-interface-force-rows'],
    promotionStatus: 'thermal-phase-stage-task-evidence-only-not-authoritative',
    scientificValidation: false,
    materialValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

function createSphThermalPhaseStageGpuFenceReportRecord(ctx, thermalExecution = {}, requirement = {}) {
  const result = thermalExecution?.result || thermalExecution || {};
  const required = requirement?.required === true;
  const webgpuCompleted = (thermalExecution?.backend || result?.backend) !== 'webgpu'
    || result?.fullReadbackPerformed === true
    || thermalExecution?.webgpuStatus?.status === 'webgpu-executed';
  const fenceSatisfied = !required || webgpuCompleted;
  return {
    schema: ctx.PEERCOMPUTE_GPU_FENCE_REPORT_SCHEMA,
    required,
    fenceSatisfied,
    status: fenceSatisfied ? 'gpu-fence-satisfied' : 'gpu-fence-unsatisfied',
    reason: fenceSatisfied
      ? (required ? 'thermal-phase-stage-queue-completion-evidenced' : 'gpu-fence-not-required')
      : 'thermal-phase-stage-queue-completion-not-evidenced',
    laneId: requirement?.laneId || null,
    stateKey: requirement?.stateKey || null,
    source: 'ulg-sph-thermal-phase-stage-compute-task',
    backend: thermalExecution?.backend || result?.backend || null,
    readbackMode: result?.readbackMode || thermalExecution?.readbackMode || null,
    fullReadbackPerformed: result?.fullReadbackPerformed === true
  };
}

export function createSphThermalPhaseStageComputeTaskRecord(ctx, {
  modulePath,
  taskId = null,
  taskFamily = 'ulg-sph-thermal-phase-stage',
  solverId = 'ulg-sph-thermal-phase-stage',
  owner = 'ulg-thermal-phase-law',
  lawGraphId = 'peercompute.ulg.local-sph-law-closure-graph',
  lawGraphNodeId = 'ulg-thermal-phase-law',
  laneId = 'ulg:thermal-phase-stage:active',
  stateKey = 'ulg:thermal-phase-stage-state',
  domainKey = null,
  localExecution = 'inline',
  queueFencePolicy = 'queue.onSubmittedWorkDone-before-admission',
  readFamilies = ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics'],
  writeFamilies = ['sph-thermo-phase'],
  retainedBufferRefs = ['sph-state-buffer', 'sph-thermo-buffer'],
  returnEnvelope = true,
  suppressCommitDelta = true,
  ...stageOptions
} = {}) {
  if (typeof modulePath !== 'string' || modulePath.trim() === '') {
    throw new Error('createSphThermalPhaseStageComputeTask requires a modulePath for the ULG thermal/phase stage task handler');
  }
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuResidentLaneId: _ignoredLaneId,
    gpuResidentLaneStateKey: _ignoredLaneStateKey,
    gpuResidentLaneDomainKey: _ignoredLaneDomainKey,
    ...taskStageOptions
  } = stageOptions;
  const readbackMode = taskStageOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE;
  const requiresGpuLane = taskStageOptions.preferWebGpu === true
    || readbackMode === ctx.NO_FULL_READBACK_MODE
    || Boolean(taskStageOptions.sphParticleUpload || taskStageOptions.sourceStateBuffer || taskStageOptions.sourceThermoBuffer);
  const lawGraphNode = ctx.createResidentLawGraphNodeTaskRef({
    graphId: lawGraphId,
    nodeId: lawGraphNodeId,
    solverId,
    readFamilies,
    writeFamilies,
    requiredClosures: ['thermal-material-table', 'thermal-phase-response-table'],
    validationGates: [
      'phase-boundary-oracle',
      'energy-ledger',
      'wall-heat-boundary-contract',
      'gpu-fence-report'
    ],
    cachePolicy: 'hot-thermal-phase-stage-gpu-lane-or-cpu-oracle'
  });
  const gpuFence = requiresGpuLane
    ? ctx.createResidentGpuFenceRequirement({
        laneId,
        stateKey,
        queueFencePolicy,
        retainedBufferRefs,
        source: 'ulg-sph-thermal-phase-stage-compute-task',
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
        retainedBufferRefs,
        queueFencePolicy,
        copyBudget: ctx.computeResidentLaneTaskCopyBudget({
          ...taskStageOptions,
          readbackMode,
          gpuResidentLaneCopyBudget: stageOptions.gpuResidentLaneCopyBudget
        })
      })
    : null;
  const id = taskId || `ulg-sph-thermal-phase-stage:${ctx.finiteNumber(taskStageOptions.sphParticleState?.step, 0)}`;
  return {
    schema: ctx.ULG_SPH_THERMAL_PHASE_STAGE_COMPUTE_TASK_SCHEMA,
    id,
    runtime: 'js',
    taskFamily,
    solverId,
    module: modulePath,
    exportName: 'runSphThermalPhaseStageComputeTask',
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
        retainedBufferRefs: [...retainedBufferRefs],
        copyBudget: { ...gpuResidentLane.copyBudget }
      },
      gpuFence,
      gpuResidentLane
    } : {}),
    data: {
      ...taskStageOptions,
      readbackMode,
      retainOutputParticleBuffers: taskStageOptions.retainOutputParticleBuffers ?? true,
      gpuFenceRequirement: gpuFence,
      gpuResidentLane,
      lawGraphNode,
      computeTaskSchema: ctx.ULG_SPH_THERMAL_PHASE_STAGE_COMPUTE_TASK_SCHEMA,
      computeTaskId: id,
      expectedOutputFamilies: [...writeFamilies],
      thermalPhaseStageTask: true
    }
  };
}

export async function runSphThermalPhaseStageComputeTaskRecord(ctx, data = {}) {
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuFenceRequirement = null,
    gpuResidentLane = null,
    lawGraphNode = null,
    computeTaskSchema = ctx.ULG_SPH_THERMAL_PHASE_STAGE_COMPUTE_TASK_SCHEMA,
    computeTaskId = null,
    expectedOutputFamilies = [],
    thermalPhaseStageTask = true,
    thermalStepRunner = ctx.runSphThermalStepWithOptionalWebGpu,
    ...stageOptions
  } = data || {};
  const thermalExecution = await thermalStepRunner({
    ...stageOptions,
    retainOutputParticleBuffers: stageOptions.retainOutputParticleBuffers ?? true
  });
  const thermalResult = thermalExecution?.result || thermalExecution || {};
  const fenceRequirement = gpuFenceRequirement || gpuResidentLane || { required: false };
  const gpuFence = createSphThermalPhaseStageGpuFenceReportRecord(ctx, thermalExecution, fenceRequirement);
  const thermalPhaseStageTaskEvidence = createSphThermalPhaseStageTaskEvidenceRecord(ctx, thermalExecution, {
    computeTaskId,
    lawGraphNode,
    gpuFenceRequirement: fenceRequirement
  });
  return {
    ...thermalResult,
    backend: thermalExecution?.backend || thermalResult?.backend || null,
    status: thermalExecution?.status || thermalResult?.status || null,
    thermalExecution,
    computeTaskResultSchema: ctx.ULG_SPH_THERMAL_PHASE_STAGE_COMPUTE_TASK_RESULT_SCHEMA,
    computeTaskSchema,
    computeTaskId,
    lawGraphNode,
    gpuFence,
    gpuFenceReport: gpuFence,
    gpuResidentLaneRequirement: gpuResidentLane || null,
    expectedOutputFamilies: [...expectedOutputFamilies],
    thermalPhaseStageTask: thermalPhaseStageTask === true,
    thermalPhaseStageTaskEvidence,
    thermalPhaseStageTaskAuthority: {
      schema: 'peercompute.ulg.thermal-phase-stage-task-authority.v0',
      status: 'compute-manager-owned-non-mutating-thermal-phase-stage-task',
      taskId: computeTaskId,
      lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-thermal-phase-law',
      solverId: lawGraphNode?.solverId || 'ulg-sph-thermal-phase-stage',
      readFamilies: [...(lawGraphNode?.readFamilies || ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics'])],
      writeFamilies: [...(lawGraphNode?.writeFamilies || ['sph-thermo-phase'])],
      commitDeltaSuppressed: true,
      authoritativeStateMutation: false,
      gpuFenceRequired: gpuFenceRequirement?.required === true,
      gpuFenceSatisfied: gpuFence.fenceSatisfied === true
    }
  };
}

export function submitSphThermalPhaseStageComputeTaskRecord(ctx, { computeManager, ...taskOptions } = {}) {
  if (!computeManager || typeof computeManager.submitTask !== 'function') {
    throw new Error('submitSphThermalPhaseStageComputeTask requires a ComputeManager-compatible submitTask() method');
  }
  return computeManager.submitTask(createSphThermalPhaseStageComputeTaskRecord(ctx, taskOptions));
}

function createSphReactionProductStageTaskEvidenceRecord(ctx, reactionExecution = {}, {
  computeTaskId = null,
  lawGraphNode = null,
  gpuFenceRequirement = null
} = {}) {
  const result = reactionExecution?.result || reactionExecution || {};
  const backend = reactionExecution?.backend || result?.backend || null;
  const stateOutputPresent = Boolean(result?.stateBuffer || result?.state instanceof Float32Array || result?.state?.length > 0);
  const thermoOutputPresent = Boolean(result?.thermoBuffer || result?.thermo instanceof Float32Array || result?.thermo?.length > 0);
  const mechanicsOutputPresent = Boolean(result?.mechanicsBuffer || result?.mechanics instanceof Float32Array || result?.mechanics?.length > 0);
  const residentProductMassPresent = Boolean(
    result?.residentProductMass
      || result?.residentProductMassBufferRetained
      || result?.reactionSummary?.productEventBufferRetained
      || result?.reactionSummary?.productInventory?.schema
  );
  const acceptedBackend = backend === 'webgpu' || backend === 'cpu-reference';
  const passed = acceptedBackend && stateOutputPresent && thermoOutputPresent && mechanicsOutputPresent;
  return {
    schema: ctx.ULG_SPH_REACTION_PRODUCT_STAGE_TASK_EVIDENCE_SCHEMA,
    passed,
    status: passed ? 'reaction-product-stage-task-evidence-pass' : 'reaction-product-stage-task-evidence-fail',
    reason: passed
      ? 'reaction-product-stage-produced-particle-output'
      : (!acceptedBackend
        ? 'reaction-product-stage-task-backend-invalid'
        : 'reaction-product-stage-output-missing'),
    computeTaskId,
    lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-reaction-product-gas-law',
    solverId: lawGraphNode?.solverId || 'ulg-sph-reaction-product-stage',
    stageId: ctx.REACTION_PRODUCT_STAGE_ID,
    executionSource: 'runSphReactionStepWithOptionalWebGpu',
    backend,
    acceptedBackend,
    executionStatus: reactionExecution?.status || result?.status || null,
    readbackMode: result?.readbackMode || reactionExecution?.readbackMode || null,
    fullReadbackPerformed: result?.fullReadbackPerformed === true,
    normalHotLoopReadbackFree: result?.normalHotLoopReadbackFree === true,
    particleCount: ctx.finiteNumber(result?.particleCount, 0),
    reactionCount: ctx.finiteNumber(result?.reactionCount, 0),
    productTermCount: ctx.finiteNumber(result?.productTermCount, 0),
    gasProductCount: ctx.finiteNumber(result?.gasProductCount, 0),
    outputBuffersRetained: Boolean(result?.retainedOutputParticleBuffers || result?.stateBuffer || result?.thermoBuffer || result?.mechanicsBuffer),
    stateOutputPresent,
    thermoOutputPresent,
    mechanicsOutputPresent,
    residentProductMassPresent,
    residentProductMassStatus: result?.residentProductMassStatus || result?.residentProductMass?.status || null,
    residentProductMassBufferRetained: result?.residentProductMassBufferRetained === true
      || result?.residentProductMass?.productEventBufferRetained === true,
    webgpuStatus: reactionExecution?.webgpuStatus ? { ...reactionExecution.webgpuStatus } : null,
    webgpuParityStatus: reactionExecution?.webgpuParity?.status || null,
    gpuFenceRequired: gpuFenceRequirement?.required === true,
    readFamilies: ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'reaction-closure-table'],
    candidateWriteFamilies: ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'resident-product-mass'],
    authoritativeWriteFamilies: [],
    mustNotWriteFamilies: ['pressure-interface-force-rows'],
    promotionStatus: 'reaction-product-stage-task-evidence-only-not-authoritative',
    scientificValidation: false,
    materialValidation: false,
    chemistryValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

function createSphReactionProductStageGpuFenceReportRecord(ctx, reactionExecution = {}, requirement = {}) {
  const result = reactionExecution?.result || reactionExecution || {};
  const required = requirement?.required === true;
  const status = reactionExecution?.webgpuStatus?.status || null;
  const webgpuCompleted = (reactionExecution?.backend || result?.backend) !== 'webgpu'
    || result?.fullReadbackPerformed === true
    || status === 'webgpu-executed'
    || status === 'webgpu-executed-no-full-readback';
  const fenceSatisfied = !required || webgpuCompleted;
  return {
    schema: ctx.PEERCOMPUTE_GPU_FENCE_REPORT_SCHEMA,
    required,
    fenceSatisfied,
    status: fenceSatisfied ? 'gpu-fence-satisfied' : 'gpu-fence-unsatisfied',
    reason: fenceSatisfied
      ? (required ? 'reaction-product-stage-queue-completion-evidenced' : 'gpu-fence-not-required')
      : 'reaction-product-stage-queue-completion-not-evidenced',
    laneId: requirement?.laneId || null,
    stateKey: requirement?.stateKey || null,
    source: 'ulg-sph-reaction-product-stage-compute-task',
    backend: reactionExecution?.backend || result?.backend || null,
    readbackMode: result?.readbackMode || reactionExecution?.readbackMode || null,
    fullReadbackPerformed: result?.fullReadbackPerformed === true
  };
}

export function createSphReactionProductStageComputeTaskRecord(ctx, {
  modulePath,
  taskId = null,
  taskFamily = 'ulg-sph-reaction-product-stage',
  solverId = 'ulg-sph-reaction-product-stage',
  owner = 'ulg-reaction-product-gas-law',
  lawGraphId = 'peercompute.ulg.local-sph-law-closure-graph',
  lawGraphNodeId = 'ulg-reaction-product-gas-law',
  laneId = 'ulg:reaction-product-stage:active',
  stateKey = 'ulg:reaction-product-stage-state',
  domainKey = null,
  localExecution = 'inline',
  queueFencePolicy = 'queue.onSubmittedWorkDone-before-admission',
  readFamilies = ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'reaction-closure-table'],
  writeFamilies = ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'resident-product-mass'],
  retainedBufferRefs = ['sph-state-buffer', 'sph-thermo-buffer', 'mls-mpm-mechanics-buffer', 'resident-product-mass-buffer'],
  returnEnvelope = true,
  suppressCommitDelta = true,
  ...stageOptions
} = {}) {
  if (typeof modulePath !== 'string' || modulePath.trim() === '') {
    throw new Error('createSphReactionProductStageComputeTask requires a modulePath for the ULG reaction/product stage task handler');
  }
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuResidentLaneId: _ignoredLaneId,
    gpuResidentLaneStateKey: _ignoredLaneStateKey,
    gpuResidentLaneDomainKey: _ignoredLaneDomainKey,
    ...taskStageOptions
  } = stageOptions;
  const readbackMode = taskStageOptions.readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.NO_FULL_READBACK_MODE : ctx.FULL_READBACK_MODE;
  const requiresGpuLane = taskStageOptions.preferWebGpu === true
    || readbackMode === ctx.NO_FULL_READBACK_MODE
    || Boolean(taskStageOptions.sphParticleUpload || taskStageOptions.sourceStateBuffer || taskStageOptions.sourceThermoBuffer || taskStageOptions.sourceMechanicsBuffer);
  const lawGraphNode = ctx.createResidentLawGraphNodeTaskRef({
    graphId: lawGraphId,
    nodeId: lawGraphNodeId,
    solverId,
    readFamilies,
    writeFamilies,
    requiredClosures: ['reaction-table', 'thermal-material-table', 'thermal-phase-response-table', 'sedenion-reaction-scope'],
    validationGates: [
      'reaction-mass-ledger',
      'stoichiometry-ledger',
      'sedenion-scope-check',
      'gpu-fence-report'
    ],
    cachePolicy: 'hot-reaction-product-stage-gpu-lane-or-cpu-oracle'
  });
  const gpuFence = requiresGpuLane
    ? ctx.createResidentGpuFenceRequirement({
        laneId,
        stateKey,
        queueFencePolicy,
        retainedBufferRefs,
        source: 'ulg-sph-reaction-product-stage-compute-task',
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
        retainedBufferRefs,
        queueFencePolicy,
        copyBudget: ctx.computeResidentLaneTaskCopyBudget({
          ...taskStageOptions,
          readbackMode,
          gpuResidentLaneCopyBudget: stageOptions.gpuResidentLaneCopyBudget
        })
      })
    : null;
  const id = taskId || `ulg-sph-reaction-product-stage:${ctx.finiteNumber(taskStageOptions.sphParticleState?.step, 0)}`;
  return {
    schema: ctx.ULG_SPH_REACTION_PRODUCT_STAGE_COMPUTE_TASK_SCHEMA,
    id,
    runtime: 'js',
    taskFamily,
    solverId,
    module: modulePath,
    exportName: 'runSphReactionProductStageComputeTask',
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
        retainedBufferRefs: [...retainedBufferRefs],
        copyBudget: { ...gpuResidentLane.copyBudget }
      },
      gpuFence,
      gpuResidentLane
    } : {}),
    data: {
      ...taskStageOptions,
      readbackMode,
      retainOutputParticleBuffers: taskStageOptions.retainOutputParticleBuffers ?? true,
      ...(readbackMode === ctx.NO_FULL_READBACK_MODE ? {
        readCompactReactionSummary: taskStageOptions.readCompactReactionSummary ?? true,
        readReactionGasSpeciesSummary: taskStageOptions.readReactionGasSpeciesSummary ?? true,
        readReactionProductInventory: taskStageOptions.readReactionProductInventory ?? false,
        readReactionAtomResidual: taskStageOptions.readReactionAtomResidual ?? false
      } : {}),
      gpuFenceRequirement: gpuFence,
      gpuResidentLane,
      lawGraphNode,
      computeTaskSchema: ctx.ULG_SPH_REACTION_PRODUCT_STAGE_COMPUTE_TASK_SCHEMA,
      computeTaskId: id,
      expectedOutputFamilies: [...writeFamilies],
      reactionProductStageTask: true
    }
  };
}

export async function runSphReactionProductStageComputeTaskRecord(ctx, data = {}) {
  const {
    gpuResidentLaneManager: _ignoredLaneManager,
    gpuFenceRequirement = null,
    gpuResidentLane = null,
    lawGraphNode = null,
    computeTaskSchema = ctx.ULG_SPH_REACTION_PRODUCT_STAGE_COMPUTE_TASK_SCHEMA,
    computeTaskId = null,
    expectedOutputFamilies = [],
    reactionProductStageTask = true,
    reactionStepRunner = ctx.runSphReactionStepWithOptionalWebGpu,
    ...stageOptions
  } = data || {};
  const reactionExecution = await reactionStepRunner({
    ...stageOptions,
    retainOutputParticleBuffers: stageOptions.retainOutputParticleBuffers ?? true
  });
  const reactionResult = reactionExecution?.result || reactionExecution || {};
  const fenceRequirement = gpuFenceRequirement || gpuResidentLane || { required: false };
  const gpuFence = createSphReactionProductStageGpuFenceReportRecord(ctx, reactionExecution, fenceRequirement);
  const reactionProductStageTaskEvidence = createSphReactionProductStageTaskEvidenceRecord(ctx, reactionExecution, {
    computeTaskId,
    lawGraphNode,
    gpuFenceRequirement: fenceRequirement
  });
  return {
    ...reactionResult,
    backend: reactionExecution?.backend || reactionResult?.backend || null,
    status: reactionExecution?.status || reactionResult?.status || null,
    reactionExecution,
    computeTaskResultSchema: ctx.ULG_SPH_REACTION_PRODUCT_STAGE_COMPUTE_TASK_RESULT_SCHEMA,
    computeTaskSchema,
    computeTaskId,
    lawGraphNode,
    gpuFence,
    gpuFenceReport: gpuFence,
    gpuResidentLaneRequirement: gpuResidentLane || null,
    expectedOutputFamilies: [...expectedOutputFamilies],
    reactionProductStageTask: reactionProductStageTask === true,
    reactionProductStageTaskEvidence,
    reactionProductStageTaskAuthority: {
      schema: 'peercompute.ulg.reaction-product-stage-task-authority.v0',
      status: 'compute-manager-owned-non-mutating-reaction-product-stage-task',
      taskId: computeTaskId,
      lawGraphNodeId: lawGraphNode?.nodeId || 'ulg-reaction-product-gas-law',
      solverId: lawGraphNode?.solverId || 'ulg-sph-reaction-product-stage',
      readFamilies: [...(lawGraphNode?.readFamilies || ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'reaction-closure-table'])],
      writeFamilies: [...(lawGraphNode?.writeFamilies || ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'resident-product-mass'])],
      commitDeltaSuppressed: true,
      authoritativeStateMutation: false,
      gpuFenceRequired: gpuFenceRequirement?.required === true,
      gpuFenceSatisfied: gpuFence.fenceSatisfied === true
    }
  };
}

export function submitSphReactionProductStageComputeTaskRecord(ctx, { computeManager, ...taskOptions } = {}) {
  if (!computeManager || typeof computeManager.submitTask !== 'function') {
    throw new Error('submitSphReactionProductStageComputeTask requires a ComputeManager-compatible submitTask() method');
  }
  return computeManager.submitTask(createSphReactionProductStageComputeTaskRecord(ctx, taskOptions));
}

export function stripMechanicsStageTaskRuntimeFields({
  defaultRunner: _defaultRunner,
  stageId: _stageId,
  webGpuRunner: _webGpuRunner,
  onDeviceLost: _onDeviceLost,
  navigatorRef: _navigatorRef,
  device: _device,
  deviceResult: _deviceResult,
  ...stageOptions
} = {}) {
  return stageOptions;
}

export function createMlsMpmMechanicsStageLaneContractRecord(ctx, {
  laneId,
  stateKey,
  domainKey = null,
  queueFencePolicy = 'queue.onSubmittedWorkDone-before-admission',
  readFamilies = ['sph-particle-state', 'mls-mpm-mechanics'],
  writeFamilies = ['sph-particle-state', 'mls-mpm-mechanics'],
  retainedBufferRefs = ['mls-mpm-p2g-grid-buffer', 'mls-mpm-grid-update-buffer', 'sph-state-buffer', 'mls-mpm-mechanics-buffer'],
  includeSpatialGasLedgerProducerStage = false,
  includeGasCellEosProducerStage = false,
  includePressureInterfaceStage = false,
  includeGasPressureMechanicsBoundary = false,
  includeRetainedProductGasSource = false,
  includeParticleGasSource = false,
  includeSchroederSpatialEpoch = false,
  includeThermalPhaseStage = false,
  includeReactionProductStage = false
} = {}) {
  const contractReadFamilies = ctx.uniqueNonEmptyStrings([
    ...readFamilies,
    ...(includeSpatialGasLedgerProducerStage ? [
      ...(includeParticleGasSource
        ? ['sph-particle-state', 'sph-thermo-phase']
        : []),
      ...(includeRetainedProductGasSource
        ? ['resident-product-mass', 'reaction-closure-table']
        : [])
    ] : []),
    ...(includeGasCellEosProducerStage ? [
      'resident-spatial-gas-species-ledger',
      ...(includeRetainedProductGasSource ? ['resident-product-mass'] : [])
    ] : []),
    ...(includePressureInterfaceStage ? [
      'resident-gas-pressure',
      'sph-material-interface-field',
      ...(includeSchroederSpatialEpoch ? ['schroeder-spatial-epoch'] : [])
    ] : []),
    ...(includeGasPressureMechanicsBoundary ? [
      ...ctx.EXACT_GAS_PRESSURE_MECHANICS_P2G_READ_FAMILIES,
      ...(includeRetainedProductGasSource ? ['resident-product-mass'] : []),
      'resident-spatial-gas-species-ledger',
      ...ctx.EXACT_GAS_PRESSURE_MECHANICS_GRID_READ_FAMILIES,
      ...ctx.EXACT_GAS_PRESSURE_MECHANICS_G2P_READ_FAMILIES
    ] : []),
    ...(includeThermalPhaseStage || includeReactionProductStage ? ['sph-thermo-phase'] : []),
    ...(includeReactionProductStage ? ['reaction-closure-table'] : [])
  ]);
  const contractWriteFamilies = ctx.uniqueNonEmptyStrings([
    ...writeFamilies,
    ...(includeSpatialGasLedgerProducerStage ? ['resident-spatial-gas-species-ledger'] : []),
    ...(includeGasCellEosProducerStage ? ['resident-gas-pressure'] : []),
    ...(includePressureInterfaceStage ? ['pressure-interface-force-rows'] : []),
    ...(includeGasPressureMechanicsBoundary ? ['mls-mpm-grid'] : []),
    ...(includeThermalPhaseStage || includeReactionProductStage ? ['sph-thermo-phase'] : []),
    ...(includeReactionProductStage ? ['resident-product-mass'] : [])
  ]);
  const laneRetainedBufferRefs = ctx.uniqueNonEmptyStrings([
    ...(includeGasPressureMechanicsBoundary
      ? retainedBufferRefs.filter(
          (ref) => !ctx.EXACT_GAS_PRESSURE_MECHANICS_TRANSIENT_GRID_BUFFER_REFS
            .includes(ref)
        )
      : retainedBufferRefs),
    ...(includeSpatialGasLedgerProducerStage ? ['resident-spatial-gas-species-ledger-buffer'] : []),
    ...(includeGasCellEosProducerStage ? ['resident-gas-pressure-cells-buffer'] : []),
    ...(includePressureInterfaceStage ? ['pressure-interface-force-rows-buffer'] : []),
    ...(includeGasPressureMechanicsBoundary ? [
      ...(includeRetainedProductGasSource
        ? ['resident-product-mass-buffer']
        : []),
      'resident-spatial-gas-species-ledger-buffer',
      'resident-gas-pressure-cells-buffer'
    ] : []),
    ...(includeThermalPhaseStage || includeReactionProductStage ? ['sph-thermo-buffer'] : []),
    ...(includeReactionProductStage ? ['resident-product-mass-buffer'] : [])
  ]);
  const passDagStages = [
    {
      id: 'p2g',
      lawNodeId: 'ulg-mls-mpm-mechanics-p2g-stage',
      runtimeTarget: 'compute-manager-stage-task',
      reads: includeGasPressureMechanicsBoundary
        ? [
            ...ctx.EXACT_GAS_PRESSURE_MECHANICS_P2G_READ_FAMILIES,
            ...(includeRetainedProductGasSource
              ? ['resident-product-mass']
              : [])
          ]
        : ['sph-particle-state', 'mls-mpm-mechanics'],
      writes: ['mls-mpm-grid']
    },
    ...(includeSpatialGasLedgerProducerStage ? [{
      id: ctx.SPATIAL_GAS_LEDGER_PRODUCER_STAGE_ID,
      lawNodeId: 'ulg-resident-spatial-gas-ledger-law',
      runtimeTarget: 'compute-manager-stage-task',
      dependsOn: [],
      reads: [
        ...(includeParticleGasSource
          ? ['sph-particle-state', 'sph-thermo-phase']
          : []),
        ...(includeRetainedProductGasSource
          ? ['resident-product-mass', 'reaction-closure-table']
          : [])
      ],
      writes: ['resident-spatial-gas-species-ledger']
    }] : []),
    ...(includeGasCellEosProducerStage ? [{
      id: ctx.GAS_CELL_EOS_PRODUCER_STAGE_ID,
      lawNodeId: 'ulg-resident-gas-cell-eos-law',
      runtimeTarget: 'compute-manager-stage-task',
      dependsOn: includeSpatialGasLedgerProducerStage ? [ctx.SPATIAL_GAS_LEDGER_PRODUCER_STAGE_ID] : [],
      reads: [
        'resident-spatial-gas-species-ledger',
        ...(includeRetainedProductGasSource ? ['resident-product-mass'] : [])
      ],
      writes: ['resident-gas-pressure']
    }] : []),
    ...(includePressureInterfaceStage ? [{
      id: ctx.PRESSURE_INTERFACE_STAGE_ID,
      lawNodeId: 'ulg-pressure-interface-force-law',
      runtimeTarget: 'compute-manager-stage-task',
      dependsOn: includeGasCellEosProducerStage
        ? [ctx.GAS_CELL_EOS_PRODUCER_STAGE_ID]
        : includeSpatialGasLedgerProducerStage
          ? [ctx.SPATIAL_GAS_LEDGER_PRODUCER_STAGE_ID]
          : [],
      reads: [
        'resident-gas-pressure',
        'sph-material-interface-field',
        ...(includeSchroederSpatialEpoch ? ['schroeder-spatial-epoch'] : [])
      ],
      writes: ['pressure-interface-force-rows']
    }] : []),
    {
      id: 'gridUpdate',
      lawNodeId: 'ulg-mls-mpm-mechanics-grid-update-stage',
      runtimeTarget: 'compute-manager-stage-task',
      dependsOn: ctx.uniqueNonEmptyStrings([
        'p2g',
        ...(includePressureInterfaceStage ? [ctx.PRESSURE_INTERFACE_STAGE_ID] : []),
        ...(includeGasPressureMechanicsBoundary
          ? [ctx.GAS_CELL_EOS_PRODUCER_STAGE_ID]
          : [])
      ]),
      inputFrom: includePressureInterfaceStage
        ? ctx.PRESSURE_INTERFACE_STAGE_ID
        : includeGasPressureMechanicsBoundary
          ? ctx.GAS_CELL_EOS_PRODUCER_STAGE_ID
          : 'p2g',
      reads: includeGasPressureMechanicsBoundary
        ? [...ctx.EXACT_GAS_PRESSURE_MECHANICS_GRID_READ_FAMILIES]
        : ['mls-mpm-grid'],
      writes: ['mls-mpm-grid']
    },
    {
      id: 'g2p',
      lawNodeId: 'ulg-mls-mpm-mechanics-g2p-stage',
      runtimeTarget: 'compute-manager-stage-task',
      dependsOn: ['gridUpdate'],
      inputFrom: 'gridUpdate',
      reads: includeGasPressureMechanicsBoundary
        ? [...ctx.EXACT_GAS_PRESSURE_MECHANICS_G2P_READ_FAMILIES]
        : ['mls-mpm-grid', 'sph-particle-state', 'mls-mpm-mechanics'],
      writes: ['sph-particle-state', 'mls-mpm-mechanics']
    }
  ];
  if (includeThermalPhaseStage) {
    passDagStages.push({
      id: ctx.THERMAL_PHASE_STAGE_ID,
      lawNodeId: 'ulg-thermal-phase-law',
      runtimeTarget: 'compute-manager-stage-task',
      dependsOn: ['g2p'],
      inputFrom: 'g2p',
      reads: ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics'],
      writes: ['sph-thermo-phase']
    });
  }
  if (includeReactionProductStage) {
    passDagStages.push({
      id: ctx.REACTION_PRODUCT_STAGE_ID,
      lawNodeId: 'ulg-reaction-product-gas-law',
      runtimeTarget: 'compute-manager-stage-task',
      dependsOn: [includeThermalPhaseStage ? ctx.THERMAL_PHASE_STAGE_ID : 'g2p'],
      inputFrom: includeThermalPhaseStage ? ctx.THERMAL_PHASE_STAGE_ID : 'g2p',
      reads: ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'reaction-closure-table'],
      writes: ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'resident-product-mass']
    });
  }
  const gasEosPrefix = includeSpatialGasLedgerProducerStage
    ? 'spatial-gas-ledger-eos'
    : 'gas-eos';
  let sequenceMode = 'mechanics-stage-task-chain';
  if (includeGasPressureMechanicsBoundary) {
    sequenceMode =
      'mechanics-plus-exact-v4-gas-pressure-boundary-stage-task-chain';
  } else if (includeReactionProductStage) {
    sequenceMode = includeGasCellEosProducerStage
      ? `mechanics-plus-${gasEosPrefix}-pressure-thermal-reaction-product-stage-task-chain`
      : 'mechanics-plus-thermal-reaction-product-stage-task-chain';
  } else if (includeThermalPhaseStage) {
    sequenceMode = includeGasCellEosProducerStage
      ? `mechanics-plus-${gasEosPrefix}-pressure-thermal-phase-stage-task-chain`
      : 'mechanics-plus-thermal-phase-stage-task-chain';
  } else if (includePressureInterfaceStage) {
    sequenceMode = includeGasCellEosProducerStage
      ? `mechanics-plus-${gasEosPrefix}-pressure-interface-stage-task-chain`
      : 'mechanics-plus-pressure-interface-stage-task-chain';
  } else if (includeGasCellEosProducerStage) {
    sequenceMode = includeSpatialGasLedgerProducerStage
      ? 'mechanics-plus-spatial-gas-ledger-eos-stage-task-chain'
      : 'mechanics-plus-gas-cell-eos-stage-task-chain';
  } else if (includeSpatialGasLedgerProducerStage) {
    sequenceMode = 'mechanics-plus-spatial-gas-ledger-stage-task-chain';
  }
  return {
    schema: ctx.ULG_MLS_MPM_MECHANICS_STAGE_LANE_CONTRACT_SCHEMA,
    authority: 'compute-manager-gpuhub-resident-lane-contract',
    status: 'mechanics-stage-plan-contract-ready',
    laneId,
    stateKey,
    domainKey,
    queueFencePolicy,
    readFamilies: contractReadFamilies,
    writeFamilies: contractWriteFamilies,
    laneMustRetainBuffers: laneRetainedBufferRefs,
    sequenceRequested: true,
    sequenceRunnable: true,
    sequenceMode,
    stageDependencyMode: 'explicit-stage-dependencies',
    parallelStageExecution: true,
    defaultEnabled: false,
    passDagStages,
    ownershipRules: [
      'single-authoritative-owner-after-each-stage',
      'stage-output-remains-non-authoritative-until-state-manager-admission',
      'scene-local-execution-must-not-become-a-parallel-scheduler'
    ],
    promotionStatus: 'mechanics-stage-plan-evidence-only'
  };
}

export function retainedBufferRefsForMechanicsStageResultRecord(ctx, stageId, result = {}) {
  const refs = [];
  if (stageId === 'p2g' && (result?.gridBuffer || result?.gpuResult?.gridBuffer || result?.gridBufferByteLength > 0)) {
    refs.push('mls-mpm-p2g-grid-buffer');
  }
  if (stageId === 'gridUpdate' && (result?.updatedGridBuffer || result?.gpuResult?.updatedGridBuffer || result?.updatedGridBufferByteLength > 0)) {
    refs.push('mls-mpm-grid-update-buffer');
  }
  if (stageId === ctx.PRESSURE_INTERFACE_STAGE_ID && (
    result?.pressureInterfaceForceRowsRetained
    || result?.forceRowValues instanceof Float32Array
    || result?.forceRowByteLength > 0
  )) {
    refs.push('pressure-interface-force-rows-buffer');
  }
  if (stageId === ctx.PRESSURE_INTERFACE_STAGE_ID && (
    result?.gasPressureCellRowsBufferRetained
    || result?.gasPressureCellsBuffer
    || result?.pressureInterfaceForceSolver?.gasPressureCellRowsBufferRetained
  )) {
    refs.push('resident-gas-pressure-cells-buffer');
  }
  if (stageId === ctx.PRESSURE_INTERFACE_STAGE_ID && (
    result?.interfaceSourceKeyBufferConsumed === true
    || result?.interfaceSourceKeyBufferObserved === true
    || result?.pressureInterfaceForceSolver?.interfaceSourceKeyBufferConsumed === true
    || result?.pressureInterfaceForceSolver?.interfaceSourceKeyBufferObserved === true
    || result?.materialInterfaceField?.interfaceSourceKeyBufferRetained === true
  )) {
    refs.push(ctx.PRESSURE_INTERFACE_SOURCE_KEY_BUFFER_REF);
  }
  if (stageId === ctx.SPATIAL_GAS_LEDGER_PRODUCER_STAGE_ID && (
    result?.spatialGasLedgerRowsBufferRetained
    || result?.spatialGasLedgerRowsBuffer
    || ctx.retainedGasCellEosProducerSourceReady(result)
  )) {
    refs.push('resident-spatial-gas-species-ledger-buffer');
  }
  if (stageId === ctx.GAS_CELL_EOS_PRODUCER_STAGE_ID && (
    result?.gasPressureCellRowsBufferRetained
    || result?.pressureInterfaceGasPressureCellRowsBufferRetained
    || result?.gasPressureCellsBuffer
    || ctx.retainedGasCellEosProducerSourceReady(result)
  )) {
    refs.push('resident-gas-pressure-cells-buffer');
  }
  if (stageId === 'g2p') {
    if (result?.stateBuffer || result?.gpuResult?.stateBuffer || result?.state instanceof Float32Array || result?.stateBufferByteLength > 0) {
      refs.push('sph-state-buffer');
    }
    if (result?.mechanicsBuffer || result?.gpuResult?.mechanicsBuffer || result?.mechanics instanceof Float32Array || result?.mechanicsBufferByteLength > 0) {
      refs.push('mls-mpm-mechanics-buffer');
    }
  }
  if (stageId === ctx.THERMAL_PHASE_STAGE_ID) {
    if (result?.stateBuffer || result?.gpuResult?.stateBuffer || result?.state instanceof Float32Array || result?.stateBufferByteLength > 0) {
      refs.push('sph-state-buffer');
    }
    if (result?.thermoBuffer || result?.gpuResult?.thermoBuffer || result?.thermo instanceof Float32Array || result?.thermoBufferByteLength > 0) {
      refs.push('sph-thermo-buffer');
    }
  }
  if (stageId === ctx.REACTION_PRODUCT_STAGE_ID) {
    if (result?.stateBuffer || result?.gpuResult?.stateBuffer || result?.state instanceof Float32Array || result?.stateBufferByteLength > 0) {
      refs.push('sph-state-buffer');
    }
    if (result?.thermoBuffer || result?.gpuResult?.thermoBuffer || result?.thermo instanceof Float32Array || result?.thermoBufferByteLength > 0) {
      refs.push('sph-thermo-buffer');
    }
    if (result?.mechanicsBuffer || result?.gpuResult?.mechanicsBuffer || result?.mechanics instanceof Float32Array || result?.mechanicsBufferByteLength > 0) {
      refs.push('mls-mpm-mechanics-buffer');
    }
    if (
      result?.residentProductMass?.productEventBufferRetained
      || result?.residentProductMassBufferRetained
      || result?.reactionSummary?.productEventBufferRetained
    ) {
      refs.push('resident-product-mass-buffer');
    }
  }
  return refs;
}

function isPressureInterfaceGasPressureRef(ref) {
  const text = String(ref || '').toLowerCase();
  const squashed = text.replace(/[^a-z0-9]/g, '');
  return text.includes('gas-pressure')
    || text.includes('gas-cells')
    || squashed.includes('gaspressure')
    || squashed.includes('gascells');
}

function isPressureInterfaceForceRowRef(ref) {
  const text = String(ref || '').toLowerCase();
  const squashed = text.replace(/[^a-z0-9]/g, '');
  return text.includes('pressure-interface-force-rows')
    || text.includes('force-rows')
    || squashed.includes('forcerows');
}

export function isPressureInterfaceSourceKeyRef(ref) {
  const text = String(ref || '').toLowerCase();
  const squashed = text.replace(/[^a-z0-9]/g, '');
  return text.includes('sph-interface-source-key')
    || text.includes('interface-source-key')
    || text.includes('source-key-buffer')
    || squashed.includes('interfacesourcekey')
    || squashed.includes('sourcekeybuffer');
}

function isWorkerRetainedRef(ref) {
  return String(ref || '').startsWith('ulg-worker:');
}

export function resolveMechanicsStageGpuHub(computeManager) {
  const laneManager = typeof computeManager?.getGpuResidentLaneManager === 'function'
    ? computeManager.getGpuResidentLaneManager()
    : computeManager?.gpuResidentLaneManager;
  return laneManager?.gpuHub || computeManager?.gpuHub || null;
}

export function resolveMechanicsStageWorkerRunner(workerRunner, stageId) {
  if (!workerRunner) return null;
  if (typeof workerRunner === 'function' || typeof workerRunner.runStage === 'function') return workerRunner;
  if (workerRunner && typeof workerRunner === 'object') {
    return workerRunner[stageId] || workerRunner.default || workerRunner['*'] || null;
  }
  return null;
}

export async function executeMechanicsStageWorkerRunner(workerRunner, args) {
  if (typeof workerRunner === 'function') return workerRunner(args);
  if (workerRunner && typeof workerRunner.runStage === 'function') return workerRunner.runStage(args);
  throw new Error(`Mechanics stage worker runner is not executable: ${args?.stage?.id || 'unknown-stage'}`);
}

export function summarizeMechanicsStageLaneResultRecord(ctx, stageId, result = {}) {
  const gpuResidentLaneRequirement = result?.gpuResidentLaneRequirement
    || result?.gpuResidentLane
    || result?.computeExecution?.gpuResidentLaneRequirement
    || null;
  const gpuResidentLaneExecution = result?.gpuResidentLaneExecution
    || result?.computeExecution?.gpuResidentLaneExecution
    || null;
  const gpuFence = result?.gpuFence
    || result?.gpuFenceReport
    || result?.computeExecution?.gpuFence
    || gpuResidentLaneExecution?.gpuFence
    || null;
  const copyBudget = gpuResidentLaneRequirement?.copyBudget
    || result?.hotLoopBudget?.copyBudget
    || result?.webgpu?.copyBudget
    || null;
  return {
    stageId,
    executionStatus: result?.status || null,
    backend: result?.backend || null,
    residency: gpuResidentLaneRequirement ? 'gpu-lane' : 'cpu-oracle',
    laneId: gpuResidentLaneRequirement?.laneId || gpuResidentLaneExecution?.lease?.laneId || null,
    stateKey: gpuResidentLaneRequirement?.stateKey || gpuResidentLaneExecution?.lease?.stateKey || null,
    copyBudget: copyBudget ? { ...copyBudget } : null,
    copyBudgetUploadBytes: ctx.finiteNumber(copyBudget?.uploadBytes, 0),
    copyBudgetReadbackBytes: ctx.finiteNumber(copyBudget?.readbackBytes, 0),
    copyBudgetRetainedBytes: ctx.finiteNumber(copyBudget?.retainedBytes, 0),
    copyBudgetCompactSummaryBytes: ctx.finiteNumber(copyBudget?.compactSummaryBytes, 0),
    stateBufferByteLength: ctx.finiteNumber(
      result?.stateBufferByteLength
        ?? result?.nextParticleStateBufferByteLength
        ?? result?.state?.byteLength,
      0
    ),
    thermoBufferByteLength: ctx.finiteNumber(
      result?.thermoBufferByteLength
        ?? result?.nextParticleThermoBufferByteLength
        ?? result?.thermo?.byteLength,
      0
    ),
    mechanicsBufferByteLength: ctx.finiteNumber(
      result?.mechanicsBufferByteLength
        ?? result?.nextParticleMechanicsBufferByteLength
        ?? result?.mechanics?.byteLength,
      0
    ),
    gridBufferByteLength: ctx.finiteNumber(
      result?.gridBufferByteLength
        ?? result?.gridNodes?.byteLength,
      0
    ),
    updatedGridBufferByteLength: ctx.finiteNumber(
      result?.updatedGridBufferByteLength
        ?? result?.updatedGridNodes?.byteLength,
      0
    ),
    readbackMode: result?.readbackMode || null,
    fullReadbackPerformed: result?.fullReadbackPerformed === true,
    normalHotLoopReadbackFree: result?.normalHotLoopReadbackFree === true,
    fenceRequired: gpuFence?.required === true,
    fenceSatisfied: gpuFence?.fenceSatisfied === true,
    fenceStatus: gpuFence?.status || null,
    workerResidentStageSchema: result?.workerResidentStage?.schema || null,
    workerResidentStageStatus: result?.workerResidentStage?.status || null,
    workerWebGpuRequested: result?.workerResidentStage?.workerWebGpuRequested === true,
    workerWebGpuStatus: result?.workerResidentStage?.workerWebGpuStatus || null,
    workerDeviceCached: result?.workerResidentStage?.workerDeviceCached === true,
    workerRetainedContinuationInputStatus: result?.workerResidentStage?.workerRetainedContinuationInputStatus || null,
    workerRetainedContinuationInput: result?.workerResidentStage?.workerRetainedContinuationInput || null,
    workerAdoptedStorageRematerializationStatus:
      result?.workerResidentStage?.workerAdoptedStorageRematerializationStatus || null,
    workerAdoptedStorageRematerializationApplied:
      result?.workerResidentStage?.workerAdoptedStorageRematerializationApplied === true,
    workerRetainedThermoInputStatus: result?.workerResidentStage?.workerRetainedThermoInputStatus || null,
    workerRetainedThermoInput: result?.workerResidentStage?.workerRetainedThermoInput || null,
    workerRetainedThermoOutputStatus: result?.workerResidentStage?.workerRetainedThermoOutputStatus || null,
    workerRetainedThermoOutput: result?.workerResidentStage?.workerRetainedThermoOutput || null,
    workerRetainedBufferRefs: ctx.uniqueNonEmptyStrings(result?.workerResidentStage?.workerRetainedBufferRefs || []),
    spatialGasLedgerProducerEvidencePassed: result?.spatialGasLedgerProducerStageTaskEvidence?.passed === true,
    spatialGasLedgerProducerAuthoritativeMutation: result?.spatialGasLedgerProducerStageTaskAuthority?.authoritativeStateMutation ?? null,
    spatialGasLedgerProducerStatus: stageId === ctx.SPATIAL_GAS_LEDGER_PRODUCER_STAGE_ID ? result?.status || null : null,
    spatialGasLedgerProducerReady: stageId === ctx.SPATIAL_GAS_LEDGER_PRODUCER_STAGE_ID
      ? ctx.spatialGasLedgerProducerResultReady(result)
      : false,
    spatialGasLedgerProducerCompactRowCount: ctx.finiteNumber(result?.compactSpatialGasRowCount, 0),
    spatialGasLedgerProducerCompactReadbackByteLength: ctx.finiteNumber(result?.compactSpatialGasReadbackByteLength, 0),
    spatialGasLedgerProducerFullProductEventReadbackPerformed: result?.fullProductEventReadbackPerformed === true,
    spatialGasLedgerProducerRetainedSourceSchema: result?.retainedSpatialGasLedgerSourceSchema
      || result?.retainedSpatialGasLedgerSource?.schema
      || null,
    spatialGasLedgerProducerRetainedSourceStatus: result?.retainedSpatialGasLedgerSourceStatus
      || result?.retainedSpatialGasLedgerSource?.status
      || null,
    spatialGasLedgerProducerRetainedSourceReady: result?.retainedSpatialGasLedgerSourceReady === true,
    spatialGasLedgerProducerCellCount: ctx.finiteNumber(
      result?.spatialGasSpeciesLedger?.cellCount ?? result?.spatialGasSpeciesLedgerCellCount,
      0
    ),
    spatialGasLedgerProducerRowsBufferRetained: result?.spatialGasLedgerRowsBufferRetained === true
      || Boolean(result?.spatialGasLedgerRowsBuffer),
    gasCellEosProducerEvidencePassed: result?.gasCellEosProducerStageTaskEvidence?.passed === true,
    gasCellEosProducerAuthoritativeMutation: result?.gasCellEosProducerStageTaskAuthority?.authoritativeStateMutation ?? null,
    gasCellEosProducerStatus: stageId === ctx.GAS_CELL_EOS_PRODUCER_STAGE_ID ? result?.status || null : null,
    gasCellEosProducerLocalPressureGradientReady: stageId === ctx.GAS_CELL_EOS_PRODUCER_STAGE_ID
      ? ctx.gasCellEosProducerResultReady(result)
      : false,
    gasCellEosProducerRetainedGasCellFieldSourceSchema: result?.retainedGasCellFieldSourceSchema
      || result?.retainedGasCellFieldSource?.schema
      || null,
    gasCellEosProducerRetainedGasCellFieldSourceStatus: result?.retainedGasCellFieldSourceStatus
      || result?.retainedGasCellFieldSource?.status
      || null,
    gasCellEosProducerRetainedGasCellFieldSourceReady: result?.retainedGasCellFieldSourceReady === true,
    gasCellEosProducerGasPressureCellRowCount: ctx.finiteNumber(
      result?.gasPressureCellRowCount ?? result?.pressureInterfaceGasPressureCellRowCount,
      0
    ),
    gasCellEosProducerGasPressureCellRowsBufferRetained: result?.gasPressureCellRowsBufferRetained === true
      || result?.pressureInterfaceGasPressureCellRowsBufferRetained === true
      || Boolean(result?.gasPressureCellsBuffer),
    pressureInterfaceEvidencePassed: result?.pressureInterfaceStageTaskEvidence?.passed === true,
    pressureInterfaceAuthoritativeMutation: result?.pressureInterfaceStageTaskAuthority?.authoritativeStateMutation ?? null,
    pressureInterfaceForceSolverStatus: result?.pressureInterfaceForceSolver?.status || result?.pressureInterfaceForceSolverStatus || null,
    pressureFieldMode: result?.pressureInterfaceForceSolver?.pressureFieldMode
      || result?.pressureFeedback?.pressureFieldMode
      || null,
    pressureFieldResolution: result?.pressureInterfaceForceSolver?.pressureFieldResolution
      || result?.pressureFeedback?.pressureFieldResolution
      || null,
    pressureGradientStatus: result?.pressureInterfaceForceSolver?.pressureGradientStatus
      || result?.pressureFeedback?.pressureGradientStatus
      || null,
    localPressureGradientReady: result?.pressureInterfaceForceSolver?.localPressureGradientReady === true
      || result?.pressureFeedback?.localPressureGradientReady === true,
    localPressureGradientStatus: result?.pressureInterfaceForceSolver?.localPressureGradientStatus
      || result?.pressureFeedback?.localPressureGradientStatus
      || null,
    localPressureGradientForceCouplingStatus: result?.pressureInterfaceForceSolver?.localPressureGradientForceCouplingStatus
      || result?.pressureFeedback?.localPressureGradientForceCouplingStatus
      || null,
    pressureInterfaceGasCellFieldAdmissionSchema: result?.pressureInterfaceGasCellFieldAdmissionSchema
      || result?.pressureInterfaceGasCellFieldAdmission?.schema
      || null,
    pressureInterfaceGasCellFieldAdmissionStatus: result?.pressureInterfaceGasCellFieldAdmissionStatus || null,
    pressureInterfaceGasCellFieldAdmissionApproved: result?.pressureInterfaceGasCellFieldAdmissionApproved === true,
    pressureInterfaceGasCellFieldConsumerStatus: result?.pressureInterfaceGasCellFieldConsumerStatus || null,
    pressureInterfaceGasCellFieldImportSchema: result?.pressureInterfaceGasCellFieldImportSchema
      || result?.pressureInterfaceGasCellFieldImport?.schema
      || null,
    pressureInterfaceGasCellFieldImportStatus: result?.pressureInterfaceGasCellFieldImportStatus
      || result?.pressureInterfaceGasCellFieldImport?.status
      || null,
    pressureInterfaceGasCellFieldImportReady: result?.pressureInterfaceGasCellFieldImportReady === true
      || result?.pressureInterfaceGasCellFieldImport?.importReady === true,
    pressureInterfaceGasCellFieldImportSourceHotBufferKey: result?.pressureInterfaceGasCellFieldImportSourceHotBufferKey
      || result?.pressureInterfaceGasCellFieldImport?.sourceHotBufferKey
      || null,
    pressureInterfaceGasCellFieldImportRetainedLocalPressureGradientReady:
      result?.pressureInterfaceGasCellFieldImportRetainedLocalPressureGradientReady === true,
    pressureInterfaceGasCellFieldImportRetainedGasPressureCellsBuffer:
      result?.pressureInterfaceGasCellFieldImportRetainedGasPressureCellsBuffer === true,
    pressureInterfaceGasPressureCellRowsBufferBorrowed: result?.gasPressureCellRowsBufferBorrowed === true
      || result?.pressureInterfaceForceSolver?.gasPressureCellRowsBufferBorrowed === true,
    pressureInterfaceGasPressureCellRowCount: ctx.finiteNumber(
      result?.pressureInterfaceGasPressureCellRowCount
        ?? result?.gasPressureCellRowCount
        ?? result?.pressureInterfaceForceSolver?.gasPressureCellRowCount,
      0
    ),
    pressureInterfaceGasPressureCellRowCapacity: ctx.finiteNumber(
      result?.pressureInterfaceGasPressureCellRowCapacity
        ?? result?.gasPressureCellRowCapacity
        ?? result?.pressureInterfaceForceSolver?.gasPressureCellRowCapacity,
      0
    ),
    pressureInterfaceGasPressureCellLogicalCountGpuAuthored:
      result?.pressureInterfaceGasPressureCellLogicalCountGpuAuthored === true
      || result?.gasPressureCellLogicalCountGpuAuthored === true
      || result?.pressureInterfaceForceSolver
        ?.gasPressureCellLogicalCountGpuAuthored === true,
    pressureInterfaceGasPressureAuthorityReady:
      result?.pressureInterfaceGasPressureAuthorityReady === true
      || result?.pressureInterfaceGasCellFieldImport
        ?.gpuPressureAuthorityReady === true,
    pressureInterfaceGasPressureCellRowStrideFloats: ctx.finiteNumber(
      result?.pressureInterfaceGasPressureCellRowStrideFloats
        ?? result?.gasPressureCellRowStrideFloats
        ?? result?.pressureInterfaceForceSolver?.gasPressureCellRowStrideFloats,
      0
    ),
    pressureInterfaceGasPressureCellRowByteLength: ctx.finiteNumber(
      result?.pressureInterfaceGasPressureCellRowByteLength
        ?? result?.gasPressureCellRowByteLength
        ?? result?.gasPressureCellRowsBufferByteLength
        ?? result?.pressureInterfaceForceSolver?.gasPressureCellRowByteLength,
      0
    ),
    pressureInterfaceGasPressureCellRowsBufferRetained: result?.pressureInterfaceGasPressureCellRowsBufferRetained === true
      || result?.gasPressureCellRowsBufferRetained === true
      || result?.pressureInterfaceGasCellFieldImportRetainedGasPressureCellsBuffer === true
      || result?.gasPressureCellRowsBufferBorrowed === true
      || result?.pressureInterfaceForceSolver?.gasPressureCellRowsBufferRetained === true
      || result?.pressureInterfaceForceSolver?.gasPressureCellRowsBufferBorrowed === true
      || Boolean(result?.gasPressureCellsBuffer),
    pressureInterfaceForceRowCount: ctx.finiteNumber(result?.forceRowCount ?? result?.pressureInterfaceForceSolver?.forceRowCount, 0),
    pressureInterfaceForceRowStrideFloats: ctx.finiteNumber(result?.forceRowStrideFloats ?? result?.pressureInterfaceForceSolver?.forceRowStrideFloats, ctx.SPH_PRESSURE_INTERFACE_FORCE_FLOATS),
    pressureInterfaceForceRowByteLength: ctx.finiteNumber(result?.forceRowByteLength ?? result?.pressureInterfaceForceSolver?.forceRowByteLength, 0),
    pressureInterfaceContactBinGridStatus: result?.interfaceContactKinematicsParticleBinGridStatus
      || result?.pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridStatus
      || null,
    pressureInterfaceContactBinGridEnabled: result?.interfaceContactKinematicsParticleBinGridEnabled === true
      || result?.pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridEnabled === true,
    pressureInterfaceContactBinGridCellCount: ctx.finiteNumber(
      result?.interfaceContactKinematicsParticleBinGridCellCount
        ?? result?.pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridCellCount,
      0
    ),
    pressureInterfaceContactBinGridBinCapacity: ctx.finiteNumber(
      result?.interfaceContactKinematicsParticleBinGridBinCapacity
        ?? result?.pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridBinCapacity,
      0
    ),
    pressureInterfaceContactBinGridAverageOccupancy: ctx.finiteNumber(
      result?.interfaceContactKinematicsParticleBinGridAverageOccupancy
        ?? result?.pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridAverageOccupancy,
      0
    ),
    pressureInterfaceContactBinGridEstimatedOverflowRisk: result?.interfaceContactKinematicsParticleBinGridEstimatedOverflowRisk === true
      || result?.pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridEstimatedOverflowRisk === true,
    pressureInterfaceContactBinGridIndexBufferByteLength: ctx.finiteNumber(
      result?.interfaceContactKinematicsParticleBinGridIndexBufferByteLength
        ?? result?.pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinGridIndexBufferByteLength,
      0
    ),
    pressureInterfaceContactBinOverflowStatus: result?.interfaceContactKinematicsParticleBinOverflowStatus
      || result?.pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinOverflowStatus
      || null,
    pressureInterfaceContactBinOverflowCount: result?.interfaceContactKinematicsParticleBinOverflowCount
      ?? result?.pressureInterfaceForceSolver?.interfaceContactKinematicsParticleBinOverflowCount
      ?? null,
    pressureInterfaceForceRowsBufferByteLength: ctx.finiteNumber(
      result?.forceRowsBufferByteLength
        ?? result?.pressureInterfaceForceRowsBufferByteLength
        ?? result?.forceRowByteLength,
      0
    ),
    pressureInterfaceForceRowsRetained: result?.pressureInterfaceForceRowsRetained === true || (result?.forceRowByteLength ?? 0) > 0,
    pressureInterfaceForceRowsBufferRetained: result?.pressureInterfaceForceRowsBufferRetained === true
      || Boolean(result?.forceRowsBuffer || result?.pressureInterfaceForceRowsBuffer)
      || result?.pressureInterfaceForceSolver?.forceRowsBufferRetained === true
      || result?.pressureInterfaceForceSolver?.pressureInterfaceForceRowsBufferRetained === true,
    pressureInterfaceSourceKeySchema: result?.interfaceSourceKeySchema
      || result?.pressureInterfaceForceSolver?.interfaceSourceKeySchema
      || result?.materialInterfaceField?.interfaceSourceKeySchema
      || null,
    pressureInterfaceSourceKeyStatus: result?.interfaceSourceKeyStatus
      || result?.pressureInterfaceForceSolver?.interfaceSourceKeyStatus
      || result?.materialInterfaceField?.interfaceSourceKeyStatus
      || null,
    pressureInterfaceSourceKeyConsumerStatus: result?.interfaceSourceKeyConsumerStatus
      || result?.pressureInterfaceForceSolver?.interfaceSourceKeyConsumerStatus
      || null,
    pressureInterfaceSourceKeyRowCount: ctx.finiteNumber(
      result?.interfaceSourceKeyRowCount
        ?? result?.pressureInterfaceForceSolver?.interfaceSourceKeyRowCount
        ?? result?.materialInterfaceField?.interfaceSourceKeyRowCount,
      0
    ),
    pressureInterfaceSourceKeyReadyCount: ctx.finiteNumber(
      result?.interfaceSourceKeyReadyCount
        ?? result?.pressureInterfaceForceSolver?.interfaceSourceKeyReadyCount
        ?? result?.materialInterfaceField?.interfaceSourceKeyReadyCount,
      0
    ),
    pressureInterfaceSourceKeyBufferObserved: result?.interfaceSourceKeyBufferObserved === true
      || result?.pressureInterfaceForceSolver?.interfaceSourceKeyBufferObserved === true,
    pressureInterfaceSourceKeyBufferConsumed: result?.interfaceSourceKeyBufferConsumed === true
      || result?.pressureInterfaceForceSolver?.interfaceSourceKeyBufferConsumed === true,
    pressureInterfaceSourceKeyBufferRetained: result?.materialInterfaceField?.interfaceSourceKeyBufferRetained === true
      || result?.interfaceSourceKeyBufferObserved === true
      || result?.pressureInterfaceForceSolver?.interfaceSourceKeyBufferObserved === true,
    pressureInterfaceSourceKeySurfaceIndexFallbackEnabled:
      result?.interfaceSourceKeySurfaceIndexFallbackEnabled
      ?? result?.pressureInterfaceForceSolver?.interfaceSourceKeySurfaceIndexFallbackEnabled
      ?? result?.materialInterfaceField?.interfaceSourceKeySurfaceIndexFallbackEnabled
      ?? null,
    pressureInterfaceGridForceAdmissionStatus: result?.pressureInterfaceGridForceAdmissionStatus || null,
    pressureInterfaceGridForceAdmissionApproved: result?.pressureInterfaceGridForceAdmissionApproved ?? false,
    pressureInterfaceGridForceAdmissionSourceHotBufferKey: result?.pressureInterfaceGridForceAdmissionSourceHotBufferKey || null,
    pressureInterfaceForceApplicationStatus: result?.pressureInterfaceForceApplicationStatus || null,
    pressureInterfaceForceConsumerStatus: result?.pressureInterfaceForceConsumerStatus || null,
    thermalPhaseEvidencePassed: result?.thermalPhaseStageTaskEvidence?.passed === true,
    thermalPhaseAuthoritativeMutation: result?.thermalPhaseStageTaskAuthority?.authoritativeStateMutation ?? null,
    reactionProductEvidencePassed: result?.reactionProductStageTaskEvidence?.passed === true,
    reactionProductAuthoritativeMutation: result?.reactionProductStageTaskAuthority?.authoritativeStateMutation ?? null,
    reactionProductOutputMutatesParticles: ctx.reactionOutputMutatesParticles(result),
    reactionProductResidentProductMassStatus: result?.residentProductMassStatus || result?.residentProductMass?.status || null,
    reactionProductResidentProductMassBufferRetained: result?.residentProductMassBufferRetained === true
      || result?.residentProductMass?.productEventBufferRetained === true
  };
}

function retainedRefsFromStageExecutionRecord(ctx, stageExecution = null, allowedStageIds = null) {
  const allowed = Array.isArray(allowedStageIds) ? new Set(allowedStageIds) : null;
  return ctx.uniqueNonEmptyStrings(
    (stageExecution?.stageResults || [])
      .filter((entry) => !allowed || allowed.has(entry?.stageId))
      .flatMap((entry) => entry?.retainedBufferRefs || [])
  );
}

function workerRetainedRefsFromStageExecutionRecord(ctx, stageExecution = null, allowedStageIds = null) {
  return retainedRefsFromStageExecutionRecord(ctx, stageExecution, allowedStageIds)
    .filter((ref) => String(ref || '').startsWith('ulg-worker:'));
}

function stageExecutionSummariesByStage(stageExecution = null) {
  return Object.fromEntries(
    (stageExecution?.stageResults || [])
      .map((entry) => [entry.stageId, entry.summary || null])
      .filter(([stageId]) => Boolean(stageId))
  );
}

function firstMechanicsWorkerPublicationBlocker({
  workerRunnerSupplied,
  stageExecutionCompleted,
  allWorkerReady,
  allWebGpuBackends,
  hasWorkerRetainedRefs,
  noFullReadback
} = {}) {
  if (!workerRunnerSupplied) return 'worker-runner-not-supplied';
  if (!stageExecutionCompleted) return 'worker-stage-execution-not-completed';
  if (!allWorkerReady) return 'worker-residency-not-ready';
  if (!allWebGpuBackends) return 'worker-webgpu-backends-not-proven';
  if (!hasWorkerRetainedRefs) return 'worker-retained-buffer-refs-missing';
  if (!noFullReadback) return 'compact-summary-no-full-readback-required';
  return null;
}

function workerStageLaneSummaryProvesZeroReadbackRecord(ctx, summary = null) {
  return Boolean(
    summary?.readbackMode === ctx.NO_FULL_READBACK_MODE
    && summary?.fullReadbackPerformed !== true
    && ctx.finiteNumber(summary?.copyBudgetReadbackBytes, 0) === 0
  );
}

export function buildMechanicsWorkerCompactPublicationCandidateRecord(ctx, {
  stageExecution = null,
  stageLaneSummaries = {},
  stageWorkerResidencyStatuses = {},
  workerRunnerSupplied = false,
  workerModuleUrl = null,
  sameDeviceRetainedBufferImport = null,
  laneId = null,
  stateKey = null
} = {}) {
  const workerRetainedBufferRefs = workerRetainedRefsFromStageExecutionRecord(ctx, stageExecution, ctx.MECHANICS_STAGE_ORDER);
  const retainedBufferRefs = retainedRefsFromStageExecutionRecord(ctx, stageExecution, ctx.MECHANICS_STAGE_ORDER);
  const normalizedSameDeviceRetainedBufferImport = ctx.normalizeSameDeviceRetainedBufferImportDescriptor(
    sameDeviceRetainedBufferImport
  );
  const sameDeviceRetainedBufferImportAvailable = Boolean(normalizedSameDeviceRetainedBufferImport);
  const hasWorkerSignals = workerRunnerSupplied || workerRetainedBufferRefs.length > 0;
  if (!hasWorkerSignals) return null;
  const stageSummaries = stageExecutionSummariesByStage(stageExecution);
  const stageBackends = Object.fromEntries(
    ctx.MECHANICS_STAGE_ORDER.map((stageId) => [stageId, stageLaneSummaries[stageId]?.backend || null])
  );
  const stageReadbackModes = Object.fromEntries(
    ctx.MECHANICS_STAGE_ORDER.map((stageId) => [stageId, stageLaneSummaries[stageId]?.readbackMode || null])
  );
  const stageFullReadbackPerformed = Object.fromEntries(
    ctx.MECHANICS_STAGE_ORDER.map((stageId) => [
      stageId,
      stageLaneSummaries[stageId]?.fullReadbackPerformed === true
    ])
  );
  const stageCopyBudgetReadbackBytes = Object.fromEntries(
    ctx.MECHANICS_STAGE_ORDER.map((stageId) => [
      stageId,
      ctx.finiteNumber(stageLaneSummaries[stageId]?.copyBudgetReadbackBytes, 0)
    ])
  );
  const stageWorkerWebGpuStatuses = Object.fromEntries(
    ctx.MECHANICS_STAGE_ORDER.map((stageId) => [
      stageId,
      stageLaneSummaries[stageId]?.workerWebGpuStatus || stageSummaries[stageId]?.workerWebGpuStatus || null
    ])
  );
  const stageWorkerRetainedBufferRefCounts = Object.fromEntries(
    ctx.MECHANICS_STAGE_ORDER.map((stageId) => [
      stageId,
      Math.max(
        0,
        stageLaneSummaries[stageId]?.workerRetainedBufferRefs?.length
          ?? stageSummaries[stageId]?.workerRetainedBufferRefCount
          ?? 0
      )
    ])
  );
  const completedStageIds = new Set((stageExecution?.stageResults || [])
    .filter((entry) => entry?.status === 'completed')
    .map((entry) => entry.stageId));
  const stageExecutionCompleted = stageExecution?.status === 'completed'
    && ctx.MECHANICS_STAGE_ORDER.every((stageId) => completedStageIds.has(stageId));
  const allWorkerReady = ctx.MECHANICS_STAGE_ORDER.every((stageId) => (
    stageWorkerResidencyStatuses[stageId] === 'worker-ready'
  ));
  const allWebGpuBackends = ctx.MECHANICS_STAGE_ORDER.every((stageId) => stageBackends[stageId] === 'webgpu');
  const noFullReadback = ctx.MECHANICS_STAGE_ORDER.every((stageId) => (
    workerStageLaneSummaryProvesZeroReadbackRecord(ctx, stageLaneSummaries[stageId])
  ));
  const blocker = firstMechanicsWorkerPublicationBlocker({
    workerRunnerSupplied,
    stageExecutionCompleted,
    allWorkerReady,
    allWebGpuBackends,
    hasWorkerRetainedRefs: workerRetainedBufferRefs.length > 0,
    noFullReadback
  });
  const candidateReady = !blocker;
  return {
    schema: ctx.ULG_MLS_MPM_MECHANICS_WORKER_COMPACT_PUBLICATION_CANDIDATE_SCHEMA,
    candidateStatus: candidateReady
      ? 'worker-retained-compact-publication-candidate-ready'
      : 'worker-retained-compact-publication-candidate-blocked',
    blocker,
    authority: 'compute-manager-gpuhub-worker-stage-output',
    publicationAuthority: 'nodekernel-state-manager-admission-required',
    publicationStatus: candidateReady
      ? 'blocked-authorized-worker-publication-required'
      : 'blocked-candidate-not-ready',
    publicationReason: candidateReady
      ? 'worker-retained-gpu-handles-are-not-main-thread-transferable'
      : blocker,
    sameDeviceMainThreadHandlesAvailable: false,
    sameDeviceRetainedBufferImportAvailable,
    sameDeviceRetainedBufferImport: normalizedSameDeviceRetainedBufferImport,
    localSameDeviceRetainedBufferImport: normalizedSameDeviceRetainedBufferImport,
    sameDeviceSourceHotBufferKey: normalizedSameDeviceRetainedBufferImport?.sourceHotBufferKey || null,
    localMaterializationStatus: sameDeviceRetainedBufferImportAvailable
      ? 'same-device-retained-buffer-import-ready'
      : 'same-worker-lane-retained-buffer-ref-ready',
    localMaterializationBlocker: sameDeviceRetainedBufferImportAvailable
      ? null
      : null,
    acceptedMaterializationModes: sameDeviceRetainedBufferImportAvailable
      ? ['same-device-retained-buffer-import', 'same-worker-lane-retained-buffer-ref']
      : ['same-worker-lane-retained-buffer-ref'],
    acceptedConsumerModes: sameDeviceRetainedBufferImportAvailable
      ? ['same-device-retained-buffer-import', 'same-worker-lane-retained-buffer-ref']
      : ['same-worker-lane-retained-buffer-ref'],
    workerLocalRetainedRefsOnly: true,
    compactSummaryStatus: noFullReadback
      ? 'worker-compact-summary-required'
      : 'blocked-full-readback-mode',
    compactSummaryRequired: true,
    stateManagerAdmissionRequired: true,
    laneId,
    stateKey,
    workerModuleUrl,
    stageOrder: [...ctx.MECHANICS_STAGE_ORDER],
    observedStageOrder: (stageExecution?.stageResults || []).map((entry) => entry.stageId).filter(Boolean),
    stageBackends,
    stageReadbackModes,
    stageFullReadbackPerformed,
    stageCopyBudgetReadbackBytes,
    stageWorkerWebGpuStatuses,
    stageWorkerResidencyStatuses: { ...stageWorkerResidencyStatuses },
    stageWorkerRetainedBufferRefCounts,
    workerRetainedBufferRefs,
    workerRetainedBufferRefCount: workerRetainedBufferRefs.length,
    retainedBufferRefs,
    outputFamilies: ['sph-particle-state', 'mls-mpm-mechanics'],
    requiredPublicationProtocol: 'worker-posts-compact-summary-and-retained-ref-descriptor-to-nodekernel-state-manager',
    nextRequiredImplementation: 'authorized-worker-compact-output-publication'
  };
}

export function buildPressureInterfaceWorkerCompactPublicationCandidateRecord(ctx, {
  stageExecution = null,
  stageLaneSummaries = {},
  stageWorkerResidencyStatuses = {},
  workerRunnerSupplied = false,
  workerModuleUrl = null,
  laneId = null,
  stateKey = null
} = {}) {
  const stageResults = stageExecution?.stageResults || [];
  const pressureStageCompleted = stageExecution?.status === 'completed'
    && stageResults.some((entry) => entry?.stageId === ctx.PRESSURE_INTERFACE_STAGE_ID && entry.status === 'completed');
  const pressureSummary = stageLaneSummaries[ctx.PRESSURE_INTERFACE_STAGE_ID] || {};
  const retainedBufferRefs = retainedRefsFromStageExecutionRecord(ctx, stageExecution, [ctx.PRESSURE_INTERFACE_STAGE_ID]);
  const workerRetainedBufferRefs = workerRetainedRefsFromStageExecutionRecord(ctx, stageExecution, [ctx.PRESSURE_INTERFACE_STAGE_ID]);
  const workerRetainedPressureBufferRefs = ctx.uniqueNonEmptyStrings(
    workerRetainedBufferRefs.filter(isPressureInterfaceForceRowRef)
  );
  const workerRetainedGasPressureBufferRefs = ctx.uniqueNonEmptyStrings(
    workerRetainedBufferRefs.filter(isPressureInterfaceGasPressureRef)
  );
  const workerRetainedSourceKeyBufferRefs = ctx.uniqueNonEmptyStrings(
    workerRetainedBufferRefs.filter(isPressureInterfaceSourceKeyRef)
  );
  const retainedPressureBufferRefs = ctx.uniqueNonEmptyStrings(
    retainedBufferRefs.filter((ref) => !isWorkerRetainedRef(ref) && isPressureInterfaceForceRowRef(ref))
  );
  const retainedGasPressureBufferRefs = ctx.uniqueNonEmptyStrings(
    retainedBufferRefs.filter((ref) => !isWorkerRetainedRef(ref) && isPressureInterfaceGasPressureRef(ref))
  );
  const retainedSourceKeyBufferRefs = ctx.uniqueNonEmptyStrings(
    retainedBufferRefs.filter((ref) => !isWorkerRetainedRef(ref) && isPressureInterfaceSourceKeyRef(ref))
  );
  const hasPressureRef = workerRetainedPressureBufferRefs.length > 0 || retainedPressureBufferRefs.length > 0;
  const hasGasPressureRef = workerRetainedGasPressureBufferRefs.length > 0 || retainedGasPressureBufferRefs.length > 0;
  const hasSourceKeyRef = workerRetainedSourceKeyBufferRefs.length > 0 || retainedSourceKeyBufferRefs.length > 0;
  const forceRowCount = Math.max(0, ctx.finiteNumber(pressureSummary.pressureInterfaceForceRowCount, 0));
  const forceRowStrideFloats = Math.max(0, ctx.finiteNumber(pressureSummary.pressureInterfaceForceRowStrideFloats, ctx.SPH_PRESSURE_INTERFACE_FORCE_FLOATS));
  const forceRowByteLength = Math.max(0, ctx.finiteNumber(pressureSummary.pressureInterfaceForceRowByteLength, 0));
  const forceRowsBufferByteLength = Math.max(0, ctx.finiteNumber(pressureSummary.pressureInterfaceForceRowsBufferByteLength, forceRowByteLength));
  const localPressureGradientReady = pressureSummary.localPressureGradientReady === true;
  const gasPressureCellRowCount = Math.max(0, ctx.finiteNumber(pressureSummary.pressureInterfaceGasPressureCellRowCount, 0));
  const gasPressureCellRowStrideFloats = Math.max(0, ctx.finiteNumber(pressureSummary.pressureInterfaceGasPressureCellRowStrideFloats, 0));
  const gasPressureCellRowByteLength = Math.max(0, ctx.finiteNumber(pressureSummary.pressureInterfaceGasPressureCellRowByteLength, 0));
  const gasPressureCellRowsBufferRetained = pressureSummary.pressureInterfaceGasPressureCellRowsBufferRetained === true;
  const gasPressureCellRowsBufferBorrowed = pressureSummary.pressureInterfaceGasPressureCellRowsBufferBorrowed === true;
  const sourceKeyRowCount = Math.max(0, ctx.finiteNumber(pressureSummary.pressureInterfaceSourceKeyRowCount, 0));
  const sourceKeyReadyCount = Math.max(0, ctx.finiteNumber(pressureSummary.pressureInterfaceSourceKeyReadyCount, 0));
  const sourceKeyBufferRetained = pressureSummary.pressureInterfaceSourceKeyBufferRetained === true
    || pressureSummary.pressureInterfaceSourceKeyBufferObserved === true
    || pressureSummary.pressureInterfaceSourceKeyBufferConsumed === true;
  const retainedImportLocalPressureGradientReady =
    pressureSummary.pressureInterfaceGasCellFieldImportRetainedLocalPressureGradientReady === true;
  const retainedGasPressureCellsBufferImported =
    pressureSummary.pressureInterfaceGasCellFieldImportRetainedGasPressureCellsBuffer === true;
  const gasCellFieldAdmissionApproved = !localPressureGradientReady
    || pressureSummary.pressureInterfaceGasCellFieldAdmissionApproved === true;
  const backend = pressureSummary.backend || null;
  const readbackMode = pressureSummary.readbackMode || null;
  const noFullReadback =
    workerStageLaneSummaryProvesZeroReadbackRecord(ctx, pressureSummary);
  const workerResidencyStatus = stageWorkerResidencyStatuses[ctx.PRESSURE_INTERFACE_STAGE_ID] || null;
  const solverStatus = pressureSummary.pressureInterfaceForceSolverStatus || null;
  const evidencePassed = pressureSummary.pressureInterfaceEvidencePassed === true;
  const mutationSuppressed = pressureSummary.pressureInterfaceAuthoritativeMutation === false;
  const backendAllowed = backend === 'webgpu';
  const retainedGpuForceRowsProven = backend === 'webgpu'
    && hasPressureRef
    && forceRowsBufferByteLength > 0
    && pressureSummary.pressureInterfaceForceRowsBufferRetained === true;
  const retainedGpuGasCellsProven = !localPressureGradientReady
    || (
      backend === 'webgpu'
      && (hasGasPressureRef || retainedGasPressureCellsBufferImported)
      && gasPressureCellRowCount > 0
      && gasPressureCellRowByteLength > 0
      && (gasPressureCellRowsBufferRetained || gasPressureCellRowsBufferBorrowed)
    );
  const retainedGasCellFieldSourceReady = localPressureGradientReady
    && retainedGpuGasCellsProven
    && hasGasPressureRef;
  const retainedSourceKeySourceReady = sourceKeyBufferRetained
    && sourceKeyRowCount > 0
    && hasSourceKeyRef;
  let blocker = null;
  if (!workerRunnerSupplied) {
    blocker = 'worker-runner-not-supplied';
  } else if (!pressureStageCompleted) {
    blocker = 'pressure-interface-stage-execution-not-completed';
  } else if (workerResidencyStatus !== 'worker-ready') {
    blocker = 'pressure-interface-worker-residency-not-ready';
  } else if (!backendAllowed) {
    blocker = 'pressure-interface-worker-webgpu-retained-buffer-required';
  } else if (!noFullReadback) {
    blocker = 'pressure-interface-no-full-readback-required';
  } else if (!evidencePassed) {
    blocker = 'pressure-interface-force-row-evidence-not-passed';
  } else if (solverStatus !== 'pressure-interface-force-solver-ready') {
    blocker = 'pressure-interface-force-solver-not-ready';
  } else if (!mutationSuppressed) {
    blocker = 'pressure-interface-authority-must-remain-non-mutating';
  } else if (!retainedGpuForceRowsProven) {
    blocker = 'pressure-interface-retained-gpu-force-row-buffer-required';
  } else if (!retainedGpuGasCellsProven) {
    blocker = 'pressure-interface-retained-local-gas-cell-buffer-required';
  } else if (!gasCellFieldAdmissionApproved) {
    blocker = 'pressure-interface-local-gas-cell-field-admission-required';
  }
  const candidateReady = !blocker;
  return {
    schema: ctx.ULG_SPH_PRESSURE_INTERFACE_WORKER_COMPACT_PUBLICATION_CANDIDATE_SCHEMA,
    candidateStatus: candidateReady
      ? 'worker-retained-pressure-interface-publication-candidate-ready'
      : 'worker-retained-pressure-interface-publication-candidate-blocked',
    blocker,
    authority: 'compute-manager-gpuhub-worker-stage-output',
    publicationAuthority: 'nodekernel-state-manager-admission-required',
    publicationStatus: candidateReady
      ? 'blocked-authorized-pressure-interface-publication-required'
      : 'blocked-candidate-not-ready',
    publicationReason: candidateReady
      ? 'worker-retained-pressure-interface-force-rows-require-state-manager-admission-before-grid-consumption'
      : blocker,
    sameDeviceMainThreadHandlesAvailable: false,
    workerLocalRetainedRefsOnly: true,
    compactSummaryStatus: noFullReadback
      ? 'worker-pressure-interface-compact-summary-required'
      : 'blocked-full-readback-mode',
    compactSummaryRequired: true,
    stateManagerAdmissionRequired: true,
    laneId,
    stateKey,
    workerModuleUrl,
    stageOrder: [ctx.PRESSURE_INTERFACE_STAGE_ID],
    observedStageOrder: stageResults.map((entry) => entry.stageId).filter(Boolean),
    stageBackends: { [ctx.PRESSURE_INTERFACE_STAGE_ID]: backend },
    stageReadbackModes: { [ctx.PRESSURE_INTERFACE_STAGE_ID]: readbackMode },
    stageFullReadbackPerformed: {
      [ctx.PRESSURE_INTERFACE_STAGE_ID]: pressureSummary.fullReadbackPerformed === true
    },
    stageCopyBudgetReadbackBytes: {
      [ctx.PRESSURE_INTERFACE_STAGE_ID]: ctx.finiteNumber(
        pressureSummary.copyBudgetReadbackBytes,
        0
      )
    },
    stageWorkerResidencyStatuses: { [ctx.PRESSURE_INTERFACE_STAGE_ID]: workerResidencyStatus },
    pressureInterfaceEvidencePassed: evidencePassed,
    pressureInterfaceAuthoritativeMutation: pressureSummary.pressureInterfaceAuthoritativeMutation ?? null,
    pressureInterfaceForceSolverStatus: solverStatus,
    pressureInterfaceForceRowCount: forceRowCount,
    pressureInterfaceForceRowStrideFloats: forceRowStrideFloats,
    pressureInterfaceForceRowByteLength: forceRowByteLength,
    pressureInterfaceForceRowsBufferByteLength: forceRowsBufferByteLength,
    pressureInterfaceForceRowsRetained: pressureSummary.pressureInterfaceForceRowsRetained === true,
    pressureInterfaceForceRowsBufferRetained: pressureSummary.pressureInterfaceForceRowsBufferRetained === true,
    pressureInterfaceSourceKeySchema: pressureSummary.pressureInterfaceSourceKeySchema || null,
    pressureInterfaceSourceKeyStatus: pressureSummary.pressureInterfaceSourceKeyStatus || null,
    pressureInterfaceSourceKeyConsumerStatus: pressureSummary.pressureInterfaceSourceKeyConsumerStatus || null,
    pressureInterfaceSourceKeyRowCount: sourceKeyRowCount,
    pressureInterfaceSourceKeyReadyCount: sourceKeyReadyCount,
    pressureInterfaceSourceKeyBufferObserved: pressureSummary.pressureInterfaceSourceKeyBufferObserved === true,
    pressureInterfaceSourceKeyBufferConsumed: pressureSummary.pressureInterfaceSourceKeyBufferConsumed === true,
    pressureInterfaceSourceKeyBufferRetained: sourceKeyBufferRetained,
    pressureInterfaceSourceKeySurfaceIndexFallbackEnabled:
      pressureSummary.pressureInterfaceSourceKeySurfaceIndexFallbackEnabled,
    retainedSourceKeySourceStatus: retainedSourceKeySourceReady
      ? 'pressure-interface-retained-source-key-source-ready'
      : (sourceKeyBufferRetained
          ? 'blocked-retained-source-key-ref-required'
          : 'not-required-no-interface-source-key-sidecar'),
    retainedSourceKeySourceReady,
    retainedSourceKeySourceFamilies: retainedSourceKeySourceReady ? ['sph-material-interface-field'] : [],
    retainedSourceKeySourceRefCount: workerRetainedSourceKeyBufferRefs.length + retainedSourceKeyBufferRefs.length,
    pressureFieldMode: pressureSummary.pressureFieldMode || null,
    pressureFieldResolution: pressureSummary.pressureFieldResolution || null,
    localPressureGradientReady,
    localPressureGradientStatus: pressureSummary.localPressureGradientStatus || null,
    localPressureGradientForceCouplingStatus: pressureSummary.localPressureGradientForceCouplingStatus || null,
    pressureInterfaceGasCellFieldAdmissionSchema: pressureSummary.pressureInterfaceGasCellFieldAdmissionSchema || null,
    pressureInterfaceGasCellFieldAdmissionStatus: pressureSummary.pressureInterfaceGasCellFieldAdmissionStatus || null,
    pressureInterfaceGasCellFieldAdmissionApproved: gasCellFieldAdmissionApproved,
    pressureInterfaceGasCellFieldConsumerStatus: pressureSummary.pressureInterfaceGasCellFieldConsumerStatus || null,
    pressureInterfaceGasCellFieldImportSchema: pressureSummary.pressureInterfaceGasCellFieldImportSchema || null,
    pressureInterfaceGasCellFieldImportStatus: pressureSummary.pressureInterfaceGasCellFieldImportStatus || null,
    pressureInterfaceGasCellFieldImportReady: pressureSummary.pressureInterfaceGasCellFieldImportReady === true,
    pressureInterfaceGasCellFieldImportSourceHotBufferKey: pressureSummary.pressureInterfaceGasCellFieldImportSourceHotBufferKey || null,
    pressureInterfaceGasCellFieldImportRetainedLocalPressureGradientReady: retainedImportLocalPressureGradientReady,
    pressureInterfaceGasCellFieldImportRetainedGasPressureCellsBuffer: retainedGasPressureCellsBufferImported,
    pressureInterfaceGasPressureCellRowCount: gasPressureCellRowCount,
    pressureInterfaceGasPressureCellRowStrideFloats: gasPressureCellRowStrideFloats,
    pressureInterfaceGasPressureCellRowByteLength: gasPressureCellRowByteLength,
    pressureInterfaceGasPressureCellRowsBufferRetained: gasPressureCellRowsBufferRetained,
    pressureInterfaceGasPressureCellRowsBufferBorrowed: gasPressureCellRowsBufferBorrowed,
    pressureInterfaceRetainedRowConsumptionStatus: retainedGpuGasCellsProven
      ? (gasPressureCellRowsBufferBorrowed
          ? 'retained-gas-cell-rows-borrowed-by-pressure-interface'
          : 'retained-gas-cell-rows-available-for-pressure-interface')
      : (localPressureGradientReady
          ? 'blocked-retained-gas-cell-row-consumption-evidence-missing'
          : 'not-required-uniform-pressure-field'),
    retainedGasCellFieldSourceSchema: ctx.ULG_PRESSURE_INTERFACE_RETAINED_GAS_CELL_FIELD_SOURCE_SCHEMA,
    retainedGasCellFieldSourceStatus: retainedGasCellFieldSourceReady
      ? 'pressure-interface-retained-gas-cell-field-source-ready'
      : (localPressureGradientReady
          ? 'blocked-retained-gas-cell-field-source-required'
          : 'not-required-uniform-pressure-field'),
    retainedGasCellFieldSourceReady,
    retainedGasCellFieldSourceFamilies: retainedGasCellFieldSourceReady ? ['resident-gas-pressure'] : [],
    retainedGasCellFieldSourceRefCount: workerRetainedGasPressureBufferRefs.length + retainedGasPressureBufferRefs.length,
    pressureInterfaceBufferResidency: backend === 'webgpu'
      ? 'worker-lane-gpu-buffer-retained'
      : 'blocked-non-webgpu-pressure-interface-output',
    pressureInterfaceConsumerAccessProtocol: backend === 'webgpu'
      ? 'same-worker-lane-retained-buffer-ref'
      : 'blocked-cloneable-pressure-interface-force-row-array',
    retainedBufferRefs,
    retainedPressureBufferRefs,
    retainedGasPressureBufferRefs,
    retainedSourceKeyBufferRefs,
    workerRetainedBufferRefs,
    workerRetainedBufferRefCount: workerRetainedBufferRefs.length,
    workerRetainedPressureBufferRefs,
    workerRetainedPressureBufferRefCount: workerRetainedPressureBufferRefs.length,
    workerRetainedGasPressureBufferRefs,
    workerRetainedGasPressureBufferRefCount: workerRetainedGasPressureBufferRefs.length,
    workerRetainedSourceKeyBufferRefs,
    workerRetainedSourceKeyBufferRefCount: workerRetainedSourceKeyBufferRefs.length,
    inputFamilies: ['resident-gas-pressure', 'sph-material-interface-field'],
    outputFamilies: ['pressure-interface-force-rows'],
    retainedSourceFamilies: retainedGasCellFieldSourceReady ? ['resident-gas-pressure'] : [],
    requiredPublicationProtocol: 'worker-posts-pressure-interface-compact-summary-and-retained-ref-descriptor-to-nodekernel-state-manager',
    nextRequiredImplementation: 'authorized-pressure-interface-grid-force-consumption'
  };
}

function retainedRefsFromPressureInterfaceStageValueRecord(ctx, result = {}) {
  return ctx.uniqueNonEmptyStrings([
    ...retainedBufferRefsForMechanicsStageResultRecord(ctx, ctx.PRESSURE_INTERFACE_STAGE_ID, result),
    ...(result?.retainedBufferRefs || []),
    ...(result?.pressureInterfaceStageRetainedBufferRefs || []),
    ...(result?.workerResidentStage?.retainedBufferRefs || []),
    ...(result?.workerResidentStage?.workerRetainedBufferRefs || [])
  ]);
}

export function buildPressureInterfaceWorkerCompactPublicationCandidateFromStageValueRecord(ctx, {
  pressureResult = null,
  workerRunnerSupplied = false,
  workerModuleUrl = null,
  laneId = null,
  stateKey = null
} = {}) {
  if (!pressureResult || typeof pressureResult !== 'object') return null;
  const pressureSummary = summarizeMechanicsStageLaneResultRecord(ctx, ctx.PRESSURE_INTERFACE_STAGE_ID, pressureResult);
  const stageExecution = {
    schema: 'peercompute.compute.gpu-resident-lane-stage-execution.v0',
    status: 'completed',
    stageResults: [
      {
        stageId: ctx.PRESSURE_INTERFACE_STAGE_ID,
        status: 'completed',
        retainedBufferRefs: retainedRefsFromPressureInterfaceStageValueRecord(ctx, pressureResult),
        summary: pressureSummary
      }
    ]
  };
  return buildPressureInterfaceWorkerCompactPublicationCandidateRecord(ctx, {
    stageExecution,
    stageLaneSummaries: { [ctx.PRESSURE_INTERFACE_STAGE_ID]: pressureSummary },
    stageWorkerResidencyStatuses: { [ctx.PRESSURE_INTERFACE_STAGE_ID]: 'worker-ready' },
    workerRunnerSupplied,
    workerModuleUrl,
    laneId,
    stateKey
  });
}

export function createPressureInterfaceGridForceAdmissionFromPublicationRecord(ctx, {
  publication = null,
  candidate = null,
  pressureResult = null
} = {}) {
  if (!publication || typeof publication !== 'object') return null;
  return {
    schema: 'peercompute.ulg.pressure-interface-grid-force-consumption-admission.v0',
    status: 'pressure-interface-grid-force-consumption-approved',
    gridForceApplicationApproved: true,
    publicationStatus: publication.status || null,
    committed: publication.committed === true,
    hotBufferKey: publication.hotBufferKey || null,
    sourceHotBufferKey: publication.hotBufferKey || null,
    pressureInterfaceForceRowCount: publication.pressureInterfaceForceRowCount
      ?? candidate?.pressureInterfaceForceRowCount
      ?? pressureResult?.forceRowCount
      ?? pressureResult?.pressureInterfaceForceSolver?.forceRowCount
      ?? 0,
    outputFamilies: ctx.uniqueNonEmptyStrings(publication.outputFamilies || candidate?.outputFamilies || ['pressure-interface-force-rows']),
    pressureInterfacePublication: publication,
    pressureInterfacePublicationCandidate: candidate || null
  };
}

export function pressureInterfaceForceSolverApprovedForGridConsumption(pressureResult = {}, admission = null) {
  const solver = pressureResult?.pressureInterfaceForceSolver || pressureResult?.pressureInterfaceForceSolverResult || null;
  if (!solver || typeof solver !== 'object' || !admission) return null;
  return {
    ...solver,
    forceApplicationStatus: 'pressure-interface-grid-force-consumer-approved',
    gridForceApplicationApproved: true,
    gridForceApplicationAdmission: admission
  };
}

export function buildThermalPhaseWorkerCompactPublicationCandidateRecord(ctx, {
  stageExecution = null,
  stageLaneSummaries = {},
  stageWorkerResidencyStatuses = {},
  workerRunnerSupplied = false,
  workerModuleUrl = null,
  laneId = null,
  stateKey = null
} = {}) {
  const stageResults = stageExecution?.stageResults || [];
  const thermalStageCompleted = stageExecution?.status === 'completed'
    && stageResults.some((entry) => entry?.stageId === ctx.THERMAL_PHASE_STAGE_ID && entry.status === 'completed');
  const thermalSummary = stageLaneSummaries[ctx.THERMAL_PHASE_STAGE_ID] || {};
  const retainedBufferRefs = retainedRefsFromStageExecutionRecord(ctx, stageExecution, [ctx.THERMAL_PHASE_STAGE_ID]);
  const workerRetainedBufferRefs = workerRetainedRefsFromStageExecutionRecord(ctx, stageExecution, [ctx.THERMAL_PHASE_STAGE_ID]);
  const workerRetainedThermoBufferRefs = ctx.uniqueNonEmptyStrings(
    workerRetainedBufferRefs.filter((ref) => String(ref || '').includes('thermo'))
  );
  const retainedThermoBufferRefs = ctx.uniqueNonEmptyStrings(
    retainedBufferRefs.filter((ref) => String(ref || '').includes('thermo'))
  );
  const hasThermoRef = workerRetainedThermoBufferRefs.length > 0 || retainedThermoBufferRefs.length > 0;
  const backend = thermalSummary.backend || null;
  const readbackMode = thermalSummary.readbackMode || null;
  const noFullReadback =
    workerStageLaneSummaryProvesZeroReadbackRecord(ctx, thermalSummary);
  const workerResidencyStatus = stageWorkerResidencyStatuses[ctx.THERMAL_PHASE_STAGE_ID] || null;
  const blocker = !workerRunnerSupplied
    ? 'worker-runner-not-supplied'
    : (!thermalStageCompleted
      ? 'thermal-phase-stage-execution-not-completed'
      : (workerResidencyStatus !== 'worker-ready'
        ? 'thermal-phase-worker-residency-not-ready'
        : (backend !== 'webgpu'
          ? 'thermal-phase-webgpu-backend-not-proven'
          : (!noFullReadback
            ? 'thermal-phase-no-full-readback-required'
            : (!hasThermoRef
              ? 'worker-retained-thermal-buffer-ref-missing'
              : null)))));
  const candidateReady = !blocker;
  return {
    schema: ctx.ULG_SPH_THERMAL_PHASE_WORKER_COMPACT_PUBLICATION_CANDIDATE_SCHEMA,
    candidateStatus: candidateReady
      ? 'worker-retained-thermal-phase-publication-candidate-ready'
      : 'worker-retained-thermal-phase-publication-candidate-blocked',
    blocker,
    authority: 'compute-manager-gpuhub-worker-stage-output',
    publicationAuthority: 'nodekernel-state-manager-admission-required',
    publicationStatus: candidateReady
      ? 'blocked-authorized-thermal-phase-publication-required'
      : 'blocked-candidate-not-ready',
    publicationReason: candidateReady
      ? 'worker-retained-thermal-phase-gpu-handles-are-not-main-thread-transferable'
      : blocker,
    sameDeviceMainThreadHandlesAvailable: false,
    workerLocalRetainedRefsOnly: true,
    compactSummaryStatus: noFullReadback
      ? 'worker-thermal-phase-compact-summary-required'
      : 'blocked-full-readback-mode',
    compactSummaryRequired: true,
    stateManagerAdmissionRequired: true,
    laneId,
    stateKey,
    workerModuleUrl,
    stageOrder: [ctx.THERMAL_PHASE_STAGE_ID],
    observedStageOrder: stageResults.map((entry) => entry.stageId).filter(Boolean),
    stageBackends: { [ctx.THERMAL_PHASE_STAGE_ID]: backend },
    stageReadbackModes: { [ctx.THERMAL_PHASE_STAGE_ID]: readbackMode },
    stageFullReadbackPerformed: {
      [ctx.THERMAL_PHASE_STAGE_ID]: thermalSummary.fullReadbackPerformed === true
    },
    stageCopyBudgetReadbackBytes: {
      [ctx.THERMAL_PHASE_STAGE_ID]: ctx.finiteNumber(
        thermalSummary.copyBudgetReadbackBytes,
        0
      )
    },
    stageWorkerResidencyStatuses: { [ctx.THERMAL_PHASE_STAGE_ID]: workerResidencyStatus },
    thermalPhaseEvidencePassed: thermalSummary.thermalPhaseEvidencePassed === true,
    thermalPhaseAuthoritativeMutation: thermalSummary.thermalPhaseAuthoritativeMutation ?? null,
    workerRetainedThermoInputStatus: thermalSummary.workerRetainedThermoInputStatus || null,
    workerRetainedThermoOutputStatus: thermalSummary.workerRetainedThermoOutputStatus || null,
    retainedBufferRefs,
    retainedThermoBufferRefs,
    workerRetainedBufferRefs,
    workerRetainedBufferRefCount: workerRetainedBufferRefs.length,
    workerRetainedThermoBufferRefs,
    workerRetainedThermoBufferRefCount: workerRetainedThermoBufferRefs.length,
    outputFamilies: ['sph-thermo-phase'],
    requiredPublicationProtocol: 'worker-posts-thermal-phase-compact-summary-and-retained-ref-descriptor-to-nodekernel-state-manager',
    nextRequiredImplementation: 'authorized-worker-thermal-phase-output-publication'
  };
}

export function buildReactionProductWorkerCompactPublicationCandidateRecord(ctx, {
  stageExecution = null,
  stageLaneSummaries = {},
  stageWorkerResidencyStatuses = {},
  workerRunnerSupplied = false,
  workerModuleUrl = null,
  laneId = null,
  stateKey = null
} = {}) {
  const stageResults = stageExecution?.stageResults || [];
  const reactionStageCompleted = stageExecution?.status === 'completed'
    && stageResults.some((entry) => entry?.stageId === ctx.REACTION_PRODUCT_STAGE_ID && entry.status === 'completed');
  const reactionSummary = stageLaneSummaries[ctx.REACTION_PRODUCT_STAGE_ID] || {};
  const retainedBufferRefs = retainedRefsFromStageExecutionRecord(ctx, stageExecution, [ctx.REACTION_PRODUCT_STAGE_ID]);
  const workerRetainedBufferRefs = workerRetainedRefsFromStageExecutionRecord(ctx, stageExecution, [ctx.REACTION_PRODUCT_STAGE_ID]);
  const workerRetainedProductBufferRefs = ctx.uniqueNonEmptyStrings(
    workerRetainedBufferRefs.filter((ref) => {
      const text = String(ref || '').toLowerCase();
      return text.includes('product') || text.includes('residentproductmass') || text.includes('producteventbuffer');
    })
  );
  const retainedProductBufferRefs = ctx.uniqueNonEmptyStrings(
    retainedBufferRefs.filter((ref) => String(ref || '').includes('resident-product-mass'))
  );
  const hasWorkerRetainedRefs = workerRetainedBufferRefs.length > 0;
  const hasProductRef = workerRetainedProductBufferRefs.length > 0 || retainedProductBufferRefs.length > 0;
  const backend = reactionSummary.backend || null;
  const readbackMode = reactionSummary.readbackMode || null;
  const noFullReadback =
    workerStageLaneSummaryProvesZeroReadbackRecord(ctx, reactionSummary);
  const workerResidencyStatus = stageWorkerResidencyStatuses[ctx.REACTION_PRODUCT_STAGE_ID] || null;
  const blocker = !workerRunnerSupplied
    ? 'worker-runner-not-supplied'
    : (!reactionStageCompleted
      ? 'reaction-product-stage-execution-not-completed'
      : (workerResidencyStatus !== 'worker-ready'
        ? 'reaction-product-worker-residency-not-ready'
        : (backend !== 'webgpu'
          ? 'reaction-product-webgpu-backend-not-proven'
          : (!noFullReadback
            ? 'reaction-product-no-full-readback-required'
            : (!hasWorkerRetainedRefs
              ? 'worker-retained-reaction-product-buffer-refs-missing'
              : (!hasProductRef
                ? 'worker-retained-resident-product-mass-ref-missing'
                : null))))));
  const candidateReady = !blocker;
  return {
    schema: ctx.ULG_SPH_REACTION_PRODUCT_WORKER_COMPACT_PUBLICATION_CANDIDATE_SCHEMA,
    candidateStatus: candidateReady
      ? 'worker-retained-reaction-product-publication-candidate-ready'
      : 'worker-retained-reaction-product-publication-candidate-blocked',
    blocker,
    authority: 'compute-manager-gpuhub-worker-stage-output',
    publicationAuthority: 'nodekernel-state-manager-admission-required',
    publicationStatus: candidateReady
      ? 'blocked-authorized-reaction-product-publication-required'
      : 'blocked-candidate-not-ready',
    publicationReason: candidateReady
      ? 'worker-retained-reaction-product-gpu-handles-are-not-main-thread-transferable'
      : blocker,
    sameDeviceMainThreadHandlesAvailable: false,
    workerLocalRetainedRefsOnly: true,
    compactSummaryStatus: noFullReadback
      ? 'worker-reaction-product-compact-summary-required'
      : 'blocked-full-readback-mode',
    compactSummaryRequired: true,
    stateManagerAdmissionRequired: true,
    laneId,
    stateKey,
    workerModuleUrl,
    stageOrder: [ctx.REACTION_PRODUCT_STAGE_ID],
    observedStageOrder: stageResults.map((entry) => entry.stageId).filter(Boolean),
    stageBackends: { [ctx.REACTION_PRODUCT_STAGE_ID]: backend },
    stageReadbackModes: { [ctx.REACTION_PRODUCT_STAGE_ID]: readbackMode },
    stageFullReadbackPerformed: {
      [ctx.REACTION_PRODUCT_STAGE_ID]: reactionSummary.fullReadbackPerformed === true
    },
    stageCopyBudgetReadbackBytes: {
      [ctx.REACTION_PRODUCT_STAGE_ID]: ctx.finiteNumber(
        reactionSummary.copyBudgetReadbackBytes,
        0
      )
    },
    stageWorkerResidencyStatuses: { [ctx.REACTION_PRODUCT_STAGE_ID]: workerResidencyStatus },
    reactionProductEvidencePassed: reactionSummary.reactionProductEvidencePassed === true,
    reactionProductAuthoritativeMutation: reactionSummary.reactionProductAuthoritativeMutation ?? null,
    reactionProductOutputMutatesParticles: reactionSummary.reactionProductOutputMutatesParticles ?? null,
    reactionProductResidentProductMassStatus: reactionSummary.reactionProductResidentProductMassStatus || null,
    reactionProductResidentProductMassBufferRetained: reactionSummary.reactionProductResidentProductMassBufferRetained === true,
    workerRetainedThermoInputStatus: reactionSummary.workerRetainedThermoInputStatus || null,
    workerRetainedThermoOutputStatus: reactionSummary.workerRetainedThermoOutputStatus || null,
    retainedBufferRefs,
    retainedProductBufferRefs,
    workerRetainedBufferRefs,
    workerRetainedBufferRefCount: workerRetainedBufferRefs.length,
    workerRetainedProductBufferRefs,
    workerRetainedProductBufferRefCount: workerRetainedProductBufferRefs.length,
    outputFamilies: ['sph-particle-state', 'sph-thermo-phase', 'mls-mpm-mechanics', 'resident-product-mass'],
    requiredPublicationProtocol: 'worker-posts-reaction-product-compact-summary-and-retained-ref-descriptor-to-nodekernel-state-manager',
    nextRequiredImplementation: 'authorized-worker-reaction-product-output-publication'
  };
}

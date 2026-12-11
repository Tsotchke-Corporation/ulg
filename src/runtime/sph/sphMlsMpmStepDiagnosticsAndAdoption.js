// Extracted pure leaf module from src/runtime/sph/sphMlsMpmGpuStep.js.

import {
  SCHROEDER_SPATIAL_MECHANICS_FIELD_STATE_ENCODING_MASS_MOMENTUM_GRADIENT,
  SCHROEDER_SPATIAL_MECHANICS_FIELD_STATE_ENCODING_MASS_VELOCITY_GRADIENT,
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA,
  ULG_SCHROEDER_PARTICLE_STORAGE_COMPACTION_EXECUTION_SCHEMA,
  ULG_SCHROEDER_PARTICLE_STORAGE_MATERIALIZATION_EXECUTION_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA,
  ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA
} from '../../../ulg-gpu-abi/src/index.js';
import {
  bindSchroederSpatialChainResidentDelta,
  schroederSpatialChainResidentClock
} from './schroederSpatialChainResidentGpu.js';
import {
  assertSphLegacyMassPathAllowed,
  MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
  SPH_GPU_PARTICLE_IDENTITY_UINTS,
  SPH_GPU_PARTICLE_STATE_FLOATS,
  SPH_GPU_PARTICLE_THERMO_FLOATS,
  sphParticleStateRequiresExplicitIdentity
} from './sphGpuBuffers.js';
import {
  createGpuReadbackTelemetry,
  mergeGpuReadbackTelemetry
} from './sphGpuReadbackTelemetry.js';

export function assertPackedInputs({ sphParticleState, mlsMpmParticleState }) {
  if (sphParticleState?.schema !== ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA) {
    throw new TypeError('MLS-MPM resident step requires a packed SPH GPU particle buffer');
  }
  if (mlsMpmParticleState?.schema !== ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA) {
    throw new TypeError('MLS-MPM resident step requires a packed MLS-MPM GPU particle buffer');
  }
  if (sphParticleState.particleCount !== mlsMpmParticleState.particleCount) {
    throw new RangeError('SPH and MLS-MPM particle counts must match');
  }
}

export function assertResidentCpuMirrorGuardsRecord(ctx, {
  sphParticleState,
  mlsMpmParticleState,
  sphParticleUpload = null,
  mlsMpmParticleUpload = null,
  preferWebGpu = false,
  readbackMode = ctx.FULL_READBACK_MODE,
  exactMassContinuation = false
} = {}) {
  if (!exactMassContinuation) assertSphLegacyMassPathAllowed({ sphParticleState, sphParticleUpload }, 'Resident solver continuation');
  const residentNoFullWebGpu = preferWebGpu && readbackMode === ctx.NO_FULL_READBACK_MODE;
  if (sphParticleState?.cpuStateStale && sphParticleUpload?.status !== 'webgpu-uploaded') {
    throw new Error('Stale SPH CPU mirror cannot drive an MLS-MPM resident step without the retained SPH GPU upload or an admitted readback');
  }
  if (sphParticleState?.cpuStateStale && !residentNoFullWebGpu) {
    throw new Error('Stale SPH CPU mirror requires an explicit no-full-readback WebGPU resident step or an admitted readback');
  }
  if (mlsMpmParticleState?.cpuStateStale && mlsMpmParticleUpload?.status !== 'webgpu-uploaded') {
    throw new Error('Stale MLS-MPM CPU mirror cannot drive an MLS-MPM resident step without the retained mechanics GPU upload or an admitted readback');
  }
  if (mlsMpmParticleState?.cpuStateStale && !residentNoFullWebGpu) {
    throw new Error('Stale MLS-MPM CPU mirror requires an explicit no-full-readback WebGPU resident step or an admitted readback');
  }
}

function summarizeParticlesRecord(ctx, { sourceState, sourceMechanics, nextState, nextMechanics, particleCount }) {
  let sourceMassKg = 0;
  let nextMassKg = 0;
  const sourceMomentumKgMPerS = [0, 0, 0];
  const nextMomentumKgMPerS = [0, 0, 0];
  let maxSpeedMPerS = 0;
  let maxDisplacementM = 0;
  let minVolumeRatioJ = Number.POSITIVE_INFINITY;
  let maxVolumeRatioJ = 0;

  for (let index = 0; index < particleCount; index += 1) {
    const stateOffset = index * SPH_GPU_PARTICLE_STATE_FLOATS;
    const mechanicsOffset = index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
    const m0 = sourceState[stateOffset + 3] ?? 0;
    const m1 = nextState?.[stateOffset + 3] ?? m0;
    sourceMassKg += m0;
    nextMassKg += m1;
    for (let axis = 0; axis < 3; axis += 1) {
      sourceMomentumKgMPerS[axis] += m0 * (sourceState[stateOffset + 4 + axis] ?? 0);
      nextMomentumKgMPerS[axis] += m1 * (nextState?.[stateOffset + 4 + axis] ?? 0);
    }
    const vx = nextState?.[stateOffset + 4] ?? 0;
    const vy = nextState?.[stateOffset + 5] ?? 0;
    const vz = nextState?.[stateOffset + 6] ?? 0;
    maxSpeedMPerS = Math.max(maxSpeedMPerS, Math.hypot(vx, vy, vz));
    const dx = (nextState?.[stateOffset] ?? sourceState[stateOffset]) - sourceState[stateOffset];
    const dy = (nextState?.[stateOffset + 1] ?? sourceState[stateOffset + 1]) - sourceState[stateOffset + 1];
    const dz = (nextState?.[stateOffset + 2] ?? sourceState[stateOffset + 2]) - sourceState[stateOffset + 2];
    maxDisplacementM = Math.max(maxDisplacementM, Math.hypot(dx, dy, dz));
    const j = ctx.finiteNumber(nextMechanics?.[mechanicsOffset + 18] ?? sourceMechanics?.[mechanicsOffset + 18], 1);
    minVolumeRatioJ = Math.min(minVolumeRatioJ, j);
    maxVolumeRatioJ = Math.max(maxVolumeRatioJ, j);
  }

  return {
    sourceMassKg,
    nextMassKg,
    massDeltaKg: nextMassKg - sourceMassKg,
    sourceMomentumKgMPerS,
    nextMomentumKgMPerS,
    momentumDeltaKgMPerS: nextMomentumKgMPerS.map((value, axis) => value - sourceMomentumKgMPerS[axis]),
    maxSpeedMPerS,
    maxDisplacementM,
    minVolumeRatioJ: Number.isFinite(minVolumeRatioJ) ? minVolumeRatioJ : 0,
    maxVolumeRatioJ
  };
}

function summarizeActiveGridNodes(gridUpdate) {
  const nodes = gridUpdate?.updatedGridNodes;
  const stride = gridUpdate?.gridNodeStrideFloats ?? 8;
  if (!(nodes instanceof Float32Array) || stride <= 0) return 0;
  let activeNodes = 0;
  for (let offset = 0; offset < nodes.length; offset += stride) {
    if ((nodes[offset] ?? 0) > 0) activeNodes += 1;
  }
  return activeNodes;
}

function reactionSummaryDiagnosticsRecord(ctx, reactionStep) {
  const reactionResult = reactionStep?.result || reactionStep;
  const summary = reactionResult?.reactionSummary || null;
  const residentProductMass = ctx.residentProductMassFromReactionStep(reactionStep);
  return {
    reactionSummaryAvailable: Boolean(summary?.reactionSummaryAvailable),
    reactionSummaryStatus: summary?.status || reactionResult?.reactionSummaryStatus || (reactionResult ? 'not-run' : 'not-required'),
    reactionSummaryReadbackMode: summary?.readbackMode ?? null,
    reactionSummaryReadbackByteLength: summary?.compactReadbackByteLength ?? 0,
    reactionSummaryReductionStrategy: summary?.reductionStrategy ?? null,
    reactionVisibleProductMassKg: summary?.visibleProductMassKg ?? null,
    reactionVisibleGasProductMassKg: summary?.visibleGasProductMassKg ?? null,
    reactionOutputGasPhaseMassKg: summary?.outputGasPhaseMassKg ?? null,
    reactionChangedMaterialCount: summary?.changedMaterialCount ?? null,
    reactionChangedMassCount: summary?.changedMassCount ?? null,
    reactionCanonicalEventCount: summary?.canonicalReactionEventCount ?? null,
    reactionPlacedEventCount:
      summary?.productPlacementProvenance?.placedReactionEventCount ?? null,
    reactionConsumedReactantMassKg: summary?.consumedReactantMassKg ?? null,
    reactionExpectedProductMassKg: summary?.expectedProductMassKg ?? null,
    reactionRawProductMassKg: summary?.rawProductMassKg ?? null,
    reactionLedgerVisibleProductMassKg: summary?.ledgerVisibleProductMassKg ?? null,
    reactionLedgerUnplacedProductMassKg: summary?.ledgerUnplacedProductMassKg ?? null,
    reactionLedgerGasProductMassKg: summary?.ledgerGasProductMassKg ?? null,
    reactionLedgerVisibleGasProductMassKg: summary?.ledgerVisibleGasProductMassKg ?? null,
    reactionLedgerUnplacedGasProductMassKg: summary?.ledgerUnplacedGasProductMassKg ?? null,
    reactionSealedBoxGasProductMoles: summary?.sealedBoxGasProductMoles ?? null,
    reactionHeatJ: summary?.reactionHeatJ ?? null,
    reactionLedgerMassResidualKg: summary?.ledgerMassResidualKg ?? null,
    reactionLedgerReadyEventCount: summary?.ledgerReadyEventCount ?? null,
    reactionLedgerProblemEventCount: summary?.ledgerProblemEventCount ?? null,
    reactionProposalMutualPairCount: summary?.proposalMutualPairCount ?? null,
    reactionProposalNeighborMode: reactionResult?.reactionProposalNeighborMode ?? null,
    reactionCanonicalSpatialDiscovery:
      reactionResult?.canonicalSpatialReactionDiscovery === true,
    reactionCanonicalSpatialDiscoveryStatus:
      reactionResult?.canonicalSpatialReactionDiscoveryStatus ?? null,
    reactionCanonicalSpatialDiscoveryGenerationId:
      reactionResult?.canonicalSpatialReactionDiscoveryGenerationId ?? null,
    reactionCanonicalSpatialDiscoveryConsumerId:
      reactionResult?.canonicalSpatialReactionDiscoveryConsumerId ?? null,
    reactionCanonicalSpatialDiscoveryProposalPipelineDispatchCount:
      reactionResult?.canonicalSpatialReactionDiscoveryProposalPipelineDispatchCount ?? null,
    reactionCanonicalSpatialDiscoveryPrivateParticleBinDispatchCount:
      reactionResult?.canonicalSpatialReactionDiscoveryPrivateParticleBinDispatchCount ?? null,
    reactionLegacyPrivateSpatialBuildCount:
      reactionResult?.legacyPrivateSpatialBuildCount ?? null,
    reactionLegacyFixedCandidateBuildCount:
      reactionResult?.legacyFixedCandidateBuildCount ?? null,
    reactionLegacyExhaustiveTraversalCount:
      reactionResult?.legacyExhaustiveTraversalCount ?? null,
    reactionParticleBinGridSchema: reactionResult?.reactionParticleBinGridSchema ?? null,
    reactionParticleBinGridStatus: reactionResult?.reactionParticleBinGridStatus ?? null,
    reactionParticleBinGridReason: reactionResult?.reactionParticleBinGridReason ?? null,
    reactionParticleBinGridEnabled: reactionResult?.reactionParticleBinGridEnabled === true,
    reactionParticleBinGridBoundsSource: reactionResult?.reactionParticleBinGridBoundsSource ?? null,
    reactionParticleBinGridDims: reactionResult?.reactionParticleBinGridDims
      ? [...reactionResult.reactionParticleBinGridDims]
      : null,
    reactionParticleBinGridCellCount: reactionResult?.reactionParticleBinGridCellCount ?? 0,
    reactionParticleBinGridCellSizeM: reactionResult?.reactionParticleBinGridCellSizeM ?? 0,
    reactionParticleBinGridBinCapacity: reactionResult?.reactionParticleBinGridBinCapacity ?? 0,
    reactionParticleBinGridAverageOccupancy: reactionResult?.reactionParticleBinGridAverageOccupancy ?? 0,
    reactionParticleBinGridEstimatedOverflowRisk: reactionResult?.reactionParticleBinGridEstimatedOverflowRisk === true,
    reactionParticleBinGridIndexBufferByteLength: reactionResult?.reactionParticleBinGridIndexBufferByteLength ?? 0,
    reactionParticleBinGridMaxContactRadiusM: reactionResult?.reactionParticleBinGridMaxContactRadiusM ?? 0,
    reactionParticleBinOverflowStatus: reactionResult?.reactionParticleBinOverflowStatus ?? null,
    reactionParticleBinOverflowCount: reactionResult?.reactionParticleBinOverflowCount ?? null,
    reactionParticleBinOverflowMetadataReadbackRequested:
      reactionResult?.reactionParticleBinOverflowMetadataReadbackRequested === true,
    reactionCompactLedgerAvailable: summary?.compactLedgerAvailable ?? false,
    reactionProductInventoryCount: summary?.productInventoryCount ?? 0,
    reactionProductInventoryReadbackByteLength: summary?.productInventoryReadbackByteLength ?? 0,
    reactionProductEventRowCount: summary?.productEventRowCount ?? 0,
    reactionProductEventActiveEventCount: summary?.productEventActiveEventCount ?? 0,
    reactionProductEventReadbackByteLength: summary?.productEventReadbackByteLength ?? 0,
    reactionProductEventBufferByteLength: summary?.productEventBufferByteLength ?? 0,
    reactionProductEventBufferRetained: summary?.productEventBufferRetained ?? false,
    reactionProductPlacementProvenanceStatus:
      summary?.productPlacementProvenance?.status
      ?? summary?.productPlacementProvenanceStatus
      ?? null,
    reactionProductPlacementProvenanceReadbackByteLength:
      summary?.productPlacementProvenanceReadbackByteLength ?? 0,
    reactionProductPlacementAccumulatorByteLength:
      summary?.productPlacementAccumulatorByteLength ?? 0,
    reactionProductPlacementReadbackCadence:
      summary?.productPlacementReadbackCadence ?? null,
    reactionProductPlacementProvenance: summary?.productPlacementProvenance
      ? {
          ...summary.productPlacementProvenance,
          records: (summary.productPlacementProvenance.records || []).map((row) => ({ ...row })),
          byMaterial: Object.fromEntries(
            Object.entries(summary.productPlacementProvenance.byMaterial || {})
              .map(([key, row]) => [key, {
                ...row,
                productTermIndices: [...(row.productTermIndices || [])]
              }])
          )
        }
      : null,
    reactionResidentProductMassStatus: residentProductMass?.status ?? null,
    reactionResidentProductMassBufferRetained: residentProductMass?.productEventBufferRetained ?? false,
    reactionResidentProductMassBufferByteLength: residentProductMass?.productEventBufferByteLength ?? 0,
    reactionResidentProductMassProductEventRowCount: residentProductMass?.productEventRowCount ?? 0,
    reactionResidentProductMassUnplacedProductMassKg: residentProductMass?.unplacedProductMassKg ?? null,
    reactionResidentProductMassUnplacedGasProductMassKg: residentProductMass?.unplacedGasProductMassKg ?? null,
    reactionResidentProductMassEosCouplingStatus: residentProductMass?.eosCouplingStatus ?? null,
    reactionProductInventory: summary?.productInventory
      ? {
          ...summary.productInventory,
          records: Array.isArray(summary.productInventory.records)
            ? summary.productInventory.records.map((row) => ({ ...row }))
            : [],
          byMaterial: Object.fromEntries(
            Object.entries(summary.productInventory.byMaterial || {})
              .map(([key, row]) => [key, { ...row, productTermIndices: [...(row.productTermIndices || [])] }])
          )
        }
      : null,
    reactionAtomResidualCount: summary?.atomResidualCount ?? 0,
    reactionAtomResidualReadbackByteLength: summary?.atomResidualReadbackByteLength ?? 0,
    reactionAtomResidualSummary: summary?.atomResidualSummary
      ? {
          ...summary.atomResidualSummary,
          records: Array.isArray(summary.atomResidualSummary.records)
            ? summary.atomResidualSummary.records.map((row) => ({ ...row }))
            : [],
          atomResidualMolByZ: { ...(summary.atomResidualSummary.atomResidualMolByZ || {}) }
        }
      : null,
    reactionStrictGateStatus: summary?.strictReactionGate?.status ?? null,
    reactionStrictGateBlockers: Array.isArray(summary?.strictReactionGate?.blockers)
      ? [...summary.strictReactionGate.blockers]
      : [],
    reactionStrictGate: summary?.strictReactionGate
      ? {
          ...summary.strictReactionGate,
          blockers: [...(summary.strictReactionGate.blockers || [])],
          warnings: [...(summary.strictReactionGate.warnings || [])],
          provisionalEnergetics: (summary.strictReactionGate.provisionalEnergetics || []).map((row) => ({ ...row }))
        }
      : null,
    reactionGasSpeciesLedgerCount: summary?.gasSpeciesLedgerCount ?? 0,
    reactionGasSpeciesReadbackByteLength: summary?.gasSpeciesReadbackByteLength ?? 0,
    reactionGasSpeciesLedger: summary?.gasSpeciesLedger
      ? {
          ...summary.gasSpeciesLedger,
          records: Array.isArray(summary.gasSpeciesLedger.records)
            ? summary.gasSpeciesLedger.records.map((row) => ({ ...row }))
            : [],
          bySpecies: Object.fromEntries(
            Object.entries(summary.gasSpeciesLedger.bySpecies || {})
              .map(([key, row]) => [key, { ...row, gasProductIndices: [...(row.gasProductIndices || [])] }])
          )
        }
      : null,
    reactionSummaryVisibleOnly: summary?.visibleOnly ?? null,
    reactionSummaryUnplacedProductInventoryIncluded: summary?.unplacedProductInventoryIncluded ?? null
  };
}

function pressureInterfaceGridForceDiagnostics(gridUpdate) {
  return {
    pressureInterfaceForceSolverSchema: gridUpdate?.pressureInterfaceForceSolverSchema ?? null,
    pressureInterfaceForceSolverStatus: gridUpdate?.pressureInterfaceForceSolverStatus ?? null,
    pressureInterfaceForceCouplingStatus: gridUpdate?.pressureInterfaceForceCouplingStatus ?? null,
    pressureInterfaceForceApplicationStatus: gridUpdate?.pressureInterfaceForceApplicationStatus ?? null,
    pressureInterfaceGridForceAdmissionSchema: gridUpdate?.pressureInterfaceGridForceAdmissionSchema ?? null,
    pressureInterfaceGridForceAdmissionStatus: gridUpdate?.pressureInterfaceGridForceAdmissionStatus ?? null,
    pressureInterfaceGridForceAdmissionApproved: gridUpdate?.pressureInterfaceGridForceAdmissionApproved ?? false,
    pressureInterfaceGridForceAdmissionDescriptorStatus: gridUpdate?.pressureInterfaceGridForceAdmissionDescriptorStatus ?? null,
    pressureInterfaceGridForceAdmissionSourceHotBufferKey: gridUpdate?.pressureInterfaceGridForceAdmissionSourceHotBufferKey ?? null,
    pressureInterfaceForceRowCount: gridUpdate?.pressureInterfaceForceRowCount ?? 0,
    pressureInterfaceAppliedImpulseNSeconds: [...(gridUpdate?.pressureInterfaceAppliedImpulseNSeconds ?? [0, 0, 0])],
    pressureInterfaceAppliedImpulseMagnitudeNSeconds: gridUpdate?.pressureInterfaceAppliedImpulseMagnitudeNSeconds ?? 0,
    pressureInterfaceAppliedImpulseSource: gridUpdate?.pressureInterfaceAppliedImpulseSource ?? null,
    pressureInterfaceImpulseProofStatus: gridUpdate?.pressureInterfaceImpulseProofStatus ?? null,
    pressureInterfaceForceConsumerStatus: gridUpdate?.pressureInterfaceForceConsumerStatus ?? null
  };
}

function wallBarrierContactDiagnostics(gridUpdate) {
  return {
    wallBarrierContactSchema: gridUpdate?.wallBarrierContactSchema ?? null,
    wallBarrierContactStatus: gridUpdate?.wallBarrierContactStatus ?? null,
    wallBarrierContactMode: gridUpdate?.wallBarrierContactMode ?? null,
    wallBarrierElasticStiffnessNPerM: gridUpdate?.wallBarrierElasticStiffnessNPerM ?? 0,
    wallBarrierElasticStiffnessSource: gridUpdate?.wallBarrierElasticStiffnessSource ?? null,
    wallBarrierContactMaterialPolicySchema: gridUpdate?.wallBarrierContactMaterialPolicySchema ?? null,
    wallBarrierContactMaterialPolicyStatus: gridUpdate?.wallBarrierContactMaterialPolicyStatus ?? null,
    wallBarrierContactMaterialPolicySource: gridUpdate?.wallBarrierContactMaterialPolicySource ?? null,
    wallBarrierContactAlgorithmRowsSchema: gridUpdate?.wallBarrierContactAlgorithmRowsSchema ?? null,
    wallBarrierContactAlgorithmRowStatus: gridUpdate?.wallBarrierContactAlgorithmRowStatus ?? null,
    wallBarrierContactAlgorithmPairKey: gridUpdate?.wallBarrierContactAlgorithmPairKey ?? null,
    wallBarrierContactAlgorithmMaterials: gridUpdate?.wallBarrierContactAlgorithmMaterials ?? [],
    wallBarrierContactAlgorithmPhases: gridUpdate?.wallBarrierContactAlgorithmPhases ?? [],
    wallBarrierContactAlgorithmNormalStiffnessPa: gridUpdate?.wallBarrierContactAlgorithmNormalStiffnessPa ?? 0,
    wallBarrierContactScale: gridUpdate?.wallBarrierContactScale ?? 0,
    wallBarrierMinGapM: gridUpdate?.wallBarrierMinGapM ?? 0,
    wallBarrierContactNodeCount: gridUpdate?.wallBarrierContactNodeCount ?? 0,
    wallBarrierContactMaxResponseAlpha: gridUpdate?.wallBarrierContactMaxResponseAlpha ?? 0,
    wallBarrierContactMaxNormalStiffness: gridUpdate?.wallBarrierContactMaxNormalStiffness ?? 0,
    wallBarrierContactTotalVelocityCorrectionMPerS: gridUpdate?.wallBarrierContactTotalVelocityCorrectionMPerS ?? 0,
    wallBarrierContactMaxVelocityCorrectionMPerS: gridUpdate?.wallBarrierContactMaxVelocityCorrectionMPerS ?? 0
  };
}

function residentDispatchTopologyDiagnostics({
  dispatchTopology = null,
  p2gGridProjection = null,
  gridUpdate = null,
  g2pReconstruction = null
} = {}) {
  const resolved = dispatchTopology
    || p2gGridProjection?.residentDispatchTopology
    || gridUpdate?.residentDispatchTopology
    || g2pReconstruction?.residentDispatchTopology
    || null;
  return {
    dispatchTopology: resolved,
    dispatchTopologyStatus: resolved?.status || null,
    dispatchTopologySchema: resolved?.schema || null,
    p2gBackendPolicy: resolved?.p2gBackendPolicy || null,
    p2gBackendPolicyStatus: resolved?.p2gBackendPolicyStatus || null,
    p2gBackendRequested: resolved?.p2gBackendRequested || null,
    p2gBackendEffective: resolved?.p2gBackendEffective || null,
    p2gBackendFallbackReason: resolved?.p2gBackendFallbackReason || null,
    cpuParticleLoopInHotPath: resolved?.cpuParticleLoopInHotPath ?? null,
    particleParallelStages: [...(resolved?.particleParallelStages || [])],
    gridParallelStages: [...(resolved?.gridParallelStages || [])],
    dispatchesPerSubstep: resolved?.dispatchesPerSubstep ?? null,
    totalDispatches: resolved?.totalDispatches ?? null,
    workgroupsPerSubstep: resolved?.workgroupsPerSubstep ?? null,
    totalWorkgroups: resolved?.totalWorkgroups ?? null,
    p2gDispatchTopology: p2gGridProjection?.dispatchTopology || resolved?.p2g || null,
    p2gFinalizeDispatchTopology: resolved?.p2gFinalize || null,
    gridUpdateDispatchTopology: gridUpdate?.dispatchTopology || resolved?.gridUpdate || null,
    g2pDispatchTopology: g2pReconstruction?.dispatchTopology || resolved?.g2p || null
  };
}

function residentParticleScaleStabilityDiagnosticsRecord(ctx, {
  g2pReconstruction,
  compactGpuSummary = null,
  readbackMode = ctx.FULL_READBACK_MODE
} = {}) {
  const g2pStability = g2pReconstruction?.particleScaleStability || null;
  const status = g2pStability?.status || (readbackMode === ctx.NO_FULL_READBACK_MODE
    ? 'gpu-g2p-cap-policy-applied-in-shader'
    : 'particle-scale-bounded');
  return {
    particleScaleStability: g2pStability,
    particleScaleStabilitySchema: g2pStability?.schema || ctx.ULG_MLS_MPM_G2P_PARTICLE_SCALE_STABILITY_SCHEMA,
    particleScaleStabilityStatus: status,
    particleScalePolicySource: g2pStability?.source || null,
    particleScalePolicyAppliedInG2p: g2pStability?.policyAppliedInG2p === true,
    particleScalePolicyAppliedInShader: g2pStability?.policyAppliedInShader === true,
    particleScaleMaxRadiusGrowthRatioAllowed: g2pStability?.maxRadiusGrowthRatioAllowed
      ?? ctx.MLS_MPM_G2P_MAX_RADIUS_GROWTH_RATIO,
    particleScaleMaxVolumeRatioJAllowed: g2pStability?.maxVolumeRatioJAllowed
      ?? ctx.MLS_MPM_G2P_MAX_VOLUME_RATIO_J,
    particleScaleCapCountKnown: g2pStability?.capCountKnown === true,
    particleScaleCapCount: g2pStability?.capCount ?? null,
    particleScaleInvalidCountKnown: g2pStability?.invalidCountKnown === true,
    particleScaleInvalidCount: g2pStability?.invalidCount ?? null,
    particleScaleMaxRawVolumeRatioJ: g2pStability?.maxRawVolumeRatioJ ?? null,
    particleScaleMaxEffectiveVolumeRatioJ: g2pStability?.maxEffectiveVolumeRatioJ
      ?? compactGpuSummary?.maxVolumeRatioJ
      ?? null,
    particleScaleMinEffectiveVolumeRatioJ: g2pStability?.minEffectiveVolumeRatioJ
      ?? compactGpuSummary?.minVolumeRatioJ
      ?? null,
    particleScaleCappedSamples: [...(g2pStability?.cappedSamples || [])]
  };
}

export function compactMlsMpmResidentStepDiagnosticsRecord(ctx, {
  sphParticleState,
  mlsMpmParticleState,
  p2gGridProjection,
  gridUpdate,
  g2pReconstruction,
  schroederFarForceDeltaFusion = null,
  thermalStep = null,
  reactionStep = null,
  mechanicsRefreshStep = null,
  phaseCarrierTransferStep = null,
  compactGpuSummary = null,
  readbackMode = ctx.FULL_READBACK_MODE,
  dispatchTopology = null
} = {}) {
  assertPackedInputs({ sphParticleState, mlsMpmParticleState });
  const reactionSummary = reactionSummaryDiagnosticsRecord(ctx, reactionStep);
  const pressureInterfaceGridForce = pressureInterfaceGridForceDiagnostics(gridUpdate);
  const wallBarrierContact = wallBarrierContactDiagnostics(gridUpdate);
  const topologyDiagnostics = residentDispatchTopologyDiagnostics({
    dispatchTopology,
    p2gGridProjection,
    gridUpdate,
    g2pReconstruction
  });
  const particleScaleStability = residentParticleScaleStabilityDiagnosticsRecord(ctx, {
    g2pReconstruction,
    compactGpuSummary,
    readbackMode
  });
  const schroederFarForceDiagnostics = {
    schroederFarForceDeltaFusionStatus: schroederFarForceDeltaFusion?.status ?? null,
    schroederFarForceDeltaFusionVelocityDeltaStatus:
      schroederFarForceDeltaFusion?.velocityDeltaFusionStatus ?? null,
    schroederFarForceDeltaFusionStateMutationStatus:
      schroederFarForceDeltaFusion?.stateMutationStatus ?? null,
    schroederFarForceDeltaFusionStateAuthorityStatus:
      schroederFarForceDeltaFusion?.stateAuthorityStatus ?? null,
    schroederFarForceDeltaFusionRowCount:
      schroederFarForceDeltaFusion?.forceApplicationRowCount ?? 0,
    schroederFarForceDeltaFusionStateBufferRetained:
      Boolean(schroederFarForceDeltaFusion?.stateBuffer || schroederFarForceDeltaFusion?.outputStateBuffer),
    schroederFarForceDeltaFusionReadbackMode:
      schroederFarForceDeltaFusion?.readbackMode ?? null
  };
  if (compactGpuSummary?.compactGpuSummaryAvailable) {
    return {
      particleCount: compactGpuSummary.particleCount,
      gridNodeCount: compactGpuSummary.gridNodeCount,
      activeGridNodeCount: compactGpuSummary.activeGridNodeCount,
      sourceMassKg: compactGpuSummary.sourceMassKg,
      nextMassKg: compactGpuSummary.nextMassKg,
      massDeltaKg: compactGpuSummary.massDeltaKg,
      sourceMomentumKgMPerS: compactGpuSummary.sourceMomentumKgMPerS,
      nextMomentumKgMPerS: compactGpuSummary.nextMomentumKgMPerS,
      momentumDeltaKgMPerS: compactGpuSummary.momentumDeltaKgMPerS,
      sourceCenterOfMassM: compactGpuSummary.sourceCenterOfMassM,
      nextCenterOfMassM: compactGpuSummary.nextCenterOfMassM,
      centerOfMassDeltaM: compactGpuSummary.centerOfMassDeltaM,
      sourcePositionBoundsM: compactGpuSummary.sourcePositionBoundsM,
      nextPositionBoundsM: compactGpuSummary.nextPositionBoundsM,
      cohortDiagnostics: compactGpuSummary.cohortDiagnostics ?? null,
      cohortSummaryAvailable: compactGpuSummary.cohortSummaryAvailable ?? false,
      maxSpeedMPerS: compactGpuSummary.maxSpeedMPerS,
      maxDisplacementM: compactGpuSummary.maxDisplacementM,
      minVolumeRatioJ: compactGpuSummary.minVolumeRatioJ,
      maxVolumeRatioJ: compactGpuSummary.maxVolumeRatioJ,
      phaseMassKg: compactGpuSummary.phaseMassKg,
      residentPhaseGasSpeciesSummary:
        compactGpuSummary.residentPhaseGasSpeciesSummary ?? null,
      temperatureMassWeightedMeanK: compactGpuSummary.temperatureMassWeightedMeanK,
      minTemperatureK: compactGpuSummary.minTemperatureK,
      maxTemperatureK: compactGpuSummary.maxTemperatureK,
      thermalReadyCount: compactGpuSummary.thermalReadyCount,
      thermalProblemCount: compactGpuSummary.thermalProblemCount,
      finiteTemperatureCount: compactGpuSummary.finiteTemperatureCount,
      phaseMassTotalKg: compactGpuSummary.phaseMassTotalKg,
      thermalPhaseSummaryAvailable: compactGpuSummary.thermalPhaseSummaryAvailable,
      thermalSummaryStatus: compactGpuSummary.thermalSummaryStatus,
      readbackMode,
      compactGpuSummaryAvailable: true,
      compactGpuSummaryStatus: compactGpuSummary.status,
      compactGpuSummaryReadbackMode: compactGpuSummary.readbackMode,
      compactSummaryScope: compactGpuSummary.summaryScope ?? null,
      activeGridNodeCountAvailable: compactGpuSummary.activeGridNodeCountAvailable ?? null,
      activeGridNodeSummaryStatus: compactGpuSummary.activeGridNodeSummaryStatus ?? null,
      gridNodeScanCount: compactGpuSummary.gridNodeScanCount ?? null,
      gridNodeScanSkipped: compactGpuSummary.gridNodeScanSkipped === true,
      compactReadbackByteLength: compactGpuSummary.compactReadbackByteLength ?? 0,
      compactSummaryReductionStrategy: compactGpuSummary.reductionStrategy ?? null,
      compactSummaryTiming: compactGpuSummary.timing ?? null,
      compactSummaryMapAsyncWaitMs: compactGpuSummary.mapAsyncWaitMs ?? compactGpuSummary.timing?.mapAsyncWaitMs ?? null,
      compactSummaryQueueFenceAttribution: compactGpuSummary.queueFenceAttribution ?? compactGpuSummary.timing?.queueFenceAttribution ?? null,
      activeGridDispatchPlanStatus: compactGpuSummary.activeGridDispatchPlan?.status ?? null,
      activeGridDispatchPlanSource: compactGpuSummary.activeGridDispatchPlan?.source ?? null,
      activeGridDispatchPlanDispatchArgsBufferRetained: compactGpuSummary.activeGridDispatchPlan?.dispatchArgsBufferRetained ?? false,
      activeGridDispatchPlanDispatchArgsBufferByteLength: compactGpuSummary.activeGridDispatchPlan?.dispatchArgsBufferByteLength ?? 0,
      activeGridDispatchPlanMetadataBufferRetained: compactGpuSummary.activeGridDispatchPlan?.metadataBufferRetained ?? false,
      activeGridDispatchPlanMetadataBufferByteLength: compactGpuSummary.activeGridDispatchPlan?.metadataBufferByteLength ?? 0,
      ...schroederFarForceDiagnostics,
      ...topologyDiagnostics,
      ...particleScaleStability,
      ...pressureInterfaceGridForce,
      ...wallBarrierContact,
      ...reactionSummary,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }
  if (readbackMode === ctx.NO_FULL_READBACK_MODE) {
    return {
      particleCount: sphParticleState.particleCount,
      gridNodeCount: gridUpdate?.gridNodeCount ?? p2gGridProjection?.gridNodeCount ?? 0,
      activeGridNodeCount: null,
      sourceMassKg: null,
      nextMassKg: null,
      massDeltaKg: null,
      sourceMomentumKgMPerS: null,
      nextMomentumKgMPerS: null,
      momentumDeltaKgMPerS: null,
      sourceCenterOfMassM: null,
      nextCenterOfMassM: null,
      centerOfMassDeltaM: null,
      sourcePositionBoundsM: null,
      nextPositionBoundsM: null,
      maxSpeedMPerS: null,
      maxDisplacementM: null,
      minVolumeRatioJ: null,
      maxVolumeRatioJ: null,
      phaseMassKg: null,
      residentPhaseGasSpeciesSummary: null,
      temperatureMassWeightedMeanK: null,
      minTemperatureK: null,
      maxTemperatureK: null,
      thermalReadyCount: null,
      thermalProblemCount: null,
      finiteTemperatureCount: null,
      phaseMassTotalKg: null,
      thermalPhaseSummaryAvailable: false,
      thermalSummaryStatus: compactGpuSummary?.thermalSummaryStatus ?? null,
      readbackMode,
      compactGpuSummaryAvailable: false,
      compactGpuSummaryStatus: compactGpuSummary?.status ?? 'not-run',
      compactGpuSummaryReason: compactGpuSummary?.reason ?? null,
      compactGpuSummaryReadbackMode: compactGpuSummary?.readbackMode ?? null,
      compactSummaryScope: compactGpuSummary?.summaryScope ?? null,
      activeGridNodeCountAvailable: compactGpuSummary?.activeGridNodeCountAvailable ?? null,
      activeGridNodeSummaryStatus: compactGpuSummary?.activeGridNodeSummaryStatus ?? null,
      gridNodeScanCount: compactGpuSummary?.gridNodeScanCount ?? null,
      gridNodeScanSkipped: compactGpuSummary?.gridNodeScanSkipped === true,
      compactReadbackByteLength: compactGpuSummary?.compactReadbackByteLength ?? 0,
      compactSummaryReductionStrategy: compactGpuSummary?.reductionStrategy ?? null,
      compactSummaryTiming: compactGpuSummary?.timing ?? null,
      compactSummaryMapAsyncWaitMs: compactGpuSummary?.mapAsyncWaitMs ?? compactGpuSummary?.timing?.mapAsyncWaitMs ?? null,
      compactSummaryQueueFenceAttribution: compactGpuSummary?.queueFenceAttribution ?? compactGpuSummary?.timing?.queueFenceAttribution ?? null,
      activeGridDispatchPlanStatus: compactGpuSummary?.activeGridDispatchPlan?.status ?? null,
      activeGridDispatchPlanSource: compactGpuSummary?.activeGridDispatchPlan?.source ?? null,
      activeGridDispatchPlanDispatchArgsBufferRetained: compactGpuSummary?.activeGridDispatchPlan?.dispatchArgsBufferRetained ?? false,
      activeGridDispatchPlanDispatchArgsBufferByteLength: compactGpuSummary?.activeGridDispatchPlan?.dispatchArgsBufferByteLength ?? 0,
      activeGridDispatchPlanMetadataBufferRetained: compactGpuSummary?.activeGridDispatchPlan?.metadataBufferRetained ?? false,
      activeGridDispatchPlanMetadataBufferByteLength: compactGpuSummary?.activeGridDispatchPlan?.metadataBufferByteLength ?? 0,
      ...schroederFarForceDiagnostics,
      ...topologyDiagnostics,
      ...particleScaleStability,
      ...pressureInterfaceGridForce,
      ...wallBarrierContact,
      ...reactionSummary,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    };
  }
  const farForceResult = schroederFarForceDeltaFusion?.result
    || schroederFarForceDeltaFusion;
  const thermalResult = thermalStep?.result || thermalStep;
  const reactionResult = reactionStep?.result || reactionStep;
  const mechanicsRefreshResult = mechanicsRefreshStep?.result
    || mechanicsRefreshStep;
  const phaseCarrierTransferResult = phaseCarrierTransferStep?.result
    || phaseCarrierTransferStep;
  const particleSummary = summarizeParticlesRecord(ctx, {
    sourceState: sphParticleState.state,
    sourceMechanics: mlsMpmParticleState.mechanics,
    nextState: phaseCarrierTransferResult?.state?.length
      ? phaseCarrierTransferResult.state
      : (reactionResult?.state?.length
          ? reactionResult.state
          : (thermalResult?.state?.length
              ? thermalResult.state
              : (farForceResult?.state?.length
                  ? farForceResult.state
                  : g2pReconstruction?.state))),
    nextMechanics: mechanicsRefreshResult?.mechanics?.length
      ? mechanicsRefreshResult.mechanics
      : (phaseCarrierTransferResult?.mechanics?.length
          ? phaseCarrierTransferResult.mechanics
          : (reactionResult?.mechanics?.length
              ? reactionResult.mechanics
              : g2pReconstruction?.mechanics)),
    particleCount: sphParticleState.particleCount
  });
  return {
    particleCount: sphParticleState.particleCount,
    gridNodeCount: gridUpdate?.gridNodeCount ?? p2gGridProjection?.gridNodeCount ?? 0,
    activeGridNodeCount: summarizeActiveGridNodes(gridUpdate),
    ...particleSummary,
    phaseMassKg: null,
    residentPhaseGasSpeciesSummary: null,
    temperatureMassWeightedMeanK: null,
    minTemperatureK: null,
    maxTemperatureK: null,
    thermalReadyCount: null,
    thermalProblemCount: null,
    finiteTemperatureCount: null,
    phaseMassTotalKg: null,
    thermalPhaseSummaryAvailable: false,
    thermalSummaryStatus: compactGpuSummary?.thermalSummaryStatus ?? null,
    readbackMode,
    compactGpuSummaryAvailable: false,
    compactGpuSummaryStatus: compactGpuSummary?.status ?? 'not-run',
    compactGpuSummaryReason: compactGpuSummary?.reason ?? null,
    compactGpuSummaryReadbackMode: compactGpuSummary?.readbackMode ?? null,
    compactSummaryScope: compactGpuSummary?.summaryScope ?? null,
    activeGridNodeCountAvailable: compactGpuSummary?.activeGridNodeCountAvailable ?? null,
    activeGridNodeSummaryStatus: compactGpuSummary?.activeGridNodeSummaryStatus ?? null,
    gridNodeScanCount: compactGpuSummary?.gridNodeScanCount ?? null,
    gridNodeScanSkipped: compactGpuSummary?.gridNodeScanSkipped === true,
    compactReadbackByteLength: compactGpuSummary?.compactReadbackByteLength ?? 0,
    compactSummaryReductionStrategy: compactGpuSummary?.reductionStrategy ?? null,
    compactSummaryTiming: compactGpuSummary?.timing ?? null,
    compactSummaryMapAsyncWaitMs: compactGpuSummary?.mapAsyncWaitMs ?? compactGpuSummary?.timing?.mapAsyncWaitMs ?? null,
    compactSummaryQueueFenceAttribution: compactGpuSummary?.queueFenceAttribution ?? compactGpuSummary?.timing?.queueFenceAttribution ?? null,
    activeGridDispatchPlanStatus: compactGpuSummary?.activeGridDispatchPlan?.status ?? null,
    activeGridDispatchPlanSource: compactGpuSummary?.activeGridDispatchPlan?.source ?? null,
    activeGridDispatchPlanDispatchArgsBufferRetained: compactGpuSummary?.activeGridDispatchPlan?.dispatchArgsBufferRetained ?? false,
    activeGridDispatchPlanDispatchArgsBufferByteLength: compactGpuSummary?.activeGridDispatchPlan?.dispatchArgsBufferByteLength ?? 0,
    activeGridDispatchPlanMetadataBufferRetained: compactGpuSummary?.activeGridDispatchPlan?.metadataBufferRetained ?? false,
    activeGridDispatchPlanMetadataBufferByteLength: compactGpuSummary?.activeGridDispatchPlan?.metadataBufferByteLength ?? 0,
    ...schroederFarForceDiagnostics,
    ...topologyDiagnostics,
    ...particleScaleStability,
    ...pressureInterfaceGridForce,
    ...wallBarrierContact,
    ...reactionSummary,
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

export function stageStatus(stage) {
  return stage?.webgpuStatus?.status || stage?.status || 'missing';
}

export function executionBackend(stages) {
  const backends = stages.map((stage) => stage?.backend || 'missing');
  if (backends.every((backend) => backend === 'webgpu')) return 'webgpu';
  if (backends.every((backend) => backend === 'cpu-reference')) return 'cpu-reference';
  return 'mixed-fallback';
}

export function hasRetainedStageBuffers({ p2gGridProjection, gridUpdate }) {
  const retainedDenseGrid = Boolean(
    (p2gGridProjection?.gpuResult?.gridBuffer || p2gGridProjection?.gridBuffer)
    && (gridUpdate?.gpuResult?.updatedGridBuffer || gridUpdate?.updatedGridBuffer)
  );
  if (retainedDenseGrid) return true;
  const fieldExecution = p2gGridProjection?.mechanicsFieldViewExecution ?? null;
  const fieldBuffer = p2gGridProjection?.mechanicsFieldViewBuffer ?? null;
  if (!fieldExecution || !fieldBuffer) return false;
  const sourceProjection = gridUpdate?.sourceProjection ?? null;
  const sourceProjectionMatches = sourceProjection === p2gGridProjection
    || Boolean(
      sourceProjection?.backend === 'webgpu'
      && sourceProjection.mechanicsFieldViewEnabled === true
      && sourceProjection.mechanicsFieldViewExecution === fieldExecution
      && sourceProjection.mechanicsFieldViewBuffer === fieldBuffer
      && sourceProjection.mechanicsFieldMutationOutputOrdinal
        === p2gGridProjection.mechanicsFieldMutationOutputOrdinal
      && sourceProjection.mechanicsFieldMutationOutputStateEncoding
        === p2gGridProjection.mechanicsFieldMutationOutputStateEncoding
    );
  try {
    return Boolean(
      p2gGridProjection?.backend === 'webgpu'
      && gridUpdate?.backend === 'webgpu'
      && p2gGridProjection?.mechanicsFieldViewEnabled === true
      && gridUpdate?.mechanicsFieldViewEnabled === true
      && gridUpdate.mechanicsFieldViewExecution === fieldExecution
      && gridUpdate.mechanicsFieldViewBuffer === fieldBuffer
      && sourceProjectionMatches
      && p2gGridProjection.gridBuffer == null
      && gridUpdate.updatedGridBuffer == null
      && p2gGridProjection.denseGridAuthoritative === false
      && gridUpdate.denseGridAuthoritative === false
      && p2gGridProjection.gridStateAuthority
        === 'schroeder-spatial-mechanics-field-view-v1'
      && gridUpdate.gridStateAuthority
        === 'schroeder-spatial-mechanics-field-view-v1'
      && Number(p2gGridProjection.mechanicsFieldViewByteLength) > 0
      && p2gGridProjection.mechanicsFieldViewByteLength
        === gridUpdate.mechanicsFieldViewByteLength
      && gridUpdate.mechanicsFieldMutationInputOrdinal
        === p2gGridProjection.mechanicsFieldMutationOutputOrdinal
      && gridUpdate.mechanicsFieldMutationOutputOrdinal
        === gridUpdate.mechanicsFieldMutationInputOrdinal + 1
      && p2gGridProjection.mechanicsFieldMutationOutputStateEncoding
        === SCHROEDER_SPATIAL_MECHANICS_FIELD_STATE_ENCODING_MASS_MOMENTUM_GRADIENT
      && gridUpdate.mechanicsFieldMutationOutputStateEncoding
        === SCHROEDER_SPATIAL_MECHANICS_FIELD_STATE_ENCODING_MASS_VELOCITY_GRADIENT
      && fieldExecution.ownerRuntime?.ownsExecution?.(fieldExecution) === true
      && fieldExecution.ownerRuntime?.isExecutionSubmitted?.(fieldExecution) === true
    );
  } catch {
    return false;
  }
}

export function retainedSchroederParticleStorageMaterializationBuffers(schroederParticleStorageMaterialization) {
  const source = schroederParticleStorageMaterialization?.result || schroederParticleStorageMaterialization;
  return {
    source,
    stateBuffer: source?.particleStateBuffer || source?.stateBuffer || source?.outputStateBuffer || null,
    thermoBuffer: source?.particleThermoBuffer || source?.thermoBuffer || source?.outputThermoBuffer || null,
    mechanicsBuffer: source?.particleMechanicsBuffer || source?.mechanicsBuffer || source?.outputMechanicsBuffer || null,
    identityBuffer: source?.particleIdentityBuffer || source?.identityBuffer || source?.outputIdentityBuffer || null,
    materializationBuffer: source?.materializationBuffer || null,
    stateBufferByteLength: source?.stateBufferByteLength ?? source?.stateByteLength ?? 0,
    thermoBufferByteLength: source?.thermoBufferByteLength ?? source?.thermoByteLength ?? 0,
    mechanicsBufferByteLength: source?.mechanicsBufferByteLength ?? source?.mechanicsByteLength ?? 0,
    identityBufferByteLength: source?.identityBufferByteLength ?? source?.identityByteLength ?? 0,
    identityStrideBytes: source?.identityStrideBytes ?? 0,
    identitySchema: source?.identitySchema ?? null,
    identityRequired: source?.identityRequired === true,
    particleIdentityMutationApproved: source?.particleIdentityMutationApproved === true,
    identityRevision: source?.identityRevision ?? null,
    renderDomainKeys: { ...(source?.renderDomainKeys || {}) },
    materializationBufferByteLength: source?.materializationBufferByteLength ?? source?.materializationByteLength ?? 0,
    destroyParticleBuffers: source?.destroyParticleBuffers || null,
    destroyMaterializationBuffer: source?.destroyMaterializationBuffer || null
  };
}

export function createSchroederParticleStorageAdoptionRecord(ctx, {
  schroederParticleStorageMaterialization = null,
  sphParticleState = null,
  mlsMpmParticleState = null
} = {}) {
  const retained = retainedSchroederParticleStorageMaterializationBuffers(
    schroederParticleStorageMaterialization
  );
  const source = retained.source;
  if (!source) return null;
  const warnings = [];
  const blockers = [];
  const identityRequired = retained.identityRequired
    || sphParticleStateRequiresExplicitIdentity(sphParticleState);
  const particleIdentityMutationApproved = retained.particleIdentityMutationApproved === true;
  const targetStateFamilies = Array.isArray(source.targetStateFamilies)
    ? [...source.targetStateFamilies]
    : [];
  const requiredTargetStateFamilies = identityRequired
    ? ctx.SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILY_NAMES
    : ctx.SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILY_NAMES.filter((family) => (
      family !== 'sph-particle-identity'
    ));
  const targetStateFamiliesAccepted = targetStateFamilies.length === 0
    ? !identityRequired
    : requiredTargetStateFamilies.every((family) => targetStateFamilies.includes(family));
  const admitted = source.particleStorageMaterializationAdmissionApproved === true
    || source.stateAuthorityStatus === 'state-manager-admitted-particle-storage-materialization-materialized';
  const submitted = source.status === 'schroeder-particle-storage-materialization-submitted'
    || source.schema === ULG_SCHROEDER_PARTICLE_STORAGE_MATERIALIZATION_EXECUTION_SCHEMA
    // Compacted storage presents the same retained-buffer interface with an
    // explicit (possibly negative) admitted count delta.
    || source.status === 'schroeder-particle-storage-compaction-submitted'
    || source.schema === ULG_SCHROEDER_PARTICLE_STORAGE_COMPACTION_EXECUTION_SCHEMA;
  const retainedParticleBuffers = source.retainedParticleBuffers !== false
    && Boolean(retained.stateBuffer && retained.thermoBuffer && retained.mechanicsBuffer);
  const stablePhaseCarrierPairsRequired = Boolean(
    ctx.phaseCarrierPlanReady(sphParticleState?.phaseCarrierPlan)
  );
  if (!admitted) blockers.push('schroeder-particle-storage-materialization-not-admitted');
  if (!submitted) blockers.push('schroeder-particle-storage-materialization-not-submitted');
  if (!targetStateFamiliesAccepted) blockers.push('schroeder-particle-storage-target-families-incomplete');
  if (!retainedParticleBuffers) blockers.push('schroeder-particle-storage-materialization-buffers-missing');
  if (stablePhaseCarrierPairsRequired) {
    blockers.push('schroeder-particle-storage-materialization-not-phase-pair-aware');
  }
  if (targetStateFamilies.length === 0) warnings.push('schroeder-particle-storage-target-families-implicit');
  const sourceParticleCount = Math.max(0, Math.round(ctx.finiteNumber(
    source.sourceParticleCount ?? sphParticleState?.particleCount,
    sphParticleState?.particleCount ?? 0
  )));
  const outputParticleCapacity = Math.max(sourceParticleCount, Math.round(ctx.finiteNumber(
    source.outputParticleCapacity ?? source.particleCapacity ?? sourceParticleCount,
    sourceParticleCount
  )));
  const identityStrideBytes = Math.max(0, Math.round(ctx.finiteNumber(
    retained.identityStrideBytes,
    0
  )));
  const identityBufferByteLength = Math.max(0, Math.round(ctx.finiteNumber(
    retained.identityBufferByteLength || retained.identityBuffer?.size,
    retained.identityBuffer?.size ?? 0
  )));
  const identitySchemaAccepted = retained.identitySchema === ULG_SPH_GPU_PARTICLE_IDENTITY_BUFFER_SCHEMA;
  const identityStrideAccepted = identityStrideBytes
    === SPH_GPU_PARTICLE_IDENTITY_UINTS * Uint32Array.BYTES_PER_ELEMENT;
  const identityCapacityAccepted = identityBufferByteLength
    >= outputParticleCapacity * SPH_GPU_PARTICLE_IDENTITY_UINTS * Uint32Array.BYTES_PER_ELEMENT;
  if (identityRequired && !retained.identityBuffer) {
    blockers.push('schroeder-particle-storage-identity-buffer-missing-for-arbitrary-domains');
  }
  if (identityRequired && !particleIdentityMutationApproved) {
    blockers.push('schroeder-particle-storage-identity-mutation-not-admitted');
  }
  if (retained.identityBuffer && !identitySchemaAccepted) {
    blockers.push('schroeder-particle-storage-identity-schema-invalid');
  }
  if (retained.identityBuffer && !identityStrideAccepted) {
    blockers.push('schroeder-particle-storage-identity-stride-invalid');
  }
  if (retained.identityBuffer && !identityCapacityAccepted) {
    blockers.push('schroeder-particle-storage-identity-capacity-incomplete');
  }
  // Capacity is buffer headroom, not live particles. The authoritative count
  // only grows past the source count through an explicitly admitted
  // split/merge count delta; without one, adoption must not claim growth.
  const admittedParticleCountDelta = Math.round(ctx.finiteNumber(
    source.admittedParticleCountDelta,
    0
  ));
  const authoritativeParticleCount = Math.min(
    outputParticleCapacity,
    Math.max(0, sourceParticleCount + admittedParticleCountDelta)
  );
  const adopted = blockers.length === 0;
  return {
    schema: ctx.ULG_SCHROEDER_PARTICLE_STORAGE_ADOPTION_SCHEMA,
    status: adopted
      ? 'schroeder-particle-storage-adopted'
      : 'schroeder-particle-storage-adoption-blocked',
    sourceSchema: source.schema || null,
    sourceStatus: source.status || null,
    backend: source.backend || 'webgpu',
    adoptionMode: adopted
      ? 'state-manager-admitted-retained-particle-buffer-swap'
      : 'fail-closed-retained-particle-buffer-observation',
    adopted,
    blockers,
    warnings,
    targetStateFamilies,
    requiredTargetStateFamilies: [...requiredTargetStateFamilies],
    targetStateFamiliesAccepted,
    particleStorageMaterializationAdmissionApproved: admitted,
    particleIdentityMutationApproved,
    retainedParticleBuffers,
    stablePhaseCarrierPairsRequired,
    retainedIdentityBuffer: Boolean(retained.identityBuffer),
    identityRequired,
    identityRevision: retained.identityRevision,
    identitySchema: retained.identitySchema,
    identitySchemaAccepted,
    identityStrideAccepted,
    identityCapacityAccepted,
    sourceParticleCount,
    outputParticleCapacity,
    admittedParticleCountDelta,
    authoritativeParticleCount,
    sourceMlsMpmParticleCount: Math.max(0, Math.round(ctx.finiteNumber(
      mlsMpmParticleState?.particleCount,
      sourceParticleCount
    ))),
    stateBuffer: retained.stateBuffer,
    thermoBuffer: retained.thermoBuffer,
    mechanicsBuffer: retained.mechanicsBuffer,
    identityBuffer: retained.identityBuffer,
    materializationBuffer: retained.materializationBuffer,
    stateBufferByteLength: retained.stateBufferByteLength,
    thermoBufferByteLength: retained.thermoBufferByteLength,
    mechanicsBufferByteLength: retained.mechanicsBufferByteLength,
    identityBufferByteLength,
    materializationBufferByteLength: retained.materializationBufferByteLength,
    stateStrideBytes: sphParticleState?.stateStrideBytes
      ?? (SPH_GPU_PARTICLE_STATE_FLOATS * Float32Array.BYTES_PER_ELEMENT),
    thermoStrideBytes: sphParticleState?.thermoStrideBytes
      ?? (SPH_GPU_PARTICLE_THERMO_FLOATS * Float32Array.BYTES_PER_ELEMENT),
    mechanicsStrideBytes: mlsMpmParticleState?.mechanicsStrideBytes
      ?? (MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS * Float32Array.BYTES_PER_ELEMENT),
    identityStrideBytes: identityStrideBytes || (
      SPH_GPU_PARTICLE_IDENTITY_UINTS * Uint32Array.BYTES_PER_ELEMENT
    ),
    renderDomainKeys: retained.renderDomainKeys,
    replacementPolicy: adopted
      ? 'retained-output-buffers-adopted-by-resident-state-authority'
      : (source.replacementPolicy || 'retained-output-buffers-await-state-manager-swap'),
    stateMutationStatus: adopted
      ? 'particle-storage-materialization-adopted-as-next-resident-particle-storage'
      : (source.stateMutationStatus || 'particle-storage-materialization-adoption-blocked'),
    stateAuthorityStatus: adopted
      ? 'resident-state-authority-adopted-particle-storage-materialization'
      : (source.stateAuthorityStatus || 'resident-state-authority-particle-storage-adoption-blocked')
  };
}

function rawGpuBufferTransferDetectedInDescriptor(value, depth = 0) {
  if (!value || typeof value !== 'object' || depth > 8) return false;
  const rawBufferKeys = new Set([
    'buffer',
    'gpuBuffer',
    'stateBuffer',
    'thermoBuffer',
    'mechanicsBuffer',
    'identityBuffer',
    'materializationBuffer',
    'particleStateBuffer',
    'particleThermoBuffer',
    'particleMechanicsBuffer',
    'particleIdentityBuffer',
    'outputStateBuffer',
    'outputThermoBuffer',
    'outputMechanicsBuffer',
    'outputIdentityBuffer'
  ]);
  for (const [key, entry] of Object.entries(value)) {
    if (rawBufferKeys.has(key) && entry && typeof entry === 'object') return true;
    if (entry && typeof entry === 'object' && rawGpuBufferTransferDetectedInDescriptor(entry, depth + 1)) {
      return true;
    }
  }
  return false;
}

function particleStorageRetainedRefDescriptorRecord(ctx, {
  ref,
  role,
  family,
  byteLength,
  strideBytes,
  particleCount,
  retained
}) {
  return {
    ref,
    role,
    family,
    byteLength: Math.max(0, Math.round(ctx.finiteNumber(byteLength, 0))),
    strideBytes: Math.max(0, Math.round(ctx.finiteNumber(strideBytes, 0))),
    particleCount: Math.max(0, Math.round(ctx.finiteNumber(particleCount, 0))),
    retained: retained === true,
    sourceStage: 'schroeder-particle-storage-materialization',
    transferMode: 'descriptor-only-no-raw-gpubuffer-transfer',
    rawGpuBufferSerialized: false,
    rawGpuBufferTransferable: false
  };
}

export function createSchroederAdoptedParticleStorageDescriptorFromStepRecord(ctx, step = null, {
  gpuFence = null,
  stateKey = null,
  source = 'ulg-mls-mpm-resident-step-compute-task',
  taskId = null
} = {}) {
  const adoption = step?.schroederParticleStorageAdoption;
  if (!adoption || adoption.adopted !== true) return null;
  const authoritativeParticleCount = Math.max(0, Math.round(ctx.finiteNumber(
    adoption.authoritativeParticleCount ?? step?.nextParticleCount,
    0
  )));
  const outputParticleCapacity = Math.max(authoritativeParticleCount, Math.round(ctx.finiteNumber(
    adoption.outputParticleCapacity,
    authoritativeParticleCount
  )));
  const retainedBufferRefs = ctx.uniqueNonEmptyStrings([
    'sph-state-buffer',
    'sph-thermo-buffer',
    'mls-mpm-mechanics-buffer',
    adoption.identityBuffer ? 'sph-particle-identity-buffer' : null
  ]);
  const retainedRefs = [
    particleStorageRetainedRefDescriptorRecord(ctx, {
      ref: 'sph-state-buffer',
      role: 'particle-state',
      family: 'sph-particle-state',
      byteLength: adoption.stateBufferByteLength,
      strideBytes: adoption.stateStrideBytes,
      particleCount: outputParticleCapacity,
      retained: Boolean(adoption.stateBuffer)
    }),
    particleStorageRetainedRefDescriptorRecord(ctx, {
      ref: 'sph-thermo-buffer',
      role: 'particle-thermo',
      family: 'sph-particle-thermo',
      byteLength: adoption.thermoBufferByteLength,
      strideBytes: adoption.thermoStrideBytes,
      particleCount: outputParticleCapacity,
      retained: Boolean(adoption.thermoBuffer)
    }),
    particleStorageRetainedRefDescriptorRecord(ctx, {
      ref: 'mls-mpm-mechanics-buffer',
      role: 'particle-mechanics',
      family: 'mls-mpm-particle-mechanics',
      byteLength: adoption.mechanicsBufferByteLength,
      strideBytes: adoption.mechanicsStrideBytes,
      particleCount: outputParticleCapacity,
      retained: Boolean(adoption.mechanicsBuffer)
    }),
    ...(adoption.identityBuffer ? [particleStorageRetainedRefDescriptorRecord(ctx, {
      ref: 'sph-particle-identity-buffer',
      role: 'particle-identity',
      family: 'sph-particle-identity',
      byteLength: adoption.identityBufferByteLength,
      strideBytes: adoption.identityStrideBytes,
      particleCount: outputParticleCapacity,
      retained: true
    })] : [])
  ];
  const compactFence = compactGpuFenceForStateDeltaRecord(ctx, gpuFence || step?.gpuFence || step?.gpuFenceReport || null);
  const descriptor = {
    schema: ctx.ULG_SCHROEDER_ADOPTED_PARTICLE_STORAGE_DESCRIPTOR_SCHEMA,
    status: 'schroeder-adopted-particle-storage-descriptor-ready',
    ready: true,
    adopted: true,
    source,
    taskId,
    stateKey: stateKey || compactFence?.stateKey || null,
    sourceStage: 'schroeder-particle-storage-materialization',
    sourceSchema: adoption.sourceSchema || null,
    sourceStatus: adoption.sourceStatus || null,
    adoptionSchema: adoption.schema || ctx.ULG_SCHROEDER_PARTICLE_STORAGE_ADOPTION_SCHEMA,
    adoptionStatus: adoption.status || null,
    adoptionMode: adoption.adoptionMode || null,
    materializationStatus: step?.schroederParticleStorageMaterializationStatus ?? adoption.sourceStatus ?? null,
    particleStorageMaterializationAdmissionApproved:
      adoption.particleStorageMaterializationAdmissionApproved === true,
    particleIdentityMutationApproved: adoption.particleIdentityMutationApproved === true,
    stateAuthorityStatus: adoption.stateAuthorityStatus || null,
    stateMutationStatus: adoption.stateMutationStatus || null,
    replacementPolicy: adoption.replacementPolicy || null,
    sourceParticleCount: Math.max(0, Math.round(ctx.finiteNumber(adoption.sourceParticleCount, 0))),
    sourceMlsMpmParticleCount: Math.max(0, Math.round(ctx.finiteNumber(adoption.sourceMlsMpmParticleCount, 0))),
    outputParticleCapacity,
    authoritativeParticleCount,
    targetStateFamilies: ctx.uniqueNonEmptyStrings(
      adoption.targetStateFamilies?.length
        ? adoption.targetStateFamilies
        : ctx.SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILY_NAMES
    ),
    outputFamilies: ctx.uniqueNonEmptyStrings([
      ...ctx.SCHROEDER_PARTICLE_STORAGE_TARGET_FAMILY_NAMES,
      adoption.identityBuffer ? 'sph-particle-identity' : null,
      'schroeder-particle-storage'
    ]),
    stateMutationFamilies: ctx.uniqueNonEmptyStrings([
      'sph-particle-state',
      'sph-particle-thermo',
      'mls-mpm-particle-mechanics',
      adoption.identityBuffer ? 'sph-particle-identity' : null,
      'schroeder-particle-storage'
    ]),
    retainedBufferRefs,
    retainedBufferRefCount: retainedBufferRefs.length,
    retainedRefs,
    retainedRefCount: retainedRefs.length,
    retainedParticleBuffers: adoption.retainedParticleBuffers === true,
    stateBufferRef: 'sph-state-buffer',
    thermoBufferRef: 'sph-thermo-buffer',
    mechanicsBufferRef: 'mls-mpm-mechanics-buffer',
    identityBufferRef: adoption.identityBuffer ? 'sph-particle-identity-buffer' : null,
    stateBufferRetained: Boolean(adoption.stateBuffer),
    thermoBufferRetained: Boolean(adoption.thermoBuffer),
    mechanicsBufferRetained: Boolean(adoption.mechanicsBuffer),
    identityBufferRetained: Boolean(adoption.identityBuffer),
    identityRequired: adoption.identityRequired === true,
    identityRevision: adoption.identityRevision || null,
    identitySchema: adoption.identitySchema || null,
    renderDomainKeys: { ...(adoption.renderDomainKeys || {}) },
    stateBufferByteLength: Math.max(0, Math.round(ctx.finiteNumber(adoption.stateBufferByteLength, 0))),
    thermoBufferByteLength: Math.max(0, Math.round(ctx.finiteNumber(adoption.thermoBufferByteLength, 0))),
    mechanicsBufferByteLength: Math.max(0, Math.round(ctx.finiteNumber(adoption.mechanicsBufferByteLength, 0))),
    identityBufferByteLength: Math.max(0, Math.round(ctx.finiteNumber(adoption.identityBufferByteLength, 0))),
    materializationBufferByteLength: Math.max(0, Math.round(ctx.finiteNumber(adoption.materializationBufferByteLength, 0))),
    stateStrideBytes: Math.max(0, Math.round(ctx.finiteNumber(adoption.stateStrideBytes, 0))),
    thermoStrideBytes: Math.max(0, Math.round(ctx.finiteNumber(adoption.thermoStrideBytes, 0))),
    mechanicsStrideBytes: Math.max(0, Math.round(ctx.finiteNumber(adoption.mechanicsStrideBytes, 0))),
    identityStrideBytes: Math.max(0, Math.round(ctx.finiteNumber(adoption.identityStrideBytes, 0))),
    sameDeviceHotLoopContinuationReady: true,
    sameDeviceReplayReady: true,
    descriptorOnlyPeerComputeHandoff: true,
    copyMode: 'descriptor-only-no-raw-gpubuffer-transfer',
    sourceMode: 'same-device-retained-particle-buffer-swap-descriptor',
    rawGpuBufferTransferAllowed: false,
    rawGpuBufferTransferDetected: false,
    fullParticleReadbackRequired: false,
    fullParticleReadbackAvoided: true,
    portableSnapshotRequired: true,
    crossPeerReplayReady: false,
    crossPeerReplayStatus: 'descriptor-evidence-ready-cross-peer-requires-portable-materialization',
    crossPeerReplayBlocker:
      'materialized-gpu-buffers-remain-device-local-descriptor-replay-requires-peer-local-materialization-or-portable-snapshot',
    stateManagerAdmissionRequired: true,
    stateManagerAdmissionStatus: 'state-manager-admitted-retained-particle-buffer-swap',
    authoritativeStateMutation: true,
    authoritativeMutation: 'state-manager-admitted-schroeder-particle-storage-swap',
    stateMutationFamily: 'schroeder-particle-storage',
    gpuFence: compactFence,
    gpuFenceSatisfied: compactFence?.fenceSatisfied === true,
    residentBufferLeaseLedgerStatus: step?.residentBufferLeaseLedgerStatus ?? null,
    residentBufferLeaseActiveLeaseCount: step?.residentBufferLeaseActiveLeaseCount ?? 0,
    residentBufferLeaseResourceCount: step?.residentBufferLeaseResourceCount ?? 0,
    residentAuthorityLedgerStatus: step?.residentAuthorityLedgerStatus ?? null,
    warnings: [...(adoption.warnings || [])],
    blockers: [...(adoption.blockers || [])],
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
  descriptor.rawGpuBufferTransferDetected = rawGpuBufferTransferDetectedInDescriptor(descriptor);
  if (descriptor.rawGpuBufferTransferDetected) {
    descriptor.status = 'schroeder-adopted-particle-storage-descriptor-blocked';
    descriptor.ready = false;
    descriptor.crossPeerReplayStatus = 'blocked-raw-gpubuffer-transfer-detected';
    descriptor.crossPeerReplayBlocker = 'raw-gpubuffer-transfer-detected';
  }
  return descriptor;
}

export function retainedSchroederFarAggregateGasStateDeltaBuffersRecord(ctx, schroederFarAggregateGasStateDelta) {
  const source = schroederFarAggregateGasStateDelta?.result || schroederFarAggregateGasStateDelta;
  return {
    gasStateDeltaBuffer: source?.gasStateDeltaBuffer || source?.stateDeltaBuffer || null,
    gasStateDeltaBufferByteLength: source?.gasStateDeltaBufferByteLength
      ?? source?.stateDeltaBufferByteLength
      ?? source?.gasStateDeltaByteLength
      ?? 0,
    gasStateDeltaRowCount: Math.max(0, Math.round(ctx.finiteNumber(
      source?.gasStateDeltaRowCount ?? source?.stateDeltaRowCount,
      0
    ))),
    gasStateDeltaStrideFloats: Math.max(0, Math.round(ctx.finiteNumber(
      source?.gasStateDeltaStrideFloats ?? source?.stateDeltaStrideFloats,
      ctx.SCHROEDER_FAR_AGGREGATE_GAS_STATE_DELTA_FLOATS
    ))),
    targetStateFamily: source?.targetStateFamily ?? null,
    pressureInterfaceImportRequired: source?.pressureInterfaceImportRequired === true,
    destroyGasStateDeltaBuffer: source?.destroyGasStateDeltaBuffer || source?.destroyStateDeltaBuffer || null
  };
}

export function retainedSchroederFarAggregateGasCellImportBuffersRecord(ctx, schroederFarAggregateGasCellImport) {
  const source = schroederFarAggregateGasCellImport?.result || schroederFarAggregateGasCellImport;
  return {
    gasPressureCellsBuffer:
      source?.gasPressureCellsBuffer || source?.pressureInterfaceGasPressureCellsBuffer || null,
    gasPressureCellRowByteLength:
      source?.pressureInterfaceGasPressureCellRowByteLength
      ?? source?.gasPressureCellRowByteLength
      ?? source?.gasPressureCellRowsBufferByteLength
      ?? 0,
    gasPressureCellRowCount: Math.max(0, Math.round(ctx.finiteNumber(
      source?.pressureInterfaceGasPressureCellRowCount ?? source?.gasPressureCellRowCount,
      0
    ))),
    gasPressureCellRowStrideFloats: Math.max(0, Math.round(ctx.finiteNumber(
      source?.pressureInterfaceGasPressureCellRowStrideFloats ?? source?.gasPressureCellRowStrideFloats,
      ctx.SCHROEDER_FAR_AGGREGATE_GAS_CELL_IMPORT_FLOATS
    ))),
    pressureFieldMode: source?.pressureFieldMode ?? null,
    pressureFieldResolution: source?.pressureFieldResolution ?? null,
    pressureInterfaceImportReady: source?.pressureInterfaceImportReady === true,
    retainedGasCellFieldSourceReady: source?.retainedGasCellFieldSourceReady === true,
    retainedGasPressureBufferRefs: [...(source?.retainedGasPressureBufferRefs || [])],
    localPressureGradientReady: source?.localPressureGradientReady === true,
    localPressureGradientStatus: source?.localPressureGradientStatus ?? null,
    destroyGasPressureCellsBuffer: source?.destroyGasPressureCellsBuffer || null
  };
}

export function thermalPhaseTransitionDiagnostics(thermalStep) {
  const source = thermalStep?.result || thermalStep;
  if (!source) {
    return {
      thermalPhaseTransitionStatus: null,
      thermalPhaseTransitionCount: 0,
      thermalPhaseTransitionRowsRetained: false
    };
  }
  const explicitCount = Number(source.phaseTransitionCount ?? source.phaseChangeCount);
  const phaseTransitions = Array.isArray(source.phaseTransitions) ? source.phaseTransitions : [];
  const count = Number.isFinite(explicitCount)
    ? Math.max(0, Math.round(explicitCount))
    : phaseTransitions.length;
  const status = source.thermalPhaseTransitionStatus
    || source.phaseTransitionStatus
    || source.phaseChangeStatus
    || (count > 0 ? 'thermal-phase-transition-detected' : 'thermal-phase-transition-not-detected');
  return {
    thermalPhaseTransitionStatus: status,
    thermalPhaseTransitionCount: count,
    thermalPhaseTransitionRowsRetained: Boolean(source.stateBuffer && source.thermoBuffer),
    thermalPhaseTransitionSourcePhaseId: source.phaseTransitionSourcePhaseId ?? source.sourcePhaseId ?? null,
    thermalPhaseTransitionNextPhaseId: source.phaseTransitionNextPhaseId ?? source.nextPhaseId ?? null
  };
}

function estimatedPackedBytesRecord(ctx, source, {
  valuesKey,
  byteLengthKey,
  strideBytesKey,
  count,
  fallbackStrideFloats
} = {}) {
  const explicitByteLength = ctx.finiteNumber(source?.[byteLengthKey] ?? source?.[valuesKey]?.byteLength, -1);
  if (explicitByteLength >= 0) return Math.max(0, Math.round(explicitByteLength));
  const strideBytes = ctx.finiteNumber(
    source?.[strideBytesKey],
    fallbackStrideFloats * Float32Array.BYTES_PER_ELEMENT
  );
  return Math.max(0, Math.round(count * Math.max(0, strideBytes)));
}

export function estimateResidentGpuLaneCopyBudgetRecord(ctx, {
  sphParticleState,
  mlsMpmParticleState,
  sphParticleUpload = null,
  mlsMpmParticleUpload = null,
  readbackMode = ctx.FULL_READBACK_MODE
} = {}) {
  const sphCount = Math.max(0, Math.round(ctx.finiteNumber(sphParticleState?.particleCount, 0)));
  const mlsCount = Math.max(0, Math.round(ctx.finiteNumber(mlsMpmParticleState?.particleCount, sphCount)));
  const sphStateBytes = estimatedPackedBytesRecord(ctx, sphParticleState, {
    valuesKey: 'state',
    byteLengthKey: 'stateBufferByteLength',
    strideBytesKey: 'stateStrideBytes',
    count: sphCount,
    fallbackStrideFloats: SPH_GPU_PARTICLE_STATE_FLOATS
  });
  const sphThermoBytes = estimatedPackedBytesRecord(ctx, sphParticleState, {
    valuesKey: 'thermo',
    byteLengthKey: 'thermoBufferByteLength',
    strideBytesKey: 'thermoStrideBytes',
    count: sphCount,
    fallbackStrideFloats: SPH_GPU_PARTICLE_THERMO_FLOATS
  });
  const mechanicsBytes = estimatedPackedBytesRecord(ctx, mlsMpmParticleState, {
    valuesKey: 'mechanics',
    byteLengthKey: 'mechanicsBufferByteLength',
    strideBytesKey: 'mechanicsStrideBytes',
    count: mlsCount,
    fallbackStrideFloats: MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS
  });
  const uploadBytes = (sphParticleUpload?.status === 'webgpu-uploaded' ? 0 : (sphStateBytes + sphThermoBytes))
    + (mlsMpmParticleUpload?.status === 'webgpu-uploaded' ? 0 : mechanicsBytes);
  const compactSummaryBytes = readbackMode === ctx.NO_FULL_READBACK_MODE ? ctx.COMPACT_SUMMARY_READBACK_BYTES : 0;
  return {
    schema: 'peercompute.compute.gpu-resident-lane-copy-budget.v0',
    uploadBytes,
    readbackBytes: readbackMode === ctx.NO_FULL_READBACK_MODE ? compactSummaryBytes : (sphStateBytes + sphThermoBytes + mechanicsBytes),
    retainedBytes: sphStateBytes + sphThermoBytes + mechanicsBytes,
    compactSummaryBytes,
    fullReadbackReason: readbackMode === ctx.NO_FULL_READBACK_MODE ? null : 'resident-step-full-readback-mode'
  };
}

export function acquireResidentGpuLaneLease(manager, spec) {
  if (!manager) return null;
  if (typeof manager.acquireGpuResidentLaneLease === 'function') return manager.acquireGpuResidentLaneLease(spec);
  if (typeof manager.acquireLease === 'function') return manager.acquireLease(spec);
  throw new Error('GPU resident lane manager must expose acquireGpuResidentLaneLease() or acquireLease()');
}

export function completeResidentGpuLaneLease(manager, leaseId, options) {
  if (!manager || !leaseId) return null;
  if (typeof manager.completeGpuResidentLaneLease === 'function') return manager.completeGpuResidentLaneLease(leaseId, options);
  if (typeof manager.completeLease === 'function') return manager.completeLease(leaseId, options);
  throw new Error('GPU resident lane manager must expose completeGpuResidentLaneLease() or completeLease()');
}

export function rejectResidentGpuLaneLease(manager, leaseId, reason) {
  if (!manager || !leaseId) return null;
  if (typeof manager.rejectGpuResidentLaneLease === 'function') return manager.rejectGpuResidentLaneLease(leaseId, reason);
  if (typeof manager.rejectLease === 'function') return manager.rejectLease(leaseId, reason);
  return null;
}

export function queueEvidenceFromResidentStepRecord(ctx, step) {
  const computeTaskQueueFence = step?.computeTaskQueueFence ?? null;
  if (
    computeTaskQueueFence?.status
      === ctx.SAME_DEVICE_QUEUE_ORDERING_FENCE_STATUS
    && computeTaskQueueFence?.method
      === ctx.SAME_DEVICE_QUEUE_ORDERING_FENCE_METHOD
    && computeTaskQueueFence?.fenceSatisfied === true
  ) {
    return {
      ...computeTaskQueueFence,
      satisfactionReason: computeTaskQueueFence.satisfactionReason
        || 'same-device-retained-buffers-use-queue-submission-order'
    };
  }
  if (
    computeTaskQueueFence?.status === 'queue-work-completed'
    && computeTaskQueueFence?.method === 'queue.onSubmittedWorkDone'
    && computeTaskQueueFence?.completed === true
    && computeTaskQueueFence?.fenceSatisfied === true
  ) {
    return {
      ...computeTaskQueueFence,
      satisfactionReason: computeTaskQueueFence.satisfactionReason
        || 'compute-task-observed-real-queue-completion'
    };
  }
  const fusedQueueFenceStatus =
    step?.fusedResidentSequence?.queueFenceStatus
    ?? step?.stageTiming?.queueFenceStatus?.fusedMechanicsSequence
    ?? null;
  const fusedQueueFenceMethod =
    step?.fusedResidentSequence?.queueFenceMethod
    ?? step?.stageTiming?.queueFenceMethod?.fusedMechanicsSequence
    ?? null;
  if (fusedQueueFenceStatus === 'complete') {
    return {
      status: 'queue-work-completed',
      method: fusedQueueFenceMethod || 'queue.onSubmittedWorkDone',
      fenceSatisfied: true,
      satisfactionReason: 'fused-resident-mechanics-sequence-queue-fence-completed'
    };
  }
  const candidates = [
    step?.compactGpuSummary,
    step?.residentProductMass,
    step?.reactionStep?.result || step?.reactionStep,
    step?.mechanicsRefreshStep?.result || step?.mechanicsRefreshStep,
    step?.thermalStep?.result || step?.thermalStep,
    step?.schroederParticleStorageMaterialization?.result || step?.schroederParticleStorageMaterialization,
    step?.g2pReconstruction,
    step?.gridUpdate,
    step?.p2gGridProjection
  ];
  let firstQueueEvidence = null;
  for (const candidate of candidates) {
    const status = candidate?.queueCompletionStatus
      ?? candidate?.productEventMergeQueueCompletionStatus
      ?? candidate?.gpuResult?.queueCompletionStatus
      ?? null;
    const method = candidate?.queueCompletionMethod
      ?? candidate?.productEventMergeQueueCompletionMethod
      ?? candidate?.gpuResult?.queueCompletionMethod
      ?? null;
    if (status || method) {
      const resolvedStatus = status || 'queue-submitted-status-unspecified';
      const resolvedMethod = method || null;
      const evidence = {
        status: resolvedStatus,
        method: resolvedMethod,
        fenceSatisfied: false
      };
      if (!firstQueueEvidence) firstQueueEvidence = evidence;
      if (residentStepFenceSatisfiedRecord(ctx, resolvedStatus, resolvedMethod)) return evidence;
    }
  }
  if (firstQueueEvidence) return firstQueueEvidence;
  if (step?.backend === 'webgpu') {
    return {
      status: 'queue-completion-evidence-unavailable',
      method: step.readbackMode === ctx.NO_FULL_READBACK_MODE
        ? 'resident-step-retained-webgpu-chain'
        : 'resident-step-webgpu-readback-evidence-missing',
      fenceSatisfied: false
    };
  }
  return { status: 'gpu-fence-not-submitted', method: null };
}

export async function awaitResidentComputeTaskQueueFenceRecord(ctx, execution, requirement, device) {
  const step = execution?.finalStep || execution;
  if (!step || typeof step !== 'object') return null;
  if (requirement?.required === false) {
    step.computeTaskQueueFence = {
      status: 'gpu-fence-not-required',
      method: null,
      completed: false,
      fenceSatisfied: false,
      hostQueueFencePerformed: false
    };
    return step.computeTaskQueueFence;
  }

  const existingEvidence = queueEvidenceFromResidentStepRecord(ctx, step);
  const existingCompletionIsValid = (
    existingEvidence.status === 'queue-work-completed'
    && existingEvidence.method === 'queue.onSubmittedWorkDone'
  ) || existingEvidence.status === 'readback-map-completed';
  if (existingCompletionIsValid) {
    step.computeTaskQueueFence = {
      ...existingEvidence,
      completed: true,
      fenceSatisfied: true,
      hostQueueFencePerformed: false,
      satisfactionReason: existingEvidence.satisfactionReason
        || 'resident-step-reported-explicit-queue-completion'
    };
    return step.computeTaskQueueFence;
  }

  if (
    requirement?.queueFencePolicy
      === ctx.SAME_DEVICE_QUEUE_ORDERING_FENCE_POLICY
    && step.backend === 'webgpu'
    && step.fullParticleReadbackFree === true
    && step.residentContinuationReady === true
  ) {
    step.computeTaskQueueFence = {
      status: ctx.SAME_DEVICE_QUEUE_ORDERING_FENCE_STATUS,
      method: ctx.SAME_DEVICE_QUEUE_ORDERING_FENCE_METHOD,
      completed: false,
      fenceSatisfied: true,
      hostQueueFencePerformed: false,
      structuralQueueOrdering: true,
      satisfactionReason:
        'same-device-retained-buffers-use-queue-submission-order'
    };
    return step.computeTaskQueueFence;
  }

  if (typeof device?.queue?.onSubmittedWorkDone !== 'function') {
    step.computeTaskQueueFence = {
      status: 'queue-completion-observer-unavailable',
      method: null,
      completed: false,
      fenceSatisfied: false,
      hostQueueFencePerformed: false
    };
    return step.computeTaskQueueFence;
  }
  try {
    await device.queue.onSubmittedWorkDone();
    step.computeTaskQueueFence = {
      status: 'queue-work-completed',
      method: 'queue.onSubmittedWorkDone',
      completed: true,
      fenceSatisfied: true,
      hostQueueFencePerformed: true,
      satisfactionReason: 'compute-task-observed-real-queue-completion'
    };
  } catch (error) {
    step.computeTaskQueueFence = {
      status: 'queue-completion-observer-rejected',
      method: 'queue.onSubmittedWorkDone',
      completed: false,
      fenceSatisfied: false,
      hostQueueFencePerformed: true,
      reason: error instanceof Error ? error.message : String(error)
    };
  }
  return step.computeTaskQueueFence;
}

export function mergeResidentComputeTaskFenceTelemetry(execution, fence) {
  if (
    !execution
    || typeof execution !== 'object'
    || fence?.hostQueueFencePerformed !== true
  ) {
    return execution;
  }
  Object.assign(execution, mergeGpuReadbackTelemetry([
    {
      source: 'resident-execution-before-compute-task-fence',
      telemetry: execution
    },
    {
      source: 'compute-task-host-queue-fence',
      telemetry: createGpuReadbackTelemetry({
        scope: 'mls-mpm-resident-compute-task-host-queue-fence',
        mapAsyncCount: 0,
        readbackBytes: 0,
        hostQueueFenceCount: 1
      })
    }
  ], {
    scope: 'mls-mpm-resident-compute-task'
  }));
  return execution;
}

export function retainedBufferRefsFromResidentStep(step) {
  const refs = [];
  if (step?.p2gGridProjection?.gpuResult?.gridBuffer || step?.p2gGridProjection?.gridBuffer) refs.push('p2g-grid-buffer');
  if (step?.gridUpdate?.gpuResult?.updatedGridBuffer || step?.gridUpdate?.updatedGridBuffer) refs.push('updated-grid-buffer');
  if (step?.nextParticleUploads?.sphParticleUpload?.stateBuffer) refs.push('sph-state-buffer');
  if (step?.nextParticleUploads?.sphParticleUpload?.thermoBuffer) refs.push('sph-thermo-buffer');
  if (step?.nextParticleUploads?.sphParticleUpload?.identityBuffer) refs.push('sph-particle-identity-buffer');
  if (step?.nextParticleUploads?.sphParticleUpload?.dispersedMediumOpticsBuffer) refs.push('sph-dispersed-medium-optics-buffer');
  if (step?.nextParticleUploads?.mlsMpmParticleUpload?.mechanicsBuffer) refs.push('mls-mpm-mechanics-buffer');
  if (step?.residentProductMass?.productEventBufferRetained) refs.push('resident-product-mass-buffer');
  if (step?.schroederFarAggregateGasCellImportBufferRetained) refs.push('resident-gas-pressure-cells-buffer');
  if (step?.compactGpuSummary?.compactSummaryBufferAuthority) refs.push('compact-summary-diagnostics');
  return [...new Set(refs)];
}

function residentStepFenceSatisfiedRecord(ctx, status, method = null) {
  const normalizedStatus = String(status || '');
  if (normalizedStatus === 'queue-work-completed') {
    return method === 'queue.onSubmittedWorkDone';
  }
  return [
    'gpu-fence-completed',
    'readback-map-completed',
    ctx.SAME_DEVICE_QUEUE_ORDERING_FENCE_STATUS
  ].includes(normalizedStatus);
}

export function createMlsMpmResidentStepGpuFenceReportRecord(ctx, step, requirement = {}) {
  const queueEvidence = queueEvidenceFromResidentStepRecord(ctx, step);
  const status = queueEvidence.status || 'gpu-fence-report-missing';
  const method = queueEvidence.method || null;
  const retainedBufferRefs = retainedBufferRefsFromResidentStep(step);
  const fenceSatisfied = queueEvidence.fenceSatisfied === true
    || residentStepFenceSatisfiedRecord(ctx, status, method);
  return {
    schema: ctx.PEERCOMPUTE_GPU_FENCE_REPORT_SCHEMA,
    status,
    method,
    fenceSatisfied,
    required: requirement?.required !== false,
    laneId: requirement?.laneId || requirement?.gpuLaneId || null,
    stateKey: requirement?.stateKey || requirement?.gpuStateKey || null,
    queueFencePolicy:
      requirement?.queueFencePolicy
      || requirement?.fencePolicy
      || ctx.SAME_DEVICE_QUEUE_ORDERING_FENCE_POLICY,
    queueCompletionStatus: status,
    queueCompletionMethod: method,
    retainedBufferRefs,
    source: 'ulg-mls-mpm-resident-step-compute-task',
    backend: step?.backend || null,
    readbackMode: step?.readbackMode || null,
    satisfactionReason: queueEvidence.satisfactionReason || null,
    step: step?.step ?? null,
    sequence: step?.sequence ?? null
  };
}

function compactGpuFenceForStateDeltaRecord(ctx, gpuFence = null) {
  if (!gpuFence || typeof gpuFence !== 'object') return null;
  return {
    schema: gpuFence.schema || ctx.PEERCOMPUTE_GPU_FENCE_REPORT_SCHEMA,
    status: gpuFence.status || null,
    method: gpuFence.method || null,
    fenceSatisfied: gpuFence.fenceSatisfied === true,
    required: gpuFence.required === true,
    laneId: gpuFence.laneId || gpuFence.gpuLaneId || null,
    stateKey: gpuFence.stateKey || gpuFence.gpuStateKey || null,
    queueFencePolicy: gpuFence.queueFencePolicy || gpuFence.fencePolicy || null,
    queueCompletionStatus: gpuFence.queueCompletionStatus || null,
    queueCompletionMethod: gpuFence.queueCompletionMethod || null,
    retainedBufferRefs: [...(gpuFence.retainedBufferRefs || [])],
    source: gpuFence.source || null
  };
}

export function explicitBooleanOrNull(value) {
  return typeof value === 'boolean' ? value : null;
}

function nonnegativeSafeIntegerOrNull(value) {
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}

function telemetryUnknownSourcesOrNull(value) {
  return Array.isArray(value) ? [...value] : null;
}

function telemetrySourceBreakdownOrNull(value) {
  return Array.isArray(value)
    ? value.map((row) => ({ ...row }))
    : null;
}

export function pageVisibleTelemetry(telemetry = null) {
  const complete = explicitBooleanOrNull(telemetry?.readbackTelemetryComplete);
  const isComplete = complete === true;
  return {
    readbackTelemetrySchema: telemetry?.readbackTelemetrySchema ?? null,
    readbackTelemetryScope: telemetry?.readbackTelemetryScope ?? null,
    readbackTelemetryComplete: complete,
    readbackTelemetryUnknownSources: telemetryUnknownSourcesOrNull(
      telemetry?.readbackTelemetryUnknownSources
    ),
    observedMapAsyncCount: isComplete
      ? nonnegativeSafeIntegerOrNull(telemetry?.observedMapAsyncCount)
      : null,
    observedReadbackBytes: isComplete
      ? nonnegativeSafeIntegerOrNull(telemetry?.observedReadbackBytes)
      : null,
    observedHostQueueFenceCount: isComplete
      ? nonnegativeSafeIntegerOrNull(telemetry?.observedHostQueueFenceCount)
      : null,
    finalDiagnosticMapAsyncCount: nonnegativeSafeIntegerOrNull(
      telemetry?.finalDiagnosticMapAsyncCount
    ),
    finalDiagnosticReadbackBytes: nonnegativeSafeIntegerOrNull(
      telemetry?.finalDiagnosticReadbackBytes
    ),
    deferredCleanupHostQueueFenceCount: nonnegativeSafeIntegerOrNull(
      telemetry?.deferredCleanupHostQueueFenceCount
    ),
    awaitedBackpressureHostQueueFenceCount: nonnegativeSafeIntegerOrNull(
      telemetry?.awaitedBackpressureHostQueueFenceCount
    ),
    unclassifiedMapAsyncCount: nonnegativeSafeIntegerOrNull(
      telemetry?.unclassifiedMapAsyncCount
    ),
    unclassifiedReadbackBytes: nonnegativeSafeIntegerOrNull(
      telemetry?.unclassifiedReadbackBytes
    ),
    unclassifiedHostQueueFenceCount: nonnegativeSafeIntegerOrNull(
      telemetry?.unclassifiedHostQueueFenceCount
    ),
    readbackTelemetrySourceBreakdown: telemetrySourceBreakdownOrNull(
      telemetry?.readbackTelemetrySourceBreakdown
    ),
    mapAsyncCount: isComplete
      ? nonnegativeSafeIntegerOrNull(telemetry?.mapAsyncCount)
      : null,
    readbackBytes: isComplete
      ? nonnegativeSafeIntegerOrNull(telemetry?.readbackBytes)
      : null,
    hostQueueFenceCount: isComplete
      ? nonnegativeSafeIntegerOrNull(telemetry?.hostQueueFenceCount)
      : null,
    // An explicit false remains meaningful when telemetry is incomplete: it
    // says the hot loop is not proven free.  Only an absent/non-boolean claim
    // is unknown.
    normalHotLoopReadbackFree: explicitBooleanOrNull(
      telemetry?.normalHotLoopReadbackFree
    ),
    productionHotLoopHostDependencyFree: explicitBooleanOrNull(
      telemetry?.productionHotLoopHostDependencyFree
    )
  };
}

export function allExplicitTrueOrFalse(values) {
  if (!Array.isArray(values) || values.length === 0) return null;
  if (values.some((value) => typeof value !== 'boolean')) return null;
  return values.every(Boolean);
}

export function inverseExplicitBooleanOrNull(value) {
  return typeof value === 'boolean' ? !value : null;
}

export function explicitBooleanAnd(left, right) {
  return typeof left === 'boolean' && typeof right === 'boolean'
    ? left && right
    : null;
}

function compactResidentStepSummaryForStateDelta(summary = null) {
  if (!summary || typeof summary !== 'object') return null;
  return {
    schema: summary.schema || 'peercompute.ulg.mls-mpm-resident-step-sequence-summary.v0',
    stepIndex: summary.stepIndex ?? null,
    backend: summary.backend ?? null,
    status: summary.status ?? null,
    readbackMode: summary.readbackMode ?? null,
    fullParticleReadbackPerformed:
      explicitBooleanOrNull(summary.fullParticleReadbackPerformed),
    fullParticleReadbackFree:
      explicitBooleanOrNull(summary.fullParticleReadbackFree),
    residentContinuationReady:
      explicitBooleanOrNull(summary.residentContinuationReady),
    ...pageVisibleTelemetry(summary),
    gpuAuthoritativeState: summary.gpuAuthoritativeState === true,
    renderStateReadbackAvailable: summary.renderStateReadbackAvailable === true,
    compactSummaryAuthority: summary.compactSummaryAuthority ?? null,
    compactSummaryAdmissionStatus: summary.compactSummaryAdmissionStatus ?? null,
    compactSummaryAuthoritativeMutation: summary.compactSummaryAuthoritativeMutation === true,
    schroederParticleStorageAdoptionStatus: summary.schroederParticleStorageAdoptionStatus ?? null,
    schroederParticleStorageAdopted: summary.schroederParticleStorageAdopted === true,
    schroederParticleStorageAdoptionMode: summary.schroederParticleStorageAdoptionMode ?? null,
    schroederParticleStorageAuthoritativeParticleCount:
      summary.schroederParticleStorageAuthoritativeParticleCount ?? null,
    schroederParticleStorageMaterializationStatus:
      summary.schroederParticleStorageMaterializationStatus ?? null,
    nextParticleCount: summary.nextParticleCount ?? null,
    diagnostics: summary.diagnostics && typeof summary.diagnostics === 'object'
      ? {
          particleCount: summary.diagnostics.particleCount ?? null,
          sourceMassKg: summary.diagnostics.sourceMassKg ?? null,
          nextMassKg: summary.diagnostics.nextMassKg ?? null,
          massDeltaKg: summary.diagnostics.massDeltaKg ?? null,
          maxDisplacementM: summary.diagnostics.maxDisplacementM ?? null,
          maxSpeedMPerS: summary.diagnostics.maxSpeedMPerS ?? null,
          reactionResidentProductMassStatus: summary.diagnostics.reactionResidentProductMassStatus ?? null,
          pressureInterfaceForceApplicationStatus: summary.diagnostics.pressureInterfaceForceApplicationStatus ?? null,
          residentAuthorityLedgerStatus: summary.diagnostics.residentAuthorityLedgerStatus ?? null,
          residentAuthorityWarnings: [...(summary.diagnostics.residentAuthorityWarnings || [])],
          residentAuthorityBlockers: [...(summary.diagnostics.residentAuthorityBlockers || [])],
          residentBufferLeaseLedgerStatus: summary.diagnostics.residentBufferLeaseLedgerStatus ?? null,
          gpuResidentLaneFenceSatisfied: summary.diagnostics.gpuResidentLaneFenceSatisfied === true
        }
      : null
  };
}

export function createMlsMpmResidentStepsCommitDeltaRecord(ctx, execution = {}, {
  taskId = null,
  scope = 'ulg-sph-resident-pass-dag',
  stateKey = null,
  lawGraphNode = null,
  outputFamilies = [],
  gpuResidentLane = null,
  residentSequenceLaneContract = null
} = {}) {
  const stepSummaries = Array.isArray(execution?.stepSummaries) ? execution.stepSummaries : [];
  const finalStepSummary = stepSummaries.length
    ? stepSummaries[stepSummaries.length - 1]
    : ctx.summarizeResidentStepForSequence(execution?.finalStep || execution, Math.max(0, stepSummaries.length - 1));
  const gpuFence = compactGpuFenceForStateDeltaRecord(ctx, execution?.gpuFence || execution?.gpuFenceReport || null);
  const resolvedStateKey = stateKey || gpuFence?.stateKey || gpuResidentLane?.stateKey || null;
  const schroederAdoptedParticleStorageDescriptor =
    execution?.schroederAdoptedParticleStorageDescriptor
    || createSchroederAdoptedParticleStorageDescriptorFromStepRecord(ctx, execution?.finalStep || execution, {
      gpuFence,
      stateKey: resolvedStateKey,
      source: 'ulg-mls-mpm-resident-steps-state-delta',
      taskId
    });
  const completedStepCount = Math.max(0, Math.round(ctx.finiteNumber(execution?.completedStepCount, stepSummaries.length)));
  const chainClock = schroederSpatialChainResidentClock(execution?.finalStep, execution);
  const version = Math.max(
    0,
    Math.round(ctx.finiteNumber(
      execution?.finalStep?.step
        ?? execution?.finalStep?.sequence
        ?? finalStepSummary?.stepIndex
        ?? completedStepCount,
      completedStepCount
    ))
  );
  return bindSchroederSpatialChainResidentDelta({
    schema: ctx.ULG_MLS_MPM_RESIDENT_STEPS_COMMIT_DELTA_SCHEMA,
    taskId: taskId || `ulg:sph-resident-steps:${resolvedStateKey || 'local'}`,
    scope,
    version,
    timestamp: Date.now(),
    payload: {
      schema: ctx.ULG_MLS_MPM_RESIDENT_STEPS_STATE_DELTA_SCHEMA,
      status: execution?.status || 'resident-steps-delta-ready',
      stateKey: resolvedStateKey,
      backend: execution?.backend || null,
      readbackMode: execution?.readbackMode || execution?.finalStep?.readbackMode || null,
      requestedReadbackMode: execution?.requestedReadbackMode || null,
      completedStepCount,
      ...(chainClock ? { chainClock } : {}),
      continuationAvailable: execution?.continuationAvailable === true,
      continuedFromResidentState: execution?.continuedFromResidentState === true,
      residentSourceMode: execution?.residentSourceMode || null,
      lawGraphNode: lawGraphNode || execution?.lawGraphNode || null,
      outputFamilies: [...(outputFamilies || [])],
      gpuFence,
      retainedBufferRefs: [...(gpuFence?.retainedBufferRefs || [])],
      schroederAdoptedParticleStorageDescriptor,
      schroederParticleStorageContinuationAvailable:
        schroederAdoptedParticleStorageDescriptor?.ready === true,
      schroederParticleStorageStateManagerAdmissionRequired:
        schroederAdoptedParticleStorageDescriptor?.stateManagerAdmissionRequired === true,
      schroederParticleStorageRawGpuBufferTransferDetected:
        schroederAdoptedParticleStorageDescriptor?.rawGpuBufferTransferDetected === true,
      gpuResidentLaneRequirement: gpuResidentLane || execution?.gpuResidentLaneRequirement || null,
      residentSequenceLaneContract: residentSequenceLaneContract || execution?.residentSequenceLaneContract || null,
      finalStep: compactResidentStepSummaryForStateDelta(finalStepSummary),
      stepSummaries: stepSummaries.slice(-4).map((summary) => compactResidentStepSummaryForStateDelta(summary)),
      fullParticleReadbackPerformed:
        explicitBooleanOrNull(execution?.fullParticleReadbackPerformed),
      fullParticleReadbackFree:
        explicitBooleanOrNull(execution?.fullParticleReadbackFree),
      residentContinuationReady:
        explicitBooleanOrNull(execution?.residentContinuationReady),
      ...pageVisibleTelemetry(execution),
      gpuAuthoritativeState: execution?.finalStep?.gpuAuthoritativeState === true,
      scientificValidation: false,
      sphValidation: false,
      phaseChangeValidation: false,
      fullPhysicsValidation: false
    }
  }, execution?.finalStep);
}

export function attachResidentGpuLaneExecutionRecord(ctx, step, { lease = null, execution = null, error = null } = {}) {
  const gpuFence = execution?.gpuFence || execution?.lease?.gpuFence || null;
  step.gpuResidentLane = {
    schema: ctx.ULG_MLS_MPM_RESIDENT_GPU_LANE_ADAPTER_SCHEMA,
    status: error ? 'gpu-resident-lane-error' : (execution ? 'gpu-resident-lane-completed' : (lease ? 'gpu-resident-lane-lease-active' : 'gpu-resident-lane-not-configured')),
    lease,
    execution,
    gpuFence,
    error: error ? (error instanceof Error ? error.message : String(error)) : null
  };
  step.gpuResidentLaneStatus = step.gpuResidentLane.status;
  step.gpuResidentLaneLeaseId = lease?.leaseId || execution?.lease?.leaseId || null;
  step.gpuResidentLaneFenceStatus = gpuFence?.status || null;
  step.gpuResidentLaneFenceSatisfied = gpuFence?.fenceSatisfied === true;
  step.gpuResidentLaneRetainedBufferRefs = [...(gpuFence?.retainedBufferRefs || lease?.retainedBufferRefs || [])];
  if (step.diagnostics) {
    step.diagnostics.gpuResidentLaneStatus = step.gpuResidentLaneStatus;
    step.diagnostics.gpuResidentLaneLeaseId = step.gpuResidentLaneLeaseId;
    step.diagnostics.gpuResidentLaneFenceStatus = step.gpuResidentLaneFenceStatus;
    step.diagnostics.gpuResidentLaneFenceSatisfied = step.gpuResidentLaneFenceSatisfied;
    step.diagnostics.gpuResidentLaneRetainedBufferRefCount = step.gpuResidentLaneRetainedBufferRefs.length;
  }
  return step;
}

export function computeResidentLaneTaskCopyBudgetRecord(ctx, {
  sphParticleState,
  mlsMpmParticleState,
  sphParticleUpload = null,
  mlsMpmParticleUpload = null,
  readbackMode = ctx.FULL_READBACK_MODE,
  gpuResidentLaneCopyBudget = null,
  copyBudget = null
} = {}) {
  if (copyBudget && typeof copyBudget === 'object') return { ...copyBudget };
  if (gpuResidentLaneCopyBudget && typeof gpuResidentLaneCopyBudget === 'object') return { ...gpuResidentLaneCopyBudget };
  return estimateResidentGpuLaneCopyBudgetRecord(ctx, {
    sphParticleState,
    mlsMpmParticleState,
    sphParticleUpload,
    mlsMpmParticleUpload,
    readbackMode
  });
}

export function summarizeMlsMpmResidentHotLoopBudgetRecord(ctx, {
  sphParticleState,
  mlsMpmParticleState,
  sphParticleUpload = null,
  mlsMpmParticleUpload = null,
  readbackMode = ctx.FULL_READBACK_MODE,
  stepCount = 1,
  compactSummaryMode = ctx.MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_EVERY_STEP,
  activeGridDispatchPolicy = null,
  gpuResidentLaneCopyBudget = null,
  copyBudget = null
} = {}) {
  const normalizedReadbackMode = readbackMode === ctx.NO_FULL_READBACK_MODE
    ? ctx.NO_FULL_READBACK_MODE
    : ctx.FULL_READBACK_MODE;
  const normalizedStepCount = Math.max(1, Math.round(ctx.finiteNumber(stepCount, 1)));
  const normalizedCompactSummaryMode = ctx.normalizeMlsMpmResidentCompactSummaryMode(compactSummaryMode);
  const summarizedStepCount = ctx.compactSummaryStepCountForMode({
    readbackMode: normalizedReadbackMode,
    compactSummaryMode: normalizedCompactSummaryMode,
    stepCount: normalizedStepCount
  });
  const singleStepCopyBudget = computeResidentLaneTaskCopyBudgetRecord(ctx, {
    sphParticleState,
    mlsMpmParticleState,
    sphParticleUpload,
    mlsMpmParticleUpload,
    readbackMode: normalizedReadbackMode,
    gpuResidentLaneCopyBudget,
    copyBudget
  });
  const normalizedCopyBudget = normalizedReadbackMode === ctx.NO_FULL_READBACK_MODE
    ? {
        ...singleStepCopyBudget,
        readbackBytes: ctx.COMPACT_SUMMARY_READBACK_BYTES * summarizedStepCount,
        compactSummaryBytes: ctx.COMPACT_SUMMARY_READBACK_BYTES * summarizedStepCount
      }
    : {
        ...singleStepCopyBudget,
        readbackBytes: singleStepCopyBudget.readbackBytes * normalizedStepCount
      };
  const activeGridEnabled = activeGridDispatchPolicy?.enabled === true;
  const noFullReadback = normalizedReadbackMode === ctx.NO_FULL_READBACK_MODE;
  const noSummaryReadback = noFullReadback
    && !ctx.compactSummaryModeRequestsReadback(normalizedCompactSummaryMode);
  const activeGridPlanOnlySummary = noFullReadback
    && normalizedCompactSummaryMode === ctx.MLS_MPM_RESIDENT_COMPACT_SUMMARY_MODE_PLAN_ONLY;
  const status = noFullReadback
    ? (noSummaryReadback
        ? (activeGridPlanOnlySummary
            ? 'webgpu-ocean-hot-loop-active-grid-plan-only-budget'
            : 'webgpu-ocean-hot-loop-no-readback-budget')
        : 'webgpu-ocean-hot-loop-compact-summary-budget')
    : 'full-readback-transition-budget';
  return {
    schema: ctx.ULG_MLS_MPM_WEBGPU_OCEAN_HOT_LOOP_BUDGET_SCHEMA,
    status,
    readbackMode: normalizedReadbackMode,
    stepCount: normalizedStepCount,
    compactSummaryMode: normalizedCompactSummaryMode,
    compactSummaryStepCount: summarizedStepCount,
    normalHotLoopReadbackFree: noFullReadback,
    noSummaryReadback,
    activeGridPlanOnlySummary,
    activeGridEnabled,
    activeGridDispatchPolicyStatus: activeGridDispatchPolicy?.promotionStatus || null,
    activeGridDispatchPlanRefreshMode:
      activeGridDispatchPolicy?.activeGridDispatchPlanRefreshMode || null,
    activeGridDispatchPlanFinalOnly:
      activeGridDispatchPolicy?.activeGridDispatchPlanRefreshMode === ctx.MLS_MPM_ACTIVE_GRID_PLAN_REFRESH_MODE_FINAL_ONLY,
    uploadBytes: normalizedCopyBudget.uploadBytes ?? 0,
    readbackBytes: normalizedCopyBudget.readbackBytes ?? 0,
    retainedBytes: normalizedCopyBudget.retainedBytes ?? 0,
    compactSummaryBytes: normalizedCopyBudget.compactSummaryBytes ?? 0,
    fullReadbackReason: normalizedCopyBudget.fullReadbackReason ?? null,
    singleStepCopyBudget,
    copyBudget: normalizedCopyBudget
  };
}

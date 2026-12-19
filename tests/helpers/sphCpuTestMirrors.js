// Node-host-test-only CPU reference mirrors for MLS-MPM physics invariants tests.
// Never imported by production `src/` or Vite browser bundles.

import { registerSphCpuTestMirror } from '../../src/runtime/sph/sphTestCpuMirrorHook.js';
import {
  MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT,
  SPH_GPU_PARTICLE_STATE_ROW_LAYOUT,
  SPH_GPU_PARTICLE_THERMO_ROW_LAYOUT,
  SPH_GPU_REACTION_GAS_PRODUCT_ROW_LAYOUT,
  SPH_GPU_REACTION_HEADER_ROW_LAYOUT,
  SPH_GPU_REACTION_PRODUCT_PHASE_ROW_LAYOUT,
  SPH_GPU_REACTION_PRODUCT_TERM_ROW_LAYOUT,
  SPH_GPU_REACTION_REACTANT_TERM_ROW_LAYOUT,
  SPH_GPU_REACTION_RECORD_ROW_LAYOUT,
  ULG_CLOSURE_LAW_GRAPH_SCHEMA,
  ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA,
  ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA,
  ULG_SPH_GPU_REACTION_STEP_SCHEMA,
  ULG_SPH_GPU_REACTION_TABLE_SCHEMA,
  ULG_SPH_GPU_THERMAL_CLOSURE_GRAPH_SET_SCHEMA,
  ULG_SPH_GPU_THERMAL_MATERIAL_TABLE_SCHEMA,
  ULG_SPH_GPU_THERMAL_PHASE_RESPONSE_TABLE_SCHEMA,
  ULG_SPH_GPU_THERMAL_STEP_SCHEMA
} from '../../ulg-gpu-abi/src/index.js';
import {
  SPH_GAS_CONSTITUTIVE_SCHEMA,
  evaluateSphGasSoundSpeed
} from '../../ulg-gpu-abi/src/sphGasConstitutive.js';
import {
  SPH_REACTION_STRICT_GATE_BLOCKER,
  SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE,
  SPH_REACTION_STRICT_GATE_INDEX,
  SPH_REACTION_STRICT_GATE_MAX_ATOMIC_NUMBER,
  SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_MAGIC,
  SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_STATUS,
  SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_VERSION,
  SPH_REACTION_STRICT_GATE_SHADOW_PLANE_COUNT,
  SPH_REACTION_STRICT_GATE_SHADOW_ROW_WORDS,
  SPH_REACTION_STRICT_GATE_STATIC_BLOCKER_MASK,
  SPH_REACTION_STRICT_GATE_STATUS,
  SPH_REACTION_STRICT_GATE_VERSION,
  ULG_SPH_REACTION_STRICT_GATE_CONTROL_SCHEMA,
  createSphReactionStrictGateBlockedSentinel,
  decodeSphReactionStrictGateProducerReceipt,
  sphReactionStrictGateBitsToF32,
  sphReactionStrictGateF32ToBits,
  validateSphReactionStrictGateControl,
  validateSphReactionStrictGateProducerReceipt
} from '../../ulg-gpu-abi/src/sphReactionStrictGate.js';
import { evaluateClosureLawGraphCpu } from '../../src/runtime/closureLawGraph.js';
import { GPU_PHASE_IDS } from '../../src/runtime/material/opticalGpuBuffers.js';
import {
  resolveSphThermalEnvironmentAuthority,
  resolveSphWallReservoirAuthority
} from '../../src/runtime/thermalEnvironmentAuthority.js';
import { assertNoCondensableCaloricReactionTable } from '../../src/runtime/sph/sphCondensableCaloricTable.js';
import { assertSphCondensableInitializationMatches } from '../../src/runtime/sph/sphCondensableParticleInitialization.js';
import {
  MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
  SPH_GPU_PARTICLE_STATE_FLOATS,
  SPH_GPU_PARTICLE_THERMO_FLOATS,
  assertSphLegacyMassPathAllowed
} from '../../src/runtime/sph/sphGpuBuffers.js';
import { createGpuReadbackTelemetry } from '../../src/runtime/sph/sphGpuReadbackTelemetry.js';
import { sphReactionHeatProxyGaugeAdmits } from '../../src/runtime/sph/sphReactionHeatProxyGauge.js';
import {
  assertSphReactionEnergyAuthority,
  sampleCurve,
  sphReactionEnergyEntry,
  sphReactionEnergySourceState
} from '../../src/runtime/sph/sphReactionEnergyAuthority.js';
import { createResidentProductMassHandle } from '../../src/runtime/sph/sphReactionGpuSummary.js';
import {
  SPH_THERMAL_AMBIENT_TEMPERATURE_K_DEFAULT,
  SPH_THERMAL_CLOSURE_GRAPH_SLOTS,
  SPH_THERMAL_PAIR_CONDUCTION_RATE_DEFAULT,
  SPH_THERMAL_RADIATION_PAIR_RANGE_RADII,
  SPH_THERMAL_STEFAN_BOLTZMANN_W_PER_M2_K4,
  ULG_SPH_THERMAL_MATERIAL_BANK_WARM_INPUT_CONSUMER_SCHEMA,
  clampOpenReservoirSpecificEnergyDeltaToEnergyDomain,
  resolveThermalCarrierEnergyDomainForTemperatureRangeFromTable,
  resolveThermalCarrierEnergyDomainFromTable,
  resolveThermalCarrierReachableEnergyDomainFromTable,
  resolveThermalCarrierTemperatureSlopeFromTable,
  resolveThermalConductivityFromTable,
  resolveThermalPhaseResponseFromTable,
  resolveThermalResponseGraphArtifacts,
  resolveThermalStateFromTable,
  thermalEmissivityFromTable
} from '../../src/runtime/sph/sphThermalGpuKernel.js';
import {
  SPH_REACTION_HEADER_FLOATS,
  SPH_REACTION_PRODUCT_PHASE_FLOATS,
  SPH_REACTION_PRODUCT_TERM_FLOATS,
  SPH_REACTION_REACTANT_TERM_FLOATS,
  SPH_REACTION_RECORD_FLOATS,
  inspectSphReactionStoichiometryContract
} from '../../src/runtime/sph/sphReactionGpuKernel.js';

function resolveThermalBoilingFrontFromTable(thermalMaterialTable, materialId) {
  if (!thermalMaterialTable) return null;
  const vapRecords = thermalMaterialTable.explicitVaporizationRecords;
  const segments = thermalMaterialTable.segments;
  const segCount = thermalMaterialTable.segmentCount || 0;
  const SEG_FLOATS = 12;
  const VAP_FLOATS = 8;
  if (vapRecords instanceof Float32Array && vapRecords.length >= VAP_FLOATS && segments instanceof Float32Array) {
    const vapCount = Math.floor(vapRecords.length / VAP_FLOATS);
    const branchEnergyAt = (phaseId, tempK) => {
      for (let s = 0; s < segCount; s += 1) {
        const o = s * SEG_FLOATS;
        if (
          segments[o] === materialId
          && segments[o + 1] > 2.5
          && Math.round(segments[o + 2]) === phaseId
          && Math.round(segments[o + 3]) === phaseId
          && segments[o + 6] < segments[o + 7]
          && tempK >= segments[o + 6]
          && tempK <= segments[o + 7]
        ) {
          return segments[o + 4] + (tempK - segments[o + 6]) * (segments[o + 5] - segments[o + 4]) / (segments[o + 7] - segments[o + 6]);
        }
      }
      return Number.NaN;
    };
    for (let v = 0; v < vapCount; v += 1) {
      const b = v * VAP_FLOATS;
      if (vapRecords[b] !== materialId) continue;
      const tRef = vapRecords[b + 1];
      const pRef = vapRecords[b + 2];
      const hFg = vapRecords[b + 3];
      const dcp = vapRecords[b + 4];
      const rGas = vapRecords[b + 5];
      const vLiq = vapRecords[b + 6];
      const ladderP = vapRecords[b + 7];
      let liqLo = Number.NaN;
      let liqHi = Number.NaN;
      for (let s = 0; s < segCount; s += 1) {
        const o = s * SEG_FLOATS;
        if (segments[o] === materialId && segments[o + 1] > 2.5 && Math.round(segments[o + 2]) === 2 && Math.round(segments[o + 3]) === 2) {
          liqLo = segments[o + 6];
          liqHi = segments[o + 7];
          break;
        }
      }
      if (!(liqLo > 0 && liqHi > liqLo)) break;
      const excess = (tempK) => {
        const dt = tempK - tRef;
        return Math.log(pRef)
          + (hFg / rGas) * (dt / tRef) / tempK
          + (dcp / rGas) * (Math.log(1 + dt / tRef) - dt / tempK)
          + vLiq * (ladderP - pRef) / (rGas * tempK)
          - Math.log(ladderP);
      };
      if (!(excess(liqLo) < 0 && excess(liqHi) > 0)) break;
      let lo = liqLo;
      let hi = liqHi;
      for (let iter = 0; iter < 48; iter += 1) {
        const mid = 0.5 * (lo + hi);
        if (excess(mid) > 0) hi = mid; else lo = mid;
      }
      const tBoilK = Math.fround(hi);
      const uLSat = Math.fround(branchEnergyAt(2, tBoilK));
      const uGSat = Math.fround(branchEnergyAt(3, tBoilK));
      if (Number.isFinite(tBoilK) && tBoilK > 0 && Number.isFinite(uLSat) && Number.isFinite(uGSat) && uGSat > uLSat) {
        return { tBoilK, uLSat, uGSat };
      }
      break;
    }
  }
  if (segments instanceof Float32Array) {
    for (let s = 0; s < segCount; s += 1) {
      const o = s * SEG_FLOATS;
      if (
        segments[o] === materialId
        && Math.abs(segments[o + 1] - 2) < 0.5
        && Math.round(segments[o + 2]) === 2
        && Math.round(segments[o + 3]) === 3
        && segments[o + 5] > segments[o + 4]
        && segments[o + 6] > 0
      ) {
        return { tBoilK: segments[o + 6], uLSat: segments[o + 4], uGSat: segments[o + 5] };
      }
    }
  }
  return null;
}

function predictMlsMpmMechanicsCpuTestImpl(
  {
    sphParticleState,
    mlsMpmParticleState,
    dt = 4e-4,
    gravityMPerS2,
    boxDimsM
  } = {},
  deps
) {
  const {
    assertPackedInputs,
    finiteNumber,
    finiteVector3,
    DEFAULT_GRAVITY_M_PER_S2,
    DEFAULT_BOX_DIMS_M,
    SPH_GPU_PARTICLE_STATE_FLOATS,
    MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
    multiplyGradF,
    det3,
    isotropicF,
    outputEnvelope
  } = deps;
  assertPackedInputs({ sphParticleState, mlsMpmParticleState });
  const particleCount = sphParticleState.particleCount;
  const dtSeconds = finiteNumber(dt, 4e-4);
  const gravity = finiteVector3(gravityMPerS2 ?? DEFAULT_GRAVITY_M_PER_S2, DEFAULT_GRAVITY_M_PER_S2);
  const dims = finiteVector3(boxDimsM ?? DEFAULT_BOX_DIMS_M, DEFAULT_BOX_DIMS_M);
  const state = new Float32Array(sphParticleState.state);
  const mechanics = new Float32Array(mlsMpmParticleState.mechanics);

  for (let index = 0; index < particleCount; index += 1) {
    const stateOffset = index * SPH_GPU_PARTICLE_STATE_FLOATS;
    const mechanicsOffset = index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
    const position = [
      state[stateOffset],
      state[stateOffset + 1],
      state[stateOffset + 2]
    ];
    const velocity = [
      state[stateOffset + 4] + gravity[0] * dtSeconds,
      state[stateOffset + 5] + gravity[1] * dtSeconds,
      state[stateOffset + 6] + gravity[2] * dtSeconds
    ];
    for (let axis = 0; axis < 3; axis += 1) {
      position[axis] += velocity[axis] * dtSeconds;
      if (position[axis] < 0) {
        position[axis] = 0;
        if (velocity[axis] < 0) velocity[axis] = 0;
      } else if (position[axis] > dims[axis]) {
        position[axis] = dims[axis];
        if (velocity[axis] > 0) velocity[axis] = 0;
      }
    }
    state[stateOffset] = position[0];
    state[stateOffset + 1] = position[1];
    state[stateOffset + 2] = position[2];
    state[stateOffset + 4] = velocity[0];
    state[stateOffset + 5] = velocity[1];
    state[stateOffset + 6] = velocity[2];

    const F = [
      mechanics[mechanicsOffset],
      mechanics[mechanicsOffset + 1],
      mechanics[mechanicsOffset + 2],
      mechanics[mechanicsOffset + 3],
      mechanics[mechanicsOffset + 4],
      mechanics[mechanicsOffset + 5],
      mechanics[mechanicsOffset + 6],
      mechanics[mechanicsOffset + 7],
      mechanics[mechanicsOffset + 8]
    ];
    const C = [
      mechanics[mechanicsOffset + 9],
      mechanics[mechanicsOffset + 10],
      mechanics[mechanicsOffset + 11],
      mechanics[mechanicsOffset + 12],
      mechanics[mechanicsOffset + 13],
      mechanics[mechanicsOffset + 14],
      mechanics[mechanicsOffset + 15],
      mechanics[mechanicsOffset + 16],
      mechanics[mechanicsOffset + 17]
    ];
    let nextF = multiplyGradF(F, C, dtSeconds);
    let nextJ = det3(nextF);
    if (mechanics[mechanicsOffset + 20] < 0.5) {
      nextF = isotropicF(Math.max(nextJ, 0.05));
      nextJ = det3(nextF);
    }
    if (nextJ < 0.1) {
      nextF = isotropicF(0.1);
      nextJ = det3(nextF);
    }
    mechanics.set(nextF, mechanicsOffset);
    mechanics[mechanicsOffset + 18] = nextJ;
  }

  return outputEnvelope({
    backend: 'cpu-reference',
    sphParticleState,
    mlsMpmParticleState,
    state,
    mechanics,
    dt: dtSeconds,
    gravityMPerS2: gravity,
    boxDimsM: dims
  });
}

function updateMlsMpmGridCpuTestImpl(
  {
    p2gGridProjection,
    dt = p2gGridProjection?.dt ?? 0,
    gravityMPerS2,
    boxDimsM,
    cflFactor,
    pressureInterfaceForceSolver = null,
    pressureInterfaceGridForceAdmission = null,
    wallBarrierElasticStiffnessNPerM,
    wallBarrierMaterialBulkModulusPa = 0,
    wallBarrierMaterialShearModulusPa = 0,
    algorithmMaterialContactRows = null,
    wallBarrierContactScale,
    wallBarrierMinGapM
  } = {},
  deps
) {
  const {
    finiteNumber,
    finiteVector3,
    DEFAULT_GRAVITY_M_PER_S2,
    DEFAULT_BOX_DIMS_M,
    DEFAULT_CFL_FACTOR,
    DEFAULT_WALL_BARRIER_ELASTIC_STIFFNESS_N_PER_M,
    DEFAULT_WALL_BARRIER_CONTACT_SCALE,
    DEFAULT_WALL_BARRIER_MIN_GAP_M,
    MLS_MPM_GPU_GRID_NODE_FLOATS,
    MLS_MPM_GPU_GRID_VELOCITY_FLOATS,
    pressureInterfaceForceSolverAllowsGridApplication,
    pressureInterfaceGridForceAdmissionAllowsApplication,
    pressureForceRowsFromSolver,
    pressureForceRowCountFromSolver,
    resolveWallBarrierElasticStiffness,
    createWallBarrierContactSummary,
    clamp01,
    mlsMpmWallBarrierContactResponse,
    recordWallBarrierContact,
    pressureInterfaceImpulseForNode,
    clampMlsMpmVelocityToCfl,
    outputEnvelope,
    pressureInterfaceForceApplicationSummary
  } = deps;

  const dtSeconds = finiteNumber(dt, 0);
  const gravity = finiteVector3(gravityMPerS2 ?? DEFAULT_GRAVITY_M_PER_S2, DEFAULT_GRAVITY_M_PER_S2);
  const dims = finiteVector3(boxDimsM ?? DEFAULT_BOX_DIMS_M, DEFAULT_BOX_DIMS_M);
  const cfl = finiteNumber(cflFactor ?? DEFAULT_CFL_FACTOR, DEFAULT_CFL_FACTOR);
  const gridSpacingM = finiteNumber(p2gGridProjection.gridSpacingM, 0);
  const boundaryEpsilonM = Math.max(1e-7, Math.abs(gridSpacingM) * 1e-6);
  const floorNoSlipLimitM = gridSpacingM - boundaryEpsilonM;
  const vmax = dtSeconds > 0 ? (cfl * gridSpacingM) / dtSeconds : Number.POSITIVE_INFINITY;
  const source = p2gGridProjection.gridNodes;
  const updatedGridNodes = new Float32Array(p2gGridProjection.gridNodeCount * MLS_MPM_GPU_GRID_VELOCITY_FLOATS);
  const pressureForceApplicationApproved = pressureInterfaceForceSolverAllowsGridApplication(pressureInterfaceForceSolver)
    && pressureInterfaceGridForceAdmissionAllowsApplication({
      pressureInterfaceGridForceAdmission,
      pressureInterfaceForceSolver,
      forceRowCount: pressureInterfaceForceSolver?.forceRowCount ?? 0
    }).approved === true;
  const pressureForceRows = pressureForceApplicationApproved
    ? pressureForceRowsFromSolver(pressureInterfaceForceSolver)
    : null;
  const pressureForceRowCount = pressureForceApplicationApproved
    ? pressureForceRowCountFromSolver(pressureInterfaceForceSolver, pressureForceRows)
    : 0;
  const appliedImpulseNSeconds = [0, 0, 0];
  const elasticStiffness = resolveWallBarrierElasticStiffness({
    wallBarrierElasticStiffnessNPerM: wallBarrierElasticStiffnessNPerM ?? DEFAULT_WALL_BARRIER_ELASTIC_STIFFNESS_N_PER_M,
    wallBarrierMaterialBulkModulusPa,
    wallBarrierMaterialShearModulusPa,
    supportLengthM: gridSpacingM,
    algorithmMaterialContactRows
  });
  const wallBarrierContact = createWallBarrierContactSummary({
    status: 'wall-barrier-contact-applied-cpu-reference',
    wallBarrierElasticStiffnessNPerM: elasticStiffness.elasticNormalStiffnessNPerM,
    elasticStiffnessSource: elasticStiffness.source,
    materialPolicy: elasticStiffness.materialPolicy,
    bulkModulusPa: elasticStiffness.bulkModulusPa,
    shearModulusPa: elasticStiffness.shearModulusPa,
    supportLengthM: elasticStiffness.supportLengthM,
    wallBarrierContactScale: clamp01(wallBarrierContactScale ?? DEFAULT_WALL_BARRIER_CONTACT_SCALE),
    wallBarrierMinGapM: Math.max(1e-12, Math.abs(finiteNumber(wallBarrierMinGapM ?? DEFAULT_WALL_BARRIER_MIN_GAP_M, DEFAULT_WALL_BARRIER_MIN_GAP_M)))
  });

  const applyWallBarrierNormal = ({ velocity, axis, normalSign, gapM, nodeMassKg, dampTangential = false }) => {
    const beforeNormalVelocity = velocity[axis] * normalSign;
    const response = mlsMpmWallBarrierContactResponse({
      gapM,
      normalVelocityMPerS: beforeNormalVelocity,
      nodeMassKg,
      dtSeconds,
      elasticNormalStiffnessNPerM: wallBarrierContact.wallBarrierElasticStiffnessNPerM,
      minGapM: wallBarrierContact.wallBarrierMinGapM,
      stiffnessScale: wallBarrierContact.wallBarrierContactScale
    });
    recordWallBarrierContact(wallBarrierContact, response);
    velocity[axis] = response.correctedNormalVelocityMPerS * normalSign;
    if (dampTangential && response.responseAlpha > 0) {
      const keep = 1 - response.responseAlpha;
      for (let component = 0; component < 3; component += 1) {
        if (component !== axis) velocity[component] *= keep;
      }
      if (response.responseAlpha >= 1 - 1e-6) {
        for (let component = 0; component < 3; component += 1) {
          if (component !== axis) velocity[component] = 0;
        }
      }
    }
  };

  for (let offset = 0; offset < source.length; offset += MLS_MPM_GPU_GRID_NODE_FLOATS) {
    const mass = source[offset];
    const out = offset;
    const nodePosition = [source[offset + 4], source[offset + 5], source[offset + 6]];
    const pressureImpulse = mass > 0
      ? pressureInterfaceImpulseForNode({
        nodePosition,
        gridSpacingM,
        dtSeconds,
        forceRows: pressureForceRows,
        forceRowCount: pressureForceRowCount
      })
      : [0, 0, 0];
    if (mass > 0) {
      appliedImpulseNSeconds[0] += pressureImpulse[0];
      appliedImpulseNSeconds[1] += pressureImpulse[1];
      appliedImpulseNSeconds[2] += pressureImpulse[2];
    }
    let velocity = [0, 0, 0];
    let status = 0;
    if (mass > 0) {
      velocity = [
        (source[offset + 1] + pressureImpulse[0]) / mass + dtSeconds * gravity[0],
        (source[offset + 2] + pressureImpulse[1]) / mass + dtSeconds * gravity[1],
        (source[offset + 3] + pressureImpulse[2]) / mass + dtSeconds * gravity[2]
      ];
      velocity = clampMlsMpmVelocityToCfl(velocity, vmax);
      if (nodePosition[1] < floorNoSlipLimitM) {
        applyWallBarrierNormal({
          velocity,
          axis: 1,
          normalSign: 1,
          nodeMassKg: mass,
          gapM: Math.max(0, nodePosition[1]),
          dampTangential: true
        });
      }
      if (nodePosition[0] < gridSpacingM - boundaryEpsilonM && velocity[0] < 0) applyWallBarrierNormal({
        velocity,
        axis: 0,
        normalSign: 1,
        nodeMassKg: mass,
        gapM: Math.max(0, nodePosition[0])
      });
      if (nodePosition[0] > dims[0] - gridSpacingM + boundaryEpsilonM && velocity[0] > 0) applyWallBarrierNormal({
        velocity,
        axis: 0,
        normalSign: -1,
        nodeMassKg: mass,
        gapM: Math.max(0, dims[0] - nodePosition[0])
      });
      if (nodePosition[1] > dims[1] - gridSpacingM + boundaryEpsilonM && velocity[1] > 0) applyWallBarrierNormal({
        velocity,
        axis: 1,
        normalSign: -1,
        nodeMassKg: mass,
        gapM: Math.max(0, dims[1] - nodePosition[1])
      });
      if (nodePosition[2] < gridSpacingM - boundaryEpsilonM && velocity[2] < 0) applyWallBarrierNormal({
        velocity,
        axis: 2,
        normalSign: 1,
        nodeMassKg: mass,
        gapM: Math.max(0, nodePosition[2])
      });
      if (nodePosition[2] > dims[2] - gridSpacingM + boundaryEpsilonM && velocity[2] > 0) applyWallBarrierNormal({
        velocity,
        axis: 2,
        normalSign: -1,
        nodeMassKg: mass,
        gapM: Math.max(0, dims[2] - nodePosition[2])
      });
      velocity = clampMlsMpmVelocityToCfl(velocity, vmax);
      status = 1;
    }
    updatedGridNodes.set([
      mass,
      velocity[0],
      velocity[1],
      velocity[2],
      nodePosition[0],
      nodePosition[1],
      nodePosition[2],
      status
    ], out);
  }

  return outputEnvelope({
    backend: 'cpu-reference',
    p2gGridProjection,
    updatedGridNodes,
    dt: dtSeconds,
    gravityMPerS2: gravity,
    boxDimsM: dims,
    cflFactor: cfl,
    pressureInterfaceForceSolver,
    wallBarrierContact,
    pressureInterfaceForceApplication: pressureInterfaceForceApplicationSummary({
      pressureInterfaceForceSolver,
      pressureInterfaceGridForceAdmission,
      forceRowCount: pressureForceRowCount,
      appliedImpulseNSeconds,
      appliedImpulseSource: 'grid-node-distributed-impulse',
      impulseProofStatus: 'actual-grid-node-impulse',
      applicationApproved: pressureForceApplicationApproved
    })
  });
}

function applyMlsMpmParticleSeparationCpuTestImpl(
  {
    state,
    mechanics,
    particleCount,
    boxDimsM,
    relaxation,
    normalVelocityDamping,
    gridSpacingM = 0
  } = {},
  deps
) {
  const {
    DEFAULT_BOX_DIMS_M,
    MLS_MPM_PARTICLE_SEPARATION_RELAXATION_DEFAULT,
    MLS_MPM_PARTICLE_SEPARATION_VELOCITY_DAMPING_DEFAULT,
    SPH_GPU_PARTICLE_STATE_FLOATS,
    MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
    finiteNumber,
    clamp,
    finiteVector3,
    separationPhaseClass,
    particleWallClearanceM
  } = deps;
  const alpha = Math.max(finiteNumber(relaxation ?? MLS_MPM_PARTICLE_SEPARATION_RELAXATION_DEFAULT, 0), 0);
  const beta = clamp(finiteNumber(normalVelocityDamping ?? MLS_MPM_PARTICLE_SEPARATION_VELOCITY_DAMPING_DEFAULT, 0), 0, 1);
  if (!(alpha > 0 || beta > 0) || !(particleCount > 1)) return { correctedCount: 0 };
  const dims = finiteVector3(boxDimsM ?? DEFAULT_BOX_DIMS_M, DEFAULT_BOX_DIMS_M);
  const corrections = new Float64Array(particleCount * 6);
  const stateStride = SPH_GPU_PARTICLE_STATE_FLOATS;
  const mechanicsStride = MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
  let correctedCount = 0;
  for (let i = 0; i < particleCount; i += 1) {
    const iState = i * stateStride;
    const iMech = i * mechanicsStride;
    const phaseClass = separationPhaseClass(mechanics, iMech);
    if (phaseClass === 0) continue;
    const massI = state[iState + 3];
    if (!(massI > 0)) continue;
    const restVolumeI = Math.max(mechanics[iMech + 19], 0);
    if (!(restVolumeI > 0)) continue;
    const dSelf = Math.cbrt(Math.max(restVolumeI, 1e-18));
    const wSelf = 1 / Math.max(massI, 1e-30);
    let dxX = 0; let dxY = 0; let dxZ = 0;
    let dvX = 0; let dvY = 0; let dvZ = 0;
    for (let other = 0; other < particleCount; other += 1) {
      if (other === i) continue;
      const oState = other * stateStride;
      const massOther = state[oState + 3];
      if (!(massOther > 0)) continue;
      const oMech = other * mechanicsStride;
      const otherClass = separationPhaseClass(mechanics, oMech);
      if (otherClass === 0) continue;
      if (phaseClass === 2 && otherClass === 2) continue;
      const restVolumeOther = Math.max(mechanics[oMech + 19], 0);
      if (!(restVolumeOther > 0)) continue;
      const pairRestDistance = 0.5 * (dSelf + Math.cbrt(Math.max(restVolumeOther, 1e-18)));
      const deltaX = state[iState] - state[oState];
      const deltaY = state[iState + 1] - state[oState + 1];
      const deltaZ = state[iState + 2] - state[oState + 2];
      let dist = Math.sqrt(deltaX * deltaX + deltaY * deltaY + deltaZ * deltaZ);
      if (dist >= pairRestDistance) continue;
      let nX = 0; let nY = 1; let nZ = 0;
      if (dist > 1e-9) {
        nX = deltaX / dist; nY = deltaY / dist; nZ = deltaZ / dist;
      } else {
        nY = i > other ? 1 : -1;
        dist = 0;
      }
      const wOther = 1 / Math.max(massOther, 1e-30);
      const share = wSelf / (wSelf + wOther);
      const push = alpha * share * (pairRestDistance - dist);
      dxX += push * nX; dxY += push * nY; dxZ += push * nZ;
      const approach = (state[iState + 4] - state[oState + 4]) * nX
        + (state[iState + 5] - state[oState + 5]) * nY
        + (state[iState + 6] - state[oState + 6]) * nZ;
      if (approach < 0) {
        const impulse = -beta * share * approach;
        dvX += impulse * nX; dvY += impulse * nY; dvZ += impulse * nZ;
      }
    }
    const dxLen = Math.sqrt(dxX * dxX + dxY * dxY + dxZ * dxZ);
    const maxStep = 0.5 * dSelf;
    if (dxLen > maxStep) {
      const scale = maxStep / dxLen;
      dxX *= scale; dxY *= scale; dxZ *= scale;
    }
    if (dxLen > 0 || dvX !== 0 || dvY !== 0 || dvZ !== 0) {
      const base = i * 6;
      corrections[base] = dxX; corrections[base + 1] = dxY; corrections[base + 2] = dxZ;
      corrections[base + 3] = dvX; corrections[base + 4] = dvY; corrections[base + 5] = dvZ;
      correctedCount += 1;
    }
  }
  if (correctedCount === 0) return { correctedCount };
  for (let i = 0; i < particleCount; i += 1) {
    const base = i * 6;
    if (corrections[base] === 0 && corrections[base + 1] === 0 && corrections[base + 2] === 0
      && corrections[base + 3] === 0 && corrections[base + 4] === 0 && corrections[base + 5] === 0) continue;
    const iState = i * stateStride;
    const iMech = i * mechanicsStride;
    const position = [
      state[iState] + corrections[base],
      state[iState + 1] + corrections[base + 1],
      state[iState + 2] + corrections[base + 2]
    ];
    const velocity = [
      state[iState + 4] + corrections[base + 3],
      state[iState + 5] + corrections[base + 4],
      state[iState + 6] + corrections[base + 5]
    ];
    const wallClearance = particleWallClearanceM(mechanics[iMech + 19], dims, gridSpacingM);
    for (let axis = 0; axis < 3; axis += 1) {
      const lower = wallClearance;
      const upper = Math.max(lower, dims[axis] - wallClearance);
      if (position[axis] < lower) {
        position[axis] = lower;
        if (velocity[axis] < 0) velocity[axis] = 0;
      } else if (position[axis] > upper) {
        position[axis] = upper;
        if (velocity[axis] > 0) velocity[axis] = 0;
      }
    }
    state[iState] = position[0];
    state[iState + 1] = position[1];
    state[iState + 2] = position[2];
    state[iState + 4] = velocity[0];
    state[iState + 5] = velocity[1];
    state[iState + 6] = velocity[2];
  }
  return { correctedCount };
}

function reconstructMlsMpmG2pCpuTestImpl(
  {
    sphParticleState,
    mlsMpmParticleState,
    gridUpdate,
    dt = gridUpdate?.dt ?? mlsMpmParticleState?.mechanicsDtS ?? 0,
    boxDimsM,
    internalPressureScale = 1,
    liquidWallDampingAlpha = mlsMpmParticleState?.liquidWallDampingAlpha ?? 0,
    liquidWallDampingDistanceM = mlsMpmParticleState?.liquidWallDampingDistanceM ?? 0,
    particleSeparationRelaxation,
    particleSeparationVelocityDamping
  } = {},
  deps
) {
  const {
    DEFAULT_BOX_DIMS_M,
    MLS_MPM_PARTICLE_SEPARATION_RELAXATION_DEFAULT,
    MLS_MPM_PARTICLE_SEPARATION_VELOCITY_DAMPING_DEFAULT,
    SPH_GPU_PARTICLE_STATE_FLOATS,
    MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
    MLS_MPM_GPU_GRID_VELOCITY_FLOATS,
    EOS_MODEL_IDS,
    assertInputs,
    finiteNumber,
    finiteVector3,
    quadraticWeights,
    inRange,
    gridIndex,
    isCondensedMechanicsRow,
    particleWallClearanceM,
    clamp,
    det3,
    multiplyGradF,
    stabilizeCondensedF,
    isotropicF,
    stabilizeGeneralParticleScaleF,
    applyMlsMpmParticleSeparationCpu,
    outputEnvelope,
    summarizeG2pParticleScaleStability
  } = deps;

  assertInputs({ sphParticleState, mlsMpmParticleState, gridUpdate });
  const dtSeconds = finiteNumber(dt, 0);
  const dims = finiteVector3(boxDimsM ?? DEFAULT_BOX_DIMS_M, DEFAULT_BOX_DIMS_M);
  const invDx = 1 / gridUpdate.gridSpacingM;
  const state = new Float32Array(sphParticleState.state);
  const mechanics = new Float32Array(mlsMpmParticleState.mechanics);
  let particleScaleCapCount = 0;
  let particleScaleInvalidCount = 0;
  let maxRawVolumeRatioJ = 0;
  const cappedSamples = [];

  for (let particleIndex = 0; particleIndex < sphParticleState.particleCount; particleIndex += 1) {
    const stateOffset = particleIndex * SPH_GPU_PARTICLE_STATE_FLOATS;
    const mechanicsOffset = particleIndex * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
    const position0 = [state[stateOffset], state[stateOffset + 1], state[stateOffset + 2]];
    const pGrid = position0.map((value) => value * invDx);
    const base = pGrid.map((value) => Math.floor(value - 0.5));
    const weights = [
      quadraticWeights(pGrid[0] - base[0]),
      quadraticWeights(pGrid[1] - base[1]),
      quadraticWeights(pGrid[2] - base[2])
    ];
    const velocity = [0, 0, 0];
    const C = new Array(9).fill(0);
    let sampledWeight = 0;
    for (let a = 0; a < 3; a += 1) for (let b = 0; b < 3; b += 1) for (let c = 0; c < 3; c += 1) {
      const i = base[0] + a;
      const j = base[1] + b;
      const k = base[2] + c;
      if (!inRange(gridUpdate, i, j, k)) continue;
      const w = weights[0][a] * weights[1][b] * weights[2][c];
      const nodeIndex = gridIndex(gridUpdate, i, j, k);
      const gridOffset = nodeIndex * MLS_MPM_GPU_GRID_VELOCITY_FLOATS;
      const gridMass = gridUpdate.updatedGridNodes[gridOffset];
      const gridStatus = gridUpdate.updatedGridNodes[gridOffset + 7];
      if (!(gridMass > 0) && !(gridStatus > 0)) continue;
      sampledWeight += w;
      const gv = [
        gridUpdate.updatedGridNodes[gridOffset + 1],
        gridUpdate.updatedGridNodes[gridOffset + 2],
        gridUpdate.updatedGridNodes[gridOffset + 3]
      ];
      velocity[0] += w * gv[0];
      velocity[1] += w * gv[1];
      velocity[2] += w * gv[2];
      const dpos = [
        (i - pGrid[0]) * gridUpdate.gridSpacingM,
        (j - pGrid[1]) * gridUpdate.gridSpacingM,
        (k - pGrid[2]) * gridUpdate.gridSpacingM
      ];
      const s = 4 * invDx * invDx * w;
      C[0] += s * gv[0] * dpos[0]; C[1] += s * gv[0] * dpos[1]; C[2] += s * gv[0] * dpos[2];
      C[3] += s * gv[1] * dpos[0]; C[4] += s * gv[1] * dpos[1]; C[5] += s * gv[1] * dpos[2];
      C[6] += s * gv[2] * dpos[0]; C[7] += s * gv[2] * dpos[1]; C[8] += s * gv[2] * dpos[2];
    }
    if (sampledWeight > 1e-8 && sampledWeight < 1 - 1e-6) {
      const normalization = 1 / sampledWeight;
      velocity[0] *= normalization;
      velocity[1] *= normalization;
      velocity[2] *= normalization;
      for (let index = 0; index < C.length; index += 1) C[index] *= normalization;
    }
    const position = [
      position0[0] + dtSeconds * velocity[0],
      position0[1] + dtSeconds * velocity[1],
      position0[2] + dtSeconds * velocity[2]
    ];
    const solid = mechanics[mechanicsOffset + 20] > 0.5;
    const condensed = isCondensedMechanicsRow(mechanics, mechanicsOffset);
    const wallClearance = particleWallClearanceM(mechanics[mechanicsOffset + 19], dims, gridUpdate.gridSpacingM);
    for (let axis = 0; axis < 3; axis += 1) {
      const lower = wallClearance;
      const upper = Math.max(lower, dims[axis] - wallClearance);
      if (position[axis] < lower) {
        position[axis] = lower;
        if (velocity[axis] < 0) velocity[axis] = 0;
      } else if (position[axis] > upper) {
        position[axis] = upper;
        if (velocity[axis] > 0) velocity[axis] = 0;
      }
    }
    const wallDampingAlpha = clamp(finiteNumber(liquidWallDampingAlpha, 0), 0, 1);
    const wallDampingDistance = Math.max(finiteNumber(liquidWallDampingDistanceM, 0), 1e-9);
    if (!solid && condensed && wallDampingAlpha > 0) {
      const floorDistance = Math.max(0, position[1] - wallClearance);
      if (floorDistance < wallDampingDistance) {
        const q = 1 - (floorDistance / wallDampingDistance);
        const keep = clamp(1 - wallDampingAlpha * q * q, 0, 1);
        velocity[0] *= keep;
        velocity[1] *= keep;
        velocity[2] *= keep;
      }
    }
    state[stateOffset] = position[0];
    state[stateOffset + 1] = position[1];
    state[stateOffset + 2] = position[2];
    state[stateOffset + 4] = velocity[0];
    state[stateOffset + 5] = velocity[1];
    state[stateOffset + 6] = velocity[2];

    const eosModelId = Math.round(mechanics[mechanicsOffset + 26]);
    const F = Array.from(mechanics.slice(mechanicsOffset, mechanicsOffset + 9));
    const pressureScale = finiteNumber(internalPressureScale, 1);
    const deformationDisabled = !solid && (eosModelId === EOS_MODEL_IDS.disabled || pressureScale === 0);
    const effectiveC = deformationDisabled ? new Array(9).fill(0) : C;
    let nextF = F;
    let nextJ = finiteNumber(mechanics[mechanicsOffset + 18], det3(F));
    if (!deformationDisabled) {
      nextF = multiplyGradF(F, effectiveC, dtSeconds);
      nextJ = det3(nextF);
      if (condensed) {
        const stabilized = stabilizeCondensedF(
          nextF,
          nextJ,
          mechanics[mechanicsOffset + 18],
          solid
        );
        nextF = stabilized.nextF;
        nextJ = stabilized.nextJ;
      } else if (!solid) {
        nextF = isotropicF(Math.max(nextJ, 0.05));
        nextJ = det3(nextF);
      }
    }
    const scaleStability = stabilizeGeneralParticleScaleF(nextF, nextJ);
    maxRawVolumeRatioJ = Math.max(maxRawVolumeRatioJ, finiteNumber(scaleStability.rawVolumeRatioJ, 0));
    if (scaleStability.capped) {
      particleScaleCapCount += 1;
      if (scaleStability.invalid) particleScaleInvalidCount += 1;
      if (cappedSamples.length < 8) {
        cappedSamples.push({
          particleIndex,
          rawVolumeRatioJ: scaleStability.rawVolumeRatioJ,
          volumeRatioJ: scaleStability.nextJ,
          rawRadiusGrowthRatio: scaleStability.rawVolumeRatioJ != null
            ? Math.cbrt(Math.max(scaleStability.rawVolumeRatioJ, 1e-12))
            : null,
          radiusGrowthRatio: Math.cbrt(Math.max(scaleStability.nextJ, 1e-12)),
          reason: scaleStability.reason
        });
      }
    }
    nextF = scaleStability.nextF;
    nextJ = scaleStability.nextJ;
    mechanics.set(nextF, mechanicsOffset);
    mechanics.set(effectiveC, mechanicsOffset + 9);
    mechanics[mechanicsOffset + 18] = nextJ;
  }

  applyMlsMpmParticleSeparationCpu({
    state,
    mechanics,
    particleCount: sphParticleState.particleCount,
    boxDimsM: dims,
    relaxation: particleSeparationRelaxation
      ?? mlsMpmParticleState?.particleSeparationRelaxation
      ?? MLS_MPM_PARTICLE_SEPARATION_RELAXATION_DEFAULT,
    normalVelocityDamping: particleSeparationVelocityDamping
      ?? mlsMpmParticleState?.particleSeparationVelocityDamping
      ?? MLS_MPM_PARTICLE_SEPARATION_VELOCITY_DAMPING_DEFAULT,
    gridSpacingM: gridUpdate.gridSpacingM
  });

  return outputEnvelope({
    backend: 'cpu-reference',
    sphParticleState,
    mlsMpmParticleState,
    gridUpdate,
    state,
    mechanics,
    dt: dtSeconds,
    boxDimsM: dims,
    internalPressureScale,
    particleScaleStability: summarizeG2pParticleScaleStability({
      backend: 'cpu-reference',
      particleCount: sphParticleState.particleCount,
      mechanics,
      capCount: particleScaleCapCount,
      invalidCount: particleScaleInvalidCount,
      maxRawVolumeRatioJ,
      cappedSamples,
      source: 'cpu-reference-g2p-deformation-update'
    })
  });
}

// ---------------------------------------------------------------------------
// Node-host-test-only Thermal, Reaction, Energy-Authority, and Strict-Gate
// CPU reference mirrors (extracted from pre-cutover commit 55f638ce).
// ---------------------------------------------------------------------------

const THERMAL_SCOPE = 'sph-thermal-closure-table-conduction-walls';
const THERMAL_STATUS = Object.freeze({ ready: 1, missingMaterial: 255 });
const PAIR_CONDUCTION_RELAXATION_LIMIT = 0.25;
const FACE_IDS = ['xMin', 'xMax', 'yMin', 'yMax', 'zMin', 'zMax'];
const FULL_READBACK_MODE = 'full-parity-readback';
const NO_FULL_READBACK_MODE = 'no-full-readback';

const REACTION_SCOPE = 'sph-reaction-mutual-contact-derived-network';
const REACTION_STATUS = Object.freeze({ ready: 1, missingProductMaterial: 255, invalidReaction: 254 });
const PRODUCT_PHASE_STATUS = Object.freeze({ ready: 1, missingPhase: 255 });
const REACTION_TERM_STATUS = Object.freeze({
  ready: 1,
  missingProductPhasePolicy: 254,
  missingMaterialProperties: 255
});
const REACTION_PRODUCT_ROUTING = Object.freeze({ condensed: 0, gas: 1 });

const ATOM_RESIDUAL_ROW_FLOATS = 8;
const ATOM_TERM_ROW_FLOATS = 8;

function finiteNumber(value, fallback = 0) {
  const number = Number(value);
  return Number.isFinite(number) ? number : fallback;
}

function finiteVector3(value, fallback) {
  const source = Array.isArray(value) ? value : fallback;
  return [
    finiteNumber(source?.[0], fallback[0]),
    finiteNumber(source?.[1], fallback[1]),
    finiteNumber(source?.[2], fallback[2])
  ];
}

function harmonicMeanPositive(left, right) {
  if (!(left > 0) || !(right > 0)) return 0;
  return (2 * left * right) / (left + right);
}

function carrierParcelEdgeM(carrier, sphParticleState) {
  const restDensity = finiteNumber(sphParticleState.thermo[carrier.thermoOffset + 3], 0);
  if (!(carrier.massKg > 0) || !(restDensity > 0)) return 0;
  return Math.cbrt(carrier.massKg / restDensity);
}

function particleNominalRadiusM(massKg, restDensityKgPerM3) {
  if (!(massKg > 0) || !(restDensityKgPerM3 > 0)) return 0;
  return Math.cbrt((3 * massKg) / (4 * Math.PI * restDensityKgPerM3));
}

function conductiveSphereContactGeometry(radiusM, otherRadiusM, distanceM) {
  const leftRadius = Math.max(0, finiteNumber(radiusM, 0));
  const rightRadius = Math.max(0, finiteNumber(otherRadiusM, 0));
  const distance = Math.max(0, finiteNumber(distanceM, 0));
  const radiusSum = leftRadius + rightRadius;
  const surfaceGapM = distance - radiusSum;
  if (!(leftRadius > 0) || !(rightRadius > 0) || surfaceGapM >= 0) {
    return {
      contact: false,
      surfaceGapM,
      overlapM: Math.max(0, -surfaceGapM),
      contactAreaM2: 0,
      conductionPathLengthM: distance
    };
  }
  const minRadius = Math.min(leftRadius, rightRadius);
  let contactRadiusSquaredM2;
  if (distance === 0 || distance <= Math.abs(leftRadius - rightRadius)) {
    contactRadiusSquaredM2 = minRadius * minRadius;
  } else {
    const planeFromLeftM = (
      distance * distance
      + leftRadius * leftRadius
      - rightRadius * rightRadius
    ) / (2 * distance);
    contactRadiusSquaredM2 = Math.max(
      0,
      leftRadius * leftRadius - planeFromLeftM * planeFromLeftM
    );
  }
  return {
    contact: contactRadiusSquaredM2 > 0,
    surfaceGapM,
    overlapM: -surfaceGapM,
    contactAreaM2: Math.PI * contactRadiusSquaredM2,
    conductionPathLengthM: distance > 0 ? distance : minRadius
  };
}

function radiativeViewAreaM2(rI, rJ, distanceM) {
  if (!(rI > 0) || !(rJ > 0)) return 0;
  const d2 = Math.max(distanceM * distanceM, 1e-12);
  const geometric = Math.PI * rI * rI * (rJ * rJ) / (4 * d2);
  const rMin = Math.min(rI, rJ);
  return Math.min(geometric, Math.PI * rMin * rMin);
}

function wallTemp(wallTemperaturesK, faceId) {
  return finiteNumber(wallTemperaturesK?.[faceId], 0);
}

function wallDistance(position, boxDimsM, faceIndex) {
  if (faceIndex === 0) return position[0];
  if (faceIndex === 1) return boxDimsM[0] - position[0];
  if (faceIndex === 2) return position[1];
  if (faceIndex === 3) return boxDimsM[1] - position[1];
  if (faceIndex === 4) return position[2];
  return boxDimsM[2] - position[2];
}

function clampWallSpecificEnergyDelta({ dUSpecific, temperatureK, wallTemperatureK, temperatureSlopeKdPerJPerKg }) {
  if (!(temperatureSlopeKdPerJPerKg > 0)) return dUSpecific;
  if (!Number.isFinite(dUSpecific) || !Number.isFinite(temperatureK) || !Number.isFinite(wallTemperatureK)) return dUSpecific;
  const nextTemperatureK = temperatureK + dUSpecific * temperatureSlopeKdPerJPerKg;
  const crossesColdWall = temperatureK > wallTemperatureK && nextTemperatureK < wallTemperatureK;
  const crossesHotWall = temperatureK < wallTemperatureK && nextTemperatureK > wallTemperatureK;
  if (!crossesColdWall && !crossesHotWall) return dUSpecific;
  return (wallTemperatureK - temperatureK) / temperatureSlopeKdPerJPerKg;
}

function clampPairConductionEnergy({
  dE,
  temperatureK,
  otherTemperatureK,
  temperatureSlopeKdPerJPerKg,
  otherTemperatureSlopeKdPerJPerKg,
  massKg,
  otherMassKg
}) {
  if (!Number.isFinite(dE) || dE === 0) return 0;
  const gapK = otherTemperatureK - temperatureK;
  if (!Number.isFinite(gapK) || gapK === 0 || Math.sign(dE) !== Math.sign(gapK)) return dE;
  const responsePerJ = (temperatureSlopeKdPerJPerKg / Math.max(massKg, 1e-30))
    + (otherTemperatureSlopeKdPerJPerKg / Math.max(otherMassKg, 1e-30));
  if (!(responsePerJ > 0)) return dE;
  const equalizingEnergyJ = Math.abs(gapK) / responsePerJ;
  const limitJ = equalizingEnergyJ * PAIR_CONDUCTION_RELAXATION_LIMIT;
  return Math.sign(dE) * Math.min(Math.abs(dE), limitJ);
}

function writeResolvedThermoRow(thermo, index, materialId, resolved, sourceThermo2) {
  const offset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
  thermo[offset] = materialId;
  thermo[offset + 1] = resolved.phaseId;
  thermo[offset + 2] = resolved.temperatureK;
  thermo[offset + 3] = resolved.restDensityKgPerM3;
  thermo[offset + 4] = resolved.phaseFractions.solid;
  thermo[offset + 5] = resolved.phaseFractions.liquid;
  thermo[offset + 6] = resolved.phaseFractions.gas;
  thermo[offset + 7] = resolved.phaseFractions.plasma;
  thermo[offset + 8] = sourceThermo2[0];
  thermo[offset + 9] = sourceThermo2[1];
  thermo[offset + 10] = resolved.status;
  thermo[offset + 11] = sourceThermo2[3] ?? 0;
}

function materialBankWarmInputConsumerSummary({ table = null, matchedMaterialCount = 0 } = {}) {
  const sourceRowCount = Math.max(0, Math.round(finiteNumber(table?.rowCount, 0)));
  const matchedCount = Math.max(0, Math.round(finiteNumber(matchedMaterialCount, 0)));
  return {
    schema: ULG_SPH_THERMAL_MATERIAL_BANK_WARM_INPUT_CONSUMER_SCHEMA,
    status: sourceRowCount <= 0
      ? 'no-material-bank-warm-input-table'
      : (matchedCount > 0
        ? 'thermal-material-table-annotated-with-material-bank-warm-inputs'
        : 'material-bank-warm-inputs-not-matched-to-thermal-materials'),
    sourceSchema: table?.schema ?? null,
    sourceRowCount,
    matchedMaterialCount: matchedCount,
    consumer: 'sph-thermal-material-table',
    consumedAs: 'non-authoritative-warm-input-metadata-before-closure-derived-thermal-graphs',
    strictSourceOfTruth: false,
    shaderBound: false,
    scientificValidation: false,
    materialValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

function materialBankWarmInputConsumerForOutput(thermalMaterialTable, {
  shaderBound = false,
  shaderBinding = null,
  shaderRowCount = 0,
  bufferSource = null
} = {}) {
  const consumer = thermalMaterialTable?.materialPropertyBankWarmInputConsumer
    ?? materialBankWarmInputConsumerSummary();
  const boundRowCount = Math.max(0, Math.round(finiteNumber(shaderRowCount, 0)));
  const bound = shaderBound === true && boundRowCount > 0;
  return {
    ...consumer,
    status: bound ? 'thermal-material-bank-warm-inputs-bound-in-shader' : consumer.status,
    consumedAs: bound
      ? 'non-authoritative-shader-bound-warm-input-metadata-before-closure-derived-thermal-graphs'
      : consumer.consumedAs,
    shaderBound: bound,
    shaderBinding: bound ? shaderBinding : null,
    shaderRowCount: bound ? boundRowCount : 0,
    bufferSource: bound ? bufferSource : null
  };
}

function thermalOutputEnvelope({
  backend,
  sphParticleState,
  thermalMaterialTable,
  state,
  thermo,
  wallHeatJ,
  radiativeAmbientHeatJ = 0,
  ambientRadiationExchangeEnabled = false,
  dtS,
  conductionRate,
  ambientTemperatureK = SPH_THERMAL_AMBIENT_TEMPERATURE_K_DEFAULT,
  thermalEnvironmentAuthority = null,
  wallReservoirAuthority = null,
  requestedWallRate = null,
  wallRate,
  wallLayerM,
  boxDimsM,
  neighborLookupMode = null,
  legacyPrivateSpatialBuildCount = 0,
  legacyFixedCandidateBuildCount = 0,
  legacyExhaustiveTraversalCount = 0
}) {
  const materialPropertyBankWarmInputConsumer = materialBankWarmInputConsumerForOutput(
    thermalMaterialTable,
    {}
  );
  const readbackMode = FULL_READBACK_MODE;
  const readbackTelemetry = createGpuReadbackTelemetry({
    scope: 'sph-thermal-step',
    complete: false,
    unknownSources: ['unclassified-thermal-backend']
  });
  return {
    schema: ULG_SPH_GPU_THERMAL_STEP_SCHEMA,
    backend,
    status: 'thermal-step-executed',
    kernelScope: THERMAL_SCOPE,
    sourceSchema: sphParticleState.schema,
    materialTableSchema: thermalMaterialTable.schema,
    materialPropertyBankWarmInputConsumer,
    materialPropertyBankWarmInputRowCount:
      materialPropertyBankWarmInputConsumer.sourceRowCount ?? thermalMaterialTable.materialPropertyBankWarmInputRowCount ?? 0,
    materialPropertyBankWarmInputMatchedMaterialCount:
      materialPropertyBankWarmInputConsumer.matchedMaterialCount
        ?? thermalMaterialTable.materialPropertyBankWarmInputMatchedMaterialCount
        ?? 0,
    thermalClosureGraphSetSchema: null,
    thermalClosureGraphBankSchema: null,
    thermalPhaseResponseTableSchema: null,
    thermalResponseGraphBufferSetSchema: null,
    thermalResponseGraphBufferMode: null,
    particleCount: sphParticleState.particleCount,
    materialCount: thermalMaterialTable.materialCount,
    segmentCount: thermalMaterialTable.segmentCount,
    responseCount: null,
    thermalGraphCount: null,
    thermalResponseGraphBufferResponseByteLength: null,
    thermalResponseGraphBufferSampleByteLength: null,
    sourceStep: sphParticleState.step ?? 0,
    step: (sphParticleState.step ?? 0) + 1,
    sourceTime: sphParticleState.time ?? 0,
    time: finiteNumber(sphParticleState.time, 0) + dtS,
    dtS,
    conductionRate,
    ambientTemperatureK,
    thermalEnvironmentAuthority,
    ambientRadiationExchangeEnabled,
    ambientRadiationExchangeAuthority: 'wall-reservoir-authority.exchangeEnabled',
    wallReservoirAuthority,
    wallExchangeEnabled: wallReservoirAuthority?.exchangeEnabled === true,
    requestedWallRate,
    wallRate,
    wallLayerM,
    boxDimsM: [...boxDimsM],
    stateLayout: [...SPH_GPU_PARTICLE_STATE_ROW_LAYOUT],
    thermoLayout: [...SPH_GPU_PARTICLE_THERMO_ROW_LAYOUT],
    stateStrideFloats: SPH_GPU_PARTICLE_STATE_FLOATS,
    thermoStrideFloats: SPH_GPU_PARTICLE_THERMO_FLOATS,
    state,
    thermo,
    stateBuffer: null,
    thermoBuffer: null,
    stateBufferByteLength: state.byteLength,
    thermoBufferByteLength: thermo.byteLength,
    retainedOutputParticleBuffers: false,
    destroyOutputParticleBuffers: null,
    readbackMode,
    outputBufferInitializationMode: null,
    neighborLookupMode,
    legacyPrivateSpatialBuildCount,
    legacyFixedCandidateBuildCount,
    legacyExhaustiveTraversalCount,
    thermalPairLaw: 'reciprocal-directional-energy-budget-v2',
    thermalPairConductanceAuthority: 'phase-bulk-conductivity-harmonic-mean',
    thermalPairContactGeometryAuthority: 'overlapping-sphere-contact-disk-center-path',
    legacyConductionRateEffective: false,
    thermalProposalMode: null,
    thermalProposalLookupMode: null,
    thermalProposalDispatchCount: 0,
    thermalProposalProducerApplySingleSubmission: false,
    thermalProposalMatchedTimeStateBound: false,
    thermalProposalNormalLookupBinned: false,
    thermalProposalResidentOverflowFallbackCapable: false,
    thermalProposalBinnedTraversalCount: 0,
    thermalProposalExhaustiveTraversalConfiguredCount: 0,
    thermalProposalExhaustiveTraversalPotentialCount: 0,
    thermalProposalFallbackEvidenceWord: null,
    thermalProposalFallbackReason: null,
    thermalProposalRuntimeCacheHit: null,
    thermalProposalRuntimeAllocationCount: null,
    thermalProposalSchroederSpatialBuildCount: 0,
    thermalProposalDiagnostics: null,
    canonicalSpatialThermalProposal: false,
    canonicalSpatialThermalProposalStatus: null,
    canonicalSpatialThermalGenerationId: null,
    canonicalSpatialThermalSupportEpoch: null,
    canonicalSpatialThermalPositionEpoch: null,
    canonicalSpatialThermalTopologyEpoch: null,
    canonicalSpatialThermalConsumerReceipts: null,
    canonicalThermalProposal: null,
    fullReadbackPerformed: true,
    fullParticleReadbackPerformed: true,
    fullParticleReadbackFree: false,
    ...readbackTelemetry,
    wallHeatJ: { ...wallHeatJ },
    radiativeAmbientHeatJ,
    scientificValidation: false,
    materialValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

export function resolveThermalStateFromGraphPhaseResponseCpu({
  graphSet,
  responseTable,
  materialId,
  specificInternalEnergyJPerKg,
  phaseId,
  phaseFractions
} = {}) {
  if (graphSet?.schema !== ULG_SPH_GPU_THERMAL_CLOSURE_GRAPH_SET_SCHEMA) {
    throw new TypeError('resolveThermalStateFromGraphPhaseResponseCpu requires an SPH thermal closure graph set');
  }
  const response = resolveThermalPhaseResponseFromTable(
    responseTable, materialId, specificInternalEnergyJPerKg, phaseId, phaseFractions
  );
  if (response.status !== THERMAL_STATUS.ready || response.temperatureGraphIndex < 0) {
    return {
      temperatureK: 0,
      phaseId: GPU_PHASE_IDS.unknown,
      restDensityKgPerM3: 0,
      phaseFractions: response.phaseFractions,
      status: response.status,
      response,
      graphExecution: null
    };
  }
  const graph = graphSet.graphs?.[response.temperatureGraphIndex];
  if (graph?.schema !== ULG_CLOSURE_LAW_GRAPH_SCHEMA) {
    throw new TypeError(`Missing thermal temperature graph at index ${response.temperatureGraphIndex}`);
  }
  const graphExecution = evaluateClosureLawGraphCpu(graph, {
    inputs: {
      [SPH_THERMAL_CLOSURE_GRAPH_SLOTS.specificInternalEnergyJPerKg]: response.graphInputEnergyJPerKg
    }
  });
  return {
    temperatureK: graphExecution.slots[SPH_THERMAL_CLOSURE_GRAPH_SLOTS.temperatureK].value,
    phaseId: response.phaseId,
    restDensityKgPerM3: response.restDensityKgPerM3,
    phaseFractions: response.phaseFractions,
    status: response.status,
    response,
    graphExecution,
    closureRefreshRecommended: graphExecution.closureRefreshRecommended
  };
}

export function runSphThermalStepCpu({
  sphParticleState,
  thermalMaterialTable,
  wallTemperaturesK,
  wallReservoirAuthority = null,
  wallModel,
  boxDimsM = [5, 5, 5],
  dtS = 0,
  conductionRate = SPH_THERMAL_PAIR_CONDUCTION_RATE_DEFAULT,
  ambientTemperatureK,
  thermalEnvironmentAuthority = null,
  wallRate = 6e4,
  wallLayerM = sphParticleState?.smoothingLengthM
} = {}) {
  assertSphLegacyMassPathAllowed({ sphParticleState }, 'Thermal CPU fallback');
  if (sphParticleState?.schema !== ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA) {
    throw new TypeError('SPH thermal GPU step requires a packed SPH GPU particle buffer');
  }
  assertSphCondensableInitializationMatches(sphParticleState, null, thermalMaterialTable);
  if (thermalMaterialTable?.schema !== ULG_SPH_GPU_THERMAL_MATERIAL_TABLE_SCHEMA) {
    throw new TypeError('runSphThermalStepCpu requires a packed thermal material table');
  }
  const resolvedThermalEnvironmentAuthority =
    resolveSphThermalEnvironmentAuthority({
      ambientTemperatureK,
      thermalEnvironmentAuthority
    });
  const resolvedAmbientTemperatureK =
    resolvedThermalEnvironmentAuthority.ambientTemperatureK;
  const resolvedWallReservoirAuthority =
    resolveSphWallReservoirAuthority({
      wallTemperaturesK,
      wallReservoirAuthority,
      wallModel
    });
  const resolvedWallTemperaturesK =
    resolvedWallReservoirAuthority.faces;
  const requestedWallRate = wallRate;
  const effectiveWallRate = resolvedWallReservoirAuthority.exchangeEnabled
    ? wallRate
    : 0;
  const ambientRadiationExchangeEnabled =
    resolvedWallReservoirAuthority.exchangeEnabled === true;
  const particleCount = sphParticleState.particleCount;
  const dims = finiteVector3(boxDimsM, [5, 5, 5]);
  const dt = finiteNumber(dtS, 0);
  const h = finiteNumber(sphParticleState.smoothingLengthM, 0);
  const support = 2 * h;
  const layer = finiteNumber(wallLayerM, h);
  const state = new Float32Array(sphParticleState.state);
  const thermo = new Float32Array(sphParticleState.thermo);
  const du = new Float64Array(particleCount);
  const wallHeatJ = Object.fromEntries(FACE_IDS.map((faceId) => [faceId, 0]));
  let radiativeAmbientHeatJ = 0;

  const carriers = Array.from({ length: particleCount }, (_, index) => {
    const stateOffset = index * SPH_GPU_PARTICLE_STATE_FLOATS;
    const thermoOffset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
    const sourceMass = Number(sphParticleState.state[stateOffset + 3]);
    if (!(Number.isFinite(sourceMass) && sourceMass > 0)) return null;
    const massKg = Math.max(sourceMass, 1e-30);
    const materialId = sphParticleState.thermo[thermoOffset];
    const specificEnergyJPerKg = Number(sphParticleState.state[stateOffset + 7]);
    const phaseId = sphParticleState.thermo[thermoOffset + 1];
    const phaseFractions = sphParticleState.thermo.subarray(thermoOffset + 4, thermoOffset + 8);
    const resolvedSourceThermalState = resolveThermalStateFromTable(
      thermalMaterialTable,
      materialId,
      specificEnergyJPerKg,
      phaseId,
      phaseFractions
    );
    const resolvedThermalConductivity = resolveThermalConductivityFromTable(
      thermalMaterialTable,
      materialId,
      specificEnergyJPerKg,
      phaseId,
      phaseFractions
    );
    return {
      index,
      stateOffset,
      thermoOffset,
      massKg,
      materialId,
      specificEnergyJPerKg,
      phaseId,
      phaseFractions,
      temperatureK: finiteNumber(resolvedSourceThermalState.temperatureK, 0),
      temperatureSlopeKdPerJPerKg: resolveThermalCarrierTemperatureSlopeFromTable(
        thermalMaterialTable,
        materialId,
        specificEnergyJPerKg,
        sphParticleState.thermo[thermoOffset + 1],
        sphParticleState.thermo.subarray(thermoOffset + 4, thermoOffset + 8)
      ),
      energyDomain: resolveThermalCarrierEnergyDomainFromTable(
        thermalMaterialTable,
        materialId,
        specificEnergyJPerKg,
        phaseId,
        phaseFractions
      ),
      reachableEnergyDomain: resolveThermalCarrierReachableEnergyDomainFromTable(
        thermalMaterialTable,
        materialId,
        specificEnergyJPerKg,
        phaseId,
        phaseFractions
      ),
      radiusM: particleNominalRadiusM(
        massKg,
        finiteNumber(sphParticleState.thermo[thermoOffset + 3], 0)
      ),
      thermalConductivityWPerMK:
        resolvedThermalConductivity.thermalConductivityWPerMK,
      thermalConductivityStatus: resolvedThermalConductivity.status,
      emissivity: thermalEmissivityFromTable(thermalMaterialTable, materialId)
    };
  });
  const pairFluxes = [];
  const requestedGainJ = new Float64Array(particleCount);
  const requestedLossJ = new Float64Array(particleCount);
  const neighborMinTemperatureK = new Float64Array(particleCount);
  const neighborMaxTemperatureK = new Float64Array(particleCount);
  for (let index = 0; index < particleCount; index += 1) {
    const temperatureK = carriers[index]?.temperatureK ?? 0;
    neighborMinTemperatureK[index] = temperatureK;
    neighborMaxTemperatureK[index] = temperatureK;
  }

  for (let i = 0; i < particleCount; i += 1) {
    const self = carriers[i];
    if (!self?.reachableEnergyDomain.ready) continue;
    for (let j = i + 1; j < particleCount; j += 1) {
      const other = carriers[j];
      if (!other?.reachableEnergyDomain.ready) continue;
      const dx = sphParticleState.state[self.stateOffset]
        - sphParticleState.state[other.stateOffset];
      const dy = sphParticleState.state[self.stateOffset + 1]
        - sphParticleState.state[other.stateOffset + 1];
      const dz = sphParticleState.state[self.stateOffset + 2]
        - sphParticleState.state[other.stateOffset + 2];
      const distanceM = Math.hypot(dx, dy, dz);
      const pairRadiiM = self.radiusM + other.radiusM;
      const pairSupportM = Math.max(support, pairRadiiM);
      const radiationSupportM = SPH_THERMAL_RADIATION_PAIR_RANGE_RADII * pairRadiiM;
      if (distanceM >= Math.max(pairSupportM, radiationSupportM)) continue;
      neighborMinTemperatureK[i] = Math.min(neighborMinTemperatureK[i], other.temperatureK);
      neighborMaxTemperatureK[i] = Math.max(neighborMaxTemperatureK[i], other.temperatureK);
      neighborMinTemperatureK[j] = Math.min(neighborMinTemperatureK[j], self.temperatureK);
      neighborMaxTemperatureK[j] = Math.max(neighborMaxTemperatureK[j], self.temperatureK);

      let conductionEnergyJ = 0;
      const contact = conductiveSphereContactGeometry(self.radiusM, other.radiusM, distanceM);
      if (
        contact.contact
        && self.thermalConductivityWPerMK > 0
        && other.thermalConductivityWPerMK > 0
        && contact.conductionPathLengthM > 0
      ) {
        const pairConductivityWPerMK = harmonicMeanPositive(
          self.thermalConductivityWPerMK,
          other.thermalConductivityWPerMK
        );
        const pairConductanceWPerK = pairConductivityWPerMK
          * contact.contactAreaM2
          / contact.conductionPathLengthM;
        conductionEnergyJ = clampPairConductionEnergy({
          dE: pairConductanceWPerK * (other.temperatureK - self.temperatureK) * dt,
          temperatureK: self.temperatureK,
          otherTemperatureK: other.temperatureK,
          temperatureSlopeKdPerJPerKg: self.temperatureSlopeKdPerJPerKg,
          otherTemperatureSlopeKdPerJPerKg: other.temperatureSlopeKdPerJPerKg,
          massKg: self.massKg,
          otherMassKg: other.massKg
        });
      }
      let radiationEnergyJ = 0;
      if (
        self.emissivity > 0
        && other.emissivity > 0
        && distanceM < radiationSupportM
      ) {
        const rawRadiationEnergyJ = self.emissivity * other.emissivity
          * SPH_THERMAL_STEFAN_BOLTZMANN_W_PER_M2_K4
          * (other.temperatureK ** 4 - self.temperatureK ** 4)
          * radiativeViewAreaM2(self.radiusM, other.radiusM, distanceM)
          * dt;
        radiationEnergyJ = clampPairConductionEnergy({
          dE: rawRadiationEnergyJ,
          temperatureK: self.temperatureK,
          otherTemperatureK: other.temperatureK,
          temperatureSlopeKdPerJPerKg: self.temperatureSlopeKdPerJPerKg,
          otherTemperatureSlopeKdPerJPerKg: other.temperatureSlopeKdPerJPerKg,
          massKg: self.massKg,
          otherMassKg: other.massKg
        });
      }
      const totalEnergyJ = conductionEnergyJ + radiationEnergyJ;
      if (!Number.isFinite(totalEnergyJ) || totalEnergyJ === 0) continue;
      pairFluxes.push({ i, j, conductionEnergyJ, radiationEnergyJ, totalEnergyJ });
      if (totalEnergyJ > 0) {
        requestedGainJ[i] += totalEnergyJ;
        requestedLossJ[j] += totalEnergyJ;
      } else {
        requestedLossJ[i] -= totalEnergyJ;
        requestedGainJ[j] -= totalEnergyJ;
      }
    }
  }

  for (let index = 0; index < particleCount; index += 1) {
    const carrier = carriers[index];
    if (!carrier?.reachableEnergyDomain.ready) continue;
    if (!(requestedGainJ[index] > 0 || requestedLossJ[index] > 0)) {
      carrier.pairEnergyDomain = carrier.reachableEnergyDomain;
      continue;
    }
    carrier.pairEnergyDomain =
      resolveThermalCarrierEnergyDomainForTemperatureRangeFromTable(
        thermalMaterialTable,
        carrier.materialId,
        carrier.specificEnergyJPerKg,
        neighborMinTemperatureK[index],
        neighborMaxTemperatureK[index],
        carrier.phaseId,
        carrier.phaseFractions
      );
  }

  const gainScale = new Float64Array(particleCount);
  const lossScale = new Float64Array(particleCount);
  for (let index = 0; index < particleCount; index += 1) {
    const carrier = carriers[index];
    const pairEnergyDomain = carrier?.pairEnergyDomain;
    if (!pairEnergyDomain?.ready) continue;
    const gainRoomJ = Math.max(
      0,
      carrier.massKg * (pairEnergyDomain.energyMaxJPerKg - carrier.specificEnergyJPerKg)
    );
    const lossRoomJ = Math.max(
      0,
      carrier.massKg * (carrier.specificEnergyJPerKg - pairEnergyDomain.energyMinJPerKg)
    );
    gainScale[index] = requestedGainJ[index] > 0 ? Math.min(1, gainRoomJ / requestedGainJ[index]) : 1;
    lossScale[index] = requestedLossJ[index] > 0 ? Math.min(1, lossRoomJ / requestedLossJ[index]) : 1;
  }

  for (const pair of pairFluxes) {
    const scale = pair.totalEnergyJ > 0
      ? Math.min(gainScale[pair.i], lossScale[pair.j])
      : Math.min(lossScale[pair.i], gainScale[pair.j]);
    const acceptedEnergyJ = pair.totalEnergyJ * scale;
    du[pair.i] += acceptedEnergyJ / carriers[pair.i].massKg;
    du[pair.j] -= acceptedEnergyJ / carriers[pair.j].massKg;
  }

  for (let i = 0; i < particleCount; i += 1) {
    const carrier = carriers[i];
    if (!carrier?.energyDomain.ready) continue;
    const { stateOffset: oi, massKg: mass } = carrier;
    const position = [
      sphParticleState.state[oi],
      sphParticleState.state[oi + 1],
      sphParticleState.state[oi + 2]
    ];
    for (
      let faceIndex = 0;
      resolvedWallReservoirAuthority.exchangeEnabled && faceIndex < FACE_IDS.length;
      faceIndex += 1
    ) {
      const distance = wallDistance(position, dims, faceIndex);
      const wallParcelEdgeM = carrierParcelEdgeM(carrier, sphParticleState);
      const wallConductivity = finiteNumber(carrier.thermalConductivityWPerMK, 0);
      if (!(effectiveWallRate > 0) || !(wallConductivity > 0)
        || !(wallParcelEdgeM > 0) || distance >= wallParcelEdgeM) continue;
      const faceWallTempK = wallTemp(resolvedWallTemperaturesK, FACE_IDS[faceIndex]);
      const currentSpecificEnergyJPerKg = carrier.specificEnergyJPerKg + du[i];
      const currentThermalState = resolveThermalStateFromTable(
        thermalMaterialTable,
        carrier.materialId,
        currentSpecificEnergyJPerKg,
        carrier.phaseId,
        carrier.phaseFractions
      );
      const currentTemperatureK = currentThermalState.temperatureK;
      const currentTemperatureSlope = resolveThermalCarrierTemperatureSlopeFromTable(
        thermalMaterialTable,
        carrier.materialId,
        currentSpecificEnergyJPerKg,
        currentThermalState.phaseId,
        [
          currentThermalState.phaseFractions.solid,
          currentThermalState.phaseFractions.liquid,
          currentThermalState.phaseFractions.gas,
          currentThermalState.phaseFractions.plasma
        ]
      );
      let wallPathM = Math.max(distance, 0.5 * wallParcelEdgeM);
      const unstableFluidWall = carrier.phaseId >= 2
        && faceWallTempK > 0
        && (
          (faceIndex === 2 && faceWallTempK > currentTemperatureK)
          || (faceIndex === 3 && faceWallTempK < currentTemperatureK)
        );
      if (unstableFluidWall && carrier.restDensityKgPerM3 > 0 && currentTemperatureSlope > 0) {
        const deltaTK = Math.abs(faceWallTempK - currentTemperatureK);
        const thermalDiffusivity = wallConductivity * currentTemperatureSlope / Math.max(carrier.restDensityKgPerM3, 1e-6);
        const thermalExpansion = carrier.phaseId >= 3 ? 1 / Math.max(currentTemperatureK, 50) : 4e-4;
        const raPerM3 = 9.81 * thermalExpansion * deltaTK / Math.max(4 * thermalDiffusivity * thermalDiffusivity, 1e-18);
        const rbBlM = 1 / Math.max(0.15 * Math.cbrt(Math.max(raPerM3, 1)), 1e-6);
        wallPathM = Math.min(wallPathM, Math.max(rbBlM, 1e-4));
      }
      let wallConductanceWPerK = wallConductivity * wallParcelEdgeM * wallParcelEdgeM / wallPathM;
      if (
        faceIndex === 2
        && carrier.phaseId === 2
        && faceWallTempK > 0
        && carrier.restDensityKgPerM3 > 10
        && currentTemperatureSlope > 0
      ) {
        const boilFront = resolveThermalBoilingFrontFromTable(thermalMaterialTable, carrier.materialId);
        if (boilFront && boilFront.tBoilK > 0 && faceWallTempK > boilFront.tBoilK) {
          const latentV = Math.max(boilFront.uGSat - boilFront.uLSat, 0);
          if (Number.isFinite(latentV) && latentV > 1e4) {
            const rhoVEst = Math.max(0.05, 6e-4 * carrier.restDensityKgPerM3);
            const qChf = 0.131 * latentV * Math.sqrt(rhoVEst)
              * Math.pow(Math.max(0.06 * 9.81 * Math.max(carrier.restDensityKgPerM3 - rhoVEst, 1), 1), 0.25);
            const superheatRatio = Math.min(1, Math.max(0, (faceWallTempK - boilFront.tBoilK) / Math.max(0.08 * boilFront.tBoilK, 10)));
            const qBoil = 0.15 * qChf * superheatRatio * superheatRatio * superheatRatio;
            const hBoil = qBoil / Math.max(faceWallTempK - currentTemperatureK, 1);
            wallConductanceWPerK = Math.max(wallConductanceWPerK, hBoil * wallParcelEdgeM * wallParcelEdgeM);
          }
        }
      }
      const rawDUSpecific =
        wallConductanceWPerK * (faceWallTempK - currentTemperatureK) * dt / mass;
      const equilibriumLimitedDUSpecific = clampWallSpecificEnergyDelta({
        dUSpecific: rawDUSpecific,
        temperatureK: currentTemperatureK,
        wallTemperatureK: faceWallTempK,
        temperatureSlopeKdPerJPerKg: currentTemperatureSlope
      });
      const dUSpecific = clampOpenReservoirSpecificEnergyDeltaToEnergyDomain({
        dUSpecific: equilibriumLimitedDUSpecific,
        sourceAnchorSpecificEnergyJPerKg: carrier.specificEnergyJPerKg,
        pairAdjustedSpecificEnergyJPerKg: currentSpecificEnergyJPerKg,
        energyDomain: carrier.energyDomain,
        reachableEnergyDomain: carrier.reachableEnergyDomain
      });
      du[i] += dUSpecific;
      wallHeatJ[FACE_IDS[faceIndex]] += dUSpecific * mass;
    }
    if (
      ambientRadiationExchangeEnabled
      && carrier.emissivity > 0
      && carrier.radiusM > 0
      && resolvedAmbientTemperatureK > 0
    ) {
      const gasOpticalThicknessScale = carrier.phaseId >= 3
        ? Math.min(1, Math.max(0.001, (carrier.restDensityKgPerM3 || 0) / 1000))
        : 1;
      const surfaceAreaM2 = 4 * Math.PI * carrier.radiusM * carrier.radiusM * gasOpticalThicknessScale;
      const currentSpecificEnergyJPerKg = carrier.specificEnergyJPerKg + du[i];
      const currentThermalState = resolveThermalStateFromTable(
        thermalMaterialTable,
        carrier.materialId,
        currentSpecificEnergyJPerKg,
        carrier.phaseId,
        carrier.phaseFractions
      );
      const currentTemperatureK = currentThermalState.temperatureK;
      const currentTemperatureSlope = resolveThermalCarrierTemperatureSlopeFromTable(
        thermalMaterialTable,
        carrier.materialId,
        currentSpecificEnergyJPerKg,
        currentThermalState.phaseId,
        [
          currentThermalState.phaseFractions.solid,
          currentThermalState.phaseFractions.liquid,
          currentThermalState.phaseFractions.gas,
          currentThermalState.phaseFractions.plasma
        ]
      );
      const rawAmbientDE = carrier.emissivity * SPH_THERMAL_STEFAN_BOLTZMANN_W_PER_M2_K4
        * (resolvedAmbientTemperatureK ** 4 - currentTemperatureK ** 4)
        * surfaceAreaM2
        * dt;
      const equilibriumLimitedDUSpecific = clampWallSpecificEnergyDelta({
        dUSpecific: rawAmbientDE / mass,
        temperatureK: currentTemperatureK,
        wallTemperatureK: resolvedAmbientTemperatureK,
        temperatureSlopeKdPerJPerKg: currentTemperatureSlope
      });
      const ambientDUSpecific = clampOpenReservoirSpecificEnergyDeltaToEnergyDomain({
        dUSpecific: equilibriumLimitedDUSpecific,
        sourceAnchorSpecificEnergyJPerKg: carrier.specificEnergyJPerKg,
        pairAdjustedSpecificEnergyJPerKg: currentSpecificEnergyJPerKg,
        energyDomain: carrier.energyDomain,
        reachableEnergyDomain: carrier.reachableEnergyDomain
      });
      du[i] += ambientDUSpecific;
      radiativeAmbientHeatJ += ambientDUSpecific * mass;
    }
  }

  for (let i = 0; i < particleCount; i += 1) {
    const stateOffset = i * SPH_GPU_PARTICLE_STATE_FLOATS;
    const thermoOffset = i * SPH_GPU_PARTICLE_THERMO_FLOATS;
    if (!(finiteNumber(sphParticleState.state[stateOffset + 3], 0) > 0)) continue;
    const carrier = carriers[i];
    const candidateSpecificEnergyJPerKg = carrier.specificEnergyJPerKg + du[i];
    state[stateOffset + 7] = carrier.reachableEnergyDomain.ready
      ? Math.min(
        carrier.reachableEnergyDomain.energyMaxJPerKg,
        Math.max(
          carrier.reachableEnergyDomain.energyMinJPerKg,
          Number.isFinite(candidateSpecificEnergyJPerKg)
            ? candidateSpecificEnergyJPerKg
            : carrier.specificEnergyJPerKg
        )
      )
      : (Number.isFinite(carrier.specificEnergyJPerKg) ? carrier.specificEnergyJPerKg : 0);
    const materialId = sphParticleState.thermo[thermoOffset];
    const resolved = resolveThermalStateFromTable(
      thermalMaterialTable, materialId, state[stateOffset + 7], carrier.phaseId, carrier.phaseFractions
    );
    writeResolvedThermoRow(thermo, i, materialId, resolved, [
      sphParticleState.thermo[thermoOffset + 8],
      sphParticleState.thermo[thermoOffset + 9],
      sphParticleState.thermo[thermoOffset + 10],
      sphParticleState.thermo[thermoOffset + 11]
    ]);
  }

  return thermalOutputEnvelope({
    backend: 'cpu-reference',
    sphParticleState,
    thermalMaterialTable,
    state,
    thermo,
    wallHeatJ,
    radiativeAmbientHeatJ,
    ambientRadiationExchangeEnabled,
    dtS: dt,
    conductionRate,
    ambientTemperatureK: resolvedAmbientTemperatureK,
    thermalEnvironmentAuthority: resolvedThermalEnvironmentAuthority,
    wallReservoirAuthority: resolvedWallReservoirAuthority,
    requestedWallRate,
    wallRate: effectiveWallRate,
    wallLayerM: layer,
    boxDimsM: dims,
    neighborLookupMode: 'cpu-exhaustive-particle-scan',
    legacyPrivateSpatialBuildCount: 0,
    legacyExhaustiveTraversalCount: 1
  });
}

function reactionPhaseValue(term, phaseId, value, inverse) {
  let selected = null;
  for (const curve of term.curves) {
    if (curve.phaseId !== phaseId) continue;
    const result = sampleCurve(curve, value, inverse);
    if (result === null) continue;
    if (selected && (selected.value !== result || selected.curve.density !== curve.density)) return null;
    selected = { value: result, curve };
  }
  return selected;
}

export function sphReactionInterfaceFluxExtentCpu(sources, dtSeconds) {
  if (!(dtSeconds > 0)) return 3e38;
  const rate = Math.max(...sources.map((s) => s.term.interfaceFluxKgPerM2S
    * Math.sqrt(Math.max(s.temperatureK, 1) / 293.15) / Math.max(s.term.coefficient * s.term.molarMassKgPerMol, 1e-20)));
  if (!(rate > 0)) return 3e38;
  const radius = Math.min(...sources.map((s) => Math.pow(
    Math.max(3 * s.massKg / (12.5663706 * Math.max(s.restDensityKgPerM3, 1e-6)), 1e-30), 1 / 3)));
  return rate * 3.14159265 * radius * radius * dtSeconds;
}

export function solveSphReactionProductEnergyCpu(table, reactionIndex, sources, products, extentMol) {
  const entry = sphReactionEnergyEntry(table, reactionIndex);
  if (!entry) return null;
  const mass = sources.reduce((sum, s) => sum + s.consumedMassKg, 0);
  const velocity = [0, 1, 2].map((a) => sources.reduce((sum, s) => sum + s.consumedMassKg * s.velocity[a], 0) / mass);
  let target = -extentMol * entry.deltaPhysical;
  for (const source of sources) {
    const term = entry.reactants.find((t) => t.materialId === source.materialId);
    if (!term) return null;
    const relativeSquared = source.velocity.reduce((sum, v, a) => sum + (v - velocity[a]) ** 2, 0);
    target += source.consumedMassKg * (source.specificInternalEnergyJPerKg - term.uRef + 0.5 * relativeSquared);
  }
  const evaluate = (temperatureK) => {
    let total = 0;
    const states = [];
    for (const product of products) {
      const term = entry.products.find((t) => t.termIndex === product.term.productTermIndex);
      if (!term) return null;
      const resolved = reactionPhaseValue(term, term.targetPhase, temperatureK, true);
      if (!resolved) return null;
      const u = resolved.value;
      total += product.massKg * (u - term.uRef);
      states.push({
        phaseId: term.targetPhase,
        temperatureK,
        specificInternalEnergyJPerKg: u,
        restDensityKgPerM3: resolved.curve.density,
        phaseFractions: {
          solid: term.targetPhase === 1 ? 1 : 0,
          liquid: term.targetPhase === 2 ? 1 : 0,
          gas: term.targetPhase === 3 ? 1 : 0,
          plasma: term.targetPhase === 4 ? 1 : 0
        },
        status: 1
      });
    }
    return { total, states };
  };
  let lo = entry.tMin;
  let hi = entry.tMax;
  const lower = evaluate(lo);
  const upper = evaluate(hi);
  if (!Number.isFinite(target) || !lower || !upper || target < lower.total || target > upper.total) return null;
  for (let i = 0; i < 40; i += 1) {
    const mid = lo + (hi - lo) * 0.5;
    const value = evaluate(mid);
    if (!value) return null;
    if (value.total < target) lo = mid; else hi = mid;
  }
  const temperatureK = lo + (hi - lo) * 0.5;
  const result = evaluate(temperatureK);
  if (!result || !result.states.every((s) => Number.isFinite(Math.fround(s.specificInternalEnergyJPerKg)))) return null;
  const gaugeCorrectionJ = products.reduce((sum, p, i) => sum + p.massKg * entry.products[i].uRef, 0)
    - sources.reduce((sum, s) => sum + s.consumedMassKg * entry.reactants.find((t) => t.materialId === s.materialId).uRef, 0);
  return {
    temperatureK,
    states: result.states,
    velocity,
    physicalReferenceEnergyChangeJ: extentMol * entry.deltaPhysical,
    runtimeGaugeCorrectionJ: gaugeCorrectionJ,
    runtimeEnergyChangeJ: gaugeCorrectionJ - extentMol * entry.deltaPhysical,
    externalHeatJ: 0,
    productSensibleEnergyJ: result.total,
    targetSensibleEnergyJ: target
  };
}

function assertReactionInputsTest({ sphParticleState, mlsMpmParticleState, reactionTable, thermalMaterialTable }) {
  assertSphLegacyMassPathAllowed({ sphParticleState }, 'Reaction CPU fallback');
  if (sphParticleState?.schema !== ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA) {
    throw new TypeError('SPH reaction GPU step requires a packed SPH GPU particle buffer');
  }
  if (mlsMpmParticleState?.schema !== ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA) {
    throw new TypeError('SPH reaction GPU step requires a packed MLS-MPM GPU particle buffer');
  }
  if (sphParticleState.particleCount !== mlsMpmParticleState.particleCount) {
    throw new RangeError('SPH reaction step requires matching SPH and MLS-MPM particle counts');
  }
  if (reactionTable?.schema !== ULG_SPH_GPU_REACTION_TABLE_SCHEMA) {
    throw new TypeError('SPH reaction step requires a packed reaction table');
  }
  if (thermalMaterialTable?.schema !== ULG_SPH_GPU_THERMAL_MATERIAL_TABLE_SCHEMA) {
    throw new TypeError('SPH reaction step requires a packed thermal material table');
  }
  const physical = assertSphReactionEnergyAuthority(reactionTable, thermalMaterialTable);
  if ((!physical || reactionTable.energyAuthority.reactionCount !== reactionTable.reactionCount)
    && !sphReactionHeatProxyGaugeAdmits(reactionTable, thermalMaterialTable)) {
    assertNoCondensableCaloricReactionTable(thermalMaterialTable);
  }
  if (physical) assertSphCondensableInitializationMatches(sphParticleState, mlsMpmParticleState, thermalMaterialTable);
}

function assertOptionalThermalPhaseResponseTableTest(table, reactionTable) {
  if (table && table.schema !== ULG_SPH_GPU_THERMAL_PHASE_RESPONSE_TABLE_SCHEMA) {
    throw new TypeError('SPH reaction step requires a packed thermal phase-response table');
  }
  if ((!assertSphReactionEnergyAuthority(reactionTable)
    || reactionTable.energyAuthority.reactionCount !== reactionTable.reactionCount)
    && !sphReactionHeatProxyGaugeAdmits(reactionTable)) {
    assertNoCondensableCaloricReactionTable(table);
  }
}

function reactionRecordTest(table, index) {
  const offset = index * SPH_REACTION_RECORD_FLOATS;
  return {
    aMaterialId: table.records[offset],
    bMaterialId: table.records[offset + 1],
    productMaterialId: table.records[offset + 2],
    activationTemperatureK: table.records[offset + 3],
    specificEnthalpyJPerKg: table.records[offset + 4],
    contactRadiusM: table.records[offset + 5],
    phaseMaskA: table.records[offset + 6],
    phaseMaskB: table.records[offset + 7],
    status: table.records[offset + 8]
  };
}

function reactionHeaderRecordTest(table, index) {
  if (!table.reactionHeaders?.length) {
    const rx = reactionRecordTest(table, index);
    return {
      reactionIndex: index,
      productTermOffset: 0,
      productTermCount: 0,
      gasProductTermOffset: 0,
      gasProductTermCount: 0,
      specificEnthalpyJPerKg: rx.specificEnthalpyJPerKg,
      activationTemperatureK: rx.activationTemperatureK,
      contactRadiusM: rx.contactRadiusM,
      status: rx.status,
      primaryProductMaterialId: rx.productMaterialId
    };
  }
  const offset = index * SPH_REACTION_HEADER_FLOATS;
  return {
    reactionIndex: table.reactionHeaders[offset],
    reactantTermOffset: table.reactionHeaders[offset + 1],
    reactantTermCount: table.reactionHeaders[offset + 2],
    productTermOffset: table.reactionHeaders[offset + 3],
    productTermCount: table.reactionHeaders[offset + 4],
    gasProductTermOffset: table.reactionHeaders[offset + 5],
    gasProductTermCount: table.reactionHeaders[offset + 6],
    specificEnthalpyJPerKg: table.reactionHeaders[offset + 7],
    activationTemperatureK: table.reactionHeaders[offset + 8],
    contactRadiusM: table.reactionHeaders[offset + 9],
    status: table.reactionHeaders[offset + 10],
    primaryProductMaterialId: table.reactionHeaders[offset + 11],
    phaseMaskA: table.reactionHeaders[offset + 12],
    phaseMaskB: table.reactionHeaders[offset + 13],
    atomBalanceStatus: table.reactionHeaders[offset + 14],
    chargeBalanceStatus: table.reactionHeaders[offset + 15]
  };
}

function reactantTermRecordTest(table, termIndex) {
  if (!table.reactantTermRecords?.length) return null;
  const offset = termIndex * SPH_REACTION_REACTANT_TERM_FLOATS;
  return {
    reactantTermIndex: termIndex,
    reactionIndex: table.reactantTermRecords[offset],
    materialId: table.reactantTermRecords[offset + 1],
    coefficient: table.reactantTermRecords[offset + 2],
    molarMassKgPerMol: table.reactantTermRecords[offset + 3],
    phaseMask: table.reactantTermRecords[offset + 4],
    roleId: table.reactantTermRecords[offset + 5],
    charge: table.reactantTermRecords[offset + 6],
    stoichiometricMoles: table.reactantTermRecords[offset + 7],
    materialKeyHash: table.reactantTermRecords[offset + 8],
    formulaHash: table.reactantTermRecords[offset + 9],
    status: table.reactantTermRecords[offset + 10],
    interfaceFluxKgPerM2S: table.reactantTermRecords[offset + 11]
  };
}

function reactantTermsForReactionTableRecordTest(table, reactionIndex) {
  const header = reactionHeaderRecordTest(table, reactionIndex);
  const count = Math.max(0, Math.round(finiteNumber(header.reactantTermCount, 0)));
  const offset = Math.max(0, Math.round(finiteNumber(header.reactantTermOffset, 0)));
  const terms = [];
  for (let index = 0; index < count; index += 1) {
    const term = reactantTermRecordTest(table, offset + index);
    if (term && Math.round(term.status) === REACTION_TERM_STATUS.ready) terms.push(term);
  }
  return terms;
}

function productTermRecordTest(table, termIndex) {
  if (!table.productTermRecords?.length) return null;
  const offset = termIndex * SPH_REACTION_PRODUCT_TERM_FLOATS;
  return {
    productTermIndex: termIndex,
    reactionIndex: table.productTermRecords[offset],
    materialId: table.productTermRecords[offset + 1],
    coefficient: table.productTermRecords[offset + 2],
    molarMassKgPerMol: table.productTermRecords[offset + 3],
    massFraction: table.productTermRecords[offset + 4],
    routingId: table.productTermRecords[offset + 5],
    targetPhasePolicyId: table.productTermRecords[offset + 6],
    status: table.productTermRecords[offset + 7],
    formulaHash: table.productTermRecords[offset + 8],
    materialKeyHash: table.productTermRecords[offset + 9],
    phaseMask: table.productTermRecords[offset + 10],
    productPhaseRecordOffset: table.productTermRecords[offset + 11],
    productPhaseRecordCount: table.productTermRecords[offset + 12],
    gasSpeciesId: table.productTermRecords[offset + 13],
    charge: table.productTermRecords[offset + 14],
    heatProxyGaugeJPerKg: table.productTermRecords[offset + 15]
  };
}

function productTermsForReactionTableRecordTest(table, reactionIndex) {
  const header = reactionHeaderRecordTest(table, reactionIndex);
  const count = Math.max(0, Math.round(finiteNumber(header.productTermCount, 0)));
  const offset = Math.max(0, Math.round(finiteNumber(header.productTermOffset, 0)));
  const terms = [];
  for (let index = 0; index < count; index += 1) {
    const term = productTermRecordTest(table, offset + index);
    if (term && Math.round(term.status) === REACTION_TERM_STATUS.ready) terms.push(term);
  }
  if (terms.length) return terms;
  const rx = reactionRecordTest(table, reactionIndex);
  return [{
    reactionIndex,
    materialId: rx.productMaterialId,
    coefficient: 1,
    molarMassKgPerMol: 0,
    massFraction: 1,
    routingId: REACTION_PRODUCT_ROUTING.condensed,
    status: REACTION_TERM_STATUS.ready
  }];
}

function termMetadataForTest(table, kind, term) {
  const list = kind === 'product' ? table.productTermMetadata : table.reactantTermMetadata;
  return (list || []).find((item) => (
    item[`${kind}TermIndex`] === term?.[`${kind}TermIndex`]
    || (item.reactionIndex === term?.reactionIndex && item.materialId === term?.materialId)
  )) || null;
}

function materialLedgerKeyTest(table, term, kind = 'product') {
  const metadata = termMetadataForTest(table, kind, term);
  if (metadata?.material) return String(metadata.material);
  return String(Math.round(finiteNumber(term?.materialId, 0)));
}

function updateMassBucketTest(target, key, massKg) {
  if (!key || !(Math.abs(massKg) > 0)) return;
  target[key] = (target[key] || 0) + massKg;
  if (Math.abs(target[key]) < 1e-12) target[key] = 0;
}

function createReactionLedgerTest() {
  return {
    schema: 'peercompute.ulg.sph-gpu-reaction-ledger.v0',
    status: 'fixed-particle-buffer-stoichiometric-ledger',
    eventCount: 0,
    productMassKgByMaterial: {},
    gasMassKgByMaterial: {},
    visibleProductMassKgByMaterial: {},
    unplacedProductMassKgByMaterial: {},
    heatJ: 0,
    massResidualKg: 0,
    unplacedProductMassKg: 0,
    scientificValidation: false,
    chemistryValidation: false,
    fullPhysicsValidation: false
  };
}

function appendReactionLedgerEventTest(ledger, event) {
  ledger.events ??= [];
  ledger.events.push(event);
  ledger.eventCount += 1;
  ledger.heatJ += event.heatJ || 0;
  ledger.massResidualKg += event.massResidualKg || 0;
  ledger.unplacedProductMassKg += event.unplacedProductMassKg || 0;
  for (const product of event.products || []) {
    updateMassBucketTest(ledger.productMassKgByMaterial, product.material, product.massKg);
    updateMassBucketTest(ledger.visibleProductMassKgByMaterial, product.material, product.visibleMassKg);
    updateMassBucketTest(ledger.unplacedProductMassKgByMaterial, product.material, product.unplacedMassKg);
    if (product.routing === 'gas') {
      updateMassBucketTest(ledger.gasMassKgByMaterial, product.material, product.massKg);
    }
  }
}

function sourceInfoForReactionTest({ sphParticleState, mlsMpmParticleState, index, reactantTerms }) {
  const stateOffset = index * SPH_GPU_PARTICLE_STATE_FLOATS;
  const thermoOffset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
  const materialId = sphParticleState.thermo[thermoOffset];
  const term = reactantTerms.find((candidate) => candidate.materialId === materialId) || null;
  if (!term) return null;
  const massKg = sphParticleState.state[stateOffset + 3];
  const molarMassKgPerMol = finiteNumber(term.molarMassKgPerMol, 0);
  const coefficient = finiteNumber(term.coefficient, 0);
  if (!(massKg > 0) || !(molarMassKgPerMol > 0) || !(coefficient > 0)) return null;
  const mechanicsOffset = index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
  const volumeRatioJ = Number(mlsMpmParticleState.mechanics[mechanicsOffset + 18]);
  const restVolumeM3 = Number(mlsMpmParticleState.mechanics[mechanicsOffset + 19]);
  const currentVolumeM3 = volumeRatioJ * restVolumeM3;
  if (
    !(volumeRatioJ > 0)
    || !(restVolumeM3 > 0)
    || !(currentVolumeM3 > 0)
    || !Number.isFinite(currentVolumeM3)
    || Math.round(mlsMpmParticleState.mechanics[mechanicsOffset + 21]) !== 1
    || Math.round(mlsMpmParticleState.mechanics[mechanicsOffset + 27]) !== 1
  ) {
    return null;
  }
  return {
    index,
    term,
    materialId,
    massKg,
    temperatureK: sphParticleState.thermo[thermoOffset + 2],
    restDensityKgPerM3: sphParticleState.thermo[thermoOffset + 3],
    position: [
      sphParticleState.state[stateOffset],
      sphParticleState.state[stateOffset + 1],
      sphParticleState.state[stateOffset + 2]
    ],
    velocity: [
      sphParticleState.state[stateOffset + 4],
      sphParticleState.state[stateOffset + 5],
      sphParticleState.state[stateOffset + 6]
    ],
    currentVolumeM3,
    specificInternalEnergyJPerKg: sphParticleState.state[stateOffset + 7],
    availableMoles: massKg / molarMassKgPerMol,
    limitingExtentMol: massKg / (coefficient * molarMassKgPerMol)
  };
}

function normalizedProductRecordsTest({ table, productTerms, extentMol, consumedMassKg }) {
  const rawProducts = productTerms.map((term) => {
    const coefficient = finiteNumber(term.coefficient, 0);
    const molarMassKgPerMol = finiteNumber(term.molarMassKgPerMol, 0);
    return {
      term,
      material: materialLedgerKeyTest(table, term, 'product'),
      rawMassKg: Math.max(extentMol * coefficient * molarMassKgPerMol, 0),
      routing: Math.round(finiteNumber(term.routingId, 0)) === REACTION_PRODUCT_ROUTING.gas ? 'gas' : 'condensed'
    };
  });
  const rawProductMassKg = rawProducts.reduce((sum, product) => sum + product.rawMassKg, 0);
  const massScale = rawProductMassKg > 0 ? consumedMassKg / rawProductMassKg : 0;
  return {
    rawProductMassKg,
    massScale,
    products: rawProducts.map((product) => ({
      ...product,
      massKg: product.rawMassKg * massScale
    }))
  };
}

function planStoichiometricFixedBufferEventTest({
  table,
  reactionIndex,
  sourceIndices,
  sphParticleState,
  mlsMpmParticleState,
  dtSeconds = 0
}) {
  const reactantTerms = reactantTermsForReactionTableRecordTest(table, reactionIndex);
  const productTerms = productTermsForReactionTableRecordTest(table, reactionIndex)
    .filter((term) => finiteNumber(term.molarMassKgPerMol, 0) > 0 && finiteNumber(term.coefficient, 0) > 0);
  if (reactantTerms.length < 2 || productTerms.length === 0) return null;
  const sources = sourceIndices.map((index) => sourceInfoForReactionTest({
    sphParticleState,
    mlsMpmParticleState,
    index,
    reactantTerms
  }));
  if (sources.some((source) => !source || !(source.limitingExtentMol > 0))) return null;
  const physical = sphReactionEnergyEntry(table, reactionIndex);
  if (physical && sourceIndices.some((index) => !sphReactionEnergySourceState(
    table, reactionIndex, sphParticleState, mlsMpmParticleState, index
  ))) return null;
  const extentMol = Math.min(...sources.map((source) => source.limitingExtentMol),
    physical ? sphReactionInterfaceFluxExtentCpu(sources, dtSeconds) : Infinity);
  if (!(extentMol > 0)) return null;
  const consumed = sources.map((source) => {
    const consumedMassKg = physical && extentMol >= source.limitingExtentMol ? source.massKg : Math.min(
      source.massKg,
      extentMol * source.term.coefficient * source.term.molarMassKgPerMol
    );
    return {
      ...source,
      consumedMassKg,
      consumedCurrentVolumeM3: source.currentVolumeM3 * consumedMassKg / source.massKg,
      remainingMassKg: Math.max(0, source.massKg - consumedMassKg)
    };
  });
  const consumedMassKg = consumed.reduce((sum, source) => sum + source.consumedMassKg, 0);
  if (physical && consumed.some((source) => Math.fround(source.remainingMassKg) >= source.massKg)) return null;
  if (!(consumedMassKg > 0)) return null;
  const { products, rawProductMassKg } = normalizedProductRecordsTest({
    table,
    productTerms,
    extentMol,
    consumedMassKg
  });
  if (!products.length) return null;
  if (physical && products.some((product) => !Number.isFinite(Math.fround(
    product.massKg / product.term.molarMassKgPerMol * 6.02214076e23
  )))) return null;
  const energy = physical ? solveSphReactionProductEnergyCpu(table, reactionIndex, consumed, products, extentMol) : null;
  if (physical && !energy) return null;
  const rx = reactionRecordTest(table, reactionIndex);
  const consumedMomentum = [0, 0, 0];
  const consumedCenter = [0, 0, 0];
  const consumedTotalEnergyJ = consumed.reduce((sum, source) => {
    let speedSquared = 0;
    for (let axis = 0; axis < 3; axis += 1) {
      consumedMomentum[axis] += source.consumedMassKg * source.velocity[axis];
      consumedCenter[axis] += source.consumedMassKg * source.position[axis];
      speedSquared += source.velocity[axis] * source.velocity[axis];
    }
    return sum + source.consumedMassKg * (source.specificInternalEnergyJPerKg + 0.5 * speedSquared);
  }, 0);
  const productVelocity = consumedMomentum.map((momentum) => momentum / consumedMassKg);
  const productPosition = consumedCenter.map((moment) => moment / consumedMassKg);
  const productSpeedSquared = productVelocity.reduce((sum, velocity) => sum + velocity * velocity, 0);
  const heatJ = -rx.specificEnthalpyJPerKg * consumedMassKg;
  const productSpecificInternalEnergyJPerKg = (
    consumedTotalEnergyJ + heatJ - 0.5 * consumedMassKg * productSpeedSquared
  ) / consumedMassKg;
  const consumedCurrentVolumeM3 = consumed.reduce((sum, source) => sum + source.consumedCurrentVolumeM3, 0);
  const freeSlots = consumed.filter((source) => {
    if (physical) return source.remainingMassKg === 0;
    const epsilon = Math.max(source.massKg, 1) * 1e-7;
    return source.remainingMassKg <= epsilon;
  }).sort((left, right) => left.index - right.index);
  const visibleByIndex = new Map();
  const productVisibility = products.map((product, index) => ({
    ...product,
    resolved: energy?.states[index] ?? null,
    visibleMassKg: 0,
    unplacedMassKg: product.massKg
  }));
  const visibleProductCandidates = [
    ...productVisibility.filter((product) => product.routing !== 'gas'),
    ...(physical ? productVisibility.filter((product) => product.routing === 'gas') : [])
  ];
  if (productVisibility.length === 1 && visibleProductCandidates.length === 1) {
    for (const source of freeSlots) {
      const massKg = freeSlots.length === 1 ? consumedMassKg : source.consumedMassKg;
      visibleByIndex.set(source.index, {
        kind: 'product',
        productIndex: 0,
        product: productVisibility[0],
        massKg,
        currentVolumeM3: consumedCurrentVolumeM3 * massKg / consumedMassKg,
        position: physical ? source.position : productPosition,
        velocity: productVelocity,
        specificInternalEnergyJPerKg: energy?.states[0].specificInternalEnergyJPerKg
          ?? productSpecificInternalEnergyJPerKg + finiteNumber(productVisibility[0].term?.heatProxyGaugeJPerKg, 0)
      });
      productVisibility[0].visibleMassKg += massKg;
      productVisibility[0].unplacedMassKg = Math.max(0, productVisibility[0].unplacedMassKg - massKg);
    }
  } else {
    for (let slot = 0; slot < freeSlots.length && slot < visibleProductCandidates.length; slot += 1) {
      const product = visibleProductCandidates[slot];
      visibleByIndex.set(freeSlots[slot].index, {
        kind: 'product',
        productIndex: slot,
        product,
        massKg: product.massKg,
        currentVolumeM3: consumedCurrentVolumeM3 * product.massKg / consumedMassKg,
        position: physical ? freeSlots[slot].position : productPosition,
        velocity: productVelocity,
        specificInternalEnergyJPerKg: product.resolved?.specificInternalEnergyJPerKg
          ?? productSpecificInternalEnergyJPerKg + finiteNumber(product.term?.heatProxyGaugeJPerKg, 0)
      });
      product.visibleMassKg += product.massKg;
      product.unplacedMassKg = 0;
    }
  }
  const outputs = new Map();
  for (const source of consumed) {
    const visible = visibleByIndex.get(source.index);
    if (visible) {
      outputs.set(source.index, visible);
    } else {
      outputs.set(source.index, {
        kind: 'reactant',
        source,
        massKg: source.remainingMassKg,
        consumedMassKg: source.consumedMassKg
      });
    }
  }
  return {
    extentMol,
    consumedMassKg,
    rawProductMassKg,
    heatJ,
    productSpecificInternalEnergyJPerKg,
    energy,
    products: productVisibility,
    consumedCurrentVolumeM3,
    outputs,
    event: {
      schema: 'peercompute.ulg.sph-gpu-reaction-ledger-event.v0',
      reactionIndex,
      extentMol,
      consumedMassKg,
      rawProductMassKg,
      productMassKg: consumedMassKg,
      massResidualKg: rawProductMassKg - consumedMassKg,
      heatJ,
      ...(energy ? { energy: { ...energy, states: undefined } } : {}),
      fixedParticleBuffer: true,
      unplacedProductMassKg: productVisibility.reduce((sum, product) => sum + product.unplacedMassKg, 0),
      reactants: consumed.map((source) => ({
        material: materialLedgerKeyTest(table, source.term, 'reactant'),
        materialId: source.materialId,
        coefficient: source.term.coefficient,
        consumedMassKg: source.consumedMassKg,
        remainingMassKg: source.remainingMassKg
      })),
      products: productVisibility.map((product) => ({
        material: product.material,
        materialId: product.term.materialId,
        coefficient: product.term.coefficient,
        massKg: product.massKg,
        rawMassKg: product.rawMassKg,
        visibleMassKg: product.visibleMassKg,
        unplacedMassKg: product.unplacedMassKg,
        routing: product.routing,
        ...(energy ? {
          specificInternalEnergyJPerKg: product.resolved.specificInternalEnergyJPerKg,
          temperatureK: product.resolved.temperatureK,
          phaseId: product.resolved.phaseId,
          velocity: [...productVelocity],
          position: [...productPosition],
          supportVolumeM3: consumedCurrentVolumeM3 * product.unplacedMassKg / consumedMassKg,
          currentVolumeM3: consumedCurrentVolumeM3 * product.massKg / consumedMassKg
        } : {})
      }))
    }
  };
}

function productPhaseRecordTest(table, materialId, phaseId, temperatureK) {
  for (let index = 0; index < table.productPhaseCount; index += 1) {
    const offset = index * SPH_REACTION_PRODUCT_PHASE_FLOATS;
    if (table.productPhaseRecords[offset] === materialId && table.productPhaseRecords[offset + 1] === phaseId) {
      return {
        restDensityKgPerM3: table.productPhaseRecords[offset + 2],
        effectiveBulkModulusPa: table.productPhaseRecords[offset + 3],
        shearModulusPa: table.productPhaseRecords[offset + 4],
        lameLambdaPa: table.productPhaseRecords[offset + 5],
        soundSpeedMPerS: table.productPhaseRecords[offset + 7] === 2
          && table.gasConstitutiveSchema === SPH_GAS_CONSTITUTIVE_SCHEMA
          ? evaluateSphGasSoundSpeed(table.gasConstitutiveRecords.subarray(index * 4, index * 4 + 4), temperatureK)
          : table.productPhaseRecords[offset + 6],
        eosModelId: table.productPhaseRecords[offset + 7],
        solidFlag: table.productPhaseRecords[offset + 8],
        status: table.productPhaseRecords[offset + 9]
      };
    }
  }
  return {
    restDensityKgPerM3: 0,
    effectiveBulkModulusPa: 0,
    shearModulusPa: 0,
    lameLambdaPa: 0,
    soundSpeedMPerS: 0,
    eosModelId: 0,
    solidFlag: 0,
    status: PRODUCT_PHASE_STATUS.missingPhase
  };
}

function phaseMaskSatisfiedTest(mask, phaseId) {
  const integerMask = Math.round(finiteNumber(mask, 0));
  if (integerMask === 0) return true;
  const id = Math.round(finiteNumber(phaseId, GPU_PHASE_IDS.unknown));
  return id >= 0 && (integerMask & (1 << id)) !== 0;
}

function resetMechanicsForProductTest(
  mechanics,
  index,
  massKg,
  sourceSupportVolumeM3,
  resolved,
  productMechanics
) {
  const offset = index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
  const restDensity = resolved.restDensityKgPerM3 > 0
    ? resolved.restDensityKgPerM3
    : productMechanics.restDensityKgPerM3;
  const restVolumeM3 = restDensity > 0 ? massKg / restDensity : 0;
  const volumeRatioJ = 1;
  const deformationScale = 1;
  if (
    !(massKg > 0)
    || !(sourceSupportVolumeM3 > 0)
    || !(restVolumeM3 > 0)
    || !Number.isFinite(sourceSupportVolumeM3)
    || !Number.isFinite(productMechanics.soundSpeedMPerS)
    || productMechanics.soundSpeedMPerS < 0
    || Math.round(productMechanics.status) !== 1
  ) {
    return false;
  }
  mechanics.set([
    deformationScale, 0, 0, 0,
    deformationScale, 0, 0, 0,
    deformationScale, 0, 0, 0,
    0, 0, 0, 0,
    0, 0, volumeRatioJ, restVolumeM3,
    productMechanics.solidFlag,
    productMechanics.status,
    productMechanics.effectiveBulkModulusPa,
    productMechanics.shearModulusPa,
    productMechanics.lameLambdaPa,
    productMechanics.soundSpeedMPerS,
    productMechanics.eosModelId,
    productMechanics.status,
    0,
    0,
    0,
    0
  ], offset);
  return true;
}

function updateMechanicsRestVolumeForMassTest(mechanics, thermo, index, massKg) {
  const mechanicsOffset = index * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
  const thermoOffset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
  const restDensity = finiteNumber(thermo[thermoOffset + 3], 0);
  if (restDensity > 0) mechanics[mechanicsOffset + 19] = massKg / restDensity;
}

function findBestProposalTest(index, sphParticleState, reactionTable) {
  const state = sphParticleState.state;
  const thermo = sphParticleState.thermo;
  const thermoOffset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
  const stateOffset = index * SPH_GPU_PARTICLE_STATE_FLOATS;
  const materialId = thermo[thermoOffset];
  const phaseId = thermo[thermoOffset + 1];
  const temperatureK = thermo[thermoOffset + 2];
  const x = state[stateOffset];
  const y = state[stateOffset + 1];
  const z = state[stateOffset + 2];
  let bestPartner = -1;
  let bestReaction = -1;
  let bestRole = 0;
  let bestDistance2 = 3.402823e38;

  for (let reactionIndex = 0; reactionIndex < reactionTable.reactionCount; reactionIndex += 1) {
    const rx = reactionRecordTest(reactionTable, reactionIndex);
    if (Math.round(rx.status) !== REACTION_STATUS.ready) continue;
    let partnerMaterialId = null;
    let partnerPhaseMask = 0;
    let role = 0;
    if (materialId === rx.aMaterialId && phaseMaskSatisfiedTest(rx.phaseMaskA, phaseId)) {
      partnerMaterialId = rx.bMaterialId;
      partnerPhaseMask = rx.phaseMaskB;
      role = 1;
    } else if (materialId === rx.bMaterialId && phaseMaskSatisfiedTest(rx.phaseMaskB, phaseId)) {
      partnerMaterialId = rx.aMaterialId;
      partnerPhaseMask = rx.phaseMaskA;
      role = 2;
    } else {
      continue;
    }
    const radius2 = rx.contactRadiusM * rx.contactRadiusM;
    for (let other = 0; other < sphParticleState.particleCount; other += 1) {
      if (other === index) continue;
      const otherThermoOffset = other * SPH_GPU_PARTICLE_THERMO_FLOATS;
      if (thermo[otherThermoOffset] !== partnerMaterialId) continue;
      if (!phaseMaskSatisfiedTest(partnerPhaseMask, thermo[otherThermoOffset + 1])) continue;
      if (Math.max(temperatureK, thermo[otherThermoOffset + 2]) < rx.activationTemperatureK) continue;
      const otherStateOffset = other * SPH_GPU_PARTICLE_STATE_FLOATS;
      const dx = x - state[otherStateOffset];
      const dy = y - state[otherStateOffset + 1];
      const dz = z - state[otherStateOffset + 2];
      const distance2 = dx * dx + dy * dy + dz * dz;
      if (distance2 > radius2) continue;
      if (distance2 < bestDistance2 || (distance2 === bestDistance2 && (bestPartner < 0 || other < bestPartner))) {
        bestPartner = other;
        bestReaction = reactionIndex;
        bestRole = role;
        bestDistance2 = distance2;
      }
    }
  }
  return [bestPartner, bestReaction, bestRole, bestDistance2];
}

function reactionOutputEnvelopeTest({
  backend,
  sphParticleState,
  mlsMpmParticleState,
  reactionTable,
  thermalMaterialTable,
  thermalClosureGraphSet = null,
  thermalClosureGraphBank = null,
  thermalPhaseResponseTable = null,
  state,
  thermo,
  mechanics,
  proposals,
  eventCount,
  conversionCount,
  reactionLedger = null,
  reactionStoichiometryDiagnostic = inspectSphReactionStoichiometryContract(reactionTable),
  stoichiometryFailClosedPairCount = null
}) {
  const reactionSummary = null;
  const residentProductMass = createResidentProductMassHandle(reactionSummary);
  const readbackMode = FULL_READBACK_MODE;
  const readbackTelemetry = createGpuReadbackTelemetry({
    scope: 'sph-reaction-step',
    complete: false,
    unknownSources: ['sph-reaction-step-uninstrumented']
  });
  return {
    schema: ULG_SPH_GPU_REACTION_STEP_SCHEMA,
    backend,
    status: 'reaction-step-executed',
    kernelScope: REACTION_SCOPE,
    sourceSchema: sphParticleState.schema,
    sourceMechanicsSchema: mlsMpmParticleState.schema,
    reactionTableSchema: reactionTable.schema,
    thermalMaterialTableSchema: thermalMaterialTable.schema,
    thermalClosureGraphSetSchema: thermalClosureGraphSet?.schema ?? null,
    thermalClosureGraphBankSchema: thermalClosureGraphBank?.schema ?? null,
    thermalPhaseResponseTableSchema: thermalPhaseResponseTable?.schema ?? null,
    thermalResponseGraphBufferSetSchema: null,
    thermalResponseGraphBufferMode: null,
    particleCount: sphParticleState.particleCount,
    reactionCount: reactionTable.reactionCount,
    reactionHeaderCount: reactionTable.reactionHeaderCount ?? 0,
    reactantTermCount: reactionTable.reactantTermCount ?? 0,
    productTermCount: reactionTable.productTermCount ?? 0,
    gasProductCount: reactionTable.gasProductCount ?? 0,
    productPhaseCount: reactionTable.productPhaseCount,
    materialCount: thermalMaterialTable.materialCount,
    segmentCount: thermalMaterialTable.segmentCount,
    responseCount: thermalPhaseResponseTable?.responseCount ?? null,
    thermalGraphCount: thermalClosureGraphBank?.graphCount ?? thermalClosureGraphSet?.graphCount ?? null,
    thermalResponseGraphBufferResponseByteLength: null,
    thermalResponseGraphBufferSampleByteLength: null,
    sourceStep: sphParticleState.step ?? 0,
    step: (sphParticleState.step ?? 0) + 1,
    sourceTime: sphParticleState.time ?? 0,
    time: sphParticleState.time ?? 0,
    stateLayout: [...SPH_GPU_PARTICLE_STATE_ROW_LAYOUT],
    thermoLayout: [...SPH_GPU_PARTICLE_THERMO_ROW_LAYOUT],
    mechanicsLayout: [...MLS_MPM_GPU_PARTICLE_MECHANICS_ROW_LAYOUT],
    reactionRecordLayout: [...SPH_GPU_REACTION_RECORD_ROW_LAYOUT],
    reactionHeaderLayout: [...SPH_GPU_REACTION_HEADER_ROW_LAYOUT],
    reactantTermLayout: [...SPH_GPU_REACTION_REACTANT_TERM_ROW_LAYOUT],
    productTermLayout: [...SPH_GPU_REACTION_PRODUCT_TERM_ROW_LAYOUT],
    gasProductLayout: [...SPH_GPU_REACTION_GAS_PRODUCT_ROW_LAYOUT],
    productPhaseLayout: [...SPH_GPU_REACTION_PRODUCT_PHASE_ROW_LAYOUT],
    stateStrideFloats: SPH_GPU_PARTICLE_STATE_FLOATS,
    thermoStrideFloats: SPH_GPU_PARTICLE_THERMO_FLOATS,
    mechanicsStrideFloats: MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS,
    state,
    thermo,
    mechanics,
    proposals,
    eventCount,
    conversionCount,
    reactionLedger,
    reactionLedgerStatus: reactionLedger?.status ?? (
      reactionTable.gasProductCount > 0 || reactionTable.productTermCount > sphParticleState.particleCount
        ? 'not-collected-for-this-backend'
        : null
    ),
    reactionStoichiometryDiagnostic: Object.freeze({
      ...reactionStoichiometryDiagnostic,
      residentApplyObservationStatus: 'cpu-plan-fail-closed-policy-observed'
    }),
    reactionStoichiometryDiagnosticStatus: reactionStoichiometryDiagnostic.status,
    reactionStoichiometryTableMode: reactionStoichiometryDiagnostic.tableMode,
    reactionStoichiometryInvalidReactionCount: reactionStoichiometryDiagnostic.invalidReactionCount,
    stoichiometryFailClosedPairCount,
    reactionSummary,
    reactionSummaryStatus: null,
    residentProductMass,
    residentProductMassSchema: residentProductMass?.schema ?? null,
    residentProductMassStatus: residentProductMass?.status ?? null,
    residentProductMassBufferRetained: residentProductMass?.productEventBufferRetained ?? false,
    residentProductMassBufferByteLength: residentProductMass?.productEventBufferByteLength ?? 0,
    residentProductMassProductEventRowCount: residentProductMass?.productEventRowCount ?? 0,
    residentProductMassUnplacedProductMassKg: residentProductMass?.unplacedProductMassKg ?? null,
    residentProductMassUnplacedGasProductMassKg: residentProductMass?.unplacedGasProductMassKg ?? null,
    residentProductMassConsumePolicy: residentProductMass?.consumeMassPolicy ?? null,
    residentProductMassEosCouplingStatus: residentProductMass?.eosCouplingStatus ?? null,
    stateBuffer: null,
    thermoBuffer: null,
    mechanicsBuffer: null,
    stateBufferByteLength: state.byteLength,
    thermoBufferByteLength: thermo.byteLength,
    mechanicsBufferByteLength: mechanics.byteLength,
    retainedOutputParticleBuffers: false,
    destroyOutputParticleBuffers: null,
    queueCompletionStatus: null,
    queueCompletionMethod: null,
    scratchBufferCleanupStatus: null,
    reactionWarmArenaUsed: false,
    reactionWarmArenaSchema: null,
    reactionWarmArenaCapacityKey: null,
    reactionWarmArenaSlotIndex: null,
    reactionWarmArenaWarmReuse: false,
    reactionWarmArenaBufferCreationCount: 0,
    gpuTimestampInstrumentation: null,
    readbackMode,
    sourceParticlePackMode: null,
    reactionAllocationMode: null,
    reactionProposalNeighborMode: null,
    canonicalSpatialReactionDiscovery: false,
    canonicalSpatialReactionDiscoveryStatus: null,
    canonicalSpatialReactionDiscoveryGenerationId: null,
    canonicalSpatialReactionDiscoverySupportProfileId: null,
    canonicalSpatialReactionDiscoveryConsumerId: null,
    canonicalSpatialReactionDiscoveryEpochIdentity: null,
    canonicalSpatialReactionDiscoveryReceipt: null,
    canonicalReactionPlacementSourceFamily: false,
    canonicalReactionPlacementSourceFamilyStatus: null,
    canonicalReactionPlacementStageIdentity: null,
    canonicalReactionPlacementGenerationId: null,
    canonicalReactionPlacementEpochIdentity: null,
    canonicalReactionPlacementAncestorGenerationId: null,
    canonicalReactionPlacementDirectoryBuildCount: 0,
    canonicalReactionPlacementPrivateLookupBuildCount: 0,
    reactionPlacementPositionEpochFloorReceipt: null,
    reactionPlacementDestinationOwnershipTransferred: false,
    reactionPlacementDestinationReturnScheduled: false,
    automaticDestinationReturnCompletion: null,
    canonicalReactionPlacementPositionMutationObserved: false,
    canonicalReactionPlacementPositionMayHaveChanged: false,
    canonicalReactionPlacementPositionEpochAdvanceRequired: false,
    canonicalReactionPlacementPositionEpochFloor: null,
    canonicalSpatialReactionDiscoveryProvenance: null,
    canonicalSpatialReactionDiscoveryProposalBufferOwnership: null,
    canonicalSpatialReactionDiscoveryReactionRecordBufferOwnership: null,
    canonicalSpatialReactionDiscoveryProposalPipelineDispatchCount: null,
    canonicalSpatialReactionDiscoveryPrivateParticleBinDispatchCount: null,
    legacyPrivateSpatialBuildCount: 0,
    legacyFixedCandidateBuildCount: 0,
    legacyExhaustiveTraversalCount: 1,
    schroederLawQueueSchema: null,
    schroederLawQueueSourceStatus: null,
    schroederLawQueueStatus: null,
    schroederLawQueueConsumerStatus: null,
    schroederLawQueueReason: null,
    schroederLawQueueEnabled: false,
    schroederLawQueueActiveNodeCount: 0,
    schroederLawQueueStrideFloats: null,
    schroederLawQueueEnabledLawMask: null,
    schroederLawQueueReactionMask: null,
    schroederLawQueueReactionScopeStatus: null,
    schroederLawQueueBufferConsumed: false,
    schroederLawNeighborCandidateSchema: null,
    schroederLawNeighborCandidateSourceStatus: null,
    schroederLawNeighborCandidateStatus: null,
    schroederLawNeighborCandidateConsumerStatus: null,
    schroederLawNeighborCandidateReason: null,
    schroederLawNeighborCandidateAvailable: false,
    schroederLawNeighborCandidateAuthoritative: false,
    schroederLawNeighborCandidateCount: 0,
    schroederLawNeighborCandidateStrideFloats: null,
    schroederLawNeighborCandidateBudget: null,
    schroederLawNeighborCandidateLawQueueCount: null,
    schroederLawNeighborCandidateEnabledLawMask: null,
    schroederLawNeighborCandidateReactionMask: null,
    schroederLawNeighborCandidateEnumerationMode: null,
    schroederLawNeighborCandidateTreeTraversalStatus: null,
    schroederLawNeighborCandidateBufferObserved: false,
    schroederLawNeighborCandidateBufferConsumed: false,
    reactionParticleBinGridSchema: null,
    reactionParticleBinGridStatus: null,
    reactionParticleBinGridReason: null,
    reactionParticleBinGridEnabled: false,
    reactionParticleBinGridBoundsSource: null,
    reactionParticleBinGridDims: null,
    reactionParticleBinGridCellCount: 0,
    reactionParticleBinGridCellSizeM: 0,
    reactionParticleBinGridBinCapacity: 0,
    reactionParticleBinGridAverageOccupancy: 0,
    reactionParticleBinGridEstimatedOverflowRisk: false,
    reactionParticleBinGridIndexBufferByteLength: 0,
    reactionParticleBinGridMaxContactRadiusM: 0,
    reactionParticleBinOverflowStatus: null,
    reactionParticleBinOverflowCount: null,
    reactionParticleBinOverflowMetadataReadbackRequested: false,
    fullReadbackPerformed: true,
    fullParticleReadbackPerformed: true,
    fullParticleReadbackFree: false,
    residentContinuationReady: false,
    ...readbackTelemetry,
    scientificValidation: false,
    materialValidation: false,
    chemistryValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

export function runSphReactionStepCpu({
  sphParticleState,
  mlsMpmParticleState,
  reactionTable,
  thermalMaterialTable,
  thermalClosureGraphSet = null,
  thermalClosureGraphBank = null,
  thermalPhaseResponseTable = null,
  dtSeconds = 0
} = {}) {
  assertReactionInputsTest({ sphParticleState, mlsMpmParticleState, reactionTable, thermalMaterialTable });
  const reactionStoichiometryDiagnostic = inspectSphReactionStoichiometryContract(reactionTable);
  assertOptionalThermalPhaseResponseTableTest(thermalPhaseResponseTable, reactionTable);
  const {
    thermalClosureGraphSet: resolvedGraphSet,
    thermalClosureGraphBank: resolvedGraphBank,
    thermalPhaseResponseTable: resolvedPhaseResponseTable
  } = resolveThermalResponseGraphArtifacts({
    thermalMaterialTable,
    thermalClosureGraphSet,
    thermalClosureGraphBank,
    thermalPhaseResponseTable,
    requireExactContent: Boolean(reactionTable.energyAuthority)
  });
  const state = new Float32Array(sphParticleState.state);
  const thermo = new Float32Array(sphParticleState.thermo);
  const mechanics = new Float32Array(mlsMpmParticleState.mechanics);
  const proposals = new Float32Array(sphParticleState.particleCount * 4);
  const reactionLedger = createReactionLedgerTest();
  let stoichiometryFailClosedPairCount = 0;
  let conversionCount = 0;

  for (let index = 0; index < sphParticleState.particleCount; index += 1) {
    proposals.set(findBestProposalTest(index, sphParticleState, reactionTable), index * 4);
  }

  for (let index = 0; index < sphParticleState.particleCount; index += 1) {
    const proposalOffset = index * 4;
    const partner = proposals[proposalOffset];
    const reactionIndex = proposals[proposalOffset + 1];
    if (partner < 0 || reactionIndex < 0) continue;
    const partnerIndex = Math.round(partner);
    if (partnerIndex < 0 || partnerIndex >= sphParticleState.particleCount) continue;
    if (index > partnerIndex) continue;
    const partnerOffset = partnerIndex * 4;
    if (Math.round(proposals[partnerOffset]) !== index || proposals[partnerOffset + 1] !== reactionIndex) continue;
    const stoichiometryReactionDiagnostic =
      reactionStoichiometryDiagnostic.reactions[Math.round(reactionIndex)] ?? null;
    if (reactionStoichiometryDiagnostic.tableMode === 'extended-stoichiometric-v1'
      && stoichiometryReactionDiagnostic?.failClosed !== false) {
      stoichiometryFailClosedPairCount += 1;
      continue;
    }
    const rx = reactionRecordTest(reactionTable, Math.round(reactionIndex));
    const sourceIndices = [index, partnerIndex];
    const fixedBufferPlan = planStoichiometricFixedBufferEventTest({
      table: reactionTable,
      reactionIndex: Math.round(reactionIndex),
      sourceIndices,
      sphParticleState,
      mlsMpmParticleState,
      dtSeconds
    });
    if (fixedBufferPlan) {
      const preparedProducts = new Map();
      let fixedBufferPlanReady = true;
      if (fixedBufferPlan.energy) {
        fixedBufferPlanReady = fixedBufferPlan.products.every((product) => resetMechanicsForProductTest(
          new Float32Array(MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS),
          0,
          product.massKg,
          fixedBufferPlan.consumedCurrentVolumeM3 * product.massKg / fixedBufferPlan.consumedMassKg,
          product.resolved,
          productPhaseRecordTest(reactionTable, product.term.materialId, product.resolved.phaseId, product.resolved.temperatureK)
        ));
      }
      for (const sourceIndex of sourceIndices) {
        const output = fixedBufferPlan.outputs.get(sourceIndex);
        if (!output || output.kind !== 'product') continue;
        const materialId = output.product?.term?.materialId || rx.productMaterialId;
        const nextMass = Math.max(output.massKg, 0);
        const resolved = output.product.resolved ?? resolveThermalStateFromGraphPhaseResponseCpu({
          graphSet: resolvedGraphSet,
          responseTable: resolvedPhaseResponseTable,
          materialId,
          specificInternalEnergyJPerKg: output.specificInternalEnergyJPerKg
        });
        const productMechanics = productPhaseRecordTest(
          reactionTable,
          materialId,
          resolved.phaseId,
          resolved.temperatureK
        );
        const mechanicsProbe = new Float32Array(MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS);
        if (
          !output.position.every(Number.isFinite)
          || !output.velocity.every(Number.isFinite)
          || !Number.isFinite(output.specificInternalEnergyJPerKg)
          || !resetMechanicsForProductTest(
            mechanicsProbe,
            0,
            nextMass,
            output.currentVolumeM3,
            resolved,
            productMechanics
          )
        ) {
          fixedBufferPlanReady = false;
          break;
        }
        preparedProducts.set(sourceIndex, { materialId, nextMass, resolved, productMechanics });
      }
      if (!fixedBufferPlanReady) {
        stoichiometryFailClosedPairCount += 1;
        continue;
      }
      for (const sourceIndex of sourceIndices) {
        const output = fixedBufferPlan.outputs.get(sourceIndex);
        if (!output) continue;
        const stateOffset = sourceIndex * SPH_GPU_PARTICLE_STATE_FLOATS;
        const thermoOffset = sourceIndex * SPH_GPU_PARTICLE_THERMO_FLOATS;
        if (output.kind === 'reactant') {
          state[stateOffset + 3] = Math.max(output.massKg, 0);
          updateMechanicsRestVolumeForMassTest(mechanics, thermo, sourceIndex, state[stateOffset + 3]);
          if (fixedBufferPlan.energy) {
            const remainingFraction = state[stateOffset + 3] / sphParticleState.state[stateOffset + 3];
            thermo[thermoOffset + 9] *= remainingFraction;
            mechanics[sourceIndex * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS + 31] *= remainingFraction;
          }
          continue;
        }
        const { materialId, nextMass, resolved, productMechanics } = preparedProducts.get(sourceIndex);
        const nextU = output.specificInternalEnergyJPerKg;
        state[stateOffset] = output.position[0];
        state[stateOffset + 1] = output.position[1];
        state[stateOffset + 2] = output.position[2];
        state[stateOffset + 3] = nextMass;
        state[stateOffset + 4] = output.velocity[0];
        state[stateOffset + 5] = output.velocity[1];
        state[stateOffset + 6] = output.velocity[2];
        state[stateOffset + 7] = nextU;
        writeResolvedThermoRow(thermo, sourceIndex, materialId, resolved, [
          sphParticleState.thermo[thermoOffset + 8],
          sphParticleState.thermo[thermoOffset + 9],
          sphParticleState.thermo[thermoOffset + 10],
          sphParticleState.thermo[thermoOffset + 11]
        ]);
        resetMechanicsForProductTest(
          mechanics,
          sourceIndex,
          nextMass,
          output.currentVolumeM3,
          resolved,
          productMechanics
        );
        if (fixedBufferPlan.energy) {
          mechanics[sourceIndex * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS + 31] = nextMass;
          thermo[thermoOffset + 9] = nextMass / output.product.term.molarMassKgPerMol * 6.02214076e23;
        }
        conversionCount += 1;
      }
      appendReactionLedgerEventTest(reactionLedger, fixedBufferPlan.event);
      continue;
    }
    if (reactionStoichiometryDiagnostic.tableMode === 'extended-stoichiometric-v1') {
      stoichiometryFailClosedPairCount += 1;
      continue;
    }
    const productTerms = productTermsForReactionTableRecordTest(reactionTable, Math.round(reactionIndex));
    const sourceMasses = sourceIndices.map((sourceIndex) => sphParticleState.state[sourceIndex * SPH_GPU_PARTICLE_STATE_FLOATS + 3]);
    const totalSourceMass = sourceMasses.reduce((sum, mass) => sum + mass, 0);
    const sourceCurrentVolumes = sourceIndices.map((sourceIndex) => {
      const mechanicsOffset = sourceIndex * MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS;
      return mlsMpmParticleState.mechanics[mechanicsOffset + 18]
        * mlsMpmParticleState.mechanics[mechanicsOffset + 19];
    });
    const totalSourceCurrentVolume = sourceCurrentVolumes.reduce((sum, volume) => sum + volume, 0);
    const legacyPrepared = [];
    let legacyReady = Number.isFinite(totalSourceCurrentVolume) && totalSourceCurrentVolume > 0;
    for (let slotIndex = 0; slotIndex < sourceIndices.length; slotIndex += 1) {
      const sourceIndex = sourceIndices[slotIndex];
      const term = productTerms[Math.min(slotIndex, productTerms.length - 1)] || productTerms[0];
      const materialId = term?.materialId || rx.productMaterialId;
      const massFraction = productTerms.length === 1
        ? sourceMasses[slotIndex] / Math.max(totalSourceMass, sourceMasses[slotIndex], 1)
        : finiteNumber(term.massFraction, sourceMasses[slotIndex] / Math.max(totalSourceMass, sourceMasses[slotIndex], 1));
      const stateOffset = sourceIndex * SPH_GPU_PARTICLE_STATE_FLOATS;
      const thermoOffset = sourceIndex * SPH_GPU_PARTICLE_THERMO_FLOATS;
      const nextMass = productTerms.length === 1 ? sourceMasses[slotIndex] : Math.max(totalSourceMass * massFraction, 0);
      const nextCurrentVolume = productTerms.length === 1
        ? sourceCurrentVolumes[slotIndex]
        : totalSourceCurrentVolume * nextMass / Math.max(totalSourceMass, 1e-20);
      const nextU = sphParticleState.state[stateOffset + 7] - rx.specificEnthalpyJPerKg;
      const resolved = resolveThermalStateFromGraphPhaseResponseCpu({
        graphSet: resolvedGraphSet,
        responseTable: resolvedPhaseResponseTable,
        materialId,
        specificInternalEnergyJPerKg: nextU
      });
      const productMechanics = productPhaseRecordTest(
        reactionTable,
        materialId,
        resolved.phaseId,
        resolved.temperatureK
      );
      const mechanicsProbe = new Float32Array(MLS_MPM_GPU_PARTICLE_MECHANICS_FLOATS);
      if (!resetMechanicsForProductTest(mechanicsProbe, 0, nextMass, nextCurrentVolume, resolved, productMechanics)) {
        legacyReady = false;
      }
      legacyPrepared.push({
        sourceIndex,
        stateOffset,
        thermoOffset,
        materialId,
        nextMass,
        nextCurrentVolume,
        nextU,
        resolved,
        productMechanics
      });
    }
    if (!legacyReady) {
      stoichiometryFailClosedPairCount += 1;
      continue;
    }
    for (const prepared of legacyPrepared) {
      const {
        sourceIndex,
        stateOffset,
        thermoOffset,
        materialId,
        nextMass,
        nextCurrentVolume,
        nextU,
        resolved,
        productMechanics
      } = prepared;
      state[stateOffset + 3] = nextMass;
      state[stateOffset + 7] = nextU;
      writeResolvedThermoRow(thermo, sourceIndex, materialId, resolved, [
        sphParticleState.thermo[thermoOffset + 8],
        sphParticleState.thermo[thermoOffset + 9],
        sphParticleState.thermo[thermoOffset + 10],
        sphParticleState.thermo[thermoOffset + 11]
      ]);
      resetMechanicsForProductTest(mechanics, sourceIndex, nextMass, nextCurrentVolume, resolved, productMechanics);
      conversionCount += 1;
    }
  }

  return reactionOutputEnvelopeTest({
    backend: 'cpu-reference',
    sphParticleState,
    mlsMpmParticleState,
    reactionTable,
    thermalMaterialTable,
    thermalClosureGraphSet: resolvedGraphSet,
    thermalClosureGraphBank: resolvedGraphBank,
    thermalPhaseResponseTable: resolvedPhaseResponseTable,
    state,
    thermo,
    mechanics,
    proposals,
    conversionCount,
    eventCount: reactionLedger.eventCount || conversionCount / 2,
    reactionLedger: reactionLedger.eventCount > 0 ? reactionLedger : null,
    reactionStoichiometryDiagnostic,
    stoichiometryFailClosedPairCount
  });
}

function shiftRightJamU32(value, distance) {
  const word = value >>> 0;
  if (distance === 0) return word;
  if (distance < 32) {
    return ((word >>> distance) | (((word << (32 - distance)) >>> 0) !== 0 ? 1 : 0)) >>> 0;
  }
  return word !== 0 ? 1 : 0;
}

function addRteF32Bits(aValue, bValue) {
  const aBits = aValue >>> 0;
  const bBits = bValue >>> 0;
  let aExponentField = (aBits >>> 23) & 0xff;
  let bExponentField = (bBits >>> 23) & 0xff;
  if (aExponentField === 0xff || bExponentField === 0xff) {
    return { bits: 0x7f80_0000, finite: false };
  }
  const aFraction = aBits & 0x007f_ffff;
  const bFraction = bBits & 0x007f_ffff;
  let aSignificand = aExponentField === 0 ? aFraction : (0x0080_0000 | aFraction);
  let bSignificand = bExponentField === 0 ? bFraction : (0x0080_0000 | bFraction);
  if (aSignificand === 0 && bSignificand === 0) return { bits: 0, finite: true };
  if (aSignificand === 0) return { bits: bBits, finite: true };
  if (bSignificand === 0) return { bits: aBits, finite: true };

  let aExponent = aExponentField === 0 ? 1 : aExponentField;
  let bExponent = bExponentField === 0 ? 1 : bExponentField;
  const aSign = aBits >>> 31;
  const bSign = bBits >>> 31;
  let resultSign = 0;
  let resultExponent = 1;
  let extended = 0;
  if (aSign === bSign) {
    resultSign = aSign;
    if (aExponent < bExponent) {
      [aExponent, bExponent] = [bExponent, aExponent];
      [aSignificand, bSignificand] = [bSignificand, aSignificand];
    }
    resultExponent = aExponent;
    extended = (((aSignificand << 3) >>> 0) + shiftRightJamU32((bSignificand << 3) >>> 0, aExponent - bExponent)) >>> 0;
    if ((extended & 0x0800_0000) !== 0) {
      extended = shiftRightJamU32(extended, 1);
      resultExponent += 1;
    }
  } else {
    const aIsLarger = aExponent > bExponent || (aExponent === bExponent && aSignificand >= bSignificand);
    if (aExponent === bExponent && aSignificand === bSignificand) return { bits: 0, finite: true };
    const largerExponent = aIsLarger ? aExponent : bExponent;
    const smallerExponent = aIsLarger ? bExponent : aExponent;
    const largerSignificand = aIsLarger ? aSignificand : bSignificand;
    const smallerSignificand = aIsLarger ? bSignificand : aSignificand;
    resultSign = aIsLarger ? aSign : bSign;
    resultExponent = largerExponent;
    extended = (((largerSignificand << 3) >>> 0) - shiftRightJamU32((smallerSignificand << 3) >>> 0, largerExponent - smallerExponent)) >>> 0;
    while (resultExponent > 1 && (extended & 0x0400_0000) === 0) {
      extended = (extended << 1) >>> 0;
      resultExponent -= 1;
    }
  }

  let roundedSignificand = extended >>> 3;
  const roundBits = extended & 0x7;
  if (roundBits > 0x4 || (roundBits === 0x4 && (roundedSignificand & 0x1) !== 0)) {
    roundedSignificand = (roundedSignificand + 1) >>> 0;
    if (roundedSignificand === 0x0100_0000) {
      roundedSignificand = 0x0080_0000;
      resultExponent += 1;
    }
  }
  if (resultExponent >= 0xff) {
    return { bits: ((resultSign << 31) | 0x7f80_0000) >>> 0, finite: false };
  }
  const outputExponent = resultExponent === 1 && roundedSignificand < 0x0080_0000 ? 0 : resultExponent;
  return {
    bits: ((resultSign << 31) | (outputExponent << 23) | (roundedSignificand & 0x007f_ffff)) >>> 0,
    finite: true
  };
}

function u32OrZero(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 0xffff_ffff
    ? value >>> 0
    : 0;
}

function isU32(value) {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= 0xffff_ffff;
}

function sanitizeStaticBlockers(value) {
  if (!isU32(value)) return SPH_REACTION_STRICT_GATE_BLOCKER.STATIC_INPUT_INVALID;
  const raw = u32OrZero(value);
  const unknown = raw & ~SPH_REACTION_STRICT_GATE_STATIC_BLOCKER_MASK;
  return ((raw & SPH_REACTION_STRICT_GATE_STATIC_BLOCKER_MASK) | (unknown ? SPH_REACTION_STRICT_GATE_BLOCKER.STATIC_INPUT_INVALID : 0)) >>> 0;
}

function sphReactionStrictGateF32WordsMatchShadow(values, shadowWords, shadowWordOffset, wordCount) {
  if (
    !(values instanceof Float32Array)
    || !(shadowWords instanceof Uint32Array)
    || !isU32(shadowWordOffset)
    || !isU32(wordCount)
    || values.length < wordCount
    || shadowWords.length < shadowWordOffset + wordCount
  ) return null;
  const valueWords = new Uint32Array(values.buffer, values.byteOffset, wordCount);
  for (let wordIndex = 0; wordIndex < wordCount; wordIndex += 1) {
    if (valueWords[wordIndex] !== shadowWords[shadowWordOffset + wordIndex]) return false;
  }
  return true;
}

export function finalizeSphReactionStrictGateCpu({
  atomResidualValues = null,
  atomTermValues = null,
  producerShadowWords = null,
  producerReceipt = null,
  atomResidualCapacity = null,
  atomTermCapacity = null,
  reactionCount = 0,
  atomTermCount = 0,
  expectedSourceGeneration = 0,
  expectedCompletionGeneration = 0,
  expectedSeal = 0,
  staticBlockerFlags = 0,
  atomResidualToleranceMol = 1e-6,
  chargeResidualToleranceMol = 1e-6
} = {}) {
  let blockers = sanitizeStaticBlockers(staticBlockerFlags);
  let structuralFailure = false;
  let layoutValid = true;
  const countValid = isU32(reactionCount)
    && isU32(atomTermCount)
    && reactionCount < SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE
    && atomTermCount < SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE;
  const reactionTotal = countValid ? u32OrZero(reactionCount) : 0;
  const termTotal = countValid ? u32OrZero(atomTermCount) : 0;
  if (!countValid) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.LAYOUT_MISMATCH;
    structuralFailure = true;
    layoutValid = false;
  }
  const atomTolerance = typeof atomResidualToleranceMol === 'number' ? Math.fround(atomResidualToleranceMol) : Number.NaN;
  const chargeTolerance = typeof chargeResidualToleranceMol === 'number' ? Math.fround(chargeResidualToleranceMol) : Number.NaN;
  if (
    !Number.isFinite(atomTolerance) || atomTolerance < 0 || Object.is(atomTolerance, -0)
    || !Number.isFinite(chargeTolerance) || chargeTolerance < 0 || Object.is(chargeTolerance, -0)
  ) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.STATIC_INPUT_INVALID;
    structuralFailure = true;
  }
  const expectedLineageValid = isU32(expectedSourceGeneration)
    && expectedSourceGeneration !== 0
    && isU32(expectedCompletionGeneration)
    && expectedCompletionGeneration !== 0;
  if (!expectedLineageValid) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE | SPH_REACTION_STRICT_GATE_BLOCKER.GENERATION_MISMATCH;
    structuralFailure = true;
  }
  if (!isU32(expectedSeal) || expectedSeal === 0) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE | SPH_REACTION_STRICT_GATE_BLOCKER.SEAL_MISMATCH;
    structuralFailure = true;
  }

  const alignedResidualValues = atomResidualValues instanceof Float32Array && atomResidualValues.length % ATOM_RESIDUAL_ROW_FLOATS === 0;
  const availableResidualRows = alignedResidualValues ? atomResidualValues.length / ATOM_RESIDUAL_ROW_FLOATS : 0;
  const alignedAtomTermValues = atomTermValues instanceof Float32Array && atomTermValues.length % ATOM_TERM_ROW_FLOATS === 0;
  const availableAtomTermRows = alignedAtomTermValues ? atomTermValues.length / ATOM_TERM_ROW_FLOATS : 0;
  const declaredResidualCapacity = atomResidualCapacity === null ? availableResidualRows : u32OrZero(atomResidualCapacity);
  const declaredAtomTermCapacity = atomTermCapacity === null ? availableAtomTermRows : u32OrZero(atomTermCapacity);
  const capacitiesValid = isU32(declaredResidualCapacity)
    && isU32(declaredAtomTermCapacity)
    && declaredResidualCapacity < SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE
    && declaredAtomTermCapacity < SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE;
  if (
    !alignedResidualValues
    || !alignedAtomTermValues
    || !capacitiesValid
    || (atomResidualCapacity !== null && !isU32(atomResidualCapacity))
    || (atomTermCapacity !== null && !isU32(atomTermCapacity))
    || declaredResidualCapacity !== availableResidualRows
    || declaredAtomTermCapacity !== availableAtomTermRows
  ) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE | SPH_REACTION_STRICT_GATE_BLOCKER.LAYOUT_MISMATCH;
    structuralFailure = true;
    layoutValid = false;
  }
  const shadowPlaneWordCount = termTotal * SPH_REACTION_STRICT_GATE_SHADOW_ROW_WORDS;
  const shadowLogicalWordCount = shadowPlaneWordCount * SPH_REACTION_STRICT_GATE_SHADOW_PLANE_COUNT;
  const shadowLayoutValid = producerShadowWords instanceof Uint32Array
    && producerShadowWords.length === Math.max(1, shadowLogicalWordCount)
    && (shadowLogicalWordCount !== 0 || producerShadowWords[0] === 0);
  if (!shadowLayoutValid) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE | SPH_REACTION_STRICT_GATE_BLOCKER.LAYOUT_MISMATCH;
    structuralFailure = true;
    layoutValid = false;
  }
  if (
    availableResidualRows < termTotal
    || availableAtomTermRows < termTotal
    || declaredResidualCapacity < termTotal
    || declaredAtomTermCapacity < termTotal
  ) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE | SPH_REACTION_STRICT_GATE_BLOCKER.LAYOUT_MISMATCH;
    structuralFailure = true;
    layoutValid = false;
  }
  if (reactionTotal > 0 && termTotal === 0) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE | SPH_REACTION_STRICT_GATE_BLOCKER.LAYOUT_MISMATCH;
    structuralFailure = true;
    layoutValid = false;
  }
  if (reactionTotal === 0 && termTotal > 0) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.LAYOUT_MISMATCH;
    structuralFailure = true;
    layoutValid = false;
  }

  const receipt = decodeSphReactionStrictGateProducerReceipt(producerReceipt);
  const receiptValidation = validateSphReactionStrictGateProducerReceipt(producerReceipt, {
    sourceGeneration: u32OrZero(expectedSourceGeneration),
    completionGeneration: u32OrZero(expectedCompletionGeneration),
    seal: u32OrZero(expectedSeal),
    reactionCount: reactionTotal,
    atomTermCount: termTotal,
    atomResidualCapacity: declaredResidualCapacity,
    atomTermCapacity: declaredAtomTermCapacity,
    atomResidualStrideVec4: 2,
    atomTermStrideVec4: 2,
    version: SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_VERSION
  });
  const receiptLayoutValid = Boolean(
    receipt
    && receipt.magic === SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_MAGIC
    && receipt.version === SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_VERSION
    && receipt.statusFlags === SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_STATUS.READY
    && receipt.blockerFlags === 0
    && receipt.reactionCount === reactionTotal
    && receipt.atomTermCount === termTotal
    && receipt.atomResidualCapacity === declaredResidualCapacity
    && receipt.atomTermCapacity === declaredAtomTermCapacity
    && receipt.atomResidualStrideVec4 === 2
    && receipt.atomTermStrideVec4 === 2
    && receipt.producerSequence !== 0
    && receipt.shadowPlaneWordCount === shadowPlaneWordCount
    && receipt.shadowLogicalWordCount === shadowLogicalWordCount
  );
  if (
    !receipt
    || receipt.sourceGeneration !== u32OrZero(expectedSourceGeneration)
    || receipt.completionGeneration !== u32OrZero(expectedCompletionGeneration)
  ) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE | SPH_REACTION_STRICT_GATE_BLOCKER.GENERATION_MISMATCH;
    structuralFailure = true;
  }
  if (!receipt || receipt.seal !== u32OrZero(expectedSeal)) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE | SPH_REACTION_STRICT_GATE_BLOCKER.SEAL_MISMATCH;
    structuralFailure = true;
  }
  if (!receiptLayoutValid) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE | SPH_REACTION_STRICT_GATE_BLOCKER.LAYOUT_MISMATCH;
    structuralFailure = true;
    layoutValid = false;
  }
  if (!receiptValidation.pass) {
    blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE;
    structuralFailure = true;
  }

  const rowsToInspect = Math.min(layoutValid ? termTotal : 0, termTotal);
  const residualBitsByReactionAndZ = new Map();
  const chargeResidualBitsByReaction = new Map();
  const seenReactions = new Set();
  let previousReactionIndex = -1;
  let readyRowCount = 0;
  let problemRowCount = 0;
  for (let rowIndex = 0; rowIndex < rowsToInspect; rowIndex += 1) {
    const offset = rowIndex * ATOM_RESIDUAL_ROW_FLOATS;
    const residualShadowMatches = shadowLayoutValid
      && sphReactionStrictGateF32WordsMatchShadow(
        atomResidualValues.subarray(offset, offset + SPH_REACTION_STRICT_GATE_SHADOW_ROW_WORDS),
        producerShadowWords,
        offset,
        SPH_REACTION_STRICT_GATE_SHADOW_ROW_WORDS
      ) === true;
    const atomTermShadowMatches = shadowLayoutValid
      && sphReactionStrictGateF32WordsMatchShadow(
        atomTermValues.subarray(offset, offset + SPH_REACTION_STRICT_GATE_SHADOW_ROW_WORDS),
        producerShadowWords,
        shadowPlaneWordCount + offset,
        SPH_REACTION_STRICT_GATE_SHADOW_ROW_WORDS
      ) === true;
    if (!residualShadowMatches || !atomTermShadowMatches) {
      problemRowCount += 1;
      blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE | SPH_REACTION_STRICT_GATE_BLOCKER.BITWISE_SHADOW_MISMATCH;
      structuralFailure = true;
      continue;
    }
    const row = atomResidualValues.subarray(offset, offset + ATOM_RESIDUAL_ROW_FLOATS);
    const authority = atomTermValues.subarray(offset, offset + ATOM_TERM_ROW_FLOATS);
    const rowWords = new Uint32Array(row.buffer, row.byteOffset, ATOM_RESIDUAL_ROW_FLOATS);
    const authorityWords = new Uint32Array(authority.buffer, authority.byteOffset, ATOM_TERM_ROW_FLOATS);
    const identityBitsMatch = rowWords[0] === authorityWords[0]
      && rowWords[1] === authorityWords[3]
      && rowWords[5] === authorityWords[1]
      && rowWords[6] === authorityWords[2]
      && rowWords[7] === authorityWords[7];
    const finite = Array.from(row).every(Number.isFinite);
    const authorityFinite = Array.from(authority).every(Number.isFinite);
    if (!finite || !authorityFinite) {
      blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.NONFINITE_EVIDENCE;
    }
    const reactionIndex = row[0];
    const atomicNumber = row[1];
    const eventCount = row[4];
    const termKind = row[5];
    const termIndex = row[6];
    const status = row[7];
    const authorityReactionIndex = authority[0];
    const authorityTermKind = authority[1];
    const authorityTermIndex = authority[2];
    const authorityAtomicNumber = authority[3];
    const authorityAtomsPerFormula = authority[4];
    const authorityCoefficient = authority[5];
    const authorityStatus = authority[7];
    const rowValid = finite
      && Number.isInteger(reactionIndex) && !Object.is(reactionIndex, -0)
      && reactionIndex >= 0 && reactionIndex < SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE && reactionIndex < reactionTotal
      && Number.isInteger(atomicNumber) && atomicNumber >= 1 && atomicNumber <= SPH_REACTION_STRICT_GATE_MAX_ATOMIC_NUMBER
      && Number.isInteger(eventCount) && !Object.is(eventCount, -0)
      && eventCount >= 0 && eventCount <= SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE
      && (termKind === 1 || termKind === 2)
      && Number.isInteger(termIndex) && !Object.is(termIndex, -0)
      && termIndex >= 0 && termIndex < SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE
      && status === 1
      && authorityFinite
      && Number.isInteger(authorityReactionIndex) && !Object.is(authorityReactionIndex, -0)
      && authorityReactionIndex >= 0 && authorityReactionIndex < SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE
      && authorityReactionIndex < reactionTotal
      && (authorityTermKind === 1 || authorityTermKind === 2)
      && Number.isInteger(authorityTermIndex) && !Object.is(authorityTermIndex, -0)
      && authorityTermIndex >= 0 && authorityTermIndex < SPH_REACTION_STRICT_GATE_F32_INDEX_EXCLUSIVE
      && Number.isInteger(authorityAtomicNumber) && authorityAtomicNumber >= 1
      && authorityAtomicNumber <= SPH_REACTION_STRICT_GATE_MAX_ATOMIC_NUMBER
      && authorityAtomsPerFormula > 0
      && authorityCoefficient > 0
      && authorityStatus === 1
      && identityBitsMatch
      && reactionIndex === authorityReactionIndex
      && atomicNumber === authorityAtomicNumber
      && termKind === authorityTermKind
      && termIndex === authorityTermIndex
      && status === authorityStatus;
    if (!rowValid) {
      problemRowCount += 1;
      blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.PROBLEM_ROW;
      continue;
    }
    if (reactionIndex < previousReactionIndex) {
      problemRowCount += 1;
      blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.PROBLEM_ROW | SPH_REACTION_STRICT_GATE_BLOCKER.LAYOUT_MISMATCH;
      structuralFailure = true;
      continue;
    }
    previousReactionIndex = reactionIndex;
    readyRowCount += 1;
    seenReactions.add(reactionIndex);
    let residualBitsByZ = residualBitsByReactionAndZ.get(reactionIndex);
    if (!residualBitsByZ) {
      residualBitsByZ = new Map();
      residualBitsByReactionAndZ.set(reactionIndex, residualBitsByZ);
    }
    const atomSum = addRteF32Bits(residualBitsByZ.get(atomicNumber) ?? 0, rowWords[2]);
    residualBitsByZ.set(atomicNumber, atomSum.bits);
    const chargeSum = addRteF32Bits(chargeResidualBitsByReaction.get(reactionIndex) ?? 0, rowWords[3]);
    chargeResidualBitsByReaction.set(reactionIndex, chargeSum.bits);
    if (!atomSum.finite || !chargeSum.finite) {
      blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.NONFINITE_EVIDENCE;
    }
  }
  if (rowsToInspect < termTotal) problemRowCount += termTotal - rowsToInspect;
  if (seenReactions.size !== reactionTotal) blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE;

  let maxAbsAtomResidualMol = Math.fround(0);
  let maxAbsChargeResidualMol = Math.fround(0);
  const atomResidualMolByReactionAndZ = {};
  const chargeResidualMolByReaction = {};
  for (const reactionIndex of seenReactions) {
    const residualBitsByZ = residualBitsByReactionAndZ.get(reactionIndex);
    if (residualBitsByZ) {
      const diagnosticByZ = {};
      for (let atomicNumber = 1; atomicNumber <= SPH_REACTION_STRICT_GATE_MAX_ATOMIC_NUMBER; atomicNumber += 1) {
        if (!residualBitsByZ.has(atomicNumber)) continue;
        const residual = sphReactionStrictGateBitsToF32(residualBitsByZ.get(atomicNumber));
        diagnosticByZ[atomicNumber] = residual;
        if (!Number.isFinite(residual)) {
          blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.NONFINITE_EVIDENCE;
        } else {
          maxAbsAtomResidualMol = Math.fround(Math.max(maxAbsAtomResidualMol, Math.abs(residual)));
        }
      }
      atomResidualMolByReactionAndZ[reactionIndex] = Object.freeze(diagnosticByZ);
    }
    if (chargeResidualBitsByReaction.has(reactionIndex)) {
      const chargeResidual = sphReactionStrictGateBitsToF32(chargeResidualBitsByReaction.get(reactionIndex));
      chargeResidualMolByReaction[reactionIndex] = chargeResidual;
      if (!Number.isFinite(chargeResidual)) {
        blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.NONFINITE_EVIDENCE;
      } else {
        maxAbsChargeResidualMol = Math.fround(Math.max(maxAbsChargeResidualMol, Math.abs(chargeResidual)));
      }
    }
  }
  const usableAtomTolerance = Number.isFinite(atomTolerance) && atomTolerance >= 0 && !Object.is(atomTolerance, -0)
    ? atomTolerance : 0;
  const usableChargeTolerance = Number.isFinite(chargeTolerance) && chargeTolerance >= 0 && !Object.is(chargeTolerance, -0)
    ? chargeTolerance : 0;
  if (maxAbsAtomResidualMol > usableAtomTolerance) blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.ATOM_RESIDUAL_OUT_OF_TOLERANCE;
  if (maxAbsChargeResidualMol > usableChargeTolerance) blockers |= SPH_REACTION_STRICT_GATE_BLOCKER.CHARGE_RESIDUAL_OUT_OF_TOLERANCE;

  const controlWords = createSphReactionStrictGateBlockedSentinel({
    sourceGeneration: receipt?.sourceGeneration ?? 0,
    completionGeneration: receipt?.completionGeneration ?? 0,
    seal: receipt?.seal ?? 0,
    reactionCount: reactionTotal,
    atomTermCount: termTotal,
    atomResidualToleranceMol: usableAtomTolerance,
    chargeResidualToleranceMol: usableChargeTolerance,
    staticBlockerFlags: blockers & SPH_REACTION_STRICT_GATE_STATIC_BLOCKER_MASK,
    blockerFlags: blockers
  });
  const index = SPH_REACTION_STRICT_GATE_INDEX;
  controlWords[index.readyRowCount] = readyRowCount >>> 0;
  controlWords[index.problemRowCount] = problemRowCount >>> 0;
  controlWords[index.maxAbsAtomResidualMol] = sphReactionStrictGateF32ToBits(maxAbsAtomResidualMol);
  controlWords[index.maxAbsChargeResidualMol] = sphReactionStrictGateF32ToBits(maxAbsChargeResidualMol);
  controlWords[index.blockerFlags] = blockers >>> 0;
  let status = (SPH_REACTION_STRICT_GATE_STATUS.INITIALIZED | SPH_REACTION_STRICT_GATE_STATUS.FINALIZED) >>> 0;
  if ((blockers & SPH_REACTION_STRICT_GATE_BLOCKER.MISSING_EVIDENCE) === 0) {
    status |= SPH_REACTION_STRICT_GATE_STATUS.EVIDENCE_COMPLETE;
  }
  if (blockers === 0) {
    status |= SPH_REACTION_STRICT_GATE_STATUS.PASS;
  } else {
    status |= SPH_REACTION_STRICT_GATE_STATUS.BLOCKED | SPH_REACTION_STRICT_GATE_STATUS.FAIL_CLOSED;
  }
  controlWords[index.statusFlags] = status >>> 0;
  const validation = validateSphReactionStrictGateControl(controlWords, {
    sourceGeneration: u32OrZero(expectedSourceGeneration),
    completionGeneration: u32OrZero(expectedCompletionGeneration),
    seal: u32OrZero(expectedSeal),
    reactionCount: reactionTotal,
    atomTermCount: termTotal,
    atomResidualCapacity: declaredResidualCapacity,
    atomTermCapacity: declaredAtomTermCapacity,
    atomResidualStrideVec4: 2,
    atomTermStrideVec4: 2,
    atomResidualToleranceMol: usableAtomTolerance,
    chargeResidualToleranceMol: usableChargeTolerance,
    gateVersion: SPH_REACTION_STRICT_GATE_VERSION,
    producerReceiptVersion: SPH_REACTION_STRICT_GATE_PRODUCER_RECEIPT_VERSION,
    producerReceipt
  });
  return Object.freeze({
    schema: ULG_SPH_REACTION_STRICT_GATE_CONTROL_SCHEMA,
    status: validation.pass ? 'sph-reaction-strict-gate-pass' : 'sph-reaction-strict-gate-blocked',
    pass: validation.pass,
    blockerFlags: blockers >>> 0,
    statusFlags: status >>> 0,
    readyRowCount,
    problemRowCount,
    maxAbsAtomResidualMol,
    maxAbsChargeResidualMol,
    atomResidualMolByReactionAndZ: Object.freeze(atomResidualMolByReactionAndZ),
    chargeResidualMolByReaction: Object.freeze(chargeResidualMolByReaction),
    producerShadowWords,
    producerReceipt,
    producerReceiptValidation: receiptValidation,
    structuralFailure,
    controlWords,
    validation
  });
}

function extractSphRenderRowsCpuTestImpl({
  sphParticleState,
  mlsMpmParticleState = null,
  renderDomainBaseCount = 0,
  renderDomainDropCount = 0
} = {}, {
  RENDER_SCOPE,
  SPH_GPU_PARTICLE_STATE_FLOATS,
  SPH_GPU_PARTICLE_THERMO_FLOATS,
  SPH_GPU_RENDER_ROW_FLOATS,
  SPH_GPU_RENDER_ROW_LAYOUT,
  SPH_RENDER_ROW_MAX_GAS_RADIUS_SMOOTHING_RATIO,
  SPH_RENDER_ROW_MAX_SUPPORT_RADIUS_SMOOTHING_RATIO,
  ULG_SPH_GPU_RENDER_ROWS_SCHEMA,
  assertPackedSphParticleState,
  createParticleScaleStabilitySummary,
  finiteNumber,
  renderDomainIdForParticleIndex,
  renderVolumeStateForParticle,
  trackParticleScaleStability
}) {
  
  assertPackedSphParticleState(sphParticleState);
  const renderRows = new Float32Array(sphParticleState.particleCount * SPH_GPU_RENDER_ROW_FLOATS);
  const maxSupportRadiusM = finiteNumber(sphParticleState.smoothingLengthM, 0)
    * SPH_RENDER_ROW_MAX_SUPPORT_RADIUS_SMOOTHING_RATIO;
  const maxGasRadiusM = finiteNumber(sphParticleState.smoothingLengthM, 0)
    * SPH_RENDER_ROW_MAX_GAS_RADIUS_SMOOTHING_RATIO;
  const particleScaleStability = createParticleScaleStabilitySummary({
    particleCount: sphParticleState.particleCount,
    rowProducer: 'cpu-reference',
    maxSupportRadiusM,
    maxGasRadiusM
  });
  for (let index = 0; index < sphParticleState.particleCount; index += 1) {
    const stateOffset = index * SPH_GPU_PARTICLE_STATE_FLOATS;
    const thermoOffset = index * SPH_GPU_PARTICLE_THERMO_FLOATS;
    const renderOffset = index * SPH_GPU_RENDER_ROW_FLOATS;
    const massKg = sphParticleState.state[stateOffset + 3];
    const materialId = sphParticleState.thermo[thermoOffset];
    const phaseId = sphParticleState.thermo[thermoOffset + 1];
    const restDensityKgPerM3 = sphParticleState.thermo[thermoOffset + 3];
    const visualParticleRadiusM = sphParticleState.thermo[thermoOffset + 11];
    const volumeState = renderVolumeStateForParticle({
      sphParticleState,
      mlsMpmParticleState,
      particleIndex: index,
      massKg,
      restDensityKgPerM3,
      visualParticleRadiusM,
      phaseId,
      maxSupportRadiusM,
      maxGasRadiusM
    });
    trackParticleScaleStability(particleScaleStability, volumeState, {
      index,
      materialId,
      phaseId
    });
    renderRows.set([
      sphParticleState.state[stateOffset],
      sphParticleState.state[stateOffset + 1],
      sphParticleState.state[stateOffset + 2],
      massKg,
      materialId,
      phaseId,
      sphParticleState.thermo[thermoOffset + 2],
      sphParticleState.thermo[thermoOffset + 10],
      restDensityKgPerM3,
      sphParticleState.thermo[thermoOffset + 6],
      sphParticleState.thermo[thermoOffset + 9],
      renderDomainIdForParticleIndex(index, {
        renderDomainBaseCount,
        renderDomainDropCount,
        particleIdentity: sphParticleState.identity
      }),
      volumeState.currentVolumeM3,
      volumeState.particleRadiusM,
      volumeState.volumeRatioJ,
      volumeState.pressurePa,
      sphParticleState.thermo[thermoOffset + 4],
      0,
      0,
      0
    ], renderOffset);
  }
  return {
    schema: ULG_SPH_GPU_RENDER_ROWS_SCHEMA,
    backend: 'cpu-reference',
    status: 'render-rows-extracted',
    kernelScope: RENDER_SCOPE,
    particleCount: sphParticleState.particleCount,
    rowLayout: [...SPH_GPU_RENDER_ROW_LAYOUT],
    rowStrideFloats: SPH_GPU_RENDER_ROW_FLOATS,
    renderRows,
    renderRowByteLength: renderRows.byteLength,
    particleScaleStability,
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

function buildSphRenderFieldCpuTestImpl({
  renderRows,
  dispersedMediumOpticsRows = null,
  productEventRows = null,
  surfaceTable,
  particleCount = null,
  productEventCount = null,
  fieldPadding = 0.22,
  refEdgeM = 10,
  renderSmearDtS = 0
} = {}, {
  RENDER_FIELD_SCOPE,
  SPH_DISPERSED_MEDIUM_OPTICS_ROW_FLOATS,
  SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS,
  SPH_GPU_RENDER_FIELD_CELL_FLOATS,
  SPH_GPU_RENDER_FIELD_CELL_ROW_LAYOUT,
  SPH_GPU_RENDER_ROW_FLOATS,
  ULG_SPH_GPU_RENDER_FIELD_SCHEMA,
  accumulateFiniteSignedScale,
  accumulateFiniteWeightedTemperature,
  accumulateMetaballSample,
  assertDispersedMediumFieldCellScale,
  assertDispersedMediumRows,
  assertRenderFieldSurfaceTable,
  assertUniqueDispersedMediumSurfaceRoutes,
  canonicalRenderFieldPhysicalDomain,
  canonicalU32Count,
  clamp,
  dispersedMediumOpticalDepthSample,
  dispersedMediumRowIsReady,
  finiteNumber,
  finiteSignedScaleSum,
  finiteWeightedTemperatureMean,
  metaballSupportNorm,
  normalizedPositionFromRenderRow,
  phaseMatchesEventSurface,
  phasePartitionedMetaballStrength,
  renderBulkPhaseWeight,
  renderDomainMatchesSurface,
  renderPhaseWeightForSurface,
  saturatingNonnegativeAdd,
  saturatingNonnegativeProduct,
  splitSphRenderFieldBySurface
}) {
  
  if (!(renderRows instanceof Float32Array)) {
    throw new TypeError('buildSphRenderFieldCpu requires Float32Array render rows');
  }
  if (renderRows.length % SPH_GPU_RENDER_ROW_FLOATS !== 0) {
    throw new RangeError('SPH render rows length must align to the render row stride');
  }
  if (productEventRows && (!(productEventRows instanceof Float32Array) || productEventRows.length % SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS !== 0)) {
    throw new RangeError('SPH product-event rows length must align to the product-event row stride');
  }
  assertRenderFieldSurfaceTable(surfaceTable);
  ({ fieldPadding, refEdgeM } = canonicalRenderFieldPhysicalDomain(
    fieldPadding,
    refEdgeM
  ));
  const renderRowCount = renderRows.length / SPH_GPU_RENDER_ROW_FLOATS;
  const resolvedParticleCount = canonicalU32Count(
    particleCount ?? renderRowCount,
    'particleCount'
  );
  if (resolvedParticleCount !== renderRowCount) {
    throw new RangeError(
      'particleCount must exactly match the particle-aligned host render rows'
    );
  }
  const hostProductEventRowCount = productEventRows?.length
    ? productEventRows.length / SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS
    : 0;
  const resolvedProductEventCount = canonicalU32Count(
    productEventCount ?? hostProductEventRowCount,
    'productEventCount'
  );
  if (resolvedProductEventCount !== hostProductEventRowCount) {
    throw new RangeError(
      'productEventCount must exactly match the host product-event rows'
    );
  }
  const dispersedMediumReadyOpticalStateIds =
    assertDispersedMediumRows(
      dispersedMediumOpticsRows,
      resolvedParticleCount
    );
  // Positive IDs are globally reserved for collective dispersed-medium
  // routes, so duplicate routing is invalid even before a sidecar is present.
  assertUniqueDispersedMediumSurfaceRoutes(surfaceTable);
  if (dispersedMediumOpticsRows) {
    assertUniqueDispersedMediumSurfaceRoutes(
      surfaceTable,
      dispersedMediumReadyOpticalStateIds
    );
    assertDispersedMediumFieldCellScale(
      surfaceTable,
      fieldPadding,
      refEdgeM,
      dispersedMediumReadyOpticalStateIds
    );
  }
  const fieldRows = new Float32Array(surfaceTable.totalFieldCells * SPH_GPU_RENDER_FIELD_CELL_FLOATS);
  for (const surface of surfaceTable.metadata) {
    const resolution = surface.resolution;
    const supportNorm = Math.sqrt(Math.abs(surface.strength) / Math.max(surface.subtract, 1e-12));
    const particleRadiusScale = Math.max(0, finiteNumber(surface.particleRadiusScale, 0));
    const particleRadiusFloorNorm = Math.max(0, finiteNumber(surface.particleRadiusFloorNorm, 0));
    const fieldSpan = 1 - 2 * fieldPadding;
    const fieldRefEdgeM = Math.max(refEdgeM, 1e-12);
    const particleRadiusNormScale = (particleRadiusScale * fieldSpan) / fieldRefEdgeM;
    for (let cellIndex = 0; cellIndex < surface.fieldCellCount; cellIndex += 1) {
      const xy = resolution * resolution;
      const z = Math.floor(cellIndex / xy);
      const rem = cellIndex - z * xy;
      const y = Math.floor(rem / resolution);
      const x = rem - y * resolution;
      const cell = [x / resolution, y / resolution, z / resolution];
      let density = 0;
      let palette = [0, 0, 0];
      let temperatureWeighted = 0;
      let temperatureWeight = 0;
      // Every positive optical-state surface is reserved as an exclusive
      // collective-medium route, including before its authenticated sidecar is
      // available. An absent, unmatched, or blocked route is intentionally
      // empty; it must not fall through and duplicate the carrier as legacy
      // material geometry. Ordinary material surfaces use opticalStateId 0.
      const dispersedSurfaceActive = surface.opticalStateId > 0;
      let dispersedScatteringOpticalDepth = 0;
      let dispersedAbsorptionOpticalDepth = 0;
      let dispersedScatteringAsymmetryState = {
        positive: { mantissa: 0, exponent: 0, nonzero: false },
        negative: { mantissa: 0, exponent: 0, nonzero: false }
      };
      let dispersedTemperatureState = {
        weight: { mantissa: 0, exponent: 0, nonzero: false },
        weightedTemperature: { mantissa: 0, exponent: 0, nonzero: false }
      };
      if (dispersedMediumOpticsRows) {
        for (let particleIndex = 0; particleIndex < resolvedParticleCount; particleIndex += 1) {
          const dispersedOffset = particleIndex * SPH_DISPERSED_MEDIUM_OPTICS_ROW_FLOATS;
          if (
            !dispersedMediumRowIsReady(dispersedMediumOpticsRows, dispersedOffset)
            || dispersedMediumOpticsRows[dispersedOffset + 2] !== surface.opticalStateId
          ) continue;
          // A positive optical-state id is the exact collective-medium route.
          // Constituent material/phase remain in the sidecar for closure
          // provenance and deliberately need not match the aligned carrier.
          const renderOffset = particleIndex * SPH_GPU_RENDER_ROW_FLOATS;
          const particle = normalizedPositionFromRenderRow(
            renderRows,
            renderOffset,
            fieldPadding,
            refEdgeM
          );
          const sample = dispersedMediumOpticalDepthSample({
            rows: dispersedMediumOpticsRows,
            offset: dispersedOffset,
            cellIndex: [x, y, z],
            particle,
            resolution,
            fieldPadding,
            refEdgeM
          });
          if (!sample) continue;
          dispersedScatteringOpticalDepth = saturatingNonnegativeAdd(
            dispersedScatteringOpticalDepth,
            sample.scattering
          );
          dispersedAbsorptionOpticalDepth = saturatingNonnegativeAdd(
            dispersedAbsorptionOpticalDepth,
            sample.absorption
          );
          dispersedScatteringAsymmetryState = accumulateFiniteSignedScale(
            dispersedScatteringAsymmetryState,
            sample.scatteringAsymmetry
          );
          // Treat scattering and absorption as independent extensive
          // contributions. Summing them in f32 first would clip max+max to
          // max and bias the extinction-weighted temperature.
          dispersedTemperatureState = accumulateFiniteWeightedTemperature(
            dispersedTemperatureState,
            renderRows[renderOffset + 6],
            sample.scattering
          );
          dispersedTemperatureState = accumulateFiniteWeightedTemperature(
            dispersedTemperatureState,
            renderRows[renderOffset + 6],
            sample.absorption
          );
        }
      }
      const dispersedScatteringAsymmetryOpticalDepth = clamp(
        finiteSignedScaleSum(dispersedScatteringAsymmetryState),
        -dispersedScatteringOpticalDepth,
        dispersedScatteringOpticalDepth
      );
      // Velocity moments for the splash-shard smear correction (weights =
      // positive metaball values, same convention as temperature): dispersion
      // is zero for coherent or single-particle cells, so only bridging cells
      // between diverging droplets are corrected.
      let velocityWeighted = [0, 0, 0];
      let velocitySqWeighted = 0;
      // A dispersion-corrected pass may replace the particle sums, so the
      // particle pass is a closure over a smear term (0 = uncorrected).
      const particlePass = (smearSq) => {
        const pass = { density: 0, palette: [0, 0, 0], temperatureWeighted: 0, temperatureWeight: 0, accumulateMoments: smearSq === 0 };
        for (let particleIndex = 0; particleIndex < resolvedParticleCount; particleIndex += 1) {
          const renderOffset = particleIndex * SPH_GPU_RENDER_ROW_FLOATS;
          const materialId = renderRows[renderOffset + 4];
          const phaseId = renderRows[renderOffset + 5];
          const renderDomainId = renderRows[renderOffset + 11];
          if (
            materialId !== surface.materialId
            || !renderDomainMatchesSurface(renderDomainId, surface.renderDomainId)
          ) continue;
          const phaseWeight = renderBulkPhaseWeight({
            phaseWeight: renderPhaseWeightForSurface(
              surface.phaseId,
              phaseId,
              renderRows[renderOffset + 9],
              renderRows[renderOffset + 16]
            ),
            materialId,
            surfacePhaseId: surface.phaseId,
            carrierMassKg: renderRows[renderOffset + 3],
            dispersedRows: dispersedMediumOpticsRows,
            offset: particleIndex * SPH_DISPERSED_MEDIUM_OPTICS_ROW_FLOATS
          });
          if (phaseWeight <= 0) continue;
          const particle = normalizedPositionFromRenderRow(renderRows, renderOffset, fieldPadding, refEdgeM);
          const particleRadiusM = finiteNumber(renderRows[renderOffset + 13], 0);
          const particleVolumeRatioJ = finiteNumber(renderRows[renderOffset + 14], 1);
          const gasExpGain = (surface.phaseId === 3 && particleVolumeRatioJ > 1.02)
            ? Math.min(4.0, Math.max(1.0, Math.cbrt(particleVolumeRatioJ)))
            : 1.0;
          const gasSupportRatio = Math.sqrt((surface.isolation + surface.subtract) / Math.max(surface.subtract, 1e-12));
          const maxGasExpRNorm = Math.min(0.092 * fieldSpan, (5.8 / Math.max(resolution, 1)) / Math.max(gasSupportRatio, 1.0));
          const baseParticleRadiusNorm = particleRadiusM * particleRadiusNormScale;
          const effParticleRadiusNorm = (surface.phaseId === 3 && particleVolumeRatioJ > 1.02)
            ? Math.max(baseParticleRadiusNorm, Math.min(baseParticleRadiusNorm * gasExpGain, maxGasExpRNorm))
            : baseParticleRadiusNorm;
          const particleRadiusNorm = particleRadiusScale > 0 && particleRadiusM > 0
            ? Math.max(effParticleRadiusNorm, particleRadiusFloorNorm)
            : 0;
          const fullParticleStrength = particleRadiusNorm > 0
            ? (surface.isolation + surface.subtract) * particleRadiusNorm ** 2
            : surface.strength;
          const particleStrength = phasePartitionedMetaballStrength({
            fullStrength: fullParticleStrength,
            phaseWeight,
            isolation: surface.isolation,
            subtract: surface.subtract
          });
          const particleSupportNorm = metaballSupportNorm(
            particleStrength,
            surface.subtract
          );
          const accumulated = accumulateMetaballSample({
            cell,
            position: particle,
            strength: particleStrength,
            subtract: surface.subtract,
            supportNorm: particleSupportNorm,
            color: surface.colorLinear,
            density: pass.density,
            palette: pass.palette,
            distanceSqOffset: smearSq
          });
          const sampleValue = accumulated.density - pass.density;
          if (sampleValue > 0) {
            pass.temperatureWeighted += renderRows[renderOffset + 6] * sampleValue;
            pass.temperatureWeight += sampleValue;
            if (pass.accumulateMoments) {
              const vx = renderRows[renderOffset + 17];
              const vy = renderRows[renderOffset + 18];
              const vz = renderRows[renderOffset + 19];
              velocityWeighted[0] += vx * sampleValue;
              velocityWeighted[1] += vy * sampleValue;
              velocityWeighted[2] += vz * sampleValue;
              velocitySqWeighted += (vx * vx + vy * vy + vz * vz) * sampleValue;
            }
          }
          pass.density = accumulated.density;
          pass.palette = accumulated.palette;
        }
        return pass;
      };
      const dispersedTotalOpticalDepth = saturatingNonnegativeAdd(
        dispersedScatteringOpticalDepth,
        dispersedAbsorptionOpticalDepth
      );
      let particleSums = dispersedSurfaceActive
        ? {
            density: saturatingNonnegativeProduct(
              Math.max(0, surface.isolation),
              dispersedTotalOpticalDepth
            ),
            palette: dispersedTotalOpticalDepth > 0
              ? [...surface.colorLinear]
              : [0, 0, 0],
            temperatureWeighted: 0,
            temperatureWeight: dispersedTemperatureState.weight.nonzero
              ? dispersedTemperatureState.weight.mantissa
              : 0
          }
        : particlePass(0);
      if (!dispersedSurfaceActive && particleSums.temperatureWeight > 0 && renderSmearDtS > 0) {
        const w = particleSums.temperatureWeight;
        const meanV = [velocityWeighted[0] / w, velocityWeighted[1] / w, velocityWeighted[2] / w];
        const dispersionSqMs = Math.max(0, velocitySqWeighted / w - (meanV[0] ** 2 + meanV[1] ** 2 + meanV[2] ** 2));
        const span = 1 - 2 * fieldPadding;
        const smearNorm = Math.sqrt(dispersionSqMs) * renderSmearDtS * span / Math.max(refEdgeM, 1e-12);
        const smearSq = smearNorm * smearNorm;
        // fp-noise guard (L < 1e-5 of the field edge), mirrors the GPU kernel.
        if (smearSq > 1e-10) {
          particleSums = particlePass(smearSq);
        }
      }
      density = particleSums.density;
      palette = particleSums.palette;
      temperatureWeighted = particleSums.temperatureWeighted;
      temperatureWeight = particleSums.temperatureWeight;
      for (let eventIndex = 0; !dispersedSurfaceActive && eventIndex < resolvedProductEventCount; eventIndex += 1) {
        if (!productEventRows) break;
        const eventOffset = eventIndex * SPH_GPU_REACTION_PRODUCT_EVENT_FLOATS;
        const status = productEventRows[eventOffset + 18];
        const materialId = productEventRows[eventOffset + 4];
        const phaseId = productEventRows[eventOffset + 11];
        const unplacedMassKg = productEventRows[eventOffset + 13];
        if (
          status !== 1
          || !(unplacedMassKg > 0)
          || materialId !== surface.materialId
          || !phaseMatchesEventSurface(phaseId, surface.phaseId)
        ) {
          continue;
        }
        const eventPosition = [
          clamp(fieldPadding + (productEventRows[eventOffset] / Math.max(refEdgeM, 1e-12)) * (1 - 2 * fieldPadding), 0.001, 0.999),
          clamp(fieldPadding + (productEventRows[eventOffset + 1] / Math.max(refEdgeM, 1e-12)) * (1 - 2 * fieldPadding), 0.001, 0.999),
          clamp(fieldPadding + (productEventRows[eventOffset + 2] / Math.max(refEdgeM, 1e-12)) * (1 - 2 * fieldPadding), 0.001, 0.999)
        ];
        const accumulated = accumulateMetaballSample({
          cell,
          position: eventPosition,
          strength: surface.strength,
          subtract: surface.subtract,
          supportNorm,
          color: surface.colorLinear,
          density,
          palette
        });
        density = accumulated.density;
        palette = accumulated.palette;
      }
      const fieldOffset = (surface.fieldOffset + cellIndex) * SPH_GPU_RENDER_FIELD_CELL_FLOATS;
      fieldRows[fieldOffset] = density;
      fieldRows[fieldOffset + 1] = palette[0];
      fieldRows[fieldOffset + 2] = palette[1];
      fieldRows[fieldOffset + 3] = palette[2];
      fieldRows[fieldOffset + 4] = dispersedSurfaceActive
        ? finiteWeightedTemperatureMean(dispersedTemperatureState)
        : (temperatureWeight > 0 ? temperatureWeighted / temperatureWeight : 0);
      fieldRows[fieldOffset + 5] = dispersedScatteringOpticalDepth;
      fieldRows[fieldOffset + 6] = dispersedAbsorptionOpticalDepth;
      fieldRows[fieldOffset + 7] = dispersedScatteringAsymmetryOpticalDepth;
    }
  }
  return {
    schema: ULG_SPH_GPU_RENDER_FIELD_SCHEMA,
    backend: 'cpu-reference',
    status: 'render-field-built',
    kernelScope: RENDER_FIELD_SCOPE,
    particleCount: resolvedParticleCount,
    dispersedMediumOpticsBound: Boolean(dispersedMediumOpticsRows),
    dispersedMediumOpticsRowCount: dispersedMediumOpticsRows ? resolvedParticleCount : 0,
    productEventCount: resolvedProductEventCount,
    surfaceCount: surfaceTable.surfaceCount,
    totalFieldCells: surfaceTable.totalFieldCells,
    maxFieldCellCount: surfaceTable.maxFieldCellCount,
    surfaceTable,
    rowLayout: [...SPH_GPU_RENDER_FIELD_CELL_ROW_LAYOUT],
    rowStrideFloats: SPH_GPU_RENDER_FIELD_CELL_FLOATS,
    fieldRows,
    fieldRowByteLength: fieldRows.byteLength,
    fieldPadding,
    refEdgeM,
    scientificValidation: false,
    sphValidation: false,
    phaseChangeValidation: false,
    fullPhysicsValidation: false
  };
}

let registered = false;
export function registerSphCpuTestMirrors() {
  if (registered) return;
  registered = true;
  registerSphCpuTestMirror('predictMlsMpmMechanicsCpu', predictMlsMpmMechanicsCpuTestImpl);
  registerSphCpuTestMirror('updateMlsMpmGridCpu', updateMlsMpmGridCpuTestImpl);
  registerSphCpuTestMirror('applyMlsMpmParticleSeparationCpu', applyMlsMpmParticleSeparationCpuTestImpl);
  registerSphCpuTestMirror('reconstructMlsMpmG2pCpu', reconstructMlsMpmG2pCpuTestImpl);
  registerSphCpuTestMirror('resolveThermalStateFromGraphPhaseResponseCpu', resolveThermalStateFromGraphPhaseResponseCpu);
  registerSphCpuTestMirror('runSphThermalStepCpu', runSphThermalStepCpu);
  registerSphCpuTestMirror('sphReactionInterfaceFluxExtentCpu', sphReactionInterfaceFluxExtentCpu);
  registerSphCpuTestMirror('solveSphReactionProductEnergyCpu', solveSphReactionProductEnergyCpu);
  registerSphCpuTestMirror('runSphReactionStepCpu', runSphReactionStepCpu);
  registerSphCpuTestMirror('finalizeSphReactionStrictGateCpu', finalizeSphReactionStrictGateCpu);
  registerSphCpuTestMirror('extractSphRenderRowsCpu', extractSphRenderRowsCpuTestImpl);
  registerSphCpuTestMirror('buildSphRenderFieldCpu', buildSphRenderFieldCpuTestImpl);
}

registerSphCpuTestMirrors();

// Node-host-test-only CPU reference mirrors for MLS-MPM physics invariants tests.
// Never imported by production `src/` or Vite browser bundles.

import { registerSphCpuTestMirror } from '../../src/runtime/sph/sphTestCpuMirrorHook.js';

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

let registered = false;
export function registerSphCpuTestMirrors() {
  if (registered) return;
  registered = true;
  registerSphCpuTestMirror('predictMlsMpmMechanicsCpu', predictMlsMpmMechanicsCpuTestImpl);
  registerSphCpuTestMirror('updateMlsMpmGridCpu', updateMlsMpmGridCpuTestImpl);
  registerSphCpuTestMirror('applyMlsMpmParticleSeparationCpu', applyMlsMpmParticleSeparationCpuTestImpl);
  registerSphCpuTestMirror('reconstructMlsMpmG2pCpu', reconstructMlsMpmG2pCpuTestImpl);
}

registerSphCpuTestMirrors();

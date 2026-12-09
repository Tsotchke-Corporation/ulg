import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import './helpers/sphCpuTestMirrors.js';
import { mlsMpmGridUpdateWgsl } from '../ulg-gpu-abi/src/wgsl.js';
import {
  SPH_PRESSURE_INTERFACE_FORCE_ROW_LAYOUT,
  ULG_MLS_MPM_GPU_GRID_PROJECTION_EXECUTION_SCHEMA,
  ULG_MLS_MPM_GPU_GRID_PROJECTION_SCHEMA,
  ULG_SPH_PRESSURE_INTERFACE_FORCE_SOLVER_SCHEMA
} from '../ulg-gpu-abi/src/index.js';
import {
  MLS_MPM_GPU_GRID_VELOCITY_FLOATS,
  SPH_PRESSURE_INTERFACE_FORCE_FLOATS,
  ULG_MLS_MPM_GPU_GRID_UPDATE_EXECUTION_SCHEMA,
  ULG_MLS_MPM_GPU_GRID_UPDATE_PARITY_SCHEMA,
  ULG_MLS_MPM_GPU_GRID_UPDATE_SCHEMA,
  ULG_DIRECT_RESIDENT_PRESSURE_INTERFACE_AUTHORITY,
  ULG_DIRECT_RESIDENT_PRESSURE_INTERFACE_PUBLICATION_SCHEMA,
  ULG_DIRECT_RESIDENT_PRESSURE_INTERFACE_PUBLICATION_STATUS,
  ULG_SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_SUBMISSION_SCHEMA,
  ULG_SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_SUBMISSION_STATUS,
  ULG_SCHROEDER_PHASE_VOLUME_AMBIENT_BUOYANCY_SUBMISSION_SCHEMA,
  ULG_SCHROEDER_PHASE_VOLUME_AMBIENT_BUOYANCY_SUBMISSION_STATUS,
  ULG_SCHROEDER_GAS_PRESSURE_BOUNDARY_SUBMISSION_SCHEMA,
  ULG_SCHROEDER_GAS_PRESSURE_BOUNDARY_SUBMISSION_STATUS,
  SCHROEDER_GAS_PRESSURE_BOUNDARY_ENTRY_POINTS,
  SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_ENTRY_POINTS,
  createDirectResidentPressureInterfaceGridForceAdmission,
  createMlsMpmGridUpdateParityReport,
  estimateMlsMpmWallBarrierElasticStiffness,
  mlsMpmWallBarrierContactResponse,
  pressureInterfaceGridForceAdmissionAllowsApplication,
  resolveWallBarrierContactMaterialPolicy,
  runMlsMpmGridUpdateWebGpu,
  runMlsMpmGridUpdateWithOptionalWebGpu,
  updateMlsMpmGridCpu
} from '../src/runtime/sph/sphGridUpdateGpuKernel.js';
import {
  tagWebGpuBufferDevice,
  webGpuDeviceId
} from '../src/runtime/sph/sphGpuDeviceIdentity.js';
import {
  mlsMpmMechanicsFieldGridUpdateWgsl
} from '../src/runtime/sph/sphMlsMpmGpuStep.js';
import {
  schroederSpatialPhaseVolumeTransportWgsl
} from '../ulg-gpu-abi/src/schroederSpatialPhaseVolumeTransportWgsl.js';
import {
  schroederSpatialGasPressureBoundaryTransportWgsl
} from '../ulg-gpu-abi/src/schroederSpatialGasPressureBoundaryTransportWgsl.js';

const gridUpdateModuleSource = readFileSync(
  new URL('../src/runtime/sph/sphGridUpdateGpuKernel.js', import.meta.url),
  'utf8'
);

test('mechanics-field grid and transport kernels consume authenticated 2D indirect rows', () => {
  for (const wgsl of [
    mlsMpmMechanicsFieldGridUpdateWgsl,
    schroederSpatialPhaseVolumeTransportWgsl
  ]) {
    assert.match(
      wgsl,
      /let expected_y = [\s\S]*dispatch_y == expected_y[\s\S]*field_(?:word|load)\(44u\) == dispatch_x[\s\S]*field_(?:word|load)\(45u\) == dispatch_y[\s\S]*field_(?:word|load)\(46u\) == dispatch_z/
    );
    assert.match(
      wgsl,
      /workgroup_id\.x \+ workgroup_id\.y \* field_(?:word|load)\(60u\)/
    );
  }
  for (const entryPoint of [
    'clear_heat_rows',
    'main',
    'contact_fields',
    'summarize_heat_rows'
  ]) {
    assert.match(
      mlsMpmMechanicsFieldGridUpdateWgsl,
      new RegExp(
        `fn ${entryPoint}\\([\\s\\S]*field_linear_invocation\\(local_id, workgroup_id\\)`
      )
    );
  }
  for (const entryPoint of [
    'stage_transport',
    'validate_staged_transport',
    'commit_transport'
  ]) {
    assert.match(
      schroederSpatialPhaseVolumeTransportWgsl,
      new RegExp(
        `fn ${entryPoint}\\([\\s\\S]*field_linear_invocation\\(local_id, workgroup_id\\)`
      )
    );
  }
});

test('exact v4 gas-pressure boundary dispatch is capacity-shaped and ordered before S9/contact', () => {
  assert.deepEqual(SCHROEDER_GAS_PRESSURE_BOUNDARY_ENTRY_POINTS, [
    'prevalidate_field_boundary_transport',
    'prevalidate_source_boundary_transport',
    'initialize_boundary_transport',
    'stage_boundary_transport',
    'validate_boundary_transport',
    'commit_boundary_transport'
  ]);
  for (const entryPoint of SCHROEDER_GAS_PRESSURE_BOUNDARY_ENTRY_POINTS) {
    assert.match(
      schroederSpatialGasPressureBoundaryTransportWgsl,
      new RegExp(`fn ${entryPoint}\\(`)
    );
  }
  const mainStart = gridUpdateModuleSource.indexOf(
    'sequencePass.setPipeline(main.pipeline);'
  );
  const boundaryStart = gridUpdateModuleSource.indexOf(
    'if (gasPressureBoundaryPipelines)',
    mainStart
  );
  const s9Start = gridUpdateModuleSource.indexOf(
    'if (transportStage)',
    boundaryStart
  );
  const contactStart = gridUpdateModuleSource.indexOf(
    'sequencePass.setPipeline(contact.pipeline);',
    s9Start
  );
  assert.ok(mainStart >= 0);
  assert.ok(boundaryStart > mainStart);
  assert.ok(s9Start > boundaryStart);
  assert.ok(contactStart > s9Start);
  assert.match(
    gridUpdateModuleSource,
    /sequencePass\.dispatchWorkgroups\(\s*\.\.\.gasPressureBoundaryLayout\.dispatchWorkgroups/
  );
});

test('direct resident pressure admission requires exact same-device queue authority', () => {
  const solver = pressureInterfaceForceSolverFixture({
    forceApplicationStatus: 'apply-to-mls-mpm-grid',
    gridForceApplicationApproved: true
  });
  const admission = createDirectResidentPressureInterfaceGridForceAdmission({
    pressureInterfaceForceSolver: solver,
    strictReactionGate: strictReactionGatePassFixture(),
    producerDeviceId: 'ulg-webgpu-device:test-direct',
    residentComputeManagerMode: 'direct'
  });
  assert.equal(admission.pressureInterfacePublication.schema, ULG_DIRECT_RESIDENT_PRESSURE_INTERFACE_PUBLICATION_SCHEMA);
  assert.equal(admission.pressureInterfacePublication.status, ULG_DIRECT_RESIDENT_PRESSURE_INTERFACE_PUBLICATION_STATUS);
  assert.equal(admission.pressureInterfacePublication.authority, ULG_DIRECT_RESIDENT_PRESSURE_INTERFACE_AUTHORITY);
  assert.equal(admission.committed, false);
  assert.equal(pressureInterfaceGridForceAdmissionAllowsApplication({
    pressureInterfaceGridForceAdmission: admission,
    pressureInterfaceForceSolver: solver,
    forceRowCount: 1,
    consumerDeviceId: 'ulg-webgpu-device:test-direct'
  }).approved, true);

  for (const mutate of [
    (value) => { value.schema = 'forged'; },
    (value) => { value.authority = 'forged'; },
    (value) => { value.residentComputeManagerMode = 'compute-manager'; },
    (value) => { value.pressureInterfacePublication.authority = 'forged'; },
    (value) => { value.pressureInterfacePublication.sameDeviceQueueOrdered = false; },
    (value) => { value.pressureInterfacePublication.pressureInterfaceForceRowCount = 0; },
    (value) => { value.pressureInterfacePublication.producerDeviceId = 'ulg-webgpu-device:other'; },
    (value) => { value.strictReactionGate.strictForceCouplingAllowed = false; }
  ]) {
    const forged = structuredClone(admission);
    mutate(forged);
    assert.equal(pressureInterfaceGridForceAdmissionAllowsApplication({
      pressureInterfaceGridForceAdmission: forged,
      pressureInterfaceForceSolver: solver,
      forceRowCount: 1,
      consumerDeviceId: 'ulg-webgpu-device:test-direct'
    }).approved, false);
  }

  const differentSolver = pressureInterfaceForceSolverFixture({
    force: [16, 0, 0],
    reactionForce: [-16, 0, 0],
    forceApplicationStatus: 'apply-to-mls-mpm-grid',
    gridForceApplicationApproved: true
  });
  assert.equal(pressureInterfaceGridForceAdmissionAllowsApplication({
    pressureInterfaceGridForceAdmission: admission,
    pressureInterfaceForceSolver: differentSolver,
    forceRowCount: 1,
    consumerDeviceId: 'ulg-webgpu-device:test-direct'
  }).approved, false, 'direct admission must be bound to the exact solver rows');
});

test('self-declared pressure admission status is not publication evidence', () => {
  const solver = pressureInterfaceForceSolverFixture({
    forceApplicationStatus: 'apply-to-mls-mpm-grid',
    gridForceApplicationApproved: true
  });
  const forged = pressureInterfaceGridForceAdmissionFixture();
  forged.committed = false;
  assert.equal(pressureInterfaceGridForceAdmissionAllowsApplication({
    pressureInterfaceGridForceAdmission: forged,
    pressureInterfaceForceSolver: solver,
    forceRowCount: 1
  }).approved, false);
});

function nearlyEqual(actual, expected, tolerance = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) <= tolerance,
    `expected ${actual} to be within ${tolerance} of ${expected}`
  );
}

function strictReactionGatePassFixture() {
  return {
    schema: 'peercompute.ulg.sph-reaction-strict-gate.v0',
    status: 'strict-reaction-gate-pass',
    strictForceCouplingAllowed: true,
    blockers: [],
    warnings: [],
    provisionalEnergetics: []
  };
}

function manualP2gProjection({ mass = 2, momentum = [4, 0, 0], nodePosition = [1, 1, 1] } = {}) {
  return {
    schema: ULG_MLS_MPM_GPU_GRID_PROJECTION_EXECUTION_SCHEMA,
    projectionSchema: ULG_MLS_MPM_GPU_GRID_PROJECTION_SCHEMA,
    backend: 'cpu-reference',
    particleCount: 1,
    gridSpacingM: 1,
    gridDims: [4, 4, 4],
    gridNodeCount: 1,
    gridShift: 1,
    dt: 0.1,
    gridNodeStrideFloats: 8,
    gridNodes: new Float32Array([
      mass, momentum[0], momentum[1], momentum[2],
      nodePosition[0], nodePosition[1], nodePosition[2], mass > 0 ? 1 : 0
    ])
  };
}

function pressureInterfaceForceSolverFixture({
  centroid = [1, 1, 1],
  force = [8, 0, 0],
  reactionForce = [-8, 0, 0],
  pressurePa = 100000,
  status = 1,
  forceApplicationStatus = 'solver-ready-not-applied',
  gridForceApplicationApproved = false,
  forceRowValues: forceRowValuesOverride = null
} = {}) {
  const forceRowValues = new Float32Array(SPH_PRESSURE_INTERFACE_FORCE_ROW_LAYOUT.length);
  forceRowValues.set([
    0, 1, 2, 0,
    centroid[0], centroid[1], centroid[2], 1,
    force[0], force[1], force[2],
    reactionForce[0], reactionForce[1], reactionForce[2],
    pressurePa, status
  ]);
  return {
    schema: ULG_SPH_PRESSURE_INTERFACE_FORCE_SOLVER_SCHEMA,
    status: 'pressure-interface-force-solver-ready',
    forceCouplingStatus: 'pressure-force-solver-ready-not-applied',
    forceApplicationStatus,
    gridForceApplicationApproved,
    forceApplicationTarget: 'pending-mls-mpm-grid-force-consumer',
    forceRowCount: 1,
    forceRowValues: forceRowValuesOverride || forceRowValues
  };
}

function algorithmContactRowsFixture({
  normalStiffnessPa = 3.5e6,
  pairKey = 'drop:Na|base:h2o'
} = {}) {
  return {
    schema: 'peercompute.ulg.algorithm-material-contact-rows.v0',
    status: 'algorithm-derived-contact-rows-ready',
    rowCount: 1,
    rows: [
      {
        schema: 'peercompute.ulg.algorithm-material-contact-row.v0',
        status: 'algorithm-derived-contact-row-ready',
        pairKey,
        roles: ['drop', 'base'],
        materials: ['Na', 'h2o'],
        phases: ['solid', 'liquid'],
        normalStiffnessPa,
        supportRadiusM: 0.25,
        forceMutationAuthority: 'not-authoritative-contact-policy-row'
      }
    ]
  };
}

function pressureInterfaceGridForceAdmissionFixture({
  forceRowCount = 1,
  hotBufferKey = 'ulg:test:pressure-interface-grid-force-hot-buffer'
} = {}) {
  return {
    schema: 'peercompute.ulg.pressure-interface-grid-force-consumption-admission.v0',
    status: 'pressure-interface-grid-force-consumption-approved',
    gridForceApplicationApproved: true,
    committed: true,
    hotBufferKey,
    sourceHotBufferKey: hotBufferKey,
    pressureInterfaceForceRowCount: forceRowCount,
    outputFamilies: ['pressure-interface-force-rows']
  };
}

function webGpuNavigator() {
  return {
    gpu: {
      async requestAdapter() {
        return {
          async requestDevice() {
            return { lost: new Promise(() => {}) };
          }
        };
      }
    }
  };
}

function fakeGridUpdateDevice() {
  const createdBuffers = [];
  const dispatches = [];
  const device = {
    createdBuffers,
    dispatches,
    queue: {
      writeBuffer() {},
      submit() {},
      async onSubmittedWorkDone() {}
    },
    createBuffer(desc) {
      const buffer = {
        label: desc.label,
        size: desc.size,
        usage: desc.usage,
        destroyed: false,
        destroy() {
          this.destroyed = true;
        }
      };
      createdBuffers.push(buffer);
      return buffer;
    },
    createShaderModule(desc) {
      return { code: desc.code };
    },
    createBindGroupLayout(desc) {
      return { entries: desc.entries };
    },
    createPipelineLayout(desc) {
      return { bindGroupLayouts: desc.bindGroupLayouts };
    },
    createComputePipeline(desc) {
      return {
        desc,
        getBindGroupLayout() {
          return { entries: [] };
        }
      };
    },
    createBindGroup(desc) {
      return { entries: desc.entries };
    },
    createCommandEncoder() {
      return {
        beginComputePass() {
          return {
            setPipeline() {},
            setBindGroup() {},
            dispatchWorkgroups(x, y = 1, z = 1) {
              dispatches.push([x, y, z]);
            },
            end() {}
          };
        },
        copyBufferToBuffer() {},
        finish() {
          return {};
        }
      };
    }
  };
  return device;
}

test('MLS-MPM grid update WGSL declares grid update bindings', () => {
  assert.match(mlsMpmGridUpdateWgsl, /struct GridUpdateParams/);
  assert.match(mlsMpmGridUpdateWgsl, /var<storage, read> p2g_grid_nodes/);
  assert.match(mlsMpmGridUpdateWgsl, /var<storage, read_write> updated_grid_nodes/);
  assert.match(mlsMpmGridUpdateWgsl, /params.cfl_factor/);
  assert.match(mlsMpmGridUpdateWgsl, /wall_barrier_elastic_stiffness_n_per_m: f32/);
  assert.match(mlsMpmGridUpdateWgsl, /fn wall_barrier_response_alpha/);
  assert.match(mlsMpmGridUpdateWgsl, /fn wall_barrier_corrected_normal_velocity/);
  assert.match(mlsMpmGridUpdateWgsl, /fn grid_update_clamp_velocity_to_speed/);
  assert.match(
    mlsMpmGridUpdateWgsl,
    /velocity = grid_update_clamp_velocity_to_speed\(velocity, vmax\)/
  );
  assert.doesNotMatch(mlsMpmGridUpdateWgsl, /speed2 > vmax \* vmax/);
  assert.match(mlsMpmGridUpdateWgsl, /@compute @workgroup_size\(64\)/);
});

test('MLS-MPM wall barrier response applies cubic-barrier dynamic stiffness', () => {
  const loose = mlsMpmWallBarrierContactResponse({
    gapM: 0.5,
    normalVelocityMPerS: -2,
    nodeMassKg: 2,
    dtSeconds: 0.01
  });
  const tight = mlsMpmWallBarrierContactResponse({
    gapM: 0.001,
    normalVelocityMPerS: -2,
    nodeMassKg: 2,
    dtSeconds: 0.01
  });
  const elastic = mlsMpmWallBarrierContactResponse({
    gapM: 0.5,
    normalVelocityMPerS: -2,
    nodeMassKg: 2,
    dtSeconds: 0.01,
    elasticNormalStiffnessNPerM: 100000
  });
  const estimatedElasticity = estimateMlsMpmWallBarrierElasticStiffness({
    bulkModulusPa: 2.2e9,
    shearModulusPa: 1.1e9,
    supportLengthM: 0.02
  });

  assert.equal(loose.schema, 'peercompute.ulg.mls-mpm-wall-barrier-contact.v0');
  assert.equal(loose.mode, 'cubic-barrier-dynamic-grid-wall-response');
  assert.ok(loose.normalStiffness > 0);
  assert.ok(tight.normalStiffness > loose.normalStiffness);
  assert.ok(tight.responseAlpha > loose.responseAlpha);
  assert.ok(elastic.responseAlpha > loose.responseAlpha);
  assert.ok(tight.correctedNormalVelocityMPerS > loose.correctedNormalVelocityMPerS);
  assert.equal(estimatedElasticity.status, 'wall-barrier-elastic-stiffness-estimated');
  assert.equal(estimatedElasticity.mode, 'elasticity-inclusive-dynamic-stiffness-estimate');
  assert.ok(estimatedElasticity.elasticNormalStiffnessNPerM > 0);
});

test('MLS-MPM wall barrier policy derives stiffness from algorithm contact rows', () => {
  const rows = algorithmContactRowsFixture({ normalStiffnessPa: 7e6 });
  const policy = resolveWallBarrierContactMaterialPolicy({
    algorithmMaterialContactRows: rows,
    supportLengthM: 0.25
  });
  assert.equal(policy.status, 'wall-barrier-contact-material-policy-algorithm-contact-row');
  assert.equal(policy.source, 'algorithm-contact-row-normal-stiffness-support');
  assert.equal(policy.algorithmContactRowsSchema, rows.schema);
  assert.equal(policy.algorithmContactRowStatus, 'algorithm-derived-contact-row-ready');
  assert.equal(policy.algorithmContactPairKey, 'drop:Na|base:h2o');
  assert.deepEqual(policy.algorithmContactMaterials, ['Na', 'h2o']);
  assert.equal(policy.algorithmContactNormalStiffnessPa, 7e6);
  assert.equal(policy.wallBarrierElasticStiffnessNPerM, 7e6 * 0.25);

  const explicit = resolveWallBarrierContactMaterialPolicy({
    algorithmMaterialContactRows: rows,
    supportLengthM: 0.25,
    wallBarrierElasticStiffnessNPerM: 123
  });
  assert.equal(explicit.status, 'wall-barrier-contact-material-policy-explicit-stiffness');
  assert.equal(explicit.source, 'explicit-normal-stiffness');
  assert.equal(explicit.wallBarrierElasticStiffnessNPerM, 123);
});

test('CPU MLS-MPM grid update converts momentum to velocity and applies gravity', () => {
  const p2gGridProjection = manualP2gProjection({ nodePosition: [2, 2, 2] });
  const update = updateMlsMpmGridCpu({
    p2gGridProjection,
    dt: 0.1,
    gravityMPerS2: [0, -10, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10
  });

  assert.equal(update.schema, ULG_MLS_MPM_GPU_GRID_UPDATE_SCHEMA);
  assert.equal(update.backend, 'cpu-reference');
  assert.equal(update.kernelScope, 'mls-mpm-grid-velocity-update-gravity-cfl-walls');
  assert.equal(update.gridNodeStrideFloats, MLS_MPM_GPU_GRID_VELOCITY_FLOATS);
  nearlyEqual(update.updatedGridNodes[0], 2);
  nearlyEqual(update.updatedGridNodes[1], 2);
  nearlyEqual(update.updatedGridNodes[2], -1);
  nearlyEqual(update.updatedGridNodes[3], 0);
  nearlyEqual(update.updatedGridNodes[7], 1);
  assert.equal(update.gridUpdateValidation, false);
  assert.equal(update.g2pValidation, false);
  assert.equal(update.fullPhysicsValidation, false);
});

test('CPU MLS-MPM grid update applies CFL clamp and floor no-slip clamp', () => {
  const cfl = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [100, 0, 0], nodePosition: [2, 2, 2] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 0.2
  });
  nearlyEqual(cfl.updatedGridNodes[1], 2 * 0.9999847412109375);

  const wall = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [3, -4, 5], nodePosition: [2, 0, 2] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10,
    wallBarrierMaterialBulkModulusPa: 2.2e9,
    wallBarrierMaterialShearModulusPa: 1.1e9
  });
  nearlyEqual(wall.updatedGridNodes[1], 0);
  nearlyEqual(wall.updatedGridNodes[2], 0);
  nearlyEqual(wall.updatedGridNodes[3], 0);
  assert.equal(wall.wallBarrierContactStatus, 'wall-barrier-contact-applied-cpu-reference');
  assert.equal(wall.wallBarrierElasticStiffnessSource, 'bulk-shear-modulus-grid-support');
  assert.equal(wall.wallBarrierBulkModulusPa, 2.2e9);
  assert.equal(wall.wallBarrierShearModulusPa, 1.1e9);
  assert.equal(wall.wallBarrierSupportLengthM, 1);
  assert.ok(wall.wallBarrierElasticStiffnessNPerM > 0);
  assert.equal(wall.wallBarrierContactNodeCount, 1);
  assert.ok(wall.wallBarrierContactMaxResponseAlpha > 0.999);
  assert.ok(wall.wallBarrierContactMaxNormalStiffness > 0);

  const rowDrivenWall = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [3, -4, 5], nodePosition: [2, 0, 2] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10,
    algorithmMaterialContactRows: algorithmContactRowsFixture({ normalStiffnessPa: 4.4e6 })
  });
  assert.equal(rowDrivenWall.wallBarrierElasticStiffnessSource, 'algorithm-contact-row-normal-stiffness-support');
  assert.equal(rowDrivenWall.wallBarrierContactMaterialPolicyStatus, 'wall-barrier-contact-material-policy-algorithm-contact-row');
  assert.equal(rowDrivenWall.wallBarrierContactAlgorithmPairKey, 'drop:Na|base:h2o');
  assert.deepEqual(rowDrivenWall.wallBarrierContactAlgorithmMaterials, ['Na', 'h2o']);
  assert.equal(rowDrivenWall.wallBarrierContactAlgorithmNormalStiffnessPa, 4.4e6);
  assert.equal(rowDrivenWall.wallBarrierBulkModulusPa, 4.4e6);
  assert.equal(rowDrivenWall.wallBarrierShearModulusPa, 0);
  assert.equal(rowDrivenWall.wallBarrierSupportLengthM, 1);
  assert.ok(rowDrivenWall.wallBarrierElasticStiffnessNPerM > 0);
});

test('CPU MLS-MPM CFL reference clamps diagonal and square-overflow velocities', () => {
  const diagonal = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({
      mass: 1,
      momentum: [0.8, 0.8, 0],
      nodePosition: [2, 2, 2]
    }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 0.1
  });
  const diagonalSpeed = Math.hypot(
    diagonal.updatedGridNodes[1],
    diagonal.updatedGridNodes[2],
    diagonal.updatedGridNodes[3]
  );
  assert.ok(diagonal.updatedGridNodes[1] < 0.8);
  assert.ok(diagonalSpeed <= 0.9999847412109375 + 1e-6);

  const hugeProjection = manualP2gProjection({
    mass: 1,
    momentum: [3e26, 0, 0],
    nodePosition: [1.5e8, 1.5e8, 1.5e8]
  });
  hugeProjection.gridSpacingM = 1e8;
  const huge = updateMlsMpmGridCpu({
    p2gGridProjection: hugeProjection,
    dt: 1e-12,
    gravityMPerS2: [3e38, 0, 0],
    boxDimsM: [3e8, 3e8, 3e8],
    cflFactor: 0.4
  });
  const hugeSpeed = Math.hypot(
    huge.updatedGridNodes[1],
    huge.updatedGridNodes[2],
    huge.updatedGridNodes[3]
  );
  assert.ok(Number.isFinite(hugeSpeed));
  assert.ok(hugeSpeed > 0);
  assert.ok(hugeSpeed <= 4e19);
});

test('CPU MLS-MPM grid update leaves first interior wall rows free and mirror-symmetric across all 6 faces', () => {
  const floorInterior = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [4, -4, 0], nodePosition: [2, 1, 2] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10
  });
  const floorGuard = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [4, -4, 0], nodePosition: [2, 0, 2] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10
  });
  const upperInterior = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [0, 4, 0], nodePosition: [2, 4, 2] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10
  });
  const upperGuard = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [0, 4, 0], nodePosition: [2, 5, 2] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10
  });
  const leftInterior = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [-4, 0, -4], nodePosition: [1, 2, 1] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10
  });
  const rightInterior = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [4, 0, 4], nodePosition: [4, 2, 4] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10
  });
  const leftGuard = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [-4, 0, -4], nodePosition: [0, 2, 0] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10
  });
  const rightGuard = updateMlsMpmGridCpu({
    p2gGridProjection: manualP2gProjection({ momentum: [4, 0, 4], nodePosition: [5, 2, 5] }),
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    boxDimsM: [5, 5, 5],
    cflFactor: 10
  });

  nearlyEqual(floorInterior.updatedGridNodes[1], 2);
  nearlyEqual(floorInterior.updatedGridNodes[2], -2);
  nearlyEqual(floorGuard.updatedGridNodes[1], 0);
  nearlyEqual(floorGuard.updatedGridNodes[2], 0);
  nearlyEqual(floorGuard.updatedGridNodes[3], 0);
  nearlyEqual(upperInterior.updatedGridNodes[2], 2);
  nearlyEqual(upperGuard.updatedGridNodes[2], 0);
  nearlyEqual(leftInterior.updatedGridNodes[1], -2);
  nearlyEqual(leftInterior.updatedGridNodes[3], -2);
  nearlyEqual(rightInterior.updatedGridNodes[1], 2);
  nearlyEqual(rightInterior.updatedGridNodes[3], 2);
  nearlyEqual(leftGuard.updatedGridNodes[1], 0);
  nearlyEqual(leftGuard.updatedGridNodes[3], 0);
  nearlyEqual(rightGuard.updatedGridNodes[1], 0);
  nearlyEqual(rightGuard.updatedGridNodes[3], 0);
});

// Notification-only WebGPU sentinels: no CPU reconstruction or numerical parity.
function gridUpdateLossNotificationFixture(route = 'provided') {
  let resolveLoss;
  let rejectLoss;
  const lost = new Promise((resolve, reject) => { resolveLoss = resolve; rejectLoss = reject; });
  // deviceResult deliberately adds no wrapper observer; handle that root promise.
  lost.catch(() => {});
  const counters = { subscriptions: 0, acquisitions: 0, destroys: 0 };
  const chains = [];
  const originalThen = lost.then.bind(lost);
  lost.then = (...args) => {
    counters.subscriptions += 1;
    const notified = originalThen(...args);
    const originalCatch = notified.catch.bind(notified);
    notified.catch = (...catchArgs) => {
      const settled = originalCatch(...catchArgs);
      chains.push(settled.then(value => ({ value }), error => ({ error })));
      return settled;
    };
    return notified;
  };
  const device = { lost };
  const navigatorRef = { gpu: { async requestAdapter() {
    return { async requestDevice() { counters.acquisitions += 1; return device; } };
  } } };
  const result = {
    backend: 'webgpu', readbackMode: 'no-full-readback', updatedGridBuffer: {}, retainedUpdatedGridBuffer: true,
    destroyUpdatedGridBuffer() { counters.destroys += 1; return true; }
  };
  const runnerCalls = [];
  const options = {
    preferWebGpu: true, readbackMode: 'no-full-readback', mechanicsFieldMode: 'required', retainUpdatedGridBuffer: true,
    navigatorRef,
    ...(route === 'provided' ? { device }
      : route === 'deviceResult' ? { deviceResult: { device } } : {}),
    async webGpuRunner(args) { runnerCalls.push(args); return result; }
  };
  return {
    device, options, result, counters, chains, runnerCalls,
    settle(outcome, value) { (outcome === 'resolve' ? resolveLoss : rejectLoss)(value); },
    async flush() { await new Promise(resolve => setImmediate(resolve)); return Promise.all(chains); }
  };
}

test('optional grid update device-loss notifications outlive return, error and output destruction', async (t) => {
  for (const route of ['provided', 'acquired']) {
    for (const lossOutcome of ['resolve', 'reject']) {
      for (const terminal of ['success', 'runner-error', 'destroyed-output']) {
        await t.test(`${route}/${lossOutcome}/${terminal}`, async () => {
          const f = gridUpdateLossNotificationFixture(route);
          const calls = [];
          const runnerError = new Error('injected native runner failure');
          if (terminal === 'runner-error') {
            f.options.webGpuRunner = async (args) => { f.runnerCalls.push(args); throw runnerError; };
          }
          const completed = await runMlsMpmGridUpdateWithOptionalWebGpu({
            ...f.options, onDeviceLost(info) { calls.push({ info, receiver: this }); }
          }).then(value => ({ value }), error => ({ error }));
          if (terminal === 'runner-error') {
            assert.ok(completed.error);
            assert.match(completed.error.message, /injected native runner failure/);
          } else {
            assert.equal(completed.value.backend, 'webgpu');
            assert.equal(completed.value.cpuReference, null);
            assert.equal(completed.value.webgpuParity.status, 'not-run-no-full-readback');
            assert.equal(completed.value.gpuResult, f.result);
            assert.equal(completed.value.gpuResult.destroyUpdatedGridBuffer, f.result.destroyUpdatedGridBuffer);
            if (terminal === 'destroyed-output') completed.value.gpuResult.destroyUpdatedGridBuffer();
          }
          assert.equal(f.runnerCalls.length, 1);
          assert.equal(f.runnerCalls[0].device, f.device);
          assert.equal(f.runnerCalls[0].readbackMode, 'no-full-readback');
          assert.equal(f.counters.subscriptions, 1);
          assert.equal(f.counters.acquisitions, route === 'acquired' ? 1 : 0);
          assert.deepEqual(calls, []);
          const loss = new Error('late device notification');
          f.settle(lossOutcome, loss);
          const chains = await f.flush();
          assert.deepEqual(calls, [{ info: loss, receiver: undefined }]);
          // A provided device has one per-device reaction (sphDeviceLossRelay)
          // and no per-call catch chain; an acquired device keeps its
          // acquisition-time chain.
          assert.deepEqual(chains, route === 'provided' ? [] : [{ value: undefined }]);
          assert.equal(f.counters.destroys, terminal === 'destroyed-output' ? 1 : 0);
          assert.equal(f.runnerCalls.length, 1, 'late notification does not rerun work');
        });
      }
    }
  }
});

test('optional grid update device-loss subscriptions and in-flight native rejection remain exact', async (t) => {
  for (const lossOutcome of ['resolve', 'reject']) {
    await t.test(`deviceResult/${lossOutcome}/no-extra-observer`, async () => {
      const f = gridUpdateLossNotificationFixture('deviceResult');
      const calls = [];
      const result = await runMlsMpmGridUpdateWithOptionalWebGpu({
        ...f.options, onDeviceLost(info) { calls.push(info); }
      });
      assert.equal(result.backend, 'webgpu');
      assert.equal(result.cpuReference, null);
      f.settle(lossOutcome, new Error('externally owned device loss'));
      await f.flush();
      assert.deepEqual(calls, []);
      assert.equal(f.counters.subscriptions, 0);
      assert.equal(f.counters.acquisitions, 0);
    });
    for (const route of ['provided', 'acquired']) {
      for (const phase of ['already-settled', 'during-runner']) {
        await t.test(`${route}/${lossOutcome}/${phase}`, async () => {
          const f = gridUpdateLossNotificationFixture(route);
          const loss = { reason: 'unknown', message: 'native loss sentinel' };
          const calls = [];
          if (phase === 'already-settled') f.settle(lossOutcome, loss);
          else f.options.webGpuRunner = async (args) => {
            f.runnerCalls.push(args);
            f.settle(lossOutcome, loss);
            await Promise.resolve();
            return f.result;
          };
          const completed = await runMlsMpmGridUpdateWithOptionalWebGpu({
            ...f.options, onDeviceLost(info) { calls.push(info); }
          }).then(value => ({ value }), error => ({ error }));
          assert.equal(completed.value, undefined, 'required GPU execution never CPU-fallbacks');
          assert.match(completed.error?.message ?? '', /Required resident grid update lost its device/);
          await f.flush();
          assert.deepEqual(calls, [loss]);
          // The per-device reaction observes fulfillment and rejection in the
          // same microtask, so an already-settled loss always stops the step
          // before the runner.
          const expectedRunnerCalls = phase === 'during-runner' ? 1 : 0;
          assert.equal(f.runnerCalls.length, expectedRunnerCalls);
          assert.equal(f.counters.destroys, expectedRunnerCalls * 1);
          assert.equal(f.counters.subscriptions, 1);
        });
      }
    }
  }
  await t.test('provided device takes precedence over deviceResult', async () => {
    const f = gridUpdateLossNotificationFixture('provided');
    const ignored = gridUpdateLossNotificationFixture('deviceResult');
    const result = await runMlsMpmGridUpdateWithOptionalWebGpu({
      ...f.options, deviceResult: { device: ignored.device }
    });
    assert.equal(result.backend, 'webgpu');
    assert.equal(f.runnerCalls[0].device, f.device);
    assert.equal(f.counters.subscriptions, 1);
    assert.equal(ignored.counters.subscriptions, 0);
    assert.equal(f.counters.acquisitions, 0);
  });
});

test('optional grid update device-loss throw forwarding preserves plain calls and ignores return values', async (t) => {
  for (const mode of ['fulfilled-first-throws', 'fulfilled-both-throw', 'rejected-callback-throws']) {
    await t.test(mode, async () => {
      const f = gridUpdateLossNotificationFixture();
      const loss = new Error('device loss');
      const first = new Error('first notification threw');
      const second = new Error('second notification threw');
      const calls = [];
      let adoptions = 0;
      const returnedThenable = { then(resolve) { adoptions += 1; resolve('must not be adopted'); } };
      const result = await runMlsMpmGridUpdateWithOptionalWebGpu({
        ...f.options,
        onDeviceLost(info) {
          calls.push({ info, receiver: this });
          if (calls.length === 1) throw first;
          if (mode === 'fulfilled-both-throw') throw second;
          return returnedThenable;
        }
      });
      assert.equal(result.backend, 'webgpu');
      f.settle(mode === 'rejected-callback-throws' ? 'reject' : 'resolve', loss);
      const chains = await f.flush();
      assert.deepEqual(calls, mode === 'rejected-callback-throws'
        ? [{ info: loss, receiver: undefined }]
        : [{ info: loss, receiver: undefined }, { info: first, receiver: undefined }]);
      // The forwarded call sequence is unchanged; a second throw is dropped
      // instead of rejecting a per-call chain.
      assert.deepEqual(chains, []);
      assert.equal(adoptions, 0, 'relay must not return/adopt a notifier thenable');
      assert.equal(f.counters.destroys, 0);
      assert.equal(f.runnerCalls.length, 1);
    });
  }
});

test('optional MLS-MPM grid update returns CPU reference when WebGPU is not requested', async () => {
  const execution = await runMlsMpmGridUpdateWithOptionalWebGpu({
    p2gGridProjection: manualP2gProjection(),
    preferWebGpu: false,
    navigatorRef: {
      gpu: {
        async requestAdapter() {
          throw new Error('should not request WebGPU');
        }
      }
    }
  });

  assert.equal(execution.schema, ULG_MLS_MPM_GPU_GRID_UPDATE_EXECUTION_SCHEMA);
  assert.equal(execution.backend, 'cpu-reference');
  assert.equal(execution.gridShift, 1);
  assert.equal(execution.webgpuStatus.status, 'not-requested');
  assert.equal(execution.fullPhysicsValidation, false);
});

test('optional MLS-MPM grid update carries algorithm contact row wall policy', async () => {
  const execution = await runMlsMpmGridUpdateWithOptionalWebGpu({
    p2gGridProjection: manualP2gProjection({ momentum: [0, -8, 0], nodePosition: [1, 0, 1] }),
    preferWebGpu: false,
    dt: 0.1,
    gravityMPerS2: [0, 0, 0],
    cflFactor: 10,
    algorithmMaterialContactRows: algorithmContactRowsFixture({ normalStiffnessPa: 2.25e6 }),
    navigatorRef: {
      gpu: {
        async requestAdapter() {
          throw new Error('should not request WebGPU');
        }
      }
    }
  });

  assert.equal(execution.backend, 'cpu-reference');
  assert.equal(execution.wallBarrierElasticStiffnessSource, 'algorithm-contact-row-normal-stiffness-support');
  assert.equal(
    execution.wallBarrierContactMaterialPolicyStatus,
    'wall-barrier-contact-material-policy-algorithm-contact-row'
  );
  assert.equal(execution.wallBarrierContactAlgorithmRowsSchema, 'peercompute.ulg.algorithm-material-contact-rows.v0');
  assert.equal(execution.wallBarrierContactAlgorithmPairKey, 'drop:Na|base:h2o');
  assert.equal(execution.wallBarrierContactAlgorithmNormalStiffnessPa, 2.25e6);
});

test('optional MLS-MPM grid update falls back when WebGPU is unavailable', async () => {
  const execution = await runMlsMpmGridUpdateWithOptionalWebGpu({
    p2gGridProjection: manualP2gProjection(),
    preferWebGpu: true,
    navigatorRef: {}
  });

  assert.equal(execution.backend, 'cpu-reference');
  assert.equal(execution.webgpuStatus.status, 'blocked-webgpu-unavailable');
  assert.equal(execution.webgpuStatus.fallback, 'cpu-reference');
});

test('WebGPU MLS-MPM grid update binds a full pressure-force row for zero-force runs', async () => {
  const device = fakeGridUpdateDevice();
  const update = await runMlsMpmGridUpdateWebGpu({
    device,
    p2gGridProjection: manualP2gProjection(),
    readbackMode: 'no-full-readback'
  });
  const pressureForceBuffer = device.createdBuffers.find(
    (buffer) => buffer.label === 'ulg-mls-mpm-grid-update-pressure-force-rows'
  );

  assert.equal(update.backend, 'webgpu');
  assert.equal(update.readbackMode, 'no-full-readback');
  assert.equal(update.queueCompletionStatus, 'queue-submitted-cleanup-deferred');
  assert.equal(update.queueCompletionMethod, 'deferred queue.onSubmittedWorkDone cleanup');
  assert.equal(update.observedHostQueueFenceCount, 1);
  assert.equal(update.deferredCleanupHostQueueFenceCount, 1);
  assert.equal(update.unclassifiedHostQueueFenceCount, 0);
  assert.equal(update.normalHotLoopReadbackFree, false);
  assert.equal(update.productionHotLoopHostDependencyFree, true);
  assert.equal(update.pressureInterfaceForceRowCount, 0);
  assert.ok(pressureForceBuffer);
  assert.equal(
    pressureForceBuffer.size,
    SPH_PRESSURE_INTERFACE_FORCE_FLOATS * Float32Array.BYTES_PER_ELEMENT
  );
});

test('WebGPU MLS-MPM grid update blocks ready-but-not-applied pressure rows by default', async () => {
  const device = fakeGridUpdateDevice();
  const update = await runMlsMpmGridUpdateWebGpu({
    device,
    p2gGridProjection: manualP2gProjection(),
    pressureInterfaceForceSolver: pressureInterfaceForceSolverFixture(),
    dt: 0.25,
    readbackMode: 'no-full-readback'
  });

  assert.equal(update.backend, 'webgpu');
  assert.equal(update.readbackMode, 'no-full-readback');
  assert.equal(update.queueCompletionStatus, 'queue-submitted-cleanup-deferred');
  assert.equal(update.queueCompletionMethod, 'deferred queue.onSubmittedWorkDone cleanup');
  assert.equal(update.pressureInterfaceForceSolverSchema, ULG_SPH_PRESSURE_INTERFACE_FORCE_SOLVER_SCHEMA);
  assert.equal(update.pressureInterfaceForceApplicationStatus, 'pressure-interface-grid-force-consumer-blocked-not-approved');
  assert.equal(update.pressureInterfaceForceConsumerStatus, 'blocked-pressure-force-solver-not-approved-for-grid-application');
  assert.equal(update.pressureInterfaceAppliedImpulseSource, 'not-applied-solver-ready-not-approved');
  assert.equal(update.pressureInterfaceImpulseProofStatus, 'solver-force-application-status-not-approved');
  assert.equal(update.pressureInterfaceForceRowCount, 0);
  nearlyEqual(update.pressureInterfaceAppliedImpulseMagnitudeNSeconds, 0, 1e-9);
});

test('WebGPU MLS-MPM grid update marks approved no-readback pressure impulse as submitted but unverified', async () => {
  const device = fakeGridUpdateDevice();
  const update = await runMlsMpmGridUpdateWebGpu({
    device,
    p2gGridProjection: manualP2gProjection(),
    pressureInterfaceForceSolver: pressureInterfaceForceSolverFixture({
      forceApplicationStatus: 'apply-to-mls-mpm-grid',
      gridForceApplicationApproved: true
    }),
    pressureInterfaceGridForceAdmission: pressureInterfaceGridForceAdmissionFixture(),
    dt: 0.25,
    readbackMode: 'no-full-readback'
  });

  assert.equal(update.backend, 'webgpu');
  assert.equal(update.readbackMode, 'no-full-readback');
  assert.equal(update.queueCompletionStatus, 'queue-submitted-cleanup-deferred');
  assert.equal(update.queueCompletionMethod, 'deferred queue.onSubmittedWorkDone cleanup');
  assert.equal(update.pressureInterfaceForceSolverSchema, ULG_SPH_PRESSURE_INTERFACE_FORCE_SOLVER_SCHEMA);
  assert.equal(update.pressureInterfaceForceApplicationStatus, 'pressure-interface-grid-force-consumer-submitted-unverified');
  assert.equal(update.pressureInterfaceGridForceAdmissionApproved, true);
  assert.equal(update.pressureInterfaceGridForceAdmissionStatus, 'pressure-interface-grid-force-consumption-approved');
  assert.equal(update.pressureInterfaceForceConsumerStatus, 'grid-momentum-impulse-submitted-unverified-no-full-readback');
  assert.equal(update.pressureInterfaceAppliedImpulseSource, 'pressure-force-row-sum-unverified-no-full-readback');
  assert.equal(update.pressureInterfaceImpulseProofStatus, 'submitted-to-gpu-grid-update-no-full-readback');
  assert.equal(update.pressureInterfaceForceRowsSource, 'solver-force-row-values');
  assert.equal(update.pressureInterfaceForceRowsBufferSubmitted, false);
  assert.equal(update.pressureInterfaceForceRowCount, 1);
  nearlyEqual(update.pressureInterfaceAppliedImpulseNSeconds[0], 2, 1e-5);
  nearlyEqual(update.pressureInterfaceAppliedImpulseMagnitudeNSeconds, 2, 1e-5);
});

test('WebGPU direct resident pressure admission remains approved at the exact device consumer', async () => {
  const device = fakeGridUpdateDevice();
  const solver = pressureInterfaceForceSolverFixture({
    forceApplicationStatus: 'apply-to-mls-mpm-grid',
    gridForceApplicationApproved: true
  });
  const pressureRowsBuffer = tagWebGpuBufferDevice(device.createBuffer({
    label: 'ulg-scene:test:direct-pressure-force-rows',
    size: solver.forceRowValues.byteLength,
    usage: 128
  }), device);
  const admission = createDirectResidentPressureInterfaceGridForceAdmission({
    pressureInterfaceForceSolver: solver,
    strictReactionGate: strictReactionGatePassFixture(),
    producerDeviceId: webGpuDeviceId(device),
    residentComputeManagerMode: 'direct'
  });
  const update = await runMlsMpmGridUpdateWebGpu({
    device,
    p2gGridProjection: manualP2gProjection(),
    pressureInterfaceForceRowsBuffer: pressureRowsBuffer,
    pressureInterfaceForceSolver: solver,
    pressureInterfaceGridForceAdmission: admission,
    dt: 0.25,
    readbackMode: 'no-full-readback'
  });

  assert.equal(update.pressureInterfaceGridForceAdmissionApproved, true);
  assert.equal(update.pressureInterfaceForceApplicationStatus, 'pressure-interface-grid-force-consumer-submitted-unverified');
  assert.equal(update.pressureInterfaceForceConsumerStatus, 'grid-momentum-impulse-submitted-unverified-no-full-readback');
  assert.equal(update.pressureInterfaceForceRowsBufferSubmitted, true);
  assert.equal(update.pressureInterfaceForceRowCount, 1);
});

test('WebGPU MLS-MPM grid update blocks approved pressure rows without StateManager admission', async () => {
  const device = fakeGridUpdateDevice();
  const update = await runMlsMpmGridUpdateWebGpu({
    device,
    p2gGridProjection: manualP2gProjection(),
    pressureInterfaceForceSolver: pressureInterfaceForceSolverFixture({
      forceApplicationStatus: 'apply-to-mls-mpm-grid',
      gridForceApplicationApproved: true
    }),
    dt: 0.25,
    readbackMode: 'no-full-readback'
  });

  assert.equal(update.backend, 'webgpu');
  assert.equal(update.pressureInterfaceForceApplicationStatus, 'pressure-interface-grid-force-consumer-blocked-not-approved');
  assert.equal(update.pressureInterfaceGridForceAdmissionApproved, false);
  assert.equal(update.pressureInterfaceGridForceAdmissionStatus, 'pressure-interface-grid-force-consumption-blocked');
  assert.equal(update.pressureInterfaceForceConsumerStatus, 'blocked-pressure-force-solver-not-approved-for-grid-application');
  assert.equal(update.pressureInterfaceAppliedImpulseSource, 'not-applied-solver-ready-not-approved');
  assert.equal(update.pressureInterfaceForceRowCount, 0);
  nearlyEqual(update.pressureInterfaceAppliedImpulseMagnitudeNSeconds, 0, 1e-9);
});

test('WebGPU MLS-MPM grid update records retained pressure force-row buffer submission without row readback', async () => {
  const device = fakeGridUpdateDevice();
  const pressureRowsBuffer = { label: 'ulg-worker:test:pressureInterface:forceRows' };
  const update = await runMlsMpmGridUpdateWebGpu({
    device,
    p2gGridProjection: manualP2gProjection(),
    pressureInterfaceForceRowsBuffer: pressureRowsBuffer,
    pressureInterfaceForceSolver: pressureInterfaceForceSolverFixture({
      forceApplicationStatus: 'apply-to-mls-mpm-grid',
      gridForceApplicationApproved: true,
      forceRowValues: new Float32Array(0)
    }),
    pressureInterfaceGridForceAdmission: pressureInterfaceGridForceAdmissionFixture(),
    dt: 0.25,
    readbackMode: 'no-full-readback'
  });
  const uploadedPressureForceBuffer = device.createdBuffers.find(
    (buffer) => buffer.label === 'ulg-mls-mpm-grid-update-pressure-force-rows'
  );

  assert.equal(uploadedPressureForceBuffer, undefined);
  assert.equal(update.pressureInterfaceForceApplicationStatus, 'pressure-interface-grid-force-consumer-submitted-unverified');
  assert.equal(update.pressureInterfaceForceConsumerStatus, 'grid-momentum-impulse-submitted-unverified-no-full-readback');
  assert.equal(update.pressureInterfaceForceRowCount, 1);
  assert.equal(update.pressureInterfaceForceRowsSource, 'retained-gpu-pressure-force-row-buffer');
  assert.equal(update.pressureInterfaceForceRowsBufferSubmitted, true);
  assert.equal(update.pressureInterfaceAppliedImpulseKnown, false);
  assert.equal(update.pressureInterfaceAppliedImpulseSource, 'pressure-force-row-buffer-submitted-no-full-readback');
  assert.equal(update.pressureInterfaceImpulseProofStatus, 'submitted-retained-pressure-force-row-buffer-to-gpu-grid-update-no-full-readback');
  nearlyEqual(update.pressureInterfaceAppliedImpulseMagnitudeNSeconds, 0, 1e-9);
});

test('optional MLS-MPM grid update accepts a parity-passing WebGPU result', async () => {
  const execution = await runMlsMpmGridUpdateWithOptionalWebGpu({
    p2gGridProjection: manualP2gProjection(),
    preferWebGpu: true,
    navigatorRef: webGpuNavigator(),
    async webGpuRunner(args) {
      const result = updateMlsMpmGridCpu(args);
      return { ...result, backend: 'webgpu' };
    }
  });

  assert.equal(execution.backend, 'webgpu');
  assert.equal(execution.webgpuStatus.status, 'webgpu-executed');
  assert.equal(execution.webgpuParity.schema, ULG_MLS_MPM_GPU_GRID_UPDATE_PARITY_SCHEMA);
  assert.equal(execution.webgpuParity.status, 'pass');
});

test('optional grid-update execution preserves exact surface-stress submission evidence', async () => {
  const submission = Object.freeze({
    schema: ULG_SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_SUBMISSION_SCHEMA,
    status: ULG_SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_SUBMISSION_STATUS,
    requested: true,
    submitted: true,
    dispatchCount: SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_ENTRY_POINTS.length,
    entryPoints: SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_ENTRY_POINTS
  });
  const execution = await runMlsMpmGridUpdateWithOptionalWebGpu({
    p2gGridProjection: manualP2gProjection(),
    preferWebGpu: true,
    navigatorRef: webGpuNavigator(),
    readbackMode: 'no-full-readback',
    async webGpuRunner(args) {
      const result = updateMlsMpmGridCpu(args);
      return {
        ...result,
        backend: 'webgpu',
        readbackMode: 'no-full-readback',
        phaseVolumeSurfaceStressRequested: true,
        phaseVolumeSurfaceStressSubmitted: true,
        phaseVolumeSurfaceStressSubmission: submission
      };
    }
  });

  assert.equal(execution.phaseVolumeSurfaceStressRequested, true);
  assert.equal(execution.phaseVolumeSurfaceStressSubmitted, true);
  assert.equal(execution.phaseVolumeSurfaceStressSubmission, submission);
  assert.deepEqual(
    execution.phaseVolumeSurfaceStressSubmission.entryPoints,
    SCHROEDER_PHASE_VOLUME_SURFACE_STRESS_ENTRY_POINTS
  );
});

test('optional grid-update execution forwards and preserves ambient-buoyancy submission evidence', async () => {
  const submission = Object.freeze({
    schema:
      ULG_SCHROEDER_PHASE_VOLUME_AMBIENT_BUOYANCY_SUBMISSION_SCHEMA,
    status:
      ULG_SCHROEDER_PHASE_VOLUME_AMBIENT_BUOYANCY_SUBMISSION_STATUS,
    requested: true,
    submitted: true,
    dispatchCount: 3,
    entryPoints: [
      'initialize_surface_stress',
      'validate_surface_stress',
      'commit_surface_stress'
    ],
    surfaceStressDispatchCount: 0
  });
  const execution = await runMlsMpmGridUpdateWithOptionalWebGpu({
    p2gGridProjection: manualP2gProjection(),
    preferWebGpu: true,
    navigatorRef: webGpuNavigator(),
    readbackMode: 'no-full-readback',
    phaseVolumeAmbientBuoyancyRequired: true,
    async webGpuRunner(args) {
      assert.equal(args.phaseVolumeAmbientBuoyancyRequired, true);
      const result = updateMlsMpmGridCpu(args);
      return {
        ...result,
        backend: 'webgpu',
        readbackMode: 'no-full-readback',
        phaseVolumeAmbientBuoyancyRequired: true,
        phaseVolumeAmbientBuoyancySubmitted: true,
        phaseVolumeAmbientBuoyancySubmission: submission
      };
    }
  });

  assert.equal(execution.phaseVolumeAmbientBuoyancyRequired, true);
  assert.equal(execution.phaseVolumeAmbientBuoyancySubmitted, true);
  assert.equal(execution.phaseVolumeAmbientBuoyancySubmission, submission);
  assert.equal(
    execution.phaseVolumeAmbientBuoyancySubmission.surfaceStressDispatchCount,
    0
  );
});

test('optional grid update forwards exact v4 mechanics authority and preserves resident evidence', async () => {
  const source = Object.freeze({ opaque: 'exact-v4-source-sentinel' });
  const submission = Object.freeze({
    schema: ULG_SCHROEDER_GAS_PRESSURE_BOUNDARY_SUBMISSION_SCHEMA,
    status: ULG_SCHROEDER_GAS_PRESSURE_BOUNDARY_SUBMISSION_STATUS,
    requested: true,
    submitted: true,
    entryPoints: SCHROEDER_GAS_PRESSURE_BOUNDARY_ENTRY_POINTS,
    hostQueueFenceCount: 0,
    mapAsyncCount: 0,
    hostLogicalCountReadCount: 0
  });
  const projection = {
    ...manualP2gProjection(),
    mechanicsFieldMode: 'required',
    mechanicsFieldViewEnabled: true
  };
  const execution = await runMlsMpmGridUpdateWithOptionalWebGpu({
    p2gGridProjection: projection,
    mechanicsFieldMode: 'required',
    preferWebGpu: true,
    navigatorRef: webGpuNavigator(),
    readbackMode: 'no-full-readback',
    gasPressureMechanicsAuthoritySource: source,
    gasPressureMechanicsChartId: 7,
    async webGpuRunner(args) {
      assert.equal(args.gasPressureMechanicsAuthoritySource, source);
      assert.equal(args.gasPressureMechanicsChartId, 7);
      const result = updateMlsMpmGridCpu({
        p2gGridProjection: manualP2gProjection()
      });
      return {
        ...result,
        backend: 'webgpu',
        readbackMode: 'no-full-readback',
        mechanicsFieldMode: 'required',
        mechanicsFieldViewEnabled: true,
        gasPressureBoundaryRequested: true,
        gasPressureBoundarySubmitted: true,
        gasPressureBoundarySubmission: submission
      };
    }
  });

  assert.equal(execution.gasPressureBoundaryRequested, true);
  assert.equal(execution.gasPressureBoundarySubmitted, true);
  assert.equal(execution.gasPressureBoundarySubmission, submission);
  assert.equal(execution.gasPressureBoundarySubmission.hostQueueFenceCount, 0);
});

test('optional grid update rejects exact v4 mechanics authority outside required resident mode', async () => {
  await assert.rejects(
    runMlsMpmGridUpdateWithOptionalWebGpu({
      p2gGridProjection: manualP2gProjection(),
      gasPressureMechanicsAuthoritySource: Object.freeze({ opaque: true })
    }),
    /requires mechanicsFieldMode required/
  );
});

test('optional MLS-MPM grid update rejects parity drift and keeps CPU output', async () => {
  const execution = await runMlsMpmGridUpdateWithOptionalWebGpu({
    p2gGridProjection: manualP2gProjection(),
    preferWebGpu: true,
    navigatorRef: webGpuNavigator(),
    async webGpuRunner(args) {
      const result = updateMlsMpmGridCpu(args);
      result.backend = 'webgpu';
      result.updatedGridNodes = result.updatedGridNodes.slice();
      result.updatedGridNodes[1] += 1;
      return result;
    },
    parityTolerance: 1e-8
  });

  assert.equal(execution.backend, 'cpu-reference');
  assert.equal(execution.webgpuStatus.status, 'webgpu-parity-failed');
  assert.equal(execution.webgpuParity.status, 'fail');
  assert.ok(execution.webgpuParity.maxGridAbs > 0.5);
});

test('MLS-MPM grid update parity report is explicit and non-scientific', () => {
  const cpuReference = updateMlsMpmGridCpu({ p2gGridProjection: manualP2gProjection() });
  const parity = createMlsMpmGridUpdateParityReport({
    cpuReference,
    gpuResult: { ...cpuReference, backend: 'webgpu' }
  });

  assert.equal(parity.schema, ULG_MLS_MPM_GPU_GRID_UPDATE_PARITY_SCHEMA);
  assert.equal(parity.status, 'pass');
  assert.equal(parity.scientificValidation, false);
  assert.equal(parity.sphValidation, false);
  assert.equal(parity.phaseChangeValidation, false);
  assert.equal(parity.fullPhysicsValidation, false);
});

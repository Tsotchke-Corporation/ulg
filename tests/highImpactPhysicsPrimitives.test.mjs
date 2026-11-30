import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createArchMesh,
  createBeamMesh,
  createCrucibleMesh,
  createGearMesh,
  createGripperJawMesh,
  createTorusMesh,
  parseObjMesh,
  voxelizeMeshToRigidParticles,
  voxelizeSdfToRigidParticles
} from '../src/runtime/sph/meshToRigidParticles.js';
import {
  ARTICULATED_JOINT_TYPES,
  buildArticulatedJointsBuffer,
  colorArticulatedJoints,
  registerArticulatedConstraintsModule
} from '../src/runtime/sph/articulatedConstraintsGpu.js';
import { resolveCanonicalMaterialElectromagnetics } from '../src/runtime/material/canonicalMaterialLookup.js';
import {
  deriveMieGruneisenShockParams,
  evaluateMieGruneisenImpactShock,
  evaluateMieGruneisenShockPressure
} from '../src/runtime/material/gruneisenEos.js';
import {
  buildInductionCoilSourceGrid,
  buildMaxwellMaterialVoxelGrid,
  registerMaxwellFdtdBorisPicModule
} from '../src/runtime/electromagnetism/maxwellFdtdBorisPicGpu.js';
import {
  ESHKOL_LAW_IR_PRESETS,
  compileEshkolOrJsonLawIr,
  parseSexpr,
  sampleLawIrPressureCurve
} from '../src/runtime/material/eshkolLawIrFrontend.js';
import {
  buildContinuumStudioUrlFromDynamics,
  buildMaterialDynamicsUrlFromContinuum
} from '../src/runtime/sph/dynamicsContinuumBridge.js';
import { buildStagedConfigFromPreset } from '../src/visualization/ulgSimStudioModel.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';

test('P2.1: Wavefront OBJ parser, 6 engineering meshes, and concave voxelizer preserve exact COM alignment & cavities', () => {
  const objText = `
    v -1 -1 -1
    v  1 -1 -1
    v  1  1 -1
    v -1  1 -1
    v -1 -1  1
    v  1 -1  1
    v  1  1  1
    v -1  1  1
    f 1 2 3 4
    f 5 8 7 6
    f 1 5 6 2
    f 2 6 7 3
    f 3 7 8 4
    f 4 8 5 1
  `;
  const parsed = parseObjMesh(objText);
  assert.ok(parsed.vertices.length >= 24 * 6, 'Parsed OBJ box should emit interleaved pos+normal vertices');
  assert.equal(parsed.indexCount, 36, 'Cube OBJ must triangulate 6 quads into 12 triangles (36 indices)');

  for (const [name, mesh] of [
    ['Gear', createGearMesh()],
    ['Torus', createTorusMesh()],
    ['GripperJaw', createGripperJawMesh()],
    ['Crucible', createCrucibleMesh()],
    ['Beam', createBeamMesh()],
    ['Arch', createArchMesh()]
  ]) {
    assert.ok(mesh.vertices.length >= 24, `${name} should have valid vertices`);
    assert.ok(mesh.indices.length >= 12, `${name} should have valid triangle indices`);
    const vox = voxelizeMeshToRigidParticles({ mesh, particleRadius: 0.14, material: 'Fe' });
    assert.ok(vox.particles.length >= 8, `${name} should voxelize into solid rigid particles`);
    // Verify exact COM alignment residual < 1e-4
    let cx = 0, cy = 0, cz = 0;
    for (const p of vox.particles) {
      cx += p.localPos[0];
      cy += p.localPos[1];
      cz += p.localPos[2];
    }
    const comRes = Math.hypot(cx / vox.particles.length, cy / vox.particles.length, cz / vox.particles.length);
    assert.ok(comRes < 1e-4, `${name} COM residual (${comRes}) must be < 1e-4`);
  }

  // Verify concave Torus center hole stays genuinely hollow!
  const torusVox = voxelizeMeshToRigidParticles({
    mesh: createTorusMesh({ majorRadius: 1.0, minorRadius: 0.30 }),
    particleRadius: 0.14,
    material: 'Cu'
  });
  let centerHits = 0;
  for (const p of torusVox.particles) {
    const r = Math.hypot(p.localPos[0], p.localPos[2]);
    if (r < 0.32) centerHits += 1;
  }
  assert.equal(centerHits, 0, 'Concave Torus hole must have zero interior particles');

  // Verify SDF voxelizer produces solid particles for hollow sphere shell
  const sdfShell = voxelizeSdfToRigidParticles({
    sdfFn: (x, y, z) => Math.abs(Math.hypot(x, y, z) - 0.75) - 0.16,
    boundsMin: [-1, -1, -1],
    boundsMax: [1, 1, 1],
    particleRadius: 0.16
  });
  assert.ok(sdfShell.particles.length >= 16);
});

test('P2.1: Articulated GPU joint graph coloring is strictly race-free and registers on SimulationModuleRegistry', () => {
  const joints = [
    { type: ARTICULATED_JOINT_TYPES.REVOLUTE_HINGE, bodyA: 0, bodyB: 1, anchorA: [0, 0, 0], anchorB: [0, 0, 0], axisA: [0, 0, 1], axisB: [0, 0, 1], motorTargetVel: 3.0, motorMaxTorque: 8.0 },
    { type: ARTICULATED_JOINT_TYPES.PRISMATIC_SLIDER, bodyA: 1, bodyB: 2, anchorA: [0, 0, 0], anchorB: [0, 0, 0], axisA: [1, 0, 0], axisB: [1, 0, 0] },
    { type: ARTICULATED_JOINT_TYPES.BALL_SOCKET, bodyA: 2, bodyB: 0, anchorA: [0, 0, 0], anchorB: [0, 0, 0] },
    { type: ARTICULATED_JOINT_TYPES.SPRING_DAMPER, bodyA: 3, bodyB: 4, anchorA: [0, 0, 0], anchorB: [0, 0, 0], restLength: 1.0 }
  ];
  const { colors, colorCount } = colorArticulatedJoints(joints);
  assert.ok(colorCount >= 3, 'Triangle of 3 joints on bodies (0,1,2) requires at least 3 race-free color batches');
  const batchesByColor = new Map();
  for (let i = 0; i < joints.length; i += 1) {
    const c = colors[i];
    if (!batchesByColor.has(c)) batchesByColor.set(c, []);
    batchesByColor.get(c).push(joints[i]);
  }
  for (const batch of batchesByColor.values()) {
    const usedBodies = new Set();
    for (const j of batch) {
      if (j.bodyA >= 0) {
        assert.equal(usedBodies.has(j.bodyA), false, `Body ${j.bodyA} duplicated in parallel batch!`);
        usedBodies.add(j.bodyA);
      }
      if (j.bodyB >= 0) {
        assert.equal(usedBodies.has(j.bodyB), false, `Body ${j.bodyB} duplicated in parallel batch!`);
        usedBodies.add(j.bodyB);
      }
    }
  }
  const packed = buildArticulatedJointsBuffer(joints);
  assert.equal(packed.count, 4);
  assert.equal(packed.data.byteLength, 4 * 96);

  const reg = createSimulationModuleRegistry();
  const desc = registerArticulatedConstraintsModule(reg);
  assert.ok(desc);
  assert.equal(reg.hasModule('articulated-rigid-joints@1'), true);
});

test('P2.2 & P2.3: Gate 1-2 electromagnetics, Mie-Gruneisen shock scaling, and Maxwell FDTD grid builders', () => {
  const cuEm = resolveCanonicalMaterialElectromagnetics('Cu', { freqHz: 25000, temperatureK: 300 });
  const sio2Em = resolveCanonicalMaterialElectromagnetics('SiO2', { freqHz: 25000, temperatureK: 300 });
  const feCold = resolveCanonicalMaterialElectromagnetics('Fe', { freqHz: 25000, temperatureK: 300 });
  const feHot = resolveCanonicalMaterialElectromagnetics('Fe', { freqHz: 25000, temperatureK: 1300 });

  assert.ok(cuEm.electricalConductivitySPerM > 1e6, `Cu must be high-conductivity metal, got ${cuEm.electricalConductivitySPerM}`);
  assert.ok(sio2Em.electricalConductivitySPerM < 1e-2, `SiO2 must be dielectric insulator, got ${sio2Em.electricalConductivitySPerM}`);
  assert.ok(cuEm.skinDepthM > 1e-5 && cuEm.skinDepthM < 1e-2, `Cu 25kHz skin depth should be ~0.4 mm, got ${cuEm.skinDepthM}`);
  assert.ok(feCold.magneticSusceptibilitySi > feHot.magneticSusceptibilitySi * 5, 'Fe ferromagnetic susceptibility must collapse above Curie temperature T_C');

  // Mie-Gruneisen shock EOS & planetary impact scaling
  const feShock = deriveMieGruneisenShockParams({ densityKgPerM3: 7874, bulkModulusPa: 1.7e11, isMetal: true });
  const pComp = evaluateMieGruneisenShockPressure({ ...feShock, rho: 10200, deltaInternalEnergyJKg: 1.8e6 });
  const pExp = evaluateMieGruneisenShockPressure({ ...feShock, rho: 7500, spallLimitPa: 0 });
  assert.ok(pComp.pressurePa > 1e9, 'Compressed Mie-Gruneisen shock pressure must exceed GPa scale');
  assert.equal(pExp.pressurePa, 0, 'Expanded density must clamp tensile shock pressure cleanly to 0');

  const moonCrater = evaluateMieGruneisenImpactShock({
    impactorMat: { rhoSolid: 7874, bulkModulusPa: 1.7e11, isMetal: true },
    targetMat: { rhoSolid: 2650, bulkModulusPa: 3.7e10, isMetal: false },
    impactSpeedMS: 12000,
    impactorMassKg: 40000,
    gravityMS2: 1.62
  });
  const earthCrater = evaluateMieGruneisenImpactShock({
    impactorMat: { rhoSolid: 7874, bulkModulusPa: 1.7e11, isMetal: true },
    targetMat: { rhoSolid: 2650, bulkModulusPa: 3.7e10, isMetal: false },
    impactSpeedMS: 12000,
    impactorMassKg: 40000,
    gravityMS2: 9.81
  });
  assert.ok(moonCrater.craterRadiusM > earthCrater.craterRadiusM, 'Lower planetary gravity must excavate a larger crater');
  assert.ok(moonCrater.peakShockGPa > 10, `Hypervelocity 12 km/s shock must reach >10 GPa, got ${moonCrater.peakShockGPa}`);

  // 3D Maxwell FDTD material & coil grids + module registration
  const matGrid = buildMaxwellMaterialVoxelGrid({ nx: 16, ny: 16, nz: 16, objects: [{ materialKey: 'Cu', kind: 'sphere', center: [8, 8, 8], radius: 3 }] });
  assert.equal(matGrid.data.length, 16 * 16 * 16 * 4);
  const coilGrid = buildInductionCoilSourceGrid({ nx: 16, ny: 16, nz: 16, currentAmp: 1200 });
  assert.equal(coilGrid.length, 16 * 16 * 16 * 4);
  let coilEnergy = 0;
  for (let i = 0; i < coilGrid.length; i += 4) coilEnergy += Math.hypot(coilGrid[i], coilGrid[i + 1], coilGrid[i + 2]);
  assert.ok(coilEnergy > 0, 'Induction coil source grid must deposit non-zero azimuthal current J');

  const reg = createSimulationModuleRegistry();
  registerMaxwellFdtdBorisPicModule(reg);
  assert.equal(reg.hasModule('maxwell-fdtd-boris-pic@1'), true);
});

test('P2.4: Browser Eshkol S-expr & JSON Law-IR frontend compiles to WGSL with exact symbolic AD & rejects forbidden ops', () => {
  assert.ok(ESHKOL_LAW_IR_PRESETS.length >= 4);
  for (const preset of ESHKOL_LAW_IR_PRESETS) {
    const res = compileEshkolOrJsonLawIr(preset.source);
    assert.ok(res.compiled?.wgsl?.includes('@compute'), `Preset ${preset.id} must emit valid WGSL`);
    assert.ok(res.derivativeSexpr && res.derivativeSexpr.length > 0, `Preset ${preset.id} must emit symbolic AD dP/dJ`);
    const curve = sampleLawIrPressureCurve(res);
    assert.ok(curve.length >= 20);
    assert.ok(curve[0].pGaugePa > 0, `Preset ${preset.id} must produce positive compression pressure at J=0.72`);
  }

  // Exact S-expr parser & symbolic AD check
  const parsed = parseSexpr('(* k0 (pow (- 1.0 j) 2.0))');
  assert.ok(Array.isArray(parsed) && parsed[0] === '*');
  const custom = compileEshkolOrJsonLawIr('(* k0 (- (/ 1.0 j) 1.0))');
  assert.ok(custom.derivativeSexpr && custom.derivativeSexpr.length > 2);

  // Forbidden non-GPU op rejection
  assert.throws(() => compileEshkolOrJsonLawIr('(lambda (x) (eval x))'), /Forbidden|Unsupported/i);
});

test('P2.5: First-Class Air (air3) is default-ON on atmospheric Studio presets & Dynamics <-> Studio bridge round-trips', () => {
  for (const presetId of ['water-cycle', 'sodium-water']) {
    const cfg = buildStagedConfigFromPreset(presetId);
    assert.equal(cfg.environment.mode, 'air', `${presetId} must default to First-Class Air`);
    assert.equal(cfg.environment.airHierarchyLevels, 3, `${presetId} must default to 3-level air3`);
    assert.ok(cfg.environment.nucleiPerCm3 >= 0, `${presetId} must report finite nucleation density`);
  }
  const ironCfg = buildStagedConfigFromPreset('iron-ice-quench');
  assert.equal(ironCfg.environment.mode, 'vacuum', 'iron-ice-quench retains its canonical 0.5 ms vacuum reference default');
  const rtCfg = buildStagedConfigFromPreset('water-realtime');
  assert.equal(rtCfg.environment.mode, 'vacuum', 'water-realtime must remain Tier-0 bulk substrate');

  const studioUrl = buildContinuumStudioUrlFromDynamics({
    presetId: 'em-induction-forge',
    materials: ['Fe', 'H2O'],
    floorTempK: 340,
    ceilingTempK: 200,
    initialFluidPool: true
  });
  assert.ok(studioUrl.includes('studio=1'));
  const spStudio = new URL(studioUrl, 'https://localhost/').searchParams;
  assert.equal(spStudio.get('env'), 'air');
  assert.equal(spStudio.get('airLevels'), '3');
  assert.equal(spStudio.get('from'), 'dynamics');

  const dynUrl = buildMaterialDynamicsUrlFromContinuum(buildStagedConfigFromPreset('iron-ice-quench'));
  assert.ok(dynUrl.includes('dynamics.html'));
  const spDyn = new URL(dynUrl, 'https://localhost/').searchParams;
  assert.equal(spDyn.get('from'), 'studio');
  assert.ok(spDyn.get('mats').includes('H2O') && spDyn.get('mats').includes('Fe'));
});

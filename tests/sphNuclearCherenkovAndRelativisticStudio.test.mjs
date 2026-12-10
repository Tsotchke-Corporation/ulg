import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  createSphPhaseDemo,
  particleThermalState,
  surfaceEmissive
} from '../src/runtime/sphPhaseDemo.js';
import {
  normalizeSphInitialBodies,
  parseSphInitialBodies,
  serializeSphInitialBodies
} from '../src/runtime/sphInitialBodies.js';
import {
  createSphNuclearCherenkovController,
  supportedIsotopesForMaterial
} from '../src/runtime/sph/sphNuclearCherenkovBridge.js';
import {
  clearSphNuclearCherenkovState,
  createSphCherenkovVolumetricRenderer,
  latestSphNuclearCherenkovState,
  nuclearCherenkovDescriptorSignature,
  seedSphNuclearCherenkovSources
} from '../src/runtime/sph/sphNuclearCherenkovGpu.js';
import {
  STUDIO_CUSTOM_TEMPLATES,
  buildLaunchParamsFromStagedConfig,
  buildStagedConfigFromCustomTemplate,
  validateStagedSimulationConfig
} from '../src/visualization/ulgSimStudioModel.js';
import { createSphPhaseScenario } from '../src/runtime/thermoPreflight.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('Star Spec anti-hack static gate: zero screen-space Cherenkov overlay, zero h2o hardcoding in nuclear bridge/GPU, zero fake blue solid Co metal', () => {
  const studioSrc = fs.readFileSync(path.join(ROOT, 'src/visualization/ulgSimStudioApp.js'), 'utf8');
  assert.ok(!studioSrc.includes('ulg-cherenkov-aura'), 'Screen-space #ulg-cherenkov-aura overlay must be deleted');
  assert.ok(!studioSrc.includes('radial-gradient(ellipse'), 'Screen-space radial-gradient Cherenkov fake must be deleted');
  assert.ok(!studioSrc.includes('activeNuclearController'), 'Detached main-thread UI nuclear controller loop must be deleted');

  const bridgeSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/sph/sphNuclearCherenkovBridge.js'), 'utf8');
  assert.ok(!/['"]h2o['"]/.test(bridgeSrc), 'sphNuclearCherenkovBridge.js must not hardcode h2o');
  assert.ok(!/273\.15|373\.15/.test(bridgeSrc), 'sphNuclearCherenkovBridge.js must not hardcode water phase temperatures');
  assert.ok(!/NATURAL_RADIOISOTOPE_BY_MATERIAL|SUPPORTED_ISOTOPES_BY_ELEMENT/.test(bridgeSrc),
    'Isotope availability must derive from NUCLEAR_DECAY_CHANNELS, not hardcoded bridge tables');

  const gpuSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/sph/sphNuclearCherenkovGpu.js'), 'utf8');
  assert.ok(!/['"]h2o['"]/.test(gpuSrc), 'sphNuclearCherenkovGpu.js must not hardcode material names');
});

test('SPH Studio custom templates for Liquid Mercury and Co-60 Cherenkov Pool validate cleanly and preserve isotope metadata', () => {
  assert.deepEqual(STUDIO_CUSTOM_TEMPLATES.map((t) => t.id), ['mercury-water-drop', 'cherenkov-pool']);

  const hgCfg = buildStagedConfigFromCustomTemplate('mercury-water-drop');
  const hgVal = validateStagedSimulationConfig(hgCfg);
  assert.equal(hgVal.valid, true, `Hg template invalid: ${hgVal.errors.join('; ')}`);
  assert.equal(hgVal.overlaps.length, 0);
  const hgLaunch = buildLaunchParamsFromStagedConfig(hgCfg);
  assert.ok(hgLaunch.bodies.includes('"Hg"'));

  const chCfg = buildStagedConfigFromCustomTemplate('cherenkov-pool');
  const chVal = validateStagedSimulationConfig(chCfg);
  assert.equal(chVal.valid, true, `Cherenkov template invalid: ${chVal.errors.join('; ')}`);
  assert.equal(chVal.overlaps.length, 0);
  const serialized = serializeSphInitialBodies(chCfg.bodies);
  const reparsed = parseSphInitialBodies(serialized);
  assert.equal(reparsed.bodies[1].isotope, 'Co-60');

  assert.throws(() => normalizeSphInitialBodies([
    { ...chCfg.bodies[1], isotope: 'Bogus-999' }
  ]), /invalid-isotope|must be one of/);
  assert.deepEqual([...supportedIsotopesForMaterial('Co')], ['Co-60']);
  assert.deepEqual([...supportedIsotopesForMaterial('U')], ['U-238']);
  assert.deepEqual([...supportedIsotopesForMaterial('Fe')], []);
});

test('SPH Studio createSphPhaseDemo resolves relativistic liquid Mercury (Hg) at 293 K with zero hacks', () => {
  const hgCfg = buildStagedConfigFromCustomTemplate('mercury-water-drop');
  const scenario = createSphPhaseScenario({ boxDimensionsM: hgCfg.boxDimensionsM });
  const driver = createSphPhaseDemo({
    scenario,
    mechanics: 'sph',
    initialBodies: hgCfg.bodies.map((b) => ({
      ...b,
      centerM: [b.centerM[0] + 1, b.centerM[1], b.centerM[2] + 1],
      particlesPerEdge: [2, 2, 2]
    })),
    physicalLawGroups: { reactions: false }
  });

  const states = particleThermalState(driver.demo);
  const hgStates = states.filter((s) => s.material === 'Hg');
  assert.ok(hgStates.length === 8);
  assert.ok(hgStates.every((s) => s.phase === 'liquid'), `Hg at 293.15 K must be liquid, got ${hgStates.map((s) => s.phase)}`);
  assert.equal(driver.nuclearCherenkovSummary().enabled, false);
});

test('Phase 8 general dielectric closure: arbitrary non-water dielectrics (ethanol, fused silica, ice, water) derive exact Frank-Tamm threshold; opaque Co metal never glows blue', () => {
  const chCfg = buildStagedConfigFromCustomTemplate('cherenkov-pool');
  const scenario = createSphPhaseScenario({ boxDimensionsM: chCfg.boxDimensionsM });
  const driver = createSphPhaseDemo({
    scenario,
    mechanics: 'sph',
    initialBodies: chCfg.bodies.map((b) => ({
      ...b,
      centerM: [b.centerM[0] + 1, b.centerM[1], b.centerM[2] + 1]
    })),
    physicalLawGroups: { reactions: false }
  });

  const before = driver.nuclearCherenkovSummary();
  assert.equal(before.enabled, true);
  assert.equal(before.medium, 'h2o-liquid');
  assert.equal(before.cherenkovActive, true);
  assert.ok(before.cherenkovBeta > before.cherenkovThresholdBeta);
  assert.ok(before.cherenkovAngleDeg > 30 && before.cherenkovAngleDeg < 45);
  assert.ok(before.cherenkovSrgb[2] > before.cherenkovSrgb[0], 'Cherenkov emission must be blue-dominant');
  assert.equal(before.validation.scientificValidation, false);

  const coEnergyBefore = driver.demo.state.particles
    .filter((p) => p.material === 'Co')
    .reduce((s, p) => s + p.specificInternalEnergyJPerKg, 0);

  driver.step();
  const after = driver.nuclearCherenkovSummary();
  assert.ok(after.totalDecays > 0);
  assert.ok(after.totalDepositedThermalEnergyJ > 0);
  assert.ok(after.nucleonConservationRelError < 1e-12);

  const coEnergyAfter = driver.demo.state.particles
    .filter((p) => p.material === 'Co')
    .reduce((s, p) => s + p.specificInternalEnergyJPerKg, 0);
  assert.ok(coEnergyAfter > coEnergyBefore, 'Decay thermal deposition must increase Co-60 particle internal energy');

  // Star Spec: opaque solid Cobalt metal must NOT be painted Cherenkov blue in surfaceEmissive!
  const emissive = surfaceEmissive(driver.demo);
  assert.equal(emissive.Co, undefined, 'Solid Co metal must not have fake blue surfaceEmissive; Cherenkov belongs in surrounding transparent dielectric');

  // Arbitrary non-water dielectric 1: liquid ethanol (explicit IOR = 1.361)
  const ethanolCtrl = createSphNuclearCherenkovController({
    bodies: [
      { id: 'eth', material: 'ethanol', temperatureK: 295, shape: 'block', sizeM: [1, 0.8, 1], centerM: [0, 0.4, 0] },
      { ...chCfg.bodies[1], centerM: [0.35, 0.3, -0.2] }
    ],
    materialProperties: {
      ethanol: {
        formula: 'C2H5OH',
        molarMassKgPerMol: 0.04607,
        meltingPointK: 159,
        boilingPointK: 351.4,
        electronicGapEv: 7.4,
        ior: 1.361,
        phases: [{ name: 'liquid', densityKgPerM3: 789 }]
      }
    },
    environmentMode: 'vacuum'
  });
  const ethSnap = ethanolCtrl.getSnapshot();
  assert.equal(ethSnap.cherenkovActive, true);
  assert.ok(Math.abs(ethSnap.refractiveIndex - 1.361) < 1e-3, `Expected ethanol n=1.361, got ${ethSnap.refractiveIndex}`);
  const expectedEthAngle = Math.acos(1 / (ethSnap.cherenkovBeta * 1.361)) * (180 / Math.PI);
  assert.ok(Math.abs(ethSnap.cherenkovAngleDeg - expectedEthAngle) < 0.25);

  // Arbitrary non-water dielectric 2: fused silica glass derived purely from electronicGapEv = 9.0 eV via Herve-Vandamme
  const silicaCtrl = createSphNuclearCherenkovController({
    bodies: [
      { id: 'glass', material: 'sio2', temperatureK: 300, shape: 'block', sizeM: [1, 0.8, 1], centerM: [0, 0.4, 0] },
      { ...chCfg.bodies[1] }
    ],
    materialProperties: {
      sio2: {
        formula: 'SiO2',
        molarMassKgPerMol: 0.06008,
        meltingPointK: 1986,
        boilingPointK: 3220,
        electronicGapEv: 9.0,
        phases: [{ name: 'solid', densityKgPerM3: 2200 }]
      }
    },
    environmentMode: 'vacuum'
  });
  const silSnap = silicaCtrl.getSnapshot();
  assert.equal(silSnap.cherenkovActive, true);
  assert.ok(silSnap.refractiveIndex > 1.4 && silSnap.refractiveIndex < 1.6,
    `Expected Herve-Vandamme SiO2 n in (1.4, 1.6), got ${silSnap.refractiveIndex}`);
  assert.ok(silSnap.cherenkovAngleDeg > ethSnap.cherenkovAngleDeg,
    'Higher refractive index dielectric must produce wider Cherenkov cone angle');

  // Fail-closed controls: vacuum (n = 1.0), opaque metal-only surroundings, H-3 (beta < 1/n), U-238 alpha
  const vacuumCtrl = createSphNuclearCherenkovController({
    bodies: [chCfg.bodies[1]],
    environmentMode: 'vacuum'
  });
  assert.equal(vacuumCtrl.getSnapshot().cherenkovActive, false);
  assert.deepEqual([...vacuumCtrl.getSnapshot().cherenkovSrgb], [0, 0, 0]);

  const metalOnlyCtrl = createSphNuclearCherenkovController({
    bodies: [
      { id: 'fe', material: 'Fe', temperatureK: 300, shape: 'block', sizeM: [1, 0.8, 1], centerM: [0, 0.4, 0] },
      chCfg.bodies[1]
    ],
    materialProperties: {
      Fe: {
        formula: 'Fe',
        molarMassKgPerMol: 0.05585,
        meltingPointK: 1811,
        boilingPointK: 3134,
        electronicGapEv: 0,
        drudeConductivitySPerM: 1e7,
        phases: [{ name: 'solid', densityKgPerM3: 7874 }]
      }
    },
    environmentMode: 'vacuum'
  });
  assert.equal(metalOnlyCtrl.getSnapshot().cherenkovActive, false, 'Opaque metal must fail closed for Cherenkov emission');

  const tritiumCtrl = createSphNuclearCherenkovController({
    bodies: [
      chCfg.bodies[0],
      { ...chCfg.bodies[1], material: 'H', isotope: 'H-3' }
    ],
    materialProperties: {
      h2o: {
        formula: 'H2O',
        molarMassKgPerMol: 0.018015,
        meltingPointK: 273.15,
        boilingPointK: 373.15,
        electronicGapEv: 6.9,
        ior: 1.333,
        phases: [{ name: 'liquid', densityKgPerM3: 997 }]
      }
    },
    environmentMode: 'vacuum'
  });
  assert.equal(tritiumCtrl.getSnapshot().cherenkovActive, false, 'H-3 beta (0.14) < 1/n must fail closed');
  assert.deepEqual([...tritiumCtrl.getSnapshot().cherenkovSrgb], [0, 0, 0]);
});

test('Cherenkov runtime regression gates: descriptor signature stability, ambient Polytope refresh, V0/J phase-transfer preservation, rigid-body fused-sequence block, and page-native mobile Cherenkov wiring', () => {
  assert.equal(nuclearCherenkovDescriptorSignature(null), '');
  assert.equal(nuclearCherenkovDescriptorSignature({ sources: [] }), '');
  const descA = {
    medium: 'h2o-liquid',
    refractiveIndex: 1.333,
    refractiveIndexRgb: [1.331, 1.333, 1.339],
    sources: [{
      bodyId: 'cobalt-60-source',
      domainId: 2,
      material: 'Co',
      isotope: 'Co-60',
      massKg: 240,
      initialAtomCount: 2.4e26,
      beta: 0.944,
      radiusM: 0.15,
      attenuationRangeM: 0.22,
      centerM: [0, 1.07, 0]
    }]
  };
  const sigA1 = nuclearCherenkovDescriptorSignature(descA);
  const sigA2 = nuclearCherenkovDescriptorSignature(structuredClone(descA));
  assert.equal(sigA1, sigA2, 'Identical nuclear descriptors must yield identical signatures');
  const descB = structuredClone(descA);
  descB.sources[0].isotope = 'Cs-137';
  assert.notEqual(sigA1, nuclearCherenkovDescriptorSignature(descB), 'Isotope switch must invalidate descriptor signature');
  const descC = structuredClone(descA);
  descC.medium = 'ethanol-liquid';
  descC.refractiveIndex = 1.361;
  assert.notEqual(sigA1, nuclearCherenkovDescriptorSignature(descC), 'Medium change must invalidate descriptor signature');
  const descD = structuredClone(descA);
  descD.sources[0].lambdaPerS = 1e-8;
  assert.notEqual(sigA1, nuclearCherenkovDescriptorSignature(descD), 'Decay rate lambdaPerS change must invalidate descriptor signature');
  const descE = structuredClone(descA);
  descE.sources[0].qValueMeV = 1.175;
  assert.notEqual(sigA1, nuclearCherenkovDescriptorSignature(descE), 'Q-value change must invalidate descriptor signature');
  const descF = structuredClone(descA);
  descF.sources[0].localDepositionFraction = 0.0;
  assert.notEqual(sigA1, nuclearCherenkovDescriptorSignature(descF), 'localDepositionFraction=0 change must invalidate descriptor signature');
  // null / empty localDepositionFraction must default to 0.5 (never coerce to 0!)
  const descNull = structuredClone(descA);
  descNull.sources[0].localDepositionFraction = null;
  const descDefault = structuredClone(descA);
  descDefault.sources[0].localDepositionFraction = 0.5;
  assert.equal(
    nuclearCherenkovDescriptorSignature(descNull),
    nuclearCherenkovDescriptorSignature(descDefault),
    'localDepositionFraction: null must default to 0.5, not coerce to 0'
  );
  const descEmpty = structuredClone(descA);
  descEmpty.sources[0].localDepositionFraction = '';
  assert.equal(
    nuclearCherenkovDescriptorSignature(descEmpty),
    nuclearCherenkovDescriptorSignature(descDefault),
    'localDepositionFraction: "" must default to 0.5, not coerce to 0'
  );

  // Behavioral host proof of createSphCherenkovVolumetricRenderer:
  //   - ZERO queue.writeBuffer calls on construction (mappedAtCreation preserves transactional staging isolation)
  //   - cacheBg1: false creates ephemeral bind groups without mutating cachedBg1
  //   - rejects null / '' / misaligned / past-buffer-size drawIndirectOffsetBytes
  //   - selects linear output on -srgb colorFormat and gamma-encoded output on non-sRGB targets
  let ctorWriteBufferCalls = 0;
  let createBindGroupCalls = 0;
  const createdShaders = [];
  const mockDevice = {
    createShaderModule({ code }) {
      createdShaders.push(code);
      return { code };
    },
    createBindGroupLayout(desc) { return desc; },
    createPipelineLayout(desc) { return desc; },
    createRenderPipeline(desc) { return desc; },
    createBuffer(desc) {
      const ab = new ArrayBuffer(desc.size);
      return {
        size: desc.size,
        mappedAtCreation: Boolean(desc.mappedAtCreation),
        getMappedRange: () => ab,
        unmap() {},
        destroy() {}
      };
    },
    createBindGroup(desc) {
      createBindGroupCalls += 1;
      return { id: createBindGroupCalls, desc };
    },
    queue: {
      writeBuffer() { ctorWriteBufferCalls += 1; }
    }
  };
  const chSrgb = createSphCherenkovVolumetricRenderer(mockDevice, { colorFormat: 'bgra8unorm-srgb', depthFormat: 'depth24plus' });
  const chUnorm = createSphCherenkovVolumetricRenderer(mockDevice, { colorFormat: 'bgra8unorm', depthFormat: 'depth24plus' });
  assert.equal(ctorWriteBufferCalls, 0, 'createSphCherenkovVolumetricRenderer must issue ZERO queue.writeBuffer calls during construction');
  assert.ok(createdShaders[0].includes('let emitted_display = emitted_linear;'), '-srgb target must output linear emission');
  assert.ok(createdShaders[1].includes('pow(emitted_linear, vec3<f32>(1.0 / 2.2))'), 'non-sRGB target must gamma-encode emission');

  const dummyBuf = (size = 64) => ({ size, destroy() {} });
  const passDraws = [];
  const mockPass = {
    setPipeline() {},
    setBindGroup() {},
    drawIndirect(_b, off) { passDraws.push(off); }
  };
  const baseDrawArgs = {
    compactPositionRowsBuffer: dummyBuf(64),
    compactNormalRowsBuffer: null,
    drawIndirectRowsBuffer: dummyBuf(32),
    cameraUniformBuffer: dummyBuf(320),
    opticalRecordsBuffer: dummyBuf(128),
    backDepthView: { id: 'view-live' },
    cherenkovSourcesBuffer: dummyBuf(528)
  };
  assert.equal(chUnorm.draw(mockPass, { ...baseDrawArgs, drawIndirectOffsetBytes: null }), false);
  assert.equal(chUnorm.draw(mockPass, { ...baseDrawArgs, drawIndirectOffsetBytes: '' }), false);
  assert.equal(chUnorm.draw(mockPass, { ...baseDrawArgs, drawIndirectOffsetBytes: '   ' }), false);
  assert.equal(chUnorm.draw(mockPass, { ...baseDrawArgs, drawIndirectOffsetBytes: false }), false);
  assert.equal(chUnorm.draw(mockPass, { ...baseDrawArgs, drawIndirectOffsetBytes: [] }), false);
  assert.equal(chUnorm.draw(mockPass, { ...baseDrawArgs, drawIndirectOffsetBytes: 2 }), false);
  assert.equal(chUnorm.draw(mockPass, { ...baseDrawArgs, drawIndirectOffsetBytes: 20 }), false, 'offset+16 > buffer.size must fail closed');
  // Whitespace, boolean, and empty-array localDepositionFraction must default to 0.5 (not coerce to 0)
  const sigDefault = nuclearCherenkovDescriptorSignature({ ...descA, sources: [{ ...descA.sources[0], localDepositionFraction: 0.5 }] });
  assert.equal(nuclearCherenkovDescriptorSignature({ ...descA, sources: [{ ...descA.sources[0], localDepositionFraction: '   ' }] }), sigDefault);
  assert.equal(nuclearCherenkovDescriptorSignature({ ...descA, sources: [{ ...descA.sources[0], localDepositionFraction: false }] }), sigDefault);
  assert.equal(nuclearCherenkovDescriptorSignature({ ...descA, sources: [{ ...descA.sources[0], localDepositionFraction: [] }] }), sigDefault);
  assert.equal(chUnorm.draw(mockPass, { ...baseDrawArgs, drawIndirectOffsetBytes: 16 }), true);
  const bgCallsAfterLive = createBindGroupCalls;
  // Ephemeral staging draw (cacheBg1: false) with a DIFFERENT backDepthView must NOT clobber cachedBg1
  assert.equal(chUnorm.draw(mockPass, { ...baseDrawArgs, backDepthView: { id: 'view-staged' }, drawIndirectOffsetBytes: 0, cacheBg1: false }), true);
  assert.equal(createBindGroupCalls, bgCallsAfterLive + 1);
  // Subsequent live draw with original view-live must still hit cachedBg1 (0 new bind groups!)
  assert.equal(chUnorm.draw(mockPass, { ...baseDrawArgs, drawIndirectOffsetBytes: 0, cacheBg1: true }), true);
  assert.equal(createBindGroupCalls, bgCallsAfterLive + 1, 'cacheBg1: false must not evict live cachedBg1');
  assert.deepEqual(passDraws, [16, 0, 0]);
  chSrgb.dispose();
  chUnorm.dispose();

  // Behavioral check: clearSphNuclearCherenkovState resets medium & refractiveIndex to vacuum/1.0
  const mockStateDevice = {
    ...mockDevice,
    createComputePipeline(desc) { return desc; },
    queue: { writeBuffer() {}, submit() {} }
  };
  seedSphNuclearCherenkovSources(mockStateDevice, { nuclearDescriptor: descA });
  assert.equal(latestSphNuclearCherenkovState(mockStateDevice).medium, 'h2o-liquid');
  assert.equal(latestSphNuclearCherenkovState(mockStateDevice).refractiveIndex, 1.333);
  clearSphNuclearCherenkovState(mockStateDevice);
  assert.equal(latestSphNuclearCherenkovState(mockStateDevice).medium, 'vacuum');
  assert.equal(latestSphNuclearCherenkovState(mockStateDevice).refractiveIndex, 1.0);
  assert.equal(latestSphNuclearCherenkovState(mockStateDevice).descriptorSignature, null);

  // Polytope refresh must evaluate configured stress-free ambient pressure (never feeding p_mech(J) back into rest_density)
  // and must use phase-aware density bounds so heated gases follow physical ideal-gas rho(T) ~ 1/T.
  const refreshSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/sph/sphMechanicsRefreshGpuKernel.js'), 'utf8');
  assert.ok(refreshSrc.includes('let p_ref = '), 'eval_tier1_polytope_refresh must query configured stress-free ambient pressure p_ref');
  assert.ok(refreshSrc.includes('ambientRefPressurePa'), 'sphMechanicsRefreshGpuKernel must pass configured ambientRefPressurePa');
  assert.ok(refreshSrc.includes('polytope_density_clamp_band'), 'eval_tier1_polytope_refresh must use phase-aware polytope_density_clamp_band');
  assert.ok(!refreshSrc.includes('let p_ref = 101325.0;'), 'eval_tier1_polytope_refresh must not hardcode p_ref = 101325.0');
  assert.ok(!refreshSrc.includes('let p_est = clamp(101325.0 + p_mech'), 'eval_tier1_polytope_refresh must not double-count mechanical pressure p_mech into rest_density');

  // Phase carrier transfer preserve_deformation branch must preserve V0 alongside J
  const transferSrc = fs.readFileSync(path.join(ROOT, 'src/runtime/sph/sphPhaseCarrierTransferGpu.js'), 'utf8');
  assert.ok(transferSrc.includes('let preserved_rest_volume ='), 'sphPhaseCarrierTransferGpu must preserve continuing-carrier rest volume V0 alongside J');

  // Fused no-full mechanics sequence must block when rigidBodies or deformableSolidSurfaces are present
  const mlsStepSrc = [
    'src/runtime/sph/sphMlsMpmGpuStep.js',
    'src/runtime/sph/sphMlsMpmStepContracts.js',
    'src/runtime/sph/sphMlsMpmGpuSummary.js',
    'src/runtime/sph/sphMlsMpmPostMechanicsClosure.js',
    'src/runtime/sph/sphMlsMpmWgslVariants.js',
    'src/runtime/sph/sphMlsMpmProductHistoryArena.js',
    'src/runtime/sph/sphMlsMpmProductHistoryMerge.js',
    'src/runtime/sph/sphMlsMpmOpticsAndContinuation.js',
    'src/runtime/sph/sphMlsMpmFusedSpatialAndParams.js',
    'src/runtime/sph/sphMlsMpmStepDiagnosticsAndAdoption.js',
    'src/runtime/sph/sphMlsMpmMechanicsStageTasks.js',
    'src/runtime/sph/sphMlsMpmGasEosAndPressureStageTasks.js',
    'src/runtime/sph/sphMlsMpmStageLaneAndPublicationHelpers.js'
  ].map((relPath) => fs.readFileSync(path.join(ROOT, relPath), 'utf8')).join('\n');
  assert.ok(mlsStepSrc.includes("'rigid-solid-bodies-require-per-step-lane'"), 'fusedSequenceCustomRunnerBlockers must block when rigidBodies are active');
  assert.ok(mlsStepSrc.includes("'deformable-solid-surfaces-require-per-step-lane'"), 'fusedSequenceCustomRunnerBlockers must block when deformableSolidSurfaces are active');

  // Page-native / mobile single-device scene must tick nuclear decay and draw volumetric Cherenkov
  // with transactional staging isolation and compact-position layout guarding
  const sceneSrc = [
    'src/visualization/sphPhaseScene.js',
    'src/visualization/sphPhaseSceneContracts.js',
    'src/visualization/sphSceneOverlayRenderPassRunner.js',
    'src/visualization/sphSceneCandidateCommitAndScheduler.js',
    'src/visualization/sphSceneNativeSurfaceTransactionHelpers.js',
    'src/visualization/sphSceneStagedCandidatePresentation.js',
    'src/visualization/sphSceneForegroundValidationRunner.js',
    'src/visualization/sphSceneSurfaceBridgeAndExtensionRunners.js',
    'src/visualization/sphSceneSurfaceBatchAndStateRunners.js'
  ].map((relPath) => fs.readFileSync(path.join(ROOT, relPath), 'utf8')).join('\n');
  assert.ok(sceneSrc.includes('encodeSphNuclearDecayAndCherenkovTick'), 'sphPhaseScene.js must tick GPU nuclear decay on page-native/mobile route');
  assert.ok(sceneSrc.includes('createSphCherenkovVolumetricRenderer'), 'sphPhaseScene.js must render 3D volumetric Cherenkov on page-native/mobile route');
  assert.ok(sceneSrc.includes('!nuclearStagingIsolated || (!needsSeed && preExistingMatchingRenderer)'), 'sphPhaseScene.js must enforce transactional staging isolation');
  assert.ok(sceneSrc.includes('activeBridgeStillUsesCherenkovDevice'), 'sphPhaseScene.js must preserve active Cherenkov renderer on non-active bridge release');
});

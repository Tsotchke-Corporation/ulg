import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WORKSHOP_SECONDS_PER_DAY,
  WORKSHOP_SECONDS_PER_YEAR,
  WORKSHOP_SIM_DT_ABS_MAX_S,
  WORKSHOP_SIM_DT_DEFAULT_S,
  WORKSHOP_SIM_DT_MAX_S,
  WORKSHOP_SIM_DT_MIN_S,
  buildWorkshopPresetUrl,
  clampWorkshopSimDtS,
  formatSiTimeS,
  formatWorkshopSimDtLabel,
  formatWorkshopSimDtQueryParam,
  getWorkshopSimDtBoundsForScale,
  parseSiTimeS,
  parseWorkshopSimDtParam,
  parseWorkshopUrlOptions
} from '../src/runtime/unified/workshopUrlState.js';
import {
  WORKSHOP_MATERIAL_CATALOG,
  deriveMaterialElementalMassFractions,
  resolveWorkshopMaterial
} from '../src/runtime/unified/workshopMaterialPhysics.js';
import {
  WORKSHOP_ENVIRONMENTS,
  WORKSHOP_SOLAR_MASS_KG,
  compileWorkshopAssembly,
  computePartGasCloudJeansPhysics,
  inspectWorkshopEntityLawGraph,
  normalizeWorkshopAssembly,
  parseWorkshopAssemblyJson,
  resolveWorkshopEnvironmentSettings,
  resolveWorkshopScaleChart,
  serializeWorkshopAssemblyJson,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import {
  buildWorkshopSelfGravitatingHydroBodies
} from '../src/runtime/unified/workshopMultiphysicsGpu.js';
import { HYDRO_PARTICLE_STRIDE_FLOATS } from '../src/runtime/sph/selfGravitatingHydroGpu.js';
import {
  cameraRayFromNdc,
  pickSimulatedObjectAtRay,
  resolveSimulatedHydroCloudState,
  resolveSimulatedSubWorldPose,
  stepSmoothOrbitTrackingTarget
} from '../src/demos/ulgWorkshopRenderer.js';

const LIGHT_YEAR_M = 9.4607304725808e15;

test('Multi-scale Workshop dt bounds, SI time parser/formatter (ms -> days -> years -> kyr -> Myr), and URL round-trip', () => {
  // 1. Legacy 1-arg clampWorkshopSimDtS stays 100% bit-exact for lab scale!
  assert.equal(clampWorkshopSimDtS(1e-7), WORKSHOP_SIM_DT_MIN_S);
  assert.equal(clampWorkshopSimDtS(1.0), WORKSHOP_SIM_DT_MAX_S);
  assert.equal(clampWorkshopSimDtS(Number.NaN), WORKSHOP_SIM_DT_DEFAULT_S);

  // 2. Extended clampWorkshopSimDtS supports days, years, kyr, Myr up to 100 Myr!
  assert.equal(clampWorkshopSimDtS(WORKSHOP_SECONDS_PER_DAY, { allowExtended: true }), WORKSHOP_SECONDS_PER_DAY);
  assert.equal(clampWorkshopSimDtS(WORKSHOP_SECONDS_PER_YEAR * 5000, { allowExtended: true }), WORKSHOP_SECONDS_PER_YEAR * 5000);
  assert.equal(clampWorkshopSimDtS(1e20, { allowExtended: true }), WORKSHOP_SIM_DT_ABS_MAX_S);

  // 3. Scale-adaptive dt profiles across 40 OOM
  const labBounds = getWorkshopSimDtBoundsForScale(1.0);
  assert.equal(labBounds.isLab, true);
  assert.equal(labBounds.minS, WORKSHOP_SIM_DT_MIN_S);
  assert.equal(labBounds.maxS, WORKSHOP_SIM_DT_MAX_S);
  assert.equal(labBounds.presets[0].dtMs, '0.2');

  const planetBounds = getWorkshopSimDtBoundsForScale(1e7);
  assert.ok(planetBounds.maxS >= WORKSHOP_SECONDS_PER_DAY, 'Planetary scale must reach >= 1 day/step');

  const solarBounds = getWorkshopSimDtBoundsForScale(1.5e11);
  assert.ok(solarBounds.maxS >= WORKSHOP_SECONDS_PER_YEAR * 10, 'Solar scale must reach >= 10 yr/step');

  const stellarBounds = getWorkshopSimDtBoundsForScale(LIGHT_YEAR_M);
  assert.equal(stellarBounds.regimeId, 'stellar');
  assert.equal(stellarBounds.minS, WORKSHOP_SECONDS_PER_DAY);
  assert.ok(stellarBounds.maxS >= WORKSHOP_SECONDS_PER_YEAR * 1e6, 'Interstellar 1 ly scale must span 1 day .. 1 Myr');
  assert.deepEqual(stellarBounds.presets.map((p) => p.label), ['1d', '1yr', '5kyr', '50kyr']);

  const cosmicBounds = getWorkshopSimDtBoundsForScale(1e25);
  assert.ok(cosmicBounds.maxS >= WORKSHOP_SECONDS_PER_YEAR * 1e7, 'Cosmic scale must reach >= 10 Myr/step');

  // 4. Full SI time parser & URL round-trip (preserving legacy lab behavior!)
  const timeCases = [
    ['0.5ms', 0.0005],
    ['2', 0.002],
    ['0.001', 0.001],
    ['30min', 1800],
    ['6hr', 21600],
    ['1d', WORKSHOP_SECONDS_PER_DAY],
    ['10yr', WORKSHOP_SECONDS_PER_YEAR * 10],
    ['5kyr', WORKSHOP_SECONDS_PER_YEAR * 5000],
    ['2Myr', WORKSHOP_SECONDS_PER_YEAR * 2e6]
  ];
  for (const [raw, expected] of timeCases) {
    const parsed = parseWorkshopSimDtParam(raw);
    assert.ok(parsed !== null && Math.abs(parsed - expected) <= expected * 1e-9, `parseWorkshopSimDtParam(${raw})=${parsed} expected ${expected}`);
  }
  assert.equal(parseSiTimeS('bad-unit'), null);
  assert.equal(parseWorkshopSimDtParam('invalid'), null);

  assert.match(formatWorkshopSimDtLabel(0.001), /1\.0 ms/);
  assert.match(formatWorkshopSimDtLabel(WORKSHOP_SECONDS_PER_DAY), /1\.00 d/);
  assert.match(formatWorkshopSimDtLabel(WORKSHOP_SECONDS_PER_YEAR * 10), /10\.00 yr/);
  assert.match(formatWorkshopSimDtLabel(WORKSHOP_SECONDS_PER_YEAR * 5000), /5\.00 kyr/);
  assert.match(formatSiTimeS(WORKSHOP_SECONDS_PER_YEAR * 12000), /12\.00 kyr/);
  assert.equal(formatWorkshopSimDtQueryParam(WORKSHOP_SECONDS_PER_DAY), '1d');
  assert.equal(formatWorkshopSimDtQueryParam(WORKSHOP_SECONDS_PER_YEAR * 5000), '5kyr');

  const url = buildWorkshopPresetUrl('https://example.test/workshop.html', {
    empty: true,
    scaleM: LIGHT_YEAR_M,
    dtSec: WORKSHOP_SECONDS_PER_YEAR * 5000
  });
  const parsedUrl = parseWorkshopUrlOptions(new URL(url).search, '', [], 'electric-motor-cart');
  assert.equal(parsedUrl.hasCustomDt, true);
  assert.ok(Math.abs(parsedUrl.simDtSec - WORKSHOP_SECONDS_PER_YEAR * 5000) < 1e4);
  assert.equal(parsedUrl.hasCustomScale, true);
});

test('First-principles Gate 1 Hydrogen/Helium catalog, Jeans gas cloud compiler, Strip-All-Labels & off-origin hydro seeding', () => {
  assert.ok(WORKSHOP_MATERIAL_CATALOG.some((m) => m.key === 'H'), 'Hydrogen (H) must be in curated Workshop catalog');
  assert.ok(WORKSHOP_MATERIAL_CATALOG.some((m) => m.key === 'He'), 'Helium (He) must be in curated Workshop catalog');
  assert.ok(WORKSHOP_ENVIRONMENTS.deep_space, 'deep_space vacuum environment must be registered');

  // Gate 1 elemental mass fractions (zero name-based hacks, exact nucleon conservation)
  const fH = deriveMaterialElementalMassFractions(resolveWorkshopMaterial('H'));
  assert.equal(fH.xH, 1);
  assert.equal(fH.xHe, 0);
  assert.equal(fH.xZ, 0);
  const fHe = deriveMaterialElementalMassFractions(resolveWorkshopMaterial('He'));
  assert.equal(fHe.xHe, 1);
  const fH2O = deriveMaterialElementalMassFractions(resolveWorkshopMaterial('H2O'));
  assert.ok(fH2O.xH > 0.10 && fH2O.xH < 0.12 && Math.abs((fH2O.xH + fH2O.xHe + fH2O.xZ) - 1) < 1e-12);

  // 1 ly diameter (R = 0.5 ly) cold 25 K Hydrogen sphere -> pure thermodynamic self-gravitating gas cloud!
  const halfLy = 0.5 * LIGHT_YEAR_M;
  const asm = normalizeWorkshopAssembly({
    id: 'one-ly-hydrogen-cloud',
    name: '1 ly Hydrogen Sphere',
    environment: 'deep_space',
    workingScaleM: LIGHT_YEAR_M,
    parts: [
      {
        id: 'h-cloud',
        name: 'Hydrogen Cloud',
        shape: 'Sphere',
        material: 'H',
        pos: [0, 0, 0],
        scale: [halfLy, halfLy, halfLy],
        tempK: 25
      }
    ]
  });
  const gasPhys = computePartGasCloudJeansPhysics(asm.parts[0], resolveWorkshopMaterial('H'));
  assert.equal(gasPhys.isSelfGravitatingGasCloud, true);
  assert.equal(gasPhys.jeansSupercritical, true);
  assert.ok(gasPhys.massSolar > 3.0 && gasPhys.massSolar < 12.0, `1 ly 25 K H cloud Bonnor-Ebert mass expected ~5-9 M_sun, got ${gasPhys.massSolar}`);
  assert.ok(gasPhys.densityKgM3 > 1e-20 && gasPhys.densityKgM3 < 1e-15, `diffuse H2 cloud density expected ~1e-18..1e-16 kg/m^3, got ${gasPhys.densityKgM3}`);
  assert.ok(gasPhys.freeFallTimeS > 1e12 && gasPhys.freeFallTimeS < 1e15, `free-fall time expected ~10^5..10^6 yr, got ${gasPhys.freeFallTimeS} s`);

  const compiled = compileWorkshopAssembly(asm);
  assert.equal(compiled.activePhysics.selfGravitatingHydro, true);
  assert.equal(compiled.bodyCount, 0, 'self-gravitating gas cloud must not duplicate as rigid solid brick');
  assert.equal(compiled.selfGravitatingHydroParts.length, 1);
  assert.ok(compiled.selfGravitatingHydroConfig);
  assert.equal(compiled.selfGravitatingHydroConfig.meanXH, 1);

  // Solid refractory Fe sphere at 1 ly and 300 K (below boiling 3134 K, no gas density override) stays rigid!
  const solidFeCompiled = compileWorkshopAssembly({
    id: 'solid-fe-test',
    environment: 'deep_space',
    parts: [{ id: 'fe', shape: 'Sphere', material: 'Fe', pos: [0, 0, 0], scale: [halfLy, halfLy, halfLy], tempK: 300 }]
  });
  assert.equal(solidFeCompiled.activePhysics.selfGravitatingHydro, false);
  assert.equal(solidFeCompiled.bodyCount, 1);

  // Explicit densityKgM3 persists through JSON round-trip and scales cloud mass linearly!
  const explicitRho = 2.0e-17;
  const asmDense = normalizeWorkshopAssembly({
    ...asm,
    parts: [{ ...asm.parts[0], densityKgM3: explicitRho }]
  });
  const rt = parseWorkshopAssemblyJson(serializeWorkshopAssemblyJson(asmDense));
  assert.ok(Math.abs(rt.parts[0].densityKgM3 - explicitRho) / explicitRho < 1e-9);
  const compiledDense = compileWorkshopAssembly(rt);
  const expectedMassKg = explicitRho * (4 / 3) * Math.PI * (halfLy ** 3);
  assert.ok(
    Math.abs(compiledDense.selfGravitatingHydroConfig.totalMassKg - expectedMassKg) / expectedMassKg < 1e-6,
    'explicit densityKgM3 must determine exact SI cloud mass'
  );
  assert.ok(compiledDense.selfGravitatingHydroConfig.totalMassSolar > (expectedMassKg / WORKSHOP_SOLAR_MASS_KG) * 0.999);

  // Strip-All-Labels bit-exact invariance on HydroParticle seeding!
  const seedOrig = buildWorkshopSelfGravitatingHydroBodies(compiled, { particleCount: 1024, seed: 1939 });
  const seedStripped = buildWorkshopSelfGravitatingHydroBodies(compileWorkshopAssembly(stripAllCosmeticLabels(asm)), { particleCount: 1024, seed: 1939 });
  assert.ok(seedOrig && seedStripped && seedOrig.length === 1024 * HYDRO_PARTICLE_STRIDE_FLOATS);
  assert.deepEqual(Array.from(seedOrig), Array.from(seedStripped), 'Strip-All-Labels must produce bit-exact HydroParticle buffer');

  // Exact Galilean zero-momentum & finite nucleon conservation across all particles!
  let px = 0, py = 0, pz = 0, mSum = 0;
  for (let i = 0; i < 1024; i += 1) {
    const o = i * HYDRO_PARTICLE_STRIDE_FLOATS;
    for (let k = 0; k < HYDRO_PARTICLE_STRIDE_FLOATS; k += 1) {
      assert.ok(Number.isFinite(seedOrig[o + k]), `seedOrig[${o + k}] must be finite`);
    }
    const m = seedOrig[o + 3];
    mSum += m;
    px += m * seedOrig[o + 4];
    py += m * seedOrig[o + 5];
    pz += m * seedOrig[o + 6];
    const xSum = seedOrig[o + 10] + seedOrig[o + 14] + seedOrig[o + 15];
    assert.ok(Math.abs(xSum - 1.0) < 1e-6, `nucleon conservation violated: ${xSum}`);
  }
  assert.ok(Math.hypot(px, py, pz) / Math.max(1e-9, mSum) < 1e-4, 'initial seeded cloud must have zero spurious net momentum');

  // Off-origin translation invariance (+14 ly, -6 ly, +9 ly) -> bit-identical local HydroParticle coordinates!
  const shift = [14 * LIGHT_YEAR_M, -6 * LIGHT_YEAR_M, 9 * LIGHT_YEAR_M];
  const asmShifted = normalizeWorkshopAssembly({
    ...asm,
    parts: [{ ...asm.parts[0], pos: shift }]
  });
  const compiledShifted = compileWorkshopAssembly(asmShifted);
  const seedShifted = buildWorkshopSelfGravitatingHydroBodies(compiledShifted, { particleCount: 1024, seed: 1939 });
  assert.deepEqual(Array.from(seedOrig), Array.from(seedShifted), 'Off-origin shifted 1 ly cloud must produce bit-identical local hydro seed');
  assert.ok(Math.abs(compiledShifted.selfGravitatingHydroConfig.hydroOriginM[0] - shift[0]) < 1);
});

test('Simulate-mode live-pose ray picking (lab rigid + 1 ly hydro) and smooth velocity-compensated orbit tracking', () => {
  // 1. Live-pose rigid picking: part moved +4.5 m in X and +1.2 m in Y during simulation (must pick LIVE pose, NOT stale build pose!)
  const asm = normalizeWorkshopAssembly({
    id: 'sim-pick-unit',
    environment: 'earth_lab',
    parts: [
      { id: 'box-a', name: 'Anchor Box', shape: 'Box', material: 'Fe', pos: [0, 0.25, 0], scale: [0.2, 0.2, 0.2], isStatic: true },
      { id: 'sph-b', name: 'Moving Sphere', shape: 'Sphere', material: 'Al', pos: [0.8, 0.3, 0], scale: [0.18, 0.18, 0.18] }
    ]
  });
  const compiled = compileWorkshopAssembly(asm);
  const movedPos = [4.5, 1.5, -0.4];
  const tel = {
    simTimeS: 2.0,
    bodies: compiled.bodies.map((b, bi) => ({
      bodyIdx: bi,
      pos: bi === 1 ? [...movedPos] : [...b.pos],
      quat: [0, 0, 0, 1],
      intactFrac: 1.0
    }))
  };
  const poseLive = resolveSimulatedSubWorldPose(compiled.subPrims[1], tel.bodies[1], { chartScaleM: 1.0 });
  assert.ok(poseLive && Math.hypot(poseLive.pos[0] - movedPos[0], poseLive.pos[1] - movedPos[1], poseLive.pos[2] - movedPos[2]) < 1e-6);

  // Aim camera ray directly at movedPos -> must pick sph-b (partIdx 1)!
  const camToMoved = { yaw: 0, pitch: 0.1, distance: 3.0, target: [...movedPos] };
  const rayHit = cameraRayFromNdc(camToMoved, 16 / 9, 0, 0);
  const hit = pickSimulatedObjectAtRay(rayHit, { compiled, telemetry: tel, parts: asm.parts });
  assert.ok(hit && hit.kind === 'sub' && hit.partIdx === 1, `Expected live hit on Moving Sphere, got ${JSON.stringify(hit)}`);
  assert.ok(Math.hypot(hit.pos[0] - movedPos[0], hit.pos[1] - movedPos[1], hit.pos[2] - movedPos[2]) < 1e-6);

  // Aim ray at OLD build position (0.8, 0.3, 0) where sph-b is NO LONGER located -> must miss!
  const camToOld = { yaw: 0, pitch: 0.1, distance: 3.0, target: [0.8, 0.3, 0] };
  const rayMiss = cameraRayFromNdc(camToOld, 16 / 9, 0, 0);
  const miss = pickSimulatedObjectAtRay(rayMiss, { compiled, telemetry: tel, parts: asm.parts });
  assert.equal(miss, null, 'Must not pick stale Build-mode pose once object has moved away');

  // 2. Live 1 ly self-gravitating hydrogen cloud picking at off-origin interstellar scale!
  const halfLy = 0.5 * LIGHT_YEAR_M;
  const starPos = [3 * LIGHT_YEAR_M, -1 * LIGHT_YEAR_M, 2 * LIGHT_YEAR_M];
  const starAsm = normalizeWorkshopAssembly({
    id: 'sim-pick-star',
    environment: 'deep_space',
    workingScaleM: LIGHT_YEAR_M,
    parts: [{ id: 'h-star', name: '1ly H Star', shape: 'Sphere', material: 'H', pos: starPos, scale: [halfLy, halfLy, halfLy], tempK: 12 }]
  });
  const starComp = compileWorkshopAssembly(starAsm);
  const starTel = {
    simTimeS: 3.15576e7 * 5000,
    bodies: [],
    stellarHydro: { hydroOriginM: [...starPos] }
  };
  const camStar = { yaw: 0.5, pitch: 0.2, distance: 2.5 * LIGHT_YEAR_M, target: [...starPos] };
  const starHit = pickSimulatedObjectAtRay(cameraRayFromNdc(camStar, 1.5, 0, 0), { compiled: starComp, telemetry: starTel, parts: starAsm.parts });
  assert.ok(starHit && starHit.kind === 'hydro' && starHit.partIdx === 0, `Expected hydro cloud hit, got ${JSON.stringify(starHit)}`);
  assert.ok(Math.hypot(starHit.pos[0] - starPos[0], starHit.pos[1] - starPos[1], starHit.pos[2] - starPos[2]) < 1);

  // 3. Smooth orbit tracking: non-teleporting ease-in on stationary object + near-zero-lag tracking on moving 3D object!
  let cur = [0, 0.5, 0];
  let vel = [0, 0, 0];
  const targetStatic = [4.0, 1.5, -2.0];
  const step1 = stepSmoothOrbitTrackingTarget(cur, targetStatic, 1 / 60, { prevDesiredTarget: targetStatic, smoothVel: vel });
  const d0 = Math.hypot(targetStatic[0] - cur[0], targetStatic[1] - cur[1], targetStatic[2] - cur[2]);
  const d1 = Math.hypot(targetStatic[0] - step1.target[0], targetStatic[1] - step1.target[1], targetStatic[2] - step1.target[2]);
  assert.ok(d1 > 0.5 * d0 && d1 < 0.95 * d0, `First tracking frame must ease smoothly without teleporting (d0=${d0}, d1=${d1})`);
  cur = step1.target;
  vel = step1.smoothVel;
  for (let f = 0; f < 45; f += 1) {
    const nxt = stepSmoothOrbitTrackingTarget(cur, targetStatic, 1 / 60, { prevDesiredTarget: targetStatic, smoothVel: vel });
    cur = nxt.target;
    vel = nxt.smoothVel;
  }
  assert.ok(Math.hypot(targetStatic[0] - cur[0], targetStatic[1] - cur[1], targetStatic[2] - cur[2]) < 0.02, 'Must converge smoothly onto stationary target within 0.75 s');

  // Continuously moving 3D body at 1.5 m/s X, 0.4 m/s Y, -0.8 m/s Z -> smooth velocity feedforward tracks tightly!
  let objPos = [2.0, 0.8, 0.0];
  cur = [0.0, 0.5, 0.0];
  vel = [0, 0, 0];
  let prevObj = [...objPos];
  for (let f = 0; f < 90; f += 1) {
    const dt = 1 / 60;
    objPos = [objPos[0] + 1.5 * dt, objPos[1] + 0.4 * dt, objPos[2] - 0.8 * dt];
    const nxt = stepSmoothOrbitTrackingTarget(cur, objPos, dt, { prevDesiredTarget: prevObj, smoothVel: vel });
    cur = nxt.target;
    vel = nxt.smoothVel;
    prevObj = [...objPos];
  }
  const trackErr = Math.hypot(objPos[0] - cur[0], objPos[1] - cur[1], objPos[2] - cur[2]);
  assert.ok(trackErr < 0.025, `Smooth velocity-compensated tracking must follow moving 3D object tightly (err=${trackErr} m)`);
});

test('Workshop multi-scale chart camera-invariance, explicit floor/gravity settings, and Entity Law Graph inspector', () => {
  // 1. Camera zoom (workingScaleM) must NEVER shrink or park physical parts off-chart!
  const userU235Asm = normalizeWorkshopAssembly({
    id: 'custom-mxxsil1z',
    name: 'Custom Machine',
    environment: 'earth_lab',
    workingScaleM: 5325.9156370413475,
    parts: [{
      id: 'part-3-jgjz',
      name: 'Al Sphere 1',
      shape: 'Sphere',
      material: 'U',
      isotope: 'U-235',
      pos: [0, 1588.656, 0],
      scale: [1112.0595, 1112.0595, 1112.0595],
      tempK: 300
    }]
  });
  const zoomedOutFarAsm = normalizeWorkshopAssembly({
    ...userU235Asm,
    workingScaleM: 50_000_000 // zoomed 50,000 km away!
  });
  const chartA = resolveWorkshopScaleChart(userU235Asm);
  const chartB = resolveWorkshopScaleChart(zoomedOutFarAsm);
  assert.equal(chartA.globalBaseLevel, chartB.globalBaseLevel, 'Camera zoom workingScaleM must not alter physical chart level');
  assert.equal(chartA.chartScaleM, chartB.chartScaleM);
  const compA = compileWorkshopAssembly(userU235Asm);
  const compB = compileWorkshopAssembly(zoomedOutFarAsm);
  assert.equal(compA.bodies[0].outsideActiveChart, false);
  assert.equal(compB.bodies[0].outsideActiveChart, false);
  assert.equal(compA.activePhysics.neutronics, true);
  assert.equal(compB.activePhysics.neutronics, true);

  // Lab-scale part must remain bit-exact L=0 identity even if user zoomed camera far out
  const labZoomed = normalizeWorkshopAssembly({
    id: 'lab-zoom',
    environment: 'earth_lab',
    workingScaleM: 2500,
    parts: [{ id: 'p1', shape: 'Sphere', material: 'Fe', pos: [0, 0.3, 0], scale: [0.14, 0.14, 0.14] }]
  });
  assert.equal(resolveWorkshopScaleChart(labZoomed).isIdentityChart, true);

  // 2. Explicit Floor Plane & Global Gravity toggles (defaults, overrides, JSON round-trip, & Strip-All-Labels)
  const earthDef = resolveWorkshopEnvironmentSettings({ environment: 'earth_lab' });
  assert.equal(earthDef.floorEnabled, true);
  assert.equal(earthDef.gravityEnabled, true);
  assert.equal(earthDef.gravityY, -9.81);

  const deepDef = resolveWorkshopEnvironmentSettings({ environment: 'deep_space' });
  assert.equal(deepDef.floorEnabled, false);
  assert.equal(deepDef.gravityEnabled, false);
  assert.equal(deepDef.gravityY, 0);

  const earthNoFloorNoG = normalizeWorkshopAssembly({
    id: 'custom-env',
    environment: 'earth_lab',
    floorEnabled: false,
    gravityEnabled: false,
    parts: [{ id: 'ball', shape: 'Sphere', material: 'Fe', pos: [0, 0.4, 0], scale: [0.14, 0.14, 0.14] }]
  });
  const roundTripped = parseWorkshopAssemblyJson(serializeWorkshopAssemblyJson(earthNoFloorNoG));
  assert.equal(roundTripped.floorEnabled, false);
  assert.equal(roundTripped.gravityEnabled, false);
  const strippedEnv = stripAllCosmeticLabels(earthNoFloorNoG);
  assert.equal(strippedEnv.floorEnabled, false);
  assert.equal(strippedEnv.gravityEnabled, false);

  const compNoFloor = compileWorkshopAssembly(earthNoFloorNoG);
  assert.equal(compNoFloor.environment.floorEnabled, false);
  assert.equal(compNoFloor.environment.gravityEnabled, false);
  assert.equal(compNoFloor.environment.gravityY, 0);
  assert.deepEqual([...compNoFloor.environment.floorPlaneNormal], [0, 0, 0]);
  assert.ok(compNoFloor.domainMinM[1] < 0, 'Disabling floor allows ActiveGrid3D domain to extend below y=0');

  // Turning Global Gravity ON inside deep_space must apply -9.81 m/s^2!
  const spaceWithG = resolveWorkshopEnvironmentSettings({ environment: 'deep_space', gravityEnabled: true, floorEnabled: true });
  assert.equal(spaceWithG.gravityEnabled, true);
  assert.equal(spaceWithG.gravityY, -9.81);
  assert.equal(spaceWithG.floorEnabled, true);

  // 3. Visual Entity Law Graph pure first-principles evaluator
  const lgU235 = inspectWorkshopEntityLawGraph(compA, 0);
  assert.equal(lgU235.nodes.length, 12);
  assert.ok(lgU235.edges.length >= 20);
  const nucU235 = lgU235.nodes.find((n) => n.id === 'neutronics-2g');
  assert.equal(nucU235.status, 'active');
  assert.match(nucU235.reason, /SUPERCRITICAL/i);
  assert.equal(lgU235.nodes.find((n) => n.id === 'self-grav-hydro').status, 'dormant');

  // Natural U sphere -> subcritical explanation!
  const natUComp = compileWorkshopAssembly({
    id: 'nat-u',
    environment: 'earth_lab',
    parts: [{ id: 'u', shape: 'Sphere', material: 'U', pos: [0, 1500, 0], scale: [1000, 1000, 1000] }]
  });
  const nucNatU = inspectWorkshopEntityLawGraph(natUComp, 0).nodes.find((n) => n.id === 'neutronics-2g');
  assert.equal(nucNatU.status, 'active');
  assert.match(nucNatU.reason, /natural U|subcritical/i);

  // Plain Al sphere -> neutronics dormant!
  const alComp = compileWorkshopAssembly({
    id: 'al-sph',
    environment: 'earth_lab',
    floorEnabled: false,
    gravityEnabled: false,
    parts: [{ id: 'al', shape: 'Sphere', material: 'Al', pos: [0, 0.5, 0], scale: [0.14, 0.14, 0.14] }]
  });
  const lgAl = inspectWorkshopEntityLawGraph(alComp, 0);
  assert.equal(lgAl.nodes.find((n) => n.id === 'neutronics-2g').status, 'dormant');
  assert.equal(lgAl.nodes.find((n) => n.id === 'gravity-floor').status, 'dormant');
  assert.match(lgAl.nodes.find((n) => n.id === 'gravity-floor').reason, /DISABLED/i);

  // 1 ly H sphere -> self-grav-hydro active, rigid-ppf dormant!
  const halfLy = 0.5 * LIGHT_YEAR_M;
  const starComp = compileWorkshopAssembly({
    id: 'star-lg',
    environment: 'deep_space',
    parts: [{ id: 'h', shape: 'Sphere', material: 'H', pos: [0, 0, 0], scale: [halfLy, halfLy, halfLy], tempK: 15 }]
  });
  const lgStar = inspectWorkshopEntityLawGraph(starComp, 0);
  assert.equal(lgStar.nodes.find((n) => n.id === 'self-grav-hydro').status, 'active');
  assert.equal(lgStar.nodes.find((n) => n.id === 'rigid-ppf').status, 'dormant');

  // Whole-assembly overview (partIdx = -1, no part selected!) must NEVER throw on rigid OR hydro assemblies!
  const lgSceneRigid = inspectWorkshopEntityLawGraph(compA, -1);
  assert.equal(lgSceneRigid.entityKind, 'scene');
  assert.equal(lgSceneRigid.nodes.find((n) => n.id === 'rigid-ppf').status, 'active');
  const lgSceneStar = inspectWorkshopEntityLawGraph(starComp, -1);
  assert.equal(lgSceneStar.entityKind, 'scene');
  assert.equal(lgSceneStar.nodes.find((n) => n.id === 'self-grav-hydro').status, 'active');
});

test('Evolved/collapsed H-2 star picking, live GPU COM/radius tracking, screen-space cone, and ghost back-wall immunity', () => {
  // Exact user assembly: H-2 sphere R = 2.094e10 m in deep_space viewed from 29 AU (workingScaleM = 4.331e12 m)
  const h2Asm = normalizeWorkshopAssembly({
    id: 'custom-mxxvo67y',
    environment: 'deep_space',
    workingScaleM: 4330967833735.1978,
    parts: [{
      id: 'part-2-r43i',
      name: 'Al Sphere 1',
      shape: 'Sphere',
      material: 'H',
      isotope: 'H-2',
      pos: [0, 0, 0],
      scale: [20940000000, 20940000000, 20940000000],
      tempK: 300
    }]
  });
  const comp = compileWorkshopAssembly(h2Asm);
  assert.equal(comp.activePhysics.selfGravitatingHydro, true);

  // Simulated evolved state after ~46.5 yr collapse: star drifted ~3.17e9 m off origin and collapsed ~114x!
  const driftedCore = [2.51e9, -3.33e8, -1.91e9];
  const collapsedRadius = 1.83e8;
  const evolvedTel = {
    simTimeS: 46.5 * 3.15576e7,
    bodies: [],
    stellarHydro: {
      hydroOriginM: [0, 0, 0],
      hydroScaleM: 2.38e9,
      liveComSiM: [2.40e9, -3.10e8, -1.80e9],
      liveCorePosSiM: [...driftedCore],
      liveRadiusM: collapsedRadius,
      r50Sim: 0.010,
      r90Sim: 0.077
    }
  };

  // 1. resolveSimulatedHydroCloudState returns the LIVE drifted core & collapsed radius (never stale [0,0,0] / 2.094e10 m!)
  const cloud = resolveSimulatedHydroCloudState(
    comp.selfGravitatingHydroParts[0],
    0,
    comp.selfGravitatingHydroParts,
    evolvedTel.stellarHydro,
    evolvedTel.simTimeS,
    h2Asm.parts
  );
  assert.ok(Math.hypot(cloud.pos[0] - driftedCore[0], cloud.pos[1] - driftedCore[1], cloud.pos[2] - driftedCore[2]) < 1);
  assert.equal(cloud.boundRSi, collapsedRadius);

  // 2. From 29 AU (dist = 3.57e12 m), clicking 10 CSS px off center on the glowing star halo MUST hit via screen-space cone!
  const camFar = { yaw: 0.62, pitch: 0.42, distance: 3.573e12, target: [0, 0, 0] };
  const vpH = 754;
  const aspect = 652 / vpH;
  const off10NdcX = (10 / (652 * 0.5));
  const hitFarHalo = pickSimulatedObjectAtRay(cameraRayFromNdc(camFar, aspect, off10NdcX, 0), {
    compiled: comp,
    telemetry: evolvedTel,
    parts: h2Asm.parts,
    viewportH: vpH,
    minPickPx: 22
  });
  assert.ok(hitFarHalo && hitFarHalo.kind === 'hydro', `10 px halo click at 29 AU must select evolved star (got ${JSON.stringify(hitFarHalo)})`);
  assert.ok(Math.hypot(hitFarHalo.pos[0] - driftedCore[0], hitFarHalo.pos[1] - driftedCore[1], hitFarHalo.pos[2] - driftedCore[2]) < 1);
  assert.equal(hitFarHalo.boundRSi, collapsedRadius);

  // 3. Clicking 50 CSS px away in empty space at 29 AU must MISS (null) so empty-click unlocks cleanly!
  const off50NdcX = (50 / (652 * 0.5));
  const missFar = pickSimulatedObjectAtRay(cameraRayFromNdc(camFar, aspect, off50NdcX, 0), {
    compiled: comp,
    telemetry: evolvedTel,
    parts: h2Asm.parts,
    viewportH: vpH,
    minPickPx: 22
  });
  assert.equal(missFar, null, 'Clicking empty space 50 px away must return null');

  // 4. Inside the stale t=0 ghost radius (dist = 2e9 m < 2.094e10 m), clicking empty space looking AWAY from drifted star
  //    must NEVER hit the back wall of the stale ghost sphere!
  const camInsideGhost = { yaw: 0, pitch: 0, distance: 2.0e9, target: [-4.0e9, 0, 4.0e9] };
  const missInsideGhost = pickSimulatedObjectAtRay(cameraRayFromNdc(camInsideGhost, aspect, 0, 0), {
    compiled: comp,
    telemetry: evolvedTel,
    parts: h2Asm.parts,
    viewportH: vpH,
    minPickPx: 22
  });
  assert.equal(missInsideGhost, null, 'Camera inside stale t=0 cloud radius must not trap empty clicks on ghost back-wall');

  // 5. Clicking directly on the drifted collapsed star in close-up (dist = 1.2e9 m) hits the live collapsed star!
  const camClose = { yaw: 0.4, pitch: 0.2, distance: 1.2e9, target: [...driftedCore] };
  const hitClose = pickSimulatedObjectAtRay(cameraRayFromNdc(camClose, aspect, 0, 0), {
    compiled: comp,
    telemetry: evolvedTel,
    parts: h2Asm.parts,
    viewportH: vpH,
    minPickPx: 22
  });
  assert.ok(hitClose && hitClose.kind === 'hydro' && hitClose.boundRSi === collapsedRadius);
  assert.ok(Math.hypot(hitClose.pos[0] - driftedCore[0], hitClose.pos[1] - driftedCore[1], hitClose.pos[2] - driftedCore[2]) < 1);
});

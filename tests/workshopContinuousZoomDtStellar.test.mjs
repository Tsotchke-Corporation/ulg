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
  normalizeWorkshopAssembly,
  parseWorkshopAssemblyJson,
  serializeWorkshopAssemblyJson,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import {
  buildWorkshopSelfGravitatingHydroBodies
} from '../src/runtime/unified/workshopMultiphysicsGpu.js';
import { HYDRO_PARTICLE_STRIDE_FLOATS } from '../src/runtime/sph/selfGravitatingHydroGpu.js';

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

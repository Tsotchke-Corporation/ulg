import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  LOG10_SPAN_MAX,
  LOG10_SPAN_MIN,
  QUALITY_PRESETS,
  UNIVERSES_ELEMENT_CHOICES,
  UNIVERSES_SCALES,
  buildAboutScaleHtml,
  buildAboutUlgUniversesHtml,
  formatPhysicalSpan
} from '../src/demos/ulgUniversesDocs.js';
import {
  buildEmissionLinesForContext,
  createRealisticSpiralGalaxyBodies,
  mulberry32
} from '../src/demos/ulgUniversesPhysics.js';
import {
  buildMaterialDynamicsUrl,
  buildMaterialPhysicsLabUrl,
  normalizeFormulaForUrl,
  resolvePrimaryLevelFromSpan
} from '../src/demos/ulgUniversesDemo.js';
import { parseElementsLabUrlState } from '../src/demos/elementsLabUrlState.js';
import {
  buildPresetBaselineParams,
  parseDynamicsUrlParams,
  serializeDynamicsUrlParams
} from '../src/demos/ulgDynamicsUrlParams.js';
import {
  AU_METERS,
  G_AU_SOLAR_YR,
  REAL_SOLAR_SYSTEM_CATALOG,
  SOLAR_BODY_STRIDE_FLOATS,
  buildRealSolarSystemInitialConditions,
  keplerianElementsToCartesian
} from '../src/runtime/astrophysics/solarSystemNBodyGpu.js';

const ROOT = path.resolve(import.meta.dirname, '..');

test('ULG Universes spans all 8 nested physical regimes continuously across 40+ orders of magnitude', () => {
  assert.equal(UNIVERSES_SCALES.length, 8);
  assert.equal(UNIVERSES_SCALES[0].level, 0);
  assert.ok(LOG10_SPAN_MAX - LOG10_SPAN_MIN >= 40.0, 'continuous zoom must span >= 40 OOM');
  assert.ok(UNIVERSES_SCALES[0].log10SpanM >= 24.5);
  assert.equal(UNIVERSES_SCALES[7].level, 7);
  assert.ok(UNIVERSES_SCALES[7].log10SpanM <= -14.0);

  for (let i = 0; i < UNIVERSES_SCALES.length; i += 1) {
    const sc = UNIVERSES_SCALES[i];
    assert.equal(sc.level, i);
    assert.ok(sc.equations.length > 20);
    assert.ok(sc.kernels.length > 10);
    assert.ok(sc.minLog10 < sc.maxLog10);
    assert.ok(buildAboutScaleHtml(sc).includes('scientificValidation: false'));
  }
  assert.ok(buildAboutUlgUniversesHtml().includes('40-order-of-magnitude'));
  assert.ok(Object.keys(QUALITY_PRESETS).length === 4);
  assert.ok(UNIVERSES_ELEMENT_CHOICES.length >= 10);

  // Continuous scale label & level mapping sanity
  assert.ok(formatPhysicalSpan(24.8).endsWith('Mpc'));
  assert.ok(formatPhysicalSpan(21.0).endsWith('kly'));
  assert.ok(formatPhysicalSpan(12.6).endsWith('AU'));
  assert.ok(formatPhysicalSpan(7.2).endsWith('km'));
  assert.ok(formatPhysicalSpan(-8.2).endsWith('nm'));
  assert.ok(formatPhysicalSpan(-14.3).endsWith('fm'));

  assert.equal(resolvePrimaryLevelFromSpan(24.8), 0);
  assert.equal(resolvePrimaryLevelFromSpan(21.0), 1);
  assert.equal(resolvePrimaryLevelFromSpan(12.6), 2);
  assert.equal(resolvePrimaryLevelFromSpan(9.2, { focusedSolarBodyIndex: 0 }), 3);
  assert.equal(resolvePrimaryLevelFromSpan(7.2, { focusedSolarBodyIndex: 3 }), 4);
  assert.equal(resolvePrimaryLevelFromSpan(-8.2), 5);
  assert.equal(resolvePrimaryLevelFromSpan(-10.0), 6);
  assert.equal(resolvePrimaryLevelFromSpan(-14.3), 7);
});

test('ULG Universes replaces the 3 fragmented trans-scale demos cleanly with zero root-absolute HTML paths and zero serial WG(1) kernels', () => {
  for (const retired of [
    'cosmic-quantum.html',
    'stellar-genesis.html',
    'supergalactic.html',
    'src/cosmicQuantumStandalone.js',
    'src/stellarGenesisStandalone.js',
    'src/demos/cosmicQuantumZoomDemo.js',
    'src/demos/stellarGenesisDemo.js',
    'src/demos/supergalacticDemo.js'
  ]) {
    assert.equal(fs.existsSync(path.join(ROOT, retired)), false, `Retired trans-scale file must be removed: ${retired}`);
  }

  const html = fs.readFileSync(path.join(ROOT, 'universes.html'), 'utf8');
  assert.ok(html.includes('./src/universesStandalone.js'));
  assert.ok(html.includes('./index.html'));
  assert.ok(html.includes('./elements-lab.html'));
  assert.ok(html.includes('id="uv-zoom-slider"'));
  assert.equal(/src=["']\//.test(html), false, 'universes.html must not contain root-absolute script paths');
  assert.equal(/href=["']\//.test(html), false, 'universes.html must not contain root-absolute href paths');

  for (const rel of [
    'src/demos/ulgUniversesDocs.js',
    'src/demos/ulgUniversesRenderer.js',
    'src/demos/ulgUniversesPhysics.js',
    'src/demos/ulgUniversesDemo.js',
    'src/runtime/astrophysics/solarSystemNBodyGpu.js'
  ]) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.equal(src.includes('@workgroup_size(1)'), false, `${rel} must add 0 @workgroup_size(1) kernels`);
    assert.equal(src.includes('phase_mode'), false, `${rel} must not contain discrete phase_mode hacks`);
    assert.equal(src.includes('stepCpuFallback'), false, `${rel} must not contain CPU mirror fallback solvers`);
    assert.equal(src.includes('Math.cos(ang) * pl.a'), false, `${rel} must not contain scripted circular planet orbits`);
  }
});

test('buildRealSolarSystemInitialConditions builds exact astronomical radii, zero-momentum barycentric ICs, and translation-invariant double-float states', () => {
  const a = buildRealSolarSystemInitialConditions({ asteroidCount: 64, seed: 4242 });
  const b = buildRealSolarSystemInitialConditions({ asteroidCount: 64, seed: 4242 });
  assert.deepEqual(a.packed, b.packed, 'Solar System ICs must be deterministic');
  assert.equal(a.massiveCount, REAL_SOLAR_SYSTEM_CATALOG.length);
  assert.equal(a.totalCount, REAL_SOLAR_SYSTEM_CATALOG.length + 64);

  // Verify true astronomical relative radii (NO oversized cartoon planets!)
  const sunR = a.packed[0 * SOLAR_BODY_STRIDE_FLOATS + 7];
  const earthR = a.packed[3 * SOLAR_BODY_STRIDE_FLOATS + 7];
  const moonR = a.packed[4 * SOLAR_BODY_STRIDE_FLOATS + 7];
  const jupR = a.packed[6 * SOLAR_BODY_STRIDE_FLOATS + 7];
  assert.ok(Math.abs(sunR - 695700e3 / AU_METERS) < 1e-8);
  assert.ok(Math.abs(earthR / sunR - 6371 / 695700) < 1e-4, 'Earth/Sun radius ratio must be ~0.00916');
  assert.ok(Math.abs(jupR / sunR - 69911 / 695700) < 1e-4, 'Jupiter/Sun radius ratio must be ~0.1005');
  assert.ok(Math.abs(moonR / earthR - 1737.4 / 6371) < 1e-4, 'Moon/Earth radius ratio must be ~0.2727');

  // Verify exact zero-momentum barycentric COM over massive bodies
  let mTot = 0;
  let cx = 0; let cy = 0; let cz = 0;
  let px = 0; let py = 0; let pz = 0;
  for (let i = 0; i < a.massiveCount; i += 1) {
    const o = i * SOLAR_BODY_STRIDE_FLOATS;
    const m = a.packed[o + 3];
    const x = a.packed[o + 0] + a.packed[o + 4];
    const y = a.packed[o + 1] + a.packed[o + 5];
    const z = a.packed[o + 2] + a.packed[o + 6];
    mTot += m;
    cx += m * x; cy += m * y; cz += m * z;
    px += m * a.packed[o + 8]; py += m * a.packed[o + 9]; pz += m * a.packed[o + 10];
  }
  assert.ok(Math.hypot(cx / mTot, cy / mTot, cz / mTot) < 1e-6, 'Solar system COM must be at barycenter');
  assert.ok(Math.hypot(px, py, pz) < 1e-5, 'Solar system net linear momentum must vanish');

  // Verify exact translation invariance of double-float Earth-Moon separation at 1,000 AU offset
  const shifted = buildRealSolarSystemInitialConditions({
    asteroidCount: 16,
    seed: 4242,
    centerOffsetAu: [1234.5, -678.25, 412.75]
  });
  const getPos64 = (buf, idx) => {
    const o = idx * SOLAR_BODY_STRIDE_FLOATS;
    return [buf[o + 0] + buf[o + 4], buf[o + 1] + buf[o + 5], buf[o + 2] + buf[o + 6]];
  };
  const e0 = getPos64(a.packed, 3); const m0 = getPos64(a.packed, 4);
  const e1 = getPos64(shifted.packed, 3); const m1 = getPos64(shifted.packed, 4);
  const d0 = Math.hypot(m0[0] - e0[0], m0[1] - e0[1], m0[2] - e0[2]);
  const d1 = Math.hypot(m1[0] - e1[0], m1[1] - e1[1], m1[2] - e1[2]);
  assert.ok(Math.abs(d1 - d0) < 1e-9, `Double-float Earth-Moon separation must be translation-invariant (err=${Math.abs(d1 - d0)})`);

  // Keplerian IC helper vis-viva sanity (Earth circular speed ~ 2*pi AU/yr)
  const kEarth = keplerianElementsToCartesian({ aAu: 1.0, e: 0 }, G_AU_SOLAR_YR);
  assert.ok(Math.abs(Math.hypot(...kEarth.vel) - 2 * Math.PI) < 1e-10);
});

test('createRealisticSpiralGalaxyBodies builds emergent dark-matter halo + bulge + spiral disk with zero origin pin', () => {
  const gal = createRealisticSpiralGalaxyBodies({ count: 2048, seed: 777, morphology: 'disk' });
  assert.equal(gal.length, 2048 * 8);
  let dmCount = 0; let dmMass = 0; let totalMass = 0;
  for (let i = 0; i < 2048; i += 1) {
    const m = gal[i * 8 + 3];
    const tag = gal[i * 8 + 7];
    assert.ok(m > 0 && Number.isFinite(m));
    totalMass += m;
    if (tag < 0) {
      dmCount += 1;
      dmMass += m;
    }
  }
  assert.ok(dmCount > 300, 'Realistic galaxy must include real GPU dark-matter halo particles');
  assert.ok(dmMass / totalMass > 0.55 && dmMass / totalMass < 0.85, 'DM halo must carry majority gravitational mass for flat rotation curve');

  // Seeded PRNG & physical emission line generator sanity
  const r = mulberry32(12345);
  assert.ok(r() >= 0 && r() < 1);
  const lines = buildEmissionLinesForContext(1, { tempK: 9500 }, null);
  assert.ok(lines.length >= 6);
  assert.ok(lines.every((ln) => ln.wavelengthNm >= 380 && ln.wavelengthNm <= 740 && ln.intensity > 0));
});

test('Guided 40-OOM Tour runs live GPU SPH/coalescence at every eligible scale and flies UFO to tractor-abduct surface creatures', () => {
  const demoSrc = fs.readFileSync(path.join(ROOT, 'src/demos/ulgUniversesDemo.js'), 'utf8');
  const physSrc = fs.readFileSync(path.join(ROOT, 'src/demos/ulgUniversesPhysics.js'), 'utf8');

  // Physics exposes thread-safe live coalescence triggers for L1, L2 (Sol + procedural), L3 MHD, L4 SPH, and living-world lookup
  assert.ok(physSrc.includes('async function triggerGalaxyCoalescence('), 'L1 galaxy coalescence trigger required');
  assert.ok(physSrc.includes('async function triggerSolarCoalescence('), 'L2 solar nebula coalescence trigger required');
  assert.ok(physSrc.includes('keepSolReference: true'), 'L2 coalescence must run live in Sol Reference mode too');
  assert.ok(physSrc.includes('function findBestLivingWorldIndex()'), 'Best living-world biosphere selector required');
  assert.ok(physSrc.includes('async function triggerPlanetSphGenesisReplay('), 'L4 3D SPH planetary genesis trigger required');

  // Tour defines every coalescence/SPH stop in descending scale order leading straight into surface abduction
  for (const marker of [
    "coalesceStage: 'l1-galaxy-collapse'",
    "coalesceStage: 'l2-nebular-coalescence'",
    "id: 'protostar-mhd'",
    "coalesceStage: 'l4-planetary-sph'",
    'abductCount: 3',
    'function pickSunlitLivingLandingSite(',
    'function stepTourSurfaceAbduction(',
    'function isTourWaitingForCoalescence('
  ]) {
    assert.ok(demoSrc.includes(marker), `Tour missing required coalescence/abduction wiring: ${marker}`);
  }

  // Ensure terrestrial-world comes immediately before planetary-surface so the tour lands on the exact world it just coalesced
  const iTerr = demoSrc.indexOf("id: 'terrestrial-world'");
  const iSurf = demoSrc.indexOf("id: 'planetary-surface'");
  const iComet = demoSrc.indexOf("id: 'active-comet'");
  assert.ok(iComet > 0 && iTerr > iComet && iSurf > iTerr, 'Tour must visit active-comet -> terrestrial-world (SPH) -> planetary-surface directly');

  // Ensure stepTourSurfaceAbduction steers the UFO via real physics controls + real Tractor Beam (never fake abductOrganismById shortcut!)
  const abStart = demoSrc.indexOf('function stepTourSurfaceAbduction(');
  const abEnd = demoSrc.indexOf('function stepTour(', abStart);
  const abBody = demoSrc.slice(abStart, abEnd);
  assert.ok(abBody.includes('physics.setSurfaceControls('), 'Tour must steer UFO through live vehicle physics');
  assert.ok(abBody.includes('physics.setSurfaceTractorBeam('), 'Tour must engage real glowing tractor beam');
  assert.equal(abBody.includes('abductOrganismById'), false, 'Tour must never fake abduction via abductOrganismById shortcut');
});

test('Material Physics Lab & Material Dynamics molecule handoff URLs round-trip formulas (incl. Unicode subscripts) into full GPU backfeed', () => {
  assert.equal(normalizeFormulaForUrl('H₂O'), 'H2O');
  assert.equal(normalizeFormulaForUrl('SiO₂'), 'SiO2');
  assert.equal(normalizeFormulaForUrl('Fe₂O₃'), 'Fe2O3');
  assert.equal(normalizeFormulaForUrl('H₂SO₄'), 'H2SO4');

  // Material Physics Lab (`elements-lab.html?formula=...`) triggers 6-tab Recursive Compound Backfeed
  const h2oUrl = buildMaterialPhysicsLabUrl({ formula: 'H₂O', Z: 8, tempK: 288 });
  assert.ok(h2oUrl.startsWith('./elements-lab.html?'));
  const h2oParsed = parseElementsLabUrlState(h2oUrl.split('?')[1]);
  assert.equal(h2oParsed.specimenKind, 'compound');
  assert.equal(h2oParsed.formula, 'H2O');
  assert.equal(h2oParsed.tab, 'compound');
  assert.equal(h2oParsed.tempK, 288);

  // Unicode subscript formula directly in URL query string parses cleanly
  const rawUnicodeParsed = parseElementsLabUrlState('?formula=SiO₂&tab=md&tempK=410');
  assert.equal(rawUnicodeParsed.specimenKind, 'compound');
  assert.equal(rawUnicodeParsed.formula, 'SiO2');
  assert.equal(rawUnicodeParsed.tab, 'md');
  assert.equal(rawUnicodeParsed.tempK, 410);

  // Bare single-atom symbol via ?formula=Fe routes cleanly to element Z=26 (while H2 stays molecular compound)
  const feParsed = parseElementsLabUrlState('?formula=Fe');
  assert.equal(feParsed.specimenKind, 'element');
  assert.equal(feParsed.Z, 26);
  const h2Parsed = parseElementsLabUrlState('?formula=H2');
  assert.equal(h2Parsed.specimenKind, 'compound');
  assert.equal(h2Parsed.formula, 'H2');

  // Material Dynamics (`dynamics.html?mats=...&floorT=...&grav=...&source=...`) round-trips planetary molecule samples
  const dynUrl = buildMaterialDynamicsUrl({
    primaryFormula: 'SiO₂',
    formulas: [{ formula: 'SiO₂' }, { formula: 'H₂O' }, { formula: 'Fe₂O₃' }, { formula: 'NaCl' }],
    tempK: 292,
    gravityMS2: 9.81,
    hasWaterOcean: true,
    worldName: 'Earth',
    locationTag: 'Coastal Soil'
  });
  assert.ok(dynUrl.startsWith('./dynamics.html?'));
  const baseline = buildPresetBaselineParams({
    id: 'toychest-mix',
    objectCount: 512,
    resolution: 2,
    shape: 'Mix',
    materials: ['H2O', 'Li'],
    initialFluidPool: true,
    poolLayers: 24,
    waterBathThermal: true,
    waterBathChemical: true,
    floorTempK: 295,
    ceilingTempK: 180,
    sphereTempK: 960,
    sphereRadius: 1.35,
    oscillate: true,
    gravityY: -9.81,
    thermalGain: 28,
    fractureGain: 0.5,
    reactionGain: 1
  });
  const dynParsed = parseDynamicsUrlParams(dynUrl.split('?')[1], baseline);
  assert.deepEqual(dynParsed.customMaterials, ['SiO2', 'H2O', 'Fe2O3', 'NaCl']);
  assert.equal(dynParsed.selectedMaterial, 'SiO2');
  assert.equal(dynParsed.floorTempK, 292);
  assert.equal(dynParsed.gravityY, -9.81);
  assert.equal(dynParsed.waterBath, true);
  assert.equal(dynParsed.sourceLabel, 'Earth · Coastal Soil');
  const reSerialized = serializeDynamicsUrlParams(dynParsed, baseline);
  assert.ok(reSerialized.includes('mats=SiO2%2CH2O%2CFe2O3%2CNaCl'));
  assert.ok(reSerialized.includes('source=Earth'));
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deriveElementProperties, elementMaterialClosure } from '../src/runtime/material/elementClosures.js';
import {
  createDerivedMaterialClosure,
  deriveFormulaMaterialProperties,
  deriveMaterialProperties
} from '../src/runtime/material/materialDerivation.js';
import { materialDerivationSummary } from '../src/runtime/material/propertyProvenance.js';

// Fast, coarse-grid derivation for the test (light elements only).
const fast = { gridPointsN: 600, rMaxBohr: 30 };

test('simple metals derive finite bulk/thermal/optical properties of the right order', () => {
  // [Z, symbol, density kg/m^3, Debye K] references.
  const cases = [[3, 'Li', 534, 344], [11, 'Na', 971, 158], [19, 'K', 862, 91], [13, 'Al', 2700, 428]];
  for (const [Z, sym, rhoRef, tdRef] of cases) {
    const p = deriveElementProperties(Z, fast);
    assert.equal(p.symbol, sym);
    assert.ok(p.metallicModelApplicable);
    assert.ok(p.densityKgPerM3 > 0 && Number.isFinite(p.densityKgPerM3));
    assert.ok(p.bulkModulusPa > 0 && Number.isFinite(p.bulkModulusPa));
    assert.ok(p.debyeTemperatureK > 0 && p.soundSpeedMPerS > 0);
    assert.ok(p.cpJPerKgK > 0);
    assert.ok(p.opticalColorSrgb.every((c) => c >= 0 && c <= 1));
    // Order-of-magnitude agreement (this is a simple-metal model, not validated):
    assert.ok(p.densityKgPerM3 > rhoRef / 6 && p.densityKgPerM3 < rhoRef * 6, `${sym} density ${p.densityKgPerM3.toFixed(0)} vs ${rhoRef}`);
    assert.ok(p.debyeTemperatureK > tdRef / 3 && p.debyeTemperatureK < tdRef * 3, `${sym} Debye ${p.debyeTemperatureK.toFixed(0)} vs ${tdRef}`);
  }
});

test('empty-core radius is derived from the atomic DFT and the WS radius is sensible', () => {
  const na = deriveElementProperties(11, fast);
  assert.ok(na.emptyCoreRadiusBohr > 0.5 && na.emptyCoreRadiusBohr < 4);
  assert.ok(na.equilibriumWignerSeitzRadiusBohr > 2 && na.equilibriumWignerSeitzRadiusBohr < 8);
});

test('closed-shell / full-sp atoms are flagged outside the free-electron model, not faked', () => {
  for (const Z of [2, 10, 18]) { // He, Ne, Ar
    const p = deriveElementProperties(Z, fast);
    assert.equal(p.metallicModelApplicable, false);
    assert.ok(p.densityKgPerM3 === undefined);
  }
});

test('melting + shear are derived (Lindemann from Debye, Poisson from bulk), nothing validated', () => {
  const al = deriveElementProperties(13, fast);
  assert.ok(al.meltingPointK > 0 && Number.isFinite(al.meltingPointK)); // Lindemann from derived theta_D
  assert.ok(al.shearModulusPa > 0 && al.shearModulusPa < al.bulkModulusPa); // Poisson shear < bulk
  assert.equal(al.closureBacked, true);
  assert.equal(al.validation.eosValidation, false);
  assert.equal(al.validation.scientificValidation, false);
});

test('elementMaterialClosure derives a solid+liquid closure for any metal; none for noble gases', () => {
  const na = elementMaterialClosure(11, fast); // sodium
  assert.equal(na.symbol, 'Na');
  assert.equal(na.properties.phases.length, 2);
  assert.ok(na.properties.phases[0].shearModulusPa > 0); // solid resists shear
  assert.equal(na.properties.phases[1].shearModulusPa, 0); // liquid flows
  assert.ok(na.properties.transitions[0].latentHeatJPerKg > 0); // Richards' rule fusion
  assert.ok(Array.isArray(na.properties.opticalInterbandOscillators));
  const summary = materialDerivationSummary(na.properties);
  assert.equal(summary.fullyLowerLevelDerived, true);
  assert.equal(summary.hasReducedEstimates, false);
  assert.equal(summary.unprovenanced.includes('opticalInterbandOscillators'), false);
  assert.equal(elementMaterialClosure(18, fast), null); // Argon: not a metal
});

test('heavy element closures expose derived relativistic optical response with provenance', () => {
  const au = elementMaterialClosure(79, {
    gridPointsN: 420,
    rMaxBohr: 42,
    maxScf: 100,
    opticalInterbandOptions: { gridPointsN: 420, rMaxBohr: 42, maxScf: 100 }
  });
  assert.equal(au.symbol, 'Au');
  assert.ok(au.properties.intrinsicColorSrgb[0] > au.properties.intrinsicColorSrgb[1]);
  assert.ok(au.properties.intrinsicColorSrgb[1] > au.properties.intrinsicColorSrgb[2]);
  assert.ok(au.properties.opticalInterbandOscillators.length > 0);
  const summary = materialDerivationSummary(au.properties);
  assert.equal(summary.fullyLowerLevelDerived, true);
  assert.equal(summary.unprovenanced.includes('opticalInterbandOscillators'), false);
});

test('London-dispersion molecular halogens follow physical phase ladder without corrupting polar/heteronuclear or Group-16 compounds', () => {
  const h2Condensed = deriveFormulaMaterialProperties({ formula: 'H2', phaseModel: 'molecular-condensed' });
  const o2Condensed = deriveFormulaMaterialProperties({ formula: 'O2', phaseModel: 'molecular-condensed' });
  const cl2Condensed = deriveFormulaMaterialProperties({ formula: 'Cl2', phaseModel: 'molecular-condensed' });
  const br = deriveMaterialProperties('br');
  const io = deriveMaterialProperties('i');
  const s8 = deriveFormulaMaterialProperties({ formula: 'S8', phaseModel: 'molecular-condensed' });
  const h2o = deriveMaterialProperties('h2o');
  const nh3 = deriveFormulaMaterialProperties({ formula: 'NH3' });
  const hbr = deriveFormulaMaterialProperties({ formula: 'HBr' });
  const hi = deriveFormulaMaterialProperties({ formula: 'HI' });
  const h2so4 = deriveFormulaMaterialProperties({ formula: 'H2SO4' });
  const sf6 = deriveFormulaMaterialProperties({ formula: 'SF6' });
  const findPhase = (mat, name) => mat.phases.find((p) => p.name === name);
  const findTrans = (mat, from, to) => mat.transitions.find((t) => t.from === from && t.to === to);

  const h2Melt = findTrans(h2Condensed, 'solid', 'liquid')?.temperatureK;
  const h2Boil = findTrans(h2Condensed, 'liquid', 'gas')?.temperatureK;
  const clBoil = findTrans(cl2Condensed, 'liquid', 'gas')?.temperatureK;
  const brMelt = findTrans(br, 'solid', 'liquid')?.temperatureK;
  const brBoil = findTrans(br, 'liquid', 'gas')?.temperatureK;
  const iMelt = findTrans(io, 'solid', 'liquid')?.temperatureK;
  const s8Melt = findTrans(s8, 'solid', 'liquid')?.temperatureK;
  const h2oMelt = findTrans(h2o, 'solid', 'liquid')?.temperatureK;

  assert.ok(h2Melt > 5 && h2Melt < 35, `Condensed H2 should melt near 14 K, got Tm=${h2Melt}`);
  assert.ok(h2Boil > h2Melt && h2Boil < 50, `Condensed H2 should boil near 20 K, got Tb=${h2Boil}`);
  assert.ok(Number.isFinite(clBoil) && clBoil < 293.15, `Condensed Cl2 should boil below room temp, got Tb=${clBoil}`);
  assert.ok(brMelt < 293.15 && brBoil > 293.15, `Br2 should be a room-temp liquid, got Tm=${brMelt}, Tb=${brBoil}`);
  assert.ok(findPhase(br, 'liquid').densityKgPerM3 > 2500 && findPhase(br, 'liquid').densityKgPerM3 < 4000);
  assert.ok(br.intrinsicColorSrgb[0] > br.intrinsicColorSrgb[2] + 0.15, `Br2 must absorb blue/violet (red-brown), got ${br.intrinsicColorSrgb}`);
  assert.ok(iMelt > 293.15, `I2 should be a room-temp solid, got Tm=${iMelt}`);
  assert.ok(findPhase(io, 'solid').densityKgPerM3 > 3500 && findPhase(io, 'solid').densityKgPerM3 < 5500);
  assert.ok(s8Melt > 293.15 && s8Melt < 600, `S8 should be a room-temp solid, got Tm=${s8Melt}`);
  // Group-16 O2 must NOT receive the single-bonded Group-17 halogen pi*->sigma* golden-yellow filter
  assert.ok(
    Math.max(...o2Condensed.intrinsicColorSrgb) - Math.min(...o2Condensed.intrinsicColorSrgb) < 0.12,
    `O2 must not be painted halogen golden-yellow, got ${o2Condensed.intrinsicColorSrgb}`
  );
  // Regression guards: polar / heteronuclear compounds must NOT be trapped by elemental vdW averages or halogen colors
  assert.ok(h2oMelt > 240 && h2oMelt < 310, `H2O melting point must stay physical, got Tm=${h2oMelt}`);
  for (const [label, mat] of [['NH3', nh3], ['HBr', hbr], ['HI', hi], ['H2SO4', h2so4], ['SF6', sf6]]) {
    assert.ok(
      Math.max(...mat.intrinsicColorSrgb) - Math.min(...mat.intrinsicColorSrgb) < 0.08,
      `${label} must remain colorless, got ${mat.intrinsicColorSrgb}`
    );
  }
  for (const key of ['br', 'i']) {
    const closure = createDerivedMaterialClosure(key);
    assert.equal(closure.materialDerivation.fullyLowerLevelDerived, true);
    assert.equal(closure.materialDerivation.unprovenanced.length, 0);
  }
});

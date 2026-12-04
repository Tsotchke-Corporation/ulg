import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deriveElementProperties, elementMaterialClosure } from '../src/runtime/material/elementClosures.js';
import {
  createDerivedMaterialClosure,
  deriveFormulaMaterialProperties,
  deriveMaterialProperties,
  resolveMaterialSpec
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

test('Exact Ashcroft-Langreth polyvalent jellium & Kapustinskii atomic-DFT ionic lattice model derive realistic oxides and halides', () => {
  const mg = deriveElementProperties(12, fast);
  const al = deriveElementProperties(13, fast);
  const pd = deriveElementProperties(46, { gridPointsN: 420, rMaxBohr: 40, maxScf: 120 });
  assert.ok(mg.densityKgPerM3 > 1000 && mg.densityKgPerM3 < 2400, `Mg density=${mg.densityKgPerM3}`);
  assert.ok(al.densityKgPerM3 > 1700 && al.densityKgPerM3 < 3500, `Al density=${al.densityKgPerM3}`);
  assert.ok(mg.bulkModulusPa / 1e9 > 20 && mg.bulkModulusPa / 1e9 < 70, `Mg B=${mg.bulkModulusPa / 1e9} GPa`);
  assert.ok(al.meltingPointK > 550 && al.meltingPointK < 2200, `Al Tm=${al.meltingPointK} must not exceed Tungsten`);
  assert.ok(mg.meltingPointK > 450 && mg.meltingPointK < 1500, `Mg Tm=${mg.meltingPointK}`);
  assert.equal(pd.metallicModelApplicable, true, 'Pd (4d10 5s0) must classify as metallic, not molecular-vdw');

  const findPhase = (mat, name) => mat.phases.find((p) => p.name === name);
  const findTrans = (mat, from, to) => mat.transitions.find((t) => t.from === from && t.to === to);

  // Refractory metal oxides (e.g. MgO from Mg + O, CaO, Al2O3, SnO2) must be dense high-melting ionic ceramics, NOT 34 K cryogenic gases!
  const mgo = deriveMaterialProperties('MgO');
  const mgoSolid = findPhase(mgo, 'solid');
  const mgoMelt = findTrans(mgo, 'solid', 'liquid')?.temperatureK;
  assert.ok(mgoSolid.densityKgPerM3 > 2500 && mgoSolid.densityKgPerM3 < 4200, `MgO rho=${mgoSolid.densityKgPerM3}`);
  assert.ok(mgoMelt > 2000 && mgoMelt < 3600, `MgO Tm=${mgoMelt}`);
  assert.ok(mgoSolid.bulkModulusPa / 1e9 > 90 && mgoSolid.bulkModulusPa / 1e9 < 240, `MgO K=${mgoSolid.bulkModulusPa / 1e9} GPa`);

  // Alkali halides (NaCl, LiCl, KBr), sulfides (FeS), polyatomic salts (KNO3, MgSO4), and Fajans-covalent AlI3
  for (const [formula, rhoMin, tmMin, tmMax] of [
    ['NaCl', 1700, 650, 1400],
    ['LiCl', 1700, 650, 1400],
    ['KBr', 2100, 600, 1300],
    ['FeS', 3000, 1200, 3200],
    ['KNO3', 1400, 450, 1050],
    ['MgSO4', 1400, 800, 1800],
    ['AlI3', 3200, 300, 750],
    ['SnO2', 4200, 1600, 3450],
    ['Na2O', 1900, 1100, 2200],
    ['K2O', 1800, 900, 2000],
    ['Mg2SiO4', 2000, 1800, 3000],
    ['WO3', 5000, 1400, 2600]
  ]) {
    const mat = deriveMaterialProperties(formula);
    const sp = findPhase(mat, 'solid');
    const tm = findTrans(mat, 'solid', 'liquid')?.temperatureK;
    assert.ok(sp.densityKgPerM3 > rhoMin, `${formula} solid rho=${sp.densityKgPerM3} must exceed ${rhoMin}`);
    assert.ok(tm >= tmMin && tm <= tmMax, `${formula} Tm=${tm} must lie in [${tmMin}, ${tmMax}] K`);
    const summary = materialDerivationSummary(mat);
    assert.equal(summary.fullyLowerLevelDerived, true, `${formula} must remain fully lower-level derived`);
    assert.equal(summary.unprovenanced.length, 0, `${formula} must have zero unprovenanced fields`);
  }
  // Antifluorite C1 geometry keeps Na2O/K2O density physical (< 2800 kg/m3, not 4700 kg/m3) & SiO4^4- stiff
  assert.ok(findPhase(deriveFormulaMaterialProperties({ formula: 'Na2O' }), 'solid').densityKgPerM3 < 2800, 'Na2O must not over-pack above 2800 kg/m3');
  assert.ok(findPhase(deriveFormulaMaterialProperties({ formula: 'Mg2SiO4' }), 'solid').bulkModulusPa / 1e9 > 40, 'Mg2SiO4 SiO4^4- must exceed 40 GPa');
  // Two-uppercase diatomic molecular formulas must NOT be hijacked as elements in resolveMaterialSpec
  for (const [mol, elem] of [['CO', 'Co'], ['HF', 'Hf'], ['NO', 'No'], ['CS', 'Cs']]) {
    assert.equal(resolveMaterialSpec(mol).phaseModel, 'molecular-condensed', `${mol} must resolve as molecular-condensed`);
    assert.equal(resolveMaterialSpec(elem).phaseModel, 'element', `${elem} must resolve as element`);
  }
  // Leading-parenthesis formulas ((NH4)2SO4, (NH4)2CO3, (NH4)3PO4, (CH3)2Hg) must resolve cleanly,
  // while blank/null/bare-paren inputs must throw a clean Error (never a TypeError)
  for (const [formula, expectedAtoms] of [['(NH4)2SO4', 15], ['(NH4)2CO3', 14], ['(NH4)3PO4', 20], ['(CH3)2Hg', 9]]) {
    assert.equal(resolveMaterialSpec(formula).formula, formula, `${formula} must resolve via resolveMaterialSpec`);
    const mat = deriveFormulaMaterialProperties({ formula });
    assert.equal(mat.atomsPerFormula, expectedAtoms, `${formula} atomsPerFormula`);
  }
  for (const bad of ['', '   ', null, '()']) {
    assert.throws(() => resolveMaterialSpec(bad), (err) => !(err instanceof TypeError) && /Cannot resolve material spec/.test(err.message));
  }
  // Amide H-volume expansion, divalent hydrogen phosphate stoichiometry (no double hCount subtraction), halates & PbN6 azide
  const nanh2 = deriveFormulaMaterialProperties({ formula: 'NaNH2' });
  const linh2 = deriveFormulaMaterialProperties({ formula: 'LiNH2' });
  const cahpo4 = deriveFormulaMaterialProperties({ formula: 'CaHPO4' });
  const pbn6 = deriveFormulaMaterialProperties({ formula: 'PbN6' });
  assert.ok(findPhase(nanh2, 'solid').densityKgPerM3 < 1800 && findPhase(nanh2, 'solid').densityKgPerM3 > 1100, `NaNH2 rho=${findPhase(nanh2, 'solid').densityKgPerM3}`);
  assert.ok(findPhase(linh2, 'solid').densityKgPerM3 < 1550 && findPhase(linh2, 'solid').densityKgPerM3 > 900, `LiNH2 rho=${findPhase(linh2, 'solid').densityKgPerM3}`);
  assert.ok(findPhase(cahpo4, 'solid').bulkModulusPa / 1e9 > 18 && findTrans(cahpo4, 'solid', 'liquid').temperatureK > 1300, 'CaHPO4 must retain divalent HPO4^2- charge');
  assert.ok(findPhase(pbn6, 'solid').densityKgPerM3 > 3000 && findTrans(pbn6, 'solid', 'liquid').temperatureK > 800, 'PbN6 must classify as ionic azide like BaN6');

  // Negative controls: covalent p-block compounds (PCl3), volatile molecular halides/oxides/trioxohalides
  // (TiCl4, UF6, OsO4, Mn2O7, CrO3, ReO3Cl, MnO3F, MnO3Cl, OsO3F2), organometallics (Hg(CH3)2, Al(CH3)3),
  // borohydrides (NaBH4), metal carbonyls (Fe(CO)5), covalent carbides (Mg2C, Al4C3), and metal alloys (CuPd)
  for (const [formula, tmCeiling, rhoCeiling, kGpaCeiling] of [
    ['PCl3', 500, 5000, 50],
    ['TiCl4', 500, 5000, 50],
    ['UF6', 700, 8000, 50],
    ['OsO4', 700, 8000, 50],
    ['Mn2O7', 600, 5000, 50],
    ['CrO3', 600, 5000, 50],
    ['ReO3Cl', 600, 5000, 5],
    ['MnO3F', 600, 4000, 5],
    ['MnO3Cl', 600, 4000, 5],
    ['OsO3F2', 700, 5000, 5],
    ['Hg(CH3)2', 600, 4000, 50],
    ['Al(CH3)3', 700, 2000, 50],
    ['NaBH4', 700, 2500, 50],
    ['Fe(CO)5', 600, 3000, 50],
    ['Mg2C', 800, 3500, 50],
    ['Al4C3', 900, 3500, 50],
    ['CuPd', 500, 15000, 50]
  ]) {
    const mat = deriveFormulaMaterialProperties({ formula });
    const sp = findPhase(mat, 'solid');
    const tm = findTrans(mat, 'solid', 'liquid')?.temperatureK ?? 0;
    assert.ok(tm < tmCeiling, `${formula} must NOT be misclassified as a refractory Kapustinskii crystal (Tm=${tm})`);
    assert.ok(sp.densityKgPerM3 < rhoCeiling, `${formula} rho=${sp.densityKgPerM3} must stay below ${rhoCeiling}`);
    assert.ok((sp.bulkModulusPa / 1e9) < kGpaCeiling, `${formula} K=${sp.bulkModulusPa / 1e9} GPa must stay below ${kGpaCeiling}`);
  }
});

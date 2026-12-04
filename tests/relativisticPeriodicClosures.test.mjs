import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ELEMENT_CLOSURE_GENERATOR_FINGERPRINT,
  clearElementClosureCaches,
  deriveElementProperties,
  elementMaterialClosure
} from '../src/runtime/material/elementClosures.js';
import { materialDerivationSummary } from '../src/runtime/material/propertyProvenance.js';
import { createMaterialResolverPipeline } from '../src/runtime/material/materialResolverPipeline.js';

const FAST = { gridPointsN: 420, rMaxBohr: 36, maxScf: 200 };

test('relativistic 6s contraction melts Mercury (Hg Z=80) at room temperature while non-relativistic Hg stays solid', () => {
  clearElementClosureCaches();
  const hgRel = deriveElementProperties(80, { ...FAST, scalarRelativistic: true });
  const hgNonRel = deriveElementProperties(80, { ...FAST, scalarRelativistic: false });

  assert.equal(hgRel.symbol, 'Hg');
  assert.equal(hgRel.bondingClass, 'closed-d10-s2-metal');
  assert.equal(hgRel.standardPhaseAt298K, 'liquid', `relativistic Hg should be liquid at 293K (Tm=${hgRel.meltingPointK.toFixed(1)}K, Tb=${hgRel.boilingPointK.toFixed(1)}K)`);
  assert.ok(hgRel.meltingPointK < 293.15 && hgRel.boilingPointK > 293.15);
  assert.ok(hgRel.densityKgPerM3 > 10000 && hgRel.densityKgPerM3 < 20000);

  // Without scalar relativity, 6s does not contract strongly enough to melt Hg at ambient temperature!
  assert.equal(hgNonRel.standardPhaseAt298K, 'solid', `non-relativistic Hg should stay solid (Tm=${hgNonRel.meltingPointK.toFixed(1)}K)`);
  assert.ok(hgNonRel.meltingPointK > hgRel.meltingPointK + 80, 'relativity must depress Hg melting point by > 80 K');

  // Group 12 monotonic trend: Zn > Cd > Hg (Zn and Cd solid, Hg liquid)
  const zn = deriveElementProperties(30, FAST);
  const cd = deriveElementProperties(48, FAST);
  assert.equal(zn.standardPhaseAt298K, 'solid');
  assert.equal(cd.standardPhaseAt298K, 'solid');
  assert.ok(zn.meltingPointK > cd.meltingPointK && cd.meltingPointK > hgRel.meltingPointK);
});

test('universal London VdW dispersion gets halogen & diatomic states right: H/N/O/F/Cl gas, Br liquid, I solid', () => {
  for (const Z of [1, 7, 8, 9, 17]) {
    const p = deriveElementProperties(Z, FAST);
    assert.equal(p.bondingClass, 'molecular-vdw');
    assert.equal(p.standardPhaseAt298K, 'gas', `Z=${Z} (${p.symbol}) expected gas, got Tm=${p.meltingPointK.toFixed(0)}K Tb=${p.boilingPointK.toFixed(0)}K`);
  }
  const br = deriveElementProperties(35, FAST);
  assert.equal(br.bondingClass, 'molecular-vdw');
  assert.equal(br.standardPhaseAt298K, 'liquid', `Br expected liquid at 293K (Tm=${br.meltingPointK.toFixed(0)}K Tb=${br.boilingPointK.toFixed(0)}K)`);

  const iodine = deriveElementProperties(53, FAST);
  assert.equal(iodine.bondingClass, 'molecular-vdw');
  assert.equal(iodine.standardPhaseAt298K, 'solid', `I expected solid at 293K (Tm=${iodine.meltingPointK.toFixed(0)}K)`);
  assert.ok(iodine.meltingPointK > br.meltingPointK && br.meltingPointK > deriveElementProperties(17, FAST).meltingPointK);
});

test('transition, coinage, and post-transition metals get physical stiffness, melting points, and distinct Cu/Ag/Au optics', () => {
  const fe = deriveElementProperties(26, FAST);
  const cu = deriveElementProperties(29, { ...FAST, opticalInterbandOptions: FAST });
  const ag = deriveElementProperties(47, { ...FAST, opticalInterbandOptions: FAST });
  const au = deriveElementProperties(79, { ...FAST, opticalInterbandOptions: FAST });
  const ga = deriveElementProperties(31, FAST);
  const pb = deriveElementProperties(82, FAST);

  assert.ok(fe.meltingPointK > 1200 && fe.meltingPointK < 2500);
  assert.ok(fe.bulkModulusPa > 80e9);
  assert.ok(au.meltingPointK > 900 && au.densityKgPerM3 > 14000 && au.bulkModulusPa > 70e9);
  assert.ok(cu.meltingPointK > 600 && cu.densityKgPerM3 > 6000 && cu.bulkModulusPa > 60e9);
  assert.ok(ga.meltingPointK > 250 && ga.meltingPointK < 450, `Ga should be a low-melting solid, got ${ga.meltingPointK}K`);
  assert.equal(pb.standardPhaseAt298K, 'solid', `Pb should be solid at 293K, got Tm=${pb.meltingPointK}K`);

  // First-principles spin-orbit Drude-Lorentz optics separate Au (yellow) & Cu (copper) from Ag (silver)!
  const [cuR, cuG, cuB] = cu.opticalColorSrgb;
  const [agR, agG, agB] = ag.opticalColorSrgb;
  const [auR, auG, auB] = au.opticalColorSrgb;
  assert.ok(auR > auG && auG > auB && (auR - auB) > 0.15, `Au should be golden yellow: ${au.opticalColorSrgb}`);
  assert.ok(cuR > cuG && cuG > cuB, `Cu should be warm copper: ${cu.opticalColorSrgb}`);
  assert.ok((agR - agB) < (auR - auB), `Ag (${ag.opticalColorSrgb}) should be more neutral silver than Au (${au.opticalColorSrgb})`);
});

test('elementMaterialClosure supports 3-phase vaporization (solid->liquid->gas) with complete provenance and content-addressed MaterialResolverPipeline caching', async () => {
  const hgClosure = elementMaterialClosure(80, { ...FAST, includeGasPhase: true });
  assert.equal(hgClosure.symbol, 'Hg');
  assert.equal(hgClosure.properties.phases.length, 3);
  assert.equal(hgClosure.properties.transitions.length, 2);
  assert.equal(hgClosure.properties.standardPhaseAt298K, 'liquid');
  const sum = materialDerivationSummary(hgClosure.properties);
  assert.equal(sum.fullyLowerLevelDerived, true);
  assert.equal(sum.hasReducedEstimates, false);
  assert.deepEqual(sum.unprovenanced, []);

  const pipeline = createMaterialResolverPipeline();
  const first = await pipeline.resolveElement(80, { ...FAST, includeGasPhase: true });
  assert.equal(first.resolverStatus, 'cpu-derived');
  assert.equal(first.properties.standardPhaseAt298K, 'liquid');

  const second = await pipeline.resolveElement(80, { ...FAST, includeGasPhase: true });
  assert.equal(second.resolverStatus, 'cache-hit');
  assert.equal(pipeline.stats().hits, 1);

  // Changing physics fingerprint evicts stale cached entries automatically
  const evicted = pipeline.invalidateForFingerprint(`${ELEMENT_CLOSURE_GENERATOR_FINGERPRINT}::v-next`);
  assert.equal(evicted, 1);
  const third = await pipeline.resolveElement(80, { ...FAST, includeGasPhase: true });
  assert.equal(third.resolverStatus, 'cpu-derived');
  assert.equal(pipeline.stats().staleEvictions, 1);
});

test('first-principles Harrison tight-binding nonmetal & Group-17 spin-orbit gaps, multi-grid stability, parity & tracked provenance', async () => {
  const { deriveMaterialProperties } = await import('../src/runtime/material/materialDerivation.js');
  const { trackedMaterialPropertyPaths, provenanceEntriesForPath } = await import('../src/runtime/material/propertyProvenance.js');

  const h = deriveElementProperties(1, FAST);
  const s = deriveElementProperties(16, FAST);
  const p = deriveElementProperties(15, FAST);
  const se = deriveElementProperties(34, FAST);
  const c = deriveElementProperties(6, FAST);
  const si = deriveElementProperties(14, FAST);
  const b = deriveElementProperties(5, FAST);
  const ge = deriveElementProperties(32, FAST);
  const cl = deriveElementProperties(17, { gridPointsN: 500, rMaxBohr: 36, maxScf: 250 });
  const br = deriveElementProperties(35, { gridPointsN: 500, rMaxBohr: 36, maxScf: 250 });
  const io = deriveElementProperties(53, { gridPointsN: 500, rMaxBohr: 36, maxScf: 250 });
  const at = deriveElementProperties(85, { gridPointsN: 500, rMaxBohr: 36, maxScf: 250 });
  const ts = deriveElementProperties(117, { gridPointsN: 500, rMaxBohr: 36, maxScf: 250 });
  const fe = deriveElementProperties(26, FAST);
  const ar = deriveElementProperties(18, FAST);

  // Metals carry conduction electrons and no insulator gap; noble gases expose deep-UV firstExcitationEv.
  assert.equal(fe.electronicGapEv, null);
  assert.ok(fe.conductionElectronDensityPerM3 > 1e28);
  assert.ok(ar.vdwGasProperties.firstExcitationEv > 6.0, `Ar firstExcitationEv ${ar.vdwGasProperties.firstExcitationEv}`);

  // 1s1 H2 dimer uses Harrison eta_ss_sigma -> deep-UV wide gap (> 10 eV).
  assert.ok(h.electronicGapEv > 10 && h.electronicGapEv < 22, `H2 gap ${h.electronicGapEv} eV`);

  // Covalent networks: wide-gap diamond C > Si > B > Ge (Ge stays well above 0.35 floor!).
  assert.ok(c.electronicGapEv > 4.5 && c.electronicGapEv < 6.5, `diamond C gap ${c.electronicGapEv} eV`);
  assert.ok(si.electronicGapEv > 1.0 && si.electronicGapEv < 1.9, `Si gap ${si.electronicGapEv} eV`);
  assert.ok(b.electronicGapEv > 0.8 && b.electronicGapEv < 1.8, `B gap ${b.electronicGapEv} eV`);
  assert.ok(ge.electronicGapEv > 0.55 && ge.electronicGapEv < 1.1, `Ge gap ${ge.electronicGapEv} eV`);
  assert.ok(c.electronicGapEv > si.electronicGapEv && si.electronicGapEv > ge.electronicGapEv);

  // Molecular p-block chalcogens/pnictogens: S (~2.5 eV lemon yellow) > P (~2.2 eV amber) > Se (~2.1 eV crimson).
  assert.ok(s.electronicGapEv > 2.3 && s.electronicGapEv < 2.8, `S gap ${s.electronicGapEv} eV`);
  assert.ok(se.electronicGapEv > 1.9 && se.electronicGapEv < 2.3, `Se gap ${se.electronicGapEv} eV`);
  assert.ok(p.electronicGapEv > 1.9 && p.electronicGapEv < 2.5, `P gap ${p.electronicGapEv} eV`);

  // Multi-grid stability (exact O(dx^2) trapezoid Hartree + trapezoidal cum/valR2 + interpolated rCore/rHalf/rVdw
  // eliminates grid drift across N=360, 420, 500, 700 for BOTH covalent/chalcogen nonmetals AND all 6 Group-17 halogens!):
  const iGaps = [];
  const geGaps = [];
  const sTms = [];
  const hgTms = [];
  for (const gridPointsN of [360, 420, 500, 700]) {
    const gridOpts = { gridPointsN, rMaxBohr: 36, maxScf: 250 };
    const geG = deriveElementProperties(32, gridOpts);
    const sG = deriveElementProperties(16, gridOpts);
    const seG = deriveElementProperties(34, gridOpts);
    const hgG = deriveElementProperties(80, gridOpts);
    const fG = deriveElementProperties(9, gridOpts);
    const clG = deriveElementProperties(17, gridOpts);
    const brG = deriveElementProperties(35, gridOpts);
    const iG = deriveElementProperties(53, gridOpts);
    const atG = deriveElementProperties(85, gridOpts);
    const tsG = deriveElementProperties(117, gridOpts);
    iGaps.push(iG.electronicGapEv);
    geGaps.push(geG.electronicGapEv);
    sTms.push(sG.meltingPointK);
    hgTms.push(hgG.meltingPointK);
    assert.ok(geG.electronicGapEv > 0.55, `Ge N=${gridPointsN} gap=${geG.electronicGapEv}`);
    assert.ok(sG.opticalColorSrgb[0] > 0.9 && sG.opticalColorSrgb[1] > 0.9 && sG.opticalColorSrgb[2] < 0.4,
      `S N=${gridPointsN} yellow rgb=${sG.opticalColorSrgb}`);
    assert.ok(seG.opticalColorSrgb[0] > 0.9 && seG.opticalColorSrgb[0] > seG.opticalColorSrgb[1] * 1.8 && seG.opticalColorSrgb[2] < 0.1,
      `Se N=${gridPointsN} warm red rgb=${seG.opticalColorSrgb}`);
    assert.ok(fG.opticalColorSrgb[0] > 0.9 && fG.opticalColorSrgb[1] > 0.9 && fG.opticalColorSrgb[2] > 0.6,
      `F N=${gridPointsN} pale yellow-white rgb=${fG.opticalColorSrgb}`);
    assert.ok(clG.opticalColorSrgb[0] > 0.9 && clG.opticalColorSrgb[1] > 0.8 && clG.opticalColorSrgb[2] < 0.2,
      `Cl N=${gridPointsN} yellow-green rgb=${clG.opticalColorSrgb}`);
    assert.ok(brG.opticalColorSrgb[0] > 0.9 && brG.opticalColorSrgb[2] < 0.15 && brG.opticalColorSrgb[0] > brG.opticalColorSrgb[1] * 1.3,
      `Br N=${gridPointsN} red-brown rgb=${brG.opticalColorSrgb}`);
    assert.ok(iG.opticalColorSrgb[0] > iG.opticalColorSrgb[1] + 0.3 && iG.opticalColorSrgb[2] > iG.opticalColorSrgb[1] + 0.25,
      `I N=${gridPointsN} violet-purple rgb=${iG.opticalColorSrgb}`);
    assert.ok(atG.opticalColorSrgb[0] < 0.30 && atG.opticalColorSrgb[1] < 0.15 && atG.opticalColorSrgb[2] < 0.15,
      `At N=${gridPointsN} dark opaque rgb=${atG.opticalColorSrgb}`);
    assert.ok(tsG.opticalColorSrgb.every((ch) => ch < 0.15),
      `Ts N=${gridPointsN} dark opaque rgb=${tsG.opticalColorSrgb}`);
  }
  assert.ok((Math.max(...iGaps) - Math.min(...iGaps)) / Math.min(...iGaps) < 0.01,
    `I electronicGapEv must converge within 1% across N=360..700, got ${JSON.stringify(iGaps)}`);
  assert.ok((Math.max(...geGaps) - Math.min(...geGaps)) / Math.min(...geGaps) < 0.05,
    `Ge electronicGapEv must converge within 5% across N=360..700, got ${JSON.stringify(geGaps)}`);
  assert.ok((Math.max(...sTms) - Math.min(...sTms)) / Math.min(...sTms) < 0.02,
    `S meltingPointK must converge within 2% across N=360..700, got ${JSON.stringify(sTms)}`);
  assert.ok((Math.max(...hgTms) - Math.min(...hgTms)) / Math.min(...hgTms) < 0.03,
    `Hg meltingPointK must converge within 3% across N=360..700, got ${JSON.stringify(hgTms)}`);

  // Group-17 halogens: yellow-green Cl, red-brown Br, deep violet-purple I, dark spin-orbit-collapsed At/Ts (no neon blue!)
  assert.ok(cl.opticalColorSrgb[0] > 0.9 && cl.opticalColorSrgb[1] > 0.8 && cl.opticalColorSrgb[2] < 0.2, `Cl yellow-green ${cl.opticalColorSrgb}`);
  assert.ok(br.opticalColorSrgb[0] > 0.9 && br.opticalColorSrgb[2] < 0.15, `Br red-brown ${br.opticalColorSrgb}`);
  assert.ok(io.opticalColorSrgb[0] > io.opticalColorSrgb[1] + 0.3 && io.opticalColorSrgb[2] > io.opticalColorSrgb[1] + 0.25, `I violet-purple ${io.opticalColorSrgb}`);
  assert.ok(at.opticalColorSrgb[0] < 0.30 && at.opticalColorSrgb[1] < 0.15 && at.opticalColorSrgb[2] < 0.15,
    `At dark opaque (zero neon blue/cyan) ${at.opticalColorSrgb}`);
  assert.ok(ts.opticalColorSrgb.every((ch) => ch < 0.15), `Ts dark opaque ${ts.opticalColorSrgb}`);

  // Single-source-of-truth parity + truthful Group-17 provenance between elementClosures and materialDerivation for Br & I.
  const brMat = deriveMaterialProperties('Br');
  const iMat = deriveMaterialProperties('I');
  assert.equal(brMat.electronicGapEv, br.electronicGapEv, 'Br electronicGapEv must match single source of truth');
  assert.deepEqual(brMat.intrinsicColorSrgb, br.opticalColorSrgb, 'Br sRGB must match single source of truth');
  assert.equal(iMat.electronicGapEv, io.electronicGapEv, 'I electronicGapEv must match single source of truth');
  assert.deepEqual(iMat.intrinsicColorSrgb, io.opticalColorSrgb, 'I sRGB must match single source of truth');
  const iMatProv = provenanceEntriesForPath(iMat, 'electronicGapEv');
  assert.equal(iMatProv.length, 1);
  assert.equal(iMatProv[0].status, 'derived-from-lower-level');
  assert.equal(iMatProv[0].source, 'group17-pi-star-sigma-star+spin-orbit+cie-spectral');

  // Non-vacuous tracked provenance completeness on nonmetal elementMaterialClosure.
  const sClosure = elementMaterialClosure(16, { ...FAST, includeGasPhase: true });
  assert.ok(sClosure.properties.electronicGapEv > 2.3);
  assert.ok(trackedMaterialPropertyPaths(sClosure.properties).includes('electronicGapEv'),
    'electronicGapEv must be tracked by propertyProvenance');
  const gapProv = provenanceEntriesForPath(sClosure.properties, 'electronicGapEv');
  assert.equal(gapProv.length, 1);
  assert.equal(gapProv[0].status, 'derived-from-lower-level');
  assert.match(gapProv[0].source, /harrison/);
  const summary = materialDerivationSummary(sClosure.properties);
  assert.equal(summary.fullyLowerLevelDerived, true);
  assert.equal(summary.hasReducedEstimates, false);
  assert.deepEqual(summary.unprovenanced, []);

  // elementClosureCache must differentiate gridPointsN so callers at different grid resolutions
  // never receive a stale-grid cached closure.
  const ge360Closure = elementMaterialClosure(32, { gridPointsN: 360 });
  const ge500Closure = elementMaterialClosure(32, { gridPointsN: 500 });
  assert.notEqual(ge360Closure, ge500Closure, 'elementClosureCache must separate distinct gridPointsN entries');
});

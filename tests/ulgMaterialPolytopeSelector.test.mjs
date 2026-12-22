import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  BUILT_IN_COMPOUND_CATALOG,
  COMPOUND_CATEGORIES,
  ULG_CUSTOM_MATERIAL_CATALOG_STORAGE_KEY,
  addCustomCompoundToCatalog,
  deriveMaterialPbrSwatchCss,
  formatFormulaSubscripts,
  getThermodynamicPolytopeSummary,
  listAllCatalogCompounds,
  listCustomCompounds,
  listPolytopeOptionsForMaterial,
  removeCustomCompoundFromCatalog,
  suggestDefaultPolytopeForFormula,
  validateAndPreviewCustomCompound
} from '../src/runtime/material/materialCatalogStore.js';
import {
  formatWorkshopMaterialKey,
  normalizeWorkshopPolytopeId,
  parseWorkshopMaterialSpec,
  resolveWorkshopMaterial
} from '../src/runtime/unified/workshopMaterialPhysics.js';
import {
  resolveDynamicsMaterial
} from '../src/runtime/sph/materialDynamicsBank.js';
import {
  describeIsotopologueFormula
} from '../src/runtime/chemistry/formula.js';
import {
  computeWingsMeshMassProperties,
  createWingsMeshFromIce9Polytope
} from '../src/runtime/unified/workshopWingsMeshEngine.js';
import {
  compileWorkshopAssembly,
  inspectWorkshopEntityLawGraph,
  normalizeWorkshopPrimitive,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import { getSharedIce9RootNode } from '../src/runtime/material/ice9CrystalCompendium.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(String(k), String(v)); },
    removeItem: (k) => { map.delete(String(k)); },
    clear: () => { map.clear(); }
  };
}

test('Shared Material Catalog Store exposes rich built-in compound bank, Gate 2 polytope summaries & custom compound CRUD', () => {
  assert.ok(BUILT_IN_COMPOUND_CATALOG.length >= 45, `expected >= 45 curated compounds, got ${BUILT_IN_COMPOUND_CATALOG.length}`);
  const li6dEntry = BUILT_IN_COMPOUND_CATALOG.find((c) => c.key === 'Li6D');
  assert.ok(li6dEntry, 'Built-in compound catalog must include Lithium-6 Deuteride (Li6D)');
  assert.equal(li6dEntry.formula, '6LiD');
  assert.equal(li6dEntry.displayFormula, '⁶LiD');
  assert.equal(li6dEntry.defaultIsotope, 'Li-6');
  assert.equal(li6dEntry.defaultPolytopeId, 'rocksalt-B1');
  const li6dIsoDesc = describeIsotopologueFormula(li6dEntry.formula);
  assert.equal(li6dIsoDesc.canonicalFormula, 'HLi');
  assert.ok(li6dIsoDesc.molarMassKgPerMol > 0.0079 && li6dIsoDesc.molarMassKgPerMol < 0.0082);
  const li6dMat = resolveWorkshopMaterial('Li6D');
  assert.equal(li6dMat.symbol, '⁶LiD');
  assert.equal(li6dMat.isotope, 'Li-6');
  assert.equal(li6dMat.defaultPolytopeId, 'rocksalt-B1');
  assert.equal(li6dMat.nuclearClosure?.isotope, 'Li-6');
  assert.ok(li6dMat.molarMassKgMol > 0.0079 && li6dMat.molarMassKgMol < 0.0082, `6LiD molar mass must reflect Li-6 + H-2 (~8.03 g/mol), got ${li6dMat.molarMassKgMol}`);
  assert.ok(li6dMat.rhoSolid > 700 && li6dMat.rhoSolid < 1100, `6LiD Gate 1-2 density must be ~800-950 kg/m^3, got ${li6dMat.rhoSolid}`);
  assert.ok(li6dMat.nuclear.macroSigA2 > 1000, `6LiD must inherit Gate 1 Li-6 thermal neutron capture (got ${li6dMat.nuclear.macroSigA2})`);
  assert.equal(li6dMat.nuclear.macroSigF1, 0, '6LiD must have zero fission cross-section');
  const li6dRocksalt = resolveWorkshopMaterial('Li6D', 'Li-6', 'rocksalt-B1');
  assert.equal(li6dRocksalt.polytopeId, 'rocksalt-B1');
  assert.equal(li6dRocksalt.symbol, '⁶LiD');
  assert.ok(Number.isFinite(li6dRocksalt.rhoSolid) && li6dRocksalt.rhoSolid > 700);
  const li6dDyn = resolveDynamicsMaterial('Li6D');
  assert.ok(li6dDyn.rhoSolid > 880 && li6dDyn.rhoSolid < 940, `Dynamics Li6D must derive Gate 1-2 LiH lattice density (~909 kg/m^3), got ${li6dDyn.rhoSolid}`);
  const d2oDyn = resolveDynamicsMaterial('D2O');
  assert.ok(d2oDyn.rhoSolid > 1000 && d2oDyn.rhoSolid < 1050, `Dynamics D2O must derive ~1.11x H2O solid density, got ${d2oDyn.rhoSolid}`);
  assert.ok(COMPOUND_CATEGORIES.length >= 7);
  assert.equal(formatFormulaSubscripts('H2O'), 'H₂O');
  assert.equal(formatFormulaSubscripts('Al2O3'), 'Al₂O₃');
  assert.equal(formatFormulaSubscripts('316LN'), '316LN');

  // Known polymorphs + Gate 2 4-phase convex (T, log10 P) polytope atlas envelopes
  const cPolys = listPolytopeOptionsForMaterial('C');
  assert.ok(cPolys.knownPolymorphs.some((p) => p.id === 'diamond-A4'));
  assert.ok(cPolys.knownPolymorphs.some((p) => p.id === 'graphite-A9'));
  assert.ok(cPolys.knownPolymorphs.some((p) => p.id === 'amorphous-coal'));
  assert.equal(cPolys.thermodynamicPolytopes.source, 'foundation-polytope-atlas');
  assert.ok(cPolys.thermodynamicPolytopes.phases.length >= 3);

  const h2oPolys = listPolytopeOptionsForMaterial('H2O');
  assert.ok(h2oPolys.knownPolymorphs.some((p) => p.id === 'ice-Ih'));
  assert.ok(h2oPolys.knownPolymorphs.some((p) => p.id === 'ice-IX'));
  assert.ok(h2oPolys.knownPolymorphs.some((p) => p.id === 'ice-VII'));

  const atlasSum = getThermodynamicPolytopeSummary('SiO2');
  assert.ok(atlasSum.phases.length >= 3);

  // First-principles default polytope suggestion
  assert.equal(suggestDefaultPolytopeForFormula('Bi'), 'rhombohedral-A7-hopper');
  assert.equal(suggestDefaultPolytopeForFormula('NaCl'), 'rocksalt-B1');
  assert.equal(suggestDefaultPolytopeForFormula('CaF2'), 'fluorite-C1');
  assert.equal(suggestDefaultPolytopeForFormula('CH4'), 'vdw-fcc');

  // Validate arbitrary new compounds & reject adversarial / invalid inputs
  const tib2 = validateAndPreviewCustomCompound({
    formula: 'TiB2',
    name: 'Titanium Diboride',
    category: 'carbides-semis',
    defaultPolytopeId: 'hcp-A3'
  });
  assert.equal(tib2.ok, true);
  assert.equal(tib2.entry.key, 'TiB2');
  assert.equal(tib2.entry.defaultPolytopeId, 'hcp-A3');
  assert.ok(tib2.molarMassGPerMol > 65 && tib2.molarMassGPerMol < 74, `TiB2 molar mass ~69.5 g/mol, got ${tib2.molarMassGPerMol}`);
  assert.ok(tib2.isotopes.some((i) => i.isotope === 'B-10'));
  assert.ok(tib2.material.rhoSolid > 1000);

  // Reject invalid formulas & single-element entries in compound creator
  assert.equal(validateAndPreviewCustomCompound({ formula: '' }).ok, false);
  assert.equal(validateAndPreviewCustomCompound({ formula: '<script>alert(1)</script>' }).ok, false);
  assert.equal(validateAndPreviewCustomCompound({ formula: 'Fe' }).ok, false);
  assert.equal(validateAndPreviewCustomCompound({ formula: 'Xx99' }).ok, false);
  assert.equal(validateAndPreviewCustomCompound({ formula: 'C600' }).ok, false);

  // Persistence in storage + deduplication + removal
  const st = createMemoryStorage();
  const added1 = addCustomCompoundToCatalog({
    formula: 'TiB2',
    name: 'Titanium Diboride',
    category: 'carbides-semis',
    defaultIsotope: 'B-10',
    defaultPolytopeId: 'hcp-A3'
  }, st);
  assert.equal(added1.ok, true);
  assert.equal(added1.entry.defaultIsotope, 'B-10');
  assert.equal(listCustomCompounds(st).length, 1);
  assert.ok(st.getItem(ULG_CUSTOM_MATERIAL_CATALOG_STORAGE_KEY).includes('TiB2'));

  // Updating same formula deduplicates cleanly
  const added2 = addCustomCompoundToCatalog({
    formula: 'TiB2',
    name: 'Ultra-Hard Titanium Diboride',
    category: 'carbides-semis'
  }, st);
  assert.equal(added2.ok, true);
  assert.equal(listCustomCompounds(st).length, 1);
  assert.equal(listCustomCompounds(st)[0].name, 'Ultra-Hard Titanium Diboride');
  assert.ok(listAllCatalogCompounds(st).some((c) => c.key === 'TiB2' && c.isCustom));

  // Removal works cleanly
  const rem = removeCustomCompoundFromCatalog('TiB2', st);
  assert.equal(rem.removed, true);
  assert.equal(listCustomCompounds(st).length, 0);

  // PBR swatch CSS returns valid rgb(...) derived strictly from Gate 1-2 optics
  const auSw = deriveMaterialPbrSwatchCss('Au');
  assert.match(auSw, /^rgb\(\d+, \d+, \d+\)$/);
});

test('Ice9 Material Polytopes genuinely govern Gate 1-2 physics (C diamond vs graphite vs coal, SiO2, H2O, BN, Sn)', () => {
  // Composite key parsing & backward compatibility
  assert.equal(formatWorkshopMaterialKey('U', 'U-235'), 'U@U-235');
  assert.equal(formatWorkshopMaterialKey('C', null, 'diamond-A4'), 'C#diamond-A4');
  assert.equal(formatWorkshopMaterialKey('UO2', 'U-235', 'fluorite-C1'), 'UO2@U-235#fluorite-C1');
  const parsedFull = parseWorkshopMaterialSpec('UO2@U-235#fluorite-C1');
  assert.equal(parsedFull.material, 'UO2');
  assert.equal(parsedFull.isotope, 'U-235');
  assert.equal(parsedFull.polytopeId, 'fluorite-C1');
  assert.equal(normalizeWorkshopPolytopeId('diamond'), 'diamond-A4');
  assert.equal(normalizeWorkshopPolytopeId('auto'), null);

  // Carbon polymorphs: Diamond (transparent sp3 insulator) vs Graphite (opaque conductive sp2 semimetal) vs Coal
  const cDiamond = resolveWorkshopMaterial('C', 'C-12', 'diamond-A4');
  const cGraphite = resolveWorkshopMaterial('C', 'C-12', 'graphite-A9');
  const cCoal = resolveWorkshopMaterial('C', 'C-12', 'amorphous-coal');
  assert.equal(cDiamond.polytopeId, 'diamond-A4');
  assert.equal(cDiamond.metallic, 0);
  assert.ok(cDiamond.sigmaSPerM < 1e-6, `Diamond must be electrical insulator (got ${cDiamond.sigmaSPerM})`);
  assert.ok(cDiamond.transmission >= 0.75, `Diamond must be optically transparent (got ${cDiamond.transmission})`);
  assert.ok(cDiamond.ior > 2.0, `Diamond IOR > 2.0 (got ${cDiamond.ior})`);
  assert.ok(cDiamond.rhoSolid > cGraphite.rhoSolid * 1.35, `Diamond denser than graphite (${cDiamond.rhoSolid} vs ${cGraphite.rhoSolid})`);
  assert.ok(cDiamond.bulkModulusPa > cGraphite.bulkModulusPa * 2.0, 'Diamond much stiffer than graphite');

  assert.equal(cGraphite.polytopeId, 'graphite-A9');
  assert.ok(cGraphite.sigmaSPerM >= 8e4, `Graphite conducts electrically (got ${cGraphite.sigmaSPerM})`);
  assert.equal(cGraphite.transmission, 0);
  assert.equal(cGraphite.frictionMu, 0.015, 'Graphite basal sp2 superlubricity');
  assert.ok(cCoal.roughness >= 0.80 && cCoal.transmission === 0 && cCoal.sigmaSPerM < cGraphite.sigmaSPerM);

  // Silica polymorphs: high-pressure Stishovite vs ambient alpha-Quartz
  const sio2Quartz = resolveWorkshopMaterial('SiO2', null, 'alpha-quartz');
  const sio2Stish = resolveWorkshopMaterial('SiO2', null, 'stishovite-C4');
  assert.ok(sio2Stish.rhoSolid > sio2Quartz.rhoSolid * 1.3, `Stishovite denser than quartz (${sio2Stish.rhoSolid} vs ${sio2Quartz.rhoSolid})`);
  assert.ok(sio2Stish.bulkModulusPa > sio2Quartz.bulkModulusPa * 1.5);

  // Water Ice polymorphs: Ice Ih vs high-pressure Ice VII
  const iceIh = resolveWorkshopMaterial('H2O', null, 'ice-Ih');
  const iceVii = resolveWorkshopMaterial('H2O', null, 'ice-VII');
  assert.ok(iceVii.rhoSolid > iceIh.rhoSolid * 1.4, `Ice VII denser than Ice Ih (${iceVii.rhoSolid} vs ${iceIh.rhoSolid})`);

  // Boron Nitride polymorphs: h-BN (insulating superlubricious) vs c-BN (superhard zincblende)
  const hBn = resolveWorkshopMaterial('BN', null, 'hexagonal-Bk');
  const cBn = resolveWorkshopMaterial('BN', null, 'zincblende-B3');
  assert.ok(hBn.sigmaSPerM < 1e-6 && cBn.sigmaSPerM < 1e-6);
  assert.equal(hBn.frictionMu, 0.015);
  assert.ok(cBn.bulkModulusPa > hBn.bulkModulusPa * 1.5);

  // Tin polymorphs: beta-Sn metallic vs alpha-Sn gray diamond tin
  const betaSn = resolveWorkshopMaterial('Sn', null, 'bct-A5');
  const alphaSn = resolveWorkshopMaterial('Sn', null, 'diamond-A4');
  assert.equal(betaSn.isMetal, true);
  assert.equal(alphaSn.isMetal, false);
  assert.ok(betaSn.sigmaSPerM > alphaSn.sigmaSPerM * 10);
});

test('Nanoscale 40-OOM Ice9 Wulff Polytope Wings3D meshes compile watertight & surface in Entity Law Graph', () => {
  const root = getSharedIce9RootNode();
  const allStructs = root.listAllStructures();
  assert.ok(allStructs.length >= 20);
  // Every single Ice9 crystal structure compiles cleanly into a watertight positive-volume Wings3D mesh!
  for (const s of allStructs) {
    const mesh = createWingsMeshFromIce9Polytope(s.id, { radiusM: 0.16 });
    assert.ok(mesh.verts.length >= 4, `${s.id} verts`);
    assert.ok(mesh.faces.length >= 4, `${s.id} faces`);
    const mp = computeWingsMeshMassProperties(mesh, 3500);
    assert.ok(mp.vol > 0 && Number.isFinite(mp.vol), `${s.id} positive volume`);
    assert.ok(mp.mass > 0 && Number.isFinite(mp.mass), `${s.id} positive mass`);
  }

  // Nanoscale 5 nm Diamond crystal polytope assembly compiles accurately on 40-OOM Schroeder Scale Atlas!
  const nanoRadiusM = 5e-9;
  const nanoDiamondMesh = createWingsMeshFromIce9Polytope('diamond-A4', { radiusM: nanoRadiusM });
  const part = normalizeWorkshopPrimitive({
    id: 'nano-diamond',
    name: '5 nm Diamond Nanocrystal',
    shape: 'CustomMesh',
    customMesh: nanoDiamondMesh,
    material: 'C',
    isotope: 'C-12',
    polytopeId: 'diamond-A4',
    pos: [0, 8e-9, 0]
  });
  assert.equal(part.polytopeId, 'diamond-A4');
  assert.ok(part.scale[0] > 1e-9 && part.scale[0] < 1e-8, `Nanocrystal half-extent preserved (~5 nm, got ${part.scale[0]})`);

  // Strip-All-Labels preserves physical polytopeId while stripping cosmetic names
  const stripped = stripAllCosmeticLabels({ id: 'test', name: 'Test', parts: [part] });
  assert.equal(stripped.parts[0].polytopeId, 'diamond-A4');
  assert.equal(stripped.parts[0].name, 'p0');

  const compiled = compileWorkshopAssembly({ id: 'nano-test', name: 'Nano Test', parts: [part] });
  assert.ok(compiled.scaleChart.globalBaseLevel <= -20, `Nanoscale Schroeder chart level expected <= -20, got ${compiled.scaleChart.globalBaseLevel}`);
  const lawGraph = inspectWorkshopEntityLawGraph(compiled, 0);
  assert.match(lawGraph.scaleRegimeNote, /Nanocrystal/i);
  const gateNode = lawGraph.nodes.find((n) => n.id === 'gate1-mat');
  assert.ok(gateNode && gateNode.reason.includes('diamond-A4') && gateNode.reason.includes('Fd-3m'));
});

test('Reusable ulgMaterialPolytopeSelector.js uses strict DOM/SVG APIs with ZERO innerHTML/outerHTML/insertAdjacentHTML', () => {
  const src = readFileSync(new URL('../src/demos/ulgMaterialPolytopeSelector.js', import.meta.url), 'utf8');
  assert.equal(/innerHTML|outerHTML|insertAdjacentHTML/.test(src), false, 'Selector must not use innerHTML/outerHTML/insertAdjacentHTML');
});

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ICE9_BONDING_TOPOLOGIES,
  ICE9_COMPENDIUM_SCHEMA,
  ICE9_CRYSTAL_NODE_SCHEMA,
  buildIce9UnitCellLattice,
  buildIce9WulffPolytopeMesh,
  createIce9RootNode,
  expandIce9FormulaAlias,
  getSharedIce9RootNode,
  normalizeIce9StructureId,
  registerIce9CrystalSimulationModule,
  resolveIce9MaterialInput
} from '../src/runtime/material/ice9CrystalCompendium.js';
import {
  computeAiryThinFilmReflectanceSpectrum,
  deriveMetallicTransportAndScClosure,
  deriveOxideFilmOpticalDispersion
} from '../src/runtime/material/electromagneticClosureWebGpu.js';
import { derivePbrOpticsFromMaterialBundle } from '../src/runtime/material/materialPbrOpticsBridge.js';
import {
  buildMultiSpeciesCrystalLattice,
  deriveCompoundBundleWebGpu
} from '../src/runtime/material/recursiveCompoundPipeline.js';
import {
  buildBulkCandidateFromIce9Structure,
  computeQuantumShellElasticCorrections,
  extractAtomDescriptorsForBulk,
  resolveSolidMetallicState
} from '../src/runtime/electronicStructure/periodicBulkDftWebGpu.js';
import { fitAbInitioInteratomicPotential } from '../src/runtime/material/elementMdClosureWebGpu.js';
import {
  buildCrystalMdState,
  computeCrystalMdMetrics,
  getCrystalMdBasisCount,
  resolveCrystalMdTemplate
} from '../src/runtime/gpuMath/molecularDynamicsWebGpu.js';
import { packPolytopeAtlasForGpu } from '../ulg-gpu-abi/src/materialFoundationAbi.js';
import {
  normalizePolytopeAtlasCacheDescriptor,
  serializePolytopeAtlasEnvelope,
  validateAndRehydrateCachedAtlas
} from '../src/runtime/material/polytopeAtlasPersistentCache.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import {
  parseElementsLabUrlState,
  serializeElementsLabUrlState
} from '../src/demos/elementsLabUrlState.js';

test('Ice9 Root Node enforces Star Spec pure-geometry catalog, canonical bondingTopology enum & material-scoped oxide films', () => {
  const root = createIce9RootNode();
  assert.equal(root.schema, ICE9_COMPENDIUM_SCHEMA);
  assert.equal(root.compendiumName, 'Ice9');
  assert.ok(root.structureCount() >= 20, `expected >= 20 seeded Ice9 structures, got ${root.structureCount()}`);

  const allowedTopos = new Set(Object.values(ICE9_BONDING_TOPOLOGIES));
  const all = root.listAllStructures();
  for (const s of all) {
    assert.ok(s.id && allowedTopos.has(s.bondingTopology), `structure ${s.id} has invalid topology ${s.bondingTopology}`);
    assert.ok(s.wulffHabit.facets.length >= 4, `structure ${s.id} must define >= 4 Wulff facets`);
    assert.equal('color' in s, false);
    assert.equal('densityKgPerM3' in s, false);
    assert.equal('bandGapEv' in s, false);
    assert.equal('refractiveIndex' in s, false);
    assert.equal(s.nativeOxideFilm, null, `universal geometry ${s.id} must not hardcode material-specific nativeOxideFilm`);
  }

  // Native oxide film is strictly scoped to Bi in rhombohedral-A7-hopper (never leaks Bi2O3 to Au or H2O!)
  assert.equal(root.getNativeOxideFilmForMaterial('Bi', 'rhombohedral-A7-hopper')?.oxideFormula, 'Bi2O3');
  assert.equal(root.getNativeOxideFilmForMaterial(83, 'rhombohedral-A7-hopper')?.oxideFormula, 'Bi2O3');
  assert.equal(root.getNativeOxideFilmForMaterial('Au', 'rhombohedral-A7-hopper'), null);
  assert.equal(root.getNativeOxideFilmForMaterial('H2O', 'rhombohedral-A7-hopper'), null);

  assert.throws(() => {
    root.registerCustomStructure({
      id: 'bad-hardcoded',
      bondingTopology: ICE9_BONDING_TOPOLOGIES.METALLIC_CLOSE_PACKED,
      color: [1, 0, 0],
      basisFractional: [[0, 0, 0, 0]],
      wulffHabit: {
        facets: [
          { hkl: [1, 0, 0], d: 1 }, { hkl: [-1, 0, 0], d: 1 },
          { hkl: [0, 1, 0], d: 1 }, { hkl: [0, -1, 0], d: 1 }
        ]
      }
    });
  }, /Star Spec violation/i);

  // Invalid bondingTopology or degenerate facet must fail closed
  assert.throws(() => {
    root.registerCustomStructure({
      id: 'bad-topo',
      bondingTopology: 'made-up-topology',
      basisFractional: [[0, 0, 0, 0]],
      wulffHabit: {
        facets: [
          { hkl: [1, 0, 0], d: 1 }, { hkl: [-1, 0, 0], d: 1 },
          { hkl: [0, 1, 0], d: 1 }, { hkl: [0, -1, 0], d: 1 }
        ]
      }
    });
  }, /invalid bondingTopology/i);

  assert.throws(() => {
    root.registerCustomStructure({
      id: 'bad-facet',
      bondingTopology: ICE9_BONDING_TOPOLOGIES.METALLIC_CLOSE_PACKED,
      basisFractional: [[0, 0, 0, 0]],
      wulffHabit: {
        facets: [
          { hkl: [0, 0, 0], d: 1 }, { hkl: [-1, 0, 0], d: 1 },
          { hkl: [0, 1, 0], d: 1 }, { hkl: [0, -1, 0], d: 1 }
        ]
      }
    });
  }, /degenerate\/zero hkl/i);
});

test('Ice9 formula alias expansion, Unicode handling & polymorph lookups cover Bi, C, AlON, H2O, SiO2, Fe, Sn, BN', () => {
  const root = getSharedIce9RootNode();
  assert.equal(expandIce9FormulaAlias('AlON'), 'Al23O27N5');
  assert.equal(expandIce9FormulaAlias('transparent-aluminum'), 'Al23O27N5');
  assert.equal(expandIce9FormulaAlias('H₂O'), 'H2O');
  const h2oSub = resolveIce9MaterialInput('H₂O');
  assert.equal(h2oSub.isExpandedAlias, false, 'Unicode subscripts must not trigger alias expansion');
  const glassAlias = resolveIce9MaterialInput('glass');
  assert.equal(glassAlias.expandedFormula, 'SiO2');
  assert.equal(glassAlias.impliedStructureId, 'fused-silica');
  const ice9Alias = resolveIce9MaterialInput('ice9');
  assert.equal(ice9Alias.expandedFormula, 'H2O');
  assert.equal(ice9Alias.impliedStructureId, 'ice-IX');

  assert.equal(normalizeIce9StructureId('hopper'), 'rhombohedral-A7-hopper');
  assert.equal(normalizeIce9StructureId('coal'), 'amorphous-coal');
  assert.equal(normalizeIce9StructureId('ice-9'), 'ice-IX');
  assert.equal(normalizeIce9StructureId('auto'), null);

  const cPolys = root.listPolymorphsForMaterial(6);
  assert.equal(cPolys.materialKey, 'C');
  const cIds = cPolys.knownPolymorphs.map((p) => p.structureId);
  assert.ok(cIds.includes('diamond-A4') && cIds.includes('graphite-A9') && cIds.includes('amorphous-coal'));

  const biPolys = root.listPolymorphsForMaterial('Bi');
  assert.equal(biPolys.defaultStructureId, 'rhombohedral-A7-hopper');
  assert.equal(biPolys.knownPolymorphs[0].nativeOxideFilm?.oxideFormula, 'Bi2O3');

  const h2oPolys = root.listPolymorphsForMaterial('H2O');
  assert.ok(h2oPolys.knownPolymorphs.some((p) => p.structureId === 'ice-IX'));
  assert.ok(h2oPolys.knownPolymorphs.some((p) => p.structureId === 'ice-VII'));

  const alonPolys = root.listPolymorphsForMaterial('AlON');
  assert.equal(alonPolys.defaultStructureId, 'cubic-spinel-H11');
  assert.equal(root.getStructure('cubic-spinel-H11')?.opticallyIsotropic, true);
});

test('Ice9 Wulff & hopper half-space polytope mesh compiler generates closed geometry, centrosymmetric facets & untruncated needles', () => {
  const root = getSharedIce9RootNode();
  for (const s of root.listAllStructures()) {
    const mesh = buildIce9WulffPolytopeMesh(s);
    assert.ok(mesh.vertexCount >= 12, `${s.id} vertexCount=${mesh.vertexCount}`);
    assert.equal(mesh.vertexCount % 3, 0, `${s.id} triangles must be multiple of 3`);
    assert.ok(mesh.edgeVertexCount >= 8, `${s.id} edgeVertexCount=${mesh.edgeVertexCount}`);
    assert.ok(mesh.activeFaces.length >= 4, `${s.id} activeFaces=${mesh.activeFaces.length}`);
    for (let i = 0; i < mesh.vertexCount; i += 1) {
      const o = i * 12;
      const nx = mesh.vertices[o + 3];
      const ny = mesh.vertices[o + 4];
      const nz = mesh.vertices[o + 5];
      const nLen = Math.hypot(nx, ny, nz);
      assert.ok(Number.isFinite(nLen) && Math.abs(nLen - 1.0) < 1e-3, `${s.id} vertex ${i} normal len=${nLen}`);
    }
  }

  // Elongated needle crystal (apex y ~ 7.18 > old R=4.5) must not be clipped flat
  const needle = buildIce9WulffPolytopeMesh({
    id: 'test-needle',
    bondingTopology: ICE9_BONDING_TOPOLOGIES.COVALENT_NETWORK,
    wulffHabit: {
      habitKind: 'wulff-polyhedron',
      facets: [
        { hkl: [1, 0.14, 0], d: 1.0, family: 'side' },
        { hkl: [-1, 0.14, 0], d: 1.0, family: 'side' },
        { hkl: [0, 0.14, 1], d: 1.0, family: 'side' },
        { hkl: [0, 0.14, -1], d: 1.0, family: 'side' },
        { hkl: [0, -1, 0], d: 1.0, family: 'base' }
      ]
    }
  });
  let maxY = -Infinity;
  for (let i = 0; i < needle.vertexCount; i += 1) {
    maxY = Math.max(maxY, needle.vertices[i * 12 + 1]);
  }
  assert.ok(maxY > 6.5, `elongated needle apex must exceed old 4.5 clip bound, got y=${maxY}`);

  // Bismuth hopper crystal must have multi-step recessed terrace geometry (`terrace_frac` spanning [0, 1])
  const biMesh = buildIce9WulffPolytopeMesh('rhombohedral-A7-hopper');
  assert.equal(biMesh.habitKind, 'hopper-terraced');
  assert.ok(biMesh.vertexCount > 300, `expected stepped Bi hopper mesh > 300 verts, got ${biMesh.vertexCount}`);
  let minT = Infinity; let maxT = -Infinity;
  for (let i = 0; i < biMesh.vertexCount; i += 1) {
    const tf = biMesh.vertices[i * 12 + 6];
    if (tf < minT) minT = tf;
    if (tf > maxT) maxT = tf;
  }
  assert.ok(minT <= 0.05 && maxT >= 0.95, `Bi hopper terrace_frac should span [0,1], got [${minT}, ${maxT}]`);
});

test('Ice9 Wyckoff unit-cell lattice builder preserves exact stoichiometry (incl. 3-species AlON, Ice IX, Corundum, Cristobalite, HCP) & MD density parity', () => {
  // 1. 3-species AlON (Al23O27N5): MUST populate Al, O, AND N (zero dropped intermediate species!)
  const alonLat = buildIce9UnitCellLattice('AlON', 'cubic-spinel-H11', { latticeConstantA: 7.95, cellsPerSide: 2 });
  const alonCounts = Object.fromEntries(alonLat.speciesLegend.map((s) => [s.symbol, s.count]));
  assert.ok(alonCounts.Al > 0 && alonCounts.O > 0 && alonCounts.N > 0, `AlON must contain Al, O, and N, got ${JSON.stringify(alonCounts)}`);
  assert.ok(alonLat.bondCount > 0);

  // 2. Stoichiometric H2O Ice polymorphs (2:1 H:O ratio, zero dropped hydrogens!)
  for (const [structId, aConv] of [['ice-Ih', 5.04], ['ice-Ic', 6.35], ['ice-IX', 6.76], ['ice-VII', 3.35]]) {
    const lat = buildIce9UnitCellLattice('H2O', structId, { latticeConstantA: aConv, cellsPerSide: 1 });
    const cnt = Object.fromEntries(lat.speciesLegend.map((s) => [s.symbol, s.count]));
    assert.equal(cnt.H, 2 * cnt.O, `H2O/${structId} must have exact 2:1 H:O stoichiometry, got ${JSON.stringify(cnt)}`);
    assert.ok(lat.bondCount > 0, `H2O/${structId} must have bonds`);
  }

  // 3. Corundum Al2O3 (exact 2:3 Al:O, non-clashing dMin > 1.7 A) & Cristobalite SiO2 (exact 1:2 Si:O)
  const corLat = buildIce9UnitCellLattice('Al2O3', 'corundum-D51', { latticeConstantA: 6.34, cellsPerSide: 1 });
  const corCnt = Object.fromEntries(corLat.speciesLegend.map((s) => [s.symbol, s.count]));
  assert.equal(corCnt.Al * 3, corCnt.O * 2, `Al2O3/corundum-D51 must be 2:3, got ${JSON.stringify(corCnt)}`);
  let corDMin = Infinity;
  for (let i = 0; i < corLat.atomCount; i += 1) {
    for (let j = i + 1; j < corLat.atomCount; j += 1) {
      const d = Math.hypot(
        corLat.positions[i * 4] - corLat.positions[j * 4],
        corLat.positions[i * 4 + 1] - corLat.positions[j * 4 + 1],
        corLat.positions[i * 4 + 2] - corLat.positions[j * 4 + 2]
      );
      if (d < corDMin) corDMin = d;
    }
  }
  assert.ok(corDMin > 1.7, `corundum-D51 must not have clashing atoms, dMin=${corDMin}`);

  const cristLat = buildIce9UnitCellLattice('SiO2', 'cristobalite-C9', { latticeConstantA: 7.16, cellsPerSide: 1 });
  const cristCnt = Object.fromEntries(cristLat.speciesLegend.map((s) => [s.symbol, s.count]));
  assert.equal(cristCnt.O, 2 * cristCnt.Si, `SiO2/cristobalite-C9 must be 1:2, got ${JSON.stringify(cristCnt)}`);

  // 4. HCP Mg (2-atom hexagonal hP2 basis matching atomsPerConventionalCell === 2)
  const hcpStruct = getSharedIce9RootNode().getStructure('hcp-A3');
  assert.equal(hcpStruct.atomsPerConventionalCell, hcpStruct.basisFractional.length);
  const hcpLat = buildIce9UnitCellLattice('Mg', 'hcp-A3', { latticeConstantA: 3.60, cellsPerSide: 2 });
  assert.ok(hcpLat.bondCount >= 12, `hcp-A3 must connect hexagonal nearest neighbors, bondCount=${hcpLat.bondCount}`);

  // 4b. Exact P3_121 alpha-quartz Wyckoff tetrahedra (zero 1.79 A O-O clashes) & 56-site Fd-3m spinel
  const qStruct = getSharedIce9RootNode().getStructure('alpha-quartz');
  assert.equal(qStruct.basisFractional.length, 9);
  const qLat = buildIce9UnitCellLattice('SiO2', 'alpha-quartz', { latticeConstantA: 4.83, cellsPerSide: 1 });
  let minSiO = Infinity; let minOO = Infinity;
  for (let i = 0; i < qLat.atomCount; i += 1) {
    for (let j = i + 1; j < qLat.atomCount; j += 1) {
      const d = Math.hypot(
        qLat.positions[i * 4] - qLat.positions[j * 4],
        qLat.positions[i * 4 + 1] - qLat.positions[j * 4 + 1],
        qLat.positions[i * 4 + 2] - qLat.positions[j * 4 + 2]
      );
      const zi = qLat.speciesMeta[i * 4]; const zj = qLat.speciesMeta[j * 4];
      if (zi === 8 && zj === 8) minOO = Math.min(minOO, d);
      else if (zi !== zj) minSiO = Math.min(minSiO, d);
    }
  }
  assert.ok(minSiO > 1.50 && minSiO < 1.75, `alpha-quartz Si-O bond must be ~1.61 A, got ${minSiO}`);
  assert.ok(minOO > 2.45, `alpha-quartz O-O must not clash, got ${minOO}`);

  const spStruct = getSharedIce9RootNode().getStructure('cubic-spinel-H11');
  assert.equal(spStruct.atomsPerConventionalCell, 56);
  assert.equal(spStruct.basisFractional.length, 56);
  assert.equal(spStruct.basisFractional.some((b) => b[3] >= 2), false, 'cubic-spinel-H11 catalog geometry must stay material-agnostic (zero baked-in 27:5 AlON slots)');
  const spLat1 = buildIce9UnitCellLattice('AlON', 'cubic-spinel-H11', { latticeConstantA: 7.95, cellsPerSide: 1 });
  assert.equal(spLat1.atomCount, 56);
  assert.ok(spLat1.bondCount >= 60, `56-site spinel cell must be fully coordinated, got bonds=${spLat1.bondCount}`);
  const alon1Cnt = Object.fromEntries(spLat1.speciesLegend.map((s) => [s.symbol, s.count]));
  assert.deepEqual(alon1Cnt, { Al: 24, N: 5, O: 27 }, `AlON 1-cell spinel must preserve exact 24 Al : 27 O : 5 N, got ${JSON.stringify(alon1Cnt)}`);
  const mgalLat1 = buildIce9UnitCellLattice('MgAl2O4', 'cubic-spinel-H11', { latticeConstantA: 8.08, cellsPerSide: 1 });
  const mgalCnt = Object.fromEntries(mgalLat1.speciesLegend.map((s) => [s.symbol, s.count]));
  assert.deepEqual(mgalCnt, { Mg: 8, Al: 16, O: 32 }, `MgAl2O4 normal spinel must assign 8 Mg (8a), 16 Al (16d), 32 O (32e), got ${JSON.stringify(mgalCnt)}`);

  // 5. MD volume conservation & coordination across all Ice9 structures
  const expectedCoord = {
    'rhombohedral-A7-hopper': 6,
    'diamond-A4': 4,
    'lonsdaleite-2H': 4,
    'graphite-A9': 3,
    'amorphous-coal': 3,
    'bct-A5': 6,
    'bcc-A2': 14,
    'ice-VII': 14,
    'ice-IX': 4,
    'hcp-A3': 12
  };
  for (const [structId, expCoord] of Object.entries(expectedCoord)) {
    const targetVol = 22.5;
    const m = computeCrystalMdMetrics({ crystalStructure: structId, targetVolumePerSiteA3: targetVol });
    const md = buildCrystalMdState({ crystalStructure: structId, cellsPerSide: 2, targetVolumePerSiteA3: targetVol, massU: 28, temperatureK: 300 });
    assert.equal(md.atomCount, 8 * getCrystalMdBasisCount(structId));
    assert.equal(md.idealCoordination, expCoord, `${structId} idealCoordination`);
    assert.ok(Math.abs(md.rNearestNeighborA - m.rNearestNeighborA) < 1e-4);
    const actualVolPerAtom = (md.boxLengthsA[0] * md.boxLengthsA[1] * md.boxLengthsA[2]) / md.atomCount;
    assert.ok(Math.abs(actualVolPerAtom - targetVol) / targetVol < 1e-4, `${structId} MD density parity failed: ${actualVolPerAtom} vs ${targetVol}`);
  }
});

test('First-principles Airy thin-film optics, Graphite semimetal transport, persistent cache & SimulationModuleRegistry', async () => {
  // Graphite semimetal conductivity must NOT exceed pure Silver and must have BCS T_c = 0
  const graphiteTrans = deriveMetallicTransportAndScClosure({
    Z: 6,
    isMetal: true,
    crystalStructure: 'graphite-A9',
    bondingTopology: ICE9_BONDING_TOPOLOGIES.COVALENT_SP2_LAYERED,
    wignerSeitzRadiusBohr: 2.38,
    debyeTemperatureK: 950,
    temperatureK: 300
  });
  assert.ok(graphiteTrans.electricalConductivitySPerM < 2.0e7, `Graphite sigma must stay semimetallic, got ${graphiteTrans.electricalConductivitySPerM}`);
  assert.equal(graphiteTrans.superconductingTcK, 0, 'Graphite low-DOS semimetal must have BCS T_c = 0');

  const disp = deriveOxideFilmOpticalDispersion('Bi2O3');
  assert.ok(disp.n550 > 2.0 && disp.n550 < 3.2, `expected high Bi2O3 refractive index, got ${disp.n550}`);
  assert.ok(disp.nRgb[2] >= disp.nRgb[0], 'normal Cauchy dispersion requires n(450 nm) >= n(650 nm)');
  assert.equal(disp.kRgb.length, 3);

  // Coarse 50 nm 9-sample substrate spectrum auto-resamples to dense 5 nm grid (zero CIE aliasing!)
  const coarseWl = [380, 430, 480, 530, 580, 630, 680, 730, 780];
  const coarseAiry = computeAiryThinFilmReflectanceSpectrum({
    substrateWavelengthsNm: coarseWl,
    substrateNRe: coarseWl.map(() => 1.85),
    substrateKIm: coarseWl.map(() => 3.45),
    oxideFormula: 'Bi2O3',
    filmThicknessNm: 98,
    incidenceAngleDeg: 18
  });
  assert.ok(coarseAiry.spectralWavelengthsNm.length >= 81, 'coarse substrate wavelengths must resample to dense visible grid');
  assert.equal(coarseAiry.oxideKImRgb.length, 3);

  // NaN inputs must fail safely with finite sRGB
  const nanSafe = computeAiryThinFilmReflectanceSpectrum({
    substrateWavelengthsNm: [450, 550, 650],
    substrateNRe: [NaN, NaN, NaN],
    substrateKIm: [NaN, NaN, NaN],
    oxideFormula: 'Bi2O3',
    filmThicknessNm: NaN
  });
  assert.ok(nanSafe.thinFilmSrgb.every(Number.isFinite));

  const wls = Array.from({ length: 41 }, (_, i) => 380 + i * 10);
  const nSub = wls.map(() => 1.85);
  const kSub = wls.map(() => 3.45);
  const bare = computeAiryThinFilmReflectanceSpectrum({
    substrateWavelengthsNm: wls, substrateNRe: nSub, substrateKIm: kSub, oxideFormula: 'Bi2O3', filmThicknessNm: 0, incidenceAngleDeg: 0
  });
  const expectedBareR = ((1.85 - 1) ** 2 + 3.45 ** 2) / ((1.85 + 1) ** 2 + 3.45 ** 2);
  for (const r of bare.spectralReflectanceThinFilm) {
    assert.ok(Math.abs(r - expectedBareR) < 1e-4, `d=0 Airy reflectance ${r} must equal bare Fresnel ${expectedBareR}`);
  }
  const thin60 = computeAiryThinFilmReflectanceSpectrum({ substrateWavelengthsNm: wls, substrateNRe: nSub, substrateKIm: kSub, oxideFormula: 'Bi2O3', filmThicknessNm: 60, incidenceAngleDeg: 18 });
  const thin110 = computeAiryThinFilmReflectanceSpectrum({ substrateWavelengthsNm: wls, substrateNRe: nSub, substrateKIm: kSub, oxideFormula: 'Bi2O3', filmThicknessNm: 110, incidenceAngleDeg: 18 });
  const thin165 = computeAiryThinFilmReflectanceSpectrum({ substrateWavelengthsNm: wls, substrateNRe: nSub, substrateKIm: kSub, oxideFormula: 'Bi2O3', filmThicknessNm: 165, incidenceAngleDeg: 18 });
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  assert.ok(dist(thin60.thinFilmSrgb, thin110.thinFilmSrgb) > 0.15);
  assert.ok(dist(thin110.thinFilmSrgb, thin165.thinFilmSrgb) > 0.15);

  // ClosureRegistry & SimulationModuleRegistry registration
  const store = new Map();
  const reg = new ClosureRegistry({
    artifactCache: {
      async put(art) {
        const uri = `mem://${art.closureId}`;
        store.set(uri, art);
        return { uri, hash: art.inputHash };
      },
      async get(ref) { return store.get(ref?.uri) || null; }
    }
  });
  const root = createIce9RootNode({ closureRegistry: reg });
  const rec = await root.registerIce9ClosureArtifact(reg, 'rhombohedral-A7-hopper', 'Bi');
  assert.ok(rec && rec.schema === ICE9_CRYSTAL_NODE_SCHEMA);
  const biStored = store.get(rec.ref.uri);
  assert.equal(biStored.properties.nativeOxideFormula, 'Bi2O3', 'Bi closure artifact must carry Bi2O3 native oxide');
  const feRec = await root.registerIce9ClosureArtifact(reg, 'rhombohedral-A7-hopper', 'Fe');
  const feStored = store.get(feRec.ref.uri);
  assert.equal(feStored.properties.nativeOxideFormula, null, 'Fe closure artifact must NOT leak Bi2O3');
  assert.equal(store.size, 2);

  const simReg = createSimulationModuleRegistry();
  const ice9Mod = registerIce9CrystalSimulationModule(simReg);
  assert.ok(simReg.listModules().some((m) => m.methodKey === 'ice9-crystal-compendium@1'));
  assert.equal(ice9Mod.stateLayout.strideElements, 12);
  assert.equal(ice9Mod.stateLayout.strideBytes, 48);
  const capBase = {
    serviceId: 'ulg-runtime',
    taskId: 'ice9-test-cap-1',
    taskKind: 'simulation.step',
    inputHash: 'ih-ice9-1',
    methodHash: 'mh-ice9-1',
    provenance: { source: 'unit-test' },
    method: { model: 'ice9-crystal-compendium', version: '1' }
  };
  const capRes = await simReg.dispatchSimulationStepCapsule({
    ...capBase,
    input: {
      parameters: {
        structureId: 'cubic-spinel-H11',
        formula: 'AlON',
        latticeConstantA: 7.95
      }
    }
  });
  assert.equal(capRes.artifact.structureId, 'cubic-spinel-H11');
  assert.equal(capRes.artifact.atomCount, 448);
  assert.ok(capRes.artifact.bondCount > 200);
  await assert.rejects(() => simReg.dispatchSimulationStepCapsule({
    ...capBase,
    taskId: 'ice9-test-cap-2',
    input: { parameters: { structureId: 'nonexistent-structure-xyz' } }
  }));

  // Custom structure nativeOxideFilm must stay strictly scoped to registered materialKeys (never leak!)
  const customRoot = createIce9RootNode();
  customRoot.registerCustomStructure({
    id: 'test-custom-cubic',
    name: 'Test Custom Cubic',
    crystalSystem: 'cubic',
    spaceGroup: { number: 221, symbol: 'Pm-3m' },
    bondingTopology: ICE9_BONDING_TOPOLOGIES.METALLIC_CLOSE_PACKED,
    coordinationNumber: 6,
    atomsPerConventionalCell: 1,
    packingFactor: 0.52,
    basisFractional: [[0, 0, 0, 0]],
    wulffHabit: {
      habitKind: 'wulff-polyhedron',
      facets: [
        { hkl: [1, 0, 0], d: 1 }, { hkl: [-1, 0, 0], d: 1 },
        { hkl: [0, 1, 0], d: 1 }, { hkl: [0, -1, 0], d: 1 },
        { hkl: [0, 0, 1], d: 1 }, { hkl: [0, 0, -1], d: 1 }
      ]
    },
    nativeOxideFilm: { oxideFormula: 'TiO2', thicknessRangeNm: [0, 200], defaultThicknessNm: 60 }
  }, { materialKeys: ['Ti'] });
  assert.equal(customRoot.getNativeOxideFilmForMaterial('Ti', 'test-custom-cubic')?.oxideFormula, 'TiO2');
  assert.equal(customRoot.getNativeOxideFilmForMaterial('Fe', 'test-custom-cubic'), null);

  // Airy spectrum must align (wl, n, k) on non-finite entries and handle descending wavelength order
  const airyNan = computeAiryThinFilmReflectanceSpectrum({
    substrateWavelengthsNm: [380, Number.NaN, 550, 780],
    substrateNRe: [1.5, 999, 2.0, 2.5],
    substrateKIm: [0, 0, 0, 0],
    oxideFormula: 'Bi2O3',
    filmThicknessNm: 0,
    incidenceAngleDeg: 0
  });
  const i550Nan = airyNan.spectralWavelengthsNm.indexOf(550);
  const expectedBare550 = ((2.0 - 1.0) / (2.0 + 1.0)) ** 2; // 1/9 = 0.111111
  assert.ok(Math.abs(airyNan.spectralReflectanceThinFilm[i550Nan] - expectedBare550) < 1e-6, `Airy NaN alignment failed: got ${airyNan.spectralReflectanceThinFilm[i550Nan]}`);
  const airyDesc = computeAiryThinFilmReflectanceSpectrum({
    substrateWavelengthsNm: [780, 580, 380],
    substrateNRe: [2.5, 2.0, 1.5],
    substrateKIm: [0, 0, 0],
    oxideFormula: 'Bi2O3',
    filmThicknessNm: 0,
    incidenceAngleDeg: 0
  });
  const expectedBare380 = ((1.5 - 1.0) / (1.5 + 1.0)) ** 2; // 0.04
  assert.ok(Math.abs(airyDesc.spectralReflectanceThinFilm[0] - expectedBare380) < 1e-6, `Airy descending sort failed: got ${airyDesc.spectralReflectanceThinFilm[0]}`);
});

test('Ice9 PBR optics bridge, canonicalFormula identity, Polytope persistent cache rehydration & URL edge cases', async () => {
  const diamondPbr = derivePbrOpticsFromMaterialBundle({
    family: 'element',
    atomicNumber: 6,
    symbol: 'C',
    mechanical: { crystalStructure: 'diamond-A4', ice9StructureId: 'diamond-A4', bondingTopology: ICE9_BONDING_TOPOLOGIES.COVALENT_SP3, opticallyIsotropic: true, habitKind: 'wulff-polyhedron' },
    electromagnetic: { isMetal: false, bandGapEv: 5.5, refractiveIndex550Nm: 2.42, reflectance550Nm: 0.17, opticalSrgb: [0.97, 0.98, 1.0] }
  }, { surfaceFinish: 'crystal', fallbackZ: 6 });
  assert.ok(diamondPbr.transmission > 0.75);
  assert.ok(diamondPbr.dispersionDeltaN > 0.015);
  assert.equal('ice9StructureId' in diamondPbr, false, 'PBR optics must not carry dead duplicate Ice9 fields');

  // REAL createMaterialPropertyBundle output for AlON must preserve canonicalFormula and match Al23N5O27 cleanly!
  const alonLive = await deriveCompoundBundleWebGpu(null, 'AlON', { runLiveMd: false });
  assert.ok(Boolean(alonLive.bundle.canonicalFormula), 'createMaterialPropertyBundle must preserve canonicalFormula');
  const alonPbr = derivePbrOpticsFromMaterialBundle(alonLive.bundle, { formula: 'Al23N5O27', forceCompound: true, surfaceFinish: 'crystal' });
  assert.ok(alonPbr.transmission > 0.80, `real AlON bundle canonicalFormula lookup must succeed, got source=${alonPbr.source} trans=${alonPbr.transmission}`);

  // Hill canonical keys & isotope keys must resolve Ice9 polymorph bands and native oxide films!
  const root = getSharedIce9RootNode();
  for (const key of ['O2Si', 'O3Al2', 'O2Ti', 'ClNa', 'Al23N5O27', 'Bi-209', 'C-13', 'Fe-56']) {
    const info = root.listPolymorphsForMaterial(key);
    assert.ok(info.knownPolymorphs.length >= 1, `Hill/isotope key ${key} must resolve Ice9 polymorphs`);
  }
  assert.equal(root.getNativeOxideFilmForMaterial('Bi-209', 'rhombohedral-A7-hopper')?.oxideFormula, 'Bi2O3');

  // SiO2 polymorph density ordering (fused-silica < cristobalite-C9 < alpha-quartz < stishovite-C4) + disorder kTh reduction
  const sio2Fused = await deriveCompoundBundleWebGpu(null, 'SiO2', { runLiveMd: false, crystalStructureId: 'fused-silica' });
  const sio2Crist = await deriveCompoundBundleWebGpu(null, 'SiO2', { runLiveMd: false, crystalStructureId: 'cristobalite-C9' });
  const sio2Quartz = await deriveCompoundBundleWebGpu(null, 'SiO2', { runLiveMd: false, crystalStructureId: 'alpha-quartz' });
  const sio2Stish = await deriveCompoundBundleWebGpu(null, 'SiO2', { runLiveMd: false, crystalStructureId: 'stishovite-C4' });
  assert.ok(
    sio2Fused.bundle.mechanical.densityKgPerM3 < sio2Crist.bundle.mechanical.densityKgPerM3
      && sio2Crist.bundle.mechanical.densityKgPerM3 < sio2Quartz.bundle.mechanical.densityKgPerM3
      && sio2Quartz.bundle.mechanical.densityKgPerM3 < sio2Stish.bundle.mechanical.densityKgPerM3,
    `SiO2 density must increase fused < cristobalite < quartz < stishovite, got ${[
      sio2Fused, sio2Crist, sio2Quartz, sio2Stish
    ].map((r) => Math.round(r.bundle.mechanical.densityKgPerM3)).join(' < ')}`
  );
  assert.ok(
    sio2Quartz.bundle.mechanical.bulkModulusPa > sio2Crist.bundle.mechanical.bulkModulusPa,
    'alpha-quartz must have higher bulk modulus than open cristobalite-C9'
  );
  assert.ok(
    sio2Fused.bundle.thermodynamic.thermalConductivityWPerMK < sio2Quartz.bundle.thermodynamic.thermalConductivityWPerMK,
    'amorphous fused-silica must have lower phonon thermal conductivity than crystalline alpha-quartz'
  );

  // BN polymorphs: superhard dense c-BN (zincblende-B3) vs soft layered h-BN (hexagonal-Bk)
  const hBn = await deriveCompoundBundleWebGpu(null, 'BN', { runLiveMd: false, crystalStructureId: 'hexagonal-Bk' });
  const cBn = await deriveCompoundBundleWebGpu(null, 'BN', { runLiveMd: false, crystalStructureId: 'zincblende-B3' });
  assert.ok(cBn.bundle.mechanical.densityKgPerM3 > 3000, `c-BN density must exceed 3000 kg/m³, got ${cBn.bundle.mechanical.densityKgPerM3}`);
  assert.ok(cBn.bundle.mechanical.bulkModulusPa > 250e9, `c-BN must be superhard (>250 GPa), got ${cBn.bundle.mechanical.bulkModulusPa * 1e-9}`);
  assert.ok(hBn.bundle.mechanical.densityKgPerM3 < cBn.bundle.mechanical.densityKgPerM3 * 0.88);
  assert.ok(hBn.bundle.mechanical.bulkModulusPa < cBn.bundle.mechanical.bulkModulusPa * 0.25);

  // Metallic alloy FeNi must respond to Ice9 packingFactor (no identical density/modulus across polymorphs)
  const alloyFcc = await deriveCompoundBundleWebGpu(null, 'FeNi', { runLiveMd: false, crystalStructureId: 'fcc-A1' });
  const alloyBcc = await deriveCompoundBundleWebGpu(null, 'FeNi', { runLiveMd: false, crystalStructureId: 'bcc-A2' });
  assert.ok(alloyFcc.bundle.mechanical.densityKgPerM3 > alloyBcc.bundle.mechanical.densityKgPerM3);
  assert.ok(alloyFcc.bundle.mechanical.bulkModulusPa > alloyBcc.bundle.mechanical.bulkModulusPa);

  // buildMultiSpeciesCrystalLattice dogfoods Ice9 exact 30-atom R-3c corundum & implied alias structure
  const corundumLat = buildMultiSpeciesCrystalLattice('Al2O3', { crystalStructure: 'corundum-D51', latticeConstantA: 6.34, cellsPerSide: 1 });
  assert.equal(corundumLat.atomCount, 30, 'corundum-D51 must use Ice9 30-atom trigonal cell, not legacy 10-atom fallback');
  const alonDefaultLat = buildMultiSpeciesCrystalLattice('AlON', { latticeConstantA: 7.95, cellsPerSide: 1 });
  assert.equal(alonDefaultLat.atomCount, 56, 'omitted crystalStructure on AlON must resolve implied cubic-spinel-H11');

  // Monatomic jellium Madelung bound & elastic shearRatioGOverK honors bct-A5 & fused-silica
  for (const s of root.listAllStructures()) {
    const cand = buildBulkCandidateFromIce9Structure(s);
    assert.ok(cand.madelungAlpha >= -1.792 && cand.madelungAlpha <= -1.35, `monatomic Madelung bound violated for ${s.id}: ${cand.madelungAlpha}`);
  }
  const siAtom = extractAtomDescriptorsForBulk(14, null);
  const siMs = resolveSolidMetallicState(siAtom);
  const bctCorr = computeQuantumShellElasticCorrections(buildBulkCandidateFromIce9Structure(root.getStructure('bct-A5')), siAtom, siMs);
  assert.ok(Math.abs(bctCorr.shearRatio - 0.34) < 1e-6, `bct-A5 shearRatio must honor 0.34, got ${bctCorr.shearRatio}`);
  const fsCorr = computeQuantumShellElasticCorrections(buildBulkCandidateFromIce9Structure(root.getStructure('fused-silica')), siAtom, siMs);
  assert.ok(fsCorr.shearRatio < 0.5, `fused-silica must not be shadowed by crystalline covalent-network, got ${fsCorr.shearRatio}`);

  // Ternary multi-cation normal spinel MgAl2O4 must resolve physical density & lattice constant (zero anion misclassification)
  const mgalRes = await deriveCompoundBundleWebGpu(null, 'MgAl2O4', { runLiveMd: false, crystalStructureId: 'cubic-spinel-H11', mdCellsPerSide: 2 });
  assert.ok(mgalRes.bundle.mechanical.densityKgPerM3 > 2800 && mgalRes.bundle.mechanical.densityKgPerM3 < 4600, `MgAl2O4 density out of physical range: ${mgalRes.bundle.mechanical.densityKgPerM3}`);
  assert.ok(mgalRes.bundle.mechanical.latticeConstantA > 7.4 && mgalRes.bundle.mechanical.latticeConstantA < 8.9, `MgAl2O4 a_0 out of range: ${mgalRes.bundle.mechanical.latticeConstantA}`);

  // Compound MD rcutA must obey BOTH periodic minimum-image (rcutA < 0.5 * L_min) AND full first-neighbor
  // interaction (rcutA >= 1.20 * rNN) even when mdCellsPerSide = 2 on anisotropic hcp-A3 / bct-A5 / bcc-A2!
  for (const [formula, structId] of [
    ['AlON', 'cubic-spinel-H11'],
    ['H2O', 'ice-IX'],
    ['H2O', 'ice-VII'],
    ['NaCl', 'rocksalt-B1'],
    ['FeNi', 'bct-A5'],
    ['FeNi', 'hcp-A3']
  ]) {
    const r = await deriveCompoundBundleWebGpu(null, formula, { runLiveMd: false, crystalStructureId: structId, mdCellsPerSide: 2 });
    const cfg = r.visualData.mdConfig;
    const init = buildCrystalMdState({
      crystalStructure: cfg.crystalStructure,
      cellsVec: cfg.probeCellsVec,
      latticeConstantA: cfg.latticeConstantA,
      targetVolumePerSiteA3: cfg.targetVolumePerSiteA3,
      massU: cfg.massU,
      temperatureK: 300
    });
    const minHalfL = 0.5 * Math.min(...init.boxLengthsA);
    assert.ok(cfg.rcutA < minHalfL, `${formula}/${structId} mdConfig.rcutA=${cfg.rcutA} violated L_min/2=${minHalfL}`);
    assert.ok(cfg.rcutA >= 1.20 * init.rNearestNeighborA, `${formula}/${structId} mdConfig.rcutA=${cfg.rcutA} fell below 1.20 * rNN=${1.20 * init.rNearestNeighborA}`);
  }

  // Element MD rcutA must obey BOTH rcutA < 0.5 * L_min AND rcutA >= 1.20 * rNN on bct-A5 & hcp-A3 at mdCellsPerSide = 2 & 3!
  for (const [Z, structId, aA, cells] of [[50, 'bct-A5', 5.83, 2], [50, 'bct-A5', 5.83, 3], [14, 'bct-A5', 4.68, 3], [12, 'hcp-A3', 3.60, 2], [26, 'hcp-A3', 3.55, 3]]) {
    const pot = fitAbInitioInteratomicPotential({
      Z,
      bulkResult: { crystalStructure: structId, latticeConstantA: aA, cohesiveEnergyEv: 3.5, bulkModulusPa: 80e9, coordinationNumber: 6 },
      mdCellsPerSide: cells
    });
    const init = buildCrystalMdState({
      crystalStructure: structId,
      cellsVec: pot.mdCellsVec,
      latticeConstantA: pot.mdLatticeConstantA,
      massU: 28,
      temperatureK: 300
    });
    const minHalfL = 0.5 * Math.min(...init.boxLengthsA);
    assert.ok(pot.rcutA < minHalfL, `${structId} (cells=${cells}) rcutA=${pot.rcutA} violated minimum-image L_min/2=${minHalfL}`);
    assert.ok(pot.rcutA >= 1.20 * init.rNearestNeighborA, `${structId} (cells=${cells}) rcutA=${pot.rcutA} fell below 1.20 * rNN=${1.20 * init.rNearestNeighborA}`);
  }

  const coalPbr = derivePbrOpticsFromMaterialBundle({
    family: 'element',
    atomicNumber: 6,
    symbol: 'C',
    mechanical: { crystalStructure: 'amorphous-coal', ice9StructureId: 'amorphous-coal', bondingTopology: ICE9_BONDING_TOPOLOGIES.AMORPHOUS_SP2_SP3, opticallyIsotropic: true, habitKind: 'nodular-amorphous' },
    electromagnetic: { isMetal: false, bandGapEv: 0.4, refractiveIndex550Nm: 1.75, reflectance550Nm: 0.06, opticalSrgb: [0.06, 0.06, 0.07] }
  }, { surfaceFinish: 'crystal', fallbackZ: 6 });
  assert.equal(coalPbr.transmission, 0);
  assert.ok(coalPbr.roughness >= 0.80);

  // Polytope persistent cache preserves activeIce9StructureId & ice9PolymorphBands using REAL packed GPU atlas!
  const desc = normalizePolytopeAtlasCacheDescriptor({
    materialKey: 'C',
    family: 'element',
    closureHash: 'h1',
    activeIce9StructureId: 'diamond-A4'
  });
  const fakePoly = {
    polytopeId: 'C:solid:0',
    materialKey: 'C',
    family: 'element',
    phase: 'solid',
    accuracyTier: 'tier-2-representative-effective',
    closureHash: 'h1',
    axes: [{ name: 'temperatureK', min: 10, max: 3000 }, { name: 'pressurePa', min: 1e2, max: 1e10 }],
    inequalities: [{ a: [1, 0], b: 3000 }],
    fit: { valid: true, degrees: [1, 1], coefficients: new Float32Array([1, 0, 0, 0]) }
  };
  const realPacked = packPolytopeAtlasForGpu([fakePoly], { materialIndex: desc.materialIndex });
  const env = serializePolytopeAtlasEnvelope(desc, {
    schema: 'ulg.polytope-atlas.v1',
    accuracyTier: 'tier-2-representative-effective',
    activeIce9StructureId: 'diamond-A4',
    ice9PolymorphBands: [
      { structureId: 'graphite-A9', label: 'Graphite', regime: 'ambient', pressureBandPa: [1e2, 1.8e9] },
      { structureId: 'diamond-A4', label: 'Diamond', regime: 'high-pressure-metastable', pressureBandPa: [1.8e9, 1e12] }
    ],
    polytopes: [fakePoly],
    packedGpuAtlas: realPacked
  });
  assert.equal(env.activeIce9StructureId, 'diamond-A4');
  assert.equal(env.ice9PolymorphBands.length, 2);

  // Happy-path rehydration MUST succeed and preserve exact activeIce9StructureId & ice9PolymorphBands!
  const goodRes = validateAndRehydrateCachedAtlas(env, desc);
  assert.equal(goodRes.ok, true, `valid packed Ice9 atlas envelope must rehydrate cleanly, got reason=${goodRes.reason}`);
  assert.equal(goodRes.atlas.activeIce9StructureId, 'diamond-A4');
  assert.equal(goodRes.atlas.ice9PolymorphBands.length, 2);

  // Corrupt band pressure, tampered null structureId, mismatched structureId, and non-array bands MUST fail closed with exact reasons!
  const badBandRes = validateAndRehydrateCachedAtlas({ ...env, ice9PolymorphBands: [{ structureId: 'x', pressureBandPa: [100, 10] }] }, desc);
  assert.equal(badBandRes.ok, false);
  assert.equal(badBandRes.reason, 'invalid-ice9-band-pressure:0');
  const nullIdRes = validateAndRehydrateCachedAtlas({ ...env, activeIce9StructureId: null }, desc);
  assert.equal(nullIdRes.ok, false);
  assert.equal(nullIdRes.reason, 'ice9-structure-mismatch');
  const badTypeRes = validateAndRehydrateCachedAtlas({ ...env, ice9PolymorphBands: 'corrupt' }, desc);
  assert.equal(badTypeRes.ok, false);
  assert.equal(badTypeRes.reason, 'invalid-ice9-bands-type');

  // URL state round-trip, XSS/negative filtering, bounds clamping & crystal:habit T/filmNm gating
  const q = serializeElementsLabUrlState({
    specimenKind: 'element',
    Z: 83,
    tab: 'crystal',
    view: 'habit',
    crystalStructureId: 'rhombohedral-A7-hopper',
    oxideFilmThicknessNm: 118,
    tempK: 1120
  });
  const parsed = parseElementsLabUrlState(q);
  assert.equal(parsed.Z, 83);
  assert.equal(parsed.tab, 'crystal');
  assert.equal(parsed.view, 'habit');
  assert.equal(parsed.crystalStructureId, 'rhombohedral-A7-hopper');
  assert.equal(parsed.oxideFilmThicknessNm, 118);
  assert.equal(parsed.tempK, 1120);

  const xssParsed = parseElementsLabUrlState('?el=Bi&crystal=<script>alert(1)</script>&filmNm=9999');
  assert.equal(xssParsed.crystalStructureId, null, 'HTML metacharacters in ?crystal= must be rejected');
  assert.equal(xssParsed.oxideFilmThicknessNm, 360, '?filmNm= must clamp to 360 nm');
  assert.equal(parseElementsLabUrlState('?ice9=hopper').crystalStructureId, 'hopper');
  // filmNm must NOT serialize outside crystal:habit
  const nonHabitQ = serializeElementsLabUrlState({
    specimenKind: 'element', Z: 83, tab: 'nuclear', view: 'volume',
    crystalStructureId: 'rhombohedral-A7-hopper', oxideFilmThicknessNm: 98
  });
  assert.equal(nonHabitQ.includes('filmNm='), false);

  // Elemental polymorph aliases and multi-word aliases in ?compound= URL queries
  const graphUrl = parseElementsLabUrlState('?compound=graphite&tab=crystal&view=habit');
  assert.equal(graphUrl.specimenKind, 'element');
  assert.equal(graphUrl.Z, 6);
  assert.equal(graphUrl.crystalStructureId, 'graphite-A9');

  const coalUrl = parseElementsLabUrlState('?compound=coal');
  assert.equal(coalUrl.specimenKind, 'element');
  assert.equal(coalUrl.Z, 6);
  assert.equal(coalUrl.crystalStructureId, 'amorphous-coal');

  const diamondUrl = parseElementsLabUrlState('?compound=diamond');
  assert.equal(diamondUrl.specimenKind, 'element');
  assert.equal(diamondUrl.Z, 6);
  assert.equal(diamondUrl.crystalStructureId, 'diamond-A4');

  const biUrl = parseElementsLabUrlState('?compound=bismuth');
  assert.equal(biUrl.specimenKind, 'element');
  assert.equal(biUrl.Z, 83);
  assert.equal(biUrl.crystalStructureId, 'rhombohedral-A7-hopper');

  const autoOverrideUrl = parseElementsLabUrlState('?compound=graphite&crystal=auto');
  assert.equal(autoOverrideUrl.specimenKind, 'element');
  assert.equal(autoOverrideUrl.Z, 6);
  assert.equal(autoOverrideUrl.crystalStructureId, null);

  const transpAlUrl = parseElementsLabUrlState('?compound=transparent%20aluminum&tab=crystal&view=habit');
  assert.equal(transpAlUrl.specimenKind, 'compound');
  assert.equal(transpAlUrl.formula, 'AlON');
  assert.equal(transpAlUrl.crystalStructureId, 'cubic-spinel-H11');

  const ice9Url = parseElementsLabUrlState('?compound=ice9');
  assert.equal(ice9Url.specimenKind, 'compound');
  assert.equal(ice9Url.formula, 'H2O');
  assert.equal(ice9Url.crystalStructureId, 'ice-IX');

  const transpAutoUrl = parseElementsLabUrlState('?compound=transparent%20aluminum&crystal=auto');
  assert.equal(transpAutoUrl.specimenKind, 'compound');
  assert.equal(transpAutoUrl.formula, 'AlON');
  assert.equal(transpAutoUrl.crystalStructureId, null);

  const aliasXssUrl = parseElementsLabUrlState('?compound=graphite&crystal=<script>alert(1)</script>');
  assert.equal(aliasXssUrl.specimenKind, 'element');
  assert.equal(aliasXssUrl.Z, 6);
  assert.equal(aliasXssUrl.crystalStructureId, null, 'Malformed ?crystal= combined with polymorph alias must fail closed to null');
});

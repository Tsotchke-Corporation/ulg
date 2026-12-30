import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import {
  buildWorkshopPresets,
  compileWorkshopAssembly,
  inspectWorkshopEntityLawGraph,
  parseWorkshopAssemblyJson,
  serializeWorkshopAssemblyJson,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import {
  parseWorkshopUrlOptions,
  resolveWorkshopPresetByQuery
} from '../src/runtime/unified/workshopUrlState.js';

const EXPECTED_SCALE_LADDER_IDS = [
  'nano-atp-synthase',
  'nano-diamondoid-gears',
  'hoover-dam-hydro',
  'protoplanetary-disk-planet',
  'stellar-nebula-star',
  'stellar-dyson-ring',
  'galactic-nebula-spiral',
  'big-bang-cosmic-web'
];

test('Scale-ladder Workshop presets (10..17): span 6 nm -> 200 Mpc (>33 OOM) with zero role tags, zero weld splits, and bit-exact Strip-All-Labels invariance', () => {
  const presets = buildWorkshopPresets();
  assert.equal(presets.length, 19, 'Workshop must ship 9 lab presets + 8 scale-ladder presets + ICF deuterium X-ray fusion + two-stage thermonuclear drop');

  // Preserve original 9 lab presets at exact indices 0..8 and 8 scale-ladder presets at 9..16
  const legacyIds = [
    'gear-bearing-bench',
    'electric-motor-cart',
    'fission-reactor-turbine',
    'fusion-tokamak',
    'steam-piston-engine',
    'two-stroke-engine',
    'four-stroke-engine',
    'diesel-engine',
    'u235-critical-drop'
  ];
  assert.deepEqual(presets.slice(0, 9).map((p) => p.id), legacyIds);
  assert.deepEqual(presets.slice(9, 17).map((p) => p.id), EXPECTED_SCALE_LADDER_IDS);
  assert.equal(presets[17].id, 'deuterium-xray-fusion');

  let minScale = Infinity;
  let maxScale = 0;
  for (const id of EXPECTED_SCALE_LADDER_IDS) {
    const preset = presets.find((p) => p.id === id);
    assert.ok(preset, `Missing scale-ladder preset ${id}`);
    assert.equal('joints' in preset, false, `${id} must have zero abstract joints`);
    for (const part of preset.parts) {
      assert.equal('role' in part, false, `${id}:${part.id} must have zero role tag`);
    }

    const compiled = compileWorkshopAssembly(preset);
    const stripped = compileWorkshopAssembly(stripAllCosmeticLabels(preset));
    const roundTrip = compileWorkshopAssembly(parseWorkshopAssemblyJson(serializeWorkshopAssemblyJson(preset)));

    assert.equal(compiled.disconnectedWeldSplits.length, 0, `${id} must have zero disconnected air-gap weld splits`);
    assert.equal(compiled.bodyCount, stripped.bodyCount, `${id} bodyCount diverged after Strip-All-Labels`);
    assert.equal(compiled.subCount, stripped.subCount, `${id} subCount diverged after Strip-All-Labels`);
    assert.deepEqual(compiled.activePhysics, stripped.activePhysics, `${id} activePhysics diverged after Strip-All-Labels`);
    assert.deepEqual(Array.from(compiled.bodiesPacked), Array.from(stripped.bodiesPacked), `${id} bodiesPacked not bit-exact under Strip-All-Labels`);
    assert.deepEqual(Array.from(compiled.subsPacked), Array.from(stripped.subsPacked), `${id} subsPacked not bit-exact under Strip-All-Labels`);
    assert.deepEqual(Array.from(compiled.materialBank.packed), Array.from(stripped.materialBank.packed), `${id} materialBank not bit-exact under Strip-All-Labels`);
    assert.deepEqual(Array.from(compiled.bodiesPacked), Array.from(roundTrip.bodiesPacked), `${id} JSON round-trip diverged`);

    minScale = Math.min(minScale, compiled.scaleChart.chartScaleM);
    maxScale = Math.max(maxScale, compiled.scaleChart.chartScaleM);
  }

  const totalSpanOom = Math.log10(maxScale / minScale);
  assert.ok(totalSpanOom >= 33.0, `Scale-ladder defaults must span >= 33 OOM (6 nm -> 200 Mpc); got ${totalSpanOom.toFixed(2)}`);
});

test('Scale-ladder Workshop presets: physical scale & composition activate exact canonical ULG regimes and Law Graph nodes (ZERO preset-name checks)', () => {
  const presets = buildWorkshopPresets();
  const byId = Object.fromEntries(presets.map((p) => [p.id, p]));

  // 10. Nanoscale ATP Synthase (~15 nm biochemical rotary motor)
  const atp = compileWorkshopAssembly(byId['nano-atp-synthase']);
  assert.ok(atp.scaleChart.chartScaleM <= 5e-8 && atp.scaleChart.chartScaleM >= 1e-9, `ATP scale expected ~15 nm, got ${atp.scaleChart.chartScaleM}`);
  assert.equal(atp.bodyCount, 5, 'ATP Synthase must compile into 1 stator + 1 c10/gamma rotor + 3 catalytic beta rotors');
  assert.equal(atp.activePhysics.em, false);
  assert.equal(atp.activePhysics.fluid, false);

  // 11. Nanoscale Diamondoid Planetary Gear (~6 nm Ice9 crystal polytopes)
  const nanoGear = compileWorkshopAssembly(byId['nano-diamondoid-gears']);
  assert.ok(nanoGear.scaleChart.chartScaleM <= 1e-8 && nanoGear.scaleChart.chartScaleM >= 1e-10, `Diamondoid gear scale expected ~2-6 nm, got ${nanoGear.scaleChart.chartScaleM}`);
  assert.equal(nanoGear.bodyCount, 5, 'Diamondoid gear train must compile into 1 carrier + 1 sun + 3 planets');
  assert.ok(
    byId['nano-diamondoid-gears'].parts.some((p) => p.polytopeId === 'diamond-A4')
    && byId['nano-diamondoid-gears'].parts.some((p) => p.polytopeId === 'zincblende-B3')
    && byId['nano-diamondoid-gears'].parts.some((p) => p.polytopeId === 'corundum-D51'),
    'Diamondoid nanogear must dogfood multiple Ice9 crystal polytopes'
  );

  // 12. Hoover Dam Hydroelectric Plant (220 m arch dam + H2O hydrostatic head + Faraday generator)
  const dam = compileWorkshopAssembly(byId['hoover-dam-hydro']);
  assert.ok(dam.scaleChart.chartScaleM >= 64 && dam.scaleChart.chartScaleM <= 256, `Hoover Dam chartScale expected ~64-128 m, got ${dam.scaleChart.chartScaleM}`);
  assert.equal(dam.bodyCount, 3, 'Hoover Dam must compile into 1 dam structure + 1 powerhouse frame + 1 free hydro-generator rotor');
  assert.equal(dam.activePhysics.h2o, true);
  assert.equal(dam.activePhysics.fluid, true);
  assert.equal(dam.activePhysics.em, true);
  assert.equal(dam.activePhysics.neutronics, false);

  // 13. Protoplanetary Disk Forming Planets (~9 AU -> protoplanetary-accretion@1)
  const proto = compileWorkshopAssembly(byId['protoplanetary-disk-planet']);
  assert.equal(proto.activePhysics.astroRegime, 'protoplanetary-disk');
  assert.equal(proto.bodyCount, 0);
  assert.ok(proto.selfGravitatingHydroConfig.protoDiskMeta.rMaxAu >= 8.0);
  const protoGraph = inspectWorkshopEntityLawGraph(proto, 0);
  assert.equal(protoGraph.nodes.find((n) => n.id === 'self-grav-hydro')?.shortLabel, 'Proto Disk');

  // 14. Stellar Nebula Forming a Star (1 ly -> self-gravitating-hydro@1)
  const star = compileWorkshopAssembly(byId['stellar-nebula-star']);
  assert.equal(star.activePhysics.astroRegime, 'stellar-hydro');
  assert.equal(star.bodyCount, 0);
  assert.ok(star.selfGravitatingHydroConfig.totalMassSolar >= 2.0);

  // 15. Stellar Dyson Ring Collector (1 AU hybrid live star + 12 orbiting rigid collector arcs)
  const dyson = compileWorkshopAssembly(byId['stellar-dyson-ring']);
  assert.equal(dyson.activePhysics.astroRegime, 'stellar-hydro');
  assert.equal(dyson.bodyCount, 12, 'Dyson Ring must compile 12 independent orbital collector segments');
  assert.ok(dyson.scaleChart.selfGravityGChart > 0, 'Dyson Ring must activate central Newtonian self-gravity');
  assert.equal(dyson.activePhysics.em, false, 'Uniform-temp Dyson Ring must keep EM dormant');
  // Vacuum zero-drag verification in deep_space
  for (let bi = 0; bi < dyson.bodyCount; bi += 1) {
    assert.equal(dyson.bodiesPacked[bi * 32 + 11], 0.0, 'Deep-space Dyson segment must have exact 0.0 linear drag');
    assert.equal(dyson.bodiesPacked[bi * 32 + 15], 0.0, 'Deep-space Dyson segment must have exact 0.0 angular drag');
  }

  // 16. Galactic Nebula Forming a Spiral Galaxy (100 kly -> galactic-mhd-evolution@1)
  const galaxy = compileWorkshopAssembly(byId['galactic-nebula-spiral']);
  assert.equal(galaxy.activePhysics.astroRegime, 'galactic-pm');
  assert.equal(galaxy.bodyCount, 0);
  const galGraph = inspectWorkshopEntityLawGraph(galaxy, 0);
  assert.equal(galGraph.nodes.find((n) => n.id === 'self-grav-hydro')?.shortLabel, 'Galactic SS');

  // 17. Big Bang Cosmic Web (200 Mpc -> flrw-treepm-cosmology@1)
  const cosmo = compileWorkshopAssembly(byId['big-bang-cosmic-web']);
  assert.equal(cosmo.activePhysics.astroRegime, 'cosmology-treepm');
  assert.equal(cosmo.bodyCount, 0);
  assert.ok(cosmo.selfGravitatingHydroConfig.boxLengthMpc >= 190 && cosmo.selfGravitatingHydroConfig.boxLengthMpc <= 210);
  const cosmoGraph = inspectWorkshopEntityLawGraph(cosmo, 0);
  assert.equal(cosmoGraph.nodes.find((n) => n.id === 'self-grav-hydro')?.shortLabel, 'FLRW TreePM');

  // Direct URL aliases & 1-based preset indices 10..17
  for (const [alias, expectedId] of [
    ['atp', 'nano-atp-synthase'],
    ['diamondoid', 'nano-diamondoid-gears'],
    ['hoover', 'hoover-dam-hydro'],
    ['protoplanetary', 'protoplanetary-disk-planet'],
    ['nebula', 'stellar-nebula-star'],
    ['dyson', 'stellar-dyson-ring'],
    ['galaxy', 'galactic-nebula-spiral'],
    ['big-bang', 'big-bang-cosmic-web'],
    ['10', 'nano-atp-synthase'],
    ['17', 'big-bang-cosmic-web']
  ]) {
    assert.equal(resolveWorkshopPresetByQuery(presets, alias)?.id, expectedId, `Alias ${alias} must resolve to ${expectedId}`);
    const parsed = parseWorkshopUrlOptions(`?preset=${alias}&sim=true`, '', presets);
    assert.equal(parsed.resolvedPresetId, expectedId);
    assert.equal(parsed.autoStartSim, true);
  }
});

test('Anti-shortcut source audit: Workshop multiphysics & FVM solvers contain ZERO preset-ID branches or role tags', () => {
  const gpuSrc = fs.readFileSync(new URL('../src/runtime/unified/workshopMultiphysicsGpu.js', import.meta.url), 'utf8');
  const fvmSrc = fs.readFileSync(new URL('../src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js', import.meta.url), 'utf8');
  for (const forbidden of EXPECTED_SCALE_LADDER_IDS) {
    assert.equal(gpuSrc.includes(forbidden), false, `workshopMultiphysicsGpu.js must NEVER branch on preset ID "${forbidden}"`);
    assert.equal(fvmSrc.includes(forbidden), false, `compressibleMultiphaseFvmGpu.js must NEVER branch on preset ID "${forbidden}"`);
  }
});

test('u235-critical-drop periodic test-range buildings, bridges & cars (150m..6.5km): first-principles materials, L=0 identity chart, zero weld splits & exact y=0 grounding', () => {
  const presets = buildWorkshopPresets();
  const crit = presets.find((p) => p.id === 'u235-critical-drop');
  assert.ok(crit);
  const compiled = compileWorkshopAssembly(crit);
  const zoomedOutCrit = compileWorkshopAssembly({ ...crit, workingScaleM: 122.0 });
  const stripped = compileWorkshopAssembly(stripAllCosmeticLabels(crit));

  assert.equal(compiled.scaleChart.isIdentityChart, true, 'u235-critical-drop must keep L=0 identity chart for crisp core criticality');
  assert.equal(zoomedOutCrit.scaleChart.isIdentityChart, true, 'Camera zoom-out (workingScaleM=122 m) must NEVER shift u235-critical-drop off L=0 identity chart!');
  assert.deepEqual(Array.from(compiled.bodiesPacked), Array.from(zoomedOutCrit.bodiesPacked), 'u235-critical-drop must be bit-exact invariant to camera zoom workingScaleM');
  assert.equal(compiled.scaleChart.chartScaleM, 1.0);
  assert.equal(compiled.disconnectedWeldSplits.length, 0, 'Every downrange building, bridge & car must compile with 0 disconnected weld splits');
  assert.deepEqual(Array.from(compiled.bodiesPacked), Array.from(stripped.bodiesPacked), 'u235-critical-drop with buildings, bridges & cars must be bit-exact under Strip-All-Labels');

  // Verify first-principles Gate 1-2 stoichiometric materials
  assert.ok(crit.parts.some((p) => p.material === 'U' && p.isotope === 'U-235'), 'u235-critical-drop must preserve U-235 core');
  const mats = new Set(crit.parts.map((p) => p.material));
  for (const reqMat of ['Al2FeSi4O13', 'C10H14O5', 'Ca3SiO5', 'KAlSi3O8', 'FeMgSiO4', 'C14H10Si2O4', 'CaCO3', 'SiO2', 'Fe', 'Al', 'C', 'Cu', 'U']) {
    assert.ok(mats.has(reqMat), `u235-critical-drop must include first-principles Gate 1-2 material ${reqMat}`);
  }
  assert.ok(compiled.materialBank.count <= 16, `Material count must stay <= 16 (got ${compiled.materialBank.count})`);
  assert.ok(compiled.bodyCount <= 96 && compiled.subCount <= 384);

  // Verify spread-out range stations across 150 m .. 6.5 km
  for (const distM of [150, 450, 1000, 2000, 3500, 5000, 6500]) {
    const atStation = crit.parts.filter((p) => Math.abs(p.pos[0] - distM) <= 6.0);
    const hasStructure = atStation.some((p) => ['Al2FeSi4O13', 'C10H14O5', 'Ca3SiO5', 'KAlSi3O8', 'FeMgSiO4', 'CaCO3'].includes(p.material));
    assert.ok(hasStructure, `Missing first-principles building/structure at ${distM} m`);
  }
  for (const bridgeDistM of [450, 2000, 5000]) {
    const atBridge = crit.parts.filter((p) => Math.abs(p.pos[0] - bridgeDistM) <= 6.0 && p.weldGroupId && p.weldGroupId.includes('bridge'));
    assert.ok(atBridge.length >= 6, `Missing structural bridge at ${bridgeDistM} m`);
  }
  for (const carDistM of [150, 450, 1000, 2000, 3500]) {
    const atCar = crit.parts.filter((p) => Math.abs(p.pos[0] - carDistM) <= 6.0 && p.material === 'C' && p.shape === 'Cylinder');
    assert.ok(atCar.length >= 4, `Missing realistic multi-part car at ${carDistM} m`);
  }
});

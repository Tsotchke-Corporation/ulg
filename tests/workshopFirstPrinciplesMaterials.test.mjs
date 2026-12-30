// Host-side verification for first-principles stoichiometric structural materials,
// Preset 9 (u235-critical-drop) & Preset 19 (thermonuclear-two-stage-drop),
// 150 m -> 6.5 km test range + bridges + tarmac ground corridor,
// and 3D off-origin / airburst translation-invariance compilation.

import assert from 'node:assert/strict';
import test from 'node:test';

import { linearChannelToSrgb } from '../src/runtime/material/materialPbrOpticsBridge.js';
import {
  WORKSHOP_PRESET_ALIASES,
  resolveWorkshopPresetByQuery
} from '../src/runtime/unified/workshopUrlState.js';
import {
  buildWorkshopPresets,
  compileWorkshopAssembly,
  stripAllCosmeticLabels,
  validateWorkshopAssemblyBounds
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import { resolveWorkshopMaterial } from '../src/runtime/unified/workshopMaterialPhysics.js';

function srgbOf(mat) {
  return (mat.albedoLinear || [0, 0, 0]).map((v) => linearChannelToSrgb(v));
}

test('First-principles polyatomic structural materials: realistic optics, mechanics & zero regressions on glasses/oxides', () => {
  const brick = resolveWorkshopMaterial('Al2FeSi4O13');
  const wood = resolveWorkshopMaterial('C10H14O5');
  const concrete = resolveWorkshopMaterial('Ca3SiO5');
  const granite = resolveWorkshopMaterial('KAlSi3O8');
  const basalt = resolveWorkshopMaterial('FeMgSiO4');
  const tarmac = resolveWorkshopMaterial('C14H10Si2O4');
  const bitumen = resolveWorkshopMaterial('C20H14');
  const limestone = resolveWorkshopMaterial('CaCO3');
  const silica = resolveWorkshopMaterial('SiO2');
  const alon = resolveWorkshopMaterial('AlON');
  const water = resolveWorkshopMaterial('H2O');
  const hematite = resolveWorkshopMaterial('Fe2O3');

  // Opaque polycrystalline ceramics & organic macromolecules have T === 0 and matte roughness
  for (const [label, mat] of [
    ['brick', brick], ['wood', wood], ['concrete', concrete], ['granite', granite],
    ['basalt', basalt], ['tarmac', tarmac], ['bitumen', bitumen], ['limestone', limestone]
  ]) {
    assert.equal(mat.transmission, 0, `${label} must be opaque (transmission === 0)`);
    assert.ok(mat.roughness >= 0.72 && mat.roughness <= 0.90, `${label} must be matte (got R=${mat.roughness})`);
    assert.equal(mat.isMetal, false, `${label} must be non-metallic`);
  }

  // Realistic derived densities, melting points, conductivities & elastic moduli
  assert.ok(brick.rhoSolid > 1900 && brick.rhoSolid < 2500 && brick.meltTempK > 1400);
  assert.ok(wood.rhoSolid > 500 && wood.rhoSolid < 900 && wood.thermalCondWMK < 0.35 && wood.youngsModulusPa < 20e9);
  assert.ok(concrete.rhoSolid > 2100 && concrete.rhoSolid < 2800 && concrete.youngsModulusPa > 40e9);
  assert.ok(granite.rhoSolid > 2100 && granite.rhoSolid < 2800 && granite.youngsModulusPa > 60e9);
  assert.ok(basalt.rhoSolid > 2700 && basalt.rhoSolid < 3300);
  assert.ok(tarmac.rhoSolid > 1600 && tarmac.rhoSolid < 2300 && tarmac.meltTempK < 600);
  assert.ok(bitumen.rhoSolid > 1000 && bitumen.rhoSolid < 1400 && bitumen.youngsModulusPa < 10e9);
  assert.ok(limestone.rhoSolid > 2000 && limestone.rhoSolid < 2800);

  // Chromatic signature from ligand-field / charge-transfer / pi->pi* / n->pi* physics
  const brickSrgb = srgbOf(brick);
  const woodSrgb = srgbOf(wood);
  const basaltSrgb = srgbOf(basalt);
  const tarmacSrgb = srgbOf(tarmac);
  const graniteSrgb = srgbOf(granite);
  assert.ok(brickSrgb[0] > brickSrgb[2] + 0.18, `Brick must show O2-->Fe3+ warm terracotta tint (${brickSrgb})`);
  assert.ok(woodSrgb[0] > woodSrgb[2] + 0.10, `Timber must show warm lignin n->pi* brown tint (${woodSrgb})`);
  assert.ok(Math.max(...basaltSrgb) < 0.42, `Mafic basalt must be dark (${basaltSrgb})`);
  assert.ok(Math.max(...tarmacSrgb) < 0.45, `Aromatic asphalt tarmac must be dark charcoal (${tarmacSrgb})`);
  assert.ok(graniteSrgb[0] > 0.65 && Math.abs(graniteSrgb[0] - graniteSrgb[2]) < 0.12, `Granite must be bright neutral stone (${graniteSrgb})`);

  // Zero regressions on vitreous/cubic transparent dielectrics & hematite
  assert.ok(silica.transmission > 0.70, `SiO2 glass must stay transparent (T=${silica.transmission})`);
  assert.ok(alon.transmission > 0.70, `AlON spinel must stay transparent (T=${alon.transmission})`);
  assert.ok(water.transmission > 0.75, `H2O must stay transparent (T=${water.transmission})`);
  assert.ok(hematite.rhoSolid > 4000 && hematite.meltTempK > 1500, 'Fe2O3 density/Tm must remain intact');

  // Unseen homologous formulas derive smoothly from the same stoichiometric physics (no name tables!)
  const brickAlt = resolveWorkshopMaterial('Al2FeSi3O11');
  const woodAlt = resolveWorkshopMaterial('C12H18O6');
  const olivine = resolveWorkshopMaterial('Mg2SiO4');
  assert.equal(brickAlt.transmission, 0);
  assert.ok(srgbOf(brickAlt)[0] > srgbOf(brickAlt)[2] + 0.15, 'Unseen Fe-silicate clay must retain warm Fe3+ charge transfer');
  assert.equal(woodAlt.transmission, 0);
  assert.ok(srgbOf(woodAlt)[0] > srgbOf(woodAlt)[2] + 0.08, 'Unseen oxygenated carbohydrate must retain warm n->pi* tint');
  assert.equal(olivine.transmission, 0);
  assert.ok(olivine.rhoSolid > 2100 && olivine.meltTempK > 1300, 'Unseen Mg2SiO4 must derive ceramic mineral properties');
});

test('Presets 9 & 19 (u235-critical-drop + thermonuclear-two-stage-drop): aliases, bounds, range, Strip-All-Labels & 0 weld splits', () => {
  const presets = buildWorkshopPresets();
  assert.equal(presets.length, 19);

  const drop = presets.find((p) => p.id === 'u235-critical-drop');
  const hb = presets.find((p) => p.id === 'thermonuclear-two-stage-drop');
  assert.ok(drop, 'Missing u235-critical-drop');
  assert.ok(hb, 'Missing thermonuclear-two-stage-drop');
  assert.equal(presets[18].id, 'thermonuclear-two-stage-drop');

  // URL alias round-trip for Preset 19
  for (const alias of ['19', 'hb', 'thermonuclear', 'two-stage', 'h-bomb', 'hbomb', 'thermonuclear-drop', 'thermonuclear-two-stage-drop']) {
    assert.equal(resolveWorkshopPresetByQuery(presets, alias)?.id, 'thermonuclear-two-stage-drop', `Alias '${alias}' must resolve to Preset 19`);
  }
  assert.equal(WORKSHOP_PRESET_ALIASES['19'], 'thermonuclear-two-stage-drop');

  for (const preset of [drop, hb]) {
    assert.equal('joints' in preset, false, `${preset.id} must have zero abstract joints`);
    for (const part of preset.parts) {
      assert.equal('role' in part, false, `${preset.id}:${part.id} must have zero role tag`);
    }
    const valid = validateWorkshopAssemblyBounds(preset);
    assert.equal(valid.ok, true, `${preset.id} must satisfy bounds (${valid.error || 'ok'})`);
    const compiled = compileWorkshopAssembly(preset);
    const stripped = compileWorkshopAssembly(stripAllCosmeticLabels(preset));
    assert.equal(compiled.scaleChart.isIdentityChart, true, `${preset.id} must compile on L=0 identity chart`);
    assert.equal(compiled.disconnectedWeldSplits.length, 0, `${preset.id} must have 0 disconnected weld splits`);
    assert.ok(compiled.bodyCount <= 96 && compiled.subCount <= 384 && compiled.materialBank.count <= 64);
    assert.deepEqual(Array.from(compiled.bodiesPacked), Array.from(stripped.bodiesPacked), `${preset.id} bodiesPacked must be Strip-All-Labels bit-exact`);
    assert.deepEqual(Array.from(compiled.materialBank.packed), Array.from(stripped.materialBank.packed), `${preset.id} materialBank must be Strip-All-Labels bit-exact`);

    // Verify tarmac corridor + 7 spread-out range stations + 3 structural bridges
    assert.ok(preset.parts.some((p) => p.material === 'C14H10Si2O4' && p.isStatic), `${preset.id} must include static tarmac highway`);
    for (const distM of [150, 450, 1000, 2000, 3500, 5000, 6500]) {
      assert.ok(
        preset.parts.some((p) => Math.abs(p.pos[0] - distM) <= 6.0),
        `${preset.id} missing range station at ${distM} m`
      );
    }
    for (const bridgeM of [450, 2000, 5000]) {
      assert.ok(
        preset.parts.filter((p) => Math.abs(p.pos[0] - bridgeM) <= 6.0 && (p.weldGroupId || '').includes('bridge')).length >= 6,
        `${preset.id} missing structural bridge at ${bridgeM} m`
      );
    }
  }

  // Verify Preset 19 thermonuclear primary + casing + D/T cylinders
  assert.ok(hb.parts.some((p) => p.material === 'Pu' && p.shape === 'Sphere'));
  assert.ok(hb.parts.some((p) => p.material === 'U' && p.isotope === 'U-235' && p.shape === 'Tube'));
  assert.ok(hb.parts.some((p) => p.material === 'H' && p.isotope === 'H-2' && p.shape === 'Cylinder'));
  assert.ok(hb.parts.some((p) => p.material === 'H' && p.isotope === 'H-3' && p.shape === 'Cylinder'));
  assert.equal(hb.parts.filter((p) => p.weldGroupId === 'hb-casing').length, 3);
});

test('3D off-origin and airburst translation invariance preserves L=0 identity chart and exact grid spacing', () => {
  const base = buildWorkshopPresets().find((p) => p.id === 'u235-critical-drop');
  const c0 = compileWorkshopAssembly(base);
  const dx0 = (c0.domainMaxM[0] - c0.domainMinM[0]) / c0.gridDims[0];
  const dy0 = (c0.domainMaxM[1] - c0.domainMinM[1]) / c0.gridDims[1];
  const dz0 = (c0.domainMaxM[2] - c0.domainMinM[2]) / c0.gridDims[2];

  const shifted = {
    ...base,
    id: 'u235-shifted-120-85',
    parts: base.parts.map((p) => (
      Math.hypot(p.pos[0], p.pos[2]) < 5.0
        ? { ...p, pos: [p.pos[0] + 120, p.pos[1], p.pos[2] - 85] }
        : p
    ))
  };
  const cs = compileWorkshopAssembly(shifted);
  assert.equal(cs.scaleChart.isIdentityChart, true, 'Off-origin (120, 0, -85) core must stay on L=0 identity chart');
  assert.ok(Math.abs(((cs.domainMaxM[0] - cs.domainMinM[0]) / cs.gridDims[0]) - dx0) < 1e-6);
  assert.ok(Math.abs(((cs.domainMaxM[1] - cs.domainMinM[1]) / cs.gridDims[1]) - dy0) < 1e-6);
  assert.ok(Math.abs(((cs.domainMaxM[2] - cs.domainMinM[2]) / cs.gridDims[2]) - dz0) < 1e-6);
  assert.ok(cs.domainMinM[0] > 115 && cs.domainMaxM[0] < 125 && cs.domainMinM[2] < -80 && cs.domainMaxM[2] > -90);

  const airburst = {
    ...base,
    id: 'u235-airburst-35m',
    parts: base.parts.map((p) => (
      Math.hypot(p.pos[0], p.pos[2]) < 5.0
        ? { ...p, pos: [p.pos[0], p.pos[1] + 35, p.pos[2]] }
        : p
    ))
  };
  const ca = compileWorkshopAssembly(airburst);
  assert.equal(ca.scaleChart.isIdentityChart, true, 'Airburst (0, 35, 0) core must stay on L=0 identity chart');
  assert.ok(Math.abs(((ca.domainMaxM[0] - ca.domainMinM[0]) / ca.gridDims[0]) - dx0) < 1e-6);
  assert.ok(Math.abs(((ca.domainMaxM[1] - ca.domainMinM[1]) / ca.gridDims[1]) - dy0) < 1e-6);
  assert.ok(Math.abs(((ca.domainMaxM[2] - ca.domainMinM[2]) / ca.gridDims[2]) - dz0) < 1e-6);
  assert.ok(ca.domainMinM[1] > 30 && ca.domainMaxM[1] < 40, `Airburst L0 must float around y=35m (got [${ca.domainMinM[1]}, ${ca.domainMaxM[1]}])`);
});

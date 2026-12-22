import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import {
  deriveMaterialFusionFuelFractions,
  resolveWorkshopMaterial
} from '../src/runtime/unified/workshopMaterialPhysics.js';
import {
  buildWorkshopPresets,
  compileWorkshopAssembly,
  computePartIcfTargetPhysics,
  inspectWorkshopEntityLawGraph,
  normalizeWorkshopAssembly,
  parseWorkshopAssemblyJson,
  serializeWorkshopAssemblyJson,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import {
  ICF_EMITTER_STRIDE_FLOATS,
  ICF_PARTICLE_STRIDE_FLOATS,
  buildIcfTargetParticlesSeed,
  packIcfXrayEmitters
} from '../src/runtime/unified/operators/radiationHydroFusionGpu.js';
import {
  WORKSHOP_PRESET_ALIASES,
  formatWorkshopSimDtLabel,
  formatWorkshopSimDtQueryParam,
  parseWorkshopSimDtParam,
  resolveWorkshopPresetByQuery
} from '../src/runtime/unified/workshopUrlState.js';

test('Gate 1 fusion fuel derivation (deriveMaterialFusionFuelFractions): H@H-2/H@H-3/He@He-3/Li6D vs non-fusing H@H-1/He@He-4/Fe/Au', () => {
  const matD = resolveWorkshopMaterial('H', 'H-2');
  const fD = deriveMaterialFusionFuelFractions(matD);
  assert.equal(fD.isFusionFuel, true);
  assert.equal(fD.fD, 1.0);
  assert.equal(fD.fT, 0.0);
  assert.equal(fD.fHe3, 0.0);
  assert.ok(Math.abs(fD.meanIonMassAmu - 2.014102) < 1e-4);
  assert.equal(fD.avgZ, 1.0);

  const matT = resolveWorkshopMaterial('H', 'H-3');
  const fT = deriveMaterialFusionFuelFractions(matT);
  assert.equal(fT.isFusionFuel, true);
  assert.equal(fT.fT, 1.0);

  const matHe3 = resolveWorkshopMaterial('He', 'He-3');
  const fHe3 = deriveMaterialFusionFuelFractions(matHe3);
  assert.equal(fHe3.isFusionFuel, true);
  assert.equal(fHe3.fHe3, 1.0);
  assert.equal(fHe3.avgZ, 2.0);

  const matLi6D = resolveWorkshopMaterial('Li6D');
  const fLi6D = deriveMaterialFusionFuelFractions(matLi6D);
  assert.equal(fLi6D.isFusionFuel, true);
  assert.ok(fLi6D.fD > 0.24 && fLi6D.fD < 0.26, `Li6D deuterium mass fraction ~0.251, got ${fLi6D.fD}`);

  // Non-fusing controls MUST have strictly zero Bosch-Hale D/T/He3 fuel!
  for (const [key, iso] of [['H', 'H-1'], ['He', 'He-4'], ['Fe', null], ['Au', null], ['W', null]]) {
    const f = deriveMaterialFusionFuelFractions(resolveWorkshopMaterial(key, iso));
    assert.equal(f.isFusionFuel, false, `${key}@${iso || 'nat'} must NOT be flagged as fusion fuel`);
    assert.equal(f.fD, 0);
    assert.equal(f.fT, 0);
    assert.equal(f.fHe3, 0);
  }
});

test('Preset 18 (deuterium-xray-fusion): label-free ICF compilation, Strip-All-Labels bit-exactness, JSON round-trip, aliases & nanosecond dt', () => {
  const presets = buildWorkshopPresets();
  assert.equal(presets.length, 18);
  const icfPreset = presets[17];
  assert.equal(icfPreset.id, 'deuterium-xray-fusion');
  assert.equal(icfPreset.environment, 'deep_space');
  assert.equal(icfPreset.floorEnabled, false);
  assert.equal(icfPreset.gravityEnabled, false);
  assert.ok(icfPreset.simDtSec > 1e-11 && icfPreset.simDtSec < 1e-8, `Expected sub-ns ICF dt, got ${icfPreset.simDtSec}`);

  // Verify zero role tags and zero abstract joints
  assert.equal('joints' in icfPreset, false);
  for (const part of icfPreset.parts) {
    assert.equal('role' in part, false, `${part.id} must have zero role tag`);
  }

  // URL alias & nanosecond dt parsing/formatting
  for (const alias of ['18', 'icf', 'deuterium', 'deuterium-fusion', 'xray-fusion', 'hohlraum', 'deuterium-xray-fusion']) {
    const resolved = resolveWorkshopPresetByQuery(presets, alias);
    assert.equal(resolved?.id, 'deuterium-xray-fusion', `Alias '${alias}' must resolve to deuterium-xray-fusion`);
  }
  assert.equal(WORKSHOP_PRESET_ALIASES['18'], 'deuterium-xray-fusion');
  assert.equal(formatWorkshopSimDtQueryParam(1.5e-10), '150ps');
  assert.equal(formatWorkshopSimDtQueryParam(1.5e-9), '1.5ns');
  assert.equal(formatWorkshopSimDtQueryParam(5e-11), '50ps');
  assert.match(formatWorkshopSimDtLabel(1.5e-10), /(?:ps|ns) \/ step/);
  const parsedNs = parseWorkshopSimDtParam('0.15ns');
  assert.ok(parsedNs !== null && Math.abs(parsedNs - 1.5e-10) < 1e-15);
  const parsedPs = parseWorkshopSimDtParam('150ps');
  assert.ok(parsedPs !== null && Math.abs(parsedPs - 1.5e-10) < 1e-15);

  const compiled = compileWorkshopAssembly(icfPreset);
  assert.equal(compiled.activePhysics.icfRadiationHydro, true);
  assert.equal(compiled.activePhysics.selfGravitatingHydro, false);
  assert.equal(compiled.icfHydroParts.length, 1);
  assert.equal(compiled.bodyCount, 8, '8 surrounding static Au/W hohlraum X-ray radiators');
  assert.equal(compiled.disconnectedWeldSplits.length, 0);
  assert.ok(compiled.icfHydroConfig);
  assert.equal(compiled.icfHydroConfig.fD, 1.0);
  assert.equal(compiled.icfHydroConfig.isFusionFuel, true);
  assert.equal(compiled.icfHydroConfig.emittersSi.length, 20, '4 hollow Tube rings x 4 perimeter quadrature points + 4 equatorial converter disks = 20 radiating emitter nodes');
  // Verify P2 spherical symmetry of the hohlraum radiation field (|P2| < 0.15 -> balanced 3D spherical drive!)
  let wSum = 0;
  let p2Sum = 0;
  for (const em of compiled.icfHydroConfig.emittersSi) {
    const dx = em.posSi[0] - compiled.icfHydroConfig.originM[0];
    const dy = em.posSi[1] - compiled.icfHydroConfig.originM[1];
    const dz = em.posSi[2] - compiled.icfHydroConfig.originM[2];
    const d2 = dx * dx + dy * dy + dz * dz;
    const cosY = dy / Math.sqrt(Math.max(1e-24, d2));
    const w = em.areaM2 / Math.max(1e-18, d2);
    wSum += w;
    p2Sum += w * 0.5 * (3 * cosY * cosY - 1);
  }
  const p2Ratio = Math.abs(p2Sum / Math.max(1e-18, wSum));
  assert.ok(p2Ratio < 0.15, `Hohlraum 3D X-ray drive must achieve near-isotropic spherical P2 balance (< 0.15, got ${p2Ratio.toFixed(4)})`);
  assert.ok(Math.abs(compiled.icfHydroConfig.radiusM - 1.2e-3) < 1e-9);
  assert.ok(Math.abs(compiled.icfHydroConfig.rho0KgM3 - 170) < 1e-3);

  // Strip-All-Labels bit-exact invariance across GPU body/sub/material AND ICF seed/emitter buffers!
  const stripped = compileWorkshopAssembly(stripAllCosmeticLabels(icfPreset));
  assert.deepEqual(compiled.activePhysics, stripped.activePhysics);
  assert.deepEqual(Array.from(compiled.bodiesPacked), Array.from(stripped.bodiesPacked));
  assert.deepEqual(Array.from(compiled.subsPacked), Array.from(stripped.subsPacked));
  assert.deepEqual(Array.from(compiled.materialBank.packed), Array.from(stripped.materialBank.packed));
  const seedOrig = buildIcfTargetParticlesSeed({
    particleCount: 1024,
    rho0KgM3: compiled.icfHydroConfig.rho0KgM3,
    tempInitK: compiled.icfHydroConfig.tempInitK,
    meanIonMassAmu: compiled.icfHydroConfig.meanIonMassAmu,
    avgZ: compiled.icfHydroConfig.avgZ,
    fD: compiled.icfHydroConfig.fD,
    fT: compiled.icfHydroConfig.fT,
    fHe3: compiled.icfHydroConfig.fHe3
  });
  const seedStrip = buildIcfTargetParticlesSeed({
    particleCount: 1024,
    rho0KgM3: stripped.icfHydroConfig.rho0KgM3,
    tempInitK: stripped.icfHydroConfig.tempInitK,
    meanIonMassAmu: stripped.icfHydroConfig.meanIonMassAmu,
    avgZ: stripped.icfHydroConfig.avgZ,
    fD: stripped.icfHydroConfig.fD,
    fT: stripped.icfHydroConfig.fT,
    fHe3: stripped.icfHydroConfig.fHe3
  });
  assert.deepEqual(Array.from(seedOrig), Array.from(seedStrip));

  const emOrig = packIcfXrayEmitters(compiled.icfHydroConfig.emittersSi, {
    originM: compiled.icfHydroConfig.originM,
    lengthScaleM: compiled.icfHydroConfig.radiusM
  });
  const emStrip = packIcfXrayEmitters(stripped.icfHydroConfig.emittersSi, {
    originM: stripped.icfHydroConfig.originM,
    lengthScaleM: stripped.icfHydroConfig.radiusM
  });
  assert.equal(emOrig.count, 20);
  assert.deepEqual(Array.from(emOrig.data), Array.from(emStrip.data));

  // Off-origin 3D translation (+12 mm, +8 mm, -9 mm) -> bit-identical COM-relative emitter geometry!
  const shift = [0.012, 0.008, -0.009];
  const shiftedAsm = normalizeWorkshopAssembly({
    ...icfPreset,
    parts: icfPreset.parts.map((p) => ({
      ...p,
      pos: [p.pos[0] + shift[0], p.pos[1] + shift[1], p.pos[2] + shift[2]]
    }))
  });
  const shiftedComp = compileWorkshopAssembly(shiftedAsm);
  const emShift = packIcfXrayEmitters(shiftedComp.icfHydroConfig.emittersSi, {
    originM: shiftedComp.icfHydroConfig.originM,
    lengthScaleM: shiftedComp.icfHydroConfig.radiusM
  });
  assert.equal(emShift.count, 20);
  for (let i = 0; i < emOrig.count * ICF_EMITTER_STRIDE_FLOATS; i += 1) {
    assert.ok(
      Math.abs(emOrig.data[i] - emShift.data[i]) < 1e-5,
      `Emitter word ${i} diverged under 3D translation: ${emOrig.data[i]} vs ${emShift.data[i]}`
    );
  }

  // Exact JSON round-trip preserves nanosecond simDtSec, isotope H-2, continuum flag, and emitter temps
  const rt = parseWorkshopAssemblyJson(serializeWorkshopAssemblyJson(icfPreset));
  assert.ok(Math.abs(rt.simDtSec - icfPreset.simDtSec) < 1e-18);
  assert.equal(rt.parts[0].isotope, 'H-2');
  assert.equal(rt.parts[0].continuum, true);

  // Zero-momentum & zero-COM particle seed invariant
  let cx = 0; let cy = 0; let cz = 0; let mSum = 0;
  for (let i = 0; i < 1024; i += 1) {
    const o = i * ICF_PARTICLE_STRIDE_FLOATS;
    for (let k = 0; k < ICF_PARTICLE_STRIDE_FLOATS; k += 1) {
      assert.ok(Number.isFinite(seedOrig[o + k]), `seedOrig[${o + k}] must be finite`);
    }
    const m = seedOrig[o + 3];
    mSum += m;
    cx += m * seedOrig[o + 0];
    cy += m * seedOrig[o + 1];
    cz += m * seedOrig[o + 2];
    assert.equal(seedOrig[o + 4], 0);
    assert.equal(seedOrig[o + 5], 0);
    assert.equal(seedOrig[o + 6], 0);
    assert.equal(seedOrig[o + 12], 1.0);
  }
  assert.ok(Math.hypot(cx, cy, cz) / mSum < 1e-6, 'Seeded ICF sphere COM must start identically at origin');

  // Law Graph diagnostic reflects Rad-Hydro ICF + Bosch-Hale D-D strictly from physical state
  const graph = inspectWorkshopEntityLawGraph(compiled, 0);
  const hydroNode = graph.nodes.find((n) => n.id === 'self-grav-hydro');
  const fusNode = graph.nodes.find((n) => n.id === 'bosch-hale');
  assert.equal(hydroNode?.activeForEntity, true);
  assert.match(hydroNode?.shortLabel || '', /Rad-Hydro ICF/);
  assert.equal(fusNode?.activeForEntity, true);
  assert.match(fusNode?.summary || '', /D–D Eshkol/);

  // Swapping H@H-2 -> H@H-1 protium turns off Bosch-Hale fusion in Law Graph strictly from Gate 1 isotope!
  const protiumAsm = normalizeWorkshopAssembly({
    ...icfPreset,
    parts: icfPreset.parts.map((p, idx) => (idx === 0 ? { ...p, isotope: 'H-1' } : p))
  });
  const protiumComp = compileWorkshopAssembly(protiumAsm);
  assert.equal(protiumComp.activePhysics.icfRadiationHydro, true, 'Same rad-hydro solver runs for H-1 control');
  assert.equal(protiumComp.icfHydroConfig.isFusionFuel, false);
  assert.equal(protiumComp.icfHydroConfig.fD, 0);
  const protiumGraph = inspectWorkshopEntityLawGraph(protiumComp, 0);
  assert.equal(protiumGraph.nodes.find((n) => n.id === 'bosch-hale')?.activeForEntity, false);

  // Hand-built deuterium sphere next to hot Au radiator activates ICF even without continuum flag!
  const handBuilt = normalizeWorkshopAssembly({
    id: 'hand-built-icf',
    environment: 'deep_space',
    parts: [
      { id: 'd-ball', shape: 'Sphere', material: 'H', isotope: 'H-2', pos: [0, 0, 0], scale: [1e-3, 1e-3, 1e-3], tempK: 20 },
      { id: 'au-hot', shape: 'Box', material: 'Au', pos: [3e-3, 0, 0], scale: [1e-3, 1e-3, 1e-3], tempK: 3e6, isStatic: true }
    ]
  });
  const hbPhys = computePartIcfTargetPhysics(handBuilt.parts[0], resolveWorkshopMaterial('H', 'H-2'), handBuilt.parts);
  assert.equal(hbPhys.isIcfTarget, true);
});

test('Anti-shortcut source audit: zero role tags, zero preset-ID branches, zero @workgroup_size(1), zero inverted smoothstep in ICF stack', () => {
  const opSrc = fs.readFileSync(path.resolve('src/runtime/unified/operators/radiationHydroFusionGpu.js'), 'utf8');
  assert.doesNotMatch(opSrc, /@workgroup_size\s*\(\s*1\s*(?:,\s*1\s*(?:,\s*1\s*)?)?\)/, 'Zero @workgroup_size(1) permitted');
  assert.doesNotMatch(opSrc, /deuterium-xray-fusion/, 'GPU operator must never branch on preset ID');
  assert.doesNotMatch(opSrc, /role\s*[:=]\s*['"]/, 'GPU operator must never inspect part role tags');
  assert.match(opSrc, /eshkol_bosch_hale_dd_m3s/, 'Must dogfood certified Eshkol Bosch-Hale D-D closure');
  assert.match(opSrc, /eshkol_bosch_hale_dt_m3s/, 'Must dogfood secondary Eshkol Bosch-Hale D-T closure');
  assert.match(opSrc, /eshkol_bosch_hale_dhe3_m3s/, 'Must dogfood secondary Eshkol Bosch-Hale D-3He closure');
  assert.match(opSrc, /eshkol_wg_receipt_flush/, 'Must emit real GPU Eshkol receipts');
});

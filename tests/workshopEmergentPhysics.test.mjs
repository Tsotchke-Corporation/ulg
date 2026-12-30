import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  MAX_WORKSHOP_MATERIALS,
  WORKSHOP_MAT_ROW_FLOATS,
  buildWorkshopMaterialGpuBank,
  countDistinctWorkshopMaterials,
  deriveCombustionEnthalpyJKg,
  deriveElectrochemicalPotentialV,
  formatWorkshopMaterialKey,
  listWorkshopIsotopesForMaterial,
  normalizeWorkshopIsotopeForMaterial,
  parseWorkshopIsotope,
  resolveWorkshopMaterial
} from '../src/runtime/unified/workshopMaterialPhysics.js';
import {
  MAX_IMPORT_JSON_BYTES,
  MAX_WORKSHOP_BODIES,
  MAX_WORKSHOP_SUB_PRIMS,
  ULG_WORKSHOP_REBUILDABLE_CACHE_KEYS,
  ULG_WORKSHOP_TEMPLATE_STORAGE_KEY,
  WORKSHOP_BODY_FLOATS,
  WORKSHOP_SUB_FLOATS,
  buildWorkshopPresets,
  compileWorkshopAssembly,
  deleteTemplateDurableWithStatus,
  deleteTemplateFromStorage,
  deleteTemplateFromStorageWithStatus,
  dropTemplateIntoAssembly,
  eulerDegToQuat,
  loadSavedTemplates,
  loadSavedTemplatesDurable,
  normalizeWorkshopAssembly,
  normalizeWorkshopPrimitive,
  parseWorkshopAssemblyJson,
  partitionPhysicalWeldGroups,
  primitivesPhysicallyTouch,
  quatRotateVec,
  quatToEulerDeg,
  saveTemplateDurableWithStatus,
  saveTemplateToStorage,
  saveTemplateToStorageWithStatus,
  serializeWorkshopAssemblyJson,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import {
  WORKSHOP_CAMERA_MAX_DIST,
  WORKSHOP_CAMERA_MIN_DIST,
  WORKSHOP_SIM_DT_DEFAULT_S,
  WORKSHOP_SIM_DT_MAX_S,
  WORKSHOP_SIM_DT_MIN_S,
  buildWorkshopPresetUrl,
  buildWorkshopRelativePresetHref,
  clampWorkshopCameraDistance,
  clampWorkshopSimDtS,
  formatWorkshopSimDtLabel,
  parseWorkshopSimDtParam,
  parseWorkshopUrlOptions,
  resolveWorkshopPresetByQuery
} from '../src/runtime/unified/workshopUrlState.js';
import {
  ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA,
  evaluateDistilledWorkshopClosure
} from '../src/runtime/unified/workshopEshkolDistiller.js';
import {
  buildRawSubPrimitiveMesh,
  buildWorkshopMeshPpfWgsl,
  compileWorkshopCollisionMeshes
} from '../src/runtime/unified/workshopMeshPpfGpu.js';
import {
  buildCameraViewProj,
  buildGearMesh,
  pickPartAtRay
} from '../src/demos/ulgWorkshopRenderer.js';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('Gate 1-2 Workshop material bank derives Mulliken E°, electrolytes, ferromagnets, alloys, NIST combustion & nuclear XS honestly', () => {
  const li = resolveWorkshopMaterial('Li');
  const zn = resolveWorkshopMaterial('Zn');
  const cu = resolveWorkshopMaterial('Cu');
  const fe = resolveWorkshopMaterial('Fe');
  const brass = resolveWorkshopMaterial('Brass');
  const steel = resolveWorkshopMaterial('Steel');
  const s316 = resolveWorkshopMaterial('316LN');
  const coo2 = resolveWorkshopMaterial('CoO2');
  const fe2o3 = resolveWorkshopMaterial('Fe2O3');
  const lif = resolveWorkshopMaterial('LiF');
  const sio2 = resolveWorkshopMaterial('SiO2');
  const nd = resolveWorkshopMaterial('Nd');
  const ndFeb = resolveWorkshopMaterial('Nd2Fe14B');
  const uo2 = resolveWorkshopMaterial('UO2');
  const b4c = resolveWorkshopMaterial('B4C');
  const cGraph = resolveWorkshopMaterial('C');

  // Mulliken electrochemical ordering strictly from Gate 1 electronic configuration!
  assert.ok(li.stdPotentialV < zn.stdPotentialV, `Expected E°(Li)=${li.stdPotentialV} < E°(Zn)=${zn.stdPotentialV}`);
  assert.ok(coo2.stdPotentialV - li.stdPotentialV >= 2.0, `Expected Li|CoO2 cell EMF >= 2.0V, got ${coo2.stdPotentialV - li.stdPotentialV}`);

  // Ionic electrolytes vs electronic conductors vs dielectric insulators (Fe2O3 MUST stay insulating!)
  assert.equal(lif.isElectrolyte, true);
  assert.equal(sio2.isElectrolyte, false);
  assert.equal(cu.isElectrolyte, false);
  assert.ok(cu.sigmaSPerM > 1e6 && sio2.sigmaSPerM < 1e-1);
  assert.ok(fe2o3.sigmaSPerM < 1e-1, `Fe2O3 rust must stay insulating, got sigma=${fe2o3.sigmaSPerM}`);
  assert.ok(cGraph.sigmaSPerM > 1e3, `Graphite C must be conductive, got sigma=${cGraph.sigmaSPerM}`);

  // Alias canonicalization: Brass -> Cu70Zn30 (non-ferromagnetic alloy != Fe), Steel -> Fe97Ni3
  assert.ok(brass.mSatT === 0 && brass.rhoSolid > 8000 && Math.abs(brass.rhoSolid - fe.rhoSolid) > 100, `Brass (${brass.rhoSolid} kg/m³, mSat=${brass.mSatT}) should reflect Cu70Zn30, not Fe (${fe.rhoSolid})`);
  assert.ok(steel.rhoSolid > 7000 && steel.rhoSolid < 9000);

  // Ferromagnetism & permeability strictly gated by Gate 1 Stoner/4f order: Nd2Fe14B & Fe ferromagnetic; 316LN paramagnetic!
  assert.ok(ndFeb.mSatT > 1.0 && ndFeb.curieTK > 500, `Nd2Fe14B should be strong room-T ferromagnet, got Br=${ndFeb.mSatT}, Tc=${ndFeb.curieTK}`);
  assert.ok(fe.mSatT > 1.0 && fe.curieTK > 700);
  assert.equal(s316.mSatT, 0, 'Austenitic 316LN steel must be non-ferromagnetic');
  assert.ok(s316.relativePermeability < 1.1, `Austenitic 316LN must be paramagnetic (mu_r ~ 1.003), got ${s316.relativePermeability}`);
  assert.ok(s316.name.includes('316LN'), `316LN display name should reflect 316LN, got "${s316.name}"`);
  assert.ok(resolveWorkshopMaterial('FLiBe').name.includes('FLiBe'));
  assert.equal(fe2o3.mSatT, 0, 'Fe2O3 must not be ferromagnetic');
  assert.equal(nd.mSatT, 0, 'Elemental Nd (TN=19.9K) must have zero room-T ferromagnetism');
  assert.equal(cu.mSatT, 0);
  assert.equal(sio2.mSatT, 0);

  // Opaque metals, superconductors, fuel ceramics & conductive cathodes MUST have transmission === 0 (never glass fallback 0.839!)
  for (const opaqueKey of ['Nb3Sn', 'UO2', 'B4C', 'CoO2', 'Fe', 'Cu']) {
    const om = resolveWorkshopMaterial(opaqueKey);
    assert.equal(om.transmission, 0, `Opaque material ${opaqueKey} must have transmission=0 (got ${om.transmission})`);
  }
  assert.ok(sio2.transmission > 0.5, 'Wide-bandgap SiO2 glass remains optically translucent');
  assert.ok(lif.transmission > 0.5, 'Wide-bandgap ionic salt LiF must remain optically translucent (ionic conduction != Drude opacity)');
  assert.ok(resolveWorkshopMaterial('FLiBe').transmission > 0.5, 'Wide-bandgap ionic salt FLiBe must remain optically translucent');

  // Log-space Mulliken E° must never overflow on large stoichiometry formulas like C200H402
  const bigAlkaneE0 = deriveElectrochemicalPotentialV([{ Z: 6, count: 200 }, { Z: 1, count: 402 }]);
  const smallAlkaneE0 = deriveElectrochemicalPotentialV([{ Z: 6, count: 20 }, { Z: 1, count: 42 }]);
  assert.ok(Number.isFinite(bigAlkaneE0) && Math.abs(bigAlkaneE0 - smallAlkaneE0) < 0.05, `Log-space E° overflowed: ${bigAlkaneE0} vs ${smallAlkaneE0}`);

  // Prototype-pollution safety on resolver
  const protoSafe = resolveWorkshopMaterial('toString');
  assert.ok(Number.isFinite(protoSafe.rhoSolid) && protoSafe.rhoSolid > 0);
  const ctorSafe = resolveWorkshopMaterial('constructor');
  assert.ok(Number.isFinite(ctorSafe.rhoSolid) && ctorSafe.rhoSolid > 0);

  // Nuclear cross-sections strictly from Gate 1 binding energy, ENDF unified bank & actinide barrier (Th-232 fertile, Pu supercritical!)
  const th = resolveWorkshopMaterial('Th');
  const pu = resolveWorkshopMaterial('Pu');
  assert.equal(th.nuclear.macroSigF2, 0, `Fertile Th-232 must have macroSigF2=0 (got ${th.nuclear.macroSigF2})`);
  const puEta2 = (pu.nuclear.nuFiss * pu.nuclear.macroSigF2) / Math.max(1e-6, pu.nuclear.macroSigA2);
  assert.ok(puEta2 > 1.8, `Fissile Pu must preserve supercritical eta_2 > 1.8 under clamping (got ${puEta2})`);
  assert.ok(uo2.nuclear.macroSigF2 > 1.0 && uo2.nuclear.nuFiss > 2.0);
  assert.ok(b4c.nuclear.macroSigA2 > 1000);
  assert.ok(cGraph.nuclear.macroSigS12 > 0.1 && cGraph.nuclear.macroSigF2 === 0);

  // GPU material bank packing stride check + >64 material overflow RangeError
  const bank = buildWorkshopMaterialGpuBank(['Cu', 'Li', 'LiF', 'CoO2', 'Nd2Fe14B', 'UO2', 'B4C']);
  assert.equal(bank.packed.length, bank.count * WORKSHOP_MAT_ROW_FLOATS);
  for (let i = 0; i < bank.packed.length; i += 1) {
    assert.ok(Number.isFinite(bank.packed[i]), `Non-finite material bank float at ${i}`);
  }
  const tooMany = Array.from({ length: 65 }, (_, i) => `CustomMat${i}`);
  assert.throws(() => buildWorkshopMaterialGpuBank(tooMany), RangeError);

  // Gate 2 NIST-JANAF / Benson combustion enthalpy derivation check (zero hardcoded fallback table + safe invalid-formula fallback!)
  const lhvOctane = deriveCombustionEnthalpyJKg('C8H18');
  const lhvMethane = deriveCombustionEnthalpyJKg('CH4');
  const lhvHydrogen = deriveCombustionEnthalpyJKg('H2');
  const lhvCarbon = deriveCombustionEnthalpyJKg('C');
  assert.ok(lhvOctane > 4.2e7 && lhvOctane < 4.9e7, `Expected realistic C8H18 LHV ~44.4 MJ/kg, got ${lhvOctane}`);
  assert.ok(lhvMethane > 4.8e7 && lhvMethane < 5.6e7, `Expected realistic CH4 LHV ~50 MJ/kg, got ${lhvMethane}`);
  assert.ok(lhvHydrogen > 1.15e8 && lhvHydrogen < 1.45e8, `Expected realistic H2 LHV ~120 MJ/kg, got ${lhvHydrogen}`);
  assert.ok(lhvCarbon > 3.0e7 && lhvCarbon < 3.6e7, `Expected realistic C LHV ~32.8 MJ/kg, got ${lhvCarbon}`);
  assert.ok(Math.abs(deriveCombustionEnthalpyJKg('bogus!!!') - lhvMethane) < 1e3, 'Invalid fuel string must safely fall back to NIST CH4');
  assert.ok(Math.abs(deriveCombustionEnthalpyJKg('C2H5OH') - lhvMethane) < 1e3, 'Oxygenate must not enter pure-alkane homologous series');
  assert.ok(Math.abs(deriveCombustionEnthalpyJKg('C2H2') - lhvMethane) < 1e3, 'Unsaturated alkyne C2H2 must not enter saturated alkane homologous series');
  assert.ok(Math.abs(deriveCombustionEnthalpyJKg('C6H6') - lhvMethane) < 1e3, 'Aromatic C6H6 must not enter saturated alkane homologous series');
});

test('Workshop compiler: all 19 presets pass Strip-All-Labels invariance, EM dormant gating, Tokamak coil alignment & extrinsic-XYZ Euler round-trip', () => {
  const presets = buildWorkshopPresets();
  assert.equal(presets.length, 19);

  for (let pi = 0; pi < presets.length; pi += 1) {
    const preset = presets[pi];
    assert.ok(preset.parts.length >= (pi < 9 ? 4 : 1), `Preset ${preset.id} should have physical primitives`);
    assert.equal('joints' in preset, false, `Preset ${preset.id} must have zero abstract joints`);
    for (const part of preset.parts) {
      assert.equal('role' in part, false, `Part ${part.id} in ${preset.id} must have zero role tag`);
    }

    const origCompiled = compileWorkshopAssembly(preset);
    const strippedCompiled = compileWorkshopAssembly(stripAllCosmeticLabels(preset));

    assert.equal(origCompiled.bodyCount, strippedCompiled.bodyCount, `Body count diverged on ${preset.id}`);
    assert.equal(origCompiled.subCount, strippedCompiled.subCount, `Sub count diverged on ${preset.id}`);
    assert.deepEqual(origCompiled.activePhysics, strippedCompiled.activePhysics, `Active laws diverged on ${preset.id}`);
    assert.equal(origCompiled.bodiesPacked.length, Math.max(1, origCompiled.bodyCount) * WORKSHOP_BODY_FLOATS);
    assert.equal(origCompiled.subsPacked.length, Math.max(1, origCompiled.subCount) * WORKSHOP_SUB_FLOATS);
    assert.deepEqual(Array.from(origCompiled.bodiesPacked), Array.from(strippedCompiled.bodiesPacked), `bodiesPacked not bit-identical on ${preset.id}`);
    assert.deepEqual(Array.from(origCompiled.subsPacked), Array.from(strippedCompiled.subsPacked), `subsPacked not bit-identical on ${preset.id}`);
    assert.deepEqual(Array.from(origCompiled.materialBank.packed), Array.from(strippedCompiled.materialBank.packed), `materialBank not bit-identical on ${preset.id}`);
  }

  // Honest EM dormant gating: pure mechanical Fe/Cu/Al gear bench MUST NOT run EM passes,
  // while a bimetallic Seebeck thermal gradient (Cu 600 K + Fe 300 K) MUST activate EM!
  const gearCompiled = compileWorkshopAssembly(presets.find((p) => p.id === 'gear-bearing-bench'));
  assert.equal(gearCompiled.activePhysics.em, false, 'Pure mechanical Fe/Cu/Al gear bench must keep EM dormant');
  assert.equal(gearCompiled.activePhysics.neutronics, false);
  assert.equal(gearCompiled.activePhysics.fluid, false);
  const seebeckCompiled = compileWorkshopAssembly({
    id: 'seebeck-loop',
    parts: [
      { id: 'hot-cu', shape: 'Box', material: 'Cu', pos: [0, 0.2, 0], scale: [0.1, 0.1, 0.1], tempK: 600, isStatic: true },
      { id: 'cold-fe', shape: 'Box', material: 'Fe', pos: [0.2, 0.2, 0], scale: [0.1, 0.1, 0.1], tempK: 300, isStatic: true }
    ]
  });
  assert.equal(seebeckCompiled.activePhysics.em, true, 'Bimetallic Seebeck thermal gradient must activate EM');

  // Tokamak TF coil orientation proof: every coil normal must align strictly with +phiHat!
  const tokamak = presets.find((p) => p.id === 'fusion-tokamak');
  const coils = tokamak.parts.filter((p) => p.id.startsWith('tf-coil-'));
  assert.equal(coils.length, 8);
  for (const coil of coils) {
    const q = eulerDegToQuat(coil.rotDeg);
    const n = quatRotateVec(q, [0, 1, 0]);
    const r = Math.hypot(coil.pos[0], coil.pos[2]);
    const phiHat = [-coil.pos[2] / r, 0, coil.pos[0] / r];
    const dot = n[0] * phiHat[0] + n[1] * phiHat[1] + n[2] * phiHat[2];
    assert.ok(dot > 0.999, `TF coil ${coil.id} misaligned with +phiHat: dot=${dot}`);
  }

  // Exact extrinsic XYZ / intrinsic ZYX (Rz * Ry * Rx) quatToEulerDeg round-trip across general & ry = ±90° gimbal-lock angles!
  const testAngles = [
    [0, 0, 0], [30, -45, 60], [-25, 110, -35], [90, 45, 0], [-90, -135, 0], [90, -180, 0],
    [25, 90, -40], [-15, -90, 60], [0, 90, 0], [0, -90, 0]
  ];
  for (const e of testAngles) {
    const q1 = eulerDegToQuat(e);
    const eBack = quatToEulerDeg(q1);
    const q2 = eulerDegToQuat(eBack);
    const qDot = Math.abs(q1[0] * q2[0] + q1[1] * q2[1] + q1[2] * q2[2] + q1[3] * q2[3]);
    assert.ok(qDot > 0.9999, `Euler extrinsic-XYZ round-trip failed for [${e}] -> [${eBack}] (dot=${qDot})`);
  }

  // 4-Stroke timing gears (8T crank gear + 16T cam gear) MUST physically engage inside addendum mesh band!
  const ic4 = presets.find((p) => p.id === 'four-stroke-engine');
  const gCrank = ic4.parts.find((p) => p.id === 'ic4-gear-crank');
  const gCam = ic4.parts.find((p) => p.id === 'ic4-gear-cam');
  const gDist = Math.hypot(gCam.pos[0] - gCrank.pos[0], gCam.pos[1] - gCrank.pos[1]);
  const rTipSum = gCrank.scale[0] + gCam.scale[0];
  const rPitchSum = 0.90 * rTipSum;
  assert.ok(gDist > rPitchSum && gDist < rTipSum, `4-Stroke 8T/16T timing gears must engage: dist=${gDist.toFixed(4)} vs [${rPitchSum.toFixed(4)}, ${rTipSum.toFixed(4)}]`);

  // 2-Stroke & 4-Stroke spark plugs & valves MUST sit above piston kinematic TDC (1.4067 m) so full stroke is unobstructed!
  const ic2 = presets.find((p) => p.id === 'two-stroke-engine');
  const ic2Plug = ic2.parts.find((p) => p.id === 'ic2-plug-tip');
  assert.ok(ic2Plug.pos[1] - ic2Plug.scale[1] > 1.407, `ic2-plug-tip bottom (${ic2Plug.pos[1] - ic2Plug.scale[1]}) blocks piston TDC 1.4067 m`);
  const ic4Spark = ic4.parts.find((p) => p.id === 'ic4-spark');
  assert.ok(ic4Spark.pos[1] - ic4Spark.scale[1] > 1.407, `ic4-spark bottom (${ic4Spark.pos[1] - ic4Spark.scale[1]}) blocks piston TDC 1.4067 m`);
  for (const vid of ['ic4-valve-in', 'ic4-valve-ex']) {
    const v = ic4.parts.find((p) => p.id === vid);
    assert.ok(v.pos[1] - v.scale[1] > 1.407, `${vid} bottom (${v.pos[1] - v.scale[1]}) blocks piston TDC 1.4067 m`);
  }

  // Steam engine feed pipe MUST enter stm-boiler cleanly below stm-boiler-lid!
  const stm = presets.find((p) => p.id === 'steam-piston-engine');
  const stmPipe = stm.parts.find((p) => p.id === 'stm-pipe');
  const stmLid = stm.parts.find((p) => p.id === 'stm-boiler-lid');
  assert.ok(stmPipe.pos[1] + stmPipe.scale[0] < stmLid.pos[1] - stmLid.scale[1] + 1e-3, 'stm-pipe must enter boiler below solid lid');

  // Non-ferromagnetic magnetization clamping proof: trying to magnetize Cu yields strictly 0 magnetization!
  const fakeMagCu = compileWorkshopAssembly({
    id: 'cu-test',
    name: 'Cu Magnet Attempt',
    parts: [{ id: 'c1', shape: 'Box', material: 'Cu', pos: [0, 0.2, 0], scale: [0.1, 0.1, 0.1], magnetizationT: [0, 0, 1.5] }]
  });
  assert.deepEqual(fakeMagCu.subPrims[0].magLocal, [0, 0, 0], 'Non-ferromagnetic Cu must clamp remanent M to 0');

  // Isotropic Sphere inertia parity with sub_solid_sdf_local / vs_solid / pickPartAtRay: r = (sx + sy + sz) / 3!
  const anisoSphere = compileWorkshopAssembly({
    id: 'aniso-sphere',
    parts: [{ id: 's1', shape: 'Sphere', material: 'Fe', pos: [0, 0.3, 0], scale: [0.06, 0.12, 0.18] }]
  });
  const sBody = anisoSphere.bodies[0];
  const rIso = (0.06 + 0.12 + 0.18) / 3;
  assert.ok(Math.abs(sBody.boundR - rIso) < 1e-6, `Expected isotropic Sphere boundR=${rIso}, got ${sBody.boundR}`);
  assert.ok(
    Math.abs(sBody.inertiaPrin[0] - sBody.inertiaPrin[1]) < 1e-9
    && Math.abs(sBody.inertiaPrin[1] - sBody.inertiaPrin[2]) < 1e-9,
    `Expected isotropic Sphere inertia Ixx===Iyy===Izz, got ${JSON.stringify(sBody.inertiaPrin)}`
  );
  assert.ok(
    Math.abs(sBody.inertiaPrin[0] - 0.4 * sBody.mass * rIso * rIso) < 1e-7,
    `Expected I = 0.4 * m * r^2, got ${sBody.inertiaPrin[0]} vs ${0.4 * sBody.mass * rIso * rIso}`
  );
});

test('Renderer mesh & ray picking: parameterized Gear normals are finite & outward; Tube ray pick passes cleanly through hollow bore', () => {
  for (const teeth of [8, 12, 16]) {
    const mesh = buildGearMesh(teeth);
    assert.ok(mesh.vertices.length > 0 && mesh.drawCount > 0);
    for (let i = 0; i < mesh.vertices.length; i += 8) {
      const nx = mesh.vertices[i + 3];
      const ny = mesh.vertices[i + 4];
      const nz = mesh.vertices[i + 5];
      assert.ok(Number.isFinite(nx) && Number.isFinite(ny) && Number.isFinite(nz), `Non-finite gear normal at vert ${i / 8} (${teeth}T)`);
      const nLen = Math.hypot(nx, ny, nz);
      assert.ok(Math.abs(nLen - 1.0) < 1e-4, `Unnormalized gear normal length ${nLen}`);
      // Every side face (flank, tip, root) has strictly positive outward projection x*nx + z*nz > 0!
      if (Math.abs(ny) < 0.1) {
        const px = mesh.vertices[i + 0];
        const pz = mesh.vertices[i + 2];
        assert.ok(px * nx + pz * nz > 0.01, `Gear side normal points inward at (${px},${pz}) n=(${nx},${nz})`);
      }
    }
  }

  // Ray passing straight down the center of a hollow vertical Tube must miss the Tube and pick the inner Cylinder!
  const parts = [
    normalizeWorkshopPrimitive({ id: 'outer', shape: 'Tube', material: 'Fe', pos: [0, 1.0, 0], scale: [0.30, 0.40, 0.30], innerRadiusRatio: 0.75 }, 0),
    normalizeWorkshopPrimitive({ id: 'inner', shape: 'Cylinder', material: 'Al', pos: [0, 0.95, 0], scale: [0.10, 0.10, 0.10] }, 1)
  ];
  const boreRay = { origin: [0, 2.5, 0], dir: [0, -1, 0] };
  assert.equal(pickPartAtRay(boreRay, parts), 1, 'Ray straight through hollow Tube bore must pick inner Cylinder');
  const wallRay = { origin: [0.26, 2.5, 0], dir: [0, -1, 0] };
  assert.equal(pickPartAtRay(wallRay, parts), 0, 'Ray hitting Tube annular rim must pick outer Tube');
});

test('Workshop template library, adversarial JSON/localStorage hardening & fail-closed Eshkol closure evaluation', async () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };

  const base = {
    id: 'tpl-cell',
    name: 'Galvanic Cell',
    environment: 'earth_lab',
    parts: [
      { id: 'a', name: 'Anode', shape: 'Box', material: 'Li', pos: [0, 0.2, 0], scale: [0.1, 0.1, 0.1], weldGroupId: 'cell' },
      { id: 'e', name: 'Electrolyte', shape: 'Box', material: 'LiF', pos: [0.2, 0.2, 0], scale: [0.1, 0.1, 0.1], weldGroupId: 'cell' },
      { id: 'c', name: 'Cathode', shape: 'Box', material: 'CoO2', pos: [0.4, 0.2, 0], scale: [0.1, 0.1, 0.1], weldGroupId: 'cell' }
    ]
  };
  saveTemplateToStorage(base, mockStorage);
  const loaded = loadSavedTemplates(mockStorage);
  assert.equal(loaded.length, 1);
  assert.equal(loaded[0].parts.length, 3);

  // Corrupt entry resilience in localStorage on the ACTUAL storage key: skip null/strings while recovering valid templates!
  mockStorage.setItem(ULG_WORKSHOP_TEMPLATE_STORAGE_KEY, JSON.stringify([null, 'corrupt', 42, base]));
  const recovered = loadSavedTemplates(mockStorage);
  assert.equal(recovered.length, 1);
  assert.equal(recovered[0].id, 'tpl-cell');
  // Unparseable JSON recovery in localStorage
  mockStorage.setItem(ULG_WORKSHOP_TEMPLATE_STORAGE_KEY, '{not-valid-json');
  assert.deepEqual(loadSavedTemplates(mockStorage), []);
  saveTemplateToStorage(base, mockStorage);

  // Drop saved template into another scene (including duplicate tagPrefix -> auto-deduped weld groups!)
  const combined = dropTemplateIntoAssembly(base, loaded[0], { offset: [0, 0.3, 0], tagPrefix: 'stack2' });
  assert.equal(combined.parts.length, 6);
  const idSet = new Set(combined.parts.map((p) => p.id));
  assert.equal(idSet.size, 6);
  assert.notEqual(combined.parts[0].weldGroupId, combined.parts[3].weldGroupId);
  const combinedAgain = dropTemplateIntoAssembly(combined, loaded[0], { offset: [0.6, 0, 0], tagPrefix: 'stack2' });
  assert.equal(new Set(combinedAgain.parts.map((p) => p.weldGroupId)).size, 3, 'Repeated same-prefix drops must never merge weld groups');

  // 48-char truncation collision immunity: two 46-char weldGroupIds sharing a 45-char prefix MUST stay distinct across repeated drops!
  const longTpl = {
    id: 'long-wg',
    name: 'Long Weld Groups',
    parts: [
      { id: 'la', shape: 'Box', material: 'Fe', pos: [0, 0.2, 0], scale: [0.1, 0.1, 0.1], weldGroupId: `${'a'.repeat(45)}1` },
      { id: 'lb', shape: 'Box', material: 'Cu', pos: [0.3, 0.2, 0], scale: [0.1, 0.1, 0.1], weldGroupId: `${'a'.repeat(45)}2` }
    ]
  };
  const dropLong1 = dropTemplateIntoAssembly({ id: 'e', parts: [] }, longTpl, { tagPrefix: 'drop1' });
  assert.equal(new Set(dropLong1.parts.map((p) => p.weldGroupId)).size, 2, 'Long-prefix weld groups must stay distinct after 48-char cap');
  const dropLong2 = dropTemplateIntoAssembly(dropLong1, longTpl, { tagPrefix: 'drop1' });
  assert.equal(new Set(dropLong2.parts.map((p) => p.weldGroupId)).size, 4, 'Re-dropping long-prefix template must never collide with existing 48-char weld groups');
  for (const p of dropLong2.parts) {
    assert.ok(p.weldGroupId.length <= 48, `Dropped weldGroupId exceeded 48 chars: ${p.weldGroupId.length}`);
  }

  // Multi-word trailing-whitespace boundary collision immunity + stale eshkolClosure invalidation on drop!
  const spaceTpl = {
    id: 'space-wg',
    name: 'Space Weld Groups',
    parts: [
      { id: 'sa', shape: 'Box', material: 'Fe', pos: [0, 0.2, 0], scale: [0.1, 0.1, 0.1], weldGroupId: 'left front bearing frame assembly module' },
      { id: 'sb', shape: 'Box', material: 'Cu', pos: [0.3, 0.2, 0], scale: [0.1, 0.1, 0.1], weldGroupId: 'left front bearing frame assembly module 1' }
    ]
  };
  const dropSpace = dropTemplateIntoAssembly({
    id: 'with-closure',
    eshkolClosure: { schema: ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA, validityBox: [300, 900], degree: 2, maxRelError: 0.05, coefficients: [10, 1] },
    parts: [{ id: 't0', shape: 'Box', material: 'Fe', pos: [0, 0.2, 0], scale: [0.1, 0.1, 0.1], weldGroupId: 'drop12-left front bearing frame assembly module  x' }]
  }, spaceTpl, { tagPrefix: 'drop12' });
  assert.equal(new Set(dropSpace.parts.map((p) => p.weldGroupId)).size, 3, 'Space-boundary truncation must never merge target or sibling rigid bodies');
  assert.equal(dropSpace.eshkolClosure, null, 'dropTemplateIntoAssembly must clear stale eshkolClosure when parts are added');

  // Tampered localStorage entries violating MAX_WORKSHOP_BODIES or MAX_WORKSHOP_MATERIALS are filtered cleanly by loadSavedTemplates!
  const oversizedMatsStored = {
    id: 'bad-mats',
    parts: Array.from({ length: MAX_WORKSHOP_MATERIALS }, (_, i) => ({ id: `x${i}`, shape: 'Box', material: `CustomMat${i}`, weldGroupId: 'w' }))
  };
  const oversizedBodiesStored = {
    id: 'bad-bodies',
    parts: Array.from({ length: MAX_WORKSHOP_BODIES + 1 }, (_, i) => ({ id: `y${i}`, shape: 'Box', material: 'Fe' }))
  };
  mockStorage.setItem(ULG_WORKSHOP_TEMPLATE_STORAGE_KEY, JSON.stringify([oversizedMatsStored, oversizedBodiesStored, base]));
  const filteredStored = loadSavedTemplates(mockStorage);
  assert.equal(filteredStored.length, 1);
  assert.equal(filteredStored[0].id, 'tpl-cell');

  // Idempotency of normalizeWorkshopAssembly & sanitizeEshkolClosure across space-boundary truncation + dedup/delete!
  const boundaryId = `${'a'.repeat(63)} b`;
  const boundaryAsm = {
    id: boundaryId,
    name: `${'N'.repeat(79)} x`,
    description: `${'D'.repeat(319)} z`,
    parts: [{ id: 'p0', shape: 'Box', material: 'Fe' }],
    eshkolClosure: {
      schema: ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA,
      lawId: `${'L'.repeat(127)} q`,
      axisName: `${'A'.repeat(47)} w`,
      validityBox: [300, 900],
      degree: 2,
      maxRelError: 0.05,
      coefficients: [10, 1]
    }
  };
  const n1 = normalizeWorkshopAssembly(boundaryAsm);
  const n2 = normalizeWorkshopAssembly(n1);
  assert.deepEqual(n2, n1, 'normalizeWorkshopAssembly & sanitizeEshkolClosure must be strictly idempotent');
  const dupStoreMap = new Map();
  const dupStore = {
    getItem: (k) => dupStoreMap.get(k) ?? null,
    setItem: (k, v) => dupStoreMap.set(k, String(v))
  };
  saveTemplateToStorage(boundaryAsm, dupStore);
  const deduped = saveTemplateToStorage(boundaryAsm, dupStore);
  assert.equal(deduped.length, 1, 'Repeated saveTemplateToStorage with space-boundary ID must deduplicate cleanly');
  const afterDel = deleteTemplateFromStorage(deduped[0].id, dupStore);
  assert.equal(afterDel.length, 0, 'deleteTemplateFromStorage must match space-boundary ID cleanly');

  // Sandboxed iframe / blocked globalThis.localStorage & QuotaExceededError must preserve prior session templates!
  const origDesc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() { throw new Error('SecurityError: storage blocked'); }
    });
    assert.deepEqual(loadSavedTemplates(), []);
    const s1 = saveTemplateToStorageWithStatus(base, undefined, []);
    assert.equal(s1.persisted, false);
    assert.equal(s1.templates.length, 1);
    const s2 = saveTemplateToStorageWithStatus({ ...base, id: 'tpl-cell-2', name: 'Cell 2' }, undefined, s1.templates);
    assert.equal(s2.persisted, false);
    assert.equal(s2.templates.length, 2, 'Blocked storage must preserve prior session templates via fallbackList');
    assert.equal(deleteTemplateFromStorage('tpl-cell', undefined, s2.templates).length, 1);
  } finally {
    if (origDesc) Object.defineProperty(globalThis, 'localStorage', origDesc);
    else delete globalThis.localStorage;
  }
  const quotaStore = {
    getItem: () => JSON.stringify([base]),
    setItem: () => { throw new Error('QuotaExceededError'); }
  };
  const q1 = saveTemplateToStorageWithStatus({ ...base, id: 'tpl-q1', name: 'Q1' }, quotaStore, [base]);
  assert.equal(q1.persisted, false);
  assert.equal(q1.templates.length, 2);
  const q2 = saveTemplateToStorageWithStatus({ ...base, id: 'tpl-q2', name: 'Q2' }, quotaStore, q1.templates);
  assert.equal(q2.persisted, false);
  assert.equal(q2.templates.length, 3, 'QuotaExceededError on non-empty storage must still preserve prior session-only templates');
  // Delete-then-save under QuotaExceededError must NEVER resurrect the deleted template from stale storage!
  const delQ = deleteTemplateFromStorageWithStatus('tpl-cell', quotaStore, q2.templates);
  assert.equal(delQ.persisted, false);
  assert.equal(delQ.templates.some((t) => t.id === 'tpl-cell'), false);
  const q3 = saveTemplateToStorageWithStatus({ ...base, id: 'tpl-q3', name: 'Q3' }, quotaStore, delQ.templates);
  assert.equal(q3.templates.some((t) => t.id === 'tpl-cell'), false, 'Deleted template must not be resurrected by subsequent save under QuotaExceededError');

  // Origin localStorage filled by rebuildable Studio SPH derived caches must auto-evict & persist cleanly on retry!
  const studioCloggedMap = new Map([
    [ULG_WORKSHOP_REBUILDABLE_CACHE_KEYS[0], 'X'.repeat(4_800_000)],
    ['user_unrelated_key', 'keep-me']
  ]);
  const studioCloggedStore = {
    getItem: (k) => studioCloggedMap.get(k) ?? null,
    removeItem: (k) => studioCloggedMap.delete(k),
    setItem: (k, v) => {
      let total = String(v).length;
      for (const [ek, ev] of studioCloggedMap.entries()) {
        if (ek !== k) total += String(ev).length;
      }
      if (total > 4_800_100) throw new Error('QuotaExceededError');
      studioCloggedMap.set(k, String(v));
    }
  };
  const customDtAsm = { ...base, id: 'tpl-reclaim', name: 'Reclaim Test', simDtSec: 0.001, workingScaleM: 500, environment: 'deep_space', floorEnabled: false };
  const reclaimed = saveTemplateToStorageWithStatus(customDtAsm, studioCloggedStore);
  assert.equal(reclaimed.persisted, true, 'Must persist after evicting rebuildable Studio SPH cache on QuotaExceededError');
  assert.equal(reclaimed.evictedCaches, true);
  assert.equal(studioCloggedMap.get('user_unrelated_key'), 'keep-me', 'Must never evict unrelated user localStorage keys');
  const reloadedReclaimed = loadSavedTemplates(studioCloggedStore);
  assert.equal(reloadedReclaimed.length, 1);
  assert.equal(reloadedReclaimed[0].simDtSec, 0.001, 'Saved simDtSec must round-trip cleanly');
  assert.equal(reloadedReclaimed[0].workingScaleM, 500);
  assert.equal(reloadedReclaimed[0].floorEnabled, false);
  const droppedDeep = dropTemplateIntoAssembly(
    { id: 'deep-target', environment: 'deep_space', floorEnabled: false, parts: [] },
    { id: 'deep-tpl', environment: 'deep_space', floorEnabled: false, parts: [{ id: 'neg', shape: 'Sphere', material: 'H', pos: [0, -25, 0], scale: [1, 1, 1] }] },
    { offset: [5, 0, 0] }
  );
  assert.equal(droppedDeep.parts[0].pos[1], -25, 'Dropping into floorEnabled:false scene must preserve negative Y');

  // Durable IndexedDB backup must persist & reload templates even when localStorage is permanently quota-blocked!
  const idbMem = new Map();
  const mockIdbFactory = {
    open: () => {
      const req = { result: null, onupgradeneeded: null, onsuccess: null, onerror: null, onblocked: null };
      queueMicrotask(() => {
        const db = {
          objectStoreNames: { contains: () => true },
          createObjectStore: () => {},
          close: () => {},
          transaction: () => {
            const tx = { oncomplete: null, onerror: null, onabort: null };
            tx.objectStore = () => ({
              get: (k) => {
                const gr = { result: undefined, onsuccess: null, onerror: null };
                queueMicrotask(() => {
                  gr.result = idbMem.has(k) ? structuredClone(idbMem.get(k)) : undefined;
                  gr.onsuccess?.();
                });
                return gr;
              },
              put: (val, k) => {
                idbMem.set(k, structuredClone(val));
                queueMicrotask(() => tx.oncomplete?.());
              }
            });
            return tx;
          }
        };
        req.result = db;
        req.onsuccess?.();
      });
      return req;
    }
  };
  const deadLocalStore = {
    getItem: () => null,
    setItem: () => { throw new Error('QuotaExceededError'); }
  };
  const idbSaved = await saveTemplateDurableWithStatus(customDtAsm, deadLocalStore, null, mockIdbFactory);
  assert.equal(idbSaved.localPersisted, false);
  assert.equal(idbSaved.idbPersisted, true);
  assert.equal(idbSaved.persisted, true);
  const idbReloaded = await loadSavedTemplatesDurable(deadLocalStore, mockIdbFactory);
  assert.equal(idbReloaded.length, 1, 'Reload must recover template from IndexedDB when localStorage is blocked/full');
  assert.equal(idbReloaded[0].id, 'tpl-reclaim');
  assert.equal(idbReloaded[0].simDtSec, 0.001);
  const idbDel = await deleteTemplateDurableWithStatus('tpl-reclaim', deadLocalStore, null, mockIdbFactory);
  assert.equal(idbDel.persisted, true);
  assert.equal((await loadSavedTemplatesDurable(deadLocalStore, mockIdbFactory)).length, 0);

  // JSON round-trip + adversarial boundary rejection (including >64 materials & __proto__ hardening!)
  const rt = parseWorkshopAssemblyJson(serializeWorkshopAssemblyJson(combined));
  assert.equal(rt.parts.length, 6);
  const protoImport = parseWorkshopAssemblyJson('{"__proto__":{"hacked":1},"id":"p","parts":[]}');
  assert.equal(protoImport.parts.length, 0);
  assert.equal(({}).hacked, undefined);

  assert.throws(() => parseWorkshopAssemblyJson('['), /Invalid Workshop assembly JSON|Unexpected end/);
  assert.throws(() => parseWorkshopAssemblyJson('[]'), /expected object with parts/);
  assert.throws(() => parseWorkshopAssemblyJson('null'), /expected object with parts/);
  assert.throws(() => parseWorkshopAssemblyJson('x'.repeat(MAX_IMPORT_JSON_BYTES + 10)), /byte limit/);
  const tooManyParts = {
    id: 'big',
    parts: Array.from({ length: MAX_WORKSHOP_SUB_PRIMS + 1 }, (_, i) => ({ id: `p${i}`, shape: 'Box', material: 'Fe' }))
  };
  assert.throws(() => parseWorkshopAssemblyJson(JSON.stringify(tooManyParts)), /primitive limit/);
  const tooManyBodies = {
    id: 'bodies',
    parts: Array.from({ length: MAX_WORKSHOP_BODIES + 1 }, (_, i) => ({ id: `b${i}`, shape: 'Box', material: 'Fe' }))
  };
  assert.throws(() => parseWorkshopAssemblyJson(JSON.stringify(tooManyBodies)), /rigid body limit/);
  const tooManyMats = {
    id: 'mats',
    parts: Array.from({ length: MAX_WORKSHOP_MATERIALS }, (_, i) => ({ id: `m${i}`, shape: 'Box', material: `CustomMat${i}`, weldGroupId: 'one' }))
  };
  assert.throws(() => parseWorkshopAssemblyJson(JSON.stringify(tooManyMats)), /unique material limit/);

  // Null/NaN/Infinity/whitespace/long-ID sanitization & negative maxRelError eshkolClosure stripping
  const sanitized = normalizeWorkshopAssembly({
    id: '  ' + 'a'.repeat(120),
    parts: [null, 'bad', { id: '   ', material: '   ', pos: [Infinity, NaN, -999], scale: [0, -5, Infinity] }],
    eshkolClosure: { schema: ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA, validityBox: [300, 900], degree: 2, maxRelError: -5, certifiedWithinTolerance: true, coefficients: [100, 10] }
  });
  assert.equal(sanitized.id.length <= 64, true);
  assert.equal(sanitized.parts.length, 1);
  assert.equal(sanitized.parts[0].material, 'Fe');
  assert.equal(sanitized.eshkolClosure, null, 'Negative maxRelError must be rejected by sanitizeEshkolClosure');
  assert.equal(({}).hacked, undefined);

  // Delete template
  assert.equal(deleteTemplateFromStorage('tpl-cell', mockStorage).length, 0);

  // Fail-closed Eshkol Tier-1 closure evaluator (domain, NaN, null/empty coercion, corrupt coeffs, fingerprint mismatch!)
  const syntheticClosure = {
    schema: ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA,
    validityBox: [300, 900],
    outputUnit: 'W',
    geometryFingerprint: 'fp-machine-a',
    certifiedWithinTolerance: true,
    maxRelError: 0,
    coefficients: [100, 25, 0] // f(u) = 100 + 25*u -> f(300)=75, f(600)=100, f(900)=125
  };
  const zeroDomainClosure = { ...syntheticClosure, validityBox: [0, 12] };
  assert.equal(evaluateDistilledWorkshopClosure(zeroDomainClosure, null).admitted, false, 'null must fail closed on [0, 12] domain');
  assert.equal(evaluateDistilledWorkshopClosure(zeroDomainClosure, '').admitted, false, 'empty string must fail closed on [0, 12] domain');
  assert.equal(
    evaluateDistilledWorkshopClosure({ ...syntheticClosure, certifiedWithinTolerance: false }, 600).admitted,
    false,
    'Uncertified closure (certifiedWithinTolerance === false) must fail closed'
  );
  assert.equal(
    evaluateDistilledWorkshopClosure({ ...syntheticClosure, certifiedWithinTolerance: null }, 600).admitted,
    false,
    'Falsy non-boolean certifiedWithinTolerance must fail closed'
  );
  assert.equal(
    evaluateDistilledWorkshopClosure({ ...syntheticClosure, maxRelError: 0.42 }, 600).admitted,
    false,
    'Out-of-tolerance closure (maxRelError > 0.25) must fail closed'
  );
  assert.equal(
    evaluateDistilledWorkshopClosure({ ...syntheticClosure, maxRelError: Number.NaN }, 600).admitted,
    false,
    'NaN maxRelError must fail closed'
  );
  assert.equal(
    evaluateDistilledWorkshopClosure({ ...syntheticClosure, maxRelError: Number.POSITIVE_INFINITY }, 600).admitted,
    false,
    'Infinite maxRelError must fail closed'
  );
  const mid = evaluateDistilledWorkshopClosure(syntheticClosure, 600, { expectedGeometryFingerprint: 'fp-machine-a' });
  assert.equal(mid.admitted, true);
  assert.equal(mid.fallbackRequired, false);
  assert.ok(Math.abs(mid.value - 100) < 1e-6);
  const hi = evaluateDistilledWorkshopClosure(syntheticClosure, 900);
  assert.equal(hi.admitted, true);
  assert.ok(Math.abs(hi.value - 125) < 1e-6);
  // Out-of-domain, NaN, fingerprint mismatch & bad coefficients MUST fail closed!
  assert.equal(evaluateDistilledWorkshopClosure(syntheticClosure, 250).admitted, false);
  assert.equal(evaluateDistilledWorkshopClosure(syntheticClosure, 950).admitted, false);
  assert.equal(evaluateDistilledWorkshopClosure(syntheticClosure, Number.NaN).admitted, false);
  assert.equal(evaluateDistilledWorkshopClosure(syntheticClosure, 600, { expectedGeometryFingerprint: 'fp-machine-b' }).admitted, false);
  assert.equal(evaluateDistilledWorkshopClosure({ ...syntheticClosure, validityBox: [900, 300] }, 600).admitted, false);
  assert.equal(evaluateDistilledWorkshopClosure({ ...syntheticClosure, coefficients: [1, NaN] }, 600).admitted, false);
});

test('ADR-0001 static anti-shortcut, security & WGSL Metal safety gate across all Workshop source files', () => {
  const files = [
    'src/runtime/unified/workshopMaterialPhysics.js',
    'src/runtime/unified/workshopAssemblyCompiler.js',
    'src/runtime/unified/workshopMeshPpfGpu.js',
    'src/runtime/unified/workshopMultiphysicsGpu.js',
    'src/runtime/unified/workshopEshkolDistiller.js',
    'src/demos/ulgWorkshopRenderer.js',
    'src/demos/ulgWorkshopDemo.js',
    'workshop.html'
  ];

  const forbiddenPatterns = [
    { name: 'functional role tag', re: /['"](?:fission-core|fusion-core|steam-engine|ic-engine|wire-bus|em-coil)['"]/i },
    { name: 'abstract joint class', re: /\b(?:HingeJoint|SliderJoint|BallJoint|SpringJoint|WeldJoint)\b/ },
    { name: 'single-thread workgroup_size(1)', re: /@workgroup_size\s*\(\s*1(?:\s*,\s*1(?:\s*,\s*1)?)?\s*\)/ },
    { name: 'AI co-author attribution', re: /Co-Authored-By:|Generated by Claude|Generated by Codex/i }
  ];

  for (const rel of files) {
    const src = fs.readFileSync(path.join(REPO_ROOT, rel), 'utf8');
    for (const rule of forbiddenPatterns) {
      assert.equal(rule.re.test(src), false, `Forbidden ${rule.name} found in ${rel}`);
    }
    if (rel === 'src/demos/ulgWorkshopDemo.js') {
      assert.equal(/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML\b/.test(src), false, 'Zero HTML string injection allowed in ulgWorkshopDemo.js');
    }
  }
});

test('Unified Mesh PPF compiler: all 8 shapes produce watertight closed manifolds with exact Euler characteristic, positive volume & Baerentzen-Aanaes pseudonormals', () => {
  const cases = [
    { name: 'Box', sub: { shapeId: 0, scale: [0.2, 0.15, 0.3] }, chi: 2 },
    { name: 'Cylinder', sub: { shapeId: 1, scale: [0.18, 0.25, 0.18] }, chi: 2 },
    { name: 'Sphere', sub: { shapeId: 2, scale: [0.22, 0.22, 0.22] }, chi: 2 },
    { name: 'Tube', sub: { shapeId: 3, scale: [0.20, 0.30, 0.20], innerRadiusRatio: 0.72 }, chi: 0 },
    { name: 'Cone', sub: { shapeId: 4, scale: [0.20, 0.28, 0.20] }, chi: 2 },
    { name: 'Torus', sub: { shapeId: 5, scale: [0.35, 0.08, 0.35] }, chi: 0 },
    { name: 'Gear-12T', sub: { shapeId: 6, scale: [0.35, 0.055, 0.35], teeth: 12 }, chi: 2 },
    { name: 'Blade', sub: { shapeId: 7, scale: [0.25, 0.04, 0.10] }, chi: 2 }
  ];
  for (const c of cases) {
    const { verts, tris } = buildRawSubPrimitiveMesh(c.sub);
    const directed = new Set();
    const undirected = new Set();
    let vol6 = 0;
    for (const [a, b, d] of tris) {
      assert.ok(a !== b && b !== d && a !== d, `${c.name}: degenerate triangle`);
      for (const [u, v] of [[a, b], [b, d], [d, a]]) {
        const dk = `${u}->${v}`;
        assert.equal(directed.has(dk), false, `${c.name}: duplicate directed half-edge ${dk} (flipped winding!)`);
        directed.add(dk);
        undirected.add(u < v ? `${u}_${v}` : `${v}_${u}`);
      }
      const p0 = verts[a], p1 = verts[b], p2 = verts[d];
      vol6 += p0[0] * (p1[1] * p2[2] - p1[2] * p2[1])
        + p0[1] * (p1[2] * p2[0] - p1[0] * p2[2])
        + p0[2] * (p1[0] * p2[1] - p1[1] * p2[0]);
    }
    // Every directed half-edge MUST have its exact opposite half-edge (100% closed watertight manifold!)
    for (const dk of directed) {
      const [u, v] = dk.split('->');
      assert.equal(directed.has(`${v}->${u}`), true, `${c.name}: open boundary half-edge ${dk}`);
    }
    const euler = verts.length - undirected.size + tris.length;
    assert.equal(euler, c.chi, `${c.name}: expected Euler characteristic chi=${c.chi}, got V=${verts.length} E=${undirected.size} F=${tris.length} -> ${euler}`);
    assert.ok(vol6 > 1e-6, `${c.name}: expected strictly positive outward signed volume, got ${vol6 / 6}`);
  }

  // Compile all 8 full machine presets through compileWorkshopCollisionMeshes and verify unit finite pseudonormals
  // AND exact matProps parity with WorkshopMatRow (stride = 40 floats, zero shifted material properties!).
  for (const preset of buildWorkshopPresets()) {
    const compiled = compileWorkshopAssembly(preset);
    if (compiled.bodyCount === 0) continue;
    const meshes = compileWorkshopCollisionMeshes(compiled);
    assert.equal(meshes.subCount, compiled.subCount);
    assert.ok(meshes.vertCount > 0 && meshes.triCount > 0 && meshes.edgeCount > 0);
    for (let si = 0; si < meshes.subDescs.length; si += 1) {
      const sd = meshes.subDescs[si];
      const mat = compiled.materialBank.materials[sd.matIdx];
      assert.ok(mat, `${preset.id}: missing materialBank entry for matIdx=${sd.matIdx}`);
      assert.ok(Math.abs(sd.matProps[0] - mat.youngsEffNorm) < 1e-5, `${preset.id} sub ${si} (${mat.key}): eNorm mismatch ${sd.matProps[0]} vs ${mat.youngsEffNorm}`);
      assert.ok(Math.abs(sd.matProps[1] - mat.frictionMu) < 1e-5, `${preset.id} sub ${si} (${mat.key}): frictionMu mismatch ${sd.matProps[1]} vs ${mat.frictionMu}`);
      assert.ok(Math.abs(sd.matProps[2] - mat.restitution) < 1e-5, `${preset.id} sub ${si} (${mat.key}): restitution mismatch ${sd.matProps[2]} vs ${mat.restitution}`);
      assert.ok(Math.abs(sd.matProps[3] - mat.thermalCondWMK) < 1e-3, `${preset.id} sub ${si} (${mat.key}): thermalCondWMK mismatch ${sd.matProps[3]} vs ${mat.thermalCondWMK}`);
    }
    for (let i = 0; i < meshes.vertCount; i += 1) {
      const o = i * 8;
      const nl = Math.hypot(meshes.vertsF32[o + 4], meshes.vertsF32[o + 5], meshes.vertsF32[o + 6]);
      assert.ok(Math.abs(nl - 1.0) < 1e-4, `${preset.id}: unnormalized vertex pseudonormal ${nl} at vert ${i}`);
    }
  }

  // Static WGSL contract gate on all 6 Mesh-PPF shaders:
  //   1. ZERO per-shape branches (`sid ==`, `shape_id ==`, `shapeId ==`) in narrowphase WGSL!
  //   2. <= 7 storage buffers per compute stage (Apple Metal / WebGPU 8-storage-buffer safe)!
  //   3. Zero `@workgroup_size(1)` serial compute bottlenecks!
  const wgslPack = buildWorkshopMeshPpfWgsl('');
  const shaderEntries = Object.entries(wgslPack);
  assert.equal(shaderEntries.length, 6, 'Expected 6 unified mesh-PPF WGSL modules');
  for (const [name, code] of shaderEntries) {
    assert.equal(/\b(?:sid|shape_id|shapeId)\s*[!=]=/.test(code), false, `${name}: forbidden shape-ID branch inside unified mesh-PPF WGSL`);
    assert.equal(/@workgroup_size\s*\(\s*1(?:\s*,\s*1(?:\s*,\s*1)?)?\s*\)/.test(code), false, `${name}: forbidden @workgroup_size(1)`);
    const storageBindings = code.match(/var<storage\b/g) || [];
    assert.ok(storageBindings.length <= 7, `${name}: ${storageBindings.length} storage buffers exceeds Apple Metal <= 7 safety cap`);
  }
});

test('Anti-telekinesis physical weld law: zero disconnected air-gap welds across all 17 presets & hanger removal physically detaches front cart bearings', () => {
  const presets = buildWorkshopPresets();
  for (const preset of presets) {
    const compiled = compileWorkshopAssembly(preset);
    assert.equal(
      compiled.disconnectedWeldSplits.length,
      0,
      `${preset.id}: contains floating air-gap welded parts: ${JSON.stringify(compiled.disconnectedWeldSplits)}`
    );
    if (compiled.environment?.floorEnabled === false) continue;
    const scM = compiled.scaleChart?.chartScaleM || 1.0;
    const floorTolM = 0.02 * Math.max(1.0, scM);
    const supportTolM = 0.01 * Math.max(1.0, scM);
    // Every structural static weld group must either touch the floor (y <= 0.02 * chartScaleM) OR be physically seated/supported inside another floor-grounded static body (e.g., B4C rod inside guide bore or spark electrode inside ceramic insulator)!
    const staticBounds = new Map();
    for (const b of compiled.bodies) {
      if (!b.isStatic) continue;
      const bSubPrims = compiled.subPrims.filter((s) => s.bodyIdx === b.bodyIdx);
      const lo = [Infinity, Infinity, Infinity];
      const hi = [-Infinity, -Infinity, -Infinity];
      for (const s of bSubPrims) {
        const part = preset.parts[s.origPartIndex ?? s.partIndex];
        const raw = buildRawSubPrimitiveMesh(s);
        const q = eulerDegToQuat(part.rotDeg);
        for (const v of raw.verts) {
          const r = quatRotateVec(q, v);
          for (let k = 0; k < 3; k += 1) {
            const c = r[k] * scM + part.pos[k];
            if (c < lo[k]) lo[k] = c;
            if (c > hi[k]) hi[k] = c;
          }
        }
      }
      staticBounds.set(b.bodyIdx, { b, lo, hi });
    }
    const groundedIds = new Set([...staticBounds.values()].filter((e) => e.lo[1] <= floorTolM).map((e) => e.b.bodyIdx));
    for (const entry of staticBounds.values()) {
      if (groundedIds.has(entry.b.bodyIdx)) continue;
      const supportedByGrounded = [...groundedIds].some((gid) => {
        const g = staticBounds.get(gid);
        return entry.lo[0] <= g.hi[0] + supportTolM && entry.hi[0] >= g.lo[0] - supportTolM
          && entry.lo[1] <= g.hi[1] + supportTolM && entry.hi[1] >= g.lo[1] - supportTolM
          && entry.lo[2] <= g.hi[2] + supportTolM && entry.hi[2] >= g.lo[2] - supportTolM;
      });
      assert.ok(supportedByGrounded, `${preset.id}: static body "${entry.b.key}" floats in mid-air without floor or grounded support (minY=${entry.lo[1].toFixed(3)} m)`);
    }
  }

  // Causality detachment proof: deleting the front bearing hangers on electric-motor-cart MUST physically split
  // bear-fl and bear-fr off cart-frame into separate rigid bodies (ZERO telekinetic motion across empty air!).
  const cart = presets.find((p) => p.id === 'electric-motor-cart');
  const cartIntact = compileWorkshopAssembly(cart);
  assert.equal(cartIntact.bodyCount, 3);
  const cartNoFrontHangers = {
    ...cart,
    parts: cart.parts.filter((p) => p.id !== 'hang-fl' && p.id !== 'hang-fr')
  };
  const cartDetached = compileWorkshopAssembly(cartNoFrontHangers);
  assert.equal(cartDetached.disconnectedWeldSplits.length, 1, 'Removing front hangers must split cart-frame');
  assert.equal(cartDetached.bodyCount, 5, 'bear-fl and bear-fr must detach into 2 independent rigid bodies');

  // Bearing clearance non-welding proof: an axle centered inside a hollow Tube bearing (6.5 mm clearance > 4 mm weld tol)
  // MUST NOT falsely merge even if assigned the same weldGroupId!
  const bearAndAxle = [
    cart.parts.find((p) => p.id === 'bear-fl'),
    cart.parts.find((p) => p.id === 'axle-front')
  ];
  assert.equal(primitivesPhysicallyTouch(bearAndAxle[0], bearAndAxle[1]), false, 'Axle inside hollow Tube bearing clearance must not falsely weld');
  const splitCheck = partitionPhysicalWeldGroups(bearAndAxle.map((p) => ({ ...p, weldGroupId: 'fake-weld' })));
  assert.equal(splitCheck.groups.length, 2, 'Non-touching axle and Tube bearing must split into 2 physical bodies');

  // Reactor axial steam turbine coaxial alignment + identical chiral blade pitch verification!
  const rx = presets.find((p) => p.id === 'fission-reactor-turbine');
  const duct = rx.parts.find((p) => p.id === 'steam-duct');
  const shaft = rx.parts.find((p) => p.id === 'turb-shaft');
  const blades = rx.parts.filter((p) => p.shape === 'Blade');
  assert.equal(blades.length, 6, 'Expected 6 symmetric axial turbine blades');
  const ductAxis = quatRotateVec(eulerDegToQuat(duct.rotDeg), [0, 1, 0]);
  const shaftAxis = quatRotateVec(eulerDegToQuat(shaft.rotDeg), [0, 1, 0]);
  assert.ok(Math.abs(ductAxis[0]) > 0.99 && Math.abs(shaftAxis[0]) > 0.99, `Steam duct and turbine shaft must be parallel along +X: duct=${ductAxis}, shaft=${shaftAxis}`);
  const radialNozzleOff = Math.hypot(duct.pos[1] - shaft.pos[1], duct.pos[2] - shaft.pos[2]);
  assert.ok(radialNozzleOff >= 0.12 && radialNozzleOff <= 0.28, `De Laval steam nozzle must aim through the swept blade ring (0.12..0.28 m off shaft axis), not dead-center on solid hub! got ${radialNozzleOff}`);
  const bladeFaceLocal = [Math.cos(0.45), 0, Math.sin(0.45)];
  const chiralDots = blades.map((b) => {
    const q = eulerDegToQuat(b.rotDeg);
    const rVec = [0, b.pos[1] - shaft.pos[1], b.pos[2] - shaft.pos[2]];
    const rLen = Math.hypot(rVec[1], rVec[2]);
    const rHat = [0, rVec[1] / rLen, rVec[2] / rLen];
    const tHat = [0, -rHat[2], rHat[1]]; // +X right-hand tangent
    const nW = quatRotateVec(q, bladeFaceLocal);
    return { axial: nW[0], tang: nW[1] * tHat[1] + nW[2] * tHat[2] };
  });
  for (let i = 0; i < chiralDots.length; i += 1) {
    assert.ok(Math.abs(chiralDots[i].axial - Math.cos(0.45)) < 1e-3, `Blade ${i + 1} axial pitch mismatch: ${chiralDots[i].axial}`);
    assert.ok(Math.abs(chiralDots[i].tang - Math.sin(0.45)) < 1e-3, `Blade ${i + 1} chiral tangential pitch mismatch: ${chiralDots[i].tang}`);
  }
});

test('Workshop Gate 1 isotope selector: first-principles mass/density, fission vs fertile, resonant absorbers, distinct GPU rows & Strip-All-Labels invariance', () => {
  // 1. Canonical parsing & invalid nuclide rejection
  assert.equal(parseWorkshopIsotope('U-235')?.isotope, 'U-235');
  assert.equal(parseWorkshopIsotope('235U')?.isotope, 'U-235');
  assert.equal(parseWorkshopIsotope('D')?.isotope, 'H-2');
  assert.equal(parseWorkshopIsotope('T')?.isotope, 'H-3');
  assert.equal(parseWorkshopIsotope('natural'), null);
  assert.equal(parseWorkshopIsotope('H-99'), null);
  assert.equal(normalizeWorkshopIsotopeForMaterial('UO2', 'U-235'), 'U-235');
  assert.equal(normalizeWorkshopIsotopeForMaterial('Cu', 'U-235'), null, 'Foreign element isotope must be rejected');
  assert.equal(formatWorkshopMaterialKey('UO2', 'U-235'), 'UO2@U-235');
  assert.equal(formatWorkshopMaterialKey('UO2', null), 'UO2');

  // 2. Gate 1 isotope enumeration across elements & compounds
  const uo2Isos = listWorkshopIsotopesForMaterial('UO2');
  assert.ok(uo2Isos.some((o) => o.isotope === 'U-235' && o.fissile === true), 'UO2 must enumerate fissile U-235');
  assert.ok(uo2Isos.some((o) => o.isotope === 'U-238' && o.fissile === false && o.fertile === true), 'UO2 must enumerate fertile U-238');
  const b4cIsos = listWorkshopIsotopesForMaterial('B4C');
  assert.ok(b4cIsos.some((o) => o.isotope === 'B-10' && o.absorber === true), 'B4C must enumerate B-10 absorber');
  assert.ok(b4cIsos.some((o) => o.isotope === 'B-11' && o.absorber === false), 'B4C must enumerate low-sigma B-11');
  const h2oIsos = listWorkshopIsotopesForMaterial('H2O');
  assert.ok(h2oIsos.some((o) => o.isotope === 'H-2') && h2oIsos.some((o) => o.isotope === 'H-1'));

  // 3. First-principles isotope physics: U-235 vs U-238, B-10 vs B-11, Li-6 vs Li-7, H2O vs D2O!
  const u235 = resolveWorkshopMaterial('UO2', 'U-235');
  const u238 = resolveWorkshopMaterial('UO2', 'U-238');
  assert.ok(u235.nuclear.macroSigF2 > 50, `Pure U-235 in UO2 must have high thermal fission Σf2 (got ${u235.nuclear.macroSigF2})`);
  assert.equal(u238.nuclear.macroSigF2, 0, `Pure U-238 in UO2 must have ZERO thermal fission Σf2 (got ${u238.nuclear.macroSigF2})`);
  assert.ok(u238.rhoSolid > u235.rhoSolid * 1.008, `U-238 must be denser than U-235 (${u238.rhoSolid} vs ${u235.rhoSolid})`);

  const b10 = resolveWorkshopMaterial('B4C', 'B-10');
  const b11 = resolveWorkshopMaterial('B4C', 'B-11');
  assert.ok(b10.nuclear.macroSigA2 > 1000 && b11.nuclear.macroSigA2 < 1.0, `B-10 must be massive thermal absorber vs transparent B-11 (${b10.nuclear.macroSigA2} vs ${b11.nuclear.macroSigA2})`);

  const li6 = resolveWorkshopMaterial('FLiBe', 'Li-6');
  const li7 = resolveWorkshopMaterial('FLiBe', 'Li-7');
  assert.ok(li6.nuclear.macroSigA2 > 500 && li7.nuclear.macroSigA2 < 1.0, `Li-6 must absorb thermal neutrons strongly vs Li-7 (${li6.nuclear.macroSigA2} vs ${li7.nuclear.macroSigA2})`);

  const lightWater = resolveWorkshopMaterial('H2O', 'H-1');
  const heavyWater = resolveWorkshopMaterial('H2O', 'H-2');
  assert.ok(heavyWater.rhoSolid > lightWater.rhoSolid * 1.09 && heavyWater.rhoSolid < lightWater.rhoSolid * 1.13, `Heavy water D2O must be ~1.11x denser than H2O (${heavyWater.rhoSolid} vs ${lightWater.rhoSolid})`);
  assert.ok(heavyWater.nuclear.macroSigA2 < lightWater.nuclear.macroSigA2 * 0.05, `Heavy water D2O must have dramatically lower thermal capture than H2O (${heavyWater.nuclear.macroSigA2} vs ${lightWater.nuclear.macroSigA2})`);

  // 4. Distinct GPU material rows, JSON round-trip & Strip-All-Labels bit-exact invariance!
  const asm = normalizeWorkshopAssembly({
    id: 'isotope-bank-test',
    name: 'Isotope Bank Test',
    parts: [
      { id: 'fuel-235', name: 'Fissile Core', shape: 'Cylinder', material: 'UO2', isotope: 'U-235', pos: [-0.3, 0.25, 0], scale: [0.1, 0.2, 0.1] },
      { id: 'fuel-238', name: 'Fertile Blanket', shape: 'Cylinder', material: 'UO2', isotope: 'U-238', pos: [0.3, 0.25, 0], scale: [0.1, 0.2, 0.1] }
    ]
  });
  assert.equal(countDistinctWorkshopMaterials(asm.parts), 3, 'Fe + UO2@U-235 + UO2@U-238 must occupy 3 distinct GPU material rows');
  const compiled = compileWorkshopAssembly(asm);
  const compiledStripped = compileWorkshopAssembly(stripAllCosmeticLabels(asm));
  const roundTrip = compileWorkshopAssembly(parseWorkshopAssemblyJson(serializeWorkshopAssemblyJson(asm)));
  assert.equal(compiled.materialBank.count, 3);
  assert.notEqual(compiled.subPrims[0].matIdx, compiled.subPrims[1].matIdx, 'U-235 and U-238 parts must bind distinct GPU matIdx');
  assert.deepEqual(Array.from(compiled.materialBank.packed), Array.from(compiledStripped.materialBank.packed), 'Strip-All-Labels must preserve bit-identical isotope GPU material bank');
  assert.deepEqual(Array.from(compiled.bodiesPacked), Array.from(compiledStripped.bodiesPacked), 'Strip-All-Labels must preserve bit-identical isotope body mass/inertia');
  assert.deepEqual(Array.from(compiled.materialBank.packed), Array.from(roundTrip.materialBank.packed), 'JSON round-trip must preserve isotope GPU material bank');
});

test('Workshop direct preset URL linking across all 19 presets, ?sim=true auto-start, extended camera zoom bounds, & blast-range geometry hygiene', () => {
  const presets = buildWorkshopPresets();
  assert.equal(presets.length, 19);

  // 1. Every single Workshop preset resolves via exact ID, uppercase ID, 1-based number, and hash
  for (let i = 0; i < presets.length; i += 1) {
    const p = presets[i];
    const fromQuery = parseWorkshopUrlOptions(`?preset=${p.id}`, '', presets);
    assert.equal(fromQuery.presetMatched, true, `Preset ${p.id} must resolve from ?preset=`);
    assert.equal(fromQuery.resolvedPresetId, p.id);
    assert.equal(fromQuery.autoStartSim, false);

    const fromUpper = parseWorkshopUrlOptions(`?preset=${p.id.toUpperCase()}&sim=true`, '', presets);
    assert.equal(fromUpper.resolvedPresetId, p.id);
    assert.equal(fromUpper.autoStartSim, true, `?preset=${p.id}&sim=true must enable autoStartSim`);

    const fromNum = parseWorkshopUrlOptions(`?preset=${i + 1}&sim=1`, '', presets);
    assert.equal(fromNum.resolvedPresetId, p.id, `?preset=${i + 1} must resolve to ${p.id}`);
    assert.equal(fromNum.autoStartSim, true);

    const fromHash = parseWorkshopUrlOptions('', `#preset=${p.id}&sim=true`, presets);
    assert.equal(fromHash.resolvedPresetId, p.id, `#preset=${p.id} must resolve from hash`);
    assert.equal(fromHash.autoStartSim, true);
  }

  // Friendly aliases & empty/sim interactions
  assert.equal(resolveWorkshopPresetByQuery(presets, 'criticality')?.id, 'u235-critical-drop');
  assert.equal(resolveWorkshopPresetByQuery(presets, 'cart')?.id, 'electric-motor-cart');
  assert.equal(resolveWorkshopPresetByQuery(presets, 'steam')?.id, 'steam-piston-engine');
  assert.equal(parseWorkshopUrlOptions('?preset=u235-critical-drop&sim=false', '', presets).autoStartSim, false);
  assert.equal(parseWorkshopUrlOptions('?empty=1&sim=true', '', presets).startEmpty, true);
  assert.equal(parseWorkshopUrlOptions('?empty=1&sim=true', '', presets).autoStartSim, false, 'Empty canvas must not auto-start empty sim');

  // 2. Bidirectional URL builder preserves unrelated query parameters (`embedded`, `theme`)
  const built = buildWorkshopPresetUrl('https://example.test/ulg/workshop.html?embedded=exowebtui&theme=paper', {
    presetId: 'u235-critical-drop',
    sim: true
  });
  const parsedBuilt = new URL(built);
  assert.equal(parsedBuilt.searchParams.get('embedded'), 'exowebtui');
  assert.equal(parsedBuilt.searchParams.get('theme'), 'paper');
  assert.equal(parsedBuilt.searchParams.get('preset'), 'u235-critical-drop');
  assert.equal(parsedBuilt.searchParams.get('sim'), 'true');
  assert.equal(parsedBuilt.searchParams.get('empty'), null);

  const relHref = buildWorkshopRelativePresetHref({ presetId: 'u235-critical-drop', sim: true });
  assert.equal(relHref, './workshop.html?preset=u235-critical-drop&sim=true');

  // 3. Extended zoom-out camera distance bounds (>= 40 m max so criticality blast arena can be viewed wide!)
  assert.ok(WORKSHOP_CAMERA_MAX_DIST >= 40.0, `Expected extended zoom-out >= 40m, got ${WORKSHOP_CAMERA_MAX_DIST}`);
  assert.equal(clampWorkshopCameraDistance(0.1), WORKSHOP_CAMERA_MIN_DIST);
  assert.equal(clampWorkshopCameraDistance(30.0), 30.0);
  assert.equal(clampWorkshopCameraDistance(999.0), WORKSHOP_CAMERA_MAX_DIST);

  // 3b. Adjustable simulation dt bounds, query parsing (?dt=0.5ms / ?dt=2 / ?dt=0.001) & clean URL round-trip
  assert.equal(clampWorkshopSimDtS(1e-7), WORKSHOP_SIM_DT_MIN_S);
  assert.equal(clampWorkshopSimDtS(1.0), WORKSHOP_SIM_DT_MAX_S);
  assert.equal(clampWorkshopSimDtS(Number.NaN), WORKSHOP_SIM_DT_DEFAULT_S);
  assert.ok(Math.abs(parseWorkshopSimDtParam('0.5ms') - 0.0005) < 1e-9);
  assert.ok(Math.abs(parseWorkshopSimDtParam('2') - 0.002) < 1e-9);
  assert.ok(Math.abs(parseWorkshopSimDtParam('0.001') - 0.001) < 1e-9);
  assert.equal(parseWorkshopSimDtParam('invalid'), null);
  assert.ok(formatWorkshopSimDtLabel(0.001).includes('1.0 ms'));
  const parsedWithDt = parseWorkshopUrlOptions('?preset=u235-critical-drop&sim=true&dt=0.5ms', '', presets);
  assert.equal(parsedWithDt.hasCustomDt, true);
  assert.ok(Math.abs(parsedWithDt.simDtSec - 0.0005) < 1e-9);
  const builtWithDt = new URL(buildWorkshopPresetUrl('https://example.test/ulg/workshop.html', {
    presetId: 'u235-critical-drop',
    sim: true,
    dtSec: 0.0005
  }));
  assert.equal(builtWithDt.searchParams.get('dt'), '0.50ms');
  const builtDefaultDt = new URL(buildWorkshopPresetUrl('https://example.test/ulg/workshop.html?dt=0.50ms', {
    presetId: 'u235-critical-drop',
    sim: true,
    dtSec: WORKSHOP_SIM_DT_DEFAULT_S
  }));
  assert.equal(builtDefaultDt.searchParams.get('dt'), null, 'Default 1/60s dt should omit ?dt from clean URLs');

  // 4. u235-critical-drop blast arena: 28 core inner/outer blast-ring parts PLUS realistic buildings, bridges & cars at
  //    150 m, 450 m, 1 km, 2 km, 3.5 km, 5 km & 6.5 km, zero initial overlaps between independent rigid bodies, tight initial
  //    3.5x2.5m core voxel domain around energetic U-235 core + wide full assemblyBounds!
  const crit = presets.find((p) => p.id === 'u235-critical-drop');
  const nearCritParts = (crit?.parts || []).filter((p) => Math.hypot(p.pos[0], p.pos[2]) <= 5.0);
  assert.ok(crit && nearCritParts.length === 28 && crit.parts.length >= 100, `Expected 28 core arena parts + downrange buildings/cars in u235-critical-drop, got near=${nearCritParts.length}, total=${crit?.parts?.length}`);
  const compiledCrit = compileWorkshopAssembly(crit);
  assert.ok(
    Math.abs((compiledCrit.domainMaxM[0] - compiledCrit.domainMinM[0]) - 3.5) < 1e-5
      && Math.abs((compiledCrit.domainMaxM[2] - compiledCrit.domainMinM[2]) - 2.5) < 1e-5,
    `Initial t=0 neutronics domain must stay tightly focused 3.5x2.5m around U-235 core (got ${(compiledCrit.domainMaxM[0] - compiledCrit.domainMinM[0]).toFixed(2)}x${(compiledCrit.domainMaxM[2] - compiledCrit.domainMinM[2]).toFixed(2)})`
  );
  assert.ok(
    (compiledCrit.assemblyBoundsMaxM[0] - compiledCrit.assemblyBoundsMinM[0]) >= 6500.0
      && (compiledCrit.assemblyBoundsMaxM[2] - compiledCrit.assemblyBoundsMinM[2]) >= 40.0,
    `Full assemblyBounds must span 150m..6.5km test range, got ${(compiledCrit.assemblyBoundsMaxM[0] - compiledCrit.assemblyBoundsMinM[0]).toFixed(2)}x${(compiledCrit.assemblyBoundsMaxM[2] - compiledCrit.assemblyBoundsMinM[2]).toFixed(2)}`
  );
  // Check no two independent body pairs (dynamic-dynamic OR dynamic-static, using rotated AABB corners!)
  // deeply overlap at t=0 across BOTH u235-critical-drop and thermonuclear-two-stage-drop!
  const worldBoundsOf = (part) => {
    const q = eulerDegToQuat(part.rotDeg || [0, 0, 0]);
    const [sx, sy, sz] = part.scale;
    const lo = [Infinity, Infinity, Infinity];
    const hi = [-Infinity, -Infinity, -Infinity];
    for (const ex of [-sx, sx]) {
      for (const ey of [-sy, sy]) {
        for (const ez of [-sz, sz]) {
          const w = quatRotateVec(q, [ex, ey, ez]);
          for (let k = 0; k < 3; k += 1) {
            const c = part.pos[k] + w[k];
            if (c < lo[k]) lo[k] = c;
            if (c > hi[k]) hi[k] = c;
          }
        }
      }
    }
    return { lo, hi };
  };
  const hbPreset = presets.find((p) => p.id === 'thermonuclear-two-stage-drop');
  for (const [presetName, asm] of [['u235-critical-drop', crit], ['thermonuclear-two-stage-drop', hbPreset]]) {
    assert.ok(asm, `Missing preset ${presetName}`);
    const cAsm = compileWorkshopAssembly(asm);
    const bodyIdxByPartId = new Map(cAsm.subPrims.map((s) => [s.partId, s.bodyIdx]));
    const boundsById = new Map(asm.parts.map((p) => [p.id, worldBoundsOf(p)]));
    for (let i = 0; i < asm.parts.length; i += 1) {
      for (let j = i + 1; j < asm.parts.length; j += 1) {
        const a = asm.parts[i];
        const b = asm.parts[j];
        if (a.isStatic && b.isStatic) continue;
        if (bodyIdxByPartId.get(a.id) === bodyIdxByPartId.get(b.id)) continue;
        // Hollow static Tube enclosures legitimately contain smaller inner parts (bore / radiation channel)
        if ((a.isStatic && a.shape === 'Tube') || (b.isStatic && b.shape === 'Tube')) continue;
        const ba = boundsById.get(a.id);
        const bb = boundsById.get(b.id);
        const ox = Math.min(ba.hi[0], bb.hi[0]) - Math.max(ba.lo[0], bb.lo[0]);
        const oy = Math.min(ba.hi[1], bb.hi[1]) - Math.max(ba.lo[1], bb.lo[1]);
        const oz = Math.min(ba.hi[2], bb.hi[2]) - Math.max(ba.lo[2], bb.lo[2]);
        assert.ok(!(ox > 0.002 && oy > 0.002 && oz > 0.002), `${presetName}: initial overlap between ${a.id} and ${b.id}: [${ox.toFixed(4)}, ${oy.toFixed(4)}, ${oz.toFixed(4)}]`);
      }
    }
  }

  // 5. Camera matrix builder must stay 100% finite (never produce black-screen NaN matrices) even on poisoned inputs
  const safeCam = buildCameraViewProj({
    yaw: Number.NaN,
    pitch: Number.NaN,
    distance: Number.NaN,
    target: [Number.NaN, Number.POSITIVE_INFINITY, undefined]
  }, Number.NaN);
  assert.equal(safeCam.eye.every((v) => Number.isFinite(v)), true, 'eye must remain finite');
  assert.equal(Array.from(safeCam.vp).every((v) => Number.isFinite(v)), true, 'vp must remain finite');
  assert.equal(Array.from(safeCam.invVp).every((v) => Number.isFinite(v)), true, 'invVp must remain finite');
});

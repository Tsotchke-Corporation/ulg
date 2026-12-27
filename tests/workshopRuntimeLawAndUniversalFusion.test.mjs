import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WORKSHOP_MAT_ROW_FLOATS,
  WORKSHOP_MAT_ROW_BYTES,
  buildWorkshopMaterialGpuBank,
  deriveMaterialFusionFuelFractions,
  resolveWorkshopMaterial
} from '../src/runtime/unified/workshopMaterialPhysics.js';
import {
  UNIFIED_SOLID_VOXEL_FLOATS,
  UNIFIED_SOLID_VOXEL_BYTES
} from '../src/runtime/unified/unifiedAbi.js';
import {
  compileWorkshopAssembly,
  extractIcfEmittersAndEmFromParts,
  inspectWorkshopEntityLawGraph,
  inspectWorkshopFullLawGraph,
  stripAllCosmeticLabels
} from '../src/runtime/unified/workshopAssemblyCompiler.js';
import {
  UNIFIED_ESHKOL_SLOTS,
  buildUnifiedEshkolClosureBank,
  exactBoschHaleHe3He3M3S,
  exactBoschHaleTtM3S,
  exactNevinsSwainPB11M3S
} from '../src/runtime/unified/unifiedEshkolClosures.js';

test('Gate-1 universal fusion fuel & tritium-breeder chemistry + 48/32 ABI', () => {
  assert.equal(WORKSHOP_MAT_ROW_FLOATS, 48);
  assert.equal(WORKSHOP_MAT_ROW_BYTES, 192);
  assert.equal(UNIFIED_SOLID_VOXEL_FLOATS, 32);
  assert.equal(UNIFIED_SOLID_VOXEL_BYTES, 128);

  const fuels = ['H@H-2', 'H@H-3', 'He@He-3', 'Li6D', 'LiD', 'Li6T', 'LiT', 'D2O', 'T2O', 'CD2', 'C2D4', 'DT', 'BH3', 'B2H6', 'NaBH4'];
  const breedersOnly = ['Li@Li-6', 'Li', 'LiH', 'FLiBe', 'LiF'];
  const nonFuels = ['H@H-1', 'He@He-4', 'Li@Li-7', 'B@B-10', 'B@B-11', 'Fe', 'Cu', 'H2O', 'U@U-238', 'LiD@Li-7'];

  for (const k of fuels) {
    const m = resolveWorkshopMaterial(k);
    const f = deriveMaterialFusionFuelFractions(m);
    assert.equal(f.isFusionFuel, true, `${k} must be classified as fusion fuel: ${JSON.stringify(f)}`);
  }
  for (const k of breedersOnly) {
    const m = resolveWorkshopMaterial(k);
    const f = deriveMaterialFusionFuelFractions(m);
    assert.equal(f.isTritiumBreeder, true, `${k} must be a 6Li tritium breeder: ${JSON.stringify(f)}`);
    assert.equal(f.isFusionFuel, false, `${k} alone must NOT be classified as fusion fuel`);
  }
  for (const k of nonFuels) {
    const m = resolveWorkshopMaterial(k);
    const f = deriveMaterialFusionFuelFractions(m);
    if (k === 'LiD@Li-7') {
      assert.equal(f.isTritiumBreeder, false, 'LiD@Li-7 must have zero 6Li breeder fraction');
      assert.equal(f.fLi6, 0);
      assert.equal(f.isFusionFuel, true, 'LiD@Li-7 still carries D fuel');
    } else {
      assert.equal(f.isFusionFuel, false, `${k} must NOT be classified as fusion fuel: ${JSON.stringify(f)}`);
    }
  }

  const bank = buildWorkshopMaterialGpuBank(['Li6D', 'LiD@Li-7', 'Li@Li-6', 'BH3', 'H@H-1', 'B@B-11', 'Fe']);
  const rowOf = (k) => {
    const o = bank.keyToIndex.get(k) * WORKSHOP_MAT_ROW_FLOATS;
    return {
      xD: bank.packed[o + 40], xT: bank.packed[o + 41], xHe3: bank.packed[o + 42], ne: bank.packed[o + 43],
      xLi6: bank.packed[o + 44], xB11: bank.packed[o + 45], xH1: bank.packed[o + 46], sigLi6: bank.packed[o + 47]
    };
  };
  assert.ok(rowOf('Li6D').xLi6 > 0.2 && rowOf('Li6D').sigLi6 > 1000, '6LiD must pack 6Li fraction & thermal capture XS');
  assert.equal(rowOf('LiD@Li-7').xLi6, 0, '7LiD must have zero 6Li fraction');
  assert.equal(rowOf('LiD@Li-7').sigLi6, 0, '7LiD must have zero 6Li capture XS');
  assert.ok(rowOf('Li@Li-6').sigLi6 > 1000 && rowOf('Li@Li-6').ne > 0);
  assert.ok(rowOf('BH3').xB11 > 0.05 && rowOf('BH3').xH1 > 0.2 && rowOf('BH3').ne > 0);
  assert.ok(rowOf('H@H-1').xH1 > 0.99 && rowOf('H@H-1').ne === 0, 'H@H-1 keeps neCondE20===0 for backward compat while exposing xH1');
  assert.ok(rowOf('B@B-11').xB11 > 0.15 && rowOf('B@B-11').ne === 0);
  assert.equal(rowOf('Fe').sigLi6, 0);
});

test('Eshkol T-T, He3-He3, and p-11B slots match published scales and fail closed outside box', () => {
  const bank = buildUnifiedEshkolClosureBank();
  assert.equal(bank.laws.length, 11);
  assert.equal(bank.packed.functionCount, 11);
  assert.ok(exactBoschHaleTtM3S(10) > 5e-25 && exactBoschHaleTtM3S(50) > 2e-23 && exactBoschHaleTtM3S(100) > 5e-23);
  assert.ok(exactBoschHaleHe3He3M3S(10) < 1e-28 && exactBoschHaleHe3He3M3S(100) > 1e-24 && exactBoschHaleHe3He3M3S(200) > 1e-23);
  assert.ok(exactNevinsSwainPB11M3S(10) < 1e-27 && exactNevinsSwainPB11M3S(150) > 5e-23 && exactNevinsSwainPB11M3S(250) > 1e-22);
  assert.equal(bank.laws[UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_TT].evaluateHost([Math.log(0.1)]).ok, false);
  assert.equal(bank.laws[UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_HE3HE3].evaluateHost([Math.log(2.0)]).ok, false);
  assert.equal(bank.laws[UNIFIED_ESHKOL_SLOTS.NEVINS_SWAIN_PB11].evaluateHost([Math.log(500.0)]).ok, false);
});

test('Zero compile-time lock-outs: allLawsArmed, icfCandidateParts, live emitter helper, and live law-graph wake', () => {
  const coldHohlraum = {
    id: 'cold-hohlraum-wake',
    name: 'Cold Hohlraum',
    environment: 'space_vacuum',
    workingScaleM: 0.004,
    parts: [
      { id: 'd2', name: 'D2 Capsule', shape: 'Sphere', material: 'H', isotope: 'H-2', pos: [0, 0, 0], scale: [0.0012, 0.0012, 0.0012], tempK: 20, isStatic: false },
      { id: 'wall', name: 'Au Hohlraum', shape: 'Tube', material: 'Au', pos: [0, 0, 0], scale: [0.0032, 0.004, 0.0032], innerRadiusRatio: 0.72, tempK: 300, isStatic: true }
    ]
  };
  const compiled = compileWorkshopAssembly(coldHohlraum);
  assert.equal(compiled.activePhysics.allLawsArmed, true);
  assert.equal(compiled.activePhysics.em, false);
  assert.equal(compiled.activePhysics.icfRadiationHydro, false);
  assert.equal(compiled.icfCandidateParts.length, 1);

  const stripped = compileWorkshopAssembly(stripAllCosmeticLabels(coldHohlraum));
  assert.equal(stripped.icfCandidateParts.length, 1);
  assert.equal(stripped.activePhysics.allLawsArmed, true);

  // Live emitter extraction updates dynamically with live body tempK
  const liveBodies = new Map([[1, { pos: [0, 0, 0], tempK: 3.5e6, intactFrac: 1.0 }]]);
  const liveE = extractIcfEmittersAndEmFromParts(coldHohlraum.parts, compiled.materialBank, [0, 0, 0], {
    excludeOrigIndices: new Set([0]),
    liveBodiesByOrigIdx: liveBodies
  });
  assert.equal(liveE.emittersSi.length, 4);
  assert.ok(liveE.maxEmitterTempK >= 3.5e6);

  // Law graph surfaces ARMED when cold and WAKE when activePhysicsLive wakes
  const gCold = inspectWorkshopEntityLawGraph(compiled, -1, null);
  assert.equal(gCold.nodes.find((n) => n.id === 'neutronics-2g').armed, true);
  assert.equal(gCold.nodes.find((n) => n.id === 'fvm-fsi').armed, true);
  assert.equal(gCold.nodes.find((n) => n.id === 'bosch-hale').armed, true);
  assert.equal(gCold.nodes.find((n) => n.id === 'em-mhd').armed, true);

  const wakeTel = {
    emActiveLive: true,
    emWakeReason: 'thermal-plasma-ionization',
    fusionPowerW: 5.0e6,
    activePhysicsLive: {
      ...compiled.activePhysics,
      em: true,
      neutronics: true,
      fluid: true,
      plasma: true,
      icfRadiationHydro: true
    }
  };
  const gWake = inspectWorkshopEntityLawGraph(compiled, -1, wakeTel);
  assert.equal(gWake.nodes.find((n) => n.id === 'em-mhd').dynamicWake, true);
  assert.equal(gWake.nodes.find((n) => n.id === 'neutronics-2g').dynamicWake, true);
  assert.equal(gWake.nodes.find((n) => n.id === 'fvm-fsi').dynamicWake, true);
  assert.equal(gWake.nodes.find((n) => n.id === 'bosch-hale').dynamicWake, true);

  const fullWake = inspectWorkshopFullLawGraph(compiled, -1, wakeTel);
  assert.equal(fullWake.nodes.find((n) => n.id === 'rad-hydro-icf').dynamicWake, true);
  assert.equal(fullWake.nodes.find((n) => n.id === 'rad-hydro-icf').status, 'active');
});

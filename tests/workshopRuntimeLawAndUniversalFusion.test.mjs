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

test('Fusion multi-channel energy release ABI, FVM/neutronics/MPM coupling & zero-hack WGSL checks', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const root = path.resolve(import.meta.dirname, '..');
  const mpSrc = fs.readFileSync(path.join(root, 'src/runtime/unified/workshopMultiphysicsGpu.js'), 'utf8');
  const fvmSrc = fs.readFileSync(path.join(root, 'src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js'), 'utf8');
  const nucSrc = fs.readFileSync(path.join(root, 'src/runtime/unified/operators/multigroupNeutronicsGpu.js'), 'utf8');
  const emSrc = fs.readFileSync(path.join(root, 'src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js'), 'utf8');
  const mpmSrc = fs.readFileSync(path.join(root, 'src/runtime/unified/operators/unifiedMlsMpmContinuumGpu.js'), 'utf8');

  assert.match(mpSrc, /const TELEMETRY_BYTES = 224;/, 'TELEMETRY_BYTES must be 224 B (14 x vec4)');
  assert.match(mpSrc, /fus_flash:\s*vec4<f32>/, 'WorkshopSimUniforms must declare fus_flash');
  assert.match(mpSrc, /allocBuf\('uniform-c0',\s*240/, 'uniformColor0Buf must be 240 B');
  assert.match(mpSrc, /allocBuf\('uniform-c1',\s*240/, 'uniformColor1Buf must be 240 B');
  assert.match(mpSrc, /sh_em_minx[\s\S]*sh_em_maxx/, 'reduce_workshop_metrics must reduce live EM AABB');
  assert.match(mpSrc, /totalSceneFusionEnergyCapJ/, 'Must enforce First-Law totalSceneFusionEnergyCapJ ceiling on GPU fusion energy');
  assert.match(mpSrc, /fusionMassAdded:\s*false/, 'radFireballState must track fusionMassAdded without fabricating JS yields');
  assert.equal(/countedFusionBodies/.test(mpSrc), false, 'Legacy JS countedFusionBodies yield fabrication must stay removed');
  assert.match(mpSrc, /totalFusionEnergyJ = Math\.max\(totalFusionEnergyJ, lastIcfTelemetry\?\.totalFusionEnergyJ \|\| 0\)/, 'Must sync ICF totalFusionEnergyJ');

  const fvmBlockStart = fvmSrc.indexOf('const VOXEL_FVM_EM_MHD_COUPLE_WGSL');
  const fvmBlockEnd = fvmSrc.indexOf('\n`;', fvmBlockStart);
  const fvmWgsl = fvmSrc.slice(fvmBlockStart, fvmBlockEnd);
  assert.ok(fvmWgsl.includes('p_fus_fvm'), 'couple_voxel_fvm_em_mhd must couple direct fusion power density');
  assert.ok(fvmWgsl.includes('bosch_hale_dhe3_m3s') && fvmWgsl.includes('nevins_swain_pb11_m3s'), 'Must couple aneutronic fusion plasmas');
  assert.equal((fvmWgsl.match(/var<storage/g) || []).length, 3, 'couple_voxel_fvm_em_mhd must remain strictly 3 storage buffers');

  assert.ok(nucSrc.includes('phi1_cap = select(5.0e21, 5.0e30, has_fus_n)'), 'Fast fusion neutron flux ceiling must lift past 5e21');
  assert.ok(nucSrc.includes('1.4e-12'), 'Fast-neutron elastic slowing-down deposit must be lifted to 1.4e-12 J');
  assert.ok(emSrc.includes('p_wall_src = 0.80 * p_neut_avg + 0.50 * p_chg_avg'), 'Solid wall heating must carry 80% neutron + 50% charged power');
  assert.ok(mpmSrc.includes('select(24.0, 120.0, b.thermo.x > 5.0e4)'), 'Superheated plasma expansion speed cap must lift strictly above 50,000 K');
});

test('Regression: cross-part p-11B, full law-graph armed/dynamicWake, bosch-hale persistence, and near/far isFieldSource', () => {
  const pb11Asm = {
    id: 'cross-pb11', name: 'Cross p-11B', environment: 'space_vacuum',
    parts: [
      { id: 'b11', name: 'B11', shape: 'Box', material: 'B', isotope: 'B-11', pos: [-0.08, 0.35, 0], scale: [0.09, 0.09, 0.09], tempK: 1.8e8, isStatic: true },
      { id: 'h1', name: 'H1', shape: 'Box', material: 'H', isotope: 'H-1', pos: [0.08, 0.35, 0], scale: [0.09, 0.09, 0.09], tempK: 1.8e8, isStatic: true }
    ]
  };
  const b10Asm = {
    ...pb11Asm,
    id: 'cross-b10',
    parts: [{ ...pb11Asm.parts[0], isotope: 'B-10' }, pb11Asm.parts[1]]
  };
  const cPb = compileWorkshopAssembly(pb11Asm);
  const cB10 = compileWorkshopAssembly(b10Asm);
  assert.equal(cPb.activePhysics.hasCrossPartPB11, true);
  assert.equal(cPb.activePhysics.hasAnyFusionFuelPart, true);
  assert.equal(cB10.activePhysics.hasCrossPartPB11, false);
  assert.equal(cB10.activePhysics.hasAnyFusionFuelPart, false);

  // Full law graph fromBase must preserve armed on cold scenes & dynamicWake when woken
  const coldAsm = {
    id: 'cold-full-armed', name: 'Cold', environment: 'earth_lab',
    parts: [{ id: 'f', name: 'D', shape: 'Sphere', material: 'DT', pos: [0, 0.35, 0], scale: [0.12, 0.12, 0.12], tempK: 300, isStatic: true }]
  };
  const cCold = compileWorkshopAssembly(coldAsm);
  const gFullCold = inspectWorkshopFullLawGraph(cCold, -1, null);
  for (const id of ['em-mhd', 'neutronics-2g', 'fvm-fsi', 'bosch-hale']) {
    assert.equal(gFullCold.nodes.find((n) => n.id === id)?.armed, true, `${id} must stay armed in full graph when cold`);
  }
  const gFullWake = inspectWorkshopFullLawGraph(cCold, -1, {
    emActiveLive: true,
    emWakeReason: 'thermal-plasma-ionization',
    peakFusionPowerSeenW: 2.5e6,
    totalFusionEnergyJ: 5.0e4,
    activePhysicsLive: { ...cCold.activePhysics, em: true, neutronics: true, fluid: true, plasma: true }
  });
  for (const id of ['em-mhd', 'neutronics-2g', 'fvm-fsi', 'bosch-hale']) {
    assert.equal(gFullWake.nodes.find((n) => n.id === id)?.dynamicWake, true, `${id} must preserve dynamicWake in full graph`);
    assert.equal(gFullWake.nodes.find((n) => n.id === id)?.status, 'active', `${id} must stay active on peak/total fusion energy`);
  }

  // bosch-hale stays ACTIVE on peakFusionPowerSeenW, totalFusionEnergyJ, or live ICF fusionPowerW even if instantaneous fusionPowerW === 0
  assert.equal(inspectWorkshopEntityLawGraph(cCold, -1, { fusionPowerW: 0, peakFusionPowerSeenW: 1e5 }).nodes.find((n) => n.id === 'bosch-hale').status, 'active');
  assert.equal(inspectWorkshopEntityLawGraph(cCold, -1, { fusionPowerW: 0, totalFusionEnergyJ: 1e3 }).nodes.find((n) => n.id === 'bosch-hale').status, 'active');
  assert.equal(inspectWorkshopEntityLawGraph(cCold, -1, { fusionPowerW: 0, icfHydro: { fusionPowerW: 1e6 } }).nodes.find((n) => n.id === 'bosch-hale').status, 'active');

  // isFieldSource keeps near 6LiD (<= 4 m) inside L0 while ignoring 500 m standoff
  const nearAndFar = {
    id: 'near-far-6lid', name: 'NearFar', environment: 'earth_lab',
    parts: [
      { id: 'u', name: 'U', shape: 'Sphere', material: 'U', isotope: 'U-235', pos: [0, 0.35, 0], scale: [0.12, 0.12, 0.12], tempK: 300, isStatic: true },
      { id: 'near', name: 'Li6D Near', shape: 'Box', material: 'Li6D', pos: [1.5, 0.35, 0], scale: [0.12, 0.12, 0.12], tempK: 300, isStatic: true },
      { id: 'far', name: 'Li6D Far', shape: 'Box', material: 'Li6D', pos: [500.0, 0.35, 0], scale: [0.12, 0.12, 0.12], tempK: 300, isStatic: true }
    ]
  };
  const cNf = compileWorkshopAssembly(nearAndFar);
  assert.ok(cNf.domainMaxM[0] >= 1.5 && cNf.domainMaxM[0] < 50.0, `Expected L0 domainMaxM[0] in [1.5, 50) (near 6LiD included, 500 m excluded), got ${cNf.domainMaxM[0]}`);
});

test('Regression: non-fuel Part #0 never shows Armed during active fusion, plasma-mhd persists, and 15.3 km isFieldSource uses SI coords', () => {
  const nonFuelPart0Asm = {
    id: 'non-fuel-part0', name: 'NonFuel Part0', environment: 'space_vacuum',
    parts: [
      { id: 'base', name: '316LN Base', shape: 'Box', material: '316LN', pos: [0, 0.1, 0], scale: [0.3, 0.1, 0.3], tempK: 300, isStatic: true },
      { id: 'fuel', name: 'DT', shape: 'Sphere', material: 'DT', pos: [0, 0.5, 0], scale: [0.12, 0.12, 0.12], tempK: 300, isStatic: true }
    ]
  };
  const cNf0 = compileWorkshopAssembly(nonFuelPart0Asm);
  const pulseTel = {
    fusionPowerW: 0,
    peakFusionPowerSeenW: 1.0e9,
    totalFusionEnergyJ: 1.0e7,
    activePhysicsLive: { ...cNf0.activePhysics, em: true, fluid: true, neutronics: true, plasma: true }
  };
  const gP0 = inspectWorkshopEntityLawGraph(cNf0, 0, pulseTel);
  const bhP0 = gP0.nodes.find((n) => n.id === 'bosch-hale');
  assert.equal(bhP0.status, 'scene', 'bosch-hale on non-fuel Part #0 must show scene when fusion is burning');
  assert.equal(bhP0.armed, false, 'bosch-hale on non-fuel Part #0 must have armed === false');
  assert.ok(!String(bhP0.summary).includes('Armed'), `summary must not say Armed during active burn: ${bhP0.summary}`);
  assert.ok(!String(bhP0.reason).includes('Armed'), `reason must not say Armed during active burn: ${bhP0.reason}`);
  assert.ok(!String(gP0.nodes.find((n) => n.id === 'em-mhd').summary).includes('Armed'));
  assert.ok(!String(gP0.nodes.find((n) => n.id === 'fvm-fsi').summary).includes('Armed'));

  const gFullPulse = inspectWorkshopFullLawGraph(cNf0, -1, pulseTel);
  const pmNode = gFullPulse.nodes.find((n) => n.id === 'plasma-mhd');
  assert.equal(pmNode.status, 'active', 'plasma-mhd must stay active on peak/total fusion energy even when instant fusionPowerW === 0');
  assert.equal(pmNode.armed, false, 'plasma-mhd must not revert to Armed after pulse');

  // 15.3 km scale=1.53e+4 (chartScaleM = 16384 m): 2 km U-235 + nearby 2 km Li6D stays inside L0!
  const kmAsm = {
    id: 'km-tu', name: '15.3 km TU', environment: 'space_vacuum', workingScaleM: 1.53e4,
    parts: [
      { id: 'prim', name: 'U-235', shape: 'Sphere', material: 'U', isotope: 'U-235', pos: [0, 3000, 0], scale: [2142, 2142, 2142], tempK: 300, isStatic: true },
      { id: 'sec', name: 'Li6D', shape: 'Sphere', material: 'Li6D', pos: [5500, 3000, 0], scale: [2142, 2142, 2142], tempK: 300, isStatic: true }
    ]
  };
  const cKm = compileWorkshopAssembly(kmAsm);
  assert.ok(cKm.domainMaxSiM[0] >= 5500, `Expected 15.3 km L0 domainMaxSiM[0] >= 5500, got ${cKm.domainMaxSiM[0]}`);
});

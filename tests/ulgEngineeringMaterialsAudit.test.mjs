import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import {
  ULG_ENGINEERING_MATERIAL_SCHEMA,
  ULG_ENGINEERING_RECIPES,
  computeUlgComponentMassAndInertia,
  resolveUlgEngineeringMaterial,
  resolveUlgSteamThermodynamicConstants
} from '../src/runtime/material/ulgEngineeringMaterialResolver.js';
import { resolveMachineMaterialBank } from '../src/runtime/nuclear/infrastructureMachineMaterialsGpu.js';
import { resolveLocomotiveMaterialBank } from '../src/runtime/steam/locomotive242A1Gpu.js';
import {
  ULG_DERIVED_CROSSHEAD_MASS_KG,
  ULG_DERIVED_DRIVERS_INERTIA_KG_M2,
  ULG_DERIVED_DRY_RAIL_MU
} from '../src/runtime/steam/locomotiveMechanicsXpbd.js';
import { resolveRbmkMaterials } from '../src/runtime/nuclear/rbmkFissionDynamicsGpu.js';
import {
  FLIBE_BOIL_TEMP_K,
  FLIBE_MELT_TEMP_K,
  resolveThoriumMsrMaterials
} from '../src/runtime/nuclear/thoriumMsrGpu.js';
import {
  FLIBE_DERIVED_EOS,
  ULG_UNIFIED_MATERIAL_BANK_SCHEMA,
  buildUnifiedMaterialClosureBank,
  getUnifiedMaterialRow
} from '../src/runtime/unified/materialClosureBank.js';
import { LOCOMOTIVE_PBR_MATERIAL_IDS } from '../src/demos/ulgLocomotiveRenderer.js';
import { NUCLEAR_BASE_PBR_MATERIAL_IDS } from '../src/demos/ulgNuclearInfrastructureRenderer.js';

test('ULG Engineering & Unified Material Closure Bank: honest provenance, strict SI & Gate 1-2 optical PBR', () => {
  const ids = Object.keys(ULG_ENGINEERING_RECIPES);
  assert.ok(ids.length >= 30, `Expected full engineering material catalog, got ${ids.length}`);

  for (const id of ids) {
    const m = resolveUlgEngineeringMaterial(id);
    assert.equal(m.schema, ULG_ENGINEERING_MATERIAL_SCHEMA);
    assert.ok(Number.isFinite(m.rhoSolid) && m.rhoSolid >= 450 && m.rhoSolid <= 22000, `${id} rhoSolid valid: ${m.rhoSolid}`);
    assert.ok(Number.isFinite(m.cpJKgK) && m.cpJKgK >= 120 && m.cpJKgK <= 4600, `${id} cpJKgK valid: ${m.cpJKgK}`);
    assert.ok(Number.isFinite(m.thermalCondWMK) && m.thermalCondWMK > 0.1, `${id} thermalCondWMK valid: ${m.thermalCondWMK}`);
    assert.ok(Number.isFinite(m.meltTempK) && m.meltTempK >= 270, `${id} meltTempK valid: ${m.meltTempK}`);
    assert.ok(Number.isFinite(m.boilTempK) && m.boilTempK > m.meltTempK, `${id} boilTempK > meltTempK`);
    assert.ok(Number.isFinite(m.youngsModulusPa) && m.youngsModulusPa > 1e8, `${id} youngsModulusPa valid`);
    assert.ok(Number.isFinite(m.yieldMPa) && m.yieldMPa >= 1.0 && m.yieldMPa <= 860, `${id} yieldMPa valid: ${m.yieldMPa}`);
    assert.equal(m.albedoLinear.length, 3);
    assert.equal(m.f0Rgb.length, 3);
  }

  // Unified Strict-SI Material Closure Bank consumed directly by all 6 rebuilt facilities & unifiedWorldRenderer
  const bank = buildUnifiedMaterialClosureBank();
  assert.equal(bank.schema, ULG_UNIFIED_MATERIAL_BANK_SCHEMA);
  assert.ok(bank.count >= 27, `Expected 16 base + 11 ULG engineering finishes, got ${bank.count}`);
  for (const row of bank.rows) {
    assert.equal(row.scientificValidation, false, `${row.id} must honestly report scientificValidation: false`);
    assert.ok(typeof row.provenance === 'string' && row.provenance.length > 5, `${row.id} must declare provenance`);
    assert.ok(row.rho0 >= 900 && row.rho0 <= 20000, `${row.id} strict-SI density: ${row.rho0}`);
    assert.ok(row.albedoLinear.every((v) => Number.isFinite(v) && v >= 0 && v <= 1));
    assert.ok(row.f0Rgb.every((v) => Number.isFinite(v) && v >= 0 && v <= 1));
  }
  const flibe = getUnifiedMaterialRow('FLiBe');
  assert.equal(flibe.Tm, FLIBE_MELT_TEMP_K);
  assert.equal(flibe.Tb, FLIBE_BOIL_TEMP_K);
  assert.equal(flibe.kTh, FLIBE_DERIVED_EOS.kThWMK);
  assert.ok(flibe.kTh >= 0.95 && flibe.kTh <= 1.25, `FLiBe derived kTh out of physical ORNL range: ${flibe.kTh}`);
  assert.ok(getUnifiedMaterialRow('Cu').kTh > 350);
  assert.ok(getUnifiedMaterialRow('W').Tm > 3600);
  assert.ok(getUnifiedMaterialRow('Nb3Sn').TcSc > 17 && getUnifiedMaterialRow('REBCO').TcSc > 85);
});

test('All 6 rebuilt infrastructure engines consume canonical Unified Material Bank & ULG-derived mechanics', () => {
  const machBank = resolveMachineMaterialBank();
  assert.ok(new Set(machBank.map((r) => Math.round(r.cpJKgK))).size >= 7);

  const locoBank = resolveLocomotiveMaterialBank();
  const rbmkBank = resolveRbmkMaterials();
  const msrBank = resolveThoriumMsrMaterials();
  assert.equal(locoBank.schema, ULG_UNIFIED_MATERIAL_BANK_SCHEMA);
  assert.equal(rbmkBank.schema, ULG_UNIFIED_MATERIAL_BANK_SCHEMA);
  assert.equal(msrBank.schema, ULG_UNIFIED_MATERIAL_BANK_SCHEMA);

  const steam = resolveUlgSteamThermodynamicConstants();
  assert.ok(Math.abs(steam.rSteamJKgK - 461.52) < 0.2);
  assert.ok(ULG_DERIVED_CROSSHEAD_MASS_KG > 180 && ULG_DERIVED_CROSSHEAD_MASS_KG < 380);
  assert.ok(ULG_DERIVED_DRIVERS_INERTIA_KG_M2 > 3500 && ULG_DERIVED_DRIVERS_INERTIA_KG_M2 < 6500);
  assert.ok(ULG_DERIVED_DRY_RAIL_MU > 0.22 && ULG_DERIVED_DRY_RAIL_MU < 0.34);

  const elena = computeUlgComponentMassAndInertia({ shape: 'cylinder', materialId: 'SerpentiniteSteel', radiusM: 7.45, lengthM: 3.0, fillFactor: 0.78 });
  assert.ok(elena.massKg > 1.7e6 && elena.massKg < 2.3e6);

  assert.ok(LOCOMOTIVE_PBR_MATERIAL_IDS.every((id) => Number.isInteger(locoBank.ids[id])));
  assert.ok(NUCLEAR_BASE_PBR_MATERIAL_IDS.every((id) => Number.isInteger(locoBank.ids[id])));
});

test('Strict Static Anti-Hardcode & Single-ABI Audit across Unified Renderer & Rebuilt Facility Engines', () => {
  const readRel = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');

  const renSrc = readRel('../src/runtime/unified/unifiedWorldRenderer.js');
  assert.ok(renSrc.includes('UNIFIED_SOLID_ABI_WGSL'), 'unifiedWorldRenderer must import canonical 64B UnifiedSolidNode ABI directly');
  assert.ok(renSrc.includes('ULG_MATERIAL_PBR_WGSL'), 'unifiedWorldRenderer must dogfood canonical ULG_MATERIAL_PBR_WGSL');
  assert.ok(renSrc.includes('materials[in.mat_id]'), 'unifiedWorldRenderer must consume live GPU UnifiedMatRow PBR buffer');
  assert.ok(!renSrc.includes('+ 300.0'), 'unifiedWorldRenderer must contain ZERO artificial +300 K Planck boosts');
  assert.ok(!renSrc.includes('@workgroup_size(1)'), 'unifiedWorldRenderer must have ZERO serial wg(1) kernels');

  for (const rel of [
    '../src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js',
    '../src/runtime/unified/operators/unifiedStructuralFsiGpu.js',
    '../src/runtime/unified/operators/multigroupNeutronicsGpu.js',
    '../src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js',
    '../src/runtime/unified/operators/relativisticAcceleratorOpticsGpu.js'
  ]) {
    const src = readRel(rel);
    assert.ok(!src.includes('@workgroup_size(1)'), `${rel} must have ZERO @workgroup_size(1) kernels`);
    assert.ok(src.includes('CANONICAL_SS_EPOCH'), `${rel} must declare canonical Schroeder CANONICAL_SS_EPOCH spatialAuthority`);
  }

  // Confirm ALL 10 deleted legacy Frankenstein files + orphaned convexSolidPrimitives remain deleted
  for (const gone of [
    '../src/runtime/solid/convexSolidFeaGpu.js',
    '../src/runtime/solid/convexSolidFeaRenderWgsl.js',
    '../src/runtime/solid/convexSolidPrimitives.js',
    '../src/runtime/solid/machineVolumetricContinuumGpu.js',
    '../src/runtime/solid/machineSolidAssemblyCompiler.js',
    '../src/runtime/solid/machineSolidRenderWgsl.js',
    '../src/runtime/solid/machineTwoWayCouplingGpu.js',
    '../src/runtime/nuclear/rbmkSpatialCoreGpu.js',
    '../src/runtime/plasma/selfConsistentEmPicGpu.js',
    '../src/demos/ulgTokamakRenderer.js',
    '../src/demos/ulgNuclearInfrastructureCanvas2d.js'
  ]) {
    assert.equal(fs.existsSync(new URL(gone, import.meta.url)), false, `Superseded Frankenstein file ${gone} must stay deleted`);
  }
});

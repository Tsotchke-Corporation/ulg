import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import {
  ULG_ENGINEERING_MATERIAL_SCHEMA,
  ULG_ENGINEERING_RECIPES,
  computeUlgComponentMassAndInertia,
  packUlgMaterialPbrPaletteFloat32,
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
  buildThoriumMsrWcsphSpec,
  resolveThoriumMsrMaterials
} from '../src/runtime/nuclear/thoriumMsrGpu.js';
import { LOCOMOTIVE_PBR_MATERIAL_IDS } from '../src/demos/ulgLocomotiveRenderer.js';
import { NUCLEAR_BASE_PBR_MATERIAL_IDS } from '../src/demos/ulgNuclearInfrastructureRenderer.js';

test('ULG Engineering Material Resolver: every alloy, fuel, salt, ceramic & enamel derives physically from Gate 1-2 banks', () => {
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
    assert.ok(m.albedoLinear.every((v) => Number.isFinite(v) && v >= 0 && v <= 1), `${id} albedoLinear valid`);
    assert.ok(m.f0Rgb.every((v) => Number.isFinite(v) && v >= 0 && v <= 1), `${id} f0Rgb valid`);
    assert.ok(m.constituents.length >= 1, `${id} tracks Gate 1-2 constituents`);
  }

  // Verify reconciled Gate 1 DFT refractory/actinide densities & melting points (retiring legacy ~500-1000 kg/m^3 bugs!)
  const nb = resolveUlgEngineeringMaterial('Nb');
  const zr = resolveUlgEngineeringMaterial('Zr');
  const u = resolveUlgEngineeringMaterial('U');
  const th = resolveUlgEngineeringMaterial('Th');
  assert.ok(nb.rhoSolid > 8000 && nb.meltTempK > 2000, `Gate 1 Nb refractory: rho=${nb.rhoSolid}, Tm=${nb.meltTempK}`);
  assert.ok(zr.rhoSolid > 6000 && zr.meltTempK > 1500, `Gate 1 Zr refractory: rho=${zr.rhoSolid}, Tm=${zr.meltTempK}`);
  assert.ok(u.rhoSolid > 15000 && u.meltTempK > 1300, `Gate 1 U actinide: rho=${u.rhoSolid}, Tm=${u.meltTempK}`);
  assert.ok(th.rhoSolid > 15000 && th.meltTempK > 1600, `Gate 1 Th actinide: rho=${th.rhoSolid}, Tm=${th.meltTempK}`);

  // Verify derived nuclear fuels, neutron absorbers, molten eutectic FLiBe, superconductors & Hume-Rothery brass!
  const uo2 = resolveUlgEngineeringMaterial('UO2');
  assert.ok(uo2.rhoSolid > 9500 && uo2.rhoSolid < 12000 && uo2.meltTempK > 2850, `UO2 fluorite: rho=${uo2.rhoSolid}, Tm=${uo2.meltTempK}`);
  const b4c = resolveUlgEngineeringMaterial('B4C');
  assert.ok(b4c.rhoSolid > 2200 && b4c.rhoSolid < 2800 && b4c.meltTempK > 2500, `B4C absorber: rho=${b4c.rhoSolid}, Tm=${b4c.meltTempK}`);
  const flibe = resolveUlgEngineeringMaterial('FLiBe');
  assert.ok(flibe.rhoSolid > 1800 && flibe.rhoSolid < 2300 && flibe.meltTempK > 700 && flibe.meltTempK < 765, `FLiBe eutectic: rho=${flibe.rhoSolid}, Tm=${flibe.meltTempK}`);
  assert.ok(flibe.cpJKgK > 1900 && flibe.cpJKgK < 2600, `FLiBe cp ~2248 J/kgK: ${flibe.cpJKgK}`);

  const nb3sn = resolveUlgEngineeringMaterial('Nb3Sn');
  const nbti = resolveUlgEngineeringMaterial('NbTi');
  const rebco = resolveUlgEngineeringMaterial('REBCO');
  assert.ok(nb3sn.tc0K > 15 && nb3sn.tc0K < 22 && nb3sn.bc2T > 20, `Nb3Sn BCS/WHH: Tc=${nb3sn.tc0K}, Bc2=${nb3sn.bc2T}`);
  assert.ok(nbti.tc0K > 8.5 && nbti.tc0K < 12 && nbti.bc2T > 13, `NbTi BCS/WHH: Tc=${nbti.tc0K}, Bc2=${nbti.bc2T}`);
  assert.ok(rebco.tc0K > 78 && rebco.tc0K < 98 && rebco.bc2T > 34, `REBCO cuprate HTS: Tc=${rebco.tc0K}, Bc2=${rebco.bc2T}`);

  // Verify CIE-1931 crystal-field & Hume-Rothery optical physics produce distinct authentic colors!
  const brass = resolveUlgEngineeringMaterial('Cu70Zn30');
  assert.ok(brass.f0Rgb[0] > brass.f0Rgb[2] * 1.4 && brass.f0Rgb[1] > brass.f0Rgb[2] * 1.3, 'Hume-Rothery brass must reflect gold/yellow (R,G >> B)');
  const vert = resolveUlgEngineeringMaterial('Cr2O3_enamel');
  assert.ok(vert.albedoLinear[1] > vert.albedoLinear[0] * 1.6 && vert.albedoLinear[1] > vert.albedoLinear[2] * 1.5, 'Cr2O3 octahedral enamel must peak in green');
  const crimson = resolveUlgEngineeringMaterial('Fe2O3_enamel');
  assert.ok(crimson.albedoLinear[0] > crimson.albedoLinear[1] * 2.5, 'Fe2O3 hematite charge-transfer must peak in crimson red');
  const cobalt = resolveUlgEngineeringMaterial('CoAl2O4_enamel');
  assert.ok(cobalt.albedoLinear[2] > cobalt.albedoLinear[0] * 4.0, 'CoAl2O4 tetrahedral spinel must peak in cobalt blue');
});

test('All 6 infrastructure engines consume real ULG-derived properties (ZERO silent typos, ZERO hardcoded yield/FLiBe/W-proxy)', () => {
  // 1. Machine Material Bank: must have real distinct Gate 1-2 Cp, k, sigma, E & yield across all 8 materials!
  const machBank = resolveMachineMaterialBank();
  const distinctCp = new Set(machBank.map((r) => Math.round(r.cpJKgK)));
  const distinctK = new Set(machBank.map((r) => Math.round(r.thermalCondWMK)));
  const distinctE = new Set(machBank.map((r) => Math.round(r.youngsGPa)));
  assert.ok(distinctCp.size >= 7, `Machine bank Cp must NOT collapse to fallback 420, distinct=${distinctCp.size}`);
  assert.ok(distinctK.size >= 6, `Machine bank k must NOT collapse to fallback 65, distinct=${distinctK.size}`);
  assert.ok(distinctE.size >= 6, `Machine bank E must NOT collapse to fallback 160 GPa, distinct=${distinctE.size}`);
  assert.ok(machBank[1].thermalCondWMK > 300, `OFHC Copper k must be >300 W/mK, got ${machBank[1].thermalCondWMK}`);
  assert.ok(machBank[5].rhoSolid > 6500 && machBank[5].meltTempK > 1500, `Zircaloy-2.5%Nb must reflect real Zr-Nb, got rho=${machBank[5].rhoSolid}, Tm=${machBank[5].meltTempK}`);

  // 2. Locomotive Material Bank & XPBD Component Mechanics
  const locoBank = resolveLocomotiveMaterialBank();
  const locoDistinctCp = new Set(locoBank.map((r) => Math.round(r.cpJKgK)));
  assert.ok(locoDistinctCp.size >= 5, `Locomotive bank Cp must NOT collapse to fallback 450, distinct=${locoDistinctCp.size}`);
  assert.ok(locoBank[1].thermalCondWMK > 300, `Copper firebox k must be >300 W/mK, got ${locoBank[1].thermalCondWMK}`);
  assert.ok(locoBank[5].cpJKgK > 1800, `H2O Cp must be >1800 J/kgK, got ${locoBank[5].cpJKgK}`);

  const steam = resolveUlgSteamThermodynamicConstants();
  assert.ok(Math.abs(steam.rSteamJKgK - 461.52) < 0.2, `Steam R_specific derived from H2O molar mass: ${steam.rSteamJKgK}`);
  assert.ok(ULG_DERIVED_CROSSHEAD_MASS_KG > 180 && ULG_DERIVED_CROSSHEAD_MASS_KG < 380, `Derived Fe97Ni3 680mm LP piston+rod+crosshead mass: ${ULG_DERIVED_CROSSHEAD_MASS_KG} kg`);
  assert.ok(ULG_DERIVED_DRIVERS_INERTIA_KG_M2 > 3500 && ULG_DERIVED_DRIVERS_INERTIA_KG_M2 < 6500, `Derived Fe97Ni3 driving wheelsets I: ${ULG_DERIVED_DRIVERS_INERTIA_KG_M2}`);
  assert.ok(ULG_DERIVED_DRY_RAIL_MU > 0.22 && ULG_DERIVED_DRY_RAIL_MU < 0.34, `Derived Fe97Ni3 rail mu: ${ULG_DERIVED_DRY_RAIL_MU}`);

  // 3. Thorium MSR WCSPH packs real ULG FLiBe directly without patching Li!
  const msrSpec = buildThoriumMsrWcsphSpec({ saltCount: 512 });
  assert.equal(msrSpec.materialTable.materials[0].key, 'Li2BeF4', 'MSR material slot 0 must be real ULG FLiBe (Li2BeF4), not patched Li');
  assert.equal(msrSpec.materialTable.data[4], Math.fround(FLIBE_MELT_TEMP_K), 'MSR GPU LUT row 0 Tm must equal ULG-derived FLIBE_MELT_TEMP_K');
  assert.equal(msrSpec.materialTable.data[5], Math.fround(FLIBE_BOIL_TEMP_K), 'MSR GPU LUT row 0 Tb must equal ULG-derived FLIBE_BOIL_TEMP_K');
  assert.equal(msrSpec.rigidBodySpecs[0].materialKey, 'Li2BeF4', 'MSR Freeze Plug body must use Li2BeF4');

  // 4. RBMK materials & Elena shield geometry
  const rbmkMats = resolveRbmkMaterials();
  assert.ok(rbmkMats.uraniumFuel.rhoSolid > 9500 && rbmkMats.boronCarbide.rhoSolid > 2200 && rbmkMats.zircaloy.rhoSolid > 6500);
  const elena = computeUlgComponentMassAndInertia({ shape: 'cylinder', materialId: 'SerpentiniteSteel', radiusM: 7.45, lengthM: 3.0, fillFactor: 0.78 });
  assert.ok(elena.massKg > 1.7e6 && elena.massKg < 2.3e6, `Derived Elena SerpentiniteSteel mass ~2,000 t: ${(elena.massKg / 1e3).toFixed(0)} t`);

  // 5. PBR Palette Packers
  const locoPal = packUlgMaterialPbrPaletteFloat32(LOCOMOTIVE_PBR_MATERIAL_IDS);
  const nucPal = packUlgMaterialPbrPaletteFloat32(NUCLEAR_BASE_PBR_MATERIAL_IDS);
  assert.equal(locoPal.length, 10 * 8);
  assert.equal(nucPal.length, 17 * 8);
  assert.ok(locoPal.every(Number.isFinite) && nucPal.every(Number.isFinite));
});

test('Strict Static Anti-Hardcode Audit across all 6 infrastructure engines & all 3 WebGPU PBR renderers', () => {
  const readRel = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');

  // 1. Zero silent property-name typos (`m?.cpJkgK`, `m?.kTherm`, `m?.youngsModulus`, `m?.electricalConductivity`, `zrMat?.yieldStrength`)
  for (const rel of [
    '../src/runtime/nuclear/infrastructureMachineMaterialsGpu.js',
    '../src/runtime/steam/locomotive242A1Gpu.js',
    '../src/runtime/nuclear/rbmkSpatialCoreGpu.js'
  ]) {
    const src = readRel(rel);
    assert.ok(!src.includes('m?.cpJkgK'), `${rel} must not contain silent typo m?.cpJkgK`);
    assert.ok(!src.includes('m?.kTherm'), `${rel} must not contain silent typo m?.kTherm`);
    assert.ok(!src.includes('m?.youngsModulus'), `${rel} must not contain silent typo m?.youngsModulus`);
    assert.ok(!src.includes('m?.electricalConductivity'), `${rel} must not contain silent typo m?.electricalConductivity`);
    assert.ok(!src.includes('yieldStrength'), `${rel} must not contain silent typo yieldStrength`);
  }

  // 2. Zero hardcoded Copper resistivity 1.68e-8 in WGSL & zero hardcoded FLiBe LUT row patching
  const machSrc = readRel('../src/runtime/nuclear/infrastructureMachineMaterialsGpu.js');
  assert.ok(!machSrc.includes('1.68e-8'), 'infrastructureMachineMaterialsGpu.js must read Cu rho300 from mat_lut[1], not hardcoded 1.68e-8');
  const msrSrc = readRel('../src/runtime/nuclear/thoriumMsrGpu.js');
  assert.ok(!msrSrc.includes('flibeRow[0] ='), 'thoriumMsrGpu.js must not manually patch Li row into FLiBe');

  // 3. Zero hardcoded material `ulg_srgb_to_linear(` tables inside fragment PBR shaders (backdrop sky excluded!)
  for (const [rel, fnName] of [
    ['../src/demos/ulgLocomotiveRenderer.js', '@fragment fn fs_loco'],
    ['../src/demos/ulgNuclearInfrastructureRenderer.js', '@fragment fn fs_vessel'],
    ['../src/demos/ulgTokamakRenderer.js', '@fragment fn fs_vessel']
  ]) {
    const src = readRel(rel);
    const idx = src.indexOf(fnName);
    assert.ok(idx >= 0, `${rel} must contain ${fnName}`);
    const endIdx = src.indexOf('`;', idx);
    const fragBody = src.slice(idx, endIdx);
    assert.ok(fragBody.includes('u.mat_pbr['), `${rel} ${fnName} must read live ULG-derived u.mat_pbr palette`);
    assert.ok(!fragBody.includes('ulg_srgb_to_linear('), `${rel} ${fnName} must contain ZERO hardcoded ulg_srgb_to_linear material colors`);
  }
});

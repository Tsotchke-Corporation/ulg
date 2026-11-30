import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {
  CURATED_DYNAMICS_MATERIALS,
  DYNAMICS_MAT_STRIDE_FLOATS,
  buildDynamicsMaterialAndReactionTables,
  buildDynamicsMaterialGpuTable,
  resolveDynamicsMaterial
} from '../src/runtime/sph/materialDynamicsBank.js';
import {
  HYBRID_BODY_STRIDE_FLOATS,
  HYBRID_RIGID_SPH_LAW_ADAPTER,
  buildHybridDynamicsBuffers,
  buildToychestShapeParticles,
  registerHybridDynamicsClosures,
  registerHybridRigidSphDynamicsModule
} from '../src/runtime/sph/hybridRigidSphDynamicsGpu.js';
import {
  buildPresetBaselineParams,
  parseDynamicsUrlParams,
  serializeDynamicsUrlParams
} from '../src/demos/ulgDynamicsUrlParams.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import { ULG_MATERIAL_PBR_WGSL } from '../src/visualization/ulgMaterialPbrWgsl.js';
import {
  ULG_FACETED_SHARD_SCHEMA,
  createFacetedShardGeometry
} from '../src/visualization/ulgFacetedShardGeometry.js';

test('Material Dynamics Bank dogfoods Gate 1-2 densities, melting ladder, Pugh ductility & complex PBR optics across all 118 elements', () => {
  const h2o = resolveDynamicsMaterial('H2O');
  const sio2 = resolveDynamicsMaterial('SiO2');
  const nacl = resolveDynamicsMaterial('NaCl');
  const na = resolveDynamicsMaterial('Na');
  const sn = resolveDynamicsMaterial('Sn');
  const pb = resolveDynamicsMaterial('Pb');
  const al = resolveDynamicsMaterial('Al');
  const cu = resolveDynamicsMaterial('Cu');
  const au = resolveDynamicsMaterial('Au');
  const fe = resolveDynamicsMaterial('Fe');
  const w = resolveDynamicsMaterial('W');

  // Real physical density hierarchy (Ice floats in Water; Gold & Tungsten ~20x denser than Ice!)
  assert.ok(h2o.rhoSolid < h2o.rhoLiquid, `Ice (${h2o.rhoSolid}) must be less dense than liquid water (${h2o.rhoLiquid})`);
  assert.ok(h2o.rhoSolid < al.rhoSolid && al.rhoSolid < fe.rhoSolid && fe.rhoSolid < au.rhoSolid);
  assert.ok(au.rhoSolid > 15_000 && w.rhoSolid > 15_000);

  // Real Gate 1-2 melting ladder
  assert.ok(h2o.meltTempK < na.meltTempK && na.meltTempK < sn.meltTempK && sn.meltTempK < pb.meltTempK);
  assert.ok(pb.meltTempK < al.meltTempK && al.meltTempK < au.meltTempK && au.meltTempK < fe.meltTempK && fe.meltTempK < w.meltTempK);

  // Pugh ductility contrast: brittle ceramics/glass/ice vs ductile FCC/BCC metals
  assert.equal(sio2.isDuctile, false);
  assert.equal(nacl.isDuctile, false);
  assert.equal(h2o.isDuctile, false);
  assert.equal(au.isDuctile, true);
  assert.equal(cu.isDuctile, true);
  assert.equal(fe.isDuctile, true);
  assert.ok(au.fractureStressNorm > sio2.fractureStressNorm * 1.5, 'ductile Au must have higher fracture threshold than brittle SiO2');

  // Complex (n, k) Fresnel PBR optics derived from materialPbrOpticsBridge
  assert.ok(au.metallic >= 0.85, `Au metallic=${au.metallic}`);
  assert.ok(au.f0Rgb[0] > au.f0Rgb[2] + 0.25, `Au must have warm golden spectral Fresnel F0, got ${au.f0Rgb}`);
  assert.ok(h2o.metallic < 0.05 && h2o.transmission > 0.35 && h2o.ior > 1.25);
  assert.ok(sio2.metallic < 0.05 && sio2.transmission > 0.25 && sio2.ior > 1.4);

  // Every periodic element Z = 1..118 resolves cleanly with zero NaN/non-positive values
  for (let z = 1; z <= 118; z += 1) {
    const m = resolveDynamicsMaterial(z);
    assert.ok(Number.isFinite(m.rhoSolid) && m.rhoSolid > 0, `Z=${z} rhoSolid`);
    assert.ok(Number.isFinite(m.meltTempK) && m.meltTempK > 0, `Z=${z} meltTempK`);
    assert.ok(Number.isFinite(m.youngsEffNorm) && m.youngsEffNorm > 0, `Z=${z} youngsEffNorm`);
    assert.ok(m.f0Rgb.every((v) => Number.isFinite(v) && v >= 0 && v <= 1), `Z=${z} f0Rgb`);
  }

  // GPU LUT packing dimensions exact
  const table = buildDynamicsMaterialGpuTable(CURATED_DYNAMICS_MATERIALS.map((m) => m.key));
  assert.equal(table.count, CURATED_DYNAMICS_MATERIALS.length);
  assert.equal(table.data.length, table.count * DYNAMICS_MAT_STRIDE_FLOATS);
});

test('Hybrid Rigid-SPH body builder preserves exact translation invariance and registers on SimulationModuleRegistry', () => {
  const matTable = buildDynamicsMaterialGpuTable(['Fe', 'H2O', 'Au']);
  const tet = buildToychestShapeParticles({ shape: 'Tetris_T', resolution: 2, particleRadius: 0.15, material: 'Au' });
  const box = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.15, material: 'H2O' });
  const shift = [37.5, -18.2, 24.1];

  const base = buildHybridDynamicsBuffers({
    materialTable: matTable,
    rigidBodySpecs: [
      { position: [0, 2, 0], materialKey: 'Au', shape: 'Tetris_T', renderScale: tet.renderScale, particles: tet.particles },
      { position: [1.5, 4, -1], materialKey: 'H2O', shape: 'Box', renderScale: box.renderScale, particles: box.particles }
    ]
  });
  const shifted = buildHybridDynamicsBuffers({
    materialTable: matTable,
    rigidBodySpecs: [
      { position: [shift[0], 2 + shift[1], shift[2]], materialKey: 'Au', shape: 'Tetris_T', renderScale: tet.renderScale, particles: tet.particles },
      { position: [1.5 + shift[0], 4 + shift[1], -1 + shift[2]], materialKey: 'H2O', shape: 'Box', renderScale: box.renderScale, particles: box.particles }
    ]
  });

  // Principal inertia moments & masses must be identical under arbitrary translation
  for (let b = 0; b < 2; b += 1) {
    const o = b * HYBRID_BODY_STRIDE_FLOATS;
    assert.ok(Math.abs(base.bodiesData[o + 3] - shifted.bodiesData[o + 3]) < 1e-4, 'mass invariant');
    for (let k = 0; k < 3; k += 1) {
      assert.ok(Math.abs((shifted.bodiesData[o + k] - base.bodiesData[o + k]) - shift[k]) < 1e-4, 'COM shift exact');
      assert.ok(Math.abs(base.bodiesData[o + 16 + k] - shifted.bodiesData[o + 16 + k]) < 1e-4, 'principal inertia invariant');
    }
  }
  assert.ok(base.bodiesData[3] > base.bodiesData[HYBRID_BODY_STRIDE_FLOATS + 3] * 10, 'Au Tetris must be >10x heavier than H2O Box');

  // Module registration & Law Adapter contract
  const reg = createSimulationModuleRegistry();
  const desc = registerHybridRigidSphDynamicsModule(reg);
  assert.ok(desc);
  assert.equal(reg.hasModule('hybrid-rigid-sph-dynamics@1'), true);
  assert.equal(HYBRID_RIGID_SPH_LAW_ADAPTER.id, 'hybrid-rigid-sph-dynamics');
});

test('Zero-hack Star Spec & Apple Metal/Safari WGSL safety audit on Hybrid Dynamics stack', () => {
  const files = [
    'src/runtime/sph/materialDynamicsBank.js',
    'src/runtime/sph/hybridRigidSphDynamicsGpu.js',
    'src/demos/ulgDynamicsRenderer.js'
  ];
  for (const rel of files) {
    const raw = fs.readFileSync(rel, 'utf8');
    // Strip JS/WGSL comments so header notes describing forbidden patterns do not false-positive.
    const src = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    assert.equal(/@workgroup_size\(\s*1\b/.test(src), false, `${rel} must not contain serial @workgroup_size(1)`);
    assert.equal(/if\s*\(\s*(?:mat|material|cacheKey|symbol)\s*===\s*['"]h2o['"]/i.test(src), false, `${rel} must not contain material-name physics hacks`);
    assert.equal(/\b4096\b/.test(src), false, `${rel} must not allocate private 4096-bucket hashes`);
  }
  const rendererSrc = fs.readFileSync('src/demos/ulgDynamicsRenderer.js', 'utf8');
  assert.ok(rendererSrc.includes('ULG_MATERIAL_PBR_WGSL'), 'renderer must dogfood canonical ULG_MATERIAL_PBR_WGSL');
  assert.ok(rendererSrc.includes('ulg_aces_filmic'), 'renderer must apply canonical ACES filmic tonemapping');
  assert.ok(rendererSrc.includes('valid_refr'), 'fluid composite must enforce foreground depth-rejection');
});

test('Gate 2 pairwise chemical reaction LUT dogfoods canonical ULG reaction discovery (alkali+water, thermite, inert exclusions)', () => {
  const { materialTable, reactionTable } = buildDynamicsMaterialAndReactionTables(['Na', 'Cs', 'H2O', 'Al', 'Fe2O3', 'Fe', 'Au']);
  assert.ok(reactionTable.reactionCount >= 3, `Expected >= 3 exothermic reactions, got ${reactionTable.reactionCount}`);

  // Auto-synthesized products must be appended into materialTable cleanly
  const idxNa = materialTable.indexByKey.get('na');
  const idxH2O = materialTable.indexByKey.get('h2o');
  const idxNaOH = materialTable.indexByKey.get('naoh');
  const idxH2 = materialTable.indexByKey.get('h2');
  const idxAl = materialTable.indexByKey.get('al');
  const idxFe2O3 = materialTable.indexByKey.get('fe2o3');
  const idxAl2O3 = materialTable.indexByKey.get('al2o3');
  const idxFe = materialTable.indexByKey.get('fe');
  const idxAu = materialTable.indexByKey.get('au');
  assert.ok(idxNaOH !== undefined && idxH2 !== undefined && idxAl2O3 !== undefined, 'Products NaOH, H2, Al2O3 must be auto-registered');

  const N = materialTable.count;
  const cell = (a, b) => {
    const o = (a * N + b) * 4;
    return { prod: reactionTable.data[o], tAct: reactionTable.data[o + 1], exotherm: reactionTable.data[o + 2], rate: reactionTable.data[o + 3] };
  };

  // Na + H2O -> NaOH + H2 (ambient ignition <= 260 K)
  const naWater = cell(idxNa, idxH2O);
  const waterNa = cell(idxH2O, idxNa);
  assert.equal(naWater.prod, idxNaOH);
  assert.equal(waterNa.prod, idxH2);
  assert.ok(naWater.tAct <= 260 && naWater.exotherm > 1e6);

  // Thermite 2 Al + Fe2O3 -> Al2O3 + 2 Fe (high Arrhenius barrier >= 800 K!)
  const alOx = cell(idxAl, idxFe2O3);
  const oxAl = cell(idxFe2O3, idxAl);
  assert.equal(alOx.prod, idxAl2O3);
  assert.equal(oxAl.prod, idxFe);
  assert.ok(alOx.tAct >= 800 && alOx.exotherm > 2e6);

  // Inert pairs MUST NOT react!
  assert.equal(cell(idxAu, idxH2O).prod, -1);
  assert.equal(cell(idxFe, idxH2O).prod, -1);
  assert.equal(cell(idxFe, idxAu).prod, -1);
});

test('Dynamics URL parameter persistence round-trips all controls, emits clean diffs & preserves unrelated query params', () => {
  const preset = {
    id: 'thermite-ignition',
    objectCount: 84,
    resolution: 2,
    shape: 'Box',
    materials: ['Al', 'Fe2O3'],
    initialFluidPool: false,
    floorTempK: 480,
    sphereTempK: 1950,
    sphereRadius: 2.2,
    oscillate: true,
    gravityY: -9.81,
    thermalGain: 48,
    fractureGain: 0.25,
    reactionGain: 2.2
  };
  const base = buildPresetBaselineParams(preset, { maxBodyCount: 3200, isMobile: false });

  // Unmodified baseline emits ONLY preset (+ preserves unrelated params like theme & embedded)
  const cleanQs = serializeDynamicsUrlParams(base, base, '?theme=paper&embedded=exowebtui');
  assert.equal(cleanQs, '?theme=paper&embedded=exowebtui&preset=thermite-ignition');

  // Customized config round-trips every control accurately
  const custom = {
    ...base,
    objectCount: 640,
    resolution: 3,
    spawnShape: 'Tetris',
    spawnMaterialMode: 'selected-only',
    selectedMaterial: 'Cs',
    renderMode: 2,
    mainLight: false,
    waterBath: true,
    waterBathLayers: 10,
    waterBathThermal: true,
    waterBathChemical: true,
    floorTempK: 1200,
    ceilingTempK: 260,
    sphereTempK: 140,
    sphereRadius: 3.1,
    oscillate: false,
    gravityY: -3.72,
    thermalGain: 22,
    fractureGain: 1.8,
    reactionGain: 2.6,
    paused: true,
    seed: 98765
  };
  const qs = serializeDynamicsUrlParams(custom, base, '?theme=paper');
  const sp = new URLSearchParams(qs);
  assert.equal(sp.get('theme'), 'paper');
  assert.equal(sp.get('preset'), 'thermite-ignition');
  assert.equal(sp.get('count'), '640');
  assert.equal(sp.get('bath'), '1');
  assert.equal(sp.get('bathDepth'), '10');
  assert.equal(sp.get('bathThermo'), '1');
  assert.equal(sp.get('bathChem'), '1');
  assert.equal(sp.get('ceilT'), '260');
  assert.equal(sp.get('light'), '0');
  assert.equal(base.ceilingTempK, 180);
  assert.equal(base.mainLight, true);

  const restored = parseDynamicsUrlParams(qs, base, { maxBodyCount: 3200 });
  assert.deepEqual(restored, custom);

  // Shorthand ?bathChem=1 auto-enables waterBath when bath isn't explicitly set to 0
  const autoBath = parseDynamicsUrlParams('?bathChem=1', base, { maxBodyCount: 3200 });
  assert.equal(autoBath.waterBath, true);
  assert.equal(autoBath.waterBathChemical, true);
  const explicitNoBath = parseDynamicsUrlParams('?bath=0&bathChem=1', base, { maxBodyCount: 3200 });
  assert.equal(explicitNoBath.waterBath, false);

  // Bath fluid particles tag pmeta.x = -2 cleanly (zero material-name checks in WGSL!)
  const bathBuilt = buildHybridDynamicsBuffers({
    rigidBodySpecs: [],
    freeFluidParticles: [
      { position: [0, 1, 0], radius: 0.15, materialKey: 'H2O', isBath: true },
      { position: [1, 1, 0], radius: 0.15, materialKey: 'Sn', isBath: false }
    ]
  });
  assert.equal(bathBuilt.localPartData[4], -2);
  assert.equal(bathBuilt.localPartData[8 + 4], -1);

  // Out-of-range/malformed URL values clamp safely (incl. 2x raised thermalGain max=120 & bathDepth max=24)
  const clamped = parseDynamicsUrlParams('?count=999999&res=99&bath=1&bathDepth=99&floorT=99999&grav=-999&therm=999&shape=Evil', base, { maxBodyCount: 3200 });
  assert.equal(clamped.objectCount, 3200);
  assert.equal(clamped.resolution, 3);
  assert.equal(clamped.waterBath, true);
  assert.equal(clamped.waterBathLayers, 24);
  assert.equal(clamped.floorTempK, 2200);
  assert.equal(clamped.gravityY, -24);
  assert.equal(clamped.thermalGain, 120);
  assert.equal(clamped.spawnShape, 'Box');
  const invalidBath = parseDynamicsUrlParams('?bath=invalid', base, { maxBodyCount: 3200 });
  assert.equal(invalidBath.waterBath, false);
});

test('Strict ULG Dogfooding & Backfeed Audit: shared PBR thermal/point-light WGSL, canonicalMaterialLookup & ClosureRegistry', async () => {
  // 1. Planck blackbody spectrum, Kirchhoff emissivity & glowing-body point lights live in shared ULG_MATERIAL_PBR_WGSL
  for (const fnName of [
    'fn ulg_planck_emission_lin(',
    'fn ulg_kirchhoff_emissivity(',
    'fn ulg_thermal_emission_lin(',
    'fn ulg_pbr_blackbody_point_light(',
    'fn ulg_volumetric_blackbody_scatter('
  ]) {
    assert.ok(ULG_MATERIAL_PBR_WGSL.includes(fnName), `ULG_MATERIAL_PBR_WGSL must backfeed ${fnName}`);
  }

  // 2. ulgDynamicsRenderer.js consumes shared ULG_MATERIAL_PBR_WGSL with ZERO duplicate ulg_planck_emission_lin
  const rendererSrc = fs.readFileSync(new URL('../src/demos/ulgDynamicsRenderer.js', import.meta.url), 'utf8');
  assert.equal(rendererSrc.includes('fn ulg_planck_emission_lin('), false, 'ulgDynamicsRenderer.js must NOT duplicate fn ulg_planck_emission_lin');
  assert.ok(rendererSrc.includes('ulg_pbr_blackbody_point_light('), 'ulgDynamicsRenderer.js must call shared ulg_pbr_blackbody_point_light');
  assert.ok(rendererSrc.includes('ulg_thermal_emission_lin('), 'ulgDynamicsRenderer.js must call shared ulg_thermal_emission_lin');
  assert.ok(rendererSrc.includes('hot_mat_light'), 'ulgDynamicsRenderer.js must evaluate live glowing-material point light');

  // 3. Elements Lab Tab 5 Atomic MD also consumes backfed ulg_thermal_emission_lin
  const elementsRendererSrc = fs.readFileSync(new URL('../src/demos/elementsLabWebGpuRenderer.js', import.meta.url), 'utf8');
  assert.ok(elementsRendererSrc.includes('ulg_thermal_emission_lin('), 'elementsLabWebGpuRenderer.js must consume backfed ulg_thermal_emission_lin');

  // 4. materialDynamicsBank.js dogfoods canonicalMaterialLookup.js with ZERO direct JSON bank imports
  const bankSrc = fs.readFileSync(new URL('../src/runtime/sph/materialDynamicsBank.js', import.meta.url), 'utf8');
  assert.ok(bankSrc.includes("from '../material/canonicalMaterialLookup.js'"), 'materialDynamicsBank.js must import from canonicalMaterialLookup.js');
  assert.equal(/import\s+\w+\s+from\s+['"][^'"]+\.json['"]/.test(bankSrc), false, 'materialDynamicsBank.js must NOT duplicate raw JSON bank imports');

  // 5. ClosureRegistry registers radiation + material bank + Arrhenius reaction closures cleanly (honest scientificValidation: false)
  const store = new Map();
  let seq = 0;
  const registry = new ClosureRegistry({
    artifactCache: {
      async put(art) { seq += 1; const uri = `mem://c/${seq}`; store.set(uri, art); return { uri }; },
      async get(ref) { return store.get(ref?.uri) || null; }
    }
  });
  const { materialTable, reactionTable } = buildDynamicsMaterialAndReactionTables(['Na', 'H2O', 'Al', 'Fe2O3']);
  const regRes = await registerHybridDynamicsClosures(registry, { materialTable, reactionTable });
  assert.equal(regRes.count, 3);
  assert.ok(regRes.closureIds.includes('sph-phase-incandescence-radiation-closure'));
  assert.ok(regRes.closureIds.includes('hybrid-dynamics-material-bank-closure'));
  assert.ok(regRes.closureIds.includes('hybrid-dynamics-arrhenius-reaction-closure'));
  assert.equal(registry.list().length, 3);
  for (const art of store.values()) {
    assert.equal(art.validation?.scientificValidation, false);
  }
  // Idempotent re-registration must NOT bloat the registry
  await registerHybridDynamicsClosures(registry, { materialTable, reactionTable });
  assert.equal(registry.list().length, 3);
});

test('Astrophysics Material Dynamics Backfeed & Shared Faceted Shard Geometry Dogfooding Audit', () => {
  // 1. Canonical shared 20-triangle angular cleavage shard geometry has exact outward CCW unit normals
  assert.equal(ULG_FACETED_SHARD_SCHEMA, 'peercompute.ulg.faceted-shard-geometry.v1');
  const shard = createFacetedShardGeometry();
  assert.equal(shard.triangleCount, 20);
  assert.equal(shard.vertexCount, 60);
  assert.equal(shard.vertices.length, 60 * 6);
  assert.equal(shard.indices.length, 60);
  for (let f = 0; f < 20; f += 1) {
    const o = f * 3 * 6;
    const cx = (shard.vertices[o + 0] + shard.vertices[o + 6] + shard.vertices[o + 12]) / 3;
    const cy = (shard.vertices[o + 1] + shard.vertices[o + 7] + shard.vertices[o + 13]) / 3;
    const cz = (shard.vertices[o + 2] + shard.vertices[o + 8] + shard.vertices[o + 14]) / 3;
    const nx = shard.vertices[o + 3];
    const ny = shard.vertices[o + 4];
    const nz = shard.vertices[o + 5];
    const nLen = Math.hypot(nx, ny, nz);
    assert.ok(Math.abs(nLen - 1.0) < 1e-4, `Facet ${f} normal must be unit length, got ${nLen}`);
    assert.ok(cx * nx + cy * ny + cz * nz > 0, `Facet ${f} normal must face strictly outward`);
  }

  // 2. Both ulgDynamicsRenderer.js and ulgUniversesRenderer.js import canonical createFacetedShardGeometry (zero local duplicate!)
  const dynRendererSrc = fs.readFileSync(new URL('../src/demos/ulgDynamicsRenderer.js', import.meta.url), 'utf8');
  const uniRendererSrc = fs.readFileSync(new URL('../src/demos/ulgUniversesRenderer.js', import.meta.url), 'utf8');
  assert.ok(dynRendererSrc.includes("from '../visualization/ulgFacetedShardGeometry.js'"));
  assert.equal(/function\s+createFacetedShardGeometry\b/.test(dynRendererSrc), false, 'ulgDynamicsRenderer must not duplicate createFacetedShardGeometry');
  assert.ok(uniRendererSrc.includes("from '../visualization/ulgFacetedShardGeometry.js'"));

  // 3. L4 Landed Surface MPM + Vehicles & L2 Tidal Roche consume canonical Gate 1-2 resolveDynamicsMaterial + Planck optics + sea-ice polynyas
  const deformSrc = fs.readFileSync(new URL('../src/runtime/astrophysics/surfaceDeformationMpmGpu.js', import.meta.url), 'utf8');
  const vehiclesSrc = fs.readFileSync(new URL('../src/runtime/astrophysics/planetarySurfaceVehiclesGpu.js', import.meta.url), 'utf8');
  const rocheSrc = fs.readFileSync(new URL('../src/runtime/astrophysics/tidalRocheDisruptionGpu.js', import.meta.url), 'utf8');
  const physSrc = fs.readFileSync(new URL('../src/demos/ulgUniversesPhysics.js', import.meta.url), 'utf8');
  const demoSrc = fs.readFileSync(new URL('../src/demos/ulgUniversesDemo.js', import.meta.url), 'utf8');

  assert.ok(deformSrc.includes("from '../sph/materialDynamicsBank.js'"), 'surfaceDeformationMpmGpu must consume materialDynamicsBank');
  assert.ok(deformSrc.includes('ulg_planck_emission_lin('), 'surfaceDeformationMpmGpu must use shared Planck emission');
  assert.ok(deformSrc.includes('spawnFrozenSplashShards'), 'surfaceDeformationMpmGpu must expose frozen splash shards');
  assert.ok(vehiclesSrc.includes('ULG_MATERIAL_PBR_WGSL'), 'planetarySurfaceVehiclesGpu must inject ULG_MATERIAL_PBR_WGSL');
  assert.ok(vehiclesSrc.includes('is_frozen_surface'), 'planetarySurfaceVehiclesGpu must thaw & refreeze winter sea-ice polynyas');
  assert.ok(vehiclesSrc.includes('getActiveHotLight'), 'planetarySurfaceVehiclesGpu must export live Planck hot light');
  assert.ok(rocheSrc.includes("from '../sph/materialDynamicsBank.js'"), 'tidalRocheDisruptionGpu must anchor cohesion to materialDynamicsBank');
  assert.ok(rocheSrc.includes('getHotCoreLight'), 'tidalRocheDisruptionGpu must export live glowing core light');
  assert.ok(physSrc.includes('bodyMaterialKey'), 'ulgUniversesPhysics must pass bodyMaterialKey into Roche / Shatter sessions');
  assert.ok(demoSrc.includes('getActiveHotLight') && demoSrc.includes('getHotCoreLight'), 'ulgUniversesDemo must wire live surface & orbital Planck hot lights');

  // 4. ulgUniversesRenderer.js ships ORBITAL_SHARD_PBR_WGSL, Planck hot_light, Ideal-Gas curl volumetric wisps & live per-atom MD Planck glow
  assert.ok(uniRendererSrc.includes('const ORBITAL_SHARD_PBR_WGSL'), 'ulgUniversesRenderer must define ORBITAL_SHARD_PBR_WGSL');
  assert.ok(uniRendererSrc.includes('orbitalShardPipe'), 'ulgUniversesRenderer must create orbitalShardPipe');
  assert.ok(uniRendererSrc.includes('hot_light: vec4<f32>'), 'CameraUniforms must include hot_light');
  assert.ok(uniRendererSrc.includes('ulg_pbr_blackbody_point_light('), 'ulgUniversesRenderer must evaluate dynamic Planck point lights');
  assert.ok(uniRendererSrc.includes('ulg_volumetric_blackbody_scatter('), 'PARTICLE_CLOUD_WGSL must scatter Planck light in volumetric wisps');
  const mdIdx = uniRendererSrc.indexOf('const MD_SPHERE_WGSL');
  const diskIdx = uniRendererSrc.indexOf('const DISK_WGSL');
  assert.ok(mdIdx > 0 && diskIdx > mdIdx);
  const mdSlice = uniRendererSrc.slice(mdIdx, diskIdx);
  assert.ok(mdSlice.includes('ulg_thermal_emission_lin('), 'MD_SPHERE_WGSL must compute Kirchhoff-weighted Planck glow');
  assert.equal(mdSlice.includes('vec3<f32>(1.0, 0.56, 0.20)'), false, 'MD_SPHERE_WGSL must not hardcode amber melted-atom tint');

  // 5. Dynamics hybridRigidSphDynamicsGpu.js preserves mass-conserving freeze expansion & calm WCSPH (no acoustic wall bounce)
  const hybridSrc = fs.readFileSync(new URL('../src/runtime/sph/hybridRigidSphDynamicsGpu.js', import.meta.url), 'utf8');
  assert.equal(hybridSrc.includes('poly6_halfspace_sigma'), false, 'hybridRigidSphDynamicsGpu must not re-introduce CFL-unstable wall bounce');
  assert.ok(hybridSrc.includes('sub_frac'), 'hybridRigidSphDynamicsGpu must compute calibrated solid submersion fraction');
});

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
  registerHybridRigidSphDynamicsModule
} from '../src/runtime/sph/hybridRigidSphDynamicsGpu.js';
import {
  buildPresetBaselineParams,
  parseDynamicsUrlParams,
  serializeDynamicsUrlParams
} from '../src/demos/ulgDynamicsUrlParams.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';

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
  assert.equal(base.ceilingTempK, 180);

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

  // Out-of-range/malformed URL values clamp safely
  const clamped = parseDynamicsUrlParams('?count=999999&res=99&bath=invalid&floorT=99999&grav=-999&shape=Evil', base, { maxBodyCount: 3200 });
  assert.equal(clamped.objectCount, 3200);
  assert.equal(clamped.resolution, 3);
  assert.equal(clamped.waterBath, false);
  assert.equal(clamped.floorTempK, 2200);
  assert.equal(clamped.gravityY, -24);
  assert.equal(clamped.spawnShape, 'Box');
});

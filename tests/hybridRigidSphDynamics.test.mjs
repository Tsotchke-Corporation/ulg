import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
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
  CONTACT_SOLVER_MODES,
  PPF_CONTACT_SOLVER_LAW_ADAPTER,
  normalizeContactSolverMode,
  registerPpfContactSolverModule
} from '../src/runtime/sph/ppfContactSolverGpu.js';
import {
  buildPresetBaselineParams,
  parseDynamicsUrlParams,
  serializeDynamicsUrlParams
} from '../src/demos/ulgDynamicsUrlParams.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';
import { ULG_SERVICE_IDS, ULG_TASK_KINDS } from '../ulg-gpu-abi/src/serviceContract.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import { getCompoundBundleFromAtlas, getElementRecordFromBank, normalizeChemicalFormula, parseFormulaStoichiometry, resolveCanonicalMaterialElectromagnetics, resolveCanonicalMaterialThermalOptics } from '../src/runtime/material/canonicalMaterialLookup.js';
import { resolveUlgEngineeringMaterial } from '../src/runtime/material/ulgEngineeringMaterialResolver.js';
import { derivePbrOpticsFromMaterialBundle, resolveCompoundPbrOptics, resolveElementPbrOptics } from '../src/runtime/material/materialPbrOpticsBridge.js';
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

test('Hybrid Rigid-SPH body builder preserves exact translation invariance and registers on SimulationModuleRegistry', async () => {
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

  // Module registration, idempotency, Law Adapter contract & live stepCapsule dispatch
  const reg = createSimulationModuleRegistry();
  const desc = registerHybridRigidSphDynamicsModule(reg);
  assert.ok(desc);
  assert.equal(reg.hasModule('hybrid-rigid-sph-dynamics@1'), true);
  assert.equal(HYBRID_RIGID_SPH_LAW_ADAPTER.id, 'hybrid-rigid-sph-dynamics');

  const ppfDesc1 = registerPpfContactSolverModule(reg);
  const ppfDesc2 = registerPpfContactSolverModule(reg);
  assert.ok(ppfDesc1);
  assert.strictEqual(ppfDesc1, ppfDesc2, 'registerPpfContactSolverModule must be idempotent');
  assert.equal(reg.hasModule('ppf-contact-solver@1'), true);
  assert.equal(PPF_CONTACT_SOLVER_LAW_ADAPTER.id, 'ppf-contact-solver');

  const ppfDispatch = await reg.dispatchSimulationStepCapsule({
    serviceId: ULG_SERVICE_IDS.ulgRuntime,
    taskKind: ULG_TASK_KINDS.simulationStep,
    taskId: 'test-ppf-step-1',
    method: { model: 'ppf-contact-solver', version: 1 },
    methodHash: 'hash-method-ppf',
    inputHash: 'hash-input-ppf',
    provenance: { source: 'unit-test' },
    input: { parameters: { dt: 1 / 240, iterations: 10, barrierGap: 0.02 } }
  });
  assert.equal(ppfDispatch.matched, true);
  assert.ok(ppfDispatch.artifact?.artifactId?.includes('ppf-contact-solver'), 'stepCapsule must emit valid ULG artifactId');
  assert.equal(ppfDispatch.artifact?.taskKind, 'simulation.step');
  assert.equal(ppfDispatch.artifact?.outputs?.iterations, 10);
  assert.equal(ppfDispatch.artifact?.outputs?.barrierGap, 0.02);

  // Direct stepCapsule call tests whitespace-only fallback (not 0 -> 1 / 0.004) & canonical 'simulation.step' taskKind default!
  const ppfEntry = reg.resolveModule('ppf-contact-solver@1');
  const ppfWsArt = await ppfEntry.stepCapsule(
    { taskId: 'test-ppf-ws', input: { parameters: { dt: '   ', iterations: ' \t ', barrierGap: '\n ' } } },
    { createSimulationArtifact: (x) => x, device: null }
  );
  assert.equal(ppfWsArt.taskKind, 'simulation.step', 'stepCapsule default taskKind must be canonical simulation.step');
  assert.equal(ppfWsArt.outputs?.iterations, 8, 'Whitespace iterations must fall back to default 8');
  assert.equal(ppfWsArt.outputs?.barrierGap, 0.016, 'Whitespace barrierGap must fall back to default 0.016');
  assert.ok(Math.abs(ppfWsArt.outputs?.dt - 1 / 240) < 1e-6, 'Whitespace dt must fall back to 1/240');

  const ppfNullArt = await ppfEntry.stepCapsule(null, { createSimulationArtifact: (x) => x, device: null });
  assert.equal(ppfNullArt.taskKind, 'simulation.step', 'Null capsule must safely default to canonical simulation.step');
  assert.equal(ppfNullArt.outputs?.iterations, 8);

  // Verify canonical shapeId: null or whitespace falls back to ENGINEERING_SHAPE_IDS (not silent 0=Box!)
  const gearTestBuilt = buildHybridDynamicsBuffers({
    materialTable: matTable,
    rigidBodySpecs: [
      { position: [0, 2, 0], materialKey: 'Fe', shape: 'Gear', shapeId: null, renderScale: 1.0, particles: box.particles },
      { position: [2, 2, 0], materialKey: 'Fe', shape: 'Gear', shapeId: '   ', renderScale: 1.0, particles: box.particles }
    ]
  });
  assert.equal(gearTestBuilt.bodiesData[21], 10, 'shape: Gear with shapeId: null must resolve to ENGINEERING_SHAPE_IDS.Gear (10)');
  assert.equal(gearTestBuilt.bodiesData[HYBRID_BODY_STRIDE_FLOATS + 21], 10, 'shape: Gear with whitespace shapeId must resolve to ENGINEERING_SHAPE_IDS.Gear (10)');
});

test('Zero-hack Star Spec & Apple Metal/Safari WGSL safety audit on Hybrid Dynamics stack', () => {
  const files = [
    'src/runtime/sph/materialDynamicsBank.js',
    'src/runtime/sph/hybridRigidSphDynamicsGpu.js',
    'src/runtime/sph/ppfContactSolverGpu.js',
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

  const ppfSrc = fs.readFileSync('src/runtime/sph/ppfContactSolverGpu.js', 'utf8');
  assert.ok(ppfSrc.includes('PPF_CUBIC_BARRIER_CORE_WGSL'), 'PPF solver must share canonical PPF_CUBIC_BARRIER_CORE_WGSL');
  assert.ok(ppfSrc.includes('fn ppf_cubic_gradient('), 'PPF solver must implement PeerCompute Ando (2024) cubic_gradient');
  assert.ok(ppfSrc.includes('fn solve_obb_pair_emit('), 'PPF solver must implement exact canonical OBB-vs-OBB SAT manifold');
  assert.ok(ppfSrc.includes('fn ppf_iter_contacts('), 'PPF solver must execute indirect contact-manifold iteration loop');
  assert.ok(ppfSrc.includes('createSchroederSpatialDirectoryBuilderGpu'), 'PPF solver must use canonical SSE1 Schroeder Spatial Directory broadphase');
  assert.equal(ppfSrc.includes('fn bcsr_scan_local('), false, 'PPF solver must retire private bcsr_scan_local Blelloch CSR');

  const htmlSrc = fs.readFileSync('dynamics.html', 'utf8');
  for (const id of ['ctrl-contact-solver', 'ctrl-ppf-iters', 'ctrl-ppf-gap', 'hud-solver-chip']) {
    assert.ok(htmlSrc.includes(`id="${id}"`), `dynamics.html must expose #${id} control/HUD`);
  }

  const reg = createSimulationModuleRegistry();
  const ppfDesc = registerPpfContactSolverModule(reg);
  assert.ok(ppfDesc);
  assert.equal(reg.hasModule('ppf-contact-solver@1'), true);
  assert.equal(PPF_CONTACT_SOLVER_LAW_ADAPTER.id, 'ppf-contact-solver');
  assert.equal(normalizeContactSolverMode('ppf'), CONTACT_SOLVER_MODES.PPF);
  assert.equal(normalizeContactSolverMode('cubic-barrier'), CONTACT_SOLVER_MODES.PPF);
  assert.equal(normalizeContactSolverMode('hertz-mindlin'), CONTACT_SOLVER_MODES.HERTZ_MINDLIN);
  assert.equal(normalizeContactSolverMode('penalty'), CONTACT_SOLVER_MODES.HERTZ_MINDLIN);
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
    contactSolver: 'hertz-mindlin',
    ppfIterations: 14,
    ppfBarrierGap: 0.028,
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
  assert.equal(sp.get('solver'), 'hertz-mindlin');
  assert.equal(sp.get('ppfIter'), '14');
  assert.equal(sp.get('ppfGap'), '0.028');
  assert.equal(base.contactSolver, 'ppf');
  assert.equal(base.ppfIterations, 8);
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
  const clamped = parseDynamicsUrlParams('?count=999999&res=99&bath=1&bathDepth=99&floorT=99999&grav=-999&therm=999&ppfIter=99&ppfGap=5&solver=penalty&shape=Evil', base, { maxBodyCount: 3200 });
  assert.equal(clamped.objectCount, 3200);
  assert.equal(clamped.resolution, 3);
  assert.equal(clamped.waterBath, true);
  assert.equal(clamped.waterBathLayers, 24);
  assert.equal(clamped.floorTempK, 2200);
  assert.equal(clamped.gravityY, -24);
  assert.equal(clamped.thermalGain, 120);
  assert.equal(clamped.contactSolver, 'hertz-mindlin');
  assert.equal(clamped.ppfIterations, 24);
  assert.equal(clamped.ppfBarrierGap, 0.08);
  assert.equal(clamped.spawnShape, 'Box');
  const invalidBath = parseDynamicsUrlParams('?bath=invalid', base, { maxBodyCount: 3200 });
  assert.equal(invalidBath.waterBath, false);

  // Canonical solver alias parity & adversarial numeric/whitespace sanitization
  assert.equal(normalizeContactSolverMode('dem', 'ppf'), CONTACT_SOLVER_MODES.HERTZ_MINDLIN);
  assert.equal(normalizeContactSolverMode('0', 'ppf'), CONTACT_SOLVER_MODES.HERTZ_MINDLIN);
  assert.equal(normalizeContactSolverMode('peercompute-ppf', 'hertz-mindlin'), CONTACT_SOLVER_MODES.PPF);
  assert.equal(normalizeContactSolverMode('1', 'hertz-mindlin'), CONTACT_SOLVER_MODES.PPF);
  assert.equal(normalizeContactSolverMode('nonsense', 'hertz-mindlin'), CONTACT_SOLVER_MODES.HERTZ_MINDLIN);

  const aliasDem = parseDynamicsUrlParams('?solver=dem', base, { maxBodyCount: 3200 });
  assert.equal(aliasDem.contactSolver, 'hertz-mindlin', '?solver=dem must map via canonical normalizeContactSolverMode');
  const aliasPeer = parseDynamicsUrlParams('?solver=peercompute-ppf', { ...base, contactSolver: 'hertz-mindlin' }, { maxBodyCount: 3200 });
  assert.equal(aliasPeer.contactSolver, 'ppf', '?solver=peercompute-ppf must map to ppf');

  const advBad = parseDynamicsUrlParams('?solver=invalid&ppfIter=NaN&ppfGap=abc', base, { maxBodyCount: 3200 });
  assert.equal(advBad.contactSolver, 'ppf');
  assert.equal(advBad.ppfIterations, 8);
  assert.equal(advBad.ppfBarrierGap, 0.016);

  const advWs = parseDynamicsUrlParams('?ppfIter=%20&ppfGap=%20', base, { maxBodyCount: 3200 });
  assert.equal(advWs.ppfIterations, 8, 'Whitespace-only ?ppfIter must fall back to default, not clamp to 1');
  assert.equal(advWs.ppfBarrierGap, 0.016, 'Whitespace-only ?ppfGap must fall back to default, not clamp to 0.004');

  const advLow = parseDynamicsUrlParams('?ppfIter=-5&ppfGap=0', base, { maxBodyCount: 3200 });
  assert.equal(advLow.ppfIterations, 1);
  assert.equal(advLow.ppfBarrierGap, 0.004);

  const advZeroIter = parseDynamicsUrlParams('?ppfIter=0&ppfGap=Infinity', base, { maxBodyCount: 3200 });
  assert.equal(advZeroIter.ppfIterations, 1);
  assert.equal(advZeroIter.ppfBarrierGap, 0.016);

  // serializeDynamicsUrlParams must fall back to baseSolver (not hardcoded 'ppf') when params.contactSolver is omitted or invalid
  const hertzBase = { ...base, contactSolver: 'hertz-mindlin' };
  const serMissingSolver = new URLSearchParams(serializeDynamicsUrlParams({ ...hertzBase, contactSolver: undefined }, hertzBase, ''));
  assert.equal(serMissingSolver.get('solver'), null, 'Missing params.contactSolver must default to baseline solver and not emit spurious solver=ppf');
  const serBadSolver = new URLSearchParams(serializeDynamicsUrlParams({ ...hertzBase, contactSolver: 'bogus' }, hertzBase, ''));
  assert.equal(serBadSolver.get('solver'), null, 'Invalid params.contactSolver must fall back to baseline solver');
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

test('Material Dynamics Bank reconciles Gate 1 elastic moduli, Wiedemann-Franz/Slack thermal conductivity, metallic beta-Sn, and complex (n,k) metal optics', () => {
  const al = resolveDynamicsMaterial('Al');
  const mg = resolveDynamicsMaterial('Mg');
  const li = resolveDynamicsMaterial('Li');
  const ti = resolveDynamicsMaterial('Ti');
  const w = resolveDynamicsMaterial('W');
  const sn = resolveDynamicsMaterial('Sn');
  const si = resolveDynamicsMaterial('Si');
  const pb = resolveDynamicsMaterial('Pb');
  const hg = resolveDynamicsMaterial('Hg');

  // Ashcroft-Langreth polyvalent compressibility & Friedel transition mechanics (no 190 GPa Al or 58 GPa Ti!)
  assert.ok(al.youngsModulusPa / 1e9 > 50 && al.youngsModulusPa / 1e9 < 110, `Al E=${al.youngsModulusPa / 1e9} GPa`);
  assert.ok(al.bulkModulusPa / 1e9 > 55 && al.bulkModulusPa / 1e9 < 110, `Al K=${al.bulkModulusPa / 1e9} GPa`);
  assert.ok(ti.bulkModulusPa / 1e9 > 85 && ti.bulkModulusPa / 1e9 < 140, `Ti K=${ti.bulkModulusPa / 1e9} GPa`);
  assert.ok(w.youngsModulusPa / 1e9 > 260, `W E=${w.youngsModulusPa / 1e9} GPa`);
  assert.ok(pb.youngsModulusPa / 1e9 < 35, `Pb E=${pb.youngsModulusPa / 1e9} GPa`);

  // Wiedemann-Franz thermal conductivity for metals + Slack acoustic-phonon conduction for crystalline Si
  assert.ok(al.thermalCondWMK > 180 && al.thermalCondWMK < 340, `Al k=${al.thermalCondWMK}`);
  assert.ok(mg.thermalCondWMK > 100 && mg.thermalCondWMK < 240, `Mg k=${mg.thermalCondWMK}`);
  assert.ok(li.thermalCondWMK > 60 && li.thermalCondWMK < 140, `Li k=${li.thermalCondWMK}`);
  assert.ok(ti.thermalCondWMK > 12 && ti.thermalCondWMK < 55, `Ti k=${ti.thermalCondWMK}`);
  assert.ok(hg.thermalCondWMK > 5 && hg.thermalCondWMK < 35, `Hg k=${hg.thermalCondWMK}`);
  assert.ok(si.thermalCondWMK > 70 && si.thermalCondWMK < 300, `Si k=${si.thermalCondWMK}`);

  // Ambient beta-Sn (n=5, p^2) must be metallic, not a 0.2 W/mK diamond insulator
  assert.equal(sn.isMetal, true, 'Sn must be metallic beta-Sn at 298 K');
  assert.ok(sn.electricalConductivitySPerM > 1e6, `Sn sigma=${sn.electricalConductivitySPerM}`);
  assert.ok(sn.thermalCondWMK > 18, `Sn k=${sn.thermalCondWMK}`);
  assert.ok(sn.kRgb[1] > 1.5, `Sn optical extinction k=${sn.kRgb[1]} must be metallic`);

  // Non-identical metal surface roughness & complex optical constants
  assert.ok(al.roughness > hg.roughness + 0.05 && w.roughness > li.roughness + 0.05, 'Metal roughness must vary continuously by homologous softness');
  assert.ok(al.surfaceTensionNM > 0.65 && al.surfaceTensionNM < 1.15, `Al gamma=${al.surfaceTensionNM}`);
  assert.ok(hg.surfaceTensionNM > 0.15, `Hg gamma=${hg.surfaceTensionNM} must ignore legacy unbound bank 0.02`);

  // Beryllium (n=2 s^2) stays physical (not 115 MS/m / 401 GPa), Boron (n=2 p^1) stays nonmetal semiconductor,
  // Carbon preserves G/K = 0.64 after K clamp, close-packed metals keep rhoLiquid <= rhoSolid, and Sn PBR atlas parity holds!
  const be = resolveDynamicsMaterial('Be');
  const boron = resolveDynamicsMaterial('B');
  const carbon = resolveDynamicsMaterial('C');
  const ge = resolveDynamicsMaterial('Ge');
  assert.ok(be.electricalConductivitySPerM < 4.5e7 && be.thermalCondWMK < 300, `Be sigma=${be.electricalConductivitySPerM}, k=${be.thermalCondWMK}`);
  assert.ok(be.youngsModulusPa / 1e9 < 340, `Be E=${be.youngsModulusPa / 1e9} GPa`);
  assert.equal(boron.isMetal, false, 'Boron must reconcile to non-metallic semiconductor');
  assert.ok(boron.thermalCondWMK < 120, `Boron k=${boron.thermalCondWMK} must not peg at 550 W/mK`);
  assert.equal(boron.staticDielectricConstant, 8.41, 'Reconciled Boron must use covalent semiconductor dielectric 8.41');
  assert.equal(boron.magneticPhase, 'diamagnetic', 'Reconciled Boron must be diamagnetic');
  assert.ok(boron.magneticSusceptibilitySi < 0, `Reconciled Boron chi=${boron.magneticSusceptibilitySi} must be negative`);
  assert.ok(boron.albedoLinear[0] < 0.15, `Reconciled Boron albedo=${boron.albedoLinear} must be dark covalent semiconductor`);
  assert.ok(Math.abs((carbon.shearModulusPa / carbon.bulkModulusPa) - 0.64) < 0.01, `Carbon G/K must stay 0.64 after bulk clamp`);
  assert.ok(ge.thermalCondWMK < 110, `Ge Slack k=${ge.thermalCondWMK} must include n^(2/3) primitive-cell factor`);
  for (const sym of ['Nb', 'Mo', 'Th', 'Ac', 'Hf']) {
    const m = resolveDynamicsMaterial(sym);
    assert.equal(m.family, 'element', `${sym} must resolve as element (not compound collision)`);
    assert.equal(m.isMetal, true, `${sym} must resolve as metallic element`);
    assert.ok(m.rhoLiquid <= m.rhoSolid * 1.005, `${sym} close-packed liquid rho=${m.rhoLiquid} must not exceed solid rho=${m.rhoSolid}`);
  }
  // Cold-cache lowercase element keys ('hf', 'ar') in a fresh process must resolve as elements without poisoning cache,
  // while exact 2-uppercase formulas ('HF', 'CO', 'NO') stay compounds and 3+ char formulas ('CO2', 'CH4', 'NH3', 'KOH')
  // stay case-insensitive across both lookup and buildHybridDynamicsBuffers!
  const coldCheck = JSON.parse(execFileSync(
    process.execPath,
    ['--input-type=module', '-e', `
      import { resolveDynamicsMaterial } from './src/runtime/sph/materialDynamicsBank.js';
      const hf = resolveDynamicsMaterial('hf');
      const ar = resolveDynamicsMaterial('ar');
      const HF = resolveDynamicsMaterial('HF');
      console.log(JSON.stringify({
        hf: [hf.family, hf.atomicNumber],
        ar: [ar.family, ar.atomicNumber],
        HF: [HF.family, HF.key]
      }));
    `],
    { encoding: 'utf8' }
  ).trim());
  assert.deepEqual(coldCheck.hf, ['element', 72], 'Cold lowercase hf must resolve as Hafnium element');
  assert.deepEqual(coldCheck.ar, ['element', 18], 'Cold lowercase ar must resolve as Argon element');
  assert.deepEqual(coldCheck.HF, ['compound', 'HF'], 'Cold HF must remain Hydrofluoric Acid compound');
  assert.equal(resolveDynamicsMaterial('Hf').atomicNumber, 72, 'Hf must not be cache-poisoned to HF compound');
  assert.equal(resolveDynamicsMaterial('Ar').atomicNumber, 18, 'Ar must not be cache-poisoned to Ar compound');
  assert.equal(resolveDynamicsMaterial('CO').family, 'compound', 'CO (two-uppercase) must remain Carbon Monoxide compound');
  assert.equal(resolveDynamicsMaterial('CH4').contactAngleCos, resolveDynamicsMaterial('ch4').contactAngleCos, 'CH4 wetting must be case-invariant');
  assert.equal(resolveDynamicsMaterial('CO2').contactAngleCos, resolveDynamicsMaterial('co2').contactAngleCos, 'CO2 wetting must be case-invariant');
  const mixedTbl = buildDynamicsMaterialGpuTable([72, 'HF', 'CO2', 'CH4', 'NH3', 'KOH', 'Fe']);
  assert.equal(mixedTbl.indexByKey.get('hf'), 0, 'Table [72, HF, ...] must preserve hf -> 0');
  assert.equal(mixedTbl.indexByKey.get('HF'), 1, 'Table [72, HF, ...] must preserve HF -> 1');
  assert.equal(mixedTbl.indexByKey.get('co2'), 2, 'Table must index CO2 under lowercase co2');
  const mixedBuf = buildHybridDynamicsBuffers({
    materialTable: mixedTbl,
    rigidBodySpecs: ['Hf', 'HF', 'CO2', 'CH4', 'NH3', 'KOH'].map((materialKey, idx) => ({
      id: `mat-${idx}`,
      materialKey,
      particles: [{ x: idx, y: 0, z: 0, r: 0.1 }]
    }))
  });
  for (let i = 0; i < 6; i += 1) {
    assert.equal(mixedBuf.bodiesData[i * HYBRID_BODY_STRIDE_FLOATS + 20], i, `Hybrid body ${i} must preserve exact materialId ${i}`);
  }
  // Absent two-uppercase formulas ('HF', 'CO') must NEVER silently transmute into elements 'Hf'/'Co'
  const elemOnlyTbl = buildDynamicsMaterialGpuTable(['Fe', 'Hf', 'Co']);
  const noTransmuteBuf = buildHybridDynamicsBuffers({
    materialTable: elemOnlyTbl,
    rigidBodySpecs: ['HF', 'CO', 'Hf', 'Co'].map((materialKey, idx) => ({
      id: `nt-${idx}`,
      materialKey,
      particles: [{ x: idx, y: 0, z: 0, r: 0.1 }]
    }))
  });
  assert.equal(noTransmuteBuf.bodiesData[0 * HYBRID_BODY_STRIDE_FLOATS + 20], 0, 'Absent HF must NOT resolve to Hf element');
  assert.equal(noTransmuteBuf.bodiesData[1 * HYBRID_BODY_STRIDE_FLOATS + 20], 0, 'Absent CO must NOT resolve to Co element');
  assert.equal(noTransmuteBuf.bodiesData[2 * HYBRID_BODY_STRIDE_FLOATS + 20], 1, 'Hf must resolve to Hf element');
  assert.equal(noTransmuteBuf.bodiesData[3 * HYBRID_BODY_STRIDE_FLOATS + 20], 2, 'Co must resolve to Co element');

  const saturatedKeys = ['C', 'CO2', 'Co', 'Fe', 'Al', 'Cu', 'Zn', 'Ni', 'Ti', 'W', 'Mo', 'Nb', 'Ta', 'Cr', 'Mn', 'V', 'Zr', 'Hf', 'Ag', 'Au', 'Pt', 'Pd', 'Rh', 'Ir', 'Os', 'Ru', 'Re', 'Cd', 'In', 'Sn', 'Sb', 'Te', 'Pb', 'Bi', 'Ga', 'Ge', 'As', 'Se', 'Li', 'Na', 'K', 'Rb', 'Cs', 'Be', 'Mg', 'Ca', 'Sr', 'Ba'];
  const satRxn = buildDynamicsMaterialAndReactionTables(saturatedKeys, { includeEndothermic: true });
  assert.equal(
    satRxn.reactionTable.reactions.filter((r) => r.productForLeft === 'Co' || r.productForRight === 'Co').length,
    0,
    'Saturated table must NEVER transmute C + CO2 -> 2 CO into Cobalt metal'
  );

  // Engineering material resolver cache must never collide CO/Co or HF/Hf in either order
  const engCo = resolveUlgEngineeringMaterial('Co');
  const engCO = resolveUlgEngineeringMaterial('CO');
  const engHF = resolveUlgEngineeringMaterial('HF');
  const engHf = resolveUlgEngineeringMaterial('Hf');
  assert.equal(engCo.isMetal, true, 'Engineering Co must be metallic');
  assert.equal(engCO.isMetal, false, 'Engineering CO must remain molecular nonmetal after Co lookup');
  assert.equal(engHF.isMetal, false, 'Engineering HF must be molecular nonmetal');
  assert.equal(engHf.isMetal, true, 'Engineering Hf must remain metallic after HF lookup');

  // Thermal optics must reconcile stale Boron (nonmetal), Tin (beta-Sn metal), and Hafnium (not HF)
  const thB = resolveCanonicalMaterialThermalOptics({ primaryZ: 5, formula: 'B' });
  const thSn = resolveCanonicalMaterialThermalOptics({ primaryZ: 50, formula: 'Sn' });
  const thHf = resolveCanonicalMaterialThermalOptics({ primaryZ: 72, formula: 'Hf' });
  assert.equal(thB.metallicity, 0, 'Boron thermal optics metallicity must be 0');
  assert.ok(thB.bandGapEv > 0.5 && thB.visAbsorb > 0.4, `Boron thermal optics must be non-metallic semiconductor (${thB.bandGapEv}, ${thB.visAbsorb})`);
  assert.ok(!/metallic/i.test(thB.meltDesc), `Boron meltDesc must not claim metallic melt: ${thB.meltDesc}`);
  assert.equal(thSn.metallicity, 1, 'Tin thermal optics must be metallic beta-Sn');
  assert.ok(thSn.visAbsorb < 0.15, `Tin thermal optics visAbsorb=${thSn.visAbsorb} must use reconciled beta-Sn reflectance`);
  assert.equal(thHf.metallicity, 1, 'Hafnium thermal optics must not be hijacked by HF compound');
  // Annotated & bare Hf thermal optics must resolve as element Hf; compound HF with primaryZ=9 must not pull F2 melt/density
  const thHfBare = resolveCanonicalMaterialThermalOptics({ formula: 'Hf' });
  const thHfAnnot = resolveCanonicalMaterialThermalOptics({ primaryZ: 72, formula: 'Hf (solid)' });
  const thHFWithZ9 = resolveCanonicalMaterialThermalOptics({ primaryZ: 9, formula: 'HF' });
  assert.equal(thHfBare.metallicity, 1, 'Bare { formula: Hf } thermal optics must resolve as metallic Hf');
  assert.equal(thHfAnnot.metallicity, 1, 'Annotated { primaryZ: 72, formula: Hf (solid) } must resolve as metallic Hf');
  assert.ok(thHFWithZ9.tMeltK > 140 && thHFWithZ9.densityKgM3 < 2000, `HF with primaryZ=9 must not mix F2 bank melt/density (${thHFWithZ9.tMeltK}, ${thHFWithZ9.densityKgM3})`);
  // Bidirectional HF vs Hf PBR isolation + Cu formula-bearing element bundle parity
  const hfCompPbr = derivePbrOpticsFromMaterialBundle(getCompoundBundleFromAtlas('HF'), { fallbackZ: 72 });
  const hfCompPbr2 = resolveCompoundPbrOptics('HF', { fallbackZ: 72 });
  const hfElemPbr = derivePbrOpticsFromMaterialBundle({ family: 'element', atomicNumber: 72, formula: 'Hf' }, { fallbackZ: 72 });
  const cuElemPbr = derivePbrOpticsFromMaterialBundle({ family: 'element', atomicNumber: 29, formula: 'Cu' }, { fallbackZ: 29 });
  assert.equal(hfCompPbr.metallic, 0, 'Compound HF bundle with fallbackZ=72 must stay nonmetallic');
  assert.equal(hfCompPbr2.metallic, 0, 'resolveCompoundPbrOptics(HF, {fallbackZ:72}) must stay nonmetallic');
  assert.equal(hfElemPbr.source, 'foundation-polytope-atlas-spectral-nk', 'Element Hf bundle must use Hf atlas spectral n/k');
  assert.ok(hfElemPbr.kRgb[1] > 4.0, `Element Hf optical k=${hfElemPbr.kRgb[1]} must not be hijacked by HF`);
  assert.equal(cuElemPbr.source, resolveElementPbrOptics(29).source, 'Formula-bearing Cu element bundle must match resolveElementPbrOptics(29)');
  // Lowercase engineering resolver lookups must resolve elements cleanly without Earth-air 0.02896 fallback or cache poisoning
  const engLowerCheck = JSON.parse(execFileSync(
    process.execPath,
    ['--input-type=module', '-e', `
      import { resolveUlgEngineeringMaterial } from './src/runtime/material/ulgEngineeringMaterialResolver.js';
      const hfLow = resolveUlgEngineeringMaterial('hf');
      const hfCap = resolveUlgEngineeringMaterial('Hf');
      const snLow = resolveUlgEngineeringMaterial('sn');
      console.log(JSON.stringify({
        hfLowM: hfLow.molarMassKgMol,
        hfCapM: hfCap.molarMassKgMol,
        hfLowStruct: hfLow.crystalStructure,
        snLowM: snLow.molarMassKgMol
      }));
    `],
    { encoding: 'utf8' }
  ).trim());
  assert.ok(engLowerCheck.hfLowM > 0.17 && Math.abs(engLowerCheck.hfLowM - engLowerCheck.hfCapM) < 1e-6, `Lowercase hf eng molarMass=${engLowerCheck.hfLowM} must match Hf`);
  assert.ok(engLowerCheck.hfLowStruct !== 'molecular-fcc', `Lowercase hf must not pull HF molecular-fcc`);
  assert.ok(engLowerCheck.snLowM > 0.11, `Lowercase sn eng molarMass=${engLowerCheck.snLowM} must not fall back to Earth air`);
  // Uncataloged explicit compounds must never inherit fallbackZ metal/Si optics or poison cache; lowercase compounds keep exact molar mass; parenthesized formulas & Hg thermal optics stay exact!
  const coPbr = resolveCompoundPbrOptics('CO', { fallbackZ: 27 });
  const mgso4Pbr = resolveCompoundPbrOptics('MgSO4', { fallbackZ: 12 });
  const h2so4Pbr = resolveCompoundPbrOptics('H2SO4');
  assert.equal(coPbr.metallic, 0, 'CO with fallbackZ=27 must not hijack Cobalt metal');
  assert.equal(mgso4Pbr.metallic, 0, 'MgSO4 with fallbackZ=12 must not hijack Mg metal');
  assert.ok(h2so4Pbr.nRgb[1] < 2.0, `H2SO4 PBR n=${h2so4Pbr.nRgb[1]} must not inherit Silicon n=3.49`);
  assert.equal(resolveCompoundPbrOptics('CO').metallic, 0, 'CO cache entry must remain nonmetallic');
  const bAnnotPbr = derivePbrOpticsFromMaterialBundle({ family: 'element', atomicNumber: 5, formula: 'B (solid)' });
  const snAnnotPbr = derivePbrOpticsFromMaterialBundle({ family: 'element', atomicNumber: 50, formula: 'Sn (solid)' });
  assert.equal(bAnnotPbr.metallic, 0, 'Annotated B (solid) element bundle must remain reconciled nonmetal');
  assert.ok(snAnnotPbr.metallic > 0.8 && snAnnotPbr.kRgb[1] > 1.5, 'Annotated Sn (solid) element bundle must remain reconciled beta-Sn metal');
  const engCompLower = JSON.parse(execFileSync(
    process.execPath,
    ['--input-type=module', '-e', `
      import { resolveUlgEngineeringMaterial } from './src/runtime/material/ulgEngineeringMaterialResolver.js';
      const mgoLow = resolveUlgEngineeringMaterial('mgo');
      const mgoHi = resolveUlgEngineeringMaterial('MgO');
      const naclLow = resolveUlgEngineeringMaterial('nacl');
      console.log(JSON.stringify({ mgoLow: mgoLow.molarMassKgMol, mgoHi: mgoHi.molarMassKgMol, naclLow: naclLow.molarMassKgMol }));
    `],
    { encoding: 'utf8' }
  ).trim());
  assert.ok(engCompLower.mgoLow > 0.039 && Math.abs(engCompLower.mgoLow - engCompLower.mgoHi) < 1e-6, `Lowercase mgo must not poison MgO molarMass=${engCompLower.mgoLow}`);
  assert.ok(engCompLower.naclLow > 0.057, `Lowercase nacl molarMass=${engCompLower.naclLow} must not fall back to Earth air`);
  const caoh2Stoich = parseFormulaStoichiometry('Ca(OH)2');
  assert.equal(caoh2Stoich.totalAtoms, 5, 'Ca(OH)2 must parse parenthesized group to 5 atoms');
  assert.ok(caoh2Stoich.molarMassU > 73 && caoh2Stoich.molarMassU < 75, `Ca(OH)2 molarMassU=${caoh2Stoich.molarMassU}`);
  assert.equal(resolveCanonicalMaterialThermalOptics({ formula: 'Ca(OH)2' }).metallicity, 0, 'Ca(OH)2 must stay nonmetallic');
  assert.equal(resolveCanonicalMaterialThermalOptics({ primaryZ: 27, formula: 'CO' }).metallicity, 0, 'CO with primaryZ=27 must stay nonmetallic');
  assert.equal(resolveCanonicalMaterialThermalOptics({ primaryZ: 22, formula: 'FeTiO₃' }).metallicity, 0, 'FeTiO3 with primaryZ=22 must stay nonmetallic');
  const thHg = resolveCanonicalMaterialThermalOptics({ primaryZ: 80, formula: 'Hg' });
  assert.ok(thHg.densityKgM3 > 10000 && thHg.tMeltK < 400, `Hg thermal optics must reconcile legacy unbound bank (${thHg.densityKgM3}, ${thHg.tMeltK})`);
  // Preserve molecular nonmetal P/S/Cl/N/F transitions while reconciling unbound metals Cd/Sr/Ce identically across TH & DYN
  assert.ok(resolveCanonicalMaterialThermalOptics({ primaryZ: 15, formula: 'P' }).tMeltK > 280, 'P must remain ambient solid');
  assert.ok(resolveCanonicalMaterialThermalOptics({ primaryZ: 16, formula: 'S' }).tMeltK > 340, 'S must remain ambient solid');
  assert.ok(resolveCanonicalMaterialThermalOptics({ primaryZ: 17, formula: 'Cl' }).tMeltK > 140 && resolveDynamicsMaterial('Cl').meltTempK > 140, 'Cl must keep molecular coexistence');
  assert.ok(resolveCanonicalMaterialThermalOptics({ primaryZ: 48, formula: 'Cd' }).tMeltK < 800, 'Cd legacy-unbound melt must reconcile');
  assert.equal(resolveCanonicalMaterialElectromagnetics('Hf (solid)').key, 'Hf', 'Annotated Hf (solid) EM must stay metallic Hf');
  assert.equal(resolveCanonicalMaterialElectromagnetics('Hf (solid)').isMetal, true);
  // Compound bundle with symbol:'Cu', honest fallback source, Unicode subscripts, and explicit formula override
  const compCuPbr = derivePbrOpticsFromMaterialBundle({ family: 'compound', symbol: 'Cu' });
  assert.equal(compCuPbr.metallic, 0, 'Explicit compound bundle must not hijack conductor optical constants via symbol');
  assert.equal(compCuPbr.source, 'generic-dielectric-fallback', 'Uncataloged compound fallback must report honest source');
  assert.equal(resolveCompoundPbrOptics('Fe₂O₃').source, 'foundation-polytope-atlas-spectral-nk', 'Unicode subscript Fe2O3 must hit atlas');
  assert.equal(derivePbrOpticsFromMaterialBundle({ family: 'element', atomicNumber: 29, formula: 'Cu' }, { formula: 'SiO2' }).metallic, 0, 'Explicit compound formula override must win');
  // Uncataloged lowercase compounds & CaCO3/caco3, KNO3/kno3 cache isolation
  const engUncatCheck = JSON.parse(execFileSync(
    process.execPath,
    ['--input-type=module', '-e', `
      import { resolveUlgEngineeringMaterial } from './src/runtime/material/ulgEngineeringMaterialResolver.js';
      import { resolveDynamicsMaterial } from './src/runtime/sph/materialDynamicsBank.js';
      const h2so4Lo = resolveUlgEngineeringMaterial('h2so4');
      const h2so4Hi = resolveUlgEngineeringMaterial('H2SO4');
      resolveDynamicsMaterial('caco3');
      const caco3Dyn = resolveDynamicsMaterial('CaCO3');
      resolveUlgEngineeringMaterial('caco3');
      const caco3Eng = resolveUlgEngineeringMaterial('CaCO3');
      resolveUlgEngineeringMaterial('kno3');
      const kno3Eng = resolveUlgEngineeringMaterial('KNO3');
      console.log(JSON.stringify({
        h2so4Lo: h2so4Lo.molarMassKgMol,
        h2so4Hi: h2so4Hi.molarMassKgMol,
        caco3DynKey: caco3Dyn.key,
        caco3EngM: caco3Eng.molarMassKgMol,
        kno3EngM: kno3Eng.molarMassKgMol
      }));
    `],
    { encoding: 'utf8' }
  ).trim());
  assert.ok(engUncatCheck.h2so4Lo > 0.097 && Math.abs(engUncatCheck.h2so4Lo - engUncatCheck.h2so4Hi) < 1e-6, 'h2so4 must resolve 0.09807 kg/mol without poisoning H2SO4');
  assert.equal(engUncatCheck.caco3DynKey, 'CaCO3', 'caco3 must not poison CaCO3 dynamics cache');
  assert.ok(engUncatCheck.caco3EngM > 0.099 && engUncatCheck.caco3EngM < 0.102, `caco3 must not poison CaCO3 molar mass (${engUncatCheck.caco3EngM})`);
  assert.ok(engUncatCheck.kno3EngM > 0.100 && engUncatCheck.kno3EngM < 0.103, `kno3 must not poison KNO3 molar mass (${engUncatCheck.kno3EngM})`);
  // Leading-parenthesis formulas, conflicting live bundle overrides, annotated elements & Unicode subscripts, and lowercase/mixed table slot preservation
  const nh4so4 = parseFormulaStoichiometry('(NH4)2SO4');
  assert.equal(nh4so4.totalAtoms, 15, '(NH4)2SO4 must preserve leading parenthesized group to 15 atoms');
  assert.ok(nh4so4.molarMassU > 131.5 && nh4so4.molarMassU < 132.5, `(NH4)2SO4 molarMassU=${nh4so4.molarMassU}`);
  assert.equal(parseFormulaStoichiometry('((NH4)2SO4)').totalAtoms, 15, 'Wrapped ((NH4)2SO4) must unwrap cleanly');
  const cuToSio2 = derivePbrOpticsFromMaterialBundle(getElementRecordFromBank(29).atlas, { formula: 'SiO2' });
  const coToCO = derivePbrOpticsFromMaterialBundle(getElementRecordFromBank(27).atlas, { formula: 'CO' });
  const fe2o3ToSio2 = derivePbrOpticsFromMaterialBundle(getCompoundBundleFromAtlas('Fe2O3'), { formula: 'SiO2' });
  assert.equal(cuToSio2.metallic, 0, 'Cu atlas overridden with formula SiO2 must suppress Cu liveEm');
  assert.ok(Math.abs(cuToSio2.nRgb[1] - 1.676) < 0.02, `Cu->SiO2 override n=${cuToSio2.nRgb[1]}`);
  assert.equal(coToCO.metallic, 0, 'Co atlas overridden with formula CO must suppress Co liveEm');
  assert.ok(Math.abs(fe2o3ToSio2.nRgb[1] - 1.676) < 0.02, `Fe2O3->SiO2 override n=${fe2o3ToSio2.nRgb[1]}`);
  assert.equal(resolveDynamicsMaterial('Hf (solid)').family, 'element', 'Annotated Hf (solid) must resolve as element Hf');
  assert.equal(resolveDynamicsMaterial('Ar (gas)').family, 'element', 'Annotated Ar (gas) must resolve as element Ar');
  assert.equal(resolveDynamicsMaterial('H₂SO₄').key, 'H2SO4', 'Unicode H2SO4 must normalize to H2SO4');
  assert.equal(resolveUlgEngineeringMaterial('Hf (solid)').isMetal, true, 'Annotated Hf (solid) eng must resolve as metallic Hf');
  const casePairTbl = buildDynamicsMaterialGpuTable(['caco3', 'CaCO3']);
  assert.equal(casePairTbl.indexByKey.get('caco3'), 0, 'Explicit lowercase slot 0 must not be overwritten by later mixed-case key');
  assert.equal(casePairTbl.indexByKey.get('CaCO3'), 1, 'Mixed-case slot 1 must remain reachable');
  // Engineering recipe Unicode subscripts & state annotations + NI (gas) guard
  for (const [alias, canon] of [['Nb₃Sn', 'Nb3Sn'], ['UO₂', 'UO2'], ['B₄C', 'B4C'], ['Fe₃O₄', 'Fe3O4'], ['H₂O', 'H2O'], ['Fe (solid)', 'Fe'], ['Cu (solid)', 'Cu'], ['316LN (solid)', '316LN']]) {
    const a = resolveUlgEngineeringMaterial(alias);
    const b = resolveUlgEngineeringMaterial(canon);
    assert.equal(a.name, b.name, `${alias} must match canonical engineering recipe ${canon}`);
    assert.equal(a.rhoSolid, b.rhoSolid, `${alias} rhoSolid must match ${canon}`);
    assert.equal(a.tc0K, b.tc0K, `${alias} tc0K must match ${canon}`);
  }
  assert.equal(resolveUlgEngineeringMaterial('NI (gas)').isMetal, false, 'NI (gas) must not alias Ni metal recipe');
  // buildHybridDynamicsBuffers resolveMatIdx normalization parity with buildDynamicsMaterialGpuTable
  const normTbl = buildDynamicsMaterialGpuTable(['Fe', 'H₂O', 'Hf (solid)', 'HF (gas)', 'Ca(OH)₂', '((NH4)2SO4)']);
  const normBufs = buildHybridDynamicsBuffers({
    materialTable: normTbl,
    rigidBodySpecs: [
      { materialKey: 'H₂O', particles: [{ pos: [0, 0, 0] }] },
      { materialKey: 'Hf (solid)', particles: [{ pos: [1, 0, 0] }] },
      { materialKey: 'HF (gas)', particles: [{ pos: [2, 0, 0] }] },
      { materialKey: 'Ca(OH)₂', particles: [{ pos: [3, 0, 0] }] },
      { materialKey: '(NH₄)₂SO₄', particles: [{ pos: [4, 0, 0] }] }
    ],
    freeFluidParticles: [
      { pos: [5, 0, 0], materialKey: 'H₂O' },
      { pos: [6, 0, 0], materialKey: 'HF (gas)' }
    ]
  });
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((i) => normBufs.localPartData[i * 8 + 6]),
    [1, 2, 3, 4, 5],
    'buildHybridDynamicsBuffers must resolve Unicode/annotated/parenthesized rigid materialKeys'
  );
  assert.deepEqual(
    [normBufs.localPartData[5 * 8 + 6], normBufs.localPartData[6 * 8 + 6]],
    [1, 3],
    'buildHybridDynamicsBuffers must resolve Unicode/annotated freeFluid materialKeys'
  );
  // PBR optics unlabeled element-bundle isolation & compound->element override + unbalanced parens
  const cuAtlasEm = getElementRecordFromBank(29).atlas.electromagnetic;
  const coAtlasEm = getElementRecordFromBank(27).atlas.electromagnetic;
  assert.equal(derivePbrOpticsFromMaterialBundle({ atomicNumber: 29, electromagnetic: cuAtlasEm }, { formula: 'SiO2' }).metallic, 0);
  assert.equal(derivePbrOpticsFromMaterialBundle({ atomicNumber: 27, electromagnetic: coAtlasEm }, { formula: 'CO' }).metallic, 0);
  assert.ok(derivePbrOpticsFromMaterialBundle(getCompoundBundleFromAtlas('HF'), { formula: 'Hf', fallbackZ: 72 }).metallic > 0.85);
  assert.ok(derivePbrOpticsFromMaterialBundle(getCompoundBundleFromAtlas('HF'), { formula: 'Hf' }).metallic > 0.85);
  assert.ok(derivePbrOpticsFromMaterialBundle(getCompoundBundleFromAtlas('SiO2'), { formula: 'Cu', fallbackZ: 29 }).metallic > 0.9);
  assert.equal(normalizeChemicalFormula('((H2O)'), '((H2O)', 'Unbalanced outer paren must not corrupt inner balanced group');
  // Uncataloged heavy/refractory oxides dogfood reconciled Gate 1 element density (no 900 kg/m3 floating ZrO2!)
  assert.ok(resolveDynamicsMaterial('ZrO2').rhoSolid > 3500, `ZrO2 rhoSolid=${resolveDynamicsMaterial('ZrO2').rhoSolid}`);
  assert.ok(resolveDynamicsMaterial('HfO2').rhoSolid > 5500, `HfO2 rhoSolid=${resolveDynamicsMaterial('HfO2').rhoSolid}`);
  assert.ok(resolveDynamicsMaterial('UO2').rhoSolid > 6500, `UO2 rhoSolid=${resolveDynamicsMaterial('UO2').rhoSolid}`);
  // Degenerate null/undefined/NaN/empty/non-scalar inputs must never poison 'fe' cache or misparse NaN/false/true
  const degenCheck = JSON.parse(execFileSync(
    process.execPath,
    ['--input-type=module', '-e', `
      import { resolveDynamicsMaterial } from './src/runtime/sph/materialDynamicsBank.js';
      import { resolveCanonicalMaterialElectromagnetics } from './src/runtime/material/canonicalMaterialLookup.js';
      const n1 = resolveDynamicsMaterial(null);
      const nArr = resolveDynamicsMaterial([]);
      const nBool = resolveDynamicsMaterial(false);
      const n2 = resolveDynamicsMaterial(NaN);
      const fe = resolveDynamicsMaterial('Fe');
      const emNull = resolveCanonicalMaterialElectromagnetics(null);
      const emParen = resolveCanonicalMaterialElectromagnetics('()');
      const emZAnnot = resolveCanonicalMaterialElectromagnetics('26 (solid)');
      console.log(JSON.stringify({
        n1Key: n1.key, n1Metal: n1.isMetal, nArrKey: nArr.key, nArrMetal: nArr.isMetal,
        nBoolKey: nBool.key, n2Key: n2.key, feKey: fe.key, feRho: fe.rhoSolid,
        emNullKey: emNull.key, emNullIsMetal: emNull.isMetal,
        emParenKey: emParen.key, emParenIsMetal: emParen.isMetal,
        emZAnnotKey: emZAnnot.key, emZAnnotIsMetal: emZAnnot.isMetal
      }));
    `],
    { encoding: 'utf8' }
  ).trim());
  assert.equal(degenCheck.n1Key, 'Fe');
  assert.equal(degenCheck.n1Metal, true);
  assert.equal(degenCheck.nArrKey, 'Fe');
  assert.equal(degenCheck.nArrMetal, true);
  assert.equal(degenCheck.nBoolKey, 'Fe');
  assert.equal(degenCheck.n2Key, 'Fe');
  assert.equal(degenCheck.feKey, 'Fe');
  assert.ok(degenCheck.feRho > 7000);
  assert.equal(degenCheck.emNullKey, 'Fe');
  assert.equal(degenCheck.emNullIsMetal, true);
  assert.equal(degenCheck.emParenKey, 'Fe');
  assert.equal(degenCheck.emParenIsMetal, true);
  assert.equal(degenCheck.emZAnnotKey, 'Fe');
  assert.equal(degenCheck.emZAnnotIsMetal, true);
  // Mismatched fallbackZ/primaryZ, nameless/materialKey compound bundles, blank formula override & all-caps non-diatomics
  assert.ok(derivePbrOpticsFromMaterialBundle(null, { formula: 'Cu', fallbackZ: 14 }).metallic > 0.9);
  assert.ok(derivePbrOpticsFromMaterialBundle(getCompoundBundleFromAtlas('HF'), { formula: 'Hf', fallbackZ: 14 }).metallic > 0.85);
  assert.ok(derivePbrOpticsFromMaterialBundle({ family: 'element', formula: 'Cu', electromagnetic: cuAtlasEm }, { fallbackZ: 14 }).metallic > 0.9);
  assert.ok(derivePbrOpticsFromMaterialBundle({ family: 'compound', materialKey: 'HF', electromagnetic: getCompoundBundleFromAtlas('HF').electromagnetic }, { formula: 'Hf' }).metallic > 0.85);
  assert.ok(derivePbrOpticsFromMaterialBundle({ family: 'compound', mechanical: { bulkDftVersion: 2 }, electromagnetic: getCompoundBundleFromAtlas('SiO2').electromagnetic }, { formula: 'Sn' }).metallic > 0.9);
  assert.ok(Math.abs(derivePbrOpticsFromMaterialBundle({ family: 'compound', formula: 'SiO2' }, { formula: '' }).nRgb[1] - 1.676) < 0.02);
  const feAllCaps = resolveDynamicsMaterial('FE');
  assert.equal(feAllCaps.family, 'element', 'All-caps non-diatomic FE must resolve as metallic element Fe');
  assert.equal(feAllCaps.key, 'Fe');
  assert.ok(feAllCaps.metallic > 0.85 && feAllCaps.rhoSolid > 7000);
  // Degenerate seed rejection in GPU LUT, outer-paren whitespace/delimiter normalization, out-of-range string Z,
  // blank bundle.formula fallback, non-string formula override immunity, and family-omitted element bundle reconciliation
  const cleanLut = buildDynamicsMaterialAndReactionTables([false, NaN, {}, 0, -1, 119, Infinity, true, '(   )', '()()', '( ) ( )', ' / ', '0', '-5', '999', '0.5', '999.5', '-5.5', '1e5', '1e+5', '1E+2', '1.5e+2', '+26', '1e2', '26.5', '0x1a', 'H2O']);
  assert.deepEqual(cleanLut.materialTable.materials.map((m) => m.key), ['H2O']);
  assert.equal(getElementRecordFromBank(true), null);
  assert.equal(getElementRecordFromBank([26]), null);
  assert.equal(getElementRecordFromBank('1e2'), null);
  assert.equal(getElementRecordFromBank('26.5'), null);
  assert.equal(getElementRecordFromBank('0x1a'), null);
  assert.equal(normalizeChemicalFormula('(   )'), '');
  assert.equal(normalizeChemicalFormula('()()'), '');
  assert.equal(normalizeChemicalFormula('( ) / H2O'), 'H2O');
  assert.equal(normalizeChemicalFormula('( Fe )'), 'Fe');
  assert.equal(normalizeChemicalFormula(' / H2O'), 'H2O');
  assert.equal(normalizeChemicalFormula(' / '), '');
  assert.equal(normalizeChemicalFormula('1e+5'), '1e+5');
  assert.equal(resolveDynamicsMaterial('0 (solid)').key, 'Fe');
  assert.equal(resolveDynamicsMaterial('1e+5').key, 'Fe');
  assert.equal(resolveCanonicalMaterialElectromagnetics('999').isMetal, true);
  assert.equal(resolveCanonicalMaterialElectromagnetics('1e+5').isMetal, true);
  assert.ok(resolveCanonicalMaterialThermalOptics({ formula: '26 (solid)' }).metallicity > 0.9);
  const thDeg1 = resolveCanonicalMaterialThermalOptics({ primaryZ: 26, formula: '0' });
  const thDeg2 = resolveCanonicalMaterialThermalOptics({ primaryZ: 26, formula: '(   )' });
  const thDeg3 = resolveCanonicalMaterialThermalOptics({ primaryZ: 26, formula: '1e+5' });
  const thDeg4 = resolveCanonicalMaterialThermalOptics({ primaryZ: 26, formula: '+26' });
  assert.ok(thDeg1.metallicity > 0.9 && thDeg1.formula === 'Fe');
  assert.ok(thDeg2.metallicity > 0.9 && thDeg2.formula === 'Fe');
  assert.ok(thDeg3.metallicity > 0.9 && thDeg3.formula === 'Fe');
  assert.ok(thDeg4.metallicity > 0.9 && thDeg4.formula === 'Fe');
  assert.ok(Math.abs(derivePbrOpticsFromMaterialBundle({ family: 'compound', formula: '', materialKey: 'SiO2' }).nRgb[1] - 1.676) < 0.02);
  assert.ok(Math.abs(derivePbrOpticsFromMaterialBundle({ atomicNumber: 999, formula: 'SiO2' }).nRgb[1] - 1.676) < 0.02);
  assert.ok(Math.abs(derivePbrOpticsFromMaterialBundle({ atomicNumber: true, formula: 'SiO2' }).nRgb[1] - 1.676) < 0.02);
  assert.ok(Math.abs(derivePbrOpticsFromMaterialBundle({ formula: '0', materialKey: 'SiO2' }).nRgb[1] - 1.676) < 0.02);
  assert.ok(Math.abs(derivePbrOpticsFromMaterialBundle({ formula: ' / ', materialKey: 'SiO2' }).nRgb[1] - 1.676) < 0.02);
  assert.ok(Math.abs(derivePbrOpticsFromMaterialBundle(getCompoundBundleFromAtlas('SiO2'), { formula: false }).nRgb[1] - 1.676) < 0.02);
  assert.ok(derivePbrOpticsFromMaterialBundle(getElementRecordFromBank(29).atlas, { formula: '0' }).metallic > 0.9);
  assert.equal(derivePbrOpticsFromMaterialBundle({ Z: 29, symbol: 'Cu (solid)' }).source, derivePbrOpticsFromMaterialBundle({ Z: 29 }).source);
  assert.equal(derivePbrOpticsFromMaterialBundle({ Z: 29, symbol: '(   )' }).source, derivePbrOpticsFromMaterialBundle({ Z: 29 }).source);
  assert.equal(resolveElementPbrOptics(true).nRgb[1], resolveElementPbrOptics(14).nRgb[1]);
  assert.equal(resolveCompoundPbrOptics('0').nRgb[1], resolveCompoundPbrOptics('H2O').nRgb[1]);
  // Hill materialKey <-> formula liveEm parity, forceCompound + element bundle Hf->HF isolation, & numeric-Z thermal optics parity
  const liveSio2Bundle = {
    family: 'compound',
    formula: 'SiO2',
    materialKey: 'O2Si',
    electromagnetic: { spectralWavelengthsNm: [460, 550, 650], spectralNRe: [1.55, 1.544, 1.54], spectralKIm: [0, 0, 0] }
  };
  const liveSio2ByHill = resolveCompoundPbrOptics('O2Si', { bundle: liveSio2Bundle });
  assert.equal(liveSio2ByHill.source, 'gate1-electromagnetic-spectral-nk');
  assert.ok(Math.abs(liveSio2ByHill.nRgb[1] - 1.544) < 0.005);
  const liveCuNamed = {
    family: 'element',
    atomicNumber: 29,
    formula: 'Copper',
    symbol: 'Cu',
    electromagnetic: { spectralWavelengthsNm: [460, 550, 650], spectralNRe: [0.5, 0.5, 0.5], spectralKIm: [5.0, 5.0, 5.0] }
  };
  assert.equal(derivePbrOpticsFromMaterialBundle(liveCuNamed, { formula: 'Cu' }).source, 'gate1-electromagnetic-spectral-nk');
  assert.equal(resolveCompoundPbrOptics('', { bundle: getElementRecordFromBank(72).atlas }).source, 'generic-dielectric-fallback');
  assert.equal(resolveCompoundPbrOptics('0', { bundle: getElementRecordFromBank(72).atlas }).source, 'generic-dielectric-fallback');
  const thHNum = resolveCanonicalMaterialThermalOptics({ formula: 1 });
  const thHSym = resolveCanonicalMaterialThermalOptics({ formula: 'H' });
  assert.equal(thHNum.formula, 'H');
  assert.equal(thHNum.irVibBandUm, thHSym.irVibBandUm);
  assert.equal(resolveCanonicalMaterialThermalOptics({ formula: '6' }).irVibBandUm, resolveCanonicalMaterialThermalOptics({ formula: 'C' }).irVibBandUm);
  // Lowercase compound IR parity, Hill materialKey <-> compounds.json/solvent parity, lowercase diatomic forceCompound liveEm & resolveElementPbrOptics bundle isolation
  assert.equal(resolveCanonicalMaterialThermalOptics({ formula: 'h2o' }).irVibBandUm, resolveCanonicalMaterialThermalOptics({ formula: 'H2O' }).irVibBandUm);
  assert.equal(resolveCanonicalMaterialThermalOptics({ formula: 'ch4' }).irVibBandUm, resolveCanonicalMaterialThermalOptics({ formula: 'CH4' }).irVibBandUm);
  assert.equal(resolveCanonicalMaterialThermalOptics({ formula: 'HONa' }).tMeltK, resolveCanonicalMaterialThermalOptics({ formula: 'NaOH' }).tMeltK);
  assert.equal(resolveDynamicsMaterial('HONa').meltTempK, resolveDynamicsMaterial('NaOH').meltTempK);
  assert.equal(resolveDynamicsMaterial('H4C').contactAngleCos, resolveDynamicsMaterial('CH4').contactAngleCos);
  const liveHf = { family: 'compound', formula: 'HF', electromagnetic: { spectralWavelengthsNm: [460, 550, 650], spectralNRe: [1.20, 1.20, 1.20], spectralKIm: [0, 0, 0] } };
  assert.equal(resolveCompoundPbrOptics('hf', { bundle: liveHf }).source, 'gate1-electromagnetic-spectral-nk');
  assert.ok(Math.abs(resolveCompoundPbrOptics('hf', { bundle: liveHf }).nRgb[1] - 1.20) < 0.005);
  assert.ok(resolveElementPbrOptics(29, { bundle: getCompoundBundleFromAtlas('H2O') }).metallic > 0.9);
  assert.ok(resolveElementPbrOptics(72, { bundle: getCompoundBundleFromAtlas('HF') }).metallic > 0.85);
  assert.ok(Math.abs(resolveElementPbrOptics(29, { bundle: getElementRecordFromBank(26).atlas }).nRgb[1] - resolveElementPbrOptics(29).nRgb[1]) < 0.01);
  assert.equal(derivePbrOpticsFromMaterialBundle({ Z: 29, formula: '(   )', mechanical: { bulkDftVersion: 2 }, electromagnetic: cuAtlasEm }, { formula: 'B' }).metallic, 0);
  assert.ok(derivePbrOpticsFromMaterialBundle({ formula: '(   )', materialKey: 'Sn', electromagnetic: getElementRecordFromBank(50).atlas.electromagnetic }).metallic > 0.9);
  assert.ok(derivePbrOpticsFromMaterialBundle({ formula: 'Sn', electromagnetic: getElementRecordFromBank(50).atlas.electromagnetic }).metallic > 0.9);
  assert.equal(derivePbrOpticsFromMaterialBundle({ formula: 'B', electromagnetic: getElementRecordFromBank(5).atlas.electromagnetic }).metallic, 0);
  const v2Cu = { family: 'element', atomicNumber: 29, symbol: 'Cu', mechanical: { bulkDftVersion: 2 }, electromagnetic: cuAtlasEm };
  assert.ok(derivePbrOpticsFromMaterialBundle(v2Cu, { formula: 'Sn' }).metallic > 0.9, 'Conflicting v2 Cu bundle must not suppress beta-Sn reconciliation');
  assert.equal(derivePbrOpticsFromMaterialBundle(v2Cu, { formula: 'B' }).metallic, 0, 'Conflicting v2 Cu bundle must not suppress Boron reconciliation');
  assert.ok(resolveCanonicalMaterialThermalOptics({ formula: 'Hf', primaryZ: 14 }).metallicity > 0.85, 'Mismatched primaryZ must not hijack Hf to HF acid');
  assert.ok(resolveCanonicalMaterialThermalOptics({ formula: 'Cu', primaryZ: 26 }).metallicity > 0.9, 'Mismatched primaryZ must not hijack Cu');
  const pd = resolveDynamicsMaterial('Pd');
  assert.ok(pd.meltTempK > 1200 && pd.meltTempK < 2200, `Pd meltTempK=${pd.meltTempK} must reconcile corrupted bank melt`);
  const snDirect = derivePbrOpticsFromMaterialBundle(getElementRecordFromBank(50).atlas, { fallbackZ: 50 });
  const snResolved = resolveElementPbrOptics(50);
  assert.equal(snDirect.metallic, snResolved.metallic, 'Direct atlas Sn PBR call must match resolveElementPbrOptics(50)');
  assert.ok(snDirect.kRgb[1] > 1.5, `Direct atlas Sn optical k=${snDirect.kRgb[1]} must be metallic`);
});

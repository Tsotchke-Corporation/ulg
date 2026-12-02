import assert from 'node:assert/strict';
import test from 'node:test';

import {
  SNCF_242A1_SPECS,
  ULG_LOCOMOTIVE_242A1_SCHEMA,
  buildLocomotiveBoilerDynamicsSpec,
  buildLocomotiveGate2Tables,
  buildLocomotiveParticlesBuffer,
  registerLocomotive242A1Closure,
  registerLocomotive242A1Module,
  resolveLocomotiveMaterialBank,
  waterLatentHeatJPerKg,
  waterSaturationPressureBar,
  waterSaturationTempK
} from '../src/runtime/steam/locomotive242A1Gpu.js';
import {
  LOCO_242A1_AXLES,
  buildLocomotive242A1Mesh
} from '../src/demos/ulgLocomotiveRenderer.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';

test('SNCF 242 A 1 historical engineering specifications & Gate 1-2 all-materials bank', () => {
  assert.ok(SNCF_242A1_SPECS.designation.includes('SNCF 242 A 1'));
  assert.equal(SNCF_242A1_SPECS.boilerPressureMaxBar, 20.0);
  assert.equal(SNCF_242A1_SPECS.grateAreaM2, 5.0);
  assert.equal(SNCF_242A1_SPECS.drivingWheelDiaM, 1.95);
  assert.equal(SNCF_242A1_SPECS.hpBoreM, 0.60);
  assert.equal(SNCF_242A1_SPECS.hpStrokeM, 0.72);
  assert.equal(SNCF_242A1_SPECS.lpBoreM, 0.68);
  assert.equal(SNCF_242A1_SPECS.lpStrokeM, 0.76);
  assert.equal(SNCF_242A1_SPECS.locoMassKg, 148_000);
  assert.equal(SNCF_242A1_SPECS.adhesiveMassKg, 84_000);

  const bank = resolveLocomotiveMaterialBank();
  assert.equal(bank.length, 6, 'Must resolve all 6 real locomotive materials (Fe, Cu, C, Ni, Sn, H2O)');
  assert.deepEqual(bank.map((m) => m.symbol), ['Fe', 'Cu', 'C', 'Ni', 'Sn', 'H2O']);
  for (const row of bank) {
    assert.ok(Number.isFinite(row.rhoSolid) && row.rhoSolid > 500, `${row.symbol} rhoSolid valid`);
    assert.ok(Number.isFinite(row.cpJkgK) && row.cpJkgK > 100, `${row.symbol} cpJkgK valid`);
    assert.ok(Number.isFinite(row.kTherm) && row.kTherm > 0.1, `${row.symbol} kTherm valid`);
    assert.ok(Number.isFinite(row.meltTempK) && row.meltTempK > 250, `${row.symbol} meltTempK valid`);
  }
});

test('IAPWS water/steam saturation thermodynamics match boiling at 1 atm and 20 bar gauge', () => {
  const t1atm = waterSaturationTempK(1.01325);
  assert.ok(Math.abs(t1atm - 373.15) < 1.5, `1 atm boiling point must be ~373.15 K, got ${t1atm}`);

  const t20bar = waterSaturationTempK(21.01325);
  assert.ok(t20bar > 485 && t20bar < 492, `20 bar gauge boiling point must be ~488 K (215 C), got ${t20bar}`);

  const pRoundTrip = waterSaturationPressureBar(t20bar);
  assert.ok(Math.abs(pRoundTrip - 21.01325) < 0.8, `Saturation pressure inverse must match 21.01 bar, got ${pRoundTrip}`);

  const hFg1 = waterLatentHeatJPerKg(1.01325);
  const hFg20 = waterLatentHeatJPerKg(21.01325);
  assert.ok(hFg1 > 2.20e6 && hFg1 < 2.32e6, `1 atm h_fg ~2.26 MJ/kg, got ${hFg1}`);
  assert.ok(hFg20 < hFg1 && hFg20 > 1.75e6, `20 bar h_fg decreases with pressure toward critical point, got ${hFg20}`);
});

test('SNCF 242 A 1 ULG-derived physical constants, slider-crank geometry & retired CPU mirrors', async () => {
  const mech = await import('../src/runtime/steam/locomotiveMechanicsXpbd.js');
  assert.equal(mech.LOCO_CYL_SPECS.length, 3, 'Must define 3 physical cylinders (LP-Right, LP-Left, HP-Inner)');
  assert.equal(mech.LOCO_CYL_SPECS[2].xMain, -0.70, 'Inside HP must drive Axle 2 at x = -0.70 m');
  assert.equal(mech.LOCO_CYL_SPECS[2].xCrossCenter, 2.35, 'Inside HP crosshead must center at x = 2.35 m');
  assert.ok(mech.ULG_DERIVED_CROSSHEAD_MASS_KG > 150 && mech.ULG_DERIVED_DRIVERS_INERTIA_KG_M2 > 1500);
  assert.ok(mech.ULG_STEAM_R_J_KGK > 455 && mech.ULG_STEAM_R_J_KGK < 468);
  assert.equal(typeof mech.createLocomotiveXpbdMechanics, 'undefined', 'Production CPU XPBD mirror must be retired (GPU-native only!)');
});

test('3D locomotive cutaway geometry, 12-axle wheel layout, GPU particle & structural element builders', () => {
  assert.equal(LOCO_242A1_AXLES.length, 12, '4-8-4 locomotive + 4-axle 34 A 1 tender = 12 axles (24 wheels)');
  const drivers = LOCO_242A1_AXLES.filter((a) => a[3] === 1);
  assert.equal(drivers.length, 4, 'Must have 4 coupled 1,950 mm driving axles');
  for (const d of drivers) {
    assert.equal(d[1], 0.975);
  }

  const cutMesh = buildLocomotive242A1Mesh(0.72);
  const fullMesh = buildLocomotive242A1Mesh(0.0);
  assert.ok(cutMesh.indexCount > 15_000 && cutMesh.vertices.length > 30_000, 'Detailed 3D locomotive + tender + track mesh');
  assert.ok(fullMesh.indexCount > cutMesh.indexCount, 'Full exterior shell adds starboard running board, cab side & smoke deflector');

  const parts = buildLocomotiveParticlesBuffer({ particleCount: 8192 });
  assert.equal(parts.length, 8192 * 12);
  const speciesSeen = new Set();
  for (let i = 0; i < 8192; i += 1) {
    speciesSeen.add(Math.round(parts[i * 12 + 7]));
  }
  assert.deepEqual([...speciesSeen].sort((a, b) => a - b), [0, 1, 2, 3, 4], 'All 5 multiphase populations initialized (coal, flue, water, steam, sparks)');

  // Verify ULG Gate 2 FULL Multi-Species Bituminous Coal Pyrolysis & Complex Exhaust Network!
  const gate2 = buildLocomotiveGate2Tables();
  assert.equal(gate2.reactionTable.reactionCount, 8, 'Gate 2 table must compile all 8 bituminous coal combustion/Boudouard/SO2/NOx pathways');
  const eqSet = new Set(gate2.reactionTable.reactions.map((r) => r.equation));
  for (const reqEq of [
    'C + O2 -> CO2',
    'C + CO2 -> 2 CO',
    '2 CO + O2 -> 2 CO2',
    'CH4 + 2 O2 -> CO2 + 2 H2O',
    '2 H2 + O2 -> 2 H2O',
    'S + O2 -> SO2',
    'N2 + O2 -> 2 NO',
    '2 NO + O2 -> 2 NO2'
  ]) {
    assert.ok(eqSet.has(reqEq), `Gate 2 firebox must include canonical pathway "${reqEq}" (got: ${[...eqSet].join(', ')})`);
  }
  // Ensure CO and NO resolve as molecular gases (NOT Cobalt Z=27 or Nobelium Z=102!)
  const coMat = gate2.materialTable.materials[gate2.indices.CO];
  const noMat = gate2.materialTable.materials[gate2.indices.NO];
  const so2Mat = gate2.materialTable.materials[gate2.indices.SO2];
  assert.ok(coMat.boilTempK < 180 && coMat.meltTempK < 140, `CO must resolve as Carbon Monoxide gas, not Cobalt (Tb=${coMat.boilTempK})`);
  assert.ok(noMat.boilTempK < 200 && noMat.meltTempK < 160, `NO must resolve as Nitric Oxide gas, not Nobelium (Tb=${noMat.boilTempK})`);
  assert.ok(so2Mat.boilTempK < 320, `SO2 must resolve as Sulfur Dioxide gas, not ceramic rock (Tb=${so2Mat.boilTempK})`);
  const cO2Rxn = gate2.reactionTable.reactions.find((r) => r.equation === 'C + O2 -> CO2');
  assert.equal(cO2Rxn.activationTempK, 720);
  assert.ok(Math.abs(cO2Rxn.enthalpyKJPerEq - (-393.5)) < 1.0, `C+O2->CO2 must use exact NIST -393.5 kJ/mol (got ${cO2Rxn.enthalpyKJPerEq})`);
  const boudouardRxn = gate2.reactionTable.reactions.find((r) => r.equation === 'C + CO2 -> 2 CO');
  assert.equal(boudouardRxn.endothermic, true, 'Boudouard C + CO2 -> 2 CO must be endothermic');

  const dynSpec = buildLocomotiveBoilerDynamicsSpec({ initialFireboxTempK: 1520, initialBoilerBar: 19.6 });
  assert.equal(dynSpec.rigidBodySpecs.length, 2, 'Static Copper firebox crown & Nickel-Steel firetubes');
  assert.equal(dynSpec.rigidBodySpecs[0].isStatic, true);
  assert.equal(dynSpec.rigidBodySpecs[0].materialKey, 'Cu');
  assert.equal(dynSpec.rigidBodySpecs[1].materialKey, 'Fe');
  assert.ok(dynSpec.counts.coal >= 250 && dynSpec.counts.o2 >= 250 && dynSpec.counts.water >= 600);
});

test('Locomotive registers cleanly on ULG SimulationModuleRegistry & ClosureRegistry', async () => {
  const modReg = createSimulationModuleRegistry();
  const desc = registerLocomotive242A1Module(modReg);
  assert.ok(desc, 'Must register chapelon-242a1-coal-steam-gpu@1');
  assert.ok(modReg.hasModule('chapelon-242a1-coal-steam-gpu@1'));

  const cacheMap = new Map();
  let seq = 0;
  const cloReg = new ClosureRegistry({
    artifactCache: {
      async put(a) { seq += 1; const u = `test://loco/${seq}`; cacheMap.set(u, a); return u; },
      async get(u) { return cacheMap.get(u) ?? null; },
      async has(u) { return cacheMap.has(u); }
    }
  });
  const stored = await registerLocomotive242A1Closure(cloReg);
  assert.ok(stored, 'Must store coal-water-steam closure artifact');
  const artifact = cacheMap.get(stored.artifactUri) || [...cacheMap.values()][0];
  assert.ok(artifact, 'Artifact must be persisted in cache');
  assert.equal(artifact.properties?.schema, ULG_LOCOMOTIVE_242A1_SCHEMA);
});

test('Star Spec Anti-Cheat: Physics-driven 2-Way XPBD + 100% GPU Kinetic Steam-Piston Architecture Audit', async () => {
  const fs = await import('node:fs');
  const { buildCylSteamParticlesBuffer } = await import('../src/runtime/steam/locomotiveSteamXpbdGpu.js');

  // 1. Source audit: ZERO shader kinematics, ZERO CPU mech step or mirror, ZERO analytical crank torque, ZERO shadow shell, ZERO fake cylinder teleports!
  const rendSrc = fs.readFileSync(new URL('../src/demos/ulgLocomotiveRenderer.js', import.meta.url), 'utf8');
  assert.ok(rendSrc.includes('var<storage, read> mech_bodies: array<vec4<f32>>'), 'vs_loco must read live XPBD mech_bodies storage buffer');
  assert.ok(rendSrc.includes('var<storage, read> cyl_parts: array<CylSteamPart>'), 'vs_cyl_steam must render live GPU kinetic cylinder steam particles');
  assert.ok(!rendSrc.includes('solve_walschaerts_pins'), 'vs_loco must NOT compute kinematic Walschaerts animation in shader');

  const locoGpuSrc = fs.readFileSync(new URL('../src/runtime/steam/locomotive242A1Gpu.js', import.meta.url), 'utf8');
  assert.ok(!locoGpuSrc.includes('sin(crank * 3.0)'), 'locomotive242A1Gpu must NOT contain sin(crank * 3.0) chuff fake');
  assert.ok(!locoGpuSrc.includes('ceilingTempK: 530'), 'locomotive242A1Gpu must NOT contain hidden 530 K ceiling heater');
  assert.ok(locoGpuSrc.includes('createLocomotiveSteamXpbdGpuSession'), 'locomotive242A1Gpu must drive drivetrain via 100% GPU kinetic steam + 2-way XPBD');
  assert.ok(!locoGpuSrc.includes('xpbdMech.step('), 'locomotive242A1Gpu must NOT step mechanics on JS CPU');
  assert.ok(!locoGpuSrc.includes('writeBuffer(mechBodiesBuf'), 'locomotive242A1Gpu must NOT upload CPU mechBodiesBuf every frame');
  assert.ok(!locoGpuSrc.includes('if (is_cyl)'), 'LOCO_PARTICLES_COMPUTE_WGSL must NOT teleport fake cylinder steam particles');
  assert.ok(!locoGpuSrc.includes('LOCO_MATERIALS_COMPUTE_WGSL'), 'Legacy shadow shell LOCO_MATERIALS_COMPUTE_WGSL must be retired');
  assert.ok(!locoGpuSrc.includes('Math.min(22.2'), 'Host 22.2 bar boiler pressure clamp must be retired');
  assert.ok(!locoGpuSrc.includes('evaluateCompound242A1Power'), 'CPU analytical evaluateCompound242A1Power mirror must be retired');

  const xpbdCpuSrc = fs.readFileSync(new URL('../src/runtime/steam/locomotiveMechanicsXpbd.js', import.meta.url), 'utf8');
  const xpbdGpuSrc = fs.readFileSync(new URL('../src/runtime/steam/locomotiveSteamXpbdGpu.js', import.meta.url), 'utf8');
  assert.ok(!xpbdCpuSrc.includes('createLocomotiveXpbdMechanics'), 'Production CPU XPBD mirror must be retired');
  assert.ok(!xpbdGpuSrc.includes('fPistonN * leverArmM'), 'locomotiveSteamXpbdGpu must use 2-way XPBD rod constraints, NOT analytical crank torque');
  assert.ok(!xpbdGpuSrc.includes('@workgroup_size(1)'), 'locomotiveSteamXpbdGpu must have ZERO @workgroup_size(1) serial bottlenecks');
  assert.ok(xpbdGpuSrc.includes('@binding(5) var<storage, read> boiler_man'), 'step_xpbd_drivetrain must bind live GPU boiler_man directly');
  assert.ok(!xpbdGpuSrc.includes('abs(xst.core0.z) < 5.5'), 'Secret < 5.5 m/s auto-starting-valve bleed must be removed');

  // Verify kinetic 3D steam particle buffer builder
  const builtCyl = buildCylSteamParticlesBuffer({ particleCount: 9216, initialBoilerBar: 20.0 });
  assert.equal(builtCyl.totalCount, 9216);
  assert.equal(builtCyl.nPerCh, 1536);
  assert.ok(builtCyl.data.every(Number.isFinite), 'All initial 3D kinetic cylinder steam particles must be finite');
});

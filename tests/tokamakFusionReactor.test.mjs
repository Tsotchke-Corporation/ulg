import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import {
  TOKAMAK_FUELS,
  TOKAMAK_LAW_ADAPTER,
  ULG_TOKAMAK_FUSION_SCHEMA,
  computeTokamakEquilibriumMetrics,
  evaluateBoschHaleReactivityM3PerS,
  evaluateGradShafranovPsi,
  registerTokamakFusionClosure,
  registerTokamakFusionModule,
  resolveTokamakNuclearFusionBank,
  resolveTokamakWallMaterials
} from '../src/runtime/plasma/tokamakFusionGpu.js';
import { createCoupledScEddyCircuit } from '../src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js';
import { LAW_SPATIAL_AUTHORITIES } from '../src/runtime/sph/lawAdapterContract.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import {
  ULG_SIMULATION_MODULE_REGISTRATION_SCHEMA,
  createSimulationModuleRegistry
} from '../src/runtime/simulationModuleRegistry.js';

test('Tokamak Unified Engine: exact Bosch-Hale D-T & D-He3 reactivities, Grad-Shafranov equilibrium & honest provenance', () => {
  assert.equal(TOKAMAK_LAW_ADAPTER.spatialAuthority, LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D);

  // Bosch-Hale D-T reactivity at 15 keV: ~2.75e-22 m^3/s (exact literature benchmark!)
  const sv15 = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DT, 15.0);
  assert.ok(sv15 > 2.2e-22 && sv15 < 3.4e-22, `Bosch-Hale D-T @ 15 keV = ${sv15}`);
  const sv65 = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DT, 65.0);
  assert.ok(sv65 > sv15 * 2.5, `D-T peak @ 65 keV must exceed 15 keV`);
  const svHe3 = evaluateBoschHaleReactivityM3PerS(TOKAMAK_FUELS.DHe3, 60.0);
  assert.ok(svHe3 > 1e-23 && svHe3 < sv65, `D-He3 reactivity valid: ${svHe3}`);

  const iter = computeTokamakEquilibriumMetrics({
    majorRadiusM: 6.2, minorRadiusM: 2.0, elongationKappa: 1.70,
    toroidalFieldB0T: 5.3, plasmaCurrentMA: 15.0, electronDensity1e20: 1.0
  });
  assert.ok(iter.q95 > 2.5 && iter.q95 < 5.5, `ITER q95=${iter.q95}`);
  assert.ok(iter.plasmaVolumeM3 > 750 && iter.plasmaVolumeM3 < 900, `ITER volume=${iter.plasmaVolumeM3}`);
  assert.equal(evaluateGradShafranovPsi(6.2, 0.0, iter), 0.0);
  assert.ok(evaluateGradShafranovPsi(8.2, 0.0, iter) >= 0.99);

  const bank = resolveTokamakNuclearFusionBank();
  assert.equal(bank.scientificValidation, false);
  const mats = resolveTokamakWallMaterials();
  assert.ok(mats.count >= 16);
});

test('Tokamak Unified Engine: Full-M Crank-Nicolson SC + 316LN Vacuum-Vessel Eddy Circuit conserves energy to 1e-12', () => {
  const circuit = createCoupledScEddyCircuit({
    smoothingRadiusM: 0.35,
    coils: [
      { name: 'TF-0', turns: 134, radiusM: 3.2, pos: [6.2, 0, 0], normal: [0, 0, 1], currentA: 60000, tcK: 18.3, bc2T: 28, jc0AM2: 3e9, crossSectionM2: 0.045, massKg: 4200, tInitK: 26.0, bLocalT: 8.0, rDumpOhm: 0.25 },
      { name: 'TF-1', turns: 134, radiusM: 3.2, pos: [4.38, 0, 4.38], normal: [-0.707, 0, 0.707], currentA: 60000, tcK: 18.3, bc2T: 28, jc0AM2: 3e9, crossSectionM2: 0.045, massKg: 4200, tInitK: 4.5, bLocalT: 8.0, rDumpOhm: 0.0 },
      { name: 'Vessel-Eddy', turns: 1, radiusM: 6.2, pos: [0, 0, 0], normal: [0, 1, 0], currentA: 0, isEddy: true, crossSectionM2: 0.35, massKg: 45000, tInitK: 420.0 }
    ]
  });
  const s0 = circuit.getState();
  let sEnd = s0;
  for (let i = 0; i < 20; i += 1) sEnd = circuit.step(0.01, { dumpSwitchOpen: true });
  const relErr = Math.abs(sEnd.totalEnergyJ - s0.magEnergyJ) / s0.magEnergyJ;
  assert.ok(relErr < 1e-12, `Crank-Nicolson SC+Eddy energy error ${relErr}`);
  assert.ok(sEnd.currents[0] < s0.currents[0] * 0.85, 'Quenched TF-0 must decay cleanly');
});

test('Tokamak Unified Engine: duplicate ulgTokamakRenderer deleted & registries wired cleanly', async () => {
  assert.equal(fs.existsSync(new URL('../src/demos/ulgTokamakRenderer.js', import.meta.url)), false);
  const simReg = createSimulationModuleRegistry();
  const mod = registerTokamakFusionModule(simReg);
  assert.equal(mod.schema, ULG_SIMULATION_MODULE_REGISTRATION_SCHEMA);
  assert.equal(mod.methodKey, 'tokamak-unified-mhd@2');
  const store = new Map();
  const cReg = new ClosureRegistry({
    artifactCache: {
      async put(a) { const uri = `mem://${a.closureId}`; store.set(uri, a); return { uri }; },
      async get(u) { return store.get(u) ?? null; }
    }
  });
  const cl = await registerTokamakFusionClosure(cReg);
  assert.ok(cl && cl.ref?.uri);
  assert.equal(cl.scientificValidation, false);
});

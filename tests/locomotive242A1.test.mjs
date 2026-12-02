import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

import {
  LOCOMOTIVE_LAW_ADAPTER,
  SNCF_242A1_SPECS,
  ULG_LOCOMOTIVE_242A1_SCHEMA,
  registerLocomotive242A1Closure,
  registerLocomotive242A1Module,
  resolveLocomotiveMaterialBank,
  waterLatentHeatJPerKg,
  waterSaturationPressureBar,
  waterSaturationTempK
} from '../src/runtime/steam/locomotive242A1Gpu.js';
import {
  ULG_LOCOMOTIVE_RENDERER_SCHEMA,
  LOCOMOTIVE_PBR_MATERIAL_IDS
} from '../src/demos/ulgLocomotiveRenderer.js';
import {
  buildCylinderShellSpec,
  buildFlatPlateShellSpec,
  compileUnifiedShellAssembly,
  mergeShellSpecs
} from '../src/runtime/unified/operators/unifiedStructuralFsiGpu.js';
import { UNIFIED_SOLID_NODE_BYTES, UNIFIED_SHELL_ELEM_BYTES } from '../src/runtime/unified/unifiedAbi.js';
import { LAW_SPATIAL_AUTHORITIES } from '../src/runtime/sph/lawAdapterContract.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';
import {
  ULG_SIMULATION_MODULE_REGISTRATION_SCHEMA,
  createSimulationModuleRegistry
} from '../src/runtime/simulationModuleRegistry.js';

test('SNCF 242 A 1 Unified Locomotive: exact IAPWS-97 steam saturation & inverse consistency', () => {
  assert.equal(LOCOMOTIVE_LAW_ADAPTER.spatialAuthority, LAW_SPATIAL_AUTHORITIES.UNIFIED_ACTIVE_GRID_3D);
  assert.equal(SNCF_242A1_SPECS.timbreGaugeBar, 20.0);
  assert.equal(SNCF_242A1_SPECS.boilerRadiusM, 0.94);
  assert.equal(SNCF_242A1_SPECS.boilerWallThicknessM, 0.022);

  // Check exact IAPWS-97 / Antoine consistency at 1 atm, 20 bar, and 70 bar
  const t1 = waterSaturationTempK(1.01325);
  assert.ok(Math.abs(t1 - 373.15) < 0.25, `1 atm T_sat=${t1}`);
  const t20 = waterSaturationTempK(21.01325);
  assert.ok(Math.abs(t20 - 488.0) < 1.5, `20 bar gauge T_sat=${t20}`);
  const pBack = waterSaturationPressureBar(t20);
  assert.ok(Math.abs(pBack - 21.01325) < 0.05, `Inverse P_sat(T_sat(21 bar))=${pBack}`);
  const hfg1 = waterLatentHeatJPerKg(1.01325);
  assert.ok(Math.abs(hfg1 - 2.257e6) < 3e4, `1 atm h_fg=${hfg1}`);
});

test('SNCF 242 A 1 Unified Locomotive: locking-free Fe97Ni3 boiler barrel + Cu crown Kirchhoff-Love shell compilation', () => {
  const barrel = buildCylinderShellSpec({
    center: [0.4, 3.15, 0], axis: 'x', radiusM: 0.94, lengthM: 5.37,
    thicknessM: 0.022, nAxial: 14, nTheta: 20, matId: 'Fe97Ni3'
  });
  const crown = buildFlatPlateShellSpec({
    center: [-3.3, 3.03, 0], widthX: 2.1, widthZ: 1.5, thicknessM: 0.015,
    nx: 8, nz: 6, matId: 'Cu'
  });
  const compiled = compileUnifiedShellAssembly(mergeShellSpecs([barrel, crown]));
  assert.equal(compiled.nodesInit.byteLength, compiled.nodeCount * UNIFIED_SOLID_NODE_BYTES);
  assert.equal(compiled.elemsInit.byteLength, compiled.elemCount * UNIFIED_SHELL_ELEM_BYTES);
  // Real 22 mm steel barrel (2*pi*0.94*5.37*0.022*7870 ≈ 5,490 kg) + 15 mm Cu crown (~423 kg) ≈ 5,913 kg!
  assert.ok(compiled.totalMassKg > 5200 && compiled.totalMassKg < 6600, `Expected real boiler+crown mass ~5,900 kg, got ${compiled.totalMassKg}`);
  assert.ok(compiled.totalAreaM2 > 33 && compiled.totalAreaM2 < 38, `Expected real boiler+crown area ~34.9 m^2, got ${compiled.totalAreaM2}`);
});

test('SNCF 242 A 1 Unified Locomotive: material bank, renderer single-ABI wiring & registry contracts', async () => {
  const bank = resolveLocomotiveMaterialBank();
  assert.ok(bank.count >= 16);
  assert.ok(LOCOMOTIVE_PBR_MATERIAL_IDS.every((id) => Number.isInteger(bank.ids[id])));
  assert.equal(ULG_LOCOMOTIVE_RENDERER_SCHEMA, 'ulg.unified.locomotive-renderer.v2');

  const rendSrc = fs.readFileSync(new URL('../src/demos/ulgLocomotiveRenderer.js', import.meta.url), 'utf8');
  assert.ok(rendSrc.includes('createUnifiedWorldRenderer'), 'Locomotive renderer must route directly to canonical unifiedWorldRenderer');
  assert.ok(!rendSrc.includes('machineSolidRenderWgsl'), 'Locomotive renderer must not import legacy CAD-skinner');

  const simReg = createSimulationModuleRegistry();
  const mod = registerLocomotive242A1Module(simReg);
  assert.ok(mod);
  assert.equal(mod.schema, ULG_SIMULATION_MODULE_REGISTRATION_SCHEMA);
  assert.equal(mod.methodKey, 'chapelon-242a1-unified@2');

  const store = new Map();
  const closureReg = new ClosureRegistry({
    artifactCache: {
      async put(a) { const uri = `mem://${a.closureId}`; store.set(uri, a); return { uri }; },
      async get(u) { return store.get(u) ?? null; }
    }
  });
  const cl = await registerLocomotive242A1Closure(closureReg);
  assert.ok(cl && cl.ref?.uri);
  assert.equal(cl.scientificValidation, false);
});

import test from 'node:test';
import assert from 'node:assert/strict';

import {
  SOLID_REGIMES,
  ULG_MACHINE_SOLID_ASSEMBLY_SCHEMA,
  bindSurfaceMeshToSolidCells,
  compileMachineSolidAssembly,
  registerMachineSolidAssemblyClosure,
  registerMachineSolidAssemblyModule
} from '../src/runtime/solid/machineSolidAssemblyCompiler.js';
import { createSimulationModuleRegistry } from '../src/runtime/simulationModuleRegistry.js';
import { ClosureRegistry } from '../src/runtime/ClosureRegistry.js';

test('Unified Machine Solid Compiler builds valid bonded multi-material 3D assemblies for all 6 machines', () => {
  for (const facility of ['tokamak', 'stellarator', 'accelerator', 'rbmk', 'msr', 'locomotive']) {
    const a = compileMachineSolidAssembly({ facility });
    assert.equal(a.schema, ULG_MACHINE_SOLID_ASSEMBLY_SCHEMA);
    assert.ok(a.cellCount >= 300, `${facility} must have >= 300 solid cells, got ${a.cellCount}`);
    assert.equal(a.restBytes.byteLength, a.cellCount * 64);
    assert.equal(a.stateData.length, a.cellCount * 16);

    // Every machine must contain cohesive neighbor bonds AND valid ULG material indices
    let bondedCells = 0;
    const matIds = new Set();
    for (let i = 0; i < a.cellCount; i += 1) {
      const o = i * 16;
      const matIdx = a.restU32[o + 12];
      assert.ok(matIdx < a.matTable.count, `${facility} cell ${i} invalid matIdx ${matIdx}`);
      matIds.add(matIdx);
      if (a.restU32[o + 8] !== 0xffffffff) bondedCells += 1;
      assert.equal(a.stateData[o + 12], SOLID_REGIMES.SOLID);
    }
    assert.ok(bondedCells > a.cellCount * 0.9, `${facility} must form cohesive bonded solid lattice (${bondedCells}/${a.cellCount})`);
    assert.ok(matIds.size >= 2, `${facility} must be truly multi-material (>=2 ULG materials), got ${matIds.size}`);
  }
});

test('SOL-4 bindSurfaceMeshToSolidCells binds surface vertices to nearest role-matched solid cells', () => {
  const a = compileMachineSolidAssembly({ facility: 'tokamak', geom: { R0: 6.2, a: 2.0, kappa: 1.7, delta: 0.33 } });
  // Construct 2 test vertices: one on Tungsten divertor (matTag=3), one on TF coil (matTag=0)
  const verts = new Float32Array([
    5.64, -4.0, 0.0, 0, 1, 0, 3, 1.0,
    9.40, 0.0, 0.0, 1, 0, 0, 0, 0.0
  ]);
  const map = bindSurfaceMeshToSolidCells(verts, a, { roleMap: { 0: 0, 1: 1, 2: 2, 3: 3 } });
  assert.equal(map.length, 2);
  assert.equal(a.restU32[map[0] * 16 + 13], 3, 'Divertor vertex must bind to Role 3 Tungsten cell');
  assert.equal(a.restU32[map[1] * 16 + 13], 0, 'TF coil vertex must bind to Role 0 coil cell');
});

test('Unified Machine Solid module and closure register cleanly on ULG registries', async () => {
  const modReg = createSimulationModuleRegistry();
  const desc = registerMachineSolidAssemblyModule(modReg);
  assert.ok(desc);
  assert.equal(modReg.hasModule('machine-solid-assembly-gpu@1'), true);

  const store = new Map();
  const clReg = new ClosureRegistry({
    artifactCache: {
      async put(a) { const u = `test://${a.closureId}`; store.set(u, a); return u; },
      async get(u) { return store.get(u) ?? null; },
      async has(u) { return store.has(u); }
    }
  });
  const stored = await registerMachineSolidAssemblyClosure(clReg);
  assert.ok(stored);
});

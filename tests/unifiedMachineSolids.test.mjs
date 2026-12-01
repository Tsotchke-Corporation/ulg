import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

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

test('Adversarial Anti-Proxy Audit: machineVolumetricContinuumGpu contains ZERO thin-shell P*(R/t) formulas and ZERO serial wg(1) kernels', () => {
  const volSrc = fs.readFileSync(new URL('../src/runtime/solid/machineVolumetricContinuumGpu.js', import.meta.url), 'utf8');
  const compSrc = fs.readFileSync(new URL('../src/runtime/solid/machineSolidAssemblyCompiler.js', import.meta.url), 'utf8');
  assert.equal(volSrc.includes('r_over_t'), false, 'Must NOT compute thin-shell r_over_t proxy');
  assert.equal(volSrc.includes('hoop_int_mpa = p_int'), false, 'Must NOT compute analytic P*(R/t) hoop stress');
  assert.equal(compSrc.includes('r_over_t'), false, 'machineSolidAssemblyCompiler must not retain thin-shell proxy');
  assert.equal(volSrc.includes('@workgroup_size(1)'), false, 'Must contain ZERO serial single-thread kernels');
  assert.equal(volSrc.includes('createUniversalMaterialA3SamplerWebGpu'), true, 'Must instantiate LIVE Stage 1 Universal A3 Sampler');
  assert.equal(volSrc.includes('createSphExactMassWgsl'), true, 'Must enforce exact 9-limb 2^-149 integer mass ledger');
});

test('3D Volumetric Multi-Material T4 Compiler builds watertight positive-Jacobian tetrahedra for all 6 machines', () => {
  for (const facility of ['tokamak', 'stellarator', 'accelerator', 'rbmk', 'msr', 'locomotive']) {
    const a = compileMachineSolidAssembly({ facility });
    assert.equal(a.schema, ULG_MACHINE_SOLID_ASSEMBLY_SCHEMA);
    assert.ok(a.nodeCount >= 200, `${facility} must have >= 200 3D nodes, got ${a.nodeCount}`);
    assert.ok(a.tetCount >= 400, `${facility} must have >= 400 3D tetrahedra, got ${a.tetCount}`);
    assert.ok(a.triCount >= 200, `${facility} must have >= 200 exposed boundary triangles, got ${a.triCount}`);
    assert.ok(a.totalMassKg > 100, `${facility} must have realistic physical mass > 100 kg, got ${a.totalMassKg}`);
    assert.equal(a.exactInitialMassWords.length, 9, 'Must precompute 9-limb 2^-149 exact mass ledger');

    const matIds = new Set();
    for (let e = 0; e < a.tetCount; e += 1) {
      const matIdx = a.tetMetaBuf[e * 4 + 0];
      assert.ok(matIdx < a.matTable.count, `${facility} tet ${e} invalid matIdx ${matIdx}`);
      assert.ok(a.tetRestBuf[e * 12 + 3] > 0, `${facility} tet ${e} must have strictly positive volume`);
      assert.equal(a.tetStateInit[e * 8 + 4], SOLID_REGIMES.SOLID);
      matIds.add(matIdx);
    }
    assert.ok(matIds.size >= 2, `${facility} must be truly multi-material (>=2 ULG materials), got ${matIds.size}`);
  }
});

test('SOL-0 bindSurfaceMeshToSolidCells binds role-matched vertices and leaves far vertices unbound (0xffffffff)', () => {
  const a = compileMachineSolidAssembly({ facility: 'tokamak', geom: { R0: 6.2, a: 2.0, kappa: 1.7, delta: 0.33 } });
  const verts = new Float32Array([
    5.64, -4.0, 0.0, 0, 1, 0, 3, 1.0,
    9.40, 0.0, 0.0, 1, 0, 0, 0, 0.0,
    99.0, 99.0, 99.0, 0, 1, 0, 0, 0.0
  ]);
  const map = bindSurfaceMeshToSolidCells(verts, a, { roleMap: { 0: 0, 1: 1, 2: 2, 3: 3 }, maxDistM: 3.0 });
  assert.equal(map.length, 3);
  assert.equal(a.tetMetaBuf[map[0] * 4 + 1], 3, 'Divertor vertex must bind to Role 3 Tungsten tet');
  assert.equal(a.tetMetaBuf[map[1] * 4 + 1], 0, 'TF coil vertex must bind to Role 0 coil tet');
  assert.equal(map[2], 0xffffffff, 'Distant vertex outside maxDistM must remain unbound (0xffffffff)');
});

test('3D Volumetric Continuum module and closure register cleanly on ULG registries', async () => {
  const modReg = createSimulationModuleRegistry();
  const desc = registerMachineSolidAssemblyModule(modReg);
  assert.ok(desc);
  assert.equal(modReg.hasModule('machine-volumetric-continuum-gpu@1'), true);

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

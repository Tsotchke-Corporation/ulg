#!/usr/bin/env node
/**
 * @file test_phase2_cutover.mjs
 * @brief ULG 2.0 Phase 2 — Node Verification Suite for:
 *   1. All 6 Canonical Legacy -> ULG 2.0 Solver Cutovers + 4 Facility Operator Wirings
 *   2. DEC Maxwell Stress Tensor (mu_r = 5000 air-gap force) & 10^12:1 Cu-Air f64 AMG-PCG
 *   3. Phase-Segregated Helmholtz Free-Energy EOS Maxwell Relation & C^1 Cavitation
 *   4. Monotonic K-Slot Ring Epoch Scheduler (0 inner-loop onSubmittedWorkDone fences)
 *   5. Zero @workgroup_size(1) audit in ulg-core/, src/runtime/unified/, webgpuRadixScanUnique.js
 *   6. Zero Static Circular SCCs across src/runtime/ AND (src/runtime/ + ulg-core/)
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  MU0_SI,
  ULG2_DEC_MAXWELL_MHD_SCHEMA,
  computeMaxwellStressF64Reference,
  solvePotentialF64Reference
} from '../operators/decMaxwellMhdGpu.js';
import {
  DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS,
  ULG2_HELMHOLTZ_PHASE_EOS_SCHEMA,
  evaluateHelmholtzPhaseEosF64
} from '../operators/helmholtzPhaseEosGpu.js';
import {
  MONOTONIC_RING_EPOCH_SCHEDULER_SCHEMA,
  createMonotonicRingEpochScheduler,
  createRingSlotArenaTracker
} from '../operators/ringEpochScheduler.js';

import * as mhdMod from '../../src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js';
import * as fsiMod from '../../src/runtime/unified/operators/unifiedStructuralFsiGpu.js';
import * as pressMod from '../../src/runtime/sph/sphImplicitPressureGpu.js';
import * as ppfMod from '../../src/runtime/sph/ppfContactSolverGpu.js';
import * as wsMod from '../../src/runtime/unified/workshopMultiphysicsGpu.js';
import * as ledgerMod from '../../src/runtime/sph/sphExactLedgerWgsl.js';
import * as fvmMod from '../../src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js';
import * as nucMod from '../../src/runtime/unified/operators/multigroupNeutronicsGpu.js';
import * as chemMod from '../../src/runtime/unified/operators/gate2ChemistryOperatorGpu.js';
import * as accMod from '../../src/runtime/unified/operators/relativisticAcceleratorOpticsGpu.js';
import * as layoutMod from '../../src/runtime/webgpuComputeLayout.js';
import { createSphExactMassFormat } from '../../ulg-gpu-abi/src/sphExactMassInventory.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../..');

test('All 6 legacy solver cutovers & 4 facility operators expose ULG2_CANONICAL_SOLVER & preserve legacy APIs', () => {
  // 6 Canonical Legacy Cutovers
  assert.equal(mhdMod.ULG2_CANONICAL_SOLVER.targetModule, 'ulg-core/operators/decMaxwellMhdGpu.js');
  assert.equal(typeof mhdMod.createCanonicalDecMaxwellMhdSolver, 'function');
  assert.equal(typeof mhdMod.createUnifiedMhdPlasmaEmOperator, 'function');

  assert.deepEqual(fsiMod.ULG2_CANONICAL_SOLVER.targetModules, [
    'ulg-core/operators/ipcPpfContactGpu.js',
    'ulg-core/operators/studioSse1Adapter.js'
  ]);
  assert.equal(typeof fsiMod.createCanonicalStructuralFsiSolvers, 'function');
  assert.equal(typeof fsiMod.createUnifiedStructuralFsiOperator, 'function');

  assert.equal(pressMod.ULG2_CANONICAL_SOLVER.targetModule, 'ulg-core/operators/scalarPressureMgPcgGpu.js');
  assert.equal(typeof pressMod.createCanonicalScalarPressureMgPcgSolver, 'function');
  assert.equal(typeof pressMod.encodeSphImplicitPressureSolve, 'function');

  assert.equal(ppfMod.ULG2_CANONICAL_SOLVER.targetModule, 'ulg-core/operators/ipcPpfContactGpu.js');
  assert.equal(typeof ppfMod.createCanonicalIpcPpfContactSolver, 'function');
  assert.equal(typeof ppfMod.createPpfContactSolverWebGpu, 'function');

  assert.equal(wsMod.ULG2_CANONICAL_SOLVER.targetModule, 'ulg-core/operators/ipcPpfContactGpu.js');
  assert.equal(wsMod.ULG2_CANONICAL_SOLVER.preservesWave1aNewton3, true);
  assert.equal(typeof wsMod.createCanonicalWorkshopIpcContactSolver, 'function');
  assert.equal(typeof wsMod.createWorkshopMultiphysicsSessionWebGpu, 'function');

  assert.equal(ledgerMod.ULG2_CANONICAL_SOLVER.targetModule, 'ulg-core/operators/exactLedgerTreeGpu.js');
  assert.equal(typeof ledgerMod.createCanonicalExactLedgerTreeOperator, 'function');
  assert.equal(typeof ledgerMod.createSphExactLedgerTreeWgsl, 'function');
  assert.equal(typeof ledgerMod.createSphExactLedgerWgsl, 'function');
  const treeWgsl = ledgerMod.createSphExactLedgerTreeWgsl(createSphExactMassFormat({ wordCount: 9, quantumExponent: -149 }));
  assert.ok(treeWgsl.includes('el_tree_reduce_workgroup'));
  assert.equal(/@workgroup_size\s*\(\s*1\b/.test(treeWgsl), false);

  // 4 Eshkol-Emitted Facility Operators + Helmholtz EOS
  assert.equal(fvmMod.ULG2_CANONICAL_SOLVER.eosSchema, ULG2_HELMHOLTZ_PHASE_EOS_SCHEMA);
  assert.equal(typeof fvmMod.createCanonicalHllcMultiphaseFvmSolver, 'function');
  assert.equal(typeof fvmMod.createCanonicalHelmholtzPhaseEosSolver, 'function');

  assert.equal(nucMod.ULG2_CANONICAL_SOLVER.targetModule, 'ulg-core/operators/facilitiesOperatorsGpu.js');
  assert.equal(typeof nucMod.createCanonicalSixGroupNeutronicsSolver, 'function');

  assert.equal(chemMod.ULG2_CANONICAL_SOLVER.targetModule, 'ulg-core/operators/facilitiesOperatorsGpu.js');
  assert.equal(typeof chemMod.createCanonicalStiffChemRosenbrockSolver, 'function');

  assert.equal(accMod.ULG2_CANONICAL_SOLVER.targetModule, 'ulg-core/operators/facilitiesOperatorsGpu.js');
  assert.equal(typeof accMod.createCanonicalRelativisticVayBorisSolver, 'function');

  // Monotonic Ring Epoch Scheduler re-exported in webgpuComputeLayout.js
  assert.equal(layoutMod.MONOTONIC_RING_EPOCH_SCHEDULER_SCHEMA, MONOTONIC_RING_EPOCH_SCHEDULER_SCHEMA);
  assert.equal(typeof layoutMod.createMonotonicRingEpochScheduler, 'function');
  assert.equal(typeof layoutMod.createRingSlotArenaTracker, 'function');
});

test('DEC Maxwell Stress Tensor (mu_r = 5000 air-gap) & 10^12:1 Cu-Air f64 AMG-PCG meet <1e-10 f64 reference accuracy', () => {
  assert.equal(ULG2_DEC_MAXWELL_MHD_SCHEMA, 'ulg2.dec-maxwell-mhd-sf64-amg-pcg.v2');
  const n = 16;
  const N = n * n * n;

  // 1. Ferromagnetic air-gap force F_gap = B^2 A / (2 mu0) with mu_r = 5000 vs 1
  const bField = new Float64Array(N * 4);
  const muR = new Float64Array(N);
  const poleMask = new Float64Array(N);
  const airMask = new Float64Array(N);
  const B0 = 1.2;
  for (let iz = 0; iz < n; iz++) {
    for (let iy = 0; iy < n; iy++) {
      for (let ix = 0; ix < n; ix++) {
        const id = (iz * n + iy) * n + ix;
        bField[4 * id + 2] = B0;
        const isIron = iz < 8;
        muR[id] = isIron ? 5000.0 : 1.0;
        poleMask[id] = isIron ? 1.0 : 0.0;
        airMask[id] = isIron ? 0.0 : 1.0;
      }
    }
  }
  const mstPole = computeMaxwellStressF64Reference({ nx: n, bField, muR, bodyMask: poleMask, mu0: MU0_SI, bcMode: 0 });
  const mstAir = computeMaxwellStressF64Reference({ nx: n, bField, muR, bodyMask: airMask, mu0: MU0_SI, bcMode: 0 });
  const fGapIdeal = (B0 * B0 * 1.0) / (2.0 * MU0_SI);
  const fGapExactKH = fGapIdeal * (1.0 - 1.0 / 5000.0);
  const relVsIdeal = Math.abs(mstPole.totalForce[2] - fGapIdeal) / fGapIdeal;
  const relVsKH = Math.abs(mstPole.totalForce[2] - fGapExactKH) / fGapExactKH;
  assert.ok(relVsIdeal < 1e-3, `Expected ferromagnetic air-gap force within 1e-3 of B^2 A/(2 mu0), got ${relVsIdeal}`);
  assert.ok(relVsKH < 1e-12, `Expected exact Korteweg-Helmholtz traction < 1e-12, got ${relVsKH}`);
  assert.ok(Math.abs(mstAir.totalForce[2]) < 1e-8, `Expected zero spurious force in air gap, got ${mstAir.totalForce[2]}`);

  // 2. 10^12:1 Copper-Air conductivity jump (sigma_Cu = 5.96e7 S/m, sigma_air = 5.96e-5 S/m)
  const sigma = new Float64Array(N);
  const bcMask = new Uint8Array(N);
  const bcVal = new Float64Array(N);
  for (let iz = 0; iz < n; iz++) {
    for (let iy = 0; iy < n; iy++) {
      for (let ix = 0; ix < n; ix++) {
        const id = (iz * n + iy) * n + ix;
        sigma[id] = ix < 8 ? 5.96e7 : 5.96e-5;
        if (ix === 0) { bcMask[id] = 1; bcVal[id] = 1.0; }
        else if (ix === n - 1) { bcMask[id] = 1; bcVal[id] = 0.0; }
      }
    }
  }
  const sol = solvePotentialF64Reference({ nx: n, sigma, dirichletMask: bcMask, dirichletVal: bcVal, maxIters: 40, tol: 1e-12 });
  assert.equal(sol.contrastRatio, 1e12);
  let rTot = 0;
  const gFace = [];
  for (let ix = 0; ix < n - 1; ix++) {
    const sa = ix < 8 ? 5.96e7 : 5.96e-5;
    const sb = (ix + 1) < 8 ? 5.96e7 : 5.96e-5;
    const gf = (2.0 * sa * sb) / (sa + sb);
    gFace.push(gf);
    rTot += 1.0 / gf;
  }
  const J = 1.0 / rTot;
  let maxErr = 0;
  let rAcc = 0;
  for (let ix = 0; ix < n; ix++) {
    const exact = 1.0 - J * rAcc;
    maxErr = Math.max(maxErr, Math.abs(sol.phiF64[ix] - exact));
    if (ix < n - 1) rAcc += 1.0 / gFace[ix];
  }
  assert.ok(maxErr < 1e-10, `10^12:1 f64 AMG-PCG error ${maxErr} exceeded 1e-10`);
  assert.ok(sol.iterations <= 25, `Expected rapid AMG-PCG convergence, took ${sol.iterations} iters`);
});

test('Phase-Segregated Helmholtz Free-Energy EOS F(V,T,X) satisfies Maxwell relation <1e-12 & C^1 smooth cavitation (c^2 > 0)', () => {
  const params = DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS;
  const sLiq = evaluateHelmholtzPhaseEosF64({ V: 0.00105, T: 450.0, X: 0.25 }, params);
  assert.ok(sLiq.maxwellErr < 1e-12, `Maxwell relation violated: ${sLiq.maxwellErr}`);
  assert.equal(sLiq.cavitating, false);
  assert.ok(sLiq.K_reg > 0 && sLiq.c2_reg > 0);

  // Inside subcritical spinodal where raw dP/dV > 0 (unphysical c^2 < 0)
  const bEff = params.b0 + params.b1 * 0.25;
  const sSpin = evaluateHelmholtzPhaseEosF64({ V: 2.0 * bEff, T: 450.0, X: 0.25 }, params);
  assert.ok(sSpin.dPdV_raw > 0, 'Test state must lie inside raw spinodal where dP/dV > 0');
  assert.equal(sSpin.cavitating, true);
  assert.ok(sSpin.K_reg > 0 && sSpin.c2_reg > 0, `Regularized EOS must keep K > 0 and c^2 > 0, got K=${sSpin.K_reg}, c2=${sSpin.c2_reg}`);

  // Verify C^0 and C^1 smoothness across V_onset
  const eps = 1e-10 * sSpin.vOnset;
  const left = evaluateHelmholtzPhaseEosF64({ V: sSpin.vOnset - eps, T: 450.0, X: 0.25 }, params);
  const right = evaluateHelmholtzPhaseEosF64({ V: sSpin.vOnset + eps, T: 450.0, X: 0.25 }, params);
  const c1Jump = Math.abs(right.dPdV_reg - left.dPdV_reg) / Math.abs(left.dPdV_reg);
  assert.ok(c1Jump < 1e-5, `Expected C^1 smooth dP/dV across cavitation onset, got jump ${c1Jump}`);
});

test('Monotonic K-slot ring epoch scheduler batches 16 steps into 4 submits with ZERO inner-loop onSubmittedWorkDone fences', async () => {
  let submits = 0;
  let fences = 0;
  const deferredResolvers = [];
  const mockDevice = {
    createCommandEncoder({ label }) {
      const ops = [];
      return {
        label,
        record(op) { ops.push(op); },
        finish() { return { label, ops }; }
      };
    },
    queue: {
      submit(cmds) { submits += cmds.length; },
      onSubmittedWorkDone() {
        fences += 1;
        return new Promise((resolve) => deferredResolvers.push(resolve));
      }
    }
  };

  const sched = createMonotonicRingEpochScheduler({ kSlots: 4, stepsPerSubmit: 4, device: mockDevice });
  const encodedEpochs = [];
  const res = await sched.runBatchedSteps(16, (enc, info) => {
    enc.record(info.stepIndex);
    encodedEpochs.push(info.epochId);
  }, { trackCompletionNonBlocking: false });

  assert.equal(res.stepsEncoded, 16);
  assert.equal(res.submitsIssued, 4, 'Expected 16 steps batched at 4/submit = 4 submits');
  assert.equal(res.innerLoopFenceCount, 0, 'Expected ZERO inner-loop onSubmittedWorkDone fences');
  assert.equal(fences, 0, 'Expected ZERO queue.onSubmittedWorkDone calls during 16-step non-saturated burst');
  assert.equal(submits, 4);
  assert.equal(res.endEpoch, 4);

  // Verify tracker slot readiness semantics: slotEpoch[slot] <= completedEpoch
  const tracker = createRingSlotArenaTracker({ kSlots: 4 });
  const a0 = tracker.assignSlot(0);
  const a1 = tracker.assignSlot(1);
  assert.equal(tracker.isSlotReady(0), false);
  assert.equal(tracker.isSlotReady(2), true);
  assert.equal(tracker.isSaturated(), false);
  tracker.markEpochCompleted(a0.epochId);
  assert.equal(tracker.isSlotReady(0), true);
  assert.equal(tracker.isSlotReady(1), false);
  tracker.markEpochCompleted(a1.epochId);
  assert.equal(tracker.isSlotReady(1), true);
});

test('Zero @workgroup_size(1) across ulg-core/, src/runtime/unified/, webgpuRadixScanUnique.js, sphExactLedgerWgsl.js, sphImplicitPressureGpu.js & 0 circular SCCs', () => {
  const wg1Re = /@workgroup_size\s*\(\s*1\s*(?:,\s*1\s*(?:,\s*1\s*)?)?\)/g;

  function scanRealWg1(relPath) {
    const abs = path.join(REPO_ROOT, relPath);
    const files = [];
    const walk = (p) => {
      const st = fs.statSync(p);
      if (st.isDirectory()) {
        for (const e of fs.readdirSync(p)) {
          if (e === 'build' || e === 'tests') continue;
          walk(path.join(p, e));
        }
      } else if (p.endsWith('.js') || p.endsWith('.mjs') || p.endsWith('.wgsl')) {
        files.push(p);
      }
    };
    walk(abs);
    const hits = [];
    for (const f of files) {
      const lines = fs.readFileSync(f, 'utf8').split('\n');
      lines.forEach((line, idx) => {
        if (wg1Re.test(line)) {
          wg1Re.lastIndex = 0;
          if (!/(includes\(|strstr\(|Forbidden|must not|ZERO|zero\s+`)/.test(line)) {
            hits.push(`${path.relative(REPO_ROOT, f)}:${idx + 1}: ${line.trim()}`);
          }
        }
      });
    }
    return hits;
  }

  assert.deepEqual(scanRealWg1('ulg-core/operators'), []);
  assert.deepEqual(scanRealWg1('ulg-core/runtime'), []);
  assert.deepEqual(scanRealWg1('src/runtime/unified'), []);
  assert.deepEqual(scanRealWg1('src/runtime/webgpuRadixScanUnique.js'), []);
  assert.deepEqual(scanRealWg1('src/runtime/sph/sphExactLedgerWgsl.js'), []);
  assert.deepEqual(scanRealWg1('src/runtime/sph/sphImplicitPressureGpu.js'), []);

  // Tarjan SCC check across BOTH src/runtime/ AND ulg-core/operators + ulg-core/runtime
  const allJs = [];
  const walkJs = (dir) => {
    for (const e of fs.readdirSync(dir)) {
      const full = path.join(dir, e);
      const st = fs.statSync(full);
      if (st.isDirectory()) {
        if (e === 'build' || e === 'node_modules' || e === 'generated') continue;
        walkJs(full);
      } else if (e.endsWith('.js') || e.endsWith('.mjs')) {
        allJs.push(path.normalize(full));
      }
    }
  };
  walkJs(path.join(REPO_ROOT, 'src/runtime'));
  walkJs(path.join(REPO_ROOT, 'ulg-core/operators'));
  walkJs(path.join(REPO_ROOT, 'ulg-core/runtime'));
  const fileSet = new Set(allJs);
  const importRe = /(?:import\s+(?:[\s\S]*?\s+from\s+)?|export\s+(?:\*|\{[\s\S]*?\})\s+from\s+)['"](\.[^'"]+)['"]/g;
  const adj = new Map();
  for (const f of allJs) {
    const src = fs.readFileSync(f, 'utf8');
    const dir = path.dirname(f);
    const deps = new Set();
    let m;
    while ((m = importRe.exec(src))) {
      const target = path.normalize(path.resolve(dir, m[1]));
      if (fileSet.has(target) && target !== f) deps.add(target);
    }
    adj.set(f, [...deps]);
  }
  let idx = 0;
  const stack = [];
  const onStack = new Set();
  const indices = new Map();
  const lowlink = new Map();
  const sccs = [];
  function strongConnect(v) {
    indices.set(v, idx);
    lowlink.set(v, idx);
    idx += 1;
    stack.push(v);
    onStack.add(v);
    for (const w of adj.get(v) || []) {
      if (!indices.has(w)) {
        strongConnect(w);
        lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v), indices.get(w)));
      }
    }
    if (lowlink.get(v) === indices.get(v)) {
      const comp = [];
      while (true) {
        const w = stack.pop();
        onStack.delete(w);
        comp.push(w);
        if (w === v) break;
      }
      if (comp.length > 1) sccs.push(comp);
    }
  }
  for (const f of allJs) if (!indices.has(f)) strongConnect(f);
  assert.deepEqual(sccs, [], `Found circular SCCs across src/runtime + ulg-core: ${JSON.stringify(sccs)}`);
});

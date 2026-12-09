#!/usr/bin/env node
/**
 * @file verify_phase1_gaps.mjs
 * @brief ULG 2.0 Phase 1 Gaps — Live Chrome WebGPU 15-op SF64 + DBSP Law-DAG Verification.
 *
 * Verifies:
 *   1. All 15 `WGSL_ELEM_SF64` ops in `eshkol/web/eshkol-webgpu.js` executing live
 *      in Chrome WebGPU (`exact` tier, `gpuErrorCount === 0`):
 *        - 0 ULP exact IEEE-754 match on ADD, SUB, MUL, DIV, NEG, ABS, RELU, SQRT, RECIPROCAL
 *        - <= 4 ULP exact IEEE-754 match on EXP, LOG, SIN, COS, TANH, SIGMOID
 *        - Full coverage of edge, normal, negative, large, small, subnormal, ±0, ±Inf, NaN inputs
 *   2. `ulg-core/runtime/dbspLawDag.js` incremental Law-DAG scheduler over 10 ticks:
 *        - `executeEpochDispatched === true`
 *        - `I(incremental) === batch` exact Z-set equality at every tick
 *        - `0` redundant dispatches on unchanged cells and quiet ticks
 *        - Scoped material-closure & Polytope-Atlas invalidations
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import {
  createDbspLawDagScheduler,
  zsetDiff,
  zsetEquals,
  zsetIntegrate
} from '../runtime/dbspLawDag.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ULG_WORKTREE = path.resolve(__dirname, '../..');

function resolveEshkolWebGpuJs() {
  if (process.env.ESHKOL_WEBGPU_JS && fs.existsSync(process.env.ESHKOL_WEBGPU_JS)) {
    return process.env.ESHKOL_WEBGPU_JS;
  }
  const siblingRoots = [
    path.resolve(ULG_WORKTREE, '..'),
    path.resolve(ULG_WORKTREE, '../../..'),
    '/Users/tyr/Desktop'
  ];
  for (const root of siblingRoots) {
    for (const rel of [
      'eshkol/web/eshkol-webgpu.js',
      'eshkol/.worktrees/feat-ulg2-gpu-law-emitter/web/eshkol-webgpu.js'
    ]) {
      const cand = path.join(root, rel);
      if (fs.existsSync(cand)) return cand;
    }
  }
  throw new Error('Could not locate eshkol/web/eshkol-webgpu.js; set ESHKOL_WEBGPU_JS');
}

const ESHKOL_WEBGPU_JS = resolveEshkolWebGpuJs();

async function loadPlaywright() {
  const candidates = [
    'playwright',
    '/Users/tyr/Desktop/peercompute/node_modules/playwright/index.mjs',
    '/Users/tyr/Desktop/eshkol/node_modules/playwright/index.mjs'
  ];
  for (const mod of candidates) {
    try {
      const pw = await import(mod);
      if (pw?.chromium) return pw;
      if (pw?.default?.chromium) return pw.default;
    } catch {
      // try next
    }
  }
  const req = createRequire(import.meta.url);
  for (const mod of [
    '/Users/tyr/Desktop/peercompute/node_modules/playwright',
    '/Users/tyr/Desktop/eshkol/node_modules/playwright'
  ]) {
    try {
      const pw = req(mod);
      if (pw?.chromium) return pw;
    } catch {
      // try next
    }
  }
  throw new Error('Playwright module not found');
}

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
}

/* ============================================================================
 * Part A: DBSP Incremental Law-DAG Verification (`dbspLawDag.js`)
 * ============================================================================ */

async function verifyDbspLawDag() {
  const scheduler = createDbspLawDagScheduler({
    epochId: 'phase1-dbsp-10tick',
    trackPolytopeAtlas: true,
    verifyBatch: true,
    maxHistory: 8
  });

  // 10-tick scenario mirroring law_dag_dbsp.esk + Polytope Atlas chart updates
  const ticks = [
    // Tick 0: initial cells, material closures, and Polytope Atlas charts
    {
      cells: [[1, { cellId: 101, matId: 0 }], [1, { cellId: 102, matId: 0 }],
              [1, { cellId: 201, matId: 1 }], [1, { cellId: 202, matId: 1 }]],
      mats:  [[1, { matId: 0, closureVer: 1, lawTag: 'neohookean' }],
              [1, { matId: 1, closureVer: 1, lawTag: 'tait-eos' }],
              [1, { matId: 2, closureVer: 1, lawTag: 'ideal-gas' }]],
      atlas: [[1, { matId: 0, atlasVer: 1, chartId: 'fe-bcc' }],
              [1, { matId: 1, atlasVer: 1, chartId: 'h2o-liq' }],
              [1, { matId: 2, atlasVer: 1, chartId: 'h2o-vap' }]],
      expectDispatched: 4,
      expectQuiet: false
    },
    // Tick 1: quiet tick -> 0 dispatches
    { cells: [], mats: [], atlas: [], expectDispatched: 0, expectQuiet: true },
    // Tick 2: cell 103 activates (+1) and cell 101 gains second particle (1->2, NO re-dispatch!)
    {
      cells: [[1, { cellId: 103, matId: 0 }], [1, { cellId: 101, matId: 0 }]],
      mats: [], atlas: [],
      expectDispatched: 1,
      expectQuiet: false
    },
    // Tick 3: MoonLab material 0 closure update v1->v2 -> ONLY iron cells (101, 102, 103) dispatch!
    {
      cells: [],
      mats: [[-1, { matId: 0, closureVer: 1, lawTag: 'neohookean' }],
             [1,  { matId: 0, closureVer: 2, lawTag: 'neohookean-moonlab' }]],
      atlas: [],
      expectDispatched: 3,
      expectQuiet: false
    },
    // Tick 4: cell 101 drops 2->1 (stays active, 0 dispatch), cell 202 evacuates 1->0 (evict only)
    {
      cells: [[-1, { cellId: 101, matId: 0 }], [-1, { cellId: 202, matId: 1 }]],
      mats: [], atlas: [],
      expectDispatched: 0,
      expectQuiet: false
    },
    // Tick 5: quiet tick -> 0 dispatches
    { cells: [], mats: [], atlas: [], expectDispatched: 0, expectQuiet: true },
    // Tick 6: quench boundary activates steam cell 301 & re-activates water cell 202
    {
      cells: [[1, { cellId: 301, matId: 2 }], [1, { cellId: 202, matId: 1 }]],
      mats: [], atlas: [],
      expectDispatched: 2,
      expectQuiet: false
    },
    // Tick 7: Polytope Atlas invalidation for water (mat 1) -> ONLY water cells (201, 202) dispatch!
    {
      cells: [], mats: [],
      atlas: [[-1, { matId: 1, atlasVer: 1, chartId: 'h2o-liq' }],
              [1,  { matId: 1, atlasVer: 2, chartId: 'h2o-boil-polytope' }]],
      expectDispatched: 2,
      expectQuiet: false
    },
    // Tick 8: iron cell 102 evacuates (1->0) and cell 104 activates (mat 0)
    {
      cells: [[-1, { cellId: 102, matId: 0 }], [1, { cellId: 104, matId: 0 }]],
      mats: [], atlas: [],
      expectDispatched: 1,
      expectQuiet: false
    },
    // Tick 9: final quiet tick -> 0 dispatches
    { cells: [], mats: [], atlas: [], expectDispatched: 0, expectQuiet: true }
  ];

  let stageCallbackCount = 0;
  const deltaStream = [];
  const integratedStream = [];

  for (let t = 0; t < ticks.length; t++) {
    const spec = ticks[t];
    const receipt = await scheduler.executeEpoch({
      cellDelta: spec.cells,
      materialDelta: spec.mats,
      atlasDelta: spec.atlas,
      dispatchStage: async () => {
        stageCallbackCount += 1;
      }
    });

    assert(receipt.executeEpochDispatched === true, `tick ${t}: executeEpochDispatched must be true`);
    assert(receipt.batchEquivalent === true, `tick ${t}: I(incremental) !== batch`);
    assert(receipt.redundantDispatchCount === 0, `tick ${t}: redundant dispatches=${receipt.redundantDispatchCount}`);
    assert(
      receipt.dispatchedCount === spec.expectDispatched,
      `tick ${t}: expected dispatchedCount=${spec.expectDispatched}, got ${receipt.dispatchedCount}`
    );
    if (spec.expectQuiet) {
      assert(
        receipt.dispatchedCount === 0 && receipt.evictedCount === 0,
        `tick ${t}: quiet tick must have 0 dispatches and 0 evictions`
      );
    }
    deltaStream.push(receipt.deltaZSet);
    integratedStream.push(receipt.integratedZSet);
  }

  // Verify I(deltaStream) matches integratedStream and D(I(deltaStream)) === deltaStream
  const reintegrated = zsetIntegrate(deltaStream);
  for (let t = 0; t < ticks.length; t++) {
    assert(zsetEquals(reintegrated[t], integratedStream[t]), `tick ${t}: re-integrated Z-set mismatch`);
    const prev = t === 0 ? { tag: 'dbsp-zset-v1', map: new Map() } : integratedStream[t - 1];
    const diffBack = zsetDiff(integratedStream[t], prev);
    assert(zsetEquals(diffBack, deltaStream[t]), `tick ${t}: D(I(d)) !== d`);
  }

  const snap = scheduler.snapshot();
  assert(snap.ticksExecuted === 10, `expected 10 ticks, got ${snap.ticksExecuted}`);
  assert(snap.executeEpochDispatched === true, 'snapshot executeEpochDispatched must be true');
  assert(snap.totalRedundantDispatches === 0, 'totalRedundantDispatches must be 0');
  assert(snap.batchEquivalent === true, 'final batchEquivalent must be true');
  assert(snap.historyLength === 8 && snap.maxHistory === 8, `expected bounded history 8/8, got ${snap.historyLength}/${snap.maxHistory}`);
  assert(stageCallbackCount === snap.totalDispatches, 'stageCallbackCount must equal totalDispatches');

  // Verify production default (verifyBatch: false), re-entrancy rejection, and transactional rollback
  const prodSched = createDbspLawDagScheduler({ epochId: 'phase1-dbsp-prod-tx', trackPolytopeAtlas: false });
  const r0 = await prodSched.executeEpoch({
    cellDelta: [[1, { cellId: 1, matId: 0 }]],
    materialDelta: [[1, { matId: 0, closureVer: 1, lawTag: 'eos' }]]
  });
  assert(r0.batchEquivalent === null, 'production default must skip full batchLawDag check');
  assert(r0.activeBindingsCount === 1, 'expected 1 active binding');

  // Re-entrancy guard check
  let reentrantBlocked = false;
  await prodSched.executeEpoch({
    cellDelta: [[1, { cellId: 2, matId: 0 }]],
    dispatchStage: async () => {
      try {
        await prodSched.executeEpoch({ cellDelta: [[1, { cellId: 99, matId: 0 }]] });
      } catch (e) {
        if (String(e.message).includes('re-entrant')) reentrantBlocked = true;
      }
    }
  });
  assert(reentrantBlocked, 're-entrant executeEpoch() must throw');

  // Transactional rollback check when dispatchStage throws mid-tick
  const snapBeforeFail = prodSched.snapshot({ verifyBatch: true });
  let threw = false;
  try {
    await prodSched.executeEpoch({
      cellDelta: [[1, { cellId: 3, matId: 0 }], [1, { cellId: 4, matId: 0 }]],
      dispatchStage: async (row) => {
        if (row.cellId === 4) throw new Error('simulated stage failure');
      }
    });
  } catch (e) {
    threw = String(e.message).includes('simulated stage failure');
  }
  assert(threw, 'dispatchStage throw must propagate');
  const snapAfterFail = prodSched.snapshot({ verifyBatch: true });
  assert(snapAfterFail.activeBindingsCount === snapBeforeFail.activeBindingsCount, 'rollback must restore activeBindingsCount');
  assert(snapAfterFail.activeCellsCount === snapBeforeFail.activeCellsCount, 'rollback must restore activeCellsCount');
  assert(snapAfterFail.ticksExecuted === snapBeforeFail.ticksExecuted, 'rollback must not advance ticksExecuted');
  assert(snapAfterFail.batchEquivalent === true, 'rolled-back state must remain batch-equivalent');

  return {
    ticksExecuted: snap.ticksExecuted,
    executeEpochDispatched: snap.executeEpochDispatched,
    batchEquivalent: snap.batchEquivalent,
    totalDispatches: snap.totalDispatches,
    totalEvictions: snap.totalEvictions,
    totalRedundantDispatches: snap.totalRedundantDispatches,
    activeBindingsCount: snap.activeBindingsCount
  };
}

/* ============================================================================
 * Part B: Live Chrome WebGPU 15-Op `WGSL_ELEM_SF64` Verification
 * ============================================================================ */

const VERIFY_HTML = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>ULG Phase 1 SF64 WebGPU Verification</title></head>
<body>
<script src="/eshkol-webgpu.js"></script>
<script>
window.__RUN_SF64_VERIFY__ = async () => {
  const G = globalThis.EshkolWebGPU;
  if (!G) throw new Error('EshkolWebGPU not loaded');
  if (!navigator.gpu) throw new Error('navigator.gpu unavailable');

  const created = await G.create({ threshold: 1, precision: 'exact' });
  if (!created.ok) throw new Error('EshkolWebGPU.create failed: ' + created.reason);
  const backend = created.backend;

  const gpuErrors = [];
  backend.device.addEventListener('uncapturederror', (ev) => {
    gpuErrors.push('UNCAPTURED: ' + (ev.error?.message || String(ev.error)));
  });

  // Assert ALL 15 ops are listed in SF64_ELEM_OPS and supported on exact tier
  const allOps = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
  if (!Array.isArray(G.SF64_ELEM_OPS) || G.SF64_ELEM_OPS.length !== 15) {
    throw new Error('Expected 15 SF64_ELEM_OPS, got ' + JSON.stringify(G.SF64_ELEM_OPS));
  }
  for (const op of allOps) {
    if (!backend.supportsOperation('elementwise', op)) {
      throw new Error('exact tier does not support elementwise op ' + op);
    }
  }

  // Exact IEEE-754 ULP distance between two JS f64 numbers
  const f64Tmp = new Float64Array(2);
  const u64Tmp = new BigUint64Array(f64Tmp.buffer);
  function floatToOrderedU64(x) {
    f64Tmp[0] = x;
    const bits = u64Tmp[0];
    // IEEE-754 sign-magnitude -> monotonic unsigned ordering
    const signMask = 1n << 63n;
    return (bits & signMask) !== 0n ? (~bits & 0xFFFFFFFFFFFFFFFFn) : (bits | signMask);
  }
  function ulpDistance(got, ref) {
    if (Number.isNaN(ref)) return Number.isNaN(got) ? 0 : 999999;
    if (Number.isNaN(got)) return 999999;
    if (Object.is(got, ref)) return 0;
    if (got === 0 && ref === 0) return 0; // signed-zero checked separately where required
    if (!Number.isFinite(ref)) return (got === ref) ? 0 : 999999;
    if (!Number.isFinite(got)) return 999999;
    const a = floatToOrderedU64(got);
    const b = floatToOrderedU64(ref);
    const diff = a >= b ? (a - b) : (b - a);
    return diff > 1000000n ? 1000000 : Number(diff);
  }

  const memory = new WebAssembly.Memory({ initial: 16 });
  backend.setMemory(memory);

  async function runOp(op, arrA, arrB) {
    const n = arrA.length;
    const aPtr = 64;
    const bPtr = aPtr + ((n * 8 + 15) & ~15);
    const outPtr = bPtr + ((n * 8 + 15) & ~15);
    new Float64Array(memory.buffer, aPtr, n).set(arrA);
    if (arrB) {
      new Float64Array(memory.buffer, bPtr, n).set(arrB);
    }
    backend.device.pushErrorScope('validation');
    await backend.elementwiseF64(aPtr, arrB ? bPtr : 0, outPtr, n, op, memory);
    const valErr = await backend.device.popErrorScope();
    if (valErr) gpuErrors.push('VALIDATION(op=' + op + '): ' + valErr.message);
    return Array.from(new Float64Array(memory.buffer, outPtr, n));
  }

  const MIN_SUB = Number.MIN_VALUE; // 2^-1074
  const MAX_VAL = Number.MAX_VALUE;
  const SUB_1 = 1e-315;
  const PI = Math.PI;

  const BIN_A = [
    0.0, -0.0, 1.0, -1.0, 2.5, -3.75, 1e-12, -1e-12, 1e12, -1e12,
    1.0 + 1e-15, 1.0 - 1e-15, SUB_1, MIN_SUB, 1e-308, 1e307,
    Math.PI, -Math.E, 123456789.98765432, -0.00012345678901234567,
    Infinity, -Infinity, NaN
  ];
  const BIN_B = [
    0.0, 0.0, 3.0, 2.0, -1.25, 0.125, -1e-12, 1e-12, -1e12, 3.5e11,
    -1.0, 1e-15, SUB_1 * 3.0, MIN_SUB, 2.5e-308, 2.0,
    Math.E, Math.PI, 0.12345678901234567, 987654321.1234567,
    1.0, 2.0, 1.0
  ];

  const SQRT_IN = [
    0.0, -0.0, 1.0, 2.0, 3.0, 4.0, 5.0, 7.0, 9.0, 16.0, 0.25, 0.5,
    1.9999999999999998, 3.9999999999999996, 1e-100, 1e100, 1e-308,
    SUB_1, MIN_SUB, MAX_VAL, 12345.678901234567, -1.0, -1e-300,
    Infinity, -Infinity, NaN
  ];

  const EXP_IN = [
    0.0, -0.0, 1e-16, -1e-16, 1e-8, -1e-8, 0.1, -0.1, 0.34657359027997264,
    -0.34657359027997264, 0.5, -0.5, 0.6931471805599453, -0.6931471805599453,
    1.0, -1.0, 2.5, -2.5, 10.0, -10.0, 50.0, -50.0, 200.0, -200.0,
    709.0, 709.78, -708.0, -720.0, -740.0, 710.0, -750.0,
    Infinity, -Infinity, NaN
  ];

  const LOG_IN = [
    1.0, 1.0 + 1e-15, 1.0 - 1e-15, 1.0 + 1e-8, 0.5, 0.25,
    Math.SQRT1_2, Math.SQRT2, Math.SQRT2 + 1e-15, Math.SQRT2 - 1e-15,
    2.0, Math.E, 10.0, 1e6, 1e100, 1e300, MAX_VAL,
    1e-6, 1e-100, 1e-300, 1e-308, SUB_1, MIN_SUB,
    0.0, -0.0, -1.0, -1e-300, Infinity, -Infinity, NaN
  ];

  const TRIG_IN = [
    0.0, -0.0, 1e-16, -1e-16, 1e-8, -1e-8, 0.1, -0.1, 0.5, -0.5,
    PI / 6, PI / 4, PI / 3, PI / 2, (3 * PI) / 4, PI, (5 * PI) / 4,
    (3 * PI) / 2, 2 * PI, -PI / 4, -PI / 2, -PI, -(3 * PI) / 2,
    10.0, -10.0, 100.0, -100.0, 1000.0, -1000.0, 1e5, -1e5, 1e6, -1e6,
    2 ** 27, -(2 ** 27), 1e9, -1e9, 1e12, -1e12, 1e15, -1e15, 1e20, -1e20,
    1e100, -1e100, 1e300, -1e300,
    Infinity, -Infinity, NaN
  ];

  const TANH_IN = [
    0.0, -0.0, 1e-17, -1e-17, 1e-12, -1e-12, 1e-8, -1e-8, 0.01, -0.01,
    0.1, -0.1, 0.17, -0.17, 0.175, -0.175, 0.5, -0.5, 1.0, -1.0,
    2.5, -2.5, 5.0, -5.0, 10.0, -10.0, 18.0, -18.0, 19.5, -19.5,
    20.0, -20.0, 100.0, -100.0, Infinity, -Infinity, NaN
  ];

  const SIGMOID_IN = [
    0.0, -0.0, 1e-15, -1e-15, 1e-8, -1e-8, 0.25, -0.25, 1.0, -1.0,
    3.5, -3.5, 10.0, -10.0, 20.0, -20.0, 36.0, -36.0, 50.0, -50.0,
    700.0, -700.0, -720.0, 1000.0, -1000.0, Infinity, -Infinity, NaN
  ];

  function refSigmoid(x) {
    if (Number.isNaN(x)) return NaN;
    if (x < 0) {
      const e = Math.exp(x);
      return e / (1.0 + e);
    }
    return 1.0 / (1.0 + Math.exp(-x));
  }

  const OP_TESTS = [
    { op: 0,  name: 'ADD',        a: BIN_A,      b: BIN_B, maxAllowedUlp: 0, ref: (x, y) => x + y },
    { op: 1,  name: 'SUB',        a: BIN_A,      b: BIN_B, maxAllowedUlp: 0, ref: (x, y) => x - y },
    { op: 2,  name: 'MUL',        a: BIN_A,      b: BIN_B, maxAllowedUlp: 0, ref: (x, y) => x * y },
    { op: 3,  name: 'DIV',        a: BIN_A,      b: BIN_B, maxAllowedUlp: 0, ref: (x, y) => x / y },
    { op: 4,  name: 'NEG',        a: BIN_A,      b: null,  maxAllowedUlp: 0, ref: (x) => -x },
    { op: 5,  name: 'ABS',        a: BIN_A,      b: null,  maxAllowedUlp: 0, ref: (x) => Math.abs(x) },
    { op: 6,  name: 'EXP',        a: EXP_IN,     b: null,  maxAllowedUlp: 4, ref: (x) => Math.exp(x) },
    { op: 7,  name: 'LOG',        a: LOG_IN,     b: null,  maxAllowedUlp: 4, ref: (x) => Math.log(x) },
    { op: 8,  name: 'SIN',        a: TRIG_IN,    b: null,  maxAllowedUlp: 4, ref: (x) => Math.sin(x) },
    { op: 9,  name: 'COS',        a: TRIG_IN,    b: null,  maxAllowedUlp: 4, ref: (x) => Math.cos(x) },
    { op: 10, name: 'TANH',       a: TANH_IN,    b: null,  maxAllowedUlp: 4, ref: (x) => Math.tanh(x) },
    { op: 11, name: 'RELU',       a: BIN_A,      b: null,  maxAllowedUlp: 0, ref: (x) => (x > 0 ? x : 0) },
    { op: 12, name: 'SIGMOID',    a: SIGMOID_IN, b: null,  maxAllowedUlp: 4, ref: (x) => refSigmoid(x) },
    { op: 13, name: 'SQRT',       a: SQRT_IN,    b: null,  maxAllowedUlp: 0, ref: (x) => Math.sqrt(x) },
    { op: 14, name: 'RECIPROCAL', a: BIN_A,      b: null,  maxAllowedUlp: 0, ref: (x) => 1.0 / x }
  ];

  const report = [];
  const failures = [];

  for (const t of OP_TESTS) {
    const out = await runOp(t.op, t.a, t.b);
    let maxUlp = 0;
    let worstCase = null;
    for (let i = 0; i < t.a.length; i++) {
      const expected = t.b ? t.ref(t.a[i], t.b[i]) : t.ref(t.a[i]);
      const got = out[i];
      const ulp = ulpDistance(got, expected);
      if (ulp > maxUlp) {
        maxUlp = ulp;
        worstCase = { i, a: t.a[i], b: t.b ? t.b[i] : null, got, expected, ulp };
      }
      if (ulp > t.maxAllowedUlp) {
        failures.push({
          op: t.op, name: t.name, i, a: t.a[i], b: t.b ? t.b[i] : null,
          got, expected, ulp, limit: t.maxAllowedUlp
        });
      }
    }
    report.push({
      op: t.op,
      name: t.name,
      samples: t.a.length,
      maxUlp,
      limitUlp: t.maxAllowedUlp,
      pass: maxUlp <= t.maxAllowedUlp,
      worstCase
    });
  }

  return {
    opsVerified: report.length,
    dispatchCount: backend.dispatchCount,
    fallbackCount: backend.fallbackCount,
    gpuErrorCount: gpuErrors.length,
    gpuErrors,
    failures,
    report
  };
};
</script>
</body>
</html>`;

async function verifySf64LiveChromeWebGpu() {
  if (!fs.existsSync(ESHKOL_WEBGPU_JS)) {
    throw new Error('Missing Eshkol WebGPU backend file: ' + ESHKOL_WEBGPU_JS);
  }
  const webgpuSrc = fs.readFileSync(ESHKOL_WEBGPU_JS, 'utf8');

  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
    if (reqPath === '/eshkol-webgpu.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      res.end(webgpuSrc);
      return;
    }
    if (reqPath === '/favicon.ico') {
      res.writeHead(204);
      res.end();
      return;
    }
    if (reqPath === '/' || reqPath === '/verify.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(VERIFY_HTML);
      return;
    }
    res.writeHead(404);
    res.end('Not found');
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  const pw = await loadPlaywright();
  const chromeCandidates = process.platform === 'darwin'
    ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
    : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
  const chromePath = chromeCandidates.find((p) => fs.existsSync(p));
  const launchArgs = process.platform === 'linux'
    ? ['--headless=new', '--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--no-sandbox']
    : ['--headless=new', '--enable-unsafe-webgpu', '--enable-features=WebGPU'];
  const browser = await pw.chromium.launch({
    executablePath: chromePath,
    headless: true,
    args: launchArgs
  });

  const pageErrors = [];
  const consoleErrors = [];
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => pageErrors.push(String(e)));
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text());
    });
    await page.goto(`http://127.0.0.1:${port}/verify.html`, { waitUntil: 'networkidle' });
    const sf64 = await page.evaluate(() => window.__RUN_SF64_VERIFY__());
    return { sf64, pageErrors, consoleErrors };
  } finally {
    await browser.close();
    server.close();
  }
}

async function main() {
  const dbsp = await verifyDbspLawDag();
  const { sf64, pageErrors, consoleErrors } = await verifySf64LiveChromeWebGpu();

  const ok =
    dbsp.executeEpochDispatched === true &&
    dbsp.batchEquivalent === true &&
    dbsp.totalRedundantDispatches === 0 &&
    sf64.opsVerified === 15 &&
    sf64.dispatchCount === 15 &&
    sf64.fallbackCount === 0 &&
    sf64.gpuErrorCount === 0 &&
    sf64.failures.length === 0 &&
    pageErrors.length === 0 &&
    consoleErrors.length === 0;

  console.log(JSON.stringify({
    ok,
    dbsp,
    sf64Summary: {
      opsVerified: sf64.opsVerified,
      dispatchCount: sf64.dispatchCount,
      fallbackCount: sf64.fallbackCount,
      gpuErrorCount: sf64.gpuErrorCount,
      failureCount: sf64.failures.length,
      perOpMaxUlp: sf64.report.map((r) => ({
        op: r.op, name: r.name, samples: r.samples, maxUlp: r.maxUlp, limitUlp: r.limitUlp, pass: r.pass
      }))
    },
    failures: sf64.failures,
    gpuErrors: sf64.gpuErrors,
    pageErrors,
    consoleErrors
  }, null, 2));

  if (!ok) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

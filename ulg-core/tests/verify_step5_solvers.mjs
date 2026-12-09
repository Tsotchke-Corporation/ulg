#!/usr/bin/env node
/**
 * @file verify_step5_solvers.mjs
 * @brief ULG 2.0 Step 5 — Live Chrome WebGPU Playwright Verification Suite.
 *
 * Emits fresh WGSL directly from C99 `eshkol_multiphysics_emitter.c` parsing
 * all `.esk` files in `ulg-core/operators/`, launches live Chrome WebGPU via
 * Playwright, and quantitatively verifies all 4 GPU multiphysics solvers with
 * `gpuErrorCount === 0`:
 *   1. Scalar Pressure-Space Geometric MG-PCG: MMS 16^3, 32^3, 64^3 (p >= 1.95),
 *      post-projection ||div(v)||_inf < 1e-5, 3x fewer DOF than velocity-space
 *   2. Unified IPC-PPF Contact Solver: zero CAS spin loops, deterministic colored
 *      GS + CSR gather, |dP| < 1e-6, |dL| < 1e-6, d_min > 0 on 2-body & 8-body
 *      oblique collisions, and fail-closed ERR_CAPACITY when maxPairs < contacts
 *   3. DEC Maxwell / MHD: 120 Yee steps with ferromagnetic mu_r = 5000 core
 *      (|div B| < 1e-6) + 3D Stockham FFT Biot-Savart (k.A_hat = 0, exact B,
 *      zero @workgroup_size(1) kernels)
 *   4. 9-Limb Exact Ledger Workgroup Tree-Reduction: 100,000 simultaneous writers
 *      with mixed 1e10 / 1e-10 magnitudes (0-ULP exact 288-bit match, zero wrap),
 *      non-destructive peek-before-clear, and fail-closed epoch-fenced commit_clear.
 */

import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const WORKTREE = path.resolve(__dirname, '../..');
const OPS_DIR = path.join(WORKTREE, 'ulg-core/operators');
const C_BIN = path.join(WORKTREE, 'ulg-core/build/test_step5_multiphysics');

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

function emitLiveWgslToTempDir() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ulg2-step5-wgsl-'));
  if (fs.existsSync(C_BIN)) {
    execFileSync(C_BIN, ['--emit-only', '--ops-dir', OPS_DIR, '--emit-wgsl-dir', tmpDir], {
      stdio: 'pipe'
    });
    return tmpDir;
  }
  const compilerDir = path.join(WORKTREE, 'ulg-core/compiler');
  const ccCandidates = [process.env.CC, 'clang', 'gcc'].filter(Boolean);
  let ccBin = null;
  for (const cand of ccCandidates) {
    try {
      execFileSync(cand, ['--version'], { stdio: 'ignore' });
      ccBin = cand;
      break;
    } catch {}
  }
  if (!ccBin) {
    throw new Error(`Missing compiled C emitter binary (${C_BIN}) and no C99 compiler found`);
  }
  const emitC = path.join(tmpDir, 'emit_step5_wgsl.c');
  const emitBin = path.join(tmpDir, 'emit_step5_wgsl');
  fs.writeFileSync(emitC, `
#include "eshkol_multiphysics_emitter.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static char* read_all(const char* p) {
  FILE* f = fopen(p, "rb"); if (!f) return NULL;
  fseek(f, 0, SEEK_END); long sz = ftell(f); fseek(f, 0, SEEK_SET);
  if (sz <= 0) { fclose(f); return NULL; }
  char* b = (char*)malloc((size_t)sz + 1u); if (!b) { fclose(f); return NULL; }
  size_t n = fread(b, 1, (size_t)sz, f); fclose(f); b[n] = '\\0'; return b;
}
static int write_all(const char* p, const char* s) {
  FILE* f = fopen(p, "wb"); if (!f) return 0;
  size_t len = strlen(s); size_t n = fwrite(s, 1, len, f); fclose(f); return n == len;
}
int main(int argc, char** argv) {
  if (argc < 3) return 2;
  char p1[512], p2[512], p3[512], p4[512], out[512];
  snprintf(p1, sizeof(p1), "%s/pressure_mg_pcg.esk", argv[1]);
  snprintf(p2, sizeof(p2), "%s/ipc_ppf_contact.esk", argv[1]);
  snprintf(p3, sizeof(p3), "%s/dec_maxwell_mhd.esk", argv[1]);
  snprintf(p4, sizeof(p4), "%s/exact_ledger_tree.esk", argv[1]);
  char *s1 = read_all(p1), *s2 = read_all(p2), *s3 = read_all(p3), *s4 = read_all(p4);
  if (!s1 || !s2 || !s3 || !s4) return 3;
  char *w1 = eshkol_mp_compile_pressure_wgsl_alloc(s1);
  char *w2 = eshkol_mp_compile_ipc_wgsl_alloc(s2);
  char *w3 = eshkol_mp_compile_dec_wgsl_alloc(s3);
  char *w4 = eshkol_mp_compile_ledger_wgsl_alloc(s4);
  if (!w1 || !w2 || !w3 || !w4) return 4;
  snprintf(out, sizeof(out), "%s/pressure_mg_pcg.wgsl", argv[2]); write_all(out, w1);
  snprintf(out, sizeof(out), "%s/ipc_ppf_contact.wgsl", argv[2]); write_all(out, w2);
  snprintf(out, sizeof(out), "%s/dec_maxwell_mhd.wgsl", argv[2]); write_all(out, w3);
  snprintf(out, sizeof(out), "%s/exact_ledger_tree.wgsl", argv[2]); write_all(out, w4);
  free(w1); free(w2); free(w3); free(w4); free(s1); free(s2); free(s3); free(s4);
  return 0;
}
`);
  execFileSync(ccBin, [
    '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-ffp-contract=off',
    `-I${compilerDir}`,
    path.join(compilerDir, 'vm_wgsl_emitter.c'),
    path.join(compilerDir, 'eshkol_multiphysics_emitter.c'),
    emitC, '-lm', '-o', emitBin
  ], { stdio: 'pipe' });
  execFileSync(emitBin, [OPS_DIR, tmpDir], { stdio: 'pipe' });
  return tmpDir;
}

const VERIFY_HTML = `<!doctype html>
<html>
<head><meta charset="utf-8"><title>ULG 2.0 Step 5 WebGPU Verification</title></head>
<body><pre id="status">running...</pre>
<script type="module">
import { createScalarPressureMgPcgOperator } from '/ulg-core/operators/scalarPressureMgPcgGpu.js';
import { createIpcPpfContactOperator, computeRigidSystemInvariants } from '/ulg-core/operators/ipcPpfContactGpu.js';
import { createDecMaxwellMhdOperator } from '/ulg-core/operators/decMaxwellMhdGpu.js';
import { createExactLedgerTreeOperator, EXACT_LEDGER_COMMIT_STATUS } from '/ulg-core/operators/exactLedgerTreeGpu.js';
import { createSphExactMassFormat } from '/ulg-gpu-abi/src/sphExactMassInventory.js';
import { sphExactUnitsFromF32Bits } from '/ulg-gpu-abi/src/sphExactSignedLedger.js';

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERTION FAILED: ' + msg);
}

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
  return res.text();
}

function makeBodyArray(defs) {
  const out = new Float32Array(defs.length * 16);
  for (let i = 0; i < defs.length; i++) {
    const b = defs[i];
    const o = i * 16;
    const invM = b.mass > 0 ? 1.0 / b.mass : 0.0;
    const inert = b.mass > 0 ? 0.4 * b.mass * b.r * b.r : 0.0;
    const invI = inert > 0 ? 1.0 / inert : 0.0;
    out[o + 0] = b.pos[0]; out[o + 1] = b.pos[1]; out[o + 2] = b.pos[2]; out[o + 3] = b.r;
    out[o + 4] = b.vel[0]; out[o + 5] = b.vel[1]; out[o + 6] = b.vel[2]; out[o + 7] = invM;
    out[o + 8] = b.omg[0]; out[o + 9] = b.omg[1]; out[o + 10] = b.omg[2]; out[o + 11] = invI;
    out[o + 12] = 0; out[o + 13] = 0; out[o + 14] = 0; out[o + 15] = b.mass;
  }
  return out;
}

function vec3DiffNorm(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

window.__RUN_STEP5_VERIFY__ = async () => {
  if (!navigator.gpu) throw new Error('WebGPU navigator.gpu unavailable');
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) throw new Error('WebGPU adapter unavailable');
  const device = await adapter.requestDevice();

  const gpuErrors = [];
  device.addEventListener('uncapturederror', (ev) => {
    gpuErrors.push('UNCAPTURED: ' + (ev.error?.message || String(ev.error)));
  });

  async function withErrorScopes(label, fn) {
    device.pushErrorScope('validation');
    device.pushErrorScope('internal');
    device.pushErrorScope('out-of-memory');
    const result = await fn();
    const oom = await device.popErrorScope();
    const internal = await device.popErrorScope();
    const val = await device.popErrorScope();
    if (oom) gpuErrors.push(label + ' OOM: ' + oom.message);
    if (internal) gpuErrors.push(label + ' INTERNAL: ' + internal.message);
    if (val) gpuErrors.push(label + ' VALIDATION: ' + val.message);
    return result;
  }

  const [wgslPressure, wgslIpc, wgslDec, wgslLedger] = await Promise.all([
    fetchText('/wgsl/pressure_mg_pcg.wgsl'),
    fetchText('/wgsl/ipc_ppf_contact.wgsl'),
    fetchText('/wgsl/dec_maxwell_mhd.wgsl'),
    fetchText('/wgsl/exact_ledger_tree.wgsl')
  ]);

  // ==========================================================================
  // 1. Scalar Pressure-Space Geometric MG-PCG (MMS 16^3, 32^3, 64^3 + MAC div)
  // ==========================================================================
  const pressureReport = await withErrorScopes('pressure_mg_pcg', async () => {
    assert(!wgslPressure.includes('@workgroup_size(1)'), 'pressure WGSL must not have @workgroup_size(1)');
    const grids = [16, 32, 64];
    const mms = [];
    for (const n of grids) {
      const op = createScalarPressureMgPcgOperator(device, { nx: n, domainLen: 1.0, wgslSource: wgslPressure });
      const N = n * n * n;
      const h = 1.0 / n;
      const rhs = new Float32Array(N);
      const exact = new Float64Array(N);
      const twoPi = 2.0 * Math.PI;
      const fac = 12.0 * Math.PI * Math.PI;
      for (let iz = 0; iz < n; iz++) {
        const z = (iz + 0.5) * h;
        const sz = Math.sin(twoPi * z);
        for (let iy = 0; iy < n; iy++) {
          const y = (iy + 0.5) * h;
          const syz = Math.sin(twoPi * y) * sz;
          for (let ix = 0; ix < n; ix++) {
            const x = (ix + 0.5) * h;
            const pEx = Math.sin(twoPi * x) * syz;
            const id = (iz * n + iy) * n + ix;
            exact[id] = pEx;
            rhs[id] = fac * pEx;
          }
        }
      }
      const res = await op.solvePressureMgPcg({ rhs, sigma: 0.0, maxIters: 20, tol: 1e-5, zeroMean: true });
      let sumSq = 0;
      let maxErr = 0;
      let meanP = 0;
      for (let i = 0; i < N; i++) meanP += res.pressure[i];
      meanP /= N;
      for (let i = 0; i < N; i++) {
        const e = Math.abs((res.pressure[i] - meanP) - exact[i]);
        sumSq += e * e;
        if (e > maxErr) maxErr = e;
      }
      const l2 = Math.sqrt(sumSq / N);
      assert(res.dofReductionFactor === 3.0 && res.velocitySpaceDof === 3 * res.scalarDof, 'DOF reduction must be 3x');
      mms.push({
        grid: n,
        scalarDof: res.scalarDof,
        velocitySpaceDof: res.velocitySpaceDof,
        dofReductionFactor: res.dofReductionFactor,
        levelsCount: res.levelsCount,
        iterations: res.iterations,
        l2Error: l2,
        linfError: maxErr,
        finalResidualInf: res.finalResidualInf
      });
      op.destroy();
    }
    const order16to32 = Math.log2(mms[0].l2Error / mms[1].l2Error);
    const order32to64 = Math.log2(mms[1].l2Error / mms[2].l2Error);
    assert(order16to32 >= 1.95, 'p(16->32) must be >= 1.95, got ' + order16to32);
    assert(order32to64 >= 1.95, 'p(32->64) must be >= 1.95, got ' + order32to64);

    // MAC velocity projection with spatially varying density rho(x,y,z) in [1.0, 4.0]
    const nMac = 32;
    const NMac = nMac * nMac * nMac;
    const hMac = 1.0 / nMac;
    const velFaces = new Float32Array(NMac * 4);
    const invRho = new Float32Array(NMac);
    const twoPi = 2.0 * Math.PI;
    for (let iz = 0; iz < nMac; iz++) {
      const zc = (iz + 0.5) * hMac;
      const zf = (iz + 1.0) * hMac;
      for (let iy = 0; iy < nMac; iy++) {
        const yc = (iy + 0.5) * hMac;
        const yf = (iy + 1.0) * hMac;
        for (let ix = 0; ix < nMac; ix++) {
          const xc = (ix + 0.5) * hMac;
          const xf = (ix + 1.0) * hMac;
          const id = (iz * nMac + iy) * nMac + ix;
          invRho[id] = 1.0 / (2.5 + 1.5 * Math.sin(twoPi * xc) * Math.cos(twoPi * yc));
          velFaces[4 * id + 0] = Math.sin(twoPi * xf) * Math.cos(twoPi * yc) + 0.3 * Math.cos(twoPi * zc);
          velFaces[4 * id + 1] = Math.cos(twoPi * xc) * Math.sin(twoPi * yf);
          velFaces[4 * id + 2] = 0.5 * Math.sin(twoPi * zf) * Math.cos(twoPi * xc);
        }
      }
    }
    const opMac = createScalarPressureMgPcgOperator(device, { nx: nMac, domainLen: 1.0, wgslSource: wgslPressure });
    const mac = await opMac.projectMacVelocity({ velFaces, invRho, dt: 0.01, maxIters: 25, tol: 1e-6 });
    opMac.destroy();
    assert(mac.preDivInf > 1.0, 'Initial MAC velocity must be non-solenoidal');
    assert(mac.postDivInf < 1e-5, 'Post-projection ||div(v)||_inf must be < 1e-5, got ' + mac.postDivInf +
      ' (iters=' + mac.iterations + ' resInf=' + mac.finalResidualInf + ' preDiv=' + mac.preDivInf + ')');

    return {
      mms,
      order16to32,
      order32to64,
      macProjection: {
        grid: nMac,
        iterations: mac.iterations,
        preDivInf: mac.preDivInf,
        postDivInf: mac.postDivInf,
        postDivL2: mac.postDivL2,
        dofReductionFactor: mac.dofReductionFactor
      }
    };
  });

  // ==========================================================================
  // 2. Unified Eshkol IPC-PPF Contact Solver (Zero CAS, Momentum, ERR_CAPACITY)
  // ==========================================================================
  const ipcReport = await withErrorScopes('ipc_ppf_contact', async () => {
    assert(!wgslIpc.includes('atomicCompareExchangeWeak'), 'ZERO CAS spin loops allowed');
    assert(!wgslIpc.includes('@workgroup_size(1)'), 'ZERO @workgroup_size(1) allowed');

    // Test A: 2-body oblique collision with friction & spin transfer
    const b2Init = makeBodyArray([
      { pos: [-0.36, -0.09, 0.0], r: 0.30, vel: [ 2.2,  0.15,  0.08], omg: [0, 0, 0], mass: 2.0 },
      { pos: [ 0.36,  0.09, 0.0], r: 0.25, vel: [-1.8, -0.10, -0.05], omg: [0, 0, 0], mass: 1.25 }
    ]);
    const inv2_0 = computeRigidSystemInvariants(b2Init, 2);
    const op2 = createIpcPpfContactOperator(device, { bodyCount: 2, maxPairs: 4, wgslSource: wgslIpc });
    op2.writeBodies(b2Init);
    let minGap2 = inv2_0.dMin;
    let totalImp2 = 0;
    for (let blk = 0; blk < 12; blk++) {
      op2.stepSubsteps({
        numSubsteps: 10, dt: 0.0015, dHat: 0.04, kappa: 3.0e3,
        restitution: 0.85, muFriction: 0.40, broadMargin: 0.03
      });
      const st = await op2.readState();
      if (st.invariants.dMin < minGap2) minGap2 = st.invariants.dMin;
      totalImp2 += st.status.impulseCount;
      assert(!st.status.errCapacity && !st.status.errInterpenetration, '2-body error flags must be 0');
    }
    const st2End = await op2.readState();
    op2.destroy();
    const dP2 = vec3DiffNorm(st2End.invariants.P, inv2_0.P);
    const dL2 = vec3DiffNorm(st2End.invariants.L, inv2_0.L);
    const spinMag2 = Math.hypot(st2End.bodies[8], st2End.bodies[9], st2End.bodies[10]);
    assert(totalImp2 > 0 && spinMag2 > 0.05, '2-body oblique collision must impart impulse & spin');
    assert(dP2 < 1e-6, '2-body |dP| must be < 1e-6, got ' + dP2);
    assert(dL2 < 1e-6, '2-body |dL| must be < 1e-6, got ' + dL2 + ' dP=' + dP2 + ' L0=' + JSON.stringify(inv2_0.L) + ' L1=' + JSON.stringify(st2End.invariants.L) + ' imp=' + totalImp2 + ' dMin=' + minGap2);
    assert(minGap2 > 0.0, '2-body d_min must be > 0, got ' + minGap2);

    // Test B: 8-body multi-body oblique cluster collision
    const defs8 = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i * 2.0 * Math.PI) / 8.0;
      const rad = 0.72;
      const bx = rad * Math.cos(ang);
      const by = rad * Math.sin(ang);
      const bz = ((i & 1) ? 0.07 : -0.07);
      // Oblique inward velocity (radial + tangential swirl)
      const vx = -1.6 * Math.cos(ang) - 0.35 * Math.sin(ang);
      const vy = -1.6 * Math.sin(ang) + 0.35 * Math.cos(ang);
      const vz = ((i & 1) ? -0.15 : 0.15);
      defs8.push({
        pos: [bx, by, bz],
        r: 0.16 + 0.02 * (i % 3),
        vel: [vx, vy, vz],
        omg: [0, 0, 0],
        mass: 1.0 + 0.35 * (i % 4)
      });
    }
    const b8Init = makeBodyArray(defs8);
    const inv8_0 = computeRigidSystemInvariants(b8Init, 8);
    const op8 = createIpcPpfContactOperator(device, { bodyCount: 8, maxPairs: 64, wgslSource: wgslIpc });
    op8.writeBodies(b8Init);
    let minGap8 = inv8_0.dMin;
    let totalImp8 = 0;
    for (let blk = 0; blk < 20; blk++) {
      op8.stepSubsteps({
        numSubsteps: 10, dt: 0.0012, dHat: 0.045, kappa: 4.0e3,
        restitution: 0.80, muFriction: 0.30, broadMargin: 0.03
      });
      const st = await op8.readState();
      if (st.invariants.dMin < minGap8) minGap8 = st.invariants.dMin;
      totalImp8 += st.status.impulseCount;
      assert(!st.status.errCapacity && !st.status.errInterpenetration, '8-body error flags must be 0');
    }
    const st8End = await op8.readState();
    // Exercise deterministic CSR gather pass repeatedly (zero leaks + OOB neighbor guard)
    for (let rep = 0; rep < 3; rep++) {
      await op8.runCsrGatherPass({
        csrOffsets: new Uint32Array([0, 2, 3, 3, 3, 3, 3, 3, 3]),
        csrNeighbors: new Uint32Array([1, 999, 0]),
        dt: 0.001, dHat: 0.5, kappa: 1.0e2
      });
    }
    op8.destroy();
    const dP8 = vec3DiffNorm(st8End.invariants.P, inv8_0.P);
    const dL8 = vec3DiffNorm(st8End.invariants.L, inv8_0.L);
    assert(totalImp8 > 0, '8-body cluster must generate contact impulses');
    assert(dP8 < 1e-6, '8-body |dP| must be < 1e-6, got ' + dP8);
    assert(dL8 < 1e-6, '8-body |dL| must be < 1e-6, got ' + dL8);
    assert(minGap8 > 0.0, '8-body d_min must be > 0, got ' + minGap8);

    // Test C: Deterministic fail-closed sticky ERR_CAPACITY overflow across multi-substep batch
    // (6 close bodies = 15 pairs on substep 0, flying apart quickly -> sticky errCapacity must survive all substeps!)
    const defsOv = [];
    for (let i = 0; i < 6; i++) {
      const a = (i * 2.0 * Math.PI) / 6.0;
      defsOv.push({
        pos: [0.22 * Math.cos(a), 0.22 * Math.sin(a), 0.0],
        r: 0.10, vel: [40.0 * Math.cos(a), 40.0 * Math.sin(a), 0.0], omg: [0, 0, 0], mass: 1.0
      });
    }
    const opOv = createIpcPpfContactOperator(device, { bodyCount: 6, maxPairs: 4, wgslSource: wgslIpc });
    const ovBodies = makeBodyArray(defsOv);
    // Also test m_a fallback when aux.w (mass) is omitted (0.0) while invM > 0
    ovBodies[15] = 0.0;
    opOv.writeBodies(ovBodies);
    opOv.stepSubsteps({ numSubsteps: 1, dt: 0.001, dHat: 0.40, kappa: 100.0, broadMargin: 0.20 });
    const stOv = await opOv.readState();
    // Run a 4-substep batch where substep 0 overflows and substeps 1..3 separate cleanly
    opOv.writeBodies(ovBodies);
    opOv.stepSubsteps({ numSubsteps: 4, dt: 0.02, dHat: 0.40, kappa: 100.0, broadMargin: 0.20 });
    const stOvSticky = await opOv.readState();
    opOv.destroy();
    assert(stOv.status.errCapacity === true, 'ERR_CAPACITY_BIT must fire when contacts exceed maxPairs');
    assert(stOv.status.rawPairCount === 15 && stOv.status.activePairCount === 4,
      'Expected rawPairCount=15, activePairCount=4, got ' + JSON.stringify(stOv.status));
    assert(stOvSticky.status.errCapacity === true && stOvSticky.status.rawPairCount === 0,
      'Sticky ERR_CAPACITY_BIT must persist across later non-overflowing substeps, got ' + JSON.stringify(stOvSticky.status));

    return {
      hasCasSpinLoop: false,
      twoBodyOblique: { dP: dP2, dL: dL2, dMin: minGap2, spinMag: spinMag2, impulseCount: totalImp2 },
      eightBodyCluster: { dP: dP8, dL: dL8, dMin: minGap8, impulseCount: totalImp8 },
      errCapacityGate: stOv.status
    };
  });

  // ==========================================================================
  // 3. Eshkol DEC Maxwell / MHD + 3D Stockham FFT Biot-Savart
  // ==========================================================================
  const decReport = await withErrorScopes('dec_maxwell_mhd', async () => {
    assert(!wgslDec.includes('@workgroup_size(1)'), 'DEC/FFT WGSL must have ZERO @workgroup_size(1)');
    const n = 16;
    const N = n * n * n;
    const h = 1.0 / n;
    const dt = 0.45 * h / Math.sqrt(3.0);

    const op = createDecMaxwellMhdOperator(device, { nx: n, domainLen: 1.0, wgslSource: wgslDec });
    const e0 = new Float32Array(N * 4);
    const b0 = new Float32Array(N * 4);
    const muR = new Float32Array(N * 4);
    const jSrc = new Float32Array(N * 4);
    let ironCells = 0;
    for (let iz = 0; iz < n; iz++) {
      for (let iy = 0; iy < n; iy++) {
        for (let ix = 0; ix < n; ix++) {
          const id = (iz * n + iy) * n + ix;
          const inIron = (ix >= 5 && ix <= 10 && iy >= 5 && iy <= 10 && iz >= 5 && iz <= 10);
          const mr = inIron ? 5000.0 : 1.0;
          if (inIron) ironCells++;
          muR[4 * id + 0] = mr;
          muR[4 * id + 1] = mr;
          muR[4 * id + 2] = mr;
          muR[4 * id + 3] = 1.0; // eps_r
          const cx = (ix + 0.5) * h - 0.5;
          const cy = (iy + 0.5) * h - 0.5;
          const env = 0.05 * Math.exp(-35.0 * (cx * cx + cy * cy));
          jSrc[4 * id + 0] = -cy * env;
          jSrc[4 * id + 1] =  cx * env;
        }
      }
    }
    op.uploadYeeState({ eField: e0, bField: b0, muRFaces: muR, jSource: jSrc });
    op.stepYeeDec({ steps: 120, dt, invMu0: 1.0, invEps0: 1.0 });
    const yeeDiag = await op.measureYeeDiagnostics();

    // Verify unbounded ferromagnetic iron core ratio B / H == 5000.0
    let maxBIron = 0, maxHIron = 0;
    for (let iz = 5; iz <= 10; iz++) {
      for (let iy = 5; iy <= 10; iy++) {
        for (let ix = 5; ix <= 10; ix++) {
          const id = (iz * n + iy) * n + ix;
          const bm = Math.hypot(yeeDiag.bField[4 * id], yeeDiag.bField[4 * id + 1], yeeDiag.bField[4 * id + 2]);
          const hm = Math.hypot(yeeDiag.hField[4 * id], yeeDiag.hField[4 * id + 1], yeeDiag.hField[4 * id + 2]);
          if (bm > maxBIron) maxBIron = bm;
          if (hm > maxHIron) maxHIron = hm;
        }
      }
    }
    const ironMuRatio = maxBIron / Math.max(maxHIron, 1e-30);
    assert(yeeDiag.maxB > 1e-3, 'DEC Yee field must excite cleanly');
    assert(Math.abs(ironMuRatio - 5000.0) < 0.5, 'Iron core B/H ratio must equal 5000.0, got ' + ironMuRatio);
    assert(yeeDiag.maxAbsDivB < 1e-6, 'DEC f32 max |div B| must be < 1e-6, got ' + yeeDiag.maxAbsDivB);

    // 3D Stockham FFT Biot-Savart / Coulomb-Gauge Vector Potential test
    // J(x,y,z) = (0, sin(2*pi*x), 0.5*cos(2*pi*y)) + longitudinal noise grad(cos(2*pi*x))
    // Coulomb projection kills longitudinal component; exact B_x = -(0.5/(2pi))*sin(2pi*y), B_z = (1/(2pi))*cos(2pi*x)
    const jFft = new Float32Array(N * 4);
    const twoPi = 2.0 * Math.PI;
    for (let iz = 0; iz < n; iz++) {
      for (let iy = 0; iy < n; iy++) {
        const y = iy * h;
        for (let ix = 0; ix < n; ix++) {
          const x = ix * h;
          const id = (iz * n + iy) * n + ix;
          jFft[4 * id + 0] = 0.7 * Math.sin(twoPi * x); // purely longitudinal (k || Jx) -> projected to 0!
          jFft[4 * id + 1] = Math.sin(twoPi * x);       // transverse -> Bz = (1/2pi) cos(2pi*x)
          jFft[4 * id + 2] = 0.5 * Math.cos(twoPi * y); // transverse -> Bx = -(0.5/2pi) sin(2pi*y)
        }
      }
    }
    const bs = await op.solveBiotSavart3dFft({ jReal: jFft, mu0: 1.0 });
    op.destroy();

    let maxBErr = 0;
    let maxAErr = 0;
    for (let iz = 0; iz < n; iz++) {
      for (let iy = 0; iy < n; iy++) {
        const y = iy * h;
        for (let ix = 0; ix < n; ix++) {
          const x = ix * h;
          const id = (iz * n + iy) * n + ix;
          const exAy = Math.sin(twoPi * x) / (twoPi * twoPi);
          const exAz = 0.5 * Math.cos(twoPi * y) / (twoPi * twoPi);
          const exBx = -0.5 * Math.sin(twoPi * y) / twoPi;
          const exBz = Math.cos(twoPi * x) / twoPi;
          const ea = Math.max(
            Math.abs(bs.aField[4 * id + 0] - 0.0),
            Math.abs(bs.aField[4 * id + 1] - exAy),
            Math.abs(bs.aField[4 * id + 2] - exAz)
          );
          const eb = Math.max(
            Math.abs(bs.bField[4 * id + 0] - exBx),
            Math.abs(bs.bField[4 * id + 1] - 0.0),
            Math.abs(bs.bField[4 * id + 2] - exBz)
          );
          if (ea > maxAErr) maxAErr = ea;
          if (eb > maxBErr) maxBErr = eb;
        }
      }
    }
    assert(bs.maxAbsKDotA < 1e-6, 'Coulomb gauge max|k.A_hat| must be < 1e-6, got ' + bs.maxAbsKDotA);
    assert(bs.maxAbsKDotB < 1e-6, 'Solenoidal max|k.B_hat| must be < 1e-6, got ' + bs.maxAbsKDotB);
    assert(maxBErr < 1e-5 && maxAErr < 1e-5, '3D FFT Biot-Savart exact error must be < 1e-5, got B=' + maxBErr + ' A=' + maxAErr);

    // H13 & M7 verification:
    // (a) Nonzero initial divergence-free B0 preserved across DEC Yee steps (never erased on step 1)
    // (b) Non-cubic grid (16 x 8 x 16) exact per-axis inv_h & k_scale + Nyquist zeroing (Im(B) == 0)
    const nxNc = 16, nyNc = 8, nzNc = 16;
    const NNc = nxNc * nyNc * nzNc;
    const opNc = createDecMaxwellMhdOperator(device, {
      nx: nxNc, ny: nyNc, nz: nzNc, domainLen: 1.0, wgslSource: wgslDec
    });
    const b0Nc = new Float32Array(NNc * 4);
    const muRNc = new Float32Array(NNc * 4);
    const jZeroNc = new Float32Array(NNc * 4);
    const eZeroNc = new Float32Array(NNc * 4);
    for (let iz = 0; iz < nzNc; iz++) {
      for (let iy = 0; iy < nyNc; iy++) {
        for (let ix = 0; ix < nxNc; ix++) {
          const id = (iz * nyNc + iy) * nxNc + ix;
          // Uniform B0_z = 0.25 (strictly divergence-free, zero curl -> E stays 0, B stays 0.25!)
          b0Nc[4 * id + 2] = 0.25;
          muRNc[4 * id + 0] = 1.0; muRNc[4 * id + 1] = 1.0; muRNc[4 * id + 2] = 1.0; muRNc[4 * id + 3] = 1.0;
        }
      }
    }
    opNc.uploadYeeState({ eField: eZeroNc, bField: b0Nc, muRFaces: muRNc, jSource: jZeroNc });
    opNc.stepYeeDec({ steps: 10, dt: 0.01, invMu0: 1.0, invEps0: 1.0 });
    const diagNc = await opNc.measureYeeDiagnostics();
    let maxB0Drift = 0;
    for (let i = 0; i < NNc; i++) {
      const d = Math.abs(diagNc.bField[4 * i + 2] - 0.25);
      if (d > maxB0Drift) maxB0Drift = d;
    }
    assert(maxB0Drift < 1e-6 && diagNc.maxAbsDivB < 1e-6,
      'Nonzero initial B0 was not preserved on non-cubic grid: drift=' + maxB0Drift + ' divB=' + diagNc.maxAbsDivB);

    // Non-cubic 16x8x16 FFT Biot-Savart with Nyquist alternating checkerboard component -> Im(B) must vanish
    const jNc = new Float32Array(NNc * 4);
    for (let iz = 0; iz < nzNc; iz++) {
      for (let iy = 0; iy < nyNc; iy++) {
        const y = iy / nyNc;
        for (let ix = 0; ix < nxNc; ix++) {
          const x = ix / nxNc;
          const id = (iz * nyNc + iy) * nxNc + ix;
          jNc[4 * id + 1] = Math.sin(twoPi * x) + 0.2 * ((ix & 1) ? 1.0 : -1.0); // includes X-Nyquist mode!
          jNc[4 * id + 2] = 0.5 * Math.cos(twoPi * y);
        }
      }
    }
    const bsNc = await opNc.solveBiotSavart3dFft({ jReal: jNc, mu0: 1.0 });
    opNc.destroy();
    assert(bsNc.maxAbsBImag < 1e-5, 'Unpaired Nyquist imaginary curl residual must be < 1e-5, got ' + bsNc.maxAbsBImag);
    assert(bsNc.maxAbsKDotA < 1e-6 && bsNc.maxAbsKDotB < 1e-6, 'Non-cubic FFT Biot-Savart gauge check failed');

    return {
      yee120Steps: {
        grid: n,
        ironCells,
        ironMuRatio,
        maxB: yeeDiag.maxB,
        maxAbsDivB: yeeDiag.maxAbsDivB,
        relDivB: yeeDiag.maxAbsDivB / (yeeDiag.maxB * n),
        l2DivB: yeeDiag.l2DivB
      },
      fftBiotSavart: {
        grid: n,
        hasWorkgroupSize1: bs.hasWorkgroupSize1,
        maxAbsKDotA: bs.maxAbsKDotA,
        maxAbsKDotB: bs.maxAbsKDotB,
        maxAErr,
        maxBErr,
        nonCubicB0PreservedDrift: maxB0Drift,
        nonCubicNyquistMaxBImag: bsNc.maxAbsBImag
      }
    };
  });

  // ==========================================================================
  // 4. 9-Limb Exact Ledger Workgroup Tree-Reduction (100,000 Writers + Peek)
  // ==========================================================================
  const ledgerReport = await withErrorScopes('exact_ledger_tree', async () => {
    assert(!wgslLedger.includes('@workgroup_size(1)'), 'Ledger WGSL must have ZERO @workgroup_size(1)');
    assert(wgslLedger.includes('eshkol_ledger_conservation_drift'), 'Ledger WGSL must emit spec->drift_expr helper');
    const format = createSphExactMassFormat({ wordCount: 9, quantumExponent: -149 });
    const N = 100000;
    const writers = new Float32Array(N);
    const u32View = new Uint32Array(writers.buffer);

    // 25k +1e10, 25k -1e10 (cancel identically in 288-bit, destroy naive f32!),
    // 25k +1e-10 (exact small masses), 25k mixed normal & subnormal f32 values
    for (let i = 0; i < 25000; i++) writers[i] = 1e10;
    for (let i = 25000; i < 50000; i++) writers[i] = 1e-10;
    for (let i = 50000; i < 75000; i++) writers[i] = -1e10;
    for (let i = 75000; i < 100000; i++) {
      const k = i - 75000;
      if (k === 0) {
        u32View[i] = 1; // smallest positive f32 subnormal = 2^-149!
      } else if (k % 3 === 0) {
        writers[i] = 1.25;
      } else if (k % 3 === 1) {
        writers[i] = -0.5;
      } else {
        writers[i] = 0.0009765625; // 2^-10 exact
      }
    }

    // Compute exact host BigInt ground truth & naive f32 comparison
    let expectedUnits1 = 0n;
    let naiveF32 = 0.0;
    for (let i = 0; i < N; i++) {
      expectedUnits1 += sphExactUnitsFromF32Bits(u32View[i], format);
      naiveF32 = Math.fround(naiveF32 + writers[i]);
    }

    const op = createExactLedgerTreeOperator(device, { maxWriters: 131072, wgslSource: wgslLedger });
    // M6: verify Float32Array type enforcement rejects Float64Array fail-closed
    let rejectedNonF32 = false;
    try {
      op.accumulateF32Array(new Float64Array([1.0, 2.0]));
    } catch (e) {
      rejectedNonF32 = e instanceof TypeError;
    }
    assert(rejectedNonF32, 'accumulateF32Array must reject non-Float32Array with TypeError');
    op.accumulateF32Array(writers);

    // Non-destructive peek #1 & #2
    const peek1 = await op.peekLedger();
    const peek2 = await op.peekLedger();
    assert(peek1.errorFlags === 0, 'Ledger errorFlags must be 0, got ' + peek1.errorFlags);
    assert(peek1.writerCount === N, 'Expected writerCount=100000, got ' + peek1.writerCount);
    assert(peek1.exactUnits === expectedUnits1, '0-ULP 288-bit mismatch on 100,000 writers!');
    assert(peek2.exactUnits === peek1.exactUnits && peek2.epoch === peek1.epoch,
      'Repeated peek must be non-destructive and bit-identical');

    // Second batch of 1,000 writers while ledger still holds batch 1
    const batch2 = new Float32Array(1000).fill(3.5);
    const b2Bits = new Uint32Array(batch2.buffer);
    let expectedUnits2 = expectedUnits1;
    for (let i = 0; i < batch2.length; i++) {
      expectedUnits2 += sphExactUnitsFromF32Bits(b2Bits[i], format);
    }
    op.accumulateF32Array(batch2);

    // Attempt commit_clear with STALE epoch (peek1.epoch) -> MUST FAIL CLOSED & preserve totals!
    const staleClear = await op.commitClearLedger(peek1.epoch);
    assert(staleClear.committed === false && staleClear.commitStatus === EXACT_LEDGER_COMMIT_STATUS.ERR_EPOCH_MISMATCH,
      'Stale epoch commit_clear must fail closed with ERR_EPOCH_MISMATCH');
    const peekAfterStale = await op.peekLedger();
    assert(peekAfterStale.exactUnits === expectedUnits2 && peekAfterStale.writerCount === N + 1000,
      'Fail-closed stale commit_clear must NOT destroy in-flight totals');

    // Valid epoch-fenced commit_clear -> clears cleanly & returns exact drained total
    const validClear = await op.commitClearLedger(peekAfterStale.epoch);
    assert(validClear.committed === true && validClear.exactUnits === expectedUnits2,
      'Valid epoch commit_clear must return exact drained 288-bit total');
    const peekAfterClear = await op.peekLedger();
    assert(peekAfterClear.exactUnits === 0n && peekAfterClear.writerCount === 0,
      'Ledger must be zeroed after committed clear');
    op.destroy();

    return {
      writersTested: N,
      zeroUlpExactMatch: true,
      limbsHex: Array.from(peek1.limbs).map((w) => w.toString(16).padStart(8, '0')),
      projectedF32: peek1.projectedF32,
      naiveF32Sum: naiveF32,
      nonDestructivePeekVerified: true,
      staleEpochRejectedFailClosed: true,
      validEpochClearVerified: true
    };
  });

  const out = {
    gpuErrorCount: gpuErrors.length,
    gpuErrors,
    adapterInfo: {
      vendor: adapter.info?.vendor || 'unknown',
      architecture: adapter.info?.architecture || 'unknown',
      device: adapter.info?.device || 'unknown'
    },
    pressureReport,
    ipcReport,
    decReport,
    ledgerReport
  };
  document.getElementById('status').textContent = JSON.stringify(out, null, 2);
  return out;
};
</script>
</body>
</html>
`;

const MIME = {
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.wgsl': 'text/plain',
  '.esk': 'text/plain',
  '.json': 'application/json',
  '.html': 'text/html'
};

async function main() {
  const wgslDir = emitLiveWgslToTempDir();
  const server = http.createServer((req, res) => {
    const reqPath = (req.url || '/').split('?')[0];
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
    let filePath = null;
    if (reqPath.startsWith('/wgsl/')) {
      filePath = path.join(wgslDir, path.basename(reqPath));
    } else {
      filePath = path.join(WORKTREE, reqPath.replace(/^\/+/, ''));
    }
    if (!filePath || !fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
    const ext = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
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
    const result = await page.evaluate(() => window.__RUN_STEP5_VERIFY__());

    const ok = result.gpuErrorCount === 0 && pageErrors.length === 0 && consoleErrors.length === 0;
    console.log(JSON.stringify({ ok, pageErrors, consoleErrors, result }, null, 2));
    if (!ok) {
      process.exitCode = 1;
    }
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(wgslDir, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

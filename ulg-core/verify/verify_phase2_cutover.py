#!/usr/bin/env python3
"""
ULG 2.0 Phase 2 — Live Chrome WebGPU Playwright Verification Suite.
File: ulg-core/verify/verify_phase2_cutover.py

Emits fresh WGSL directly from compiled C99 Eshkol emitters
(`test_step5_multiphysics` and `test_phase2_facilities`), launches live Chrome
WebGPU via Playwright (keeping all Metal buffers << 64 MB), and quantitatively
verifies with `gpuErrorCount === 0`:
  1. `decMaxwellMhdGpu.js`:
     - 10^12:1 Copper-Air 3D 53-bit `sf64` AMG-PCG (`sigma_Cu = 5.96e7`,
       `sigma_air = 5.96e-5`): relative error vs exact analytic & f64 ref < 1e-10
     - Maxwell Stress Tensor `T_ij` ferromagnetic air-gap force (`mu_r = 5000`,
       `B = 1.2 T`): relative error vs `B^2 A / (2 mu0)` < 1e-3 & zero air force
  2. All 4 Eshkol-emitted facility WGSL shaders (`@workgroup_size(64)`, zero wg(1)):
     - Compressible Multiphase FVM (HLLC + MUSCL-Hancock Sod shock tube)
     - 6-Group Discrete-Ordinates Neutronics + 6 Delayed Precursors
     - Stiff Rosenbrock-2 Arrhenius Chemistry (exact C,H,O,N,Fe conservation)
     - Relativistic Vay & Boris Cyclotron Pusher (`|dgamma|/gamma0 < 1e-5`)
  3. Phase-Segregated Helmholtz Free-Energy EOS WGSL shader:
     - Exact Maxwell relation `|(dP/dT)_V - (dS/dV)_T| < 1e-5`
     - C^1 smooth cavitation regularization across spinodal (`K_reg > 0, c^2 > 0`)
  4. Monotonic K-Slot Ring Epoch Scheduler (`createMonotonicRingEpochScheduler`):
     - 16-step live GPU compute burst -> 4 batched `queue.submit` calls,
       ZERO `onSubmittedWorkDone` calls inside the 16-step burst!
"""
import http.server
import json
import os
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ModuleNotFoundError:
    sync_playwright = None

WT = Path(__file__).resolve().parents[2]
OPS_DIR = WT / "ulg-core/operators"
STEP5_BIN = WT / "ulg-core/build/test_step5_multiphysics"
FAC_BIN = WT / "ulg-core/build/test_phase2_facilities"

TEST_HTML = """<!doctype html>
<html>
<head><meta charset="utf-8"><title>ULG 2.0 Phase 2 Live WebGPU Verification</title></head>
<body><pre id="out">running...</pre>
<script type="module">
import {
  MU0_SI,
  createDecMaxwellMhdOperator,
  computeMaxwellStressF64Reference,
  solvePotentialF64Reference
} from '/ulg-core/operators/decMaxwellMhdGpu.js';
import {
  createHllcMultiphaseFvmOperator,
  createSixGroupNeutronicsOperator,
  createStiffRosenbrockChemistryOperator,
  createRelativisticVayBorisOperator
} from '/ulg-core/operators/facilitiesOperatorsGpu.js';
import {
  DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS,
  createHelmholtzPhaseEosOperator,
  evaluateHelmholtzPhaseEosF64
} from '/ulg-core/operators/helmholtzPhaseEosGpu.js';
import {
  createMonotonicRingEpochScheduler
} from '/ulg-core/operators/ringEpochScheduler.js';

function assert(cond, msg) {
  if (!cond) throw new Error('ASSERT FAILED: ' + msg);
}

async function fetchText(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('HTTP ' + res.status + ' for ' + url);
  return res.text();
}

window.__RUN_PHASE2_WEBGPU__ = async () => {
  if (!navigator.gpu) throw new Error('WebGPU unavailable');
  let adapter = await navigator.gpu.requestAdapter();
  if (!adapter) {
    await new Promise((r) => setTimeout(r, 200));
    adapter = await navigator.gpu.requestAdapter();
  }
  if (!adapter) throw new Error('WebGPU adapter unavailable');
  const device = await adapter.requestDevice();

  const gpuErrors = [];
  device.addEventListener('uncapturederror', (e) => {
    gpuErrors.push('UNCAPTURED: ' + (e.error?.message || String(e.error)));
  });

  async function withScopes(label, fn) {
    device.pushErrorScope('validation');
    device.pushErrorScope('internal');
    device.pushErrorScope('out-of-memory');
    const r = await fn();
    const oom = await device.popErrorScope();
    const internal = await device.popErrorScope();
    const val = await device.popErrorScope();
    if (oom) gpuErrors.push(label + ' OOM: ' + oom.message);
    if (internal) gpuErrors.push(label + ' INTERNAL: ' + internal.message);
    if (val) gpuErrors.push(label + ' VALIDATION: ' + val.message);
    return r;
  }

  const [wgslDec, wgslFvm, wgslNuc, wgslChem, wgslAcc, wgslHel] = await Promise.all([
    fetchText('/wgsl/dec_maxwell_mhd.wgsl'),
    fetchText('/wgsl/fvm_hllc_muscl.wgsl'),
    fetchText('/wgsl/neutronics_6group_sn.wgsl'),
    fetchText('/wgsl/chem_rosenbrock2.wgsl'),
    fetchText('/wgsl/accel_vay_boris.wgsl'),
    fetchText('/wgsl/helmholtz_phase_eos.wgsl')
  ]);

  for (const [name, src] of [
    ['dec', wgslDec], ['fvm', wgslFvm], ['nuc', wgslNuc],
    ['chem', wgslChem], ['acc', wgslAcc], ['hel', wgslHel]
  ]) {
    assert(!/@workgroup_size\\s*\\(\\s*1\\b/.test(src), name + ' WGSL contains forbidden wg_size(1)');
  }

  // ==========================================================================
  // 1. DEC Maxwell Stress Tensor (mu_r=5000 air gap) & 10^12:1 sf64 AMG-PCG
  // ==========================================================================
  const decReport = await withScopes('dec_stress_and_sf64_amg_pcg', async () => {
    const n = 16;
    const N = n * n * n;
    const op = createDecMaxwellMhdOperator(device, { nx: n, domainLen: 1.0, wgslSource: wgslDec });

    // 1A. Ferromagnetic air-gap force F_gap = B^2 A / (2 mu0)
    const bField = new Float32Array(N * 4);
    const muR = new Float32Array(N);
    const poleMask = new Float32Array(N);
    const airMask = new Float32Array(N);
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
    const gpuPole = await op.computeMaxwellStressForce({ bField, muR, bodyMask: poleMask, mu0: MU0_SI, bcMode: 0 });
    const gpuAir = await op.computeMaxwellStressForce({ bField, muR, bodyMask: airMask, mu0: MU0_SI, bcMode: 0 });
    const refPole = computeMaxwellStressF64Reference({ nx: n, bField, muR, bodyMask: poleMask, mu0: MU0_SI, bcMode: 0 });
    const fIdeal = (B0 * B0 * 1.0) / (2.0 * MU0_SI);
    const relErrVsIdeal = Math.abs(gpuPole.totalForce[2] - fIdeal) / fIdeal;
    const relErrVsF64 = Math.abs(gpuPole.totalForce[2] - refPole.totalForce[2]) / Math.abs(refPole.totalForce[2]);
    assert(relErrVsIdeal < 1e-3, 'GPU MST air-gap force rel err vs ideal: ' + relErrVsIdeal);
    assert(relErrVsF64 < 1e-4, 'GPU MST air-gap force rel err vs f64 ref: ' + relErrVsF64);
    assert(Math.abs(gpuAir.totalForce[2]) / fIdeal < 1e-5, 'Expected negligible relative force in air gap, got ' + (gpuAir.totalForce[2] / fIdeal));

    // 1B. 10^12:1 Copper-Air conductivity jump (sigma_Cu = 5.96e7, sigma_air = 5.96e-5)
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
    const gpuPhi = await op.solvePotentialSf64AmgPcg({
      sigma, dirichletMask: bcMask, dirichletVal: bcVal, maxIters: 24
    });
    const refPhi = solvePotentialF64Reference({
      nx: n, sigma, dirichletMask: bcMask, dirichletVal: bcVal, maxIters: 24, tol: 1e-13
    });
    // Exact 1D harmonic resistor solution
    let rTot = 0;
    const gArr = [];
    for (let ix = 0; ix < n - 1; ix++) {
      const sa = ix < 8 ? 5.96e7 : 5.96e-5;
      const sb = (ix + 1) < 8 ? 5.96e7 : 5.96e-5;
      const gf = (2.0 * sa * sb) / (sa + sb);
      gArr.push(gf);
      rTot += 1.0 / gf;
    }
    const J = 1.0 / rTot;
    let maxGpuVsAnalytic = 0;
    let maxGpuVsF64Ref = 0;
    let rAcc = 0;
    for (let ix = 0; ix < n; ix++) {
      const exact = 1.0 - J * rAcc;
      for (let iy = 0; iy < n; iy++) {
        for (let iz = 0; iz < n; iz++) {
          const id = (iz * n + iy) * n + ix;
          maxGpuVsAnalytic = Math.max(maxGpuVsAnalytic, Math.abs(gpuPhi.phiF64[id] - exact));
          maxGpuVsF64Ref = Math.max(maxGpuVsF64Ref, Math.abs(gpuPhi.phiF64[id] - refPhi.phiF64[id]));
        }
      }
      if (ix < n - 1) rAcc += 1.0 / gArr[ix];
    }
    assert(maxGpuVsAnalytic < 1e-10, 'GPU sf64 10^12:1 AMG-PCG max err vs analytic: ' + maxGpuVsAnalytic);
    assert(maxGpuVsF64Ref < 1e-10, 'GPU sf64 10^12:1 AMG-PCG max err vs f64 ref: ' + maxGpuVsF64Ref);
    assert(gpuPhi.converged === true && gpuPhi.iterations < 24, 'Expected early AMG-PCG convergence (< 24 iters), got ' + gpuPhi.iterations);
    op.destroy();

    // 1C. Anisotropic 16x16x4 MG coarsening + overflow-free harmonic mean at sigma = 1e200 / 1e188
    const ax = 16, ay = 16, az = 4, aN = ax * ay * az;
    const anisoOp = createDecMaxwellMhdOperator(device, { nx: ax, ny: ay, nz: az, domainLen: 1.0, wgslSource: wgslDec });
    const aSig = new Float64Array(aN);
    const aMask = new Uint8Array(aN);
    const aVal = new Float64Array(aN);
    for (let iz = 0; iz < az; iz++) {
      for (let iy = 0; iy < ay; iy++) {
        for (let ix = 0; ix < ax; ix++) {
          const id = (iz * ay + iy) * ax + ix;
          // sigma = 1e200 would overflow sa * sb (1e400 = Inf) without max-scaled harmonic mean!
          aSig[id] = ix < 8 ? 1e200 : 1e188;
          if (ix === 0) { aMask[id] = 1; aVal[id] = 1.0; }
          else if (ix === ax - 1) { aMask[id] = 1; aVal[id] = 0.0; }
        }
      }
    }
    const anisoSol = await anisoOp.solvePotentialSf64AmgPcg({
      sigma: aSig, dirichletMask: aMask, dirichletVal: aVal, maxIters: 28, tol: 1e-12
    });
    assert(anisoSol.levelsCount >= 3, 'Expected anisotropic 16x16x4 MG coarsening >= 3 levels, got ' + anisoSol.levelsCount);
    assert(anisoSol.relativeResidual < 1e-10 && Number.isFinite(anisoSol.phiF64[7]), 'Overflow-free 1e200 harmonic sf64 AMG-PCG failed: res=' + anisoSol.relativeResidual);
    anisoOp.destroy();

    return {
      mstAirGapForceN: gpuPole.totalForce[2],
      mstIdealForceN: fIdeal,
      mstRelErrVsIdeal: relErrVsIdeal,
      mstRelErrVsF64: relErrVsF64,
      mstAirSpuriousForceN: gpuAir.totalForce[2],
      phiContrastRatio: gpuPhi.contrastRatio,
      phiLevels: gpuPhi.levelsCount,
      phiIters: gpuPhi.iterations,
      phiRelResidual: gpuPhi.relativeResidual,
      phiMaxErrVsAnalytic: maxGpuVsAnalytic,
      phiMaxErrVsF64Ref: maxGpuVsF64Ref,
      anisoLevels: anisoSol.levelsCount,
      anisoRelResidual: anisoSol.relativeResidual
    };
  });

  // ==========================================================================
  // 2. All 4 Eshkol-Emitted Facility Operators on Live WebGPU
  // ==========================================================================
  const facilitiesReport = await withScopes('eshkol_4_facilities', async () => {
    // 2A. Compressible Multiphase FVM (HLLC + MUSCL-Hancock Sod shock tube)
    const nFvm = 200;
    const dxFvm = 1.0 / nFvm;
    const fvmOp = createHllcMultiphaseFvmOperator(device, { nCells: nFvm, dx: dxFvm, gamma: 1.4, wgslSource: wgslFvm });
    const u0 = new Float32Array(nFvm * 4);
    let m0 = 0, e0 = 0;
    for (let i = 0; i < nFvm; i++) {
      const x = (i + 0.5) * dxFvm;
      const rho = x < 0.5 ? 1.0 : 0.125;
      const p = x < 0.5 ? 1.0 : 0.1;
      const E = p / 0.4;
      u0[4 * i + 0] = rho;
      u0[4 * i + 1] = 0.0;
      u0[4 * i + 2] = E;
      u0[4 * i + 3] = rho * (x < 0.5 ? 1.0 : 0.0);
      m0 += rho * dxFvm;
      e0 += E * dxFvm;
    }
    fvmOp.uploadState(u0);
    const fvmRes = await fvmOp.step({ dt: 0.001, steps: 160, readState: true });
    const ic = Math.floor(0.55 * nFvm);
    const rhoC = fvmRes.state[4 * ic + 0];
    const uC = fvmRes.state[4 * ic + 1] / rhoC;
    const pStar = 0.4 * (fvmRes.state[4 * ic + 2] - 0.5 * rhoC * uC * uC);
    const relDM = Math.abs(fvmRes.totalMass - m0) / m0;
    const relDE = Math.abs(fvmRes.totalEnergy - e0) / e0;
    assert(fvmRes.minPressure > 0.05, 'FVM positivity violated: ' + fvmRes.minPressure);
    assert(Math.abs(pStar - 0.30313) < 0.02, 'FVM Sod p* mismatch: ' + pStar);
    assert(relDM < 1e-4 && relDE < 1e-4, 'FVM conservation drift: dM=' + relDM + ' dE=' + relDE);
    fvmOp.destroy();

    // 2B. 6-Group Discrete-Ordinates Neutronics + 6 Delayed Precursors
    const nNuc = 64;
    const nucOp = createSixGroupNeutronicsOperator(device, { nCells: nNuc, dx: 5.0, wgslSource: wgslNuc });
    const phi0 = new Float32Array(nNuc * 6).fill(1.0);
    nucOp.uploadState({ phiInit: phi0 });
    const nucEig = await nucOp.step({ sweeps: 40, kEff: 1.0, transientMode: 0 });
    const nucTrans = await nucOp.step({ sweeps: 10, dt: 0.05, kEff: nucEig.kEff, transientMode: 1 });
    assert(Number.isFinite(nucEig.kEff) && nucEig.kEff > 0.4 && nucEig.kEff < 2.5, 'Neutronics k_eff invalid: ' + nucEig.kEff);
    assert(nucTrans.totalPrecursors > 0 && Number.isFinite(nucTrans.totalPrecursors), 'Precursors must populate: ' + nucTrans.totalPrecursors);
    // Verify transient precursor increment is independent of inner spatial sweep count (updated ONCE per step!)
    nucOp.uploadState({ phiInit: phi0 });
    const nucTrans4 = await nucOp.step({ sweeps: 4, dt: 0.05, kEff: nucEig.kEff, transientMode: 1 });
    nucOp.uploadState({ phiInit: phi0 });
    const nucTrans16 = await nucOp.step({ sweeps: 16, dt: 0.05, kEff: nucEig.kEff, transientMode: 1 });
    const precRatio = nucTrans16.totalPrecursors / Math.max(1e-12, nucTrans4.totalPrecursors);
    assert(precRatio > 0.5 && precRatio < 1.8, 'Transient precursors must NOT scale linearly with inner sweeps (got 16/4 ratio=' + precRatio + ')');
    nucOp.destroy();
    // Verify periodic bc_mode == 1u with zero OOB errors
    const nucPerOp = createSixGroupNeutronicsOperator(device, { nCells: nNuc, dx: 5.0, bcMode: 1, wgslSource: wgslNuc });
    nucPerOp.uploadState({ phiInit: phi0 });
    const nucPerEig = await nucPerOp.step({ sweeps: 32, kEff: 1.0, transientMode: 0 });
    assert(Number.isFinite(nucPerEig.kEff) && nucPerEig.kEff > nucEig.kEff, 'Periodic core (no boundary leakage) must have higher k_eff than vacuum slab');
    nucPerOp.destroy();

    // 2C. Stiff Chemical Kinetics (Rosenbrock-2 Arrhenius + exact C,H,O,N,Fe conservation)
    const nChem = 64;
    const chemOp = createStiffRosenbrockChemistryOperator(device, { nCells: nChem, wgslSource: wgslChem });
    const s0Init = new Float32Array(nChem * 4);
    const s1Init = new Float32Array(nChem * 4);
    for (let i = 0; i < nChem; i++) {
      s0Init[4 * i + 0] = 1.0;  // CH4
      s0Init[4 * i + 1] = 3.0;  // O2
      s0Init[4 * i + 2] = 0.1;  // CO2
      s0Init[4 * i + 3] = 0.5;  // H2O
      s1Init[4 * i + 0] = 2.0;  // Fe
      s1Init[4 * i + 1] = 0.05; // FeO
      s1Init[4 * i + 2] = 0.8;  // H2
      s1Init[4 * i + 3] = 4.0;  // N2
    }
    const C0 = 1.1, H0 = 6.6, O0 = 6.75, Fe0 = 2.05;
    chemOp.uploadSpecies(s0Init, s1Init);
    const chemRes = await chemOp.step({ dt: 0.1, nSubsteps: 100, tempK: 1400.0 });
    let maxElemErr = 0;
    let minSpecies = Infinity;
    for (let i = 0; i < nChem; i++) {
      const elC = chemRes.elements[4 * i + 0];
      const elH = chemRes.elements[4 * i + 1];
      const elO = chemRes.elements[4 * i + 2];
      const elFe = chemRes.elements[4 * i + 3];
      maxElemErr = Math.max(
        maxElemErr,
        Math.abs(elC - C0) / C0,
        Math.abs(elH - H0) / H0,
        Math.abs(elO - O0) / O0,
        Math.abs(elFe - Fe0) / Fe0
      );
      for (let k = 0; k < 4; k++) {
        minSpecies = Math.min(minSpecies, chemRes.spec0[4 * i + k], chemRes.spec1[4 * i + k]);
      }
    }
    assert(maxElemErr < 1e-5, 'Stiff Rosenbrock-2 elemental drift: ' + maxElemErr);
    assert(minSpecies >= -1e-6, 'Stiff Rosenbrock-2 negative species: ' + minSpecies);
    assert(chemRes.spec0[2] > 0.5, 'Expected CO2 production, got ' + chemRes.spec0[2]);
    // Zero-species regression: CH4=0, CO2=0 must NOT freeze unrelated R1/R2 reactions + ultra-stiff gh*kf > 1e14!
    const s0Zero = new Float32Array(nChem * 4);
    const s1Zero = new Float32Array(nChem * 4);
    for (let i = 0; i < nChem; i++) {
      s0Zero[4 * i + 0] = 0.0; s0Zero[4 * i + 1] = 2.0; s0Zero[4 * i + 2] = 0.0; s0Zero[4 * i + 3] = 0.8;
      s1Zero[4 * i + 0] = 1.5; s1Zero[4 * i + 1] = 0.0; s1Zero[4 * i + 2] = 1.0; s1Zero[4 * i + 3] = 3.0;
    }
    chemOp.uploadSpecies(s0Zero, s1Zero);
    const chemZeroRes = await chemOp.step({
      dt: 0.1, nSubsteps: 20, tempK: 1600.0,
      r0: [1e22, 0.0, 1000.0, 1e-4],
      r1: [5e18, 0.0, 1000.0, 2e-3],
      r2: [2e16, 0.0, 1000.0, 0.25]
    });
    assert(Number.isFinite(chemZeroRes.spec1[1]) && chemZeroRes.spec1[1] > 0.1, 'Zero-species + ultra-stiff (gh*kf > 1e14) must progress FeO without freezing or overflow, got ' + chemZeroRes.spec1[1]);
    assert(chemZeroRes.spec0[0] >= 0 && chemZeroRes.spec1[2] >= 0, 'Zero-species test produced negative concentration');
    chemOp.destroy();

    // 2D. Relativistic Accelerator Optics (Vay & Boris Cyclotron Pusher: gamma=100, v=100 m/s, gamma=5000)
    const nBeam = 256;
    const accOp = createRelativisticVayBorisOperator(device, { nParticles: nBeam, wgslSource: wgslAcc });
    const cLight = 2.99792458e8;
    const gam0 = 100.0;
    const uMag = cLight * Math.sqrt(gam0 * gam0 - 1.0);
    const posQm = new Float32Array(nBeam * 4);
    const uGam0 = new Float32Array(nBeam * 4);
    for (let i = 0; i < nBeam; i++) {
      const ang = (2.0 * Math.PI * i) / nBeam;
      posQm[4 * i + 0] = 0.01 * Math.cos(ang);
      posQm[4 * i + 1] = 0.01 * Math.sin(ang);
      posQm[4 * i + 2] = 0.0;
      posQm[4 * i + 3] = 9.578833e7;
      uGam0[4 * i + 0] = uMag * Math.cos(ang);
      uGam0[4 * i + 1] = uMag * Math.sin(ang);
      uGam0[4 * i + 2] = 0.0;
      uGam0[4 * i + 3] = gam0;
    }
    accOp.uploadBeam(posQm, uGam0);
    const vayRes = await accOp.step({ dt: 2e-8, nSubsteps: 200, pusherMode: 0, bField: [0, 0, 8.33] });
    const vayRelErr = Math.abs(vayRes.meanGamma - gam0) / gam0;
    accOp.uploadBeam(posQm, uGam0);
    const borisRes = await accOp.step({ dt: 2e-8, nSubsteps: 200, pusherMode: 1, bField: [0, 0, 8.33] });
    const borisRelErr = Math.abs(borisRes.meanGamma - gam0) / gam0;
    assert(vayRelErr < 1e-5, 'GPU Vay |dgam|/gam0 exceeded 1e-5: ' + vayRelErr);
    assert(borisRelErr < 1e-5, 'GPU Boris |dgam|/gam0 exceeded 1e-5: ' + borisRelErr);

    // Low-v (v = 100 m/s, gamma - 1 ~ 5.56e-14) cancellation-free Vay test
    const vLow = 100.0;
    const lowGamM1Ref = (vLow * vLow / (cLight * cLight)) / (1.0 + Math.sqrt(1.0 + vLow * vLow / (cLight * cLight)));
    const uLow0 = new Float32Array(nBeam * 4);
    for (let i = 0; i < nBeam; i++) {
      const ang = (2.0 * Math.PI * i) / nBeam;
      uLow0[4 * i + 0] = vLow * Math.cos(ang);
      uLow0[4 * i + 1] = vLow * Math.sin(ang);
      uLow0[4 * i + 2] = 0.0;
      uLow0[4 * i + 3] = 1.0;
    }
    accOp.uploadBeam(posQm, uLow0);
    const vayLowRes = await accOp.step({ dt: 2e-8, nSubsteps: 200, pusherMode: 0, bField: [0, 0, 8.33] });
    const vayLowRelErr = Math.abs(vayLowRes.meanGammaMinus1 - lowGamM1Ref) / lowGamM1Ref;
    assert(vayLowRelErr < 1e-5, 'GPU Vay low-v (100 m/s) |d(gam-1)|/(gam0-1) exceeded 1e-5: ' + vayLowRelErr);

    // Ultra-relativistic (gamma = 5000) Vay test
    const gamHi = 5000.0;
    const uHiMag = cLight * Math.sqrt(gamHi * gamHi - 1.0);
    const uHi0 = new Float32Array(nBeam * 4);
    for (let i = 0; i < nBeam; i++) {
      const ang = (2.0 * Math.PI * i) / nBeam;
      uHi0[4 * i + 0] = uHiMag * Math.cos(ang);
      uHi0[4 * i + 1] = uHiMag * Math.sin(ang);
      uHi0[4 * i + 2] = 0.0;
      uHi0[4 * i + 3] = gamHi;
    }
    accOp.uploadBeam(posQm, uHi0);
    const vayHiRes = await accOp.step({ dt: 2e-8, nSubsteps: 200, pusherMode: 0, bField: [0, 0, 8.33] });
    const vayHiRelErr = Math.abs(vayHiRes.meanGamma - gamHi) / gamHi;
    assert(vayHiRelErr < 1e-5, 'GPU Vay ultra-relativistic (gamma=5000) |dgam|/gam0 exceeded 1e-5: ' + vayHiRelErr);

    // Extreme cosmic-ray regime (gamma = 1e15) + non-zero E + B = 0 overflow-free Vay test
    const gamExtreme = 1e15;
    const uExtMag = cLight * gamExtreme;
    const uExt0 = new Float32Array(nBeam * 4);
    for (let i = 0; i < nBeam; i++) {
      const ang = (2.0 * Math.PI * i) / nBeam;
      uExt0[4 * i + 0] = uExtMag * Math.cos(ang);
      uExt0[4 * i + 1] = uExtMag * Math.sin(ang);
      uExt0[4 * i + 2] = 0.0;
      uExt0[4 * i + 3] = gamExtreme;
    }
    accOp.uploadBeam(posQm, uExt0);
    const vayExtRes = await accOp.step({ dt: 1e-8, nSubsteps: 20, pusherMode: 0, eField: [1e6, 0, 0], bField: [0, 0, 0] });
    const vayExtRelErr = Math.abs(vayExtRes.meanGamma - gamExtreme) / gamExtreme;
    assert(Number.isFinite(vayExtRes.meanGamma) && vayExtRelErr < 1e-4, 'GPU Vay gamma=1e15 + E!=0, B=0 overflow/drift: meanGamma=' + vayExtRes.meanGamma + ' relErr=' + vayExtRelErr);
    accOp.destroy();

    return {
      fvm: { pStar, minPressure: fvmRes.minPressure, relDM, relDE },
      neutronics: { kEff: nucEig.kEff, periodicKEff: nucPerEig.kEff, totalPrecursors: nucTrans.totalPrecursors, precSweepRatio16v4: precRatio },
      chemistry: { maxElemErr, minSpecies, co2Final: chemRes.spec0[2], feoFinal: chemRes.spec1[1], zeroSpeciesStiffFeO: chemZeroRes.spec1[1] },
      accelerator: { gamma0: gam0, vayRelErr, borisRelErr, vayLow100msRelErr: vayLowRelErr, vayGamma5000RelErr: vayHiRelErr, vayGamma1e15RelErr: vayExtRelErr }
    };
  });

  // ==========================================================================
  // 3. Phase-Segregated Helmholtz Free-Energy EOS on Live WebGPU
  // ==========================================================================
  const helmholtzReport = await withScopes('helmholtz_phase_eos', async () => {
    const count = 256;
    const helOp = createHelmholtzPhaseEosOperator(device, { maxCount: count, wgslSource: wgslHel });
    const p = DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS;
    const bEff = p.b0 + p.b1 * 0.25;
    const states = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const V = bEff * (1.05 + 0.03 * i);
      const T = i < 192 ? 450.0 : 720.0; // Subcritical across spinodal + supercritical
      const X = 0.25;
      states[4 * i + 0] = V;
      states[4 * i + 1] = T;
      states[4 * i + 2] = X;
      states[4 * i + 3] = 0.0;
    }
    const gpuRes = await helOp.evaluateBatch(states);
    let maxMaxwellRel = 0;
    let minKReg = Infinity;
    let minC2Reg = Infinity;
    let maxPRelErr = 0;
    let spinodalCount = 0;
    for (let i = 0; i < count; i++) {
      const V = states[4 * i + 0], T = states[4 * i + 1], X = states[4 * i + 2];
      const ref = evaluateHelmholtzPhaseEosF64({ V, T, X }, p);
      if (ref.dPdV_raw > 0) spinodalCount += 1;
      const pGpu = gpuRes.thermo[4 * i + 1];
      const kGpu = gpuRes.diag[4 * i + 1];
      const c2Gpu = gpuRes.diag[4 * i + 2];
      const mwGpu = gpuRes.diag[4 * i + 3];
      assert(Number.isFinite(pGpu) && Number.isFinite(kGpu) && Number.isFinite(c2Gpu), 'Non-finite Helmholtz output at ' + i);
      minKReg = Math.min(minKReg, kGpu);
      minC2Reg = Math.min(minC2Reg, c2Gpu);
      maxMaxwellRel = Math.max(maxMaxwellRel, mwGpu / Math.max(1.0, Math.abs(ref.dPdT)));
      maxPRelErr = Math.max(maxPRelErr, Math.abs(pGpu - ref.P_reg) / Math.max(1e3, Math.abs(ref.P_reg)));
    }
    assert(spinodalCount > 20, 'Test sweep must cross subcritical spinodal');
    assert(minKReg > 0 && minC2Reg > 0, 'GPU Helmholtz C^1 regularization must preserve K>0 and c^2>0');
    assert(maxMaxwellRel < 1e-5, 'GPU Maxwell relation error: ' + maxMaxwellRel);
    assert(maxPRelErr < 1e-3, 'GPU Helmholtz P_reg vs f64 ref error: ' + maxPRelErr);

    // Explicit NaN propagation + extreme X=[0, 1] unified [1e-9, 1-1e-9] clamp + all-cavitating ok(lo0)==false C^1 check
    const edgeStates = new Float32Array(4 * 4);
    edgeStates.set([NaN, 450.0, 0.25, 0], 0);
    edgeStates.set([bEff * 1.1, 450.0, 0.0, 0], 4);
    edgeStates.set([bEff * 1.1, 450.0, 1.0, 0], 8);
    edgeStates.set([bEff * 1.0002, 10.0, 0.25, 0], 12); // Very low T -> ok(lo0) is false, must still stay smooth & K>0!
    const edgeRes = await helOp.evaluateBatch(edgeStates);
    assert(Number.isNaN(edgeRes.thermo[1]) && Number.isNaN(edgeRes.diag[1]), 'Helmholtz EOS must propagate NaN explicitly');
    assert(Number.isFinite(edgeRes.thermo[4]) && Number.isFinite(edgeRes.thermo[8]), 'Helmholtz EOS X=0 and X=1 must be finite under [1e-9, 1-1e-9] clamp');
    assert(edgeRes.diag[13] > 0 && edgeRes.diag[14] > 0, 'All-cavitating regime at lo0 must still have K_reg > 0 and c2_reg > 0');
    helOp.destroy();
    return { count, spinodalCount, minKReg, minC2Reg, maxMaxwellRel, maxPRelErr, nanPropagated: true };
  });

  // ==========================================================================
  // 4. Monotonic K-Slot Ring Epoch Batching (16-step live GPU burst, 0 fences)
  // ==========================================================================
  const ringReport = await withScopes('monotonic_ring_epoch_burst', async () => {
    const wgslCounter = `
      @group(0) @binding(0) var<storage, read_write> data: array<u32>;
      @compute @workgroup_size(64)
      fn inc(@builtin(global_invocation_id) gid: vec3<u32>) {
        if (gid.x < arrayLength(&data)) { data[gid.x] = data[gid.x] + 1u; }
      }
    `;
    const mod = device.createShaderModule({ code: wgslCounter });
    const pipe = device.createComputePipeline({
      layout: 'auto',
      compute: { module: mod, entryPoint: 'inc' }
    });
    const N = 256;
    const buf = device.createBuffer({
      size: N * 4,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST
    });
    const readBuf = device.createBuffer({
      size: N * 4,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
    });
    device.queue.writeBuffer(buf, 0, new Uint32Array(N));
    const bg = device.createBindGroup({
      layout: pipe.getBindGroupLayout(0),
      entries: [{ binding: 0, resource: { buffer: buf } }]
    });

    // Instrument queue.submit and queue.onSubmittedWorkDone during the 16-step burst
    let burstSubmits = 0;
    let burstFences = 0;
    const origSubmit = device.queue.submit.bind(device.queue);
    const origFence = device.queue.onSubmittedWorkDone.bind(device.queue);
    const trackedDevice = {
      createCommandEncoder: (desc) => device.createCommandEncoder(desc),
      queue: {
        submit: (cmds) => { burstSubmits += 1; return origSubmit(cmds); },
        onSubmittedWorkDone: () => { burstFences += 1; return origFence(); }
      }
    };

    const sched = createMonotonicRingEpochScheduler({ kSlots: 4, stepsPerSubmit: 4, device: trackedDevice });
    const burst = await sched.runBatchedSteps(16, (enc) => {
      const pass = enc.beginComputePass();
      pass.setPipeline(pipe);
      pass.setBindGroup(0, bg);
      pass.dispatchWorkgroups(N / 64);
      pass.end();
    }, { trackCompletionNonBlocking: false });

    const fencesDuringBurst = burstFences;
    const submitsDuringBurst = burstSubmits;
    assert(burst.innerLoopFenceCount === 0, 'innerLoopFenceCount must be 0');
    assert(fencesDuringBurst === 0, 'Expected 0 onSubmittedWorkDone calls inside 16-step burst, got ' + fencesDuringBurst);
    assert(submitsDuringBurst === 4, 'Expected 4 batched submits for 16 steps @ 4/submit, got ' + submitsDuringBurst);

    await sched.drainAll(trackedDevice);
    const copyEnc = device.createCommandEncoder();
    copyEnc.copyBufferToBuffer(buf, 0, readBuf, 0, N * 4);
    origSubmit([copyEnc.finish()]);
    await readBuf.mapAsync(GPUMapMode.READ);
    const arr = new Uint32Array(readBuf.getMappedRange().slice(0));
    readBuf.unmap();
    for (let i = 0; i < N; i++) {
      assert(arr[i] === 16, 'Expected 16 increments at ' + i + ', got ' + arr[i]);
    }
    // Wraparound test (> kSlots submits with trackCompletionNonBlocking: false MUST wait before overwriting slot 0!)
    const wrapFencesBefore = burstFences;
    const wrapBurst = await sched.runBatchedSteps(24, (enc) => {
      const pass = enc.beginComputePass();
      pass.setPipeline(pipe);
      pass.setBindGroup(0, bg);
      pass.dispatchWorkgroups(N / 64);
      pass.end();
    }, { trackCompletionNonBlocking: false });
    const wrapFencesIssued = burstFences - wrapFencesBefore;
    assert(wrapFencesIssued >= 1, 'Wraparound (> kSlots submits) MUST wait on device fence even when trackCompletionNonBlocking is false');
    await sched.drainAll(trackedDevice);
    const copyEnc2 = device.createCommandEncoder();
    copyEnc2.copyBufferToBuffer(buf, 0, readBuf, 0, N * 4);
    origSubmit([copyEnc2.finish()]);
    await readBuf.mapAsync(GPUMapMode.READ);
    const arr2 = new Uint32Array(readBuf.getMappedRange().slice(0));
    readBuf.unmap();
    assert(arr2[0] === 40, 'Expected 16 + 24 = 40 total increments after wraparound, got ' + arr2[0]);

    // Device-loss fence rejection test (ZERO unhandled rejections, deterministically surfaced on wait/drain!)
    let unhandledCount = 0;
    const onUnhandled = () => { unhandledCount += 1; };
    window.addEventListener('unhandledrejection', onUnhandled);
    const failDevice = {
      createCommandEncoder: () => device.createCommandEncoder(),
      queue: {
        submit: () => {},
        onSubmittedWorkDone: () => Promise.reject(new Error('SIMULATED_GPU_DEVICE_LOST'))
      }
    };
    const failSched = createMonotonicRingEpochScheduler({ kSlots: 2, stepsPerSubmit: 1, device: failDevice });
    await failSched.runBatchedSteps(1, () => {}, { trackCompletionNonBlocking: true });
    await new Promise((r) => setTimeout(r, 20));
    let caughtDeviceLost = false;
    try {
      await failSched.drainAll(failDevice);
    } catch (err) {
      caughtDeviceLost = String(err?.message || err).includes('SIMULATED_GPU_DEVICE_LOST');
    }
    window.removeEventListener('unhandledrejection', onUnhandled);
    assert(unhandledCount === 0, 'Non-blocking fence rejection leaked unhandledrejection: ' + unhandledCount);
    assert(caughtDeviceLost, 'drainAll must deterministically rethrow recorded GPU fence rejection');

    // Per-slot abort isolation test: aborting slot 1 MUST NOT mark in-flight slot 0 ready!
    const isoSched = createMonotonicRingEpochScheduler({ kSlots: 4, stepsPerSubmit: 1 });
    const s0 = isoSched.tracker.assignSlot(0);
    const s1 = isoSched.tracker.assignSlot(1);
    isoSched.tracker.markSlotCompleted(1, s1.epochId);
    assert(isoSched.tracker.isSlotReady(1) === true, 'Aborted slot 1 must become ready');
    assert(isoSched.tracker.isSlotReady(0) === false, 'In-flight slot 0 MUST NOT be marked ready when newer slot 1 aborts');
    isoSched.tracker.markSlotCompleted(0, s0.epochId);
    assert(isoSched.tracker.isSlotReady(0) === true, 'Slot 0 must become ready once its own epoch completes');

    buf.destroy();
    readBuf.destroy();
    return {
      stepsEncoded: burst.stepsEncoded,
      submitsDuringBurst,
      fencesDuringBurst,
      innerLoopFenceCount: burst.innerLoopFenceCount,
      endEpoch: burst.endEpoch,
      completedEpochAfterDrain: sched.completedEpoch,
      verifiedGpuCount: arr[0],
      wrapFencesIssued,
      wrapTotalCount: arr2[0],
      deviceLossSurfacedZeroUnhandled: caughtDeviceLost && unhandledCount === 0,
      perSlotAbortIsolated: true
    };
  });

  assert(gpuErrors.length === 0, 'GPU errors encountered: ' + JSON.stringify(gpuErrors));
  return {
    pass: true,
    gpuErrorCount: gpuErrors.length,
    decReport,
    facilitiesReport,
    helmholtzReport,
    ringReport
  };
};
</script>
</body></html>
"""


def _find_cc():
    for cand in [os.environ.get("CC"), "clang", "gcc"]:
        if cand and shutil.which(cand):
            return cand
    raise RuntimeError("No C99 compiler found (set CC or install clang/gcc)")


def _emit_dec_wgsl_fallback(wgsl_dir: Path):
    cc = _find_cc()
    comp_dir = WT / "ulg-core/compiler"
    emit_c = wgsl_dir / "_emit_dec.c"
    emit_bin = wgsl_dir / "_emit_dec"
    emit_c.write_text(
        '#include "eshkol_multiphysics_emitter.h"\n'
        "#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n"
        "int main(int argc, char** argv) {\n"
        '  if (argc < 3) return 2;\n'
        '  FILE* f = fopen(argv[1], "rb"); if (!f) return 3;\n'
        "  fseek(f, 0, SEEK_END); long sz = ftell(f); fseek(f, 0, SEEK_SET);\n"
        "  char* src = (char*)malloc((size_t)sz + 1u); size_t n = fread(src, 1, (size_t)sz, f); fclose(f); src[n] = 0;\n"
        "  char* w = eshkol_mp_compile_dec_wgsl_alloc(src); free(src); if (!w) return 4;\n"
        '  FILE* o = fopen(argv[2], "wb"); if (!o) { free(w); return 5; }\n'
        "  fwrite(w, 1, strlen(w), o); fclose(o); free(w); return 0;\n"
        "}\n",
        encoding="utf-8",
    )
    subprocess.run(
        [
            cc, "-std=c99", "-O2", "-Wall", "-Wextra", "-Werror", "-ffp-contract=off",
            f"-I{comp_dir}",
            str(comp_dir / "vm_wgsl_emitter.c"),
            str(comp_dir / "eshkol_multiphysics_emitter.c"),
            str(emit_c), "-lm", "-o", str(emit_bin),
        ],
        check=True,
        capture_output=True,
    )
    subprocess.run(
        [str(emit_bin), str(OPS_DIR / "dec_maxwell_mhd.esk"), str(wgsl_dir / "dec_maxwell_mhd.wgsl")],
        check=True,
        capture_output=True,
    )


def _ensure_fac_bin():
    comp_dir = WT / "ulg-core/compiler"
    src_deps = [
        comp_dir / "vm_wgsl_emitter.c",
        comp_dir / "eshkol_multiphysics_emitter.c",
        comp_dir / "eshkol_facilities_emitter.c",
        WT / "ulg-core/tests/test_phase2_facilities.c",
    ]
    if FAC_BIN.is_file():
        bin_mtime = FAC_BIN.stat().st_mtime
        if all(p.stat().st_mtime <= bin_mtime for p in src_deps if p.is_file()):
            return
    cc = _find_cc()
    FAC_BIN.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            cc, "-std=c99", "-O2", "-Wall", "-Wextra", "-Werror", "-ffp-contract=off",
            f"-I{comp_dir}",
            str(comp_dir / "vm_wgsl_emitter.c"),
            str(comp_dir / "eshkol_multiphysics_emitter.c"),
            str(comp_dir / "eshkol_facilities_emitter.c"),
            str(WT / "ulg-core/tests/test_phase2_facilities.c"),
            "-lm", "-o", str(FAC_BIN),
        ],
        check=True,
        capture_output=True,
    )


def main():
    wgsl_dir = Path(tempfile.mkdtemp(prefix="ulg2-phase2-wgsl-"))
    try:
        if STEP5_BIN.is_file():
            subprocess.run(
                [str(STEP5_BIN), "--emit-only", "--ops-dir", str(OPS_DIR), "--emit-wgsl-dir", str(wgsl_dir)],
                check=True,
                capture_output=True,
            )
        else:
            _emit_dec_wgsl_fallback(wgsl_dir)
        _ensure_fac_bin()
        subprocess.run(
            [str(FAC_BIN), "--emit-only", "--ops-dir", str(OPS_DIR), "--emit-wgsl-dir", str(wgsl_dir)],
            check=True,
            capture_output=True,
        )

        class Handler(http.server.SimpleHTTPRequestHandler):
            def log_message(self, format, *args):
                pass

            def do_GET(self):
                req_path = self.path.split("?", 1)[0]
                if req_path == "/" or req_path == "/verify.html":
                    body = TEST_HTML.encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "text/html; charset=utf-8")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    self.wfile.write(body)
                    return
                if req_path.startswith("/wgsl/"):
                    fp = wgsl_dir / req_path[len("/wgsl/"):]
                else:
                    fp = WT / req_path.lstrip("/")
                if not fp.is_file():
                    self.send_error(404, f"Not found: {req_path}")
                    return
                data = fp.read_bytes()
                ctype = (
                    "application/javascript; charset=utf-8"
                    if fp.suffix in (".js", ".mjs")
                    else "text/plain; charset=utf-8"
                )
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

        socketserver.TCPServer.allow_reuse_address = True
        httpd = socketserver.TCPServer(("127.0.0.1", 0), Handler)
        port = httpd.server_address[1]
        t = threading.Thread(target=httpd.serve_forever, daemon=True)
        t.start()

        try:
            is_linux = sys.platform.startswith("linux")
            chrome_args = (
                [
                    "--headless=new",
                    "--use-angle=vulkan",
                    "--enable-features=Vulkan,UseSkiaRenderer",
                    "--enable-unsafe-webgpu",
                    "--ignore-gpu-blocklist",
                    "--disable-gpu-sandbox",
                    "--no-sandbox",
                ]
                if is_linux
                else ["--enable-unsafe-webgpu", "--enable-features=Vulkan"]
            )
            if sync_playwright is not None:
                with sync_playwright() as p:
                    launch_kwargs = {"headless": True, "args": chrome_args}
                    linux_chrome = next(
                        (cand for cand in ("/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser") if os.path.exists(cand)),
                        None,
                    )
                    if is_linux and linux_chrome:
                        launch_kwargs["executable_path"] = linux_chrome
                    else:
                        launch_kwargs["channel"] = "chrome"
                    browser = p.chromium.launch(**launch_kwargs)
                    page = browser.new_page()
                    console_errs = []
                    page.on("pageerror", lambda err: console_errs.append(str(err)))
                    page.goto(f"http://127.0.0.1:{port}/verify.html", wait_until="networkidle")
                    page.wait_for_function("() => typeof window.__RUN_PHASE2_WEBGPU__ === 'function'", timeout=15000)
                    res = page.evaluate("() => window.__RUN_PHASE2_WEBGPU__()")
                    browser.close()
                    if console_errs:
                        raise RuntimeError(f"Page errors: {console_errs}")
            else:
                node_driver = r"""
import { createRequire } from 'node:module';
import fs from 'node:fs';
const [wt, portStr, argsJson] = process.argv.slice(1);
const port = Number(portStr);
const chromeArgs = JSON.parse(argsJson);
const req = createRequire(wt + '/package.json');
const pw = req('playwright');
const chromeCandidates = process.platform === 'darwin'
  ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
const chromePath = chromeCandidates.find((p) => fs.existsSync(p));
const browser = await pw.chromium.launch({
  executablePath: chromePath,
  headless: true,
  args: chromeArgs
});
const consoleErrs = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => consoleErrs.push(String(e)));
  await page.goto(`http://127.0.0.1:${port}/verify.html`, { waitUntil: 'networkidle' });
  await page.waitForFunction(() => typeof window.__RUN_PHASE2_WEBGPU__ === 'function', null, { timeout: 15000 });
  const res = await page.evaluate(() => window.__RUN_PHASE2_WEBGPU__());
  if (consoleErrs.length) throw new Error('Page errors: ' + JSON.stringify(consoleErrs));
  console.log(JSON.stringify(res));
} finally {
  await browser.close();
}
"""
                proc = subprocess.run(
                    ["node", "--input-type=module", "-e", node_driver, str(WT), str(port), json.dumps(chrome_args)],
                    check=True,
                    capture_output=True,
                    text=True,
                )
                res = json.loads(proc.stdout.strip().splitlines()[-1])
            print(json.dumps(res, indent=2))
            assert res.get("pass") is True and res.get("gpuErrorCount") == 0
        finally:
            httpd.shutdown()
            httpd.server_close()
    finally:
        shutil.rmtree(wgsl_dir, ignore_errors=True)


if __name__ == "__main__":
    main()

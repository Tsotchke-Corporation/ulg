/**
 * @file verify_step4_mpm_physics.mjs
 * @brief ULG 2.0 Step 4 Live Chrome WebGPU + Node Verification Suite.
 *
 * Verifies all 3 Step 4 Eshkol-compiled WebGPU continuum physics upgrades:
 *   A1. 40-OOM Orbital Precision Test (1.0e11 m + 1.0e-3 m, plus 1.0e25 m + 1.0e-15 m):
 *       proves standard f32 suffers 100% displacement loss while full-state sf64
 *       (Dekker/Knuth two_sum + Veltkamp two_prod) preserves displacement to < 1e-4.
 *   A2. Multi-Second Dissimilar-Material Iron-Ice Quench Total Energy Conservation:
 *       Hot Fe (1200 K, cp=450) + Cold H2O ice (250 K, cp=2100, L_f=334000, T_m=273.15 K)
 *       over 600 substeps (3.0 s simulated): |E_final - E_initial|/|E_initial| < 1e-6,
 *       zero NaNs, monotone thermal equilibration, and Stefan phase melt.
 *   B.  Eshkol-Compiled 1-Pass Coalesced Implicit Thermal PCG:
 *       Unclamped Fo > 50.0 (Copper k=401, Silver k=429, Diamond k=2000): proves
 *       explicit Fourier diverges violently while single-encoder PCG (0 mid-step
 *       readbacks) converges to residual < 1e-6, obeys discrete maximum principle,
 *       and conserves sum(M_i * T_i) to < 1e-6.
 *   C.  Gradient-Driven Adaptive Spatial Representative Sampling (Split/Merge LOD):
 *       Active GPU split at hot-cold interface (repWeight -> 1.0), active GPU merge
 *       in quiescent bulk (repWeight >= 8.0), r_rep = r_phys * cbrt(repWeight),
 *       and exact conservation of mass (< 1e-6), momentum (< 1e-5), COM (< 1e-5),
 *       and total energy including kinetic dissipation (< 1e-5).
 *
 * Usage:
 *   - Browser (Playwright Chrome WebGPU): import { runStep4MpmPhysicsVerification }
 *   - Node CLI: `node ulg-core/tests/verify_step4_mpm_physics.mjs`
 *     (compiles eshkol_mpm_advanced_emitter.c with strict C99 clang, emits live
 *      WGSL from mpm_full_sf64_laws.esk, serves over localhost HTTP, and runs
 *      real Chrome WebGPU via /usr/bin/python3 + Playwright).
 */

import { createMpmFullSf64Operator } from '../operators/mpmFullSf64Gpu.js';
import { createImplicitThermalPcgOperator } from '../operators/implicitThermalPcgGpu.js';
import { createAdaptiveRepSamplingOperator } from '../operators/adaptiveRepSamplingGpu.js';

function assertCond(cond, msg) {
  if (!cond) {
    throw new Error(`[STEP4_VERIFY_FAIL] ${msg}`);
  }
}

async function runOrbitalPrecisionTest(device, wgslSf64) {
  const materials = [
    { rho0: 7870, kBulk: 1.7e11, gShear: 8.2e10, cp: 450, kCond: 80, tMelt: 1811, dhFus: 247000, tBoil: 3134 }
  ];

  // Case 1: 1 AU scale (1.0e11 m) + 1.0e-3 m (1 mm) local contact displacement over 10 substeps
  // with non-trivial dom_min offset (0.137 m from xAuHi) and non-dyadic dx = 0.01 m so
  // (pos - dom_min) * inv_dx is NOT trivial exact-zero cancellation.
  const xAuHi = Math.fround(1.0e11); // 99999997952.0 m (~1.0e11 m)
  const domOffsetM = 0.137;
  const dxGrid = 0.01;
  const substeps = 10;
  const dt = 0.001; // 10 * 0.001 s * 0.1 m/s = 1.0e-3 m (1 mm)
  const vx0 = 0.1;
  const expectedDisp1Au = substeps * dt * vx0; // 1.0e-3 m

  const seed1Au = [];
  for (let i = 0; i < 8; i += 1) {
    const offY = ((i & 1) ? 0.004 : -0.004);
    const offZ = ((i & 2) ? 0.004 : -0.004);
    const offX = ((i & 4) ? 0.004 : -0.004);
    seed1Au.push({
      posDsX: [xAuHi, domOffsetM + 0.08 + offX],
      posDsY: [0.0, offY],
      posDsZ: [0.0, offZ],
      velDsX: [vx0, 0.0],
      velDsY: [0.0, 0.0],
      velDsZ: [0.0, 0.0],
      massDs: [0.01, 0.0],
      hDs: [450.0 * 300.0, 0.0],
      tempK: 300.0,
      vol0: 0.01 / 7870.0,
      matId: 0
    });
  }

  // Standard f32 baseline through FULL P2G -> Grid -> G2P pipeline
  const opF32 = createMpmFullSf64Operator(device, {
    wgslSource: wgslSf64,
    cap: 8, nx: 16, ny: 16, nz: 16, dx: dxGrid,
    domMinHi: [xAuHi, 0.0, 0.0],
    domMinLo: [domOffsetM, -0.08, -0.08],
    materials
  });
  opF32.uploadParticles(seed1Au);
  opF32.writeParams({ dt, f32Baseline: true, enableStress: false, enableThermal: false, enableGridDiff: false });
  {
    const enc = device.createCommandEncoder();
    opF32.encodeSubsteps(enc, substeps, { f32Baseline: true });
    device.queue.submit([enc.finish()]);
    await device.queue.onSubmittedWorkDone();
  }
  const resF32 = await opF32.readbackDiagnostics();
  opF32.dispose();

  const f32Disp = (resF32.particles[0].xHi - xAuHi);
  const f32LossFrac = Math.abs(f32Disp - expectedDisp1Au) / expectedDisp1Au;

  // Full-state sf64 mode through full P2G -> Grid -> G2P with double-single inv_dx
  const opSf64 = createMpmFullSf64Operator(device, {
    wgslSource: wgslSf64,
    cap: 8, nx: 16, ny: 16, nz: 16, dx: dxGrid,
    domMinHi: [xAuHi, 0.0, 0.0],
    domMinLo: [domOffsetM, -0.08, -0.08],
    materials
  });
  opSf64.uploadParticles(seed1Au);
  opSf64.writeParams({ dt, f32Baseline: false, enableStress: false, enableThermal: false, enableGridDiff: false });
  {
    const enc = device.createCommandEncoder();
    opSf64.encodeSubsteps(enc, substeps, { f32Baseline: false });
    device.queue.submit([enc.finish()]);
    await device.queue.onSubmittedWorkDone();
  }
  const resSf64 = await opSf64.readbackDiagnostics();
  opSf64.dispose();

  let maxRelErr1Au = 0;
  let meanDisp1Au = 0;
  for (let i = 0; i < seed1Au.length; i += 1) {
    const p = resSf64.particles[i];
    const disp = (p.xHi - seed1Au[i].posDsX[0]) + (p.xLo - seed1Au[i].posDsX[1]);
    meanDisp1Au += disp;
    const relErr = Math.abs(disp - expectedDisp1Au) / expectedDisp1Au;
    if (relErr > maxRelErr1Au) maxRelErr1Au = relErr;
  }
  meanDisp1Au /= seed1Au.length;

  // Case 2: Honest Origin-Shifted Chart 40-OOM precision test:
  // Raw double-single provides ~48 bits (~14.4 decimal digits) of mantissa precision;
  // 40-OOM dynamic range (1.0e25 m chart anchor + 1.0e-15 m femtometer local motion)
  // is achieved via origin-shifted local chart frames (pos = chartOriginHi + localDs)
  // with non-trivial local offset (1.37e-14 m) from the chart anchor.
  const x40Hi = Math.fround(1.0e25);
  const dx40 = 1.0e-14;
  const localChartOffset40 = 1.37 * dx40;
  const vx40 = 1.0e-12; // 10 * 1e-4 s * 1e-12 m/s = 1.0e-15 m (40 OOM below 1.0e25 m chart anchor)
  const dt40 = 1.0e-4;
  const expectedDisp40 = substeps * dt40 * vx40;
  const seed40 = [{
    posDsX: [x40Hi, localChartOffset40 + 8.0 * dx40], posDsY: [0.0, 0.0], posDsZ: [0.0, 0.0],
    velDsX: [vx40, 0.0], velDsY: [0.0, 0.0], velDsZ: [0.0, 0.0],
    massDs: [1.0, 0.0], hDs: [1.35e5, 0.0], tempK: 300.0, vol0: 1.0 / 7870.0, matId: 0
  }];

  const op40 = createMpmFullSf64Operator(device, {
    wgslSource: wgslSf64,
    cap: 1, nx: 16, ny: 16, nz: 16, dx: dx40,
    domMinHi: [x40Hi, 0.0, 0.0],
    domMinLo: [localChartOffset40, -8.0 * dx40, -8.0 * dx40],
    materials
  });
  op40.uploadParticles(seed40);
  op40.writeParams({ dt: dt40, f32Baseline: false, enableStress: false, enableThermal: false, enableGridDiff: false });
  {
    const enc = device.createCommandEncoder();
    op40.encodeSubsteps(enc, substeps, { f32Baseline: false });
    device.queue.submit([enc.finish()]);
    await device.queue.onSubmittedWorkDone();
  }
  const res40 = await op40.readbackDiagnostics();
  op40.dispose();
  const disp40 = (res40.particles[0].xHi - seed40[0].posDsX[0]) + (res40.particles[0].xLo - seed40[0].posDsX[1]);
  const relErr40Oom = Math.abs(disp40 - expectedDisp40) / expectedDisp40;

  assertCond(resF32.nanCount === 0 && resSf64.nanCount === 0 && res40.nanCount === 0, 'Orbital precision test produced NaNs');
  assertCond(f32Disp === 0.0 && f32LossFrac === 1.0, `Expected 100% f32 displacement loss at 1 AU, got disp=${f32Disp}`);
  assertCond(maxRelErr1Au < 1e-4, `1 AU sf64 displacement relErr ${maxRelErr1Au} >= 1e-4`);
  assertCond(relErr40Oom < 1e-4, `40-OOM origin-shifted chart displacement relErr ${relErr40Oom} >= 1e-4`);

  return {
    auPosM: xAuHi,
    domMinOffsetM: domOffsetM,
    expectedDispM: expectedDisp1Au,
    f32BaselineFullPipeline: true,
    f32DispM: f32Disp,
    f32LossPct: Number((f32LossFrac * 100).toFixed(2)),
    sf64MeanDispM: meanDisp1Au,
    sf64MaxRelErr1Au: maxRelErr1Au,
    originShiftedChartMode: true,
    extreme40OomPosM: x40Hi,
    extreme40OomDispM: disp40,
    extreme40OomRelErr: relErr40Oom,
    nanCount: resF32.nanCount + resSf64.nanCount + res40.nanCount
  };
}

async function runIronIceQuenchConservationTest(device, wgslSf64) {
  // Exact dissimilar material properties:
  // Mat 0: Hot Fe (1200 K, cp=450 J/(kg*K))
  // Mat 1: Cold H2O ice (250 K, cp=2100 J/(kg*K), L_f=334000 J/kg, T_m=273.15 K)
  const materials = [
    { rho0: 7870, kBulk: 1.7e11, gShear: 8.2e10, cp: 450, kCond: 80.0, tMelt: 1811.0, dhFus: 247000.0, tBoil: 3134.0 },
    { rho0: 917, kBulk: 8.9e9, gShear: 3.5e9, cp: 2100, kCond: 2.2, tMelt: 273.15, dhFus: 334000.0, tBoil: 373.15 }
  ];

  const nx = 16, ny = 16, nz = 16;
  const dx = 0.002; // 2 mm cell -> 32 mm adiabatic chamber
  const particles = [];

  // 4x4x4 = 64 hot Fe particles touching 4x4x4 = 64 cold H2O ice particles
  const cellVol = dx * dx * dx;
  const pVol = cellVol / 1.0; // 1 particle per interior cell
  const mFe = materials[0].rho0 * pVol;
  const mIce = materials[1].rho0 * pVol;
  const hFe0 = materials[0].cp * 1200.0; // 540,000 J/kg
  const hIce0 = materials[1].cp * 250.0; // 525,000 J/kg

  for (let iz = 0; iz < 4; iz += 1) {
    for (let iy = 0; iy < 4; iy += 1) {
      for (let ix = 0; ix < 4; ix += 1) {
        // Hot Fe block: cells x in [4..7], y in [6..9], z in [6..9]
        particles.push({
          x: (4.5 + ix) * dx, y: (6.5 + iy) * dx, z: (6.5 + iz) * dx,
          vx: 0.05, vy: 0.0, vz: 0.0,
          mass: mFe, vol0: pVol, h: hFe0, tempK: 1200.0, meltF: 0.0, matId: 0
        });
        // Cold H2O ice block: cells x in [8..11], y in [6..9], z in [6..9]
        particles.push({
          x: (8.5 + ix) * dx, y: (6.5 + iy) * dx, z: (6.5 + iz) * dx,
          vx: -0.02, vy: 0.0, vz: 0.0,
          mass: mIce, vol0: pVol, h: hIce0, tempK: 250.0, meltF: 0.0, matId: 1
        });
      }
    }
  }

  const cap = particles.length;
  const op = createMpmFullSf64Operator(device, {
    wgslSource: wgslSf64,
    cap, nx, ny, nz, dx,
    domMinHi: [0.0, 0.0, 0.0],
    domMinLo: [0.0, 0.0, 0.0],
    materials
  });

  const dt = 0.005; // 600 substeps = 3.0 s simulated multi-second quench
  const totalSubsteps = 600;
  const batchSubsteps = 100;
  const batches = totalSubsteps / batchSubsteps;

  op.uploadParticles(particles);
  op.writeParams({
    dt,
    f32Baseline: false,
    enableStress: true,
    enableThermal: true,
    enableGridDiff: true,
    gravityY: 0.0,
    diffCoeff: 0.06,
    cflStiffCap: 0.08,
    boundaryPad: 2
  });

  const initDiag = await op.readbackDiagnostics();
  const feTempHistory = [initDiag.matStats[0].meanTempK];
  const iceEnthalpyHistory = [initDiag.matStats[1].sumEnthalpy / initDiag.matStats[1].sumMass];
  const iceMeltHistory = [initDiag.matStats[1].meanMeltF];

  let lastDiag = initDiag;
  for (let b = 0; b < batches; b += 1) {
    const enc = device.createCommandEncoder({ label: `sf64-quench-batch-${b}` });
    op.encodeSubsteps(enc, batchSubsteps, { f32Baseline: false });
    device.queue.submit([enc.finish()]);
    await device.queue.onSubmittedWorkDone();
    lastDiag = await op.readbackDiagnostics();
    feTempHistory.push(lastDiag.matStats[0].meanTempK);
    iceEnthalpyHistory.push(lastDiag.matStats[1].sumEnthalpy / lastDiag.matStats[1].sumMass);
    iceMeltHistory.push(lastDiag.matStats[1].meanMeltF);
  }
  op.dispose();

  const relEnergyErr = Math.abs(lastDiag.totalEnergy - initDiag.totalEnergy) / Math.abs(initDiag.totalEnergy);
  const relMassErr = Math.abs(lastDiag.totalMass - initDiag.totalMass) / initDiag.totalMass;

  let monotoneFeCooling = true;
  let monotoneIceHeating = true;
  for (let k = 1; k < feTempHistory.length; k += 1) {
    if (feTempHistory[k] > feTempHistory[k - 1] + 1e-4) monotoneFeCooling = false;
    if (iceEnthalpyHistory[k] < iceEnthalpyHistory[k - 1] - 1e-2) monotoneIceHeating = false;
  }

  const feFinalT = lastDiag.matStats[0].meanTempK;
  const iceFinalT = lastDiag.matStats[1].meanTempK;
  const iceMaxMeltF = lastDiag.matStats[1].maxMeltF;
  const iceMeanMeltF = lastDiag.matStats[1].meanMeltF;

  assertCond(lastDiag.nanCount === 0, `Iron-ice quench produced ${lastDiag.nanCount} NaNs`);
  assertCond(relEnergyErr < 1e-6, `Iron-ice quench |dE|/E0 = ${relEnergyErr} >= 1e-6`);
  assertCond(relMassErr < 1e-12, `Iron-ice quench |dM|/M0 = ${relMassErr} >= 1e-12`);
  assertCond(monotoneFeCooling, `Fe cooling was not monotone: ${feTempHistory.map((v) => v.toFixed(2)).join(' -> ')}`);
  assertCond(monotoneIceHeating, `Ice enthalpy heating was not monotone`);
  assertCond(feFinalT < 1150.0, `Fe did not cool significantly (final T=${feFinalT.toFixed(2)} K)`);
  assertCond(iceFinalT >= 273.0, `Ice did not heat to Stefan melt point (final T=${iceFinalT.toFixed(2)} K)`);
  assertCond(iceMaxMeltF > 0.1 && iceMeanMeltF > 0.05, `Insufficient Stefan phase melt (max=${iceMaxMeltF}, mean=${iceMeanMeltF})`);

  // H7 auxiliary checks:
  // (a) Conservative gravity must NEVER artificially cool particle enthalpy (D_node computed before gravity & clamped >= 0)
  // (b) Deviatoric shear stress g_eff * dev(b_bar) must produce elastic strain energy Psi_dev > 0 & shear restoring acceleration
  // (c) Particle coordinates must stay clamped within [dom_min + pad*dx, dom_max - pad*dx]
  const opH7 = createMpmFullSf64Operator(device, {
    wgslSource: wgslSf64,
    cap: 2, nx: 16, ny: 16, nz: 16, dx: 0.01,
    domMinHi: [0.0, 0.0, 0.0],
    domMinLo: [0.0, 0.0, 0.0],
    materials: [materials[0]]
  });
  const hInitGrav = 450.0 * 300.0;
  // Particle 0: freefall under gravity; Particle 1: pure isochoric shear F (J = 1.0 -> p_iso = 0, only tau_dev != 0)
  const h7Particles = [
    {
      x: 0.08, y: 0.10, z: 0.08,
      vx: 0.0, vy: 0.0, vz: 0.0,
      mass: 0.005, vol0: 0.005 / 7870.0, h: hInitGrav, tempK: 300.0, meltF: 0.0, matId: 0
    },
    {
      x: 0.04, y: 0.04, z: 0.08,
      vx: -50.0, vy: 0.0, vz: 0.0, // high speed toward boundary wall to test domain clamp
      F: [1.0, 0.0, 0.0, 0.25, 1.0, 0.0, 0.0, 0.0, 1.0], J: 1.0,
      mass: 0.005, vol0: 0.005 / 7870.0, h: hInitGrav, tempK: 300.0, meltF: 0.0, matId: 0
    }
  ];
  opH7.uploadParticles(h7Particles);
  opH7.writeParams({
    dt: 0.001, f32Baseline: false, enableStress: true, enableThermal: true,
    enableGridDiff: false, gravityY: -9.81, cflStiffCap: 0.08, boundaryPad: 2
  });
  const h7Init = await opH7.readbackDiagnostics();
  {
    const enc = device.createCommandEncoder();
    opH7.encodeSubsteps(enc, 10, { f32Baseline: false });
    device.queue.submit([enc.finish()]);
    await device.queue.onSubmittedWorkDone();
  }
  const h7End = await opH7.readbackDiagnostics();
  opH7.dispose();
  const gravHRelDiff = Math.abs(h7End.particles[0].h - hInitGrav) / hInitGrav;
  assertCond(h7Init.totalElastic > 0, `Deviatoric shear elastic energy Psi_elastic must be > 0, got ${h7Init.totalElastic}`);
  assertCond(h7End.particles[0].vy < -0.05, `Gravity must accelerate freefall particle, got vy=${h7End.particles[0].vy}`);
  assertCond(h7End.particles[0].h >= hInitGrav - 1e-4 && gravHRelDiff < 1e-8,
    `Conservative gravity artificially altered enthalpy: h0=${hInitGrav}, h1=${h7End.particles[0].h}`);
  assertCond(h7End.particles[1].x >= 0.02 - 1e-6 && h7End.particles[1].x <= 0.14 + 1e-6,
    `Domain clamp failed: x=${h7End.particles[1].x} outside [0.02, 0.14]`);

  return {
    substeps: totalSubsteps,
    simTimeS: Number((totalSubsteps * dt).toFixed(2)),
    eInitialJ: initDiag.totalEnergy,
    eFinalJ: lastDiag.totalEnergy,
    eElasticInitJ: initDiag.totalElastic,
    eElasticFinalJ: lastDiag.totalElastic,
    relEnergyErr,
    relMassErr,
    nanCount: lastDiag.nanCount,
    feTempStartK: Number(feTempHistory[0].toFixed(2)),
    feTempEndK: Number(feFinalT.toFixed(2)),
    iceTempStartK: 250.0,
    iceTempEndK: Number(iceFinalT.toFixed(2)),
    iceMaxMeltF: Number(iceMaxMeltF.toFixed(4)),
    iceMeanMeltF: Number(iceMeanMeltF.toFixed(4)),
    monotoneFeCooling,
    monotoneIceHeating,
    gravityNoArtificialCooling: gravHRelDiff < 1e-8,
    deviatoricShearPsiJ: h7Init.totalElastic,
    domainClampVerified: h7End.particles[1].x >= 0.02 - 1e-6 && h7End.particles[1].x <= 0.14 + 1e-6
  };
}

async function runImplicitThermalPcgTest(device, wgslThermalPcg) {
  const nx = 16, ny = 16, nz = 16;
  const nodeCount = nx * ny * nz;
  const dx = 0.002; // 2 mm cells
  const dt = 2.0;   // Unclamped large step -> Fo > 50 for Cu, Ag, Diamond!
  const vCell = dx * dx * dx;

  const cases = [
    { name: 'Copper',             k: 401.0,  rho: 8960.0,  cp: 385.0, dx: 0.002,  dt: 2.0 },
    { name: 'Silver',             k: 429.0,  rho: 10490.0, cp: 235.0, dx: 0.002,  dt: 2.0 },
    { name: 'Diamond',            k: 2000.0, rho: 3515.0,  cp: 509.0, dx: 0.002,  dt: 2.0 },
    { name: 'Copper_Micro100um',  k: 401.0,  rho: 8960.0,  cp: 385.0, dx: 0.0001, dt: 0.005 }
  ];

  const results = [];
  for (const c of cases) {
    const cDx = c.dx;
    const cDt = c.dt;
    const cVCell = cDx * cDx * cDx;
    const fo = (c.k * cDt) / (c.rho * c.cp * cDx * cDx);
    assertCond(fo > 50.0, `${c.name} Fo=${fo} must be > 50.0`);

    const op = createImplicitThermalPcgOperator(device, {
      wgslSource: wgslThermalPcg,
      nx, ny, nz, dx: cDx
    });

    const massCap = new Float32Array(nodeCount);
    const cond = new Float32Array(nodeCount);
    const tempK = new Float32Array(nodeCount);
    const mCell = c.rho * c.cp * cVCell;
    let e0 = 0.0;
    for (let z = 0; z < nz; z += 1) {
      for (let y = 0; y < ny; y += 1) {
        for (let x = 0; x < nx; x += 1) {
          const idx = x + y * nx + z * nx * ny;
          massCap[idx] = mCell;
          cond[idx] = c.k;
          const tInit = x < (nx >> 1) ? 900.0 : 300.0;
          tempK[idx] = tInit;
          e0 += mCell * tInit;
        }
      }
    }

    // 1. Prove unclamped explicit Fourier diverges violently on the exact same problem
    op.uploadGrid({ massCap, cond, tempK });
    const expRes = await op.runExplicitFourierStep({ dt: cDt });
    const explicitDiverged = expRes.nanCount > 0 || expRes.minT < 0.0 || expRes.maxT > 1500.0;

    // 2. Solve implicitly with 1-pass coalesced Jacobi-PCG on ONE GPUCommandEncoder (0 mid-step readbacks)
    op.uploadGrid({ massCap, cond, tempK });
    const t0 = performance.now();
    const sol = await op.solveImplicitStep({ dt: cDt, maxIters: 96, tol: 1e-7 });
    const wallMs = performance.now() - t0;
    op.dispose();

    const relEnergyErr = Math.abs(sol.totalEnergy - e0) / Math.abs(e0);
    const dmpOk = sol.minT >= 300.0 - 1e-3 && sol.maxT <= 900.0 + 1e-3 && sol.minT > 350.0 && sol.maxT < 850.0;

    assertCond(explicitDiverged, `${c.name} explicit Fourier should diverge at Fo=${fo.toFixed(1)}`);
    assertCond(sol.nanCount === 0, `${c.name} PCG produced NaNs`);
    assertCond(sol.converged && sol.relResidual < 1e-6, `${c.name} PCG failed to converge: res=${sol.relResidual}, iters=${sol.itersUsed}`);
    assertCond(dmpOk, `${c.name} PCG violated discrete maximum principle: [${sol.minT}, ${sol.maxT}]`);
    assertCond(relEnergyErr < 1e-6, `${c.name} PCG |dE|/E0 = ${relEnergyErr} >= 1e-6`);

    results.push({
      material: c.name,
      dxM: cDx,
      kWmK: c.k,
      fourierNumber: Number(fo.toFixed(2)),
      explicitDiverged,
      explicitMinT: Number(expRes.minT.toFixed(1)),
      explicitMaxT: Number(expRes.maxT.toFixed(1)),
      pcgConverged: sol.converged,
      pcgIters: sol.itersUsed,
      pcgRelResidual: sol.relResidual,
      pcgMinT: Number(sol.minT.toFixed(3)),
      pcgMaxT: Number(sol.maxT.toFixed(3)),
      relEnergyErr,
      dmpSatisfied: dmpOk,
      wallMs: Number(wallMs.toFixed(2))
    });
  }

  return results;
}

async function runAdaptiveRepLodTest(device, wgslAdaptiveLod) {
  const nx = 16, ny = 16, nz = 16;
  const dx = 0.01;
  const cap = 8192;
  const materials = [
    { rho0: 7870, kBulk: 1.7e11, gShear: 8.2e10, cp: 450, kCond: 80.0, tMelt: 1811.0, dhFus: 247000.0, tBoil: 3134.0 },
    { rho0: 917, kBulk: 8.9e9, gShear: 3.5e9, cp: 2100, kCond: 2.2, tMelt: 273.15, dhFus: 334000.0, tBoil: 373.15 }
  ];

  const particles = [];
  const rPhys = 0.0015;
  const mPhysFe = 0.002;
  const mPhysIce = 0.0005;

  // Build quiescent bulk + sharp hot-cold interface front
  for (let cz = 4; cz <= 11; cz += 1) {
    for (let cy = 4; cy <= 11; cy += 1) {
      // Quiescent hot Fe bulk (cx in [2..5]): starts fine (repW = 1.0) with low-gradient acoustic jitter -> MUST MERGE to >= 8!
      for (let cx = 2; cx <= 5; cx += 1) {
        const vx = 0.4 + 0.015 * Math.sin(cx * 1.3 + cy * 0.7 + cz * 0.5);
        const vy = 0.012 * Math.cos(cx * 0.9 - cy * 1.1);
        const vz = 0.010 * Math.sin(cz * 1.7);
        particles.push({
          x: (cx + 0.5) * dx, y: (cy + 0.5) * dx, z: (cz + 0.5) * dx,
          vx, vy, vz,
          mass: mPhysFe * 1.0, mPhys: mPhysFe, repWeight: 1.0, rPhys,
          tempK: 1200.0, h: 450.0 * 1200.0, matId: 0
        });
      }
      // High-gradient hot-cold interface front (cx=7 hot Fe, cx=8 cold H2O): starts coarse (repW = 8.0 and non-power-of-two 3.0) -> MUST SPLIT to 1.0!
      const frontRepW = ((cy + cz) & 1) ? 3.0 : 8.0;
      particles.push({
        x: 6.5 * dx, y: (cy + 0.5) * dx, z: (cz + 0.5) * dx,
        vx: 0.4, vy: 0.0, vz: 0.0,
        mass: mPhysFe * 1.0, mPhys: mPhysFe, repWeight: 1.0, rPhys,
        tempK: 1200.0, h: 450.0 * 1200.0, matId: 0
      });
      particles.push({
        x: 7.5 * dx, y: (cy + 0.5) * dx, z: (cz + 0.5) * dx,
        vx: 2.0, vy: 0.0, vz: 0.0,
        mass: mPhysFe * frontRepW, mPhys: mPhysFe, repWeight: frontRepW, rPhys,
        tempK: 1200.0, h: 450.0 * 1200.0, matId: 0
      });
      particles.push({
        x: 8.5 * dx, y: (cy + 0.5) * dx, z: (cz + 0.5) * dx,
        vx: -2.0, vy: 0.0, vz: 0.0,
        mass: mPhysIce * frontRepW, mPhys: mPhysIce, repWeight: frontRepW, rPhys,
        tempK: 250.0, h: 2100.0 * 250.0, matId: 1
      });
      particles.push({
        x: 9.5 * dx, y: (cy + 0.5) * dx, z: (cz + 0.5) * dx,
        vx: -0.3, vy: 0.0, vz: 0.0,
        mass: mPhysIce * 1.0, mPhys: mPhysIce, repWeight: 1.0, rPhys,
        tempK: 250.0, h: 2100.0 * 250.0, matId: 1
      });
      // Quiescent cold H2O bulk (cx in [10..13]): starts fine (repW = 1.0) with low-gradient acoustic jitter -> MUST MERGE to >= 8!
      for (let cx = 10; cx <= 13; cx += 1) {
        const vx = -0.3 + 0.015 * Math.cos(cx * 1.1 + cy * 0.8);
        const vy = 0.012 * Math.sin(cy * 1.4 - cz * 0.6);
        const vz = 0.010 * Math.cos(cz * 1.2);
        particles.push({
          x: (cx + 0.5) * dx, y: (cy + 0.5) * dx, z: (cz + 0.5) * dx,
          vx, vy, vz,
          mass: mPhysIce * 1.0, mPhys: mPhysIce, repWeight: 1.0, rPhys,
          tempK: 250.0, h: 2100.0 * 250.0, matId: 1
        });
      }
    }
  }

  const op = createAdaptiveRepSamplingOperator(device, {
    wgslSource: wgslAdaptiveLod,
    cap, nx, ny, nz, dx,
    domMin: [0, 0, 0],
    domMax: [nx * dx, ny * dx, nz * dx],
    materials
  });

  op.uploadParticles(particles);
  const initDiag = await op.readbackDiagnostics();

  // Execute 4 GPU-resident Split + Merge + Compact cycles on ONE GPUCommandEncoder
  const finalDiag = await op.runLodCycles(4, {
    gradTThresh: 5000.0,
    gradVThresh: 20.0,
    mergeGradMax: 0.25,
    maxRepWeight: 64.0
  });
  op.dispose();

  // Inspect interface front (x in [0.068, 0.092]) vs quiescent bulk (x < 0.060 || x > 0.100)
  let frontCount = 0;
  let frontRep1Count = 0;
  let minFrontRepW = Infinity;
  let maxBulkRepW = 0;
  let bulkGe8Count = 0;

  for (const p of finalDiag.particles) {
    if (p.x >= 0.068 && p.x <= 0.092) {
      frontCount += 1;
      if (p.repW < minFrontRepW) minFrontRepW = p.repW;
      if (p.repW <= 1.01) frontRep1Count += 1;
    } else if (p.x < 0.060 || p.x > 0.100) {
      if (p.repW > maxBulkRepW) maxBulkRepW = p.repW;
      if (p.repW >= 7.99) bulkGe8Count += 1;
    }
  }

  const relMassErr = Math.abs(finalDiag.totalMass - initDiag.totalMass) / initDiag.totalMass;
  const dPx = finalDiag.momentum[0] - initDiag.momentum[0];
  const dPy = finalDiag.momentum[1] - initDiag.momentum[1];
  const dPz = finalDiag.momentum[2] - initDiag.momentum[2];
  const absMomErr = Math.hypot(dPx, dPy, dPz);
  const absComErr = Math.hypot(
    finalDiag.centerOfMass[0] - initDiag.centerOfMass[0],
    finalDiag.centerOfMass[1] - initDiag.centerOfMass[1],
    finalDiag.centerOfMass[2] - initDiag.centerOfMass[2]
  );
  const relEnergyErr = Math.abs(finalDiag.totalEnergy - initDiag.totalEnergy) / Math.abs(initDiag.totalEnergy);

  assertCond(finalDiag.nanCount === 0, `Adaptive LOD produced ${finalDiag.nanCount} NaNs`);
  assertCond(finalDiag.splitCount > 0, `No GPU splits occurred at high-gradient hot-cold front (diag=${JSON.stringify({ activeCount: finalDiag.activeCount, liveCounter: finalDiag.liveCounter, splitCount: finalDiag.splitCount, mergeCount: finalDiag.mergeCount, minRepW: finalDiag.minRepW, maxRepW: finalDiag.maxRepW })})`);
  assertCond(finalDiag.mergeCount > 0, 'No GPU merges occurred in quiescent bulk');
  assertCond(minFrontRepW <= 1.01 && frontRep1Count > 0, `Front repWeight did not drop to 1.0 (min=${minFrontRepW})`);
  assertCond(maxBulkRepW >= 8.0 && maxBulkRepW <= 64.01 && bulkGe8Count > 0, `Bulk repWeight did not rise to >= 8 (max=${maxBulkRepW})`);
  assertCond(finalDiag.maxRadiusErr < 1e-5, `r_rep = r_phys * cbrt(repWeight) error ${finalDiag.maxRadiusErr} >= 1e-5`);
  assertCond(relMassErr < 1e-6, `Adaptive LOD |dM|/M0 = ${relMassErr} >= 1e-6`);
  assertCond(absMomErr < 1e-5, `Adaptive LOD |dP| = ${absMomErr} >= 1e-5`);
  assertCond(absComErr < 1e-5, `Adaptive LOD |dCOM| = ${absComErr} >= 1e-5`);
  assertCond(relEnergyErr < 1e-5, `Adaptive LOD |dE|/E0 = ${relEnergyErr} >= 1e-5`);

  return {
    initialParticles: initDiag.activeCount,
    finalParticles: finalDiag.activeCount,
    splitCount: finalDiag.splitCount,
    mergeCount: finalDiag.mergeCount,
    frontCount,
    frontRep1Count,
    minFrontRepW,
    maxBulkRepW,
    bulkGe8Count,
    maxRadiusErr: finalDiag.maxRadiusErr,
    relMassErr,
    absMomErr,
    absComErr,
    relEnergyErr,
    nanCount: finalDiag.nanCount
  };
}

export async function runStep4MpmPhysicsVerification({ wgslSf64, wgslThermalPcg, wgslAdaptiveLod }) {
  if (!navigator?.gpu) {
    throw new Error('navigator.gpu is unavailable in this browser context');
  }
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) {
    throw new Error('Failed to acquire WebGPU GPUAdapter');
  }
  const device = await adapter.requestDevice();
  const gpuErrors = [];
  device.addEventListener('uncapturederror', (ev) => {
    gpuErrors.push(String(ev.error?.message || ev.error));
  });

  const info = adapter.info || {};
  try {
    const orbitalPrecision = await runOrbitalPrecisionTest(device, wgslSf64);
    const ironIceQuench = await runIronIceQuenchConservationTest(device, wgslSf64);
    const implicitThermalPcg = await runImplicitThermalPcgTest(device, wgslThermalPcg);
    const adaptiveRepLod = await runAdaptiveRepLodTest(device, wgslAdaptiveLod);

    device.destroy();

    return {
      ok: gpuErrors.length === 0,
      adapter: { vendor: info.vendor || 'unknown', arch: info.architecture || 'unknown' },
      gpuErrorCount: gpuErrors.length,
      gpuErrors: gpuErrors.slice(0, 12),
      upgradeA_orbitalPrecision: orbitalPrecision,
      upgradeA_ironIceQuench: ironIceQuench,
      upgradeB_implicitThermalPcg: implicitThermalPcg,
      upgradeC_adaptiveRepLod: adaptiveRepLod
    };
  } catch (err) {
    device.destroy();
    throw new Error(`${err.message} | gpuErrors(${gpuErrors.length}): ${gpuErrors.slice(0, 4).join(' || ')}`);
  }
}

// ============================================================================
// Direct Node CLI Entrypoint:
// Compiles eshkol_mpm_advanced_emitter.c via strict C99 clang, emits all 3
// WGSL pipelines from mpm_full_sf64_laws.esk, serves ulg-core/ over localhost
// HTTP, and runs live Chrome WebGPU verification via /usr/bin/python3 Playwright.
// ============================================================================
const isNodeDirectRun =
  typeof process !== 'undefined' &&
  Boolean(process.versions?.node) &&
  typeof import.meta?.url === 'string' &&
  process.argv[1] &&
  import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/').split('/').pop());

if (isNodeDirectRun) {
  const { execFileSync, spawn } = await import('node:child_process');
  const fs = await import('node:fs');
  const http = await import('node:http');
  const os = await import('node:os');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');

  const thisFile = fileURLToPath(import.meta.url);
  const ulgCoreDir = path.resolve(path.dirname(thisFile), '..');
  const worktreeDir = path.resolve(ulgCoreDir, '..');
  const compilerDir = path.join(ulgCoreDir, 'compiler');
  const eskPath = path.join(ulgCoreDir, 'operators', 'mpm_full_sf64_laws.esk');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ulg-step4-mpm-'));
  let server = null;

  try {
    // 1. Compile C99 advanced emitter + CLI dump driver under strict C99 flags
    const driverC = path.join(tmpDir, 'emit_step4_wgsl.c');
    const driverBin = path.join(tmpDir, 'emit_step4_wgsl');
    fs.writeFileSync(driverC, `
#include "eshkol_mpm_advanced_emitter.h"
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

static char* read_all(const char* p) {
  FILE* f = fopen(p, "rb");
  if (!f) return NULL;
  fseek(f, 0, SEEK_END);
  long sz = ftell(f);
  fseek(f, 0, SEEK_SET);
  if (sz <= 0) { fclose(f); return NULL; }
  char* b = (char*)malloc((size_t)sz + 1u);
  if (!b) { fclose(f); return NULL; }
  size_t n = fread(b, 1, (size_t)sz, f);
  fclose(f);
  b[n] = '\\0';
  return b;
}

static int write_all(const char* p, const char* s) {
  FILE* f = fopen(p, "wb");
  if (!f) return 0;
  size_t len = strlen(s);
  size_t n = fwrite(s, 1, len, f);
  fclose(f);
  return n == len;
}

int main(int argc, char** argv) {
  if (argc < 5) return 2;
  char* esk = read_all(argv[1]);
  if (!esk) return 3;
  char* w1 = eshkol_mpm_compile_full_sf64_wgsl_alloc(esk);
  char* w2 = eshkol_mpm_compile_implicit_thermal_pcg_wgsl_alloc(esk);
  char* w3 = eshkol_mpm_compile_adaptive_rep_lod_wgsl_alloc(esk);
  if (!w1 || !w2 || !w3) return 4;
  int ok = write_all(argv[2], w1) && write_all(argv[3], w2) && write_all(argv[4], w3);
  free(w1); free(w2); free(w3); free(esk);
  return ok ? 0 : 5;
}
`);

    const ccCandidates = [process.env.CC, 'clang', 'gcc'].filter(Boolean);
    let ccBin = null;
    for (const cand of ccCandidates) {
      try {
        execFileSync(cand, ['--version'], { stdio: 'ignore' });
        ccBin = cand;
        break;
      } catch {}
    }
    if (!ccBin) throw new Error('No C99 compiler found (set CC or install clang/gcc)');

    execFileSync(ccBin, [
      '-std=c99', '-O2', '-Wall', '-Wextra', '-Werror', '-ffp-contract=off',
      `-I${compilerDir}`,
      path.join(compilerDir, 'eshkol_mpm_advanced_emitter.c'),
      path.join(compilerDir, 'vm_wgsl_emitter.c'),
      driverC,
      '-lm', '-o', driverBin
    ], { stdio: 'inherit' });

    const sf64Path = path.join(tmpDir, 'mpm_full_sf64.wgsl');
    const pcgPath = path.join(tmpDir, 'implicit_thermal_pcg.wgsl');
    const lodPath = path.join(tmpDir, 'adaptive_rep_lod.wgsl');
    execFileSync(driverBin, [eskPath, sf64Path, pcgPath, lodPath], { stdio: 'inherit' });

    const wgslSf64 = fs.readFileSync(sf64Path, 'utf8');
    const wgslThermalPcg = fs.readFileSync(pcgPath, 'utf8');
    const wgslAdaptiveLod = fs.readFileSync(lodPath, 'utf8');

    const verifyHtml = `<!doctype html>
<html><head><meta charset="utf-8"><title>ULG 2.0 Step 4 WebGPU Physics Verification</title></head>
<body><pre id="out">running...</pre>
<script type="module">
import { runStep4MpmPhysicsVerification } from '/ulg-core/tests/verify_step4_mpm_physics.mjs';
window.__RUN_STEP4_VERIFY__ = async () => {
  const [wgslSf64, wgslThermalPcg, wgslAdaptiveLod] = await Promise.all([
    fetch('/emitted/mpm_full_sf64.wgsl').then(r => r.text()),
    fetch('/emitted/implicit_thermal_pcg.wgsl').then(r => r.text()),
    fetch('/emitted/adaptive_rep_lod.wgsl').then(r => r.text())
  ]);
  return runStep4MpmPhysicsVerification({ wgslSf64, wgslThermalPcg, wgslAdaptiveLod });
};
</script></body></html>`;

    const mimeTypes = {
      '.js': 'application/javascript',
      '.mjs': 'application/javascript',
      '.wgsl': 'text/plain',
      '.esk': 'text/plain',
      '.json': 'application/json',
      '.html': 'text/html'
    };

    server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      if (urlPath === '/favicon.ico') {
        res.writeHead(204);
        res.end();
        return;
      }
      if (urlPath === '/' || urlPath === '/verify.html') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        res.end(verifyHtml);
        return;
      }
      if (urlPath === '/emitted/mpm_full_sf64.wgsl') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end(wgslSf64);
        return;
      }
      if (urlPath === '/emitted/implicit_thermal_pcg.wgsl') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end(wgslThermalPcg);
        return;
      }
      if (urlPath === '/emitted/adaptive_rep_lod.wgsl') {
        res.writeHead(200, { 'Content-Type': 'text/plain' });
        res.end(wgslAdaptiveLod);
        return;
      }
      const fp = path.resolve(worktreeDir, urlPath.replace(/^\/+/, ''));
      if (!fp.startsWith(worktreeDir) || !fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404);
        res.end('not found');
        return;
      }
      const ext = path.extname(fp);
      res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream' });
      res.end(fs.readFileSync(fp));
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();

    let pw = null;
    try {
      const mod = await import('playwright');
      pw = mod?.chromium ? mod : mod?.default;
    } catch {}

    if (pw?.chromium) {
      const chromeCandidates = process.platform === 'darwin'
        ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
        : ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'];
      const executablePath = chromeCandidates.find((p) => fs.existsSync(p));
      const launchArgs = process.platform === 'linux'
        ? ['--headless=new', '--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--disable-gpu-sandbox', '--no-sandbox']
        : ['--headless=new', '--enable-unsafe-webgpu', '--enable-features=WebGPU'];
      const browser = await pw.chromium.launch({ executablePath, headless: true, args: launchArgs });
      const errors = [];
      try {
        const page = await browser.newPage();
        page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e}`));
        page.on('console', (m) => { if (m.type() === 'error') errors.push(`CONSOLE[${m.type()}]: ${m.text()}`); });
        await page.goto(`http://127.0.0.1:${port}/verify.html`, { waitUntil: 'networkidle' });
        const result = await page.evaluate(() => window.__RUN_STEP4_VERIFY__());
        const ok = errors.length === 0 && (result?.gpuErrorCount ?? 1) === 0;
        console.log(JSON.stringify({ ok, errors, result }, null, 2));
        if (!ok) process.exitCode = 1;
      } finally {
        await browser.close();
      }
    } else {
      const pyScript = `
import json, os, sys
from playwright.sync_api import sync_playwright

port = int(sys.argv[1])
errors = []
is_linux = sys.platform.startswith("linux")
chrome_candidates = (
    ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"]
    if is_linux else ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
)
chrome_path = next((p for p in chrome_candidates if os.path.exists(p)), None)
args = (
    ["--headless=new", "--use-angle=vulkan", "--enable-features=Vulkan,UseSkiaRenderer", "--enable-unsafe-webgpu", "--ignore-gpu-blocklist"]
    if is_linux else ["--headless=new", "--enable-unsafe-webgpu", "--enable-features=WebGPU"]
)
with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=chrome_path,
        headless=True,
        args=args
    )
    page = browser.new_page()
    page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
    page.on("console", lambda m: errors.append(f"CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None)
    page.goto(f"http://127.0.0.1:{port}/verify.html", wait_until="networkidle")
    try:
        result = page.evaluate("() => window.__RUN_STEP4_VERIFY__()")
        print(json.dumps({"ok": len(errors) == 0 and result.get("gpuErrorCount", 1) == 0, "errors": errors, "result": result}, indent=2))
        if len(errors) != 0 or result.get("gpuErrorCount", 1) != 0:
            sys.exit(1)
    except Exception as exc:
        print(json.dumps({"ok": False, "exception": str(exc), "errors": errors}, indent=2))
        sys.exit(1)
    finally:
        browser.close()
`;

      const pyBin = process.env.PYTHON || (process.platform === 'darwin' ? '/usr/bin/python3' : 'python3');
      const exitCode = await new Promise((resolve, reject) => {
        const child = spawn(pyBin, ['-c', pyScript, String(port)], {
          stdio: ['ignore', 'pipe', 'pipe']
        });
        child.stdout.on('data', (chunk) => process.stdout.write(chunk));
        child.stderr.on('data', (chunk) => process.stderr.write(chunk));
        child.on('error', reject);
        child.on('close', (code) => resolve(code ?? 1));
      });
      if (exitCode !== 0) {
        process.exitCode = exitCode;
      }
    }
  } finally {
    if (server) {
      try { server.close(); } catch {}
    }
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
}

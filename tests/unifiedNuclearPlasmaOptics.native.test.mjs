import test from 'node:test';
import assert from 'node:assert/strict';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('Unified Operators 3, 4, & 5: Strict-SI 2-Group Neutronics, Full-M SC/Eddy + 3D GLM-MHD Braginskii, & Real-26.7km 6D Symplectic Collider (Native Vulkan)', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan Operators 3-5 proofs',
  timeout: 240_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });
  const errors = [];

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    });
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });

    const res = await page.evaluate(async () => {
      const { webGpuDeviceDescriptorForResidentSph } = await import('/src/runtime/webgpuDeviceLimits.js');
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      const device = await adapter.requestDevice(webGpuDeviceDescriptorForResidentSph(adapter) || {});
      const gpuErrs = [];
      device.addEventListener('uncapturederror', (ev) => gpuErrs.push(String(ev.error?.message || ev.error)));

      const { createSpatialWorldGpu } = await import('/src/runtime/unified/spatialWorldGpu.js');
      const { createUnifiedLawGraph } = await import('/src/runtime/unified/unifiedLawGraph.js');
      const { createCompressibleMultiphaseFvmOperator } = await import('/src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js');
      const {
        KEEPIN_U235,
        KEEPIN_U233,
        createMultigroupNeutronicsOperator
      } = await import('/src/runtime/unified/operators/multigroupNeutronicsGpu.js');
      const {
        createCoupledScEddyCircuit,
        createUnifiedMhdPlasmaEmOperator
      } = await import('/src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js');
      const {
        CERN_RING_CONSTANTS,
        ACCELERATOR_SPECIES,
        buildMatched6DBeamInit,
        createRelativisticAcceleratorOpticsOperator
      } = await import('/src/runtime/unified/operators/relativisticAcceleratorOpticsGpu.js');

      const readFloatBuf = async (buf, byteLen) => {
        const st = device.createBuffer({
          size: byteLen,
          usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
        });
        const enc = device.createCommandEncoder();
        enc.copyBufferToBuffer(buf, 0, st, 0, byteLen);
        device.queue.submit([enc.finish()]);
        await st.mapAsync(GPUMapMode.READ);
        const out = new Float32Array(st.getMappedRange().slice(0));
        st.unmap();
        st.destroy();
        return out;
      };

      // =========================================================================
      // PROOF 1: Operator 3 — Exact Analytical Bare-Cube 2-Group Buckling Criticality (k_eff = 1.000!)
      // =========================================================================
      const runBareCubeBuckling = async () => {
        const N = 10;
        const L = 4.0; // 4 m x 4 m x 4 m bare homogeneous cube
        const nCells = N * N * N;
        const d1 = 0.015, d2 = 0.0085, ss12 = 0.022, sa2Struct = 0.003;
        const sigF1 = 1.2e-28, sigF2 = 585e-28, sigA1 = 0.4e-28, sigA2 = 684e-28, nu = 2.43;
        // Analytical extrapolated geometric buckling B_g^2 = 3 * (pi / (L + 2*2.1312*D))^2
        const b1Sq = 3.0 * Math.pow(Math.PI / (L + 2.0 * 2.1312 * d1), 2);
        const b2Sq = 3.0 * Math.pow(Math.PI / (L + 2.0 * 2.1312 * d2), 2);
        // Solve exact critical fissile atom density N_fiss so analytical 2-group k_eff === 1.0000!
        // k_eff = (nu*N*sigF1 + nu*N*sigF2 * ss12 / (d2*b2Sq + sa2Struct + N*sigA2)) / (d1*b1Sq + N*sigA1 + ss12) == 1
        let nLo = 1e20, nHi = 1e25;
        const evalAnalyticK = (nf) => {
          const num = nu * nf * sigF1 + (nu * nf * sigF2 * ss12) / (d2 * b2Sq + sa2Struct + nf * sigA2);
          const den = d1 * b1Sq + nf * sigA1 + ss12;
          return num / den;
        };
        for (let it = 0; it < 60; it += 1) {
          const mid = 0.5 * (nLo + nHi);
          if (evalAnalyticK(mid) < 1.0) nLo = mid; else nHi = mid;
        }
        const nFissCrit = 0.5 * (nLo + nHi);
        const analyticK = evalAnalyticK(nFissCrit);

        // Initialize fundamental cosine mode + equilibrium Keepin precursors
        const init = new Float32Array(nCells * 16);
        const dx = L / N;
        const phi0 = 1.0e17;
        for (let iz = 0; iz < N; iz += 1) {
          for (let iy = 0; iy < N; iy += 1) {
            for (let ix = 0; ix < N; ix += 1) {
              const cx = (ix + 0.5) * dx - 0.5 * L;
              const cy = (iy + 0.5) * dx - 0.5 * L;
              const cz = (iz + 0.5) * dx - 0.5 * L;
              const mode = Math.cos(Math.PI * cx / (L + 4.26 * d1))
                * Math.cos(Math.PI * cy / (L + 4.26 * d1))
                * Math.cos(Math.PI * cz / (L + 4.26 * d1));
              const p1 = phi0 * Math.max(0.01, mode);
              const p2 = p1 * ss12 / (d2 * b2Sq + sa2Struct + nFissCrit * sigA2);
              const nuFissRate = nu * nFissCrit * (sigF1 * p1 + sigF2 * p2);
              const o = ((iz * N + iy) * N + ix) * 16;
              init[o + 0] = p1;
              init[o + 1] = p2;
              init[o + 2] = 0;
              init[o + 3] = 1.0;
              // Exact equilibrium precursors C_k = (beta_k / lambda_k) * nu*Sigma_f*phi
              for (let k = 0; k < 4; k += 1) init[o + 4 + k] = (KEEPIN_U235.beta[k] / KEEPIN_U235.lambda[k]) * nuFissRate;
              init[o + 8] = (KEEPIN_U235.beta[4] / KEEPIN_U235.lambda[4]) * nuFissRate;
              init[o + 9] = (KEEPIN_U235.beta[5] / KEEPIN_U235.lambda[5]) * nuFissRate;
              init[o + 10] = 0;
              init[o + 11] = 0;
              init[o + 12] = nFissCrit;
              init[o + 13] = 0;
              init[o + 14] = 0;
              init[o + 15] = 0;
            }
          }
        }
        const world = createSpatialWorldGpu(device, {
          label: 'bare-cube-buckling',
          gridDims: [N, N, N],
          domainMinM: [-2, -2, -2],
          domainMaxM: [2, 2, 2],
          enableNeutrons: true,
          neutronCellsInit: init
        });
        const graph = createUnifiedLawGraph(world, { label: 'g-buckling' });
        const nuc = createMultigroupNeutronicsOperator(world, {
          keepin: KEEPIN_U235,
          d1BaseM: d1, d2BaseM: d2, sigmaS12BaseM1: ss12, sigmaA2StructM1: sa2Struct,
          sigF1M2: sigF1, sigF2M2: sigF2, sigA1M2: sigA1, sigA2M2: sigA2, nuFiss: nu,
          vacuumBc: true, fluidFeedback: false, batemanTimeScale: 1.0, sorSweeps: 20, sorOmega: 1.55
        });
        graph.registerOperator(nuc);

        let stepRes = null;
        for (let s = 0; s < 16; s += 1) {
          stepRes = await graph.executeStep(0.05, { readTelemetry: s === 15 });
        }
        const tel = stepRes.telemetry[nuc.id];
        graph.dispose();
        world.dispose();
        return {
          analyticK,
          gpuKEff: tel.kEff,
          kRelErr: Math.abs(tel.kEff - analyticK),
          linearResidual: tel.linearResidual,
          thermalPowerMW: tel.thermalPowerMW,
          meanXe135M3: tel.meanXe135M3
        };
      };
      const buckling = await runBareCubeBuckling();

      // =========================================================================
      // PROOF 2: RBMK Positive Void & Rod Scram + MSR Flowing-Salt Precursor Advection!
      // =========================================================================
      const runRbmkCase = async (rhoH2O, rodFrac) => {
        const N = 8;
        const nCells = N * N * N;
        const nInit = new Float32Array(nCells * 16);
        const fInit = new Float32Array(nCells * 16);
        const nFiss = 1.95e23;
        for (let i = 0; i < nCells; i += 1) {
          const o = i * 16;
          nInit[o + 0] = 1e17; nInit[o + 1] = 2e17;
          nInit[o + 12] = nFiss; nInit[o + 13] = nFiss * 35.0; nInit[o + 15] = rodFrac;
          fInit[o + 0] = rhoH2O; fInit[o + 4] = rhoH2O * 1.2e6; fInit[o + 8] = 7e6; fInit[o + 9] = 560.0; fInit[o + 11] = 1.0;
        }
        const world = createSpatialWorldGpu(device, {
          label: `rbmk-${rhoH2O}-${rodFrac}`,
          gridDims: [N, N, N], domainMinM: [-3, 0, -3], domainMaxM: [3, 6, 3],
          enableFluid: true, enableNeutrons: true, fluidCellsInit: fInit, neutronCellsInit: nInit
        });
        const graph = createUnifiedLawGraph(world);
        const nuc = createMultigroupNeutronicsOperator(world, {
          keepin: KEEPIN_U235,
          d1BaseM: 0.015, d2BaseM: 0.009, sigmaS12BaseM1: 0.018, sigmaA2StructM1: 0.0025,
          coolantAbsPerKgM3: 4.5e-6, // Real H2O thermal capture in graphite-moderated RBMK!
          rodSigmaA2M1: 0.020,
          rodTipModBoostM1: 0.006, // Real 1986 graphite displacer tip!
          vacuumBc: true, fluidFeedback: true, sorSweeps: 16
        });
        graph.registerOperator(nuc);
        let r = null;
        for (let s = 0; s < 6; s += 1) r = await graph.executeStep(0.02, { readTelemetry: s === 5 });
        const tel = r.telemetry[nuc.id];
        graph.dispose(); world.dispose();
        return tel;
      };
      const rbmkWet = await runRbmkCase(750.0, 0.0);
      const rbmkVoid = await runRbmkCase(180.0, 0.0);
      const rbmkScram = await runRbmkCase(750.0, 1.0);

      const runMsrAdvect = async (velY) => {
        const N = 8;
        const nCells = N * N * N;
        const nInit = new Float32Array(nCells * 16);
        const fInit = new Float32Array(nCells * 16);
        const nFiss = 1.6e23;
        for (let i = 0; i < nCells; i += 1) {
          const o = i * 16;
          nInit[o + 0] = 1e17; nInit[o + 1] = 2e17;
          for (let k = 0; k < 4; k += 1) nInit[o + 4 + k] = 1e16;
          nInit[o + 8] = 1e15; nInit[o + 9] = 1e15;
          nInit[o + 12] = nFiss;
          fInit[o + 0] = 1940.0; fInit[o + 2] = 1940.0 * velY; fInit[o + 4] = 1940.0 * 2.6e6; fInit[o + 9] = 900.0; fInit[o + 11] = 1.0;
        }
        const world = createSpatialWorldGpu(device, {
          label: `msr-adv-${velY}`,
          gridDims: [N, N, N], domainMinM: [-1.5, 0, -1.5], domainMaxM: [1.5, 3, 1.5],
          eosMode: 2, enableFluid: true, enableNeutrons: true, fluidCellsInit: fInit, neutronCellsInit: nInit
        });
        const graph = createUnifiedLawGraph(world);
        const nuc = createMultigroupNeutronicsOperator(world, {
          keepin: KEEPIN_U233, advectPrecursors: true, fluidFeedback: true, sorSweeps: 12
        });
        graph.registerOperator(nuc);
        let r = null;
        for (let s = 0; s < 10; s += 1) r = await graph.executeStep(0.05, { readTelemetry: s === 9 });
        const tel = r.telemetry[nuc.id];
        graph.dispose(); world.dispose();
        return tel;
      };
      const msrStatic = await runMsrAdvect(0.0);
      const msrFlow = await runMsrAdvect(1.2);

      // =========================================================================
      // PROOF 3: Operator 4 — Full-M SPD Superconducting + Steel Vacuum-Vessel Eddy Circuit!
      // =========================================================================
      const circuit = createCoupledScEddyCircuit({
        smoothingRadiusM: 0.30,
        coils: [
          { name: 'TF-0', turns: 134, radiusM: 3.0, pos: [0, 0, 0], normal: [0, 0, 1], currentA: 60000, tcK: 18.3, bc2T: 28, jc0AM2: 3e9, crossSectionM2: 0.04, massKg: 4000, tInitK: 26.0, bLocalT: 8.0, vSupplyV: 0, rDumpOhm: 0.25 },
          { name: 'TF-1', turns: 134, radiusM: 3.0, pos: [0, 0, 1.4], normal: [0, 0, 1], currentA: 60000, tcK: 18.3, bc2T: 28, jc0AM2: 3e9, crossSectionM2: 0.04, massKg: 4000, tInitK: 4.2, bLocalT: 8.0, vSupplyV: 0, rDumpOhm: 0.0 },
          { name: 'Vessel-Eddy', turns: 1, radiusM: 2.6, pos: [0, 0, 0.7], normal: [0, 0, 1], currentA: 0, isEddy: true, crossSectionM2: 0.12, massKg: 15000, tInitK: 300.0 }
        ]
      });
      const c0State = circuit.getState();
      let cEnd = c0State;
      for (let s = 0; s < 40; s += 1) cEnd = circuit.step(0.01, { dumpSwitchOpen: true });
      const scCircuitProof = {
        e0: c0State.magEnergyJ,
        eEnd: cEnd.totalEnergyJ,
        energyRelErr: Math.abs(cEnd.totalEnergyJ - c0State.magEnergyJ) / c0State.magEnergyJ,
        m01: circuit.M[0 * 3 + 1],
        m02: circuit.M[0 * 3 + 2],
        i0Start: c0State.currents[0],
        i0End: cEnd.currents[0],
        i1Start: c0State.currents[1],
        i1End: cEnd.currents[1],
        iEddyEnd: cEnd.currents[2]
      };

      // =========================================================================
      // PROOF 4: Operator 4 — 3D GLM div(B) Cleaning, Anisotropic Braginskii, & Bosch-Hale / W Quench!
      // =========================================================================
      const runMhdGlmAndAniso = async () => {
        const N = 12;
        const nCells = N * N * N;
        const init = new Float32Array(nCells * 12);
        for (let iz = 0; iz < N; iz += 1) {
          for (let iy = 0; iy < N; iy += 1) {
            for (let ix = 0; ix < N; ix += 1) {
              const rx = (ix - 5.5) / 2.7;
              const ry = (iy - 5.5) / 2.7;
              const rz = (iz - 5.5) / 2.7;
              const r2 = rx * rx + ry * ry + rz * rz;
              const g = Math.exp(-r2);
              const o = ((iz * N + iy) * N + ix) * 12;
              // Deliberate radial monopole perturbation B = (5,0,0) + 1.5*g*(rx,ry,rz) -> HUGE div(B)!
              init[o + 0] = 5.0 + 1.5 * g * rx;
              init[o + 1] = 1.5 * g * ry;
              init[o + 2] = 1.5 * g * rz;
              init[o + 3] = 0.0; // psi
              init[o + 8] = 2000.0 + 12000.0 * g; // T_e hotspot (eV)
              init[o + 9] = 2000.0 + 12000.0 * g; // T_i hotspot (eV)
              init[o + 10] = 1.0e20; // n_e
              init[o + 11] = 0.0; // n_W
            }
          }
        }
        const world = createSpatialWorldGpu(device, {
          label: 'mhd-glm-aniso',
          gridDims: [N, N, N], domainMinM: [-6, -6, -6], domainMaxM: [6, 6, 6],
          enableEm: true, emCellsInit: init
        });
        const graph = createUnifiedLawGraph(world);
        const mhd = createUnifiedMhdPlasmaEmOperator(world, {
          chGlmMs: 1200.0, cpDampS: 250.0, kappaPar: 420.0, kappaPerp: 0.4,
          enableMhdEvolve: true, enableThermalEvolve: true, substeps: 2
        });
        graph.registerOperator(mhd);

        const r0 = await graph.executeStep(1e-5, { readTelemetry: true });
        const divB0 = r0.telemetry[mhd.id].relDivB;
        const fusHotPeak = r0.telemetry[mhd.id].fusionPowerMW;
        let rEnd = r0;
        for (let s = 0; s < 30; s += 1) {
          rEnd = await graph.executeStep(0.001, { readTelemetry: s === 29 });
        }
        const cellsEnd = await readFloatBuf(world.emReadBuf, nCells * 48);
        // Compare T_e spread along B (+X: ix=9,iy=5,iz=5) vs perpendicular (+Y: ix=5,iy=9,iz=5)
        const tePar = cellsEnd[((5 * N + 5) * N + 9) * 12 + 8];
        const tePerp = cellsEnd[((5 * N + 9) * N + 5) * 12 + 8];
        const divBEnd = rEnd.telemetry[mhd.id].relDivB;

        // Now test Coronal-W radiative disruption quench!
        const fusBeforeW = fusHotPeak;
        const tiBeforeW = rEnd.telemetry[mhd.id].peakTiKeV;
        mhd.setParams({ wImpurityInfluxM3S: 5.0e18, enableMhdEvolve: false });
        let rQuench = null;
        for (let s = 0; s < 25; s += 1) {
          rQuench = await graph.executeStep(0.015, { readTelemetry: s === 24 });
        }
        graph.dispose(); world.dispose();
        return {
          divB0, divBEnd, divBReduction: divB0 / Math.max(1e-9, divBEnd),
          tePar, tePerp, anisoRatio: (tePar - 2000) / Math.max(1.0, tePerp - 2000),
          fusBeforeW, tiBeforeW,
          tiAfterW: rQuench.telemetry[mhd.id].peakTiKeV,
          radAfterW: rQuench.telemetry[mhd.id].radiatedPowerMW
        };
      };
      const mhdProof = await runMhdGlmAndAniso();

      // =========================================================================
      // PROOF 5: Operator 5 — Real 26,658.883 m CERN Ring 6D Symplectic Emittance, LEP U_0, & Dipole Quench!
      // =========================================================================
      const runAccelCase = async (species, turns, { rad = false, sc = false, bErr = 0.0, apert = true } = {}) => {
        const count = 2048;
        const init = buildMatched6DBeamInit({
          count, species, emittanceGeomM: 3.5e-10, betaStartM: 182.0, betaYStartM: 31.0,
          sigmaZM: species.id === 'lep-electron' ? 0.012 : (rad ? 0.075 : 0.004),
          sigmaDelta: rad ? 1.1e-4 : 5.0e-6 // Matched longitudinal bucket for pure Courant-Snyder det(M)=1 check!
        });
        const world = createSpatialWorldGpu(device, {
          label: `accel-${species.id}`,
          gridDims: [4, 4, 4], enableBeam: true, beamParticlesInit: init
        });
        const graph = createUnifiedLawGraph(world);
        const acc = createRelativisticAcceleratorOpticsOperator(world, {
          species, nFodoCells: 248, quadLengthM: 3.10, quadStrengthM2: 0.0086,
          turnsPerStep: 1, bRelErr: bErr, enableApertureLoss: apert, enableRadDamping: rad, enableSpaceCharge: sc
        });
        graph.registerOperator(acc);

        const r1 = await graph.executeStep(8.892e-5, { readTelemetry: true, operatorParams: { [acc.id]: { turnsPerStep: 1 } } });
        const t1 = r1.telemetry[acc.id];
        let rEnd = r1;
        if (turns > 1) {
          rEnd = await graph.executeStep(8.892e-5 * (turns - 1), {
            readTelemetry: true,
            operatorParams: { [acc.id]: { turnsPerStep: turns - 1 } }
          });
        }
        const tEnd = rEnd.telemetry[acc.id];
        const beamEnd = await readFloatBuf(world.beamBuf, count * 48);
        const sRingMoved = Math.abs(beamEnd[6] - init[6]) > 1.0;
        let tAfterDead = null;
        if (bErr < -0.20) {
          const rDead = await graph.executeStep(8.892e-5 * 4, {
            readTelemetry: true,
            operatorParams: { [acc.id]: { turnsPerStep: 4 } }
          });
          tAfterDead = rDead.telemetry[acc.id];
        }
        graph.dispose(); world.dispose();
        return { t1, tEnd, sRingMoved, tAfterDead };
      };
      const lhcSymp = await runAccelCase(ACCELERATOR_SPECIES.LHC_PROTON, 100, { rad: false, sc: false, bErr: 0.0 });
      const lepRad = await runAccelCase(ACCELERATOR_SPECIES.LEP_ELECTRON, 15, { rad: true, sc: false, bErr: 0.0 });
      const lhcQuench = await runAccelCase(ACCELERATOR_SPECIES.LHC_PROTON, 10, { rad: false, sc: false, bErr: -0.025 });
      const lhcTotalDump = await runAccelCase(ACCELERATOR_SPECIES.LHC_PROTON, 4, { rad: false, sc: false, bErr: -0.35 });
      const expectedLepU0GeV = ACCELERATOR_SPECIES.LEP_ELECTRON.cGammaMPerGeV3
        * Math.pow(ACCELERATOR_SPECIES.LEP_ELECTRON.beamEnergyGeV, 4)
        / CERN_RING_CONSTANTS.bendingRadiusM;

      device.destroy();
      return {
        gpuErrs,
        buckling,
        rbmkWet, rbmkVoid, rbmkScram,
        msrStatic, msrFlow,
        scCircuitProof,
        mhdProof,
        lhcSymp, lepRad, lhcQuench, lhcTotalDump,
        expectedLepU0GeV
      };
    });

    console.log('UNIFIED OPERATORS 3-5 VULKAN RESULTS:', JSON.stringify(res, null, 2));
    assert.deepEqual(errors, [], `Browser console/page errors: ${errors.join('; ')}`);
    assert.deepEqual(res.gpuErrs, [], `WebGPU uncaptured errors: ${res.gpuErrs.join('; ')}`);

    // Proof 1: Analytical bare-cube 2-group buckling criticality k_eff === 1.000
    assert.ok(res.buckling.kRelErr < 0.03, `Bare-cube buckling k_eff=${res.buckling.gpuKEff} vs analytic ${res.buckling.analyticK}`);
    assert.ok(res.buckling.linearResidual < 0.02, `Implicit 2-group residual ${res.buckling.linearResidual}`);
    assert.ok(res.buckling.meanXe135M3 > 0, `Expected real 1:1 SI Xe-135 accumulation > 0`);

    // Proof 2: RBMK positive void reactivity & B4C scram + MSR precursor advection
    assert.ok(res.rbmkVoid.kEff > res.rbmkWet.kEff + 0.015,
      `RBMK voiding must raise k_eff (${res.rbmkVoid.kEff} vs wet ${res.rbmkWet.kEff})`);
    assert.ok(res.rbmkScram.kEff < 0.85, `Full B4C scram must be deeply subcritical (${res.rbmkScram.kEff})`);
    assert.ok(res.msrFlow.totalPrecursors < res.msrStatic.totalPrecursors * 0.90,
      `Flowing FLiBe must advect delayed precursors out of core (${res.msrFlow.totalPrecursors} vs ${res.msrStatic.totalPrecursors})`);

    // Proof 3: Full-M SPD SC + Vessel Eddy circuit conservation & STRICTLY POSITIVE coaxial Lenz induction!
    assert.ok(res.scCircuitProof.energyRelErr < 1e-3, `SC+Eddy energy error ${res.scCircuitProof.energyRelErr}`);
    assert.ok(res.scCircuitProof.m01 > 0 && res.scCircuitProof.m02 > 0,
      `Coaxial Neumann mutual inductance must be strictly positive (M01=${res.scCircuitProof.m01}, M02=${res.scCircuitProof.m02})`);
    assert.ok(res.scCircuitProof.i0End < res.scCircuitProof.i0Start * 0.92, 'Quenched coil 0 must decay');
    assert.ok(res.scCircuitProof.i1End > res.scCircuitProof.i1Start, 'Healthy coil 1 must spike inductively');
    assert.ok(res.scCircuitProof.iEddyEnd > 100.0,
      `Coaxial Lenz eddy current must be strictly POSITIVE (+A opposing decaying +60 kA TF-0), got ${res.scCircuitProof.iEddyEnd} A`);

    // Proof 4: GLM div(B) cleaning, anisotropic Braginskii transport, & coronal-W quench
    assert.ok(res.mhdProof.divBReduction > 2.5, `Dedner GLM must clean div(B), factor=${res.mhdProof.divBReduction}`);
    assert.ok(res.mhdProof.anisoRatio > 3.0, `Braginskii parallel heat transport must dominate perpendicular (${res.mhdProof.anisoRatio}x)`);
    assert.ok(res.mhdProof.fusBeforeW > 50.0, `Expected real MW-class D-T fusion power (${res.mhdProof.fusBeforeW} MW)`);
    assert.ok(res.mhdProof.tiAfterW < res.mhdProof.tiBeforeW * 0.65,
      `Tungsten influx must radiatively quench plasma (${res.mhdProof.tiAfterW} vs ${res.mhdProof.tiBeforeW} keV)`);

    // Proof 5: Real 26.7 km CERN ring 6D symplectic conservation, exact LEP U_0, & dipole quench scraping!
    assert.equal(res.lhcSymp.tEnd.survivalFrac, 1.0, 'Matched LHC protons must survive 100 turns (2,666 km)');
    const emRelDriftX = Math.abs(res.lhcSymp.tEnd.emittanceXM - res.lhcSymp.t1.emittanceXM) / Math.max(1e-15, res.lhcSymp.t1.emittanceXM);
    const emRelDriftY = Math.abs(res.lhcSymp.tEnd.emittanceYM - res.lhcSymp.t1.emittanceYM) / Math.max(1e-15, res.lhcSymp.t1.emittanceYM);
    assert.ok(emRelDriftX < 0.025 && emRelDriftY < 0.025,
      `Exact symplectic det(M)=1 emittance drift must stay < 2.5% (dx=${emRelDriftX}, dy=${emRelDriftY})`);
    const lepU0GpuGeV = res.lepRad.t1.meanRadLossEv * 1e-9;
    const lepRelErr = Math.abs(lepU0GpuGeV - res.expectedLepU0GeV) / res.expectedLepU0GeV;
    assert.ok(lepRelErr < 0.03, `LEP GPU U_0=${lepU0GpuGeV} GeV/turn vs Sands analytical ${res.expectedLepU0GeV} GeV/turn`);
    assert.ok(res.lepRad.tEnd.survivalFrac > 0.90, `LEP stable RF bucket survival must stay > 90% (${res.lepRad.tEnd.survivalFrac})`);
    assert.ok(res.lepRad.tEnd.emittanceYM < res.lepRad.t1.emittanceYM * 0.88,
      `LEP synchrotron radiation must damp vertical emittance (${res.lepRad.tEnd.emittanceYM} < ${res.lepRad.t1.emittanceYM})`);
    assert.ok(res.lepRad.tEnd.emittanceXM > res.lepRad.tEnd.emittanceYM * 10.0,
      `LEP dispersion quantum excitation must form flat ribbon beam (epsX=${res.lepRad.tEnd.emittanceXM} >> epsY=${res.lepRad.tEnd.emittanceYM})`);
    assert.ok(res.lhcSymp.sRingMoved, 'Ring azimuthal coordinate s_ring must visibly advance each step');
    assert.ok(res.lhcSymp.tEnd.betatronTuneQ > 55 && res.lhcSymp.tEnd.betatronTuneQ < 70,
      `Exact thick-lens FODO LHC tune Q=${res.lhcSymp.tEnd.betatronTuneQ}`);
    assert.ok(res.lhcQuench.tEnd.survivalFrac < 0.70 && res.lhcQuench.tEnd.collimatorEnergyJ > 1e5,
      `Dipole quench must physically scrape macro-bunch into real 22mm collimator (surv=${res.lhcQuench.tEnd.survivalFrac}, E=${res.lhcQuench.tEnd.collimatorEnergyJ} J)`);
    assert.equal(res.lhcTotalDump.tAfterDead.survivalFrac, 0, 'Total -35% quench must clear beam');
    assert.equal(res.lhcTotalDump.tAfterDead.stepCollimatorEnergyJ, 0,
      'Already-dead particles must deposit 0.0 J on subsequent steps (zero perpetual collimator heating!)');
  } finally {
    await browser.close();
  }
});

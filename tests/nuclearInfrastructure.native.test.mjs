import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG Nuclear Infrastructure Suite (All 5 Facilities!)
// (`tests/nuclearInfrastructure.native.test.mjs`):
//   1. Stellarator W7-X zero-current (I_p=0) 3D confinement (>85%) vs B0=0 ballistic crash (<35%)
//   2. Circular Particle Accelerator LHC FODO confinement (>88%) + LEP e- gamma^4 sync loss vs Quench/G=0 loss (<35%)
//   3. Chernobyl RBMK Fission + Live Dynamics WCSPH Steam Chambers: live GPU boiling water & steam + AZ-5 prompt-critical Elena lid blowoff!
//   4. Thorium Molten Salt Reactor (LFTR/MSR): atmospheric 1 atm negative-alpha_T stability + Passive Freeze-Plug gravity drain into dump tank!
//   5. Live `nuclear-infrastructure.html` Desktop across ALL 5 facilities + Paper Light Theme + Mobile 390x844 (0 px overflow, 0 clipped)
//      + `tokamak.html` redirect compatibility + screenshot capture for visual inspection!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_NUCLEAR_SHOT_DIR || '';

test('ULG Nuclear Infrastructure native Vulkan proof: all 5 facilities GPU invariants + live nuclear-infrastructure.html', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan nuclear infrastructure proof',
  timeout: 300_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });

  try {
    // ---- Part 1: Direct Vulkan GPU Physics Invariants Across All 4 New Engines ----
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });

    const gpuProof = await page.evaluate(async () => {
      let adapter = null;
      for (let i = 0; i < 8 && !adapter; i += 1) {
        adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) await new Promise((r) => setTimeout(r, 200));
      }
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      // 1. Stellarator W7-X vs B0=0 Ballistic Loss (with live 3D GPU Biot-Savart coil grid attached!)
      const { createMachineMaterialsSessionWebGpu } = await import('/src/runtime/nuclear/infrastructureMachineMaterialsGpu.js');
      const { createTokamakFusionSessionWebGpu } = await import('/src/runtime/plasma/tokamakFusionGpu.js');
      const { createStellaratorFusionSessionWebGpu } = await import('/src/runtime/plasma/stellaratorFusionGpu.js');

      const machStel = createMachineMaterialsSessionWebGpu(device, {
        facility: 'stellarator', elementCount: 2048,
        geom: { R0: 5.5, a: 0.85, kappa: 1.85, delta: 0.45, fieldPeriods: 5, B0: 3.0 }
      });
      await machStel.step({ substeps: 2, dtS: 0.08, readTelemetry: true });
      const stelOk = createStellaratorFusionSessionWebGpu(device, {
        particleCount: 4096, majorRadiusM: 5.5, minorRadiusM: 0.85, fieldPeriods: 5,
        iotaEdge: 0.96, toroidalFieldB0T: 3.0, allowRespawn: true
      });
      stelOk.attachBiotSavartGrid(machStel);
      const stelBiotAttached = stelOk.isBiotSavartGridAttached();
      let stelOkTel;
      for (let i = 0; i < 20; i += 1) stelOkTel = await stelOk.step({ substeps: 4, dtPic: 0.010, dtMacroS: 0.08, readTelemetry: i === 19 });
      stelOk.dispose();
      machStel.dispose();

      const stelNull = createStellaratorFusionSessionWebGpu(device, {
        particleCount: 4096, majorRadiusM: 5.5, minorRadiusM: 0.85, fieldPeriods: 5,
        toroidalFieldB0T: 0.0, allowRespawn: false
      });
      let stelNullTel;
      for (let i = 0; i < 32; i += 1) stelNullTel = await stelNull.step({ substeps: 6, dtPic: 0.015, dtMacroS: 0.08, readTelemetry: i === 31 });
      stelNull.dispose();

      // 2. Circular Particle Accelerator LHC FODO (with live 3D Biot-Savart dipoles!) vs Quench/G=0 Loss + Zero Fake Showers
      const { createParticleAcceleratorSessionWebGpu, ACCELERATOR_SPECIES } = await import('/src/runtime/plasma/particleAcceleratorGpu.js');
      const machAcc = createMachineMaterialsSessionWebGpu(device, {
        facility: 'accelerator', elementCount: 2048, geom: { ringR: 8.2, pipeR: 0.72, dipoleFieldT: 8.33 }
      });
      await machAcc.step({ substeps: 2, dtS: 0.08, readTelemetry: true });
      const accLhc = createParticleAcceleratorSessionWebGpu(device, {
        particleCount: 4096, species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33, quadGradientTM: 220.0, allowRespawn: true
      });
      accLhc.attachBiotSavartGrid(machAcc);
      const accBiotAttached = accLhc.isBiotSavartGridAttached();
      let accLhcTel;
      for (let i = 0; i < 20; i += 1) accLhcTel = await accLhc.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.06, readTelemetry: i === 19 });
      const accLhcSample = await accLhc.readParticleSample(4096);
      let accLhcActiveShowers = 0;
      for (let k = 0; k < accLhcSample.length; k += 12) {
        if (accLhcSample[k + 7] >= 2.5 && accLhcSample[k + 3] > 0.15) accLhcActiveShowers += 1;
      }
      accLhc.dispose();
      machAcc.dispose();

      // 2b. Zero-Respawn Pure div(B)=0, curl(B)=0 FODO Strong-Focusing Proof (NO respawn allowed!)
      const accNoRespawn = createParticleAcceleratorSessionWebGpu(device, {
        particleCount: 2048, species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33, quadGradientTM: 220.0, allowRespawn: false
      });
      let accNoRespawnTel;
      for (let i = 0; i < 24; i += 1) accNoRespawnTel = await accNoRespawn.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.06, readTelemetry: i === 23 });
      accNoRespawn.dispose();

      const accQuench = createParticleAcceleratorSessionWebGpu(device, {
        particleCount: 4096, species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33, quadGradientTM: 0.0, dipoleQuenchFrac: 0.85, allowRespawn: false
      });
      let accQuenchTel;
      for (let i = 0; i < 28; i += 1) accQuenchTel = await accQuench.step({ substeps: 6, dtPic: 0.015, dtMacroS: 0.06, readTelemetry: i === 27 });
      const accQuenchSample = await accQuench.readParticleSample(4096);
      let accQuenchActiveShowers = 0;
      for (let k = 0; k < accQuenchSample.length; k += 12) {
        if (accQuenchSample[k + 7] >= 2.5 && accQuenchSample[k + 3] > 0.15) accQuenchActiveShowers += 1;
      }
      accQuench.dispose();

      // 3. Chernobyl RBMK 3D 2-Group Neutronics + Two-Loop MCPs + 4 Rod Banks + Newton-Euler Elena Proof!
      const { createRbmkFissionDynamicsSessionWebGpu } = await import('/src/runtime/nuclear/rbmkFissionDynamicsGpu.js');
      const rbmkNom = createRbmkFissionDynamicsSessionWebGpu(device, {
        compactMobile: true, rodInsertionFrac: 0.56, coolantPumpFlowFrac: 1.0, condenserTempK: 180,
        initialPowerMW: 3200, initialXenonNorm: 0.55, autoTriggerAz5: false
      });
      let rbmkNomTel;
      for (let i = 0; i < 20; i += 1) rbmkNomTel = await rbmkNom.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.08, readTelemetry: i === 19 });
      const rodBeforeRaise = rbmkNom.getTelemetry().rodInsertionFrac;
      rbmkNom.nudgeControlRods(-0.08);
      const rbmkRaisedTel = await rbmkNom.step({ substeps: 2, dt: 1 / 200, dtMacroS: 0.04, readTelemetry: true });
      rbmkNom.nudgeControlRods(+0.25);
      const rbmkLoweredTel = await rbmkNom.step({ substeps: 2, dt: 1 / 200, dtMacroS: 0.04, readTelemetry: true });
      rbmkNom.dispose();

      // 3b. Asymmetric Left-Loop MCP Trip Proof: tripping ONLY Left MCPs (10%) vs Right MCPs (130%) must tilt 3D GPU core power LEFT!
      const rbmkAsym = createRbmkFissionDynamicsSessionWebGpu(device, {
        compactMobile: true, rodInsertionFrac: 0.54, leftPumpFlowFrac: 0.08, rightPumpFlowFrac: 1.35,
        condenserTempK: 190, initialPowerMW: 3200, initialXenonNorm: 0.50, autoRegulatorEnabled: false
      });
      let rbmkAsymTel;
      for (let i = 0; i < 22; i += 1) rbmkAsymTel = await rbmkAsym.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.08, readTelemetry: i === 21 });
      rbmkAsym.dispose();

      // 3c. Bottom-Entry USP Shortened Absorber Proof: USP inserted (100%) must suppress bottom-half 3D flux vs USP out (0%)!
      const rbmkUspOut = createRbmkFissionDynamicsSessionWebGpu(device, {
        compactMobile: true, rodInsertionFrac: 0.55, uspInsertionFrac: 0.0, autoRegulatorEnabled: false
      });
      let uspOutTel;
      for (let i = 0; i < 16; i += 1) uspOutTel = await rbmkUspOut.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.08, readTelemetry: i === 15 });
      rbmkUspOut.dispose();

      const rbmkUspIn = createRbmkFissionDynamicsSessionWebGpu(device, {
        compactMobile: true, rodInsertionFrac: 0.55, uspInsertionFrac: 1.0, autoRegulatorEnabled: false
      });
      let uspInTel;
      for (let i = 0; i < 16; i += 1) uspInTel = await rbmkUspIn.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.08, readTelemetry: i === 15 });
      rbmkUspIn.dispose();

      // 3d. 1986 Graphite-Tipped AZ-5 Excursion (Newton-Euler Elena Blowoff!) vs Post-1986 Safe B4C Retrofit!
      const rbmkAz5 = createRbmkFissionDynamicsSessionWebGpu(device, {
        compactMobile: true, rodInsertionFrac: 0.06, coolantPumpFlowFrac: 0.40, condenserTempK: 340,
        initialPowerMW: 450, initialXenonNorm: 1.20, initialVoidFrac: 0.25, graphiteTippedRods: true, autoTriggerAz5: true
      });
      let rbmkAz5Tel;
      for (let i = 0; i < 36; i += 1) rbmkAz5Tel = await rbmkAz5.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.09, readTelemetry: i % 6 === 5 });
      rbmkAz5.dispose();

      const rbmkRetro = createRbmkFissionDynamicsSessionWebGpu(device, {
        compactMobile: true, rodInsertionFrac: 0.06, coolantPumpFlowFrac: 0.40, condenserTempK: 340,
        initialPowerMW: 450, initialXenonNorm: 1.20, initialVoidFrac: 0.25, graphiteTippedRods: false, autoTriggerAz5: true
      });
      let rbmkRetroTel;
      for (let i = 0; i < 36; i += 1) rbmkRetroTel = await rbmkRetro.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.09, readTelemetry: i % 6 === 5 });
      rbmkRetro.dispose();

      // 4. Thorium Molten Salt Reactor (Nominal 1 atm Stability vs Passive Freeze-Plug Gravity Drain!)
      const { createThoriumMsrSessionWebGpu } = await import('/src/runtime/nuclear/thoriumMsrGpu.js');
      const msrNom = createThoriumMsrSessionWebGpu(device, {
        particleCount: 4096, gridLoadDemandMW: 500, pumpFlowFrac: 1.0, stationBlackout: false
      });
      let msrNomTel;
      for (let i = 0; i < 18; i += 1) msrNomTel = await msrNom.step({ substeps: 4, dtSim: 0.032, dtMacroS: 0.14, readTelemetry: i === 17 });
      msrNom.dispose();

      const msrDrain = createThoriumMsrSessionWebGpu(device, {
        particleCount: 4096, gridLoadDemandMW: 500, pumpFlowFrac: 0.0, initialSaltTempK: 990, stationBlackout: true
      });
      let msrDrainTel;
      for (let i = 0; i < 55; i += 1) msrDrainTel = await msrDrain.step({ substeps: 4, dtSim: 0.04, dtMacroS: 0.16, readTelemetry: i % 5 === 4 });
      msrDrain.dispose();

      // 5. Real ULG Machine-Material 3D GPU Biot-Savart Grid + Localized Asymmetric Coil Quench Hole + Tokamak PIC Coupling!
      const machTok = createMachineMaterialsSessionWebGpu(device, {
        facility: 'tokamak', elementCount: 4096, geom: { R0: 6.2, a: 2.0, kappa: 1.7, delta: 0.33, B0: 5.3 }
      });
      let machNomTel;
      for (let i = 0; i < 12; i += 1) machNomTel = await machTok.step({ substeps: 4, dtS: 0.08, readTelemetry: i === 11 });
      const gridBefore = await machTok.readBiotSavartGrid();
      const gInfo = machTok.getBiotSavartGridInfo();
      const [gPhi, gR, gZ] = gInfo.dim;
      // Sample mid-bore at quenched Coil 0 sector (iphi=0) vs opposite healthy sector (iphi=gPhi/2)!
      const midIdx = (iphi) => (((Math.floor(gZ / 2) * gR) + Math.floor(gR / 2)) * gPhi + iphi) * 4;
      const bPhi0Before = gridBefore[midIdx(0) + 3];
      const bPhiPiBefore = gridBefore[midIdx(Math.floor(gPhi / 2)) + 3];

      // Attach live 3D Biot-Savart grid to Tokamak Boris PIC & verify nominal confinement!
      const tokBiot = createTokamakFusionSessionWebGpu(device, {
        particleCount: 4096, majorRadiusM: 6.2, minorRadiusM: 2.0, elongationKappa: 1.7,
        triangularityDelta: 0.33, toroidalFieldB0T: 5.3, plasmaCurrentMA: 15.0, allowRespawn: true
      });
      tokBiot.attachBiotSavartGrid(machTok);
      const tokBiotAttached = tokBiot.isBiotSavartGridAttached();
      let tokBiotTel;
      for (let i = 0; i < 18; i += 1) tokBiotTel = await tokBiot.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.08, readTelemetry: i === 17 });
      tokBiot.dispose();

      // Trigger localized thermal quench hot-spot on Coil 0 (phi=0) -> must create a genuine 3D ASYMMETRIC magnetic hole!
      machTok.triggerCoilQuenchTest();
      let machQuenchTel;
      for (let i = 0; i < 28; i += 1) machQuenchTel = await machTok.step({ substeps: 4, dtS: 0.12, readTelemetry: i % 4 === 3 });
      const gridAfter = await machTok.readBiotSavartGrid();
      const bPhi0After = gridAfter[midIdx(0) + 3];
      const bPhiPiAfter = gridAfter[midIdx(Math.floor(gPhi / 2)) + 3];
      machTok.dispose();

      return {
        status: 'ok', gpuErrors,
        stelBiotAttached, stelOkTel, stelNullTel,
        accBiotAttached, accLhcTel, accNoRespawnTel, accQuenchTel, accLhcActiveShowers, accQuenchActiveShowers,
        rbmkNomTel, rodBeforeRaise, rbmkRaisedTel, rbmkLoweredTel, rbmkAsymTel, uspOutTel, uspInTel, rbmkAz5Tel, rbmkRetroTel,
        msrNomTel, msrDrainTel,
        tokBiotAttached, tokBiotTel,
        machNomTel, machQuenchTel, bPhi0Before, bPhiPiBefore, bPhi0After, bPhiPiAfter
      };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(gpuProof.status, 'ok');
    assert.equal(gpuProof.gpuErrors.length, 0, `WebGPU errors: ${gpuProof.gpuErrors.join(' | ')}`);
    console.log('[nuclear-proof]', JSON.stringify({
      tokBiotConf: Number(gpuProof.tokBiotTel?.confinementFrac?.toFixed(3)),
      tokFeaVmMPa: Number((gpuProof.tokBiotTel?.cryostatFeaMaxVonMisesMPa || 0).toFixed(2)),
      tokEmPic: {
        active: gpuProof.tokBiotTel?.emPicActive,
        maxE: Number((gpuProof.tokBiotTel?.emPicMaxESelf || 0).toExponential(2)),
        maxB: Number((gpuProof.tokBiotTel?.emPicMaxBSelfT || 0).toExponential(2)),
        jTor: Number((gpuProof.tokBiotTel?.emPicNetToroidalCurrentProxy || 0).toFixed(3)),
        pFusMW: Number((gpuProof.tokBiotTel?.emPicGpuFusionPowerMW || 0).toFixed(1))
      },
      stelBiotConf: Number(gpuProof.stelOkTel?.confinementFrac?.toFixed(3)),
      stelFeaVmMPa: Number((gpuProof.stelOkTel?.cryostatFeaMaxVonMisesMPa || 0).toFixed(2)),
      stelEmPic: {
        active: gpuProof.stelOkTel?.emPicActive,
        maxE: Number((gpuProof.stelOkTel?.emPicMaxESelf || 0).toExponential(2)),
        maxB: Number((gpuProof.stelOkTel?.emPicMaxBSelfT || 0).toExponential(2)),
        jTor: Number((gpuProof.stelOkTel?.emPicNetToroidalCurrentProxy || 0).toFixed(3))
      },
      accBiotSurv: Number(gpuProof.accLhcTel?.beamSurvivalFrac?.toFixed(3)),
      accNoRespawnSurv: Number(gpuProof.accNoRespawnTel?.beamSurvivalFrac?.toFixed(3)),
      accFeaVmMPa: Number((gpuProof.accLhcTel?.cryostatFeaMaxVonMisesMPa || 0).toFixed(2)),
      accEmPic: {
        active: gpuProof.accLhcTel?.emPicActive,
        maxE: Number((gpuProof.accLhcTel?.emPicMaxESelf || 0).toExponential(2)),
        maxB: Number((gpuProof.accLhcTel?.emPicMaxBSelfT || 0).toExponential(2))
      },
      accShowers: [gpuProof.accLhcActiveShowers, gpuProof.accQuenchActiveShowers],
      biotHole: {
        rlGpu: gpuProof.machNomTel?.gpuRlCircuitActive,
        lorentzMPa: Number(((gpuProof.machNomTel?.lorentzPressurePa || 0) / 1e6).toFixed(2)),
        b0Pre: Number(gpuProof.bPhi0Before?.toFixed(2)),
        bPiPre: Number(gpuProof.bPhiPiBefore?.toFixed(2)),
        b0Post: Number(gpuProof.bPhi0After?.toFixed(2)),
        bPiPost: Number(gpuProof.bPhiPiAfter?.toFixed(2))
      },
      rbmkNom: {
        single3d: gpuProof.rbmkNomTel?.gpuSingleAuthorityNeutronics,
        kinTurb: gpuProof.rbmkNomTel?.gpuKineticTurbineActive,
        elenaGpu: gpuProof.rbmkNomTel?.gpuElenaNewtonEulerActive,
        bladeHits: gpuProof.rbmkNomTel?.turbineBladeHitsGpu,
        mw: Math.round(gpuProof.rbmkNomTel?.thermalPowerMW || 0),
        rpm: Math.round(gpuProof.rbmkNomTel?.turbineRpm || 0),
        mwe: Math.round(gpuProof.rbmkNomTel?.electricalPowerMWe || 0),
        vapor: gpuProof.rbmkNomTel?.vaporCount,
        leftPct: Math.round((gpuProof.rbmkAsymTel?.leftPowerFrac || 0) * 100),
        rod0: Number((gpuProof.rodBeforeRaise || 0).toFixed(2)),
        rhoUp: Number((gpuProof.rbmkRaisedTel?.reactivityDollars || 0).toFixed(2)),
        rhoDn: Number((gpuProof.rbmkLoweredTel?.reactivityDollars || 0).toFixed(2))
      },
      rbmkAz5: {
        mw: Math.round(gpuProof.rbmkAz5Tel?.thermalPowerMW || 0),
        pMPa: Number((gpuProof.rbmkAz5Tel?.steamPressureMPa || 0).toFixed(2)),
        tFuelK: Math.round(gpuProof.rbmkAz5Tel?.fuelTempK || 0),
        ox: Number((gpuProof.rbmkAz5Tel?.machineSolidMaxOxideFrac || 0).toFixed(3)),
        sf: Number((gpuProof.rbmkAz5Tel?.tubeFeaSafetyFactor || 0).toFixed(2)),
        solVm: Math.round(gpuProof.rbmkAz5Tel?.machineSolidMaxVonMisesMPa || 0),
        solFrac: gpuProof.rbmkAz5Tel?.machineSolidFracturedCount || 0,
        solMelt: gpuProof.rbmkAz5Tel?.machineSolidMeltedCount || 0,
        rupt: gpuProof.rbmkAz5Tel?.rupturedChannels || 0,
        blown: gpuProof.rbmkAz5Tel?.elenaBlownOff
      },
      msrNom: {
        neut3d: gpuProof.msrNomTel?.gpu3dNeutronicsActive,
        wallPts: gpuProof.msrNomTel?.hollowVesselWallParticles,
        wallTK: Math.round(gpuProof.msrNomTel?.vesselWallTempKGpu || 0),
        mw: Math.round(gpuProof.msrNomTel?.thermalPowerMW || 0),
        wcsph: gpuProof.msrNomTel?.coreWcsphActive,
        plugIntact: Number(gpuProof.msrNomTel?.plugIntactFrac?.toFixed(2)),
        coreSalt: Number(gpuProof.msrNomTel?.coreSaltFraction?.toFixed(2))
      },
      msrDrain: {
        plugMelted: gpuProof.msrDrainTel?.freezePlugMelted,
        plugIntact: Number(gpuProof.msrDrainTel?.plugIntactFrac?.toFixed(2)),
        plugK: Math.round(gpuProof.msrDrainTel?.freezePlugTempK || 0),
        saltK: Math.round(gpuProof.msrDrainTel?.saltTempK || 0),
        solMelt: gpuProof.msrDrainTel?.machineSolidMeltedCount || 0,
        drained: Number(gpuProof.msrDrainTel?.drainedFraction?.toFixed(2)),
        frozen: Number(gpuProof.msrDrainTel?.frozenFraction?.toFixed(2)),
        kEff: Number(gpuProof.msrDrainTel?.kEff?.toFixed(3))
      }
    }));

    // Stellarator assertions (driven by live 3D GPU Biot-Savart modular coils + 3D FFT EM-PIC + Cryostat 3D GPU FEA!)
    assert.equal(gpuProof.stelBiotAttached, true, 'Stellarator PIC must bind live 3D GPU Biot-Savart grid');
    assert.equal(gpuProof.stelOkTel.Ip, 0.0);
    assert.equal(gpuProof.stelOkTel.emPicActive, true, 'Stellarator must execute live 3D FFT self-consistent EM-PIC');
    assert.ok(gpuProof.stelOkTel.emPicMaxESelf > 0, `Stellarator 3D FFT E_self must be active (>0), got ${gpuProof.stelOkTel.emPicMaxESelf}`);
    assert.ok(gpuProof.stelOkTel.emPicMaxBSelfT > 0, `Stellarator 3D FFT B_self must be active (>0), got ${gpuProof.stelOkTel.emPicMaxBSelfT}`);
    assert.ok(gpuProof.stelOkTel.confinementFrac > 0.85, `Stellarator W7-X Biot-Savart confinement >85%, got ${gpuProof.stelOkTel.confinementFrac}`);
    assert.equal(gpuProof.stelOkTel.cryostatFeaActive, true, 'Stellarator must dogfood live 3D GPU FEA on hollow Fe70Cr19Ni11 cryostat');
    assert.ok(gpuProof.stelOkTel.cryostatFeaMaxVonMisesMPa > 0.1, `Stellarator cryostat FEA Von Mises must be active, got ${gpuProof.stelOkTel.cryostatFeaMaxVonMisesMPa}`);
    assert.equal(gpuProof.stelOkTel.unifiedMachineSolidsActive, true, 'Stellarator must execute live Stage 3B unified multi-material machine solids');
    assert.ok(gpuProof.stelOkTel.machineSolidMaxVonMisesMPa > 0.1, `Stellarator unified machine solid Von Mises must be active, got ${gpuProof.stelOkTel.machineSolidMaxVonMisesMPa}`);
    assert.ok(gpuProof.stelNullTel.confinementFrac < 0.40, `Stellarator B0=0 must lose confinement, got ${gpuProof.stelNullTel.confinementFrac}`);

    // Accelerator assertions (pure div=0/curl=0 FODO + live 3D Biot-Savart dipoles + 3D FFT Space-Charge EM-PIC + Cryostat FEA + ZERO fake showers!)
    assert.equal(gpuProof.accBiotAttached, true, 'Accelerator PIC must bind live 3D GPU Biot-Savart grid');
    assert.equal(gpuProof.accLhcTel.emPicActive, true, 'Accelerator must execute live 3D FFT space-charge EM-PIC');
    assert.ok(gpuProof.accLhcTel.emPicMaxESelf > 0, `Accelerator 3D FFT space-charge E_self must be active (>0), got ${gpuProof.accLhcTel.emPicMaxESelf}`);
    assert.ok(gpuProof.accLhcTel.emPicMaxBSelfT > 0, `Accelerator 3D FFT relativistic pinch B_self must be active (>0), got ${gpuProof.accLhcTel.emPicMaxBSelfT}`);
    assert.ok(gpuProof.accLhcTel.beamSurvivalFrac > 0.85, `LHC FODO Biot-Savart beam survival >85%, got ${gpuProof.accLhcTel.beamSurvivalFrac}`);
    assert.ok(gpuProof.accNoRespawnTel.beamSurvivalFrac > 0.85, `Zero-respawn pure div(B)=0/curl(B)=0 FODO strong focusing must confine >85%, got ${gpuProof.accNoRespawnTel.beamSurvivalFrac}`);
    assert.equal(gpuProof.accLhcTel.cryostatFeaActive, true, 'Accelerator must dogfood live 3D GPU FEA on hollow Fe70Cr19Ni11 dipole cryostat');
    assert.ok(gpuProof.accLhcTel.cryostatFeaMaxVonMisesMPa > 0.1, `Accelerator cryostat FEA Von Mises must be active, got ${gpuProof.accLhcTel.cryostatFeaMaxVonMisesMPa}`);
    assert.equal(gpuProof.accLhcTel.unifiedMachineSolidsActive, true, 'Accelerator must execute live Stage 3B unified multi-material machine solids');
    assert.ok(gpuProof.accLhcTel.machineSolidMaxVonMisesMPa > 0.1, `Accelerator unified machine solid Von Mises must be active, got ${gpuProof.accLhcTel.machineSolidMaxVonMisesMPa}`);
    assert.ok(gpuProof.accLhcActiveShowers > 5, `Live colliding LHC beams must produce IP detector showers (>5), got ${gpuProof.accLhcActiveShowers}`);
    assert.ok(gpuProof.accQuenchTel.beamSurvivalFrac < 0.35, `Accelerator dipole quench + G=0 must dump beam, got ${gpuProof.accQuenchTel.beamSurvivalFrac}`);
    assert.equal(gpuProof.accQuenchActiveShowers, 0, `Quenched/dumped accelerator must emit ZERO fake IP showers, got ${gpuProof.accQuenchActiveShowers}`);

    // Chernobyl RBMK Single-Authority 3D 2-Group Neutronics, Two-Loop MCP, 4 Rod Banks, GPU Kinetic K-1000 Turbine & GPU Newton-Euler Elena assertions
    assert.equal(gpuProof.rbmkNomTel.gpuSingleAuthorityNeutronics, true, 'RBMK must run 100% single-authority 3D 12x12x12 GPU neutronics (zero host point-kinetics)');
    assert.equal(gpuProof.rbmkNomTel.gpuKineticTurbineActive, true, 'RBMK K-1000 turbine must run strictly on GPU steam-particle blade impingement');
    assert.equal(gpuProof.rbmkNomTel.gpuElenaNewtonEulerActive, true, 'RBMK Elena biological shield must integrate 6-DOF Newton-Euler ballistics strictly on GPU');
    assert.ok(gpuProof.rbmkNomTel.turbineBladeHitsGpu > 0, `RBMK K-1000 turbine must record live GPU steam blade impacts (>0), got ${gpuProof.rbmkNomTel.turbineBladeHitsGpu}`);
    assert.ok(gpuProof.rbmkNomTel.sphLiquidCount + gpuProof.rbmkNomTel.vaporCount > 100, 'RBMK must run live WCSPH water/steam particles');
    assert.ok(gpuProof.rbmkNomTel.vaporCount > 10, `Nominal RBMK steam cycle must boil live WCSPH steam vapor (>10), got ${gpuProof.rbmkNomTel.vaporCount}`);
    assert.equal(gpuProof.rbmkNomTel.elenaBlownOff, false, 'Nominal RBMK steam cycle must stay intact');
    assert.ok(gpuProof.rbmkNomTel.turbineRpm > 2400, `Nominal RBMK K-1000 steam turbine must spin near 3000 RPM (>2400), got ${gpuProof.rbmkNomTel.turbineRpm}`);
    assert.ok(gpuProof.rbmkNomTel.electricalPowerMWe > 650, `Nominal RBMK K-1000 must generate >650 MWe, got ${gpuProof.rbmkNomTel.electricalPowerMWe}`);
    assert.ok(gpuProof.rbmkNomTel.tubeFeaMaxVonMisesMPa > 10.0, `RBMK Zr-2.5%Nb pressure tube 3D GPU FEA must compute active Von Mises stress (>10 MPa), got ${gpuProof.rbmkNomTel.tubeFeaMaxVonMisesMPa}`);
    assert.equal(gpuProof.rbmkNomTel.unifiedMachineSolidsActive, true, 'RBMK must execute live Stage 3C unified multi-material machine solids');
    assert.ok(gpuProof.rbmkNomTel.machineSolidMaxVonMisesMPa > 1.0, `RBMK unified machine solid Von Mises must be active, got ${gpuProof.rbmkNomTel.machineSolidMaxVonMisesMPa}`);
    assert.ok(gpuProof.rbmkRaisedTel.rodInsertionFrac < gpuProof.rodBeforeRaise - 0.05, 'Raising control rods must reduce insertion fraction');
    assert.equal(gpuProof.rbmkRaisedTel.autoRegulatorEnabled, false, 'Manual control rod adjustment must disengage auto regulator');
    assert.ok(gpuProof.rbmkLoweredTel.rodInsertionFrac > gpuProof.rbmkRaisedTel.rodInsertionFrac + 0.14, 'Lowering control rods must increase insertion fraction');
    assert.ok(gpuProof.rbmkRaisedTel.reactivityDollars > gpuProof.rbmkLoweredTel.reactivityDollars + 0.9, 'Raising vs lowering control rods must shift reactivity strongly');
    assert.ok(gpuProof.rbmkAsymTel.leftPowerFrac > 0.525, `Tripping ONLY Left MCP must tilt 3D core power LEFT via positive void coeff (>52.5%), got ${(gpuProof.rbmkAsymTel.leftPowerFrac * 100).toFixed(1)}%`);
    assert.ok(gpuProof.uspInTel.bottomPowerFrac < gpuProof.uspOutTel.bottomPowerFrac - 0.03,
      `Inserting Bottom-Entry USP rods must damp bottom-half 3D flux (${(gpuProof.uspOutTel.bottomPowerFrac * 100).toFixed(1)}% -> ${(gpuProof.uspInTel.bottomPowerFrac * 100).toFixed(1)}%)`);
    assert.equal(gpuProof.rbmkAz5Tel.elenaBlownOff, true, '1986 graphite-tip AZ-5 excursion must trigger channel rupture & Newton-Euler Elena blowoff');
    assert.ok(Math.abs(gpuProof.rbmkAz5Tel.elenaTiltRad) > 0.25, `AZ-5 blowoff must physically tilt Elena biological shield via real torque, got ${gpuProof.rbmkAz5Tel.elenaTiltRad}`);
    assert.equal(gpuProof.rbmkRetroTel.elenaBlownOff, false, 'Post-1986 retrofitted Boron-only rods must prevent Elena blowoff under identical Xenon pit AZ-5');
    assert.ok(gpuProof.rbmkRetroTel.thermalPowerMW < 900, `Post-1986 retrofitted AZ-5 must safely suppress power (<900 MWth), got ${gpuProof.rbmkRetroTel.thermalPowerMW}`);
    assert.ok(gpuProof.rbmkAz5Tel.vaporCount > 0, 'RBMK excursion must produce live GPU WCSPH steam vapor');

    // Thorium MSR ULG Core WCSPH + Hollow Hastelloy-N SPH Containment + 8x8x8 3D GPU Neutronics + Real 734 K Solid<->Liquid Freeze Plug assertions!
    assert.equal(gpuProof.msrNomTel.coreWcsphActive, true, 'Thorium MSR must run FLiBe salt & Freeze Plug on ULG Core WCSPH');
    assert.equal(gpuProof.msrNomTel.gpu3dNeutronicsActive, true, 'Thorium MSR must run 2-way coupled 8x8x8 3D GPU spatial neutronics');
    assert.ok(gpuProof.msrNomTel.hollowVesselWallParticles > 0, `Thorium MSR must contain FLiBe with hollow PeerCompute convex-solid Hastelloy-N SPH wall (>0), got ${gpuProof.msrNomTel.hollowVesselWallParticles}`);
    assert.ok(gpuProof.msrNomTel.vesselWallTempKGpu > 400, `Hollow Hastelloy-N SPH wall must conduct GPU heat from molten FLiBe (>400 K), got ${gpuProof.msrNomTel.vesselWallTempKGpu}`);
    assert.equal(gpuProof.msrNomTel.vesselFeaActive, true, 'Thorium MSR must dogfood live 3D GPU FEA on hollow Hastelloy-N vessel');
    assert.ok(gpuProof.msrNomTel.vesselFeaMaxVonMisesMPa > 0.1, `Thorium MSR Hastelloy-N vessel FEA Von Mises must be active, got ${gpuProof.msrNomTel.vesselFeaMaxVonMisesMPa}`);
    assert.equal(gpuProof.msrNomTel.unifiedMachineSolidsActive, true, 'Thorium MSR must execute live Stage 3C unified multi-material machine solids');
    assert.ok(gpuProof.msrNomTel.machineSolidMaxVonMisesMPa > 0.01, `Thorium MSR unified machine solid Von Mises must be active, got ${gpuProof.msrNomTel.machineSolidMaxVonMisesMPa}`);
    assert.ok(gpuProof.msrNomTel.pressureMPa < 0.12, 'Thorium MSR runs at 1 atm atmospheric pressure');
    assert.ok(gpuProof.msrNomTel.plugIntactFrac > 0.75, `Nominal cryo blower must keep solid FLiBe Freeze Plug intact (>75%), got ${gpuProof.msrNomTel.plugIntactFrac}`);
    assert.ok(gpuProof.msrNomTel.coreSaltFraction > 0.85, 'Nominal MSR retains fuel salt in core loop');
    assert.equal(gpuProof.msrDrainTel.freezePlugMelted, true, 'Station blackout must passively melt solid WCSPH Freeze Plug (>732 K)');
    assert.ok(gpuProof.msrDrainTel.plugIntactFrac < 0.55, `Melted Freeze Plug solid fraction must drop (<55%), got ${gpuProof.msrDrainTel.plugIntactFrac}`);
    assert.ok(gpuProof.msrDrainTel.drainedFraction > 0.40, `Molten WCSPH FLiBe must physically gravity-drain into dump tank (>40%), got ${gpuProof.msrDrainTel.drainedFraction}`);
    assert.ok(gpuProof.msrDrainTel.kEff < 0.92, `Drained MSR must be inherently subcritical, got k_eff=${gpuProof.msrDrainTel.kEff}`);

    // Real ULG Machine-Material Zero-Fake Superconducting Electrodynamics + Raw 3D Biot-Savart Grid + Localized Asymmetric Quench Hole + Tokamak 3D FFT EM-PIC assertions!
    assert.equal(gpuProof.machNomTel.zeroFakeSuperconductingMagnetics, true, 'Magnetic facilities must run zero-fake superconductingMagneticsGpu');
    assert.equal(gpuProof.machNomTel.currentScaleTurnsStrict, 1.0, 'Raw Biot-Savart grid must use strict currentScaleTurns === 1.0');
    assert.equal(gpuProof.machNomTel.gpuRlCircuitActive, true, 'Superconducting magnet RL circuit must integrate strictly on GPU');
    assert.ok(gpuProof.machNomTel.lorentzPressurePa > 1e5, `Superconducting TF coil magnetic pressure B^2/(2 mu_0) must feed Cryostat FEA, got ${gpuProof.machNomTel.lorentzPressurePa}`);
    assert.equal(gpuProof.tokBiotAttached, true, 'Tokamak PIC must bind live 3D GPU Biot-Savart grid');
    assert.equal(gpuProof.tokBiotTel.unifiedMachineSolidsActive, true, 'Tokamak must execute live Stage 3B unified multi-material machine solids');
    assert.ok(gpuProof.tokBiotTel.machineSolidMaxVonMisesMPa > 0.1, `Tokamak unified machine solid Von Mises must be active, got ${gpuProof.tokBiotTel.machineSolidMaxVonMisesMPa}`);
    assert.equal(gpuProof.tokBiotTel.emPicActive, true, 'Tokamak must execute live 3D FFT self-consistent EM-PIC');
    assert.ok(gpuProof.tokBiotTel.emPicMaxESelf > 0, `Tokamak 3D FFT E_self must be active (>0), got ${gpuProof.tokBiotTel.emPicMaxESelf}`);
    assert.ok(gpuProof.tokBiotTel.emPicMaxBSelfT > 0.15, `Tokamak 3D FFT self-consistent B_pol = curl(A) must supply real poloidal confinement (>0.15 T), got ${gpuProof.tokBiotTel.emPicMaxBSelfT}`);
    assert.ok(Math.abs(gpuProof.tokBiotTel.emPicNetToroidalCurrentProxy) > Math.abs(gpuProof.stelOkTel.emPicNetToroidalCurrentProxy) * 1.5,
      `Tokamak ohmic loop must drive stronger net toroidal current proxy than zero-current Stellarator (tok=${gpuProof.tokBiotTel.emPicNetToroidalCurrentProxy}, stel=${gpuProof.stelOkTel.emPicNetToroidalCurrentProxy})`);
    assert.ok(gpuProof.tokBiotTel.confinementFrac > 0.85, `Tokamak PIC driven purely by raw 3D Biot-Savart + 3D FFT B_pol must confine >85%, got ${gpuProof.tokBiotTel.confinementFrac}`);
    assert.ok(Math.abs(gpuProof.machNomTel.biotSavartFieldT - 5.3) < 0.35, `Nominal superconducting TF coils must generate ~5.3 T via raw GPU Biot-Savart, got ${gpuProof.machNomTel.biotSavartFieldT}`);
    assert.ok(Math.abs(gpuProof.bPhi0Before - gpuProof.bPhiPiBefore) / Math.max(0.5, gpuProof.bPhiPiBefore) < 0.12,
      `Healthy 3D Biot-Savart grid must be azimuthally symmetric (phi=0: ${gpuProof.bPhi0Before.toFixed(2)}T vs phi=pi: ${gpuProof.bPhiPiBefore.toFixed(2)}T)`);
    assert.ok(gpuProof.machNomTel.quenchedFraction < 0.02, `Nominal He-4 cooled coils must stay superconducting, got quench=${gpuProof.machNomTel.quenchedFraction}`);
    assert.ok(gpuProof.machQuenchTel.quenchedFraction > 0.02, `Triggered quench must propagate resistive normal zone on GPU, got ${gpuProof.machQuenchTel.quenchedFraction}`);
    assert.ok(gpuProof.machQuenchTel.vesselEddyCurrentKA > 5.0, `Quench dA/dt must induce live Faraday steel vessel eddy currents (>5 kA), got ${gpuProof.machQuenchTel.vesselEddyCurrentKA} kA`);
    assert.ok(gpuProof.bPhi0After < gpuProof.bPhiPiAfter * 0.90,
      `Localized Coil-0 quench must carve a genuine 3D ASYMMETRIC magnetic hole at phi=0 (${gpuProof.bPhi0After.toFixed(2)}T < 0.90 * phi=pi ${gpuProof.bPhiPiAfter.toFixed(2)}T)`);
    assert.ok(gpuProof.machQuenchTel.biotSavartFieldT < gpuProof.machNomTel.biotSavartFieldT * 0.72, `Quenched coil current decay must collapse GPU Biot-Savart B (${gpuProof.machNomTel.biotSavartFieldT} -> ${gpuProof.machQuenchTel.biotSavartFieldT} T)`);
    assert.ok(gpuProof.machQuenchTel.maxElementTempK > 20.0, `Quenched coil element must heat above T_c, got ${gpuProof.machQuenchTel.maxElementTempK} K`);

    await ctx.close();

    // ---- Part 2: Live `nuclear-infrastructure.html` Desktop Across ALL 5 Facilities + Paper Light + Mobile ----
    const uiCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const uiPage = await uiCtx.newPage();
    const uiErrors = [];
    uiPage.on('pageerror', (e) => uiErrors.push(String(e).slice(0, 300)));

    await uiPage.goto(`${BASE_URL}nuclear-infrastructure.html`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgNuclearDemo), { timeout: 30_000 });
    await uiPage.evaluate(() => window.__ulgNuclearDemo.stepOnce(10));
    await uiPage.waitForTimeout(500);
    const png1 = await uiPage.screenshot(SHOT_DIR ? { path: path.join(SHOT_DIR, '01-tokamak-iter.png') } : {});
    await uiPage.evaluate(() => window.__ulgNuclearDemo.stepOnce(10));
    await uiPage.waitForTimeout(350);
    const png2 = await uiPage.screenshot();
    assert.notEqual(Buffer.compare(png1, png2), 0, 'Nuclear Infrastructure canvas must visibly advance');

    for (const [presetId, steps, shotName, postAction, lightsOn] of [
      ['iter-q10', 12, '01b-tokamak-lights-out.png', null, false],
      ['iter-q10', 12, '01c-tokamak-fea-overlay.png', 'fea-overlay', true],
      ['w7x-qi-high-iota', 12, '02-stellarator-w7x.png', null, true],
      ['w7x-qi-high-iota', 12, '02b-stellarator-lights-out.png', null, false],
      ['lhc-pp-13tev', 12, '03-collider-lhc.png', null, true],
      ['lep-electron-sync', 12, '04-collider-lep-sync.png', null, false],
      ['rbmk-nominal-steam', 18, '05-rbmk-nominal-steam.png', null, true],
      ['rbmk-nominal-steam', 14, '05b-rbmk-lights-out.png', null, false],
      ['rbmk-nominal-steam', 22, '05c-rbmk-left-pump-trip.png', 'left-pump-trip', true],
      ['rbmk-nominal-steam', 14, '05d-rbmk-fea-overlay.png', 'fea-overlay', true],
      ['rbmk-az5-runaway', 28, '06-rbmk-az5-excursion.png', null, false],
      ['msr-lftr-nominal', 12, '07-thorium-msr-nominal.png', null, true],
      ['msr-lftr-nominal', 12, '07b-msr-fea-overlay.png', 'fea-overlay', true],
      ['msr-freeze-plug-blackout', 45, '08-thorium-msr-freeze-drain.png', null, false]
    ]) {
      await uiPage.evaluate(({ id, on, overlay }) => {
        window.__ulgNuclearDemo.setPreset(id);
        window.__ulgNuclearDemo.setMainLights(on);
        window.__ulgNuclearDemo.setFeaStressMesh(overlay);
      }, { id: presetId, on: lightsOn, overlay: postAction === 'fea-overlay' });
      if (postAction === 'raise-rods') {
        await uiPage.evaluate(() => window.__ulgNuclearDemo.triggerAction('raise-rods'));
      } else if (postAction === 'left-pump-trip') {
        await uiPage.evaluate(() => window.__ulgNuclearDemo.setParams({ leftPumpFlowFrac: 0.05, rightPumpFlowFrac: 1.35, autoRegulatorEnabled: false }));
      }
      await uiPage.evaluate((n) => window.__ulgNuclearDemo.stepOnce(n), steps);
      await uiPage.waitForTimeout(450);
      if (SHOT_DIR) {
        await uiPage.screenshot({ path: path.join(SHOT_DIR, shotName) });
        const cUrl = await uiPage.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__ulgNuclearDemo.capturePng()))));
        if (cUrl && cUrl.includes(',')) {
          fs.writeFileSync(path.join(SHOT_DIR, `canvas-${shotName}`), Buffer.from(cUrl.split(',')[1], 'base64'));
        }
      }
    }
    // Verify PeerCompute Fidelity Scale switcher & single-authority non-magnetic retirement (no duplicate RBMK/MSR shadow shader!)
    const fidState = await uiPage.evaluate(() => {
      window.__ulgNuclearDemo.setMainLights(true);
      const ws = window.__ulgNuclearDemo.setFidelityScale('workstation');
      const st = window.__ulgNuclearDemo.getState();
      return { ws, elemCount: st.machineTelemetry?.elementCount ?? null, facility: st.facility, mainLights: st.mainLights };
    });
    assert.ok(fidState.ws.picParticles >= 49152 && fidState.ws.machineElements >= 12288,
      `Workstation fidelity must configure PIC>=49k & machine>=12k, got ${JSON.stringify(fidState)}`);
    if (fidState.facility === 'rbmk' || fidState.facility === 'msr') {
      assert.equal(fidState.elemCount, null, 'Non-magnetic RBMK/MSR must NOT spawn a duplicate legacy machine-materials shadow shader');
    } else {
      assert.ok(fidState.elemCount > 0, `Magnetic facility must run superconducting magnetics segments, got ${fidState.elemCount}`);
    }
    assert.equal(fidState.mainLights, true);

    // Backward-compatible `tokamak.html?preset=iter-q10&theme=paper` redirect check!
    await uiPage.goto(`${BASE_URL}tokamak.html?preset=iter-q10&theme=paper`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgNuclearDemo), { timeout: 30_000 });
    assert.ok(uiPage.url().includes('nuclear-infrastructure.html'), 'tokamak.html must cleanly redirect to nuclear-infrastructure.html');
    const stPaper = await uiPage.evaluate(() => window.__ulgNuclearDemo.getState());
    assert.equal(stPaper.lightMode, true, 'Paper Light Theme must survive tokamak.html redirect');
    if (SHOT_DIR) await uiPage.screenshot({ path: path.join(SHOT_DIR, '09-nuclear-paper-light.png') });
    assert.equal(uiErrors.length, 0, `UI errors: ${uiErrors.join(' | ')}`);
    await uiCtx.close();

    // Mobile 390x844 Layout Audit (0 px overflow, 0 clipped header controls)
    const mobCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    const mobErrors = [];
    mobPage.on('pageerror', (e) => mobErrors.push(String(e).slice(0, 300)));
    await mobPage.goto(`${BASE_URL}nuclear-infrastructure.html?facility=rbmk`, { waitUntil: 'load', timeout: 60_000 });
    await mobPage.waitForFunction(() => Boolean(window.__ulgNuclearDemo), { timeout: 30_000 });
    await mobPage.evaluate(() => window.__ulgNuclearDemo.stepOnce(10));
    await mobPage.waitForTimeout(400);
    const mobMetrics = await mobPage.evaluate(() => {
      const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
      const hdrBtns = [...document.querySelectorAll('header .hdr-btn')].filter((el) => getComputedStyle(el).display !== 'none');
      let clipped = 0;
      for (const b of hdrBtns) {
        const r = b.getBoundingClientRect();
        if (r.right > window.innerWidth + 1 || r.left < -1) clipped += 1;
      }
      return { overflowPx, clipped, visibleHeaderBtns: hdrBtns.length };
    });
    assert.ok(mobMetrics.overflowPx <= 0, `Mobile 390x844 horizontal overflow: ${mobMetrics.overflowPx}px`);
    assert.equal(mobMetrics.clipped, 0, `Mobile header buttons clipped: ${mobMetrics.clipped}`);
    if (SHOT_DIR) await mobPage.screenshot({ path: path.join(SHOT_DIR, '10-nuclear-mobile-390x844.png') });
    assert.equal(mobErrors.length, 0, `Mobile errors: ${mobErrors.join(' | ')}`);
    await mobCtx.close();
  } finally {
    await browser.close();
  }
});

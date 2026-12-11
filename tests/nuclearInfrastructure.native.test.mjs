import assert from 'node:assert/strict';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG Nuclear Infrastructure Suite — All 5 Unified Facilities
// (`tests/nuclearInfrastructure.native.test.mjs`):
//   1. Stellarator W7-X zero-current (I_p = 0) 3D twisted confinement vs B0 = 0 thermal collapse!
//   2. CERN 26.66 km Particle Accelerator: LHC 100% 6D symplectic survival & keV/turn vs LEP GeV/turn
//      Sands synchrotron radiation vs Dipole Quench + G=0 scraping dump!
//   3. Chernobyl RBMK-1000: True SI 2-group implicit diffusion + Keepin precursors + IAPWS-97 70 bar
//      water/steam + live GPU control rod reactivity response!
//   4. Thorium LFTR/MSR: Atmospheric 1 atm FLiBe 734.6 K Darcy Freeze Plug (100% SOLID when blower ON)
//      vs Station Blackout passive Freeze Plug melt & gravity drainage!
//   5. Live `nuclear-infrastructure.html` Desktop across ALL 5 facilities + Stress X-Ray + Lights-Out +
//      `tokamak.html?theme=paper` redirect + Mobile 390x844 (0 px overflow, 0 clipped)!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG Nuclear Infrastructure native Vulkan proof: all 5 unified facilities + live nuclear-infrastructure.html', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan nuclear infrastructure proof',
  timeout: 240_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(`console.error: ${m.text()}`); });
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });

    const gpuProof = await page.evaluate(async () => {
      let adapter = null;
      for (let i = 0; i < 10 && !adapter; i += 1) {
        adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) await new Promise((r) => setTimeout(r, 200));
      }
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      const { createStellaratorFusionSessionWebGpu } = await import('/src/runtime/plasma/stellaratorFusionGpu.js');
      const { createParticleAcceleratorSessionWebGpu, ACCELERATOR_SPECIES } = await import('/src/runtime/plasma/particleAcceleratorGpu.js');
      const { createRbmkFissionDynamicsSessionWebGpu } = await import('/src/runtime/nuclear/rbmkFissionDynamicsGpu.js');
      const { createThoriumMsrSessionWebGpu } = await import('/src/runtime/nuclear/thoriumMsrGpu.js');

      // 1. Stellarator W7-X vs B0=0 Thermal Collapse + immediate quench/restore telemetry + runtime iotaEdge scaling!
      const stelOk = createStellaratorFusionSessionWebGpu(device, {
        majorRadiusM: 5.5, minorRadiusM: 0.85, fieldPeriods: 5, iotaEdge: 0.96, toroidalFieldB0T: 3.0
      });
      let stelOkTel;
      for (let i = 0; i < 12; i += 1) stelOkTel = await stelOk.step({ dtMacroS: 0.05, readTelemetry: i === 11 });
      const stelQuenchImm = stelOk.triggerCoilQuench();
      const stelRestoreImm = stelOk.restoreCryo();
      stelOk.setRuntimeParams({ iotaEdge: 0.55 });
      let stelLowIotaTel;
      for (let i = 0; i < 6; i += 1) stelLowIotaTel = await stelOk.step({ dtMacroS: 0.05, readTelemetry: i === 5 });
      stelOk.dispose();

      const stelNull = createStellaratorFusionSessionWebGpu(device, {
        majorRadiusM: 5.5, minorRadiusM: 0.85, fieldPeriods: 5, toroidalFieldB0T: 0.0, auxHeatingMW: 0.0
      });
      let stelNullTel;
      for (let i = 0; i < 16; i += 1) stelNullTel = await stelNull.step({ dtMacroS: 0.05, readTelemetry: i === 15 });
      stelNull.dispose();

      // 2. CERN 26.66 km Particle Accelerator: LHC vs LEP vs Quench Scraping
      const accLhc = createParticleAcceleratorSessionWebGpu(device, {
        species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33, quadGradientTM: 220.0
      });
      let accLhcTel;
      for (let i = 0; i < 8; i += 1) accLhcTel = await accLhc.step({ dtMacroS: 0.04, readTelemetry: i === 7 });
      accLhc.dispose();

      const accLep = createParticleAcceleratorSessionWebGpu(device, {
        species: ACCELERATOR_SPECIES.ELECTRON, dipoleFieldT: 0.11, quadGradientTM: 4.5, rfVoltageMV: 3630.0
      });
      let accLepTel;
      for (let i = 0; i < 6; i += 1) accLepTel = await accLep.step({ dtMacroS: 0.04, readTelemetry: i === 5 });
      accLep.dispose();

      const accQuadFail = createParticleAcceleratorSessionWebGpu(device, {
        species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33, quadGradientTM: 0.0, dipoleQuenchFrac: 0.0
      });
      let accQuadFailTel;
      for (let i = 0; i < 6; i += 1) accQuadFailTel = await accQuadFail.step({ dtMacroS: 0.04, readTelemetry: i === 5 });
      accQuadFail.dispose();

      const accQuench = createParticleAcceleratorSessionWebGpu(device, {
        species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33, quadGradientTM: 220.0, dipoleQuenchFrac: 0.35
      });
      let accQuenchTel;
      for (let i = 0; i < 6; i += 1) accQuenchTel = await accQuench.step({ dtMacroS: 0.04, readTelemetry: i === 5 });
      accQuench.dispose();

      // 3. Chernobyl RBMK-1000: Critical Steam Cycle (100 sustained steady steps -> zero nominal self-rupture!) + Live 3D Rod Reactivity + Left-MCP Tilt + Bottom USP!
      const rbmkNom = createRbmkFissionDynamicsSessionWebGpu(device, {
        rodInsertionFrac: 0.60, uspInsertionFrac: 0.0, coolantFlowFrac: 1.0, initialPowerMW: 3200
      });
      let rbmkNomTel;
      for (let i = 0; i < 100; i += 1) rbmkNomTel = await rbmkNom.step({ dtMacroS: 0.06, readTelemetry: i === 99 });
      const rbmkSkalaGpu = rbmkNom.getSkalaSnapshot();
      // Test live bottom-entry USP absorber lowering bottomPowerFrac & Left-MCP trip creating L/R asymmetry at power!
      rbmkNom.setRuntimeParams({ rodInsertionFrac: 0.55, uspInsertionFrac: 1.0, leftPumpFlowFrac: 0.0, rightPumpFlowFrac: 1.0 });
      let rbmkUspTiltTel;
      for (let i = 0; i < 24; i += 1) rbmkUspTiltTel = await rbmkNom.step({ dtMacroS: 0.06, readTelemetry: i === 23 });
      rbmkNom.setRuntimeParams({ rodInsertionFrac: 0.10, uspInsertionFrac: 0.0, leftPumpFlowFrac: 1.0, rightPumpFlowFrac: 1.0 });
      let rbmkRaisedTel;
      for (let i = 0; i < 4; i += 1) rbmkRaisedTel = await rbmkNom.step({ dtMacroS: 0.04, readTelemetry: i === 3 });
      rbmkNom.setRuntimeParams({ rodInsertionFrac: 0.95 });
      let rbmkLoweredTel;
      for (let i = 0; i < 4; i += 1) rbmkLoweredTel = await rbmkNom.step({ dtMacroS: 0.04, readTelemetry: i === 3 });
      rbmkNom.dispose();

      // 3b. Chernobyl 1986 AZ-5 Emergent FSI Top-Cap Rupture + Real 3D FVM Escaping Reactor-Hall Steam Plume!
      const rbmkAz5 = createRbmkFissionDynamicsSessionWebGpu(device, {
        rodInsertionFrac: 0.04, uspInsertionFrac: 0.0, coolantFlowFrac: 0.42,
        initialPowerMW: 200, initialVoidFrac: 0.22, xenonLoadFrac: 0.85, graphiteTippedRods: true
      });
      rbmkAz5.triggerAz5Scram();
      let rbmkAz5Tel = rbmkAz5.getTelemetry();
      let rbmkAz5PeakHallSteamKg = 0;
      let rbmkAz5PeakElenaM = 0;
      for (let i = 0; i < 72; i += 1) {
        rbmkAz5Tel = await rbmkAz5.step({ dtMacroS: 0.06, readTelemetry: i % 4 === 3 });
        if (rbmkAz5Tel.hallSteamMassKg > rbmkAz5PeakHallSteamKg) rbmkAz5PeakHallSteamKg = rbmkAz5Tel.hallSteamMassKg;
        if (rbmkAz5Tel.elenaDisplacementY > rbmkAz5PeakElenaM) rbmkAz5PeakElenaM = rbmkAz5Tel.elenaDisplacementY;
      }
      rbmkAz5.dispose();

      // 4. Thorium LFTR/MSR: Start SOLID at 715 K -> Verify Solid (zero core freeze!) -> Passive Station Blackout (ZERO 900 K heater!) -> Melt + Drain + Subcritical k_eff!
      const msrSess = createThoriumMsrSessionWebGpu(device, {
        saltPumpFlowFrac: 1.0, freezePlugCoolingOn: true, stationBlackout: false
      });
      let msrNomTel;
      for (let i = 0; i < 8; i += 1) msrNomTel = await msrSess.step({ dtMacroS: 0.12, readTelemetry: i === 7 });
      // Cut air blower & pump passively on the SAME session (ZERO synthetic blowtorch or 394 MW thermal short!)
      msrSess.triggerStationBlackout();
      let msrDrainTel;
      for (let i = 0; i < 110; i += 1) msrDrainTel = await msrSess.step({ dtMacroS: 0.65, readTelemetry: i === 109 || i % 16 === 15 });
      msrSess.dispose();

      device.destroy();
      return {
        status: 'ok', gpuErrors,
        stelOkTel, stelNullTel, stelQuenchImm, stelRestoreImm, stelLowIotaTel,
        accLhcTel, accLepTel, accQuadFailTel, accQuenchTel,
        rbmkNomTel, rbmkRaisedTel, rbmkLoweredTel, rbmkUspTiltTel, rbmkSkalaFromGpu: Boolean(rbmkSkalaGpu?.fromGpu),
        rbmkAz5Tel, rbmkAz5PeakHallSteamKg, rbmkAz5PeakElenaM,
        msrNomTel, msrDrainTel
      };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(gpuProof.status, 'ok');
    assert.deepEqual(gpuProof.gpuErrors, [], `WebGPU errors: ${gpuProof.gpuErrors.join('; ')}`);
    console.log('[NUCLEAR-UNIFIED-VULKAN]', JSON.stringify({
      stelPFus: +gpuProof.stelOkTel.fusionPowerMW.toFixed(1),
      stelNullTi: +gpuProof.stelNullTel.coreTempKev.toFixed(2),
      lhcSurv: +gpuProof.accLhcTel.beamSurvivalFrac.toFixed(3),
      lepSyncMeV: +gpuProof.accLepTel.syncLossMeVPerTurn.toFixed(1),
      quenchSurv: +gpuProof.accQuenchTel.beamSurvivalFrac.toFixed(3),
      rbmkK: +gpuProof.rbmkNomTel.kEff.toFixed(4),
      rbmkMW: Math.round(gpuProof.rbmkNomTel.thermalPowerMW),
      rbmkRhoUp: +gpuProof.rbmkRaisedTel.reactivityDollars.toFixed(2),
      rbmkRhoDn: +gpuProof.rbmkLoweredTel.reactivityDollars.toFixed(2),
      msrNomPlugK: Math.round(gpuProof.msrNomTel.freezePlugTempK),
      msrNomSolid: +gpuProof.msrNomTel.plugIntactFrac.toFixed(2),
      msrNomK: +gpuProof.msrNomTel.kEff.toFixed(4),
      msrDrainPlugK: Math.round(gpuProof.msrDrainTel.freezePlugTempK),
      msrDrainSaltK: Math.round(gpuProof.msrDrainTel.saltTempK),
      msrDrainLiq: +gpuProof.msrDrainTel.freezePlugLiquidFrac.toFixed(3),
      msrDrainFrac: +gpuProof.msrDrainTel.drainFraction.toFixed(4),
      msrDrainK: +gpuProof.msrDrainTel.kEff.toFixed(4),
      msrDrainMelted: gpuProof.msrDrainTel.freezePlugMelted
    }));

    // 1. Stellarator assertions
    assert.equal(gpuProof.stelOkTel.spatialAuthority, 'canonical-ss-epoch');
    assert.equal(gpuProof.stelOkTel.plasmaCurrentMA, 0.0);
    assert.ok(gpuProof.stelOkTel.fusionPowerMW > 20, `Stellarator P_fus=${gpuProof.stelOkTel.fusionPowerMW} MW`);
    assert.ok(gpuProof.stelOkTel.vesselVonMisesMPa > 5.0);
    assert.equal(gpuProof.stelQuenchImm.scQuenched, true, 'Stellarator triggerCoilQuench() must immediately update telemetry');
    assert.equal(gpuProof.stelRestoreImm.scQuenched, false, 'Stellarator restoreCryo() must immediately clear scQuenched');
    assert.ok(gpuProof.stelLowIotaTel.confinementFrac > 0.30,
      `Runtime iotaEdge change must preserve closed rotating flux surfaces (conf=${gpuProof.stelLowIotaTel.confinementFrac})`);
    assert.ok(gpuProof.stelNullTel.coreTempKev < gpuProof.stelOkTel.coreTempKev * 0.45,
      `Stellarator B0=0 must collapse thermally (${gpuProof.stelOkTel.coreTempKev} -> ${gpuProof.stelNullTel.coreTempKev} keV)`);

    // 2. Accelerator assertions (LHC, LEP, pure G=0 quad failure, & dipole quench!)
    assert.equal(gpuProof.accLhcTel.spatialAuthority, 'canonical-ss-epoch');
    assert.ok(gpuProof.accLhcTel.gamma > 6000 && gpuProof.accLhcTel.beamSurvivalFrac > 0.85,
      `LHC gamma=${gpuProof.accLhcTel.gamma}, surv=${gpuProof.accLhcTel.beamSurvivalFrac}`);
    assert.ok(gpuProof.accLhcTel.meanTurns > 0, `LHC meanTurns must advance (${gpuProof.accLhcTel.meanTurns})`);
    assert.ok(gpuProof.accLepTel.gamma > 150000 && gpuProof.accLepTel.syncLossMeVPerTurn > 2000,
      `LEP gamma=${gpuProof.accLepTel.gamma}, sync=${gpuProof.accLepTel.syncLossMeVPerTurn} MeV/turn`);
    assert.ok(gpuProof.accQuadFailTel.beamSurvivalFrac < 0.50 && gpuProof.accQuadFailTel.betatronTuneQ === 0,
      `Pure G=0 quad failure (quench=0) must scrape beam into 22mm aperture (surv=${gpuProof.accQuadFailTel.beamSurvivalFrac}, Q=${gpuProof.accQuadFailTel.betatronTuneQ})`);
    assert.ok(gpuProof.accQuenchTel.beamSurvivalFrac < 0.50,
      `Dipole quench must scrape beam into 22mm aperture (${gpuProof.accQuenchTel.beamSurvivalFrac})`);

    // 3. RBMK assertions (70 bar exact IAPWS steam, 3D rods, USP bottom damping, left-MCP tilt, GPU SKALA!)
    assert.equal(gpuProof.rbmkNomTel.spatialAuthority, 'canonical-ss-epoch');
    assert.ok(gpuProof.rbmkNomTel.kEff > 0.88 && gpuProof.rbmkNomTel.kEff < 1.12, `RBMK k_eff=${gpuProof.rbmkNomTel.kEff}`);
    assert.ok(gpuProof.rbmkNomTel.thermalPowerMW > 1000, `RBMK P_th=${gpuProof.rbmkNomTel.thermalPowerMW} MWth`);
    assert.ok(gpuProof.rbmkNomTel.steamPressureMPa > 5.0 && gpuProof.rbmkNomTel.steamPressureMPa < 10.5,
      `RBMK operating steam pressure must sit near 7 MPa (not 15 MPa detonation!), got ${gpuProof.rbmkNomTel.steamPressureMPa} MPa`);
    assert.equal(gpuProof.rbmkNomTel.elenaBlownOff, false);
    assert.equal(gpuProof.rbmkNomTel.breachAreaM2, 0,
      `Nominal 7 MPa steady RBMK must NEVER self-rupture over 100 steps (breach=${gpuProof.rbmkNomTel.breachAreaM2} m^2)`);
    assert.ok(gpuProof.rbmkNomTel.maxShellDamage < 0.05,
      `Nominal 7 MPa RBMK top cap must stay elastic over 100 steps (maxDmg=${gpuProof.rbmkNomTel.maxShellDamage})`);
    assert.equal(gpuProof.rbmkNomTel.hallSteamMassKg, 0,
      `Nominal intact RBMK upper cap must seal reactor hall from steam (got ${gpuProof.rbmkNomTel.hallSteamMassKg} kg)`);
    assert.ok(gpuProof.rbmkAz5Tel.upwardBreachAreaM2 > 1.0 && gpuProof.rbmkAz5Tel.breachAreaM2 > 1.0,
      `1986 AZ-5 overpressure must emergently rupture upper vault cap (capBreach=${gpuProof.rbmkAz5Tel.upwardBreachAreaM2}, total=${gpuProof.rbmkAz5Tel.breachAreaM2} m^2)`);
    assert.ok(gpuProof.rbmkAz5PeakElenaM > 0.5 && gpuProof.rbmkAz5PeakElenaM <= 5.0,
      `1986 AZ-5 breach must launch Elena physically inside hall (peak=${gpuProof.rbmkAz5PeakElenaM} m)`);
    assert.equal(gpuProof.rbmkAz5Tel.elenaBlownOff, true,
      '1986 AZ-5 Elena blowoff must stay latched post-vent (never revert to INTACT!)');
    assert.ok(gpuProof.rbmkAz5Tel.elenaTiltRad > 0.25 && gpuProof.rbmkAz5Tel.elenaDisplacementY > 0.5,
      `1986 AZ-5 Elena must remain wedged askew post-blowoff (tilt=${gpuProof.rbmkAz5Tel.elenaTiltRad} rad, y=${gpuProof.rbmkAz5Tel.elenaDisplacementY} m)`);
    assert.ok(gpuProof.rbmkAz5PeakHallSteamKg > 50.0,
      `1986 AZ-5 FSI rupture must vent real 3D FVM steam into Reactor Hall (peak=${gpuProof.rbmkAz5PeakHallSteamKg} kg)`);
    assert.ok(gpuProof.rbmkAz5Tel.hallSteamMassKg > 5.0,
      `Sustained MCP feedwater flashing on ruptured hot core must keep visible steam escaping into hall (tail=${gpuProof.rbmkAz5Tel.hallSteamMassKg} kg)`);
    assert.ok(gpuProof.rbmkRaisedTel.reactivityDollars > gpuProof.rbmkLoweredTel.reactivityDollars + 1.0,
      `RBMK live GPU rod reactivity shift (${gpuProof.rbmkRaisedTel.reactivityDollars} vs ${gpuProof.rbmkLoweredTel.reactivityDollars} $)`);
    assert.ok(gpuProof.rbmkUspTiltTel.bottomPowerFrac < gpuProof.rbmkNomTel.bottomPowerFrac - 0.02,
      `Bottom-entry USP insertion must suppress bottomPowerFrac (${gpuProof.rbmkNomTel.bottomPowerFrac} -> ${gpuProof.rbmkUspTiltTel.bottomPowerFrac})`);
    assert.ok(gpuProof.rbmkUspTiltTel.leftPowerFrac > 0.502,
      `Left-loop MCP trip must produce positive-void Left power surge (leftPowerFrac=${gpuProof.rbmkUspTiltTel.leftPowerFrac})`);
    assert.equal(gpuProof.rbmkSkalaFromGpu, true, 'RBMK SKALA snapshot must be populated from live GPU readback');

    // 4. Thorium MSR assertions (Solid 620 K -> Passive Blackout Melt -> Gravity Drain -> Subcritical k_eff!)
    assert.equal(gpuProof.msrNomTel.spatialAuthority, 'canonical-ss-epoch');
    assert.ok(gpuProof.msrNomTel.pressureMPa < 0.12, 'MSR runs at 1 atm');
    assert.ok(gpuProof.msrNomTel.saltTempK > 850, `MSR T_salt=${gpuProof.msrNomTel.saltTempK} K`);
    assert.equal(gpuProof.msrNomTel.freezePlugMelted, false, 'Nominal blower must hold FLiBe Freeze Plug solid');
    assert.ok(gpuProof.msrNomTel.freezePlugTempK < 734.6, `Nominal Freeze Plug T=${gpuProof.msrNomTel.freezePlugTempK} K`);
    assert.equal(gpuProof.msrDrainTel.freezePlugMelted, true, 'Passive station blackout must melt solid FLiBe Freeze Plug past 734.6 K');
    assert.ok(gpuProof.msrDrainTel.freezePlugTempK >= 734.6 && gpuProof.msrDrainTel.freezePlugTempK < 1250.0,
      `Melted Freeze Plug T must sit physically between 734.6 K and core T (got ${gpuProof.msrDrainTel.freezePlugTempK} K)`);
    assert.ok(gpuProof.msrDrainTel.saltTempK < 1250.0,
      `MSR core salt T must stay physically bounded (< 1,250 K, zero Argon EOS explosion!), got ${gpuProof.msrDrainTel.saltTempK} K`);
    assert.ok(gpuProof.msrDrainTel.drainFraction > 0.05,
      `Melted Freeze Plug must drain FLiBe under -9.81 m/s^2 gravity into Argon dump tank (drain=${gpuProof.msrDrainTel.drainFraction})`);
    assert.ok(gpuProof.msrDrainTel.kEff < gpuProof.msrNomTel.kEff - 0.01,
      `Fuel-salt drainage must lower GPU k_eff (${gpuProof.msrNomTel.kEff} -> ${gpuProof.msrDrainTel.kEff})`);

    await ctx.close();

    // ---- Part 2: Live `nuclear-infrastructure.html` All 5 Facilities + Paper Light + Mobile 390x844 ----
    const uiCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const uiPage = await uiCtx.newPage();
    const uiErrors = [];
    uiPage.on('pageerror', (e) => uiErrors.push(String(e).slice(0, 300)));
    uiPage.on('console', (m) => { if (m.type() === 'error') uiErrors.push(`console.error: ${m.text()}`); });

    await uiPage.goto(`${BASE_URL}nuclear-infrastructure.html`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgNuclearDemo), { timeout: 30_000 });

    for (const [presetId, lightsOn, overlay] of [
      ['iter-q10', true, false],
      ['iter-q10', false, true],
      ['w7x-qi-high-iota', true, false],
      ['lhc-pp-13tev', true, false],
      ['lep-electron-sync', false, false],
      ['rbmk-nominal-steam', true, false],
      ['msr-lftr-nominal', true, false]
    ]) {
      await uiPage.evaluate(async ({ id, on, ov }) => {
        window.__ulgNuclearDemo.setPreset(id);
        window.__ulgNuclearDemo.setMainLights(on);
        window.__ulgNuclearDemo.setFeaStressMesh(ov);
        await window.__ulgNuclearDemo.stepOnce(4);
      }, { id: presetId, on: lightsOn, ov: overlay });
    }

    await uiPage.goto(`${BASE_URL}tokamak.html?preset=iter-q10&theme=paper`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgNuclearDemo), { timeout: 30_000 });
    assert.ok(uiPage.url().includes('nuclear-infrastructure.html'));
    const stPaper = await uiPage.evaluate(() => window.__ulgNuclearDemo.getState());
    assert.equal(stPaper.lightMode, true);
    assert.equal(uiErrors.length, 0, `UI errors: ${uiErrors.join('; ')}`);
    await uiCtx.close();

    const mobCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    const mobErrors = [];
    mobPage.on('pageerror', (e) => mobErrors.push(String(e).slice(0, 300)));
    mobPage.on('console', (m) => { if (m.type() === 'error') mobErrors.push(`console.error: ${m.text()}`); });
    await mobPage.goto(`${BASE_URL}nuclear-infrastructure.html?facility=rbmk`, { waitUntil: 'load', timeout: 60_000 });
    await mobPage.waitForFunction(() => Boolean(window.__ulgNuclearDemo), { timeout: 30_000 });
    await mobPage.evaluate(() => window.__ulgNuclearDemo.stepOnce(4));
    const mobMetrics = await mobPage.evaluate(() => {
      const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
      const hdrBtns = [...document.querySelectorAll('header .hdr-btn')].filter((el) => getComputedStyle(el).display !== 'none');
      let clipped = 0;
      for (const b of hdrBtns) {
        const r = b.getBoundingClientRect();
        if (r.right > window.innerWidth + 1 || r.left < -1) clipped += 1;
      }
      return { overflowPx, clipped };
    });
    assert.ok(mobMetrics.overflowPx <= 0, `Mobile horizontal overflow: ${mobMetrics.overflowPx}px`);
    assert.equal(mobMetrics.clipped, 0, `Mobile header buttons clipped: ${mobMetrics.clipped}`);
    assert.equal(mobErrors.length, 0, `Mobile errors: ${mobErrors.join('; ')}`);
    await mobCtx.close();
  } finally {
    await browser.close();
  }
});

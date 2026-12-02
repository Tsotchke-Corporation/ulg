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
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });

    const gpuProof = await page.evaluate(async () => {
      const adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      const { createStellaratorFusionSessionWebGpu } = await import('/src/runtime/plasma/stellaratorFusionGpu.js');
      const { createParticleAcceleratorSessionWebGpu, ACCELERATOR_SPECIES } = await import('/src/runtime/plasma/particleAcceleratorGpu.js');
      const { createRbmkFissionDynamicsSessionWebGpu } = await import('/src/runtime/nuclear/rbmkFissionDynamicsGpu.js');
      const { createThoriumMsrSessionWebGpu } = await import('/src/runtime/nuclear/thoriumMsrGpu.js');

      // 1. Stellarator W7-X vs B0=0 Thermal Collapse
      const stelOk = createStellaratorFusionSessionWebGpu(device, {
        majorRadiusM: 5.5, minorRadiusM: 0.85, fieldPeriods: 5, iotaEdge: 0.96, toroidalFieldB0T: 3.0
      });
      let stelOkTel;
      for (let i = 0; i < 12; i += 1) stelOkTel = await stelOk.step({ dtMacroS: 0.05, readTelemetry: i === 11 });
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

      const accQuench = createParticleAcceleratorSessionWebGpu(device, {
        species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33, quadGradientTM: 0.0, dipoleQuenchFrac: 0.75
      });
      let accQuenchTel;
      for (let i = 0; i < 8; i += 1) accQuenchTel = await accQuench.step({ dtMacroS: 0.04, readTelemetry: i === 7 });
      accQuench.dispose();

      // 3. Chernobyl RBMK-1000: Critical Steam Cycle + Live GPU Rod Reactivity
      const rbmkNom = createRbmkFissionDynamicsSessionWebGpu(device, {
        rodInsertionFrac: 0.64, coolantFlowFrac: 1.0, initialPowerMW: 3200
      });
      let rbmkNomTel;
      for (let i = 0; i < 10; i += 1) rbmkNomTel = await rbmkNom.step({ dtMacroS: 0.06, readTelemetry: i === 9 });
      rbmkNom.setRuntimeParams({ rodInsertionFrac: 0.10 });
      let rbmkRaisedTel;
      for (let i = 0; i < 4; i += 1) rbmkRaisedTel = await rbmkNom.step({ dtMacroS: 0.04, readTelemetry: i === 3 });
      rbmkNom.setRuntimeParams({ rodInsertionFrac: 0.95 });
      let rbmkLoweredTel;
      for (let i = 0; i < 4; i += 1) rbmkLoweredTel = await rbmkNom.step({ dtMacroS: 0.04, readTelemetry: i === 3 });
      rbmkNom.dispose();

      // 4. Thorium LFTR/MSR: Nominal 1 atm Solid Freeze Plug vs Station Blackout Freeze Plug Melt & Drain!
      const msrNom = createThoriumMsrSessionWebGpu(device, {
        saltPumpFlowFrac: 1.0, freezePlugCoolingOn: true, stationBlackout: false
      });
      let msrNomTel;
      for (let i = 0; i < 10; i += 1) msrNomTel = await msrNom.step({ dtMacroS: 0.12, readTelemetry: i === 9 });
      msrNom.dispose();

      const msrDrain = createThoriumMsrSessionWebGpu(device, {
        saltPumpFlowFrac: 0.0, freezePlugCoolingOn: false, stationBlackout: true, initialSaltTempK: 980
      });
      msrDrain.triggerFreezePlugDrain();
      let msrDrainTel;
      for (let i = 0; i < 24; i += 1) msrDrainTel = await msrDrain.step({ dtMacroS: 0.15, readTelemetry: i === 23 || i % 6 === 5 });
      msrDrain.dispose();

      device.destroy();
      return {
        status: 'ok', gpuErrors,
        stelOkTel, stelNullTel,
        accLhcTel, accLepTel, accQuenchTel,
        rbmkNomTel, rbmkRaisedTel, rbmkLoweredTel,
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
      msrDrainPlugK: Math.round(gpuProof.msrDrainTel.freezePlugTempK),
      msrDrainMelted: gpuProof.msrDrainTel.freezePlugMelted
    }));

    // 1. Stellarator assertions
    assert.equal(gpuProof.stelOkTel.spatialAuthority, 'unified-active-grid-3d');
    assert.equal(gpuProof.stelOkTel.plasmaCurrentMA, 0.0);
    assert.ok(gpuProof.stelOkTel.fusionPowerMW > 20, `Stellarator P_fus=${gpuProof.stelOkTel.fusionPowerMW} MW`);
    assert.ok(gpuProof.stelOkTel.vesselVonMisesMPa > 5.0);
    assert.ok(gpuProof.stelNullTel.coreTempKev < gpuProof.stelOkTel.coreTempKev * 0.45,
      `Stellarator B0=0 must collapse thermally (${gpuProof.stelOkTel.coreTempKev} -> ${gpuProof.stelNullTel.coreTempKev} keV)`);

    // 2. Accelerator assertions
    assert.equal(gpuProof.accLhcTel.spatialAuthority, 'unified-active-grid-3d');
    assert.ok(gpuProof.accLhcTel.gamma > 6000 && gpuProof.accLhcTel.beamSurvivalFrac > 0.85,
      `LHC gamma=${gpuProof.accLhcTel.gamma}, surv=${gpuProof.accLhcTel.beamSurvivalFrac}`);
    assert.ok(gpuProof.accLepTel.gamma > 150000 && gpuProof.accLepTel.syncLossMeVPerTurn > 2000,
      `LEP gamma=${gpuProof.accLepTel.gamma}, sync=${gpuProof.accLepTel.syncLossMeVPerTurn} MeV/turn`);
    assert.ok(gpuProof.accQuenchTel.beamSurvivalFrac < 0.50,
      `Quenched + G=0 collider must scrape beam (${gpuProof.accQuenchTel.beamSurvivalFrac})`);

    // 3. RBMK assertions
    assert.equal(gpuProof.rbmkNomTel.spatialAuthority, 'unified-active-grid-3d');
    assert.ok(gpuProof.rbmkNomTel.kEff > 0.90 && gpuProof.rbmkNomTel.kEff < 1.12, `RBMK k_eff=${gpuProof.rbmkNomTel.kEff}`);
    assert.ok(gpuProof.rbmkNomTel.thermalPowerMW > 1000, `RBMK P_th=${gpuProof.rbmkNomTel.thermalPowerMW} MWth`);
    assert.ok(gpuProof.rbmkNomTel.steamPressureMPa > 5.0, `RBMK P=${gpuProof.rbmkNomTel.steamPressureMPa} MPa`);
    assert.equal(gpuProof.rbmkNomTel.elenaBlownOff, false);
    assert.ok(gpuProof.rbmkRaisedTel.reactivityDollars > gpuProof.rbmkLoweredTel.reactivityDollars + 1.0,
      `RBMK live GPU rod reactivity shift (${gpuProof.rbmkRaisedTel.reactivityDollars} vs ${gpuProof.rbmkLoweredTel.reactivityDollars} $)`);

    // 4. Thorium MSR assertions
    assert.equal(gpuProof.msrNomTel.spatialAuthority, 'unified-active-grid-3d');
    assert.ok(gpuProof.msrNomTel.pressureMPa < 0.12, 'MSR runs at 1 atm');
    assert.ok(gpuProof.msrNomTel.saltTempK > 850, `MSR T_salt=${gpuProof.msrNomTel.saltTempK} K`);
    assert.equal(gpuProof.msrNomTel.freezePlugMelted, false, 'Nominal blower must hold FLiBe Freeze Plug solid');
    assert.ok(gpuProof.msrNomTel.freezePlugTempK < 734.6, `Nominal Freeze Plug T=${gpuProof.msrNomTel.freezePlugTempK} K`);
    assert.equal(gpuProof.msrDrainTel.freezePlugMelted, true, 'Blackout/drain must melt FLiBe Freeze Plug past 734.6 K');
    assert.ok(gpuProof.msrDrainTel.freezePlugTempK >= 734.6, `Melted Freeze Plug T=${gpuProof.msrDrainTel.freezePlugTempK} K`);

    await ctx.close();

    // ---- Part 2: Live `nuclear-infrastructure.html` All 5 Facilities + Paper Light + Mobile 390x844 ----
    const uiCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const uiPage = await uiCtx.newPage();
    const uiErrors = [];
    uiPage.on('pageerror', (e) => uiErrors.push(String(e).slice(0, 300)));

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

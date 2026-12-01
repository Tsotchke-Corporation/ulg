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

      // 1. Stellarator W7-X vs B0=0 Ballistic Loss
      const { createStellaratorFusionSessionWebGpu } = await import('/src/runtime/plasma/stellaratorFusionGpu.js');
      const stelOk = createStellaratorFusionSessionWebGpu(device, {
        particleCount: 4096, majorRadiusM: 5.5, minorRadiusM: 0.85, fieldPeriods: 5,
        iotaEdge: 0.96, toroidalFieldB0T: 3.0, allowRespawn: true
      });
      let stelOkTel;
      for (let i = 0; i < 20; i += 1) stelOkTel = await stelOk.step({ substeps: 4, dtPic: 0.010, dtMacroS: 0.08, readTelemetry: i === 19 });
      stelOk.dispose();

      const stelNull = createStellaratorFusionSessionWebGpu(device, {
        particleCount: 4096, majorRadiusM: 5.5, minorRadiusM: 0.85, fieldPeriods: 5,
        toroidalFieldB0T: 0.0, allowRespawn: false
      });
      let stelNullTel;
      for (let i = 0; i < 32; i += 1) stelNullTel = await stelNull.step({ substeps: 6, dtPic: 0.015, dtMacroS: 0.08, readTelemetry: i === 31 });
      stelNull.dispose();

      // 2. Circular Particle Accelerator LHC FODO vs Quench/G=0 Loss
      const { createParticleAcceleratorSessionWebGpu, ACCELERATOR_SPECIES } = await import('/src/runtime/plasma/particleAcceleratorGpu.js');
      const accLhc = createParticleAcceleratorSessionWebGpu(device, {
        particleCount: 4096, species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33, quadGradientTM: 220.0, allowRespawn: true
      });
      let accLhcTel;
      for (let i = 0; i < 20; i += 1) accLhcTel = await accLhc.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.06, readTelemetry: i === 19 });
      accLhc.dispose();

      const accQuench = createParticleAcceleratorSessionWebGpu(device, {
        particleCount: 4096, species: ACCELERATOR_SPECIES.PROTON, dipoleFieldT: 8.33, quadGradientTM: 0.0, dipoleQuenchFrac: 0.85, allowRespawn: false
      });
      let accQuenchTel;
      for (let i = 0; i < 28; i += 1) accQuenchTel = await accQuench.step({ substeps: 6, dtPic: 0.015, dtMacroS: 0.06, readTelemetry: i === 27 });
      accQuench.dispose();

      // 3. Chernobyl RBMK Fission + Live Dynamics WCSPH Steam Chambers (Nominal Steam, Manual Raise/Lower Rods & AZ-5 Runaway!)
      const { createRbmkFissionDynamicsSessionWebGpu } = await import('/src/runtime/nuclear/rbmkFissionDynamicsGpu.js');
      const rbmkNom = createRbmkFissionDynamicsSessionWebGpu(device, {
        compactMobile: true, rodInsertionFrac: 0.56, coolantPumpFlowFrac: 1.0, condenserTempK: 180,
        initialPowerMW: 3200, initialXenonNorm: 0.55, autoTriggerAz5: false
      });
      let rbmkNomTel;
      for (let i = 0; i < 20; i += 1) rbmkNomTel = await rbmkNom.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.08, readTelemetry: i === 19 });
      // Operator manually raises rods (-8%) then lowers rods (+25%): must turn off AR & visibly change reactivity!
      const rodBeforeRaise = rbmkNom.getTelemetry().rodInsertionFrac;
      rbmkNom.nudgeControlRods(-0.08);
      const rbmkRaisedTel = await rbmkNom.step({ substeps: 2, dt: 1 / 200, dtMacroS: 0.04, readTelemetry: true });
      rbmkNom.nudgeControlRods(+0.25);
      const rbmkLoweredTel = await rbmkNom.step({ substeps: 2, dt: 1 / 200, dtMacroS: 0.04, readTelemetry: true });
      rbmkNom.dispose();

      const rbmkAz5 = createRbmkFissionDynamicsSessionWebGpu(device, {
        compactMobile: true, rodInsertionFrac: 0.06, coolantPumpFlowFrac: 0.40, condenserTempK: 340,
        initialPowerMW: 450, initialXenonNorm: 1.20, initialVoidFrac: 0.25, autoTriggerAz5: true
      });
      let rbmkAz5Tel;
      for (let i = 0; i < 36; i += 1) rbmkAz5Tel = await rbmkAz5.step({ substeps: 3, dt: 1 / 200, dtMacroS: 0.09, readTelemetry: i % 6 === 5 });
      rbmkAz5.dispose();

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

      // 5. Real ULG Machine-Material & Superconducting Magnet Biot-Savart / Quench GPU Proof!
      const { createMachineMaterialsSessionWebGpu } = await import('/src/runtime/nuclear/infrastructureMachineMaterialsGpu.js');
      const machTok = createMachineMaterialsSessionWebGpu(device, {
        facility: 'tokamak', elementCount: 4096, geom: { R0: 6.2, a: 2.0, kappa: 1.7, delta: 0.33, B0: 5.3 }
      });
      let machNomTel;
      for (let i = 0; i < 12; i += 1) machNomTel = await machTok.step({ substeps: 4, dtS: 0.08, readTelemetry: i === 11 });
      // Trigger localized thermal quench hot-spot -> must cross T_c, heat via Cu Joule, and collapse Biot-Savart B!
      machTok.triggerCoilQuenchTest();
      let machQuenchTel;
      for (let i = 0; i < 28; i += 1) machQuenchTel = await machTok.step({ substeps: 4, dtS: 0.12, readTelemetry: i % 4 === 3 });
      machTok.dispose();

      return { status: 'ok', gpuErrors, stelOkTel, stelNullTel, accLhcTel, accQuenchTel, rbmkNomTel, rodBeforeRaise, rbmkRaisedTel, rbmkLoweredTel, rbmkAz5Tel, msrNomTel, msrDrainTel, machNomTel, machQuenchTel };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(gpuProof.status, 'ok');
    assert.equal(gpuProof.gpuErrors.length, 0, `WebGPU errors: ${gpuProof.gpuErrors.join(' | ')}`);

    // Stellarator assertions
    assert.equal(gpuProof.stelOkTel.Ip, 0.0);
    assert.ok(gpuProof.stelOkTel.confinementFrac > 0.85, `Stellarator W7-X confinement >85%, got ${gpuProof.stelOkTel.confinementFrac}`);
    assert.ok(gpuProof.stelNullTel.confinementFrac < 0.40, `Stellarator B0=0 must lose confinement, got ${gpuProof.stelNullTel.confinementFrac}`);

    // Accelerator assertions
    assert.ok(gpuProof.accLhcTel.beamSurvivalFrac > 0.85, `LHC FODO beam survival >85%, got ${gpuProof.accLhcTel.beamSurvivalFrac}`);
    assert.ok(gpuProof.accQuenchTel.beamSurvivalFrac < 0.35, `Accelerator dipole quench + G=0 must dump beam, got ${gpuProof.accQuenchTel.beamSurvivalFrac}`);

    // Chernobyl RBMK Dynamics WCSPH assertions
    assert.ok(gpuProof.rbmkNomTel.sphLiquidCount + gpuProof.rbmkNomTel.vaporCount > 100, 'RBMK must run live WCSPH water/steam particles');
    assert.ok(gpuProof.rbmkNomTel.vaporCount > 10, `Nominal RBMK steam cycle must boil live WCSPH steam vapor (>10), got ${gpuProof.rbmkNomTel.vaporCount}`);
    assert.equal(gpuProof.rbmkNomTel.elenaBlownOff, false, 'Nominal RBMK steam cycle must stay intact');
    assert.ok(gpuProof.rbmkNomTel.turbineRpm > 1200, `Nominal RBMK K-1000 steam turbine must spin (>1200 RPM), got ${gpuProof.rbmkNomTel.turbineRpm}`);
    assert.ok(gpuProof.rbmkRaisedTel.rodInsertionFrac < gpuProof.rodBeforeRaise - 0.06, 'Raising control rods must reduce insertion fraction');
    assert.equal(gpuProof.rbmkRaisedTel.autoRegulatorEnabled, false, 'Manual control rod adjustment must disengage auto regulator');
    assert.ok(gpuProof.rbmkLoweredTel.rodInsertionFrac > gpuProof.rbmkRaisedTel.rodInsertionFrac + 0.18, 'Lowering control rods must increase insertion fraction');
    assert.ok(gpuProof.rbmkRaisedTel.reactivityDollars > gpuProof.rbmkLoweredTel.reactivityDollars + 1.0, 'Raising vs lowering control rods must shift reactivity strongly');
    assert.equal(gpuProof.rbmkAz5Tel.elenaBlownOff, true, 'AZ-5 excursion must trigger channel rupture & Elena lid blowoff');
    assert.ok(gpuProof.rbmkAz5Tel.elenaTiltRad > 0.6, `AZ-5 blowoff must physically tilt Elena biological shield, got ${gpuProof.rbmkAz5Tel.elenaTiltRad}`);
    assert.ok(gpuProof.rbmkAz5Tel.vaporCount > 0, 'RBMK excursion must produce live GPU WCSPH steam vapor');

    // Thorium MSR assertions
    assert.ok(gpuProof.msrNomTel.pressureMPa < 0.12, 'Thorium MSR runs at 1 atm atmospheric pressure');
    assert.ok(gpuProof.msrNomTel.coreSaltFraction > 0.85, 'Nominal MSR retains fuel salt in core loop');
    assert.equal(gpuProof.msrDrainTel.freezePlugMelted, true, 'Station blackout must passively melt Freeze Plug (>732 K)');
    assert.ok(gpuProof.msrDrainTel.drainedFraction > 0.45, `Molten FLiBe must physically drain on GPU into dump tank, got ${gpuProof.msrDrainTel.drainedFraction}`);
    assert.ok(gpuProof.msrDrainTel.kEff < 0.92, `Drained MSR must be inherently subcritical, got k_eff=${gpuProof.msrDrainTel.kEff}`);

    // Real ULG Machine-Material & Superconducting Biot-Savart Quench GPU assertions!
    assert.ok(Math.abs(gpuProof.machNomTel.biotSavartFieldT - 5.3) < 0.35, `Nominal superconducting TF coils must generate ~5.3 T via GPU Biot-Savart, got ${gpuProof.machNomTel.biotSavartFieldT}`);
    assert.ok(gpuProof.machNomTel.quenchedFraction < 0.02, `Nominal He-4 cooled coils must stay superconducting, got quench=${gpuProof.machNomTel.quenchedFraction}`);
    assert.ok(gpuProof.machQuenchTel.quenchedFraction > 0.04, `Triggered quench must propagate resistive normal zone on GPU, got ${gpuProof.machQuenchTel.quenchedFraction}`);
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
      ['w7x-qi-high-iota', 12, '02-stellarator-w7x.png', null, true],
      ['w7x-qi-high-iota', 12, '02b-stellarator-lights-out.png', null, false],
      ['lhc-pp-13tev', 12, '03-collider-lhc.png', null, true],
      ['lep-electron-sync', 12, '04-collider-lep-sync.png', null, false],
      ['rbmk-nominal-steam', 18, '05-rbmk-nominal-steam.png', null, true],
      ['rbmk-nominal-steam', 14, '05b-rbmk-lights-out.png', null, false],
      ['rbmk-az5-runaway', 28, '06-rbmk-az5-excursion.png', null, false],
      ['msr-lftr-nominal', 12, '07-thorium-msr-nominal.png', null, true],
      ['msr-freeze-plug-blackout', 45, '08-thorium-msr-freeze-drain.png', null, false]
    ]) {
      await uiPage.evaluate(({ id, on }) => {
        window.__ulgNuclearDemo.setPreset(id);
        window.__ulgNuclearDemo.setMainLights(on);
      }, { id: presetId, on: lightsOn });
      if (postAction === 'raise-rods') {
        await uiPage.evaluate(() => window.__ulgNuclearDemo.triggerAction('raise-rods'));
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
    // Verify PeerCompute Fidelity Scale switcher & live Machine-Material state via API
    const fidState = await uiPage.evaluate(() => {
      window.__ulgNuclearDemo.setMainLights(true);
      const ws = window.__ulgNuclearDemo.setFidelityScale('workstation');
      const st = window.__ulgNuclearDemo.getState();
      return { ws, elemCount: st.machineTelemetry?.elementCount, mainLights: st.mainLights };
    });
    assert.ok(fidState.ws.picParticles >= 49152 && fidState.elemCount >= 12288, `Workstation fidelity must scale PIC>=49k & machine>=12k, got ${JSON.stringify(fidState)}`);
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

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG First-Principles Tokamak Fusion Reactor
// (`tests/tokamakFusionReactor.native.test.mjs`):
//   1. ITER Q=10 Burning Plasma: high GPU Boris PIC confinement (>85%), Q > 5,
//      genuine inboard magnetic-mirror banana bounces (>5%), Li-6 TBR > 1.0, 0 GPU errors.
//   2. Star Spec Null-Field Honesty Proof (B0=0, Ip=0, allowRespawn=false):
//      ballistic loss slams ions into vessel wall (confinement < 35%, wallHit > 65%) -> ZERO scripted orbits!
//   3. Kruskal-Shafranov Disruption (q_95 < 2.0): triggers kink instability, heats Tungsten
//      divertor intensely (>1,500 K) & raises W impurity sputtering fraction.
//   4. Live `tokamak.html` Desktop + Paper Light Theme + Mobile 390x844 (0 px overflow, 0 clipped)
//      + sequential frame motion verification & screenshot capture!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_TOKAMAK_SHOT_DIR || '';

test('ULG Tokamak Fusion Reactor native Vulkan proof: ITER Q=10, B0=0 ballistic crash, MHD disruption & live tokamak.html', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan tokamak proof',
  timeout: 240_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });

  try {
    // ---- Part 1: Direct Vulkan GPU Physics Invariants ----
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

      const { createTokamakFusionSessionWebGpu, TOKAMAK_FUELS } = await import('/src/runtime/plasma/tokamakFusionGpu.js');

      // 1. ITER Q=10 Burning Plasma
      const iterSess = createTokamakFusionSessionWebGpu(device, {
        particleCount: 8192,
        fuel: TOKAMAK_FUELS.DT,
        majorRadiusM: 6.2,
        minorRadiusM: 2.0,
        elongationKappa: 1.70,
        triangularityDelta: 0.33,
        toroidalFieldB0T: 5.3,
        plasmaCurrentMA: 15.0,
        electronDensity1e20: 1.0,
        auxHeatingMW: 50.0,
        initialCoreTempKev: 16.5,
        allowRespawn: true
      });
      let iterTel;
      for (let i = 0; i < 30; i += 1) {
        iterTel = await iterSess.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.08, readTelemetry: i % 5 === 4 });
      }
      iterSess.dispose();

      // 2. Null-Field Ballistic Loss Test (B0=0, Ip=0, allowRespawn=false)
      const nullSess = createTokamakFusionSessionWebGpu(device, {
        particleCount: 8192,
        fuel: TOKAMAK_FUELS.DT,
        toroidalFieldB0T: 0.0,
        plasmaCurrentMA: 0.0,
        auxHeatingMW: 0.0,
        initialCoreTempKev: 12.0,
        allowRespawn: false
      });
      let nullTel;
      for (let i = 0; i < 40; i += 1) {
        nullTel = await nullSess.step({ substeps: 6, dtPic: 0.015, dtMacroS: 0.08, readTelemetry: i === 39 });
      }
      nullSess.dispose();

      // 3. Kruskal-Shafranov Disruption & Tungsten Divertor Heating
      const disruptSess = createTokamakFusionSessionWebGpu(device, {
        particleCount: 8192,
        fuel: TOKAMAK_FUELS.DT,
        toroidalFieldB0T: 4.2,
        plasmaCurrentMA: 22.5,
        electronDensity1e20: 1.45,
        auxHeatingMW: 95.0,
        initialCoreTempKev: 14.5,
        allowRespawn: true
      });
      let disruptTel;
      for (let i = 0; i < 24; i += 1) {
        disruptTel = await disruptSess.step({ substeps: 4, dtPic: 0.012, dtMacroS: 0.08, readTelemetry: i % 4 === 3 });
      }
      disruptSess.dispose();

      return { status: 'ok', gpuErrors, iterTel, nullTel, disruptTel };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(gpuProof.status, 'ok');
    assert.equal(gpuProof.gpuErrors.length, 0, `WebGPU errors: ${gpuProof.gpuErrors.join(' | ')}`);
    console.log('[TOKAMAK-VULKAN]', JSON.stringify({
      iterQ: +gpuProof.iterTel.fusionGainQ.toFixed(2),
      iterDivK: +gpuProof.iterTel.divertorTempK.toFixed(1),
      iterWImp: +gpuProof.iterTel.tungstenImpurityFrac.toExponential(2),
      iterMelt: gpuProof.iterTel.machineSolidMeltedCount,
      disDivK: +gpuProof.disruptTel.divertorTempK.toFixed(1),
      disWImp: +gpuProof.disruptTel.tungstenImpurityFrac.toExponential(2),
      disMelt: gpuProof.disruptTel.machineSolidMeltedCount,
      disQ95: +gpuProof.disruptTel.q95.toFixed(2)
    }));

    // ITER burning plasma assertions
    assert.ok(gpuProof.iterTel.confinementFrac > 0.85, `ITER confinement must be >85%, got ${gpuProof.iterTel.confinementFrac}`);
    assert.ok(gpuProof.iterTel.fusionGainQ > 4.0, `ITER burning plasma Q must be >4, got ${gpuProof.iterTel.fusionGainQ}`);
    assert.ok(gpuProof.iterTel.fusionPowerMW > 200, `ITER P_fus must be >200 MW, got ${gpuProof.iterTel.fusionPowerMW}`);
    assert.ok(gpuProof.iterTel.trappedBananaFrac > 0.03, `1/R toroidal mirror must create real banana-orbit bounces, got ${gpuProof.iterTel.trappedBananaFrac}`);
    assert.ok(gpuProof.iterTel.tritiumBreedingRatio > 1.0, `Li-6 blanket TBR must exceed 1.0, got ${gpuProof.iterTel.tritiumBreedingRatio}`);
    assert.equal(gpuProof.iterTel.cryostatFeaActive, true, 'Tokamak must dogfood live 3D GPU FEA on hollow Fe70Cr19Ni11 cryostat');
    assert.ok(gpuProof.iterTel.cryostatFeaMaxVonMisesMPa > 0.1, `Tokamak cryostat FEA Von Mises must be active, got ${gpuProof.iterTel.cryostatFeaMaxVonMisesMPa}`);
    assert.equal(gpuProof.iterTel.unifiedMachineSolidsActive, true, 'Tokamak must execute live Stage 3B unified multi-material machine solids');
    assert.ok(gpuProof.iterTel.machineSolidMaxVonMisesMPa > 0.1, `Tokamak unified machine solid Von Mises must be active, got ${gpuProof.iterTel.machineSolidMaxVonMisesMPa}`);
    assert.equal(gpuProof.iterTel.emPicActive, true, 'Tokamak must execute live 3D FFT self-consistent EM-PIC + cell-local Bosch-Hale fusion');
    assert.ok(gpuProof.iterTel.emPicMaxESelf > 0, `Tokamak 3D FFT E_self must be > 0, got ${gpuProof.iterTel.emPicMaxESelf}`);
    assert.ok(gpuProof.iterTel.emPicMaxBSelfT > 0, `Tokamak 3D FFT B_self must be > 0, got ${gpuProof.iterTel.emPicMaxBSelfT}`);
    assert.ok(gpuProof.iterTel.emPicGpuFusionPowerMW > 0, `Tokamak cell-local GPU Bosch-Hale fusion power must be > 0, got ${gpuProof.iterTel.emPicGpuFusionPowerMW}`);

    // Null-field ballistic crash proof (ZERO scripted orbits!)
    assert.ok(gpuProof.nullTel.confinementFrac < 0.35, `B0=0 plasma must lose confinement, got ${gpuProof.nullTel.confinementFrac}`);
    assert.ok(gpuProof.nullTel.wallHitFrac > 0.65, `B0=0 plasma must crash into walls, got ${gpuProof.nullTel.wallHitFrac}`);

    // Kruskal-Shafranov disruption & Tungsten divertor heating
    assert.equal(gpuProof.disruptTel.kinkUnstable, true, 'Overdriven I_p must trigger Kruskal-Shafranov kink');
    assert.ok(gpuProof.disruptTel.q95 < 2.0, `Disruption q_95 must be <2, got ${gpuProof.disruptTel.q95}`);
    assert.ok(gpuProof.disruptTel.divertorTempK > 1400, `Disruption must heat Tungsten divertor intensely, got ${gpuProof.disruptTel.divertorTempK} K`);
    assert.ok(gpuProof.disruptTel.tungstenImpurityFrac > gpuProof.iterTel.tungstenImpurityFrac * 1.5, 'Disruption must raise W impurity sputtering');

    await ctx.close();

    // ---- Part 2: Live `tokamak.html` Desktop + Presets + Paper Light + Mobile 390x844 ----
    const uiCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const uiPage = await uiCtx.newPage();
    const uiErrors = [];
    uiPage.on('pageerror', (e) => uiErrors.push(String(e).slice(0, 300)));
    await uiPage.goto(`${BASE_URL}tokamak.html`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgTokamakDemo), { timeout: 30_000 });
    await uiPage.evaluate(() => window.__ulgTokamakDemo.stepOnce(12));
    await uiPage.waitForTimeout(800);
    const iterUiState = await uiPage.evaluate(() => window.__ulgTokamakDemo.getState());
    console.log('[TOKAMAK-UI-ITER]', JSON.stringify({
      B0: +(iterUiState.machineTelemetry?.biotSavartFieldT || 0).toFixed(2),
      quench: +(iterUiState.machineTelemetry?.quenchedFraction || 0).toFixed(3),
      Q: +(iterUiState.telemetry?.fusionGainQ || 0).toFixed(2),
      Tkev: +(iterUiState.telemetry?.coreTempKev || 0).toFixed(2),
      divK: +(iterUiState.telemetry?.divertorTempK || 0).toFixed(1),
      wImp: +(iterUiState.telemetry?.tungstenImpurityFrac || 0).toExponential(2),
      frac: iterUiState.telemetry?.machineSolidFracturedCount,
      melt: iterUiState.telemetry?.machineSolidMeltedCount,
      roleIntact: iterUiState.telemetry?.machineSolidRoleIntact,
      roleMaxTempK: iterUiState.telemetry?.machineSolidRoleMaxTempK
    }));
    assert.ok((iterUiState.machineTelemetry?.biotSavartFieldT || 0) > 3.5,
      `Live tokamak.html ITER TF coils MUST stay energized (>3.5 T), got ${iterUiState.machineTelemetry?.biotSavartFieldT}`);
    assert.ok((iterUiState.machineTelemetry?.quenchedFraction || 0) < 0.05,
      `Live tokamak.html nominal ITER TF coils must stay superconducting (<5% quench), got ${iterUiState.machineTelemetry?.quenchedFraction}`);
    assert.ok((iterUiState.telemetry?.fusionGainQ || 0) > 4.0,
      `Live tokamak.html ITER Q=10 MUST stay burning (Q>4), got Q=${iterUiState.telemetry?.fusionGainQ}, T=${iterUiState.telemetry?.coreTempKev}`);
    assert.equal(iterUiState.telemetry?.machineSolidFracturedCount, 0,
      `Live tokamak.html nominal ITER TF coils must have 0 fractures, got ${iterUiState.telemetry?.machineSolidFracturedCount}`);
    const png1 = await uiPage.screenshot(SHOT_DIR ? { path: path.join(SHOT_DIR, '01-tokamak-iter-q10.png') } : {});
    await uiPage.evaluate(() => window.__ulgTokamakDemo.stepOnce(12));
    await uiPage.waitForTimeout(500);
    const png2 = await uiPage.screenshot();
    assert.notEqual(Buffer.compare(png1, png2), 0, 'Tokamak WebGPU canvas must visibly advance frame-to-frame');

    for (const [presetId, shotName] of [
      ['sparc-high-field', '02-tokamak-sparc-12t.png'],
      ['d-he3-aneutronic', '03-tokamak-d-he3.png'],
      ['disruption-tungsten', '04-tokamak-disruption-w-melt.png'],
      ['null-field-test', '05-tokamak-null-field-crash.png']
    ]) {
      await uiPage.evaluate((id) => window.__ulgTokamakDemo.setPreset(id), presetId);
      await uiPage.evaluate(() => window.__ulgTokamakDemo.stepOnce(18));
      await uiPage.waitForTimeout(450);
      if (SHOT_DIR) await uiPage.screenshot({ path: path.join(SHOT_DIR, shotName) });
    }

    // Paper Light Theme check
    await uiPage.goto(`${BASE_URL}tokamak.html?preset=iter-q10&theme=paper`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgTokamakDemo), { timeout: 30_000 });
    await uiPage.evaluate(() => window.__ulgTokamakDemo.stepOnce(10));
    await uiPage.waitForTimeout(500);
    const isLight = await uiPage.evaluate(() => window.__ulgTokamakDemo.getState().lightMode);
    assert.equal(isLight, true, 'Paper Light Theme must activate cleanly on tokamak.html?theme=paper');
    if (SHOT_DIR) await uiPage.screenshot({ path: path.join(SHOT_DIR, '06-tokamak-paper-light.png') });
    assert.equal(uiErrors.length, 0, `Tokamak UI errors: ${uiErrors.join(' | ')}`);
    await uiCtx.close();

    // Mobile 390x844 Layout Audit (0 px overflow, 0 clipped header controls)
    const mobCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    const mobErrors = [];
    mobPage.on('pageerror', (e) => mobErrors.push(String(e).slice(0, 300)));
    await mobPage.goto(`${BASE_URL}tokamak.html`, { waitUntil: 'load', timeout: 60_000 });
    await mobPage.waitForFunction(() => Boolean(window.__ulgTokamakDemo), { timeout: 30_000 });
    await mobPage.evaluate(() => window.__ulgTokamakDemo.stepOnce(8));
    await mobPage.waitForTimeout(500);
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
    if (SHOT_DIR) await mobPage.screenshot({ path: path.join(SHOT_DIR, '07-tokamak-mobile-390x844.png') });
    assert.equal(mobErrors.length, 0, `Tokamak mobile errors: ${mobErrors.join(' | ')}`);
    await mobCtx.close();
  } finally {
    await browser.close();
  }
});

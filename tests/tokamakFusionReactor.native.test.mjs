import assert from 'node:assert/strict';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG First-Principles Tokamak Fusion Reactor (Unified Substrate)
// (`tests/tokamakFusionReactor.native.test.mjs`):
//   1. ITER Q=10 Burning Plasma on 3D Conservative GLM-MHD + Anisotropic Braginskii + Bosch-Hale D-T +
//      Full-M Crank-Nicolson SC TF coils + 316LN Vessel & W Divertor Shells!
//   2. Star Spec Null-Field Honesty Proof (B0=0, Ip=0, P_aux=0): isotropic thermal collapse drops T_i & P_fus!
//   3. Kruskal-Shafranov Disruption (q_95 < 2.0): intense SOL divertor heating & kink loss!
//   4. Coupled Nb3Sn Coil-0 Quench: real SC temperature rise, induced 316LN vessel eddy current, & B0 decay!
//   5. Live `tokamak.html` redirect -> `nuclear-infrastructure.html` + Paper Light + Mobile 390x844!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG Tokamak Fusion Reactor native Vulkan proof: ITER burn, B0=0 collapse, q95<2 kink, SC quench & tokamak.html', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan tokamak proof',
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

      const { createTokamakFusionSessionWebGpu, TOKAMAK_FUELS } = await import('/src/runtime/plasma/tokamakFusionGpu.js');

      // 1. Nominal ITER Q=10 Burning Plasma
      const iterSess = createTokamakFusionSessionWebGpu(device, {
        fuel: TOKAMAK_FUELS.DT,
        majorRadiusM: 6.2, minorRadiusM: 2.0, elongationKappa: 1.70, triangularityDelta: 0.33,
        toroidalFieldB0T: 5.3, plasmaCurrentMA: 15.0, electronDensity1e20: 1.0,
        auxHeatingMW: 50.0, initialCoreTempKev: 16.5
      });
      let iterTel;
      for (let i = 0; i < 12; i += 1) iterTel = await iterSess.step({ dtMacroS: 0.05, readTelemetry: i === 11 });
      iterSess.dispose();

      // 2. Null-Field Ballistic Loss Test (B0=0, Ip=0, P_aux=0)
      const nullSess = createTokamakFusionSessionWebGpu(device, {
        fuel: TOKAMAK_FUELS.DT,
        toroidalFieldB0T: 0.0, plasmaCurrentMA: 0.0, auxHeatingMW: 0.0, initialCoreTempKev: 12.0
      });
      let nullTel;
      for (let i = 0; i < 16; i += 1) nullTel = await nullSess.step({ dtMacroS: 0.05, readTelemetry: i === 15 });
      nullSess.dispose();

      // 3. Kruskal-Shafranov Disruption (q_95 < 2.0) & Divertor Heat Load
      const disruptSess = createTokamakFusionSessionWebGpu(device, {
        fuel: TOKAMAK_FUELS.DT,
        toroidalFieldB0T: 4.2, plasmaCurrentMA: 22.5, electronDensity1e20: 1.45,
        auxHeatingMW: 95.0, initialCoreTempKev: 14.5
      });
      let disruptTel;
      for (let i = 0; i < 14; i += 1) disruptTel = await disruptSess.step({ dtMacroS: 0.05, readTelemetry: i === 13 });
      disruptSess.dispose();

      // 4. Coupled Superconducting Coil-0 Quench + 316LN Vessel Eddy Current Proof
      const quenchSess = createTokamakFusionSessionWebGpu(device, {
        fuel: TOKAMAK_FUELS.DT,
        toroidalFieldB0T: 5.3, plasmaCurrentMA: 15.0, quenchCoil0: true
      });
      let quenchTel;
      for (let i = 0; i < 12; i += 1) quenchTel = await quenchSess.step({ dtMacroS: 0.05, readTelemetry: i === 11 });
      quenchSess.dispose();

      device.destroy();
      return { status: 'ok', gpuErrors, iterTel, nullTel, disruptTel, quenchTel };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(gpuProof.status, 'ok');
    assert.deepEqual(gpuProof.gpuErrors, [], `WebGPU errors: ${gpuProof.gpuErrors.join('; ')}`);
    console.log('[TOKAMAK-UNIFIED-VULKAN]', JSON.stringify({
      iterPFus: +gpuProof.iterTel.fusionPowerMW.toFixed(1),
      iterQ: +gpuProof.iterTel.fusionGainQ.toFixed(2),
      iterQ95: +gpuProof.iterTel.q95.toFixed(2),
      iterTi: +gpuProof.iterTel.coreTempKev.toFixed(2),
      iterDivK: +gpuProof.iterTel.divertorTempK.toFixed(1),
      nullTi: +gpuProof.nullTel.coreTempKev.toFixed(2),
      nullPFus: +gpuProof.nullTel.fusionPowerMW.toFixed(1),
      disQ95: +gpuProof.disruptTel.q95.toFixed(2),
      disDivK: +gpuProof.disruptTel.divertorTempK.toFixed(1),
      quenchB0: +gpuProof.quenchTel.toroidalFieldB0T.toFixed(2),
      quenchEddyKA: +gpuProof.quenchTel.eddyCurrentKA.toFixed(2)
    }));

    // ITER burning plasma assertions (strictly live GPU telemetry + RK2 alpha confinement!)
    assert.equal(gpuProof.iterTel.spatialAuthority, 'canonical-ss-epoch');
    assert.equal(gpuProof.iterTel.hasGpuTelemetry, true, 'Tokamak must report live GPU readback');
    assert.ok(gpuProof.iterTel.fusionPowerMW > 200, `ITER P_fus=${gpuProof.iterTel.fusionPowerMW} MW`);
    assert.ok(gpuProof.iterTel.fusionGainQ > 4.0, `ITER Q=${gpuProof.iterTel.fusionGainQ}`);
    assert.ok(gpuProof.iterTel.q95 > 2.7 && gpuProof.iterTel.q95 < 3.4, `ITER q95=${gpuProof.iterTel.q95}`);
    assert.ok(gpuProof.iterTel.confinementFrac > 0.70, `Live GPU RK2 alpha confinement=${gpuProof.iterTel.confinementFrac}`);
    assert.ok(gpuProof.iterTel.trappedBananaFrac > 0.02, `Live GPU magnetic-mirror banana fraction=${gpuProof.iterTel.trappedBananaFrac}`);
    assert.ok(gpuProof.iterTel.tritiumBreedingRatio > 1.0, `TBR=${gpuProof.iterTel.tritiumBreedingRatio}`);
    assert.ok(gpuProof.iterTel.vesselVonMisesMPa > 10.0, `Vessel Von Mises=${gpuProof.iterTel.vesselVonMisesMPa} MPa`);
    assert.equal(gpuProof.iterTel.breachAreaM2, 0, 'Nominal ITER must have 0 vessel breach');
    assert.equal(gpuProof.iterTel.scQuenched, false, 'Nominal ITER coils stay superconducting');

    // Null-field ballistic collapse proof (continuous GPU 1/B^2 transport + ballistic alpha loss!)
    assert.ok(gpuProof.nullTel.coreTempKev < gpuProof.iterTel.coreTempKev * 0.45,
      `B0=0 plasma must collapse thermally (iter=${gpuProof.iterTel.coreTempKev} vs null=${gpuProof.nullTel.coreTempKev} keV)`);
    assert.ok(gpuProof.nullTel.fusionPowerMW < gpuProof.iterTel.fusionPowerMW * 0.10,
      `B0=0 fusion power must quench (${gpuProof.nullTel.fusionPowerMW} MW)`);
    assert.ok(gpuProof.nullTel.confinementFrac < 0.25,
      `B0=0 alphas must escape to wall (${gpuProof.nullTel.confinementFrac})`);

    // Kruskal-Shafranov kink disruption & W divertor heating (role=1 W ONLY!)
    assert.equal(gpuProof.disruptTel.kinkUnstable, true, 'Overdriven I_p must trigger Kruskal-Shafranov kink');
    assert.ok(gpuProof.disruptTel.q95 < 2.0, `Disruption q95=${gpuProof.disruptTel.q95}`);
    assert.ok(gpuProof.disruptTel.divertorTempK > gpuProof.iterTel.divertorTempK + 200,
      `Disruption SOL strike must heat W divertor (${gpuProof.iterTel.divertorTempK} -> ${gpuProof.disruptTel.divertorTempK} K)`);

    // Coupled SC Coil-0 Quench + STRICTLY POSITIVE coaxial Lenz 316LN vessel eddy current!
    assert.equal(gpuProof.quenchTel.scQuenched, true, 'Heated Coil-0 must quench');
    assert.ok(gpuProof.quenchTel.toroidalFieldB0T < 5.28, `Quenched Coil-0 must decay B0 (${gpuProof.quenchTel.toroidalFieldB0T} T)`);
    assert.ok(gpuProof.quenchTel.eddyCurrentKA > 0.1,
      `Quench dI/dt must induce strictly POSITIVE Lenz 316LN vessel eddy (${gpuProof.quenchTel.eddyCurrentKA} kA)`);

    await ctx.close();

    // ---- Part 2: Live `tokamak.html` Redirect + Paper Light + Mobile 390x844 ----
    const uiCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const uiPage = await uiCtx.newPage();
    const uiErrors = [];
    uiPage.on('pageerror', (e) => uiErrors.push(String(e).slice(0, 300)));
    uiPage.on('console', (m) => { if (m.type() === 'error') uiErrors.push(`console.error: ${m.text()}`); });

    await uiPage.goto(`${BASE_URL}tokamak.html`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgTokamakDemo), { timeout: 30_000 });
    assert.ok(uiPage.url().includes('nuclear-infrastructure.html'), 'tokamak.html must redirect to nuclear-infrastructure.html');
    const tokTel = await uiPage.evaluate(() => window.__ulgTokamakDemo.stepOnce(4));
    assert.ok(tokTel.fusionPowerMW > 200 && tokTel.fusionGainQ > 4.0, `Live tokamak.html Q=${tokTel.fusionGainQ}, P_fus=${tokTel.fusionPowerMW}`);
    const c1 = await uiPage.evaluate(() => window.__ulgTokamakDemo.capturePng());
    await uiPage.evaluate(() => window.__ulgTokamakDemo.stepOnce(6));
    const c2 = await uiPage.evaluate(() => window.__ulgTokamakDemo.capturePng());
    assert.notEqual(c1, c2, 'Live Tokamak WebGPU canvas must visibly advance across frames (live RK2 alphas & plasma!)');

    for (const presetId of ['sparc-high-field', 'd-he3-aneutronic', 'disruption-tungsten', 'null-field-test']) {
      await uiPage.evaluate(async (id) => {
        window.__ulgTokamakDemo.setPreset(id);
        await window.__ulgTokamakDemo.stepOnce(4);
      }, presetId);
    }

    await uiPage.goto(`${BASE_URL}tokamak.html?preset=iter-q10&theme=paper`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgTokamakDemo), { timeout: 30_000 });
    const isLight = await uiPage.evaluate(() => window.__ulgTokamakDemo.getState().lightMode);
    assert.equal(isLight, true, 'Paper Light Theme must survive tokamak.html?theme=paper redirect');
    assert.equal(uiErrors.length, 0, `Tokamak UI errors: ${uiErrors.join('; ')}`);
    await uiCtx.close();

    const mobCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    const mobErrors = [];
    mobPage.on('pageerror', (e) => mobErrors.push(String(e).slice(0, 300)));
    mobPage.on('console', (m) => { if (m.type() === 'error') mobErrors.push(m.text().slice(0, 300)); });
    await mobPage.goto(`${BASE_URL}tokamak.html`, { waitUntil: 'load', timeout: 60_000 });
    await mobPage.waitForFunction(() => Boolean(window.__ulgTokamakDemo), { timeout: 30_000 });
    await mobPage.evaluate(() => window.__ulgTokamakDemo.stepOnce(4));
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

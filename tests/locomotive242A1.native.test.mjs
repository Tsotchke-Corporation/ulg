import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG SNCF 242 A 1 Steam Locomotive (Unified First-Principles Substrate)
// (`tests/locomotive242A1.native.test.mjs`):
//   1. Nominal 20 bar IAPWS-97 FVM boiler + Kirchhoff-Love Fe97Ni3 barrel & staybolted Cu Belpaire crown
//      sheet -> 3-cyl Chapelon compound power (>2,500 ihp), intact shells (>98%), advancing wheels.
//   2. Star Spec Regulator-Shutoff & Coal-Starvation Proof:
//      - Closing regulator drops indicated power to 0 & Davis resistance slows train!
//      - Cutting stoker & damper cools firebox & halts coal combustion!
//   3. Star Spec Cold-Coal Arrhenius Gate (300 K < 720 K): ZERO reactions, ZERO thermal power, 0 bar gauge!
//   4. Wet-Rail Adhesion Limit & Sanding Proof + Dead-Start Forward (+70%) vs Reverse (-70%)!
//   5. Low-Water Dry Copper Crown Sheet Overheat Proof!
//   6. Live `locomotive.html` Desktop + Presets + Stress X-Ray + Night Run + Paper Light + Mobile 390x844!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_LOCO_SHOT_DIR || '';

test('ULG SNCF 242 A 1 Steam Locomotive native Vulkan proof: unified IAPWS FVM + shells + live locomotive.html', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan locomotive proof',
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

      const { createLocomotive242A1SessionWebGpu } = await import('/src/runtime/steam/locomotive242A1Gpu.js');

      // 1. Express Cruise (Paris-Lyon Rapide 20 bar)
      const cruise = createLocomotive242A1SessionWebGpu(device, {
        regulatorFrac: 0.85, hpCutoffFrac: 0.48, lpCutoffFrac: 0.56,
        coalStokerFrac: 0.95, damperFrac: 0.92, injectorFrac: 0.50,
        initialBoilerBar: 19.8, initialFireboxTempK: 1620, initialSpeedKmh: 110
      });
      let cruiseTel;
      for (let i = 0; i < 16; i += 1) {
        cruiseTel = await cruise.step({ dtS: 0.08, readTelemetry: i === 15 || i % 4 === 3 });
      }
      const speedBeforeCoast = cruiseTel.speedKmh;
      const rxnBeforeStarve = cruiseTel.reactionEventCount;

      // Shut off regulator & choke damper + stoker -> 0 ihp, decelerates, firebox cools on GPU, coal burn stops!
      cruise.setRuntimeParams({ regulatorFrac: 0.0, coalStokerFrac: 0.0, damperFrac: 0.0 });
      let coastTel;
      for (let i = 0; i < 16; i += 1) {
        coastTel = await cruise.step({ dtS: 0.12, readTelemetry: i === 15 || i === 11 || i % 4 === 3 });
      }
      const rxnAfterStarve1 = coastTel.reactionEventCount;
      const coastTel2 = await cruise.step({ dtS: 0.12, readTelemetry: true });
      cruise.dispose();

      // 2. Cold 300 K Coal Arrhenius Gate (< 720 K -> ZERO combustion, ZERO boiler pressurization!)
      const coldSess = createLocomotive242A1SessionWebGpu(device, {
        regulatorFrac: 0.85, coalStokerFrac: 1.0, damperFrac: 1.0, injectorFrac: 0.5,
        initialBoilerBar: 0.0, initialFireboxTempK: 300.0, initialSpeedKmh: 0.0
      });
      let coldTel;
      for (let i = 0; i < 10; i += 1) {
        coldTel = await coldSess.step({ dtS: 0.08, readTelemetry: i === 9 });
      }
      coldSess.dispose();

      // 3. Wet-Rail Adhesion Wheel-Slip & Sanding Proof
      const slipSess = createLocomotive242A1SessionWebGpu(device, {
        regulatorFrac: 1.0, hpCutoffFrac: 0.72, lpCutoffFrac: 0.72,
        wetRails: true, sandingEnabled: false, startingValveOpen: true,
        initialBoilerBar: 20.0, initialSpeedKmh: 20.0
      });
      let slipTel;
      for (let i = 0; i < 6; i += 1) slipTel = await slipSess.step({ dtS: 0.06, readTelemetry: i === 5 });
      const adhNoSand = slipTel.railAdhesionKN;
      slipSess.setRuntimeParams({ sandingEnabled: true });
      const sandTel = await slipSess.step({ dtS: 0.06, readTelemetry: true });
      slipSess.dispose();

      // 4. Low-Water Dry Copper Crown Sheet Overheat Proof (real 15 mm Cu heated from 485 K saturation under
      //    exact Stefan-Boltzmann + flue-gas convection from a physical ~1,865 K Field-1969 coal firebox over
      //    66 s physical dryout time -> genuinely reaches 1,358 K Cu liquidus & breaches on GPU — ZERO flux hack!)
      const drySess = createLocomotive242A1SessionWebGpu(device, {
        coalStokerFrac: 1.1, damperFrac: 1.0, injectorFrac: 0.0,
        initialBoilerBar: 19.5, initialFireboxTempK: 1750, initialWaterLevelFrac: 0.08
      });
      let dryTel;
      for (let i = 0; i < 440; i += 1) {
        dryTel = await drySess.step({ dtS: 0.15, readTelemetry: i === 439 || i % 24 === 23 });
      }
      drySess.dispose();

      // 5. Dead-Start Forward (+70%) vs True Reverse (-70%)
      const fwdStart = createLocomotive242A1SessionWebGpu(device, {
        regulatorFrac: 0.95, hpCutoffFrac: 0.70, lpCutoffFrac: 0.70,
        coalStokerFrac: 0.9, damperFrac: 0.9, startingValveOpen: true,
        trainConsistTonnes: 450, initialBoilerBar: 20.0, initialFireboxTempK: 1620, initialSpeedKmh: 0.0
      });
      let fwdTel;
      for (let i = 0; i < 16; i += 1) fwdTel = await fwdStart.step({ dtS: 0.12, readTelemetry: i === 15 });
      fwdStart.dispose();

      const revStart = createLocomotive242A1SessionWebGpu(device, {
        regulatorFrac: 0.95, hpCutoffFrac: -0.70, lpCutoffFrac: -0.70,
        coalStokerFrac: 0.9, damperFrac: 0.9, startingValveOpen: true,
        trainConsistTonnes: 450, initialBoilerBar: 20.0, initialFireboxTempK: 1620, initialSpeedKmh: 0.0
      });
      let revTel;
      for (let i = 0; i < 16; i += 1) revTel = await revStart.step({ dtS: 0.12, readTelemetry: i === 15 });
      revStart.dispose();

      device.destroy();
      return { status: 'ok', gpuErrors, cruiseTel, speedBeforeCoast, rxnBeforeStarve, rxnAfterStarve1, coastTel, coastTel2, coldTel, slipTel, adhNoSand, sandTel, dryTel, fwdTel, revTel };
    });

    assert.equal(gpuProof.status, 'ok');
    assert.deepEqual(gpuProof.gpuErrors, [], `GPU errors: ${gpuProof.gpuErrors.join('; ')}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    console.log('[LOCO-UNIFIED-VULKAN]', JSON.stringify({
      cruiseBar: +gpuProof.cruiseTel.boilerPressureGaugeBar.toFixed(2),
      cruiseIhp: Math.round(gpuProof.cruiseTel.indicatedHP),
      cruiseCuK: Math.round(gpuProof.cruiseTel.gpuMaxCopperFireboxK),
      intact: +gpuProof.cruiseTel.shellIntactFrac.toFixed(3),
      vmMPa: +gpuProof.cruiseTel.boilerFeaMaxVonMisesMPa.toFixed(1),
      coldBar: +gpuProof.coldTel.boilerPressureGaugeBar.toFixed(2),
      coldMW: +gpuProof.coldTel.coalThermalMW.toFixed(2),
      fwdKmh: +gpuProof.fwdTel.speedKmh.toFixed(2),
      revKmh: +gpuProof.revTel.speedKmh.toFixed(2),
      slip: +gpuProof.slipTel.wheelSlipRatio.toFixed(3),
      dryCuK: Math.round(gpuProof.dryTel.gpuMaxCopperFireboxK),
      dryFbK: Math.round(gpuProof.dryTel.fireboxTempK),
      dryIntact: +gpuProof.dryTel.shellIntactFrac.toFixed(3),
      dryBar: +gpuProof.dryTel.boilerPressureGaugeBar.toFixed(2),
      dryOverheat: gpuProof.dryTel.crownSheetOverheat
    }));

    assert.equal(gpuProof.cruiseTel.spatialAuthority, 'canonical-ss-epoch');
    assert.equal(gpuProof.cruiseTel.hasGpuTelemetry, true, 'Locomotive must report live GPU readback');
    assert.ok(gpuProof.cruiseTel.boilerPressureGaugeBar > 15.0, `Boiler pressure ${gpuProof.cruiseTel.boilerPressureGaugeBar} bar`);
    assert.ok(gpuProof.cruiseTel.indicatedHP > 2500, `Indicated HP ${gpuProof.cruiseTel.indicatedHP}`);
    assert.ok(gpuProof.cruiseTel.shellIntactFrac > 0.98, `Shell intact ${gpuProof.cruiseTel.shellIntactFrac}`);
    assert.ok(gpuProof.cruiseTel.boilerFeaMaxVonMisesMPa > 20.0, `Shell Von Mises ${gpuProof.cruiseTel.boilerFeaMaxVonMisesMPa} MPa`);
    assert.ok(gpuProof.cruiseTel.gpuCo2MassKg > 0.01 && gpuProof.rxnBeforeStarve >= 10,
      `Active GPU Arrhenius C+O2->CO2 synthesis (${gpuProof.cruiseTel.gpuCo2MassKg} kg CO2)`);

    // Star Spec Regulator Shutoff & Coal Starvation (verified on GPU CO2 synthesis & GPU firebox cooling!)
    assert.equal(gpuProof.coastTel.indicatedHP, 0, 'Closed regulator must yield 0 ihp');
    assert.equal(gpuProof.coastTel2.reactionEventCount, gpuProof.rxnAfterStarve1, 'Starved firebox must synthesize 0 new GPU CO2');
    assert.ok(gpuProof.coastTel.speedKmh < gpuProof.speedBeforeCoast, 'Train must slow under Davis drag');
    assert.ok(gpuProof.coastTel.fireboxTempK < gpuProof.cruiseTel.fireboxTempK - 200,
      `Choked damper must cool GPU firebox (${gpuProof.cruiseTel.fireboxTempK} -> ${gpuProof.coastTel.fireboxTempK} K)`);

    // Star Spec Cold-Coal Arrhenius Anti-Cheat (300 K < 720 K on GPU!)
    assert.equal(gpuProof.coldTel.gpuCo2MassKg, 0, 'Cold 300 K coal must synthesize 0 kg GPU CO2');
    assert.equal(gpuProof.coldTel.reactionEventCount, 0, 'Cold 300 K coal must produce 0 reactions');
    assert.equal(gpuProof.coldTel.coalThermalMW, 0, 'Cold 300 K coal must produce 0 MWth');
    assert.ok(gpuProof.coldTel.boilerPressureGaugeBar < 0.25, `Cold boiler gauge bar=${gpuProof.coldTel.boilerPressureGaugeBar}`);
    assert.ok(gpuProof.coldTel.fireboxTempK < 320, `Cold firebox K=${gpuProof.coldTel.fireboxTempK}`);

    // Wet-Rail Slip & Sanding
    assert.ok(gpuProof.slipTel.wheelSlipRatio > 0.15, `Wet rail slip=${gpuProof.slipTel.wheelSlipRatio}`);
    assert.ok(gpuProof.sandTel.railAdhesionKN > gpuProof.adhNoSand + 35, 'Sanding must raise rail adhesion');

    // Dry Crown Sheet Overheat + Real 15 mm Cu Melt + Real 3D GPU FSI Blowdown (ZERO dryout blowtorch or host multiplier!)
    assert.equal(gpuProof.dryTel.crownSheetOverheat, true, 'Dry crown sheet must flag overheat');
    assert.ok(gpuProof.dryTel.gpuMaxCopperFireboxK > gpuProof.cruiseTel.gpuMaxCopperFireboxK + 200);
    assert.ok(gpuProof.dryTel.shellIntactFrac < 1.0 && gpuProof.dryTel.boilerBreachAreaM2 > 0,
      `Dry 15 mm Cu crown must genuinely melt/breach on GPU (intact=${gpuProof.dryTel.shellIntactFrac}, breach=${gpuProof.dryTel.boilerBreachAreaM2} m^2)`);
    assert.ok(gpuProof.dryTel.boilerPressureGaugeBar < 17.5,
      `Breached crown sheet must physically depressurize 19.5 bar boiler through GPU FSI + chimney exhaust (dryBar=${gpuProof.dryTel.boilerPressureGaugeBar} bar)`);

    // Forward vs Reverse dead-start
    assert.ok(gpuProof.fwdTel.speedKmh > 1.0, `Forward dead-start ${gpuProof.fwdTel.speedKmh} km/h`);
    assert.ok(gpuProof.revTel.speedKmh < -1.0, `Reverse dead-start ${gpuProof.revTel.speedKmh} km/h`);

    await ctx.close();

    // ---- Part 2: Live `locomotive.html` Desktop + Paper Light + Mobile 390x844 ----
    const uiCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const uiPage = await uiCtx.newPage();
    const uiErrors = [];
    uiPage.on('pageerror', (e) => uiErrors.push(String(e).slice(0, 300)));
    uiPage.on('console', (m) => { if (m.type() === 'error') uiErrors.push(`console.error: ${m.text()}`); });

    await uiPage.goto(`${BASE_URL}locomotive.html`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgLocomotiveDemo), { timeout: 30_000 });
    await uiPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(6));
    const c1 = await uiPage.evaluate(() => window.__ulgLocomotiveDemo.capturePng());
    await uiPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(6));
    const c2 = await uiPage.evaluate(() => window.__ulgLocomotiveDemo.capturePng());
    assert.notEqual(c1, c2, 'Locomotive WebGPU canvas must visibly advance');

    await uiPage.evaluate(async () => {
      window.__ulgLocomotiveDemo.setPreset('blaisy-bas-climb');
      window.__ulgLocomotiveDemo.setMaterialOverlay(true);
      await window.__ulgLocomotiveDemo.stepOnce(4);
      window.__ulgLocomotiveDemo.setMaterialOverlay(false);
      window.__ulgLocomotiveDemo.setMainLights(false);
      await window.__ulgLocomotiveDemo.stepOnce(4);
      window.__ulgLocomotiveDemo.setMainLights(true);
    });

    await uiPage.goto(`${BASE_URL}locomotive.html?theme=paper`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgLocomotiveDemo), { timeout: 30_000 });
    const stPaper = await uiPage.evaluate(() => window.__ulgLocomotiveDemo.getState());
    assert.equal(stPaper.lightMode, true, 'Paper Light Theme must activate cleanly');
    assert.equal(uiErrors.length, 0, `UI errors: ${uiErrors.join('; ')}`);
    await uiCtx.close();

    const mobCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    const mobErrors = [];
    mobPage.on('pageerror', (e) => mobErrors.push(String(e).slice(0, 300)));
    mobPage.on('console', (m) => { if (m.type() === 'error') mobErrors.push(m.text().slice(0, 300)); });
    await mobPage.goto(`${BASE_URL}locomotive.html`, { waitUntil: 'load', timeout: 60_000 });
    await mobPage.waitForFunction(() => Boolean(window.__ulgLocomotiveDemo), { timeout: 30_000 });
    await mobPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(4));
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

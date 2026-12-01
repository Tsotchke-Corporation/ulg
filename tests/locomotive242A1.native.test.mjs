import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG SNCF 242 A 1 Steam Locomotive (André Chapelon, 1946)
// (`tests/locomotive242A1.native.test.mjs`):
//   1. Nominal 20 bar coal combustion -> boiling water -> 400 C superheated steam -> 3-cyl compound power (>3,000 ihp)
//      + GPU structural material telemetry (Copper firebox temp, Nickel-Steel hoop stress, Bronze bearings)
//   2. Star Spec Coal-Starvation & Regulator-Shutoff Physics Proof:
//      - Closing regulator drops indicated power to 0 and train decelerates under real Davis drag!
//      - Cutting stoker & damper starves coal oxidation, cooling firebox & dropping boiler pressure!
//   3. Wet-Rail Adhesion Limit & Sanding Proof:
//      - Wet rails (mu=0.115) under full Regulator + 70% cut-off induces real wheel slip (>15%)!
//      - Enabling Sanding increases Coulomb rail adhesion kN immediately!
//   4. Live `locomotive.html` Desktop across Cutaway Day, Blaisy-Bas Max Power + Material Overlay,
//      French Night Run (Lights-Out), Exterior 0% Cutaway + Wet-Rail Sparks, Paper Light Theme,
//      PeerCompute Fidelity Scaling, and Mobile 390x844 (0 px overflow, 0 clipped) + `canvas.toDataURL()` capture!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_LOCO_SHOT_DIR || '';

test('ULG SNCF 242 A 1 Steam Locomotive native Vulkan proof: coal->steam GPU invariants + live locomotive.html', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan locomotive proof',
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

      const { createLocomotive242A1SessionWebGpu } = await import('/src/runtime/steam/locomotive242A1Gpu.js');

      // 1. Express Cruise (Paris-Lyon Rapide 20 bar, burning coal -> 400 C superheat -> 3-cyl compound)
      const cruise = createLocomotive242A1SessionWebGpu(device, {
        particleCount: 8192, materialElementCount: 2048,
        regulatorFrac: 0.85, hpCutoffFrac: 0.48, lpCutoffFrac: 0.56,
        coalStokerFrac: 0.95, damperFrac: 0.92, injectorFrac: 0.50,
        initialBoilerBar: 19.8, initialFireboxTempK: 1620, initialSpeedKmh: 110
      });
      let cruiseTel;
      for (let i = 0; i < 16; i += 1) {
        cruiseTel = await cruise.step({ substeps: 4, dtS: 0.12, readTelemetry: i === 15 });
      }
      const speedBeforeCoast = cruiseTel.speedKmh;
      // Shut off regulator & starve coal + air damper -> power must hit 0, train must decelerate, firebox must cool!
      cruise.setRuntimeParams({ regulatorFrac: 0.0, coalStokerFrac: 0.0, damperFrac: 0.0 });
      let coastTel;
      for (let i = 0; i < 24; i += 1) {
        coastTel = await cruise.step({ substeps: 4, dtS: 0.25, readTelemetry: i === 23 });
      }
      cruise.dispose();

      // 2. Wet-Rail Adhesion Wheel-Slip & Sanding Grip Proof
      const slipSess = createLocomotive242A1SessionWebGpu(device, {
        particleCount: 4096, materialElementCount: 1024,
        regulatorFrac: 1.0, hpCutoffFrac: 0.72, lpCutoffFrac: 0.72,
        wetRails: true, sandingEnabled: false, startingValveOpen: true,
        initialBoilerBar: 20.0, initialSpeedKmh: 20.0
      });
      let slipTel;
      for (let i = 0; i < 8; i += 1) {
        slipTel = await slipSess.step({ substeps: 2, dtS: 0.08, readTelemetry: i === 7 });
      }
      const adhNoSand = slipTel.railAdhesionKN;
      slipSess.setRuntimeParams({ sandingEnabled: true });
      const sandTel = await slipSess.step({ substeps: 2, dtS: 0.08, readTelemetry: true });
      slipSess.dispose();

      // 3. Low-Water Crown Sheet Overheat Proof (All-Materials Copper Firebox solver!)
      const drySess = createLocomotive242A1SessionWebGpu(device, {
        particleCount: 4096, materialElementCount: 2048,
        coalStokerFrac: 1.1, damperFrac: 1.0, injectorFrac: 0.0,
        initialBoilerBar: 19.5, initialFireboxTempK: 1750, initialWaterLevelFrac: 0.08
      });
      let dryTel;
      for (let i = 0; i < 20; i += 1) {
        dryTel = await drySess.step({ substeps: 4, dtS: 0.18, readTelemetry: i === 19 });
      }
      drySess.dispose();

      return {
        status: 'ok',
        gpuErrors,
        cruiseTel,
        speedBeforeCoast,
        coastTel,
        slipTel,
        adhNoSand,
        sandTel,
        dryTel
      };
    });

    assert.equal(gpuProof.status, 'ok', 'WebGPU Vulkan adapter must be available');
    assert.deepEqual(gpuProof.gpuErrors, [], `Zero GPU validation errors: ${gpuProof.gpuErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Zero page errors: ${pageErrors.join(' | ')}`);

    // Assertions: Express Cruise
    assert.ok(gpuProof.cruiseTel.boilerPressureGaugeBar > 16.0, `Boiler must sustain pressure > 16 bar, got ${gpuProof.cruiseTel.boilerPressureGaugeBar}`);
    assert.ok(gpuProof.cruiseTel.indicatedHP > 3000, `Chapelon 3-cyl compound must deliver > 3,000 ihp, got ${gpuProof.cruiseTel.indicatedHP}`);
    assert.ok(gpuProof.cruiseTel.wheelAngleRad > 1.0 && gpuProof.cruiseTel.distanceKm > 0.02, 'Driving wheels & distance must advance');
    assert.ok(gpuProof.cruiseTel.gpuMaxCopperFireboxK > 480, `GPU Copper firebox must heat above 480 K, got ${gpuProof.cruiseTel.gpuMaxCopperFireboxK}`);
    assert.ok(gpuProof.cruiseTel.gpuPeakHoopStressNorm > 0.12, `GPU Nickel-Steel boiler hoop stress must be active, got ${gpuProof.cruiseTel.gpuPeakHoopStressNorm}`);

    // Assertions: Star Spec Shutoff & Coal Starvation
    assert.equal(gpuProof.coastTel.indicatedHP, 0, 'Closed regulator must yield 0 ihp');
    assert.ok(gpuProof.coastTel.speedKmh < gpuProof.speedBeforeCoast, `Train must slow under real Davis resistance (${gpuProof.speedBeforeCoast} -> ${gpuProof.coastTel.speedKmh})`);
    assert.ok(gpuProof.coastTel.fireboxTempK < gpuProof.cruiseTel.fireboxTempK - 80, `Starving coal & damper must cool firebox (${gpuProof.cruiseTel.fireboxTempK} -> ${gpuProof.coastTel.fireboxTempK})`);

    // Assertions: Wet-Rail Slip & Sanding
    assert.ok(gpuProof.slipTel.wheelSlipRatio > 0.15, `Wet rail full throttle must induce wheel slip > 15%, got ${gpuProof.slipTel.wheelSlipRatio}`);
    assert.ok(gpuProof.sandTel.railAdhesionKN > gpuProof.adhNoSand + 35, `Sanding must increase rail adhesion (${gpuProof.adhNoSand} -> ${gpuProof.sandTel.railAdhesionKN} kN)`);

    // Assertions: Low-Water Copper Crown Sheet Overheat
    assert.equal(gpuProof.dryTel.crownSheetOverheat, true, 'Dry crown sheet must flag overheat');
    assert.ok(gpuProof.dryTel.gpuMaxCopperFireboxK > gpuProof.cruiseTel.gpuMaxCopperFireboxK + 80,
      `Dry Copper crown sheet must overheat sharply on GPU (${gpuProof.cruiseTel.gpuMaxCopperFireboxK} -> ${gpuProof.dryTel.gpuMaxCopperFireboxK} K)`);

    await ctx.close();

    // ---- Part 2: Live `locomotive.html` Visual & Interactive Workstation Proof ----
    const uiCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const uiPage = await uiCtx.newPage();
    const uiErrors = [];
    uiPage.on('pageerror', (e) => uiErrors.push(String(e).slice(0, 300)));

    await uiPage.goto(`${BASE_URL}locomotive.html`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgLocomotiveDemo), { timeout: 30_000 });
    await uiPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(12));
    await uiPage.waitForTimeout(450);

    const captureShot = async (name) => {
      if (!SHOT_DIR) return;
      await uiPage.screenshot({ path: path.join(SHOT_DIR, name) });
      const cUrl = await uiPage.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__ulgLocomotiveDemo.capturePng()))));
      if (cUrl && cUrl.includes(',')) {
        fs.writeFileSync(path.join(SHOT_DIR, `canvas-${name}`), Buffer.from(cUrl.split(',')[1], 'base64'));
      }
    };

    const c1 = await uiPage.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__ulgLocomotiveDemo.capturePng()))));
    await captureShot('01-loco-rapide-cutaway.png');
    await uiPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(12));
    await uiPage.waitForTimeout(350);
    const c2 = await uiPage.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__ulgLocomotiveDemo.capturePng()))));
    assert.notEqual(c1, c2, 'Locomotive WebGPU canvas must visibly advance as wheels spin & coal/steam flow');

    // Shot 2: Blaisy-Bas 8‰ Mountain Climb (5,000+ ihp) + All-Materials Thermal/Hoop-Stress Overlay ON!
    await uiPage.evaluate(async () => {
      window.__ulgLocomotiveDemo.setPreset('blaisy-bas-climb');
      window.__ulgLocomotiveDemo.setMaterialOverlay(true);
      await window.__ulgLocomotiveDemo.stepOnce(14);
    });
    await uiPage.waitForTimeout(400);
    await captureShot('02-loco-blaisy-bas-5500ihp.png');

    // Shot 3: Lights-Out French Night Run! (Coal Firebox Radiance + Twin Golden Headlamps!)
    await uiPage.evaluate(async () => {
      window.__ulgLocomotiveDemo.setMaterialOverlay(false);
      window.__ulgLocomotiveDemo.setMainLights(false);
      await window.__ulgLocomotiveDemo.stepOnce(12);
    });
    await uiPage.waitForTimeout(400);
    await captureShot('03-loco-night-run.png');

    // Shot 4: Exterior 0% Cutaway Full Vert Châtillon Livery + Wet-Rail Wheel-Slip Sparks!
    await uiPage.evaluate(async () => {
      window.__ulgLocomotiveDemo.setMainLights(true);
      window.__ulgLocomotiveDemo.setPreset('wet-rail-wheelslip');
      window.__ulgLocomotiveDemo.setCutaway(0.0);
      await window.__ulgLocomotiveDemo.stepOnce(16);
    });
    await uiPage.waitForTimeout(400);
    await captureShot('04-loco-exterior-slip.png');

    // Verify PeerCompute Fidelity Scale switcher live
    const fidState = await uiPage.evaluate(() => {
      const ws = window.__ulgLocomotiveDemo.setFidelityScale('workstation');
      const st = window.__ulgLocomotiveDemo.getState();
      return { ws, partCount: st.telemetry.particleCount, elemCount: st.telemetry.materialElementCount };
    });
    assert.ok(fidState.partCount >= 32768 && fidState.elemCount >= 12288,
      `Workstation fidelity must scale particles & material elements, got ${JSON.stringify(fidState)}`);

    // Shot 5: Paper Light Theme (`?theme=paper`)
    await uiPage.goto(`${BASE_URL}locomotive.html?theme=paper`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgLocomotiveDemo), { timeout: 30_000 });
    await uiPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(10));
    await uiPage.waitForTimeout(400);
    const stPaper = await uiPage.evaluate(() => window.__ulgLocomotiveDemo.getState());
    assert.equal(stPaper.lightMode, true, 'Paper Light Theme must activate cleanly');
    await captureShot('05-loco-paper-light.png');
    assert.equal(uiErrors.length, 0, `UI errors: ${uiErrors.join(' | ')}`);
    await uiCtx.close();

    // Shot 6: Mobile 390x844 Layout Audit (0 px overflow, 0 clipped header controls)
    const mobCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    const mobErrors = [];
    mobPage.on('pageerror', (e) => mobErrors.push(String(e).slice(0, 300)));
    await mobPage.goto(`${BASE_URL}locomotive.html`, { waitUntil: 'load', timeout: 60_000 });
    await mobPage.waitForFunction(() => Boolean(window.__ulgLocomotiveDemo), { timeout: 30_000 });
    await mobPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(10));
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
    if (SHOT_DIR) {
      await mobPage.screenshot({ path: path.join(SHOT_DIR, '06-loco-mobile-390x844.png') });
      const mUrl = await mobPage.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__ulgLocomotiveDemo.capturePng()))));
      if (mUrl && mUrl.includes(',')) {
        fs.writeFileSync(path.join(SHOT_DIR, 'canvas-06-loco-mobile-390x844.png'), Buffer.from(mUrl.split(',')[1], 'base64'));
      }
    }
    assert.equal(mobErrors.length, 0, `Mobile errors: ${mobErrors.join(' | ')}`);
    await mobCtx.close();
  } finally {
    await browser.close();
  }
});

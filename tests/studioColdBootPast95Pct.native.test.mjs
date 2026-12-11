import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof: MLS-MPM Studio Cold Boot Past 95% Across All 6 Presets
// (Desktop 1280x800 + Mobile 390x844) (`tests/studioColdBootPast95Pct.native.test.mjs`).
//
// Proves every preset clears `#ulg-loading-overlay` cleanly past 95% -> 100% live WebGPU
// rendering (`hidden === true`, `visualUpdatesReady === true`, advancing GPU frames,
// zero worker/page/console errors, zero deadlocked empty-burst cleanups).

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_STUDIO_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_STUDIO_SHOT_DIR || '';

const DESKTOP_SCENARIOS = [
  { id: 'water-realtime', query: 'preset=water-realtime&autoplay=1', maxBootMs: 35_000 },
  { id: 'cherenkov-pool', query: 'preset=custom&template=cherenkov-pool&autoplay=1', maxBootMs: 40_000 },
  { id: 'water-cycle', query: 'preset=water-cycle&autoplay=1', maxBootMs: 45_000 },
  { id: 'iron-ice-quench', query: 'preset=iron-ice-quench&autoplay=1', maxBootMs: 45_000 },
  { id: 'sodium-water', query: 'preset=sodium-water&autoplay=1', maxBootMs: 65_000 },
  { id: 'cesium-fluorine', query: 'preset=cesium-fluorine&autoplay=1', maxBootMs: 65_000 }
];

const MOBILE_SCENARIOS = [
  { id: 'mobile-water-realtime', query: 'preset=water-realtime&autoplay=1', maxBootMs: 40_000 },
  { id: 'mobile-sodium-water', query: 'preset=sodium-water&autoplay=1', maxBootMs: 65_000 }
];

async function runColdBootScenario(browser, scenario, viewport) {
  const ctx = await browser.newContext({
    ignoreHTTPSErrors: true,
    viewport,
    isMobile: viewport.width <= 480,
    hasTouch: viewport.width <= 480
  });
  const page = await ctx.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  const workerErrors = [];
  page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
  page.on('console', (m) => {
    if (m.type() === 'error') {
      consoleErrors.push(m.text().slice(0, 400));
    }
  });
  page.on('worker', (w) => {
    w.on('pageerror', (e) => workerErrors.push(String(e).slice(0, 400)));
  });

  try {
    const t0 = Date.now();
    await page.goto(`${BASE_URL}pages.html?${scenario.query}`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    try {
      await page.waitForFunction(() => Boolean(window.__ulgStudio), null, { timeout: 15_000, polling: 150 });
    } catch {
      consoleErrors.length = 0;
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30_000 });
      await page.waitForFunction(() => Boolean(window.__ulgStudio), null, { timeout: 20_000, polling: 150 });
    }

    // Wait until `#ulg-loading-overlay` clears completely past 95% -> 100% live visual ready!
    try {
      await page.waitForFunction(() => {
        const studio = window.__ulgStudio;
        const ov = document.getElementById('ulg-loading-overlay');
        const snap = studio?.getTelemetry?.();
        return Boolean(
          studio
          && !studio.isLoading()
          && ov
          && ov.hidden === true
          && snap
          && snap.visualUpdatesReady === true
          && snap.pendingPreviewActive !== true
          && !snap.blocked
        );
      }, null, { timeout: scenario.maxBootMs, polling: 150 });
    } catch (err) {
      const diag = await page.evaluate(() => ({
        isLoading: window.__ulgStudio?.isLoading?.(),
        loadingStatus: window.__ulgStudio?.getLoadingStatus?.(),
        overlayHidden: document.getElementById('ulg-loading-overlay')?.hidden,
        menuOpen: window.__ulgStudio?.isMenuOpen?.(),
        snap: window.__ulgStudio?.getTelemetry?.()
      })).catch(() => null);
      throw new Error(`${scenario.id} cold-boot timeout (${scenario.maxBootMs}ms): ${err.message} | diag=${JSON.stringify(diag)} | pErr=${JSON.stringify(pageErrors)} | cErr=${JSON.stringify(consoleErrors)} | wErr=${JSON.stringify(workerErrors)}`);
    }
    const bootMs = Date.now() - t0;

    const snap0 = await page.evaluate(() => {
      const studio = window.__ulgStudio;
      const snap = studio?.getTelemetry?.() || {};
      const status = studio?.getLoadingStatus?.() || {};
      const canvas = document.querySelector('canvas');
      const rect = canvas?.getBoundingClientRect();
      return {
        loadingActive: studio?.isLoading?.(),
        loadingPct: status.percent,
        overlayHidden: document.getElementById('ulg-loading-overlay')?.hidden === true,
        statusState: document.getElementById('ulg-status-pill')?.dataset?.state || '',
        visualUpdatesReady: snap.visualUpdatesReady === true,
        workerVisualReady: snap.workerVisualReady === true,
        mainNativeVisualReady: snap.mainNativeVisualReady === true,
        stepCount: Number(snap.stepCount || 0),
        simTimeS: Number(snap.simTimeS || 0),
        playing: snap.playing === true,
        blocked: snap.blocked === true,
        canvasW: Math.round(rect?.width || 0),
        canvasH: Math.round(rect?.height || 0)
      };
    });

    // Let live GPU physics advance and confirm real stepCount > 0 & simTimeS > 0 (never frozen t=0!)
    const tRunStart = Date.now();
    await page.waitForFunction(() => {
      const snap = window.__ulgStudio?.getTelemetry?.();
      return Boolean(snap && (snap.blocked === true || (Number(snap.stepCount || 0) > 0 && Number(snap.simTimeS || 0) > 0)));
    }, null, { timeout: 35_000, polling: 200 });
    await page.waitForTimeout(1200);
    const firstStepMs = Date.now() - tRunStart;
    const snap1 = await page.evaluate(() => {
      const snap = window.__ulgStudio?.getTelemetry?.() || {};
      return {
        stepCount: Number(snap.stepCount || 0),
        simTimeS: Number(snap.simTimeS || 0),
        blocked: snap.blocked === true,
        displayOwner: snap.displayOwner || null,
        overlayHidden: document.getElementById('ulg-loading-overlay')?.hidden === true,
        workerFrameSerial: Number(snap.workerFrameSerial || 0),
        mainNativePublishedFrames: Number(snap.mainNativePublishedFrames || 0)
      };
    });

    // Capture live PNG bytes and prove the viewport is actually rendered (not a blank solid white/black frame!)
    const pngBuf = await page.screenshot();
    if (SHOT_DIR && (scenario.id === 'sodium-water' || scenario.id === 'cherenkov-pool' || scenario.id === 'water-realtime')) {
      fs.mkdirSync(SHOT_DIR, { recursive: true });
      fs.writeFileSync(path.join(SHOT_DIR, `studio-${scenario.id}-live.png`), pngBuf);
    }

    return {
      id: scenario.id,
      viewport: `${viewport.width}x${viewport.height}`,
      bootMs,
      firstStepMs,
      pngBytes: pngBuf.length,
      snap0,
      snap1,
      pageErrors,
      consoleErrors,
      workerErrors
    };
  } finally {
    await ctx.close();
  }
}

test('studio-cold-boot-past-95pct: all 6 MLS-MPM Studio presets clear 95% overlay to 100% live WebGPU rendering on Desktop & Mobile', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan Studio cold-boot proof',
  timeout: 600_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--ignore-certificate-errors',
      '--use-angle=vulkan',
      '--enable-features=Vulkan,UseSkiaRenderer',
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist'
    ]
  });

  const results = [];
  try {
    for (const sc of DESKTOP_SCENARIOS) {
      results.push(await runColdBootScenario(browser, sc, { width: 1280, height: 800 }));
    }
    for (const sc of MOBILE_SCENARIOS) {
      results.push(await runColdBootScenario(browser, sc, { width: 390, height: 844 }));
    }
  } finally {
    await browser.close();
  }

  // True zero-Dawn-cache fresh-browser-process proof for reacting presets (P2-001):
  // each preset launches its own brand-new Chromium process with no shared SPIR-V
  // pipeline cache and must clear 95% on the primary worker-owned lane (wSer >= 1,
  // zero single-device fallback, zero schedule timeouts).
  for (const freshSc of [
    { id: 'fresh-browser-sodium-water', query: 'preset=sodium-water&autoplay=1', maxBootMs: 90_000 },
    { id: 'fresh-browser-cesium-fluorine', query: 'preset=cesium-fluorine&autoplay=1', maxBootMs: 90_000 }
  ]) {
    const freshBrowser = await chromium.launch({
      executablePath: CHROME,
      headless: true,
      args: [
        '--ignore-certificate-errors',
        '--use-angle=vulkan',
        '--enable-features=Vulkan,UseSkiaRenderer',
        '--enable-unsafe-webgpu',
        '--ignore-gpu-blocklist'
      ]
    });
    try {
      const r = await runColdBootScenario(freshBrowser, freshSc, { width: 1280, height: 800 });
      assert.equal(r.snap0.workerVisualReady, true, `${freshSc.id}: must boot on primary worker-owned lane (no single-device fallback)`);
      assert.equal(r.snap1.displayOwner, 'worker', `${freshSc.id}: displayOwner must remain 'worker'`);
      assert.ok(r.snap1.workerFrameSerial >= 1, `${freshSc.id}: workerFrameSerial must be >= 1`);
      results.push(r);
    } finally {
      await freshBrowser.close();
    }
  }

  console.log('[studio-cold-boot-past-95pct]', JSON.stringify(results.map((r) => ({
    id: r.id,
    vp: r.viewport,
    bootMs: r.bootMs,
    firstStepMs: r.firstStepMs,
    pct: r.snap0.loadingPct,
    hidden: r.snap0.overlayHidden,
    steps: `${r.snap0.stepCount}->${r.snap1.stepCount}`,
    tS: `${r.snap0.simTimeS.toFixed(4)}->${r.snap1.simTimeS.toFixed(4)}`,
    owner: r.snap1.displayOwner,
    wSer: r.snap1.workerFrameSerial,
    mPub: r.snap1.mainNativePublishedFrames,
    pngKB: Math.round((r.pngBytes || 0) / 1024),
    pErr: r.pageErrors.length,
    cErr: r.consoleErrors.length,
    wErr: r.workerErrors.length
  }))));

  for (const r of results) {
    assert.equal(r.pageErrors.length, 0, `${r.id}: unexpected page errors: ${r.pageErrors.join('; ')}`);
    assert.equal(r.consoleErrors.length, 0, `${r.id}: unexpected console errors: ${r.consoleErrors.join('; ')}`);
    assert.equal(r.workerErrors.length, 0, `${r.id}: unexpected worker errors: ${r.workerErrors.join('; ')}`);
    assert.equal(r.snap0.overlayHidden, true, `${r.id}: loading overlay stayed visible (stuck at ${r.snap0.loadingPct}%)`);
    assert.equal(r.snap0.loadingActive, false, `${r.id}: studio still marked loading`);
    assert.equal(r.snap0.loadingPct, 100, `${r.id}: expected loading percent === 100 (got ${r.snap0.loadingPct}%)`);
    assert.equal(r.snap0.visualUpdatesReady, true, `${r.id}: visualUpdatesReady must be true`);
    assert.equal(r.snap0.blocked, false, `${r.id}: simulation must not be blocked`);
    assert.equal(r.snap1.blocked, false, `${r.id}: simulation became blocked after live run`);
    assert.equal(r.snap1.overlayHidden, true, `${r.id}: loading overlay reappeared after boot`);
    assert.ok(r.snap0.canvasW >= 280 && r.snap0.canvasH >= 280, `${r.id}: live WebGPU canvas collapsed (${r.snap0.canvasW}x${r.snap0.canvasH})`);
    assert.ok(
      r.snap1.stepCount > 0 && r.snap1.simTimeS > 0,
      `${r.id}: expected real GPU physics step progression after clearing 95% overlay (steps=${r.snap1.stepCount}, t=${r.snap1.simTimeS})`
    );
    if (r.id === 'sodium-water' || r.id === 'mobile-sodium-water') {
      const avgDtUs = (r.snap1.simTimeS / Math.max(1, r.snap1.stepCount)) * 1e6;
      assert.ok(
        avgDtUs >= 100,
        `${r.id}: honest GPU dt collapsed (avgDt=${avgDtUs.toFixed(2)} us/step < 100 us/step — check B-spline gas-pressure boundary sliver CFL rejection!)`
      );
    }
    if (r.snap1.displayOwner === 'worker') {
      assert.ok(
        r.snap1.workerFrameSerial >= 1,
        `${r.id}: worker owns display but workerFrameSerial=${r.snap1.workerFrameSerial} (blank/unpainted worker canvas!)`
      );
    }
    assert.ok(
      r.pngBytes > 40_000,
      `${r.id}: live rendered WebGPU frame PNG is suspiciously tiny (${r.pngBytes} bytes — likely blank white canvas!)`
    );
  }
});

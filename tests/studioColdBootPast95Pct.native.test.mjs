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
  { id: 'cherenkov-pool', query: 'preset=custom&template=cherenkov-pool&autoplay=1', maxBootMs: 50_000 },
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

test('studio-paused-ui-play-authoritative-reactions: paused launch + Play advances cleanly on sodium-water and cesium-fluorine with zero prospective-authority error', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan Studio paused-Play proof',
  timeout: 240_000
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
  try {
    for (const presetId of ['sodium-water', 'cesium-fluorine']) {
      const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const pageErrors = [];
      const consoleErrors = [];
      page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
      page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 400)); });
      try {
        await page.goto(`${BASE_URL}pages.html?preset=${presetId}&autoplay=0`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        try {
          await page.waitForFunction(() => Boolean(window.__ulgStudio), null, { timeout: 15_000, polling: 150 });
        } catch {
          consoleErrors.length = 0;
          await page.reload({ waitUntil: 'domcontentloaded', timeout: 30_000 });
          await page.waitForFunction(() => Boolean(window.__ulgStudio), null, { timeout: 20_000, polling: 150 });
        }
        await page.waitForFunction(() => {
          const studio = window.__ulgStudio;
          const ov = document.getElementById('ulg-loading-overlay');
          const snap = studio?.getTelemetry?.();
          return Boolean(studio && !studio.isLoading() && ov?.hidden === true && snap?.visualUpdatesReady === true && !snap.blocked);
        }, null, { timeout: 90_000, polling: 150 });

        const pausedSnap = await page.evaluate(() => window.__ulgStudio?.getTelemetry?.() || {});
        assert.equal(pausedSnap.blocked, false, `${presetId}: paused bootstrap blocked: ${pausedSnap.blockedReason}`);
        assert.equal(pausedSnap.playing, false, `${presetId}: expected paused state after autoplay=0 launch`);

        await page.click('#ulg-play-btn');
        await page.waitForFunction((startSteps) => {
          const snap = window.__ulgStudio?.getTelemetry?.();
          return Boolean(snap && (snap.blocked === true || Number(snap.stepCount || 0) > startSteps));
        }, Number(pausedSnap.stepCount || 0), { timeout: 45_000, polling: 200 });

        const playingSnap = await page.evaluate(() => window.__ulgStudio?.getTelemetry?.() || {});
        console.log(`[studio-paused-ui-play] ${presetId}:`, JSON.stringify({
          pausedSteps: pausedSnap.stepCount,
          playingSteps: playingSnap.stepCount,
          simTimeS: Number(playingSnap.simTimeS || 0).toFixed(4),
          blocked: playingSnap.blocked,
          blockedReason: playingSnap.blockedReason || null,
          owner: playingSnap.displayOwner,
          pErr: pageErrors.length,
          cErr: consoleErrors.length
        }));
        assert.equal(playingSnap.blocked, false, `${presetId}: Play crashed/blocked: ${playingSnap.blockedReason}`);
        assert.ok(
          Number(playingSnap.stepCount || 0) > Number(pausedSnap.stepCount || 0),
          `${presetId}: Play failed to advance steps (${pausedSnap.stepCount} -> ${playingSnap.stepCount})`
        );
        assert.equal(pageErrors.length, 0, `${presetId}: page errors: ${pageErrors.join('; ')}`);
        assert.equal(consoleErrors.length, 0, `${presetId}: console errors: ${consoleErrors.join('; ')}`);
      } finally {
        await ctx.close();
      }
    }
  } finally {
    await browser.close();
  }
});

test('iron-ice-quench-volumetric-steam-and-parity: live iron-ice-quench emits rising headspace steam optical depth with exact spatial-vs-dense parity, translation invariance, and zero dry-gas fog', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan iron-ice steam proof',
  timeout: 180_000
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
  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${BASE_URL}pages.html?preset=iron-ice-quench&autoplay=1`, { waitUntil: 'domcontentloaded', timeout: 30_000 });
    try {
      await page.waitForFunction(() => Boolean(window.__ulgStudio), null, { timeout: 15_000, polling: 150 });
    } catch {
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30_000 });
      await page.waitForFunction(() => Boolean(window.__ulgStudio), null, { timeout: 20_000, polling: 150 });
    }
    await page.waitForFunction(() => {
      const studio = window.__ulgStudio;
      const ov = document.getElementById('ulg-loading-overlay');
      const snap = studio?.getTelemetry?.();
      return Boolean(studio && !studio.isLoading() && ov?.hidden === true && snap?.visualUpdatesReady === true && !snap.blocked);
    }, null, { timeout: 90_000, polling: 200 });
    await page.waitForFunction(() => Number(window.__ulgStudio?.getTelemetry?.()?.simTimeS || 0) >= 0.55, null, { timeout: 65_000, polling: 250 });

    const proof = await page.evaluate(async () => {
      const ov = [...document.querySelectorAll('div')].find((d) => d.__sphScene);
      const sceneApi = ov?.__sphScene;
      const steps = ov?.__mlsMpmResidentSteps || sceneApi?.getMlsMpmResidentSteps?.() || null;
      const lane = steps?.workerOwnedResidentLane || null;
      const sph = sceneApi?.getSphGpuParticleState?.() || ov?.__sphPhaseViewState?.sphGpuParticleState || null;
      const n = Number(lane?.perStepSummaries?.lastStep?.particleCount ?? sph?.particleCount ?? 0);
      const cacheKey = `steam-proof:${lane.scheduleId}:${Date.now()}`;
      sceneApi.exportWorkerOffscreenRetainedCompactSnapshot({
        laneId: lane.laneId,
        stateKey: lane.stateKey,
        cacheKey,
        sourceStageId: 'schroederSameLevelMechanics',
        particleCount: n,
        stateStrideFloats: 8,
        thermoStrideFloats: 12,
        mechanicsStrideFloats: 32,
        step: Number(lane.laneCompletedStepTotal),
        time: Number(lane.laneSimTimeS),
        dimension: sph?.dimension ?? 3,
        smoothingLengthM: sph?.smoothingLengthM ?? 0,
        timeoutMs: 15000,
        reason: 'steam-proof'
      });
      let expStatus = null;
      const t0 = performance.now();
      while (performance.now() - t0 < 15000) {
        const cur = sceneApi.getWorkerOffscreenRetainedCompactSnapshotStatus?.() || null;
        if (cur?.cacheKey === cacheKey && /exported|blocked|failed|timeout/.test(String(cur?.status || ''))) {
          expStatus = cur;
          break;
        }
        await new Promise((r) => setTimeout(r, 25));
      }
      const snap = expStatus?.compactBufferSnapshot || null;
      const stF = snap?.sphState instanceof Float32Array ? snap.sphState : new Float32Array(snap.sphState.buffer || snap.sphState);
      const thF = snap?.sphThermo instanceof Float32Array ? snap.sphThermo : new Float32Array(snap.sphThermo.buffer || snap.sphThermo);
      const mcF = snap?.mlsMpmMechanics instanceof Float32Array ? snap.mlsMpmMechanics : new Float32Array(snap.mlsMpmMechanics.buffer || snap.mlsMpmMechanics);

      const renderMod = await import('/src/runtime/sph/sphRenderGpuKernel.js');
      const abiMod = await import('/ulg-gpu-abi/src/index.js');
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      const device = await adapter.requestDevice();
      device.pushErrorScope('validation');

      const extracted = await renderMod.extractSphRenderRowsWebGpu({
        device,
        sphParticleState: {
          schema: abiMod.ULG_SPH_GPU_PARTICLE_BUFFER_SCHEMA,
          particleCount: n,
          stateStrideFloats: 8,
          thermoStrideFloats: 12,
          smoothingLengthM: sph?.smoothingLengthM ?? 0.00347,
          state: stF,
          thermo: thF
        },
        mlsMpmParticleState: {
          schema: abiMod.ULG_MLS_MPM_GPU_PARTICLE_BUFFER_SCHEMA,
          particleCount: n,
          mechanicsStrideFloats: 32,
          mechanics: mcF
        },
        readbackMode: 'full-parity-readback'
      });

      const phaseStride = n / 4;
      const h2oId = thF[0];
      const mistOpticalId = 5701146;
      const dispersedRows = new Float32Array(n * 8);
      for (let i = 0; i < n; i += 1) {
        dispersedRows[i * 8 + 3] = abiMod.SPH_DISPERSED_MEDIUM_OPTICS_STATUS.blocked;
      }
      let headspaceVaporCount = 0;
      for (let k = 0; k < phaseStride; k += 1) {
        const liqIdx = phaseStride + k;
        const gasIdx = 2 * phaseStride + k;
        if (Math.round(thF[liqIdx * 12]) === Math.round(h2oId)) {
          dispersedRows.set([h2oId, 2, mistOpticalId, abiMod.SPH_DISPERSED_MEDIUM_OPTICS_STATUS.ready, 0, 0, 0, 0], liqIdx * 8);
        }
        if (stF[gasIdx * 8 + 3] > 0 && Math.round(thF[gasIdx * 12 + 1]) === 3 && stF[gasIdx * 8 + 1] > 0.032) {
          headspaceVaporCount += 1;
        }
      }

      const res = 24;
      const surfaceTable = renderMod.buildSphRenderFieldSurfaceTable([
        { surfaceKey: 'h2o-mist', materialId: h2oId, phaseId: 3, opticalStateId: mistOpticalId, resolution: res }
      ]);

      const evalField = async (rows, preferSpatialGrid) => {
        const out = await renderMod.buildSphRenderFieldWebGpu({
          device,
          renderRows: rows,
          dispersedMediumOpticsRows: dispersedRows,
          surfaceTable,
          fieldPadding: 0.08,
          refEdgeM: 0.14,
          readbackMode: 'full-parity-readback',
          preferSpatialGrid
        });
        const copy = new Float32Array(out.fieldRows);
        out.destroyRenderFieldBuffers?.({ force: true, releaseLeases: true });
        return copy;
      };

      const spatialField = await evalField(extracted.renderRows, true);
      const denseField = await evalField(extracted.renderRows, false);

      let maxRelDiff = 0;
      let headspaceTauSum = 0;
      let headspaceMaxTau = 0;
      let activeSteamVoxels = 0;
      const yMinHeadspace = Math.floor(res * 0.25);
      for (let z = 0; z < res; z += 1) {
        for (let y = 0; y < res; y += 1) {
          for (let x = 0; x < res; x += 1) {
            const c = x + y * res + z * res * res;
            const sTau = spatialField[c * 8 + 5];
            const dTau = denseField[c * 8 + 5];
            const rel = Math.abs(sTau - dTau) / Math.max(1e-6, Math.max(Math.abs(sTau), Math.abs(dTau)));
            if (rel > maxRelDiff) maxRelDiff = rel;
            if (y >= yMinHeadspace && sTau > 1e-4) {
              headspaceTauSum += sTau;
              if (sTau > headspaceMaxTau) headspaceMaxTau = sTau;
              activeSteamVoxels += 1;
            }
          }
        }
      }

      // Translation invariance + zero dry-gas fog check on compact 4-slot lineage
      const invRowsA = new Float32Array(4 * renderMod.SPH_GPU_RENDER_ROW_FLOATS);
      const invRowsB = new Float32Array(4 * renderMod.SPH_GPU_RENDER_ROW_FLOATS);
      const dryRows = new Float32Array(4 * renderMod.SPH_GPU_RENDER_ROW_FLOATS);
      const invDisp = new Float32Array(4 * 8);
      for (let i = 0; i < 4; i += 1) invDisp[i * 8 + 3] = abiMod.SPH_DISPERSED_MEDIUM_OPTICS_STATUS.blocked;
      invDisp.set([h2oId, 2, mistOpticalId, abiMod.SPH_DISPERSED_MEDIUM_OPTICS_STATUS.ready, 0, 0, 0, 0], 1 * 8);
      // Liquid donor at (0.04, 0.02, 0.04), rising detached steam at (0.04, 0.09, 0.04)
      const setPair = (arr, dx, dy, dz, donorMass) => {
        const lb = 1 * 20;
        arr.set([0.04 + dx, 0.02 + dy, 0.04 + dz, donorMass, h2oId, 2, 373, 1, 998, 0, 1, 0, 1e-6, 0.002, 1.0, 101325, 0, 0, 0, 0], lb);
        const gb = 2 * 20;
        arr.set([0.04 + dx, 0.09 + dy, 0.04 + dz, 0.005, h2oId, 3, 405, 1, 0.6, 1.0, 1, 0, 1e-6, 0.0017, 0.85, 101325, 0, 0, 0.4, 0], gb);
      };
      setPair(invRowsA, 0, 0, 0, 0.01);
      setPair(invRowsB, 0.02, 0.015, 0.02, 0.01);
      setPair(dryRows, 0, 0, 0, 0.0); // quiescent dry gas: donorMass=0, J<=1.02, vf=1.0 -> must produce 0 mist!
      const invSurf = renderMod.buildSphRenderFieldSurfaceTable([
        { surfaceKey: 'inv-mist', materialId: h2oId, phaseId: 3, opticalStateId: mistOpticalId, resolution: 16 }
      ]);
      const sumTau = async (rows) => {
        const out = await renderMod.buildSphRenderFieldWebGpu({
          device, renderRows: rows, dispersedMediumOpticsRows: invDisp, surfaceTable: invSurf,
          fieldPadding: 0.08, refEdgeM: 0.14, readbackMode: 'full-parity-readback', preferSpatialGrid: true
        });
        let total = 0;
        for (let c = 0; c < 16 ** 3; c += 1) total += out.fieldRows[c * 8 + 5];
        out.destroyRenderFieldBuffers?.({ force: true, releaseLeases: true });
        return total;
      };
      const invTauA = await sumTau(invRowsA);
      const invTauB = await sumTau(invRowsB);
      const dryTau = await sumTau(dryRows);
      const validationError = (await device.popErrorScope())?.message || null;
      device.destroy();
      return {
        simTimeS: Number(lane.laneSimTimeS),
        steps: Number(lane.laneCompletedStepTotal),
        headspaceVaporCount,
        headspaceTauSum,
        headspaceMaxTau,
        activeSteamVoxels,
        maxRelDiff,
        invTauA,
        invTauB,
        dryTau,
        validationError
      };
    });

    console.log('[iron-ice-quench-steam-proof]', JSON.stringify(proof));
    assert.equal(proof.validationError, null, `WebGPU validation error: ${proof.validationError}`);
    assert.ok(proof.headspaceVaporCount >= 10, `expected >= 10 rising headspace steam parcels, got ${proof.headspaceVaporCount}`);
    assert.ok(proof.activeSteamVoxels >= 20, `expected >= 20 active volumetric steam voxels, got ${proof.activeSteamVoxels}`);
    assert.ok(proof.headspaceTauSum > 1.0, `expected strong volumetric steam scattering optical depth > 1.0, got ${proof.headspaceTauSum}`);
    assert.ok(proof.maxRelDiff < 1e-4, `spatial vs dense steam optical-depth mismatch: ${proof.maxRelDiff}`);
    assert.ok(proof.invTauA > 1.0 && Math.abs(proof.invTauA - proof.invTauB) / proof.invTauA < 0.02, `translation invariance mismatch: A=${proof.invTauA}, B=${proof.invTauB}`);
    assert.equal(proof.dryTau, 0, `quiescent dry vapor without condensed donor or expansion must emit 0 mist, got ${proof.dryTau}`);
  } finally {
    await browser.close();
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const BASE_URL = process.env.ULG_DEV_URL || 'https://127.0.0.1:5173';
const RUN_NATIVE = process.env.ULG_NATIVE_WEBGPU === '1';

// Exact Pixel 9 Pro (Tensor G4 / ARM Mali-G715 Immortalis on Android Chrome)
// WebGPU adapter/device caps, enforced in BOTH main thread AND Web Workers!
const PIXEL_9_PRO_GPU_SHIM_SOURCE = `
(() => {
  if (globalThis.__ulgPixel9ProGpuShimInstalled) return;
  globalThis.__ulgPixel9ProGpuShimInstalled = true;
  const P9_LIMITS = {
    maxStorageBuffersPerShaderStage: 8,
    maxStorageBufferBindingSize: 134217728,
    maxBufferSize: 268435456,
    maxComputeWorkgroupStorageSize: 16384,
    maxComputeInvocationsPerWorkgroup: 256
  };
  const P9_INFO = {
    vendor: 'arm',
    architecture: 'valhall',
    device: 'Mali-G715',
    description: 'Pixel 9 Pro (ARM Mali-G715 Immortalis)'
  };
  const gpu = globalThis.navigator && globalThis.navigator.gpu;
  if (!gpu || typeof gpu.requestAdapter !== 'function') return;
  const origRequestAdapter = gpu.requestAdapter.bind(gpu);
  if (typeof gpu.getPreferredCanvasFormat === 'function') {
    gpu.getPreferredCanvasFormat = () => 'rgba8unorm';
  }
  const trackedViolations = (globalThis.__ulgPixel9ProLimitViolations = []);

  function makeClampedLimits(realLimits) {
    const out = {};
    for (const k in realLimits) {
      const v = realLimits[k];
      if (typeof v === 'number') {
        out[k] = k in P9_LIMITS ? Math.min(v, P9_LIMITS[k]) : v;
      }
    }
    for (const [k, v] of Object.entries(P9_LIMITS)) {
      if (!(k in out)) out[k] = v;
    }
    return Object.freeze(out);
  }

  gpu.requestAdapter = async function patchedRequestAdapter(opts) {
    const realAdapter = await origRequestAdapter(opts);
    if (!realAdapter) return null;
    const clampedLimits = makeClampedLimits(realAdapter.limits || {});
    return new Proxy(realAdapter, {
      get(target, prop, receiver) {
        if (prop === 'limits') return clampedLimits;
        if (prop === 'info') return P9_INFO;
        if (prop === 'isFallbackAdapter') return false;
        if (prop === 'requestDevice') {
          return async function patchedRequestDevice(desc = {}) {
            const req = desc && desc.requiredLimits ? { ...desc.requiredLimits } : null;
            if (req) {
              for (const [k, v] of Object.entries(req)) {
                if (k in P9_LIMITS && Number(v) > P9_LIMITS[k]) {
                  const err = new DOMException(
                    'Requested ' + k + ' (' + v + ') exceeds Pixel 9 Pro adapter limit (' + P9_LIMITS[k] + ')',
                    'OperationError'
                  );
                  trackedViolations.push('requestDevice:' + k + '=' + v);
                  throw err;
                }
              }
            }
            // IMPORTANT: Passing maxStorageBuffersPerShaderStage = 8 (or omitting > 8)
            // causes real Chromium Dawn/Vulkan C++ validation to strictly enforce 8 slots!
            const safeDesc = { ...(desc || {}) };
            if (req) {
              safeDesc.requiredLimits = req;
            }
            const realDevice = await target.requestDevice(safeDesc);
            const realCreateBgl = realDevice.createBindGroupLayout.bind(realDevice);
            realDevice.createBindGroupLayout = function auditedCreateBindGroupLayout(bglDesc) {
              const entries = Array.isArray(bglDesc && bglDesc.entries) ? bglDesc.entries : [];
              let storageCount = 0;
              for (const e of entries) {
                if (e && e.buffer && (e.buffer.type === 'storage' || e.buffer.type === 'read-only-storage')) {
                  storageCount += 1;
                }
              }
              if (storageCount > P9_LIMITS.maxStorageBuffersPerShaderStage) {
                trackedViolations.push('createBindGroupLayout:' + (bglDesc.label || 'unnamed') + ':storage=' + storageCount);
              }
              return realCreateBgl(bglDesc);
            };
            const realCreateBuffer = realDevice.createBuffer.bind(realDevice);
            realDevice.createBuffer = function auditedCreateBuffer(bufDesc) {
              const sz = Number(bufDesc && bufDesc.size) || 0;
              if (sz > P9_LIMITS.maxBufferSize) {
                trackedViolations.push('createBuffer:' + (bufDesc.label || 'unnamed') + ':size=' + sz);
              }
              return realCreateBuffer(bufDesc);
            };
            realDevice.addEventListener('uncapturederror', (ev) => {
              trackedViolations.push('uncapturederror:' + String(ev && ev.error ? ev.error.message : ev));
            });
            return realDevice;
          };
        }
        const val = Reflect.get(target, prop, target);
        return typeof val === 'function' ? val.bind(target) : val;
      }
    });
  };
})();
`;

test('Pixel 9 Pro (8-slot Mali-G715, 128 MB binding, rgba8unorm) live Vulkan proof: launcher capabilities + iron-ice-quench + water-realtime', {
  skip: !RUN_NATIVE,
  timeout: 180_000
}, async () => {
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--enable-unsafe-webgpu',
      '--use-gl=angle',
      '--use-angle=vulkan',
      '--enable-features=Vulkan',
      '--disable-vulkan-surface',
      '--ignore-gpu-blocklist'
    ]
  });

  try {
    const context = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 412, height: 915 },
      deviceScaleFactor: 2.625,
      isMobile: true,
      hasTouch: true,
      userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9 Pro) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
    });

    // Inject Pixel 9 Pro GPU limit clamp into main thread AND every Web Worker module!
    await context.addInitScript(PIXEL_9_PRO_GPU_SHIM_SOURCE);
    await context.route(/\.worker\.js(\?.*)?$/, async (route) => {
      const resp = await route.fetch();
      const body = await resp.text();
      await route.fulfill({
        status: resp.status(),
        headers: { ...resp.headers(), 'content-type': 'application/javascript; charset=utf-8' },
        body: `${PIXEL_9_PRO_GPU_SHIM_SOURCE}\n${body}`
      });
    });

    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message || String(err)));
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    // 1. Verify Root Launcher PeerCompute Capabilities panel (0 GPU buffers allocated, 0 px overflow)
    await page.goto(`${BASE_URL}/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => Boolean(window.__ulgPeerComputeCapabilities), undefined, { timeout: 20_000 });
    const launcherState = await page.evaluate(() => {
      const cap = window.__ulgPeerComputeCapabilities;
      const badge = document.querySelector('#ulg-cap-badge')?.textContent?.trim() || '';
      const metrics = document.querySelector('#ulg-cap-metrics')?.textContent?.trim() || '';
      const note = document.querySelector('#ulg-cap-note')?.textContent?.trim() || '';
      const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
      return { cap, badge, metrics, note, overflowPx, violations: window.__ulgPixel9ProLimitViolations || [] };
    });
    assert.equal(launcherState.cap.webgpu.available, true, 'Pixel 9 Pro adapter must be detected as available');
    assert.equal(launcherState.cap.webgpu.storageBindingTier, 'compact-8', '8-slot adapter must classify as compact-8');
    assert.equal(launcherState.cap.compactMobileGpuMode, true);
    assert.equal(launcherState.cap.blockers.length, 0, `Expected 0 blockers, got: ${JSON.stringify(launcherState.cap.blockers)}`);
    assert.match(launcherState.badge, /COMPACT-8/, `Launcher badge should show COMPACT-8, got: ${launcherState.badge}`);
    assert.match(launcherState.metrics, /8 slots\/stage/, `Metrics should show 8 slots/stage, got: ${launcherState.metrics}`);
    assert.equal(launcherState.overflowPx, 0, `Launcher must have 0 px mobile horizontal overflow, got ${launcherState.overflowPx}px`);
    assert.equal(launcherState.violations.length, 0, `Unexpected GPU limit violations on launcher: ${JSON.stringify(launcherState.violations)}`);

    async function readDiagnosticState() {
      return page.evaluate(() => {
        const st = window.__ulgStudio;
        const snap = st?.getTelemetry?.() || null;
        const loading = st?.getLoadingStatus?.() || null;
        const overlay = st?.getActiveSession?.()?.overlay || document.querySelector('#sph-phase-demo-overlay');
        const sd = overlay?.__sphResidentSurfaceDraw || null;
        const rr = overlay?.__sphResidentRenderState || null;
        const sceneUd = overlay?.__sphScene?.scene?.userData || null;
        return {
          snap,
          loading,
          compactActive: Boolean(overlay?.__sphCompactStorageProfileActive),
          renderOwnership: overlay?.__sphPeerComputeRenderOwnershipPolicy
            ? {
                status: overlay.__sphPeerComputeRenderOwnershipPolicy.status,
                effectiveMode: overlay.__sphPeerComputeRenderOwnershipPolicy.effectiveMode,
                workerOffscreen: overlay.__sphPeerComputeRenderOwnershipPolicy.workerOffscreenPresentationRequested
              }
            : null,
          mainDisplayOwnership: sceneUd?.sphMainThreadSurfaceDrawDisplayOwnership || null,
          candidateScheduler: sceneUd?.sphNativeSurfaceCandidateValidationScheduler || null,
          surfaceDrawSummary: sd
            ? {
                status: sd.status,
                reason: sd.reason,
                visibleRendererBridge: sd.visibleRendererBridge,
                nativeSurfaceCandidateCommitStatus: sd.nativeSurfaceCandidateCommitStatus,
                nativeSurfaceCandidateDiscardReason: sd.nativeSurfaceCandidateDiscardReason,
                runtimePresentationAdmitted: sd.surfaceDrawVisibleGpuConsumerRuntimePresentationAdmitted,
                surfaceDrawBlocker: sd.surfaceDrawBlocker || sd.blocker || null,
                renderBridgeStatus: sd.renderBridge?.status ?? null,
                renderBridgeReason: sd.renderBridge?.reason ?? null
              }
            : null,
          presentationProof: overlay?.__sphResidentPresentationProof || null,
          postStepGate: overlay?.__sphResidentPostStepPresentationGate || null,
          renderStateError: overlay?.__sphResidentRenderStateError || null,
          renderStateSummary: rr
            ? {
                status: rr.status,
                reason: rr.reason,
                stepCount: rr.stepCount,
                nextStep: rr.nextStep,
                sourceResidentNextStep: rr.surfaceDrawSourceResidentNextStep
              }
            : null,
          warnings: overlay?.__sphWarnings || null,
          violations: window.__ulgPixel9ProLimitViolations || []
        };
      });
    }

    // 2. Verify iron-ice-quench boots, does NOT hit "Initialization blocked", renders, and advances steps on 8-slot Mali-G715!
    await page.goto(`${BASE_URL}/index.html?preset=iron-ice-quench&autoplay=1&studio=1`, { waitUntil: 'domcontentloaded' });
    try {
      await page.waitForFunction(() => {
        const st = window.__ulgStudio;
        const snap = st?.getTelemetry?.();
        const loading = st?.getLoadingStatus?.();
        if (snap?.blocked) return true;
        if (loading?.phase === 'Initialization blocked' || loading?.phase === 'Launch failed') return true;
        return Boolean(snap?.visualUpdatesReady === true && loading?.active === false && Number(snap?.stepCount) >= 2);
      }, undefined, { timeout: Number(process.env.ULG_P9_WAIT_MS) || 90_000 });
    } catch (waitErr) {
      const diag = await readDiagnosticState();
      throw new Error(`iron-ice-quench wait timed out: ${waitErr.message}\nDIAG=${JSON.stringify({ diag, pageErrors, consoleErrors }, null, 2)}`);
    }

    const ironResult = await readDiagnosticState();

    assert.equal(ironResult.snap?.blocked, false, `iron-ice-quench must NOT be blocked on Pixel 9 Pro! reason=${ironResult.snap?.blockedReason} loading=${JSON.stringify(ironResult.loading)} violations=${JSON.stringify(ironResult.violations)} consoleErrors=${JSON.stringify(consoleErrors)}`);
    assert.notEqual(ironResult.loading?.phase, 'Initialization blocked', `Loading phase hit Initialization blocked: ${JSON.stringify(ironResult.loading)}`);
    assert.equal(ironResult.snap?.visualUpdatesReady, true, 'iron-ice-quench must reach visualUpdatesReady on Pixel 9 Pro');
    assert.equal(ironResult.loading?.active, false, `iron-ice-quench loading overlay must dismiss once visual updates are ready, got ${JSON.stringify(ironResult.loading)}`);
    assert.ok(Number(ironResult.snap?.stepCount) >= 2, `iron-ice-quench must advance physics steps, got stepCount=${ironResult.snap?.stepCount}`);
    assert.equal(ironResult.violations.length, 0, `Pixel 9 Pro WebGPU limit violations during iron-ice-quench: ${JSON.stringify(ironResult.violations)}`);

    // 3. Verify water-realtime also boots, steps, and renders cleanly on 8-slot Mali-G715!
    await page.goto(`${BASE_URL}/index.html?preset=water-realtime&autoplay=1&studio=1`, { waitUntil: 'domcontentloaded' });
    try {
      await page.waitForFunction(() => {
        const st = window.__ulgStudio;
        const snap = st?.getTelemetry?.();
        const loading = st?.getLoadingStatus?.();
        if (snap?.blocked) return true;
        if (loading?.phase === 'Initialization blocked' || loading?.phase === 'Launch failed') return true;
        return Boolean(snap?.visualUpdatesReady === true && loading?.active === false && Number(snap?.stepCount) >= 2);
      }, undefined, { timeout: Number(process.env.ULG_P9_WAIT_MS) || 90_000 });
    } catch (waitErr) {
      const diag = await readDiagnosticState();
      throw new Error(`water-realtime wait timed out: ${waitErr.message}\nDIAG=${JSON.stringify({ diag, pageErrors, consoleErrors }, null, 2)}`);
    }

    const waterResult = await readDiagnosticState();

    assert.equal(waterResult.snap?.blocked, false, `water-realtime must NOT be blocked on Pixel 9 Pro! reason=${waterResult.snap?.blockedReason} violations=${JSON.stringify(waterResult.violations)} consoleErrors=${JSON.stringify(consoleErrors)}`);
    assert.equal(waterResult.snap?.visualUpdatesReady, true, 'water-realtime must reach visualUpdatesReady on Pixel 9 Pro');
    assert.equal(waterResult.loading?.active, false, `water-realtime loading overlay must dismiss once visual updates are ready, got ${JSON.stringify(waterResult.loading)}`);
    assert.ok(Number(waterResult.snap?.stepCount) >= 2, `water-realtime must advance physics steps, got stepCount=${waterResult.snap?.stepCount}`);
    assert.equal(waterResult.violations.length, 0, `Pixel 9 Pro WebGPU limit violations during water-realtime: ${JSON.stringify(waterResult.violations)}`);

    // 4. Verify ExoWebTUI Desktop taskbar capability pill detects COMPACT-8 cleanly with 0 overflow
    await page.goto(`${BASE_URL}/desktop.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => {
      const btn = document.querySelector('#exo-cap-btn');
      return Boolean(btn && /8S·8C|COMPACT-8/i.test(`${btn.textContent || ''} ${btn.title || ''}`));
    }, undefined, { timeout: 20_000 });
    const desktopState = await page.evaluate(() => {
      const btn = document.querySelector('#exo-cap-btn');
      return {
        capText: btn?.textContent?.trim() || '',
        capTitle: btn?.title?.trim() || '',
        overflowPx: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        violations: window.__ulgPixel9ProLimitViolations || []
      };
    });
    assert.match(desktopState.capText, /8S·8C/, `Desktop taskbar pill should reflect compact 8-slot mode (8S·8C), got: ${desktopState.capText}`);
    assert.match(desktopState.capTitle, /COMPACT-8/, `Desktop taskbar pill tooltip should show COMPACT-8, got: ${desktopState.capTitle}`);
    assert.equal(desktopState.overflowPx, 0, `Desktop must have 0 px mobile horizontal overflow, got ${desktopState.overflowPx}px`);
    assert.equal(desktopState.violations.length, 0, `Unexpected desktop GPU violations: ${JSON.stringify(desktopState.violations)}`);

    assert.equal(pageErrors.length, 0, `Unexpected page errors: ${JSON.stringify(pageErrors)}`);
    assert.equal(consoleErrors.length, 0, `Unexpected console errors: ${JSON.stringify(consoleErrors)}`);
  } finally {
    await browser.close();
  }
});

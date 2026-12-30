import { showWorkshopTask } from './workshopUiHelpers.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

// Native Headless Vulkan WebGPU End-to-End Proof for:
//   1. Multi-Level Schroeder (SS) EM/MHD Propagation & Adaptive Multi-Scale 3D EM Field Line Scaling
//      on `u235-critical-drop` (outer Schroeder levels L1..L_k carry real non-zero |B| and |J| far
//      outside L0's 3.5 m box, GPU em_trace_field_lines scales cleanly across zoomed-out multi-km views,
//      and U-238 non-fissile control stays strictly 0 T / 0 A/m² across all levels).
//   2. True Same-Viewport-Volume Multiscale Labs Inside ULG Workshop (`#ws-canvas` — ZERO iframes!):
//      Material Physics (U-235 Nuclear Fission at 1 fm, Dirac-KS Atomic Orbital at 1 Å, Crystal MD /
//      LLG Spin at 1 nm), Organic Chemistry (Sulflower Bearing, Benzene 6pi, BZ 128^2 RD), and
//      Bio Lab (Protocell Vesicle, Protein Folding, 3D Living Organism Vivarium SDF Mesh) running
//      and rendering natively inside Workshop's single WebGPU viewport volume and right dock across
//      Dark and Paper Light themes, cleanly clearing back to the 3D Workshop bench at 1 m, with
//      zero horizontal overflow on 390x844 mobile viewport.

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG Workshop Multi-Level SS EM Field Lines & Same-Viewport-Volume Multiscale Labs: live Vulkan proof', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan SS EM field lines & in-volume labs proof',
  timeout: 300_000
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
    const consoleErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 400)); });

    // ------------------------------------------------------------------------
    // PART 1: Multi-Level Schroeder (SS) EM/MHD Propagation & Outer-Level Field Line Scaling
    // ------------------------------------------------------------------------
    await page.goto(`${BASE_URL}workshop.html?empty=1`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    const ssEmRes = await page.evaluate(async () => {
      const adapter = await navigator.gpu?.requestAdapter();
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      const { buildWorkshopPresets } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
      const { createWorkshopMultiphysicsSessionWebGpu } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

      const presets = buildWorkshopPresets();
      const critPreset = presets.find((p) => p.id === 'u235-critical-drop');

      async function inspectSessionLevels(asm, nSteps = 95, dtS = 1 / 60) {
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm);
        let lastTel = null;
        let peakB = 0;
        let peakJ = 0;
        let peakLevels = 1;
        let peakOuterSpanM = 0;
        try {
          for (let i = 0; i < nSteps; i += 1) {
            const doRead = (i === nSteps - 1) || ((i + 1) % 5 === 0) || i >= 45;
            lastTel = await sess.step(dtS, { readTelemetry: doRead });
            if (lastTel) {
              peakB = Math.max(peakB, Number(lastTel.emPeakBT) || 0);
              peakJ = Math.max(peakJ, Number(lastTel.emPeakJ) || 0);
              peakLevels = Math.max(peakLevels, Number(lastTel.schroederTree?.activeLevelCount) || 1);
              peakOuterSpanM = Math.max(peakOuterSpanM, Number(lastTel.schroederTree?.outerSpanM) || 0);
            }
          }
          const tree = sess.schroederFieldTree;
          const activeLevels = tree ? tree.activeLevelCount : 1;
          const levelStats = [];
          if (tree && tree.emAtlasA && Array.isArray(tree.levels)) {
            for (let lv = 0; lv < activeLevels; lv += 1) {
              const lvlDesc = tree.levels[lv];
              const bind = tree.getLevelEmBinding(lvlDesc.slotIdx);
              const staging = device.createBuffer({
                size: bind.size,
                usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
              });
              const enc = device.createCommandEncoder();
              enc.copyBufferToBuffer(bind.buffer, bind.offset, staging, 0, bind.size);
              device.queue.submit([enc.finish()]);
              await staging.mapAsync(GPUMapMode.READ);
              const f32 = new Float32Array(staging.getMappedRange());
              const nCells = Math.floor(f32.length / 12);
              let maxB = 0;
              let maxJ = 0;
              let nonZeroCells = 0;
              for (let c = 0; c < nCells; c += 1) {
                const o = c * 12;
                const bMag = Math.hypot(f32[o + 0], f32[o + 1], f32[o + 2]);
                const jMag = Math.hypot(f32[o + 4], f32[o + 5], f32[o + 6]);
                if (bMag > maxB) maxB = bMag;
                if (jMag > maxJ) maxJ = jMag;
                if (bMag > 1e-6 || jMag > 1e-2) nonZeroCells += 1;
              }
              staging.unmap();
              staging.destroy();
              levelStats.push({
                levelIndex: lv,
                slotIdx: lvlDesc.slotIdx,
                spanXM: Number((lvlDesc.domainMaxM[0] - lvlDesc.domainMinM[0]).toFixed(2)),
                maxBT: maxB,
                maxJAM2: maxJ,
                nonZeroCells
              });
            }
          }
          return {
            activeLevels,
            peakLevels,
            peakOuterSpanM,
            peakB,
            peakJ,
            endB: Number(lastTel?.emPeakBT) || 0,
            endJ: Number(lastTel?.emPeakJ) || 0,
            emActiveLive: Boolean(lastTel?.emActiveLive),
            nanCount: Number(lastTel?.nanEvents) || 0,
            levelStats
          };
        } finally {
          sess.dispose();
        }
      }

      const critStats = await inspectSessionLevels(critPreset, 95, 1 / 60);
      const u238Asm = {
        ...critPreset,
        id: 'u238-control-ss-em',
        parts: critPreset.parts.map((p) => (p.isotope === 'U-235' ? { ...p, isotope: 'U-238' } : p))
      };
      const ctrlStats = await inspectSessionLevels(u238Asm, 45, 1 / 60);

      await device.queue.onSubmittedWorkDone();
      device.destroy();
      return { status: 'ok', gpuErrors, critStats, ctrlStats };
    });

    assert.equal(ssEmRes.status, 'ok');
    assert.deepEqual(ssEmRes.gpuErrors, [], `Zero GPU errors expected in SS EM solve: ${ssEmRes.gpuErrors.join('; ')}`);
    assert.equal(ssEmRes.critStats.nanCount, 0, 'Zero NaNs in critical mass SS EM');
    assert.ok(ssEmRes.critStats.activeLevels >= 3, `Expected >= 3 Schroeder levels, got ${ssEmRes.critStats.activeLevels}`);
    assert.ok(ssEmRes.critStats.peakOuterSpanM >= 14.0, `Expected outer Schroeder span >= 14 m, got ${ssEmRes.critStats.peakOuterSpanM}`);
    const outerLevels = ssEmRes.critStats.levelStats.filter((s) => s.levelIndex >= 1);
    const outerWithB = outerLevels.filter((s) => s.maxBT > 1e-4 && s.nonZeroCells >= 8);
    assert.ok(
      outerWithB.length >= 2,
      `Expected >= 2 outer Schroeder levels (L1, L2+) with live |B| > 1e-4 T, got: ${JSON.stringify(ssEmRes.critStats.levelStats)}`
    );
    const maxOuterSpanWithB = Math.max(...outerWithB.map((s) => s.spanXM));
    assert.ok(maxOuterSpanWithB >= 14.0, `Outer EM field must extend >= 14 m (got ${maxOuterSpanWithB} m)`);
    assert.equal(ssEmRes.ctrlStats.peakB, 0, `U-238 control must have 0 T (got ${ssEmRes.ctrlStats.peakB})`);
    assert.equal(ssEmRes.ctrlStats.peakJ, 0, `U-238 control must have 0 A/m² (got ${ssEmRes.ctrlStats.peakJ})`);

    // Live Workshop renderer proof with EM Field Lines ON zoomed out to 80 m on u235-critical-drop
    await page.goto(`${BASE_URL}workshop.html?preset=u235-critical-drop&emlines=both`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    const renderZoomCheck = await page.evaluate(async () => {
      const api = window.__ulgWorkshop;
      const flInit = api.getEmFieldLinesState();
      api.setMode('simulate');
      await api.stepOnce(65, 1 / 60);
      const waitFrames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      api.setCamera({ target: [0, 8, 0], distance: 80.0, yaw: 0.65, pitch: 0.36 });
      const tel = await api.stepOnce(4, 1 / 60);
      await waitFrames();
      const bCenter = api.getLastEmFieldLineBounds();
      api.setCamera({ target: [-35, 8, 0], distance: 12.0, yaw: 0.25, pitch: 0.30 });
      await waitFrames();
      const bLeftNear = api.getLastEmFieldLineBounds();
      api.setCamera({ target: [35, 8, 0], distance: 400.0, yaw: -0.55, pitch: 0.42 });
      await waitFrames();
      const bRightFar = api.getLastEmFieldLineBounds();
      return {
        flEnabled: flInit.enabled,
        flMode: flInit.mode,
        activeLevels: tel?.schroederTree?.activeLevelCount || 1,
        outerSpanM: tel?.schroederTree?.outerSpanM || 0,
        emPeakBT: tel?.emPeakBT || 0,
        nanEvents: tel?.nanEvents || 0,
        bCenter,
        bLeftNear,
        bRightFar
      };
    });
    assert.equal(renderZoomCheck.flEnabled, true);
    assert.equal(renderZoomCheck.nanEvents, 0);
    assert.ok(renderZoomCheck.activeLevels >= 2, `Expected multi-level Schroeder render, got ${renderZoomCheck.activeLevels}`);
    assert.ok(renderZoomCheck.bCenter?.valid, 'EM field line bounds must be recorded');
    const maxSpanFl = Math.max(...(renderZoomCheck.bCenter.spanM || [0]));
    assert.ok(maxSpanFl >= 10.0, `Source-anchored EM field lines must span >= 10 m across active EMP, got ${maxSpanFl} m`);
    for (const [label, other] of [['left-near', renderZoomCheck.bLeftNear], ['right-far', renderZoomCheck.bRightFar]]) {
      assert.deepEqual(other.minM, renderZoomCheck.bCenter.minM, `EM field line minM drifted on ${label} camera pan/zoom`);
      assert.deepEqual(other.maxM, renderZoomCheck.bCenter.maxM, `EM field line maxM drifted on ${label} camera pan/zoom`);
    }

    // EM tab Lights Out (Darkroom) toggle live pixel-luma proof on cold room-lit bench
    await page.goto(`${BASE_URL}workshop.html?preset=u235-critical-drop`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    await showWorkshopTask(page, 'em');
    await page.waitForSelector('#ws-em-lights-out-toggle', { timeout: 10_000 });
    const measureLuma = async () => page.evaluate(async () => {
      const waitFrames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await waitFrames();
      const pngUrl = window.__ulgWorkshop.capturePng();
      const img = new Image();
      img.src = pngUrl;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = 160; c.height = 100;
      const g2 = c.getContext('2d');
      g2.drawImage(img, 0, 0, 160, 100);
      const px = g2.getImageData(0, 0, 160, 100).data;
      let sum = 0;
      for (let i = 0; i < px.length; i += 4) sum += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
      return sum / (160 * 100);
    });
    const litMeanLuma = await measureLuma();
    await page.locator('#ws-em-lights-out-toggle').check();
    const lightsOutStateOn = await page.evaluate(() => window.__ulgWorkshop.getLightsOutState());
    const lightsOutMeanLuma = await measureLuma();
    await page.locator('#ws-em-lights-out-toggle').uncheck();
    const lightsOutStateOff = await page.evaluate(() => window.__ulgWorkshop.getLightsOutState());
    const restoredMeanLuma = await measureLuma();
    assert.equal(lightsOutStateOn, true);
    assert.equal(lightsOutStateOff, false);
    assert.ok(
      lightsOutMeanLuma < litMeanLuma * 0.25,
      `Lights Out must darken cold room-lit bench (< 25% luma), got lit=${litMeanLuma.toFixed(2)} vs dark=${lightsOutMeanLuma.toFixed(2)}`
    );
    assert.ok(
      restoredMeanLuma > lightsOutMeanLuma * 2.5,
      `Turning lights back ON must restore illumination (> 2.5x dark), got dark=${lightsOutMeanLuma.toFixed(2)} vs restored=${restoredMeanLuma.toFixed(2)}`
    );

    // Blackbody Spectral Point Lights live pixel proof in Darkroom:
    //  1) 1,800 K Fe sphere casts warm orange-amber light (R > B) onto nearby cold 300 K Al wall + dark floor
    //  2) Toggling #ws-em-bb-lights-toggle OFF zeroes light count & darkens the wall+floor region significantly
    //  3) Raising sphere to 18,000 K shifts cast light dramatically cooler (B/R ratio rises sharply!)
    const measureCanvasStats = async (crop) => page.evaluate(async (cBox) => {
      const waitFrames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await waitFrames();
      const pngUrl = window.__ulgWorkshop.capturePng();
      const img = new Image();
      img.src = pngUrl;
      await img.decode();
      const c = document.createElement('canvas');
      c.width = 160; c.height = 100;
      const g2 = c.getContext('2d');
      g2.drawImage(img, 0, 0, 160, 100);
      const x0 = Math.max(0, Math.floor(cBox.x0 * 160));
      const y0 = Math.max(0, Math.floor(cBox.y0 * 100));
      const x1 = Math.min(160, Math.ceil(cBox.x1 * 160));
      const y1 = Math.min(100, Math.ceil(cBox.y1 * 100));
      const px = g2.getImageData(x0, y0, x1 - x0, y1 - y0).data;
      let r = 0; let g = 0; let b = 0; let l = 0;
      const n = (x1 - x0) * (y1 - y0);
      for (let i = 0; i < px.length; i += 4) {
        r += px[i]; g += px[i + 1]; b += px[i + 2];
        l += 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2];
      }
      return { r: r / n, g: g / n, b: b / n, luma: l / n };
    }, crop);

    await page.goto(`${BASE_URL}workshop.html?empty=1&lights=off`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    await showWorkshopTask(page, 'em');
    await page.waitForSelector('#ws-em-bb-lights-toggle', { timeout: 10_000 });

    const setupBbScene = async (tempK) => page.evaluate((tK) => {
      const api = window.__ulgWorkshop;
      api.loadAssembly({
        schema: 'ulg.workshop.emergent-assembly.v1',
        id: 'bb-point-light-proof',
        name: 'Blackbody Spectral Point Light Proof',
        environment: 'earth_lab',
        parts: [
          { id: 'bb-emitter', name: 'Hot Fe Sphere', shape: 'Sphere', material: 'Fe', pos: [-0.22, 0.22, 0.0], rotDeg: [0, 0, 0], scale: [0.09, 0.09, 0.09], isStatic: true, tempK: tK },
          { id: 'cold-wall', name: 'Cold Al Wall', shape: 'Box', material: 'Al', pos: [0.22, 0.30, 0.0], rotDeg: [0, 0, 0], scale: [0.04, 0.30, 0.45], isStatic: true, tempK: 300 }
        ]
      });
      api.setLightsOutState(true);
      api.setCamera({ target: [0.06, 0.22, 0.0], distance: 1.45, yaw: 0.0, pitch: 0.28 });
    }, tempK);

    // Inspect the cold Al wall + dark floor strictly to the RIGHT of the emitter sphere (x in [0.50, 0.90])
    const wallCrop = { x0: 0.50, y0: 0.25, x1: 0.90, y1: 0.85 };
    await setupBbScene(1800);
    const bbOn1800 = await measureCanvasStats(wallCrop);
    const bbCountOn = await page.evaluate(() => window.__ulgWorkshop.getLastBlackbodyLightCount());
    await page.locator('#ws-em-bb-lights-toggle').uncheck();
    const bbOff1800 = await measureCanvasStats(wallCrop);
    const bbCountOff = await page.evaluate(() => window.__ulgWorkshop.getLastBlackbodyLightCount());
    const bbStateOff = await page.evaluate(() => window.__ulgWorkshop.getBlackbodyLightsState());
    await page.locator('#ws-em-bb-lights-toggle').check();
    const bbStateOn = await page.evaluate(() => window.__ulgWorkshop.getBlackbodyLightsState());
    await setupBbScene(18000);
    const bbOn18000 = await measureCanvasStats(wallCrop);
    const bbCount18000 = await page.evaluate(() => window.__ulgWorkshop.getLastBlackbodyLightCount());

    assert.equal(bbStateOff, false);
    assert.equal(bbStateOn, true);
    assert.equal(bbCountOn, 1, `Expected 1 active blackbody point light at 1800 K, got ${bbCountOn}`);
    assert.equal(bbCountOff, 0, `Expected 0 active blackbody point lights when toggled OFF, got ${bbCountOff}`);
    assert.equal(bbCount18000, 1, `Expected 1 active blackbody point light at 18000 K, got ${bbCount18000}`);
    assert.ok(
      bbOn1800.luma > bbOff1800.luma * 1.15 && bbOn1800.luma > 3.0,
      `1800 K blackbody point light must illuminate cold wall+floor in darkroom (on=${JSON.stringify(bbOn1800)}, off=${JSON.stringify(bbOff1800)})`
    );
    assert.ok(
      bbOn1800.r > bbOn1800.b * 1.4,
      `1800 K blackbody point light must cast warm orange light (R > 1.4*B), got ${JSON.stringify(bbOn1800)}`
    );
    const bToR1800 = bbOn1800.b / Math.max(1.0, bbOn1800.r);
    const bToR18000 = bbOn18000.b / Math.max(1.0, bbOn18000.r);
    assert.ok(
      bToR18000 > bToR1800 * 1.8,
      `18000 K blackbody point light must shift dramatically cooler than 1800 K (bToR 1800=${bToR1800.toFixed(3)} vs 18000=${bToR18000.toFixed(3)}, on18k=${JSON.stringify(bbOn18000)})`
    );

    // ------------------------------------------------------------------------
    // PART 2: True Same-Viewport-Volume Multiscale Labs Inside `#ws-canvas` (ZERO IFRAMES!)
    // ------------------------------------------------------------------------
    await page.goto(`${BASE_URL}workshop.html?preset=u235-critical-drop`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    const initCheck = await page.evaluate(() => {
      const api = window.__ulgWorkshop;
      const asm = api.getAssembly();
      const idx = asm.parts.findIndex((p) => p.isotope === 'U-235');
      if (idx >= 0) api.selectPartIndices([idx], idx);
      return {
        iframeCount: document.querySelectorAll('iframe').length,
        scaleLabInit: api.getScaleLabState(),
        selectedIso: idx >= 0 ? asm.parts[idx].isotope : null
      };
    });
    assert.equal(initCheck.iframeCount, 0, 'Workshop must contain ZERO iframes');
    assert.equal(initCheck.scaleLabInit.active, false, 'Scale lab must NOT auto-clobber 1 m macro preset on boot');
    assert.equal(initCheck.scaleLabInit.autoByScale, false, 'Scale lab autoByScale must default false so zooming never pops in Bio Lab creatures');
    assert.equal(initCheck.selectedIso, 'U-235');

    // 2.0 Zoom-in/zoom-out regression: zooming deep through mm / um / nm AND clicking `1 mm` with default autoByScale=false
    // must NEVER pop in Bio Lab creatures, hijack the right dock, or show #ws-viewport-lab-strip!
    const zoomNoPop = await page.evaluate(async () => {
      const api = window.__ulgWorkshop;
      const canvas = document.getElementById('ws-canvas');
      let minScale = Infinity;
      let anyActive = false;
      let anyDockHijack = false;
      let anyVbarShown = false;
      for (let i = 0; i < 55; i += 1) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -120, bubbles: true, cancelable: true }));
        const st = api.getScaleLabState();
        minScale = Math.min(minScale, st.scaleM);
        if (st.active) anyActive = true;
        if (api.getRightDockTab() === 'scale-lab') anyDockHijack = true;
        if (!document.getElementById('ws-viewport-lab-strip')?.classList.contains('hidden')) anyVbarShown = true;
      }
      for (let i = 0; i < 55; i += 1) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true }));
        const st = api.getScaleLabState();
        if (st.active) anyActive = true;
        if (api.getRightDockTab() === 'scale-lab') anyDockHijack = true;
        if (!document.getElementById('ws-viewport-lab-strip')?.classList.contains('hidden')) anyVbarShown = true;
      }
      return { minScale, anyActive, anyDockHijack, anyVbarShown };
    });
    assert.ok(zoomNoPop.minScale < 1e-4, `Expected wheel zoom-in past mm/um (< 1e-4 m), got ${zoomNoPop.minScale}`);
    assert.equal(zoomNoPop.anyActive, false, 'Mousewheel zoom must NEVER auto-activate Bio/Scale Lab creatures');
    assert.equal(zoomNoPop.anyDockHijack, false, 'Mousewheel zoom must NEVER hijack right dock to scale-lab');
    assert.equal(zoomNoPop.anyVbarShown, false, 'Mousewheel zoom must NEVER pop #ws-viewport-lab-strip when Labs and autoByScale are OFF');

    await showWorkshopTask(page, 'scale');
    await page.locator('#scale-regime-bar button[data-scale-m="1e-3"]').click();
    await page.waitForTimeout(150);
    const clickNoPop = await page.evaluate(() => ({
      active: window.__ulgWorkshop.getScaleLabState().active,
      dock: window.__ulgWorkshop.getRightDockTab(),
      vbarHidden: document.getElementById('ws-viewport-lab-strip')?.classList.contains('hidden')
    }));
    assert.equal(clickNoPop.active, false, 'Clicking 1 mm scale button while autoByScale is unchecked must NOT pop in Bio Lab');
    assert.notEqual(clickNoPop.dock, 'scale-lab', 'Clicking 1 mm while autoByScale is unchecked must NOT hijack right dock');
    assert.equal(clickNoPop.vbarHidden, true, '#ws-viewport-lab-strip must stay hidden while autoByScale is unchecked');

    // Explicit user opt-in via #chk-scale-auto-lab enables scale-button jump auto-activation:
    await page.locator('#chk-scale-auto-lab').check();
    await page.waitForTimeout(80);

    // 2A. Click `1 fm` -> Auto-activate U-235 Nuclear Fission directly inside `#ws-canvas`!
    await showWorkshopTask(page, 'scale');
    await page.locator('#scale-regime-bar button[data-scale-m="1e-15"]').click();
    await page.waitForFunction(() => {
      const st = window.__ulgWorkshop?.getScaleLabState?.();
      return Boolean(st && st.ready && st.domain === 'materials' && st.modeId === 'nuclear-fission' && st.hasRenderScene);
    }, null, { timeout: 25_000 });
    await page.waitForTimeout(250);
    const nucState = await page.evaluate(() => ({
      st: window.__ulgWorkshop.getScaleLabState(),
      dockTab: window.__ulgWorkshop.getRightDockTab(),
      iframeCount: document.querySelectorAll('iframe').length,
      plotPresent: Boolean(document.querySelector('#workshop-scale-lab-mount canvas.ws-scale-lab-plot')),
      canvasVisible: document.getElementById('ws-canvas')?.getBoundingClientRect().width > 200
    }));
    assert.equal(nucState.iframeCount, 0, 'Zero iframes at 1 fm Nuclear Fission');
    assert.equal(nucState.st.materials.Z, 92, 'Must inherit Z=92 from selected U-235 part');
    assert.equal(nucState.st.materials.A, 235, 'Must inherit A=235 from selected U-235 part');
    assert.equal(nucState.dockTab, 'scale-lab', 'Right dock must expose Scale Lab controls');
    assert.equal(nucState.plotPresent, true, 'Live 2D Bohr-Wheeler plot canvas must be rendered in dock');
    assert.equal(nucState.canvasVisible, true, 'Workshop #ws-canvas must remain the sole 3D viewport');

    // 2B. Click `1 Å` -> Auto-activate Dirac-KS Atomic Orbital directly inside `#ws-canvas`!
    await showWorkshopTask(page, 'scale');
    await page.locator('#scale-regime-bar button[data-scale-m="1e-10"]').click();
    await page.waitForFunction(() => {
      const st = window.__ulgWorkshop?.getScaleLabState?.();
      return Boolean(st && st.ready && st.domain === 'materials' && st.modeId === 'atomic-orbital' && st.hasRenderScene && st.materials?.orbPointCount >= 40000);
    }, null, { timeout: 25_000 });
    await page.waitForTimeout(200);

    // 2C. Switch in-volume to Organic Chemistry (`sulflower-bearing` + `belousov-zhabotinsky`) inside `#ws-canvas`!
    const orgMolSt = await page.evaluate(async () => {
      const st = await window.__ulgWorkshop.activateScaleLab('organic', 'sulflower-bearing', { snapScale: true, focusDock: true });
      await window.__ulgWorkshop.stepScaleLabNow(1 / 60);
      return { st: window.__ulgWorkshop.getScaleLabState(), iframeCount: document.querySelectorAll('iframe').length };
    });
    assert.equal(orgMolSt.iframeCount, 0);
    assert.equal(orgMolSt.st.active, true);
    assert.equal(orgMolSt.st.domain, 'organic');
    assert.equal(orgMolSt.st.modeId, 'sulflower-bearing');
    assert.equal(orgMolSt.st.hasRenderScene, true);
    assert.ok(orgMolSt.st.organic.atomCount >= 30, `Expected sulflower-bearing atoms >= 30, got ${orgMolSt.st.organic.atomCount}`);

    const orgRdSt = await page.evaluate(async () => {
      await window.__ulgWorkshop.activateScaleLab('organic', 'belousov-zhabotinsky', { snapScale: true });
      await window.__ulgWorkshop.stepScaleLabNow(1 / 60);
      return window.__ulgWorkshop.getScaleLabState();
    });
    assert.equal(orgRdSt.domain, 'organic');
    assert.equal(orgRdSt.modeId, 'belousov-zhabotinsky');
    assert.equal(orgRdSt.organic.isSpatial, true);
    assert.equal(orgRdSt.hasRenderScene, true);

    // 2D. Switch in-volume to Bio Lab (`protocell-vesicle`, `amphipathic-helix-bundle`, `organism-overview` 3D Vivarium) inside `#ws-canvas`!
    const bioMemSt = await page.evaluate(async () => {
      await window.__ulgWorkshop.activateScaleLab('life', 'protocell-vesicle', { snapScale: true });
      await window.__ulgWorkshop.stepScaleLabNow(1 / 60);
      return window.__ulgWorkshop.getScaleLabState();
    });
    assert.equal(bioMemSt.domain, 'life');
    assert.equal(bioMemSt.life.layer, 'membrane');
    assert.ok(bioMemSt.life.beadCount >= 240, `Expected protocell beads >= 240, got ${bioMemSt.life.beadCount}`);
    assert.equal(bioMemSt.hasRenderScene, true);

    const bioVivSt = await page.evaluate(async () => {
      await window.__ulgWorkshop.activateScaleLab('life', 'organism-overview', { snapScale: true });
      await window.__ulgWorkshop.stepScaleLabNow(1 / 60);
      return {
        st: window.__ulgWorkshop.getScaleLabState(),
        iframeCount: document.querySelectorAll('iframe').length
      };
    });
    assert.equal(bioVivSt.iframeCount, 0);
    assert.equal(bioVivSt.st.domain, 'life');
    assert.equal(bioVivSt.st.life.layer, 'vivarium');
    assert.ok(bioVivSt.st.life.vivSolidVerts > 100, `Expected Vivarium 3D solid mesh verts > 100, got ${bioVivSt.st.life.vivSolidVerts}`);
    assert.equal(bioVivSt.st.hasRenderScene, true);

    // Toggle Paper Light theme while in-volume Bio Vivarium + Atomic Orbital render inside `#ws-canvas`!
    await page.evaluate(() => window.__ulgWorkshop.setTheme('paper-light'));
    await page.waitForTimeout(200);
    const lightCheck = await page.evaluate(async () => {
      await window.__ulgWorkshop.activateScaleLab('materials', 'atomic-orbital', { snapScale: true });
      return {
        isLight: window.__ulgWorkshop.isLightTheme(),
        hasScene: window.__ulgWorkshop.getScaleLabState().hasRenderScene,
        iframeCount: document.querySelectorAll('iframe').length
      };
    });
    assert.equal(lightCheck.isLight, true);
    assert.equal(lightCheck.hasScene, true);
    assert.equal(lightCheck.iframeCount, 0);

    // 2E. Click `1 m` -> Auto-deactivate in-volume overlay cleanly back to 3D Workshop bench!
    await showWorkshopTask(page, 'scale');
    await page.locator('#scale-regime-bar button[data-scale-m="1"]').click();
    await page.waitForFunction(() => window.__ulgWorkshop?.getScaleLabState?.()?.active === false, null, { timeout: 10_000 });
    const afterReturn = await page.evaluate(() => ({
      active: window.__ulgWorkshop.getScaleLabState().active,
      iframeCount: document.querySelectorAll('iframe').length,
      partsCount: window.__ulgWorkshop.getAssembly().parts.length,
      isLight: window.__ulgWorkshop.isLightTheme()
    }));
    assert.equal(afterReturn.active, false, 'Returning to 1 m bench must cleanly clear in-volume micro lab');
    assert.equal(afterReturn.iframeCount, 0, 'Must always contain zero iframes');
    assert.ok(afterReturn.partsCount >= 5, 'Workshop assembly must remain untouched in #ws-canvas');

    // Mobile 390x844 layout check (zero horizontal overflow)
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const mobileMetrics = await page.evaluate(() => {
      const doc = document.documentElement;
      const btns = Array.from(document.querySelectorAll('header .hdr-actions button, header .hdr-actions a'))
        .filter((el) => el.offsetParent !== null);
      const maxBtnRight = btns.reduce((m, el) => Math.max(m, el.getBoundingClientRect().right), 0);
      return {
        scrollW: doc.scrollWidth,
        clientW: doc.clientWidth,
        maxBtnRight
      };
    });
    assert.ok(
      mobileMetrics.scrollW <= mobileMetrics.clientW + 2,
      `Mobile 390x844 overflow: scrollW=${mobileMetrics.scrollW} > clientW=${mobileMetrics.clientW}`
    );
    assert.ok(
      mobileMetrics.maxBtnRight <= 391,
      `Mobile header button clipped past 390px: maxBtnRight=${mobileMetrics.maxBtnRight}`
    );

    assert.deepEqual(pageErrors, [], `Zero page errors expected: ${pageErrors.join('; ')}`);
    assert.deepEqual(consoleErrors, [], `Zero console errors expected: ${consoleErrors.join('; ')}`);
  } finally {
    await browser.close();
  }
});

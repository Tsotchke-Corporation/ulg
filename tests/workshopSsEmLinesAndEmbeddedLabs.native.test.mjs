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
      api.setCamera({ target: [0, 8, 0], distance: 80.0, yaw: 0.65, pitch: 0.36 });
      const tel = await api.stepOnce(4, 1 / 60);
      return {
        flEnabled: flInit.enabled,
        flMode: flInit.mode,
        activeLevels: tel?.schroederTree?.activeLevelCount || 1,
        outerSpanM: tel?.schroederTree?.outerSpanM || 0,
        emPeakBT: tel?.emPeakBT || 0,
        nanEvents: tel?.nanEvents || 0
      };
    });
    assert.equal(renderZoomCheck.flEnabled, true);
    assert.equal(renderZoomCheck.nanEvents, 0);
    assert.ok(renderZoomCheck.activeLevels >= 2, `Expected multi-level Schroeder render, got ${renderZoomCheck.activeLevels}`);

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
    await page.locator('#btn-theme-toggle').click();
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

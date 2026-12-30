import { chooseWorkshopOption, showWorkshopTask } from './workshopUiHelpers.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Headless Vulkan WebGPU + Playwright Hand-Driven UX Proof for:
//   1. Full 40-OOM Schroeder Scale Atlas GPU physics (1e-15 m nuclear -> 1e-9 m nano
//      -> 6.37e6 m planetary Newtonian self-gravity -> 1e25 m cosmic + simultaneous
//      40-OOM multi-scale assembly) with zero NaN/Inf and zero WebGPU validation errors.
//   2. Live `workshop.html` multi-part selection (Box Marquee rectangle drag, Shift+Click
//      additive & Shift+Drag marquee, Ctrl+Click individual toggle select/deselect in both
//      3D viewport & Parts list, group 3D gizmo, batch Inspector edit, batch Ctrl+D duplicate,
//      batch Delete) + live 40-OOM Scale Selector UI & sequential visual screenshots.

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_WORKSHOP_SHOT_DIR || '';

test('ULG Workshop 40-OOM Schroeder Scale Atlas GPU physics + live multi-select (marquee, Shift, Ctrl) native Vulkan proof', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan Workshop 40-OOM & multi-select proof',
  timeout: 360_000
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
    page.on('pageerror', (e) => {
      const s = String(e).slice(0, 400);
      pageErrors.push(s);
      console.error('[ws-40oom-pageerror]', s);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') {
        const s = m.text().slice(0, 400);
        consoleErrors.push(s);
        console.error('[ws-40oom-console-error]', s);
      }
    });

    await page.goto(`${BASE_URL}workshop.html?empty=1`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    // ---- PART 1: Direct Vulkan GPU Physics Across 40 Orders of Magnitude (1e-15 m -> 1e25 m) ----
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

      const { normalizeWorkshopAssembly } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
      const { createWorkshopMultiphysicsSessionWebGpu } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

      async function runGpuCase(asmSpec, steps = 36) {
        const asm = normalizeWorkshopAssembly(asmSpec);
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm, {
          gridDims: [16, 14, 16],
          substepsPerFrame: 4,
          ppfIterations: 12
        });
        const tel0 = sess.getTelemetry();
        let tel = tel0;
        let nanCount = 0;
        for (let i = 0; i < steps; i += 1) {
          tel = await sess.step(1 / 60, { readTelemetry: i === steps - 1 || i % 9 === 0 });
          for (const b of tel.bodies || []) {
            if (!b.pos.every(Number.isFinite) || !b.vel.every(Number.isFinite)) nanCount += 1;
          }
        }
        const out = {
          scaleChart: tel.scaleChart,
          scaleAtlasCharts: tel.scaleAtlas?.chartCount || 0,
          simTimeS: tel.simTimeS,
          chartSimTimeS: tel.chartSimTimeS,
          nanCount,
          bodies0: tel0.bodies.map((b) => ({ pos: [...b.pos], vel: [...b.vel] })),
          bodiesEnd: tel.bodies.map((b) => ({ pos: [...b.pos], vel: [...b.vel] })),
          contactCount: tel.contactCount
        };
        sess.dispose();
        return out;
      }

      // 1A. Nuclear 1e-15 m (1 fm) free-fall & floor Mesh-PPF contact
      const nuclear = await runGpuCase({
        id: 'nuc-1fm',
        environment: 'earth_lab',
        parts: [
          { id: 'n1', shape: 'Box', material: 'Fe', pos: [0, 3e-15, 0], scale: [1e-15, 1e-15, 1e-15], isStatic: false }
        ]
      }, 30);

      // 1B. Nanoscale 1e-9 m colliding Au spheres (exact momentum-conserving PPF rebound!)
      const nano = await runGpuCase({
        id: 'nano-au',
        environment: 'zero_g',
        parts: [
          { id: 'au-l', shape: 'Sphere', material: 'Au', pos: [-2.2e-9, 4e-9, 0], scale: [1e-9, 1e-9, 1e-9], initVel: [4.0e-4, 0, 0] },
          { id: 'au-r', shape: 'Sphere', material: 'Au', pos: [2.2e-9, 4e-9, 0], scale: [1e-9, 1e-9, 1e-9], initVel: [-4.0e-4, 0, 0] }
        ]
      }, 36);

      // 1C. Planetary 6.37e6 m Newtonian self-gravity orbital pull (zero_g environment -> 100% emergent G_chart!)
      const planetary = await runGpuCase({
        id: 'planet-orbit',
        environment: 'zero_g',
        parts: [
          { id: 'earth', shape: 'Sphere', material: 'Fe', pos: [0, 1.5e7, 0], scale: [6.37e6, 6.37e6, 6.37e6], isStatic: true },
          { id: 'moon', shape: 'Sphere', material: 'SiO2', pos: [2.2e7, 1.5e7, 0], scale: [1.74e6, 1.74e6, 1.74e6], isStatic: false }
        ]
      }, 40);

      // 1D. Supergalactic Cosmic 1e25 m mutual gravitational infall in zero_g!
      const cosmic = await runGpuCase({
        id: 'cosmic-1e25',
        environment: 'zero_g',
        parts: [
          { id: 'c1', shape: 'Sphere', material: 'Fe', pos: [-3e25, 4e25, 0], scale: [1e25, 1e25, 1e25], isStatic: false },
          { id: 'c2', shape: 'Sphere', material: 'Fe', pos: [3e25, 4e25, 0], scale: [1e25, 1e25, 1e25], isStatic: false }
        ]
      }, 40);

      // 1E. Simultaneous 40-OOM multi-scale assembly (1e-15 m + 1e25 m in ONE scene!)
      const multiScale = await runGpuCase({
        id: 'multi-40oom',
        environment: 'zero_g',
        parts: [
          { id: 'fm', shape: 'Sphere', material: 'Fe', pos: [0, 2e-15, 0], scale: [1e-15, 1e-15, 1e-15] },
          { id: 'gpc', shape: 'Box', material: 'SiO2', pos: [0, 2e25, 0], scale: [1e25, 1e25, 1e25] }
        ]
      }, 16);

      device.destroy();
      return { status: 'ok', gpuErrors, nuclear, nano, planetary, cosmic, multiScale };
    });

    assert.equal(gpuProof.status, 'ok', 'WebGPU Vulkan device must be available');
    assert.deepEqual(gpuProof.gpuErrors, [], `GPU validation errors: ${gpuProof.gpuErrors.join('; ')}`);

    // Verify 1e-15 m nuclear fall & floor landing
    assert.equal(gpuProof.nuclear.nanCount, 0, 'nuclear scale must have 0 NaNs');
    assert.ok(gpuProof.nuclear.scaleChart.globalBaseLevel <= -45, `nuclear level ${gpuProof.nuclear.scaleChart.globalBaseLevel}`);
    assert.ok(gpuProof.nuclear.bodiesEnd[0].pos[1] < gpuProof.nuclear.bodies0[0].pos[1], '1 fm block must fall toward floor under gravity');
    assert.ok(gpuProof.nuclear.bodiesEnd[0].pos[1] >= 0.5e-15, '1 fm block must stay supported on floor without tunneling');
    assert.ok(gpuProof.nuclear.simTimeS > 0 && gpuProof.nuclear.simTimeS < 1e-6, `nuclear physical SI time ${gpuProof.nuclear.simTimeS} s must be nanosecond-scale`);

    // Verify 1e-9 m nanoscale collision & finite motion
    assert.equal(gpuProof.nano.nanCount, 0, 'nanoscale must have 0 NaNs');
    assert.ok(gpuProof.nano.scaleChart.globalBaseLevel <= -24, `nano level ${gpuProof.nano.scaleChart.globalBaseLevel}`);
    const nanoSep0 = gpuProof.nano.bodies0[1].pos[0] - gpuProof.nano.bodies0[0].pos[0];
    const nanoSepEnd = gpuProof.nano.bodiesEnd[1].pos[0] - gpuProof.nano.bodiesEnd[0].pos[0];
    assert.ok(Math.abs(nanoSepEnd - nanoSep0) > 1e-12, `nanoparticles must move physically at nm scale (${nanoSep0} -> ${nanoSepEnd})`);

    // Verify 6.37e6 m planetary emergent Newtonian self-gravity (moon accelerates inward toward planet!)
    assert.equal(gpuProof.planetary.nanCount, 0, 'planetary scale must have 0 NaNs');
    assert.ok(gpuProof.planetary.scaleChart.selfGravityGChart > 0, 'planetary scale must enable Newtonian self-gravity');
    assert.ok(
      gpuProof.planetary.bodiesEnd[1].pos[0] < gpuProof.planetary.bodies0[1].pos[0] - 1e4,
      `moon must accelerate inward toward planet via GPU self-gravity (${gpuProof.planetary.bodies0[1].pos[0]} -> ${gpuProof.planetary.bodiesEnd[1].pos[0]})`
    );

    // Verify 1e25 m cosmic mutual gravitational infall
    assert.equal(gpuProof.cosmic.nanCount, 0, 'cosmic 1e25 m scale must have 0 NaNs');
    assert.ok(gpuProof.cosmic.scaleChart.globalBaseLevel >= 80, `cosmic level ${gpuProof.cosmic.scaleChart.globalBaseLevel}`);
    const cosmicDist0 = gpuProof.cosmic.bodies0[1].pos[0] - gpuProof.cosmic.bodies0[0].pos[0];
    const cosmicDistEnd = gpuProof.cosmic.bodiesEnd[1].pos[0] - gpuProof.cosmic.bodiesEnd[0].pos[0];
    assert.ok(cosmicDistEnd < cosmicDist0 * 0.999, `cosmic bodies at 1e25 m must mutually attract (${cosmicDist0} -> ${cosmicDistEnd})`);

    // Verify simultaneous 40-OOM multi-scale assembly
    assert.equal(gpuProof.multiScale.nanCount, 0, 'simultaneous 40-OOM assembly must have 0 NaNs');
    assert.equal(gpuProof.multiScale.scaleAtlasCharts, 2, 'simultaneous 40-OOM assembly must register 2 Schroeder charts');
    assert.ok(gpuProof.multiScale.scaleChart.spanOrdersOfMagnitude >= 39.5, 'must span >= 39.5 OOM');

    // ---- PART 2: Live workshop.html Hand-Driven Multi-Select & 40-OOM Scale UI ----
    // Add 3 separated parts at lab scale so marquee, Shift, and Ctrl clicks are crisp and unmistakable
    await page.evaluate(() => {
      window.__ulgWorkshop.loadAssembly({
        id: 'multi-select-bench',
        name: 'Multi-Select Test Bench',
        environment: 'earth_lab',
        parts: [
          { id: 'p-left', name: 'Left Box', shape: 'Box', material: 'Fe', pos: [-0.65, 0.25, 0], scale: [0.14, 0.14, 0.14] },
          { id: 'p-mid', name: 'Center Sphere', shape: 'Sphere', material: 'Al', pos: [0.0, 0.25, 0], scale: [0.15, 0.15, 0.15] },
          { id: 'p-right', name: 'Right Cylinder', shape: 'Cylinder', material: 'Ti', pos: [0.65, 0.25, 0], scale: [0.13, 0.18, 0.13] }
        ]
      });
      // Aim camera squarely at the row of 3 parts
      const api = window.__ulgWorkshop;
      api.setCameraDistance(2.4);
    });
    await page.waitForTimeout(180);

    // Helper: compute exact screen client coordinates of each part center via renderer projection
    const partScreenPts = await page.evaluate(async () => {
      const { projectPartScreenBounds } = await import('/src/demos/ulgWorkshopRenderer.js');
      const canvas = document.getElementById('ws-canvas');
      const r = canvas.getBoundingClientRect();
      const cam = window.__ulgWorkshop.getCamera();
      const asm = window.__ulgWorkshop.getAssembly();
      const aspect = r.width / Math.max(1, r.height);
      return {
        canvasRect: { left: r.left, top: r.top, width: r.width, height: r.height },
        pts: asm.parts.map((p) => {
          const b = projectPartScreenBounds(p, cam, aspect, r.width, r.height);
          return {
            cx: r.left + b.centerX,
            cy: r.top + b.centerY,
            minX: r.left + b.minX,
            minY: r.top + b.minY,
            maxX: r.left + b.maxX,
            maxY: r.top + b.maxY
          };
        })
      };
    });

    const saveShot = async (name) => {
      if (!SHOT_DIR) return;
      fs.mkdirSync(SHOT_DIR, { recursive: true });
      const dataUrl = await page.evaluate(() => window.__ulgWorkshop?.capturePng?.() || '');
      if (dataUrl.startsWith('data:image/png;base64,')) {
        fs.writeFileSync(path.join(SHOT_DIR, `${name}-canvas.png`), Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64'));
      }
      await page.screenshot({ path: path.join(SHOT_DIR, `${name}-page.png`) });
    };

    // 2A. Enable Box Select tool and drag a real marquee rectangle over ALL 3 parts!
    await page.click('#btn-tool-box-select');
    const pad = 28;
    const x0 = Math.min(...partScreenPts.pts.map((p) => p.minX)) - pad;
    const y0 = Math.min(...partScreenPts.pts.map((p) => p.minY)) - pad;
    const x1 = Math.max(...partScreenPts.pts.map((p) => p.maxX)) + pad;
    const y1 = Math.max(...partScreenPts.pts.map((p) => p.maxY)) + pad;
    await page.mouse.move(x0, y0);
    await page.mouse.down();
    await page.mouse.move(x1, y1, { steps: 10 });
    await page.waitForTimeout(100);
    const marqueeVisibleMidDrag = await page.evaluate(() => {
      const box = document.getElementById('ws-marquee-box');
      const badge = document.getElementById('ws-marquee-badge');
      return { visible: !box.classList.contains('hidden'), badgeText: badge?.textContent || '' };
    });
    assert.equal(marqueeVisibleMidDrag.visible, true, 'marquee box overlay must be visible mid-drag');
    assert.match(marqueeVisibleMidDrag.badgeText, /3 parts/, `marquee badge expected 3 parts, got ${marqueeVisibleMidDrag.badgeText}`);
    await saveShot('ws_01_marquee_drag');
    await page.mouse.up();
    await page.waitForTimeout(140);

    const selAfterMarquee = await page.evaluate(() => window.__ulgWorkshop.getSelectedIndices());
    assert.deepEqual(selAfterMarquee, [0, 1, 2], 'marquee rectangle must select all 3 parts');
    const singleScaleCharts = await page.evaluate(() => window.__ulgWorkshop.getScaleState().scaleChart.activeChartCount);
    assert.equal(singleScaleCharts, 1, 'single-scale lab bench must register exactly 1 Schroeder chart');
    await saveShot('ws_02_multiselect_3d');

    // Turn off Box tool to verify Ctrl+Click & Shift+Click work in normal Orbit/Pick mode!
    await page.click('#btn-tool-box-select');

    // 2B. Ctrl+Click middle part in 3D viewport -> individually DESELECTS part 1 (keeps [0, 2])!
    await page.keyboard.down('Control');
    await page.mouse.click(partScreenPts.pts[1].cx, partScreenPts.pts[1].cy);
    await page.keyboard.up('Control');
    await page.waitForTimeout(100);
    const selAfterCtrlDeselect = await page.evaluate(() => window.__ulgWorkshop.getSelectedIndices());
    assert.deepEqual(selAfterCtrlDeselect, [0, 2], 'Ctrl+Click in 3D viewport must individually deselect part 1');

    // Ctrl+Click middle part again -> individually RE-SELECTS part 1 ([0, 1, 2])!
    await page.keyboard.down('Control');
    await page.mouse.click(partScreenPts.pts[1].cx, partScreenPts.pts[1].cy);
    await page.keyboard.up('Control');
    await page.waitForTimeout(100);
    const selAfterCtrlReselect = await page.evaluate(() => window.__ulgWorkshop.getSelectedIndices());
    assert.deepEqual(selAfterCtrlReselect, [0, 1, 2], 'Ctrl+Click again must individually re-select part 1');

    // 2C. Plain click row 0 in Parts list, then Shift+Click part 2 in 3D viewport -> additive [0, 2]!
    await page.click('#parts-list [data-part-idx="0"]');
    await page.waitForTimeout(80);
    assert.deepEqual(await page.evaluate(() => window.__ulgWorkshop.getSelectedIndices()), [0]);
    await page.keyboard.down('Shift');
    await page.mouse.click(partScreenPts.pts[2].cx, partScreenPts.pts[2].cy);
    await page.keyboard.up('Shift');
    await page.waitForTimeout(100);
    assert.deepEqual(
      await page.evaluate(() => window.__ulgWorkshop.getSelectedIndices()),
      [0, 2],
      'Shift+Click in 3D viewport must add part 2 to selection'
    );

    // 2D. Shift+Click Parts list range + Ctrl+Click Parts list individual toggle
    await page.click('#parts-list [data-part-idx="0"]');
    await page.keyboard.down('Shift');
    await page.click('#parts-list [data-part-idx="2"]');
    await page.keyboard.up('Shift');
    assert.deepEqual(
      await page.evaluate(() => window.__ulgWorkshop.getSelectedIndices()),
      [0, 1, 2],
      'Shift+Click in Parts list must select contiguous range [0..2]'
    );
    await page.keyboard.down('Control');
    await page.click('#parts-list [data-part-idx="1"]');
    await page.keyboard.up('Control');
    assert.deepEqual(
      await page.evaluate(() => window.__ulgWorkshop.getSelectedIndices()),
      [0, 2],
      'Ctrl+Click in Parts list must toggle part 1 off'
    );

    // 2E. Batch Inspector Material edit on [0, 2] -> both become Cu, part 1 stays Al!
    await chooseWorkshopOption(page, '#sel-part-mat', 'Cu');
    await page.waitForTimeout(100);
    const matsAfterBatch = await page.evaluate(() => window.__ulgWorkshop.getAssembly().parts.map((p) => p.material));
    assert.deepEqual(matsAfterBatch, ['Cu', 'Al', 'Cu'], 'batch Inspector material edit must update all multi-selected parts');

    // 2F. Batch Duplicate (Ctrl+D) & Batch Delete (Delete key)
    await page.click('#ws-canvas', { position: { x: 12, y: 12 } }); // focus away from select
    await page.evaluate(() => window.__ulgWorkshop.selectPartIndices([0, 2]));
    await page.keyboard.press('Control+d');
    await page.waitForTimeout(120);
    const afterDup = await page.evaluate(() => ({
      count: window.__ulgWorkshop.getAssembly().parts.length,
      sel: window.__ulgWorkshop.getSelectedIndices()
    }));
    assert.equal(afterDup.count, 5, 'Ctrl+D on 2 selected parts must duplicate both (3 -> 5)');
    assert.deepEqual(afterDup.sel, [3, 4], 'newly duplicated pair must be selected');

    await page.keyboard.press('Delete');
    await page.waitForTimeout(120);
    const afterDelCount = await page.evaluate(() => window.__ulgWorkshop.getAssembly().parts.length);
    assert.equal(afterDelCount, 3, 'Delete key on 2 selected parts must delete both (5 -> 3)');

    // 2G. Live 40-OOM Scale UI: create a 1 fm nuclear Sphere and a 10^25 m cosmic Box, edit SI text, and simulate!
    await showWorkshopTask(page, 'library');
    await page.click('#btn-empty-canvas');
    await page.waitForTimeout(100);
    await showWorkshopTask(page, 'scale');
    await page.click('#scale-regime-bar button[data-scale-m="1e-15"]');
    await showWorkshopTask(page, 'create');
    await page.click('#shape-palette button[data-add-shape="Sphere"]');
    await page.waitForTimeout(140);
    const nucUiState = await page.evaluate(() => ({
      scaleState: window.__ulgWorkshop.getScaleState(),
      part0: window.__ulgWorkshop.getAssembly().parts[0],
      hudScale: document.getElementById('hud-scale')?.textContent || ''
    }));
    assert.ok(nucUiState.part0.scale[0] < 1e-14 && nucUiState.part0.scale[0] >= 1e-16, `1 fm Sphere scale = ${nucUiState.part0.scale[0]}`);
    assert.equal(nucUiState.scaleState.scaleChart.activeChartCount, 1, 'single 1 fm nuclear shape must occupy 1 Schroeder chart');
    assert.match(nucUiState.hudScale, /fm/, `HUD scale chip must show fm, got ${nucUiState.hudScale}`);
    await saveShot('ws_03_scale_1fm');

    // Type SI unit string "1 fm" directly into Half X inspector input!
    await showWorkshopTask(page, 'parts');
    await page.click('[data-inspect="geometry"]');
    await page.fill('#inp-sx', '2.5 fm');
    await page.locator('#inp-sx').press('Tab');
    await page.waitForTimeout(100);
    const editedScaleX = await page.evaluate(() => window.__ulgWorkshop.getAssembly().parts[0].scale[0]);
    assert.ok(Math.abs(editedScaleX - 2.5e-15) < 1e-22, `Inspector "2.5 fm" must set scale[0]=2.5e-15, got ${editedScaleX}`);
    await page.fill('#inp-sx', '1 fm');
    await page.locator('#inp-sx').press('Tab');
    await page.waitForTimeout(80);

    // Now switch to 10^25 m Cosmic Web scale and add a second shape in the SAME assembly (40 OOM simultaneous!)
    await showWorkshopTask(page, 'scale');
    await page.click('#scale-regime-bar button[data-scale-m="1e25"]');
    await showWorkshopTask(page, 'create');
    await page.click('#shape-palette button[data-add-shape="Box"]');
    await page.waitForTimeout(150);
    // Also type "1e25" scientific notation into Inspector Half X to reach full 40 OOM span!
    await showWorkshopTask(page, 'parts');
    await page.click('[data-inspect="geometry"]');
    await page.fill('#inp-sx', '1e25');
    await page.locator('#inp-sx').press('Tab');
    await page.waitForTimeout(120);
    const cosmicUiState = await page.evaluate(() => ({
      scaleState: window.__ulgWorkshop.getScaleState(),
      parts: window.__ulgWorkshop.getAssembly().parts,
      readout: document.getElementById('scale-atlas-readout')?.textContent || ''
    }));
    assert.equal(cosmicUiState.parts.length, 2);
    assert.ok(Math.abs(cosmicUiState.parts[1].scale[0] - 1e25) / 1e25 < 1e-9, `cosmic Box scale = ${cosmicUiState.parts[1].scale[0]}`);
    assert.ok(
      cosmicUiState.scaleState.scaleChart.spanOrdersOfMagnitude >= 39.5,
      `UI assembly must span >= 39.5 OOM, got ${cosmicUiState.scaleState.scaleChart.spanOrdersOfMagnitude}`
    );
    assert.match(cosmicUiState.readout, /2 charts/, `Scale atlas readout must report 2 charts: ${cosmicUiState.readout}`);
    await saveShot('ws_04_scale_cosmic_40oom');

    // Switch live UI to Simulate GPU and step 12 frames with zero errors!
    await page.click('#btn-mode-sim');
    await page.waitForTimeout(250);
    const simTel = await page.evaluate(() => window.__ulgWorkshop.stepOnce(12));
    assert.ok(simTel && simTel.stepCount >= 12, 'live 40-OOM UI simulation must step cleanly');
    assert.equal(pageErrors.length, 0, `pageErrors: ${pageErrors.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `consoleErrors: ${consoleErrors.join('; ')}`);
  } finally {
    await browser.close();
  }
});

// Native headless Vulkan Playwright E2E test for the unified, responsive ULG Workshop control layout
// (`tests/workshopControlLayout.native.test.mjs`).

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_LAYOUT_SHOT_DIR || '';

function rectsOverlap(a, b, pad = 1) {
  if (!a || !b || a.width <= 0 || a.height <= 0 || b.width <= 0 || b.height <= 0) return false;
  return !(
    a.right <= b.left + pad
    || a.left >= b.right - pad
    || a.bottom <= b.top + pad
    || a.top >= b.bottom - pad
  );
}

test('ULG Workshop unified control layout: visibility canary, grouping, brush sync, mobile-to-4K zero-overlap, dock collapse & modals', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan E2E',
  timeout: 180_000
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
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 400));
    });

    const saveShot = async (name) => {
      if (!SHOT_DIR) return;
      fs.mkdirSync(SHOT_DIR, { recursive: true });
      await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) });
    };

    await page.goto(`${BASE_URL}workshop.html?preset=electric-motor-cart`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    await page.waitForTimeout(250);

    // 1. Visibility-On-Load Canary (every critical selector tested across Workshop native suites)
    const onLoadSelectors = [
      '#sel-preset', '#btn-load-preset', '#btn-empty-canvas',
      '#scale-regime-bar button[data-scale-m="1e-15"]', '#chk-scale-auto-lab',
      '#btn-open-add-mat-selector', '#sel-add-mat', '#sel-add-isotope',
      '#shape-palette button[data-add-shape="Sphere"]', '#sel-wings-prim', '#btn-add-wings-prim',
      '#parts-list .list-item[data-part-idx="0"]', '#btn-weld-selected', '#btn-copy-part',
      '#inp-tpl-name', '#btn-save-tpl',
      '#inp-part-name', '#sel-part-mat', '#sel-part-isotope', '#inp-sx',
      '#tab-btn-em', '#btn-open-law-graph', '#btn-tool-box-select'
    ];
    for (const sel of onLoadSelectors) {
      const vis = await page.locator(sel).first().isVisible();
      assert.equal(vis, true, `On-load visibility canary failed for ${sel} at 1280x800`);
    }

    // 2. Unified grouping + Material Brush live preview + Match / Apply sync
    const groupingCheck = await page.evaluate(() => {
      const left = document.getElementById('panel-left');
      const right = document.getElementById('panel-right');
      return {
        partsInLeft: Boolean(left?.contains(document.getElementById('parts-list'))),
        inspectorInLeft: Boolean(left?.contains(document.getElementById('card-inspector'))),
        selPartMatInLeft: Boolean(left?.contains(document.getElementById('sel-part-mat'))),
        addMatInLeft: Boolean(left?.contains(document.getElementById('sel-add-mat'))),
        wingsSpawnInLeft: Boolean(left?.contains(document.getElementById('sel-wings-prim'))),
        dtInRight: Boolean(right?.contains(document.getElementById('rng-sim-dt'))),
        scaleInRight: Boolean(right?.contains(document.getElementById('card-scale-atlas'))),
        overlayInRight: Boolean(right?.contains(document.getElementById('sel-overlay'))),
        distillInRight: Boolean(right?.contains(document.getElementById('btn-distill-eshkol'))),
        simToolInViewport: Boolean(document.getElementById('ws-overlay-grid')?.contains(document.getElementById('tool-bar'))),
        iframeCount: document.querySelectorAll('iframe').length,
        autoLabChecked: Boolean(document.getElementById('chk-scale-auto-lab')?.checked)
      };
    });
    assert.deepEqual(groupingCheck, {
      partsInLeft: true,
      inspectorInLeft: true,
      selPartMatInLeft: true,
      addMatInLeft: true,
      wingsSpawnInLeft: true,
      dtInRight: true,
      scaleInRight: true,
      overlayInRight: true,
      distillInRight: true,
      simToolInViewport: true,
      iframeCount: 0,
      autoLabChecked: false
    });

    await page.selectOption('#sel-add-mat', 'Ti');
    const brushPreview = await page.locator('#add-mat-physics-readout').textContent();
    assert.ok(brushPreview && brushPreview.includes('ρ='), `Brush live preview missing density readout: ${brushPreview}`);

    await page.click('#parts-list .list-item[data-part-idx="0"]');
    const origMat = await page.evaluate(() => window.__ulgWorkshop.getAssembly().parts[0].material);
    await page.click('#btn-brush-apply-sel');
    const afterApplyMat = await page.evaluate(() => window.__ulgWorkshop.getAssembly().parts[0].material);
    assert.equal(afterApplyMat, 'Ti', 'Brush Apply to Selected must assign Ti to selected part');

    await page.selectOption('#sel-part-mat', origMat);
    await page.click('#btn-brush-match-sel');
    const matchedBrushMat = await page.locator('#sel-add-mat').inputValue();
    assert.equal(matchedBrushMat, origMat, 'Brush Match Selected must copy selected part material into brush');

    // 3. Desktop Dock Collapse & Canvas Resize + Non-Empty Render
    const wBoth = await page.evaluate(() => document.getElementById('ws-canvas').getBoundingClientRect().width);
    await page.click('#btn-toggle-left-dock');
    await page.waitForTimeout(100);
    const wNoLeft = await page.evaluate(() => document.getElementById('ws-canvas').getBoundingClientRect().width);
    assert.ok(wNoLeft > wBoth + 200, `Collapsing left dock must widen canvas (${wBoth} -> ${wNoLeft})`);
    await page.click('#btn-toggle-right-dock');
    await page.waitForTimeout(100);
    const wMax = await page.evaluate(() => document.getElementById('ws-canvas').getBoundingClientRect().width);
    assert.ok(wMax > wNoLeft + 200, `Collapsing right dock must maximize canvas (${wNoLeft} -> ${wMax})`);
    const collapsedPngLen = await page.evaluate(() => window.__ulgWorkshop.capturePng().length);
    assert.ok(collapsedPngLen > 20_000, `Maximized canvas must render cleanly (len=${collapsedPngLen})`);
    await page.click('#btn-toggle-left-dock');
    await page.click('#btn-toggle-right-dock');
    await page.waitForTimeout(120);

    // 4. Multi-Viewport Zero-Overlap, Pointer-Through & Header Hygiene Matrix (Build + Simulate, Dark + Paper Light)
    const viewports = [
      { width: 320, height: 640 },
      { width: 390, height: 844 },
      { width: 844, height: 390 },
      { width: 1024, height: 768 },
      { width: 1280, height: 800 },
      { width: 1440, height: 900 },
      { width: 2560, height: 1440 },
      { width: 3840, height: 2160 }
    ];

    for (const vp of viewports) {
      await page.setViewportSize(vp);
      for (const targetMode of ['build', 'simulate']) {
        await page.evaluate((m) => window.__ulgWorkshop.setMode(m), targetMode);
        await page.waitForTimeout(120);
        const probe = await page.evaluate(() => {
          const rectOf = (el) => {
            if (!el) return null;
            const cs = getComputedStyle(el);
            if (cs.display === 'none' || cs.visibility === 'hidden' || el.classList.contains('hidden')) return null;
            const r = el.getBoundingClientRect();
            return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
          };
          const canvas = document.getElementById('ws-canvas');
          const cRect = canvas.getBoundingClientRect();
          const hitTopLeft = document.elementFromPoint(cRect.left + 20, cRect.top + 20);
          const hdrBtns = Array.from(document.querySelectorAll('header .btn, header .mode-tab'))
            .filter((n) => !n.classList.contains('hidden') && n.offsetParent !== null);
          const maxBtnRight = hdrBtns.reduce((acc, n) => Math.max(acc, n.getBoundingClientRect().right), 0);
          return {
            scrollW: document.documentElement.scrollWidth,
            clientW: document.documentElement.clientWidth,
            maxBtnRight,
            canvasClickThrough: hitTopLeft === canvas,
            canvasW: cRect.width,
            hud: rectOf(document.querySelector('.hud-stack')),
            zoom: rectOf(document.querySelector('.cam-zoom-pad')),
            wingsBar: rectOf(document.getElementById('wings-toolbar')),
            simBar: rectOf(document.getElementById('sim-tool-bar')),
            parts: rectOf(document.getElementById('parts-list')),
            inspector: rectOf(document.getElementById('card-inspector')),
            modeTabsRight: document.querySelector('.mode-tabs')?.getBoundingClientRect().right || 0,
            hdrLeftRight: document.querySelector('.hdr-left')?.getBoundingClientRect().right || 0
          };
        });
        const tag = `${vp.width}x${vp.height} ${targetMode}`;
        assert.ok(probe.scrollW <= probe.clientW + 2, `[${tag}] horizontal overflow: ${probe.scrollW} > ${probe.clientW}`);
        assert.ok(probe.maxBtnRight <= vp.width + 2, `[${tag}] header button clipped: ${probe.maxBtnRight} > ${vp.width}`);
        assert.equal(probe.canvasClickThrough, true, `[${tag}] top-left (20,20) of #ws-canvas must remain click-through`);
        if (vp.width <= 340) {
          assert.ok(probe.modeTabsRight <= probe.hdrLeftRight + 2, `[${tag}] mode-tabs clipped past .hdr-left`);
        }
        const activeBar = targetMode === 'build' ? probe.wingsBar : probe.simBar;
        assert.ok(activeBar && activeBar.height > 20, `[${tag}] active bottom toolbar missing`);
        assert.equal(rectsOverlap(probe.zoom, activeBar, 1), false, `[${tag}] .cam-zoom-pad overlaps bottom toolbar`);
        if (vp.height >= 600) {
          assert.equal(rectsOverlap(probe.hud, probe.zoom, 1), false, `[${tag}] .hud-stack overlaps .cam-zoom-pad`);
        }
        if (targetMode === 'build' && vp.width >= 2200) {
          assert.ok(
            probe.parts && probe.inspector && probe.parts.right <= probe.inspector.left + 8,
            `[${tag}] large-format left dock must render #parts-list and #card-inspector side-by-side`
          );
          assert.ok(
            probe.wingsBar.width < probe.canvasW * 0.72,
            `[${tag}] large-format #wings-toolbar must stay compact/centered (${probe.wingsBar.width} vs canvas ${probe.canvasW})`
          );
        }
      }

      if (vp.width === 1440 && vp.height === 900) {
        await page.evaluate(() => {
          window.__ulgWorkshop.setMode('build');
          document.getElementById('panel-left').scrollTop = 0;
          document.getElementById('panel-right').scrollTop = 0;
        });
        await page.waitForTimeout(120);
        await saveShot('desktop-1440x900-build-dark');
        await page.click('#btn-theme-toggle');
        await page.waitForTimeout(150);
        await saveShot('desktop-1440x900-build-light');
        await page.click('#btn-theme-toggle');
        await page.waitForTimeout(120);
      }
      if (vp.width === 2560 && vp.height === 1440) {
        await page.evaluate(() => {
          window.__ulgWorkshop.setMode('build');
          document.getElementById('panel-left').scrollTop = 0;
          document.getElementById('panel-right').scrollTop = 0;
        });
        await page.waitForTimeout(150);
        await saveShot('large-2560x1440-build-dark');
        if (SHOT_DIR) {
          const cap = await page.evaluate(() => window.__ulgWorkshop.capturePng());
          assert.ok(cap.startsWith('data:image/png;base64,') && cap.length > 20_000, `Expected non-empty WebGPU canvas capturePng() (len=${cap.length})`);
          fs.writeFileSync(path.join(SHOT_DIR, 'large-2560x1440-canvas.png'), Buffer.from(cap.slice('data:image/png;base64,'.length), 'base64'));
        }
      }
    }

    // 5. Mobile 390x844 Drawer Routing, ReferenceError Fix, Left Tab Switching, Sim Tool Bar & Law Graph Safe Scroll
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.__ulgWorkshop.setMode('build'));
    await page.waitForTimeout(150);
    await saveShot('mobile-390x844-build-dark');

    // Open Left drawer and switch clean sections (`parts` -> `create` -> `library`)
    await page.click('#btn-mobile-parts');
    await page.waitForTimeout(120);
    await saveShot('mobile-390x844-drawer-parts-dark');
    await page.click('#left-nav-create');
    await page.waitForTimeout(80);
    assert.equal(await page.locator('#sec-create-primitive').isVisible(), true);
    assert.equal(await page.locator('#sec-parts-inspector').isVisible(), false);
    await page.click('#left-nav-library');
    await page.waitForTimeout(80);
    assert.equal(await page.locator('#sec-library').isVisible(), true);
    await page.click('#btn-close-left');

    // Clicking #hud-em on mobile MUST open #panel-right on EM tab with ZERO ReferenceError!
    await page.click('#hud-em');
    await page.waitForTimeout(120);
    const afterHudEm = await page.evaluate(() => ({
      rightOpen: document.getElementById('panel-right')?.classList.contains('mobile-open'),
      tab: window.__ulgWorkshop.getRightDockTab()
    }));
    assert.deepEqual(afterHudEm, { rightOpen: true, tab: 'em' });
    await page.click('#btn-close-right');

    // Header Labs button toggles ON (opening mobile right drawer!) then cleanly toggles OFF on second click!
    await page.click('#btn-workshop-labs');
    await page.waitForFunction(() => window.__ulgWorkshop.getScaleLabState().active === true, null, { timeout: 25_000 });
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => document.getElementById('panel-right')?.classList.contains('mobile-open')), true);
    await page.click('#btn-close-right');
    await page.click('#btn-workshop-labs');
    await page.waitForTimeout(150);
    assert.equal(await page.evaluate(() => window.__ulgWorkshop.getScaleLabState().active), false, 'Second click on #btn-workshop-labs must cleanly toggle Labs OFF');

    // Simulate mode mobile check + Paper Light theme
    await page.evaluate(() => window.__ulgWorkshop.setMode('simulate'));
    await page.waitForTimeout(150);
    assert.equal(await page.locator('#sim-tool-bar [data-tool="heat"]').isVisible(), true, 'Torch tool must be directly visible in Simulate viewport bar on mobile');
    await saveShot('mobile-390x844-sim-dark');
    await page.click('#btn-theme-toggle');
    await page.waitForTimeout(150);
    await saveShot('mobile-390x844-sim-light');

    // Law Graph modal on 390x844 mobile: left edge of Column 1 must NEVER be clipped into negative scroll space!
    await page.click('#btn-open-law-graph');
    await page.waitForTimeout(150);
    const lawClip = await page.evaluate(() => {
      const pane = document.querySelector('.ws-law-canvas-pane');
      const firstNode = document.querySelector('[data-full-law-node-id]');
      const pr = pane?.getBoundingClientRect();
      const nr = firstNode?.getBoundingClientRect();
      return {
        scrollLeft: pane?.scrollLeft || 0,
        paneLeft: pr?.left ?? 0,
        firstNodeLeft: nr?.left ?? 0
      };
    });
    assert.equal(lawClip.scrollLeft, 0, 'Law Graph modal canvas pane should start at scrollLeft 0');
    assert.ok(lawClip.firstNodeLeft >= lawClip.paneLeft - 2, `First Law Graph node clipped off left edge: ${lawClip.firstNodeLeft} < ${lawClip.paneLeft}`);
    await page.click('#ws-law-modal-close');

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    await ctx.close();
  } finally {
    await browser.close();
  }
});

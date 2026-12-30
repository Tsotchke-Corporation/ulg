import { chooseWorkshopOption, showWorkshopTask } from './workshopUiHelpers.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG Workshop native Vulkan E2E: template auto-reload, multi-part copy/paste, and all 5 nuclear facilities in-Workshop', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan E2E',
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
    const consoleErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
    page.on('console', (m) => {
      if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 400));
    });

    await page.goto(`${BASE_URL}workshop.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    // 1. Copy & Paste (single + multi-part weld-group remap + CustomMesh + cross-tab storage sync!)
    await showWorkshopTask(page, 'library');
    await page.click('#btn-empty-canvas');
    await page.waitForTimeout(100);
    await page.evaluate(() => {
      window.__ulgWorkshop.loadAssembly({
        id: 'clip-test-base',
        name: 'Clip Test Base',
        environment: 'earth_lab',
        parts: [
          { id: 'base-box', name: 'Cu Base', shape: 'Box', material: 'Cu', pos: [0, 0.12, 0], scale: [0.14, 0.12, 0.14] },
          { id: 'top-cyl', name: 'Al Cap', shape: 'Cylinder', material: 'Al', pos: [0, 0.34, 0], scale: [0.10, 0.10, 0.10] }
        ]
      });
      window.__ulgWorkshop.selectPartIndices([0, 1]);
    });
    await showWorkshopTask(page, 'parts');
    await page.click('#btn-weld-selected');
    await page.click('#btn-copy-part');
    const afterCopy = await page.evaluate(() => ({
      clipCount: window.__ulgWorkshop.getPartsClipboard()?.parts?.length || 0,
      pasteDisabled: document.getElementById('btn-paste-part')?.disabled
    }));
    assert.equal(afterCopy.clipCount, 2);
    assert.equal(afterCopy.pasteDisabled, false);
    await page.locator('#ws-canvas').click({ position: { x: 20, y: 20 } });
    await page.keyboard.press('Control+v');
    const afterPaste = await page.evaluate(() => {
      const asm = window.__ulgWorkshop.getAssembly();
      return {
        count: asm.parts.length,
        origWeld: asm.parts[0]?.weldGroupId,
        pastedWeld0: asm.parts[2]?.weldGroupId,
        pastedWeld1: asm.parts[3]?.weldGroupId,
        dx: (asm.parts[2]?.pos?.[0] ?? 0) - (asm.parts[0]?.pos?.[0] ?? 0)
      };
    });
    assert.equal(afterPaste.count, 4);
    assert.ok(afterPaste.origWeld && afterPaste.pastedWeld0 && afterPaste.origWeld !== afterPaste.pastedWeld0);
    assert.equal(afterPaste.pastedWeld0, afterPaste.pastedWeld1);
    assert.ok(afterPaste.dx > 0.1, `Expected +X offset on pasted group, got dx=${afterPaste.dx}`);

    // 2. Custom Template Auto-Reload on bare reload AND Preset switch persistence
    await showWorkshopTask(page, 'library');
    await page.fill('#inp-tpl-name', 'E2E Reload Rig');
    await page.evaluate(() => { window.__ulgWorkshop.setSimDt(0.002); });
    await page.click('#btn-save-tpl');
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop.getActiveTemplateId()), { timeout: 5_000 });
    await page.evaluate(() => window.__ulgWorkshop.flushTemplateStorage());
    const savedInfo = await page.evaluate(() => ({
      tplId: window.__ulgWorkshop.getActiveTemplateId(),
      dt: window.__ulgWorkshop.getSimDt(),
      url: window.location.href,
      partsCount: window.__ulgWorkshop.getAssembly().parts.length
    }));
    assert.equal(savedInfo.partsCount, 4);
    assert.ok(savedInfo.url.includes(`template=${encodeURIComponent(savedInfo.tplId)}`));

    // Reload bare workshop.html (no query params!) -> must auto-restore saved template!
    await page.goto(`${BASE_URL}workshop.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    await page.evaluate(() => window.__ulgWorkshop.flushTemplateStorage());
    const reloadedTpl = await page.evaluate(() => ({
      tplId: window.__ulgWorkshop.getActiveTemplateId(),
      name: window.__ulgWorkshop.getAssembly().name,
      count: window.__ulgWorkshop.getAssembly().parts.length,
      dt: window.__ulgWorkshop.getSimDt(),
      activeBadge: Boolean(document.querySelector('#tpl-list .tpl-item[aria-current="true"] .badge'))
    }));
    assert.equal(reloadedTpl.tplId, savedInfo.tplId);
    assert.equal(reloadedTpl.name, 'E2E Reload Rig');
    assert.equal(reloadedTpl.count, 4);
    assert.ok(Math.abs(reloadedTpl.dt - 0.002) < 0.0005, `Expected saved dt=0.002 restored, got ${reloadedTpl.dt}`);
    assert.equal(reloadedTpl.activeBadge, true);

    // 2a. Update existing template while localStorage.setItem throws QuotaExceededError -> bare reload recovers UPDATED copy (incl. 5e8 K tempK)!
    await page.evaluate(() => {
      const asm = window.__ulgWorkshop.getAssembly();
      asm.parts.push({ id: 'hot-plasma', name: 'Hot Core', shape: 'Sphere', material: 'H', isotope: 'H-2', pos: [0.8, 0.2, 0], scale: [0.08, 0.08, 0.08], tempK: 5e8 });
      window.__ulgWorkshop.loadAssembly(asm, { activeTemplateId: window.__ulgWorkshop.getActiveTemplateId() });
      window.__origLsSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function setItemBlocked(k, v) {
        if (this === window.localStorage) {
          const err = new Error('QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        }
        return window.__origLsSetItem.call(this, k, v);
      };
    });
    await showWorkshopTask(page, 'library');
    await page.fill('#inp-tpl-name', 'E2E Reload Rig');
    await page.click('#btn-save-tpl');
    await page.evaluate(() => window.__ulgWorkshop.flushTemplateStorage());
    const quotaToast = await page.evaluate(() => document.getElementById('toast-msg')?.textContent || '');
    assert.ok(quotaToast.includes('IndexedDB'), `Expected IndexedDB fallback toast under quota block, got: ${quotaToast}`);

    await page.goto(`${BASE_URL}workshop.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    await page.evaluate(() => window.__ulgWorkshop.flushTemplateStorage());
    await page.waitForFunction(() => window.__ulgWorkshop.getAssembly().parts.length === 5, { timeout: 10_000 });
    const quotaReloaded = await page.evaluate(() => {
      const asm = window.__ulgWorkshop.getAssembly();
      return {
        tplId: window.__ulgWorkshop.getActiveTemplateId(),
        count: asm.parts.length,
        hotTempK: asm.parts.find((p) => p.id === 'hot-plasma')?.tempK || 0
      };
    });
    assert.equal(quotaReloaded.tplId, savedInfo.tplId);
    assert.equal(quotaReloaded.count, 5);
    assert.equal(quotaReloaded.hotTempK, 5e8, '500 MK plasma tempK must survive save + IDB reload without 180 MK cap');

    // 2b. Delete saved template while localStorage is quota-blocked -> bare reload must NOT resurrect it!
    await page.evaluate(() => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function setItemBlocked(k, v) {
        if (this === window.localStorage) {
          const err = new Error('QuotaExceededError');
          err.name = 'QuotaExceededError';
          throw err;
        }
        return orig.call(this, k, v);
      };
    });
    await showWorkshopTask(page, 'library');
    await page.click(`#tpl-list [data-tpl-act="del"][data-tpl-id="${savedInfo.tplId}"]`);
    await page.click('#confirm-delete-template');
    await page.waitForSelector('#delete-template', { state: 'hidden' });
    await page.evaluate(() => window.__ulgWorkshop.flushTemplateStorage());
    await page.goto(`${BASE_URL}workshop.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    await page.evaluate(() => window.__ulgWorkshop.flushTemplateStorage());
    const afterDel = await page.evaluate((deletedId) => ({
      activeId: window.__ulgWorkshop.getActiveTemplateId(),
      stillPresent: (window.__ulgWorkshop.getSavedTemplates?.() || []).some((t) => t.id === deletedId)
    }), savedInfo.tplId);
    assert.equal(afterDel.stillPresent, false, 'Deleted template must never resurrect after quota-blocked reload');
    assert.equal(afterDel.activeId, null);

    // 2c. Large u235-critical-drop save while zoomed out to 15 km -> no workingScaleM pollution + instant reload survives!
    await chooseWorkshopOption(page, '#sel-preset', 'u235-critical-drop');
    await page.click('#btn-load-preset');
    await page.waitForFunction(() => window.__ulgWorkshop.getAssembly().id === 'u235-critical-drop', { timeout: 10_000 });
    const critPartsBefore = await page.evaluate(() => {
      window.__ulgWorkshop.setCamera({ distance: 15000 });
      return window.__ulgWorkshop.getAssembly().parts.length;
    });
    await showWorkshopTask(page, 'library');
    await page.fill('#inp-tpl-name', 'E2E Crit Copy');
    await page.click('#btn-save-tpl');
    // Immediate reload right after click (before awaiting flushTemplateStorage!) to prove sync local commit
    await page.goto(`${BASE_URL}workshop.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    await page.evaluate(() => window.__ulgWorkshop.flushTemplateStorage());
    const critReloaded = await page.evaluate(() => ({
      name: window.__ulgWorkshop.getAssembly().name,
      count: window.__ulgWorkshop.getAssembly().parts.length,
      workingScaleM: window.__ulgWorkshop.getAssembly().workingScaleM ?? null,
      tplId: window.__ulgWorkshop.getActiveTemplateId()
    }));
    assert.equal(critReloaded.name, 'E2E Crit Copy');
    assert.equal(critReloaded.count, critPartsBefore);
    assert.equal(critReloaded.workingScaleM, null, 'Zooming out on an L=0 assembly must not pollute saved workingScaleM');
    // Clean up temporary template
    await showWorkshopTask(page, 'library');
    await page.click(`#tpl-list [data-tpl-act="del"][data-tpl-id="${critReloaded.tplId}"]`);
    await page.click('#confirm-delete-template');
    await page.waitForSelector('#delete-template', { state: 'hidden' });
    await page.evaluate(() => window.__ulgWorkshop.flushTemplateStorage());

    // Switch back to standard preset -> bare reload must NOT snap back to old template
    await chooseWorkshopOption(page, '#sel-preset', 'gear-bearing-bench');
    await page.click('#btn-load-preset');
    await page.waitForFunction(() => window.__ulgWorkshop.getActiveTemplateId() === null, { timeout: 5_000 });
    await page.goto(`${BASE_URL}workshop.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    assert.equal(await page.evaluate(() => window.__ulgWorkshop.getActiveTemplateId()), null);

    // 3. Activate ALL 5 Nuclear Infrastructure Facilities straight inside Workshop (#sel-preset + Labs tab!)
    const facilities = [
      { opt: 'nuclear:iter-q10', fac: 'tokamak' },
      { opt: 'nuclear:w7x-qi-high-iota', fac: 'stellarator' },
      { opt: 'nuclear:lhc-pp-13tev', fac: 'accelerator' },
      { opt: 'nuclear:rbmk-nominal-steam', fac: 'rbmk' },
      { opt: 'nuclear:msr-lftr-nominal', fac: 'msr' }
    ];
    for (const item of facilities) {
      await chooseWorkshopOption(page, '#sel-preset', item.opt);
      await page.click('#btn-load-preset');
      await page.waitForFunction(
        (expectedFac) => {
          const st = window.__ulgWorkshop.getNuclearLabState?.();
          return Boolean(st && st.active && st.facility === expectedFac && st.hasSession);
        },
        item.fac,
        { timeout: 30_000 }
      );
      await page.click('#btn-ws-nuc-step');
      await page.waitForTimeout(250);
      const check = await page.evaluate(() => {
        const png = window.__ulgWorkshop.capturePng();
        const badge = document.getElementById('tab-scale-lab-badge')?.textContent || '';
        const s1 = document.getElementById('ws-nuc-scope-1');
        const s2 = document.getElementById('ws-nuc-scope-2');
        const st = window.__ulgWorkshop.getNuclearLabState?.();
        return {
          pngLen: png ? png.length : 0,
          badge,
          hasScopes: Boolean(s1 && s2 && s1.width >= 200 && s2.width >= 200),
          status: document.getElementById('ws-nuc-status')?.textContent || '',
          hasGpu: Boolean(st?.telemetry?.hasGpuTelemetry || st?.telemetry)
        };
      });
      assert.ok(check.pngLen > 8_000, `Facility ${item.fac} produced tiny/blank render (pngLen=${check.pngLen})`);
      assert.equal(check.badge, 'NUC');
      assert.equal(check.hasScopes, true);
      assert.ok(check.status.length > 0);
    }

    // Trigger MSR Freeze Plug drain + test Paper Light theme & EM sensor toggle on shared canvas!
    await page.click('#btn-ws-msr-drain');
    await page.click('#btn-ws-nuc-step');
    await page.evaluate(() => {
      window.__ulgWorkshop.setEmSensorPreset('thermal');
      window.__ulgWorkshop.setLightsOutState(true);
    });
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      document.documentElement.setAttribute('data-ulg-theme', 'paper-light');
      document.documentElement.setAttribute('data-ulg-theme-mode', 'light');
      window.__ulgWorkshop.setEmSensorPreset('visible');
      window.__ulgWorkshop.setLightsOutState(false);
    });
    await page.waitForTimeout(200);

    // Mobile 390x844 overflow check with Nuclear tab open
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    const mob = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth
    }));
    assert.ok(mob.sw <= mob.cw + 2, `Mobile 390x844 overflow: ${mob.sw} > ${mob.cw}`);

    // Return cleanly to Build CAD -> nuclear lab deactivates and CAD renders cleanly!
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.click('#btn-mode-build');
    await page.waitForTimeout(200);
    const backToCad = await page.evaluate(() => ({
      nucActive: Boolean(window.__ulgWorkshop.getNuclearLabState?.()?.active),
      pngLen: (window.__ulgWorkshop.capturePng() || '').length
    }));
    assert.equal(backToCad.nucActive, false);
    assert.ok(backToCad.pngLen > 8_000, 'CAD canvas must render cleanly after exiting Nuclear Lab');

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    await ctx.close();
  } finally {
    await browser.close();
  }
});

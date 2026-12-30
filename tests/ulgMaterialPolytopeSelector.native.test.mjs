// Native Headless Vulkan E2E Proof for the Single Reusable Periodic Table, Compound/Molecule,
// Isotope & Material Polytope Selector + Nanoscale Ice9 Wulff Polytope Construction across
// Workshop (`workshop.html`), Material Physics Lab (`elements-lab.html`), and Dynamics Toychest (`dynamics.html`).
//
// Run under systemd-run with ULG_RUN_NATIVE_WEBGPU=1 --test-concurrency=1.

import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { chooseWorkshopOption, showWorkshopTask } from './workshopUiHelpers.mjs';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const SHOT_DIR = process.env.ULG_SELECTOR_SHOT_DIR || '';

async function startStaticViteServer() {
  const server = await createServer({
    root: process.cwd(),
    server: { host: '127.0.0.1', port: 0, strictPort: false },
    logLevel: 'silent'
  });
  await server.listen();
  const addr = server.httpServer.address();
  const baseUrl = `http://127.0.0.1:${addr.port}/`;
  return { server, baseUrl };
}

test('Reusable Periodic Table + Compounds/Molecules + Custom Add + Nanoscale Polytope Construction across Workshop, Elements Lab & Dynamics (Native Vulkan)', {
  skip: !RUN_NATIVE ? 'Set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan proof' : false,
  timeout: 180_000
}, async () => {
  const { server, baseUrl } = await startStaticViteServer();
  const browser = await chromium.launch({
    headless: true,
    args: [
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan',
      '--use-gl=angle',
      '--use-angle=vulkan',
      '--ignore-gpu-blocklist',
      '--no-sandbox'
    ]
  });

  const consoleErrors = [];
  const pageErrors = [];
  const context = await browser.newContext({ viewport: { width: 1360, height: 860 } });
  const page = await context.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const saveShot = async (name) => {
    if (!SHOT_DIR) return;
    await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`), fullPage: false });
  };

  try {
    // =========================================================================
    // 1. ULG 3D MATERIAL WORKSHOP: Periodic Table -> C-12 + Diamond A4 -> 1 nm Wulff Polytope Mesh
    // =========================================================================
    await page.goto(`${baseUrl}workshop.html?empty=1`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 25_000, polling: 150 });
    await page.evaluate(() => {
      try { localStorage.removeItem('ulg_custom_material_catalog_v1'); } catch {}
    });

    // Set Schroeder working scale to 1 nm (nanocrystal scale!)
    await page.evaluate(() => {
      window.__ulgWorkshop.setWorkingScaleM(1e-9, { focusCamera: true, syncUrl: false });
    });

    // Open single reusable Material/Polytope selector via Workshop button
    await showWorkshopTask(page, 'create');
    await page.click('#btn-open-add-mat-selector');
    await page.waitForSelector('.ulg-mps-modal.open .pt-cell', { timeout: 10_000 });

    const ptCountWs = await page.locator('.ulg-mps-modal.open .pt-cell').count();
    assert.equal(ptCountWs, 118, `Expected 118 IUPAC periodic table cells in Workshop selector, got ${ptCountWs}`);

    // Pick Carbon (Z=6), Isotope C-12, Polytope diamond-A4
    await page.click('.ulg-mps-modal.open .pt-cell[data-z="6"]');
    await page.selectOption('.ulg-mps-modal.open [data-mps-isotope-select="1"]', 'C-12');
    await page.selectOption('.ulg-mps-modal.open [data-mps-polytope-select="1"]', 'diamond-A4');
    await page.waitForTimeout(150);

    const diamondTitle = await page.textContent('.ulg-mps-modal.open [data-mps-selected-title="1"]');
    assert.ok(diamondTitle && diamondTitle.includes('C-12') && /Diamond/i.test(diamondTitle), `Unexpected diamond title: ${diamondTitle}`);
    const wulffLinesDiamond = await page.locator('.ulg-mps-modal.open .ulg-mps-wulff-svg line').count();
    assert.ok(wulffLinesDiamond >= 8, `Expected live SVG Wulff wireframe lines for diamond-A4, got ${wulffLinesDiamond}`);
    await saveShot('selector_01_pt_carbon_diamond');

    // Spawn directly as watertight nanoscale 3D Crystal Polytope Mesh!
    await page.click('.ulg-mps-modal.open [data-mps-spawn-polytope="1"]');
    await page.waitForTimeout(200);

    const nanoCheck = await page.evaluate(async () => {
      const asm = window.__ulgWorkshop.getAssembly();
      const p0 = asm.parts[0];
      const lg = window.__ulgWorkshop.getEntityLawGraph(0);
      // Step 4 GPU frames in Simulate mode to verify live WebGPU simulation at nanoscale!
      window.__ulgWorkshop.setMode('simulate');
      await window.__ulgWorkshop.stepOnce(4);
      const tel = window.__ulgWorkshop.getTelemetry();
      window.__ulgWorkshop.setMode('build');
      return {
        partCount: asm.parts.length,
        shape: p0?.shape,
        material: p0?.material,
        isotope: p0?.isotope,
        polytopeId: p0?.polytopeId,
        vertCount: p0?.customMesh?.verts?.length || 0,
        faceCount: p0?.customMesh?.faces?.length || 0,
        scaleX: p0?.scale?.[0] || 0,
        scaleRegimeNote: lg?.scaleRegimeNote || '',
        gateReason: lg?.nodes?.find((n) => n.id === 'gate1-mat')?.reason || '',
        simActiveBodies: tel?.activeBodies ?? 0
      };
    });
    console.log('SELECTOR_NANO_DIAMOND_PROOF=' + JSON.stringify(nanoCheck));
    assert.equal(nanoCheck.partCount, 1);
    assert.equal(nanoCheck.shape, 'CustomMesh');
    assert.equal(nanoCheck.material, 'C');
    assert.equal(nanoCheck.isotope, 'C-12');
    assert.equal(nanoCheck.polytopeId, 'diamond-A4');
    assert.ok(nanoCheck.vertCount >= 6 && nanoCheck.faceCount >= 8, `Watertight Wulff mesh expected, got ${nanoCheck.vertCount}v/${nanoCheck.faceCount}f`);
    assert.ok(nanoCheck.scaleX > 5e-11 && nanoCheck.scaleX < 1e-8, `Nanoscale diamond radius expected (~0.16 nm), got ${nanoCheck.scaleX}`);
    assert.ok(nanoCheck.gateReason.includes('diamond-A4') && nanoCheck.gateReason.includes('Fd-3m'));
    await saveShot('selector_02_nanoscale_diamond_wulff');

    // =========================================================================
    // 2. COMPOUNDS & MOLECULES TAB: Define & Add New Custom Compound (`TiB2`) -> Persist & Spawn!
    // =========================================================================
    await showWorkshopTask(page, 'create');
    await page.click('#btn-open-add-mat-selector');
    await page.waitForSelector('.ulg-mps-modal.open [data-mps-tab="compounds"]', { timeout: 10_000 });
    await page.click('.ulg-mps-modal.open [data-mps-tab="compounds"]');
    await page.waitForSelector('.ulg-mps-modal.open [data-compound-key="H2O"]', { timeout: 5_000 });

    const builtInCount = await page.locator('.ulg-mps-modal.open .ulg-mps-comp-card').count();
    assert.ok(builtInCount >= 45, `Expected >= 45 built-in compounds in Compounds tab, got ${builtInCount}`);

    // Open Define & Add New Compound form
    await page.click('.ulg-mps-modal.open [data-mps-toggle-creator="1"]');
    await page.fill('.ulg-mps-modal.open [data-mps-new-formula="1"]', 'TiB2');
    await page.fill('.ulg-mps-modal.open [data-mps-new-name="1"]', 'Titanium Diboride');
    await page.selectOption('.ulg-mps-modal.open [data-mps-new-category="1"]', 'carbides-semis');
    await page.selectOption('.ulg-mps-modal.open [data-mps-new-polytope="1"]', 'hcp-A3');
    await page.waitForTimeout(150);

    const previewTxt = await page.textContent('.ulg-mps-modal.open [data-mps-creator-preview="1"]');
    assert.ok(previewTxt && previewTxt.includes('TiB₂') && previewTxt.includes('hcp-A3'), `Unexpected creator preview: ${previewTxt}`);
    await saveShot('selector_03_compounds_define_new');

    // Save custom compound to shared catalog & spawn as crystal polytope!
    await page.click('.ulg-mps-modal.open [data-mps-save-compound="1"]');
    await page.waitForSelector('.ulg-mps-modal.open [data-compound-key="TiB2"]', { timeout: 5_000 });
    await saveShot('selector_04_compounds_custom_added');

    await page.click('.ulg-mps-modal.open [data-mps-spawn-polytope="1"]');
    await page.waitForTimeout(200);

    const customSpawnCheck = await page.evaluate(() => {
      const asm = window.__ulgWorkshop.getAssembly();
      const custom = window.__ulgWorkshop.getCustomCompounds();
      const p1 = asm.parts[1];
      return {
        partCount: asm.parts.length,
        p1Mat: p1?.material,
        p1Poly: p1?.polytopeId,
        p1Shape: p1?.shape,
        customKeys: custom.map((c) => c.key),
        inAddDropdown: Array.from(document.getElementById('sel-add-mat')?.options || []).some((o) => o.value === 'TiB2')
      };
    });
    console.log('SELECTOR_CUSTOM_COMPOUND_WORKSHOP=' + JSON.stringify(customSpawnCheck));
    assert.equal(customSpawnCheck.partCount, 2);
    assert.equal(customSpawnCheck.p1Mat, 'TiB2');
    assert.equal(customSpawnCheck.p1Poly, 'hcp-A3');
    assert.equal(customSpawnCheck.p1Shape, 'CustomMesh');
    assert.ok(customSpawnCheck.customKeys.includes('TiB2'));
    assert.equal(customSpawnCheck.inAddDropdown, true);

    // =========================================================================
    // 2B. DURABLE TEMPLATE SAVE & RELOAD SURVIVAL (localStorage quota recovery + IndexedDB hydration + 6LiD prefab!)
    // =========================================================================
    await showWorkshopTask(page, 'create');
    await chooseWorkshopOption(page, '#sel-add-mat', 'Li6D');
    await page.click('[data-add-shape="Sphere"]');
    await page.waitForTimeout(120);
    await showWorkshopTask(page, 'library');
    await page.fill('#inp-tpl-name', 'Durable 6LiD Assembly');
    // Simulate localStorage clogged by Studio's rebuildable SPH cache key before saving!
    await page.evaluate(() => {
      try { window.localStorage.setItem('peercompute.ulg.sph-static-table-cache.v1', 'S'.repeat(250_000)); } catch {}
    });
    await page.click('#btn-save-tpl');
    await page.waitForSelector('#tpl-list .tpl-item', { timeout: 5_000 });
    // Re-saving under the same name must update in place (1 entry, zero duplicates!)
    await page.click('#btn-save-tpl');
    await page.waitForTimeout(200);
    const beforeReloadTpl = await page.evaluate(() => ({
      count: document.querySelectorAll('#tpl-list .tpl-item').length,
      text: document.getElementById('tpl-list')?.textContent || '',
      hasLocal: Boolean(window.localStorage.getItem('ulg_workshop_emergent_templates_v1'))
    }));
    assert.equal(beforeReloadTpl.count, 1, `Re-saving under same name must update in place (got ${beforeReloadTpl.count})`);
    assert.equal(beforeReloadTpl.hasLocal, true);

    // Simulate localStorage wiped/unavailable on next boot — IndexedDB backup MUST restore template across reload!
    await page.evaluate(() => {
      window.localStorage.removeItem('ulg_workshop_emergent_templates_v1');
    });
    await page.reload({ waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 25_000, polling: 150 });
    await showWorkshopTask(page, 'library');
    await page.waitForSelector('#tpl-list .tpl-item', { timeout: 10_000 });
    await page.click('#tpl-list [data-tpl-act="load"]');
    await page.waitForTimeout(200);
    const afterReloadTpl = await page.evaluate(() => {
      const asm = window.__ulgWorkshop.getAssembly();
      return {
        tplCount: document.querySelectorAll('#tpl-list .tpl-item').length,
        name: asm.name,
        partCount: asm.parts.length,
        hasLi6D: asm.parts.some((p) => p.material === 'Li6D'),
        hasTiB2: asm.parts.some((p) => p.material === 'TiB2')
      };
    });
    console.log('WORKSHOP_TEMPLATE_RELOAD_PROOF=' + JSON.stringify(afterReloadTpl));
    assert.equal(afterReloadTpl.tplCount, 1, 'Saved template must survive reload via IndexedDB even if localStorage lost it');
    assert.equal(afterReloadTpl.name, 'Durable 6LiD Assembly');
    assert.equal(afterReloadTpl.partCount, 3);
    assert.equal(afterReloadTpl.hasLi6D, true, 'Reloaded template must preserve Li6D prefab material');
    assert.equal(afterReloadTpl.hasTiB2, true, 'Reloaded template must preserve custom TiB2 polytope part');

    // =========================================================================
    // 3. CROSS-APP REUSE: Material Physics Lab (`elements-lab.html`) uses the EXACT SAME Component & Custom Catalog!
    // =========================================================================
    await page.goto(`${baseUrl}elements-lab.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForSelector('#open-pt-btn', { timeout: 20_000 });
    await page.click('#open-pt-btn');
    await page.waitForSelector('#pt-modal.open #iupac-pt-grid .pt-cell', { timeout: 10_000 });

    const elabCheck = await page.evaluate(() => ({
      modalOpen: document.getElementById('pt-modal')?.classList.contains('open'),
      hasSharedRoot: document.getElementById('pt-modal')?.dataset?.ulgMpsRoot === '1',
      iupacCount: document.querySelectorAll('#iupac-pt-grid .pt-cell').length
    }));
    assert.equal(elabCheck.modalOpen, true);
    assert.equal(elabCheck.hasSharedRoot, true, 'Elements Lab must mount the single reusable ulgMaterialPolytopeSelector component!');
    assert.equal(elabCheck.iupacCount, 118);

    // Switch to Compounds tab in Elements Lab & verify TiB2 added in Workshop is present!
    await page.click('#pt-modal [data-mps-tab="compounds"]');
    await page.waitForSelector('#pt-modal [data-compound-key="TiB2"]', { timeout: 5_000 });
    await page.click('#pt-modal-close');
    const elabClosed = await page.evaluate(() => !document.getElementById('pt-modal')?.classList.contains('open'));
    assert.equal(elabClosed, true);
    console.log('SELECTOR_CROSS_APP_ELEMENTS_LAB=' + JSON.stringify({ ...elabCheck, tib2VisibleInLab: true, closedCleanly: elabClosed }));

    // =========================================================================
    // 4. CROSS-APP REUSE: Material Dynamics Toychest (`dynamics.html`) uses the EXACT SAME Component & Custom Catalog!
    // =========================================================================
    await page.goto(`${baseUrl}dynamics.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForSelector('#btn-open-dyn-mat-selector', { timeout: 25_000 });
    await page.waitForFunction(() => Boolean(window.__ulgDynamicsDemo), null, { timeout: 25_000, polling: 150 });

    const dynPaletteHasTiB2 = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#dyn-mat-grid .mat-chip')).some((el) => el.textContent.includes('TiB2'))
    );
    assert.equal(dynPaletteHasTiB2, true, 'Custom TiB2 added in Workshop must appear automatically in Dynamics Toychest palette!');

    await page.click('#btn-open-dyn-mat-selector');
    await page.waitForSelector('.ulg-mps-modal.open [data-mps-tab="compounds"]', { timeout: 10_000 });
    await page.click('.ulg-mps-modal.open [data-mps-tab="compounds"]');
    await page.waitForSelector('.ulg-mps-modal.open [data-compound-key="TiB2"]', { timeout: 5_000 });
    await page.click('.ulg-mps-modal.open [data-compound-key="TiB2"]');
    await page.click('.ulg-mps-modal.open [data-mps-apply="1"]');
    await page.waitForTimeout(150);

    const dynSelected = await page.evaluate(() => window.__ulgDynamicsDemo.getState()?.params?.selectedMaterial || '');
    assert.equal(dynSelected, 'TiB2', `Dynamics Toychest must apply selected custom compound TiB2 (got ${dynSelected})`);
    console.log('SELECTOR_CROSS_APP_DYNAMICS=' + JSON.stringify({ dynPaletteHasTiB2, dynSelected }));

    assert.equal(pageErrors.length, 0, `Page errors across Workshop/ElementsLab/Dynamics: ${pageErrors.join(' | ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors across Workshop/ElementsLab/Dynamics: ${consoleErrors.join(' | ')}`);
  } finally {
    await context.close();
    await browser.close();
    await server.close();
  }
});

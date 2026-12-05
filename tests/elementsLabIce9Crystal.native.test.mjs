import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = (process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173').replace(/\/$/, '');
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SCREENSHOT_DIR = process.env.ULG_LAB_SHOT_DIR || '';

async function launchHeadlessVulkanChrome() {
  const { chromium } = await import('@playwright/test');
  const env = { ...process.env };
  delete env.DISPLAY;
  delete env.WAYLAND_DISPLAY;
  delete env.XAUTHORITY;
  return chromium.launch({
    executablePath: CHROME,
    headless: true,
    env,
    args: [
      '--headless=new',
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan,UseSkiaRenderer',
      '--use-gl=angle',
      '--use-angle=vulkan',
      '--disable-gpu-sandbox',
      '--ignore-gpu-blocklist'
    ]
  });
}

async function captureAndHashCanvas(page, stem) {
  await page.waitForTimeout(160);
  const imgInfo = await page.evaluate(async () => {
    const dataUrl = await window.__ulgElementsLabApi.captureCanvasDataUrl();
    const img = new Image();
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = () => rej(new Error(`Failed to decode canvas dataUrl (len=${String(dataUrl || '').length})`));
      img.src = dataUrl;
    });
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 100;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    let sumR = 0; let sumG = 0; let sumB = 0; let maxSpread = 0;
    const sample = [];
    for (let i = 0; i < px.length; i += 4) {
      const r = px[i]; const g = px[i + 1]; const b = px[i + 2];
      sumR += r; sumG += g; sumB += b;
      const sp = Math.max(r, g, b) - Math.min(r, g, b);
      if (sp > maxSpread) maxSpread = sp;
      if ((i / 4) % 16 === 0) sample.push(r, g, b);
    }
    const n = px.length / 4;
    return {
      dataUrl,
      meanRgb: [sumR / n, sumG / n, sumB / n],
      maxChromaSpread: maxSpread,
      sample
    };
  });
  if (SCREENSHOT_DIR && stem) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const b64 = String(imgInfo.dataUrl || '').replace(/^data:image\/png;base64,/, '');
    if (b64.length > 100) {
      fs.writeFileSync(path.join(SCREENSHOT_DIR, `${stem}-gpu.png`), Buffer.from(b64, 'base64'));
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, `${stem}-full.png`) });
  }
  return imgInfo;
}

function sampleDiffFraction(a, b, threshold = 10) {
  const n = Math.min(a.length, b.length);
  let diff = 0;
  let pixels = 0;
  for (let i = 0; i + 2 < n; i += 3) {
    pixels += 1;
    if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > threshold) {
      diff += 1;
    }
  }
  return pixels > 0 ? diff / pixels : 0;
}

test('Ice9 Root-Node Crystal Compendium & Material Physics Lab Backfeed on native Vulkan WebGPU (Bi Hopper, C Diamond/Graphite/Coal, AlON Transparent Aluminum, H2O Ice Ih/IX/VII + DOM/Lifecycle/Mobile)', {
  skip: !RUN_NATIVE,
  timeout: 240_000
}, async () => {
  const browser = await launchHeadlessVulkanChrome();
  const pageErrors = [];
  const consoleErrors = [];
  try {
    const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', (e) => { console.error('[pageerror]', e.message); pageErrors.push(e.message); });
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        console.error('[console.error]', msg.text());
        consoleErrors.push(msg.text());
      }
    });

    // 1. Bismuth (Z=83) Rhombohedral A7 Hopper + Airy Bi2O3 Thin-Film Iridescence (incl. ?filmNm=150 deep link!)
    await page.goto(`${BASE_URL}/elements-lab.html?el=Bi&tab=crystal&view=habit&crystal=rhombohedral-A7-hopper&filmNm=150`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => window.__ulgElementsLabState?.Z === 83 && window.__ulgElementsLabState?.ice9State?.activeStructureId === 'rhombohedral-A7-hopper',
      null,
      { timeout: 90_000 }
    );
    await page.evaluate(() => window.__ulgElementsLabApi.setCamera(0.62, 0.36, 2.75));
    const biState = await page.evaluate(() => ({
      ice9: window.__ulgElementsLabState.ice9State,
      registeredModules: window.__ulgElementsLabState.registeredModules,
      lastAtlasActiveIce9StructureId: window.__ulgElementsLabState.lastAtlasActiveIce9StructureId,
      lastAtlasIce9PolymorphBands: window.__ulgElementsLabState.lastAtlasIce9PolymorphBands,
      mech: window.__ulgElementsLabState.bundle.mechanical,
      em: {
        isMetal: window.__ulgElementsLabState.bundle.electromagnetic.isMetal,
        thinFilmOptics: window.__ulgElementsLabState.bundle.electromagnetic.thinFilmOptics
      },
      closureCount: window.__ulgElementsLabState.closureCount
    }));
    console.log('[ice9-bi-hopper]', JSON.stringify({
      id: biState.ice9.activeStructureId,
      verts: biState.ice9.meshVertexCount,
      rho: Math.round(biState.mech.densityKgPerM3),
      K_GPa: Number((biState.mech.bulkModulusPa * 1e-9).toFixed(1)),
      oxide: biState.em.thinFilmOptics?.oxideFormula,
      filmNm: biState.em.thinFilmOptics?.thicknessNm,
      oxideN550: Number(biState.em.thinFilmOptics?.oxideIor550?.toFixed(2)),
      atlasIce9: biState.lastAtlasActiveIce9StructureId,
      atlasBands: biState.lastAtlasIce9PolymorphBands?.length,
      closureCount: biState.closureCount
    }));
    assert.ok(biState.registeredModules.includes('ice9-crystal-compendium@1'), 'Ice9 simulation module must be registered');
    assert.ok(biState.ice9.meshVertexCount > 300, 'Bi hopper crystal must have stepped terrace mesh');
    assert.equal(biState.em.thinFilmOptics?.oxideFormula, 'Bi2O3');
    assert.equal(Math.round(biState.em.thinFilmOptics.thicknessNm), 150, '?filmNm=150 deep link must apply on boot');
    assert.ok(biState.em.thinFilmOptics.oxideIor550 > 2.0);
    assert.equal(biState.lastAtlasActiveIce9StructureId, 'rhombohedral-A7-hopper');
    assert.ok(biState.lastAtlasIce9PolymorphBands.length >= 2);
    assert.ok(biState.closureCount >= 1, 'Ice9 crystal closure must register on ClosureRegistry');

    // Set canonical 98 nm film and capture iridescent vs bare 0 nm strictly measuring crystal pixels!
    await page.evaluate(() => window.__ulgElementsLabApi.setOxideFilmNm(98));
    const biIridescentShot = await captureAndHashCanvas(page, '01-bi-hopper-iridescent-98nm');
    await page.evaluate(() => window.__ulgElementsLabApi.setOxideFilmNm(0));
    const biBareShot = await captureAndHashCanvas(page, '02-bi-hopper-bare-0nm');
    const biDiff = sampleDiffFraction(biIridescentShot.sample, biBareShot.sample, 12);
    // Measure chroma spread ONLY on pixels that changed between 98nm & 0nm (strictly crystal pixels, zero backdrop!)
    let crystalMaxSpread98 = 0;
    let crystalMaxSpread0 = 0;
    let crystalChangedPx = 0;
    for (let i = 0; i + 2 < biIridescentShot.sample.length; i += 3) {
      const dr = Math.abs(biIridescentShot.sample[i] - biBareShot.sample[i]);
      const dg = Math.abs(biIridescentShot.sample[i + 1] - biBareShot.sample[i + 1]);
      const db = Math.abs(biIridescentShot.sample[i + 2] - biBareShot.sample[i + 2]);
      if (dr + dg + db > 12) {
        crystalChangedPx += 1;
        const sp98 = Math.max(biIridescentShot.sample[i], biIridescentShot.sample[i + 1], biIridescentShot.sample[i + 2])
          - Math.min(biIridescentShot.sample[i], biIridescentShot.sample[i + 1], biIridescentShot.sample[i + 2]);
        const sp0 = Math.max(biBareShot.sample[i], biBareShot.sample[i + 1], biBareShot.sample[i + 2])
          - Math.min(biBareShot.sample[i], biBareShot.sample[i + 1], biBareShot.sample[i + 2]);
        if (sp98 > crystalMaxSpread98) crystalMaxSpread98 = sp98;
        if (sp0 > crystalMaxSpread0) crystalMaxSpread0 = sp0;
      }
    }
    console.log('[ice9-bi-film-diff]', JSON.stringify({ biDiff: Number(biDiff.toFixed(4)), crystalChangedPx, crystalMaxSpread98, crystalMaxSpread0 }));
    assert.ok(biDiff > 0.08, `Bi2O3 film 98nm vs 0nm must visually shift Airy interference, diff=${biDiff}`);
    assert.ok(crystalMaxSpread98 >= 24 && crystalMaxSpread98 > crystalMaxSpread0, `Bi 98nm crystal pixels must have stronger chroma (${crystalMaxSpread98}) than bare 0nm (${crystalMaxSpread0})`);

    // 2. Carbon (Z=6) Polymorph Comparison: Diamond (A4) vs Graphite (A9) vs Amorphous Coal
    await page.evaluate(async () => {
      await window.__ulgElementsLabApi.solveElement(6, null);
      await window.__ulgElementsLabApi.setCrystalStructure('diamond-A4', { switchToHabit: true });
      window.__ulgElementsLabApi.setCamera(0.55, 0.34, 2.70);
    });
    const cDiamond = await page.evaluate(() => ({
      hash: window.__ulgElementsLabState.bundle.closureHash,
      mech: window.__ulgElementsLabState.bundle.mechanical,
      em: window.__ulgElementsLabState.bundle.electromagnetic,
      th: window.__ulgElementsLabState.bundle.thermodynamic
    }));
    const cDiamondShot = await captureAndHashCanvas(page, '03-c-diamond-a4');

    // Exercise real DOM #ice9-crystal-select change event to switch Diamond -> Graphite!
    await page.selectOption('#ice9-crystal-select', 'graphite-A9');
    await page.waitForFunction(
      () => window.__ulgElementsLabState?.ice9State?.activeStructureId === 'graphite-A9',
      null,
      { timeout: 60_000 }
    );
    await page.evaluate(() => window.__ulgElementsLabApi.setCamera(0.55, 0.34, 2.75));
    const cGraphite = await page.evaluate(() => ({
      hash: window.__ulgElementsLabState.bundle.closureHash,
      mech: window.__ulgElementsLabState.bundle.mechanical,
      em: window.__ulgElementsLabState.bundle.electromagnetic,
      th: window.__ulgElementsLabState.bundle.thermodynamic
    }));
    const cGraphiteShot = await captureAndHashCanvas(page, '04-c-graphite-a9');

    await page.evaluate(async () => {
      await window.__ulgElementsLabApi.setCrystalStructure('amorphous-coal', { switchToHabit: true });
      window.__ulgElementsLabApi.setCamera(0.55, 0.34, 2.75);
    });
    const cCoal = await page.evaluate(() => ({
      hash: window.__ulgElementsLabState.bundle.closureHash,
      mech: window.__ulgElementsLabState.bundle.mechanical,
      em: window.__ulgElementsLabState.bundle.electromagnetic,
      th: window.__ulgElementsLabState.bundle.thermodynamic
    }));
    const cCoalShot = await captureAndHashCanvas(page, '05-c-amorphous-coal');

    console.log('[ice9-carbon-polymorphs]', JSON.stringify({
      diamond: { rho: Math.round(cDiamond.mech.densityKgPerM3), K: Math.round(cDiamond.mech.bulkModulusPa * 1e-9), Eg: Number(cDiamond.em.bandGapEv.toFixed(2)), kTh: Number(cDiamond.th.thermalConductivityWPerMK.toFixed(1)) },
      graphite: { rho: Math.round(cGraphite.mech.densityKgPerM3), K: Math.round(cGraphite.mech.bulkModulusPa * 1e-9), Eg: Number(cGraphite.em.bandGapEv.toFixed(2)), sigma: Math.round(cGraphite.em.electricalConductivitySPerM), Tc: cGraphite.em.superconductingTcK },
      coal: { rho: Math.round(cCoal.mech.densityKgPerM3), K: Math.round(cCoal.mech.bulkModulusPa * 1e-9), Eg: Number(cCoal.em.bandGapEv.toFixed(2)), kTh: Number(cCoal.th.thermalConductivityWPerMK.toFixed(1)) }
    }));

    assert.ok(cDiamond.mech.densityKgPerM3 > cGraphite.mech.densityKgPerM3, 'rho(Diamond) > rho(Graphite)');
    assert.ok(cGraphite.mech.densityKgPerM3 > cCoal.mech.densityKgPerM3, 'rho(Graphite) > rho(Coal)');
    assert.ok(cDiamond.mech.bulkModulusPa > cGraphite.mech.bulkModulusPa * 3.0, 'K(Diamond) >> K(Graphite)');
    assert.ok(cDiamond.mech.bulkModulusPa > cCoal.mech.bulkModulusPa * 3.0, 'K(Diamond) >> K(Coal)');
    assert.ok(cDiamond.em.bandGapEv > 3.5, `Diamond must be wide-gap insulator, got ${cDiamond.em.bandGapEv}`);
    assert.equal(cGraphite.em.bandGapEv, 0, 'Graphite must be Dirac semimetal (E_g=0)');
    assert.ok(cGraphite.em.electricalConductivitySPerM < 2.0e7, `Graphite sigma must be semimetallic, got ${cGraphite.em.electricalConductivitySPerM}`);
    assert.equal(cGraphite.em.superconductingTcK, 0, 'Graphite must have BCS T_c = 0');
    assert.ok(cCoal.em.bandGapEv > 0 && cCoal.em.bandGapEv < 1.5, `Coal must be narrow-gap visible absorber, got ${cCoal.em.bandGapEv}`);
    assert.ok(cCoal.th.thermalConductivityWPerMK < cDiamond.th.thermalConductivityWPerMK, 'Disordered coal must have lower thermal conductivity than diamond');
    assert.notEqual(cDiamond.hash, cGraphite.hash, 'Polymorphs must produce distinct closureHash keys');
    assert.notEqual(cGraphite.hash, cCoal.hash, 'Polymorphs must produce distinct closureHash keys');
    assert.ok(sampleDiffFraction(cDiamondShot.sample, cCoalShot.sample, 12) > 0.10, 'Diamond vs Coal must render visibly distinct 3D crystals');

    // Verify Carbon Amorphous Coal unit-cell backfeed renders non-blank & distinct in crystal:lattice!
    await page.evaluate(() => window.__ulgElementsLabApi.setCrystalViewMode('lattice'));
    const cCoalLatticeShot = await captureAndHashCanvas(page, '06-c-coal-unit-cell');
    assert.ok(sampleDiffFraction(cCoalShot.sample, cCoalLatticeShot.sample, 12) > 0.08, 'Unit cell view must render visibly distinct from habit view');

    // 3. Transparent Aluminum (AlON = Al23O27N5, Cubic Spinel H11)
    await page.evaluate(async () => {
      const chip = document.querySelector('[data-hero-compound="AlON"]');
      chip?.click();
    });
    await page.waitForFunction(
      () => window.__ulgElementsLabState?.bundle?.family === 'compound'
        && window.__ulgElementsLabState?.bundle?.mechanical?.ice9StructureId === 'cubic-spinel-H11',
      null,
      { timeout: 60_000 }
    );
    await page.evaluate(() => window.__ulgElementsLabApi.setCamera(0.58, 0.34, 2.75));
    const alonState = await page.evaluate(() => ({
      formula: window.__ulgElementsLabState.bundle.formula,
      materialKey: window.__ulgElementsLabState.bundle.materialKey,
      mech: window.__ulgElementsLabState.bundle.mechanical,
      plot1Title: document.getElementById('plot1-title')?.textContent || '',
      em: {
        isMetal: window.__ulgElementsLabState.bundle.electromagnetic.isMetal,
        bandGapEv: window.__ulgElementsLabState.bundle.electromagnetic.bandGapEv,
        n550: window.__ulgElementsLabState.bundle.electromagnetic.refractiveIndex550Nm
      }
    }));
    console.log('[ice9-alon-spinel]', JSON.stringify({
      formula: alonState.formula,
      materialKey: alonState.materialKey,
      struct: alonState.mech.crystalStructure,
      iso: alonState.mech.opticallyIsotropic,
      rho: Math.round(alonState.mech.densityKgPerM3),
      K_GPa: Math.round(alonState.mech.bulkModulusPa * 1e-9),
      Eg: Number(alonState.em.bandGapEv.toFixed(2)),
      n550: Number(alonState.em.n550.toFixed(3)),
      plot1Title: alonState.plot1Title
    }));
    assert.equal(alonState.mech.crystalStructure, 'cubic-spinel-H11');
    assert.equal(alonState.mech.opticallyIsotropic, true);
    assert.equal(alonState.em.isMetal, false);
    assert.ok(alonState.em.bandGapEv > 4.5, `AlON must be wide-gap transparent ceramic, got ${alonState.em.bandGapEv}`);
    assert.ok(alonState.mech.densityKgPerM3 > 2800 && alonState.mech.densityKgPerM3 < 4600);
    assert.ok(alonState.plot1Title.includes('AlON'), `Plot 1 must refresh for compound habit view, got "${alonState.plot1Title}"`);
    const alonShot = await captureAndHashCanvas(page, '07-alon-transparent-aluminum-spinel');
    assert.ok(sampleDiffFraction(cCoalShot.sample, alonShot.sample, 12) > 0.10, 'AlON spinel must render visibly distinct from Coal');

    // 4. Water Ice Polymorphs: Ice Ih vs Ice IX vs Ice VII
    await page.evaluate(async () => {
      const chip = document.querySelector('[data-hero-compound="H2O"][data-hero-crystal="ice-IX"]');
      chip?.click();
    });
    await page.waitForFunction(
      () => window.__ulgElementsLabState?.bundle?.family === 'compound'
        && window.__ulgElementsLabState?.bundle?.materialKey === 'H2O'
        && window.__ulgElementsLabState?.bundle?.mechanical?.ice9StructureId === 'ice-IX',
      null,
      { timeout: 60_000 }
    );
    await page.evaluate(() => window.__ulgElementsLabApi.setCamera(0.56, 0.34, 2.75));
    const iceIX = await page.evaluate(() => window.__ulgElementsLabState.bundle);
    const iceIxShot = await captureAndHashCanvas(page, '08-h2o-ice-ix');
    assert.ok(sampleDiffFraction(alonShot.sample, iceIxShot.sample, 10) > 0.05, 'Ice IX must render visibly distinct from AlON');

    await page.evaluate(async () => {
      await window.__ulgElementsLabApi.setCrystalStructure('ice-Ih', { switchToHabit: true });
    });
    const iceIh = await page.evaluate(() => window.__ulgElementsLabState.bundle);
    const iceIhShot = await captureAndHashCanvas(page, null);
    assert.ok(sampleDiffFraction(iceIxShot.sample, iceIhShot.sample, 10) > 0.04, 'Ice Ih vs Ice IX must render distinct habits');

    await page.evaluate(async () => {
      await window.__ulgElementsLabApi.setCrystalStructure('ice-VII', { switchToHabit: true });
    });
    const iceVII = await page.evaluate(() => window.__ulgElementsLabState.bundle);
    const iceViiShot = await captureAndHashCanvas(page, null);
    assert.ok(sampleDiffFraction(iceIhShot.sample, iceViiShot.sample, 10) > 0.04, 'Ice VII vs Ice Ih must render distinct habits');

    console.log('[ice9-h2o-polymorphs]', JSON.stringify({
      iceIhRho: Math.round(iceIh.mechanical.densityKgPerM3),
      iceIXRho: Math.round(iceIX.mechanical.densityKgPerM3),
      iceVIIRho: Math.round(iceVII.mechanical.densityKgPerM3)
    }));
    assert.ok(iceIh.mechanical.densityKgPerM3 < iceIX.mechanical.densityKgPerM3, 'rho(Ice Ih) < rho(Ice IX)');
    assert.ok(iceIX.mechanical.densityKgPerM3 < iceVII.mechanical.densityKgPerM3, 'rho(Ice IX) < rho(Ice VII)');
    assert.notEqual(iceIh.closureHash, iceIX.closureHash, 'Ice Ih & IX must have distinct closureHash');
    assert.notEqual(iceIX.closureHash, iceVII.closureHash, 'Ice IX & VII must have distinct closureHash');

    // 5. Reaction Combiner resets stale Ice9 crystal & thin-film overrides cleanly!
    await page.evaluate(async () => {
      await window.__ulgElementsLabApi.solveElement(83, null);
      await window.__ulgElementsLabApi.setCrystalStructure('rhombohedral-A7-hopper', { switchToHabit: true, filmNm: 110 });
    });
    await page.click('#hero-presets [data-hero-react="HCl|NaOH"]');
    await page.waitForFunction(
      () => window.__ulgElementsLabState?.bundle?.family === 'compound'
        && window.__ulgElementsLabState?.ice9State?.selectedCrystalId === null
        && window.__ulgElementsLabState?.ice9State?.oxideFilmThicknessNm === null,
      null,
      { timeout: 90_000 }
    );

    // 6. Unknown ?crystal=bogus_id fails closed cleanly (select NOT blank, valid fallback structure) + mobile <= 767px layout check!
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`${BASE_URL}/elements-lab.html?el=Fe&tab=crystal&view=habit&crystal=bogus_unknown_id`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => window.__ulgElementsLabState?.Z === 26 && window.__ulgElementsLabState?.ice9State?.activeStructureId === 'bcc-A2',
      null,
      { timeout: 90_000 }
    );
    const mobileAudit = await page.evaluate(() => {
      const sel = document.getElementById('ice9-crystal-select');
      const btn = document.getElementById('ice9-view-habit-btn');
      const selCs = sel ? getComputedStyle(sel) : null;
      const btnCs = btn ? getComputedStyle(btn) : null;
      return {
        selectedCrystalId: window.__ulgElementsLabState.ice9State.selectedCrystalId,
        activeStructureId: window.__ulgElementsLabState.ice9State.activeStructureId,
        selectValue: sel?.value,
        selectIdx: sel?.selectedIndex,
        selectFontSizePx: selCs ? parseFloat(selCs.fontSize) : 0,
        selectMinH: selCs ? parseFloat(selCs.minHeight) : 0,
        btnMinH: btnCs ? parseFloat(btnCs.minHeight) : 0,
        btnAria: btn?.getAttribute('aria-label') || ''
      };
    });
    console.log('[ice9-mobile-unknown-audit]', JSON.stringify(mobileAudit));
    assert.equal(mobileAudit.selectedCrystalId, null);
    assert.equal(mobileAudit.activeStructureId, 'bcc-A2');
    assert.equal(mobileAudit.selectValue, 'auto');
    assert.ok(mobileAudit.selectIdx >= 0, 'dropdown must never go blank on unknown ?crystal=');
    assert.ok(mobileAudit.selectFontSizePx >= 16, `mobile select fontSize must be >= 16px, got ${mobileAudit.selectFontSizePx}`);
    assert.ok(mobileAudit.selectMinH >= 36, `mobile select minHeight must be >= 36px, got ${mobileAudit.selectMinH}`);
    assert.ok(mobileAudit.btnMinH >= 36, `mobile 3D button minHeight must be >= 36px, got ${mobileAudit.btnMinH}`);
    assert.ok(mobileAudit.btnAria.length > 5, 'mobile 3D button must have aria-label');

    assert.equal(pageErrors.length, 0, `unexpected page errors: ${pageErrors.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `unexpected console errors: ${consoleErrors.join('; ')}`);
  } finally {
    await browser.close();
  }
});

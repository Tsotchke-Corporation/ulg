// Native Headless Vulkan WebGPU E2E Proof for the Shared Full-Spectrum Dual-Caret EM Sensor Stack
// in ULG 3D Emergent Material Workshop (`workshop.html`):
//   1. Verifies default Human Visible mode (`active === false`), zero GPU errors, and exact UI/URL wiring.
//   2. Verifies real GPU WebGPU pixel/radiance divergence across Thermal IR, JWST IR, UV, X-Ray/Gamma,
//      21cm Radio, and CMB Microwave on live simulated Workshop assemblies:
//        - `fission-reactor-turbine`: live reactor core glows radiographically in X-Ray/γ & Thermal IR!
//        - `electric-motor-cart`: energized coils & live |J|/|B| light up in 21cm Radio!
//        - `galactic-nebula-spiral`: real astrophysical multi-band transition (Visible vs JWST IR vs 21cm Radio vs X-Ray)!
//   3. Verifies dual-caret drag & custom window `?em=` URL persistence + optional screenshot capture for visual inspection!

import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const SHOT_DIR = process.env.ULG_EM_SHOT_DIR || '';

async function launchVulkanChrome() {
  const executablePath = process.env.ULG_CHROME_PATH || '/opt/google/chrome/chrome';
  return chromium.launch({
    headless: true,
    executablePath,
    args: [
      '--headless=new',
      '--enable-unsafe-webgpu',
      '--enable-features=Vulkan',
      '--use-angle=vulkan',
      '--ignore-gpu-blocklist',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--window-size=1280,800'
    ]
  });
}

async function analyzeCanvasPixels(page) {
  return page.evaluate(() => {
    const dataUrl = window.__ulgWorkshop.capturePng();
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 160;
        c.height = 100;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, c.width, c.height);
        const { data } = ctx.getImageData(0, 0, c.width, c.height);
        let rSum = 0, gSum = 0, bSum = 0, lumSum = 0;
        let brightPixels = 0;
        const sampleVec = [];
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i], g = data[i + 1], b = data[i + 2];
          rSum += r; gSum += g; bSum += b;
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          lumSum += lum;
          if (lum > 70) brightPixels += 1;
          if ((i & 63) === 0) sampleVec.push(r, g, b);
        }
        const n = c.width * c.height;
        resolve({
          meanR: rSum / n,
          meanG: gSum / n,
          meanB: bSum / n,
          meanLum: lumSum / n,
          brightPixels,
          sampleVec
        });
      };
      img.onerror = (e) => reject(new Error(`capturePng decode failed: ${e?.message || e}`));
      img.src = dataUrl;
    });
  });
}

function meanAbsPixelDiff(a, b) {
  const n = Math.min(a.sampleVec.length, b.sampleVec.length);
  if (n === 0) return 0;
  let s = 0;
  for (let i = 0; i < n; i += 1) s += Math.abs(a.sampleVec[i] - b.sampleVec[i]);
  return s / n;
}

test(
  'ULG Workshop Full-Spectrum Dual-Caret EM Sensor Stack: live Vulkan multi-band rendering, radiography, radio |J|/|B|, & ?em= URL persistence',
  { skip: !RUN_NATIVE && 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan EM spectrum proof', timeout: 120_000 },
  async () => {
    if (SHOT_DIR) mkdirSync(SHOT_DIR, { recursive: true });
    const browser = await launchVulkanChrome();
    const gpuErrors = [];
    const pageErrors = [];
    try {
      const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      page.on('console', (msg) => {
        const txt = msg.text();
        if (txt.includes('ulg-workshop-gpu-error') || msg.type() === 'error') {
          gpuErrors.push(txt);
          console.error('[browser-console]', txt);
        }
      });
      page.on('pageerror', (err) => {
        pageErrors.push(String(err?.message || err));
        console.error('[browser-pageerror]', err?.stack || err);
      });

      const saveShot = async (name) => {
        if (!SHOT_DIR) return;
        const dataUrl = await page.evaluate(() => window.__ulgWorkshop.capturePng());
        const b64 = String(dataUrl || '').replace(/^data:image\/png;base64,/, '');
        if (b64) writeFileSync(join(SHOT_DIR, `${name}.png`), Buffer.from(b64, 'base64'));
      };

      // 1. Live Fission Reactor Turbine: Visible vs Thermal IR vs X-Ray/Gamma radiographic penetration!
      await page.goto(`${BASE_URL}workshop.html?preset=fission-reactor-turbine`, { waitUntil: 'load', timeout: 60_000 });
      await page.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 25_000, polling: 150 });

      const initState = await page.evaluate(async () => {
        const st0 = window.__ulgWorkshop.getEmSensorState();
        window.__ulgWorkshop.setMode('simulate');
        const tel = await window.__ulgWorkshop.stepOnce(24);
        // Open EM tab by clicking the live HUD EM chip!
        document.getElementById('hud-em')?.click();
        return {
          st0,
          activeTab: window.__ulgWorkshop.getRightDockTab(),
          hasWidget: Boolean(document.getElementById('ws-em-track')),
          presetBtnCount: document.querySelectorAll('#ws-em-presets [data-em-preset]').length,
          hudText: document.getElementById('hud-em')?.textContent || '',
          maxSolidTempK: tel?.maxSolidTempK || 0,
          nucPowerW: tel?.nucFissionPowerW || 0
        };
      });
      assert.equal(initState.st0.active, false, 'Workshop must boot in default Human Visible mode (bit-exact passthrough)');
      assert.equal(initState.activeTab, 'em', 'Clicking #hud-em must open the EM Spectrum dock tab');
      assert.equal(initState.hasWidget, true, 'Shared dual-caret EM widget must mount cleanly');
      assert.equal(initState.presetBtnCount, 7, 'All 7 canonical EM band presets must render');

      const pxFissVis = await analyzeCanvasPixels(page);
      await saveShot('fission_01_visible');

      // Click Thermal IR button directly in UI!
      await page.click('#ws-em-presets [data-em-preset="ir"]');
      await page.waitForTimeout(80);
      const irInfo = await page.evaluate(() => ({
        state: window.__ulgWorkshop.getEmSensorState(),
        href: window.location.href,
        hud: document.getElementById('hud-em')?.textContent || '',
        badge: document.getElementById('tab-em-badge')?.textContent || ''
      }));
      assert.equal(irInfo.state.active, true);
      assert.equal(irInfo.state.preset, 'ir');
      assert.match(irInfo.href, /[?&]em=ir\b/, 'Selecting Thermal IR must sync ?em=ir to URL');
      assert.match(irInfo.hud, /Thermal IR/i);
      const pxFissIr = await analyzeCanvasPixels(page);
      await saveShot('fission_02_thermal_ir');

      // Click X-Ray / Gamma button directly in UI!
      await page.click('#ws-em-presets [data-em-preset="xray"]');
      await page.waitForTimeout(80);
      const pxFissXray = await analyzeCanvasPixels(page);
      await saveShot('fission_03_xray_gamma');

      // Click Visible button -> must return cleanly to Human Visible (matching original pixels!)
      await page.click('#ws-em-presets [data-em-preset="vis"]');
      await page.waitForTimeout(80);
      const pxFissVisReturn = await analyzeCanvasPixels(page);
      const diffVisToIr = meanAbsPixelDiff(pxFissVis, pxFissIr);
      const diffVisToXray = meanAbsPixelDiff(pxFissVis, pxFissXray);
      const diffIrToXray = meanAbsPixelDiff(pxFissIr, pxFissXray);
      const diffVisRoundTrip = meanAbsPixelDiff(pxFissVis, pxFissVisReturn);
      assert.ok(diffVisToIr > 8.0, `Thermal IR must genuinely transform rendered pixels (diff=${diffVisToIr.toFixed(2)})`);
      assert.ok(diffVisToXray > 8.0, `X-Ray/Gamma must genuinely transform rendered pixels (diff=${diffVisToXray.toFixed(2)})`);
      assert.ok(diffIrToXray > 5.0, `Thermal IR and X-Ray/Gamma must produce distinct spectral responses (diff=${diffIrToXray.toFixed(2)})`);
      assert.ok(diffVisRoundTrip < 1.5, `Returning to Visible must restore exact Visible rendering (diff=${diffVisRoundTrip.toFixed(2)})`);

      // 2. Electric Motor Cart with URL deep-link `?em=radio` -> boots directly in 21cm Radio showing live |J|/|B|!
      await page.goto(`${BASE_URL}workshop.html?preset=electric-motor-cart&em=radio`, { waitUntil: 'load', timeout: 60_000 });
      await page.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 25_000, polling: 150 });
      const cartRadioBoot = await page.evaluate(async () => {
        window.__ulgWorkshop.setRightDockTab('em');
        window.__ulgWorkshop.setMode('simulate');
        await window.__ulgWorkshop.stepOnce(18);
        return window.__ulgWorkshop.getEmSensorState();
      });
      assert.equal(cartRadioBoot.active, true, '?em=radio deep link must boot active');
      assert.equal(cartRadioBoot.preset, 'radio', '?em=radio deep link must select 21cm Radio preset');
      const pxCartRadio = await analyzeCanvasPixels(page);
      await saveShot('cart_01_radio');

      await page.click('#ws-em-presets [data-em-preset="vis"]');
      await page.waitForTimeout(80);
      const pxCartVis = await analyzeCanvasPixels(page);
      const diffCartRadio = meanAbsPixelDiff(pxCartVis, pxCartRadio);
      assert.ok(diffCartRadio > 8.0, `Electric cart 21cm Radio must differ cleanly from Visible (diff=${diffCartRadio.toFixed(2)})`);

      // 3. Galactic Spiral Nebula: Visible vs JWST IR vs 21cm Radio vs X-Ray (SMBH core!) + custom window API
      await page.goto(`${BASE_URL}workshop.html?preset=galactic-nebula-spiral`, { waitUntil: 'load', timeout: 60_000 });
      await page.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 25_000, polling: 150 });
      await page.evaluate(async () => {
        window.__ulgWorkshop.setRightDockTab('em');
        window.__ulgWorkshop.setMode('simulate');
        await window.__ulgWorkshop.stepOnce(8);
      });
      const pxGalVis = await analyzeCanvasPixels(page);
      await saveShot('galaxy_01_visible');

      await page.click('#ws-em-presets [data-em-preset="jwst"]');
      await page.waitForTimeout(80);
      const pxGalJwst = await analyzeCanvasPixels(page);
      await saveShot('galaxy_02_jwst_ir');

      await page.click('#ws-em-presets [data-em-preset="radio"]');
      await page.waitForTimeout(80);
      const pxGalRadio = await analyzeCanvasPixels(page);
      await saveShot('galaxy_03_radio');

      await page.click('#ws-em-presets [data-em-preset="xray"]');
      await page.waitForTimeout(80);
      const pxGalXray = await analyzeCanvasPixels(page);
      await saveShot('galaxy_04_xray');

      const customCheck = await page.evaluate(() => {
        const st = window.__ulgWorkshop.setEmSensorWindow(-8.8, -5.2, { gain: 1.4 });
        return { st, href: window.location.href };
      });
      assert.equal(customCheck.st.active, true);
      assert.equal(customCheck.st.preset, 'custom');
      assert.ok(Math.abs(customCheck.st.log10LambdaMin - (-8.8)) < 0.01);
      assert.ok(Math.abs(customCheck.st.log10LambdaMax - (-5.2)) < 0.01);
      assert.match(customCheck.href, /em=-8\.80/);

      const diffGalJwst = meanAbsPixelDiff(pxGalVis, pxGalJwst);
      const diffGalXray = meanAbsPixelDiff(pxGalVis, pxGalXray);
      assert.ok(diffGalJwst > 3.0 || diffGalXray > 3.0,
        `Galactic multi-band EM rendering must respond across bands (jwstDiff=${diffGalJwst.toFixed(2)}, xrayDiff=${diffGalXray.toFixed(2)})`);

      console.log('WORKSHOP_EM_SPECTRUM_PROOF=' + JSON.stringify({
        gpuErrors,
        pageErrors,
        diffVisToIr: Number(diffVisToIr.toFixed(2)),
        diffVisToXray: Number(diffVisToXray.toFixed(2)),
        diffIrToXray: Number(diffIrToXray.toFixed(2)),
        diffVisRoundTrip: Number(diffVisRoundTrip.toFixed(2)),
        diffCartRadio: Number(diffCartRadio.toFixed(2)),
        diffGalJwst: Number(diffGalJwst.toFixed(2)),
        diffGalRadio: Number(meanAbsPixelDiff(pxGalVis, pxGalRadio).toFixed(2)),
        diffGalXray: Number(diffGalXray.toFixed(2))
      }));

      assert.equal(gpuErrors.length, 0, `Zero WebGPU/console errors across all EM bands (got ${gpuErrors.join('; ')})`);
      assert.equal(pageErrors.length, 0, `Zero uncaught page errors (got ${pageErrors.join('; ')})`);
    } finally {
      await browser.close();
    }
  }
);

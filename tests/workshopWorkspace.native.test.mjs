import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const enabled = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const shots = process.env.ULG_LAYOUT_SHOT_DIR;
const base = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';

async function shot(page, name) {
  if (!shots) return;
  fs.mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: path.join(shots, name + '.png') });
}

async function assertFits(page, label) {
  const problems = await page.evaluate(() => {
    const failures = [];
    const nodes = document.querySelectorAll(
      'header, .task-rail, .dock-scroll-body, .parts-list, .tpl-item, .card, .grid-2, .grid-3, .grid-4, .grid-6, .btn, .list-item, .wings-toolbar, .sim-tool-bar, .segments, .field-row, #find-results'
    );
    for (const el of nodes) {
      if (!el.clientWidth || !el.clientHeight) continue;
      if (el.scrollWidth > el.clientWidth + 2) {
        failures.push([el.id || el.className, el.textContent.trim().slice(0, 22), el.clientWidth, el.scrollWidth]);
      }
    }
    for (const button of document.querySelectorAll('button,a.btn,summary,input,select,textarea')) {
      const rect = button.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) continue;
      if (rect.left < -1 || rect.right > innerWidth + 1) failures.push([button.id,rect.left,rect.right]);
    }
    return failures;
  });
  assert.deepEqual(problems, [], label);
}

test('Workshop task navigation, tool finder, part controls and template exchange', {
  skip: enabled ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for Vulkan UI checks',
  timeout: 150000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome',
    headless: true,
    args: ['--use-angle=vulkan', '--disable-gpu-compositing', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });
  const errors = [];
  try {
    const page = await browser.newPage({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 } });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,500)); });
    page.setDefaultTimeout(5000);
    await page.goto(base + 'workshop.html?preset=electric-motor-cart', { timeout: 45000 });
    await page.waitForFunction(() => window.__ulgWorkshop || document.querySelector('#toast-msg').innerText.startsWith('WebGPU Error'), null, { timeout: 20000 });
    assert.deepEqual(errors, []);
    await page.waitForFunction(() => document.querySelector('#hud-fps').textContent.includes('FPS'));
    const adapter = await page.evaluate(async () => (await navigator.gpu.requestAdapter())?.info.vendor);
    console.log('Adapter', adapter);
    await shot(page, 'parts');
    if (shots) {
      const png = await page.evaluate(() => window.__ulgWorkshop.capturePng());
      fs.writeFileSync(path.join(shots, 'parts-canvas.png'), Buffer.from(png.split(',')[1], 'base64'));
    }
    await assertFits(page, 'Parts');
    for (const [button, name] of [
      ['left-nav-create','create'], ['left-nav-library','library'], ['tab-btn-inspector','simulation'],
      ['tab-btn-em','sensor'], ['tab-btn-law-graph','laws'], ['tab-btn-scale','scale'], ['tab-btn-scale-lab','labs']
    ]) {
      await page.click('#' + button);
      await shot(page, name);
      await assertFits(page, name);
    }
    await page.keyboard.press('Control+k');
    await page.waitForSelector('#find-query');
    await page.fill('#find-query', 'temperature');
    await shot(page, 'find');
    await page.keyboard.press('Enter');
    await page.waitForSelector('#inp-temp');
    await shot(page, 'temperature');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForSelector('#btn-mobile-insp');
    await shot(page, 'phone');
    for (const [selector, name] of [
      ['#left-nav-parts','phone-parts'], ['#left-nav-library','phone-library'], ['#btn-mobile-insp', 'phone-physics']
    ]) {
      await page.click(selector);
      await shot(page, name);
      await assertFits(page, name);
    }
    assert.deepEqual(errors, []);
  } catch (error) {
    console.log(errors);
    if (browser.contexts()[0]) await shot(browser.contexts()[0].pages()[0], 'failure');
    throw error;
  } finally {
    await browser.close();
  }
});

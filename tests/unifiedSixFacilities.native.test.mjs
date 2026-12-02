import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SCREENSHOT_DIR = process.env.ULG_SCREENSHOT_DIR || '';

test('Unified 6 Facilities Live WebGPU End-to-End Pages + Studio Universal A3 Material-Swap Proof (Native Vulkan)', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan live 6-facility + Studio A3 proof',
  timeout: 240_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  if (SCREENSHOT_DIR) fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    });

    // ---- 1. Live SNCF 242 A 1 Chapelon Steam Locomotive (locomotive.html) ----
    await page.goto(`${BASE_URL}locomotive.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgLocomotiveDemo), { timeout: 30_000 });
    const loco0 = await page.evaluate(async () => {
      const api = window.__ulgLocomotiveDemo;
      const t0 = api.getState().telemetry;
      let t1 = t0;
      for (let i = 0; i < 6; i += 1) t1 = await api.stepNow(2);
      return { t0, t1 };
    });
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'unified_01_locomotive.png') });
    }
    assert.ok(loco0.t1.boilerPressureGaugeBar > 8.0, `Live Locomotive boiler pressure ${loco0.t1.boilerPressureGaugeBar} bar`);
    assert.ok(loco0.t1.indicatedHP > 500, `Live Locomotive indicated HP ${loco0.t1.indicatedHP}`);
    assert.ok(Number.isFinite(loco0.t1.wheelAngleRad) && loco0.t1.wheelAngleRad !== loco0.t0.wheelAngleRad,
      'Live Locomotive driving wheels must physically advance');

    // ---- 2. Live 5-Facility Nuclear Infrastructure Workstation (nuclear-infrastructure.html) ----
    await page.goto(`${BASE_URL}nuclear-infrastructure.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgNuclearDemo), { timeout: 30_000 });

    const facChecks = [
      { fac: 'tokamak', preset: 'iter-q10', png: 'unified_02_tokamak.png' },
      { fac: 'stellarator', preset: 'w7x-qi-high-iota', png: 'unified_03_stellarator.png' },
      { fac: 'accelerator', preset: 'lhc-pp-13tev', png: 'unified_04_lhc.png' },
      { fac: 'accelerator', preset: 'lep-electron-sync', png: 'unified_05_lep.png' },
      { fac: 'rbmk', preset: 'rbmk-nominal-3200', png: 'unified_06_rbmk.png' },
      { fac: 'msr', preset: 'lftr-nominal-650', png: 'unified_07_msr.png' }
    ];
    const facTelemetry = {};
    for (const item of facChecks) {
      const tel = await page.evaluate(async ({ fac, preset }) => {
        const api = window.__ulgNuclearDemo;
        api.setFacility(fac);
        try { api.setPreset(preset); } catch {}
        let t = api.getState().telemetry;
        for (let i = 0; i < 4; i += 1) t = await api.stepNow(2);
        return t;
      }, item);
      facTelemetry[`${item.fac}:${item.preset}`] = tel;
      if (SCREENSHOT_DIR) {
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, item.png) });
      }
    }

    // Verify real physics telemetry on all 5 facilities
    assert.ok(facTelemetry['tokamak:iter-q10'].fusionPowerMW > 50, `Tokamak P_fus=${facTelemetry['tokamak:iter-q10'].fusionPowerMW}`);
    assert.ok(facTelemetry['stellarator:w7x-qi-high-iota'].iotaEdge > 0.5 && facTelemetry['stellarator:w7x-qi-high-iota'].plasmaCurrentMA === 0);
    assert.ok(facTelemetry['accelerator:lhc-pp-13tev'].gamma > 6000 && facTelemetry['accelerator:lhc-pp-13tev'].beamSurvivalFrac > 0.8);
    assert.ok(facTelemetry['accelerator:lep-electron-sync'].gamma > 150000 && facTelemetry['accelerator:lep-electron-sync'].syncLossMeVPerTurn > 2500);
    assert.ok(facTelemetry['rbmk:rbmk-nominal-3200'].kEff > 0.4 && facTelemetry['rbmk:rbmk-nominal-3200'].steamPressureMPa > 1.0);
    assert.ok(facTelemetry['msr:lftr-nominal-650'].saltTempK > 700 && facTelemetry['msr:lftr-nominal-650'].kEff > 0.4);

    // ---- 3. Compatibility route tokamak.html ----
    await page.goto(`${BASE_URL}tokamak.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgTokamakDemo), { timeout: 30_000 });
    const tokDirect = await page.evaluate(async () => window.__ulgTokamakDemo.stepNow(2));
    assert.ok(tokDirect.fusionPowerMW > 50 && tokDirect.coreTempKev > 5.0);

    // ---- 4. Studio Universal A3 Live Material-Swap A/B Proof (Fe vs Cu @ 680 K) ----
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });
    const studioA3 = await page.evaluate(async () => {
      const { webGpuDeviceDescriptorForResidentSph } = await import('/src/runtime/webgpuDeviceLimits.js');
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      const device = await adapter.requestDevice(webGpuDeviceDescriptorForResidentSph(adapter) || {});
      const { stableOpticalMaterialId } = await import('/src/runtime/material/opticalGpuBuffers.js');
      const { createSphState } = await import('/src/runtime/sph/sphState.js');
      const { buildMlsMpmGpuParticleBuffers, uploadMlsMpmGpuParticleBuffers } = await import('/src/runtime/sph/sphGpuBuffers.js');
      const { buildMlsMpmMechanicsMaterialTable } = await import('/src/runtime/sph/sphMechanicsMaterialTable.js');
      const { runMlsMpmMechanicsRefreshWebGpu } = await import('/src/runtime/sph/sphMechanicsRefreshGpuKernel.js');
      const { createReferenceMaterialClosures } = await import('/src/runtime/material/materialClosures.js');

      const closures = createReferenceMaterialClosures();
      const matTable = buildMlsMpmMechanicsMaterialTable(closures);
      const runSwap = async (matKey) => {
        const st = createSphState({ particleCount: 64, domainMin: [0, 0, 0], domainMax: [0.4, 0.4, 0.4] });
        const optId = stableOpticalMaterialId(matKey);
        for (let i = 0; i < 64; i += 1) {
          st.positions[i * 3 + 0] = 0.05 + (i % 4) * 0.04;
          st.positions[i * 3 + 1] = 0.05 + (Math.floor(i / 4) % 4) * 0.04;
          st.positions[i * 3 + 2] = 0.05 + Math.floor(i / 16) * 0.04;
          st.temperatures[i] = 680.0;
          st.materialIds[i] = 0;
          st.opticalMaterialIds[i] = optId;
          st.masses[i] = 0.01;
          st.densities[i] = 7870;
          st.phaseModes[i] = 0;
        }
        const mpmBufs = buildMlsMpmGpuParticleBuffers(device, 64);
        uploadMlsMpmGpuParticleBuffers(device, mpmBufs, st, matTable);
        const out = await runMlsMpmMechanicsRefreshWebGpu(device, {
          state: st,
          mpmBuffers: mpmBufs,
          materialTable: matTable,
          universalA3Enabled: true
        });
        const rBuf = device.createBuffer({ size: 64 * 16, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
        const enc = device.createCommandEncoder();
        enc.copyBufferToBuffer(mpmBufs.mechParamsBuf, 0, rBuf, 0, 64 * 16);
        device.queue.submit([enc.finish()]);
        await rBuf.mapAsync(GPUMapMode.READ);
        const f = new Float32Array(rBuf.getMappedRange().slice(0));
        rBuf.unmap(); rBuf.destroy();
        mpmBufs.destroy?.();
        return { status: out.status, restVolM3: f[0], shearPa: f[1] };
      };
      const swapFe = await runSwap('Fe');
      const swapCu = await runSwap('Cu');
      device.destroy();
      return { swapFe, swapCu };
    });

    console.log('UNIFIED 6 FACILITIES + STUDIO A3 VULKAN:', JSON.stringify({
      locoBar: loco0.t1.boilerPressureGaugeBar,
      locoIhp: loco0.t1.indicatedHP,
      tokPFus: facTelemetry['tokamak:iter-q10'].fusionPowerMW,
      stelIota: facTelemetry['stellarator:w7x-qi-high-iota'].iotaEdge,
      lhcGamma: facTelemetry['accelerator:lhc-pp-13tev'].gamma,
      lepSyncMeV: facTelemetry['accelerator:lep-electron-sync'].syncLossMeVPerTurn,
      rbmkK: facTelemetry['rbmk:rbmk-nominal-3200'].kEff,
      msrTempK: facTelemetry['msr:lftr-nominal-650'].saltTempK,
      studioA3
    }, null, 2));

    assert.deepEqual(errors, [], `Browser console/page errors: ${errors.join('; ')}`);
    assert.equal(studioA3.swapFe.status, 'mechanics-refresh-authority-accepted');
    assert.equal(studioA3.swapCu.status, 'mechanics-refresh-authority-accepted');
    const relShear = Math.abs(studioA3.swapCu.shearPa - studioA3.swapFe.shearPa) / Math.max(1.0, studioA3.swapFe.shearPa);
    assert.ok(relShear > 0.04, `Studio A3 shear swap Fe=${studioA3.swapFe.shearPa} vs Cu=${studioA3.swapCu.shearPa}`);
  } finally {
    await browser.close();
  }
});

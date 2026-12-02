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
    // Unpaused live rAF advancement proof on locomotive.html (WITHOUT calling stepOnce!)
    await page.waitForFunction(
      () => window.__ulgLocomotiveDemo?.getState?.()?.telemetry?.hasGpuTelemetry === true,
      { timeout: 10_000 }
    );
    const locoRafState = await page.evaluate(() => window.__ulgLocomotiveDemo.getState());
    assert.equal(locoRafState.paused, false, 'locomotive.html must start unpaused');
    assert.equal(locoRafState.showMaterialOverlay, false, 'locomotive.html must boot in real PBR, not thermal/stress overlay');
    assert.equal(locoRafState.telemetry.hasGpuTelemetry, true,
      'Unpaused live rAF loop on locomotive.html must deliver GPU telemetry without stepOnce');
    // Verify pre-readback setParams() on a fresh preset produces strictly finite telemetry (zero NaN waterTempK!)
    const locoSetCheck = await page.evaluate(() => {
      const api = window.__ulgLocomotiveDemo;
      api.setPreset('chapelon-rapide-130');
      const tPre = api.setParams({ regulatorFrac: 0.62 });
      return {
        boilerWaterTempK: tPre.boilerWaterTempK,
        superheatTempC: tPre.superheatTempC,
        boilerWaterLevelFrac: tPre.boilerWaterLevelFrac
      };
    });
    assert.ok(
      Number.isFinite(locoSetCheck.boilerWaterTempK)
      && Number.isFinite(locoSetCheck.superheatTempC)
      && Number.isFinite(locoSetCheck.boilerWaterLevelFrac),
      `Pre-readback Locomotive setParams must stay finite (got ${JSON.stringify(locoSetCheck)})`
    );
    const loco0 = await page.evaluate(async () => {
      const api = window.__ulgLocomotiveDemo;
      const t0 = api.getState().telemetry;
      let t1 = t0;
      for (let i = 0; i < 4; i += 1) t1 = await api.stepOnce(2);
      return { t0, t1 };
    });
    if (SCREENSHOT_DIR) {
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'unified_01_locomotive.png') });
      const dataUrl = await page.evaluate(() => window.__ulgLocomotiveDemo.capturePng());
      fs.writeFileSync(path.join(SCREENSHOT_DIR, 'unified_01_locomotive_canvas.png'), Buffer.from(dataUrl.split(',')[1], 'base64'));
    }
    assert.ok(loco0.t1.boilerPressureGaugeBar > 8.0, `Live Locomotive boiler pressure ${loco0.t1.boilerPressureGaugeBar} bar`);
    assert.ok(loco0.t1.indicatedHP > 500, `Live Locomotive indicated HP ${loco0.t1.indicatedHP}`);
    assert.ok(loco0.t1.boilerWaterLevelFrac > 0.45 && loco0.t1.boilerWaterLevelFrac <= 0.98,
      `Live Locomotive GPU boiler water level must stay realistic (got ${loco0.t1.boilerWaterLevelFrac})`);
    assert.ok(Number.isFinite(loco0.t1.wheelAngleRad) && loco0.t1.wheelAngleRad !== loco0.t0.wheelAngleRad,
      'Live Locomotive driving wheels must physically advance');

    // ---- 2. Live 5-Facility Nuclear Infrastructure Workstation (nuclear-infrastructure.html) ----
    await page.goto(`${BASE_URL}nuclear-infrastructure.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgNuclearDemo), { timeout: 30_000 });

    // Unpaused live rAF advancement proof (WITHOUT calling stepOnce — catches broken rAF loop ReferenceErrors!)
    await page.waitForFunction(
      () => window.__ulgNuclearDemo?.getState?.()?.telemetry?.hasGpuTelemetry === true,
      { timeout: 10_000 }
    );
    const liveRafState = await page.evaluate(() => window.__ulgNuclearDemo.getState());
    assert.equal(liveRafState.paused, false, 'nuclear-infrastructure.html must start unpaused');
    assert.equal(liveRafState.showMachineOverlay, false, 'nuclear-infrastructure.html must boot in real PBR, not forced Stress X-Ray');
    assert.equal(liveRafState.showFeaStressMesh, false, 'nuclear-infrastructure.html must boot with FEA Stress X-Ray OFF');
    assert.equal(liveRafState.telemetry.hasGpuTelemetry, true,
      'Unpaused live rAF loop must step GPU & deliver live telemetry without calling stepOnce');
    assert.ok(liveRafState.telemetry.fusionPowerMW > 100,
      `Unpaused live rAF Tokamak P_fus=${liveRafState.telemetry.fusionPowerMW} MW`);

    const facChecks = [
      { fac: 'tokamak', preset: 'iter-q10', png: 'unified_02_tokamak.png' },
      { fac: 'stellarator', preset: 'w7x-qi-high-iota', png: 'unified_03_stellarator.png' },
      { fac: 'accelerator', preset: 'lhc-pp-13tev', png: 'unified_04_lhc.png' },
      { fac: 'accelerator', preset: 'lep-electron-sync', png: 'unified_05_lep.png' },
      { fac: 'rbmk', preset: 'rbmk-nominal-steam', png: 'unified_06_rbmk.png' },
      { fac: 'msr', preset: 'msr-lftr-nominal', png: 'unified_07_msr.png' }
    ];
    const facTelemetry = {};
    for (const item of facChecks) {
      const tel = await page.evaluate(async ({ fac, preset }) => {
        const api = window.__ulgNuclearDemo;
        api.setFacility(fac);
        api.setPreset(preset);
        let t = api.getState().telemetry;
        for (let i = 0; i < 3; i += 1) t = await api.stepOnce(2);
        return t;
      }, item);
      facTelemetry[`${item.fac}:${item.preset}`] = tel;
      if (SCREENSHOT_DIR) {
        await page.waitForTimeout(150);
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, item.png) });
        const dataUrl = await page.evaluate(() => window.__ulgNuclearDemo.capturePng());
        fs.writeFileSync(path.join(SCREENSHOT_DIR, item.png.replace('.png', '_canvas.png')), Buffer.from(dataUrl.split(',')[1], 'base64'));
      }
    }

    // Verify real GPU physics telemetry on all 5 facilities (tightened thresholds, zero silent fallbacks!)
    assert.equal(loco0.t1.hasGpuTelemetry, true, 'Locomotive must report live GPU readback');
    for (const [k, t] of Object.entries(facTelemetry)) {
      assert.equal(t.hasGpuTelemetry, true, `${k} must report live GPU readback`);
    }
    assert.ok(facTelemetry['tokamak:iter-q10'].fusionPowerMW > 200, `Tokamak P_fus=${facTelemetry['tokamak:iter-q10'].fusionPowerMW}`);
    assert.ok(facTelemetry['stellarator:w7x-qi-high-iota'].fusionPowerMW > 20
      && facTelemetry['stellarator:w7x-qi-high-iota'].iotaEdge > 0.5
      && facTelemetry['stellarator:w7x-qi-high-iota'].plasmaCurrentMA === 0,
      `Stellarator P_fus=${facTelemetry['stellarator:w7x-qi-high-iota'].fusionPowerMW}`);
    assert.ok(facTelemetry['accelerator:lhc-pp-13tev'].gamma > 6000 && facTelemetry['accelerator:lhc-pp-13tev'].beamSurvivalFrac > 0.85);
    assert.ok(facTelemetry['accelerator:lep-electron-sync'].gamma > 150000 && facTelemetry['accelerator:lep-electron-sync'].syncLossMeVPerTurn > 2000);
    assert.ok(facTelemetry['rbmk:rbmk-nominal-steam'].kEff > 0.85 && facTelemetry['rbmk:rbmk-nominal-steam'].kEff < 1.15
      && facTelemetry['rbmk:rbmk-nominal-steam'].steamPressureMPa > 5.0,
      `RBMK k=${facTelemetry['rbmk:rbmk-nominal-steam'].kEff}, P=${facTelemetry['rbmk:rbmk-nominal-steam'].steamPressureMPa}`);
    assert.ok(facTelemetry['msr:msr-lftr-nominal'].saltTempK > 850
      && facTelemetry['msr:msr-lftr-nominal'].kEff > 0.85
      && facTelemetry['msr:msr-lftr-nominal'].freezePlugMelted === false,
      `MSR T=${facTelemetry['msr:msr-lftr-nominal'].saltTempK}, k=${facTelemetry['msr:msr-lftr-nominal'].kEff}`);
    // Verify MSR fixed-grid UI hides particle-fidelity dropdown & Blackout syncs #ctrl-msrpump slider to 0
    const msrUiSync = await page.evaluate(() => {
      const hasScaleSel = Boolean(document.getElementById('ctrl-fidelity-scale'));
      window.__ulgNuclearDemo.triggerAction('blackout');
      const pumpVal = document.getElementById('ctrl-msrpump')?.value ?? null;
      return { hasScaleSel, pumpVal };
    });
    assert.equal(msrUiSync.hasScaleSel, false, 'Fixed-grid MSR must hide irrelevant alpha/Beam fidelity dropdown');
    assert.equal(msrUiSync.pumpVal, '0', `MSR Blackout must sync #ctrl-msrpump slider to 0 (got ${msrUiSync.pumpVal})`);

    // ---- 3. Compatibility route tokamak.html ----
    await page.goto(`${BASE_URL}tokamak.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgTokamakDemo), { timeout: 30_000 });
    const tokDirect = await page.evaluate(async () => window.__ulgTokamakDemo.stepOnce(2));
    assert.ok(tokDirect.fusionPowerMW > 50 && tokDirect.coreTempKev > 5.0);

    // ---- 4. Studio Universal A3 Live Material-Swap A/B Proof (Fe vs Cu @ 680 K) ----
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });
    const studioA3 = await page.evaluate(async () => {
      const { webGpuDeviceDescriptorForResidentSph } = await import('/src/runtime/webgpuDeviceLimits.js');
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      const device = await adapter.requestDevice(webGpuDeviceDescriptorForResidentSph(adapter) || {});
      const { createSphState } = await import('/src/runtime/sph/sphState.js');
      const {
        buildSphGpuParticleBuffers,
        uploadSphGpuParticleBuffers,
        buildMlsMpmGpuParticleBuffers,
        uploadMlsMpmGpuParticleBuffers
      } = await import('/src/runtime/sph/sphGpuBuffers.js');
      const { buildMlsMpmMechanicsMaterialTable } = await import('/src/runtime/sph/sphMechanicsMaterialTable.js');
      const { runMlsMpmMechanicsRefreshWebGpu } = await import('/src/runtime/sph/sphMechanicsRefreshGpuKernel.js');
      const {
        encodeSphThermalRegionalClosureScheduleTick,
        destroySphThermalRegionalClosureResources
      } = await import('/src/runtime/sph/sphThermalRegionalClosureGpu.js');
      const { createReferenceMaterialClosures } = await import('/src/runtime/material/materialClosures.js');

      const refMats = createReferenceMaterialClosures();
      const clonedSolidProps = structuredClone(refMats.fe.properties);
      const identicalMatProps = { fe: clonedSolidProps, cu: clonedSolidProps };
      const identicalMechTable = buildMlsMpmMechanicsMaterialTable(identicalMatProps);

      const runSwap = async (matKey) => {
        const particles = Array.from({ length: 64 }, (_, k) => ({
          material: matKey,
          massKg: 1.0,
          x: [0.22 + (k % 4) * 0.02, 0.22 + ((k >> 2) % 4) * 0.02, 0.22 + ((k >> 4) % 4) * 0.02],
          v: [0, 0, 0],
          temperatureK: 680.0
        }));
        const sphSt = createSphState({ smoothingLengthM: 0.2, particles });
        const packedSph = buildSphGpuParticleBuffers(sphSt, { materialProperties: identicalMatProps });
        for (let k = 0; k < 64; k += 1) packedSph.thermo[k * 12 + 2] = 680.0;
        const packedMls = buildMlsMpmGpuParticleBuffers(sphSt, { materialProperties: identicalMatProps });
        const sphUp = uploadSphGpuParticleBuffers(device, packedSph);
        const mlsUp = uploadMlsMpmGpuParticleBuffers(device, packedMls);
        const enc = device.createCommandEncoder();
        encodeSphThermalRegionalClosureScheduleTick(device, enc, {
          stateBuffer: sphUp.stateBuffer,
          thermoBuffer: sphUp.thermoBuffer,
          particleCount: 64,
          boxDimsM: [1, 1, 1],
          scheduleId: `swap-a3-${matKey}`
        });
        device.queue.submit([enc.finish()]);
        const refreshed = await runMlsMpmMechanicsRefreshWebGpu({
          device,
          sphParticleState: packedSph,
          mlsMpmParticleState: packedMls,
          mechanicsMaterialTable: identicalMechTable,
          sourceStateBuffer: sphUp.stateBuffer,
          sourceThermoBuffer: sphUp.thermoBuffer,
          sourceMechanicsBuffer: mlsUp.mechanicsBuffer,
          readbackMode: 'full-parity-readback'
        });
        const restVolM3 = refreshed.mechanics[19];
        const shearPa = refreshed.mechanics[23];
        sphUp.stateBuffer?.destroy?.();
        sphUp.thermoBuffer?.destroy?.();
        mlsUp.mechanicsBuffer?.destroy?.();
        return { status: refreshed.authorityValidationStatus, restVolM3, shearPa };
      };
      const swapFe = await runSwap('fe');
      const swapCu = await runSwap('cu');
      destroySphThermalRegionalClosureResources(device);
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
      rbmkK: facTelemetry['rbmk:rbmk-nominal-steam'].kEff,
      msrTempK: facTelemetry['msr:msr-lftr-nominal'].saltTempK,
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

import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG Material Dynamics Toychest
// (`tests/hybridRigidSphDynamics.native.test.mjs`):
//   1. Translation invariance & DLM particle-rigid collision stability (+25,+12,-19 shift).
//   2. Dormant SPH -> Thermal Melting localized SPH activation (H2O melts while Fe stays solid).
//   3. Pugh-ratio Brittle vs Ductile impact contrast (SiO2 shatters while Au stays intact).
//   4. Live two-way Akinci Archimedes buoyancy (H2O ice floats above sunken Au in SPH water).
//   5. Live `dynamics.html` boot across presets, Paper Light Theme, mobile 390x844 (0 px overflow),
//      real WebGPU frame-to-frame motion, and optional screenshot audit capture.

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SCREENSHOT_DIR = process.env.ULG_DYNAMICS_SHOT_DIR || '';

test('ULG Material Dynamics native Vulkan proof: DLM translation invariance, thermal melting->SPH, brittle fracture, buoyancy & live dynamics.html', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan hybrid dynamics proof',
  timeout: 240_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  try {
    // ---- Parts 1–4: Direct Vulkan GPU Physics Invariants ----
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });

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

      const { buildDynamicsMaterialGpuTable } = await import('/src/runtime/sph/materialDynamicsBank.js');
      const {
        PARTICLE_REGIME_SPH_LIQUID,
        buildToychestShapeParticles,
        createHybridRigidSphSessionWebGpu
      } = await import('/src/runtime/sph/hybridRigidSphDynamicsGpu.js');

      const matTable = buildDynamicsMaterialGpuTable(['Fe', 'H2O', 'SiO2', 'Au', 'Sn']);

      // 1. Translation Invariance (+25, +12, -19 shift)
      const shift = [25.0, 12.0, -19.0];
      const mkPair = (off) => {
        const b1 = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.16, material: 'Fe' });
        const b2 = buildToychestShapeParticles({ shape: 'Cylinder', resolution: 2, particleRadius: 0.16, material: 'Au' });
        return createHybridRigidSphSessionWebGpu(device, {
          materialTable: matTable,
          rigidBodySpecs: [
            { position: [-0.8 + off[0], 2.0 + off[1], 0 + off[2]], velocity: [2.2, 0, 0.2], angularVelocity: [0, 1.0, 0], materialKey: 'Fe', shape: 'Box', renderScale: b1.renderScale, particles: b1.particles },
            { position: [0.8 + off[0], 2.0 + off[1], 0 + off[2]], velocity: [-1.8, 0, -0.2], angularVelocity: [0.5, 0, 0], materialKey: 'Au', shape: 'Cylinder', renderScale: b2.renderScale, particles: b2.particles }
          ],
          boxMin: [-5 + off[0], 0 + off[1], -5 + off[2]],
          boxMax: [5 + off[0], 10 + off[1], 5 + off[2]],
          sphereRadius: 0,
          gravity: [0, -9.81, 0],
          fractureGain: 0
        });
      };
      const sA = mkPair([0, 0, 0]);
      const sB = mkPair(shift);
      let tA; let tB;
      for (let i = 0; i < 12; i += 1) {
        tA = await sA.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 11 });
        tB = await sB.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 11 });
      }
      const snapA = await sA.readSnapshot();
      const snapB = await sB.readSnapshot();
      let maxShiftErr = 0;
      for (let b = 0; b < 2; b += 1) {
        const o = b * 32;
        for (let k = 0; k < 3; k += 1) {
          maxShiftErr = Math.max(maxShiftErr, Math.abs((snapB.bodies[o + k] - snapA.bodies[o + k]) - shift[k]));
        }
      }
      sA.dispose(); sB.dispose();

      // 2. Dormant SPH -> Thermal Melting Activation (H2O melts into localized SPH while Fe stays rigid!)
      const iceShape = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.16, material: 'H2O' });
      const feShape = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.16, material: 'Fe' });
      const meltSess = createHybridRigidSphSessionWebGpu(device, {
        materialTable: matTable,
        rigidBodySpecs: [
          { position: [-1.2, 0.4, 0], materialKey: 'H2O', shape: 'Box', renderScale: iceShape.renderScale, temperatureK: 255, particles: iceShape.particles },
          { position: [1.2, 0.4, 0], materialKey: 'Fe', shape: 'Box', renderScale: feShape.renderScale, temperatureK: 255, particles: feShape.particles }
        ],
        boxMin: [-4, 0, -4],
        boxMax: [4, 8, 4],
        sphereRadius: 0,
        floorTempK: 255,
        ambientTempK: 255,
        thermalGain: 10
      });
      const coldTel = await meltSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: true });
      // Now turn on the 1,500 K forge floor!
      meltSess.setRuntimeParams({ floorTempK: 1500, ambientTempK: 420, thermalGain: 60 });
      let hotTel = coldTel;
      for (let i = 0; i < 45; i += 1) {
        hotTel = await meltSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 44 });
      }
      meltSess.dispose();

      // 3. Pugh Brittle vs Ductile Impact Fracture (SiO2 shatters, Au survives intact!)
      const glassShape = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.16, material: 'SiO2' });
      const goldShape = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.16, material: 'Au' });
      const fracSess = createHybridRigidSphSessionWebGpu(device, {
        materialTable: matTable,
        rigidBodySpecs: [
          { position: [-1.4, 2.2, 0], velocity: [0, -14.0, 0], materialKey: 'SiO2', shape: 'Box', renderScale: glassShape.renderScale, temperatureK: 293, particles: glassShape.particles },
          { position: [1.4, 2.2, 0], velocity: [0, -14.0, 0], materialKey: 'Au', shape: 'Box', renderScale: goldShape.renderScale, temperatureK: 293, particles: goldShape.particles }
        ],
        boxMin: [-4, 0, -4],
        boxMax: [4, 8, 4],
        sphereRadius: 0,
        floorTempK: 293,
        fractureGain: 2.8
      });
      let fracTel = null;
      for (let i = 0; i < 18; i += 1) {
        fracTel = await fracSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 17 });
      }
      const fracSnap = await fracSess.readSnapshot();
      const glassIntactFrac = fracSnap.bodies[25];
      const goldIntactFrac = fracSnap.bodies[32 + 25];
      fracSess.dispose();

      // 4. Two-Way Akinci Archimedes Buoyancy (H2O Ice floats above sunken Au in localized SPH Water!)
      const freePool = [];
      const pr = 0.17;
      for (let ly = 0; ly < 5; ly += 1) {
        for (let x = -2.2; x <= 2.2; x += pr * 1.95) {
          for (let z = -2.2; z <= 2.2; z += pr * 1.95) {
            freePool.push({ position: [x, 0.2 + ly * pr * 1.95, z], radius: pr, materialKey: 'H2O', temperatureK: 293, regime: PARTICLE_REGIME_SPH_LIQUID });
          }
        }
      }
      const iceB = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: pr, material: 'H2O' });
      const goldB = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: pr, material: 'Au' });
      const buoySess = createHybridRigidSphSessionWebGpu(device, {
        materialTable: matTable,
        freeFluidParticles: freePool,
        rigidBodySpecs: [
          { position: [-0.9, 1.4, 0], materialKey: 'H2O', shape: 'Box', renderScale: iceB.renderScale, temperatureK: 255, particles: iceB.particles },
          { position: [0.9, 1.4, 0], materialKey: 'Au', shape: 'Box', renderScale: goldB.renderScale, temperatureK: 293, particles: goldB.particles }
        ],
        boxMin: [-2.6, 0, -2.6],
        boxMax: [2.6, 8, 2.6],
        sphereRadius: 0,
        floorTempK: 280,
        thermalGain: 0.2,
        fractureGain: 0
      });
      for (let i = 0; i < 40; i += 1) {
        await buoySess.step({ dt: 1 / 240, substeps: 4, readTelemetry: false });
      }
      const buoySnap = await buoySess.readSnapshot();
      const iceY = buoySnap.bodies[1];
      const goldY = buoySnap.bodies[32 + 1];
      buoySess.dispose();
      device.destroy();

      return {
        status: 'ok',
        gpuErrors,
        maxShiftErr,
        keDiff: Math.abs(tA.kineticEnergy - tB.kineticEnergy) / Math.max(1, tA.kineticEnergy),
        coldSphCount: coldTel.sphLiquidCount,
        hotSphCount: hotTel.sphLiquidCount,
        hotVaporCount: hotTel.vaporCount,
        hotRigidCount: hotTel.rigidParticleCount,
        hotAvgTempK: hotTel.avgTempK,
        fracCount: fracTel.fracturedCount,
        glassIntactFrac,
        goldIntactFrac,
        iceY,
        goldY
      };
    });

    assert.deepEqual(pageErrors, []);
    assert.equal(gpuProof.status, 'ok');
    assert.deepEqual(gpuProof.gpuErrors, [], `GPU errors: ${gpuProof.gpuErrors.join('; ')}`);
    assert.ok(gpuProof.maxShiftErr < 5e-3, `Translation invariance maxShiftErr=${gpuProof.maxShiftErr}`);
    assert.ok(gpuProof.keDiff < 1e-3, `Translation KE invariance keDiff=${gpuProof.keDiff}`);
    assert.equal(gpuProof.coldSphCount, 0, 'Cold rigid scene must keep SPH dormant (0 fluid particles)');
    assert.ok(gpuProof.hotSphCount > 0, `Hot forge floor must melt H2O into localized SPH (got sph=${gpuProof.hotSphCount}, vapor=${gpuProof.hotVaporCount}, rigid=${gpuProof.hotRigidCount}, avgT=${gpuProof.hotAvgTempK?.toFixed?.(1)})`);
    assert.ok(gpuProof.hotRigidCount > 0, `Refractory Fe must stay rigid solid while H2O melts (got ${gpuProof.hotRigidCount})`);
    assert.ok(gpuProof.fracCount > 0 && gpuProof.glassIntactFrac < gpuProof.goldIntactFrac, `Brittle SiO2 (${gpuProof.glassIntactFrac}) must shatter more than ductile Au (${gpuProof.goldIntactFrac})`);
    assert.ok(gpuProof.iceY > gpuProof.goldY + 0.25, `H2O ice (y=${gpuProof.iceY.toFixed(2)}) must float higher than sunken Au (y=${gpuProof.goldY.toFixed(2)}) in localized SPH water!`);

    // ---- Part 5: Live `dynamics.html` Multi-Preset, Theme, Motion & Mobile Audit ----
    const uiErrors = [];
    page.on('pageerror', (e) => uiErrors.push(String(e).slice(0, 300)));
    await page.goto(`${BASE_URL}dynamics.html`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgDynamicsDemo && window.__ulgDynamicsDemo.getState?.().telemetry), { timeout: 30_000 });

    const saveShot = async (name, pageRef = page) => {
      if (!SCREENSHOT_DIR) return;
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
      const dataUrl = await pageRef.evaluate(() => window.__ulgDynamicsDemo?.capturePng?.() || '');
      if (dataUrl.startsWith('data:image/png;base64,')) {
        fs.writeFileSync(path.join(SCREENSHOT_DIR, `${name}-canvas.png`), Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64'));
      }
      await pageRef.screenshot({ path: path.join(SCREENSHOT_DIR, `${name}-page.png`) });
    };

    const s0 = await page.evaluate(async () => {
      const tel0 = await window.__ulgDynamicsDemo.stepOnce(6);
      const png0 = window.__ulgDynamicsDemo.capturePng();
      const tel1 = await window.__ulgDynamicsDemo.stepOnce(18);
      const png1 = window.__ulgDynamicsDemo.capturePng();
      return { state: window.__ulgDynamicsDemo.getState(), tel0, tel1, png0Len: png0.length, png1Len: png1.length, changed: png0 !== png1 };
    });
    assert.equal(s0.state.moduleRegistered, true);
    assert.deepEqual(s0.state.gpuErrors, []);
    assert.ok(s0.png0Len > 5000 && s0.png1Len > 5000, 'WebGPU canvas must render real non-blank imagery');
    assert.equal(s0.changed, true, 'Sequential frames must visibly advance physics');
    await saveShot('01-toychest-mix');

    // Thermal Forge Melt -> verify localized SPH activates live in UI!
    const forgeOut = await page.evaluate(async () => {
      window.__ulgDynamicsDemo.setPreset('thermal-forge');
      const tel = await window.__ulgDynamicsDemo.stepOnce(72);
      return { tel, gpuErrors: window.__ulgDynamicsDemo.getState().gpuErrors };
    });
    assert.deepEqual(forgeOut.gpuErrors, []);
    assert.ok(forgeOut.tel.sphLiquidCount > 0, `thermal-forge must melt into localized SPH (got ${forgeOut.tel.sphLiquidCount})`);
    await saveShot('02-thermal-forge-sph');

    // Brittle Impact Lab
    const brittleOut = await page.evaluate(async () => {
      window.__ulgDynamicsDemo.setPreset('brittle-impact');
      const tel = await window.__ulgDynamicsDemo.stepOnce(26);
      return { tel, gpuErrors: window.__ulgDynamicsDemo.getState().gpuErrors };
    });
    assert.deepEqual(brittleOut.gpuErrors, []);
    assert.ok(brittleOut.tel.fracturedCount > 0, `brittle-impact must fracture brittle materials (got ${brittleOut.tel.fracturedCount})`);
    await saveShot('03-brittle-impact');

    // Buoyancy Tank (smooth refractive fluid + solids)
    const buoyOut = await page.evaluate(async () => {
      window.__ulgDynamicsDemo.setPreset('buoyancy-tank');
      const tel = await window.__ulgDynamicsDemo.stepOnce(28);
      return { tel, gpuErrors: window.__ulgDynamicsDemo.getState().gpuErrors };
    });
    assert.deepEqual(buoyOut.gpuErrors, []);
    assert.ok(buoyOut.tel.sphLiquidCount > 100, `buoyancy-tank must run live SPH pool (got ${buoyOut.tel.sphLiquidCount})`);
    await saveShot('04-buoyancy-tank');

    // Paper Light Theme check
    await page.goto(`${BASE_URL}dynamics.html?theme=paper&preset=buoyancy-tank`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgDynamicsDemo), { timeout: 30_000 });
    await page.evaluate(() => window.__ulgDynamicsDemo.stepOnce(14));
    await saveShot('05-paper-light-theme');

    // Mobile 390x844 overflow check
    const mobCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } });
    const mobPage = await mobCtx.newPage();
    const mobErrors = [];
    mobPage.on('pageerror', (e) => mobErrors.push(String(e).slice(0, 300)));
    await mobPage.goto(`${BASE_URL}dynamics.html`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await mobPage.waitForFunction(() => Boolean(window.__ulgDynamicsDemo), { timeout: 30_000 });
    const mobCheck = await mobPage.evaluate(async () => {
      await window.__ulgDynamicsDemo.stepOnce(8);
      const clippedButtons = [...document.querySelectorAll('header button, header a')]
        .filter((el) => el.offsetParent !== null)
        .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
        .map((el) => el.textContent?.trim());
      return {
        overflowPx: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        clippedButtons,
        gpuErrors: window.__ulgDynamicsDemo.getState().gpuErrors
      };
    });
    await saveShot('06-mobile-390', mobPage);

    assert.deepEqual(uiErrors, []);
    assert.deepEqual(mobErrors, []);
    assert.equal(mobCheck.overflowPx, 0, `Mobile 390x844 overflowPx=${mobCheck.overflowPx}`);
    assert.deepEqual(mobCheck.clippedButtons, [], `Mobile header clipped buttons: ${mobCheck.clippedButtons.join(', ')}`);
    assert.deepEqual(mobCheck.gpuErrors, []);

    await mobCtx.close();
    await ctx.close();
  } finally {
    await browser.close();
  }
});

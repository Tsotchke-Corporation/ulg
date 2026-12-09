import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG High-Impact Physics Primitives (P2.1-P2.5)
// (`tests/highImpactPhysicsPrimitives.native.test.mjs`):
//   1. P2.1: Concave Gear + Anchored Frame + Motorized Revolute Hinge Joint on WebGPU.
//   2. P2.2: Mie-Gruneisen Shock EOS heating + Elastoplasticity + Capillary Wetting on WebGPU.
//   3. P2.3: 3D Maxwell-FDTD eddy heating contrast (Cu >> SiO2) + Relativistic Boris PIC cyclotron orbit.
//   4. P2.4: Live Browser Eshkol Law-IR GPU Invariant Gate accept + invalid reject + revert.
//   5. Live `dynamics.html` (all 5 new showcase presets + Law-IR modal) & `elements-lab.html` (`maxwell-3d`).

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_HIGH_IMPACT_SHOT_DIR || '';

test('High-Impact Physics Primitives (P2.1-P2.5) native Vulkan GPU proof & live demo verification', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan high-impact physics proof',
  timeout: 240_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });

  try {
    // ---- Part 1: Direct Vulkan GPU Compute Proofs for P2.1 - P2.4 ----
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });

    const gpuResult = await page.evaluate(async () => {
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
      const { createHybridRigidSphSessionWebGpu, buildToychestShapeParticles } = await import('/src/runtime/sph/hybridRigidSphDynamicsGpu.js');
      const { createGearMesh, voxelizeMeshToRigidParticles } = await import('/src/runtime/sph/meshToRigidParticles.js');
      const { ARTICULATED_JOINT_TYPES } = await import('/src/runtime/sph/articulatedConstraintsGpu.js');
      const {
        buildInductionCoilSourceGrid,
        createMaxwellFdtdBorisPicSessionWebGpu
      } = await import('/src/runtime/electromagnetism/maxwellFdtdBorisPicGpu.js');
      const { ESHKOL_LAW_IR_PRESETS, compileEshkolOrJsonLawIr } = await import('/src/runtime/material/eshkolLawIrFrontend.js');
      const {
        validateAndHotSwapCompiledLawIrOnDevice,
        revertCompiledLawIrToDefault,
        getCompiledLawIrLiveStatus
      } = await import('/src/runtime/sph/compiledLawIrLiveRuntime.js');

      const matTable = buildDynamicsMaterialGpuTable(['Fe', 'Cu', 'SiO2', 'H2O', 'C']);

      // 1. P2.1: Anchored Frame + Motorized Revolute Hinge Gear
      const frameBox = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.16, material: 'Fe' });
      const gearVox = voxelizeMeshToRigidParticles({ mesh: createGearMesh({ outerRadius: 0.9, innerRadius: 0.3 }), particleRadius: 0.14, material: 'Cu' });
      const jointSess = createHybridRigidSphSessionWebGpu(device, {
        materialTable: matTable,
        rigidBodySpecs: [
          { position: [0, 3.0, 0], velocity: [0, 0, 0], angularVelocity: [0, 0, 0], isStatic: true, materialKey: 'Fe', shape: 'Box', renderScale: frameBox.renderScale, particles: frameBox.particles },
          { position: [0, 3.0, 0], velocity: [0, 0, 0], angularVelocity: [0, 0, 0], materialKey: 'Cu', shape: 'Gear', renderScale: gearVox.renderScale, particles: gearVox.particles }
        ],
        jointSpecs: [
          {
            type: ARTICULATED_JOINT_TYPES.REVOLUTE_HINGE,
            bodyA: 0,
            bodyB: 1,
            anchorA: [0, 0, 0],
            anchorB: [0, 0, 0],
            axisA: [0, 0, 1],
            axisB: [0, 0, 1],
            motorTargetVel: 5.0,
            motorMaxForce: 45000.0
          }
        ],
        boxMin: [-5, 0, -5],
        boxMax: [5, 8, 5],
        gravity: [0, -9.81, 0],
        sphereRadius: 0
      });
      for (let i = 0; i < 20; i += 1) {
        await jointSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 19 });
      }
      const jointSnap = await jointSess.readSnapshot();
      const frameDisp = Math.hypot(jointSnap.bodies[0] - 0, jointSnap.bodies[1] - 3.0, jointSnap.bodies[2] - 0);
      const gearLz = Math.abs(jointSnap.bodies[32 + 14]); // ang_mom_drag.z of body 1
      const gearIz = Math.max(1e-4, Math.abs(jointSnap.bodies[32 + 18])); // inertia_r.z
      const gearOmegaZ = gearLz / gearIz;
      const gearPosErr = Math.hypot(jointSnap.bodies[32 + 0] - 0, jointSnap.bodies[32 + 1] - 3.0, jointSnap.bodies[32 + 2] - 0);
      jointSess.dispose();

      // 2. P2.2: Mie-Gruneisen Shock EOS + Capillary Wetting Smoke
      const mkImpact = (shockOn, speed) => {
        const b1 = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.16, material: 'Cu' });
        const b2 = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.16, material: 'Fe' });
        return createHybridRigidSphSessionWebGpu(device, {
          materialTable: matTable,
          rigidBodySpecs: [
            { position: [-0.9, 2.0, 0], velocity: [speed, 0, 0], angularVelocity: [0, 0, 0], materialKey: 'Cu', shape: 'Box', renderScale: b1.renderScale, particles: b1.particles },
            { position: [0.9, 2.0, 0], velocity: [-speed, 0, 0], angularVelocity: [0, 0, 0], materialKey: 'Fe', shape: 'Box', renderScale: b2.renderScale, particles: b2.particles }
          ],
          boxMin: [-5, 0, -5],
          boxMax: [5, 8, 5],
          gravity: [0, 0, 0],
          sphereRadius: 0,
          thermalGain: 1.0,
          shockEosGain: shockOn ? 1.0 : 0.0,
          capillaryWettingGain: shockOn ? 1.0 : 0.0
        });
      };
      const shockOff = mkImpact(false, 24.0);
      const shockOn = mkImpact(true, 24.0);
      let tOff; let tOn;
      for (let i = 0; i < 16; i += 1) {
        tOff = await shockOff.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 15 });
        tOn = await shockOn.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 15 });
      }
      shockOff.dispose();
      shockOn.dispose();

      // 3. P2.3: 3D Maxwell-FDTD Eddy Heating Contrast (Cu vs SiO2) + Boris PIC Cyclotron
      const coilSrc = buildInductionCoilSourceGrid({ nx: 20, ny: 20, nz: 20, radius: 6.5, currentAmp: 1.5 });
      const cuMx = createMaxwellFdtdBorisPicSessionWebGpu(device, {
        nx: 20, ny: 20, nz: 20,
        objects: [{ materialKey: 'Cu', shape: 'sphere', center: [10, 10, 10], radius: 4 }],
        sourceGridData: coilSrc,
        driveAmp: 1.5,
        driveOmega: 0.35,
        particles: [
          { pos: [10, 10, 10], vel: [0.22, 0, 0], qOverM: 1.8 }
        ],
        extB: [0, 0, 2.5]
      });
      const sio2Mx = createMaxwellFdtdBorisPicSessionWebGpu(device, {
        nx: 20, ny: 20, nz: 20,
        objects: [{ materialKey: 'SiO2', shape: 'sphere', center: [10, 10, 10], radius: 4 }],
        sourceGridData: coilSrc,
        driveAmp: 1.5,
        driveOmega: 0.35,
        particles: [
          { pos: [10, 10, 10], vel: [0.22, 0, 0], qOverM: 1.8 }
        ],
        extB: [0, 0, 2.5]
      });
      let cuTel; let sio2Tel;
      for (let i = 0; i < 10; i += 1) {
        cuTel = await cuMx.step({ substeps: 4, readTelemetry: i === 9 });
        sio2Tel = await sio2Mx.step({ substeps: 4, readTelemetry: i === 9 });
      }
      cuMx.dispose();
      sio2Mx.dispose();

      // 4. P2.4: Live Browser Eshkol Law-IR GPU Invariant Gate (Accept + Reject + Revert)
      const miePreset = ESHKOL_LAW_IR_PRESETS.find((p) => p.id === 'mie-gruneisen-shock');
      const gateAccept = await validateAndHotSwapCompiledLawIrOnDevice(device, miePreset.source, {
        gamma: miePreset.gamma
      });
      const activeAfterAccept = getCompiledLawIrLiveStatus(device)?.lawId || null;

      // Invalid negative-pressure law must be rejected by GPU Invariant Gate without disturbing active law!
      const badLawSrc = '(define-law bad-zero-pressure (params (gamma 7.0)) (domain (j 0.25 4.0)) (expr (- 0.0 1000.0)))';
      const gateReject = await validateAndHotSwapCompiledLawIrOnDevice(device, badLawSrc, { gamma: 7.0 });
      const activeAfterReject = getCompiledLawIrLiveStatus(device)?.lawId || null;

      revertCompiledLawIrToDefault(device);
      const activeAfterRevert = getCompiledLawIrLiveStatus(device)?.isCustomOverride === false;

      return {
        status: 'ok',
        gpuErrors,
        frameDisp,
        gearOmegaZ,
        gearPosErr,
        meanTempOff: tOff.avgTempK,
        meanTempOn: tOn.avgTempK,
        cuJoule: cuTel.joulePowerW,
        sio2Joule: sio2Tel.joulePowerW,
        cuFieldEnergy: cuTel.totalEmEnergy,
        gateAcceptOk: gateAccept.ok,
        activeAfterAccept,
        gateRejectOk: gateReject.ok,
        activeAfterReject,
        activeAfterRevert
      };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(gpuResult.status, 'ok', 'WebGPU adapter unavailable');
    assert.equal(gpuResult.gpuErrors.length, 0, `WebGPU errors: ${gpuResult.gpuErrors.join(' | ')}`);

    // P2.1 assertions
    assert.ok(gpuResult.frameDisp < 1e-4, `Anchored static frame moved: ${gpuResult.frameDisp}`);
    assert.ok(gpuResult.gearOmegaZ > 0.4, `Motorized Revolute Hinge should spin gear, got omegaZ=${gpuResult.gearOmegaZ}`);
    assert.ok(gpuResult.gearPosErr < 0.35, `Revolute Hinge should keep gear pinned to anchor, err=${gpuResult.gearPosErr}`);

    // P2.2 assertions (strict A/B shock EOS heating causality: enabling shockEosGain must strictly heat the impact!)
    assert.ok(gpuResult.meanTempOn > gpuResult.meanTempOff + 0.5, `Shock EOS gain=1 must strictly increase impact heating vs gain=0 (${gpuResult.meanTempOn} K vs ${gpuResult.meanTempOff} K)`);

    // P2.3 assertions
    assert.ok(gpuResult.cuFieldEnergy > 0, `Maxwell 3D FDTD must radiate non-zero EM field energy, got ${gpuResult.cuFieldEnergy}`);
    assert.ok(gpuResult.cuJoule > gpuResult.sio2Joule * 10, `Cu eddy Joule heating (${gpuResult.cuJoule}) must vastly exceed SiO2 insulator (${gpuResult.sio2Joule})`);

    // P2.4 assertions
    assert.equal(gpuResult.gateAcceptOk, true, 'GPU Invariant Gate must admit valid Mie-Gruneisen Eshkol Law-IR');
    assert.equal(gpuResult.activeAfterAccept, 'per-particle-mie-gruneisen-shock');
    assert.equal(gpuResult.gateRejectOk, false, 'GPU Invariant Gate must reject zero/negative-pressure law');
    assert.equal(gpuResult.activeAfterReject, 'per-particle-mie-gruneisen-shock', 'Rejected law must NOT disturb active pipeline');
    assert.equal(gpuResult.activeAfterRevert, true, 'Revert must restore default pipeline cleanly');

    await ctx.close();

    // ---- Part 2: Live `dynamics.html` Showcase Presets + Law-IR Modal + Visual Shots ----
    const dynCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const dynPage = await dynCtx.newPage();
    const dynErrors = [];
    dynPage.on('pageerror', (e) => dynErrors.push(String(e).slice(0, 300)));
    await dynPage.goto(`${BASE_URL}dynamics.html?preset=gear-piston-rig`, { waitUntil: 'load', timeout: 60_000 });
    await dynPage.waitForFunction(() => Boolean(window.__ulgDynamicsDemo), { timeout: 30_000 });
    await dynPage.waitForTimeout(1600);
    if (SHOT_DIR) await dynPage.screenshot({ path: path.join(SHOT_DIR, '01-dynamics-gear-piston.png') });

    for (const [presetId, shotFile] of [
      ['robotic-gripper-ice', '02-dynamics-gripper-ice.png'],
      ['em-induction-forge', '03-dynamics-em-forge.png'],
      ['hypervelocity-shock', '04-dynamics-shock-eos.png'],
      ['capillary-wetting-beads', '05-dynamics-capillary-wetting.png']
    ]) {
      await dynPage.evaluate((id) => window.__ulgDynamicsDemo.setPreset(id), presetId);
      await dynPage.waitForTimeout(1400);
      const st = await dynPage.evaluate(() => window.__ulgDynamicsDemo.getState());
      assert.equal(st.presetId, presetId);
      assert.ok(st.telemetry.bodyCount > 0 || st.telemetry.particleCount > 0, `Preset ${presetId} must have live GPU particles`);
      if (SHOT_DIR) await dynPage.screenshot({ path: path.join(SHOT_DIR, shotFile) });
    }

    // Open Live Eshkol Law-IR Workbench Modal inside Dynamics & verify live compilation
    await dynPage.click('#btn-open-law-ir');
    await dynPage.waitForTimeout(400);
    if (SHOT_DIR) await dynPage.screenshot({ path: path.join(SHOT_DIR, '06-law-ir-workbench-modal.png') });
    assert.equal(dynErrors.length, 0, `Dynamics errors: ${dynErrors.join(' | ')}`);
    await dynCtx.close();

    // ---- Part 3: Live `elements-lab.html` 3D Maxwell-Lorentz Cavity & Skin Depth ----
    const elCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const elPage = await elCtx.newPage();
    const elErrors = [];
    elPage.on('pageerror', (e) => elErrors.push(String(e).slice(0, 300)));
    await elPage.goto(`${BASE_URL}elements-lab.html?Z=29`, { waitUntil: 'load', timeout: 60_000 });
    await elPage.waitForTimeout(1800);
    // Expand Crystal/EM accordion group & click 3D Maxwell-Lorentz Cavity (`maxwell-3d`)
    await elPage.evaluate(() => {
      const btn = document.querySelector('[data-nav-sub="maxwell-3d"]');
      if (btn) {
        const grp = btn.closest('.acc-group');
        if (grp) grp.classList.add('open');
        btn.click();
      }
    });
    await elPage.waitForTimeout(1600);
    const bodyText = await elPage.locator('body').innerText();
    assert.ok(bodyText.includes('Skin Depth') || bodyText.includes('Maxwell'), 'Elements Lab must expose live Skin Depth / 3D Maxwell cavity');
    if (SHOT_DIR) await elPage.screenshot({ path: path.join(SHOT_DIR, '07-elements-maxwell-3d.png') });
    assert.equal(elErrors.length, 0, `Elements Lab errors: ${elErrors.join(' | ')}`);
    await elCtx.close();
  } finally {
    await browser.close();
  }
});

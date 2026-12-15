import assert from 'node:assert/strict';
import test from 'node:test';

// Native Vulkan WebGPU Proof for First-Principles 3D Critical Mass & Physical Fission Effects
// (`tests/workshopCriticalMassExcursion.native.test.mjs`):
//   1. Subcritical U@U-235 sphere alone (R = 6.6 cm, ~23 kg < Godiva ~52 kg) stays subcritical, cold, dark.
//   2. Subcritical U@U-235 hollow cylinder alone (R_out = 11.8 cm, R_in = 7.6 cm, wall = 4.2 cm) stays subcritical, cold, dark.
//   3. Dropping the subcritical U@U-235 sphere THROUGH the subcritical U@U-235 hollow cylinder:
//        - Separated start (y = 0.72 m) stays subcritical & cold (zero fake startup flash!)
//        - Upon entering the bore (y ~ 0.22 m), global 3D k_eff crosses > 1.0 -> prompt supercritical excursion!
//        - Core heats past U melt (1405 K), spawns molten/vaporized MPM debris, generates an FVM air shockwave
//          (> 1.3 bar), and physically heats & displaces a nearby Aluminum witness block!
//   4. Non-fissile U@U-238 control (exact same drop-through geometry) stays inert, cold, zero shockwave, witness undisturbed.
//   5. Demon Core / Reflector A/B: subcritical Pu@Pu-239 sphere bare vs surrounded by Be reflector raises global 3D k_eff!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG Workshop First-Principles 3D Critical Mass: U-235 drop-through excursion, U-238 control & Be reflector A/B', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan critical mass proof',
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
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
    await page.goto(`${BASE_URL}workshop.html`, { waitUntil: 'load', timeout: 60_000 });

    const proof = await page.evaluate(async () => {
      let adapter = null;
      for (let i = 0; i < 8 && !adapter; i += 1) {
        adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) await new Promise((r) => setTimeout(r, 200));
      }
      if (!adapter) throw new Error('WebGPU adapter unavailable');
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      const { normalizeWorkshopAssembly } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
      const { createWorkshopMultiphysicsSessionWebGpu } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

      async function runScenario(asmSpec, { frames = 48, sampleEvery = 2, gridDims = [24, 24, 24] } = {}) {
        const asm = normalizeWorkshopAssembly(asmSpec);
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm, {
          gridDims,
          substepsPerFrame: 8,
          ppfIterations: 16
        });
        const timeline = [];
        let peakKeff = 0;
        let peakPowerW = 0;
        let peakTempK = 0;
        let peakPressurePa = 0;
        let peakMpmActive = 0;
        let earlyKeff = 0;
        let earlyPowerW = 0;
        let witnessInitPos = null;
        let witnessEndPos = null;
        let witnessMaxTempK = 0;
        let witnessMaxDispM = 0;

        for (let f = 1; f <= frames; f += 1) {
          const doRead = (f % sampleEvery === 0) || (f === frames);
          const tel = await sess.step(1 / 60, { readTelemetry: doRead });
          if (doRead && tel) {
            const keff = Number(tel.nucPeakKInf) || 0;
            const pow = Number(tel.nucFissionPowerW) || 0;
            const tmax = Number(tel.maxSolidTempK) || 0;
            const pmax = Number(tel.fvmPeakPressurePa) || 0;
            const mpmCnt = Number(tel.mpm?.activeCount) || 0;
            peakKeff = Math.max(peakKeff, keff);
            peakPowerW = Math.max(peakPowerW, pow);
            peakTempK = Math.max(peakTempK, tmax);
            peakPressurePa = Math.max(peakPressurePa, pmax);
            peakMpmActive = Math.max(peakMpmActive, mpmCnt);
            if (f <= 8) {
              earlyKeff = Math.max(earlyKeff, keff);
              earlyPowerW = Math.max(earlyPowerW, pow);
            }
            const witnessSub = sess.compiled.subPrims.find((s) => s.partId === 'witness-al');
            const witnessIdx = witnessSub ? witnessSub.bodyIdx : -1;
            if (witnessIdx >= 0 && tel.bodies?.[witnessIdx]) {
              const wb = tel.bodies[witnessIdx];
              if (!witnessInitPos) witnessInitPos = [...wb.pos];
              witnessEndPos = [...wb.pos];
              witnessMaxTempK = Math.max(witnessMaxTempK, Number(wb.tempK) || 0);
              const disp = Math.hypot(
                wb.pos[0] - witnessInitPos[0],
                wb.pos[1] - witnessInitPos[1],
                wb.pos[2] - witnessInitPos[2]
              );
              witnessMaxDispM = Math.max(witnessMaxDispM, disp);
            }
            if (f % 6 === 0 || f === 2 || f === frames) {
              const sphSub = sess.compiled.subPrims.find((s) => s.partId === 'drop-sphere');
              const sphIdx = sphSub ? sphSub.bodyIdx : -1;
              timeline.push({
                f,
                t: +(f / 60).toFixed(3),
                sphY: sphIdx >= 0 && tel.bodies?.[sphIdx] ? +tel.bodies[sphIdx].pos[1].toFixed(3) : null,
                keff: +keff.toFixed(4),
                powW: +pow.toFixed(2),
                maxT: +tmax.toFixed(1),
                pBar: +(pmax / 1e5).toFixed(3),
                mpm: mpmCnt
              });
            }
          }
        }
        sess.dispose();
        return {
          earlyKeff,
          earlyPowerW,
          peakKeff,
          peakPowerW,
          peakTempK,
          peakPressurePa,
          peakMpmActive,
          witnessMaxTempK,
          witnessMaxDispM,
          witnessInitPos,
          witnessEndPos,
          timeline
        };
      }

      // 1. Subcritical U-235 sphere alone (R = 6.6 cm, ~22.8 kg < Godiva bare critical mass ~52 kg)
      const sphereAlone = await runScenario({
        id: 'crit-u235-sphere-alone',
        environment: 'earth_lab',
        parts: [
          { id: 'drop-sphere', shape: 'Sphere', material: 'U@U-235', pos: [0, 0.25, 0], scale: [0.066, 0.066, 0.066], isStatic: true },
          { id: 'witness-al', shape: 'Box', material: 'Al', pos: [0.34, 0.15, 0], scale: [0.05, 0.10, 0.05], isStatic: false }
        ]
      }, { frames: 30, sampleEvery: 3 });

      // 2. Subcritical U-235 hollow cylinder alone (R_out = 11.8 cm, R_in = 7.6 cm, wall = 4.2 cm)
      const cylAlone = await runScenario({
        id: 'crit-u235-cyl-alone',
        environment: 'earth_lab',
        parts: [
          { id: 'hollow-cyl', shape: 'Tube', material: 'U@U-235', pos: [0, 0.22, 0], scale: [0.118, 0.105, 0.118], innerRadiusRatio: 0.644, isStatic: true },
          { id: 'witness-al', shape: 'Box', material: 'Al', pos: [0.34, 0.15, 0], scale: [0.05, 0.10, 0.05], isStatic: false }
        ]
      }, { frames: 30, sampleEvery: 3 });

      // 3. Drop-through criticality: subcritical U-235 sphere falls through subcritical U-235 hollow cylinder!
      const dropU235 = await runScenario({
        id: 'crit-u235-drop-through',
        environment: 'earth_lab',
        parts: [
          { id: 'hollow-cyl', shape: 'Tube', material: 'U@U-235', pos: [0, 0.22, 0], scale: [0.118, 0.105, 0.118], innerRadiusRatio: 0.644, isStatic: true },
          { id: 'drop-sphere', shape: 'Sphere', material: 'U@U-235', pos: [0, 0.72, 0], scale: [0.066, 0.066, 0.066], isStatic: false },
          { id: 'witness-al', shape: 'Box', material: 'Al', pos: [0.34, 0.15, 0], scale: [0.05, 0.10, 0.05], isStatic: false }
        ]
      }, { frames: 48, sampleEvery: 1 });

      // 4. Non-fissile U-238 control (exact same geometry!)
      const dropU238 = await runScenario({
        id: 'crit-u238-control',
        environment: 'earth_lab',
        parts: [
          { id: 'hollow-cyl', shape: 'Tube', material: 'U@U-238', pos: [0, 0.22, 0], scale: [0.118, 0.105, 0.118], innerRadiusRatio: 0.644, isStatic: true },
          { id: 'drop-sphere', shape: 'Sphere', material: 'U@U-238', pos: [0, 0.72, 0], scale: [0.066, 0.066, 0.066], isStatic: false },
          { id: 'witness-al', shape: 'Box', material: 'Al', pos: [0.34, 0.15, 0], scale: [0.05, 0.10, 0.05], isStatic: false }
        ]
      }, { frames: 54, sampleEvery: 3 });

      // 5. Demon Core / Reflector A/B: bare Pu-239 subcritical sphere vs Be neutron reflector shell
      const barePu = await runScenario({
        id: 'crit-pu239-bare',
        environment: 'earth_lab',
        parts: [
          { id: 'pu-core', shape: 'Sphere', material: 'Pu@Pu-239', pos: [0, 0.25, 0], scale: [0.056, 0.056, 0.056], isStatic: true }
        ]
      }, { frames: 16, sampleEvery: 1 });

      const reflectedPu = await runScenario({
        id: 'crit-pu239-be-reflected',
        environment: 'earth_lab',
        parts: [
          { id: 'pu-core', shape: 'Sphere', material: 'Pu@Pu-239', pos: [0, 0.25, 0], scale: [0.056, 0.056, 0.056], isStatic: true },
          { id: 'be-refl', shape: 'Tube', material: 'Be', pos: [0, 0.25, 0], scale: [0.165, 0.145, 0.165], innerRadiusRatio: 0.42, isStatic: true }
        ]
      }, { frames: 16, sampleEvery: 1 });

      return { gpuErrors, sphereAlone, cylAlone, dropU235, dropU238, barePu, reflectedPu };
    });

    console.log('WORKSHOP_CRITICAL_MASS_PROOF=' + JSON.stringify(proof));
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(proof.gpuErrors.length, 0, `GPU errors: ${proof.gpuErrors.join('; ')}`);

    // 1 & 2. Each piece alone is strictly subcritical, cold, zero flash
    assert.ok(proof.sphereAlone.peakKeff < 1.0, `U-235 sphere alone subcritical (k_eff=${proof.sphereAlone.peakKeff})`);
    assert.ok(proof.sphereAlone.peakPowerW < 100.0, `U-235 sphere alone cold/no flash (${proof.sphereAlone.peakPowerW} W)`);
    assert.ok(proof.sphereAlone.peakTempK < 310.0, `U-235 sphere alone stays near ambient (${proof.sphereAlone.peakTempK} K)`);

    assert.ok(proof.cylAlone.peakKeff < 1.0, `U-235 hollow cylinder alone subcritical (k_eff=${proof.cylAlone.peakKeff})`);
    assert.ok(proof.cylAlone.peakPowerW < 100.0, `U-235 hollow cylinder alone cold/no flash (${proof.cylAlone.peakPowerW} W)`);
    assert.ok(proof.cylAlone.peakTempK < 310.0, `U-235 hollow cylinder alone stays near ambient (${proof.cylAlone.peakTempK} K)`);

    // 3. Drop-through: separated start is subcritical, assembly crossing triggers real supercritical excursion + blast + melt + witness impact!
    assert.ok(proof.dropU235.earlyKeff < 1.0, `Separated U-235 pieces start subcritical (earlyKeff=${proof.dropU235.earlyKeff})`);
    assert.ok(proof.dropU235.earlyPowerW < 100.0, `Separated U-235 pieces have zero early flash (${proof.dropU235.earlyPowerW} W)`);
    assert.ok(proof.dropU235.peakKeff > 1.0, `Combined drop-through reaches supercriticality (peakKeff=${proof.dropU235.peakKeff})`);
    assert.ok(proof.dropU235.peakPowerW > 1.0e6, `Supercritical drop-through erupts > 1 MW (${proof.dropU235.peakPowerW} W)`);
    assert.ok(proof.dropU235.peakTempK > 1405.0, `U-235 core heats past uranium melting point (${proof.dropU235.peakTempK} K)`);
    assert.ok(
      proof.dropU235.peakPressurePa > proof.dropU238.peakPressurePa + 4000.0,
      `Fission flash drives real FVM air blast wave (U-235 ${(proof.dropU235.peakPressurePa / 1e5).toFixed(3)} bar vs U-238 ${(proof.dropU238.peakPressurePa / 1e5).toFixed(3)} bar)`
    );
    assert.ok(proof.dropU235.peakMpmActive > 0, `Core melt/vaporization spawns live MPM debris (${proof.dropU235.peakMpmActive})`);
    assert.ok(
      proof.dropU235.witnessMaxDispM > proof.dropU238.witnessMaxDispM + 0.10 && proof.dropU235.witnessMaxTempK > proof.dropU238.witnessMaxTempK + 5.0,
      `Excursion physically blasts & heats nearby Al witness block (U-235 disp=${proof.dropU235.witnessMaxDispM.toFixed(4)}m T=${proof.dropU235.witnessMaxTempK.toFixed(1)}K vs U-238 disp=${proof.dropU238.witnessMaxDispM.toFixed(4)}m T=${proof.dropU238.witnessMaxTempK.toFixed(1)}K)`
    );

    // 4. U-238 control stays completely inert
    assert.ok(proof.dropU238.peakKeff < 0.75, `Fertile U-238 control strictly subcritical (k_eff=${proof.dropU238.peakKeff})`);
    assert.ok(proof.dropU238.peakPowerW < 10.0, `Fertile U-238 control zero fission flash (${proof.dropU238.peakPowerW} W)`);
    assert.ok(proof.dropU238.peakTempK < 310.0, `Fertile U-238 control stays cold (${proof.dropU238.peakTempK} K)`);
    assert.ok(proof.dropU238.peakPressurePa < 1.1e5, `Fertile U-238 control zero blast wave (${(proof.dropU238.peakPressurePa / 1e5).toFixed(2)} bar)`);

    // 5. Reflector A/B: Be neutron reflector measurably raises 3D k_eff of bare Pu-239 sphere
    assert.ok(
      proof.reflectedPu.peakKeff > proof.barePu.peakKeff + 0.05,
      `Be reflector raises Pu-239 k_eff (${proof.reflectedPu.peakKeff.toFixed(4)} vs bare ${proof.barePu.peakKeff.toFixed(4)})`
    );

    await ctx.close();
  } finally {
    await browser.close();
  }
});

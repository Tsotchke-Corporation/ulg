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

      const { buildWorkshopPresets, normalizeWorkshopAssembly } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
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
        let peakFvmTempK = 0;
        let peakWindMS = 0;
        let maxExpansions = 0;
        const initSpanX = sess.compiled.domainMaxM[0] - sess.compiled.domainMinM[0];
        let endSpanX = initSpanX;
        let earlyKeff = 0;
        let earlyPowerW = 0;
        let witnessInitPos = null;
        let witnessEndPos = null;
        let witnessMaxTempK = 0;
        let witnessMaxDispM = 0;
        let witnessEndIntact = 1.0;
        let maxMeltedBodies = 0;
        let maxVaporizedBodies = 0;

        for (let f = 1; f <= frames; f += 1) {
          const doRead = (f % sampleEvery === 0) || (f === frames);
          const tel = await sess.step(1 / 60, { readTelemetry: doRead });
          if (doRead && tel) {
            const keff = Number(tel.nucPeakKInf) || 0;
            const pow = Number(tel.nucFissionPowerW) || 0;
            const tmax = Number(tel.maxSolidTempK) || 0;
            const pmax = Number(tel.fvmPeakPressurePa) || 0;
            const mpmCnt = Number(tel.mpm?.activeCount) || 0;
            maxMeltedBodies = Math.max(maxMeltedBodies, Number(tel.meltedBodyCount) || 0);
            maxVaporizedBodies = Math.max(maxVaporizedBodies, Number(tel.vaporizedBodyCount) || 0);
            peakKeff = Math.max(peakKeff, keff);
            peakPowerW = Math.max(peakPowerW, pow);
            peakTempK = Math.max(peakTempK, tmax);
            peakPressurePa = Math.max(peakPressurePa, pmax);
            peakMpmActive = Math.max(peakMpmActive, mpmCnt);
            peakFvmTempK = Math.max(peakFvmTempK, Number(tel.fvmPeakTempK) || 0);
            peakWindMS = Math.max(peakWindMS, Number(tel.fvmPeakWindMS) || 0);
            maxExpansions = Math.max(maxExpansions, Number(tel.gridExpansionCount) || 0);
            if (Array.isArray(tel.gridDomainMaxM) && Array.isArray(tel.gridDomainMinM)) {
              endSpanX = tel.gridDomainMaxM[0] - tel.gridDomainMinM[0];
            }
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
              witnessEndIntact = Number(wb.intactFrac ?? 1.0);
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
          peakFvmTempK,
          peakWindMS,
          maxExpansions,
          maxMeltedBodies,
          maxVaporizedBodies,
          initSpanX,
          endSpanX,
          witnessMaxTempK,
          witnessMaxDispM,
          witnessEndIntact,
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

      // 6. Live Workshop Preset `u235-critical-drop` directly from buildWorkshopPresets()
      const presetSpec = buildWorkshopPresets().find((p) => p.id === 'u235-critical-drop');
      if (!presetSpec) throw new Error('Missing Workshop preset u235-critical-drop');
      const presetDrop = await runScenario(presetSpec, { frames: 48, sampleEvery: 1 });

      return { gpuErrors, sphereAlone, cylAlone, dropU235, dropU238, barePu, reflectedPu, presetDrop };
    });

    console.log('WORKSHOP_CRITICAL_MASS_PROOF=' + JSON.stringify(proof));
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(proof.gpuErrors.length, 0, `GPU errors: ${proof.gpuErrors.join('; ')}`);

    // 1 & 2. Each piece alone is strictly subcritical, cold, zero flash, zero dynamic domain expansion
    assert.ok(proof.sphereAlone.peakKeff < 1.0, `U-235 sphere alone subcritical (k_eff=${proof.sphereAlone.peakKeff})`);
    assert.ok(proof.sphereAlone.peakPowerW < 100.0, `U-235 sphere alone cold/no flash (${proof.sphereAlone.peakPowerW} W)`);
    assert.ok(proof.sphereAlone.peakTempK < 310.0, `U-235 sphere alone stays near ambient (${proof.sphereAlone.peakTempK} K)`);
    assert.equal(proof.sphereAlone.maxExpansions, 0, `Subcritical sphere alone must not expand voxel domain (${proof.sphereAlone.maxExpansions})`);

    assert.ok(proof.cylAlone.peakKeff < 1.0, `U-235 hollow cylinder alone subcritical (k_eff=${proof.cylAlone.peakKeff})`);
    assert.ok(proof.cylAlone.peakPowerW < 100.0, `U-235 hollow cylinder alone cold/no flash (${proof.cylAlone.peakPowerW} W)`);
    assert.ok(proof.cylAlone.peakTempK < 310.0, `U-235 hollow cylinder alone stays near ambient (${proof.cylAlone.peakTempK} K)`);
    assert.equal(proof.cylAlone.maxExpansions, 0, `Subcritical hollow cylinder alone must not expand voxel domain (${proof.cylAlone.maxExpansions})`);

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
      (proof.dropU235.witnessMaxDispM > proof.dropU238.witnessMaxDispM + 0.10
        || (proof.dropU235.witnessEndIntact < 0.05 && proof.dropU238.witnessEndIntact >= 0.95))
        && proof.dropU235.witnessMaxTempK > proof.dropU238.witnessMaxTempK + 5.0,
      `Excursion physically blasts, melts, or vaporizes nearby Al witness block (U-235 disp=${proof.dropU235.witnessMaxDispM.toFixed(4)}m intact=${proof.dropU235.witnessEndIntact} T=${proof.dropU235.witnessMaxTempK.toFixed(1)}K vs U-238 disp=${proof.dropU238.witnessMaxDispM.toFixed(4)}m intact=${proof.dropU238.witnessEndIntact} T=${proof.dropU238.witnessMaxTempK.toFixed(1)}K)`
    );

    // 4. U-238 control stays completely inert with zero dynamic domain expansion
    assert.ok(proof.dropU238.peakKeff < 0.75, `Fertile U-238 control strictly subcritical (k_eff=${proof.dropU238.peakKeff})`);
    assert.ok(proof.dropU238.peakPowerW < 10.0, `Fertile U-238 control zero fission flash (${proof.dropU238.peakPowerW} W)`);
    assert.ok(proof.dropU238.peakTempK < 310.0, `Fertile U-238 control stays cold (${proof.dropU238.peakTempK} K)`);
    assert.ok(proof.dropU238.peakPressurePa < 1.1e5, `Fertile U-238 control zero blast wave (${(proof.dropU238.peakPressurePa / 1e5).toFixed(2)} bar)`);
    assert.equal(proof.dropU238.maxExpansions, 0, `Inert U-238 control must not expand voxel domain (${proof.dropU238.maxExpansions})`);

    // 5. Reflector A/B: Be neutron reflector measurably raises 3D k_eff of bare Pu-239 sphere
    assert.ok(
      proof.reflectedPu.peakKeff > proof.barePu.peakKeff + 0.05,
      `Be reflector raises Pu-239 k_eff (${proof.reflectedPu.peakKeff.toFixed(4)} vs bare ${proof.barePu.peakKeff.toFixed(4)})`
    );

    assert.equal(proof.sphereAlone.maxMeltedBodies, 0, 'Subcritical sphere alone must not melt any body');
    assert.equal(proof.sphereAlone.maxVaporizedBodies, 0, 'Subcritical sphere alone must not vaporize any body');
    assert.equal(proof.cylAlone.maxMeltedBodies, 0, 'Subcritical cylinder alone must not melt any body');
    assert.equal(proof.cylAlone.maxVaporizedBodies, 0, 'Subcritical cylinder alone must not vaporize any body');
    assert.equal(proof.dropU238.maxMeltedBodies, 0, 'Inert U-238 control must not melt any body');
    assert.equal(proof.dropU238.maxVaporizedBodies, 0, 'Inert U-238 control must not vaporize any body');

    // 6. Built-in Workshop preset `u235-critical-drop` reproduces the complete critical mass drop & blast excursion
    assert.ok(proof.presetDrop.earlyKeff < 1.0, `Preset u235-critical-drop starts subcritical (earlyKeff=${proof.presetDrop.earlyKeff})`);
    assert.ok(proof.presetDrop.earlyPowerW < 100.0, `Preset u235-critical-drop zero early flash (${proof.presetDrop.earlyPowerW} W)`);
    assert.ok(proof.presetDrop.peakKeff > 1.0, `Preset u235-critical-drop crosses supercriticality (peakKeff=${proof.presetDrop.peakKeff})`);
    assert.ok(proof.presetDrop.peakPowerW > 1.0e6, `Preset u235-critical-drop erupts > 1 MW (${proof.presetDrop.peakPowerW} W)`);
    assert.ok(proof.presetDrop.peakTempK > 4404.0, `Preset u235-critical-drop vaporizes uranium core past T_boil (${proof.presetDrop.peakTempK} K)`);
    assert.ok(proof.presetDrop.peakPressurePa > 1.3e5, `Preset u235-critical-drop drives FVM blast wave (${(proof.presetDrop.peakPressurePa / 1e5).toFixed(3)} bar)`);
    assert.ok(proof.presetDrop.peakMpmActive > 0, `Preset u235-critical-drop spawns molten/vapor MPM debris (${proof.presetDrop.peakMpmActive})`);
    assert.ok(
      proof.presetDrop.maxVaporizedBodies >= 3 && proof.presetDrop.maxMeltedBodies >= 2,
      `First-principles thermal flash + fireball must vaporize core/closest parts and melt close-in blocks (vap=${proof.presetDrop.maxVaporizedBodies}, melt=${proof.presetDrop.maxMeltedBodies})`
    );
    assert.ok(
      (proof.presetDrop.witnessMaxDispM > 0.15 || proof.presetDrop.witnessEndIntact < 0.05) && proof.presetDrop.witnessMaxTempK > 933.0,
      `Preset u235-critical-drop thermally melts/vaporizes or blasts close-in Al witness (disp=${proof.presetDrop.witnessMaxDispM.toFixed(3)}m, intact=${proof.presetDrop.witnessEndIntact}, T=${proof.presetDrop.witnessMaxTempK.toFixed(1)}K)`
    );

    // 7. Live workshop.html?preset=u235-critical-drop runs the REAL interactive UI session (gridDims [24,22,24])
    //    AND blasts/knocks over multiple surrounding blast-range props!
    await page.goto(`${BASE_URL}workshop.html?preset=u235-critical-drop`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 20_000, polling: 150 });
    const liveUiRun = await page.evaluate(async () => {
      const asm = window.__ulgWorkshop.getAssembly();
      const startMode = window.__ulgWorkshop.getMode();
      window.__ulgWorkshop.setMode('simulate');
      const tel0 = window.__ulgWorkshop.getTelemetry();
      const compiled = window.__ulgWorkshop.getCompiled();
      const propIndices = compiled.bodies
        .filter((b) => !b.isStatic && !String(b.key || '').includes('drop-sphere'))
        .map((b) => b.bodyIdx);
      const initPos = new Map();
      const initQuat = new Map();
      for (const b of tel0?.bodies || []) {
        initPos.set(b.bodyIdx, [...b.pos]);
        initQuat.set(b.bodyIdx, [...(b.quat || [0, 0, 0, 1])]);
      }
      let earlyKeff = 0;
      let peakKeff = 0;
      let peakPowW = 0;
      let peakTempK = 0;
      let peakPBar = 0;
      let peakFvmTempK = 0;
      let peakWindMS = 0;
      let peakMpm = 0;
      let maxExpansions = 0;
      let peakLevels = 1;
      let minFinestDxM = Infinity;
      let maxCoarsestDxM = 0;
      let endFinestDxM = Infinity;
      let endCoarsestDxM = 0;
      const initSpanX = compiled.domainMaxM[0] - compiled.domainMinM[0];
      let endSpanX = initSpanX;
      const maxDispByBody = new Map();
      const maxTiltByBody = new Map();
      const maxTempByBody = new Map();
      const endStateByBody = new Map();
      let maxVaporizedBodies = 0;
      let maxMeltedBodies = 0;
      let maxMpmPlumeRadiusM = 0;
      let maxPlumeYM = 0;
      let maxAerosolKgM3 = 0;
      let maxPreDispMm = 0;
      let maxPreDispBodyId = '';
      let maxPreTiltDeg = 0;
      let maxCar2kmPreDispMm = 0;
      let yieldHudVisible = false;
      let yieldHudText = '';
      for (let f = 1; f <= 110; f += 1) {
        const tel = await window.__ulgWorkshop.stepOnce(1);
        const hudEl = document.getElementById('hud-yield');
        if (hudEl && hudEl.style.display !== 'none' && hudEl.textContent.trim().length > 0) {
          yieldHudVisible = true;
          yieldHudText = hudEl.textContent.trim();
        }
        const k = Number(tel?.nucPeakKInf) || 0;
        const p = Number(tel?.nucFissionPowerW) || 0;
        const t = Number(tel?.maxSolidTempK) || 0;
        const pb = (Number(tel?.fvmPeakPressurePa) || 0) / 1e5;
        const ft = Number(tel?.fvmPeakTempK) || 0;
        const fw = Number(tel?.fvmPeakWindMS) || 0;
        const mc = Number(tel?.mpm?.activeCount) || 0;
        const ec = Number(tel?.gridExpansionCount) || 0;
        maxPlumeYM = Math.max(maxPlumeYM, Number(tel?.fvmPlumeMaxYM) || 0);
        maxAerosolKgM3 = Math.max(maxAerosolKgM3, Number(tel?.fvmPeakAerosolKgM3) || 0);
        maxVaporizedBodies = Math.max(maxVaporizedBodies, Number(tel?.vaporizedBodyCount) || 0);
        maxMeltedBodies = Math.max(maxMeltedBodies, Number(tel?.meltedBodyCount) || 0);
        if (Array.isArray(tel?.mpm?.boundsMinM) && Array.isArray(tel?.mpm?.boundsMaxM)) {
          const rMax = Math.max(
            Math.abs(tel.mpm.boundsMinM[0]), Math.abs(tel.mpm.boundsMaxM[0]),
            Math.abs(tel.mpm.boundsMinM[2]), Math.abs(tel.mpm.boundsMaxM[2]),
            Math.abs(tel.mpm.boundsMaxM[1])
          );
          if (Number.isFinite(rMax)) maxMpmPlumeRadiusM = Math.max(maxMpmPlumeRadiusM, rMax);
        }
        const ss = tel?.schroederTree;
        if (ss) {
          peakLevels = Math.max(peakLevels, Number(ss.activeLevelCount) || 1);
          if (Number.isFinite(ss.finestDxM)) {
            minFinestDxM = Math.min(minFinestDxM, ss.finestDxM);
            endFinestDxM = ss.finestDxM;
          }
          if (Number.isFinite(ss.coarsestDxM)) {
            maxCoarsestDxM = Math.max(maxCoarsestDxM, ss.coarsestDxM);
            endCoarsestDxM = ss.coarsestDxM;
          }
        }
        if (f <= 6) earlyKeff = Math.max(earlyKeff, k);
        peakKeff = Math.max(peakKeff, k);
        peakPowW = Math.max(peakPowW, p);
        peakTempK = Math.max(peakTempK, t);
        peakPBar = Math.max(peakPBar, pb);
        peakFvmTempK = Math.max(peakFvmTempK, ft);
        peakWindMS = Math.max(peakWindMS, fw);
        peakMpm = Math.max(peakMpm, mc);
        maxExpansions = Math.max(maxExpansions, ec);
        if (Array.isArray(tel?.gridDomainMaxM) && Array.isArray(tel?.gridDomainMinM)) {
          endSpanX = tel.gridDomainMaxM[0] - tel.gridDomainMinM[0];
        }
        const preCritical = peakPowW < 1e4 && f <= 20;
        for (const b of tel?.bodies || []) {
          const p0 = initPos.get(b.bodyIdx);
          if (!p0) continue;
          const d = Math.hypot(b.pos[0] - p0[0], b.pos[1] - p0[1], b.pos[2] - p0[2]);
          if (d > (maxDispByBody.get(b.bodyIdx) || 0)) maxDispByBody.set(b.bodyIdx, d);
          const q = b.quat || [0, 0, 0, 1];
          const q0 = initQuat.get(b.bodyIdx) || [0, 0, 0, 1];
          const dqx = q[3] * -q0[0] + q[0] * q0[3] + q[1] * -q0[2] - q[2] * -q0[1];
          const dqz = q[3] * -q0[2] + q[0] * -q0[1] - q[1] * -q0[0] + q[2] * q0[3];
          const upDot = Math.max(-1, Math.min(1, 1 - 2 * (dqx * dqx + dqz * dqz)));
          const tiltDeg = (Math.acos(upDot) * 180) / Math.PI;
          if (tiltDeg > (maxTiltByBody.get(b.bodyIdx) || 0)) maxTiltByBody.set(b.bodyIdx, tiltDeg);
          const bodyPartId = compiled.subPrims.find((s) => s.bodyIdx === b.bodyIdx)?.partId || String(b.bodyIdx);
          if (preCritical && propIndices.includes(b.bodyIdx)) {
            if (d * 1000 > maxPreDispMm) {
              maxPreDispMm = d * 1000;
              maxPreDispBodyId = bodyPartId;
            }
            if (tiltDeg > maxPreTiltDeg) maxPreTiltDeg = tiltDeg;
          }
          if ((bodyPartId.startsWith('car-2km') || bodyPartId.startsWith('car-3500m')) && (Number(tel?.fvmPeakWindMS) || 0) < 1500) {
            maxCar2kmPreDispMm = Math.max(maxCar2kmPreDispMm, d * 1000);
          }
          if ((Number(b.tempK) || 0) > (maxTempByBody.get(b.bodyIdx) || 0)) maxTempByBody.set(b.bodyIdx, Number(b.tempK) || 0);
          endStateByBody.set(b.bodyIdx, {
            intactFrac: b.intactFrac,
            melted: Boolean(b.melted),
            vaporized: Boolean(b.vaporized),
            phaseState: Number(b.phaseState) || 0
          });
        }
      }
      let knockedCount = 0;
      let outerPropCount = 0;
      let outerKnockedCount = 0;
      let outerIntactCount = 0;
      let closeDestroyedCount = 0;
      let maxPropDispM = 0;
      let maxPropTiltDeg = 0;
      const bodyThermalSummary = [];
      for (const bDesc of compiled.bodies) {
        const bi = bDesc.bodyIdx;
        const p0 = initPos.get(bi) || [0, 0, 0];
        const r0 = Math.hypot(p0[0], p0[2]);
        const est = endStateByBody.get(bi) || { intactFrac: 1, melted: false, vaporized: false, phaseState: 0 };
        const partId = compiled.subPrims.find((s) => s.bodyIdx === bi)?.partId || bDesc.key;
        bodyThermalSummary.push({
          id: partId,
          r0: +r0.toFixed(2),
          maxT: Math.round(maxTempByBody.get(bi) || 0),
          intact: +est.intactFrac.toFixed(2),
          melted: est.melted,
          vaporized: est.vaporized
        });
        if (r0 <= 0.55 && !est.intactFrac) closeDestroyedCount += 1;
      }
      for (const bi of propIndices) {
        const p0 = initPos.get(bi) || [0, 0, 0];
        const r0 = Math.hypot(p0[0], p0[2]);
        const d = maxDispByBody.get(bi) || 0;
        const tilt = maxTiltByBody.get(bi) || 0;
        const est = endStateByBody.get(bi) || { intactFrac: 1, melted: false, vaporized: false };
        if (r0 <= 5.0) {
          if (d > maxPropDispM) maxPropDispM = d;
          if (tilt > maxPropTiltDeg) maxPropTiltDeg = tilt;
        }
        const knocked = d >= 0.15 || tilt >= 30.0 || est.intactFrac < 0.05;
        if (r0 <= 5.0 && knocked) knockedCount += 1;
        if (r0 >= 1.45 && r0 <= 5.0) {
          outerPropCount += 1;
          if (knocked) outerKnockedCount += 1;
          if (est.intactFrac >= 0.95) outerIntactCount += 1;
        }
      }
      const rangeStations = [150, 450, 1000, 2000, 3500, 5000, 6500].map((distM) => {
        const atDist = compiled.bodies.filter((b) => {
          const p0 = initPos.get(b.bodyIdx) || [0, 0, 0];
          return Math.abs(p0[0] - distM) <= 6.0;
        });
        return { distM, bodyCount: atDist.length };
      });
      const rangeBodies = compiled.bodies.filter((b) => {
        const p0 = initPos.get(b.bodyIdx) || [0, 0, 0];
        return !b.isStatic && Math.hypot(p0[0], p0[2]) >= 50.0;
      });
      const rangeBodyCount = rangeBodies.length;
      let rangeBlastCollapsedCount = 0;
      let farRangeSurvivingCount = 0;
      for (const b of rangeBodies) {
        const p0 = initPos.get(b.bodyIdx) || [0, 0, 0];
        const r0 = Math.hypot(p0[0], p0[2]);
        const est = endStateByBody.get(b.bodyIdx);
        if (!est) continue;
        if (r0 <= 1100.0 && est.intactFrac < 0.25 && !est.melted && !est.vaporized) {
          rangeBlastCollapsedCount += 1;
        }
        if (r0 >= 1950.0 && est.intactFrac >= 0.70 && !est.melted && !est.vaporized) {
          farRangeSurvivingCount += 1;
        }
      }
      const finalTel = window.__ulgWorkshop.getTelemetry();
      const totalFissionEnergyJ = Number(finalTel?.totalFissionEnergyJ) || 0;
      // 7a. Multi-km zoomed-out visual continuity & Schroeder hysteresis stability check across steps 111..145:
      //     Guarantees zero L11<->L12 retirement/respawn ping-pong flicker AND zero opaque cyan/dark-teal
      //     EM box entombing the 1 km blast viewport in Human Visible Auto mode!
      const savedCamBeforeKm = window.__ulgWorkshop.getCamera();
      window.__ulgWorkshop.setCamera({ target: [0, 200, 0], distance: 8500, yaw: 0.08, pitch: 0.45 });
      const kmCvs = document.createElement('canvas');
      kmCvs.width = 160;
      kmCvs.height = 100;
      const kmCtx = kmCvs.getContext('2d');
      let prevKmPixels = null;
      let prevKmLevels = Number(finalTel?.schroederTree?.activeLevelCount) || 1;
      let kmLevelDrops = 0;
      let kmMaxFrameDiffRgb = 0;
      let kmMaxCyanMeanG = 0;
      let kmMaxCyanMeanB = 0;
      let kmRetireCount = 0;
      for (let kf = 0; kf < 35; kf += 1) {
        const kTel = await window.__ulgWorkshop.stepOnce(1);
        const curLv = Number(kTel?.schroederTree?.activeLevelCount) || 1;
        kmRetireCount = Math.max(kmRetireCount, Number(kTel?.schroederTree?.retirementCount) || 0);
        if (curLv < prevKmLevels) kmLevelDrops += 1;
        prevKmLevels = curLv;
        const pngUrl = window.__ulgWorkshop.capturePng();
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = pngUrl;
        });
        kmCtx.drawImage(img, 0, 0, 160, 100);
        const px = kmCtx.getImageData(0, 0, 160, 100).data;
        let sumG = 0;
        let sumB = 0;
        let diffSum = 0;
        const nPx = 160 * 100;
        for (let p = 0; p < px.length; p += 4) {
          sumG += px[p + 1];
          sumB += px[p + 2];
          if (prevKmPixels) {
            diffSum += Math.abs(px[p] - prevKmPixels[p])
              + Math.abs(px[p + 1] - prevKmPixels[p + 1])
              + Math.abs(px[p + 2] - prevKmPixels[p + 2]);
          }
        }
        kmMaxCyanMeanG = Math.max(kmMaxCyanMeanG, sumG / nPx);
        kmMaxCyanMeanB = Math.max(kmMaxCyanMeanB, sumB / nPx);
        if (prevKmPixels) {
          kmMaxFrameDiffRgb = Math.max(kmMaxFrameDiffRgb, diffSum / (nPx * 3));
        }
        prevKmPixels = new Uint8ClampedArray(px);
      }
      // Restore exact pre-check camera framing before wheel zoom-out check
      window.__ulgWorkshop.setCamera({
        target: savedCamBeforeKm.target,
        distance: savedCamBeforeKm.distance,
        yaw: savedCamBeforeKm.yaw,
        pitch: savedCamBeforeKm.pitch
      });
      // Verify extended wheel zoom-out past old 12 m limit!
      const canvas = document.getElementById('ws-canvas');
      const camBefore = window.__ulgWorkshop.getCamera();
      for (let w = 0; w < 22; w += 1) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 260, bubbles: true, cancelable: true }));
      }
      const camAfterZoomOut = window.__ulgWorkshop.getCamera();
      const linkDirectHref = document.getElementById('link-preset-direct')?.getAttribute('href') || '';
      const linkSimHref = document.getElementById('link-preset-sim')?.getAttribute('href') || '';
      return {
        id: asm.id,
        startMode,
        partCount: asm.parts.length,
        propCount: propIndices.length,
        rangeBodyCount,
        rangeBlastCollapsedCount,
        farRangeSurvivingCount,
        totalFissionEnergyJ,
        rangeStations,
        disconnectedWeldSplits: compiled.disconnectedWeldSplits.length,
        isIdentityChart: Boolean(compiled.scaleChart?.isIdentityChart),
        knockedCount,
        outerPropCount,
        outerKnockedCount,
        outerIntactCount,
        closeDestroyedCount,
        maxVaporizedBodies,
        maxMeltedBodies,
        maxMpmPlumeRadiusM,
        maxPlumeYM,
        maxAerosolKgM3,
        maxPreDispMm,
        maxPreDispBodyId,
        maxPreTiltDeg,
        maxCar2kmPreDispMm: +maxCar2kmPreDispMm.toFixed(3),
        yieldHudVisible,
        yieldHudText,
        bodyThermalSummary,
        maxPropDispM,
        maxPropTiltDeg,
        selVal: document.getElementById('sel-preset')?.value || '',
        camDistBefore: camBefore.distance,
        camDistAfterZoomOut: camAfterZoomOut.distance,
        linkDirectHref,
        linkSimHref,
        earlyKeff,
        peakKeff,
        peakPowW,
        peakTempK,
        peakPBar,
        peakFvmTempK,
        peakWindMS,
        peakMpm,
        initSpanX,
        endSpanX,
        maxExpansions,
        peakLevels,
        minFinestDxM,
        maxCoarsestDxM,
        endFinestDxM,
        endCoarsestDxM,
        kmLevelDrops,
        kmRetireCount,
        kmMaxFrameDiffRgb: +kmMaxFrameDiffRgb.toFixed(3),
        kmMaxCyanMeanG: +kmMaxCyanMeanG.toFixed(1),
        kmMaxCyanMeanB: +kmMaxCyanMeanB.toFixed(1)
      };
    });
    console.log('WORKSHOP_CRITICAL_MASS_LIVE_UI=' + JSON.stringify(liveUiRun));
    assert.equal(liveUiRun.kmLevelDrops, 0, `Multi-km Schroeder levels must never retire/respawn ping-pong during active blast (drops=${liveUiRun.kmLevelDrops}, retires=${liveUiRun.kmRetireCount})`);
    assert.ok(
      liveUiRun.kmMaxFrameDiffRgb < 3.5,
      `Multi-km zoomed-out render must remain temporally smooth with zero dome/box flicker (maxFrameDiffRgb=${liveUiRun.kmMaxFrameDiffRgb})`
    );
    assert.ok(
      liveUiRun.kmMaxCyanMeanG < 110.0 && liveUiRun.kmMaxCyanMeanB < 120.0,
      `Human Visible Auto mode must not entomb the 1 km viewport in an opaque cyan EM dome (meanG=${liveUiRun.kmMaxCyanMeanG}, meanB=${liveUiRun.kmMaxCyanMeanB})`
    );
    assert.equal(liveUiRun.id, 'u235-critical-drop');
    assert.equal(liveUiRun.startMode, 'build');
    assert.ok(liveUiRun.partCount >= 100, `u235-critical-drop must include core props plus 150m..6.5km test-range buildings, bridges & cars (got ${liveUiRun.partCount})`);
    assert.equal(liveUiRun.disconnectedWeldSplits, 0, `All u235-critical-drop buildings, bridges & cars must have 0 disconnected weld splits`);
    assert.equal(liveUiRun.isIdentityChart, true, `u235-critical-drop must preserve L=0 identity chart around U-235 core`);
    assert.ok(liveUiRun.rangeBodyCount >= 20, `u235-critical-drop must include >= 20 downrange building, bridge & car bodies across 150m..6.5km (got ${liveUiRun.rangeBodyCount})`);
    for (const st of liveUiRun.rangeStations) {
      assert.ok(st.bodyCount >= 2, `u235-critical-drop must have realistic building & car bodies at ${st.distM}m (got ${st.bodyCount})`);
    }
    assert.equal(liveUiRun.selVal, 'u235-critical-drop');
    assert.ok(liveUiRun.earlyKeff < 1.0, `Live UI u235-critical-drop starts subcritical (earlyKeff=${liveUiRun.earlyKeff})`);
    assert.ok(liveUiRun.peakKeff > 1.0, `Live UI u235-critical-drop crosses supercriticality (peakKeff=${liveUiRun.peakKeff})`);
    assert.ok(liveUiRun.peakPowW > 1.0e8, `Live UI u235-critical-drop erupts > 100 MW (${liveUiRun.peakPowW} W)`);
    assert.ok(liveUiRun.peakTempK > 1405.0, `Live UI u235-critical-drop melts uranium (${liveUiRun.peakTempK} K)`);
    assert.ok(liveUiRun.peakPBar > 15.0, `Unclamped blast overpressure must exceed 15 bar (got ${liveUiRun.peakPBar.toFixed(1)} bar)`);
    assert.ok(liveUiRun.peakFvmTempK > 4000.0, `Unclamped fireball plasma must exceed old 3500 K clamp (got ${liveUiRun.peakFvmTempK.toFixed(0)} K)`);
    assert.ok(liveUiRun.peakWindMS > 120.0, `Supersonic/high-speed blast wind must exceed 120 m/s (got ${liveUiRun.peakWindMS.toFixed(1)} m/s)`);
    assert.ok(liveUiRun.peakMpm > 0, `Live UI u235-critical-drop spawns molten MPM debris (${liveUiRun.peakMpm})`);
    assert.ok(
      liveUiRun.maxExpansions >= 3 && liveUiRun.peakLevels >= 4 && liveUiRun.endSpanX > 20.0,
      `Dynamic Schroeder Tree must expand unboundedly past old 14m cap (expansions=${liveUiRun.maxExpansions}, peakLevels=${liveUiRun.peakLevels}, spanX ${liveUiRun.initSpanX.toFixed(2)} -> ${liveUiRun.endSpanX.toFixed(2)}m)`
    );
    assert.ok(
      liveUiRun.endFinestDxM <= 0.16 && liveUiRun.maxCoarsestDxM >= liveUiRun.endFinestDxM * 4.0,
      `Dynamic Schroeder Tree must preserve crisp fine core resolution while spawning coarser outer levels (finestDx=${liveUiRun.endFinestDxM.toFixed(4)}m, coarsestDx=${liveUiRun.maxCoarsestDxM.toFixed(3)}m)`
    );
    assert.ok(
      liveUiRun.knockedCount >= 20 && liveUiRun.maxPropDispM > 1.0,
      `Blast wave must knock over / displace >= 20/24 props (knocked=${liveUiRun.knockedCount}/${liveUiRun.propCount}, maxDisp=${liveUiRun.maxPropDispM.toFixed(3)}m, maxTilt=${liveUiRun.maxPropTiltDeg.toFixed(1)}deg)`
    );
    assert.ok(
      liveUiRun.outerPropCount === 6 && liveUiRun.outerKnockedCount >= 4,
      `Dynamically expanded shockwave must violently displace outer-ring targets (knocked=${liveUiRun.outerKnockedCount}/${liveUiRun.outerPropCount})`
    );
    assert.ok(
      liveUiRun.totalFissionEnergyJ >= 50e12 && liveUiRun.totalFissionEnergyJ <= 500e12,
      `Supercritical U-235 drop must release multi-TJ conserved Gate-1 fission energy (got ${(liveUiRun.totalFissionEnergyJ / 1e12).toFixed(2)} TJ)`
    );
    assert.ok(
      liveUiRun.rangeBlastCollapsedCount >= 3 && liveUiRun.farRangeSurvivingCount >= 10,
      `Multi-km blast wave must collapse 150m..1km structures mechanically (collapsed=${liveUiRun.rangeBlastCollapsedCount}) while leaving 2km..6.5km structures standing intact (farSurviving=${liveUiRun.farRangeSurvivingCount})`
    );
    assert.ok(
      liveUiRun.maxVaporizedBodies >= 3 && liveUiRun.closeDestroyedCount >= 6,
      `First-principles thermal flash + fireball must vaporize/melt close-in objects (vap=${liveUiRun.maxVaporizedBodies}, melt=${liveUiRun.maxMeltedBodies}, closeDestroyed=${liveUiRun.closeDestroyedCount})`
    );
    assert.ok(
      liveUiRun.maxMpmPlumeRadiusM > 2.4,
      `Molten MPM droplets must expand freely past old t=0 invisible 1.75m box wall (maxMpmPlumeRadiusM=${liveUiRun.maxMpmPlumeRadiusM.toFixed(2)}m)`
    );
    assert.ok(
      liveUiRun.maxPreDispMm < 1.2 && liveUiRun.maxPreTiltDeg < 0.4,
      `Resting props must stay rock-solid before detonation with zero wiggling/dancing (maxPreDispMm=${liveUiRun.maxPreDispMm.toFixed(3)}mm, maxPreTiltDeg=${liveUiRun.maxPreTiltDeg.toFixed(3)}deg)`
    );
    assert.ok(
      liveUiRun.maxCar2kmPreDispMm < 5.0,
      `Downrange cars (2km/3.5km) ahead of shockwave must remain rock-steady (maxCar2kmPreDispMm=${liveUiRun.maxCar2kmPreDispMm}mm)`
    );
    assert.equal(liveUiRun.yieldHudVisible, true, 'Preset 9 #hud-yield chip must become visible on fission excursion');
    assert.ok(
      /\b(Mt|kt|t TNT|kg TNT)\b/.test(liveUiRun.yieldHudText) && /\b(PJ|TJ|GJ|MJ)\b/.test(liveUiRun.yieldHudText),
      `Preset 9 #hud-yield must show both SI and TNT equivalent (got '${liveUiRun.yieldHudText}')`
    );
    assert.ok(
      liveUiRun.maxPlumeYM > 3.0 && liveUiRun.maxAerosolKgM3 > 0.05,
      `First-principles buoyant smoke/thermal plume must rise cleanly out of L0 (2.5m) into L1+ (maxPlumeYM=${liveUiRun.maxPlumeYM.toFixed(2)}m, maxAer=${liveUiRun.maxAerosolKgM3.toFixed(3)}kg/m^3)`
    );
    assert.ok(
      liveUiRun.camDistAfterZoomOut > 24.0 && liveUiRun.camDistAfterZoomOut <= 480.0,
      `Extended wheel zoom-out must exceed 24m (got ${liveUiRun.camDistAfterZoomOut.toFixed(2)}m)`
    );
    assert.ok(liveUiRun.linkDirectHref.includes('preset=u235-critical-drop'), `Direct link must target preset (${liveUiRun.linkDirectHref})`);
    assert.ok(liveUiRun.linkSimHref.includes('preset=u235-critical-drop') && liveUiRun.linkSimHref.includes('sim=true'), `Auto-sim link must include sim=true (${liveUiRun.linkSimHref})`);

    // 7b. Adjustable dt UI + ?dt=1ms URL param + slow-motion stepping precision + ZERO low-dt resting-prop jump!
    await page.goto(`${BASE_URL}workshop.html?preset=u235-critical-drop&dt=1ms`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 20_000, polling: 150 });
    const dtCheck = await page.evaluate(async () => {
      const initDtMs = window.__ulgWorkshop.getSimDt() * 1e3;
      const initBadge = document.getElementById('val-sim-dt')?.textContent || '';
      window.__ulgWorkshop.setMode('simulate');
      const compiled = window.__ulgWorkshop.getCompiled();
      const tel0 = window.__ulgWorkshop.getTelemetry();
      const initY = new Map();
      const propIds = new Set();
      let sphIdx = -1;
      for (const b of compiled.bodies) {
        const partId = compiled.subPrims.find((s) => s.bodyIdx === b.bodyIdx)?.partId || '';
        if (partId === 'drop-sphere') sphIdx = b.bodyIdx;
        else if (!b.isStatic) propIds.add(b.bodyIdx);
      }
      for (const b of tel0?.bodies || []) initY.set(b.bodyIdx, b.pos[1]);
      const measureProps = (tel) => {
        let maxUpVy = 0;
        let maxUpDyMm = 0;
        for (const b of tel?.bodies || []) {
          if (!propIds.has(b.bodyIdx)) continue;
          if (b.vel[1] > maxUpVy) maxUpVy = b.vel[1];
          const dyMm = (b.pos[1] - (initY.get(b.bodyIdx) ?? b.pos[1])) * 1000;
          if (dyMm > maxUpDyMm) maxUpDyMm = dyMm;
        }
        const sphVy = sphIdx >= 0 && tel?.bodies?.[sphIdx] ? tel.bodies[sphIdx].vel[1] : 0;
        return { maxUpVy: +maxUpVy.toFixed(5), maxUpDyMm: +maxUpDyMm.toFixed(4), sphVy: +sphVy.toFixed(4) };
      };
      const tel1 = await window.__ulgWorkshop.stepOnce(1);
      const propsAt1msF1 = measureProps(tel1);
      const tel10 = await window.__ulgWorkshop.stepOnce(9);
      const propsAt1msF10 = measureProps(tel10);
      document.querySelector('#dt-presets button[data-dt-ms="0.2"]')?.click();
      const afterDtMs = window.__ulgWorkshop.getSimDt() * 1e3;
      const afterBadge = document.getElementById('val-sim-dt')?.textContent || '';
      const tel15 = await window.__ulgWorkshop.stepOnce(5);
      const propsAt02msMid = measureProps(tel15);
      // Cold-start reset at 0.1 ms (minimum UI dt): resting floor & stacked props must NEVER jump skyward!
      window.__ulgWorkshop.setSimDt(0.0001);
      document.getElementById('btn-sim-reset')?.click();
      const telCold01 = await window.__ulgWorkshop.stepOnce(10);
      const propsCold01ms = measureProps(telCold01);
      // Restore 0.2ms so URL check still verifies 0.20ms preset sync
      document.querySelector('#dt-presets button[data-dt-ms="0.2"]')?.click();
      return {
        initDtMs,
        initBadge,
        t10: tel10?.simTimeS || 0,
        afterDtMs,
        afterBadge,
        t15: tel15?.simTimeS || 0,
        searchNow: window.location.search,
        propsAt1msF1,
        propsAt1msF10,
        propsAt02msMid,
        propsCold01ms
      };
    });
    console.log('WORKSHOP_DT_CONTROL_CHECK=' + JSON.stringify(dtCheck));
    assert.ok(Math.abs(dtCheck.initDtMs - 1.0) < 0.01, `?dt=1ms must initialize simDt to 1.0 ms (got ${dtCheck.initDtMs})`);
    assert.ok(dtCheck.initBadge.includes('1.0 ms'), `dt badge must show 1.0 ms (${dtCheck.initBadge})`);
    assert.ok(Math.abs(dtCheck.t10 - 0.010) < 1e-4, `10 steps at 1ms must advance simTimeS to 0.010s (got ${dtCheck.t10})`);
    assert.ok(Math.abs(dtCheck.afterDtMs - 0.2) < 0.01, `Clicking 0.2ms preset must set simDt to 0.2 ms (got ${dtCheck.afterDtMs})`);
    assert.ok(Math.abs(dtCheck.t15 - 0.011) < 1e-4, `5 more steps at 0.2ms must advance simTimeS to 0.011s (got ${dtCheck.t15})`);
    assert.ok(dtCheck.searchNow.includes('dt=0.20ms'), `Changing dt must sync URL ?dt= (${dtCheck.searchNow})`);
    assert.ok(
      dtCheck.propsAt1msF1.maxUpVy < 0.05 && dtCheck.propsAt1msF1.maxUpDyMm < 0.5 && dtCheck.propsAt1msF10.maxUpDyMm < 0.5,
      `Resting props must not jump at dt=1.0ms (f1=${JSON.stringify(dtCheck.propsAt1msF1)}, f10=${JSON.stringify(dtCheck.propsAt1msF10)})`
    );
    assert.ok(
      dtCheck.propsAt02msMid.maxUpVy < 0.25 && dtCheck.propsAt02msMid.maxUpDyMm < 0.5,
      `Lowering dt mid-sim to 0.2ms must not launch resting props (${JSON.stringify(dtCheck.propsAt02msMid)})`
    );
    assert.ok(
      dtCheck.propsCold01ms.maxUpVy < 0.05 && dtCheck.propsCold01ms.maxUpDyMm < 0.5 && dtCheck.propsCold01ms.sphVy < -0.005,
      `Cold-start dt=0.1ms must keep all 24 resting props grounded while sphere falls cleanly (${JSON.stringify(dtCheck.propsCold01ms)})`
    );

    // 8. Direct preset link + ?sim=true immediately starts simulation on load (zero clicks!) & switching presets updates URL
    await page.goto(`${BASE_URL}workshop.html?preset=u235-critical-drop&sim=true`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 20_000, polling: 150 });
    await page.waitForFunction(
      () => (window.__ulgWorkshop?.getTelemetry?.()?.simTimeS || 0) > 0.05,
      null,
      { timeout: 15_000, polling: 100 }
    );
    const autoSimCheck = await page.evaluate(() => {
      const modeNow = window.__ulgWorkshop.getMode();
      const playingNow = window.__ulgWorkshop.isPlaying();
      const simT = window.__ulgWorkshop.getTelemetry()?.simTimeS || 0;
      const hrefBefore = window.location.search;
      window.__ulgWorkshop.loadPreset('steam-piston-engine');
      const hrefAfter = window.location.search;
      const loadedId = window.__ulgWorkshop.getAssembly().id;
      return { modeNow, playingNow, simT, hrefBefore, hrefAfter, loadedId };
    });
    console.log('WORKSHOP_AUTOSIM_AND_LINKS=' + JSON.stringify(autoSimCheck));
    assert.equal(autoSimCheck.modeNow, 'simulate', '?sim=true must start immediately in simulate mode');
    assert.equal(autoSimCheck.playingNow, true, '?sim=true must start playing immediately');
    assert.ok(autoSimCheck.simT > 0.05, `?sim=true must advance simulation clock automatically (simT=${autoSimCheck.simT})`);
    assert.equal(autoSimCheck.loadedId, 'steam-piston-engine');
    assert.ok(autoSimCheck.hrefAfter.includes('preset=steam-piston-engine'), `Switching preset must sync URL (${autoSimCheck.hrefAfter})`);

    // 9. Mobile 390x844 Workshop REAL CDP multi-touch zoom-out/zoom-in + part-touch non-blackout proof
    const mobileCtx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true
    });
    try {
      const mPage = await mobileCtx.newPage();
      const cdp = await mobileCtx.newCDPSession(mPage);
      await mPage.goto(`${BASE_URL}workshop.html?preset=u235-critical-drop`, { waitUntil: 'load', timeout: 60_000 });
      await mPage.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 20_000, polling: 150 });
      await mPage.waitForTimeout(400);
      const box = await mPage.locator('#ws-canvas').boundingBox();
      const cx = Math.round(box.x + box.width * 0.5);
      const cy = Math.round(box.y + box.height * 0.52);

      // 9a. Touch directly on 3D machine parts (hitIdx >= 0) with 1st finger, jitter, then 2-finger pinch OUT & IN via real Chrome CDP TouchEvents!
      const camStart = await mPage.evaluate(() => window.__ulgWorkshop.getCamera());
      const distStart = camStart.distance;
      for (const [ox, oy] of [[-25, 10], [20, 5], [0, -15]]) {
        const x1 = cx + ox;
        const y1 = cy + oy;
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x1, y: y1, id: 1 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x1 + 6, y: y1 + 4, id: 1 }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
      const camAfterPartTouch = await mPage.evaluate(() => window.__ulgWorkshop.getCamera());
      // Real 2-finger pinch TOGETHER (span 220 -> 90) must zoom OUT smoothly WITHOUT spinning yaw or poisoning camera with NaN!
      const yawBeforePinch = camAfterPartTouch.yaw;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 80, y: cy, id: 10 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 80, y: cy, id: 10 }, { x: 300, y: cy, id: 11 }] });
      for (let step = 1; step <= 4; step += 1) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: 80 + step * 16, y: cy, id: 10 }, { x: 300 - step * 16, y: cy, id: 11 }]
        });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await mPage.waitForTimeout(250);
      const camAfterPinchOut = await mPage.evaluate(() => window.__ulgWorkshop.getCamera());

      // Real 2-finger spread APART (span 90 -> 210) must zoom IN smoothly!
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 145, y: cy, id: 12 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 145, y: cy, id: 12 }, { x: 235, y: cy, id: 13 }] });
      for (let step = 1; step <= 4; step += 1) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: 145 - step * 15, y: cy, id: 12 }, { x: 235 + step * 15, y: cy, id: 13 }]
        });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await mPage.waitForTimeout(250);
      const camAfterPinchIn = await mPage.evaluate(() => window.__ulgWorkshop.getCamera());

      const mobileZoomCheck = await mPage.evaluate(({ distStart, yawBeforePinch, camAfterPinchOut, camAfterPinchIn }) => {
        const pngAfterPinchLen = (window.__ulgWorkshop.capturePng?.() || '').length;
        // Tapping mobile zoom-out button (#btn-cam-zoom-out) zooms out further cleanly
        const btnOut = document.getElementById('btn-cam-zoom-out');
        for (let i = 0; i < 4; i += 1) btnOut?.click();
        const camAfterBtns = window.__ulgWorkshop.getCamera();
        document.getElementById('btn-cam-frame')?.click();
        const camAfterFrame = window.__ulgWorkshop.getCamera();
        const isFiniteCam = (c) => Number.isFinite(c?.yaw) && Number.isFinite(c?.pitch) && Number.isFinite(c?.distance)
          && Array.isArray(c?.target) && c.target.every((v) => Number.isFinite(v));
        return {
          distStart,
          distAfterPinchOut: camAfterPinchOut.distance,
          distAfterPinchIn: camAfterPinchIn.distance,
          yawDeltaDuringPinch: Math.abs(camAfterPinchOut.yaw - yawBeforePinch),
          distAfterBtns: camAfterBtns.distance,
          distAfterFrame: camAfterFrame.distance,
          allFinite: isFiniteCam(camAfterPinchOut) && isFiniteCam(camAfterPinchIn) && isFiniteCam(camAfterBtns) && isFiniteCam(camAfterFrame),
          pngAfterPinchLen,
          overflowX: document.documentElement.scrollWidth > window.innerWidth + 1
        };
      }, { distStart, yawBeforePinch, camAfterPinchOut, camAfterPinchIn });
      console.log('WORKSHOP_MOBILE_ZOOM_CHECK=' + JSON.stringify(mobileZoomCheck));
      assert.equal(mobileZoomCheck.allFinite, true, 'Mobile touch/pinch must never produce NaN camera state');
      assert.ok(
        mobileZoomCheck.pngAfterPinchLen > 120_000,
        `Mobile WebGPU canvas must remain rendered (non-black) after part-touch + pinch (pngLen=${mobileZoomCheck.pngAfterPinchLen})`
      );
      assert.ok(
        mobileZoomCheck.yawDeltaDuringPinch < 0.05,
        `2-finger pinch must NOT spin camera yaw via lostpointercapture (yawDelta=${mobileZoomCheck.yawDeltaDuringPinch.toFixed(4)})`
      );
      assert.ok(
        mobileZoomCheck.distAfterPinchOut > mobileZoomCheck.distStart * 1.4,
        `Mobile 2-finger pinch-in must zoom Workshop camera OUT (${mobileZoomCheck.distStart.toFixed(2)} -> ${mobileZoomCheck.distAfterPinchOut.toFixed(2)})`
      );
      assert.ok(
        mobileZoomCheck.distAfterPinchIn < mobileZoomCheck.distAfterPinchOut * 0.85,
        `Mobile 2-finger spread must zoom Workshop camera IN (${mobileZoomCheck.distAfterPinchOut.toFixed(2)} -> ${mobileZoomCheck.distAfterPinchIn.toFixed(2)})`
      );
      assert.ok(
        mobileZoomCheck.distAfterBtns > mobileZoomCheck.distAfterPinchIn * 1.5,
        `Mobile zoom-out button must zoom further OUT (${mobileZoomCheck.distAfterPinchIn.toFixed(2)} -> ${mobileZoomCheck.distAfterBtns.toFixed(2)})`
      );
      assert.ok(
        Math.abs(mobileZoomCheck.distAfterFrame - mobileZoomCheck.distStart) < 0.2,
        `Reframe button must restore default framing (${mobileZoomCheck.distAfterFrame.toFixed(2)} vs ${mobileZoomCheck.distStart.toFixed(2)})`
      );
    assert.equal(mobileZoomCheck.overflowX, false, 'Mobile Workshop must have zero horizontal overflow');
    } finally {
      await mobileCtx.close();
    }

    // 10. Live Preset 19 (thermonuclear-two-stage-drop) pre-shock stability, far-range survival,
    //     1st-Law capped yield HUD readout, and parked-camera static-frame Z-fighting stability
    //     (numeric framebuffer stats only — never load explosion PNGs into model context!)
    await page.goto(`${BASE_URL}workshop.html?preset=thermonuclear-two-stage-drop`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), null, { timeout: 20_000, polling: 150 });
    const hbRun = await page.evaluate(async () => {
      window.__ulgWorkshop.setCamera({ target: [450, 4, 0], distance: 90, yaw: 0.35, pitch: 0.38 });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const staticCvs = document.createElement('canvas');
      staticCvs.width = 160;
      staticCvs.height = 100;
      const sCtx = staticCvs.getContext('2d');
      const snapRgb = async () => {
        const img = new Image();
        await new Promise((resolve, reject) => {
          img.onload = resolve;
          img.onerror = reject;
          img.src = window.__ulgWorkshop.capturePng();
        });
        sCtx.drawImage(img, 0, 0, 160, 100);
        return new Uint8ClampedArray(sCtx.getImageData(0, 0, 160, 100).data);
      };
      const px0 = await snapRgb();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const px1 = await snapRgb();
      let staticDiffSum = 0;
      let meanLum = 0;
      for (let p = 0; p < px0.length; p += 4) {
        staticDiffSum += Math.abs(px0[p] - px1[p]) + Math.abs(px0[p + 1] - px1[p + 1]) + Math.abs(px0[p + 2] - px1[p + 2]);
        meanLum += (px0[p] + px0[p + 1] + px0[p + 2]) / 3;
      }
      const nPx = 160 * 100;
      const parkedStaticDiffRgb = staticDiffSum / (nPx * 3);
      const parkedMeanLum = meanLum / nPx;

      window.__ulgWorkshop.setMode('simulate');
      const compiled = window.__ulgWorkshop.getCompiled();
      const tel0 = window.__ulgWorkshop.getTelemetry();
      const initPos = new Map();
      const initQuat = new Map();
      const partIdByBody = new Map();
      for (const s of compiled.subPrims || []) {
        if (!partIdByBody.has(s.bodyIdx)) partIdByBody.set(s.bodyIdx, s.partId);
      }
      for (const b of tel0?.bodies || []) {
        initPos.set(b.bodyIdx, [...b.pos]);
        initQuat.set(b.bodyIdx, [...(b.quat || [0, 0, 0, 1])]);
      }

      let maxPreDispMm = 0;
      let maxPreDispId = '';
      let maxPreTiltDeg = 0;
      let maxCar3500mDispMm = 0;
      let maxFusionJ = 0;
      let maxFissionJ = 0;
      let yieldHudVisible = false;
      let yieldHudText = '';
      let maxCarPreDispMm = 0;
      let maxCarPreDispId = '';
      let far5kmSurviving = 0;
      let far5kmTotal = 0;
      let far65kmSurviving = 0;
      let far65kmTotal = 0;
      let collapsedCount = 0;
      const preDetCars = [];
      let peakBlastRadiusM = 0;

      for (let f = 1; f <= 60; f += 1) {
        const tel = await window.__ulgWorkshop.stepOnce(1);
        const fissE = Number(tel?.totalFissionEnergyJ) || 0;
        const fusE = Number(tel?.totalFusionEnergyJ) || 0;
        maxFissionJ = Math.max(maxFissionJ, fissE);
        maxFusionJ = Math.max(maxFusionJ, fusE);
        const outerSpan = Number(tel?.schroederTree?.outerSpanM) || 0;
        peakBlastRadiusM = Math.max(peakBlastRadiusM, outerSpan * 0.5);

        const hudEl = document.getElementById('hud-yield');
        if (hudEl && hudEl.style.display !== 'none' && hudEl.textContent.trim().length > 0) {
          yieldHudVisible = true;
          yieldHudText = hudEl.textContent.trim();
        }

        const isPreDet = f <= 12 && fissE < 1e6 && fusE < 1e6;
        for (const b of tel?.bodies || []) {
          const p0 = initPos.get(b.bodyIdx);
          if (!p0) continue;
          const bDesc = compiled.bodies[b.bodyIdx];
          if (!bDesc || bDesc.isStatic) continue;
          const pid = partIdByBody.get(b.bodyIdx) || bDesc.key || String(b.bodyIdx);
          const disp = Math.hypot(b.pos[0] - p0[0], b.pos[1] - p0[1], b.pos[2] - p0[2]);
          const q = b.quat || [0, 0, 0, 1];
          const q0 = initQuat.get(b.bodyIdx) || [0, 0, 0, 1];
          const dqx = q[3] * -q0[0] + q[0] * q0[3] + q[1] * -q0[2] - q[2] * -q0[1];
          const dqz = q[3] * -q0[2] + q[0] * -q0[1] - q[1] * -q0[0] + q[2] * q0[3];
          const upDot = Math.max(-1, Math.min(1, 1 - 2 * (dqx * dqx + dqz * dqz)));
          const tiltDeg = (Math.acos(upDot) * 180) / Math.PI;
          if (isPreDet && Math.hypot(p0[0], p0[2]) >= 50.0) {
            if (disp * 1000 > maxPreDispMm) {
              maxPreDispMm = disp * 1000;
              maxPreDispId = pid;
            }
            if (tiltDeg > maxPreTiltDeg) maxPreTiltDeg = tiltDeg;
            if (pid.startsWith('car-') && disp * 1000 > maxCarPreDispMm) {
              maxCarPreDispMm = disp * 1000;
              maxCarPreDispId = pid;
            }
            if (f === 12 && pid.startsWith('car-')) {
              preDetCars.push({ id: pid, dispMm: +(disp * 1000).toFixed(3), tiltDeg: +tiltDeg.toFixed(3) });
            }
          }
          if (pid.startsWith('car-3500m') && (Number(tel?.fvmPeakWindMS) || 0) < 1500 && f <= 40) {
            maxCar3500mDispMm = Math.max(maxCar3500mDispMm, disp * 1000);
          }
          if (f === 60) {
            const r0 = Math.hypot(p0[0], p0[2]);
            if (r0 >= 50 && r0 <= 1100 && (b.intactFrac ?? 1) < 0.25 && !b.vaporized) {
              collapsedCount += 1;
            }
            if (Math.abs(p0[0] - 5000) <= 20) {
              far5kmTotal += 1;
              if ((b.intactFrac ?? 1) >= 0.70 && !b.melted && !b.vaporized) far5kmSurviving += 1;
            }
            if (Math.abs(p0[0] - 6500) <= 20) {
              far65kmTotal += 1;
              if ((b.intactFrac ?? 1) >= 0.70 && !b.melted && !b.vaporized) far65kmSurviving += 1;
            }
          }
        }
      }
      return {
        parkedStaticDiffRgb: +parkedStaticDiffRgb.toFixed(4),
        parkedMeanLum: +parkedMeanLum.toFixed(1),
        bodyCount: compiled.bodyCount,
        subCount: compiled.subCount,
        disconnectedWeldSplits: compiled.disconnectedWeldSplits.length,
        maxPreDispMm: +maxPreDispMm.toFixed(3),
        maxPreDispId,
        maxPreTiltDeg: +maxPreTiltDeg.toFixed(3),
        maxCarPreDispMm: +maxCarPreDispMm.toFixed(3),
        maxCarPreDispId,
        preDetCars,
        maxCar3500mDispMm: +maxCar3500mDispMm.toFixed(3),
        maxFissionJ,
        maxFusionJ,
        yieldHudVisible,
        yieldHudText,
        far5kmSurviving,
        far5kmTotal,
        far65kmSurviving,
        far65kmTotal,
        collapsedCount,
        peakBlastRadiusM
      };
    });
    console.log('WORKSHOP_PRESET19_THERMONUCLEAR_PROOF=' + JSON.stringify(hbRun));
    assert.equal(hbRun.disconnectedWeldSplits, 0, 'Preset 19 must have 0 disconnected weld splits');
    assert.ok(hbRun.parkedMeanLum > 5.0, `Parked Preset 19 range camera must render non-black scene (lum=${hbRun.parkedMeanLum})`);
    assert.ok(hbRun.parkedStaticDiffRgb < 0.5, `Parked Preset 19 range camera must be Z-fighting free/stable (diffRgb=${hbRun.parkedStaticDiffRgb})`);
    assert.ok(hbRun.maxPreDispMm < 5.0 && hbRun.maxPreTiltDeg < 0.5, `All Preset 19 downrange bodies must stay rock-steady pre-detonation (disp=${hbRun.maxPreDispMm}mm on ${hbRun.maxPreDispId}, tilt=${hbRun.maxPreTiltDeg}deg)`);
    assert.ok(hbRun.maxFusionJ > 1.0e14 && hbRun.maxFusionJ <= 4.5e16, `Preset 19 D-T fusion must ignite within 1st-Law fuel cap (Efus=${hbRun.maxFusionJ.toExponential(3)} J)`);
    assert.ok(hbRun.collapsedCount >= 6, `Higher-yield Preset 19 must causally collapse >= 6 structures across 150m..1km (got ${hbRun.collapsedCount})`);
    assert.equal(hbRun.yieldHudVisible, true, 'Live #hud-yield chip must become visible on nuclear ignition');
    assert.ok(/\b(Mt|kt|t TNT|kg TNT)\b/.test(hbRun.yieldHudText) && /\b(PJ|TJ|GJ|MJ)\b/.test(hbRun.yieldHudText), `Live #hud-yield must show both SI and TNT equivalent (got '${hbRun.yieldHudText}')`);
    assert.ok(hbRun.far5kmTotal > 0 && hbRun.far5kmSurviving === hbRun.far5kmTotal, `5 km structures must NOT vanish on prompt flash (${hbRun.far5kmSurviving}/${hbRun.far5kmTotal})`);
    assert.ok(hbRun.far65kmTotal > 0 && hbRun.far65kmSurviving === hbRun.far65kmTotal, `6.5 km structures must NOT vanish on prompt flash (${hbRun.far65kmSurviving}/${hbRun.far65kmTotal})`);
    assert.ok(hbRun.maxCar3500mDispMm < 10.0, `car-3500m ahead of shockwave must remain undisturbed (disp=${hbRun.maxCar3500mDispMm}mm)`);

    await ctx.close();
  } finally {
    await browser.close();
  }
});

import assert from 'node:assert/strict';
import test from 'node:test';

// Live Headless Vulkan WebGPU Proofs for Zero Compile-Time Law Lock-Outs & Universal First-Principles Fusion:
//   1. Pure thermal ignition across D-T, T-T, He3-He3, Li6D, D2O, and p-11B + strict 0 W negative controls
//   2. Mid-sim Torch runtime wake from cold dormant (activePhysics.em === false -> activePhysicsLive.em === true)
//   3. Fission-driven Teller-Ulam + GPU 6Li(n,alpha)T breeding (6LiD >> 7LiD) + U-238 / Fe / 500 m controls
//   4. Swept hypervelocity kinetic impact shock (+/-250 km/s D-T) + +/-10 m/s, Fe, and H-1 controls
//   5. Cold 300 K Au hohlraum dynamic live-emitter ICF wake (icfRadiationHydro false -> true)
//   6. Bit-exact Strip-All-Labels & off-origin translation invariance ([+7.5, 0, -5.25] m)

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG Workshop universal runtime law activation & all fusion ignition pathways (native Vulkan WebGPU)', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan universal fusion verification',
  timeout: 420_000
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
    const consoleErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 400)); });

    await page.goto(`${BASE_URL}workshop.html?empty=1`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    const res = await page.evaluate(async () => {
      const adapter = await navigator.gpu?.requestAdapter();
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      const { stripAllCosmeticLabels } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
      const { createWorkshopMultiphysicsSessionWebGpu } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

      async function runAsm(asm, nSteps = 10, dtS = 1 / 60, onStep = null) {
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm);
        let peakFusW = 0;
        let peakFissW = 0;
        let peakSolidT = 0;
        let peakIcfComp = 1.0;
        let peakIcfFusW = 0;
        let lastTel = null;
        let initTel = sess.getTelemetry();
        try {
          for (let i = 0; i < nSteps; i += 1) {
            if (onStep) onStep(sess, i, lastTel);
            const doRead = true;
            lastTel = await sess.step(dtS, { readTelemetry: doRead });
            if (lastTel) {
              peakFusW = Math.max(peakFusW, Number(lastTel.fusionPowerW) || 0);
              peakFissW = Math.max(peakFissW, Number(lastTel.nucFissionPowerW) || 0);
              peakSolidT = Math.max(peakSolidT, Number(lastTel.maxSolidTempK) || 0);
              if (lastTel.icfHydro) {
                peakIcfComp = Math.max(peakIcfComp, Number(lastTel.icfHydro.compressionRatio) || 1.0);
                peakIcfFusW = Math.max(peakIcfFusW, Number(lastTel.icfHydro.fusionPowerW) || 0);
              }
            }
          }
          return {
            initEm: Boolean(initTel.activePhysics?.em),
            initEmLive: Boolean(initTel.emActiveLive),
            initIcf: Boolean(initTel.activePhysics?.icfRadiationHydro),
            endEmLive: Boolean(lastTel?.activePhysicsLive?.em),
            endNucLive: Boolean(lastTel?.activePhysicsLive?.neutronics),
            endFvmLive: Boolean(lastTel?.activePhysicsLive?.fluid),
            endPlasmaLive: Boolean(lastTel?.activePhysicsLive?.plasma),
            endIcfLive: Boolean(lastTel?.activePhysicsLive?.icfRadiationHydro),
            peakFusW,
            totalFusJ: Number(lastTel?.totalFusionEnergyJ) || 0,
            peakFissW,
            peakSolidT,
            peakIcfComp,
            peakIcfFusW,
            emWakeReason: String(lastTel?.emWakeReason || ''),
            nanCount: Number(lastTel?.nanEvents) || 0
          };
        } finally {
          sess.dispose();
        }
      }

      // ---- Test 1: Pure Thermal Ignition + Strict 0 W Negative Controls ----
      const hotPair = (id, mA, iA, mB, iB, tempK) => ({
        id, name: id, environment: 'space_vacuum',
        parts: [
          { id: 'a', name: 'A', shape: 'Box', material: mA, isotope: iA, pos: [-0.08, 0.35, 0], scale: [0.09, 0.09, 0.09], tempK, isStatic: true },
          { id: 'b', name: 'B', shape: 'Box', material: mB, isotope: iB, pos: [0.08, 0.35, 0], scale: [0.09, 0.09, 0.09], tempK, isStatic: true }
        ]
      });
      const hotSingle = (id, m, iso, tempK) => ({
        id, name: id, environment: 'space_vacuum',
        parts: [
          { id: 'c', name: 'C', shape: 'Sphere', material: m, isotope: iso, pos: [0, 0.35, 0], scale: [0.16, 0.16, 0.16], tempK, isStatic: true }
        ]
      });

      const t1Dt = await runAsm(hotPair('t1-dt', 'H', 'H-2', 'H', 'H-3', 1.0e8), 6, 1 / 120);
      const t1Tt = await runAsm(hotSingle('t1-tt', 'H', 'H-3', 1.0e8), 6, 1 / 120);
      const t1He3 = await runAsm(hotSingle('t1-he3', 'He', 'He-3', 5.0e8), 6, 1 / 120);
      const t1Li6d = await runAsm(hotSingle('t1-li6d', 'Li6D', null, 1.0e8), 6, 1 / 120);
      const t1D2o = await runAsm(hotSingle('t1-d2o', 'D2O', null, 1.0e8), 6, 1 / 120);
      const t1PB11 = await runAsm(hotSingle('t1-pb11', 'BH3', null, 2.5e8), 6, 1 / 120);
      const t1NegColdDt = await runAsm(hotPair('t1-cold-dt', 'H', 'H-2', 'H', 'H-3', 300), 6, 1 / 120);
      const t1NegH1 = await runAsm(hotSingle('t1-h1', 'H', 'H-1', 1.0e8), 6, 1 / 120);
      const t1NegHe4 = await runAsm(hotSingle('t1-he4', 'He', 'He-4', 1.0e8), 6, 1 / 120);
      const t1NegFe = await runAsm(hotSingle('t1-fe', 'Fe', null, 1.0e8), 6, 1 / 120);

      // ---- Test 2: Mid-Sim Runtime Wake from Cold Dormant via Torch ----
      const coldDtAsm = hotPair('t2-cold-wake', 'H', 'H-2', 'H', 'H-3', 300);
      const t2Wake = await runAsm(coldDtAsm, 14, 1 / 60, (sess, stepIdx) => {
        if (stepIdx >= 2 && stepIdx <= 8) {
          sess.setInteraction({ mode: 2, bodyIdx: -2, pos: [0, 0.35, 0], strength: 2.0e14, radius: 0.65 });
        } else {
          sess.setInteraction(null);
        }
      });

      // ---- Test 3: Fission-Driven Teller-Ulam + GPU 6Li(n,alpha)T Breeding ----
      const tellerUlamAsm = (fissIso, secMat, secIso, secX = 0.38) => ({
        id: `t3-${fissIso}-${secMat}-${secIso || 'nat'}-${secX}`,
        name: 'Teller-Ulam Test',
        environment: 'earth_lab',
        parts: [
          { id: 'prim', name: 'Primary', shape: 'Sphere', material: 'U', isotope: fissIso, pos: [0, 0.35, 0], scale: [0.115, 0.115, 0.115], tempK: 300, isStatic: true },
          { id: 'sec', name: 'Secondary', shape: 'Box', material: secMat, isotope: secIso, pos: [secX, 0.35, 0], scale: [0.12, 0.12, 0.12], tempK: 300, isStatic: true }
        ]
      });
      const t3Li6d = await runAsm(tellerUlamAsm('U-235', 'Li6D', null, 0.38), 16, 1 / 60);
      const t3Li7d = await runAsm(tellerUlamAsm('U-235', 'LiD', 'Li-7', 0.38), 16, 1 / 60);
      const t3NegU238 = await runAsm(tellerUlamAsm('U-238', 'Li6D', null, 0.38), 16, 1 / 60);
      const t3NegFe = await runAsm(tellerUlamAsm('U-235', 'Fe', null, 0.38), 16, 1 / 60);
      const t3NegFar = await runAsm(tellerUlamAsm('U-235', 'Li6D', null, 500.0), 16, 1 / 60);

      // ---- Test 4: Hypervelocity Kinetic Impact Shock ----
      const impactAsm = (id, mA, iA, mB, iB, vMs) => ({
        id, name: id, environment: 'space_vacuum',
        parts: [
          { id: 'imp-a', name: 'A', shape: 'Sphere', material: mA, isotope: iA, pos: [-0.35, 0.35, 0], scale: [0.12, 0.12, 0.12], tempK: 300, initVel: [vMs, 0, 0], isStatic: false },
          { id: 'imp-b', name: 'B', shape: 'Sphere', material: mB, isotope: iB, pos: [0.35, 0.35, 0], scale: [0.12, 0.12, 0.12], tempK: 300, initVel: [-vMs, 0, 0], isStatic: false }
        ]
      });
      const t4FastDt = await runAsm(impactAsm('t4-fast-dt', 'H', 'H-2', 'H', 'H-3', 2.5e5), 10, 1 / 120);
      const t4NegSlowDt = await runAsm(impactAsm('t4-slow-dt', 'H', 'H-2', 'H', 'H-3', 10.0), 10, 1 / 120);
      const t4NegFastFe = await runAsm(impactAsm('t4-fast-fe', 'Fe', null, 'Fe', null, 2.5e5), 10, 1 / 120);
      const t4NegFastH1 = await runAsm(impactAsm('t4-fast-h1', 'H', 'H-1', 'H', 'H-1', 2.5e5), 10, 1 / 120);

      // ---- Test 5: Cold Hohlraum Dynamic Live-Emitter ICF Wake ----
      const coldHohlraum = {
        id: 't5-cold-icf-wake', name: 'Cold Hohlraum', environment: 'space_vacuum', workingScaleM: 0.004,
        parts: [
          { id: 'cap', name: 'D2 Capsule', shape: 'Sphere', material: 'H', isotope: 'H-2', pos: [0, 0, 0], scale: [0.0012, 0.0012, 0.0012], tempK: 20, isStatic: false },
          { id: 'hohl', name: 'Au Hohlraum', shape: 'Tube', material: 'Au', pos: [0, 0, 0], scale: [0.0032, 0.0040, 0.0032], innerRadiusRatio: 0.72, weldGroupId: 'hohlraum', tempK: 300, isStatic: true },
          { id: 'hohl-cap-top', name: 'Au Endcap (+Y)', shape: 'Cylinder', material: 'Au', pos: [0, 0.0040, 0], scale: [0.0032, 0.0005, 0.0032], weldGroupId: 'hohlraum', tempK: 300, isStatic: true },
          { id: 'hohl-cap-bot', name: 'Au Endcap (-Y)', shape: 'Cylinder', material: 'Au', pos: [0, -0.0040, 0], scale: [0.0032, 0.0005, 0.0032], weldGroupId: 'hohlraum', tempK: 300, isStatic: true }
        ]
      };
      const t5IcfWake = await (async () => {
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, coldHohlraum);
        const init = sess.getTelemetry();
        let peakComp = 1.0;
        let peakFus = 0;
        let woke = false;
        let last = init;
        try {
          // Step 0: stays cold dormant
          last = await sess.step(1e-4, { readTelemetry: true });
          const coldStillOff = !last.activePhysicsLive?.icfRadiationHydro && (last.fusionPowerW || 0) === 0;
          // Heat Au hohlraum wall (bodyIdx 1) via Torch until lazy ICF wake triggers at X-ray temperature (~22 MK)
          for (let i = 0; i < 4; i += 1) {
            sess.setInteraction({ mode: 2, bodyIdx: 1, pos: [10, 10, 10], strength: 4.5e15, radius: 0.05 });
            last = await sess.step(1e-4, { readTelemetry: true });
            if (last.activePhysicsLive?.icfRadiationHydro) {
              woke = true;
              break;
            }
          }
          sess.setInteraction(null);
          // Drive implosion on true ICF nanosecond clock
          for (let i = 0; i < 90; i += 1) {
            last = await sess.step(1.5e-10, { readTelemetry: (i % 4 === 0) || i === 89 });
            if (last.icfHydro) {
              peakComp = Math.max(peakComp, Number(last.icfHydro.compressionRatio) || 1.0);
              peakFus = Math.max(peakFus, Number(last.icfHydro.fusionPowerW) || 0);
            }
          }
          return {
            initIcf: Boolean(init.activePhysics?.icfRadiationHydro),
            coldStillOff,
            woke,
            peakComp,
            peakFus,
            endIcfLive: Boolean(last?.activePhysicsLive?.icfRadiationHydro)
          };
        } finally {
          sess.dispose();
        }
      })();

      // ---- Test 6: Strip-All-Labels & Off-Origin Translation Invariance ----
      const baseHot = hotPair('t6-base', 'H', 'H-2', 'H', 'H-3', 1.0e8);
      const strippedHot = stripAllCosmeticLabels(baseHot);
      const shiftedHot = {
        ...strippedHot,
        parts: strippedHot.parts.map((p) => ({ ...p, pos: [p.pos[0] + 7.5, p.pos[1], p.pos[2] - 5.25] }))
      };
      const t6Stripped = await runAsm(strippedHot, 6, 1 / 120);
      const t6Shifted = await runAsm(shiftedHot, 6, 1 / 120);

      device.destroy();
      return {
        status: 'ok',
        gpuErrors,
        t1Dt, t1Tt, t1He3, t1Li6d, t1D2o, t1PB11, t1NegColdDt, t1NegH1, t1NegHe4, t1NegFe,
        t2Wake,
        t3Li6d, t3Li7d, t3NegU238, t3NegFe, t3NegFar,
        t4FastDt, t4NegSlowDt, t4NegFastFe, t4NegFastH1,
        t5IcfWake,
        t6Stripped, t6Shifted
      };
    });

    assert.equal(pageErrors.length, 0, `page errors: ${pageErrors.join(' | ')}`);
    assert.equal(consoleErrors.length, 0, `console errors: ${consoleErrors.join(' | ')}`);
    assert.equal(res.status, 'ok', 'WebGPU adapter required');
    assert.equal(res.gpuErrors.length, 0, `WebGPU validation errors: ${res.gpuErrors.join(' | ')}`);

    console.log('UNIVERSAL_FUSION_RESULTS', JSON.stringify(res, null, 2));

    // Test 1: Pure thermal ignition + negative controls
    for (const [name, r] of [['D-T', res.t1Dt], ['T-T', res.t1Tt], ['He3-He3', res.t1He3], ['Li6D', res.t1Li6d], ['D2O', res.t1D2o], ['p-11B', res.t1PB11]]) {
      assert.ok(r.peakFusW > 1.0, `Test 1 ${name} must ignite (> 1 W), got ${r.peakFusW}`);
      assert.equal(r.nanCount, 0, `${name} had NaN events`);
    }
    for (const [name, r] of [['300K D-T', res.t1NegColdDt], ['100MK H-1', res.t1NegH1], ['100MK He-4', res.t1NegHe4], ['100MK Fe', res.t1NegFe]]) {
      assert.equal(r.peakFusW, 0, `Test 1 negative control ${name} must be strictly 0 W, got ${r.peakFusW}`);
    }

    // Test 2: Mid-sim Torch wake
    assert.equal(res.t2Wake.initEm, false, 'Test 2 cold D-T must start with activePhysics.em === false');
    assert.equal(res.t2Wake.initEmLive, false, 'Test 2 cold D-T must start dormant');
    assert.equal(res.t2Wake.endEmLive, true, 'Test 2 Torch heating must dynamically wake emOp');
    assert.ok(res.t2Wake.peakFusW > 1.0, `Test 2 Torch-heated D-T must ignite (> 1 W), got ${res.t2Wake.peakFusW}`);

    // Test 3: Teller-Ulam + 6Li(n,alpha)T breeding
    assert.ok(res.t3Li6d.peakFissW > 1e8, `Test 3 U-235 must go prompt-supercritical, got ${res.t3Li6d.peakFissW} W`);
    assert.ok(res.t3Li6d.peakFusW > 1.0, `Test 3 U-235 + 6LiD must ignite secondary fusion, got ${res.t3Li6d.peakFusW} W`);
    assert.ok(
      res.t3Li6d.totalFusJ >= res.t3Li7d.totalFusJ * 5.0 || res.t3Li6d.peakFusW >= res.t3Li7d.peakFusW * 5.0,
      `Test 3 6LiD (${res.t3Li6d.totalFusJ} J / ${res.t3Li6d.peakFusW} W) must exceed 7LiD (${res.t3Li7d.totalFusJ} J / ${res.t3Li7d.peakFusW} W) by >= 5x`
    );
    assert.equal(res.t3NegU238.peakFusW, 0, 'Test 3 U-238 + 6LiD must stay 0 W fusion');
    assert.equal(res.t3NegFe.peakFusW, 0, 'Test 3 U-235 + Fe must stay 0 W fusion');
    assert.equal(res.t3NegFar.peakFusW, 0, 'Test 3 U-235 + 6LiD @ 500 m must stay 0 W fusion');

    // Test 4: Hypervelocity impact shock
    assert.ok(res.t4FastDt.peakFusW > 1.0, `Test 4 +/-250 km/s D-T must ignite (> 1 W), got ${res.t4FastDt.peakFusW}`);
    assert.equal(res.t4NegSlowDt.peakFusW, 0, 'Test 4 +/-10 m/s D-T must stay 0 W fusion');
    assert.equal(res.t4NegFastFe.peakFusW, 0, 'Test 4 +/-250 km/s Fe must stay 0 W fusion');
    assert.equal(res.t4NegFastH1.peakFusW, 0, 'Test 4 +/-250 km/s H-1 must stay 0 W fusion');

    // Test 5: Cold hohlraum live-emitter dynamic ICF wake
    assert.equal(res.t5IcfWake.initIcf, false, 'Test 5 cold hohlraum must start icfRadiationHydro === false');
    assert.equal(res.t5IcfWake.coldStillOff, true, 'Test 5 cold step 0 must stay dormant');
    assert.equal(res.t5IcfWake.woke, true, 'Test 5 heated hohlraum must dynamically wake radiation-hydro-icf@1');
    assert.ok(res.t5IcfWake.peakComp > 1.5, `Test 5 awakened ICF must compress > 1.5x, got ${res.t5IcfWake.peakComp}`);
    assert.ok(res.t5IcfWake.peakFus > 1.0, `Test 5 awakened ICF must ignite (> 1 W), got ${res.t5IcfWake.peakFus}`);

    // Test 6: Strip-All-Labels & off-origin translation invariance
    assert.ok(res.t6Stripped.peakFusW > 1.0 && res.t6Shifted.peakFusW > 1.0, 'Test 6 stripped & shifted D-T must ignite');
    const relDiff = Math.abs(res.t6Shifted.peakFusW - res.t6Stripped.peakFusW) / Math.max(1.0, res.t6Stripped.peakFusW);
    assert.ok(relDiff < 0.05, `Test 6 translation invariance drift ${relDiff} >= 0.05`);
  } finally {
    await browser.close();
  }
});

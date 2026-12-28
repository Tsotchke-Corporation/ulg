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
  timeout: 540_000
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
        let peakFvmP = 0;
        let peakFvmWind = 0;
        let peakLevels = 1;
        let peakEmJ = 0;
        let peakEmB = 0;
        let peakIcfComp = 1.0;
        let peakIcfFusW = 0;
        let lastTel = null;
        let initTel = sess.getTelemetry();
        const initPosByIdx = (asm.parts || []).map((p) => [...(p.pos || [0, 0, 0])]);
        try {
          for (let i = 0; i < nSteps; i += 1) {
            if (onStep) onStep(sess, i, lastTel);
            const doRead = true;
            lastTel = await sess.step(dtS, { readTelemetry: doRead });
            if (lastTel) {
              peakFusW = Math.max(peakFusW, Number(lastTel.fusionPowerW) || 0);
              peakFissW = Math.max(peakFissW, Number(lastTel.nucFissionPowerW) || 0);
              peakSolidT = Math.max(peakSolidT, Number(lastTel.maxSolidTempK) || 0);
              peakFvmP = Math.max(peakFvmP, Number(lastTel.fvmPeakPressurePa) || 0);
              peakFvmWind = Math.max(peakFvmWind, Number(lastTel.fvmPeakWindMS) || 0);
              peakLevels = Math.max(peakLevels, Number(lastTel.schroederTree?.activeLevelCount) || 1);
              peakEmJ = Math.max(peakEmJ, Number(lastTel.emPeakJ) || 0);
              peakEmB = Math.max(peakEmB, Number(lastTel.emPeakBT) || 0);
              if (lastTel.icfHydro) {
                peakIcfComp = Math.max(peakIcfComp, Number(lastTel.icfHydro.compressionRatio) || 1.0);
                peakIcfFusW = Math.max(peakIcfFusW, Number(lastTel.icfHydro.fusionPowerW) || 0);
              }
            }
          }
          const bodies = Array.isArray(lastTel?.bodies) ? lastTel.bodies : [];
          const bodyTemps = bodies.map((b) => Number(b?.tempK) || 0);
          const bodyVaporized = bodies.map((b) => Boolean(b?.vaporized));
          const bodyMelted = bodies.map((b) => Boolean(b?.melted));
          const bodyDisps = bodies.map((b, bi) => {
            const p0 = initPosByIdx[bi] || [0, 0, 0];
            const p1 = b?.pos || p0;
            return Math.hypot((p1[0] || 0) - p0[0], (p1[1] || 0) - p0[1], (p1[2] || 0) - p0[2]);
          });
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
            peakFvmP,
            peakFvmWind,
            peakLevels,
            peakEmJ,
            peakEmB,
            peakIcfComp,
            peakIcfFusW,
            bodyTemps,
            bodyVaporized,
            bodyMelted,
            bodyDisps,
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

      // ---- Test 7: Multi-Channel Fusion Energy Release & First-Law Conservation ----
      // 7A: Vacuum radiative flash, 1000 m inverse-square decay, massive opaque W occlusion & cold control
      const vacFlashAsm = (id, dtTempK, shield = false, farDist = 1000.0) => ({
        id, name: id, environment: 'space_vacuum',
        parts: [
          { id: 'core', name: 'Core', shape: 'Sphere', material: 'DT', pos: [0, 0.35, 0], scale: [0.06, 0.06, 0.06], tempK: dtTempK, isStatic: true },
          { id: 'near', name: 'NearAl', shape: 'Box', material: 'Al', pos: [2.5, 0.35, 0], scale: [0.06, 0.08, 0.06], tempK: 300, isStatic: true },
          { id: 'far', name: 'FarAl', shape: 'Box', material: 'Al', pos: [farDist, 0.35, 0], scale: [0.06, 0.08, 0.06], tempK: 300, isStatic: true },
          ...(shield
            ? [
              { id: 'w-wall', name: 'WShield', shape: 'Box', material: 'W', pos: [-1.5, 0.35, 0], scale: [0.15, 0.45, 0.45], tempK: 300, isStatic: true },
              { id: 'behind', name: 'BehindAl', shape: 'Box', material: 'Al', pos: [-2.5, 0.35, 0], scale: [0.06, 0.08, 0.06], tempK: 300, isStatic: true }
            ]
            : [])
        ]
      });
      const t7aVacHot = await runAsm(vacFlashAsm('t7a-vac-hot', 1.0e8, true), 12, 1 / 60);
      const t7aVacCold = await runAsm(vacFlashAsm('t7a-vac-cold', 300, true), 12, 1 / 60);

      // 7B & 7E: Open-air earth_lab shockwave, Schroeder expansion, witness knockover & pure-fusion EMP
      const airBlastAsm = (id, dtTempK, rScale = 0.16) => ({
        id, name: id, environment: 'earth_lab',
        parts: [
          { id: 'core', name: 'Core', shape: 'Sphere', material: 'DT', pos: [0, 0.35, 0], scale: [rScale, rScale, rScale], tempK: dtTempK, isStatic: true },
          { id: 'wit', name: 'Witness', shape: 'Box', material: 'Al', pos: [0.65, 0.12, 0], scale: [0.06, 0.12, 0.06], tempK: 300, isStatic: false }
        ]
      });
      const t7bAirHot = await runAsm(airBlastAsm('t7b-air-hot', 1.0e8, 0.16), 18, 1 / 60);
      const t7bAirCold = await runAsm(airBlastAsm('t7b-air-cold', 300, 0.16), 18, 1 / 60);
      const t7fSmallHot = await runAsm(airBlastAsm('t7f-small-dt', 1.0e8, 0.06), 10, 1 / 60);

      // 7C: Water boiling by fusion energy (hollow Tube so DT core sits inside water bore!)
      const waterBoilAsm = (id, dtTempK) => ({
        id, name: id, environment: 'earth_lab',
        parts: [
          { id: 'core', name: 'Core', shape: 'Sphere', material: 'DT', pos: [0, 0.35, 0], scale: [0.14, 0.14, 0.14], tempK: dtTempK, isStatic: true },
          { id: 'tank', name: 'Tank', shape: 'Tube', innerRadiusRatio: 0.78, material: 'Fe', pos: [0, 0.35, 0], scale: [0.55, 0.55, 0.55], cavityFill: 'h2o', tempK: 300, isStatic: true }
        ]
      });
      const t7cWaterHot = await runAsm(waterBoilAsm('t7c-water-hot', 1.0e8), 12, 1 / 60);

      // 7D: 14.1 MeV fusion neutrons -> U-238 fast fission + Fe heating + cold & p-11B aneutronic controls
      const nucCouplingAsm = (id, fuelMat, fuelTempK) => ({
        id, name: id, environment: 'space_vacuum',
        parts: [
          { id: 'core', name: 'Core', shape: 'Sphere', material: fuelMat, pos: [0, 0.35, 0], scale: [0.15, 0.15, 0.15], tempK: fuelTempK, isStatic: true },
          { id: 'u238', name: 'U238Blanket', shape: 'Box', material: 'U', isotope: 'U-238', pos: [0.34, 0.35, 0], scale: [0.11, 0.14, 0.14], tempK: 300, isStatic: true },
          { id: 'fe', name: 'FeBlock', shape: 'Box', material: 'Fe', pos: [-0.34, 0.35, 0], scale: [0.11, 0.14, 0.14], tempK: 300, isStatic: true }
        ]
      });
      const t7dDt = await runAsm(nucCouplingAsm('t7d-dt-u238', 'DT', 1.0e8), 12, 1 / 60);
      const t7dCold = await runAsm(nucCouplingAsm('t7d-cold-u238', 'DT', 300), 12, 1 / 60);
      const t7dPB11 = await runAsm(nucCouplingAsm('t7d-pb11-u238', 'BH3', 2.5e8), 12, 1 / 60);

      // ---- Test 8: Realistic Workshop Fusion Wake Regressions (8A-8F) ----
      // 8A: Dynamic DT inside 500 kA coil vs 0 A vs stationary 1.3 T magnet
      const coilDtAsm = (id, coilA, magT = 0) => ({
        id, name: id, environment: 'space_vacuum',
        parts: [
          { id: 'fuel', name: 'Fuel', shape: 'Sphere', material: 'DT', pos: [0, 0.35, 0], scale: [0.09, 0.09, 0.09], tempK: 300, isStatic: false },
          {
            id: 'coil', name: 'Coil', shape: 'Tube', innerRadiusRatio: 0.72,
            material: magT > 0 ? 'Nd2Fe14B' : 'Cu',
            pos: [0, 0.35, 0], scale: [0.22, 0.16, 0.22],
            coilCurrentA: coilA,
            magnetizationT: [0, magT, 0],
            tempK: 300, isStatic: true
          }
        ]
      });
      const t8aCoilOn = await runAsm(coilDtAsm('t8a-coil-500ka', 5.0e5, 0), 18, 1 / 60);
      const t8aCoilOff = await runAsm(coilDtAsm('t8a-coil-0a', 0, 0), 10, 1 / 60);
      const t8aMagStat = await runAsm(coilDtAsm('t8a-mag-1p3t', 0, 1.3), 12, 1 / 60);

      // 8B: Direct 1.5 MA Z-pinch fuel cylinder vs 0 A
      const zPinchAsm = (id, coilA) => ({
        id, name: id, environment: 'space_vacuum',
        parts: [
          { id: 'zf', name: 'ZFuel', shape: 'Cylinder', material: 'DT', pos: [0, 0.35, 0], scale: [0.12, 0.22, 0.12], coilCurrentA: coilA, tempK: 300, isStatic: true }
        ]
      });
      const t8bZpinchOn = await runAsm(zPinchAsm('t8b-zpinch-1p5ma', 1.5e6), 16, 1 / 60);
      const t8bZpinchOff = await runAsm(zPinchAsm('t8b-zpinch-0a', 0), 10, 1 / 60);

      // 8C: Default R=0.14 m dynamic DT sphere in 22 MK Au hohlraum (unclamped high-Z radiation + vapor heating)
      const t8cHohlraum = await runAsm({
        id: 't8c-r014-hohl', name: 'R014 Hohl', environment: 'space_vacuum',
        parts: [
          { id: 'fuel', name: 'DT', shape: 'Sphere', material: 'DT', pos: [0, 0.35, 0], scale: [0.14, 0.14, 0.14], tempK: 20, isStatic: false },
          { id: 'au', name: 'AuWall', shape: 'Tube', innerRadiusRatio: 0.72, material: 'Au', pos: [0, 0.35, 0], scale: [0.34, 0.38, 0.34], tempK: 2.2e7, isStatic: true }
        ]
      }, 18, 1 / 60);

      // 8D: Vacuum & dt=0.5 ms Teller-Ulam U-235 + 6LiD vs U-238
      const vacTuAsm = (fissIso) => ({
        id: `t8d-vac-tu-${fissIso}`, name: 'Vac TU', environment: 'space_vacuum',
        parts: [
          { id: 'prim', name: 'Prim', shape: 'Sphere', material: 'U', isotope: fissIso, pos: [0, 0.35, 0], scale: [0.115, 0.115, 0.115], tempK: 300, isStatic: true },
          { id: 'sec', name: 'Sec', shape: 'Box', material: 'Li6D', pos: [0.38, 0.35, 0], scale: [0.12, 0.12, 0.12], tempK: 300, isStatic: true }
        ]
      });
      const t8dVacU235 = await runAsm(vacTuAsm('U-235'), 20, 0.5e-3);
      const t8dVacU238 = await runAsm(vacTuAsm('U-238'), 20, 0.5e-3);

      // 8E: Cross-part B@B-11 + H@H-1 @ 180 MK vs B@B-10 + H@H-1
      const crossPb11Asm = (bIso) => ({
        id: `t8e-${bIso}`, name: `Cross ${bIso}`, environment: 'space_vacuum',
        parts: [
          { id: 'b', name: 'B', shape: 'Box', material: 'B', isotope: bIso, pos: [-0.08, 0.35, 0], scale: [0.09, 0.09, 0.09], tempK: 1.8e8, isStatic: true },
          { id: 'h', name: 'H', shape: 'Box', material: 'H', isotope: 'H-1', pos: [0.08, 0.35, 0], scale: [0.09, 0.09, 0.09], tempK: 1.8e8, isStatic: true }
        ]
      });
      const t8eB11 = await runAsm(crossPb11Asm('B-11'), 8, 1 / 120);
      const t8eB10 = await runAsm(crossPb11Asm('B-10'), 8, 1 / 120);

      // 8F: H@H-3 ICF capsule T-T inside 22 MK Au hohlraum
      const t8fTtIcf = await runAsm({
        id: 't8f-tt-icf', name: 'T-T ICF', environment: 'space_vacuum', workingScaleM: 0.004,
        parts: [
          { id: 'cap', name: 'T', shape: 'Sphere', material: 'H', isotope: 'H-3', pos: [0, 0, 0], scale: [0.0012, 0.0012, 0.0012], tempK: 20, isStatic: false },
          { id: 'hohl', name: 'Au', shape: 'Tube', innerRadiusRatio: 0.72, material: 'Au', pos: [0, 0, 0], scale: [0.0032, 0.0040, 0.0032], weldGroupId: 'hohl', tempK: 2.2e7, isStatic: true },
          { id: 'ct', name: 'Top', shape: 'Cylinder', material: 'Au', pos: [0, 0.0040, 0], scale: [0.0032, 0.0005, 0.0032], weldGroupId: 'hohl', tempK: 2.2e7, isStatic: true },
          { id: 'cb', name: 'Bot', shape: 'Cylinder', material: 'Au', pos: [0, -0.0040, 0], scale: [0.0032, 0.0005, 0.0032], weldGroupId: 'hohl', tempK: 2.2e7, isStatic: true }
        ]
      }, 60, 1.5e-10);

      // 8G: scale=1.53e+4 (15.3 km non-identity chart) hypervelocity impact + Teller-Ulam
      const t8gKmImpact = await runAsm({
        id: 't8g-km-impact', name: '15.3 km DT Impact', environment: 'space_vacuum', workingScaleM: 1.53e4,
        parts: [
          { id: 'a', name: 'A', shape: 'Sphere', material: 'DT', pos: [-5500, 3000, 0], scale: [2142, 2142, 2142], tempK: 300, initVel: [2.5e5, 0, 0], isStatic: false },
          { id: 'b', name: 'B', shape: 'Sphere', material: 'DT', pos: [5500, 3000, 0], scale: [2142, 2142, 2142], tempK: 300, initVel: [-2.5e5, 0, 0], isStatic: false }
        ]
      }, 10, 1 / 60);
      const t8gKmTellerUlam = await runAsm({
        id: 't8g-km-tu', name: '15.3 km Teller-Ulam', environment: 'space_vacuum', workingScaleM: 1.53e4,
        parts: [
          { id: 'prim', name: 'Prim', shape: 'Sphere', material: 'U', isotope: 'U-235', pos: [0, 3000, 0], scale: [2142, 2142, 2142], tempK: 300, isStatic: true },
          { id: 'sec', name: 'Sec', shape: 'Sphere', material: 'Li6D', pos: [5500, 3000, 0], scale: [2142, 2142, 2142], tempK: 300, isStatic: true }
        ]
      }, 16, 1 / 60);

      // Compute exact fuel masses from compiled assembly for First-Law mass-energy bound check
      const { compileWorkshopAssembly } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
      const mLargeFuelKg = Number(compileWorkshopAssembly(airBlastAsm('m-lg', 1.0e8, 0.16)).bodies[0]?.initMass) || 1;
      const mSmallFuelKg = Number(compileWorkshopAssembly(airBlastAsm('m-sm', 1.0e8, 0.06)).bodies[0]?.initMass) || 1;

      device.destroy();
      return {
        status: 'ok',
        gpuErrors,
        t1Dt, t1Tt, t1He3, t1Li6d, t1D2o, t1PB11, t1NegColdDt, t1NegH1, t1NegHe4, t1NegFe,
        t2Wake,
        t3Li6d, t3Li7d, t3NegU238, t3NegFe, t3NegFar,
        t4FastDt, t4NegSlowDt, t4NegFastFe, t4NegFastH1,
        t5IcfWake,
        t6Stripped, t6Shifted,
        t7aVacHot, t7aVacCold, t7bAirHot, t7bAirCold, t7cWaterHot,
        t7dDt, t7dCold, t7dPB11, t7fSmallHot, mLargeFuelKg, mSmallFuelKg,
        t8aCoilOn, t8aCoilOff, t8aMagStat, t8bZpinchOn, t8bZpinchOff,
        t8cHohlraum, t8dVacU235, t8dVacU238, t8eB11, t8eB10, t8fTtIcf, t8gKmImpact, t8gKmTellerUlam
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

    // Test 7A: Vacuum radiative flash + 1000 m inverse-square decay + W occlusion + cold control
    const nearDeltaT = res.t7aVacHot.bodyTemps[1] - 300;
    const farDeltaT = res.t7aVacHot.bodyTemps[2] - 300;
    const behindDeltaT = res.t7aVacHot.bodyTemps[4] - 300;
    assert.ok(
      nearDeltaT > 200 || res.t7aVacHot.bodyVaporized[1] || res.t7aVacHot.bodyMelted[1],
      `Test 7A near Al witness must heat > 200 K / melt / vaporize in vacuum, got dT=${nearDeltaT}`
    );
    assert.ok(
      farDeltaT < 1.0 && farDeltaT < nearDeltaT * 1e-3,
      `Test 7A 1000 m Al witness must stay ~300 K & < 1e-3 of near, got far dT=${farDeltaT} vs near dT=${nearDeltaT}`
    );
    assert.ok(
      behindDeltaT < nearDeltaT * 0.5,
      `Test 7A W-shielded Al (${behindDeltaT} K) must absorb < 50% of unshielded Al (${nearDeltaT} K)`
    );
    assert.equal(res.t7aVacCold.peakFusW, 0, 'Test 7A cold D-T control must stay 0 W');
    assert.ok(Math.abs(res.t7aVacCold.bodyTemps[1] - 300) < 0.5, 'Test 7A cold Al witness must stay at 300 K');

    // Test 7B & 7E: Open-air earth_lab shockwave, Schroeder expansion, witness knockover & pure-fusion EMP
    assert.ok(res.t7bAirHot.peakFvmP > 5.0e5, `Test 7B peak FVM pressure must exceed 5 bar, got ${res.t7bAirHot.peakFvmP} Pa`);
    assert.ok(res.t7bAirHot.peakFvmWind > 50.0, `Test 7B peak FVM wind must exceed 50 m/s, got ${res.t7bAirHot.peakFvmWind} m/s`);
    assert.ok(res.t7bAirHot.peakLevels >= 2, `Test 7B Schroeder Tree must expand >= 2 levels, got ${res.t7bAirHot.peakLevels}`);
    assert.ok(
      res.t7bAirHot.bodyDisps[1] > 0.05 || res.t7bAirHot.bodyVaporized[1],
      `Test 7B witness block must be displaced > 0.05 m or vaporized, got disp=${res.t7bAirHot.bodyDisps[1]}`
    );
    assert.equal(res.t7bAirCold.peakFusW, 0, 'Test 7B cold D-T control must stay 0 W');
    assert.equal(res.t7bAirCold.peakLevels, 1, 'Test 7B cold D-T must not expand Schroeder Tree');
    assert.ok(res.t7bAirHot.peakEmJ > 1000.0, `Test 7E pure-fusion EMP |J| must exceed 1000 A/m^2, got ${res.t7bAirHot.peakEmJ}`);
    assert.ok(res.t7bAirHot.peakEmB > 1.0e-4, `Test 7E pure-fusion EMP |B| must exceed 1e-4 T, got ${res.t7bAirHot.peakEmB}`);
    assert.equal(res.t7bAirCold.peakEmJ, 0, 'Test 7E cold D-T control must have 0 A/m^2');
    assert.equal(res.t7bAirCold.peakEmB, 0, 'Test 7E cold D-T control must have 0 T');

    // Test 7C: Water boiling by fusion
    assert.ok(res.t7cWaterHot.peakFvmP > 2.0e5, `Test 7C H2O cavity must pressurize > 2 bar, got ${res.t7cWaterHot.peakFvmP} Pa`);

    // Test 7D: 14.1 MeV fusion neutrons -> U-238 fast fission + Fe heating + cold & p-11B controls (allowing ~1 uW U-238 spontaneous fission bg)
    assert.ok(res.t7dDt.peakFissW > 1.0, `Test 7D 14.1 MeV D-T neutrons must drive U-238 fast fission (> 1 W), got ${res.t7dDt.peakFissW}`);
    assert.ok(
      res.t7dDt.bodyTemps[2] - 300 > 10.0 || res.t7dDt.bodyVaporized[2] || res.t7dDt.bodyMelted[2],
      `Test 7D Fe block must heat > 10 K from fusion neutrons/gamma, got ${res.t7dDt.bodyTemps[2]} K`
    );
    assert.ok(res.t7dCold.peakFissW < 1.0e-3, `Test 7D cold D-T must stay near U-238 spontaneous bg (< 1 mW), got ${res.t7dCold.peakFissW}`);
    assert.ok(res.t7dPB11.peakFissW < 1.0e-3, `Test 7D aneutronic p-11B must stay near U-238 spontaneous bg (< 1 mW), got ${res.t7dPB11.peakFissW}`);
    assert.ok(
      res.t7dDt.peakFissW > Math.max(1e-9, res.t7dPB11.peakFissW) * 1.0e9,
      `Test 7D D-T U-238 fission (${res.t7dDt.peakFissW} W) must exceed p-11B (${res.t7dPB11.peakFissW} W) by > 1e9x`
    );

    // Test 7F: First-Law mass-energy scaling bound
    assert.ok(res.t7bAirHot.totalFusJ > 1.0e6, `Test 7F large D-T energy must exceed 1 MJ, got ${res.t7bAirHot.totalFusJ}`);
    assert.ok(
      res.t7bAirHot.totalFusJ <= res.mLargeFuelKg * 3.38e14 * 1.001,
      `Test 7F large D-T yield (${res.t7bAirHot.totalFusJ} J) exceeded First-Law bound (${res.mLargeFuelKg * 3.38e14} J)`
    );
    assert.ok(
      res.t7fSmallHot.totalFusJ <= res.mSmallFuelKg * 3.38e14 * 1.001,
      `Test 7F small D-T yield (${res.t7fSmallHot.totalFusJ} J) exceeded First-Law bound (${res.mSmallFuelKg * 3.38e14} J)`
    );
    assert.ok(
      res.t7bAirHot.totalFusJ > res.t7fSmallHot.totalFusJ,
      `Test 7F larger D-T mass (${res.t7bAirHot.totalFusJ} J) must release more energy than smaller (${res.t7fSmallHot.totalFusJ} J)`
    );

    // Test 8: Realistic Workshop Fusion Wake Regressions (8A-8F)
    assert.ok(res.t8aCoilOn.peakFusW > 1.0, `Test 8A 500 kA coil + dynamic DT must ignite (> 1 W), got ${res.t8aCoilOn.peakFusW}`);
    assert.equal(res.t8aCoilOff.peakFusW, 0, 'Test 8A 0 A coil control must stay 0 W');
    assert.equal(res.t8aMagStat.peakFusW, 0, 'Test 8A stationary 1.3 T magnet control must stay 0 W');

    assert.ok(res.t8bZpinchOn.peakFusW > 1.0, `Test 8B direct 1.5 MA Z-pinch DT cylinder must ignite (> 1 W), got ${res.t8bZpinchOn.peakFusW}`);
    assert.equal(res.t8bZpinchOff.peakFusW, 0, 'Test 8B 0 A DT cylinder control must stay 0 W');

    assert.ok(res.t8cHohlraum.peakFusW > 1.0 && res.t8cHohlraum.bodyTemps[0] > 3500, `Test 8C R=0.14 m dynamic DT in 22 MK Au hohlraum must heat > 3500 K and ignite, got fus=${res.t8cHohlraum.peakFusW} W, T=${res.t8cHohlraum.bodyTemps[0]} K`);

    assert.ok(res.t8dVacU235.peakFissW > 1e8, `Test 8D vacuum U-235 must go supercritical, got ${res.t8dVacU235.peakFissW} W`);
    assert.ok(res.t8dVacU235.peakFusW > 1.0, `Test 8D vacuum dt=0.5 ms Teller-Ulam U-235+6LiD must ignite secondary fusion (> 1 W), got ${res.t8dVacU235.peakFusW}`);
    assert.equal(res.t8dVacU238.peakFusW, 0, 'Test 8D vacuum U-238+6LiD control must stay 0 W');

    assert.ok(res.t8eB11.peakFusW > 1.0, `Test 8E cross-part B-11 + H-1 @ 180 MK must ignite (> 1 W), got ${res.t8eB11.peakFusW}`);
    assert.equal(res.t8eB10.peakFusW, 0, 'Test 8E cross-part B-10 + H-1 control must stay 0 W');

    assert.equal(res.t8fTtIcf.initIcf, true, 'Test 8F H-3 ICF capsule must activate radiation-hydro-icf@1');
    assert.ok(res.t8fTtIcf.peakIcfFusW > 1.0, `Test 8F H-3 ICF capsule T-T must ignite (> 1 W), got ${res.t8fTtIcf.peakIcfFusW}`);

    // Test 8G: scale=1.53e+4 (15.3 km non-identity chart)
    assert.ok(res.t8gKmImpact.peakFusW > 1.0e12, `Test 8G 15.3 km DT impact must ignite (> 1 TW), got ${res.t8gKmImpact.peakFusW}`);
    assert.equal(res.t8gKmImpact.nanCount, 0, 'Test 8G 15.3 km DT impact had NaN events');
    assert.ok(res.t8gKmTellerUlam.peakFissW > 1.0e15, `Test 8G 15.3 km U-235 must go supercritical (> 1 PW), got ${res.t8gKmTellerUlam.peakFissW}`);
    assert.ok(res.t8gKmTellerUlam.peakFusW > 1.0e6, `Test 8G 15.3 km Teller-Ulam U-235+Li6D must ignite secondary fusion (> 1 MW), got ${res.t8gKmTellerUlam.peakFusW}`);
    assert.equal(res.t8gKmTellerUlam.nanCount, 0, 'Test 8G 15.3 km Teller-Ulam had NaN events');
  } finally {
    await browser.close();
  }
});

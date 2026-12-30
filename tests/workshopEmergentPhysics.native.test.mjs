import { chooseWorkshopOption, showWorkshopTask } from './workshopUiHelpers.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG 3D Emergent Material Workshop
// (`tests/workshopEmergentPhysics.native.test.mjs`):
//   1. Emergent Cylinder-in-Tube bearing + tooth-flank Gear counter-rotation + tight translation invariance (+8, 0, -6 m).
//   2. Electric Motor Cart (Li|LiF|CoO2 -> touching Cu -> Faraday rotor in Nd2Fe14B magnet):
//        - Positive 3D |J|, |B|, Lorentz torque, rear-wheel spin & cart displacement
//        - Strip-All-Labels bit-exact GPU invariance
//        - Physical Circuit-Break A/B proof (removing Cu bus bar collapses |J| & rotor torque!)
//   3. Boiling-Water Fission Reactor + Actual-Size B4C Control-Rod SCRAM proof (no scale inflation!).
//   4. Magnetic Fusion Tokamak (Nb3Sn coils -> live 3D B -> Eshkol Bosch-Hale D-T fusion) + Quench A/B proof (B & fusionPowerW).
//   5. Reciprocating Steam (hot vs cold A/B), 2-Stroke, 4-Stroke & Diesel (cool 390 K compression auto-ignition vs static A/B).
//   6. Live Eshkol Tier-1 Component Closure Distillation on Vulkan (honest held-out residual + fail-closed domain & fingerprint).
//   7. Unconditional `workshop.html` real DOM UI clicks, Space hotkey, Paper Light + ExoWebTUI postMessage sync & Simulate-mode mobile 390x844!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'http://127.0.0.1:5179/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_WORKSHOP_SHOT_DIR || '';

test('ULG Emergent Material Workshop native Vulkan proof: all 8 emergent machines, causality A/B, Eshkol distillation & live workshop.html', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan emergent workshop proof',
  timeout: 480_000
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
    page.on('pageerror', (e) => {
      const s = String(e).slice(0, 400);
      pageErrors.push(s);
      console.error('[workshop-pageerror]', s);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') {
        const s = m.text().slice(0, 400);
        consoleErrors.push(s);
        console.error('[workshop-console-error]', s);
      }
    });
    await page.route(`${BASE_URL}__gpu_blank__.html`, (route) => route.fulfill({
      status: 200,
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html><html><head><meta charset="utf-8"><title>GPU Probe</title></head><body></body></html>'
    }));
    await page.goto(`${BASE_URL}__gpu_blank__.html`, { waitUntil: 'load', timeout: 60_000 });

    const gpuProof = await page.evaluate(async () => {
      const gpuErrors = [];
      async function acquireDevice() {
        let adapter = null;
        for (let i = 0; i < 8 && !adapter; i += 1) {
          adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
          if (!adapter) await new Promise((r) => setTimeout(r, 200));
        }
        if (!adapter) return null;
        const dev = await adapter.requestDevice();
        dev.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));
        return dev;
      }
      let device = await acquireDevice();
      if (!device) return { status: 'unsupported' };

      const {
        buildWorkshopPresets,
        normalizeWorkshopAssembly,
        stripAllCosmeticLabels
      } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
      const {
        createWorkshopMultiphysicsSessionWebGpu
      } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');
      const {
        distillWorkshopAssemblyClosureWebGpu,
        evaluateDistilledWorkshopClosure
      } = await import('/src/runtime/unified/workshopEshkolDistiller.js');

      const presets = buildWorkshopPresets();
      const byId = Object.fromEntries(presets.map((p) => [p.id, p]));

      async function runSteps(asm, nSteps = 24, { trackPeak = false, trackRevs = false, sampleEvery = 4, substepsPerFrame = 4, ppfIterations = 16, gridDims = [24, 18, 24] } = {}) {
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm, {
          gridDims,
          substepsPerFrame,
          ppfIterations
        });
        let tel = null;
        let tel0 = null;
        let peakCombustionPowerW = 0;
        let peakFissionPowerW = 0;
        let peakTempK = 0;
        let peakPressurePa = 0;
        let peakContactCount = 0;
        let peakEmJ = 0;
        const revsX = sess.compiled.bodies.map(() => 0);
        const revsZ = sess.compiled.bodies.map(() => 0);
        try {
          for (let i = 0; i < nSteps; i += 1) {
            const doRead = (i === 0 && trackRevs)
              || (i === nSteps - 1)
              || (trackPeak && (!trackRevs || ((i + 1) % sampleEvery === 0) || i < 24))
              || (trackRevs && ((i + 1) % sampleEvery === 0));
            tel = await sess.step(1 / 60, { readTelemetry: doRead });
            if (i === 0 && doRead) tel0 = tel;
            if (doRead && tel) {
              peakCombustionPowerW = Math.max(peakCombustionPowerW, tel.fvmCombustionPowerW || 0);
              peakFissionPowerW = Math.max(peakFissionPowerW, tel.nucFissionPowerW || 0);
              peakTempK = Math.max(peakTempK, tel.fvmPeakTempK || 0);
              peakPressurePa = Math.max(peakPressurePa, tel.fvmPeakPressurePa || 0);
              peakContactCount = Math.max(peakContactCount, tel.contactCount || 0);
              peakEmJ = Math.max(peakEmJ, tel.emPeakJ || 0);
              if (trackRevs) {
                const dtStep = (i === 0 || (trackPeak && i < 24)) ? (1 / 60) : (sampleEvery / 60);
                for (let bi = 0; bi < tel.bodies.length; bi += 1) {
                  revsX[bi] += ((tel.bodies[bi]?.omega?.[0] || 0) * dtStep) / (2 * Math.PI);
                  revsZ[bi] += ((tel.bodies[bi]?.omega?.[2] || 0) * dtStep) / (2 * Math.PI);
                }
              }
            }
          }
        } finally {
          sess.dispose();
        }
        if (!trackPeak && !trackRevs) return tel;
        const dxM = tel0 ? tel.bodies.map((b, bi) => (b.pos[0] - (tel0.bodies[bi]?.pos?.[0] ?? 0))) : [];
        return { ...tel, peakCombustionPowerW, peakFissionPowerW, peakTempK, peakPressurePa, peakContactCount, peakEmJ, revsX, revsZ, dxM };
      }

      // 1. Gear & Bearing Bench + Tight Translation Invariance (+8, 0, -6 m) + Multi-Rev Proof
      const gearBase = await runSteps(byId['gear-bearing-bench'], 22);
      const gearShiftedAsm = normalizeWorkshopAssembly({
        ...byId['gear-bearing-bench'],
        parts: byId['gear-bearing-bench'].parts.map((p) => ({
          ...p,
          pos: [p.pos[0] + 8.0, p.pos[1], p.pos[2] - 6.0]
        }))
      });
      const gearShifted = await runSteps(gearShiftedAsm, 22);
      const gearLongTel = await runSteps(byId['gear-bearing-bench'], 160, { trackRevs: true });

      // 2. Electric Motor Cart + Strip-All-Labels + Circuit-Break A/B + Forward Rolling (Both Axles + No-Front!)
      const cartStep2Tel = await runSteps(byId['electric-motor-cart'], 2);
      const cartStep2StrippedTel = await runSteps(stripAllCosmeticLabels(byId['electric-motor-cart']), 2);
      const cartTel = await runSteps(byId['electric-motor-cart'], 24);
      const cartStrippedTel = await runSteps(stripAllCosmeticLabels(byId['electric-motor-cart']), 24);
      const cartBrokenAsm = normalizeWorkshopAssembly({
        ...byId['electric-motor-cart'],
        parts: byId['electric-motor-cart'].parts.filter((p) => p.id !== 'bus-neg' && p.id !== 'brush-rim')
      });
      const cartBrokenTel = await runSteps(cartBrokenAsm, 24);
      const cartRollTel = await runSteps(byId['electric-motor-cart'], 180, { trackRevs: true });
      const cartNoFrontAsm = normalizeWorkshopAssembly({
        ...byId['electric-motor-cart'],
        parts: byId['electric-motor-cart'].parts.filter((p) => p.weldGroupId !== 'front-wheels')
      });
      const cartNoFrontTel = await runSteps(cartNoFrontAsm, 180, { trackRevs: true });

      // 3. Fission Reactor + Actual-Size B4C Control-Rod Insertion SCRAM A/B + Turbine Rotation Proof
      const rxWithdrawnTel = await runSteps(byId['fission-reactor-turbine'], 18);
      const rxLongTel = await runSteps(byId['fission-reactor-turbine'], 180, { trackRevs: true });
      const rxScramAsm = normalizeWorkshopAssembly({
        ...byId['fission-reactor-turbine'],
        parts: byId['fission-reactor-turbine'].parts.map((p) => (
          p.id === 'b4c-rod' ? { ...p, pos: [p.pos[0], 0.56, p.pos[2]] } : p
        ))
      });
      const rxScramTel = await runSteps(rxScramAsm, 18);
      const rxScramLongTel = await runSteps(rxScramAsm, 180, { trackRevs: true });
      const rxNoCasingAsm = normalizeWorkshopAssembly({
        ...byId['fission-reactor-turbine'],
        parts: byId['fission-reactor-turbine'].parts.filter((p) => p.id !== 'rx-wall')
      });
      const rxNoCasingTel = await runSteps(rxNoCasingAsm, 180, { trackRevs: true });
      const rxNoLidAsm = normalizeWorkshopAssembly({
        ...byId['fission-reactor-turbine'],
        parts: byId['fission-reactor-turbine'].parts.filter((p) => p.id !== 'rx-lid')
      });
      const rxNoLidTel = await runSteps(rxNoLidAsm, 180, { trackRevs: true });
      // Isotope-specific live GPU neutronics A/B: UO2@U-235 vs UO2@U-238, and B4C@B-10 vs B4C@B-11!
      const rxU235Tel = await runSteps(normalizeWorkshopAssembly({
        ...byId['fission-reactor-turbine'],
        parts: byId['fission-reactor-turbine'].parts.map((p) => (
          p.material === 'UO2' ? { ...p, isotope: 'U-235' } : p
        ))
      }), 18, { trackPeak: true });
      const rxU238Tel = await runSteps(normalizeWorkshopAssembly({
        ...byId['fission-reactor-turbine'],
        parts: byId['fission-reactor-turbine'].parts.map((p) => (
          p.material === 'UO2' ? { ...p, isotope: 'U-238' } : p
        ))
      }), 18, { trackPeak: true });
      const rxB10Tel = await runSteps(normalizeWorkshopAssembly({
        ...rxScramAsm,
        parts: rxScramAsm.parts.map((p) => (
          p.id === 'b4c-rod' ? { ...p, isotope: 'B-10' } : p
        ))
      }), 18);
      const rxB11Tel = await runSteps(normalizeWorkshopAssembly({
        ...rxScramAsm,
        parts: rxScramAsm.parts.map((p) => (
          p.id === 'b4c-rod' ? { ...p, isotope: 'B-11' } : p
        ))
      }), 18);

      // Rotate GPUDevice between heavy session groups to avoid cumulative Dawn Vulkan command-recording slowdown
      device.destroy();
      device = await acquireDevice();
      if (!device) throw new Error('WebGPU device rotation failed before Section 4');

      // 4. Fusion Tokamak (Cryo Nb3Sn 4.2 K) + Coil Thermal Quench (45 K > Tc) A/B Proof
      const tokColdTel = await runSteps(byId['fusion-tokamak'], 16);
      const tokQuenchAsm = normalizeWorkshopAssembly({
        ...byId['fusion-tokamak'],
        parts: byId['fusion-tokamak'].parts.map((p) => (
          p.material === 'Nb3Sn' ? { ...p, tempK: 45.0 } : p
        ))
      });
      const tokQuenchTel = await runSteps(tokQuenchAsm, 16);

      // 5. Steam Engine (hot vs cold A/B), 2-Stroke, 4-Stroke (2:1 timing cam) & Diesel (compression auto-ignition vs static A/B!)
      const steamTel = await runSteps(byId['steam-piston-engine'], 160, { trackPeak: true, trackRevs: true });
      const steamColdAsm = normalizeWorkshopAssembly({
        ...byId['steam-piston-engine'],
        parts: byId['steam-piston-engine'].parts.map((p) => ({ ...p, tempK: 300 }))
      });
      const steamColdTel = await runSteps(steamColdAsm, 18);

      const ic2Tel = await runSteps(byId['two-stroke-engine'], 160, { trackPeak: true, trackRevs: true });
      const ic2NoPlugAsm = normalizeWorkshopAssembly({
        ...byId['two-stroke-engine'],
        parts: byId['two-stroke-engine'].parts.filter((p) => p.id !== 'ic2-plug-tip')
      });
      const ic2NoPlugTel = await runSteps(ic2NoPlugAsm, 18);
      const ic4Tel = await runSteps(byId['four-stroke-engine'], 160, { trackPeak: true, trackRevs: true });
      const dieselTel = await runSteps(byId['diesel-engine'], 160, { trackPeak: true, trackRevs: true });
      const dieselStaticAsm = normalizeWorkshopAssembly({
        ...byId['diesel-engine'],
        parts: byId['diesel-engine'].parts.map((p) => ({ ...p, initVel: [0, 0, 0], initAngVel: [0, 0, 0] }))
      });
      const dieselStaticTel = await runSteps(dieselStaticAsm, 24, { trackPeak: true });

      // 6. Live Eshkol Tier-1 Component Closure Distillation on Vulkan (includes independent held-out GPU probes!)
      const distilled = await distillWorkshopAssemblyClosureWebGpu(device, byId['fission-reactor-turbine'], {
        axisName: 'temperatureK',
        axisUnit: 'K',
        range: [350, 1200],
        sampleCount: 4,
        stepsPerSample: 6,
        degree: 3
      });
      const evalIn = evaluateDistilledWorkshopClosure(distilled, 700, {
        expectedGeometryFingerprint: distilled.geometryFingerprint
      });
      const evalOut = evaluateDistilledWorkshopClosure(distilled, 2000);
      const evalBadFp = evaluateDistilledWorkshopClosure(distilled, 700, {
        expectedGeometryFingerprint: 'wrong-machine-fp'
      });

      // Rotate GPUDevice before running all 68 narrowphase invariance checks
      device.destroy();
      device = await acquireDevice();
      if (!device) throw new Error('WebGPU device rotation failed before Section 7');

      // 7. Narrowphase geometric invariance proofs (crossed 3D Box beams, off-center horiz Cylinder-on-Box, off-center small-on-large Cyl, & off-center Cyl-on-Tube rim!)
      const crossBoxTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-cross-box',
        environment: 'earth_lab',
        parts: [
          { id: 'beam-a', shape: 'Box', material: 'Fe', pos: [0, 0.20, 0], scale: [0.80, 0.05, 0.05], isStatic: true },
          { id: 'beam-b', shape: 'Box', material: 'Fe', pos: [0, 0.305, 0], scale: [0.05, 0.05, 0.80], isStatic: false }
        ]
      }), 24);
      const offCylBoxTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-off-cyl-box',
        environment: 'earth_lab',
        parts: [
          { id: 'slab', shape: 'Box', material: 'Fe', pos: [0, 0.05, 0], scale: [1.20, 0.05, 0.60], isStatic: true },
          { id: 'roller', shape: 'Cylinder', material: 'Cu', pos: [0.75, 0.182, 0], rotDeg: [0, 0, 90], scale: [0.08, 0.22, 0.08], isStatic: false }
        ]
      }), 24);
      const offCylCylTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-off-cyl-cyl',
        environment: 'earth_lab',
        parts: [
          { id: 'pedestal', shape: 'Cylinder', material: 'Fe', pos: [0, 0.10, 0], scale: [0.45, 0.10, 0.45], isStatic: true },
          { id: 'puck', shape: 'Cylinder', material: 'Cu', pos: [0.22, 0.252, 0], scale: [0.09, 0.05, 0.09], isStatic: false }
        ]
      }), 24);
      const offCylTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-off-cyl-tube',
        environment: 'earth_lab',
        parts: [
          { id: 'pipe', shape: 'Tube', material: 'Fe', pos: [0, 0.20, 0], scale: [0.16, 0.20, 0.16], innerRadiusRatio: 0.625, isStatic: true },
          { id: 'cap-pin', shape: 'Cylinder', material: 'Cu', pos: [0.125, 0.490, 0], scale: [0.06, 0.08, 0.06], isStatic: false }
        ]
      }), 24);
      const thinPinBoreTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-thin-pin-bore',
        environment: 'earth_lab',
        parts: [
          { id: 'horiz-tube', shape: 'Tube', material: 'Fe', pos: [0, 0.35, 0], rotDeg: [90, 0, 0], scale: [0.25, 0.20, 0.25], innerRadiusRatio: 0.80, isStatic: true },
          { id: 'thin-pin', shape: 'Cylinder', material: 'Cu', pos: [0, 0.35, 0], rotDeg: [90, 0, 0], scale: [0.02, 0.18, 0.02], isStatic: false }
        ]
      }), 36);
      const perpCylTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-perp-cyl-tube',
        environment: 'zero_g',
        parts: [
          { id: 'vert-tube', shape: 'Tube', material: 'Fe', pos: [0, 1.25, 0], scale: [0.30, 0.25, 0.30], innerRadiusRatio: 0.80, isStatic: true },
          { id: 'horiz-bar', shape: 'Cylinder', material: 'Cu', pos: [0, 1.25, 0.15], rotDeg: [0, 0, 90], scale: [0.03, 0.60, 0.03], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const oneSideCylTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-oneside-cyl-tube',
        environment: 'zero_g',
        parts: [
          { id: 'vert-tube', shape: 'Tube', material: 'Fe', pos: [0, 1.25, 0], scale: [0.30, 0.25, 0.30], innerRadiusRatio: 0.80, isStatic: true },
          { id: 'side-bar', shape: 'Cylinder', material: 'Cu', pos: [0.45, 1.25, 0.15], rotDeg: [0, 0, 90], scale: [0.05, 0.35, 0.05], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const tiltCylTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-tilt-cyl-tube',
        environment: 'zero_g',
        parts: [
          { id: 'tall-tube', shape: 'Tube', material: 'Fe', pos: [0, 1.25, 0], scale: [0.30, 0.40, 0.30], innerRadiusRatio: 0.80, isStatic: true },
          { id: 'tilt-bar', shape: 'Cylinder', material: 'Cu', pos: [0, 1.25, 0.15], rotDeg: [0, 0, 70], scale: [0.03, 0.60, 0.03], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const equalOffsetCylTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-equal-offset-cyl',
        environment: 'earth_lab',
        parts: [
          { id: 'base-cyl', shape: 'Cylinder', material: 'Fe', pos: [0, 0.10, 0], scale: [0.20, 0.10, 0.20], isStatic: true },
          { id: 'top-cyl', shape: 'Cylinder', material: 'Cu', pos: [0.09, 0.310, 0], scale: [0.20, 0.10, 0.20], isStatic: false }
        ]
      }), 24);
      const rotBoxTorusTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-rot-box-torus',
        environment: 'earth_lab',
        parts: [
          { id: 'ring', shape: 'Torus', material: 'Fe', pos: [0, 0.15, 0], scale: [0.35, 0.05, 0.35], isStatic: true },
          { id: 'beam-45', shape: 'Box', material: 'Cu', pos: [0, 0.260, 0], rotDeg: [0, 45, 0], scale: [0.50, 0.05, 0.06], isStatic: false }
        ]
      }), 24);
      const offBoxCylTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-off-box-cyl',
        environment: 'earth_lab',
        parts: [
          { id: 'ped-cyl', shape: 'Cylinder', material: 'Fe', pos: [0, 0.10, 0], scale: [0.35, 0.10, 0.35], isStatic: true },
          { id: 'beam-off', shape: 'Box', material: 'Cu', pos: [0, 0.260, 0.15], scale: [0.50, 0.05, 0.06], isStatic: false }
        ]
      }), 24);
      const rotBoxTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-rot-box-tube',
        environment: 'earth_lab',
        parts: [
          { id: 'stand-tube', shape: 'Tube', material: 'Fe', pos: [0, 0.20, 0], scale: [0.35, 0.20, 0.35], innerRadiusRatio: 0.70, isStatic: true },
          { id: 'beam-22', shape: 'Box', material: 'Cu', pos: [0, 0.460, 0], rotDeg: [0, 22.5, 0], scale: [0.50, 0.05, 0.06], isStatic: false }
        ]
      }), 24);
      const thickTiltCylTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-thick-tilt-cyl-tube',
        environment: 'zero_g',
        parts: [
          { id: 'tall-tube', shape: 'Tube', material: 'Fe', pos: [0, 1.25, 0], scale: [0.30, 0.40, 0.30], innerRadiusRatio: 0.80, isStatic: true },
          { id: 'thick-shaft', shape: 'Cylinder', material: 'Cu', pos: [0, 1.25, 0], rotDeg: [0, 0, 45], scale: [0.16, 0.70, 0.16], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const tiltBoxTorusTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-tilt-box-torus',
        environment: 'zero_g',
        parts: [
          { id: 'torus-ring', shape: 'Torus', material: 'Fe', pos: [0, 1.25, 0], scale: [0.35, 0.10, 0.35], isStatic: true },
          { id: 'tilt-bar-tor', shape: 'Box', material: 'Cu', pos: [0.31, 1.25, 0], rotDeg: [0, 0, 12], scale: [0.02, 0.45, 0.02], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const tiltBoxTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-tilt-box-tube',
        environment: 'zero_g',
        parts: [
          { id: 'wall-tube', shape: 'Tube', material: 'Fe', pos: [0, 1.25, 0], scale: [0.36, 0.15, 0.36], innerRadiusRatio: 0.50, isStatic: true },
          { id: 'tilt-bar-tub', shape: 'Box', material: 'Cu', pos: [0.315, 1.25, 0], rotDeg: [0, 0, 5], scale: [0.015, 0.45, 0.015], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const boxConePierceTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-box-cone-pierce',
        environment: 'zero_g',
        parts: [
          { id: 'cone-body', shape: 'Cone', material: 'Fe', pos: [0, 1.25, 0], scale: [0.368, 0.324, 0.368], isStatic: true },
          { id: 'cone-bar', shape: 'Box', material: 'Cu', pos: [-0.247, 1.231, 0.024], rotDeg: [10, 0, -160], scale: [0.018, 0.487, 0.018], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const nearCoaxThickPinTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-near-coax-thick-pin',
        environment: 'zero_g',
        parts: [
          { id: 'coax-tube', shape: 'Tube', material: 'Fe', pos: [0, 1.25, 0], scale: [0.30, 0.40, 0.30], innerRadiusRatio: 0.80, isStatic: true },
          { id: 'coax-thick', shape: 'Cylinder', material: 'Cu', pos: [0.23, 1.25, 0], scale: [0.22, 0.70, 0.22], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const extThickCylTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-ext-thick-cyl-tube',
        environment: 'zero_g',
        parts: [
          { id: 'thin-tube', shape: 'Tube', material: 'Fe', pos: [0, 1.25, 0], scale: [0.108, 0.403, 0.108], innerRadiusRatio: 0.722, isStatic: true },
          { id: 'ext-thick-cyl', shape: 'Cylinder', material: 'Cu', pos: [-0.334, 1.425, 0.048], rotDeg: [0, 0, 13.6], scale: [0.262, 0.200, 0.262], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const cylThroughDeckTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-cyl-through-deck',
        environment: 'zero_g',
        parts: [
          { id: 'deck', shape: 'Box', material: 'Fe', pos: [0, 1.25, 0], scale: [0.60, 0.03, 0.60], isStatic: true },
          { id: 'post', shape: 'Cylinder', material: 'Cu', pos: [0, 1.26, 0], scale: [0.15, 0.50, 0.15], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const coneThroughDeckTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-cone-through-deck',
        environment: 'zero_g',
        parts: [
          { id: 'plate', shape: 'Box', material: 'Fe', pos: [0, 1.25, 0], scale: [0.80, 0.04, 0.80], isStatic: true },
          { id: 'cone', shape: 'Cone', material: 'Cu', pos: [0, 1.26, 0], scale: [0.25, 0.30, 0.25], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const torusThroughCubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-torus-through-cube',
        environment: 'zero_g',
        parts: [
          { id: 'torus', shape: 'Torus', material: 'Fe', pos: [0, 1.25, 0], scale: [0.385, 0.090, 0.385], isStatic: true },
          { id: 'cube', shape: 'Box', material: 'Cu', pos: [0.119, 1.358, -0.364], rotDeg: [28, 72, -108], scale: [0.186, 0.261, 0.185], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const tubeTubeInterlockTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-tube-tube-interlock',
        environment: 'zero_g',
        parts: [
          { id: 'tube-a', shape: 'Tube', material: 'Fe', pos: [0, 1.25, 0], scale: [0.410, 0.142, 0.410], innerRadiusRatio: 0.776, isStatic: true },
          { id: 'tube-b', shape: 'Tube', material: 'Cu', pos: [0.278, 0.873, 0.300], rotDeg: [15, -35, 138], scale: [0.402, 0.305, 0.402], innerRadiusRatio: 0.751, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const coneConePierceTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-cone-cone-pierce',
        environment: 'zero_g',
        parts: [
          { id: 'cone-a', shape: 'Cone', material: 'Fe', pos: [0, 1.50, 0], scale: [0.30, 0.35, 0.30], isStatic: true },
          { id: 'cone-b', shape: 'Cone', material: 'Cu', pos: [0.18, 1.50, 0], rotDeg: [0, 0, 90], scale: [0.30, 0.35, 0.30], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const cylConePierceTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-cyl-cone-pierce',
        environment: 'zero_g',
        parts: [
          { id: 'cyl-a', shape: 'Cylinder', material: 'Fe', pos: [0, 1.50, 0], scale: [0.30, 0.35, 0.30], isStatic: true },
          { id: 'cone-b', shape: 'Cone', material: 'Cu', pos: [0.05, 1.50, 0], rotDeg: [0, 0, 70], scale: [0.32, 0.40, 0.32], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const cylCylObliqueTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-cyl-cyl-oblique',
        environment: 'zero_g',
        parts: [
          { id: 'cyl-a', shape: 'Cylinder', material: 'Fe', pos: [0, 1.50, 0], scale: [0.35, 0.35, 0.35], isStatic: true },
          { id: 'cyl-b', shape: 'Cylinder', material: 'Cu', pos: [0.30, 2.00, 0], rotDeg: [0, 0, 35], scale: [0.25, 0.12, 0.25], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const horizCylSlabTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-horiz-cyl-slab',
        environment: 'zero_g',
        parts: [
          { id: 'slab', shape: 'Box', material: 'Fe', pos: [0, 1.50, 0], scale: [0.80, 0.03, 0.80], isStatic: true },
          { id: 'hcyl', shape: 'Cylinder', material: 'Cu', pos: [0, 1.55, 0], rotDeg: [0, 0, 90], scale: [0.15, 0.50, 0.15], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const thinTorusSlabTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-thin-torus-slab',
        environment: 'zero_g',
        parts: [
          { id: 'slab', shape: 'Box', material: 'Fe', pos: [0, 1.50, 0], scale: [0.80, 0.02, 0.80], isStatic: true },
          { id: 'torus', shape: 'Torus', material: 'Cu', pos: [0, 1.50, 0], rotDeg: [90, 0, 11.25], scale: [0.50, 0.02, 0.50], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const wideTubeSlabTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-wide-tube-slab',
        environment: 'zero_g',
        parts: [
          { id: 'slab', shape: 'Box', material: 'Fe', pos: [0, 1.50, 0], scale: [0.90, 0.03, 0.90], isStatic: true },
          { id: 'wtube', shape: 'Tube', material: 'Cu', pos: [0, 1.58, 0], rotDeg: [0, 0, 90], scale: [0.45, 0.40, 0.45], innerRadiusRatio: 0.80, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const discRodCylCylTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-disc-rod-cyl-cyl',
        environment: 'zero_g',
        parts: [
          { id: 'disc', shape: 'Cylinder', material: 'Fe', pos: [0, 1.50, 0], rotDeg: [0, 0, 90], scale: [0.40, 0.04, 0.40], isStatic: true },
          { id: 'rod', shape: 'Cylinder', material: 'Cu', pos: [0.30, 1.50, 0.25], rotDeg: [0, 0, -70], scale: [0.04, 0.50, 0.04], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const tubeConeUpperPierceTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-tube-cone-upper-pierce',
        environment: 'zero_g',
        parts: [
          { id: 'tub', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], rotDeg: [72, 20, -45], scale: [0.17, 0.40, 0.17], innerRadiusRatio: 0.64, isStatic: true },
          { id: 'con', shape: 'Cone', material: 'Cu', pos: [0.15, 1.82, 0.04], rotDeg: [-95, 18, -75], scale: [0.19, 0.44, 0.19], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const torusTorusThinTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-torus-torus-thin',
        environment: 'zero_g',
        parts: [
          { id: 'tor-a', shape: 'Torus', material: 'Fe', pos: [0, 1.50, 0], scale: [0.50, 0.015, 0.50], isStatic: true },
          { id: 'tor-b', shape: 'Torus', material: 'Cu', pos: [0.01, 1.505, 0], rotDeg: [90, 11.25, 11.25], scale: [0.50, 0.015, 0.50], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const discTubePierceTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-disc-tube-pierce',
        environment: 'zero_g',
        parts: [
          { id: 'disc', shape: 'Cylinder', material: 'Fe', pos: [0, 1.50, 0], rotDeg: [0, 0, 72], scale: [0.51, 0.028, 0.51], isStatic: true },
          { id: 'tub', shape: 'Tube', material: 'Cu', pos: [0.35, 1.38, 0.10], rotDeg: [35, -20, 45], scale: [0.49, 0.36, 0.49], innerRadiusRatio: 0.80, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const perpCylTubeShiftTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-perp-cyl-tube-shift',
        environment: 'zero_g',
        parts: [
          { id: 'tall-tube', shape: 'Tube', material: 'Fe', pos: [8, 1.25, -6], scale: [0.30, 0.25, 0.30], innerRadiusRatio: 0.80, isStatic: true },
          { id: 'long-bar', shape: 'Cylinder', material: 'Cu', pos: [8, 1.25, -5.85], rotDeg: [0, 0, 90], scale: [0.03, 0.60, 0.03], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const tiltedGearGearTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-tilted-gear-gear',
        environment: 'zero_g',
        parts: [
          { id: 'g-a', shape: 'Gear', material: 'Fe', pos: [0, 1.50, 0], scale: [0.15, 0.40, 0.15], teeth: 14, isStatic: true },
          { id: 'g-b', shape: 'Gear', material: 'Cu', pos: [0.38, 1.50, 0], rotDeg: [0, 0, 25], scale: [0.15, 0.40, 0.15], teeth: 14, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const concTiltedCylCylTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-conc-tilted-cyl-cyl',
        environment: 'zero_g',
        parts: [
          { id: 'c-a', shape: 'Cylinder', material: 'Fe', pos: [0, 1.50, 0], scale: [0.45, 0.10, 0.45], isStatic: true },
          { id: 'c-b', shape: 'Cylinder', material: 'Cu', pos: [0, 1.77, 0], rotDeg: [-20, 0, 20], scale: [0.35, 0.04, 0.35], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const axialSphereTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-axial-sphere-tube',
        environment: 'zero_g',
        parts: [
          { id: 'tub', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.30, 0.25, 0.30], innerRadiusRatio: 0.67, isStatic: true },
          { id: 'sph', shape: 'Sphere', material: 'Cu', pos: [0, 1.50, 0], scale: [0.25, 0.25, 0.25], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const boxPostSlabTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-box-post-slab',
        environment: 'zero_g',
        parts: [
          { id: 'slab', shape: 'Box', material: 'Fe', pos: [0, 1.50, 0], scale: [0.90, 0.03, 0.90], isStatic: true },
          { id: 'post', shape: 'Box', material: 'Cu', pos: [0.40, 1.58, 0], scale: [0.10, 0.40, 0.10], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const tubeDiscSlabTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-tube-disc-slab',
        environment: 'zero_g',
        parts: [
          { id: 'disc', shape: 'Cylinder', material: 'Fe', pos: [0, 1.50, 0], scale: [0.50, 0.025, 0.50], isStatic: true },
          { id: 'tub', shape: 'Tube', material: 'Cu', pos: [0.20, 1.58, 0], rotDeg: [0, 0, 90], scale: [0.35, 0.30, 0.35], innerRadiusRatio: 0.80, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const axialSphereRim25Tel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-axial-sphere-rim-25',
        environment: 'earth_lab',
        parts: [
          { id: 'tub', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.30, 0.25, 0.30], innerRadiusRatio: 0.67, isStatic: true },
          { id: 'sph', shape: 'Sphere', material: 'Cu', pos: [0, 1.74, 0], scale: [0.25, 0.25, 0.25], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const axialSphereRim40Tel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-axial-sphere-rim-40',
        environment: 'earth_lab',
        parts: [
          { id: 'tub', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.30, 0.25, 0.30], innerRadiusRatio: 0.67, isStatic: true },
          { id: 'sph', shape: 'Sphere', material: 'Cu', pos: [0, 1.74, 0], scale: [0.40, 0.40, 0.40], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const axialSphereGravitySeatTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-axial-sphere-gravity-seat',
        environment: 'earth_lab',
        parts: [
          { id: 'tub', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.30, 0.25, 0.30], innerRadiusRatio: 0.67, isStatic: true },
          { id: 'sph', shape: 'Sphere', material: 'Cu', pos: [0, 1.91, 0], scale: [0.25, 0.25, 0.25], isStatic: false }
        ]
      }), 18, { trackPeak: true, substepsPerFrame: 3 });
      const needleConeWasherTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-needle-cone-washer-tube',
        environment: 'zero_g',
        parts: [
          { id: 'tub', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.50, 0.025, 0.50], innerRadiusRatio: 0.40, isStatic: true },
          { id: 'con', shape: 'Cone', material: 'Cu', pos: [0.27, 1.65, 0], rotDeg: [0, 0, 5], scale: [0.025, 0.45, 0.025], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const needleTubePancakeConeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-needle-tube-pancake-cone',
        environment: 'zero_g',
        parts: [
          { id: 'con', shape: 'Cone', material: 'Fe', pos: [0, 1.50, 0], scale: [0.50, 0.025, 0.50], isStatic: true },
          { id: 'tub', shape: 'Tube', material: 'Cu', pos: [0.42, 1.65, 0], rotDeg: [0, 0, -35], scale: [0.022, 0.45, 0.022], innerRadiusRatio: 0.50, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const washerTubeWasherTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-washer-tube-washer-tube',
        environment: 'zero_g',
        parts: [
          { id: 'ta', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], rotDeg: [25, 0, 35], scale: [0.28, 0.022, 0.28], innerRadiusRatio: 0.82, isStatic: true },
          { id: 'tb', shape: 'Tube', material: 'Cu', pos: [0.16, 1.58, 0.06], rotDeg: [-20, 15, -30], scale: [0.64, 0.036, 0.64], innerRadiusRatio: 0.44, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const thinTubeCylPostTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-thin-tube-cyl-post',
        environment: 'zero_g',
        parts: [
          { id: 'tub', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.50, 0.025, 0.50], innerRadiusRatio: 0.50, isStatic: true },
          { id: 'post', shape: 'Cylinder', material: 'Cu', pos: [0.37, 1.58, 0], scale: [0.12, 0.40, 0.12], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const thinWallTubeOutwardTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-thin-wall-tube-outward',
        environment: 'zero_g',
        parts: [
          { id: 'sleeve', shape: 'Tube', material: 'Cu', pos: [0.0002, 1.50, 0], scale: [0.025, 0.10, 0.025], innerRadiusRatio: 0.712, isStatic: false },
          { id: 'pipe', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.018, 0.20, 0.018], innerRadiusRatio: 0.90, isStatic: true }
        ]
      }), 1, { substepsPerFrame: 1 });
      const tiltedGearAirGapTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-tilted-gear-air-gap',
        environment: 'zero_g',
        parts: [
          { id: 'ga', shape: 'Gear', material: 'Fe', pos: [0, 1.50, 0], scale: [0.50, 0.03, 0.50], teeth: 18, isStatic: true },
          { id: 'gb', shape: 'Gear', material: 'Cu', pos: [0.90, 1.54, 0], rotDeg: [0, 0, -5.5], scale: [0.50, 0.03, 0.50], teeth: 18, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const coneGearCrossPierceTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-cone-gear-cross-pierce',
        environment: 'zero_g',
        parts: [
          { id: 'con', shape: 'Cone', material: 'Fe', pos: [0.0127, 1.6699, -0.2894], rotDeg: [148.48, -54.53, -0.78], scale: [0.4138, 0.3686, 0.4138], isStatic: true },
          { id: 'gear', shape: 'Gear', material: 'Cu', pos: [-0.0708, 1.1854, 0.0358], rotDeg: [-167.87, -33.04, -120.96], scale: [0.3208, 0.1648, 0.3208], teeth: 14, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const cylCylRimOverlapTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-cyl-cyl-rim-overlap',
        environment: 'zero_g',
        parts: [
          { id: 'ca', shape: 'Cylinder', material: 'Fe', pos: [0, 1.50, 0], rotDeg: [-102.43, 4.55, -172.74], scale: [0.4736, 0.2088, 0.4736], isStatic: true },
          { id: 'cb', shape: 'Cylinder', material: 'Cu', pos: [0.7043, 1.7755, 0.5837], rotDeg: [-32.36, 5.4, 46.11], scale: [0.3921, 0.3864, 0.3921], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const axialTorusTubeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-axial-torus-tube',
        environment: 'zero_g',
        parts: [
          { id: 'tub', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.04, 0.25, 0.04], innerRadiusRatio: 0.75, isStatic: true },
          { id: 'tor', shape: 'Torus', material: 'Cu', pos: [0.288, 1.50, 0], scale: [0.40, 0.06, 0.40], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const pipeFlywheelTubeCylTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-pipe-flywheel-tube-cyl',
        environment: 'zero_g',
        parts: [
          { id: 'tub', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], rotDeg: [88.2, 22.69, 137.39], scale: [0.0769, 0.382, 0.0769], innerRadiusRatio: 0.693, isStatic: true },
          { id: 'cyl', shape: 'Cylinder', material: 'Cu', pos: [-0.0416, 1.2598, 0.3901], rotDeg: [-24.01, 33.84, 143.67], scale: [0.4015, 0.0914, 0.4015], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const thickWallTubeGrazeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-thick-wall-tube-graze',
        environment: 'zero_g',
        parts: [
          { id: 'ta', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], rotDeg: [-73.1, -60.89, 103.65], scale: [0.5357, 0.0785, 0.5357], innerRadiusRatio: 0.2371, isStatic: true },
          { id: 'tb', shape: 'Tube', material: 'Cu', pos: [-0.2978, 1.7702, 0.9221], rotDeg: [14.53, 6.99, 11.45], scale: [0.5824, 0.1106, 0.5824], innerRadiusRatio: 0.4159, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const coaxTubeTubePenTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-coax-tube-tube-pen',
        environment: 'zero_g',
        parts: [
          { id: 'bot', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.24, 0.12, 0.24], innerRadiusRatio: 0.65, isStatic: true },
          { id: 'top', shape: 'Tube', material: 'Fe', pos: [0, 1.738, 0], scale: [0.24, 0.12, 0.24], innerRadiusRatio: 0.65, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const coaxTubeTubeDropTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-coax-tube-tube-drop',
        environment: 'earth_lab',
        parts: [
          { id: 'bot', shape: 'Tube', material: 'Fe', pos: [0, 0.50, 0], scale: [0.24, 0.12, 0.24], innerRadiusRatio: 0.65, isStatic: true },
          { id: 'top', shape: 'Tube', material: 'Fe', pos: [0, 1.94, 0], scale: [0.24, 0.12, 0.24], innerRadiusRatio: 0.65, isStatic: false }
        ]
      }), 45, { substepsPerFrame: 3 });
      const thinCoaxTubePenTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-thin-coax-tube-pen',
        environment: 'zero_g',
        parts: [
          { id: 'bot', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.10, 0.12, 0.10], innerRadiusRatio: 0.88, isStatic: true },
          { id: 'top', shape: 'Tube', material: 'Fe', pos: [0, 1.732, 0], scale: [0.10, 0.12, 0.10], innerRadiusRatio: 0.88, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const mixedCoaxTubePenTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-mixed-coax-tube-pen',
        environment: 'zero_g',
        parts: [
          { id: 'bot', shape: 'Tube', material: 'Fe', pos: [0, 1.50, 0], scale: [0.24, 0.12, 0.24], innerRadiusRatio: 0.65, isStatic: true },
          { id: 'top', shape: 'Tube', material: 'Fe', pos: [0, 1.725, 0], scale: [0.24, 0.12, 0.24], innerRadiusRatio: 0.88, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const coaxCylCylPenTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-coax-cyl-cyl-pen',
        environment: 'zero_g',
        parts: [
          { id: 'bot', shape: 'Cylinder', material: 'Fe', pos: [0, 1.50, 0], scale: [0.24, 0.12, 0.24], isStatic: true },
          { id: 'top', shape: 'Cylinder', material: 'Cu', pos: [0, 1.734, 0], scale: [0.24, 0.12, 0.24], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const alignedBoxBoxPenTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-aligned-box-box-pen',
        environment: 'zero_g',
        parts: [
          { id: 'bot', shape: 'Box', material: 'Fe', pos: [0, 1.50, 0], scale: [0.24, 0.12, 0.24], isStatic: true },
          { id: 'top', shape: 'Box', material: 'Cu', pos: [0, 1.725, 0], scale: [0.24, 0.12, 0.24], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const telescopingPipeSleeveTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-telescoping-pipe-sleeve',
        environment: 'earth_lab',
        parts: [
          { id: 'sl', shape: 'Tube', material: 'Fe', pos: [0, 0.50, 0], rotDeg: [0, 0, 90], scale: [0.030, 0.20, 0.030], innerRadiusRatio: 0.85, isStatic: true },
          { id: 'pi', shape: 'Tube', material: 'Cu', pos: [0.355, 0.50, 0], rotDeg: [0, 0, 90], scale: [0.025, 0.20, 0.025], innerRadiusRatio: 0.90, isStatic: false }
        ]
      }), 12, { substepsPerFrame: 3 });
      const parallelGrazingPipesTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-parallel-grazing-pipes',
        environment: 'zero_g',
        parts: [
          { id: 'a', shape: 'Tube', material: 'Fe', pos: [0, 1.0, 0], scale: [0.10, 0.50, 0.10], innerRadiusRatio: 0.88, isStatic: true },
          { id: 'b', shape: 'Tube', material: 'Fe', pos: [0.192, 1.80, 0], scale: [0.10, 0.50, 0.10], innerRadiusRatio: 0.88, isStatic: false }
        ]
      }), 12, { substepsPerFrame: 3 });
      const shallowConeGearGrazeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-shallow-cone-gear-graze',
        environment: 'zero_g',
        parts: [
          { id: 'con', shape: 'Cone', material: 'Fe', pos: [-0.1519, 1.2524, -0.0321], rotDeg: [97.05, 50.33, 23.54], scale: [0.2078, 0.2186, 0.2078], isStatic: true },
          { id: 'gear', shape: 'Gear', material: 'Cu', pos: [-0.1285, 1.6049, 0.0146], rotDeg: [-120.32, -75.63, 119.78], scale: [0.2573, 0.1816, 0.2573], teeth: 14, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const shallowTubeConeGrazeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-shallow-tube-cone-graze',
        environment: 'zero_g',
        parts: [
          { id: 'tub', shape: 'Tube', material: 'Fe', pos: [0.2711, 1.8090, -0.4172], rotDeg: [-69.16, 38.82, -40.64], scale: [0.2726, 0.0269, 0.2481], innerRadiusRatio: 0.8756, isStatic: true },
          { id: 'con', shape: 'Cone', material: 'Cu', pos: [0.5159, 1.7597, -0.1335], rotDeg: [136.85, 37.78, -130.41], scale: [0.2713, 0.0285, 0.2713], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const shallowBoxCylGrazeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-shallow-box-cyl-graze',
        environment: 'zero_g',
        parts: [
          { id: 'bx', shape: 'Box', material: 'Fe', pos: [-0.0200, 1.1428, -0.4608], rotDeg: [89.14, -52.59, 43.0], scale: [0.2284, 0.2565, 0.1952], isStatic: true },
          { id: 'cy', shape: 'Cylinder', material: 'Cu', pos: [-0.1450, 1.1120, -1.0222], rotDeg: [33.82, 9.67, -26.37], scale: [0.1617, 0.2469, 0.1617], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const tiltedTelescopingPipeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-tilted-telescoping-pipe',
        environment: 'zero_g',
        parts: [
          { id: 'a', shape: 'Tube', material: 'Fe', pos: [0, 1.0, 0], scale: [0.10, 0.40, 0.10], innerRadiusRatio: 0.85, isStatic: true },
          { id: 'b', shape: 'Tube', material: 'Cu', pos: [0.0942, 1.741, 0], rotDeg: [0, 0, -12], scale: [0.075, 0.40, 0.075], innerRadiusRatio: 0.86, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const tiltedSideGrazingPipesTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-tilted-side-grazing-pipes',
        environment: 'zero_g',
        parts: [
          { id: 'a', shape: 'Tube', material: 'Fe', pos: [0, 1.5, 0], scale: [0.113, 0.293, 0.113], innerRadiusRatio: 0.8859, isStatic: true },
          { id: 'b', shape: 'Tube', material: 'Cu', pos: [0.1391, 2.224, 0], rotDeg: [0, 0, 8.87], scale: [0.1121, 0.4944, 0.1121], innerRadiusRatio: 0.696, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const cylHorizBoxFlatTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-cyl-horiz-box-flat',
        environment: 'earth_lab',
        parts: [
          { id: 'bx', shape: 'Box', material: 'Fe', pos: [0, 0.5, 0], scale: [0.5, 0.1, 0.5], isStatic: true },
          { id: 'cy', shape: 'Cylinder', material: 'Cu', pos: [0, 0.752, 0], rotDeg: [0, 0, 90], scale: [0.15, 0.30, 0.15], isStatic: false }
        ]
      }), 24, { substepsPerFrame: 3 });
      const shallowCylTorusGrazeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-shallow-cyl-torus-graze',
        environment: 'zero_g',
        parts: [
          { id: 'cy', shape: 'Cylinder', material: 'Fe', pos: [0, 1.5, 0], rotDeg: [-150.03, -24.55, 65.65], scale: [0.0672, 0.4401, 0.0672], isStatic: true },
          { id: 'tor', shape: 'Torus', material: 'Cu', pos: [-0.4197, 1.2474, 0.0540], rotDeg: [114.65, -28.65, -72.05], scale: [0.3834, 0.0249, 0.3834], isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });
      const shallowTorusGearGrazeTel = await runSteps(normalizeWorkshopAssembly({
        id: 'narrow-shallow-torus-gear-graze',
        environment: 'zero_g',
        parts: [
          { id: 'tor', shape: 'Torus', material: 'Fe', pos: [0, 1.5, 0], rotDeg: [-152.92, -60.13, -18.21], scale: [0.5108, 0.0214, 0.5108], isStatic: true },
          { id: 'gear', shape: 'Gear', material: 'Cu', pos: [-0.0961, 1.1198, 0.1261], rotDeg: [49.92, -49.71, -3.03], scale: [0.0681, 0.3971, 0.0681], teeth: 14, isStatic: false }
        ]
      }), 1, { substepsPerFrame: 1 });

      device.destroy();
      return {
        status: 'ok',
        gpuErrors,
        gearBase,
        gearShifted,
        gearLongTel,
        cartStep2Tel,
        cartStep2StrippedTel,
        cartTel,
        cartStrippedTel,
        cartBrokenTel,
        cartRollTel,
        cartNoFrontTel,
        rxWithdrawnTel,
        rxLongTel,
        rxScramTel,
        rxScramLongTel,
        rxNoCasingTel,
        rxNoLidTel,
        rxU235Tel,
        rxU238Tel,
        rxB10Tel,
        rxB11Tel,
        tokColdTel,
        tokQuenchTel,
        steamTel,
        steamColdTel,
        ic2Tel,
        ic2NoPlugTel,
        ic4Tel,
        dieselTel,
        dieselStaticTel,
        crossBoxTel,
        offCylBoxTel,
        offCylCylTel,
        offCylTubeTel,
        thinPinBoreTel,
        perpCylTubeTel,
        oneSideCylTubeTel,
        tiltCylTubeTel,
        equalOffsetCylTel,
        rotBoxTorusTel,
        offBoxCylTel,
        rotBoxTubeTel,
        thickTiltCylTubeTel,
        tiltBoxTorusTel,
        tiltBoxTubeTel,
        boxConePierceTel,
        nearCoaxThickPinTel,
        extThickCylTubeTel,
        cylThroughDeckTel,
        coneThroughDeckTel,
        torusThroughCubeTel,
        tubeTubeInterlockTel,
        coneConePierceTel,
        cylConePierceTel,
        cylCylObliqueTel,
        horizCylSlabTel,
        thinTorusSlabTel,
        wideTubeSlabTel,
        discRodCylCylTel,
        tubeConeUpperPierceTel,
        torusTorusThinTel,
        discTubePierceTel,
        perpCylTubeShiftTel,
        tiltedGearGearTel,
        concTiltedCylCylTel,
        axialSphereTubeTel,
        boxPostSlabTel,
        tubeDiscSlabTel,
        axialSphereRim25Tel,
        axialSphereRim40Tel,
        axialSphereGravitySeatTel,
        needleConeWasherTubeTel,
        needleTubePancakeConeTel,
        washerTubeWasherTubeTel,
        thinTubeCylPostTel,
        thinWallTubeOutwardTel,
        tiltedGearAirGapTel,
        coneGearCrossPierceTel,
        cylCylRimOverlapTel,
        axialTorusTubeTel,
        pipeFlywheelTubeCylTel,
        thickWallTubeGrazeTel,
        coaxTubeTubePenTel,
        coaxTubeTubeDropTel,
        thinCoaxTubePenTel,
        mixedCoaxTubePenTel,
        coaxCylCylPenTel,
        alignedBoxBoxPenTel,
        telescopingPipeSleeveTel,
        parallelGrazingPipesTel,
        shallowConeGearGrazeTel,
        shallowTubeConeGrazeTel,
        shallowBoxCylGrazeTel,
        tiltedTelescopingPipeTel,
        tiltedSideGrazingPipesTel,
        cylHorizBoxFlatTel,
        shallowCylTorusGrazeTel,
        shallowTorusGearGrazeTel,
        distilled: {
          schema: distilled.schema,
          observable: distilled.observable,
          maxRelError: distilled.maxRelError,
          holdoutCount: distilled.heldOutSamples?.length || 0,
          evalIn,
          evalOut,
          evalBadFp
        }
      };
    });

    assert.equal(gpuProof.status, 'ok', 'WebGPU Vulkan adapter must be available');
    assert.equal(gpuProof.gpuErrors.length, 0, `Uncaptured WebGPU errors: ${gpuProof.gpuErrors.join('; ')}`);

    console.log('[workshop-vulkan-summary]', JSON.stringify({
      gearDriveW: Number((gpuProof.gearBase.bodies[1]?.omega?.[2] || 0).toFixed(3)),
      gearDrivenW: Number((gpuProof.gearBase.bodies[2]?.omega?.[2] || 0).toFixed(3)),
      gearShiftW: Number((gpuProof.gearShifted.bodies[2]?.omega?.[2] || 0).toFixed(3)),
      gearRevs: [Number((gpuProof.gearLongTel.revsZ[1] || 0).toFixed(2)), Number((gpuProof.gearLongTel.revsZ[2] || 0).toFixed(2))],
      cartIntact: {
        J: Number(gpuProof.cartTel.emPeakJ.toFixed(1)),
        B: Number(gpuProof.cartTel.emPeakBT.toFixed(3)),
        tauRotor: Number((gpuProof.cartTel.bodies[1]?.emTorqueNm || 0).toFixed(4)),
        rotorWz: Number((gpuProof.cartTel.bodies[1]?.omega?.[2] || 0).toFixed(3)),
        rollDxM: Number((gpuProof.cartRollTel.dxM[0] || 0).toFixed(3)),
        rearRev: Number((gpuProof.cartRollTel.revsZ[1] || 0).toFixed(3)),
        frontRev: Number((gpuProof.cartRollTel.revsZ[2] || 0).toFixed(3)),
        noFrontDxM: Number((gpuProof.cartNoFrontTel.dxM[0] || 0).toFixed(3))
      },
      cartBroken: {
        J: Number(gpuProof.cartBrokenTel.emPeakJ.toFixed(1)),
        tauRotor: Number((gpuProof.cartBrokenTel.bodies[1]?.emTorqueNm || 0).toFixed(4))
      },
      rxOut: { phi2: gpuProof.rxWithdrawnTel.nucPeakPhi2.toExponential(2), pW: gpuProof.rxWithdrawnTel.nucFissionPowerW.toExponential(2), turbRevX: Number((gpuProof.rxLongTel.revsX[3] || 0).toFixed(3)), endWx: Number((gpuProof.rxLongTel.bodies[3]?.omega?.[0] || 0).toFixed(2)) },
      rxIn: { phi2: gpuProof.rxScramTel.nucPeakPhi2.toExponential(2), pW: gpuProof.rxScramTel.nucFissionPowerW.toExponential(2), turbRevX: Number((gpuProof.rxScramLongTel.revsX[3] || 0).toFixed(3)) },
      rxNoCasing: { keff: Number((gpuProof.rxNoCasingTel.nucPeakKInf || 0).toFixed(3)), pW: gpuProof.rxNoCasingTel.nucFissionPowerW.toExponential(2), turbRevX: Number((gpuProof.rxNoCasingTel.revsX[3] || 0).toFixed(3)) },
      rxNoLid: { pBar: Number((gpuProof.rxNoLidTel.fvmPeakPressurePa / 1e5).toFixed(2)), turbRevX: Number((gpuProof.rxNoLidTel.revsX[3] || 0).toFixed(3)) },
      tokCold: { B: Number(gpuProof.tokColdTel.emPeakBT.toFixed(3)), fusW: gpuProof.tokColdTel.fusionPowerW.toExponential(2), eshkolHits: gpuProof.tokColdTel.eshkolReceipt?.hits || 0 },
      tokQuench: { B: Number(gpuProof.tokQuenchTel.emPeakBT.toFixed(3)), fusW: gpuProof.tokQuenchTel.fusionPowerW.toExponential(2) },
      steam: { pBar: Number((gpuProof.steamTel.peakPressurePa / 1e5).toFixed(2)), coldPBar: Number((gpuProof.steamColdTel.fvmPeakPressurePa / 1e5).toFixed(2)), crankRev: Number((gpuProof.steamTel.revsZ[1] || 0).toFixed(2)) },
      ic2: { J: Number((gpuProof.ic2Tel.peakEmJ || gpuProof.ic2Tel.emPeakJ).toFixed(1)), noPlugJ: Number(gpuProof.ic2NoPlugTel.emPeakJ.toFixed(1)), solidT: Math.round(gpuProof.ic2Tel.maxSolidTempK), pBar: Number((gpuProof.ic2Tel.peakPressurePa / 1e5).toFixed(2)), T: Number(gpuProof.ic2Tel.peakTempK.toFixed(1)), combW: Number(gpuProof.ic2Tel.peakCombustionPowerW.toFixed(1)), crankRev: Number((gpuProof.ic2Tel.revsZ[1] || 0).toFixed(2)) },
      ic4: { pBar: Number((gpuProof.ic4Tel.peakPressurePa / 1e5).toFixed(2)), T: Number(gpuProof.ic4Tel.peakTempK.toFixed(1)), combW: Number(gpuProof.ic4Tel.peakCombustionPowerW.toFixed(1)), crankRev: Number((gpuProof.ic4Tel.revsZ[1] || 0).toFixed(2)), camRev: Number((gpuProof.ic4Tel.revsZ[4] || 0).toFixed(2)) },
      diesel: { pBar: Number((gpuProof.dieselTel.peakPressurePa / 1e5).toFixed(2)), T: Number(gpuProof.dieselTel.peakTempK.toFixed(1)), combW: Number(gpuProof.dieselTel.peakCombustionPowerW.toFixed(1)), staticT: Number(gpuProof.dieselStaticTel.peakTempK.toFixed(1)), staticCombW: Number(gpuProof.dieselStaticTel.peakCombustionPowerW.toFixed(1)), crankRev: Number((gpuProof.dieselTel.revsZ[1] || 0).toFixed(2)), conrod: gpuProof.dieselTel.bodies[2]?.pos?.map((v) => Number(v.toFixed(2))), piston: gpuProof.dieselTel.bodies[3]?.pos?.map((v) => Number(v.toFixed(2))) },
      eshkol: { maxRelErr: Number(gpuProof.distilled.maxRelError.toFixed(4)), holdouts: gpuProof.distilled.holdoutCount, evalVal: Number((gpuProof.distilled.evalIn.value || 0).toFixed(1)) }
    }));

    // 1. Gear & Bearing Bench: REAL counter-rotation sign, bearing containment & tight translation invariance!
    const driveOmega = gpuProof.gearBase.bodies[1]?.omega?.[2] || 0;
    const drivenOmegaBase = gpuProof.gearBase.bodies[2]?.omega?.[2] || 0;
    const drivenOmegaShift = gpuProof.gearShifted.bodies[2]?.omega?.[2] || 0;
    assert.ok(driveOmega > 1.0, `Drive gear should keep positive spin (got ${driveOmega})`);
    assert.ok(drivenOmegaBase < -0.5, `Driven gear must COUNTER-ROTATE (< -0.5 rad/s) from real tooth-flank contact (got ${drivenOmegaBase})`);
    assert.ok(
      Math.abs(drivenOmegaBase - drivenOmegaShift) < 0.08,
      `Tight translation invariance failed: base=${drivenOmegaBase}, shifted=${drivenOmegaShift}`
    );
    const shaftRPos = gpuProof.gearBase.bodies[2]?.pos || [0, 0, 0];
    const radialErr = Math.hypot(shaftRPos[0] - 0.34, shaftRPos[1] - 0.48);
    assert.ok(radialErr < 0.01, `Driven shaft escaped tight Tube journal bearing! radialErr=${radialErr.toFixed(4)} m`);
    assert.ok(gpuProof.gearBase.contactCount > 0, 'Expected active Tube-bearing & Gear contacts');
    assert.ok(
      gpuProof.gearLongTel.revsZ[1] >= 2.0 && gpuProof.gearLongTel.revsZ[2] <= -2.0,
      `Gear bench must sustain >= 2 full counter-rotating revolutions (got drive=${gpuProof.gearLongTel.revsZ[1]}, driven=${gpuProof.gearLongTel.revsZ[2]})`
    );

    // 2. Electric Motor Cart: 3D |J|, |B|, Lorentz torque, wheel spin, Strip-All-Labels & Circuit-Break A/B!
    assert.ok(gpuProof.cartTel.emPeakJ > 5.0, `Expected real 3D galvanic |J| > 5 A/m² (got ${gpuProof.cartTel.emPeakJ})`);
    assert.ok(gpuProof.cartTel.emPeakBT > 0.08, `Expected real 3D permanent magnet |B| > 0.08 T (got ${gpuProof.cartTel.emPeakBT})`);
    assert.ok(gpuProof.cartTel.emLorentzTorqueNm > 0.001, `Expected positive JxB Lorentz torque (got ${gpuProof.cartTel.emLorentzTorqueNm})`);
    const jRelStep2 = Math.abs(gpuProof.cartStep2Tel.emPeakJ - gpuProof.cartStep2StrippedTel.emPeakJ) / Math.max(1, gpuProof.cartStep2Tel.emPeakJ);
    const tauRelStep2 = Math.abs(gpuProof.cartStep2Tel.emLorentzTorqueNm - gpuProof.cartStep2StrippedTel.emLorentzTorqueNm) / Math.max(1e-3, gpuProof.cartStep2Tel.emLorentzTorqueNm);
    assert.ok(
      jRelStep2 < 1e-4 && tauRelStep2 < 1e-4,
      `Strip-All-Labels tight EM invariance (step 2) failed: J=${gpuProof.cartStep2Tel.emPeakJ} vs ${gpuProof.cartStep2StrippedTel.emPeakJ} (rel=${jRelStep2}), tau=${gpuProof.cartStep2Tel.emLorentzTorqueNm} vs ${gpuProof.cartStep2StrippedTel.emLorentzTorqueNm} (rel=${tauRelStep2})`
    );
    assert.ok(
      gpuProof.cartStrippedTel.emPeakJ > 5.0
      && gpuProof.cartStrippedTel.emPeakBT > 0.08
      && (gpuProof.cartStrippedTel.bodies[1]?.emTorqueNm || 0) > 0.05
      && Math.abs(gpuProof.cartStrippedTel.bodies[1]?.omega?.[2] || 0) > 0.02,
      `Strip-All-Labels 24-step rolling cart must still run emergently without labels (got J=${gpuProof.cartStrippedTel.emPeakJ}, B=${gpuProof.cartStrippedTel.emPeakBT}, tau=${gpuProof.cartStrippedTel.bodies[1]?.emTorqueNm})`
    );
    const rotorTauIntact = gpuProof.cartTel.bodies[1]?.emTorqueNm || 0;
    const rotorTauBroken = gpuProof.cartBrokenTel.bodies[1]?.emTorqueNm || 0;
    const rotorWzIntact = Math.abs(gpuProof.cartTel.bodies[1]?.omega?.[2] || 0);
    assert.ok(rotorTauIntact > 0.05, `Expected rear Faraday rotor Lorentz torque > 0.05 N*m (got ${rotorTauIntact})`);
    assert.ok(rotorWzIntact > 0.02, `Expected rear drive wheels to spin emergently from JxB torque (got |wz|=${rotorWzIntact})`);
    assert.ok(rotorTauBroken < rotorTauIntact * 0.2, `Breaking Cu bus bar must collapse rotor torque! intact=${rotorTauIntact}, broken=${rotorTauBroken}`);
    // Sustained forward +X rolling on BOTH rear (driven) & front (passive!) wheels, AND still forward (+X, never backwards!) if front wheels are removed!
    const cartDx = gpuProof.cartRollTel.dxM[0] || 0;
    const cartRearRev = gpuProof.cartRollTel.revsZ[1] || 0;
    const cartFrontRev = gpuProof.cartRollTel.revsZ[2] || 0;
    const cartRearWz = gpuProof.cartRollTel.bodies[1]?.omega?.[2] || 0;
    const cartFrontWz = gpuProof.cartRollTel.bodies[2]?.omega?.[2] || 0;
    assert.ok(cartDx > 0.45, `Electric cart must roll briskly forward (+X > 0.45 m in 3 s), got dx=${cartDx.toFixed(4)} m`);
    assert.ok(
      cartRearRev < -0.25 && cartFrontRev < -0.25 && cartRearWz < -0.8 && cartFrontWz < -0.8,
      `Both driven rear wheels and passive front wheels must roll smoothly in forward synchrony! rearRev=${cartRearRev.toFixed(3)} (wz=${cartRearWz.toFixed(2)}), frontRev=${cartFrontRev.toFixed(3)} (wz=${cartFrontWz.toFixed(2)})`
    );
    const cartNoFrontDx = gpuProof.cartNoFrontTel.dxM[0] || 0;
    assert.ok(
      cartNoFrontDx > 0.01,
      `Removing front wheels must NEVER make the electric cart drive backwards! got noFrontDx=${cartNoFrontDx.toFixed(4)} m`
    );

    // 3. Fission Reactor + Actual-Size B4C Control-Rod SCRAM + Axial Steam Turbine Rotation assertions
    assert.ok(gpuProof.rxWithdrawnTel.nucPeakPhi2 > 1e13, `Expected active thermal neutron flux (got ${gpuProof.rxWithdrawnTel.nucPeakPhi2})`);
    assert.ok(gpuProof.rxWithdrawnTel.nucFissionPowerW > 1e3, `Expected positive fission power W (got ${gpuProof.rxWithdrawnTel.nucFissionPowerW})`);
    assert.ok(
      gpuProof.rxScramTel.nucFissionPowerW < gpuProof.rxWithdrawnTel.nucFissionPowerW * 0.85,
      `Lowering actual-size B4C control rod must suppress fission power! out=${gpuProof.rxWithdrawnTel.nucFissionPowerW}, in=${gpuProof.rxScramTel.nucFissionPowerW}`
    );
    const u235Pow = Math.max(gpuProof.rxU235Tel.nucFissionPowerW || 0, gpuProof.rxU235Tel.peakFissionPowerW || 0);
    const u238Pow = Math.max(gpuProof.rxU238Tel.nucFissionPowerW || 0, gpuProof.rxU238Tel.peakFissionPowerW || 0);
    assert.ok(
      u235Pow > Math.max(1e4, u238Pow * 5.0),
      `Selecting fissile U-235 vs fertile U-238 must drive real GPU fission power difference! U235=${u235Pow} W, U238=${u238Pow} W`
    );
    assert.ok(
      gpuProof.rxB10Tel.nucFissionPowerW < gpuProof.rxB11Tel.nucFissionPowerW * 0.90,
      `Selecting B-10 absorber vs transparent B-11 on control rod must suppress GPU fission power! B10=${gpuProof.rxB10Tel.nucFissionPowerW} W, B11=${gpuProof.rxB11Tel.nucFissionPowerW} W`
    );
    assert.ok(
      (gpuProof.rxLongTel.revsX[3] || 0) >= 0.5 && (gpuProof.rxLongTel.bodies[3]?.omega?.[0] || 0) > 0.8,
      `Fission steam turbine rotor must spin cleanly and keep accelerating around +X! revX=${gpuProof.rxLongTel.revsX[3]}, endWx=${gpuProof.rxLongTel.bodies[3]?.omega?.[0]}`
    );
    // Physical containment & SCRAM causality: deleting reactor casing (rx-wall), deleting vessel head lid (rx-lid),
    // or inserting B4C control rod (SCRAM) must genuinely stop steam pressurization and turbine rotation!
    assert.ok(
      (gpuProof.rxNoCasingTel.nucPeakKInf || 0) < 0.25
      && (gpuProof.rxNoCasingTel.nucFissionPowerW || 0) < 1.0
      && Math.abs(gpuProof.rxNoCasingTel.revsX[3] || 0) < 0.05
      && Math.abs(gpuProof.rxNoCasingTel.bodies[3]?.omega?.[0] || 0) < 0.2,
      `Deleting reactor pressure vessel (rx-wall) must kill criticality and stop turbine! keff=${gpuProof.rxNoCasingTel.nucPeakKInf}, pow=${gpuProof.rxNoCasingTel.nucFissionPowerW}, revX=${gpuProof.rxNoCasingTel.revsX[3]}, wx=${gpuProof.rxNoCasingTel.bodies[3]?.omega?.[0]}`
    );
    assert.ok(
      Math.abs(gpuProof.rxNoLidTel.revsX[3] || 0) < 0.15
      && Math.abs(gpuProof.rxNoLidTel.bodies[3]?.omega?.[0] || 0) < 0.4,
      `Deleting reactor head lid (rx-lid) must vent steam upward and stop turbine! pBar=${(gpuProof.rxNoLidTel.fvmPeakPressurePa || 0) / 1e5}, revX=${gpuProof.rxNoLidTel.revsX[3]}, wx=${gpuProof.rxNoLidTel.bodies[3]?.omega?.[0]}`
    );
    assert.ok(
      (gpuProof.rxScramLongTel.nucFissionPowerW || 0) < 1.0
      && Math.abs(gpuProof.rxScramLongTel.revsX[3] || 0) < Math.min(0.20, (gpuProof.rxLongTel.revsX[3] || 0) * 0.15),
      `Sustained B4C SCRAM must keep reactor subcritical and stop turbine! pow=${gpuProof.rxScramLongTel.nucFissionPowerW}, scramRevX=${gpuProof.rxScramLongTel.revsX[3]}, intactRevX=${gpuProof.rxLongTel.revsX[3]}`
    );

    // 4. Fusion Tokamak + Live GPU Eshkol Bosch-Hale + Thermal Quench A/B assertions
    assert.ok(gpuProof.tokColdTel.emPeakBT > 0.5, `Expected live toroidal coil |B| > 0.5 T (got ${gpuProof.tokColdTel.emPeakBT})`);
    assert.ok(gpuProof.tokColdTel.fusionPowerW > 1e4, `Expected positive Eshkol Bosch-Hale fusion power (got ${gpuProof.tokColdTel.fusionPowerW})`);
    assert.ok((gpuProof.tokColdTel.eshkolReceipt?.hits || 0) > 0, `Expected live GPU Eshkol Bosch-Hale hits > 0 (got ${gpuProof.tokColdTel.eshkolReceipt?.hits})`);
    assert.ok(
      gpuProof.tokQuenchTel.emPeakBT < gpuProof.tokColdTel.emPeakBT * 0.5,
      `Quenching Nb3Sn coils above Tc must drop |B|! cold=${gpuProof.tokColdTel.emPeakBT}, quenched=${gpuProof.tokQuenchTel.emPeakBT}`
    );
    assert.ok(
      gpuProof.tokQuenchTel.fusionPowerW < gpuProof.tokColdTel.fusionPowerW * 0.1,
      `Quenching Nb3Sn coils must collapse fusionPowerW! cold=${gpuProof.tokColdTel.fusionPowerW}, quenched=${gpuProof.tokQuenchTel.fusionPowerW}`
    );

    // 5. Steam (hot vs cold A/B), 2-Stroke, 4-Stroke (2:1 cam) & Diesel (adiabatic compression auto-ignition vs static A/B!) + Sustained Multi-Rev Proofs!
    assert.ok(gpuProof.steamTel.peakPressurePa > 1.5e5, `steam: expected boiler pressurization > 1.5 bar (got ${gpuProof.steamTel.peakPressurePa})`);
    assert.ok(
      gpuProof.steamColdTel.fvmPeakPressurePa < gpuProof.steamTel.peakPressurePa * 0.5,
      `Steam causality A/B failed: hot=${gpuProof.steamTel.peakPressurePa} vs cold=${gpuProof.steamColdTel.fvmPeakPressurePa}`
    );
    assert.ok(
      (gpuProof.steamTel.revsZ[1] || 0) >= 1.5,
      `Steam engine must complete >= 1.5 full crank revolutions (got ${gpuProof.steamTel.revsZ[1]})`
    );
    for (const [label, tel, minRev] of [
      ['2-stroke', gpuProof.ic2Tel, 1.2],
      ['4-stroke', gpuProof.ic4Tel, 2.5],
      ['diesel', gpuProof.dieselTel, 1.0]
    ]) {
      assert.ok(tel.peakPressurePa > 1.05e5, `${label}: expected FVM chamber pressurization > 1.05 bar (got ${tel.peakPressurePa})`);
      assert.ok(tel.totalKeJ > 0.01 && Number.isFinite(tel.totalKeJ), `${label}: expected finite positive mechanical KE (got ${tel.totalKeJ})`);
      assert.ok(tel.peakCombustionPowerW > 100 && tel.peakTempK > 650, `${label}: expected active Arrhenius combustion across stroke (peakComb=${tel.peakCombustionPowerW}, peakT=${tel.peakTempK})`);
      assert.ok((tel.revsZ[1] || 0) >= minRev, `${label}: expected >= ${minRev} full crank revolutions (got ${tel.revsZ[1]})`);
    }
    assert.ok(
      (gpuProof.ic4Tel.revsZ[4] || 0) <= -1.0,
      `4-stroke 2:1 timing-gear camshaft must counter-rotate >= 1 full rev (got ${gpuProof.ic4Tel.revsZ[4]})`
    );
    const ic2PeakJ = Math.max(gpuProof.ic2Tel.emPeakJ || 0, gpuProof.ic2Tel.peakEmJ || 0);
    assert.ok(ic2PeakJ > 50.0, `2-stroke lateral Li|LiF|CoO2 ignition circuit must carry live 3D galvanic |J| > 50 A/m² through W spark plug (got ${ic2PeakJ})`);
    assert.ok(
      gpuProof.ic2NoPlugTel.emPeakJ < ic2PeakJ * 0.25,
      `Removing W spark electrode (ic2-plug-tip) must collapse 2-stroke galvanic current (zero bus-to-head short!): intact=${ic2PeakJ}, noPlug=${gpuProof.ic2NoPlugTel.emPeakJ}`
    );
    assert.ok(
      gpuProof.ic2Tel.maxSolidTempK > 340 && gpuProof.ic2Tel.maxSolidTempK < 1100,
      `2-stroke must operate honestly without a 1750 K pre-heated igniter cheat (got ${gpuProof.ic2Tel.maxSolidTempK} K)`
    );
    assert.ok(
      gpuProof.dieselStaticTel.peakCombustionPowerW < gpuProof.dieselTel.peakCombustionPowerW * 0.1
      && gpuProof.dieselStaticTel.peakTempK < 500,
      `Diesel compression-ignition A/B failed: moving T=${gpuProof.dieselTel.peakTempK}K/comb=${gpuProof.dieselTel.peakCombustionPowerW}W vs static T=${gpuProof.dieselStaticTel.peakTempK}K/comb=${gpuProof.dieselStaticTel.peakCombustionPowerW}W`
    );
    const dslConrodPos = gpuProof.dieselTel.bodies[2]?.pos || [0, 0, 0];
    assert.ok(
      Math.hypot(dslConrodPos[0], dslConrodPos[1] - 0.62, dslConrodPos[2]) < 0.35,
      `Diesel connecting rod popped off crankpin/wrist-pin! pos=${JSON.stringify(dslConrodPos)}`
    );

    // 6. Eshkol Distillation with honest held-out GPU probes & fingerprint enforcement
    assert.ok(gpuProof.distilled.holdoutCount >= 2, 'Expected >= 2 independent held-out GPU validation probes');
    assert.ok(gpuProof.distilled.maxRelError < 0.25, `Expected honest held-out relError < 0.25 (got ${gpuProof.distilled.maxRelError})`);
    assert.equal(gpuProof.distilled.evalIn.admitted, true, 'Distilled Eshkol closure must admit in-domain query');
    assert.ok(Number.isFinite(gpuProof.distilled.evalIn.value) && gpuProof.distilled.evalIn.value > 0, `Expected finite positive closure value (got ${gpuProof.distilled.evalIn.value})`);
    assert.equal(gpuProof.distilled.evalOut.admitted, false, 'Distilled Eshkol closure must fail closed out-of-domain');
    assert.equal(gpuProof.distilled.evalOut.fallbackRequired, true);
    assert.equal(gpuProof.distilled.evalBadFp.admitted, false, 'Distilled Eshkol closure must reject mismatched geometry fingerprint');

    // 7. Narrowphase geometric invariance proofs (zero ghost pass-through, zero off-center tipping, zero bore-rim suction!)
    const crossPos = gpuProof.crossBoxTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(crossPos[1] > 0.27 && crossPos[1] < 0.36, `Crossed 3D Box beam must rest cleanly on bottom beam without passing through! y=${crossPos[1]}`);
    const offCylPos = gpuProof.offCylBoxTel.bodies[1]?.pos || [0, 0, 0];
    const offCylW = gpuProof.offCylBoxTel.bodies[1]?.omega || [0, 0, 0];
    assert.ok(
      offCylPos[1] > 0.15 && Math.abs(offCylW[2]) < 0.5 && Math.abs(offCylW[1]) < 0.5,
      `Off-center horizontal Cylinder on wide Box must settle with zero phantom tipping torque! pos=${JSON.stringify(offCylPos)}, w=${JSON.stringify(offCylW)}`
    );
    const puckPos = gpuProof.offCylCylTel.bodies[1]?.pos || [0, 0, 0];
    const puckW = gpuProof.offCylCylTel.bodies[1]?.omega || [0, 0, 0];
    assert.ok(
      puckPos[1] > 0.22 && Math.hypot(puckW[0], puckW[2]) < 0.5,
      `Off-center small Cylinder stacked on large Cylinder must stay flat without tipping! pos=${JSON.stringify(puckPos)}, w=${JSON.stringify(puckW)}`
    );
    const capPinPos = gpuProof.offCylTubeTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      capPinPos[1] > 0.44 && capPinPos[0] > 0.08,
      `Off-center Cylinder on Tube annular end-face must rest on rim without inward bore suction! pos=${JSON.stringify(capPinPos)}`
    );
    const thinPinPos = gpuProof.thinPinBoreTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      Math.hypot(thinPinPos[0], thinPinPos[1] - 0.35) < 0.20,
      `Thin Cylinder dropped inside horizontal Tube bore must stay contained inside r_in=0.20 (zero wall ejection)! pos=${JSON.stringify(thinPinPos)}`
    );
    assert.ok(
      gpuProof.perpCylTubeTel.contactCount > 0 && gpuProof.perpCylTubeTel.totalKeJ > 0.01,
      `Long off-Z perpendicular Cylinder piercing vertical Tube in zero_g must emit real wall impulse (contacts=${gpuProof.perpCylTubeTel.contactCount}, ke=${gpuProof.perpCylTubeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.oneSideCylTubeTel.contactCount > 0 && gpuProof.oneSideCylTubeTel.totalKeJ > 0.01,
      `One-sided Cylinder piercing vertical Tube wall in zero_g must emit real wall impulse (contacts=${gpuProof.oneSideCylTubeTel.contactCount}, ke=${gpuProof.oneSideCylTubeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.tiltCylTubeTel.contactCount > 0 && gpuProof.tiltCylTubeTel.totalKeJ > 0.01,
      `20-deg tilted Cylinder piercing tall vertical Tube wall in zero_g must emit real wall impulse (contacts=${gpuProof.tiltCylTubeTel.contactCount}, ke=${gpuProof.tiltCylTubeTel.totalKeJ})`
    );
    const eqCylPos = gpuProof.equalOffsetCylTel.bodies[1]?.pos || [0, 0, 0];
    const eqCylW = gpuProof.equalOffsetCylTel.bodies[1]?.omega || [0, 0, 0];
    assert.ok(
      eqCylPos[1] > 0.28 && Math.hypot(eqCylW[0], eqCylW[2]) < 0.5,
      `Offset equal-radius stacked Cylinders must stay flat without tipping! pos=${JSON.stringify(eqCylPos)}, w=${JSON.stringify(eqCylW)}`
    );
    const rotBeamPos = gpuProof.rotBoxTorusTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      rotBeamPos[1] > 0.23,
      `45-deg rotated Box beam on Torus must stay supported (zero fall-through)! pos=${JSON.stringify(rotBeamPos)}`
    );
    const offBeamPos = gpuProof.offBoxCylTel.bodies[1]?.pos || [0, 0, 0];
    const offBeamW = gpuProof.offBoxCylTel.bodies[1]?.omega || [0, 0, 0];
    assert.ok(
      offBeamPos[1] > 0.23 && Math.abs(offBeamPos[2] - 0.15) < 0.02 && Math.hypot(offBeamW[0], offBeamW[2]) < 0.5,
      `Off-center Box beam on Cylinder pedestal must stay flat with zero phantom lateral ejection! pos=${JSON.stringify(offBeamPos)}, w=${JSON.stringify(offBeamW)}`
    );
    const rotTubeBeamPos = gpuProof.rotBoxTubeTel.bodies[1]?.pos || [0, 0, 0];
    const rotTubeBeamW = gpuProof.rotBoxTubeTel.bodies[1]?.omega || [0, 0, 0];
    assert.ok(
      rotTubeBeamPos[1] > 0.43 && Math.hypot(rotTubeBeamW[0], rotTubeBeamW[2]) < 0.5,
      `22.5-deg rotated Box beam on vertical Tube must stay flat and supported! pos=${JSON.stringify(rotTubeBeamPos)}, w=${JSON.stringify(rotTubeBeamW)}`
    );
    assert.ok(
      gpuProof.thickTiltCylTubeTel.contactCount > 0 && gpuProof.thickTiltCylTubeTel.totalKeJ > 0.01,
      `Centered 45-deg thick shaft piercing Tube wall in zero_g must emit real wall impulse (contacts=${gpuProof.thickTiltCylTubeTel.contactCount}, ke=${gpuProof.thickTiltCylTubeTel.totalKeJ})`
    );
    const tiltTorPos = gpuProof.tiltBoxTorusTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.tiltBoxTorusTel.contactCount > 0 && gpuProof.tiltBoxTorusTel.totalKeJ > 0.01 && tiltTorPos[0] > 0.31,
      `Tilted Box bar piercing Torus flank in zero_g must emit outward impulse! contacts=${gpuProof.tiltBoxTorusTel.contactCount}, ke=${gpuProof.tiltBoxTorusTel.totalKeJ}, pos=${JSON.stringify(tiltTorPos)}`
    );
    assert.ok(
      gpuProof.tiltBoxTubeTel.contactCount > 0 && gpuProof.tiltBoxTubeTel.totalKeJ > 0.01,
      `Tilted Box bar piercing Tube wall in zero_g must emit real impulse (contacts=${gpuProof.tiltBoxTubeTel.contactCount}, ke=${gpuProof.tiltBoxTubeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.boxConePierceTel.contactCount > 0 && gpuProof.boxConePierceTel.totalKeJ > 0.01,
      `Tilted Box bar piercing Cone in zero_g must emit real impulse (contacts=${gpuProof.boxConePierceTel.contactCount}, ke=${gpuProof.boxConePierceTel.totalKeJ})`
    );
    const coaxThickPos = gpuProof.nearCoaxThickPinTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.nearCoaxThickPinTel.contactCount > 0 && gpuProof.nearCoaxThickPinTel.totalKeJ > 0.01 && coaxThickPos[0] < 0.23,
      `Near-coaxial thick shaft piercing Tube wall in zero_g must push strictly inward! contacts=${gpuProof.nearCoaxThickPinTel.contactCount}, ke=${gpuProof.nearCoaxThickPinTel.totalKeJ}, pos=${JSON.stringify(coaxThickPos)}`
    );
    assert.ok(
      gpuProof.extThickCylTubeTel.contactCount > 0 && gpuProof.extThickCylTubeTel.totalKeJ > 0.01,
      `External thick tilted Cylinder piercing Tube in zero_g must emit real impulse (contacts=${gpuProof.extThickCylTubeTel.contactCount}, ke=${gpuProof.extThickCylTubeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.cylThroughDeckTel.contactCount > 0 && gpuProof.cylThroughDeckTel.totalKeJ > 0.01,
      `Vertical Cylinder piercing horizontal Box deck in zero_g must emit real impulse (contacts=${gpuProof.cylThroughDeckTel.contactCount}, ke=${gpuProof.cylThroughDeckTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.coneThroughDeckTel.contactCount > 0 && gpuProof.coneThroughDeckTel.totalKeJ > 0.01,
      `Upright Cone piercing horizontal Box plate in zero_g must emit real impulse (contacts=${gpuProof.coneThroughDeckTel.contactCount}, ke=${gpuProof.coneThroughDeckTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.torusThroughCubeTel.contactCount > 0 && gpuProof.torusThroughCubeTel.totalKeJ > 0.01,
      `Solid Cube penetrating Torus face-on in zero_g must emit real impulse (contacts=${gpuProof.torusThroughCubeTel.contactCount}, ke=${gpuProof.torusThroughCubeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.tubeTubeInterlockTel.contactCount > 0 && gpuProof.tubeTubeInterlockTel.totalKeJ > 0.01,
      `Interlocking Tube-vs-Tube pair in zero_g must emit real impulse (contacts=${gpuProof.tubeTubeInterlockTel.contactCount}, ke=${gpuProof.tubeTubeInterlockTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.coneConePierceTel.contactCount > 0 && gpuProof.coneConePierceTel.totalKeJ > 0.01,
      `90-deg Cone piercing upright Cone in zero_g must emit real impulse (contacts=${gpuProof.coneConePierceTel.contactCount}, ke=${gpuProof.coneConePierceTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.cylConePierceTel.contactCount > 0 && gpuProof.cylConePierceTel.totalKeJ > 0.01,
      `70-deg Cone piercing upright Cylinder in zero_g must emit real impulse (contacts=${gpuProof.cylConePierceTel.contactCount}, ke=${gpuProof.cylConePierceTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.cylCylObliqueTel.contactCount > 0 && gpuProof.cylCylObliqueTel.totalKeJ > 0.01,
      `35-deg oblique Cylinder rim intersecting upright Cylinder in zero_g must emit real impulse (contacts=${gpuProof.cylCylObliqueTel.contactCount}, ke=${gpuProof.cylCylObliqueTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.horizCylSlabTel.contactCount > 0 && gpuProof.horizCylSlabTel.totalKeJ > 0.01,
      `Horizontal Cylinder piercing wide thin Box slab in zero_g must emit real impulse (contacts=${gpuProof.horizCylSlabTel.contactCount}, ke=${gpuProof.horizCylSlabTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.thinTorusSlabTel.contactCount > 0 && gpuProof.thinTorusSlabTel.totalKeJ > 0.01,
      `Half-step-rotated thin Torus piercing thin Box slab in zero_g must emit real impulse (contacts=${gpuProof.thinTorusSlabTel.contactCount}, ke=${gpuProof.thinTorusSlabTel.totalKeJ})`
    );
    const wtubePos = gpuProof.wideTubeSlabTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.wideTubeSlabTel.contactCount > 0 && gpuProof.wideTubeSlabTel.totalKeJ > 0.01 && wtubePos[1] > 1.58,
      `Wide horizontal Tube piercing thin Box slab in zero_g must separate strictly UPWARD (+Y)! contacts=${gpuProof.wideTubeSlabTel.contactCount}, ke=${gpuProof.wideTubeSlabTel.totalKeJ}, pos=${JSON.stringify(wtubePos)}`
    );
    assert.ok(
      gpuProof.discRodCylCylTel.contactCount > 0 && gpuProof.discRodCylCylTel.totalKeJ > 0.01,
      `Oblique Cylinder rod piercing wide Cylinder disc in zero_g must emit real impulse (contacts=${gpuProof.discRodCylCylTel.contactCount}, ke=${gpuProof.discRodCylCylTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.tubeConeUpperPierceTel.contactCount > 0 && gpuProof.tubeConeUpperPierceTel.totalKeJ > 0.01,
      `Upper Cone slant piercing hollow Tube wall in zero_g must emit real impulse (contacts=${gpuProof.tubeConeUpperPierceTel.contactCount}, ke=${gpuProof.tubeConeUpperPierceTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.torusTorusThinTel.contactCount > 0 && gpuProof.torusTorusThinTel.totalKeJ > 0.01,
      `Half-step-rotated interlocking thin Tori in zero_g must emit real impulse (contacts=${gpuProof.torusTorusThinTel.contactCount}, ke=${gpuProof.torusTorusThinTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.discTubePierceTel.contactCount > 0 && gpuProof.discTubePierceTel.totalKeJ > 0.01,
      `Thin Cylinder disc piercing tilted hollow Tube in zero_g must emit real impulse (contacts=${gpuProof.discTubePierceTel.contactCount}, ke=${gpuProof.discTubePierceTel.totalKeJ})`
    );
    const p0Bar = gpuProof.perpCylTubeTel.bodies[1]?.pos || [0, 0, 0];
    const pSBar = gpuProof.perpCylTubeShiftTel.bodies[1]?.pos || [0, 0, 0];
    const perpShiftDiff = Math.hypot((pSBar[0] - 8) - p0Bar[0], pSBar[1] - p0Bar[1], (pSBar[2] + 6) - p0Bar[2]);
    assert.ok(
      gpuProof.perpCylTubeShiftTel.contactCount > 0 && perpShiftDiff < 1e-3,
      `perpCylTube (+8,0,-6) m translation invariance failed! p0=${JSON.stringify(p0Bar)}, pS=${JSON.stringify(pSBar)}, diff=${perpShiftDiff}`
    );
    assert.ok(
      gpuProof.tiltedGearGearTel.contactCount > 0 && gpuProof.tiltedGearGearTel.totalKeJ > 0.01,
      `25-deg tilted Gear-vs-Gear must fall back to convex contact (contacts=${gpuProof.tiltedGearGearTel.contactCount}, ke=${gpuProof.tiltedGearGearTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.concTiltedCylCylTel.contactCount > 0 && gpuProof.concTiltedCylCylTel.totalKeJ > 0.01,
      `Concentric 28-deg tilted Cyl-on-Cyl must bypass flat-stacked 4-pt ring (contacts=${gpuProof.concTiltedCylCylTel.contactCount}, ke=${gpuProof.concTiltedCylCylTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.axialSphereTubeTel.contactCount >= 4,
      `Sphere centered on Tube axis with r > r_in must emit 4 symmetric inner-bore contacts (contacts=${gpuProof.axialSphereTubeTel.contactCount})`
    );
    const bPostPos = gpuProof.boxPostSlabTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.boxPostSlabTel.contactCount > 0 && gpuProof.boxPostSlabTel.totalKeJ > 0.01 && bPostPos[1] > 1.58 && Math.abs(bPostPos[0] - 0.40) < 1e-3,
      `Offset Box post piercing thin Box slab must separate strictly UPWARD (+Y) with zero lateral push! pos=${JSON.stringify(bPostPos)}`
    );
    const tDiscPos = gpuProof.tubeDiscSlabTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.tubeDiscSlabTel.contactCount > 0 && gpuProof.tubeDiscSlabTel.totalKeJ > 0.01 && tDiscPos[1] > 1.58,
      `Horizontal Tube piercing thin Cylinder disc must separate strictly UPWARD (+Y), zero 180-deg inversion! pos=${JSON.stringify(tDiscPos)}`
    );
    const sph25Pos = gpuProof.axialSphereRim25Tel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.axialSphereRim25Tel.contactCount >= 4 && sph25Pos[1] > 1.74 && Math.abs(sph25Pos[0]) < 1e-3,
      `Oversized axial Sphere (r=0.25 > r_in=0.201) at y=1.74 under Earth gravity must push strictly UPWARD onto top rim, never tunnel! contacts=${gpuProof.axialSphereRim25Tel.contactCount}, pos=${JSON.stringify(sph25Pos)}`
    );
    const sph40Pos = gpuProof.axialSphereRim40Tel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.axialSphereRim40Tel.contactCount >= 4 && sph40Pos[1] > 1.74 && Math.abs(sph40Pos[0]) < 1e-3,
      `Oversized axial Sphere (r=0.40 > r_out=0.30) at y=1.74 under Earth gravity must push strictly UPWARD onto top rim, never tunnel! contacts=${gpuProof.axialSphereRim40Tel.contactCount}, pos=${JSON.stringify(sph40Pos)}`
    );
    const sphSeatPos = gpuProof.axialSphereGravitySeatTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.axialSphereGravitySeatTel.peakContactCount >= 4 && sphSeatPos[1] > 1.85 && Math.abs(sphSeatPos[0]) < 1e-3,
      `Oversized Sphere (r=0.25) dropped onto vertical Tube aperture under Earth gravity must seat stably on top rim (~1.90 m), never fall through! peakContacts=${gpuProof.axialSphereGravitySeatTel.peakContactCount}, pos=${JSON.stringify(sphSeatPos)}`
    );
    assert.ok(
      gpuProof.needleConeWasherTubeTel.contactCount > 0 && gpuProof.needleConeWasherTubeTel.totalKeJ > 0.01,
      `Needle Cone piercing flat washer Tube must emit solid contact (contacts=${gpuProof.needleConeWasherTubeTel.contactCount}, ke=${gpuProof.needleConeWasherTubeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.needleTubePancakeConeTel.contactCount > 0 && gpuProof.needleTubePancakeConeTel.totalKeJ > 0.01,
      `Needle Tube piercing pancake Cone must emit solid contact (contacts=${gpuProof.needleTubePancakeConeTel.contactCount}, ke=${gpuProof.needleTubePancakeConeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.washerTubeWasherTubeTel.contactCount > 0 && gpuProof.washerTubeWasherTubeTel.totalKeJ > 0.01,
      `Tilted washer Tube dipping into wide washer Tube wall must emit solid contact (contacts=${gpuProof.washerTubeWasherTubeTel.contactCount}, ke=${gpuProof.washerTubeWasherTubeTel.totalKeJ})`
    );
    const thinPostPos = gpuProof.thinTubeCylPostTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.thinTubeCylPostTel.contactCount > 0 && gpuProof.thinTubeCylPostTel.totalKeJ > 0.01 && thinPostPos[1] > 1.58,
      `Cylinder post centered above thin horizontal Tube washer must separate strictly UPWARD (+Y), zero +/-hy_in cancellation! pos=${JSON.stringify(thinPostPos)}`
    );
    const thinWallSleevePos = gpuProof.thinWallTubeOutwardTel.bodies[0]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.thinWallTubeOutwardTel.contactCount > 0 && thinWallSleevePos[0] < 0.0002,
      `Concentric outer Tube sleeve (ref_r=0.0002 < r_mid, r_in=0.0178 vs thin-walled inner Tube r_out=0.0180, inner=0.90, half_w=0.90mm < 1mm) must recenter (-X), never wall-suction crash (+X)! pos=${JSON.stringify(thinWallSleevePos)}`
    );
    assert.equal(
      gpuProof.tiltedGearAirGapTel.contactCount,
      0,
      `5.5-deg tilted wide thin Gears separated by 18.3 mm real 3D air gap must emit ZERO phantom contacts (got ${gpuProof.tiltedGearAirGapTel.contactCount})`
    );
    assert.ok(
      gpuProof.coneGearCrossPierceTel.contactCount > 0 && gpuProof.coneGearCrossPierceTel.totalKeJ > 0.01,
      `Perpendicular Cone-vs-Gear upper-slant overlap (-44.9 mm) must emit real contact (contacts=${gpuProof.coneGearCrossPierceTel.contactCount}, ke=${gpuProof.coneGearCrossPierceTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.cylCylRimOverlapTel.contactCount > 0 && gpuProof.cylCylRimOverlapTel.totalKeJ > 0.01,
      `52-deg wide Cylinder-vs-Cylinder rim-to-rim overlap (-74.5 mm) must emit real contact (contacts=${gpuProof.cylCylRimOverlapTel.contactCount}, ke=${gpuProof.cylCylRimOverlapTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.axialTorusTubeTel.contactCount >= 42 && gpuProof.axialTorusTubeTel.totalKeJ > 0.01,
      `Axial Torus centerline (r_xz=0, r_min=0.06 > r_in=0.03) inside Tube must emit +4 symmetric inner-bore contacts (38 pre-fix -> 42 post-fix; got contacts=${gpuProof.axialTorusTubeTel.contactCount}, ke=${gpuProof.axialTorusTubeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.pipeFlywheelTubeCylTel.contactCount > 0 && gpuProof.pipeFlywheelTubeCylTel.totalKeJ > 0.01,
      `Normal-size oblique Tube pipe piercing wide Cylinder flywheel (-35.5 mm) must emit solid contact (contacts=${gpuProof.pipeFlywheelTubeCylTel.contactCount}, ke=${gpuProof.pipeFlywheelTubeCylTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.thickWallTubeGrazeTel.contactCount > 0 && gpuProof.thickWallTubeGrazeTel.totalKeJ > 0.01,
      `Thick-walled Tube-vs-Tube outer-rim graze (-10.9 mm) must emit solid contact via outer-wall bracket (contacts=${gpuProof.thickWallTubeGrazeTel.contactCount}, ke=${gpuProof.thickWallTubeGrazeTel.totalKeJ})`
    );
    const coaxTubePos = gpuProof.coaxTubeTubePenTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.coaxTubeTubePenTel.contactCount > 0 && coaxTubePos[1] > 1.739,
      `Identical coaxial Tube-on-Tube at 2 mm axial penetration must separate strictly UPWARD (+Y > 1.739) via annular midline ring! pos=${JSON.stringify(coaxTubePos)}`
    );
    const coaxTubeDropPos = gpuProof.coaxTubeTubeDropTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      coaxTubeDropPos[1] > 0.72,
      `Identical coaxial Fe Tube dropped 1.20 m onto bottom Tube under Earth gravity must rest cleanly near 0.74 m, never wedge below 0.70 m! pos=${JSON.stringify(coaxTubeDropPos)}`
    );
    const thinCoaxTubePos = gpuProof.thinCoaxTubePenTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.thinCoaxTubePenTel.contactCount > 0 && thinCoaxTubePos[1] > 1.735,
      `Thin-walled coaxial Tube-on-Tube (r=0.10, inner=0.88, half_w=6mm, pen=8mm > half_w) must separate strictly UPWARD (+Y > 1.735), never flip radial! pos=${JSON.stringify(thinCoaxTubePos)}`
    );
    const mixedCoaxTubePos = gpuProof.mixedCoaxTubePenTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.mixedCoaxTubePenTel.contactCount > 0 && mixedCoaxTubePos[1] > 1.730,
      `Mixed-wall coaxial Tube-on-Tube (bot inner=0.65, top inner=0.88, pen=15mm) must separate strictly UPWARD (+Y > 1.730) via shared r_ov_mid! pos=${JSON.stringify(mixedCoaxTubePos)}`
    );
    const coaxCylPos = gpuProof.coaxCylCylPenTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.coaxCylCylPenTel.contactCount > 0 && coaxCylPos[1] > 1.735,
      `Identical coaxial Cyl-on-Cyl at 6 mm penetration (> 4 mm inset) must separate strictly UPWARD (+Y > 1.735) via cap center probe! pos=${JSON.stringify(coaxCylPos)}`
    );
    const alignedBoxPos = gpuProof.alignedBoxBoxPenTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      gpuProof.alignedBoxBoxPenTel.contactCount > 0 && alignedBoxPos[1] > 1.735,
      `Identical aligned Box-on-Box at 15 mm penetration (> ghat) must separate strictly UPWARD (+Y > 1.735) via face center probe! pos=${JSON.stringify(alignedBoxPos)}`
    );
    const telePos = gpuProof.telescopingPipeSleeveTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      telePos[0] < 0.45,
      `Telescoping clearance pipe inside sleeve mouth must NOT axially rocket-eject (rad_mtv_tt gate)! pos=${JSON.stringify(telePos)}`
    );
    const parGrazePos = gpuProof.parallelGrazingPipesTel.bodies[1]?.pos || [0, 0, 0];
    console.log('[workshop-r25-narrow]', JSON.stringify({
      parGrazePos: parGrazePos.map((v) => Number(v.toFixed(4))),
      tiltedTelePos: (gpuProof.tiltedTelescopingPipeTel.bodies[1]?.pos || [0, 0, 0]).map((v) => Number(v.toFixed(4))),
      tiltedSidePos: (gpuProof.tiltedSideGrazingPipesTel.bodies[1]?.pos || [0, 0, 0]).map((v) => Number(v.toFixed(4))),
      cylHorizFlat: {
        c: gpuProof.cylHorizBoxFlatTel.contactCount,
        y: Number((gpuProof.cylHorizBoxFlatTel.bodies[1]?.pos?.[1] || 0).toFixed(4)),
        wz: Number((gpuProof.cylHorizBoxFlatTel.bodies[1]?.omega?.[2] || 0).toFixed(5))
      },
      shCT: { c: gpuProof.shallowCylTorusGrazeTel.contactCount, ke: Number((gpuProof.shallowCylTorusGrazeTel.totalKeJ || 0).toExponential(2)) },
      shTG: { c: gpuProof.shallowTorusGearGrazeTel.contactCount, ke: Number((gpuProof.shallowTorusGearGrazeTel.totalKeJ || 0).toExponential(2)) }
    }));
    assert.ok(
      parGrazePos[0] > 0.25 && parGrazePos[1] < 1.90 && (parGrazePos[0] - 0.192) > 1.5 * (parGrazePos[1] - 1.80),
      `Side-by-side 8 mm thin-wall grazing pipes over 12 frames must separate dominantly OUTWARD (+X > 0.25, Y < 1.90, dx > 1.5*dy) without wall-suction +291.5 mm / end-face +203.5 mm launch! pos=${JSON.stringify(parGrazePos)}`
    );
    assert.ok(
      gpuProof.shallowConeGearGrazeTel.contactCount > 0 && gpuProof.shallowConeGearGrazeTel.totalKeJ > 1e-4,
      `Shallow -2.88 mm Cone-vs-Gear rim graze must be caught by parabolic sub-interval minimum probe (contacts=${gpuProof.shallowConeGearGrazeTel.contactCount}, ke=${gpuProof.shallowConeGearGrazeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.shallowTubeConeGrazeTel.contactCount > 0 && gpuProof.shallowTubeConeGrazeTel.totalKeJ > 1e-7,
      `Shallow -0.88 mm Tube-vs-Cone rim graze must be caught by parabolic sub-interval minimum probe (contacts=${gpuProof.shallowTubeConeGrazeTel.contactCount}, ke=${gpuProof.shallowTubeConeGrazeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.shallowBoxCylGrazeTel.contactCount > 0 && gpuProof.shallowBoxCylGrazeTel.totalKeJ > 1e-5,
      `Shallow -0.43 mm Box-vs-Cylinder line_b rim graze must be caught by facing end-cap rim + parabolic minimum probe (contacts=${gpuProof.shallowBoxCylGrazeTel.contactCount}, ke=${gpuProof.shallowBoxCylGrazeTel.totalKeJ})`
    );
    const tiltedTelePos = gpuProof.tiltedTelescopingPipeTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      tiltedTelePos[1] < 1.75,
      `12-deg tilted telescoping pipe inside sleeve mouth must NOT axially rocket-eject (+57.7 mm pre-fix)! pos=${JSON.stringify(tiltedTelePos)}`
    );
    const tiltedSidePos = gpuProof.tiltedSideGrazingPipesTel.bodies[1]?.pos || [0, 0, 0];
    assert.ok(
      tiltedSidePos[1] < 2.235,
      `8.87-deg tilted side-by-side grazing pipes must NOT axially rocket-eject (+68.2 mm pre-fix)! pos=${JSON.stringify(tiltedSidePos)}`
    );
    const cylHorizFlatPos = gpuProof.cylHorizBoxFlatTel.bodies[1]?.pos || [0, 0, 0];
    const cylHorizFlatOmega = gpuProof.cylHorizBoxFlatTel.bodies[1]?.omega || [0, 0, 0];
    assert.ok(
      gpuProof.cylHorizBoxFlatTel.contactCount >= 2 && gpuProof.cylHorizBoxFlatTel.contactCount <= 16 && (gpuProof.cylHorizBoxFlatTel.contactCount % 2 === 0) && Math.abs(cylHorizFlatOmega[2]) < 1e-3 && cylHorizFlatPos[1] > 0.74,
      `Horizontal Cylinder resting flat on Box over 24 frames must emit symmetric contacts with zero asymmetric tipping torque! contacts=${gpuProof.cylHorizBoxFlatTel.contactCount}, pos=${JSON.stringify(cylHorizFlatPos)}, omega=${JSON.stringify(cylHorizFlatOmega)}`
    );
    assert.ok(
      gpuProof.shallowCylTorusGrazeTel.contactCount > 0 && gpuProof.shallowCylTorusGrazeTel.totalKeJ > 1e-4,
      `Shallow -4.20 mm Cylinder-vs-Torus major-circle graze must be caught by unified emit_ring_vs_convex_sdf parabolic probe (contacts=${gpuProof.shallowCylTorusGrazeTel.contactCount}, ke=${gpuProof.shallowCylTorusGrazeTel.totalKeJ})`
    );
    assert.ok(
      gpuProof.shallowTorusGearGrazeTel.contactCount > 0 && gpuProof.shallowTorusGearGrazeTel.totalKeJ > 1e-4,
      `Shallow -6.84 mm Torus-vs-Gear major-circle graze must be caught by unified emit_ring_vs_convex_sdf parabolic probe (contacts=${gpuProof.shallowTorusGearGrazeTel.contactCount}, ke=${gpuProof.shallowTorusGearGrazeTel.totalKeJ})`
    );

    // 7. Unconditional Real UI Interaction, Blur-Safe Parts List Selection, Theme Sync & Mobile 390x844 Check!
    await page.goto(`${BASE_URL}workshop.html`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 25_000 });
    await chooseWorkshopOption(page, '#sel-preset', 'electric-motor-cart');
    await page.click('#btn-load-preset');
    // Verify editing an Inspector input and clicking another #parts-list row commits the edit AND selects the clicked row on the FIRST click!
    await showWorkshopTask(page, 'parts');
    await page.fill('#inp-part-name', 'Renamed Part 0');
    await page.locator('#parts-list .list-item[data-part-idx="1"]').click();
    const afterBlurClick = await page.evaluate(() => ({
      selected: document.querySelector('#parts-list .list-item.selected')?.getAttribute('data-part-idx'),
      row0Text: document.querySelector('#parts-list .list-item[data-part-idx="0"]')?.textContent || ''
    }));
    assert.equal(afterBlurClick.selected, '1', 'Clicking another #parts-list row while an Inspector field is dirty must select it on the FIRST click');
    assert.ok(afterBlurClick.row0Text.includes('Renamed Part 0'), 'Blur-triggered Inspector edit must commit cleanly before switching selection');

    // Verify Gate 1 Isotope Selector workflow when defining a new part AND editing in the Inspector!
    await chooseWorkshopOption(page, '#sel-add-mat', 'UO2');
    await chooseWorkshopOption(page, '#sel-add-isotope', 'U-235');
    await page.click('#shape-palette button[data-add-shape="Cylinder"]');
    const addedIsoCheck = await page.evaluate(() => {
      const asm = window.__ulgWorkshop.getAssembly();
      const last = asm.parts[asm.parts.length - 1];
      return {
        material: last?.material,
        isotope: last?.isotope,
        selIsoVal: document.getElementById('sel-part-isotope')?.value,
        readout: document.getElementById('mat-physics-readout')?.textContent || '',
        badge: document.querySelector('#parts-list .list-item.selected .badge')?.textContent || ''
      };
    });
    assert.equal(addedIsoCheck.material, 'UO2');
    assert.equal(addedIsoCheck.isotope, 'U-235');
    assert.equal(addedIsoCheck.selIsoVal, 'U-235');
    assert.ok(addedIsoCheck.readout.includes('U-235') && addedIsoCheck.readout.includes('Fissile'), `Readout must show U-235 Fissile closure: ${addedIsoCheck.readout}`);
    assert.ok(addedIsoCheck.badge.includes('U-235'), `Parts badge must show U-235: ${addedIsoCheck.badge}`);
    await chooseWorkshopOption(page, '#sel-part-isotope', 'U-238');
    const switchedIsoCheck = await page.evaluate(() => {
      const asm = window.__ulgWorkshop.getAssembly();
      const last = asm.parts[asm.parts.length - 1];
      return {
        isotope: last?.isotope,
        readout: document.getElementById('mat-physics-readout')?.textContent || ''
      };
    });
    assert.equal(switchedIsoCheck.isotope, 'U-238');
    assert.ok(switchedIsoCheck.readout.includes('U-238') && switchedIsoCheck.readout.includes('Fertile'), `Readout must switch to U-238 Fertile: ${switchedIsoCheck.readout}`);
    await chooseWorkshopOption(page, '#sel-part-mat', 'Cu');
    const clearedIsoCheck = await page.evaluate(() => {
      const asm = window.__ulgWorkshop.getAssembly();
      return asm.parts[asm.parts.length - 1]?.isotope ?? null;
    });
    assert.equal(clearedIsoCheck, null, 'Switching material to Cu must clear foreign U-238 isotope cleanly');
    // Reload clean preset for simulation animation & theme checks
    await chooseWorkshopOption(page, '#sel-preset', 'electric-motor-cart');
    await page.click('#btn-load-preset');
    await page.click('#btn-mode-sim');
    await page.waitForTimeout(250);
    // Test Space hotkey pause -> Step button advance!
    await page.locator('#ws-canvas').click({ position: { x: 20, y: 20 } });
    await page.keyboard.press('Space');
    const pausedAfterSpace = await page.evaluate(() => window.__ulgWorkshop.isPlaying());
    assert.equal(pausedAfterSpace, false, 'Space key must pause live simulation even while stepping');
    const tBeforeStep = await page.evaluate(() => window.__ulgWorkshop.getTelemetry()?.simTimeS || 0);
    await page.click('#btn-sim-step');
    await page.waitForFunction(
      (prevT) => (window.__ulgWorkshop.getTelemetry()?.simTimeS || 0) > prevT,
      tBeforeStep,
      { timeout: 5_000 }
    );
    const tAfterStep = await page.evaluate(() => window.__ulgWorkshop.getTelemetry()?.simTimeS || 0);
    assert.ok(tAfterStep > tBeforeStep, `Clicking #btn-sim-step must advance simTimeS (${tBeforeStep} -> ${tAfterStep})`);

    // Visible canvas animation check
    const uiCheck = await page.evaluate(async () => {
      const tel0 = await window.__ulgWorkshop.stepOnce(4);
      const png0 = window.__ulgWorkshop.capturePng();
      const tel1 = await window.__ulgWorkshop.stepOnce(18);
      const png1 = window.__ulgWorkshop.capturePng();
      return {
        simTime0: tel0?.simTimeS || 0,
        simTime1: tel1?.simTimeS || 0,
        pngChanged: png0 !== png1 && png0.length > 2000 && png1.length > 2000
      };
    });
    assert.ok(uiCheck.simTime1 > uiCheck.simTime0, 'Live workshop.html must advance simulation clock');
    assert.equal(uiCheck.pngChanged, true, 'Live workshop.html canvas must visibly render and animate');

    const saveShot = async (name) => {
      if (!SHOT_DIR) return;
      fs.mkdirSync(SHOT_DIR, { recursive: true });
      const dataUrl = await page.evaluate(() => window.__ulgWorkshop?.capturePng?.() || '');
      if (dataUrl.startsWith('data:image/png;base64,')) {
        fs.writeFileSync(path.join(SHOT_DIR, `${name}-canvas.png`), Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64'));
      }
      await page.screenshot({ path: path.join(SHOT_DIR, `${name}-page.png`) });
    };

    if (SHOT_DIR) await saveShot('workshop-cart-dark');

    // Unconditional Paper Light toggle + ExoWebTUI postMessage theme sync check!
    await page.evaluate(() => window.__ulgWorkshop.setTheme('paper-light'));
    await page.waitForTimeout(150);
    const lightState = await page.evaluate(() => ({
      mode: document.documentElement.getAttribute('data-ulg-theme-mode'),
      canvasLight: window.__ulgWorkshop.isLightTheme()
    }));
    assert.equal(lightState.mode, 'light', 'Theme toggle must activate light mode');
    assert.equal(lightState.canvasLight, true, 'WebGPU canvas must track light mode live');
    if (SHOT_DIR) await saveShot('workshop-cart-light');

    // Simulate ExoWebTUI desktop postMessage switching back to dark Section 9 theme!
    await page.evaluate(() => {
      window.postMessage({
        type: 'ulg-exowebtui-theme',
        theme: {
          id: 'section9',
          isLight: false,
          background: [7, 13, 20],
          surface: [12, 22, 34],
          surfaceStrong: [19, 34, 52],
          accent: [86, 240, 184],
          text: [226, 246, 240],
          muted: [132, 168, 160],
          danger: [255, 107, 125]
        }
      }, '*');
    });
    await page.waitForTimeout(150);
    const darkSynced = await page.evaluate(() => ({
      mode: document.documentElement.getAttribute('data-ulg-theme-mode'),
      canvasLight: window.__ulgWorkshop.isLightTheme()
    }));
    assert.equal(darkSynced.mode, 'dark', 'ExoWebTUI postMessage must switch theme back to dark');
    assert.equal(darkSynced.canvasLight, false, 'WebGPU canvas must track ExoWebTUI postMessage theme live');

    if (SHOT_DIR) {
      await page.evaluate(async () => {
        window.__ulgWorkshop.loadPreset('fission-reactor-turbine');
        window.__ulgWorkshop.setMode('simulate');
        await window.__ulgWorkshop.stepOnce(14);
      });
      await page.waitForTimeout(150);
      await saveShot('workshop-fission-dark');
      await page.evaluate(async () => {
        window.__ulgWorkshop.loadPreset('fusion-tokamak');
        window.__ulgWorkshop.setMode('simulate');
        await window.__ulgWorkshop.stepOnce(14);
      });
      await page.waitForTimeout(150);
      await saveShot('workshop-tokamak-dark');
      await page.evaluate(async () => {
        window.__ulgWorkshop.loadPreset('gear-bearing-bench');
        window.__ulgWorkshop.setMode('simulate');
        await window.__ulgWorkshop.stepOnce(14);
      });
      await page.waitForTimeout(150);
      await saveShot('workshop-gears-dark');
      await page.evaluate(async () => {
        window.__ulgWorkshop.loadPreset('two-stroke-engine');
        window.__ulgWorkshop.setMode('simulate');
        await window.__ulgWorkshop.stepOnce(14);
      });
      await page.waitForTimeout(150);
      await saveShot('workshop-ic2-dark');
      await page.evaluate(async () => {
        window.__ulgWorkshop.loadPreset('diesel-engine');
        window.__ulgWorkshop.setMode('simulate');
        await window.__ulgWorkshop.stepOnce(14);
      });
      await page.waitForTimeout(150);
      await saveShot('workshop-diesel-dark');
    }

    // Mobile 390x844 check IN SIMULATE MODE (zero horizontal overflow, zero clipped header buttons, working drawer open/close!)
    await page.evaluate(() => { window.__ulgWorkshop.setMode('simulate'); });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(250);
    const mobileLayout = await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('header .btn, header .mode-tab'))
        .filter((n) => !n.classList.contains('hidden') && n.offsetParent !== null);
      const maxBtnRight = btns.reduce((acc, n) => Math.max(acc, n.getBoundingClientRect().right), 0);
      return {
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        maxBtnRight
      };
    });
    assert.ok(
      mobileLayout.scrollW <= mobileLayout.clientW + 2,
      `Mobile 390x844 Simulate-mode overflow: scrollWidth=${mobileLayout.scrollW} > clientWidth=${mobileLayout.clientW}`
    );
    assert.ok(
      mobileLayout.maxBtnRight <= 391,
      `Mobile 390x844 header button clipped past viewport right edge: maxRight=${mobileLayout.maxBtnRight}`
    );
    // Narrow 320x640 check: header h1 ellipsis & mode-tabs must stay completely unclipped!
    await page.setViewportSize({ width: 320, height: 640 });
    await page.waitForTimeout(150);
    const narrow320 = await page.evaluate(() => {
      const hdrActions = document.querySelector('.hdr-actions')?.getBoundingClientRect();
      const modeTabs = document.querySelector('.mode-tabs')?.getBoundingClientRect();
      return {
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        tabsRight: modeTabs?.right || 0,
        actionsRight: hdrActions?.right || 0
      };
    });
    assert.ok(narrow320.scrollW <= narrow320.clientW + 2, `320px overflow: ${narrow320.scrollW} > ${narrow320.clientW}`);
    assert.ok(
      narrow320.tabsRight <= narrow320.actionsRight + 1 && narrow320.tabsRight <= 320,
      `320px mode-tabs clipped past .hdr-actions/viewport: tabsRight=${narrow320.tabsRight}, actionsRight=${narrow320.actionsRight}`
    );
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(100);
    // Test mobile drawer open & close via real clicks!
    await page.click('#left-nav-parts');
    await page.waitForTimeout(100);
    const leftOpened = await page.evaluate(() => document.getElementById('panel-left').classList.contains('mobile-open')
      && !document.getElementById('mobile-backdrop').hidden);
    assert.equal(leftOpened, true, 'Mobile Parts drawer + backdrop must open');
    await page.click('#btn-close-left');
    await page.waitForTimeout(100);
    const leftClosed = await page.evaluate(() => !document.getElementById('panel-left').classList.contains('mobile-open')
      && document.getElementById('mobile-backdrop').hidden);
    assert.equal(leftClosed, true, 'Mobile Parts drawer close × button must dismiss drawer + backdrop');
    if (SHOT_DIR) {
      await saveShot('workshop-mobile-390x844');
    }

    assert.equal(pageErrors.length, 0, `Page errors on workshop.html: ${pageErrors.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors on workshop.html: ${consoleErrors.join('; ')}`);
    await ctx.close();
  } finally {
    await browser.close();
  }
});

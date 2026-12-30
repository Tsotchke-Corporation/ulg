import assert from 'node:assert/strict';
import test from 'node:test';

// Native Headless Vulkan WebGPU End-to-End Proof for Emergent EM/MHD -> Fusion Ignition in ULG Workshop:
//   1. Cold-Start Tokamak Ohmic + Pinch Ignition (20 eV initial plasma, NOT 12 keV!) vs 40 K Quenched Coils
//   2. Macroscopic Gate-1 H@H-2 / H@H-2+H@H-3 / 6LiD Solid Fuel inside High-Current Coil (ZERO dt_plasma, ZERO X-rays)
//      + Hard Causality Controls: 0 A Coil -> 0 W, Non-Fusing H@H-1 & Fe Swap -> 0 W, Strip-All-Labels & Translation Invariance
//   3. Two-Way EM/MHD -> Compressible FVM & MLS-MPM Continuum Lorentz + Ohmic Coupling vs 0 A Control
//   4. Capsule-Scale Pure EM Pinch ICF (ZERO X-rays, 300 K Cu Pinch Coil around 1.2 mm Cryogenic H@H-2 Sphere) + H@H-1 & 0 A Controls
//   5. MagLIF Magnetized X-Ray ICF Synergy (3.5 MK Hohlraum + External Axial Coil Seed B_ext vs Unmagnetized Control)
//   6. Zero-Regression Verification on Shipped Preset 4 (fusion-tokamak) & Preset 18 (deuterium-xray-fusion)

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG Workshop Emergent EM/MHD -> Fusion: live Vulkan proofs across cold-start Tokamak, Gate-1 coil pinch, FVM/MPM EM coupling, pure-EM capsule pinch & MagLIF', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan emergent EM/MHD fusion proof',
  timeout: 360_000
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

      const {
        buildWorkshopPresets,
        stripAllCosmeticLabels
      } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
      const {
        createWorkshopMultiphysicsSessionWebGpu
      } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

      const presets = buildWorkshopPresets();
      const tokPreset = presets.find((p) => p.id === 'fusion-tokamak');
      const icfPreset = presets.find((p) => p.id === 'deuterium-xray-fusion');

      async function runMacro(asm, nSteps = 24, dtS = 1 / 60) {
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm);
        let peakFusW = 0;
        let peakB = 0;
        let peakJ = 0;
        let peakFvmT = 0;
        let peakMpmT = 0;
        let peakMpmKe = 0;
        let lastTel = null;
        try {
          for (let i = 0; i < nSteps; i += 1) {
            const doRead = (i === 0) || (i === nSteps - 1) || ((i + 1) % 4 === 0);
            lastTel = await sess.step(dtS, { readTelemetry: doRead });
            if (doRead && lastTel) {
              peakFusW = Math.max(peakFusW, Number(lastTel.fusionPowerW) || 0);
              peakB = Math.max(peakB, Number(lastTel.emPeakBT) || 0);
              peakJ = Math.max(peakJ, Number(lastTel.emPeakJ) || 0);
              peakFvmT = Math.max(peakFvmT, Number(lastTel.fvmPeakTempK) || 0);
              peakMpmT = Math.max(peakMpmT, Number(lastTel.mpm?.maxTempK) || 0);
              peakMpmKe = Math.max(peakMpmKe, Number(lastTel.mpm?.kineticEnergyJ) || 0);
            }
          }
          return {
            peakFusW,
            endFusW: Number(lastTel?.fusionPowerW) || 0,
            peakB,
            endB: Number(lastTel?.emPeakBT) || 0,
            peakJ,
            peakFvmT,
            peakMpmT,
            peakMpmKe,
            eshkolHits: Number(lastTel?.eshkolReceipt?.hits) || 0,
            nanCount: Number(lastTel?.nanEvents) || 0,
            emActiveLive: Boolean(lastTel?.emActiveLive)
          };
        } finally {
          sess.dispose();
        }
      }

      async function runIcf(asm, nSteps = 72, dtS = 1.5e-10) {
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm);
        let peakFusW = 0;
        let peakB = 0;
        let peakJ = 0;
        let peakMagJ = 0;
        let lastTel = null;
        try {
          for (let i = 0; i < nSteps; i += 1) {
            const doRead = (i === 0) || (i === nSteps - 1) || ((i + 1) % 4 === 0);
            lastTel = await sess.step(dtS, { readTelemetry: doRead });
            if (doRead && lastTel?.icfHydro) {
              const h = lastTel.icfHydro;
              peakFusW = Math.max(peakFusW, Number(h.fusionPowerW) || 0);
              peakB = Math.max(peakB, Number(h.emPeakBT) || 0);
              peakJ = Math.max(peakJ, Number(h.emPeakJ) || 0);
              peakMagJ = Math.max(peakMagJ, Number(h.magEnergyJ) || 0);
            }
          }
          const h = lastTel?.icfHydro || {};
          return {
            activeIcf: Boolean(sess.compiled.activePhysics.icfRadiationHydro),
            peakFusW: Math.max(peakFusW, Number(h.peakFusionPowerW) || 0),
            totalFusJ: Number(h.totalFusionEnergyJ) || 0,
            peakComp: Number(h.peakCompressionRatio) || 0,
            peakCoreTempK: Number(h.peakCoreTempK) || 0,
            peakB,
            peakJ,
            peakMagJ,
            eshkolHits: Number(h.eshkolReceipt?.hits ?? lastTel?.eshkolReceipt?.hits) || 0,
            nanCount: Number(h.nanCount) || 0,
            emWakeReason: lastTel?.emWakeReason || ''
          };
        } finally {
          sess.dispose();
        }
      }

      // ---- 1. Cold-Start Tokamak (tempK = 300 -> 20 eV initial plasma, NOT 12 keV!) vs Quenched Coils ----
      const tokColdStartAsm = {
        ...tokPreset,
        id: 'tok-cold-start',
        parts: tokPreset.parts.map((p) => (
          p.cavityFill === 'dt_plasma' ? { ...p, tempK: 300 } : p
        ))
      };
      const tokColdStartQuenchAsm = {
        ...tokColdStartAsm,
        id: 'tok-cold-start-quench',
        parts: tokColdStartAsm.parts.map((p) => (
          p.material === 'Nb3Sn' ? { ...p, tempK: 40 } : p
        ))
      };
      const tokColdStart = await runMacro(tokColdStartAsm, 24);
      const tokColdStartQuench = await runMacro(tokColdStartQuenchAsm, 24);

      // ---- 2. Macroscopic Gate-1 Fusion Fuels inside High-Current Coil (ZERO dt_plasma, ZERO X-rays!) ----
      const makeCoilPinchAsm = (fuelParts, coilCurrentA = 2.5e6, offset = [0, 0, 0]) => ({
        id: 'gate1-coil-pinch',
        name: 'Gate-1 Coil Pinch',
        environment: 'earth_lab',
        parts: [
          ...fuelParts.map((fp) => ({
            ...fp,
            pos: [fp.pos[0] + offset[0], fp.pos[1] + offset[1], fp.pos[2] + offset[2]]
          })),
          {
            id: 'pinch-coil-1',
            name: 'High-Current Cu Solenoid Coil',
            shape: 'Tube',
            material: 'Cu',
            pos: [offset[0], 0.55 + offset[1], offset[2]],
            scale: [0.58, 0.36, 0.58],
            innerRadiusRatio: 0.72,
            tempK: 300,
            coilCurrentA,
            isStatic: true
          }
        ]
      });

      const d2PinchAsm = makeCoilPinchAsm([
        { id: 'd2-rod', name: 'Deuterium Rod', shape: 'Cylinder', material: 'H', isotope: 'H-2', pos: [0, 0.55, 0], scale: [0.24, 0.30, 0.24], tempK: 300, isStatic: true }
      ], 2.5e6);
      const d2Pinch = await runMacro(d2PinchAsm, 24);
      const d2PinchStripped = await runMacro(stripAllCosmeticLabels(d2PinchAsm), 24);
      const d2PinchShifted = await runMacro(makeCoilPinchAsm([
        { id: 'd2-rod', name: 'Deuterium Rod', shape: 'Cylinder', material: 'H', isotope: 'H-2', pos: [0, 0.55, 0], scale: [0.24, 0.30, 0.24], tempK: 300, isStatic: true }
      ], 2.5e6, [1.5, 0, -1.2]), 24);

      // Touching H@H-2 + H@H-3 pair inside coil -> race-free diffusive D-T boost
      const dtPairPinch = await runMacro(makeCoilPinchAsm([
        { id: 'd2-half', name: 'D2 Half', shape: 'Box', material: 'H', isotope: 'H-2', pos: [-0.11, 0.55, 0], scale: [0.11, 0.28, 0.20], tempK: 300, isStatic: true },
        { id: 't2-half', name: 'T2 Half', shape: 'Box', material: 'H', isotope: 'H-3', pos: [0.11, 0.55, 0], scale: [0.11, 0.28, 0.20], tempK: 300, isStatic: true }
      ], 2.5e6), 24);

      // Gate-1 6LiD breeder salt inside coil -> D-D burn
      const li6dPinch = await runMacro(makeCoilPinchAsm([
        { id: 'li6d-rod', name: 'Li6D Rod', shape: 'Cylinder', material: 'Li6D', pos: [0, 0.55, 0], scale: [0.24, 0.30, 0.24], tempK: 300, isStatic: true }
      ], 3.0e6), 24);

      // Hard Causality Controls: 0 A Coil & Non-Fusing H@H-1 / Fe Swap
      const d2ZeroCurrent = await runMacro(makeCoilPinchAsm([
        { id: 'd2-rod', name: 'Deuterium Rod', shape: 'Cylinder', material: 'H', isotope: 'H-2', pos: [0, 0.55, 0], scale: [0.24, 0.30, 0.24], tempK: 300, isStatic: true }
      ], 0), 24);
      const h1ProtiumControl = await runMacro(makeCoilPinchAsm([
        { id: 'h1-rod', name: 'Protium Rod', shape: 'Cylinder', material: 'H', isotope: 'H-1', pos: [0, 0.55, 0], scale: [0.24, 0.30, 0.24], tempK: 300, isStatic: true }
      ], 2.5e6), 24);
      const feControl = await runMacro(makeCoilPinchAsm([
        { id: 'fe-rod', name: 'Iron Rod', shape: 'Cylinder', material: 'Fe', pos: [0, 0.55, 0], scale: [0.24, 0.30, 0.24], tempK: 300, isStatic: true }
      ], 2.5e6), 24);

      // ---- 3. Two-Way EM/MHD -> FVM & MLS-MPM Continuum Coupling ----
      const makeEmCoupledContinuumAsm = (coilCurrentA) => ({
        id: 'em-fvm-mpm-couple',
        name: 'EM FVM MPM Coupling',
        environment: 'earth_lab',
        parts: [
          { id: 'vessel', name: 'Open Air Tube', shape: 'Tube', material: 'W', pos: [0, 0.55, 0], scale: [0.46, 0.34, 0.46], innerRadiusRatio: 0.78, tempK: 300, cavityFill: 'dt_plasma', isStatic: true },
          { id: 'cu-block', name: 'Deformable Cu Block', shape: 'Box', material: 'Cu', pos: [0, 0.40, 0], scale: [0.14, 0.14, 0.14], tempK: 300, continuum: true, isStatic: false },
          { id: 'coil-drv', name: 'Drive Coil', shape: 'Tube', material: 'Cu', pos: [0, 0.55, 0], scale: [0.64, 0.38, 0.64], innerRadiusRatio: 0.76, tempK: 300, coilCurrentA, isStatic: true }
        ]
      });
      // Force FVM active via an adjacent water gauge cavity or air FVM: add a tiny H2O cup far from coil? Even simpler:
      // test FVM heating directly in a cold-start dt_plasma chamber + tiny H2O thermal bath on the side so FVM runs!
      const fvmEmOnAsm = {
        ...makeEmCoupledContinuumAsm(2.5e6),
        parts: [
          ...makeEmCoupledContinuumAsm(2.5e6).parts,
          { id: 'h2o-ref', name: 'Side H2O Cell', shape: 'Tube', material: 'Fe', pos: [0.95, 0.25, 0], scale: [0.12, 0.16, 0.12], innerRadiusRatio: 0.65, tempK: 300, cavityFill: 'h2o', isStatic: true }
        ]
      };
      const fvmEmOffAsm = {
        ...makeEmCoupledContinuumAsm(0),
        parts: [
          ...makeEmCoupledContinuumAsm(0).parts.map((p) => (p.cavityFill === 'dt_plasma' ? { ...p, cavityFill: 'none' } : p)),
          { id: 'h2o-ref', name: 'Side H2O Cell', shape: 'Tube', material: 'Fe', pos: [0.95, 0.25, 0], scale: [0.12, 0.16, 0.12], innerRadiusRatio: 0.65, tempK: 300, cavityFill: 'h2o', isStatic: true }
        ]
      };
      const emFvmMpmOn = await runMacro(fvmEmOnAsm, 18);
      const emFvmMpmOff = await runMacro(fvmEmOffAsm, 18);

      // ---- 4. Capsule-Scale Pure EM Pinch ICF (ZERO X-rays, 300 K Cu Coil around 300 K Pressurized D2 Gas-Puff!) + Controls ----
      const makePureEmCapsuleAsm = (isotope, coilCurrentA) => ({
        id: 'pure-em-capsule-pinch',
        name: 'Pure EM Capsule Pinch',
        environment: 'space_vacuum',
        workingScaleM: 0.004,
        simDtSec: 1.5e-10,
        parts: [
          { id: 'cap', name: 'Fuel Gas-Puff Sphere', shape: 'Sphere', material: 'H', isotope, pos: [0, 0, 0], scale: [0.0012, 0.0012, 0.0012], tempK: 300, continuum: true, isStatic: false },
          { id: 'coil', name: 'Cold Cu Pinch Coil', shape: 'Torus', material: 'Cu', pos: [0, 0, 0], scale: [0.0034, 0.0007, 0.0034], tempK: 300, coilCurrentA, isStatic: true }
        ]
      });
      const icfPureEmD2 = await runIcf(makePureEmCapsuleAsm('H-2', 3.5e6), 72);
      const icfPureEmH1 = await runIcf(makePureEmCapsuleAsm('H-1', 3.5e6), 72);
      const icfPureEmZero = await runIcf(makePureEmCapsuleAsm('H-2', 0), 36);

      // ---- 5. MagLIF Magnetized X-Ray ICF Synergy (Preset 18 + External Axial Seed Coil vs Unmagnetized Preset 18) ----
      const icfUnmag = await runIcf(icfPreset, 72);
      const icfMaglifAsm = {
        ...icfPreset,
        id: 'icf-maglif-seed',
        parts: [
          ...icfPreset.parts,
          { id: 'maglif-coil', name: 'External MagLIF Seed Coil', shape: 'Torus', material: 'Nb3Sn', pos: [0, 0, 0], scale: [0.0075, 0.0009, 0.0075], tempK: 4.2, coilCurrentA: 5.0e5, isStatic: true }
        ]
      };
      const icfMaglif = await runIcf(icfMaglifAsm, 72);

      // ---- 6. Shipped Preset 4 (fusion-tokamak) Normal vs Quench Zero-Regression ----
      const tokShippedCold = await runMacro(tokPreset, 16);
      const tokShippedQuench = await runMacro({
        ...tokPreset,
        parts: tokPreset.parts.map((p) => (p.material === 'Nb3Sn' ? { ...p, tempK: 40 } : p))
      }, 16);

      return {
        status: 'ok',
        gpuErrors,
        tokColdStart,
        tokColdStartQuench,
        d2Pinch,
        d2PinchStripped,
        d2PinchShifted,
        dtPairPinch,
        li6dPinch,
        d2ZeroCurrent,
        h1ProtiumControl,
        feControl,
        emFvmMpmOn,
        emFvmMpmOff,
        icfPureEmD2,
        icfPureEmH1,
        icfPureEmZero,
        icfUnmag,
        icfMaglif,
        tokShippedCold,
        tokShippedQuench
      };
    });

    console.log('[workshop-emergent-em-mhd-fusion-vulkan]', JSON.stringify(res, null, 2));

    assert.equal(res.status, 'ok', `Unexpected Vulkan status: ${res.status}`);
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join('; ')}`);
    assert.equal(res.gpuErrors.length, 0, `WebGPU validation errors: ${res.gpuErrors.join('; ')}`);

    // 1. Cold-Start Tokamak (20 eV initial plasma -> Ohmic + Pinch -> Bosch-Hale D-T ignition!)
    assert.ok(res.tokColdStart.peakFusW > 1e4, `Cold-start 20 eV Tokamak must ignite via EM/MHD Ohmic+pinch (got ${res.tokColdStart.peakFusW} W)`);
    assert.ok(res.tokColdStart.eshkolHits > 0, `Cold-start Tokamak must execute live Eshkol receipts (got ${res.tokColdStart.eshkolHits})`);
    assert.ok(
      res.tokColdStartQuench.peakFusW < res.tokColdStart.peakFusW * 0.05,
      `Quenched cold-start Tokamak must fail to ignite! active=${res.tokColdStart.peakFusW}, quenched=${res.tokColdStartQuench.peakFusW}`
    );

    // 2. Macroscopic Gate-1 H@H-2 / D+T / 6LiD Solid Fuel inside High-Current Coil (ZERO dt_plasma, ZERO X-rays!)
    assert.ok(res.d2Pinch.peakB > 1.0, `2.5 MA coil must produce strong B > 1 T (got ${res.d2Pinch.peakB})`);
    assert.ok(res.d2Pinch.peakFusW > 1e3, `Gate-1 H@H-2 inside 2.5 MA coil must emergently break down & ignite D-D fusion (got ${res.d2Pinch.peakFusW} W)`);
    assert.ok(res.d2Pinch.eshkolHits > 0, `Gate-1 H@H-2 pinch must produce Eshkol Bosch-Hale receipts (got ${res.d2Pinch.eshkolHits})`);
    assert.equal(res.d2Pinch.nanCount, 0);

    // Strip-All-Labels & off-origin translation invariance
    assert.ok(
      Math.abs(res.d2PinchStripped.peakFusW - res.d2Pinch.peakFusW) <= Math.max(1e-3, res.d2Pinch.peakFusW * 1e-4),
      `Strip-All-Labels mismatch: base=${res.d2Pinch.peakFusW}, stripped=${res.d2PinchStripped.peakFusW}`
    );
    assert.ok(
      res.d2PinchShifted.peakFusW > 1e3 && Math.abs(res.d2PinchShifted.peakFusW - res.d2Pinch.peakFusW) <= res.d2Pinch.peakFusW * 0.25,
      `Off-origin translation invariance broken: base=${res.d2Pinch.peakFusW}, shifted=${res.d2PinchShifted.peakFusW}`
    );

    // Diffusive D-T interface boost & Gate-1 6LiD D-D burn
    assert.ok(res.dtPairPinch.peakFusW > res.d2Pinch.peakFusW * 2.0, `Adjacent H@H-2 + H@H-3 D-T mixing must exceed pure D-D (${res.dtPairPinch.peakFusW} vs ${res.d2Pinch.peakFusW})`);
    assert.ok(res.li6dPinch.peakFusW > 1e2, `Gate-1 Li6D breeder salt inside 3 MA coil must ignite D-D fusion (got ${res.li6dPinch.peakFusW} W)`);

    // Hard Causality Controls: 0 A -> 0 W; non-fusing H@H-1 & Fe -> 0 W!
    assert.equal(res.d2ZeroCurrent.peakFusW, 0, `0 A coil control must produce strictly 0 W fusion (got ${res.d2ZeroCurrent.peakFusW})`);
    assert.equal(res.d2ZeroCurrent.peakB, 0, `0 A coil control must produce strictly 0 T (got ${res.d2ZeroCurrent.peakB})`);
    assert.ok(res.h1ProtiumControl.peakB > 1.0, 'H@H-1 protium control must still experience real coil B-field');
    assert.equal(res.h1ProtiumControl.peakFusW, 0, `Non-fusing H@H-1 protium must produce strictly 0 W fusion (got ${res.h1ProtiumControl.peakFusW})`);
    assert.ok(res.feControl.peakB > 1.0, 'Fe control must still experience real coil B-field');
    assert.equal(res.feControl.peakFusW, 0, `Non-fusing Fe must produce strictly 0 W fusion (got ${res.feControl.peakFusW})`);

    // 3. Two-Way EM/MHD -> FVM & MLS-MPM Coupling
    assert.ok(
      res.emFvmMpmOn.peakFvmT > res.emFvmMpmOff.peakFvmT + 1000,
      `Two-way EM->FVM coupling must heat FVM gas/plasma above 0 A control! on=${res.emFvmMpmOn.peakFvmT} K, off=${res.emFvmMpmOff.peakFvmT} K`
    );
    assert.ok(
      res.emFvmMpmOn.peakMpmT > res.emFvmMpmOff.peakMpmT + 1.0 || res.emFvmMpmOn.peakMpmKe > res.emFvmMpmOff.peakMpmKe + 1e-3,
      `Two-way EM->MPM coupling must heat or accelerate MPM conductor vs 0 A control! on=${JSON.stringify(res.emFvmMpmOn)}, off=${JSON.stringify(res.emFvmMpmOff)}`
    );

    // 4. Capsule-Scale Pure EM Pinch ICF (ZERO X-rays!) + Controls
    assert.equal(res.icfPureEmD2.activeIcf, true);
    assert.ok(res.icfPureEmD2.peakB > 50, `Pure-EM capsule pinch must produce > 50 T (got ${res.icfPureEmD2.peakB} T)`);
    assert.ok(res.icfPureEmD2.peakCoreTempK > 1e6, `Pure-EM capsule pinch must Ohmic/pinch-heat core > 1 MK (got ${res.icfPureEmD2.peakCoreTempK} K)`);
    assert.ok(res.icfPureEmD2.peakFusW > 1e3, `Pure-EM capsule pinch (0 X-rays) must ignite Bosch-Hale D-D fusion (got ${res.icfPureEmD2.peakFusW} W)`);
    assert.ok(res.icfPureEmD2.eshkolHits > 0, 'Pure-EM capsule pinch must hit live Eshkol closures');
    assert.equal(res.icfPureEmD2.nanCount, 0);
    assert.equal(res.icfPureEmH1.peakFusW, 0, `Pure-EM H@H-1 protium capsule must produce strictly 0 W fusion (got ${res.icfPureEmH1.peakFusW})`);
    assert.equal(res.icfPureEmZero.peakB, 0, `0 A capsule control must produce strictly 0 T (got ${res.icfPureEmZero.peakB})`);
    assert.equal(res.icfPureEmZero.peakFusW, 0, `0 A capsule control must produce strictly 0 W fusion (got ${res.icfPureEmZero.peakFusW})`);

    // 5. MagLIF Magnetized X-Ray ICF Synergy
    assert.ok(res.icfMaglif.peakFusW > 1e9, `MagLIF X-ray+coil ICF must ignite strongly (got ${res.icfMaglif.peakFusW} W)`);
    assert.ok(res.icfMaglif.peakMagJ > res.icfUnmag.peakMagJ, `MagLIF external seed coil must increase flux-compressed magnetic energy (${res.icfMaglif.peakMagJ} vs ${res.icfUnmag.peakMagJ})`);
    assert.equal(res.icfMaglif.nanCount, 0);
    assert.equal(res.icfUnmag.nanCount, 0);

    // 6. Zero-Regression on Shipped Preset 4 (fusion-tokamak)
    assert.ok(res.tokShippedCold.endFusW > 1e4, `Shipped fusion-tokamak must sustain > 10 kW fusion (got ${res.tokShippedCold.endFusW} W)`);
    assert.ok(
      res.tokShippedQuench.endFusW < res.tokShippedCold.endFusW * 0.1,
      `Shipped fusion-tokamak quench must collapse fusion < 10% (cold=${res.tokShippedCold.endFusW}, quench=${res.tokShippedQuench.endFusW})`
    );

    // 7. Live EM Component 3D EM Field Lines Toggle (macroscopic emBuf Tokamak + capsule ICF MHD hydroGridBuf!)
    await page.click('#tab-btn-em');
    const flInit = await page.evaluate(() => ({
      visible: !document.getElementById('card-em-sensor')?.classList.contains('hidden'),
      checked: Boolean(document.getElementById('ws-em-field-lines-toggle')?.checked),
      state: window.__ulgWorkshop.getEmFieldLinesState()
    }));
    assert.equal(flInit.visible, true, 'Clicking EM tab must reveal EM component panel');
    assert.equal(flInit.checked, false, 'EM field lines toggle must default to OFF');
    assert.equal(flInit.state.enabled, false);

    // Step fusion-tokamak and verify toggling EM field lines visibly draws live GPU B & J streamlines with 0 errors
    const tokShot = await page.evaluate(async () => {
      window.__ulgWorkshop.loadPreset('fusion-tokamak');
      window.__ulgWorkshop.setMode('simulate');
      await window.__ulgWorkshop.stepOnce(6);
      const pngOff = window.__ulgWorkshop.capturePng();
      return { pngOffLen: pngOff.length, pngOff };
    });
    await page.click('#ws-em-field-lines-toggle');
    await page.waitForTimeout(120);
    const tokOnCheck = await page.evaluate(() => ({
      state: window.__ulgWorkshop.getEmFieldLinesState(),
      hudEmText: document.getElementById('hud-em')?.textContent || '',
      tabBadge: document.getElementById('tab-em-badge')?.textContent || '',
      pngOn: window.__ulgWorkshop.capturePng()
    }));
    assert.equal(tokOnCheck.state.enabled, true, 'Checking #ws-em-field-lines-toggle must enable 3D EM field lines');
    assert.equal(tokOnCheck.state.mode, 'both');
    assert.ok(tokOnCheck.hudEmText.includes('🧲'), `HUD EM chip must indicate active field lines: ${tokOnCheck.hudEmText}`);
    assert.ok(tokOnCheck.tabBadge.includes('B+J'), `EM tab badge must show B+J indicator: ${tokOnCheck.tabBadge}`);
    assert.ok(tokOnCheck.pngOn.length > 2000 && tokOnCheck.pngOn !== tokShot.pngOff, 'Toggling 3D EM field lines ON must visibly draw live GPU streamlines on fusion-tokamak');

    // Switch vector mode to B only, then J only, and also verify capsule-scale ICF MHD field lines render cleanly!
    await page.click('#ws-em-field-lines-box button[data-em-fl-mode="b"]');
    await page.waitForTimeout(80);
    assert.equal(await page.evaluate(() => window.__ulgWorkshop.getEmFieldLinesState().mode), 'b');
    await page.click('#ws-em-field-lines-box button[data-em-fl-mode="j"]');
    await page.waitForTimeout(80);
    assert.equal(await page.evaluate(() => window.__ulgWorkshop.getEmFieldLinesState().mode), 'j');
    await page.click('#ws-em-field-lines-box button[data-em-fl-mode="both"]');

    const icfFlCheck = await page.evaluate(async () => {
      window.__ulgWorkshop.loadPreset('deuterium-xray-fusion');
      window.__ulgWorkshop.setMode('simulate');
      window.__ulgWorkshop.setEmFieldLinesState({ enabled: false, mode: 'both' });
      await window.__ulgWorkshop.stepOnce(12);
      const pngOff = window.__ulgWorkshop.capturePng();
      window.__ulgWorkshop.setEmFieldLinesState({ enabled: true, mode: 'both' });
      const pngOn = window.__ulgWorkshop.capturePng();
      return { pngOffLen: pngOff.length, pngOnLen: pngOn.length, changed: pngOn !== pngOff };
    });
    assert.ok(icfFlCheck.pngOnLen > 2000 && icfFlCheck.changed, 'Capsule-scale ICF MHD field lines must render visibly from live GPU hydroGridBuf');

    // 7B. Anti-flicker verification: paused 0-step stability (no wall-clock strobe) & live 1-step smooth EMA + AA ribbon!
    const flickerCheck = await page.evaluate(async () => {
      async function toRgba(url) {
        const img = new Image(); img.src = url;
        await new Promise((r, j) => { img.onload = r; img.onerror = j; });
        const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
        const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
        return ctx.getImageData(0, 0, c.width, c.height).data;
      }
      function meanDiff(a, b) {
        let sum = 0;
        for (let k = 0; k < a.length; k += 4) {
          sum += (Math.abs(a[k] - b[k]) + Math.abs(a[k + 1] - b[k + 1]) + Math.abs(a[k + 2] - b[k + 2])) / 3;
        }
        return sum / (a.length / 4);
      }
      function pauseSim() {
        const btn = document.getElementById('btn-sim-play');
        if (window.__ulgWorkshop.isPlaying?.() && btn) btn.click();
      }
      window.__ulgWorkshop.loadPreset('fission-reactor-turbine');
      window.__ulgWorkshop.setMode('simulate');
      pauseSim();
      window.__ulgWorkshop.setEmFieldLinesState({ enabled: true, mode: 'b' });
      await window.__ulgWorkshop.stepOnce(15);
      const fisAUrl = window.__ulgWorkshop.capturePng();
      await new Promise((r) => setTimeout(r, 700));
      const fisBUrl = window.__ulgWorkshop.capturePng();
      await window.__ulgWorkshop.stepOnce(1);
      const fisStepUrl = window.__ulgWorkshop.capturePng();

      window.__ulgWorkshop.loadPreset('electric-motor-cart');
      window.__ulgWorkshop.setMode('simulate');
      pauseSim();
      window.__ulgWorkshop.setEmFieldLinesState({ enabled: true, mode: 'b' });
      await window.__ulgWorkshop.stepOnce(20);
      const cartAUrl = window.__ulgWorkshop.capturePng();
      await new Promise((r) => setTimeout(r, 250));
      const cartBUrl = window.__ulgWorkshop.capturePng();
      await window.__ulgWorkshop.stepOnce(1);
      const cart1Url = window.__ulgWorkshop.capturePng();
      window.__ulgWorkshop.setEmFieldLinesState({ enabled: false, mode: 'b' });
      const cartOffUrl = window.__ulgWorkshop.capturePng();

      const [fisA, fisB, fisStep, cartA, cartB, cart1, cartOff] = await Promise.all([
        fisAUrl, fisBUrl, fisStepUrl, cartAUrl, cartBUrl, cart1Url, cartOffUrl
      ].map(toRgba));
      return {
        fissionPausedDiff: Number(meanDiff(fisA, fisB).toFixed(4)),
        fissionStepDiff: Number(meanDiff(fisB, fisStep).toFixed(4)),
        cartPausedDiff: Number(meanDiff(cartA, cartB).toFixed(4)),
        cartStepDiff: Number(meanDiff(cartB, cart1).toFixed(4)),
        cartVisibleDiff: Number(meanDiff(cart1, cartOff).toFixed(4))
      };
    });
    console.log('EM_FL_ANTI_FLICKER=' + JSON.stringify(flickerCheck));
    assert.ok(flickerCheck.fissionPausedDiff < 0.25, `Paused fission EM field lines must not strobe/flicker (got ${flickerCheck.fissionPausedDiff} RGB)`);
    assert.ok(flickerCheck.fissionStepDiff < 2.0, `Live 1-step fission EM field lines must remain smooth (got ${flickerCheck.fissionStepDiff} RGB)`);
    assert.ok(flickerCheck.cartPausedDiff < 0.25, `Paused cart EM field lines must not drift/flicker (got ${flickerCheck.cartPausedDiff} RGB)`);
    assert.ok(flickerCheck.cartVisibleDiff > 1.0, `EM field lines must stay visibly rendered (got ${flickerCheck.cartVisibleDiff} RGB)`);
    assert.ok(flickerCheck.cartStepDiff < 6.0, `Live 1-step EM field lines must remain smooth without voxel-snap flicker (got ${flickerCheck.cartStepDiff} RGB)`);

    assert.equal(pageErrors.length, 0, `Page errors after EM field lines toggle: ${pageErrors.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors after EM field lines toggle: ${consoleErrors.join('; ')}`);
  } finally {
    await browser.close();
  }
});

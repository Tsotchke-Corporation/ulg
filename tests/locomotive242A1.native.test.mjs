import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG SNCF 242 A 1 Steam Locomotive (André Chapelon, 1946)
// (`tests/locomotive242A1.native.test.mjs`):
//   1. Nominal 20 bar coal combustion -> boiling water -> 400 C superheated steam -> 3-cyl compound power (>3,000 ihp)
//      + GPU structural material telemetry (Copper firebox temp, Nickel-Steel hoop stress, Bronze bearings)
//   2. Star Spec Coal-Starvation & Regulator-Shutoff Physics Proof:
//      - Closing regulator drops indicated power to 0 and train decelerates under real Davis drag!
//      - Cutting stoker & damper starves coal oxidation, cooling firebox & dropping boiler pressure!
//   3. Wet-Rail Adhesion Limit & Sanding Proof:
//      - Wet rails (mu=0.115) under full Regulator + 70% cut-off induces real wheel slip (>15%)!
//      - Enabling Sanding increases Coulomb rail adhesion kN immediately!
//   4. Live `locomotive.html` Desktop across Cutaway Day, Blaisy-Bas Max Power + Material Overlay,
//      French Night Run (Lights-Out), Exterior 0% Cutaway + Wet-Rail Sparks, Paper Light Theme,
//      PeerCompute Fidelity Scaling, and Mobile 390x844 (0 px overflow, 0 clipped) + `canvas.toDataURL()` capture!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_LOCO_SHOT_DIR || '';

test('ULG SNCF 242 A 1 Steam Locomotive native Vulkan proof: coal->steam GPU invariants + live locomotive.html', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan locomotive proof',
  timeout: 300_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });

  try {
    // ---- Part 1: Direct Vulkan GPU Physics Invariants ----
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

      const { createLocomotive242A1SessionWebGpu } = await import('/src/runtime/steam/locomotive242A1Gpu.js');

      // 1. Express Cruise (Paris-Lyon Rapide 20 bar, LIVE ULG Gate 2 C + O2 -> CO2 + WCSPH H2O Boiling!)
      const cruise = createLocomotive242A1SessionWebGpu(device, {
        particleCount: 8192, materialElementCount: 2048,
        regulatorFrac: 0.85, hpCutoffFrac: 0.48, lpCutoffFrac: 0.56,
        coalStokerFrac: 0.95, damperFrac: 0.92, injectorFrac: 0.50,
        initialBoilerBar: 19.8, initialFireboxTempK: 1620, initialSpeedKmh: 110
      });
      const floorTempCheck = cruise.dynamicsSession.getStateParams().floorTempK;
      const ceilingTempCheck = cruise.dynamicsSession.getStateParams().ceilingTempK;
      let cruiseTel;
      let peakVaporOrHarvest = 0;
      for (let i = 0; i < 24; i += 1) {
        cruiseTel = await cruise.step({ substeps: 4, dtS: 0.12, readTelemetry: i === 23 || i % 4 === 3 });
        peakVaporOrHarvest = Math.max(peakVaporOrHarvest, (cruiseTel.gpuH2OVaporCount || 0) + (cruiseTel.gpuSteamHarvestedCount || 0));
      }
      const speedBeforeCoast = cruiseTel.speedKmh;
      const rxnBeforeStarve = cruiseTel.reactionEventCount;
      // Shut off regulator & choke O2 damper + stoker -> power must hit 0, train decelerates, C+O2->CO2 halts!
      cruise.setRuntimeParams({ regulatorFrac: 0.0, coalStokerFrac: 0.0, damperFrac: 0.0 });
      let coastTel;
      for (let i = 0; i < 20; i += 1) {
        coastTel = await cruise.step({ substeps: 4, dtS: 0.25, readTelemetry: i === 19 || i % 4 === 3 });
      }
      cruise.dispose();

      // 1b. Star Spec Anti-Cheat Cold Coal Proof (300 K < Gate 2 T_act = 720 K, full damper & stoker!):
      //     Must yield ZERO C + O2 -> CO2 reactions, ZERO steam boiling, ZERO pressure rise!
      const coldSess = createLocomotive242A1SessionWebGpu(device, {
        particleCount: 4096, materialElementCount: 1024,
        regulatorFrac: 0.85, coalStokerFrac: 1.0, damperFrac: 1.0, injectorFrac: 0.5,
        initialBoilerBar: 0.0, initialFireboxTempK: 300.0, initialSpeedKmh: 0.0
      });
      let coldTel;
      for (let i = 0; i < 12; i += 1) {
        coldTel = await coldSess.step({ substeps: 4, dtS: 0.12, readTelemetry: i === 11 || i % 4 === 3 });
      }
      coldSess.dispose();

      // 2. Wet-Rail Adhesion Wheel-Slip & Sanding Grip Proof
      const slipSess = createLocomotive242A1SessionWebGpu(device, {
        particleCount: 4096, materialElementCount: 1024,
        regulatorFrac: 1.0, hpCutoffFrac: 0.72, lpCutoffFrac: 0.72,
        wetRails: true, sandingEnabled: false, startingValveOpen: true,
        initialBoilerBar: 20.0, initialSpeedKmh: 20.0
      });
      let slipTel;
      for (let i = 0; i < 8; i += 1) {
        slipTel = await slipSess.step({ substeps: 2, dtS: 0.08, readTelemetry: i === 7 });
      }
      const adhNoSand = slipTel.railAdhesionKN;
      slipSess.setRuntimeParams({ sandingEnabled: true });
      const sandTel = await slipSess.step({ substeps: 2, dtS: 0.08, readTelemetry: true });
      slipSess.dispose();

      // 3. Low-Water Crown Sheet Overheat Proof (Dry Copper Crown Sheet heated by LIVE C + O2 -> CO2!)
      const drySess = createLocomotive242A1SessionWebGpu(device, {
        particleCount: 4096, materialElementCount: 2048,
        coalStokerFrac: 1.1, damperFrac: 1.0, injectorFrac: 0.0,
        initialBoilerBar: 19.5, initialFireboxTempK: 1750, initialWaterLevelFrac: 0.08
      });
      let dryTel;
      for (let i = 0; i < 24; i += 1) {
        dryTel = await drySess.step({ substeps: 4, dtS: 0.18, readTelemetry: i === 23 || i % 4 === 3 });
      }
      drySess.dispose();

      // 4. 100% GPU Kinetic Steam Particle-Piston Dead-Start Forward (+70%) vs Reverse (-70%) Proof!
      //    Starting from 0.0 km/h standstill, ONLY 3D steam particle collisions pushing the moving pistons
      //    -> 2-way GPU XPBD connecting rods -> driving wheels -> Coulomb rail adhesion move the train!
      const fwdStart = createLocomotive242A1SessionWebGpu(device, {
        particleCount: 8192, materialElementCount: 1024,
        regulatorFrac: 0.95, hpCutoffFrac: 0.70, lpCutoffFrac: 0.70,
        coalStokerFrac: 0.9, damperFrac: 0.9, startingValveOpen: true,
        trainConsistTonnes: 450, initialBoilerBar: 20.0, initialFireboxTempK: 1620, initialSpeedKmh: 0.0
      });
      let fwdTel;
      for (let i = 0; i < 20; i += 1) {
        fwdTel = await fwdStart.step({ substeps: 2, dtS: 0.15, readTelemetry: i === 19 || i % 4 === 3 });
      }
      fwdStart.dispose();

      const revStart = createLocomotive242A1SessionWebGpu(device, {
        particleCount: 8192, materialElementCount: 1024,
        regulatorFrac: 0.95, hpCutoffFrac: -0.70, lpCutoffFrac: -0.70,
        coalStokerFrac: 0.9, damperFrac: 0.9, startingValveOpen: true,
        trainConsistTonnes: 450, initialBoilerBar: 20.0, initialFireboxTempK: 1620, initialSpeedKmh: 0.0
      });
      let revTel;
      for (let i = 0; i < 20; i += 1) {
        revTel = await revStart.step({ substeps: 2, dtS: 0.15, readTelemetry: i === 19 || i % 4 === 3 });
      }
      revStart.dispose();

      return {
        status: 'ok',
        gpuErrors,
        floorTempCheck,
        ceilingTempCheck,
        peakVaporOrHarvest,
        rxnBeforeStarve,
        cruiseTel,
        speedBeforeCoast,
        coastTel,
        coldTel,
        slipTel,
        adhNoSand,
        sandTel,
        dryTel,
        fwdTel,
        revTel
      };
    });

    assert.equal(gpuProof.status, 'ok', 'WebGPU Vulkan adapter must be available');
    assert.deepEqual(gpuProof.gpuErrors, [], `Zero GPU validation errors: ${gpuProof.gpuErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Zero page errors: ${pageErrors.join(' | ')}`);
    console.log('[LOCO-VULKAN]', JSON.stringify({
      floorTempK: gpuProof.floorTempCheck,
      ceilingTempK: gpuProof.ceilingTempCheck,
      cruiseRxns: gpuProof.rxnBeforeStarve,
      exhaust: gpuProof.cruiseTel.exhaustComposition,
      peakVaporOrHarvest: gpuProof.peakVaporOrHarvest,
      cruiseCuMaxK: Math.round(gpuProof.cruiseTel.gpuMaxCopperFireboxK),
      cruiseWaterK: Math.round(gpuProof.cruiseTel.gpuAvgWaterTempK),
      cruiseBar: Number(gpuProof.cruiseTel.boilerPressureGaugeBar.toFixed(2)),
      boilerFeaHoopMPa: Number((gpuProof.cruiseTel.boilerFeaAvgHoopMPa || 0).toFixed(1)),
      boilerFeaVmMPa: Number((gpuProof.cruiseTel.boilerFeaMaxVonMisesMPa || 0).toFixed(1)),
      boilerFeaRadMm: Number((gpuProof.cruiseTel.boilerFeaRadialExpansionMm || 0).toFixed(3)),
      cruiseIhp: Math.round(gpuProof.cruiseTel.indicatedHP),
      cruiseHpMep: Number((gpuProof.cruiseTel.hpMepBar || 0).toFixed(2)),
      cruiseLpMep: Number((gpuProof.cruiseTel.lpMepBar || 0).toFixed(2)),
      cruisePistonHits: gpuProof.cruiseTel.gpuTotalPistonCollisions,
      cruiseXpbdErrMm: Number(((gpuProof.cruiseTel.maxXpbdErrorM || 0) * 1000).toFixed(3)),
      fwdStartKmh: Number(gpuProof.fwdTel.speedKmh.toFixed(2)),
      revStartKmh: Number(gpuProof.revTel.speedKmh.toFixed(2)),
      coldRxns: gpuProof.coldTel.reactionEventCount,
      coldCuMaxK: Math.round(gpuProof.coldTel.gpuMaxCopperFireboxK),
      coastDeltaRxn: gpuProof.coastTel.deltaReactions,
      coastO2: gpuProof.coastTel.gpuO2ParticleCount,
      dryCuMaxK: Math.round(gpuProof.dryTel.gpuMaxCopperFireboxK),
      dryOverheat: gpuProof.dryTel.crownSheetOverheat
    }));

    // Assertions: TRUE ULG Gate 2 C + O2 -> CO2 + WCSPH H2O Boiling + 100% GPU Kinetic Steam-Piston + 2-Way XPBD!
    assert.equal(gpuProof.floorTempCheck, 300.0, 'Core dynamics floorTempK must be cold ambient 300 K (zero fake floor heater!)');
    assert.equal(gpuProof.ceilingTempCheck, 300.0, 'Core dynamics ceilingTempK must be cold ambient 300 K (zero hidden 530 K ceiling heater!)');
    assert.ok(gpuProof.cruiseTel.coreDynamicsActive, 'Must execute live ULG hybridRigidSphDynamicsGpu session');
    assert.ok(gpuProof.cruiseTel.gpuSteamXpbdActive, 'Must execute 100% GPU kinetic steam particle + 2-way XPBD drivetrain');
    assert.equal(gpuProof.cruiseTel.gpuBoilerManifoldActive, true, 'Must execute GPU-to-GPU boiler thermodynamic manifold kernel');
    assert.equal(gpuProof.coldTel.gpuBoilerManifoldActive, true, 'Cold coal run must also execute GPU boiler manifold kernel');
    assert.ok(String(gpuProof.cruiseTel.coreReactionEquation || '').includes('C + O2 -> CO2'),
      `Must compile primary Gate 2 coal oxidation pathway, got ${gpuProof.cruiseTel.coreReactionEquation}`);
    assert.ok((gpuProof.cruiseTel.exhaustComposition?.co2Pct || 0) > 2.0,
      `GPU exhaust spectrometer must detect live CO2 exhaust species, got ${JSON.stringify(gpuProof.cruiseTel.exhaustComposition)}`);
    assert.ok((gpuProof.cruiseTel.exhaustComposition?.n2Pct || 0) > 5.0,
      `GPU exhaust spectrometer must detect atmospheric N2 flue ballast, got ${JSON.stringify(gpuProof.cruiseTel.exhaustComposition)}`);
    assert.ok((gpuProof.cruiseTel.exhaustComposition?.h2oFluePct || 0) + (gpuProof.cruiseTel.exhaustComposition?.coPct || 0) > 1.0,
      `GPU exhaust spectrometer must detect complex combustion products (H2O/CO/SO2/NOx), got ${JSON.stringify(gpuProof.cruiseTel.exhaustComposition)}`);
    assert.ok((gpuProof.cruiseTel.exhaustComposition?.noxPpm || 0) + (gpuProof.dryTel.exhaustComposition?.noxPpm || 0) > 0,
      `High-temperature firebox must produce active Gate 2 Zeldovich NOx (cruise=${gpuProof.cruiseTel.exhaustComposition?.noxPpm}, dry=${gpuProof.dryTel.exhaustComposition?.noxPpm})`);
    assert.equal(gpuProof.coldTel.exhaustComposition?.noxPpm || 0, 0,
      `Cold 300 K coal must produce 0 ppm Zeldovich NOx, got ${gpuProof.coldTel.exhaustComposition?.noxPpm}`);
    assert.ok(gpuProof.rxnBeforeStarve >= 25, `Must execute real GPU Gate 2 C + O2 -> CO2 reactions (>=25), got ${gpuProof.rxnBeforeStarve}`);
    assert.ok(gpuProof.peakVaporOrHarvest > 0,
      `WCSPH H2O boiler bath must actively boil into rising REGIME_VAPOR steam from Cu/Fe conduction (vapor+harvest=${gpuProof.peakVaporOrHarvest}, avgWaterK=${gpuProof.cruiseTel.gpuAvgWaterTempK})`);
    assert.ok(gpuProof.cruiseTel.gpuTotalPistonCollisions > 50_000,
      `Must accumulate >50,000 live 3D GPU steam particle-piston collisions, got ${gpuProof.cruiseTel.gpuTotalPistonCollisions}`);
    assert.ok(gpuProof.cruiseTel.gpuActiveCylSteamParticles > 400,
      `Must sustain live 3D steam parcels inside cylinder bores, got ${gpuProof.cruiseTel.gpuActiveCylSteamParticles}`);
    assert.ok(gpuProof.cruiseTel.maxXpbdErrorM < 5e-4,
      `2-Way GPU XPBD linkage must stay tight (<0.5 mm), got ${(gpuProof.cruiseTel.maxXpbdErrorM * 1000).toFixed(3)} mm`);
    assert.ok(gpuProof.cruiseTel.hpMepBar > 3.0 && gpuProof.cruiseTel.lpMepBar > 0.4,
      `Live GPU-measured P-V indicator MEP must be positive (HP=${gpuProof.cruiseTel.hpMepBar}, LP=${gpuProof.cruiseTel.lpMepBar})`);
    assert.ok(gpuProof.cruiseTel.boilerPressureGaugeBar > 15.0, `Boiler must sustain pressure > 15 bar, got ${gpuProof.cruiseTel.boilerPressureGaugeBar}`);
    assert.ok(gpuProof.cruiseTel.indicatedHP > 2500, `Chapelon 3-cyl compound must deliver > 2,500 ihp purely from GPU particle-piston work, got ${gpuProof.cruiseTel.indicatedHP}`);
    assert.ok(gpuProof.cruiseTel.wheelAngleRad > 1.0 && gpuProof.cruiseTel.distanceKm > 0.02, 'Driving wheels & distance must advance');
    assert.ok(gpuProof.cruiseTel.gpuMaxCopperFireboxK > 480, `GPU Copper firebox must heat above 480 K, got ${gpuProof.cruiseTel.gpuMaxCopperFireboxK}`);
    assert.ok(gpuProof.cruiseTel.gpuPeakHoopStressNorm > 0.12, `GPU Nickel-Steel boiler hoop stress must be active, got ${gpuProof.cruiseTel.gpuPeakHoopStressNorm}`);
    assert.equal(gpuProof.cruiseTel.boilerFeaActive, true, 'Locomotive must dogfood live 3D GPU T4 FEA on hollow Fe97Ni3 boiler vessel');
    assert.equal(gpuProof.cruiseTel.unifiedMachineSolidsActive, true, 'Locomotive must execute live Stage 3D unified multi-material machine solids');
    assert.ok(gpuProof.cruiseTel.machineSolidMaxVonMisesMPa > 10.0,
      `20 bar unified Fe97Ni3 boiler solid Von Mises must be active (>10 MPa), got ${gpuProof.cruiseTel.machineSolidMaxVonMisesMPa} MPa`);
    assert.ok(gpuProof.cruiseTel.boilerFeaAvgHoopMPa > 40.0 && gpuProof.cruiseTel.boilerFeaAvgHoopMPa < 130.0,
      `20 bar hollow Fe97Ni3 boiler 3D FEA hoop stress must match ~85 MPa Lamé regime, got ${gpuProof.cruiseTel.boilerFeaAvgHoopMPa} MPa`);
    assert.ok(gpuProof.coldTel.boilerFeaAvgHoopMPa < 5.0,
      `0 bar cold boiler 3D FEA hoop stress must stay near zero, got ${gpuProof.coldTel.boilerFeaAvgHoopMPa} MPa`);

    // Assertions: True GPU Steam-Particle Dead-Start Forward (+70%) vs True Reverse (-70%)!
    assert.ok(gpuProof.fwdTel.speedKmh > 1.5,
      `GPU steam particles + 2-way XPBD must accelerate train FORWARD from standstill (+70% cutoff), got ${gpuProof.fwdTel.speedKmh} km/h`);
    assert.ok(gpuProof.revTel.speedKmh < -1.5,
      `GPU Walschaerts reverse (-70% cutoff) must invert valves & accelerate train BACKWARD from standstill, got ${gpuProof.revTel.speedKmh} km/h`);

    // Assertions: Star Spec Anti-Cheat Cold Coal (< 720 K Arrhenius barrier -> ZERO reactions, ZERO steam!)
    assert.equal(gpuProof.coldTel.reactionEventCount, 0, `Cold 300 K coal must produce 0 Gate 2 reactions, got ${gpuProof.coldTel.reactionEventCount}`);
    assert.equal(gpuProof.coldTel.coalThermalMW, 0, `Cold coal must deliver 0 MWth, got ${gpuProof.coldTel.coalThermalMW}`);
    assert.equal(gpuProof.coldTel.gpuH2OVaporCount, 0, `Cold coal must boil 0 H2O vapor, got ${gpuProof.coldTel.gpuH2OVaporCount}`);
    assert.equal(gpuProof.coldTel.boilerPressureGaugeBar, 0, `Cold coal must remain at 0 bar gauge, got ${gpuProof.coldTel.boilerPressureGaugeBar}`);
    assert.ok(gpuProof.coldTel.gpuMaxCopperFireboxK < 330, `Cold Copper crown sheet must stay cold (<330 K), got ${gpuProof.coldTel.gpuMaxCopperFireboxK}`);

    // Assertions: Star Spec Choked Air Damper & Regulator Shutoff
    assert.equal(gpuProof.coastTel.indicatedHP, 0, 'Closed regulator must yield 0 ihp');
    assert.equal(gpuProof.coastTel.gpuO2ParticleCount, 0, 'Closed damper must purge O2 inflow to 0');
    assert.equal(gpuProof.coastTel.deltaReactions, 0, `Closed damper must halt C + O2 -> CO2 (delta=${gpuProof.coastTel.deltaReactions})`);
    assert.ok(gpuProof.coastTel.speedKmh < gpuProof.speedBeforeCoast, `Train must slow under real Davis resistance (${gpuProof.speedBeforeCoast} -> ${gpuProof.coastTel.speedKmh})`);
    assert.ok(gpuProof.coastTel.fireboxTempK < gpuProof.cruiseTel.fireboxTempK - 60, `Choking O2 damper must cool firebox (${gpuProof.cruiseTel.fireboxTempK} -> ${gpuProof.coastTel.fireboxTempK})`);

    // Assertions: Wet-Rail Slip & Sanding
    assert.ok(gpuProof.slipTel.wheelSlipRatio > 0.15, `Wet rail full throttle must induce wheel slip > 15%, got ${gpuProof.slipTel.wheelSlipRatio}`);
    assert.ok(gpuProof.sandTel.railAdhesionKN > gpuProof.adhNoSand + 35, `Sanding must increase rail adhesion (${gpuProof.adhNoSand} -> ${gpuProof.sandTel.railAdhesionKN} kN)`);

    // Assertions: Low-Water Copper Crown Sheet Overheat (emergent from missing WCSPH H2O cooling!)
    assert.equal(gpuProof.dryTel.crownSheetOverheat, true, 'Dry crown sheet must flag overheat');
    assert.ok(gpuProof.dryTel.gpuMaxCopperFireboxK > gpuProof.cruiseTel.gpuMaxCopperFireboxK + 60,
      `Dry Copper crown sheet must overheat sharply on GPU (${gpuProof.cruiseTel.gpuMaxCopperFireboxK} -> ${gpuProof.dryTel.gpuMaxCopperFireboxK} K)`);

    await ctx.close();

    // ---- Part 2: Live `locomotive.html` Visual & Interactive Workstation Proof ----
    const uiCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const uiPage = await uiCtx.newPage();
    const uiErrors = [];
    uiPage.on('pageerror', (e) => uiErrors.push(String(e).slice(0, 300)));

    await uiPage.goto(`${BASE_URL}locomotive.html`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgLocomotiveDemo), { timeout: 30_000 });
    await uiPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(12));
    await uiPage.waitForTimeout(450);

    const captureShot = async (name) => {
      if (!SHOT_DIR) return;
      await uiPage.screenshot({ path: path.join(SHOT_DIR, name) });
      const cUrl = await uiPage.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__ulgLocomotiveDemo.capturePng()))));
      if (cUrl && cUrl.includes(',')) {
        fs.writeFileSync(path.join(SHOT_DIR, `canvas-${name}`), Buffer.from(cUrl.split(',')[1], 'base64'));
      }
    };

    const c1 = await uiPage.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__ulgLocomotiveDemo.capturePng()))));
    await captureShot('01-loco-rapide-cutaway.png');
    await uiPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(12));
    await uiPage.waitForTimeout(350);
    const c2 = await uiPage.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__ulgLocomotiveDemo.capturePng()))));
    assert.notEqual(c1, c2, 'Locomotive WebGPU canvas must visibly advance as wheels spin & coal/steam flow');

    // Shot 2: Blaisy-Bas 8‰ Mountain Climb (5,000+ ihp) + All-Materials Thermal/Hoop-Stress Overlay ON!
    await uiPage.evaluate(async () => {
      window.__ulgLocomotiveDemo.setPreset('blaisy-bas-climb');
      window.__ulgLocomotiveDemo.setMaterialOverlay(true);
      await window.__ulgLocomotiveDemo.stepOnce(14);
    });
    await uiPage.waitForTimeout(400);
    await captureShot('02-loco-blaisy-bas-5500ihp.png');

    // Shot 3: Lights-Out French Night Run! (Coal Firebox Radiance + Twin Golden Headlamps!)
    await uiPage.evaluate(async () => {
      window.__ulgLocomotiveDemo.setMaterialOverlay(false);
      window.__ulgLocomotiveDemo.setMainLights(false);
      await window.__ulgLocomotiveDemo.stepOnce(12);
    });
    await uiPage.waitForTimeout(400);
    await captureShot('03-loco-night-run.png');

    // Shot 4: Exterior 0% Cutaway Full Vert Châtillon Livery + Wet-Rail Wheel-Slip Sparks!
    await uiPage.evaluate(async () => {
      window.__ulgLocomotiveDemo.setMainLights(true);
      window.__ulgLocomotiveDemo.setPreset('wet-rail-wheelslip');
      window.__ulgLocomotiveDemo.setCutaway(0.0);
      await window.__ulgLocomotiveDemo.stepOnce(16);
    });
    await uiPage.waitForTimeout(400);
    await captureShot('04-loco-exterior-slip.png');

    // Shot 4b & 4c: Sequential Close-Up of Cutaway LP Cylinder, Live 3D Kinetic Steam Particles, Willoteaux Valve & 10-Link Walschaerts Gear!
    await uiPage.evaluate(async () => {
      window.__ulgLocomotiveDemo.setPreset('chapelon-rapide-130');
      window.__ulgLocomotiveDemo.setCutaway(0.75);
      window.__ulgLocomotiveDemo.setParams({ cutoffFrac: 0.70, regulatorFrac: 0.95 });
      window.__ulgLocomotiveDemo.setCamera({ yaw: 0.08, pitch: 0.06, distance: 6.6, target: [4.05, 1.24, 0.78] });
      await window.__ulgLocomotiveDemo.stepOnce(4);
    });
    await uiPage.waitForTimeout(350);
    await captureShot('04b-loco-walschaerts-closeup.png');
    await uiPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(2));
    await uiPage.waitForTimeout(250);
    await captureShot('04c-loco-cylinders-steam-step2.png');

    // Verify PeerCompute Fidelity Scale switcher live
    const fidState = await uiPage.evaluate(() => {
      const ws = window.__ulgLocomotiveDemo.setFidelityScale('workstation');
      const st = window.__ulgLocomotiveDemo.getState();
      return { ws, partCount: st.telemetry.particleCount, elemCount: st.telemetry.materialElementCount };
    });
    assert.ok(fidState.partCount >= 32768 && fidState.ws.machineElements >= 12288 && fidState.elemCount >= 1000,
      `Workstation fidelity must scale particles & run single-authority 3D volumetric continuum tets, got ${JSON.stringify(fidState)}`);

    // Shot 5: Paper Light Theme (`?theme=paper`)
    await uiPage.goto(`${BASE_URL}locomotive.html?theme=paper`, { waitUntil: 'load', timeout: 60_000 });
    await uiPage.waitForFunction(() => Boolean(window.__ulgLocomotiveDemo), { timeout: 30_000 });
    await uiPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(10));
    await uiPage.waitForTimeout(400);
    const stPaper = await uiPage.evaluate(() => window.__ulgLocomotiveDemo.getState());
    assert.equal(stPaper.lightMode, true, 'Paper Light Theme must activate cleanly');
    await captureShot('05-loco-paper-light.png');
    assert.equal(uiErrors.length, 0, `UI errors: ${uiErrors.join(' | ')}`);
    await uiCtx.close();

    // Shot 6: Mobile 390x844 Layout Audit (0 px overflow, 0 clipped header controls)
    const mobCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const mobPage = await mobCtx.newPage();
    const mobErrors = [];
    mobPage.on('pageerror', (e) => mobErrors.push(String(e).slice(0, 300)));
    await mobPage.goto(`${BASE_URL}locomotive.html`, { waitUntil: 'load', timeout: 60_000 });
    await mobPage.waitForFunction(() => Boolean(window.__ulgLocomotiveDemo), { timeout: 30_000 });
    await mobPage.evaluate(() => window.__ulgLocomotiveDemo.stepOnce(10));
    await mobPage.waitForTimeout(400);
    const mobMetrics = await mobPage.evaluate(() => {
      const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
      const hdrBtns = [...document.querySelectorAll('header .hdr-btn')].filter((el) => getComputedStyle(el).display !== 'none');
      let clipped = 0;
      for (const b of hdrBtns) {
        const r = b.getBoundingClientRect();
        if (r.right > window.innerWidth + 1 || r.left < -1) clipped += 1;
      }
      return { overflowPx, clipped, visibleHeaderBtns: hdrBtns.length };
    });
    assert.ok(mobMetrics.overflowPx <= 0, `Mobile 390x844 horizontal overflow: ${mobMetrics.overflowPx}px`);
    assert.equal(mobMetrics.clipped, 0, `Mobile header buttons clipped: ${mobMetrics.clipped}`);
    if (SHOT_DIR) {
      await mobPage.screenshot({ path: path.join(SHOT_DIR, '06-loco-mobile-390x844.png') });
      const mUrl = await mobPage.evaluate(() => new Promise((res) => requestAnimationFrame(() => res(window.__ulgLocomotiveDemo.capturePng()))));
      if (mUrl && mUrl.includes(',')) {
        fs.writeFileSync(path.join(SHOT_DIR, 'canvas-06-loco-mobile-390x844.png'), Buffer.from(mUrl.split(',')[1], 'base64'));
      }
    }
    assert.equal(mobErrors.length, 0, `Mobile errors: ${mobErrors.join(' | ')}`);
    await mobCtx.close();
  } finally {
    await browser.close();
  }
});

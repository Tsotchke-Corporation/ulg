import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG Unified GPU MLS-MPM Elastoplastic Contact,
// Continuum Fracture & Reversible Stefan Melting (`tests/unifiedMlsMpmContinuum.native.test.mjs`):
//   1. Isolated first-principles solid-solid collision, plastic bending & Pugh (1954) G/K brittle-vs-ductile
//      continuum fracture (brittle Concrete fractures more readily than ductile 316LN under identical impact!).
//   2. Exact energy-conserving reversible Stefan enthalpy-of-fusion melting, gravity slumping & re-solidification
//      of suspended Cu block (T_melt = 1,358 K).
//   3. Chernobyl RBMK-1000: nominal seated stability (0 gantry fracture, 0 corium) vs 1986 AZ-5 Elena collision
//      with yellow gantry crane girders (real MPM fracture/bending + askew tilt) & UO2/Zr core corium meltdown!
//   4. SNCF 242 A 1 Steam Locomotive: Express Cruise solid Cu crown vs Low-Water Dry-Fire Cu Stefan melting!
//   5. Tokamak W divertor disruption melt, Thorium MSR blackout FLiBe freeze-plug melt & gravity pour,
//      CERN LHC dipole-quench W collimator heating/melt, & Stellarator W island-divertor solid stability!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SCREENSHOT_DIR = process.env.ULG_SCREENSHOT_DIR || '';

test('ULG Unified GPU MLS-MPM native Vulkan proof: collision, Pugh fracture, reversible Stefan melt & all 6 facilities', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan MLS-MPM proof',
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
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    page.on('console', (m) => { if (m.type() === 'error') pageErrors.push(`console.error: ${m.text()}`); });
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });

    const proof = await page.evaluate(async () => {
      let adapter = null;
      for (let i = 0; i < 10 && !adapter; i += 1) {
        adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) await new Promise((r) => setTimeout(r, 200));
      }
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      const { createSpatialWorldGpu } = await import('/src/runtime/unified/spatialWorldGpu.js');
      const { createUnifiedLawGraph } = await import('/src/runtime/unified/unifiedLawGraph.js');
      const {
        MPM_FLAGS,
        seedMpmBoxBody,
        packMpmBodies,
        createUnifiedMlsMpmContinuumOperator
      } = await import('/src/runtime/unified/operators/unifiedMlsMpmContinuumGpu.js');
      const { createRbmkFissionDynamicsSessionWebGpu } = await import('/src/runtime/nuclear/rbmkFissionDynamicsGpu.js');
      const { createLocomotive242A1SessionWebGpu } = await import('/src/runtime/steam/locomotive242A1Gpu.js');
      const { createTokamakFusionSessionWebGpu } = await import('/src/runtime/plasma/tokamakFusionGpu.js');
      const { createStellaratorFusionSessionWebGpu } = await import('/src/runtime/plasma/stellaratorFusionGpu.js');
      const { createThoriumMsrSessionWebGpu } = await import('/src/runtime/nuclear/thoriumMsrGpu.js');
      const { createParticleAcceleratorSessionWebGpu, ACCELERATOR_SPECIES } = await import('/src/runtime/plasma/particleAcceleratorGpu.js');

      // ---- 1. Isolated Solid-Solid Impact & Pugh (1954) Brittle vs Ductile Continuum Fracture ----
      async function runBeamImpact(beamMatId) {
        const projPts = seedMpmBoxBody({
          minM: [-0.55, 0.55, -0.45], maxM: [0.55, 1.35, 0.45],
          spacingM: 0.25, matId: '316LN', bodyId: 0, tempK: 300.0
        });
        for (const p of projPts) p.vel = [0, 14.0, 0];
        const beamPts = seedMpmBoxBody({
          minM: [-2.2, 1.85, -0.45], maxM: [2.2, 2.55, 0.45],
          spacingM: 0.25, matId: beamMatId, bodyId: 1, tempK: 300.0,
          flagsFn: (x) => (Math.abs(x) >= 1.65 ? MPM_FLAGS.PINNED : MPM_FLAGS.NONE)
        });
        const packed = packMpmBodies([...projPts, ...beamPts], { spareCapacity: 0 });
        const world = createSpatialWorldGpu(device, {
          label: `mpm-impact-${beamMatId}`,
          gridDims: [4, 4, 4],
          domainMinM: [-3.0, 0.0, -1.6],
          domainMaxM: [3.0, 4.2, 1.6],
          gravityY: -9.81,
          enableMpm: true,
          mpmParticlesInit: packed.particlesInit,
          mpmMetaInit: packed.metaInit,
          mpmGeomInit: packed.geomInit,
          mpmBondsInit: packed.bondsInit,
          mpmBondCount: packed.bondCount,
          mpmCapacity: packed.capacity,
          mpmGridDims: [20, 16, 12],
          mpmDomainMinM: [-3.0, 0.0, -1.6],
          mpmDomainMaxM: [3.0, 4.2, 1.6]
        });
        const graph = createUnifiedLawGraph(world, { label: `mpm-impact-dag-${beamMatId}` });
        const mpmOp = createUnifiedMlsMpmContinuumOperator(world, {
          substeps: 14,
          massRefKg: packed.meanMassKg,
          floorYM: 0.25,
          enableShellSpawning: false
        });
        graph.registerOperator(mpmOp);
        let tel = null;
        for (let i = 0; i < 16; i += 1) {
          const r = await graph.executeStep(0.025, { readTelemetry: i === 15 });
          if (i === 15) tel = r.telemetry[mpmOp.id];
        }
        graph.dispose();
        world.dispose();
        return tel;
      }

      const steelImpact = await runBeamImpact('316LN');
      const concreteImpact = await runBeamImpact('Concrete');

      // ---- 1b. Star Spec Off-Origin Translation Invariance (+250 m) & 0.1 kg Light-Particle Gravity (IEEE-754 CAS) ----
      async function runShiftedDiskAndLightParticle(xOffset) {
        const diskPts = seedMpmBoxBody({
          minM: [xOffset - 1.0, 1.5, -1.0], maxM: [xOffset + 1.0, 2.0, 1.0],
          spacingM: 0.45, matId: '316LN', bodyId: 0, tempK: 300.0,
          flagsFn: () => MPM_FLAGS.PINNED
        });
        const lightPt = [{
          pos: [xOffset + 2.0, 2.8, 0.0],
          vel: [0, 0, 0],
          vol0: 1.35e-5,
          massKg: 0.10, // 0.1 kg fragment alongside ~2,000 kg steel disk (20,000:1 mass ratio!)
          radiusVis: 0.05,
          tempK: 300.0,
          matId: '316LN',
          bodyId: 4,
          flags: MPM_FLAGS.NONE
        }];
        const packed = packMpmBodies([...diskPts, ...lightPt], { spareCapacity: 0 });
        const world = createSpatialWorldGpu(device, {
          label: `mpm-shift-${xOffset}`,
          gridDims: [4, 4, 4],
          domainMinM: [xOffset - 3.0, 0.0, -2.5],
          domainMaxM: [xOffset + 3.5, 4.0, 2.5],
          gravityY: -9.81,
          enableMpm: true,
          mpmParticlesInit: packed.particlesInit,
          mpmMetaInit: packed.metaInit,
          mpmGeomInit: packed.geomInit,
          mpmBondsInit: packed.bondsInit,
          mpmBondCount: packed.bondCount,
          mpmCapacity: packed.capacity,
          mpmGridDims: [14, 12, 12],
          mpmDomainMinM: [xOffset - 3.0, 0.0, -2.5],
          mpmDomainMaxM: [xOffset + 3.5, 4.0, 2.5]
        });
        const graph = createUnifiedLawGraph(world, { label: `mpm-shift-dag-${xOffset}` });
        const op = createUnifiedMlsMpmContinuumOperator(world, {
          substeps: 12,
          massRefKg: packed.meanMassKg,
          floorYM: 0.25,
          enableShellSpawning: false
        });
        graph.registerOperator(op);
        let tel = null;
        for (let i = 0; i < 8; i += 1) {
          const r = await graph.executeStep(0.04, { readTelemetry: i === 7 });
          if (i === 7) tel = r.telemetry[op.id];
        }
        graph.dispose();
        world.dispose();
        return tel;
      }
      const unshiftedTel = await runShiftedDiskAndLightParticle(0);
      const shiftedTel = await runShiftedDiskAndLightParticle(250);

      // ---- 2. Reversible Stefan Enthalpy-of-Fusion Melting, Gravity Slumping & Re-Solidification ----
      const cuPts = seedMpmBoxBody({
        minM: [-0.45, 1.75, -0.45], maxM: [0.45, 2.35, 0.45],
        spacingM: 0.22, matId: 'Cu', bodyId: 0, tempK: 1180.0,
        flagsFn: () => (MPM_FLAGS.PINNED | MPM_FLAGS.EXT_HEAT_FLUX)
      });
      const cuPacked = packMpmBodies(cuPts, { spareCapacity: 0 });
      const cuWorld = createSpatialWorldGpu(device, {
        label: 'mpm-stefan-cu',
        gridDims: [4, 4, 4],
        domainMinM: [-1.6, 0.0, -1.6],
        domainMaxM: [1.6, 3.2, 1.6],
        gravityY: -9.81,
        enableMpm: true,
        mpmParticlesInit: cuPacked.particlesInit,
        mpmMetaInit: cuPacked.metaInit,
        mpmGeomInit: cuPacked.geomInit,
        mpmBondsInit: cuPacked.bondsInit,
        mpmBondCount: cuPacked.bondCount,
        mpmCapacity: cuPacked.capacity,
        mpmGridDims: [14, 16, 14],
        mpmDomainMinM: [-1.6, 0.0, -1.6],
        mpmDomainMaxM: [1.6, 3.2, 1.6]
      });
      const cuGraph = createUnifiedLawGraph(cuWorld, { label: 'mpm-stefan-dag' });
      const cuOp = createUnifiedMlsMpmContinuumOperator(cuWorld, {
        substeps: 12,
        massRefKg: cuPacked.meanMassKg,
        floorYM: 0.25,
        extHeatFluxWM2: 3.5e7,
        extHeatThickM: 0.025,
        coolHWM2K: 0.0,
        coolSinkTempK: 400.0,
        enableShellSpawning: false
      });
      cuGraph.registerOperator(cuOp);
      let cuMeltedTel = null;
      for (let i = 0; i < 28; i += 1) {
        const r = await cuGraph.executeStep(0.05, { readTelemetry: i === 27 });
        if (i === 27) cuMeltedTel = r.telemetry[cuOp.id];
      }
      cuOp.setParams({ extHeatFluxWM2: 0.0, coolHWM2K: 2.2e5, coolSinkTempK: 350.0 });
      let cuResolidTel = null;
      for (let i = 0; i < 32; i += 1) {
        const r = await cuGraph.executeStep(0.05, { readTelemetry: i === 31 });
        if (i === 31) cuResolidTel = r.telemetry[cuOp.id];
      }
      cuGraph.dispose();
      cuWorld.dispose();

      // ---- 3. Chernobyl RBMK-1000 Nominal vs 1986 AZ-5 Elena Impact/Fracture & Core Meltdown ----
      const rbmkNom = createRbmkFissionDynamicsSessionWebGpu(device, {
        rodInsertionFrac: 0.42, autoRegulatorEnabled: true, uspInsertionFrac: 0.55,
        coolantPumpFlowFrac: 1.0, initialPowerMW: 3200
      });
      let rbmkNomTel = null;
      for (let i = 0; i < 40; i += 1) {
        rbmkNomTel = await rbmkNom.step({ dtMacroS: 0.08, readTelemetry: i === 39 });
      }
      rbmkNom.dispose();

      const rbmkAz5 = createRbmkFissionDynamicsSessionWebGpu(device, {
        rodInsertionFrac: 0.08, autoRegulatorEnabled: false, uspInsertionFrac: 0.0,
        coolantPumpFlowFrac: 0.42, initialPowerMW: 3200, graphiteTippedRods: true
      });
      rbmkAz5.triggerAz5Scram();
      let rbmkAz5Tel = null;
      let rbmkPeakElenaM = 0;
      let rbmkPeakGantryFrac = 0;
      let rbmkPeakCoriumKg = 0;
      let rbmkAz5PeakPowerMW = 0;
      for (let i = 0; i < 96; i += 1) {
        const t = await rbmkAz5.step({ dtMacroS: 0.08, readTelemetry: i % 4 === 3 });
        if (i % 4 === 3) {
          rbmkAz5Tel = t;
          rbmkPeakElenaM = Math.max(rbmkPeakElenaM, t.elenaDisplacementY || 0);
          rbmkPeakGantryFrac = Math.max(rbmkPeakGantryFrac, t.mpmGantryFracturedCount || 0);
          rbmkPeakCoriumKg = Math.max(rbmkPeakCoriumKg, t.mpmCoriumMassKg || 0);
          rbmkAz5PeakPowerMW = Math.max(rbmkAz5PeakPowerMW, t.thermalPowerMW || 0);
        }
      }
      rbmkAz5.dispose();

      // 3b. RBMK RR=0% Rod Withdrawal Runaway must peak physically and shut down via core disassembly (NEVER 131 TW!)
      const rbmkRr0 = createRbmkFissionDynamicsSessionWebGpu(device, {
        rodInsertionFrac: 0.0, autoRegulatorEnabled: false, uspInsertionFrac: 0.45,
        coolantPumpFlowFrac: 1.0, initialPowerMW: 3200, graphiteTippedRods: true
      });
      let rbmkRr0Tel = null;
      let rbmkRr0PeakMW = 0;
      for (let i = 0; i < 64; i += 1) {
        const t = await rbmkRr0.step({ dtMacroS: 0.08, readTelemetry: i % 4 === 3 });
        if (i % 4 === 3) {
          rbmkRr0Tel = t;
          rbmkRr0PeakMW = Math.max(rbmkRr0PeakMW, t.thermalPowerMW || 0);
        }
      }
      rbmkRr0.dispose();

      // ---- 4. SNCF 242 A 1 Steam Locomotive Express Cruise vs Low-Water Dry Crown Melt ----
      const locoNom = createLocomotive242A1SessionWebGpu(device, {
        regulatorFrac: 0.85, hpCutoffFrac: 0.40, lpCutoffFrac: 0.50,
        initialWaterLevelFrac: 0.72, coalStokerFrac: 0.80, injectorFrac: 0.45
      });
      let locoNomTel = null;
      for (let i = 0; i < 16; i += 1) {
        locoNomTel = await locoNom.step({ dtS: 0.12, readTelemetry: i === 15 });
      }
      locoNom.dispose();

      const locoDry = createLocomotive242A1SessionWebGpu(device, {
        regulatorFrac: 0.55, hpCutoffFrac: 0.35, lpCutoffFrac: 0.45,
        coalStokerFrac: 1.1, damperFrac: 1.0, injectorFrac: 0.0,
        initialBoilerBar: 19.5, initialFireboxTempK: 1750, initialWaterLevelFrac: 0.08
      });
      let locoDryTel = null;
      let locoDryPeakMeltCount = 0;
      let locoDryPeakMeltKg = 0;
      let locoDryPeakTempK = 0;
      for (let i = 0; i < 440; i += 1) {
        const doRead = (i === 439 || i % 16 === 15);
        const t = await locoDry.step({ dtS: 0.15, readTelemetry: doRead });
        if (doRead) {
          locoDryTel = t;
          locoDryPeakMeltCount = Math.max(locoDryPeakMeltCount, t.mpmMoltenCount || 0);
          locoDryPeakMeltKg = Math.max(locoDryPeakMeltKg, t.mpmMoltenMassKg || 0);
          locoDryPeakTempK = Math.max(locoDryPeakTempK, t.mpmMaxTempK || 0);
        }
      }
      locoDry.dispose();

      // ---- 5. Tokamak Nominal vs Disruption W Divertor Melt ----
      const tokNom = createTokamakFusionSessionWebGpu(device, {
        majorRadiusM: 6.2, minorRadiusM: 2.0, toroidalFieldB0T: 5.3, plasmaCurrentMA: 15.0, auxHeatingMW: 40.0
      });
      let tokNomTel = null;
      for (let i = 0; i < 24; i += 1) {
        tokNomTel = await tokNom.step({ dtMacroS: 0.05, readTelemetry: i === 23 });
      }
      tokNom.dispose();

      const tokDisrupt = createTokamakFusionSessionWebGpu(device, {
        majorRadiusM: 6.2, minorRadiusM: 2.0, toroidalFieldB0T: 3.1, plasmaCurrentMA: 24.0,
        electronDensity1e20: 1.85, auxHeatingMW: 110.0, initialCoreTempKev: 22.0
      });
      let tokDisruptTel = null;
      for (let i = 0; i < 40; i += 1) {
        tokDisruptTel = await tokDisrupt.step({ dtMacroS: 0.08, readTelemetry: i % 8 === 7 });
      }
      tokDisrupt.dispose();

      // ---- 6. Thorium MSR Nominal Solid vs Blackout MPM FLiBe Freeze-Plug Melt & Pour ----
      const msrNom = createThoriumMsrSessionWebGpu(device, { freezePlugCoolingOn: true });
      let msrNomTel = null;
      for (let i = 0; i < 24; i += 1) {
        msrNomTel = await msrNom.step({ dtMacroS: 0.12, readTelemetry: i % 6 === 5 });
      }
      msrNom.dispose();

      const msrBlackout = createThoriumMsrSessionWebGpu(device, { stationBlackout: true });
      let msrBlackoutTel = null;
      for (let i = 0; i < 80; i += 1) {
        msrBlackoutTel = await msrBlackout.step({ dtMacroS: 0.12, readTelemetry: i % 8 === 7 });
      }
      msrBlackout.dispose();

      // ---- 7. CERN LHC Nominal vs Dipole Quench W Collimator Heating/Melt & Stellarator Solid ----
      const accNom = createParticleAcceleratorSessionWebGpu(device, { species: ACCELERATOR_SPECIES.PROTON });
      let accNomTel = null;
      for (let i = 0; i < 12; i += 1) {
        accNomTel = await accNom.step({ dtMacroS: 0.04, readTelemetry: i === 11 });
      }
      accNom.dispose();

      const accQuench = createParticleAcceleratorSessionWebGpu(device, {
        species: ACCELERATOR_SPECIES.PROTON, dipoleQuenchFrac: 0.35
      });
      let accQuenchTel = null;
      let accPeakMpmTempK = 0;
      let accPeakMpmMeltKg = 0;
      for (let i = 0; i < 36; i += 1) {
        const t = await accQuench.step({ dtMacroS: 0.04, readTelemetry: i % 4 === 3 });
        if (i % 4 === 3) {
          accQuenchTel = t;
          accPeakMpmTempK = Math.max(accPeakMpmTempK, t.mpmMaxTempK || 0);
          accPeakMpmMeltKg = Math.max(accPeakMpmMeltKg, t.mpmMoltenMassKg || 0);
        }
      }
      accQuench.dispose();

      const stelNom = createStellaratorFusionSessionWebGpu(device, {
        majorRadiusM: 5.5, minorRadiusM: 0.85, fieldPeriods: 5, iotaEdge: 0.96, toroidalFieldB0T: 3.0
      });
      let stelNomTel = null;
      for (let i = 0; i < 24; i += 1) {
        stelNomTel = await stelNom.step({ dtMacroS: 0.05, readTelemetry: i === 23 });
      }
      stelNom.dispose();
      device.destroy();

      return {
        status: 'ok',
        gpuErrors,
        steelImpact,
        concreteImpact,
        unshiftedTel,
        shiftedTel,
        cuInitComY: cuPacked.body0InitComY,
        cuMeltedTel,
        cuResolidTel,
        rbmkNomTel,
        rbmkAz5Tel,
        rbmkPeakElenaM,
        rbmkPeakGantryFrac,
        rbmkPeakCoriumKg,
        rbmkAz5PeakPowerMW,
        rbmkRr0Tel,
        rbmkRr0PeakMW,
        locoNomTel,
        locoDryTel,
        locoDryPeakMeltCount,
        locoDryPeakMeltKg,
        locoDryPeakTempK,
        tokNomTel,
        tokDisruptTel,
        msrNomTel,
        msrBlackoutTel,
        accNomTel,
        accQuenchTel,
        accPeakMpmTempK,
        accPeakMpmMeltKg,
        stelNomTel
      };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join('; ')}`);
    assert.equal(proof.status, 'ok', 'WebGPU adapter required');
    assert.deepEqual(proof.gpuErrors, [], `WebGPU errors: ${proof.gpuErrors.join('; ')}`);

    console.log('[UNIFIED-MLSMPM-VULKAN]', JSON.stringify({
      steelFrac: proof.steelImpact.body1FracturedCount,
      steelEp: +proof.steelImpact.maxEqPlastic.toFixed(3),
      concFrac: proof.concreteImpact.body1FracturedCount,
      concDmg: +proof.concreteImpact.maxDamage.toFixed(3),
      cuInitY: +proof.cuInitComY.toFixed(2),
      cuMeltY: +proof.cuMeltedTel.body0Com[1].toFixed(2),
      cuMeltKg: +proof.cuMeltedTel.moltenMassKg.toFixed(1),
      cuResolidKg: +proof.cuResolidTel.moltenMassKg.toFixed(1),
      cuResolidK: Math.round(proof.cuResolidTel.maxTempK),
      rbmkNomElenaY: +proof.rbmkNomTel.elenaComY.toFixed(2),
      rbmkNomGantryFrac: proof.rbmkNomTel.mpmGantryFracturedCount,
      rbmkNomMeltKg: +proof.rbmkNomTel.mpmMoltenMassKg.toFixed(1),
      rbmkAz5PeakElenaM: +proof.rbmkPeakElenaM.toFixed(2),
      rbmkAz5TiltDeg: Math.round((proof.rbmkAz5Tel.elenaTiltRad * 180) / Math.PI),
      rbmkAz5DispY: +proof.rbmkAz5Tel.elenaDisplacementY.toFixed(2),
      rbmkAz5GantryFrac: proof.rbmkPeakGantryFrac,
      rbmkAz5TotalFrac: proof.rbmkAz5Tel.mpmFracturedCount,
      rbmkAz5CoriumKg: Math.round(proof.rbmkPeakCoriumKg),
      rbmkAz5MaxK: Math.round(proof.rbmkAz5Tel.mpmMaxTempK),
      rbmkAz5PeakMW: Math.round(proof.rbmkAz5PeakPowerMW),
      rbmkAz5EndMW: Math.round(proof.rbmkAz5Tel.thermalPowerMW),
      rbmkRr0PeakMW: Math.round(proof.rbmkRr0PeakMW),
      rbmkRr0EndMW: Math.round(proof.rbmkRr0Tel.thermalPowerMW),
      rbmkRr0EndK: +proof.rbmkRr0Tel.kEff.toFixed(3),
      locoNomMeltKg: +proof.locoNomTel.mpmMoltenMassKg.toFixed(1),
      locoDryMeltKg: +proof.locoDryPeakMeltKg.toFixed(1),
      locoDryMaxK: Math.round(proof.locoDryPeakTempK),
      tokNomMeltKg: +proof.tokNomTel.mpmMoltenMassKg.toFixed(1),
      tokDisruptMeltKg: +proof.tokDisruptTel.mpmMoltenMassKg.toFixed(1),
      tokDisruptMaxK: Math.round(proof.tokDisruptTel.mpmMaxTempK),
      msrNomMeltKg: +proof.msrNomTel.mpmMoltenMassKg.toFixed(1),
      msrBlackoutMeltKg: +proof.msrBlackoutTel.mpmMoltenMassKg.toFixed(1),
      msrBlackoutComY: +proof.msrBlackoutTel.mpmPlugComY.toFixed(2),
      accNomMaxK: Math.round(proof.accNomTel.mpmMaxTempK),
      accQuenchMaxK: Math.round(proof.accPeakMpmTempK),
      accQuenchMeltKg: +proof.accPeakMpmMeltKg.toFixed(1),
      stelNomPts: proof.stelNomTel.mpmActiveParticles,
      stelNomMeltKg: +proof.stelNomTel.mpmMoltenMassKg.toFixed(1)
    }));

    // 1. Solid-solid impact, elastoplastic deformation & Pugh/Pettifor brittle vs ductile fracture (ZERO || escape hatch!)
    assert.ok(proof.steelImpact.maxEqPlastic > 0.01, `Steel impact must deform plastically (ep=${proof.steelImpact.maxEqPlastic})`);
    assert.ok(proof.concreteImpact.body1FracturedCount > 0, `Concrete beam must fracture on impact (frac=${proof.concreteImpact.body1FracturedCount})`);
    assert.ok(
      proof.concreteImpact.body1FracturedCount > proof.steelImpact.body1FracturedCount,
      `Brittle Concrete must fracture more particles than ductile 316LN via Pugh/Pettifor (conc=${proof.concreteImpact.body1FracturedCount}, steel=${proof.steelImpact.body1FracturedCount})`
    );
    // 1b. Star Spec translation invariance (+250 m off-origin centered covariance) & 0.1 kg light-particle gravity fall!
    assert.ok(
      Math.abs(proof.shiftedTel.body0VarXX - proof.unshiftedTel.body0VarXX) < 1e-3,
      `Centered Steiner covariance must be translation-invariant at +250 m (0m=${proof.unshiftedTel.body0VarXX}, 250m=${proof.shiftedTel.body0VarXX})`
    );
    assert.ok(
      proof.unshiftedTel.kineticEnergyJ > 0.15 && proof.shiftedTel.kineticEnergyJ > 0.15,
      `0.1 kg light fragment alongside heavy steel disk must accelerate under gravity without quantization erasure (KE0=${proof.unshiftedTel.kineticEnergyJ}, KE250=${proof.shiftedTel.kineticEnergyJ})`
    );

    // 2. Reversible Stefan enthalpy-of-fusion melting, gravity slumping & re-solidification
    assert.ok(proof.cuMeltedTel.moltenCount > 0 && proof.cuMeltedTel.moltenMassKg > 10,
      `Cu block must melt past 1,358 K (moltenCount=${proof.cuMeltedTel.moltenCount}, kg=${proof.cuMeltedTel.moltenMassKg})`);
    assert.ok(proof.cuMeltedTel.body0Com[1] < proof.cuInitComY - 0.5,
      `Molten Cu must slump downward under -9.81 m/s^2 gravity (${proof.cuInitComY} -> ${proof.cuMeltedTel.body0Com[1]} m)`);
    assert.equal(proof.cuResolidTel.moltenCount, 0,
      `Cooled Cu must re-solidify reversibly below 1,358 K (molten=${proof.cuResolidTel.moltenCount}, T=${proof.cuResolidTel.maxTempK} K)`);

    // 3. Chernobyl RBMK-1000 nominal vs 1986 AZ-5 Elena collision/fracture & core corium meltdown
    assert.equal(proof.rbmkNomTel.elenaBlownOff, false);
    assert.ok(proof.rbmkNomTel.elenaComY > 3.6, `Nominal Elena must stay seated on concrete collar (elenaComY=${proof.rbmkNomTel.elenaComY} m)`);
    assert.equal(proof.rbmkNomTel.mpmGantryFracturedCount, 0, 'Nominal RBMK gantry must stay intact');
    assert.equal(proof.rbmkNomTel.mpmMoltenMassKg, 0, 'Nominal RBMK core must stay solid');
    assert.equal(proof.rbmkAz5Tel.elenaBlownOff, true, 'AZ-5 Elena must blow off');
    assert.ok(proof.rbmkPeakElenaM > 0.5 && proof.rbmkPeakElenaM <= 6.5, `AZ-5 peak Elena lift=${proof.rbmkPeakElenaM} m`);
    assert.ok(proof.rbmkPeakGantryFrac > 0, `AZ-5 Elena impact must fracture overhead gantry girders (gantryFrac=${proof.rbmkPeakGantryFrac})`);
    assert.ok(proof.rbmkAz5Tel.elenaTiltRad > 0.25 && proof.rbmkAz5Tel.elenaDisplacementY > 0.5,
      `AZ-5 Elena must remain tilted askew on collar (tilt=${proof.rbmkAz5Tel.elenaTiltRad} rad, y=${proof.rbmkAz5Tel.elenaDisplacementY} m)`);
    assert.ok(proof.rbmkPeakCoriumKg > 100, `AZ-5 uncooled UO2/Zr core must melt into corium (coriumKg=${proof.rbmkPeakCoriumKg})`);
    assert.ok(proof.rbmkAz5PeakPowerMW > 4000 && proof.rbmkAz5PeakPowerMW < 200000,
      `AZ-5 excursion must spike past nominal and self-limit physically via core disassembly (peakMW=${proof.rbmkAz5PeakPowerMW})`);
    assert.equal(proof.rbmkRr0Tel.hasGpuTelemetry, true, 'RR=0% runaway must report live GPU telemetry');
    assert.ok(
      proof.rbmkRr0PeakMW > 4000 && proof.rbmkRr0PeakMW < 200000
      && proof.rbmkRr0Tel.thermalPowerMW < 50000
      && proof.rbmkRr0Tel.thermalPowerMW < proof.rbmkRr0PeakMW * 0.75,
      `RR=0% runaway must spike realistically and shut down physically via UO2 dispersal/core disassembly (peak=${proof.rbmkRr0PeakMW} MW, end=${proof.rbmkRr0Tel.thermalPowerMW} MW, k=${proof.rbmkRr0Tel.kEff})`
    );
    // Verify renderer retired mpmSphereMesh completely (zero big-balls continuum rendering!)
    const rendererSrc = fs.readFileSync(path.resolve('src/runtime/unified/unifiedWorldRenderer.js'), 'utf8');
    assert.equal(rendererSrc.includes('mpmSphereMesh'), false, 'unifiedWorldRenderer.js must NOT render MPM continuum with mpmSphereMesh!');
    assert.equal(rendererSrc.includes('UNIFIED_MELT_ISO_RENDER_WGSL'), true, 'unifiedWorldRenderer.js must render molten phase as a GPU 3D isosurface!');

    // 4. SNCF 242 A 1 Steam Locomotive Express vs Dry Crown Copper Melt (peak before steam blowdown quenches firebox!)
    assert.equal(proof.locoNomTel.mpmMoltenMassKg, 0, 'Express cruise Cu crown must stay solid');
    assert.ok(proof.locoDryPeakMeltCount > 0 && proof.locoDryPeakMeltKg > 1,
      `Dry-fire Cu crown must melt past 1,341 K (peakMolten=${proof.locoDryPeakMeltCount}, peakKg=${proof.locoDryPeakMeltKg}, peakT=${proof.locoDryPeakTempK} K)`);

    // 5. Tokamak W Divertor Melt & Seating, Thorium MSR FLiBe Freeze-Plug Melt & Pour, CERN W Collimator Melt, Stellarator Helical Baffle Seating
    assert.equal(proof.tokNomTel.mpmMoltenMassKg, 0, 'Nominal ITER W divertor must stay solid');
    assert.ok(
      Math.abs(proof.tokNomTel.mpmDivertorComY - proof.tokNomTel.mpmDivertorInitY) < 0.15,
      `Nominal Tokamak W divertor armor must stay pinned/seated under gravity (init=${proof.tokNomTel.mpmDivertorInitY}, live=${proof.tokNomTel.mpmDivertorComY})`
    );
    assert.ok(
      proof.tokDisruptTel.mpmMoltenCount > 0 && proof.tokDisruptTel.mpmMoltenMassKg > 10,
      `Disruption W divertor must genuinely melt past 3,679 K (count=${proof.tokDisruptTel.mpmMoltenCount}, kg=${proof.tokDisruptTel.mpmMoltenMassKg}, T=${proof.tokDisruptTel.mpmMaxTempK} K)`
    );
    assert.equal(proof.msrNomTel.mpmMoltenMassKg, 0, 'Nominal MSR blower must hold MPM FLiBe plug solid');
    assert.equal(proof.msrNomTel.mpmFracturedCount, 0, 'Nominal solid crystalline FLiBe freeze-plug must stay unfractured');
    assert.ok(proof.msrBlackoutTel.mpmMoltenMassKg > 1 && proof.msrBlackoutTel.mpmPlugComY < -1.30,
      `MSR blackout must melt & gravity-pour MPM FLiBe plug (kg=${proof.msrBlackoutTel.mpmMoltenMassKg}, comY=${proof.msrBlackoutTel.mpmPlugComY} m)`);
    assert.equal(proof.accNomTel.mpmMoltenMassKg, 0, 'Nominal LHC W collimator must stay solid');
    assert.ok(proof.accPeakMpmTempK > 3679 && proof.accPeakMpmMeltKg > 10,
      `Dipole quench beam scrape must melt MPM W collimator jaw (peakT=${proof.accPeakMpmTempK} K, meltKg=${proof.accPeakMpmMeltKg})`);
    assert.ok(proof.stelNomTel.mpmActiveParticles > 0 && proof.stelNomTel.mpmMoltenMassKg === 0,
      `Nominal Stellarator W divertor must have active solid MPM armor (pts=${proof.stelNomTel.mpmActiveParticles}, melt=${proof.stelNomTel.mpmMoltenMassKg})`);
    assert.ok(
      Math.abs(proof.stelNomTel.mpmDivertorComY - proof.stelNomTel.mpmDivertorInitY) < 0.15,
      `Nominal Stellarator helical W divertor baffles must stay pinned/seated inside twisted vessel (init=${proof.stelNomTel.mpmDivertorInitY}, live=${proof.stelNomTel.mpmDivertorComY})`
    );

    if (SCREENSHOT_DIR) {
      fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
      const saveCanvasPng = async (name) => {
        const dataUrl = await page.evaluate(() => window.__ulgNuclearDemo.capturePng());
        fs.writeFileSync(path.join(SCREENSHOT_DIR, name), Buffer.from(dataUrl.split(',')[1], 'base64'));
      };
      await page.goto(`${BASE_URL}nuclear-infrastructure.html?preset=rbmk-az5-runaway`, { waitUntil: 'load', timeout: 60_000 });
      await page.waitForFunction(() => Boolean(window.__ulgNuclearDemo), { timeout: 30_000 });
      await page.evaluate(async () => {
        window.__ulgNuclearDemo.setPaused?.(true);
        await window.__ulgNuclearDemo.stepOnce(4);
      });
      await page.waitForTimeout(120);
      await saveCanvasPng('rbmk_az5_01_start_canvas.png');
      await page.evaluate(async () => { await window.__ulgNuclearDemo.stepOnce(32); });
      await page.waitForTimeout(120);
      await saveCanvasPng('rbmk_az5_02_impact_canvas.png');
      await page.evaluate(async () => { await window.__ulgNuclearDemo.stepOnce(48); });
      await page.waitForTimeout(120);
      await saveCanvasPng('rbmk_az5_03_meltdown_canvas.png');
    }

    await ctx.close();
  } finally {
    await browser.close();
  }
});

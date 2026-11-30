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

      const { buildDynamicsMaterialAndReactionTables, buildDynamicsMaterialGpuTable } = await import('/src/runtime/sph/materialDynamicsBank.js');
      const {
        PARTICLE_REGIME_SPH_LIQUID,
        PARTICLE_REGIME_VAPOR,
        buildToychestShapeParticles,
        createHybridRigidSphSessionWebGpu
      } = await import('/src/runtime/sph/hybridRigidSphDynamicsGpu.js');

      const matTable = buildDynamicsMaterialGpuTable(['Fe', 'H2O', 'SiO2', 'Au', 'Sn', 'Li']);
      const rxnTables = buildDynamicsMaterialAndReactionTables(['Na', 'Cs', 'H2O', 'Al', 'Fe2O3', 'Fe', 'Au']);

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

      // 4. Two-Way Akinci Archimedes Buoyancy + Real Water Volume Displacement!
      //    (Li 534 kg/m³ floats highest, H2O Ice 917 kg/m³ floats above sunken Au 19,300 kg/m³,
      //     AND plunging solids genuinely displace water particles upward!)
      const freePool = [];
      const pr = 0.17;
      for (let ly = 0; ly < 5; ly += 1) {
        for (let x = -2.2; x <= 2.2; x += pr * 1.95) {
          for (let z = -2.2; z <= 2.2; z += pr * 1.95) {
            freePool.push({ position: [x, 0.2 + ly * pr * 1.95, z], radius: pr, materialKey: 'H2O', temperatureK: 293, regime: PARTICLE_REGIME_SPH_LIQUID, isBath: true });
          }
        }
      }
      // Baseline empty water pool mean height
      const emptyWaterSess = createHybridRigidSphSessionWebGpu(device, {
        materialTable: matTable,
        freeFluidParticles: freePool,
        rigidBodySpecs: [],
        boxMin: [-2.6, 0, -2.6],
        boxMax: [2.6, 8, 2.6],
        sphereRadius: 0,
        floorTempK: 293,
        waterBathThermal: false,
        waterBathChemical: false,
        fractureGain: 0
      });
      for (let i = 0; i < 36; i += 1) {
        await emptyWaterSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: false });
      }
      const emptySnap = await emptyWaterSess.readSnapshot();
      let emptyWaterY = 0;
      for (let i = 0; i < freePool.length; i += 1) emptyWaterY += emptySnap.worldParticles[i * 12 + 1];
      emptyWaterY /= Math.max(1, freePool.length);
      emptyWaterSess.dispose();

      const liB = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: pr, material: 'Li' });
      const iceB = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: pr, material: 'H2O' });
      const goldB = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: pr, material: 'Au' });
      const buoySess = createHybridRigidSphSessionWebGpu(device, {
        materialTable: matTable,
        freeFluidParticles: freePool,
        rigidBodySpecs: [
          { position: [-1.1, 1.4, -0.7], materialKey: 'Li', shape: 'Box', renderScale: liB.renderScale, temperatureK: 293, particles: liB.particles },
          { position: [-0.9, 1.4, 0.9], materialKey: 'H2O', shape: 'Box', renderScale: iceB.renderScale, temperatureK: 255, particles: iceB.particles },
          { position: [0.9, 1.4, -0.6], materialKey: 'Au', shape: 'Box', renderScale: goldB.renderScale, temperatureK: 293, particles: goldB.particles },
          { position: [0.9, 1.4, 0.6], materialKey: 'Au', shape: 'Box', renderScale: goldB.renderScale, temperatureK: 293, particles: goldB.particles },
          { position: [0.0, 1.4, 0.0], materialKey: 'Au', shape: 'Box', renderScale: goldB.renderScale, temperatureK: 293, particles: goldB.particles }
        ],
        boxMin: [-2.6, 0, -2.6],
        boxMax: [2.6, 8, 2.6],
        sphereRadius: 0,
        floorTempK: 280,
        thermalGain: 0.2,
        waterBathThermal: false,
        waterBathChemical: false,
        fractureGain: 0
      });
      for (let i = 0; i < 44; i += 1) {
        await buoySess.step({ dt: 1 / 240, substeps: 4, readTelemetry: false });
      }
      const buoySnap = await buoySess.readSnapshot();
      const liY = buoySnap.bodies[1];
      const iceY = buoySnap.bodies[32 + 1];
      const goldY = buoySnap.bodies[64 + 1];
      const rigidOffset = 5 * 8; // 5 bodies * 2^3 particles
      let displacedWaterY = 0;
      for (let i = 0; i < freePool.length; i += 1) displacedWaterY += buoySnap.worldParticles[(rigidOffset + i) * 12 + 1];
      displacedWaterY /= Math.max(1, freePool.length);
      buoySess.dispose();

      // 5. Gate 2 GPU Chemical Reactions: (a) Alkali Na + H2O ignites at ambient -> NaOH + H2 gas;
      //    (b) Thermite Al + Fe2O3 stays strictly inert at 295 K, then ignites past 860 K -> molten Fe + Al2O3!
      const rxnPool = [];
      for (let ly = 0; ly < 3; ly += 1) {
        for (let x = -1.4; x <= 1.4; x += 0.34) {
          for (let z = -1.4; z <= 1.4; z += 0.34) {
            rxnPool.push({ position: [x, 0.2 + ly * 0.34, z], radius: 0.17, materialKey: 'H2O', temperatureK: 296, regime: PARTICLE_REGIME_SPH_LIQUID });
          }
        }
      }
      const naBox = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.17, material: 'Na' });
      const auBox = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.17, material: 'Au' });
      const alkaliSess = createHybridRigidSphSessionWebGpu(device, {
        materialTable: rxnTables.materialTable,
        reactionTable: rxnTables.reactionTable,
        freeFluidParticles: rxnPool,
        rigidBodySpecs: [
          { position: [-0.4, 0.9, 0], materialKey: 'Na', shape: 'Box', renderScale: naBox.renderScale, temperatureK: 296, particles: naBox.particles },
          { position: [0.6, 0.9, 0], materialKey: 'Au', shape: 'Box', renderScale: auBox.renderScale, temperatureK: 296, particles: auBox.particles }
        ],
        boxMin: [-2.2, 0, -2.2],
        boxMax: [2.2, 8, 2.2],
        sphereRadius: 0,
        floorTempK: 296,
        ambientTempK: 296,
        thermalGain: 12,
        reactionGain: 1.6,
        fractureGain: 0
      });
      let alkaliTel = null;
      for (let i = 0; i < 36; i += 1) {
        alkaliTel = await alkaliSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 35 });
      }
      alkaliSess.dispose();

      // 5b. Thermite Al + Fe2O3 Arrhenius barrier test (inert at 295 K -> self-sustaining cascade at 1550 K!)
      const alBox = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.17, material: 'Al' });
      const oxBox = buildToychestShapeParticles({ shape: 'Box', resolution: 2, particleRadius: 0.17, material: 'Fe2O3' });
      const thermSess = createHybridRigidSphSessionWebGpu(device, {
        materialTable: rxnTables.materialTable,
        reactionTable: rxnTables.reactionTable,
        rigidBodySpecs: [
          { position: [0.0, 0.36, 0], materialKey: 'Al', shape: 'Box', renderScale: alBox.renderScale, temperatureK: 295, particles: alBox.particles },
          { position: [0.0, 1.06, 0], materialKey: 'Fe2O3', shape: 'Box', renderScale: oxBox.renderScale, temperatureK: 295, particles: oxBox.particles }
        ],
        boxMin: [-1.2, 0, -1.2],
        boxMax: [1.2, 8, 1.2],
        sphereRadius: 0,
        floorTempK: 295,
        ambientTempK: 295,
        thermalGain: 28,
        reactionGain: 2.2,
        fractureGain: 0
      });
      let thermColdTel = null;
      for (let i = 0; i < 16; i += 1) {
        thermColdTel = await thermSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 15 });
      }
      thermSess.setRuntimeParams({ floorTempK: 1550, ambientTempK: 950, thermalGain: 48 });
      let thermHotTel = null;
      for (let i = 0; i < 55; i += 1) {
        thermHotTel = await thermSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 54 });
      }
      thermSess.dispose();

      // 6. Cold Condenser Ceiling -> Steam Condenses & Rains Back Down!
      const steamCloud = [];
      for (let ix = -1; ix <= 1; ix += 1) {
        for (let iz = -1; iz <= 1; iz += 1) {
          steamCloud.push({
            position: [ix * 0.45, 3.2, iz * 0.45],
            velocity: [0, 0.8, 0],
            radius: 0.16,
            materialKey: 'H2O',
            temperatureK: 395,
            regime: PARTICLE_REGIME_VAPOR,
            isBath: true
          });
        }
      }
      const runCeilingTest = async (ceilingTempK) => {
        const s = createHybridRigidSphSessionWebGpu(device, {
          materialTable: matTable,
          freeFluidParticles: steamCloud,
          rigidBodySpecs: [],
          boxMin: [-2, 0, -2],
          boxMax: [2, 4.0, 2],
          sphereRadius: 0,
          floorTempK: 300,
          ceilingTempK,
          ambientTempK: 300,
          thermalGain: 28,
          waterBathThermal: true,
          waterBathChemical: false,
          fractureGain: 0
        });
        let tel = null;
        for (let i = 0; i < 48; i += 1) {
          tel = await s.step({ dt: 1 / 240, substeps: 4, readTelemetry: i === 47 });
        }
        const snap = await s.readSnapshot();
        let meanVy = 0;
        for (let i = 0; i < steamCloud.length; i += 1) meanVy += snap.worldParticles[i * 12 + 5];
        meanVy /= steamCloud.length;
        s.dispose();
        return { vapor: tel.vaporCount, liquid: tel.sphLiquidCount, meanVy };
      };
      const hotCeilRes = await runCeilingTest(540);
      const coldCeilRes = await runCeilingTest(180);

      // 7. General-Law Phase-Change Buoyancy Proof (ZERO material-name checks!):
      //    (a) Liquid H2O frozen into solid ice (1u -> 2u) expands +9.05% volume (1000 -> 917 kg/m^3)
      //        and FLOATS UP through liquid H2O to the top of the pool (frozenIceY > liquidWaterY)!
      //    (b) Liquid Sn frozen into solid Sn (1u -> 2u) contracts -3.8% volume (6990 -> 7265 kg/m^3)
      //        and SINKS DOWN through molten Sn (frozenSnY < liquidSnY)!
      const freezeWaterPool = [];
      const fpr = 0.16;
      const fsp = fpr * 2.02;
      for (let ly = 0; ly < 6; ly += 1) {
        for (let ix = -4; ix <= 4; ix += 1) {
          for (let iz = -4; iz <= 4; iz += 1) {
            freezeWaterPool.push({
              position: [ix * fsp, fpr + 0.08 + ly * fsp, iz * fsp],
              radius: fpr,
              materialKey: 'H2O',
              // Layer 1 starts supercooled so it freezes 1u -> 2u INSIDE the pool and must float UP!
              temperatureK: ly === 1 && Math.abs(ix) <= 1 && Math.abs(iz) <= 1 ? 110 : 284,
              regime: PARTICLE_REGIME_SPH_LIQUID,
              isBath: true
            });
          }
        }
      }
      const freezeIceSess = createHybridRigidSphSessionWebGpu(device, {
        materialTable: matTable,
        freeFluidParticles: freezeWaterPool,
        rigidBodySpecs: [],
        boxMin: [-1.52, 0, -1.52],
        boxMax: [1.52, 6.0, 1.52],
        sphereRadius: 0,
        floorTempK: 280,
        ambientTempK: 280,
        thermalGain: 16.0,
        waterBathThermal: true,
        waterBathChemical: false,
        fractureGain: 0
      });
      // Phase A: let supercooled interior H2O freeze into reg == 2u via latent heat removal
      for (let i = 0; i < 6; i += 1) {
        await freezeIceSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: false });
      }
      // Phase B: slow heat exchange so newly frozen ice stays frozen while Archimedes buoyancy lifts it to the surface!
      freezeIceSess.setRuntimeParams({ thermalGain: 0.02, floorTempK: 278, ambientTempK: 278 });
      const iceStartSnap = await freezeIceSess.readSnapshot();
      let frozenIceInitY = 0; let frozenIceInitCnt = 0;
      for (let i = 0; i < freezeWaterPool.length; i += 1) {
        if (Math.round(iceStartSnap.worldParticles[i * 12 + 11]) === 2) {
          frozenIceInitY += iceStartSnap.worldParticles[i * 12 + 1];
          frozenIceInitCnt += 1;
        }
      }
      frozenIceInitY /= Math.max(1, frozenIceInitCnt);
      for (let i = 0; i < 300; i += 1) {
        await freezeIceSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: false });
      }
      const iceFreezeSnap = await freezeIceSess.readSnapshot();
      let frozenIceCnt = 0; let frozenIceY = 0; let frozenIceVol = 0;
      let liqWaterCnt = 0; let liqWaterY = 0; let liqWaterVol = 0;
      for (let i = 0; i < freezeWaterPool.length; i += 1) {
        const reg = Math.round(iceFreezeSnap.worldParticles[i * 12 + 11]);
        const py = iceFreezeSnap.worldParticles[i * 12 + 1];
        const vol = iceFreezeSnap.localParticles[i * 8 + 7];
        if (reg === 2) { frozenIceCnt += 1; frozenIceY += py; frozenIceVol += vol; }
        else if (reg === 1) { liqWaterCnt += 1; liqWaterY += py; liqWaterVol += vol; }
      }
      frozenIceY /= Math.max(1, frozenIceCnt);
      frozenIceVol /= Math.max(1, frozenIceCnt);
      liqWaterY /= Math.max(1, liqWaterCnt);
      liqWaterVol /= Math.max(1, liqWaterCnt);
      freezeIceSess.dispose();

      // Contrasting normal-metal control: top-frozen Sn (7265 kg/m^3) MUST contract and SINK in molten Sn (6990 kg/m^3)!
      const freezeSnPool = [];
      for (let ly = 0; ly < 6; ly += 1) {
        for (let ix = -4; ix <= 4; ix += 1) {
          for (let iz = -4; iz <= 4; iz += 1) {
            freezeSnPool.push({
              position: [ix * fsp, fpr + 0.08 + ly * fsp, iz * fsp],
              radius: fpr,
              materialKey: 'Sn',
              temperatureK: ly === 4 && Math.abs(ix) <= 1 && Math.abs(iz) <= 1 ? 160 : 540,
              regime: PARTICLE_REGIME_SPH_LIQUID,
              isBath: true
            });
          }
        }
      }
      const freezeSnSess = createHybridRigidSphSessionWebGpu(device, {
        materialTable: matTable,
        freeFluidParticles: freezeSnPool,
        rigidBodySpecs: [],
        boxMin: [-1.52, 0, -1.52],
        boxMax: [1.52, 6.0, 1.52],
        sphereRadius: 0,
        floorTempK: 535,
        ambientTempK: 535,
        thermalGain: 16.0,
        waterBathThermal: true,
        waterBathChemical: false,
        fractureGain: 0
      });
      for (let i = 0; i < 6; i += 1) {
        await freezeSnSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: false });
      }
      freezeSnSess.setRuntimeParams({ thermalGain: 0.02, floorTempK: 530, ambientTempK: 530 });
      const snStartSnap = await freezeSnSess.readSnapshot();
      let frozenSnInitY = 0; let frozenSnInitCnt = 0;
      for (let i = 0; i < freezeSnPool.length; i += 1) {
        if (Math.round(snStartSnap.worldParticles[i * 12 + 11]) === 2) {
          frozenSnInitY += snStartSnap.worldParticles[i * 12 + 1];
          frozenSnInitCnt += 1;
        }
      }
      frozenSnInitY /= Math.max(1, frozenSnInitCnt);
      for (let i = 0; i < 300; i += 1) {
        await freezeSnSess.step({ dt: 1 / 240, substeps: 4, readTelemetry: false });
      }
      const snFreezeSnap = await freezeSnSess.readSnapshot();
      let frozenSnCnt = 0; let frozenSnY = 0; let frozenSnVol = 0;
      let liqSnCnt = 0; let liqSnY = 0; let liqSnVol = 0;
      for (let i = 0; i < freezeSnPool.length; i += 1) {
        const reg = Math.round(snFreezeSnap.worldParticles[i * 12 + 11]);
        const py = snFreezeSnap.worldParticles[i * 12 + 1];
        const vol = snFreezeSnap.localParticles[i * 8 + 7];
        if (reg === 2) { frozenSnCnt += 1; frozenSnY += py; frozenSnVol += vol; }
        else if (reg === 1) { liqSnCnt += 1; liqSnY += py; liqSnVol += vol; }
      }
      frozenSnY /= Math.max(1, frozenSnCnt);
      frozenSnVol /= Math.max(1, frozenSnCnt);
      liqSnY /= Math.max(1, liqSnCnt);
      liqSnVol /= Math.max(1, liqSnCnt);
      freezeSnSess.dispose();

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
        liY,
        iceY,
        goldY,
        emptyWaterY,
        displacedWaterY,
        alkaliRxnCount: alkaliTel.reactionEventCount,
        alkaliVaporCount: alkaliTel.vaporCount,
        alkaliAvgTempK: alkaliTel.avgTempK,
        thermColdRxnCount: thermColdTel.reactionEventCount,
        thermColdHotLightTempK: thermColdTel.hotLightTempK,
        thermHotRxnCount: thermHotTel.reactionEventCount,
        thermHotAvgTempK: thermHotTel.avgTempK,
        thermHotLightTempK: thermHotTel.hotLightTempK,
        hotCeilRes,
        coldCeilRes,
        frozenIceCnt,
        frozenIceInitY,
        frozenIceY,
        frozenIceVol,
        liqWaterCnt,
        liqWaterY,
        liqWaterVol,
        frozenSnCnt,
        frozenSnInitY,
        frozenSnY,
        frozenSnVol,
        liqSnCnt,
        liqSnY,
        liqSnVol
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
    assert.ok(gpuProof.liY > gpuProof.goldY + 0.45, `Buoyant Li (534 kg/m³, y=${gpuProof.liY.toFixed(2)}) must float high above sunken Au (y=${gpuProof.goldY.toFixed(2)})!`);
    assert.ok(gpuProof.iceY > gpuProof.goldY + 0.25, `H2O ice (y=${gpuProof.iceY.toFixed(2)}) must float higher than sunken Au (y=${gpuProof.goldY.toFixed(2)}) in localized SPH water!`);
    assert.ok(gpuProof.displacedWaterY > gpuProof.emptyWaterY + 0.03, `Submerged solids must visibly displace water upward (withSolids=${gpuProof.displacedWaterY.toFixed(3)} vs empty=${gpuProof.emptyWaterY.toFixed(3)})!`);
    assert.ok(gpuProof.alkaliRxnCount > 0, `Ambient Na + H2O must react exothermically on GPU (got rxn=${gpuProof.alkaliRxnCount})`);
    assert.ok(gpuProof.alkaliVaporCount > 0, `Na + H2O must evolve rising H2 gas plumes (got vapor=${gpuProof.alkaliVaporCount})`);
    assert.equal(gpuProof.thermColdRxnCount, 0, `Thermite Al + Fe2O3 must stay strictly inert at 295 K (got ${gpuProof.thermColdRxnCount})`);
    assert.equal(gpuProof.thermColdHotLightTempK, 0, `Cold Al + Fe2O3 must NOT emit a glowing-material point light (got ${gpuProof.thermColdHotLightTempK} K)`);
    assert.ok(gpuProof.thermHotRxnCount > 0 && gpuProof.thermHotAvgTempK > 1100, `Heated Thermite Al + Fe2O3 must ignite exothermically (rxn=${gpuProof.thermHotRxnCount}, T=${gpuProof.thermHotAvgTempK?.toFixed?.(0)} K)`);
    assert.ok(gpuProof.thermHotLightTempK > 1000, `Ignited molten Thermite must emit a live GPU glowing-material point light (got ${gpuProof.thermHotLightTempK?.toFixed?.(0)} K)`);
    assert.ok(gpuProof.hotCeilRes.vapor > 0 && gpuProof.hotCeilRes.liquid === 0, `Hot 540 K ceiling must keep H2O steam as vapor (got ${JSON.stringify(gpuProof.hotCeilRes)})`);
    assert.ok(gpuProof.coldCeilRes.liquid > 0 && gpuProof.coldCeilRes.meanVy < 0, `Cold 180 K ceiling must condense H2O steam back into falling liquid rain (got ${JSON.stringify(gpuProof.coldCeilRes)})`);
    assert.ok(gpuProof.frozenIceCnt >= 8 && gpuProof.liqWaterCnt >= 50, `Expected frozen ice & liquid water grains (ice=${gpuProof.frozenIceCnt}, liq=${gpuProof.liqWaterCnt})`);
    assert.ok(
      gpuProof.frozenIceVol > gpuProof.liqWaterVol * 1.07,
      `Frozen H2O ice must expand ~+9.1% in mass-conserving phase volume (iceV=${gpuProof.frozenIceVol.toFixed(4)} vs liqV=${gpuProof.liqWaterVol.toFixed(4)})`
    );
    assert.ok(
      gpuProof.frozenIceY > gpuProof.liqWaterY + 0.18 && gpuProof.frozenIceY > gpuProof.frozenIceInitY + 0.30,
      `Frozen H2O ice (started at y=${gpuProof.frozenIceInitY.toFixed(3)}, final y=${gpuProof.frozenIceY.toFixed(3)}) must buoyantly float ABOVE liquid water mean (y=${gpuProof.liqWaterY.toFixed(3)})!`
    );
    assert.ok(gpuProof.frozenSnCnt >= 8 && gpuProof.liqSnCnt >= 50, `Expected frozen Sn & molten Sn grains (solidSn=${gpuProof.frozenSnCnt}, liqSn=${gpuProof.liqSnCnt})`);
    assert.ok(
      gpuProof.frozenSnVol < gpuProof.liqSnVol * 0.98,
      `Frozen Sn must contract ~-3.8% in mass-conserving phase volume (solidV=${gpuProof.frozenSnVol.toFixed(4)} vs liqV=${gpuProof.liqSnVol.toFixed(4)})`
    );
    assert.ok(
      gpuProof.frozenSnY < gpuProof.frozenSnInitY - 0.35 && gpuProof.frozenSnY < gpuProof.frozenIceY - 0.15,
      `Frozen Sn (started at top y=${gpuProof.frozenSnInitY.toFixed(3)}, final y=${gpuProof.frozenSnY.toFixed(3)}) must SINK cleanly relative to molten Sn & floating H2O ice (iceY=${gpuProof.frozenIceY.toFixed(3)})!`
    );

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
    assert.ok(s0.state.closureCount >= 3, `Expected >= 3 ClosureRegistry entries (got ${s0.state.closureCount})`);
    assert.ok(s0.state.closureIds.includes('sph-phase-incandescence-radiation-closure'), 'Radiation closure must be registered on ClosureRegistry');
    assert.deepEqual(s0.state.gpuErrors, []);
    assert.equal(s0.state.params.objectCount, 512, 'Default Toychest Mix must boot with 512 bodies');
    assert.equal(s0.state.params.waterBath, true, 'Default Toychest Mix must boot immersed in Water Bath');
    assert.equal(s0.state.params.waterBathLayers, 24, 'Default Toychest Mix must boot with 24-layer deep bath');
    assert.equal(s0.state.params.waterBathThermal, true, 'Default Toychest Mix must enable Water Thermodynamic Coupling');
    assert.equal(s0.state.params.waterBathChemical, true, 'Default Toychest Mix must enable Water Chemical Reactivity');
    assert.equal(s0.state.params.sphereTempK, 960, 'Default Toychest Mix must boot with 960 K glowing sphere');
    assert.equal(s0.state.params.ceilingTempK, 180, 'Default Toychest Mix must boot with cold 180 K condenser ceiling');
    assert.equal(s0.state.params.thermalGain, 60, 'Default Thermal Conduction Gain must be 60x (50% of 120x max)');
    assert.equal(s0.state.params.fractureGain, 0.5, 'Default Impact Fracture Gain must be 0.5x');
    assert.equal(s0.state.params.reactionGain, 1.0, 'Default Gate 2 Reaction Gain must be 1.0x');
    assert.equal(s0.state.params.seed, 20284884, 'Default PRNG seed must be 20284884');
    assert.ok(s0.png0Len > 5000 && s0.png1Len > 5000, 'WebGPU canvas must render real non-blank imagery');
    assert.equal(s0.changed, true, 'Sequential frames must visibly advance physics');
    await saveShot('01-toychest-mix');

    // Dark-Lab Mode: Click the dedicated lower-right on-screen Studio Light toggle button (#btn-stage-main-light)
    // -> verify glowing sphere radiates physical Planck blackbody point-light illumination with zero GPU errors!
    const darkLab = await page.evaluate(async () => {
      const btn = document.getElementById('btn-stage-main-light');
      const hadZoomBtns = Boolean(document.getElementById('btn-zoom-in') || document.getElementById('btn-zoom-out'));
      const thermalMax = Number(document.getElementById('ctrl-thermal')?.max || 0);
      const waterDepthMax = Number(document.getElementById('ctrl-water-depth')?.max || 0);
      btn?.click();
      window.__ulgDynamicsDemo.setParams({ sphereTempK: 1450 });
      await window.__ulgDynamicsDemo.stepOnce(6);
      const pngDark = window.__ulgDynamicsDemo.capturePng();
      const st = window.__ulgDynamicsDemo.getState();
      const btnOffState = btn?.dataset?.on;
      btn?.click();
      const btnOnAgain = window.__ulgDynamicsDemo.getState().params.mainLight;
      return {
        pngDarkLen: pngDark.length,
        mainLightWas: st.params.mainLight,
        btnOffState,
        btnOnAgain,
        hadZoomBtns,
        thermalMax,
        waterDepthMax,
        gpuErrors: st.gpuErrors
      };
    });
    assert.deepEqual(darkLab.gpuErrors, []);
    assert.equal(darkLab.hadZoomBtns, false, 'Old stage zoom buttons must be replaced by the lower-right light toggle');
    assert.equal(darkLab.thermalMax, 120, 'Thermal Conduction Gain slider max must be 120 (2x previous max)');
    assert.equal(darkLab.waterDepthMax, 24, 'Water Bath Fill Depth slider max must be 24 layers (2x previous max)');
    assert.equal(darkLab.mainLightWas, false);
    assert.equal(darkLab.btnOffState, '0');
    assert.equal(darkLab.btnOnAgain, true);
    assert.ok(darkLab.pngDarkLen > 4000, 'Dark-lab sphere point-light mode must render real illuminated imagery');
    await page.evaluate(async () => {
      window.__ulgDynamicsDemo.setParams({ mainLight: false, sphereTempK: 1450 });
      await window.__ulgDynamicsDemo.stepOnce(2);
    });
    await saveShot('11-dark-lab-sphere-point-light');
    await page.evaluate(() => window.__ulgDynamicsDemo.setParams({ mainLight: true }));

    // Toggle Water Bath Immersion ON for Toychest Mix -> prove independent Water Thermodynamic
    // Coupling (OFF = isothermal vs ON = convective boiling) AND Water Chemical Reactivity
    // (OFF = Na/K/Ca float inertly vs ON = live GPU 2M + 2H2O -> 2MOH + H2↑ with reactionGain=0)!
    const bathOut = await page.evaluate(async () => {
      // 1. Isothermal + Chemically Inert Water Bath on a hot 1,650 K floor
      window.__ulgDynamicsDemo.setParams({
        waterBath: true,
        waterBathLayers: 8,
        waterBathThermal: false,
        waterBathChemical: false,
        reactionGain: 0,
        floorTempK: 1650,
        sphereTempK: 1750,
        thermalGain: 35
      });
      const telOff = await window.__ulgDynamicsDemo.stepOnce(24);
      // 2. Live toggle Water Chemical Reactivity ON (still reactionGain=0!) -> Na/K/Ca in Toychest Mix react!
      window.__ulgDynamicsDemo.setParams({ waterBathChemical: true });
      const telChemOn = await window.__ulgDynamicsDemo.stepOnce(30);
      // 3. Live toggle Water Thermodynamic Coupling ON on hot floor -> water bath boils into rising steam!
      window.__ulgDynamicsDemo.setParams({ waterBathThermal: true });
      const telThermoOn = await window.__ulgDynamicsDemo.stepOnce(44);
      // 4. Verify doubled 24-layer max depth genuinely scales live water bath volume (~2x 12-layer cap)!
      window.__ulgDynamicsDemo.setParams({ waterBathLayers: 24, waterBathThermal: false, waterBathChemical: false });
      const tel24 = await window.__ulgDynamicsDemo.stepOnce(6);
      return {
        telOff,
        telChemOn,
        telThermoOn,
        tel24,
        gpuErrors: window.__ulgDynamicsDemo.getState().gpuErrors
      };
    });
    assert.deepEqual(bathOut.gpuErrors, []);
    assert.ok(bathOut.telOff.sphLiquidCount > 400, `Water Bath immersion must spawn >400 live H2O SPH particles (got ${bathOut.telOff.sphLiquidCount})`);
    assert.ok(bathOut.tel24.sphLiquidCount > 5200, `24-layer deep water bath must genuinely scale beyond old 4,800 cap (got ${bathOut.tel24.sphLiquidCount})`);
    assert.equal(bathOut.telOff.reactionEventCount, 0, `With waterBathChemical=false & reactionGain=0, bath must NOT chemically react (got ${bathOut.telOff.reactionEventCount})`);
    assert.ok(bathOut.telChemOn.reactionEventCount > 0, `Enabling waterBathChemical=true on Toychest Mix (Na/K/Ca in H2O) must trigger live GPU chemical reactions (got ${bathOut.telChemOn.reactionEventCount})`);
    assert.ok(bathOut.telThermoOn.vaporCount > bathOut.telOff.vaporCount, `Enabling waterBathThermal=true on 1,650 K floor must boil water bath into rising steam (thermoOn=${bathOut.telThermoOn.vaporCount} vs off=${bathOut.telOff.vaporCount})`);
    await saveShot('10-toychest-water-bath');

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

    // Alkali + Water Chemical Reaction live UI showcase
    const alkaliUi = await page.evaluate(async () => {
      window.__ulgDynamicsDemo.setPreset('alkali-water-rxn');
      const tel = await window.__ulgDynamicsDemo.stepOnce(44);
      return { tel, gpuErrors: window.__ulgDynamicsDemo.getState().gpuErrors };
    });
    assert.deepEqual(alkaliUi.gpuErrors, []);
    assert.ok(alkaliUi.tel.reactionEventCount > 0, `alkali-water-rxn must trigger live GPU chemical reactions (got ${alkaliUi.tel.reactionEventCount})`);
    await saveShot('07-alkali-water-rxn');

    // Thermite Ignition live UI showcase
    const thermUi = await page.evaluate(async () => {
      window.__ulgDynamicsDemo.setPreset('thermite-ignition');
      const tel = await window.__ulgDynamicsDemo.stepOnce(58);
      return { tel, gpuErrors: window.__ulgDynamicsDemo.getState().gpuErrors };
    });
    assert.deepEqual(thermUi.gpuErrors, []);
    assert.ok(thermUi.tel.reactionEventCount > 0, `thermite-ignition must ignite Al+Fe2O3 on GPU (got ${thermUi.tel.reactionEventCount})`);
    await saveShot('08-thermite-ignition');

    // 10x Max Body Count Stress Proof: 3,200 live rigid bodies inside the EXACT SAME FIXED container!
    const megaUi = await page.evaluate(async () => {
      window.__ulgDynamicsDemo.setPreset('toychest-mix');
      const baseArena = window.__ulgDynamicsDemo.getState().arena;
      window.__ulgDynamicsDemo.setParams({ objectCount: 3200, resolution: 1 });
      const arena3200 = window.__ulgDynamicsDemo.getState().arena;
      const tel = await window.__ulgDynamicsDemo.stepOnce(14);
      // Also verify raising particles/side to 3 does NOT enlarge the container!
      window.__ulgDynamicsDemo.setParams({ objectCount: 64, resolution: 3 });
      const arenaRes3 = window.__ulgDynamicsDemo.getState().arena;
      // Switch back to 3200 for visual screenshot audit
      window.__ulgDynamicsDemo.setParams({ objectCount: 3200, resolution: 1 });
      const telShot = await window.__ulgDynamicsDemo.stepOnce(14);
      return { tel, telShot, baseArena, arena3200, arenaRes3, state: window.__ulgDynamicsDemo.getState() };
    });
    assert.deepEqual(megaUi.state.gpuErrors, []);
    assert.deepEqual(megaUi.arena3200, megaUi.baseArena, `Increasing bodies to 3200 must NOT enlarge container: ${JSON.stringify(megaUi.arena3200)} vs ${JSON.stringify(megaUi.baseArena)}`);
    assert.deepEqual(megaUi.arenaRes3, megaUi.baseArena, `Increasing particles/side to 3 must NOT enlarge container: ${JSON.stringify(megaUi.arenaRes3)} vs ${JSON.stringify(megaUi.baseArena)}`);
    assert.equal(megaUi.tel.bodyCount, 3200, `Expected 3200 rigid bodies, got ${megaUi.tel.bodyCount}`);
    assert.ok(Number.isFinite(megaUi.tel.kineticEnergy) && megaUi.tel.kineticEnergy > 0, '3200-body swarm must have finite active kinetic energy');
    await saveShot('09-mega-3200-bodies');

    // Paper Light Theme + Live URL Parameter Persistence Round-Trip Proof!
    await page.goto(`${BASE_URL}dynamics.html?theme=paper&preset=buoyancy-tank`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgDynamicsDemo), { timeout: 30_000 });
    await page.evaluate(() => window.__ulgDynamicsDemo.stepOnce(14));
    await saveShot('05-paper-light-theme');

    const persistedUrl = await page.evaluate(() => {
      window.__ulgDynamicsDemo.setPreset('thermite-ignition');
      window.__ulgDynamicsDemo.setParams({
        objectCount: 128,
        resolution: 1,
        spawnShape: 'Cylinder',
        spawnMaterialMode: 'selected-only',
        selectedMaterial: 'Cs',
        renderMode: 1,
        mainLight: false,
        waterBath: true,
        waterBathLayers: 9,
        waterBathThermal: true,
        waterBathChemical: true,
        floorTempK: 1120,
        ceilingTempK: 240,
        sphereTempK: 150,
        sphereRadius: 1.7,
        oscillate: false,
        gravityY: -4.2,
        thermalGain: 25,
        fractureGain: 1.5,
        reactionGain: 2.4
      });
      return window.location.href;
    });
    assert.ok(persistedUrl.includes('theme=paper'), `URL must preserve unrelated theme=paper param: ${persistedUrl}`);
    assert.ok(persistedUrl.includes('preset=thermite-ignition') && persistedUrl.includes('count=128') && persistedUrl.includes('bath=1') && persistedUrl.includes('bathThermo=1') && persistedUrl.includes('bathChem=1'), `URL must persist control overrides: ${persistedUrl}`);

    // Reload a fresh page at the exact shared URL and verify EVERY setting restores 1:1!
    await page.goto(persistedUrl, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgDynamicsDemo && window.__ulgDynamicsDemo.getState?.().telemetry), { timeout: 30_000 });
    const restored = await page.evaluate(async () => {
      const tel = await window.__ulgDynamicsDemo.stepOnce(6);
      return {
        state: window.__ulgDynamicsDemo.getState(),
        tel,
        themeMode: document.documentElement.getAttribute('data-ulg-theme-mode')
      };
    });
    assert.equal(restored.themeMode, 'light', 'Preserved theme=paper must restore Paper Light Theme');
    assert.equal(restored.state.presetId, 'thermite-ignition');
    assert.equal(restored.state.params.objectCount, 128);
    assert.equal(restored.state.params.resolution, 1);
    assert.equal(restored.state.params.spawnShape, 'Cylinder');
    assert.equal(restored.state.params.spawnMaterialMode, 'selected-only');
    assert.equal(restored.state.params.selectedMaterial, 'Cs');
    assert.equal(restored.state.params.renderMode, 1);
    assert.equal(restored.state.params.mainLight, false);
    assert.equal(restored.state.params.waterBath, true);
    assert.equal(restored.state.params.waterBathLayers, 9);
    assert.equal(restored.state.params.waterBathThermal, true);
    assert.equal(restored.state.params.waterBathChemical, true);
    assert.equal(restored.state.params.floorTempK, 1120);
    assert.equal(restored.state.params.ceilingTempK, 240);
    assert.equal(restored.state.params.sphereTempK, 150);
    assert.equal(restored.state.params.oscillate, false);
    assert.ok(Math.abs(restored.state.params.gravityY - (-4.2)) < 0.05);
    assert.ok(Math.abs(restored.state.params.reactionGain - 2.4) < 0.05);
    assert.equal(restored.tel.bodyCount, 128);
    assert.ok(restored.tel.sphLiquidCount > 300, `Restored bath=1 URL must boot with live water bath (got ${restored.tel.sphLiquidCount})`);
    assert.deepEqual(restored.state.gpuErrors, []);

    // Mobile 390x844 overflow check
    const mobCtx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } });
    const mobPage = await mobCtx.newPage();
    const mobErrors = [];
    mobPage.on('pageerror', (e) => mobErrors.push(String(e).slice(0, 300)));
    await mobPage.goto(`${BASE_URL}dynamics.html`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await mobPage.waitForFunction(() => Boolean(window.__ulgDynamicsDemo), { timeout: 30_000 });
    const mobCheck = await mobPage.evaluate(async () => {
      await window.__ulgDynamicsDemo.stepOnce(8);
      const d0 = window.__ulgDynamicsDemo.getState().cameraDist;
      // 1. Tap dedicated lower-right Studio Light toggle button on mobile
      const lightBtn = document.getElementById('btn-stage-main-light');
      lightBtn?.click();
      const lightAfterOff = window.__ulgDynamicsDemo.getState().params.mainLight;
      lightBtn?.click();
      const lightAfterOn = window.__ulgDynamicsDemo.getState().params.mainLight;

      // 2. Simulate two-finger touch pinch-apart (zoom in) on the WebGPU canvas
      const cv = document.getElementById('dyn-canvas');
      cv.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 11, clientX: 150, clientY: 400, pointerType: 'touch', bubbles: true }));
      cv.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 12, clientX: 240, clientY: 400, pointerType: 'touch', bubbles: true }));
      cv.dispatchEvent(new PointerEvent('pointermove', { pointerId: 11, clientX: 100, clientY: 400, pointerType: 'touch', bubbles: true }));
      cv.dispatchEvent(new PointerEvent('pointermove', { pointerId: 12, clientX: 290, clientY: 400, pointerType: 'touch', bubbles: true }));
      cv.dispatchEvent(new PointerEvent('pointerup', { pointerId: 11, clientX: 100, clientY: 400, pointerType: 'touch', bubbles: true }));
      cv.dispatchEvent(new PointerEvent('pointerup', { pointerId: 12, clientX: 290, clientY: 400, pointerType: 'touch', bubbles: true }));
      const dPinchIn = window.__ulgDynamicsDemo.getState().cameraDist;

      const clippedButtons = [...document.querySelectorAll('header button, header a, .stage-light-btn')]
        .filter((el) => el.offsetParent !== null)
        .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
        .map((el) => el.textContent?.trim());
      return {
        overflowPx: Math.max(0, document.documentElement.scrollWidth - window.innerWidth),
        clippedButtons,
        d0, dPinchIn, lightAfterOff, lightAfterOn,
        gpuErrors: window.__ulgDynamicsDemo.getState().gpuErrors
      };
    });
    await saveShot('06-mobile-390', mobPage);

    assert.deepEqual(uiErrors, []);
    assert.deepEqual(mobErrors, []);
    assert.equal(mobCheck.overflowPx, 0, `Mobile 390x844 overflowPx=${mobCheck.overflowPx}`);
    assert.deepEqual(mobCheck.clippedButtons, [], `Mobile clipped buttons: ${mobCheck.clippedButtons.join(', ')}`);
    assert.equal(mobCheck.lightAfterOff, false, 'Mobile lower-right Studio Light button must toggle light OFF');
    assert.equal(mobCheck.lightAfterOn, true, 'Mobile lower-right Studio Light button must toggle light back ON');
    assert.ok(mobCheck.dPinchIn < mobCheck.d0 * 0.85, `Mobile two-finger pinch-zoom failed: ${mobCheck.dPinchIn} vs ${mobCheck.d0}`);
    assert.deepEqual(mobCheck.gpuErrors, []);

    await mobCtx.close();
    await ctx.close();
  } finally {
    await browser.close();
  }
});

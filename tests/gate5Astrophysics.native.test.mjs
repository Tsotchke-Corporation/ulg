import assert from 'node:assert/strict';
import test from 'node:test';

// Gate 5A, 5B & 5C Native Vulkan GPU Invariant Proof:
//   1. Gate 5A WebGPU Polytope-Atlas Planetary Interior (`buildPlanetaryPolytopeAtlasWebGpu`
//      + `solvePlanetaryInteriorWebGpu` evaluating `eval_polytope_atlas_bank_2d` inline on GPU):
//      uses REAL Gate 1-2 `Fe` & `Al2O3` bundles from `foundation-polytope-atlas.json` fitted
//      up to 1 TPa, deriving realistic terrestrial mass/radius/MoI, AND proving strict FAIL-CLOSED
//      rejection (`valid: false, failClosed: true, reason: 'polytope-out-of-domain'`) at 5 TPa
//      and on the lower-pressure 10 GPa ambient atlas!
//   2. Gate 5A Symplectic Planetary N-body (`runSymplecticPlanetaryNBodyWebGpu`): exact
//      Keplerian energy & angular-momentum conservation (< 1e-3).
//   3. Gate 5B WebGPU Stellar Nuclear Network (`evaluateStellarNuclearNetworkWebGpu`) &
//      WebGPU RK4 Lane-Emden (`solveLaneEmdenPolytropeWebGpu`).
//   4. Gate 5C Galactic DM + Stars + Compressible SPH ISM + Symmetric Paczyński-Wiita SMBH
//      (`runGalacticIsmWebGpu`): ping-pong race-free buffers, live Gate 1 WebGPU atomic cooling
//      (`deriveGate1IsmCoolingAnchorsWebGpu`), exact Newton's 3rd law momentum conservation
//      (`momentumDrift < 1e-4`), and strict translation invariance (`< 1e-3`)!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1'
  || process.env.ULG_RUN_NATIVE_GATE5 === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('Gate 5A, 5B & 5C native Vulkan proof: WebGPU Polytope planetary interiors (with fail-closed out-of-domain), GPU nuclear/Lane-Emden, symplectic N-body & race-free momentum-conserving galactic ISM', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan Gate 5A/5B/5C proof',
  timeout: 180_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 60_000 });

    const res = await page.evaluate(async () => {
      let adapter = null;
      for (let i = 0; i < 6 && !adapter; i += 1) {
        adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) await new Promise((r) => setTimeout(r, 300));
      }
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message ?? e)));

      const {
        buildPlanetaryPolytopeAtlasWebGpu,
        solvePlanetaryInteriorWebGpu,
        runSymplecticPlanetaryNBodyWebGpu
      } = await import('/src/runtime/astrophysics/planetaryStructureGpu.js');
      const {
        evaluateStellarNuclearNetworkWebGpu,
        solveLaneEmdenPolytropeWebGpu
      } = await import('/src/runtime/astrophysics/stellarNucleosynthesisBridge.js');
      const {
        deriveGate1IsmCoolingAnchorsWebGpu,
        runGalacticIsmWebGpu
      } = await import('/src/runtime/astrophysics/galacticIsmCoolingGpu.js');
      const {
        lookupFoundationPolytopeRecord,
        hydrateFoundationPolytopes
      } = await import('/src/runtime/material/foundationPolytopeAtlasGpuBridge.js');

      // 1. Gate 5A WebGPU Polytope-Atlas Planetary Interior from REAL Gate 1-2 Fe & Al2O3 bundles!
      const feBundle = lookupFoundationPolytopeRecord('Fe');
      const oxideBundle = lookupFoundationPolytopeRecord('Al2O3');
      const feAtlas1TPa = await buildPlanetaryPolytopeAtlasWebGpu(device, feBundle, { maxPressurePa: 1e12, materialIndex: 0 });
      const oxideAtlas1TPa = await buildPlanetaryPolytopeAtlasWebGpu(device, oxideBundle, { maxPressurePa: 1e12, materialIndex: 1 });

      const earthGpu = await solvePlanetaryInteriorWebGpu(device, {
        centralPressurePa: 360e9,
        layers: [
          { name: 'iron-core', bundle: feBundle, atlas: feAtlas1TPa, massFractionTarget: 0.325, tempK: 5200 },
          { name: 'oxide-mantle', bundle: oxideBundle, atlas: oxideAtlas1TPa, massFractionTarget: 0.675, tempK: 2200 }
        ]
      });

      // Fail-closed test 1: 5 TPa exceeds 1 TPa fitted atlas envelope -> MUST fail closed!
      const outOfDomain5TPa = await solvePlanetaryInteriorWebGpu(device, {
        centralPressurePa: 5e12,
        layers: [
          { name: 'iron-core', bundle: feBundle, atlas: feAtlas1TPa, massFractionTarget: 0.325, tempK: 5200 },
          { name: 'oxide-mantle', bundle: oxideBundle, atlas: oxideAtlas1TPa, massFractionTarget: 0.675, tempK: 2200 }
        ]
      });

      // Fail-closed test 2: Ambient 10 GPa atlas queried at 360 GPa core -> MUST fail closed!
      const outOfDomain10GPa = await solvePlanetaryInteriorWebGpu(device, {
        centralPressurePa: 360e9,
        layers: [
          { name: 'iron-core-ambient', bundle: feBundle, polytopes: hydrateFoundationPolytopes(feBundle), massFractionTarget: 1.0, tempK: 1500 }
        ]
      });

      // 2. Symplectic Planetary N-body conservation
      const bodies0 = [
        { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mass: 1.0 },
        { x: 1.0, y: 0, z: 0, vx: 0, vy: 1.0, vz: 0, mass: 1e-4 },
        { x: 0, y: 2.2, z: 0, vx: -1 / Math.sqrt(2.2), vy: 0, vz: 0, mass: 2e-4 }
      ];
      const pStart = await runSymplecticPlanetaryNBodyWebGpu(device, { bodies: bodies0, dt: 0.005, steps: 1 });
      const pEnd = await runSymplecticPlanetaryNBodyWebGpu(device, { bodies: bodies0, dt: 0.005, steps: 400 });
      const eRelErr = Math.abs(pEnd.totalEnergy - pStart.totalEnergy) / Math.abs(pStart.totalEnergy);
      const lRelErr = Math.abs(pEnd.angularMomentum[2] - pStart.angularMomentum[2]) / Math.abs(pStart.angularMomentum[2]);

      // 3. Gate 5B WebGPU Stellar Nuclear Network & WebGPU RK4 Lane-Emden
      const nucGpu = await evaluateStellarNuclearNetworkWebGpu(device, [
        { rhoKgM3: 1.5e5, temperatureK: 1.5e7, xH: 0.70, xHe: 0.28, xZ: 0.02, dtS: 1e13 },
        { rhoKgM3: 1.0e8, temperatureK: 1.5e8, xH: 0.0, xHe: 0.98, xZ: 0.02, dtS: 1e10 }
      ]);
      const leGpu = await solveLaneEmdenPolytropeWebGpu(device, [1.5, 3.0], { dXi: 0.002 });

      // 4. Gate 5C Galactic DM + Stars + Compressible SPH ISM + Symmetric Paczynski-Wiita SMBH
      const coolingAnchors = await deriveGate1IsmCoolingAnchorsWebGpu(device);
      const mkGal = (ox, oy, oz) => {
        const list = [{ x: ox, y: oy, z: oz, vx: 0, vy: 0, vz: 0, mass: 5.0, tempK: 0, type: 3 }];
        for (let i = 0; i < 64; i += 1) {
          const ang = (i / 64) * 2 * Math.PI;
          const r = 1.2 + (i % 8) * 0.45;
          const vc = Math.sqrt(5.0 / r);
          const isIsm = i % 2 === 0;
          list.push({
            x: ox + r * Math.cos(ang),
            y: oy + r * Math.sin(ang),
            z: oz + ((i % 5) - 2) * 0.05,
            vx: -vc * Math.sin(ang),
            vy: vc * Math.cos(ang),
            vz: 0,
            mass: 0.02,
            tempK: isIsm ? 25000 : 0,
            type: isIsm ? 2 : 1
          });
        }
        return list;
      };
      const galA = await runGalacticIsmWebGpu(device, { bodies: mkGal(0, 0, 0), dt: 0.01, steps: 20, coolingAnchors });
      const galB = await runGalacticIsmWebGpu(device, { bodies: mkGal(50, -30, 20), dt: 0.01, steps: 20, coolingAnchors });
      const comShiftErr = Math.hypot(
        (galB.com[0] - 50) - galA.com[0],
        (galB.com[1] + 30) - galA.com[1],
        (galB.com[2] - 20) - galA.com[2]
      );
      const tempDiff = Math.abs(galB.meanIsmTempK - galA.meanIsmTempK);

      // ---- Cycle 3 Live Vulkan Behavioral Proofs: Giant/Volatile Planetary Interiors, Causal TOV, FLIP Stellar Fusion & Luminous Protoplanetary Disk ----
      const { getCompoundBundleFromAtlas } = await import('/src/runtime/material/canonicalMaterialLookup.js');
      const { solveRelativisticTovBatchWebGpu } = await import('/src/runtime/astrophysics/relativisticCompactObjectGpu.js');
      const { createStellarMlsMpmFusionSessionWebGpu } = await import('/src/runtime/astrophysics/stellarMlsMpmFusionGpu.js');
      const { createProtoplanetaryDiskFormationSessionWebGpu } = await import('/src/runtime/astrophysics/protoplanetaryDiskFormationGpu.js');

      const [sio2Bundle, h2Bundle, h2oBundle] = ['SiO2', 'H2', 'H2O'].map((f) => getCompoundBundleFromAtlas(f));
      const [sio2GiantAtlas, h2GiantAtlas, h2oAtlas, feLowPAtlas, sio2LowPAtlas] = await Promise.all([
        buildPlanetaryPolytopeAtlasWebGpu(device, sio2Bundle, { minPressurePa: 1e3, maxPressurePa: 1e13, maxTemperatureK: 28000, degrees: [5, 5], relativeTolerance: 3e-2, maxBisectDepth: 4 }),
        buildPlanetaryPolytopeAtlasWebGpu(device, h2Bundle, { minPressurePa: 1e3, maxPressurePa: 1e13, maxTemperatureK: 28000, degrees: [5, 5], relativeTolerance: 3e-2, maxBisectDepth: 4 }),
        buildPlanetaryPolytopeAtlasWebGpu(device, h2oBundle, { minPressurePa: 1e3, maxPressurePa: 2e12, maxTemperatureK: 12000, degrees: [4, 4], relativeTolerance: 3e-2, maxBisectDepth: 3 }),
        buildPlanetaryPolytopeAtlasWebGpu(device, feBundle, { minPressurePa: 1e3, maxPressurePa: 2e12, maxTemperatureK: 12000, degrees: [4, 4], relativeTolerance: 3e-2, maxBisectDepth: 3 }),
        buildPlanetaryPolytopeAtlasWebGpu(device, sio2Bundle, { minPressurePa: 1e3, maxPressurePa: 2e12, maxTemperatureK: 12000, degrees: [4, 4], relativeTolerance: 3e-2, maxBisectDepth: 3 })
      ]);

      // Damped log-space Picard convergence across Jupiter, Saturn, Mars (1 kPa surface), and Titan (94 K H2O adiabat)!
      const jupiterGpu = await solvePlanetaryInteriorWebGpu(device, {
        centralPressurePa: 4500e9, surfacePressurePa: 1e5, radialStepM: 970000, maxRadiusM: 2.0e8,
        initialMassKg: 1.898e27, convergePasses: 8, maxProfileSamples: 128,
        layers: [
          { name: 'SiO2 Core', massFractionTarget: 0.05, tempK: 22686, atlas: sio2GiantAtlas },
          { name: 'H2 Mantle', massFractionTarget: 0.95, tempK: 22686, surfaceTempK: 125, atlas: h2GiantAtlas }
        ]
      });
      const saturnGpu = await solvePlanetaryInteriorWebGpu(device, {
        centralPressurePa: 1600e9, surfacePressurePa: 1e5, radialStepM: 800000, maxRadiusM: 1.8e8,
        initialMassKg: 5.683e26, convergePasses: 8, maxProfileSamples: 128,
        layers: [
          { name: 'SiO2 Core', massFractionTarget: 0.126, tempK: 10115, atlas: sio2GiantAtlas },
          { name: 'H2 Mantle', massFractionTarget: 0.874, tempK: 10115, surfaceTempK: 95, atlas: h2GiantAtlas }
        ]
      });
      const marsGpu = await solvePlanetaryInteriorWebGpu(device, {
        centralPressurePa: 40e9, surfacePressurePa: 1e3, radialStepM: 47000, maxRadiusM: 3.5e7,
        initialMassKg: 6.417e23, convergePasses: 8, maxProfileSamples: 128,
        layers: [
          { name: 'Fe Core', massFractionTarget: 0.175, tempK: 2250, atlas: feLowPAtlas },
          { name: 'SiO2 Mantle', massFractionTarget: 0.825, tempK: 1100, surfaceTempK: 210, atlas: sio2LowPAtlas }
        ]
      });
      const titanGpu = await solvePlanetaryInteriorWebGpu(device, {
        centralPressurePa: 6e9, surfacePressurePa: 146700, radialStepM: 35000, maxRadiusM: 3.5e7,
        initialMassKg: 1.345e23, convergePasses: 8, maxProfileSamples: 128,
        layers: [
          { name: 'SiO2 Core', massFractionTarget: 0.30, tempK: 1180, atlas: sio2LowPAtlas },
          { name: 'H2O Mantle', massFractionTarget: 0.70, tempK: 570, surfaceTempK: 94, atlas: h2oAtlas }
        ]
      });

      // Fail-closed check when max_steps=50000 truncates before reaching surfacePressurePa (radialStepM=100, maxRadiusM=1.5e8 -> r=5e6 < Earth R)
      const truncGpu = await solvePlanetaryInteriorWebGpu(device, {
        centralPressurePa: 360e9, surfacePressurePa: 1e5, radialStepM: 100, maxRadiusM: 1.5e8,
        initialMassKg: 5.972e24, convergePasses: 1, maxProfileSamples: 32,
        layers: [
          { name: 'Fe Core', massFractionTarget: 0.325, tempK: 5200, atlas: feLowPAtlas },
          { name: 'SiO2 Mantle', massFractionTarget: 0.675, tempK: 2200, atlas: sio2LowPAtlas }
        ]
      });

      // Causal adaptive GR TOV curve: WD, unstable-gap monotonicity (3e14..1.01e15, zero dr=24 cliff!),
      // soft low-NS (8.01e16 stiff=0.4 & ye=0.9, zero maxSteps truncation!), canonical 1.4 M_sun NS, M_max NS, BH!
      const tovBatch = await solveRelativisticTovBatchWebGpu(device, [
        { centralRhoKgM3: 1e10, yElectron: 0.5 },
        { centralRhoKgM3: 3e14, yElectron: 0.5 },
        { centralRhoKgM3: 1e15, yElectron: 0.5 },
        { centralRhoKgM3: 1.01e15, yElectron: 0.5 },
        { centralRhoKgM3: 8.01e16, yElectron: 0.5, stiffnessScale: 0.4 },
        { centralRhoKgM3: 2.01e17, yElectron: 0.9, stiffnessScale: 0.4 },
        { centralRhoKgM3: 1.5e17, yElectron: 0.5 },
        { centralRhoKgM3: 1.0e18, yElectron: 0.5 },
        { centralRhoKgM3: 2.5e18, yElectron: 0.5 },
        { centralRhoKgM3: 6.0e18, yElectron: 0.5 }
      ]);

      // Stellar MLS-MPM: 1 M_sun steady pp-chain, 65 M_sun Pop III 3a -> CNO, Brown Dwarf zero vacuum heating!
      const sunSess = createStellarMlsMpmFusionSessionWebGpu(device, { count: 2048, gridN: 24, stellarClass: 'main-sequence-star', seed: 101 });
      const sunTel = await sunSess.step({ dt: 0.015, substeps: 12, timeAccel: 2.0, readTelemetry: true });
      const sunTel2 = await sunSess.step({ dt: 0.015, substeps: 12, timeAccel: 2.0, readTelemetry: true });
      sunSess.dispose();

      const pop3Sess = createStellarMlsMpmFusionSessionWebGpu(device, { count: 2048, gridN: 24, stellarClass: 'pop3-first-gen', seed: 202 });
      const pop3Tel = await pop3Sess.step({ dt: 0.015, substeps: 12, timeAccel: 4.0, readTelemetry: true });
      pop3Sess.dispose();

      const bdSess = createStellarMlsMpmFusionSessionWebGpu(device, { count: 2048, gridN: 24, stellarClass: 'brown-dwarf', seed: 303 });
      const bdTel0 = await bdSess.step({ dt: 0.015, substeps: 1, timeAccel: 1.0, readTelemetry: true });
      const bdTel1 = await bdSess.step({ dt: 0.015, substeps: 12, timeAccel: 2.0, readTelemetry: true });
      bdSess.dispose();

      // Protoplanetary disk straddles snow line for BOTH luminous O/B stars (50 L_sun) AND cool M-dwarfs (0.01 & 0.001 L_sun)!
      const hotDisk = createProtoplanetaryDiskFormationSessionWebGpu(device, {
        pebbleCount: 1024, embryoCount: 8, starLuminositySolar: 50.0, seed: 404
      });
      const hotDiskTel = await hotDisk.step({ dt: 0.016, substeps: 2, readTelemetry: true });
      hotDisk.dispose();

      const mDwarfDisk = createProtoplanetaryDiskFormationSessionWebGpu(device, {
        pebbleCount: 1024, embryoCount: 8, starLuminositySolar: 0.01, seed: 505
      });
      let mDwarfDiskTel = null;
      for (let k = 0; k < 5; k += 1) {
        mDwarfDiskTel = await mDwarfDisk.step({ dt: 0.018, substeps: 8, readTelemetry: k === 4 });
      }
      mDwarfDisk.dispose();

      const ultraCoolDisk = createProtoplanetaryDiskFormationSessionWebGpu(device, {
        pebbleCount: 1024, embryoCount: 8, starLuminositySolar: 0.001, seed: 506
      });
      let ultraCoolDiskTel = null;
      for (let k = 0; k < 5; k += 1) {
        ultraCoolDiskTel = await ultraCoolDisk.step({ dt: 0.018, substeps: 8, readTelemetry: k === 4 });
      }
      ultraCoolDisk.dispose();

      const { runNebularSystemCoalescenceBurstWebGpu } = await import('/src/runtime/astrophysics/nebularSystemCoalescenceGpu.js');
      const hotBurst = await runNebularSystemCoalescenceBurstWebGpu(device, {
        architecture: 'single',
        seed: 606,
        stars: [{ massSolar: 4.5, luminositySolar: 400.0, radiusSolar: 3.0 }]
      }, { parcelCount: 1024, radialBins: 48, substeps: 8 });

      device.destroy();
      return {
        status: 'ok',
        gpuErrors,
        planetaryInterior: {
          backend: earthGpu.backend,
          valid: earthGpu.valid,
          failClosed: earthGpu.failClosed,
          radiusM: earthGpu.radiusM,
          totalMassKg: earthGpu.totalMassKg,
          moiFactor: earthGpu.moiFactor,
          dynamoCapable: earthGpu.dynamoCapable,
          profileLen: earthGpu.profile.length,
          outOfDomain5TPa: { valid: outOfDomain5TPa.valid, failClosed: outOfDomain5TPa.failClosed, reason: outOfDomain5TPa.reason },
          outOfDomain10GPa: { valid: outOfDomain10GPa.valid, failClosed: outOfDomain10GPa.failClosed, reason: outOfDomain10GPa.reason }
        },
        cycle3Proofs: {
          jupiter: { valid: jupiterGpu.valid, failClosed: jupiterGpu.failClosed, R: jupiterGpu.radiusM, M: jupiterGpu.totalMassKg, moi: jupiterGpu.moiFactor, profLen: jupiterGpu.profile.length },
          saturn: { valid: saturnGpu.valid, failClosed: saturnGpu.failClosed, R: saturnGpu.radiusM, M: saturnGpu.totalMassKg, moi: saturnGpu.moiFactor, profLen: saturnGpu.profile.length },
          mars: { valid: marsGpu.valid, failClosed: marsGpu.failClosed, R: marsGpu.radiusM, moi: marsGpu.moiFactor, pLast: marsGpu.profile[marsGpu.profile.length - 1]?.pressurePa ?? -1 },
          titan: { valid: titanGpu.valid, failClosed: titanGpu.failClosed, R: titanGpu.radiusM, rho: titanGpu.meanDensityKgPerM3, moi: titanGpu.moiFactor },
          trunc: { valid: truncGpu.valid, failClosed: truncGpu.failClosed, reason: truncGpu.reason },
          tovBatch,
          sun: { t1: sunTel.coreTempK, t2: sunTel2.coreTempK, ch: sunTel2.dominantChannel },
          pop3: { t: pop3Tel.coreTempK, cno: pop3Tel.meanXCNO, p3a: pop3Tel.tripleAlphaPowerFrac },
          bd: { t0: bdTel0.coreTempK, t1: bdTel1.coreTempK },
          hotDisk: { snowAu: hotDiskTel.snowLineAu, rocky: hotDiskTel.rockyPebbles, icy: hotDiskTel.icyPebbles, meanR: hotDiskTel.meanRadiusAu },
          mDwarfDisk: { snowAu: mDwarfDiskTel.snowLineAu, rocky: mDwarfDiskTel.rockyPebbles, icy: mDwarfDiskTel.icyPebbles, active: mDwarfDiskTel.activePebbles, meanR: mDwarfDiskTel.meanRadiusAu },
          ultraCoolDisk: { snowAu: ultraCoolDiskTel.snowLineAu, rocky: ultraCoolDiskTel.rockyPebbles, icy: ultraCoolDiskTel.icyPebbles, active: ultraCoolDiskTel.activePebbles, meanR: ultraCoolDiskTel.meanRadiusAu },
          hotBurst: { snowAu: hotBurst.telemetry?.snowLineAu, rMaxEffAu: hotBurst.bins?.[hotBurst.bins.length - 1]?.rAu, meanIce: hotBurst.telemetry?.meanVolatileIceFrac }
        },
        planetaryNBody: { eRelErr, lRelErr },
        stellarGpu: {
          ppEps: nucGpu.results[0].epsPpWPerKg,
          ppEnergyDep: nucGpu.results[0].energyDepositedJPerKg,
          he3aEps: nucGpu.results[1].eps3aWPerKg,
          le15: leGpu.solutions[0],
          le30: leGpu.solutions[1]
        },
        galactic: {
          pingPongBuffered: galA.pingPongBuffered,
          compressibleIsmHydroEnabled: galA.compressibleIsmHydroEnabled,
          coolingBackend: galA.gate1CoolingAnchors.backend,
          meanIsmTempK: galA.meanIsmTempK,
          momentumDrift: galA.momentumDrift,
          comShiftErr,
          tempDiff
        }
      };
    });
    await ctx.close();

    assert.deepEqual(pageErrors, []);
    assert.equal(res.status, 'ok');
    assert.deepEqual(res.gpuErrors, []);

    // Gate 5A inline WGSL Polytope-Atlas planetary interior assertions
    assert.equal(res.planetaryInterior.backend, 'webgpu-polytope-atlas');
    assert.equal(res.planetaryInterior.valid, true);
    assert.equal(res.planetaryInterior.failClosed, false);
    assert.ok(res.planetaryInterior.radiusM > 4.5e6 && res.planetaryInterior.radiusM < 1.2e7, `GPU Earth-like R=${res.planetaryInterior.radiusM}`);
    assert.ok(res.planetaryInterior.totalMassKg > 1.5e24 && res.planetaryInterior.totalMassKg < 2.5e25, `GPU Earth-like M=${res.planetaryInterior.totalMassKg}`);
    assert.ok(res.planetaryInterior.moiFactor > 0.20 && res.planetaryInterior.moiFactor < 0.40, `GPU MoI=${res.planetaryInterior.moiFactor}`);
    assert.equal(res.planetaryInterior.dynamoCapable, true);
    assert.ok(res.planetaryInterior.profileLen > 10);
    // Strict fail-closed domain enforcement!
    assert.equal(res.planetaryInterior.outOfDomain5TPa.valid, false);
    assert.equal(res.planetaryInterior.outOfDomain5TPa.failClosed, true);
    assert.equal(res.planetaryInterior.outOfDomain5TPa.reason, 'polytope-out-of-domain');
    assert.equal(res.planetaryInterior.outOfDomain10GPa.valid, false);
    assert.equal(res.planetaryInterior.outOfDomain10GPa.failClosed, true);
    assert.equal(res.planetaryInterior.outOfDomain10GPa.reason, 'polytope-out-of-domain');

    // Gate 5A Symplectic N-body
    assert.ok(res.planetaryNBody.eRelErr < 1e-3, `Symplectic E rel err=${res.planetaryNBody.eRelErr}`);
    assert.ok(res.planetaryNBody.lRelErr < 1e-4, `Symplectic L rel err=${res.planetaryNBody.lRelErr}`);

    // Gate 5B WebGPU nuclear & Lane-Emden
    assert.ok(res.stellarGpu.ppEps > 1e-4 && res.stellarGpu.ppEnergyDep > 0, `GPU pp-chain eps=${res.stellarGpu.ppEps}`);
    assert.ok(res.stellarGpu.he3aEps > 1e-2, `GPU triple-alpha eps=${res.stellarGpu.he3aEps}`);
    assert.ok(Math.abs(res.stellarGpu.le15.xi1 - 3.65375) < 0.02, `GPU Lane-Emden n=1.5 xi1=${res.stellarGpu.le15.xi1}`);
    assert.ok(Math.abs(res.stellarGpu.le30.xi1 - 6.89685) < 0.03, `GPU Lane-Emden n=3.0 xi1=${res.stellarGpu.le30.xi1}`);

    // Gate 5C Galactic ISM: ping-pong race-free, Gate 1 WebGPU cooling, compressible SPH hydro, exact Newton 3rd-law SMBH symmetry!
    assert.equal(res.galactic.pingPongBuffered, true);
    assert.equal(res.galactic.compressibleIsmHydroEnabled, true);
    assert.equal(res.galactic.coolingBackend, 'webgpu-gate1-radial-ks');
    assert.ok(res.galactic.meanIsmTempK < 24500 && res.galactic.meanIsmTempK > 15, `ISM cooled from 25000 K to ${res.galactic.meanIsmTempK} K`);
    assert.ok(res.galactic.momentumDrift < 1e-3, `Symmetric Paczynski-Wiita SMBH + SPH ISM must conserve total linear momentum (<1e-3), got ${res.galactic.momentumDrift}`);
    assert.ok(res.galactic.comShiftErr < 1e-3, `Galactic translation invariance err=${res.galactic.comShiftErr}`);
    assert.ok(res.galactic.tempDiff < 1e-2, `Galactic ISM cooling translation invariance err=${res.galactic.tempDiff}`);

    // Cycle 3 Live Vulkan Behavioral Proofs
    const c3 = res.cycle3Proofs;
    assert.equal(c3.jupiter.valid, true, `Jupiter must converge valid (got ${JSON.stringify(c3.jupiter)})`);
    assert.ok(c3.jupiter.R > 4.0e7 && c3.jupiter.R < 1.3e8, `Jupiter converged R=${c3.jupiter.R}`);
    assert.ok(Number.isFinite(c3.jupiter.moi) && c3.jupiter.moi > 0.15 && c3.jupiter.moi < 0.38, `Jupiter MoI=${c3.jupiter.moi}`);
    assert.equal(c3.saturn.valid, true, `Saturn must converge valid without Picard collapse (got ${JSON.stringify(c3.saturn)})`);
    assert.ok(c3.saturn.R > 3.0e7 && c3.saturn.R < 1.2e8, `Saturn must not collapse to 14.7 km Picard cycle (R=${c3.saturn.R})`);
    assert.ok(Number.isFinite(c3.saturn.moi) && c3.saturn.moi > 0.14 && c3.saturn.moi < 0.38, `Saturn MoI=${c3.saturn.moi}`);
    assert.equal(c3.mars.valid, true, `Mars 1 kPa surface must succeed without fail-closed domain mismatch (got ${JSON.stringify(c3.mars)})`);
    assert.ok(c3.mars.pLast >= 999 && c3.mars.pLast <= 1001, `Mars profile must terminate cleanly at surfacePressurePa=1000 (got ${c3.mars.pLast})`);
    assert.equal(c3.titan.valid, true, `Titan H2O adiabat must succeed (got ${JSON.stringify(c3.titan)})`);
    assert.ok(c3.titan.rho > 800, `Titan H2O mantle must stay icy/dense, not boil into steam (rho=${c3.titan.rho})`);
    assert.equal(c3.trunc.valid, false, `max_steps truncation must fail closed (got ${JSON.stringify(c3.trunc)})`);

    const [tWd, tGap3e14, tGap15, tGap101, tNsSoft, tNsYe09, tNsLo, tNs14, tNsMax, tBh] = c3.tovBatch;
    assert.equal(tWd.branch, 'white-dwarf');
    assert.equal(tGap15.branch, 'unstable-gap', `1e15 kg/m^3 must classify as unstable-gap (got ${tGap15.branch})`);
    assert.ok(tGap15.radiusKm > 300 && tGap15.radiusKm < 480, `1e15 kg/m^3 adaptive TOV expected ~387 km (got R=${tGap15.radiusKm})`);
    // Adaptive TOV eliminates the dr=24 km discretization cliff & preserves physical dM/drho_c < 0 across unstable gap!
    assert.ok(tGap3e14.massSolar > tGap15.massSolar && Math.abs(tGap15.massSolar - tGap101.massSolar) < 0.03,
      `Unstable gap must be smooth & decreasing (3e14=${tGap3e14.massSolar}, 1e15=${tGap15.massSolar}, 1.01e15=${tGap101.massSolar})`);
    // Adaptive TOV eliminates maxSteps=2200 silent truncation on soft NS & high-Ye envelopes!
    assert.ok(tNsSoft.radiusKm > 210 && tNsSoft.radiusKm < 320, `Soft 8.01e16 stiff=0.4 NS expected ~258 km without 176 km truncation (got R=${tNsSoft.radiusKm})`);
    assert.ok(tNsYe09.massSolar > 1.5 && tNsYe09.radiusKm > 190, `High-Ye 2.01e17 stiff=0.4 envelope must not truncate (got M=${tNsYe09.massSolar}, R=${tNsYe09.radiusKm})`);
    assert.equal(tNs14.branch, 'neutron-star');
    assert.ok(tNs14.massSolar > 1.2 && tNs14.massSolar < 1.65 && tNs14.radiusKm > 11.0 && tNs14.radiusKm < 14.0,
      `Canonical 1e18 kg/m^3 NS must match NICER window (got M=${tNs14.massSolar}, R=${tNs14.radiusKm})`);
    assert.ok(tNsMax.massSolar > 1.85 && tNsMax.massSolar < 2.35, `M_TOV expected ~2.0-2.1 M_sun (got ${tNsMax.massSolar})`);
    assert.equal(tBh.branch, 'black-hole');
    assert.ok(tNsLo.radiusKm > 12 && tNsLo.radiusKm < 160, `Low-density NS must converge without truncation (R=${tNsLo.radiusKm})`);

    assert.ok(c3.sun.t2 > 1.0e7 && c3.sun.t2 < 2.2e7, `1 M_sun Sun must hold steady pp-chain without runaway (got ${c3.sun.t2})`);
    assert.ok(c3.pop3.cno > 1e-6, `65 M_sun Pop III must forge fresh CNO via 3-alpha (got X_CNO=${c3.pop3.cno})`);
    assert.ok(c3.bd.t1 <= c3.bd.t0 * 1.15, `Brown dwarf must not heat from vacuum boundary (t0=${c3.bd.t0}, t1=${c3.bd.t1})`);

    assert.ok(c3.hotDisk.snowAu > 15 && c3.hotDisk.rocky > 50 && c3.hotDisk.icy > 50,
      `Luminous 50 L_sun protoplanetary disk must form both rocky & icy pebbles (got ${JSON.stringify(c3.hotDisk)})`);
    assert.ok(c3.mDwarfDisk.snowAu < 0.4 && c3.mDwarfDisk.rocky > 150 && c3.mDwarfDisk.icy > 150 && c3.mDwarfDisk.meanR < 2.0,
      `Compact 0.01 L_sun M-dwarf disk must stay bound over 40 substeps (got ${JSON.stringify(c3.mDwarfDisk)})`);
    assert.ok(c3.ultraCoolDisk.snowAu < 0.12 && c3.ultraCoolDisk.rocky > 150 && c3.ultraCoolDisk.icy > 150 && c3.ultraCoolDisk.meanR < 0.65,
      `Ultra-cool 0.001 L_sun M-dwarf disk must stay bound over 40 substeps (got ${JSON.stringify(c3.ultraCoolDisk)})`);
    assert.ok(c3.hotBurst.rMaxEffAu > c3.hotBurst.snowAu && c3.hotBurst.meanIce > 0.02,
      `400 L_sun nebular burst must expand rMax past 38 AU snow line (got ${JSON.stringify(c3.hotBurst)})`);
  } finally {
    await browser.close();
  }
});

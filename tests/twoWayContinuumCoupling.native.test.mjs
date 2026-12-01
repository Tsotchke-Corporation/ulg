import test from 'node:test';
import assert from 'node:assert/strict';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('Self-Adversarial 2-Way GPU Continuum Coupling & Live Studio Universal A3 (Native Vulkan WebGPU)', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan 2-way continuum proof',
  timeout: 180_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });
  const errors = [];

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`console.error: ${m.text()}`);
    });
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });
    const res = await page.evaluate(async () => {
      const adapter = await navigator.gpu.requestAdapter();
      const device = await adapter.requestDevice();
      const gpuErrs = [];
      device.addEventListener('uncapturederror', (ev) => gpuErrs.push(String(ev.error?.message || ev.error)));

      const { createLocomotive242A1SessionWebGpu } = await import('/src/runtime/steam/locomotive242A1Gpu.js');
      const { createTokamakFusionSessionWebGpu } = await import('/src/runtime/plasma/tokamakFusionGpu.js');
      const { createStellaratorFusionSessionWebGpu } = await import('/src/runtime/plasma/stellaratorFusionGpu.js');
      const { createParticleAcceleratorSessionWebGpu } = await import('/src/runtime/plasma/particleAcceleratorGpu.js');
      const { createMachineMaterialsSessionWebGpu } = await import('/src/runtime/nuclear/infrastructureMachineMaterialsGpu.js');
      const { createSuperconductingMagneticsSessionWebGpu } = await import('/src/runtime/em/superconductingMagneticsGpu.js');
      const { createMachineSolidAssemblySessionWebGpu } = await import('/src/runtime/solid/machineSolidAssemblyCompiler.js');
      const { stableOpticalMaterialId } = await import('/src/runtime/material/opticalGpuBuffers.js');
      const {
        encodeSphThermalRegionalClosureScheduleTick,
        destroySphThermalRegionalClosureResources
      } = await import('/src/runtime/sph/sphThermalRegionalClosureGpu.js');

      // ---- PROOF 1: Locomotive 2-Way Boiler Rupture -> Real GPU Choked Sonic Depressurization! ----
      const loco = createLocomotive242A1SessionWebGpu(device, {
        initialBoilerBar: 20.0,
        initialFireboxTempK: 1350.0,
        coalStokerFrac: 0.75,
        damperFrac: 0.85,
        regulatorFrac: 0.0,
        injectorFrac: 0.45,
        particleCount: 1536,
        compactMobile: true
      });
      let lTelIntact = null;
      for (let i = 0; i < 4; i += 1) {
        lTelIntact = await loco.step({ substeps: 2, dtS: 0.08, readTelemetry: true });
      }
      const lSolids = loco.getMachineSolidSession();
      // Induce real 3D Fe97Ni3 boiler barrel + Cu firebox burst on the volumetric continuum solver, then step live locomotive!
      lSolids.setLoads({ gpuCoupled: false, internalPressureMPa: 32.0 });
      let burstTel = null;
      for (let i = 0; i < 6; i += 1) {
        burstTel = await lSolids.step({ substeps: 3, dtS: 0.08, iterations: 40, readTelemetry: true });
      }
      let lTelBreach = null;
      for (let i = 0; i < 6; i += 1) {
        lTelBreach = await loco.step({ substeps: 2, dtS: 0.12, readTelemetry: true });
      }
      loco.dispose();

      // ---- PROOF 2: Tokamak 2-Way W Divertor Melt -> Real GPU W Impurity Influx & Core Radiative Cooling! ----
      const tokMach = createMachineMaterialsSessionWebGpu(device, {
        facility: 'tokamak',
        geom: { R0: 6.2, a: 2.0, kappa: 1.7, delta: 0.33, B0: 5.3, Ip: 15.0 }
      });
      const tok = createTokamakFusionSessionWebGpu(device, {
        particleCount: 2048,
        toroidalFieldB0T: 5.3,
        plasmaCurrentMA: 15.0,
        auxHeatingMW: 50.0
      });
      tok.attachBiotSavartGrid(tokMach);
      let tokNom = null;
      for (let i = 0; i < 5; i += 1) {
        await tokMach.step({ substeps: 2, dtS: 0.05, readTelemetry: i === 4 });
        tokNom = await tok.step({ substeps: 3, dtPic: 0.012, dtMacroS: 0.08, readTelemetry: true });
      }
      const tokSolids = tok.getMachineSolidSession();
      const tokNomSol = tokSolids.getTelemetry();
      // Melt the 3D volumetric W divertor directly (authentic disruption volumetric heat flux), then run live Tokamak plasma!
      tokSolids.setLoads({ gpuCoupled: false, roleHeatMWPerM3: [0, 0, 0, 18000.0], roleSinkT: [4.2, 4.2, 540, 4200], roleHConv: [400, 400, 150, 20] });
      let tokMeltSol = null;
      for (let i = 0; i < 8; i += 1) {
        tokMeltSol = await tokSolids.step({ substeps: 4, dtS: 0.12, readTelemetry: true });
      }
      let tokQuench = null;
      for (let i = 0; i < 10; i += 1) {
        tokQuench = await tok.step({ substeps: 3, dtPic: 0.012, dtMacroS: 0.14, readTelemetry: true });
      }
      tok.dispose();
      tokMach.dispose();

      // ---- PROOF 3: Superconducting Coil Casing Fracture -> Real GPU Arc-Fault Current & B(x) Collapse! ----
      const sc = createSuperconductingMagneticsSessionWebGpu(device, {
        facility: 'accelerator',
        geom: { ringR: 8.2, pipeR: 0.72, dipoleFieldT: 8.33, quadGradientTM: 220.0 }
      });
      const lhcSol = createMachineSolidAssemblySessionWebGpu(device, {
        facility: 'accelerator',
        geom: { ringR: 8.2, pipeR: 0.72 }
      });
      sc.attachMachineSolidFeedback(lhcSol.getFeedbackBuffer());
      const scNom = await sc.step({ substeps: 2, dtS: 0.04, updateFieldGrid: true, readTelemetry: true });
      // Over-stress LHC 240 mm austenitic collar + iron yoke cold mass until 3D continuum fracture creates a real structural breach!
      lhcSol.setLoads({ gpuCoupled: false, lorentzPressureMPa: 260.0, bFieldT: 25.5 });
      let lhcBurst = null;
      for (let i = 0; i < 6; i += 1) {
        lhcBurst = await lhcSol.step({ substeps: 3, dtS: 0.08, iterations: 40, readTelemetry: true });
      }
      let scAfter = null;
      for (let i = 0; i < 10; i += 1) {
        scAfter = await sc.step({ substeps: 4, dtS: 0.08, updateFieldGrid: i === 9, readTelemetry: i === 9 });
      }
      lhcSol.dispose();
      sc.dispose();

      // ---- PROOF 4: Accelerator Live GPU TM_010 Nb RF Cavity Buffer + Live 3D W Collimator 2-Way Heating! ----
      const accMach = createMachineMaterialsSessionWebGpu(device, {
        facility: 'accelerator',
        geom: { ringR: 8.2, pipeR: 0.72, dipoleFieldT: 8.33, quadGradientTM: 220.0 }
      });
      const acc = createParticleAcceleratorSessionWebGpu(device, {
        particleCount: 2048,
        dipoleFieldT: 8.33,
        quadGradientTM: 220.0,
        allowRespawn: false
      });
      acc.attachBiotSavartGrid(accMach);
      const accRole3Count = acc.getMachineSolidSession().assembly.roleTetCounts[3];
      await accMach.step({ substeps: 2, dtS: 0.04, readTelemetry: true });
      let accTel = null;
      for (let i = 0; i < 4; i += 1) {
        accTel = await acc.step({ substeps: 4, dtPic: 0.012, readTelemetry: true });
      }
      const accCollNomK = accTel.collimatorTempK;
      // Trigger REAL superconducting dipole coil quench in accMach -> live Biot-Savart B(x) collapses -> beam scrapes 3D W collimator!
      accMach.triggerCoilQuenchTest();
      let accScraped = null;
      for (let i = 0; i < 10; i += 1) {
        await accMach.step({ substeps: 4, dtS: 0.08, readTelemetry: i % 2 === 1 });
        accScraped = await acc.step({ substeps: 4, dtPic: 0.012, readTelemetry: true });
      }
      const accSolidRole3MaxK = acc.getMachineSolidSession().getTelemetry().roleMaxTempK[3];
      const rfBuf = accMach.getRfCavityFieldBuffer();
      const rfStage = device.createBuffer({ size: 64 * 16, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
      const rfEnc = device.createCommandEncoder();
      rfEnc.copyBufferToBuffer(rfBuf, 0, rfStage, 0, 64 * 16);
      device.queue.submit([rfEnc.finish()]);
      await rfStage.mapAsync(GPUMapMode.READ);
      const rfArr = new Float32Array(rfStage.getMappedRange().slice(0));
      rfStage.unmap(); rfStage.destroy();
      const rfAtPi2 = rfArr[16 * 4 + 0];  // phi = pi/2 cavity station!
      const rfAtZero = rfArr[0 * 4 + 0];  // phi = 0 IP1 (no RF cavity)!
      acc.dispose();
      accMach.dispose();

      // ---- PROOF 5: MLS-MPM Studio Exact Optical-ID LUT Universal A3 + Fail-Closed Unmapped Sentinel ----
      const N = 256;
      const stateData = new Float32Array(N * 8);
      const thermoData = new Float32Array(N * 12);
      const idFe = stableOpticalMaterialId('Fe');
      const idH2O = stableOpticalMaterialId('h2o');
      const idNa = stableOpticalMaterialId('Na');
      const idUnmapped = 99999; // Not in Studio Universal A3 LUT -> MUST zero-sentinel cleanly!
      for (let i = 0; i < N; i += 1) {
        // 0..95: Octant 0 (homogeneous solid Fe at 320..390 K -> exact LUT idx 1, cp ~ 449, k ~ 78, eps ~ 0.12)
        // 96..191: Octant 1 (heterogeneous H2O + Na interface -> MUST DIRECT_HETEROGENEOUS escalate)
        // 192..255: Octant 2 (unmapped material ID 99999 -> MUST fail-closed to 0.0)
        const grp = i < 96 ? 0 : (i < 192 ? 1 : 2);
        stateData[i * 8 + 0] = grp === 0 ? 0.25 : (grp === 1 ? 0.75 : 0.25);
        stateData[i * 8 + 1] = grp === 2 ? 0.75 : 0.25;
        stateData[i * 8 + 2] = 0.25;
        stateData[i * 8 + 3] = 0.01;
        thermoData[i * 12 + 0] = grp === 0 ? idFe : (grp === 1 ? (i % 2 === 0 ? idH2O : idNa) : idUnmapped);
        thermoData[i * 12 + 1] = grp === 0 ? 1 : (grp === 1 ? (i % 2 === 0 ? 1 : 2) : 1);
        thermoData[i * 12 + 2] = grp === 0 ? (320 + (i % 8) * 8) : (grp === 1 ? (360 + (i % 8) * 40) : 340);
        thermoData[i * 12 + 3] = grp === 0 ? 7874 : 998;
      }
      const sBuf = device.createBuffer({ size: stateData.byteLength, usage: 0x80 | 0x08 });
      const tBuf = device.createBuffer({ size: thermoData.byteLength, usage: 0x80 | 0x08 });
      device.queue.writeBuffer(sBuf, 0, stateData);
      device.queue.writeBuffer(tBuf, 0, thermoData);
      let a3Tick = null;
      for (let s = 0; s < 2; s += 1) {
        const enc = device.createCommandEncoder();
        a3Tick = encodeSphThermalRegionalClosureScheduleTick(device, enc, {
          stateBuffer: sBuf,
          thermoBuffer: tBuf,
          particleCount: N,
          boxDimsM: [1, 1, 1],
          scheduleId: `adv-uni-a3-${s}`
        });
        device.queue.submit([enc.finish()]);
      }
      const cap = Math.max(256, 1 << Math.ceil(Math.log2(N)));
      const fluxRead = device.createBuffer({ size: cap * 2 * 16, usage: 0x01 | 0x08 });
      const ctrlRead = device.createBuffer({ size: 48, usage: 0x01 | 0x08 });
      const cEnc = device.createCommandEncoder();
      cEnc.copyBufferToBuffer(a3Tick.radiativeFluxBuffer, 0, fluxRead, 0, cap * 2 * 16);
      cEnc.copyBufferToBuffer(a3Tick.universalControlBuffer, 0, ctrlRead, 0, 48);
      device.queue.submit([cEnc.finish()]);
      await Promise.all([fluxRead.mapAsync(1), ctrlRead.mapAsync(1)]);
      const fBoth = new Float32Array(fluxRead.getMappedRange().slice(0));
      const uCtrl = new Uint32Array(ctrlRead.getMappedRange().slice(0));
      fluxRead.unmap(); ctrlRead.unmap(); fluxRead.destroy(); ctrlRead.destroy();
      sBuf.destroy(); tBuf.destroy();
      const uniCpFe = fBoth[cap * 4 + 0];
      const uniKthFe = fBoth[cap * 4 + 1];
      const uniEpsFe = fBoth[cap * 4 + 3];
      const uniCpUnmapped = fBoth[(cap + 200) * 4 + 0];
      const uniKthUnmapped = fBoth[(cap + 200) * 4 + 1];
      const uniEpsUnmapped = fBoth[(cap + 200) * 4 + 3];
      destroySphThermalRegionalClosureResources(device);

      // ---- PROOF 6: SOL-4b Exact Energy-Conserving Isothermal T_melt Plateau (MSR FLiBe Freeze Plug) ----
      const msrSol = createMachineSolidAssemblySessionWebGpu(device, { facility: 'msr' });
      const nodeBytes = msrSol.nodeCount * 64;
      const nodeRead = device.createBuffer({ size: nodeBytes, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
      const msrNodeBuf = msrSol.getResidentSolidRenderBuffers().nodeBuf;
      // Gently heat Role 2 (reversible FLiBe Freeze Plug, T_melt = 734.6 K) step-by-step (~8 K/step) and sample live GPU FeaNodes!
      msrSol.setLoads({
        gpuCoupled: false,
        roleHeatMWPerM3: [0, 0, 480.0, 0],
        roleSinkT: [920, 880, 960, 880],
        roleHConv: [40, 40, 120, 40]
      });
      let plateauObs = 0;
      let maxPlateauErrK = 0;
      let maxLiquidTempK = 0;
      let plugTMeltK = 0;
      for (let st = 0; st < 45; st += 1) {
        await msrSol.step({ substeps: 1, dtS: 0.08, iterations: 12, readTelemetry: false });
        const rEnc = device.createCommandEncoder();
        rEnc.copyBufferToBuffer(msrNodeBuf, 0, nodeRead, 0, nodeBytes);
        device.queue.submit([rEnc.finish()]);
        await nodeRead.mapAsync(GPUMapMode.READ);
        const nf = new Float32Array(nodeRead.getMappedRange().slice(0));
        nodeRead.unmap();
        for (let k = 0; k < msrSol.nodeCount; k += 1) {
          const base = k * 16;
          const tempK = nf[base + 7];
          const fMelt = nf[base + 12];
          const tMelt = nf[base + 13];
          if (tMelt > 650 && tMelt < 820) {
            plugTMeltK = tMelt;
            if (fMelt > 0.05 && fMelt < 0.95) {
              plateauObs += 1;
              maxPlateauErrK = Math.max(maxPlateauErrK, Math.abs(tempK - tMelt));
            }
            if (fMelt >= 0.99 && tempK > maxLiquidTempK) {
              maxLiquidTempK = tempK;
            }
          }
        }
      }
      nodeRead.destroy();
      msrSol.dispose();

      // ---- PROOF 7: Stellarator Role 3 3D Volumetric W Island Divertor + Live GPU Macro 2-Way Cooling! ----
      const stelMach = createMachineMaterialsSessionWebGpu(device, {
        facility: 'stellarator',
        geom: { R0: 5.5, a: 0.53, kappa: 1.85, delta: 0.45, fieldPeriods: 5, B0: 2.5 }
      });
      const stel = createStellaratorFusionSessionWebGpu(device, {
        particleCount: 2048,
        toroidalFieldB0T: 2.5,
        auxHeatingMW: 18.0
      });
      stel.attachBiotSavartGrid(stelMach);
      const stelSolids = stel.getMachineSolidSession();
      const stelRole3Count = stelSolids.assembly.roleTetCounts[3];
      let stelNom = null;
      for (let i = 0; i < 4; i += 1) {
        await stelMach.step({ substeps: 2, dtS: 0.05, readTelemetry: i === 3 });
        stelNom = await stel.step({ substeps: 3, dtPic: 0.012, dtMacroS: 0.08, readTelemetry: true });
      }
      // Melt the 3D volumetric W island divertor and verify GPU-side W impurity cooling!
      stelSolids.setLoads({ gpuCoupled: false, roleHeatMWPerM3: [0, 0, 0, 18000.0], roleSinkT: [4.2, 4.2, 540, 4200], roleHConv: [400, 400, 150, 20] });
      let stelMeltSol = null;
      for (let i = 0; i < 8; i += 1) {
        stelMeltSol = await stelSolids.step({ substeps: 4, dtS: 0.12, readTelemetry: true });
      }
      let stelQuench = null;
      for (let i = 0; i < 8; i += 1) {
        stelQuench = await stel.step({ substeps: 3, dtPic: 0.012, dtMacroS: 0.14, readTelemetry: true });
      }
      stel.dispose();
      stelMach.dispose();

      return {
        gpuErrs,
        loco: {
          pIntactBar: lTelIntact.boilerPressureGaugeBar,
          hoopIntactMPa: lTelIntact.boilerFeaAvgHoopMPa,
          exactMass: lTelIntact.machineSolidExactMassConserved,
          a3Active: lTelIntact.machineSolidA3Active,
          burstFrac: burstTel.fracturedCellCount,
          burstBreachM2: burstTel.roleBreachAreaM2[0],
          fireboxBreachM2: burstTel.roleBreachAreaM2[1],
          pAfterBreachBar: lTelBreach.boilerPressureGaugeBar
        },
        tok: {
          gpuMacroActive: tokNom.gpuPlasmaMacroActive,
          nomSolidMelted: tokNomSol.meltedCellCount,
          wImpNom: tokNom.tungstenImpurityFrac,
          coreTNom: tokNom.coreTempKev,
          wRadNom: tokNom.tungstenRadLossMW,
          wMeltedCnt: tokMeltSol.meltedCellCount,
          wBreachM2: tokMeltSol.roleBreachAreaM2[3],
          coilIntactAfter: tokMeltSol.roleIntactFrac[0],
          vesselIntactAfter: tokMeltSol.roleIntactFrac[2],
          wImpAfter: tokQuench.tungstenImpurityFrac,
          coreTAfter: tokQuench.coreTempKev,
          wRadAfter: tokQuench.tungstenRadLossMW
        },
        sc: {
          bNom: scNom.probeBMagT,
          iNom: scNom.coilCurrentsA[0],
          allINom: Array.from(scNom.coilCurrentsA),
          dumpNom: scNom.coilDumpActive[0],
          collarFrac: lhcBurst.fracturedCellCount,
          collarBreachM2: lhcBurst.roleBreachAreaM2[0],
          bAfter: scAfter.probeBMagT,
          iAfter: scAfter.coilCurrentsA[0],
          allIAfter: Array.from(scAfter.coilCurrentsA),
          dumpAfter: scAfter.coilDumpActive[0]
        },
        acc: {
          role3Count: accRole3Count,
          gpuRfActive: accTel.gpuRfCavityFieldActive,
          rfAtPi2,
          rfAtZero,
          survival: accTel.beamSurvivalFrac,
          collNomK: accCollNomK,
          collScrapedK: accScraped.collimatorTempK,
          solidRole3MaxK: accSolidRole3MaxK
        },
        studioA3: {
          universalA3Active: a3Tick.status.universalA3Active,
          uniLookups: uCtrl[1],
          uniFits: uCtrl[2],
          uniDirectRegions: uCtrl[4],
          uniCpFe,
          uniKthFe,
          uniEpsFe,
          uniCpUnmapped,
          uniKthUnmapped,
          uniEpsUnmapped
        },
        sol4bPlateau: {
          plugTMeltK,
          plateauObs,
          maxPlateauErrK,
          maxLiquidTempK
        },
        stel: {
          role3Count: stelRole3Count,
          gpuMacroActive: stelNom.gpuPlasmaMacroActive,
          coreTNom: stelNom.coreTempKev,
          wImpNom: stelNom.tungstenImpurityFrac,
          wMeltedCnt: stelMeltSol.meltedCellCount,
          wBreachM2: stelMeltSol.roleBreachAreaM2[3],
          coreTAfter: stelQuench.coreTempKev,
          wImpAfter: stelQuench.tungstenImpurityFrac
        }
      };
    });

    assert.deepEqual(errors, [], `Expected zero browser errors: ${errors.join('; ')}`);
    assert.deepEqual(res.gpuErrs, [], `Expected zero WebGPU errors: ${res.gpuErrs.join('; ')}`);
    console.log('[2WAY-METRICS]', JSON.stringify(res));

    // Proof 1 Assertions: Real 2-Way Choked Sonic Depressurization on Boiler Rupture!
    assert.ok(res.loco.hoopIntactMPa > 50 && res.loco.hoopIntactMPa < 130, `3D Lamé boiler hoop at 20 bar should be ~83 MPa, got ${res.loco.hoopIntactMPa}`);
    assert.equal(res.loco.exactMass, true, 'Locomotive exact 2^-149 mass ledger must be conserved');
    assert.equal(res.loco.a3Active, true, 'Locomotive Universal A3 sampler must be live');
    assert.ok(res.loco.burstFrac > 20 && res.loco.burstBreachM2 > 0.05, `Boiler must fracture on overpressure, got frac=${res.loco.burstFrac}, breach=${res.loco.burstBreachM2}`);
    assert.ok(res.loco.pAfterBreachBar < res.loco.pIntactBar - 5.0,
      `2-Way GPU Choked Sonic Blowdown FAILED: intact P=${res.loco.pIntactBar.toFixed(2)} bar -> after breach P=${res.loco.pAfterBreachBar.toFixed(2)} bar`);

    // Proof 2 Assertions: Real 2-Way W Divertor Melt -> GPU Plasma W Impurity Influx & Cooling!
    assert.equal(res.tok.gpuMacroActive, true, 'Tokamak GPU plasma macro & Spitzer I_p kernel must be live');
    assert.equal(res.tok.nomSolidMelted, 0, `Nominal ITER Tokamak must melt 0 solid tets, got ${res.tok.nomSolidMelted}`);
    assert.ok(res.tok.coreTNom > 8.0 && res.tok.coreTNom < 25.0, `Nominal ITER core T should be ~14 keV (zero f32 NaN), got ${res.tok.coreTNom}`);
    assert.ok(res.tok.wMeltedCnt > 5 && res.tok.wBreachM2 > 0.5, `W divertor must melt, got ${res.tok.wMeltedCnt}, breach=${res.tok.wBreachM2}`);
    assert.equal(res.tok.coilIntactAfter, 1, 'TF coils must remain 100% intact during isolated W divertor melt');
    assert.equal(res.tok.vesselIntactAfter, 1, 'Vacuum vessel must remain 100% intact during isolated W divertor melt');
    assert.ok(res.tok.wImpAfter > res.tok.wImpNom * 8.0,
      `2-Way W melt -> plasma impurity FAILED: nom=${res.tok.wImpNom} -> after=${res.tok.wImpAfter}`);
    assert.ok(res.tok.coreTAfter < res.tok.coreTNom * 0.85 && res.tok.wRadAfter > res.tok.wRadNom * 5.0,
      `2-Way W radiative cooling FAILED: T ${res.tok.coreTNom.toFixed(2)}->${res.tok.coreTAfter.toFixed(2)} keV, W_rad ${res.tok.wRadNom.toFixed(2)}->${res.tok.wRadAfter.toFixed(2)} MW`);

    // Proof 3 Assertions: Real 2-Way Coil Collar Fracture -> Unconditionally Stable Decay Across ALL K Circuits!
    assert.ok(res.sc.bNom > 7.0 && !res.sc.dumpNom, `Nominal LHC dipole should be ~7.9 T superconducting, got B=${res.sc.bNom}`);
    assert.ok(res.sc.collarFrac > 20 && res.sc.collarBreachM2 > 0.05, `Collar must fracture under extreme Lorentz overload, got ${res.sc.collarFrac}`);
    assert.equal(res.sc.dumpAfter, true, '2-Way collar breach MUST trip superconducting circuit arc-fault dump on GPU');
    assert.ok(res.sc.bAfter < res.sc.bNom * 0.50 && Math.abs(res.sc.iAfter) < Math.abs(res.sc.iNom) * 0.50,
      `2-Way arc-fault current/field collapse FAILED: B ${res.sc.bNom.toFixed(2)}->${res.sc.bAfter.toFixed(2)} T, I ${res.sc.iNom.toFixed(0)}->${res.sc.iAfter.toFixed(0)} A`);
    for (let k = 0; k < res.sc.allIAfter.length; k += 1) {
      const i0 = res.sc.allINom[k];
      const i1 = res.sc.allIAfter[k];
      assert.ok(Number.isFinite(i1) && Math.abs(i1) <= Math.max(500.0, Math.abs(i0) * 1.15),
        `SC circuit ${k} blew up under implicit arc-fault decay! I_nom=${i0}, I_after=${i1}`);
      if (i0 > 1.0) {
        assert.ok(i1 >= -50.0, `SC circuit ${k} suffered explicit-Euler sign-flipping oscillation! I_nom=${i0}, I_after=${i1}`);
      }
    }

    // Proof 4 Assertions: Live GPU TM_010 Nb RF Cavity Buffer + Live 3D W Collimator 2-Way Heating!
    assert.ok(res.acc.role3Count > 0, `Accelerator must compile real 3D volumetric Role 3 W collimator jaws, got ${res.acc.role3Count}`);
    assert.equal(res.acc.gpuRfActive, true, 'Accelerator must consume live GPU Nb BCS rfFieldBuf');
    assert.ok(res.acc.rfAtPi2 > 0.5 && res.acc.rfAtZero < 0.05,
      `Live GPU TM_010 RF profile must peak at phi=pi/2 (${res.acc.rfAtPi2}) and vanish at IP1 phi=0 (${res.acc.rfAtZero})`);
    assert.ok(res.acc.survival > 0.90, `Accelerator beam survival with live GPU RF cavity buffer should remain >90%, got ${res.acc.survival}`);
    assert.ok(Math.abs(res.acc.collScrapedK - res.acc.solidRole3MaxK) < 1.0,
      `Accelerator collimatorTempK (${res.acc.collScrapedK}) must track live 3D W solid (${res.acc.solidRole3MaxK})`);
    assert.ok(res.acc.collScrapedK > res.acc.collNomK + 5.0,
      `Quenched beam scraping MUST heat live 3D W collimator on GPU: nom=${res.acc.collNomK.toFixed(1)}K -> scraped=${res.acc.collScrapedK.toFixed(1)}K`);

    // Proof 5 Assertions: Exact Optical-ID LUT Universal A3 (Fe != UO2) + Fail-Closed Unmapped Sentinel!
    assert.equal(res.studioA3.universalA3Active, true, 'Studio thermal regional lane must run Universal A3 sampler live');
    assert.ok(res.studioA3.uniFits > 0 && res.studioA3.uniLookups > 0 && res.studioA3.uniDirectRegions > 0,
      `Studio Universal A3 must fit homogeneous Fe octant AND direct-escalate H2O/Na octant: fits=${res.studioA3.uniFits}, lookups=${res.studioA3.uniLookups}, direct=${res.studioA3.uniDirectRegions}`);
    // Gate 1 Fe at 320 K: Debye-weighted cp (~392 J/kgK vs UO2 ~235), metallic Wiedemann-Franz k_th (>100 W/mK vs UO2 <10), Hagen-Rubens eps (~0.12 vs UO2 ~0.85)
    assert.ok(res.studioA3.uniCpFe > 340 && res.studioA3.uniCpFe < 520 && res.studioA3.uniKthFe > 50 && res.studioA3.uniKthFe < 700 && res.studioA3.uniEpsFe >= 0.03 && res.studioA3.uniEpsFe <= 0.30,
      `Studio Universal A3 MUST resolve exact Gate 1 Fe (NOT UO2 via modulo-16!), got cp=${res.studioA3.uniCpFe}, k=${res.studioA3.uniKthFe}, eps=${res.studioA3.uniEpsFe}`);
    assert.equal(res.studioA3.uniCpUnmapped, 0, `Unmapped Studio material ID MUST fail-closed to 0.0 cp, got ${res.studioA3.uniCpUnmapped}`);
    assert.equal(res.studioA3.uniKthUnmapped, 0, `Unmapped Studio material ID MUST fail-closed to 0.0 k, got ${res.studioA3.uniKthUnmapped}`);
    assert.equal(res.studioA3.uniEpsUnmapped, 0, `Unmapped Studio material ID MUST fail-closed to 0.0 eps, got ${res.studioA3.uniEpsUnmapped}`);

    // Proof 6 Assertions: SOL-4b Exact Energy-Conserving Isothermal T_melt Plateau!
    assert.ok(res.sol4bPlateau.plugTMeltK > 650 && res.sol4bPlateau.plugTMeltK < 820, `FLiBe plug T_melt should be ~734.6 K, got ${res.sol4bPlateau.plugTMeltK}`);
    assert.ok(res.sol4bPlateau.plateauObs > 0, `Must observe FLiBe nodes mid-phase-change on isothermal plateau, got ${res.sol4bPlateau.plateauObs}`);
    assert.ok(res.sol4bPlateau.maxPlateauErrK < 0.5,
      `SOL-4b isothermal plateau VIOLATED: |T - T_melt| = ${res.sol4bPlateau.maxPlateauErrK} K during 0.05 < f_melt < 0.95`);
    assert.ok(res.sol4bPlateau.maxLiquidTempK > res.sol4bPlateau.plugTMeltK + 15.0,
      `After full latent fusion (f_melt=1), liquid must superheat cleanly past T_melt+15K: got ${res.sol4bPlateau.maxLiquidTempK} K`);

    // Proof 7 Assertions: Stellarator 3D W Island Divertor + Live GPU Macro 2-Way Cooling!
    assert.ok(res.stel.role3Count > 0, `Stellarator must compile real 3D volumetric Role 3 W island divertor, got ${res.stel.role3Count}`);
    assert.equal(res.stel.gpuMacroActive, true, 'Stellarator GPU plasma macro kernel must be live');
    assert.ok(res.stel.wMeltedCnt > 5 && res.stel.wBreachM2 > 0.2, `Stellarator W divertor must melt, got ${res.stel.wMeltedCnt}`);
    assert.ok(res.stel.wImpAfter > res.stel.wImpNom * 5.0 && res.stel.coreTAfter < res.stel.coreTNom * 0.90,
      `Stellarator 2-Way W melt -> plasma cooling FAILED: T ${res.stel.coreTNom.toFixed(2)}->${res.stel.coreTAfter.toFixed(2)} keV, wImp ${res.stel.wImpNom}->${res.stel.wImpAfter}`);

    console.log(
      `[2WAY-ADVERSARIAL-PASS] locoP=${res.loco.pIntactBar.toFixed(1)}->${res.loco.pAfterBreachBar.toFixed(1)}bar `
      + `tokT=${res.tok.coreTNom.toFixed(2)}->${res.tok.coreTAfter.toFixed(2)}keV `
      + `stelT=${res.stel.coreTNom.toFixed(2)}->${res.stel.coreTAfter.toFixed(2)}keV(r3=${res.stel.role3Count}) `
      + `scArcB=${res.sc.bNom.toFixed(2)}->${res.sc.bAfter.toFixed(2)}T(allK=${res.sc.allIAfter.length}) `
      + `lhcW=${res.acc.collNomK.toFixed(0)}->${res.acc.collScrapedK.toFixed(0)}K `
      + `studioFe=(cp=${res.studioA3.uniCpFe.toFixed(0)},k=${res.studioA3.uniKthFe.toFixed(1)},unmap=${res.studioA3.uniCpUnmapped}) `
      + `sol4bPlateau=(obs=${res.sol4bPlateau.plateauObs},err=${res.sol4bPlateau.maxPlateauErrK.toFixed(4)}K,liqMax=${res.sol4bPlateau.maxLiquidTempK.toFixed(1)}K)`
    );
  } finally {
    await browser.close();
  }
});

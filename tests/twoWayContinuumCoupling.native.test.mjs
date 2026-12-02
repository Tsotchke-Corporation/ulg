import test from 'node:test';
import assert from 'node:assert/strict';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

// Wave 4B Strict Closed-Loop Native Vulkan WebGPU Proof (`tests/twoWayContinuumCoupling.native.test.mjs`):
// ZERO `gpuCoupled: false` overrides anywhere! Every structural failure, breach blowdown, impurity quench,
// arc-fault collapse, isothermal phase-change plateau, and Studio A3 mechanics response emerges strictly
// from live closed-loop GPU-to-GPU physics coupling!
test('Self-Adversarial Closed-Loop 2-Way GPU Continuum Coupling & Studio Universal A3 Consumer (Native Vulkan)', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan closed-loop 2-way continuum proof',
  timeout: 240_000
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
      const { webGpuDeviceDescriptorForResidentSph } = await import('/src/runtime/webgpuDeviceLimits.js');
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      const device = await adapter.requestDevice(webGpuDeviceDescriptorForResidentSph(adapter) || {});
      const gpuErrs = [];
      device.addEventListener('uncapturederror', (ev) => gpuErrs.push(String(ev.error?.message || ev.error)));

      const { createLocomotive242A1SessionWebGpu } = await import('/src/runtime/steam/locomotive242A1Gpu.js');
      const { createTokamakFusionSessionWebGpu } = await import('/src/runtime/plasma/tokamakFusionGpu.js');
      const { createStellaratorFusionSessionWebGpu } = await import('/src/runtime/plasma/stellaratorFusionGpu.js');
      const { createParticleAcceleratorSessionWebGpu } = await import('/src/runtime/plasma/particleAcceleratorGpu.js');
      const { createThoriumMsrSessionWebGpu } = await import('/src/runtime/nuclear/thoriumMsrGpu.js');
      const { createMachineMaterialsSessionWebGpu } = await import('/src/runtime/nuclear/infrastructureMachineMaterialsGpu.js');
      const { createSuperconductingMagneticsSessionWebGpu } = await import('/src/runtime/em/superconductingMagneticsGpu.js');
      const { createMachineSolidAssemblySessionWebGpu } = await import('/src/runtime/solid/machineSolidAssemblyCompiler.js');
      const { createMagneticPlasmaSolidCouplerWebGpu } = await import('/src/runtime/solid/machineTwoWayCouplingGpu.js');
      const { stableOpticalMaterialId } = await import('/src/runtime/material/opticalGpuBuffers.js');
      const {
        encodeSphThermalRegionalClosureScheduleTick,
        destroySphThermalRegionalClosureResources
      } = await import('/src/runtime/sph/sphThermalRegionalClosureGpu.js');
      const { createSphState } = await import('/src/runtime/sph/sphState.js');
      const {
        buildSphGpuParticleBuffers,
        buildMlsMpmGpuParticleBuffers,
        uploadSphGpuParticleBuffers,
        uploadMlsMpmGpuParticleBuffers
      } = await import('/src/runtime/sph/sphGpuBuffers.js');
      const { buildMlsMpmMechanicsMaterialTable } = await import('/src/runtime/sph/sphMechanicsMaterialTable.js');
      const { runMlsMpmMechanicsRefreshWebGpu } = await import('/src/runtime/sph/sphMechanicsRefreshGpuKernel.js');
      const { createReferenceMaterialClosures } = await import('/src/runtime/material/materialClosures.js');

      // ---- PROOF 1: Locomotive 100% Closed-Loop (gpuCoupled: true) Dry Crown-Sheet Rupture -> Choked Sonic Blowdown! ----
      // Wet cruise baseline: intact Cu crown + 20 bar Fe97Ni3 3D Lamé hoop!
      const locoWet = createLocomotive242A1SessionWebGpu(device, {
        initialBoilerBar: 20.0,
        initialFireboxTempK: 1520.0,
        initialWaterLevelFrac: 0.72,
        coalStokerFrac: 0.75,
        damperFrac: 0.85,
        regulatorFrac: 0.0,
        injectorFrac: 0.45,
        particleCount: 1536,
        compactMobile: true
      });
      let lTelIntact = null;
      for (let i = 0; i < 6; i += 1) {
        lTelIntact = await locoWet.step({ substeps: 2, dtS: 0.08, readTelemetry: i === 5 });
      }
      const lWetSol = locoWet.getMachineSolidSession().getTelemetry();
      locoWet.dispose();

      // Genuine closed-loop dry crown-sheet low-water accident (ZERO gpuCoupled:false override!):
      // Uncovered 16 mm Belpaire Cu crown sheet under live 20 bar boiler pressure + live coal radiant flux
      // thermally softens below live 20-bar hoop -> 3D volumetric rupture -> choked sonic blowdown!
      const locoDry = createLocomotive242A1SessionWebGpu(device, {
        initialBoilerBar: 20.0,
        initialFireboxTempK: 2150.0,
        initialWaterLevelFrac: 0.05,
        coalStokerFrac: 1.0,
        damperFrac: 1.0,
        regulatorFrac: 0.0,
        injectorFrac: 0.0,
        particleCount: 1536,
        compactMobile: true
      });
      let lDryStart = await locoDry.step({ substeps: 2, dtS: 0.08, readTelemetry: true });
      let lTelBreach = lDryStart;
      let lDrySol = locoDry.getMachineSolidSession().getTelemetry();
      let drySteps = 0;
      for (let i = 0; i < 110; i += 1) {
        drySteps = i + 1;
        lTelBreach = await locoDry.step({ substeps: 4, dtS: 0.48, readTelemetry: i % 4 === 3 || i === 109 });
        lDrySol = locoDry.getMachineSolidSession().getTelemetry();
        if (lDrySol.roleBreachAreaM2[1] > 0.05 && lTelBreach.boilerPressureGaugeBar < lDryStart.boilerPressureGaugeBar - 6.0) {
          lTelBreach = await locoDry.step({ substeps: 4, dtS: 0.25, readTelemetry: true });
          lDrySol = locoDry.getMachineSolidSession().getTelemetry();
          break;
        }
      }
      locoDry.dispose();

      // ---- PROOF 2: Tokamak 100% Closed-Loop (gpuCoupled: true) Kruskal-Shafranov Disruption -> Live GPU PIC Strikes -> W Melt -> Impurity Cooling! ----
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
      const tokNomSol = tok.getMachineSolidSession().getTelemetry();

      // Drive REAL physical Kruskal-Shafranov disruption (q95 < 2 + intense aux heating) in 100% gpuCoupled:true!
      tok.setRuntimeParams({ toroidalFieldB0T: 2.2, plasmaCurrentMA: 22.0, auxHeatingMW: 180.0 });
      let tokPeakT = tokNom.coreTempKev;
      let tokQuench = tokNom;
      let tokMeltSol = tokNomSol;
      for (let i = 0; i < 70; i += 1) {
        await tokMach.step({ substeps: 2, dtS: 0.08, readTelemetry: i % 8 === 7 });
        tokQuench = await tok.step({ substeps: 3, dtPic: 0.015, dtMacroS: 0.22, readTelemetry: i % 3 === 2 || i === 69 });
        tokMeltSol = tok.getMachineSolidSession().getTelemetry();
        if ((tokMeltSol.meltedCellCount + tokMeltSol.fracturedCellCount) === 0 && tokQuench.coreTempKev > tokPeakT) {
          tokPeakT = tokQuench.coreTempKev;
        }
        if ((tokMeltSol.meltedCellCount + tokMeltSol.fracturedCellCount) > 5 && tokMeltSol.roleBreachAreaM2[3] > 0.5 && tokQuench.tungstenImpurityFrac > tokNom.tungstenImpurityFrac * 8.0 && tokQuench.coreTempKev < tokPeakT * 0.72) {
          tokQuench = await tok.step({ substeps: 3, dtPic: 0.015, dtMacroS: 0.16, readTelemetry: true });
          tokMeltSol = tok.getMachineSolidSession().getTelemetry();
          break;
        }
      }
      tok.dispose();
      tokMach.dispose();

      // ---- PROOF 3: Superconducting Magnetics 100% Closed-Loop (gpuCoupled: true) Live Raw Biot-Savart -> 3D Collar Fracture -> Arc-Fault Dump! ----
      const scNomSess = createSuperconductingMagneticsSessionWebGpu(device, {
        facility: 'accelerator',
        geom: { ringR: 8.2, pipeR: 0.72, dipoleFieldT: 8.33, quadGradientTM: 220.0 }
      });
      const lhcSolNom = createMachineSolidAssemblySessionWebGpu(device, {
        facility: 'accelerator',
        geom: { ringR: 8.2, pipeR: 0.72 },
        gpuCoupledMode: true
      });
      const dummyPicNom = device.createBuffer({ size: 64 * 48, usage: GPUBufferUsage.STORAGE });
      const couplerNom = createMagneticPlasmaSolidCouplerWebGpu(device, {
        machineSolids: lhcSolNom,
        particlesBuffer: dummyPicNom,
        particleCount: 64,
        facility: 'accelerator',
        label: 'proof3-nom-coupler'
      });
      scNomSess.attachMachineSolidFeedback(lhcSolNom.getFeedbackBuffer());
      const scNom = await scNomSess.step({ substeps: 2, dtS: 0.04, updateFieldGrid: true, readTelemetry: true });
      const fgNom = scNomSess.getResidentFieldGridDescriptor();
      const encNom = device.createCommandEncoder();
      couplerNom.encodeDeposit(encNom, {
        biotGridBuf: fgNom.buffer,
        rzBounds: fgNom.rzBounds,
        useBiot: true,
        r0OrRingR: 8.2,
        aOrPipeR: 0.72,
        strikeEnergyScaleKW: 0.0
      });
      lhcSolNom.encodeStep(encNom, { substeps: 2, dtS: 0.06, iterations: 40, requestReadback: true });
      device.queue.submit([encNom.finish()]);
      const lhcNomSolTel = await lhcSolNom.finishReadback();
      couplerNom.dispose();
      lhcSolNom.dispose();
      scNomSess.dispose();
      dummyPicNom.destroy();

      // Over-energized dipole fault (28.0 T live Biot-Savart -> >300 MPa Lorentz pressure -> 3D collar fracture -> live GPU arc-fault dump across ALL K circuits!)
      const scFault = createSuperconductingMagneticsSessionWebGpu(device, {
        facility: 'accelerator',
        geom: { ringR: 8.2, pipeR: 0.72, dipoleFieldT: 28.0, quadGradientTM: 220.0 }
      });
      const lhcSolFault = createMachineSolidAssemblySessionWebGpu(device, {
        facility: 'accelerator',
        geom: { ringR: 8.2, pipeR: 0.72 },
        gpuCoupledMode: true
      });
      const dummyPicFault = device.createBuffer({ size: 64 * 48, usage: GPUBufferUsage.STORAGE });
      const couplerFault = createMagneticPlasmaSolidCouplerWebGpu(device, {
        machineSolids: lhcSolFault,
        particlesBuffer: dummyPicFault,
        particleCount: 64,
        facility: 'accelerator',
        label: 'proof3-fault-coupler'
      });
      scFault.attachMachineSolidFeedback(lhcSolFault.getFeedbackBuffer());
      const scFaultInit = await scFault.step({ substeps: 1, dtS: 0.02, updateFieldGrid: true, readTelemetry: true });
      const fgFault = scFault.getResidentFieldGridDescriptor();
      let lhcBurst = lhcSolFault.getTelemetry();
      let scAfter = scFaultInit;
      for (let i = 0; i < 44; i += 1) {
        const enc = device.createCommandEncoder();
        couplerFault.encodeDeposit(enc, {
          biotGridBuf: fgFault.buffer,
          rzBounds: fgFault.rzBounds,
          useBiot: true,
          r0OrRingR: 8.2,
          aOrPipeR: 0.72,
          strikeEnergyScaleKW: 0.0
        });
        const doSolRead = lhcSolFault.encodeStep(enc, { substeps: 3, dtS: 0.08, iterations: 40, requestReadback: true });
        device.queue.submit([enc.finish()]);
        if (doSolRead) lhcBurst = await lhcSolFault.finishReadback();
        scAfter = await scFault.step({ substeps: 3, dtS: 0.12, updateFieldGrid: true, readTelemetry: true });
        if (lhcBurst.fracturedCellCount > 20 && scAfter.coilDumpActive[0] && scAfter.probeBMagT < scFaultInit.probeBMagT * 0.45) {
          break;
        }
      }
      couplerFault.dispose();
      lhcSolFault.dispose();
      scFault.dispose();
      dummyPicFault.destroy();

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
      const rfAtPi2 = rfArr[16 * 4 + 0];
      const rfAtZero = rfArr[0 * 4 + 0];
      acc.dispose();
      accMach.dispose();

      // ---- PROOF 5A: MLS-MPM Studio Exact Optical-ID LUT Universal A3 + Fail-Closed Unmapped Sentinel ----
      const N = 256;
      const stateData = new Float32Array(N * 8);
      const thermoData = new Float32Array(N * 12);
      const idFe = stableOpticalMaterialId('Fe');
      const idH2O = stableOpticalMaterialId('h2o');
      const idNa = stableOpticalMaterialId('Na');
      const idUnmapped = 99999;
      for (let i = 0; i < N; i += 1) {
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

      // ---- PROOF 5B: Studio Live Universal A3 Mechanics Consumer Material-Swap A/B GPU Proof! ----
      // Run `runMlsMpmMechanicsRefreshWebGpu` twice with BIT-EXACT IDENTICAL static `mechanicsMaterialTable`
      // properties (`fe` vs `cu` sharing identical cloned static rows at T = 680 K), swapping ONLY the optical
      // material ID fed into Universal A3 (`a3_uni_mech_buf` @binding(13))! Both `restVolumeM3` (via alpha_V)
      // AND `shear` (via live A3 G/K) MUST change purely from live GPU Universal A3 consumption!
      const refMats = createReferenceMaterialClosures();
      const clonedSolidProps = structuredClone(refMats.fe.properties);
      const identicalMatProps = { fe: clonedSolidProps, cu: clonedSolidProps };
      const identicalMechTable = buildMlsMpmMechanicsMaterialTable(identicalMatProps);
      async function runStudioA3MaterialSwapCase(matKey) {
        const particles = Array.from({ length: 64 }, (_, k) => ({
          material: matKey,
          massKg: 1.0,
          x: [0.22 + (k % 4) * 0.02, 0.22 + ((k >> 2) % 4) * 0.02, 0.22 + ((k >> 4) % 4) * 0.02],
          v: [0, 0, 0],
          temperatureK: 680.0
        }));
        const sphSt = createSphState({ smoothingLengthM: 0.2, particles });
        const packedSph = buildSphGpuParticleBuffers(sphSt, { materialProperties: identicalMatProps });
        for (let k = 0; k < 64; k += 1) {
          packedSph.thermo[k * 12 + 2] = 680.0; // Identical 680 K thermal state!
        }
        const packedMls = buildMlsMpmGpuParticleBuffers(sphSt, { materialProperties: identicalMatProps });
        const sphUp = uploadSphGpuParticleBuffers(device, packedSph);
        const mlsUp = uploadMlsMpmGpuParticleBuffers(device, packedMls);
        const enc = device.createCommandEncoder();
        encodeSphThermalRegionalClosureScheduleTick(device, enc, {
          stateBuffer: sphUp.stateBuffer,
          thermoBuffer: sphUp.thermoBuffer,
          particleCount: 64,
          boxDimsM: [1, 1, 1],
          scheduleId: `swap-a3-${matKey}`
        });
        device.queue.submit([enc.finish()]);
        const refreshed = await runMlsMpmMechanicsRefreshWebGpu({
          device,
          sphParticleState: packedSph,
          mlsMpmParticleState: packedMls,
          mechanicsMaterialTable: identicalMechTable,
          sourceStateBuffer: sphUp.stateBuffer,
          sourceThermoBuffer: sphUp.thermoBuffer,
          sourceMechanicsBuffer: mlsUp.mechanicsBuffer,
          readbackMode: 'full-parity-readback'
        });
        const restVolM3 = refreshed.mechanics[19];
        const shearPa = refreshed.mechanics[23];
        const bulkPa = refreshed.mechanics[22];
        sphUp.stateBuffer?.destroy?.();
        sphUp.thermoBuffer?.destroy?.();
        mlsUp.mechanicsBuffer?.destroy?.();
        return { restVolM3, shearPa, bulkPa, status: refreshed.authorityValidationStatus };
      }
      const swapFe = await runStudioA3MaterialSwapCase('fe');
      const swapCu = await runStudioA3MaterialSwapCase('cu');
      destroySphThermalRegionalClosureResources(device);

      // ---- PROOF 6: Thorium MSR 100% Closed-Loop (gpuCoupled: true) Blackout -> SOL-4b 734.6 K Plateau + Real 3D Hole Gravity Drain! ----
      const msr = createThoriumMsrSessionWebGpu(device, {
        particleCount: 1536,
        initialSaltTempK: 985.0
      });
      const msrSol = msr.getMachineSolidSession();
      const nodeBytes = msrSol.nodeCount * 64;
      const nodeRead = device.createBuffer({ size: nodeBytes, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
      const msrNodeBuf = msrSol.getResidentSolidRenderBuffers().nodeBuf;
      const msrNomTel = await msr.step({ substeps: 2, dtS: 0.08, readTelemetry: true });
      // Trigger genuine passive Station Blackout (blower off, pumps off -> ZERO fake heater, ZERO gpuCoupled:false!)
      msr.triggerStationBlackout();
      let plateauObs = 0;
      let maxPlateauErrK = 0;
      let maxLiquidTempK = 0;
      let plugTMeltK = 0;
      let msrAfterTel = msrNomTel;
      for (let st = 0; st < 68; st += 1) {
        msrAfterTel = await msr.step({ substeps: 4, dtS: 0.25, readTelemetry: st % 4 === 3 || st === 67 });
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
        if (plateauObs > 0 && maxLiquidTempK > plugTMeltK + 15.0 && msrAfterTel.drainedFraction > 0.40 && msrAfterTel.kEff < 0.92) {
          msrAfterTel = await msr.step({ substeps: 4, dtS: 0.20, readTelemetry: true });
          break;
        }
      }
      nodeRead.destroy();
      msr.dispose();

      // ---- PROOF 7: Stellarator 100% Closed-Loop (gpuCoupled: true) High-Power Island Strike -> W Melt -> Real W Impurity Cooling! ----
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
      const stelRole3Count = stel.getMachineSolidSession().assembly.roleTetCounts[3];
      let stelNom = null;
      for (let i = 0; i < 4; i += 1) {
        await stelMach.step({ substeps: 2, dtS: 0.05, readTelemetry: i === 3 });
        stelNom = await stel.step({ substeps: 3, dtPic: 0.012, dtMacroS: 0.08, readTelemetry: true });
      }
      const stelNomSol = stel.getMachineSolidSession().getTelemetry();
      // Drive REAL high-power low-B island-divertor overload in 100% gpuCoupled:true mode!
      stel.setRuntimeParams({ toroidalFieldB0T: 1.4, auxHeatingMW: 180.0 });
      let stelPeakT = stelNom.coreTempKev;
      let stelQuench = stelNom;
      let stelMeltSol = stelNomSol;
      for (let i = 0; i < 70; i += 1) {
        await stelMach.step({ substeps: 2, dtS: 0.08, readTelemetry: i % 8 === 7 });
        stelQuench = await stel.step({ substeps: 3, dtPic: 0.015, dtMacroS: 0.22, readTelemetry: i % 3 === 2 || i === 69 });
        stelMeltSol = stel.getMachineSolidSession().getTelemetry();
        if (stelMeltSol.meltedCellCount === 0 && stelQuench.coreTempKev > stelPeakT) {
          stelPeakT = stelQuench.coreTempKev;
        }
        if (stelMeltSol.meltedCellCount > 5 && stelQuench.tungstenImpurityFrac > stelNom.tungstenImpurityFrac * 5.0 && stelQuench.coreTempKev < stelPeakT * 0.78) {
          stelQuench = await stel.step({ substeps: 3, dtPic: 0.015, dtMacroS: 0.16, readTelemetry: true });
          stelMeltSol = stel.getMachineSolidSession().getTelemetry();
          break;
        }
      }
      stel.dispose();
      stelMach.dispose();

      return {
        gpuErrs,
        loco: {
          pIntactBar: lTelIntact.boilerPressureGaugeBar,
          hoopIntactMPa: lTelIntact.boilerFeaAvgHoopMPa,
          wetCuIntact: lWetSol.roleIntactFrac[1],
          exactMass: lTelIntact.machineSolidExactMassConserved,
          a3Active: lTelIntact.machineSolidA3Active,
          pDryStartBar: lDryStart.boilerPressureGaugeBar,
          drySteps,
          dryCuMaxK: lDrySol.roleMaxTempK[1],
          dryFrac: lDrySol.fracturedCellCount,
          dryMelt: lDrySol.meltedCellCount,
          fireboxBreachM2: lDrySol.roleBreachAreaM2[1],
          pAfterBreachBar: lTelBreach.boilerPressureGaugeBar
        },
        tok: {
          gpuMacroActive: tokNom.gpuPlasmaMacroActive,
          nomSolidMelted: tokNomSol.meltedCellCount,
          wImpNom: tokNom.tungstenImpurityFrac,
          coreTNom: tokNom.coreTempKev,
          coreTPeak: tokPeakT,
          wRadNom: tokNom.tungstenRadLossMW,
          wMeltedCnt: tokMeltSol.meltedCellCount,
          wFracCnt: tokMeltSol.fracturedCellCount,
          wBreachM2: tokMeltSol.roleBreachAreaM2[3],
          coilIntactAfter: tokMeltSol.roleIntactFrac[0],
          vesselIntactAfter: tokMeltSol.roleIntactFrac[2],
          wImpAfter: tokQuench.tungstenImpurityFrac,
          coreTAfter: tokQuench.coreTempKev,
          wRadAfter: tokQuench.tungstenRadLossMW
        },
        sc: {
          bNom: scNom.probeBMagT,
          dumpNom: scNom.coilDumpActive[0],
          nomCollarFrac: lhcNomSolTel.fracturedCellCount,
          bFaultInit: scFaultInit.probeBMagT,
          iNom: scFaultInit.coilCurrentsA[0],
          allINom: Array.from(scFaultInit.coilCurrentsA),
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
          uniEpsUnmapped,
          swapFe,
          swapCu
        },
        sol4bPlateau: {
          plugTMeltK,
          plateauObs,
          maxPlateauErrK,
          maxLiquidTempK,
          msrNomPlugIntact: msrNomTel.plugIntactFrac,
          msrDrainedFrac: msrAfterTel.drainedFraction,
          msrKEffAfter: msrAfterTel.kEff
        },
        stel: {
          role3Count: stelRole3Count,
          gpuMacroActive: stelNom.gpuPlasmaMacroActive,
          nomSolidMelted: stelNomSol.meltedCellCount,
          coreTNom: stelNom.coreTempKev,
          coreTPeak: stelPeakT,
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
    console.log('[2WAY-CLOSED-LOOP-METRICS]', JSON.stringify(res));

    // Proof 1 Assertions: 100% Closed-Loop Wet Cruise Intact vs Dry Crown-Sheet Rupture -> Choked Sonic Blowdown!
    assert.ok(res.loco.hoopIntactMPa > 50 && res.loco.hoopIntactMPa < 130, `3D Lamé boiler hoop at 20 bar should be ~80 MPa, got ${res.loco.hoopIntactMPa}`);
    assert.ok(res.loco.wetCuIntact > 0.999, `Wet cruise Cu firebox crown must stay 100% intact, got ${res.loco.wetCuIntact}`);
    assert.equal(res.loco.exactMass, true, 'Locomotive exact 2^-149 mass ledger must be conserved');
    assert.equal(res.loco.a3Active, true, 'Locomotive Universal A3 sampler must be live');
    assert.ok((res.loco.dryFrac + res.loco.dryMelt) > 10 && res.loco.fireboxBreachM2 > 0.05,
      `Closed-loop dry Cu crown must rupture/melt under live coal radiation + 20 bar steam: frac=${res.loco.dryFrac}, melt=${res.loco.dryMelt}, breach=${res.loco.fireboxBreachM2}, cuMaxK=${res.loco.dryCuMaxK}`);
    assert.ok(res.loco.pAfterBreachBar < res.loco.pDryStartBar - 5.0,
      `Closed-loop 2-Way GPU Choked Sonic Blowdown FAILED: start P=${res.loco.pDryStartBar.toFixed(2)} bar -> after breach P=${res.loco.pAfterBreachBar.toFixed(2)} bar`);

    // Proof 2 Assertions: 100% Closed-Loop Tokamak Disruption -> Live PIC Strikes -> W Melt/Thermal-Shock Breach -> W Impurity Cooling!
    assert.equal(res.tok.gpuMacroActive, true, 'Tokamak GPU plasma macro & Spitzer I_p kernel must be live');
    assert.equal(res.tok.nomSolidMelted, 0, `Nominal ITER Tokamak must melt 0 solid tets, got ${res.tok.nomSolidMelted}`);
    assert.ok(res.tok.coreTNom > 8.0 && res.tok.coreTNom < 25.0, `Nominal ITER core T should be ~14 keV, got ${res.tok.coreTNom}`);
    assert.ok((res.tok.wMeltedCnt + res.tok.wFracCnt) > 5 && res.tok.wBreachM2 > 0.5,
      `Closed-loop disruption PIC strikes must breach W divertor, got melt=${res.tok.wMeltedCnt}, frac=${res.tok.wFracCnt}, breach=${res.tok.wBreachM2}`);
    assert.equal(res.tok.coilIntactAfter, 1, 'TF coils must remain 100% intact during W divertor melt');
    assert.equal(res.tok.vesselIntactAfter, 1, 'Vacuum vessel must remain 100% intact during W divertor melt');
    assert.ok(res.tok.wImpAfter > res.tok.wImpNom * 8.0,
      `Closed-loop 2-Way W melt -> plasma impurity FAILED: nom=${res.tok.wImpNom} -> after=${res.tok.wImpAfter}`);
    assert.ok(res.tok.coreTAfter < res.tok.coreTPeak * 0.85 && res.tok.wRadAfter > res.tok.wRadNom * 5.0,
      `Closed-loop 2-Way W radiative cooling FAILED: T peak=${res.tok.coreTPeak.toFixed(2)}->${res.tok.coreTAfter.toFixed(2)} keV, W_rad ${res.tok.wRadNom.toFixed(2)}->${res.tok.wRadAfter.toFixed(2)} MW`);

    // Proof 3 Assertions: 100% Closed-Loop Live Raw Biot-Savart -> 3D Collar Fracture -> Unconditionally Stable Decay Across ALL K Circuits!
    assert.ok(res.sc.bNom > 7.0 && !res.sc.dumpNom && res.sc.nomCollarFrac === 0,
      `Nominal 8.33 T LHC dipole must stay superconducting with 0 collar fractures: B=${res.sc.bNom}, dump=${res.sc.dumpNom}, frac=${res.sc.nomCollarFrac}`);
    assert.ok(res.sc.collarFrac > 20 && res.sc.collarBreachM2 > 0.05,
      `Closed-loop live Biot-Savart over-current must fracture 3D collar, got frac=${res.sc.collarFrac}, breach=${res.sc.collarBreachM2}`);
    assert.equal(res.sc.dumpAfter, true, 'Closed-loop 2-Way collar breach MUST trip superconducting circuit arc-fault dump on GPU');
    assert.ok(res.sc.bAfter < res.sc.bFaultInit * 0.50 && Math.abs(res.sc.iAfter) < Math.abs(res.sc.iNom) * 0.50,
      `Closed-loop 2-Way arc-fault current/field collapse FAILED: B ${res.sc.bFaultInit.toFixed(2)}->${res.sc.bAfter.toFixed(2)} T, I ${res.sc.iNom.toFixed(0)}->${res.sc.iAfter.toFixed(0)} A`);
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

    // Proof 5A & 5B Assertions: Exact Optical-ID LUT Universal A3 + REAL Studio `runMlsMpmMechanicsRefreshWebGpu` Material-Swap A/B Proof!
    assert.equal(res.studioA3.universalA3Active, true, 'Studio thermal regional lane must run Universal A3 sampler live');
    assert.ok(res.studioA3.uniFits > 0 && res.studioA3.uniLookups > 0 && res.studioA3.uniDirectRegions > 0,
      `Studio Universal A3 must fit homogeneous Fe octant AND direct-escalate H2O/Na octant: fits=${res.studioA3.uniFits}, lookups=${res.studioA3.uniLookups}, direct=${res.studioA3.uniDirectRegions}`);
    assert.ok(res.studioA3.uniCpFe > 340 && res.studioA3.uniCpFe < 520 && res.studioA3.uniKthFe > 50 && res.studioA3.uniKthFe < 700 && res.studioA3.uniEpsFe >= 0.03 && res.studioA3.uniEpsFe <= 0.30,
      `Studio Universal A3 MUST resolve exact Gate 1 Fe, got cp=${res.studioA3.uniCpFe}, k=${res.studioA3.uniKthFe}, eps=${res.studioA3.uniEpsFe}`);
    assert.equal(res.studioA3.uniCpUnmapped, 0, `Unmapped Studio material ID MUST fail-closed to 0.0 cp, got ${res.studioA3.uniCpUnmapped}`);
    assert.equal(res.studioA3.uniKthUnmapped, 0, `Unmapped Studio material ID MUST fail-closed to 0.0 k, got ${res.studioA3.uniKthUnmapped}`);
    assert.equal(res.studioA3.uniEpsUnmapped, 0, `Unmapped Studio material ID MUST fail-closed to 0.0 eps, got ${res.studioA3.uniEpsUnmapped}`);
    assert.equal(res.studioA3.swapFe.status, 'mechanics-refresh-authority-accepted');
    assert.equal(res.studioA3.swapCu.status, 'mechanics-refresh-authority-accepted');
    const relVolDiff = Math.abs(res.studioA3.swapCu.restVolM3 - res.studioA3.swapFe.restVolM3) / Math.max(1e-12, res.studioA3.swapFe.restVolM3);
    const relShearDiff = Math.abs(res.studioA3.swapCu.shearPa - res.studioA3.swapFe.shearPa) / Math.max(1.0, res.studioA3.swapFe.shearPa);
    assert.ok(relVolDiff > 1e-3,
      `Studio mechanics-refresh MUST consume live Universal A3 alpha_V (identical static table, Fe vs Cu at 680 K): Fe=${res.studioA3.swapFe.restVolM3} vs Cu=${res.studioA3.swapCu.restVolM3}`);
    assert.ok(relShearDiff > 0.04,
      `Studio mechanics-refresh MUST consume live Universal A3 shear/bulk G/K (identical static table, Fe vs Cu at 680 K): Fe=${res.studioA3.swapFe.shearPa} vs Cu=${res.studioA3.swapCu.shearPa}`);

    // Proof 6 Assertions: 100% Closed-Loop Passive MSR Blackout -> SOL-4b 734.6 K Plateau + Real 3D Hole Gravity Drain!
    assert.ok(res.sol4bPlateau.msrNomPlugIntact > 0.95, `Nominal cooled MSR freeze plug must stay solid, got ${res.sol4bPlateau.msrNomPlugIntact}`);
    assert.ok(res.sol4bPlateau.plugTMeltK > 650 && res.sol4bPlateau.plugTMeltK < 820, `FLiBe plug T_melt should be ~734.6 K, got ${res.sol4bPlateau.plugTMeltK}`);
    assert.ok(res.sol4bPlateau.plateauObs > 0, `Must observe live passive-blackout FLiBe nodes mid-phase-change on isothermal plateau, got ${res.sol4bPlateau.plateauObs}`);
    assert.ok(res.sol4bPlateau.maxPlateauErrK < 0.5,
      `SOL-4b isothermal plateau VIOLATED: |T - T_melt| = ${res.sol4bPlateau.maxPlateauErrK} K during 0.05 < f_melt < 0.95`);
    assert.ok(res.sol4bPlateau.maxLiquidTempK > res.sol4bPlateau.plugTMeltK + 10.0,
      `After full latent fusion (f_melt=1), liquid must superheat cleanly past T_melt+10K: got ${res.sol4bPlateau.maxLiquidTempK} K`);
    assert.ok(res.sol4bPlateau.msrDrainedFrac > 0.35 && res.sol4bPlateau.msrKEffAfter < 0.92,
      `Closed-loop passive MSR blackout MUST drain molten salt through 3D breach & drop k_eff: drained=${res.sol4bPlateau.msrDrainedFrac}, kEff=${res.sol4bPlateau.msrKEffAfter}`);

    // Proof 7 Assertions: 100% Closed-Loop Stellarator High-Power Overload -> Live PIC Strikes -> 3D W Island Divertor Melt -> W Cooling!
    assert.ok(res.stel.role3Count > 0, `Stellarator must compile real 3D volumetric Role 3 W island divertor, got ${res.stel.role3Count}`);
    assert.equal(res.stel.gpuMacroActive, true, 'Stellarator GPU plasma macro kernel must be live');
    assert.equal(res.stel.nomSolidMelted, 0, `Nominal W7-X must melt 0 W island divertor tets, got ${res.stel.nomSolidMelted}`);
    assert.ok(res.stel.wMeltedCnt > 5 && res.stel.wBreachM2 > 0.2, `Closed-loop high-power PIC strikes must melt Stellarator W divertor, got ${res.stel.wMeltedCnt}`);
    assert.ok(res.stel.wImpAfter > res.stel.wImpNom * 5.0 && res.stel.coreTAfter < res.stel.coreTPeak * 0.85,
      `Closed-loop Stellarator 2-Way W melt -> plasma cooling FAILED: T peak=${res.stel.coreTPeak.toFixed(2)}->${res.stel.coreTAfter.toFixed(2)} keV, wImp ${res.stel.wImpNom}->${res.stel.wImpAfter}`);

    console.log(
      `[2WAY-CLOSED-LOOP-PASS] locoP=${res.loco.pDryStartBar.toFixed(1)}->${res.loco.pAfterBreachBar.toFixed(1)}bar(steps=${res.loco.drySteps}) `
      + `tokT=${res.tok.coreTPeak.toFixed(2)}->${res.tok.coreTAfter.toFixed(2)}keV(melt=${res.tok.wMeltedCnt}) `
      + `stelT=${res.stel.coreTPeak.toFixed(2)}->${res.stel.coreTAfter.toFixed(2)}keV(melt=${res.stel.wMeltedCnt}) `
      + `scArcB=${res.sc.bFaultInit.toFixed(2)}->${res.sc.bAfter.toFixed(2)}T(allK=${res.sc.allIAfter.length}) `
      + `lhcW=${res.acc.collNomK.toFixed(0)}->${res.acc.collScrapedK.toFixed(0)}K `
      + `studioA3Swap=(dV=${(relVolDiff * 100).toFixed(2)}%,dG=${(relShearDiff * 100).toFixed(1)}%) `
      + `msrClosedLoop=(obs=${res.sol4bPlateau.plateauObs},err=${res.sol4bPlateau.maxPlateauErrK.toFixed(4)}K,drain=${(res.sol4bPlateau.msrDrainedFrac * 100).toFixed(0)}%,kEff=${res.sol4bPlateau.msrKEffAfter.toFixed(2)})`
    );
  } finally {
    await browser.close();
  }
});

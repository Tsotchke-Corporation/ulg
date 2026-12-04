import test from 'node:test';
import assert from 'node:assert/strict';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('Unified Core Operators 1 & 2: Strict-SI FVM Conservation, IAPWS Boiling, Stoichiometric Chem, FLiBe Darcy, Kirchhoff-Love Shells & 2-Way FSI (Native Vulkan)', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan unified core operator proofs',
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

      const { createSpatialWorldGpu } = await import('/src/runtime/unified/spatialWorldGpu.js');
      const { createUnifiedLawGraph } = await import('/src/runtime/unified/unifiedLawGraph.js');
      const { createCompressibleMultiphaseFvmOperator } = await import('/src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js');
      const {
        compileUnifiedShellAssembly,
        buildCylinderShellSpec,
        buildFlatPlateShellSpec,
        createUnifiedStructuralFsiOperator
      } = await import('/src/runtime/unified/operators/unifiedStructuralFsiGpu.js');
      const { iapwsSatPressurePa, FLIBE_DERIVED_EOS } = await import('/src/runtime/unified/materialClosureBank.js');

      const readFloatBuf = async (buf, byteLen) => {
        const st = device.createBuffer({
          size: byteLen,
          usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
        });
        const enc = device.createCommandEncoder();
        enc.copyBufferToBuffer(buf, 0, st, 0, byteLen);
        device.queue.submit([enc.finish()]);
        await st.mapAsync(GPUMapMode.READ);
        const out = new Float32Array(st.getMappedRange().slice(0));
        st.unmap();
        st.destroy();
        return out;
      };

      // Helper to fill a fluid cell (16 floats = 64 bytes)
      const setFluidCell = (arr, idx, {
        rho = 1.2, ux = 0, uy = 0, uz = 0, eInt = 2.5e5,
        rs0 = 0, rs1 = 0, rs2 = 0, p = 101325, t = 300, phase = 1, open = 1,
        wallT = 300, wallH = 0, qVol = 0, wallApv = 0
      }) => {
        const o = idx * 16;
        const ke = 0.5 * rho * (ux * ux + uy * uy + uz * uz);
        arr[o + 0] = rho;
        arr[o + 1] = rho * ux;
        arr[o + 2] = rho * uy;
        arr[o + 3] = rho * uz;
        arr[o + 4] = rho * eInt + ke;
        arr[o + 5] = rs0;
        arr[o + 6] = rs1;
        arr[o + 7] = rs2;
        arr[o + 8] = p;
        arr[o + 9] = t;
        arr[o + 10] = phase;
        arr[o + 11] = open;
        arr[o + 12] = wallT;
        arr[o + 13] = wallH;
        arr[o + 14] = qVol;
        arr[o + 15] = wallApv;
      };

      // =========================================================================
      // PROOF 1: Compressible FVM Exact Mass & Energy Conservation + Acoustic Wave + dx vs dx/2
      // =========================================================================
      const runAcousticPulse = async (nx) => {
        const ny = 4, nz = 4;
        const nCells = nx * ny * nz;
        const init = new Float32Array(nCells * 16);
        const R = 287.0, gamma = 1.32, cv = R / (gamma - 1.0);
        const T0 = 300.0;
        const dx = 4.0 / nx;
        for (let iz = 0; iz < nz; iz += 1) {
          for (let iy = 0; iy < ny; iy += 1) {
            for (let ix = 0; ix < nx; ix += 1) {
              const x = -2.0 + (ix + 0.5) * dx;
              const gauss = Math.exp(-(x * x) / (2.0 * 0.35 * 0.35));
              const rho = 1.2 + 0.35 * gauss;
              const p = rho * R * T0;
              setFluidCell(init, (iz * ny + iy) * nx + ix, {
                rho, eInt: cv * T0, p, t: T0, phase: 1.0, open: 1.0
              });
            }
          }
        }
        const world = createSpatialWorldGpu(device, {
          label: `acoustic-${nx}`,
          gridDims: [nx, ny, nz],
          domainMinM: [-2.0, -0.5, -0.5],
          domainMaxM: [2.0, 0.5, 0.5],
          eosMode: 1,
          gravityY: 0.0,
          enableFluid: true,
          fluidCellsInit: init
        });
        const graph = createUnifiedLawGraph(world, { label: `g-acoustic-${nx}` });
        const fvm = createCompressibleMultiphaseFvmOperator(world, {
          viscosityPaS: 0.0,
          thermalCondWMK: 0.0,
          wallBcMask: 7,
          cflAcousticCap: 420.0,
          substeps: 4
        });
        graph.registerOperator(fvm);

        const vol = world.grid.cellVolumeM3;
        let m0 = 0, e0 = 0;
        for (let i = 0; i < nCells; i += 1) {
          m0 += init[i * 16 + 0] * vol;
          e0 += init[i * 16 + 4] * vol;
        }

        let stepRes = null;
        for (let s = 0; s < 5; s += 1) {
          stepRes = await graph.executeStep(0.0005, { readTelemetry: s === 4 });
        }
        const cellsEnd = await readFloatBuf(world.fluidReadBuf, nCells * 64);
        // Check symmetric outward wave at iy=1, iz=1
        const midX = Math.floor(nx / 2);
        const wingOffset = Math.max(2, Math.floor(nx * 0.22));
        const pLeft = cellsEnd[((1 * ny + 1) * nx + (midX - wingOffset)) * 16 + 8];
        const pRight = cellsEnd[((1 * ny + 1) * nx + (midX + wingOffset - 1)) * 16 + 8];
        const pCenter = cellsEnd[((1 * ny + 1) * nx + midX) * 16 + 8];
        const tel = stepRes.telemetry[fvm.id];
        graph.dispose();
        world.dispose();
        return {
          m0, e0,
          mEnd: tel.totalMassKg,
          eEnd: tel.totalEnergyJ,
          massRelErr: Math.abs(tel.totalMassKg - m0) / m0,
          energyRelErr: Math.abs(tel.totalEnergyJ - e0) / e0,
          pCenter, pLeft, pRight,
          symRelDiff: Math.abs(pLeft - pRight) / Math.max(1.0, pLeft),
          submits: stepRes.totalSubmits
        };
      };
      const ac16 = await runAcousticPulse(16);
      const ac32 = await runAcousticPulse(32);

      // =========================================================================
      // PROOF 2A: IAPWS-97 Water Boiling Pressurization (Purely from P(rho, e)!)
      // =========================================================================
      const runIapwsBoiling = async () => {
        const nx = 6, ny = 6, nz = 6;
        const nCells = nx * ny * nz;
        const init = new Float32Array(nCells * 16);
        const T0 = 373.15;
        const e0 = 4186.0 * (T0 - 273.15) + 5.0e4; // slightly wet at 1 bar
        for (let i = 0; i < nCells; i += 1) {
          setFluidCell(init, i, {
            rho: 450.0,
            eInt: e0,
            p: 101325.0,
            t: T0,
            phase: 0.02,
            open: 1.0,
            qVol: 8.5e7 // Uniform 85 MW/m^3 heating -> raises 450 kg/m^3 by ~100 K in ~2.2 s!
          });
        }
        const world = createSpatialWorldGpu(device, {
          label: 'iapws-boiler',
          gridDims: [nx, ny, nz],
          domainMinM: [0, 0, 0],
          domainMaxM: [1.2, 1.2, 1.2],
          eosMode: 0,
          gravityY: 0.0,
          enableFluid: true,
          fluidCellsInit: init
        });
        const graph = createUnifiedLawGraph(world, { label: 'g-boiler' });
        const fvm = createCompressibleMultiphaseFvmOperator(world, {
          viscosityPaS: 0.001,
          thermalCondWMK: 0.65,
          wallBcMask: 7,
          cflAcousticCap: 250.0,
          substeps: 2
        });
        graph.registerOperator(fvm);
        const m0 = 450.0 * 1.2 * 1.2 * 1.2;

        // First tiny step to read cold initial EOS pressure
        const coldRes = await graph.executeStep(0.001, { readTelemetry: true });
        const pInitBar = coldRes.telemetry[fvm.id].meanPressurePa * 1e-5;
        let hotRes = null;
        for (let s = 0; s < 140; s += 1) {
          hotRes = await graph.executeStep(0.02, { readTelemetry: s === 139 });
        }
        const tel = hotRes.telemetry[fvm.id];
        const expectedPSatBar = iapwsSatPressurePa(tel.meanTempK) * 1e-5;
        graph.dispose();
        world.dispose();
        return {
          pInitBar,
          pHotBar: tel.meanPressurePa * 1e-5,
          tHotK: tel.meanTempK,
          expectedPSatBar,
          pSatRelErr: Math.abs(tel.meanPressurePa * 1e-5 - expectedPSatBar) / Math.max(0.1, expectedPSatBar),
          massRelErr: Math.abs(tel.totalMassKg - m0) / m0
        };
      };
      const iapws = await runIapwsBoiling();

      // =========================================================================
      // PROOF 2B: Exact Stoichiometric Combustion (C + O2 -> CO2)
      // =========================================================================
      const runStoichCombustion = async () => {
        const nx = 4, ny = 4, nz = 4;
        const nCells = nx * ny * nz;
        const init = new Float32Array(nCells * 16);
        const R = 287.0, cv = R / 0.32;
        const T0 = 1200.0;
        const rho0 = 1.0;
        for (let i = 0; i < nCells; i += 1) {
          setFluidCell(init, i, {
            rho: rho0,
            eInt: cv * T0,
            rs0: 0.10, // C fuel
            rs1: 0.40, // O2 oxidizer
            rs2: 0.0,  // CO2 product
            p: rho0 * R * T0,
            t: T0,
            phase: 1.0,
            open: 1.0
          });
        }
        const world = createSpatialWorldGpu(device, {
          label: 'stoich-comb',
          gridDims: [nx, ny, nz],
          domainMinM: [0, 0, 0],
          domainMaxM: [1, 1, 1],
          eosMode: 1,
          gravityY: 0.0,
          enableFluid: true,
          fluidCellsInit: init
        });
        const graph = createUnifiedLawGraph(world, { label: 'g-comb' });
        const fvm = createCompressibleMultiphaseFvmOperator(world, {
          viscosityPaS: 0.0,
          thermalCondWMK: 0.0,
          reactionMode: 1,
          wallBcMask: 7,
          cflAcousticCap: 800.0,
          substeps: 2
        });
        graph.registerOperator(fvm);
        let resStep = null;
        for (let s = 0; s < 25; s += 1) {
          resStep = await graph.executeStep(0.004, { readTelemetry: s === 24 });
        }
        const end = await readFloatBuf(world.fluidReadBuf, nCells * 64);
        const rhoC = end[5], rhoO2 = end[6], rhoCO2 = end[7];
        const dmC = 0.10 - rhoC;
        const dmO2 = 0.40 - rhoO2;
        const dmCO2 = rhoCO2;
        const tel = resStep.telemetry[fvm.id];
        graph.dispose();
        world.dispose();
        return {
          dmC, dmO2, dmCO2,
          stoichRatio: dmO2 / Math.max(1e-9, dmC),
          expectedStoichRatio: 31.998 / 12.011,
          atomMassErr: Math.abs((dmC + dmO2) - dmCO2) / Math.max(1e-9, dmCO2),
          tEndK: tel.meanTempK,
          pEndBar: tel.meanPressurePa * 1e-5
        };
      };
      const comb = await runStoichCombustion();

      // =========================================================================
      // PROOF 3: FLiBe Exact 734.6 K Isothermal Plateau + Darcy Frozen vs Liquid Gravity Flow
      // =========================================================================
      const runFlibeDarcy = async (tempInitK, extraLatentFrac = 0) => {
        const nx = 4, ny = 8, nz = 4;
        const nCells = nx * ny * nz;
        const init = new Float32Array(nCells * 16);
        const cp = FLIBE_DERIVED_EOS.cpJKgK, Tm = FLIBE_DERIVED_EOS.tmK, dhF = FLIBE_DERIVED_EOS.dhFusJKg;
        const eVal = extraLatentFrac > 0
          ? (cp * Tm + extraLatentFrac * dhF)
          : (tempInitK > Tm ? (cp * Tm + dhF + cp * (tempInitK - Tm)) : cp * tempInitK);
        const rho0 = 1940.0;
        for (let iz = 0; iz < nz; iz += 1) {
          for (let iy = 0; iy < ny; iy += 1) {
            for (let ix = 0; ix < nx; ix += 1) {
              // Give slight vertical hydrostatic/density perturbation so liquid circulates/drains freely
              const rho = iy >= 4 ? rho0 * 1.004 : rho0 * 0.996;
              setFluidCell(init, (iz * ny + iy) * nx + ix, {
                rho,
                uy: -0.5, // Initial downward velocity to test Darcy drag arrest vs liquid flow
                eInt: eVal,
                p: 101325.0,
                t: tempInitK,
                phase: extraLatentFrac > 0 ? extraLatentFrac : (tempInitK > Tm ? 1.0 : 0.0),
                open: 1.0
              });
            }
          }
        }
        const world = createSpatialWorldGpu(device, {
          label: `flibe-${tempInitK}-${extraLatentFrac}`,
          gridDims: [nx, ny, nz],
          domainMinM: [0, 0, 0],
          domainMaxM: [0.8, 1.6, 0.8],
          eosMode: 2,
          gravityY: -9.81,
          enableFluid: true,
          fluidCellsInit: init
        });
        const graph = createUnifiedLawGraph(world, { label: `g-flibe-${tempInitK}` });
        const fvm = createCompressibleMultiphaseFvmOperator(world, {
          viscosityPaS: 0.006,
          thermalCondWMK: 1.10,
          wallBcMask: 5, // Open Y outflow/inflow? Keep closed X,Z (bits 1+4=5), open Y so gravity drains!
          cflAcousticCap: 150.0,
          darcyDragS: 800.0,
          substeps: 4
        });
        graph.registerOperator(fvm);
        let stepRes = null;
        for (let s = 0; s < 8; s += 1) {
          stepRes = await graph.executeStep(0.005, { readTelemetry: s === 7 });
        }
        const cellsEnd = await readFloatBuf(world.fluidReadBuf, nCells * 64);
        const midIdx = (1 * ny + 4) * nx + 1;
        const vyMid = cellsEnd[midIdx * 16 + 2] / Math.max(1.0, cellsEnd[midIdx * 16 + 0]);
        const tMid = cellsEnd[midIdx * 16 + 9];
        const fLiqMid = cellsEnd[midIdx * 16 + 10];
        graph.dispose();
        world.dispose();
        return { vyMid, tMid, fLiqMid };
      };
      const flibeFrozen = await runFlibeDarcy(650.0, 0.0);
      const flibeMushy = await runFlibeDarcy(FLIBE_DERIVED_EOS.tmK, 0.5);
      const flibeMelted = await runFlibeDarcy(850.0, 0.0);

      // =========================================================================
      // PROOF 4A: Locking-Free Kirchhoff-Love Flat Plate Bending (100:1 L/h vs Timoshenko!)
      // =========================================================================
      const runPlateBending = async () => {
        const a = 1.0, h = 0.010, pLoad = 2000.0;
        const spec = buildFlatPlateShellSpec({
          center: [0, 0, 0], widthX: a, widthZ: a, thicknessM: h,
          nx: 10, nz: 10, matId: 'Fe97Ni3', pinPerimeter: true
        });
        const compiled = compileUnifiedShellAssembly(spec);
        const world = createSpatialWorldGpu(device, {
          label: 'plate-timoshenko',
          gridDims: [4, 4, 4],
          domainMinM: [-1, -1, -1],
          domainMaxM: [1, 1, 1],
          enableSolid: true,
          solidNodesInit: compiled.nodesInit,
          solidElemsInit: compiled.elemsInit
        });
        const graph = createUnifiedLawGraph(world, { label: 'g-plate' });
        const shell = createUnifiedStructuralFsiOperator(world, {
          useFluidFsi: false,
          uniformPressurePa: pLoad,
          rayleighDamp: 140.0,
          enableDamage: false,
          forceScaleQ: 1000.0, // 0.001 N precision for gentle 2 kPa plate!
          substeps: 24
        });
        graph.registerOperator(shell);
        let stepRes = null;
        for (let s = 0; s < 80; s += 1) {
          stepRes = await graph.executeStep(0.008, { readTelemetry: s === 79 });
        }
        const tel = stepRes.telemetry[shell.id];
        // Analytical Timoshenko simply-supported square plate deflection:
        // K = 168 GPa, G = 80 GPa -> E = 9KG/(3K+G) = 207.12 GPa, nu = (3K-2G)/(6K+2G) = 0.2945
        const K = 168e9, G = 80e9;
        const E = (9 * K * G) / (3 * K + G);
        const nu = (3 * K - 2 * G) / (6 * K + 2 * G);
        const D = (E * h * h * h) / (12 * (1 - nu * nu));
        const wTimoshenko = 0.00406 * pLoad * Math.pow(a, 4) / D;
        graph.dispose();
        world.dispose();
        return {
          maxDispM: tel.maxDispM,
          wTimoshenkoM: wTimoshenko,
          ratio: tel.maxDispM / wTimoshenko,
          relResidual: tel.relResidual,
          maxVonMisesMPa: tel.maxVonMisesMPa
        };
      };
      const plate = await runPlateBending();

      // =========================================================================
      // PROOF 4B: Pressurized Boiler Cylinder Hoop Stress (vs Lamé P*R/h) + Translation Invariance!
      // =========================================================================
      const runBoilerCylinder = async (centerOffset) => {
        const R = 0.94, L = 4.0, h = 0.022, P = 2.0e6; // SNCF 242 A 1 exact dimensions & 20 bar!
        const spec = buildCylinderShellSpec({
          center: centerOffset, axis: 'x', radiusM: R, lengthM: L, thicknessM: h,
          nAxial: 12, nTheta: 24, matId: 'Fe97Ni3', pinEnds: 'radial-slide'
        });
        const compiled = compileUnifiedShellAssembly(spec);
        const world = createSpatialWorldGpu(device, {
          label: `boiler-cyl-${centerOffset[0]}`,
          gridDims: [4, 4, 4],
          domainMinM: [centerOffset[0] - 3, centerOffset[1] - 2, centerOffset[2] - 2],
          domainMaxM: [centerOffset[0] + 3, centerOffset[1] + 2, centerOffset[2] + 2],
          enableSolid: true,
          solidNodesInit: compiled.nodesInit,
          solidElemsInit: compiled.elemsInit
        });
        const graph = createUnifiedLawGraph(world, { label: `g-cyl-${centerOffset[0]}` });
        const shell = createUnifiedStructuralFsiOperator(world, {
          useFluidFsi: false,
          uniformPressurePa: P,
          rayleighDamp: 400.0,
          enableDamage: false,
          forceScaleQ: 100.0,
          substeps: 24
        });
        graph.registerOperator(shell);
        let stepRes = null;
        for (let s = 0; s < 65; s += 1) {
          stepRes = await graph.executeStep(0.005, { readTelemetry: s === 64 });
        }
        const tel = stepRes.telemetry[shell.id];
        // Exact analytical plane-strain Lamé Von Mises stress for axially constrained cylinder
        // using Gate 1-2 Fe97Ni3 moduli: sigma_theta = P*R/h, sigma_x = nu*sigma_theta
        const { getUnifiedMaterialRow } = await import('/src/runtime/unified/materialClosureBank.js');
        const fe97 = getUnifiedMaterialRow('Fe97Ni3');
        const K = fe97.K, G = fe97.G;
        const nu = (3 * K - 2 * G) / (6 * K + 2 * G);
        const lameHoopMPa = (P * R / h) * 1e-6;
        const lameMPa = lameHoopMPa * Math.sqrt(1 - nu + nu * nu);
        graph.dispose();
        world.dispose();
        return {
          maxVonMisesMPa: tel.maxVonMisesMPa,
          lameHoopMPa,
          lameMPa,
          lameRelErr: Math.abs(tel.maxVonMisesMPa - lameMPa) / lameMPa,
          maxDispM: tel.maxDispM,
          relResidual: tel.relResidual,
          intactFrac: tel.intactFrac
        };
      };
      const cylOrigin = await runBoilerCylinder([0, 0, 0]);
      const cylShifted = await runBoilerCylinder([17.3, -9.4, 11.8]);

      // =========================================================================
      // PROOF 4C: Associative J2 Radial-Return Plasticity — Permanent Set on Unloading + Substep Invariance!
      // =========================================================================
      const runJ2Plasticity = async (substeps) => {
        const R = 0.50, L = 1.6, h = 0.008;
        const spec = buildCylinderShellSpec({
          center: [0, 0, 0], axis: 'x', radiusM: R, lengthM: L, thicknessM: h,
          nAxial: 8, nTheta: 20, matId: 'Cu', pinEnds: 'radial-slide' // Cu yield = 110 MPa
        });
        const compiled = compileUnifiedShellAssembly(spec);
        const world = createSpatialWorldGpu(device, {
          label: `j2-plastic-${substeps}`,
          gridDims: [4, 4, 4], domainMinM: [-2, -2, -2], domainMaxM: [2, 2, 2],
          enableSolid: true, solidNodesInit: compiled.nodesInit, solidElemsInit: compiled.elemsInit
        });
        const graph = createUnifiedLawGraph(world, { label: `g-j2-${substeps}` });
        const shell = createUnifiedStructuralFsiOperator(world, {
          useFluidFsi: false,
          uniformPressurePa: 2.6e6, // P*R/h = 162.5 MPa >> 110 MPa Cu yield!
          rayleighDamp: 450.0,
          enableDamage: false,
          forceScaleQ: 10.0,
          substeps
        });
        graph.registerOperator(shell);
        let loadRes = null;
        for (let s = 0; s < 30; s += 1) {
          loadRes = await graph.executeStep(0.004, { readTelemetry: s === 29 });
        }
        const loaded = loadRes.telemetry[shell.id];
        // Unload pressure completely to 0 Pa and relax -> true J2 plasticity must retain permanent plastic set!
        shell.setParams({ uniformPressurePa: 0.0 });
        let unloadRes = null;
        for (let s = 0; s < 35; s += 1) {
          unloadRes = await graph.executeStep(0.004, { readTelemetry: s === 34 });
        }
        const unloaded = unloadRes.telemetry[shell.id];
        graph.dispose();
        world.dispose();
        return {
          peakDispM: loaded.maxDispM,
          unloadedDispM: unloaded.maxDispM,
          peakVmMPa: loaded.maxVonMisesMPa,
          unloadedVmMPa: unloaded.maxVonMisesMPa,
          maxPlasticStrain: unloaded.maxPlasticStrain
        };
      };
      const j2Sub12 = await runJ2Plasticity(12);
      const j2Sub24 = await runJ2Plasticity(24);

      // =========================================================================
      // PROOF 5: Closed-Loop Two-Way FSI (First-Law Conjugate Heat Conservation + Rupture Blowdown!)
      // =========================================================================
      const runTwoWayFsi = async (enableDamage) => {
        const nx = 12, ny = 12, nz = 12;
        const nCells = nx * ny * nz;
        const R = 0.52, L = 1.6, h = 0.004;
        const spec = buildCylinderShellSpec({
          center: [0, 0, 0], axis: 'x', radiusM: R, lengthM: L, thicknessM: h,
          nAxial: 8, nTheta: 20, matId: 'Cu', initTempK: 300.0, pinEnds: 'fixed'
        });
        const compiled = compileUnifiedShellAssembly(spec);
        const init = new Float32Array(nCells * 16);
        const Rg = 287.0, cv = Rg / 0.32;
        const minM = [-1.2, -1.2, -1.2], maxM = [1.2, 1.2, 1.2];
        const dx = 2.4 / nx;
        const insideIndices = [];
        for (let iz = 0; iz < nz; iz += 1) {
          for (let iy = 0; iy < ny; iy += 1) {
            for (let ix = 0; ix < nx; ix += 1) {
              const cx = minM[0] + (ix + 0.5) * dx;
              const cy = minM[1] + (iy + 0.5) * dx;
              const cz = minM[2] + (iz + 0.5) * dx;
              const r = Math.hypot(cy, cz);
              const inside = Math.abs(cx) < 0.65 && r < R - 0.08;
              const onRadialWall = Math.abs(cx) <= 0.85 && Math.abs(r - R) <= dx * 0.65;
              const onEndCap = Math.abs(Math.abs(cx) - 0.78) <= dx * 0.65 && r <= R + dx * 0.4;
              const onWall = onRadialWall || onEndCap;
              const T = inside ? 1100.0 : 300.0;
              const P = inside ? 4.0e6 : 1.0e5; // 40 bar inside -> 520 MPa Cu hoop >> 110 MPa yield!
              const rho = P / (Rg * T);
              const ci = (iz * ny + iy) * nx + ix;
              if (inside) insideIndices.push(ci);
              setFluidCell(init, ci, {
                rho, eInt: cv * T, p: P, t: T, phase: 1.0,
                open: onWall ? 0.0 : 1.0
              });
            }
          }
        }
        const world = createSpatialWorldGpu(device, {
          label: `fsi-${enableDamage ? 'breach' : 'intact'}`,
          gridDims: [nx, ny, nz],
          domainMinM: minM,
          domainMaxM: maxM,
          eosMode: 1,
          gravityY: 0.0,
          enableFluid: true,
          enableSolid: true,
          fluidCellsInit: init,
          solidNodesInit: compiled.nodesInit,
          solidElemsInit: compiled.elemsInit
        });
        const graph = createUnifiedLawGraph(world, { label: `g-fsi-${enableDamage}` });
        const shell = createUnifiedStructuralFsiOperator(world, {
          useFluidFsi: true,
          convectiveHWM2K: 2400.0,
          rayleighDamp: 300.0,
          enableDamage,
          forceScaleQ: 10.0,
          substeps: 12
        });
        const fvm = createCompressibleMultiphaseFvmOperator(world, {
          after: [shell.id],
          viscosityPaS: 0.002,
          thermalCondWMK: 0.05,
          wallBcMask: 7,
          cflAcousticCap: 900.0,
          substeps: 4
        });
        graph.registerOperator(shell);
        graph.registerOperator(fvm);

        // Initial total coupled energy (fluid E_tot + shell m*cp*T)
        const vol = world.grid.cellVolumeM3;
        let eFluid0 = 0;
        for (let i = 0; i < nCells; i += 1) eFluid0 += init[i * 16 + 4] * vol;
        const eShell0 = compiled.totalMassKg * 385.0 * 300.0;
        const eTot0 = eFluid0 + eShell0;

        let stepRes = null;
        for (let s = 0; s < 32; s += 1) {
          stepRes = await graph.executeStep(0.001, { readTelemetry: s === 31 });
        }
        const cellsEnd = await readFloatBuf(world.fluidReadBuf, nCells * 64);
        let pInMean = 0;
        for (const ci of insideIndices) pInMean += cellsEnd[ci * 16 + 8];
        pInMean /= Math.max(1, insideIndices.length);

        const sTel = stepRes.telemetry[shell.id];
        const fTel = stepRes.telemetry[fvm.id];
        const eTotEnd = fTel.totalEnergyJ + sTel.totalThermalEnergyJ;
        graph.dispose();
        world.dispose();
        return {
          eTot0,
          eTotEnd,
          eFluid0,
          eFluidEnd: fTel.totalEnergyJ,
          eShell0,
          eShellEnd: sTel.totalThermalEnergyJ,
          coupledEnergyRelErr: Math.abs(eTotEnd - eTot0) / eTot0,
          shellMaxTempK: sTel.maxTempK,
          shellMaxVmMPa: sTel.maxVonMisesMPa,
          breachAreaM2: sTel.breachAreaM2,
          intactFrac: sTel.intactFrac,
          insidePressureBar: pInMean * 1e-5,
          submits: stepRes.totalSubmits
        };
      };
      const fsiIntact = await runTwoWayFsi(false);
      const fsiBreach = await runTwoWayFsi(true);

      device.destroy();
      return {
        gpuErrs,
        ac16, ac32,
        iapws,
        comb,
        flibeFrozen, flibeMushy, flibeMelted,
        plate,
        cylOrigin, cylShifted,
        j2Sub12, j2Sub24,
        fsiIntact, fsiBreach
      };
    });

    console.log('UNIFIED CORE OPERATORS VULKAN RESULTS:', JSON.stringify(res, null, 2));
    assert.deepEqual(errors, [], `Browser console/page errors: ${errors.join('; ')}`);
    assert.deepEqual(res.gpuErrs, [], `WebGPU uncaptured errors: ${res.gpuErrs.join('; ')}`);

    // Proof 1: FVM conservation, real outward acoustic wave propagation, dx vs dx/2 sensitivity & 1 submit/step
    assert.ok(res.ac16.massRelErr < 1e-4, `ac16 mass err ${res.ac16.massRelErr}`);
    assert.ok(res.ac32.massRelErr < 1e-4, `ac32 mass err ${res.ac32.massRelErr}`);
    assert.ok(res.ac16.energyRelErr < 1e-3, `ac16 energy err ${res.ac16.energyRelErr}`);
    assert.ok(res.ac32.energyRelErr < 1e-3, `ac32 energy err ${res.ac32.energyRelErr}`);
    assert.ok(res.ac16.pCenter < 126000 && res.ac32.pCenter < 126000,
      `Acoustic peak must propagate outward from 133 kPa (ac16=${res.ac16.pCenter}, ac32=${res.ac32.pCenter} Pa)`);
    assert.ok(res.ac16.pLeft > 105500 && res.ac32.pLeft > 105500,
      `Acoustic wave must arrive at wings above 103 kPa (ac16=${res.ac16.pLeft}, ac32=${res.ac32.pLeft} Pa)`);
    assert.ok(Math.abs(res.ac32.pCenter - res.ac16.pCenter) > 10.0,
      `Grid refinement dx vs dx/2 must resolve different wave dispersion (${res.ac16.pCenter} vs ${res.ac32.pCenter})`);
    assert.ok(res.ac16.symRelDiff < 1e-3, `ac16 wave asymmetry ${res.ac16.symRelDiff}`);
    assert.ok(res.ac32.symRelDiff < 1e-3, `ac32 wave asymmetry ${res.ac32.symRelDiff}`);
    assert.equal(res.ac16.submits, 5, 'UnifiedLawGraph must execute in 1 submit/step');

    // Proof 2A: IAPWS-97 boiling pressure rise directly from conservative (rho, E)
    assert.ok(res.iapws.pInitBar < 2.0, `Expected cold/1bar start, got ${res.iapws.pInitBar} bar`);
    assert.ok(res.iapws.pHotBar > 10.0, `Expected boiling pressurization > 10 bar, got ${res.iapws.pHotBar} bar`);
    assert.ok(res.iapws.pSatRelErr < 0.12, `IAPWS P_sat mismatch: ${res.iapws.pHotBar} vs ${res.iapws.expectedPSatBar}`);
    assert.ok(res.iapws.massRelErr < 1e-4, `IAPWS water mass err ${res.iapws.massRelErr}`);

    // Proof 2B: Exact stoichiometric combustion C + O2 -> CO2
    assert.ok(res.comb.dmC > 0.01, `Expected coal burn, dmC=${res.comb.dmC}`);
    assert.ok(Math.abs(res.comb.stoichRatio - res.comb.expectedStoichRatio) < 0.01,
      `Stoichiometry ratio ${res.comb.stoichRatio} != ${res.comb.expectedStoichRatio}`);
    assert.ok(res.comb.atomMassErr < 1e-4, `Atomic mass err ${res.comb.atomMassErr}`);
    assert.ok(res.comb.tEndK > 1500.0, `Expected exothermic temp rise, got ${res.comb.tEndK} K`);

    // Proof 3: FLiBe exact 734.6 K plateau & Darcy freeze vs liquid flow
    assert.ok(Math.abs(res.flibeMushy.tMid - 734.6) < 0.05, `FLiBe plateau err: ${res.flibeMushy.tMid} K`);
    assert.ok(Math.abs(res.flibeFrozen.vyMid) < 0.02, `Frozen FLiBe must stay immobilized, vy=${res.flibeFrozen.vyMid}`);
    assert.ok(Math.abs(res.flibeMelted.vyMid) > 0.30, `Melted FLiBe must drain under gravity, vy=${res.flibeMelted.vyMid}`);

    // Proof 4A: Locking-free Kirchhoff-Love flat plate bending (100:1 L/h — tightened Timoshenko band!)
    assert.ok(res.plate.ratio > 0.70 && res.plate.ratio < 1.18,
      `100:1 plate deflection ratio vs Timoshenko = ${res.plate.ratio} (disp=${res.plate.maxDispM}, timo=${res.plate.wTimoshenkoM})`);
    assert.ok(res.plate.relResidual < 0.10, `Plate residual ${res.plate.relResidual}`);

    // Proof 4B: Pressurized boiler cylinder hoop stress (Lamé P*R/h) & exact translation invariance
    assert.ok(res.cylOrigin.lameRelErr < 0.15,
      `Boiler hoop stress ${res.cylOrigin.maxVonMisesMPa} MPa vs Lamé ${res.cylOrigin.lameMPa} MPa`);
    assert.ok(res.cylOrigin.relResidual < 0.05, `Cylinder residual ${res.cylOrigin.relResidual}`);
    const vmShiftErr = Math.abs(res.cylShifted.maxVonMisesMPa - res.cylOrigin.maxVonMisesMPa) / res.cylOrigin.maxVonMisesMPa;
    const dispShiftErr = Math.abs(res.cylShifted.maxDispM - res.cylOrigin.maxDispM) / res.cylOrigin.maxDispM;
    assert.ok(vmShiftErr < 1e-3, `Cylinder off-origin VM shift error ${vmShiftErr}`);
    assert.ok(dispShiftErr < 1e-3, `Cylinder off-origin disp shift error ${dispShiftErr}`);

    // Proof 4C: True Associative J2 Radial-Return Plasticity — Permanent Plastic Set + Substep Invariance!
    assert.ok(res.j2Sub24.maxPlasticStrain > 5e-4, `Expected plastic yielding ep=${res.j2Sub24.maxPlasticStrain}`);
    assert.ok(res.j2Sub24.unloadedDispM > res.j2Sub24.peakDispM * 0.10,
      `Unloaded yielded Cu shell must retain permanent plastic set (${res.j2Sub24.unloadedDispM} vs peak ${res.j2Sub24.peakDispM} m)`);
    const plSubDiff = Math.abs(res.j2Sub24.maxPlasticStrain - res.j2Sub12.maxPlasticStrain) / Math.max(1e-9, res.j2Sub24.maxPlasticStrain);
    assert.ok(plSubDiff < 0.20, `J2 radial return must be substep-invariant (sub12=${res.j2Sub12.maxPlasticStrain} vs sub24=${res.j2Sub24.maxPlasticStrain})`);

    // Proof 5: Two-Way FSI First-Law Conservation & Structural Breach -> Blowdown
    assert.ok(res.fsiIntact.shellMaxTempK > 302.0, `Shell must heat from hot fluid, got ${res.fsiIntact.shellMaxTempK} K`);
    assert.ok(res.fsiIntact.eFluidEnd < res.fsiIntact.eFluid0, 'Fluid must lose energy equal to shell gain');
    assert.ok(res.fsiIntact.coupledEnergyRelErr < 0.02,
      `First-Law coupled fluid+shell energy error ${res.fsiIntact.coupledEnergyRelErr}`);
    assert.ok(res.fsiBreach.breachAreaM2 > 0.2, `Overpressured thin Cu cylinder must rupture, breachArea=${res.fsiBreach.breachAreaM2}`);
    assert.ok(res.fsiBreach.intactFrac < 0.85, `Expected ruptured panels, intactFrac=${res.fsiBreach.intactFrac}`);
    assert.ok(res.fsiBreach.coupledEnergyRelErr < 0.02,
      `Breached vessel inside closed box must still conserve First-Law energy (${res.fsiBreach.coupledEnergyRelErr})`);
    assert.ok(res.fsiBreach.insidePressureBar > 1.0 && res.fsiBreach.insidePressureBar < res.fsiIntact.insidePressureBar * 0.85,
      `Breached vessel must blow down into ambient box (${res.fsiBreach.insidePressureBar} vs intact ${res.fsiIntact.insidePressureBar} bar)`);
    assert.equal(res.fsiBreach.submits, 32, 'Coupled 2-operator step must run in 1 submit/step');
  } finally {
    await browser.close();
  }
});

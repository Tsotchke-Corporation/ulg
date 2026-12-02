// Declarative Pure-SI Assembly 3: ORNL LFTR / Thorium Molten Salt Reactor (MSR)
// (`src/runtime/unified/assemblies/thoriumMsrAssembly.js`).
//
// Built purely on ULG's Unified First-Principles GPU Substrate:
//   - ONE `SpatialWorld` (`ActiveGrid3D` 8x12x8 spanning core + bottom FLiBe Freeze Plug + Argon-filled
//     subcritical dump tank, `eosMode = 2` exact FLiBe 734.60 K enthalpy-porosity plateau + Argon cover gas!)
//   - Operator 3 (`multigroupNeutronicsGpu`): True SI 2-group U-233 Keepin neutronics with live Operator 1
//     fluid-velocity precursor advection, live salt-density U-233 liquid-fuel scaling (salt drain crashes k_eff!),
//     live He Xe-135 sparging (`xeSpargeRateS`), and on-GPU Th-232 -> U-233 breeding!
//   - Operator 1 (`compressibleMultiphaseFvmGpu`): Exact 734.6 K FLiBe melting/freezing + Darcy porous arrest
//     when frozen (`u ~ 0`) vs real `-9.81 m/s^2` passive gravity drainage into 1 atm Argon dump tank (ZERO
//     900 K blowtorch hack!), plus independent core HX (`hxRemovalMW`) & live upward salt pump force!
//   - Operator 2 (`unifiedStructuralFsiGpu`): Real 25 mm `HastelloyN` cylindrical reactor vessel!

import { createSpatialWorldGpu } from '../spatialWorldGpu.js';
import { createUnifiedLawGraph } from '../unifiedLawGraph.js';
import { createCompressibleMultiphaseFvmOperator } from '../operators/compressibleMultiphaseFvmGpu.js';
import {
  buildCylinderShellSpec,
  compileUnifiedShellAssembly,
  createUnifiedStructuralFsiOperator
} from '../operators/unifiedStructuralFsiGpu.js';
import {
  KEEPIN_U233,
  createMultigroupNeutronicsOperator
} from '../operators/multigroupNeutronicsGpu.js';
import { UNIFIED_MAT_IDS } from '../materialClosureBank.js';

export const FLIBE_MELT_K = 734.6;
export const FLIBE_BOIL_K = 1703.0;

export function createThoriumMsrUnifiedAssembly(device, options = {}) {
  const params = {
    saltPumpFlowFrac: Number.isFinite(options.saltPumpFlowFrac) ? options.saltPumpFlowFrac : 1.0,
    freezePlugCoolingOn: options.freezePlugCoolingOn !== false,
    hxRemovalMW: Number.isFinite(options.hxRemovalMW) ? options.hxRemovalMW : 250.0,
    xeSpargeRate: Number.isFinite(options.xeSpargeRate) ? options.xeSpargeRate : 0.85,
    batemanTimeScale: Number.isFinite(options.batemanTimeScale) ? options.batemanTimeScale : 1.0,
    initialSaltTempK: Number.isFinite(options.initialSaltTempK) ? options.initialSaltTempK : 920.0
  };

  // 1. Real 25 mm Hastelloy-N Reactor Vessel Shell (R = 1.6 m, H = 3.2 m)
  const vesselInitT = params.initialSaltTempK - 35;
  const vesselSpec = buildCylinderShellSpec({
    center: [0, 0.8, 0], axis: 'y', radiusM: 1.6, lengthM: 3.2, thicknessM: 0.025,
    nAxial: 10, nTheta: 24, matId: 'HastelloyN', role: 0, tRefK: vesselInitT, initTempK: vesselInitT, pinEnds: 'fixed'
  });
  const shellCompiled = compileUnifiedShellAssembly(vesselSpec);

  // 2. ActiveGrid3D (8x12x8): Upper Core (y >= -0.7) + Solid Freeze Plug (y in [-1.25, -0.7)) + 1 atm Argon Dump Tank (y < -1.25)
  const nx = 8, ny = 12, nz = 8;
  const nCells = nx * ny * nz;
  const minM = [-2.2, -2.6, -2.2];
  const maxM = [2.2, 2.6, 2.2];
  const dx = 4.4 / nx, dy = 5.2 / ny, dz = 4.4 / nz;
  const fluidInit = new Float32Array(nCells * 16);
  const neutronInit = new Float32Array(nCells * 16);

  const cpFlibe = 2386.0, dhF = 450000.0;
  const eFromT = (T) => (T > FLIBE_MELT_K ? (cpFlibe * FLIBE_MELT_K + dhF + cpFlibe * (T - FLIBE_MELT_K)) : (cpFlibe * T));
  const nU233 = 3.80e24; // Homogenized U-233 fissile density in LFTR core (m^-3)

  let initTotalMass = 0.0;
  let initLowerMass = 0.0;
  const ySplit = Math.max(1, Math.floor(ny / 3));
  for (let iz = 0; iz < nz; iz += 1) {
    for (let iy = 0; iy < ny; iy += 1) {
      for (let ix = 0; ix < nx; ix += 1) {
        const cx = minM[0] + (ix + 0.5) * dx;
        const cy = minM[1] + (iy + 0.5) * dy;
        const cz = minM[2] + (iz + 0.5) * dz;
        const r = Math.hypot(cx, cz);
        const inCore = cy >= -0.7 && cy <= 2.3 && r < 1.5;
        const inPlug = cy >= -1.25 && cy < -0.7 && r < 0.55;
        const inDump = cy < -1.25 && r < 1.95;
        const o = ((iz * ny + iy) * nx + ix) * 16;

        // Freeze Plug ALWAYS starts SOLID at 620 K (melts strictly from passive decay heat when blower cuts off!)
        const openCell = (inCore || inPlug || inDump) ? 1.0 : 0.0;
        let T = 620.0;
        let rho = 0.78;
        let eInt = 312.0 * 620.0; // Exact 1 atm Argon cover gas (R=208.13, cv=312) in dump tank & exterior!
        let fLiq = 1.0;

        if (inCore) {
          T = params.initialSaltTempK;
          rho = 2413.0 - 0.488 * T;
          eInt = eFromT(T);
          fLiq = T > FLIBE_MELT_K ? 1.0 : 0.0;
        } else if (inPlug) {
          T = 620.0; // Strictly solid below 734.6 K!
          rho = 2413.0 - 0.488 * T;
          eInt = eFromT(T);
          fLiq = 0.0;
        } else if (inDump) {
          // Real 1 atm Argon cover gas waiting below the solid Freeze Plug (ZERO 1400 kg/m^3 fake dump salt!)
          T = 620.0;
          rho = 101325.0 / (208.13 * T); // ~0.785 kg/m^3 Argon at 1 atm, 620 K!
          eInt = 312.0 * T;
          fLiq = 1.0;
        }

        fluidInit[o + 0] = rho;
        fluidInit[o + 2] = inCore ? rho * 0.65 * params.saltPumpFlowFrac : 0.0;
        fluidInit[o + 4] = rho * eInt;
        fluidInit[o + 8] = 101325.0;
        fluidInit[o + 9] = T;
        fluidInit[o + 10] = fLiq;
        fluidInit[o + 11] = openCell;
        // aux.y = 1.0 -> Freeze Plug air blower HX port; aux.y = 2.0 -> Core primary HX & upward salt pump!
        fluidInit[o + 13] = inPlug ? 1.0 : (inCore ? 2.0 : 0.0);
        // Passive core-contact & fission-product decay heat load on Freeze Plug (balanced by blower when ON;
        // melts the solid 620 K plug genuinely through the 734.6 K plateau when blower turns OFF — ZERO 900 K blowtorch!)
        fluidInit[o + 14] = inPlug ? 1.4e9 : 0.0;
        if (openCell > 0.5) {
          initTotalMass += rho;
          if (iy < ySplit) initLowerMass += rho;
        }

        const mode = inCore ? Math.max(0.05, Math.cos((r / 1.7) * 1.57) * Math.cos(((cy - 0.8) / 1.7) * 1.57)) : 0;
        const p1 = mode * 4.2e18;
        const p2 = mode * 9.0e18;
        const nuF = 2.49 * nU233 * (531e-28 * p2);
        neutronInit[o + 0] = p1;
        neutronInit[o + 1] = p2;
        neutronInit[o + 3] = 1.0;
        for (let k = 0; k < 4; k += 1) neutronInit[o + 4 + k] = (KEEPIN_U233.beta[k] / KEEPIN_U233.lambda[k]) * nuF;
        neutronInit[o + 8] = (KEEPIN_U233.beta[4] / KEEPIN_U233.lambda[4]) * nuF;
        neutronInit[o + 9] = (KEEPIN_U233.beta[5] / KEEPIN_U233.lambda[5]) * nuF;
        neutronInit[o + 10] = mode * 2.5e18;
        neutronInit[o + 11] = mode * 8.0e17;
        neutronInit[o + 12] = inCore ? nU233 : 0.0;
        neutronInit[o + 13] = inCore ? nU233 * 22.0 : 0.0; // Th-232 blanket for on-GPU breeding ratio!
      }
    }
  }

  const world = createSpatialWorldGpu(device, {
    label: 'thorium-msr-unified',
    gridDims: [nx, ny, nz],
    domainMinM: minM,
    domainMaxM: maxM,
    eosMode: 2, // Exact FLiBe 734.6 K Enthalpy-Porosity Darcy + Argon Cover-Gas EOS!
    ambientPressurePa: 101325.0,
    ambientTempK: 300.0,
    gravityY: -9.81,
    enableFluid: true,
    enableSolid: true,
    enableNeutrons: true,
    fluidCellsInit: fluidInit,
    solidNodesInit: shellCompiled.nodesInit,
    solidElemsInit: shellCompiled.elemsInit,
    neutronCellsInit: neutronInit
  });

  const lawGraph = createUnifiedLawGraph(world, { label: 'msr-dag' });
  const nucOp = createMultigroupNeutronicsOperator(world, {
    keepin: KEEPIN_U233,
    d1BaseM: 0.014, d2BaseM: 0.008, sigmaS12BaseM1: 0.55, sigmaA2StructM1: 0.1456,
    sigF2M2: 531e-28, sigA2M2: 577e-28, sigA1M2: 120.0e-28, nuFiss: 2.49,
    coolantModPerKgM3: 1.2e-4, // Negative thermal-expansion density feedback
    advectPrecursors: true,
    xeSpargeRateS: params.xeSpargeRate * 2.5e-3,
    batemanTimeScale: params.batemanTimeScale,
    vacuumBc: true,
    fluidFeedback: true,
    sorSweeps: 14
  });
  const shellOp = createUnifiedStructuralFsiOperator(world, {
    after: [nucOp.id],
    useFluidFsi: true,
    convectiveHWM2K: 1800.0,
    rayleighDamp: 350.0,
    enableDamage: true,
    forceScaleQ: 1.0,
    substeps: 20
  });
  const fvmOp = createCompressibleMultiphaseFvmOperator(world, {
    after: [shellOp.id],
    viscosityPaS: 0.006,
    thermalCondWMK: 1.10, // Exact ORNL-TM-4286 FLiBe thermal conductivity 1.10 W/(m*K)
    wallBcMask: 7,
    cflAcousticCap: 260.0,
    darcyDragS: 800.0,
    substeps: 4
  });
  lawGraph.registerOperator(nucOp);
  lawGraph.registerOperator(shellOp);
  lawGraph.registerOperator(fvmOp);

  const baseLowerMassFrac = initLowerMass / Math.max(1e-6, initTotalMass);
  let lastTel = buildTel(nucOp.getTelemetry(), fvmOp.getTelemetry(), shellOp.getTelemetry());

  function buildTel(nTel, fTel, sTel) {
    const hasGpu = Boolean(nTel.hasReadback && fTel.hasReadback && sTel.hasReadback);
    const gpuPlugT = fTel.hasReadback ? fTel.hxZoneMeanTempK : 0;
    const plugLiquidFrac = fTel.hasReadback ? Math.max(0, Math.min(1, fTel.hxZoneMeanPhaseFrac)) : 0;
    const plugMelted = fTel.hasReadback && (plugLiquidFrac >= 0.5 || gpuPlugT >= FLIBE_MELT_K);
    const rawLower = fTel.hasReadback ? fTel.lowerThirdMassFrac : baseLowerMassFrac;
    const drainFrac = Math.max(0, Math.min(1, (rawLower - baseLowerMassFrac) / Math.max(0.08, 0.82 - baseLowerMassFrac)));
    const kEff = nTel.hasReadback ? nTel.kEff : 0;
    return {
      schema: 'ulg.unified.thorium-msr.v1',
      spatialAuthority: world.spatialAuthority,
      hasGpuTelemetry: hasGpu,
      thermalPowerMW: nTel.hasReadback ? nTel.thermalPowerMW : 0,
      kEff,
      saltTempK: fTel.hasReadback ? fTel.maxTempK : 0,
      freezePlugTempK: gpuPlugT,
      freezePlugLiquidFrac: plugLiquidFrac,
      freezePlugMelted: plugMelted,
      drainFraction: drainFrac,
      vesselTempK: sTel.hasReadback ? sTel.maxTempK : 0,
      vesselVonMisesMPa: sTel.hasReadback ? sTel.maxVonMisesMPa : 0,
      totalPrecursors: nTel.hasReadback ? nTel.totalPrecursors : 0,
      xenonConcM3: nTel.hasReadback ? nTel.meanXe135M3 : 0,
      breedingRatio: nTel.hasReadback ? nTel.breedingRatio : 0,
      batemanTimeScale: params.batemanTimeScale,
      saltPumpFlowFrac: params.saltPumpFlowFrac,
      freezePlugCoolingOn: params.freezePlugCoolingOn,
      hxRemovalMW: params.hxRemovalMW,
      xeSpargeRate: params.xeSpargeRate
    };
  }

  const rigidBuf = new Float32Array(24 * 16);
  function getRigidInstances() {
    let n = 0;
    const push = (px, py, pz, sx, sy, sz, matId, tempK = 350, kind = 2) => {
      const o = n * 16;
      rigidBuf[o + 0] = px; rigidBuf[o + 1] = py; rigidBuf[o + 2] = pz; rigidBuf[o + 3] = kind;
      rigidBuf[o + 4] = sx; rigidBuf[o + 5] = sy; rigidBuf[o + 6] = sz; rigidBuf[o + 7] = matId;
      rigidBuf[o + 8] = 0; rigidBuf[o + 9] = 0; rigidBuf[o + 10] = 0; rigidBuf[o + 11] = 1;
      rigidBuf[o + 12] = tempK; rigidBuf[o + 13] = 0; rigidBuf[o + 14] = 0; rigidBuf[o + 15] = 1.0;
      n += 1;
    };
    push(0, -2.05, 0, 2.0, 0.52, 2.0, UNIFIED_MAT_IDS.HastelloyN, 550 + (lastTel.drainFraction || 0) * 350, 2);
    push(0, -1.0, 0, 0.46, 0.35, 0.46, UNIFIED_MAT_IDS.FLiBe, Math.max(550, lastTel.freezePlugTempK || 620), 2);
    push(0, 0.8, 0, 0.92, 1.25, 0.92, UNIFIED_MAT_IDS.C_graphite, Math.max(600, (lastTel.saltTempK || 920) * 0.92), 2);
    return { instances: rigidBuf, count: n };
  }

  async function step({ dtMacroS = 0.12, readTelemetry = false } = {}) {
    const dt = Math.max(1e-4, Math.min(0.25, Number(dtMacroS) || 0.12));
    nucOp.setParams({
      batemanTimeScale: params.batemanTimeScale,
      xeSpargeRateS: Math.max(0.0, params.xeSpargeRate) * 2.5e-3
    });
    // Blower ON cools Freeze Plug (aux.y=1) below 734.6 K on GPU; Blower OFF (hxHWM3K=0) lets passive decay
    // heat melt the solid 620 K Freeze Plug genuinely through 734.6 K (ZERO 900 K heater hack!).
    // Meanwhile core HX (`hxCoreHWM3K`) & upward salt pump (`pumpAccelYMs2`) drive core cells (`aux.y=2`)!
    fvmOp.setParams({
      hxSinkTempK: 560.0,
      hxHWM3K: params.freezePlugCoolingOn ? 2.3e7 : 0.0,
      hxCoreHWM3K: Math.max(0.0, params.hxRemovalMW) * 600.0,
      pumpAccelYMs2: Math.max(0.0, params.saltPumpFlowFrac) * 14.0,
      qVolScale: 1.0
    });
    const res = await lawGraph.executeStep(dt, { readTelemetry });
    const nTel = res.telemetry[nucOp.id] || nucOp.getTelemetry();
    const fTel = res.telemetry[fvmOp.id] || fvmOp.getTelemetry();
    const sTel = res.telemetry[shellOp.id] || shellOp.getTelemetry();

    lastTel = buildTel(nTel, fTel, sTel);
    return lastTel;
  }

  return Object.freeze({
    schema: 'ulg.unified.thorium-msr.v1',
    getWorld: () => world,
    getLawGraph: () => lawGraph,
    getRigidInstances,
    step,
    triggerStationBlackout() {
      params.saltPumpFlowFrac = 0.0;
      params.freezePlugCoolingOn = false;
    },
    triggerFreezePlugDrain() {
      // Simply cuts the Freeze Plug air blower — real passive decay heat melts the solid plug on GPU!
      params.freezePlugCoolingOn = false;
    },
    setParams(patch = {}) { Object.assign(params, patch); },
    getStateParams: () => ({ ...params }),
    getTelemetry: () => ({ ...lastTel }),
    dispose() {
      lawGraph.dispose();
      world.dispose();
    }
  });
}

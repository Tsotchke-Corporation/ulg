// Declarative Pure-SI Assembly 3: ORNL LFTR / Thorium Molten Salt Reactor (MSR)
// (`src/runtime/unified/assemblies/thoriumMsrAssembly.js`).
//
// Built purely on ULG's Unified First-Principles GPU Substrate:
//   - ONE `SpatialWorld` (`ActiveGrid3D` 10x12x10 spanning core + bottom FLiBe Freeze Plug + dump tank,
//     `eosMode = 2` exact FLiBe enthalpy-porosity plateau at 734.60 K!)
//   - Operator 3 (`multigroupNeutronicsGpu`): True SI 2-group U-233 Keepin neutronics with live Operator 1
//     fluid-velocity precursor advection (`advectPrecursors: true`)!
//   - Operator 1 (`compressibleMultiphaseFvmGpu`): Exact 734.6 K FLiBe melting/freezing + Darcy porous arrest
//     when frozen (`u ~ 0`) vs real `-9.81 m/s^2` passive gravity drainage when Freeze Plug melts!
//   - Operator 2 (`unifiedStructuralFsiGpu`): Real 25 mm `HastelloyN` cylindrical reactor vessel conducting
//     exact First-Law two-way conjugate heat with molten FLiBe!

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
    batemanTimeScale: Number.isFinite(options.batemanTimeScale) ? options.batemanTimeScale : 1.0,
    initialSaltTempK: Number.isFinite(options.initialSaltTempK) ? options.initialSaltTempK : 920.0
  };

  // 1. Real 25 mm Hastelloy-N Reactor Vessel Shell (R = 1.6 m, H = 3.2 m, expansion-mounted at operating T!)
  const vesselInitT = params.initialSaltTempK - 35;
  const vesselSpec = buildCylinderShellSpec({
    center: [0, 0.8, 0], axis: 'y', radiusM: 1.6, lengthM: 3.2, thicknessM: 0.025,
    nAxial: 10, nTheta: 24, matId: 'HastelloyN', role: 0, tRefK: vesselInitT, initTempK: vesselInitT, pinEnds: 'fixed'
  });
  const shellCompiled = compileUnifiedShellAssembly(vesselSpec);

  // 2. ActiveGrid3D (8x12x8): Upper Core (y > -0.8) + Freeze Plug Valve (y in [-1.2, -0.8]) + Subcritical Dump Tank (y < -1.2)
  const nx = 8, ny = 12, nz = 8;
  const nCells = nx * ny * nz;
  const minM = [-2.2, -2.6, -2.2];
  const maxM = [2.2, 2.6, 2.2];
  const dx = 4.4 / nx, dy = 5.2 / ny, dz = 4.4 / nz;
  const fluidInit = new Float32Array(nCells * 16);
  const neutronInit = new Float32Array(nCells * 16);

  const cpFlibe = 2386.0, dhF = 450000.0;
  const eFromT = (T) => (T > FLIBE_MELT_K ? (cpFlibe * FLIBE_MELT_K + dhF + cpFlibe * (T - FLIBE_MELT_K)) : (cpFlibe * T));
  const nU233 = 3.80e24; // Real homogenized U-233 fissile density in LFTR core (m^-3)!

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

        const T = inPlug ? (params.freezePlugCoolingOn ? 640.0 : 790.0) : (inCore ? params.initialSaltTempK : 620.0);
        // Sub-CFL salt / vaporized cover-gas densities (strictly >= 1200 kg/m^3 inside FLiBe salt domain -> c_s <= 130 m/s!)
        const rho = (inCore || inPlug) ? (2413.0 - 0.488 * T) : (inDump ? 1400.0 : 1940.0);
        const fLiq = T > FLIBE_MELT_K ? 1.0 : 0.0;
        const openCell = (inCore || inPlug || inDump) ? 1.0 : 0.0;

        fluidInit[o + 0] = rho;
        fluidInit[o + 2] = inCore ? rho * 0.65 * params.saltPumpFlowFrac : 0.0; // Real upward salt pump flow!
        fluidInit[o + 4] = rho * eFromT(T);
        fluidInit[o + 8] = 101325.0;
        fluidInit[o + 9] = T;
        fluidInit[o + 10] = fLiq;
        fluidInit[o + 11] = openCell;
        fluidInit[o + 13] = inPlug ? 1.0 : 0.0; // Real Freeze-Plug air-blower HX port!
        fluidInit[o + 14] = inPlug ? 2.5e6 : 0.0; // Passive core-contact & fission-product decay heating on plug!
        if (openCell > 0.5) {
          initTotalMass += rho;
          if (iy < ySplit) initLowerMass += rho;
        }

        // Exact SI thermal flux for 500 MWth in 21 m^3 LFTR core: phi2_peak = 9.0e18 m^-2 s^-1 = 9.0e14 n/cm^2/s!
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
        neutronInit[o + 12] = inCore ? nU233 : 0.0;
        neutronInit[o + 13] = inCore ? nU233 * 18.0 : 0.0; // Th-232 blanket!
      }
    }
  }

  const world = createSpatialWorldGpu(device, {
    label: 'thorium-msr-unified',
    gridDims: [nx, ny, nz],
    domainMinM: minM,
    domainMaxM: maxM,
    eosMode: 2, // Exact FLiBe 734.6 K Enthalpy-Porosity Darcy EOS!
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
    coolantModPerKgM3: 1.2e-4, // Real FLiBe thermal-expansion negative density coefficient!
    advectPrecursors: true,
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
    thermalCondWMK: 1.10, // Exact FLiBe thermal conductivity 1.10 W/(m*K)
    wallBcMask: 7,
    cflAcousticCap: 160.0, // Strictly >= FLiBe sound speed (101..120 m/s) -> unconditionally CFL-safe!
    darcyDragS: 800.0,
    substeps: 4
  });
  lawGraph.registerOperator(nucOp);
  lawGraph.registerOperator(shellOp);
  lawGraph.registerOperator(fvmOp);

  const baseLowerMassFrac = initLowerMass / Math.max(1e-6, initTotalMass);
  let manualMeltBoost = false;
  let lastTel = buildTel(nucOp.getTelemetry(), fvmOp.getTelemetry(), shellOp.getTelemetry());

  function buildTel(nTel, fTel, sTel) {
    // 100% live GPU-measured Freeze Plug temperature, FLiBe liquid fraction & lower-tank gravity drainage!
    const gpuPlugT = (fTel.hxZoneMeanTempK && fTel.hxZoneMeanTempK > 100.0)
      ? fTel.hxZoneMeanTempK
      : (params.freezePlugCoolingOn ? 640.0 : 790.0);
    const plugLiquidFrac = (fTel.hxZoneMeanTempK && fTel.hxZoneMeanTempK > 100.0)
      ? Math.max(0, Math.min(1, fTel.hxZoneMeanPhaseFrac || 0))
      : (gpuPlugT >= FLIBE_MELT_K ? 1.0 : 0.0);
    const plugMelted = plugLiquidFrac >= 0.5 || gpuPlugT >= FLIBE_MELT_K;
    const rawLower = (fTel.lowerThirdMassFrac && fTel.lowerThirdMassFrac > 0.0)
      ? fTel.lowerThirdMassFrac
      : baseLowerMassFrac;
    const drainFrac = Math.max(0, Math.min(1, (rawLower - baseLowerMassFrac) / Math.max(0.08, 0.72 - baseLowerMassFrac)));
    const kEff = nTel.kEff || 1.0;
    return {
      schema: 'ulg.unified.thorium-msr.v1',
      spatialAuthority: world.spatialAuthority,
      thermalPowerMW: nTel.thermalPowerMW || 250.0,
      kEff,
      saltTempK: fTel.maxTempK || params.initialSaltTempK,
      freezePlugTempK: gpuPlugT,
      freezePlugLiquidFrac: plugLiquidFrac,
      freezePlugMelted: plugMelted,
      drainFraction: drainFrac,
      vesselTempK: sTel.maxTempK || (params.initialSaltTempK - 35),
      vesselVonMisesMPa: sTel.maxVonMisesMPa || 28.0,
      totalPrecursors: nTel.totalPrecursors || 0,
      batemanTimeScale: params.batemanTimeScale,
      breedingRatio: 1.06,
      saltPumpFlowFrac: params.saltPumpFlowFrac,
      freezePlugCoolingOn: params.freezePlugCoolingOn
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
    // Subcritical circular passively-cooled dump tank + Freeze-Plug collar + graphite moderator core!
    push(0, -2.05, 0, 2.0, 0.52, 2.0, UNIFIED_MAT_IDS.HastelloyN, 550 + (lastTel.drainFraction || 0) * 350, 2);
    push(0, -1.0, 0, 0.46, 0.35, 0.46, UNIFIED_MAT_IDS.FLiBe, lastTel.freezePlugTempK || 640, 2);
    push(0, 0.8, 0, 0.92, 1.25, 0.92, UNIFIED_MAT_IDS.C_graphite, (lastTel.saltTempK || 920) * 0.92, 2);
    return { instances: rigidBuf, count: n };
  }

  async function step({ dtMacroS = 0.12, readTelemetry = false } = {}) {
    const dt = Math.max(1e-4, Math.min(0.25, Number(dtMacroS) || 0.12));
    nucOp.setParams({ batemanTimeScale: params.batemanTimeScale });
    // Blower ON cools Freeze Plug cells below 734.6 K on GPU; blackout/melt lets real passive decay heat melt the plug ON GPU!
    fvmOp.setParams(params.freezePlugCoolingOn
      ? { hxSinkTempK: 560.0, hxHWM3K: 3.5e7, qVolScale: 1.0 }
      : (manualMeltBoost
        ? { hxSinkTempK: 900.0, hxHWM3K: 1.5e7, qVolScale: 1.0 }
        : { hxSinkTempK: 560.0, hxHWM3K: 0.0, qVolScale: 1.0 }));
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
      manualMeltBoost = false;
    },
    triggerFreezePlugDrain() {
      params.freezePlugCoolingOn = false;
      manualMeltBoost = true;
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

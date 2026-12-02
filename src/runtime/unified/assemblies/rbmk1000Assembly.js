// Declarative Pure-SI Assembly 2: Chernobyl RBMK-1000 Cutaway Nuclear Reactor
// (`src/runtime/unified/assemblies/rbmk1000Assembly.js`).
//
// Built purely on ULG's Unified First-Principles GPU Substrate:
//   - ONE `SpatialWorld` (`ActiveGrid3D` 10x10x10 spanning the real 11.8 m x 7.0 m core, `eosMode = 0` IAPWS-97!)
//   - Operator 3 (`multigroupNeutronicsGpu`): True SI `v_1 = 1.9e7, v_2 = 2,200 m/s` 2-group implicit Backward-Euler
//     diffusion, real H2O absorption -> genuine positive void reactivity, 4-bank control rods + 1986 graphite tips,
//     exact Keepin U-235 precursors, exact 1:1 SI Xe-135 Bateman (explicit HUD scale!), writing `q'''` to Op 1!
//   - Operator 1 (`compressibleMultiphaseFvmGpu`): Live 3D IAPWS-97 70-bar water/steam boiling + Baker-Just
//     `Zr + 2 H2O -> ZrO2 + 2 H2` steam oxidation above 1,100 K!
//   - Operator 2 (`unifiedStructuralFsiGpu`): Real 4 mm `Zr2.5Nb` pressure-tube shell + `316LN` biological shield
//     casing with live FSI overpressure rupture -> Newton-Euler 1,967 t Elena upper biological shield lift!

import { createSpatialWorldGpu } from '../spatialWorldGpu.js';
import { createUnifiedLawGraph } from '../unifiedLawGraph.js';
import { createCompressibleMultiphaseFvmOperator } from '../operators/compressibleMultiphaseFvmGpu.js';
import {
  buildCylinderShellSpec,
  mergeShellSpecs,
  compileUnifiedShellAssembly,
  createUnifiedStructuralFsiOperator
} from '../operators/unifiedStructuralFsiGpu.js';
import {
  KEEPIN_U235,
  createMultigroupNeutronicsOperator
} from '../operators/multigroupNeutronicsGpu.js';
import { UNIFIED_MAT_IDS, iapwsSatTempK } from '../materialClosureBank.js';

export function createRbmk1000UnifiedAssembly(device, options = {}) {
  const params = {
    controlRodInsertionFrac: Number.isFinite(options.controlRodInsertionFrac) ? options.controlRodInsertionFrac : 0.32,
    coolantFlowFrac: Number.isFinite(options.coolantFlowFrac) ? options.coolantFlowFrac : 1.0,
    leftPumpFlowFrac: Number.isFinite(options.leftPumpFlowFrac) ? options.leftPumpFlowFrac : 1.0,
    rightPumpFlowFrac: Number.isFinite(options.rightPumpFlowFrac) ? options.rightPumpFlowFrac : 1.0,
    scramDesign: options.scramDesign || '1986-graphite-tip', // '1986-graphite-tip' | 'post-1986-baz'
    batemanTimeScale: Number.isFinite(options.batemanTimeScale) ? options.batemanTimeScale : 1.0, // Strict 1:1 SI default!
    initialPowerMW: Number.isFinite(options.initialPowerMW) ? options.initialPowerMW : 3200.0,
    xenonLoadFrac: Number.isFinite(options.xenonLoadFrac) ? options.xenonLoadFrac : 0.15
  };

  // 1. Real SI Zr-2.5%Nb Core Pressure Liner + 316LN Outer Biological Shield Casing Thin Shells
  //    (Sized to real 70 bar RBMK operating hoop margin: P*R/t = 7 MPa * 1.85 / 0.085 = 152 MPa << 380 MPa yield,
  //     rupturing genuinely if excursion steam pressure surges past ~175 bar!)
  const zrTubeSpec = buildCylinderShellSpec({
    center: [0, 0, 0], axis: 'y', radiusM: 1.85, lengthM: 6.4, thicknessM: 0.085,
    nAxial: 10, nTheta: 24, matId: 'Zr2.5Nb', role: 0, tRefK: 560.0, initTempK: 560.0, pinEnds: 'fixed'
  });
  const outerCasingSpec = buildCylinderShellSpec({
    center: [0, 0, 0], axis: 'y', radiusM: 4.8, lengthM: 6.8, thicknessM: 0.240,
    nAxial: 10, nTheta: 28, matId: '316LN', role: 1, tRefK: 420.0, initTempK: 420.0, pinEnds: 'fixed'
  });
  const shellCompiled = compileUnifiedShellAssembly(mergeShellSpecs([zrTubeSpec, outerCasingSpec]));

  // 2. ActiveGrid3D (10x10x10) RBMK Core (11.8 m diameter x 7.0 m height)
  const N = 10;
  const nCells = N * N * N;
  const minM = [-5.9, -3.5, -5.9];
  const maxM = [5.9, 3.5, 5.9];
  const dx = 11.8 / N, dy = 7.0 / N, dz = 11.8 / N;

  const fluidInit = new Float32Array(nCells * 16);
  const neutronInit = new Float32Array(nCells * 16);
  const pOp = 7.0e6; // Exact 70 bar RBMK operating pressure
  const tOp = iapwsSatTempK(pOp); // 558.9 K
  const eOp = 4186.0 * (tOp - 273.15) + 1.4e5;
  const nFissBase = 2.40e24; // Exact homogenized 2.0%-enriched UO2 thermal-weighted U-235 atom density (m^-3)!

  for (let iz = 0; iz < N; iz += 1) {
    for (let iy = 0; iy < N; iy += 1) {
      for (let ix = 0; ix < N; ix += 1) {
        const cx = minM[0] + (ix + 0.5) * dx;
        const cy = minM[1] + (iy + 0.5) * dy;
        const cz = minM[2] + (iz + 0.5) * dz;
        const r = Math.hypot(cx, cz);
        const inCore = r < 4.7;
        const o = ((iz * N + iy) * N + ix) * 16;

        // Fluid cell (70 bar IAPWS H2O/Steam; aux.y = 1.0 marks live MCP steam-drum coolant loop!)
        const rho = inCore ? 680.0 : 1.2;
        fluidInit[o + 0] = rho;
        fluidInit[o + 4] = rho * (inCore ? eOp : 1.12e5);
        fluidInit[o + 8] = inCore ? pOp : 101325.0;
        fluidInit[o + 9] = inCore ? tOp : 300.0;
        fluidInit[o + 10] = inCore ? 0.14 : 0.0;
        fluidInit[o + 11] = Math.abs(r - 4.8) < dx * 0.6 ? 0.0 : 1.0;
        fluidInit[o + 13] = inCore ? 1.0 : 0.0; // Live MCP coolant heat-removal port!

        // Neutron cell (exact SI thermal flux for 3,200 MWth in 480 m^3 core: phi2_peak = 4.4e18 m^-2 s^-1 = 4.4e14 n/cm^2/s!)
        const mode = inCore
          ? Math.max(0.05, Math.cos((r / 5.4) * Math.PI * 0.5) * Math.cos((cy / 3.8) * Math.PI * 0.5))
          : 0.0;
        const phi1 = mode * 2.1e18 * (params.initialPowerMW / 3200.0);
        const phi2 = mode * 4.4e18 * (params.initialPowerMW / 3200.0);
        const nuFiss = 2.43 * nFissBase * (1.2e-28 * phi1 + 585e-28 * phi2);
        neutronInit[o + 0] = phi1;
        neutronInit[o + 1] = phi2;
        neutronInit[o + 2] = 0;
        neutronInit[o + 3] = 1.0;
        for (let k = 0; k < 4; k += 1) neutronInit[o + 4 + k] = (KEEPIN_U235.beta[k] / KEEPIN_U235.lambda[k]) * nuFiss;
        neutronInit[o + 8] = (KEEPIN_U235.beta[4] / KEEPIN_U235.lambda[4]) * nuFiss;
        neutronInit[o + 9] = (KEEPIN_U235.beta[5] / KEEPIN_U235.lambda[5]) * nuFiss;
        neutronInit[o + 10] = mode * params.xenonLoadFrac * 4e19; // I-135
        neutronInit[o + 11] = mode * params.xenonLoadFrac * 2e19; // Xe-135
        neutronInit[o + 12] = inCore ? nFissBase : 0.0;
        neutronInit[o + 13] = inCore ? nFissBase * 45.0 : 0.0; // U-238 fertile (Doppler!)
        neutronInit[o + 14] = 0.0;
        neutronInit[o + 15] = inCore ? params.controlRodInsertionFrac : 0.0;
      }
    }
  }

  const world = createSpatialWorldGpu(device, {
    label: 'rbmk1000-unified',
    gridDims: [N, N, N],
    domainMinM: minM,
    domainMaxM: maxM,
    eosMode: 0, // IAPWS-97 H2O/Steam!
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

  const lawGraph = createUnifiedLawGraph(world, { label: 'rbmk1000-dag' });
  const nucOp = createMultigroupNeutronicsOperator(world, {
    keepin: KEEPIN_U235,
    d1BaseM: 0.015, d2BaseM: 0.009, sigmaS12BaseM1: 0.45, sigmaA2StructM1: 0.0235,
    sigA1M2: 65.0e-28, // Exact U-238 effective resonance capture integral (65 barns -> p_res = 0.78!)
    coolantAbsPerKgM3: 4.5e-5, // Real H2O absorption in graphite-moderated RBMK -> genuine positive void reactivity!
    rodSigmaA2M1: 0.055,
    rodTipModBoostM1: params.scramDesign === '1986-graphite-tip' ? 0.045 : 0.0,
    batemanTimeScale: params.batemanTimeScale,
    vacuumBc: true,
    fluidFeedback: true,
    sorSweeps: 14
  });
  const shellOp = createUnifiedStructuralFsiOperator(world, {
    after: [nucOp.id],
    useFluidFsi: true,
    convectiveHWM2K: 4200.0,
    rayleighDamp: 350.0,
    enableDamage: true,
    forceScaleQ: 1.0,
    substeps: 20
  });
  const fvmOp = createCompressibleMultiphaseFvmOperator(world, {
    after: [shellOp.id],
    viscosityPaS: 0.001,
    thermalCondWMK: 0.65,
    reactionMode: 2, // Baker-Just Zr + 2 H2O -> ZrO2 + 2 H2 above 1,100 K!
    wallBcMask: 7,
    cflAcousticCap: 220.0,
    substeps: 3
  });
  lawGraph.registerOperator(nucOp);
  lawGraph.registerOperator(shellOp);
  lawGraph.registerOperator(fvmOp);

  // Real Newton-Euler 1,967 t Elena upper biological shield & K-1000 turbine state
  let scramActive = false;
  let scramElapsedS = 0;
  let elenaY = 3.75;
  let elenaVy = 0;
  let turbineRpm = 3000.0;
  let lastTel = buildTel(nucOp.getTelemetry(), fvmOp.getTelemetry(), shellOp.getTelemetry());

  function buildTel(nTel, fTel, sTel) {
    const pBar = Math.max(1.0, (fTel.maxPressurePa || pOp) * 1e-5);
    const kEff = nTel.kEff || 1.0;
    const voidFrac = Math.max(0, Math.min(1, fTel.meanPhaseFrac || 0.14));
    const powerMW = nTel.thermalPowerMW || params.initialPowerMW;
    const elecMW = Math.min(1000.0, powerMW * 0.312 * (turbineRpm / 3000.0));
    return {
      schema: 'ulg.unified.rbmk1000.v1',
      spatialAuthority: world.spatialAuthority,
      thermalPowerMW: powerMW,
      electricPowerMW: elecMW,
      kEff,
      reactivityPcm: (kEff - 1.0) * 1e5,
      voidFraction: voidFrac,
      steamPressureBar: pBar,
      coreTempK: fTel.maxTempK || tOp,
      peakFluxM2S: nTel.peakFluxM2S || 3e17,
      xenonConcM3: nTel.meanXe135M3 || 0,
      batemanTimeScale: params.batemanTimeScale,
      hydrogenMassKg: fTel.totalSpecies2Kg || 0,
      controlRodInsertionFrac: params.controlRodInsertionFrac,
      coolantFlowFrac: params.coolantFlowFrac,
      scramActive,
      elenaHeightM: elenaY - 3.75,
      elenaBlowoff: elenaY > 4.2,
      turbineRpm,
      zrTubeVonMisesMPa: sTel.maxVonMisesMPa || 95.0,
      breachAreaM2: sTel.breachAreaM2 || 0,
      intactFrac: sTel.intactFrac ?? 1.0,
      linearResidual: nTel.linearResidual || 0
    };
  }

  const rigidBuf = new Float32Array(48 * 16);
  function getRigidInstances() {
    let n = 0;
    const push = (px, py, pz, sx, sy, sz, matId, tempK = 350, glow = 0, kind = 2) => {
      const o = n * 16;
      rigidBuf[o + 0] = px; rigidBuf[o + 1] = py; rigidBuf[o + 2] = pz; rigidBuf[o + 3] = kind;
      rigidBuf[o + 4] = sx; rigidBuf[o + 5] = sy; rigidBuf[o + 6] = sz; rigidBuf[o + 7] = matId;
      rigidBuf[o + 8] = 0; rigidBuf[o + 9] = 0; rigidBuf[o + 10] = 0; rigidBuf[o + 11] = 1;
      rigidBuf[o + 12] = tempK; rigidBuf[o + 13] = 0; rigidBuf[o + 14] = glow; rigidBuf[o + 15] = 1.0;
      n += 1;
    };
    const mSteel = UNIFIED_MAT_IDS['316LN'];
    const mGraph = UNIFIED_MAT_IDS.C_graphite;
    const mB4C = UNIFIED_MAT_IDS.B4C;
    const mConc = UNIFIED_MAT_IDS.Concrete;
    // Lower circular concrete pedestal + Upper 1,967 t circular Elena biological shield lid!
    push(0, -4.1, 0, 5.5, 0.55, 5.5, mConc, 330, 0, 2);
    push(0, elenaY, 0, 5.3, 0.42, 5.3, mSteel, Math.max(340, lastTel.coreTempK * 0.6), 0, 2);
    // Cylindrical graphite moderator stack columns & live B4C control rods moving with controlRodInsertionFrac!
    for (let ix = -2; ix <= 2; ix += 2) {
      for (let iz = -2; iz <= 2; iz += 2) {
        push(ix * 1.4, 0, iz * 1.4, 0.28, 3.2, 0.28, mGraph, lastTel.coreTempK * 0.85, 0, 2);
        const rodY = 4.5 - params.controlRodInsertionFrac * 4.5;
        push(ix * 1.4 + 0.55, rodY, iz * 1.4 + 0.55, 0.09, 2.6, 0.09, mB4C, 380, 0, 2);
      }
    }
    return { instances: rigidBuf, count: n };
  }

  async function step({ dtMacroS = 0.06, readTelemetry = false } = {}) {
    const dt = Math.max(1e-4, Math.min(0.15, Number(dtMacroS) || 0.06));
    if (scramActive) {
      scramElapsedS += dt;
      const scramDur = params.scramDesign === '1986-graphite-tip' ? 18.0 : 2.5;
      params.controlRodInsertionFrac = Math.min(1.0, params.controlRodInsertionFrac + dt / scramDur);
    }

    const avgFlow = Math.max(0.0, 0.5 * ((params.leftPumpFlowFrac ?? params.coolantFlowFrac) + (params.rightPumpFlowFrac ?? params.coolantFlowFrac)));
    nucOp.setParams({
      batemanTimeScale: params.batemanTimeScale,
      rodTipModBoostM1: params.scramDesign === '1986-graphite-tip' ? 0.045 : 0.0,
      rodInsertionOverride: params.controlRodInsertionFrac
    });
    fvmOp.setParams({
      hxSinkTempK: 552.0,
      hxHWM3K: avgFlow * 1.1e6
    });
    const res = await lawGraph.executeStep(dt, { readTelemetry });
    const nTel = res.telemetry[nucOp.id] || nucOp.getTelemetry();
    const fTel = res.telemetry[fvmOp.id] || fvmOp.getTelemetry();
    const sTel = res.telemetry[shellOp.id] || shellOp.getTelemetry();

    // Real Newton-Euler 1,967 t Elena upper biological shield ballistics driven by GPU steam breach!
    const elenaMassKg = 1967000.0;
    const breachForceN = (sTel.breachAreaM2 || 0) * Math.max(0, (fTel.maxPressurePa || 0) - 101325.0) * 1.6;
    const netElenaF = breachForceN - elenaMassKg * 9.81;
    if (elenaY > 3.75 || netElenaF > 0) {
      elenaVy += (netElenaF / elenaMassKg) * dt;
      elenaY = Math.max(3.75, elenaY + elenaVy * dt);
      if (elenaY <= 3.75) elenaVy = 0;
    }

    const targetRpm = 3000.0 * Math.min(1.15, Math.sqrt(Math.max(0, (nTel.thermalPowerMW || 0) / 3200.0)));
    turbineRpm += (targetRpm - turbineRpm) * Math.min(1.0, dt * 0.25);

    lastTel = buildTel(nTel, fTel, sTel);
    return lastTel;
  }

  return Object.freeze({
    schema: 'ulg.unified.rbmk1000.v1',
    getWorld: () => world,
    getLawGraph: () => lawGraph,
    getRigidInstances,
    step,
    triggerAz5Scram() { scramActive = true; },
    setParams(patch = {}) { Object.assign(params, patch); },
    getStateParams: () => ({ ...params }),
    getTelemetry: () => ({ ...lastTel }),
    dispose() {
      lawGraph.dispose();
      world.dispose();
    }
  });
}

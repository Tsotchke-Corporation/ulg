// Declarative Pure-SI Assembly 3: ORNL LFTR / Thorium Molten Salt Reactor (MSR)
// (`src/runtime/unified/assemblies/thoriumMsrAssembly.js`).
//
// Built purely on ULG's Unified First-Principles GPU Substrate:
//   - ONE `SpatialWorld` (`ActiveGrid3D` 9x12x9 spanning core + 1-cell center FLiBe Freeze Plug + Argon-filled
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
import {
  MPM_FLAGS,
  seedMpmDiskBody,
  seedMpmRingBody,
  packMpmBodies,
  createUnifiedMlsMpmContinuumOperator
} from '../operators/unifiedMlsMpmContinuumGpu.js';
import {
  UNIFIED_MAT_IDS,
  FLIBE_DERIVED_EOS
} from '../materialClosureBank.js';

export const FLIBE_MELT_K = FLIBE_DERIVED_EOS.tmK;
export const FLIBE_BOIL_K = FLIBE_DERIVED_EOS.tbK;

export function createThoriumMsrUnifiedAssembly(device, options = {}) {
  const params = {
    saltPumpFlowFrac: Number.isFinite(options.saltPumpFlowFrac) ? options.saltPumpFlowFrac : 1.0,
    freezePlugCoolingOn: options.freezePlugCoolingOn !== false,
    hxRemovalMW: Number.isFinite(options.hxRemovalMW) ? options.hxRemovalMW : 500.0,
    initialPowerMW: Number.isFinite(options.initialPowerMW) ? Math.max(10.0, options.initialPowerMW) : 500.0,
    xeSpargeRate: Number.isFinite(options.xeSpargeRate) ? options.xeSpargeRate : 0.85,
    batemanTimeScale: Number.isFinite(options.batemanTimeScale) ? options.batemanTimeScale : 1.0,
    initialSaltTempK: Number.isFinite(options.initialSaltTempK) ? options.initialSaltTempK : 923.0
  };

  // 1. Real 25 mm Hastelloy-N Reactor Vessel Shell (R = 1.72 m, strictly outside r < 1.5 m molten core -> 0 sealed salt cells!)
  const vesselInitT = params.initialSaltTempK - 35;
  const vesselSpec = buildCylinderShellSpec({
    center: [0, 0.8, 0], axis: 'y', radiusM: 1.72, lengthM: 3.2, thicknessM: 0.025,
    nAxial: 10, nTheta: 24, matId: 'HastelloyN', role: 0, tRefK: vesselInitT, initTempK: vesselInitT, pinEnds: 'fixed'
  });
  const shellCompiled = compileUnifiedShellAssembly(vesselSpec);

  // 2. ActiveGrid3D (9x12x9): Upper Core (y >= -0.7) + 1-Cell Center Freeze Plug Throat (ix=4, iy=3, iz=4)
  //    + 1 atm Argon Dump Tank (y < -1.25). Odd 9x9 horizontal grid gives a realistic single-cell center
  //    drain-pipe throat (~0.24 m^2, 216 kg) rather than a 4-cell 1,100 kg block, eliminating any 394 MW blower leak!
  const nx = 9, ny = 12, nz = 9;
  const nCells = nx * ny * nz;
  const minM = [-2.2, -2.6, -2.2];
  const maxM = [2.2, 2.6, 2.2];
  const dx = 4.4 / nx, dy = 5.2 / ny, dz = 4.4 / nz;
  const vesselTriCells = new Set();
  for (const tri of vesselSpec.triangles) {
    const p0 = vesselSpec.positions[tri.n[0]];
    const p1 = vesselSpec.positions[tri.n[1]];
    const p2 = vesselSpec.positions[tri.n[2]];
    const tx = (p0[0] + p1[0] + p2[0]) / 3.0;
    const ty = (p0[1] + p1[1] + p2[1]) / 3.0;
    const tz = (p0[2] + p1[2] + p2[2]) / 3.0;
    const tix = Math.max(0, Math.min(nx - 1, Math.floor((tx - minM[0]) / dx)));
    const tiy = Math.max(0, Math.min(ny - 1, Math.floor((ty - minM[1]) / dy)));
    const tiz = Math.max(0, Math.min(nz - 1, Math.floor((tz - minM[2]) / dz)));
    vesselTriCells.add((tiz * ny + tiy) * nx + tix);
  }
  const fluidInit = new Float32Array(nCells * 16);
  const neutronInit = new Float32Array(nCells * 16);

  const cpFlibe = FLIBE_DERIVED_EOS.cpJKgK;
  const dhF = FLIBE_DERIVED_EOS.dhFusJKg;
  const eFromT = (T) => (T > FLIBE_MELT_K ? (cpFlibe * FLIBE_MELT_K + dhF + cpFlibe * (T - FLIBE_MELT_K)) : (cpFlibe * T));
  const nU233 = 3.80e24; // Homogenized U-233 fissile density in LFTR core (m^-3)

  let initTotalMass = 0.0;
  let initLowerMass = 0.0;
  const ySplit = Math.max(1, Math.floor(ny / 3));
  for (let iz = 0; iz < nz; iz += 1) {
    for (let iy = 0; iy < ny; iy += 1) {
      for (let ix = 0; ix < nx; ix += 1) {
        const cellIdx = (iz * ny + iy) * nx + ix;
        const cx = minM[0] + (ix + 0.5) * dx;
        const cy = minM[1] + (iy + 0.5) * dy;
        const cz = minM[2] + (iz + 0.5) * dz;
        const r = Math.hypot(cx, cz);
        const inCore = cy >= -0.7 && cy <= 2.3 && r < 1.5 && !vesselTriCells.has(cellIdx);
        const inPlug = iy === 3 && ix === 4 && iz === 4;
        const inDump = cy < -1.25 && r < 2.30;
        const o = cellIdx * 16;

        // Freeze Plug starts SOLID at 715 K (ORNL MSRE operating subcooling ~20 K below 734.6 K melting point)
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
          T = 715.0; // Strictly solid below 734.6 K!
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
        // cons1.z = Argon cover-gas density (strictly 0 in pure FLiBe core/plug, rho in Argon dump tank & exterior!)
        fluidInit[o + 6] = (inCore || inPlug) ? 0.0 : rho;
        fluidInit[o + 8] = 101325.0;
        fluidInit[o + 9] = T;
        fluidInit[o + 10] = fLiq;
        fluidInit[o + 11] = openCell;
        // aux.y = 1.0 -> Freeze Plug air blower HX;
        // aux.y = 2.0 -> Inner core riser (r < 0.90 m, upward pump head) + Core HX;
        // aux.y = 2.5 -> Outer annular downcomer (r >= 0.90 m, downward cold-leg return) + Core HX (non-zero curl toroidal circulation!);
        // aux.y = 0.35 -> Passive dump-tank bayonet air cooling!
        fluidInit[o + 13] = inPlug ? 1.0 : (inCore ? (r < 0.90 ? 2.0 : 2.5) : (inDump ? 0.35 : 0.0));
        // ZERO hardcoded external blowtorch heater or synthetic conductivity override inside Freeze Plug!
        fluidInit[o + 14] = 0.0;
        fluidInit[o + 15] = 0.0;
        initTotalMass += rho;
        if (iy < ySplit) initLowerMass += rho;

        const pScale = params.initialPowerMW / 500.0;
        const inFuel = inCore || inPlug;
        const mode = inCore ? Math.max(0.05, Math.cos((r / 1.7) * 1.57) * Math.cos(((cy - 0.8) / 1.7) * 1.57)) : (inPlug ? 0.22 : 0.0);
        const p1 = mode * 5.2e18 * pScale;
        const p2 = mode * 1.12e19 * pScale;
        const fissCell = nU233 * (531e-28 * p2);
        const nuF = 2.49 * fissCell;
        // Circulating fuel salt carries homogenized equilibrium I-135 fission-product decay inventory throughout core + drain freeze plug!
        const i135LoopEq = (0.0639 / 2.93e-5) * (nU233 * 531e-28 * 0.42 * 1.12e19 * pScale);
        neutronInit[o + 0] = p1;
        neutronInit[o + 1] = p2;
        neutronInit[o + 3] = 1.0;
        for (let k = 0; k < 4; k += 1) neutronInit[o + 4 + k] = (KEEPIN_U233.beta[k] / KEEPIN_U233.lambda[k]) * nuF;
        neutronInit[o + 8] = (KEEPIN_U233.beta[4] / KEEPIN_U233.lambda[4]) * nuF;
        neutronInit[o + 9] = (KEEPIN_U233.beta[5] / KEEPIN_U233.lambda[5]) * nuF;
        neutronInit[o + 10] = inFuel ? i135LoopEq : 0.0;
        neutronInit[o + 11] = inFuel ? (mode * 8.0e17) : 0.0;
        neutronInit[o + 12] = inFuel ? nU233 : 0.0;
        neutronInit[o + 13] = inFuel ? (nU233 * 70.0) : 0.0; // Authentic 70:1 ORNL-4541 MSBR Th-232:U-233 fuel-salt inventory (core + frozen fuel-salt freeze plug)!
      }
    }
  }

  // 2b. Live GPU MLS-MPM Solid FLiBe Freeze-Plug Core (body 0, FLiBe, T_init = 715 K < 734.6 K,
  //     seated strictly INSIDE drain-throat FVM cell (4, 3, 4): x,z in [-0.244, +0.244], y in [-1.300, -0.867]
  //     so 100% of plug particles couple directly to live GPU fluid_cells, melt via exact Stefan enthalpy on
  //     Station Blackout, and pour under -9.81 m/s^2 gravity onto dump tank floor!) + Hastelloy-N Drain Collar (body 1)
  const plugMpmPts = seedMpmDiskBody({
    centerM: [0, -1.08, 0],
    radiusM: 0.24,
    heightM: 0.36,
    spacingM: 0.078,
    matId: 'FLiBe',
    bodyId: 0,
    tempK: 715.0,
    // Seated mechanically frozen inside the chilled Hastelloy-N freeze-valve bore while crystalline solid (melt_f < 0.55);
    // GPU unifiedMlsMpmContinuumGpu automatically releases PINNED constraint the instant Stefan melt_f >= 0.55!
    flagsFn: () => MPM_FLAGS.PINNED,
    radiusScale: 0.72
  });
  const neckCollarPts = seedMpmRingBody({
    centerM: [0, -1.08, 0],
    innerRM: 0.42,
    outerRM: 0.52,
    heightM: 0.24,
    spacingM: 0.12,
    matId: 'HastelloyN',
    bodyId: 1,
    tempK: 680.0,
    flagsFn: () => MPM_FLAGS.PINNED,
    radiusScale: 0.60
  });
  const mpmPacked = packMpmBodies([...plugMpmPts, ...neckCollarPts], { spareCapacity: 256 });

  // Seed passive convective fluid tracers inside the molten FLiBe core loop, advected strictly by GPU Navier-Stokes u = cons0.yzw / rho!
  const msrTracerCount = 384;
  const msrTracersInit = new Float32Array(msrTracerCount * 8);
  for (let i = 0; i < msrTracerCount; i += 1) {
    const phi = ((i * 2.3999632) % (Math.PI * 2));
    const rr = 0.18 + 1.15 * Math.sqrt(((i + 0.5) / msrTracerCount));
    const cy = -0.55 + ((i * 0.6180339887) % 1.0) * 2.65;
    const to = i * 8;
    msrTracersInit[to + 0] = rr * Math.cos(phi);
    msrTracersInit[to + 1] = cy;
    msrTracersInit[to + 2] = rr * Math.sin(phi);
    msrTracersInit[to + 3] = params.initialSaltTempK;
    msrTracersInit[to + 4] = 0.0;
    msrTracersInit[to + 5] = 0.0;
    msrTracersInit[to + 6] = 1.75; // fluid-advected tracer marker
    msrTracersInit[to + 7] = 1.0;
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
    enableMpm: true,
    tracerCount: msrTracerCount,
    fluidCellsInit: fluidInit,
    solidNodesInit: shellCompiled.nodesInit,
    solidElemsInit: shellCompiled.elemsInit,
    neutronCellsInit: neutronInit,
    mpmParticlesInit: mpmPacked.particlesInit,
    mpmMetaInit: mpmPacked.metaInit,
    mpmGeomInit: mpmPacked.geomInit,
    mpmBondsInit: mpmPacked.bondsInit,
    mpmBondCount: mpmPacked.bondCount,
    mpmCapacity: mpmPacked.capacity,
    mpmGridDims: [22, 24, 22],
    mpmDomainMinM: [-2.2, -2.85, -2.2],
    mpmDomainMaxM: [2.2, 2.85, 2.2]
  });
  device.queue.writeBuffer(world.tracerBuf, 0, msrTracersInit);

  const lawGraph = createUnifiedLawGraph(world, { label: 'msr-dag' });
  const nucOp = createMultigroupNeutronicsOperator(world, {
    keepin: KEEPIN_U233,
    fuelMatId: UNIFIED_MAT_IDS.FLiBe,
    // Strictly positive parasitic structural absorption (nuclear graphite + 7LiF-BeF2 + Hastelloy-N) alongside
    // explicit GPU Group-2 thermal Th-232 capture (n_fert * 7.4 b) & real ENDF/B-VIII U-233 epithermal cross sections!
    d1BaseM: 0.011, d2BaseM: 0.0065, sigmaS12BaseM1: 0.72, sigmaA2StructM1: 0.0244,
    sigF1M2: 18.0e-28, sigF2M2: 531e-28, sigA2M2: 577e-28, sigA1M2: 21.2e-28, nuFiss: 0.0,
    dopplerCoeff: 0.018, // Real Th-232 Doppler resonance broadening + FLiBe density negative temperature feedback!
    tRefK: 923.0,
    coolantModPerKgM3: 2.2e-4, // Negative thermal-expansion density feedback (drives passive rod-free load-following!)
    advectPrecursors: true,
    xeSpargeRateS: params.xeSpargeRate * 2.5e-3,
    batemanTimeScale: params.batemanTimeScale,
    eFissJ: 0.0, // Read Gate 1 U-233 binding defect directly from world.materialBuf[FLiBe].nuc2.z on GPU!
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
    thermalCondWMK: FLIBE_DERIVED_EOS.kThWMK, // Derived Gate 1-2 Bridgman FLiBe thermal conductivity (~1.07 W/(m*K))
    wallBcMask: 7,
    cflAcousticCap: 260.0,
    darcyDragS: 800.0,
    substeps: 4
  });
  const mpmOp = createUnifiedMlsMpmContinuumOperator(world, {
    after: [fvmOp.id],
    substeps: 32,
    massRefKg: mpmPacked.meanMassKg,
    floorYM: -2.42, // Subcritical dump tank floor
    obsCylCenterX: 0.0,
    obsCylCenterZ: 0.0,
    obsCylRMax: 1.05, // Inner catch-basin wall collecting drained molten FLiBe into a cohesive pool!
    obsCylYMax: -1.65,
    muFriction: 0.40,
    velDragS1: 0.25,
    ambientTempK: 580.0,
    fluidCoolHWM3K: 1.2e6,
    body0InitProlate: mpmPacked.body0InitProlate,
    body0ProlateXY: mpmPacked.body0ProlateXY,
    body0ProlateZY: mpmPacked.body0ProlateZY
  });
  lawGraph.registerOperator(nucOp);
  lawGraph.registerOperator(shellOp);
  lawGraph.registerOperator(fvmOp);
  lawGraph.registerOperator(mpmOp);

  const baseLowerMassFrac = initLowerMass / Math.max(1e-6, initTotalMass);
  let th232InventoryKg = 78400.0;
  let pa233InventoryKg = 48.5;
  let u233InventoryKg = 1120.0;
  let disposed = false;
  let lastTel = buildTel(nucOp.getTelemetry(), fvmOp.getTelemetry(), shellOp.getTelemetry(), mpmOp.getTelemetry());

  function buildTel(nTel, fTel, sTel, mTel = mpmOp.getTelemetry()) {
    const hasMpmTel = Boolean(mTel?.hasReadback);
    const hasGpu = Boolean(nTel.hasReadback && fTel.hasReadback && sTel.hasReadback && hasMpmTel);
    const gpuPlugT = fTel.hasReadback ? fTel.hxZoneMeanTempK : 0;
    const plugLiquidFrac = fTel.hasReadback ? Math.max(0, Math.min(1, fTel.hxZoneMeanPhaseFrac)) : 0;
    const plugMelted = fTel.hasReadback && (plugLiquidFrac >= 0.5 || gpuPlugT >= FLIBE_MELT_K);
    const rawLower = fTel.hasReadback ? fTel.lowerThirdMassFrac : baseLowerMassFrac;
    const drainFrac = Math.max(0, Math.min(1, (rawLower - baseLowerMassFrac) / Math.max(0.08, 0.85 - baseLowerMassFrac)));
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
      vesselVonMisesMPa: sTel.hasReadback ? sTel.role0MaxVonMisesMPa : 0,
      totalPrecursors: nTel.hasReadback ? nTel.totalPrecursors : 0,
      xenonConcM3: nTel.hasReadback ? nTel.meanXe135M3 : 0,
      breedingRatio: nTel.hasReadback ? nTel.breedingRatio : 0,
      th232InventoryKg,
      pa233InventoryKg,
      u233InventoryKg,
      batemanTimeScale: params.batemanTimeScale,
      saltPumpFlowFrac: params.saltPumpFlowFrac,
      freezePlugCoolingOn: params.freezePlugCoolingOn,
      hxRemovalMW: params.hxRemovalMW,
      xeSpargeRate: params.xeSpargeRate,
      mpmActiveParticles: hasMpmTel ? mTel.activeCount : 0,
      mpmMoltenCount: hasMpmTel ? mTel.moltenCount : 0,
      mpmMoltenMassKg: hasMpmTel ? mTel.moltenMassKg : 0,
      mpmFracturedCount: hasMpmTel ? mTel.fracturedCount : 0,
      mpmMaxTempK: hasMpmTel ? mTel.maxTempK : 0,
      mpmPlugComY: hasMpmTel ? mTel.body0Com[1] : 0
    };
  }

  const rigidBuf = new Float32Array(128 * 16);
  function getRigidInstances() {
    let n = 0;
    const push = (px, py, pz, sx, sy, sz, matId, tempK = 350, kind = 2, q = [0, 0, 0, 1], glow = 0, honorCut = 0) => {
      if (n >= 128) return;
      const o = n * 16;
      rigidBuf[o + 0] = px; rigidBuf[o + 1] = py; rigidBuf[o + 2] = pz; rigidBuf[o + 3] = kind;
      rigidBuf[o + 4] = sx; rigidBuf[o + 5] = sy; rigidBuf[o + 6] = sz; rigidBuf[o + 7] = matId;
      rigidBuf[o + 8] = q[0]; rigidBuf[o + 9] = q[1]; rigidBuf[o + 10] = q[2]; rigidBuf[o + 11] = q[3];
      rigidBuf[o + 12] = tempK; rigidBuf[o + 13] = honorCut; rigidBuf[o + 14] = glow; rigidBuf[o + 15] = 1.0;
      n += 1;
    };
    const mHast = UNIFIED_MAT_IDS.HastelloyN;
    const mGraph = UNIFIED_MAT_IDS.C_graphite;
    const mBlue = UNIFIED_MAT_IDS.CoAl2O4_enamel;
    const mBlack = UNIFIED_MAT_IDS.Fe3O4;
    const mBrass = UNIFIED_MAT_IDS.Cu70Zn30;
    const mConc = UNIFIED_MAT_IDS.Concrete;
    const saltT = Math.max(600, lastTel.saltTempK || 920);
    const plugT = Math.max(550, lastTel.freezePlugTempK || 715);
    const plugFrozen = plugT < FLIBE_MELT_K;
    const drainF = Math.max(0, Math.min(1, lastTel.drainFraction || 0));

    // 1. Bolted Upper/Lower Hastelloy-N Reactor Vessel Flange Rings & Dished Vessel Heads (cutaway-locked!)
    push(0, 2.40, 0, 1.98, 0.30, 1.98, mHast, saltT * 0.72, 5, [0, 0, 0, 1], 0, 1.0);
    push(0, -0.78, 0, 1.98, 0.30, 1.98, mHast, saltT * 0.75, 5, [0, 0, 0, 1], 0, 1.0);
    push(0, 2.44, 0, 1.72, 0.42, 1.72, mHast, saltT * 0.70, 9, [0, 0, 0, 1], 0, 1.0);
    push(0, -0.80, 0, 1.72, 0.34, 1.72, mHast, saltT * 0.75, 9, [0, 0, 0, 1], 0, 1.0);

    // 2. 19-Column Hexagonal C_graphite Moderator Matrix inside Molten Core
    const hexPts = [[0, 0]];
    for (let k = 0; k < 6; k += 1) {
      const a = (k / 6) * Math.PI * 2;
      hexPts.push([0.56 * Math.cos(a), 0.56 * Math.sin(a)]);
    }
    for (let k = 0; k < 12; k += 1) {
      const a = (k / 12) * Math.PI * 2;
      hexPts.push([1.08 * Math.cos(a), 1.08 * Math.sin(a)]);
    }
    for (const [hx, hz] of hexPts) {
      push(hx, 0.80, hz, 0.16, 1.32, 0.16, mGraph, saltT * 0.94, 2);
    }

    // 3. Freeze Plug Outer Cooling Collar Flange (inner bore 0.72*0.72 = 0.518 m > 0.502 m outer edge of MPM neckCollarPts -> zero clip!) + Side Blower Duct
    push(0, -1.16, 0, 0.72, 0.24, 0.72, plugFrozen && params.freezePlugCoolingOn ? mBlue : mBrass, plugT * 0.85, 5);
    // Air-blast cooling blower duct pointed at Freeze Plug throat
    push(-1.35, -1.16, 0, 0.68, 0.18, 0.18, mBlue, 320, 3);
    push(-2.05, -1.16, 0, 0.28, 0.36, 0.36, mBlack, 310, 3);

    // 4. Wide Ribbed Subcritical Hastelloy-N Dump Tank sitting in Concrete Catch-Basin Vault (cutaway-locked to reveal drained FLiBe!)
    const dumpT = 560 + drainF * (saltT - 560);
    push(0, -2.18, 0, 2.25, 0.54, 2.25, mHast, dumpT, 2, [0, 0, 0, 1], 0, 1.0);
    push(0, -1.68, 0, 2.38, 0.18, 2.38, mHast, dumpT * 0.92, 5, [0, 0, 0, 1], 0, 1.0);
    push(0, -2.22, 0, 2.42, 0.14, 2.42, mBrass, dumpT * 0.88, 5, [0, 0, 0, 1], 0, 1.0);
    push(0, -2.86, 0, 2.85, 0.22, 2.85, mConc, 320, 2);

    // 5. Primary Salt-to-Salt Heat Exchanger (HX) Vessel, Salt Pump Volute & Hot/Cold Leg Transfer Loop
    push(3.25, 0.80, 0, 0.72, 1.55, 0.72, mHast, saltT * 0.85, 2);
    push(3.25, 2.35, 0, 0.71, 0.32, 0.71, mHast, saltT * 0.82, 9);
    push(3.25, -0.75, 0, 0.71, 0.32, 0.71, mHast, saltT * 0.78, 9);
    push(3.25, 1.85, 0, 0.82, 0.18, 0.82, mBrass, saltT * 0.80, 5);
    push(3.25, -0.25, 0, 0.82, 0.18, 0.82, mBrass, saltT * 0.76, 5);
    // Hot-leg top transfer pipe & Cold-leg bottom return pipe + Cobalt-Blue Salt Pump housing
    push(2.35, 1.85, 0, 0.78, 0.20, 0.20, mHast, saltT * 0.92, 3);
    push(2.35, -0.25, 0, 0.78, 0.20, 0.20, mHast, saltT * 0.78, 3);
    push(2.45, 2.22, 0, 0.36, 0.38, 0.36, mBlue, 360, 2);
    return { instances: rigidBuf, count: n };
  }

  async function step({ dtMacroS = 0.12, readTelemetry = false } = {}) {
    if (disposed) return lastTel;
    const dt = Math.max(1e-4, Math.min(1.0, Number(dtMacroS) || 0.12));
    nucOp.setParams({
      batemanTimeScale: params.batemanTimeScale,
      xeSpargeRateS: Math.max(0.0, params.xeSpargeRate) * 2.5e-3
    });
    // Explicit physical boundary conditions only (cooling blower ON/OFF, primary HX, salt pump);
    // ZERO host-side MPM temperature injection — MPM couples directly to live GPU fluid_cells!
    fvmOp.setParams({
      hxSinkTempK: 572.0,
      hxHWM3K: params.freezePlugCoolingOn ? 2.4e5 : 0.0,
      hxCoreHWM3K: Math.max(0.0, params.saltPumpFlowFrac) * Math.max(0.0, params.hxRemovalMW) * 222.0,
      pumpAccelYMs2: Math.max(0.0, params.saltPumpFlowFrac) * 14.0,
      qVolScale: 1.0
    });
    const res = await lawGraph.executeStep(dt, { readTelemetry });
    const nTel = res.telemetry[nucOp.id] || nucOp.getTelemetry();
    const fTel = res.telemetry[fvmOp.id] || fvmOp.getTelemetry();
    const sTel = res.telemetry[shellOp.id] || shellOp.getTelemetry();
    const mTel = res.telemetry[mpmOp.id] || mpmOp.getTelemetry();

    // Evolve Th-232 -> Pa-233 -> U-233 inventory from live GPU thermal fission power & breeding ratio
    if (nTel.hasReadback && nTel.thermalPowerMW > 0 && params.batemanTimeScale > 0) {
      const dtEff = dt * Math.max(0.0, params.batemanTimeScale);
      const u233BurnKg = (nTel.thermalPowerMW * 1.215e-8) * dtEff; // 1.05 g U-233 / MWd = 1.215e-8 kg/(MW*s)
      const thCaptureKg = u233BurnKg * Math.max(0.0, nTel.breedingRatio || 0);
      const paDecayKg = pa233InventoryKg * (1.0 - Math.exp(-Math.min(10.0, (Math.LN2 / (27.0 * 86400.0)) * dtEff)));
      th232InventoryKg = Math.max(0.0, th232InventoryKg - thCaptureKg);
      pa233InventoryKg = Math.max(0.0, pa233InventoryKg + thCaptureKg - paDecayKg);
      u233InventoryKg = Math.max(0.0, u233InventoryKg - u233BurnKg + paDecayKg);
    }

    lastTel = buildTel(nTel, fTel, sTel, mTel);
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
      lastTel = buildTel(nucOp.getTelemetry(), fvmOp.getTelemetry(), shellOp.getTelemetry(), mpmOp.getTelemetry());
    },
    triggerFreezePlugDrain() {
      // Simply cuts the Freeze Plug air blower — real passive core-salt heat melts the solid plug on GPU!
      params.freezePlugCoolingOn = false;
      lastTel = buildTel(nucOp.getTelemetry(), fvmOp.getTelemetry(), shellOp.getTelemetry(), mpmOp.getTelemetry());
    },
    setParams(patch = {}) {
      if (!patch || typeof patch !== 'object') return;
      for (const [k, v] of Object.entries(patch)) {
        if (v !== undefined) params[k] = v;
      }
      lastTel = buildTel(nucOp.getTelemetry(), fvmOp.getTelemetry(), shellOp.getTelemetry(), mpmOp.getTelemetry());
    },
    getStateParams: () => ({ ...params }),
    getTelemetry: () => ({ ...lastTel }),
    dispose() {
      if (disposed) return;
      disposed = true;
      lawGraph.dispose();
      world.dispose();
    }
  });
}

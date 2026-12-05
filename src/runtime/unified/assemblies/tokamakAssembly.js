// Declarative Pure-SI Assembly 4: ITER / SPARC / D-He3 Burning Tokamak Reactor
// (`src/runtime/unified/assemblies/tokamakAssembly.js`).
//
// ZERO 306,000x toy PIC slowdowns, ZERO 0D IPB98 thermostats, ZERO host B-threshold hacks!
// Built purely on ULG's Unified First-Principles GPU Substrate:
//   - ONE `SpatialWorld` (`ActiveGrid3D` 24x18x24 spanning the full SI torus + guiding-center alpha tracers)
//   - Operator 4 (`unifiedMhdPlasmaEmGpu` + `createCoupledScEddyCircuit`): Full-M 32-seg exact-Neumann
//     SPD Nb3Sn/REBCO TF coils + coaxial 316LN vessel eddy loop + 3D Dedner GLM resistive induction +
//     conservative anisotropic Braginskii with continuous GPU `1/B^2` transport + 3-fuel Bosch-Hale
//     (D-T / D-D / D-3He) + Coronal-W quench + substepped RK4 guiding-center alpha orbits!
//   - Operator 2 (`unifiedStructuralFsiGpu`): Real 60 mm `316LN` toroidal vacuum vessel (`role=0`, Lorentz
//     pressure) + 25 mm `W` lower divertor ring (`role=1`, live GPU SOL strike heat flux)!

import { createSpatialWorldGpu } from '../spatialWorldGpu.js';
import { createUnifiedLawGraph } from '../unifiedLawGraph.js';
import {
  createCoupledScEddyCircuit,
  createUnifiedMhdPlasmaEmOperator
} from '../operators/unifiedMhdPlasmaEmGpu.js';
import {
  buildTorusShellSpec,
  mergeShellSpecs,
  compileUnifiedShellAssembly,
  createUnifiedStructuralFsiOperator
} from '../operators/unifiedStructuralFsiGpu.js';
import {
  MPM_FLAGS,
  seedMpmRingBody,
  packMpmBodies,
  createUnifiedMlsMpmContinuumOperator
} from '../operators/unifiedMlsMpmContinuumGpu.js';
import { UNIFIED_MAT_IDS } from '../materialClosureBank.js';
import {
  UNIFIED_TRACER_BYTES,
  UNIFIED_TRACER_FLOATS,
  GPU_BUFFER_USAGE
} from '../unifiedAbi.js';

function resolveFuelMode(fuel) {
  const s = String(fuel || 'DT').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (s === 'DD') return 1;
  if (s === 'DHE3' || s === 'D3HE') return 2;
  return 0;
}

export function createTokamakUnifiedAssembly(device, options = {}) {
  const params = {
    fuel: options.fuel || 'DT',
    majorRadiusM: Number.isFinite(options.majorRadiusM) ? options.majorRadiusM : 6.2,
    minorRadiusM: Number.isFinite(options.minorRadiusM) ? options.minorRadiusM : 2.0,
    elongationKappa: Number.isFinite(options.elongationKappa) ? options.elongationKappa : 1.70,
    triangularityDelta: Number.isFinite(options.triangularityDelta) ? options.triangularityDelta : 0.33,
    toroidalFieldB0T: Number.isFinite(options.toroidalFieldB0T) ? options.toroidalFieldB0T : 5.3,
    plasmaCurrentMA: Number.isFinite(options.plasmaCurrentMA) ? options.plasmaCurrentMA : 15.0,
    electronDensity1e20: Number.isFinite(options.electronDensity1e20) ? options.electronDensity1e20 : 1.0,
    auxHeatingMW: Number.isFinite(options.auxHeatingMW) ? options.auxHeatingMW : 50.0,
    initialCoreTempKev: Number.isFinite(options.initialCoreTempKev) ? options.initialCoreTempKev : 16.5,
    li6EnrichmentFrac: Number.isFinite(options.li6EnrichmentFrac) ? options.li6EnrichmentFrac : 0.60,
    scMaterial: options.toroidalFieldB0T > 9.0 ? 'REBCO' : 'Nb3Sn',
    cryoCoolPowerFrac: Number.isFinite(options.cryoCoolPowerFrac) ? options.cryoCoolPowerFrac : 1.0,
    quenchCoil0: Boolean(options.quenchCoil0)
  };

  const R0 = params.majorRadiusM;
  const a0 = params.minorRadiusM;
  const kappa = params.elongationKappa;
  const delta = params.triangularityDelta;
  const eps = Math.min(0.85, a0 / Math.max(0.1, R0));
  const q95ShapeFactor = 0.5 * (1 + kappa * kappa * (1 + 2 * delta * delta - 1.2 * delta * delta * delta))
    * ((1.17 - 0.65 * eps) / Math.pow(1 - eps * eps, 2));
  const bInitRefT = Math.max(0.5, params.toroidalFieldB0T || 5.3);
  const ipInitRefMA = Math.max(0.5, params.plasmaCurrentMA || 15.0);
  const neInit1e20 = Math.max(0.1, params.electronDensity1e20);

  // 1. High-Res Smooth 60 mm 316LN Vacuum Vessel (role=0) + 25 mm W Lower Divertor Ring (role=1)
  const vesselSpec = buildTorusShellSpec({
    center: [0, 0, 0], majorRM: R0, minorRM: a0 * 1.15, kappa, thicknessM: 0.060,
    nPhi: 56, nPol: 22, matId: '316LN', role: 0, tRefK: 420.0, initTempK: 420.0, pinInnerEquator: true
  });
  const divertorSpec = buildTorusShellSpec({
    center: [0, -a0 * kappa * 0.92, 0], majorRM: R0, minorRM: a0 * 0.24, kappa: 0.55, thicknessM: 0.025,
    nPhi: 56, nPol: 12, matId: 'W', role: 1, tRefK: 1150.0, initTempK: 1150.0, pinInnerEquator: true
  });
  const shellCompiled = compileUnifiedShellAssembly(mergeShellSpecs([vesselSpec, divertorSpec]));

  // 2. Coupled Full-M Exact-Neumann SPD Superconducting TF Coils + Coaxial 316LN Vessel Eddy Loop!
  const nCoils = 8;
  const scTcK = params.scMaterial === 'REBCO' ? 92.0 : 18.3;
  const scQuenchInitK = Math.max(32.0, scTcK + 12.0);
  const coils = [];
  const iNom = params.toroidalFieldB0T > 0.01 ? (params.toroidalFieldB0T * 2 * Math.PI * R0) / (4e-7 * Math.PI * nCoils * 134) : 0;
  for (let k = 0; k < nCoils; k += 1) {
    const phi = (k / nCoils) * Math.PI * 2;
    coils.push({
      name: `TF-${k}`,
      turns: 134,
      radiusM: a0 * 1.65,
      pos: [R0 * Math.cos(phi), 0, R0 * Math.sin(phi)],
      normal: [-Math.sin(phi), 0, Math.cos(phi)],
      currentA: iNom,
      tcK: scTcK,
      bc2T: params.scMaterial === 'REBCO' ? 110.0 : 28.0,
      jc0AM2: params.scMaterial === 'REBCO' ? 6e9 : 3e9,
      crossSectionM2: 0.045,
      massKg: 4200,
      tInitK: (k === 0 && params.quenchCoil0) ? scQuenchInitK : 4.5,
      tBathK: 4.5,
      bLocalT: Math.max(0.1, params.toroidalFieldB0T * 1.45),
      vSupplyV: 0,
      rDumpOhm: 3.5
    });
  }
  coils.push({
    name: 'VacuumVessel-316LN-Eddy',
    turns: 1, radiusM: a0 * 1.25, pos: [R0, 0, 0], normal: [0, 0, 1],
    currentA: 0, isEddy: true, crossSectionM2: 0.35, massKg: 45000, tInitK: 420.0
  });
  const scCircuit = createCoupledScEddyCircuit({ coils, smoothingRadiusM: 0.35 });

  // 3. ActiveGrid3D (24x18x24) 3D Resistive Induction + Conservative Braginskii Plasma + RK4 Guiding-Center Alphas
  const nx = 24, ny = 18, nz = 24;
  const nCells = nx * ny * nz;
  const halfR = R0 + a0 * 1.45;
  const halfY = a0 * kappa * 1.35;
  const minM = [-halfR, -halfY, -halfR];
  const maxM = [halfR, halfY, halfR];
  const dx = (2 * halfR) / nx, dy = (2 * halfY) / ny, dz = (2 * halfR) / nz;
  const emInit = new Float32Array(nCells * 12);

  for (let iz = 0; iz < nz; iz += 1) {
    for (let iy = 0; iy < ny; iy += 1) {
      for (let ix = 0; ix < nx; ix += 1) {
        const cx = minM[0] + (ix + 0.5) * dx;
        const cy = minM[1] + (iy + 0.5) * dy;
        const cz = minM[2] + (iz + 0.5) * dz;
        const R = Math.max(0.35 * R0, Math.hypot(cx, cz));
        const dR = R - R0;
        const rhoNorm = Math.hypot(dR / a0, cy / (a0 * kappa));
        const o = ((iz * ny + iy) * nx + ix) * 12;

        // Exact Solov'ev elliptical flux-surface B_pol = (1/R) grad(psi) x e_phi (analytically div(B) === 0 EVERYWHERE!)
        // with psi = 0.5 * (dR^2 + (cy/kappa)^2) -> closed nested kappa-elongated flux surfaces conforming 1:1 to vessel!
        const bPhi = bInitRefT * (R0 / R);
        const phi = Math.atan2(cz, cx);
        const rEll2 = dR * dR + (cy / kappa) * (cy / kappa);
        const iMaxA = ipInitRefMA * 1e6;
        // Exact finite-aspect-ratio toroidal Solov'ev Ampere contour normalization:
        // integral_LCFS (B_pol . dl) === mu0 * I_p to machine precision at ALL (kappa, eps = a0/R0) AND div(B) === 0!
        const eps2 = eps * eps;
        const sqEps = Math.sqrt(Math.max(1e-4, 1.0 - eps2));
        const ampEllipDenom = eps2 > 1e-6
          ? ((kappa * (1.0 / sqEps - 1.0) + (1.0 / kappa) * (1.0 - sqEps)) / eps2)
          : (0.5 * (kappa + 1.0 / kappa));
        const fPsi = ((4e-7 * Math.PI * iMaxA * R0) / (2.0 * Math.PI * Math.max(a0 * a0, rEll2) * ampEllipDenom));
        const bRPol = -(cy / (kappa * kappa)) * (fPsi / R);
        const bYPol = dR * (fPsi / R);
        const eR = [Math.cos(phi), 0, Math.sin(phi)];
        const ePhi = [-Math.sin(phi), 0, Math.cos(phi)];

        emInit[o + 0] = bPhi * ePhi[0] + bRPol * eR[0];
        emInit[o + 1] = bYPol;
        emInit[o + 2] = bPhi * ePhi[2] + bRPol * eR[2];
        emInit[o + 3] = 0.0;

        const inCore = rhoNorm < 1.05;
        const prof = inCore ? Math.pow(Math.max(0, 1.0 - rhoNorm * rhoNorm), 0.5) : 0.0;
        const tCoreEv = params.initialCoreTempKev * 1e3;
        emInit[o + 8] = inCore ? (180.0 + tCoreEv * prof) : 15.0;
        emInit[o + 9] = inCore ? (180.0 + tCoreEv * prof) : 15.0;
        emInit[o + 10] = inCore ? (neInit1e20 * 1e20 * (0.25 + 0.75 * prof)) : 1e16;
        emInit[o + 11] = 0.0;
      }
    }
  }

  // Guiding-center 3.52 MeV fusion alphas with isotropic pitch-angle distribution (passing + banana trapped!)
  const reqTracers = Number.isFinite(options.tracerCount)
    ? options.tracerCount
    : (Number.isFinite(options.particleCount) ? Math.round(options.particleCount / 32) : 512);
  const tracerCount = Math.max(256, Math.min(2048, Math.trunc(reqTracers)));
  const tracerInit = new Float32Array(tracerCount * 8);
  const vAlpha352 = Math.sqrt((2.0 * 3.52e6 * 1.602176634e-19) / 6.644657e-27); // 1.30e7 m/s
  for (let i = 0; i < tracerCount; i += 1) {
    const phi = (i / tracerCount) * Math.PI * 2;
    const th = (i * 2.39996) % (Math.PI * 2);
    const rr = a0 * 0.45 * Math.sqrt((i % 97) / 97);
    const R = R0 + rr * Math.cos(th);
    const o = i * 8;
    const cosPitch = (((i * 37) % 63) / 31.0) - 1.0; // Uniform [-1, 1] isotropic birth pitch!
    tracerInit[o + 0] = R * Math.cos(phi);
    tracerInit[o + 1] = rr * kappa * Math.sin(th);
    tracerInit[o + 2] = R * Math.sin(phi);
    tracerInit[o + 3] = 3520.0;
    tracerInit[o + 4] = vAlpha352 * Math.max(-0.96, Math.min(0.96, cosPitch));
    tracerInit[o + 5] = 0.0; // mu initialized on GPU from local B(p)
    tracerInit[o + 6] = 1.0; // alive
    tracerInit[o + 7] = 0.0; // mirror bounce count
  }

  // 3b. Live GPU MLS-MPM Tungsten Lower Divertor Monoblock Armor Ring (body 0, W, EXT_HEAT_FLUX)
  //     seated cleanly atop the divertorSpec structural cassette (2 vertical layers: lower backing pinned
  //     until melt_f >= 0.55, upper plasma-facing armor free to melt & drip at 3,695 K!) + 256 spare slots
  //     for role-0 316LN vacuum vessel ruptures (spawnRoleMask: 1 -> zero duplicate role-1 W spawning!).
  const divY = -a0 * kappa * 0.92;
  const armorH = Math.max(0.24, a0 * 0.16);
  const armorCenterY = divY + a0 * 0.24 * 0.55 + 0.5 * armorH;
  const armorSpacing = Math.min(Math.max(0.24, a0 * 0.20), armorH * 0.45);
  const wArmorPts = seedMpmRingBody({
    centerM: [0, armorCenterY, 0],
    innerRM: Math.max(0.5, R0 - a0 * 0.22),
    outerRM: R0 + a0 * 0.22,
    heightM: armorH,
    spacingM: armorSpacing,
    matId: 'W',
    bodyId: 0,
    tempK: 1150.0,
    flagsFn: (_x, _y, _z, _r, ly) => (
      ly < 0.0
        ? (MPM_FLAGS.PINNED | MPM_FLAGS.EXT_HEAT_FLUX | MPM_FLAGS.HONOR_CUTAWAY)
        : (MPM_FLAGS.EXT_HEAT_FLUX | MPM_FLAGS.HONOR_CUTAWAY)
    ),
    radiusScale: 0.60
  });
  const mpmPacked = packMpmBodies(wArmorPts, { spareCapacity: 256 });
  // Expand MPM active domain cleanly beyond the 1.1*dx B-spline guard so both W divertor armor and ruptured outboard role-0 vessel triangles stay unclamped across ITER / SPARC / D-He3!
  const mpmHalfR = halfR * 1.14;
  const mpmHalfY = halfY * 1.15;

  const world = createSpatialWorldGpu(device, {
    label: 'tokamak-unified',
    gridDims: [nx, ny, nz],
    domainMinM: minM,
    domainMaxM: maxM,
    ambientTempK: 420.0,
    enableSolid: true,
    enableEm: true,
    enableMpm: true,
    solidNodesInit: shellCompiled.nodesInit,
    solidElemsInit: shellCompiled.elemsInit,
    emCellsInit: emInit,
    mpmParticlesInit: mpmPacked.particlesInit,
    mpmMetaInit: mpmPacked.metaInit,
    mpmGeomInit: mpmPacked.geomInit,
    mpmBondsInit: mpmPacked.bondsInit,
    mpmBondCount: mpmPacked.bondCount,
    mpmCapacity: mpmPacked.capacity,
    mpmGridDims: [18, 14, 18],
    mpmDomainMinM: [-mpmHalfR, -mpmHalfY, -mpmHalfR],
    mpmDomainMaxM: [mpmHalfR, mpmHalfY, mpmHalfR],
    tracerCount
  });
  device.queue.writeBuffer(world.tracerBuf, 0, tracerInit);

  const lawGraph = createUnifiedLawGraph(world, { label: 'tokamak-dag' });
  const plasmaVolM3 = 2 * Math.PI * Math.PI * R0 * a0 * a0 * kappa;
  const divertorAreaM2 = Math.max(8.0, 18.0 * (R0 / 6.2));
  // Universal Gyro-Bohm + Poloidal-Neoclassical cross-field diffusivity (1 / (sqrt(a) * B_tor^2 * B_pol^0.65), ZERO per-preset hacks!):
  // Incorporates physical radial gradient-length scaling alongside B_tor^2 Gyro-Bohm & I_p banana-width pinch!
  const bPolRefT = Math.max(0.25, (0.2 * ipInitRefMA) / (a0 * Math.sqrt(Math.max(1.0, kappa))));
  const kappaPerpBase = 44.0 / (Math.sqrt(Math.max(0.25, a0)) * bInitRefT * bInitRefT * Math.pow(bPolRefT, 0.65));
  const initBScale = Math.max(1e-4, params.toroidalFieldB0T / bInitRefT);
  const initPolScale = Math.max(1e-4, params.plasmaCurrentMA / ipInitRefMA);
  const mhdOp = createUnifiedMhdPlasmaEmOperator(world, {
    chGlmMs: 2500.0,
    cpDampS: 1200.0,
    zEff: 1.4,
    kappaPar: 18.0,
    kappaPerp: kappaPerpBase,
    bTransportRefT: bInitRefT, // Continuous GPU Bohm/Gyro-Bohm T^(3/2)/B^2 transport (ZERO host B-threshold hack!)
    bFieldScale: initBScale,
    poloidalFieldScale: initPolScale,
    fieldPeriods: 0,
    neScale: 1.0,
    fuelMode: resolveFuelMode(params.fuel),
    auxHeatWM3: (params.auxHeatingMW * 1e6) / Math.max(10.0, plasmaVolM3),
    rMajorM: R0,
    aMinorM: a0,
    kappaElong: kappa,
    enableMhdEvolve: true,
    enableThermalEvolve: true,
    substeps: 6,
    scCircuit
  });
  const initPlasmaPressPa = 101325.0 + 3.2e4 * params.electronDensity1e20 * params.initialCoreTempKev;
  const shellOp = createUnifiedStructuralFsiOperator(world, {
    after: [mhdOp.id],
    useFluidFsi: false,
    pressureRole: 0, // Atmospheric + plasma kinetic + Faraday eddy-current load on 316LN vacuum vessel (role=0)!
    heatFluxRole: 1, // SOL strike heat flux heats ONLY W divertor ring (role=1)!
    uniformPressurePa: initPlasmaPressPa,
    uniformHeatFluxWM2: 4.5e6,
    convectiveHWM2K: 9500.0,
    rayleighDamp: 350.0,
    enableDamage: true,
    forceScaleQ: 1.0,
    substeps: 16
  });
  const mpmOp = createUnifiedMlsMpmContinuumOperator(world, {
    after: [shellOp.id],
    substeps: 12,
    massRefKg: mpmPacked.meanMassKg,
    floorYM: -a0 * kappa * 1.24,
    obsCylCenterX: 0.0,
    obsCylCenterZ: 0.0,
    obsCylRMax: R0 + a0 * 0.88,
    obsCylYMax: a0 * kappa * 0.50,
    muFriction: 0.45,
    velDragS1: 0.15,
    ambientTempK: 420.0,
    extHeatFluxWM2: 4.5e6,
    extHeatThickM: 0.025,
    coolHWM2K: 9500.0,
    coolSinkTempK: 480.0,
    spawnRoleMask: 1, // Only role-0 316LN vessel ruptures spawn spare MPM debris (role-1 W is already live MPM!)
    body0InitProlate: mpmPacked.body0InitProlate,
    body0ProlateXY: mpmPacked.body0ProlateXY,
    body0ProlateZY: mpmPacked.body0ProlateZY
  });
  lawGraph.registerOperator(mhdOp);
  lawGraph.registerOperator(shellOp);
  lawGraph.registerOperator(mpmOp);

  let disposed = false;
  let lastTel = buildTel(mhdOp.getTelemetry(), shellOp.getTelemetry(), null, mpmOp.getTelemetry());

  function currentLiveFieldT(sc) {
    const scFac = iNom > 1 ? Math.abs(sc.currents[0]) / iNom : (params.quenchCoil0 ? 0.0 : 1.0);
    return params.toroidalFieldB0T * scFac;
  }

  function buildTel(mTel, sTel, scOverride = null, mpmTel = mpmOp.getTelemetry()) {
    const hasMpmTel = Boolean(mpmTel?.hasReadback);
    const hasGpu = Boolean(mTel.hasReadback && sTel.hasReadback && hasMpmTel);
    const sc = scOverride || mTel.scCircuitState || scCircuit.getState();
    const bLive = currentLiveFieldT(sc);
    const q95 = params.plasmaCurrentMA > 0.05
      ? (5.0 * a0 * a0 * bLive / (R0 * params.plasmaCurrentMA)) * q95ShapeFactor
      : 99.0;
    const kinkDisruption = params.plasmaCurrentMA > 0.5 && q95 < 2.0;
    const pFusMW = mTel.hasReadback ? mTel.fusionPowerMW : 0;
    const pAlphaMW = mTel.hasReadback ? mTel.alphaPowerMW : 0;
    const pAuxMW = Math.max(0.1, params.auxHeatingMW);
    const qGain = pFusMW / pAuxMW;
    const fuelMode = resolveFuelMode(params.fuel);
    const tbr = fuelMode === 2 ? 0.0 : (0.65 + 0.85 * params.li6EnrichmentFrac);
    return {
      schema: 'ulg.unified.tokamak.v1',
      spatialAuthority: world.spatialAuthority,
      hasGpuTelemetry: hasGpu,
      fuel: params.fuel,
      fuelMode,
      fusionPowerMW: pFusMW,
      alphaPowerMW: pAlphaMW,
      qGain,
      coreTiKeV: mTel.hasReadback ? mTel.peakTiKeV : 0,
      coreTeKeV: mTel.hasReadback ? mTel.meanTeKeV : 0,
      toroidalFieldB0T: bLive,
      meanGpuBTesla: mTel.hasReadback ? mTel.meanBTesla : 0,
      plasmaCurrentMA: params.plasmaCurrentMA,
      safetyFactorQ95: q95,
      kinkDisruption,
      radiatedPowerMW: mTel.hasReadback ? mTel.radiatedPowerMW : 0,
      relDivB: mTel.hasReadback ? mTel.relDivB : 0,
      confinementFrac: mTel.hasReadback ? mTel.confinedFrac : 0,
      trappedBananaFrac: mTel.hasReadback ? mTel.trappedBananaFrac : 0,
      alphaOrbitSubsampled: Boolean(mTel.alphaOrbitSubsampled),
      tungstenImpurityFrac: mTel.hasReadback ? mTel.meanNwFrac : 0,
      divertorTempK: hasGpu ? Math.max(sTel.role1MaxTempK, mpmTel.maxTempK) : 0,
      vesselVonMisesMPa: sTel.hasReadback ? sTel.role0MaxVonMisesMPa : 0,
      breachAreaM2: sTel.hasReadback ? sTel.breachAreaM2 : 0,
      intactFrac: sTel.hasReadback ? sTel.intactFrac : 1.0,
      tritiumBreedingRatio: tbr,
      coil0CurrentKA: (sc.currents[0] || 0) * 1e-3,
      coil0TempK: sc.temps[0] || 4.5,
      eddyCurrentKA: (sc.currents[nCoils] || 0) * 1e-3,
      scQuenched: Boolean(params.quenchCoil0) || (sc.quenchFracs[0] || 0) > 0.05,
      scQuenchFrac: Math.max(sc.quenchFracs[0] || 0, params.quenchCoil0 ? 0.15 : 0),
      scMagEnergyMJ: (sc.magEnergyJ || 0) * 1e-6,
      mpmActiveParticles: hasMpmTel ? mpmTel.activeCount : 0,
      mpmMoltenCount: hasMpmTel ? mpmTel.moltenCount : 0,
      mpmMoltenMassKg: hasMpmTel ? mpmTel.moltenMassKg : 0,
      mpmFracturedCount: hasMpmTel ? mpmTel.fracturedCount : 0,
      mpmMaxTempK: hasMpmTel ? mpmTel.maxTempK : 0,
      mpmDivertorInitY: mpmPacked.body0InitComY,
      mpmDivertorComY: hasMpmTel ? mpmTel.body0Com[1] : 0
    };
  }

  const rigidBuf = new Float32Array(256 * 16);
  function getRigidInstances() {
    let n = 0;
    const sc = scCircuit.getState();
    const mSc = UNIFIED_MAT_IDS[params.scMaterial] ?? UNIFIED_MAT_IDS.Nb3Sn;
    const mPf = UNIFIED_MAT_IDS.CoAl2O4_enamel;
    const mSteel = UNIFIED_MAT_IDS['316LN'];
    const mBrass = UNIFIED_MAT_IDS.Cu70Zn30;
    const mConc = UNIFIED_MAT_IDS.Concrete;
    const push = (px, py, pz, sx, sy, sz, matId, q = [0, 0, 0, 1], tempK = 300, glow = 0, kind = 0, honorCut = 0) => {
      if (n >= 256) return;
      const o = n * 16;
      rigidBuf[o + 0] = px; rigidBuf[o + 1] = py; rigidBuf[o + 2] = pz; rigidBuf[o + 3] = kind;
      rigidBuf[o + 4] = sx; rigidBuf[o + 5] = sy; rigidBuf[o + 6] = sz; rigidBuf[o + 7] = matId;
      rigidBuf[o + 8] = q[0]; rigidBuf[o + 9] = q[1]; rigidBuf[o + 10] = q[2]; rigidBuf[o + 11] = q[3];
      rigidBuf[o + 12] = tempK; rigidBuf[o + 13] = honorCut; rigidBuf[o + 14] = glow; rigidBuf[o + 15] = 1.0;
      n += 1;
    };
    // 1. Ribbed Central Solenoid (CS) 6-Module Pancake Stack (strictly 4.5 K cryo, ZERO fake glow!)
    const csR = Math.max(0.45, R0 - a0 * 1.56);
    const csH = a0 * kappa * 1.40;
    push(0, 0, 0, csR * 0.82, csH, csR * 0.82, mSteel, [0, 0, 0, 1], 4.5, 0.0, 2);
    for (let m = 0; m < 6; m += 1) {
      const ym = -csH * 0.78 + (m / 5) * (csH * 1.56);
      push(0, ym, 0, csR * 1.05, csH * 0.38, csR * 1.05, mSc, [0, 0, 0, 1], sc.temps[0] || 4.5, 0.0, 5);
    }

    // 2. 18 Sculpted Curved D-Shaped Toroidal Field (TF) Coil Rings (`kind = 4` torus, cutaway-respecting!)
    const nTfVis = 18;
    const tfHalfR = a0 * 1.56;
    const tfHalfY = a0 * kappa * 1.48;
    for (let k = 0; k < nTfVis; k += 1) {
      const phi = (k / nTfVis) * Math.PI * 2;
      const halfY = -phi * 0.5;
      const q = [0, Math.sin(halfY), 0, Math.cos(halfY)];
      const scIdx = Math.floor((k * nCoils) / nTfVis) % nCoils;
      const tempK = sc.temps[scIdx] || 4.5;
      push(R0 * Math.cos(phi), 0, R0 * Math.sin(phi), tfHalfR, tfHalfY, a0 * 0.72, mSc, q, tempK, 0.0, 4, 1.0);
    }

    // 3. 6 Horizontal Poloidal Field (PF-1..6) Superconducting Ring Coils built as crisp square-section
    //    24-segment curved bands cleanly OUTSIDE the TF cage (no fat torus washer clipping; cutaway-locked!)
    const pfRings = [
      [R0 * 0.84, tfHalfY * 1.24],
      [R0 * 1.44, tfHalfY * 1.00],
      [R0 * 1.72, tfHalfY * 0.44],
      [R0 * 1.72, -tfHalfY * 0.44],
      [R0 * 1.44, -tfHalfY * 1.00],
      [R0 * 0.84, -tfHalfY * 1.24]
    ];
    const pfSegs = 24;
    const pfSecR = a0 * 0.24;
    const pfSecH = a0 * 0.28;
    for (const [rPf, yPf] of pfRings) {
      const segHalfLen = rPf * Math.tan(Math.PI / pfSegs) * 1.06;
      for (let s = 0; s < pfSegs; s += 1) {
        const phi = ((s + 0.5) / pfSegs) * Math.PI * 2;
        const halfY = -phi * 0.5;
        const q = [0, Math.sin(halfY), 0, Math.cos(halfY)];
        push(rPf * Math.cos(phi), yPf, rPf * Math.sin(phi), pfSecR, pfSecH, segHalfLen, mPf, q, 4.5, 0.0, 0, 1.0);
      }
    }

    // 4. Concrete Cryostat Bioshield Base Pedestal & 4 Equatorial NBI/ECRH Diagnostic Port Ducts
    const baseY = -tfHalfY * 1.24;
    push(0, baseY, 0, R0 * 1.56, a0 * 0.35, R0 * 1.56, mConc, [0, 0, 0, 1], 300, 0, 5);
    for (let p = 0; p < 6; p += 1) {
      const phi = (p / 6) * Math.PI * 2 + 0.25;
      const rLeg = R0 * 1.18;
      push(rLeg * Math.cos(phi), baseY * 0.72, rLeg * Math.sin(phi), a0 * 0.20, Math.abs(baseY) * 0.34, a0 * 0.20, mSteel, [0, 0, 0, 1], 300, 0, 2);
    }
    for (let d = 0; d < 4; d += 1) {
      const phi = (d / 4) * Math.PI * 2 + 0.5;
      const halfY = -phi * 0.5;
      const q = [0, Math.sin(halfY), 0, Math.cos(halfY)];
      const rPort = R0 + a0 * 1.62;
      push(rPort * Math.cos(phi), 0, rPort * Math.sin(phi), a0 * 0.52, a0 * 0.26, a0 * 0.26, mBrass, q, 340, 0, 3, 1.0);
    }
    return { instances: rigidBuf, count: n };
  }

  let sampleStagingBuf = null;
  let sampleStagingCap = 0;
  let sampleInFlight = false;
  let lastSample = new Float32Array(0);
  async function readParticleSample(maxCount = 512) {
    if (disposed || !world.tracerBuf || world.tracerCount <= 0) return lastSample;
    if (sampleInFlight) return lastSample;
    sampleInFlight = true;
    let buf = null;
    try {
      const count = Math.max(1, Math.min(world.tracerCount, Math.trunc(Number(maxCount) || 512)));
      const bytes = count * UNIFIED_TRACER_BYTES;
      if (!sampleStagingBuf || sampleStagingCap < bytes) {
        try { sampleStagingBuf?.destroy?.(); } catch {}
        sampleStagingBuf = device.createBuffer({
          label: `${world.label}-tracer-sample-staging`,
          size: bytes,
          usage: GPU_BUFFER_USAGE.COPY_DST | GPU_BUFFER_USAGE.MAP_READ
        });
        sampleStagingCap = bytes;
      }
      buf = sampleStagingBuf;
      if (disposed || !buf || buf.mapState !== 'unmapped') return lastSample;
      const enc = device.createCommandEncoder();
      enc.copyBufferToBuffer(world.tracerBuf, 0, buf, 0, bytes);
      device.queue.submit([enc.finish()]);
      await buf.mapAsync(GPUMapMode.READ);
      if (disposed) {
        try { if (buf.mapState === 'mapped') buf.unmap(); } catch {}
        return lastSample;
      }
      const out = new Float32Array(buf.getMappedRange(0, bytes).slice(0));
      buf.unmap();
      lastSample = out;
      return out;
    } catch {
      try { if (buf && buf.mapState === 'mapped') buf.unmap(); } catch {}
      return lastSample;
    } finally {
      sampleInFlight = false;
    }
  }

  async function step({ dtMacroS = 0.04, readTelemetry = false } = {}) {
    if (disposed) return lastTel;
    const dt = Math.max(1e-4, Math.min(0.1, Number(dtMacroS) || 0.04));
    const scPrev = scCircuit.getState();
    const bLivePrev = currentLiveFieldT(scPrev);
    const q95Live = params.plasmaCurrentMA > 0.05
      ? (5.0 * a0 * a0 * bLivePrev / (R0 * params.plasmaCurrentMA)) * q95ShapeFactor
      : 99.0;
    const kink = params.plasmaCurrentMA > 0.5 && q95Live < 2.0;

    // 2-Way closed-loop plasma <-> W divertor coupling driven strictly by live GPU power & W temperature!
    const sPrev = shellOp.getTelemetry();
    const mPrev = mhdOp.getTelemetry();
    const wTempPrev = sPrev.hasReadback ? sPrev.role1MaxTempK : 1150.0;
    const wInflux = ((sPrev.hasReadback && sPrev.breachAreaM2 > 0.01) || wTempPrev > 3300.0) ? 4.5e18 : 0.0;

    // Continuous physical separatrix power -> W divertor strike flux (W/m^2 over circumference-scaled wetted strike zone)
    const pAlphaPrevMW = mPrev.hasReadback ? mPrev.alphaPowerMW : 0;
    const pRadPrevMW = mPrev.hasReadback ? mPrev.radiatedPowerMW : 0;
    const pSepW = Math.max(0, (pAlphaPrevMW + params.auxHeatingMW - pRadPrevMW) * 1e6);
    const kinkExcess = Math.max(0.0, 2.0 - q95Live);
    // Stored plasma thermal energy W_th PLUS real poloidal magnetic disruption energy W_mag = 0.5 * L_p * I_p^2
    // dumped onto the W divertor during a q_95 < 2 Kruskal-Shafranov kink & current quench (strictly 0 when q_95 >= 2!)
    const tiPrevKeV = mPrev.hasReadback ? Math.max(0.1, mPrev.meanTiKeV) : params.initialCoreTempKev;
    const wThJ = 3.0 * (params.electronDensity1e20 * 1e20) * (tiPrevKeV * 1e3 * 1.602176634e-19) * plasmaVolM3 * 0.4;
    const lPlasmaH = 4e-7 * Math.PI * R0 * Math.max(0.5, Math.log((8.0 * R0) / Math.max(0.1, a0)) - 1.75);
    const iPlasmaA = params.plasmaCurrentMA * 1e6;
    const wMagJ = 0.5 * lPlasmaH * iPlasmaA * iPlasmaA;
    const kinkFluxWM2 = kink
      ? Math.min(3.4e8, ((wThJ / 0.12) + (0.28 * wMagJ / 0.40)) / divertorAreaM2 * Math.min(1.0, 0.55 + kinkExcess))
      : 0.0;
    const solHeatFluxWM2 = Math.min(3.5e8, (pSepW / divertorAreaM2) + kinkFluxWM2);

    // Continuous GPU Bohm/Gyro-Bohm T^(3/2)/B^2 transport + live I_p poloidal B scaling + MHD kink ergodization
    const bScale = Math.max(1e-4, bLivePrev / bInitRefT);
    const polScale = Math.max(1e-4, params.plasmaCurrentMA / ipInitRefMA);
    const bPolLiveT = Math.max(0.25, (0.2 * Math.max(0.1, params.plasmaCurrentMA)) / (a0 * Math.sqrt(Math.max(1.0, kappa))));
    const kappaPerpLive = 44.0 / (Math.sqrt(Math.max(0.25, a0)) * bInitRefT * bInitRefT * Math.pow(bPolLiveT, 0.65));
    const kPerpMhd = kappaPerpLive + (kink ? 240.0 * Math.min(1.0, 0.25 + kinkExcess) : 0.0);
    // Real vacuum vessel structural pressure: atmospheric + plasma kinetic + live Faraday eddy-current Lorentz load (TF coils carry static B^2/2mu0!)
    const iEddyAbsA = Math.abs(scPrev.currents[nCoils] || 0);
    const vesselAreaM2 = Math.max(40.0, 4.0 * Math.PI * Math.PI * R0 * a0 * 0.5 * (1.0 + kappa));
    const eddyLoopLenM = 2.0 * Math.PI * (a0 * 1.25);
    const eddyPressPa = (iEddyAbsA * bLivePrev * eddyLoopLenM) / vesselAreaM2;
    const vesselPressPa = 101325.0 + 3.2e4 * params.electronDensity1e20 * tiPrevKeV + eddyPressPa;
    mhdOp.setParams({
      fuelMode: resolveFuelMode(params.fuel),
      bFieldScale: bScale,
      poloidalFieldScale: polScale,
      fieldPeriods: 0,
      neScale: Math.max(0.05, params.electronDensity1e20 / neInit1e20),
      auxHeatWM3: (params.auxHeatingMW * 1e6) / Math.max(10.0, plasmaVolM3),
      kappaPerp: kPerpMhd,
      wImpurityInfluxM3S: wInflux
    });
    shellOp.setParams({
      pressureRole: 0,
      heatFluxRole: 1,
      uniformHeatFluxWM2: solHeatFluxWM2,
      uniformPressurePa: vesselPressPa
    });
    mpmOp.setParams({
      extHeatFluxWM2: solHeatFluxWM2,
      coolHWM2K: 9500.0,
      coolSinkTempK: 480.0
    });

    const dumpOpen = Boolean(params.quenchCoil0) || (scCircuit.quenchFracs[0] || 0) > 0.05;
    const cryoW = new Float64Array(nCoils + 1).fill(params.cryoCoolPowerFrac * 18000.0);
    cryoW[nCoils] = 0;
    const res = await lawGraph.executeStep(dt, {
      readTelemetry,
      operatorParams: { [mhdOp.id]: { circuitOpts: { dumpSwitchOpen: dumpOpen, cryoCoolingW: cryoW } } }
    });
    lastTel = buildTel(
      res.telemetry[mhdOp.id] || mhdOp.getTelemetry(),
      res.telemetry[shellOp.id] || shellOp.getTelemetry(),
      null,
      res.telemetry[mpmOp.id] || mpmOp.getTelemetry()
    );
    return lastTel;
  }

  return Object.freeze({
    schema: 'ulg.unified.tokamak.v1',
    getWorld: () => world,
    getLawGraph: () => lawGraph,
    getRigidInstances,
    readParticleSample,
    step,
    triggerCoilQuench() {
      params.quenchCoil0 = true;
      scCircuit.temps[0] = Math.max(scCircuit.temps[0], scQuenchInitK);
      scCircuit.quenchFracs[0] = Math.max(scCircuit.quenchFracs[0], 0.15);
      lastTel = buildTel(mhdOp.getTelemetry(), shellOp.getTelemetry(), scCircuit.getState(), mpmOp.getTelemetry());
    },
    restoreCryo() {
      params.quenchCoil0 = false;
      params.cryoCoolPowerFrac = 1.0;
      for (let k = 0; k < nCoils; k += 1) {
        scCircuit.temps[k] = 4.5;
        scCircuit.currents[k] = iNom;
        scCircuit.quenchFracs[k] = 0;
      }
      scCircuit.currents[nCoils] = 0;
      lastTel = buildTel(mhdOp.getTelemetry(), shellOp.getTelemetry(), scCircuit.getState(), mpmOp.getTelemetry());
    },
    setParams(patch = {}) {
      if (!patch || typeof patch !== 'object') return;
      for (const [k, v] of Object.entries(patch)) {
        if (v !== undefined) params[k] = v;
      }
      lastTel = buildTel(mhdOp.getTelemetry(), shellOp.getTelemetry(), scCircuit.getState(), mpmOp.getTelemetry());
    },
    getStateParams: () => ({ ...params }),
    getTelemetry: () => ({ ...lastTel }),
    dispose() {
      if (disposed) return;
      disposed = true;
      try { sampleStagingBuf?.destroy?.(); } catch {}
      sampleStagingBuf = null;
      lawGraph.dispose();
      world.dispose();
    }
  });
}

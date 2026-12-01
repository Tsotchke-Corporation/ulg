// Canonical Shared Geometry, ULG-Derived Mechanical Inertias & 2-Way Coupled XPBD Slider-Crank /
// Walschaerts Valve-Gear Equations (`src/runtime/steam/locomotiveMechanicsXpbd.js`).
//
// ZERO analytical `tau = F_piston * leverArm` shortcuts, ZERO `wA = 0` infinite-inertia crankpin cheats,
// ZERO scripted animations!
//   - Steam forces act ONLY on the reciprocating Fe97Ni3 piston+crosshead rigid bodies (`v_cross += F_steam/m * dt`).
//   - 2-Way Coupled XPBD Main Connecting Rod Lagrange multipliers (`wCross = 1/mCross` <-> `wWheel = 1/I_drivers`)
//     physically push the driving wheel crankpins and turn the coupled 4x 1,950 mm driving wheelsets!
//   - 2-Way Coupled XPBD Wheel-Rail Rolling Contact with exact Coulomb friction clamp (`|lambda_rail| <= mu * W_adh * dt^2`)
//     transfers wheel torque to the 875 t train mass — naturally sticking under adhesion and breaking free into
//     high-speed wheel slip on wet rails when rod torque exceeds Coulomb friction!
//   - Note: Live WebGPU runtime (`locomotive242A1Gpu.js`) executes this ENTIRE solver + live 3D kinetic steam
//     particle-piston collisions on the GPU via `locomotiveSteamXpbdGpu.js` (nothing on the host!).
//     This module exports the single-source-of-truth ULG-derived constants/geometry and a lightweight host
//     2-way XPBD reference verifier for Node unit tests.

import {
  computeUlgComponentMassAndInertia,
  resolveUlgEngineeringMaterial,
  resolveUlgSteamThermodynamicConstants
} from '../material/ulgEngineeringMaterialResolver.js';

export const LOCO_MECH_BODY_COUNT = 38;
export const LOCO_MECH_BUFFER_FLOATS = LOCO_MECH_BODY_COUNT * 4;
export const LOCO_MECH_BUFFER_BYTES = LOCO_MECH_BUFFER_FLOATS * 4; // 608 bytes

// Derived directly from ULG Gate 1-2 H2O stoichiometry & Chapelon Fe97Ni3 Nickel-Steel mechanical properties!
const ULG_STEAM = resolveUlgSteamThermodynamicConstants();
const ULG_NICKEL_STEEL = resolveUlgEngineeringMaterial('Fe97Ni3');

// Reciprocating crosshead + LP (680 mm) piston + forged piston rod mass from exact Fe97Ni3 volumes!
const PISTON_DISK_COMP = computeUlgComponentMassAndInertia({
  shape: 'cylinder', materialId: 'Fe97Ni3', radiusM: 0.34, innerRadiusM: 0.06, lengthM: 0.065, fillFactor: 0.52, count: 1
});
const PISTON_ROD_COMP = computeUlgComponentMassAndInertia({
  shape: 'cylinder', materialId: 'Fe97Ni3', radiusM: 0.055, lengthM: 1.85, fillFactor: 1.0, count: 1
});
const CROSSHEAD_COMP = computeUlgComponentMassAndInertia({
  shape: 'box', materialId: 'Fe97Ni3', lengthM: 0.38, widthM: 0.24, heightM: 0.22, fillFactor: 0.62, count: 1
});
export const ULG_DERIVED_CROSSHEAD_MASS_KG = Number(
  (PISTON_DISK_COMP.massKg + PISTON_ROD_COMP.massKg + CROSSHEAD_COMP.massKg).toFixed(1)
);

// Inside HP (600 mm) piston + rod + crosshead mass from exact Fe97Ni3 volumes!
const HP_PISTON_DISK_COMP = computeUlgComponentMassAndInertia({
  shape: 'cylinder', materialId: 'Fe97Ni3', radiusM: 0.30, innerRadiusM: 0.055, lengthM: 0.065, fillFactor: 0.52, count: 1
});
export const ULG_DERIVED_HP_CROSSHEAD_MASS_KG = Number(
  (HP_PISTON_DISK_COMP.massKg + PISTON_ROD_COMP.massKg * 0.88 + CROSSHEAD_COMP.massKg * 0.90).toFixed(1)
);

// Coupled 4x 1,950 mm driving wheelsets (8 spoked Fe97Ni3 wheels + 4 forged axles) rotational inertia!
const DRIVING_WHEELS_COMP = computeUlgComponentMassAndInertia({
  shape: 'cylinder', materialId: 'Fe97Ni3', radiusM: 0.975, innerRadiusM: 0.22, lengthM: 0.135, fillFactor: 0.40, count: 8
});
const DRIVING_AXLES_COMP = computeUlgComponentMassAndInertia({
  shape: 'cylinder', materialId: 'Fe97Ni3', radiusM: 0.115, lengthM: 1.62, fillFactor: 1.0, count: 4
});
export const ULG_DERIVED_DRIVERS_INERTIA_KG_M2 = Number(
  (DRIVING_WHEELS_COMP.iAxisKgM2 + DRIVING_AXLES_COMP.iAxisKgM2).toFixed(1)
);

// Forged Fe97Ni3 main connecting rod axial elastic compliance alpha = L / (E * A) [m/N]
export const ULG_DERIVED_ROD_ELASTIC_COMPLIANCE = Number(
  (2.27 / (Math.max(1e10, ULG_NICKEL_STEEL.youngsModulusPa) * 0.0085)).toExponential(4)
);

// Dry steel-on-steel wheel-rail Coulomb creep adhesion derived from ULG Fe97Ni3 homologous tribology `frictionMu`!
export const ULG_DERIVED_DRY_RAIL_MU = Number((ULG_NICKEL_STEEL.frictionMu * 0.78).toFixed(3));

export const ULG_STEAM_R_J_KGK = ULG_STEAM.rSteamJKgK;
export const ULG_STEAM_GAMMA = 1.30;
export const ULG_P_ATM_PA = 101325.0;

const P_ATM_PA = ULG_P_ATM_PA;
const R_STEAM_J_KGK = ULG_STEAM_R_J_KGK;
const GAMMA_STEAM = ULG_STEAM_GAMMA;

// Exact SNCF 242 A 1 axle layout [x_m, radius_m, radiusRatioToDriver]
export const LOCO_AXLE_LAYOUT = Object.freeze([
  [-2.75, 0.975, 1.0],
  [-0.70, 0.975, 1.0],
  [ 1.35, 0.975, 1.0],
  [ 3.40, 0.975, 1.0],
  [ 4.90, 0.485, 0.975 / 0.485],
  [ 6.35, 0.485, 0.975 / 0.485],
  [-4.35, 0.485, 0.975 / 0.485],
  [-5.75, 0.555, 0.975 / 0.555],
  [-7.55, 0.500, 0.975 / 0.500],
  [-8.95, 0.500, 0.975 / 0.500],
  [-11.15, 0.500, 0.975 / 0.500],
  [-12.55, 0.500, 0.975 / 0.500]
]);

// Exact outside LP Walschaerts + slider-crank & inside HP physical linkage dimensions (meters)
export const LOCO_XPBD_GEOM = Object.freeze({
  wheelRadiusM: 0.975,
  xMain: 1.35,
  yAx: 0.975,
  rCrankLp: 0.38,         // 760 mm LP stroke
  lMainLp: 2.27,          // Main Driver Axle 2 (1.35) -> Crosshead center (3.62)
  xCrossCenter: 3.62,
  rEcc: 0.15,             // Return/eccentric crank throw (trailing 90 deg behind main pin in forward rotation)
  trunX: 2.86,
  trunY: 1.48,
  rLinkFoot: 0.34,
  rLinkTop: 0.28,
  lEccRod: 1.5425,        // hypot(2.86 - 1.35, (1.48 - 0.34) - (0.975 - 0.15))
  lRadBar: 1.44,          // 4.30 - 2.86
  yCombTop: 1.62,
  dropDy: 0.26,           // Crosshead drop arm vertical offset
  lUnion: 0.68,           // 4.30 - 3.62
  valveLeverFrac: 0.9116, // (1.54 - 0.715) / (1.62 - 0.715) -> exact ~10:1 lap-and-lead ratio!
  xValveCenter: 4.30,
  yValve: 1.54,
  // Inside HP cylinder (600x720 mm) driving 2nd coupled axle (-0.70 m)
  xMainHp: -0.70,
  rCrankHp: 0.36,
  lMainHp: 3.05,
  xHpCrossCenter: 2.35,
  // Cutaway 3D Cylinder Bore Centers & Willoteaux Valve Chest Coordinates (meters)
  xCylLpCenter: 5.42,
  yCylLpCenter: 0.975,
  zCylLpAbs: 1.12,
  xCylHpCenter: 2.35,
  yCylHpCenter: 1.15,
  zCylHp: 0.0,
  pistonHalfThickM: 0.11,
  valveLapM: 0.011,
  valvePortWidthM: 0.055
});

const AXLE_LAYOUT = LOCO_AXLE_LAYOUT;
const GEOM = LOCO_XPBD_GEOM;

// Exact 3-cylinder bores, strokes, crank geometry, piston areas & crank phases
export const LOCO_CYL_SPECS = Object.freeze([
  {
    name: 'LP-Right', isHp: false, phase: 0.0,
    boreM: 0.680, strokeM: 0.760,
    xMain: GEOM.xMain, yAx: GEOM.yAx, rCrank: GEOM.rCrankLp, lMain: GEOM.lMainLp, xCrossCenter: GEOM.xCrossCenter,
    xCylCenter: GEOM.xCylLpCenter, yCylCenter: GEOM.yCylLpCenter, zCylCenter: GEOM.zCylLpAbs,
    crossMassKg: ULG_DERIVED_CROSSHEAD_MASS_KG
  },
  {
    name: 'LP-Left', isHp: false, phase: Math.PI * 0.5,
    boreM: 0.680, strokeM: 0.760,
    xMain: GEOM.xMain, yAx: GEOM.yAx, rCrank: GEOM.rCrankLp, lMain: GEOM.lMainLp, xCrossCenter: GEOM.xCrossCenter,
    xCylCenter: GEOM.xCylLpCenter, yCylCenter: GEOM.yCylLpCenter, zCylCenter: -GEOM.zCylLpAbs,
    crossMassKg: ULG_DERIVED_CROSSHEAD_MASS_KG
  },
  {
    name: 'HP-Inner', isHp: true, phase: Math.PI * 0.75,
    boreM: 0.600, strokeM: 0.720,
    xMain: GEOM.xMainHp, yAx: GEOM.yAx, rCrank: GEOM.rCrankHp, lMain: GEOM.lMainHp, xCrossCenter: GEOM.xHpCrossCenter,
    xCylCenter: GEOM.xCylHpCenter, yCylCenter: GEOM.yCylHpCenter, zCylCenter: GEOM.zCylHp,
    crossMassKg: ULG_DERIVED_HP_CROSSHEAD_MASS_KG
  }
]);

const CYL_SPECS = LOCO_CYL_SPECS;

// Helper: exact initial crosshead X on forward (+X) slider-crank branch for zero t=0 rod snap
export function computeExactSliderCrossheadX(xMain, rCrank, lMain, crankPhaseRad) {
  const s = rCrank * Math.sin(crankPhaseRad);
  const c = rCrank * Math.cos(crankPhaseRad);
  return xMain + c + Math.sqrt(Math.max(0.01, lMain * lMain - s * s));
}

// Helper: XPBD distance projection between two 2D points (with inverse masses wA, wB)
function projectDistance2D(pA, pB, restLen, wA, wB) {
  const dx = pB[0] - pA[0];
  const dy = pB[1] - pA[1];
  const d = Math.hypot(dx, dy);
  if (d < 1e-7) return 0.0;
  const err = d - restLen;
  const wSum = wA + wB;
  if (wSum <= 0.0) return Math.abs(err);
  const corr = err / (d * wSum);
  pA[0] += dx * corr * wA;
  pA[1] += dy * corr * wA;
  pB[0] -= dx * corr * wB;
  pB[1] -= dy * corr * wB;
  return Math.abs(err);
}

/**
 * Create one side's articulated 2-Way XPBD Walschaerts + Slider-Crank multi-body linkage state.
 */
function createLinkageSide(cylSpec, initWheelAngleRad) {
  const th = -initWheelAngleRad + cylSpec.phase;
  const xCross0 = computeExactSliderCrossheadX(cylSpec.xMain, cylSpec.rCrank, cylSpec.lMain, th);
  return {
    spec: cylSpec,
    phase: cylSpec.phase,
    pPin: [cylSpec.xMain + cylSpec.rCrank * Math.cos(th), cylSpec.yAx + cylSpec.rCrank * Math.sin(th)],
    pCross: [xCross0, cylSpec.yAx],
    vCrossX: 0.0,
    // Walschaerts geometry (measured in outside reference frame for valve stem drive!)
    pEcc: [GEOM.xMain + GEOM.rEcc * Math.cos(th + Math.PI * 0.5), GEOM.yAx + GEOM.rEcc * Math.sin(th + Math.PI * 0.5)],
    pFoot: [GEOM.trunX, GEOM.trunY - GEOM.rLinkFoot],
    vFoot: [0.0, 0.0],
    pLinkTop: [GEOM.trunX, GEOM.trunY + GEOM.rLinkTop],
    pDie: [GEOM.trunX, GEOM.trunY - 0.12],
    pCombTop: [GEOM.xValveCenter, GEOM.yCombTop],
    vCombTopX: 0.0,
    pDrop: [GEOM.xCrossCenter + (xCross0 - cylSpec.xCrossCenter), GEOM.yAx - GEOM.dropDy],
    pCombBot: [GEOM.xValveCenter + (xCross0 - cylSpec.xCrossCenter), GEOM.yAx - GEOM.dropDy],
    vCombBotX: 0.0,
    pValve: [GEOM.xValveCenter, GEOM.yValve],
    pRevArm: [3.35, 1.84],
    pLiftBot: [3.52, 1.50],
    rodLambda: 0.0,
    maxConstraintErrM: 0.0
  };
}

/**
 * Solve the Walschaerts Valve Gear pin constraints (driven by live 2-way XPBD wheel angle & crosshead!).
 * Returns the live Willoteaux piston valve displacement `uValveM` and max pin constraint error.
 */
function stepWalschaertsValveGearXpbd(side, wheelAngleRad, cutoffFrac, dt) {
  const th = -wheelAngleRad + side.phase;
  const prevFootX = side.pFoot[0];
  const prevFootY = side.pFoot[1];
  const prevCombTopX = side.pCombTop[0];
  const prevCombBotX = side.pCombBot[0];

  // Bolted return-crank eccentric pin (trails 90 deg behind main crankpin in forward rotation)
  side.pEcc[0] = GEOM.xMain + GEOM.rEcc * Math.cos(th + Math.PI * 0.5);
  side.pEcc[1] = GEOM.yAx + GEOM.rEcc * Math.sin(th + Math.PI * 0.5);

  // Inertial prediction of floating Walschaerts link pins
  side.pFoot[0] += side.vFoot[0] * dt;
  side.pFoot[1] += side.vFoot[1] * dt;
  side.pCombTop[0] += side.vCombTopX * dt;
  side.pCombTop[1] = GEOM.yCombTop;
  side.pCombBot[0] += side.vCombBotX * dt;
  side.pCombBot[1] = GEOM.yAx - GEOM.dropDy;

  const pTrun = [GEOM.trunX, GEOM.trunY];
  const cutRatio = Math.max(-1.0, Math.min(1.0, cutoffFrac / 0.75));
  const slotOff = -cutRatio * 0.24; // +cutoff -> bottom of slot (FWD), 0 -> trunnion (MID), -cutoff -> top of slot (REV)

  // Drop arm tracks live solved crosshead displacement relative to its stroke center!
  const crossRel = side.pCross[0] - side.spec.xCrossCenter;
  side.pDrop[0] = GEOM.xCrossCenter + crossRel;
  side.pDrop[1] = GEOM.yAx - GEOM.dropDy;

  let maxErr = 0.0;
  for (let it = 0; it < 16; it += 1) {
    // (a) Eccentric Rod (L = 1.5425 m) + Expansion Link Revolute Trunnion (R = 0.34 m)
    const eEcc = projectDistance2D(side.pEcc, side.pFoot, GEOM.lEccRod, 0.0, 1.0);
    const eTrun = projectDistance2D(pTrun, side.pFoot, GEOM.rLinkFoot, 0.0, 1.0);
    if (side.pFoot[1] > GEOM.trunY - 0.08) side.pFoot[1] = GEOM.trunY - GEOM.rLinkFoot;

    // (b) Rigid Expansion Link axis & Die Block position inside curved slot
    const ldx = GEOM.trunX - side.pFoot[0];
    const ldy = GEOM.trunY - side.pFoot[1];
    const llen = Math.hypot(ldx, ldy) || GEOM.rLinkFoot;
    const lux = ldx / llen;
    const luy = ldy / llen;
    side.pLinkTop[0] = GEOM.trunX + lux * GEOM.rLinkTop;
    side.pLinkTop[1] = GEOM.trunY + luy * GEOM.rLinkTop;
    side.pDie[0] = GEOM.trunX + lux * slotOff;
    side.pDie[1] = GEOM.trunY + luy * slotOff;

    // (c) Radius Bar (L = 1.44 m) from Die Block -> Combination Lever Top Pin (y = yCombTop)
    const eRad = projectDistance2D(side.pDie, side.pCombTop, GEOM.lRadBar, 0.0, 1.0);
    side.pCombTop[1] = GEOM.yCombTop;
    if (side.pCombTop[0] < side.pDie[0] + 0.5) side.pCombTop[0] = side.pDie[0] + GEOM.lRadBar;

    // (d) Union Link (L = 0.68 m) from Crosshead Drop Arm -> Combination Lever Bottom Pin
    const eUnion = projectDistance2D(side.pDrop, side.pCombBot, GEOM.lUnion, 0.0, 1.0);
    side.pCombBot[1] = GEOM.yAx - GEOM.dropDy;
    if (side.pCombBot[0] < side.pDrop[0] + 0.2) side.pCombBot[0] = side.pDrop[0] + GEOM.lUnion;

    if (it === 15) {
      maxErr = Math.max(eEcc, eTrun, eRad, eUnion);
    }
  }

  // Willoteaux Piston Valve Stem Pin on Combination Lever (exact 10:1 lap-and-lead superposition!)
  const fVal = GEOM.valveLeverFrac;
  side.pValve[0] = side.pCombBot[0] + (side.pCombTop[0] - side.pCombBot[0]) * fVal;
  side.pValve[1] = GEOM.yValve;

  // Reversing Weighbar Arm & Lifting Link hanging the Radius Bar at live cutoff height
  const revAng = -0.35 + cutRatio * 0.55;
  side.pRevArm[0] = 3.55 - 0.22 * Math.cos(revAng);
  side.pRevArm[1] = 1.88 - 0.22 * Math.sin(revAng);
  side.pLiftBot[0] = side.pDie[0] + (side.pCombTop[0] - side.pDie[0]) * 0.42;
  side.pLiftBot[1] = side.pDie[1] + (side.pCombTop[1] - side.pDie[1]) * 0.42;

  // First-order XPBD link velocities
  const invDt = dt > 1e-6 ? 1.0 / dt : 0.0;
  side.vFoot[0] = (side.pFoot[0] - prevFootX) * invDt;
  side.vFoot[1] = (side.pFoot[1] - prevFootY) * invDt;
  side.vCombTopX = (side.pCombTop[0] - prevCombTopX) * invDt;
  side.vCombBotX = (side.pCombBot[0] - prevCombBotX) * invDt;
  side.maxConstraintErrM = Math.max(side.maxConstraintErrM, maxErr);

  return {
    uValveM: side.pValve[0] - GEOM.xValveCenter,
    maxValveErrM: maxErr
  };
}

/**
 * Create a lightweight Host 2-Way Coupled XPBD Reference Verifier for Node Unit Tests.
 * (Live WebGPU locomotive sessions execute the full 3D Kinetic Steam Particle + 2-Way XPBD
 *  solver on the GPU via `locomotiveSteamXpbdGpu.js`, NEVER calling this host loop!)
 *
 * Notice: ZERO analytical crank-torque formula AND ZERO `wA = 0` crankpin shortcut!
 * Steam pressure force pushes ONLY the piston+crosshead masses; 2-way XPBD Main Connecting Rod
 * Lagrange multipliers transfer force to the coupled driving wheelsets, and 2-way XPBD Coulomb-clamped
 * wheel-rail rolling contact propels the train!
 */
export function createLocomotiveXpbdMechanics({
  initialSpeedMs = 0.0,
  initialBoilerBar = 0.0,
  initialCutoffFrac = 0.35
} = {}) {
  const wheelRadiusM = GEOM.wheelRadiusM; // Exact 1,950 mm driving wheels!
  const initWheelAngle = 0.35;
  const initOmega = initialSpeedMs / wheelRadiusM;

  const sides = CYL_SPECS.map((sp) => {
    const sd = createLinkageSide(sp, initWheelAngle);
    // Exact initial crosshead velocity matching initial wheel speed (zero t=0 snap!)
    const th = -initWheelAngle + sp.phase;
    const sTh = Math.sin(th);
    const cTh = Math.cos(th);
    const rad = Math.sqrt(Math.max(0.04, sp.lMain * sp.lMain - sp.rCrank * sp.rCrank * sTh * sTh));
    const dxDTheta = sp.rCrank * (sTh + (sp.rCrank * sTh * cTh) / rad);
    sd.vCrossX = dxDTheta * initOmega;
    return sd;
  });

  // Live thermodynamic state of all 6 steam chambers (3 cylinders x [rear, front])
  const pInit = P_ATM_PA + Math.max(0.0, initialBoilerBar) * 1e5 * 0.25;
  const cyls = CYL_SPECS.map((sp, ci) => {
    const areaM2 = Math.PI * 0.25 * sp.boreM * sp.boreM;
    const vClearM3 = 0.08 * areaM2 * sp.strokeM;
    const xRel = sides[ci].pCross[0] - sp.xCrossCenter;
    const halfS = 0.5 * sp.strokeM;
    const xCl = Math.max(-halfS, Math.min(halfS, xRel));
    const vRear = vClearM3 + areaM2 * (halfS + xCl);
    const vFront = vClearM3 + areaM2 * (halfS - xCl);
    return {
      ...sp,
      areaM2,
      vClearM3,
      pRearPa: pInit,
      pFrontPa: pInit,
      vRearPrevM3: vRear,
      vFrontPrevM3: vFront,
      fPistonN: 0.0,
      fRodN: 0.0,
      uValveM: 0.0,
      xPistonRelM: xRel,
      vPistonMs: sides[ci].vCrossX
    };
  });

  const mechBodiesData = new Float32Array(LOCO_MECH_BUFFER_FLOATS);

  const state = {
    wheelAngleRad: initWheelAngle,
    wheelOmegaRadS: initOmega,
    trainSpeedMs: initialSpeedMs,
    distanceM: 0.0,
    receiverPressurePa: P_ATM_PA + Math.max(0.0, initialBoilerBar) * 1e5 * 0.30,
    steamUsedKgS: 0.0,
    exhaustSteamKgS: 0.0,
    indicatedPowerW: 0.0,
    instantPowerW: 0.0,
    crankTorqueNm: 0.0,
    tractiveEffortN: 0.0,
    railAdhesionN: 0.0,
    wheelSlipRatio: 0.0,
    maxXpbdErrorM: 0.0,
    lastCutoffFrac: initialCutoffFrac
  };

  function packMechBodiesGpuBuffer() {
    const shift = state.distanceM - Math.floor(state.distanceM / 0.75) * 0.75;
    mechBodiesData[1 * 4 + 0] = shift;
    mechBodiesData[1 * 4 + 1] = 0.0;
    mechBodiesData[1 * 4 + 2] = 1.0;
    mechBodiesData[1 * 4 + 3] = 0.0;

    for (let i = 0; i < 12; i += 1) {
      const [ax, ay, ratio] = AXLE_LAYOUT[i];
      const ang = -state.wheelAngleRad * ratio;
      const o = (2 + i) * 4;
      mechBodiesData[o + 0] = ax;
      mechBodiesData[o + 1] = ay;
      mechBodiesData[o + 2] = Math.cos(ang);
      mechBodiesData[o + 3] = Math.sin(ang);
    }

    for (let s = 0; s < 2; s += 1) {
      const o = (14 + s) * 4;
      mechBodiesData[o + 0] = sides[s].pPin[0] - GEOM.xMain;
      mechBodiesData[o + 1] = sides[s].pPin[1] - GEOM.yAx;
      mechBodiesData[o + 2] = 1.0;
      mechBodiesData[o + 3] = 0.0;
    }

    for (let s = 0; s < 2; s += 1) {
      const o = (16 + s) * 4;
      mechBodiesData[o + 0] = sides[s].pCross[0] - GEOM.xCrossCenter;
      mechBodiesData[o + 1] = 0.0;
      mechBodiesData[o + 2] = 1.0;
      mechBodiesData[o + 3] = 0.0;
    }

    mechBodiesData[18 * 4 + 0] = sides[2].pCross[0] - GEOM.xHpCrossCenter;
    mechBodiesData[18 * 4 + 1] = 0.0;
    mechBodiesData[18 * 4 + 2] = 1.0;
    mechBodiesData[18 * 4 + 3] = 0.0;

    const writeBar = (slot, pA, pB) => {
      const o = slot * 4;
      mechBodiesData[o + 0] = pA[0];
      mechBodiesData[o + 1] = pA[1];
      mechBodiesData[o + 2] = pB[0];
      mechBodiesData[o + 3] = pB[1];
    };
    for (let s = 0; s < 2; s += 1) {
      const sd = sides[s];
      writeBar(19 + s, sd.pPin,     sd.pCross);
      writeBar(21 + s, sd.pPin,     sd.pEcc);
      writeBar(23 + s, sd.pEcc,     sd.pFoot);
      writeBar(25 + s, sd.pFoot,    sd.pLinkTop);
      writeBar(27 + s, sd.pDie,     sd.pCombTop);
      writeBar(29 + s, sd.pDrop,    sd.pCombBot);
      writeBar(31 + s, sd.pCombBot, sd.pCombTop);
      writeBar(33 + s, sd.pRevArm,  sd.pLiftBot);
    }

    for (let s = 0; s < 2; s += 1) {
      const o = (35 + s) * 4;
      mechBodiesData[o + 0] = sides[s].pValve[0] - GEOM.xValveCenter;
      mechBodiesData[o + 1] = 0.0;
      mechBodiesData[o + 2] = 1.0;
      mechBodiesData[o + 3] = 0.0;
    }
    return mechBodiesData;
  }

  for (let c = 0; c < 3; c += 1) {
    const vRes = stepWalschaertsValveGearXpbd(sides[c], state.wheelAngleRad, initialCutoffFrac, 0.002);
    cyls[c].uValveM = vRes.uValveM;
  }
  packMechBodiesGpuBuffer();

  function step({
    dtTotalS = 0.05,
    boilerPressureGaugeBar = 0.0,
    superheatTempK = 650.0,
    regulatorFrac = 0.0,
    cutoffFrac = 0.35,
    brakeFrac = 0.0,
    gradePermille = 0.0,
    railWetness = 0.0,
    sandingOn = false,
    trainMassTonnes = 650.0,
    locoMassTonnes = 229.0,
    adhesiveWeightTonnes = 84.0
  } = {}) {
    const dtTot = Math.max(0.001, Math.min(0.20, Number(dtTotalS) || 0.05));
    const reg = Math.max(0.0, Math.min(1.0, Number(regulatorFrac) || 0.0));
    const cut = Math.max(-0.75, Math.min(0.75, Number(cutoffFrac) || 0.0));
    const brk = Math.max(0.0, Math.min(1.0, Number(brakeFrac) || 0.0));
    state.lastCutoffFrac = cut;

    const pBoilerAbs = P_ATM_PA + Math.max(0.0, Number(boilerPressureGaugeBar) || 0.0) * 1e5;
    const pHpChest = P_ATM_PA + Math.max(0.0, pBoilerAbs - P_ATM_PA) * Math.pow(reg, 0.85);
    const tSteamK = Math.max(373.15, Number(superheatTempK) || 620.0);

    const maxOmega = Math.max(4.0, Math.abs(state.wheelOmegaRadS) + 6.0);
    const nSub = Math.max(12, Math.min(48, Math.ceil((maxOmega * dtTot) / 0.045)));
    const dt = dtTot / nSub;
    const invDt = 1.0 / dt;
    const invDt2 = invDt * invDt;

    const muRail = Math.max(0.075, Math.min(0.36, ULG_DERIVED_DRY_RAIL_MU - 0.165 * railWetness + (sandingOn ? 0.115 : 0.0)));
    const maxAdhesionN = adhesiveWeightTonnes * 1000.0 * 9.81 * muRail;
    const totalMassKg = (locoMassTonnes + trainMassTonnes) * 1000.0;
    const locoMassKg = locoMassTonnes * 1000.0;
    const trainOnlyKg = trainMassTonnes * 1000.0;
    const wWheel = 1.0 / ULG_DERIVED_DRIVERS_INERTIA_KG_M2;
    const wTrain = 1.0 / totalMassKg;
    const wRail = wheelRadiusM * wheelRadiusM * wWheel + wTrain;
    const lambdaRailMax = maxAdhesionN * dt * dt;

    let sumSteamInKg = 0.0;
    let sumExhaustKg = 0.0;
    let sumWorkJ = 0.0;
    let sumTorqueNm = 0.0;
    let sumTractiveN = 0.0;
    let maxErr = 0.0;

    const valveLapM = GEOM.valveLapM;
    const valvePortWidthM = GEOM.valvePortWidthM;
    const vReceiverM3 = 0.48;
    const tRecK = Math.max(400.0, tSteamK - 85.0);

    for (let s = 0; s < nSub; s += 1) {
      // Chapelon Compound Starting Valve
      const pRecTargetStart = P_ATM_PA + (pHpChest - P_ATM_PA) * 0.34;
      if (reg > 0.05 && Math.abs(state.trainSpeedMs) < 5.5 && state.receiverPressurePa < pRecTargetStart) {
        const bleedRate = (pRecTargetStart - state.receiverPressurePa) * 5.0 * dt;
        state.receiverPressurePa += bleedRate;
        sumSteamInKg += Math.max(0.0, (bleedRate * vReceiverM3) / (R_STEAM_J_KGK * tRecK));
      }

      // 1. Live 6-Chamber Steam Admission, Expansion & Exhaust strictly gated by XPBD-solved `uValveM`!
      let recNetMassKg = 0.0;
      for (let c = 0; c < 3; c += 1) {
        const cyl = cyls[c];
        const sd = sides[c];
        const xRel = sd.pCross[0] - cyl.xCrossCenter;
        cyl.xPistonRelM = xRel;
        cyl.vPistonMs = sd.vCrossX;

        const halfS = 0.5 * cyl.strokeM;
        const xClamped = Math.max(-halfS, Math.min(halfS, xRel));
        const vRear = cyl.vClearM3 + cyl.areaM2 * (halfS + xClamped);
        const vFront = cyl.vClearM3 + cyl.areaM2 * (halfS - xClamped);

        cyl.pRearPa = Math.max(P_ATM_PA * 0.85, Math.min(pBoilerAbs * 1.15, cyl.pRearPa * Math.pow(cyl.vRearPrevM3 / vRear, GAMMA_STEAM)));
        cyl.pFrontPa = Math.max(P_ATM_PA * 0.85, Math.min(pBoilerAbs * 1.15, cyl.pFrontPa * Math.pow(cyl.vFrontPrevM3 / vFront, GAMMA_STEAM)));
        cyl.vRearPrevM3 = vRear;
        cyl.vFrontPrevM3 = vFront;

        const uv = cyl.uValveM;
        const openRearAdm  = Math.max(0.0, Math.min(1.0, (-uv - valveLapM) / valvePortWidthM));
        const openFrontAdm = Math.max(0.0, Math.min(1.0, ( uv - valveLapM) / valvePortWidthM));
        const openRearExh  = Math.max(0.0, Math.min(1.0, ( uv - 0.002) / valvePortWidthM));
        const openFrontExh = Math.max(0.0, Math.min(1.0, (-uv - 0.002) / valvePortWidthM));

        const pSupply = cyl.isHp ? pHpChest : state.receiverPressurePa;
        const pExhaust = cyl.isHp ? state.receiverPressurePa : (P_ATM_PA * 1.08);
        const tCyl = cyl.isHp ? tSteamK : tRecK;
        const kAdm = (cyl.isHp ? 240.0 : 210.0) * (reg > 0.005 ? 1.0 : 0.0);
        const kExh = 260.0;

        if (openRearAdm > 0.0 && pSupply > cyl.pRearPa) {
          const dp = (pSupply - cyl.pRearPa) * (1.0 - Math.exp(-kAdm * openRearAdm * dt));
          cyl.pRearPa += dp;
          const dm = (dp * vRear) / (R_STEAM_J_KGK * tCyl);
          if (cyl.isHp) sumSteamInKg += dm; else recNetMassKg -= dm;
        }
        if (openRearExh > 0.0) {
          const dp = (pExhaust - cyl.pRearPa) * (1.0 - Math.exp(-kExh * openRearExh * dt));
          cyl.pRearPa += dp;
          const dmOut = Math.max(0.0, (-dp * vRear) / (R_STEAM_J_KGK * tCyl));
          if (cyl.isHp) recNetMassKg += dmOut; else sumExhaustKg += dmOut;
        }
        if (openFrontAdm > 0.0 && pSupply > cyl.pFrontPa) {
          const dp = (pSupply - cyl.pFrontPa) * (1.0 - Math.exp(-kAdm * openFrontAdm * dt));
          cyl.pFrontPa += dp;
          const dm = (dp * vFront) / (R_STEAM_J_KGK * tCyl);
          if (cyl.isHp) sumSteamInKg += dm; else recNetMassKg -= dm;
        }
        if (openFrontExh > 0.0) {
          const dp = (pExhaust - cyl.pFrontPa) * (1.0 - Math.exp(-kExh * openFrontExh * dt));
          cyl.pFrontPa += dp;
          const dmOut = Math.max(0.0, (-dp * vFront) / (R_STEAM_J_KGK * tCyl));
          if (cyl.isHp) recNetMassKg += dmOut; else sumExhaustKg += dmOut;
        }
        if (reg <= 0.005) {
          const eqRate = 1.0 - Math.exp(-24.0 * dt);
          cyl.pRearPa += (P_ATM_PA - cyl.pRearPa) * eqRate;
          cyl.pFrontPa += (P_ATM_PA - cyl.pFrontPa) * eqRate;
        }

        // Steam force acts ONLY on the reciprocating piston+crosshead mass!
        cyl.fPistonN = (cyl.pRearPa - cyl.pFrontPa) * cyl.areaM2;
      }

      const dPRec = (recNetMassKg * R_STEAM_J_KGK * tRecK) / vReceiverM3;
      state.receiverPressurePa = Math.max(P_ATM_PA, Math.min(pHpChest * 0.62, state.receiverPressurePa + dPRec));
      if (reg <= 0.005) {
        state.receiverPressurePa += (P_ATM_PA - state.receiverPressurePa) * (1.0 - Math.exp(-6.0 * dt));
      }

      // 2. Unconstrained Inertial Prediction — ZERO steam torque applied directly to wheels!
      const prevWheelAngle = state.wheelAngleRad;
      const prevTrainX = state.distanceM;
      const prevCrossX = [sides[0].pCross[0], sides[1].pCross[0], sides[2].pCross[0]];

      for (let c = 0; c < 3; c += 1) {
        sides[c].vCrossX += (cyls[c].fPistonN / cyls[c].crossMassKg) * dt;
        sides[c].pCross[0] += sides[c].vCrossX * dt;
        sides[c].pCross[1] = cyls[c].yAx;
        sides[c].rodLambda = 0.0;
      }

      // Wheel bearing friction + locomotive wheelset brake shoes
      const tauFric = Math.sign(state.wheelOmegaRadS) * (2200.0 + 95.0 * Math.abs(state.wheelOmegaRadS))
        + brk * 310000.0 * wheelRadiusM * Math.tanh(state.wheelOmegaRadS * 3.0);
      let wheelOmegaPred = state.wheelOmegaRadS - (tauFric * wWheel) * dt;
      let wheelAngle = prevWheelAngle + wheelOmegaPred * dt;

      // Davis rolling/aero resistance + track grade + train air brakes on train rigid body
      const vAbs = Math.abs(state.trainSpeedMs);
      const vDir = Math.abs(state.trainSpeedMs) > 0.05 ? Math.sign(state.trainSpeedMs) : 0.0;
      const davisN = (locoMassKg / 1000.0) * (16.5 + 0.14 * vAbs + 0.0115 * vAbs * vAbs)
        + (trainOnlyKg / 1000.0) * (12.0 + 0.095 * vAbs + 0.0042 * vAbs * vAbs);
      const gradeN = totalMassKg * 9.81 * (gradePermille * 0.001);
      const brakeN = brk * 320000.0 * Math.tanh(state.trainSpeedMs * 2.5);
      const fExtTrainN = -vDir * davisN - gradeN - brakeN;
      let trainX = prevTrainX + (state.trainSpeedMs + fExtTrainN * wTrain * dt) * dt;

      // 3. 16 Coupled 2-Way XPBD Gauss-Seidel Iterations:
      //    (A) 3x Forged Fe97Ni3 Main Connecting Rods transferring piston steam impulse -> wheel crankpin!
      //    (B) Wheel-Rail Rolling Contact with exact Coulomb adhesion clamp transferring wheel torque -> train!
      let lambdaRail = 0.0;
      let rodMaxErr = 0.0;
      let tauRodSum = 0.0;

      for (let it = 0; it < 16; it += 1) {
        for (let c = 0; c < 3; c += 1) {
          const sd = sides[c];
          const sp = cyls[c];
          const wCross = 1.0 / sp.crossMassKg;
          const th = -wheelAngle + sp.phase;
          const cTh = Math.cos(th);
          const sTh = Math.sin(th);
          const pinX = sp.xMain + sp.rCrank * cTh;
          const pinY = sp.yAx + sp.rCrank * sTh;
          sd.pPin[0] = pinX;
          sd.pPin[1] = pinY;

          const dx = sd.pCross[0] - pinX;
          const dy = sp.yAx - pinY;
          const d = Math.hypot(dx, dy);
          if (d > 1e-6) {
            const C = d - sp.lMain;
            const nx = dx / d;
            const ny = dy / d;
            // Exact geometric tangent d(pPin)/d(wheelAngle) = (r*sin(th), -r*cos(th))
            const tx = sp.rCrank * sTh;
            const ty = -sp.rCrank * cTh;
            const gradX = nx;
            const gradTheta = -(nx * tx + ny * ty);
            const wEff = wCross * gradX * gradX + wWheel * gradTheta * gradTheta;
            const dLambda = -C / Math.max(1e-12, wEff);
            sd.rodLambda += dLambda;
            sd.pCross[0] += wCross * gradX * dLambda;
            wheelAngle += wWheel * gradTheta * dLambda;
            if (sd.pCross[0] < pinX + 0.5) sd.pCross[0] = pinX + sp.lMain;
            if (it === 15) {
              rodMaxErr = Math.max(rodMaxErr, Math.abs(C));
            }
          }
        }

        // Exact 2-Way Coulomb-Clamped Wheel-Rail Rolling Contact Constraint:
        //   C_rail = R * (wheelAngle - prevWheelAngle) - (trainX - prevTrainX) = 0
        const cRail = wheelRadiusM * (wheelAngle - prevWheelAngle) - (trainX - prevTrainX);
        const dLamRaw = -cRail / wRail;
        const lamNew = Math.max(-lambdaRailMax, Math.min(lambdaRailMax, lambdaRail + dLamRaw));
        const dLam = lamNew - lambdaRail;
        lambdaRail = lamNew;
        wheelAngle += (wheelRadiusM * wWheel) * dLam;
        trainX -= wTrain * dLam;
      }

      // Sync exact crankpin positions after final wheelAngle convergence
      for (let c = 0; c < 3; c += 1) {
        const sd = sides[c];
        const sp = cyls[c];
        const th = -wheelAngle + sp.phase;
        sd.pPin[0] = sp.xMain + sp.rCrank * Math.cos(th);
        sd.pPin[1] = sp.yAx + sp.rCrank * Math.sin(th);

        // Exact XPBD velocity update & physical rod tension/compression force from Lagrange multiplier!
        sd.vCrossX = (sd.pCross[0] - prevCrossX[c]) * invDt;
        const fRodN = sd.rodLambda * invDt2;
        cyls[c].fRodN = fRodN;
        const dx = sd.pCross[0] - sd.pPin[0];
        const dy = sp.yAx - sd.pPin[1];
        const d = Math.hypot(dx, dy) || sp.lMain;
        const nx = dx / d;
        const ny = dy / d;
        const tx = sp.rCrank * Math.sin(th);
        const ty = -sp.rCrank * Math.cos(th);
        // Torque transmitted by rod constraint: tau = lambda/dt^2 * gradTheta
        tauRodSum += fRodN * (-(nx * tx + ny * ty));
        // Real mechanical work done by piston steam force: F_steam * dx_piston
        sumWorkJ += Math.max(0.0, cyls[c].fPistonN * (sd.pCross[0] - prevCrossX[c]));
      }

      // 4. First-order XPBD Wheel & Train Velocities!
      const rawOmega = (wheelAngle - prevWheelAngle) * invDt;
      const clampedOmega = Math.max(-30.0, Math.min(62.0, rawOmega));
      state.wheelOmegaRadS = clampedOmega;
      state.wheelAngleRad = prevWheelAngle + clampedOmega * dt;

      const fRailN = -lambdaRail * invDt2; // Positive pushes train forward (+X)
      let nextV = (trainX - prevTrainX) * invDt;
      if (Math.abs(state.trainSpeedMs) < 0.04 && Math.abs(fRailN - gradeN) < davisN + brk * 280000.0) {
        nextV = 0.0;
        trainX = prevTrainX;
      } else {
        nextV = Math.max(-25.0, Math.min(50.0, nextV));
      }
      state.trainSpeedMs = nextV;
      state.distanceM = prevTrainX + nextV * dt;

      // 5. Solve 20-body Walschaerts Valve Gear XPBD linkages for NEXT substep's valve ports!
      for (let c = 0; c < 3; c += 1) {
        sides[c].maxConstraintErrM = rodMaxErr;
        const vRes = stepWalschaertsValveGearXpbd(sides[c], state.wheelAngleRad, cut, dt);
        cyls[c].uValveM = vRes.uValveM;
        maxErr = Math.max(maxErr, rodMaxErr, vRes.maxValveErrM);
      }

      sumTorqueNm += tauRodSum;
      sumTractiveN += fRailN;
    }

    const instPowerW = sumWorkJ / dtTot;
    state.instantPowerW = instPowerW;
    if (reg <= 0.005 || boilerPressureGaugeBar <= 0.05) {
      state.indicatedPowerW = 0.0;
    } else {
      state.indicatedPowerW += (instPowerW - state.indicatedPowerW) * Math.min(1.0, dtTot * 4.5);
    }
    state.steamUsedKgS = Math.max(0.0, sumSteamInKg / dtTot);
    state.exhaustSteamKgS = Math.max(0.0, sumExhaustKg / dtTot);
    state.crankTorqueNm = sumTorqueNm / nSub;
    state.tractiveEffortN = sumTractiveN / nSub;
    state.railAdhesionN = maxAdhesionN;
    const vRimNow = state.wheelOmegaRadS * wheelRadiusM;
    state.wheelSlipRatio = Math.max(0.0, Math.min(1.0, Math.abs(vRimNow - state.trainSpeedMs) / Math.max(1.8, Math.abs(vRimNow))));
    state.maxXpbdErrorM = maxErr;

    packMechBodiesGpuBuffer();
    return getSnapshot();
  }

  function getSnapshot() {
    const indicatedHP = state.indicatedPowerW / 735.49875;
    const drawbarHP = Math.max(0.0, (state.tractiveEffortN * state.trainSpeedMs) / 735.49875);
    return Object.freeze({
      wheelAngleRad: state.wheelAngleRad,
      wheelOmegaRadS: state.wheelOmegaRadS,
      wheelRpm: (state.wheelOmegaRadS * 60.0) / (2.0 * Math.PI),
      trainSpeedMs: state.trainSpeedMs,
      speedKmh: state.trainSpeedMs * 3.6,
      distanceM: state.distanceM,
      receiverPressureBar: Math.max(0.0, (state.receiverPressurePa - P_ATM_PA) * 1e-5),
      hpChamberPeakBar: Math.max(0.0, (Math.max(cyls[2].pRearPa, cyls[2].pFrontPa) - P_ATM_PA) * 1e-5),
      lpChamberPeakBar: Math.max(0.0, (Math.max(cyls[0].pRearPa, cyls[0].pFrontPa, cyls[1].pRearPa, cyls[1].pFrontPa) - P_ATM_PA) * 1e-5),
      crankTorqueKNm: state.crankTorqueNm * 1e-3,
      tractiveEffortKN: state.tractiveEffortN * 1e-3,
      railAdhesionKN: state.railAdhesionN * 1e-3,
      wheelSlipRatio: state.wheelSlipRatio,
      indicatedHP,
      drawbarHP,
      steamUsedKgS: state.steamUsedKgS,
      exhaustSteamKgS: state.exhaustSteamKgS,
      maxXpbdErrorM: state.maxXpbdErrorM,
      valveRightDisplacementMm: cyls[0].uValveM * 1000.0,
      pistonRightForceKN: cyls[0].fPistonN * 1e-3,
      rodRightForceKN: cyls[0].fRodN * 1e-3
    });
  }

  return Object.freeze({
    step,
    getSnapshot,
    getMechBodiesData: () => mechBodiesData,
    setSpeedMs: (v) => {
      state.trainSpeedMs = Number(v) || 0.0;
      state.wheelOmegaRadS = state.trainSpeedMs / wheelRadiusM;
      packMechBodiesGpuBuffer();
    }
  });
}

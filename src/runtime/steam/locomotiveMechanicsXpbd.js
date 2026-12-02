// Canonical Shared Geometry & ULG-Derived Mechanical Inertias for the SNCF 242 A 1
// (`src/runtime/steam/locomotiveMechanicsXpbd.js`).
//
// Pure single-source-of-truth physical constants & linkage dimensions derived directly from
// ULG Gate 1-2 H2O stoichiometry and Chapelon Fe97Ni3 Nickel-Steel mechanical properties.
// Live mechanics execution runs 100% on the GPU inside `locomotiveSteamXpbdGpu.js`
// (production CPU mirror retired per Star Spec GPU-native "Nothing on the Host" mandate!).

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

// Helper: exact initial crosshead X on forward (+X) slider-crank branch for zero t=0 rod snap
export function computeExactSliderCrossheadX(xMain, rCrank, lMain, crankPhaseRad) {
  const s = rCrank * Math.sin(crankPhaseRad);
  const c = rCrank * Math.cos(crankPhaseRad);
  return xMain + c + Math.sqrt(Math.max(0.01, lMain * lMain - s * s));
}

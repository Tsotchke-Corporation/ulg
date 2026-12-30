// Pure Material-Geometry Assembly Model, Weld-Group Steiner Inertia Compiler,
// Reusable Template Library & Emergent Machine Presets (`src/runtime/unified/workshopAssemblyCompiler.js`).
//
// Strictly complies with ADR-0001 & AGENTS.md Rule 7 (Strip-All-Labels Mandate):
//   - ZERO functional part `role` physics tags (no `battery`, `motor`, `fission-core`, etc.)
//   - ZERO abstract `Hinge`, `Slider`, `Ball`, `Spring`, or `Wire Bus` constraint crutches
//   - Every part is defined strictly by 3D primitive geometry, transform, weld group (physical
//     solid continuity), ULG Gate 1-2 material, and physical initial/boundary conditions.
//   - Relative motion (bearings, axles, pistons, con-rods, meshing gears, valves) emerges
//     exclusively from analytic GPU PPF surface contact (`Tube` inner bore vs `Cylinder`,
//     flanged collars, `Gear` teeth, `Box` guides).

import {
  MAX_WORKSHOP_MATERIALS,
  buildWorkshopMaterialGpuBank,
  countDistinctWorkshopMaterials,
  deriveMaterialElementalMassFractions,
  deriveMaterialFusionFuelFractions,
  formatWorkshopMaterialKey,
  normalizeWorkshopIsotopeForMaterial,
  parseWorkshopMaterialSpec,
  resolveWorkshopMaterial
} from './workshopMaterialPhysics.js';
import {
  buildWingsSdfCache,
  computeFaceNormalAndCenter,
  computeWingsMeshMassProperties,
  sanitizeWingsMesh,
  wingsMeshLocalSignedDistance
} from './workshopWingsMeshEngine.js';
import {
  SCHROEDER_DYADIC_SCALE_GLOBAL_MAX_LEVEL,
  SCHROEDER_DYADIC_SCALE_GLOBAL_MIN_LEVEL,
  packSchroederScaleAtlasChartTable,
  splitFloat64ToDoubleFloat
} from '../../../ulg-gpu-abi/src/schroederSpatialScaleAtlas.js';
import { createDynamicSchroederScaleAtlasRuntime } from '../sph/schroederSpatialScaleAtlasRuntime.js';
import {
  WORKSHOP_SCALE_MIN_M,
  WORKSHOP_SCALE_MAX_M,
  clampWorkshopScaleM
} from './workshopUrlState.js';

export const ULG_WORKSHOP_ASSEMBLY_SCHEMA = 'ulg.workshop.emergent-assembly.v1';
export const ULG_WORKSHOP_TEMPLATE_STORAGE_KEY = 'ulg_workshop_emergent_templates_v1';
export const ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY = 'ulg_workshop_active_template_v1';
export const ULG_WORKSHOP_CLIPBOARD_SCHEMA = 'ulg.workshop.parts-clipboard.v1';
export const ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY = 'ulg_workshop_parts_clipboard_v1';
export const ULG_WORKSHOP_TEMPLATE_IDB_NAME = 'ulg_workshop_templates_idb_v1';
export const ULG_WORKSHOP_TEMPLATE_IDB_STORE = 'kv';
export const ULG_WORKSHOP_TEMPLATE_IDB_KEY = 'templates';
export const ULG_WORKSHOP_TEMPLATE_TOMBSTONES_STORAGE_KEY = 'ulg_workshop_template_tombstones_v1';
export const ULG_WORKSHOP_TEMPLATE_TOMBSTONES_IDB_KEY = 'tombstones';
export const ULG_WORKSHOP_ACTIVE_TEMPLATE_IDB_KEY = 'active_template_id';
export const MAX_WORKSHOP_TEMPLATE_TOMBSTONES = 64;
export const ULG_WORKSHOP_REBUILDABLE_CACHE_KEYS = Object.freeze([
  'peercompute.ulg.sph-static-table-cache.v1',
  'peercompute.ulg.sph-cold-start-cache.v1',
  'peercompute.ulg.sph-derived-closure-cache.v1'
]);
export const ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA_REF = 'ulg.workshop.eshkol-distilled-closure.v1';

// Hard architectural & GPU buffer bounds (shared by compiler, JSON importer, renderer, & UI)
export const MAX_WORKSHOP_BODIES = 96;
export const MAX_WORKSHOP_SUB_PRIMS = 384;
export const MAX_IMPORT_JSON_BYTES = 1_500_000;
export const MAX_SAVED_TEMPLATES = 32;

// Full 40-OOM Schroeder Scale Atlas physical extent bounds (10^-15 m nuclear -> 10^+25 m supergalactic)
export const WORKSHOP_MIN_HALF_EXTENT_M = 1e-16;
export const WORKSHOP_MAX_HALF_EXTENT_M = WORKSHOP_SCALE_MAX_M; // 1e25 m
export const WORKSHOP_MAX_POS_M = 1e26;
export const WORKSHOP_MAX_INIT_VEL_MS = 2.99792458e8; // Relativistic c bound (m/s)
export const WORKSHOP_MAX_INIT_ANG_VEL_RADS = 1e12;
export const WORKSHOP_ACTIVE_CHART_HALF_WINDOW_LEVELS = 12; // 2^12 = 4096x dynamic ratio inside one f32 GPU chart
const WORKSHOP_NEWTON_G_SI = 6.67430e-11;
const WORKSHOP_KB_SI = 1.380649e-23;
const WORKSHOP_NA_SI = 6.02214076e23;
export const WORKSHOP_SOLAR_MASS_KG = 1.98847e30;
export const WORKSHOP_SELF_GRAV_CLOUD_MIN_R_M = 1e7; // Planetary/stellar/interstellar self-gravitating compressible fluid threshold (10 Mm)
export const WORKSHOP_MIN_DENSITY_KGM3 = 1e-30;
export const WORKSHOP_MAX_DENSITY_KGM3 = 1e18;
export const WORKSHOP_GALACTIC_SCALE_MIN_R_M = 5e18;  // ~530 ly -> Galactic SS-multipole + NFW DM halo regime
export const WORKSHOP_COSMIC_SCALE_MIN_R_M = 5e22;    // ~1.6 Mpc -> Supergalactic FLRW 3D-FFT TreePM regime

// Exact GPU binary strides (all 16-byte vec4 aligned)
export const WORKSHOP_BODY_FLOATS = 32; // 8 x vec4<f32> = 128 B
export const WORKSHOP_BODY_BYTES = 128;
export const WORKSHOP_SUB_FLOATS = 24;  // 6 x vec4<f32> = 96 B
export const WORKSHOP_SUB_BYTES = 96;

// Maximum physical surface gap (m) for two welded sub-primitives to form one solid rigid body
// (1.5 mm weld bead tolerance: prevents telekinetic air-gap welds AND stays strictly below 2.18+ mm precision bearing clearances!)
export const WELD_CONTACT_TOL_M = 0.0015;

export const WORKSHOP_SHAPE_IDS = Object.freeze({
  Box: 0,
  Cylinder: 1,
  Sphere: 2,
  Tube: 3,
  Cone: 4,
  Torus: 5,
  Gear: 6,
  Blade: 7,
  CustomMesh: 8
});

export const WORKSHOP_SHAPE_LIST = Object.freeze([
  'Box', 'Cylinder', 'Sphere', 'Tube', 'Cone', 'Torus', 'Gear', 'Blade', 'CustomMesh'
]);

export const CAVITY_FILL_IDS = Object.freeze({
  none: 0,
  h2o: 1,
  fuel_air: 2,
  dt_plasma: 3
});

export const WORKSHOP_ENVIRONMENTS = Object.freeze({
  earth_lab: Object.freeze({ id: 'earth_lab', label: 'Earth Lab (1 atm Air, 9.81 m/s²)', gravityY: -9.81, ambientPressurePa: 101325, ambientTempK: 300, floorMuScale: 1.0, floorEnabled: true, gravityEnabled: true }),
  moon_vac: Object.freeze({ id: 'moon_vac', label: 'Lunar Vacuum (0 Pa, 1.62 m/s²)', gravityY: -1.62, ambientPressurePa: 100, ambientTempK: 250, floorMuScale: 1.0, floorEnabled: true, gravityEnabled: true }),
  mars_atmo: Object.freeze({ id: 'mars_atmo', label: 'Mars Bench (610 Pa, 3.72 m/s²)', gravityY: -3.72, ambientPressurePa: 610, ambientTempK: 240, floorMuScale: 1.0, floorEnabled: true, gravityEnabled: true }),
  zero_g: Object.freeze({ id: 'zero_g', label: 'Orbital Micro-G (1 atm, 0 m/s²)', gravityY: 0.0, ambientPressurePa: 101325, ambientTempK: 300, floorMuScale: 1.0, floorEnabled: true, gravityEnabled: false }),
  deep_space: Object.freeze({ id: 'deep_space', label: 'Deep Space Vacuum (0 Pa, 20 K, 0 m/s²)', gravityY: 0.0, ambientPressurePa: 0.0, ambientTempK: 20, floorMuScale: 1.0, floorEnabled: false, gravityEnabled: false }),
  high_grip: Object.freeze({ id: 'high_grip', label: 'High-Traction Test Track (9.81 m/s²)', gravityY: -9.81, ambientPressurePa: 101325, ambientTempK: 300, floorMuScale: 3.0, floorEnabled: true, gravityEnabled: true })
});

/**
 * Resolve effective physical boundary conditions (floor plane y=0 and uniform global gravity)
 * from an assembly or environment ID plus optional explicit boolean overrides.
 * Preserves 100% bit-exact defaults for all existing presets when overrides are omitted.
 */
export function resolveWorkshopEnvironmentSettings(assemblyOrEnvId = 'earth_lab', overrides = {}) {
  const isObj = Boolean(assemblyOrEnvId && typeof assemblyOrEnvId === 'object');
  const envId = isObj ? assemblyOrEnvId.environment : assemblyOrEnvId;
  const baseEnv = WORKSHOP_ENVIRONMENTS[envId] || WORKSHOP_ENVIRONMENTS.earth_lab;
  const asmFloor = isObj && typeof assemblyOrEnvId.floorEnabled === 'boolean' ? assemblyOrEnvId.floorEnabled : undefined;
  const asmGrav = isObj && typeof assemblyOrEnvId.gravityEnabled === 'boolean' ? assemblyOrEnvId.gravityEnabled : undefined;
  const floorEnabled = typeof overrides?.floorEnabled === 'boolean'
    ? overrides.floorEnabled
    : (asmFloor !== undefined ? asmFloor : baseEnv.floorEnabled !== false);
  const gravityEnabled = typeof overrides?.gravityEnabled === 'boolean'
    ? overrides.gravityEnabled
    : (asmGrav !== undefined ? asmGrav : baseEnv.gravityEnabled !== false);
  const baseGravityY = Math.abs(baseEnv.gravityY) > 1e-6 ? baseEnv.gravityY : -9.81;
  const effectiveGravityY = gravityEnabled ? baseGravityY : 0.0;
  return Object.freeze({
    ...baseEnv,
    floorEnabled,
    gravityEnabled,
    baseGravityY,
    gravityY: effectiveGravityY,
    floorPlaneNormal: Object.freeze(floorEnabled ? [0, 1, 0] : [0, 0, 0])
  });
}

export function finiteNumOpt(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    const t = value.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function finiteNum(value, fallback) {
  const n = finiteNumOpt(value);
  return n === null ? fallback : n;
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, Number.isFinite(v) ? v : lo));
}

// ---- Exact Quaternion / SO(3) & 3x3 Symmetric Jacobi Eigensolver ----

export function eulerDegToQuat(deg = [0, 0, 0]) {
  const rx = (finiteNum(deg[0], 0) * Math.PI) / 180;
  const ry = (finiteNum(deg[1], 0) * Math.PI) / 180;
  const rz = (finiteNum(deg[2], 0) * Math.PI) / 180;
  const cx = Math.cos(rx * 0.5), sx = Math.sin(rx * 0.5);
  const cy = Math.cos(ry * 0.5), sy = Math.sin(ry * 0.5);
  const cz = Math.cos(rz * 0.5), sz = Math.sin(rz * 0.5);
  // Extrinsic XYZ (intrinsic ZYX) CAD convention: q = Rz(rz) * Ry(ry) * Rx(rx).
  // E.g. [90, 0, 15] tilts a Y-axis gear onto +Z then cleanly clocks it 15 deg around +Z!
  const qx = cz * cy * sx - sz * sy * cx;
  const qy = cz * sy * cx + sz * cy * sx;
  const qz = sz * cy * cx - cz * sy * sx;
  const qw = cz * cy * cx + sz * sy * sx;
  const len = Math.hypot(qx, qy, qz, qw) || 1;
  return [qx / len, qy / len, qz / len, qw / len];
}

export function quatToEulerDeg(q = [0, 0, 0, 1]) {
  // Exact inverse of `eulerDegToQuat` (R = Rz(rz) * Ry(ry) * Rx(rx))!
  const R = quatToMat3(quatNorm(q));
  const sinY = clamp(-R[6], -1, 1); // -R[2][0]
  const ry = Math.asin(sinY);
  let rx = 0;
  let rz = 0;
  if (Math.abs(sinY) < 0.99999) {
    rx = Math.atan2(R[7], R[8]); // R[2][1], R[2][2]
    rz = Math.atan2(R[3], R[0]); // R[1][0], R[0][0]
  } else {
    // Gimbal lock (|ry| = 90 deg): absorb remaining roll cleanly into rx with rz = 0
    rx = Math.atan2(Math.sign(sinY) * R[1], R[4]); // ±R[0][1], R[1][1]
    rz = 0;
  }
  const radToDeg = 180 / Math.PI;
  return [
    Number((rx * radToDeg).toFixed(2)),
    Number((ry * radToDeg).toFixed(2)),
    Number((rz * radToDeg).toFixed(2))
  ];
}

export function quatMul(a, b) {
  return [
    a[3] * b[0] + b[3] * a[0] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] + b[3] * a[1] + a[2] * b[0] - a[0] * b[2],
    a[3] * b[2] + b[3] * a[2] + a[0] * b[1] - a[1] * b[0],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
  ];
}

export function quatConj(q) {
  return [-q[0], -q[1], -q[2], q[3]];
}

export function quatNorm(q) {
  const l = Math.hypot(q[0], q[1], q[2], q[3]);
  return l > 1e-8 ? [q[0] / l, q[1] / l, q[2] / l, q[3] / l] : [0, 0, 0, 1];
}

export function quatRotateVec(q, v) {
  const tx = 2 * (q[1] * v[2] - q[2] * v[1]);
  const ty = 2 * (q[2] * v[0] - q[0] * v[2]);
  const tz = 2 * (q[0] * v[1] - q[1] * v[0]);
  return [
    v[0] + q[3] * tx + (q[1] * tz - q[2] * ty),
    v[1] + q[3] * ty + (q[2] * tx - q[0] * tz),
    v[2] + q[3] * tz + (q[0] * ty - q[1] * tx)
  ];
}

function quatToMat3(q) {
  const [x, y, z, w] = q;
  const x2 = x + x, y2 = y + y, z2 = z + z;
  const xx = x * x2, xy = x * y2, xz = x * z2;
  const yy = y * y2, yz = y * z2, zz = z * z2;
  const wx = w * x2, wy = w * y2, wz = w * z2;
  return [
    1 - (yy + zz), xy - wz, xz + wy,
    xy + wz, 1 - (xx + zz), yz - wx,
    xz - wy, yz + wx, 1 - (xx + yy)
  ];
}

function mat3ToQuat(m) {
  // Ensure right-handed orthonormal determinant > 0
  const det = m[0] * (m[4] * m[8] - m[5] * m[7])
    - m[1] * (m[3] * m[8] - m[5] * m[6])
    + m[2] * (m[3] * m[7] - m[4] * m[6]);
  const s = det < 0 ? -1 : 1;
  const r00 = m[0], r01 = m[1], r02 = m[2] * s;
  const r10 = m[3], r11 = m[4], r12 = m[5] * s;
  const r20 = m[6], r21 = m[7], r22 = m[8] * s;
  const tr = r00 + r11 + r22;
  let qx, qy, qz, qw;
  if (tr > 0) {
    const S = Math.sqrt(tr + 1.0) * 2;
    qw = 0.25 * S;
    qx = (r21 - r12) / S;
    qy = (r02 - r20) / S;
    qz = (r10 - r01) / S;
  } else if (r00 > r11 && r00 > r22) {
    const S = Math.sqrt(1.0 + r00 - r11 - r22) * 2;
    qw = (r21 - r12) / S;
    qx = 0.25 * S;
    qy = (r01 + r10) / S;
    qz = (r02 + r20) / S;
  } else if (r11 > r22) {
    const S = Math.sqrt(1.0 + r11 - r00 - r22) * 2;
    qw = (r02 - r20) / S;
    qx = (r01 + r10) / S;
    qy = 0.25 * S;
    qz = (r12 + r21) / S;
  } else {
    const S = Math.sqrt(1.0 + r22 - r00 - r11) * 2;
    qw = (r10 - r01) / S;
    qx = (r02 + r20) / S;
    qy = (r12 + r21) / S;
    qz = 0.25 * S;
  }
  return quatNorm([qx, qy, qz, qw]);
}

function jacobiSymmetric3x3(I) {
  const A = [I[0], I[1], I[2], I[3], I[4], I[5], I[6], I[7], I[8]];
  const V = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const pairs = [[0, 1], [0, 2], [1, 2]];
  for (let sweep = 0; sweep < 8; sweep += 1) {
    for (const [p, q] of pairs) {
      const apq = A[p * 3 + q];
      if (Math.abs(apq) < 1e-12) continue;
      const app = A[p * 3 + p];
      const aqq = A[q * 3 + q];
      const tau = (aqq - app) / (2 * apq);
      const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
      const c = 1 / Math.sqrt(1 + t * t);
      const s = t * c;
      A[p * 3 + p] = app - t * apq;
      A[q * 3 + q] = aqq + t * apq;
      A[p * 3 + q] = 0;
      A[q * 3 + p] = 0;
      const r = 3 - p - q;
      const arp = A[r * 3 + p];
      const arq = A[r * 3 + q];
      A[r * 3 + p] = c * arp - s * arq;
      A[p * 3 + r] = A[r * 3 + p];
      A[r * 3 + q] = s * arp + c * arq;
      A[q * 3 + r] = A[r * 3 + q];
      for (let i = 0; i < 3; i += 1) {
        const vip = V[i * 3 + p];
        const viq = V[i * 3 + q];
        V[i * 3 + p] = c * vip - s * viq;
        V[i * 3 + q] = s * vip + c * viq;
      }
    }
  }
  const trI = Math.abs(A[0]) + Math.abs(A[4]) + Math.abs(A[8]);
  const minEig = trI > 1e-4 ? 1e-5 : Math.max(1e-24, trI * 1e-4);
  return {
    diag: [Math.max(minEig, A[0]), Math.max(minEig, A[4]), Math.max(minEig, A[8])],
    quat: mat3ToQuat(V)
  };
}

// ---- Exact Primitive Volume & Local Inertia Tensor ----

export function computePrimitiveVolumeAndInertia(prim, rhoSolid) {
  const shape = prim.shape || 'Box';
  if (shape === 'CustomMesh' && prim.customMesh) {
    const mp = computeWingsMeshMassProperties(prim.customMesh, rhoSolid);
    return {
      vol: mp.vol,
      mass: mp.mass,
      inertiaLocal: mp.inertiaLocal,
      inertiaTensor3x3: mp.inertiaTensor3x3,
      comLocal: mp.comLocal,
      boundR: mp.boundR
    };
  }
  const rawSx = finiteNum(prim.scale?.[0], 0.12);
  const rawSy = finiteNum(prim.scale?.[1], 0.12);
  const rawSz = finiteNum(prim.scale?.[2], 0.12);
  const charExt = Math.max(Math.abs(rawSx), Math.abs(rawSy), Math.abs(rawSz), WORKSHOP_MIN_HALF_EXTENT_M);
  const labScale = charExt >= 0.015;
  const minExt = labScale ? 0.015 : WORKSHOP_MIN_HALF_EXTENT_M;
  const sx = Math.max(minExt, rawSx);
  const sy = Math.max(minExt, rawSy);
  const sz = Math.max(minExt, rawSz);
  const s3Floor = labScale ? 1.0 : (charExt * charExt * charExt);
  const innerR = clamp(finiteNum(prim.innerRadiusRatio, 0.65), 0.15, 0.92);
  let vol = 0;
  let ix = 0, iy = 0, iz = 0;

  const mFloorFor = (v) => (rhoSolid < 1.0 ? Math.max(1e-30, v * rhoSolid) : Math.max(1e-4 * s3Floor, v * rhoSolid));

  if (shape === 'Sphere') {
    const r = Math.max(minExt, (sx + sy + sz) / 3);
    vol = (4 / 3) * Math.PI * r * r * r;
    const m = mFloorFor(vol);
    ix = 0.4 * m * r * r;
    iy = ix;
    iz = ix;
    return { vol, mass: m, inertiaLocal: [ix, iy, iz], boundR: r };
  }
  if (shape === 'Cylinder' || shape === 'Gear') {
    const r = 0.5 * (sx + sz);
    const h = 2 * sy;
    vol = Math.PI * r * r * h * (shape === 'Gear' ? 0.92 : 1.0);
    const m = mFloorFor(vol);
    iy = 0.5 * m * r * r;
    ix = (1 / 12) * m * (3 * r * r + h * h);
    iz = ix;
    return { vol, mass: m, inertiaLocal: [ix, iy, iz], boundR: Math.hypot(r, sy) };
  }
  if (shape === 'Tube') {
    const rOut = 0.5 * (sx + sz);
    const rIn = rOut * innerR;
    const h = 2 * sy;
    vol = Math.max(1e-6 * s3Floor, Math.PI * (rOut * rOut - rIn * rIn) * h);
    const m = mFloorFor(vol);
    iy = 0.5 * m * (rOut * rOut + rIn * rIn);
    ix = (1 / 12) * m * (3 * (rOut * rOut + rIn * rIn) + h * h);
    iz = ix;
    return { vol, mass: m, inertiaLocal: [ix, iy, iz], boundR: Math.hypot(rOut, sy) };
  }
  if (shape === 'Torus') {
    const rOut = 0.5 * (sx + sz);
    const R = labScale ? Math.max(0.02, rOut * 0.72) : Math.max(WORKSHOP_MIN_HALF_EXTENT_M, rOut * 0.72);
    const rMinor = labScale ? Math.max(0.012, Math.min(sy, rOut * 0.28)) : Math.max(WORKSHOP_MIN_HALF_EXTENT_M, Math.min(sy, rOut * 0.28));
    vol = 2 * Math.PI * Math.PI * R * rMinor * rMinor;
    const m = mFloorFor(vol);
    iy = m * (R * R + 0.75 * rMinor * rMinor);
    ix = m * (0.5 * R * R + 0.625 * rMinor * rMinor);
    iz = ix;
    return { vol, mass: m, inertiaLocal: [ix, iy, iz], boundR: Math.hypot(R + rMinor, rMinor) };
  }
  if (shape === 'Cone') {
    const r = 0.5 * (sx + sz);
    const h = 2 * sy;
    vol = (1 / 3) * Math.PI * r * r * h;
    const m = mFloorFor(vol);
    // Exact centroidal moments of a solid right circular cone (COM at h/4 above base => y = -0.5 * sy)
    iy = 0.3 * m * r * r;
    ix = 0.15 * m * r * r + 0.0375 * m * h * h;
    iz = ix;
    return { vol, mass: m, inertiaLocal: [ix, iy, iz], comLocal: [0, -0.5 * sy, 0], boundR: Math.hypot(r, 1.5 * sy) };
  }
  // Box or Blade (solid rectangular cuboid of half-extents sx, sy, sz)
  vol = 8 * sx * sy * sz;
  const m = mFloorFor(vol);
  ix = (1 / 3) * m * (sy * sy + sz * sz);
  iy = (1 / 3) * m * (sx * sx + sz * sz);
  iz = (1 / 3) * m * (sx * sx + sy * sy);
  return { vol, mass: m, inertiaLocal: [ix, iy, iz], comLocal: [0, 0, 0], boundR: Math.hypot(sx, sy, sz) };
}

function trimClamp(raw, maxLen, fallback = '') {
  if (typeof raw !== 'string') return fallback;
  const s = raw.trim().slice(0, maxLen).trim();
  return s || fallback;
}

/**
 * Strictly sanitize an imported or persisted distilled Eshkol Tier-1 closure object.
 * Drops unknown/__proto__ keys and rejects malformed validity boxes, non-finite/empty
 * coefficients, or schema mismatches cleanly by returning `null`.
 */
export function sanitizeEshkolClosure(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (raw.schema !== ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA_REF) return null;
  if (!Array.isArray(raw.validityBox) || raw.validityBox.length < 2) return null;
  const lo = finiteNumOpt(raw.validityBox[0]);
  const hi = finiteNumOpt(raw.validityBox[1]);
  if (lo === null || hi === null || !(hi > lo)) return null;
  if (!Array.isArray(raw.coefficients) || raw.coefficients.length === 0 || raw.coefficients.length > 64) return null;
  const coefficients = [];
  for (let i = 0; i < raw.coefficients.length; i += 1) {
    const c = finiteNumOpt(raw.coefficients[i]);
    if (c === null) return null;
    coefficients.push(c);
  }
  const degree = finiteNumOpt(raw.degree);
  const maxRelError = finiteNumOpt(raw.maxRelError);
  const maxAbsError = finiteNumOpt(raw.maxAbsError);
  if (degree === null || maxRelError === null || maxRelError < 0) return null;
  const axisName = trimClamp(raw.axisName, 48, 'temperatureK');
  const axisUnit = trimClamp(raw.axisUnit, 16, '');
  const observable = trimClamp(raw.observable, 48, 'observable');
  const outputUnit = trimClamp(raw.outputUnit, 16, '');
  const geometryFingerprint = trimClamp(raw.geometryFingerprint, 128, '');
  const packedGpuTable = Array.isArray(raw.packedGpuTable) && raw.packedGpuTable.length <= 256
    ? raw.packedGpuTable.map((v) => finiteNum(v, 0))
    : [];
  return Object.freeze({
    schema: ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA_REF,
    lawId: trimClamp(raw.lawId, 128, `workshop-distilled:${observable}`),
    sourceHash: trimClamp(raw.sourceHash, 128, ''),
    domainHash: trimClamp(raw.domainHash, 128, ''),
    invalidationKey: trimClamp(raw.invalidationKey, 128, ''),
    geometryFingerprint,
    axisName,
    axisUnit,
    observable,
    outputUnit,
    validityBox: Object.freeze([lo, hi]),
    degree: Math.max(1, Math.min(32, Math.trunc(degree))),
    coefficients: Object.freeze(coefficients),
    packedGpuTable: Object.freeze(packedGpuTable),
    maxAbsError: maxAbsError === null ? 0 : Math.max(0, maxAbsError),
    maxRelError: Math.max(0, maxRelError),
    certifiedWithinTolerance: Boolean(raw.certifiedWithinTolerance && maxRelError <= 0.25),
    fallbackPolicy: 'strict',
    scientificValidation: false,
    distilledAtIso: trimClamp(raw.distilledAtIso, 40, '')
  });
}

/**
 * Normalize one pure-material primitive descriptor.
 * Strictly drops any forbidden functional `role` or abstract joint property!
 */
export function normalizeWorkshopPrimitive(rawIn = {}, index = 0) {
  const raw = rawIn && typeof rawIn === 'object' && !Array.isArray(rawIn) ? rawIn : {};
  let shape = WORKSHOP_SHAPE_LIST.includes(raw.shape) ? raw.shape : 'Box';
  const customMesh = shape === 'CustomMesh' ? sanitizeWingsMesh(raw.customMesh) : null;
  if (shape === 'CustomMesh' && !customMesh) {
    shape = 'Box';
  }
  const cavityRaw = String(raw.cavityFill || 'none').trim().toLowerCase();
  const cavityFill = Object.prototype.hasOwnProperty.call(CAVITY_FILL_IDS, cavityRaw) ? cavityRaw : 'none';
  const rawId = typeof raw.id === 'string' ? raw.id.trim().slice(0, 64).trim() : '';
  const id = rawId || `part-${index + 1}`;
  const rawMat = typeof raw.material === 'string' ? raw.material.trim().slice(0, 48).trim() : '';
  const parsedMatSpec = parseWorkshopMaterialSpec(rawMat || 'Fe', raw.isotope ?? null, raw.polytopeId ?? null);
  const material = parsedMatSpec.material;
  const isotope = normalizeWorkshopIsotopeForMaterial(material, parsedMatSpec.isotope);
  const polytopeId = parsedMatSpec.polytopeId || null;
  const rawName = typeof raw.name === 'string' ? raw.name.trim().slice(0, 64).trim() : '';
  const name = rawName || `${isotope || material} ${shape} ${index + 1}`;
  const rawWeld = typeof raw.weldGroupId === 'string' ? raw.weldGroupId.trim().slice(0, 48).trim() : '';
  const weldGroupId = rawWeld || null;
  const posArr = Array.isArray(raw.pos) ? raw.pos : [];
  const rotArr = Array.isArray(raw.rotDeg) ? raw.rotDeg : [];
  const scArr = Array.isArray(raw.scale) ? raw.scale : [];
  const mag = Array.isArray(raw.magnetizationT) ? raw.magnetizationT : [0, 0, 0];
  const iv = Array.isArray(raw.initVel) ? raw.initVel : [0, 0, 0];
  const iw = Array.isArray(raw.initAngVel) ? raw.initAngVel : [0, 0, 0];
  const rawDens = finiteNumOpt(raw.densityKgM3);
  const densityKgM3 = (rawDens !== null && rawDens > 0)
    ? clamp(rawDens, WORKSHOP_MIN_DENSITY_KGM3, WORKSHOP_MAX_DENSITY_KGM3)
    : null;
  return {
    id,
    name,
    shape,
    material,
    isotope,
    ...(polytopeId ? { polytopeId } : {}),
    pos: [
      clamp(finiteNum(posArr[0], 0), -WORKSHOP_MAX_POS_M, WORKSHOP_MAX_POS_M),
      clamp(finiteNum(posArr[1], 0.3), -WORKSHOP_MAX_POS_M, WORKSHOP_MAX_POS_M),
      clamp(finiteNum(posArr[2], 0), -WORKSHOP_MAX_POS_M, WORKSHOP_MAX_POS_M)
    ],
    rotDeg: [
      clamp(finiteNum(rotArr[0], 0), -360, 360),
      clamp(finiteNum(rotArr[1], 0), -360, 360),
      clamp(finiteNum(rotArr[2], 0), -360, 360)
    ],
    scale: customMesh
      ? (() => {
        const mp = computeWingsMeshMassProperties(customMesh, 1000);
        return [
          clamp(mp.halfExtents[0], WORKSHOP_MIN_HALF_EXTENT_M, WORKSHOP_MAX_HALF_EXTENT_M),
          clamp(mp.halfExtents[1], WORKSHOP_MIN_HALF_EXTENT_M, WORKSHOP_MAX_HALF_EXTENT_M),
          clamp(mp.halfExtents[2], WORKSHOP_MIN_HALF_EXTENT_M, WORKSHOP_MAX_HALF_EXTENT_M)
        ];
      })()
      : [
        clamp(finiteNum(scArr[0], 0.14), WORKSHOP_MIN_HALF_EXTENT_M, WORKSHOP_MAX_HALF_EXTENT_M),
        clamp(finiteNum(scArr[1], 0.14), WORKSHOP_MIN_HALF_EXTENT_M, WORKSHOP_MAX_HALF_EXTENT_M),
        clamp(finiteNum(scArr[2], 0.14), WORKSHOP_MIN_HALF_EXTENT_M, WORKSHOP_MAX_HALF_EXTENT_M)
      ],
    customMesh,
    innerRadiusRatio: clamp(finiteNum(raw.innerRadiusRatio, 0.68), 0.18, 0.90),
    teeth: Math.max(6, Math.min(24, Math.round(finiteNum(raw.teeth, 12)))),
    weldGroupId,
    isStatic: Boolean(raw.isStatic),
    tempK: clamp(finiteNum(raw.tempK, 300), 1.8, 3e9),
    initVel: [
      clamp(finiteNum(iv[0], 0), -WORKSHOP_MAX_INIT_VEL_MS, WORKSHOP_MAX_INIT_VEL_MS),
      clamp(finiteNum(iv[1], 0), -WORKSHOP_MAX_INIT_VEL_MS, WORKSHOP_MAX_INIT_VEL_MS),
      clamp(finiteNum(iv[2], 0), -WORKSHOP_MAX_INIT_VEL_MS, WORKSHOP_MAX_INIT_VEL_MS)
    ],
    initAngVel: [
      clamp(finiteNum(iw[0], 0), -WORKSHOP_MAX_INIT_ANG_VEL_RADS, WORKSHOP_MAX_INIT_ANG_VEL_RADS),
      clamp(finiteNum(iw[1], 0), -WORKSHOP_MAX_INIT_ANG_VEL_RADS, WORKSHOP_MAX_INIT_ANG_VEL_RADS),
      clamp(finiteNum(iw[2], 0), -WORKSHOP_MAX_INIT_ANG_VEL_RADS, WORKSHOP_MAX_INIT_ANG_VEL_RADS)
    ],
    magnetizationT: [
      clamp(finiteNum(mag[0], 0), -2.5, 2.5),
      clamp(finiteNum(mag[1], 0), -2.5, 2.5),
      clamp(finiteNum(mag[2], 0), -2.5, 2.5)
    ],
    coilCurrentA: clamp(finiteNum(raw.coilCurrentA, 0), -5e6, 5e6),
    cavityFill,
    continuum: Boolean(raw.continuum),
    densityKgM3
  };
}

/**
 * Evaluate pure first-principles compressible gas-cloud / Jeans self-gravity physics
 * for any Workshop primitive directly from its Gate 1-2 material, 3D volume, temperature,
 * and density. Zero part-name, role-tag, or preset-ID checks!
 */
export function computePartGasCloudJeansPhysics(part, matIn = null, envIn = null) {
  const mat = matIn || resolveWorkshopMaterial(part?.material || 'Fe', part?.isotope || null, part?.polytopeId || null);
  const unitGeom = computePrimitiveVolumeAndInertia(part, 1.0);
  const volumeM3 = Math.max(1e-48, unitGeom.vol);
  const rEffM = Math.cbrt((3.0 * volumeM3) / (4.0 * Math.PI));
  const tempK = Math.max(1.8, Number(part?.tempK) || 300);
  const boilTempK = Math.max(1.0, Number(mat?.boilTempK) || 100.0);
  const rhoSolid = Math.max(1.0, Number(mat?.rhoSolid) || 1000.0);
  const explicitRho = (part?.densityKgM3 != null && Number.isFinite(part.densityKgM3) && part.densityKgM3 > 0)
    ? part.densityKgM3
    : null;
  const hasExplicitGasRho = explicitRho !== null && explicitRho < 0.1 * rhoSolid;
  // Clausius-Clapeyron vacuum sublimation: in ultra-low-pressure deep space (< 100 Pa),
  // cryogenic volatiles (H, He, etc., T_boil < 120 K at 1 atm) exist in the rarefied gas phase down to ~0.45 T_boil!
  const ambP = envIn && Number.isFinite(Number(envIn.ambientPressurePa)) ? Number(envIn.ambientPressurePa) : 101325;
  const effGasTempK = (ambP < 100 && boilTempK < 120) ? (boilTempK * 0.45) : boilTempK;
  const isAboveBoiling = tempK > effGasTempK;
  const isSelfGravitatingGasCloud = Boolean(
    !part?.isStatic
    && !part?.weldGroupId
    && rEffM >= WORKSHOP_SELF_GRAV_CLOUD_MIN_R_M
    && (hasExplicitGasRho || isAboveBoiling)
  );

  // Mean molecular particle mass mu_kg from Gate 1 molarMassKgMol (diatomic H2 below ~1800 K CAS(2,2) dissociation)
  const species = Array.isArray(mat?.species) ? mat.species : [];
  const isPureH = species.length === 1 && species[0].Z === 1 && (Number(species[0].count) || 1) === 1;
  const molFactor = (isPureH && tempK < 1800.0) ? 2.0 : 1.0;
  const muKg = Math.max(1e-28, ((Number(mat?.molarMassKgMol) || 0.002) * molFactor) / WORKSHOP_NA_SI);

  // Exact Bonnor-Ebert / Singular Isothermal Sphere critical collapse mass M_BE = 2.0 R k_B T / (mu G)
  const jeansMassKg = (2.0 * rEffM * WORKSHOP_KB_SI * tempK) / (muKg * WORKSHOP_NEWTON_G_SI);
  const jeansMassSolar = jeansMassKg / WORKSHOP_SOLAR_MASS_KG;

  // When a diffuse astrophysical gas cloud has no explicit user density override, initialize
  // just above the Bonnor-Ebert critical collapse threshold (~1.15 M_BE / V, bounded strictly below condensed rho_solid)
  const defaultCloudRho = Math.min(
    0.01 * rhoSolid,
    Math.max(WORKSHOP_MIN_DENSITY_KGM3, (1.15 * jeansMassKg) / volumeM3)
  );
  const densityKgM3 = explicitRho !== null
    ? explicitRho
    : (isSelfGravitatingGasCloud ? defaultCloudRho : rhoSolid);
  const massKg = densityKgM3 * volumeM3;
  const massSolar = massKg / WORKSHOP_SOLAR_MASS_KG;
  const freeFallTimeS = Math.sqrt((3.0 * Math.PI) / (32.0 * WORKSHOP_NEWTON_G_SI * Math.max(1e-30, densityKgM3)));
  const fractions = deriveMaterialElementalMassFractions(mat);

  return {
    volumeM3,
    rEffM,
    boundRSi: unitGeom.boundR,
    tempK,
    boilTempK,
    rhoSolid,
    densityKgM3,
    hasExplicitDensity: explicitRho !== null,
    massKg,
    massSolar,
    jeansMassKg,
    jeansMassSolar,
    jeansSupercritical: massKg >= jeansMassKg,
    freeFallTimeS,
    isSelfGravitatingGasCloud,
    xH: fractions.xH,
    xHe: fractions.xHe,
    xZ: fractions.xZ
  };
}

/**
 * Pure first-principles Inertial Confinement Fusion (ICF) / Radiation-Hydrodynamics target
 * physical classifier. ZERO role tags, ZERO preset-name checks, 100% Strip-All-Labels invariant!
 *
 * A primitive activates the GPU 3D radiation-hydrodynamics & Bosch-Hale fusion solver strictly
 * from physical geometry, scale, material isotope `(Z, A)`, and continuum state:
 *   - Non-static, unwelded spherical target at capsule scale (`1 µm <= R <= 5 cm`)
 *   - Sub-astrophysical (not a self-gravitating gas cloud)
 *   - Either explicitly marked deformable `continuum: true` (allowing exact same-solver A/B
 *     controls with cold 300 K emitters or non-fusing `H@H-1` / `Fe` material swaps!)
 *     OR a Gate 1 light-isotope fusion fuel (`H@H-2`, `H@H-3`, `He@He-3`, `Li6D`) placed near
 *     an intense EUV/X-ray thermal radiator (`T >= 50,000 K`).
 */
export function computePartIcfTargetPhysics(part, mat, allParts = [], env = null) {
  const sc = part?.scale || [0.1, 0.1, 0.1];
  const rEffM = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, (Math.abs(sc[0] || 0) + Math.abs(sc[1] || 0) + Math.abs(sc[2] || 0)) / 3);
  const fuel = deriveMaterialFusionFuelFractions(mat);
  const tempK = Math.max(4.0, Number(part?.tempK) || Number(env?.ambientTempK) || 300.0);
  const volM3 = (4.0 / 3.0) * Math.PI * rEffM * rEffM * rEffM;
  const gasPhys = computePartGasCloudJeansPhysics(part, mat, env);

  const isCapsuleScale = rEffM >= 1e-6 && rEffM <= 0.05;
  const isFreeCapsule = Boolean(part && (part.shape === 'Sphere' || part.shape === 'Cylinder') && !part.isStatic && !part.weldGroupId && !gasPhys.isSelfGravitatingGasCloud);
  const hasHotXrayRadiator = Array.isArray(allParts) && allParts.some((other) => other && other !== part && (Number(other.tempK) || 0) >= 5.0e4);
  const hasStrongEmDriver = Array.isArray(allParts) && allParts.some((other) => {
    if (!other || other === part) return false;
    const iCoil = Math.abs(Number(other.coilCurrentA) || 0);
    const mag = Array.isArray(other.magnetizationT)
      ? Math.hypot(Number(other.magnetizationT[0]) || 0, Number(other.magnetizationT[1]) || 0, Number(other.magnetizationT[2]) || 0)
      : 0;
    return iCoil >= 1.0e4 || mag >= 0.5;
  });
  const isIcfTarget = Boolean(
    isFreeCapsule && isCapsuleScale && (Boolean(part.continuum) || (fuel.isFusionFuel && (hasHotXrayRadiator || hasStrongEmDriver)))
  );

  // Cryogenic condensed-phase density for cold hydrogen/helium isotopes (<= 35 K) vs
  // real pressurized gas-puff density (~2 kg/m^3, Sandia MagLIF/Z-pinch fill regime) when warm (> 50 K)!
  let rho0KgM3 = Number.isFinite(Number(part?.densityKgM3)) && Number(part.densityKgM3) > 0
    ? Number(part.densityKgM3)
    : Number(mat?.rhoSolid) || 170.0;
  if (!(Number(part?.densityKgM3) > 0) && mat?.species?.length === 1 && mat.species[0].Z <= 2) {
    if (tempK <= 35.0 && mat.species[0].Z === 1) {
      rho0KgM3 = 85.0 * (fuel.meanIonMassAmu / 1.007825);
    } else if (tempK > 50.0) {
      rho0KgM3 = clamp(1.0 * fuel.meanIonMassAmu, 1.0, 6.0);
    }
  }
  rho0KgM3 = clamp(rho0KgM3, 0.5, 2.5e4);
  const massKg = rho0KgM3 * volM3;
  // Soft X-ray Kramers bound-free + free-free photo-absorption opacity (m^2/kg) in the outer ablation skin
  // (~240 m^2/kg for keV/soft X-rays in cryogenic D2 -> center optical depth ~49 across R0 = 1.2 mm so
  // X-rays ablate only the outer ~15-20% skin without preheating the dense ~80% cryogenic inner fuel!)
  const kappaXrayM2Kg = clamp(240.0 * Math.pow(fuel.avgZ, 0.65) / Math.sqrt(Math.max(1.0, fuel.meanIonMassAmu / 2.0141)), 80.0, 640.0);

  return {
    isIcfTarget,
    rEffM,
    boundRSi: Math.hypot(sc[0] || 0, sc[1] || 0, sc[2] || 0),
    volM3,
    rho0KgM3,
    massKg,
    tempK,
    meanIonMassAmu: fuel.meanIonMassAmu,
    avgZ: fuel.avgZ,
    fD: fuel.fD,
    fT: fuel.fT,
    fHe3: fuel.fHe3,
    isFusionFuel: fuel.isFusionFuel,
    kappaXrayM2Kg
  };
}

export function normalizeWorkshopAssembly(rawIn = {}) {
  const raw = rawIn && typeof rawIn === 'object' && !Array.isArray(rawIn) ? rawIn : {};
  const partsIn = Array.isArray(raw.parts)
    ? raw.parts.filter((p) => p && typeof p === 'object' && !Array.isArray(p)).slice(0, MAX_WORKSHOP_SUB_PRIMS)
    : [];
  const usedIds = new Set();
  const parts = partsIn.map((p, idx) => {
    const norm = normalizeWorkshopPrimitive(p, idx);
    let uid = norm.id;
    let n = 1;
    while (usedIds.has(uid)) {
      uid = `${norm.id.slice(0, 56)}-${n}`;
      n += 1;
    }
    usedIds.add(uid);
    return { ...norm, id: uid };
  });
  const envId = typeof raw.environment === 'string' && Object.prototype.hasOwnProperty.call(WORKSHOP_ENVIRONMENTS, raw.environment)
    ? raw.environment
    : 'earth_lab';
  const rawAsmId = trimClamp(raw.id, 64, '');
  const rawAsmName = trimClamp(raw.name, 80, '');
  const rawScale = finiteNumOpt(raw.workingScaleM);
  const workingScaleM = (rawScale !== null && rawScale > 0) ? clampWorkshopScaleM(rawScale) : null;
  const rawDt = finiteNumOpt(raw.simDtSec);
  const simDtSec = (rawDt !== null && rawDt > 0) ? clamp(rawDt, 1e-12, 1e16) : null;
  const rawSavedAt = finiteNumOpt(raw.savedAtMs);
  const out = {
    schema: ULG_WORKSHOP_ASSEMBLY_SCHEMA,
    id: rawAsmId || 'custom-assembly',
    name: rawAsmName || 'Untitled Assembly',
    description: trimClamp(raw.description, 320, ''),
    environment: envId,
    parts,
    eshkolClosure: sanitizeEshkolClosure(raw.eshkolClosure)
  };
  if (workingScaleM !== null) out.workingScaleM = workingScaleM;
  if (simDtSec !== null) out.simDtSec = simDtSec;
  if (rawSavedAt !== null && rawSavedAt > 0) out.savedAtMs = Math.trunc(rawSavedAt);
  if (typeof raw.floorEnabled === 'boolean') out.floorEnabled = raw.floorEnabled;
  if (typeof raw.gravityEnabled === 'boolean') out.gravityEnabled = raw.gravityEnabled;
  return out;
}

/**
 * Strip-All-Labels Litmus Test helper:
 * Strips EVERY cosmetic name, title, description, preset id, and weld-group name from an
 * assembly, leaving ONLY pure Gate 1-2 materials, 3D geometry, numeric weld equivalence classes,
 * and physical initial/boundary conditions. Running physics on the stripped vs original assembly
 * MUST produce bit-identical GPU buffers and trajectories!
 */
export function stripAllCosmeticLabels(assembly) {
  const norm = normalizeWorkshopAssembly(assembly);
  const groupMap = new Map();
  let gNext = 0;
  const stripped = {
    schema: ULG_WORKSHOP_ASSEMBLY_SCHEMA,
    id: 'anon',
    name: 'anon',
    description: '',
    environment: norm.environment,
    eshkolClosure: null,
    parts: norm.parts.map((p, idx) => {
      let gId = null;
      if (p.weldGroupId) {
        if (!groupMap.has(p.weldGroupId)) {
          groupMap.set(p.weldGroupId, `g${gNext}`);
          gNext += 1;
        }
        gId = groupMap.get(p.weldGroupId);
      }
      return {
        ...p,
        id: `p${idx}`,
        name: `p${idx}`,
        weldGroupId: gId
      };
    })
  };
  if (norm.workingScaleM != null) stripped.workingScaleM = norm.workingScaleM;
  if (norm.simDtSec != null) stripped.simDtSec = norm.simDtSec;
  if (typeof norm.floorEnabled === 'boolean') stripped.floorEnabled = norm.floorEnabled;
  if (typeof norm.gravityEnabled === 'boolean') stripped.gravityEnabled = norm.gravityEnabled;
  return stripped;
}

// ---- Exact 3D Physical Surface-Touching & Connected-Component Weld Partitioning ----
// Prevents telekinetic air-gap welds: parts sharing a `weldGroupId` merge into ONE rigid body
// ONLY when their 3D surfaces physically touch/overlap within `WELD_CONTACT_TOL_M` (<= 10 mm)!

const BLADE_INV_COS = Math.cos(-0.45);
const BLADE_INV_SIN = Math.sin(-0.45);
const BLADE_FWD_COS = Math.cos(0.45);
const BLADE_FWD_SIN = Math.sin(0.45);

export function primitiveLocalSignedDistance(part, pLocal, customSdfCache = null) {
  let px = pLocal[0];
  let py = pLocal[1];
  let pz = pLocal[2];
  const sc = part.scale;
  const charExt = Math.max(Math.abs(sc[0]), Math.abs(sc[1]), Math.abs(sc[2]), WORKSHOP_MIN_HALF_EXTENT_M);
  const labScale = charExt >= 0.015;
  const minExt = labScale ? 0.015 : WORKSHOP_MIN_HALF_EXTENT_M;
  const sx = Math.max(minExt, sc[0]);
  const sy = Math.max(minExt, sc[1]);
  const sz = Math.max(minExt, sc[2]);
  const shape = part.shape;

  if (shape === 'CustomMesh' && part.customMesh) {
    return wingsMeshLocalSignedDistance(part.customMesh, [px, py, pz], customSdfCache);
  }
  if (shape === 'Sphere') {
    const r = Math.max(minExt, (sx + sy + sz) / 3);
    return Math.hypot(px, py, pz) - r;
  }
  if (shape === 'Cylinder' || shape === 'Gear') {
    const r = 0.5 * (sx + sz);
    const dr = Math.hypot(px, pz) - r;
    const dy = Math.abs(py) - sy;
    return Math.hypot(Math.max(dr, 0), Math.max(dy, 0)) + Math.min(Math.max(dr, dy), 0);
  }
  if (shape === 'Tube') {
    const rOut = 0.5 * (sx + sz);
    const rIn = rOut * clamp(part.innerRadiusRatio || 0.65, 0.15, 0.92);
    const rXz = Math.hypot(px, pz);
    const dr = Math.max(rXz - rOut, rIn - rXz);
    const dy = Math.abs(py) - sy;
    return Math.hypot(Math.max(dr, 0), Math.max(dy, 0)) + Math.min(Math.max(dr, dy), 0);
  }
  if (shape === 'Torus') {
    const rOut = 0.5 * (sx + sz);
    const R = labScale ? Math.max(0.02, rOut * 0.72) : Math.max(WORKSHOP_MIN_HALF_EXTENT_M, rOut * 0.72);
    const rMin = labScale ? Math.max(0.012, Math.min(sy, rOut * 0.28)) : Math.max(WORKSHOP_MIN_HALF_EXTENT_M, Math.min(sy, rOut * 0.28));
    return Math.hypot(Math.hypot(px, pz) - R, py) - rMin;
  }
  if (shape === 'Cone') {
    const r = 0.5 * (sx + sz);
    const h = 2 * sy;
    // Right circular cone: base at y = -sy (radius r), apex at y = +sy (radius 0)
    const qx = Math.hypot(px, pz);
    const qy = py - sy; // apex at qy = 0, base at qy = -h
    const k1x = r;
    const k1y = -h;
    const dotK1 = k1x * k1x + k1y * k1y;
    const tSide = clamp((qx * k1x + qy * k1y) / Math.max(1e-60, dotK1), 0, 1);
    const ax = qx - k1x * tSide;
    const ay = qy - k1y * tSide;
    const bx = qx - r * clamp(qx / Math.max(1e-30, r), 0, 1);
    const by = qy + h;
    const d2 = Math.min(ax * ax + ay * ay, bx * bx + by * by);
    const s = Math.max(k1y * (qx - r) - k1x * (qy + h), -(qy + h), qy);
    return Math.sqrt(d2) * (s <= 0 ? -1 : 1);
  }
  if (shape === 'Blade') {
    const rx = px * BLADE_INV_COS - pz * BLADE_INV_SIN;
    const rz = px * BLADE_INV_SIN + pz * BLADE_INV_COS;
    px = rx;
    pz = rz;
  }
  // Box or Blade
  const dx = Math.abs(px) - sx;
  const dy = Math.abs(py) - sy;
  const dz = Math.abs(pz) - sz;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dy, dz), 0);
}

function buildPartContactProbe(part) {
  const q = eulerDegToQuat(part.rotDeg);
  const invQ = quatConj(q);
  const pos = part.pos;
  const sc = part.scale;
  const charExt = Math.max(Math.abs(sc[0]), Math.abs(sc[1]), Math.abs(sc[2]), WORKSHOP_MIN_HALF_EXTENT_M);
  const labScale = charExt >= 0.015;
  const minExt = labScale ? 0.015 : WORKSHOP_MIN_HALF_EXTENT_M;
  const sx = Math.max(minExt, sc[0]);
  const sy = Math.max(minExt, sc[1]);
  const sz = Math.max(minExt, sc[2]);
  const shape = part.shape;
  const localPts = [];
  let customSdfCache = null;

  if (shape === 'CustomMesh' && part.customMesh) {
    customSdfCache = buildWingsSdfCache(part.customMesh);
    for (let i = 0; i < part.customMesh.verts.length; i += 1) {
      localPts.push([...part.customMesh.verts[i]]);
    }
    for (let fi = 0; fi < part.customMesh.faces.length; fi += 1) {
      const { center } = computeFaceNormalAndCenter(part.customMesh.verts, part.customMesh.faces[fi]);
      localPts.push(center);
    }
  } else if (shape === 'Sphere') {
    const r = Math.max(minExt, (sx + sy + sz) / 3);
    localPts.push([0, 0, 0], [r, 0, 0], [-r, 0, 0], [0, r, 0], [0, -r, 0], [0, 0, r], [0, 0, -r]);
    const c = r / Math.sqrt(3);
    for (const a of [-c, c]) for (const b of [-c, c]) for (const d of [-c, c]) localPts.push([a, b, d]);
  } else if (shape === 'Tube') {
    const rOut = 0.5 * (sx + sz);
    const rIn = rOut * clamp(part.innerRadiusRatio || 0.65, 0.15, 0.92);
    const rMid = 0.5 * (rOut + rIn);
    const seg = 12;
    for (const y of [-sy, 0, sy]) {
      for (let i = 0; i < seg; i += 1) {
        const a = (i / seg) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        localPts.push([rOut * ca, y, rOut * sa]);
        localPts.push([rMid * ca, y, rMid * sa]);
        localPts.push([rIn * ca, y, rIn * sa]);
      }
    }
  } else if (shape === 'Cylinder' || shape === 'Gear') {
    const r = 0.5 * (sx + sz);
    const seg = 12;
    localPts.push([0, 0, 0], [0, -sy, 0], [0, sy, 0]);
    for (const y of [-sy, 0, sy]) {
      for (let i = 0; i < seg; i += 1) {
        const a = (i / seg) * Math.PI * 2;
        localPts.push([r * Math.cos(a), y, r * Math.sin(a)]);
      }
    }
  } else if (shape === 'Cone') {
    const r = 0.5 * (sx + sz);
    const seg = 12;
    localPts.push([0, sy, 0], [0, -sy, 0], [0, 0, 0]);
    for (let i = 0; i < seg; i += 1) {
      const a = (i / seg) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      localPts.push([r * ca, -sy, r * sa], [0.5 * r * ca, 0, 0.5 * r * sa]);
    }
  } else if (shape === 'Torus') {
    const rOut = 0.5 * (sx + sz);
    const R = labScale ? Math.max(0.02, rOut * 0.72) : Math.max(WORKSHOP_MIN_HALF_EXTENT_M, rOut * 0.72);
    const rMin = labScale ? Math.max(0.012, Math.min(sy, rOut * 0.28)) : Math.max(WORKSHOP_MIN_HALF_EXTENT_M, Math.min(sy, rOut * 0.28));
    const seg = 16;
    for (let i = 0; i < seg; i += 1) {
      const a = (i / seg) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      localPts.push(
        [R * ca, 0, R * sa],
        [(R + rMin) * ca, 0, (R + rMin) * sa],
        [(R - rMin) * ca, 0, (R - rMin) * sa],
        [R * ca, rMin, R * sa],
        [R * ca, -rMin, R * sa]
      );
    }
  } else {
    // Box or twisted Blade: corners + edge midpoints + face centers + centroid
    for (const ax of [-1, 0, 1]) {
      for (const ay of [-1, 0, 1]) {
        for (const az of [-1, 0, 1]) {
          let lx = ax * sx, ly = ay * sy, lz = az * sz;
          if (shape === 'Blade') {
            const tx = lx * BLADE_FWD_COS - lz * BLADE_FWD_SIN;
            const tz = lx * BLADE_FWD_SIN + lz * BLADE_FWD_COS;
            lx = tx; lz = tz;
          }
          localPts.push([lx, ly, lz]);
        }
      }
    }
  }

  let minX = Infinity, minY = Infinity, minZ = Infinity;
  let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
  const worldPts = new Array(localPts.length);
  for (let i = 0; i < localPts.length; i += 1) {
    const r = quatRotateVec(q, localPts[i]);
    const wx = r[0] + pos[0];
    const wy = r[1] + pos[1];
    const wz = r[2] + pos[2];
    worldPts[i] = [wx, wy, wz];
    if (wx < minX) minX = wx; if (wx > maxX) maxX = wx;
    if (wy < minY) minY = wy; if (wy > maxY) maxY = wy;
    if (wz < minZ) minZ = wz; if (wz > maxZ) maxZ = wz;
  }
  return {
    part,
    pos,
    invQ,
    customSdfCache,
    worldPts,
    min: [minX, minY, minZ],
    max: [maxX, maxY, maxZ]
  };
}

function worldSdfOfProbe(probe, wp) {
  const rel = [wp[0] - probe.pos[0], wp[1] - probe.pos[1], wp[2] - probe.pos[2]];
  return primitiveLocalSignedDistance(probe.part, quatRotateVec(probe.invQ, rel), probe.customSdfCache);
}

export function primitivesPhysicallyTouch(partA, partB, tol = WELD_CONTACT_TOL_M, probeA = null, probeB = null) {
  const a = probeA || buildPartContactProbe(partA);
  const b = probeB || buildPartContactProbe(partB);
  const dx = Math.max(0, a.min[0] - b.max[0], b.min[0] - a.max[0]);
  const dy = Math.max(0, a.min[1] - b.max[1], b.min[1] - a.max[1]);
  const dz = Math.max(0, a.min[2] - b.max[2], b.min[2] - a.max[2]);
  if (dx * dx + dy * dy + dz * dz > tol * tol) return false;

  for (let i = 0; i < a.worldPts.length; i += 1) {
    if (worldSdfOfProbe(b, a.worldPts[i]) <= tol) return true;
  }
  for (let i = 0; i < b.worldPts.length; i += 1) {
    if (worldSdfOfProbe(a, b.worldPts[i]) <= tol) return true;
  }

  // Overlap-box interior probe (catches crossed beams/solids whose vertices all lie outside the other solid!)
  const halfTol = 0.5 * tol;
  const ox0 = Math.max(a.min[0], b.min[0]) - halfTol;
  const ox1 = Math.min(a.max[0], b.max[0]) + halfTol;
  const oy0 = Math.max(a.min[1], b.min[1]) - halfTol;
  const oy1 = Math.min(a.max[1], b.max[1]) + halfTol;
  const oz0 = Math.max(a.min[2], b.min[2]) - halfTol;
  const oz1 = Math.min(a.max[2], b.max[2]) + halfTol;
  if (ox0 <= ox1 && oy0 <= oy1 && oz0 <= oz1) {
    for (let ix = 0; ix < 3; ix += 1) {
      const x = ox0 + (ox1 - ox0) * (ix * 0.5);
      for (let iy = 0; iy < 3; iy += 1) {
        const y = oy0 + (oy1 - oy0) * (iy * 0.5);
        for (let iz = 0; iz < 3; iz += 1) {
          const z = oz0 + (oz1 - oz0) * (iz * 0.5);
          const pt = [x, y, z];
          if (worldSdfOfProbe(a, pt) <= halfTol && worldSdfOfProbe(b, pt) <= halfTol) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

/**
 * Partition parts into physically valid rigid-body weld groups:
 * Any `weldGroupId` whose parts do NOT form a single physically touching 3D component
 * (within `tol`) is automatically split into independent connected rigid bodies!
 */
export function partitionPhysicalWeldGroups(partsIn = [], tol = WELD_CONTACT_TOL_M) {
  const parts = Array.isArray(partsIn) ? partsIn : [];
  const probes = parts.map((p) => buildPartContactProbe(normalizeWorkshopPrimitive(p)));
  const weldBuckets = new Map();
  const orderedEntries = [];

  for (let i = 0; i < parts.length; i += 1) {
    const p = probes[i].part;
    if (p.weldGroupId) {
      let bucket = weldBuckets.get(p.weldGroupId);
      if (!bucket) {
        bucket = { weldGroupId: p.weldGroupId, partIndices: [] };
        weldBuckets.set(p.weldGroupId, bucket);
        orderedEntries.push({ kind: 'weld', bucket });
      }
      bucket.partIndices.push(i);
    } else {
      orderedEntries.push({ kind: 'single', partIndex: i, key: p.id });
    }
  }

  const groups = [];
  const disconnectedWeldSplits = [];

  for (const entry of orderedEntries) {
    if (entry.kind === 'single') {
      groups.push({ key: entry.key, weldGroupId: null, partIndices: [entry.partIndex] });
      continue;
    }
    const { weldGroupId, partIndices } = entry.bucket;
    if (partIndices.length <= 1) {
      groups.push({ key: weldGroupId, weldGroupId, partIndices: [...partIndices] });
      continue;
    }
    // BFS connected components strictly over physically touching 3D surfaces
    const visited = new Uint8Array(partIndices.length);
    const comps = [];
    for (let s = 0; s < partIndices.length; s += 1) {
      if (visited[s]) continue;
      visited[s] = 1;
      const queue = [s];
      const comp = [];
      while (queue.length > 0) {
        const cur = queue.shift();
        const ia = partIndices[cur];
        comp.push(ia);
        for (let nxt = 0; nxt < partIndices.length; nxt += 1) {
          if (visited[nxt]) continue;
          const ib = partIndices[nxt];
          let pairTol = tol;
          if (tol === WELD_CONTACT_TOL_M) {
            const sa = Math.max(probes[ia].part.scale[0], probes[ia].part.scale[1], probes[ia].part.scale[2]);
            const sb = Math.max(probes[ib].part.scale[0], probes[ib].part.scale[1], probes[ib].part.scale[2]);
            const pairScale = Math.min(sa, sb);
            if (pairScale < 0.005 || pairScale > 6.0) {
              pairTol = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, pairScale * 0.015);
            }
          }
          if (primitivesPhysicallyTouch(probes[ia].part, probes[ib].part, pairTol, probes[ia], probes[ib])) {
            visited[nxt] = 1;
            queue.push(nxt);
          }
        }
      }
      comps.push(comp);
    }
    if (comps.length === 1) {
      groups.push({ key: weldGroupId, weldGroupId, partIndices: comps[0] });
    } else {
      disconnectedWeldSplits.push({
        weldGroupId,
        componentCount: comps.length,
        components: comps.map((c) => c.map((idx) => probes[idx].part.id))
      });
      for (let ci = 0; ci < comps.length; ci += 1) {
        groups.push({
          key: `${weldGroupId}#${ci}`,
          weldGroupId,
          partIndices: comps[ci]
        });
      }
    }
  }

  return { groups, disconnectedWeldSplits, probes };
}

function partDyadicScaleLevel(part) {
  const maxExt = Math.max(
    WORKSHOP_MIN_HALF_EXTENT_M,
    Math.abs(part.scale?.[0] || 0),
    Math.abs(part.scale?.[1] || 0),
    Math.abs(part.scale?.[2] || 0)
  );
  // Anchor lab-scale parts (~0.14 m half-extent) cleanly at L = 0
  return Math.max(
    SCHROEDER_DYADIC_SCALE_GLOBAL_MIN_LEVEL,
    Math.min(SCHROEDER_DYADIC_SCALE_GLOBAL_MAX_LEVEL, Math.round(Math.log2(maxExt / 0.14)))
  );
}

function scaleCustomMeshCoords(mesh, invScale) {
  if (!mesh || invScale === 1.0) return mesh;
  return {
    ...mesh,
    verts: mesh.verts.map((v) => [v[0] * invScale, v[1] * invScale, v[2] * invScale]),
    virtualMirrorPlane: mesh.virtualMirrorPlane
      ? { normal: [...mesh.virtualMirrorPlane.normal], d: mesh.virtualMirrorPlane.d * invScale }
      : null
  };
}

/**
 * Resolve the canonical 40-OOM Schroeder Scale Atlas & Buckingham-Pi chart for an assembly.
 * Guarantees 100% bit-exact identity (`globalBaseLevel = 0`, `chartScaleM = 1`, `chartOriginM = [0,0,0]`,
 * `timeScaleS = 1`) for all standard meter-scale lab assemblies, while rebasing arbitrary
 * `1e-15 m .. 1e25 m` assemblies cleanly into O(1) GPU chart space!
 */
export function resolveWorkshopScaleChart(assembly) {
  const parts = Array.isArray(assembly?.parts) ? assembly.parts : [];
  const explicitWorkingScaleM = (assembly?.workingScaleM != null && Number.isFinite(assembly.workingScaleM) && assembly.workingScaleM > 0)
    ? clampWorkshopScaleM(assembly.workingScaleM)
    : null;

  let allLabExtent = true;
  let allNearOrigin = true;
  let allMeterRange = true;
  let hasLabCorePart = false;
  let minPartLevel = Infinity;
  let maxPartLevel = -Infinity;
  const partLevels = new Array(parts.length);

  for (let i = 0; i < parts.length; i += 1) {
    const p = parts[i];
    const maxExt = Math.max(
      WORKSHOP_MIN_HALF_EXTENT_M,
      Math.abs(p.scale?.[0] || 0),
      Math.abs(p.scale?.[1] || 0),
      Math.abs(p.scale?.[2] || 0)
    );
    if (maxExt < 0.005 || maxExt > 6.0) allLabExtent = false;
    const maxPos = Math.max(Math.abs(p.pos?.[0] || 0), Math.abs(p.pos?.[1] || 0), Math.abs(p.pos?.[2] || 0));
    if (maxPos > 24.0 || (p.pos?.[1] || 0) < -0.5) allNearOrigin = false;
    const meterMaxExt = p.isStatic ? 2000.0 : 96.0;
    if (maxExt < 0.005 || maxExt > meterMaxExt || maxPos > 12000.0 || (p.pos?.[1] || 0) < -0.5) allMeterRange = false;
    const lv = partDyadicScaleLevel(p);
    partLevels[i] = lv;
    if (lv >= -2 && lv <= 2 && maxPos <= 12000.0) hasLabCorePart = true;
    if (lv < minPartLevel) minPartLevel = lv;
    if (lv > maxPartLevel) maxPartLevel = lv;
  }

  const explicitIsLab = explicitWorkingScaleM === null || (explicitWorkingScaleM >= 0.1 && explicitWorkingScaleM <= 10.0);
  // Star Spec Camera-Invariance: when physical parts exist, the simulation's Schroeder chart
  // MUST anchor strictly to the physical parts, NEVER to camera zoom (`workingScaleM`)!
  // Preserve bit-exact L=0 identity chart both for standard lab benches AND for wide meter-scale
  // test ranges (e.g. a lab-scale core surrounded by real-scale buildings/vehicles out to <= 5 km,
  // where f32 precision at 2 km is 0.24 mm << g_hat = 2.0 mm!).
  const isIdentityChart = parts.length > 0
    ? ((allLabExtent && allNearOrigin) || (allMeterRange && hasLabCorePart))
    : explicitIsLab;

  let globalBaseLevel = 0;
  if (!isIdentityChart) {
    if (parts.length > 0) {
      const sorted = [...partLevels].sort((a, b) => a - b);
      globalBaseLevel = sorted[Math.floor(sorted.length / 2)];
    } else if (explicitWorkingScaleM !== null) {
      globalBaseLevel = Math.max(
        SCHROEDER_DYADIC_SCALE_GLOBAL_MIN_LEVEL,
        Math.min(SCHROEDER_DYADIC_SCALE_GLOBAL_MAX_LEVEL, Math.round(Math.log2(explicitWorkingScaleM)))
      );
    }
  }

  const chartScaleM = globalBaseLevel === 0 ? 1.0 : Math.pow(2, globalBaseLevel);
  const timeScaleS = globalBaseLevel === 0
    ? 1.0
    : (chartScaleM <= 1.0 ? Math.sqrt(chartScaleM) : Math.min(Math.sqrt(chartScaleM), 1e8));
  const velocityScaleMS = chartScaleM / timeScaleS;
  const massScaleKg = chartScaleM * chartScaleM * chartScaleM;
  const energyScaleJ = massScaleKg * velocityScaleMS * velocityScaleMS;

  // Compute floating chart origin in exact f64 SI meters over parts inside the active 16-level window
  let chartOriginM = [0, 0, 0];
  if (!isIdentityChart && parts.length > 0) {
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;
    let inWinCount = 0;
    for (let i = 0; i < parts.length; i += 1) {
      if (Math.abs(partLevels[i] - globalBaseLevel) > WORKSHOP_ACTIVE_CHART_HALF_WINDOW_LEVELS) continue;
      const p = parts[i];
      const r = Math.hypot(p.scale[0], p.scale[1], p.scale[2]);
      minX = Math.min(minX, p.pos[0] - r); maxX = Math.max(maxX, p.pos[0] + r);
      minY = Math.min(minY, p.pos[1] - r); maxY = Math.max(maxY, p.pos[1] + r);
      minZ = Math.min(minZ, p.pos[2] - r); maxZ = Math.max(maxZ, p.pos[2] + r);
      inWinCount += 1;
    }
    if (inWinCount === 0) {
      const p0 = parts[0];
      minX = maxX = p0.pos[0];
      minY = maxY = p0.pos[1];
      minZ = maxZ = p0.pos[2];
    }
    const midX = 0.5 * (minX + maxX);
    const midZ = 0.5 * (minZ + maxZ);
    const keepGroundOrigin = (minY >= -2.0 * chartScaleM && maxY <= 32.0 * chartScaleM);
    const originY = keepGroundOrigin ? 0.0 : Math.floor(minY / chartScaleM) * chartScaleM;
    chartOriginM = [midX, originY, midZ];
  }

  // Register EVERY part's dyadic scale level across the 40-OOM canonical SchroederScaleAtlas!
  // Each chart spans up to 16 contiguous dyadic levels (matching WORKSHOP_ACTIVE_CHART_HALF_WINDOW_LEVELS);
  // wider spans automatically compose sparse linked charts across L in [-64, +96].
  const rootMinOff = Math.max(-7, SCHROEDER_DYADIC_SCALE_GLOBAL_MIN_LEVEL - globalBaseLevel);
  const rootMaxOff = Math.min(8, rootMinOff + 15, SCHROEDER_DYADIC_SCALE_GLOBAL_MAX_LEVEL - globalBaseLevel);
  const atlasRuntime = createDynamicSchroederScaleAtlasRuntime({
    referenceSpacingM: 0.14,
    rootGlobalBaseLevel: globalBaseLevel,
    rootLocalMinLevel: rootMinOff,
    rootLocalMaxLevel: Math.max(rootMinOff, rootMaxOff),
    maxActiveCharts: 64,
    minIdleEpochsBeforeRetire: 16
  });
  const chartOccupancy = new Map();
  const partChartIds = new Array(parts.length);
  for (let i = 0; i < parts.length; i += 1) {
    const lv = partLevels[i];
    const ensured = atlasRuntime.ensureChartForScaleLevel({
      targetGlobalLevel: lv,
      localSpanLevels: 16,
      label: `workshop-L${lv}`
    });
    partChartIds[i] = ensured.chartId;
    chartOccupancy.set(ensured.chartId, (chartOccupancy.get(ensured.chartId) || 0) + 1);
  }
  if (parts.length === 0) {
    atlasRuntime.setChartOccupancy(0, 1);
  } else {
    for (const [cid, count] of chartOccupancy.entries()) {
      atlasRuntime.setChartOccupancy(cid, count);
    }
  }
  const scaleAtlas = atlasRuntime.snapshotAtlas();
  const packedScaleCharts = packSchroederScaleAtlasChartTable(scaleAtlas);

  const oxDf = splitFloat64ToDoubleFloat(chartOriginM[0]);
  const oyDf = splitFloat64ToDoubleFloat(chartOriginM[1]);
  const ozDf = splitFloat64ToDoubleFloat(chartOriginM[2]);
  const minLvOut = Number.isFinite(minPartLevel) ? minPartLevel : globalBaseLevel;
  const maxLvOut = Number.isFinite(maxPartLevel) ? maxPartLevel : globalBaseLevel;
  const spanOom = Math.max(0, (maxLvOut - minLvOut) * Math.LOG10E * Math.LN2);

  // Dimensionless universal Newtonian self-gravity G_chart = G_SI * T0^2 (strictly 0 at lab L=0 for bit-exact regression parity!)
  const selfGravityGChart = globalBaseLevel >= 10
    ? (WORKSHOP_NEWTON_G_SI * timeScaleS * timeScaleS)
    : 0.0;
  const floorYChart = (0.0 - chartOriginM[1]) / chartScaleM;

  return {
    globalBaseLevel,
    chartScaleM,
    chartOriginM,
    chartOriginHi: [oxDf[0], oyDf[0], ozDf[0]],
    chartOriginLo: [oxDf[1], oyDf[1], ozDf[1]],
    timeScaleS,
    velocityScaleMS,
    massScaleKg,
    energyScaleJ,
    selfGravityGChart,
    floorYChart,
    isIdentityChart,
    minPartLevel: minLvOut,
    maxPartLevel: maxLvOut,
    spanOrdersOfMagnitude: Number(spanOom.toFixed(2)),
    activeChartCount: scaleAtlas.chartCount,
    partLevels,
    partChartIds,
    scaleAtlas,
    packedScaleCharts
  };
}

/**
 * Extract surrounding solid primitives as live Stefan-Boltzmann thermal radiation emitters
 * and Biot-Savart / Curie-gated permanent magnet external EM drives for ICF targets.
 * Shared identically by `compileWorkshopAssembly` (t = 0) and `workshopMultiphysicsGpu` (live updates).
 */
export function extractIcfEmittersAndEmFromParts(parts = [], materialBank = null, comSiM = [0, 0, 0], {
  excludeOrigIndices = null,
  liveBodiesByOrigIdx = null
} = {}) {
  const emittersSi = [];
  const MU0_ICF = 4.0 * Math.PI * 1e-7;
  let bxExt = 0; let byExt = 0; let bzExt = 0;
  let pinchCurrentA = 0;
  let axSumX = 0; let axSumY = 0; let axSumZ = 0;

  for (let i = 0; i < parts.length; i += 1) {
    if (excludeOrigIndices && excludeOrigIndices.has(i)) continue;
    const origPart = parts[i];
    if (!origPart) continue;
    const live = liveBodiesByOrigIdx ? liveBodiesByOrigIdx.get(i) : null;
    const isHotRadiativePlasma = Boolean(live && Number(live.tempK) >= 1.0e5);
    if (live && (live.outsideActiveChart || (!isHotRadiativePlasma && Number.isFinite(live.intactFrac) && live.intactFrac < 0.05))) continue;

    const mKey = formatWorkshopMaterialKey(origPart.material, origPart.isotope, origPart.polytopeId || null);
    const mat = materialBank?.materials ? (materialBank.materials[materialBank.keyToIndex.get(mKey) ?? 0]) : null;
    const pos = live?.pos || origPart.pos || [0, 0, 0];
    const q = live?.quat || eulerDegToQuat(origPart.rotDeg || [0, 0, 0]);
    const sc = origPart.scale || [0.001, 0.001, 0.001];
    const sx = Math.abs(sc[0] || 0);
    const sy = Math.abs(sc[1] || 0);
    const sz = Math.abs(sc[2] || 0);
    let areaM2 = 8.0 * (sx * sy + sy * sz + sz * sx);
    if (origPart.shape === 'Sphere') {
      const r = (sx + sy + sz) / 3;
      areaM2 = 4.0 * Math.PI * r * r;
    } else if (origPart.shape === 'Cylinder' || origPart.shape === 'Gear') {
      const r = 0.5 * (sx + sz);
      areaM2 = 2.0 * Math.PI * r * r + 4.0 * Math.PI * r * sy;
    } else if (origPart.shape === 'Tube') {
      const rOut = 0.5 * (sx + sz);
      const rIn = rOut * clamp(origPart.innerRadiusRatio || 0.65, 0.15, 0.92);
      areaM2 = 4.0 * Math.PI * (rOut + rIn) * sy + 2.0 * Math.PI * Math.max(0, rOut * rOut - rIn * rIn);
    } else if (origPart.shape === 'Torus') {
      const rOut = 0.5 * (sx + sz);
      const rMaj = rOut * 0.72;
      const rMin = Math.min(sy, rOut * 0.28);
      areaM2 = 4.0 * Math.PI * Math.PI * rMaj * rMin;
    }
    const f0Avg = mat?.f0Rgb ? (mat.f0Rgb[0] + mat.f0Rgb[1] + mat.f0Rgb[2]) / 3.0 : 0.2;
    const tempK = Math.max(4.0, Number(live?.tempK ?? origPart.tempK) || 300.0);
    const baseEps = clamp(1.0 - f0Avg * 0.75, 0.22, 0.96);
    const emissivity = tempK >= 5.0e4 ? Math.max(0.85, baseEps) : baseEps;
    const totalAreaM2 = Math.max(1e-12, areaM2);
    if (origPart.shape === 'Tube' || origPart.shape === 'Torus') {
      const rOut = 0.5 * (sx + sz);
      const rIn = origPart.shape === 'Torus'
        ? Math.max(0, rOut * 0.44)
        : rOut * clamp(origPart.innerRadiusRatio || 0.65, 0.15, 0.92);
      const rMid = 0.5 * (rOut + rIn);
      const segArea = totalAreaM2 * 0.25;
      const segRad = Math.max(1e-6, Math.hypot(Math.max(1e-6, rOut - rIn) * 0.5, sy) * 0.8);
      const offsets = [[rMid, 0, 0], [-rMid, 0, 0], [0, 0, rMid], [0, 0, -rMid]];
      for (let oi = 0; oi < offsets.length; oi += 1) {
        const rotOff = quatRotateVec(q, offsets[oi]);
        emittersSi.push(Object.freeze({
          origPartIndex: i,
          posSi: Object.freeze([pos[0] + rotOff[0], pos[1] + rotOff[1], pos[2] + rotOff[2]]),
          radiusM: segRad,
          areaM2: segArea,
          tempK,
          emissivity
        }));
      }
    } else {
      emittersSi.push(Object.freeze({
        origPartIndex: i,
        posSi: Object.freeze([pos[0], pos[1], pos[2]]),
        radiusM: Math.max(1e-6, Math.hypot(sx, sy, sz) * 0.6),
        areaM2: totalAreaM2,
        tempK,
        emissivity
      }));
    }

    const drx = comSiM[0] - (Number(pos[0]) || 0);
    const dry = comSiM[1] - (Number(pos[1]) || 0);
    const drz = comSiM[2] - (Number(pos[2]) || 0);
    const dist = Math.hypot(drx, dry, drz);

    const iRaw = Number(origPart.coilCurrentA) || 0;
    if (Math.abs(iRaw) > 1.0 && (mat?.sigmaSPerM || 0) > 1.0) {
      const tcSc = Number(mat?.tcScK) || 0;
      const coilAlive = tcSc > 1.0 ? (tempK < tcSc ? 1.0 : 0.02) : 1.0;
      const iEff = iRaw * coilAlive;
      const axis = quatRotateVec(q, [0, 1, 0]);
      const rOut = Math.max(1e-6, 0.5 * (sx + sz));
      const rIn = origPart.shape === 'Torus'
        ? rOut * 0.44
        : (origPart.shape === 'Tube' ? rOut * clamp(origPart.innerRadiusRatio || 0.65, 0.15, 0.92) : 0.0);
      const rLoop = Math.max(1e-6, (origPart.shape === 'Tube' || origPart.shape === 'Torus') ? 0.5 * (rOut + rIn) : rOut);
      const zAx = drx * axis[0] + dry * axis[1] + drz * axis[2];
      const rPerp2 = Math.max(0.0, dist * dist - zAx * zAx);
      const denom = Math.pow(rLoop * rLoop + zAx * zAx + 0.5 * rPerp2, 1.5);
      const bLoop = (MU0_ICF * iEff * rLoop * rLoop) / Math.max(1e-24, 2.0 * denom);
      bxExt += axis[0] * bLoop;
      byExt += axis[1] * bLoop;
      bzExt += axis[2] * bLoop;
      const geomCoupling = rLoop / Math.max(rLoop, Math.hypot(rLoop, dist));
      const iCoupled = Math.abs(iEff) * geomCoupling;
      pinchCurrentA += iCoupled;
      axSumX += axis[0] * iCoupled;
      axSumY += axis[1] * iCoupled;
      axSumZ += axis[2] * iCoupled;
    }

    const magLocal = Array.isArray(origPart.magnetizationT) ? origPart.magnetizationT : [0, 0, 0];
    const magLen = Math.hypot(magLocal[0] || 0, magLocal[1] || 0, magLocal[2] || 0);
    if (magLen > 1e-4 && (mat?.mSatT || 0) > 0.05) {
      const tcMag = Number(mat?.curieTK) || 0;
      if (tcMag > 1.0 && tempK < tcMag) {
        const curieFac = Math.sqrt(Math.max(0.0, 1.0 - (tempK / tcMag) * (tempK / tcMag)));
        const scaleM = Math.min(1.0, (mat.mSatT || 1.0) / magLen) * curieFac;
        const mWorld = quatRotateVec(q, [magLocal[0] * scaleM, magLocal[1] * scaleM, magLocal[2] * scaleM]);
        const rMag = Math.max(1e-6, Math.hypot(sx, sy, sz));
        if (dist <= rMag * 1.15) {
          bxExt += 0.667 * mWorld[0];
          byExt += 0.667 * mWorld[1];
          bzExt += 0.667 * mWorld[2];
        } else {
          const volM = Math.max(1e-18, 8.0 * sx * sy * sz);
          const rEff = Math.max(rMag, dist);
          const rxH = drx / rEff; const ryH = dry / rEff; const rzH = drz / rEff;
          const mDotR = mWorld[0] * rxH + mWorld[1] * ryH + mWorld[2] * rzH;
          const fac = volM / (4.0 * Math.PI * rEff * rEff * rEff);
          bxExt += fac * (3.0 * mDotR * rxH - mWorld[0]);
          byExt += fac * (3.0 * mDotR * ryH - mWorld[1]);
          bzExt += fac * (3.0 * mDotR * rzH - mWorld[2]);
        }
      }
    }
  }

  let maxEmitterTempK = 0;
  for (let ei = 0; ei < emittersSi.length; ei += 1) {
    if (emittersSi[ei].tempK > maxEmitterTempK) maxEmitterTempK = emittersSi[ei].tempK;
  }
  const bExtMag = Math.hypot(bxExt, byExt, bzExt);
  const axLen = Math.hypot(axSumX, axSumY, axSumZ);
  const pinchAxis = axLen > 1e-6
    ? [axSumX / axLen, axSumY / axLen, axSumZ / axLen]
    : (bExtMag > 1e-6 ? [bxExt / bExtMag, byExt / bExtMag, bzExt / bExtMag] : [0, 1, 0]);
  const hasExternalEm = bExtMag >= 0.05 || pinchCurrentA >= 1.0e4;
  const externalEm = Object.freeze({
    bExtT: Object.freeze([
      clamp(bxExt, -2000.0, 2000.0),
      clamp(byExt, -2000.0, 2000.0),
      clamp(bzExt, -2000.0, 2000.0)
    ]),
    bExtMagT: clamp(bExtMag, 0.0, 2000.0),
    pinchCurrentA: clamp(pinchCurrentA, 0.0, 5.0e7),
    pinchAxis: Object.freeze(pinchAxis),
    hasExternalEm
  });
  return { emittersSi, maxEmitterTempK, externalEm };
}

/**
 * Compile a pure-material Workshop Assembly into GPU-ready rigid bodies (`WorkshopBody[]`),
 * sub-primitive geometries (`WorkshopSubPrim[]`), Gate 1-2 material LUT, canonical 40-OOM
 * `SchroederScaleAtlas` chart plan, and dynamic ActiveGrid3D domain + active law flags!
 */
export function compileWorkshopAssembly(assemblyIn, {
  gridDims = [24, 18, 24],
  domainPaddingM = 0.55
} = {}) {
  const assembly = normalizeWorkshopAssembly(assemblyIn);
  const env = resolveWorkshopEnvironmentSettings(assembly);
  const matKeys = assembly.parts.map((p) => formatWorkshopMaterialKey(p.material, p.isotope, p.polytopeId || null));
  const materialBank = buildWorkshopMaterialGpuBank(matKeys);
  const scaleChartInfo = resolveWorkshopScaleChart(assembly);
  const {
    globalBaseLevel,
    chartScaleM,
    chartOriginM,
    timeScaleS,
    isIdentityChart,
    partLevels,
    partChartIds,
    scaleAtlas,
    packedScaleCharts
  } = scaleChartInfo;
  const invChartScale = 1.0 / chartScaleM;
  const velToChart = timeScaleS / chartScaleM;

  // Separate deformable/fracturable/meltable MLS-MPM continuum parts and self-gravitating
  // astrophysical gas-cloud parts from rigid SE(3) parts (zero mass duplication!)
  // Rebase into chart-normalized coordinates (exact bit-for-bit identity when isIdentityChart === true!)
  const rigidParts = [];
  const rigidMeta = [];
  const continuumParts = [];
  const selfGravitatingHydroParts = [];
  const icfHydroParts = [];
  const icfCandidateParts = [];
  for (let i = 0; i < assembly.parts.length; i += 1) {
    const pSi = assembly.parts[i];
    const partLv = partLevels[i];
    const outsideActiveChart = !isIdentityChart
      && Math.abs(partLv - globalBaseLevel) > WORKSHOP_ACTIVE_CHART_HALF_WINDOW_LEVELS;
    const mKeySi = formatWorkshopMaterialKey(pSi.material, pSi.isotope, pSi.polytopeId || null);
    const matIdxSi = materialBank.keyToIndex.get(mKeySi) ?? 0;
    const matSi = materialBank.materials[matIdxSi];
    const gasPhys = computePartGasCloudJeansPhysics(pSi, matSi, env);

    if (gasPhys.isSelfGravitatingGasCloud && !outsideActiveChart) {
      selfGravitatingHydroParts.push({
        ...pSi,
        origPartIndex: i,
        shapeId: WORKSHOP_SHAPE_IDS[pSi.shape] ?? 2,
        matIdx: matIdxSi,
        scaleLevel: partLv,
        chartId: partChartIds[i],
        densityKgM3: gasPhys.densityKgM3,
        massKg: gasPhys.massKg,
        massSolar: gasPhys.massSolar,
        jeansMassKg: gasPhys.jeansMassKg,
        jeansMassSolar: gasPhys.jeansMassSolar,
        jeansSupercritical: gasPhys.jeansSupercritical,
        freeFallTimeS: gasPhys.freeFallTimeS,
        rEffM: gasPhys.rEffM,
        boundRSi: gasPhys.boundRSi,
        xH: gasPhys.xH,
        xHe: gasPhys.xHe,
        xZ: gasPhys.xZ
      });
      continue;
    }

    const icfPhys = computePartIcfTargetPhysics(pSi, matSi, assembly.parts, env);
    if (icfPhys.isIcfTarget && !outsideActiveChart) {
      icfHydroParts.push({
        ...pSi,
        origPartIndex: i,
        shapeId: WORKSHOP_SHAPE_IDS[pSi.shape] ?? 2,
        matIdx: matIdxSi,
        scaleLevel: partLv,
        chartId: partChartIds[i],
        densityKgM3: icfPhys.rho0KgM3,
        massKg: icfPhys.massKg,
        rEffM: icfPhys.rEffM,
        boundRSi: icfPhys.boundRSi,
        meanIonMassAmu: icfPhys.meanIonMassAmu,
        avgZ: icfPhys.avgZ,
        fD: icfPhys.fD,
        fT: icfPhys.fT,
        fHe3: icfPhys.fHe3,
        isFusionFuel: icfPhys.isFusionFuel,
        kappaXrayM2Kg: icfPhys.kappaXrayM2Kg
      });
      continue;
    }

    if (
      !outsideActiveChart
      && (pSi.shape === 'Sphere' || pSi.shape === 'Cylinder')
      && !pSi.isStatic
      && !pSi.weldGroupId
      && !gasPhys.isSelfGravitatingGasCloud
      && icfPhys.rEffM >= 1e-6
      && icfPhys.rEffM <= 0.05
      && (icfPhys.isFusionFuel || Boolean(pSi.continuum))
    ) {
      icfCandidateParts.push(Object.freeze({
        origPartIndex: i,
        matIdx: matIdxSi,
        pos: Object.freeze([...pSi.pos]),
        rEffM: icfPhys.rEffM,
        rho0KgM3: icfPhys.rho0KgM3,
        massKg: icfPhys.massKg,
        tempK: icfPhys.tempK,
        meanIonMassAmu: icfPhys.meanIonMassAmu,
        avgZ: icfPhys.avgZ,
        fD: icfPhys.fD,
        fT: icfPhys.fT,
        fHe3: icfPhys.fHe3,
        isFusionFuel: icfPhys.isFusionFuel,
        kappaXrayM2Kg: icfPhys.kappaXrayM2Kg
      }));
    }

    let pChart = pSi;
    if (!isIdentityChart) {
      const clampedScaleChart = outsideActiveChart
        ? [0.14, 0.14, 0.14]
        : [
          clamp(pSi.scale[0] * invChartScale, 1e-4, 2048.0),
          clamp(pSi.scale[1] * invChartScale, 1e-4, 2048.0),
          clamp(pSi.scale[2] * invChartScale, 1e-4, 2048.0)
        ];
      const relPos = outsideActiveChart
        ? [0, -1e5, 0]
        : [
          clamp((pSi.pos[0] - chartOriginM[0]) * invChartScale, -4096.0, 4096.0),
          clamp((pSi.pos[1] - chartOriginM[1]) * invChartScale, -4096.0, 4096.0),
          clamp((pSi.pos[2] - chartOriginM[2]) * invChartScale, -4096.0, 4096.0)
        ];
      pChart = {
        ...pSi,
        pos: relPos,
        scale: clampedScaleChart,
        customMesh: (!outsideActiveChart && pSi.customMesh) ? scaleCustomMeshCoords(pSi.customMesh, invChartScale) : null,
        isStatic: outsideActiveChart ? true : pSi.isStatic,
        initVel: outsideActiveChart ? [0, 0, 0] : [
          clamp(pSi.initVel[0] * velToChart, -5.0e6, 5.0e6),
          clamp(pSi.initVel[1] * velToChart, -5.0e6, 5.0e6),
          clamp(pSi.initVel[2] * velToChart, -5.0e6, 5.0e6)
        ],
        initAngVel: outsideActiveChart ? [0, 0, 0] : [
          clamp(pSi.initAngVel[0] * timeScaleS, -80.0, 80.0),
          clamp(pSi.initAngVel[1] * timeScaleS, -80.0, 80.0),
          clamp(pSi.initAngVel[2] * timeScaleS, -80.0, 80.0)
        ]
      };
    }

    if (pChart.continuum && !outsideActiveChart) {
      continuumParts.push({
        ...pChart,
        matIdx: matIdxSi
      });
    } else {
      rigidParts.push(pChart);
      rigidMeta.push({
        origPartIndex: i,
        posSi: [...pSi.pos],
        scaleSi: [...pSi.scale],
        scaleLevel: partLv,
        chartId: partChartIds[i],
        outsideActiveChart
      });
    }
  }

  // Enforce physical weld continuity on rigid parts: disconnected weld islands split into independent rigid bodies!
  const { groups, disconnectedWeldSplits } = partitionPhysicalWeldGroups(rigidParts, WELD_CONTACT_TOL_M);
  if (groups.length > MAX_WORKSHOP_BODIES) {
    throw new RangeError(`Assembly exceeds ${MAX_WORKSHOP_BODIES} rigid body limit (${groups.length} physical bodies)`);
  }

  const bodies = [];
  const subPrims = [];
  let minX = Infinity, minY = 0, minZ = Infinity;
  let partMinY = Infinity;
  let maxX = -Infinity, maxY = 1.6, maxZ = -Infinity;
  let srcMinX = Infinity, srcMinY = Infinity, srcMinZ = Infinity;
  let srcMaxX = -Infinity, srcMaxY = 1.6, srcMaxZ = -Infinity;

  for (let i = 0; i < continuumParts.length; i += 1) {
    const cp = continuumParts[i];
    const r = Math.hypot(cp.scale[0], cp.scale[1], cp.scale[2]);
    minX = Math.min(minX, cp.pos[0] - r);
    maxX = Math.max(maxX, cp.pos[0] + r);
    partMinY = Math.min(partMinY, cp.pos[1] - r);
    minY = Math.min(minY, Math.max(0, cp.pos[1] - r));
    maxY = Math.max(maxY, cp.pos[1] + r);
    minZ = Math.min(minZ, cp.pos[2] - r);
    maxZ = Math.max(maxZ, cp.pos[2] + r);
  }

  let hasFissile = false;
  let hasEmActive = false;
  let hasFluidActive = false;
  let hasPlasmaActive = false;
  let hasFuelAir = false;
  let hasH2o = false;
  let minCondTempK = Infinity;
  let maxCondTempK = -Infinity;

  for (let bIdx = 0; bIdx < groups.length; bIdx += 1) {
    const grp = groups[bIdx];
    const members = grp.partIndices.map((idx) => {
      const part = rigidParts[idx];
      const meta = rigidMeta[idx];
      const mKey = formatWorkshopMaterialKey(part.material, part.isotope, part.polytopeId || null);
      const matIdx = materialBank.keyToIndex.get(mKey) ?? 0;
      const mat = materialBank.materials[matIdx];
      const rhoEff = (part.densityKgM3 != null && part.densityKgM3 > 0) ? part.densityKgM3 : mat.rhoSolid;
      const geom = computePrimitiveVolumeAndInertia(part, rhoEff);
      const qWorld = eulerDegToQuat(part.rotDeg);
      return { partIndex: idx, origPartIndex: meta.origPartIndex, meta, part, matIdx, mat, geom, qWorld };
    });

    const outsideActiveChart = members.every((m) => m.meta.outsideActiveChart);
    const isStatic = outsideActiveChart || members.some((m) => m.part.isStatic);
    let totalMass = 0;
    let cx = 0, cy = 0, cz = 0;
    let avgTemp = 0;
    let vx = 0, vy = 0, vz = 0;
    let wx = 0, wy = 0, wz = 0;
    for (const m of members) {
      const comOff = m.geom.comLocal ? quatRotateVec(m.qWorld, m.geom.comLocal) : [0, 0, 0];
      m.posCm = [m.part.pos[0] + comOff[0], m.part.pos[1] + comOff[1], m.part.pos[2] + comOff[2]];
      totalMass += m.geom.mass;
      cx += m.geom.mass * m.posCm[0];
      cy += m.geom.mass * m.posCm[1];
      cz += m.geom.mass * m.posCm[2];
      avgTemp += m.geom.mass * m.part.tempK;
      vx += m.geom.mass * m.part.initVel[0];
      vy += m.geom.mass * m.part.initVel[1];
      vz += m.geom.mass * m.part.initVel[2];
      wx += m.geom.mass * m.part.initAngVel[0];
      wy += m.geom.mass * m.part.initAngVel[1];
      wz += m.geom.mass * m.part.initAngVel[2];
      // Activate physics laws strictly from active physical sources (dormant=0 passes on pure-mechanical Fe!)
      const magLen = Math.hypot(m.part.magnetizationT[0], m.part.magnetizationT[1], m.part.magnetizationT[2]);
      if (m.mat.nuclear.macroSigF2 > 1e-4 || m.mat.nuclear.macroSigF1 > 1e-4) hasFissile = true;
      if (m.mat.isElectrolyte || (m.mat.mSatT > 0.05 && magLen > 1e-4) || Math.abs(m.part.coilCurrentA) > 1.0) hasEmActive = true;
      if (!m.mat.isElectrolyte && m.mat.sigmaSPerM > 10.0) {
        if (m.part.tempK < minCondTempK) minCondTempK = m.part.tempK;
        if (m.part.tempK > maxCondTempK) maxCondTempK = m.part.tempK;
      }
      if (m.part.cavityFill === 'h2o') { hasFluidActive = true; hasH2o = true; }
      if (m.part.cavityFill === 'fuel_air') { hasFluidActive = true; hasFuelAir = true; }
      if (m.part.cavityFill === 'dt_plasma') { hasEmActive = true; hasPlasmaActive = true; }
    }
    const invM = totalMass > 0 ? (1 / totalMass) : 0;
    cx *= invM; cy *= invM; cz *= invM;
    avgTemp *= invM;
    vx *= invM; vy *= invM; vz *= invM;
    wx *= invM; wy *= invM; wz *= invM;

    // Exact 3x3 Steiner parallel-axis inertia tensor in world frame (using true Cone/CustomMesh COM & full 3x3 tensor!)
    const BLADE_TWIST_QUAT = [0, Math.sin(-0.225), 0, Math.cos(-0.225)];
    const Iworld = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    let hasFullTensor = false;
    for (const m of members) {
      const qInert = m.part.shape === 'Blade' ? quatNorm(quatMul(m.qWorld, BLADE_TWIST_QUAT)) : m.qWorld;
      m.qInertia = qInert;
      const R = quatToMat3(qInert);
      if (m.geom.inertiaTensor3x3) {
        hasFullTensor = true;
        const Il = m.geom.inertiaTensor3x3;
        // Exact R * I_local * R^T for asymmetric closed-manifold custom meshes
        const T = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (let r = 0; r < 3; r += 1) {
          for (let c = 0; c < 3; c += 1) {
            T[r * 3 + c] = R[r * 3 + 0] * Il[0 * 3 + c] + R[r * 3 + 1] * Il[1 * 3 + c] + R[r * 3 + 2] * Il[2 * 3 + c];
          }
        }
        for (let r = 0; r < 3; r += 1) {
          for (let c = 0; c < 3; c += 1) {
            Iworld[r * 3 + c] += T[r * 3 + 0] * R[c * 3 + 0] + T[r * 3 + 1] * R[c * 3 + 1] + T[r * 3 + 2] * R[c * 3 + 2];
          }
        }
      } else {
        const [ilx, ily, ilz] = m.geom.inertiaLocal;
        // R * diag(il) * R^T
        for (let r = 0; r < 3; r += 1) {
          for (let c = 0; c < 3; c += 1) {
            Iworld[r * 3 + c] +=
              R[r * 3 + 0] * ilx * R[c * 3 + 0]
              + R[r * 3 + 1] * ily * R[c * 3 + 1]
              + R[r * 3 + 2] * ilz * R[c * 3 + 2];
          }
        }
      }
      const dx = m.posCm[0] - cx;
      const dy = m.posCm[1] - cy;
      const dz = m.posCm[2] - cz;
      const d2 = dx * dx + dy * dy + dz * dz;
      Iworld[0] += m.geom.mass * (d2 - dx * dx);
      Iworld[1] += m.geom.mass * (-dx * dy);
      Iworld[2] += m.geom.mass * (-dx * dz);
      Iworld[3] += m.geom.mass * (-dy * dx);
      Iworld[4] += m.geom.mass * (d2 - dy * dy);
      Iworld[5] += m.geom.mass * (-dy * dz);
      Iworld[6] += m.geom.mass * (-dz * dx);
      Iworld[7] += m.geom.mass * (-dz * dy);
      Iworld[8] += m.geom.mass * (d2 - dz * dz);
    }

    const { diag: inertiaPrin, quat: bodyQuat } = (members.length === 1 && !hasFullTensor)
      ? { diag: members[0].geom.inertiaLocal, quat: members[0].qInertia }
      : jacobiSymmetric3x3(Iworld);
    const invBodyQuat = quatConj(bodyQuat);

    const subOff = subPrims.length;
    let boundR = 0.05;
    for (const m of members) {
      const dpWorld = [m.part.pos[0] - cx, m.part.pos[1] - cy, m.part.pos[2] - cz];
      const localPos = quatRotateVec(invBodyQuat, dpWorld);
      const localQuat = quatNorm(quatMul(invBodyQuat, m.qWorld));
      const rSub = Math.hypot(localPos[0], localPos[1], localPos[2]) + m.geom.boundR;
      if (rSub > boundR) boundR = rSub;

      if (!m.meta.outsideActiveChart) {
        minX = Math.min(minX, m.part.pos[0] - m.geom.boundR);
        maxX = Math.max(maxX, m.part.pos[0] + m.geom.boundR);
        partMinY = Math.min(partMinY, m.part.pos[1] - m.geom.boundR);
        maxY = Math.max(maxY, m.part.pos[1] + m.geom.boundR);
        minZ = Math.min(minZ, m.part.pos[2] - m.geom.boundR);
        maxZ = Math.max(maxZ, m.part.pos[2] + m.geom.boundR);
      }
      const mFuelInfo = deriveMaterialFusionFuelFractions(m.mat);
      const isNearbyFuel = Boolean(
        (mFuelInfo.isFusionFuel || mFuelInfo.isTritiumBreeder)
        && assembly.parts.some((other) => {
          if (!other || other === m.part) return false;
          const oMatKey = formatWorkshopMaterialKey(other.material, other.isotope, other.polytopeId || null);
          const oMat = materialBank.materials[materialBank.keyToIndex.get(oMatKey) ?? 0];
          const isEnergeticCore = Boolean(
            (oMat?.nuclear?.macroSigF1 || 0) > 1e-4
            || (oMat?.nuclear?.macroSigF2 || 0) > 1e-4
            || other.cavityFill === 'dt_plasma'
            || Math.abs(Number(other.coilCurrentA) || 0) > 1.0
            || Math.abs((Number(other.tempK) || 0) - env.ambientTempK) > 1000.0
          );
          if (!isEnergeticCore) return false;
          const pBase = Array.isArray(m.meta?.posSi) ? m.meta.posSi : m.part.pos;
          const dxF = (pBase[0] || 0) - (other.pos?.[0] || 0);
          const dyF = (pBase[1] || 0) - (other.pos?.[1] || 0);
          const dzF = (pBase[2] || 0) - (other.pos?.[2] || 0);
          return Math.hypot(dxF, dyF, dzF) <= 4.0 * chartScaleM;
        })
      );
      const isFieldSource = Boolean(
        !m.meta.outsideActiveChart && (
          m.mat.nuclear.macroSigF2 > 1e-4
          || m.mat.nuclear.macroSigF1 > 1e-4
          || m.part.cavityFill !== 'none'
          || m.mat.isElectrolyte
          || (m.mat.mSatT > 0.05 && Math.hypot(m.part.magnetizationT[0], m.part.magnetizationT[1], m.part.magnetizationT[2]) > 1e-4)
          || Math.abs(m.part.coilCurrentA) > 1.0
          || Math.abs(m.part.tempK - env.ambientTempK) > 25.0
          || isNearbyFuel
        )
      );
      if (isFieldSource) {
        srcMinX = Math.min(srcMinX, m.part.pos[0] - m.geom.boundR);
        srcMaxX = Math.max(srcMaxX, m.part.pos[0] + m.geom.boundR);
        srcMinY = Math.min(srcMinY, m.part.pos[1] - m.geom.boundR);
        srcMaxY = Math.max(srcMaxY, m.part.pos[1] + m.geom.boundR);
        srcMinZ = Math.min(srcMinZ, m.part.pos[2] - m.geom.boundR);
        srcMaxZ = Math.max(srcMaxZ, m.part.pos[2] + m.geom.boundR);
      }

      // Remanent magnetization physically capped by Gate 1 material mSatT (0 for non-ferromagnets!)
      const rawM = m.part.magnetizationT;
      const rawMLen = Math.hypot(rawM[0], rawM[1], rawM[2]);
      const magScale = m.mat.mSatT > 1e-4 && rawMLen > 1e-6
        ? Math.min(rawMLen, m.mat.mSatT) / rawMLen
        : 0.0;
      const magWorld = [rawM[0] * magScale, rawM[1] * magScale, rawM[2] * magScale];
      const magLocal = quatRotateVec(quatConj(m.qWorld), magWorld);

      subPrims.push({
        partIndex: m.partIndex,
        origPartIndex: m.origPartIndex,
        partId: m.part.id,
        bodyIdx: bIdx,
        shapeId: WORKSHOP_SHAPE_IDS[m.part.shape] ?? 0,
        customMesh: m.part.customMesh || null,
        matIdx: m.matIdx,
        localPos,
        localQuat,
        scale: [...m.part.scale],
        scaleSi: [...m.meta.scaleSi],
        scaleLevel: m.meta.scaleLevel,
        chartId: m.meta.chartId,
        outsideActiveChart: m.meta.outsideActiveChart,
        innerRadiusRatio: m.part.innerRadiusRatio,
        teeth: m.part.teeth,
        cavityFillId: CAVITY_FILL_IDS[m.part.cavityFill] ?? 0,
        magLocal,
        coilCurrentA: m.part.coilCurrentA,
        tempK: m.part.tempK
      });
    }

    // World angular momentum L = R * (I_prin * (R^T * w))
    const wLocal = quatRotateVec(invBodyQuat, [wx, wy, wz]);
    const lLocal = [inertiaPrin[0] * wLocal[0], inertiaPrin[1] * wLocal[1], inertiaPrin[2] * wLocal[2]];
    const lWorld = quatRotateVec(bodyQuat, lLocal);

    const posSi = outsideActiveChart
      ? [...members[0].meta.posSi]
      : [
        chartOriginM[0] + cx * chartScaleM,
        chartOriginM[1] + cy * chartScaleM,
        chartOriginM[2] + cz * chartScaleM
      ];
    bodies.push({
      bodyIdx: bIdx,
      key: grp.key,
      isStatic,
      outsideActiveChart,
      scaleLevel: members[0].meta.scaleLevel,
      chartId: members[0].meta.chartId,
      pos: [cx, cy, cz],
      posSi,
      quat: bodyQuat,
      mass: isStatic ? 0 : totalMass,
      initMass: totalMass,
      linMom: isStatic ? [0, 0, 0] : [totalMass * vx, totalMass * vy, totalMass * vz],
      angMom: isStatic ? [0, 0, 0] : lWorld,
      inertiaPrin: (() => {
        const minI = isIdentityChart ? 1e-5 : Math.max(1e-24, totalMass * boundR * boundR * 1e-4);
        return [Math.max(minI, inertiaPrin[0]), Math.max(minI, inertiaPrin[1]), Math.max(minI, inertiaPrin[2])];
      })(),
      boundR,
      boundRSi: outsideActiveChart
        ? Math.hypot(members[0].meta.scaleSi[0], members[0].meta.scaleSi[1], members[0].meta.scaleSi[2])
        : (boundR * chartScaleM),
      subOff,
      subCnt: members.length,
      primaryMatIdx: members[0].matIdx,
      avgTempK: avgTemp
    });
  }

  // Pack GPU Float32Arrays
  const bodyCount = bodies.length;
  const subCount = subPrims.length;
  const bodiesPacked = new Float32Array(Math.max(1, bodyCount) * WORKSHOP_BODY_FLOATS);
  for (let i = 0; i < bodyCount; i += 1) {
    const b = bodies[i];
    const o = i * WORKSHOP_BODY_FLOATS;
    // [0] pos_m: xyz = COM, w = mass (0 = static)
    bodiesPacked[o + 0] = b.pos[0];
    bodiesPacked[o + 1] = b.pos[1];
    bodiesPacked[o + 2] = b.pos[2];
    bodiesPacked[o + 3] = b.mass;
    // [1] quat: principal -> world
    bodiesPacked[o + 4] = b.quat[0];
    bodiesPacked[o + 5] = b.quat[1];
    bodiesPacked[o + 6] = b.quat[2];
    bodiesPacked[o + 7] = b.quat[3];
    // [2] lin_mom_drag: xyz = P, w = linear damping (exact 0.0 in hard deep-space vacuum < 10 Pa!)
    const isHardVacuum = env.ambientPressurePa < 10.0;
    bodiesPacked[o + 8] = b.linMom[0];
    bodiesPacked[o + 9] = b.linMom[1];
    bodiesPacked[o + 10] = b.linMom[2];
    bodiesPacked[o + 11] = isHardVacuum ? 0.0 : 0.015;
    // [3] ang_mom_drag: xyz = L, w = angular damping
    bodiesPacked[o + 12] = b.angMom[0];
    bodiesPacked[o + 13] = b.angMom[1];
    bodiesPacked[o + 14] = b.angMom[2];
    bodiesPacked[o + 15] = isHardVacuum ? 0.0 : 0.012;
    // [4] inertia_r: xyz = I_prin, w = boundR
    bodiesPacked[o + 16] = b.inertiaPrin[0];
    bodiesPacked[o + 17] = b.inertiaPrin[1];
    bodiesPacked[o + 18] = b.inertiaPrin[2];
    bodiesPacked[o + 19] = b.boundR;
    // [5] info: x = subOff, y = subCnt, z = primaryMatIdx, w = flags (bit0=static)
    bodiesPacked[o + 20] = b.subOff;
    bodiesPacked[o + 21] = b.subCnt;
    bodiesPacked[o + 22] = b.primaryMatIdx;
    bodiesPacked[o + 23] = b.isStatic ? 1.0 : 0.0;
    // [6] thermo: x = avgTempK, y = intactFrac (0 for off-chart parked multi-scale bodies), z = initMass, w = meltFrac
    bodiesPacked[o + 24] = b.avgTempK;
    bodiesPacked[o + 25] = b.outsideActiveChart ? 0.0 : 1.0;
    bodiesPacked[o + 26] = b.initMass;
    bodiesPacked[o + 27] = 0.0;
    // [7] diag: x = emTorqueMag, y = fsiForceMag, z = powerW, w = contactCount
    bodiesPacked[o + 28] = 0.0;
    bodiesPacked[o + 29] = 0.0;
    bodiesPacked[o + 30] = 0.0;
    bodiesPacked[o + 31] = 0.0;
  }

  const subsPacked = new Float32Array(Math.max(1, subCount) * WORKSHOP_SUB_FLOATS);
  for (let i = 0; i < subCount; i += 1) {
    const s = subPrims[i];
    const o = i * WORKSHOP_SUB_FLOATS;
    // [0] lpos_shape: xyz = localPos, w = shapeId
    subsPacked[o + 0] = s.localPos[0];
    subsPacked[o + 1] = s.localPos[1];
    subsPacked[o + 2] = s.localPos[2];
    subsPacked[o + 3] = s.shapeId;
    // [1] lquat: local -> body principal
    subsPacked[o + 4] = s.localQuat[0];
    subsPacked[o + 5] = s.localQuat[1];
    subsPacked[o + 6] = s.localQuat[2];
    subsPacked[o + 7] = s.localQuat[3];
    // [2] scale_inner: xyz = half-extents, w = innerRadiusRatio
    subsPacked[o + 8] = s.scale[0];
    subsPacked[o + 9] = s.scale[1];
    subsPacked[o + 10] = s.scale[2];
    subsPacked[o + 11] = s.innerRadiusRatio;
    // [3] meta: x = bodyIdx, y = matIdx, z = teeth, w = cavityFillId
    subsPacked[o + 12] = s.bodyIdx;
    subsPacked[o + 13] = s.matIdx;
    subsPacked[o + 14] = s.teeth;
    subsPacked[o + 15] = s.cavityFillId;
    // [4] mag_curr: xyz = remanent magnetization local (T), w = coilCurrentA
    subsPacked[o + 16] = s.magLocal[0];
    subsPacked[o + 17] = s.magLocal[1];
    subsPacked[o + 18] = s.magLocal[2];
    subsPacked[o + 19] = s.coilCurrentA;
    // [5] state: x = tempK, y = initBodyAvgTempK (baseline for live per-sub dT tracking!), z = meltFrac, w = liveJMag
    subsPacked[o + 20] = s.tempK;
    subsPacked[o + 21] = bodies[s.bodyIdx]?.avgTempK ?? s.tempK;
    subsPacked[o + 22] = 0.0;
    subsPacked[o + 23] = 0.0;
  }

  // Dynamic translation-invariant ActiveGrid3D domain covering the assembly cleanly!
  // If an assembly spans a wide arena (> 4.0 m) around a compact energetic source core (fissile/EM/cavity),
  // start the initial t=0 voxel zone tightly around the energetic core + immediate neighborhood (preserving
  // crisp dx <= 0.15 m for exact criticality/combustion resolution) and let the GPU dynamic domain expand
  // outward across `assemblyBoundsMinM..assemblyBoundsMaxM` as shockwaves, radiation, or debris propagate!
  if (!Number.isFinite(minX)) {
    minX = -1.2; maxX = 1.2; minZ = -1.2; maxZ = 1.2; maxY = 1.8;
  }
  const allowBelowFloorY = !env.floorEnabled;
  const domainMinY = allowBelowFloorY
    ? Math.floor(Math.min(0.0, (Number.isFinite(partMinY) ? partMinY : 0.0) - domainPaddingM) * 2.0) * 0.5
    : 0.0;
  const fullSpanX = Math.ceil(Math.max(2.2, (maxX - minX) + 2 * domainPaddingM) * 2.0) * 0.5;
  const fullSpanY = Math.ceil(Math.max(1.8, (maxY - domainMinY) + domainPaddingM) * 2.0) * 0.5;
  const fullSpanZ = Math.ceil(Math.max(2.2, (maxZ - minZ) + 2 * domainPaddingM) * 2.0) * 0.5;
  const fullMidX = 0.5 * (minX + maxX);
  const fullMidZ = 0.5 * (minZ + maxZ);
  const assemblyBoundsMinM = [fullMidX - 0.5 * fullSpanX - 0.25, domainMinY, fullMidZ - 0.5 * fullSpanZ];
  const assemblyBoundsMaxM = [fullMidX + 0.5 * fullSpanX + 0.75, domainMinY + fullSpanY, fullMidZ + 0.5 * fullSpanZ];

  const srcSpanX = Number.isFinite(srcMinX) ? ((srcMaxX - srcMinX) + 2 * domainPaddingM) : Infinity;
  const srcSpanY = Number.isFinite(srcMinY) ? ((srcMaxY - srcMinY) + 2 * domainPaddingM) : Infinity;
  const srcSpanZ = Number.isFinite(srcMinZ) ? ((srcMaxZ - srcMinZ) + 2 * domainPaddingM) : Infinity;
  const hasCompactSourceInWideArena = Boolean(
    Number.isFinite(srcMinX)
    && (
      (fullSpanX > 4.0 && srcSpanX < fullSpanX - 0.5)
      || (fullSpanY > 4.0 && srcSpanY < fullSpanY - 0.5)
      || (fullSpanZ > 4.0 && srcSpanZ < fullSpanZ - 0.5)
    )
  );
  const initMinX = hasCompactSourceInWideArena ? (srcMinX - 0.52) : minX;
  const initMaxX = hasCompactSourceInWideArena ? (srcMaxX + 0.52) : maxX;
  const initMinZ = hasCompactSourceInWideArena ? (srcMinZ - 0.52) : minZ;
  const initMaxZ = hasCompactSourceInWideArena ? (srcMaxZ + 0.52) : maxZ;
  // Float L0 vertically around elevated/airburst energetic cores (preserves exact domainMinY = 0.0 for ground cores!)
  const coreElevatedY = Number.isFinite(srcMinY) && (srcMinY - 0.55) > domainMinY + 0.5;
  const initMinY = (hasCompactSourceInWideArena || coreElevatedY)
    ? (allowBelowFloorY ? Math.floor((srcMinY - 0.55) * 2.0) * 0.5 : Math.max(domainMinY, Math.floor((srcMinY - 0.55) * 2.0) * 0.5))
    : domainMinY;
  const initMaxY = (hasCompactSourceInWideArena || coreElevatedY)
    ? Math.max(initMinY + 1.6, srcMaxY + 0.25)
    : maxY;
  // Quantize domain spans to 0.5 m increments (translation-invariant, prevents grid-aliasing jumps when moving rods/parts!)
  const spanX = Math.ceil(Math.max(2.2, (initMaxX - initMinX) + 2 * domainPaddingM) * 2.0) * 0.5;
  const spanY = Math.ceil(Math.max(1.8, (initMaxY - initMinY) + domainPaddingM) * 2.0) * 0.5;
  const spanZ = Math.ceil(Math.max(2.2, (initMaxZ - initMinZ) + 2 * domainPaddingM) * 2.0) * 0.5;
  const midX = 0.5 * (initMinX + initMaxX);
  const midZ = 0.5 * (initMinZ + initMaxZ);
  // Extra +X runway when assembly is an unanchored vehicle/mechanism
  const domainMinM = [midX - 0.5 * spanX - 0.25, initMinY, midZ - 0.5 * spanZ];
  const domainMaxM = [midX + 0.5 * spanX + 0.75, initMinY + spanY, midZ + 0.5 * spanZ];

  const eosMode = hasH2o ? 0 : (hasFuelAir ? 1 : 0);

  if (Number.isFinite(minCondTempK) && Number.isFinite(maxCondTempK) && (maxCondTempK - minCondTempK) > 10.0) {
    hasEmActive = true; // Active bimetallic Seebeck thermoelectric gradient (E_sb = -S * grad T)
  }

  const domainMinSiM = [
    chartOriginM[0] + domainMinM[0] * chartScaleM,
    chartOriginM[1] + domainMinM[1] * chartScaleM,
    chartOriginM[2] + domainMinM[2] * chartScaleM
  ];
  const domainMaxSiM = [
    chartOriginM[0] + domainMaxM[0] * chartScaleM,
    chartOriginM[1] + domainMaxM[1] * chartScaleM,
    chartOriginM[2] + domainMaxM[2] * chartScaleM
  ];
  const scaleChart = Object.freeze({
    globalBaseLevel,
    chartScaleM,
    chartOriginM: Object.freeze([...chartOriginM]),
    chartOriginHi: Object.freeze([...scaleChartInfo.chartOriginHi]),
    chartOriginLo: Object.freeze([...scaleChartInfo.chartOriginLo]),
    timeScaleS,
    velocityScaleMS: scaleChartInfo.velocityScaleMS,
    massScaleKg: scaleChartInfo.massScaleKg,
    energyScaleJ: scaleChartInfo.energyScaleJ,
    selfGravityGChart: scaleChartInfo.selfGravityGChart,
    floorYChart: scaleChartInfo.floorYChart,
    isIdentityChart,
    minPartLevel: scaleChartInfo.minPartLevel,
    maxPartLevel: scaleChartInfo.maxPartLevel,
    spanOrdersOfMagnitude: scaleChartInfo.spanOrdersOfMagnitude,
    activeChartCount: scaleChartInfo.activeChartCount
  });

  // Build aggregate self-gravitating hydro system descriptor when astrophysical gas clouds are present
  let selfGravitatingHydroConfig = null;
  if (selfGravitatingHydroParts.length > 0) {
    let totalMassKg = 0;
    let totalVolM3 = 0;
    let cx = 0, cy = 0, cz = 0;
    let sumXH = 0, sumXHe = 0, sumXZ = 0, sumT = 0;
    for (const gp of selfGravitatingHydroParts) {
      const m = Math.max(1e-30, gp.massKg);
      totalMassKg += m;
      totalVolM3 += (4 / 3) * Math.PI * gp.rEffM * gp.rEffM * gp.rEffM;
      cx += m * gp.pos[0];
      cy += m * gp.pos[1];
      cz += m * gp.pos[2];
      sumXH += m * gp.xH;
      sumXHe += m * gp.xHe;
      sumXZ += m * gp.xZ;
      sumT += m * gp.tempK;
    }
    const invM = 1.0 / Math.max(1e-30, totalMassKg);
    const comSiM = [cx * invM, cy * invM, cz * invM];
    let boundingRadiusM = 0;
    for (const gp of selfGravitatingHydroParts) {
      const dist = Math.hypot(gp.pos[0] - comSiM[0], gp.pos[1] - comSiM[1], gp.pos[2] - comSiM[2]) + gp.boundRSi;
      if (dist > boundingRadiusM) boundingRadiusM = dist;
    }
    boundingRadiusM = Math.max(WORKSHOP_SELF_GRAV_CLOUD_MIN_R_M, boundingRadiusM);
    const meanRhoKgM3 = totalMassKg / Math.max(1e-30, totalVolM3);
    const freeFallTimeS = Math.sqrt((3.0 * Math.PI) / (32.0 * WORKSHOP_NEWTON_G_SI * Math.max(1e-30, meanRhoKgM3)));
    const totalMassSolar = totalMassKg / WORKSHOP_SOLAR_MASS_KG;
    const hydroScaleM = boundingRadiusM / 8.8;
    const meanXH = sumXH * invM;
    const meanXHe = sumXHe * invM;
    const meanXZ = Math.max(0, 1.0 - meanXH - meanXHe);
    // Pure first-principles physical scale & composition regime classification (ZERO preset IDs or role tags!):
    //   - R >= 5e22 m (~1.6 Mpc): Supergalactic FLRW 3D-FFT TreePM cosmology (`flrw-treepm-cosmology@1`)
    //   - 5e18 <= R < 5e22 m (~0.5 kly..1.6 Mpc): Galactic Schroeder multipole + NFW DM halo (`galactic-mhd-evolution@1`)
    //   - 1e10 <= R <= 5e14 m (~0.07..3300 AU) with central H/He protostar + dusty/icy circumstellar disk (`xZ >= 0.15` or Torus/Cylinder disk): Protoplanetary pebble/planetesimal accretion (`protoplanetary-accretion@1`)
    //   - Otherwise: Self-gravitating compressible hydro + Gate 1 nuclear burn (`self-gravitating-hydro@1`)
    let astroRegime = 'stellar-hydro';
    let protoDiskMeta = null;
    if (boundingRadiusM >= WORKSHOP_COSMIC_SCALE_MIN_R_M) {
      astroRegime = 'cosmology-treepm';
    } else if (boundingRadiusM >= WORKSHOP_GALACTIC_SCALE_MIN_R_M) {
      astroRegime = 'galactic-pm';
    } else if (boundingRadiusM >= 1e10 && boundingRadiusM <= 5e14 && selfGravitatingHydroParts.length >= 2) {
      const centralStar = selfGravitatingHydroParts.find((gp) => (gp.xH + gp.xHe) >= 0.5 && gp.shape === 'Sphere');
      const diskParts = selfGravitatingHydroParts.filter((gp) => gp !== centralStar && (gp.xZ >= 0.15 || gp.shape === 'Torus' || gp.shape === 'Cylinder'));
      if (centralStar && diskParts.length >= 1) {
        astroRegime = 'protoplanetary-disk';
        const AU_M = 1.495978707e11;
        let rMinM = Infinity;
        let rMaxM = 0;
        for (const dp of diskParts) {
          const rOut = Math.max(dp.scale[0], dp.scale[2]);
          const rIn = dp.shape === 'Torus' ? rOut * 0.44 : rOut * 0.25;
          if (rIn < rMinM) rMinM = rIn;
          if (rOut > rMaxM) rMaxM = rOut;
        }
        const mStarSol = Math.max(0.15, Math.min(8.0, centralStar.massSolar || 1.0));
        const starLumSolar = Math.max(0.05, Math.min(40.0, Math.pow(mStarSol, 3.2) * Math.pow(Math.max(2500, centralStar.tempK) / 5778, 0.5)));
        protoDiskMeta = Object.freeze({
          starMassSolar: mStarSol,
          starTempK: centralStar.tempK,
          starLuminositySolar: starLumSolar,
          rMinAu: Math.max(0.15, Math.min(2.0, (Number.isFinite(rMinM) ? rMinM : 0.6 * AU_M) / AU_M)),
          rMaxAu: Math.max(3.5, Math.min(40.0, Math.max(rMaxM, 4.0 * AU_M) / AU_M)),
          snowLineTempK: 170.0
        });
      }
    }
    let maxAxisHalfM = 0;
    for (const gp of selfGravitatingHydroParts) {
      const h = Math.max(Math.abs(gp.scale?.[0] || 0), Math.abs(gp.scale?.[1] || 0), Math.abs(gp.scale?.[2] || 0));
      if (h > maxAxisHalfM) maxAxisHalfM = h;
    }
    const boxLengthMpc = Math.max(10.0, Math.min(2000.0, (2.0 * Math.max(maxAxisHalfM, boundingRadiusM / Math.sqrt(3))) / 3.085677581491367e22));
    selfGravitatingHydroConfig = Object.freeze({
      partCount: selfGravitatingHydroParts.length,
      astroRegime,
      totalMassKg,
      totalMassSolar,
      comSiM: Object.freeze(comSiM),
      boundingRadiusM,
      meanRhoKgM3,
      log10MeanRho: Math.log10(Math.max(1e-30, meanRhoKgM3)),
      freeFallTimeS,
      hydroOriginM: Object.freeze([...comSiM]),
      hydroScaleM,
      boxLengthMpc,
      protoDiskMeta,
      meanXH,
      meanXHe,
      meanXZ,
      meanTempK: sumT * invM
    });
  }

  let icfHydroConfig = null;
  if (icfHydroParts.length > 0) {
    let totalMassKg = 0;
    let cx = 0; let cy = 0; let cz = 0;
    let sumT = 0; let sumFD = 0; let sumFT = 0; let sumFHe3 = 0;
    let sumAmu = 0; let sumZ = 0; let sumKappa = 0;
    for (const ip of icfHydroParts) {
      const m = Math.max(1e-24, ip.massKg);
      totalMassKg += m;
      cx += ip.pos[0] * m; cy += ip.pos[1] * m; cz += ip.pos[2] * m;
      sumT += ip.tempK * m;
      sumFD += ip.fD * m;
      sumFT += ip.fT * m;
      sumFHe3 += ip.fHe3 * m;
      sumAmu += ip.meanIonMassAmu * m;
      sumZ += ip.avgZ * m;
      sumKappa += ip.kappaXrayM2Kg * m;
    }
    const invM = 1.0 / Math.max(1e-30, totalMassKg);
    const comSiM = [cx * invM, cy * invM, cz * invM];
    let radiusM = icfHydroParts[0].rEffM;
    for (const ip of icfHydroParts) {
      const d = Math.hypot(ip.pos[0] - comSiM[0], ip.pos[1] - comSiM[1], ip.pos[2] - comSiM[2]) + ip.rEffM;
      if (d > radiusM) radiusM = d;
    }
    const rho0KgM3 = clamp(totalMassKg / Math.max(1e-30, (4.0 / 3.0) * Math.PI * radiusM * radiusM * radiusM), 1.0, 2.5e4);
    const activeRigidOrigSet = new Set();
    for (let ri = 0; ri < rigidParts.length; ri += 1) {
      const rm = rigidMeta[ri];
      if (rm && !rm.outsideActiveChart) activeRigidOrigSet.add(rm.origPartIndex);
    }
    const excludeIcfSet = new Set();
    for (let i = 0; i < assembly.parts.length; i += 1) {
      if (!activeRigidOrigSet.has(i)) excludeIcfSet.add(i);
    }
    const { emittersSi, maxEmitterTempK, externalEm } = extractIcfEmittersAndEmFromParts(
      assembly.parts,
      materialBank,
      comSiM,
      { excludeOrigIndices: excludeIcfSet }
    );

    const tempInitMeanK = sumT * invM;
    // Physical ionization onset (>= 8,000 K thermal drive OR external coil/magnet MagLIF/pinch drive):
    // a cold 300 K hohlraum with 0 A coils & 0 T magnets + 20 K cryogenic sphere stays strictly non-ionized (em = false)!
    const hasIonizingDrive = maxEmitterTempK >= 8000.0 || tempInitMeanK >= 8000.0 || externalEm.hasExternalEm;
    if (hasIonizingDrive) {
      hasEmActive = true;
    }
    icfHydroConfig = Object.freeze({
      targetOrigPartIndex: icfHydroParts[0]?.origPartIndex,
      partCount: icfHydroParts.length,
      totalMassKg,
      comSiM: Object.freeze(comSiM),
      originM: Object.freeze([...comSiM]),
      hydroOriginM: Object.freeze([...comSiM]),
      hydroScaleM: radiusM,
      radiusM,
      boundingRadiusM: radiusM,
      rho0KgM3,
      tempInitK: tempInitMeanK,
      maxEmitterTempK,
      hasIonizingDrive,
      externalEm,
      meanIonMassAmu: sumAmu * invM,
      avgZ: sumZ * invM,
      fD: sumFD * invM,
      fT: sumFT * invM,
      fHe3: sumFHe3 * invM,
      isFusionFuel: (sumFD + sumFT + sumFHe3) * invM > 1e-6,
      kappaXrayM2Kg: sumKappa * invM,
      emittersSi: Object.freeze(emittersSi)
    });
  }

  // Dynamic runtime law activation: ALL canonical UnifiedLawGraph operators are armed unconditionally
  // (0 GPU passes while dormant) and wake strictly from live GPU physical state!
  let hasAnyFusionFuelPart = false;
  let hasAnyBreederPart = false;
  let hasB11Part = false;
  let hasH1Part = false;
  let hasThermalPlasmaInit = false;
  let hasHypervelocityInit = false;
  for (const p of assembly.parts) {
    const mKey = formatWorkshopMaterialKey(p.material, p.isotope, p.polytopeId || null);
    const mat = materialBank.materials[materialBank.keyToIndex.get(mKey) ?? 0];
    const fuel = deriveMaterialFusionFuelFractions(mat);
    if (fuel.fB11 > 1e-4) hasB11Part = true;
    if (fuel.fH1 > 1e-4) hasH1Part = true;
    if (fuel.isFusionFuel) {
      hasAnyFusionFuelPart = true;
      if ((Number(p.tempK) || 0) >= 3500.0) hasThermalPlasmaInit = true;
    }
    if (fuel.isTritiumBreeder) hasAnyBreederPart = true;
    const vInit = Array.isArray(p.initVel) ? Math.hypot(Number(p.initVel[0]) || 0, Number(p.initVel[1]) || 0, Number(p.initVel[2]) || 0) : 0;
    if (vInit >= 2000.0) hasHypervelocityInit = true;
  }
  const hasCrossPartPB11 = hasB11Part && hasH1Part;
  if (hasCrossPartPB11) {
    hasAnyFusionFuelPart = true;
    if (assembly.parts.some((p) => (Number(p.tempK) || 0) >= 3500.0)) hasThermalPlasmaInit = true;
  }
  if (hasThermalPlasmaInit) {
    hasEmActive = true;
  }
  const emDynamicCapable = Boolean(hasEmActive || hasFissile || hasAnyFusionFuelPart || hasAnyBreederPart || hasHypervelocityInit || icfHydroParts.length > 0 || icfCandidateParts.length > 0);

  return {
    schema: ULG_WORKSHOP_ASSEMBLY_SCHEMA,
    assembly,
    environment: env,
    materialBank,
    bodies,
    subPrims,
    continuumParts,
    selfGravitatingHydroParts,
    selfGravitatingHydroConfig,
    icfHydroParts,
    icfCandidateParts: Object.freeze(icfCandidateParts),
    icfHydroConfig,
    bodyCount,
    subCount,
    bodiesPacked,
    subsPacked,
    gridDims: [...gridDims],
    domainMinM,
    domainMaxM,
    domainMinSiM,
    domainMaxSiM,
    assemblyBoundsMinM,
    assemblyBoundsMaxM,
    scaleChart,
    scaleAtlas,
    packedScaleCharts,
    eosMode,
    disconnectedWeldSplits,
    activePhysics: Object.freeze({
      mechanics: bodyCount > 0,
      continuum: continuumParts.length > 0,
      selfGravitatingHydro: selfGravitatingHydroParts.length > 0,
      icfRadiationHydro: icfHydroParts.length > 0,
      astroRegime: selfGravitatingHydroConfig?.astroRegime || 'none',
      em: hasEmActive,
      emDynamicCapable,
      allLawsArmed: true,
      hasAnyFusionFuelPart,
      hasAnyBreederPart,
      hasCrossPartPB11,
      hasThermalPlasmaInit,
      hasHypervelocityInit,
      neutronics: hasFissile,
      fluid: hasFluidActive || hasFissile,
      plasma: hasPlasmaActive,
      fuelAir: hasFuelAir,
      h2o: hasH2o
    })
  };
}

// ============================================================================
// 8 Pure Material-Geometry Emergent Example Machine Presets
// ZERO role tags! ZERO abstract joints! Every mechanism works strictly from
// Gate 1-2 material properties + 3D geometry + real ULG GPU PDEs.
// ============================================================================

export function buildWorkshopPresets() {
  // 1. Emergent Gear & Journal Bearing Bench (pure mechanical PPF showcase)
  // Straddle-mounted twin Graphite (C) self-lubricating Tube bearings (2.18 mm radial fit, ±4 mm axial!)
  const gearBearingBench = {
    id: 'gear-bearing-bench',
    name: '1. Emergent Bearing & Gear Bench',
    description: 'Zero abstract joints: Cu cylinder shafts spin smoothly inside tight-clearance (2.2 mm) bolted Graphite Tube journal bearings with tooth-on-tooth meshing W/Ti gears.',
    environment: 'earth_lab',
    parts: [
      { id: 'base', name: 'Fe Base Plate', shape: 'Box', material: 'Fe', pos: [0, 0.04, 0], scale: [0.88, 0.04, 0.45], weldGroupId: 'frame', isStatic: true },
      { id: 'bear-lf', name: 'Left Front Graphite Bearing', shape: 'Tube', material: 'C', pos: [-0.34, 0.48, 0.106], rotDeg: [90, 0, 0], scale: [0.088, 0.042, 0.088], innerRadiusRatio: 0.602, weldGroupId: 'frame', isStatic: true },
      { id: 'bear-lr', name: 'Left Rear Graphite Bearing', shape: 'Tube', material: 'C', pos: [-0.34, 0.48, -0.106], rotDeg: [90, 0, 0], scale: [0.088, 0.042, 0.088], innerRadiusRatio: 0.602, weldGroupId: 'frame', isStatic: true },
      { id: 'bear-rf', name: 'Right Front Graphite Bearing', shape: 'Tube', material: 'C', pos: [0.34, 0.48, 0.106], rotDeg: [90, 0, 0], scale: [0.088, 0.042, 0.088], innerRadiusRatio: 0.602, weldGroupId: 'frame', isStatic: true },
      { id: 'bear-rr', name: 'Right Rear Graphite Bearing', shape: 'Tube', material: 'C', pos: [0.34, 0.48, -0.106], rotDeg: [90, 0, 0], scale: [0.088, 0.042, 0.088], innerRadiusRatio: 0.602, weldGroupId: 'frame', isStatic: true },
      { id: 'post-lf', name: 'Left Front Stanchion', shape: 'Box', material: 'Fe', pos: [-0.34, 0.240, 0.106], scale: [0.068, 0.165, 0.040], weldGroupId: 'frame', isStatic: true },
      { id: 'post-lr', name: 'Left Rear Stanchion', shape: 'Box', material: 'Fe', pos: [-0.34, 0.240, -0.106], scale: [0.068, 0.165, 0.040], weldGroupId: 'frame', isStatic: true },
      { id: 'post-rf', name: 'Right Front Stanchion', shape: 'Box', material: 'Fe', pos: [0.34, 0.240, 0.106], scale: [0.068, 0.165, 0.040], weldGroupId: 'frame', isStatic: true },
      { id: 'post-rr', name: 'Right Rear Stanchion', shape: 'Box', material: 'Fe', pos: [0.34, 0.240, -0.106], scale: [0.068, 0.165, 0.040], weldGroupId: 'frame', isStatic: true },
      { id: 'shaft-l', name: 'Left Cu Shaft', shape: 'Cylinder', material: 'Cu', pos: [-0.34, 0.48, 0], rotDeg: [90, 0, 0], scale: [0.050, 0.185, 0.050], weldGroupId: 'rotor-l', initAngVel: [0, 0, 18.0] },
      { id: 'gear-l', name: 'Drive Gear (12T W)', shape: 'Gear', material: 'W', pos: [-0.34, 0.48, 0], rotDeg: [90, 0, 0], scale: [0.365, 0.058, 0.365], teeth: 12, weldGroupId: 'rotor-l', initAngVel: [0, 0, 18.0] },
      { id: 'shaft-r', name: 'Right Cu Shaft', shape: 'Cylinder', material: 'Cu', pos: [0.34, 0.48, 0], rotDeg: [90, 0, 0], scale: [0.050, 0.185, 0.050], weldGroupId: 'rotor-r' },
      { id: 'gear-r', name: 'Driven Gear (12T)', shape: 'Gear', material: 'Ti', pos: [0.34, 0.48, 0], rotDeg: [90, 0, 15], scale: [0.365, 0.052, 0.365], teeth: 12, weldGroupId: 'rotor-r' }
    ]
  };

  // 2. First-Principles Electric Motor Cart (Voxel-clean horizontal Li|LiF|CoO2 galvanic stack -> Al bus bars ->
  //    Al Faraday rotor between air-gap-isolated Nd2Fe14B poles -> precision 3.2 mm Al2O3 jewel bearings with BOTH
  //    inner + outer thrust collars -> brisk forward +X rolling on ALL 4 wheels, even if front wheels are removed!)
  const electricMotorCart = {
    id: 'electric-motor-cart',
    name: '2. Electric Motor Cart (Li-Ion + Faraday Rotor)',
    description: '100% emergent: horizontal Li|LiF|CoO₂ galvanic stack on a lightweight SiO₂ insulating chassis drives 3D current J radially upward through a thick Al Faraday disk between electrically isolated Nd₂Fe₁₄B stator magnets; J×B Lorentz torque spins the rear axle inside precision Al₂O₃ jewel bearings with dual thrust collars, rolling briskly forward on all 4 wheels.',
    environment: 'high_grip',
    parts: [
      // Lightweight SiO2 ceramic deck & rails (2200 kg/m³) + Al2O3 hangers + 4 precision 3.24 mm Al2O3 insulating jewel bearings (±4.0 mm axial!)
      { id: 'chassis', name: 'SiO₂ Ceramic Chassis', shape: 'Box', material: 'SiO2', pos: [0.16, 0.568, 0], scale: [0.42, 0.015, 0.255], weldGroupId: 'cart-frame' },
      { id: 'rail-l', name: 'SiO₂ Left Frame Rail', shape: 'Box', material: 'SiO2', pos: [0.02, 0.568, 0.240], scale: [0.56, 0.015, 0.032], weldGroupId: 'cart-frame' },
      { id: 'rail-r', name: 'SiO₂ Right Frame Rail', shape: 'Box', material: 'SiO2', pos: [0.02, 0.568, -0.240], scale: [0.56, 0.015, 0.032], weldGroupId: 'cart-frame' },
      { id: 'hang-rl', name: 'Rear-L Bearing Hanger', shape: 'Box', material: 'Al2O3', pos: [-0.46, 0.454, 0.240], scale: [0.030, 0.104, 0.024], weldGroupId: 'cart-frame' },
      { id: 'hang-rr', name: 'Rear-R Bearing Hanger', shape: 'Box', material: 'Al2O3', pos: [-0.46, 0.454, -0.240], scale: [0.030, 0.104, 0.024], weldGroupId: 'cart-frame' },
      { id: 'hang-fl', name: 'Front-L Bearing Hanger', shape: 'Box', material: 'Al2O3', pos: [0.50, 0.454, 0.240], scale: [0.030, 0.104, 0.024], weldGroupId: 'cart-frame' },
      { id: 'hang-fr', name: 'Front-R Bearing Hanger', shape: 'Box', material: 'Al2O3', pos: [0.50, 0.454, -0.240], scale: [0.030, 0.104, 0.024], weldGroupId: 'cart-frame' },
      { id: 'bear-rl', name: 'Rear-L Jewel Bearing', shape: 'Tube', material: 'Al2O3', pos: [-0.46, 0.280, 0.240], rotDeg: [90, 0, 0], scale: [0.072, 0.040, 0.072], innerRadiusRatio: 0.656, weldGroupId: 'cart-frame' },
      { id: 'bear-rr', name: 'Rear-R Jewel Bearing', shape: 'Tube', material: 'Al2O3', pos: [-0.46, 0.280, -0.240], rotDeg: [90, 0, 0], scale: [0.072, 0.040, 0.072], innerRadiusRatio: 0.656, weldGroupId: 'cart-frame' },
      { id: 'bear-fl', name: 'Front-L Jewel Bearing', shape: 'Tube', material: 'Al2O3', pos: [0.50, 0.280, 0.240], rotDeg: [90, 0, 0], scale: [0.072, 0.040, 0.072], innerRadiusRatio: 0.656, weldGroupId: 'cart-frame' },
      { id: 'bear-fr', name: 'Front-R Jewel Bearing', shape: 'Tube', material: 'Al2O3', pos: [0.50, 0.280, -0.240], rotDeg: [90, 0, 0], scale: [0.072, 0.040, 0.072], innerRadiusRatio: 0.656, weldGroupId: 'cart-frame' },
      // Voxel-clean narrow-Z, tall-Y horizontal Li | LiF | CoO2 battery stack (200 mm electrolyte > dx; z=±0.095 stays 2 full voxels clear of bus-pos-l/r at z=±0.365 -> ZERO deck short-circuit!)
      { id: 'bat-anode', name: 'Li Anode Block', shape: 'Box', material: 'Li', pos: [-0.01, 0.745, 0.0], scale: [0.11, 0.165, 0.095], weldGroupId: 'cart-frame' },
      { id: 'bat-elec', name: 'LiF Electrolyte Layer', shape: 'Box', material: 'LiF', pos: [0.20, 0.745, 0.0], scale: [0.10, 0.165, 0.095], weldGroupId: 'cart-frame' },
      { id: 'bat-cath', name: 'CoO₂ Cathode Block', shape: 'Box', material: 'CoO2', pos: [0.40, 0.745, 0.0], scale: [0.10, 0.165, 0.095], weldGroupId: 'cart-frame' },
      // Mirror-symmetric Al bus bars & C brushes: +Z/-Z return drops at CoO2 (x=+0.46, 5 voxels away from stator magnets!) and runs low at y=0.18, z=±0.365 into bottom axle brushes (100% Kirchhoff-isolated from Nd2Fe14B poles & wheels!)
      { id: 'bus-neg', name: 'Al Bus Bar (-)', shape: 'Box', material: 'Al', pos: [-0.26, 0.660, 0.0], scale: [0.20, 0.056, 0.048], weldGroupId: 'cart-frame' },
      { id: 'brush-rim', name: 'Graphite Rim Brush', shape: 'Box', material: 'C', pos: [-0.46, 0.602, 0.0], scale: [0.088, 0.072, 0.048], weldGroupId: 'cart-frame' },
      { id: 'bus-pos-stub', name: 'Al Cathode Crossbar (+)', shape: 'Box', material: 'Al', pos: [0.35, 0.870, 0.0], scale: [0.050, 0.044, 0.397], weldGroupId: 'cart-frame' },
      { id: 'bus-drop-l', name: 'Al Front Drop Lead (+Z)', shape: 'Box', material: 'Al', pos: [0.35, 0.525, 0.365], scale: [0.046, 0.355, 0.032], weldGroupId: 'cart-frame' },
      { id: 'bus-drop-r', name: 'Al Front Drop Lead (-Z)', shape: 'Box', material: 'Al', pos: [0.35, 0.525, -0.365], scale: [0.046, 0.355, 0.032], weldGroupId: 'cart-frame' },
      { id: 'bus-pos-l', name: 'Al Lower Return Rail (+Z)', shape: 'Box', material: 'Al', pos: [-0.05, 0.180, 0.365], scale: [0.43, 0.044, 0.032], weldGroupId: 'cart-frame' },
      { id: 'bus-pos-r', name: 'Al Lower Return Rail (-Z)', shape: 'Box', material: 'Al', pos: [-0.05, 0.180, -0.365], scale: [0.43, 0.044, 0.032], weldGroupId: 'cart-frame' },
      { id: 'brush-hub-l', name: 'Graphite Shaft Brush (+Z)', shape: 'Box', material: 'C', pos: [-0.46, 0.180, 0.365], scale: [0.068, 0.050, 0.032], weldGroupId: 'cart-frame' },
      { id: 'brush-hub-r', name: 'Graphite Shaft Brush (-Z)', shape: 'Box', material: 'C', pos: [-0.46, 0.180, -0.365], scale: [0.068, 0.050, 0.032], weldGroupId: 'cart-frame' },
      // Wide strong Nd2Fe14B rare-earth stator poles straddling upper rotor-disk cleanly above thrust collars -> strong +Z B-field & forward -Z torque!
      { id: 'mag-hang-n', name: 'Stator Yoke (+Z)', shape: 'Box', material: 'Al2O3', pos: [-0.46, 0.535, 0.220], scale: [0.075, 0.036, 0.044], weldGroupId: 'cart-frame' },
      { id: 'mag-hang-s', name: 'Stator Yoke (-Z)', shape: 'Box', material: 'Al2O3', pos: [-0.46, 0.535, -0.220], scale: [0.075, 0.036, 0.044], weldGroupId: 'cart-frame' },
      { id: 'mag-n', name: 'Nd₂Fe₁₄B Stator Magnet (+Z)', shape: 'Box', material: 'Nd2Fe14B', pos: [-0.46, 0.440, 0.210], scale: [0.22, 0.082, 0.055], magnetizationT: [0, 0, 1.48], weldGroupId: 'cart-frame' },
      { id: 'mag-s', name: 'Nd₂Fe₁₄B Stator Magnet (-Z)', shape: 'Box', material: 'Nd2Fe14B', pos: [-0.46, 0.440, -0.210], scale: [0.22, 0.082, 0.055], magnetizationT: [0, 0, 1.48], weldGroupId: 'cart-frame' },
      // Lightweight rear Al drive axle + thick 2-voxel Al Faraday rotor disk + BOTH inner & outer thrust collars (hy=0.015 explicit -> exact ±5.0 mm axial clearance!) + insulating SiO2 wheels
      { id: 'axle-rear', name: 'Rear Al Drive Axle', shape: 'Cylinder', material: 'Al', pos: [-0.46, 0.280, 0], rotDeg: [90, 0, 0], scale: [0.044, 0.475, 0.044], weldGroupId: 'rear-wheels' },
      { id: 'col-rli', name: 'Rear-L Inner Collar', shape: 'Cylinder', material: 'Al', pos: [-0.46, 0.280, 0.182], rotDeg: [90, 0, 0], scale: [0.064, 0.015, 0.064], weldGroupId: 'rear-wheels' },
      { id: 'col-rri', name: 'Rear-R Inner Collar', shape: 'Cylinder', material: 'Al', pos: [-0.46, 0.280, -0.182], rotDeg: [90, 0, 0], scale: [0.064, 0.015, 0.064], weldGroupId: 'rear-wheels' },
      { id: 'col-rlo', name: 'Rear-L Outer Collar', shape: 'Cylinder', material: 'Al', pos: [-0.46, 0.280, 0.298], rotDeg: [90, 0, 0], scale: [0.064, 0.015, 0.064], weldGroupId: 'rear-wheels' },
      { id: 'col-rro', name: 'Rear-R Outer Collar', shape: 'Cylinder', material: 'Al', pos: [-0.46, 0.280, -0.298], rotDeg: [90, 0, 0], scale: [0.064, 0.015, 0.064], weldGroupId: 'rear-wheels' },
      { id: 'rotor-disk', name: 'Al Faraday Rotor Disk', shape: 'Cylinder', material: 'Al', pos: [-0.46, 0.280, 0], rotDeg: [90, 0, 0], scale: [0.245, 0.056, 0.245], weldGroupId: 'rear-wheels' },
      { id: 'wheel-rl', name: 'Rear Left Wheel', shape: 'Cylinder', material: 'SiO2', pos: [-0.46, 0.280, 0.455], rotDeg: [90, 0, 0], scale: [0.280, 0.020, 0.280], weldGroupId: 'rear-wheels' },
      { id: 'wheel-rr', name: 'Rear Right Wheel', shape: 'Cylinder', material: 'SiO2', pos: [-0.46, 0.280, -0.455], rotDeg: [90, 0, 0], scale: [0.280, 0.020, 0.280], weldGroupId: 'rear-wheels' },
      // Front lightweight passive Al axle + BOTH inner & outer thrust collars (hy=0.015 explicit -> exact ±3.0 mm axial clearance -> ZERO pinching or sideways slip!) + insulating SiO2 wheels
      { id: 'axle-front', name: 'Front Al Axle', shape: 'Cylinder', material: 'Al', pos: [0.50, 0.280, 0], rotDeg: [90, 0, 0], scale: [0.044, 0.475, 0.044], weldGroupId: 'front-wheels' },
      { id: 'col-fli', name: 'Front-L Inner Collar', shape: 'Cylinder', material: 'Al', pos: [0.50, 0.280, 0.182], rotDeg: [90, 0, 0], scale: [0.064, 0.015, 0.064], weldGroupId: 'front-wheels' },
      { id: 'col-fri', name: 'Front-R Inner Collar', shape: 'Cylinder', material: 'Al', pos: [0.50, 0.280, -0.182], rotDeg: [90, 0, 0], scale: [0.064, 0.015, 0.064], weldGroupId: 'front-wheels' },
      { id: 'col-flo', name: 'Front-L Outer Collar', shape: 'Cylinder', material: 'Al', pos: [0.50, 0.280, 0.298], rotDeg: [90, 0, 0], scale: [0.064, 0.015, 0.064], weldGroupId: 'front-wheels' },
      { id: 'col-fro', name: 'Front-R Outer Collar', shape: 'Cylinder', material: 'Al', pos: [0.50, 0.280, -0.298], rotDeg: [90, 0, 0], scale: [0.064, 0.015, 0.064], weldGroupId: 'front-wheels' },
      { id: 'wheel-fl', name: 'Front Left Wheel', shape: 'Cylinder', material: 'SiO2', pos: [0.50, 0.280, 0.455], rotDeg: [90, 0, 0], scale: [0.280, 0.020, 0.280], weldGroupId: 'front-wheels' },
      { id: 'wheel-fr', name: 'Front Right Wheel', shape: 'Cylinder', material: 'SiO2', pos: [0.50, 0.280, -0.455], rotDeg: [90, 0, 0], scale: [0.280, 0.020, 0.280], weldGroupId: 'front-wheels' }
    ]
  };

  // 3. Boiling-Water Fission Reactor + Steam Turbine-Generator (precision 3.2 mm Graphite bearings + lightweight Al/Ti/Cu rotor!)
  const fissionReactor = {
    id: 'fission-reactor-turbine',
    name: '3. Nuclear Fission Reactor & Steam Turbine',
    description: 'UO₂ fuel rods + C graphite moderator inside a water-filled 316LN pressure vessel go critical via GPU 2-group neutronics; drag the physical B₄C control rod down to SCRAM! Fission heat boils H₂O (Eshkol IAPWS-97 FVM) and steam accelerates a bladed Al/Ti turbine + Cu/Nd generator inside precision Graphite journal bearings.',
    environment: 'earth_lab',
    parts: [
      { id: 'rx-base', name: '316LN Reactor Base', shape: 'Cylinder', material: '316LN', pos: [-0.45, 0.08, 0], scale: [0.58, 0.08, 0.58], tempK: 305, weldGroupId: 'reactor-vessel', isStatic: true },
      { id: 'rx-wall', name: '316LN Pressure Vessel', shape: 'Tube', material: '316LN', pos: [-0.45, 0.50, 0], scale: [0.56, 0.36, 0.56], innerRadiusRatio: 0.80, cavityFill: 'h2o', tempK: 368, weldGroupId: 'reactor-vessel', isStatic: true },
      { id: 'rx-dome', name: '316LN Upper Steam Dome', shape: 'Tube', material: '316LN', pos: [-0.45, 0.98, 0], scale: [0.56, 0.12, 0.56], innerRadiusRatio: 0.80, cavityFill: 'none', tempK: 305, weldGroupId: 'reactor-vessel', isStatic: true },
      { id: 'rx-lid', name: '316LN Vessel Head Lid', shape: 'Tube', material: '316LN', pos: [-0.45, 1.13, 0], scale: [0.58, 0.04, 0.58], innerRadiusRatio: 0.26, tempK: 305, weldGroupId: 'reactor-vessel', isStatic: true },
      { id: 'mod-1', name: 'C Graphite Moderator 1', shape: 'Cylinder', material: 'C', pos: [-0.45, 0.50, 0.305], scale: [0.095, 0.35, 0.095], tempK: 305, weldGroupId: 'reactor-vessel', isStatic: true },
      { id: 'mod-2', name: 'C Graphite Moderator 2', shape: 'Cylinder', material: 'C', pos: [-0.714, 0.50, -0.153], scale: [0.095, 0.35, 0.095], tempK: 305, weldGroupId: 'reactor-vessel', isStatic: true },
      { id: 'mod-3', name: 'C Graphite Moderator 3', shape: 'Cylinder', material: 'C', pos: [-0.186, 0.50, -0.153], scale: [0.095, 0.35, 0.095], tempK: 305, weldGroupId: 'reactor-vessel', isStatic: true },
      { id: 'rod-guide', name: '316LN Rod Guide Tube', shape: 'Tube', material: '316LN', pos: [-0.45, 1.30, 0], scale: [0.165, 0.20, 0.165], innerRadiusRatio: 0.72, weldGroupId: 'reactor-vessel', isStatic: true },
      { id: 'b4c-rod', name: 'B₄C Control Rod Cluster', shape: 'Cylinder', material: 'B4C', pos: [-0.45, 1.50, 0], scale: [0.095, 0.34, 0.095], tempK: 305, isStatic: true },
      { id: 'steam-duct', name: '316LN Steam Nozzle', shape: 'Tube', material: '316LN', pos: [0.23, 0.98, 0], rotDeg: [0, 0, 90], scale: [0.145, 0.31, 0.145], innerRadiusRatio: 0.82, tempK: 305, weldGroupId: 'reactor-vessel', isStatic: true },
      // Floor-bolted coaxial +X twin-bearing straddle turbine & axial generator stator casting with precision Graphite (C) bearings (3.2 mm radial, ±4.0 mm axial!)
      { id: 'turb-base', name: 'Fe Turbine Skid Plate', shape: 'Box', material: 'Fe', pos: [0.98, 0.03, 0], scale: [0.36, 0.03, 0.20], weldGroupId: 'turb-frame', isStatic: true },
      { id: 'turb-stand-f', name: 'Fe Front Bearing Pedestal', shape: 'Box', material: 'Fe', pos: [0.78, 0.38, 0], scale: [0.044, 0.33, 0.11], weldGroupId: 'turb-frame', isStatic: true },
      { id: 'turb-stand-r', name: 'Fe Rear Bearing Pedestal', shape: 'Box', material: 'Fe', pos: [0.98, 0.38, 0], scale: [0.044, 0.33, 0.11], weldGroupId: 'turb-frame', isStatic: true },
      { id: 'turb-bear-f', name: 'Graphite Front Turbine Bearing', shape: 'Tube', material: 'C', pos: [0.78, 0.78, 0], rotDeg: [0, 0, 90], scale: [0.082, 0.045, 0.082], innerRadiusRatio: 0.600, weldGroupId: 'turb-frame', isStatic: true },
      { id: 'turb-bear-r', name: 'Graphite Rear Turbine Bearing', shape: 'Tube', material: 'C', pos: [0.98, 0.78, 0], rotDeg: [0, 0, 90], scale: [0.082, 0.045, 0.082], innerRadiusRatio: 0.600, weldGroupId: 'turb-frame', isStatic: true },
      { id: 'gen-stand', name: 'Fe Generator Stator Pedestal', shape: 'Box', material: 'Fe', pos: [1.26, 0.31, 0], scale: [0.05, 0.27, 0.14], weldGroupId: 'turb-frame', isStatic: true },
      { id: 'gen-mag', name: 'Nd₂Fe₁₄B Generator Stator', shape: 'Box', material: 'Nd2Fe14B', pos: [1.26, 0.78, 0], scale: [0.05, 0.22, 0.22], magnetizationT: [1.3, 0, 0], weldGroupId: 'turb-frame', isStatic: true },
      // Low-inertia coaxial +X Ti/Al/Cu turbine rotor with thrust collars (±4.0 mm axial!) + 6 pitched chiral Al blades!
      { id: 'turb-shaft', name: 'Ti Turbine Shaft', shape: 'Cylinder', material: 'Ti', pos: [0.87, 0.78, 0], rotDeg: [0, 0, 90], scale: [0.046, 0.26, 0.046], weldGroupId: 'turbine-rotor' },
      { id: 'turb-hub', name: 'Ti Turbine Rotor Hub', shape: 'Cylinder', material: 'Ti', pos: [0.66, 0.78, 0], rotDeg: [0, 0, 90], scale: [0.072, 0.048, 0.072], weldGroupId: 'turbine-rotor' },
      { id: 'turb-col-f', name: 'Ti Front Thrust Collar', shape: 'Cylinder', material: 'Ti', pos: [0.845, 0.78, 0], rotDeg: [0, 0, 90], scale: [0.068, 0.015, 0.068], weldGroupId: 'turbine-rotor' },
      { id: 'turb-col-r', name: 'Ti Rear Thrust Collar', shape: 'Cylinder', material: 'Ti', pos: [0.915, 0.78, 0], rotDeg: [0, 0, 90], scale: [0.068, 0.015, 0.068], weldGroupId: 'turbine-rotor' },
      ...[0, 1, 2, 3, 4, 5].map((k) => {
        const deg = k * 60;
        const rad = (deg * Math.PI) / 180;
        const rMid = 0.200;
        return {
          id: `blade-${k + 1}`,
          name: `Turbine Blade ${k + 1}`,
          shape: 'Blade',
          material: 'Al',
          pos: [0.65, Number((0.78 + rMid * Math.cos(rad)).toFixed(4)), Number((rMid * Math.sin(rad)).toFixed(4))],
          rotDeg: [deg, 0, 0],
          scale: [0.026, 0.155, 0.060],
          weldGroupId: 'turbine-rotor'
        };
      }),
      { id: 'gen-disk', name: 'Cu Generator Disk', shape: 'Cylinder', material: 'Cu', pos: [1.075, 0.78, 0], rotDeg: [0, 0, 90], scale: [0.18, 0.015, 0.18], weldGroupId: 'turbine-rotor' },
      // Separate UO2 fuel assemblies submerged cleanly inside rx-wall liquid water (y=0.15..0.85, strictly below
      // the empty upper steam dome rx-dome & steam-duct at y=0.98 so cold water NEVER spills out when SCRAMmed!)
      { id: 'fuel-1', name: 'UO₂ Fuel Bundle A', shape: 'Cylinder', material: 'UO2', pos: [-0.238, 0.50, 0.123], scale: [0.115, 0.35, 0.115], tempK: 305, isStatic: true },
      { id: 'fuel-2', name: 'UO₂ Fuel Bundle B', shape: 'Cylinder', material: 'UO2', pos: [-0.662, 0.50, 0.123], scale: [0.115, 0.35, 0.115], tempK: 305, isStatic: true },
      { id: 'fuel-3', name: 'UO₂ Fuel Bundle C', shape: 'Cylinder', material: 'UO2', pos: [-0.45, 0.50, -0.245], scale: [0.115, 0.35, 0.115], tempK: 305, isStatic: true }
    ]
  };

  // 4. Magnetic Confinement Fusion Tokamak (Thermally isolated 4.2 K Nb3Sn TF coils wrapping cleanly around 900 K W/Li vessel across a real vacuum cryostat gap!)
  const tokamakParts = [
    // Cryogenic superconducting magnet assembly (4.2 K -> stays < Tc=18.3 K steady-state unless actively torched!)
    { id: 'cryo-base', name: '316LN Cryostat Base', shape: 'Cylinder', material: '316LN', pos: [0, 0.07, 0], scale: [0.68, 0.07, 0.68], tempK: 4.2, weldGroupId: 'tokamak-cryo', isStatic: true },
    { id: 'solenoid', name: 'Nb₃Sn Central Solenoid', shape: 'Cylinder', material: 'Nb3Sn', pos: [0, 0.82, 0], scale: [0.25, 0.69, 0.25], tempK: 4.2, coilCurrentA: 4.5e5, weldGroupId: 'tokamak-cryo', isStatic: true },
    // Separate floor-grounded hot W first wall + Li breeding blanket (supported on 4 piers at 22.5°+90°k cleanly midway between TF coils!)
    ...[0, 1, 2, 3].map((idx) => {
      const deg = 22.5 + idx * 90;
      const a = (deg * Math.PI) / 180;
      const rLeg = 0.885;
      return {
        id: `vessel-leg-${idx + 1}`,
        name: `316LN Vessel Pier ${idx + 1}`,
        shape: 'Box',
        material: '316LN',
        pos: [Number((Math.cos(a) * rLeg).toFixed(3)), 0.34, Number((Math.sin(a) * rLeg).toFixed(3))],
        rotDeg: [0, -deg, 0],
        scale: [0.045, 0.34, 0.045],
        tempK: 450,
        weldGroupId: 'tokamak-vessel',
        isStatic: true
      };
    }),
    { id: 'plasma-vessel', name: 'W/316LN Plasma Torus Chamber', shape: 'Torus', material: 'W', pos: [0, 0.82, 0], scale: [0.90, 0.22, 0.90], innerRadiusRatio: 0.68, tempK: 900, cavityFill: 'dt_plasma', weldGroupId: 'tokamak-vessel', isStatic: true },
    { id: 'blanket-outer', name: 'LiF Breeding Blanket Ring', shape: 'Tube', material: 'LiF', pos: [0, 0.82, 0], scale: [0.92, 0.16, 0.92], innerRadiusRatio: 0.92, tempK: 650, weldGroupId: 'tokamak-vessel', isStatic: true }
  ];
  // 8 symmetric cryogenic Nb3Sn toroidal field coils vaulted onto the central solenoid (3.8+ cm vacuum gap around plasma vessel!)
  // Under extrinsic XYZ (`Rz * Ry * Rx`) `eulerDegToQuat`, `rotDeg: [90, -degY, 0]` aligns every Torus hole axis strictly with phiHat = (-sin(ang), 0, cos(ang))!
  for (let k = 0; k < 8; k += 1) {
    const ang = (k / 8) * Math.PI * 2;
    const degY = (k / 8) * 360;
    const rCoil = 0.68;
    tokamakParts.push({
      id: `tf-coil-${k + 1}`,
      name: `Nb₃Sn TF Coil ${k + 1}`,
      shape: 'Torus',
      material: 'Nb3Sn',
      pos: [Math.cos(ang) * rCoil, 0.82, Math.sin(ang) * rCoil],
      rotDeg: [90, -degY, 0],
      scale: [0.58, 0.085, 0.58],
      tempK: 4.2,
      coilCurrentA: 8.5e5,
      weldGroupId: 'tokamak-cryo',
      isStatic: true
    });
  }
  const fusionTokamak = {
    id: 'fusion-tokamak',
    name: '4. Magnetic Fusion Tokamak (Nb₃Sn + D-T)',
    description: '8 cryogenic Nb₃Sn superconducting Torus coils (4.2 K < Tc) generate a real 3D toroidal B-field via GPU Ampere PDE; live 1/B² Braginskii confinement sustains Eshkol Chebyshev Bosch-Hale D-T fusion inside the W/Li torus. Heat a coil above Tc with the Torch to trigger a real quench!',
    environment: 'earth_lab',
    parts: tokamakParts
  };

  // Helper: build an emergent reciprocating piston + precision Graphite-bushed con-rod + crankshaft + twin Graphite main bearings!
  // Precision radial clearances: 3.2 mm main/big-end/small-end, 3.4 mm piston-bore (strictly > ghat=2.0 mm so zero 360-deg pinch!),
  // exact kinematically matched initial velocities (zero step-0 impact!), and balanced Fe flywheel/conrod (~3.5:1 mass ratio).
  function buildReciprocatingEngineCore({
    prefix,
    cylMat = 'Fe',
    pistonMat = 'Al',
    cavityFill = 'fuel_air',
    cylTempK = 380,
    pistonY = 0.90,
    crankY = 0.38,
    crankR = 0.15,
    flywheelR = 0.30,
    flywheelHy = 0.036,
    initOmega = 10.0,
    crankPinSign = 1,
    initPistonVy = null,
    headInnerRadiusRatio = 0,
    extraParts = []
  }) {
    const crankPinX = crankPinSign * crankR;
    const crankPinY = crankY;
    const rodLen = Math.hypot(crankPinX, pistonY - crankPinY);
    const rodMidX = 0.5 * crankPinX;
    const rodMidY = 0.5 * (crankPinY + pistonY);
    const rodTiltDeg = (Math.atan2(crankPinX, pistonY - crankPinY) * 180) / Math.PI;
    // Exact rigid-body velocity matching at 3/9 o'clock horizontal crank: v_pin_y = v_wrist_y = crankPinSign * crankR * initOmega, omega_rod = 0!
    const exactVy = Number.isFinite(initPistonVy) ? initPistonVy : (crankPinSign * crankR * initOmega);
    return [
      // Open-sump engine bed rails (clear outside r=0.355 m flywheel!) + cross-ties + precision Graphite (C) 3-bearing straddle main bearings (ZERO cantilever shaft tilt!) + cylinder risers
      { id: `${prefix}-base-l`, name: `${cylMat} Bed Rail L`, shape: 'Box', material: cylMat, pos: [-0.46, 0.05, -0.11], scale: [0.09, 0.05, 0.39], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-base-r`, name: `${cylMat} Bed Rail R`, shape: 'Box', material: cylMat, pos: [0.46, 0.05, -0.11], scale: [0.09, 0.05, 0.39], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-tie-f`, name: 'Front Cross-Tie', shape: 'Box', material: cylMat, pos: [0, 0.05, 0.190], scale: [0.40, 0.05, 0.050], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-tie-r`, name: 'Rear Cross-Tie', shape: 'Box', material: cylMat, pos: [0, 0.05, -0.190], scale: [0.40, 0.05, 0.050], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-tie-fly`, name: 'Flywheel Outboard Cross-Tie', shape: 'Box', material: cylMat, pos: [0, 0.05, -0.475], scale: [0.40, 0.05, 0.042], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-mb-f`, name: 'Front Graphite Main Bearing', shape: 'Tube', material: 'C', pos: [0, crankY, 0.190], rotDeg: [90, 0, 0], scale: [0.098, 0.048, 0.098], innerRadiusRatio: 0.604, tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-mb-r`, name: 'Rear Graphite Main Bearing', shape: 'Tube', material: 'C', pos: [0, crankY, -0.190], rotDeg: [90, 0, 0], scale: [0.098, 0.048, 0.098], innerRadiusRatio: 0.604, tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-mb-fly`, name: 'Outboard Flywheel Graphite Bearing', shape: 'Tube', material: 'C', pos: [0, crankY, -0.475], rotDeg: [90, 0, 0], scale: [0.098, 0.042, 0.098], innerRadiusRatio: 0.604, tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-col-f`, name: 'Front Block Post', shape: 'Box', material: cylMat, pos: [0, 0.195, 0.190], scale: [0.085, 0.105, 0.046], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-col-r`, name: 'Rear Block Post', shape: 'Box', material: cylMat, pos: [0, 0.195, -0.190], scale: [0.085, 0.105, 0.046], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-col-fly`, name: 'Outboard Flywheel Pedestal', shape: 'Box', material: cylMat, pos: [0, 0.195, -0.475], scale: [0.085, 0.105, 0.042], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-riser-f`, name: 'Front Cylinder Support Column', shape: 'Box', material: cylMat, pos: [0, 0.62, 0.232], scale: [0.085, 0.165, 0.032], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-riser-r`, name: 'Rear Cylinder Support Column', shape: 'Box', material: cylMat, pos: [0, 0.62, -0.232], scale: [0.085, 0.165, 0.032], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      // Two-zone seamless cylinder bore: lower skirt (y=0.75..1.11) holds ambient 1-atm air below piston crown (ZERO crankcase blast on conrod/crank!),
      // upper expansion/combustion chamber (y=1.11..1.49) holds pressurized H2O steam or fuel-air strictly ABOVE the piston crown!
      { id: `${prefix}-cyl-lower`, name: `${cylMat} Lower Cylinder Skirt`, shape: 'Tube', material: cylMat, pos: [0, 0.93, 0], scale: [0.27, 0.18, 0.27], innerRadiusRatio: 0.74, cavityFill: 'none', tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      { id: `${prefix}-cyl`, name: `${cylMat} Upper Cylinder Chamber`, shape: 'Tube', material: cylMat, pos: [0, 1.30, 0], scale: [0.27, 0.19, 0.27], innerRadiusRatio: 0.74, cavityFill, tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      headInnerRadiusRatio > 0
        ? { id: `${prefix}-head`, name: `${cylMat} Cylinder Head`, shape: 'Tube', material: cylMat, pos: [0, 1.56, 0], scale: [0.30, 0.09, 0.30], innerRadiusRatio: headInnerRadiusRatio, tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true }
        : { id: `${prefix}-head`, name: `${cylMat} Cylinder Head`, shape: 'Cylinder', material: cylMat, pos: [0, 1.56, 0], scale: [0.30, 0.09, 0.30], tempK: cylTempK, weldGroupId: `${prefix}-block`, isStatic: true },
      // Full-circle dynamically balanced Fe crankshaft straddle-supported across 3 Graphite main bearings + straddled W flywheel!
      { id: `${prefix}-cj-f`, name: 'Crankshaft Journal F', shape: 'Cylinder', material: 'Fe', pos: [0, crankY, 0.210], rotDeg: [90, 0, 0], scale: [0.056, 0.145, 0.056], tempK: cylTempK, weldGroupId: `${prefix}-crank`, initAngVel: [0, 0, initOmega] },
      { id: `${prefix}-cj-r`, name: 'Crankshaft Journal R', shape: 'Cylinder', material: 'Fe', pos: [0, crankY, -0.320], rotDeg: [90, 0, 0], scale: [0.056, 0.220, 0.056], tempK: cylTempK, weldGroupId: `${prefix}-crank`, initAngVel: [0, 0, initOmega] },
      { id: `${prefix}-web-f`, name: 'Balanced Crank Disc Front', shape: 'Cylinder', material: 'Fe', pos: [0, crankY, 0.112], rotDeg: [90, 0, 0], scale: [crankR + 0.060, 0.024, crankR + 0.060], tempK: cylTempK, weldGroupId: `${prefix}-crank`, initAngVel: [0, 0, initOmega] },
      { id: `${prefix}-web-r`, name: 'Balanced Crank Disc Rear', shape: 'Cylinder', material: 'Fe', pos: [0, crankY, -0.112], rotDeg: [90, 0, 0], scale: [crankR + 0.060, 0.024, crankR + 0.060], tempK: cylTempK, weldGroupId: `${prefix}-crank`, initAngVel: [0, 0, initOmega] },
      { id: `${prefix}-cpin`, name: 'Crankpin', shape: 'Cylinder', material: 'Fe', pos: [crankPinX, crankPinY, 0], rotDeg: [90, 0, 0], scale: [0.044, 0.115, 0.044], tempK: cylTempK, weldGroupId: `${prefix}-crank`, initAngVel: [0, 0, initOmega] },
      { id: `${prefix}-fly`, name: 'W Balanced Flywheel', shape: 'Cylinder', material: 'W', pos: [0, crankY, -0.350], rotDeg: [90, 0, 0], scale: [flywheelR, flywheelHy, flywheelR], tempK: cylTempK, weldGroupId: `${prefix}-crank`, initAngVel: [0, 0, initOmega] },
      // Sturdy Fe-beam Connecting Rod with precision Graphite (C) big-end & small-end bushings (3.23 mm radial, ±6.0 mm full-circle axial capture!)
      { id: `${prefix}-rod-big`, name: 'Con-Rod Graphite Big-End', shape: 'Tube', material: 'C', pos: [crankPinX, crankPinY, 0], rotDeg: [90, 0, 0], scale: [0.082, 0.082, 0.082], innerRadiusRatio: 0.576, tempK: cylTempK, weldGroupId: `${prefix}-conrod`, initVel: [0, exactVy, 0] },
      { id: `${prefix}-rod-arm`, name: 'Con-Rod Fe Beam', shape: 'Box', material: 'Fe', pos: [rodMidX, rodMidY, 0], rotDeg: [0, 0, rodTiltDeg], scale: [0.044, Math.max(0.06, 0.5 * rodLen - 0.064), 0.044], tempK: cylTempK, weldGroupId: `${prefix}-conrod`, initVel: [0, exactVy, 0] },
      { id: `${prefix}-rod-sm`, name: 'Con-Rod Graphite Small-End', shape: 'Tube', material: 'C', pos: [0, pistonY, 0], rotDeg: [90, 0, 0], scale: [0.068, 0.048, 0.068], innerRadiusRatio: 0.577, tempK: cylTempK, weldGroupId: `${prefix}-conrod`, initVel: [0, exactVy, 0] },
      // Sliding Piston with precision 3.4 mm bore fit & full-height straddling wrist-pin bosses (±4.0 mm top-and-bottom Z capture!)
      { id: `${prefix}-piston`, name: `${pistonMat} Piston Crown`, shape: 'Cylinder', material: pistonMat, pos: [0, pistonY + 0.165, 0], scale: [0.1964, 0.065, 0.1964], tempK: cylTempK, weldGroupId: `${prefix}-piston`, initVel: [0, exactVy, 0] },
      { id: `${prefix}-wpin`, name: 'Piston Wrist Pin', shape: 'Cylinder', material: 'Fe', pos: [0, pistonY, 0], rotDeg: [90, 0, 0], scale: [0.036, 0.105, 0.036], tempK: cylTempK, weldGroupId: `${prefix}-piston`, initVel: [0, exactVy, 0] },
      { id: `${prefix}-skirt-f`, name: 'Piston Boss F', shape: 'Box', material: pistonMat, pos: [0, pistonY + 0.060, 0.072], scale: [0.064, 0.125, 0.020], tempK: cylTempK, weldGroupId: `${prefix}-piston`, initVel: [0, exactVy, 0] },
      { id: `${prefix}-skirt-r`, name: 'Piston Boss R', shape: 'Box', material: pistonMat, pos: [0, pistonY + 0.060, -0.072], scale: [0.064, 0.125, 0.020], tempK: cylTempK, weldGroupId: `${prefix}-piston`, initVel: [0, exactVy, 0] },
      ...extraParts
    ];
  }

  // 5. Reciprocating Uniflow Steam Engine with real 90-deg Stephenson Eccentric Gate Valve (ZERO role tags!)
  // Boiler feeds steam through a split steam chest; a 90-deg-phased eccentric on the crankshaft drives a solid Cu
  // gate spool that physically opens the steam passage on the power downstroke and seals it shut on the return upstroke!
  const stmEccX = 0.0;
  const stmEccY = 0.38 - 0.135;
  const stmValX = -0.37;
  const stmValPinY = 0.94;
  const stmVrodLen = Math.hypot(stmValX - stmEccX, stmValPinY - stmEccY);
  const stmVrodTiltDeg = (Math.atan2(stmEccX - stmValX, stmValPinY - stmEccY) * 180) / Math.PI;
  const stmOmega = 16.0;
  const stmValInitVy = ((stmValX - stmEccX) * (0.135 * stmOmega)) / (stmValPinY - stmEccY);
  const steamEngine = {
    id: 'steam-piston-engine',
    name: '5. Reciprocating Steam Engine',
    description: 'Glowing C firebox heats a Cu H₂O boiler (~475 K compressible wet steam); a real 90°-phased Stephenson eccentric gate valve opens live steam on the downstroke and seals shut on the upstroke while twin BDC uniflow exhaust ports vent cleanly across sustained multi-revolution cycles.',
    environment: 'earth_lab',
    parts: buildReciprocatingEngineCore({
      prefix: 'stm',
      cylMat: 'Fe',
      pistonMat: 'Al',
      cavityFill: 'none',
      cylTempK: 415,
      pistonY: 0.90,
      crankR: 0.15,
      flywheelR: 0.355,
      flywheelHy: 0.060,
      initOmega: stmOmega,
      crankPinSign: -1,
      extraParts: [
        { id: 'stm-firebox', name: 'Hot Carbon Firebox', shape: 'Box', material: 'C', pos: [-0.78, 0.235, 0], scale: [0.32, 0.235, 0.30], tempK: 1280, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-boiler', name: 'Cu Steam Boiler Vessel', shape: 'Tube', material: 'Cu', pos: [-0.78, 0.96, 0], scale: [0.32, 0.50, 0.32], innerRadiusRatio: 0.78, cavityFill: 'h2o', tempK: 455, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-boiler-lid', name: 'Cu Boiler Pressure Cap', shape: 'Cylinder', material: 'Cu', pos: [-0.78, 1.49, 0], scale: [0.33, 0.04, 0.33], tempK: 450, weldGroupId: 'stm-block', isStatic: true },
        // Split Cu steam inlet pipes + static Fe steam-chest front/back walls + twin C vertical valve guides (offset cleanly at z=+0.33 vs vrod at z=+0.435!)
        { id: 'stm-pipe', name: 'Cu Boiler Outlet Pipe', shape: 'Tube', material: 'Cu', pos: [-0.525, 1.375, 0], rotDeg: [0, 0, 90], scale: [0.072, 0.080, 0.072], innerRadiusRatio: 0.76, cavityFill: 'none', tempK: 455, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-pipe-r', name: 'Cu Cylinder Admission Pipe', shape: 'Tube', material: 'Cu', pos: [-0.230, 1.375, 0], rotDeg: [0, 0, 90], scale: [0.072, 0.065, 0.072], innerRadiusRatio: 0.76, cavityFill: 'none', tempK: 455, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-chest-f', name: 'Fe Steam Chest Wall F', shape: 'Box', material: 'Fe', pos: [-0.37, 1.40, 0.105], scale: [0.095, 0.10, 0.025], tempK: 450, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-chest-r', name: 'Fe Steam Chest Wall R', shape: 'Box', material: 'Fe', pos: [-0.37, 1.40, -0.105], scale: [0.095, 0.10, 0.025], tempK: 450, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-chest-top', name: 'Fe Steam Chest Bonnet', shape: 'Box', material: 'Fe', pos: [-0.37, 1.515, 0], scale: [0.095, 0.025, 0.125], tempK: 450, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-vbrkt-lo', name: 'Fe Lower Valve Guide Bracket', shape: 'Box', material: 'Fe', pos: [-0.465, 0.78, 0.165], scale: [0.045, 0.042, 0.175], tempK: 415, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-vguide-lo', name: 'Graphite Lower Valve Guide', shape: 'Tube', material: 'C', pos: [stmValX, 0.78, 0.330], scale: [0.062, 0.060, 0.062], innerRadiusRatio: 0.585, tempK: 415, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-vbrkt-hi', name: 'Fe Upper Valve Guide Bracket', shape: 'Box', material: 'Fe', pos: [-0.465, 1.59, 0.165], scale: [0.045, 0.065, 0.175], tempK: 415, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-vguide-hi', name: 'Graphite Upper Valve Guide', shape: 'Tube', material: 'C', pos: [stmValX, 1.62, 0.330], scale: [0.062, 0.055, 0.062], innerRadiusRatio: 0.585, tempK: 415, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-exhaust', name: 'Fe BDC Uniflow Exhaust Port E', shape: 'Tube', material: 'Fe', pos: [0.34, 1.09, 0], rotDeg: [0, 0, 90], scale: [0.118, 0.13, 0.118], innerRadiusRatio: 0.80, tempK: 390, weldGroupId: 'stm-block', isStatic: true },
        { id: 'stm-exhaust-r', name: 'Fe BDC Uniflow Exhaust Port R', shape: 'Tube', material: 'Fe', pos: [0, 1.09, -0.34], rotDeg: [90, 0, 0], scale: [0.118, 0.13, 0.118], innerRadiusRatio: 0.80, tempK: 390, weldGroupId: 'stm-block', isStatic: true },
        // 90-deg phased Stephenson Eccentric mounted on front of stm-crank (eccentric pin plane z=+0.435, 73+ mm clear of vstem at z=+0.330!)
        { id: 'stm-ecc-web', name: 'Fe Stephenson Eccentric Disc', shape: 'Cylinder', material: 'Fe', pos: [0, 0.38, 0.365], rotDeg: [90, 0, 0], scale: [0.180, 0.015, 0.180], tempK: 415, weldGroupId: 'stm-crank', initAngVel: [0, 0, stmOmega] },
        { id: 'stm-ecc-pin', name: 'Fe Eccentric Crankpin', shape: 'Cylinder', material: 'Fe', pos: [stmEccX, stmEccY, 0.435], rotDeg: [90, 0, 0], scale: [0.032, 0.068, 0.032], tempK: 415, weldGroupId: 'stm-crank', initAngVel: [0, 0, stmOmega] },
        { id: 'stm-ecc-cap', name: 'Fe Eccentric Thrust Cap', shape: 'Cylinder', material: 'Fe', pos: [stmEccX, stmEccY, 0.496], rotDeg: [90, 0, 0], scale: [0.056, 0.012, 0.056], tempK: 415, weldGroupId: 'stm-crank', initAngVel: [0, 0, stmOmega] },
        // Eccentric Connecting Rod (stm-vrod — Body 4, cleanly in plane z=+0.435!)
        { id: 'stm-vrod-big', name: 'Eccentric Rod Big-End', shape: 'Tube', material: 'C', pos: [stmEccX, stmEccY, 0.435], rotDeg: [90, 0, 0], scale: [0.060, 0.040, 0.060], innerRadiusRatio: 0.592, tempK: 415, weldGroupId: 'stm-vrod', initVel: [0, stmValInitVy * 0.5, 0] },
        { id: 'stm-vrod-arm', name: 'Eccentric Rod Beam', shape: 'Box', material: 'Al', pos: [0.5 * (stmEccX + stmValX), 0.5 * (stmEccY + stmValPinY), 0.435], rotDeg: [0, 0, stmVrodTiltDeg], scale: [0.024, Math.max(0.06, 0.5 * stmVrodLen - 0.052), 0.024], tempK: 415, weldGroupId: 'stm-vrod', initVel: [0, stmValInitVy * 0.5, 0] },
        { id: 'stm-vrod-sm', name: 'Eccentric Rod Small-End', shape: 'Tube', material: 'C', pos: [stmValX, stmValPinY, 0.435], rotDeg: [90, 0, 0], scale: [0.054, 0.036, 0.054], innerRadiusRatio: 0.585, tempK: 415, weldGroupId: 'stm-vrod', initVel: [0, stmValInitVy * 0.5, 0] },
        // Sliding Cu Steam Gate Valve Assembly (stm-valve — Body 5: vertical stem at z=+0.330, pin out to z=+0.495, Cu gate spool at z=0!)
        { id: 'stm-vstem', name: 'Al Valve Guide Stem', shape: 'Cylinder', material: 'Al', pos: [stmValX, 1.18, 0.330], scale: [0.032, 0.62, 0.032], tempK: 415, weldGroupId: 'stm-valve', initVel: [0, stmValInitVy, 0] },
        { id: 'stm-vpin', name: 'Fe Valve Wrist Pin', shape: 'Cylinder', material: 'Fe', pos: [stmValX, stmValPinY, 0.405], rotDeg: [90, 0, 0], scale: [0.028, 0.088, 0.028], tempK: 415, weldGroupId: 'stm-valve', initVel: [0, stmValInitVy, 0] },
        { id: 'stm-vpin-cap', name: 'Fe Valve Pin Cap', shape: 'Cylinder', material: 'Fe', pos: [stmValX, stmValPinY, 0.496], rotDeg: [90, 0, 0], scale: [0.048, 0.012, 0.048], tempK: 415, weldGroupId: 'stm-valve', initVel: [0, stmValInitVy, 0] },
        { id: 'stm-varm', name: 'Al Valve Yoke Arm', shape: 'Box', material: 'Al', pos: [stmValX, stmValPinY, 0.165], scale: [0.030, 0.024, 0.175], tempK: 415, weldGroupId: 'stm-valve', initVel: [0, stmValInitVy, 0] },
        { id: 'stm-vpost', name: 'Cu Valve Spool Stem', shape: 'Box', material: 'Cu', pos: [stmValX, 1.055, 0], scale: [0.030, 0.115, 0.030], tempK: 430, weldGroupId: 'stm-valve', initVel: [0, stmValInitVy, 0] },
        { id: 'stm-vspool', name: 'Cu Steam Cutoff Gate Spool', shape: 'Box', material: 'Cu', pos: [stmValX, 1.17, 0], scale: [0.064, 0.082, 0.064], tempK: 450, weldGroupId: 'stm-valve', initVel: [0, stmValInitVy, 0] }
      ]
    })
  };

  // 6. 2-Stroke Combustion Engine (crankPinSign=+1 starts on compression upstroke -> ambient 300 K galvanic W spark ignites right at TDC -> forward power stroke + Schnurle BDC blowdown/scavenge!)
  const twoStrokeEngine = {
    id: 'two-stroke-engine',
    name: '6. 2-Stroke Combustion Engine',
    description: 'Al cylinder bore with cool stoichiometric fuel-air scavenge plenum, Schnürle higher-edge BDC exhaust port for clean blowdown before scavenging, onboard Li|LiF|CoO₂ galvanic ignition stack heating an ambient W spark electrode inside a SiO₂ insulator, and straddle-supported W flywheel sustaining multi-revolution combustion.',
    environment: 'earth_lab',
    parts: buildReciprocatingEngineCore({
      prefix: 'ic2',
      cylMat: 'Al',
      pistonMat: 'Al',
      cavityFill: 'fuel_air',
      cylTempK: 425,
      pistonY: 0.90,
      crankR: 0.15,
      flywheelR: 0.355,
      flywheelHy: 0.075,
      initOmega: 22.0,
      crankPinSign: 1,
      headInnerRadiusRatio: 0.30,
      extraParts: [
        // Real 8.5:1 Otto squish-band combustion chamber (bottom y=1.340 matching diesel compression ratio, framing central W spark plug cleanly!)
        { id: 'ic2-squish-l', name: 'Al Head Squish Band L', shape: 'Box', material: 'Al', pos: [-0.119, 1.415, 0], scale: [0.070, 0.075, 0.096], tempK: 425, weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-squish-r', name: 'Al Head Squish Band R', shape: 'Box', material: 'Al', pos: [0.140, 1.415, 0], scale: [0.049, 0.075, 0.096], tempK: 425, weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-squish-f', name: 'Al Head Squish Band F', shape: 'Box', material: 'Al', pos: [0, 1.415, 0.119], scale: [0.080, 0.075, 0.070], tempK: 425, weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-squish-b', name: 'Al Head Squish Band B', shape: 'Box', material: 'Al', pos: [0, 1.415, -0.119], scale: [0.080, 0.075, 0.070], tempK: 425, weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-ign-pad', name: 'Al₂O₃ Battery Pedestal', shape: 'Box', material: 'Al2O3', pos: [-0.70, 0.41, 0], scale: [0.36, 0.289, 0.14], weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-ign-an', name: 'Li Ignition Anode', shape: 'Box', material: 'Li', pos: [-0.46, 0.82, 0], scale: [0.12, 0.12, 0.12], weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-ign-el', name: 'LiF Ignition Electrolyte', shape: 'Box', material: 'LiF', pos: [-0.70, 0.82, 0], scale: [0.119, 0.119, 0.119], weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-ign-ca', name: 'CoO₂ Ignition Cathode', shape: 'Box', material: 'CoO2', pos: [-0.94, 0.82, 0], scale: [0.12, 0.12, 0.12], weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-ign-gnd', name: 'Al Ground Return Strap', shape: 'Box', material: 'Al', pos: [-0.295, 0.82, 0], scale: [0.055, 0.08, 0.08], tempK: 425, weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-ign-riser', name: 'Cu HT Ignition Riser', shape: 'Box', material: 'Cu', pos: [-0.94, 1.41, 0], scale: [0.055, 0.47, 0.055], weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-ign-bus', name: 'Cu Ignition Lead', shape: 'Box', material: 'Cu', pos: [-0.52, 1.88, 0], scale: [0.475, 0.04, 0.055], weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-plug-iso', name: 'SiO₂ Spark Insulator', shape: 'Tube', material: 'SiO2', pos: [0, 1.69, 0], scale: [0.092, 0.20, 0.092], innerRadiusRatio: 0.54, weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-plug-gnd', name: 'W Spark Ground Electrode', shape: 'Box', material: 'W', pos: [0.069, 1.440, 0], scale: [0.021, 0.050, 0.048], tempK: 425, weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-plug-tip', name: 'W Spark Electrode', shape: 'Cylinder', material: 'W', pos: [0, 1.68, 0], scale: [0.048, 0.26, 0.048], tempK: 300, weldGroupId: 'ic2-plug', isStatic: true },
        { id: 'ic2-exhaust', name: 'Fe BDC Exhaust Port', shape: 'Tube', material: 'Fe', pos: [0.34, 1.06, 0], rotDeg: [0, 0, 90], scale: [0.105, 0.13, 0.105], innerRadiusRatio: 0.80, tempK: 425, weldGroupId: 'ic2-block', isStatic: true },
        { id: 'ic2-intake', name: 'Al₂O₃ Fuel-Air Scavenge Port', shape: 'Tube', material: 'Al2O3', pos: [-0.39, 1.05, 0], rotDeg: [0, 0, 90], scale: [0.112, 0.18, 0.112], innerRadiusRatio: 0.80, cavityFill: 'fuel_air', tempK: 340, weldGroupId: 'ic2-block', isStatic: true }
      ]
    })
  };

  // 7. 4-Stroke Timing-Gear Combustion Engine (meshing 2:1 8T/16T timing gears cleanly forward of block risers + straddled W flywheel!)
  const fourStrokeEngine = {
    id: 'four-stroke-engine',
    name: '7. 4-Stroke Combustion Engine (2:1 Timing Gears)',
    description: 'Physical piston-conrod-crankshaft coupled via tooth-meshing 2:1 (8T→16T) timing Gears to a half-speed Fe camshaft in precision Graphite Tube bearings, with ambient galvanic W spark electrode igniting GPU Arrhenius fuel-air combustion.',
    environment: 'earth_lab',
    parts: buildReciprocatingEngineCore({
      prefix: 'ic4',
      cylMat: 'Al',
      pistonMat: 'Al',
      cavityFill: 'fuel_air',
      cylTempK: 425,
      pistonY: 0.90,
      crankR: 0.15,
      flywheelR: 0.355,
      flywheelHy: 0.075,
      initOmega: 22.0,
      crankPinSign: 1,
      headInnerRadiusRatio: 0.30,
      extraParts: [
        { id: 'ic4-gear-crank', name: 'Crank Timing Gear (8T)', shape: 'Gear', material: 'Fe', pos: [0, 0.38, 0.315], rotDeg: [90, 0, 0], scale: [0.16, 0.036, 0.16], teeth: 8, tempK: 425, weldGroupId: 'ic4-crank', initAngVel: [0, 0, 22.0] },
        { id: 'ic4-cam-post-f', name: 'Front Cam Bearing Pedestal', shape: 'Box', material: 'Al', pos: [0.41, 0.27, 0.20], scale: [0.068, 0.17, 0.042], tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-cam-post-r', name: 'Rear Cam Bearing Pedestal', shape: 'Box', material: 'Al', pos: [0.41, 0.27, 0.02], scale: [0.068, 0.17, 0.042], tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-cam-bear-f', name: 'Front Graphite Cam Bearing', shape: 'Tube', material: 'C', pos: [0.41, 0.51, 0.20], rotDeg: [90, 0, 0], scale: [0.090, 0.042, 0.090], innerRadiusRatio: 0.636, tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-cam-bear-r', name: 'Rear Graphite Cam Bearing', shape: 'Tube', material: 'C', pos: [0.41, 0.51, 0.02], rotDeg: [90, 0, 0], scale: [0.090, 0.042, 0.090], innerRadiusRatio: 0.636, tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-cam-shaft', name: 'Fe Camshaft', shape: 'Cylinder', material: 'Fe', pos: [0.41, 0.51, 0.145], rotDeg: [90, 0, 0], scale: [0.054, 0.210, 0.054], tempK: 425, weldGroupId: 'ic4-cam', initAngVel: [0, 0, -11.0] },
        { id: 'ic4-cam-collar', name: 'Fe Cam Rear Thrust Collar', shape: 'Cylinder', material: 'Fe', pos: [0.41, 0.51, -0.042], rotDeg: [90, 0, 0], scale: [0.078, 0.016, 0.078], tempK: 425, weldGroupId: 'ic4-cam', initAngVel: [0, 0, -11.0] },
        { id: 'ic4-cam-collar-f', name: 'Fe Cam Front Thrust Collar', shape: 'Cylinder', material: 'Fe', pos: [0.41, 0.51, 0.262], rotDeg: [90, 0, 0], scale: [0.078, 0.015, 0.078], tempK: 425, weldGroupId: 'ic4-cam', initAngVel: [0, 0, -11.0] },
        { id: 'ic4-gear-cam', name: 'Cam Timing Gear (16T)', shape: 'Gear', material: 'Al', pos: [0.41, 0.51, 0.315], rotDeg: [90, 0, 15], scale: [0.30, 0.036, 0.30], teeth: 16, tempK: 425, weldGroupId: 'ic4-cam', initAngVel: [0, 0, -11.0] },
        // Real 8.5:1 pent-roof squish-band combustion chamber (bottom y=1.340 matching diesel compression ratio, framing central W spark plug cleanly!)
        { id: 'ic4-squish-l', name: 'Al Head Squish Band L', shape: 'Box', material: 'Al', pos: [-0.119, 1.415, 0], scale: [0.070, 0.075, 0.096], tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-squish-r', name: 'Al Head Squish Band R', shape: 'Box', material: 'Al', pos: [0.140, 1.415, 0], scale: [0.049, 0.075, 0.096], tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-squish-f', name: 'Al Head Squish Band F', shape: 'Box', material: 'Al', pos: [0, 1.415, 0.119], scale: [0.080, 0.075, 0.070], tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-squish-b', name: 'Al Head Squish Band B', shape: 'Box', material: 'Al', pos: [0, 1.415, -0.119], scale: [0.080, 0.075, 0.070], tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-valve-in', name: 'Ti Intake Poppet Valve Seat', shape: 'Cone', material: 'Ti', pos: [-0.12, 1.52, 0], rotDeg: [180, 0, 0], scale: [0.045, 0.08, 0.045], tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-valve-ex', name: 'Ti Exhaust Poppet Valve Seat', shape: 'Cone', material: 'Ti', pos: [0.12, 1.52, 0], rotDeg: [180, 0, 0], scale: [0.045, 0.08, 0.045], tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-exhaust', name: 'Fe Side Exhaust Port', shape: 'Tube', material: 'Fe', pos: [0.34, 1.06, 0], rotDeg: [0, 0, 90], scale: [0.105, 0.13, 0.105], innerRadiusRatio: 0.80, tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-intake', name: 'Al₂O₃ Fuel-Air Intake Plenum', shape: 'Tube', material: 'Al2O3', pos: [-0.39, 1.05, 0], rotDeg: [0, 0, 90], scale: [0.112, 0.18, 0.112], innerRadiusRatio: 0.80, cavityFill: 'fuel_air', tempK: 340, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-ign-pad', name: 'Al₂O₃ Ignition Pedestal', shape: 'Box', material: 'Al2O3', pos: [-0.70, 0.41, 0], scale: [0.36, 0.289, 0.14], weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-ign-an', name: 'Li Ignition Anode', shape: 'Box', material: 'Li', pos: [-0.46, 0.82, 0], scale: [0.12, 0.12, 0.12], weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-ign-el', name: 'LiF Ignition Electrolyte', shape: 'Box', material: 'LiF', pos: [-0.70, 0.82, 0], scale: [0.119, 0.119, 0.119], weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-ign-ca', name: 'CoO₂ Ignition Cathode', shape: 'Box', material: 'CoO2', pos: [-0.94, 0.82, 0], scale: [0.12, 0.12, 0.12], weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-ign-gnd', name: 'Al Ground Strap', shape: 'Box', material: 'Al', pos: [-0.295, 0.82, 0], scale: [0.055, 0.08, 0.08], tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-ign-riser', name: 'Cu HT Ignition Riser', shape: 'Box', material: 'Cu', pos: [-0.94, 1.41, 0], scale: [0.055, 0.47, 0.055], weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-ign-bus', name: 'Cu Ignition Lead', shape: 'Box', material: 'Cu', pos: [-0.52, 1.88, 0], scale: [0.475, 0.04, 0.055], weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-plug-iso', name: 'SiO₂ Spark Insulator', shape: 'Tube', material: 'SiO2', pos: [0, 1.69, 0], scale: [0.092, 0.20, 0.092], innerRadiusRatio: 0.54, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-plug-gnd', name: 'W Spark Ground Electrode', shape: 'Box', material: 'W', pos: [0.069, 1.440, 0], scale: [0.021, 0.050, 0.048], tempK: 425, weldGroupId: 'ic4-block', isStatic: true },
        { id: 'ic4-spark', name: 'W Spark Electrode', shape: 'Cylinder', material: 'W', pos: [0, 1.68, 0], scale: [0.048, 0.26, 0.048], tempK: 300, weldGroupId: 'ic4-plug', isStatic: true }
      ]
    })
  };

  // 8. Diesel Compression-Ignition Engine (cool 410 K charge, ZERO spark plug, high-compression adiabatic auto-ignition + BDC exhaust & scavenge!)
  const dieselEngine = {
    id: 'diesel-engine',
    name: '8. Diesel Compression-Ignition Engine',
    description: 'Zero spark plug! Cool 410 K fuel-air charge inside a high-compression Fe cylinder is compressed adiabatically by a forged Al piston & straddle-supported W flywheel until GPU FVM compression heating crosses Arrhenius auto-ignition (~510 K), scavenging cleanly at BDC across multiple sustained revolutions.',
    environment: 'earth_lab',
    parts: buildReciprocatingEngineCore({
      prefix: 'dsl',
      cylMat: 'Fe',
      pistonMat: 'Al',
      cavityFill: 'fuel_air',
      cylTempK: 410,
      pistonY: 0.90,
      crankR: 0.15,
      flywheelR: 0.355,
      flywheelHy: 0.075,
      initOmega: 22.0,
      crankPinSign: 1,
      extraParts: [
        { id: 'dsl-balancer', name: 'W Front Harmonic Damper', shape: 'Cylinder', material: 'W', pos: [0, 0.38, 0.315], rotDeg: [90, 0, 0], scale: [0.22, 0.038, 0.22], tempK: 410, weldGroupId: 'dsl-crank', initAngVel: [0, 0, 22.0] },
        { id: 'dsl-comp-head', name: 'Fe High-Compression Head Plug', shape: 'Cylinder', material: 'Fe', pos: [0, 1.415, 0], scale: [0.194, 0.075, 0.194], tempK: 410, weldGroupId: 'dsl-block', isStatic: true },
        { id: 'dsl-exhaust', name: 'Fe BDC Exhaust Port', shape: 'Tube', material: 'Fe', pos: [0.34, 1.06, 0], rotDeg: [0, 0, 90], scale: [0.105, 0.13, 0.105], innerRadiusRatio: 0.80, tempK: 410, weldGroupId: 'dsl-block', isStatic: true },
        { id: 'dsl-intake', name: 'Al₂O₃ Scavenge Intake Plenum', shape: 'Tube', material: 'Al2O3', pos: [-0.39, 1.05, 0], rotDeg: [0, 0, 90], scale: [0.112, 0.18, 0.112], innerRadiusRatio: 0.80, cavityFill: 'fuel_air', tempK: 340, weldGroupId: 'dsl-block', isStatic: true },
        { id: 'dsl-inj', name: 'W High-Pressure Injector', shape: 'Cone', material: 'W', pos: [0, 1.80, 0], rotDeg: [180, 0, 0], scale: [0.055, 0.24, 0.055], tempK: 410, weldGroupId: 'dsl-block', isStatic: true }
      ]
    })
  };

  // Shared near-field blast witness props (24 parts) + spread-out 150 m .. 6.5 km first-principles test range
  // consumed by both Preset 9 (u235-critical-drop) and Preset 19 (thermonuclear-two-stage-drop).
  const buildCriticalNearFieldProps = (radialOffsetM = 0) => {
    const baseProps = [
      { id: 'witness-al', name: 'Al Witness Block (+X)', shape: 'Box', material: 'Al', pos: [0.34, 0.10, 0], scale: [0.05, 0.10, 0.05], isStatic: false },
      { id: 'witness-al-l', name: 'Al Witness Block (-X)', shape: 'Box', material: 'Al', pos: [-0.34, 0.10, 0], scale: [0.05, 0.10, 0.05], isStatic: false },
      // Outer X-axis domino slabs behind the Al witness blocks (shockwave + rigid-body chain knockdown)
      { id: 'domino-al-r', name: 'Al Blast Domino (+X)', shape: 'Box', material: 'Al', pos: [0.50, 0.145, 0], scale: [0.026, 0.145, 0.08], isStatic: false },
      { id: 'domino-al-l', name: 'Al Blast Domino (-X)', shape: 'Box', material: 'Al', pos: [-0.50, 0.145, 0], scale: [0.026, 0.145, 0.08], isStatic: false },
      // Back (-Z) two-tier Al/Cu block tower + SiO2 glass blast panel
      { id: 'tower-al-b-bot', name: 'Al Tower Base (-Z)', shape: 'Box', material: 'Al', pos: [0, 0.09, -0.35], scale: [0.055, 0.09, 0.055], isStatic: false },
      { id: 'tower-cu-b-top', name: 'Cu Tower Cap (-Z)', shape: 'Box', material: 'Cu', pos: [0, 0.24, -0.35], scale: [0.042, 0.06, 0.042], isStatic: false },
      { id: 'monolith-sio2-b', name: 'SiO2 Glass Panel (-Z)', shape: 'Box', material: 'SiO2', pos: [0, 0.135, -0.50], scale: [0.115, 0.135, 0.024], isStatic: false },
      // Front (+Z) flanked witness pillars + low SiO2 blast panel (preserves open camera sightline into bore)
      { id: 'pillar-al-fl', name: 'Al Witness Pillar (-X,+Z)', shape: 'Box', material: 'Al', pos: [-0.22, 0.11, 0.37], scale: [0.042, 0.11, 0.042], isStatic: false },
      { id: 'pillar-ti-fr', name: 'Ti Witness Pillar (+X,+Z)', shape: 'Box', material: 'Ti', pos: [0.22, 0.11, 0.37], scale: [0.042, 0.11, 0.042], isStatic: false },
      { id: 'monolith-sio2-f', name: 'SiO2 Glass Panel (+Z)', shape: 'Box', material: 'SiO2', pos: [0, 0.095, 0.52], scale: [0.115, 0.095, 0.024], isStatic: false },
      // Four diagonal metallic test drums around the perimeter
      { id: 'drum-al-pp', name: 'Al Test Drum (+X,+Z)', shape: 'Cylinder', material: 'Al', pos: [0.42, 0.12, 0.42], scale: [0.052, 0.12, 0.052], isStatic: false },
      { id: 'drum-al-np', name: 'Al Test Drum (-X,+Z)', shape: 'Cylinder', material: 'Al', pos: [-0.42, 0.12, 0.42], scale: [0.052, 0.12, 0.052], isStatic: false },
      { id: 'drum-fe-pn', name: 'Fe Test Drum (+X,-Z)', shape: 'Cylinder', material: 'Fe', pos: [0.42, 0.12, -0.42], scale: [0.052, 0.12, 0.052], isStatic: false },
      { id: 'drum-fe-nn', name: 'Fe Test Drum (-X,-Z)', shape: 'Cylinder', material: 'Fe', pos: [-0.42, 0.12, -0.42], scale: [0.052, 0.12, 0.052], isStatic: false },
      // Side stacked Al + Ti target crates
      { id: 'stack-al-rn-bot', name: 'Al Crate Base (+X,-Z)', shape: 'Box', material: 'Al', pos: [0.44, 0.07, -0.22], scale: [0.045, 0.07, 0.045], isStatic: false },
      { id: 'stack-ti-rn-top', name: 'Ti Crate Top (+X,-Z)', shape: 'Box', material: 'Ti', pos: [0.44, 0.20, -0.22], scale: [0.036, 0.06, 0.036], isStatic: false },
      { id: 'stack-al-ln-bot', name: 'Al Crate Base (-X,-Z)', shape: 'Box', material: 'Al', pos: [-0.44, 0.07, -0.22], scale: [0.045, 0.07, 0.045], isStatic: false },
      { id: 'stack-ti-ln-top', name: 'Ti Crate Top (-X,-Z)', shape: 'Box', material: 'Ti', pos: [-0.44, 0.20, -0.22], scale: [0.036, 0.06, 0.036], isStatic: false },
      // Outer blast-range structures (1.65-1.85 m away, outside the initial tight t=0 core voxel zone,
      // engulfed dynamically as the GPU radiation & supersonic shockwave domain expands outward!)
      { id: 'far-monolith-al-r', name: 'Far Al Monolith (+X)', shape: 'Box', material: 'Al', pos: [1.75, 0.22, 0.0], scale: [0.04, 0.22, 0.14], isStatic: false },
      { id: 'far-monolith-al-l', name: 'Far Al Monolith (-X)', shape: 'Box', material: 'Al', pos: [-1.75, 0.22, 0.0], scale: [0.04, 0.22, 0.14], isStatic: false },
      { id: 'far-window-sio2-b', name: 'Far SiO2 Blast Wall (-Z)', shape: 'Box', material: 'SiO2', pos: [0.0, 0.18, -1.75], scale: [0.22, 0.18, 0.025], isStatic: false },
      { id: 'far-window-sio2-f', name: 'Far SiO2 Blast Wall (+Z)', shape: 'Box', material: 'SiO2', pos: [0.0, 0.14, 1.85], scale: [0.22, 0.14, 0.025], isStatic: false },
      { id: 'far-pillar-ti-pn', name: 'Far Ti Tower (+X,-Z)', shape: 'Box', material: 'Ti', pos: [1.30, 0.24, -1.30], scale: [0.05, 0.24, 0.05], isStatic: false },
      { id: 'far-pillar-ti-nn', name: 'Far Ti Tower (-X,-Z)', shape: 'Box', material: 'Ti', pos: [-1.30, 0.24, -1.30], scale: [0.05, 0.24, 0.05], isStatic: false }
    ];
    if (!(radialOffsetM > 0)) return baseProps;
    return baseProps.map((p) => {
      const r = Math.hypot(p.pos[0], p.pos[2]);
      if (r < 1e-6 || r >= 1.0) return p;
      const s = (r + radialOffsetM) / r;
      return {
        ...p,
        pos: [
          Number((p.pos[0] * s).toFixed(4)),
          p.pos[1],
          Number((p.pos[2] * s).toFixed(4))
        ]
      };
    });
  };

  // Spread-out real-scale test range (150 m .. 6.5 km) built strictly from first-principles Gate 1-2
  // stoichiometric materials: fired clay brick (Al2FeSi4O13), timber wood (C10H14O5), clear silica glass (SiO2),
  // granite (KAlSi3O8), basalt (FeMgSiO4), limestone (CaCO3), concrete (Ca3SiO5), asphalt tarmac (C14H10Si2O4),
  // and structural steel (Fe) — ZERO role tags, 0 disconnected weld splits, exact y=0 grounding!
  const buildCriticalRangeEnvironmentParts = () => {
        const rangeParts = [];

        // 1. Static realistic tarmac highway & concrete curb/apron pads along z = 0 (compact station pads keep SSE1 broadphase tight!)
        const addGroundSegment = ({ prefix, label, x0, x1, includeAprons = false }) => {
          const wg = `${prefix}-gnd`;
          const cx = 0.5 * (x0 + x1);
          const hx = 0.5 * (x1 - x0);
          rangeParts.push(
            { id: `${prefix}-tarmac`, name: `${label} Asphalt Tarmac Road`, shape: 'Box', material: 'C14H10Si2O4', pos: [cx, 0.08, 0], scale: [hx, 0.08, 4.5], weldGroupId: wg, isStatic: true },
            { id: `${prefix}-curb-p`, name: `${label} Concrete Curb (+Z)`, shape: 'Box', material: 'Ca3SiO5', pos: [cx, 0.12, 5.05], scale: [hx, 0.12, 0.55], weldGroupId: wg, isStatic: true },
            { id: `${prefix}-curb-n`, name: `${label} Concrete Curb (-Z)`, shape: 'Box', material: 'Ca3SiO5', pos: [cx, 0.12, -5.05], scale: [hx, 0.12, 0.55], weldGroupId: wg, isStatic: true }
          );
          if (includeAprons) {
            rangeParts.push(
              { id: `${prefix}-apron-p`, name: `${label} Concrete Test Apron (+Z)`, shape: 'Box', material: 'Ca3SiO5', pos: [51, 0.08, 10.1], scale: [29, 0.08, 4.5], weldGroupId: wg, isStatic: true },
              { id: `${prefix}-apron-n`, name: `${label} Concrete Test Apron (-Z)`, shape: 'Box', material: 'Ca3SiO5', pos: [51, 0.08, -10.1], scale: [29, 0.08, 4.5], weldGroupId: wg, isStatic: true }
            );
          }
        };

        // 2. Realistic gabled house (concrete foundation + brick/timber/stone walls + pitched wood roof + glass + chimney)
        const addBrickWoodHouse = ({
          prefix,
          label,
          x,
          z,
          hx,
          hz,
          wallH,
          wallMat = 'Al2FeSi4O13',
          roofMat = 'C10H14O5',
          chimneyMat = 'Al2FeSi4O13'
        }) => {
          const wg = `${prefix}-house`;
          const slabHy = 0.18;
          const wallHy = 0.5 * (wallH - slabHy * 2);
          const wallY = slabHy * 2 + wallHy - 0.04;
          const coreHx = hx * 0.94;
          const coreHz = hz * 0.94;
          const winT = Math.max(0.14, hx * 0.04);
          const eaveY = wallY + wallHy;
          const slopeDeg = 22;
          const slopeRad = (slopeDeg * Math.PI) / 180;
          const roofHalfZ = (hz * 1.10) / Math.cos(slopeRad) * 0.5;
          const roofRise = (hz * 0.50) * Math.tan(slopeRad);
          rangeParts.push(
            { id: `${prefix}-slab`, name: `${label} Concrete Foundation`, shape: 'Box', material: 'Ca3SiO5', pos: [x, slabHy, z], scale: [hx, slabHy, hz], densityKgM3: 240, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-walls`, name: `${label} ${wallMat} Walls`, shape: 'Box', material: wallMat, pos: [x, wallY, z], scale: [coreHx, wallHy + 0.04, coreHz], densityKgM3: 130, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-win-w`, name: `${label} SiO₂ Window (-X)`, shape: 'Box', material: 'SiO2', pos: [x - coreHx - winT * 0.55, wallY, z], scale: [winT, wallHy * 0.58, coreHz * 0.62], densityKgM3: 140, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-win-e`, name: `${label} SiO₂ Window (+X)`, shape: 'Box', material: 'SiO2', pos: [x + coreHx + winT * 0.55, wallY, z], scale: [winT, wallHy * 0.58, coreHz * 0.62], densityKgM3: 140, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-trim`, name: `${label} Wood Eave Fascia`, shape: 'Box', material: roofMat, pos: [x, eaveY + 0.08, z], scale: [hx * 1.03, 0.16, hz * 1.03], densityKgM3: 160, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-roof-p`, name: `${label} Wood Roof (+Z)`, shape: 'Box', material: roofMat, pos: [x, eaveY + 0.18 + roofRise, z + hz * 0.50], rotDeg: [slopeDeg, 0, 0], scale: [hx * 1.06, 0.14, roofHalfZ], densityKgM3: 180, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-roof-n`, name: `${label} Wood Roof (-Z)`, shape: 'Box', material: roofMat, pos: [x, eaveY + 0.18 + roofRise, z - hz * 0.50], rotDeg: [-slopeDeg, 0, 0], scale: [hx * 1.06, 0.14, roofHalfZ], densityKgM3: 180, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-ridge`, name: `${label} Wood Ridge Beam`, shape: 'Box', material: roofMat, pos: [x, eaveY + 0.22 + roofRise * 1.92, z], scale: [hx * 1.07, 0.16, 0.28], densityKgM3: 200, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-gable-core`, name: `${label} Timber Attic Fill`, shape: 'Box', material: wallMat, pos: [x, eaveY + 0.12 + roofRise * 0.8, z], scale: [coreHx * 0.90, Math.max(0.28, roofRise * 0.9), coreHz * 0.48], densityKgM3: 90, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-chimney`, name: `${label} ${chimneyMat} Chimney`, shape: 'Box', material: chimneyMat, pos: [x + hx * 0.52, eaveY + roofRise * 1.5 + 0.55, z - hz * 0.30], scale: [0.38, Math.max(0.85, roofRise + 0.70), 0.38], densityKgM3: 260, weldGroupId: wg, isStatic: false }
          );
        };

        // 3. Stone / concrete / brick multi-story civic building & high-rise tower with steel frame & glass curtain
        const addStoneCivicTower = ({
          prefix,
          label,
          x,
          z,
          hx,
          hz,
          baseH,
          upperH = 0,
          wallMat = 'KAlSi3O8',
          upperMat = 'Ca3SiO5',
          roofMat = 'Al',
          spire = false
        }) => {
          const wgBase = `${prefix}-base`;
          const slabHy = 0.22;
          const wallHy = 0.5 * (baseH - slabHy * 2);
          const wallY = slabHy * 2 + wallHy - 0.04;
          const coreHx = hx * 0.94;
          const coreHz = hz * 0.94;
          const winT = Math.max(0.14, hx * 0.04);
          rangeParts.push(
            { id: `${prefix}-slab`, name: `${label} Concrete Slab`, shape: 'Box', material: 'Ca3SiO5', pos: [x, slabHy, z], scale: [hx, slabHy, hz], densityKgM3: 240, weldGroupId: wgBase, isStatic: false },
            { id: `${prefix}-core`, name: `${label} ${wallMat} Core`, shape: 'Box', material: wallMat, pos: [x, wallY, z], scale: [coreHx, wallHy + 0.04, coreHz], densityKgM3: 110, weldGroupId: wgBase, isStatic: false },
            { id: `${prefix}-col-pp`, name: `${label} Steel Column (+X,+Z)`, shape: 'Box', material: 'Fe', pos: [x + hx * 0.92, wallY, z + hz * 0.92], scale: [Math.max(0.28, hx * 0.08), wallHy + 0.04, Math.max(0.28, hz * 0.08)], densityKgM3: 320, weldGroupId: wgBase, isStatic: false },
            { id: `${prefix}-col-np`, name: `${label} Steel Column (-X,+Z)`, shape: 'Box', material: 'Fe', pos: [x - hx * 0.92, wallY, z + hz * 0.92], scale: [Math.max(0.28, hx * 0.08), wallHy + 0.04, Math.max(0.28, hz * 0.08)], densityKgM3: 320, weldGroupId: wgBase, isStatic: false },
            { id: `${prefix}-col-pn`, name: `${label} Steel Column (+X,-Z)`, shape: 'Box', material: 'Fe', pos: [x + hx * 0.92, wallY, z - hz * 0.92], scale: [Math.max(0.28, hx * 0.08), wallHy + 0.04, Math.max(0.28, hz * 0.08)], densityKgM3: 320, weldGroupId: wgBase, isStatic: false },
            { id: `${prefix}-col-nn`, name: `${label} Steel Column (-X,-Z)`, shape: 'Box', material: 'Fe', pos: [x - hx * 0.92, wallY, z - hz * 0.92], scale: [Math.max(0.28, hx * 0.08), wallHy + 0.04, Math.max(0.28, hz * 0.08)], densityKgM3: 320, weldGroupId: wgBase, isStatic: false },
            { id: `${prefix}-win-w`, name: `${label} SiO₂ Glass Facade (-X)`, shape: 'Box', material: 'SiO2', pos: [x - coreHx - winT * 0.55, wallY, z], scale: [winT, wallHy * 0.72, coreHz * 0.76], densityKgM3: 140, weldGroupId: wgBase, isStatic: false },
            { id: `${prefix}-win-e`, name: `${label} SiO₂ Glass Facade (+X)`, shape: 'Box', material: 'SiO2', pos: [x + coreHx + winT * 0.55, wallY, z], scale: [winT, wallHy * 0.72, coreHz * 0.76], densityKgM3: 140, weldGroupId: wgBase, isStatic: false }
          );
          if (upperH > 0) {
            const upFloorHy = 0.24;
            const upWallHy = Math.max(0.8, 0.5 * (upperH - upFloorHy * 2 - 0.36));
            const upFloorY = baseH + upFloorHy - 0.04;
            const upWallY = upFloorY + upFloorHy + upWallHy - 0.04;
            const roofHy = 0.22;
            const roofY = upWallY + upWallHy + roofHy - 0.04;
            rangeParts.push(
              { id: `${prefix}-up-slab`, name: `${label} Upper Concrete Deck`, shape: 'Box', material: 'Ca3SiO5', pos: [x, upFloorY, z], scale: [hx * 0.96, upFloorHy, hz * 0.96], densityKgM3: 240, weldGroupId: wgBase, isStatic: false },
              { id: `${prefix}-up-core`, name: `${label} Upper ${upperMat} Story`, shape: 'Box', material: upperMat, pos: [x, upWallY, z], scale: [hx * 0.86, upWallHy + 0.04, hz * 0.86], densityKgM3: 140, weldGroupId: wgBase, isStatic: false },
              { id: `${prefix}-up-win`, name: `${label} Upper SiO₂ Glass Curtain`, shape: 'Box', material: 'SiO2', pos: [x, upWallY, z], scale: [hx * 0.92, upWallHy * 0.76, hz * 0.92], densityKgM3: 110, weldGroupId: wgBase, isStatic: false },
              { id: `${prefix}-roof`, name: `${label} ${roofMat} Roof Parapet`, shape: 'Box', material: roofMat, pos: [x, roofY, z], scale: [hx * 1.0, roofHy, hz * 1.0], densityKgM3: 240, weldGroupId: wgBase, isStatic: false }
            );
            if (spire) {
              const mastHy = Math.max(2.0, upperH * 0.35);
              rangeParts.push({
                id: `${prefix}-mast`,
                name: `${label} Cu Rooftop Antenna Mast`,
                shape: 'Cylinder',
                material: 'Cu',
                pos: [x, roofY + roofHy + mastHy - 0.10, z],
                scale: [0.22, mastHy, 0.22],
                densityKgM3: 320,
                weldGroupId: wgBase,
                isStatic: false
              });
            }
          } else {
            const roofHy = 0.22;
            rangeParts.push({
              id: `${prefix}-roof`,
              name: `${label} ${roofMat} Roof Deck`,
              shape: 'Box',
              material: roofMat,
              pos: [x, baseH + roofHy - 0.04, z],
              scale: [hx * 1.02, roofHy, hz * 1.02],
              densityKgM3: 240,
              weldGroupId: wgBase,
              isStatic: false
            });
          }
        };

        // 4. Structural highway overpass / steel truss bridge straddling the tarmac corridor (piers at z = ±10.5 m)
        const addStructuralBridge = ({
          prefix,
          label,
          x,
          clearH = 6.5,
          deckHx = 3.2,
          pierMat = 'Ca3SiO5',
          trussMat = 'Fe'
        }) => {
          const wg = `${prefix}-bridge`;
          const pierHy = clearH * 0.5;
          const deckY = clearH + 0.32;
          const railX = deckHx * 0.90;
          const railY = clearH + 1.15;
          const postY = clearH + 2.15;
          const chordY = clearH + 3.20;
          rangeParts.push(
            { id: `${prefix}-pier-p`, name: `${label} ${pierMat} Pier (+Z)`, shape: 'Box', material: pierMat, pos: [x, pierHy, 10.5], scale: [deckHx * 0.82, pierHy, 1.6], densityKgM3: 360, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-pier-n`, name: `${label} ${pierMat} Pier (-Z)`, shape: 'Box', material: pierMat, pos: [x, pierHy, -10.5], scale: [deckHx * 0.82, pierHy, 1.6], densityKgM3: 360, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-deck`, name: `${label} Concrete Deck Slab`, shape: 'Box', material: 'Ca3SiO5', pos: [x, deckY, 0], scale: [deckHx, 0.38, 12.8], densityKgM3: 260, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-road`, name: `${label} Tarmac Roadway Deck`, shape: 'Box', material: 'C14H10Si2O4', pos: [x, deckY + 0.46, 0], scale: [deckHx * 0.82, 0.08, 12.4], densityKgM3: 240, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-rail-w`, name: `${label} ${trussMat} Girder (-X)`, shape: 'Box', material: trussMat, pos: [x - railX, railY, 0], scale: [0.24, 0.48, 12.6], densityKgM3: 340, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-rail-e`, name: `${label} ${trussMat} Girder (+X)`, shape: 'Box', material: trussMat, pos: [x + railX, railY, 0], scale: [0.24, 0.48, 12.6], densityKgM3: 340, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-chord-w`, name: `${label} ${trussMat} Top Chord (-X)`, shape: 'Box', material: trussMat, pos: [x - railX, chordY, 0], scale: [0.26, 0.26, 12.0], densityKgM3: 300, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-chord-e`, name: `${label} ${trussMat} Top Chord (+X)`, shape: 'Box', material: trussMat, pos: [x + railX, chordY, 0], scale: [0.26, 0.26, 12.0], densityKgM3: 300, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-post-wp`, name: `${label} ${trussMat} Post (-X,+Z)`, shape: 'Box', material: trussMat, pos: [x - railX, postY, 10.6], scale: [0.20, 1.15, 0.35], densityKgM3: 300, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-post-wn`, name: `${label} ${trussMat} Post (-X,-Z)`, shape: 'Box', material: trussMat, pos: [x - railX, postY, -10.6], scale: [0.20, 1.15, 0.35], densityKgM3: 300, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-post-ep`, name: `${label} ${trussMat} Post (+X,+Z)`, shape: 'Box', material: trussMat, pos: [x + railX, postY, 10.6], scale: [0.20, 1.15, 0.35], densityKgM3: 300, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-post-en`, name: `${label} ${trussMat} Post (+X,-Z)`, shape: 'Box', material: trussMat, pos: [x + railX, postY, -10.6], scale: [0.20, 1.15, 0.35], densityKgM3: 300, weldGroupId: wg, isStatic: false }
          );
        };

        const addTestCar = ({ prefix, label, x, z, yawDeg = 0, bodyMat = 'Fe', cabinMat = 'Al' }) => {
          const wg = `${prefix}-car`;
          const rad = (yawDeg * Math.PI) / 180;
          const cy = Math.cos(rad);
          const sy = Math.sin(rad);
          const pt = (lx, ly, lz) => [
            Number((x + lx * cy + lz * sy).toFixed(4)),
            Number(ly.toFixed(4)),
            Number((z - lx * sy + lz * cy).toFixed(4))
          ];
          const tireR = 0.34;
          const tireHalfW = 0.14;
          rangeParts.push(
            { id: `${prefix}-chassis`, name: `${label} ${bodyMat} Chassis`, shape: 'Box', material: bodyMat, pos: pt(0, 0.62, 0), rotDeg: [0, yawDeg, 0], scale: [2.20, 0.28, 0.90], densityKgM3: 320, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-cabin`, name: `${label} ${cabinMat} Cabin`, shape: 'Box', material: cabinMat, pos: pt(-0.04, 1.08, 0), rotDeg: [0, yawDeg, 0], scale: [1.10, 0.24, 0.80], densityKgM3: 160, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-windshield`, name: `${label} SiO₂ Windshield`, shape: 'Box', material: 'SiO2', pos: pt(0.94, 1.04, 0), rotDeg: [0, yawDeg, -34], scale: [0.06, 0.28, 0.76], densityKgM3: 160, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-rearglass`, name: `${label} SiO₂ Rear Glass`, shape: 'Box', material: 'SiO2', pos: pt(-1.02, 1.04, 0), rotDeg: [0, yawDeg, 34], scale: [0.06, 0.28, 0.76], densityKgM3: 160, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-engine`, name: `${label} Cu Engine Block`, shape: 'Box', material: 'Cu', pos: pt(0.07, 0.62, 0), rotDeg: [0, yawDeg, 0], scale: [0.36, 0.20, 0.40], densityKgM3: 800, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-tire-fl`, name: `${label} C Tire FL`, shape: 'Cylinder', material: 'C', pos: pt(1.32, tireR, 0.84), rotDeg: [90, yawDeg, 0], scale: [tireR, tireHalfW, tireR], densityKgM3: 950, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-tire-fr`, name: `${label} C Tire FR`, shape: 'Cylinder', material: 'C', pos: pt(1.32, tireR, -0.84), rotDeg: [90, yawDeg, 0], scale: [tireR, tireHalfW, tireR], densityKgM3: 950, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-tire-rl`, name: `${label} C Tire RL`, shape: 'Cylinder', material: 'C', pos: pt(-1.32, tireR, 0.84), rotDeg: [90, yawDeg, 0], scale: [tireR, tireHalfW, tireR], densityKgM3: 950, weldGroupId: wg, isStatic: false },
            { id: `${prefix}-tire-rr`, name: `${label} C Tire RR`, shape: 'Cylinder', material: 'C', pos: pt(-1.32, tireR, -0.84), rotDeg: [90, yawDeg, 0], scale: [tireR, tireHalfW, tireR], densityKgM3: 950, weldGroupId: wg, isStatic: false }
          );
        };

        // Ground corridor: 8 compact welded station tarmac + concrete pads (hx <= 40 m keeps SSE1 broadphase cellSizeM ~170 m!)
        addGroundSegment({ prefix: 'gnd-pad-0', label: 'Near Apron', x0: 22, x1: 80, includeAprons: true });
        addGroundSegment({ prefix: 'gnd-pad-150m', label: '150m Station', x0: 115, x1: 185 });
        addGroundSegment({ prefix: 'gnd-pad-450m', label: '450m Station', x0: 415, x1: 485 });
        addGroundSegment({ prefix: 'gnd-pad-1km', label: '1km Station', x0: 960, x1: 1040 });
        addGroundSegment({ prefix: 'gnd-pad-2km', label: '2km Station', x0: 1960, x1: 2040 });
        addGroundSegment({ prefix: 'gnd-pad-3500m', label: '3.5km Station', x0: 3460, x1: 3540 });
        addGroundSegment({ prefix: 'gnd-pad-5km', label: '5km Station', x0: 4960, x1: 5040 });
        addGroundSegment({ prefix: 'gnd-pad-6500m', label: '6.5km Station', x0: 6460, x1: 6540 });

        // 150 m station: Red Brick & Wood House + Timber Cabin + Sedan
        addBrickWoodHouse({ prefix: 'house-150m-brick', label: '150m Brick House', x: 150, z: -16, hx: 4.5, hz: 3.8, wallH: 3.4, wallMat: 'Al2FeSi4O13', roofMat: 'C10H14O5' });
        addBrickWoodHouse({ prefix: 'house-150m-wood', label: '150m Timber Cabin', x: 150, z: 16, hx: 3.8, hz: 3.2, wallH: 3.0, wallMat: 'C10H14O5', roofMat: 'C10H14O5' });
        addTestCar({ prefix: 'car-150m', label: '150m Sedan', x: 150, z: 8.5, yawDeg: 14, bodyMat: 'Fe', cabinMat: 'Al' });

        // 450 m station: Granite & Brick Overpass Bridge + Brick Colonial House + Basalt Field House + Sedan
        addStructuralBridge({ prefix: 'bridge-450m', label: '450m Granite Overpass', x: 450, clearH: 6.2, deckHx: 3.2, pierMat: 'KAlSi3O8', trussMat: 'Al2FeSi4O13' });
        addBrickWoodHouse({ prefix: 'house-450m-brick', label: '450m Brick Colonial', x: 450, z: -24, hx: 5.0, hz: 4.2, wallH: 4.2, wallMat: 'Al2FeSi4O13', roofMat: 'C10H14O5' });
        addBrickWoodHouse({ prefix: 'house-450m-basalt', label: '450m Basalt House', x: 450, z: 24, hx: 4.4, hz: 3.6, wallH: 3.6, wallMat: 'FeMgSiO4', roofMat: 'C10H14O5', chimneyMat: 'FeMgSiO4' });
        addTestCar({ prefix: 'car-450m', label: '450m Sedan', x: 450, z: -15.5, yawDeg: -16, bodyMat: 'Ti', cabinMat: 'Al' });

        // 1,000 m station: Granite & Concrete Civic Mid-Rise + Brick Family House + Sedan
        addStoneCivicTower({ prefix: 'bldg-1km-civic', label: '1km Granite Mid-Rise', x: 1000, z: 24, hx: 7.2, hz: 6.0, baseH: 7.8, upperH: 7.2, wallMat: 'KAlSi3O8', upperMat: 'Ca3SiO5', roofMat: 'Al' });
        addBrickWoodHouse({ prefix: 'house-1km-brick', label: '1km Brick Family House', x: 1000, z: -22, hx: 4.8, hz: 4.0, wallH: 3.8, wallMat: 'Al2FeSi4O13', roofMat: 'C10H14O5' });
        addTestCar({ prefix: 'car-1km', label: '1km Sedan', x: 1000, z: -11, yawDeg: 8, bodyMat: 'Fe', cabinMat: 'Al' });

        // 2,000 m station: Steel Truss Highway Bridge + Timber & Brick Farmhouse + Granite Office Building + Sedan
        addStructuralBridge({ prefix: 'bridge-2km', label: '2km Steel Truss Bridge', x: 2000, clearH: 7.4, deckHx: 3.6, pierMat: 'Ca3SiO5', trussMat: 'Fe' });
        addBrickWoodHouse({ prefix: 'house-2km-timber', label: '2km Timber Farmhouse', x: 2000, z: -26, hx: 5.2, hz: 4.2, wallH: 4.0, wallMat: 'C10H14O5', roofMat: 'C10H14O5', chimneyMat: 'Al2FeSi4O13' });
        addStoneCivicTower({ prefix: 'bldg-2km-office', label: '2km Granite Office', x: 2000, z: 26, hx: 8.4, hz: 7.0, baseH: 10.5, upperH: 10.0, wallMat: 'KAlSi3O8', upperMat: 'Ca3SiO5', roofMat: 'Fe', spire: true });
        addTestCar({ prefix: 'car-2km', label: '2km Sedan', x: 2000, z: 15.5, yawDeg: -12, bodyMat: 'Fe', cabinMat: 'Al' });

        // 3,500 m station: Brick, Concrete & Steel Tower + Basalt Lodge + Sedan
        addStoneCivicTower({ prefix: 'bldg-3500m-tower', label: '3.5km Brick-Steel Tower', x: 3500, z: -28, hx: 9.5, hz: 8.2, baseH: 13.5, upperH: 13.0, wallMat: 'Al2FeSi4O13', upperMat: 'Ca3SiO5', roofMat: 'Al', spire: true });
        addBrickWoodHouse({ prefix: 'house-3500m-basalt', label: '3.5km Basalt Lodge', x: 3500, z: 24, hx: 5.4, hz: 4.4, wallH: 4.2, wallMat: 'FeMgSiO4', roofMat: 'C10H14O5', chimneyMat: 'KAlSi3O8' });
        addTestCar({ prefix: 'car-3500m', label: '3.5km Sedan', x: 3500, z: -11, yawDeg: 20, bodyMat: 'Ti', cabinMat: 'Al' });

        // 5,000 m station: Concrete & Steel Viaduct Bridge + Granite High-Rise + Brick Cottage
        addStructuralBridge({ prefix: 'bridge-5km', label: '5km Concrete-Steel Viaduct', x: 5000, clearH: 8.8, deckHx: 4.0, pierMat: 'Ca3SiO5', trussMat: 'Fe' });
        addStoneCivicTower({ prefix: 'bldg-5km-highrise', label: '5km Granite High-Rise', x: 5000, z: 30, hx: 11.2, hz: 9.2, baseH: 17.5, upperH: 17.0, wallMat: 'KAlSi3O8', upperMat: 'Ca3SiO5', roofMat: 'Al', spire: true });
        addBrickWoodHouse({ prefix: 'house-5km-cottage', label: '5km Brick Cottage', x: 5000, z: -26, hx: 5.0, hz: 4.2, wallH: 3.8, wallMat: 'Al2FeSi4O13', roofMat: 'C10H14O5' });

        // 6,500 m station: Limestone Horizon Observatory + Timber & Stone Homestead
        addStoneCivicTower({ prefix: 'bldg-6500m-obs', label: '6.5km Limestone Observatory', x: 6500, z: -30, hx: 12.0, hz: 9.8, baseH: 19.0, upperH: 18.0, wallMat: 'CaCO3', upperMat: 'KAlSi3O8', roofMat: 'Al', spire: true });
        addBrickWoodHouse({ prefix: 'house-6500m-homestead', label: '6.5km Timber Homestead', x: 6500, z: 26, hx: 5.6, hz: 4.6, wallH: 4.2, wallMat: 'C10H14O5', roofMat: 'C10H14O5', chimneyMat: 'KAlSi3O8' });

        return rangeParts;
  };

  // 9. Critical Mass Drop (Subcritical U-235 sphere falling through a subcritical U-235 hollow cylinder!)
  const criticalMassDrop = {
    id: 'u235-critical-drop',
    name: '9. Critical Mass Drop (U-235 Sphere + Cylinder)',
    description: 'First-principles 3D critical mass excursion! Alone, the U-235 sphere and hollow cylinder stay cold (k_eff < 1). Dropping the sphere through the bore triggers a multi-TJ flash, molten MPM debris, and an FVM blast across a 150m–6.5km test range built from first-principles brick, wood, glass, granite, basalt, limestone, concrete, tarmac & steel bridges. Swap either to U-238 to stay inert!',
    environment: 'earth_lab',
    parts: [
      { id: 'hollow-cyl', name: 'U-235 Hollow Cylinder', shape: 'Tube', material: 'U@U-235', pos: [0, 0.22, 0], scale: [0.122, 0.105, 0.122], innerRadiusRatio: 0.630, isStatic: true },
      { id: 'stand-leg-r', name: 'Al Support Leg (+X)', shape: 'Box', material: 'Al', pos: [0.128, 0.062, 0], scale: [0.014, 0.062, 0.025], isStatic: true },
      { id: 'stand-leg-l', name: 'Al Support Leg (-X)', shape: 'Box', material: 'Al', pos: [-0.128, 0.062, 0], scale: [0.014, 0.062, 0.025], isStatic: true },
      { id: 'drop-sphere', name: 'U-235 Falling Sphere', shape: 'Sphere', material: 'U@U-235', pos: [0, 0.50, 0], scale: [0.066, 0.066, 0.066], isStatic: false },
      ...buildCriticalNearFieldProps(),
      ...buildCriticalRangeEnvironmentParts()
    ]
  };

  // ==========================================================================
  // 8 Multi-Scale Ladder Default Machines (10..17: 6 nm -> 200 Mpc, 40 OOM!)
  // Pure Gate 1-2 materials + Ice9 crystal polytopes + 3D geometry + real ULG
  // GPU operators (PPF, Hydrostatic FVM, Faraday EM, Protoplanetary Disk,
  // Self-Gravitating Hydro, Galactic SS+NFW, & FLRW 3D-FFT TreePM).
  // ZERO role tags! ZERO abstract joints! ZERO preset-ID branches!
  // ==========================================================================

  // Helper to scale a clean unit-chart sub-assembly uniformly into any SI scale factor S_M
  const scalePresetParts = (partsList, sM, angVelScale = 1.0) => partsList.map((p) => ({
    ...p,
    pos: [p.pos[0] * sM, p.pos[1] * sM, p.pos[2] * sM],
    scale: [p.scale[0] * sM, p.scale[1] * sM, p.scale[2] * sM],
    ...(p.initAngVel ? {
      initAngVel: [
        p.initAngVel[0] * angVelScale,
        p.initAngVel[1] * angVelScale,
        p.initAngVel[2] * angVelScale
      ]
    } : {}),
    ...(p.initVel ? {
      initVel: [
        p.initVel[0] * Math.sqrt(sM),
        p.initVel[1] * Math.sqrt(sM),
        p.initVel[2] * Math.sqrt(sM)
      ]
    } : {})
  }));

  // 10. Nanoscale ATP Synthase (F0F1 Rotary Mechanical Protein Motor, ~15 nm)
  // Pure biochemical Gate 1-2 compounds (C40H80NO8P phospholipid membrane, C5H9NO4 polypeptide stator/c-ring,
  // C10H16N5O13P3 nucleotide-binding gamma-cam & catalytic beta-subunits, C#graphite-A9 molecular bearings).
  // The rotating 10-helix F0 c-ring & central gamma-cam gear physically mesh via GPU triangle-mesh PPF contact
  // with 3 catalytic F1 beta-subunit rotors mounted inside the static alpha3 crown!
  const ATP_S = 1.5e-8; // ~15 nm chart unit (L = -26, timeScaleS ≈ 1.22e-4 s)
  const ATP_W_SCALE = 1.0 / Math.sqrt(Math.pow(2, -26)); // Exact SI rad/s matching O(1) chart rad/s
  const atpC10Helices = [];
  for (let k = 0; k < 10; k += 1) {
    const deg = k * 36;
    const rad = (deg * Math.PI) / 180;
    const rC = 0.205;
    atpC10Helices.push({
      id: `f0-c-helix-${k + 1}`,
      name: `F₀ c-Subunit Helix ${k + 1}`,
      shape: 'Cylinder',
      material: 'C5H9NO4',
      pos: [Number((Math.cos(rad) * rC).toFixed(4)), 0.235, Number((Math.sin(rad) * rC).toFixed(4))],
      rotDeg: [0, -deg, 8],
      scale: [0.036, 0.115, 0.036],
      weldGroupId: 'f0f1-rotor',
      initAngVel: [0, 18.0, 0]
    });
  }
  const atpBetaParts = [];
  const atpBetaDist = 0.4564; // Exact 12T+12T meshing pitch distance: 0.9315 * (0.245 + 0.245)
  for (let k = 0; k < 3; k += 1) {
    const degBeta = k * 120;
    const radB = (degBeta * Math.PI) / 180;
    const bx = Number((Math.cos(radB) * atpBetaDist).toFixed(4));
    const bz = Number((Math.sin(radB) * atpBetaDist).toFixed(4));
    const degAlpha = degBeta + 60;
    const radA = (degAlpha * Math.PI) / 180;
    const ax = Number((Math.cos(radA) * 0.58).toFixed(4));
    const az = Number((Math.sin(radA) * 0.58).toFixed(4));
    // Static alpha-subunit structural pillar connecting upper & lower crown plates (cleanly clear of all beta gears!)
    atpBetaParts.push({
      id: `f1-alpha-${k + 1}`,
      name: `F₁ α-Subunit Pillar ${k + 1}`,
      shape: 'Cylinder',
      material: 'C5H9NO4',
      pos: [ax, 0.652, az],
      scale: [0.056, 0.205, 0.056],
      weldGroupId: 'f0f1-stator',
      isStatic: true
    });
    // Twin straddle molecular bearings welded into upper & lower crown rings for each catalytic beta rotor
    atpBetaParts.push(
      {
        id: `f1-beta-bear-hi-${k + 1}`,
        name: `β-${k + 1} Upper Molecular Bearing`,
        shape: 'Tube',
        material: 'C',
        polytopeId: 'graphite-A9',
        pos: [bx, 0.781, bz],
        scale: [0.078, 0.038, 0.078],
        innerRadiusRatio: 0.605,
        weldGroupId: 'f0f1-stator',
        isStatic: true
      },
      {
        id: `f1-beta-bear-lo-${k + 1}`,
        name: `β-${k + 1} Lower Molecular Bearing`,
        shape: 'Tube',
        material: 'C',
        polytopeId: 'graphite-A9',
        pos: [bx, 0.524, bz],
        scale: [0.078, 0.038, 0.078],
        innerRadiusRatio: 0.605,
        weldGroupId: 'f0f1-stator',
        isStatic: true
      },
      // Dynamic catalytic beta-subunit rotor (ends clear of crown plates by 10 mm, starts at rest, driven purely by gamma-cam PPF contact!)
      {
        id: `f1-beta-shaft-${k + 1}`,
        name: `F₁ β-Subunit Axis ${k + 1}`,
        shape: 'Cylinder',
        material: 'C10H16N5O13P3',
        pos: [bx, 0.6525, bz],
        scale: [0.044, 0.155, 0.044],
        weldGroupId: `f1-beta-${k + 1}`
      },
      {
        id: `f1-beta-cam-${k + 1}`,
        name: `F₁ β-Catalytic Domain ${k + 1} (12T)`,
        shape: 'Gear',
        material: 'C10H16N5O13P3',
        pos: [bx, 0.6525, bz],
        rotDeg: [0, 15, 0],
        scale: [0.245, 0.044, 0.245],
        teeth: 12,
        weldGroupId: `f1-beta-${k + 1}`
      },
      {
        id: `f1-beta-col-hi-${k + 1}`,
        name: `β-${k + 1} Upper Collar`,
        shape: 'Cylinder',
        material: 'C10H16N5O13P3',
        pos: [bx, 0.723, bz],
        scale: [0.064, 0.015, 0.064],
        weldGroupId: `f1-beta-${k + 1}`
      },
      {
        id: `f1-beta-col-lo-${k + 1}`,
        name: `β-${k + 1} Lower Collar`,
        shape: 'Cylinder',
        material: 'C10H16N5O13P3',
        pos: [bx, 0.582, bz],
        scale: [0.064, 0.015, 0.064],
        weldGroupId: `f1-beta-${k + 1}`
      }
    );
  }
  const nanoAtpSynthase = {
    id: 'nano-atp-synthase',
    name: '10. Nano ATP Synthase (F₀F₁ Protein · 15 nm)',
    description: '15 nm biological rotary protein motor built strictly from Gate 1–2 organic compounds (C₄₀H₈₀NO₈P lipid membrane, C₅H₉NO₄ polypeptide α₃/b₂/c₁₀ subunits, C₁₀H₁₆N₅O₁₃P₃ catalytic β-domains). The spinning 10-helix F₀ c-ring & central γ-shaft drive all three resting F₁ β catalytic domains via pure GPU triangle-mesh PPF contact.',
    environment: 'zero_g',
    floorEnabled: false,
    gravityEnabled: false,
    workingScaleM: ATP_S,
    parts: scalePresetParts([
      // Static phospholipid bilayer membrane ring + peripheral b2 stator stalk (at 60° / r=0.73, 100% clear of beta cams!) + OSCP crown plates + twin central bearings
      { id: 'lipid-membrane', name: 'Phospholipid Bilayer Ring', shape: 'Tube', material: 'C40H80NO8P', pos: [0, 0.24, 0], scale: [0.76, 0.095, 0.76], innerRadiusRatio: 0.72, weldGroupId: 'f0f1-stator', isStatic: true },
      { id: 'f0-base-bridge', name: 'F₀ a-Subunit Proton Bridge', shape: 'Box', material: 'C5H9NO4', pos: [0.185, 0.02, 0.3204], rotDeg: [0, -60, 0], scale: [0.40, 0.032, 0.055], weldGroupId: 'f0f1-stator', isStatic: true },
      { id: 'f0-a-stalk', name: 'b₂ Peripheral Stator Stalk', shape: 'Cylinder', material: 'C5H9NO4', pos: [0.365, 0.44, 0.6322], scale: [0.045, 0.44, 0.045], weldGroupId: 'f0f1-stator', isStatic: true },
      { id: 'f0-bear-lo', name: 'F₀ Central Lower Bearing', shape: 'Tube', material: 'C', polytopeId: 'graphite-A9', pos: [0, 0.088, 0], scale: [0.088, 0.038, 0.088], innerRadiusRatio: 0.605, weldGroupId: 'f0f1-stator', isStatic: true },
      { id: 'f1-crown-lo', name: 'F₁ Lower Crown Ring', shape: 'Tube', material: 'C5H9NO4', pos: [0, 0.46, 0], scale: [0.78, 0.028, 0.78], innerRadiusRatio: 0.46, weldGroupId: 'f0f1-stator', isStatic: true },
      { id: 'f1-crown-hi', name: 'F₁ OSCP Upper Crown Cap', shape: 'Cylinder', material: 'C5H9NO4', pos: [0, 0.855, 0], scale: [0.78, 0.038, 0.78], weldGroupId: 'f0f1-stator', isStatic: true },
      { id: 'f1-bear-hi', name: 'F₁ Central Upper Bearing', shape: 'Tube', material: 'C', polytopeId: 'graphite-A9', pos: [0, 0.781, 0], scale: [0.088, 0.038, 0.088], innerRadiusRatio: 0.605, weldGroupId: 'f0f1-stator', isStatic: true },
      // Rotating central gamma-shaft (ends clear of base bridge & upper crown by 10+ mm!) + 10-helix c-ring + central 12T gamma-cam drive gear + dual thrust collars
      { id: 'gamma-shaft', name: 'Central γ-Shaft Stalk', shape: 'Cylinder', material: 'C10H16N5O13P3', pos: [0, 0.435, 0], scale: [0.0498, 0.370, 0.0498], weldGroupId: 'f0f1-rotor', initAngVel: [0, 18.0, 0] },
      { id: 'f0-c-hub', name: 'F₀ c₁₀-Ring Base Hub', shape: 'Cylinder', material: 'C5H9NO4', pos: [0, 0.255, 0], scale: [0.225, 0.036, 0.225], weldGroupId: 'f0f1-rotor', initAngVel: [0, 18.0, 0] },
      { id: 'gamma-col-lo', name: 'γ-Shaft Lower Thrust Collar', shape: 'Cylinder', material: 'C10H16N5O13P3', pos: [0, 0.146, 0], scale: [0.072, 0.015, 0.072], weldGroupId: 'f0f1-rotor', initAngVel: [0, 18.0, 0] },
      { id: 'gamma-col-hi', name: 'γ-Shaft Upper Thrust Collar', shape: 'Cylinder', material: 'C10H16N5O13P3', pos: [0, 0.723, 0], scale: [0.072, 0.015, 0.072], weldGroupId: 'f0f1-rotor', initAngVel: [0, 18.0, 0] },
      { id: 'gamma-cam-gear', name: 'γ-Shaft Catalytic Cam (12T)', shape: 'Gear', material: 'C10H16N5O13P3', pos: [0, 0.6525, 0], scale: [0.245, 0.048, 0.245], teeth: 12, weldGroupId: 'f0f1-rotor', initAngVel: [0, 18.0, 0] },
      ...atpC10Helices,
      ...atpBetaParts
    ], ATP_S, ATP_W_SCALE)
  };

  // 11. Nanoscale Diamondoid Planetary Nanogear (6 nm · Ice9 Crystal Polytopes!)
  // Watertight Ice9 diamond-A4 (C) sun gear meshing simultaneously with 3 crystal-polytope planet nanogears
  // (SiC zincblende-B3, BN zincblende-B3, Al2O3 corundum-D51) in self-lubricating C#graphite-A9 nanobearings!
  const NANO_G_S = 2.0e-9; // ~2 nm unit -> L = -29 (chartScaleM = 1.863e-9 m, ratio 1.07, ~4 nm gear train!)
  const NANO_G_W_SCALE = 1.0 / Math.sqrt(Math.pow(2, -29));
  const nanoPlanetDist = 0.531; // Exact 12T+12T pitch distance: 0.9315 * (0.285 + 0.285)
  const nanoPlanetMats = [
    { key: 'SiC', poly: 'zincblende-B3', label: 'SiC Moissanite' },
    { key: 'BN', poly: 'zincblende-B3', label: 'c-BN Cubic' },
    { key: 'Al2O3', poly: 'corundum-D51', label: 'Al₂O₃ Sapphire' }
  ];
  const nanoPlanetParts = [];
  for (let k = 0; k < 3; k += 1) {
    const rad = ((k * 120) * Math.PI) / 180;
    const px = Number((Math.cos(rad) * nanoPlanetDist).toFixed(4));
    const pz = Number((Math.sin(rad) * nanoPlanetDist).toFixed(4));
    const pm = nanoPlanetMats[k];
    nanoPlanetParts.push(
      { id: `ng-bear-f-${k + 1}`, name: `Planet ${k + 1} Upper Graphite Nanobearing`, shape: 'Tube', material: 'C', polytopeId: 'graphite-A9', pos: [px, 0.145, pz], scale: [0.088, 0.038, 0.088], innerRadiusRatio: 0.612, weldGroupId: 'nano-carrier', isStatic: true },
      { id: `ng-bear-r-${k + 1}`, name: `Planet ${k + 1} Lower Graphite Nanobearing`, shape: 'Tube', material: 'C', polytopeId: 'graphite-A9', pos: [px, -0.145, pz], scale: [0.088, 0.038, 0.088], innerRadiusRatio: 0.612, weldGroupId: 'nano-carrier', isStatic: true },
      { id: `ng-pillar-${k + 1}`, name: `Diamondoid Carrier Post ${k + 1}`, shape: 'Cylinder', material: 'C', polytopeId: 'diamond-A4', pos: [Number((Math.cos(rad + Math.PI / 3) * 0.68).toFixed(4)), 0, Number((Math.sin(rad + Math.PI / 3) * 0.68).toFixed(4))], scale: [0.052, 0.20, 0.052], weldGroupId: 'nano-carrier', isStatic: true },
      { id: `ng-shaft-${k + 1}`, name: `${pm.label} Planet Shaft ${k + 1}`, shape: 'Cylinder', material: pm.key, polytopeId: pm.poly, pos: [px, 0, pz], scale: [0.0495, 0.168, 0.0495], weldGroupId: `nano-planet-${k + 1}` },
      { id: `ng-gear-${k + 1}`, name: `${pm.label} Planet Nanogear ${k + 1} (12T)`, shape: 'Gear', material: pm.key, polytopeId: pm.poly, pos: [px, 0, pz], rotDeg: [0, 15, 0], scale: [0.285, 0.048, 0.285], teeth: 12, weldGroupId: `nano-planet-${k + 1}` },
      { id: `ng-col-hi-${k + 1}`, name: `Planet ${k + 1} Upper Collar`, shape: 'Cylinder', material: pm.key, polytopeId: pm.poly, pos: [px, 0.091, pz], scale: [0.070, 0.011, 0.070], weldGroupId: `nano-planet-${k + 1}` },
      { id: `ng-col-lo-${k + 1}`, name: `Planet ${k + 1} Lower Collar`, shape: 'Cylinder', material: pm.key, polytopeId: pm.poly, pos: [px, -0.091, pz], scale: [0.070, 0.011, 0.070], weldGroupId: `nano-planet-${k + 1}` }
    );
  }
  const nanoDiamondoidGears = {
    id: 'nano-diamondoid-gears',
    name: '11. Nano Diamondoid Planetary Gear (6 nm)',
    description: '6 nm Drexler-style molecular planetary transmission built from Ice9 crystal polytopes: a spinning C (diamond-A4) sun nanogear meshes tooth-on-tooth with SiC (zincblende-B3), c-BN (zincblende-B3), and Al₂O₃ (corundum-D51) planet nanogears in C (graphite-A9) nanobearings.',
    environment: 'zero_g',
    floorEnabled: false,
    gravityEnabled: false,
    workingScaleM: NANO_G_S * 1.8,
    parts: scalePresetParts([
      { id: 'ng-plate-hi', name: 'Diamondoid Top Carrier Plate', shape: 'Tube', material: 'C', polytopeId: 'diamond-A4', pos: [0, 0.205, 0], scale: [0.76, 0.024, 0.76], innerRadiusRatio: 0.15, weldGroupId: 'nano-carrier', isStatic: true },
      { id: 'ng-plate-lo', name: 'Diamondoid Bottom Carrier Plate', shape: 'Tube', material: 'C', polytopeId: 'diamond-A4', pos: [0, -0.205, 0], scale: [0.76, 0.024, 0.76], innerRadiusRatio: 0.15, weldGroupId: 'nano-carrier', isStatic: true },
      { id: 'ng-hub-hi', name: 'Diamondoid Top Bearing Boss', shape: 'Tube', material: 'C', polytopeId: 'diamond-A4', pos: [0, 0.205, 0], scale: [0.145, 0.024, 0.145], innerRadiusRatio: 0.56, weldGroupId: 'nano-carrier', isStatic: true },
      { id: 'ng-hub-lo', name: 'Diamondoid Bottom Bearing Boss', shape: 'Tube', material: 'C', polytopeId: 'diamond-A4', pos: [0, -0.205, 0], scale: [0.145, 0.024, 0.145], innerRadiusRatio: 0.56, weldGroupId: 'nano-carrier', isStatic: true },
      { id: 'ng-sun-bear-hi', name: 'Sun Upper Graphite Nanobearing', shape: 'Tube', material: 'C', polytopeId: 'graphite-A9', pos: [0, 0.145, 0], scale: [0.088, 0.038, 0.088], innerRadiusRatio: 0.612, weldGroupId: 'nano-carrier', isStatic: true },
      { id: 'ng-sun-bear-lo', name: 'Sun Lower Graphite Nanobearing', shape: 'Tube', material: 'C', polytopeId: 'graphite-A9', pos: [0, -0.145, 0], scale: [0.088, 0.038, 0.088], innerRadiusRatio: 0.612, weldGroupId: 'nano-carrier', isStatic: true },
      { id: 'ng-sun-shaft', name: 'Diamond-A4 Sun Shaft', shape: 'Cylinder', material: 'C', polytopeId: 'diamond-A4', pos: [0, 0, 0], scale: [0.0495, 0.168, 0.0495], weldGroupId: 'nano-sun', initAngVel: [0, 18.0, 0] },
      { id: 'ng-sun-gear', name: 'Diamond-A4 Sun Nanogear (12T)', shape: 'Gear', material: 'C', polytopeId: 'diamond-A4', pos: [0, 0, 0], scale: [0.285, 0.054, 0.285], teeth: 12, weldGroupId: 'nano-sun', initAngVel: [0, 18.0, 0] },
      { id: 'ng-sun-col-hi', name: 'Sun Upper Thrust Collar', shape: 'Cylinder', material: 'C', polytopeId: 'diamond-A4', pos: [0, 0.091, 0], scale: [0.070, 0.011, 0.070], weldGroupId: 'nano-sun', initAngVel: [0, 18.0, 0] },
      { id: 'ng-sun-col-lo', name: 'Sun Lower Thrust Collar', shape: 'Cylinder', material: 'C', polytopeId: 'diamond-A4', pos: [0, -0.091, 0], scale: [0.070, 0.011, 0.070], weldGroupId: 'nano-sun', initAngVel: [0, 18.0, 0] },
      ...nanoPlanetParts
    ], NANO_G_S, NANO_G_W_SCALE)
  };

  // 12. Hoover Dam Hydroelectric Power Plant (220 m Arch-Gravity Dam + Penstock + Francis Turbine + Faraday Generator)
  // Scaled cleanly at DAM_S = 96 m -> chartScaleM = 128 m (L = +7, ratio 0.75, crest at ~215 m!): 195 m deep cold 288 K
  // Lake Mead H2O hydrostatic head (~20 bar!) drives a high-speed pressurized water jet through a 316LN steel penstock onto
  // 6 pitched Al Francis/Pelton blades, spinning the coaxial Ti shaft & Cu Faraday generator disk past a Nd2Fe14B stator!
  const DAM_S = 96.0; // Crest at 2.22 * 96 = 213 m (real Hoover Dam height: 221.4 m!), chartScaleM = 128 m (L = +7)
  const hooverDamHydro = {
    id: 'hoover-dam-hydro',
    name: '12. Hoover Dam Hydroelectric Plant (220 m)',
    description: '215 m concrete (CaCO₃/SiO₂) arch-gravity dam impounding a deep 288 K H₂O Lake Mead reservoir (~20 bar hydrostatic head). Pressurized water jets through a 316LN steel penstock onto a 6-blade Al/Ti turbine in Graphite bearings, spinning a Cu Faraday generator disk past a Nd₂Fe₁₄B stator to induce real GPU electrical current J.',
    environment: 'earth_lab',
    workingScaleM: DAM_S * 2.5,
    parts: scalePresetParts([
      // Concrete & granite canyon dam structure + deep Lake Mead H2O intake tower/reservoir + horizontal 316LN penstock
      { id: 'dam-bedrock', name: 'Black Canyon Granite Bedrock', shape: 'Box', material: 'SiO2', polytopeId: 'alpha-quartz', pos: [-0.45, 0.08, 0], scale: [0.76, 0.08, 0.72], tempK: 288, weldGroupId: 'dam-structure', isStatic: true },
      { id: 'dam-reservoir', name: 'Lake Mead H₂O Impoundment Basin', shape: 'Tube', material: 'CaCO3', pos: [-0.52, 1.16, 0], scale: [0.56, 1.02, 0.56], innerRadiusRatio: 0.82, cavityFill: 'h2o', tempK: 288, weldGroupId: 'dam-structure', isStatic: true },
      { id: 'dam-arch-c', name: 'Concrete Arch Dam Face (Center)', shape: 'Box', material: 'CaCO3', pos: [0.06, 1.12, 0], scale: [0.14, 1.06, 0.34], tempK: 288, weldGroupId: 'dam-structure', isStatic: true },
      { id: 'dam-arch-l', name: 'Concrete Arch Dam Wing (+Z)', shape: 'Box', material: 'CaCO3', pos: [-0.04, 1.14, 0.48], rotDeg: [0, 22, 0], scale: [0.14, 1.08, 0.32], tempK: 288, weldGroupId: 'dam-structure', isStatic: true },
      { id: 'dam-arch-r', name: 'Concrete Arch Dam Wing (-Z)', shape: 'Box', material: 'CaCO3', pos: [-0.04, 1.14, -0.48], rotDeg: [0, -22, 0], scale: [0.14, 1.08, 0.32], tempK: 288, weldGroupId: 'dam-structure', isStatic: true },
      { id: 'dam-crest-road', name: 'Concrete Dam Crest Roadway', shape: 'Box', material: 'CaCO3', pos: [0.05, 2.22, 0], scale: [0.15, 0.055, 0.78], tempK: 288, weldGroupId: 'dam-structure', isStatic: true },
      { id: 'dam-canyon-l', name: 'Arizona Canyon Wall (+Z)', shape: 'Box', material: 'SiO2', polytopeId: 'alpha-quartz', pos: [-0.28, 1.25, 0.84], scale: [0.68, 1.25, 0.16], tempK: 288, weldGroupId: 'dam-structure', isStatic: true },
      { id: 'dam-canyon-r', name: 'Nevada Canyon Wall (-Z)', shape: 'Box', material: 'SiO2', polytopeId: 'alpha-quartz', pos: [-0.28, 1.25, -0.84], scale: [0.68, 1.25, 0.16], tempK: 288, weldGroupId: 'dam-structure', isStatic: true },
      { id: 'dam-penstock', name: '316LN Steel Penstock Nozzle', shape: 'Tube', material: '316LN', pos: [0.17, 0.62, 0], rotDeg: [0, 0, 90], scale: [0.145, 0.36, 0.145], innerRadiusRatio: 0.82, tempK: 288, weldGroupId: 'dam-structure', isStatic: true },
      // Downstream powerhouse turbine hall + precision straddle Graphite bearings (4.4 mm unit -> 3.3 mm chart!) + Nd2Fe14B stator + Cu transmission bus
      { id: 'ph-base', name: 'Concrete Powerhouse Foundation', shape: 'Box', material: 'CaCO3', pos: [0.98, 0.03, 0], scale: [0.40, 0.03, 0.24], tempK: 288, weldGroupId: 'powerhouse-frame', isStatic: true },
      { id: 'ph-stand-f', name: 'Fe Front Turbine Pedestal', shape: 'Box', material: 'Fe', pos: [0.78, 0.32, 0], scale: [0.044, 0.27, 0.11], tempK: 288, weldGroupId: 'powerhouse-frame', isStatic: true },
      { id: 'ph-stand-r', name: 'Fe Rear Turbine Pedestal', shape: 'Box', material: 'Fe', pos: [0.98, 0.32, 0], scale: [0.044, 0.27, 0.11], tempK: 288, weldGroupId: 'powerhouse-frame', isStatic: true },
      { id: 'ph-bear-f', name: 'Graphite Front Turbine Bearing', shape: 'Tube', material: 'C', polytopeId: 'graphite-A9', pos: [0.78, 0.62, 0], rotDeg: [0, 0, 90], scale: [0.088, 0.045, 0.088], innerRadiusRatio: 0.608, tempK: 288, weldGroupId: 'powerhouse-frame', isStatic: true },
      { id: 'ph-bear-r', name: 'Graphite Rear Turbine Bearing', shape: 'Tube', material: 'C', polytopeId: 'graphite-A9', pos: [0.98, 0.62, 0], rotDeg: [0, 0, 90], scale: [0.088, 0.045, 0.088], innerRadiusRatio: 0.608, tempK: 288, weldGroupId: 'powerhouse-frame', isStatic: true },
      { id: 'ph-gen-stand', name: 'Fe Generator Stator Pedestal', shape: 'Box', material: 'Fe', pos: [1.26, 0.24, 0], scale: [0.05, 0.22, 0.14], tempK: 288, weldGroupId: 'powerhouse-frame', isStatic: true },
      { id: 'ph-gen-mag', name: 'Nd₂Fe₁₄B Generator Field Stator', shape: 'Box', material: 'Nd2Fe14B', pos: [1.26, 0.62, 0], scale: [0.05, 0.22, 0.22], magnetizationT: [1.35, 0, 0], tempK: 288, weldGroupId: 'powerhouse-frame', isStatic: true },
      { id: 'ph-bus-tower', name: 'Cu HV Transmission Busbar', shape: 'Box', material: 'Cu', pos: [1.26, 1.06, 0], scale: [0.032, 0.23, 0.045], tempK: 288, weldGroupId: 'powerhouse-frame', isStatic: true },
      // Coaxial +X Francis/Pelton turbine + Cu Faraday generator rotor (starts at rest, driven purely by water jet!)
      { id: 'hydro-shaft', name: 'Ti Hydro-Turbine Shaft', shape: 'Cylinder', material: 'Ti', pos: [0.87, 0.62, 0], rotDeg: [0, 0, 90], scale: [0.049, 0.26, 0.049], tempK: 288, weldGroupId: 'hydro-rotor' },
      { id: 'hydro-hub', name: 'Ti Runner Hub', shape: 'Cylinder', material: 'Ti', pos: [0.66, 0.62, 0], rotDeg: [0, 0, 90], scale: [0.072, 0.048, 0.072], tempK: 288, weldGroupId: 'hydro-rotor' },
      { id: 'hydro-col-f', name: 'Ti Front Thrust Collar', shape: 'Cylinder', material: 'Ti', pos: [0.845, 0.62, 0], rotDeg: [0, 0, 90], scale: [0.072, 0.015, 0.072], tempK: 288, weldGroupId: 'hydro-rotor' },
      { id: 'hydro-col-r', name: 'Ti Rear Thrust Collar', shape: 'Cylinder', material: 'Ti', pos: [0.915, 0.62, 0], rotDeg: [0, 0, 90], scale: [0.072, 0.015, 0.072], tempK: 288, weldGroupId: 'hydro-rotor' },
      ...[0, 1, 2, 3, 4, 5].map((k) => {
        const deg = k * 60;
        const rad = (deg * Math.PI) / 180;
        const rMid = 0.200;
        return {
          id: `hydro-blade-${k + 1}`,
          name: `Al Francis Runner Blade ${k + 1}`,
          shape: 'Blade',
          material: 'Al',
          pos: [0.65, Number((0.62 + rMid * Math.cos(rad)).toFixed(4)), Number((rMid * Math.sin(rad)).toFixed(4))],
          rotDeg: [deg, 0, 0],
          scale: [0.026, 0.155, 0.060],
          tempK: 288,
          weldGroupId: 'hydro-rotor'
        };
      }),
      { id: 'hydro-gen-disk', name: 'Cu Faraday Generator Rotor', shape: 'Cylinder', material: 'Cu', pos: [1.075, 0.62, 0], rotDeg: [0, 0, 90], scale: [0.185, 0.016, 0.185], tempK: 288, weldGroupId: 'hydro-rotor' }
    ], DAM_S)
  };

  // 13. Planetary Nebula / Protoplanetary Disk Forming Planets (~9 AU)
  // Central young H protostar + inner SiO2 silicate dust torus + Fe planetesimal ring + outer H2O frost-line torus
  // activating ULG's canonical `protoplanetary-accretion@1` GPU pebble + rigid planetesimal accretion solver!
  const AU_M = 1.495978707e11;
  const protoplanetaryDiskPlanet = {
    id: 'protoplanetary-disk-planet',
    name: '13. Protoplanetary Disk Forming Planets (9 AU)',
    description: 'Central 1.0 M☉ H protostar surrounded by inner SiO₂ silicate dust, Fe planetesimal metal, and outer H₂O ice tori straddling the 170 K snow line. Activates ULG protoplanetary-accretion@1 (3,072 gas-drag pebbles + 18 composite rigid protoplanet embryos + Hill-sphere accretion).',
    environment: 'deep_space',
    floorEnabled: false,
    gravityEnabled: false,
    workingScaleM: 9.0 * AU_M,
    parts: [
      { id: 'proto-star', name: 'T-Tauri H Protostar (1.0 M☉)', shape: 'Sphere', material: 'H', pos: [0, 0, 0], scale: [3.5e10, 3.5e10, 3.5e10], tempK: 4900, densityKgM3: 1.106e-2 },
      { id: 'disk-silicate', name: 'Inner SiO₂ Silicate Dust Torus (2 AU)', shape: 'Torus', material: 'SiO2', pos: [0, 0, 0], scale: [2.9e11, 4.2e10, 2.9e11], innerRadiusRatio: 0.55, tempK: 390, densityKgM3: 1.2e-8, initAngVel: [0, 7.5e-8, 0] },
      { id: 'disk-iron', name: 'Mid-Disk Fe Planetesimal Belt (4 AU)', shape: 'Torus', material: 'Fe', pos: [0, 0, 0], scale: [5.8e11, 6.5e10, 5.8e11], innerRadiusRatio: 0.62, tempK: 195, densityKgM3: 5.5e-9, initAngVel: [0, 3.6e-8, 0] },
      { id: 'disk-ice', name: 'Outer H₂O Snow-Line Frost Torus (9 AU)', shape: 'Torus', material: 'H2O', pos: [0, 0, 0], scale: [1.35e12, 1.4e11, 1.35e12], innerRadiusRatio: 0.64, tempK: 82, densityKgM3: 2.2e-9, initAngVel: [0, 1.4e-8, 0] }
    ]
  };

  // 14. Stellar Nebula Forming a Star (1 Light-Year Molecular Cloud -> Main-Sequence Fusion Star)
  const LY_M = 9.4607304725808e15;
  const stellarNebulaStar = {
    id: 'stellar-nebula-star',
    name: '14. Stellar Nebula Forming a Star (1 ly)',
    description: 'Cold 12 K interstellar H₂ molecular cloud (1.0 ly across, ~4.06 M☉ supercritical Bonnor-Ebert mass) collapsing under canonical SchroederScaleAtlas self-gravity + compressible hydro EOS into a blazing Main-Sequence hydrogen-fusing star.',
    environment: 'deep_space',
    floorEnabled: false,
    gravityEnabled: false,
    workingScaleM: LY_M,
    parts: [
      { id: 'stellar-cloud-h2', name: '1 ly Interstellar H₂ Molecular Cloud', shape: 'Sphere', material: 'H', pos: [0, 0, 0], scale: [0.5 * LY_M, 0.5 * LY_M, 0.5 * LY_M], tempK: 12 }
    ]
  };

  // 15. Stellar Dyson Ring Collector (1 AU Segmented Ring Orbiting a Live Fusing Star)
  // 12 independent orbital photovoltaic/radiator truss segments (Si collector face + C#graphite-A9 radiator back +
  // Ti structural spar + Cu power bus) launched at exact Keplerian orbital velocity v_K = sqrt(G M_sun / 1 AU) = 29,785 m/s
  // around a live 1.0 M☉ H star, held in orbit by real central Newtonian gravity & heated by Stefan-Boltzmann irradiation!
  const dysonOrbitR = AU_M;
  const dysonVK = Math.sqrt((WORKSHOP_NEWTON_G_SI * WORKSHOP_SOLAR_MASS_KG) / dysonOrbitR);
  const dysonOmega = dysonVK / dysonOrbitR;
  const dysonParts = [
    {
      id: 'dyson-star',
      name: 'Central G2V H Star (1.0 M☉)',
      shape: 'Sphere',
      material: 'H',
      pos: [0, 0, 0],
      scale: [1.8e10, 1.8e10, 1.8e10],
      tempK: 5778,
      densityKgM3: 0.08145 // Exact (4/3)*pi*(1.8e10)^3 * 0.08145 = 1.988e30 kg = 1.00 M_sun
    }
  ];
  const nDysonSegs = 12;
  for (let k = 0; k < nDysonSegs; k += 1) {
    const deg = k * (360 / nDysonSegs);
    const rad = (deg * Math.PI) / 180;
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    // Exact circular Keplerian velocity in XZ plane (counter-clockwise looking down +Y -> v = (-sin, 0, +cos)*vK, spin = -omega around Y)
    const vx = -s * dysonVK;
    const vz = c * dysonVK;
    const rInner = dysonOrbitR - 3.6e9;
    const rMid = dysonOrbitR;
    const rOuter = dysonOrbitR + 3.6e9;
    const wg = `dyson-seg-${k + 1}`;
    // Tangential arc length per segment = 2*pi*R / 12 ≈ 7.83e10 m -> half-length 3.3e10 m leaves clean ~1.2e10 m separation gap!
    // Effective open-truss / thin-film megastructure envelope density (2e-5 kg/m^3 -> ~3.6e26 kg per arc = 0.00018 M_sun,
    // total ring = 0.22% M_sun for crisp Keplerian stability & realistic Stefan-Boltzmann radiative equilibration from 220 K -> ~296 K!).
    const dysonBulkRho = 2.0e-5;
    dysonParts.push(
      {
        id: `dyson-pv-${k + 1}`,
        name: `Si Photovoltaic Collector ${k + 1}`,
        shape: 'Box',
        material: 'Si',
        pos: [c * rInner, 0, s * rInner],
        rotDeg: [0, -deg, 0],
        scale: [1.6e9, 1.35e10, 3.25e10],
        tempK: 220,
        densityKgM3: dysonBulkRho,
        weldGroupId: wg,
        initVel: [vx, 0, vz],
        initAngVel: [0, -dysonOmega, 0]
      },
      {
        id: `dyson-truss-${k + 1}`,
        name: `Ti Orbital Ring Truss ${k + 1}`,
        shape: 'Box',
        material: 'Ti',
        pos: [c * rMid, 0, s * rMid],
        rotDeg: [0, -deg, 0],
        scale: [2.2e9, 0.95e10, 3.35e10],
        tempK: 220,
        densityKgM3: dysonBulkRho,
        weldGroupId: wg,
        initVel: [vx, 0, vz],
        initAngVel: [0, -dysonOmega, 0]
      },
      {
        id: `dyson-rad-${k + 1}`,
        name: `Graphite Thermal Radiator ${k + 1}`,
        shape: 'Box',
        material: 'C',
        polytopeId: 'graphite-A9',
        pos: [c * rOuter, 0, s * rOuter],
        rotDeg: [0, -deg, 0],
        scale: [1.6e9, 1.45e10, 3.10e10],
        tempK: 220,
        densityKgM3: dysonBulkRho,
        weldGroupId: wg,
        initVel: [vx, 0, vz],
        initAngVel: [0, -dysonOmega, 0]
      },
      {
        id: `dyson-bus-${k + 1}`,
        name: `Cu Power Collector Rail ${k + 1}`,
        shape: 'Box',
        material: 'Cu',
        pos: [c * rMid, 1.15e10, s * rMid],
        rotDeg: [0, -deg, 0],
        scale: [2.0e9, 0.25e10, 3.30e10],
        tempK: 220,
        densityKgM3: dysonBulkRho,
        weldGroupId: wg,
        initVel: [vx, 0, vz],
        initAngVel: [0, -dysonOmega, 0]
      }
    );
  }
  const stellarDysonRing = {
    id: 'stellar-dyson-ring',
    name: '15. Stellar Dyson Ring Collector (1 AU)',
    description: '12 independent Si/Ti/Cu/Graphite megastructure ring collector arcs orbiting a live 1.0 M☉ star at 1 AU (29.8 km/s Keplerian velocity) in deep space, coupled strictly by central Newtonian gravity and inverse-square Stefan–Boltzmann stellar irradiation.',
    environment: 'deep_space',
    floorEnabled: false,
    gravityEnabled: false,
    workingScaleM: 2.4 * AU_M,
    parts: dysonParts
  };

  // 16. Galactic Nebula Forming a Spiral Galaxy (100 kly · SchroederScaleAtlas Multipole + NFW DM Halo + SMBH)
  const KLY_M = 1e3 * LY_M;
  const galacticNebulaSpiral = {
    id: 'galactic-nebula-spiral',
    name: '16. Galactic Nebula Forming a Spiral Galaxy (100 kly)',
    description: '100 kly rotating protogalactic H/He nebula & galactic bulge (~3×10¹¹ M☉) activating ULG galactic-mhd-evolution@1 (4,096-body SchroederScaleAtlas 3D multipole self-gravity + NFW dark-matter halo + central SMBH) winding into luminous spiral arms.',
    environment: 'deep_space',
    floorEnabled: false,
    gravityEnabled: false,
    workingScaleM: 100.0 * KLY_M,
    parts: [
      { id: 'gal-disk-h', name: '100 kly Protogalactic H Disk', shape: 'Cylinder', material: 'H', pos: [0, 0, 0], scale: [50.0 * KLY_M, 6.0 * KLY_M, 50.0 * KLY_M], tempK: 140, densityKgM3: 1.4e-21, initAngVel: [0, 7.5e-16, 0] },
      { id: 'gal-bulge-he', name: 'Central Galactic H/He Bulge Core', shape: 'Sphere', material: 'He', pos: [0, 0, 0], scale: [9.5 * KLY_M, 9.5 * KLY_M, 9.5 * KLY_M], tempK: 950, densityKgM3: 1.8e-20 }
    ]
  };

  // 17. Big Bang Cosmic Web (200 Mpc · 1-Submit FLRW 3D-FFT TreePM + Zel'dovich ICs + Live GPU P(k))
  const MPC_M = 3.085677581491367e22;
  const bigBangCosmicWeb = {
    id: 'big-bang-cosmic-web',
    name: '17. Big Bang Cosmic Web (200 Mpc FLRW)',
    description: 'Primordial 3,000 K recombining H/He cosmological volume (200 Mpc box, Ω_m = 0.31, Ω_Λ = 0.69) activating ULG flrw-treepm-cosmology@1 (1-submit 3D-FFT FLRW TreePM + Zel’dovich ICs + live 16-bin P(k)) evolving from z ≈ 12 into glowing dark-matter & baryon cosmic-web filaments.',
    environment: 'deep_space',
    floorEnabled: false,
    gravityEnabled: false,
    workingScaleM: 200.0 * MPC_M,
    parts: [
      { id: 'cosmo-primordial-h', name: '200 Mpc Primordial Recombination Volume (H/He)', shape: 'Box', material: 'H', pos: [0, 0, 0], scale: [100.0 * MPC_M, 100.0 * MPC_M, 100.0 * MPC_M], tempK: 3000, densityKgM3: 2.7e-27 }
    ]
  };

  // 18. Deuterium Sphere X-Ray Fusion (ICF Hohlraum Ablative Implosion · 1.2 mm Capsule · 22 MK keV X-Rays)
  // Pure Gate 1 H@H-2 Deuterium sphere inside an open-windowed P2-balanced symmetric Gold (Au) / Tungsten (W)
  // 22 MK (~1.9 keV, λ = 0.13 nm) X-ray hohlraum. ZERO role tags — delete or cool the X-ray emitters to 300 K
  // and ablation/implosion/fusion drop strictly to 0; swap H@H-2 -> H@H-1 protium and fusion drops to 0!
  const deuteriumXrayFusion = {
    id: 'deuterium-xray-fusion',
    name: '18. Deuterium Sphere X-Ray Fusion (ICF)',
    description: 'Cryogenic 20 K Gate-1 Deuterium (H@H-2, R = 1.2 mm) sphere centered inside an open-windowed 22 MK (~1.9 keV) Gold/Tungsten X-ray hohlraum. Live 3D Stefan–Boltzmann X-ray flux ablates the capsule surface, driving a spherical rocket implosion to Gbar pressure and multi-keV core temperatures where certified Eshkol Bosch–Hale D–D & secondary D–T/D–³He fusion ignites.',
    environment: 'deep_space',
    floorEnabled: false,
    gravityEnabled: false,
    workingScaleM: 8.5e-3,
    simDtSec: 1.0e-10,
    parts: [
      {
        id: 'icf-deuterium-sphere',
        name: 'Cryogenic Deuterium (D) Sphere',
        shape: 'Sphere',
        material: 'H',
        isotope: 'H-2',
        pos: [0, 0, 0],
        scale: [1.2e-3, 1.2e-3, 1.2e-3],
        tempK: 20,
        densityKgM3: 170,
        continuum: true
      },
      // Open-windowed symmetric Gold (Au) hohlraum rings (leave equatorial viewing window unobstructed!)
      {
        id: 'hohlraum-ring-top',
        name: 'Au Hohlraum Upper Ring (22 MK X-Ray)',
        shape: 'Tube',
        material: 'Au',
        pos: [0, 2.55e-3, 0],
        scale: [3.55e-3, 0.48e-3, 3.55e-3],
        innerRadiusRatio: 0.76,
        tempK: 2.2e7,
        isStatic: true
      },
      {
        id: 'hohlraum-ring-bot',
        name: 'Au Hohlraum Lower Ring (22 MK X-Ray)',
        shape: 'Tube',
        material: 'Au',
        pos: [0, -2.55e-3, 0],
        scale: [3.55e-3, 0.48e-3, 3.55e-3],
        innerRadiusRatio: 0.76,
        tempK: 2.2e7,
        isStatic: true
      },
      // 4 symmetric equatorial Au X-ray radiation converter emitter panels (±X, ±Z, P2-balanced solid angle)
      {
        id: 'xray-emitter-px',
        name: 'Au X-Ray Converter +X',
        shape: 'Cylinder',
        material: 'Au',
        pos: [3.35e-3, 0, 0],
        rotDeg: [0, 0, 90],
        scale: [1.32e-3, 0.22e-3, 1.32e-3],
        tempK: 2.2e7,
        isStatic: true
      },
      {
        id: 'xray-emitter-nx',
        name: 'Au X-Ray Converter -X',
        shape: 'Cylinder',
        material: 'Au',
        pos: [-3.35e-3, 0, 0],
        rotDeg: [0, 0, 90],
        scale: [1.32e-3, 0.22e-3, 1.32e-3],
        tempK: 2.2e7,
        isStatic: true
      },
      {
        id: 'xray-emitter-pz',
        name: 'Au X-Ray Converter +Z',
        shape: 'Cylinder',
        material: 'Au',
        pos: [0, 0, 3.35e-3],
        rotDeg: [90, 0, 0],
        scale: [1.32e-3, 0.22e-3, 1.32e-3],
        tempK: 2.2e7,
        isStatic: true
      },
      {
        id: 'xray-emitter-nz',
        name: 'Au X-Ray Converter -Z',
        shape: 'Cylinder',
        material: 'Au',
        pos: [0, 0, -3.35e-3],
        rotDeg: [90, 0, 0],
        scale: [1.32e-3, 0.22e-3, 1.32e-3],
        tempK: 2.2e7,
        isStatic: true
      },
      // 2 symmetric polar Tungsten (W) laser-entrance-hole X-ray converter caps (±Y)
      {
        id: 'xray-emitter-py',
        name: 'W Polar X-Ray Cap +Y',
        shape: 'Tube',
        material: 'W',
        pos: [0, 3.55e-3, 0],
        scale: [1.60e-3, 0.22e-3, 1.60e-3],
        innerRadiusRatio: 0.48,
        tempK: 2.2e7,
        isStatic: true
      },
      {
        id: 'xray-emitter-ny',
        name: 'W Polar X-Ray Cap -Y',
        shape: 'Tube',
        material: 'W',
        pos: [0, -3.55e-3, 0],
        scale: [1.60e-3, 0.22e-3, 1.60e-3],
        innerRadiusRatio: 0.48,
        tempK: 2.2e7,
        isStatic: true
      }
    ]
  };

  // 19. Two-Stage Thermonuclear Drop (Pu/U-235 primary + welded Fe radiation casing + H-2/H-3 secondary + 150m–6.5km range)
  const thermonuclearTwoStageDrop = {
    id: 'thermonuclear-two-stage-drop',
    name: '19. Two-Stage Thermonuclear Drop (Pu/U-235 + D-T)',
    description: 'First-principles two-stage thermonuclear excursion! A Pu sphere falls through a U-235 hollow cylinder inside a welded Fe radiation casing housing H-2 (deuterium) and H-3 (tritium) cylinders; prompt fission radiation and heat ignite a multi-PJ Bosch-Hale D-T fusion burn across the 150m–6.5km first-principles brick, wood, glass, stone, tarmac & bridge test range.',
    environment: 'earth_lab',
    parts: [
      { id: 'hb-casing-bot', name: 'Fe Casing Base Plate', shape: 'Box', material: 'Fe', pos: [0, 0.061, 0], scale: [0.646, 0.061, 0.74], weldGroupId: 'hb-casing', isStatic: true },
      { id: 'hb-casing-wall', name: 'Fe Radiation Casing Tube', shape: 'Tube', material: 'Fe', pos: [0, 0.905, 0], scale: [0.58, 0.784, 0.58], innerRadiusRatio: 0.72, weldGroupId: 'hb-casing', isStatic: true },
      { id: 'hb-casing-top', name: 'Fe Casing Top Plate', shape: 'Box', material: 'Fe', pos: [0, 1.749, 0], scale: [0.646, 0.061, 0.74], weldGroupId: 'hb-casing', isStatic: true },
      { id: 'hollow-cyl', name: 'U-235 Primary Hollow Cylinder', shape: 'Tube', material: 'U', isotope: 'U-235', pos: [0, 0.227, 0], scale: [0.122, 0.105, 0.122], innerRadiusRatio: 0.63, isStatic: true },
      { id: 'stand-leg-r', name: 'Al Stage Bracket (+X)', shape: 'Box', material: 'Al', pos: [0.35, 0.74, 0], scale: [0.075, 0.02, 0.18], isStatic: true },
      { id: 'stand-leg-l', name: 'Al Stage Bracket (-X)', shape: 'Box', material: 'Al', pos: [-0.35, 0.74, 0], scale: [0.075, 0.02, 0.18], isStatic: true },
      { id: 'drop-sphere', name: 'Pu Falling Sphere', shape: 'Sphere', material: 'Pu', pos: [0, 0.56, 0], scale: [0.066, 0.066, 0.066], isStatic: false },
      { id: 'hb-fuel-h2', name: 'Deuterium (H-2) Stage Cylinder', shape: 'Cylinder', material: 'H', isotope: 'H-2', pos: [0, 0.96, 0], scale: [0.34, 0.20, 0.34], isStatic: false },
      { id: 'hb-fuel-h3', name: 'Tritium (H-3) Stage Cylinder', shape: 'Cylinder', material: 'H', isotope: 'H-3', pos: [0, 1.362, 0], scale: [0.34, 0.20, 0.34], isStatic: false },
      ...buildCriticalNearFieldProps(0.55),
      ...buildCriticalRangeEnvironmentParts()
    ]
  };

  return Object.freeze([
    gearBearingBench,
    electricMotorCart,
    fissionReactor,
    fusionTokamak,
    steamEngine,
    twoStrokeEngine,
    fourStrokeEngine,
    dieselEngine,
    criticalMassDrop,
    nanoAtpSynthase,
    nanoDiamondoidGears,
    hooverDamHydro,
    protoplanetaryDiskPlanet,
    stellarNebulaStar,
    stellarDysonRing,
    galacticNebulaSpiral,
    bigBangCosmicWeb,
    deuteriumXrayFusion,
    thermonuclearTwoStageDrop
  ].map((p) => normalizeWorkshopAssembly(p)));
}

// ---- Reusable Template Persistence & Drop-Into-Scene Helpers ----

function getDefaultStorage() {
  try {
    return typeof globalThis !== 'undefined' ? globalThis.localStorage : null;
  } catch {
    return null;
  }
}

function getDefaultIndexedDb() {
  try {
    return typeof globalThis !== 'undefined' ? globalThis.indexedDB : null;
  } catch {
    return null;
  }
}

const FORBIDDEN_TOMBSTONE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function validateWorkshopAssemblyBounds(assembly) {
  const rawParts = Array.isArray(assembly?.parts) ? assembly.parts : [];
  const rawPartCount = rawParts.length;
  const normalized = normalizeWorkshopAssembly(assembly);
  const { groups, disconnectedWeldSplits } = partitionPhysicalWeldGroups(normalized.parts);
  const bodyCount = groups.length;
  const materialCount = countDistinctWorkshopMaterials(normalized.parts);
  if (rawPartCount > MAX_WORKSHOP_SUB_PRIMS) {
    return {
      ok: false,
      error: `Assembly exceeds ${MAX_WORKSHOP_SUB_PRIMS} primitive limit (got ${rawPartCount})`,
      normalized,
      partCount: rawPartCount,
      bodyCount,
      materialCount,
      disconnectedWeldSplits
    };
  }
  if (bodyCount > MAX_WORKSHOP_BODIES) {
    const splitNote = disconnectedWeldSplits.length > 0
      ? `; ${disconnectedWeldSplits.length} disconnected weld group${disconnectedWeldSplits.length === 1 ? '' : 's'} split into separate bodies`
      : '';
    return {
      ok: false,
      error: `Assembly exceeds ${MAX_WORKSHOP_BODIES} rigid body limit (got ${bodyCount}${splitNote})`,
      normalized,
      partCount: normalized.parts.length,
      bodyCount,
      materialCount,
      disconnectedWeldSplits
    };
  }
  if (materialCount > MAX_WORKSHOP_MATERIALS) {
    return {
      ok: false,
      error: `Assembly exceeds ${MAX_WORKSHOP_MATERIALS} unique material limit (got ${materialCount})`,
      normalized,
      partCount: normalized.parts.length,
      bodyCount,
      materialCount,
      disconnectedWeldSplits
    };
  }
  return {
    ok: true,
    error: null,
    normalized,
    partCount: normalized.parts.length,
    bodyCount,
    materialCount,
    disconnectedWeldSplits
  };
}

function sanitizeTemplateTombstones(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const entries = [];
  for (const [k, v] of Object.entries(raw)) {
    const id = trimClamp(k, 64, '');
    if (!id || FORBIDDEN_TOMBSTONE_KEYS.has(id)) continue;
    const ts = finiteNumOpt(v);
    if (ts === null || ts <= 0) continue;
    entries.push([id, Math.trunc(ts)]);
  }
  entries.sort((a, b) => b[1] - a[1]);
  const out = {};
  for (let i = 0; i < entries.length && i < MAX_WORKSHOP_TEMPLATE_TOMBSTONES; i += 1) {
    out[entries[i][0]] = entries[i][1];
  }
  return out;
}

function loadTemplateTombstones(storage = undefined) {
  const store = storage !== undefined ? storage : getDefaultStorage();
  if (!store || typeof store.getItem !== 'function') return {};
  try {
    const raw = store.getItem(ULG_WORKSHOP_TEMPLATE_TOMBSTONES_STORAGE_KEY);
    if (!raw) return {};
    return sanitizeTemplateTombstones(JSON.parse(raw));
  } catch {
    return {};
  }
}

function saveTemplateTombstones(tombstones, storage = undefined) {
  const store = storage !== undefined ? storage : getDefaultStorage();
  if (!store) return false;
  const clean = sanitizeTemplateTombstones(tombstones);
  const keys = Object.keys(clean);
  if (keys.length === 0) {
    try {
      store.removeItem?.(ULG_WORKSHOP_TEMPLATE_TOMBSTONES_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }
  if (typeof store.setItem !== 'function') return false;
  try {
    store.setItem(ULG_WORKSHOP_TEMPLATE_TOMBSTONES_STORAGE_KEY, JSON.stringify(clean));
    return true;
  } catch {
    return false;
  }
}

function sanitizeSavedTemplateArray(parsed) {
  if (!Array.isArray(parsed)) return [];
  const valid = [];
  const seen = new Set();
  for (let i = 0; i < parsed.length && valid.length < MAX_SAVED_TEMPLATES; i += 1) {
    const item = parsed[i];
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    try {
      const norm = normalizeWorkshopAssembly(item);
      if (seen.has(norm.id)) continue;
      if (partitionPhysicalWeldGroups(norm.parts).groups.length > MAX_WORKSHOP_BODIES) continue;
      if (countDistinctWorkshopMaterials(norm.parts) > MAX_WORKSHOP_MATERIALS) continue;
      seen.add(norm.id);
      valid.push(norm);
    } catch {
      // Skip single corrupt or oversized entry without dropping valid saved templates
    }
  }
  return valid;
}

function tryPersistTemplateListToStorage(store, list) {
  if (!store || typeof store.setItem !== 'function') {
    return { persisted: false, partialLocalPersisted: false, localCount: 0, evictedCaches: false };
  }
  const payload = JSON.stringify(list);
  try {
    store.setItem(ULG_WORKSHOP_TEMPLATE_STORAGE_KEY, payload);
    return { persisted: true, partialLocalPersisted: false, localCount: list.length, evictedCaches: false };
  } catch {
    // Shared 5 MB origin localStorage can be filled by rebuildable Studio SPH derived-artifact caches.
    // Evict only explicitly derived-artifact-cache-only Studio keys and retry once!
    let evicted = false;
    if (typeof store.removeItem === 'function') {
      for (const cacheKey of ULG_WORKSHOP_REBUILDABLE_CACHE_KEYS) {
        try {
          if (typeof store.getItem !== 'function' || store.getItem(cacheKey) !== null) {
            store.removeItem(cacheKey);
            evicted = true;
          }
        } catch {
          // Ignore individual key eviction failures
        }
      }
      if (evicted) {
        try {
          store.setItem(ULG_WORKSHOP_TEMPLATE_STORAGE_KEY, payload);
          return { persisted: true, partialLocalPersisted: false, localCount: list.length, evictedCaches: true };
        } catch {
          // Continue to clipboard eviction and newest-prefix fallback
        }
      }
      // Next reclaim rebuildable clipboard cache if it is blocking template persistence
      try {
        if (typeof store.getItem !== 'function' || store.getItem(ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY) !== null) {
          store.removeItem(ULG_WORKSHOP_CLIPBOARD_STORAGE_KEY);
          evicted = true;
          store.setItem(ULG_WORKSHOP_TEMPLATE_STORAGE_KEY, payload);
          return { persisted: true, partialLocalPersisted: false, localCount: list.length, evictedCaches: true };
        }
      } catch {
        // Continue to newest-prefix fallback
      }
    }
    // If full catalog exceeds origin quota, binary-search the largest newest prefix that fits
    // so the most recently saved/active template stays available for instant sync boot!
    if (list.length > 1) {
      let lo = 1;
      let hi = list.length - 1;
      let bestK = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        try {
          store.setItem(ULG_WORKSHOP_TEMPLATE_STORAGE_KEY, JSON.stringify(list.slice(0, mid)));
          bestK = mid;
          lo = mid + 1;
        } catch {
          hi = mid - 1;
        }
      }
      if (bestK >= 1) {
        return { persisted: true, partialLocalPersisted: true, localCount: bestK, evictedCaches: evicted };
      }
    }
    // Even 1 template does not fit: remove stale multi-MB template blob so active_template_v1
    // and tombstones are not starved (complete catalog lives durably in IndexedDB).
    if (typeof store.removeItem === 'function') {
      try {
        if (typeof store.getItem !== 'function' || store.getItem(ULG_WORKSHOP_TEMPLATE_STORAGE_KEY) !== null) {
          store.removeItem(ULG_WORKSHOP_TEMPLATE_STORAGE_KEY);
        }
      } catch {
        // Ignore removal failure
      }
    }
    return { persisted: false, partialLocalPersisted: false, localCount: 0, evictedCaches: evicted };
  }
}

function openWorkshopTemplatesIdb(idbFactory = undefined, timeoutMs = 2500) {
  const idb = idbFactory !== undefined ? idbFactory : getDefaultIndexedDb();
  if (!idb || typeof idb.open !== 'function') return Promise.resolve(null);
  return new Promise((resolve) => {
    let settled = false;
    const finish = (db) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(db);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    try {
      const req = idb.open(ULG_WORKSHOP_TEMPLATE_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        try {
          const db = req.result;
          if (db && !db.objectStoreNames.contains(ULG_WORKSHOP_TEMPLATE_IDB_STORE)) {
            db.createObjectStore(ULG_WORKSHOP_TEMPLATE_IDB_STORE);
          }
        } catch {
          // Handled by onerror/onsuccess
        }
      };
      req.onsuccess = () => finish(req.result || null);
      req.onerror = () => finish(null);
      req.onblocked = () => finish(null);
    } catch {
      finish(null);
    }
  });
}

async function readWorkshopIdbKv(key, idbFactory = undefined) {
  const db = await openWorkshopTemplatesIdb(idbFactory);
  if (!db) return { ok: false, value: undefined };
  return new Promise((resolve) => {
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch { /* ignore */ }
      resolve(res);
    };
    try {
      const tx = db.transaction(ULG_WORKSHOP_TEMPLATE_IDB_STORE, 'readonly');
      const store = tx.objectStore(ULG_WORKSHOP_TEMPLATE_IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => finish({ ok: true, value: req.result });
      req.onerror = () => finish({ ok: false, value: undefined });
      tx.onabort = () => finish({ ok: false, value: undefined });
    } catch {
      finish({ ok: false, value: undefined });
    }
  });
}

async function writeWorkshopIdbKvEntries(entries, idbFactory = undefined) {
  const db = await openWorkshopTemplatesIdb(idbFactory);
  if (!db) return false;
  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok) => {
      if (settled) return;
      settled = true;
      try { db.close(); } catch { /* ignore */ }
      resolve(ok);
    };
    try {
      const tx = db.transaction(ULG_WORKSHOP_TEMPLATE_IDB_STORE, 'readwrite');
      const store = tx.objectStore(ULG_WORKSHOP_TEMPLATE_IDB_STORE);
      for (const [key, val] of entries) {
        if (val === undefined) {
          if (typeof store.delete === 'function') store.delete(key);
          else store.put('', key);
        } else {
          store.put(val, key);
        }
      }
      tx.oncomplete = () => finish(true);
      tx.onerror = () => finish(false);
      tx.onabort = () => finish(false);
    } catch {
      finish(false);
    }
  });
}

export async function loadSavedTemplatesFromIdb(idbFactory = undefined) {
  const res = await readWorkshopIdbKv(ULG_WORKSHOP_TEMPLATE_IDB_KEY, idbFactory);
  return res.ok ? sanitizeSavedTemplateArray(res.value) : null;
}

export async function loadTemplateTombstonesFromIdb(idbFactory = undefined) {
  const res = await readWorkshopIdbKv(ULG_WORKSHOP_TEMPLATE_TOMBSTONES_IDB_KEY, idbFactory);
  return res.ok ? sanitizeTemplateTombstones(res.value) : null;
}

export async function saveTemplatesToIdb(templates, idbFactory = undefined) {
  const clean = sanitizeSavedTemplateArray(templates);
  return writeWorkshopIdbKvEntries([[ULG_WORKSHOP_TEMPLATE_IDB_KEY, clean]], idbFactory);
}

export async function saveTemplatesAndTombstonesToIdb(templates, tombstones, idbFactory = undefined) {
  const cleanTemplates = sanitizeSavedTemplateArray(templates);
  const cleanTombstones = sanitizeTemplateTombstones(tombstones);
  return writeWorkshopIdbKvEntries([
    [ULG_WORKSHOP_TEMPLATE_IDB_KEY, cleanTemplates],
    [ULG_WORKSHOP_TEMPLATE_TOMBSTONES_IDB_KEY, cleanTombstones]
  ], idbFactory);
}

export async function loadActiveWorkshopTemplateSelectionFromIdb(idbFactory = undefined) {
  const res = await readWorkshopIdbKv(ULG_WORKSHOP_ACTIVE_TEMPLATE_IDB_KEY, idbFactory);
  if (!res.ok || typeof res.value !== 'string') return null;
  const cleanId = trimClamp(res.value, 64, '');
  return cleanId || null;
}

export async function saveActiveWorkshopTemplateSelectionToIdb(templateId, idbFactory = undefined) {
  const cleanId = trimClamp(templateId, 64, '');
  if (!cleanId) {
    return writeWorkshopIdbKvEntries([[ULG_WORKSHOP_ACTIVE_TEMPLATE_IDB_KEY, undefined]], idbFactory);
  }
  return writeWorkshopIdbKvEntries([[ULG_WORKSHOP_ACTIVE_TEMPLATE_IDB_KEY, cleanId]], idbFactory);
}

export function mergeWorkshopTemplateCatalogs(
  fromLocal = [],
  fromIdb = [],
  localTombstones = {},
  idbTombstones = {}
) {
  const cleanLocal = sanitizeSavedTemplateArray(fromLocal);
  const cleanIdb = sanitizeSavedTemplateArray(fromIdb);
  const mergedRawTombstones = {};
  const tLoc = sanitizeTemplateTombstones(localTombstones);
  const tIdb = sanitizeTemplateTombstones(idbTombstones);
  for (const [id, ts] of Object.entries(tIdb)) {
    mergedRawTombstones[id] = Math.max(mergedRawTombstones[id] || 0, ts);
  }
  for (const [id, ts] of Object.entries(tLoc)) {
    mergedRawTombstones[id] = Math.max(mergedRawTombstones[id] || 0, ts);
  }
  const tombstones = sanitizeTemplateTombstones(mergedRawTombstones);

  const byId = new Map();
  let order = 0;
  for (const item of cleanIdb) {
    if (!byId.has(item.id)) {
      byId.set(item.id, { item, order: order++ });
    }
  }
  for (const item of cleanLocal) {
    const existing = byId.get(item.id);
    if (!existing) {
      byId.set(item.id, { item, order: order++ });
    } else {
      const localTs = Number(item.savedAtMs) || 0;
      const existingTs = Number(existing.item.savedAtMs) || 0;
      if (localTs > existingTs) {
        existing.item = item;
      }
    }
  }

  const kept = [];
  for (const entry of byId.values()) {
    const delTs = Number(tombstones[entry.item.id]) || 0;
    const itemTs = Number(entry.item.savedAtMs) || 0;
    if (delTs > 0 && delTs >= itemTs) continue;
    kept.push(entry);
  }
  kept.sort((a, b) => {
    const diff = (Number(b.item.savedAtMs) || 0) - (Number(a.item.savedAtMs) || 0);
    return diff !== 0 ? diff : (a.order - b.order);
  });
  return {
    templates: kept.slice(0, MAX_SAVED_TEMPLATES).map((e) => e.item),
    tombstones
  };
}

export function loadSavedTemplates(storage = undefined) {
  const store = storage !== undefined ? storage : getDefaultStorage();
  if (!store || typeof store.getItem !== 'function') return [];
  try {
    const raw = store.getItem(ULG_WORKSHOP_TEMPLATE_STORAGE_KEY);
    if (!raw || raw.length > MAX_IMPORT_JSON_BYTES * 8) return [];
    const parsed = JSON.parse(raw);
    return sanitizeSavedTemplateArray(parsed);
  } catch {
    return [];
  }
}

export async function loadSavedTemplatesDurable(storage = undefined, idbFactory = undefined) {
  const store = storage !== undefined ? storage : getDefaultStorage();
  const fromLocal = loadSavedTemplates(store);
  const localTombstones = loadTemplateTombstones(store);
  const [fromIdb, idbTombstones] = await Promise.all([
    loadSavedTemplatesFromIdb(idbFactory),
    loadTemplateTombstonesFromIdb(idbFactory)
  ]);
  if (!Array.isArray(fromIdb)) {
    return fromLocal.filter((item) => {
      const delTs = Number(localTombstones[item.id]) || 0;
      return !(delTs > 0 && delTs >= (Number(item.savedAtMs) || 0));
    });
  }
  const safeIdbTombstones = idbTombstones || {};
  const merged = mergeWorkshopTemplateCatalogs(fromLocal, fromIdb, localTombstones, safeIdbTombstones);
  const mergedJson = JSON.stringify(merged.templates);
  const mergedTombJson = JSON.stringify(merged.tombstones);
  if (mergedJson !== JSON.stringify(fromIdb) || mergedTombJson !== JSON.stringify(safeIdbTombstones)) {
    await saveTemplatesAndTombstonesToIdb(merged.templates, merged.tombstones, idbFactory);
  }
  if (store) {
    if (mergedJson !== JSON.stringify(fromLocal)) {
      tryPersistTemplateListToStorage(store, merged.templates);
    }
    if (mergedTombJson !== JSON.stringify(localTombstones)) {
      saveTemplateTombstones(merged.tombstones, store);
    }
  }
  return merged.templates;
}

export function saveTemplateToStorageWithStatus(assembly, storage = undefined, fallbackList = null) {
  const store = storage !== undefined ? storage : getDefaultStorage();
  const seed = Array.isArray(fallbackList)
    ? sanitizeSavedTemplateArray(fallbackList)
    : (store ? loadSavedTemplates(store) : []);
  const bounds = validateWorkshopAssemblyBounds(assembly);
  if (!bounds.ok) {
    return {
      ok: false,
      error: bounds.error,
      savedTemplate: null,
      templates: seed,
      persisted: false,
      localPersisted: false,
      partialLocalPersisted: false,
      localCount: 0,
      evictedCaches: false
    };
  }
  const tombstones = loadTemplateTombstones(store);
  const maxSeedTs = seed.reduce((m, t) => Math.max(m, Number(t.savedAtMs) || 0), 0);
  const prevTombTs = Number(tombstones[bounds.normalized.id]) || 0;
  const savedAtMs = Math.max(
    Date.now(),
    maxSeedTs + 1,
    prevTombTs + 1,
    Number(bounds.normalized.savedAtMs) || 0
  );
  const norm = { ...bounds.normalized, savedAtMs };
  if (prevTombTs > 0 && prevTombTs < savedAtMs) {
    delete tombstones[norm.id];
    saveTemplateTombstones(tombstones, store);
  }
  const base = [];
  const seen = new Set([norm.id]);
  for (let i = 0; i < seed.length; i += 1) {
    const item = seed[i];
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    base.push(item);
  }
  base.unshift(norm);
  const trimmed = base.slice(0, MAX_SAVED_TEMPLATES);
  const status = tryPersistTemplateListToStorage(store, trimmed);
  return {
    ok: true,
    error: null,
    savedTemplate: norm,
    templates: trimmed,
    persisted: status.persisted,
    localPersisted: Boolean(status.persisted && !status.partialLocalPersisted),
    partialLocalPersisted: Boolean(status.partialLocalPersisted),
    localCount: status.localCount,
    evictedCaches: status.evictedCaches
  };
}

export async function saveTemplateDurableWithStatus(assembly, storage = undefined, fallbackList = null, idbFactory = undefined) {
  const store = storage !== undefined ? storage : getDefaultStorage();
  const bounds = validateWorkshopAssemblyBounds(assembly);
  if (!bounds.ok) {
    const seed = Array.isArray(fallbackList)
      ? sanitizeSavedTemplateArray(fallbackList)
      : (store ? loadSavedTemplates(store) : []);
    return {
      ok: false,
      error: bounds.error,
      savedTemplate: null,
      templates: seed,
      persisted: false,
      localPersisted: false,
      partialLocalPersisted: false,
      localCount: 0,
      idbPersisted: false,
      evictedCaches: false
    };
  }
  // Synchronous local write first so an immediate reload never loses the save
  const localRes = saveTemplateToStorageWithStatus(assembly, store, fallbackList);
  if (!localRes.ok) {
    return { ...localRes, idbPersisted: false };
  }
  let savedTemplate = localRes.savedTemplate;
  let localPersisted = localRes.localPersisted;
  let partialLocalPersisted = localRes.partialLocalPersisted;
  let localCount = localRes.localCount;
  let evictedCaches = localRes.evictedCaches;

  const [fromIdb, idbTombstones] = await Promise.all([
    loadSavedTemplatesFromIdb(idbFactory),
    loadTemplateTombstonesFromIdb(idbFactory)
  ]);
  const localTombstones = loadTemplateTombstones(store);
  const safeIdbTombstones = idbTombstones || {};
  const maxIdbTs = Array.isArray(fromIdb) ? fromIdb.reduce((m, t) => Math.max(m, Number(t.savedAtMs) || 0), 0) : 0;
  const minRequiredTs = Math.max(maxIdbTs + 1, (Number(safeIdbTombstones[savedTemplate.id]) || 0) + 1);
  if (savedTemplate.savedAtMs < minRequiredTs) {
    savedTemplate = { ...savedTemplate, savedAtMs: minRequiredTs };
    localRes.templates[0] = savedTemplate;
    const retryStatus = tryPersistTemplateListToStorage(store, localRes.templates);
    localPersisted = Boolean(retryStatus.persisted && !retryStatus.partialLocalPersisted);
    partialLocalPersisted = Boolean(retryStatus.partialLocalPersisted);
    localCount = retryStatus.localCount;
    evictedCaches = Boolean(evictedCaches || retryStatus.evictedCaches);
  }

  const merged = mergeWorkshopTemplateCatalogs(
    localRes.templates,
    Array.isArray(fromIdb) ? fromIdb : [],
    localTombstones,
    safeIdbTombstones
  );
  // Keep savedTemplate in IDB only if it survived bounds sanitization
  const survivedSanitize = merged.templates.some((t) => t.id === savedTemplate.id);
  const idbWriteOk = survivedSanitize
    ? await saveTemplatesAndTombstonesToIdb(merged.templates, merged.tombstones, idbFactory)
    : false;
  if (store && JSON.stringify(merged.templates) !== JSON.stringify(localRes.templates)) {
    const syncStatus = tryPersistTemplateListToStorage(store, merged.templates);
    localPersisted = Boolean(syncStatus.persisted && !syncStatus.partialLocalPersisted);
    partialLocalPersisted = Boolean(syncStatus.partialLocalPersisted);
    localCount = syncStatus.localCount;
    evictedCaches = Boolean(evictedCaches || syncStatus.evictedCaches);
  }
  if (store && JSON.stringify(merged.tombstones) !== JSON.stringify(localTombstones)) {
    saveTemplateTombstones(merged.tombstones, store);
  }
  return {
    ok: true,
    error: null,
    savedTemplate,
    templates: merged.templates,
    persisted: Boolean(localPersisted || partialLocalPersisted || idbWriteOk),
    localPersisted,
    partialLocalPersisted,
    localCount,
    idbPersisted: idbWriteOk,
    evictedCaches
  };
}

export function saveTemplateToStorage(assembly, storage = undefined, fallbackList = null) {
  return saveTemplateToStorageWithStatus(assembly, storage, fallbackList).templates;
}

export function deleteTemplateFromStorageWithStatus(templateId, storage = undefined, fallbackList = null) {
  const store = storage !== undefined ? storage : getDefaultStorage();
  const normId = trimClamp(templateId, 64, '');
  const base = Array.isArray(fallbackList)
    ? sanitizeSavedTemplateArray(fallbackList)
    : (store ? loadSavedTemplates(store) : []);
  const prevTarget = base.find((t) => t.id === normId || t.id === templateId);
  const tombstones = loadTemplateTombstones(store);
  const deletedAtMs = Math.max(
    Date.now(),
    (Number(prevTarget?.savedAtMs) || 0) + 1,
    (Number(tombstones[normId]) || 0) + 1
  );
  if (normId && !FORBIDDEN_TOMBSTONE_KEYS.has(normId)) {
    tombstones[normId] = deletedAtMs;
    saveTemplateTombstones(tombstones, store);
  }
  const list = base.filter((t) => t.id !== normId && t.id !== templateId);
  const status = tryPersistTemplateListToStorage(store, list);
  return {
    templates: list,
    deletedAtMs,
    persisted: status.persisted,
    localPersisted: Boolean(status.persisted && !status.partialLocalPersisted),
    partialLocalPersisted: Boolean(status.partialLocalPersisted),
    evictedCaches: status.evictedCaches
  };
}

export async function deleteTemplateDurableWithStatus(templateId, storage = undefined, fallbackList = null, idbFactory = undefined) {
  const store = storage !== undefined ? storage : getDefaultStorage();
  const normId = trimClamp(templateId, 64, '');
  // Sync local delete + tombstone first so an immediate reload never resurrects the template
  const localRes = deleteTemplateFromStorageWithStatus(templateId, store, fallbackList);
  const [fromIdb, idbTombstones] = await Promise.all([
    loadSavedTemplatesFromIdb(idbFactory),
    loadTemplateTombstonesFromIdb(idbFactory)
  ]);
  const safeIdbList = Array.isArray(fromIdb) ? fromIdb : [];
  const safeIdbTombstones = idbTombstones || {};
  const prevIdbTarget = safeIdbList.find((t) => t.id === normId || t.id === templateId);
  const nextTombstones = { ...loadTemplateTombstones(store) };
  if (normId && !FORBIDDEN_TOMBSTONE_KEYS.has(normId)) {
    nextTombstones[normId] = Math.max(
      localRes.deletedAtMs,
      (Number(prevIdbTarget?.savedAtMs) || 0) + 1,
      (Number(safeIdbTombstones[normId]) || 0) + 1
    );
  }
  const merged = mergeWorkshopTemplateCatalogs(localRes.templates, safeIdbList, nextTombstones, safeIdbTombstones);
  const idbPersisted = await saveTemplatesAndTombstonesToIdb(merged.templates, merged.tombstones, idbFactory);
  let localPersisted = localRes.localPersisted;
  let partialLocalPersisted = localRes.partialLocalPersisted;
  let evictedCaches = localRes.evictedCaches;
  if (store) {
    saveTemplateTombstones(merged.tombstones, store);
    if (JSON.stringify(merged.templates) !== JSON.stringify(localRes.templates)) {
      const syncStatus = tryPersistTemplateListToStorage(store, merged.templates);
      localPersisted = Boolean(syncStatus.persisted && !syncStatus.partialLocalPersisted);
      partialLocalPersisted = Boolean(syncStatus.partialLocalPersisted);
      evictedCaches = Boolean(evictedCaches || syncStatus.evictedCaches);
    }
  }
  return {
    templates: merged.templates,
    persisted: Boolean(localPersisted || partialLocalPersisted || idbPersisted),
    localPersisted,
    partialLocalPersisted,
    idbPersisted,
    evictedCaches
  };
}

export function deleteTemplateFromStorage(templateId, storage = undefined, fallbackList = null) {
  return deleteTemplateFromStorageWithStatus(templateId, storage, fallbackList).templates;
}

// ---- Active Custom Template Reload Persistence (sessionStorage + localStorage + IndexedDB) ----

function getDefaultSessionStorage() {
  try {
    return typeof globalThis !== 'undefined' ? globalThis.sessionStorage : null;
  } catch {
    return null;
  }
}

export function saveActiveWorkshopTemplateSelection(templateId, stores = undefined) {
  const cleanId = trimClamp(templateId, 64, '');
  if (!cleanId) {
    clearActiveWorkshopTemplateSelection(stores);
    return null;
  }
  const sess = stores?.sessionStorage !== undefined ? stores.sessionStorage : getDefaultSessionStorage();
  const loc = stores?.localStorage !== undefined ? stores.localStorage : getDefaultStorage();
  try { sess?.setItem?.(ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY, cleanId); } catch {}
  try { loc?.setItem?.(ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY, cleanId); } catch {}
  return cleanId;
}

export async function saveActiveWorkshopTemplateSelectionDurable(templateId, stores = undefined, idbFactory = undefined) {
  const cleanId = saveActiveWorkshopTemplateSelection(templateId, stores);
  await saveActiveWorkshopTemplateSelectionToIdb(cleanId, idbFactory);
  return cleanId;
}

export function loadActiveWorkshopTemplateSelection(stores = undefined) {
  const sess = stores?.sessionStorage !== undefined ? stores.sessionStorage : getDefaultSessionStorage();
  const loc = stores?.localStorage !== undefined ? stores.localStorage : getDefaultStorage();
  try {
    const sVal = sess?.getItem?.(ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY);
    if (sVal && String(sVal).trim()) return trimClamp(sVal, 64, '') || null;
  } catch {}
  try {
    const lVal = loc?.getItem?.(ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY);
    if (lVal && String(lVal).trim()) return trimClamp(lVal, 64, '') || null;
  } catch {}
  return null;
}

export function clearActiveWorkshopTemplateSelection(stores = undefined) {
  const sess = stores?.sessionStorage !== undefined ? stores.sessionStorage : getDefaultSessionStorage();
  const loc = stores?.localStorage !== undefined ? stores.localStorage : getDefaultStorage();
  try { sess?.removeItem?.(ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY); } catch {}
  try { loc?.removeItem?.(ULG_WORKSHOP_ACTIVE_TEMPLATE_STORAGE_KEY); } catch {}
}

export async function clearActiveWorkshopTemplateSelectionDurable(stores = undefined, idbFactory = undefined) {
  clearActiveWorkshopTemplateSelection(stores);
  await saveActiveWorkshopTemplateSelectionToIdb(null, idbFactory);
}

export function resolveBootWorkshopTemplate({
  urlOpts = null,
  savedTemplates = [],
  storedActiveTemplateId = null
} = {}) {
  const emptyResult = { template: null, templateId: null, source: null, pendingIdbTemplateId: null };
  if (urlOpts?.startEmpty) return emptyResult;
  const hasExplicitTpl = Boolean(urlOpts?.hasExplicitTemplate && urlOpts?.templateId);
  if (urlOpts?.hasExplicitPreset && !hasExplicitTpl) return emptyResult;
  const list = Array.isArray(savedTemplates) ? savedTemplates : [];
  if (hasExplicitTpl) {
    const tid = trimClamp(urlOpts.templateId, 64, '');
    if (!tid) return emptyResult;
    const found = list.find((t) => t && t.id === tid) || null;
    return found
      ? { template: found, templateId: found.id, source: 'url', pendingIdbTemplateId: null }
      : { template: null, templateId: null, source: null, pendingIdbTemplateId: tid };
  }
  const storedId = storedActiveTemplateId ? trimClamp(storedActiveTemplateId, 64, '') : '';
  if (storedId) {
    const found = list.find((t) => t && t.id === storedId) || null;
    return found
      ? { template: found, templateId: found.id, source: 'storage', pendingIdbTemplateId: null }
      : { template: null, templateId: null, source: null, pendingIdbTemplateId: storedId };
  }
  return emptyResult;
}

// ---- Multi-Part Workshop Clipboard (Deep-Clone CustomMesh + Safe Weld Remap) ----

export function serializeWorkshopPartsClipboard(parts, {
  workingScaleM = 1.0,
  sourceAssemblyId = null
} = {}) {
  const srcList = Array.isArray(parts) ? parts : [];
  const normParts = srcList
    .filter((p) => p && typeof p === 'object')
    .slice(0, MAX_WORKSHOP_SUB_PRIMS)
    .map((p, idx) => {
      const n = normalizeWorkshopPrimitive(p, idx);
      return {
        ...n,
        customMesh: n.customMesh ? sanitizeWingsMesh(n.customMesh) : null
      };
    });
  return JSON.stringify({
    schema: ULG_WORKSHOP_CLIPBOARD_SCHEMA,
    workingScaleM: clampWorkshopScaleM(workingScaleM),
    sourceAssemblyId: sourceAssemblyId ? trimClamp(sourceAssemblyId, 64, '') : null,
    parts: normParts
  });
}

export function parseWorkshopPartsClipboard(raw) {
  if (raw === null || raw === undefined) return null;
  let obj = raw;
  if (typeof raw === 'string') {
    if (!raw.trim() || raw.length > MAX_IMPORT_JSON_BYTES * 2) return null;
    try {
      obj = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
  if (obj.schema !== ULG_WORKSHOP_CLIPBOARD_SCHEMA) return null;
  if (!Array.isArray(obj.parts) || obj.parts.length === 0 || obj.parts.length > MAX_WORKSHOP_SUB_PRIMS) {
    return null;
  }
  const parts = [];
  for (let i = 0; i < obj.parts.length; i += 1) {
    const rawPart = obj.parts[i];
    if (!rawPart || typeof rawPart !== 'object' || Array.isArray(rawPart)) return null;
    const norm = normalizeWorkshopPrimitive(rawPart, i);
    parts.push({
      ...norm,
      customMesh: norm.customMesh ? sanitizeWingsMesh(norm.customMesh) : null
    });
  }
  return {
    schema: ULG_WORKSHOP_CLIPBOARD_SCHEMA,
    workingScaleM: clampWorkshopScaleM(obj.workingScaleM ?? 1.0),
    sourceAssemblyId: obj.sourceAssemblyId ? trimClamp(obj.sourceAssemblyId, 64, '') : null,
    parts
  };
}

export function instantiateClipboardWorkshopParts(targetAssembly, clipboardPayload, {
  pasteCount = 1,
  workingScaleM = 1.0,
  tagPrefix = null,
  offset = null
} = {}) {
  const payload = parseWorkshopPartsClipboard(clipboardPayload);
  if (!payload) {
    return { ok: false, error: 'Clipboard is empty or does not contain valid Workshop parts.' };
  }
  const target = normalizeWorkshopAssembly(targetAssembly || { parts: [] });
  const srcParts = payload.parts;
  if (target.parts.length + srcParts.length > MAX_WORKSHOP_SUB_PRIMS) {
    return { ok: false, error: `Cannot paste ${srcParts.length} part(s): exceeds ${MAX_WORKSHOP_SUB_PRIMS} primitive limit.` };
  }

  const baseScale = clampWorkshopScaleM(workingScaleM ?? payload.workingScaleM ?? 1.0);
  const safePasteCount = Math.max(1, Math.trunc(Number(pasteCount) || 1));
  let ox = 0; let oy = 0; let oz = 0;
  if (Array.isArray(offset) && offset.length >= 3 && offset.every((v) => Number.isFinite(Number(v)))) {
    ox = Number(offset[0]);
    oy = Number(offset[1]);
    oz = Number(offset[2]);
  } else {
    let minX = Infinity; let maxX = -Infinity;
    for (const p of srcParts) {
      const halfX = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, Number(p.scale?.[0]) || 0);
      minX = Math.min(minX, (Number(p.pos?.[0]) || 0) - halfX);
      maxX = Math.max(maxX, (Number(p.pos?.[0]) || 0) + halfX);
    }
    const spanX = Math.max(WORKSHOP_MIN_HALF_EXTENT_M, maxX - minX);
    const stepX = spanX + Math.max(0.04 * baseScale, spanX * 0.15);
    ox = stepX * safePasteCount;
  }

  const basePrefix = trimClamp(tagPrefix || `paste${Date.now().toString(36).slice(-4)}`, 12, 'paste') || 'paste';
  const existingIds = new Set(target.parts.map((p) => p.id));
  const usedWelds = new Set(target.parts.map((p) => p.weldGroupId).filter(Boolean));
  const weldMap = new Map();
  if (srcParts.length > 1) {
    for (const p of srcParts) {
      if (!p.weldGroupId || weldMap.has(p.weldGroupId)) continue;
      const rawWg = p.weldGroupId;
      const maxTail = Math.max(1, 48 - basePrefix.length - 1);
      let cand = `${basePrefix}-${rawWg.slice(0, maxTail).trim()}`.slice(0, 48).trim();
      let k = 1;
      while (usedWelds.has(cand)) {
        const suf = `-${k}`;
        const headLen = Math.max(1, 48 - basePrefix.length - 1 - suf.length);
        cand = `${basePrefix}-${rawWg.slice(0, headLen).trim()}${suf}`.slice(0, 48).trim();
        k += 1;
      }
      usedWelds.add(cand);
      weldMap.set(rawWg, cand);
    }
  }

  const clampFloorY = resolveWorkshopEnvironmentSettings(target).floorEnabled;
  const roundPos = (v) => (Math.abs(v) >= 1e-3 && Math.abs(v) < 1e4 ? Number(v.toFixed(4)) : v);
  const pasted = srcParts.map((p, i) => {
    const maxIdTail = Math.max(1, 64 - basePrefix.length - 1);
    let uid = `${basePrefix}-${p.id.slice(0, maxIdTail).trim()}`.slice(0, 64).trim();
    let k = 1;
    while (existingIds.has(uid)) {
      const suf = `-${k}`;
      const tailLen = Math.max(1, 64 - basePrefix.length - 1 - suf.length);
      uid = `${basePrefix}-${p.id.slice(0, tailLen).trim()}${suf}`.slice(0, 64).trim();
      k += 1;
    }
    existingIds.add(uid);
    const charExt = Math.max(p.scale[0], p.scale[1], p.scale[2], WORKSHOP_MIN_HALF_EXTENT_M);
    const minDropY = charExt >= 0.015 ? 0.03 : charExt * 0.5;
    const nx = Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, roundPos(p.pos[0] + ox)));
    const rawY = Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, roundPos(p.pos[1] + oy)));
    const nz = Math.max(-WORKSHOP_MAX_POS_M, Math.min(WORKSHOP_MAX_POS_M, roundPos(p.pos[2] + oz)));
    return normalizeWorkshopPrimitive({
      ...p,
      id: uid,
      customMesh: p.customMesh ? sanitizeWingsMesh(p.customMesh) : null,
      pos: [nx, clampFloorY ? Math.max(minDropY, rawY) : rawY, nz],
      weldGroupId: srcParts.length > 1 && p.weldGroupId ? weldMap.get(p.weldGroupId) : null
    }, target.parts.length + i);
  });

  const nextParts = [...target.parts, ...pasted];
  if (partitionPhysicalWeldGroups(nextParts).groups.length > MAX_WORKSHOP_BODIES) {
    return { ok: false, error: `Cannot paste ${pasted.length} part(s): exceeds ${MAX_WORKSHOP_BODIES} rigid body limit.` };
  }
  if (countDistinctWorkshopMaterials(nextParts) > MAX_WORKSHOP_MATERIALS) {
    return { ok: false, error: `Cannot paste ${pasted.length} part(s): exceeds ${MAX_WORKSHOP_MATERIALS} unique material limit.` };
  }
  return {
    ok: true,
    parts: pasted,
    nextParts,
    firstNewIdx: target.parts.length
  };
}

/**
 * Drop a saved template into an existing assembly at an offset, cloning all part IDs
 * and weld-group IDs cleanly so multiple dropped sub-assemblies stay distinct!
 */
export function dropTemplateIntoAssembly(targetAssembly, templateAssembly, {
  offset = [0.8, 0, 0],
  tagPrefix = null
} = {}) {
  const target = normalizeWorkshopAssembly(targetAssembly);
  const tpl = normalizeWorkshopAssembly(templateAssembly);
  const basePrefix = String(tagPrefix || `drop${Date.now().toString(36).slice(-4)}`).trim().slice(0, 12).trim() || 'drop';
  const existingIds = new Set(target.parts.map((p) => p.id));
  const usedWelds = new Set(target.parts.map((p) => p.weldGroupId).filter(Boolean));
  // Per-drop 48-char-safe, whitespace-idempotent weld-group allocator: preserves distinct rigid bodies
  // even across multi-word space boundaries, 45-char shared prefixes, and repeated nested template drops!
  const weldMap = new Map();
  for (const p of tpl.parts) {
    if (!p.weldGroupId || weldMap.has(p.weldGroupId)) continue;
    const rawWg = p.weldGroupId;
    const maxTail = Math.max(1, 48 - basePrefix.length - 1);
    let cand = `${basePrefix}-${rawWg.slice(0, maxTail).trim()}`.slice(0, 48).trim();
    let k = 1;
    while (usedWelds.has(cand)) {
      const suf = `-${k}`;
      const headLen = Math.max(1, 48 - basePrefix.length - 1 - suf.length);
      cand = `${basePrefix}-${rawWg.slice(0, headLen).trim()}${suf}`.slice(0, 48).trim();
      k += 1;
    }
    usedWelds.add(cand);
    weldMap.set(rawWg, cand);
  }
  const ox = finiteNum(offset[0], 0);
  const oy = finiteNum(offset[1], 0);
  const oz = finiteNum(offset[2], 0);

  const cloned = tpl.parts.map((p) => {
    const maxIdTail = Math.max(1, 64 - basePrefix.length - 1);
    let uid = `${basePrefix}-${p.id.slice(0, maxIdTail).trim()}`.slice(0, 64).trim();
    let k = 1;
    while (existingIds.has(uid)) {
      const suf = `-${k}`;
      const tailLen = Math.max(1, 64 - basePrefix.length - 1 - suf.length);
      uid = `${basePrefix}-${p.id.slice(0, tailLen).trim()}${suf}`.slice(0, 64).trim();
      k += 1;
    }
    existingIds.add(uid);
    const roundPos = (v) => (Math.abs(v) >= 1e-3 && Math.abs(v) < 1e4 ? Number(v.toFixed(4)) : v);
    const charExt = Math.max(p.scale[0], p.scale[1], p.scale[2], WORKSHOP_MIN_HALF_EXTENT_M);
    const minDropY = charExt >= 0.015 ? 0.03 : charExt * 0.5;
    const clampFloorY = resolveWorkshopEnvironmentSettings(target).floorEnabled;
    const rawDropY = roundPos(p.pos[1] + oy);
    return {
      ...p,
      id: uid,
      pos: [
        roundPos(p.pos[0] + ox),
        clampFloorY ? Math.max(minDropY, rawDropY) : rawDropY,
        roundPos(p.pos[2] + oz)
      ],
      weldGroupId: p.weldGroupId ? weldMap.get(p.weldGroupId) : null
    };
  });
  return normalizeWorkshopAssembly({
    ...target,
    eshkolClosure: cloned.length > 0 ? null : target.eshkolClosure,
    parts: [...target.parts, ...cloned]
  });
}

export function serializeWorkshopAssemblyJson(assembly) {
  return JSON.stringify(normalizeWorkshopAssembly(assembly), null, 2);
}

export function parseWorkshopAssemblyJson(jsonText) {
  const text = String(jsonText || '');
  if (text.length > MAX_IMPORT_JSON_BYTES) {
    throw new Error(`Workshop assembly JSON exceeds ${MAX_IMPORT_JSON_BYTES} byte limit`);
  }
  const parsed = JSON.parse(text || '{}');
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || !Array.isArray(parsed.parts)) {
    throw new Error('Invalid Workshop assembly JSON: expected object with parts[]');
  }
  if (parsed.parts.length > MAX_WORKSHOP_SUB_PRIMS) {
    throw new Error(`Workshop assembly exceeds ${MAX_WORKSHOP_SUB_PRIMS} primitive limit (got ${parsed.parts.length})`);
  }
  const norm = normalizeWorkshopAssembly(parsed);
  // Count distinct physical rigid weld bodies cleanly before accepting (matching loadAssembly & template persistence)
  const bodyCount = partitionPhysicalWeldGroups(norm.parts).groups.length;
  if (bodyCount > MAX_WORKSHOP_BODIES) {
    throw new Error(`Workshop assembly exceeds ${MAX_WORKSHOP_BODIES} rigid body limit (got ${bodyCount})`);
  }
  const matCount = countDistinctWorkshopMaterials(norm.parts);
  if (matCount > MAX_WORKSHOP_MATERIALS) {
    throw new Error(`Workshop assembly exceeds ${MAX_WORKSHOP_MATERIALS} unique material limit (got ${matCount})`);
  }
  return norm;
}

function fmtLawSi(val, unit = '') {
  if (!Number.isFinite(val)) return '—';
  const a = Math.abs(val);
  if (a === 0) return unit ? `0 ${unit}` : '0';
  if (a >= 1e12) return `${(val / 1e12).toFixed(2)} T${unit}`;
  if (a >= 1e9) return `${(val / 1e9).toFixed(2)} G${unit}`;
  if (a >= 1e6) return `${(val / 1e6).toFixed(2)} M${unit}`;
  if (a >= 1e3) return `${(val / 1e3).toFixed(2)} k${unit}`;
  if (a >= 1e-2) return `${val.toFixed(a < 10 ? 2 : 1)}${unit ? ` ${unit}` : ''}`;
  return `${val.toExponential(2)}${unit ? ` ${unit}` : ''}`;
}

function fmtLawLen(m) {
  if (!Number.isFinite(m)) return '—';
  const a = Math.abs(m);
  if (a >= 9.46073e15 * 0.1) return `${(m / 9.4607304725808e15).toFixed(2)} ly`;
  if (a >= 1.4959787e11 * 0.1) return `${(m / 1.495978707e11).toFixed(2)} AU`;
  if (a >= 1e6) return `${(m / 1e6).toFixed(2)} Mm`;
  if (a >= 1e3) return `${(m / 1e3).toFixed(2)} km`;
  if (a >= 1) return `${m.toFixed(2)} m`;
  if (a >= 1e-3) return `${(m * 1e3).toFixed(1)} mm`;
  if (a >= 1e-6) return `${(m * 1e6).toFixed(1)} µm`;
  if (a >= 1e-9) return `${(m * 1e9).toFixed(1)} nm`;
  return `${m.toExponential(2)} m`;
}

const WORKSHOP_LAW_DAG_EDGES = Object.freeze([
  Object.freeze({ from: 'gate1-mat', to: 'rigid-ppf' }),
  Object.freeze({ from: 'gate1-mat', to: 'self-grav-hydro' }),
  Object.freeze({ from: 'gate1-mat', to: 'em-mhd' }),
  Object.freeze({ from: 'gate1-mat', to: 'neutronics-2g' }),
  Object.freeze({ from: 'gate1-mat', to: 'gate2-chem' }),
  Object.freeze({ from: 'gate1-mat', to: 'mpm-melt' }),
  Object.freeze({ from: 'ss-atlas', to: 'gravity-floor' }),
  Object.freeze({ from: 'ss-atlas', to: 'rigid-ppf' }),
  Object.freeze({ from: 'ss-atlas', to: 'self-grav-hydro' }),
  Object.freeze({ from: 'ss-atlas', to: 'neutronics-2g' }),
  Object.freeze({ from: 'ss-atlas', to: 'fvm-fsi' }),
  Object.freeze({ from: 'gravity-floor', to: 'rigid-ppf' }),
  Object.freeze({ from: 'gravity-floor', to: 'mpm-melt' }),
  Object.freeze({ from: 'em-mhd', to: 'rigid-ppf' }),
  Object.freeze({ from: 'em-mhd', to: 'bosch-hale' }),
  Object.freeze({ from: 'em-mhd', to: 'rad-sb' }),
  Object.freeze({ from: 'neutronics-2g', to: 'fvm-fsi' }),
  Object.freeze({ from: 'neutronics-2g', to: 'mpm-melt' }),
  Object.freeze({ from: 'neutronics-2g', to: 'rad-sb' }),
  Object.freeze({ from: 'self-grav-hydro', to: 'bosch-hale' }),
  Object.freeze({ from: 'self-grav-hydro', to: 'rad-sb' }),
  Object.freeze({ from: 'fvm-fsi', to: 'rigid-ppf' }),
  Object.freeze({ from: 'fvm-fsi', to: 'gate2-chem' }),
  Object.freeze({ from: 'gate2-chem', to: 'fvm-fsi' }),
  Object.freeze({ from: 'rad-sb', to: 'mpm-melt' }),
  Object.freeze({ from: 'mpm-melt', to: 'rigid-ppf' })
]);

/**
 * Pure first-principles per-entity Workshop Law Graph diagnostic evaluator.
 * Derives every node's active/scene/dormant state and exact physical reason strictly from
 * compiled ULG Gate 1-2 closures, Schroeder Scale Atlas chart levels, environment boundary
 * conditions, and optional live GPU telemetry — ZERO role tags or preset-name checks!
 */
export function inspectWorkshopEntityLawGraph(compiled, partIdx = -1, telemetry = null, envOverride = null) {
  if (!compiled || typeof compiled !== 'object') {
    return { entityLabel: 'No Assembly', entityKind: 'scene', partIdx: -1, activeCount: 0, totalCount: 12, nodes: [], edges: [] };
  }
  const assembly = compiled.assembly || { parts: [] };
  const parts = Array.isArray(assembly.parts) ? assembly.parts : [];
  const env = resolveWorkshopEnvironmentSettings(assembly, envOverride || {});
  const sc = compiled.scaleChart || {
    globalBaseLevel: 0, chartScaleM: 1, timeScaleS: 1, selfGravityGChart: 0, activeChartCount: 1, spanOrdersOfMagnitude: 0
  };
  const ap = compiled.activePhysics || {};
  const hasPart = Number.isInteger(partIdx) && partIdx >= 0 && partIdx < parts.length;
  const part = hasPart ? parts[partIdx] : null;
  const mat = part ? resolveWorkshopMaterial(part.material, part.isotope || null, part.polytopeId || null) : null;
  const gasPhys = part ? computePartGasCloudJeansPhysics(part, mat, env) : null;
  const subPrim = hasPart
    ? (compiled.subPrims || []).find((s) => (Number.isInteger(s.origPartIndex) ? s.origPartIndex : s.partIndex) === partIdx) || null
    : null;
  const body = subPrim && Number.isInteger(subPrim.bodyIdx) ? (compiled.bodies?.[subPrim.bodyIdx] || null) : null;
  const liveBody = body && Array.isArray(telemetry?.bodies) ? (telemetry.bodies[body.bodyIdx] || null) : null;
  const hydroPart = hasPart
    ? (compiled.selfGravitatingHydroParts || []).find((gp) => gp.origPartIndex === partIdx) || null
    : null;
  const icfPart = hasPart
    ? (compiled.icfHydroParts || []).find((ip) => ip.origPartIndex === partIdx) || null
    : null;
  const liveHydro = telemetry?.stellarHydro || null;
  const liveIcf = telemetry?.icfHydro || null;

  const liveTempK = liveBody
    ? liveBody.tempK
    : (icfPart && liveIcf
      ? (liveIcf.coreTempK || icfPart.tempK)
      : (hydroPart && liveHydro ? (liveHydro.coreTempK || hydroPart.tempK) : (part ? part.tempK : (telemetry?.maxSolidTempK || env.ambientTempK))));
  const intactFrac = liveBody ? liveBody.intactFrac : 1.0;
  const phaseState = liveBody ? (liveBody.phaseState || 0) : 0;
  const outsideChart = Boolean(subPrim?.outsideActiveChart || body?.outsideActiveChart);
  const partScaleLevel = part
    ? (subPrim?.scaleLevel ?? hydroPart?.scaleLevel ?? icfPart?.scaleLevel ?? partDyadicScaleLevel(part))
    : sc.globalBaseLevel;
  const partChartId = subPrim?.chartId ?? hydroPart?.chartId ?? icfPart?.chartId ?? 0;

  // First-principles nuclear criticality diagnostics for selected material
  const nuc = mat?.nuclear || null;
  const sf1 = nuc?.macroSigF1 || 0;
  const sf2 = nuc?.macroSigF2 || 0;
  const sa1 = nuc?.macroSigA1 || 0;
  const sa2 = nuc?.macroSigA2 || 0;
  const ss12 = nuc?.macroSigS12 || 0;
  const nuFiss = nuc?.nuFiss || 0;
  const sigTr = Math.max(1.5, nuc?.macroSigTr || 15.0);
  const isFissileMat = Boolean(mat && (sf1 > 1e-4 || sf2 > 1e-4));
  const isAbsorberMat = Boolean(mat && sa2 > 20.0 && !isFissileMat);
  const isModeratorMat = Boolean(mat && ss12 > 0.4 && sa2 < 5.0 && !isFissileMat);
  const kInfFast = (sa1 + ss12) > 1e-8 ? (nuFiss * sf1) / (sa1 + ss12) : 0;
  const kInfTherm = (sa1 + ss12) > 1e-8 ? (nuFiss * sf1 + nuFiss * sf2 * (ss12 / Math.max(1e-8, sa2))) / (sa1 + ss12) : 0;
  const d1EstM = 1.0 / (3.0 * sigTr);
  const b2Fast = nuFiss * sf1 > (sa1 + ss12) ? ((nuFiss * sf1 - sa1 - ss12) / Math.max(1e-4, d1EstM)) : 0;
  const rCritBareM = b2Fast > 1e-4 ? Math.max(0.01, (Math.PI / Math.sqrt(b2Fast)) - 2.1312 * d1EstM) : null;

  const magLen = part ? Math.hypot(part.magnetizationT?.[0] || 0, part.magnetizationT?.[1] || 0, part.magnetizationT?.[2] || 0) : 0;
  const emLiveScene = Boolean(
    ap.em
    || telemetry?.emActiveLive
    || telemetry?.activePhysicsLive?.em
    || telemetry?.icfHydro?.mhdActive
    || (telemetry?.emPeakJ || 0) > 1.0
    || (telemetry?.emPeakBT || 0) > 1e-4
  );
  const emDynamicWake = Boolean(!ap.em && emLiveScene);
  const emWakeReason = String(telemetry?.emWakeReason || (emLiveScene ? (ap.icfRadiationHydro ? 'icf-biermann-mhd' : 'active') : (ap.emDynamicCapable ? 'armed-dormant' : 'dormant')));
  const partEmActive = hasPart
    ? Boolean(
      !outsideChart && (
        mat.isElectrolyte
        || (mat.mSatT > 0.05 && magLen > 1e-4)
        || Math.abs(part.coilCurrentA || 0) > 1.0
        || (mat.tcScK > 1.0 && liveTempK < mat.tcScK)
        || part.cavityFill === 'dt_plasma'
        || (Boolean(icfPart) && emLiveScene)
        || (emLiveScene && (mat.sigmaSPerM > 10.0 || liveTempK >= 8000.0 || isFissileMat))
      )
    )
    : emLiveScene;

  const apLive = telemetry?.activePhysicsLive || ap;
  const nucLiveScene = Boolean(ap.neutronics || apLive.neutronics);
  const fvmLiveScene = Boolean(ap.fluid || apLive.fluid);
  const icfLiveScene = Boolean(ap.icfRadiationHydro || apLive.icfRadiationHydro);
  const partNucActive = hasPart
    ? Boolean(
      !outsideChart && (
        isFissileMat
        || (nucLiveScene && (isAbsorberMat || isModeratorMat || deriveMaterialFusionFuelFractions(mat).isTritiumBreeder))
      )
    )
    : nucLiveScene;

  const partHydroActive = hasPart ? Boolean(hydroPart || icfPart) : Boolean(ap.selfGravitatingHydro || icfLiveScene);
  const partIcfActive = hasPart ? Boolean(icfPart) : icfLiveScene;
  const partRigidActive = hasPart ? Boolean(body && !outsideChart && intactFrac >= 0.05) : Boolean(ap.mechanics);
  const partGravFloorActive = hasPart
    ? Boolean(!part.isStatic && !outsideChart && (env.gravityEnabled || env.floorEnabled || sc.selfGravityGChart > 0 || Boolean(hydroPart)))
    : Boolean(env.gravityEnabled || env.floorEnabled || sc.selfGravityGChart > 0 || ap.selfGravitatingHydro);
  const partFvmActive = hasPart
    ? Boolean(
      !outsideChart && !partHydroActive && (
        part.cavityFill === 'h2o'
        || part.cavityFill === 'fuel_air'
        || fvmLiveScene
      )
    )
    : fvmLiveScene;
  const partFuelInfo = hasPart ? deriveMaterialFusionFuelFractions(mat) : null;
  const partIsGate1FusionFuel = hasPart && Boolean(partFuelInfo.isFusionFuel || (ap.hasCrossPartPB11 && (partFuelInfo.fB11 > 1e-4 || partFuelInfo.fH1 > 1e-4)));
  const partIsTritiumBreeder = hasPart && Boolean(partFuelInfo.isTritiumBreeder);
  const liveFusPeakW = Math.max(
    telemetry?.fusionPowerW || 0,
    telemetry?.peakFusionPowerSeenW || 0,
    liveIcf?.fusionPowerW || 0,
    liveHydro?.fusionPowerW || 0
  );
  const liveFusTotJ = Math.max(
    telemetry?.totalFusionEnergyJ || 0,
    liveIcf?.totalFusionEnergyJ || 0
  );
  const liveFusionBurning = Boolean(liveFusPeakW > 1.0 || liveFusTotJ > 1.0);
  const boschSceneActive = Boolean(
    ap.plasma
    || apLive.plasma
    || liveFusionBurning
    || (icfLiveScene && compiled.icfHydroConfig?.isFusionFuel)
    || (ap.selfGravitatingHydro && (liveHydro?.peakEpsNucWPerKg || 0) > 1e-6)
  );
  const partFusionActive = hasPart
    ? Boolean(
      part.cavityFill === 'dt_plasma'
      || (icfPart && icfPart.isFusionFuel)
      || (partIsGate1FusionFuel && (liveFusionBurning || apLive.plasma || (icfLiveScene && compiled.icfHydroConfig?.isFusionFuel)))
      || (partIsTritiumBreeder && liveFusionBurning)
      || (Boolean(hydroPart) && ((liveHydro?.coreTempK || 0) > 1e6 || (liveHydro?.peakEpsNucWPerKg || 0) > 1e-6 || (gasPhys?.massSolar || 0) >= 0.08))
    )
    : boschSceneActive;
  const isChemReactiveMat = Boolean(
    mat && (
      part?.cavityFill === 'fuel_air'
      || mat.species?.some((sp) => sp.Z === 3 || sp.Z === 11 || sp.Z === 19 || sp.Z === 37 || sp.Z === 55 || sp.Z === 9 || sp.Z === 17)
    )
  );
  const partChemActive = hasPart
    ? Boolean(!outsideChart && !partHydroActive && (part.cavityFill === 'fuel_air' || isChemReactiveMat || Boolean(ap.fuelAir)))
    : Boolean(ap.fuelAir || (telemetry?.chemistry?.combustionPowerW || 0) > 1);
  const partMpmActive = hasPart
    ? Boolean(
      !outsideChart && !partHydroActive && (
        part.continuum
        || intactFrac < 0.99
        || phaseState > 0.01
        || (mat && liveTempK >= mat.meltTempK * 0.85)
      )
    )
    : Boolean(ap.continuum || (telemetry?.mpm?.activeCount || 0) > 0 || (telemetry?.meltedBodyCount || 0) > 0);
  const partRadActive = hasPart
    ? Boolean(
      partHydroActive
      || Math.abs(liveTempK - env.ambientTempK) > 25.0
      || partNucActive
      || partFusionActive
      || (telemetry?.maxSolidTempK || env.ambientTempK) > env.ambientTempK + 200.0
    )
    : Boolean(ap.neutronics || ap.plasma || ap.selfGravitatingHydro || (telemetry?.maxSolidTempK || env.ambientTempK) > env.ambientTempK + 25.0);

  const makeNode = (id, label, shortLabel, tier, x, y, activeForEntity, activeInScene, summary, reason, metrics, extra = null) => ({
    id,
    label,
    shortLabel,
    tier,
    x,
    y,
    activeForEntity: Boolean(activeForEntity),
    activeInScene: Boolean(activeInScene),
    status: activeForEntity ? 'active' : (activeInScene ? 'scene' : 'dormant'),
    summary,
    reason,
    metrics,
    ...(extra || {})
  });

  // Build detailed nuclear explanation
  let nucSummary = 'Dormant';
  let nucReason = 'Non-fissile material with no active neutron source in this assembly (0 GPU passes).';
  if (hasPart && isFissileMat) {
    if (kInfFast > 1.0) {
      const overCrit = rCritBareM !== null && gasPhys.rEffM >= rCritBareM;
      nucSummary = telemetry?.nucPeakKInf > 0
        ? `k=${telemetry.nucPeakKInf.toFixed(2)}`
        : (overCrit ? `k∞=${kInfFast.toFixed(2)} CRIT` : 'Subcrit R<Rc');
      nucReason = `${mat.name}: fast-spectrum fissile (νΣf1=${(nuFiss * sf1).toFixed(2)}/m > Σa1=${sa1.toFixed(2)}/m, bare k∞=${kInfFast.toFixed(2)}). Entity R=${fmtLawLen(gasPhys.rEffM)} vs bare critical radius Rc≈${fmtLawLen(rCritBareM || 0.09)} — ${overCrit ? 'SUPERCRITICAL: prompt chain reaction & fission heating active!' : 'SUBCRITICAL alone (below bare critical radius unless reflected or combined).'}`;
    } else if (kInfTherm > 1.0) {
      nucSummary = `Therm k∞=${kInfTherm.toFixed(1)}`;
      nucReason = `${mat.name}: thermally fissile (Σf2=${sf2.toFixed(2)}/m, fast k∞=${kInfFast.toFixed(2)} < 1). Requires water/graphite moderation (H₂O/C) to reach k_eff > 1.`;
    } else {
      nucSummary = `Subcr k∞=${kInfFast.toFixed(2)}`;
      nucReason = `${mat.name}: natural/fertile composition (bare fast k∞=${kInfFast.toFixed(2)} < 1 — e.g. natural U is only 0.72% U-235). Cannot go bare-metal supercritical; select a fissile isotope like U-235 or Pu-239, or add a moderator.`;
    }
  } else if (hasPart && partNucActive) {
    nucSummary = isAbsorberMat ? 'Absorber' : 'Moderator';
    nucReason = isAbsorberMat
      ? `${mat.name}: strong thermal neutron absorber (Σa2=${sa2.toFixed(1)}/m) actively suppressing local neutron flux.`
      : `${mat.name}: elastic neutron moderator (Σs12=${ss12.toFixed(2)}/m) slowing fast fission neutrons into the thermal group.`;
  } else if (nucLiveScene) {
    nucSummary = 'Scene active';
    nucReason = '2-group neutronics is active on fissile/fusing parts elsewhere in this assembly; this object has negligible fission/absorption cross-section.';
  }

  const nodes = [
    makeNode(
      'gate1-mat', 'Gate 1–2 Material & Polytope', 'Gate 1–2', 0, 50, 26,
      Boolean(part || parts.length > 0), parts.length > 0,
      mat ? (mat.polytopeId ? `${mat.isotope || mat.baseMaterial}·${mat.polytope?.strukturbericht || 'Ice9'}` : (mat.isotope || mat.baseMaterial)) : `${compiled.materialBank?.count || 0} mats`,
      mat
        ? `Derived strictly from ULG Gate 1–2 periodic/compound & Ice9 crystal polytope closures for ${mat.name}: ρ=${Math.round(mat.rhoSolid)} kg/m³, Tm=${Math.round(mat.meltTempK)} K, Tb=${Math.round(mat.boilTempK)} K, σ=${fmtLawSi(mat.sigmaSPerM, 'S/m')}, E°=${mat.stdPotentialV.toFixed(2)} V${mat.polytope ? ` · Ice9 ${mat.polytope.id} [${mat.polytope.spaceGroupSymbol}, ${mat.polytope.bondingTopology}, pf=${mat.polytope.packingFactor.toFixed(2)}]` : ''}.`
        : `Material closure bank loaded with ${compiled.materialBank?.count || 0} Gate 1–2 materials.`,
      mat ? [
        { k: 'Material', v: mat.name },
        { k: 'Polytope', v: mat.polytope ? `${mat.polytope.id} (${mat.polytope.spaceGroupSymbol})` : `Default (${mat.defaultPolytopeId || 'auto'})` },
        { k: 'Density ρ', v: fmtLawSi(gasPhys?.densityKgM3 ?? mat.rhoSolid, 'kg/m³') },
        { k: 'σ / IOR', v: `${fmtLawSi(mat.sigmaSPerM, 'S/m')} · n=${mat.ior.toFixed(2)}` }
      ] : []
    ),
    makeNode(
      'ss-atlas', 'Schroeder Scale Atlas (SS)', 'SS Atlas', 0, 142, 26,
      true, true,
      `L=${partScaleLevel} · ${fmtLawLen(sc.chartScaleM)}`,
      outsideChart
        ? `Part sits at dyadic level L=${partScaleLevel}, >12 levels from active base chart L=${sc.globalBaseLevel} (parked off-chart until scale window includes it).`
        : `Canonical 40-OOM SchroederScaleAtlas chart #${partChartId} (base L=${sc.globalBaseLevel}, chartScale=${fmtLawLen(sc.chartScaleM)}, timeScale=${fmtLawSi(sc.timeScaleS, 's')}, ${sc.activeChartCount} chart(s)).`,
      [
        { k: 'Entity Level', v: `L=${partScaleLevel} (chart #${partChartId})` },
        { k: 'Chart Scale', v: fmtLawLen(sc.chartScaleM) },
        { k: 'Time Scale', v: fmtLawSi(sc.timeScaleS, 's') },
        { k: 'Span', v: `${sc.spanOrdersOfMagnitude ?? 0} OOM` }
      ]
    ),
    makeNode(
      'gravity-floor', 'Gravity & Floor Boundary', 'Grav/Floor', 0, 234, 26,
      partGravFloorActive, Boolean(env.gravityEnabled || env.floorEnabled || sc.selfGravityGChart > 0 || ap.selfGravitatingHydro),
      `${env.gravityEnabled ? `g=${env.gravityY.toFixed(1)}` : '0g'} · ${env.floorEnabled ? 'Flr' : 'NoFlr'}`,
      part?.isStatic
        ? `Anchored/bolted static body (infinite mass): unaffected by uniform gravity (${env.gravityEnabled ? `${env.gravityY.toFixed(2)} m/s²` : 'OFF'}) or floor plane (${env.floorEnabled ? 'ON at y=0' : 'OFF'}).`
        : `Uniform global gravity: ${env.gravityEnabled ? `${env.gravityY.toFixed(2)} m/s² (${env.id})` : 'DISABLED (0 m/s²)'}. Floor plane y=0: ${env.floorEnabled ? 'ENABLED (visual + PPF/MPM contact)' : 'DISABLED (free fall)'}. Newtonian self-gravity: ${partHydroActive || sc.selfGravityGChart > 0 ? 'ACTIVE' : 'Dormant (lab L<10)'}.`,
      [
        { k: 'Global g_y', v: env.gravityEnabled ? `${env.gravityY.toFixed(2)} m/s²` : 'OFF (0)' },
        { k: 'Floor y=0', v: env.floorEnabled ? 'ON (contact + grid)' : 'OFF (unbounded)' },
        { k: 'Self-Gravity', v: (partHydroActive || sc.selfGravityGChart > 0) ? 'ACTIVE (Newtonian G)' : 'Dormant' },
        { k: 'Atm P / T', v: `${fmtLawSi(env.ambientPressurePa, 'Pa')} · ${Math.round(env.ambientTempK)} K` }
      ]
    ),
    makeNode(
      'rigid-ppf', 'SE(3) Rigid Mesh-PPF', 'Rigid PPF', 1, 50, 88,
      partRigidActive, Boolean(ap.mechanics),
      body ? (body.isStatic ? 'Static' : fmtLawSi(gasPhys?.massKg || body.initMass, 'kg')) : (partRigidActive ? `${compiled.bodyCount} bodies` : (partHydroActive ? 'Hydro' : 'Dormant')),
      partRigidActive
        ? (body
          ? `Compiled into SE(3) rigid body #${body.bodyIdx} (${body.isStatic ? 'anchored static' : `dynamic, m=${fmtLawSi(gasPhys?.massKg || body.initMass, 'kg')}`}${part?.weldGroupId ? `, welded "${part.weldGroupId}"` : ''}) with watertight triangle-mesh Ando (2024) cubic-barrier PPF contact.`
          : `Scene active: ${compiled.bodyCount} SE(3) rigid body(ies) (${compiled.subCount} sub-primitives) with watertight triangle-mesh Ando (2024) cubic-barrier PPF contact.`)
        : (partHydroActive ? 'Astrophysical compressible gas cloud runs on self-gravitating hydro instead of rigid SE(3).' : (intactFrac < 0.05 ? 'Body melted/vaporized and transferred out of rigid PPF.' : 'Not active as an intact rigid body.')),
      [
        { k: 'Body State', v: body ? (body.isStatic ? 'Static' : `Dynamic #${body.bodyIdx}`) : `${compiled.bodyCount || 0} bodies` },
        { k: 'Mass (SI)', v: gasPhys ? fmtLawSi(gasPhys.massKg, 'kg') : '—' },
        { k: 'Live Speed', v: liveBody ? `${Math.hypot(...liveBody.vel).toFixed(2)} m/s` : `${(telemetry?.maxSpeedMS || 0).toFixed(2)} m/s` },
        { k: 'Scene Contacts', v: String(telemetry?.contactCount ?? 0) }
      ]
    ),
    makeNode(
      'self-grav-hydro',
      ap.icfRadiationHydro && !ap.selfGravitatingHydro
        ? 'X-Ray Radiation-Hydrodynamics (ICF)'
        : (compiled.selfGravitatingHydroConfig?.astroRegime === 'cosmology-treepm'
          ? 'FLRW 3D-FFT TreePM Cosmology'
          : (compiled.selfGravitatingHydroConfig?.astroRegime === 'galactic-pm'
            ? 'Galactic SS Multipole + NFW'
            : (compiled.selfGravitatingHydroConfig?.astroRegime === 'protoplanetary-disk'
              ? 'Protoplanetary Pebble Accretion'
              : 'Self-Gravitating Hydro'))),
      ap.icfRadiationHydro && !ap.selfGravitatingHydro
        ? 'Rad-Hydro ICF'
        : (compiled.selfGravitatingHydroConfig?.astroRegime === 'cosmology-treepm'
          ? 'FLRW TreePM'
          : (compiled.selfGravitatingHydroConfig?.astroRegime === 'galactic-pm'
            ? 'Galactic SS'
            : (compiled.selfGravitatingHydroConfig?.astroRegime === 'protoplanetary-disk'
              ? 'Proto Disk'
              : 'Grav Hydro'))),
      1, 142, 88,
      partHydroActive, Boolean(ap.selfGravitatingHydro || ap.icfRadiationHydro),
      partHydroActive
        ? (partIcfActive
          ? `${(liveIcf?.compressionRatio ?? 1).toFixed(1)}× ρ · ${fmtLawLen(liveIcf?.r50M ?? compiled.icfHydroConfig?.radiusM ?? 1.2e-3)}`
          : (compiled.selfGravitatingHydroConfig?.astroRegime === 'cosmology-treepm'
            ? `z=${(liveHydro?.redshiftZ ?? 11.5).toFixed(1)} · ${Math.round(compiled.selfGravitatingHydroConfig.boxLengthMpc)} Mpc`
            : (compiled.selfGravitatingHydroConfig?.astroRegime === 'galactic-pm'
              ? 'SS + NFW DM'
              : (compiled.selfGravitatingHydroConfig?.astroRegime === 'protoplanetary-disk'
                ? `${liveHydro?.embryoCount ?? 18} embryos`
                : `${((gasPhys?.massSolar ?? compiled.selfGravitatingHydroConfig?.totalMassSolar) || 0).toFixed(2)} M☉`))))
        : 'Dormant',
      partHydroActive
        ? (partIcfActive
          ? `Activated strictly by capsule geometry & Gate 1 material state (R=${fmtLawLen(compiled.icfHydroConfig?.radiusM || 1.2e-3)}, ρ₀=${Math.round(compiled.icfHydroConfig?.rho0KgM3 || 170)} kg/m³, f_D=${((compiled.icfHydroConfig?.fD || 0) * 100).toFixed(0)}%): runs ULG radiation-hydro-icf@1 (3D Stefan–Boltzmann X-ray Beer–Lambert ablation + 32³ CIC compressible rocket implosion + converging shock heating).`
          : (compiled.selfGravitatingHydroConfig?.astroRegime === 'cosmology-treepm'
            ? `Activated strictly by cosmological scale R=${fmtLawLen(compiled.selfGravitatingHydroConfig.boundingRadiusM)} >= 5e22 m: runs ULG flrw-treepm-cosmology@1 (1-submit 3D-FFT FLRW TreePM + Zel'dovich ICs + live 16-bin GPU P(k) over ${Math.round(compiled.selfGravitatingHydroConfig.boxLengthMpc)} Mpc).`
            : (compiled.selfGravitatingHydroConfig?.astroRegime === 'galactic-pm'
              ? `Activated strictly by galactic scale R=${fmtLawLen(compiled.selfGravitatingHydroConfig.boundingRadiusM)} in [5e18, 5e22) m: runs ULG galactic-mhd-evolution@1 (SchroederScaleAtlas 3D multipole + NFW dark-matter halo + central SMBH).`
              : (compiled.selfGravitatingHydroConfig?.astroRegime === 'protoplanetary-disk'
                ? `Activated strictly by circumstellar protostar + dusty/icy disk geometry at R=${fmtLawLen(compiled.selfGravitatingHydroConfig.boundingRadiusM)}: runs ULG protoplanetary-accretion@1 (3,072 gas-drag pebbles + 18 composite rigid planetesimal embryos + 170 K snow line).`
                : (gasPhys
                  ? `Activated strictly from physical state: R=${fmtLawLen(gasPhys.rEffM)} >= 10 Mm & T=${Math.round(gasPhys.tempK)} K > gas threshold (M=${gasPhys.massSolar.toFixed(2)} M☉, M_Jeans=${gasPhys.jeansMassSolar.toFixed(2)} M☉, t_ff=${fmtLawSi(gasPhys.freeFallTimeS, 's')}). Dogfoods self-gravitating-hydro@1 + SS multipole.`
                  : `Scene active: ${compiled.selfGravitatingHydroParts?.length || 1} self-gravitating compressible gas cloud(s) (M=${(compiled.selfGravitatingHydroConfig?.totalMassSolar || 0).toFixed(2)} M☉, t_ff=${fmtLawSi(compiled.selfGravitatingHydroConfig?.freeFallTimeS || 0, 's')}) on self-gravitating-hydro@1 + SS multipole.`)))))
        : (hasPart ? `Dormant: R=${fmtLawLen(gasPhys.rEffM)} (requires R >= 10 Mm gas cloud OR deformable ICF capsule target).` : 'No compressible radiation/self-gravitating hydro targets in scene (0 GPU passes).'),
      partHydroActive
        ? (partIcfActive ? [
          { k: 'Regime', v: 'radiation-hydro-icf@1' },
          { k: 'Compression', v: `${(liveIcf?.compressionRatio ?? 1).toFixed(1)}× (peak ${(liveIcf?.peakCompressionRatio ?? 1).toFixed(1)}×)` },
          { k: 'Peak P / T', v: `${((liveIcf?.peakPressurePa || 0) / 1e14).toFixed(2)} Gbar · ${fmtLawSi(liveIcf?.coreTempK || compiled.icfHydroConfig?.tempInitK || 20, 'K')}` },
          { k: 'Stage', v: liveIcf?.stageLabel || 'Cryogenic Target Equilibrium' }
        ] : [
          { k: 'Regime', v: compiled.selfGravitatingHydroConfig?.astroRegime || 'stellar-hydro' },
          { k: 'Mass / Scale', v: compiled.selfGravitatingHydroConfig?.astroRegime === 'cosmology-treepm' ? `${Math.round(compiled.selfGravitatingHydroConfig.boxLengthMpc)} Mpc · a=${(liveHydro?.scaleFactorA ?? 0.08).toFixed(3)}` : (gasPhys ? `${gasPhys.massSolar.toFixed(2)} / ${gasPhys.jeansMassSolar.toFixed(2)} M☉` : `${(compiled.selfGravitatingHydroConfig?.totalMassSolar || 0).toFixed(2)} M☉`) },
          { k: 'Live Metric', v: liveHydro ? (liveHydro.stageLabel || liveHydro.stage?.label || `${fmtLawSi(liveHydro.coreTempK || 0, 'K')}`) : `${Math.round(gasPhys?.tempK ?? compiled.selfGravitatingHydroConfig?.meanTempK ?? 20)} K` },
          { k: 'Particles', v: String(liveHydro?.particleCount || 4096) }
        ])
        : [
          { k: 'Threshold', v: 'R ≥ 10 Mm or ICF sphere' },
          { k: 'Entity R', v: gasPhys ? fmtLawLen(gasPhys.rEffM) : '—' }
        ]
    ),
    makeNode(
      'em-mhd', 'Maxwell EM / Galvanic / MHD', 'EM / MHD', 1, 234, 88,
      partEmActive, emLiveScene,
      partEmActive
        ? (emDynamicWake
          ? 'EMP / MHD WAKE'
          : (partIcfActive || (ap.icfRadiationHydro && emLiveScene)
            ? (liveIcf?.emPeakBT > 1e-3 ? `${liveIcf.emPeakBT.toFixed(1)} T MHD` : 'Biermann MHD')
            : (mat?.tcScK > 1 && liveTempK < mat.tcScK ? 'Supercond.' : (magLen > 1e-4 ? `${magLen.toFixed(2)} T` : 'Active'))))
        : (emLiveScene ? 'Scene Active' : (ap.emDynamicCapable ? 'Armed' : 'Dormant')),
      partEmActive
        ? (emDynamicWake
          ? `Dynamically awakened on GPU (${emWakeReason}): prompt-gamma Compton electron recoil currents, Spitzer ionized fireball plasma conductivity, and emergent conductor ΔT drive live 3D |J|=${fmtLawSi(telemetry?.emPeakJ || 0, 'A/m²')} and |B|=${(telemetry?.emPeakBT || 0).toFixed(3)} T.`
          : (ap.icfRadiationHydro
            ? `Active 3D ICF plasma MHD: Biermann battery dB/dt = (k_B/e)(∇T_e × ∇ln n_e), flux compression, Spitzer σ=${fmtLawSi(liveIcf?.peakSpitzerSigmaSPerM || 0, 'S/m')}, Ampère J=∇×B/μ₀, and Lorentz J×B (|B|=${(liveIcf?.emPeakBT ?? telemetry?.emPeakBT ?? 0).toFixed(2)} T, |J|=${fmtLawSi(liveIcf?.emPeakJ ?? telemetry?.emPeakJ ?? 0, 'A/m²')}).`
            : `Active 48-bit Double-Single PCG galvanic conduction & Kelvin–Ampere J×B forces: σ=${fmtLawSi(mat?.sigmaSPerM || 0, 'S/m')}${mat?.isElectrolyte ? ' (ionic electrolyte)' : ''}${magLen > 1e-4 ? `, |M|=${magLen.toFixed(2)} T` : ''}${Math.abs(part?.coilCurrentA || 0) > 1 ? `, I=${fmtLawSi(part.coilCurrentA, 'A')}` : ''}.`))
        : (emLiveScene
          ? 'EM/MHD solver runs in scene, but this object is an electrical insulator with no magnetization, plasma ionization, or coil current.'
          : (ap.emDynamicCapable
            ? 'Armed (0 GPU passes while cold/subcritical): wakes automatically on GPU if prompt-gamma Compton flux, ionized plasma (T > 4,000 K), or emergent conductor ΔT > 15 K appears.'
            : 'Dormant: no electrolyte, magnet, coil current, ionized plasma, or thermoelectric gradient in scene (0 GPU passes).')),
      [
        { k: 'Conductivity σ', v: (ap.icfRadiationHydro && liveIcf?.peakSpitzerSigmaSPerM > 0) ? fmtLawSi(liveIcf.peakSpitzerSigmaSPerM, 'S/m') : (mat ? fmtLawSi(mat.sigmaSPerM, 'S/m') : '—') },
        { k: 'Peak |J| / |B|', v: `${fmtLawSi(telemetry?.emPeakJ ?? liveIcf?.emPeakJ ?? 0, 'A/m²')} · ${(telemetry?.emPeakBT ?? liveIcf?.emPeakBT ?? 0).toFixed(2)} T` },
        { k: 'Lorentz τ / Wake', v: emDynamicWake ? emWakeReason : `${(liveBody?.emTorqueNm ?? telemetry?.emLorentzTorqueNm ?? 0).toFixed(2)} N·m` }
      ],
      {
        armed: Boolean(!emLiveScene && ap.emDynamicCapable),
        dynamicWake: Boolean(emDynamicWake)
      }
    ),
    makeNode(
      'neutronics-2g', '2-Group Neutronics', 'Neutronics', 2, 50, 150,
      partNucActive, nucLiveScene,
      nucSummary,
      nucReason,
      [
        { k: 'Σf1 / Σf2', v: `${sf1.toFixed(2)} / ${sf2.toFixed(2)} m⁻¹` },
        { k: 'Bare Fast k∞', v: kInfFast > 0 ? kInfFast.toFixed(3) : '0.000' },
        { k: 'Live k_eff', v: telemetry?.nucPeakKInf > 0 ? telemetry.nucPeakKInf.toFixed(3) : '—' },
        { k: 'Fission Power', v: fmtLawSi(telemetry?.nucFissionPowerW || 0, 'W') }
      ],
      {
        armed: Boolean(!nucLiveScene && ap.allLawsArmed),
        dynamicWake: Boolean(!ap.neutronics && nucLiveScene)
      }
    ),
    makeNode(
      'fvm-fsi', 'Compressible FVM & FSI', 'FVM / FSI', 2, 142, 150,
      partFvmActive, fvmLiveScene,
      partFvmActive ? (part?.cavityFill && part.cavityFill !== 'none' ? part.cavityFill : 'Coupled') : (fvmLiveScene ? 'Scene Active' : (ap.allLawsArmed ? 'Armed' : 'Dormant')),
      partFvmActive
        ? `Active 3D compressible multiphase FVM (${compiled.eosMode === 0 ? 'IAPWS-97 H₂O / Air-Plasma' : 'Multi-Species Gas'}) coupled to solid faces via ALE pressure/drag FSI across Schroeder Tree.`
        : (fvmLiveScene
          ? 'Compressible multiphase FVM/FSI is active in this scene; this object is not directly coupled as a fluid cavity or active FSI face.'
          : 'Armed (0 GPU passes while dormant): wakes automatically on fluid cavity, fission/fusion burst, or T > 2,000 K.'),
      [
        { k: 'Cavity Fill', v: part?.cavityFill || 'none' },
        { k: 'Peak P / T', v: `${((telemetry?.fvmPeakPressurePa || env.ambientPressurePa) / 1e5).toFixed(2)} bar · ${Math.round(telemetry?.fvmPeakTempK || env.ambientTempK)} K` },
        { k: 'FSI Force', v: fmtLawSi(liveBody?.fsiForceN ?? telemetry?.fvmFsiForceN ?? 0, 'N') }
      ],
      {
        armed: Boolean(!fvmLiveScene && ap.allLawsArmed),
        dynamicWake: Boolean(!ap.fluid && fvmLiveScene)
      }
    ),
    makeNode(
      'bosch-hale', 'Thermonuclear Fusion', 'Fusion', 2, 234, 150,
      partFusionActive, boschSceneActive,
      partFusionActive ? (partIcfActive ? 'D–D Eshkol' : (partHydroActive ? 'pp / CNO' : (partIsGate1FusionFuel ? 'EM Pinch Eshkol' : (partIsTritiumBreeder ? '6Li Blanket' : 'D–T Eshkol')))) : (boschSceneActive ? (liveFusPeakW > 1 ? fmtLawSi(liveFusPeakW, 'W') : 'Scene Active') : (ap.allLawsArmed ? 'Armed' : 'Dormant')),
      partFusionActive
        ? (partIcfActive
          ? `Certified Eshkol Chebyshev Bosch–Hale Table IV D(d,n)³He + D(d,p)T + secondary bred D–T & D–³He burn (f_D=${((compiled.icfHydroConfig?.fD || 0) * 100).toFixed(0)}%, yield=${fmtLawSi(liveIcf?.totalFusionEnergyJ || 0, 'J')}).`
          : (partHydroActive
            ? `Gate 1 stellar pp-chain / CNO / 3α burn coupled to self-gravitating hydro core (X_H=${(gasPhys?.xH || 0).toFixed(2)}, X_He=${(gasPhys?.xHe || 0).toFixed(2)}).`
            : 'Eshkol Chebyshev fusion (D–T, D–D, D–³He, T–T, ³He–³He, p–¹¹B) active inside ionized plasma.'))
        : (boschSceneActive
          ? `Thermonuclear fusion is ACTIVE in this scene (peak ${fmtLawSi(liveFusPeakW, 'W')}, total ${fmtLawSi(liveFusTotJ, 'J')}); the currently selected part is not the fusing fuel.`
          : 'Armed: wakes automatically when D/T/³He/⁶LiD/p–¹¹B fuel ionizes under thermal, shock, radiation, or EM drive.'),
      [
        { k: 'Fusion Power', v: fmtLawSi(telemetry?.fusionPowerW || liveIcf?.fusionPowerW || liveHydro?.fusionPowerW || 0, 'W') },
        { k: 'Peak / Total E', v: `${fmtLawSi(telemetry?.peakFusionPowerSeenW || telemetry?.fusionPowerW || liveIcf?.fusionPowerW || 0, 'W')} · ${fmtLawSi(telemetry?.totalFusionEnergyJ || liveIcf?.totalFusionEnergyJ || 0, 'J')}` },
        { k: 'Yield / ε_nuc', v: liveIcf ? `${fmtLawSi(liveIcf.totalFusionEnergyJ || 0, 'J')} · ${(liveIcf.totalNeutronYield || 0).toExponential(2)} n` : (liveHydro ? fmtLawSi(liveHydro.peakEpsNucWPerKg || 0, 'W/kg') : '—') }
      ],
      {
        armed: Boolean(!boschSceneActive && ap.allLawsArmed),
        dynamicWake: Boolean(!ap.plasma && boschSceneActive)
      }
    ),
    makeNode(
      'gate2-chem', 'Gate 2 Chemistry', 'Gate 2 Chem', 3, 50, 212,
      partChemActive, Boolean(ap.fuelAir || (telemetry?.chemistry?.combustionPowerW || 0) > 1),
      partChemActive ? 'Active' : 'Dormant',
      partChemActive
        ? `Gate 2 NIST-JANAF Arrhenius stoichiometry & exothermic reaction heat active (${part?.cavityFill === 'fuel_air' ? 'hydrocarbon fuel-air cavity' : 'reactive element/ambient pair'}).`
        : 'Dormant for this inert solid under current ambient conditions.',
      [
        { k: 'Combustion P', v: fmtLawSi(telemetry?.fvmCombustionPowerW || telemetry?.chemistry?.combustionPowerW || 0, 'W') }
      ]
    ),
    makeNode(
      'mpm-melt', 'MLS-MPM Melt & Fracture', 'MPM / Melt', 3, 142, 212,
      partMpmActive, Boolean(ap.continuum || (telemetry?.mpm?.activeCount || 0) > 0 || (telemetry?.meltedBodyCount || 0) > 0),
      partMpmActive ? (phaseState >= 1.5 ? 'Vaporized' : (intactFrac < 0.99 ? 'Molten' : (part?.continuum ? 'Continuum' : 'Near Tm'))) : 'Solid',
      partMpmActive
        ? `Unified GPU MLS-MPM J2 plasticity, Pugh fracture, and reversible Stefan melting/vaporization active (T=${Math.round(liveTempK)} K vs Tm=${Math.round(mat?.meltTempK || 1500)} K, intact=${Math.round(intactFrac * 100)}%).`
        : `Solid phase well below melting threshold (T=${Math.round(liveTempK)} K < Tm=${Math.round(mat?.meltTempK || 1500)} K); transitions automatically to MLS-MPM liquid on heating.`,
      [
        { k: 'T / T_melt', v: `${Math.round(liveTempK)} / ${Math.round(mat?.meltTempK || 0)} K` },
        { k: 'Intact / MPM', v: `${Math.round(intactFrac * 100)}% · ${telemetry?.mpm?.activeCount || 0} pts` }
      ]
    ),
    makeNode(
      'rad-sb', 'Stefan–Boltzmann Radiation', 'Radiation', 3, 234, 212,
      partRadActive, Boolean(ap.neutronics || ap.plasma || ap.selfGravitatingHydro || (telemetry?.maxSolidTempK || env.ambientTempK) > env.ambientTempK + 25),
      partRadActive ? `${Math.round(liveTempK)} K` : 'Equilib.',
      partRadActive
        ? `1st-Law two-way Stefan–Boltzmann view-factor radiation & Planck emission active (T=${Math.round(liveTempK)} K vs T_amb=${Math.round(env.ambientTempK)} K).`
        : `In thermal equilibrium with ambient ${Math.round(env.ambientTempK)} K (negligible net radiative exchange).`,
      [
        { k: 'Entity T', v: `${Math.round(liveTempK)} K` },
        { k: 'Ambient T', v: `${Math.round(env.ambientTempK)} K` }
      ]
    )
  ];

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = WORKSHOP_LAW_DAG_EDGES.map((e) => {
    const src = byId.get(e.from);
    const dst = byId.get(e.to);
    return {
      from: e.from,
      to: e.to,
      active: Boolean(src?.activeForEntity && dst?.activeForEntity),
      sceneActive: Boolean(src?.activeInScene && dst?.activeInScene)
    };
  });

  const scaleRegimeNote = partScaleLevel <= -42
    ? 'Nuclear (fm) — Gate 1 nuclear binding/fission & short-range strong-force scale'
    : (partScaleLevel <= -30
      ? 'Atomic / Molecular (Å) — Dirac–KS orbitals, RHF bonds & Wyckoff coordination'
      : (partScaleLevel <= -20
        ? 'Nanocrystal (nm) — Ice9 Wulff crystal polytope habit & surface-energy facets'
        : (partScaleLevel <= -10
          ? 'Microscale (µm) — Polycrystalline grains, thin-film optics & MEMS contact'
          : (partScaleLevel >= 22
            ? 'Planetary / Astrophysical — Self-gravity, Jeans hydro & nuclear burn'
            : 'Macroscopic Continuum — SE(3) Mesh-PPF, EM/MHD, FVM & MLS-MPM'))));
  const activeCount = nodes.filter((n) => n.activeForEntity).length;
  return {
    entityLabel: part ? `${part.name} (${mat.isotope || mat.baseMaterial}${mat.polytopeId ? `·${mat.polytopeId}` : ''})` : (assembly.name || 'Whole Assembly'),
    entityKind: part ? (hydroPart ? 'hydro' : (icfPart ? 'icf' : 'part')) : 'scene',
    partIdx: hasPart ? partIdx : -1,
    scaleRegimeNote,
    activeCount,
    totalCount: nodes.length,
    emDynamicWake,
    emWakeReason,
    nodes,
    edges
  };
}

// ============================================================================
// Full 19-Family Universal Law Graph Inspector (All ULG Physical Law Families)
// Displays EVERY physical law family simultaneously across 5 architectural tiers
// with zero collapsed multi-regime nodes, live GPU activation / dynamic-wake
// diagnostics, governing equations, operator IDs, and PeerCompute pool status!
// ============================================================================
export const WORKSHOP_FULL_LAW_TIERS = Object.freeze([
  Object.freeze({ tier: 0, id: 'foundation', label: 'Tier 0 · Foundations, Spatial Spine & PeerCompute', y: 68 }),
  Object.freeze({ tier: 1, id: 'continuum', label: 'Tier 1 · Mechanics, Continuum, Fluids & Chemistry', y: 194 }),
  Object.freeze({ tier: 2, id: 'em-nuclear', label: 'Tier 2 · Electromagnetism, Plasma MHD, Nuclear & ICF', y: 320 }),
  Object.freeze({ tier: 3, id: 'astrophysics', label: 'Tier 3 · Multi-Scale Astrophysics & Cosmology', y: 446 }),
  Object.freeze({ tier: 4, id: 'optics-closures', label: 'Tier 4 · Radiative Optics & Eshkol Closure Economy', y: 564 })
]);

export const WORKSHOP_FULL_LAW_DAG_EDGES = Object.freeze([
  // Tier 0 -> Tier 1
  Object.freeze({ from: 'gate1-mat', to: 'rigid-ppf' }),
  Object.freeze({ from: 'gate1-mat', to: 'mpm-melt' }),
  Object.freeze({ from: 'gate1-mat', to: 'fvm-fsi' }),
  Object.freeze({ from: 'gate1-mat', to: 'gate2-chem' }),
  Object.freeze({ from: 'ss-atlas', to: 'rigid-ppf' }),
  Object.freeze({ from: 'ss-atlas', to: 'fvm-fsi' }),
  Object.freeze({ from: 'gravity-floor', to: 'rigid-ppf' }),
  Object.freeze({ from: 'gravity-floor', to: 'fvm-fsi' }),
  Object.freeze({ from: 'peercompute-pool', to: 'rigid-ppf' }),
  Object.freeze({ from: 'peercompute-pool', to: 'eshkol-closures' }),
  // Tier 0/1 -> Tier 2
  Object.freeze({ from: 'gate1-mat', to: 'em-mhd' }),
  Object.freeze({ from: 'gate1-mat', to: 'neutronics-2g' }),
  Object.freeze({ from: 'gate1-mat', to: 'rad-hydro-icf' }),
  Object.freeze({ from: 'ss-atlas', to: 'rad-hydro-icf' }),
  Object.freeze({ from: 'rigid-ppf', to: 'em-mhd' }),
  Object.freeze({ from: 'fvm-fsi', to: 'plasma-mhd' }),
  Object.freeze({ from: 'fvm-fsi', to: 'mpm-melt' }),
  Object.freeze({ from: 'fvm-fsi', to: 'gate2-chem' }),
  Object.freeze({ from: 'gate2-chem', to: 'fvm-fsi' }),
  // Tier 2 internal couplings
  Object.freeze({ from: 'em-mhd', to: 'plasma-mhd' }),
  Object.freeze({ from: 'plasma-mhd', to: 'bosch-hale' }),
  Object.freeze({ from: 'neutronics-2g', to: 'em-mhd' }),
  Object.freeze({ from: 'neutronics-2g', to: 'fvm-fsi' }),
  Object.freeze({ from: 'neutronics-2g', to: 'mpm-melt' }),
  Object.freeze({ from: 'rad-hydro-icf', to: 'plasma-mhd' }),
  Object.freeze({ from: 'rad-hydro-icf', to: 'bosch-hale' }),
  // Tier 0/2 -> Tier 3 Astrophysics & Cosmology
  Object.freeze({ from: 'ss-atlas', to: 'proto-disk' }),
  Object.freeze({ from: 'ss-atlas', to: 'stellar-hydro' }),
  Object.freeze({ from: 'ss-atlas', to: 'galactic-ss' }),
  Object.freeze({ from: 'ss-atlas', to: 'flrw-treepm' }),
  Object.freeze({ from: 'gravity-floor', to: 'proto-disk' }),
  Object.freeze({ from: 'gravity-floor', to: 'stellar-hydro' }),
  Object.freeze({ from: 'gravity-floor', to: 'galactic-ss' }),
  Object.freeze({ from: 'gravity-floor', to: 'flrw-treepm' }),
  Object.freeze({ from: 'stellar-hydro', to: 'bosch-hale' }),
  // Tier 2/3 -> Tier 4 Optics & Closures
  Object.freeze({ from: 'em-mhd', to: 'rad-sb' }),
  Object.freeze({ from: 'plasma-mhd', to: 'rad-sb' }),
  Object.freeze({ from: 'rad-hydro-icf', to: 'rad-sb' }),
  Object.freeze({ from: 'bosch-hale', to: 'rad-sb' }),
  Object.freeze({ from: 'stellar-hydro', to: 'rad-sb' }),
  Object.freeze({ from: 'flrw-treepm', to: 'rad-sb' }),
  Object.freeze({ from: 'gate1-mat', to: 'eshkol-closures' }),
  Object.freeze({ from: 'bosch-hale', to: 'eshkol-closures' }),
  Object.freeze({ from: 'rad-hydro-icf', to: 'eshkol-closures' }),
  Object.freeze({ from: 'fvm-fsi', to: 'eshkol-closures' })
]);

export function inspectWorkshopFullLawGraph(
  compiled,
  partIdx = -1,
  telemetry = null,
  envOverride = null,
  peerComputeStatus = null
) {
  const base = inspectWorkshopEntityLawGraph(compiled, partIdx, telemetry, envOverride);
  const baseById = new Map(base.nodes.map((n) => [n.id, n]));
  const assembly = compiled?.assembly || { parts: [] };
  const parts = Array.isArray(assembly.parts) ? assembly.parts : [];
  const ap = compiled?.activePhysics || {};
  const hasPart = Number.isInteger(partIdx) && partIdx >= 0 && partIdx < parts.length;
  const part = hasPart ? parts[partIdx] : null;
  const hydroPart = hasPart
    ? (compiled?.selfGravitatingHydroParts || []).find((gp) => gp.origPartIndex === partIdx) || null
    : null;
  const icfPart = hasPart
    ? (compiled?.icfHydroParts || []).find((ip) => ip.origPartIndex === partIdx) || null
    : null;
  const astroRegime = compiled?.selfGravitatingHydroConfig?.astroRegime || 'none';
  const liveHydro = telemetry?.stellarHydro || null;
  const liveIcf = telemetry?.icfHydro || null;

  const emLiveScene = Boolean(
    ap.em
    || telemetry?.emActiveLive
    || telemetry?.activePhysicsLive?.em
    || liveIcf?.mhdActive
    || (telemetry?.emPeakJ || 0) > 1.0
    || (telemetry?.emPeakBT || 0) > 1e-4
  );
  const emWake = Boolean(base.emDynamicWake);
  const emWakeReason = base.emWakeReason || 'dormant';

  const apLiveFull = telemetry?.activePhysicsLive || ap;
  const plasmaMhdScene = Boolean(
    ap.plasma
    || apLiveFull.plasma
    || (telemetry?.fusionPowerW || 0) > 1.0
    || (telemetry?.peakFusionPowerSeenW || 0) > 1.0
    || (telemetry?.totalFusionEnergyJ || 0) > 1.0
    || (liveIcf?.fusionPowerW || 0) > 1.0
    || (liveIcf?.totalFusionEnergyJ || 0) > 1.0
    || (ap.icfRadiationHydro && (compiled?.icfHydroConfig?.hasIonizingDrive || liveIcf?.mhdActive))
    || (emLiveScene && (
      emWakeReason === 'compton-emp-plasma-mhd'
      || emWakeReason === 'spitzer-plasma-mhd'
      || emWakeReason === 'compton-emp-fireball'
      || emWakeReason === 'ionized-plasma-mhd'
      || emWakeReason === 'prompt-gamma-compton-emp'
      || emWakeReason === 'icf-maglif-pinch-mhd'
      || (telemetry?.fvmPeakTempK || 0) > 4000
    ))
  );
  const plasmaMhdEntity = hasPart
    ? Boolean(
      part?.cavityFill === 'dt_plasma'
      || (icfPart && plasmaMhdScene)
      || (plasmaMhdScene && ((part?.tempK || 0) >= 8000 || (baseById.get('em-mhd')?.activeForEntity && emWake) || baseById.get('bosch-hale')?.activeForEntity))
    )
    : plasmaMhdScene;

  const icfScene = Boolean(ap.icfRadiationHydro || apLiveFull.icfRadiationHydro);
  const icfEntity = hasPart ? Boolean(icfPart || (icfScene && (part?.tempK || 0) >= 5000)) : icfScene;

  const protoScene = Boolean(ap.selfGravitatingHydro && astroRegime === 'protoplanetary-disk');
  const protoEntity = hasPart ? Boolean(hydroPart && protoScene) : protoScene;

  const stellarScene = Boolean(ap.selfGravitatingHydro && astroRegime === 'stellar-hydro');
  const stellarEntity = hasPart ? Boolean(hydroPart && stellarScene) : stellarScene;

  const galacticScene = Boolean(ap.selfGravitatingHydro && astroRegime === 'galactic-pm');
  const galacticEntity = hasPart ? Boolean(hydroPart && galacticScene) : galacticScene;

  const cosmoScene = Boolean(ap.selfGravitatingHydro && astroRegime === 'cosmology-treepm');
  const cosmoEntity = hasPart ? Boolean(hydroPart && cosmoScene) : cosmoScene;

  const pcConnected = Boolean(peerComputeStatus?.connected);
  const pcPoolOn = Boolean(peerComputeStatus?.computePoolEnabled);
  const pcWorkers = Number(peerComputeStatus?.poolWorkerCount) || (pcConnected ? 1 : 0);
  const pcRemoteJobs = Number(peerComputeStatus?.remoteJobsCompleted) || 0;
  const pcLeases = Number(peerComputeStatus?.activeLeaseCount) || 0;

  const eshkolHits = Number(telemetry?.eshkolReceipt?.hits ?? liveIcf?.eshkolReceipt?.hits ?? 0);
  const hasDistilled = Boolean(assembly?.eshkolClosure);
  const eshkolScene = Boolean(eshkolHits > 0 || hasDistilled || ap.plasma || ap.fluid || ap.icfRadiationHydro);
  const eshkolEntity = hasPart ? Boolean(eshkolScene && (icfPart || part?.cavityFill !== 'none' || hasDistilled)) : eshkolScene;

  const mkFull = (id, tier, x, y, opts) => {
    const activeForEntity = Boolean(opts.activeForEntity);
    const activeInScene = Boolean(opts.activeInScene);
    const status = activeForEntity ? 'active' : (activeInScene ? 'scene' : 'dormant');
    return {
      id,
      tier,
      tierLabel: WORKSHOP_FULL_LAW_TIERS[tier]?.label || `Tier ${tier}`,
      x,
      y,
      label: opts.label,
      shortLabel: opts.shortLabel,
      operatorId: opts.operatorId,
      equation: opts.equation,
      dynamicWake: Boolean(opts.dynamicWake),
      armed: Boolean(opts.armed && !activeInScene),
      activeForEntity,
      activeInScene,
      status,
      summary: opts.summary,
      reason: opts.reason,
      metrics: opts.metrics || []
    };
  };

  const fromBase = (id, tier, x, y, extra) => {
    const b = baseById.get(id);
    return mkFull(id, tier, x, y, {
      label: extra.label || b?.label || id,
      shortLabel: extra.shortLabel || b?.shortLabel || id,
      operatorId: extra.operatorId,
      equation: extra.equation,
      dynamicWake: extra.dynamicWake || b?.dynamicWake || false,
      armed: extra.armed ?? b?.armed ?? false,
      activeForEntity: extra.activeForEntity ?? b?.activeForEntity ?? false,
      activeInScene: extra.activeInScene ?? b?.activeInScene ?? false,
      summary: extra.summary ?? b?.summary ?? 'Dormant',
      reason: extra.reason ?? b?.reason ?? '',
      metrics: extra.metrics ?? b?.metrics ?? []
    });
  };

  const nodes = [
    // Tier 0 (y = 68)
    fromBase('gate1-mat', 0, 145, 68, {
      operatorId: 'periodic-table-polytope@1',
      equation: 'Hψ = Eψ · (Z, A) → ρ, Tm, σ, (n,k), Ice9'
    }),
    fromBase('ss-atlas', 0, 425, 68, {
      operatorId: 'schroeder-scale-atlas@1',
      equation: 'SSE1 · L ∈ [-64, +96] · 10⁻¹⁵..10⁺²⁵ m'
    }),
    fromBase('gravity-floor', 0, 705, 68, {
      operatorId: 'boundary-gravity-arena@1',
      equation: 'F_g = m·g − G·Σ(m_i m_j / r²), y ≥ 0'
    }),
    mkFull('peercompute-pool', 0, 985, 68, {
      label: 'PeerCompute Distributed Pool',
      shortLabel: 'PeerCompute',
      operatorId: 'peercompute-core@1',
      equation: 'NodeKernel · SpatialTileLeaseBroker · CAS Pool',
      activeForEntity: pcConnected,
      activeInScene: pcConnected,
      summary: pcConnected
        ? `${pcWorkers} GPU${pcWorkers === 1 ? '' : 's'} · ${pcLeases} lease${pcLeases === 1 ? '' : 's'}`
        : 'Solo Local GPU',
      reason: pcConnected
        ? `Connected to PeerCompute room "${peerComputeStatus.roomId || 'room'}" (${peerComputeStatus.transportKind || 'mesh'}): ${pcWorkers} pool worker(s), ${pcLeases} active SpatialTileLeaseBroker bench lease(s), ${pcRemoteJobs} offloaded remote job(s) completed.`
        : 'Standalone local WebGPU execution. Open 🌐 Multi to collaborate on shared assemblies, claim personal spatial benches, and pool peer GPUs.',
      metrics: [
        { k: 'Room / Mode', v: pcConnected ? `${peerComputeStatus.roomId} · ${peerComputeStatus.workMode || 'shared'}` : 'Offline (Solo)' },
        { k: 'Pool Workers', v: pcConnected ? `${pcWorkers} (${pcPoolOn ? 'Pooling ON' : 'Pool OFF'})` : '1 Local' },
        { k: 'Bench Leases', v: String(pcLeases) },
        { k: 'Remote Jobs', v: String(pcRemoteJobs) }
      ]
    }),

    // Tier 1 (y = 194)
    fromBase('rigid-ppf', 1, 145, 194, {
      operatorId: 'workshop-rigid-mesh-ppf@1',
      equation: 'Ando (2024) B(d) = −κ(d−d̂)²ln(d/d̂) · SE(3)'
    }),
    fromBase('mpm-melt', 1, 425, 194, {
      operatorId: 'unified-mls-mpm-continuum@1',
      equation: 'J2 Plasticity · Pugh Fracture · Stefan ΔH_fus'
    }),
    fromBase('fvm-fsi', 1, 705, 194, {
      operatorId: 'compressible-multiphase-fvm@1',
      equation: '∂U/∂t + ∇·F_HLLC(U) = S_FSI + S_buoy'
    }),
    fromBase('gate2-chem', 1, 985, 194, {
      operatorId: 'gate2-chemistry@1',
      equation: 'k(T) = A·exp(−Ea/RT) · ΔH_rxn (NIST-JANAF)'
    }),

    // Tier 2 (y = 320)
    fromBase('em-mhd', 2, 112, 320, {
      label: 'Maxwell EM, Galvanic & EMP',
      shortLabel: 'Maxwell EM',
      operatorId: 'unified-mhd-plasma-em@1',
      equation: '∇·(σ∇φ) = ∇·J_emf · ∇²A = −μ₀J · F = J×B',
      dynamicWake: emWake,
      armed: Boolean(ap.emDynamicCapable && !emLiveScene)
    }),
    mkFull('plasma-mhd', 2, 346, 320, {
      label: 'Plasma MHD & Biermann',
      shortLabel: 'Plasma MHD',
      operatorId: ap.icfRadiationHydro ? 'radiation-hydro-icf@1:mhd' : 'unified-mhd-plasma-em@1:emp',
      equation: '∂B/∂t = (k_B/e)(∇T_e×∇ln n_e) + ∇×(u×B) + η∇²B',
      dynamicWake: Boolean(emWake && plasmaMhdScene),
      armed: Boolean(ap.emDynamicCapable && !plasmaMhdScene),
      activeForEntity: plasmaMhdEntity,
      activeInScene: plasmaMhdScene,
      summary: plasmaMhdScene
        ? (liveIcf?.mhdActive
          ? `${liveIcf.emPeakBT.toFixed(1)} T · ωτ=${(liveIcf.peakHallParam || 0).toFixed(2)}`
          : (emWake ? 'EMP / Spitzer' : (ap.icfRadiationHydro ? 'Biermann Armed' : 'Confined D–T')))
        : (ap.emDynamicCapable ? 'Armed' : 'Dormant'),
      reason: plasmaMhdScene
        ? (ap.icfRadiationHydro
          ? `3D ICF Plasma MHD active: Biermann battery self-generates |B|=${(liveIcf?.emPeakBT || 0).toFixed(2)} T, Ampère |J|=${fmtLawSi(liveIcf?.emPeakJ || 0, 'A/m²')}, E_B=${fmtLawSi(liveIcf?.magEnergyJ || 0, 'J')}, Spitzer σ=${fmtLawSi(liveIcf?.peakSpitzerSigmaSPerM || 0, 'S/m')}.`
          : (emWake
            ? `Dynamically awakened on GPU (${emWakeReason}): ionized air/fireball plasma (T=${Math.round(telemetry?.fvmPeakTempK || 0)} K) + prompt-gamma Compton EMP currents generate |J|=${fmtLawSi(telemetry?.emPeakJ || 0, 'A/m²')}, |B|=${(telemetry?.emPeakBT || 0).toFixed(3)} T.`
            : 'Magnetically confined D–T plasma evolving with 1/B² cross-field transport & guiding-center drift.'))
        : (ap.emDynamicCapable
          ? 'Armed for dynamic wake when ionized plasma (T > 4,000 K) or prompt-gamma Compton EMP emerges.'
          : 'Dormant: no ionized plasma (T > 4,000 K) or magnetic confinement cavity present (0 GPU passes).'),
      metrics: [
        { k: 'Peak |B|', v: `${(liveIcf?.emPeakBT ?? telemetry?.emPeakBT ?? 0).toFixed(3)} T` },
        { k: 'Peak |J|', v: fmtLawSi(liveIcf?.emPeakJ ?? telemetry?.emPeakJ ?? 0, 'A/m²') },
        { k: 'Spitzer σ', v: liveIcf?.peakSpitzerSigmaSPerM > 0 ? fmtLawSi(liveIcf.peakSpitzerSigmaSPerM, 'S/m') : (plasmaMhdScene ? 'Live' : '0 S/m') },
        { k: 'Mag Energy', v: fmtLawSi(liveIcf?.magEnergyJ ?? telemetry?.emMagEnergyJ ?? 0, 'J') }
      ]
    }),
    fromBase('neutronics-2g', 2, 580, 320, {
      operatorId: 'unified-multigroup-neutronics@1',
      equation: '−∇·D_g∇φ_g + Σ_a φ_g = χ_eff νΣ_f φ + Σ_i λ_i C_i'
    }),
    mkFull('rad-hydro-icf', 2, 814, 320, {
      label: 'X-Ray Rad-Hydro (ICF)',
      shortLabel: 'Rad-Hydro ICF',
      operatorId: 'radiation-hydro-icf@1',
      equation: 'F_X = εσT⁴(A/4πr²)e⁻ᵗ · ρDv/Dt = −∇P − κρF/c',
      dynamicWake: Boolean(!ap.icfRadiationHydro && icfScene),
      armed: Boolean(ap.allLawsArmed && !icfScene),
      activeForEntity: icfEntity,
      activeInScene: icfScene,
      summary: icfScene
        ? `${(liveIcf?.compressionRatio ?? 1).toFixed(1)}× ρ · ${((liveIcf?.peakPressurePa || 0) / 1e14).toFixed(1)} Gbar`
        : (ap.allLawsArmed ? 'Armed' : 'Dormant'),
      reason: icfScene
        ? `Active 3D X-ray radiation-hydrodynamics: 8-tap Beer–Lambert soft-X-ray ablation from ${compiled?.icfHydroConfig?.emittersSi?.length || 0} surrounding solid emitters, 32³ COM-centered CIC rocket implosion, and converging shock heating.`
        : 'Dormant: no deformable sub-cm cryogenic fusion target sphere in scene (0 GPU passes).',
      metrics: [
        { k: 'Compression', v: icfScene ? `${(liveIcf?.compressionRatio ?? 1).toFixed(1)}× (pk ${(liveIcf?.peakCompressionRatio ?? 1).toFixed(1)}×)` : '—' },
        { k: 'Peak P', v: icfScene ? `${((liveIcf?.peakPressurePa || 0) / 1e14).toFixed(2)} Gbar` : '—' },
        { k: 'Core T', v: icfScene ? fmtLawSi(liveIcf?.coreTempK || compiled?.icfHydroConfig?.tempInitK || 20, 'K') : '—' },
        { k: 'Stage', v: icfScene ? (liveIcf?.stageLabel || 'Cryogenic Target') : 'Dormant' }
      ]
    }),
    fromBase('bosch-hale', 2, 1048, 320, {
      operatorId: 'eshkol-bosch-hale-fusion@1',
      equation: '⟨σv⟩(T_i) · D(d,n)³He + D(d,p)T + D–T + pp/CNO'
    }),

    // Tier 3 (y = 446)
    mkFull('proto-disk', 3, 145, 446, {
      label: 'Protoplanetary Accretion',
      shortLabel: 'Proto Disk',
      operatorId: 'protoplanetary-accretion@1',
      equation: 'dv/dt = −GM★r/r³ − (v − v_gas)/t_stop · T_snow=170K',
      activeForEntity: protoEntity,
      activeInScene: protoScene,
      summary: protoScene ? `${liveHydro?.embryoCount ?? 18} embryos · ${liveHydro?.accretedPebbles ?? 0} acc` : 'Dormant',
      reason: protoScene
        ? 'Active circumstellar disk solver: 3,072 Epstein/Stokes gas-drag pebbles, 170 K H₂O snow line, and 18 rigid planetesimal embryos in zero-momentum barycentric frame.'
        : 'Dormant: activates automatically for AU-scale protostar + dusty/icy disk geometry (0 GPU passes).',
      metrics: [
        { k: 'Embryos', v: protoScene ? String(liveHydro?.embryoCount ?? 18) : '—' },
        { k: 'Snow Line', v: protoScene ? `${(liveHydro?.snowLineAu ?? 2.7).toFixed(2)} AU` : '—' }
      ]
    }),
    mkFull('stellar-hydro', 3, 425, 446, {
      label: 'Self-Grav Stellar Hydro',
      shortLabel: 'Stellar Hydro',
      operatorId: 'self-gravitating-hydro@1',
      equation: '∇²Φ = 4πGρ · ρDu/Dt = −P∇·v + ρε_nuc − Λ_rad',
      activeForEntity: stellarEntity,
      activeInScene: stellarScene,
      summary: stellarScene ? `${(compiled?.selfGravitatingHydroConfig?.totalMassSolar || 0).toFixed(2)} M☉` : 'Dormant',
      reason: stellarScene
        ? `Active 3D self-gravitating compressible hydro + quantum plasma EOS + Gate 1 stellar pp/CNO nuclear burn (M=${(compiled?.selfGravitatingHydroConfig?.totalMassSolar || 0).toFixed(2)} M☉, t_ff=${fmtLawSi(compiled?.selfGravitatingHydroConfig?.freeFallTimeS || 0, 's')}).`
        : 'Dormant: activates automatically for R ≥ 10 Mm self-gravitating gas clouds (0 GPU passes).',
      metrics: [
        { k: 'Total Mass', v: stellarScene ? `${(compiled?.selfGravitatingHydroConfig?.totalMassSolar || 0).toFixed(2)} M☉` : '—' },
        { k: 'Core T', v: stellarScene ? fmtLawSi(liveHydro?.coreTempK || compiled?.selfGravitatingHydroConfig?.meanTempK || 20, 'K') : '—' }
      ]
    }),
    mkFull('galactic-ss', 3, 705, 446, {
      label: 'Galactic SS + NFW DM',
      shortLabel: 'Galactic SS',
      operatorId: 'galactic-mhd-evolution@1',
      equation: 'SS Multipole Φ_baryon + Φ_NFW(r/r_s) + Φ_SMBH',
      activeForEntity: galacticEntity,
      activeInScene: galacticScene,
      summary: galacticScene ? 'SS + NFW DM' : 'Dormant',
      reason: galacticScene
        ? 'Active galactic evolution on canonical SchroederScaleAtlas 3D multipole + NFW dark-matter halo + central SMBH with symmetric recoil.'
        : 'Dormant: activates automatically for galactic scales R ∈ [5e18, 5e22) m (0 GPU passes).',
      metrics: [
        { k: 'Halo DM', v: galacticScene ? `${Math.round((liveHydro?.darkMatterFraction ?? 0.85) * 100)}%` : '—' },
        { k: 'Bodies', v: galacticScene ? String(liveHydro?.particleCount || 4096) : '—' }
      ]
    }),
    mkFull('flrw-treepm', 3, 985, 446, {
      label: 'FLRW 3D-FFT TreePM',
      shortLabel: 'FLRW TreePM',
      operatorId: 'flrw-treepm-cosmology@1',
      equation: 'H² = H₀²(Ω_m a⁻³ + Ω_Λ) · ∇²φ = 4πGa²δρ · P(k)',
      activeForEntity: cosmoEntity,
      activeInScene: cosmoScene,
      summary: cosmoScene ? `z=${(liveHydro?.redshiftZ ?? 11.5).toFixed(1)} · a=${(liveHydro?.scaleFactorA ?? 0.08).toFixed(2)}` : 'Dormant',
      reason: cosmoScene
        ? `Active 1-submit comoving FLRW 3D-FFT TreePM with Zel'dovich primordial perturbations & live 16-bin GPU power spectrum P(k) over ${Math.round(compiled?.selfGravitatingHydroConfig?.boxLengthMpc || 200)} Mpc.`
        : 'Dormant: activates automatically for supergalactic scales R ≥ 5e22 m (0 GPU passes).',
      metrics: [
        { k: 'Scale a / z', v: cosmoScene ? `a=${(liveHydro?.scaleFactorA ?? 0.08).toFixed(3)} · z=${(liveHydro?.redshiftZ ?? 11.5).toFixed(1)}` : '—' },
        { k: 'Box / δ_max', v: cosmoScene ? `${Math.round(compiled?.selfGravitatingHydroConfig?.boxLengthMpc || 200)} Mpc · ${(liveHydro?.maxOverdensity ?? 1).toFixed(1)}` : '—' }
      ]
    }),

    // Tier 4 (y = 564)
    fromBase('rad-sb', 4, 346, 564, {
      label: 'Radiative Transport & EM Optics',
      shortLabel: 'Rad / Optics',
      operatorId: 'ulg-em-spectrum-pbr@1',
      equation: 'B_λ(T) Planck · q = εσ(T₁⁴−T₂⁴) · GGX (n,k) PBR'
    }),
    mkFull('eshkol-closures', 4, 814, 564, {
      label: 'Tier 1–3 Eshkol Closures',
      shortLabel: 'Eshkol Tier 1–3',
      operatorId: 'unified-eshkol-closures@1',
      equation: 'f(x) ≈ Σ c_k T_k(u) ± I_rem  ∀x ∈ {Ax ≤ b}',
      activeForEntity: eshkolEntity,
      activeInScene: eshkolScene,
      summary: eshkolHits > 0
        ? `${eshkolHits.toLocaleString()} GPU hits`
        : (hasDistilled ? 'Distilled Tier-1' : (eshkolScene ? 'Envelope Ready' : 'Dormant')),
      reason: eshkolHits > 0
        ? `Certified GPU Eshkol Chebyshev closures executed ${eshkolHits.toLocaleString()} in-envelope evaluations with zero fallback debt (strict fail-closed A x <= b validity guard).`
        : (hasDistilled
          ? `Distilled SE(3)-invariant Tier-1 Chebyshev closure attached (${assembly.eshkolClosure.observable}, err=${(assembly.eshkolClosure.maxRelError * 100).toFixed(2)}%, sciVal=false).`
          : 'Tier 1–3 Eshkol Chebyshev closure economy stands ready for inline GPU fusion/EOS evaluation and one-click component closure distillation.'),
      metrics: [
        { k: 'GPU Hits', v: eshkolHits.toLocaleString() },
        { k: 'Fallback Debt', v: String(telemetry?.eshkolReceipt?.fallbackDebt ?? liveIcf?.eshkolReceipt?.fallbackDebt ?? 0) },
        { k: 'Distilled Tier-1', v: hasDistilled ? `${assembly.eshkolClosure.observable} (deg ${assembly.eshkolClosure.degree})` : 'None' }
      ]
    })
  ];

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const edges = WORKSHOP_FULL_LAW_DAG_EDGES.map((e) => {
    const src = byId.get(e.from);
    const dst = byId.get(e.to);
    return {
      from: e.from,
      to: e.to,
      active: Boolean(src?.activeForEntity && dst?.activeForEntity),
      sceneActive: Boolean(src?.activeInScene && dst?.activeInScene)
    };
  });

  const activeCount = nodes.filter((n) => n.activeForEntity).length;
  const sceneActiveCount = nodes.filter((n) => n.activeInScene).length;
  const dynamicWakeCount = nodes.filter((n) => n.dynamicWake).length;
  return {
    entityLabel: base.entityLabel,
    entityKind: base.entityKind,
    partIdx: base.partIdx,
    scaleRegimeNote: ap.icfRadiationHydro
      ? 'ICF Radiation-Hydrodynamics, Biermann Plasma MHD & Eshkol Bosch–Hale Fusion'
      : base.scaleRegimeNote,
    tiers: WORKSHOP_FULL_LAW_TIERS,
    activeCount,
    sceneActiveCount,
    dynamicWakeCount,
    totalCount: nodes.length,
    emDynamicWake: emWake,
    emWakeReason,
    nodes,
    edges
  };
}

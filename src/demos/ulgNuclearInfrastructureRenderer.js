// Canonical Unified First-Principles WebGPU Renderer for ULG Nuclear Infrastructure
// (`src/demos/ulgNuclearInfrastructureRenderer.js`).
//
// Renders ALL 5 flagship nuclear & high-energy facilities on one shared WebGPU device & canvas,
// strictly dogfooding `ULG_MATERIAL_PBR_WGSL` (Cook-Torrance GGX, complex (n,k) Fresnel, Planck
// blackbody emission, ACES filmic) AND zero-copy resident GPU buffers from ULG's canonical
// Material Dynamics WCSPH + DLM Rigid engine for the cutaway Chernobyl RBMK-1000 facility:
//   1. Tokamak Fusion Reactor (cutaway D-vessel, 18 TF coils, CS, PF rings, glowing W divertor, PIC)
//   2. 3D Helical Stellarator (50 twisted non-planar modular coils, 5/10-fold rotating bean vessel, PIC)
//   3. Circular Particle Accelerator (24 Dipole cryostats, 24 QF/QD Quadrupoles, Nb RF cavities, 2 IP detectors, beams/jets)
//   4. Cutaway Chernobyl RBMK-1000 Nuclear Power Plant (concrete vault, graphite stack, 21 moving Boron/Graphite-tip
//      control rods, tilting "Elena" biological shield, twin horizontal Steam Separator Drums, Main Circulation Pumps,
//      spinning K-1000 Steam Turbine, overhead bridge crane + live zero-copy Material Dynamics WCSPH water/steam/shards!)
//   5. Thorium Molten Salt Reactor (cutaway Hastelloy-N vessel, hexagonal Graphite core, HX loop, Freeze Plug & Dump Tank)

import { ULG_MATERIAL_PBR_WGSL } from '../visualization/ulgMaterialPbrWgsl.js';
import { configureCompatibleWebGpuCanvas } from '../runtime/shared/webgpuCompat.js';
import { bindSurfaceMeshToSolidCells } from '../runtime/solid/machineSolidAssemblyCompiler.js';
import { createMachineSolidRendererWebGpu } from '../runtime/solid/machineSolidRenderWgsl.js';
import {
  buildHelicalFieldLinesMesh,
  buildTokamakCutawayMesh
} from './ulgTokamakRenderer.js';
import {
  evaluateStellaratorAxis,
  evaluateStellaratorB3d
} from '../runtime/plasma/stellaratorFusionGpu.js';
import {
  packUlgMaterialPbrPaletteFloat32,
  resolveUlgEngineeringMaterial
} from '../runtime/material/ulgEngineeringMaterialResolver.js';
import { RBMK_ROD_BANK_POSITIONS } from '../runtime/nuclear/rbmkSpatialCoreGpu.js';
import { FLIBE_MELT_TEMP_K } from '../runtime/nuclear/thoriumMsrGpu.js';

// Canonical ULG Gate 1-2 engineering material palette mapped 1:1 to nuclear facility matTags [0..16]!
export const NUCLEAR_BASE_PBR_MATERIAL_IDS = Object.freeze([
  'Cu',                // 0: OFHC Copper / Stabilized Magnet Coils / Turbine Blades
  'Fe70Cr19Ni11',      // 1: Austenitic 304/316 Cryostat Steel / Support Frame
  'Be',                // 2: Beryllium First Wall / Blanket
  'W',                 // 3: Hot Target (W in Fusion/Acc, UO2 in RBMK, FLiBe in MSR!)
  'CoAl2O4_enamel',    // 4: Cobalt-Aluminate CERN Dipole / RBMK MCP & Generator Enamel
  'Nb',                // 5: Niobium RF Cavity (Nb in Fusion/Acc, Ni71Mo16Cr7Fe5 in MSR, Fe70Cr19Ni11 in RBMK!)
  'C_graphite',        // 6: Nuclear Graphite Moderator Core Matrix (C)
  'GraphiteDisplacer', // 7: 1986 Zircaloy-Clad Graphite Displacer Tip (C-Zr)
  'B4C',               // 8: Boron Carbide Control Rod Absorber Shaft (B4C)
  'Fe2O3_enamel',      // 9: Hematite Iron-Oxide Control Rod Drive Cap (Fe2O3)
  'SerpentiniteSteel', // 10: Elena Biological Shield Steel-Serpentinite Deck
  'Concrete',          // 11: Reinforced Silicate Reactor Concrete Vault
  'FeOOH_enamel',      // 12: Goethite Yellow-Ochre Bridge Crane Enamel (FeOOH)
  'H2O',               // 13: Pressurized Liquid Water inside Steam Separator Drums (H2O)
  'H2O_steam',         // 14: Saturated Mie-Scattered Steam inside Drums (H2O)
  'Fe3O4',             // 15: Magnetite Dark Reactor Hall Floor Base (Fe3O4)
  'FLiBe'              // 16: Crystalline Solid FLiBe Freeze Plug (Li2BeF4)
]);

// ---- Column-Major Matrix Helpers ----

function mat4Perspective(fovyRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovyRad * 0.5);
  const nf = 1.0 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / Math.max(0.1, aspect);
  out[5] = f;
  out[10] = far * nf;
  out[11] = -1;
  out[14] = far * near * nf;
  return out;
}

function mat4LookAt(eye, target, up = [0, 1, 0]) {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;
  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;
  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;
  const out = new Float32Array(16);
  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
  return out;
}

function mat4Mul(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c += 1) {
    const b0 = b[c * 4 + 0]; const b1 = b[c * 4 + 1];
    const b2 = b[c * 4 + 2]; const b3 = b[c * 4 + 3];
    out[c * 4 + 0] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

// ---- Shared Procedural 3D Geometry Primitives ----
// Vertex layout: 8 floats = 32 bytes [x, y, z, nx, ny, nz, matTag, heatMask]
//   matTag 0 = Copper / NbTi Coils (Gate 1-2 Cu)
//   matTag 1 = Cryostat Steel / Support Frame / Floor
//   matTag 2 = Beryllium First-Wall / Blanket (Gate 1-2 Be)
//   matTag 3 = Incandescent Hot Target (Tungsten Divertor / Beam Collimator / MSR Freeze Plug -> live Planck T!)
//   matTag 4 = Superconducting Dipole Cryostat (CERN Cobalt-Blue Steel)
//   matTag 5 = Niobium RF Cavity / Hastelloy-N Nickel Alloy Vessel (Gate 1-2 Nb / Ni)
//   matTag 6 = Nuclear Graphite Moderator Core (Gate 1-2 C)

function pushQuad(verts, idx, p0, p1, p2, p3, matTag, heatMask = 0.0, flip = false) {
  const e1x = p1[0] - p0[0], e1y = p1[1] - p0[1], e1z = p1[2] - p0[2];
  const e2x = p2[0] - p0[0], e2y = p2[1] - p0[1], e2z = p2[2] - p0[2];
  let nx = e1y * e2z - e1z * e2y;
  let ny = e1z * e2x - e1x * e2z;
  let nz = e1x * e2y - e1y * e2x;
  const nLen = Math.hypot(nx, ny, nz) || 1;
  nx /= nLen; ny /= nLen; nz /= nLen;
  if (flip) { nx = -nx; ny = -ny; nz = -nz; }
  const base = verts.length / 8;
  const pts = [p0, p1, p2, p3];
  for (let k = 0; k < 4; k += 1) {
    verts.push(pts[k][0], pts[k][1], pts[k][2], nx, ny, nz, matTag, heatMask);
  }
  if (!flip) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
}

function pushCylinderZ(verts, idx, cx, cy, cz, r0, r1, y0, y1, segs, phiStart, phiEnd, matTag, heatMask = 0.0, capEnds = true) {
  for (let s = 0; s < segs; s += 1) {
    const a0 = phiStart + (s / segs) * (phiEnd - phiStart);
    const a1 = phiStart + ((s + 1) / segs) * (phiEnd - phiStart);
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const p0 = [cx + r0 * c0, cy + y0, cz + r0 * s0];
    const p1 = [cx + r0 * c1, cy + y0, cz + r0 * s1];
    const p2 = [cx + r1 * c1, cy + y1, cz + r1 * s1];
    const p3 = [cx + r1 * c0, cy + y1, cz + r1 * s0];
    pushQuad(verts, idx, p0, p1, p2, p3, matTag, heatMask, false);
    if (capEnds) {
      pushQuad(verts, idx, [cx, cy + y1, cz], p3, p2, [cx, cy + y1, cz], matTag, heatMask, false);
      pushQuad(verts, idx, [cx, cy + y0, cz], p1, p0, [cx, cy + y0, cz], matTag, heatMask, false);
    }
  }
}

function pushBox(verts, idx, cx, cy, cz, hx, hy, hz, matTag, heatMask = 0.0) {
  const x0 = cx - hx, x1 = cx + hx;
  const y0 = cy - hy, y1 = cy + hy;
  const z0 = cz - hz, z1 = cz + hz;
  pushQuad(verts, idx, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], matTag, heatMask);
  pushQuad(verts, idx, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], matTag, heatMask);
  pushQuad(verts, idx, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], matTag, heatMask);
  pushQuad(verts, idx, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], matTag, heatMask);
  pushQuad(verts, idx, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], matTag, heatMask);
  pushQuad(verts, idx, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], matTag, heatMask);
}

// Horizontal cylinder aligned along the Z axis (for Twin Horizontal Steam Separator Drums!)
function pushCylinderAlongZ(verts, idx, cx, cy, z0, z1, radius, segs, angStart, angEnd, matTag, heatMask = 0.0, capBack = true, capFront = true) {
  for (let s = 0; s < segs; s += 1) {
    const a0 = angStart + (s / segs) * (angEnd - angStart);
    const a1 = angStart + ((s + 1) / segs) * (angEnd - angStart);
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const p0 = [cx + radius * c0, cy + radius * s0, z0];
    const p1 = [cx + radius * c1, cy + radius * s1, z0];
    const p2 = [cx + radius * c1, cy + radius * s1, z1];
    const p3 = [cx + radius * c0, cy + radius * s0, z1];
    pushQuad(verts, idx, p0, p1, p2, p3, matTag, heatMask, false);
    if (capBack) {
      pushQuad(verts, idx, [cx, cy, z0], p1, p0, [cx, cy, z0], matTag, heatMask, false);
    }
    if (capFront) {
      pushQuad(verts, idx, [cx, cy, z1], p3, p2, [cx, cy, z1], matTag, heatMask, false);
    }
  }
}

// Horizontal cylinder aligned along the X axis (for High-Pressure Steam Turbine & Headers!)
function pushCylinderAlongX(verts, idx, x0, x1, cy, cz, r0, r1, segs, angStart, angEnd, matTag, heatMask = 0.0, capEnds = true) {
  for (let s = 0; s < segs; s += 1) {
    const a0 = angStart + (s / segs) * (angEnd - angStart);
    const a1 = angStart + ((s + 1) / segs) * (angEnd - angStart);
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const p0 = [x0, cy + r0 * c0, cz + r0 * s0];
    const p1 = [x0, cy + r0 * c1, cz + r0 * s1];
    const p2 = [x1, cy + r1 * c1, cz + r1 * s1];
    const p3 = [x1, cy + r1 * c0, cz + r1 * s0];
    pushQuad(verts, idx, p0, p1, p2, p3, matTag, heatMask, false);
    if (capEnds) {
      pushQuad(verts, idx, [x0, cy, cz], p1, p0, [x0, cy, cz], matTag, heatMask, false);
      pushQuad(verts, idx, [x1, cy, cz], p3, p2, [x1, cy, cz], matTag, heatMask, false);
    }
  }
}

// Arbitrary 3D pipe segment between pA and pB
function pushPipeSegment(verts, idx, pA, pB, radius, segs, matTag, heatMask = 0.0) {
  const dx = pB[0] - pA[0], dy = pB[1] - pA[1], dz = pB[2] - pA[2];
  const len = Math.hypot(dx, dy, dz) || 1e-4;
  const tx = dx / len, ty = dy / len, tz = dz / len;
  const ref = Math.abs(ty) < 0.9 ? [0, 1, 0] : [1, 0, 0];
  let ux = ref[1] * tz - ref[2] * ty;
  let uy = ref[2] * tx - ref[0] * tz;
  let uz = ref[0] * ty - ref[1] * tx;
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen; uy /= uLen; uz /= uLen;
  const vx = ty * uz - tz * uy;
  const vy = tz * ux - tx * uz;
  const vz = tx * uy - ty * ux;
  for (let s = 0; s < segs; s += 1) {
    const a0 = (s / segs) * Math.PI * 2;
    const a1 = ((s + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const r0x = radius * (ux * c0 + vx * s0), r0y = radius * (uy * c0 + vy * s0), r0z = radius * (uz * c0 + vz * s0);
    const r1x = radius * (ux * c1 + vx * s1), r1y = radius * (uy * c1 + vy * s1), r1z = radius * (uz * c1 + vz * s1);
    pushQuad(
      verts, idx,
      [pA[0] + r0x, pA[1] + r0y, pA[2] + r0z],
      [pA[0] + r1x, pA[1] + r1y, pA[2] + r1z],
      [pB[0] + r1x, pB[1] + r1y, pB[2] + r1z],
      [pB[0] + r0x, pB[1] + r0y, pB[2] + r0z],
      matTag, heatMask, false
    );
  }
}

// ---- 2. Procedural 3D Twisted Helical Stellarator Cutaway Vessel & 50 Non-Planar Modular Coils ----

function stellaratorSurfacePoint(eq, phi, theta, radialScale = 1.0) {
  const { rAx, zAx } = evaluateStellaratorAxis(phi, eq);
  const invSqrtK = 1.0 / Math.sqrt(Math.max(1.0, eq.kappa));
  const aShort = eq.a * radialScale * invSqrtK;
  const aLong = eq.a * radialScale / invSqrtK;
  const vn = Math.sin(theta);
  const beanShift = eq.delta * Math.cos(eq.fieldPeriods * phi) * (vn * vn) * 0.45;
  const un = Math.cos(theta) - beanShift;
  const u = un * aShort;
  const v = vn * aLong;
  const alpha = 0.5 * eq.fieldPeriods * phi;
  const ca = Math.cos(alpha);
  const sa = Math.sin(alpha);
  const R = Math.max(0.45, rAx + u * ca - v * sa);
  const Z = zAx + u * sa + v * ca;
  return [R * Math.cos(phi), Z, R * Math.sin(phi)];
}

export function buildStellaratorCutawayMesh(eq, cutawayDeg = 250) {
  const verts = [];
  const idx = [];
  const cut = Math.max(60, Math.min(360, Number(cutawayDeg) || 250));
  const arcRad = (cut * Math.PI) / 180;
  const phiStart = Math.PI * 0.25 + (2 * Math.PI - arcRad) * 0.5;
  const phiEnd = phiStart + arcRad;
  const isFull = cut >= 358;
  const phiSegs = Math.max(48, Math.round((cut / 360) * 110));
  const polSegs = 28;

  // 1. Twisted 3D Non-Planar Beryllium Vacuum Chamber (inner + outer shells + solid end-caps!)
  for (let s = 0; s < phiSegs; s += 1) {
    const ph0 = phiStart + (s / phiSegs) * (phiEnd - phiStart);
    const ph1 = phiStart + ((s + 1) / phiSegs) * (phiEnd - phiStart);
    for (let k = 0; k < polSegs; k += 1) {
      const th0 = (k / polSegs) * Math.PI * 2;
      const th1 = ((k + 1) / polSegs) * Math.PI * 2;
      const pi00 = stellaratorSurfacePoint(eq, ph0, th0, 1.24);
      const pi10 = stellaratorSurfacePoint(eq, ph0, th1, 1.24);
      const pi11 = stellaratorSurfacePoint(eq, ph1, th1, 1.24);
      const pi01 = stellaratorSurfacePoint(eq, ph1, th0, 1.24);
      // 5/5 island divertor heat strips sit near the high-curvature tips (cos(2*th) < -0.6)
      const isDivStrip = Math.cos(2 * th0) < -0.72;
      pushQuad(verts, idx, pi00, pi10, pi11, pi01, isDivStrip ? 3 : 2, isDivStrip ? 0.92 : 0.14, true);

      const po00 = stellaratorSurfacePoint(eq, ph0, th0, 1.42);
      const po10 = stellaratorSurfacePoint(eq, ph0, th1, 1.42);
      const po11 = stellaratorSurfacePoint(eq, ph1, th1, 1.42);
      const po01 = stellaratorSurfacePoint(eq, ph1, th0, 1.42);
      pushQuad(verts, idx, po00, po10, po11, po01, 2, 0.05, false);
    }
  }
  if (!isFull) {
    for (const [phCap, flipCap] of [[phiStart, false], [phiEnd, true]]) {
      for (let k = 0; k < polSegs; k += 1) {
        const th0 = (k / polSegs) * Math.PI * 2;
        const th1 = ((k + 1) / polSegs) * Math.PI * 2;
        const pi0 = stellaratorSurfacePoint(eq, phCap, th0, 1.24);
        const pi1 = stellaratorSurfacePoint(eq, phCap, th1, 1.24);
        const po0 = stellaratorSurfacePoint(eq, phCap, th0, 1.42);
        const po1 = stellaratorSurfacePoint(eq, phCap, th1, 1.42);
        pushQuad(verts, idx, pi0, po0, po1, pi1, 2, 0.20, flipCap);
      }
    }
  }

  // 2. Sculptural Twisted 3D Non-Planar Modular Copper/NbTi Coils (10 coils/period = 50 for W7-X!)
  //    Each coil warps axially in phi by sin(2*theta - N_p*phi) just like Wendelstein 7-X!
  const totalCoils = Math.min(60, Math.max(20, eq.fieldPeriods * 8));
  const coilSegs = 26;
  const cHalf = Math.max(0.08, eq.a * 0.14);
  for (let ci = 0; ci < totalCoils; ci += 1) {
    const phiC = (ci / totalCoils) * Math.PI * 2;
    const rel = ((phiC - phiStart) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    if (!isFull && rel > arcRad + 0.05) continue;
    const dPhiHalf = cHalf / Math.max(1.0, eq.R0);
    for (let k = 0; k < coilSegs; k += 1) {
      const th0 = (k / coilSegs) * Math.PI * 2;
      const th1 = ((k + 1) / coilSegs) * Math.PI * 2;
      // Authentic 3D non-planar toroidal wobble along each modular coil loop!
      const warp0 = 0.055 * Math.sin(2.0 * th0 + eq.fieldPeriods * phiC);
      const warp1 = 0.055 * Math.sin(2.0 * th1 + eq.fieldPeriods * phiC);
      const i0m = stellaratorSurfacePoint(eq, phiC + warp0 - dPhiHalf, th0, 1.56);
      const i0p = stellaratorSurfacePoint(eq, phiC + warp0 + dPhiHalf, th0, 1.56);
      const i1m = stellaratorSurfacePoint(eq, phiC + warp1 - dPhiHalf, th1, 1.56);
      const i1p = stellaratorSurfacePoint(eq, phiC + warp1 + dPhiHalf, th1, 1.56);
      const o0m = stellaratorSurfacePoint(eq, phiC + warp0 - dPhiHalf, th0, 1.84);
      const o0p = stellaratorSurfacePoint(eq, phiC + warp0 + dPhiHalf, th0, 1.84);
      const o1m = stellaratorSurfacePoint(eq, phiC + warp1 - dPhiHalf, th1, 1.84);
      const o1p = stellaratorSurfacePoint(eq, phiC + warp1 + dPhiHalf, th1, 1.84);
      pushQuad(verts, idx, i0p, o0p, o1p, i1p, 0, 0.0, false);
      pushQuad(verts, idx, i0m, i1m, o1m, o0m, 0, 0.0, false);
      pushQuad(verts, idx, o0p, o0m, o1m, o1p, 0, 0.0, false);
      pushQuad(verts, idx, i0m, i0p, i1p, i1m, 0, 0.0, false);
    }
  }

  // 3. Open Center Ring & Cryostat Hall Pedestal (NO Central Solenoid — I_p = 0!)
  const floorY = -(eq.a * Math.sqrt(eq.kappa) * 2.25 + eq.axisExcursionM);
  const floorR = eq.R0 + eq.a * 2.8;
  pushCylinderZ(verts, idx, 0, 0, 0, floorR, floorR, floorY - 0.35, floorY, 48, 0, Math.PI * 2, 1, 0.0, true);

  return {
    vertices: new Float32Array(verts),
    indices: new Uint32Array(idx),
    indexCount: idx.length
  };
}

export function buildStellaratorFieldLinesMesh(eq, { lineCount = 8, stepsPerLine = 220 } = {}) {
  if (!eq || eq.B0 < 0.05) return { vertices: new Float32Array(0), vertexCount: 0 };
  const verts = [];
  const ds = Math.max(0.08, eq.a * 0.22);
  const colors = [
    [0.35, 0.96, 1.0, 0.56],
    [0.34, 0.94, 0.72, 0.45],
    [0.98, 0.55, 0.85, 0.40]
  ];
  for (let li = 0; li < lineCount; li += 1) {
    const col = colors[li % colors.length];
    const rho = 0.35 + (li % 3) * 0.25;
    const th0 = (li / lineCount) * Math.PI * 2;
    const ph0 = (li * 0.9) % (Math.PI * 2);
    let [x, y, z] = stellaratorSurfacePoint(eq, ph0, th0, rho);
    for (let s = 0; s < stepsPerLine; s += 1) {
      const B = evaluateStellaratorB3d(x, y, z, eq);
      const bLen = Math.hypot(B.Bx, B.By, B.Bz) || 1;
      const nx = x + (B.Bx / bLen) * ds;
      const ny = y + (B.By / bLen) * ds;
      const nz = z + (B.Bz / bLen) * ds;
      if (Math.hypot(nx, nz) < 0.4 || Math.abs(ny) > eq.a * 4.0) break;
      verts.push(x, y, z, col[0], col[1], col[2], col[3]);
      verts.push(nx, ny, nz, col[0], col[1], col[2], col[3]);
      x = nx; y = ny; z = nz;
    }
  }
  return { vertices: new Float32Array(verts), vertexCount: verts.length / 7 };
}

// ---- 3. Procedural 3D Circular Particle Accelerator (Dipoles, Quadrupoles, Nb RF Cavities & 2 IP Detectors) ----

function pushRingArcTube(verts, idx, ringR, rInner, rOuter, phi0, phi1, phiSegs, polSegs, matTag, heatMask = 0.0, halfCut = false) {
  const thMax = halfCut ? Math.PI * 1.38 : Math.PI * 2.0;
  const thStart = halfCut ? -Math.PI * 0.69 : 0.0;
  for (let s = 0; s < phiSegs; s += 1) {
    const p0 = phi0 + (s / phiSegs) * (phi1 - phi0);
    const p1 = phi0 + ((s + 1) / phiSegs) * (phi1 - phi0);
    const c0 = Math.cos(p0), s0 = Math.sin(p0);
    const c1 = Math.cos(p1), s1 = Math.sin(p1);
    for (let k = 0; k < polSegs; k += 1) {
      const t0 = thStart + (k / polSegs) * thMax;
      const t1 = thStart + ((k + 1) / polSegs) * thMax;
      const rr0 = ringR + rOuter * Math.cos(t0), zz0 = rOuter * Math.sin(t0);
      const rr1 = ringR + rOuter * Math.cos(t1), zz1 = rOuter * Math.sin(t1);
      pushQuad(verts, idx, [rr0 * c0, zz0, rr0 * s0], [rr1 * c0, zz1, rr1 * s0], [rr1 * c1, zz1, rr1 * s1], [rr0 * c1, zz0, rr0 * s1], matTag, heatMask, false);
      if (rInner > 0) {
        const ri0 = ringR + rInner * Math.cos(t0), zi0 = rInner * Math.sin(t0);
        const ri1 = ringR + rInner * Math.cos(t1), zi1 = rInner * Math.sin(t1);
        pushQuad(verts, idx, [ri0 * c0, zi0, ri0 * s0], [ri1 * c0, zi1, ri1 * s0], [ri1 * c1, zi1, ri1 * s1], [ri0 * c1, zi0, ri0 * s1], matTag, heatMask, true);
      }
    }
  }
}

export function buildAcceleratorRingMesh({ ringR = 8.2, pipeR = 0.72, cutawayDeg = 270 } = {}) {
  const verts = [];
  const idx = [];
  const halfCut = cutawayDeg < 340;

  // 1. Subterranean Accelerator Tunnel Floor Ring (matTag = 1)
  pushCylinderZ(verts, idx, 0, 0, 0, ringR + 3.8, ringR + 3.8, -2.55, -2.25, 64, 0, Math.PI * 2, 1, 0.0, true);

  // 2. 12 FODO Lattice Sectors around the Ring:
  //    - Superconducting CERN-Blue Dipole Cryostats (matTag = 4)
  //    - Copper 4-Pole QF / QD Quadrupole Magnets (matTag = 0)
  //    - Niobium Multi-Cell RF Cavities at phi = +-pi/2 (matTag = 5)
  //    - Cutaway ATLAS/CMS Barrel Detectors at IP1 (phi = 0) & IP2 (phi = pi)
  //    - Tungsten Beam Collimator Jaw at phi = 1.25*pi (matTag = 3, glows on quench!)
  const nSectors = 12;
  for (let s = 0; s < nSectors; s += 1) {
    const phCenter = (s / nSectors) * Math.PI * 2;
    const isIp = (s === 0 || s === 6);
    const isRf = (s === 3 || s === 9);
    const isColl = (s === 8);

    if (isIp) {
      // Cutaway Barrel Collider Detector (outer muon steel + inner copper calorimeter layers!)
      pushRingArcTube(verts, idx, ringR, pipeR * 2.15, pipeR * 2.85, phCenter - 0.21, phCenter + 0.21, 8, 22, 1, 0.0, halfCut);
      pushRingArcTube(verts, idx, ringR, pipeR * 1.45, pipeR * 2.02, phCenter - 0.17, phCenter + 0.17, 6, 20, 0, 0.15, halfCut);
      continue;
    }
    if (isRf) {
      // 4-cell Niobium (Nb) Superconducting RF Accelerating Cavity Cryomodule!
      for (let cell = -1.5; cell <= 1.5; cell += 1.0) {
        const pC = phCenter + cell * 0.075;
        pushRingArcTube(verts, idx, ringR, pipeR * 0.92, pipeR * 1.58, pC - 0.026, pC + 0.026, 3, 18, 5, 0.25, halfCut);
      }
      continue;
    }
    if (isColl) {
      // Tungsten (W) Beam Collimator / Beam Dump Jaw (glows via live collimatorTempK!)
      pushRingArcTube(verts, idx, ringR, pipeR * 0.88, pipeR * 1.48, phCenter - 0.13, phCenter + 0.13, 5, 16, 3, 1.0, halfCut);
    } else {
      // Superconducting Blue Dipole Magnet Cryostat Arc!
      pushRingArcTube(verts, idx, ringR, pipeR * 0.92, pipeR * 1.46, phCenter - 0.16, phCenter + 0.16, 6, 16, 4, 0.0, halfCut);
    }

    // Alternating QF / QD Copper Quadrupole Magnet Collars flanking every Dipole!
    for (const qOff of [-0.22, +0.22]) {
      const pQ = phCenter + qOff;
      pushRingArcTube(verts, idx, ringR, pipeR * 0.96, pipeR * 1.62, pQ - 0.028, pQ + 0.028, 2, 12, 0, 0.0, false);
    }
  }

  // 3. Support Pedestal Legs holding magnets above tunnel floor
  for (let s = 0; s < 24; s += 1) {
    const ph = (s / 24) * Math.PI * 2;
    const px = ringR * Math.cos(ph);
    const pz = ringR * Math.sin(ph);
    pushBox(verts, idx, px, -1.65, pz, 0.22, 0.62, 0.22, 1, 0.0);
  }

  return {
    vertices: new Float32Array(verts),
    indices: new Uint32Array(idx),
    indexCount: idx.length
  };
}

export function buildAcceleratorGuideLinesMesh({ ringR = 8.2, quadGradientTM = 220.0 } = {}) {
  const verts = [];
  const segs = 128;
  // Nominal closed orbit ring (cyan) + Courant-Snyder FODO beta-envelope wave (emerald)
  const amp = quadGradientTM > 5.0 ? 0.26 : 0.62;
  for (let i = 0; i < segs; i += 1) {
    const p0 = (i / segs) * Math.PI * 2;
    const p1 = ((i + 1) / segs) * Math.PI * 2;
    verts.push(ringR * Math.cos(p0), 0, ringR * Math.sin(p0), 0.35, 0.85, 1.0, 0.36);
    verts.push(ringR * Math.cos(p1), 0, ringR * Math.sin(p1), 0.35, 0.85, 1.0, 0.36);

    const rE0 = ringR + amp * (0.7 + 0.35 * Math.cos(12 * p0));
    const rE1 = ringR + amp * (0.7 + 0.35 * Math.cos(12 * p1));
    const zE0 = amp * (0.7 - 0.35 * Math.cos(12 * p0));
    const zE1 = amp * (0.7 - 0.35 * Math.cos(12 * p1));
    verts.push(rE0 * Math.cos(p0), zE0, rE0 * Math.sin(p0), 0.34, 0.94, 0.68, 0.30);
    verts.push(rE1 * Math.cos(p1), zE1, rE1 * Math.sin(p1), 0.34, 0.94, 0.68, 0.30);
  }
  return { vertices: new Float32Array(verts), vertexCount: verts.length / 7 };
}

// ---- 4. Procedural 3D Cutaway Thorium Molten Salt Reactor (Hastelloy-N, Graphite Core, HX Loop, Freeze Plug & Dump Tank) ----

export function buildThoriumMsrCutawayMesh(cutawayDeg = 240) {
  const verts = [];
  const idx = [];
  const cut = Math.max(90, Math.min(360, Number(cutawayDeg) || 240));
  const arcRad = (cut * Math.PI) / 180;
  const phiStart = Math.PI * 0.30 + (2 * Math.PI - arcRad) * 0.5;
  const phiEnd = phiStart + arcRad;

  // 1. Cutaway Outer Hastelloy-N (Ni alloy, matTag = 5) Reactor Vessel & Blanket Wall (r = 3.45 m, y = -2.0 .. +3.2 m)
  pushCylinderZ(verts, idx, 0, 0, 0, 3.45, 3.45, -2.05, 3.25, 36, phiStart, phiEnd, 5, 0.12, false);
  pushCylinderZ(verts, idx, 0, 0, 0, 3.30, 3.30, -2.05, 3.25, 36, phiStart, phiEnd, 5, 0.18, false);
  // Lower conical plenum funneling toward bottom Freeze Plug!
  pushCylinderZ(verts, idx, 0, 0, 0, 0.55, 3.45, -2.65, -2.05, 32, phiStart, phiEnd, 5, 0.25, false);
  // Upper gas-sparging off-gas dome
  pushCylinderZ(verts, idx, 0, 0, 0, 3.45, 1.85, 3.25, 4.15, 32, phiStart, phiEnd, 5, 0.08, false);

  // 2. Cutaway Hexagonal Nuclear Graphite Moderator Columns inside Core (matTag = 6, Gate 1-2 C!)
  const hexPositions = [
    [-1.45, -0.85], [-1.45, 0.85], [-0.55, -1.55], [-0.55, 1.55],
    [0.55, -1.55], [0.55, 1.55], [-0.85, 0.0], [0.0, -0.85]
  ];
  for (const [hx, hz] of hexPositions) {
    pushCylinderZ(verts, idx, hx, 0, hz, 0.32, 0.32, -1.65, 2.35, 6, 0, Math.PI * 2, 6, 0.32, true);
  }

  // 3. Primary Salt-to-Salt Heat Exchanger Column (x = 5.9 m) + Copper Cooling Fins + Hot/Cold Pipes!
  pushCylinderZ(verts, idx, 5.9, 0, 0, 1.05, 1.05, -2.15, 2.85, 24, phiStart, phiEnd, 0, 0.15, false);
  // Hot leg (top) & Cold leg (bottom) Hastelloy-N circulation pipes connecting Core <-> HX
  for (let s = 0; s < 10; s += 1) {
    const x0 = 2.6 + s * 0.32;
    pushBox(verts, idx, x0, 2.45, -0.42, 0.17, 0.32, 0.08, 5, 0.22);
    pushBox(verts, idx, x0, -1.65, -0.42, 0.17, 0.32, 0.08, 5, 0.10);
  }

  // 4. Passive Freeze-Plug Drain Chute & Active Blower Collar (matTag = 3 -> glows blazing orange when melted!)
  pushCylinderZ(verts, idx, 0, 0, 0, 0.56, 0.56, -4.15, -2.55, 20, phiStart, phiEnd, 3, 1.0, false);
  // Active cooling fins around freeze plug collar
  for (let fy = -3.6; fy <= -2.8; fy += 0.28) {
    pushCylinderZ(verts, idx, 0, 0, 0, 0.88, 0.88, fy, fy + 0.08, 20, 0, Math.PI * 2, 3, 0.85, false);
  }

  // 5. Subcritical Wide Air-Cooled Emergency Dump Tank below Reactor (y = -6.45 .. -4.15, r = 3.85 m)
  pushCylinderZ(verts, idx, 0, 0, 0, 3.85, 3.85, -6.40, -4.25, 36, phiStart, phiEnd, 1, 0.10, false);
  pushCylinderZ(verts, idx, 0, 0, 0, 3.85, 3.85, -6.58, -6.40, 36, 0, Math.PI * 2, 1, 0.08, true);
  // Passive vertical air-cooling radiator fins around dump tank perimeter
  for (let f = 0; f < 16; f += 1) {
    const ph = (f / 16) * Math.PI * 2;
    const rel = ((ph - phiStart) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    if (cut < 358 && rel > arcRad + 0.05) continue;
    pushBox(verts, idx, Math.cos(ph) * 4.05, -5.32, Math.sin(ph) * 4.05, 0.14, 1.02, 0.14, 0, 0.05);
  }

  // Sub-basement reactor vault floor slab
  pushCylinderZ(verts, idx, 1.2, 0, 0, 8.8, 8.8, -6.85, -6.58, 48, 0, Math.PI * 2, 1, 0.0, true);

  return {
    vertices: new Float32Array(verts),
    indices: new Uint32Array(idx),
    indexCount: idx.length
  };
}

// ---- 5. Procedural 3D Cutaway Chernobyl RBMK-1000 Nuclear Power Plant ----
// Material tag encoding: `rawTag = baseMatTag + partId * 16`
//   partId 0 = Static Cutaway Facility (Vault, Graphite Core, Steam Separator Drums, MCPs, Turbine Casing, Crane)
//   partId 1 = 21 Moving Control Rod Assemblies (Red Servo Cap + Boron Absorber + Graphite Displacer Tip)
//   partId 2 = Upper Biological Shield ("Elena" / Scheme E 2,000-tonne Checkerboard Lid — lifts & tilts on blowoff!)
//   partId 3 = K-1000 High-Pressure Steam Turbine Bladed Rotor (spins live from MWe/RPM!)

function appendRbmkControlRods(verts, idx) {
  // 21 Independent Control Rods organized in 4 Authentic RBMK-1000 Banks matching the 3D GPU Core Grid 1:1:
  //   - partId 1 (8 rods): Manual Control Rods (RR) — top-entry, crimson caps (`rbmk_banks.x`)
  //   - partId 4 (4 rods): Shortened Bottom-Entry Absorbers (USP) — rise UP from below core (`rbmk_banks.y`)!
  //   - partId 5 (4 rods): Automatic Local Regulators (LAC-LAR / AR) — top-entry, cobalt caps (`rbmk_banks.z`)
  //   - partId 6 (5 rods): Emergency Protection Rods (AZ-5) — top-entry with 1986 graphite tips (`rbmk_banks.w`)
  const buildTopBank = (positions, partId, capTag) => {
    const pOff = partId * 16;
    for (const [rx, rz] of positions) {
      // 1. Silver Machined 4.5 m Graphite Displacer Tip (switches visually to Boron if retrofitted!)
      pushCylinderZ(verts, idx, rx, 0, rz, 0.105, 0.105, 0.18, 1.38, 8, 0, Math.PI * 2, 7 + pOff, 0.12, true);
      // 2. Steel Telescope Coupling
      pushCylinderZ(verts, idx, rx, 0, rz, 0.068, 0.068, 1.38, 1.56, 6, 0, Math.PI * 2, 1 + pOff, 0.0, false);
      // 3. Matte Obsidian Boron Carbide (B4C) Neutron Absorber Rod
      pushCylinderZ(verts, idx, rx, 0, rz, 0.112, 0.112, 1.56, 5.05, 8, 0, Math.PI * 2, 8 + pOff, 0.0, true);
      // 4. Stainless Steel Upper Drive Rod emerging above Elena deck
      pushCylinderZ(verts, idx, rx, 0, rz, 0.072, 0.072, 5.05, 6.18, 8, 0, Math.PI * 2, 5 + pOff, 0.0, false);
      // 5. Bank-Coded Top Servo Drive Cap
      pushCylinderZ(verts, idx, rx, 0, rz, 0.145, 0.120, 6.18, 6.72, 8, 0, Math.PI * 2, capTag + pOff, 0.45, true);
    }
  };

  buildTopBank(RBMK_ROD_BANK_POSITIONS.rr, 1, 9);   // Crimson Red Manual RR
  buildTopBank(RBMK_ROD_BANK_POSITIONS.ar, 5, 4);   // Cobalt-Blue Auto AR (LAC-LAR)
  buildTopBank(RBMK_ROD_BANK_POSITIONS.az5, 6, 9);  // Crimson Emergency AZ-5

  // Shortened Bottom-Entry USP Absorbers (`partId = 4`): built retracted at floor (`y = -2.2 .. +0.25 m`),
  // vertex shader slides them UPWARD into the bottom half of the core by `rbmk_banks.y` (`uspIns * 2.55 m`)!
  const pUsp = 4 * 16;
  for (const [rx, rz] of RBMK_ROD_BANK_POSITIONS.usp) {
    // Dark Boron Carbide absorber entering from bottom floor
    pushCylinderZ(verts, idx, rx, 0, rz, 0.118, 0.118, -2.10, 0.32, 8, 0, Math.PI * 2, 8 + pUsp, 0.0, true);
    // Bright Safety-Gold USP Tip Cap so you visibly watch the bottom-entry absorber rise into the lower core!
    pushCylinderZ(verts, idx, rx, 0, rz, 0.126, 0.110, 0.32, 0.62, 8, 0, Math.PI * 2, 12 + pUsp, 0.35, true);
  }
}

export function buildRbmkControlRodsMesh() {
  const verts = [];
  const idx = [];
  appendRbmkControlRods(verts, idx);
  return { vertices: new Float32Array(verts), indices: new Uint32Array(idx), indexCount: idx.length };
}

function appendRbmkElenaLid(verts, idx, cutawayDeg = 235) {
  // Iconic 2,000-tonne Upper Biological Shield ("Elena" / Scheme E) disk resting at y = 5.05 .. 5.82 m!
  // Cutaway front wedge lets you watch control rods pass right through Elena into the glowing boiling core!
  const PART_ELENA = 32;
  const cut = Math.max(90, Math.min(360, Number(cutawayDeg) || 235));
  const isFull = cut >= 356;
  const lidArc = isFull ? Math.PI * 2 : ((Math.min(340, cut + 20) * Math.PI) / 180);
  const phiStart = Math.PI * 0.36 + (Math.PI * 2 - lidArc) * 0.5;
  const phiEnd = phiStart + lidArc;

  // Heavy outer cylindrical rim & core deck
  pushCylinderZ(verts, idx, 0, 0, 0, 3.88, 3.88, 5.06, 5.78, 36, phiStart, phiEnd, 10 + PART_ELENA, 0.08, true);
  // Structural brass/copper containment clamping flange ring
  pushCylinderZ(verts, idx, 0, 0, 0, 4.02, 4.02, 5.20, 5.64, 36, phiStart, phiEnd, 0 + PART_ELENA, 0.05, false);

  // Famous RBMK-1000 square mosaic checkerboard 350 kg fuel-channel cap blocks atop the Elena deck (`partId = 7` -> hop physically before rupture!)
  const PART_CAPS = 7 * 16;
  for (let gx = -3.0; gx <= 3.01; gx += 0.60) {
    for (let gz = -3.0; gz <= 3.01; gz += 0.60) {
      const r = Math.hypot(gx, gz);
      if (r > 3.32) continue;
      if (!isFull) {
        let ang = Math.atan2(gz, gx);
        if (ang < phiStart) ang += Math.PI * 2;
        if (ang > phiEnd && ang - Math.PI * 2 < phiStart) continue;
      }
      const isAlt = ((Math.round(gx * 2) + Math.round(gz * 2)) & 1) === 0;
      pushBox(verts, idx, gx, 5.86, gz, 0.24, 0.08, 0.24, (isAlt ? 10 : 5) + PART_CAPS, 0.05);
    }
  }
}

export function buildRbmkElenaLidMesh(cutawayDeg = 235) {
  const verts = [];
  const idx = [];
  appendRbmkElenaLid(verts, idx, cutawayDeg);
  return { vertices: new Float32Array(verts), indices: new Uint32Array(idx), indexCount: idx.length };
}

function appendRbmkTurbineRotor(verts, idx) {
  // High-Pressure K-1000-60/3000 Steam Turbine Rotor centered at (10.2, 4.4, 0.0), spinning around X!
  const PART_TURB = 48;
  const tx0 = 8.45;
  const tx1 = 12.15;
  const ty = 4.4;
  // Central forged steel shaft
  pushCylinderAlongX(verts, idx, tx0 - 0.35, tx1 + 0.55, ty, 0.0, 0.26, 0.26, 12, 0, Math.PI * 2, 5 + PART_TURB, 0.0, true);
  // 4 Expanding Steam Turbine Bladed Stages (HP -> LP disks + 10 radial copper-bronze blades each!)
  const stages = [
    { x: 9.05, rHub: 0.42, rTip: 0.92 },
    { x: 9.85, rHub: 0.46, rTip: 1.06 },
    { x: 10.65, rHub: 0.48, rTip: 1.18 },
    { x: 11.45, rHub: 0.50, rTip: 1.26 }
  ];
  for (const st of stages) {
    pushCylinderAlongX(verts, idx, st.x - 0.14, st.x + 0.14, ty, 0.0, st.rHub, st.rHub, 12, 0, Math.PI * 2, 1 + PART_TURB, 0.0, true);
    const blades = 10;
    for (let b = 0; b < blades; b += 1) {
      const a0 = (b / blades) * Math.PI * 2;
      const a1 = a0 + 0.16;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p0 = [st.x - 0.11, ty + st.rHub * c0, st.rHub * s0];
      const p1 = [st.x + 0.11, ty + st.rHub * c1, st.rHub * s1];
      const p2 = [st.x + 0.11, ty + st.rTip * c1, st.rTip * s1];
      const p3 = [st.x - 0.11, ty + st.rTip * c0, st.rTip * s0];
      pushQuad(verts, idx, p0, p1, p2, p3, 0 + PART_TURB, 0.10, false);
    }
  }
}

export function buildRbmkFacilityCutawayMesh(cutawayDeg = 235) {
  const verts = [];
  const idx = [];
  const cut = Math.max(90, Math.min(360, Number(cutawayDeg) || 235));
  const arcRad = (cut * Math.PI) / 180;
  const isFull = cut >= 356;
  // Open front cutaway centered at +64 deg (+X, +Z) directly facing the default isometric camera!
  const phiStart = Math.PI * 0.36 + (Math.PI * 2 - arcRad) * 0.5;
  const phiEnd = phiStart + arcRad;

  // 1. Wide Chernobyl Unit 4 Reactor Building Concrete Foundation Floor Slab (matTag = 1 floor styling)
  pushBox(verts, idx, 1.8, -0.35, 0.0, 14.2, 0.22, 8.6, 1, 0.0);

  // 2. Thick Cutaway Reinforced-Concrete Biological Shield & Reactor Vault (r = 3.55 .. 4.92 m, y = -0.15 .. 5.10 m)
  const vSegs = 36;
  pushCylinderZ(verts, idx, 0, 0, 0, 4.92, 4.92, -0.15, 5.10, vSegs, phiStart, phiEnd, 11, 0.0, false);
  pushCylinderZ(verts, idx, 0, 0, 0, 3.52, 3.52, -0.15, 5.10, vSegs, phiStart, phiEnd, 1, 0.06, false);
  // Top & cutaway end-cap walls giving thick concrete shielding mass!
  for (let s = 0; s < vSegs; s += 1) {
    const a0 = phiStart + (s / vSegs) * (phiEnd - phiStart);
    const a1 = phiStart + ((s + 1) / vSegs) * (phiEnd - phiStart);
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    pushQuad(
      verts, idx,
      [3.52 * c0, 5.10, 3.52 * s0], [4.92 * c0, 5.10, 4.92 * s0],
      [4.92 * c1, 5.10, 4.92 * s1], [3.52 * c1, 5.10, 3.52 * s1],
      11, 0.0, false
    );
  }
  if (!isFull) {
    for (const [aCap, flipCap] of [[phiStart, false], [phiEnd, true]]) {
      const ca = Math.cos(aCap), sa = Math.sin(aCap);
      pushQuad(
        verts, idx,
        [3.52 * ca, -0.15, 3.52 * sa], [4.92 * ca, -0.15, 4.92 * sa],
        [4.92 * ca, 5.10, 4.92 * sa], [3.52 * ca, 5.10, 3.52 * sa],
        11, 0.0, flipCap
      );
    }
  }
  // Lower Metal Support Structure ("Scheme OR") steel plenum plate at base of reactor pit
  pushCylinderZ(verts, idx, 0, 0, 0, 3.60, 3.60, -0.15, 0.16, 28, 0, Math.PI * 2, 1, 0.15, true);

  // 3. Cutaway Stacked Nuclear Graphite (C, matTag = 6) Moderator Columns & Glowing Uranium Fuel Pressure Tubes (matTag = 3)!
  //    Back/interior blocks fill the cutaway arc so front water/steam & control rods remain crystal clear!
  for (let gx = -2.4; gx <= 2.41; gx += 0.80) {
    for (let gz = -2.4; gz <= 2.41; gz += 0.80) {
      const r = Math.hypot(gx, gz);
      if (r > 2.95) continue;
      if (!isFull) {
        let ang = Math.atan2(gz, gx);
        if (ang < phiStart) ang += Math.PI * 2;
        // Cut out front quadrant (+10 deg .. +118 deg) of dense graphite blocks to reveal interior water, fuel & moving rods!
        if (ang > phiEnd - 0.10 || ang < phiStart + 0.15) continue;
      }
      // Stacked Graphite Moderator Brick Column
      pushBox(verts, idx, gx, 2.38, gz, 0.25, 2.15, 0.25, 6, 0.42);
      // Central Uranium-235 Fuel Pressure Channel Tube glowing with live fuelTempK!
      pushCylinderZ(verts, idx, gx, 0, gz, 0.085, 0.085, 0.22, 4.78, 6, 0, Math.PI * 2, 3, 0.72, false);
    }
  }
  // Also expose 6 glowing front-row Uranium fuel pressure tubes inside the cutaway cavity so core fission heat is unmistakable!
  const frontFuelTubes = [
    [1.45, 0.38], [1.10, 1.25], [0.38, 1.55], [2.25, 0.95], [1.82, 1.72], [0.95, 2.25]
  ];
  for (const [fx, fz] of frontFuelTubes) {
    pushCylinderZ(verts, idx, fx, 0, fz, 0.088, 0.088, 0.22, 4.72, 6, 0, Math.PI * 2, 3, 0.88, true);
  }

  // 4. Twin Iconic Horizontal RBMK-1000 Steam Separator Drums (x = -6.0 m & x = +6.0 m, y = 7.35 m, z = -2.6 .. +2.6 m)!
  //    OPEN hollow cutaway shells (ZERO fake painted blue/white disks!) so you watch REAL GPU water & steam
  //    particles splash in from the risers, cyclone-separate into liquid water (bottom) & dry steam (top)!
  for (const side of [-1, 1]) {
    const dx = side * 6.0;
    // Open cutaway cylindrical steel pressure drum shell (leaves front-top quadrant wide open to see real fluid separation!)
    pushCylinderAlongZ(verts, idx, dx, 7.35, -2.65, 2.65, 1.32, 24, Math.PI * 0.55, Math.PI * 2.05, 5, 0.06, true, false);
    // Thick end-ring inspection flanges framing both ends of the open cutaway drum
    pushCylinderAlongZ(verts, idx, dx, 7.35, 2.52, 2.74, 1.40, 24, 0, Math.PI * 2, 1, 0.0, false, false);
    pushCylinderAlongZ(verts, idx, dx, 7.35, -2.74, -2.52, 1.40, 24, 0, Math.PI * 2, 1, 0.0, false, false);
    // Internal perforated stainless steam-dryer chevron baffle plate at drum mid-upper zone!
    pushBox(verts, idx, dx, 7.72, -0.35, 1.12, 0.04, 2.15, 1, 0.0);
    // Structural steel saddle cradles supporting each Steam Separator Drum
    for (const sz of [-1.8, 1.8]) {
      pushBox(verts, idx, dx, 5.75, sz, 1.25, 0.35, 0.24, 11, 0.0);
      pushBox(verts, idx, dx + side * 0.72, 2.85, sz, 0.28, 2.75, 0.28, 11, 0.0);
    }

    // 3 Curved Steam-Water Riser Pipes arching from Upper Core Ring -> Steam Separator Drum!
    for (const rz of [-1.45, 0.0, 1.45]) {
      const p0 = [side * 3.15, 4.88, rz];
      const p1 = [side * 4.35, 6.42, rz];
      const p2 = [dx - side * 1.10, 7.25, rz];
      pushPipeSegment(verts, idx, p0, p1, 0.18, 8, 5, 0.14);
      pushPipeSegment(verts, idx, p1, p2, 0.18, 8, 5, 0.14);
    }

    // Vertical Downcomer Pipes dropping from Drum Bottom -> Cobalt-Blue Main Circulation Pumps (MCPs)!
    for (const dz of [-0.95, 0.95]) {
      pushPipeSegment(verts, idx, [dx, 6.08, dz], [dx, 1.85, dz], 0.22, 10, 5, 0.0);
      // Heavy Cobalt-Blue Main Circulation Pump (MCP) Casing + Motor Dome (matTag = 4!)
      pushCylinderZ(verts, idx, dx, 0, dz, 0.62, 0.62, 0.55, 1.85, 14, 0, Math.PI * 2, 4, 0.0, true);
      pushCylinderZ(verts, idx, dx, 0, dz, 0.42, 0.42, 1.85, 2.45, 12, 0, Math.PI * 2, 0, 0.0, true);
      // Cold-Leg Horizontal Return Header feeding back into bottom of Reactor Core Pit!
      pushPipeSegment(verts, idx, [dx - side * 0.55, 0.92, dz], [side * 3.45, 0.65, dz], 0.24, 10, 5, 0.0);
    }
  }

  // 5. High-Pressure Dry Steam Header Piping (bridging Left & Right Drums -> Turbine Hall!)
  pushPipeSegment(verts, idx, [-6.0, 8.65, -1.6], [-6.0, 9.35, -1.6], 0.26, 10, 5, 0.18);
  pushPipeSegment(verts, idx, [-6.0, 9.35, -1.6], [6.0, 9.35, -1.6], 0.26, 10, 5, 0.18);
  pushPipeSegment(verts, idx, [6.0, 8.65, -1.6], [6.0, 9.35, -1.6], 0.26, 10, 5, 0.18);
  pushPipeSegment(verts, idx, [6.0, 8.65, 0.0], [8.85, 7.65, 0.0], 0.30, 10, 5, 0.22);
  pushPipeSegment(verts, idx, [8.85, 7.65, 0.0], [9.15, 5.65, 0.0], 0.30, 10, 5, 0.22);

  // 6. Cutaway K-1000 Steam Turbine Hall (x = 8.4 .. 12.2 m, y = 4.4 m) & Condenser Unit (y = 1.25 m)!
  //    Front-top quadrant left open so the spinning multi-stage bladed Copper/Steel rotor is fully visible!
  pushCylinderAlongX(verts, idx, 8.45, 12.15, 4.4, 0.0, 1.38, 1.48, 22, Math.PI * 0.56, Math.PI * 2.02, 5, 0.06, false);
  // Turbine pedestals & AC Generator housing on far right (x = 12.6 .. 14.1 m)
  pushBox(verts, idx, 10.3, 2.65, -0.75, 2.0, 0.35, 0.85, 11, 0.0);
  pushCylinderAlongX(verts, idx, 12.45, 14.15, 4.4, 0.0, 1.02, 1.02, 18, 0, Math.PI * 2, 4, 0.0, true);
  // Steam Condenser Box directly beneath turbine with Copper cooling tube bank + feedwater return line!
  pushBox(verts, idx, 10.3, 1.15, 0.0, 1.75, 0.92, 1.05, 1, 0.0);
  for (let cy = 0.65; cy <= 1.65; cy += 0.32) {
    pushCylinderAlongX(verts, idx, 8.50, 12.10, cy, 1.08, 0.09, 0.09, 8, 0, Math.PI * 2, 0, 0.0, true);
  }
  pushPipeSegment(verts, idx, [8.6, 0.95, 0.0], [6.2, 0.95, 0.0], 0.20, 8, 5, 0.0);

  // 7. Reactor Hall Rear Architectural Concrete Columns & Iconic Yellow Overhead Refueling Bridge Crane (y = 10.6 m)!
  pushBox(verts, idx, -8.35, 5.2, -3.45, 0.52, 5.5, 0.65, 11, 0.0);
  pushBox(verts, idx, 8.35, 5.2, -3.45, 0.52, 5.5, 0.65, 11, 0.0);
  pushBox(verts, idx, 0.0, 5.2, -4.65, 8.6, 5.4, 0.28, 11, 0.0);
  // Yellow/Ochre Overhead Gantry Bridge Crane Girder spanning the Central Hall!
  pushBox(verts, idx, 0.0, 10.65, -2.85, 8.85, 0.42, 0.46, 12, 0.0);
  pushBox(verts, idx, -1.8, 11.22, -2.85, 1.05, 0.34, 0.62, 12, 0.0);

  // 8. Append Animated Moving Parts (`partId = 1` Control Rods, `partId = 2` Elena Shield, `partId = 3` Turbine Rotor)!
  appendRbmkControlRods(verts, idx);
  appendRbmkElenaLid(verts, idx, cut);
  appendRbmkTurbineRotor(verts, idx);

  return {
    vertices: new Float32Array(verts),
    indices: new Uint32Array(idx),
    indexCount: idx.length
  };
}

export function buildRbmkSteamFlowLinesMesh() {
  const verts = [];
  const pushSeg = (a, b, col) => {
    verts.push(a[0], a[1], a[2], col[0], col[1], col[2], col[3]);
    verts.push(b[0], b[1], b[2], col[0], col[1], col[2], col[3]);
  };
  const colSteam = [0.95, 0.98, 1.0, 0.58];
  const colWater = [0.22, 0.80, 1.0, 0.52];
  const colFeed = [0.34, 0.94, 0.72, 0.46];

  for (const side of [-1, 1]) {
    const dx = side * 6.0;
    // Boiling steam-water riser flow upward from core to Twin Steam Separator Drums
    pushSeg([side * 2.4, 3.8, 0.0], [side * 4.35, 6.42, 0.0], colSteam);
    pushSeg([side * 4.35, 6.42, 0.0], [dx, 7.35, 0.0], colSteam);
    // Cooled water downcomer flow down through MCPs back into lower core plenum
    pushSeg([dx, 6.1, 0.95], [dx, 1.2, 0.95], colWater);
    pushSeg([dx, 0.95, 0.95], [side * 2.6, 0.65, 0.95], colWater);
  }
  // High-pressure dry steam header -> K-1000 Turbine -> Condenser -> Feedwater return
  pushSeg([-6.0, 9.35, -1.6], [6.0, 9.35, -1.6], colSteam);
  pushSeg([6.0, 8.65, 0.0], [9.0, 7.65, 0.0], colSteam);
  pushSeg([9.0, 7.65, 0.0], [9.25, 5.2, 0.0], colSteam);
  pushSeg([10.3, 3.2, 0.0], [10.3, 1.6, 0.0], colFeed);
  pushSeg([8.6, 0.95, 0.0], [6.2, 0.95, 0.0], colFeed);

  return { vertices: new Float32Array(verts), vertexCount: verts.length / 7 };
}

// ---- Unified Shaders (All 5 Facilities + Cutaway PBR Engineering Hardware + Animated RBMK Assemblies) ----

const NUCLEAR_UNIFORMS_WGSL = /* wgsl */ `
struct NuclearRenderUniforms {
  view_proj: mat4x4<f32>,
  cam_pos_time: vec4<f32>,        // xyz = cam pos, w = time_s
  cam_right_scale: vec4<f32>,     // xyz = camera right, w = particle_radius_m
  cam_up_light: vec4<f32>,        // xyz = camera up, w = light_mode (0=dark, 1=paper)
  geom_info: vec4<f32>,           // x = R0/ringR, y = a/pipeR, z = kappa (or flibe_tm for MSR!), w = core_temp_or_E
  hot_state: vec4<f32>,           // x = hot_target_temp_k (divertor/collimator/freezeplug/fuel), y = power_mw, z = glow_amp, w = facility_mode (0=tok,1=stel,2=acc,3=msr,4=rbmk)
  rbmk_anim: vec4<f32>,           // x = rr_rod_lift_y, y = elena_disp_y, z = elena_tilt_rad, w = turbine_angle_rad
  rbmk_state: vec4<f32>,          // x = rod_insertion_frac, y = graphite_tip_enabled, z = steam_pressure_norm, w = void_frac
  lighting_info: vec4<f32>,       // x = main_lights (1=ON, 0=Lights Out), y = core_light_y, z = sync_glow, w = elem_density_scale
  rbmk_banks: vec4<f32>,          // x = rr_lift_m, y = usp_bottom_rise_m, z = ar_lift_m, w = az5_lift_m
  rbmk_extra: vec4<f32>,          // x = elena_tilt_axis_rad, y = cap_hop_m, z = show_neutrons (0/1), w = flow_density_scale
  // 17 ULG Gate 1-2 derived engineering PBR materials (2 vec4/slot: [albedo_lin.rgb, rough], [f0.rgb, metal])!
  mat_pbr: array<vec4<f32>, 34>,
  // Unified Stage 3 SOL-4 Live GPU Solid Skinning controls: [stress_overlay_01, disp_exag, has_solids_01, 0]
  solid_vis: vec4<f32>,
};
`;

const BACKDROP_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${NUCLEAR_UNIFORMS_WGSL}
@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex fn vs_backdrop(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.9999, 1.0);
  out.uv = p[vid] * 0.5 + vec2<f32>(0.5);
  return out;
}
@fragment fn fs_backdrop(in: VsOut) -> @location(0) vec4<f32> {
  let y = clamp(in.uv.y, 0.0, 1.0);
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let dark_bot = ulg_srgb_to_linear(vec3<f32>(0.022, 0.040, 0.070));
  let dark_top = ulg_srgb_to_linear(vec3<f32>(0.064, 0.110, 0.172));
  let paper_bot = ulg_srgb_to_linear(vec3<f32>(0.86, 0.84, 0.79));
  let paper_top = ulg_srgb_to_linear(vec3<f32>(0.95, 0.935, 0.90));
  let lit_col = mix(mix(dark_bot, dark_top, smoothstep(0.05, 0.95, y)), mix(paper_bot, paper_top, smoothstep(0.05, 0.95, y)), clamp(u.cam_up_light.w, 0.0, 1.0));
  let lights_out_col = vec3<f32>(0.0012, 0.0020, 0.0038) * (0.6 + 0.4 * y);
  let col = mix(lights_out_col, lit_col, main_l);
  return vec4<f32>(col, 1.0);
}
`;

const HARDWARE_PBR_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${NUCLEAR_UNIFORMS_WGSL}

struct SolidCellState {
  s0: vec4<f32>, // x = temp_k, y = melt_h, z = damage_01, w = oxide_f
  s1: vec4<f32>, // x = regime (0=solid, 1=melted, 2=fractured), y = vm_mpa, z = hoop_mpa, w = strain_norm
};

struct SolidFeaNode {
  rest_m: vec4<f32>,
  disp_t: vec4<f32>,
  h_mat: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(1) @binding(0) var<storage, read> vert_cell_idx: array<u32>;
@group(1) @binding(1) var<storage, read> solid_states: array<SolidCellState>;
@group(1) @binding(2) var<storage, read> solid_tet_idx: array<vec4<u32>>;
@group(1) @binding(3) var<storage, read> solid_nodes: array<SolidFeaNode>;

struct VsIn { @location(0) pos: vec3<f32>, @location(1) nrm: vec3<f32>, @location(2) mat_heat: vec2<f32> };
struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_nrm: vec3<f32>,
  @location(2) mat_heat: vec2<f32>,
  @location(3) solid_meta: vec4<f32>, // x = temp_k, y = strain_norm (sigma_vM / sigma_y), z = damage_01, w = regime_f32
};

fn solid_vm_heatmap(t_in: f32) -> vec3<f32> {
  let t = clamp(t_in, 0.0, 1.0);
  let c0 = vec3<f32>(0.04, 0.30, 0.88);
  let c1 = vec3<f32>(0.05, 0.82, 0.60);
  let c2 = vec3<f32>(0.96, 0.82, 0.08);
  let c3 = vec3<f32>(1.38, 0.14, 0.04);
  if (t < 0.33) { return mix(c0, c1, t / 0.33); }
  if (t < 0.67) { return mix(c1, c2, (t - 0.33) / 0.34); }
  return mix(c2, c3, (t - 0.67) / 0.33);
}

@vertex fn vs_vessel(in: VsIn, @builtin(vertex_index) vid: u32) -> VsOut {
  let raw_tag = i32(round(in.mat_heat.x));
  let part_id = raw_tag / 16;
  let tag = raw_tag - part_id * 16;

  var pos = in.pos;
  var nrm = normalize(in.nrm);
  var s_meta = vec4<f32>(300.0, 0.0, 0.0, 0.0);

  if (u.solid_vis.z > 0.5 && part_id == 0 && tag != 11) {
    let fmode_v = i32(round(u.hot_state.w));
    let is_floor_v = (tag == 1) && (
      (fmode_v == 4 && pos.y < -0.05) ||
      (fmode_v == 3 && pos.y < -6.54) ||
      (fmode_v != 3 && fmode_v != 4 && pos.y < -2.05)
    );
    if (!is_floor_v) {
      let n_idx = max(1u, arrayLength(&vert_cell_idx));
      let n_st = max(1u, arrayLength(&solid_states));
      let cid_raw = vert_cell_idx[min(vid, n_idx - 1u)];
      if (cid_raw < n_st) {
        let cs = solid_states[cid_raw];
        s_meta = vec4<f32>(cs.s0.x, cs.s1.w, cs.s0.z, cs.s1.x);
        // Apply LIVE 3D tetrahedral continuum vertex displacement ALWAYS (even when Stress X-Ray is OFF!)
        // 1.0x physical scale when X-Ray OFF, amplified by u.solid_vis.y when X-Ray ON!
        let n_ti = max(1u, arrayLength(&solid_tet_idx));
        let n_nd = max(1u, arrayLength(&solid_nodes));
        let ti = solid_tet_idx[min(cid_raw, n_ti - 1u)];
        let d_avg = 0.25 * (
          solid_nodes[min(ti.x, n_nd - 1u)].disp_t.xyz +
          solid_nodes[min(ti.y, n_nd - 1u)].disp_t.xyz +
          solid_nodes[min(ti.z, n_nd - 1u)].disp_t.xyz +
          solid_nodes[min(ti.w, n_nd - 1u)].disp_t.xyz
        );
        let d_scale = select(1.0, max(1.0, u.solid_vis.y), u.solid_vis.x > 0.5);
        let d_len = length(d_avg);
        if (d_len > 1e-7) {
          pos = pos + (d_avg / d_len) * min(0.35, d_len * d_scale);
        }
      }
    }
  }

  if (part_id == 1) {
    // 8 Manual Control Rods (RR) — top-entry driven at finite servo speed!
    pos.y = pos.y + u.rbmk_banks.x;
  } else if (part_id == 4) {
    // 4 Shortened Bottom-Entry Absorbers (USP) — rise UPWARD from core floor to damp bottom peaking!
    pos.y = pos.y + u.rbmk_banks.y;
  } else if (part_id == 5) {
    // 4 Automatic Local Regulators (LAC-LAR / AR) — independent PID servo motion!
    pos.y = pos.y + u.rbmk_banks.z;
  } else if (part_id == 6) {
    // 5 Emergency Protection Rods (AZ-5) — drop from parked top position on scram!
    pos.y = pos.y + u.rbmk_banks.w;
  } else if (part_id == 2 || part_id == 7) {
    // Upper Biological Shield ("Elena" / Scheme E, partId=2) + 350 kg Fuel-Channel Caps (partId=7)!
    // Deterministic per-channel pressure lift proportional to live GPU radial pressure profile (ZERO sin(time) oscillator!),
    // then launches & tilts together with Elena via real Newton-Euler rigid-body integration!
    var local_hop = 0.0;
    if (part_id == 7 && u.rbmk_extra.y > 0.004) {
      let r2_core = dot(pos.xz, pos.xz);
      let radial_press = clamp(1.0 - r2_core / 22.0, 0.12, 1.0);
      local_hop = u.rbmk_extra.y * radial_press;
    }
    let pivot = vec3<f32>(0.0, 5.42, 0.0);
    let p0 = pos + vec3<f32>(0.0, local_hop, 0.0) - pivot;
    let axis_a = u.rbmk_extra.x;
    let ca = cos(axis_a);
    let sa = sin(axis_a);
    // Rotate into torque-axis frame, apply real Newton-Euler tilt, rotate back
    let px = p0.x * ca + p0.z * sa;
    let pz = -p0.x * sa + p0.z * ca;
    let tilt = u.rbmk_anim.z;
    let ct = cos(tilt);
    let st = sin(tilt);
    let rx = px * ct - p0.y * st;
    let ry = px * st + p0.y * ct;
    pos = vec3<f32>(rx * ca - pz * sa, ry, rx * sa + pz * ca) + pivot + vec3<f32>(0.0, u.rbmk_anim.y, 0.0);
    let nx0 = nrm.x * ca + nrm.z * sa;
    let nz0 = -nrm.x * sa + nrm.z * ca;
    let rnx = nx0 * ct - nrm.y * st;
    let rny = nx0 * st + nrm.y * ct;
    nrm = vec3<f32>(rnx * ca - nz0 * sa, rny, rnx * sa + nz0 * ca);
  } else if (part_id == 3) {
    // K-1000 High-Pressure Steam Turbine Rotor spinning around X axis under real rotational inertia!
    let pivot = vec3<f32>(10.2, 4.4, 0.0);
    let p = pos - pivot;
    let ang = u.rbmk_anim.w;
    let c = cos(ang);
    let s = sin(ang);
    pos = vec3<f32>(p.x, p.y * c - p.z * s, p.y * s + p.z * c) + pivot;
    nrm = vec3<f32>(nrm.x, nrm.y * c - nrm.z * s, nrm.y * s + nrm.z * c);
  }

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(pos, 1.0);
  out.world_pos = pos;
  out.world_nrm = normalize(nrm);
  out.mat_heat = vec2<f32>(f32(tag), in.mat_heat.y);
  out.solid_meta = s_meta;
  return out;
}

@fragment fn fs_vessel(in: VsOut) -> @location(0) vec4<f32> {
  let N = normalize(in.world_nrm);
  let V = normalize(u.cam_pos_time.xyz - in.world_pos);
  let N_eff = select(-N, N, dot(N, V) >= 0.0);
  let tag = i32(round(in.mat_heat.x));
  let heat_mask = clamp(in.mat_heat.y, 0.0, 1.0);
  let fmode = i32(round(u.hot_state.w));

  let is_floor_frag = (tag == 1) && (
    (fmode == 4 && in.world_pos.y < -0.05) ||
    (fmode == 3 && in.world_pos.y < -6.54) ||
    (fmode != 3 && fmode != 4 && in.world_pos.y < -2.05)
  );
  // Real in-place physical melting / cohesive fracture ablation: discard solid wall patch wherever
  // the underlying live GPU solid cell has transitioned to melted liquid (regime 1) or fractured shard (regime 2)!
  if (u.solid_vis.z > 0.5 && in.solid_meta.w > 0.85 && tag != 11 && !is_floor_frag) {
    discard;
  }

  // Strictly consume ULG Gate 1-2 derived PBR palette (u.mat_pbr[tag*2 .. tag*2+1]) — ZERO hardcoded material colors!
  let m_idx = min(13u, u32(max(0, tag)));
  let p_alb = u.mat_pbr[m_idx * 2u];
  let p_f0  = u.mat_pbr[m_idx * 2u + 1u];
  var albedo = p_alb.xyz;
  var roughness = clamp(p_alb.w, 0.08, 0.96);
  var f0 = p_f0.xyz;
  var metallic = clamp(p_f0.w, 0.0, 0.98);
  var emission = vec3<f32>(0.0);

  if (tag == 1) {
    // Cryostat Austenitic Stainless Steel (Fe70Cr19Ni11) & Magnetite Reactor Hall Floor (slot 15: Fe3O4 + slot 13 ring accent!)
    let r_cyl = length(in.world_pos.xz);
    let ring = smoothstep(0.93, 0.985, abs(sin(r_cyl * 1.9)));
    let is_floor = (fmode == 4 && in.world_pos.y < -0.05)
      || (fmode == 3 && in.world_pos.y < -6.54)
      || (fmode != 3 && fmode != 4 && in.world_pos.y < -2.05);
    if (is_floor) {
      let floor_alb = u.mat_pbr[30].xyz;
      let floor_f0 = u.mat_pbr[31].xyz;
      albedo = mix(floor_alb * 0.45, u.mat_pbr[26].xyz * 0.40, ring * 0.42);
      f0 = floor_f0 * 0.25;
      roughness = 0.78;
      metallic = 0.12;
    }
  } else if (tag == 2) {
    // Beryllium First-Wall / Blanket tiles (Gate 1 Be)
    let tile_grid = abs(sin(in.world_pos.y * 5.0)) * abs(sin(atan2(in.world_pos.z, in.world_pos.x) * 18.0));
    albedo = albedo * (0.86 + 0.14 * smoothstep(0.05, 0.22, tile_grid));
    let wall_t = 380.0 + heat_mask * min(920.0, u.hot_state.y * 1.1);
    emission = ulg_thermal_emission_lin(wall_t, 0.0) * 0.35;
  } else if (tag == 3) {
    // Hot Target (W Divertor/Collimator, UO2 RBMK Fuel Tubes, or FLiBe Freeze Plug!)
    if (fmode == 3) {
      // MSR Freeze Plug: crystalline ULG FLiBe (slot 16) below derived T_m -> honest Planck emission above T_m (zero fake offset)!
      let flibe_tm = max(650.0, u.geom_info.z);
      let melted = smoothstep(flibe_tm - 17.0, flibe_tm + 13.0, u.hot_state.x);
      albedo = mix(u.mat_pbr[32].xyz, albedo, melted);
      f0 = mix(u.mat_pbr[33].xyz, f0, melted);
      emission = mix(u.mat_pbr[32].xyz * 0.24, ulg_thermal_emission_lin(u.hot_state.x, 0.0) * 1.9, melted);
    } else if (fmode == 4) {
      // RBMK-1000 Uranium Dioxide (UO2) Fuel Pressure Tubes: honest live Planck glow directly from fuelTempK!
      let t_hot = mix(520.0, u.hot_state.x, heat_mask);
      emission = ulg_thermal_emission_lin(t_hot, 0.0) * 1.55;
    } else {
      let t_hot = mix(420.0, u.hot_state.x, heat_mask);
      emission = ulg_thermal_emission_lin(t_hot, 0.0) * 1.85;
    }
  } else if (tag == 5) {
    // Niobium RF Cavities / Hastelloy-N Vessel / RBMK Stainless Steam Drums
    if (fmode == 3) {
      emission = ulg_thermal_emission_lin(u.geom_info.w * 0.85, 0.0) * heat_mask * 0.45;
    }
  } else if (tag == 6) {
    // Nuclear Graphite (C) Moderator Core Matrix + honest live Planck glow directly from graphiteTempK
    emission = ulg_thermal_emission_lin(u.geom_info.w, 0.0) * heat_mask * 0.80;
  } else if (tag == 7) {
    // RBMK Control Rod Lower Tip: 1986 Zircaloy-Clad Graphite Displacer (slot 7) vs Post-1986 B4C Retrofit (slot 8)!
    let is_graph_tip = step(0.5, u.rbmk_state.y);
    let b4c_alb = u.mat_pbr[16].xyz;
    let b4c_f0  = u.mat_pbr[17].xyz;
    albedo = mix(b4c_alb, albedo, is_graph_tip);
    f0 = mix(b4c_f0, f0, is_graph_tip);
    metallic = mix(u.mat_pbr[17].w, metallic, is_graph_tip);
    roughness = mix(u.mat_pbr[16].w, roughness, is_graph_tip);
    emission = u.mat_pbr[14].xyz * 0.14 * is_graph_tip;
  } else if (tag == 9) {
    // Hematite Iron-Oxide (Fe2O3) Control Rod Top Servo Drive Cap
    emission = albedo * 0.35 * heat_mask;
  } else if (tag == 10) {
    // Upper Biological Shield ("Elena" / Scheme E) Checkerboard SerpentiniteSteel (slot 10) & Stainless Steel (slot 1)
    let chk = step(0.0, sin(in.world_pos.x * 5.2) * sin(in.world_pos.z * 5.2));
    albedo = mix(u.mat_pbr[2].xyz * 0.55, albedo, chk);
    f0 = mix(u.mat_pbr[3].xyz * 0.72, f0, chk);
  } else if (tag == 11) {
    // Reinforced Silicate Concrete Vault seam relief
    let seam = smoothstep(0.92, 0.99, abs(sin(in.world_pos.y * 3.4)));
    albedo = albedo * (1.0 - seam * 0.28);
  } else if (tag == 13) {
    // Cutaway Twin Steam Separator Drum Interior: Gate 2 Liquid H2O (slot 13) / Mie Steam (slot 14)!
    let level_y = 7.25 - clamp(u.rbmk_state.w, 0.0, 0.8) * 0.55;
    let is_steam = smoothstep(level_y - 0.14, level_y + 0.14, in.world_pos.y);
    albedo = mix(u.mat_pbr[26].xyz, u.mat_pbr[28].xyz, is_steam);
    f0 = mix(u.mat_pbr[27].xyz, u.mat_pbr[29].xyz, is_steam);
    roughness = mix(u.mat_pbr[26].w, u.mat_pbr[28].w, is_steam);
    let p_glow = clamp(u.rbmk_state.z, 0.15, 1.8);
    emission = mix(u.mat_pbr[26].xyz * 0.35, u.mat_pbr[28].xyz * 0.55 * p_glow, is_steam);
  }

  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let hall_scale = mix(0.016, 1.0, main_l);
  let rad_boost = mix(2.25, 1.0, main_l);

  let sky_zen = mix(vec3<f32>(0.22, 0.30, 0.40), vec3<f32>(0.92, 0.90, 0.86), light_mode) * hall_scale;
  let sky_hor = mix(vec3<f32>(0.11, 0.15, 0.22), vec3<f32>(0.78, 0.76, 0.72), light_mode) * hall_scale;
  let ground = mix(vec3<f32>(0.04, 0.05, 0.07), vec3<f32>(0.42, 0.40, 0.37), light_mode) * hall_scale;

  let L1 = normalize(vec3<f32>(0.55, 0.78, 0.42));
  let L2 = normalize(vec3<f32>(-0.68, 0.35, -0.58));
  let rad1 = mix(vec3<f32>(2.4, 2.35, 2.25), vec3<f32>(2.1, 2.05, 1.98), light_mode) * hall_scale;
  let rad2 = mix(vec3<f32>(0.75, 1.05, 1.45), vec3<f32>(0.65, 0.72, 0.85), light_mode) * hall_scale;

  var col = ulg_pbr_env_hemi(N_eff, V, albedo, f0, metallic, roughness, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N_eff, V, L1, albedo, f0, metallic, roughness, rad1);
  col = col + ulg_pbr_direct(N_eff, V, L2, albedo, f0, metallic, roughness, rad2);

  // Live Core Radiative Illumination (toroidal ring for Tokamak/Stellarator/Accelerator, core pit for MSR & RBMK!)
  // When Main Lights are turned OFF (main_l = 0), this live physics-driven emission illuminates the dark chamber directly!
  let glow_amp = u.hot_state.z * rad_boost;
  if (fmode == 3) {
    // Thorium MSR: tracks live molten FLiBe centroid vertically from upper core (+0.4 m) down to Dump Tank (-5.3 m)!
    let to_core = vec3<f32>(0.0, u.lighting_info.y, 0.0) - in.world_pos;
    let d_c = max(0.45, length(to_core));
    let msr_tint = vec3<f32>(1.55, 0.64, 0.20);
    col = col + ulg_pbr_direct(N_eff, V, to_core / d_c, albedo, f0, metallic, roughness, msr_tint * (glow_amp * 2.3 / (1.0 + d_c * d_c * 0.14)));
  } else if (fmode == 4) {
    // Chernobyl RBMK: Cherenkov electric-cyan water glow at nominal power -> fierce nuclear-furnace orange on excursion!
    let to_core = vec3<f32>(0.0, 2.5, 0.0) - in.world_pos;
    let d_c = max(0.55, length(to_core));
    let hot_blend = smoothstep(980.0, 1950.0, u.hot_state.x);
    let rbmk_tint = mix(vec3<f32>(0.32, 0.86, 1.55), vec3<f32>(2.15, 0.72, 0.18), hot_blend);
    col = col + ulg_pbr_direct(N_eff, V, to_core / d_c, albedo, f0, metallic, roughness, rbmk_tint * (glow_amp * 2.6 / (1.0 + d_c * d_c * 0.11)));
  } else {
    let R_p = max(0.2, length(in.world_pos.xz));
    let ring_pt = vec3<f32>(in.world_pos.x * (u.geom_info.x / R_p), 0.0, in.world_pos.z * (u.geom_info.x / R_p));
    let to_ring = ring_pt - in.world_pos;
    let d_r = max(0.35, length(to_ring));
    let acc_tint = mix(vec3<f32>(0.45, 0.90, 1.55), vec3<f32>(1.95, 1.25, 0.28), clamp(u.lighting_info.z, 0.0, 1.0));
    let plasma_tint = select(
      mix(vec3<f32>(1.25, 0.34, 1.05), vec3<f32>(0.58, 0.86, 1.65), smoothstep(4.0, 22.0, u.geom_info.w)),
      mix(vec3<f32>(0.24, 1.15, 0.98), vec3<f32>(0.52, 0.82, 1.65), smoothstep(4.0, 18.0, u.geom_info.w)),
      fmode == 1
    );
    let ring_tint = select(plasma_tint, acc_tint, fmode == 2);
    col = col + ulg_pbr_direct(N_eff, V, to_ring / d_r, albedo, f0, metallic, roughness, ring_tint * (glow_amp * 2.4 / (1.0 + d_r * d_r * 0.22)));
  }

  // Unified Stage 3 Live Per-Cell Thermal Planck Glow & Conformed Inline Von Mises Stress X-Ray!
  // Renders stress directly on the ACTUAL 3D machine geometry (zero floating disconnected cylinders!).
  if (u.solid_vis.z > 0.5 && tag != 11 && !is_floor_frag) {
    let cell_t = in.solid_meta.x;
    if (cell_t > 920.0) {
      let em_ramp = smoothstep(920.0, 1280.0, cell_t);
      emission = max(emission, ulg_thermal_emission_lin(cell_t, 0.0) * (0.25 + 0.95 * em_ramp));
    }
    let s_gain = clamp(u.solid_vis.x, 0.0, 1.0);
    if (s_gain > 0.01) {
      let strain_n = clamp(in.solid_meta.y, 0.0, 1.5);
      let st_col = solid_vm_heatmap(strain_n * 0.85);
      albedo = mix(albedo, st_col, 0.72 * s_gain);
      emission = emission + st_col * (0.24 + 0.52 * clamp(strain_n, 0.0, 1.0)) * s_gain;
    }
  }

  col = col + emission * mix(1.32, 1.0, main_l);
  return vec4<f32>(col, 1.0);
}
`;

const FIELD_LINES_WGSL = /* wgsl */ `
${NUCLEAR_UNIFORMS_WGSL}
@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
struct VsIn { @location(0) pos: vec3<f32>, @location(1) col: vec4<f32> };
struct VsOut { @builtin(position) clip_pos: vec4<f32>, @location(0) col: vec4<f32> };
@vertex fn vs_line(in: VsIn) -> VsOut {
  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(in.pos, 1.0);
  out.col = in.col;
  return out;
}
@fragment fn fs_line(in: VsOut) -> @location(0) vec4<f32> {
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);
  let c = mix(in.col.rgb, in.col.rgb * 0.45, light_mode);
  return vec4<f32>(c, in.col.a);
}
`;

const PARTICLES_HDR_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${NUCLEAR_UNIFORMS_WGSL}

struct UnifiedParticle {
  pos_e: vec4<f32>,
  vel_sp: vec4<f32>,
  meta_orb: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> particles: array<UnifiedParticle>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_part(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let pt = particles[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let sp = pt.vel_sp.w;
  let fmode = i32(round(u.hot_state.w));
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let base_r = u.cam_right_scale.w;

  var rad = base_r;
  var col = vec3<f32>(0.65, 0.85, 1.45);
  var alpha = select(0.055, 0.18, light_mode > 0.5);

  if (fmode == 2) {
    // Circular Particle Accelerator: CW cyan, CCW magenta, Synchrotron gold cones, IP detector jets!
    let e_val = pt.pos_e.w;
    let lost = pt.meta_orb.w;
    if (sp < 0.5) {
      col = vec3<f32>(0.32, 0.92, 1.85); // CW beam cyan-white
      rad = base_r * 0.95;
      alpha = select(0.085, 0.24, light_mode > 0.5);
    } else if (sp < 1.5) {
      col = vec3<f32>(1.75, 0.34, 1.15); // CCW beam magenta-rose
      rad = base_r * 0.95;
      alpha = select(0.085, 0.24, light_mode > 0.5);
    } else if (sp < 2.5) {
      col = vec3<f32>(2.35, 1.48, 0.26); // Synchrotron radiation tangential photon fan!
      rad = base_r * 1.95;
      alpha = select(0.42, 0.56, light_mode > 0.5) * clamp(e_val, 0.0, 1.0);
    } else {
      col = vec3<f32>(1.85, 1.65, 0.72); // IP1 / IP2 Colliding-beam dijet shower!
      rad = base_r * 1.38;
      alpha = select(0.32, 0.46, light_mode > 0.5) * clamp(e_val, 0.0, 1.0);
    }
    if (lost > 0.5) {
      col = vec3<f32>(2.1, 0.42, 0.12); // Beam loss / collimator impact spark!
      alpha = select(0.22, 0.36, light_mode > 0.5);
    }
  } else if (fmode == 3) {
    // Thorium Molten Salt Reactor: Planck-glowing FLiBe salt, Th blanket, Cherenkov neutrons, Xe bubbles!
    let temp_k = pt.pos_e.w;
    let drained = pt.meta_orb.z;
    let frozen = pt.meta_orb.w;
    if (sp < 0.5) {
      // Primary FLiBe fuel salt: honest Planck blackbody emission at true temp_k (zero fake +340 K offset!)
      let hot_glow = ulg_thermal_emission_lin(temp_k, 0.0) * 2.4 + vec3<f32>(0.42, 0.14, 0.03) * smoothstep(730.0, 960.0, temp_k);
      let solid_salt = vec3<f32>(0.22, 0.58, 0.62);
      let liq_t = smoothstep(715.0, 760.0, temp_k);
      col = mix(solid_salt, hot_glow, liq_t);
      rad = base_r * 1.15;
      alpha = select(0.095, 0.24, light_mode > 0.5);
    } else if (sp < 1.5) {
      // Annular Thorium-232 Fertile Blanket Salt
      col = vec3<f32>(1.10, 0.52, 0.16);
      rad = base_r * 1.05;
      alpha = select(0.052, 0.15, light_mode > 0.5);
    } else if (sp < 2.5) {
      // Core Thermal Neutron / Cherenkov Blue-Violet Glow (vanishes automatically when drained!)
      let flux_vis = clamp(temp_k / 1000.0, 0.0, 1.5);
      col = vec3<f32>(0.34, 0.72, 2.05);
      rad = base_r * 1.35;
      alpha = select(0.24, 0.36, light_mode > 0.5) * flux_vis * (1.0 - drained);
    } else {
      // Online Helium-sparged Xe-135 off-gas bubbles
      col = vec3<f32>(0.34, 1.38, 1.15);
      rad = base_r * 0.78;
      alpha = select(0.11, 0.22, light_mode > 0.5) * (1.0 - drained);
    }
  } else {
    // Tokamak (fmode=0) & Stellarator (fmode=1) Burning Plasma PIC!
    let psi = clamp(pt.meta_orb.x, 0.0, 1.5);
    let bounces = pt.meta_orb.z;
    let hit = pt.meta_orb.w;
    let e_kev = pt.pos_e.w;
    rad = select(select(base_r * 1.0, base_r * 1.55, sp > 0.5 && sp < 1.5), base_r * 1.45, sp >= 1.5);
    let edge_balmer = select(vec3<f32>(1.15, 0.16, 0.55), vec3<f32>(0.22, 0.98, 0.80), fmode == 1);
    let mid_col = select(vec3<f32>(0.68, 0.30, 1.30), vec3<f32>(0.28, 0.72, 1.55), fmode == 1);
    let hot_core = vec3<f32>(0.55, 0.95, 1.65);
    let core_t = smoothstep(0.0, 1.0, clamp(e_kev / 18.0, 0.0, 1.0));
    col = mix(mid_col, hot_core, core_t * (1.0 - smoothstep(0.25, 0.95, psi)));
    col = mix(col, edge_balmer, smoothstep(0.58, 1.05, psi));
    if (bounces >= 1.0 && sp < 0.5) { col = mix(col, vec3<f32>(1.05, 0.42, 1.45), 0.32); }
    if (sp > 0.5 && sp < 1.5) { col = vec3<f32>(1.85, 1.15, 0.25); }
    else if (sp >= 1.5) { col = vec3<f32>(0.28, 1.55, 0.48); }
    if (hit > 0.5) { col = vec3<f32>(1.95, 0.42, 0.12); }
    let base_a = select(0.048, 0.088, fmode == 1);
    alpha = select(select(base_a, 0.24, sp > 0.5), select(0.18, 0.36, sp > 0.5), light_mode > 0.5);
  }

  let world_pos = pt.pos_e.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);
  let out_rgb = mix(col, col * 0.68, light_mode);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(out_rgb, alpha);
  return out;
}

@fragment fn fs_part(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.002) { discard; }
  let g = exp(-r2 * 3.4);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`;

// Zero-Copy LIVE 3D RBMK Spatial Core Volumetric Field (`12x12x12` 2-group neutron diffusion + boiling + Zr rupture)!
// Reads `spatialCore.getResidentCellsBuffer()` + `getResidentCellInfoBuffer()` directly on GPU!
const RBMK_3D_CORE_CELLS_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${NUCLEAR_UNIFORMS_WGSL}

struct CoreCell {
  neut: vec4<f32>, // x=phi1, y=phi2, z=prec, w=xe
  th: vec4<f32>,   // x=fuelTempK, y=voidFrac, z=pressureMPa, w=ruptureFrac
};

struct CoreInfo {
  meta_v: vec4<f32>, // x=kind, y=wx, z=wz, w=loopSide
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> cells: array<CoreCell>;
@group(0) @binding(2) var<storage, read> cell_info: array<CoreInfo>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_rbmk_core(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let info = cell_info[iid].meta_v;
  let kind = i32(round(info.x));

  var rad = 0.0;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  let iy = iid / 144u;
  let world_c = vec3<f32>(info.y, 0.25 + (f32(iy) + 0.5) * (4.70 / 12.0), info.z);

  if (kind == 1) {
    let c = cells[iid];
    let phi2 = clamp(c.neut.y, 0.0, 12.0);
    let t_fuel = c.th.x;
    let void_f = clamp(c.th.y, 0.0, 1.0);
    let rupt = clamp(c.th.w, 0.0, 1.0);
    let main_l = clamp(u.lighting_info.x, 0.0, 1.0);

    // Exact Frank-Tamm Cherenkov emission scales with liquid water density squared (vanishes to 0 at 100% steam void!)
    // + honest Planck thermal emission at true local fuelTempK (zero fake +180 K offset!)
    let liq_f = 1.0 - void_f;
    let cherenkov = vec3<f32>(0.10, 0.58, 1.45) * min(2.2, phi2 * 0.85) * (liq_f * liq_f);
    let planck = ulg_thermal_emission_lin(max(300.0, t_fuel), 0.0) * 1.45;
    let rupt_flash = vec3<f32>(2.8, 1.5, 0.45) * rupt;
    col = (cherenkov + planck + rupt_flash) * mix(1.45, 0.92, main_l);
    let intensity = clamp(phi2 * 0.14 + smoothstep(820.0, 2200.0, t_fuel) * 0.35 + rupt * 0.55, 0.0, 0.65);
    alpha = intensity * 0.14;
    rad = 0.24 + 0.12 * min(1.0, phi2 * 0.35 + rupt);
  }

  let world_pos = world_c
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_rbmk_core(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  let g = exp(-r2 * 3.1) * (1.0 - r2);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`;

// Zero-Copy LIVE Full-Plant Two-Phase Coolant/Steam-Drum/Turbine Loop + 3D Transport Neutrons Shader!
const RBMK_PLANT_FLOW_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${NUCLEAR_UNIFORMS_WGSL}

struct FlowPart {
  pos_t: vec4<f32>,  // xyz = pos, w = tempK / neutron energy
  vel_sp: vec4<f32>, // xyz = vel, w = species (0=H2O fluid/steam, 1=3D neutron)
  state: vec4<f32>,  // x = stage/thermal, y = steamQual/life, z = side/flash, w = seed
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> flow_parts: array<FlowPart>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_rbmk_flow(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let pt = flow_parts[iid];
  let sp = i32(round(pt.vel_sp.w));
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let dens = clamp(u.rbmk_extra.w, 0.30, 1.15);

  var rad = 0.0;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 0.0;

  if (sp == 0) {
    // Full-Plant Two-Phase Water -> Boiling Bubbles -> Steam Separator Drums -> Spinning Turbine!
    let stage = i32(round(pt.state.x));
    let qual = clamp(pt.state.y, 0.0, 1.0);
    let temp_k = pt.pos_t.w;
    if (stage == 5) {
      // Catastrophic ruptured-channel steam & glowing core ash plume blasting upward into hall!
      rad = 0.34;
      let ember = ulg_thermal_emission_lin(max(650.0, temp_k + 320.0), 0.0) * 1.4;
      col = mix(vec3<f32>(0.85, 0.90, 0.98), vec3<f32>(0.48, 0.54, 0.62), paper) + ember;
      alpha = 0.32 * dens;
      style = 1.0;
    } else if (qual > 0.42) {
      // Pressurized Steam (white in daylight / Cherenkov-or-furnace underlit in Lights-Out!)
      rad = select(0.18, 0.24, stage == 2 || stage == 4);
      let day_st = mix(vec3<f32>(0.88, 0.95, 1.04), vec3<f32>(0.50, 0.60, 0.72), paper);
      let hot_c = smoothstep(980.0, 1850.0, u.hot_state.x);
      let night_st = mix(vec3<f32>(0.30, 0.80, 1.35), vec3<f32>(1.85, 0.75, 0.24), hot_c);
      col = mix(night_st, day_st, main_l);
      alpha = 0.24 * dens;
      style = 1.0;
    } else {
      // Subcooled & Nucleate-Boiling Liquid H2O (deep cobalt -> bright sparkling boiling cyan!)
      rad = select(0.115, 0.145, stage == 2);
      let h2o_c = mix(vec3<f32>(0.06, 0.44, 0.98), vec3<f32>(0.38, 0.92, 1.28), qual * 2.2);
      col = mix(h2o_c * 1.35, mix(h2o_c, h2o_c * 0.74, paper), main_l);
      alpha = 0.42 * dens;
      style = 0.0;
    }
  } else if (u.rbmk_extra.z > 0.5) {
    // Live 3D Transport Neutrons (Fast 2 MeV Golden-Yellow -> Moderated Thermal Electric-Cyan!)
    let is_therm = pt.state.x > 0.5;
    let flash = clamp(pt.state.z, 0.0, 1.0);
    rad = select(0.062, 0.052, is_therm) + flash * 0.035;
    let fast_c = vec3<f32>(2.45, 1.75, 0.28);
    let therm_c = vec3<f32>(0.18, 1.35, 2.35);
    col = mix(fast_c, therm_c, select(0.0, 1.0, is_therm)) + vec3<f32>(2.2, 1.1, 0.4) * flash;
    alpha = 0.56 * dens;
    style = 1.0;
  }

  let world_pos = pt.pos_t.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  out.style = style;
  return out;
}

@fragment fn fs_rbmk_flow(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  var col = in.color_hdr.rgb;
  var a = in.color_hdr.a;
  if (in.style > 0.5) {
    let g = exp(-r2 * 2.9) * (1.0 - r2);
    a = a * g;
  } else {
    let nz = sqrt(max(0.0, 1.0 - r2));
    let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
    let diff = max(0.32, dot(n, normalize(vec3<f32>(0.45, 0.72, 0.55))));
    col = col * diff;
    a = a * (1.0 - smoothstep(0.65, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`;

// Zero-Copy LIVE ULG Material Dynamics WCSPH Water + Boiling Steam Plumes + Pugh Shards Shader!
// Consumes `dynamicsSession.getResidentWorldParticlesBuffer()`, `getResidentLocalParticlesBuffer()`,
// and `getResidentMaterialLutBuffer()` directly (3 read-only storage buffers <= 8!).
const RBMK_DYNAMICS_PARTICLES_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${NUCLEAR_UNIFORMS_WGSL}

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>, // x = tempK, y = meltFrac, z = damage, w = regime (0=rigid, 1=liquid, 2=shard, 3=vapor)
};

struct LocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,  // z = mat_idx
};

struct MaterialRow {
  mech: vec4<f32>,
  thermo: vec4<f32>,
  phase: vec4<f32>,
  albedo: vec4<f32>,
  optics: vec4<f32>,
  surf: vec4<f32>,
  em_shock: vec4<f32>,
  plast_eos: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> materials: array<MaterialRow>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_rbmk_dyn(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let wp = world_parts[iid];
  let lp = local_parts[iid];
  let n_mats = max(1u, arrayLength(&materials));
  let mat_i = min(n_mats - 1u, u32(max(0.0, round(lp.pmeta.z))));
  let mat = materials[mat_i];
  let regime = i32(round(wp.thermo.w));
  let temp_k = wp.thermo.x;
  let melt_f = wp.thermo.y;
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let hot_core_t = smoothstep(980.0, 1950.0, u.hot_state.x);

  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];

  var rad = 0.0;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 0.0;

  if (regime == 1) {
    // WCSPH Boiling Coolant Water (H2O liquid -> vivid Cherenkov electric-cyan glow in Lights-Out mode!)
    rad = max(0.18, wp.pos_r.w * 1.48);
    let boil_t = clamp((melt_f - 1.1) / 0.85, 0.0, 1.0);
    let cool_h2o = vec3<f32>(0.08, 0.44, 0.96);
    let hot_h2o = vec3<f32>(0.36, 0.92, 1.25);
    col = mix(cool_h2o, hot_h2o, boil_t);
    col = mix(col * 1.45 + vec3<f32>(0.08, 0.45, 1.15), mix(col, col * 0.72, light_mode), main_l);
    alpha = select(0.46, 0.54, light_mode > 0.5);
    style = 0.0; // Crisp fluid droplet sphere shading
  } else if (regime == 3) {
    // WCSPH Rising Steam Plumes (under-lit by live Cherenkov cyan or nuclear-furnace orange in Lights-Out mode!)
    rad = max(0.32, wp.pos_r.w * 2.55);
    let superheat = smoothstep(550.0, 1450.0, temp_k);
    let dark_steam = mix(vec3<f32>(0.88, 0.95, 1.04), vec3<f32>(1.35, 0.88, 0.55), superheat);
    let paper_steam = mix(vec3<f32>(0.50, 0.62, 0.74), vec3<f32>(0.82, 0.42, 0.22), superheat);
    let lit_steam = mix(dark_steam, paper_steam, light_mode);
    let dark_room_steam = mix(vec3<f32>(0.24, 0.78, 1.28), vec3<f32>(1.85, 0.76, 0.28), max(superheat, hot_core_t));
    col = mix(dark_room_steam, lit_steam, main_l);
    alpha = select(0.28, 0.34, light_mode > 0.5);
    style = 1.0; // Soft volumetric Gaussian steam cloud
  } else if (regime == 2) {
    // Pugh-Fractured Solid Shards hurled during AZ-5 Steam Explosion!
    rad = max(0.18, wp.pos_r.w * 1.38);
    let glow = ulg_thermal_emission_lin(temp_k + 380.0, 0.0) * 2.4;
    col = mat.albedo.xyz * 0.45 + glow + vec3<f32>(0.55, 0.18, 0.04);
    alpha = 0.88;
    style = 0.0;
  } else {
    // Submerged Rigid Core Fuel / Blasted Elena Blocks:
    // Show incandescent glowing core embers (>520 K) OR blasted-upward rigid chunks above Elena (>4.85 m)!
    let is_blasted = wp.pos_r.y > 4.85;
    if (is_blasted || temp_k > 540.0) {
      rad = max(0.16, wp.pos_r.w * select(1.22, 1.38, is_blasted));
      let planck = ulg_thermal_emission_lin(max(temp_k, u.hot_state.x * 0.92) + 220.0, 0.0) * 1.8;
      col = select(planck + vec3<f32>(0.35, 0.08, 0.02), mat.albedo.xyz * 0.65 + planck * 1.1, is_blasted);
      alpha = select(0.24, 0.78, is_blasted);
      style = select(1.0, 0.0, is_blasted);
    }
  }

  let world_pos = wp.pos_r.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  out.style = style;
  return out;
}

@fragment fn fs_rbmk_dyn(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.005) { discard; }
  var col = in.color_hdr.rgb;
  var a = in.color_hdr.a;
  if (in.style > 0.5) {
    // Soft volumetric steam plume falloff
    let g = exp(-r2 * 2.8) * (1.0 - r2);
    a = a * g;
  } else {
    // Crisp specular sphere shading for water droplets & flying debris shards
    let nz = sqrt(max(0.0, 1.0 - r2));
    let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
    let diff = max(0.25, dot(n, normalize(vec3<f32>(0.45, 0.68, 0.58))));
    let spec = pow(max(0.0, dot(n, normalize(vec3<f32>(0.25, 0.45, 0.85)))), 18.0) * 0.45;
    col = col * diff + vec3<f32>(spec);
    a = a * (1.0 - smoothstep(0.65, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`;

// Zero-Copy LIVE ULG WCSPH Thorium MSR Molten FLiBe Fuel Salt & 732 K Freeze Plug Shader!
// Consumes `dynamicsSession.getResidentWorldParticlesBuffer()` directly (`partBgLayout`, 1 storage buffer <= 8!).
const MSR_WCSPH_SALT_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${NUCLEAR_UNIFORMS_WGSL}

struct MsrWorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>, // x = tempK, y = meltFrac, z = damage, w = regime (0=rigid plug, 1=molten FLiBe, 2=frozen solid salt)
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<MsrWorldPart>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_msr_wcsph(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let wp = world_parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let temp_k = wp.thermo.x;
  let reg = i32(round(wp.thermo.w));
  let body_id = i32(round(wp.vel_b.w));
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;

  // Body 1 is the PeerCompute hollow Hastelloy-N convex-solid SPH containment wall:
  // hide front cutaway arc so molten FLiBe + Freeze Plug remain unobstructed; show subtle back-arc thermal shell!
  if (body_id == 1) {
    let rear_mask = select(0.0, 0.22, wp.pos_r.z <= 0.10);
    let wall_col = u.mat_pbr[10].xyz * 0.55 + ulg_thermal_emission_lin(temp_k, 0.0) * 0.45;
    let rad_w = max(0.14, wp.pos_r.w * 0.88);
    let wp_w = wp.pos_r.xyz + u.cam_right_scale.xyz * (uv.x * rad_w) + u.cam_up_light.xyz * (uv.y * rad_w);
    var out_w: VsOut;
    out_w.clip_pos = u.view_proj * vec4<f32>(wp_w, 1.0);
    out_w.quad_uv = uv;
    out_w.color_hdr = vec4<f32>(wall_col, rear_mask);
    return out_w;
  }

  // Molten FLiBe (> flibe_tm) glows Planck incandescent orange-amber; solid FLiBe (< flibe_tm) uses ULG FLiBe crystal albedo!
  let flibe_tm = max(650.0, u.geom_info.z);
  let hot_glow = ulg_thermal_emission_lin(temp_k + 300.0, 0.0) * 2.1 + vec3<f32>(0.92, 0.34, 0.07);
  let solid_salt = u.mat_pbr[32].xyz * select(1.15, 1.38, reg == 0);
  let liq_t = select(smoothstep(flibe_tm - 17.0, flibe_tm + 20.0, temp_k), 0.0, reg == 0 || reg == 2);
  var col = mix(solid_salt, hot_glow, liq_t);
  col = mix(col * 1.25, mix(col, col * 0.72, light_mode), main_l);

  let rad = max(0.18, wp.pos_r.w * select(1.22, 1.32, reg == 1));
  let alpha = select(0.76, 0.62, reg == 1);

  let world_pos = wp.pos_r.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_msr_wcsph(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.005) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
  let diff = max(0.32, dot(n, normalize(vec3<f32>(0.42, 0.74, 0.52))));
  let spec = pow(max(0.0, dot(n, normalize(vec3<f32>(0.30, 0.58, 0.75)))), 20.0) * 0.38;
  let col = in.color_hdr.rgb * diff + vec3<f32>(spec);
  let a = in.color_hdr.a * (1.0 - smoothstep(0.68, 1.0, r2));
  return vec4<f32>(col * a, a);
}
`;

// Zero-Copy Live 3D Machine-Material Overlay Shader (`MACHINE_ELEMENTS_WGSL`, 1 storage buffer <= 8!):
// Renders REAL electric currents flowing in superconducting coils (cryo-cyan pulses -> blazing white-orange
// resistive Copper quench arcs when T > T_c!) + live Zr-tube/Steam-Drum hoop stress & Hastelloy thermal gradients!
const MACHINE_ELEMENTS_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${NUCLEAR_UNIFORMS_WGSL}

struct MachineElement {
  pos_rad: vec4<f32>,
  dir_dl: vec4<f32>,
  state_em: vec4<f32>,  // x = temp_k, y = current_a, z = quench_frac, w = stress_norm
  info: vec4<f32>,      // x = mat_idx, y = local_load, z = joule_w, w = role
};

@group(0) @binding(0) var<uniform> u: NuclearRenderUniforms;
@group(0) @binding(1) var<storage, read> elems: array<MachineElement>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_machine(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let e = elems[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let role = i32(round(e.info.w));
  let temp_k = e.state_em.x;
  let curr_a = abs(e.state_em.y);
  let quench_f = clamp(e.state_em.z, 0.0, 1.0);
  let stress_n = clamp(e.state_em.w, 0.0, 2.0);
  let main_l = clamp(u.lighting_info.x, 0.0, 1.0);
  let elem_scale = clamp(u.lighting_info.w, 0.20, 1.0);
  let dark_boost = mix(1.45, 1.0, main_l);

  var rad = max(0.05, e.pos_rad.w * 0.92);
  var col = vec3<f32>(0.0);
  var alpha = 0.0;

  if (role == 0) {
    // Superconducting Magnet Winding: honest steady DC supercurrent brightness (ZERO sin(time) wave fake!)
    // -> honest Planck + resistive quench arc if T > T_c (ZERO fake +850 K temperature offset!)
    let curr_norm = clamp(curr_a / 24000.0, 0.0, 1.4);
    if (curr_norm > 0.01 || quench_f > 0.02) {
      let sc_col = vec3<f32>(0.16, 0.84, 1.55) * clamp(curr_norm, 0.0, 1.25);
      let quench_col = vec3<f32>(2.45, 1.15, 0.22) * quench_f + ulg_thermal_emission_lin(temp_k, 0.0) * 2.2;
      col = mix(sc_col, quench_col, quench_f) * dark_boost;
      rad = rad * mix(0.88, 1.95, quench_f);
      alpha = mix(0.11 * elem_scale * clamp(curr_norm, 0.0, 1.0), 0.72, quench_f);
    }
  } else if (role == 2) {
    // Superconducting 400 MHz RF Cavity / Thorium MSR Active Freeze Plug
    let fmode = i32(round(u.hot_state.w));
    if (fmode == 2) {
      // Honest RF cavity brightness driven strictly by live GPU RF current (goes dark when rfVoltageMV == 0!)
      let rf_norm = clamp(curr_a / 2000.0, 0.0, 1.4);
      col = vec3<f32>(0.45, 0.82, 1.75) * rf_norm * dark_boost;
      alpha = 0.16 * elem_scale * clamp(rf_norm, 0.0, 1.0);
    } else {
      let flibe_tm = max(650.0, u.geom_info.z);
      let melted = smoothstep(flibe_tm - 17.0, flibe_tm + 13.0, temp_k);
      col = mix(vec3<f32>(0.18, 0.82, 1.45), vec3<f32>(2.05, 0.72, 0.16), melted) * dark_boost;
      alpha = 0.18 * elem_scale;
    }
  } else {
    // Structural / Plasma-Facing / RBMK Zr-Tubes & Steam Drums / MSR Hastelloy Vessel:
    // Subtle translucent field shimmer at nominal load -> flares amber/crimson ONLY near mechanical yield (>0.65) or >1150 K!
    let hi_stress = smoothstep(0.65, 1.25, stress_n);
    let hi_temp = smoothstep(1150.0, 2100.0, temp_k);
    let planck = ulg_thermal_emission_lin(temp_k, 0.0) * 1.15;
    let stress_col = mix(vec3<f32>(0.08, 0.45, 0.62), vec3<f32>(2.15, 0.42, 0.12), hi_stress);
    col = (planck * hi_temp + stress_col * (0.12 + 0.88 * hi_stress)) * dark_boost;
    alpha = clamp((0.025 + hi_stress * 0.24 + hi_temp * 0.20) * elem_scale, 0.0, 0.48);
  }

  let world_pos = e.pos_rad.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_machine(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.005) { discard; }
  let g = exp(-r2 * 3.8);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`;

const TONEMAP_COMPOSITE_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
@group(0) @binding(0) var hdr_tex: texture_2d<f32>;
@group(0) @binding(1) var hdr_samp: sampler;
struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex fn vs_tonemap(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.0, 1.0);
  out.uv = vec2<f32>(p[vid].x * 0.5 + 0.5, 0.5 - p[vid].y * 0.5);
  return out;
}
@fragment fn fs_tonemap(in: VsOut) -> @location(0) vec4<f32> {
  let hdr = textureSample(hdr_tex, hdr_samp, in.uv).rgb;
  let mapped = ulg_aces_filmic(hdr * 1.08);
  return vec4<f32>(ulg_linear_to_srgb(mapped), 1.0);
}
`;

export function createUlgNuclearInfrastructureRenderer(device, canvas) {
  const context = canvas.getContext('webgpu');
  if (!context) {
    throw new Error('WebGPU canvas context unavailable for ULG Nuclear Infrastructure renderer');
  }
  const { format } = configureCompatibleWebGpuCanvas(context, device, { preferCopySrc: true });

  const hdrFormat = 'rgba16float';
  const depthFormat = 'depth24plus';

  // Pre-pack facility-specific ULG Gate 1-2 derived PBR palettes once (17 slots * 2 vec4 = 544 B, ZERO per-frame alloc)!
  const paletteFusionAcc = packUlgMaterialPbrPaletteFloat32(NUCLEAR_BASE_PBR_MATERIAL_IDS);
  const rbmkMatIds = [...NUCLEAR_BASE_PBR_MATERIAL_IDS];
  rbmkMatIds[3] = 'UO2';
  rbmkMatIds[5] = 'Fe70Cr19Ni11';
  const paletteRbmk = packUlgMaterialPbrPaletteFloat32(rbmkMatIds);
  const msrMatIds = [...NUCLEAR_BASE_PBR_MATERIAL_IDS];
  msrMatIds[3] = 'FLiBe';
  msrMatIds[5] = 'Ni71Mo16Cr7Fe5';
  const paletteMsr = packUlgMaterialPbrPaletteFloat32(msrMatIds);

  const uniformBuf = device.createBuffer({
    label: 'nuclear-render-uniforms',
    size: 784, // 64 (mat4) + 10*16 (vec4s) + 34*16 (mat_pbr) + 16 (solid_vis) = 784 B aligned (196 floats!)
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });

  const bgLayout0 = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }]
  });
  const bg0 = device.createBindGroup({
    layout: bgLayout0,
    entries: [{ binding: 0, resource: { buffer: uniformBuf } }]
  });
  const solidSkinBgLayout = device.createBindGroupLayout({
    label: 'nuclear-solid-skin-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const dummyCellIdxBuf = device.createBuffer({ label: 'nuclear-dummy-cell-idx', size: 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const dummySolidStateBuf = device.createBuffer({ label: 'nuclear-dummy-solid-state', size: 32, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const dummyTetIdxBuf = device.createBuffer({ label: 'nuclear-dummy-tet-idx', size: 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const dummyNodeBuf = device.createBuffer({ label: 'nuclear-dummy-solid-node', size: 48, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(dummySolidStateBuf, 0, new Float32Array([300, 0, 0, 0, 0, 0, 0, 0]));
  const dummySolidSkinBg = device.createBindGroup({
    layout: solidSkinBgLayout,
    entries: [
      { binding: 0, resource: { buffer: dummyCellIdxBuf } },
      { binding: 1, resource: { buffer: dummySolidStateBuf } },
      { binding: 2, resource: { buffer: dummyTetIdxBuf } },
      { binding: 3, resource: { buffer: dummyNodeBuf } }
    ]
  });
  const partBgLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const rbmkCoreBgLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const rbmkDynBgLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const tonemapBgLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } }
    ]
  });
  const linearSampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });

  const backdropMod = device.createShaderModule({ code: BACKDROP_WGSL });
  const backdropPipe = device.createRenderPipeline({
    label: 'nuclear-backdrop',
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgLayout0] }),
    vertex: { module: backdropMod, entryPoint: 'vs_backdrop' },
    fragment: { module: backdropMod, entryPoint: 'fs_backdrop', targets: [{ format: hdrFormat }] },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'always' }
  });

  const vesselMod = device.createShaderModule({ code: HARDWARE_PBR_WGSL });
  const vesselPipe = device.createRenderPipeline({
    label: 'nuclear-vessel-pbr',
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgLayout0, solidSkinBgLayout] }),
    vertex: {
      module: vesselMod,
      entryPoint: 'vs_vessel',
      buffers: [{
        arrayStride: 32,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x3' },
          { shaderLocation: 2, offset: 24, format: 'float32x2' }
        ]
      }]
    },
    fragment: { module: vesselMod, entryPoint: 'fs_vessel', targets: [{ format: hdrFormat }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: 'less' }
  });

  const linesMod = device.createShaderModule({ code: FIELD_LINES_WGSL });
  const linesPipe = device.createRenderPipeline({
    label: 'nuclear-field-lines',
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgLayout0] }),
    vertex: {
      module: linesMod,
      entryPoint: 'vs_line',
      buffers: [{
        arrayStride: 28,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x4' }
        ]
      }]
    },
    fragment: {
      module: linesMod,
      entryPoint: 'fs_line',
      targets: [{
        format: hdrFormat,
        blend: {
          color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'line-list' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'less' }
  });

  const partMod = device.createShaderModule({ code: PARTICLES_HDR_WGSL });
  const partPipeAdditive = device.createRenderPipeline({
    label: 'nuclear-part-add',
    layout: device.createPipelineLayout({ bindGroupLayouts: [partBgLayout] }),
    vertex: { module: partMod, entryPoint: 'vs_part' },
    fragment: {
      module: partMod,
      entryPoint: 'fs_part',
      targets: [{
        format: hdrFormat,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'less' }
  });
  const partPipeAlpha = device.createRenderPipeline({
    label: 'nuclear-part-alpha',
    layout: device.createPipelineLayout({ bindGroupLayouts: [partBgLayout] }),
    vertex: { module: partMod, entryPoint: 'vs_part' },
    fragment: {
      module: partMod,
      entryPoint: 'fs_part',
      targets: [{
        format: hdrFormat,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'less' }
  });

  const rbmkCoreMod = device.createShaderModule({ code: RBMK_3D_CORE_CELLS_WGSL });
  const rbmkCorePipe = device.createRenderPipeline({
    label: 'nuclear-rbmk-3d-core-cells',
    layout: device.createPipelineLayout({ bindGroupLayouts: [rbmkCoreBgLayout] }),
    vertex: { module: rbmkCoreMod, entryPoint: 'vs_rbmk_core' },
    fragment: {
      module: rbmkCoreMod,
      entryPoint: 'fs_rbmk_core',
      targets: [{
        format: hdrFormat,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'less' }
  });

  const rbmkFlowMod = device.createShaderModule({ code: RBMK_PLANT_FLOW_WGSL });
  const rbmkFlowPipe = device.createRenderPipeline({
    label: 'nuclear-rbmk-plant-flow',
    layout: device.createPipelineLayout({ bindGroupLayouts: [partBgLayout] }),
    vertex: { module: rbmkFlowMod, entryPoint: 'vs_rbmk_flow' },
    fragment: {
      module: rbmkFlowMod,
      entryPoint: 'fs_rbmk_flow',
      targets: [{
        format: hdrFormat,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'less' }
  });

  const rbmkDynMod = device.createShaderModule({ code: RBMK_DYNAMICS_PARTICLES_WGSL });
  const rbmkDynPipe = device.createRenderPipeline({
    label: 'nuclear-rbmk-dynamics-particles',
    layout: device.createPipelineLayout({ bindGroupLayouts: [rbmkDynBgLayout] }),
    vertex: { module: rbmkDynMod, entryPoint: 'vs_rbmk_dyn' },
    fragment: {
      module: rbmkDynMod,
      entryPoint: 'fs_rbmk_dyn',
      targets: [{
        format: hdrFormat,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'less' }
  });

  const msrWcsphMod = device.createShaderModule({ code: MSR_WCSPH_SALT_WGSL });
  const msrWcsphPipe = device.createRenderPipeline({
    label: 'nuclear-msr-wcsph-salt',
    layout: device.createPipelineLayout({ bindGroupLayouts: [partBgLayout] }),
    vertex: { module: msrWcsphMod, entryPoint: 'vs_msr_wcsph' },
    fragment: {
      module: msrWcsphMod,
      entryPoint: 'fs_msr_wcsph',
      targets: [{
        format: hdrFormat,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'less' }
  });

  const machineMod = device.createShaderModule({ code: MACHINE_ELEMENTS_WGSL });
  const machinePipe = device.createRenderPipeline({
    label: 'nuclear-machine-materials-overlay',
    layout: device.createPipelineLayout({ bindGroupLayouts: [partBgLayout] }),
    vertex: { module: machineMod, entryPoint: 'vs_machine' },
    fragment: {
      module: machineMod,
      entryPoint: 'fs_machine',
      targets: [{
        format: hdrFormat,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'less-equal' }
  });

  const tonemapMod = device.createShaderModule({ code: TONEMAP_COMPOSITE_WGSL });
  const tonemapPipe = device.createRenderPipeline({
    label: 'nuclear-tonemap',
    layout: device.createPipelineLayout({ bindGroupLayouts: [tonemapBgLayout] }),
    vertex: { module: tonemapMod, entryPoint: 'vs_tonemap' },
    fragment: { module: tonemapMod, entryPoint: 'fs_tonemap', targets: [{ format }] }
  });
  const machineSolidRenderer = createMachineSolidRendererWebGpu(device, { colorFormat: hdrFormat, depthFormat, label: 'nuclear-machine-solids-render' });

  let hdrTex = null; let hdrView = null;
  let depthTex = null; let depthView = null;
  let tonemapBg = null;
  let curW = 0; let curH = 0;

  let vesselVbo = null; let vesselIbo = null; let vesselCellIdxBuf = null; let vesselIndexCount = 0; let vesselKey = '';
  let vesselVertsCache = null; let vesselBoundSolidSession = null;
  let linesVbo = null; let linesVertCount = 0; let linesKey = '';
  let cachedPartBuf = null; let cachedPartBg = null;
  let cachedRbmkDynSess = null; let cachedRbmkDynBg = null;
  const rbmkCoreBgMap = new WeakMap();
  const rbmkFlowBgMap = new WeakMap();
  const msrWcsphBgMap = new WeakMap();
  const machineBgMap = new WeakMap();
  const solidSkinBgCache = new WeakMap();
  let activeMachineBg = null;

  function ensureRenderTargets(w, h) {
    if (w === curW && h === curH && hdrTex && depthTex) return;
    curW = w; curH = h;
    try { hdrTex?.destroy(); } catch {}
    try { depthTex?.destroy(); } catch {}
    hdrTex = device.createTexture({
      label: 'nuclear-hdr',
      size: [w, h],
      format: hdrFormat,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    });
    hdrView = hdrTex.createView();
    depthTex = device.createTexture({
      label: 'nuclear-depth',
      size: [w, h],
      format: depthFormat,
      usage: GPUTextureUsage.RENDER_ATTACHMENT
    });
    depthView = depthTex.createView();
    tonemapBg = device.createBindGroup({
      layout: tonemapBgLayout,
      entries: [
        { binding: 0, resource: hdrView },
        { binding: 1, resource: linearSampler }
      ]
    });
  }

  const FACILITY_ROLE_MAPS = {
    tokamak: { 0: 0, 1: 1, 2: 2, 3: 3 },
    stellarator: { 0: 0, 1: 0, 2: 2, 3: 3 },
    accelerator: { 0: 0, 1: 0, 4: 0, 5: 1, 2: 2, 3: 3 },
    msr: { 5: 0, 6: 1, 3: 2, 0: 3, 1: 3 },
    rbmk: { 3: 0, 6: 1, 5: 3, 2: 2 }
  };

  function uploadVessel(key, buildFn, solidSession = null, fac = 'tokamak') {
    const meshChanged = key !== vesselKey || !vesselVbo || !vesselIbo;
    if (meshChanged) {
      vesselKey = key;
      const mesh = buildFn();
      vesselVertsCache = mesh.vertices;
      vesselBoundSolidSession = null;
      try { vesselVbo?.destroy(); } catch {}
      try { vesselIbo?.destroy(); } catch {}
      vesselVbo = device.createBuffer({ label: 'nuclear-vbo', size: Math.max(32, mesh.vertices.byteLength), usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
      vesselIbo = device.createBuffer({ label: 'nuclear-ibo', size: Math.max(16, mesh.indices.byteLength), usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(vesselVbo, 0, mesh.vertices);
      device.queue.writeBuffer(vesselIbo, 0, mesh.indices);
      vesselIndexCount = mesh.indexCount;
    }
    // SOL-4 Live GPU Surface Skinning: bind every surface vertex to its nearest role-matched GPU solid cell!
    if (solidSession && solidSession.assembly && vesselVertsCache && (meshChanged || vesselBoundSolidSession !== solidSession)) {
      vesselBoundSolidSession = solidSession;
      const cellMap = bindSurfaceMeshToSolidCells(vesselVertsCache, solidSession.assembly, {
        strideFloats: 8,
        roleMap: FACILITY_ROLE_MAPS[fac] || null,
        strictRole: fac === 'rbmk',
        maxDistM: fac === 'rbmk' || fac === 'msr' ? 2.4 : 0.0
      });
      try { vesselCellIdxBuf?.destroy(); } catch {}
      vesselCellIdxBuf = device.createBuffer({
        label: 'nuclear-vessel-cell-idx',
        size: Math.max(16, cellMap.byteLength),
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
      });
      device.queue.writeBuffer(vesselCellIdxBuf, 0, cellMap);
    }
  }

  function resolveSolidSkinBg(solidSession) {
    if (!solidSession || !vesselCellIdxBuf || typeof solidSession.getResidentSolidRenderBuffers !== 'function') {
      return dummySolidSkinBg;
    }
    const bufs = solidSession.getResidentSolidRenderBuffers();
    const stateBuffer = bufs?.tetStateBuf || bufs?.stateBuf || bufs?.stateBuffer;
    const tetIdxBuffer = bufs?.tetIdxBuf || dummyTetIdxBuf;
    const nodeBuffer = bufs?.nodeBuf || dummyNodeBuf;
    if (!stateBuffer) return dummySolidSkinBg;
    let sub = solidSkinBgCache.get(vesselCellIdxBuf);
    if (!sub) {
      sub = new WeakMap();
      solidSkinBgCache.set(vesselCellIdxBuf, sub);
    }
    let bg = sub.get(stateBuffer);
    if (!bg) {
      bg = device.createBindGroup({
        layout: solidSkinBgLayout,
        entries: [
          { binding: 0, resource: { buffer: vesselCellIdxBuf } },
          { binding: 1, resource: { buffer: stateBuffer } },
          { binding: 2, resource: { buffer: tetIdxBuffer } },
          { binding: 3, resource: { buffer: nodeBuffer } }
        ]
      });
      sub.set(stateBuffer, bg);
    }
    return bg;
  }

  function uploadLines(key, buildFn) {
    if (key === linesKey) return;
    linesKey = key;
    const mesh = buildFn();
    try { linesVbo?.destroy(); } catch {}
    linesVertCount = mesh.vertexCount;
    if (mesh.vertices.byteLength > 0) {
      linesVbo = device.createBuffer({ label: 'nuclear-lines-vbo', size: mesh.vertices.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(linesVbo, 0, mesh.vertices);
    } else {
      linesVbo = null;
    }
  }

  function render({
    facility = 'tokamak',
    session,
    machineSession = null,
    showMachineOverlay = true,
    showFeaStressMesh = false,
    showNeutrons = true,
    camera,
    cutawayDeg = 250,
    showFieldLines = true,
    lightMode = false,
    mainLights = true,
    timeS = 0
  }) {
    if (!session) return;

    const eye = [
      camera.target[0] + camera.distance * Math.cos(camera.pitch) * Math.sin(camera.yaw),
      camera.target[1] + camera.distance * Math.sin(camera.pitch),
      camera.target[2] + camera.distance * Math.cos(camera.pitch) * Math.cos(camera.yaw)
    ];

    const w = Math.max(64, canvas.width | 0);
    const h = Math.max(64, canvas.height | 0);
    ensureRenderTargets(w, h);

    const tel = session.getTelemetry();
    let fMode = 0;
    let geomR = 6.2; let geomA = 2.0; let geomK = 1.7; let coreVal = 15.0;
    let hotTargetK = 520.0; let powerVal = 100.0; let glowAmp = 1.0;
    let partRad = 0.13;
    let rbmkAnim = [0, 0, 0, 0];
    let rbmkState = [0.56, 1.0, 0.5, 0.2];
    let rbmkBanks = [1.6, 0.7, 1.6, 3.65];
    let rbmkExtra = [0.45, 0.0, showNeutrons ? 1.0 : 0.0, 0.85];
    let activeRbmkCoreBg = null;
    let activeRbmkCoreCells = 0;
    let activeRbmkFlowBg = null;
    let activeRbmkFlowCount = 0;
    let activeMsrWcsphBg = null;
    let activeMsrWcsphCount = 0;
    let coreLightY = 0.4;
    let syncGlow = 0.0;

    const solidSession = session.getMachineSolidSession?.() || null;

    if (facility === 'tokamak') {
      fMode = 0;
      const eq = session.getEquilibrium();
      geomR = eq.R0; geomA = eq.a; geomK = eq.kappa; coreVal = tel.coreTempKev;
      hotTargetK = tel.divertorTempK; powerVal = tel.fusionPowerMW;
      glowAmp = Math.min(2.2, (tel.coreTempKev / 14.0) * tel.confinementFrac * (eq.B0 > 0.05 ? 1.0 : 0.15));
      partRad = Math.max(0.045, eq.a * 0.068);
      uploadVessel(`tok|${eq.R0.toFixed(2)}|${eq.a.toFixed(2)}|${eq.kappa.toFixed(2)}|${eq.delta.toFixed(2)}|${Math.round(cutawayDeg)}`, () =>
        buildTokamakCutawayMesh({ R0: eq.R0, a: eq.a, kappa: eq.kappa, delta: eq.delta, cutawayDeg }), solidSession, 'tokamak'
      );
      if (showFieldLines) {
        uploadLines(`tok|${eq.R0.toFixed(2)}|${eq.a.toFixed(2)}|${eq.B0.toFixed(2)}|${eq.Ip.toFixed(2)}`, () =>
          buildHelicalFieldLinesMesh(eq)
        );
      }
    } else if (facility === 'stellarator') {
      fMode = 1;
      const eq = session.getEquilibrium();
      geomR = eq.R0; geomA = eq.a; geomK = eq.kappa; coreVal = tel.coreTempKev;
      hotTargetK = tel.divertorTempK; powerVal = tel.fusionPowerMW;
      glowAmp = Math.min(2.2, (tel.coreTempKev / 11.0) * tel.confinementFrac * (eq.B0 > 0.05 ? 1.0 : 0.15));
      partRad = Math.max(0.042, eq.a * 0.115);
      uploadVessel(`stel|${eq.R0.toFixed(2)}|${eq.a.toFixed(2)}|${eq.fieldPeriods}|${eq.kappa.toFixed(2)}|${Math.round(cutawayDeg)}`, () =>
        buildStellaratorCutawayMesh(eq, cutawayDeg), solidSession, 'stellarator'
      );
      if (showFieldLines) {
        uploadLines(`stel|${eq.R0.toFixed(2)}|${eq.a.toFixed(2)}|${eq.fieldPeriods}|${eq.B0.toFixed(2)}|${eq.iotaEdge.toFixed(2)}`, () =>
          buildStellaratorFieldLinesMesh(eq)
        );
      }
    } else if (facility === 'accelerator') {
      fMode = 2;
      const m = session.getMetrics();
      geomR = m.visualRingRadiusM; geomA = m.visualPipeRadiusM; geomK = 1.0; coreVal = tel.beamEnergyTeV * 3.0;
      hotTargetK = tel.collimatorTempK; powerVal = tel.storedEnergyMJ;
      glowAmp = Math.min(2.0, tel.beamSurvivalFrac * Math.min(1.5, 0.4 + tel.beamEnergyTeV * 0.16));
      syncGlow = Math.min(1.0, Math.log10(1.0 + Math.max(0.0, tel.syncLossMeVPerTurn || 0.0)) / 3.2);
      partRad = 0.085;
      uploadVessel(`acc|${m.visualRingRadiusM.toFixed(1)}|${Math.round(cutawayDeg)}`, () =>
        buildAcceleratorRingMesh({ ringR: m.visualRingRadiusM, pipeR: m.visualPipeRadiusM, cutawayDeg }), solidSession, 'accelerator'
      );
      if (showFieldLines) {
        uploadLines(`acc|${m.visualRingRadiusM.toFixed(1)}|${Math.round(m.quadGradientTM)}`, () =>
          buildAcceleratorGuideLinesMesh({ ringR: m.visualRingRadiusM, quadGradientTM: m.quadGradientTM })
        );
      }
    } else if (facility === 'msr') {
      fMode = 3;
      geomR = 3.5; geomA = 2.2; geomK = FLIBE_MELT_TEMP_K; coreVal = tel.saltTempK;
      hotTargetK = tel.freezePlugTempK; powerVal = tel.thermalPowerMW;
      const coreFrac = Math.max(0.0, Math.min(1.0, Number(tel.coreSaltFraction) ?? 1.0));
      coreLightY = -5.3 + coreFrac * 5.7; // Salt glow physically descends into bottom Dump Tank during Freeze-Plug drain!
      glowAmp = Math.min(2.2, (tel.thermalPowerMW / 420.0) * coreFrac * 1.25 + (1.0 - coreFrac) * Math.max(0.0, ((tel.dumpTankTempK || 600.0) - 600.0) / 500.0) * 0.65);
      partRad = 0.145;
      uploadVessel(`msr|${Math.round(cutawayDeg)}`, () => buildThoriumMsrCutawayMesh(cutawayDeg), solidSession, 'msr');
      linesVertCount = 0;
      const msrWBuf = session.getResidentWcsphWorldBuffer?.();
      if (msrWBuf && session.wcsphParticleCount > 0) {
        activeMsrWcsphBg = msrWcsphBgMap.get(msrWBuf) || null;
        if (!activeMsrWcsphBg) {
          activeMsrWcsphBg = device.createBindGroup({
            layout: partBgLayout,
            entries: [
              { binding: 0, resource: { buffer: uniformBuf } },
              { binding: 1, resource: { buffer: msrWBuf } }
            ]
          });
          msrWcsphBgMap.set(msrWBuf, activeMsrWcsphBg);
        }
        activeMsrWcsphCount = session.wcsphParticleCount;
      }
    } else if (facility === 'rbmk') {
      fMode = 4;
      geomR = 11.5; geomA = 4.5; geomK = 1.0; coreVal = tel.graphiteTempK;
      hotTargetK = tel.fuelTempK; powerVal = tel.thermalPowerMW;
      glowAmp = Math.min(2.6, (tel.thermalPowerMW / 2600.0) * 1.25 + Math.max(0.0, ((tel.fuelTempK || 600.0) - 900.0) / 1400.0) * 0.65);
      partRad = 0.22;
      // 4 Independent Control Rod Banks + Real Newton-Euler Elena Dynamics + Jumping 350 kg Caps + Real Turbine Inertia!
      const rrLift = (1.0 - Math.max(0.0, Math.min(1.0, Number(tel.rrRodIns ?? tel.rodInsertionFrac) || 0.0))) * 3.65;
      const uspRise = Math.max(0.0, Math.min(1.0, Number(tel.uspRodIns) || 0.0)) * 2.55;
      const arLift = (1.0 - Math.max(0.0, Math.min(1.0, Number(tel.arRodIns ?? tel.rodInsertionFrac) || 0.0))) * 3.65;
      const az5Lift = (1.0 - Math.max(0.0, Math.min(1.0, Number(tel.az5RodIns) || 0.0))) * 3.65;
      rbmkAnim = [
        rrLift,
        Number(tel.elenaDisplacementY) || 0.0,
        Number(tel.elenaTiltRad) || 0.0,
        Number(tel.turbineAngleRad) || 0.0
      ];
      rbmkState = [
        Number(tel.rodInsertionFrac) || 0.0,
        tel.graphiteTippedRods ? 1.0 : 0.0,
        Math.max(0.0, (Number(tel.steamPressureMPa) || 0.0) / 7.0),
        Math.max(0.0, Math.min(1.0, Number(tel.voidFractionEffective) || 0.0))
      ];
      rbmkBanks = [rrLift, uspRise, arLift, az5Lift];
      const spatialSess = session.getSpatialCoreSession?.() || null;
      const flowN = spatialSess?.flowParticleCount || 16384;
      const flowDens = Math.max(0.32, Math.min(1.10, Math.sqrt(12288 / Math.max(4096, flowN))));
      rbmkExtra = [
        Number(tel.elenaTiltAxisAngleRad) || 0.45,
        Number(tel.capHopHeightM) || 0.0,
        showNeutrons ? 1.0 : 0.0,
        flowDens
      ];
      uploadVessel(`rbmk|${Math.round(cutawayDeg)}`, () => buildRbmkFacilityCutawayMesh(cutawayDeg), solidSession, 'rbmk');
      if (showFieldLines) {
        uploadLines('rbmk|flow-guides', () => buildRbmkSteamFlowLinesMesh());
      }
      if (spatialSess) {
        const cBuf = spatialSess.getResidentCellsBuffer();
        const iBuf = spatialSess.getResidentCellInfoBuffer();
        activeRbmkCoreBg = rbmkCoreBgMap.get(cBuf) || null;
        if (!activeRbmkCoreBg) {
          activeRbmkCoreBg = device.createBindGroup({
            layout: rbmkCoreBgLayout,
            entries: [
              { binding: 0, resource: { buffer: uniformBuf } },
              { binding: 1, resource: { buffer: cBuf } },
              { binding: 2, resource: { buffer: iBuf } }
            ]
          });
          rbmkCoreBgMap.set(cBuf, activeRbmkCoreBg);
        }
        activeRbmkCoreCells = spatialSess.cellCount;

        const fBuf = spatialSess.getResidentFlowParticlesBuffer();
        activeRbmkFlowBg = rbmkFlowBgMap.get(fBuf) || null;
        if (!activeRbmkFlowBg) {
          activeRbmkFlowBg = device.createBindGroup({
            layout: partBgLayout,
            entries: [
              { binding: 0, resource: { buffer: uniformBuf } },
              { binding: 1, resource: { buffer: fBuf } }
            ]
          });
          rbmkFlowBgMap.set(fBuf, activeRbmkFlowBg);
        }
        activeRbmkFlowCount = spatialSess.flowParticleCount;
      }
      const dynSess = session.getDynamicsSession();
      if (dynSess !== cachedRbmkDynSess) {
        cachedRbmkDynSess = dynSess;
        cachedRbmkDynBg = device.createBindGroup({
          layout: rbmkDynBgLayout,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: dynSess.getResidentWorldParticlesBuffer() } },
            { binding: 2, resource: { buffer: dynSess.getResidentLocalParticlesBuffer() } },
            { binding: 3, resource: { buffer: dynSess.getResidentMaterialLutBuffer() } }
          ]
        });
      }
    }

    if (facility !== 'rbmk') {
      const particlesBuf = session.getResidentParticlesBuffer();
      if (particlesBuf !== cachedPartBuf) {
        cachedPartBuf = particlesBuf;
        cachedPartBg = device.createBindGroup({
          layout: partBgLayout,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: particlesBuf } }
          ]
        });
      }
    }

    const view = mat4LookAt(eye, camera.target, [0, 1, 0]);
    const proj = mat4Perspective((44 * Math.PI) / 180, w / h, 0.15, Math.max(180, geomR * 26));
    const vp = mat4Mul(proj, view);
    const camRight = [view[0], view[4], view[8]];
    const camUp = [view[1], view[5], view[9]];

    const activePalette = fMode === 4 ? paletteRbmk : (fMode === 3 ? paletteMsr : paletteFusionAcc);
    const elemDensityScale = machineSession
      ? Math.max(0.22, Math.min(1.0, Math.sqrt(2048.0 / Math.max(1024.0, machineSession.elementCount))))
      : 1.0;

    const uBuf = new Float32Array(196);
    uBuf.set(vp, 0);
    uBuf.set([eye[0], eye[1], eye[2], timeS], 16);
    uBuf.set([camRight[0], camRight[1], camRight[2], partRad], 20);
    uBuf.set([camUp[0], camUp[1], camUp[2], lightMode ? 1.0 : 0.0], 24);
    uBuf.set([geomR, geomA, geomK, coreVal], 28);
    uBuf.set([hotTargetK, powerVal, glowAmp, fMode], 32);
    uBuf.set(rbmkAnim, 36);
    uBuf.set(rbmkState, 40);
    uBuf.set([mainLights ? 1.0 : 0.0, coreLightY, syncGlow, elemDensityScale], 44);
    uBuf.set(rbmkBanks, 48);
    uBuf.set(rbmkExtra, 52);
    uBuf.set(activePalette, 56);
    const hasLiveSolids = Boolean(solidSession && vesselCellIdxBuf);
    uBuf.set([showFeaStressMesh ? 1.0 : 0.0, showFeaStressMesh ? 18.0 : 3.0, hasLiveSolids ? 1.0 : 0.0, 0.0], 192);
    device.queue.writeBuffer(uniformBuf, 0, uBuf);
    const activeSolidSkinBg = resolveSolidSkinBg(solidSession);

    if (machineSession && showMachineOverlay && typeof machineSession.getResidentElementsBuffer === 'function') {
      const mBuf = machineSession.getResidentElementsBuffer();
      if (mBuf) {
        activeMachineBg = machineBgMap.get(mBuf) || null;
        if (!activeMachineBg) {
          activeMachineBg = device.createBindGroup({
            layout: partBgLayout,
            entries: [
              { binding: 0, resource: { buffer: uniformBuf } },
              { binding: 1, resource: { buffer: mBuf } }
            ]
          });
          machineBgMap.set(mBuf, activeMachineBg);
        }
      } else {
        activeMachineBg = null;
      }
    } else {
      activeMachineBg = null;
    }

    const enc = device.createCommandEncoder({ label: `nuclear-render-${facility}` });
    const pass1 = enc.beginRenderPass({
      colorAttachments: [{
        view: hdrView,
        loadOp: 'clear',
        storeOp: 'store',
        clearValue: { r: 0.02, g: 0.04, b: 0.07, a: 1 }
      }],
      depthStencilAttachment: {
        view: depthView,
        depthLoadOp: 'clear',
        depthStoreOp: 'store',
        depthClearValue: 1.0
      }
    });

    pass1.setPipeline(backdropPipe);
    pass1.setBindGroup(0, bg0);
    pass1.draw(3);

    if (vesselVbo && vesselIbo && vesselIndexCount > 0) {
      pass1.setPipeline(vesselPipe);
      pass1.setBindGroup(0, bg0);
      pass1.setBindGroup(1, activeSolidSkinBg);
      pass1.setVertexBuffer(0, vesselVbo);
      pass1.setIndexBuffer(vesselIbo, 'uint32');
      pass1.drawIndexed(vesselIndexCount);
    }

    if (showFieldLines && linesVbo && linesVertCount > 0 && fMode !== 3) {
      pass1.setPipeline(linesPipe);
      pass1.setBindGroup(0, bg0);
      pass1.setVertexBuffer(0, linesVbo);
      pass1.draw(linesVertCount);
    }

    if (facility === 'rbmk') {
      // 1. Live 3D GPU 12x12x12 Core Fission / Cherenkov / Boiling / Rupture Volumetric Field!
      if (activeRbmkCoreBg && activeRbmkCoreCells > 0) {
        pass1.setPipeline(rbmkCorePipe);
        pass1.setBindGroup(0, activeRbmkCoreBg);
        pass1.draw(6, activeRbmkCoreCells);
      }
      // 2. Live ULG Material Dynamics WCSPH Boiling Water & Pugh-Fractured Debris Shards!
      if (cachedRbmkDynBg && cachedRbmkDynSess) {
        pass1.setPipeline(rbmkDynPipe);
        pass1.setBindGroup(0, cachedRbmkDynBg);
        pass1.draw(6, cachedRbmkDynSess.particleCount);
      }
      // 3. Live Full-Plant Two-Phase Coolant / Steam-Drum Cyclone Separation / K-1000 Turbine Flow + 3D Neutrons!
      if (activeRbmkFlowBg && activeRbmkFlowCount > 0) {
        pass1.setPipeline(rbmkFlowPipe);
        pass1.setBindGroup(0, activeRbmkFlowBg);
        pass1.draw(6, activeRbmkFlowCount);
      }
    } else if (facility === 'msr') {
      // 1. Live ULG Core WCSPH Molten FLiBe Fuel Salt & 732 K Solid<->Liquid Freeze Plug!
      if (activeMsrWcsphBg && activeMsrWcsphCount > 0) {
        pass1.setPipeline(msrWcsphPipe);
        pass1.setBindGroup(0, activeMsrWcsphBg);
        pass1.draw(6, activeMsrWcsphCount);
      }
      // 2. Companion Th-232 Blanket, Core-Salt-Coupled Thermal Neutrons & He-Sparged Xe-135 Bubbles!
      if (cachedPartBg) {
        pass1.setPipeline((lightMode && mainLights) ? partPipeAlpha : partPipeAdditive);
        pass1.setBindGroup(0, cachedPartBg);
        pass1.draw(6, session.particleCount);
      }
    } else if (cachedPartBg) {
      pass1.setPipeline((lightMode && mainLights) ? partPipeAlpha : partPipeAdditive);
      pass1.setBindGroup(0, cachedPartBg);
      pass1.draw(6, session.particleCount);
    }

    // Direct 3D Volumetric T4 Continuum Mesh + Live Colliding Debris Renderer:
    // Renders the ACTUAL deformed 3D tetrahedral continuum walls & wireframe directly from GPU nodal
    // displacements (`nodeBuf` + `triIdxBuf` + `triTetBuf` + `tetStateBuf`) when Stress X-Ray is enabled,
    // plus ALL detached molten-metal/FLiBe droplets (regime 1) & fractured 3D shards (regime 2) at all times!
    if (solidSession) {
      const openCutRad = Math.max(0.0, ((360.0 - Math.max(90.0, Math.min(360.0, Number(cutawayDeg) || 250.0))) * Math.PI) / 180.0);
      machineSolidRenderer.drawMachineSolids(pass1, solidSession, {
        viewProj: vp,
        eye,
        camRight,
        camUp,
        timeS,
        dispExag: showFeaStressMesh ? 20.0 : 3.0,
        drawVolumetricMesh: Boolean(showFeaStressMesh),
        showStressOverlay: Boolean(showFeaStressMesh),
        wireGain: 0.55,
        opacity: 0.85,
        radiusScale: 0.95,
        cutawayRad: openCutRad,
        cutawayCenterRad: Math.PI * 0.28,
        cutawayAxis: 'y',
        mainLights,
        lightMode,
        paletteFloat32: activePalette
      });
    }
    if (activeMachineBg && machineSession && showMachineOverlay) {
      pass1.setPipeline(machinePipe);
      pass1.setBindGroup(0, activeMachineBg);
      pass1.draw(6, machineSession.elementCount);
    }
    pass1.end();

    const swapView = context.getCurrentTexture().createView();
    const pass2 = enc.beginRenderPass({
      colorAttachments: [{
        view: swapView,
        loadOp: 'clear',
        storeOp: 'store',
        clearValue: { r: 0, g: 0, b: 0, a: 1 }
      }]
    });
    pass2.setPipeline(tonemapPipe);
    pass2.setBindGroup(0, tonemapBg);
    pass2.draw(3);
    pass2.end();

    device.queue.submit([enc.finish()]);
  }

  function dispose() {
    try { machineSolidRenderer.dispose(); } catch {}
    for (const r of [uniformBuf, hdrTex, depthTex, vesselVbo, vesselIbo, vesselCellIdxBuf, dummyCellIdxBuf, dummySolidStateBuf, linesVbo]) {
      try { r?.destroy(); } catch {}
    }
  }

  return Object.freeze({ render, dispose });
}

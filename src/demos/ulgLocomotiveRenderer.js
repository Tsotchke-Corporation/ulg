// Canonical First-Principles WebGPU Cutaway Renderer for SNCF 242 A 1 (André Chapelon, 1946)
// (`src/demos/ulgLocomotiveRenderer.js`).
//
// Strictly dogfoods `ULG_MATERIAL_PBR_WGSL` (Cook-Torrance GGX, complex (n,k) Fresnel, Planck
// blackbody emission, ACES filmic) + zero-copy resident GPU buffers from `locomotive242A1Gpu.js`:
//   - Authentic 1:1 scale SNCF 242 A 1 (4-8-4 Northern 3-cylinder compound) in Vert Châtillon
//     dark Brunswick green livery, matte black smokebox & French smoke deflectors, polished brass
//     bands, crimson spoked 1,950 mm driving wheels, Triple Kylchap chimney, and 34 A 1 coal/water tender!
//   - Interactive longitudinal boiler/firebox/cylinder cutaway revealing live GPU burning bituminous
//     coal, glowing Copper firebox & Nicholson thermic syphons, 5.37 m firetubes, Houlet superheater,
//     swirling boiling water, reciprocating HP/LP pistons, coupling rods, and 6-beat Kylchap steam plume!
//   - Zero per-frame mesh rebuilds: ALL 24 wheels (4 coupled 1.95m drivers + 2-axle leading bogie +
//     2-axle trailing truck + 4-axle tender), coupling rods, reciprocating HP/LP pistons, and scrolling
//     standard-gauge rails/sleepers animate directly in the WebGPU vertex shader!
//   - Full Lights-Out Night Run mode (`mainLights = false`): blazing coal firebox, glowing boiler tubes,
//     cab lamp, twin warm golden SNCF headlamps lighting the steel rails, and wheel-slip sparks!

import { ULG_MATERIAL_PBR_WGSL } from '../visualization/ulgMaterialPbrWgsl.js';
import { configureCompatibleWebGpuCanvas } from '../runtime/shared/webgpuCompat.js';
import { resolveDynamicsMaterial } from '../runtime/sph/materialDynamicsBank.js';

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

// ---- Exact SNCF 242 A 1 Wheel Axle Layout (12 Axles = 24 Wheels!) ----
// [x_m, y_m (wheel radius), radiusRatioToDriver (0.975 / r), isDriver]
export const LOCO_242A1_AXLES = Object.freeze([
  // 4 Coupled 1,950 mm (r = 0.975 m) Driving Axles (indices 0..3)
  [-2.75, 0.975, 1.0, 1],
  [-0.70, 0.975, 1.0, 1],
  [ 1.35, 0.975, 1.0, 1],
  [ 3.40, 0.975, 1.0, 1],
  // 2 Leading Bogie Axles (970 mm dia, r = 0.485 m) (indices 4..5)
  [ 4.90, 0.485, 0.975 / 0.485, 0],
  [ 6.35, 0.485, 0.975 / 0.485, 0],
  // 2 Trailing Truck Axles (970 mm & 1,110 mm dia) (indices 6..7)
  [-4.35, 0.485, 0.975 / 0.485, 0],
  [-5.75, 0.555, 0.975 / 0.555, 0],
  // 4 Tender 34 A 1 Bogie Axles (1,000 mm dia, r = 0.50 m) (indices 8..11)
  [-7.55, 0.500, 0.975 / 0.500, 0],
  [-8.95, 0.500, 0.975 / 0.500, 0],
  [-11.15, 0.500, 0.975 / 0.500, 0],
  [-12.55, 0.500, 0.975 / 0.500, 0]
]);

// ---- Procedural Geometry Builders ----
// Vertex layout: 8 floats (32 bytes): [x, y, z, nx, ny, nz, rawTag, heatMask]
//   rawTag = baseMatTag (0..15) + partId * 16
//   partId:
//     0 = Static Locomotive Body, Cutaway Boiler, Firebox, Tender, Rails
//     1 = Scrolling Timber Crossties & Trackside Posts
//     2..13 = Rotating Wheels for Axles 0..11 (exact wheel radius rotation!)
//     14 = Coupling Rods (Starboard +Z, phase 0)
//     15 = Coupling Rods (Port -Z, phase +pi/2)
//     16 = Starboard LP Piston & Crosshead (phase 0)
//     17 = Port LP Piston & Crosshead (phase +pi/2)
//     18 = Inside HP Piston & Crosshead (phase +3*pi/4)

function pushQuad(verts, idx, p0, p1, p2, p3, rawTag, heatMask = 0.0, flip = false) {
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
    verts.push(pts[k][0], pts[k][1], pts[k][2], nx, ny, nz, rawTag, heatMask);
  }
  if (!flip) idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  else idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
}

function pushBox(verts, idx, cx, cy, cz, hx, hy, hz, rawTag, heatMask = 0.0) {
  const x0 = cx - hx, x1 = cx + hx;
  const y0 = cy - hy, y1 = cy + hy;
  const z0 = cz - hz, z1 = cz + hz;
  pushQuad(verts, idx, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], rawTag, heatMask);
  pushQuad(verts, idx, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], rawTag, heatMask);
  pushQuad(verts, idx, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], rawTag, heatMask);
  pushQuad(verts, idx, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], rawTag, heatMask);
  pushQuad(verts, idx, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], rawTag, heatMask);
  pushQuad(verts, idx, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], rawTag, heatMask);
}

// Cylinder along X axis (Boiler barrel, Smokebox, Firetubes, Cylinders, Pistons!)
function pushCylX(verts, idx, x0, x1, cy, cz, r0, r1, segs, angStart, angEnd, rawTag, heatMask = 0.0, capX0 = true, capX1 = true) {
  for (let s = 0; s < segs; s += 1) {
    const a0 = angStart + (s / segs) * (angEnd - angStart);
    const a1 = angStart + ((s + 1) / segs) * (angEnd - angStart);
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const p0 = [x0, cy + r0 * c0, cz + r0 * s0];
    const p1 = [x0, cy + r0 * c1, cz + r0 * s1];
    const p2 = [x1, cy + r1 * c1, cz + r1 * s1];
    const p3 = [x1, cy + r1 * c0, cz + r1 * s0];
    pushQuad(verts, idx, p0, p1, p2, p3, rawTag, heatMask, false);
    if (capX0) pushQuad(verts, idx, [x0, cy, cz], p1, p0, [x0, cy, cz], rawTag, heatMask, false);
    if (capX1) pushQuad(verts, idx, [x1, cy, cz], p3, p2, [x1, cy, cz], rawTag, heatMask, false);
  }
}

// Cylinder along Z axis (Wheels, Axles, Crankpins!)
function pushCylZ(verts, idx, cx, cy, z0, z1, r, segs, rawTag, heatMask = 0.0, capEnds = true) {
  for (let s = 0; s < segs; s += 1) {
    const a0 = (s / segs) * Math.PI * 2;
    const a1 = ((s + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const p0 = [cx + r * c0, cy + r * s0, z0];
    const p1 = [cx + r * c1, cy + r * s1, z0];
    const p2 = [cx + r * c1, cy + r * s1, z1];
    const p3 = [cx + r * c0, cy + r * s0, z1];
    pushQuad(verts, idx, p0, p1, p2, p3, rawTag, heatMask, false);
    if (capEnds) {
      pushQuad(verts, idx, [cx, cy, z0], p1, p0, [cx, cy, z0], rawTag, heatMask, false);
      pushQuad(verts, idx, [cx, cy, z1], p3, p2, [cx, cy, z1], rawTag, heatMask, false);
    }
  }
}

// Vertical Cylinder along Y axis (Steam Dome, Triple Kylchap Chimney, Sand Dome, Safety Valves!)
function pushCylY(verts, idx, cx, y0, y1, cz, r0, r1, segs, rawTag, heatMask = 0.0, capTop = true) {
  for (let s = 0; s < segs; s += 1) {
    const a0 = (s / segs) * Math.PI * 2;
    const a1 = ((s + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const p0 = [cx + r0 * c0, y0, cz + r0 * s0];
    const p1 = [cx + r0 * c1, y0, cz + r0 * s1];
    const p2 = [cx + r1 * c1, y1, cz + r1 * s1];
    const p3 = [cx + r1 * c0, y1, cz + r1 * s0];
    pushQuad(verts, idx, p0, p1, p2, p3, rawTag, heatMask, false);
    if (capTop) pushQuad(verts, idx, [cx, y1, cz], p3, p2, [cx, y1, cz], rawTag, heatMask, false);
  }
}

/**
 * Build the complete 3D Cutaway SNCF 242 A 1 Chapelon Steam Locomotive + 34 A 1 Tender + Track Mesh!
 * `cutawayFrac` in [0..1]:
 *   0.0 = Complete exterior Vert Châtillon express locomotive
 *   0.65 (default) = Deep longitudinal cutaway opening the starboard (+Z) boiler, Copper firebox,
 *                    5.37 m firetubes, Houlet superheater, Triple Kylchap smokebox & LP/HP cylinders!
 */
export function buildLocomotive242A1Mesh(cutawayFrac = 0.72) {
  const verts = [];
  const idx = [];
  const cut = Math.max(0.0, Math.min(1.0, Number(cutawayFrac) ?? 0.72));
  const isCut = cut > 0.08;

  // Starboard (+Z) cutaway angle around X-axis cylinder:
  // In pushCylX: y = cy + r*cos(a), z = cz + r*sin(a) -> a=0 is +Y (top), a=pi/2 is +Z (starboard camera side!), a=pi is -Y, a=3pi/2 is -Z!
  // Open arc centered at a = pi/2 (+Z) spanning `cut * 1.15 * pi`!
  const gapRad = isCut ? (0.35 + cut * 0.72) * Math.PI : 0.0;
  const shellStart = isCut ? (Math.PI * 0.5 + gapRad * 0.5) : 0.0;
  const shellEnd = isCut ? (Math.PI * 2.5 - gapRad * 0.5) : Math.PI * 2.0;

  // ---- 1. Standard-Gauge (1,435 mm) French Mainline Track, Ballast & Scrolling Crossties ----
  // Wide crushed-stone ballast embankment
  pushBox(verts, idx, -2.5, -0.26, 0.0, 28.0, 0.22, 2.65, 7, 0.0);
  // Twin machined steel rails (exact standard gauge z = +-0.7175 m!)
  for (const rz of [-0.7175, 0.7175]) {
    pushBox(verts, idx, -2.5, 0.05, rz, 28.0, 0.065, 0.042, 4, 0.0);
  }
  // Scrolling oak crossties / sleepers (partId = 1 -> translated smoothly by distanceM mod 1.2 m!)
  const PART_TRACK = 16;
  for (let tx = -24.0; tx <= 24.0; tx += 0.75) {
    pushBox(verts, idx, tx, -0.02, 0.0, 0.12, 0.055, 1.32, 8 + PART_TRACK, 0.0);
  }

  // ---- 2. Main Bar Frame Chassis, Buffer Beam & Running Boards ----
  // Twin heavy matte-black steel main frames (x = -6.2 .. +7.2 m)
  pushBox(verts, idx, 0.5, 1.25, -0.58, 6.75, 0.34, 0.07, 1, 0.0);
  if (!isCut) pushBox(verts, idx, 0.5, 1.25, 0.58, 6.75, 0.34, 0.07, 1, 0.0);
  else pushBox(verts, idx, 0.5, 1.25, 0.58, 6.75, 0.14, 0.06, 1, 0.0); // Lowered front frame edge in cutaway!
  // Crimson-red French front buffer beam + spring buffers + twin golden SNCF headlamps!
  pushBox(verts, idx, 7.28, 1.15, 0.0, 0.14, 0.28, 1.48, 5, 0.0);
  for (const bz of [-0.88, 0.88]) {
    pushCylX(verts, idx, 7.36, 7.82, 1.15, bz, 0.11, 0.11, 10, 0, Math.PI * 2, 1, 0.0, false, true);
    pushCylX(verts, idx, 7.80, 7.86, 1.15, bz, 0.21, 0.21, 12, 0, Math.PI * 2, 4, 0.0, true, true);
    // Warm Golden SNCF Headlamps mounted on buffer beam!
    pushCylX(verts, idx, 7.12, 7.46, 1.56, bz, 0.16, 0.16, 12, 0, Math.PI * 2, 1, 0.0, true, false);
    pushCylX(verts, idx, 7.44, 7.49, 1.56, bz, 0.14, 0.14, 12, 0, Math.PI * 2, 9, 1.0, false, true);
  }
  // High-mounted running board along port (-Z) side (and rear/front stubs on cutaway side)
  pushBox(verts, idx, 0.6, 2.02, -1.28, 6.4, 0.045, 0.28, 1, 0.0);
  if (!isCut) pushBox(verts, idx, 0.6, 2.02, 1.28, 6.4, 0.045, 0.28, 1, 0.0);

  // ---- 3. Iconic SNCF 242 A 1 Boiler (Dia 1.92 m, 5.37 m Tube Barrel) + Brass Bands + Smokebox ----
  // Outer Vert Châtillon Dark Brunswick Green Boiler Lagging (x = -4.95 .. +3.25 m, r = 0.99 m, center y = 3.05 m)
  pushCylX(verts, idx, -4.95, 3.25, 3.05, 0.0, 0.99, 0.99, 28, shellStart, shellEnd, 0, 0.0, true, false);
  // Inner Nickel-Steel Boiler Pressure Vessel Shell (r = 0.94 m)
  pushCylX(verts, idx, -2.15, 3.25, 3.05, 0.0, 0.94, 0.94, 28, shellStart, shellEnd, 4, 0.10, false, false);
  // Polished Brass Boiler Bands wrapping the green barrel!
  for (const bx of [-4.70, -3.45, -2.15, -0.75, 0.65, 2.05, 3.18]) {
    pushCylX(verts, idx, bx - 0.04, bx + 0.04, 3.05, 0.0, 1.015, 1.015, 28, shellStart, shellEnd, 2, 0.0, false, false);
  }

  // ---- 4. Copper Inner Firebox (5.0 m^2 Grate), Belpaire Outer Wrapper, Firebrick Arch, Twin Nicholson Syphons & 5.37 m Firetubes ----
  // Outer Vert Châtillon Firebox Wrapper Skirt (extends vertically from boiler down to grate at y=1.60 m!)
  pushBox(verts, idx, -3.55, 2.32, -0.98, 1.42, 0.72, 0.06, 0, 0.0); // Port outer firebox wrapper
  if (!isCut) {
    pushBox(verts, idx, -3.55, 2.32,  0.98, 1.42, 0.72, 0.06, 0, 0.0); // Starboard outer firebox wrapper (seals exterior!)
    pushBox(verts, idx, -2.14, 2.32,  0.0,  0.06, 0.72, 0.98, 0, 0.0); // Throatplate front enclosure
  }
  // Gate 1-2 Copper (matTag = 3) inner firebox walls (back, port side & curved crown sheet!)
  pushBox(verts, idx, -3.55, 2.68, -0.84, 1.38, 0.98, 0.055, 3, 0.72); // Port Copper sidewall
  pushBox(verts, idx, -4.92, 2.68, 0.0, 0.055, 0.98, 0.84, 3, 0.72);   // Copper backhead
  pushBox(verts, idx, -3.55, 3.58, -0.15, 1.38, 0.06, 0.68, 3, 0.85);  // Copper Crown Sheet!
  // Twin Nicholson Thermic Syphons (Chapelon hallmark!) rising diagonally through the firebox!
  for (const sz of [-0.36, 0.24]) {
    pushBox(verts, idx, -3.15, 2.92, sz, 0.68, 0.48, 0.05, 3, 0.90);
  }
  // Glowing Hulson 5.0 m^2 Grate & Refractory Firebrick Arch (matTag = 6 -> live Planck glow!)
  pushBox(verts, idx, -3.58, 1.66, 0.0, 1.34, 0.07, 0.82, 6, 0.52);
  pushBox(verts, idx, -2.62, 2.42, -0.05, 0.48, 0.08, 0.72, 6, 0.78);

  // Rear & Front Steel Tubeplates + 22 Horizontal 5.37 m Steel Firetubes & Upper Houlet Superheater Flues!
  pushCylX(verts, idx, -2.18, -2.10, 3.05, 0.0, 0.93, 0.93, 24, shellStart, shellEnd, 3, 0.55, true, true);
  pushCylX(verts, idx, 3.20, 3.28, 3.05, 0.0, 0.93, 0.93, 24, shellStart, shellEnd, 4, 0.15, true, true);
  const tubeOffsets = [
    [-0.55, -0.45], [-0.55, 0.0], [-0.55, 0.45],
    [-0.25, -0.62], [-0.25, -0.22], [-0.25, 0.22], [-0.25, 0.62],
    [ 0.05, -0.65], [ 0.05, -0.25], [ 0.05, 0.25], [ 0.05, 0.65],
    [ 0.35, -0.52], [ 0.35, -0.15], [ 0.35, 0.18], [ 0.35, 0.52]
  ];
  for (const [ty, tz] of tubeOffsets) {
    // Upper rows = thicker Houlet Superheater flues (brass/alloy sheen), lower rows = steel firetubes!
    const isSup = ty > 0.20;
    pushCylX(verts, idx, -2.12, 3.24, 3.05 + ty, tz, isSup ? 0.062 : 0.042, isSup ? 0.062 : 0.042, 8, 0, Math.PI * 2, isSup ? 2 : 4, isSup ? 0.35 : 0.22, false, false);
  }

  // ---- 5. Matte-Black Smokebox, Triple Kylchap (1K/1C) Chimney, Steam Dome & French Smoke Deflectors ----
  // Matte-black smokebox cylinder (x = +3.25 .. +6.25 m, r = 0.99 m) + domed smokebox door!
  pushCylX(verts, idx, 3.25, 6.18, 3.05, 0.0, 0.99, 0.99, 28, shellStart, shellEnd, 1, 0.0, false, true);
  pushCylX(verts, idx, 6.15, 6.45, 3.05, 0.0, 0.94, 0.52, 24, 0, Math.PI * 2, 1, 0.0, false, true);
  // Polished brass French smokebox dart handles & "242 A 1" front numberplate!
  pushBox(verts, idx, 6.48, 3.05, 0.0, 0.04, 0.14, 0.38, 2, 0.0);

  // Iconic Triple Kylchap (1K/1C) Wide Oval/Triple Chimney (x = +4.45 m, y = 3.92 .. 4.38 m) + Internal Blastpipes!
  for (const kx of [4.08, 4.46, 4.84]) {
    pushCylY(verts, idx, kx, 3.85, 4.38, 0.0, 0.21, 0.23, 14, 1, 0.0, false);
    // Internal brass Kylchap petticoat nozzles visible inside cutaway smokebox!
    pushCylY(verts, idx, kx, 2.35, 3.85, 0.0, 0.11, 0.18, 10, 2, 0.0, false);
  }
  pushCylY(verts, idx, 4.46, 4.32, 4.42, 0.0, 0.52, 0.55, 18, 2, 0.0, false); // Brass chimney cap rim!

  // Streamlined Top Boiler Fairing housing Steam Dome, Sand Dome & ACFI Feedwater Heater!
  pushCylY(verts, idx, 0.35, 3.92, 4.42, 0.0, 0.52, 0.44, 18, 0, 0.0, true);
  pushCylY(verts, idx, 0.35, 4.38, 4.46, 0.0, 0.45, 0.45, 18, 2, 0.0, true); // Brass dome crown!
  pushBox(verts, idx, -0.85, 4.18, 0.0, 1.65, 0.24, 0.42, 0, 0.0); // Chapelon top fairing spine
  // Twin Brass Safety Pop Valves (20.4 bar!) ahead of cab!
  for (const sz of [-0.18, 0.18]) {
    pushCylY(verts, idx, -3.55, 3.95, 4.36, sz, 0.075, 0.065, 10, 2, 0.0, true);
  }

  // Iconic Large French SNCF Smoke Deflectors (Écrans Fumigènes) flanking the Smokebox!
  pushBox(verts, idx, 4.85, 3.15, -1.32, 1.55, 0.92, 0.04, 1, 0.0);
  if (!isCut) {
    pushBox(verts, idx, 4.85, 3.15, 1.32, 1.55, 0.92, 0.04, 1, 0.0);
  } else {
    // Slim top edge outline on starboard side so it frames the silhouette without blocking the cutaway smokebox!
    pushBox(verts, idx, 4.85, 4.02, 1.32, 1.55, 0.06, 0.04, 1, 0.0);
  }

  // ---- 6. Enclosed French Express Cab (x = -6.30 .. -4.95 m) ----
  pushBox(verts, idx, -5.62, 4.26, 0.0, 0.85, 0.07, 1.48, 1, 0.0);  // Curved cab roof
  pushBox(verts, idx, -5.62, 2.95, -1.36, 0.72, 1.24, 0.06, 0, 0.0); // Port cab side (Vert Châtillon!)
  pushBox(verts, idx, -4.96, 3.72, 0.0, 0.06, 0.52, 1.36, 0, 0.0);  // Front cab spectacle plate
  pushBox(verts, idx, -5.62, 1.72, 0.0, 0.78, 0.07, 1.40, 1, 0.0);  // Cab footplate
  if (!isCut) pushBox(verts, idx, -5.62, 2.95, 1.36, 0.72, 1.24, 0.06, 0, 0.0);
  // Warm Brass Cab Ceiling Lamp!
  pushCylY(verts, idx, -5.55, 4.05, 4.20, 0.0, 0.11, 0.08, 10, 9, 0.85, true);

  // ---- 7. 3-Cylinder Compound Engine: 2 Outside LP Cylinders (680x760) + 1 Inside HP Cylinder (600x720)! ----
  // Outside LP Cylinders at x = +5.15 m, y = 0.975 m, z = +-1.12 m (Starboard cylinder cut open so you watch the piston!)
  pushCylX(verts, idx, 4.45, 5.85, 0.975, -1.12, 0.44, 0.44, 18, 0, Math.PI * 2, 1, 0.0, true, true);
  pushCylX(verts, idx, 4.45, 5.85, 0.975,  1.12, 0.44, 0.44, 18, shellStart, shellEnd, 1, 0.0, true, false);
  // Willoteaux Double-Ported Valve Chest atop each LP Cylinder!
  pushCylX(verts, idx, 4.55, 5.75, 1.54, -1.12, 0.22, 0.22, 14, 0, Math.PI * 2, 1, 0.0, true, true);
  pushCylX(verts, idx, 4.55, 5.75, 1.54,  1.12, 0.22, 0.22, 14, shellStart, shellEnd, 2, 0.0, true, false);
  // Inside High-Pressure (HP) Cylinder (600x720 mm) centered between frames at x = +2.35 m, y = 1.15 m, z = 0!
  pushCylX(verts, idx, 1.72, 2.98, 1.15, 0.0, 0.36, 0.36, 16, shellStart, shellEnd, 2, 0.15, true, false);

  // Animated Reciprocating Pistons & Crossheads (partId 16 = Starboard LP, 17 = Port LP, 18 = Inside HP!)
  const PART_PISTON_LP_R = 16 * 16;
  const PART_PISTON_LP_L = 17 * 16;
  const PART_PISTON_HP   = 18 * 16;
  // Starboard LP Piston + Rod + Crosshead
  pushCylX(verts, idx, 5.02, 5.28, 0.975, 1.12, 0.34, 0.34, 14, 0, Math.PI * 2, 4 + PART_PISTON_LP_R, 0.0, true, true);
  pushCylX(verts, idx, 3.65, 5.05, 0.975, 1.12, 0.065, 0.065, 8, 0, Math.PI * 2, 4 + PART_PISTON_LP_R, 0.0, false, false);
  pushBox(verts, idx, 3.62, 0.975, 1.12, 0.20, 0.14, 0.12, 2 + PART_PISTON_LP_R, 0.0);
  // Port LP Piston + Rod + Crosshead
  pushCylX(verts, idx, 5.02, 5.28, 0.975, -1.12, 0.34, 0.34, 14, 0, Math.PI * 2, 4 + PART_PISTON_LP_L, 0.0, true, true);
  pushCylX(verts, idx, 3.65, 5.05, 0.975, -1.12, 0.065, 0.065, 8, 0, Math.PI * 2, 4 + PART_PISTON_LP_L, 0.0, false, false);
  // Inside HP Piston + Rod
  pushCylX(verts, idx, 2.22, 2.48, 1.15, 0.0, 0.29, 0.29, 12, 0, Math.PI * 2, 2 + PART_PISTON_HP, 0.0, true, true);
  pushCylX(verts, idx, 0.95, 2.24, 1.15, 0.0, 0.06, 0.06, 8, 0, Math.PI * 2, 4 + PART_PISTON_HP, 0.0, false, false);

  // ---- 8. ALL 24 Animated Wheels (4 Coupled 1.95 m Drivers + Leading Bogie + Trailing Truck + 34 A 1 Tender!) ----
  for (let ai = 0; ai < LOCO_242A1_AXLES.length; ai += 1) {
    const [ax, r, , isDriver] = LOCO_242A1_AXLES[ai];
    const partWheel = (2 + ai) * 16;
    // Steel Axle Shaft spanning gauge
    pushCylZ(verts, idx, ax, r, -0.78, 0.78, isDriver ? 0.13 : 0.085, 10, 4 + partWheel, 0.0, false);
    for (const side of [-1, 1]) {
      const wz = side * 0.72;
      const wThick = isDriver ? 0.095 : 0.075;
      // Solid Machined Steel Tire Rim & Inner Flange Ring (visibly metallic thick tire!)
      pushCylZ(verts, idx, ax, r, wz - wThick, wz + wThick, r, isDriver ? 28 : 16, 4 + partWheel, 0.0, false);
      pushCylZ(verts, idx, ax, r, wz - wThick * 0.92, wz + wThick * 0.92, r * 0.98, isDriver ? 24 : 14, 4 + partWheel, 0.0, true);
      // Recessed Dark Void Backplate + Authentic Crimson-Red Rim Ring & Radial Spokes!
      pushCylZ(verts, idx, ax, r, wz - wThick * 0.96, wz + wThick * 0.96, r * 0.89, isDriver ? 24 : 14, (isDriver ? 5 : 1) + partWheel, 0.0, true);
      if (isDriver) {
        // Recessed dark interior disc with 12 crisp raised crimson-red spokes for unmistakable rotation!
        pushCylZ(verts, idx, ax, r, wz - wThick * 0.99, wz + wThick * 0.99, r * 0.78, 22, 1 + partWheel, 0.0, true);
        for (let spk = 0; spk < 6; spk += 1) {
          const sa = (spk / 6) * Math.PI;
          const sc = Math.cos(sa), ss = Math.sin(sa);
          const spLen = r * 0.79;
          const spW = 0.036;
          const zFace = wz + side * (wThick * 1.02);
          const dx = spLen * sc, dy = spLen * ss;
          const px = -spW * ss, py = spW * sc;
          pushQuad(verts, idx,
            [ax - dx - px, r - dy - py, zFace],
            [ax + dx - px, r + dy - py, zFace],
            [ax + dx + px, r + dy + py, zFace],
            [ax - dx + px, r - dy + py, zFace],
            5 + partWheel, 0.0, side < 0
          );
        }
      }
      // Polished Brass Hub Boss
      pushCylZ(verts, idx, ax, r, wz - wThick * 1.16, wz + wThick * 1.16, r * 0.24, 12, 2 + partWheel, 0.0, true);
      // Visual Crescent Counterweight & Steel Crankpin Boss on all 4 Driving Wheels so rotation is UNMISTAKABLE!
      if (isDriver) {
        const phaseOff = side > 0 ? 0.0 : Math.PI * 0.5;
        const pinR = 0.38;
        const px = ax + pinR * Math.cos(phaseOff);
        const py = r + pinR * Math.sin(phaseOff);
        pushCylZ(verts, idx, px, py, wz, wz + side * 0.24, 0.095, 10, 4 + partWheel, 0.0, true);
        // Opposite Counterweight Crescent (raised slightly outside spoke plane!)
        const cx = ax - r * 0.54 * Math.cos(phaseOff);
        const cy = r - r * 0.54 * Math.sin(phaseOff);
        pushBox(verts, idx, cx, cy, wz + side * (wThick * 1.04), 0.30, 0.17, 0.035, 5 + partWheel, 0.0);
      } else {
        // High-contrast steel spoke cross-bars on bogie/tender wheels so their faster rotation is super clear!
        pushBox(verts, idx, ax, r, wz + side * (wThick * 1.02), r * 0.74, 0.048, 0.025, 4 + partWheel, 0.0);
        pushBox(verts, idx, ax, r, wz + side * (wThick * 1.02), 0.048, r * 0.74, 0.025, 4 + partWheel, 0.0);
      }
    }
  }

  // Animated Machined Steel Side Coupling Rods linking all 4 Driving Wheels (`partId 14` Starboard, `15` Port!)
  const PART_ROD_R = 14 * 16;
  const PART_ROD_L = 15 * 16;
  pushBox(verts, idx, 0.325, 0.975,  0.94, 3.22, 0.075, 0.042, 4 + PART_ROD_R, 0.0);
  pushBox(verts, idx, 0.325, 0.975, -0.94, 3.22, 0.075, 0.042, 4 + PART_ROD_L, 0.0);
  // Main Connecting Rod Bar + Walschaerts Expansion Link
  pushBox(verts, idx, 2.48, 0.975,  1.06, 1.28, 0.068, 0.038, 4 + PART_ROD_R, 0.0);
  pushBox(verts, idx, 2.48, 0.975, -1.06, 1.28, 0.068, 0.038, 4 + PART_ROD_L, 0.0);

  // ---- 9. SNCF 34 A 1 High-Capacity 4-Axle Bogie Tender (34 m^3 Water + 12 t Coal + Mechanical Stoker!) ----
  // Tender Steel Frame
  pushBox(verts, idx, -10.05, 1.15, 0.0, 3.65, 0.24, 1.38, 1, 0.0);
  // Vert Châtillon Dark Brunswick Green Tender Tank Shell (cut open slightly on starboard to show coal pile!)
  pushBox(verts, idx, -10.05, 2.45, -1.32, 3.55, 1.12, 0.08, 0, 0.0); // Port wall
  pushBox(verts, idx, -13.52, 2.45, 0.0, 0.08, 1.12, 1.32, 0, 0.0);   // Rear wall
  pushBox(verts, idx, -6.58, 2.35, 0.0, 0.08, 1.02, 1.32, 0, 0.0);    // Front coal gate
  if (!isCut) {
    pushBox(verts, idx, -10.05, 2.45, 1.32, 3.55, 1.12, 0.08, 0, 0.0);
  } else {
    pushBox(verts, idx, -10.05, 1.88, 1.32, 3.55, 0.56, 0.08, 0, 0.0); // Low cutaway wall revealing coal & water tank!
  }
  // Heaped Bituminous Coal Bunker inside Tender + Mechanical Stoker Auger Tube feeding forward into Firebox!
  pushBox(verts, idx, -8.55, 3.15, 0.0, 1.85, 0.55, 1.12, 1, 0.0);
  pushCylX(verts, idx, -7.25, -4.85, 1.85, 0.0, 0.16, 0.16, 10, 0, Math.PI * 2, 4, 0.0, false, false);
  // Rear Water Tank Deck & Brass Water Filler Hatch
  pushBox(verts, idx, -11.95, 3.52, 0.0, 1.55, 0.08, 1.28, 0, 0.0);
  pushCylY(verts, idx, -12.45, 3.56, 3.82, 0.0, 0.36, 0.36, 14, 2, 0.0, true);
  // Rear Crimson Buffer Beam
  pushBox(verts, idx, -13.72, 1.15, 0.0, 0.12, 0.26, 1.42, 5, 0.0);

  return {
    vertices: new Float32Array(verts),
    indices: new Uint32Array(idx),
    indexCount: idx.length
  };
}

// ---- Unified WebGPU Shaders for SNCF 242 A 1 ----

const LOCO_RENDER_UNIFORMS_WGSL = /* wgsl */ `
struct LocoRenderUniforms {
  view_proj: mat4x4<f32>,
  cam_pos_time: vec4<f32>,      // xyz = cam pos, w = time_s
  cam_right_scale: vec4<f32>,   // xyz = camera right, w = particle_scale
  cam_up_light: vec4<f32>,      // xyz = camera up, w = paper_light_mode (0/1)
  kinematics: vec4<f32>,        // x = wheel_angle_rad, y = distance_m, z = train_speed_ms, w = firebox_temp_k
  lighting: vec4<f32>,          // x = main_lights (1=Day, 0=Night Run), y = boiler_bar, z = elem_density_scale, w = water_level
  cu_albedo_rough: vec4<f32>,
  cu_f0_metal: vec4<f32>,
  fe_albedo_rough: vec4<f32>,
  fe_f0_metal: vec4<f32>,
  axles: array<vec4<f32>, 12>,  // x = axle_x, y = axle_y (radius), z = angular_ratio, w = is_driver
};
`;

const LOCO_BACKDROP_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${LOCO_RENDER_UNIFORMS_WGSL}
@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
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
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0);
  let dark_bot = ulg_srgb_to_linear(vec3<f32>(0.032, 0.048, 0.075));
  let dark_top = ulg_srgb_to_linear(vec3<f32>(0.085, 0.135, 0.215));
  let paper_bot = ulg_srgb_to_linear(vec3<f32>(0.85, 0.83, 0.78));
  let paper_top = ulg_srgb_to_linear(vec3<f32>(0.95, 0.94, 0.90));
  let day_col = mix(mix(dark_bot, dark_top, smoothstep(0.05, 0.95, y)), mix(paper_bot, paper_top, smoothstep(0.05, 0.95, y)), paper);
  let night_col = vec3<f32>(0.0014, 0.0022, 0.0052) * (0.55 + 0.45 * y);
  return vec4<f32>(mix(night_col, day_col, main_l), 1.0);
}
`;

const LOCO_PBR_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${LOCO_RENDER_UNIFORMS_WGSL}
@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;

struct VsIn { @location(0) pos: vec3<f32>, @location(1) nrm: vec3<f32>, @location(2) tag_heat: vec2<f32> };
struct VsOut { @builtin(position) clip_pos: vec4<f32>, @location(0) world_pos: vec3<f32>, @location(1) world_nrm: vec3<f32>, @location(2) tag_heat: vec2<f32> };

@vertex fn vs_loco(in: VsIn) -> VsOut {
  let raw_tag = i32(round(in.tag_heat.x));
  let part_id = raw_tag / 16;
  let tag = raw_tag - part_id * 16;

  var pos = in.pos;
  var nrm = normalize(in.nrm);
  let wheel_ang = u.kinematics.x;

  if (part_id == 1) {
    // Scrolling oak crossties rushing smoothly backward beneath the moving train!
    let shift = u.kinematics.y - floor(u.kinematics.y / 0.75) * 0.75;
    pos.x = pos.x - shift;
  } else if (part_id >= 2 && part_id <= 13) {
    // Exact radius-matched rotation for ALL 12 axles (24 wheels!)
    let ax = u.axles[part_id - 2];
    let ang = -wheel_ang * ax.z;
    let c = cos(ang);
    let s = sin(ang);
    let dx = pos.x - ax.x;
    let dy = pos.y - ax.y;
    pos.x = ax.x + dx * c - dy * s;
    pos.y = ax.y + dx * s + dy * c;
    let nx = nrm.x * c - nrm.y * s;
    let ny = nrm.x * s + nrm.y * c;
    nrm = vec3<f32>(nx, ny, nrm.z);
  } else if (part_id == 14 || part_id == 15) {
    // Coupling & Main Rods orbiting driving crankpins (quarter-phased 90 deg Starboard vs Port!)
    let phase = select(1.5707963, 0.0, part_id == 14);
    let ang = -wheel_ang + phase;
    pos.x = pos.x + 0.38 * cos(ang);
    pos.y = pos.y + 0.38 * sin(ang);
  } else if (part_id == 16 || part_id == 17) {
    // Reciprocating Outside LP Pistons (760 mm stroke, quartered 90 deg!)
    let phase = select(1.5707963, 0.0, part_id == 16);
    pos.x = pos.x + 0.38 * cos(-wheel_ang + phase);
  } else if (part_id == 18) {
    // Reciprocating Inside HP Piston (720 mm stroke, 135 deg Chapelon 3-cylinder phase!)
    pos.x = pos.x + 0.36 * cos(-wheel_ang + 2.3561945);
  }

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(pos, 1.0);
  out.world_pos = pos;
  out.world_nrm = normalize(nrm);
  out.tag_heat = vec2<f32>(f32(tag), in.tag_heat.y);
  return out;
}

@fragment fn fs_loco(in: VsOut) -> @location(0) vec4<f32> {
  let N = normalize(in.world_nrm);
  let V = normalize(u.cam_pos_time.xyz - in.world_pos);
  let N_eff = select(-N, N, dot(N, V) >= 0.0);
  let tag = i32(round(in.tag_heat.x));
  let heat_mask = clamp(in.tag_heat.y, 0.0, 1.0);
  let fire_k = u.kinematics.w;
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);

  var albedo = ulg_srgb_to_linear(vec3<f32>(0.06, 0.22, 0.13));
  var f0 = vec3<f32>(0.05, 0.07, 0.05);
  var metallic = 0.18;
  var roughness = 0.28;
  var emission = vec3<f32>(0.0);

  if (tag == 0) {
    // SNCF Vert Châtillon Deep Brunswick Green enamel boiler lagging & tender with authentic twin fine gold coachlines on tender/cab!
    let is_tender_cab = select(0.0, 1.0, in.world_pos.x < -4.92);
    let band1 = 1.0 - smoothstep(0.022, 0.045, abs(in.world_pos.y - 2.38));
    let band2 = 1.0 - smoothstep(0.022, 0.045, abs(in.world_pos.y - 1.56));
    let coachline = is_tender_cab * max(band1, band2);
    albedo = mix(
      ulg_srgb_to_linear(vec3<f32>(0.038, 0.185, 0.098)),
      ulg_srgb_to_linear(vec3<f32>(0.82, 0.62, 0.18)),
      coachline * 0.85
    );
    f0 = vec3<f32>(0.05, 0.06, 0.05);
    metallic = mix(0.18, 0.75, coachline);
    roughness = 0.24;
  } else if (tag == 1) {
    // Matte-black wrought-iron smokebox, main frames, smoke deflectors & coal bunker
    albedo = ulg_srgb_to_linear(vec3<f32>(0.055, 0.060, 0.068));
    f0 = vec3<f32>(0.18, 0.20, 0.22);
    metallic = 0.45;
    roughness = 0.46;
  } else if (tag == 2) {
    // Polished Brass Boiler Bands, Dome Rim, Kylchap Cap, Safety Valves & 242 A 1 Nameplate
    albedo = ulg_srgb_to_linear(vec3<f32>(0.88, 0.68, 0.24));
    f0 = vec3<f32>(0.92, 0.74, 0.34);
    metallic = 0.94;
    roughness = 0.18;
  } else if (tag == 3) {
    // Gate 1-2 Copper (Cu) Inner Firebox, Crown Sheet & Twin Nicholson Thermic Syphons!
    albedo = u.cu_albedo_rough.xyz;
    f0 = u.cu_f0_metal.xyz;
    metallic = u.cu_f0_metal.w;
    roughness = clamp(u.cu_albedo_rough.w, 0.18, 0.36);
    let cu_t = 380.0 + heat_mask * max(0.0, fire_k - 420.0) * 0.68;
    emission = ulg_thermal_emission_lin(cu_t, 0.0) * 1.15;
  } else if (tag == 4) {
    // Gate 1-2 Nickel-Steel (Fe) Boiler Shell, Firetubes, Machined Coupling Rods & Steel Rails!
    albedo = u.fe_albedo_rough.xyz;
    f0 = u.fe_f0_metal.xyz;
    metallic = u.fe_f0_metal.w;
    roughness = clamp(u.fe_albedo_rough.w, 0.18, 0.34);
    if (heat_mask > 0.05) {
      let tube_t = 350.0 + heat_mask * max(0.0, fire_k - 450.0) * 0.48;
      emission = ulg_thermal_emission_lin(tube_t, 0.0) * 0.65;
    }
  } else if (tag == 5) {
    // SNCF Crimson-Red Spoked Driving Wheel Centers & Buffer Beams
    albedo = ulg_srgb_to_linear(vec3<f32>(0.58, 0.085, 0.085));
    f0 = vec3<f32>(0.06, 0.04, 0.04);
    metallic = 0.16;
    roughness = 0.34;
  } else if (tag == 6) {
    // Glowing Firebox Grate & Firebrick Arch (Planck blackbody glow directly from live coal fireboxTempK!)
    albedo = ulg_srgb_to_linear(vec3<f32>(0.10, 0.08, 0.07));
    f0 = vec3<f32>(0.04, 0.04, 0.04);
    metallic = 0.05;
    roughness = 0.88;
    emission = ulg_thermal_emission_lin(fire_k * (0.58 + 0.30 * heat_mask), 0.0) * 1.05;
  } else if (tag == 7) {
    // Crushed Stone Track Ballast
    let grain = abs(sin(in.world_pos.x * 14.0) * sin(in.world_pos.z * 16.0));
    albedo = ulg_srgb_to_linear(vec3<f32>(0.22, 0.21, 0.19)) * (0.78 + 0.26 * grain);
    f0 = vec3<f32>(0.03, 0.03, 0.03);
    metallic = 0.0;
    roughness = 0.94;
  } else if (tag == 8) {
    // Creosote Oak Crossties
    albedo = ulg_srgb_to_linear(vec3<f32>(0.16, 0.11, 0.075));
    f0 = vec3<f32>(0.03, 0.03, 0.03);
    metallic = 0.0;
    roughness = 0.88;
  } else if (tag == 9) {
    // Twin Warm Golden SNCF Headlamps & Cab Brass Lamp!
    albedo = vec3<f32>(1.0, 0.90, 0.65);
    emission = vec3<f32>(3.2, 2.35, 1.05) * mix(1.5, 0.85, main_l);
  }

  let hall_scale = mix(0.018, 1.0, main_l);
  let sky_zen = mix(vec3<f32>(0.26, 0.34, 0.44), vec3<f32>(0.92, 0.90, 0.86), light_mode) * hall_scale;
  let sky_hor = mix(vec3<f32>(0.14, 0.18, 0.25), vec3<f32>(0.78, 0.76, 0.72), light_mode) * hall_scale;
  let ground = mix(vec3<f32>(0.05, 0.055, 0.065), vec3<f32>(0.42, 0.40, 0.37), light_mode) * hall_scale;

  let L1 = normalize(vec3<f32>(0.48, 0.76, 0.52));
  let L2 = normalize(vec3<f32>(-0.62, 0.38, -0.58));
  let rad1 = mix(vec3<f32>(2.4, 2.32, 2.18), vec3<f32>(2.1, 2.05, 1.98), light_mode) * hall_scale;
  let rad2 = mix(vec3<f32>(0.68, 0.92, 1.28), vec3<f32>(0.65, 0.72, 0.85), light_mode) * hall_scale;

  var col = ulg_pbr_env_hemi(N_eff, V, albedo, f0, metallic, roughness, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N_eff, V, L1, albedo, f0, metallic, roughness, rad1);
  col = col + ulg_pbr_direct(N_eff, V, L2, albedo, f0, metallic, roughness, rad2);

  // Live Coal Firebox Radiance illuminating the Copper firebox, boiler interior, cab, wheels & ballast!
  let rad_boost = mix(2.35, 1.0, main_l);
  let fire_amp = smoothstep(550.0, 1750.0, fire_k) * rad_boost;
  let to_fire = vec3<f32>(-3.55, 2.25, 0.0) - in.world_pos;
  let d_f = max(0.55, length(to_fire));
  let fire_tint = vec3<f32>(2.25, 0.82, 0.20);
  col = col + ulg_pbr_direct(N_eff, V, to_fire / d_f, albedo, f0, metallic, roughness, fire_tint * (fire_amp * 2.8 / (1.0 + d_f * d_f * 0.16)));

  // Twin Warm Golden SNCF Forward Headlamp Cones illuminating the steel rails & sleepers ahead (x > +7.2 m)!
  let ahead_x = in.world_pos.x - 7.35;
  if (ahead_x > -0.2) {
    let to_lamp = vec3<f32>(7.45, 1.56, 0.0) - in.world_pos;
    let d_l = max(0.5, length(to_lamp));
    let beam_cone = smoothstep(0.45, 0.95, dot(normalize(vec3<f32>(1.0, -0.14, 0.0)), normalize(-to_lamp)));
    let lamp_tint = vec3<f32>(2.4, 1.85, 0.95) * beam_cone * mix(2.6, 0.45, main_l);
    col = col + ulg_pbr_direct(N_eff, V, to_lamp / d_l, albedo, f0, metallic, roughness, lamp_tint / (1.0 + d_l * d_l * 0.045));
  }

  col = col + emission * mix(1.35, 1.0, main_l);
  return vec4<f32>(col, 1.0);
}
`;

// Zero-Copy Multiphase Particles Shader: Burning Coal, Firebox Flames, Boiling Water, Superheated Steam, Kylchap Plume & Sparks!
const LOCO_PARTICLES_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${LOCO_RENDER_UNIFORMS_WGSL}

struct LocoParticle {
  pos_t: vec4<f32>,
  vel_sp: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> parts: array<LocoParticle>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_lpart(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let pt = parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let sp = i32(round(pt.vel_sp.w));
  let temp_k = pt.pos_t.w;
  let life = pt.state.x;
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let dens = clamp(u.cam_right_scale.w, 0.35, 1.25);

  var rad = 0.09;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 1.0;

  if (sp == 0) {
    // Actual Burning Coal Lumps: dark anthracite black -> cherry red -> incandescent orange-white Planck glow!
    rad = 0.115;
    let coal_dark = vec3<f32>(0.04, 0.04, 0.045);
    let planck = ulg_thermal_emission_lin(temp_k + 120.0, 0.0) * 2.6;
    col = coal_dark + planck;
    alpha = 0.85;
    style = 0.0; // Solid glowing coal chunk
  } else if (sp == 1) {
    // Firebox Flames -> Firetube Hot Flue Gas -> Dark Gray Coal Smoke Plume out of Triple Kylchap Chimney!
    let in_plume = pt.pos_t.y > 4.20;
    if (in_plume) {
      let age_h = clamp((pt.pos_t.y - 4.2) / 6.5, 0.0, 1.0);
      rad = 0.32 + age_h * 0.68;
      let smoke_c = mix(vec3<f32>(0.10, 0.11, 0.13), vec3<f32>(0.24, 0.25, 0.28), paper);
      // Warm firebox under-glow on smoke near chimney at night!
      let ember = vec3<f32>(0.55, 0.18, 0.04) * (1.0 - age_h) * (1.0 - main_l);
      col = smoke_c + ember;
      alpha = (0.20 * (1.0 - age_h * 0.55)) * dens;
      style = 1.0;
    } else {
      rad = 0.14;
      let glow = ulg_thermal_emission_lin(temp_k + 160.0, 0.0) * 2.4;
      col = glow + vec3<f32>(0.45, 0.12, 0.02);
      alpha = 0.24 * dens;
      style = 1.0;
    }
  } else if (sp == 2) {
    // Pressurized Liquid Boiler Water & Boiling Bubbles surrounding Firetubes & Nicholson Syphons!
    rad = 0.105;
    let boil_t = clamp(life, 0.0, 1.0);
    let water_c = mix(vec3<f32>(0.08, 0.48, 0.96), vec3<f32>(0.52, 0.94, 1.25), boil_t);
    col = mix(water_c * 1.15, mix(water_c, water_c * 0.72, paper), main_l);
    alpha = 0.22 * dens;
    style = 0.0;
  } else if (sp == 3) {
    // Saturated -> 400 C Superheated Steam -> Cutaway HP/LP Cylinders -> Billowing White Kylchap Steam Plume!
    let in_plume = pt.pos_t.y > 4.18;
    let p_vis = clamp(u.lighting.y / 14.0, 0.08, 1.2);
    if (in_plume) {
      let age_h = clamp((pt.pos_t.y - 4.18) / 7.5, 0.0, 1.0);
      rad = 0.34 + age_h * 0.82;
      let day_st = mix(vec3<f32>(0.90, 0.95, 1.02), vec3<f32>(0.54, 0.62, 0.70), paper);
      let night_st = vec3<f32>(0.45, 0.52, 0.65) + vec3<f32>(0.85, 0.36, 0.10) * (1.0 - age_h);
      col = mix(night_st, day_st, main_l);
      alpha = 0.22 * p_vis * (1.0 - age_h * 0.52) * dens;
    } else {
      // Superheated 400 C steam inside boiler dome, Houlet superheater & cutaway HP/LP cylinders!
      rad = 0.12;
      let sup_t = smoothstep(480.0, 670.0, temp_k);
      col = mix(vec3<f32>(0.72, 0.90, 1.08), vec3<f32>(1.15, 1.05, 1.45), sup_t);
      alpha = 0.22 * p_vis * dens;
    }
    style = 1.0;
  } else {
    // Wheel-Rail Adhesion Slip & Westinghouse Brake Sparks!
    if (life > 0.02) {
      rad = 0.055;
      col = vec3<f32>(2.85, 1.05, 0.18);
      alpha = clamp(life * 1.45, 0.0, 0.85);
      style = 1.0;
    }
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

@fragment fn fs_lpart(in: VsOut) -> @location(0) vec4<f32> {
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
    a = a * (1.0 - smoothstep(0.68, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`;

// Zero-Copy Live Machine Material Thermal & Hoop-Stress Overlay Shader (1 storage buffer <= 8!)
const LOCO_MAT_OVERLAY_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${LOCO_RENDER_UNIFORMS_WGSL}

struct LocoMatElement {
  pos_rad: vec4<f32>,
  nrm_thk: vec4<f32>,
  state: vec4<f32>,   // x = temp_k, y = stress_norm, z = heat_flux, w = damage
  info: vec4<f32>,    // x = mat_id, y = role
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> elems: array<LocoMatElement>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_lmat(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let e = elems[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let temp_k = e.state.x;
  let stress_n = clamp(e.state.y, 0.0, 2.0);
  let dens = clamp(u.lighting.z, 0.20, 1.0);
  let hi_t = smoothstep(520.0, 1050.0, temp_k);
  let hi_s = smoothstep(0.45, 1.05, stress_n);

  let cool_c = vec3<f32>(0.12, 0.62, 0.95);
  let hot_c = vec3<f32>(2.25, 0.72, 0.14);
  let col = mix(cool_c, hot_c, max(hi_t, hi_s));
  let alpha = (0.04 + 0.16 * max(hi_t, hi_s)) * dens;
  let rad = max(0.055, e.pos_rad.w * 0.95);

  let world_pos = e.pos_rad.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_lmat(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  let g = exp(-r2 * 3.6);
  let a = g * in.color_hdr.a;
  return vec4<f32>(in.color_hdr.rgb * a, a);
}
`;

const LOCO_TONEMAP_WGSL = /* wgsl */ `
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

export function createUlgLocomotiveRenderer(device, canvas) {
  const context = canvas.getContext('webgpu');
  if (!context) {
    throw new Error('WebGPU canvas context unavailable for ULG SNCF 242 A 1 renderer');
  }
  const { format } = configureCompatibleWebGpuCanvas(context, device, { preferCopySrc: true });
  const hdrFormat = 'rgba16float';
  const depthFormat = 'depth24plus';

  const cuM = resolveDynamicsMaterial('Cu');
  const feM = resolveDynamicsMaterial('Fe');

  // Uniform size: 64 (mat4) + 9*16 (vec4s) + 12*16 (axles) = 400 bytes -> 400 B (100 floats, 16-byte aligned!)
  const uniformBuf = device.createBuffer({
    label: 'loco-render-uniforms',
    size: 400,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });

  const bgLayout0 = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }]
  });
  const bg0 = device.createBindGroup({
    layout: bgLayout0,
    entries: [{ binding: 0, resource: { buffer: uniformBuf } }]
  });
  const partBgLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const tonemapBgLayout = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } }
    ]
  });
  const linearSampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });

  const backdropMod = device.createShaderModule({ code: LOCO_BACKDROP_WGSL });
  const backdropPipe = device.createRenderPipeline({
    label: 'loco-backdrop',
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgLayout0] }),
    vertex: { module: backdropMod, entryPoint: 'vs_backdrop' },
    fragment: { module: backdropMod, entryPoint: 'fs_backdrop', targets: [{ format: hdrFormat }] },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'always' }
  });

  const locoMod = device.createShaderModule({ code: LOCO_PBR_WGSL });
  const locoPipe = device.createRenderPipeline({
    label: 'loco-pbr',
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgLayout0] }),
    vertex: {
      module: locoMod,
      entryPoint: 'vs_loco',
      buffers: [{
        arrayStride: 32,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x3' },
          { shaderLocation: 2, offset: 24, format: 'float32x2' }
        ]
      }]
    },
    fragment: { module: locoMod, entryPoint: 'fs_loco', targets: [{ format: hdrFormat }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: 'less' }
  });

  const partMod = device.createShaderModule({ code: LOCO_PARTICLES_WGSL });
  const partPipe = device.createRenderPipeline({
    label: 'loco-particles',
    layout: device.createPipelineLayout({ bindGroupLayouts: [partBgLayout] }),
    vertex: { module: partMod, entryPoint: 'vs_lpart' },
    fragment: {
      module: partMod,
      entryPoint: 'fs_lpart',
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

  const matMod = device.createShaderModule({ code: LOCO_MAT_OVERLAY_WGSL });
  const matOverlayPipe = device.createRenderPipeline({
    label: 'loco-mat-overlay',
    layout: device.createPipelineLayout({ bindGroupLayouts: [partBgLayout] }),
    vertex: { module: matMod, entryPoint: 'vs_lmat' },
    fragment: {
      module: matMod,
      entryPoint: 'fs_lmat',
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

  const tonemapMod = device.createShaderModule({ code: LOCO_TONEMAP_WGSL });
  const tonemapPipe = device.createRenderPipeline({
    label: 'loco-tonemap',
    layout: device.createPipelineLayout({ bindGroupLayouts: [tonemapBgLayout] }),
    vertex: { module: tonemapMod, entryPoint: 'vs_tonemap' },
    fragment: { module: tonemapMod, entryPoint: 'fs_tonemap', targets: [{ format }] }
  });

  let hdrTex = null; let hdrView = null;
  let depthTex = null; let depthView = null;
  let tonemapBg = null;
  let curW = 0; let curH = 0;

  let locoVbo = null; let locoIbo = null; let locoIndexCount = 0; let locoCutKey = '';
  const partBgMap = new WeakMap();
  const matBgMap = new WeakMap();

  function ensureRenderTargets(w, h) {
    if (w === curW && h === curH && hdrTex && depthTex) return;
    curW = w; curH = h;
    try { hdrTex?.destroy(); } catch {}
    try { depthTex?.destroy(); } catch {}
    hdrTex = device.createTexture({ label: 'loco-hdr', size: [w, h], format: hdrFormat, usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING });
    hdrView = hdrTex.createView();
    depthTex = device.createTexture({ label: 'loco-depth', size: [w, h], format: depthFormat, usage: GPUTextureUsage.RENDER_ATTACHMENT });
    depthView = depthTex.createView();
    tonemapBg = device.createBindGroup({
      layout: tonemapBgLayout,
      entries: [
        { binding: 0, resource: hdrView },
        { binding: 1, resource: linearSampler }
      ]
    });
  }

  function ensureLocoMesh(cutawayFrac) {
    const key = String(Math.round(cutawayFrac * 20));
    if (key === locoCutKey && locoVbo && locoIbo) return;
    locoCutKey = key;
    const mesh = buildLocomotive242A1Mesh(cutawayFrac);
    try { locoVbo?.destroy(); } catch {}
    try { locoIbo?.destroy(); } catch {}
    locoVbo = device.createBuffer({ label: 'loco-vbo', size: Math.max(32, mesh.vertices.byteLength), usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    locoIbo = device.createBuffer({ label: 'loco-ibo', size: Math.max(16, mesh.indices.byteLength), usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(locoVbo, 0, mesh.vertices);
    device.queue.writeBuffer(locoIbo, 0, mesh.indices);
    locoIndexCount = mesh.indexCount;
  }

  const cuAlb = (cuM.albedoLinear || [0.76, 0.30, 0.14]).map(Number);
  const cuF0 = (cuM.f0Rgb || [0.94, 0.62, 0.54]).map(Number);
  const feAlb = (feM.albedoLinear || [0.46, 0.48, 0.52]).map((v) => Number(v) * 0.85);
  const feF0 = (feM.f0Rgb || [0.68, 0.70, 0.74]).map(Number);

  function render({
    session,
    camera,
    cutawayFrac = 0.72,
    showMaterialOverlay = false,
    lightMode = false,
    mainLights = true,
    timeS = 0
  }) {
    if (!session) return;
    const w = Math.max(64, canvas.width | 0);
    const h = Math.max(64, canvas.height | 0);
    ensureRenderTargets(w, h);
    ensureLocoMesh(cutawayFrac);

    const tel = session.getTelemetry();
    const eye = [
      camera.target[0] + camera.distance * Math.cos(camera.pitch) * Math.sin(camera.yaw),
      camera.target[1] + camera.distance * Math.sin(camera.pitch),
      camera.target[2] + camera.distance * Math.cos(camera.pitch) * Math.cos(camera.yaw)
    ];

    const view = mat4LookAt(eye, camera.target, [0, 1, 0]);
    const proj = mat4Perspective((40 * Math.PI) / 180, w / h, 0.15, 240.0);
    const vp = mat4Mul(proj, view);
    const camRight = [view[0], view[4], view[8]];
    const camUp = [view[1], view[5], view[9]];

    const partDensity = Math.max(0.35, Math.min(1.15, Math.sqrt(12288 / Math.max(4096, session.particleCount))));
    const matDensity = Math.max(0.22, Math.min(1.0, Math.sqrt(2048 / Math.max(1024, session.materialElementCount))));

    const uBuf = new Float32Array(100);
    uBuf.set(vp, 0);
    uBuf.set([eye[0], eye[1], eye[2], timeS], 16);
    uBuf.set([camRight[0], camRight[1], camRight[2], partDensity], 20);
    uBuf.set([camUp[0], camUp[1], camUp[2], lightMode ? 1.0 : 0.0], 24);
    uBuf.set([tel.wheelAngleRad, tel.distanceKm * 1000.0, tel.speedMs, tel.fireboxTempK], 28);
    uBuf.set([mainLights ? 1.0 : 0.0, tel.boilerPressureGaugeBar, matDensity, tel.boilerWaterLevelFrac], 32);
    uBuf.set([cuAlb[0], cuAlb[1], cuAlb[2], Number(cuM.roughness) || 0.24], 36);
    uBuf.set([cuF0[0], cuF0[1], cuF0[2], Number(cuM.metallic) || 0.96], 40);
    uBuf.set([feAlb[0], feAlb[1], feAlb[2], Number(feM.roughness) || 0.26], 44);
    uBuf.set([feF0[0], feF0[1], feF0[2], Number(feM.metallic) || 0.90], 48);
    for (let i = 0; i < 12; i += 1) {
      uBuf.set(LOCO_242A1_AXLES[i], 52 + i * 4);
    }
    device.queue.writeBuffer(uniformBuf, 0, uBuf);

    const pBuf = session.getResidentParticlesBuffer();
    let pBg = partBgMap.get(pBuf);
    if (!pBg) {
      pBg = device.createBindGroup({
        layout: partBgLayout,
        entries: [
          { binding: 0, resource: { buffer: uniformBuf } },
          { binding: 1, resource: { buffer: pBuf } }
        ]
      });
      partBgMap.set(pBuf, pBg);
    }

    let mBg = null;
    if (showMaterialOverlay) {
      const mBuf = session.getResidentMaterialElementsBuffer();
      mBg = matBgMap.get(mBuf);
      if (!mBg) {
        mBg = device.createBindGroup({
          layout: partBgLayout,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: mBuf } }
          ]
        });
        matBgMap.set(mBuf, mBg);
      }
    }

    const enc = device.createCommandEncoder({ label: 'loco-242a1-render' });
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

    if (locoVbo && locoIbo && locoIndexCount > 0) {
      pass1.setPipeline(locoPipe);
      pass1.setBindGroup(0, bg0);
      pass1.setVertexBuffer(0, locoVbo);
      pass1.setIndexBuffer(locoIbo, 'uint32');
      pass1.drawIndexed(locoIndexCount);
    }

    pass1.setPipeline(partPipe);
    pass1.setBindGroup(0, pBg);
    pass1.draw(6, session.particleCount);

    if (showMaterialOverlay && mBg) {
      pass1.setPipeline(matOverlayPipe);
      pass1.setBindGroup(0, mBg);
      pass1.draw(6, session.materialElementCount);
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
    for (const r of [uniformBuf, hdrTex, depthTex, locoVbo, locoIbo]) {
      try { r?.destroy(); } catch {}
    }
  }

  return Object.freeze({ render, dispose });
}

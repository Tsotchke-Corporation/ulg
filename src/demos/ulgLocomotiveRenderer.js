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
import { packUlgMaterialPbrPaletteFloat32 } from '../runtime/material/ulgEngineeringMaterialResolver.js';
import { bindSurfaceMeshToSolidCells } from '../runtime/solid/machineSolidAssemblyCompiler.js';
import { createMachineSolidRendererWebGpu } from '../runtime/solid/machineSolidRenderWgsl.js';

// Canonical ULG Gate 1-2 engineering material tags mapped 1:1 to locomotive mesh matTag [0..9]
export const LOCOMOTIVE_PBR_MATERIAL_IDS = Object.freeze([
  'Cr2O3_enamel',     // 0: SNCF Vert Chatillon Chromium-Oxide Green Enamel (Cr2O3)
  'Fe3O4',            // 1: Magnetite-Blackened Wrought Iron Smokebox, Frames & Deflectors (Fe3O4/Fe)
  'Cu70Zn30',         // 2: Hume-Rothery Cartridge Brass Bands, Kylchap Cap & Coachlines (Cu-30%Zn)
  'Cu',               // 3: OFHC Copper Inner Firebox, Crown Sheet & Nicholson Syphons (Cu)
  'Fe97Ni3',          // 4: Chapelon Nickel-Steel Boiler Shell, Firetubes, Rods & Rails (Fe-3%Ni-0.5%C)
  'Fe2O3_enamel',     // 5: Hematite Iron-Oxide Crimson Spoked Driving Wheels & Buffer Beam (Fe2O3)
  'Firebrick',        // 6: Aluminosilicate Firebox Grate & Firebrick Arch (Al2O3-SiO2-C)
  'Ballast',          // 7: Crushed Granite/Quartzite Mainline Track Ballast (SiO2-Al2O3-Fe3O4)
  'CreosoteOak',      // 8: Creosote-Treated Oak Railway Crossties (C6H10O5)
  'TungstenFilament'  // 9: Incandescent Tungsten Headlamp Lens (W-SiO2)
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
//     0 = Static Locomotive Body, Cutaway Boiler, Firebox, Tender, Rails, Slidebars & Reversing Shaft Bracket
//     1 = Scrolling Timber Crossties & Trackside Posts
//     2..13 = Rotating Wheels for Axles 0..11 (exact wheel radius rotation!)
//     14 = Side Coupling Rod (Starboard +Z, phase 0)
//     15 = Side Coupling Rod (Port -Z, phase +pi/2)
//     16 = Starboard LP Piston, Piston Rod, Crosshead & Drop Arm (exact slider-crank, phase 0)
//     17 = Port LP Piston, Piston Rod, Crosshead & Drop Arm (exact slider-crank, phase +pi/2)
//     18 = Inside HP Piston & Rod (exact slider-crank, phase +3*pi/4)
//     19/20 = Articulated Main Connecting Rod (R/L, pin-exact from Main Crankpin to Crosshead!)
//     21/22 = Walschaerts Return / Eccentric Crank (R/L, bolted 90 deg behind Main Crankpin!)
//     23/24 = Walschaerts Eccentric Rod (R/L, pin-exact circle-circle to Expansion Link foot!)
//     25/26 = Walschaerts Slotted Expansion Link (R/L, rocking on frame trunnion!)
//     27/28 = Walschaerts Radius Bar & Die Block (R/L, slides in Link Slot with live Cutoff lever!)
//     29/30 = Walschaerts Union Link (R/L, Crosshead drop arm -> Combination Lever bottom!)
//     31/32 = Walschaerts Combination Lever (R/L, lap-and-lead superposition -> Piston Valve!)
//     33/34 = Walschaerts Reversing Lifting Link (R/L, lifts Radius Bar with live Cutoff!)
//     35/36 = Willoteaux Double-Ported Piston Valve Spool & Valve Stem (R/L, inside cutaway steam chest!)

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
  // Outside LP Cylinders centered over leading bogie at x = 4.72 .. 6.12 m, y = 0.975 m, z = +-1.12 m
  // (giving full unobstructed clearance behind cylinder for the 10-link Walschaerts Combination Lever & Union Link!)
  pushCylX(verts, idx, 4.72, 6.12, 0.975, -1.12, 0.44, 0.44, 18, 0, Math.PI * 2, 1, 0.0, true, true);
  pushCylX(verts, idx, 4.72, 6.12, 0.975,  1.12, 0.44, 0.44, 18, shellStart, shellEnd, 1, 0.0, true, false);
  // Machined rear & front cast cylinder end-cover heads (visible inside cutaway) + rear/front steam port passages!
  pushCylX(verts, idx, 4.72, 4.82, 0.975,  1.12, 0.43, 0.43, 18, 0, Math.PI * 2, 1, 0.0, true, true);
  pushCylX(verts, idx, 6.02, 6.12, 0.975,  1.12, 0.43, 0.43, 18, 0, Math.PI * 2, 1, 0.0, true, true);
  // Vertical Rear & Front Steam Admission/Exhaust Port Ducts linking Willoteaux Valve Chest -> LP Bore + Smokebox Steam Pipe!
  for (const side of [-1, 1]) {
    const zCyl = side * 1.12;
    const zBack = side * 0.96;
    pushBox(verts, idx, 4.92, 1.32, zBack, 0.055, 0.20, 0.08, 2, 0.0); // Rear steam port duct
    pushBox(verts, idx, 5.92, 1.32, zBack, 0.055, 0.20, 0.08, 2, 0.0); // Front steam port duct
    pushBox(verts, idx, 5.42, 1.98, zBack * 0.85, 0.10, 0.34, 0.09, 4, 0.0); // Superheated steam/exhaust saddle duct
    if (!isCut || side < 0) {
      pushCylY(verts, idx, 5.42, 1.72, 2.38, zCyl * 0.88, 0.10, 0.11, 10, 1, 0.0, false);
    }
  }
  // Willoteaux Double-Ported Valve Chest atop each LP Cylinder (x = 4.78 .. 6.02 m, y = 1.54 m)!
  pushCylX(verts, idx, 4.78, 6.02, 1.54, -1.12, 0.22, 0.22, 14, 0, Math.PI * 2, 1, 0.0, true, true);
  pushCylX(verts, idx, 4.78, 6.02, 1.54,  1.12, 0.22, 0.22, 14, shellStart, shellEnd, 2, 0.0, true, false);
  // Inside High-Pressure (HP) Cylinder (600x720 mm) centered between frames at x = +2.35 m, y = 1.15 m, z = 0!
  pushCylX(verts, idx, 1.72, 2.98, 1.15, 0.0, 0.36, 0.36, 16, shellStart, shellEnd, 2, 0.15, true, false);

  // Animated Reciprocating Pistons, Crossheads & Drop Arms (partId 16 = Starboard LP, 17 = Port LP, 18 = Inside HP!)
  // Static twin machined steel Slidebars & Valve-Gear Expansion Link Bracket on both sides!
  for (const side of [-1, 1]) {
    const zCyl = side * 1.12;
    const zGear = side * 1.24;
    // Upper & Lower Machined Steel Crosshead Slidebars (x = 3.05 .. 4.72 m)
    pushBox(verts, idx, 3.88, 1.155, zCyl, 0.84, 0.032, 0.055, 4, 0.0);
    pushBox(verts, idx, 3.88, 0.795, zCyl, 0.84, 0.032, 0.055, 4, 0.0);
    // Slidebar rear support yoke & Walschaerts Expansion Link Trunnion Bracket (mounted FROM ABOVE clear of Main Rod!)
    pushBox(verts, idx, 2.86, 1.76, side * 1.12, 0.11, 0.28, 0.10, 1, 0.0);
    pushCylZ(verts, idx, 2.86, 1.48, side * 1.12, zGear + side * 0.06, 0.055, 10, 2, 0.0, true);
    // Reversing Weighbar Shaft Boss above Radius Bar (x = 3.55, y = 1.88)
    pushCylZ(verts, idx, 3.55, 1.88, side * 1.08, zGear + side * 0.05, 0.052, 10, 1, 0.0, true);
  }

  const PART_PISTON_LP_R = 16 * 16;
  const PART_PISTON_LP_L = 17 * 16;
  const PART_PISTON_HP   = 18 * 16;
  // Starboard & Port LP Pistons, Piston Rods, Brass Crossheads & Crosshead Drop Arms (centered at x_ch0 = 3.62 m!)
  for (const [side, pPart] of [[1, PART_PISTON_LP_R], [-1, PART_PISTON_LP_L]]) {
    const zCyl = side * 1.12;
    const zGear = side * 1.24;
    pushCylX(verts, idx, 5.28, 5.56, 0.975, zCyl, 0.34, 0.34, 14, 0, Math.PI * 2, 4 + pPart, 0.0, true, true);
    pushCylX(verts, idx, 3.62, 5.30, 0.975, zCyl, 0.062, 0.062, 8, 0, Math.PI * 2, 4 + pPart, 0.0, false, false);
    // Crosshead slipper block sliding strictly inside upper/lower slidebars + wrist pin boss
    pushBox(verts, idx, 3.62, 0.975, zCyl, 0.20, 0.145, 0.095, 2 + pPart, 0.0);
    pushCylZ(verts, idx, 3.62, 0.975, zCyl - side * 0.06, zCyl + side * 0.11, 0.065, 10, 4 + pPart, 0.0, true);
    // Crosshead Drop Arm (reaches down 0.26 m to Union Link pin at y = 0.715 m!)
    pushBox(verts, idx, 3.62, 0.845, zGear, 0.036, 0.145, 0.026, 4 + pPart, 0.0);
    pushCylZ(verts, idx, 3.62, 0.715, zGear - 0.032, zGear + 0.032, 0.040, 8, 2 + pPart, 0.0, true);
  }
  // Inside HP Piston + Rod
  pushCylX(verts, idx, 2.22, 2.48, 1.15, 0.0, 0.29, 0.29, 12, 0, Math.PI * 2, 2 + PART_PISTON_HP, 0.0, true, true);
  pushCylX(verts, idx, 0.95, 2.24, 1.15, 0.0, 0.06, 0.06, 8, 0, Math.PI * 2, 4 + PART_PISTON_HP, 0.0, false, false);

  // Reciprocating Willoteaux Double-Ported Piston Valve Spools & Valve Stems inside Steam Chest (y = 1.54 m!)
  const PART_VALVE_R = 35 * 16;
  const PART_VALVE_L = 36 * 16;
  for (const [side, vPart] of [[1, PART_VALVE_R], [-1, PART_VALVE_L]]) {
    const zCyl = side * 1.12;
    const zGear = side * 1.24;
    // Twin brass/steel piston valve spools (rear & front admission heads) + central valve spindle!
    pushCylX(verts, idx, 5.02, 5.20, 1.54, zCyl, 0.165, 0.165, 12, 0, Math.PI * 2, 2 + vPart, 0.0, true, true);
    pushCylX(verts, idx, 5.60, 5.78, 1.54, zCyl, 0.165, 0.165, 12, 0, Math.PI * 2, 2 + vPart, 0.0, true, true);
    pushCylX(verts, idx, 4.30, 5.82, 1.54, zCyl, 0.042, 0.042, 8, 0, Math.PI * 2, 4 + vPart, 0.0, true, true);
    // Valve stem crosshead guide bridging out to Combination Lever pin (x0 = 4.30, y = 1.54, zGear)
    pushBox(verts, idx, 4.30, 1.54, 0.5 * (zCyl + zGear), 0.055, 0.055, 0.09, 4 + vPart, 0.0);
  }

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
        // Main Driver Axle 2 crankpin extends outboard through Side Rod (0.92), Main Rod (1.07), and Return Crank (1.24)!
        const pinLen = ai === 2 ? 0.54 : 0.24;
        pushCylZ(verts, idx, px, py, wz, wz + side * pinLen, 0.095, 10, 4 + partWheel, 0.0, true);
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

  // ---- 8b. Exact Articulated Side Coupling Rods, Slider-Crank Main Rods & Full 10-Link Walschaerts Valve Gear! ----
  // Side Coupling Rods (`partId 14` Starboard, `15` Port): pure circular crankpin translation keeping bar horizontal!
  const PART_ROD_R = 14 * 16;
  const PART_ROD_L = 15 * 16;
  for (const [side, rPart] of [[1, PART_ROD_R], [-1, PART_ROD_L]]) {
    const zCoup = side * 0.92;
    // Main fluted side-rod bar spanning all 4 driving axles (-2.75 .. +3.40 -> center 0.325, halfLen 3.20)
    pushBox(verts, idx, 0.325, 0.975, zCoup, 3.20, 0.064, 0.032, 4 + rPart, 0.0);
    // Brass big-end bearing bosses at each of the 4 driving wheel crankpins!
    for (let ai = 0; ai < 4; ai += 1) {
      const ax = LOCO_242A1_AXLES[ai][0];
      pushBox(verts, idx, ax, 0.975, zCoup, 0.13, 0.095, 0.044, 2 + rPart, 0.0);
    }
  }

  // Helper: push a canonical pin-to-pin articulated bar in normalized local coords:
  //   x in [0..1] maps along (Pin A -> Pin B) in `vs_loco`, y = perpendicular half-width [m], z = world z!
  const pushArticulatedLink = (partId, zCenter, halfWidthY, halfThickZ, matTag, endBossTag = 2) => {
    const pOff = partId * 16;
    // Fluted bar spanning t = [0.0 .. 1.0]
    pushBox(verts, idx, 0.50, 0.0, zCenter, 0.52, halfWidthY, halfThickZ, matTag + pOff, 0.0);
    // Machined pin-eye bearing bosses at t = 0.0 (Pin A) and t = 1.0 (Pin B)!
    pushBox(verts, idx, 0.0, 0.0, zCenter, 0.045, halfWidthY * 1.48, halfThickZ * 1.28, endBossTag + pOff, 0.0);
    pushBox(verts, idx, 1.0, 0.0, zCenter, 0.045, halfWidthY * 1.48, halfThickZ * 1.28, endBossTag + pOff, 0.0);
  };

  for (const [side, isRight] of [[1, true], [-1, false]]) {
    const zMain = side * 1.07;
    const zGear = side * 1.24;
    const o = isRight ? 0 : 1;
    // 1. Main Connecting Rod (Main Driver Axle 2 Crankpin -> Sliding Crosshead Wrist Pin!)
    pushArticulatedLink(19 + o, zMain, 0.072, 0.036, 4, 2);
    // 2. Return / Eccentric Crank (bolted 90 deg behind Main Crankpin!)
    pushArticulatedLink(21 + o, zGear, 0.046, 0.026, 4, 2);
    // 3. Eccentric Rod (Eccentric Pin -> Expansion Link Bottom Foot!)
    pushArticulatedLink(23 + o, zGear, 0.032, 0.020, 4, 2);
    // 4. Curved Slotted Expansion Link (rocking on stationary frame Trunnion!)
    pushArticulatedLink(25 + o, zGear, 0.068, 0.028, 2, 4);
    // 5. Radius Bar & Die Block (Die Block inside Link Slot -> Combination Lever Top Pin; rises/falls with Cutoff!)
    pushArticulatedLink(27 + o, zGear + side * 0.035, 0.034, 0.020, 4, 2);
    // 6. Union Link (Crosshead Drop Arm -> Combination Lever Bottom Pin!)
    pushArticulatedLink(29 + o, zGear, 0.028, 0.018, 4, 2);
    // 7. Combination Lever (Bottom Union Pin -> Valve Stem Pin -> Top Radius-Bar Pin!)
    pushArticulatedLink(31 + o, zGear + side * 0.035, 0.036, 0.022, 4, 2);
    // 8. Reversing Lifting Link (Weighbar Reversing Arm -> Radius Bar hanger, visually showing cutoff notch!)
    pushArticulatedLink(33 + o, zGear + side * 0.055, 0.024, 0.016, 2, 1);
  }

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
  valve_ctrl: vec4<f32>,        // x = cutoff_frac [-0.75..0.75], y = regulator_frac, z = stress_overlay_01, w = solid_disp_scale (>0 = live SOL-4 skin!)
  // 10 ULG Gate 1-2 derived engineering PBR materials (2 vec4/tag: [albedo_lin.rgb, rough], [f0.rgb, metal])!
  mat_pbr: array<vec4<f32>, 20>,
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

struct SolidCellState {
  s0: vec4<f32>, // x = temp_k, y = melt_h, z = damage_01, w = oxide_f
  s1: vec4<f32>, // x = regime (0=solid, 1=melted, 2=fractured), y = vm_mpa, z = hoop_mpa, w = strain_norm
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
// Live GPU Rigid-Body Pose Buffer populated directly by the 6-Chamber Steam P-V + XPBD Multi-Body Physics Solver!
// ZERO scripted animations & ZERO kinematic trig equations in the vertex shader!
@group(0) @binding(1) var<storage, read> mech_bodies: array<vec4<f32>>;
@group(1) @binding(0) var<storage, read> vert_cell_idx: array<u32>;
struct SolidFeaNode {
  rest_m: vec4<f32>,
  disp_t: vec4<f32>,
  h_mat: vec4<f32>,
};

@group(1) @binding(1) var<storage, read> solid_states: array<SolidCellState>;
@group(1) @binding(2) var<storage, read> solid_tet_idx: array<vec4<u32>>;
@group(1) @binding(3) var<storage, read> solid_nodes: array<SolidFeaNode>;

struct VsIn { @location(0) pos: vec3<f32>, @location(1) nrm: vec3<f32>, @location(2) tag_heat: vec2<f32> };
struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_nrm: vec3<f32>,
  @location(2) tag_heat: vec2<f32>,
  @location(3) solid_meta: vec4<f32>, // x = temp_k, y = strain_norm, z = damage_01, w = regime
};

fn loco_vm_heatmap(t_in: f32) -> vec3<f32> {
  let t = clamp(t_in, 0.0, 1.0);
  let c0 = vec3<f32>(0.04, 0.30, 0.88);
  let c1 = vec3<f32>(0.05, 0.82, 0.60);
  let c2 = vec3<f32>(0.96, 0.82, 0.08);
  let c3 = vec3<f32>(1.38, 0.14, 0.04);
  if (t < 0.33) { return mix(c0, c1, t / 0.33); }
  if (t < 0.67) { return mix(c1, c2, (t - 0.33) / 0.34); }
  return mix(c2, c3, (t - 0.67) / 0.33);
}

fn map_pin_to_pin(p_local: vec3<f32>, n_local: vec3<f32>, a: vec2<f32>, b: vec2<f32>) -> array<vec3<f32>, 2> {
  let d = b - a;
  let len = max(1e-4, length(d));
  let ux = d / len;
  let uy = vec2<f32>(-ux.y, ux.x);
  let p2 = a + ux * (p_local.x * len) + uy * p_local.y;
  let n2 = vec2<f32>(n_local.x * ux.x + n_local.y * uy.x, n_local.x * ux.y + n_local.y * uy.y);
  return array<vec3<f32>, 2>(vec3<f32>(p2.x, p2.y, p_local.z), vec3<f32>(n2.x, n2.y, n_local.z));
}

@vertex fn vs_loco(in: VsIn, @builtin(vertex_index) vid: u32) -> VsOut {
  let raw_tag = i32(round(in.tag_heat.x));
  let part_id = raw_tag / 16;
  let tag = raw_tag - part_id * 16;

  var pos = in.pos;
  var nrm = normalize(in.nrm);
  var s_meta = vec4<f32>(300.0, 0.0, 0.0, 0.0);

  // Direct 3D Volumetric T4 Continuum Live Vertex Skinning (pos += disp & real breach holes ALWAYS ON!)
  let is_boiler_solid = (part_id == 0) && (tag == 0 || tag == 3 || tag == 4) && (pos.x >= -7.5 && pos.x <= 3.3 && pos.y >= 1.75);
  if (u.valve_ctrl.w > 0.5 && is_boiler_solid) {
    let n_idx = max(1u, arrayLength(&vert_cell_idx));
    let n_st = max(1u, arrayLength(&solid_states));
    let cid_raw = vert_cell_idx[min(vid, n_idx - 1u)];
    if (cid_raw < n_st) {
      let cs = solid_states[cid_raw];
      s_meta = vec4<f32>(cs.s0.x, cs.s1.w, cs.s0.z, cs.s1.x);
      let n_ti = max(1u, arrayLength(&solid_tet_idx));
      let n_nd = max(1u, arrayLength(&solid_nodes));
      let ti = solid_tet_idx[min(cid_raw, n_ti - 1u)];
      let d_avg = 0.25 * (
        solid_nodes[min(ti.x, n_nd - 1u)].disp_t.xyz +
        solid_nodes[min(ti.y, n_nd - 1u)].disp_t.xyz +
        solid_nodes[min(ti.z, n_nd - 1u)].disp_t.xyz +
        solid_nodes[min(ti.w, n_nd - 1u)].disp_t.xyz
      );
      let xray_on = u.valve_ctrl.z > 0.5;
      let d_scale = select(1.0, 18.0, xray_on);
      let d_len = length(d_avg);
      if (d_len > 1e-7) {
        pos = pos + (d_avg / d_len) * min(0.32, d_len * d_scale);
      }
    }
  }

  if (part_id == 1) {
    // Oak crossties scrolling by live physics-integrated train displacement
    pos.x = pos.x - mech_bodies[1].x;
  } else if (part_id >= 2 && part_id <= 13) {
    // All 12 wheelsets rotated strictly from Newton-Euler wheel rigid-body pose [ax, ay, cos_a, sin_a]
    let m = mech_bodies[u32(part_id)];
    let dx = pos.x - m.x;
    let dy = pos.y - m.y;
    pos.x = m.x + dx * m.z - dy * m.w;
    pos.y = m.y + dx * m.w + dy * m.z;
    let nx = nrm.x * m.z - nrm.y * m.w;
    let ny = nrm.x * m.w + nrm.y * m.z;
    nrm = vec3<f32>(nx, ny, nrm.z);
  } else if ((part_id >= 14 && part_id <= 18) || (part_id >= 35 && part_id <= 36)) {
    // XPBD-solved Side Coupling Rods (14/15), LP/HP Pistons & Crossheads (16..18), and Willoteaux Piston Valves (35/36)!
    let m = mech_bodies[u32(part_id)];
    pos.x = pos.x + m.x;
    pos.y = pos.y + m.y;
  } else if (part_id >= 19 && part_id <= 34) {
    // XPBD-solved Articulated 2-Pin Rigid Bars: Main Rods, Eccentric Cranks/Rods, Expansion Links, Radius Bars, Union/Combination/Lifting Links!
    let m = mech_bodies[u32(part_id)];
    let mapped = map_pin_to_pin(pos, nrm, m.xy, m.zw);
    pos = mapped[0];
    nrm = mapped[1];
  }

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(pos, 1.0);
  out.world_pos = pos;
  out.world_nrm = normalize(nrm);
  out.tag_heat = vec2<f32>(f32(tag), in.tag_heat.y);
  out.solid_meta = s_meta;
  return out;
}

@fragment fn fs_loco(in: VsOut) -> @location(0) vec4<f32> {
  // Real in-place physical melting (dry Cu firebox) or boiler fracture ablation!
  if (u.valve_ctrl.w > 0.5 && in.solid_meta.w > 0.85) {
    discard;
  }
  let N = normalize(in.world_nrm);
  let V = normalize(u.cam_pos_time.xyz - in.world_pos);
  let N_eff = select(-N, N, dot(N, V) >= 0.0);
  let tag = i32(round(in.tag_heat.x));
  let heat_mask = clamp(in.tag_heat.y, 0.0, 1.0);
  let fire_k = u.kinematics.w;
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);

  // Strictly consume ULG Gate 1-2 derived PBR palette (u.mat_pbr[tag*2 .. tag*2+1]) — ZERO hardcoded material colors!
  let m_idx = min(9u, u32(max(0, tag)));
  let p_alb = u.mat_pbr[m_idx * 2u];
  let p_f0  = u.mat_pbr[m_idx * 2u + 1u];
  var albedo = p_alb.xyz;
  var roughness = clamp(p_alb.w, 0.08, 0.96);
  var f0 = p_f0.xyz;
  var metallic = clamp(p_f0.w, 0.0, 0.98);
  var emission = vec3<f32>(0.0);

  if (tag == 0) {
    // SNCF Vert Châtillon Cr2O3 Enamel with twin ULG Cartridge Brass (Cu70Zn30, tag 2) coachlines on tender/cab!
    let is_tender_cab = select(0.0, 1.0, in.world_pos.x < -4.92);
    let band1 = 1.0 - smoothstep(0.022, 0.045, abs(in.world_pos.y - 2.38));
    let band2 = 1.0 - smoothstep(0.022, 0.045, abs(in.world_pos.y - 1.56));
    let coachline = is_tender_cab * max(band1, band2);
    let brass_alb = u.mat_pbr[4].xyz;
    let brass_f0 = u.mat_pbr[5].xyz;
    albedo = mix(albedo, brass_alb, coachline * 0.85);
    f0 = mix(f0, brass_f0, coachline * 0.85);
    metallic = mix(metallic, u.mat_pbr[5].w, coachline * 0.85);
  } else if (tag == 3) {
    // Gate 1-2 OFHC Copper (Cu) Inner Firebox, Crown Sheet & Twin Nicholson Thermic Syphons + Planck thermal emission!
    let cu_t = 380.0 + heat_mask * max(0.0, fire_k - 420.0) * 0.68;
    emission = ulg_thermal_emission_lin(cu_t, 0.0) * 1.15;
  } else if (tag == 4) {
    // Gate 1-2 Chapelon Nickel-Steel (Fe97Ni3) Boiler Shell, Firetubes, Machined Rods & Rails!
    if (heat_mask > 0.05) {
      let tube_t = 350.0 + heat_mask * max(0.0, fire_k - 450.0) * 0.48;
      emission = ulg_thermal_emission_lin(tube_t, 0.0) * 0.65;
    }
  } else if (tag == 6) {
    // Glowing Aluminosilicate Firebox Grate & Firebrick Arch (Planck blackbody glow directly from live coal fireboxTempK!)
    emission = ulg_thermal_emission_lin(fire_k * (0.58 + 0.30 * heat_mask), 0.0) * 1.05;
  } else if (tag == 7) {
    // Crushed Granite/Quartzite Track Ballast micro-grain variation
    let grain = abs(sin(in.world_pos.x * 14.0) * sin(in.world_pos.z * 16.0));
    albedo = albedo * (0.78 + 0.26 * grain);
  } else if (tag == 9) {
    // Incandescent Tungsten (W) Headlamp Filament & Cab Brass Lamp via canonical Planck blackbody emission!
    emission = ulg_thermal_emission_lin(2650.0, 0.0) * mix(1.65, 0.90, main_l);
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

  // Live Stage 3D Per-Cell Boiler/Firebox Thermal Glow & Conformed Inline Von Mises Stress X-Ray!
  if (u.valve_ctrl.w > 0.5 && (tag == 0 || tag == 3 || tag == 4) && in.world_pos.x >= -7.5 && in.world_pos.x <= 3.3 && in.world_pos.y >= 1.75) {
    if (in.solid_meta.x > 820.0) {
      emission = max(emission, ulg_thermal_emission_lin(in.solid_meta.x, 0.0) * 1.45);
    }
    let s_gain = clamp(u.valve_ctrl.z, 0.0, 1.0);
    if (s_gain > 0.01) {
      let strain_n = clamp(in.solid_meta.y, 0.0, 1.5);
      let st_col = loco_vm_heatmap(strain_n * 0.85);
      albedo = mix(albedo, st_col, 0.68 * s_gain);
      emission = emission + st_col * (0.22 + 0.50 * clamp(strain_n, 0.0, 1.0)) * s_gain;
    }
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

  if (sp == 0 || sp == 2 || pt.pos_t.y < -10.0) {
    alpha = 0.0;
  } else if (sp == 1) {
    // Exterior Triple Kylchap Chimney Multi-Species Flue Plume:
    // Color & opacity driven directly by LIVE GPU soot_frac (pt.state.y) + NO2/SO2 trace tint (pt.state.w)!
    let emit_s = clamp(pt.state.z, 0.0, 1.4);
    let soot_f = clamp(pt.state.y, 0.0, 1.0);
    let nox_tint = clamp(pt.state.w, 0.0, 1.0);
    if (emit_s > 0.03 && pt.pos_t.y > 4.20) {
      let age_h = clamp((pt.pos_t.y - 4.2) / 6.5, 0.0, 1.0);
      rad = 0.30 + age_h * 0.66;
      // Clean lean CO2/N2/H2O exhaust is translucent light gray; rich O2-starved C soot + CO turns dense charcoal-black!
      let clean_col = mix(vec3<f32>(0.36, 0.40, 0.46), vec3<f32>(0.48, 0.52, 0.58), paper);
      let rich_soot = mix(vec3<f32>(0.025, 0.025, 0.03), vec3<f32>(0.09, 0.09, 0.10), paper);
      let amber_nox = vec3<f32>(0.46, 0.28, 0.10) * nox_tint * 0.45;
      let smoke_c = mix(clean_col, rich_soot, soot_f) + amber_nox;
      let ember = ulg_thermal_emission_lin(temp_k, 0.0) * (1.0 - age_h) * (1.0 - main_l);
      col = smoke_c + ember;
      alpha = ((0.14 + 0.24 * soot_f) * min(1.0, emit_s) * (1.0 - age_h * 0.55)) * dens;
      style = 1.0;
    }
  } else if (sp == 3) {
    // Exterior 4-Beat LP Exhaust Steam & Safety-Valve Plume (strictly live GPU LP blast & safety valves!)
    let emit_st = clamp(pt.state.z, 0.0, 1.5);
    let in_plume = pt.pos_t.y > 4.18;
    let p_vis = clamp(u.lighting.y / 14.0, 0.0, 1.2) * min(1.0, emit_st);
    if (p_vis > 0.02 && in_plume) {
      let age_h = clamp((pt.pos_t.y - 4.18) / 7.5, 0.0, 1.0);
      rad = 0.32 + age_h * 0.78;
      let day_st = mix(vec3<f32>(0.90, 0.95, 1.02), vec3<f32>(0.54, 0.62, 0.70), paper);
      let night_st = vec3<f32>(0.45, 0.52, 0.65) + ulg_thermal_emission_lin(1150.0, 0.0) * 0.35 * (1.0 - age_h);
      col = mix(night_st, day_st, main_l);
      alpha = 0.22 * p_vis * (1.0 - age_h * 0.52) * dens;
      style = 1.0;
    }
  } else {
    // Wheel-Rail Coulomb Slip & Brake Friction Sparks — pure ULG Planck blackbody emission!
    if (life > 0.02) {
      rad = 0.055;
      col = ulg_thermal_emission_lin(max(700.0, temp_k), 0.0) * 2.8;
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

// Zero-Copy ULG Core Gate 2 Chemistry (`C + O2 -> CO2`) + WCSPH `H2O` Boiling Firebox/Boiler Shader!
// Reads directly from `hybridRigidSphDynamicsGpu.js`'s resident `world_parts`, `local_parts`, and `materials`!
const LOCO_CORE_DYNAMICS_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${LOCO_RENDER_UNIFORMS_WGSL}

struct CoreWorldPart {
  pos_r: vec4<f32>,   // xyz = world pos, w = radius
  vel_b: vec4<f32>,   // xyz = vel, w = body_id
  thermo: vec4<f32>,  // x = temp_k, y = melt_frac, z = damage, w = regime (0=rigid, 1=sph_liq, 2=solid, 3=vapor)
};

struct CoreLocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,   // x = body_id, y = mass, z = mat_id (0..14 Gate 1-2 multi-species!), w = rest_vol
};

struct CoreMatRow {
  mech: vec4<f32>,
  thermo: vec4<f32>,  // x = melt_k, y = boil_k, z = cp, w = k_therm
  phase: vec4<f32>,
  albedo_met: vec4<f32>, // xyz = ULG derived linear albedo, w = metallic
  f0_rough: vec4<f32>,
  opt_mech: vec4<f32>,
  em_props: vec4<f32>,
  shock_wet: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<CoreWorldPart>;
@group(0) @binding(2) var<storage, read> local_parts: array<CoreLocalPart>;
@group(0) @binding(3) var<storage, read> core_mats: array<CoreMatRow>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
  @location(2) style: f32,
};

@vertex fn vs_core_dyn(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let wp = world_parts[iid];
  let lp = local_parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let mat_id = min(u32(round(lp.pmeta.z)), arrayLength(&core_mats) - 1u);
  let mat_row = core_mats[mat_id];
  let reg = u32(round(wp.thermo.w));
  let temp_k = wp.thermo.x;
  let melt_f = wp.thermo.y;
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;

  var rad = max(0.06, wp.pos_r.w * 1.18);
  var col = vec3<f32>(0.0);
  var alpha = 0.0;
  var style = 0.0;

  // Cull parked dormant open-system reserve slots cleanly!
  let parked_gas = (wp.pos_r.x > 3.08 && temp_k < 330.0 && reg == 3u && length(wp.vel_b.xyz) < 0.02);
  let parked_res = (mat_id == 5u && reg == 3u && wp.pos_r.y > 3.74 && wp.pos_r.x > 2.75 && length(wp.vel_b.xyz) < 0.02);

  if (!parked_gas && !parked_res) {
    let lut_albedo = mat_row.albedo_met.rgb;
    if (mat_id == 0u) {
      // Bituminous Coal / Char (C) or entrained black soot (dmg > 1.5) -> ULG albedo + Planck incandescence!
      let is_soot = wp.thermo.z > 1.5;
      rad = wp.pos_r.w * select(1.28, 1.45, is_soot);
      let planck = ulg_thermal_emission_lin(temp_k, 0.0) * select(2.8, 1.2, is_soot);
      col = lut_albedo * 0.35 + planck;
      alpha = select(0.94, 0.55, is_soot);
      style = select(0.0, 1.0, is_soot);
    } else if (mat_id == 3u) {
      // Static Gate 1-2 Copper Crown Sheet & Nicholson Thermic Syphons (real LUT albedo + Planck glow!)
      rad = wp.pos_r.w * 1.02;
      let cu_planck = ulg_thermal_emission_lin(temp_k, 0.0) * 2.4;
      col = lut_albedo * mix(0.45, 1.0, main_l) + cu_planck;
      alpha = 0.62;
      style = 0.0;
    } else if (mat_id == 4u) {
      // Static Gate 1-2 Nickel-Steel 5.37 m Firetubes & Immersion Risers (real LUT albedo + Planck glow!)
      rad = wp.pos_r.w * 0.96;
      let fe_planck = ulg_thermal_emission_lin(temp_k, 0.0) * 1.8;
      col = lut_albedo * mix(0.42, 0.92, main_l) + fe_planck;
      alpha = 0.50;
      style = 0.0;
    } else if (mat_id == 5u) {
      // Real WCSPH Liquid Boiler H2O & Rising Boiled Steam Vapor (or hot CH4/H2 flue H2O!)
      if (reg == 3u) {
        rad = wp.pos_r.w * 1.42;
        let st_c = mix(vec3<f32>(0.85, 0.96, 1.15), vec3<f32>(0.58, 0.72, 0.85), paper);
        col = mix(st_c * 0.75, st_c * 1.15, main_l) + ulg_thermal_emission_lin(temp_k, 0.0) * 0.8;
        alpha = 0.52;
        style = 1.0;
      } else {
        rad = wp.pos_r.w * 1.15;
        let boil_frac = clamp(melt_f - 1.0, 0.0, 1.0);
        let w_col = mix(lut_albedo * vec3<f32>(0.35, 0.85, 1.35), vec3<f32>(0.48, 0.94, 1.25), boil_frac);
        col = mix(w_col * 0.95, mix(w_col, w_col * 0.75, paper), main_l);
        alpha = 0.44;
        style = 0.0;
      }
    } else if (reg == 2u || reg == 0u) {
      // Inert Silica Mineral Ash / Clinker (SiO2) on Hulson grate!
      rad = wp.pos_r.w * 0.95;
      col = lut_albedo * mix(0.35, 0.85, main_l) + ulg_thermal_emission_lin(temp_k, 0.0) * 1.4;
      alpha = 0.82;
      style = 0.0;
    } else {
      // Multi-Species Firebox Flame & Flue Exhaust Gases (O2, N2, CO2, CO, CH4, H2, S, SO2, NO, NO2)!
      // Luminous thermal Planck emission for hot reacting flames/exhaust + faint LUT tint for cold intake O2/N2
      let is_hot = smoothstep(380.0, 880.0, temp_k);
      rad = wp.pos_r.w * mix(0.85, 1.48, is_hot);
      let planck = ulg_thermal_emission_lin(temp_k, 0.0) * 2.4;
      // Blue-cyan CO/CH4/H2 flame chemiluminescence when reacting > 700 K; amber NO2 trace tint; cool air O2/N2 tint
      let is_blue_flame = (mat_id == 6u || mat_id == 7u || mat_id == 10u);
      let blue_chem = select(vec3<f32>(0.0), vec3<f32>(0.18, 0.48, 1.15) * is_hot * 0.65, is_blue_flame);
      let is_amber_nox = (mat_id == 12u || mat_id == 13u || mat_id == 11u);
      let amber_gas = select(vec3<f32>(0.0), vec3<f32>(0.55, 0.30, 0.08) * 0.5, is_amber_nox);
      let cold_tint = mix(lut_albedo * 0.45, vec3<f32>(0.22, 0.56, 0.88), select(0.0, 0.75, mat_id == 1u));
      col = mix(cold_tint, planck + blue_chem + amber_gas, is_hot);
      alpha = mix(0.14, 0.36, is_hot);
      style = 1.0;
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

@fragment fn fs_core_dyn(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  var col = in.color_hdr.rgb;
  var a = in.color_hdr.a;
  if (in.style > 0.5) {
    let g = exp(-r2 * 2.8) * (1.0 - r2);
    a = a * g;
  } else {
    let nz = sqrt(max(0.0, 1.0 - r2));
    let n = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
    let diff = max(0.32, dot(n, normalize(vec3<f32>(0.42, 0.74, 0.52))));
    let spec = pow(max(0.0, dot(n, normalize(vec3<f32>(0.35, 0.65, 0.68)))), 22.0) * 0.35;
    col = col * diff + vec3<f32>(spec);
    a = a * (1.0 - smoothstep(0.68, 1.0, r2));
  }
  return vec4<f32>(col * a, a);
}
`;

// Zero-Copy Live 3D Kinetic Cylinder Steam Particles Shader!
// Reads directly from `locomotiveSteamXpbdGpu.js`'s resident `cyl_parts` buffer (1 storage buffer <= 8)!
// Visualizes real 3D steam parcels waiting in the cutaway Willoteaux Steam Chest, pouring through the
// open valve ports, hammering the moving iron pistons (hot high-P -> cooler expanded cyan-white),
// and venting upward through the exhaust ports toward the Triple Kylchap blastpipe!
const LOCO_CYL_STEAM_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${LOCO_RENDER_UNIFORMS_WGSL}

struct CylSteamPart {
  pos_temp: vec4<f32>,  // xyz = 3D world pos (m), w = live kinetic+internal temp_k
  vel_eint: vec4<f32>,  // xyz = 3D velocity (m/s), w = internal specific energy
  pinfo: vec4<f32>,     // x = state (0=chest, 1=in_chamber, 2=exhaust), y = ch_id, z = press_vis, w = mass
};

@group(0) @binding(0) var<uniform> u: LocoRenderUniforms;
@group(0) @binding(1) var<storage, read> cyl_parts: array<CylSteamPart>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_cyl_steam(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let pt = cyl_parts[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let st = i32(round(pt.pinfo.x));
  let temp_k = pt.pos_temp.w;
  let vis_p = clamp(pt.pinfo.z, 0.0, 1.25);
  let main_l = clamp(u.lighting.x, 0.0, 1.0);
  let paper = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let dens = clamp(u.cam_right_scale.w, 0.35, 1.15);

  var rad = 0.045;
  var col = vec3<f32>(0.0);
  var alpha = 0.0;

  if (st == 0) {
    // Pressurized superheated steam waiting in cutaway Willoteaux Steam Chest above brass valve spools
    if (vis_p > 0.03) {
      rad = 0.046;
      let hot_c = mix(vec3<f32>(1.05, 0.92, 1.48), vec3<f32>(0.58, 0.50, 0.82), paper);
      col = mix(hot_c * 0.95, hot_c * 1.24, main_l);
      alpha = 0.16 * min(1.0, vis_p) * dens;
    }
  } else if (st == 1) {
    // Active 3D kinetic steam parcels colliding with the moving rigid piston inside the cylinder bore!
    // Color physically encodes live adiabatic temperature & pressure (hot high-P -> cool expanded cyan!)
    let t_hot = smoothstep(415.0, 635.0, temp_k);
    let p_hi = smoothstep(0.05, 0.65, vis_p);
    rad = 0.054 + 0.026 * p_hi;
    let cool_st = mix(vec3<f32>(0.36, 0.78, 1.12), vec3<f32>(0.22, 0.52, 0.76), paper);
    let hot_st = mix(vec3<f32>(1.65, 1.32, 0.98), vec3<f32>(0.85, 0.66, 0.44), paper);
    let base_c = mix(cool_st, hot_st, t_hot);
    col = mix(base_c * 1.15, base_c * 1.22, main_l);
    alpha = (0.07 + 0.28 * p_hi) * dens;
  } else {
    // Steam parcels physically venting UPWARD out the open exhaust port toward Kylchap blastpipe!
    if (vis_p > 0.02) {
      rad = 0.072;
      let exh_c = mix(vec3<f32>(0.82, 0.96, 1.20), vec3<f32>(0.48, 0.62, 0.74), paper);
      col = mix(exh_c * 0.80, exh_c * 1.10, main_l);
      alpha = 0.26 * min(1.0, vis_p) * dens;
    }
  }

  let world_pos = pt.pos_temp.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(col, alpha);
  return out;
}

@fragment fn fs_cyl_steam(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color_hdr.a <= 0.004) { discard; }
  let g = exp(-r2 * 2.8) * (1.0 - r2);
  let a = in.color_hdr.a * g;
  return vec4<f32>(in.color_hdr.rgb * a, a);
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

  // Pack all 10 ULG Gate 1-2 engineering PBR materials once (20 vec4s = 80 floats = 320 B)!
  const locoPbrPalette = packUlgMaterialPbrPaletteFloat32(LOCOMOTIVE_PBR_MATERIAL_IDS);

  // Uniform size: 64 (mat4) + 6*16 (vec4s) + 20*16 (mat_pbr) = 480 bytes (120 floats, 16-byte aligned!)
  const uniformBuf = device.createBuffer({
    label: 'loco-render-uniforms',
    size: 480,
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
  const solidSkinBgLayout = device.createBindGroupLayout({
    label: 'loco-solid-skin-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const dummyCellIdxBuf = device.createBuffer({ label: 'loco-dummy-cell-idx', size: 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const dummySolidStateBuf = device.createBuffer({ label: 'loco-dummy-solid-state', size: 32, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const dummyTetIdxBuf = device.createBuffer({ label: 'loco-dummy-tet-idx', size: 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const dummyNodeBuf = device.createBuffer({ label: 'loco-dummy-solid-node', size: 48, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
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
  const coreDynBgLayout = device.createBindGroupLayout({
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
    layout: device.createPipelineLayout({ bindGroupLayouts: [partBgLayout, solidSkinBgLayout] }),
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

  const coreDynMod = device.createShaderModule({ code: LOCO_CORE_DYNAMICS_WGSL });
  const coreDynPipe = device.createRenderPipeline({
    label: 'loco-core-dynamics-sph',
    layout: device.createPipelineLayout({ bindGroupLayouts: [coreDynBgLayout] }),
    vertex: { module: coreDynMod, entryPoint: 'vs_core_dyn' },
    fragment: {
      module: coreDynMod,
      entryPoint: 'fs_core_dyn',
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

  const cylSteamMod = device.createShaderModule({ code: LOCO_CYL_STEAM_WGSL });
  const cylSteamPipe = device.createRenderPipeline({
    label: 'loco-cyl-steam-kinetic',
    layout: device.createPipelineLayout({ bindGroupLayouts: [partBgLayout] }),
    vertex: { module: cylSteamMod, entryPoint: 'vs_cyl_steam' },
    fragment: {
      module: cylSteamMod,
      entryPoint: 'fs_cyl_steam',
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
  const machineSolidRenderer = createMachineSolidRendererWebGpu(device, { colorFormat: hdrFormat, depthFormat, label: 'loco-machine-solids-render' });

  let hdrTex = null; let hdrView = null;
  let depthTex = null; let depthView = null;
  let tonemapBg = null;
  let curW = 0; let curH = 0;

  let locoVbo = null; let locoIbo = null; let locoCellIdxBuf = null; let locoIndexCount = 0; let locoCutKey = '';
  let locoVertsCache = null; let locoBoundSolidSession = null;
  const mechBgMap = new WeakMap();
  const partBgMap = new WeakMap();
  const cylSteamBgMap = new WeakMap();
  const coreDynBgMap = new WeakMap();
  const matBgMap = new WeakMap();
  const solidSkinBgCache = new WeakMap();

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

  const LOCO_ROLE_MAP = { 0: 0, 4: 0, 3: 1 };

  function ensureLocoMesh(cutawayFrac, solidSession = null) {
    const key = String(Math.round(cutawayFrac * 20));
    const meshChanged = key !== locoCutKey || !locoVbo || !locoIbo;
    if (meshChanged) {
      locoCutKey = key;
      const mesh = buildLocomotive242A1Mesh(cutawayFrac);
      locoVertsCache = mesh.vertices;
      locoBoundSolidSession = null;
      try { locoVbo?.destroy(); } catch {}
      try { locoIbo?.destroy(); } catch {}
      locoVbo = device.createBuffer({ label: 'loco-vbo', size: Math.max(32, mesh.vertices.byteLength), usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
      locoIbo = device.createBuffer({ label: 'loco-ibo', size: Math.max(16, mesh.indices.byteLength), usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
      device.queue.writeBuffer(locoVbo, 0, mesh.vertices);
      device.queue.writeBuffer(locoIbo, 0, mesh.indices);
      locoIndexCount = mesh.indexCount;
    }
    if (solidSession && solidSession.assembly && locoVertsCache && (meshChanged || locoBoundSolidSession !== solidSession)) {
      locoBoundSolidSession = solidSession;
      const cellMap = bindSurfaceMeshToSolidCells(locoVertsCache, solidSession.assembly, {
        strideFloats: 8,
        roleMap: LOCO_ROLE_MAP
      });
      try { locoCellIdxBuf?.destroy(); } catch {}
      locoCellIdxBuf = device.createBuffer({
        label: 'loco-solid-cell-idx',
        size: Math.max(16, cellMap.byteLength),
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
      });
      device.queue.writeBuffer(locoCellIdxBuf, 0, cellMap);
    }
  }

  function resolveSolidSkinBg(solidSession) {
    if (!solidSession || !locoCellIdxBuf || typeof solidSession.getResidentSolidRenderBuffers !== 'function') {
      return dummySolidSkinBg;
    }
    const bufs = solidSession.getResidentSolidRenderBuffers();
    const stateBuffer = bufs?.tetStateBuf || bufs?.stateBuf || bufs?.stateBuffer;
    const tetIdxBuffer = bufs?.tetIdxBuf || dummyTetIdxBuf;
    const nodeBuffer = bufs?.nodeBuf || dummyNodeBuf;
    if (!stateBuffer) return dummySolidSkinBg;
    let sub = solidSkinBgCache.get(locoCellIdxBuf);
    if (!sub) {
      sub = new WeakMap();
      solidSkinBgCache.set(locoCellIdxBuf, sub);
    }
    let bg = sub.get(stateBuffer);
    if (!bg) {
      bg = device.createBindGroup({
        layout: solidSkinBgLayout,
        entries: [
          { binding: 0, resource: { buffer: locoCellIdxBuf } },
          { binding: 1, resource: { buffer: stateBuffer } },
          { binding: 2, resource: { buffer: tetIdxBuffer } },
          { binding: 3, resource: { buffer: nodeBuffer } }
        ]
      });
      sub.set(stateBuffer, bg);
    }
    return bg;
  }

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
    const solidSession = session.getMachineSolidSession?.() || null;
    ensureLocoMesh(cutawayFrac, solidSession);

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

    const uBuf = new Float32Array(120);
    uBuf.set(vp, 0);
    uBuf.set([eye[0], eye[1], eye[2], timeS], 16);
    uBuf.set([camRight[0], camRight[1], camRight[2], partDensity], 20);
    uBuf.set([camUp[0], camUp[1], camUp[2], lightMode ? 1.0 : 0.0], 24);
    uBuf.set([tel.wheelAngleRad, tel.distanceKm * 1000.0, tel.speedMs, tel.fireboxTempK], 28);
    uBuf.set([mainLights ? 1.0 : 0.0, tel.boilerPressureGaugeBar, matDensity, tel.boilerWaterLevelFrac], 32);
    const hasLiveSolids = Boolean(solidSession && locoCellIdxBuf);
    uBuf.set([
      Number(tel.cutoffFrac ?? 0.35),
      Number(tel.regulatorFrac ?? 0.72),
      showMaterialOverlay ? 1.0 : 0.0,
      hasLiveSolids ? (showMaterialOverlay ? 22.0 : 4.0) : 0.0
    ], 36);
    uBuf.set(locoPbrPalette, 40);
    device.queue.writeBuffer(uniformBuf, 0, uBuf);
    const activeSolidSkinBg = resolveSolidSkinBg(solidSession);

    const mechBuf = session.getResidentMechBodiesBuffer();
    let locoBg = mechBgMap.get(mechBuf);
    if (!locoBg) {
      locoBg = device.createBindGroup({
        layout: partBgLayout,
        entries: [
          { binding: 0, resource: { buffer: uniformBuf } },
          { binding: 1, resource: { buffer: mechBuf } }
        ]
      });
      mechBgMap.set(mechBuf, locoBg);
    }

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

    let cylSteamBg = null;
    const cylSBuf = session.getResidentCylSteamBuffer?.();
    if (cylSBuf && session.cylSteamParticleCount > 0) {
      cylSteamBg = cylSteamBgMap.get(cylSBuf);
      if (!cylSteamBg) {
        cylSteamBg = device.createBindGroup({
          layout: partBgLayout,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: cylSBuf } }
          ]
        });
        cylSteamBgMap.set(cylSBuf, cylSteamBg);
      }
    }

    let coreDynBg = null;
    const coreWBuf = session.getResidentCoreWorldParticlesBuffer?.();
    const coreLBuf = session.getResidentCoreLocalParticlesBuffer?.();
    const coreLutBuf = session.getResidentCoreMaterialLutBuffer?.();
    if (coreWBuf && coreLBuf && coreLutBuf && session.coreParticleCount > 0) {
      coreDynBg = coreDynBgMap.get(coreWBuf);
      if (!coreDynBg) {
        coreDynBg = device.createBindGroup({
          layout: coreDynBgLayout,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: coreWBuf } },
            { binding: 2, resource: { buffer: coreLBuf } },
            { binding: 3, resource: { buffer: coreLutBuf } }
          ]
        });
        coreDynBgMap.set(coreWBuf, coreDynBg);
      }
    }

    let mBg = null;
    if (showMaterialOverlay && typeof session.getResidentMaterialElementsBuffer === 'function') {
      const mBuf = session.getResidentMaterialElementsBuffer();
      if (mBuf) {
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
      pass1.setBindGroup(0, locoBg);
      pass1.setBindGroup(1, activeSolidSkinBg);
      pass1.setVertexBuffer(0, locoVbo);
      pass1.setIndexBuffer(locoIbo, 'uint32');
      pass1.drawIndexed(locoIndexCount);
    }

    if (coreDynBg && session.coreParticleCount > 0) {
      pass1.setPipeline(coreDynPipe);
      pass1.setBindGroup(0, coreDynBg);
      pass1.draw(6, session.coreParticleCount);
    }

    if (cylSteamBg && session.cylSteamParticleCount > 0) {
      pass1.setPipeline(cylSteamPipe);
      pass1.setBindGroup(0, cylSteamBg);
      pass1.draw(6, session.cylSteamParticleCount);
    }

    pass1.setPipeline(partPipe);
    pass1.setBindGroup(0, pBg);
    pass1.draw(6, session.particleCount);

    // Direct 3D Volumetric T4 Continuum Mesh + Live Colliding Debris Renderer:
    // Renders the ACTUAL deformed 3D tetrahedral Fe97Ni3 boiler & Cu firebox continuum mesh in Stress X-Ray
    // AND live 3D colliding molten Cu droplets (regime 1) & burst Fe97Ni3 shards (regime 2) at all times!
    if (solidSession) {
      machineSolidRenderer.drawMachineSolids(pass1, solidSession, {
        viewProj: vp,
        eye,
        camRight,
        camUp,
        timeS,
        dispExag: showMaterialOverlay ? 24.0 : 4.0,
        drawVolumetricMesh: Boolean(showMaterialOverlay),
        showStressOverlay: Boolean(showMaterialOverlay),
        wireGain: 0.55,
        opacity: 0.84,
        radiusScale: 0.90,
        cutawayRad: cutawayFrac > 0.05 ? cutawayFrac * Math.PI * 1.15 : 0.0,
        cutawayCenterRad: Math.PI * 0.5,
        cutawayAxis: 'x',
        cutawayCenterOffset: 2.95,
        mainLights,
        lightMode,
        paletteFloat32: locoPbrPalette
      });
    }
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
    try { machineSolidRenderer.dispose(); } catch {}
    for (const r of [uniformBuf, hdrTex, depthTex, locoVbo, locoIbo, locoCellIdxBuf, dummyCellIdxBuf, dummySolidStateBuf]) {
      try { r?.destroy(); } catch {}
    }
  }

  return Object.freeze({ render, dispose });
}

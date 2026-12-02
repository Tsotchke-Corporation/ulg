// Canonical First-Principles WebGPU Cutaway Tokamak Fusion Reactor Renderer
// (`src/demos/ulgTokamakRenderer.js`).
//
// Strictly ULG Dogfooding & Apple Metal / Safari WebGPU compliant:
//   - Consumes `ULG_MATERIAL_PBR_WGSL` (Cook-Torrance GGX, complex (n,k) Fresnel,
//     Planck blackbody thermal emission `ulg_thermal_emission_lin`, `ulg_aces_filmic`).
//   - Consumes Gate 1-2 derived optical/thermal constants for Copper (TF coils),
//     Beryllium (first wall), Lithium (breeding blanket), and Tungsten (divertor).
//   - Renders zero-copy live GPU 3D Boris-Pusher PIC plasma ions, 3.5 MeV fusion alphas,
//     and sputtered Tungsten impurities depth-occluded inside the cutaway reactor vessel!

import { ULG_MATERIAL_PBR_WGSL } from '../visualization/ulgMaterialPbrWgsl.js';
import { configureCompatibleWebGpuCanvas } from '../runtime/shared/webgpuCompat.js';
import { packUlgMaterialPbrPaletteFloat32 } from '../runtime/material/ulgEngineeringMaterialResolver.js';
import { evaluateGradShafranovPsi } from '../runtime/plasma/tokamakFusionGpu.js';
import { bindSurfaceMeshToSolidCells } from '../runtime/solid/machineSolidAssemblyCompiler.js';
import { createMachineSolidRendererWebGpu } from '../runtime/solid/machineSolidRenderWgsl.js';

// ---- Lightweight Column-Major Matrix Helpers ----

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

// ---- Procedural 3D Cutaway Tokamak Vessel, TF/PF Coils, Blanket & Tungsten Divertor ----
// Vertex layout: 8 floats = 32 bytes: [x, y, z, nx, ny, nz, matTag, heatMask]
//   matTag 0 = Copper/Nb3Sn TF Coils
//   matTag 1 = Cryostat Steel / Central Solenoid / PF Rings / Hall Base
//   matTag 2 = Beryllium First-Wall & Li-6 Tritium Breeding Blanket
//   matTag 3 = Lower X-Point Tungsten (W) Divertor Cassettes (glows via live T_div!)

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
  if (!flip) {
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  } else {
    idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }
}

function dProfilePoint(R0, a, kappa, delta, scaleR, scaleZ, theta) {
  const R = R0 + (a * scaleR) * Math.cos(theta + delta * Math.sin(theta));
  const Z = (a * kappa * scaleZ) * Math.sin(theta);
  return [R, Z];
}

function pushRevolvedProfileStrip(verts, idx, profilePts, phiStart, phiEnd, phiSegs, matTag, heatMaskFn, flip = false) {
  const nProf = profilePts.length;
  for (let s = 0; s < phiSegs; s += 1) {
    const ph0 = phiStart + (s / phiSegs) * (phiEnd - phiStart);
    const ph1 = phiStart + ((s + 1) / phiSegs) * (phiEnd - phiStart);
    const c0 = Math.cos(ph0), s0 = Math.sin(ph0);
    const c1 = Math.cos(ph1), s1 = Math.sin(ph1);
    for (let k = 0; k < nProf - 1; k += 1) {
      const [rA, zA] = profilePts[k];
      const [rB, zB] = profilePts[k + 1];
      const p0 = [rA * c0, zA, rA * s0];
      const p1 = [rB * c0, zB, rB * s0];
      const p2 = [rB * c1, zB, rB * s1];
      const p3 = [rA * c1, zA, rA * s1];
      const hm = typeof heatMaskFn === 'function' ? heatMaskFn(k / Math.max(1, nProf - 1), rA, zA) : (heatMaskFn || 0);
      pushQuad(verts, idx, p0, p1, p2, p3, matTag, hm, flip);
    }
  }
}

function pushToroidalRing(verts, idx, R, Z, halfW, halfH, phiStart, phiEnd, segs, matTag, heatMask = 0) {
  const box = [
    [R - halfW, Z - halfH],
    [R + halfW, Z - halfH],
    [R + halfW, Z + halfH],
    [R - halfW, Z + halfH],
    [R - halfW, Z - halfH]
  ];
  pushRevolvedProfileStrip(verts, idx, box, phiStart, phiEnd, segs, matTag, heatMask, false);
}

export function buildTokamakCutawayMesh({
  R0 = 6.2,
  a = 2.0,
  kappa = 1.70,
  delta = 0.33,
  cutawayDeg = 250
} = {}) {
  const verts = [];
  const idx = [];
  const cutClamped = Math.max(60, Math.min(360, Number(cutawayDeg) || 250));
  const arcRad = (cutClamped * Math.PI) / 180;
  // Center the open cutaway window facing the front-right camera (+Z / +X quadrant)
  const phiStart = Math.PI * 0.28 + (2 * Math.PI - arcRad) * 0.5;
  const phiEnd = phiStart + arcRad;
  const isFull = cutClamped >= 358;
  const phiSegs = Math.max(24, Math.round((cutClamped / 360) * 56));
  const polSegs = 40;

  // 1. D-Shaped Beryllium First-Wall & Li-6 Tritium Breeding Blanket Shell (matTag = 2)
  const innerProf = [];
  const outerProf = [];
  for (let k = 0; k <= polSegs; k += 1) {
    const th = (k / polSegs) * Math.PI * 2;
    const [ri, zi] = dProfilePoint(R0, a, kappa, delta, 1.18, 1.24, th);
    const [ro, zo] = dProfilePoint(R0, a, kappa, delta, 1.38, 1.40, th);
    innerProf.push([Math.max(0.42, ri), zi]);
    outerProf.push([Math.max(0.28, ro), zo]);
  }
  // Inner first wall faces inward toward plasma; outer blanket faces outward
  pushRevolvedProfileStrip(verts, idx, innerProf, phiStart, phiEnd, phiSegs, 2, (_, _r, z) => (z < -a * kappa * 0.65 ? 0.35 : 0.12), true);
  pushRevolvedProfileStrip(verts, idx, outerProf, phiStart, phiEnd, phiSegs, 2, 0.05, false);

  // Machined cutaway end-caps at phiStart and phiEnd so the blanket cross-section looks solid!
  if (!isFull) {
    for (const [phiCap, flipCap] of [[phiStart, false], [phiEnd, true]]) {
      const c = Math.cos(phiCap), s = Math.sin(phiCap);
      for (let k = 0; k < polSegs; k += 1) {
        const [ri0, zi0] = innerProf[k];
        const [ri1, zi1] = innerProf[k + 1];
        const [ro0, zo0] = outerProf[k];
        const [ro1, zo1] = outerProf[k + 1];
        pushQuad(
          verts,
          idx,
          [ri0 * c, zi0, ri0 * s],
          [ro0 * c, zo0, ro0 * s],
          [ro1 * c, zo1, ro1 * s],
          [ri1 * c, zi1, ri1 * s],
          2,
          0.18,
          flipCap
        );
      }
    }
  }

  // 2. Lower X-Point Tungsten (W, Z=74) Divertor Cassettes (matTag = 3, heatMask = 1.0 -> live Planck glow!)
  const rx = R0 - 0.28 * a;
  const zx = -1.16 * a * kappa;
  const divW = a * 0.48;
  const divH = a * kappa * 0.24;
  // W-shaped inner/outer divertor strike plates + central dome
  const divProfile = [
    [Math.max(0.48, rx - divW * 1.05), zx + divH * 0.72],
    [Math.max(0.48, rx - divW * 0.48), zx - divH * 0.32],
    [Math.max(0.48, rx), zx + divH * 0.14],
    [rx + divW * 0.50, zx - divH * 0.32],
    [rx + divW * 1.12, zx + divH * 0.76],
    [rx + divW * 1.18, zx + divH * 0.55],
    [rx + divW * 0.56, zx - divH * 0.52],
    [Math.max(0.45, rx - divW * 0.56), zx - divH * 0.52],
    [Math.max(0.45, rx - divW * 1.12), zx + divH * 0.52],
    [Math.max(0.48, rx - divW * 1.05), zx + divH * 0.72]
  ];
  pushRevolvedProfileStrip(verts, idx, divProfile, phiStart, phiEnd, phiSegs, 3, (t) => (t < 0.55 ? 1.0 : 0.55), false);

  // 3. 18 Princeton D-Shaped Copper / Nb3Sn Toroidal Field (TF) Coils (matTag = 0)
  const numTfCoils = 18;
  const coilHalfThick = Math.max(0.14, a * 0.115);
  const coilPolSegs = 32;
  const tfInner = [];
  const tfOuter = [];
  for (let k = 0; k <= coilPolSegs; k += 1) {
    const th = (k / coilPolSegs) * Math.PI * 2;
    const [ri, zi] = dProfilePoint(R0, a, kappa, delta * 0.85, 1.48, 1.50, th);
    const [ro, zo] = dProfilePoint(R0, a, kappa, delta * 0.85, 1.72, 1.68, th);
    tfInner.push([Math.max(0.24, ri), zi]);
    tfOuter.push([Math.max(0.14, ro), zo]);
  }
  for (let ci = 0; ci < numTfCoils; ci += 1) {
    const phiCenter = (ci / numTfCoils) * Math.PI * 2;
    // Normalize relative to phiStart to check whether coil sits inside the cutaway arc
    const rel = ((phiCenter - phiStart) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    if (!isFull && rel > arcRad + 0.04) continue;
    const c = Math.cos(phiCenter), s = Math.sin(phiCenter);
    const tx = -s * coilHalfThick, tz = c * coilHalfThick;
    for (let k = 0; k < coilPolSegs; k += 1) {
      const [ri0, zi0] = tfInner[k];
      const [ri1, zi1] = tfInner[k + 1];
      const [ro0, zo0] = tfOuter[k];
      const [ro1, zo1] = tfOuter[k + 1];
      // Four sides of rectangular D-coil extrusion
      const i0p = [ri0 * c + tx, zi0, ri0 * s + tz];
      const i0m = [ri0 * c - tx, zi0, ri0 * s - tz];
      const i1p = [ri1 * c + tx, zi1, ri1 * s + tz];
      const i1m = [ri1 * c - tx, zi1, ri1 * s - tz];
      const o0p = [ro0 * c + tx, zo0, ro0 * s + tz];
      const o0m = [ro0 * c - tx, zo0, ro0 * s - tz];
      const o1p = [ro1 * c + tx, zo1, ro1 * s + tz];
      const o1m = [ro1 * c - tx, zo1, ro1 * s - tz];
      pushQuad(verts, idx, i0p, o0p, o1p, i1p, 0, 0.0, false); // +phi cheek
      pushQuad(verts, idx, i0m, i1m, o1m, o0m, 0, 0.0, false); // -phi cheek
      pushQuad(verts, idx, o0p, o0m, o1m, o1p, 0, 0.0, false); // outer rim
      pushQuad(verts, idx, i0m, i0p, i1p, i1m, 0, 0.0, false); // inner rim
    }
  }

  // 4. Central Solenoid (CS) Column + 6 Outer Poloidal Field (PF) Rings + Reactor Cryostat Base (matTag = 1)
  const csR = Math.max(0.28, (R0 - a * 1.48) * 0.72);
  const csH = a * kappa * 1.62;
  const csProf = [
    [csR * 0.55, -csH],
    [csR, -csH],
    [csR, csH],
    [csR * 0.55, csH]
  ];
  pushRevolvedProfileStrip(verts, idx, csProf, 0, Math.PI * 2, 32, 1, 0.0, false);

  const pfRings = [
    [R0 + a * 1.92, a * kappa * 1.25],
    [R0 + a * 2.02, a * kappa * 0.42],
    [R0 + a * 2.02, -a * kappa * 0.42],
    [R0 + a * 1.92, -a * kappa * 1.25],
    [R0 - a * 0.35, a * kappa * 1.82],
    [R0 - a * 0.35, -a * kappa * 1.82]
  ];
  for (const [rPf, zPf] of pfRings) {
    pushToroidalRing(verts, idx, rPf, zPf, a * 0.12, a * 0.11, phiStart, phiEnd, Math.max(20, Math.round(phiSegs * 0.8)), 1, 0.0);
  }

  // Cryostat concrete/steel floor ring beneath reactor
  const floorY = -a * kappa * 2.08;
  const floorR = R0 + a * 2.45;
  const floorProf = [
    [0.05, floorY],
    [floorR, floorY],
    [floorR, floorY - a * 0.22],
    [0.05, floorY - a * 0.22]
  ];
  pushRevolvedProfileStrip(verts, idx, floorProf, 0, Math.PI * 2, 48, 1, 0.0, false);

  return {
    vertices: new Float32Array(verts),
    indices: new Uint32Array(idx),
    indexCount: idx.length
  };
}

/**
 * Trace real 3D helical magnetic field lines using the exact Grad-Shafranov equilibrium!
 * Vertex layout: 7 floats = 28 bytes [x, y, z, r, g, b, a].
 */
export function buildHelicalFieldLinesMesh(eq, { lineCount = 8, stepsPerLine = 190 } = {}) {
  if (!eq || eq.B0 < 0.05) {
    return { vertices: new Float32Array(0), vertexCount: 0 };
  }
  const verts = [];
  const { R0, a, kappa, delta, B0, psiScale } = eq;
  const eps = 0.015 * a;
  const ds = Math.max(0.08, a * 0.14);

  const surfaces = [
    { rho: 0.35, col: [0.35, 0.95, 1.0, 0.52] },
    { rho: 0.65, col: [0.34, 0.94, 0.72, 0.42] },
    { rho: 0.92, col: [0.98, 0.55, 0.85, 0.36] }
  ];

  for (let li = 0; li < lineCount; li += 1) {
    const surf = surfaces[li % surfaces.length];
    const th0 = (li / lineCount) * Math.PI * 2;
    const ph0 = (li * 1.17) % (Math.PI * 2);
    let R = R0 + a * surf.rho * Math.cos(th0 + delta * Math.sin(th0));
    let Z = a * kappa * surf.rho * Math.sin(th0);
    let phi = ph0;

    for (let s = 0; s < stepsPerLine; s += 1) {
      const x0 = R * Math.cos(phi);
      const y0 = Z;
      const z0 = R * Math.sin(phi);

      const dpsiDR = (evaluateGradShafranovPsi(R + eps, Z, eq) - evaluateGradShafranovPsi(R - eps, Z, eq)) / (2 * eps);
      const dpsiDZ = (evaluateGradShafranovPsi(R, Z + eps, eq) - evaluateGradShafranovPsi(R, Z - eps, eq)) / (2 * eps);
      const Bphi = (B0 * R0) / Math.max(0.3, R);
      const BR = -(psiScale / Math.max(0.3, R)) * dpsiDZ;
      const BZ = (psiScale / Math.max(0.3, R)) * dpsiDR;
      const bMag = Math.hypot(BR, BZ, Bphi) || 1;

      R += (BR / bMag) * ds;
      Z += (BZ / bMag) * ds;
      phi += ((Bphi / bMag) / Math.max(0.35, R)) * ds;

      if (R < 0.35 || Math.abs(Z) > a * kappa * 1.4) break;
      const x1 = R * Math.cos(phi);
      const y1 = Z;
      const z1 = R * Math.sin(phi);
      const [cr, cg, cb, ca] = surf.col;
      verts.push(x0, y0, z0, cr, cg, cb, ca);
      verts.push(x1, y1, z1, cr, cg, cb, ca);
    }
  }
  return { vertices: new Float32Array(verts), vertexCount: verts.length / 7 };
}

// ---- WGSL Shaders (Cook-Torrance GGX + Complex Fresnel + Planck Glow + Zero-Copy PIC Plasma) ----

const TOKAMAK_UNIFORMS_WGSL = /* wgsl */ `
struct TokamakRenderUniforms {
  view_proj: mat4x4<f32>,
  cam_pos_time: vec4<f32>,        // xyz = cam pos, w = time_s
  cam_right_scale: vec4<f32>,     // xyz = camera right, w = particle_radius_m
  cam_up_light: vec4<f32>,        // xyz = camera up, w = light_mode (0=dark, 1=paper)
  torus_geom: vec4<f32>,          // x = R0, y = a, z = kappa, w = core_temp_kev
  divertor_state: vec4<f32>,      // x = divertor_temp_k, y = fusion_power_mw, z = plasma_glow, w = mhd_amp
  // 5 ULG Gate 1-2 derived engineering PBR materials (0=Cu, 1=Fe70Cr19Ni11, 2=Be, 3=W, 4=Fe3O4 floor)!
  mat_pbr: array<vec4<f32>, 10>,
};
`;

const BACKDROP_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${TOKAMAK_UNIFORMS_WGSL}
@group(0) @binding(0) var<uniform> u: TokamakRenderUniforms;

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
  let dark_bot = ulg_srgb_to_linear(vec3<f32>(0.024, 0.044, 0.075));
  let dark_top = ulg_srgb_to_linear(vec3<f32>(0.068, 0.115, 0.175));
  let paper_bot = ulg_srgb_to_linear(vec3<f32>(0.86, 0.84, 0.79));
  let paper_top = ulg_srgb_to_linear(vec3<f32>(0.95, 0.935, 0.90));
  let bg_dark = mix(dark_bot, dark_top, smoothstep(0.05, 0.95, y));
  let bg_paper = mix(paper_bot, paper_top, smoothstep(0.05, 0.95, y));
  let col = mix(bg_dark, bg_paper, clamp(u.cam_up_light.w, 0.0, 1.0));
  return vec4<f32>(col, 1.0);
}
`;

const VESSEL_PBR_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${TOKAMAK_UNIFORMS_WGSL}

struct SolidCellState {
  s0: vec4<f32>, // x = temp_k, y = melt_h, z = damage_01, w = oxide_f
  s1: vec4<f32>, // x = regime (0=solid, 1=melted, 2=fractured), y = vm_mpa, z = hoop_mpa, w = strain_norm
};

struct SolidFeaNode {
  rest_m: vec4<f32>,
  disp_t: vec4<f32>,
  h_mat: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: TokamakRenderUniforms;
@group(1) @binding(0) var<storage, read> vert_cell_idx: array<u32>;
@group(1) @binding(1) var<storage, read> solid_states: array<SolidCellState>;
@group(1) @binding(2) var<storage, read> solid_tet_idx: array<vec4<u32>>;
@group(1) @binding(3) var<storage, read> solid_nodes: array<SolidFeaNode>;

struct VsIn {
  @location(0) pos: vec3<f32>,
  @location(1) nrm: vec3<f32>,
  @location(2) mat_heat: vec2<f32>,
};

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_nrm: vec3<f32>,
  @location(2) mat_heat: vec2<f32>,
  @location(3) solid_meta: vec4<f32>, // x = temp_k, y = strain_norm, z = damage_01, w = regime
};

@vertex fn vs_vessel(in: VsIn, @builtin(vertex_index) vid: u32) -> VsOut {
  var pos = in.pos;
  var s_meta = vec4<f32>(300.0, 0.0, 0.0, 0.0);
  let tag = i32(round(in.mat_heat.x));
  let is_floor = (tag == 1) && (pos.y < -u.torus_geom.y * u.torus_geom.z * 1.98);
  let n_idx = arrayLength(&vert_cell_idx);
  let n_st = arrayLength(&solid_states);
  if (!is_floor && n_idx > 1u && n_st > 1u) {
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
      let d_len = length(d_avg);
      if (d_len > 1e-7) {
        pos = pos + (d_avg / d_len) * min(0.35, d_len);
      }
    }
  }
  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(pos, 1.0);
  out.world_pos = pos;
  out.world_nrm = normalize(in.nrm);
  out.mat_heat = in.mat_heat;
  out.solid_meta = s_meta;
  return out;
}

@fragment fn fs_vessel(in: VsOut) -> @location(0) vec4<f32> {
  let tag = i32(round(in.mat_heat.x));
  let is_floor_frag = (tag == 1) && (in.world_pos.y < -u.torus_geom.y * u.torus_geom.z * 1.98);
  // Real in-place 3D melting/fracture breach holes even when Stress X-Ray is OFF!
  if (!is_floor_frag && in.solid_meta.w > 0.85) {
    discard;
  }
  let N = normalize(in.world_nrm);
  let V = normalize(u.cam_pos_time.xyz - in.world_pos);
  // Flip normal for double-sided cutaway interior faces
  let N_eff = select(-N, N, dot(N, V) >= 0.0);
  let heat_mask = clamp(in.mat_heat.y, 0.0, 1.0);

  let m_idx = min(3u, u32(max(0, tag)));
  let p_alb = u.mat_pbr[m_idx * 2u];
  let p_f0  = u.mat_pbr[m_idx * 2u + 1u];
  var albedo = p_alb.xyz;
  var roughness = clamp(p_alb.w, 0.08, 0.96);
  var f0 = p_f0.xyz;
  var metallic = clamp(p_f0.w, 0.0, 0.98);
  var emission = vec3<f32>(0.0);

  if (tag == 1) {
    // Cryostat Austenitic Stainless Steel (Fe70Cr19Ni11) & Magnetite Pedestal Floor (slot 4: Fe3O4)
    let r_cyl = length(in.world_pos.xz);
    if (in.world_pos.y < -u.torus_geom.y * u.torus_geom.z * 1.98) {
      let ring = smoothstep(0.92, 0.98, abs(sin(r_cyl * 2.2)));
      albedo = mix(u.mat_pbr[8].xyz * 0.65, u.mat_pbr[4].xyz * 0.45, ring * 0.38);
      f0 = u.mat_pbr[9].xyz * 0.45;
      roughness = 0.58;
      metallic = 0.28;
    }
  } else if (tag == 3) {
    // Lower X-Point Tungsten (W, Z=74) Divertor Cassettes + Canonical Planck Thermal Glow!
    let t_div = mix(420.0, u.divertor_state.x, heat_mask);
    emission = ulg_thermal_emission_lin(t_div, 0.0) * 1.85;
  } else if (tag == 2) {
    // Beryllium First-Wall & Li-6 Blanket tiles (subtle plasma heat tint inside chamber)
    let tile_grid = abs(sin(in.world_pos.y * 5.0)) * abs(sin(atan2(in.world_pos.z, in.world_pos.x) * 18.0));
    albedo = albedo * (0.86 + 0.14 * smoothstep(0.05, 0.22, tile_grid));
    let wall_t = 380.0 + heat_mask * min(920.0, u.divertor_state.y * 1.1);
    emission = ulg_thermal_emission_lin(wall_t, 0.0) * 0.35;
  }

  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);
  let sky_zen = mix(vec3<f32>(0.20, 0.28, 0.38), vec3<f32>(0.92, 0.90, 0.86), light_mode);
  let sky_hor = mix(vec3<f32>(0.10, 0.14, 0.20), vec3<f32>(0.78, 0.76, 0.72), light_mode);
  let ground = mix(vec3<f32>(0.04, 0.05, 0.07), vec3<f32>(0.42, 0.40, 0.37), light_mode);

  let L1 = normalize(vec3<f32>(0.55, 0.78, 0.42));
  let L2 = normalize(vec3<f32>(-0.68, 0.35, -0.58));
  let rad1 = mix(vec3<f32>(2.4, 2.35, 2.25), vec3<f32>(2.1, 2.05, 1.98), light_mode);
  let rad2 = mix(vec3<f32>(0.75, 1.05, 1.45), vec3<f32>(0.65, 0.72, 0.85), light_mode);

  var col = ulg_pbr_env_hemi(N_eff, V, albedo, f0, metallic, roughness, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N_eff, V, L1, albedo, f0, metallic, roughness, rad1);
  col = col + ulg_pbr_direct(N_eff, V, L2, albedo, f0, metallic, roughness, rad2);

  // Live Toroidal Burning Plasma Core Radiative Illumination on inner first wall & coils!
  let R_p = max(0.2, length(in.world_pos.xz));
  let ring_pt = vec3<f32>(in.world_pos.x * (u.torus_geom.x / R_p), 0.0, in.world_pos.z * (u.torus_geom.x / R_p));
  let to_plasma = ring_pt - in.world_pos;
  let d_plasma = max(0.35, length(to_plasma));
  let L_plasma = to_plasma / d_plasma;
  let glow_amp = u.divertor_state.z;
  let plasma_tint = mix(vec3<f32>(1.15, 0.35, 0.95), vec3<f32>(0.65, 0.82, 1.45), smoothstep(4.0, 22.0, u.torus_geom.w));
  let plasma_rad = plasma_tint * (glow_amp * 2.4 / (1.0 + d_plasma * d_plasma * 0.28));
  col = col + ulg_pbr_direct(N_eff, V, L_plasma, albedo, f0, metallic, roughness, plasma_rad);

  col = col + emission;
  return vec4<f32>(col, 1.0);
}
`;

const FIELD_LINES_WGSL = /* wgsl */ `
${TOKAMAK_UNIFORMS_WGSL}
@group(0) @binding(0) var<uniform> u: TokamakRenderUniforms;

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

const PLASMA_PIC_BILLBOARD_WGSL = /* wgsl */ `
${TOKAMAK_UNIFORMS_WGSL}

struct TokamakParticle {
  pos_e: vec4<f32>,    // xyz = world pos, w = energy_kev
  vel_sp: vec4<f32>,   // xyz = velocity, w = species (0=fuel, 1=alpha, 2=W impurity)
  meta_orb: vec4<f32>, // x = psi_norm, y = vpar_sign, z = mirror_bounces, w = wall_hit
};

@group(0) @binding(0) var<uniform> u: TokamakRenderUniforms;
@group(0) @binding(1) var<storage, read> particles: array<TokamakParticle>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) color_hdr: vec4<f32>,
};

@vertex fn vs_plasma(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) iid: u32
) -> VsOut {
  let pt = particles[iid];
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  let sp = pt.vel_sp.w;
  let psi = clamp(pt.meta_orb.x, 0.0, 1.5);
  let bounces = pt.meta_orb.z;
  let hit = pt.meta_orb.w;
  let e_kev = pt.pos_e.w;

  let base_r = u.cam_right_scale.w;
  let rad = select(
    select(base_r * 1.0, base_r * 1.55, sp > 0.5 && sp < 1.5),
    base_r * 1.45,
    sp >= 1.5
  );

  let world_pos = pt.pos_e.xyz
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  // Physical emission color by regime:
  //   - Core D-T / D-He3 burning plasma: luminous violet -> electric cyan-white
  //   - Edge SOL / Separatrix: Balmer-alpha (656 nm) crimson-magenta glow
  //   - 3.5 MeV Fusion Alphas: blazing gold-amber streaks
  //   - Sputtered Tungsten (W) impurities: bright emerald-lime radiation
  //   - Wall strike sparks: intense orange-red flare
  let edge_balmer = vec3<f32>(1.15, 0.16, 0.55);
  let mid_violet = vec3<f32>(0.68, 0.30, 1.30);
  let hot_core = vec3<f32>(0.55, 0.92, 1.55);
  let core_t = smoothstep(0.0, 1.0, clamp(e_kev / 18.0, 0.0, 1.0));
  var col = mix(mid_violet, hot_core, core_t * (1.0 - smoothstep(0.25, 0.95, psi)));
  col = mix(col, edge_balmer, smoothstep(0.58, 1.05, psi));
  // Trapped banana-orbit particles carry a subtle electric magenta-cyan sheen
  if (bounces >= 1.0 && sp < 0.5) {
    col = mix(col, vec3<f32>(1.05, 0.42, 1.45), 0.32);
  }
  if (sp > 0.5 && sp < 1.5) {
    col = vec3<f32>(1.85, 1.15, 0.25); // 3.5 MeV fusion alpha gold!
  } else if (sp >= 1.5) {
    col = vec3<f32>(0.28, 1.55, 0.48); // Sputtered Tungsten (W) line emission!
  }
  if (hit > 0.5) {
    col = vec3<f32>(1.95, 0.42, 0.12); // First-wall / divertor strike spark!
  }

  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0);
  let alpha = select(
    select(0.048, 0.24, sp > 0.5),
    select(0.18, 0.36, sp > 0.5),
    light_mode > 0.5
  );
  // Darken emission slightly on Paper Light theme so plasma reads crisply against warm paper
  let out_rgb = mix(col, col * 0.68, light_mode);

  var out: VsOut;
  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.color_hdr = vec4<f32>(out_rgb, alpha);
  return out;
}

@fragment fn fs_plasma(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0) { discard; }
  let g = exp(-r2 * 3.4);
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

export function createUlgTokamakRenderer(device, canvas, wallMaterials) {
  const context = canvas.getContext('webgpu');
  if (!context) {
    throw new Error('WebGPU canvas context unavailable for Tokamak renderer');
  }
  const { format } = configureCompatibleWebGpuCanvas(context, device, {
    preferCopySrc: true
  });

  const hdrFormat = 'rgba16float';
  const depthFormat = 'depth24plus';

  const tokPbrPalette = packUlgMaterialPbrPaletteFloat32([
    wallMaterials?.copper?.albedoLinear ? wallMaterials.copper : 'Cu',
    wallMaterials?.cryostatSteel?.albedoLinear ? wallMaterials.cryostatSteel : 'Fe70Cr19Ni11',
    wallMaterials?.beryllium?.albedoLinear ? wallMaterials.beryllium : 'Be',
    wallMaterials?.tungsten?.albedoLinear ? wallMaterials.tungsten : 'W',
    'Fe3O4'
  ]);

  const uniformBuf = device.createBuffer({
    label: 'tokamak-render-uniforms',
    size: 320, // 64 (mat4) + 5*16 (vec4s) + 10*16 (mat_pbr) = 304 -> 320 B aligned!
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });

  const bgLayout0 = device.createBindGroupLayout({
    entries: [{ binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }]
  });
  const bg0 = device.createBindGroup({
    layout: bgLayout0,
    entries: [{ binding: 0, resource: { buffer: uniformBuf } }]
  });

  const plasmaBgLayout = device.createBindGroupLayout({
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

  const backdropPipe = device.createRenderPipeline({
    label: 'tokamak-backdrop',
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgLayout0] }),
    vertex: { module: device.createShaderModule({ code: BACKDROP_WGSL }), entryPoint: 'vs_backdrop' },
    fragment: {
      module: device.createShaderModule({ code: BACKDROP_WGSL }),
      entryPoint: 'fs_backdrop',
      targets: [{ format: hdrFormat }]
    },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'always' }
  });

  const solidSkinBgLayout = device.createBindGroupLayout({
    label: 'tokamak-solid-skin-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const dummyCellIdxBuf = device.createBuffer({ label: 'tok-dummy-cell-idx', size: 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const dummySolidStateBuf = device.createBuffer({ label: 'tok-dummy-solid-state', size: 32, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const dummyTetIdxBuf = device.createBuffer({ label: 'tok-dummy-tet-idx', size: 16, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
  const dummyNodeBuf = device.createBuffer({ label: 'tok-dummy-solid-node', size: 48, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST });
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

  const vesselMod = device.createShaderModule({ code: VESSEL_PBR_WGSL });
  const vesselPipe = device.createRenderPipeline({
    label: 'tokamak-vessel-pbr',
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
    fragment: {
      module: vesselMod,
      entryPoint: 'fs_vessel',
      targets: [{ format: hdrFormat }]
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: 'less' }
  });

  const linesMod = device.createShaderModule({ code: FIELD_LINES_WGSL });
  const linesPipe = device.createRenderPipeline({
    label: 'tokamak-field-lines',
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

  const plasmaMod = device.createShaderModule({ code: PLASMA_PIC_BILLBOARD_WGSL });
  const plasmaPipeAdditive = device.createRenderPipeline({
    label: 'tokamak-plasma-pic-add',
    layout: device.createPipelineLayout({ bindGroupLayouts: [plasmaBgLayout] }),
    vertex: { module: plasmaMod, entryPoint: 'vs_plasma' },
    fragment: {
      module: plasmaMod,
      entryPoint: 'fs_plasma',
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

  const plasmaPipeAlpha = device.createRenderPipeline({
    label: 'tokamak-plasma-pic-alpha',
    layout: device.createPipelineLayout({ bindGroupLayouts: [plasmaBgLayout] }),
    vertex: { module: plasmaMod, entryPoint: 'vs_plasma' },
    fragment: {
      module: plasmaMod,
      entryPoint: 'fs_plasma',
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

  const tonemapMod = device.createShaderModule({ code: TONEMAP_COMPOSITE_WGSL });
  const tonemapPipe = device.createRenderPipeline({
    label: 'tokamak-tonemap',
    layout: device.createPipelineLayout({ bindGroupLayouts: [tonemapBgLayout] }),
    vertex: { module: tonemapMod, entryPoint: 'vs_tonemap' },
    fragment: {
      module: tonemapMod,
      entryPoint: 'fs_tonemap',
      targets: [{ format }]
    }
  });
  const machineSolidRenderer = createMachineSolidRendererWebGpu(device, { colorFormat: hdrFormat, depthFormat, label: 'tokamak-machine-solids-render' });

  let hdrTex = null;
  let hdrView = null;
  let depthTex = null;
  let depthView = null;
  let tonemapBg = null;
  let curW = 0;
  let curH = 0;

  let vesselVbo = null;
  let vesselIbo = null;
  let vesselIndexCount = 0;
  let vesselGeomKey = '';
  let vesselVertsCache = null;
  let vesselCellIdxBuf = null;
  let vesselBoundSolidSession = null;
  const solidSkinBgCache = new WeakMap();
  const TOKAMAK_ROLE_MAP = { 0: 0, 1: 1, 2: 2, 3: 3 };

  let linesVbo = null;
  let linesVertCount = 0;
  let linesKey = '';

  let cachedParticlesBuf = null;
  let cachedPlasmaBg = null;

  function ensureRenderTargets(w, h) {
    if (w === curW && h === curH && hdrTex && depthTex) return;
    curW = w;
    curH = h;
    try { hdrTex?.destroy(); } catch {}
    try { depthTex?.destroy(); } catch {}
    hdrTex = device.createTexture({
      label: 'tokamak-hdr',
      size: [w, h],
      format: hdrFormat,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    });
    hdrView = hdrTex.createView();
    depthTex = device.createTexture({
      label: 'tokamak-depth',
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

  function ensureVesselGeometry(eq, cutawayDeg, solidSession = null) {
    const key = `${eq.R0.toFixed(2)}|${eq.a.toFixed(2)}|${eq.kappa.toFixed(2)}|${eq.delta.toFixed(2)}|${Math.round(cutawayDeg)}`;
    const meshChanged = key !== vesselGeomKey || !vesselVbo || !vesselIbo;
    if (meshChanged) {
      vesselGeomKey = key;
      const mesh = buildTokamakCutawayMesh({
        R0: eq.R0,
        a: eq.a,
        kappa: eq.kappa,
        delta: eq.delta,
        cutawayDeg
      });
      vesselVertsCache = mesh.vertices;
      vesselBoundSolidSession = null;
      try { vesselVbo?.destroy(); } catch {}
      try { vesselIbo?.destroy(); } catch {}
      vesselVbo = device.createBuffer({
        label: 'tokamak-vessel-vbo',
        size: Math.max(32, mesh.vertices.byteLength),
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
      });
      vesselIbo = device.createBuffer({
        label: 'tokamak-vessel-ibo',
        size: Math.max(16, mesh.indices.byteLength),
        usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST
      });
      device.queue.writeBuffer(vesselVbo, 0, mesh.vertices);
      device.queue.writeBuffer(vesselIbo, 0, mesh.indices);
      vesselIndexCount = mesh.indexCount;
    }
    if (solidSession && solidSession.assembly && vesselVertsCache && (meshChanged || vesselBoundSolidSession !== solidSession)) {
      vesselBoundSolidSession = solidSession;
      const cellMap = bindSurfaceMeshToSolidCells(vesselVertsCache, solidSession.assembly, {
        strideFloats: 8,
        roleMap: TOKAMAK_ROLE_MAP
      });
      try { vesselCellIdxBuf?.destroy(); } catch {}
      vesselCellIdxBuf = device.createBuffer({
        label: 'tokamak-vessel-cell-idx',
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

  function ensureFieldLinesGeometry(eq) {
    const key = `${eq.R0.toFixed(2)}|${eq.a.toFixed(2)}|${eq.B0.toFixed(2)}|${eq.Ip.toFixed(2)}`;
    if (key === linesKey) return;
    linesKey = key;
    const mesh = buildHelicalFieldLinesMesh(eq);
    try { linesVbo?.destroy(); } catch {}
    linesVertCount = mesh.vertexCount;
    if (mesh.vertices.byteLength > 0) {
      linesVbo = device.createBuffer({
        label: 'tokamak-lines-vbo',
        size: mesh.vertices.byteLength,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
      });
      device.queue.writeBuffer(linesVbo, 0, mesh.vertices);
    } else {
      linesVbo = null;
    }
  }

  function render({
    session,
    camera,
    cutawayDeg = 250,
    showFieldLines = true,
    showFeaStressMesh = false,
    lightMode = false,
    timeS = 0
  }) {
    const w = Math.max(64, canvas.width | 0);
    const h = Math.max(64, canvas.height | 0);
    ensureRenderTargets(w, h);

    const eq = session.getEquilibrium();
    const tel = session.getTelemetry();
    const solidSession = session.getMachineSolidSession?.() || null;
    ensureVesselGeometry(eq, cutawayDeg, solidSession);
    if (showFieldLines) ensureFieldLinesGeometry(eq);

    const particlesBuf = session.getResidentParticlesBuffer();
    if (particlesBuf !== cachedParticlesBuf) {
      cachedParticlesBuf = particlesBuf;
      cachedPlasmaBg = device.createBindGroup({
        layout: plasmaBgLayout,
        entries: [
          { binding: 0, resource: { buffer: uniformBuf } },
          { binding: 1, resource: { buffer: particlesBuf } }
        ]
      });
    }

    const eye = [
      camera.target[0] + camera.distance * Math.cos(camera.pitch) * Math.sin(camera.yaw),
      camera.target[1] + camera.distance * Math.sin(camera.pitch),
      camera.target[2] + camera.distance * Math.cos(camera.pitch) * Math.cos(camera.yaw)
    ];
    const view = mat4LookAt(eye, camera.target, [0, 1, 0]);
    const proj = mat4Perspective((44 * Math.PI) / 180, w / h, 0.15, Math.max(120, eq.R0 * 24));
    const vp = mat4Mul(proj, view);

    // Extract camera right & up from view matrix rows
    const camRight = [view[0], view[4], view[8]];
    const camUp = [view[1], view[5], view[9]];

    const uBuf = new Float32Array(80);
    uBuf.set(vp, 0);
    uBuf.set([eye[0], eye[1], eye[2], timeS], 16);
    uBuf.set([camRight[0], camRight[1], camRight[2], Math.max(0.045, eq.a * 0.068)], 20);
    uBuf.set([camUp[0], camUp[1], camUp[2], lightMode ? 1.0 : 0.0], 24);
    uBuf.set([eq.R0, eq.a, eq.kappa, tel.coreTempKev], 28);
    const plasmaGlow = Math.min(2.2, (tel.coreTempKev / 14.0) * tel.confinementFrac * (eq.B0 > 0.05 ? 1.0 : 0.15));
    uBuf.set([tel.divertorTempK, tel.fusionPowerMW, plasmaGlow, tel.mhdPerturbationAmp], 32);
    uBuf.set(tokPbrPalette, 36);

    device.queue.writeBuffer(uniformBuf, 0, uBuf);

    const enc = device.createCommandEncoder({ label: 'tokamak-render' });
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

    // 1. Backdrop
    pass1.setPipeline(backdropPipe);
    pass1.setBindGroup(0, bg0);
    pass1.draw(3);

    // 2. Cutaway Reactor Engineering Vessel, Coils & Glowing Tungsten Divertor (Live 3D Vertex Deformation & Breach Holes!)
    if (vesselVbo && vesselIbo && vesselIndexCount > 0) {
      pass1.setPipeline(vesselPipe);
      pass1.setBindGroup(0, bg0);
      pass1.setBindGroup(1, resolveSolidSkinBg(solidSession));
      pass1.setVertexBuffer(0, vesselVbo);
      pass1.setIndexBuffer(vesselIbo, 'uint32');
      pass1.drawIndexed(vesselIndexCount);
    }

    // 3. Real Grad-Shafranov Helical Magnetic Field Lines
    if (showFieldLines && linesVbo && linesVertCount > 0) {
      pass1.setPipeline(linesPipe);
      pass1.setBindGroup(0, bg0);
      pass1.setVertexBuffer(0, linesVbo);
      pass1.draw(linesVertCount);
    }

    // 4. Zero-Copy Live GPU 3D PIC Plasma Particles (depth-occluded by cutaway hardware!)
    if (cachedPlasmaBg) {
      pass1.setPipeline(lightMode ? plasmaPipeAlpha : plasmaPipeAdditive);
      pass1.setBindGroup(0, cachedPlasmaBg);
      pass1.draw(6, session.particleCount);
    }

    // 5. Direct 3D Volumetric T4 Tokamak Mesh (when Stress X-Ray active) + Live Melted W Droplets & Fractured Shards!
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
        mainLights: true,
        lightMode,
        paletteFloat32: tokPbrPalette
      });
    }
    pass1.end();

    // 5. ACES Filmic HDR -> sRGB Swapchain Tonemap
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
    for (const r of [uniformBuf, hdrTex, depthTex, vesselVbo, vesselIbo, vesselCellIdxBuf, dummyCellIdxBuf, dummySolidStateBuf, dummyTetIdxBuf, dummyNodeBuf, linesVbo]) {
      try { r?.destroy(); } catch {}
    }
  }

  return Object.freeze({ render, dispose });
}

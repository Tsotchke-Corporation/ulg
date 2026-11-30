// Canonical ULG Material Dynamics Toychest Physical WebGPU Renderer
// (`src/demos/ulgDynamicsRenderer.js`).
//
// Full physically based multi-pass WebGPU pipeline dogfooding `ULG_MATERIAL_PBR_WGSL`:
//   - Pass 1: 1024x1024 Directional PCF Soft Shadow Map (intact shapes + wrecking sphere + free particles)
//   - Pass 2: Offscreen HDR (`rgba16float`) Scene + Depth (`depth24plus`):
//       * Graded physical studio backdrop (Dark Lab & Paper Light Theme aware)
//       * Laboratory metric floor plate with PCF soft shadows, thermal Planck heater glow / cryo frost,
//         and translucent glass containment enclosure
//       * Zero-copy instanced compound rigid shapes (`Box`, `Cylinder`, `Sphere`, `Tetris I..Z`)
//         shaded with Cook-Torrance GGX + Complex (n, k) Fresnel + dielectric translucency + Planck glow
//       * Interactive Thermal/Kinetic Wrecking Sphere with live Planck / Cryo visual state
//       * Exact `@builtin(frag_depth)` ray-sphere PBR impostors for fractured shards, vapor, & Particle View
//   - Pass 3: Screen-Space Smooth Localized SPH Liquid Surface + Foreground-Rejected Snell Refraction:
//       * Fluid view-space depth + additive thickness & linear optical-property accumulation
//       * Separable narrow-range bilateral depth blur (X + Y) -> continuous curved 3D liquid surface
//       * Final HDR composite with Snell refraction + foreground depth rejection + Beer-Lambert absorption
//         + liquid-metal complex Fresnel reflection + Cook-Torrance GGX + `ulg_aces_filmic` tonemap!

import { ULG_MATERIAL_PBR_WGSL } from '../visualization/ulgMaterialPbrWgsl.js';
import { createFacetedShardGeometry } from '../visualization/ulgFacetedShardGeometry.js';
import { configureCompatibleWebGpuCanvas } from '../runtime/shared/webgpuCompat.js';
import {
  DYNAMICS_SHAPE_IDS,
  TETRIS_TYPES,
  getTetrisBlockOffsets
} from '../runtime/sph/hybridRigidSphDynamicsGpu.js';
import { createTorusMesh } from '../runtime/sph/meshToRigidParticles.js';

// ---- Procedural Geometry Builders (Unit-Scale with Clean Outward Normals) ----

function createBeveledBoxGeometry() {
  const vertices = new Float32Array([
    // Front (+Z)
    -1, -1, 1, 0, 0, 1,   1, -1, 1, 0, 0, 1,   1, 1, 1, 0, 0, 1,   -1, 1, 1, 0, 0, 1,
    // Back (-Z)
    1, -1, -1, 0, 0, -1,  -1, -1, -1, 0, 0, -1,  -1, 1, -1, 0, 0, -1,  1, 1, -1, 0, 0, -1,
    // Top (+Y)
    -1, 1, 1, 0, 1, 0,    1, 1, 1, 0, 1, 0,    1, 1, -1, 0, 1, 0,   -1, 1, -1, 0, 1, 0,
    // Bottom (-Y)
    -1, -1, -1, 0, -1, 0, 1, -1, -1, 0, -1, 0, 1, -1, 1, 0, -1, 0, -1, -1, 1, 0, -1, 0,
    // Right (+X)
    1, -1, 1, 1, 0, 0,    1, -1, -1, 1, 0, 0,  1, 1, -1, 1, 0, 0,   1, 1, 1, 1, 0, 0,
    // Left (-X)
    -1, -1, -1, -1, 0, 0, -1, -1, 1, -1, 0, 0, -1, 1, 1, -1, 0, 0, -1, 1, -1, -1, 0, 0
  ]);
  const indices = new Uint16Array([
    0, 1, 2, 0, 2, 3,
    4, 5, 6, 4, 6, 7,
    8, 9, 10, 8, 10, 11,
    12, 13, 14, 12, 14, 15,
    16, 17, 18, 16, 18, 19,
    20, 21, 22, 20, 22, 23
  ]);
  return { vertices, indices };
}

function createSphereGeometry(radius = 1, wSeg = 20, hSeg = 14) {
  const verts = [];
  const idx = [];
  for (let y = 0; y <= hSeg; y += 1) {
    const phi = (y / hSeg) * Math.PI;
    for (let x = 0; x <= wSeg; x += 1) {
      const th = (x / wSeg) * Math.PI * 2;
      const nx = -Math.sin(phi) * Math.cos(th);
      const ny = Math.cos(phi);
      const nz = Math.sin(phi) * Math.sin(th);
      verts.push(nx * radius, ny * radius, nz * radius, nx, ny, nz);
    }
  }
  const stride = wSeg + 1;
  for (let y = 0; y < hSeg; y += 1) {
    for (let x = 0; x < wSeg; x += 1) {
      const a = y * stride + x;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      if (y !== 0) idx.push(a, d, b);
      if (y !== hSeg - 1) idx.push(a, c, d);
    }
  }
  return { vertices: new Float32Array(verts), indices: new Uint16Array(idx) };
}

function createCylinderGeometry(segments = 20) {
  const verts = [];
  const idx = [];
  // Top cap
  verts.push(0, 1, 0, 0, 1, 0);
  for (let i = 0; i < segments; i += 1) {
    const th = (i / segments) * Math.PI * 2;
    verts.push(Math.sin(th), 1, Math.cos(th), 0, 1, 0);
  }
  for (let i = 0; i < segments; i += 1) idx.push(0, i + 1, ((i + 1) % segments) + 1);
  // Bottom cap
  const bOff = verts.length / 6;
  verts.push(0, -1, 0, 0, -1, 0);
  for (let i = 0; i < segments; i += 1) {
    const th = (i / segments) * Math.PI * 2;
    verts.push(Math.sin(th), -1, Math.cos(th), 0, -1, 0);
  }
  for (let i = 0; i < segments; i += 1) idx.push(bOff, bOff + ((i + 1) % segments) + 1, bOff + i + 1);
  // Sides
  const sOff = verts.length / 6;
  for (let i = 0; i <= segments; i += 1) {
    const th = (i / segments) * Math.PI * 2;
    const x = Math.sin(th);
    const z = Math.cos(th);
    verts.push(x, 1, z, x, 0, z, x, -1, z, x, 0, z);
  }
  for (let i = 0; i < segments; i += 1) {
    const a = sOff + i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    idx.push(a, b, d, a, d, c);
  }
  return { vertices: new Float32Array(verts), indices: new Uint16Array(idx) };
}

function createTetrisGeometry(type) {
  const offsets = getTetrisBlockOffsets(type);
  const base = createBeveledBoxGeometry();
  const vPer = base.vertices.length / 6;
  const iPer = base.indices.length;
  const vertices = new Float32Array(vPer * 4 * 6);
  const indices = new Uint16Array(iPer * 4);
  let cx = 0; let cy = 0; let cz = 0;
  for (const p of offsets) { cx += p[0]; cy += p[1]; cz += p[2]; }
  cx /= 4; cy /= 4; cz /= 4;
  for (let i = 0; i < 4; i += 1) {
    const dx = offsets[i][0] - cx;
    const dy = offsets[i][1] - cy;
    const dz = offsets[i][2] - cz;
    for (let j = 0; j < vPer; j += 1) {
      const dst = (i * vPer + j) * 6;
      vertices[dst + 0] = base.vertices[j * 6 + 0] * 0.495 + dx;
      vertices[dst + 1] = base.vertices[j * 6 + 1] * 0.495 + dy;
      vertices[dst + 2] = base.vertices[j * 6 + 2] * 0.495 + dz;
      vertices[dst + 3] = base.vertices[j * 6 + 3];
      vertices[dst + 4] = base.vertices[j * 6 + 4];
      vertices[dst + 5] = base.vertices[j * 6 + 5];
    }
    for (let j = 0; j < iPer; j += 1) {
      indices[i * iPer + j] = base.indices[j] + i * vPer;
    }
  }
  return { vertices, indices };
}

// ---- Minimal Column-Major Mat4 Utilities ----

export function mat4Perspective(fovRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1.0 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / Math.max(1e-4, aspect);
  out[5] = f;
  out[10] = far * nf; // WebGPU clip depth [0, 1]
  out[11] = -1;
  out[14] = far * near * nf;
  return out;
}

export function mat4Ortho(left, right, bottom, top, near, far) {
  const out = new Float32Array(16);
  const lr = 1 / (left - right);
  const bt = 1 / (bottom - top);
  const nf = 1 / (near - far);
  out[0] = -2 * lr;
  out[5] = -2 * bt;
  out[10] = nf;
  out[12] = (left + right) * lr;
  out[13] = (top + bottom) * bt;
  out[14] = near * nf;
  out[15] = 1;
  return out;
}

export function mat4LookAt(eye, target, up = [0, 1, 0]) {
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

export function mat4Mul(a, b) {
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

export function mat4Invert(m) {
  const out = new Float32Array(16);
  const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
  const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
  const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
  const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
  const b00 = a00 * a11 - a01 * a10;
  const b01 = a00 * a12 - a02 * a10;
  const b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11;
  const b04 = a01 * a13 - a03 * a11;
  const b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30;
  const b07 = a20 * a32 - a22 * a30;
  const b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31;
  const b10 = a21 * a33 - a23 * a31;
  const b11 = a22 * a33 - a23 * a32;
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-12) { out[0] = out[5] = out[10] = out[15] = 1; return out; }
  det = 1.0 / det;
  out[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  out[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  out[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  out[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  out[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  out[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  out[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  out[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  out[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  out[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  out[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  out[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  out[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  out[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  out[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  out[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return out;
}

// ---- Shared Render WGSL Header (PBR + Planck Incandescence + PCF Shadows + Uniforms) ----

const RENDER_SHARED_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}

struct RenderUniforms {
  view_proj: mat4x4<f32>,
  view: mat4x4<f32>,
  proj: mat4x4<f32>,
  inv_proj: mat4x4<f32>,
  inv_view: mat4x4<f32>,
  light_vp: mat4x4<f32>,
  cam_pos_mode: vec4<f32>,    // xyz = camera world pos, w = render_mode (0=PBR,1=Thermal,2=Phase,3=Particles)
  light_dir_amb: vec4<f32>,   // xyz = key light dir (to light), w = light_theme (0=dark, 1=paper)
  sphere_pos_r: vec4<f32>,    // xyz = wrecking sphere pos, w = radius
  sphere_thermo: vec4<f32>,   // x = T_sphere, y = T_floor, z = time_s, w = particle_scale
  box_min: vec4<f32>,         // xyz = container min, w = screen_w
  box_max: vec4<f32>,         // xyz = container max, w = screen_h
  sky_zen_lin: vec4<f32>,
  sky_hor_lin: vec4<f32>,
  ground_lin: vec4<f32>,
  hot_mat_light: vec4<f32>,   // xyz = live GPU glowing-material emission centroid, w = effective radiating temp_k
  em_coil_pos_r: vec4<f32>,   // xyz = induction coil world pos, w = coil radius (<=0 hides coil)
  em_coil_meta: vec4<f32>,    // x = current_a, y = freq_hz, z = unused, w = unused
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

struct HybridBody {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo_scale: vec4<f32>,
  mesh_q_off: vec4<f32>,
};

struct LocalPart {
  lpos_r: vec4<f32>,
  pmeta: vec4<f32>,
};

struct WorldPart {
  pos_r: vec4<f32>,
  vel_b: vec4<f32>,
  thermo: vec4<f32>,
};

fn quat_mul_r(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(
    a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz),
    a.w * b.w - dot(a.xyz, b.xyz)
  );
}

fn quat_rot_r(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

// Scientific inferno/plasma thermal diagnostic colormap (only for Thermal View mode == 1)
fn thermal_colormap_lin(temp_k: f32) -> vec3<f32> {
  let t = clamp((temp_k - 150.0) / 1550.0, 0.0, 1.0);
  let c0 = vec3<f32>(0.03, 0.14, 0.65); // 150 K cryo blue
  let c1 = vec3<f32>(0.05, 0.58, 0.68); // 300 K ambient teal
  let c2 = vec3<f32>(0.88, 0.42, 0.04); // 800 K warm amber
  let c3 = vec3<f32>(1.00, 0.92, 0.68); // 1700+ K white-hot
  if (t < 0.25) { return mix(c0, c1, t / 0.25); }
  if (t < 0.65) { return mix(c1, c2, (t - 0.25) / 0.40); }
  return mix(c2, c3, (t - 0.65) / 0.35);
}

// 3x3 PCF Directional Shadow Map lookup via universal textureLoad (100% Vulkan + Metal + D3D12 safe!)
fn sample_shadow_pcf(shadow_tex: texture_depth_2d, light_vp: mat4x4<f32>, world_pos: vec3<f32>, n: vec3<f32>, l_dir: vec3<f32>) -> f32 {
  let bias_pos = world_pos + n * 0.045;
  let clip = light_vp * vec4<f32>(bias_pos, 1.0);
  let ndc = clip.xyz / max(1e-5, clip.w);
  let uv = vec2<f32>(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
  if (uv.x <= 0.002 || uv.x >= 0.998 || uv.y <= 0.002 || uv.y >= 0.998 || ndc.z <= 0.0 || ndc.z >= 1.0) {
    return 1.0;
  }
  let dims = vec2<i32>(textureDimensions(shadow_tex));
  let base_px = vec2<i32>(uv * vec2<f32>(dims));
  let slope_bias = max(0.0012, 0.004 * (1.0 - max(0.0, dot(n, l_dir))));
  let ref_z = ndc.z - slope_bias;
  var lit = 0.0;
  for (var dy = -1; dy <= 1; dy = dy + 1) {
    for (var dx = -1; dx <= 1; dx = dx + 1) {
      let c = clamp(base_px + vec2<i32>(dx, dy), vec2<i32>(0), dims - vec2<i32>(1));
      let d = textureLoad(shadow_tex, c, 0);
      lit = lit + select(0.0, 1.0, ref_z <= d);
    }
  }
  return lit / 9.0;
}

// Shared 3-point studio PBR lighting in linear HDR space with dedicated bright softbox IBL
// so metallic surfaces (Au, Cu, Al, Fe, W, molten Sn/Pb) gleam authentically even on a dark lab backdrop!
fn shade_studio_pbr(
  n: vec3<f32>,
  v: vec3<f32>,
  world_pos: vec3<f32>,
  albedo_lin: vec3<f32>,
  f0_rgb: vec3<f32>,
  metallic: f32,
  roughness: f32,
  transmission: f32,
  temp_k: f32,
  shadow: f32,
  u: RenderUniforms
) -> vec3<f32> {
  let l_key = normalize(u.light_dir_amb.xyz);
  let l_fill = normalize(vec3<f32>(-0.72, 0.48, -0.50));
  let l_rim = normalize(vec3<f32>(0.22, 0.55, -0.80));
  let main_l = clamp(u.sky_zen_lin.w, 0.0, 1.0);

  let key_rad = vec3<f32>(3.35, 3.22, 3.04) * (0.24 + 0.76 * shadow) * main_l;
  let fill_rad = vec3<f32>(1.05, 1.18, 1.38) * main_l;
  let rim_rad = vec3<f32>(1.35, 1.42, 1.56) * main_l;

  var col = ulg_pbr_direct(n, v, l_key, albedo_lin, f0_rgb, metallic, roughness, key_rad);
  col = col + ulg_pbr_direct(n, v, l_fill, albedo_lin, f0_rgb, metallic, roughness, fill_rad);
  col = col + ulg_pbr_direct(n, v, l_rim, albedo_lin, f0_rgb, metallic, roughness, rim_rad);

  // Overhead studio softbox IBL (dims cleanly to ultra-subtle dark-room silhouette when main light is OFF!)
  let is_light = u.light_dir_amb.w > 0.5;
  let ibl_zen = select(vec3<f32>(0.24, 0.30, 0.42), vec3<f32>(0.76, 0.82, 0.90), is_light);
  let ibl_hor = select(vec3<f32>(0.36, 0.38, 0.44), vec3<f32>(0.94, 0.92, 0.86), is_light);
  let ibl_gnd = select(vec3<f32>(0.09, 0.11, 0.14), vec3<f32>(0.50, 0.48, 0.44), is_light);
  let ibl_boost = mix(0.62, 0.96, metallic) * mix(0.035, 1.0, main_l);
  col = col + ulg_pbr_env_hemi(
    n, v, albedo_lin, f0_rgb, metallic, roughness,
    ibl_zen, ibl_hor, ibl_gnd
  ) * ibl_boost * (0.64 + 0.36 * shadow);

  // Subtle translucent crystal/ice internal scatter glow for wide-bandgap dielectrics (scales with main light!)
  if (transmission > 0.05 && main_l > 0.01) {
    let ndv = max(0.0, dot(n, v));
    let back_scatter = pow(clamp(dot(-l_key, v) * 0.5 + 0.5, 0.0, 1.0), 2.5);
    let rim_glaze = pow(clamp(1.0 - ndv, 0.0, 1.0), 3.0);
    col = col + albedo_lin * transmission * (0.28 * back_scatter + 0.44 * rim_glaze) * main_l;
  }

  // Real floor incandescent bounce when heater plate exceeds Draper point
  if (u.sphere_thermo.y > 760.0) {
    let floor_glow = ulg_planck_emission_lin(u.sphere_thermo.y) * 0.65;
    let h_floor = max(0.0, world_pos.y - u.box_min.y);
    let atten = 0.38 / (1.0 + h_floor * h_floor * 0.25);
    let down_w = max(0.0, -n.y * 0.5 + 0.5);
    col = col + floor_glow * mix(albedo_lin, f0_rgb, metallic) * atten * down_w;
  }

  // True Physical Blackbody Point Light Sources via shared ULG_MATERIAL_PBR_WGSL:
  //   1. Glowing Thermal/Reaction Actuator Sphere
  //   2. Live GPU-reduced Glowing-Material Emission Centroid (molten metals / Thermite iron pools!)
  col = col + ulg_pbr_blackbody_point_light(
    world_pos, n, v, u.sphere_pos_r.xyz, u.sphere_pos_r.w, u.sphere_thermo.x,
    albedo_lin, f0_rgb, metallic, roughness, transmission
  );
  if (u.hot_mat_light.w > 760.0) {
    col = col + ulg_pbr_blackbody_point_light(
      world_pos, n, v, u.hot_mat_light.xyz, 1.45, u.hot_mat_light.w,
      albedo_lin, f0_rgb, metallic, roughness, transmission
    ) * 0.72;
  }

  // Kirchhoff's Law of Thermal Radiation via shared ulg_thermal_emission_lin (ULG_MATERIAL_PBR_WGSL):
  // Opaque metals & ceramics radiate full Planck incandescence; transparent dielectrics emit near-zero visible glow!
  col = col + ulg_thermal_emission_lin(temp_k, transmission);
  return col;
}
`;

// ---- Pass 1: Shadow Depth Shaders ----
const SHADOW_MESH_WGSL = /* wgsl */ `
${RENDER_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> shape_indices: array<u32>;

@vertex
fn vs_shadow_mesh(
  @location(0) pos: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> @builtin(position) vec4<f32> {
  let bi = shape_indices[inst];
  let b = bodies[bi];
  if (b.thermo_scale.y <= 0.05 || u.cam_pos_mode.w > 2.5) {
    return vec4<f32>(2.0, 2.0, 2.0, 1.0);
  }
  let q_vis = quat_mul_r(b.quat, b.mesh_q_off);
  let erode = pow(clamp(b.thermo_scale.y, 0.25, 1.0), 0.3333);
  let wp = b.pos_m.xyz + quat_rot_r(q_vis, pos * (b.thermo_scale.z * erode));
  return u.light_vp * vec4<f32>(wp, 1.0);
}

@vertex
fn vs_shadow_sphere(@location(0) pos: vec3<f32>) -> @builtin(position) vec4<f32> {
  if (u.sphere_pos_r.w <= 0.0) { return vec4<f32>(2.0, 2.0, 2.0, 1.0); }
  let wp = u.sphere_pos_r.xyz + pos * u.sphere_pos_r.w;
  return u.light_vp * vec4<f32>(wp, 1.0);
}
`;

const SHADOW_PARTICLE_WGSL = /* wgsl */ `
${RENDER_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;

@vertex
fn vs_shadow_part(
  @location(0) pos: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> @builtin(position) vec4<f32> {
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  let show_all = u.cam_pos_mode.w > 2.5;
  if (!show_all && reg == 0u) {
    return vec4<f32>(2.0, 2.0, 2.0, 1.0);
  }
  if (reg == 3u) { return vec4<f32>(2.0, 2.0, 2.0, 1.0); }
  let r = wp.pos_r.w * u.sphere_thermo.w;
  return u.light_vp * vec4<f32>(wp.pos_r.xyz + pos * r, 1.0);
}
`;

// ---- Pass 2a: Studio Backdrop + Metric Laboratory Floor + Glass Walls ----
const STUDIO_ENV_WGSL = /* wgsl */ `
${RENDER_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var shadow_tex: texture_depth_2d;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_bg(@builtin(vertex_index) vid: u32) -> VsOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VsOut;
  out.pos = vec4<f32>(p[vid], 0.9999, 1.0);
  out.uv = p[vid] * 0.5 + 0.5;
  return out;
}

@fragment
fn fs_bg(in: VsOut) -> @location(0) vec4<f32> {
  let ndc = vec4<f32>(in.uv.x * 2.0 - 1.0, in.uv.y * 2.0 - 1.0, 1.0, 1.0);
  let vp = u.inv_proj * ndc;
  let dir_v = normalize(vp.xyz / max(1e-5, vp.w));
  let dir_w = normalize((u.inv_view * vec4<f32>(dir_v, 0.0)).xyz);
  let up = clamp(dir_w.y, -1.0, 1.0);
  let col = select(
    mix(u.sky_hor_lin.xyz, u.ground_lin.xyz * 0.75, clamp(-up * 1.8, 0.0, 1.0)),
    mix(u.sky_hor_lin.xyz, u.sky_zen_lin.xyz, pow(clamp(up, 0.0, 1.0), 0.65)),
    up >= 0.0
  );
  return vec4<f32>(col, 1.0);
}

struct FloorOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) normal: vec3<f32>,
};

@vertex
fn vs_floor(@builtin(vertex_index) vid: u32) -> FloorOut {
  let y = u.box_min.y;
  let ext = max(22.0, max(abs(u.box_max.x - u.box_min.x), abs(u.box_max.z - u.box_min.z)) * 2.4);
  let cx = 0.5 * (u.box_min.x + u.box_max.x);
  let cz = 0.5 * (u.box_min.z + u.box_max.z);
  var pts = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let p = pts[vid];
  let wp = vec3<f32>(cx + p.x * ext, y, cz + p.y * ext);
  var out: FloorOut;
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.normal = vec3<f32>(0.0, 1.0, 0.0);
  return out;
}

@fragment
fn fs_floor(in: FloorOut) -> @location(0) vec4<f32> {
  let wp = in.world_pos;
  let n = vec3<f32>(0.0, 1.0, 0.0);
  let v = normalize(u.cam_pos_mode.xyz - wp);

  let in_box = wp.x >= u.box_min.x && wp.x <= u.box_max.x && wp.z >= u.box_min.z && wp.z <= u.box_max.z;
  let gx = abs(fract(wp.x + 0.5) - 0.5);
  let gz = abs(fract(wp.z + 0.5) - 0.5);
  let line_w = clamp(length(u.cam_pos_mode.xyz - wp) * 0.0024, 0.014, 0.055);
  let grid = max(1.0 - smoothstep(0.0, line_w, gx), 1.0 - smoothstep(0.0, line_w, gz));

  // Crisp perimeter border for the physics containment footprint
  let dx_edge = min(abs(wp.x - u.box_min.x), abs(wp.x - u.box_max.x));
  let dz_edge = min(abs(wp.z - u.box_min.z), abs(wp.z - u.box_max.z));
  let on_border = (
    (dx_edge < 0.08 && wp.z >= u.box_min.z - 0.08 && wp.z <= u.box_max.z + 0.08) ||
    (dz_edge < 0.08 && wp.x >= u.box_min.x - 0.08 && wp.x <= u.box_max.x + 0.08)
  );

  let is_light = u.light_dir_amb.w > 0.5;
  var base_alb = select(vec3<f32>(0.042, 0.052, 0.070), vec3<f32>(0.48, 0.46, 0.42), is_light);
  if (in_box) {
    base_alb = select(vec3<f32>(0.068, 0.082, 0.108), vec3<f32>(0.58, 0.56, 0.51), is_light);
  }
  let line_col = select(vec3<f32>(0.14, 0.22, 0.30), vec3<f32>(0.24, 0.26, 0.30), is_light);
  base_alb = mix(base_alb, line_col, grid * select(0.55, 0.35, is_light));
  if (on_border) {
    base_alb = select(vec3<f32>(0.18, 0.72, 0.58), vec3<f32>(0.06, 0.32, 0.52), is_light);
  }

  // Cryo frost sheen on laboratory plate when floor < 255 K
  let T_floor = u.sphere_thermo.y;
  let cryo_w = select(0.0, clamp((255.0 - T_floor) / 95.0, 0.0, 1.0), in_box);
  base_alb = mix(base_alb, vec3<f32>(0.46, 0.74, 0.94), cryo_w * 0.55);

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, wp, n, normalize(u.light_dir_amb.xyz));
  let rough = select(0.54, 0.22, cryo_w > 0.25);
  var col = shade_studio_pbr(
    n, v, wp, base_alb, vec3<f32>(0.04), 0.06, rough, 0.0,
    293.0, shadow, u
  );
  // Textured forge heating-coil hearth glow on hot floor plate (preserves crisp shadows & liquid contrast!)
  if (in_box && T_floor > 780.0) {
    let coil = 0.52 + 0.48 * (1.0 - grid) * (0.65 + 0.35 * sin(wp.x * 3.14159) * sin(wp.z * 3.14159));
    let radial = 1.0 - smoothstep(1.5, max(3.5, 0.58 * (u.box_max.x - u.box_min.x)), length(wp.xz - 0.5 * (u.box_min.xz + u.box_max.xz)));
    let hearth = (0.34 + 0.36 * radial) * coil * (0.45 + 0.55 * shadow);
    col = col + ulg_planck_emission_lin(T_floor) * hearth * 0.48;
  }

  // Smooth distance fade into studio horizon (scales dynamically with 10x arena footprint!)
  let dist = length(wp.xz - 0.5 * (u.box_min.xz + u.box_max.xz));
  let box_r = max(11.0, length(0.5 * (u.box_max.xz - u.box_min.xz)) * 1.45);
  let fade = 1.0 - smoothstep(box_r, box_r * 2.25, dist);
  col = mix(u.ground_lin.xyz * 0.75, col, fade);
  return vec4<f32>(col, 1.0);
}
`;

// ---- Pass 2b: Instanced Rigid Shapes + Wrecking Sphere PBR ----
const SOLID_MESH_PBR_WGSL = /* wgsl */ `
${RENDER_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(3) var<storage, read> shape_indices: array<u32>;
@group(0) @binding(4) var shadow_tex: texture_depth_2d;

struct MeshOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) temp_k: f32,
  @location(4) intact_frac: f32,
};

@vertex
fn vs_rigid_mesh(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> MeshOut {
  var out: MeshOut;
  let bi = shape_indices[inst];
  let b = bodies[bi];
  if (b.thermo_scale.y <= 0.05 || u.cam_pos_mode.w > 2.5) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.temp_k = 293.15;
    out.intact_frac = 0.0;
    return out;
  }
  let q_vis = quat_mul_r(b.quat, b.mesh_q_off);
  let erode = pow(clamp(b.thermo_scale.y, 0.25, 1.0), 0.3333);
  let wp = b.pos_m.xyz + quat_rot_r(q_vis, local_pos * (b.thermo_scale.z * erode));
  let wn = normalize(quat_rot_r(q_vis, local_n));
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.mat_id = u32(round(b.info.x));
  out.temp_k = b.thermo_scale.x;
  out.intact_frac = b.thermo_scale.y;
  return out;
}

@fragment
fn fs_rigid_mesh(in: MeshOut) -> @location(0) vec4<f32> {
  let mat = materials[in.mat_id];
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let mode = u32(round(u.cam_pos_mode.w));

  var alb = mat.albedo.xyz;
  var f0 = mat.optics.xyz;
  var met = mat.albedo.w;
  var rough = mat.optics.w;
  var trans = mat.surf.y;

  if (mode == 1u) {
    alb = thermal_colormap_lin(in.temp_k);
    f0 = vec3<f32>(0.04); met = 0.0; rough = 0.35; trans = 0.0;
  } else if (mode == 2u) {
    // Phase / Regime view: cool steel-blue = coherent rigid solid
    alb = vec3<f32>(0.12, 0.38, 0.72);
    f0 = vec3<f32>(0.05); met = 0.15; rough = 0.32; trans = 0.0;
  }

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(
    n, v, in.world_pos, alb, f0, met, rough, trans,
    select(in.temp_k, 293.0, mode == 1u || mode == 2u), shadow, u
  );
  return vec4<f32>(col, 1.0);
}

@vertex
fn vs_wrecking_sphere(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>
) -> MeshOut {
  var out: MeshOut;
  if (u.sphere_pos_r.w <= 0.0) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.temp_k = 293.15;
    out.intact_frac = 1.0;
    return out;
  }
  let wp = u.sphere_pos_r.xyz + local_pos * u.sphere_pos_r.w;
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = normalize(local_n);
  out.mat_id = 0u;
  out.temp_k = u.sphere_thermo.x;
  out.intact_frac = 1.0;
  return out;
}

@fragment
fn fs_wrecking_sphere(in: MeshOut) -> @location(0) vec4<f32> {
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let T_sp = in.temp_k;
  let cryo = clamp((255.0 - T_sp) / 140.0, 0.0, 1.0);
  let hot = clamp((T_sp - 450.0) / 900.0, 0.0, 1.0);

  // Machined forged tungsten/steel thermal actuator sphere (frosts icy blue when cryogenic, glows Planck incandescent when hot!)
  var alb = mix(vec3<f32>(0.24, 0.27, 0.32), vec3<f32>(0.32, 0.68, 0.96), cryo);
  alb = mix(alb, vec3<f32>(0.18, 0.14, 0.12), hot);
  let f0 = mix(vec3<f32>(0.62, 0.64, 0.68), vec3<f32>(0.14, 0.32, 0.48), cryo);
  let met = mix(0.88, 0.22, cryo);
  let rough = mix(0.24, 0.16, cryo);

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(n, v, in.world_pos, alb, f0, met, rough, 0.0, T_sp, shadow, u);
  return vec4<f32>(col, 1.0);
}
`;

// ---- Pass 2b1: Live 3D PBR Articulated Joint Rods/Pins + Copper EM Induction Coil Rings ----
const JOINT_AND_COIL_PBR_WGSL = /* wgsl */ `
${RENDER_SHARED_WGSL}

struct JointRow {
  ids_type: vec4<f32>,
  anchor_a: vec4<f32>,
  anchor_b: vec4<f32>,
  axis_a: vec4<f32>,
  axis_b: vec4<f32>,
  motor_state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<HybridBody>;
@group(0) @binding(2) var<storage, read> joints: array<JointRow>;
@group(0) @binding(3) var shadow_tex: texture_depth_2d;

struct JointOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) kind: u32,
  @location(3) drive_level: f32,
};

@vertex
fn vs_joint_mesh(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> JointOut {
  var out: JointOut;
  let j = joints[inst];
  if (j.motor_state.w >= 0.5) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.kind = 0u;
    out.drive_level = 0.0;
    return out;
  }

  let ia = i32(round(j.ids_type.x));
  let ib = i32(round(j.ids_type.y));
  let jtype = u32(round(j.ids_type.z));
  let ba = bodies[u32(max(0, ia))];
  let pa = ba.pos_m.xyz + quat_rot_r(ba.quat, j.anchor_a.xyz);
  var pb = j.anchor_b.xyz;
  if (ib >= 0) {
    let bb = bodies[u32(ib)];
    pb = bb.pos_m.xyz + quat_rot_r(bb.quat, j.anchor_b.xyz);
  }

  let diff = pb - pa;
  let dist = length(diff);
  let mid = 0.5 * (pa + pb);

  // For hinge/ball/weld where anchors coincide (dist < 0.08), draw a machined shaft pin along axis_a!
  // For spring/piston/offset links, draw a telescoping cylinder rod connecting pa -> pb!
  var dir = vec3<f32>(0.0, 1.0, 0.0);
  var half_len = 0.34;
  var rad = 0.10;
  if (dist > 0.08 && (jtype == 2u || jtype == 3u)) {
    dir = diff / dist;
    half_len = 0.5 * dist;
    rad = select(0.085, 0.065, jtype == 3u);
  } else {
    dir = normalize(quat_rot_r(ba.quat, j.axis_a.xyz));
    half_len = select(0.32, 0.44, jtype == 1u);
    rad = select(0.11, 0.13, jtype == 1u);
  }

  let ref_v = select(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), abs(dir.x) > 0.85);
  let t1 = normalize(cross(dir, ref_v));
  let t2 = normalize(cross(dir, t1));

  // Cylinder mesh local Y is along shaft axis in [-1, 1], XZ is unit circle
  let wp = mid + t1 * (local_pos.x * rad) + dir * (local_pos.y * half_len) + t2 * (local_pos.z * rad);
  let wn = normalize(t1 * local_n.x + dir * local_n.y + t2 * local_n.z);

  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.kind = jtype;
  out.drive_level = clamp(abs(j.motor_state.x) * 0.25 + select(0.0, 0.35, j.motor_state.y > 0.0), 0.0, 1.0);
  return out;
}

@fragment
fn fs_joint_mesh(in: JointOut) -> @location(0) vec4<f32> {
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  // Machined brass/copper for motorized hinges, brushed titanium for sliders, spring steel for springs
  var alb = vec3<f32>(0.55, 0.58, 0.64);
  var f0 = vec3<f32>(0.68, 0.70, 0.74);
  if (in.kind == 1u) {
    alb = vec3<f32>(0.85, 0.62, 0.24);
    f0 = vec3<f32>(0.92, 0.72, 0.32);
  } else if (in.kind == 2u) {
    alb = vec3<f32>(0.36, 0.66, 0.78);
    f0 = vec3<f32>(0.56, 0.74, 0.82);
  } else if (in.kind == 3u) {
    alb = vec3<f32>(0.78, 0.38, 0.22);
    f0 = vec3<f32>(0.84, 0.48, 0.32);
  }
  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(n, v, in.world_pos, alb, f0, 0.90, 0.24, 0.0, 293.0, shadow, u);
  return vec4<f32>(col, 1.0);
}

@vertex
fn vs_em_coil(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> JointOut {
  var out: JointOut;
  let r_coil = u.em_coil_pos_r.w;
  if (r_coil <= 0.05 || u.em_coil_meta.x <= 0.001) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.kind = 9u;
    out.drive_level = 0.0;
    return out;
  }
  // 4 stacked water-cooled copper induction turns around em_coil_pos_r.xyz!
  let turn_y = (f32(inst) - 1.5) * (r_coil * 0.28);
  let wp = u.em_coil_pos_r.xyz + vec3<f32>(local_pos.x * r_coil, local_pos.y * r_coil + turn_y, local_pos.z * r_coil);
  out.pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = normalize(local_n);
  out.kind = 9u;
  out.drive_level = clamp(u.em_coil_meta.x / 1800.0, 0.0, 1.0);
  return out;
}

@fragment
fn fs_em_coil(in: JointOut) -> @location(0) vec4<f32> {
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  // Real copper F0 (Cu Gate 1 optics) + subtle energized RF field pulse along energized turns
  let alb = vec3<f32>(0.92, 0.44, 0.24);
  let f0 = vec3<f32>(0.96, 0.64, 0.54);
  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  var col = shade_studio_pbr(n, v, in.world_pos, alb, f0, 0.96, 0.20, 0.0, 293.0, shadow, u);
  let pulse = 0.55 + 0.45 * sin(u.sphere_thermo.z * 7.5 + in.world_pos.y * 2.5);
  let rim = pow(clamp(1.0 - max(0.0, dot(n, v)), 0.0, 1.0), 2.5);
  col = col + vec3<f32>(0.18, 0.62, 1.15) * (rim * 0.45 * in.drive_level * pulse);
  return vec4<f32>(col, 1.0);
}
`;

// ---- Pass 2b2: Faceted 3D Shattered Solid Shards (reg == 2) — Identical Parent PBR Optics! ----
const SHARD_MESH_PBR_WGSL = /* wgsl */ `
${RENDER_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var shadow_tex: texture_depth_2d;

struct ShardOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) temp_k: f32,
};

fn shard_hash(n: u32) -> f32 {
  var h = n * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

fn axis_angle_quat(axis: vec3<f32>, angle: f32) -> vec4<f32> {
  let half_a = angle * 0.5;
  return vec4<f32>(axis * sin(half_a), cos(half_a));
}

@vertex
fn vs_shard_mesh(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> ShardOut {
  var out: ShardOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  let mode = u32(round(u.cam_pos_mode.w));
  if (reg != 2u || mode > 2u) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.temp_k = 293.15;
    return out;
  }

  let h0 = shard_hash(inst * 3u + 11u);
  let h1 = shard_hash(inst * 3u + 53u);
  let h2 = shard_hash(inst * 3u + 97u);

  // Per-shard deterministic crystal/chunk aspect ratio & kinematic rolling tumble (zero rest jitter!)
  let aspect = vec3<f32>(0.80 + 0.42 * h0, 0.72 + 0.44 * h1, 0.80 + 0.42 * h2);
  let base_axis = normalize(vec3<f32>(h0 - 0.5, h1 - 0.5, h2 - 0.5) + vec3<f32>(0.01, 0.02, 0.03));
  let q_base = axis_angle_quat(base_axis, h2 * 6.2831853);
  // Rolling angle advances purely from physical spatial displacement (p / r), stopping cleanly at rest!
  let roll_ang = (wp.pos_r.x + wp.pos_r.z * 0.7 - wp.pos_r.y * 0.5) / max(0.08, wp.pos_r.w);
  let roll_axis = normalize(vec3<f32>(h1 - 0.5, 0.35, 0.5 - h0));
  let q_vis = quat_mul_r(axis_angle_quat(roll_axis, roll_ang * 0.55), q_base);

  let r = wp.pos_r.w * u.sphere_thermo.w * 0.96;
  let p_local = local_pos * aspect * r;
  let n_local = normalize(local_n / aspect);
  let p_world = wp.pos_r.xyz + quat_rot_r(q_vis, p_local);
  let n_world = normalize(quat_rot_r(q_vis, n_local));

  out.pos = u.view_proj * vec4<f32>(p_world, 1.0);
  out.world_pos = p_world;
  out.world_n = n_world;
  out.mat_id = u32(round(local_parts[inst].pmeta.z));
  out.temp_k = wp.thermo.x;
  return out;
}

@fragment
fn fs_shard_mesh(in: ShardOut) -> @location(0) vec4<f32> {
  // Identical Gate 1-2 PBR optics & lighting path as intact parent rigid bodies (fs_rigid_mesh)!
  let mat = materials[in.mat_id];
  let n = normalize(in.world_n);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let mode = u32(round(u.cam_pos_mode.w));

  var alb = mat.albedo.xyz;
  var f0 = mat.optics.xyz;
  var met = mat.albedo.w;
  var rough = mat.optics.w;
  var trans = mat.surf.y;

  if (mode == 1u) {
    alb = thermal_colormap_lin(in.temp_k);
    f0 = vec3<f32>(0.04); met = 0.0; rough = 0.35; trans = 0.0;
  } else if (mode == 2u) {
    alb = vec3<f32>(0.92, 0.44, 0.08);
    f0 = vec3<f32>(0.05); met = 0.1; rough = 0.35; trans = 0.0;
  }

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, in.world_pos, n, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(
    n, v, in.world_pos, alb, f0, met, rough, trans,
    select(in.temp_k, 293.0, mode == 1u || mode == 2u), shadow, u
  );
  return vec4<f32>(col, 1.0);
}
`;

// ---- Pass 2c: Ray-Sphere PBR Impostors (Raw Particle View Mode == 3) ----
const PARTICLE_IMPOSTOR_PBR_WGSL = /* wgsl */ `
${RENDER_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var shadow_tex: texture_depth_2d;

struct PartOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) view_center: vec3<f32>,
  @location(2) radius: f32,
  @location(3) @interpolate(flat) mat_id: u32,
  @location(4) @interpolate(flat) regime: u32,
  @location(5) temp_k: f32,
};

@vertex
fn vs_part_impostor(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) inst: u32
) -> PartOut {
  var out: PartOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  let mode = u32(round(u.cam_pos_mode.w));
  // Raw Particle View (mode == 3) renders all non-vapor particles as PBR spheres;
  // fractured shards (reg == 2) in modes 0/1/2 render as real faceted 3D PBR meshes via shardMeshPipe!
  let visible = (mode == 3u && reg != 3u);
  if (!visible) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.view_center = vec3<f32>(0.0);
    out.radius = 0.0;
    out.mat_id = 0u;
    out.regime = 0u;
    out.temp_k = 293.15;
    return out;
  }

  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let c = corners[vid];
  let r = wp.pos_r.w * u.sphere_thermo.w * select(0.92, 1.0, mode == 3u);
  let vc = (u.view * vec4<f32>(wp.pos_r.xyz, 1.0)).xyz;
  let corner_v = vc + vec3<f32>(c * r, 0.0);
  out.pos = u.proj * vec4<f32>(corner_v, 1.0);
  out.uv = c;
  out.view_center = vc;
  out.radius = r;
  out.mat_id = u32(round(local_parts[inst].pmeta.z));
  out.regime = reg;
  out.temp_k = wp.thermo.x;
  return out;
}

struct FragOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@fragment
fn fs_part_impostor(in: PartOut) -> FragOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = vec3<f32>(in.uv.x, in.uv.y, nz);
  let p_view = in.view_center + n_view * in.radius;
  let clip = u.proj * vec4<f32>(p_view, 1.0);
  let frag_z = clip.z / max(1e-5, clip.w);
  if (frag_z <= 0.0 || frag_z >= 1.0) { discard; }

  let p_world = (u.inv_view * vec4<f32>(p_view, 1.0)).xyz;
  let n_world = normalize((u.inv_view * vec4<f32>(n_view, 0.0)).xyz);
  let v_world = normalize(u.cam_pos_mode.xyz - p_world);
  let mat = materials[in.mat_id];
  let mode = u32(round(u.cam_pos_mode.w));

  var alb = mat.albedo.xyz;
  var f0 = mat.optics.xyz;
  var met = mat.albedo.w;
  var rough = mat.optics.w;
  var trans = mat.surf.y;

  if (mode == 1u) {
    alb = thermal_colormap_lin(in.temp_k);
    f0 = vec3<f32>(0.04); met = 0.0; rough = 0.35; trans = 0.0;
  } else if (mode == 2u) {
    // Phase / Regime view: amber-orange = brittle fractured granular shard!
    alb = vec3<f32>(0.92, 0.44, 0.08);
    f0 = vec3<f32>(0.05); met = 0.1; rough = 0.35; trans = 0.0;
  } else if (mode == 3u && in.regime == 1u) {
    rough = 0.08;
  }

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, p_world, n_world, normalize(u.light_dir_amb.xyz));
  let col = shade_studio_pbr(
    n_world, v_world, p_world, alb, f0, met, rough, trans,
    select(in.temp_k, 293.0, mode == 1u || mode == 2u), shadow, u
  );
  var out: FragOut;
  out.color = vec4<f32>(col, 1.0);
  out.depth = frag_z;
  return out;
}
`;

// ---- Pass 2d: Translucent Volumetric Vapor / Reactive Gas Plumes (reg == 3: H2, Steam, CO2) ----
// Physical Ideal-Gas Liquid->Vapor Volume Expansion: V_vap/V_liq = rho_liq / rho_vap (~160x..1600x in 3D volume => ~5.5x..8.5x radius!)
// with Beer-Lambert optical mass conservation (alpha scales down as the cloud expands and contracts back during ceiling condensation!)
const VAPOR_PLUME_WGSL = /* wgsl */ `
${RENDER_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> materials: array<MaterialRow>;

struct VaporOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) wisp_uv: vec2<f32>,
  @location(2) temp_k: f32,
  @location(3) world_pos: vec3<f32>,
  @location(4) seed: f32,
  @location(5) rad_ratio: f32,
};

fn vapor_hash(n: u32) -> f32 {
  var h = n * 747796405u + 2891336453u;
  h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u;
  h = (h >> 22u) ^ h;
  return f32(h & 0x00ffffffu) / 16777216.0;
}

@vertex
fn vs_vapor(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) inst: u32
) -> VaporOut {
  var out: VaporOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  if (reg != 3u) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.wisp_uv = vec2<f32>(0.0);
    out.temp_k = 293.15;
    out.world_pos = vec3<f32>(0.0);
    out.seed = 0.0;
    out.rad_ratio = 1.0;
    return out;
  }
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let c = corners[vid];
  let h0 = vapor_hash(inst * 2u + 1u);
  let h1 = vapor_hash(inst * 2u + 7919u);

  // First-principles Ideal-Gas Liquid->Vapor 3D Volumetric Expansion:
  //   V_vap / V_liq = rho_liq / rho_gas(T, 1 atm) (~160x..1600x volume => r_vap / r_liq = (V_vap / V_liq)^(1/3) ~ 5.4x..8.5x!)
  //   Smoothly contracts as the vapor cools toward condensation (melt: 2.0 -> 1.65) on the cold ceiling!
  let mat_id = u32(round(local_parts[inst].pmeta.z));
  let rho_liq = max(50.0, materials[mat_id].mech.y);
  let rho_gas = max(0.12, 220.0 / max(180.0, wp.thermo.x));
  let vol_ratio = clamp(rho_liq / rho_gas, 125.0, 1800.0);
  let full_rad_ratio = clamp(pow(vol_ratio, 0.333333) * 0.68, 4.6, 8.2);
  let cond_frac = smoothstep(1.62, 1.96, wp.thermo.y);
  let rad_ratio = mix(2.2, full_rad_ratio, cond_frac) * (0.84 + 0.32 * h0);
  let r_phys = min(wp.pos_r.w, 0.21);
  let r = min(1.75, r_phys * rad_ratio) * u.sphere_thermo.w;

  // Subtle physical plume elongation along the parcel's live view-space velocity vector
  let v_view = (u.view * vec4<f32>(wp.vel_b.xyz, 0.0)).xy;
  let v_len = length(v_view);
  var offset_v = c * r;
  if (v_len > 0.25) {
    let v_dir = v_view / v_len;
    let stretch = clamp(v_len * 0.045, 0.0, 0.28);
    offset_v = offset_v + v_dir * (dot(offset_v, v_dir) * stretch);
  }
  let vc = (u.view * vec4<f32>(wp.pos_r.xyz, 1.0)).xyz;
  out.pos = u.proj * vec4<f32>(vc + vec3<f32>(offset_v, 0.0), 1.0);
  out.uv = c;
  let ang = h1 * 6.2831853;
  let ca = cos(ang);
  let sa = sin(ang);
  out.wisp_uv = vec2<f32>(c.x * ca - c.y * sa, c.x * sa + c.y * ca);
  out.temp_k = wp.thermo.x;
  out.world_pos = wp.pos_r.xyz;
  out.seed = h0;
  out.rad_ratio = rad_ratio;
  return out;
}

@fragment
fn fs_vapor(in: VaporOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 >= 1.0) { discard; }
  // Wide soft Gaussian cloud + C1-zero outer boundary + 2-octave rotated curl breakup -> continuous billowing steam!
  let one_m = max(0.0, 1.0 - r2);
  let gauss = exp(-2.5 * r2) * (one_m * one_m);
  let p = in.wisp_uv * 2.35;
  let w1 = 0.5 + 0.5 * sin(p.x * 1.65 + cos(p.y * 1.85 + in.seed * 6.28318));
  let w2 = 0.5 + 0.5 * cos(p.y * 2.20 - sin(p.x * 2.05 - in.seed * 4.71239));
  let wisp = mix(0.45, 1.18, 0.62 * w1 + 0.38 * w2);
  let soft = clamp(gauss * wisp, 0.0, 1.0);
  let is_light = u.light_dir_amb.w > 0.5;
  let main_l = clamp(u.sky_zen_lin.w, 0.0, 1.0);
  // Transparent steam / H2 mist lit physically by Studio Main Light + Glowing Blackbody Point Lights!
  let base_plume = select(vec3<f32>(0.76, 0.88, 0.98), vec3<f32>(0.50, 0.65, 0.82), is_light);
  var lit_plume = base_plume * mix(0.035, 1.0, main_l);
  lit_plume = lit_plume + ulg_volumetric_blackbody_scatter(
    in.world_pos, u.sphere_pos_r.xyz, u.sphere_pos_r.w, u.sphere_thermo.x, base_plume
  );
  if (u.hot_mat_light.w > 760.0) {
    lit_plume = lit_plume + ulg_volumetric_blackbody_scatter(
      in.world_pos, u.hot_mat_light.xyz, 1.45, u.hot_mat_light.w, base_plume
    ) * 0.72;
  }
  let hot_flash = clamp((in.temp_k - 1850.0) / 1400.0, 0.0, 1.0);
  let spark = ulg_planck_emission_lin(in.temp_k) * hot_flash * 0.22;
  // Optical mass conservation: larger expanded steam clouds spread the same H2O mass thinner (~1 / rad_ratio)!
  let mass_atten = clamp(3.6 / max(2.2, in.rad_ratio), 0.32, 1.25);
  let alpha = clamp(soft * select(0.052, 0.045, is_light) * mass_atten, 0.0, 0.085);
  return vec4<f32>((lit_plume + spark) * alpha, alpha);
}
`;

// ---- Pass 3a: Localized SPH Fluid Depth + Additive Optical/Thickness Splatting ----
const FLUID_SPLAT_WGSL = /* wgsl */ `
${RENDER_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<MaterialRow>;
@group(0) @binding(2) var<storage, read> local_parts: array<LocalPart>;
@group(0) @binding(3) var<storage, read> world_parts: array<WorldPart>;
@group(0) @binding(4) var solid_depth_tex: texture_depth_2d;
@group(0) @binding(5) var front_fluid_depth_tex: texture_2d<f32>;
@group(0) @binding(6) var<storage, read> sph_state: array<vec4<f32>>;

struct FluidVsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) view_center: vec3<f32>,
  @location(2) radius: f32,
  @location(3) @interpolate(flat) mat_id: u32,
  @location(4) temp_k: f32,
};

@vertex
fn vs_fluid_splat(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) inst: u32
) -> FluidVsOut {
  var out: FluidVsOut;
  let wp = world_parts[inst];
  let reg = u32(round(wp.thermo.w));
  // Render smooth fluid surface for localized SPH liquid particles (reg == 1) whenever not in raw Particle View!
  if (reg != 1u || u.cam_pos_mode.w > 2.5) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.view_center = vec3<f32>(0.0);
    out.radius = 0.0;
    out.mat_id = 0u;
    out.temp_k = 293.15;
    return out;
  }
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let c = corners[vid];
  let mat_id = u32(round(local_parts[inst].pmeta.z));
  let rho_rest = max(100.0, materials[mat_id].mech.y);
  let rho_live = sph_state[inst].x;
  // Density-adaptive fluid splat radius:
  //   - Dense connected liquid pool (rho ~ rho_rest): 1.54x overlap for a glass-smooth continuous surface
  //   - Isolated airborne condensing raindrop / splash droplet (low rho): crisp 0.48x physical droplet radius!
  let rho_ratio = select(0.0, rho_live / rho_rest, rho_live > 1.0);
  let r_scale = mix(0.48, 1.54, smoothstep(0.18, 0.72, rho_ratio));
  let r = wp.pos_r.w * r_scale * u.sphere_thermo.w;
  let vc = (u.view * vec4<f32>(wp.pos_r.xyz, 1.0)).xyz;
  out.pos = u.proj * vec4<f32>(vc + vec3<f32>(c * r, 0.0), 1.0);
  out.uv = c;
  out.view_center = vc;
  out.radius = r;
  out.mat_id = mat_id;
  out.temp_k = wp.thermo.x;
  return out;
}

struct DepthSplatOut {
  @location(0) linear_depth: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@fragment
fn fs_fluid_depth(in: FluidVsOut) -> DepthSplatOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let p_view = in.view_center + vec3<f32>(in.uv * in.radius, nz * in.radius);
  let clip = u.proj * vec4<f32>(p_view, 1.0);
  let frag_z = clip.z / max(1e-5, clip.w);
  if (frag_z <= 0.0 || frag_z >= 1.0) { discard; }

  // Reject fluid occluded behind opaque solid bodies!
  let px = vec2<i32>(in.pos.xy);
  let solid_z = textureLoad(solid_depth_tex, px, 0);
  if (frag_z >= solid_z) { discard; }

  var out: DepthSplatOut;
  out.linear_depth = vec4<f32>(-p_view.z, frag_z, 0.0, 1.0);
  out.depth = frag_z;
  return out;
}

struct ThickSplatOut {
  @location(0) thick_meta: vec4<f32>, // (thickness, tempK * w, metallic * w, w)
  @location(1) opt_alb: vec4<f32>,    // (albedo.rgb * w, ior * w)
  @location(2) opt_f0: vec4<f32>,     // (f0.rgb * w, trans * w)
};

@fragment
fn fs_fluid_thick(in: FluidVsOut) -> ThickSplatOut {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let p_view = in.view_center + vec3<f32>(in.uv * in.radius, nz * in.radius);
  let clip = u.proj * vec4<f32>(p_view, 1.0);
  let frag_z = clip.z / max(1e-5, clip.w);
  let px = vec2<i32>(in.pos.xy);
  let solid_z = textureLoad(solid_depth_tex, px, 0);
  if (frag_z >= solid_z) { discard; }

  let mat = materials[in.mat_id];
  let thick = 2.0 * nz * in.radius;
  // Isolate front-surface fluid optical properties (albedo, metallic, temp, IOR, transmission)
  // so foreground clear condensing water raindrops never inherit glowing molten droplets behind them!
  let front_lin_z = textureLoad(front_fluid_depth_tex, px, 0).r;
  let dz_front = max(0.0, (-p_view.z) - front_lin_z);
  let front_w = exp(-dz_front / max(0.22, in.radius * 1.35));
  let w = (nz * nz + 0.05) * max(0.002, front_w);
  var out: ThickSplatOut;
  out.thick_meta = vec4<f32>(thick, in.temp_k * w, mat.albedo.w * w, w);
  out.opt_alb = vec4<f32>(mat.albedo.xyz * w, mat.surf.x * w);
  out.opt_f0 = vec4<f32>(mat.optics.xyz * w, mat.surf.y * w);
  return out;
}
`;

// ---- Pass 3b: Separable Narrow-Range Bilateral Depth Smoothing ----
const FLUID_BILATERAL_WGSL = /* wgsl */ `
struct BlurParams {
  blur_dir: vec2<f32>,
  radius_px: f32,
  depth_thresh: f32,
};

@group(0) @binding(0) var<uniform> bp: BlurParams;
@group(0) @binding(1) var depth_in: texture_2d<f32>;

@vertex
fn vs_full(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4<f32> {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  return vec4<f32>(p[vid], 0.0, 1.0);
}

@fragment
fn fs_bilateral(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
  let dims = vec2<i32>(textureDimensions(depth_in));
  let px = vec2<i32>(pos.xy);
  let center = textureLoad(depth_in, clamp(px, vec2<i32>(0), dims - vec2<i32>(1)), 0);
  let d0 = center.r;
  if (d0 <= 0.001 || d0 > 5000.0) {
    return center;
  }

  let r_px = clamp(i32(bp.radius_px), 1, 14);
  let inv_2s2 = 1.0 / max(1.0, 2.0 * (f32(r_px) * 0.52) * (f32(r_px) * 0.52));
  let inv_2r2 = 1.0 / max(1e-4, 2.0 * bp.depth_thresh * bp.depth_thresh);
  let step_dir = vec2<i32>(i32(round(bp.blur_dir.x)), i32(round(bp.blur_dir.y)));

  var sum = d0;
  var wsum = 1.0;
  for (var k = -r_px; k <= r_px; k = k + 1) {
    if (k == 0) { continue; }
    let sc = clamp(px + step_dir * k, vec2<i32>(0), dims - vec2<i32>(1));
    let sample_d = textureLoad(depth_in, sc, 0).r;
    if (sample_d <= 0.001 || sample_d > 5000.0) { continue; }
    let dd = sample_d - d0;
    let w = exp(-f32(k * k) * inv_2s2 - (dd * dd) * inv_2r2);
    sum = sum + sample_d * w;
    wsum = wsum + w;
  }
  return vec4<f32>(sum / wsum, center.g, center.b, 1.0);
}
`;

// ---- Pass 3c: Final Physical Fluid + Foreground-Rejected Refraction + ACES Filmic Composite ----
const FLUID_COMPOSITE_WGSL = /* wgsl */ `
${RENDER_SHARED_WGSL}

@group(0) @binding(0) var<uniform> u: RenderUniforms;
@group(0) @binding(1) var scene_color_tex: texture_2d<f32>;
@group(0) @binding(2) var solid_depth_tex: texture_depth_2d;
@group(0) @binding(3) var fluid_depth_tex: texture_2d<f32>;
@group(0) @binding(4) var fluid_thick_tex: texture_2d<f32>;
@group(0) @binding(5) var fluid_alb_tex: texture_2d<f32>;
@group(0) @binding(6) var fluid_f0_tex: texture_2d<f32>;
@group(0) @binding(7) var shadow_tex: texture_depth_2d;

struct CompOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_comp(@builtin(vertex_index) vid: u32) -> CompOut {
  var p = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: CompOut;
  out.pos = vec4<f32>(p[vid], 0.0, 1.0);
  out.uv = vec2<f32>(p[vid].x * 0.5 + 0.5, 0.5 - p[vid].y * 0.5);
  return out;
}

fn view_pos_from_linear_z(uv: vec2<f32>, lin_z: f32, inv_proj: mat4x4<f32>) -> vec3<f32> {
  let ndc = vec4<f32>(uv.x * 2.0 - 1.0, 1.0 - uv.y * 2.0, 0.5, 1.0);
  let ray = inv_proj * ndc;
  let ray_dir = ray.xyz / max(1e-5, abs(ray.z)); // z == -1
  return ray_dir * lin_z;
}

@fragment
fn fs_comp(in: CompOut) -> @location(0) vec4<f32> {
  let dims = vec2<i32>(textureDimensions(scene_color_tex));
  let px = clamp(vec2<i32>(in.pos.xy), vec2<i32>(0), dims - vec2<i32>(1));
  let base_hdr = textureLoad(scene_color_tex, px, 0).rgb;

  let fd = textureLoad(fluid_depth_tex, px, 0);
  let lin_z = fd.r;
  let fluid_clip_z = fd.g;
  let thick_meta = textureLoad(fluid_thick_tex, px, 0);
  let w_sum = thick_meta.a;

  if (lin_z <= 0.001 || lin_z > 5000.0 || w_sum <= 0.001) {
    return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(base_hdr)), 1.0);
  }

  // Reconstruct smooth 3D view-space & world-space fluid normal from bilateral-smoothed depth
  let p_c = view_pos_from_linear_z(in.uv, lin_z, u.inv_proj);
  let inv_dims = 1.0 / vec2<f32>(dims);

  let d_r = textureLoad(fluid_depth_tex, clamp(px + vec2<i32>(1, 0), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;
  let d_l = textureLoad(fluid_depth_tex, clamp(px - vec2<i32>(1, 0), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;
  let d_u = textureLoad(fluid_depth_tex, clamp(px - vec2<i32>(0, 1), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;
  let d_d = textureLoad(fluid_depth_tex, clamp(px + vec2<i32>(0, 1), vec2<i32>(0), dims - vec2<i32>(1)), 0).r;

  var dx = vec3<f32>(1.0, 0.0, 0.0);
  let use_r = d_r > 0.001 && abs(d_r - lin_z) < 0.75;
  let use_l = d_l > 0.001 && abs(d_l - lin_z) < 0.75;
  if (use_r && use_l) {
    dx = view_pos_from_linear_z(in.uv + vec2<f32>(inv_dims.x, 0.0), d_r, u.inv_proj)
       - view_pos_from_linear_z(in.uv - vec2<f32>(inv_dims.x, 0.0), d_l, u.inv_proj);
  } else if (use_r) {
    dx = view_pos_from_linear_z(in.uv + vec2<f32>(inv_dims.x, 0.0), d_r, u.inv_proj) - p_c;
  } else if (use_l) {
    dx = p_c - view_pos_from_linear_z(in.uv - vec2<f32>(inv_dims.x, 0.0), d_l, u.inv_proj);
  }

  var dy = vec3<f32>(0.0, 1.0, 0.0);
  let use_u = d_u > 0.001 && abs(d_u - lin_z) < 0.75;
  let use_d = d_d > 0.001 && abs(d_d - lin_z) < 0.75;
  if (use_u && use_d) {
    dy = view_pos_from_linear_z(in.uv - vec2<f32>(0.0, inv_dims.y), d_u, u.inv_proj)
       - view_pos_from_linear_z(in.uv + vec2<f32>(0.0, inv_dims.y), d_d, u.inv_proj);
  } else if (use_u) {
    dy = view_pos_from_linear_z(in.uv - vec2<f32>(0.0, inv_dims.y), d_u, u.inv_proj) - p_c;
  } else if (use_d) {
    dy = p_c - view_pos_from_linear_z(in.uv + vec2<f32>(0.0, inv_dims.y), d_d, u.inv_proj);
  }

  var n_view = cross(dx, dy);
  let n_len = length(n_view);
  n_view = select(vec3<f32>(0.0, 0.0, 1.0), n_view / max(1e-6, n_len), n_len > 1e-6);
  if (n_view.z < 0.0) { n_view = -n_view; }

  let p_world = (u.inv_view * vec4<f32>(p_c, 1.0)).xyz;
  let n_world = normalize((u.inv_view * vec4<f32>(n_view, 0.0)).xyz);
  let v_world = normalize(u.cam_pos_mode.xyz - p_world);

  let thickness = clamp(thick_meta.r, 0.05, 6.0);
  let temp_k = thick_meta.g / w_sum;
  let metallic = clamp(thick_meta.b / w_sum, 0.0, 1.0);
  let alb_ior = textureLoad(fluid_alb_tex, px, 0) / w_sum;
  let f0_tr = textureLoad(fluid_f0_tex, px, 0) / w_sum;
  let alb_lin = alb_ior.rgb;
  let ior = clamp(alb_ior.a, 1.05, 3.0);
  let f0_rgb = f0_tr.rgb;
  let trans = clamp(f0_tr.a, 0.0, 0.95);
  let mode = u32(round(u.cam_pos_mode.w));

  let shadow = sample_shadow_pcf(shadow_tex, u.light_vp, p_world, n_world, normalize(u.light_dir_amb.xyz));

  if (mode == 1u) {
    let t_alb = thermal_colormap_lin(temp_k);
    let col = shade_studio_pbr(n_world, v_world, p_world, t_alb, vec3<f32>(0.04), 0.0, 0.14, 0.0, 293.0, shadow, u);
    return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  }
  if (mode == 2u) {
    // Phase / Regime view: luminous cyan-aqua = Localized SPH Liquid!
    let col = shade_studio_pbr(n_world, v_world, p_world, vec3<f32>(0.04, 0.82, 0.92), vec3<f32>(0.05), 0.05, 0.08, 0.25, 293.0, shadow, u);
    return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  }

  // Real Physical Liquid Shading:
  // 1. Dielectric Snell Refraction + FOREGROUND DEPTH REJECTION (Gate 4 anti-bleed!)
  let refract_strength = (1.0 - 1.0 / ior) * clamp(thickness * 0.35, 0.16, 0.95) * 0.068;
  let refr_uv = clamp(in.uv + vec2<f32>(n_view.x, -n_view.y) * refract_strength, vec2<f32>(0.001), vec2<f32>(0.999));
  let refr_px = clamp(vec2<i32>(refr_uv * vec2<f32>(dims)), vec2<i32>(0), dims - vec2<i32>(1));
  let refr_solid_z = textureLoad(solid_depth_tex, refr_px, 0);
  // Reject refracted sample if it hits a foreground solid object closer than the liquid surface!
  let valid_refr = refr_solid_z >= fluid_clip_z - 0.0005;
  let refr_bg = select(base_hdr, textureLoad(scene_color_tex, refr_px, 0).rgb, valid_refr);

  // 2. Beer-Lambert spectral transmission through liquid thickness (crystal-clear blue H2O / molten glass)
  let absorb_coeff = (vec3<f32>(1.0) - clamp(alb_lin, vec3<f32>(0.08), vec3<f32>(0.96))) * 1.15;
  let transmittance = exp(-absorb_coeff * clamp(thickness * 0.55, 0.08, 3.2));
  let refracted_col = refr_bg * transmittance;

  // 3. Pure specular GGX + Fresnel studio reflection (albedo=0 => ZERO milky diffuse clay on clear water!)
  // Clear transparent dielectrics (H2O, condensing rain) have near-zero continuum blackbody glow -> pass 293 K
  // to pure_spec_refl while opaque molten metals keep full live Planck incandescence via opaque_liquid!
  let liquid_rough = mix(0.032, 0.095, metallic);
  let pure_spec_refl = shade_studio_pbr(
    n_world, v_world, p_world, vec3<f32>(0.0), f0_rgb, metallic, liquid_rough, 0.0, 293.0, 1.0, u
  );
  // Pass real trans into opaque_liquid so Kirchhoff's Law suppresses orange blackbody bleed on transparent dielectrics!
  let opaque_liquid = shade_studio_pbr(
    n_world, v_world, p_world, alb_lin, f0_rgb, metallic, liquid_rough, trans, temp_k, shadow, u
  );
  let ndv = max(1e-4, dot(n_world, v_world));
  let F = ulg_fresnel_schlick(ndv, f0_rgb);

  // Exact Fresnel energy split:
  //   - Dielectric transparent liquids (H2O, condensing rain, aqueous solutions): 100% clear blue refracted fluid + crisp Fresnel!
  //   - Molten metals (Sn, Pb, Na, Al, Fe, Au): 100% complex-Fresnel liquid metal mirror + full Planck blackbody glow!
  let main_l = clamp(u.sky_zen_lin.w, 0.0, 1.0);
  let dielec_weight = smoothstep(0.15, 0.68, trans * (1.0 - metallic));
  let rim_blue = pow(clamp(1.0 - ndv, 0.0, 1.0), 2.2);
  var water_scatter = alb_lin * (0.08 + (1.0 - transmittance.r) * 0.22 + rim_blue * 0.14) * (0.55 + 0.45 * shadow) * mix(0.06, 1.0, main_l);
  water_scatter = water_scatter + ulg_volumetric_blackbody_scatter(
    p_world, u.sphere_pos_r.xyz, u.sphere_pos_r.w, u.sphere_thermo.x, alb_lin
  ) * 0.16;
  if (u.hot_mat_light.w > 760.0) {
    water_scatter = water_scatter + ulg_volumetric_blackbody_scatter(
      p_world, u.hot_mat_light.xyz, 1.45, u.hot_mat_light.w, alb_lin
    ) * 0.12;
  }
  let clear_fluid_hdr = refracted_col * (vec3<f32>(1.0) - F) + pure_spec_refl + water_scatter;
  let final_hdr = mix(opaque_liquid, clear_fluid_hdr, dielec_weight);

  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(final_hdr)), 1.0);
}
`;

// ---- Renderer Class ----

export function createUlgDynamicsRenderer(device, canvas, format) {
  const SHADOW_SIZE = 1024;
  const ctx = canvas.getContext('webgpu');
  const configured = configureCompatibleWebGpuCanvas(ctx, device, { preferCopySrc: false });
  format = configured.format || format;

  const uniformBuf = device.createBuffer({
    label: 'ulg-dyn-render-uniforms',
    size: 576, // 6*64 (384) + 12*16 (192) = 576 bytes exact
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });
  const blurHUniformBuf = device.createBuffer({
    label: 'ulg-dyn-blur-h',
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });
  const blurVUniformBuf = device.createBuffer({
    label: 'ulg-dyn-blur-v',
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });
  device.queue.writeBuffer(blurHUniformBuf, 0, new Float32Array([1, 0, 8, 0.45]));
  device.queue.writeBuffer(blurVUniformBuf, 0, new Float32Array([0, 1, 8, 0.45]));

  // Upload all 10 unit shape geometries once (+ dynamic custom meshes for arbitrary shapeId >= 10!)
  const shapeGeos = new Map();
  const customShapeGeos = new Map();
  const uploadGeoToMap = (map, shapeId, geo) => {
    const prev = map.get(shapeId);
    if (prev) {
      try { prev.vb.destroy(); prev.ib.destroy(); } catch {}
    }
    const indexFormat = geo.indexFormat || (geo.indices instanceof Uint32Array ? 'uint32' : 'uint16');
    const rawIdx = geo.indices;
    let uploadIdx = rawIdx;
    if (indexFormat === 'uint16' && rawIdx.length % 2 !== 0) {
      uploadIdx = new Uint16Array(rawIdx.length + 1);
      uploadIdx.set(rawIdx);
      uploadIdx[rawIdx.length] = rawIdx[rawIdx.length - 1] || 0;
    }
    const vb = device.createBuffer({ label: `ulg-dyn-vb-${shapeId}`, size: Math.max(24, geo.vertices.byteLength), usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    const ib = device.createBuffer({ label: `ulg-dyn-ib-${shapeId}`, size: Math.max(4, Math.ceil(uploadIdx.byteLength / 4) * 4), usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(vb, 0, geo.vertices);
    device.queue.writeBuffer(ib, 0, uploadIdx);
    map.set(shapeId, { vb, ib, indexCount: geo.indexCount || rawIdx.length, indexFormat });
  };
  const uploadGeo = (shapeId, geo) => uploadGeoToMap(shapeGeos, shapeId, geo);
  const getShapeGeo = (shapeId) => customShapeGeos.get(shapeId) || shapeGeos.get(shapeId);
  uploadGeo(DYNAMICS_SHAPE_IDS.Box, createBeveledBoxGeometry());
  uploadGeo(DYNAMICS_SHAPE_IDS.Cylinder, createCylinderGeometry(20));
  uploadGeo(DYNAMICS_SHAPE_IDS.Sphere, createSphereGeometry(1, 20, 14));
  for (const t of TETRIS_TYPES) {
    uploadGeo(DYNAMICS_SHAPE_IDS[`Tetris_${t}`], createTetrisGeometry(t));
  }
  const coilTorusGeo = createTorusMesh({ majorRadius: 1.0, minorRadius: 0.085, radialSegs: 28, tubularSegs: 12 });
  const coilTorusVb = device.createBuffer({ label: 'ulg-dyn-coil-vb', size: coilTorusGeo.vertices.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  const coilTorusIb = device.createBuffer({ label: 'ulg-dyn-coil-ib', size: Math.ceil(coilTorusGeo.indices.byteLength / 4) * 4, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(coilTorusVb, 0, coilTorusGeo.vertices);
  device.queue.writeBuffer(coilTorusIb, 0, coilTorusGeo.indices);
  const hiSphereGeo = createSphereGeometry(1, 32, 24);
  const hiSphereVb = device.createBuffer({ label: 'ulg-dyn-hisp-vb', size: hiSphereGeo.vertices.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  const hiSphereIb = device.createBuffer({ label: 'ulg-dyn-hisp-ib', size: Math.ceil(hiSphereGeo.indices.byteLength / 4) * 4, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(hiSphereVb, 0, hiSphereGeo.vertices);
  device.queue.writeBuffer(hiSphereIb, 0, hiSphereGeo.indices);

  const shardGeo = createFacetedShardGeometry();
  const shardVb = device.createBuffer({ label: 'ulg-dyn-shard-vb', size: shardGeo.vertices.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
  const shardIb = device.createBuffer({ label: 'ulg-dyn-shard-ib', size: Math.ceil(shardGeo.indices.byteLength / 4) * 4, usage: GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST });
  device.queue.writeBuffer(shardVb, 0, shardGeo.vertices);
  device.queue.writeBuffer(shardIb, 0, shardGeo.indices);

  // Shadow depth texture (1024x1024 depth32float)
  const shadowTex = device.createTexture({
    label: 'ulg-dyn-shadow-tex',
    size: [SHADOW_SIZE, SHADOW_SIZE],
    format: 'depth32float',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
  });
  const shadowView = shadowTex.createView();

  // Dynamic size-dependent offscreen textures
  let texW = 0; let texH = 0;
  let sceneColorTex = null; let sceneDepthTex = null;
  let fluidDepthTex = null; let fluidDepthHwTex = null;
  let fluidBlurTmpTex = null; let fluidDepthSmoothTex = null;
  let fluidThickTex = null; let fluidAlbTex = null; let fluidF0Tex = null;

  // Bind-group layouts & pipelines
  const vtxPosNormLayout = [{
    arrayStride: 24,
    attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x3' },
      { shaderLocation: 1, offset: 12, format: 'float32x3' }
    ]
  }];
  const vtxPosOnlyLayout = [{
    arrayStride: 24,
    attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }]
  }];

  const shadowMeshMod = device.createShaderModule({ label: 'ulg-dyn-shadow-mesh', code: SHADOW_MESH_WGSL });
  const shadowPartMod = device.createShaderModule({ label: 'ulg-dyn-shadow-part', code: SHADOW_PARTICLE_WGSL });
  const studioEnvMod = device.createShaderModule({ label: 'ulg-dyn-studio-env', code: STUDIO_ENV_WGSL });
  const solidPbrMod = device.createShaderModule({ label: 'ulg-dyn-solid-pbr', code: SOLID_MESH_PBR_WGSL });
  const jointCoilMod = device.createShaderModule({ label: 'ulg-dyn-joint-coil', code: JOINT_AND_COIL_PBR_WGSL });
  const shardMeshMod = device.createShaderModule({ label: 'ulg-dyn-shard-mesh', code: SHARD_MESH_PBR_WGSL });
  const partImpMod = device.createShaderModule({ label: 'ulg-dyn-part-imp', code: PARTICLE_IMPOSTOR_PBR_WGSL });
  const vaporMod = device.createShaderModule({ label: 'ulg-dyn-vapor', code: VAPOR_PLUME_WGSL });
  const fluidSplatMod = device.createShaderModule({ label: 'ulg-dyn-fluid-splat', code: FLUID_SPLAT_WGSL });
  const fluidBlurMod = device.createShaderModule({ label: 'ulg-dyn-fluid-blur', code: FLUID_BILATERAL_WGSL });
  const fluidCompMod = device.createShaderModule({ label: 'ulg-dyn-fluid-comp', code: FLUID_COMPOSITE_WGSL });

  const shadowMeshPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-sh-mesh',
    layout: 'auto',
    vertex: { module: shadowMeshMod, entryPoint: 'vs_shadow_mesh', buffers: vtxPosOnlyLayout },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const shadowSpherePipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-sh-sp',
    layout: 'auto',
    vertex: { module: shadowMeshMod, entryPoint: 'vs_shadow_sphere', buffers: vtxPosOnlyLayout },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const shadowPartPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-sh-part',
    layout: 'auto',
    vertex: { module: shadowPartMod, entryPoint: 'vs_shadow_part', buffers: vtxPosOnlyLayout },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: { format: 'depth32float', depthWriteEnabled: true, depthCompare: 'less' }
  });

  const bgPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-bg',
    layout: 'auto',
    vertex: { module: studioEnvMod, entryPoint: 'vs_bg' },
    fragment: { module: studioEnvMod, entryPoint: 'fs_bg', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'always' }
  });
  const floorPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-floor',
    layout: 'auto',
    vertex: { module: studioEnvMod, entryPoint: 'vs_floor' },
    fragment: { module: studioEnvMod, entryPoint: 'fs_floor', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });

  const rigidMeshPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-rigid',
    layout: 'auto',
    vertex: { module: solidPbrMod, entryPoint: 'vs_rigid_mesh', buffers: vtxPosNormLayout },
    fragment: { module: solidPbrMod, entryPoint: 'fs_rigid_mesh', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const wreckSpherePipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-wreck',
    layout: 'auto',
    vertex: { module: solidPbrMod, entryPoint: 'vs_wrecking_sphere', buffers: vtxPosNormLayout },
    fragment: { module: solidPbrMod, entryPoint: 'fs_wrecking_sphere', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const jointMeshPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-joint',
    layout: 'auto',
    vertex: { module: jointCoilMod, entryPoint: 'vs_joint_mesh', buffers: vtxPosNormLayout },
    fragment: { module: jointCoilMod, entryPoint: 'fs_joint_mesh', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const emCoilPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-em-coil',
    layout: 'auto',
    vertex: { module: jointCoilMod, entryPoint: 'vs_em_coil', buffers: vtxPosNormLayout },
    fragment: { module: jointCoilMod, entryPoint: 'fs_em_coil', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const shardMeshPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-shard-mesh',
    layout: 'auto',
    vertex: { module: shardMeshMod, entryPoint: 'vs_shard_mesh', buffers: vtxPosNormLayout },
    fragment: { module: shardMeshMod, entryPoint: 'fs_shard_mesh', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });

  const partImpPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-part-imp',
    layout: 'auto',
    vertex: { module: partImpMod, entryPoint: 'vs_part_impostor' },
    fragment: { module: partImpMod, entryPoint: 'fs_part_impostor', targets: [{ format: 'rgba16float' }] },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const vaporPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-vapor',
    layout: 'auto',
    vertex: { module: vaporMod, entryPoint: 'vs_vapor' },
    fragment: {
      module: vaporMod,
      entryPoint: 'fs_vapor',
      targets: [{
        format: 'rgba16float',
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less' }
  });

  const fluidDepthPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-fl-depth',
    layout: 'auto',
    vertex: { module: fluidSplatMod, entryPoint: 'vs_fluid_splat' },
    fragment: { module: fluidSplatMod, entryPoint: 'fs_fluid_depth', targets: [{ format: 'rg32float' }] },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const additiveBlend = {
    color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
    alpha: { srcFactor: 'one', dstFactor: 'one', operation: 'add' }
  };
  const fluidThickPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-fl-thick',
    layout: 'auto',
    vertex: { module: fluidSplatMod, entryPoint: 'vs_fluid_splat' },
    fragment: {
      module: fluidSplatMod,
      entryPoint: 'fs_fluid_thick',
      targets: [
        { format: 'rgba16float', blend: additiveBlend },
        { format: 'rgba16float', blend: additiveBlend },
        { format: 'rgba16float', blend: additiveBlend }
      ]
    },
    primitive: { topology: 'triangle-list' }
  });
  const fluidBlurPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-fl-blur',
    layout: 'auto',
    vertex: { module: fluidBlurMod, entryPoint: 'vs_full' },
    fragment: { module: fluidBlurMod, entryPoint: 'fs_bilateral', targets: [{ format: 'rg32float' }] },
    primitive: { topology: 'triangle-list' }
  });
  const fluidCompPipe = device.createRenderPipeline({
    label: 'ulg-dyn-pipe-fl-comp',
    layout: 'auto',
    vertex: { module: fluidCompMod, entryPoint: 'vs_comp' },
    fragment: { module: fluidCompMod, entryPoint: 'fs_comp', targets: [{ format }] },
    primitive: { topology: 'triangle-list' }
  });

  // Static bind groups that don't depend on session/size
  const bgBg = device.createBindGroup({
    layout: bgPipe.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: uniformBuf } }]
  });
  const bgFloor = device.createBindGroup({
    layout: floorPipe.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: uniformBuf } },
      { binding: 1, resource: shadowView }
    ]
  });
  const bgShadowSphere = device.createBindGroup({
    layout: shadowSpherePipe.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: uniformBuf } }]
  });
  const bgWreckSphere = device.createBindGroup({
    layout: wreckSpherePipe.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: uniformBuf } },
      { binding: 4, resource: shadowView }
    ]
  });
  const bgEmCoil = device.createBindGroup({
    layout: emCoilPipe.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: uniformBuf } },
      { binding: 3, resource: shadowView }
    ]
  });

  // Session-bound resources
  let boundSession = null;
  let shapeDraws = []; // { shapeId, idxBuf, count, bgShadow, bgRigid }
  let bgJoints = null;
  let bgShadowPart = null;
  let bgShardMesh = null;
  let bgPartImp = null;
  let bgVapor = null;
  let bgFluidDepth = null;
  let bgFluidThick = null;
  let bgBlurH = null;
  let bgBlurH2 = null;
  let bgBlurV = null;
  let bgComp = null;

  function rebuildSizeTargets(w, h) {
    if (w === texW && h === texH && sceneColorTex) return;
    texW = Math.max(1, Math.trunc(w));
    texH = Math.max(1, Math.trunc(h));
    for (const t of [sceneColorTex, sceneDepthTex, fluidDepthTex, fluidDepthHwTex, fluidBlurTmpTex, fluidDepthSmoothTex, fluidThickTex, fluidAlbTex, fluidF0Tex]) {
      try { t?.destroy(); } catch {}
    }
    const mkCol = (lbl) => device.createTexture({
      label: lbl, size: [texW, texH], format: 'rgba16float',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    });
    const mkFluidDepth = (lbl) => device.createTexture({
      label: lbl, size: [texW, texH], format: 'rg32float',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    });
    const mkDepth = (lbl) => device.createTexture({
      label: lbl, size: [texW, texH], format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    });
    sceneColorTex = mkCol('ulg-dyn-scene-col');
    sceneDepthTex = mkDepth('ulg-dyn-scene-depth');
    fluidDepthTex = mkFluidDepth('ulg-dyn-fl-depth');
    fluidDepthHwTex = mkDepth('ulg-dyn-fl-hwdepth');
    fluidBlurTmpTex = mkFluidDepth('ulg-dyn-fl-blur-tmp');
    fluidDepthSmoothTex = mkFluidDepth('ulg-dyn-fl-depth-smooth');
    fluidThickTex = mkCol('ulg-dyn-fl-thick');
    fluidAlbTex = mkCol('ulg-dyn-fl-alb');
    fluidF0Tex = mkCol('ulg-dyn-fl-f0');

    bgBlurH = device.createBindGroup({
      layout: fluidBlurPipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: blurHUniformBuf } },
        { binding: 1, resource: fluidDepthTex.createView() }
      ]
    });
    bgBlurH2 = device.createBindGroup({
      layout: fluidBlurPipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: blurHUniformBuf } },
        { binding: 1, resource: fluidDepthSmoothTex.createView() }
      ]
    });
    bgBlurV = device.createBindGroup({
      layout: fluidBlurPipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: blurVUniformBuf } },
        { binding: 1, resource: fluidBlurTmpTex.createView() }
      ]
    });
    bgComp = device.createBindGroup({
      layout: fluidCompPipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: uniformBuf } },
        { binding: 1, resource: sceneColorTex.createView() },
        { binding: 2, resource: sceneDepthTex.createView() },
        { binding: 3, resource: fluidDepthSmoothTex.createView() },
        { binding: 4, resource: fluidThickTex.createView() },
        { binding: 5, resource: fluidAlbTex.createView() },
        { binding: 6, resource: fluidF0Tex.createView() },
        { binding: 7, resource: shadowView }
      ]
    });
    if (boundSession) rebuildFluidSessionBindGroups();
  }

  function rebuildFluidSessionBindGroups() {
    if (!boundSession || !sceneDepthTex) return;
    const matBuf = boundSession.getResidentMaterialLutBuffer();
    const localBuf = boundSession.getResidentLocalParticlesBuffer();
    const worldBuf = boundSession.getResidentWorldParticlesBuffer();
    const sphStateBuf = boundSession.getResidentSphStateBuffer();
    bgFluidDepth = device.createBindGroup({
      layout: fluidDepthPipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: uniformBuf } },
        { binding: 1, resource: { buffer: matBuf } },
        { binding: 2, resource: { buffer: localBuf } },
        { binding: 3, resource: { buffer: worldBuf } },
        { binding: 4, resource: sceneDepthTex.createView() },
        { binding: 6, resource: { buffer: sphStateBuf } }
      ]
    });
    bgFluidThick = device.createBindGroup({
      layout: fluidThickPipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: uniformBuf } },
        { binding: 1, resource: { buffer: matBuf } },
        { binding: 2, resource: { buffer: localBuf } },
        { binding: 3, resource: { buffer: worldBuf } },
        { binding: 4, resource: sceneDepthTex.createView() },
        { binding: 5, resource: fluidDepthTex.createView() },
        { binding: 6, resource: { buffer: sphStateBuf } }
      ]
    });
  }

  function bindSession(session, rigidBodySpecs = []) {
    for (const d of shapeDraws) {
      try { d.idxBuf.destroy(); } catch {}
    }
    for (const g of customShapeGeos.values()) {
      try { g.vb.destroy(); g.ib.destroy(); } catch {}
    }
    customShapeGeos.clear();
    shapeDraws = [];
    bgJoints = null;
    boundSession = session;
    if (!session) return;

    const bodiesBuf = session.getResidentBodiesBuffer();
    const matBuf = session.getResidentMaterialLutBuffer();
    const localBuf = session.getResidentLocalParticlesBuffer();
    const worldBuf = session.getResidentWorldParticlesBuffer();
    const jointsBuf = session.getResidentJointsBuffer?.() || null;
    if (jointsBuf && (session.jointCount || 0) > 0) {
      bgJoints = device.createBindGroup({
        layout: jointMeshPipe.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniformBuf } },
          { binding: 1, resource: { buffer: bodiesBuf } },
          { binding: 2, resource: { buffer: jointsBuf } },
          { binding: 3, resource: shadowView }
        ]
      });
    }

    // Group body indices by shapeId so each shape (incl. arbitrary custom meshes shapeId >= 10) renders in ONE instanced draw call!
    const byShape = new Map();
    for (let i = 0; i < rigidBodySpecs.length; i += 1) {
      const spec = rigidBodySpecs[i];
      const sid = Number.isFinite(Number(spec.shapeId))
        ? Number(spec.shapeId)
        : (DYNAMICS_SHAPE_IDS[spec.shape] ?? 0);
      if (spec.customMesh && !customShapeGeos.has(sid)) {
        uploadGeoToMap(customShapeGeos, sid, spec.customMesh);
      }
      if (!byShape.has(sid)) byShape.set(sid, []);
      byShape.get(sid).push(i);
    }

    for (const [shapeId, list] of byShape.entries()) {
      const u32 = new Uint32Array(list);
      const idxBuf = device.createBuffer({
        label: `ulg-dyn-shape-idx-${shapeId}`,
        size: Math.max(4, u32.byteLength),
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
      });
      device.queue.writeBuffer(idxBuf, 0, u32);
      const bgShadow = device.createBindGroup({
        layout: shadowMeshPipe.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniformBuf } },
          { binding: 1, resource: { buffer: bodiesBuf } },
          { binding: 2, resource: { buffer: idxBuf } }
        ]
      });
      const bgRigid = device.createBindGroup({
        layout: rigidMeshPipe.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniformBuf } },
          { binding: 1, resource: { buffer: matBuf } },
          { binding: 2, resource: { buffer: bodiesBuf } },
          { binding: 3, resource: { buffer: idxBuf } },
          { binding: 4, resource: shadowView }
        ]
      });
      shapeDraws.push({ shapeId, idxBuf, count: list.length, bgShadow, bgRigid });
    }

    bgShadowPart = device.createBindGroup({
      layout: shadowPartPipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: uniformBuf } },
        { binding: 1, resource: { buffer: worldBuf } }
      ]
    });
    bgShardMesh = device.createBindGroup({
      layout: shardMeshPipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: uniformBuf } },
        { binding: 1, resource: { buffer: matBuf } },
        { binding: 2, resource: { buffer: localBuf } },
        { binding: 3, resource: { buffer: worldBuf } },
        { binding: 4, resource: shadowView }
      ]
    });
    bgPartImp = device.createBindGroup({
      layout: partImpPipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: uniformBuf } },
        { binding: 1, resource: { buffer: matBuf } },
        { binding: 2, resource: { buffer: localBuf } },
        { binding: 3, resource: { buffer: worldBuf } },
        { binding: 4, resource: shadowView }
      ]
    });
    bgVapor = device.createBindGroup({
      layout: vaporPipe.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: uniformBuf } },
        { binding: 1, resource: { buffer: worldBuf } },
        { binding: 2, resource: { buffer: localBuf } },
        { binding: 3, resource: { buffer: matBuf } }
      ]
    });
    rebuildSizeTargets(canvas.width, canvas.height);
    rebuildFluidSessionBindGroups();
  }

  function render({
    cameraPos = [12, 9, 14],
    cameraTarget = [0, 2.5, 0],
    renderMode = 0,
    isLightTheme = false,
    mainLight = true,
    particleScale = 1.0,
    timeSec = 0
  } = {}) {
    if (!boundSession) return;
    rebuildSizeTargets(canvas.width, canvas.height);

    const aspect = Math.max(0.2, canvas.width / Math.max(1, canvas.height));
    const view = mat4LookAt(cameraPos, cameraTarget, [0, 1, 0]);
    const proj = mat4Perspective((44 * Math.PI) / 180, aspect, 0.15, 480.0);
    const viewProj = mat4Mul(proj, view);
    const invProj = mat4Invert(proj);
    const invView = mat4Invert(view);

    const st = boundSession.getStateParams();
    const boxCx = 0.5 * (st.boxMin[0] + st.boxMax[0]);
    const boxCy = 0.5 * (st.boxMin[1] + st.boxMax[1]);
    const boxCz = 0.5 * (st.boxMin[2] + st.boxMax[2]);
    const lightDir = [0.46, 0.80, 0.38];
    const ldLen = Math.hypot(...lightDir);
    const lNorm = lightDir.map((v) => v / ldLen);
    const shHalf = Math.max(11.0, Math.max(st.boxMax[0] - st.boxMin[0], st.boxMax[2] - st.boxMin[2]) * 0.95);
    const lightDist = Math.max(26.0, shHalf * 2.35);
    const lightEye = [boxCx + lNorm[0] * lightDist, boxCy + lNorm[1] * lightDist, boxCz + lNorm[2] * lightDist];
    const lightView = mat4LookAt(lightEye, [boxCx, Math.max(1.5, st.boxMin[1] + 2.0), boxCz], [0, 1, 0]);
    const lightProj = mat4Ortho(-shHalf, shHalf, -shHalf, shHalf, 2.0, Math.max(62.0, lightDist * 2.5));
    const lightVp = mat4Mul(lightProj, lightView);

    const skyZen = mainLight
      ? (isLightTheme ? [0.68, 0.74, 0.80] : [0.028, 0.052, 0.095])
      : [0.004, 0.006, 0.012];
    const skyHor = mainLight
      ? (isLightTheme ? [0.88, 0.86, 0.80] : [0.082, 0.125, 0.190])
      : [0.008, 0.012, 0.020];
    const ground = mainLight
      ? (isLightTheme ? [0.58, 0.55, 0.50] : [0.032, 0.042, 0.056])
      : [0.003, 0.004, 0.007];

    const uF32 = new Float32Array(144);
    uF32.set(viewProj, 0);
    uF32.set(view, 16);
    uF32.set(proj, 32);
    uF32.set(invProj, 48);
    uF32.set(invView, 64);
    uF32.set(lightVp, 80);
    uF32.set([cameraPos[0], cameraPos[1], cameraPos[2], renderMode], 96);
    uF32.set([lNorm[0], lNorm[1], lNorm[2], isLightTheme ? 1.0 : 0.0], 100);
    uF32.set([st.spherePos[0], st.spherePos[1], st.spherePos[2], st.sphereRadius], 104);
    uF32.set([st.sphereTempK, st.floorTempK, timeSec, particleScale], 108);
    uF32.set([st.boxMin[0], st.boxMin[1], st.boxMin[2], texW], 112);
    uF32.set([st.boxMax[0], st.boxMax[1], st.boxMax[2], texH], 116);
    uF32.set([skyZen[0], skyZen[1], skyZen[2], mainLight ? 1.0 : 0.0], 120);
    uF32.set([skyHor[0], skyHor[1], skyHor[2], 1.0], 124);
    uF32.set([ground[0], ground[1], ground[2], 1.0], 128);
    const hotPos = Array.isArray(st.hotLightPos) ? st.hotLightPos : [0, 0, 0];
    const hotTempK = Number(st.hotLightTempK) || 0.0;
    uF32.set([hotPos[0], hotPos[1], hotPos[2], hotTempK], 132);
    const coilPos = Array.isArray(st.emCoilPos) ? st.emCoilPos : [0, 1.8, 0];
    uF32.set([coilPos[0], coilPos[1], coilPos[2], Number(st.emCoilRadius) || 0.0], 136);
    uF32.set([Number(st.emCoilCurrentA) || 0.0, Number(st.emFreqHz) || 25000.0, 0.0, 0.0], 140);
    device.queue.writeBuffer(uniformBuf, 0, uF32);

    const enc = device.createCommandEncoder({ label: 'ulg-dyn-render' });

    // ---- PASS 1: Directional PCF Shadow Map ----
    {
      const pass = enc.beginRenderPass({
        label: 'ulg-dyn-shadow-pass',
        colorAttachments: [],
        depthStencilAttachment: {
          view: shadowView,
          depthClearValue: 1.0,
          depthLoadOp: 'clear',
          depthStoreOp: 'store'
        }
      });
      if (renderMode !== 3) {
        pass.setPipeline(shadowMeshPipe);
        for (const sd of shapeDraws) {
          const geo = getShapeGeo(sd.shapeId);
          if (!geo || sd.count <= 0) continue;
          pass.setBindGroup(0, sd.bgShadow);
          pass.setVertexBuffer(0, geo.vb);
          pass.setIndexBuffer(geo.ib, geo.indexFormat || 'uint16');
          pass.drawIndexed(geo.indexCount, sd.count);
        }
      }
      if (st.sphereRadius > 0) {
        pass.setPipeline(shadowSpherePipe);
        pass.setBindGroup(0, bgShadowSphere);
        pass.setVertexBuffer(0, hiSphereVb);
        pass.setIndexBuffer(hiSphereIb, 'uint16');
        pass.drawIndexed(hiSphereGeo.indices.length, 1);
      }
      if (boundSession.particleCount > 0 && bgShadowPart) {
        const spGeo = shapeGeos.get(DYNAMICS_SHAPE_IDS.Sphere);
        pass.setPipeline(shadowPartPipe);
        pass.setBindGroup(0, bgShadowPart);
        pass.setVertexBuffer(0, spGeo.vb);
        pass.setIndexBuffer(spGeo.ib, 'uint16');
        pass.drawIndexed(spGeo.indexCount, boundSession.particleCount);
      }
      pass.end();
    }

    // ---- PASS 2: Offscreen HDR Scene + Solid Depth ----
    {
      const pass = enc.beginRenderPass({
        label: 'ulg-dyn-scene-pass',
        colorAttachments: [{
          view: sceneColorTex.createView(),
          clearValue: { r: 0.02, g: 0.03, b: 0.05, a: 1.0 },
          loadOp: 'clear',
          storeOp: 'store'
        }],
        depthStencilAttachment: {
          view: sceneDepthTex.createView(),
          depthClearValue: 1.0,
          depthLoadOp: 'clear',
          depthStoreOp: 'store'
        }
      });
      // Studio sky backdrop
      pass.setPipeline(bgPipe);
      pass.setBindGroup(0, bgBg);
      pass.draw(3);
      // Laboratory floor plate with PCF shadows & thermal glow
      pass.setPipeline(floorPipe);
      pass.setBindGroup(0, bgFloor);
      pass.draw(6);
      // Intact solid PBR shapes (incl. custom voxelized meshes & engineering gears/grippers/crucibles!)
      if (renderMode !== 3) {
        pass.setPipeline(rigidMeshPipe);
        for (const sd of shapeDraws) {
          const geo = getShapeGeo(sd.shapeId);
          if (!geo || sd.count <= 0) continue;
          pass.setBindGroup(0, sd.bgRigid);
          pass.setVertexBuffer(0, geo.vb);
          pass.setIndexBuffer(geo.ib, geo.indexFormat || 'uint16');
          pass.drawIndexed(geo.indexCount, sd.count);
        }
      }
      // Articulated Joint Pins, Hinge Axles, Slider Pistons & Springs (zero-copy from GPU jointsBuf!)
      if (renderMode !== 3 && bgJoints && (boundSession.jointCount || 0) > 0) {
        const cylGeo = shapeGeos.get(DYNAMICS_SHAPE_IDS.Cylinder);
        pass.setPipeline(jointMeshPipe);
        pass.setBindGroup(0, bgJoints);
        pass.setVertexBuffer(0, cylGeo.vb);
        pass.setIndexBuffer(cylGeo.ib, cylGeo.indexFormat || 'uint16');
        pass.drawIndexed(cylGeo.indexCount, boundSession.jointCount);
      }
      // Energized 3D Copper EM Induction Coil Turns
      if (st.emCoilRadius > 0.05 && st.emCoilCurrentA > 0.001) {
        pass.setPipeline(emCoilPipe);
        pass.setBindGroup(0, bgEmCoil);
        pass.setVertexBuffer(0, coilTorusVb);
        pass.setIndexBuffer(coilTorusIb, coilTorusGeo.indexFormat || 'uint16');
        pass.drawIndexed(coilTorusGeo.indexCount, 4);
      }
      // Thermal/Kinetic Wrecking Sphere
      if (st.sphereRadius > 0) {
        pass.setPipeline(wreckSpherePipe);
        pass.setBindGroup(0, bgWreckSphere);
        pass.setVertexBuffer(0, hiSphereVb);
        pass.setIndexBuffer(hiSphereIb, 'uint16');
        pass.drawIndexed(hiSphereGeo.indices.length, 1);
      }
      // Faceted 3D shattered solid shards (reg==2) inheriting exact parent Gate 1-2 PBR optics!
      if (renderMode !== 3 && boundSession.particleCount > 0 && bgShardMesh) {
        pass.setPipeline(shardMeshPipe);
        pass.setBindGroup(0, bgShardMesh);
        pass.setVertexBuffer(0, shardVb);
        pass.setIndexBuffer(shardIb, 'uint16');
        pass.drawIndexed(shardGeo.indices.length, boundSession.particleCount);
      }
      // Raw Particle View impostors (mode==3 only)
      if (renderMode === 3 && boundSession.particleCount > 0 && bgPartImp) {
        pass.setPipeline(partImpPipe);
        pass.setBindGroup(0, bgPartImp);
        pass.draw(6, boundSession.particleCount);
      }
      // Rising translucent gas / vapor plumes (reg==3: H2 reaction plumes, steam, CO2)
      if (boundSession.particleCount > 0 && bgVapor) {
        pass.setPipeline(vaporPipe);
        pass.setBindGroup(0, bgVapor);
        pass.draw(6, boundSession.particleCount);
      }
      pass.end();
    }

    // ---- PASS 3: Localized SPH Screen-Space Smooth Liquid Surface & Bilateral Filter ----
    const doSmoothFluid = renderMode !== 3 && boundSession.particleCount > 0 && bgFluidDepth && bgFluidThick;
    {
      // 3a-depth: Splat fluid linear depth (always clear so composite knows where fluid exists)
      const pDepth = enc.beginRenderPass({
        label: 'ulg-dyn-fluid-depth',
        colorAttachments: [{
          view: fluidDepthTex.createView(),
          clearValue: { r: 0.0, g: 1.0, b: 0.0, a: 0.0 },
          loadOp: 'clear',
          storeOp: 'store'
        }],
        depthStencilAttachment: {
          view: fluidDepthHwTex.createView(),
          depthClearValue: 1.0,
          depthLoadOp: 'clear',
          depthStoreOp: 'store'
        }
      });
      if (doSmoothFluid) {
        pDepth.setPipeline(fluidDepthPipe);
        pDepth.setBindGroup(0, bgFluidDepth);
        pDepth.draw(6, boundSession.particleCount);
      }
      pDepth.end();

      // 3a-thick: Splat additive fluid thickness + optical properties
      const pThick = enc.beginRenderPass({
        label: 'ulg-dyn-fluid-thick',
        colorAttachments: [
          { view: fluidThickTex.createView(), clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' },
          { view: fluidAlbTex.createView(), clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' },
          { view: fluidF0Tex.createView(), clearValue: { r: 0, g: 0, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }
        ]
      });
      if (doSmoothFluid) {
        pThick.setPipeline(fluidThickPipe);
        pThick.setBindGroup(0, bgFluidThick);
        pThick.draw(6, boundSession.particleCount);
      }
      pThick.end();

      // 3b: 2-iteration separable narrow-range bilateral depth smooth (H1 -> V1 -> H2 -> V2) for silky liquid surface!
      for (let iter = 0; iter < 2; iter += 1) {
        const pBlurH = enc.beginRenderPass({
          label: `ulg-dyn-blur-h-${iter}`,
          colorAttachments: [{ view: fluidBlurTmpTex.createView(), clearValue: { r: 0, g: 1, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }]
        });
        pBlurH.setPipeline(fluidBlurPipe);
        pBlurH.setBindGroup(0, iter === 0 ? bgBlurH : bgBlurH2);
        pBlurH.draw(3);
        pBlurH.end();

        const pBlurV = enc.beginRenderPass({
          label: `ulg-dyn-blur-v-${iter}`,
          colorAttachments: [{ view: fluidDepthSmoothTex.createView(), clearValue: { r: 0, g: 1, b: 0, a: 0 }, loadOp: 'clear', storeOp: 'store' }]
        });
        pBlurV.setPipeline(fluidBlurPipe);
        pBlurV.setBindGroup(0, bgBlurV);
        pBlurV.draw(3);
        pBlurV.end();
      }
    }

    // ---- PASS 3c: Final Foreground-Rejected Snell Refraction + ACES Filmic Composite -> Canvas ----
    {
      const pass = enc.beginRenderPass({
        label: 'ulg-dyn-composite',
        colorAttachments: [{
          view: ctx.getCurrentTexture().createView(),
          clearValue: { r: 0.02, g: 0.03, b: 0.05, a: 1.0 },
          loadOp: 'clear',
          storeOp: 'store'
        }]
      });
      pass.setPipeline(fluidCompPipe);
      pass.setBindGroup(0, bgComp);
      pass.draw(3);
      pass.end();
    }

    device.queue.submit([enc.finish()]);
  }

  function dispose() {
    for (const d of shapeDraws) { try { d.idxBuf.destroy(); } catch {} }
    shapeDraws = [];
    for (const g of customShapeGeos.values()) { try { g.vb.destroy(); g.ib.destroy(); } catch {} }
    customShapeGeos.clear();
    for (const g of shapeGeos.values()) { try { g.vb.destroy(); g.ib.destroy(); } catch {} }
    for (const b of [uniformBuf, blurHUniformBuf, blurVUniformBuf, hiSphereVb, hiSphereIb, shardVb, shardIb, coilTorusVb, coilTorusIb]) {
      try { b.destroy(); } catch {}
    }
    for (const t of [shadowTex, sceneColorTex, sceneDepthTex, fluidDepthTex, fluidDepthHwTex, fluidBlurTmpTex, fluidDepthSmoothTex, fluidThickTex, fluidAlbTex, fluidF0Tex]) {
      try { t?.destroy(); } catch {}
    }
  }

  return Object.freeze({
    bindSession,
    render,
    dispose
  });
}

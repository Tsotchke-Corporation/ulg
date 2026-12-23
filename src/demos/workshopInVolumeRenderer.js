// In-Volume Multiscale WebGPU Sub-Renderer for ULG Workshop (`#ws-canvas`)
// (`src/demos/workshopInVolumeRenderer.js`).
//
// Strict ULG Dogfooding (zero iframes, zero duplicated render targets, zero suite switching):
// renders ULG's real canonical Material Physics, Organic Chemistry, and Biophysics/Life GPU
// buffers directly inside Workshop's single 3D WebGPU render pass and 40-OOM floating-origin
// coordinate volume, sharing Workshop's exact `GPUDevice`, `vp` matrix, `depth24plus` buffer,
// `ULG_MATERIAL_PBR_WGSL`, and `buildElementPbrLutFloats`!

import { ULG_MATERIAL_PBR_WGSL } from '../visualization/ulgMaterialPbrWgsl.js';
import { buildElementPbrLutFloats } from '../runtime/material/materialPbrOpticsBridge.js';

const GPU_BUF = Object.freeze({
  COPY_DST: 0x0008,
  VERTEX: 0x0020,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
});

// Shared 208-byte (52 floats) In-Volume Uniform Layout
const IV_UNIFORM_WGSL = /* wgsl */ `
struct InVolUniforms {
  vp: mat4x4<f32>,         // Workshop active camera view-projection in render-chart space
  cam_pos_mode: vec4<f32>, // xyz = eye in render-chart space, w = mode / rep_style
  cam_right_aux: vec4<f32>,// xyz = camera right, w = espBlend / aux0
  cam_up_time: vec4<f32>,  // xyz = camera up, w = timeSec
  xform: vec4<f32>,        // xyz = (centerWorldM - renderOrigin) * invRenderScale, w = scaleToWorldM * invRenderScale
  params0: vec4<f32>,      // x = paramA (boxHalf / fieldMode / dim / atomicZ), y = paramB (fieldW / radius / count), z = paramC (fieldH / pointSize / clipZ), w = sphereScale / opacity
  params1: vec4<f32>,      // x = linkMode / colorMode, y = lightTheme (0/1), z = aux2 (tempScale / spanLocal), w = aux3 (densityScale / boxLx)
  tint_a: vec4<f32>,       // rgb = primary tint / colorA / boxCenterX..Z, w = tintMix
  tint_b: vec4<f32>,       // rgb = secondary tint / colorB / boxLenX..Z, w = aux4 (gaitHz)
};

fn iv_to_render(p_loc: vec3<f32>, xf: vec4<f32>) -> vec3<f32> {
  return xf.xyz + p_loc * xf.w;
}

fn iv_tonemap(lin: vec3<f32>) -> vec3<f32> {
  return ulg_linear_to_srgb(ulg_aces_filmic(max(lin, vec3<f32>(0.0))));
}
`;

// 1. 3D Volumetric Box Raymarch Shader (Nuclear Fermi / Bohr-Wheeler Fission / 3D Atomic Volumes)
const IV_VOLUME_3D_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${IV_UNIFORM_WGSL}

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> vol_data: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_pos: vec3<f32>,
};

const CUBE_VERTS = array<vec3<f32>, 36>(
  vec3<f32>(-1.0, -1.0,  1.0), vec3<f32>( 1.0, -1.0,  1.0), vec3<f32>( 1.0,  1.0,  1.0),
  vec3<f32>(-1.0, -1.0,  1.0), vec3<f32>( 1.0,  1.0,  1.0), vec3<f32>(-1.0,  1.0,  1.0),
  vec3<f32>( 1.0, -1.0, -1.0), vec3<f32>(-1.0, -1.0, -1.0), vec3<f32>(-1.0,  1.0, -1.0),
  vec3<f32>( 1.0, -1.0, -1.0), vec3<f32>(-1.0,  1.0, -1.0), vec3<f32>( 1.0,  1.0, -1.0),
  vec3<f32>( 1.0, -1.0,  1.0), vec3<f32>( 1.0, -1.0, -1.0), vec3<f32>( 1.0,  1.0, -1.0),
  vec3<f32>( 1.0, -1.0,  1.0), vec3<f32>( 1.0,  1.0, -1.0), vec3<f32>( 1.0,  1.0,  1.0),
  vec3<f32>(-1.0, -1.0, -1.0), vec3<f32>(-1.0, -1.0,  1.0), vec3<f32>(-1.0,  1.0,  1.0),
  vec3<f32>(-1.0, -1.0, -1.0), vec3<f32>(-1.0,  1.0,  1.0), vec3<f32>(-1.0,  1.0, -1.0),
  vec3<f32>(-1.0,  1.0,  1.0), vec3<f32>( 1.0,  1.0,  1.0), vec3<f32>( 1.0,  1.0, -1.0),
  vec3<f32>(-1.0,  1.0,  1.0), vec3<f32>( 1.0,  1.0, -1.0), vec3<f32>(-1.0,  1.0, -1.0),
  vec3<f32>(-1.0, -1.0, -1.0), vec3<f32>( 1.0, -1.0, -1.0), vec3<f32>( 1.0, -1.0,  1.0),
  vec3<f32>(-1.0, -1.0, -1.0), vec3<f32>( 1.0, -1.0,  1.0), vec3<f32>(-1.0, -1.0,  1.0)
);

@vertex
fn vs_iv_vol(@builtin(vertex_index) vid: u32) -> VsOut {
  let lp = CUBE_VERTS[vid % 36u] * max(0.05, u.params0.y);
  let wp = iv_to_render(lp, u.xform);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.local_pos = lp;
  return out;
}

fn sample_vol_trilinear(p_norm: vec3<f32>, dim: u32) -> vec4<f32> {
  let fdim = f32(dim);
  let uvw = clamp(p_norm * 0.5 + 0.5, vec3<f32>(0.0), vec3<f32>(0.9995)) * (fdim - 1.0);
  let i0 = vec3<u32>(floor(uvw));
  let i1 = min(i0 + vec3<u32>(1u), vec3<u32>(dim - 1u));
  let f = fract(uvw);
  let s = dim;
  let ss = dim * dim;
  let c000 = vol_data[i0.z * ss + i0.y * s + i0.x];
  let c100 = vol_data[i0.z * ss + i0.y * s + i1.x];
  let c010 = vol_data[i0.z * ss + i1.y * s + i0.x];
  let c110 = vol_data[i0.z * ss + i1.y * s + i1.x];
  let c001 = vol_data[i1.z * ss + i0.y * s + i0.x];
  let c101 = vol_data[i1.z * ss + i0.y * s + i1.x];
  let c011 = vol_data[i1.z * ss + i1.y * s + i0.x];
  let c111 = vol_data[i1.z * ss + i1.y * s + i1.x];
  let c00 = mix(c000, c100, f.x);
  let c10 = mix(c010, c110, f.x);
  let c01 = mix(c001, c101, f.x);
  let c11 = mix(c011, c111, f.x);
  return mix(mix(c00, c10, f.y), mix(c01, c11, f.y), f.z);
}

@fragment
fn fs_iv_vol(in: VsOut) -> @location(0) vec4<f32> {
  let dim = max(4u, u32(round(u.params0.x)));
  let box_half = max(0.05, u.params0.y);
  let ro_loc = (u.cam_pos_mode.xyz - u.xform.xyz) / max(1.0e-7, u.xform.w);
  let rd = normalize(in.local_pos - ro_loc);
  let inv_rd = 1.0 / select(rd, vec3<f32>(1.0e-6), abs(rd) < vec3<f32>(1.0e-6));
  let t0 = (-vec3<f32>(box_half) - ro_loc) * inv_rd;
  let t1 = ( vec3<f32>(box_half) - ro_loc) * inv_rd;
  let tmin_v = min(t0, t1);
  let tmax_v = max(t0, t1);
  let t_enter = max(0.0, max(tmin_v.x, max(tmin_v.y, tmin_v.z)));
  let t_exit = min(tmax_v.x, min(tmax_v.y, tmax_v.z));
  if (t_exit <= t_enter) { discard; }

  let steps = 44u;
  let dt = (t_exit - t_enter) / f32(steps);
  let dens_gain = max(0.4, u.params1.w);
  var accum = vec3<f32>(0.0);
  var alpha = 0.0;

  for (var i = 0u; i < steps; i = i + 1u) {
    let t = t_enter + (f32(i) + 0.5) * dt;
    let p_norm = (ro_loc + rd * t) / box_half;
    let s = sample_vol_trilinear(p_norm, dim);
    let d = clamp(s.w, 0.0, 1.0);
    if (d > 0.015) {
      let step_a = 1.0 - exp(-d * dens_gain * (dt / box_half) * 3.8);
      let emit = ulg_srgb_to_linear(clamp(s.rgb, vec3<f32>(0.0), vec3<f32>(1.0))) * (1.35 + 0.9 * d);
      accum += (1.0 - alpha) * emit * step_a;
      alpha += (1.0 - alpha) * step_a;
      if (alpha > 0.96) { break; }
    }
  }
  if (alpha < 0.01) { discard; }
  let mapped = iv_tonemap(accum / max(0.02, alpha));
  return vec4<f32>(mapped * alpha, clamp(alpha, 0.0, 0.96));
}
`;

// 2. 3D Quantum Orbital / pi-MO Point-Cloud Shader (16-byte vec4<f32>(x, y, z, parity*shade))
const IV_POINT_CLOUD_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${IV_UNIFORM_WGSL}

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> pts: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_uv: vec2<f32>,
  @location(1) amp: f32,
};

@vertex
fn vs_iv_pts(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let qv = quad[vid];
  let pt = pts[iid];
  let sz_r = max(1.0e-5, u.params0.z * u.xform.w) * (0.62 + 0.52 * clamp(abs(pt.w), 0.1, 1.5));
  let wp = iv_to_render(pt.xyz, u.xform) + (u.cam_right_aux.xyz * qv.x + u.cam_up_time.xyz * qv.y) * sz_r;
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.local_uv = qv;
  out.amp = pt.w;
  return out;
}

@fragment
fn fs_iv_pts(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.local_uv, in.local_uv);
  if (r2 > 1.0) { discard; }
  let g = exp(-r2 * 3.4);
  let col_raw = select(u.tint_b.rgb, u.tint_a.rgb, in.amp >= 0.0);
  let is_light = u.params1.y > 0.5;
  let col = select(col_raw, col_raw * vec3<f32>(0.55, 0.58, 0.72), is_light);
  let op = clamp(u.params0.w, 0.04, 0.85);
  let alpha = clamp(abs(in.amp) * g * select(op, op * 1.45, is_light), 0.0, select(0.55, 0.72, is_light));
  return vec4<f32>(col * alpha * select(1.25, 1.0, is_light), alpha);
}
`;

// 3. Organic Chemistry 64-byte OrgAtom PBR Ray-Spheres + 32-byte OrgBond Cylinders
const IV_ORG_ATOM_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${IV_UNIFORM_WGSL}

struct OrgAtom {
  pos_m: vec4<f32>,
  vel_q: vec4<f32>,
  frc_r: vec4<f32>,
  vis_z: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> atoms: array<OrgAtom>;
@group(0) @binding(2) var<storage, read> element_pbr_lut: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_uv: vec2<f32>,
  @location(1) color: vec3<f32>,
  @location(2) charge: f32,
  @location(3) world_pos: vec3<f32>,
  @location(4) rad_r: f32,
  @location(5) atomic_z: f32,
};

struct FsOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

fn esp_color(q: f32) -> vec3<f32> {
  let t = clamp(q * 2.2, -1.0, 1.0);
  if (t < 0.0) { return mix(vec3<f32>(0.88, 0.92, 0.96), vec3<f32>(1.0, 0.18, 0.22), -t); }
  return mix(vec3<f32>(0.88, 0.92, 0.96), vec3<f32>(0.16, 0.56, 1.0), t);
}

@vertex
fn vs_iv_org_atom(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let qv = quad[vid];
  let a = atoms[iid];
  let rep_mode = u32(round(u.cam_pos_mode.w));
  let base_rad = clamp(a.frc_r.w * 0.56 + 0.08, 0.22, 0.62);
  let vdw_rad = clamp(a.frc_r.w * 1.48 + 0.42, 0.92, 1.95);
  let rad_loc = select(select(base_rad, vdw_rad, rep_mode == 1u), 0.175, rep_mode == 2u) * u.params0.w;
  let rad_r = rad_loc * u.xform.w;
  let center_r = iv_to_render(a.pos_m.xyz, u.xform);
  let to_cam = normalize(u.cam_pos_mode.xyz - center_r);
  let wp = center_r + to_cam * (rad_r * 0.35) + (u.cam_right_aux.xyz * qv.x + u.cam_up_time.xyz * qv.y) * (rad_r * 1.08);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.local_uv = qv * 1.08;
  out.color = mix(a.vis_z.rgb, esp_color(a.vel_q.w), clamp(u.cam_right_aux.w, 0.0, 1.0));
  out.charge = a.vel_q.w;
  out.world_pos = center_r;
  out.rad_r = rad_r;
  out.atomic_z = a.vis_z.w;
  return out;
}

@fragment
fn fs_iv_org_atom(in: VsOut) -> FsOut {
  let r2 = dot(in.local_uv, in.local_uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = normalize(vec3<f32>(in.local_uv.x, in.local_uv.y, nz));
  let v_view = vec3<f32>(0.0, 0.0, 1.0);
  let to_cam = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let p_surf = in.world_pos + (u.cam_right_aux.xyz * in.local_uv.x + u.cam_up_time.xyz * in.local_uv.y + to_cam * nz) * in.rad_r;
  let clip = u.vp * vec4<f32>(p_surf, 1.0);
  let l1 = normalize(vec3<f32>(0.55, 0.72, 0.58));
  let l2 = normalize(vec3<f32>(-0.65, -0.35, 0.55));
  let z = clamp(u32(round(max(1.0, in.atomic_z))), 1u, 118u);
  let pbr0 = element_pbr_lut[z * 2u];
  let pbr1 = element_pbr_lut[z * 2u + 1u];
  let esp_w = clamp(u.cam_right_aux.w, 0.0, 1.0);
  let metallic = clamp(pbr0.w, 0.0, 0.98) * (1.0 - esp_w);
  let roughness = mix(clamp(pbr1.w, 0.06, 0.90), 0.28, esp_w);
  let albedo_lin = ulg_srgb_to_linear(in.color);
  let f0_rgb = mix(clamp(pbr0.rgb, vec3<f32>(0.02), vec3<f32>(0.99)), vec3<f32>(0.045), esp_w);
  let direct = ulg_pbr_direct(n_view, v_view, l1, albedo_lin, f0_rgb, metallic, roughness, vec3<f32>(2.40, 2.38, 2.32))
    + ulg_pbr_direct(n_view, v_view, l2, albedo_lin, f0_rgb, metallic, roughness, vec3<f32>(0.72, 0.86, 1.08));
  let env = ulg_pbr_env_hemi(
    n_view, v_view, albedo_lin, f0_rgb, metallic, roughness,
    vec3<f32>(0.24, 0.34, 0.50), vec3<f32>(0.12, 0.18, 0.28), vec3<f32>(0.04, 0.06, 0.10)
  );
  let fres_q = pow(max(0.0, 1.0 - nz), 3.2) * 0.22;
  let rim_tint = select(vec3<f32>(0.18, 0.52, 0.92), vec3<f32>(0.92, 0.22, 0.14), in.charge < -0.18);
  var out: FsOut;
  out.color = vec4<f32>(iv_tonemap(direct + env + rim_tint * fres_q), 1.0);
  out.depth = clamp(clip.z / max(1e-5, clip.w), 0.0, 1.0);
  return out;
}
`;

const IV_ORG_BOND_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${IV_UNIFORM_WGSL}

struct OrgAtom { pos_m: vec4<f32>, vel_q: vec4<f32>, frc_r: vec4<f32>, vis_z: vec4<f32>, };
struct OrgBond { ab_ord: vec4<f32>, dyn: vec4<f32>, };

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> atoms: array<OrgAtom>;
@group(0) @binding(2) var<storage, read> bonds: array<OrgBond>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) along_across: vec2<f32>,
  @location(1) color: vec3<f32>,
  @location(2) bond_info: vec2<f32>,
};

@vertex
fn vs_iv_org_bond(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0)
  );
  let qv = quad[vid];
  let b = bonds[iid];
  let ia = u32(b.ab_ord.x + 0.5);
  let ib = u32(b.ab_ord.y + 0.5);
  let live_ord = b.dyn.x;
  let is_hb = b.dyn.w;
  var out: VsOut;
  let rep_mode = u32(round(u.cam_pos_mode.w));
  if (live_ord < 0.04 || (rep_mode == 1u && is_hb < 0.5)) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.along_across = vec2<f32>(0.0);
    out.color = vec3<f32>(0.0);
    out.bond_info = vec2<f32>(0.0);
    return out;
  }
  let pa = iv_to_render(atoms[ia].pos_m.xyz, u.xform);
  let pb = iv_to_render(atoms[ib].pos_m.xyz, u.xform);
  let mid = mix(pa, pb, qv.x);
  let dir = pb - pa;
  let dlen = max(length(dir), 1e-6);
  let axis = dir / dlen;
  let view_dir = normalize(u.cam_pos_mode.xyz - mid);
  var side = cross(axis, view_dir);
  if (length(side) < 1e-4) { side = u.cam_right_aux.xyz; } else { side = normalize(side); }
  let cov_thick = select(0.085 + 0.065 * clamp(live_ord, 0.2, 2.5), 0.165, rep_mode == 2u);
  let base_thick = select(cov_thick, select(0.055, 0.045 + 0.055 * clamp(live_ord, 0.0, 1.0), is_hb > 1.5), is_hb > 0.5);
  let wp = mid + side * (qv.y * base_thick * u.params0.w * u.xform.w);
  let cov_col = mix(mix(atoms[ia].vis_z.rgb, atoms[ib].vis_z.rgb, smoothstep(0.38, 0.62, qv.x)), vec3<f32>(0.76, 0.86, 0.98), 0.35);
  let pi_glow = select(vec3<f32>(0.0), vec3<f32>(0.18, 0.42, 0.55), live_ord > 1.32 && is_hb < 0.5);
  let nonbond_col = select(vec3<f32>(0.18, 0.96, 1.0), vec3<f32>(1.0, 0.72, 0.18) * (0.55 + 0.85 * clamp(live_ord, 0.0, 1.0)), is_hb > 1.5);
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.along_across = qv;
  out.color = select(cov_col + pi_glow, nonbond_col, is_hb > 0.5);
  out.bond_info = vec2<f32>(live_ord, is_hb);
  return out;
}

@fragment
fn fs_iv_org_bond(in: VsOut) -> @location(0) vec4<f32> {
  let across = in.along_across.y;
  let cy = sqrt(max(0.0, 1.0 - across * across));
  if (in.bond_info.y > 1.5) {
    if (sin(in.along_across.x * 28.0 - u.cam_up_time.w * 5.0) < -0.15) { discard; }
    return vec4<f32>(iv_tonemap(ulg_srgb_to_linear(in.color) * (0.65 + 0.85 * cy)), 0.72 * clamp(in.bond_info.x, 0.0, 1.0));
  }
  if (in.bond_info.y > 0.5) {
    if (sin(in.along_across.x * 36.0 - u.cam_up_time.w * 4.0) < 0.0) { discard; }
    return vec4<f32>(iv_tonemap(ulg_srgb_to_linear(in.color) * (0.7 + 0.8 * cy)), 0.92);
  }
  let rail = select(1.0, 0.72 + 0.58 * smoothstep(0.18, 0.62, abs(across)), in.bond_info.x >= 1.35);
  let n_cyl = normalize(vec3<f32>(0.0, across, cy));
  let alb_b = ulg_srgb_to_linear(in.color) * rail;
  let f0_b = vec3<f32>(0.045);
  let col_b = ulg_pbr_direct(n_cyl, vec3<f32>(0.0, 0.0, 1.0), normalize(vec3<f32>(0.45, 0.65, 0.60)), alb_b, f0_b, 0.08, 0.28, vec3<f32>(2.30, 2.28, 2.22))
    + ulg_pbr_env_hemi(n_cyl, vec3<f32>(0.0, 0.0, 1.0), alb_b, f0_b, 0.08, 0.28, vec3<f32>(0.24, 0.32, 0.44), vec3<f32>(0.12, 0.16, 0.24), vec3<f32>(0.04, 0.06, 0.09));
  return vec4<f32>(iv_tonemap(col_b), 1.0);
}
`;

// 4. Live WebGPU Crystal MD Atoms Shader (zero-copy positionsBuffer + velocitiesBuffer)
const IV_MD_ATOM_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${IV_UNIFORM_WGSL}

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> pos_buf: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read> vel_buf: array<vec4<f32>>;
@group(0) @binding(3) var<storage, read> element_pbr_lut: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_uv: vec2<f32>,
  @location(1) world_pos: vec3<f32>,
  @location(2) rad_r: f32,
  @location(3) heat: f32,
};

struct FsOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@vertex
fn vs_iv_md(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let qv = quad[vid];
  let p = pos_buf[iid].xyz - u.tint_a.xyz;
  let v = vel_buf[iid];
  let ke_ev = 0.5 * max(1.0, v.w) * dot(v.xyz, v.xyz);
  let t_inst_k = (ke_ev / 0.00012926) * 0.6667;
  let heat = clamp(t_inst_k / max(150.0, u.params1.z), 0.0, 1.6);
  let rad_r = max(0.05, u.params0.y) * u.xform.w;
  let center_r = iv_to_render(p, u.xform);
  let to_cam = normalize(u.cam_pos_mode.xyz - center_r);
  let wp = center_r + to_cam * (rad_r * 0.32) + (u.cam_right_aux.xyz * qv.x + u.cam_up_time.xyz * qv.y) * (rad_r * 1.06);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.local_uv = qv * 1.06;
  out.world_pos = center_r;
  out.rad_r = rad_r;
  out.heat = heat;
  return out;
}

@fragment
fn fs_iv_md(in: VsOut) -> FsOut {
  let r2 = dot(in.local_uv, in.local_uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = normalize(vec3<f32>(in.local_uv.x, in.local_uv.y, nz));
  let v_view = vec3<f32>(0.0, 0.0, 1.0);
  let to_cam = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let p_surf = in.world_pos + (u.cam_right_aux.xyz * in.local_uv.x + u.cam_up_time.xyz * in.local_uv.y + to_cam * nz) * in.rad_r;
  let clip = u.vp * vec4<f32>(p_surf, 1.0);
  let z = clamp(u32(round(max(1.0, u.params0.x))), 1u, 118u);
  let pbr0 = element_pbr_lut[z * 2u];
  let pbr1 = element_pbr_lut[z * 2u + 1u];
  let base_alb = clamp(pbr1.rgb, vec3<f32>(0.05), vec3<f32>(0.98));
  let therm_col = mix(vec3<f32>(0.18, 0.56, 0.96), vec3<f32>(1.0, 0.36, 0.10), clamp(in.heat * 0.65, 0.0, 1.0));
  let use_therm = u.params1.x > 0.5;
  let alb = select(base_alb, mix(base_alb, ulg_srgb_to_linear(therm_col), 0.72), use_therm);
  let metallic = clamp(pbr0.w, 0.0, 0.98);
  let roughness = clamp(pbr1.w, 0.08, 0.85);
  let f0 = clamp(pbr0.rgb, vec3<f32>(0.03), vec3<f32>(0.98));
  let direct = ulg_pbr_direct(n_view, v_view, normalize(vec3<f32>(0.5, 0.78, 0.55)), alb, f0, metallic, roughness, vec3<f32>(2.4, 2.38, 2.32))
    + ulg_pbr_direct(n_view, v_view, normalize(vec3<f32>(-0.6, -0.3, 0.55)), alb, f0, metallic, roughness, vec3<f32>(0.72, 0.84, 1.06));
  let env = ulg_pbr_env_hemi(n_view, v_view, alb, f0, metallic, roughness, vec3<f32>(0.26, 0.36, 0.52), vec3<f32>(0.14, 0.20, 0.28), vec3<f32>(0.05, 0.07, 0.10));
  var out: FsOut;
  out.color = vec4<f32>(iv_tonemap(direct + env), 1.0);
  out.depth = clamp(clip.z / max(1e-5, clip.w), 0.0, 1.0);
  return out;
}
`;

// 5. Live 3D Stochastic LLG Spin-Lattice Arrow Shader (zero-copy spinsBuffer)
const IV_SPIN_LATTICE_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${IV_UNIFORM_WGSL}

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> spins: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) along_across: vec2<f32>,
  @location(1) col: vec3<f32>,
};

@vertex
fn vs_iv_spin(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0)
  );
  let qv = quad[vid];
  let nx = max(1u, u32(round(u.params0.x)));
  let ny = max(1u, u32(round(u.params0.y)));
  let nz = max(1u, u32(round(u.params0.z)));
  let ix = iid % nx;
  let iy = (iid / nx) % ny;
  let iz = iid / (nx * ny);
  let sp = max(0.05, u.params0.w);
  let site_loc = (vec3<f32>(f32(ix), f32(iy), f32(iz)) - 0.5 * vec3<f32>(f32(nx - 1u), f32(ny - 1u), f32(nz - 1u))) * sp;
  let sv = spins[iid].xyz;
  let sl = max(1.0e-5, length(sv));
  let sdir = sv / sl;
  let p0 = iv_to_render(site_loc - sdir * (0.36 * sp), u.xform);
  let p1 = iv_to_render(site_loc + sdir * (0.44 * sp), u.xform);
  let mid = mix(p0, p1, qv.x);
  let axis = normalize(p1 - p0);
  let vdir = normalize(u.cam_pos_mode.xyz - mid);
  var side = cross(axis, vdir);
  if (length(side) < 1e-4) { side = u.cam_right_aux.xyz; } else { side = normalize(side); }
  let shaft_w = 0.085 * sp * u.xform.w;
  let head_w = select(shaft_w, shaft_w * 2.4 * max(0.0, (1.0 - qv.x) / 0.32), qv.x > 0.68);
  let wp = mid + side * (qv.y * head_w);
  let sz_norm = clamp(sdir.y * 0.5 + 0.5, 0.0, 1.0);
  let col_up = vec3<f32>(0.18, 0.90, 1.0);
  let col_dn = vec3<f32>(1.0, 0.30, 0.42);
  let col_mid = vec3<f32>(0.96, 0.84, 0.24);
  let c_spin = select(mix(col_dn, col_mid, sz_norm * 2.0), mix(col_mid, col_up, (sz_norm - 0.5) * 2.0), sz_norm >= 0.5);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.along_across = qv;
  out.col = c_spin;
  return out;
}

@fragment
fn fs_iv_spin(in: VsOut) -> @location(0) vec4<f32> {
  let cy = sqrt(max(0.0, 1.0 - in.along_across.y * in.along_across.y));
  let tip_boost = 0.72 + 0.55 * smoothstep(0.55, 0.95, in.along_across.x);
  let lin = ulg_srgb_to_linear(in.col) * (0.55 + 0.65 * cy) * tip_boost;
  return vec4<f32>(iv_tonemap(lin), 1.0);
}
`;

// 6. Biology 48-byte BioBead + Backbone/Lipid Link Tubes + 48-byte Vivarium Organism SDF Meshes
const IV_BIO_BEAD_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${IV_UNIFORM_WGSL}

struct BioBead { pos_a: vec4<f32>, vel_b: vec4<f32>, col_r: vec4<f32>, };
@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> beads: array<BioBead>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) local_uv: vec2<f32>,
  @location(1) color: vec3<f32>,
  @location(2) world_pos: vec3<f32>,
  @location(3) rad_r: f32,
  @location(4) loc_z: f32,
};

struct FsOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@vertex
fn vs_iv_bio_bead(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let qv = quad[vid];
  let b = beads[iid];
  var out: VsOut;
  if (u.params0.z < 90.0 && b.pos_a.z > u.params0.z) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.local_uv = vec2<f32>(0.0);
    out.color = vec3<f32>(0.0);
    out.world_pos = vec3<f32>(0.0);
    out.rad_r = 0.0;
    out.loc_z = 0.0;
    return out;
  }
  let rad_r = max(0.012, b.col_r.w) * u.params0.w * u.xform.w;
  let center_r = iv_to_render(b.pos_a.xyz, u.xform);
  let to_cam = normalize(u.cam_pos_mode.xyz - center_r);
  let wp = center_r + to_cam * (rad_r * 0.35) + (u.cam_right_aux.xyz * qv.x + u.cam_up_time.xyz * qv.y) * (rad_r * 1.08);
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.local_uv = qv * 1.08;
  out.color = b.col_r.rgb;
  out.world_pos = center_r;
  out.rad_r = rad_r;
  out.loc_z = b.pos_a.z;
  return out;
}

@fragment
fn fs_iv_bio_bead(in: VsOut) -> FsOut {
  let r2 = dot(in.local_uv, in.local_uv);
  if (r2 > 1.0) { discard; }
  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = normalize(vec3<f32>(in.local_uv.x, in.local_uv.y, nz));
  let v_view = vec3<f32>(0.0, 0.0, 1.0);
  let to_cam = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let p_surf = in.world_pos + (u.cam_right_aux.xyz * in.local_uv.x + u.cam_up_time.xyz * in.local_uv.y + to_cam * nz) * in.rad_r;
  let clip = u.vp * vec4<f32>(p_surf, 1.0);
  let org_mix = clamp(u.tint_a.w, 0.0, 1.0);
  let luma = dot(in.color, vec3<f32>(0.299, 0.587, 0.114));
  let role_sel = smoothstep(-0.2, 0.9, in.color.b - in.color.r);
  let org_col = mix(u.tint_b.rgb, u.tint_a.rgb, role_sel) * (0.62 + 0.58 * luma);
  let alb = ulg_srgb_to_linear(mix(in.color, org_col, org_mix));
  let f0 = vec3<f32>(ulg_dielectric_f0(1.42));
  let direct = ulg_pbr_direct(n_view, v_view, normalize(vec3<f32>(0.48, 0.78, 0.56)), alb, f0, 0.0, 0.30, vec3<f32>(2.40, 2.38, 2.32))
    + ulg_pbr_direct(n_view, v_view, normalize(vec3<f32>(-0.55, -0.30, 0.62)), alb, f0, 0.0, 0.30, vec3<f32>(0.76, 0.90, 1.08));
  let env = ulg_pbr_env_hemi(n_view, v_view, alb, f0, 0.0, 0.30, vec3<f32>(0.24, 0.38, 0.48), vec3<f32>(0.12, 0.20, 0.28), vec3<f32>(0.04, 0.07, 0.10));
  let cut_rim = select(0.0, (1.0 - smoothstep(0.0, 0.85, abs(in.loc_z - u.params0.z))) * 0.55, u.params0.z < 90.0);
  var out: FsOut;
  out.color = vec4<f32>(iv_tonemap(direct + env + vec3<f32>(0.12, 0.86, 0.72) * cut_rim), 1.0);
  out.depth = clamp(clip.z / max(1e-5, clip.w), 0.0, 1.0);
  return out;
}
`;

const IV_BIO_LINK_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${IV_UNIFORM_WGSL}

struct BioBead { pos_a: vec4<f32>, vel_b: vec4<f32>, col_r: vec4<f32>, };
@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> beads: array<BioBead>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) along_across: vec2<f32>,
  @location(1) color: vec3<f32>,
};

@vertex
fn vs_iv_bio_link(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(0.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(0.0, 1.0)
  );
  let qv = quad[vid];
  let link_mode = u32(round(u.params1.x));
  var ia = iid;
  var ib = iid + 1u;
  if (link_mode == 2u) {
    let lip = iid / 2u;
    ia = lip * 3u + (iid % 2u);
    ib = ia + 1u;
  }
  let ba = beads[ia];
  let bb = beads[ib];
  let d_loc = length(bb.pos_a.xyz - ba.pos_a.xyz);
  var out: VsOut;
  if (d_loc < 1e-4 || d_loc > 3.6 || (u.params0.z < 90.0 && max(ba.pos_a.z, bb.pos_a.z) > u.params0.z)) {
    out.pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.along_across = vec2<f32>(0.0);
    out.color = vec3<f32>(0.0);
    return out;
  }
  let pa = iv_to_render(ba.pos_a.xyz, u.xform);
  let pb = iv_to_render(bb.pos_a.xyz, u.xform);
  let mid = mix(pa, pb, qv.x);
  let axis = normalize(pb - pa);
  let vdir = normalize(u.cam_pos_mode.xyz - mid);
  var side = cross(axis, vdir);
  if (length(side) < 1e-4) { side = u.cam_right_aux.xyz; } else { side = normalize(side); }
  let thick = select(0.24, 0.11, link_mode == 2u) * u.params0.w * u.xform.w;
  out.pos = u.vp * vec4<f32>(mid + side * (qv.y * thick), 1.0);
  out.along_across = qv;
  out.color = mix(ba.col_r.rgb, bb.col_r.rgb, qv.x);
  return out;
}

@fragment
fn fs_iv_bio_link(in: VsOut) -> @location(0) vec4<f32> {
  let y = in.along_across.y;
  let cy = sqrt(max(0.0, 1.0 - y * y));
  let n_c = normalize(vec3<f32>(0.0, y, cy));
  let alb = ulg_srgb_to_linear(in.color);
  let f0 = vec3<f32>(ulg_dielectric_f0(1.42));
  let col = ulg_pbr_direct(n_c, vec3<f32>(0.0, 0.0, 1.0), normalize(vec3<f32>(0.42, 0.68, 0.60)), alb, f0, 0.0, 0.34, vec3<f32>(2.25, 2.22, 2.18))
    + ulg_pbr_env_hemi(n_c, vec3<f32>(0.0, 0.0, 1.0), alb, f0, 0.0, 0.34, vec3<f32>(0.22, 0.34, 0.44), vec3<f32>(0.12, 0.18, 0.24), vec3<f32>(0.04, 0.06, 0.09));
  return vec4<f32>(iv_tonemap(col), 1.0);
}
`;

// 7. 128x128 3D Displaced Spatial Field Surface (Frank Chiral, BZ Spirals, Prebiotic RAF, Hodgkin-Huxley, Turing)
const IV_SPATIAL_FIELD_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${IV_UNIFORM_WGSL}

@group(0) @binding(0) var<uniform> u: InVolUniforms;
@group(0) @binding(1) var<storage, read> field_data: array<vec4<f32>>;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) world_pos: vec3<f32>,
};

fn sample_fld(uv_in: vec2<f32>) -> vec4<f32> {
  let w = max(16u, u32(round(u.params0.y)));
  let h = max(16u, u32(round(u.params0.z)));
  let fx = fract(uv_in.x) * f32(w) - 0.5;
  let fy = fract(uv_in.y) * f32(h) - 0.5;
  let x0 = u32((i32(floor(fx)) % i32(w) + i32(w)) % i32(w));
  let y0 = u32((i32(floor(fy)) % i32(h) + i32(h)) % i32(h));
  let x1 = (x0 + 1u) % w;
  let y1 = (y0 + 1u) % h;
  let tx = fract(fx);
  let ty = fract(fy);
  return mix(
    mix(field_data[y0 * w + x0], field_data[y0 * w + x1], tx),
    mix(field_data[y1 * w + x0], field_data[y1 * w + x1], tx),
    ty
  );
}

@vertex
fn vs_iv_field(@builtin(vertex_index) vid: u32) -> VsOut {
  let gx = 96u;
  let gy = 96u;
  let cell = vid / 6u;
  let corner = vid % 6u;
  let cx = cell % gx;
  let cy = cell / gx;
  var off = array<vec2<u32>, 6>(
    vec2<u32>(0u, 0u), vec2<u32>(1u, 0u), vec2<u32>(1u, 1u),
    vec2<u32>(0u, 0u), vec2<u32>(1u, 1u), vec2<u32>(0u, 1u)
  );
  let p = vec2<u32>(cx, cy) + off[corner];
  let uv = vec2<f32>(f32(p.x) / f32(gx), f32(p.y) / f32(gy));
  let s = sample_fld(uv);
  let fmode = u32(round(u.params0.x));
  var elev = 0.0;
  if (fmode == 0u) { elev = (s.x - s.y) * 0.55; }
  else if (fmode == 1u) { elev = s.x * 0.72; }
  else if (fmode == 2u) { elev = (s.y + s.z * 0.7) * 0.55; }
  else if (fmode == 3u) { elev = clamp((s.x + 65.0) / 100.0, -0.1, 1.2) * 0.95; }
  else { elev = s.y * 1.15 - 0.18; }
  let span = select(6.4, 8.0, fmode == 4u);
  let p_loc = vec3<f32>((uv.x - 0.5) * 2.0 * span, elev, (uv.y - 0.5) * 2.0 * span);
  let wp = iv_to_render(p_loc, u.xform);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.uv = uv;
  out.world_pos = wp;
  return out;
}

@fragment
fn fs_iv_field(in: VsOut) -> @location(0) vec4<f32> {
  let eps = 1.0 / max(u.params0.y, 64.0);
  let s = sample_fld(in.uv);
  let sx = sample_fld(in.uv + vec2<f32>(eps, 0.0));
  let sxm = sample_fld(in.uv - vec2<f32>(eps, 0.0));
  let sy = sample_fld(in.uv + vec2<f32>(0.0, eps));
  let sym = sample_fld(in.uv - vec2<f32>(0.0, eps));
  let fmode = u32(round(u.params0.x));
  var col = vec3<f32>(0.05, 0.08, 0.14);
  var dhx = 0.0;
  var dhy = 0.0;
  if (fmode == 0u) {
    let L = clamp(s.x * 1.35, 0.0, 1.4);
    let D = clamp(s.y * 1.35, 0.0, 1.4);
    let ee = (L - D) / max(L + D, 0.05);
    col = mix(vec3<f32>(0.04, 0.05, 0.09), mix(vec3<f32>(1.0, 0.22, 0.68), vec3<f32>(0.06, 0.88, 1.0), smoothstep(-0.35, 0.35, ee)) * (0.35 + 0.85 * min(1.0, L + D)), smoothstep(0.08, 0.62, abs(ee)));
    dhx = 0.5 * ((sx.x - sx.y) - (sxm.x - sxm.y));
    dhy = 0.5 * ((sy.x - sy.y) - (sym.x - sym.y));
  } else if (fmode == 1u) {
    let ua = clamp(s.x, 0.0, 1.2);
    let vi = clamp(s.y * 2.2, 0.0, 1.2);
    col = mix(vec3<f32>(0.03, 0.04, 0.12), vec3<f32>(0.18, 0.28, 0.78), smoothstep(0.06, 0.55, vi));
    col = mix(col, vec3<f32>(0.12, 0.92, 1.0), smoothstep(0.18, 0.65, ua));
    col = mix(col, vec3<f32>(1.35, 0.92, 0.28), smoothstep(0.60, 0.96, ua));
    dhx = 0.5 * (sx.x - sxm.x); dhy = 0.5 * (sy.x - sym.x);
  } else if (fmode == 2u) {
    col = vec3<f32>(0.04, 0.05, 0.09) + vec3<f32>(0.42, 0.24, 0.06) * clamp(s.x, 0.0, 1.2) * 0.65
      + vec3<f32>(0.10, 0.95, 0.56) * clamp(s.y * 1.4, 0.0, 1.3) * 0.95
      + vec3<f32>(0.68, 0.36, 1.25) * clamp(s.z * 1.4, 0.0, 1.3) * 0.95;
    dhx = 0.5 * ((sx.y + sx.z) - (sxm.y + sxm.z)); dhy = 0.5 * ((sy.y + sy.z) - (sym.y + sym.z));
  } else if (fmode == 3u) {
    let vn = clamp((s.x + 75.0) / 110.0, 0.0, 1.15);
    let refr = clamp((s.z - 0.32) * 2.4, 0.0, 1.0);
    col = mix(vec3<f32>(0.025, 0.04, 0.11), vec3<f32>(0.24, 0.14, 0.54), refr * 0.85);
    col = mix(col, vec3<f32>(0.12, 0.72, 1.0), smoothstep(0.18, 0.55, vn));
    col = mix(col, vec3<f32>(1.45, 0.88, 0.22), smoothstep(0.55, 0.92, vn));
    col = mix(col, vec3<f32>(1.65, 1.55, 1.35), smoothstep(0.88, 1.08, vn));
    dhx = 0.5 * (sx.x - sxm.x) * 0.02; dhy = 0.5 * (sy.x - sym.x) * 0.02;
  } else {
    let va = clamp(s.y * 2.3, 0.0, 1.3);
    let om = clamp(u.tint_a.w, 0.0, 1.0);
    let c0 = mix(vec3<f32>(0.02, 0.045, 0.09), clamp(u.tint_b.rgb * 0.34, vec3<f32>(0.02), vec3<f32>(0.36)), om * 0.85);
    let c1 = mix(vec3<f32>(0.06, 0.54, 0.58), clamp(u.tint_b.rgb * 0.96, vec3<f32>(0.05), vec3<f32>(1.05)), om * 0.92);
    let c2 = mix(vec3<f32>(0.22, 0.96, 0.64), clamp(u.tint_a.rgb * 1.24, vec3<f32>(0.10), vec3<f32>(1.28)), om * 0.92);
    let c3 = mix(vec3<f32>(1.28, 0.96, 0.34), clamp(u.tint_a.rgb * 1.48 + vec3<f32>(0.12), vec3<f32>(0.22), vec3<f32>(1.45)), om * 0.85);
    col = mix(mix(mix(c0, c1, smoothstep(0.08, 0.46, va)), c2, smoothstep(0.42, 0.80, va)), c3, smoothstep(0.76, 1.10, va));
    dhx = 0.5 * (sx.y - sxm.y) * 2.4; dhy = 0.5 * (sy.y - sym.y) * 2.4;
  }
  let n = normalize(vec3<f32>(-dhx * 16.0, 1.0, -dhy * 16.0));
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let col_lin = ulg_srgb_to_linear(col);
  let f0 = vec3<f32>(ulg_dielectric_f0(1.38));
  let lit = ulg_pbr_direct(n, v, normalize(vec3<f32>(0.45, 0.85, 0.35)), col_lin, f0, 0.0, 0.32, vec3<f32>(2.25))
    + ulg_pbr_env_hemi(n, v, col_lin, f0, 0.0, 0.32, vec3<f32>(0.42, 0.50, 0.62), vec3<f32>(0.28, 0.34, 0.42), vec3<f32>(0.14, 0.18, 0.24));
  let edge_d = min(min(in.uv.x, 1.0 - in.uv.x), min(in.uv.y, 1.0 - in.uv.y));
  let rim = (1.0 - smoothstep(0.0, 0.012, edge_d)) * 0.25;
  return vec4<f32>(iv_tonemap(lit + ulg_srgb_to_linear(vec3<f32>(0.35, 0.72, 1.0)) * rim), 1.0);
}
`;

// 8. 48-byte Living Xenobiology Organism SDF Solid & Glass Mesh Shader (directly inside Workshop's 3D volume!)
const IV_SPEC_MESH_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${IV_UNIFORM_WGSL}

@group(0) @binding(0) var<uniform> u: InVolUniforms;

struct VsIn {
  @location(0) pos_part: vec4<f32>,
  @location(1) norm_zone: vec4<f32>,
  @location(2) col_emiss: vec4<f32>,
};

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) norm: vec3<f32>,
  @location(2) col_emiss: vec4<f32>,
  @location(3) zone: f32,
};

@vertex
fn vs_iv_spec(in: VsIn) -> VsOut {
  var pos = in.pos_part.xyz;
  var nrm = in.norm_zone.xyz;
  let zone = in.norm_zone.w;
  if (zone >= 1.5 && zone < 5.5) {
    let t = u.cam_up_time.w;
    let bone = in.pos_part.w;
    let arousal = clamp(u.tint_a.w, 0.0, 1.5);
    let gait_hz = select(1.15, clamp(u.tint_b.w, 0.35, 3.6), u.tint_b.w > 0.10);
    let h_lift = clamp((pos.y + 1.86) * 0.58, 0.0, 1.35);
    let breath_ph = t * (1.7 + arousal * 1.45);
    let breath = sin(breath_ph) * (0.022 + arousal * 0.016) * h_lift;
    let lat_n = normalize(vec3<f32>(nrm.x, 0.0, nrm.z) + vec3<f32>(1.0e-4, 0.0, 0.0));
    pos = pos + lat_n * breath;
    pos.y = pos.y + cos(breath_ph) * (0.018 + arousal * 0.014) * h_lift;
    let wave_ph = t * gait_hz * 3.14159265 - pos.z * 1.55 + bone * 0.75;
    let is_app = bone >= 1.5;
    let sway = select(0.036, 0.088, is_app) * (0.75 + 0.45 * arousal) * h_lift;
    pos = pos + vec3<f32>(sin(wave_ph) * sway, cos(wave_ph + bone * 0.45) * select(0.016, 0.052, is_app) * (0.75 + 0.45 * arousal) * h_lift, select(0.0, sin(wave_ph + 1.57) * 0.042 * h_lift, is_app));
  }
  let wp = iv_to_render(pos, u.xform);
  var out: VsOut;
  out.pos = u.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.norm = nrm;
  out.col_emiss = in.col_emiss;
  out.zone = zone;
  return out;
}

@fragment
fn fs_iv_spec_solid(in: VsOut) -> @location(0) vec4<f32> {
  let n = normalize(in.norm);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let l1 = normalize(vec3<f32>(0.42, 0.86, 0.48));
  let base_lin = ulg_srgb_to_linear(in.col_emiss.rgb);
  let is_floor = in.zone < 1.5;
  let is_mineral = in.zone > 3.5 && in.zone < 5.5;
  let metallic = select(0.0, 0.22, is_mineral);
  let roughness = select(select(0.32, 0.24, is_mineral), 0.68, is_floor);
  let f0 = mix(vec3<f32>(ulg_dielectric_f0(select(1.44, 1.54, is_floor || is_mineral))), base_lin, metallic);
  let direct = ulg_pbr_direct(n, v, l1, base_lin, f0, metallic, roughness, vec3<f32>(2.45, 2.42, 2.34))
    + ulg_pbr_direct(n, v, normalize(vec3<f32>(-0.62, 0.28, -0.58)), base_lin, f0, metallic, roughness, vec3<f32>(0.74, 0.92, 1.06));
  let env = ulg_pbr_env_hemi(n, v, base_lin, f0, metallic, roughness, vec3<f32>(0.22, 0.42, 0.52), vec3<f32>(0.12, 0.24, 0.30), vec3<f32>(0.04, 0.08, 0.10));
  let col = direct + env + base_lin * max(0.0, in.col_emiss.w) * 1.45;
  return vec4<f32>(iv_tonemap(col), 1.0);
}

@fragment
fn fs_iv_spec_glass(in: VsOut) -> @location(0) vec4<f32> {
  let n = normalize(in.norm);
  let v = normalize(u.cam_pos_mode.xyz - in.world_pos);
  let ndv = abs(dot(n, v));
  let fres = ulg_fresnel_schlick(ndv, vec3<f32>(ulg_dielectric_f0(1.52))).x;
  let base_g = ulg_srgb_to_linear(in.col_emiss.rgb);
  if (in.zone > 5.5) {
    return vec4<f32>(iv_tonemap(base_g * (1.45 + 0.85 * ndv)), clamp(in.col_emiss.w * 0.55, 0.25, 0.95));
  }
  let alpha = clamp(in.col_emiss.w * (0.35 + 1.45 * fres), 0.05, 0.58);
  return vec4<f32>(iv_tonemap(base_g * (0.75 + 1.35 * fres) + vec3<f32>(0.45, 0.82, 1.0) * fres * 0.55), alpha);
}
`;

export function createWorkshopInVolumeRenderer(device, format) {
  const UNIFORM_STRIDE = 256;
  const MAX_SLOTS = 8;
  const uniformBuf = device.createBuffer({
    label: 'ws-invol-uniforms',
    size: UNIFORM_STRIDE * MAX_SLOTS,
    usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST
  });
  const uniformScratch = new Float32Array(52);

  const pbrLutFloats = buildElementPbrLutFloats();
  const pbrLutBuf = device.createBuffer({
    label: 'ws-invol-pbr-lut',
    size: pbrLutFloats.byteLength,
    usage: GPU_BUF.STORAGE | GPU_BUF.COPY_DST
  });
  device.queue.writeBuffer(pbrLutBuf, 0, pbrLutFloats);

  const premulBlend = {
    color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
    alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
  };
  const addBlend = {
    color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
    alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
  };
  const alphaBlend = {
    color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
    alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
  };
  const depthOpaque = { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' };
  const depthTrans = { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less' };

  const mkPipe = (label, code, vs, fs, { blend = null, depth = depthOpaque, cullMode = 'none', buffers = [] } = {}) => {
    const mod = device.createShaderModule({ label, code });
    return device.createRenderPipeline({
      label,
      layout: 'auto',
      vertex: { module: mod, entryPoint: vs, buffers },
      fragment: { module: mod, entryPoint: fs, targets: [{ format, ...(blend ? { blend } : {}) }] },
      primitive: { topology: 'triangle-list', cullMode },
      depthStencil: depth
    });
  };

  const volPipe = mkPipe('ws-iv-vol', IV_VOLUME_3D_WGSL, 'vs_iv_vol', 'fs_iv_vol', { blend: premulBlend, depth: depthTrans, cullMode: 'front' });
  const ptsPipe = mkPipe('ws-iv-pts', IV_POINT_CLOUD_WGSL, 'vs_iv_pts', 'fs_iv_pts', { blend: addBlend, depth: depthTrans });
  const ptsLightPipe = mkPipe('ws-iv-pts-light', IV_POINT_CLOUD_WGSL, 'vs_iv_pts', 'fs_iv_pts', { blend: premulBlend, depth: depthTrans });
  const orgAtomPipe = mkPipe('ws-iv-org-atom', IV_ORG_ATOM_WGSL, 'vs_iv_org_atom', 'fs_iv_org_atom', { depth: depthOpaque });
  const orgBondPipe = mkPipe('ws-iv-org-bond', IV_ORG_BOND_WGSL, 'vs_iv_org_bond', 'fs_iv_org_bond', { blend: alphaBlend, depth: depthOpaque });
  const mdAtomPipe = mkPipe('ws-iv-md-atom', IV_MD_ATOM_WGSL, 'vs_iv_md', 'fs_iv_md', { depth: depthOpaque });
  const spinPipe = mkPipe('ws-iv-spin', IV_SPIN_LATTICE_WGSL, 'vs_iv_spin', 'fs_iv_spin', { depth: depthOpaque });
  const bioBeadPipe = mkPipe('ws-iv-bio-bead', IV_BIO_BEAD_WGSL, 'vs_iv_bio_bead', 'fs_iv_bio_bead', { depth: depthOpaque });
  const bioLinkPipe = mkPipe('ws-iv-bio-link', IV_BIO_LINK_WGSL, 'vs_iv_bio_link', 'fs_iv_bio_link', { depth: depthOpaque });
  const fieldPipe = mkPipe('ws-iv-field', IV_SPATIAL_FIELD_WGSL, 'vs_iv_field', 'fs_iv_field', { depth: depthOpaque });

  const specBufLayout = [{
    arrayStride: 48,
    attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x4' },
      { shaderLocation: 1, offset: 16, format: 'float32x4' },
      { shaderLocation: 2, offset: 32, format: 'float32x4' }
    ]
  }];
  const specSolidPipe = mkPipe('ws-iv-spec-solid', IV_SPEC_MESH_WGSL, 'vs_iv_spec', 'fs_iv_spec_solid', { depth: depthOpaque, buffers: specBufLayout });
  const specGlassPipe = mkPipe('ws-iv-spec-glass', IV_SPEC_MESH_WGSL, 'vs_iv_spec', 'fs_iv_spec_glass', { blend: alphaBlend, depth: depthTrans, buffers: specBufLayout });

  function writeSlot(slotIdx, {
    vp, eye, right, up, timeSec,
    xform, mode = 0, aux0 = 0,
    p0 = [0, 0, 0, 1], p1 = [0, 0, 0, 1],
    tintA = [0.22, 0.85, 0.62, 0.0],
    tintB = [0.92, 0.68, 0.24, 0.0]
  }) {
    uniformScratch.set(vp, 0);
    uniformScratch[16] = eye[0]; uniformScratch[17] = eye[1]; uniformScratch[18] = eye[2]; uniformScratch[19] = mode;
    uniformScratch[20] = right[0]; uniformScratch[21] = right[1]; uniformScratch[22] = right[2]; uniformScratch[23] = aux0;
    uniformScratch[24] = up[0]; uniformScratch[25] = up[1]; uniformScratch[26] = up[2]; uniformScratch[27] = timeSec;
    uniformScratch[28] = xform[0]; uniformScratch[29] = xform[1]; uniformScratch[30] = xform[2]; uniformScratch[31] = xform[3];
    uniformScratch[32] = p0[0]; uniformScratch[33] = p0[1]; uniformScratch[34] = p0[2]; uniformScratch[35] = p0[3];
    uniformScratch[36] = p1[0]; uniformScratch[37] = p1[1]; uniformScratch[38] = p1[2]; uniformScratch[39] = p1[3];
    uniformScratch[40] = tintA[0]; uniformScratch[41] = tintA[1]; uniformScratch[42] = tintA[2]; uniformScratch[43] = tintA[3];
    uniformScratch[44] = tintB[0]; uniformScratch[45] = tintB[1]; uniformScratch[46] = tintB[2]; uniformScratch[47] = tintB[3];
    device.queue.writeBuffer(uniformBuf, slotIdx * UNIFORM_STRIDE, uniformScratch);
    return { buffer: uniformBuf, offset: slotIdx * UNIFORM_STRIDE, size: 208 };
  }

  let disposed = false;

  function drawInPass(pass, scene, { vp, eye, right, up, renderOrigin, renderScale, timeSec = 0, lightTheme = false } = {}) {
    if (disposed || !scene) return;
    const invRenderScale = 1.0 / Math.max(1e-30, Number(renderScale) || 1.0);
    const ctrM = Array.isArray(scene.centerWorldM) ? scene.centerWorldM : [0, 0, 0];
    const scaleToWorldM = Number.isFinite(scene.scaleToWorldM) && scene.scaleToWorldM > 0 ? scene.scaleToWorldM : 1.0;
    const xform = [
      (ctrM[0] - (renderOrigin?.[0] || 0)) * invRenderScale,
      (ctrM[1] - (renderOrigin?.[1] || 0)) * invRenderScale,
      (ctrM[2] - (renderOrigin?.[2] || 0)) * invRenderScale,
      scaleToWorldM * invRenderScale
    ];
    if (!Number.isFinite(xform[3]) || xform[3] <= 1e-7 || xform[3] >= 1e7) return;
    const lightF = lightTheme ? 1.0 : 0.0;
    let slot = 0;

    if (scene.spatialField?.fieldBuffer) {
      const sf = scene.spatialField;
      const uRes = writeSlot(slot++, {
        vp, eye, right, up, timeSec, xform,
        p0: [sf.fieldMode ?? 0, sf.fieldW ?? 128, sf.fieldH ?? 128, 1.0],
        p1: [0, lightF, 0, 1.0],
        tintA: sf.orgTintA || [0.22, 0.85, 0.62, 0.0],
        tintB: sf.orgTintB || [0.92, 0.68, 0.24, 0.0]
      });
      const bg = device.createBindGroup({
        layout: fieldPipe.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: uRes },
          { binding: 1, resource: { buffer: sf.fieldBuffer } }
        ]
      });
      pass.setPipeline(fieldPipe);
      pass.setBindGroup(0, bg);
      pass.draw(96 * 96 * 6);
    }

    if (scene.organicMol?.atomsBuffer && scene.organicMol.atomCount > 0) {
      const om = scene.organicMol;
      const uRes = writeSlot(slot++, {
        vp, eye, right, up, timeSec, xform,
        mode: om.repStyle ?? 0,
        aux0: om.espBlend ?? 0,
        p0: [0, om.atomCount, om.piPointSize ?? 0.17, om.sphereScale ?? 1.0],
        p1: [0, lightF, 0, 1.0],
        tintA: [0.12, 0.84, 1.0, 0.0],
        tintB: [1.0, 0.24, 0.68, 0.0]
      });
      if (om.bondsBuffer && om.bondCount > 0) {
        const bbg = device.createBindGroup({
          layout: orgBondPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: uRes },
            { binding: 1, resource: { buffer: om.atomsBuffer } },
            { binding: 2, resource: { buffer: om.bondsBuffer } }
          ]
        });
        pass.setPipeline(orgBondPipe);
        pass.setBindGroup(0, bbg);
        pass.draw(6, om.bondCount);
      }
      const abg = device.createBindGroup({
        layout: orgAtomPipe.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: uRes },
          { binding: 1, resource: { buffer: om.atomsBuffer } },
          { binding: 2, resource: { buffer: pbrLutBuf } }
        ]
      });
      pass.setPipeline(orgAtomPipe);
      pass.setBindGroup(0, abg);
      pass.draw(6, om.atomCount);

      if (om.piCloudBuffer && om.piCloudCount > 0 && om.showPiMo !== false) {
        const uPi = writeSlot(slot++, {
          vp, eye, right, up, timeSec, xform,
          p0: [0, om.piCloudCount, om.piPointSize ?? 0.18, 0.16],
          p1: [0, lightF, 0, 1.0],
          tintA: [0.12, 0.84, 1.0, 0.0],
          tintB: [1.0, 0.24, 0.68, 0.0]
        });
        const activePtsPipe = lightTheme ? ptsLightPipe : ptsPipe;
        const pbg = device.createBindGroup({
          layout: activePtsPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: uPi },
            { binding: 1, resource: { buffer: om.piCloudBuffer } }
          ]
        });
        pass.setPipeline(activePtsPipe);
        pass.setBindGroup(0, pbg);
        pass.draw(6, om.piCloudCount);
      }
    }

    if (scene.mdAtoms?.positionsBuffer && scene.mdAtoms?.velocitiesBuffer && scene.mdAtoms.atomCount > 0) {
      const md = scene.mdAtoms;
      const box = md.boxLengthsA || [10, 10, 10];
      const uRes = writeSlot(slot++, {
        vp, eye, right, up, timeSec, xform,
        p0: [md.atomicZ ?? 26, md.radiusLocal ?? 0.95, 0, 1.0],
        p1: [md.colorMode ?? 0, lightF, md.tempScaleK ?? 600, 1.0],
        tintA: [box[0] * 0.5, box[1] * 0.5, box[2] * 0.5, 0.0],
        tintB: [box[0], box[1], box[2], 0.0]
      });
      const bg = device.createBindGroup({
        layout: mdAtomPipe.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: uRes },
          { binding: 1, resource: { buffer: md.positionsBuffer } },
          { binding: 2, resource: { buffer: md.velocitiesBuffer } },
          { binding: 3, resource: { buffer: pbrLutBuf } }
        ]
      });
      pass.setPipeline(mdAtomPipe);
      pass.setBindGroup(0, bg);
      pass.draw(6, md.atomCount);
    }

    if (scene.spinLattice?.spinsBuffer && Array.isArray(scene.spinLattice.dims)) {
      const sl = scene.spinLattice;
      const [nx, ny, nz] = sl.dims;
      const count = nx * ny * nz;
      if (count > 0) {
        const uRes = writeSlot(slot++, {
          vp, eye, right, up, timeSec, xform,
          p0: [nx, ny, nz, sl.spacingLocal ?? 0.35],
          p1: [0, lightF, 0, 1.0]
        });
        const bg = device.createBindGroup({
          layout: spinPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: uRes },
            { binding: 1, resource: { buffer: sl.spinsBuffer } }
          ]
        });
        pass.setPipeline(spinPipe);
        pass.setBindGroup(0, bg);
        pass.draw(6, count);
      }
    }

    if (scene.bioEntities) {
      const be = scene.bioEntities;
      const uRes = writeSlot(slot++, {
        vp, eye, right, up, timeSec, xform,
        p0: [0, be.beadCount ?? 0, Number.isFinite(be.clipZ) ? be.clipZ : 999.0, be.sphereScale ?? 1.0],
        p1: [be.linkMode ?? 0, lightF, 0, 1.0],
        tintA: be.orgTintA || [0.22, 0.85, 0.62, 0.0],
        tintB: be.orgTintB || [0.92, 0.68, 0.24, 1.15]
      });
      if (be.solidMeshBuffer && be.solidMeshVertCount > 0) {
        const sbg = device.createBindGroup({
          layout: specSolidPipe.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: uRes }]
        });
        pass.setPipeline(specSolidPipe);
        pass.setBindGroup(0, sbg);
        pass.setVertexBuffer(0, be.solidMeshBuffer);
        pass.draw(be.solidMeshVertCount);
      }
      if (be.beadsBuffer && be.beadCount > 0) {
        if (be.linkCount > 0 && be.linkMode > 0) {
          const lbg = device.createBindGroup({
            layout: bioLinkPipe.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: uRes },
              { binding: 1, resource: { buffer: be.beadsBuffer } }
            ]
          });
          pass.setPipeline(bioLinkPipe);
          pass.setBindGroup(0, lbg);
          pass.draw(6, be.linkCount);
        }
        const bbg = device.createBindGroup({
          layout: bioBeadPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: uRes },
            { binding: 1, resource: { buffer: be.beadsBuffer } }
          ]
        });
        pass.setPipeline(bioBeadPipe);
        pass.setBindGroup(0, bbg);
        pass.draw(6, be.beadCount);
      }
      if (be.glassMeshBuffer && be.glassMeshVertCount > 0) {
        const gbg = device.createBindGroup({
          layout: specGlassPipe.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: uRes }]
        });
        pass.setPipeline(specGlassPipe);
        pass.setBindGroup(0, gbg);
        pass.setVertexBuffer(0, be.glassMeshBuffer);
        pass.draw(be.glassMeshVertCount);
      }
    }

    if (scene.volume3d?.buffer && scene.volume3d.dim > 0) {
      const v3 = scene.volume3d;
      const uRes = writeSlot(slot++, {
        vp, eye, right, up, timeSec, xform,
        p0: [v3.dim, v3.boxHalfLocal ?? 1.0, 0, 1.0],
        p1: [0, lightF, 0, v3.densityScale ?? 2.2]
      });
      const bg = device.createBindGroup({
        layout: volPipe.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: uRes },
          { binding: 1, resource: { buffer: v3.buffer } }
        ]
      });
      pass.setPipeline(volPipe);
      pass.setBindGroup(0, bg);
      pass.draw(36);
    }

    if (scene.pointCloud?.buffer && scene.pointCloud.count > 0) {
      const pc = scene.pointCloud;
      const uRes = writeSlot(slot++, {
        vp, eye, right, up, timeSec, xform,
        p0: [0, pc.count, pc.pointSizeLocal ?? 0.022, pc.opacity ?? 0.24],
        p1: [0, lightF, 0, 1.0],
        tintA: pc.colorA || [0.35, 0.88, 1.0, 1.0],
        tintB: pc.colorB || [0.68, 0.36, 1.0, 1.0]
      });
      const activePtsPipe = lightTheme ? ptsLightPipe : ptsPipe;
      const bg = device.createBindGroup({
        layout: activePtsPipe.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: uRes },
          { binding: 1, resource: { buffer: pc.buffer } }
        ]
      });
      pass.setPipeline(activePtsPipe);
      pass.setBindGroup(0, bg);
      pass.draw(6, pc.count);
    }
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    try { uniformBuf.destroy(); } catch {}
    try { pbrLutBuf.destroy(); } catch {}
  }

  return Object.freeze({ drawInPass, dispose });
}

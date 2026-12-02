// ONE Canonical Direct-Buffer WebGPU PBR World Renderer (`src/runtime/unified/unifiedWorldRenderer.js`)
//
// Consumes `SpatialWorld` GPU buffers DIRECTLY via the single-source-of-truth ABI (`unifiedAbi.js`):
//   - Pass 1 (Shells): Vertex-pulls `UnifiedSolidNode` (64 B) + `UnifiedShellElem` (80 B) + `UnifiedMatRow` (128 B).
//     Recomputes live deformed normals, clips real physical breaches (`intact_01 < 0.5`), supports cutaway &
//     Von Mises Stress X-Ray, and shades with canonical `ULG_MATERIAL_PBR_WGSL` Cook-Torrance GGX + honest
//     Planck blackbody incandescence at exact `el.state.w` (ZERO `+300 K` fake boosts, ZERO 48B/64B stride bugs!).
//   - Pass 2 (Articulated Rigid / Coil / Structural Primitives): Renders live XPBD linkages (SNCF 242 A 1 wheels,
//     rods, pistons, rails), SC coils, and control rods using the exact same `world.materialBuf` PBR palette.
//   - Pass 3 (ActiveGrid3D Volumetric Raymarch): Raymarches live `world.fluidReadBuf`, `world.emReadBuf`, and
//     `world.neutronReadBuf` directly inside the exact SI `ActiveGrid3D` bounding box (ZERO cosmetic fountains!).
//   - Pass 4 (Live 6D Beam / Guiding-Center Alpha Tracers): Renders `world.beamBuf` and `world.tracerBuf` directly.
//
// Strictly <= 6 storage buffers/stage (Apple Metal safe), zero single-thread workgroups.

import {
  UNIFIED_MAT_ROW_WGSL,
  UNIFIED_SOLID_ABI_WGSL,
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_EM_ABI_WGSL,
  UNIFIED_NEUTRON_ABI_WGSL,
  UNIFIED_BEAM_ABI_WGSL,
  UNIFIED_TRACER_ABI_WGSL,
  GPU_BUFFER_USAGE
} from './unifiedAbi.js';
import { ULG_MATERIAL_PBR_WGSL } from '../../visualization/ulgMaterialPbrWgsl.js';
import { configureCompatibleWebGpuCanvas } from '../shared/webgpuCompat.js';

export const ULG_UNIFIED_WORLD_RENDERER_SCHEMA = 'ulg.unified.world-renderer.v1';

// ---- Camera & Matrix Helpers ----
function normalize3(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function cross3(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

function buildLookAtViewProj(eye, target, aspect, fovRad = 0.72, near = 0.08, far = 450.0) {
  const f = normalize3([target[0] - eye[0], target[1] - eye[1], target[2] - eye[2]]);
  const r = normalize3(cross3(f, [0, 1, 0]));
  const u = cross3(r, f);

  const view = new Float32Array([
    r[0], u[0], -f[0], 0,
    r[1], u[1], -f[1], 0,
    r[2], u[2], -f[2], 0,
    -dot3(r, eye), -dot3(u, eye), dot3(f, eye), 1
  ]);
  const t = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1.0 / (near - far);
  const proj = new Float32Array([
    t / Math.max(0.1, aspect), 0, 0, 0,
    0, t, 0, 0,
    0, 0, far * nf, -1,
    0, 0, near * far * nf, 0
  ]);

  const vp = new Float32Array(16);
  for (let c = 0; c < 4; c += 1) {
    for (let row = 0; row < 4; row += 1) {
      vp[c * 4 + row] =
        proj[0 * 4 + row] * view[c * 4 + 0] +
        proj[1 * 4 + row] * view[c * 4 + 1] +
        proj[2 * 4 + row] * view[c * 4 + 2] +
        proj[3 * 4 + row] * view[c * 4 + 3];
    }
  }
  // Compute inverse VP for volumetric ray generation
  const invVp = invertMat4(vp);
  return { vp, invVp };
}

function invertMat4(m) {
  const inv = new Float32Array(16);
  const a00 = m[0], a01 = m[1], a02 = m[2], a03 = m[3];
  const a10 = m[4], a11 = m[5], a12 = m[6], a13 = m[7];
  const a20 = m[8], a21 = m[9], a22 = m[10], a23 = m[11];
  const a30 = m[12], a31 = m[13], a32 = m[14], a33 = m[15];
  const b00 = a00 * a11 - a01 * a10, b01 = a00 * a12 - a02 * a10, b02 = a00 * a13 - a03 * a10;
  const b03 = a01 * a12 - a02 * a11, b04 = a01 * a13 - a03 * a11, b05 = a02 * a13 - a03 * a12;
  const b06 = a20 * a31 - a21 * a30, b07 = a20 * a32 - a22 * a30, b08 = a20 * a33 - a23 * a30;
  const b09 = a21 * a32 - a22 * a31, b10 = a21 * a33 - a23 * a31, b11 = a22 * a33 - a23 * a32;
  let det = b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06;
  if (Math.abs(det) < 1e-12) return inv;
  det = 1.0 / det;
  inv[0] = (a11 * b11 - a12 * b10 + a13 * b09) * det;
  inv[1] = (a02 * b10 - a01 * b11 - a03 * b09) * det;
  inv[2] = (a31 * b05 - a32 * b04 + a33 * b03) * det;
  inv[3] = (a22 * b04 - a21 * b05 - a23 * b03) * det;
  inv[4] = (a12 * b08 - a10 * b11 - a13 * b07) * det;
  inv[5] = (a00 * b11 - a02 * b08 + a03 * b07) * det;
  inv[6] = (a32 * b02 - a30 * b05 - a33 * b01) * det;
  inv[7] = (a20 * b05 - a22 * b02 + a23 * b01) * det;
  inv[8] = (a10 * b10 - a11 * b08 + a13 * b06) * det;
  inv[9] = (a01 * b08 - a00 * b10 - a03 * b06) * det;
  inv[10] = (a30 * b04 - a31 * b02 + a33 * b00) * det;
  inv[11] = (a21 * b02 - a20 * b04 - a23 * b00) * det;
  inv[12] = (a11 * b07 - a10 * b09 - a12 * b06) * det;
  inv[13] = (a00 * b09 - a01 * b07 + a02 * b06) * det;
  inv[14] = (a31 * b01 - a30 * b03 - a32 * b00) * det;
  inv[15] = (a20 * b03 - a21 * b01 + a22 * b00) * det;
  return inv;
}

// ---- Shader 1: Direct-Buffer Deformed Shell Cook-Torrance GGX PBR ----
const UNIFIED_SHELL_RENDER_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_SOLID_ABI_WGSL}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,     // xyz = eye, w = time_s
  cutaway: vec4<f32>,     // x = mode (0=none, 1=azimuth_deg, 2=z_plane), y = param (rad or z_m), z = stress_xray (0/1), w = light_intensity
  env0: vec4<f32>,        // xyz = sky_zenith_lin, w = light_mode (1=paper, 0=dark)
  env1: vec4<f32>,        // xyz = sky_horizon_lin, w = vol_mode (0=none, 1=fluid, 2=mhd_plasma, 3=neutrons+fluid)
  env2: vec4<f32>,        // xyz = ground_lin, w = beam_visual_ring_r_m
  extra: vec4<f32>,       // x = cutaway_center_x, y = cutaway_center_z, z = vol_density_gain, w = elem_count
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> elems: array<UnifiedShellElem>;

struct ShellVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) stress_temp: vec4<f32>, // x = vm/yield, y = temp_k, z = intact, w = damage
};

@vertex
fn vs_shell(@builtin(vertex_index) vid: u32) -> ShellVsOut {
  var out: ShellVsOut;
  let e_idx = vid / 3u;
  let corner = vid % 3u;
  let max_e = max(1u, arrayLength(&elems)) - 1u;
  let el = elems[min(e_idx, max_e)];
  let intact = el.geom1.w;

  let n0 = nodes[el.nodes_mat.x];
  let n1 = nodes[el.nodes_mat.y];
  let n2 = nodes[el.nodes_mat.z];
  let p0 = n0.rest_m.xyz + n0.disp_t.xyz;
  let p1 = n1.rest_m.xyz + n1.disp_t.xyz;
  let p2 = n2.rest_m.xyz + n2.disp_t.xyz;

  // Clip physically breached/melted panels cleanly (real physical breach holes!)
  if (intact < 0.5) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = p0;
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.stress_temp = vec4<f32>(0.0);
    return out;
  }

  let face_n = normalize(cross(p1 - p0, p2 - p0) + vec3<f32>(1e-9, 0.0, 0.0));
  var wp = p0;
  if (corner == 1u) { wp = p1; }
  else if (corner == 2u) { wp = p2; }

  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let yield_pa = max(1e6, materials[mat_id].mech.w);

  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = face_n;
  out.mat_id = mat_id;
  out.stress_temp = vec4<f32>(el.state.x / yield_pa, el.state.w, intact, el.state.z);
  return out;
}

fn stress_colormap(u_in: f32) -> vec3<f32> {
  let u = clamp(u_in, 0.0, 1.2);
  let c0 = vec3<f32>(0.08, 0.25, 0.65);
  let c1 = vec3<f32>(0.10, 0.72, 0.52);
  let c2 = vec3<f32>(0.95, 0.78, 0.12);
  let c3 = vec3<f32>(0.96, 0.14, 0.08);
  if (u < 0.35) { return mix(c0, c1, u / 0.35); }
  if (u < 0.75) { return mix(c1, c2, (u - 0.35) / 0.40); }
  return mix(c2, c3, clamp((u - 0.75) / 0.35, 0.0, 1.0));
}

@fragment
fn fs_shell(in: ShellVsOut, @builtin(front_facing) is_front: bool) -> @location(0) vec4<f32> {
  // Optional honest geometric cutaway to reveal live 3D interior physics
  let cut_mode = u32(round(ru.cutaway.x));
  if (cut_mode == 1u) {
    let ang = atan2(in.world_pos.z - ru.extra.y, in.world_pos.x - ru.extra.x);
    let ang_pos = select(ang + 6.2831853, ang, ang >= 0.0);
    if (ang_pos > ru.cutaway.y) { discard; }
  } else if (cut_mode == 2u) {
    if (in.world_pos.z > ru.cutaway.y) { discard; }
  }

  let mat = materials[in.mat_id];
  let n_raw = normalize(in.world_n);
  let n = select(-n_raw, n_raw, is_front);
  let v = normalize(ru.cam_pos.xyz - in.world_pos);
  let li = ru.cutaway.w;

  var albedo = mat.pbr0.xyz;
  var f0 = mat.pbr1.xyz;
  var metallic = mat.pbr0.w;
  var roughness = clamp(mat.pbr1.w, 0.08, 0.92);

  // Stress X-Ray overlay (exact GPU Von Mises / yield ratio!)
  if (ru.cutaway.z > 0.5) {
    let sc = stress_colormap(in.stress_temp.x);
    albedo = mix(albedo, sc, 0.85);
    metallic = 0.25;
    roughness = 0.35;
  } else if (in.stress_temp.w > 0.05) {
    // Subtle dark plastic-necking surface roughening before rupture
    roughness = clamp(roughness + in.stress_temp.w * 0.35, 0.1, 0.95);
  }

  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.45));
  let l2 = normalize(vec3<f32>(-0.62, 0.38, -0.58));
  let c1 = vec3<f32>(2.4, 2.35, 2.25) * li;
  let c2 = vec3<f32>(0.85, 0.95, 1.15) * li;

  var col = ulg_pbr_direct(n, v, l1, albedo, f0, metallic, roughness, c1)
          + ulg_pbr_direct(n, v, l2, albedo, f0, metallic, roughness, c2)
          + ulg_pbr_env_hemi(n, v, albedo, f0, metallic, roughness, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);

  // Honest physical Planck blackbody incandescence at EXACT element temperature (zero +300 K boost!)
  col += ulg_planck_emission_lin(in.stress_temp.y);

  let mapped = ulg_linear_to_srgb(ulg_aces_filmic(col));
  return vec4<f32>(mapped, 1.0);
}
`;

// ---- Shader 2: Instanced Articulated Rigid / Structural / Coil PBR Pass ----
// Each RigidInstance is 64 bytes (4 vec4s):
//   pos_scale: xyz = center (m), w = shape_kind (0=box, 1=cyl_z, 2=cyl_x, 3=torus_ring)
//   size_mat:  xyz = half-extents (m), w = mat_id
//   quat:      xyzw = unit quaternion orientation
//   state:     x = temp_k, y = stress_ratio, z = glow_intensity, w = active_01
const UNIFIED_RIGID_RENDER_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${UNIFIED_MAT_ROW_WGSL}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>,
};

struct RigidInstance {
  pos_kind: vec4<f32>,
  size_mat: vec4<f32>,
  quat: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> instances: array<RigidInstance>;

struct RigidVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_id: u32,
  @location(3) rstate: vec4<f32>,
};

fn qrot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

@vertex
fn vs_rigid(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) iid: u32
) -> RigidVsOut {
  var out: RigidVsOut;
  let inst = instances[iid];
  let kind = u32(round(max(0.0, inst.pos_kind.w)));
  let pass_cyl = ru.extra.w > 0.5;
  if (inst.state.w < 0.5 || (pass_cyl && kind == 0u) || (!pass_cyl && kind != 0u)) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.rstate = vec4<f32>(0.0);
    return out;
  }
  // Base cylinder mesh is along Z (kind=1); swizzle cleanly to Y (kind=2) or X (kind=3)!
  var lp = local_pos;
  var ln = local_n;
  if (kind == 2u) {
    lp = vec3<f32>(local_pos.x, local_pos.z, -local_pos.y);
    ln = vec3<f32>(local_n.x, local_n.z, -local_n.y);
  } else if (kind == 3u) {
    lp = vec3<f32>(local_pos.z, local_pos.y, -local_pos.x);
    ln = vec3<f32>(local_n.z, local_n.y, -local_n.x);
  }
  let scaled = lp * inst.size_mat.xyz;
  let wp = inst.pos_kind.xyz + qrot(inst.quat, scaled);
  let wn = normalize(qrot(inst.quat, ln / max(vec3<f32>(1e-4), inst.size_mat.xyz)));
  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.mat_id = min(u32(round(max(0.0, inst.size_mat.w))), max(1u, arrayLength(&materials)) - 1u);
  out.rstate = inst.state;
  return out;
}

@fragment
fn fs_rigid(in: RigidVsOut) -> @location(0) vec4<f32> {
  let mat = materials[in.mat_id];
  let n = normalize(in.world_n);
  let v = normalize(ru.cam_pos.xyz - in.world_pos);
  let li = ru.cutaway.w;
  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.45));
  let l2 = normalize(vec3<f32>(-0.62, 0.38, -0.58));
  var col = ulg_pbr_direct(n, v, l1, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, clamp(mat.pbr1.w, 0.08, 0.92), vec3<f32>(2.4, 2.35, 2.25) * li)
          + ulg_pbr_direct(n, v, l2, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, clamp(mat.pbr1.w, 0.08, 0.92), vec3<f32>(0.85, 0.95, 1.15) * li)
          + ulg_pbr_env_hemi(n, v, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, clamp(mat.pbr1.w, 0.08, 0.92), ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);
  col += ulg_planck_emission_lin(in.rstate.x);
  // Superconducting / live coil quench glow (purely proportional to real thermal/resistive state)
  if (in.rstate.z > 0.01) {
    col += vec3<f32>(0.10, 0.45, 0.95) * in.rstate.z;
  }
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
}
`;

// ---- Shader 3: Direct-Buffer 3D ActiveGrid3D Volumetric Raymarch Pass ----
const UNIFIED_VOLUME_RENDER_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_EM_ABI_WGSL}
${UNIFIED_NEUTRON_ABI_WGSL}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<uniform> grid: ActiveGridHeader;
@group(0) @binding(2) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(3) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(4) var<storage, read> neutron_cells: array<UnifiedNeutronCell>;
@group(0) @binding(5) var opaque_depth: texture_depth_2d;

struct VolVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

@vertex
fn vs_vol(@builtin(vertex_index) vid: u32) -> VolVsOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VolVsOut;
  out.ndc = pts[vid];
  out.clip_pos = vec4<f32>(pts[vid], 0.0, 1.0);
  return out;
}

fn cidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return (iz * grid.dims.y + iy) * grid.dims.x + ix;
}

@fragment
fn fs_vol(in: VolVsOut) -> @location(0) vec4<f32> {
  let vol_mode = u32(round(ru.env1.w));
  if (vol_mode == 0u) { discard; }

  // Reconstruct world-space ray from NDC
  let p_near4 = ru.inv_vp * vec4<f32>(in.ndc, 0.0, 1.0);
  let p_far4 = ru.inv_vp * vec4<f32>(in.ndc, 1.0, 1.0);
  let ro = ru.cam_pos.xyz;
  let rd = normalize((p_far4.xyz / p_far4.w) - (p_near4.xyz / p_near4.w));

  let bmin = grid.origin_dt.xyz;
  let bmax = bmin + vec3<f32>(f32(grid.dims.x), f32(grid.dims.y), f32(grid.dims.z)) * grid.spacing_g.xyz;

  // Ray-AABB intersection
  let inv_d = vec3<f32>(1.0) / select(rd, vec3<f32>(1e-6), abs(rd) < vec3<f32>(1e-6));
  let t0 = (bmin - ro) * inv_d;
  let t1 = (bmax - ro) * inv_d;
  let tmin_v = min(t0, t1);
  let tmax_v = max(t0, t1);
  let t_enter = max(0.05, max(tmin_v.x, max(tmin_v.y, tmin_v.z)));
  let t_exit = min(tmax_v.x, min(tmax_v.y, tmax_v.z));
  if (t_exit <= t_enter) { discard; }

  let steps = 44u;
  let dt_ray = (t_exit - t_enter) / f32(steps);
  var accum_rgb = vec3<f32>(0.0);
  var accum_a = 0.0;
  let gain = max(0.1, ru.extra.z);
  let eos_mode = u32(round(grid.mode_p.x));
  let has_f = arrayLength(&fluid_cells) >= grid.dims.w;
  let has_e = arrayLength(&em_cells) >= grid.dims.w;
  let has_n = arrayLength(&neutron_cells) >= grid.dims.w;
  let f_nx = f32(grid.dims.x) - 1.0;
  let f_ny = f32(grid.dims.y) - 1.0;
  let f_nz = f32(grid.dims.z) - 1.0;
  // Exact opaque scene depth from Pass 1: terminates volumetric raymarching cleanly behind closed vessels & foreground coils!
  let d_dim = textureDimensions(opaque_depth);
  let pix = clamp(vec2<i32>(in.clip_pos.xy), vec2<i32>(0), vec2<i32>(d_dim) - vec2<i32>(1));
  let z_opaque = textureLoad(opaque_depth, pix, 0);

  for (var s = 0u; s < steps; s = s + 1u) {
    if (accum_a > 0.62) { break; }
    let t_s = t_enter + (f32(s) + 0.5) * dt_ray;
    let p = ro + rd * t_s;
    let clip_p = ru.vp * vec4<f32>(p, 1.0);
    if (clip_p.w > 0.0 && (clip_p.z / clip_p.w) >= z_opaque) { break; }
    // Smooth trilinear coordinates inside ActiveGrid3D (zero blocky voxel staircase!)
    let rel = (p - bmin) / max(vec3<f32>(1e-4), grid.spacing_g.xyz) - vec3<f32>(0.5);
    let gx = clamp(rel.x, 0.0, f_nx);
    let gy = clamp(rel.y, 0.0, f_ny);
    let gz = clamp(rel.z, 0.0, f_nz);
    let x0 = u32(floor(gx)); let x1 = min(x0 + 1u, grid.dims.x - 1u); let fx = gx - f32(x0);
    let y0 = u32(floor(gy)); let y1 = min(y0 + 1u, grid.dims.y - 1u); let fy = gy - f32(y0);
    let z0 = u32(floor(gz)); let z1 = min(z0 + 1u, grid.dims.z - 1u); let fz = gz - f32(z0);

    let i000 = cidx(x0, y0, z0); let i100 = cidx(x1, y0, z0);
    let i010 = cidx(x0, y1, z0); let i110 = cidx(x1, y1, z0);
    let i001 = cidx(x0, y0, z1); let i101 = cidx(x1, y0, z1);
    let i011 = cidx(x0, y1, z1); let i111 = cidx(x1, y1, z1);

    var sample_rgb = vec3<f32>(0.0);
    var sample_a = 0.0;

    if ((vol_mode == 1u || vol_mode == 3u) && has_f) {
      let c00 = mix(vec4<f32>(fluid_cells[i000].cons0.x, fluid_cells[i000].prim.y, fluid_cells[i000].prim.z, fluid_cells[i000].prim.w),
                    vec4<f32>(fluid_cells[i100].cons0.x, fluid_cells[i100].prim.y, fluid_cells[i100].prim.z, fluid_cells[i100].prim.w), fx);
      let c10 = mix(vec4<f32>(fluid_cells[i010].cons0.x, fluid_cells[i010].prim.y, fluid_cells[i010].prim.z, fluid_cells[i010].prim.w),
                    vec4<f32>(fluid_cells[i110].cons0.x, fluid_cells[i110].prim.y, fluid_cells[i110].prim.z, fluid_cells[i110].prim.w), fx);
      let c01 = mix(vec4<f32>(fluid_cells[i001].cons0.x, fluid_cells[i001].prim.y, fluid_cells[i001].prim.z, fluid_cells[i001].prim.w),
                    vec4<f32>(fluid_cells[i101].cons0.x, fluid_cells[i101].prim.y, fluid_cells[i101].prim.z, fluid_cells[i101].prim.w), fx);
      let c11 = mix(vec4<f32>(fluid_cells[i011].cons0.x, fluid_cells[i011].prim.y, fluid_cells[i011].prim.z, fluid_cells[i011].prim.w),
                    vec4<f32>(fluid_cells[i111].cons0.x, fluid_cells[i111].prim.y, fluid_cells[i111].prim.z, fluid_cells[i111].prim.w), fx);
      let fc_s = mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
      let rho = fc_s.x;
      let T = fc_s.y;
      let ph = fc_s.z;
      let open_w = smoothstep(0.15, 0.85, fc_s.w);
      if (eos_mode == 0u) {
        let liq_w = clamp((rho - 80.0) / 800.0, 0.0, 1.0) * (1.0 - ph) * open_w;
        let vap_w = clamp(ph * (rho / 24.0), 0.0, 1.0) * open_w;
        let flame_w = select(vec3<f32>(0.0), ulg_planck_emission_lin(T) * open_w, T > 850.0);
        sample_rgb += vec3<f32>(0.08, 0.44, 0.82) * liq_w + vec3<f32>(0.85, 0.92, 0.98) * vap_w + flame_w * 1.05;
        sample_a += (liq_w * 0.085 + vap_w * 0.055 + length(flame_w) * 0.14) * gain * dt_ray;
      } else if (eos_mode == 2u) {
        // Continuous FLiBe salt volume fraction (zero 1250 kg/m^3 visual cutoff — half-filled dump-tank cells remain visible!)
        let ar00 = mix(fluid_cells[i000].cons1.z, fluid_cells[i100].cons1.z, fx);
        let ar10 = mix(fluid_cells[i010].cons1.z, fluid_cells[i110].cons1.z, fx);
        let ar01 = mix(fluid_cells[i001].cons1.z, fluid_cells[i101].cons1.z, fx);
        let ar11 = mix(fluid_cells[i011].cons1.z, fluid_cells[i111].cons1.z, fx);
        let rho_ar_s = mix(mix(ar00, ar10, fy), mix(ar01, ar11, fy), fz);
        let salt_w = clamp(max(0.0, rho - rho_ar_s) / 1964.0, 0.0, 1.0) * open_w;
        let c_salt = mix(vec3<f32>(0.38, 0.72, 0.92), vec3<f32>(0.98, 0.56, 0.14), ph);
        sample_rgb += c_salt * salt_w + ulg_planck_emission_lin(T) * 0.45 * salt_w;
        sample_a += salt_w * 0.095 * gain * dt_ray;
      } else {
        let flame = ulg_planck_emission_lin(T);
        sample_rgb += flame * 1.05;
        sample_a += length(flame) * 0.14 * gain * dt_ray;
      }
    }

    if (vol_mode == 2u && has_e) {
      let e00 = mix(em_cells[i000].te_ti, em_cells[i100].te_ti, fx);
      let e10 = mix(em_cells[i010].te_ti, em_cells[i110].te_ti, fx);
      let e01 = mix(em_cells[i001].te_ti, em_cells[i101].te_ti, fx);
      let e11 = mix(em_cells[i011].te_ti, em_cells[i111].te_ti, fx);
      let ec = mix(mix(e00, e10, fy), mix(e01, e11, fy), fz);
      let ti_kev = ec.y * 1e-3;
      let ne20 = ec.z * 1e-20;
      let nw_frac = ec.w / max(1e18, ec.z);
      if (ne20 > 0.06 && ti_kev > 0.08) {
        let hot = clamp(ti_kev / 18.0, 0.0, 1.25);
        let p_col = mix(vec3<f32>(0.68, 0.18, 1.0), vec3<f32>(1.0, 0.72, 0.96), clamp(hot, 0.0, 1.0));
        let q_col = mix(p_col, vec3<f32>(0.18, 0.92, 0.64), clamp(nw_frac * 200.0, 0.0, 0.85));
        let dens = clamp((ne20 - 0.05) * (0.24 + hot * 0.65), 0.0, 1.0);
        sample_rgb += q_col * (1.2 + hot * 2.2) * dens;
        sample_a += dens * 0.11 * gain * dt_ray;
      }
    }

    if (vol_mode == 3u && has_n) {
      let n00 = mix(neutron_cells[i000].phi_p.y, neutron_cells[i100].phi_p.y, fx);
      let n10 = mix(neutron_cells[i010].phi_p.y, neutron_cells[i110].phi_p.y, fx);
      let n01 = mix(neutron_cells[i001].phi_p.y, neutron_cells[i101].phi_p.y, fx);
      let n11 = mix(neutron_cells[i011].phi_p.y, neutron_cells[i111].phi_p.y, fx);
      let phi2 = mix(mix(n00, n10, fy), mix(n01, n11, fy), fz);
      let flux_norm = clamp(log(1.0 + phi2 * 1e-17) * 0.22, 0.0, 1.0);
      if (flux_norm > 0.04) {
        sample_rgb += vec3<f32>(0.10, 0.56, 1.0) * flux_norm * 1.45;
        sample_a += flux_norm * 0.075 * gain * dt_ray;
      }
    }

    let w_a = min(1.0 - accum_a, max(0.0, sample_a));
    accum_rgb += sample_rgb * w_a;
    accum_a += w_a;
  }

  if (accum_a < 0.005) { discard; }
  // Un-premultiply before non-premultiplied src-alpha blend (prevents double-attenuating translucent plasma/steam!)
  let out_rgb = accum_rgb / max(1e-3, accum_a);
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(out_rgb)), clamp(accum_a, 0.0, 0.62));
}
`;

// ---- Shader 4: Direct-Buffer Live 6D Beam & Guiding-Center Alpha Points ----
const UNIFIED_BEAM_RENDER_WGSL = /* wgsl */ `
${UNIFIED_BEAM_ABI_WGSL}
${UNIFIED_TRACER_ABI_WGSL}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>, // w = visual ring radius (m) for 26.7 km CERN ring display
  extra: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> beam: array<UnifiedBeamParticle>;
@group(0) @binding(2) var<storage, read> tracers: array<UnifiedTracer>;

struct PtVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) color: vec4<f32>,
  @location(1) quad_uv: vec2<f32>,
};

fn quad_offset(corner: u32) -> vec2<f32> {
  let c = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  return c[corner % 6u];
}

@vertex
fn vs_beam(@builtin(vertex_index) vid: u32) -> PtVsOut {
  var out: PtVsOut;
  let pid = vid / 6u;
  let corner = vid % 6u;
  let pt = beam[min(pid, max(1u, arrayLength(&beam)) - 1u)];
  if (pt.long6d.w < 0.5) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.color = vec4<f32>(0.0);
    out.quad_uv = vec2<f32>(0.0);
    return out;
  }
  let r_vis = max(1.0, ru.env2.w);
  let theta = (pt.long6d.z / 26658.883) * 6.2831853 + f32(pid % 24u) * 0.2618;
  // Map exact millimeter 6D coordinates (x, y) into visible beam-pipe cross-section
  let r = r_vis + clamp(pt.pos6d.x * 22.0, -0.35, 0.35);
  let y = clamp(pt.pos6d.z * 22.0, -0.35, 0.35);
  let wp = vec3<f32>(r * cos(theta), y, r * sin(theta));
  let clip = ru.vp * vec4<f32>(wp, 1.0);
  let q = quad_offset(corner);
  let px_sz = 0.014 * clip.w;
  out.clip_pos = vec4<f32>(clip.x + q.x * px_sz, clip.y + q.y * px_sz, clip.z, clip.w);
  out.quad_uv = q;
  // Real Larmor synchrotron glow: gold-white for LEP GeV/turn radiation, cyan-blue for LHC keV/turn protons!
  let rad_g = clamp(log(1.0 + pt.stats.z * 1e-6) * 0.14, 0.0, 1.0);
  out.color = vec4<f32>(mix(vec3<f32>(0.25, 0.88, 1.0), vec3<f32>(1.0, 0.82, 0.22), rad_g), 0.95);
  return out;
}

@vertex
fn vs_tracers(@builtin(vertex_index) vid: u32) -> PtVsOut {
  var out: PtVsOut;
  let pid = vid / 6u;
  let corner = vid % 6u;
  let tr = tracers[min(pid, max(1u, arrayLength(&tracers)) - 1u)];
  if (tr.vel_k.z < -0.5 || tr.pos_t.w <= 0.0) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.color = vec4<f32>(0.0);
    out.quad_uv = vec2<f32>(0.0);
    return out;
  }
  let clip = ru.vp * vec4<f32>(tr.pos_t.xyz, 1.0);
  let q = quad_offset(corner);
  let px_sz = 0.011 * clip.w;
  out.clip_pos = vec4<f32>(clip.x + q.x * px_sz, clip.y + q.y * px_sz, clip.z, clip.w);
  out.quad_uv = q;
  let hot = clamp(tr.pos_t.w / 3500.0, 0.0, 1.0);
  out.color = vec4<f32>(mix(vec3<f32>(0.25, 0.78, 1.0), vec3<f32>(1.0, 0.86, 0.30), hot), 0.92);
  return out;
}

@fragment
fn fs_point(in: PtVsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  if (r2 > 1.0 || in.color.a < 0.05) { discard; }
  let soft = exp(-r2 * 2.4);
  return vec4<f32>(in.color.rgb * (0.7 + 0.6 * soft), in.color.a * soft);
}
`;

// Unit cube geometry (36 verts, pos + normal = 6 floats/vert) for instanced articulated rigid primitives
function buildUnitBoxVertexData() {
  const faces = [
    { n: [0, 0, 1], v: [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]] },
    { n: [0, 0, -1], v: [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]] },
    { n: [1, 0, 0], v: [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]] },
    { n: [-1, 0, 0], v: [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]] },
    { n: [0, 1, 0], v: [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]] },
    { n: [0, -1, 0], v: [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]] }
  ];
  const out = [];
  for (const f of faces) {
    for (const idx of [0, 1, 2, 0, 2, 3]) {
      out.push(...f.v[idx], ...f.n);
    }
  }
  return new Float32Array(out);
}

// Smooth 24-segment unit cylinder along Z (r=1, z in [-1, 1], pos+normal = 6 floats/vert)
function buildUnitCylinderZVertexData(segs = 24) {
  const out = [];
  for (let i = 0; i < segs; i += 1) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    // Side quad (2 tris)
    out.push(c0, s0, -1, c0, s0, 0, c1, s1, -1, c1, s1, 0, c1, s1, 1, c1, s1, 0);
    out.push(c0, s0, -1, c0, s0, 0, c1, s1, 1, c1, s1, 0, c0, s0, 1, c0, s0, 0);
    // Front cap (+Z) & Back cap (-Z)
    out.push(0, 0, 1, 0, 0, 1, c0, s0, 1, 0, 0, 1, c1, s1, 1, 0, 0, 1);
    out.push(0, 0, -1, 0, 0, -1, c1, s1, -1, 0, 0, -1, c0, s0, -1, 0, 0, -1);
  }
  return new Float32Array(out);
}

/**
 * Create the canonical direct-buffer WebGPU PBR Renderer for ANY `SpatialWorld`.
 */
export function createUnifiedWorldRenderer(device, canvas, { maxRigidInstances = 512 } = {}) {
  const context = canvas.getContext('webgpu');
  const { format } = configureCompatibleWebGpuCanvas(context, device, { preferCopySrc: true });

  const shellMod = device.createShaderModule({ label: 'unified-shell-render', code: UNIFIED_SHELL_RENDER_WGSL });
  const rigidMod = device.createShaderModule({ label: 'unified-rigid-render', code: UNIFIED_RIGID_RENDER_WGSL });
  const volMod = device.createShaderModule({ label: 'unified-vol-render', code: UNIFIED_VOLUME_RENDER_WGSL });
  const beamMod = device.createShaderModule({ label: 'unified-beam-render', code: UNIFIED_BEAM_RENDER_WGSL });

  const uniformBuf = device.createBuffer({
    label: 'unified-render-uniforms',
    size: 256,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const uniformCylBuf = device.createBuffer({
    label: 'unified-render-uniforms-cyl',
    size: 256,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });

  const boxVerts = buildUnitBoxVertexData();
  const boxVertBuf = device.createBuffer({
    label: 'unified-rigid-unit-box',
    size: boxVerts.byteLength,
    usage: GPU_BUFFER_USAGE.VERTEX | GPU_BUFFER_USAGE.COPY_DST
  });
  device.queue.writeBuffer(boxVertBuf, 0, boxVerts);

  const cylVerts = buildUnitCylinderZVertexData(24);
  const cylVertCount = cylVerts.length / 6;
  const cylVertBuf = device.createBuffer({
    label: 'unified-rigid-unit-cyl',
    size: cylVerts.byteLength,
    usage: GPU_BUFFER_USAGE.VERTEX | GPU_BUFFER_USAGE.COPY_DST
  });
  device.queue.writeBuffer(cylVertBuf, 0, cylVerts);

  const rigidInstBuf = device.createBuffer({
    label: 'unified-rigid-instances',
    size: Math.max(64, maxRigidInstances * 64),
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });

  // Bind group layouts (all strictly <= 4 storage buffers!)
  const shellBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const rigidBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const volBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 5, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'depth' } }
    ]
  });
  const beamBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });

  const depthStencil = { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' };
  const alphaBlend = {
    color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
    alpha: { srcFactor: 'zero', dstFactor: 'one', operation: 'add' }
  };

  const shellPipe = device.createRenderPipeline({
    label: 'unified-shell-pipe',
    layout: device.createPipelineLayout({ bindGroupLayouts: [shellBgl] }),
    vertex: { module: shellMod, entryPoint: 'vs_shell' },
    fragment: { module: shellMod, entryPoint: 'fs_shell', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil
  });

  const rigidPipe = device.createRenderPipeline({
    label: 'unified-rigid-pipe',
    layout: device.createPipelineLayout({ bindGroupLayouts: [rigidBgl] }),
    vertex: {
      module: rigidMod,
      entryPoint: 'vs_rigid',
      buffers: [{
        arrayStride: 24,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x3' }
        ]
      }]
    },
    fragment: { module: rigidMod, entryPoint: 'fs_rigid', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil
  });

  const volPipe = device.createRenderPipeline({
    label: 'unified-vol-pipe',
    layout: device.createPipelineLayout({ bindGroupLayouts: [volBgl] }),
    vertex: { module: volMod, entryPoint: 'vs_vol' },
    fragment: { module: volMod, entryPoint: 'fs_vol', targets: [{ format, blend: alphaBlend }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' }
  });

  const beamPipe = device.createRenderPipeline({
    label: 'unified-beam-pipe',
    layout: device.createPipelineLayout({ bindGroupLayouts: [beamBgl] }),
    vertex: { module: beamMod, entryPoint: 'vs_beam' },
    fragment: { module: beamMod, entryPoint: 'fs_point', targets: [{ format, blend: alphaBlend }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less' }
  });

  const tracerPipe = device.createRenderPipeline({
    label: 'unified-tracer-pipe',
    layout: device.createPipelineLayout({ bindGroupLayouts: [beamBgl] }),
    vertex: { module: beamMod, entryPoint: 'vs_tracers' },
    fragment: { module: beamMod, entryPoint: 'fs_point', targets: [{ format, blend: alphaBlend }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less' }
  });

  let depthTex = null;
  let depthView = null;
  let depthW = 0, depthH = 0, depthGen = 0;
  function ensureDepth(w, h) {
    if (depthTex && depthW === w && depthH === h) return { tex: depthTex, view: depthView, gen: depthGen };
    try { depthTex?.destroy(); } catch {}
    depthW = w; depthH = h; depthGen += 1;
    depthTex = device.createTexture({
      size: [w, h],
      format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    });
    depthView = depthTex.createView();
    return { tex: depthTex, view: depthView, gen: depthGen };
  }

  const uniformF32 = new Float32Array(64);
  const bgCache = new WeakMap();

  function getWorldBindGroups(world, dView, dGen) {
    let entry = bgCache.get(world);
    if (!entry) {
      entry = {
        shell: device.createBindGroup({
          layout: shellBgl,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: world.materialBuf } },
            { binding: 2, resource: { buffer: world.solidNodesBuf } },
            { binding: 3, resource: { buffer: world.solidElemsBuf } }
          ]
        }),
        rigid: device.createBindGroup({
          layout: rigidBgl,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: world.materialBuf } },
            { binding: 2, resource: { buffer: rigidInstBuf } }
          ]
        }),
        rigidCyl: device.createBindGroup({
          layout: rigidBgl,
          entries: [
            { binding: 0, resource: { buffer: uniformCylBuf } },
            { binding: 1, resource: { buffer: world.materialBuf } },
            { binding: 2, resource: { buffer: rigidInstBuf } }
          ]
        }),
        beam: device.createBindGroup({
          layout: beamBgl,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: world.beamBuf } },
            { binding: 2, resource: { buffer: world.tracerBuf } }
          ]
        }),
        volCache: new Map(),
        volDepthGen: -1
      };
      bgCache.set(world, entry);
    }
    if (entry.volDepthGen !== dGen) {
      entry.volCache.clear();
      entry.volDepthGen = dGen;
    }
    const vKey = `${world.fluidPing}_${world.emPing}_${world.neutronPing}`;
    let volBg = entry.volCache.get(vKey);
    if (!volBg) {
      volBg = device.createBindGroup({
        layout: volBgl,
        entries: [
          { binding: 0, resource: { buffer: uniformBuf } },
          { binding: 1, resource: { buffer: world.gridHeaderBuf } },
          { binding: 2, resource: { buffer: world.fluidReadBuf } },
          { binding: 3, resource: { buffer: world.emReadBuf } },
          { binding: 4, resource: { buffer: world.neutronReadBuf } },
          { binding: 5, resource: dView }
        ]
      });
      entry.volCache.set(vKey, volBg);
    }
    return { ...entry, vol: volBg };
  }

  /**
   * Render one frame directly from live `SpatialWorld` GPU buffers.
   */
  function renderWorld({
    world,
    camera = { yaw: 0.65, pitch: 0.35, distance: 12.0, target: [0, 0, 0] },
    cutawayMode = 0, // 0=none, 1=azimuth_rad, 2=z_plane_m
    cutawayParam = 4.3,
    cutawayCenter = [0, 0],
    showStressXray = false,
    volMode = 0, // 0=off, 1=fluid, 2=mhd_plasma, 3=neutrons+fluid
    volDensityGain = 1.0,
    beamVisualRingRadiusM = 6.0,
    rigidInstances = null, // Optional Float32Array (N * 16 floats)
    rigidCount = 0,
    lightMode = false,
    mainLights = true,
    timeS = 0
  } = {}) {
    if (!world || canvas.width < 2 || canvas.height < 2) return;
    const w = canvas.width;
    const h = canvas.height;
    const { view: dView, gen: dGen } = ensureDepth(w, h);

    const tgt = camera.target || [0, 0, 0];
    const dist = Math.max(1.0, Number(camera.distance) || 12.0);
    const pitch = Number(camera.pitch) || 0.3;
    const yaw = Number(camera.yaw) || 0.6;
    const eye = [
      tgt[0] + dist * Math.cos(pitch) * Math.sin(yaw),
      tgt[1] + dist * Math.sin(pitch),
      tgt[2] + dist * Math.cos(pitch) * Math.cos(yaw)
    ];

    const { vp, invVp } = buildLookAtViewProj(eye, tgt, w / h);
    const li = mainLights ? (lightMode ? 1.15 : 0.95) : 0.14;
    const skyZen = lightMode ? [0.68, 0.72, 0.76] : [0.06, 0.10, 0.18];
    const skyHor = lightMode ? [0.88, 0.85, 0.78] : [0.12, 0.18, 0.26];
    const ground = lightMode ? [0.46, 0.43, 0.38] : [0.05, 0.06, 0.08];

    uniformF32.set(vp, 0);
    uniformF32.set(invVp, 16);
    uniformF32.set([eye[0], eye[1], eye[2], timeS], 32);
    uniformF32.set([cutawayMode, cutawayParam, showStressXray ? 1.0 : 0.0, li], 36);
    uniformF32.set([skyZen[0], skyZen[1], skyZen[2], lightMode ? 1.0 : 0.0], 40);
    uniformF32.set([skyHor[0], skyHor[1], skyHor[2], volMode], 44);
    uniformF32.set([ground[0], ground[1], ground[2], beamVisualRingRadiusM], 48);
    uniformF32.set([cutawayCenter[0] || 0, cutawayCenter[1] || 0, volDensityGain, 0.0], 52);
    device.queue.writeBuffer(uniformBuf, 0, uniformF32);
    uniformF32[55] = 1.0; // Cylinder pass flag for rigidCyl!
    device.queue.writeBuffer(uniformCylBuf, 0, uniformF32);

    const nRigids = Math.min(maxRigidInstances, Math.max(0, Math.trunc(rigidCount)));
    if (rigidInstances && nRigids > 0) {
      device.queue.writeBuffer(rigidInstBuf, 0, rigidInstances.subarray(0, nRigids * 16));
    }

    const bgs = getWorldBindGroups(world, dView, dGen);
    const clearCol = lightMode
      ? { r: 0.92, g: 0.90, b: 0.85, a: 1.0 }
      : (mainLights ? { r: 0.04, g: 0.06, b: 0.10, a: 1.0 } : { r: 0.01, g: 0.015, b: 0.025, a: 1.0 });

    const colorView = context.getCurrentTexture().createView();
    const encoder = device.createCommandEncoder({ label: 'unified-world-render' });

    // Pass 1: Opaque shells, articulated rigid/coil meshes, & depth-tested 6D beam / alpha points
    const pass = encoder.beginRenderPass({
      colorAttachments: [{
        view: colorView,
        clearValue: clearCol,
        loadOp: 'clear',
        storeOp: 'store'
      }],
      depthStencilAttachment: {
        view: dView,
        depthClearValue: 1.0,
        depthLoadOp: 'clear',
        depthStoreOp: 'store'
      }
    });

    if (world.hasSolid && world.solidElemCount > 0) {
      pass.setPipeline(shellPipe);
      pass.setBindGroup(0, bgs.shell);
      pass.draw(world.solidElemCount * 3);
    }

    if (nRigids > 0) {
      pass.setPipeline(rigidPipe);
      pass.setBindGroup(0, bgs.rigid);
      pass.setVertexBuffer(0, boxVertBuf);
      pass.draw(36, nRigids);
      pass.setBindGroup(0, bgs.rigidCyl);
      pass.setVertexBuffer(0, cylVertBuf);
      pass.draw(cylVertCount, nRigids);
    }

    if (world.hasBeam && world.beamParticleCount > 0) {
      pass.setPipeline(beamPipe);
      pass.setBindGroup(0, bgs.beam);
      pass.draw(world.beamParticleCount * 6);
    }
    if (world.tracerCount > 0) {
      pass.setPipeline(tracerPipe);
      pass.setBindGroup(0, bgs.beam);
      pass.draw(world.tracerCount * 6);
    }
    pass.end();

    // Pass 2: Exact depth-terminated ActiveGrid3D volumetric raymarching (never bleeds over closed vessels or foreground coils!)
    if (volMode > 0) {
      const volPass = encoder.beginRenderPass({
        colorAttachments: [{
          view: colorView,
          loadOp: 'load',
          storeOp: 'store'
        }]
      });
      volPass.setPipeline(volPipe);
      volPass.setBindGroup(0, bgs.vol);
      volPass.draw(3);
      volPass.end();
    }

    device.queue.submit([encoder.finish()]);
  }

  return Object.freeze({
    schema: ULG_UNIFIED_WORLD_RENDERER_SCHEMA,
    renderWorld,
    dispose() {
      try { depthTex?.destroy(); } catch {}
      for (const b of [uniformBuf, uniformCylBuf, boxVertBuf, cylVertBuf, rigidInstBuf]) {
        try { b.destroy(); } catch {}
      }
    }
  });
}

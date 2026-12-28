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
  UNIFIED_MPM_ABI_WGSL,
  GPU_BUFFER_USAGE
} from './unifiedAbi.js';
import { ULG_MATERIAL_PBR_WGSL } from '../../visualization/ulgMaterialPbrWgsl.js';
import { buildEmSensorWgsl } from '../../visualization/ulgEmSpectrumWgsl.js';
import { configureCompatibleWebGpuCanvas } from '../shared/webgpuCompat.js';

const UNIFIED_RU_EM_SENSOR_WGSL = buildEmSensorWgsl('ru.em_sensor');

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

// ---- Shader 0: Live GPU Smooth Deformed Vertex Normal Accumulator (3 storage buffers, wg=64!) ----
const UNIFIED_SHELL_NORMALS_WGSL = /* wgsl */ `
${UNIFIED_SOLID_ABI_WGSL}

struct NormParams {
  counts: vec4<u32>, // x = node_count, y = elem_count, z = 0, w = 0
};

@group(0) @binding(0) var<uniform> np: NormParams;
@group(0) @binding(1) var<storage, read> nodes: array<UnifiedSolidNode>;
@group(0) @binding(2) var<storage, read> elems: array<UnifiedShellElem>;
@group(0) @binding(3) var<storage, read_write> node_norms: array<atomic<i32>>;

@compute @workgroup_size(64)
fn clear_shell_normals(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= np.counts.x) { return; }
  let b = i * 4u;
  atomicStore(&node_norms[b + 0u], 0);
  atomicStore(&node_norms[b + 1u], 0);
  atomicStore(&node_norms[b + 2u], 0);
  atomicStore(&node_norms[b + 3u], 0);
}

@compute @workgroup_size(64)
fn accum_shell_normals(@builtin(global_invocation_id) gid: vec3<u32>) {
  let e = gid.x;
  if (e >= np.counts.y) { return; }
  let el = elems[e];
  if (el.geom1.w < 0.5) { return; }
  let n0 = el.nodes_mat.x;
  let n1 = el.nodes_mat.y;
  let n2 = el.nodes_mat.z;
  let p0 = nodes[n0].rest_m.xyz + nodes[n0].disp_t.xyz;
  let p1 = nodes[n1].rest_m.xyz + nodes[n1].disp_t.xyz;
  let p2 = nodes[n2].rest_m.xyz + nodes[n2].disp_t.xyz;
  let c = cross(p1 - p0, p2 - p0);
  let len = length(c);
  if (len < 1.0e-9) { return; }
  let nh = c / len;
  let qx = i32(round(nh.x * 1.0e4));
  let qy = i32(round(nh.y * 1.0e4));
  let qz = i32(round(nh.z * 1.0e4));
  let verts = array<u32, 3>(n0, n1, n2);
  for (var k = 0u; k < 3u; k = k + 1u) {
    let b = verts[k] * 4u;
    if (qx != 0) { atomicAdd(&node_norms[b + 0u], qx); }
    if (qy != 0) { atomicAdd(&node_norms[b + 1u], qy); }
    if (qz != 0) { atomicAdd(&node_norms[b + 2u], qz); }
  }
}
`;

// ---- Shader 1: Direct-Buffer Smooth-Normal Deformed Shell Cook-Torrance GGX PBR ----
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
  extra: vec4<f32>,       // x = cutaway_center_x, y = cutaway_center_z, z = vol_density_gain, w = shape_pass_id
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> nodes: array<UnifiedSolidNode>;
@group(0) @binding(3) var<storage, read> elems: array<UnifiedShellElem>;
@group(0) @binding(4) var<storage, read> node_norms: array<i32>;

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

  let i0 = el.nodes_mat.x;
  let i1 = el.nodes_mat.y;
  let i2 = el.nodes_mat.z;
  let n0 = nodes[i0];
  let n1 = nodes[i1];
  let n2 = nodes[i2];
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
  var vi = i0;
  if (corner == 1u) { wp = p1; vi = i1; }
  else if (corner == 2u) { wp = p2; vi = i2; }

  // Read live deformed GPU smooth vertex normal (fallback cleanly to face_n if degenerate)
  let nb = vi * 4u;
  let sn_raw = vec3<f32>(f32(node_norms[nb + 0u]), f32(node_norms[nb + 1u]), f32(node_norms[nb + 2u]));
  let sn_len = length(sn_raw);
  let smooth_n = select(face_n, sn_raw / max(1.0, sn_len), sn_len > 10.0);

  let mat_id = min(el.nodes_mat.w & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let yield_pa = max(1e6, materials[mat_id].mech.w);

  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = smooth_n;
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

  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  let c1 = vec3<f32>(2.55, 2.48, 2.36) * li;
  let c2 = vec3<f32>(0.92, 1.04, 1.24) * li;
  let c3 = vec3<f32>(0.65, 0.72, 0.86) * li;

  var col = ulg_pbr_direct(n, v, l1, albedo, f0, metallic, roughness, c1)
          + ulg_pbr_direct(n, v, l2, albedo, f0, metallic, roughness, c2)
          + ulg_pbr_direct(n, v, l3, albedo, f0, metallic, roughness, c3)
          + ulg_pbr_env_hemi(n, v, albedo, f0, metallic, roughness, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);

  // Honest physical Planck blackbody incandescence at EXACT element temperature (zero +300 K boost!)
  col += ulg_planck_emission_lin(in.stress_temp.y);

  let mapped = ulg_linear_to_srgb(ulg_aces_filmic(col));
  return vec4<f32>(mapped, 1.0);
}
`;

// ---- Shader 2: Multi-Primitive Instanced Articulated Rigid / Coil / Wheel PBR Pass ----
// Each RigidInstance is 64 bytes (4 vec4s):
//   pos_kind:  xyz = center (m), w = shape_kind:
//                0 = box
//                1 = cyl_z,  2 = cyl_y,  3 = cyl_x
//                4 = torus_z, 5 = torus_y, 6 = torus_x
//                7 = cone_y (flared chimney/skirt), 8 = cone_x (nose/horn)
//                9 = sphere / rounded dome
//               10 = spoked counterweighted railway driving wheel (axis Z)
//   size_mat:  xyz = half-extents (m), w = mat_id
//   quat:      xyzw = unit quaternion orientation
//   state:     x = temp_k, y = honor_cutaway (0/1), z = glow_intensity, w = active_01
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
  extra: vec4<f32>, // w = shape_pass (0=box, 1=cyl, 2=torus, 3=cone, 4=sphere, 5=spoked_wheel)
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
  let pass_id = u32(round(max(0.0, ru.extra.w)));
  var match_pass = false;
  if (pass_id == 0u) { match_pass = (kind == 0u); }
  else if (pass_id == 1u) { match_pass = (kind >= 1u && kind <= 3u); }
  else if (pass_id == 2u) { match_pass = (kind >= 4u && kind <= 6u); }
  else if (pass_id == 3u) { match_pass = (kind == 7u || kind == 8u); }
  else if (pass_id == 4u) { match_pass = (kind == 9u); }
  else if (pass_id == 5u) { match_pass = (kind == 10u); }

  if (inst.state.w < 0.5 || !match_pass) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_id = 0u;
    out.rstate = vec4<f32>(0.0);
    return out;
  }

  // Swizzle Z-aligned base meshes cleanly to Y (kind 2,5,7) or X (kind 3,6,8)!
  var lp = local_pos;
  var ln = local_n;
  if (kind == 2u || kind == 5u || kind == 7u) {
    lp = vec3<f32>(local_pos.x, local_pos.z, -local_pos.y);
    ln = vec3<f32>(local_n.x, local_n.z, -local_n.y);
  } else if (kind == 3u || kind == 6u || kind == 8u) {
    lp = vec3<f32>(local_pos.z, local_pos.y, -local_pos.x);
    ln = vec3<f32>(local_n.z, local_n.y, -local_n.x);
  }

  let sz = max(vec3<f32>(1e-4), abs(inst.size_mat.xyz));
  let scaled = lp * inst.size_mat.xyz;
  let wp = inst.pos_kind.xyz + qrot(inst.quat, scaled);
  let wn = normalize(qrot(inst.quat, ln / sz));
  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.mat_id = min(u32(round(max(0.0, inst.size_mat.w))), max(1u, arrayLength(&materials)) - 1u);
  out.rstate = inst.state;
  return out;
}

@fragment
fn fs_rigid(in: RigidVsOut, @builtin(front_facing) is_front: bool) -> @location(0) vec4<f32> {
  // Optional lockstep geometric cutaway for exterior cladding bands / jacket collars (state.y > 0.5)
  if (in.rstate.y > 0.5) {
    let cut_mode = u32(round(ru.cutaway.x));
    if (cut_mode == 1u) {
      let ang = atan2(in.world_pos.z - ru.extra.y, in.world_pos.x - ru.extra.x);
      let ang_pos = select(ang + 6.2831853, ang, ang >= 0.0);
      if (ang_pos > ru.cutaway.y) { discard; }
    } else if (cut_mode == 2u) {
      if (in.world_pos.z > ru.cutaway.y) { discard; }
    }
  }

  let mat = materials[in.mat_id];
  let n_raw = normalize(in.world_n);
  let n = select(-n_raw, n_raw, is_front);
  let v = normalize(ru.cam_pos.xyz - in.world_pos);
  let li = ru.cutaway.w;
  let rough = clamp(mat.pbr1.w, 0.08, 0.92);
  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  var col = ulg_pbr_direct(n, v, l1, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, vec3<f32>(2.55, 2.48, 2.36) * li)
          + ulg_pbr_direct(n, v, l2, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, vec3<f32>(0.92, 1.04, 1.24) * li)
          + ulg_pbr_direct(n, v, l3, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, vec3<f32>(0.65, 0.72, 0.86) * li)
          + ulg_pbr_env_hemi(n, v, mat.pbr0.xyz, mat.pbr1.xyz, mat.pbr0.w, rough, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);
  col += ulg_planck_emission_lin(in.rstate.x);
  if (in.rstate.z > 0.01) {
    col += vec3<f32>(0.10, 0.45, 0.95) * in.rstate.z;
  }
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
}
`;

// ---- Shader 2b: Direct-Buffer GPU MLS-MPM Solid Continuum Mesh PBR Pass (4 storage buffers, ZERO spheres!) ----
// Renders intact & fracturing continuum solids as GPU-deformed machined boxes, curved cylindrical annular wedges,
// vertical fuel columns, and ruptured shell plate shards oriented by live SO(3) Higham polar rotation R(F).
// Smoothly hands off melting cells (melt_f in [0.25, 0.55]) to Pass 2c's depth-writing 3D molten isosurface!
export const UNIFIED_MPM_SOLID_RENDER_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_MPM_ABI_WGSL}
${UNIFIED_RU_EM_SENSOR_WGSL}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>,
  aspect_pad: vec4<f32>,
  em_sensor: vec4<f32>, // x=log10LambdaMin, y=log10LambdaMax, z=active(0|1), w=gain (default 0 => bit-exact visible)
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> mpm_particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read> mpm_geom: array<UnifiedMpmCellGeom>;

struct MpmVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) @interpolate(flat) mat_flags: vec2<u32>,
  @location(3) mstate: vec4<f32>, // x=temp_k, y=melt_frac, z=damage, w=eq_plastic
};

fn mpm_mat3_det(m: mat3x3<f32>) -> f32 {
  return dot(m[0], cross(m[1], m[2]));
}

fn mpm_mat3_frob(m: mat3x3<f32>) -> f32 {
  return sqrt(max(1.0e-12, dot(m[0], m[0]) + dot(m[1], m[1]) + dot(m[2], m[2])));
}

fn mpm_polar_rot3(f: mat3x3<f32>) -> mat3x3<f32> {
  let eye = mat3x3<f32>(vec3<f32>(1.0, 0.0, 0.0), vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(0.0, 0.0, 1.0));
  var r = f;
  let d0 = mpm_mat3_det(r);
  if (!(abs(d0) > 1.0e-5)) { return eye; }
  if (d0 < 0.0) { r = mat3x3<f32>(-r[0], r[1], r[2]); }
  let s0 = 1.0 / max(0.2, pow(abs(d0), 1.0 / 3.0));
  r = mat3x3<f32>(r[0] * s0, r[1] * s0, r[2] * s0);
  for (var it = 0u; it < 3u; it = it + 1u) {
    let c0 = cross(r[1], r[2]);
    let c1 = cross(r[2], r[0]);
    let c2 = cross(r[0], r[1]);
    let d = dot(r[0], c0);
    if (!(abs(d) > 1.0e-5)) { return eye; }
    let inv_d = 1.0 / d;
    let ri_t = mat3x3<f32>(c0 * inv_d, c1 * inv_d, c2 * inv_d);
    let g = clamp(sqrt(mpm_mat3_frob(ri_t) / mpm_mat3_frob(r)), 0.25, 4.0);
    let ig = 1.0 / g;
    r = mat3x3<f32>(
      0.5 * (g * r[0] + ig * ri_t[0]),
      0.5 * (g * r[1] + ig * ri_t[1]),
      0.5 * (g * r[2] + ig * ri_t[2])
    );
  }
  if (mpm_mat3_det(r) > 0.25) { return r; }
  return eye;
}

@vertex
fn vs_mpm_solid(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) iid: u32
) -> MpmVsOut {
  var out: MpmVsOut;
  let max_i = max(1u, arrayLength(&mpm_particles)) - 1u;
  let idx = min(iid, max_i);
  let p = mpm_particles[idx];
  let melt_f = clamp(p.c0_mf.w, 0.0, 1.0);
  // Clip inactive spare slots & fully-molten particles (molten phase rendered as continuous GPU 3D isosurface!)
  if (p.pos_m.w <= 0.0 || melt_f >= 0.55) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.mat_flags = vec2<u32>(0u, 0u);
    out.mstate = vec4<f32>(300.0, 0.0, 0.0, 0.0);
    return out;
  }

  let mt = mpm_meta[min(idx, max(1u, arrayLength(&mpm_meta)) - 1u)];
  let dmg = clamp(p.c1_dm.w, 0.0, 1.0);
  let solid_scale = (1.0 - smoothstep(0.25, 0.55, melt_f)) * select(1.0, 1.008, dmg < 0.05 && melt_f < 0.05);
  let F = mat3x3<f32>(p.f0_j.xyz, p.f1_ep.xyz, p.f2_r.xyz);
  let R = mpm_polar_rot3(F);

  var p_local = vec3<f32>(0.0);
  var n_local = normalize(local_n);

  if (mt.source_elem_idx != 0xffffffffu) {
    // Dynamically spawned ruptured shell plate shard: flat crisp angular fragment sized from p.f2_r.w
    let rad = max(0.02, p.f2_r.w);
    let h_ext = vec3<f32>(rad * 1.15, rad * 0.28, rad * 1.05);
    p_local = local_pos * h_ext;
    n_local = normalize(local_n / max(vec3<f32>(1.0e-4), h_ext));
  } else {
    let g = mpm_geom[min(idx, max(1u, arrayLength(&mpm_geom)) - 1u)];
    let shape_kind = u32(round(max(0.0, g.half_ext.w)));
    if (shape_kind == 1u) {
      // Exact watertight curved cylindrical annular wedge (Elena shield, vault collar, Tokamak divertor, MSR plug)
      let e_r0 = normalize(select(vec3<f32>(1.0, 0.0, 0.0), g.orient.xyz, length(g.orient.xyz) > 0.2));
      let e_t0 = vec3<f32>(-e_r0.z, 0.0, e_r0.x);
      let r_mid = max(0.0, g.orient.w);
      let r_v = max(0.0, r_mid + local_pos.x * g.half_ext.x);
      let d_ang = local_pos.z * g.half_ext.z;
      let ca = cos(d_ang);
      let sa = sin(d_ang);
      let u_r = r_v * ca - r_mid;
      let u_y = local_pos.y * g.half_ext.y;
      let u_t = r_v * sa;
      p_local = e_r0 * u_r + vec3<f32>(0.0, u_y, 0.0) + e_t0 * u_t;
      if (abs(local_n.y) > 0.5) {
        n_local = vec3<f32>(0.0, local_n.y, 0.0);
      } else if (abs(local_n.x) > 0.5) {
        n_local = (e_r0 * ca + e_t0 * sa) * local_n.x;
      } else {
        n_local = (-e_r0 * sa + e_t0 * ca) * local_n.z;
      }
    } else {
      // Crisp oriented machined box/plate (shape_kind == 0) or vertical fuel assembly column (shape_kind == 2)
      let h_ext = max(vec3<f32>(0.005), g.half_ext.xyz);
      let o_len = length(g.orient.xyz);
      let e_x = select(vec3<f32>(1.0, 0.0, 0.0), g.orient.xyz / max(1.0e-5, o_len), o_len > 0.2);
      let up_ref = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(e_x.y) > 0.95);
      let e_z = normalize(cross(e_x, up_ref));
      let e_y = cross(e_z, e_x);
      let s_pos = local_pos * h_ext;
      p_local = e_x * s_pos.x + e_y * s_pos.y + e_z * s_pos.z;
      let n_s = normalize(local_n / h_ext);
      n_local = normalize(e_x * n_s.x + e_y * n_s.y + e_z * n_s.z);
    }
  }

  let wp = p.pos_m.xyz + (R * (p_local * solid_scale));
  let wn = normalize(R * n_local);
  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.mat_flags = vec2<u32>(min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u), mt.flags);
  out.mstate = vec4<f32>(p.c2_t.w, melt_f, dmg, p.f1_ep.w);
  return out;
}

fn mpm_stress_colormap(u_in: f32) -> vec3<f32> {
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
fn fs_mpm_solid(in: MpmVsOut, @builtin(front_facing) is_front: bool) -> @location(0) vec4<f32> {
  if ((in.mat_flags.y & 16u) != 0u) {
    let cut_mode = u32(round(ru.cutaway.x));
    if (cut_mode == 1u) {
      let ang = atan2(in.world_pos.z - ru.extra.y, in.world_pos.x - ru.extra.x);
      let ang_pos = select(ang + 6.2831853, ang, ang >= 0.0);
      if (ang_pos > ru.cutaway.y) { discard; }
    } else if (cut_mode == 2u) {
      if (in.world_pos.z > ru.cutaway.y) { discard; }
    }
  }

  let mat = materials[in.mat_flags.x];
  let n_raw = normalize(in.world_n);
  let n = select(-n_raw, n_raw, is_front);
  let v = normalize(ru.cam_pos.xyz - in.world_pos);
  let li = ru.cutaway.w;
  let melt_f = in.mstate.y;
  let dmg = in.mstate.z;

  var albedo = mat.pbr0.xyz;
  var f0 = mat.pbr1.xyz;
  var metallic = mat.pbr0.w;
  var roughness = clamp(mat.pbr1.w, 0.08, 0.92);

  if (ru.cutaway.z > 0.5) {
    let heat_or_dmg = max(max(dmg, clamp(in.mstate.w * 4.5, 0.0, 1.1)), melt_f * 1.15);
    albedo = mix(albedo, mpm_stress_colormap(heat_or_dmg), 0.85);
    f0 = mix(f0, vec3<f32>(0.04), 0.85);
    metallic = 0.25;
    roughness = 0.35;
  } else {
    if (dmg > 0.05) {
      albedo *= mix(1.0, 0.54, dmg);
      roughness = clamp(roughness + dmg * 0.44, 0.12, 0.96);
    }
    if (melt_f > 0.02) {
      roughness = mix(roughness, 0.12, melt_f);
    }
  }

  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  var col = ulg_pbr_direct(n, v, l1, albedo, f0, metallic, roughness, vec3<f32>(2.55, 2.48, 2.36) * li)
          + ulg_pbr_direct(n, v, l2, albedo, f0, metallic, roughness, vec3<f32>(0.92, 1.04, 1.24) * li)
          + ulg_pbr_direct(n, v, l3, albedo, f0, metallic, roughness, vec3<f32>(0.65, 0.72, 0.86) * li)
          + ulg_pbr_env_hemi(n, v, albedo, f0, metallic, roughness, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);

  col += ulg_planck_emission_lin(in.mstate.x);
  if (ru.em_sensor.z > 0.5) {
    let t_mpm = max(2.7, in.mstate.x);
    let uv_m = smoothstep(2600.0, 9000.0, t_mpm) * 1.1;
    let xr_m = smoothstep(9000.0, 26000.0, t_mpm) * 1.3;
    let gam_m = select(0.0, 0.25 + smoothstep(500.0, 3500.0, t_mpm) * 0.85, (mat.nuc.y + mat.nuc.w) > 1.0e-30);
    col = em_sensor_map_rgb(col, t_mpm, uv_m, xr_m, 0.0, gam_m);
  }
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
}
`;

// ---- Shader 2c: Continuous Depth-Writing GPU 3D Raycasted Molten-Phase Smooth Isosurface (2 storage buffers!) ----
// Raymarches world.mpmMeltFieldBuf (48x48x48 scalar phi, phi*T, dominant mat_id, cutaway weight),
// bisects exact phi == 0.38, evaluates analytical central-difference normals, shades with Gate 1-2
// Cook-Torrance GGX PBR + Planck incandescence, and writes exact @builtin(frag_depth)!
export const UNIFIED_MELT_ISO_RENDER_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_RU_EM_SENSOR_WGSL}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>,
  aspect_pad: vec4<f32>,
  em_sensor: vec4<f32>,
};

struct MeltGridUniform {
  dims: vec4<u32>,  // x=nx, y=ny, z=nz, w=voxel_count
  bmin: vec4<f32>,  // xyz=domain_min, w=iso_level (0.38)
  bmax: vec4<f32>,  // xyz=domain_max, w=0
  step: vec4<f32>,  // xyz=dx,dy,dz, w=0
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<uniform> mgrid: MeltGridUniform;
@group(0) @binding(2) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(3) var<storage, read> melt_field: array<u32>;

struct MeltVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

struct MeltFragOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@vertex
fn vs_melt_iso(@builtin(vertex_index) vid: u32) -> MeltVsOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: MeltVsOut;
  out.ndc = pts[vid];
  out.clip_pos = vec4<f32>(pts[vid], 0.0, 1.0);
  return out;
}

fn melt_vidx(ix: u32, iy: u32, iz: u32) -> u32 {
  return ((iz * mgrid.dims.y + iy) * mgrid.dims.x + ix) * 4u;
}

fn melt_cut_clipped(p: vec3<f32>) -> bool {
  let cut_mode = u32(round(ru.cutaway.x));
  if (cut_mode == 1u) {
    let ang = atan2(p.z - ru.extra.y, p.x - ru.extra.x);
    let ang_pos = select(ang + 6.2831853, ang, ang >= 0.0);
    return ang_pos > ru.cutaway.y;
  } else if (cut_mode == 2u) {
    return p.z > ru.cutaway.y;
  }
  return false;
}

fn sample_melt_trilin(p: vec3<f32>) -> vec3<f32> {
  // Returns (phi_effective, phi_temp, phi_cut)
  let rel = (p - mgrid.bmin.xyz) / max(vec3<f32>(1.0e-4), mgrid.step.xyz) - vec3<f32>(0.5);
  let gx = clamp(rel.x, 0.0, f32(mgrid.dims.x - 1u));
  let gy = clamp(rel.y, 0.0, f32(mgrid.dims.y - 1u));
  let gz = clamp(rel.z, 0.0, f32(mgrid.dims.z - 1u));
  let x0 = u32(floor(gx)); let x1 = min(x0 + 1u, mgrid.dims.x - 1u); let fx = gx - f32(x0);
  let y0 = u32(floor(gy)); let y1 = min(y0 + 1u, mgrid.dims.y - 1u); let fy = gy - f32(y0);
  let z0 = u32(floor(gz)); let z1 = min(z0 + 1u, mgrid.dims.z - 1u); let fz = gz - f32(z0);

  let i000 = melt_vidx(x0, y0, z0); let i100 = melt_vidx(x1, y0, z0);
  let i010 = melt_vidx(x0, y1, z0); let i110 = melt_vidx(x1, y1, z0);
  let i001 = melt_vidx(x0, y0, z1); let i101 = melt_vidx(x1, y0, z1);
  let i011 = melt_vidx(x0, y1, z1); let i111 = melt_vidx(x1, y1, z1);

  let v000 = vec3<f32>(bitcast<f32>(melt_field[i000]), bitcast<f32>(melt_field[i000 + 1u]), bitcast<f32>(melt_field[i000 + 3u]));
  let v100 = vec3<f32>(bitcast<f32>(melt_field[i100]), bitcast<f32>(melt_field[i100 + 1u]), bitcast<f32>(melt_field[i100 + 3u]));
  let v010 = vec3<f32>(bitcast<f32>(melt_field[i010]), bitcast<f32>(melt_field[i010 + 1u]), bitcast<f32>(melt_field[i010 + 3u]));
  let v110 = vec3<f32>(bitcast<f32>(melt_field[i110]), bitcast<f32>(melt_field[i110 + 1u]), bitcast<f32>(melt_field[i110 + 3u]));
  let v001 = vec3<f32>(bitcast<f32>(melt_field[i001]), bitcast<f32>(melt_field[i001 + 1u]), bitcast<f32>(melt_field[i001 + 3u]));
  let v101 = vec3<f32>(bitcast<f32>(melt_field[i101]), bitcast<f32>(melt_field[i101 + 1u]), bitcast<f32>(melt_field[i101 + 3u]));
  let v011 = vec3<f32>(bitcast<f32>(melt_field[i011]), bitcast<f32>(melt_field[i011 + 1u]), bitcast<f32>(melt_field[i011 + 3u]));
  let v111 = vec3<f32>(bitcast<f32>(melt_field[i111]), bitcast<f32>(melt_field[i111 + 1u]), bitcast<f32>(melt_field[i111 + 3u]));

  var s = mix(
    mix(mix(v000, v100, fx), mix(v010, v110, fx), fy),
    mix(mix(v001, v101, fx), mix(v011, v111, fx), fy),
    fz
  );
  if (s.x > 1.0e-5 && (s.z / s.x) > 0.5 && melt_cut_clipped(p)) {
    s = vec3<f32>(0.0);
  }
  return s;
}

@fragment
fn fs_melt_iso(in: MeltVsOut) -> MeltFragOut {
  var out: MeltFragOut;
  let p_near4 = ru.inv_vp * vec4<f32>(in.ndc, 0.0, 1.0);
  let p_far4 = ru.inv_vp * vec4<f32>(in.ndc, 1.0, 1.0);
  let ro = ru.cam_pos.xyz;
  let rd = normalize((p_far4.xyz / p_far4.w) - (p_near4.xyz / p_near4.w));

  let inv_d = vec3<f32>(1.0) / select(rd, vec3<f32>(1.0e-6), abs(rd) < vec3<f32>(1.0e-6));
  let t0 = (mgrid.bmin.xyz - ro) * inv_d;
  let t1 = (mgrid.bmax.xyz - ro) * inv_d;
  let tmin_v = min(t0, t1);
  let tmax_v = max(t0, t1);
  let t_enter = max(0.05, max(tmin_v.x, max(tmin_v.y, tmin_v.z)));
  let t_exit = min(tmax_v.x, min(tmax_v.y, tmax_v.z));
  if (t_exit <= t_enter) { discard; }

  let iso = max(0.05, mgrid.bmin.w);
  let steps = 96u;
  let dt_ray = (t_exit - t_enter) / f32(steps);

  var hit = false;
  var t_lo = t_enter;
  var t_hi = t_enter;
  var prev_t = t_enter;

  for (var s = 0u; s <= steps; s = s + 1u) {
    let t_s = min(t_exit, t_enter + f32(s) * dt_ray);
    let p_s = ro + rd * t_s;
    let val = sample_melt_trilin(p_s);
    if (val.x >= iso) {
      t_lo = prev_t;
      t_hi = t_s;
      hit = true;
      break;
    }
    prev_t = t_s;
  }
  if (!hit) { discard; }

  // 4-step bisection locking tightly onto phi == iso
  for (var b = 0u; b < 4u; b = b + 1u) {
    let tm = 0.5 * (t_lo + t_hi);
    let vm = sample_melt_trilin(ro + rd * tm);
    if (vm.x >= iso) { t_hi = tm; } else { t_lo = tm; }
  }
  let t_hit = 0.5 * (t_lo + t_hi);
  let p_hit = ro + rd * t_hit;
  // Evaluate temperature & material strictly at t_hi (bisection-guaranteed unclipped with phi >= iso!)
  // so cutaway faces never divide zeroed/clipped phi*T or fall back to empty boundary voxels.
  let p_in = ro + rd * t_hi;
  let s_in = sample_melt_trilin(p_in);
  let t_k = clamp(s_in.y / max(1.0e-5, s_in.x), 300.0, 9000.0);

  // Smooth analytical central-difference surface normal from scalar field phi
  let eps = mgrid.step.xyz * 0.65;
  let gx_p = sample_melt_trilin(p_hit + vec3<f32>(eps.x, 0.0, 0.0)).x - sample_melt_trilin(p_hit - vec3<f32>(eps.x, 0.0, 0.0)).x;
  let gy_p = sample_melt_trilin(p_hit + vec3<f32>(0.0, eps.y, 0.0)).x - sample_melt_trilin(p_hit - vec3<f32>(0.0, eps.y, 0.0)).x;
  let gz_p = sample_melt_trilin(p_hit + vec3<f32>(0.0, 0.0, eps.z)).x - sample_melt_trilin(p_hit - vec3<f32>(0.0, 0.0, eps.z)).x;
  let grad = vec3<f32>(gx_p, gy_p, gz_p);
  let g_len = length(grad);
  var n = select(-rd, -grad / max(1.0e-6, g_len), g_len > 1.0e-4);
  if (dot(n, -rd) < 0.0) { n = -n; }

  // Dominant Gate 1-2 material row at p_in (falling back to 8-corner trilinear max if nearest voxel is empty!)
  let rel_n = (p_in - mgrid.bmin.xyz) / max(vec3<f32>(1.0e-4), mgrid.step.xyz) - vec3<f32>(0.5);
  let ix = u32(clamp(i32(round(rel_n.x)), 0, i32(mgrid.dims.x) - 1));
  let iy = u32(clamp(i32(round(rel_n.y)), 0, i32(mgrid.dims.y) - 1));
  let iz = u32(clamp(i32(round(rel_n.z)), 0, i32(mgrid.dims.z) - 1));
  var packed_m = melt_field[melt_vidx(ix, iy, iz) + 2u];
  if (packed_m == 0u) {
    let cx0 = u32(clamp(i32(floor(rel_n.x)), 0, i32(mgrid.dims.x) - 1));
    let cy0 = u32(clamp(i32(floor(rel_n.y)), 0, i32(mgrid.dims.y) - 1));
    let cz0 = u32(clamp(i32(floor(rel_n.z)), 0, i32(mgrid.dims.z) - 1));
    let cx1 = min(cx0 + 1u, mgrid.dims.x - 1u);
    let cy1 = min(cy0 + 1u, mgrid.dims.y - 1u);
    let cz1 = min(cz0 + 1u, mgrid.dims.z - 1u);
    packed_m = max(
      max(
        max(melt_field[melt_vidx(cx0, cy0, cz0) + 2u], melt_field[melt_vidx(cx1, cy0, cz0) + 2u]),
        max(melt_field[melt_vidx(cx0, cy1, cz0) + 2u], melt_field[melt_vidx(cx1, cy1, cz0) + 2u])
      ),
      max(
        max(melt_field[melt_vidx(cx0, cy0, cz1) + 2u], melt_field[melt_vidx(cx1, cy0, cz1) + 2u]),
        max(melt_field[melt_vidx(cx0, cy1, cz1) + 2u], melt_field[melt_vidx(cx1, cy1, cz1) + 2u])
      )
    );
  }
  let mat_id = min(packed_m & 0xffu, max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];

  let v = -rd;
  let li = ru.cutaway.w;
  var albedo = mat.pbr0.xyz;
  var f0 = mat.pbr1.xyz;
  var metallic = mat.pbr0.w;
  var roughness = 0.09; // Smooth liquid specular surface preserving Gate 1-2 metallicity & Fresnel!

  if (ru.cutaway.z > 0.5) {
    albedo = vec3<f32>(0.96, 0.18, 0.08);
    f0 = vec3<f32>(0.04);
    metallic = 0.25;
    roughness = 0.25;
  }

  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  var col = ulg_pbr_direct(n, v, l1, albedo, f0, metallic, roughness, vec3<f32>(2.55, 2.48, 2.36) * li)
          + ulg_pbr_direct(n, v, l2, albedo, f0, metallic, roughness, vec3<f32>(0.92, 1.04, 1.24) * li)
          + ulg_pbr_direct(n, v, l3, albedo, f0, metallic, roughness, vec3<f32>(0.65, 0.72, 0.86) * li)
          + ulg_pbr_env_hemi(n, v, albedo, f0, metallic, roughness, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);

  // Spectral Kirchhoff's Law with Hagen-Rubens molten-metal resistivity rise above T_melt:
  // Liquid metals lose solid-lattice Drude conductivity (~3-4x higher resistivity), raising red/IR emissivity
  // so 2,600 K molten Cu/Al/Ti glow vivid incandescent orange-gold/white instead of inverted lime-green!
  let ndv = clamp(dot(n, v), 0.0, 1.0);
  let f0_liq_em = mix(f0, vec3<f32>(0.42), 0.58);
  let f_graz = f0_liq_em + (vec3<f32>(1.0) - f0_liq_em) * pow(max(0.0, 1.0 - ndv), 5.0);
  let kirchhoff_eps = clamp(vec3<f32>(1.0) - f_graz, vec3<f32>(0.15), vec3<f32>(1.0));
  let em_raw = ulg_planck_emission_lin(t_k);
  let em_luma = max(1.0e-4, dot(em_raw, vec3<f32>(0.2126, 0.7152, 0.0722)));
  let em_tone = em_raw * (2.6 / (2.6 + em_luma)) * kirchhoff_eps;
  col += em_tone;
  if (ru.em_sensor.z > 0.5) {
    let uv_m = smoothstep(2600.0, 9000.0, t_k) * 1.1;
    let xr_m = smoothstep(9000.0, 26000.0, t_k) * 1.3;
    let gam_m = select(0.0, 0.35 + smoothstep(600.0, 4000.0, t_k) * 0.95, (mat.nuc.y + mat.nuc.w) > 1.0e-30);
    col = em_sensor_map_rgb(col, t_k, uv_m, xr_m, 0.0, gam_m);
  }
  let clip_h = ru.vp * vec4<f32>(p_hit, 1.0);
  out.color = vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  out.depth = clamp(clip_h.z / max(1.0e-5, clip_h.w), 0.0, 0.999999);
  return out;
}
`;

// ---- Shader 2d: Continuous Analytical Ray-Casted Velocity-Aligned Molten Liquid Droplets ----
// Renders active molten MPM droplets (`melt_f >= 0.35`, non-vapor) at exact continuous 32-bit float
// world coordinates via analytical ray-ellipsoid intersection, exact analytical normal, exact
// `@builtin(frag_depth)`, and identical Gate 1-2 Cook-Torrance GGX PBR + Hagen-Rubens Kirchhoff
// Planck incandescence — ZERO voxel quantization, ZERO strobing, ZERO 3m egg bloat across unbounded flight!
export const UNIFIED_MPM_MELT_DROPLET_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${UNIFIED_MAT_ROW_WGSL}
${UNIFIED_MPM_ABI_WGSL}
${UNIFIED_RU_EM_SENSOR_WGSL}

struct RenderUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  cam_pos: vec4<f32>,
  cutaway: vec4<f32>,
  env0: vec4<f32>,
  env1: vec4<f32>,
  env2: vec4<f32>,
  extra: vec4<f32>,
  aspect_pad: vec4<f32>,
  em_sensor: vec4<f32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> materials: array<UnifiedMatRow>;
@group(0) @binding(2) var<storage, read> particles: array<UnifiedMpmParticle>;
@group(0) @binding(3) var<storage, read> mpm_meta: array<UnifiedMpmMeta>;
@group(0) @binding(4) var<storage, read> mpm_geom: array<UnifiedMpmCellGeom>;

struct DropVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) @interpolate(flat) center_t: vec4<f32>,
  @location(2) @interpolate(flat) inv_ax0: vec4<f32>,
  @location(3) @interpolate(flat) inv_ax1: vec4<f32>,
  @location(4) @interpolate(flat) inv_ax2: vec4<f32>,
};

struct DropFragOut {
  @location(0) color: vec4<f32>,
  @builtin(frag_depth) depth: f32,
};

@vertex
fn vs_mpm_melt_droplet(
  @location(0) local_pos: vec3<f32>,
  @location(1) local_n: vec3<f32>,
  @builtin(instance_index) inst: u32
) -> DropVsOut {
  var out: DropVsOut;
  let _unused_n = local_n.x;
  let _unused_g = mpm_geom[min(inst, max(1u, arrayLength(&mpm_geom)) - 1u)].half_ext.x;
  if (inst >= arrayLength(&particles)) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    return out;
  }
  let p = particles[inst];
  let mt = mpm_meta[inst];
  let melt_f = p.c0_mf.w;
  if (p.pos_m.w <= 0.0 || melt_f < 0.35 || melt_f > 1.5 || (mt.flags & 32u) != 0u) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    return out;
  }

  let r_base = clamp(max(0.018, p.f2_r.w * 0.92), 0.018, 0.075);
  let vel = p.vel_v0.xyz;
  let spd = length(vel);
  var e0 = vec3<f32>(1.0, 0.0, 0.0);
  var e1 = vec3<f32>(0.0, 1.0, 0.0);
  var e2 = vec3<f32>(0.0, 0.0, 1.0);
  var rx = r_base;
  var ry = r_base;
  var rz = r_base;

  if (spd > 0.80) {
    e0 = vel / spd;
    let up_r = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(e0.y) > 0.92);
    e2 = normalize(cross(e0, up_r));
    e1 = cross(e2, e0);
    // Volume-preserving aerodynamic liquid elongation along real MPM velocity vector
    let stretch = clamp(1.0 + (spd - 0.80) * 0.035, 1.0, 2.0);
    let r_t = r_base / sqrt(stretch);
    rx = r_base * stretch;
    ry = r_t;
    rz = r_t;
  } else if (p.pos_m.y < r_base * 2.2) {
    // Sessile molten liquid droplet flattening on floor under surface tension & gravity
    ry = r_base * 0.62;
    let r_h = r_base / sqrt(0.62);
    rx = r_h;
    rz = r_h;
  }

  let pad = 1.06;
  let wp = p.pos_m.xyz + e0 * (local_pos.x * rx * pad) + e1 * (local_pos.y * ry * pad) + e2 * (local_pos.z * rz * pad);
  let mat_id = min(mt.mat_id, max(1u, arrayLength(&materials)) - 1u);
  out.clip_pos = ru.vp * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.center_t = vec4<f32>(p.pos_m.xyz, max(300.0, p.c2_t.w));
  out.inv_ax0 = vec4<f32>(e0 / max(1.0e-4, rx), f32(mat_id));
  out.inv_ax1 = vec4<f32>(e1 / max(1.0e-4, ry), _unused_n * 0.0 + _unused_g * 0.0);
  out.inv_ax2 = vec4<f32>(e2 / max(1.0e-4, rz), 0.0);
  return out;
}

@fragment
fn fs_mpm_melt_droplet(in: DropVsOut) -> DropFragOut {
  var out: DropFragOut;
  let ro = ru.cam_pos.xyz;
  let rd = normalize(in.world_pos - ro);
  let rel = ro - in.center_t.xyz;
  let o_s = vec3<f32>(dot(rel, in.inv_ax0.xyz), dot(rel, in.inv_ax1.xyz), dot(rel, in.inv_ax2.xyz));
  let d_s = vec3<f32>(dot(rd, in.inv_ax0.xyz), dot(rd, in.inv_ax1.xyz), dot(rd, in.inv_ax2.xyz));
  let a = dot(d_s, d_s);
  let b = dot(o_s, d_s);
  let c = dot(o_s, o_s) - 1.0;
  let disc = b * b - a * c;
  if (disc < 0.0) { discard; }
  let sq = sqrt(disc);
  var t_hit = (-b - sq) / max(1.0e-8, a);
  if (t_hit < 0.02) {
    t_hit = (-b + sq) / max(1.0e-8, a);
    if (t_hit < 0.02) { discard; }
  }
  let p_hit = ro + rd * t_hit;
  let n_s = o_s + d_s * t_hit;
  var n = normalize(in.inv_ax0.xyz * n_s.x + in.inv_ax1.xyz * n_s.y + in.inv_ax2.xyz * n_s.z);
  if (dot(n, -rd) < 0.0) { n = -n; }

  let mat_id = min(u32(round(max(0.0, in.inv_ax0.w))), max(1u, arrayLength(&materials)) - 1u);
  let mat = materials[mat_id];
  let v = -rd;
  let li = ru.cutaway.w;
  var albedo = mat.pbr0.xyz;
  var f0 = mat.pbr1.xyz;
  var metallic = mat.pbr0.w;
  var roughness = 0.09;
  if (ru.cutaway.z > 0.5) {
    albedo = vec3<f32>(0.96, 0.18, 0.08);
    f0 = vec3<f32>(0.04);
    metallic = 0.25;
    roughness = 0.25;
  }

  let l1 = normalize(vec3<f32>(0.55, 0.82, 0.48));
  let l2 = normalize(vec3<f32>(-0.68, 0.42, -0.55));
  let l3 = normalize(vec3<f32>(0.18, 0.32, -0.92));
  var col = ulg_pbr_direct(n, v, l1, albedo, f0, metallic, roughness, vec3<f32>(2.55, 2.48, 2.36) * li)
          + ulg_pbr_direct(n, v, l2, albedo, f0, metallic, roughness, vec3<f32>(0.92, 1.04, 1.24) * li)
          + ulg_pbr_direct(n, v, l3, albedo, f0, metallic, roughness, vec3<f32>(0.65, 0.72, 0.86) * li)
          + ulg_pbr_env_hemi(n, v, albedo, f0, metallic, roughness, ru.env0.xyz * li, ru.env1.xyz * li, ru.env2.xyz * li);

  let ndv = clamp(dot(n, v), 0.0, 1.0);
  let f0_liq_em = mix(f0, vec3<f32>(0.42), 0.58);
  let f_graz = f0_liq_em + (vec3<f32>(1.0) - f0_liq_em) * pow(max(0.0, 1.0 - ndv), 5.0);
  let kirchhoff_eps = clamp(vec3<f32>(1.0) - f_graz, vec3<f32>(0.15), vec3<f32>(1.0));
  let em_raw = ulg_planck_emission_lin(in.center_t.w);
  let em_luma = max(1.0e-4, dot(em_raw, vec3<f32>(0.2126, 0.7152, 0.0722)));
  col += em_raw * (2.6 / (2.6 + em_luma)) * kirchhoff_eps;
  if (ru.em_sensor.z > 0.5) {
    let t_d = max(2.7, in.center_t.w);
    let uv_m = smoothstep(2600.0, 9000.0, t_d) * 1.1;
    let xr_m = smoothstep(9000.0, 26000.0, t_d) * 1.3;
    let gam_m = select(0.0, 0.35 + smoothstep(600.0, 4000.0, t_d) * 0.95, (mat.nuc.y + mat.nuc.w) > 1.0e-30);
    col = em_sensor_map_rgb(col, t_d, uv_m, xr_m, 0.0, gam_m);
  }

  let clip_h = ru.vp * vec4<f32>(p_hit, 1.0);
  out.color = vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col)), 1.0);
  out.depth = clamp(clip_h.z / max(1.0e-5, clip_h.w), 0.0, 0.999999);
  return out;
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

    var sample_c_sigma = vec3<f32>(0.0);
    var sample_tau = 0.0;

    if ((vol_mode == 1u || vol_mode == 3u) && has_f) {
      let o000 = max(fluid_cells[i000].prim.w, clamp(fluid_cells[i000].aux.x, 0.0, 1.0));
      let o100 = max(fluid_cells[i100].prim.w, clamp(fluid_cells[i100].aux.x, 0.0, 1.0));
      let o010 = max(fluid_cells[i010].prim.w, clamp(fluid_cells[i010].aux.x, 0.0, 1.0));
      let o110 = max(fluid_cells[i110].prim.w, clamp(fluid_cells[i110].aux.x, 0.0, 1.0));
      let o001 = max(fluid_cells[i001].prim.w, clamp(fluid_cells[i001].aux.x, 0.0, 1.0));
      let o101 = max(fluid_cells[i101].prim.w, clamp(fluid_cells[i101].aux.x, 0.0, 1.0));
      let o011 = max(fluid_cells[i011].prim.w, clamp(fluid_cells[i011].aux.x, 0.0, 1.0));
      let o111 = max(fluid_cells[i111].prim.w, clamp(fluid_cells[i111].aux.x, 0.0, 1.0));
      let c00 = mix(vec4<f32>(fluid_cells[i000].cons0.x, fluid_cells[i000].prim.y, fluid_cells[i000].prim.z, o000),
                    vec4<f32>(fluid_cells[i100].cons0.x, fluid_cells[i100].prim.y, fluid_cells[i100].prim.z, o100), fx);
      let c10 = mix(vec4<f32>(fluid_cells[i010].cons0.x, fluid_cells[i010].prim.y, fluid_cells[i010].prim.z, o010),
                    vec4<f32>(fluid_cells[i110].cons0.x, fluid_cells[i110].prim.y, fluid_cells[i110].prim.z, o110), fx);
      let c01 = mix(vec4<f32>(fluid_cells[i001].cons0.x, fluid_cells[i001].prim.y, fluid_cells[i001].prim.z, o001),
                    vec4<f32>(fluid_cells[i101].cons0.x, fluid_cells[i101].prim.y, fluid_cells[i101].prim.z, o101), fx);
      let c11 = mix(vec4<f32>(fluid_cells[i011].cons0.x, fluid_cells[i011].prim.y, fluid_cells[i011].prim.z, o011),
                    vec4<f32>(fluid_cells[i111].cons0.x, fluid_cells[i111].prim.y, fluid_cells[i111].prim.z, o111), fx);
      let fc_s = mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
      let rho = fc_s.x;
      let T = fc_s.y;
      let ph = fc_s.z;
      let open_w = smoothstep(0.15, 0.85, fc_s.w);
      if (eos_mode == 0u) {
        // Exact ABI parity with eval_cell_eos: in nuclear worlds (has_n, Baker-Just rxn_mode=2), solid ZrO2 (cons1.y)
        // is tracked out-of-band (already subtracted from cons0.x), whereas in combustion worlds (!has_n, rxn_mode=1)
        // solid coal (cons1.y) is part of total cons0.x!
        let c_y_w = select(1.0, 0.0, has_n);
        let nc00 = mix(fluid_cells[i000].cons1.y * c_y_w + fluid_cells[i000].cons1.z + fluid_cells[i000].cons1.w,
                       fluid_cells[i100].cons1.y * c_y_w + fluid_cells[i100].cons1.z + fluid_cells[i100].cons1.w, fx);
        let nc10 = mix(fluid_cells[i010].cons1.y * c_y_w + fluid_cells[i010].cons1.z + fluid_cells[i010].cons1.w,
                       fluid_cells[i110].cons1.y * c_y_w + fluid_cells[i110].cons1.z + fluid_cells[i110].cons1.w, fx);
        let nc01 = mix(fluid_cells[i001].cons1.y * c_y_w + fluid_cells[i001].cons1.z + fluid_cells[i001].cons1.w,
                       fluid_cells[i101].cons1.y * c_y_w + fluid_cells[i101].cons1.z + fluid_cells[i101].cons1.w, fx);
        let nc11 = mix(fluid_cells[i011].cons1.y * c_y_w + fluid_cells[i011].cons1.z + fluid_cells[i011].cons1.w,
                       fluid_cells[i111].cons1.y * c_y_w + fluid_cells[i111].cons1.z + fluid_cells[i111].cons1.w, fx);
        let rho_non_h2o = mix(mix(nc00, nc10, fy), mix(nc01, nc11, fy), fz);
        let rho_h2o_s = max(0.0, rho - rho_non_h2o);
        let liq_w = clamp((rho_h2o_s - 40.0) / 650.0, 0.0, 1.0) * (1.0 - ph) * open_w;
        // Physical Beer-Lambert / Mie optical-depth saturation: dry air (rho_h2o_s == 0) stays 100% transparent,
        // while 1 atm escaping steam (~0.6 kg/m^3) scatters visibly and 70-bar core steam saturates smoothly to 1.0.
        let vap_w = clamp(ph * (1.0 - exp(-rho_h2o_s * 1.85)), 0.0, 1.0) * open_w;
        let flame_w = select(vec3<f32>(0.0), ulg_planck_emission_lin(T) * open_w, T > 850.0);
        let flame_mag = length(flame_w);
        // Scale deep-core nuclear coolant opacity by physical world has_n (invariant to toggling neutron overlay!)
        let liq_a = select(0.56, 0.22, has_n);
        let vap_a = select(0.46, 0.34, has_n);
        let tau_liq = liq_w * liq_a * gain * dt_ray;
        let tau_vap = vap_w * vap_a * gain * dt_ray;
        let tau_flm = flame_mag * 0.16 * gain * dt_ray;
        // Radiative transfer source function S = j / sigma: pure albedo weighted by optical depth (zero dark fringe!)
        sample_c_sigma += vec3<f32>(0.06, 0.48, 0.90) * tau_liq + vec3<f32>(0.94, 0.97, 1.0) * tau_vap;
        if (flame_mag > 1e-4) {
          sample_c_sigma += (flame_w / flame_mag) * 1.45 * tau_flm;
        }
        sample_tau += tau_liq + tau_vap + tau_flm;
      } else if (eos_mode == 2u) {
        // Continuous FLiBe salt volume fraction (zero 1250 kg/m^3 visual cutoff — half-filled dump-tank cells remain visible!)
        let ar00 = mix(fluid_cells[i000].cons1.z, fluid_cells[i100].cons1.z, fx);
        let ar10 = mix(fluid_cells[i010].cons1.z, fluid_cells[i110].cons1.z, fx);
        let ar01 = mix(fluid_cells[i001].cons1.z, fluid_cells[i101].cons1.z, fx);
        let ar11 = mix(fluid_cells[i011].cons1.z, fluid_cells[i111].cons1.z, fx);
        let rho_ar_s = mix(mix(ar00, ar10, fy), mix(ar01, ar11, fy), fz);
        let salt_w = clamp(max(0.0, rho - rho_ar_s) / 1964.0, 0.0, 1.0) * open_w;
        let c_salt = mix(vec3<f32>(0.38, 0.72, 0.92), vec3<f32>(0.98, 0.56, 0.14), ph) + ulg_planck_emission_lin(T) * 0.45;
        let tau_salt = salt_w * 0.095 * gain * dt_ray;
        sample_c_sigma += c_salt * tau_salt;
        sample_tau += tau_salt;
      } else {
        let flame = ulg_planck_emission_lin(T);
        let f_mag = length(flame);
        let tau_f = f_mag * 0.14 * gain * dt_ray;
        if (f_mag > 1e-4) {
          sample_c_sigma += (flame / f_mag) * 1.45 * tau_f;
          sample_tau += tau_f;
        }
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
        let tau_p = dens * 0.11 * gain * dt_ray;
        sample_c_sigma += q_col * (1.2 + hot * 2.2) * tau_p;
        sample_tau += tau_p;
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
        let tau_n = flux_norm * 0.075 * gain * dt_ray;
        sample_c_sigma += vec3<f32>(0.10, 0.56, 1.0) * 1.45 * tau_n;
        sample_tau += tau_n;
      }
    }

    if (sample_tau > 1e-6) {
      // Exact Beer-Lambert exponential transmittance (preserves deep volume features without premature saturation!)
      let seg_rgb = sample_c_sigma / sample_tau;
      let seg_a = 1.0 - exp(-sample_tau);
      let w_a = (1.0 - accum_a) * seg_a;
      accum_rgb += seg_rgb * w_a;
      accum_a += w_a;
    }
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
  aspect_pad: vec4<f32>, // x = viewport aspect (w/h)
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
  let is_b2 = (pid & 1u) == 1u;
  // 6 distinct counter-rotating macro-bunch trains (60 deg spacing) so motion & head-on IP crossings read clearly!
  let bunch_phase = f32((pid / 2u) % 6u) * 1.04719755;
  let theta = (pt.long6d.z / 26658.883) * 6.2831853 + bunch_phase;
  // Map exact millimeter 6D coordinates (x, y) into visible beam-pipe cross-section (+ slight radial separation of Beam 1/2)
  let b_sep = select(-0.075, 0.075, is_b2);
  let r = r_vis + b_sep + clamp(pt.pos6d.x * 22.0, -0.35, 0.35);
  let y = clamp(pt.pos6d.z * 22.0, -0.35, 0.35);
  // Real Larmor synchrotron glow: blazing gold-white for LEP GeV/turn radiation, cyan/magenta counter-rotating for LHC protons!
  let rad_g = clamp(log(1.0 + pt.stats.z * 1e-6) * 0.14, 0.0, 1.0);
  // Live IP crossing flash at Point 1 (ATLAS) & Point 5 (CMS), strictly gated on BOTH counter-rotating beam partners alive!
  let opp_idx = min(pid ^ 1u, max(1u, arrayLength(&beam)) - 1u);
  let both_alive = select(0.0, 1.0, beam[opp_idx].long6d.w > 0.5 && pt.stats.x >= 0.5);
  let ip_flash = smoothstep(0.95, 0.999, abs(cos(theta))) * both_alive;
  // Tangential bunch elongation along live beam direction (clockwise Beam 1 vs counter-clockwise Beam 2)
  let dir_sgn = select(1.0, -1.0, is_b2);
  let tang = vec3<f32>(-sin(theta) * dir_sgn, 0.0, cos(theta) * dir_sgn);
  let q = quad_offset(corner);
  let streak_m = (0.24 + 0.22 * rad_g) * q.x;
  let wp = vec3<f32>(r * cos(theta), y, r * sin(theta)) + tang * streak_m;
  let clip = ru.vp * vec4<f32>(wp, 1.0);
  let px_sz = (0.020 + 0.018 * ip_flash + 0.012 * rad_g) * clip.w;
  out.clip_pos = vec4<f32>(clip.x + q.x * px_sz, clip.y + q.y * px_sz, clip.z, clip.w);
  out.quad_uv = q;
  let beam_base = select(vec3<f32>(0.18, 0.92, 1.0), vec3<f32>(1.0, 0.34, 0.88), is_b2);
  let synch_col = mix(beam_base, vec3<f32>(1.0, 0.84, 0.22), rad_g);
  out.color = vec4<f32>(mix(synch_col, vec3<f32>(1.0, 0.99, 0.92), ip_flash * 0.88), 0.98);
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
  if (tr.vel_k.z >= 3.0) {
    // Live GPU Collider Secondaries: [3,4)=Synchrotron Fan, [4,5)=IP Showers/QGP, [5,5.5)=He-II Quench Vapor, [5.5,6)=W Spall
    let mode = tr.vel_k.z;
    let life = clamp(tr.pos_t.w, 0.0, 1.0);
    let vel = vec3<f32>(tr.vel_k.x, tr.vel_k.y, tr.vel_k.w);
    let v_len = length(vel);
    let v_dir = vel / max(1e-4, v_len);
    if (mode >= 5.0 && mode < 5.5) {
      // Buoyant superfluid He-II quench boil-off vapor cloud
      let aspect = max(0.35, ru.aspect_pad.x);
      let r_m = (0.16 + 0.32 * (1.0 - life));
      let dy_clip = r_m * 1.95;
      let dx_clip = dy_clip / aspect;
      out.clip_pos = vec4<f32>(clip.x + q.x * dx_clip, clip.y + q.y * dy_clip, clip.z, clip.w);
      out.quad_uv = q;
      let a_he = clamp((mode - 5.0) * 1.55 * life, 0.08, 0.72);
      out.color = vec4<f32>(0.78, 0.92, 1.0, a_he);
      return out;
    }
    var streak_m = 0.28;
    var px_s = 0.015;
    var rgb = vec3<f32>(1.0, 0.88, 0.35);
    if (mode < 4.0) {
      // Tangential Larmor/Sands synchrotron radiation photon fan
      let inten = clamp(mode - 3.0, 0.0, 1.0);
      streak_m = 0.44 + 0.32 * inten;
      px_s = 0.014 + 0.008 * inten;
      rgb = mix(vec3<f32>(1.0, 0.72, 0.14), vec3<f32>(1.0, 0.97, 0.82), inten * life);
    } else if (mode < 5.0) {
      // Live IP collision di-jet / QGP radial fireball tracks (smoothly colored by real CoM energy e_scale)
      let e_sc = clamp(mode - 4.0, 0.0, 1.0);
      streak_m = 0.24 + 0.22 * e_sc;
      px_s = 0.016 + 0.012 * e_sc;
      let jet_col = select(vec3<f32>(0.22, 0.92, 1.0), vec3<f32>(1.0, 0.38, 0.88), vel.y >= 0.0);
      let qgp_col = mix(vec3<f32>(1.0, 0.52, 0.10), vec3<f32>(1.0, 0.96, 0.68), life);
      rgb = mix(jet_col, qgp_col, smoothstep(0.55, 0.85, e_sc));
    } else {
      // Point-7 incandescent tungsten impact spall sparks
      let hot = clamp((mode - 5.5) * 2.0, 0.0, 1.0);
      streak_m = 0.22;
      px_s = 0.017;
      rgb = mix(vec3<f32>(1.0, 0.45, 0.12), vec3<f32>(1.0, 0.95, 0.72), hot * life);
    }
    let wp = tr.pos_t.xyz + v_dir * (streak_m * q.x);
    let c2 = ru.vp * vec4<f32>(wp, 1.0);
    let sz = px_s * c2.w;
    out.clip_pos = vec4<f32>(c2.x + q.x * sz, c2.y + q.y * sz, c2.z, c2.w);
    out.quad_uv = q;
    out.color = vec4<f32>(rgb, clamp(0.35 + 0.65 * life, 0.0, 0.98));
    return out;
  }
  if (tr.vel_k.z >= 2.0) {
    // Live buoyant steam / chimney exhaust puff (world-space meter radius tr.vel_k.w, aspect-correct circular billboard!)
    let aspect = max(0.35, ru.aspect_pad.x);
    let r_m = clamp(tr.vel_k.w, 0.05, 2.5);
    let dy_clip = r_m * 1.95;
    let dx_clip = dy_clip / aspect;
    out.clip_pos = vec4<f32>(clip.x + q.x * dx_clip, clip.y + q.y * dy_clip, clip.z, clip.w);
    out.quad_uv = q;
    let purity = clamp(tr.pos_t.w, 0.0, 1.0); // 1.0 = bright white steam, 0.0 = dark coal flue smoke
    let puff_a = clamp(tr.vel_k.z - 2.0, 0.0, 0.85);
    let puff_rgb = mix(vec3<f32>(0.34, 0.36, 0.39), vec3<f32>(0.94, 0.96, 0.99), purity);
    out.color = vec4<f32>(puff_rgb, puff_a);
    return out;
  }
  if (tr.vel_k.z >= 1.5 && tr.vel_k.z < 2.0) {
    // Live GPU Navier-Stokes advected convective fluid tracer (e.g. molten FLiBe thermal/Xe microbubble tracer)
    let px_f = 0.015 * clip.w;
    out.clip_pos = vec4<f32>(clip.x + q.x * px_f, clip.y + q.y * px_f, clip.z, clip.w);
    out.quad_uv = q;
    let tf = clamp((tr.pos_t.w - 720.0) / 360.0, 0.0, 1.0);
    let col_f = mix(vec3<f32>(0.42, 0.86, 1.0), vec3<f32>(1.0, 0.72, 0.22), tf);
    out.color = vec4<f32>(col_f, 0.88);
    return out;
  }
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

// Smooth 32-segment unit cylinder along Z (r=1, z in [-1, 1], pos+normal = 6 floats/vert)
function buildUnitCylinderZVertexData(segs = 32) {
  const out = [];
  for (let i = 0; i < segs; i += 1) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    out.push(c0, s0, -1, c0, s0, 0, c1, s1, -1, c1, s1, 0, c1, s1, 1, c1, s1, 0);
    out.push(c0, s0, -1, c0, s0, 0, c1, s1, 1, c1, s1, 0, c0, s0, 1, c0, s0, 0);
    out.push(0, 0, 1, 0, 0, 1, c0, s0, 1, 0, 0, 1, c1, s1, 1, 0, 0, 1);
    out.push(0, 0, -1, 0, 0, -1, c1, s1, -1, 0, 0, -1, c0, s0, -1, 0, 0, -1);
  }
  return new Float32Array(out);
}

// Smooth 32x14 unit torus ring around Z axis (ring in XY plane, major R=0.86, tube r=0.14)
function buildUnitTorusZVertexData(nU = 32, nV = 14, majorR = 0.86, tubeR = 0.14) {
  const out = [];
  const pt = (u, v) => {
    const cu = Math.cos(u), su = Math.sin(u);
    const cv = Math.cos(v), sv = Math.sin(v);
    const rr = majorR + tubeR * cv;
    return [rr * cu, rr * su, tubeR * sv, cv * cu, cv * su, sv];
  };
  for (let i = 0; i < nU; i += 1) {
    const u0 = (i / nU) * Math.PI * 2;
    const u1 = ((i + 1) / nU) * Math.PI * 2;
    for (let j = 0; j < nV; j += 1) {
      const v0 = (j / nV) * Math.PI * 2;
      const v1 = ((j + 1) / nV) * Math.PI * 2;
      const p00 = pt(u0, v0), p10 = pt(u1, v0), p11 = pt(u1, v1), p01 = pt(u0, v1);
      out.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01);
    }
  }
  return new Float32Array(out);
}

// Smooth 28-segment tapered frustum / flared bell along Z (r0=1.0 at z=-1, r1=0.62 at z=+1)
function buildUnitConeZVertexData(segs = 28, rBot = 1.0, rTop = 0.62) {
  const out = [];
  const slopeZ = (rBot - rTop) * 0.5;
  const nLen = Math.hypot(1.0, slopeZ);
  const nr = 1.0 / nLen, nz = slopeZ / nLen;
  for (let i = 0; i < segs; i += 1) {
    const a0 = (i / segs) * Math.PI * 2;
    const a1 = ((i + 1) / segs) * Math.PI * 2;
    const c0 = Math.cos(a0), s0 = Math.sin(a0);
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    out.push(
      rBot * c0, rBot * s0, -1, c0 * nr, s0 * nr, nz,
      rBot * c1, rBot * s1, -1, c1 * nr, s1 * nr, nz,
      rTop * c1, rTop * s1, 1, c1 * nr, s1 * nr, nz,
      rBot * c0, rBot * s0, -1, c0 * nr, s0 * nr, nz,
      rTop * c1, rTop * s1, 1, c1 * nr, s1 * nr, nz,
      rTop * c0, rTop * s0, 1, c0 * nr, s0 * nr, nz
    );
    out.push(0, 0, 1, 0, 0, 1, rTop * c0, rTop * s0, 1, 0, 0, 1, rTop * c1, rTop * s1, 1, 0, 0, 1);
    out.push(0, 0, -1, 0, 0, -1, rBot * c1, rBot * s1, -1, 0, 0, -1, rBot * c0, rBot * s0, -1, 0, 0, -1);
  }
  return new Float32Array(out);
}

// Smooth 24x14 unit sphere / dome (r=1)
function buildUnitSphereVertexData(nLon = 24, nLat = 14) {
  const out = [];
  const pt = (lon, lat) => {
    const cl = Math.cos(lat), sl = Math.sin(lat);
    const x = cl * Math.cos(lon), y = sl, z = cl * Math.sin(lon);
    return [x, y, z, x, y, z];
  };
  for (let j = 0; j < nLat; j += 1) {
    const lat0 = -Math.PI * 0.5 + (j / nLat) * Math.PI;
    const lat1 = -Math.PI * 0.5 + ((j + 1) / nLat) * Math.PI;
    for (let i = 0; i < nLon; i += 1) {
      const lon0 = (i / nLon) * Math.PI * 2;
      const lon1 = ((i + 1) / nLon) * Math.PI * 2;
      const p00 = pt(lon0, lat0), p10 = pt(lon1, lat0), p11 = pt(lon1, lat1), p01 = pt(lon0, lat1);
      // Outward-facing CCW winding so fs_rigid `select(-n_raw, n_raw, is_front)` receives exact outward PBR normals!
      out.push(...p00, ...p11, ...p10, ...p00, ...p01, ...p11);
    }
  }
  return new Float32Array(out);
}

// Authentic 14-spoke counterweighted railway driving wheel center along Z (outer rim + hub + 14 radial spokes + crescent balance weight + crankpin boss!)
function buildSpokedWheelZVertexData(nSpokes = 14) {
  const out = [];
  const pushBox = (cx, cy, cz, hx, hy, hz, rotZ = 0) => {
    const c = Math.cos(rotZ), s = Math.sin(rotZ);
    const xf = (x, y, z) => [cx + x * c - y * s, cy + x * s + y * c, cz + z];
    const xn = (nx, ny, nz) => [nx * c - ny * s, nx * s + ny * c, nz];
    const faces = [
      { n: [0, 0, 1], v: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },
      { n: [0, 0, -1], v: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] },
      { n: [1, 0, 0], v: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },
      { n: [-1, 0, 0], v: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] },
      { n: [0, 1, 0], v: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },
      { n: [0, -1, 0], v: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] }
    ];
    for (const f of faces) {
      const rn = xn(...f.n);
      for (const idx of [0, 1, 2, 0, 2, 3]) {
        out.push(...xf(...f.v[idx]), ...rn);
      }
    }
  };
  const pushRingBand = (rIn, rOut, hz, segs, aStart = 0, aEnd = Math.PI * 2) => {
    for (let i = 0; i < segs; i += 1) {
      const a0 = aStart + (i / segs) * (aEnd - aStart);
      const a1 = aStart + ((i + 1) / segs) * (aEnd - aStart);
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      // Front face (+hz) & Back face (-hz)
      out.push(
        rIn * c0, rIn * s0, hz, 0, 0, 1, rOut * c0, rOut * s0, hz, 0, 0, 1, rOut * c1, rOut * s1, hz, 0, 0, 1,
        rIn * c0, rIn * s0, hz, 0, 0, 1, rOut * c1, rOut * s1, hz, 0, 0, 1, rIn * c1, rIn * s1, hz, 0, 0, 1,
        rIn * c0, rIn * s0, -hz, 0, 0, -1, rOut * c1, rOut * s1, -hz, 0, 0, -1, rOut * c0, rOut * s0, -hz, 0, 0, -1,
        rIn * c0, rIn * s0, -hz, 0, 0, -1, rIn * c1, rIn * s1, -hz, 0, 0, -1, rOut * c1, rOut * s1, -hz, 0, 0, -1
      );
      // Outer rim & Inner rim
      out.push(
        rOut * c0, rOut * s0, -hz, c0, s0, 0, rOut * c1, rOut * s1, -hz, c1, s1, 0, rOut * c1, rOut * s1, hz, c1, s1, 0,
        rOut * c0, rOut * s0, -hz, c0, s0, 0, rOut * c1, rOut * s1, hz, c1, s1, 0, rOut * c0, rOut * s0, hz, c0, s0, 0,
        rIn * c0, rIn * s0, -hz, -c0, -s0, 0, rIn * c1, rIn * s1, hz, -c1, -s1, 0, rIn * c1, rIn * s1, -hz, -c1, -s1, 0,
        rIn * c0, rIn * s0, -hz, -c0, -s0, 0, rIn * c0, rIn * s0, hz, -c0, -s0, 0, rIn * c1, rIn * s1, hz, -c1, -s1, 0
      );
    }
  };
  // Outer wheel-center felloe ring (r = 0.80..0.90), central axle hub (r = 0.0..0.24), & crescent counterweight opposite crankpin!
  pushRingBand(0.79, 0.90, 0.85, 28);
  pushRingBand(0.02, 0.24, 1.0, 20);
  pushRingBand(0.56, 0.82, 0.72, 10, Math.PI * 0.65, Math.PI * 1.35);
  // Crankpin boss at +X (r = 0.38)
  pushBox(0.36, 0.0, 0.15, 0.16, 0.13, 0.95, 0);
  // 14 radial spokes connecting axle hub to felloe rim
  for (let i = 0; i < nSpokes; i += 1) {
    const ang = (i / nSpokes) * Math.PI * 2;
    const rMid = 0.51;
    pushBox(rMid * Math.cos(ang), rMid * Math.sin(ang), 0, 0.31, 0.038, 0.55, ang);
  }
  return new Float32Array(out);
}

/**
 * Create the canonical direct-buffer WebGPU PBR Renderer for ANY `SpatialWorld`.
 */
export function createUnifiedWorldRenderer(device, canvas, {
  maxRigidInstances = 512,
  existingContext = null,
  existingFormat = null
} = {}) {
  const context = existingContext || canvas.getContext('webgpu');
  const format = (existingContext && existingFormat)
    ? existingFormat
    : configureCompatibleWebGpuCanvas(context, device, { preferCopySrc: true }).format;

  const normMod = device.createShaderModule({ label: 'unified-shell-normals', code: UNIFIED_SHELL_NORMALS_WGSL });
  const shellMod = device.createShaderModule({ label: 'unified-shell-render', code: UNIFIED_SHELL_RENDER_WGSL });
  const rigidMod = device.createShaderModule({ label: 'unified-rigid-render', code: UNIFIED_RIGID_RENDER_WGSL });
  const mpmSolidMod = device.createShaderModule({ label: 'unified-mpm-solid-render', code: UNIFIED_MPM_SOLID_RENDER_WGSL });
  const meltIsoMod = device.createShaderModule({ label: 'unified-melt-iso-render', code: UNIFIED_MELT_ISO_RENDER_WGSL });
  const volMod = device.createShaderModule({ label: 'unified-vol-render', code: UNIFIED_VOLUME_RENDER_WGSL });
  const beamMod = device.createShaderModule({ label: 'unified-beam-render', code: UNIFIED_BEAM_RENDER_WGSL });

  const normParamsBuf = device.createBuffer({
    label: 'unified-shell-norm-params',
    size: 16,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const meltGridUniformBuf = device.createBuffer({
    label: 'unified-melt-grid-uniform',
    size: 64,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });

  // 6 tiny 256-byte uniform buffers for shape passes 0..5 (0=box, 1=cyl, 2=torus, 3=cone, 4=sphere, 5=spoked_wheel)
  const rigidPassCount = 6;
  const uniformPassBufs = Array.from({ length: rigidPassCount }, (_, k) => device.createBuffer({
    label: `unified-render-uniforms-p${k}`,
    size: 256,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  }));
  const uniformBuf = uniformPassBufs[0];

  const makeVertBuf = (label, data) => {
    const buf = device.createBuffer({
      label,
      size: data.byteLength,
      usage: GPU_BUFFER_USAGE.VERTEX | GPU_BUFFER_USAGE.COPY_DST
    });
    device.queue.writeBuffer(buf, 0, data);
    return { buf, count: data.length / 6 };
  };
  const rigidMeshes = [
    makeVertBuf('unified-rigid-box', buildUnitBoxVertexData()),
    makeVertBuf('unified-rigid-cyl', buildUnitCylinderZVertexData(32)),
    makeVertBuf('unified-rigid-torus', buildUnitTorusZVertexData(32, 14)),
    makeVertBuf('unified-rigid-cone', buildUnitConeZVertexData(28)),
    makeVertBuf('unified-rigid-sphere', buildUnitSphereVertexData(24, 14)),
    makeVertBuf('unified-rigid-wheel', buildSpokedWheelZVertexData(14))
  ];

  const rigidInstBuf = device.createBuffer({
    label: 'unified-rigid-instances',
    size: Math.max(64, maxRigidInstances * 64),
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });

  // Bind group layouts (all strictly <= 4 storage buffers — Apple Metal safe!)
  const normBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.COMPUTE, buffer: { type: 'storage' } }
    ]
  });
  const normPl = device.createPipelineLayout({ bindGroupLayouts: [normBgl] });
  const clearNormPipe = device.createComputePipeline({
    label: 'unified-shell-norm-clear',
    layout: normPl,
    compute: { module: normMod, entryPoint: 'clear_shell_normals' }
  });
  const accumNormPipe = device.createComputePipeline({
    label: 'unified-shell-norm-accum',
    layout: normPl,
    compute: { module: normMod, entryPoint: 'accum_shell_normals' }
  });

  const shellBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const rigidBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const mpmSolidBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const meltIsoBgl = device.createBindGroupLayout({
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } }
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

  const mpmSolidPipe = device.createRenderPipeline({
    label: 'unified-mpm-solid-pipe',
    layout: device.createPipelineLayout({ bindGroupLayouts: [mpmSolidBgl] }),
    vertex: {
      module: mpmSolidMod,
      entryPoint: 'vs_mpm_solid',
      buffers: [{
        arrayStride: 24,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x3' }
        ]
      }]
    },
    fragment: { module: mpmSolidMod, entryPoint: 'fs_mpm_solid', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil
  });

  const meltIsoPipe = device.createRenderPipeline({
    label: 'unified-melt-iso-pipe',
    layout: device.createPipelineLayout({ bindGroupLayouts: [meltIsoBgl] }),
    vertex: { module: meltIsoMod, entryPoint: 'vs_melt_iso' },
    fragment: { module: meltIsoMod, entryPoint: 'fs_melt_iso', targets: [{ format }] },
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
  const normCountsU32 = new Uint32Array(4);
  const meltGridAb = new ArrayBuffer(64);
  const meltGridU32 = new Uint32Array(meltGridAb);
  const meltGridF32 = new Float32Array(meltGridAb);
  const bgCache = new WeakMap();
  const ownedNormBufs = new Set();
  const normBufQueue = [];

  function getWorldBindGroups(world, dView, dGen) {
    let entry = bgCache.get(world);
    if (entry) {
      // Promote active world to MRU tail so active worlds are never evicted under multi-world switching
      const qIdx = normBufQueue.findIndex((item) => item.world === world);
      if (qIdx >= 0 && qIdx < normBufQueue.length - 1) {
        const [item] = normBufQueue.splice(qIdx, 1);
        normBufQueue.push(item);
      }
    } else {
      // Bound per-world normal cache so repeated preset/facility switches never retain unbounded VRAM
      while (normBufQueue.length >= 4) {
        const old = normBufQueue.shift();
        if (old && old.world !== world) {
          bgCache.delete(old.world);
          ownedNormBufs.delete(old.buf);
          try { old.buf.destroy(); } catch {}
        }
      }
      const normBuf = device.createBuffer({
        label: `${world.label}-smooth-node-norms`,
        size: Math.max(64, Math.max(1, world.solidNodeCount) * 16),
        usage: GPU_BUFFER_USAGE.STORAGE
      });
      ownedNormBufs.add(normBuf);
      normBufQueue.push({ world, buf: normBuf });
      entry = {
        normBuf,
        normBg: device.createBindGroup({
          layout: normBgl,
          entries: [
            { binding: 0, resource: { buffer: normParamsBuf } },
            { binding: 1, resource: { buffer: world.solidNodesBuf } },
            { binding: 2, resource: { buffer: world.solidElemsBuf } },
            { binding: 3, resource: { buffer: normBuf } }
          ]
        }),
        shell: device.createBindGroup({
          layout: shellBgl,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: world.materialBuf } },
            { binding: 2, resource: { buffer: world.solidNodesBuf } },
            { binding: 3, resource: { buffer: world.solidElemsBuf } },
            { binding: 4, resource: { buffer: normBuf } }
          ]
        }),
        rigidPasses: uniformPassBufs.map((uBuf) => device.createBindGroup({
          layout: rigidBgl,
          entries: [
            { binding: 0, resource: { buffer: uBuf } },
            { binding: 1, resource: { buffer: world.materialBuf } },
            { binding: 2, resource: { buffer: rigidInstBuf } }
          ]
        })),
        mpmSolid: device.createBindGroup({
          layout: mpmSolidBgl,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: world.materialBuf } },
            { binding: 2, resource: { buffer: world.mpmParticlesBuf } },
            { binding: 3, resource: { buffer: world.mpmMetaBuf } },
            { binding: 4, resource: { buffer: world.mpmGeomBuf } }
          ]
        }),
        meltIso: device.createBindGroup({
          layout: meltIsoBgl,
          entries: [
            { binding: 0, resource: { buffer: uniformBuf } },
            { binding: 1, resource: { buffer: meltGridUniformBuf } },
            { binding: 2, resource: { buffer: world.materialBuf } },
            { binding: 3, resource: { buffer: world.mpmMeltFieldBuf } }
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
    emSensor = null,
    timeS = 0
  } = {}) {
    if (!world || canvas.width < 2 || canvas.height < 2) return;
    const w = canvas.width;
    const h = canvas.height;
    const { view: dView, gen: dGen } = ensureDepth(w, h);

    const tgt = camera.target || [0, 0, 0];
    const dist = Math.max(0.5, Number(camera.distance) || 12.0);
    const pitch = Number(camera.pitch) || 0.3;
    const yaw = Number(camera.yaw) || 0.6;
    const eye = [
      tgt[0] + dist * Math.cos(pitch) * Math.sin(yaw),
      tgt[1] + dist * Math.sin(pitch),
      tgt[2] + dist * Math.cos(pitch) * Math.cos(yaw)
    ];

    const { vp, invVp } = buildLookAtViewProj(eye, tgt, w / h);
    const li = mainLights ? (lightMode ? 1.15 : 1.0) : 0.14;
    const skyZen = lightMode ? [0.68, 0.72, 0.76] : [0.10, 0.11, 0.13];
    const skyHor = lightMode ? [0.88, 0.85, 0.78] : [0.22, 0.21, 0.20];
    const ground = lightMode ? [0.46, 0.43, 0.38] : [0.07, 0.065, 0.06];

    uniformF32.set(vp, 0);
    uniformF32.set(invVp, 16);
    uniformF32.set([eye[0], eye[1], eye[2], timeS], 32);
    uniformF32.set([cutawayMode, cutawayParam, showStressXray ? 1.0 : 0.0, li], 36);
    uniformF32.set([skyZen[0], skyZen[1], skyZen[2], lightMode ? 1.0 : 0.0], 40);
    uniformF32.set([skyHor[0], skyHor[1], skyHor[2], volMode], 44);
    uniformF32.set([ground[0], ground[1], ground[2], beamVisualRingRadiusM], 48);
    uniformF32.set([cutawayCenter[0] || 0, cutawayCenter[1] || 0, volDensityGain, 0.0], 52);
    uniformF32.set([w / Math.max(1, h), 0.0, 0.0, 0.0], 56);
    if (emSensor && emSensor.active) {
      uniformF32.set([
        Number(emSensor.log10LambdaMin) || -7.0,
        Number(emSensor.log10LambdaMax) || -6.0,
        1.0,
        Math.max(0.1, Number(emSensor.gain) || 1.0)
      ], 60);
    } else {
      uniformF32.set([0.0, 0.0, 0.0, 1.0], 60);
    }
    for (let p = 0; p < rigidPassCount; p += 1) {
      uniformF32[55] = p;
      device.queue.writeBuffer(uniformPassBufs[p], 0, uniformF32);
    }

    const nRigids = Math.min(maxRigidInstances, Math.max(0, Math.trunc(rigidCount)));
    if (rigidInstances && nRigids > 0) {
      device.queue.writeBuffer(rigidInstBuf, 0, rigidInstances.subarray(0, nRigids * 16));
    }
    if (world.hasMpm && world.mpmCapacity > 0 && world.mpmMeltGrid) {
      const mg = world.mpmMeltGrid;
      meltGridU32[0] = mg.nx >>> 0;
      meltGridU32[1] = mg.ny >>> 0;
      meltGridU32[2] = mg.nz >>> 0;
      meltGridU32[3] = mg.voxelCount >>> 0;
      meltGridF32[4] = mg.domainMinM[0];
      meltGridF32[5] = mg.domainMinM[1];
      meltGridF32[6] = mg.domainMinM[2];
      meltGridF32[7] = 0.38;
      meltGridF32[8] = mg.domainMaxM[0];
      meltGridF32[9] = mg.domainMaxM[1];
      meltGridF32[10] = mg.domainMaxM[2];
      meltGridF32[11] = 0.0;
      meltGridF32[12] = mg.dx;
      meltGridF32[13] = mg.dy;
      meltGridF32[14] = mg.dz;
      meltGridF32[15] = 0.0;
      device.queue.writeBuffer(meltGridUniformBuf, 0, meltGridAb);
    }

    const bgs = getWorldBindGroups(world, dView, dGen);
    const clearCol = lightMode
      ? { r: 0.92, g: 0.90, b: 0.85, a: 1.0 }
      : (mainLights ? { r: 0.04, g: 0.06, b: 0.10, a: 1.0 } : { r: 0.01, g: 0.015, b: 0.025, a: 1.0 });

    const colorView = context.getCurrentTexture().createView();
    const encoder = device.createCommandEncoder({ label: 'unified-world-render' });

    // Pass 0 (Compute, same encoder): Compute silky smooth deformed vertex normals on live Kirchhoff-Love shells!
    if (world.hasSolid && world.solidElemCount > 0 && world.solidNodeCount > 0) {
      normCountsU32[0] = world.solidNodeCount >>> 0;
      normCountsU32[1] = world.solidElemCount >>> 0;
      device.queue.writeBuffer(normParamsBuf, 0, normCountsU32);
      const npass = encoder.beginComputePass({ label: 'unified-shell-smooth-norms' });
      npass.setBindGroup(0, bgs.normBg);
      npass.setPipeline(clearNormPipe);
      npass.dispatchWorkgroups(Math.max(1, Math.ceil(world.solidNodeCount / 64)));
      npass.setPipeline(accumNormPipe);
      npass.dispatchWorkgroups(Math.max(1, Math.ceil(world.solidElemCount / 64)));
      npass.end();
    }

    // Pass 1: Opaque smooth-normal shells, multi-primitive rigid/coil/wheel meshes, & depth-tested 6D beam / alpha points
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

    if (world.hasMpm && world.mpmCapacity > 0) {
      pass.setPipeline(mpmSolidPipe);
      pass.setBindGroup(0, bgs.mpmSolid);
      pass.setVertexBuffer(0, rigidMeshes[0].buf);
      pass.draw(rigidMeshes[0].count, world.mpmCapacity);

      if (world.mpmMeltGrid) {
        pass.setPipeline(meltIsoPipe);
        pass.setBindGroup(0, bgs.meltIso);
        pass.draw(3);
      }
    }

    if (nRigids > 0) {
      pass.setPipeline(rigidPipe);
      for (let p = 0; p < rigidPassCount; p += 1) {
        pass.setBindGroup(0, bgs.rigidPasses[p]);
        pass.setVertexBuffer(0, rigidMeshes[p].buf);
        pass.draw(rigidMeshes[p].count, nRigids);
      }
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
      for (const b of ownedNormBufs) {
        try { b.destroy(); } catch {}
      }
      ownedNormBufs.clear();
      normBufQueue.length = 0;
      for (const b of [normParamsBuf, meltGridUniformBuf, rigidInstBuf, ...uniformPassBufs, ...rigidMeshes.map((m) => m.buf)]) {
        try { b.destroy(); } catch {}
      }
    }
  });
}

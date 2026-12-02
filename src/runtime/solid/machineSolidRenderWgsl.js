// Canonical Unified WebGPU Renderer for Live 3D Volumetric Multi-Material Machine Solids
// (`src/runtime/solid/machineSolidRenderWgsl.js`).
//
// Zero-copy vertex-pulling renderer directly consuming live GPU buffers from
// `machineVolumetricContinuumGpu.js` (`nodeBuf`, `triIdxBuf`, `triTetBuf`, `tetMetaBuf`,
// `tetStateBuf`, `tetDebrisBuf`):
//   1. `drawVolumetricSolids`: renders the ACTUAL deforming, cracking, melting 3D volumetric
//      tetrahedral machine walls directly from live GPU nodal displacements (`rest + disp * exag`),
//      with real jagged breach holes wherever `tet_regime != 0`, live Cook-Torrance GGX PBR
//      (`ULG_MATERIAL_PBR_WGSL`), Planck incandescence, conformed Von Mises Stress X-Ray,
//      and crisp tetrahedral wireframe edges!
//   2. `drawMachineSolids` (Debris Pass): renders ALL detached molten droplets (`regime == 1`)
//      and tumbling angular fractured shards (`regime == 2`) colliding in 3D with full PBR +
//      Planck incandescence & cutaway clipping!
//
// Strictly <= 5 read-only storage buffers/stage, zero per-frame allocation churn!

import { ULG_MATERIAL_PBR_WGSL } from '../../visualization/ulgMaterialPbrWgsl.js';
import { packUlgMaterialPbrPaletteFloat32 } from '../material/ulgEngineeringMaterialResolver.js';

const SOLID_RENDER_UNIFORMS_WGSL = /* wgsl */ `
struct SolidRenderUniforms {
  view_proj: mat4x4<f32>,
  // xyz = camera eye, w = time_s
  cam_pos: vec4<f32>,
  // xyz = camera right, w = disp_exag
  cam_right: vec4<f32>,
  // xyz = camera up, w = radius_scale
  cam_up: vec4<f32>,
  // x = stress_overlay (0/1), y = opacity, z = main_lights (0/1), w = light_mode (0/1)
  viz: vec4<f32>,
  // x = cutaway_half_rad, y = cutaway_center_rad, z = axis_mode (0=y-vert, 1=x-horiz), w = cutaway_enabled
  cutaway: vec4<f32>,
  // x = wire_gain, y = cutaway_center_y_offset, z = pad, w = pad
  extra: vec4<f32>,
  // 16 ULG Gate 1-2 derived PBR material slots (2 vec4/slot = 32 vec4s)
  mat_pbr: array<vec4<f32>, 32>,
};

struct FeaNode {
  rest_m: vec4<f32>,
  disp_t: vec4<f32>,
  bc_aux: vec4<f32>,
  h_mat:  vec4<f32>,
};

struct TetState {
  s0: vec4<f32>, // temp_k, melt_h, damage, oxide_f
  s1: vec4<f32>, // regime, von_mises_mpa, hoop_mpa, strain_norm
};

struct TetDebris {
  pos_rad: vec4<f32>, // xyz = live pos, w = rad
  vel_mass: vec4<f32>,
};

fn solid_stress_palette(sr: f32) -> vec3<f32> {
  let t = clamp(sr, 0.0, 1.25);
  let c0 = vec3<f32>(0.04, 0.22, 0.72);
  let c1 = vec3<f32>(0.04, 0.76, 0.64);
  let c2 = vec3<f32>(0.92, 0.76, 0.06);
  let c3 = vec3<f32>(1.30, 0.14, 0.04);
  if (t < 0.35) { return mix(c0, c1, t / 0.35); }
  if (t < 0.72) { return mix(c1, c2, (t - 0.35) / 0.37); }
  return mix(c2, c3, clamp((t - 0.72) / 0.38, 0.0, 1.0));
}

fn cutaway_clips(p: vec3<f32>, cut: vec4<f32>, center_y_off: f32) -> bool {
  if (cut.w <= 0.5 || cut.x <= 0.02) { return false; }
  var ang = atan2(p.z, p.x);
  if (cut.z > 0.5) { ang = atan2(p.z, p.y - center_y_off); }
  var d = ang - cut.y;
  d = d - 6.2831853 * floor((d + 3.14159265) / 6.2831853);
  return abs(d) < cut.x;
}
`;

// ---- Pass A: Direct 3D Volumetric Tetrahedral Boundary Mesh Shader (4 read-only storage buffers <= 8) ----
export const MACHINE_VOLUMETRIC_MESH_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${SOLID_RENDER_UNIFORMS_WGSL}

@group(0) @binding(0) var<uniform> u: SolidRenderUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tri_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tri_tet: array<u32>;
@group(0) @binding(4) var<storage, read> tet_state: array<TetState>;

struct VolVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) bary: vec3<f32>,
  // x = temp_k, y = strain_norm, z = mat_idx_f32, w = oxide_f
  @location(3) metrics: vec4<f32>,
};

@vertex
fn vs_vol_mesh(@builtin(vertex_index) vid: u32) -> VolVsOut {
  let tid = vid / 3u;
  let corner = vid % 3u;
  let ti = tri_idx[tid];
  let tet_id = tri_tet[tid];
  let ts = tet_state[tet_id];
  let regime = i32(round(ts.s1.x));

  var out: VolVsOut;
  if (regime != 0) {
    // Real in-place volumetric ablation: detached/melted tetrahedron opens a true 3D hole!
    out.clip_pos = vec4<f32>(0.0, 0.0, -2.0, 1.0);
    out.world_pos = vec3<f32>(0.0);
    out.world_n = vec3<f32>(0.0, 1.0, 0.0);
    out.bary = vec3<f32>(1.0, 0.0, 0.0);
    out.metrics = vec4<f32>(300.0, 0.0, 0.0, 0.0);
    return out;
  }

  let exag = u.cam_right.w;
  let n0 = nodes[ti.x];
  let n1 = nodes[ti.y];
  let n2 = nodes[ti.z];
  let p0 = n0.rest_m.xyz + n0.disp_t.xyz * exag;
  let p1 = n1.rest_m.xyz + n1.disp_t.xyz * exag;
  let p2 = n2.rest_m.xyz + n2.disp_t.xyz * exag;

  let cr = cross(p1 - p0, p2 - p0);
  let cl = length(cr);
  let wn = select(vec3<f32>(0.0, 1.0, 0.0), cr / cl, cl > 1e-8);

  var wp = p0;
  var tk = n0.disp_t.w;
  var bary = vec3<f32>(1.0, 0.0, 0.0);
  if (corner == 1u) { wp = p1; tk = n1.disp_t.w; bary = vec3<f32>(0.0, 1.0, 0.0); }
  else if (corner == 2u) { wp = p2; tk = n2.disp_t.w; bary = vec3<f32>(0.0, 0.0, 1.0); }

  let mat_id = (ti.w >> 8u) & 0x3fu;
  out.clip_pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.bary = bary;
  out.metrics = vec4<f32>(tk, ts.s1.w, f32(mat_id), ts.s0.w);
  return out;
}

@fragment
fn fs_vol_mesh(in: VolVsOut) -> @location(0) vec4<f32> {
  if (cutaway_clips(in.world_pos, u.cutaway, u.extra.y)) { discard; }
  let V = normalize(u.cam_pos.xyz - in.world_pos);
  let N = normalize(in.world_n);
  let N_eff = select(-N, N, dot(N, V) >= 0.0);

  let mat_slot = min(15u, u32(max(0.0, round(in.metrics.z))));
  let p0 = u.mat_pbr[mat_slot * 2u];
  let p1 = u.mat_pbr[mat_slot * 2u + 1u];
  var albedo = p0.xyz;
  let rough = clamp(p0.w, 0.10, 0.94);
  var f0 = p1.xyz;
  var metal = clamp(p1.w, 0.0, 0.96);

  // Dark ZrO2 ceramic oxide crust darkening on oxidized Zircaloy tubes!
  let ox = clamp(in.metrics.w, 0.0, 1.0);
  if (ox > 0.02) {
    albedo = mix(albedo, vec3<f32>(0.09, 0.10, 0.12), ox * 0.72);
    metal = metal * (1.0 - ox * 0.65);
  }

  let stress_on = u.viz.x > 0.5;
  let st_col = solid_stress_palette(in.metrics.y * 0.95);
  if (stress_on) {
    albedo = mix(albedo, st_col, 0.78);
  }

  let main_l = clamp(u.viz.z, 0.0, 1.0);
  let light_mode = clamp(u.viz.w, 0.0, 1.0);
  let hall = mix(0.03, 1.0, main_l);
  let sky_zen = mix(vec3<f32>(0.24, 0.32, 0.42), vec3<f32>(0.90, 0.88, 0.84), light_mode) * hall;
  let sky_hor = mix(vec3<f32>(0.12, 0.16, 0.24), vec3<f32>(0.76, 0.74, 0.70), light_mode) * hall;
  let ground = mix(vec3<f32>(0.04, 0.05, 0.07), vec3<f32>(0.40, 0.38, 0.36), light_mode) * hall;

  let L1 = normalize(vec3<f32>(0.55, 0.78, 0.42));
  let L2 = normalize(vec3<f32>(-0.68, 0.35, -0.58));
  var col = ulg_pbr_env_hemi(N_eff, V, albedo, f0, metal, rough, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N_eff, V, L1, albedo, f0, metal, rough, vec3<f32>(2.3, 2.25, 2.15) * hall);
  col = col + ulg_pbr_direct(N_eff, V, L2, albedo, f0, metal, rough, vec3<f32>(0.75, 0.95, 1.25) * hall);

  // Live per-tetrahedron Planck incandescence above 920 K
  let tk = in.metrics.x;
  if (tk > 920.0) {
    let ramp = smoothstep(920.0, 1300.0, tk);
    col = col + ulg_thermal_emission_lin(tk, 0.0) * (0.28 + 0.95 * ramp);
  }

  // Crisp tetrahedral wireframe + stress X-Ray emission when Stress X-Ray is enabled!
  if (stress_on) {
    let edge_d = min(in.bary.x, min(in.bary.y, in.bary.z));
    let wire = (1.0 - smoothstep(0.015, 0.065, edge_d)) * clamp(u.extra.x, 0.0, 1.0);
    col = col + st_col * (0.24 + 0.45 * clamp(in.metrics.y, 0.0, 1.0));
    col = mix(col, st_col * 1.45 + vec3<f32>(0.12), wire * 0.55);
  }

  return vec4<f32>(col, clamp(u.viz.y, 0.05, 1.0));
}
`;

// ---- Pass B: Detached 3D Colliding Molten Droplets & Fractured Shards Shader (3 read-only storage buffers <= 8) ----
export const MACHINE_SOLID_RENDER_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}
${SOLID_RENDER_UNIFORMS_WGSL}

@group(0) @binding(0) var<uniform> u: SolidRenderUniforms;
@group(0) @binding(1) var<storage, read> tet_meta: array<vec4<u32>>;
@group(0) @binding(2) var<storage, read> tet_state: array<TetState>;
@group(0) @binding(3) var<storage, read> tet_debris: array<TetDebris>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) world_pos: vec3<f32>,
  @location(2) params0: vec4<f32>, // temp_k, strain_norm, regime_f32, mat_idx_f32
  @location(3) params1: vec4<f32>, // oxide_f, melt_h, angle_rad, pad
};

@vertex
fn vs_solid_cell(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  let tmeta = tet_meta[iid];
  let st = tet_state[iid];
  let deb = tet_debris[iid];
  let regime = i32(round(st.s1.x));

  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];
  var out: VsOut;

  // Render ONLY detached molten droplets (regime 1) & fractured ballistic shards (regime 2)!
  if (regime == 0) {
    out.clip_pos = vec4<f32>(0.0, 0.0, -2.0, 1.0);
    out.quad_uv = uv;
    out.world_pos = vec3<f32>(0.0);
    out.params0 = vec4<f32>(0.0);
    out.params1 = vec4<f32>(0.0);
    return out;
  }

  let wp = deb.pos_rad.xyz;
  let r_base = max(0.06, deb.pos_rad.w * max(0.45, u.cam_up.w));
  let rad = select(r_base * 1.15, r_base * 0.92, regime == 1);
  // Static crystal fracture facet angle from element id (ZERO fake time-driven tumble spin!)
  let facet_ang = f32(iid % 13u) * 0.4833219;
  let c_t = cos(facet_ang);
  let s_t = sin(facet_ang);
  let rot_uv = select(uv, vec2<f32>(uv.x * c_t - uv.y * s_t, uv.x * s_t + uv.y * c_t), regime == 2);

  let world_pt = wp + u.cam_right.xyz * (rot_uv.x * rad) + u.cam_up.xyz * (rot_uv.y * rad);
  out.clip_pos = u.view_proj * vec4<f32>(world_pt, 1.0);
  out.quad_uv = uv;
  out.world_pos = world_pt;
  out.params0 = vec4<f32>(st.s0.x, st.s1.w, f32(regime), f32(tmeta.x));
  out.params1 = vec4<f32>(st.s0.w, st.s0.y, facet_ang, 0.0);
  return out;
}

@fragment
fn fs_solid_cell(in: VsOut) -> @location(0) vec4<f32> {
  let regime = i32(round(in.params0.z));
  if (regime == 0 || cutaway_clips(in.world_pos, u.cutaway, u.extra.y)) { discard; }

  let uv = in.quad_uv;
  let r2 = dot(uv, uv);
  if (regime == 2) {
    // Angular crystalline fractured shard silhouette
    let hex_d = max(abs(uv.x) * 0.92 + abs(uv.y) * 0.55, abs(uv.y) * 0.95);
    if (hex_d > 0.88) { discard; }
  } else {
    if (r2 > 1.0) { discard; }
  }

  let nz = sqrt(max(0.02, 1.0 - min(0.98, r2)));
  let V = normalize(u.cam_pos.xyz - in.world_pos);
  let N = normalize(u.cam_right.xyz * uv.x + u.cam_up.xyz * uv.y + V * nz);

  let mat_slot = min(15u, u32(max(0.0, round(in.params0.w))));
  let p0 = u.mat_pbr[mat_slot * 2u];
  let p1 = u.mat_pbr[mat_slot * 2u + 1u];
  var albedo = p0.xyz;
  let rough = select(clamp(p0.w, 0.14, 0.92), 0.12, regime == 1);
  let f0 = p1.xyz;
  let metal = clamp(p1.w, 0.0, 0.96);

  let main_l = clamp(u.viz.z, 0.0, 1.0);
  let light_mode = clamp(u.viz.w, 0.0, 1.0);
  let hall = mix(0.05, 1.0, main_l);
  let sky_zen = mix(vec3<f32>(0.25, 0.33, 0.45), vec3<f32>(0.90, 0.88, 0.84), light_mode) * hall;
  let sky_hor = mix(vec3<f32>(0.12, 0.16, 0.24), vec3<f32>(0.76, 0.74, 0.70), light_mode) * hall;
  let ground = mix(vec3<f32>(0.04, 0.05, 0.07), vec3<f32>(0.40, 0.38, 0.36), light_mode) * hall;

  let L1 = normalize(vec3<f32>(0.55, 0.78, 0.42));
  var col = ulg_pbr_env_hemi(N, V, albedo, f0, metal, rough, sky_zen, sky_hor, ground);
  col = col + ulg_pbr_direct(N, V, L1, albedo, f0, metal, rough, vec3<f32>(2.4, 2.35, 2.25) * hall);

  // Live Planck blackbody glow on hot molten droplets & glowing fractured shards!
  let tk = in.params0.x;
  if (tk > 780.0) {
    col = col + ulg_thermal_emission_lin(tk, 0.0) * select(1.45, 2.25, regime == 1);
  }
  return vec4<f32>(col, 1.0);
}
`;

/**
 * Create a live zero-copy WebGPU Renderer for ULG's 3D Volumetric Multi-Material Machine Solids
 * (supports BOTH direct 3D deformed volumetric tetrahedral mesh rendering AND detached colliding debris!).
 */
export function createMachineSolidRendererWebGpu(device, {
  colorFormat = 'rgba16float',
  depthFormat = 'depth24plus',
  label = 'ulg-machine-solid-renderer'
} = {}) {
  const uBuf = device.createBuffer({
    label: `${label}-u`,
    size: 672, // 64 (mat4) + 6*16 (vec4s) + 32*16 (mat_pbr) = 672 B = 168 floats!
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });

  // Pass A: Direct 3D Volumetric Mesh Pipeline
  const volMod = device.createShaderModule({ label: `${label}-vol-mod`, code: MACHINE_VOLUMETRIC_MESH_WGSL });
  const volBgl = device.createBindGroupLayout({
    label: `${label}-vol-bgl`,
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const volPipe = device.createRenderPipeline({
    label: `${label}-vol-pipe`,
    layout: device.createPipelineLayout({ bindGroupLayouts: [volBgl] }),
    vertex: { module: volMod, entryPoint: 'vs_vol_mesh' },
    fragment: {
      module: volMod,
      entryPoint: 'fs_vol_mesh',
      targets: [{
        format: colorFormat,
        blend: {
          color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: 'less-equal' }
  });

  // Pass B: Detached 3D Colliding Debris Pipeline
  const debMod = device.createShaderModule({ label: `${label}-deb-mod`, code: MACHINE_SOLID_RENDER_WGSL });
  const debBgl = device.createBindGroupLayout({
    label: `${label}-deb-bgl`,
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const debPipe = device.createRenderPipeline({
    label: `${label}-deb-pipe`,
    layout: device.createPipelineLayout({ bindGroupLayouts: [debBgl] }),
    vertex: { module: debMod, entryPoint: 'vs_solid_cell' },
    fragment: {
      module: debMod,
      entryPoint: 'fs_solid_cell',
      targets: [{ format: colorFormat }]
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: depthFormat, depthWriteEnabled: true, depthCompare: 'less' }
  });

  const volBgCache = new WeakMap();
  const debBgCache = new WeakMap();
  const matPaletteCache = new WeakMap();
  const uF32 = new Float32Array(168);

  function resolveCanonicalSolidPalette(solidSession, fallbackPalette = null) {
    const tbl = solidSession?.assembly?.matTable;
    if (tbl && Array.isArray(tbl.rows) && tbl.rows.length > 0) {
      let cached = matPaletteCache.get(tbl);
      if (!cached) {
        cached = packUlgMaterialPbrPaletteFloat32(tbl.rows.map((r) => r.id));
        matPaletteCache.set(tbl, cached);
      }
      return cached;
    }
    return fallbackPalette;
  }

  function uploadUniforms({
    viewProj, eye, camRight = [1, 0, 0], camUp = [0, 1, 0], timeS = 0,
    dispExag = 3.0, showStressOverlay = false, opacity = 0.86, radiusScale = 1.0,
    cutawayRad = 0.0, cutawayCenterRad = 0.0, cutawayAxis = 'y', cutawayCenterOffset = 3.05,
    mainLights = true, lightMode = false, wireGain = 0.65, paletteFloat32 = null
  }) {
    uF32.set(viewProj, 0);
    uF32.set([eye[0], eye[1], eye[2], timeS], 16);
    uF32.set([camRight[0], camRight[1], camRight[2], dispExag], 20);
    uF32.set([camUp[0], camUp[1], camUp[2], radiusScale], 24);
    uF32.set([showStressOverlay ? 1.0 : 0.0, opacity, mainLights ? 1.0 : 0.0, lightMode ? 1.0 : 0.0], 28);
    uF32.set([cutawayRad * 0.5, cutawayCenterRad, cutawayAxis === 'x' ? 1.0 : 0.0, cutawayRad > 0.02 ? 1.0 : 0.0], 32);
    uF32.set([wireGain, Number.isFinite(Number(cutawayCenterOffset)) ? Number(cutawayCenterOffset) : 3.05, 0, 0], 36);
    if (paletteFloat32) {
      const nCopy = Math.min(128, paletteFloat32.length);
      for (let i = 0; i < nCopy; i += 1) uF32[40 + i] = paletteFloat32[i];
    }
    device.queue.writeBuffer(uBuf, 0, uF32);
  }

  function drawMachineSolids(pass, solidSession, opts = {}) {
    if (!solidSession || typeof solidSession.getResidentSolidRenderBuffers !== 'function') return;
    const rb = solidSession.getResidentSolidRenderBuffers();
    if (!rb?.tetStateBuf || !rb?.tetMetaBuf) return;

    // Always bind the canonical 1:1 matIdx-aligned ULG Gate 1-2 PBR palette from solidSession.assembly.matTable
    // so every solid/droplet/shard (Fe97Ni3, Cu, W, Zr, UO2, FLiBe, Nb...) renders with exact derived PBR optics!
    const canonicalPalette = resolveCanonicalSolidPalette(solidSession, opts.paletteFloat32 || null);
    uploadUniforms({ ...opts, paletteFloat32: canonicalPalette });

    // 1. Optional Direct 3D Volumetric T4 Continuum Stress/Mesh Overlay Pass (TRUE 3D deformed tetrahedra!)
    if (opts.drawVolumetricMesh && rb.nodeBuf && rb.triIdxBuf && rb.triTetBuf && rb.triCount > 0) {
      let vbg = volBgCache.get(rb.nodeBuf);
      if (!vbg) {
        vbg = device.createBindGroup({
          label: `${label}-vol-bg`,
          layout: volBgl,
          entries: [
            { binding: 0, resource: { buffer: uBuf } },
            { binding: 1, resource: { buffer: rb.nodeBuf } },
            { binding: 2, resource: { buffer: rb.triIdxBuf } },
            { binding: 3, resource: { buffer: rb.triTetBuf } },
            { binding: 4, resource: { buffer: rb.tetStateBuf } }
          ]
        });
        volBgCache.set(rb.nodeBuf, vbg);
      }
      pass.setPipeline(volPipe);
      pass.setBindGroup(0, vbg);
      pass.draw(rb.triCount * 3);
    }

    // 2. Always draw live detached 3D colliding molten droplets (regime 1) & fractured shards (regime 2)!
    if (rb.tetDebrisBuf && rb.tetCount > 0) {
      let dbg = debBgCache.get(rb.tetDebrisBuf);
      if (!dbg) {
        dbg = device.createBindGroup({
          label: `${label}-deb-bg`,
          layout: debBgl,
          entries: [
            { binding: 0, resource: { buffer: uBuf } },
            { binding: 1, resource: { buffer: rb.tetMetaBuf } },
            { binding: 2, resource: { buffer: rb.tetStateBuf } },
            { binding: 3, resource: { buffer: rb.tetDebrisBuf } }
          ]
        });
        debBgCache.set(rb.tetDebrisBuf, dbg);
      }
      pass.setPipeline(debPipe);
      pass.setBindGroup(0, dbg);
      pass.draw(6, rb.tetCount);
    }
  }

  function dispose() {
    try { uBuf.destroy(); } catch {}
  }

  return Object.freeze({ drawMachineSolids, dispose });
}

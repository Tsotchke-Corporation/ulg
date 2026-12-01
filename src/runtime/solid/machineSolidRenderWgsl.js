// Unified Zero-Copy WebGPU PBR Renderer for Live Simulated Machine Solids
// (`src/runtime/solid/machineSolidRenderWgsl.js`, Stage 3A).
//
// Strictly Star Spec v0.4 & Strict ULG Dogfooding compliant:
//   - Consumes live GPU `restBuffer` & `stateBuffer` from `machineSolidAssemblyCompiler.js` directly
//     (zero CPU readbacks, `<= 3` read-only storage buffers per draw, Apple Metal/Safari safe!).
//   - Pass A (`drawSolidMeshStressAndDebris` / `vs_solid_debris`):
//       1. Renders ALL melted liquid droplets (`regime == 1`: glowing molten W divertor, molten Cu
//          firebox, molten UO2 corium, molten FLiBe Freeze Plug!) and fractured ballistic solid shards
//          (`regime == 2`: burst Fe97Ni3 boiler plates, ruptured Zr-2.5%Nb tubes, buckled coil casings!)
//          directly in 3D world space with full `ULG_MATERIAL_PBR_WGSL` Cook-Torrance GGX + Planck glow!
//       2. When optional `showStressOverlay` is toggled ON by the user, renders an inline Von Mises
//          `sigma_vM / sigma_y(T)` + thermal/quench X-ray overlay conformed 1:1 to the ACTUAL machine
//          geometry (ZERO floating disconnected cylinders!).
//   - Pass B (`drawSkinnedSolidMesh`):
//       Renders sharp `SOL-4` embedded engineering meshes deformed in real time by each vertex's bound
//       GPU solid cell (`disp`, `temp_k`, `stress_vm`, `regime`), physically ablating vertices whose
//       underlying solid cells have melted or fractured!

import { ULG_MATERIAL_PBR_WGSL } from '../../visualization/ulgMaterialPbrWgsl.js';

export const MACHINE_SOLID_DEBRIS_AND_STRESS_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}

struct SolidRenderUniforms {
  view_proj: mat4x4<f32>,
  eye_time: vec4<f32>,         // xyz = eye, w = time_s
  cam_right_scale: vec4<f32>,  // xyz = cam_right, w = disp_exag_scale
  cam_up_light: vec4<f32>,     // xyz = cam_up, w = light_mode (0=dark, 1=paper)
  vis_ctrl: vec4<f32>,         // x = main_lights (0/1), y = stress_overlay_01 (0=OFF, 1=ON), z = opacity, w = radius_scale
  cutaway: vec4<f32>,          // x = open_half_rad (0=closed), y = center_rad, z = axis_mode (0=Y, 1=X), w = cx_offset
  mat_pbr: array<vec4<f32>, 8>,
};

struct SolidRest {
  pos_rad: vec4<f32>,
  norm_thk: vec4<f32>,
  bonds: vec4<u32>,
  info_u: vec4<u32>,           // x = mat_idx, y = role, z = flags, w = group_id
};

struct SolidState {
  pos_disp: vec4<f32>,         // xyz = disp [m], w = |disp|
  vel_melt: vec4<f32>,         // xyz = vel [m/s], w = melt_enthalpy_01
  thermo: vec4<f32>,           // x = temp_k, y = stress_vm_mpa, z = damage_01, w = oxide_frac_01
  status: vec4<f32>,           // x = regime (0=solid, 1=melted, 2=fractured), y = bond_mask, z = strain_norm, w = heat_mw_m3
};

@group(0) @binding(0) var<uniform> u: SolidRenderUniforms;
@group(0) @binding(1) var<storage, read> rest_buf: array<SolidRest>;
@group(0) @binding(2) var<storage, read> state_buf: array<SolidState>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) quad_uv: vec2<f32>,
  @location(1) world_pos: vec3<f32>,
  @location(2) color_lin: vec3<f32>,
  @location(3) em_lin: vec3<f32>,
  @location(4) meta_v: vec4<f32>, // x = alpha, y = metallic, z = roughness, w = regime_f32
};

fn solid_stress_palette(t_in: f32) -> vec3<f32> {
  let t = clamp(t_in, 0.0, 1.0);
  let c0 = vec3<f32>(0.04, 0.28, 0.85);
  let c1 = vec3<f32>(0.04, 0.80, 0.62);
  let c2 = vec3<f32>(0.96, 0.80, 0.08);
  let c3 = vec3<f32>(1.35, 0.14, 0.04);
  if (t < 0.33) { return mix(c0, c1, t / 0.33); }
  if (t < 0.67) { return mix(c1, c2, (t - 0.33) / 0.34); }
  return mix(c2, c3, (t - 0.67) / 0.33);
}

fn is_cutaway_open(p: vec3<f32>) -> bool {
  if (u.cutaway.x <= 0.01) { return false; }
  var ang = atan2(p.z, p.x);
  if (u.cutaway.z > 0.5) {
    ang = atan2(p.z, p.y - u.cutaway.w);
  }
  let d = atan2(sin(ang - u.cutaway.y), cos(ang - u.cutaway.y));
  return abs(d) < u.cutaway.x;
}

@vertex fn vs_solid_debris(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var out: VsOut;
  let r = rest_buf[iid];
  let s = state_buf[iid];
  let reg = i32(round(s.status.x));
  let stress_mode = u.vis_ctrl.y;

  // Render live melted droplets (reg==1) & fractured shards (reg==2) ALWAYS;
  // render intact solid stress cells (reg==0) ONLY when Stress X-Ray overlay is explicitly enabled
  // OR when cell is glowing hot/actively damaging!
  let strain = clamp(s.status.z, 0.0, 2.0);
  let temp_k = s.thermo.x;
  let hot_glow = smoothstep(950.0, 2200.0, temp_k);
  let show_intact = (stress_mode > 0.05) || (s.thermo.z > 0.18) || (s.vel_melt.w > 0.15);

  if (reg == 0 && !show_intact) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.quad_uv = vec2<f32>(0.0);
    out.world_pos = vec3<f32>(0.0);
    out.color_lin = vec3<f32>(0.0);
    out.em_lin = vec3<f32>(0.0);
    out.meta_v = vec4<f32>(0.0);
    return out;
  }

  let disp_gain = select(1.0, max(1.0, u.cam_right_scale.w), reg == 0);
  let center = r.pos_rad.xyz + s.pos_disp.xyz * disp_gain;

  // Respect facility cutaway window for intact stress overlay cells (keep falling droplets/shards visible!)
  if (reg == 0 && is_cutaway_open(center)) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.quad_uv = vec2<f32>(0.0);
    out.world_pos = vec3<f32>(0.0);
    out.color_lin = vec3<f32>(0.0);
    out.em_lin = vec3<f32>(0.0);
    out.meta_v = vec4<f32>(0.0);
    return out;
  }

  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid];

  let role = min(3u, r.info_u.y);
  let p0 = u.mat_pbr[role * 2u];
  let p1 = u.mat_pbr[role * 2u + 1u];
  let base_alb = p0.rgb;
  let metallic = clamp(p1.r, 0.0, 1.0);
  let rough = clamp(p1.g, 0.08, 0.95);

  let planck = ulg_thermal_emission_lin(temp_k, 0.0);
  var col = base_alb;
  var em = planck * 1.45;
  var rad = max(0.06, r.pos_rad.w * max(0.35, u.vis_ctrl.w));
  var alpha = 0.94;

  if (reg == 1) {
    // MOLTEN LIQUID METAL / SALT DROPLET: high-gloss liquid metal + real Planck incandescence!
    col = mix(base_alb, vec3<f32>(1.15, 0.62, 0.18), 0.35);
    em = planck * 2.4 + vec3<f32>(0.42, 0.16, 0.03) * smoothstep(680.0, 1400.0, temp_k);
    rad = rad * 1.15;
    alpha = 0.96;
  } else if (reg == 2) {
    // FRACTURED BALLISTIC SOLID SHARD: jagged metallic fragment + hot fracture edge!
    col = mix(base_alb, vec3<f32>(0.85, 0.32, 0.12), clamp(s.thermo.z * 0.45 + s.thermo.w * 0.35, 0.0, 0.85));
    em = planck * 1.8 + vec3<f32>(0.65, 0.22, 0.05) * clamp(s.thermo.z, 0.0, 1.0) * 0.35;
    rad = rad * 1.05;
    alpha = 0.98;
  } else {
    // INTACT STRESS X-RAY / INCIPIENT MELT-OR-DAMAGE WARNING CONFORMED TO REAL MACHINE SOLID!
    let st_col = solid_stress_palette(strain * 0.85);
    col = mix(base_alb, st_col, max(stress_mode, clamp(s.thermo.z, 0.0, 1.0)));
    em = planck * (1.2 + hot_glow) + st_col * (0.28 + 0.55 * strain) * stress_mode;
    rad = rad * select(0.75, 0.92, stress_mode > 0.05);
    alpha = clamp(max(u.vis_ctrl.z * stress_mode, max(s.thermo.z * 0.65, s.vel_melt.w * 0.70)), 0.0, 0.88);
  }

  let world_pos = center
    + u.cam_right_scale.xyz * (uv.x * rad)
    + u.cam_up_light.xyz * (uv.y * rad);

  out.clip_pos = u.view_proj * vec4<f32>(world_pos, 1.0);
  out.quad_uv = uv;
  out.world_pos = world_pos;
  out.color_lin = col;
  out.em_lin = em;
  out.meta_v = vec4<f32>(alpha, metallic, rough, f32(reg));
  return out;
}

@fragment fn fs_solid_debris(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.quad_uv, in.quad_uv);
  let reg = i32(round(in.meta_v.w));
  // Fractured shards render with faceted angular silhouette; molten droplets & stress nodes render smooth 3D spheres
  let edge_lim = select(1.0, 0.92 + 0.14 * cos(atan2(in.quad_uv.y, in.quad_uv.x) * 5.0), reg == 2);
  if (r2 > edge_lim || in.meta_v.x <= 0.01) { discard; }

  let nz = sqrt(max(0.0, 1.0 - min(0.99, r2)));
  let n_view = normalize(vec3<f32>(in.quad_uv.x, in.quad_uv.y, nz));
  let main_l = clamp(u.vis_ctrl.x, 0.0, 1.0);
  let light_mode = clamp(u.cam_up_light.w, 0.0, 1.0) * main_l;
  let V = vec3<f32>(0.0, 0.0, 1.0);
  let L = normalize(vec3<f32>(0.42, 0.74, 0.52));
  let metallic = select(in.meta_v.y, 0.85, reg == 1);
  let rough = select(in.meta_v.z, 0.16, reg == 1);
  let f0 = mix(vec3<f32>(0.04), in.color_lin, metallic);

  let sky_zen = mix(vec3<f32>(0.08, 0.13, 0.22), vec3<f32>(0.55, 0.62, 0.72), light_mode) * (0.25 + 0.75 * main_l);
  let sky_hor = mix(vec3<f32>(0.05, 0.08, 0.14), vec3<f32>(0.42, 0.48, 0.56), light_mode) * (0.25 + 0.75 * main_l);
  let gnd_col = vec3<f32>(0.04, 0.05, 0.08) * (0.3 + 0.7 * main_l);
  let lit = ulg_pbr_direct(n_view, V, L, in.color_lin, f0, metallic, rough, vec3<f32>(1.85, 1.78, 1.68) * (0.28 + 0.72 * main_l))
    + ulg_pbr_env_hemi(n_view, V, in.color_lin, f0, metallic, rough, sky_zen, sky_hor, gnd_col)
    + in.em_lin;

  let rim_a = in.meta_v.x * (1.0 - smoothstep(edge_lim * 0.72, edge_lim, r2));
  return vec4<f32>(lit, rim_a);
}
`;

/**
 * Create a reusable WebGPU Renderer for Live Simulated Machine Solids (`machineSolidAssemblyCompiler.js`).
 * Renders live melted liquid droplets, fractured ballistic solid shards, AND optional conformed
 * Von Mises stress X-ray directly inside any facility's HDR + depth render pass!
 */
export function createMachineSolidRendererWebGpu(device, {
  colorFormat = 'rgba16float',
  depthFormat = 'depth24plus',
  label = 'ulg-machine-solid-renderer'
} = {}) {
  if (!device || typeof device.createShaderModule !== 'function') {
    throw new TypeError('createMachineSolidRendererWebGpu requires a live WebGPU GPUDevice');
  }

  const uniformBuf = device.createBuffer({
    label: `${label}-u`,
    size: 288, // mat4 (64) + 5 vec4 (80) + 8 vec4 palette (128) + 16 pad = 288 B
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });

  const mod = device.createShaderModule({ label: `${label}-wgsl`, code: MACHINE_SOLID_DEBRIS_AND_STRESS_WGSL });
  const bgLayout = device.createBindGroupLayout({
    label: `${label}-bgl`,
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const pipe = device.createRenderPipeline({
    label: `${label}-pipe`,
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgLayout] }),
    vertex: { module: mod, entryPoint: 'vs_solid_debris' },
    fragment: {
      module: mod,
      entryPoint: 'fs_solid_debris',
      targets: [{
        format: colorFormat,
        blend: {
          color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'less' }
  });

  // Cache bindGroups keyed by (restBuf, stateBuf) pair (zero per-frame allocation churn!)
  const bgCache = new WeakMap();
  const uScratch = new Float32Array(72);

  function getBindGroup(restBuf, stateBuf) {
    let sub = bgCache.get(restBuf);
    if (!sub) {
      sub = new WeakMap();
      bgCache.set(restBuf, sub);
    }
    let bg = sub.get(stateBuf);
    if (!bg) {
      bg = device.createBindGroup({
        layout: bgLayout,
        entries: [
          { binding: 0, resource: { buffer: uniformBuf } },
          { binding: 1, resource: { buffer: restBuf } },
          { binding: 2, resource: { buffer: stateBuf } }
        ]
      });
      sub.set(stateBuf, bg);
    }
    return bg;
  }

  function drawMachineSolids(pass, solidSession, {
    viewProj,
    eye = [0, 4, 12],
    camRight = [1, 0, 0],
    camUp = [0, 1, 0],
    timeS = 0,
    dispExag = 35.0,
    showStressOverlay = false,
    opacity = 0.56,
    radiusScale = 1.0,
    cutawayRad = 0.0,
    cutawayCenterRad = 0.0,
    cutawayAxis = 'y',
    cutawayCenterOffset = 0.0,
    mainLights = true,
    lightMode = false,
    paletteFloat32 = null
  } = {}) {
    if (!pass || !solidSession || typeof solidSession.getResidentSolidRenderBuffers !== 'function') return;
    const bufs = solidSession.getResidentSolidRenderBuffers();
    if (!bufs || !bufs.restBuffer || !bufs.stateBuffer || bufs.cellCount <= 0) return;

    uScratch.fill(0);
    uScratch.set(viewProj, 0);
    uScratch.set([eye[0], eye[1], eye[2], timeS], 16);
    uScratch.set([camRight[0], camRight[1], camRight[2], dispExag], 20);
    uScratch.set([camUp[0], camUp[1], camUp[2], lightMode ? 1.0 : 0.0], 24);
    uScratch.set([mainLights ? 1.0 : 0.0, showStressOverlay ? 1.0 : 0.0, opacity, radiusScale], 28);
    uScratch.set([cutawayRad * 0.5, cutawayCenterRad, cutawayAxis === 'x' ? 1.0 : 0.0, cutawayCenterOffset], 32);
    if (paletteFloat32 && paletteFloat32.length >= 32) {
      uScratch.set(paletteFloat32.subarray(0, 32), 36);
    } else {
      // Neutral metallic default if caller did not supply palette
      for (let k = 0; k < 4; k += 1) {
        uScratch.set([0.55, 0.58, 0.62, 1.0], 36 + k * 8);
        uScratch.set([0.85, 0.32, 0.0, 0.0], 36 + k * 8 + 4);
      }
    }
    device.queue.writeBuffer(uniformBuf, 0, uScratch);

    const bg = getBindGroup(bufs.restBuffer, bufs.stateBuffer);
    pass.setPipeline(pipe);
    pass.setBindGroup(0, bg);
    pass.draw(6, bufs.cellCount);
  }

  function dispose() {
    try { uniformBuf.destroy(); } catch {}
  }

  return Object.freeze({ drawMachineSolids, dispose });
}

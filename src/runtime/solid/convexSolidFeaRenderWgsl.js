// Canonical Live 3D Deformable Tetrahedral FEA Stress-Mesh WebGPU Renderer
// (`src/runtime/solid/convexSolidFeaRenderWgsl.js`).
//
// Zero-copy vertex-pulling renderer consuming live resident GPU buffers from
// `createConvexSolidFeaSessionWebGpu()` (`nodeBuf`, `triIdxBuf`, `triTetBuf`, `tetOutBuf`):
//   - Displaces every boundary tetrahedral vertex directly on GPU by `rest + disp * dispExag`.
//   - Recomputes live deformed surface normals per triangle.
//   - Shades every facet with Cook-Torrance GGX PBR (`ULG_MATERIAL_PBR_WGSL`), Von Mises
//     yield-ratio colormap (`sigma_vm / sigma_yield`), live Planck blackbody incandescence
//     from nodal Fourier temperature, and crisp barycentric tetrahedral wireframe edges.
//   - Strictly <= 4 read-only storage buffers and zero per-frame buffer/bindGroup churn!

import { ULG_MATERIAL_PBR_WGSL } from '../../visualization/ulgMaterialPbrWgsl.js';

export const CONVEX_SOLID_FEA_RENDER_WGSL = /* wgsl */ `
${ULG_MATERIAL_PBR_WGSL}

struct FeaRenderUniforms {
  view_proj: mat4x4<f32>,
  // xyz = camera world pos, w = time_s
  cam_pos: vec4<f32>,
  // xyz = world offset, w = uniform display scale
  xform: vec4<f32>,
  // x = disp_exag, y = opacity, z = wire_gain, w = yield_mpa_ref
  viz: vec4<f32>,
  // x = main_lights (0/1), y = light_mode (0/1), z = melt_temp_k, w = stress_scale_boost
  env: vec4<f32>,
  // x = cutaway_half_rad, y = cutaway_center_rad, z = axis_mode (0=y-vert, 1=x-horiz), w = cutaway_enabled
  cutaway: vec4<f32>,
};

struct FeaNode {
  rest_m: vec4<f32>,
  disp_t: vec4<f32>,
  bc_aux: vec4<f32>,
};

struct TetStress {
  von_mises_mpa: f32,
  hoop_stress_mpa: f32,
  yield_ratio: f32,
  strain_energy_j: f32,
};

@group(0) @binding(0) var<uniform> u: FeaRenderUniforms;
@group(0) @binding(1) var<storage, read> nodes: array<FeaNode>;
@group(0) @binding(2) var<storage, read> tri_idx: array<vec4<u32>>;
@group(0) @binding(3) var<storage, read> tri_tet: array<u32>;
@group(0) @binding(4) var<storage, read> tet_stress: array<TetStress>;

struct FeaVsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) world_pos: vec3<f32>,
  @location(1) world_n: vec3<f32>,
  @location(2) bary: vec3<f32>,
  // x = yield_ratio, y = von_mises_mpa, z = temp_k, w = face_tag_f32
  @location(3) metrics: vec4<f32>,
};

fn fea_stress_palette(yr: f32) -> vec3<f32> {
  // Smooth continuous engineering Von Mises yield-ratio colormap (linear RGB):
  // 0.00 -> deep cobalt blue, 0.25 -> cyan-teal, 0.50 -> emerald, 0.75 -> amber, >= 1.0 -> crimson
  let t = clamp(yr, 0.0, 1.25);
  let c0 = vec3<f32>(0.04, 0.14, 0.42);
  let c1 = vec3<f32>(0.03, 0.45, 0.58);
  let c2 = vec3<f32>(0.12, 0.64, 0.22);
  let c3 = vec3<f32>(0.88, 0.52, 0.04);
  let c4 = vec3<f32>(0.96, 0.08, 0.04);
  if (t < 0.25) {
    return mix(c0, c1, t / 0.25);
  }
  if (t < 0.50) {
    return mix(c1, c2, (t - 0.25) / 0.25);
  }
  if (t < 0.78) {
    return mix(c2, c3, (t - 0.50) / 0.28);
  }
  return mix(c3, c4, clamp((t - 0.78) / 0.30, 0.0, 1.0));
}

@vertex
fn vs_fea_mesh(@builtin(vertex_index) vid: u32) -> FeaVsOut {
  let tid = vid / 3u;
  let corner = vid % 3u;
  let ti = tri_idx[tid];

  let n0 = nodes[ti.x];
  let n1 = nodes[ti.y];
  let n2 = nodes[ti.z];

  let sc = u.xform.w;
  let exag = u.viz.x;
  let off = u.xform.xyz;

  let p0 = off + (n0.rest_m.xyz + n0.disp_t.xyz * exag) * sc;
  let p1 = off + (n1.rest_m.xyz + n1.disp_t.xyz * exag) * sc;
  let p2 = off + (n2.rest_m.xyz + n2.disp_t.xyz * exag) * sc;

  let e1 = p1 - p0;
  let e2 = p2 - p0;
  let cross_n = cross(e1, e2);
  let n_len = length(cross_n);
  let wn = select(vec3<f32>(0.0, 1.0, 0.0), cross_n / n_len, n_len > 1e-8);

  var wp = p0;
  var temp_k = n0.disp_t.w;
  var bary = vec3<f32>(1.0, 0.0, 0.0);
  if (corner == 1u) {
    wp = p1;
    temp_k = n1.disp_t.w;
    bary = vec3<f32>(0.0, 1.0, 0.0);
  } else if (corner == 2u) {
    wp = p2;
    temp_k = n2.disp_t.w;
    bary = vec3<f32>(0.0, 0.0, 1.0);
  }

  let tet_id = tri_tet[tid];
  let ts = tet_stress[tet_id];
  let yr_eff = ts.yield_ratio * max(0.5, u.env.w);

  var out: FeaVsOut;
  out.clip_pos = u.view_proj * vec4<f32>(wp, 1.0);
  out.world_pos = wp;
  out.world_n = wn;
  out.bary = bary;
  out.metrics = vec4<f32>(yr_eff, ts.von_mises_mpa, temp_k, f32(ti.w));
  return out;
}

@fragment
fn fs_fea_mesh(in: FeaVsOut) -> @location(0) vec4<f32> {
  // Respect facility cutaway window so the FEA overlay never blocks the front cutaway view!
  if (u.cutaway.w > 0.5 && u.cutaway.x > 0.01) {
    let rel = in.world_pos - u.xform.xyz;
    if (u.cutaway.z < 0.5) {
      // Vertical Y-axis cylinder cutaway centered at cutaway_center_rad (default +Z = PI/2)
      let ang = atan2(rel.z, rel.x);
      var da = ang - u.cutaway.y;
      da = atan2(sin(da), cos(da));
      if (abs(da) < u.cutaway.x) { discard; }
    } else {
      // Horizontal X-axis boiler cylinder cutaway facing viewer (+Z)
      let ang = atan2(rel.z, rel.y - 3.05);
      var da = ang - u.cutaway.y;
      da = atan2(sin(da), cos(da));
      if (abs(da) < u.cutaway.x) { discard; }
    }
  }
  let v = normalize(u.cam_pos.xyz - in.world_pos);
  var n = normalize(in.world_n);
  if (dot(n, v) < 0.0) { n = -n; }

  let yr = in.metrics.x;
  let temp_k = in.metrics.z;
  let is_inner = in.metrics.w > 0.5 && in.metrics.w < 1.5;

  let base_col = fea_stress_palette(yr);
  let light_gain = mix(0.26, 1.0, u.env.x);
  let key_l = normalize(vec3<f32>(0.55, 0.78, 0.35));
  let rim_l = normalize(vec3<f32>(-0.62, 0.38, -0.68));

  let f0 = vec3<f32>(0.16, 0.19, 0.22);
  let roughness = select(0.32, 0.42, is_inner);
  let metallic = 0.25;

  let direct =
    ulg_pbr_direct(n, v, key_l, base_col, f0, metallic, roughness, vec3<f32>(2.4, 2.35, 2.25) * light_gain) +
    ulg_pbr_direct(n, v, rim_l, base_col, f0, metallic, roughness, vec3<f32>(0.9, 1.05, 1.25) * light_gain);
  let env_c = ulg_pbr_env_hemi(
    n, v, base_col, f0, metallic, roughness,
    vec3<f32>(0.30, 0.42, 0.62) * light_gain,
    vec3<f32>(0.22, 0.25, 0.30) * light_gain,
    vec3<f32>(0.10, 0.11, 0.14) * light_gain
  );

  // Subtle translucent Fresnel glow + crisp barycentric tetrahedral wireframe edges
  let ndv = clamp(dot(n, v), 0.0, 1.0);
  let rim = pow(clamp(1.0 - ndv, 0.0, 1.0), 2.2);
  let min_b = min(in.bary.x, min(in.bary.y, in.bary.z));
  let wire = 1.0 - smoothstep(0.015, 0.065, min_b);
  let wire_col = mix(vec3<f32>(0.38, 0.85, 0.98), vec3<f32>(1.0, 0.36, 0.18), clamp(yr, 0.0, 1.0));

  // Real physical Planck thermal incandescence from nodal Fourier temperature
  let thermal = ulg_thermal_emission_lin(temp_k, 0.0) * 0.55;

  // Continuous yield-exceedance stress warning emission when local tetrahedron exceeds 88% yield strength
  let yield_alert = smoothstep(0.88, 1.05, yr);
  let col = direct + env_c + base_col * (0.28 + rim * 0.65) + wire_col * (wire * u.viz.z) + thermal + vec3<f32>(1.35, 0.22, 0.06) * yield_alert;

  let alpha = clamp(u.viz.y + wire * 0.42 + rim * 0.22 + yield_alert * 0.18, 0.12, 0.92);
  return vec4<f32>(col * alpha, alpha);
}
`;

/**
 * Create a reusable WebGPU Live Deformable 3D Tetrahedral FEA Mesh Renderer.
 * Draws directly into any existing HDR + depth render pass with zero per-frame allocations!
 */
export function createConvexSolidFeaRenderer(device, {
  hdrFormat = 'rgba16float',
  depthFormat = 'depth24plus',
  label = 'ulg-fea-mesh-renderer'
} = {}) {
  if (!device || typeof device.createRenderPipeline !== 'function') {
    throw new TypeError('createConvexSolidFeaRenderer requires a live WebGPU GPUDevice');
  }

  const uniformBuf = device.createBuffer({
    label: `${label}-u`,
    size: 144,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
  });

  const bgLayout = device.createBindGroupLayout({
    label: `${label}-bgl`,
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });

  const mod = device.createShaderModule({ label: `${label}-wgsl`, code: CONVEX_SOLID_FEA_RENDER_WGSL });
  const pipeline = device.createRenderPipeline({
    label: `${label}-pipe`,
    layout: device.createPipelineLayout({ bindGroupLayouts: [bgLayout] }),
    vertex: { module: mod, entryPoint: 'vs_fea_mesh' },
    fragment: {
      module: mod,
      entryPoint: 'fs_fea_mesh',
      targets: [{
        format: hdrFormat,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: depthFormat, depthWriteEnabled: false, depthCompare: 'less-equal' }
  });

  const bgMap = new WeakMap();
  const uScratch = new Float32Array(36);

  function getBindGroup(res) {
    let bg = bgMap.get(res.nodeBuf);
    if (!bg) {
      bg = device.createBindGroup({
        label: `${label}-bg`,
        layout: bgLayout,
        entries: [
          { binding: 0, resource: { buffer: uniformBuf } },
          { binding: 1, resource: { buffer: res.nodeBuf } },
          { binding: 2, resource: { buffer: res.triIdxBuf } },
          { binding: 3, resource: { buffer: res.triTetBuf } },
          { binding: 4, resource: { buffer: res.tetOutBuf } }
        ]
      });
      bgMap.set(res.nodeBuf, bg);
    }
    return bg;
  }

  /**
   * Upload uniforms and draw a live `createConvexSolidFeaSessionWebGpu` inside `renderPass`.
   * Returns true if a valid FEA mesh was drawn.
   */
  function drawFeaSession(renderPass, feaSession, {
    viewProj,
    eye,
    timeS = 0,
    offset = [0, 0, 0],
    scale = 1.0,
    dispExag = 80.0,
    opacity = 0.42,
    wireGain = 0.72,
    stressScaleBoost = 1.0,
    mainLights = true,
    lightMode = false,
    cutawayRad = 0.0,
    cutawayCenterRad = Math.PI * 0.5,
    cutawayAxis = 'y'
  } = {}) {
    if (!renderPass || !feaSession || typeof feaSession.getResidentFeaRenderBuffers !== 'function') return false;
    const res = feaSession.getResidentFeaRenderBuffers();
    if (!res || !(res.triCount > 0)) return false;

    uScratch.set(viewProj, 0);
    uScratch[16] = eye[0]; uScratch[17] = eye[1]; uScratch[18] = eye[2]; uScratch[19] = timeS;
    uScratch[20] = offset[0]; uScratch[21] = offset[1]; uScratch[22] = offset[2]; uScratch[23] = scale;
    uScratch[24] = dispExag; uScratch[25] = opacity; uScratch[26] = wireGain; uScratch[27] = res.yieldMPa || 250.0;
    uScratch[28] = mainLights ? 1.0 : 0.0; uScratch[29] = lightMode ? 1.0 : 0.0; uScratch[30] = res.meltTempK || 1700.0; uScratch[31] = stressScaleBoost;
    uScratch[32] = Math.max(0.0, cutawayRad * 0.5);
    uScratch[33] = cutawayCenterRad;
    uScratch[34] = cutawayAxis === 'x' ? 1.0 : 0.0;
    uScratch[35] = cutawayRad > 0.02 ? 1.0 : 0.0;
    device.queue.writeBuffer(uniformBuf, 0, uScratch);

    renderPass.setPipeline(pipeline);
    renderPass.setBindGroup(0, getBindGroup(res));
    renderPass.draw(res.triCount * 3);
    return true;
  }

  function dispose() {
    try { uniformBuf.destroy(); } catch {}
  }

  return Object.freeze({ drawFeaSession, dispose });
}

/**
 * @file sodiumWaterLabApp.js
 * @brief Zero-Readback Interactive 3D WebGPU Reacting Sodium-Water Lab App.
 *
 * Pure WebGPU + Pure DOM (zero Three.js, zero CDNs, pure textContent DOM):
 *   - Drives `ulg-core/runtime/sodiumWaterGpuEngine.js` directly on a single GPUDevice
 *   - Renders 10K - 262K instanced 3D PBR-lit spheres directly from `p_soa`
 *     (0 CPU particle readbacks per frame!) with analytic sphere normals,
 *     Blinn-Phong + Fresnel rim lighting, emissive blackbody glow, depth fog,
 *     and `depth24plus` hardware depth testing
 *   - Renders 3D glass tank wireframe (`[0, 3]^3 m`), floor reference grid,
 *     and `1.0 m` / `2.0 m` elevation ticks
 *   - Live `.esk -> ulg_sodium_water_emitter.wasm -> WGSL` hot-swap editor
 */

import {
  createSodiumWaterGpuEngine,
  SW_CONSTANTS,
} from '../../ulg-core/runtime/sodiumWaterGpuEngine.js';

const isViteProd = Boolean(import.meta.env && import.meta.env.PROD);

function resolveLabAssetUrls() {
  if (isViteProd) {
    return {
      emitterUrl: new URL('../../service-assets/eshkol/ulg_sodium_water_emitter.mjs', document.baseURI).href,
      wgslF32Url: new URL('../../service-assets/eshkol/sodium_water_f32.wgsl', document.baseURI).href,
      wgslSf64Url: new URL('../../service-assets/eshkol/sodium_water_sf64.wgsl', document.baseURI).href,
      eskUrl: new URL('../../service-assets/eshkol/sodium_water_multimat.esk', document.baseURI).href,
    };
  }
  return {
    emitterUrl: new URL('../../ulg-core/generated/ulg_sodium_water_emitter.mjs', import.meta.url).href,
    wgslF32Url: new URL('../../ulg-core/generated/sodium_water_f32.wgsl', import.meta.url).href,
    wgslSf64Url: new URL('../../ulg-core/generated/sodium_water_sf64.wgsl', import.meta.url).href,
    eskUrl: new URL('../../ulg-core/operators/sodium_water_multimat.esk', import.meta.url).href,
  };
}

const CANONICAL_SODIUM_WATER_ESK_FALLBACK = `;; Canonical Multi-Material Reacting Sodium-Water Physics (NIST-JANAF SRD 69)
;; 2 Na(s/l) + 2 H2O(l) -> 2 NaOH(s/aq) + H2(g), DeltaH_rxn = -280,200 J/mol

(define (sw-arrhenius-rate T_k A_rxn Ea_R)
  (let* ((t_safe (max T_k 200.0))
         (arg (max -60.0 (min 40.0 (- (/ Ea_R t_safe))))))
    (* A_rxn (exp arg))))

(define (sw-water-tait-pressure J K_w)
  (let* ((j_clamped (min 2.0 (max 0.5 J))))
    (* (/ K_w 7.0) (- (expt (/ 1.0 j_clamped) 7.0) 1.0))))

(define (sw-sodium-iso-pressure J K_na)
  (* K_na (* (- J 1.0) J)))

(define (sw-gas-ideal-pressure rho_g R_spec T_k)
  (* rho_g (* R_spec T_k)))

(define (sw-thermal-diffusivity k_th rho cp)
  (/ k_th (max (* rho cp) 1.0)))

(define (sw-h2-flare-rate T_k T_ign A_flare)
  (let* ((excess (max 0.0 (- T_k T_ign)))
         (u (min 1.0 (/ excess 250.0))))
    (* A_flare (* u u))))
`;

const RENDER_SPHERES_WGSL = /* wgsl */ `
struct RenderUniforms {
  view_proj: mat4x4<f32>,
  cam_right: vec4<f32>,
  cam_up: vec4<f32>,
  cam_pos: vec4<f32>,
  bg_fog: vec4<f32>,
  render_cfg: vec4<f32>, // x=base_radius, y=cap_f32, z=is_light_theme, w=time_s
  cap_u32: vec4<u32>,    // x=cap
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;

struct VsOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) color_em: vec4<f32>,
  @location(2) mat_aux: vec4<f32>, // x=f_na, y=is_gas, z=dist_cam, w=temp_norm
};

@vertex
fn vs_spheres(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> VsOut {
  var out: VsOut;
  let cap = ru.cap_u32.x;
  if (iid >= cap) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.color_em = vec4<f32>(0.0);
    out.mat_aux = vec4<f32>(0.0);
    return out;
  }

  let pm = p_soa[iid];
  if (pm.w <= 0.0) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.color_em = vec4<f32>(0.0);
    out.mat_aux = vec4<f32>(0.0);
    return out;
  }

  let vt = p_soa[cap + iid];
  let sp = p_soa[2u * cap + iid];
  let ph = p_soa[3u * cap + iid];
  let vis = p_soa[10u * cap + iid];

  let inv_m = 1.0 / max(pm.w, 1.0e-9);
  let f_na = clamp(sp.x * inv_m, 0.0, 1.0);
  let f_h2 = clamp(sp.w * inv_m, 0.0, 1.0);
  let av = clamp(ph.y, 0.0, 1.0);
  let is_gas = clamp(f_h2 * 55.0 + av * 0.90, 0.0, 1.0);
  let q_norm = clamp(ph.w / max(pm.w * 8.0e4, 1.0), 0.0, 1.0);
  let t_glow = clamp((vt.w - 365.0) / 520.0, 0.0, 1.0);
  let em = clamp(max(vis.w, max(t_glow, q_norm)), 0.0, 1.0);

  // Quad corners (-1,-1), (1,-1), (1,1), (-1,-1), (1,1), (-1,1)
  var uv = vec2<f32>(-1.0, -1.0);
  if (vid == 1u) { uv = vec2<f32>(1.0, -1.0); }
  else if (vid == 2u || vid == 4u) { uv = vec2<f32>(1.0, 1.0); }
  else if (vid == 5u) { uv = vec2<f32>(-1.0, 1.0); }

  let radius = ru.render_cfg.x * (1.0 + 0.78 * is_gas + 0.55 * em);
  let world_pos = pm.xyz + (ru.cam_right.xyz * uv.x + ru.cam_up.xyz * uv.y) * radius;
  let dist_cam = length(pm.xyz - ru.cam_pos.xyz);

  // Blend hot reacting/molten particles toward incandescent orange-gold-white blackbody
  let bb_lo = vec3<f32>(1.0, 0.34, 0.04);
  let bb_mid = vec3<f32>(1.0, 0.74, 0.16);
  let bb_hi = vec3<f32>(1.0, 0.96, 0.82);
  let bb = select(mix(bb_mid, bb_hi, (em - 0.5) * 2.0), mix(bb_lo, bb_mid, em * 2.0), em < 0.5);
  let col_out = mix(vis.rgb, bb, clamp(em * 1.15, 0.0, 1.0));

  out.clip_pos = ru.view_proj * vec4<f32>(world_pos, 1.0);
  out.uv = uv;
  out.color_em = vec4<f32>(col_out, em);
  out.mat_aux = vec4<f32>(f_na, is_gas, dist_cam, clamp((vt.w - 293.0) / 1000.0, 0.0, 1.0));
  return out;
}

@fragment
fn fs_spheres(in: VsOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) {
    discard;
  }

  let nz = sqrt(max(0.0, 1.0 - r2));
  let n_view = normalize(vec3<f32>(in.uv.x, in.uv.y, nz));
  let v_view = vec3<f32>(0.0, 0.0, 1.0);

  let l_key = normalize(vec3<f32>(0.52, 0.74, 0.42));
  let l_fill = normalize(vec3<f32>(-0.58, 0.36, 0.35));
  let l_rim = normalize(vec3<f32>(0.0, -0.45, -0.89));

  let base_rgb = in.color_em.rgb;
  let em = in.color_em.w;
  let f_na = in.mat_aux.x;
  let is_gas = in.mat_aux.y;
  let dist_cam = in.mat_aux.z;
  let is_light = ru.render_cfg.z;

  // Hemisphere diffuse + wrapped lighting for crisp spherical volume
  let ndl_key = max(dot(n_view, l_key), 0.0);
  let ndl_fill = max(dot(n_view, l_fill), 0.0);
  let ndl_hemi = 0.5 + 0.5 * n_view.y;
  let amb_base = mix(0.22, 0.36, is_light);
  let diff = amb_base + 0.76 * ndl_key + 0.24 * ndl_fill + 0.14 * ndl_hemi;

  // Blinn-Phong specular (metallic Na + glossy H2O, soft gas puffs)
  let h_key = normalize(l_key + v_view);
  let shininess = mix(mix(56.0, 42.0, f_na), 10.0, is_gas);
  let spec_pow = pow(max(dot(n_view, h_key), 0.0), shininess);
  let spec_strength = mix(mix(0.45, 0.85, f_na), 0.12, is_gas);
  let spec_col = mix(vec3<f32>(0.92, 0.96, 1.0), base_rgb * 0.65 + vec3<f32>(0.35), f_na);

  // Fresnel rim glow for liquid depth and buoyant gas halo
  let fresnel = pow(1.0 - nz, 3.0);
  let rim_col = mix(vec3<f32>(0.38, 0.72, 1.0), vec3<f32>(0.78, 0.96, 1.0), is_gas);
  let rim_gain = mix(0.32, 0.55, is_gas) * (1.0 - 0.45 * is_light);
  let back_bounce = max(dot(n_view, l_rim), 0.0) * 0.10;

  var lit = base_rgb * (diff + back_bounce) + spec_col * (spec_pow * spec_strength) + rim_col * (fresnel * rim_gain);

  // Incandescent blackbody emission boost at the active Na + H2O reaction front
  if (em > 0.005) {
    let core = 0.62 + 0.48 * nz;
    let glow = base_rgb * (1.15 + 1.55 * em) * core;
    lit = mix(lit, glow, clamp(em * 1.15, 0.0, 1.0)) + vec3<f32>(1.0, 0.55, 0.18) * (em * em * 0.42 * nz);
  }

  // Subtle atmospheric depth fog toward canvas clear color
  let fog_t = clamp((dist_cam - 4.8) / 13.0, 0.0, 0.42);
  lit = mix(lit, ru.bg_fog.rgb, fog_t);

  // Soft filmic tone curve to preserve bright fiery cores without harsh clipping
  let tone = (lit * (2.51 * lit + 0.03)) / (lit * (2.43 * lit + 0.59) + 0.14);
  return vec4<f32>(clamp(tone, vec3<f32>(0.0), vec3<f32>(1.0)), 1.0);
}
`;

const RENDER_GLOW_WGSL = /* wgsl */ `
struct RenderUniforms {
  view_proj: mat4x4<f32>,
  cam_right: vec4<f32>,
  cam_up: vec4<f32>,
  cam_pos: vec4<f32>,
  bg_fog: vec4<f32>,
  render_cfg: vec4<f32>,
  cap_u32: vec4<u32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;
@group(0) @binding(1) var<storage, read> p_soa: array<vec4<f32>>;

struct GlowOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) glow_rgba: vec4<f32>,
};

@vertex
fn vs_glow(@builtin(vertex_index) vid: u32, @builtin(instance_index) iid: u32) -> GlowOut {
  var out: GlowOut;
  let cap = ru.cap_u32.x;
  if (iid >= cap) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.glow_rgba = vec4<f32>(0.0);
    return out;
  }
  let pm = p_soa[iid];
  if (pm.w <= 0.0) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.glow_rgba = vec4<f32>(0.0);
    return out;
  }

  let vt = p_soa[cap + iid];
  let sp = p_soa[2u * cap + iid];
  let ph = p_soa[3u * cap + iid];
  let vis = p_soa[10u * cap + iid];

  let inv_m = 1.0 / max(pm.w, 1.0e-9);
  let f_h2 = clamp(sp.w * inv_m, 0.0, 1.0);
  let av = clamp(ph.y, 0.0, 1.0);
  let q_norm = clamp(ph.w / max(pm.w * 7.5e4, 1.0), 0.0, 1.0);
  let t_glow = clamp((vt.w - 375.0) / 520.0, 0.0, 1.0);
  let em = clamp(max(vis.w, max(t_glow, q_norm)), 0.0, 1.0);
  let gas_vis = clamp(f_h2 * 65.0 + av * 0.85, 0.0, 1.0);

  if (em < 0.03 && gas_vis < 0.08) {
    out.clip_pos = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.glow_rgba = vec4<f32>(0.0);
    return out;
  }

  var uv = vec2<f32>(-1.0, -1.0);
  if (vid == 1u) { uv = vec2<f32>(1.0, -1.0); }
  else if (vid == 2u || vid == 4u) { uv = vec2<f32>(1.0, 1.0); }
  else if (vid == 5u) { uv = vec2<f32>(-1.0, 1.0); }

  let cap_gain = clamp(pow(10000.0 / max(ru.render_cfg.y, 1000.0), 0.36), 0.32, 1.0);
  let is_light = ru.render_cfg.z;
  let fire_lo = vec3<f32>(1.0, 0.28, 0.02);
  let fire_mid = vec3<f32>(1.0, 0.56, 0.06);
  let fire_hi = vec3<f32>(1.0, 0.90, 0.48);
  let fire_col = select(mix(fire_mid, fire_hi, (em - 0.55) / 0.45), mix(fire_lo, fire_mid, em / 0.55), em < 0.55);
  let plume_col = mix(vec3<f32>(0.42, 0.88, 1.0), vec3<f32>(0.84, 0.96, 1.0), av);

  let w_fire = em;
  let w_plume = gas_vis * (1.0 - 0.80 * em);
  let col = (fire_col * w_fire + plume_col * (w_plume * 0.55)) / max(w_fire + w_plume * 0.55, 1.0e-5);
  let alpha = clamp((w_fire * 0.58 + w_plume * 0.24) * cap_gain * (1.0 - 0.20 * is_light), 0.0, 0.68);

  let radius = ru.render_cfg.x * (2.10 + 2.40 * w_fire + 1.85 * gas_vis);
  let world_pos = pm.xyz + (ru.cam_right.xyz * uv.x + ru.cam_up.xyz * uv.y) * radius;

  out.clip_pos = ru.view_proj * vec4<f32>(world_pos, 1.0);
  out.uv = uv;
  out.glow_rgba = vec4<f32>(col, alpha);
  return out;
}

@fragment
fn fs_glow(in: GlowOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) {
    discard;
  }
  let falloff = pow(1.0 - r2, 1.65);
  let a = in.glow_rgba.a * falloff;
  return vec4<f32>(in.glow_rgba.rgb * a, a);
}
`;

const RENDER_LINES_WGSL = /* wgsl */ `
struct RenderUniforms {
  view_proj: mat4x4<f32>,
  cam_right: vec4<f32>,
  cam_up: vec4<f32>,
  cam_pos: vec4<f32>,
  bg_fog: vec4<f32>,
  render_cfg: vec4<f32>,
  cap_u32: vec4<u32>,
};

@group(0) @binding(0) var<uniform> ru: RenderUniforms;

struct LineIn {
  @location(0) pos: vec3<f32>,
  @location(1) kind: f32, // 0=floor grid, 1=tank edges, 2=water 1m tick, 3=plume 2m tick
};

struct LineOut {
  @builtin(position) clip_pos: vec4<f32>,
  @location(0) color: vec4<f32>,
};

@vertex
fn vs_lines(in: LineIn) -> LineOut {
  var out: LineOut;
  out.clip_pos = ru.view_proj * vec4<f32>(in.pos, 1.0);
  let is_light = ru.render_cfg.z;
  var col = mix(vec3<f32>(0.14, 0.23, 0.36), vec3<f32>(0.73, 0.79, 0.87), is_light);
  if (in.kind > 2.5) {
    // 2.0 m buoyant plume gauge tick
    col = mix(vec3<f32>(0.22, 0.80, 0.94), vec3<f32>(0.03, 0.56, 0.75), is_light);
  } else if (in.kind > 1.5) {
    // 1.0 m initial water line tick
    col = mix(vec3<f32>(0.20, 0.56, 0.92), vec3<f32>(0.07, 0.42, 0.78), is_light);
  } else if (in.kind > 0.5) {
    // Glass tank 3m x 3m x 3m wireframe edges
    col = mix(vec3<f32>(0.34, 0.50, 0.72), vec3<f32>(0.36, 0.47, 0.62), is_light);
  }
  out.color = vec4<f32>(col, 1.0);
  return out;
}

@fragment
fn fs_lines(in: LineOut) -> @location(0) vec4<f32> {
  return in.color;
}
`;

function mat4PerspectiveWebGpu(fovYRad, aspect, near, far) {
  const f = 1.0 / Math.tan(fovYRad * 0.5);
  const nf = 1.0 / (near - far);
  const out = new Float32Array(16);
  out[0] = f / Math.max(aspect, 0.01);
  out[5] = f;
  out[10] = far * nf;
  out[11] = -1.0;
  out[14] = far * near * nf;
  return out;
}

function mat4LookAt(eye, target, up) {
  let zx = eye[0] - target[0];
  let zy = eye[1] - target[1];
  let zz = eye[2] - target[2];
  const zLen = Math.hypot(zx, zy, zz) || 1.0;
  zx /= zLen;
  zy /= zLen;
  zz /= zLen;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  const xLen = Math.hypot(xx, xy, xz) || 1.0;
  xx /= xLen;
  xy /= xLen;
  xz /= xLen;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  const out = new Float32Array(16);
  out[0] = xx;
  out[1] = yx;
  out[2] = zx;
  out[3] = 0;

  out[4] = xy;
  out[5] = yy;
  out[6] = zy;
  out[7] = 0;

  out[8] = xz;
  out[9] = yz;
  out[10] = zz;
  out[11] = 0;

  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;

  return {
    view: out,
    right: [xx, xy, xz],
    up: [yx, yy, yz],
  };
}

function mat4Mul(a, b) {
  const out = new Float32Array(16);
  for (let col = 0; col < 4; col += 1) {
    const b0 = b[col * 4 + 0];
    const b1 = b[col * 4 + 1];
    const b2 = b[col * 4 + 2];
    const b3 = b[col * 4 + 3];
    for (let row = 0; row < 4; row += 1) {
      out[col * 4 + row] =
        a[0 * 4 + row] * b0 +
        a[1 * 4 + row] * b1 +
        a[2 * 4 + row] * b2 +
        a[3 * 4 + row] * b3;
    }
  }
  return out;
}

function buildTankWireframeGeometry() {
  const verts = [];
  const pushSeg = (ax, ay, az, bx, by, bz, kind) => {
    verts.push(ax, ay, az, kind, bx, by, bz, kind);
  };

  // Floor reference grid at y = 0.0 spanning [0, 3] x [0, 3] every 0.5 m
  for (let i = 0; i <= 6; i += 1) {
    const t = i * 0.5;
    const isEdge = i === 0 || i === 6 ? 1.0 : 0.0;
    pushSeg(t, 0.0, 0.0, t, 0.0, 3.0, isEdge);
    pushSeg(0.0, 0.0, t, 3.0, 0.0, t, isEdge);
  }

  // 3m x 3m x 3m glass tank vertical pillars & top rim
  const corners = [
    [0, 0],
    [3, 0],
    [3, 3],
    [0, 3],
  ];
  for (const [cx, cz] of corners) {
    pushSeg(cx, 0.0, cz, cx, 3.0, cz, 1.0);
  }
  for (let i = 0; i < 4; i += 1) {
    const [ax, az] = corners[i];
    const [bx, bz] = corners[(i + 1) % 4];
    pushSeg(ax, 3.0, az, bx, 3.0, bz, 1.0);
  }

  // Water surface 1.0 m tick band (short ticks on corners + faint back/side ticks)
  const tick = 0.24;
  for (const [cx, cz] of corners) {
    const dx = cx === 0 ? tick : -tick;
    const dz = cz === 0 ? tick : -tick;
    pushSeg(cx, 1.0, cz, cx + dx, 1.0, cz, 2.0);
    pushSeg(cx, 1.0, cz, cx, 1.0, cz + dz, 2.0);
    // 2.0 m plume elevation gauge ticks
    pushSeg(cx, 2.0, cz, cx + dx, 2.0, cz, 3.0);
    pushSeg(cx, 2.0, cz, cx, 2.0, cz + dz, 3.0);
  }

  return new Float32Array(verts);
}

function formatSci(val) {
  if (!Number.isFinite(val)) return 'NaN';
  if (val === 0) return '0.00e+0';
  return val.toExponential(2);
}

function formatSciShort(val) {
  if (!Number.isFinite(val)) return 'NaN';
  if (val === 0) return '0';
  return val.toExponential(1);
}

function particleBaseRadius(cap) {
  const r = 0.056 * Math.pow(10000.0 / Math.max(cap, 1000), 0.30);
  return Math.max(0.018, Math.min(0.068, r));
}

async function fetchTextSafe(url) {
  try {
    const resp = await fetch(url, { credentials: 'same-origin' });
    if (!resp.ok) return null;
    return await resp.text();
  } catch (_err) {
    return null;
  }
}

async function initSodiumWaterLabApp() {
  const byId = (id) => document.getElementById(id);
  const canvas = byId('sw-canvas');
  const errorBanner = byId('sw-error-banner');
  const errorBannerMsg = byId('sw-error-banner-msg');
  const errorDismissBtn = byId('sw-error-dismiss-btn');
  const hudAdapter = byId('hud-adapter');
  const hudMode = byId('hud-mode');
  const hudBuf = byId('hud-buf');

  const kpiFps = byId('kpi-fps');
  const kpiSimHz = byId('kpi-sim-hz');
  const kpiRt = byId('kpi-rt');
  const kpiTime = byId('kpi-time');
  const kpiTmax = byId('kpi-tmax');
  const kpiNaoh = byId('kpi-naoh');
  const kpiH2 = byId('kpi-h2');
  const kpiSteam = byId('kpi-steam');
  const kpiPlume = byId('kpi-plume');
  const kpiDm = byId('kpi-dm');
  const kpiElem = byId('kpi-elem');
  const kpiReadback = byId('kpi-readback');

  const btnPlay = byId('btn-play');
  const btnStep = byId('btn-step');
  const btnReset = byId('btn-reset');
  const btnTheme = byId('btn-theme');
  const rngRate = byId('rng-rate');
  const valRate = byId('val-rate');
  const eskTextarea = byId('sw-esk-source');
  const eskCompileBtn = byId('sw-esk-compile-btn');
  const eskResetBtn = byId('sw-esk-reset-btn');
  const eskStatus = byId('sw-esk-status');
  const eskSummaryBadge = byId('sw-esk-summary-badge');

  const capButtons = Array.from(document.querySelectorAll('.cap-btn'));
  const precButtons = Array.from(document.querySelectorAll('.prec-btn'));
  const rateButtons = Array.from(document.querySelectorAll('.rate-preset'));
  const listenerAc = new AbortController();

  function showError(msg) {
    if (errorBanner) {
      if (errorBannerMsg) {
        errorBannerMsg.textContent = msg;
      } else {
        errorBanner.textContent = msg;
      }
      errorBanner.classList.add('visible');
    }
  }

  function hideError() {
    if (errorBanner) {
      errorBanner.classList.remove('visible');
    }
  }

  function reportNonFatalError(prefix, err) {
    const detail = String(err && err.message ? err.message : err);
    if (eskStatus) {
      eskStatus.textContent = `${prefix}: ${detail}`;
      eskStatus.className = 'status-badge err';
    }
    if (eskSummaryBadge) {
      eskSummaryBadge.textContent = `${prefix} (prior pipeline active)`;
      eskSummaryBadge.className = 'status-badge err';
    }
  }

  if (errorDismissBtn) {
    errorDismissBtn.addEventListener('click', hideError, { signal: listenerAc.signal });
  }

  if (!navigator.gpu) {
    showError('WebGPU is unavailable in this browser. Please enable WebGPU (Chrome / Edge / Safari Technology Preview).');
    window.__ULG_SODIUM_WATER_LAB__ = Object.freeze({
      ready: false,
      error: 'WebGPU unavailable',
    });
    return;
  }

  const assets = resolveLabAssetUrls();
  const gpuErrors = [];
  let device = null;
  let adapterName = 'WebGPU GPU';

  try {
    let adapter = null;
    for (let attempt = 0; attempt < 10 && !adapter; attempt += 1) {
      adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter && attempt >= 4) {
        adapter = await navigator.gpu.requestAdapter();
      }
      if (!adapter) {
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
    }
    if (!adapter) {
      throw new Error('navigator.gpu.requestAdapter() returned null');
    }
    const info = adapter.info || {};
    adapterName = info.description || info.device || info.architecture || info.vendor || 'WebGPU GPU';
    device = await adapter.requestDevice();
    device.addEventListener(
      'uncapturederror',
      (ev) => {
        const msg = String(ev?.error?.message || ev?.error || 'unknown WebGPU error');
        gpuErrors.push(msg);
      },
      { signal: listenerAc.signal }
    );
  } catch (err) {
    showError(`WebGPU initialization failed: ${err?.message || err}`);
    window.__ULG_SODIUM_WATER_LAB__ = Object.freeze({
      ready: false,
      error: String(err?.message || err),
    });
    return;
  }

  if (hudAdapter) {
    hudAdapter.textContent = `WebGPU: ${adapterName}`;
  }

  // Load canonical .esk and pre-emitted WGSL sources in parallel (same-origin)
  const [fetchedEsk, fetchedF32Wgsl, fetchedSf64Wgsl] = await Promise.all([
    fetchTextSafe(assets.eskUrl),
    fetchTextSafe(assets.wgslF32Url),
    fetchTextSafe(assets.wgslSf64Url),
  ]);
  const canonicalEsk = fetchedEsk || CANONICAL_SODIUM_WATER_ESK_FALLBACK;
  if (eskTextarea) {
    eskTextarea.value = canonicalEsk;
  }

  const cachedWgsl = {
    f32: fetchedF32Wgsl || null,
    sf64: fetchedSf64Wgsl || null,
  };

  // Configure WebGPU canvas context (COPY_SRC enables live capturePng())
  const ctx = canvas.getContext('webgpu');
  const format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({
    device,
    format,
    alphaMode: 'opaque',
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
  });

  // Build render pipelines & static geometry once
  const renderUniformBytes = 160; // mat4 (64) + 5 x vec4 (80) + vec4<u32> (16)
  const renderUniformBuf = device.createBuffer({
    size: renderUniformBytes,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    label: 'sw-render-uniforms',
  });
  const renderUniformRaw = new ArrayBuffer(renderUniformBytes);
  const renderUniformF32 = new Float32Array(renderUniformRaw);
  const renderUniformU32 = new Uint32Array(renderUniformRaw);

  const lineVerts = buildTankWireframeGeometry();
  const lineVertexCount = lineVerts.length / 4;
  const lineVertBuf = device.createBuffer({
    size: lineVerts.byteLength,
    usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
    label: 'sw-tank-wireframe',
  });
  device.queue.writeBuffer(lineVertBuf, 0, lineVerts);

  const sphereMod = device.createShaderModule({ code: RENDER_SPHERES_WGSL, label: 'sw-spheres-mod' });
  const glowMod = device.createShaderModule({ code: RENDER_GLOW_WGSL, label: 'sw-glow-mod' });
  const lineMod = device.createShaderModule({ code: RENDER_LINES_WGSL, label: 'sw-lines-mod' });

  const spherePipeline = device.createRenderPipeline({
    label: 'sw-spheres-pipe',
    layout: 'auto',
    vertex: {
      module: sphereMod,
      entryPoint: 'vs_spheres',
    },
    fragment: {
      module: sphereMod,
      entryPoint: 'fs_spheres',
      targets: [{ format }],
    },
    primitive: {
      topology: 'triangle-list',
      cullMode: 'none',
    },
    depthStencil: {
      format: 'depth24plus',
      depthWriteEnabled: true,
      depthCompare: 'less',
    },
  });

  // Pass 2: Zero-readback additive fiery ignition corona + translucent H2/steam plume bloom
  const glowPipeline = device.createRenderPipeline({
    label: 'sw-glow-pipe',
    layout: 'auto',
    vertex: {
      module: glowMod,
      entryPoint: 'vs_glow',
    },
    fragment: {
      module: glowMod,
      entryPoint: 'fs_glow',
      targets: [
        {
          format,
          blend: {
            color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
            alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          },
        },
      ],
    },
    primitive: {
      topology: 'triangle-list',
      cullMode: 'none',
    },
    depthStencil: {
      format: 'depth24plus',
      depthWriteEnabled: false,
      depthCompare: 'always',
    },
  });

  const linePipeline = device.createRenderPipeline({
    label: 'sw-lines-pipe',
    layout: 'auto',
    vertex: {
      module: lineMod,
      entryPoint: 'vs_lines',
      buffers: [
        {
          arrayStride: 16,
          attributes: [
            { shaderLocation: 0, offset: 0, format: 'float32x3' },
            { shaderLocation: 1, offset: 12, format: 'float32' },
          ],
        },
      ],
    },
    fragment: {
      module: lineMod,
      entryPoint: 'fs_lines',
      targets: [{ format }],
    },
    primitive: {
      topology: 'line-list',
    },
    depthStencil: {
      format: 'depth24plus',
      depthWriteEnabled: true,
      depthCompare: 'less',
    },
  });

  const lineBindGroup = device.createBindGroup({
    label: 'bg-sw-lines',
    layout: linePipeline.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: renderUniformBuf } }],
  });

  // Depth texture (resized only when canvas backing size changes)
  let depthTex = null;
  let depthW = 0;
  let depthH = 0;

  function ensureCanvasAndDepthSize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const maxDim = Math.min(8192, Number(device?.limits?.maxTextureDimension2D) || 8192);
    const targetW = Math.min(maxDim, Math.max(320, Math.round((rect.width || 1280) * dpr)));
    const targetH = Math.min(maxDim, Math.max(240, Math.round((rect.height || 680) * dpr)));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    if (!depthTex || depthW !== canvas.width || depthH !== canvas.height) {
      if (depthTex) {
        try {
          depthTex.destroy();
        } catch (_ignore) {
          // Ignore already-destroyed depth texture
        }
      }
      depthW = canvas.width;
      depthH = canvas.height;
      depthTex = device.createTexture({
        size: [depthW, depthH],
        format: 'depth24plus',
        usage: GPUTextureUsage.RENDER_ATTACHMENT,
        label: 'sw-depth-tex',
      });
    }
  }

  // Camera state (3/4 elevated view of 3m x 3m x 3m tank showing air gap & rising plume)
  const DEFAULT_CAMERA = Object.freeze({
    yaw: 0.62,
    pitch: 0.28,
    distance: 5.55,
    target: [1.5, 1.22, 1.5],
  });
  const camera = {
    yaw: DEFAULT_CAMERA.yaw,
    pitch: DEFAULT_CAMERA.pitch,
    distance: DEFAULT_CAMERA.distance,
    target: [...DEFAULT_CAMERA.target],
  };

  function resetCamera() {
    camera.yaw = DEFAULT_CAMERA.yaw;
    camera.pitch = DEFAULT_CAMERA.pitch;
    camera.distance = DEFAULT_CAMERA.distance;
    camera.target = [...DEFAULT_CAMERA.target];
  }

  // Application state
  let currentCap = 10000;
  let currentPrec = 'f32';
  let reactionRateScale = 1.0;
  let playing = true;
  let lightTheme = false;
  let disposed = false;
  let rafId = 0;
  let frameCounter = 0;
  let customEskActive = false;
  let customEskSource = canonicalEsk;
  let engine = null;
  let sphereBindGroup = null;
  let glowBindGroup = null;
  let engineBusy = false;
  let lifecycleQueue = Promise.resolve();
  let lifecycleEpoch = 0;
  let pendingLifecycleOps = 0;

  function setControlsBusy(busy) {
    engineBusy = busy;
    for (const b of capButtons) b.disabled = busy;
    for (const b of precButtons) b.disabled = busy;
    if (eskCompileBtn) eskCompileBtn.disabled = busy;
    if (eskResetBtn) eskResetBtn.disabled = busy;
  }

  function enqueueLifecycleOp(fn) {
    const opEpoch = ++lifecycleEpoch;
    pendingLifecycleOps += 1;
    setControlsBusy(true);
    const run = lifecycleQueue.then(async () => {
      if (disposed) return null;
      return await fn(opEpoch);
    });
    const settled = run.finally(() => {
      pendingLifecycleOps = Math.max(0, pendingLifecycleOps - 1);
      if (pendingLifecycleOps === 0) {
        setControlsBusy(false);
      }
    });
    lifecycleQueue = settled.catch(() => {});
    return settled;
  }

  // Performance & telemetry smoothing
  let fpsSmooth = 60.0;
  let simHzSmooth = 50.0;
  let lastFrameTs = performance.now();
  let lastTeleRequestTs = 0;

  function interactiveSubstepsFor(cap, prec) {
    if (prec === 'sf64') {
      if (cap >= 200000) return 4;
      if (cap >= 50000) return 10;
      return 20;
    }
    return 20;
  }

  function updateHudModeBadges() {
    if (!engine) return;
    const st = engine.getStats();
    const sub = interactiveSubstepsFor(currentCap, currentPrec);
    if (hudMode) {
      hudMode.textContent = `${currentCap.toLocaleString()}p | ${currentPrec} | ${sub} sub/f | rate ${reactionRateScale.toFixed(2)}x`;
    }
    if (hudBuf) {
      hudBuf.textContent = `Max Buf: ${st.maxBufferMiB.toFixed(2)} MiB (< 64 MiB)`;
    }
    if (kpiReadback) {
      kpiReadback.textContent = `${st.pSoaReadbacks} (GPU-direct)`;
    }
  }

  function renderTelemetryToHud(tele) {
    if (!tele) return;
    if (kpiFps) kpiFps.textContent = `${fpsSmooth.toFixed(1)} FPS`;
    if (kpiSimHz) kpiSimHz.textContent = `${simHzSmooth.toFixed(1)} Hz`;
    if (kpiRt) {
      const rtX = simHzSmooth / 50.0;
      kpiRt.textContent = `${rtX.toFixed(2)}x RT`;
    }
    if (kpiTime) kpiTime.textContent = `${tele.simTimeS.toFixed(3)} s`;
    if (kpiTmax) kpiTmax.textContent = `${tele.tMax.toFixed(1)} K`;
    if (kpiNaoh) kpiNaoh.textContent = `${tele.mNaoh.toFixed(3)} kg`;
    if (kpiH2) kpiH2.textContent = `${(tele.mH2 * 1000.0).toFixed(2)} g`;
    if (kpiSteam) kpiSteam.textContent = `${tele.mSteam.toFixed(3)} kg`;
    if (kpiPlume) kpiPlume.textContent = `${tele.yH2Max.toFixed(2)} m`;
    if (kpiDm) kpiDm.textContent = formatSci(tele.relMassErr);
    if (kpiElem) {
      kpiElem.textContent = `${formatSciShort(tele.relElemNaErr)}|${formatSciShort(tele.relElemHErr)}|${formatSciShort(tele.relElemOErr)}`;
    }
    if (kpiReadback && engine) {
      kpiReadback.textContent = `${engine.getStats().pSoaReadbacks} (GPU-direct)`;
    }
  }

  async function buildEngineFor(cap, prec, eskOverride = null) {
    return enqueueLifecycleOp(async () => {
      if (disposed || !device) return null;
      const prev = engine;
      let wgslSource = null;
      let eskSource = null;
      if (eskOverride) {
        eskSource = eskOverride;
      } else if (!customEskActive && cachedWgsl[prec]) {
        wgslSource = cachedWgsl[prec];
      } else {
        eskSource = customEskSource;
      }

      const nextEngine = await createSodiumWaterGpuEngine(device, {
        cap,
        precision: prec,
        wgslSource,
        eskSource,
        emitterUrl: assets.emitterUrl,
        substeps: interactiveSubstepsFor(cap, prec),
        reactionRateScale,
      });

      if (disposed || !device) {
        nextEngine.dispose();
        return null;
      }

      const nextSphereBg = device.createBindGroup({
        label: 'bg-sw-spheres',
        layout: spherePipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: renderUniformBuf } },
          { binding: 1, resource: { buffer: nextEngine.getParticleSoaBuffer() } },
        ],
      });
      const nextGlowBg = device.createBindGroup({
        label: 'bg-sw-glow',
        layout: glowPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: renderUniformBuf } },
          { binding: 1, resource: { buffer: nextEngine.getParticleSoaBuffer() } },
        ],
      });

      engine = nextEngine;
      sphereBindGroup = nextSphereBg;
      glowBindGroup = nextGlowBg;
      currentCap = cap;
      currentPrec = prec;

      if (prev) {
        try {
          await prev.drain();
        } catch (_ignore) {
          // Ignore drain errors during teardown/device loss
        }
        prev.dispose();
      }

      if (disposed) {
        if (engine === nextEngine) {
          engine.dispose();
          engine = null;
        }
        return null;
      }

      hideError();
      updateHudModeBadges();
      renderTelemetryToHud(engine.getLastTelemetry());
      renderFrameOnly();
      return engine.getStats();
    });
  }

  function updateRenderUniforms() {
    ensureCanvasAndDepthSize();
    const aspect = canvas.width / Math.max(1, canvas.height);
    const cp = Math.cos(camera.pitch);
    const sp = Math.sin(camera.pitch);
    const cy = Math.cos(camera.yaw);
    const sy = Math.sin(camera.yaw);
    const eye = [
      camera.target[0] + camera.distance * cp * sy,
      camera.target[1] + camera.distance * sp,
      camera.target[2] + camera.distance * cp * cy,
    ];
    const proj = mat4PerspectiveWebGpu((42 * Math.PI) / 180, aspect, 0.1, 60.0);
    const { view, right, up } = mat4LookAt(eye, camera.target, [0, 1, 0]);
    const vp = mat4Mul(proj, view);

    renderUniformF32.set(vp, 0);
    renderUniformF32[16] = right[0];
    renderUniformF32[17] = right[1];
    renderUniformF32[18] = right[2];
    renderUniformF32[19] = 0.0;

    renderUniformF32[20] = up[0];
    renderUniformF32[21] = up[1];
    renderUniformF32[22] = up[2];
    renderUniformF32[23] = 0.0;

    renderUniformF32[24] = eye[0];
    renderUniformF32[25] = eye[1];
    renderUniformF32[26] = eye[2];
    renderUniformF32[27] = 1.0;

    // Clear / fog color
    if (lightTheme) {
      renderUniformF32[28] = 0.935;
      renderUniformF32[29] = 0.953;
      renderUniformF32[30] = 0.976;
    } else {
      renderUniformF32[28] = 0.024;
      renderUniformF32[29] = 0.043;
      renderUniformF32[30] = 0.082;
    }
    renderUniformF32[31] = 1.0;

    renderUniformF32[32] = particleBaseRadius(currentCap);
    renderUniformF32[33] = currentCap;
    renderUniformF32[34] = lightTheme ? 1.0 : 0.0;
    renderUniformF32[35] = engine ? engine.getStats().simTimeS : 0.0;

    renderUniformU32[36] = currentCap >>> 0;
    renderUniformU32[37] = 0;
    renderUniformU32[38] = 0;
    renderUniformU32[39] = 0;

    device.queue.writeBuffer(renderUniformBuf, 0, renderUniformRaw);
  }

  function encodeRenderPass(encoder) {
    const colorTex = ctx.getCurrentTexture();
    const clearColor = lightTheme
      ? { r: 0.935, g: 0.953, b: 0.976, a: 1.0 }
      : { r: 0.024, g: 0.043, b: 0.082, a: 1.0 };
    const rpass = encoder.beginRenderPass({
      label: 'sw-render-3d',
      colorAttachments: [
        {
          view: colorTex.createView(),
          clearValue: clearColor,
          loadOp: 'clear',
          storeOp: 'store',
        },
      ],
      depthStencilAttachment: {
        view: depthTex.createView(),
        depthClearValue: 1.0,
        depthLoadOp: 'clear',
        depthStoreOp: 'store',
      },
    });

    // 1. 3D glass tank wireframe + floor grid + height ticks
    rpass.setPipeline(linePipeline);
    rpass.setBindGroup(0, lineBindGroup);
    rpass.setVertexBuffer(0, lineVertBuf);
    rpass.draw(lineVertexCount, 1, 0, 0);

    // 2. Zero-readback GPU-direct instanced 3D PBR-lit spheres from p_soa
    if (sphereBindGroup && engine) {
      rpass.setPipeline(spherePipeline);
      rpass.setBindGroup(0, sphereBindGroup);
      rpass.draw(6, currentCap, 0, 0);
    }

    // 3. Zero-readback additive incandescent reaction corona & buoyant H2/steam bloom
    if (glowBindGroup && engine) {
      rpass.setPipeline(glowPipeline);
      rpass.setBindGroup(0, glowBindGroup);
      rpass.draw(6, currentCap, 0, 0);
    }

    rpass.end();
  }

  function renderFrameOnly() {
    if (disposed || !engine) return;
    updateRenderUniforms();
    const encoder = device.createCommandEncoder({ label: 'sw-render-only-enc' });
    encodeRenderPass(encoder);
    device.queue.submit([encoder.finish()]);
  }

  function tick(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(tick);
    if (!engine || engineBusy) return;

    const dtFrameMs = Math.max(1.0, Math.min(250.0, now - lastFrameTs));
    lastFrameTs = now;
    const instFps = 1000.0 / dtFrameMs;
    fpsSmooth = fpsSmooth * 0.88 + instFps * 0.12;

    const substeps = playing ? interactiveSubstepsFor(currentCap, currentPrec) : 0;
    const shouldSampleTele = playing && now - lastTeleRequestTs >= 150.0;

    updateRenderUniforms();
    const encoder = device.createCommandEncoder({ label: 'sw-frame-enc' });
    let teleCopied = false;
    if (substeps > 0) {
      const stepRes = engine.encodeStep(encoder, substeps, {
        includeTelemetry: shouldSampleTele,
        copyTelemetry: shouldSampleTele,
      });
      teleCopied = stepRes.telemetryCopied;
      const instSimHz = (substeps / 20.0) * instFps;
      simHzSmooth = simHzSmooth * 0.85 + instSimHz * 0.15;
    }
    encodeRenderPass(encoder);
    device.queue.submit([encoder.finish()]);
    frameCounter += 1;

    if (teleCopied) {
      lastTeleRequestTs = now;
      const activeEng = engine;
      activeEng
        .readTelemetry({ alreadyCopied: true })
        .then((tele) => {
          if (!disposed && engine === activeEng) renderTelemetryToHud(tele);
        })
        .catch(() => {
          // Ignore transient readback race on dispose/reset
        });
    } else if (frameCounter % 15 === 0) {
      renderTelemetryToHud(engine.getLastTelemetry());
    }
  }

  // Controls & Event Wiring (100% pure DOM)
  function syncActiveButtons() {
    for (const b of capButtons) {
      b.classList.toggle('active', Number(b.dataset.cap) === currentCap);
    }
    for (const b of precButtons) {
      b.classList.toggle('active', b.dataset.prec === currentPrec);
    }
    for (const b of rateButtons) {
      b.classList.toggle('active', Math.abs(Number(b.dataset.rate) - reactionRateScale) < 0.02);
    }
    if (btnPlay) {
      btnPlay.textContent = playing ? 'Pause' : 'Play';
    }
    if (btnTheme) {
      btnTheme.textContent = lightTheme ? 'Dark Lab' : 'Paper Light';
    }
    if (rngRate) {
      rngRate.value = String(reactionRateScale);
    }
    if (valRate) {
      valRate.textContent = `${reactionRateScale.toFixed(2)}x`;
    }
  }

  function setReactionRate(scale) {
    const v = Math.max(0, Math.min(2.5, Number(scale)));
    if (!Number.isFinite(v)) return;
    reactionRateScale = v;
    if (engine) {
      engine.setParams({ reactionRateScale: v });
    }
    syncActiveButtons();
    updateHudModeBadges();
  }

  function setTheme(mode) {
    lightTheme = mode === 'light';
    if (lightTheme) {
      document.documentElement.setAttribute('data-theme', 'light');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    syncActiveButtons();
    renderFrameOnly();
  }

  async function setParticleCount(nextCap) {
    const c = Math.trunc(Number(nextCap));
    if (!Number.isSafeInteger(c) || c < 64 || c > SW_CONSTANTS.MAX_SUPPORTED_CAP) {
      throw new RangeError(`Unsupported particle count: ${nextCap}`);
    }
    const stats = await buildEngineFor(c, currentPrec);
    if (disposed || !engine) return null;
    syncActiveButtons();
    return stats || engine.getStats();
  }

  async function setPrecision(nextPrec) {
    const p = nextPrec === 'sf64' ? 'sf64' : 'f32';
    return enqueueLifecycleOp(async () => {
      if (disposed || !engine) return null;
      if (p === currentPrec) return engine.getStats();
      let res;
      if (!customEskActive && cachedWgsl[p]) {
        res = await engine.swapWgslSource(cachedWgsl[p], p);
      } else {
        res = await engine.recompileEskSource(customEskSource, p);
      }
      if (disposed || !engine) return null;
      if (!res.ok) {
        reportNonFatalError('Precision switch rejected', res.error || 'Failed to switch precision');
        throw new Error(res.error || 'Failed to switch precision');
      }
      currentPrec = p;
      engine.setParams({ substeps: interactiveSubstepsFor(currentCap, currentPrec) });
      syncActiveButtons();
      updateHudModeBadges();
      renderFrameOnly();
      return { ...res, stats: engine.getStats() };
    });
  }

  async function stepOnce(nSubsteps = 20) {
    if (!engine || disposed) return null;
    const sub = Math.max(1, Math.trunc(Number(nSubsteps)));
    await engine.stepBurst(1, sub, { waitCompletion: true, includeTelemetry: true });
    if (disposed || !engine) return null;
    const tele = await engine.readTelemetry({ runReduce: false, waitIfInFlight: true });
    if (disposed || !engine) return null;
    renderTelemetryToHud(tele);
    renderFrameOnly();
    return tele;
  }

  function resetSim() {
    if (!engine || disposed) return null;
    engine.reset();
    const tele = engine.getLastTelemetry();
    renderTelemetryToHud(tele);
    renderFrameOnly();
    return tele;
  }

  async function recompileEsk(src, targetPrec = currentPrec) {
    const sourceText = typeof src === 'string' ? src : (eskTextarea ? eskTextarea.value : canonicalEsk);
    return enqueueLifecycleOp(async () => {
      if (!engine || disposed) return { ok: false, error: 'Engine not initialized' };
      if (eskStatus) {
        eskStatus.textContent = 'Compiling .esk -> WASM -> WGSL...';
        eskStatus.className = 'status-badge busy';
      }
      const res = await engine.recompileEskSource(sourceText, targetPrec);
      if (disposed || !engine) return { ok: false, error: 'App disposed' };
      if (res.ok) {
        customEskActive = true;
        customEskSource = sourceText;
        currentPrec = res.precision;
        if (eskTextarea && eskTextarea.value !== sourceText) {
          eskTextarea.value = sourceText;
        }
        const summaryMsg = `Hot-swapped ${res.precision} in ${res.compileMs.toFixed(1)} ms (${res.wgslBytes} B, #${res.wgslHash.slice(0, 8)})`;
        if (eskStatus) {
          eskStatus.textContent = summaryMsg;
          eskStatus.className = 'status-badge ok';
        }
        if (eskSummaryBadge) {
          eskSummaryBadge.textContent = `Live GPU law #${res.wgslHash.slice(0, 8)} (${res.compileMs.toFixed(1)} ms)`;
          eskSummaryBadge.className = 'status-badge ok';
        }
        syncActiveButtons();
        updateHudModeBadges();
        renderFrameOnly();
      } else {
        reportNonFatalError('Rejected (prior GPU pipeline kept)', res.error);
      }
      return res;
    });
  }

  async function resetEsk() {
    return enqueueLifecycleOp(async () => {
      if (!engine || disposed) return { ok: false, error: 'Engine not initialized' };
      if (eskTextarea) {
        eskTextarea.value = canonicalEsk;
      }
      if (eskStatus) {
        eskStatus.textContent = 'Restoring canonical sodium_water_multimat.esk...';
        eskStatus.className = 'status-badge busy';
      }
      const res = cachedWgsl[currentPrec]
        ? await engine.swapWgslSource(cachedWgsl[currentPrec], currentPrec)
        : await engine.recompileEskSource(canonicalEsk, currentPrec);
      if (disposed || !engine) return { ok: false, error: 'App disposed' };
      if (res.ok) {
        customEskActive = false;
        customEskSource = canonicalEsk;
        const hashShort = String(res.wgslHash || '').slice(0, 8);
        const msStr = Number.isFinite(res.compileMs)
          ? `${res.compileMs.toFixed(1)} ms`
          : `${Number(res.pipelineMs || 0).toFixed(1)} ms`;
        if (eskStatus) {
          eskStatus.textContent = `Hot-swapped canonical ${res.precision} in ${msStr} (${res.wgslBytes} B, #${hashShort})`;
          eskStatus.className = 'status-badge ok';
        }
        if (eskSummaryBadge) {
          eskSummaryBadge.textContent = `Canonical sodium_water_multimat.esk loaded (#${hashShort})`;
          eskSummaryBadge.className = 'status-badge ok';
        }
        syncActiveButtons();
        updateHudModeBadges();
        renderFrameOnly();
      } else {
        reportNonFatalError('Reset failed (prior GPU pipeline kept)', res.error);
      }
      return res;
    });
  }

  function capturePng() {
    if (disposed || !engine) return '';
    renderFrameOnly();
    return canvas.toDataURL('image/png');
  }

  // Unified multi-touch & mouse Orbit / Pinch-Zoom pointer tracking
  const activePointers = new Map();
  let pinchDist = 0;

  function currentPinchDistance() {
    if (activePointers.size !== 2) return 0;
    const pts = Array.from(activePointers.values());
    return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
  }

  const onPointerDown = (ev) => {
    activePointers.set(ev.pointerId, {
      x: ev.clientX,
      y: ev.clientY,
      isPrimary: ev.isPrimary !== false,
    });
    pinchDist = activePointers.size === 2 ? currentPinchDistance() : 0;
    if (canvas.setPointerCapture) {
      try {
        canvas.setPointerCapture(ev.pointerId);
      } catch (_ignore) {
        // Ignore capture errors
      }
    }
  };
  const onPointerMove = (ev) => {
    const prev = activePointers.get(ev.pointerId);
    if (!prev) return;
    const dx = ev.clientX - prev.x;
    const dy = ev.clientY - prev.y;
    prev.x = ev.clientX;
    prev.y = ev.clientY;

    if (activePointers.size === 1) {
      if (prev.isPrimary) {
        camera.yaw -= dx * 0.0065;
        camera.pitch = Math.max(-0.35, Math.min(1.38, camera.pitch + dy * 0.0065));
        if (!playing) renderFrameOnly();
      }
    } else if (activePointers.size === 2) {
      const nextDist = currentPinchDistance();
      if (pinchDist > 0 && nextDist > 0) {
        camera.distance = Math.max(2.5, Math.min(11.5, camera.distance * (pinchDist / nextDist)));
        if (!playing) renderFrameOnly();
      }
      pinchDist = nextDist;
    }
  };
  const onPointerUp = (ev) => {
    activePointers.delete(ev.pointerId);
    pinchDist = activePointers.size === 2 ? currentPinchDistance() : 0;
    if (canvas.releasePointerCapture) {
      try {
        canvas.releasePointerCapture(ev.pointerId);
      } catch (_ignore) {
        // Ignore release errors
      }
    }
  };
  const onWheel = (ev) => {
    ev.preventDefault();
    camera.distance = Math.max(2.5, Math.min(11.5, camera.distance * Math.exp(ev.deltaY * 0.0012)));
    if (!playing) renderFrameOnly();
  };
  const onDblClick = () => {
    resetCamera();
    if (!playing) renderFrameOnly();
  };

  canvas.addEventListener('pointerdown', onPointerDown, { signal: listenerAc.signal });
  canvas.addEventListener('pointermove', onPointerMove, { signal: listenerAc.signal });
  canvas.addEventListener('pointerup', onPointerUp, { signal: listenerAc.signal });
  canvas.addEventListener('pointercancel', onPointerUp, { signal: listenerAc.signal });
  canvas.addEventListener('wheel', onWheel, { passive: false, signal: listenerAc.signal });
  canvas.addEventListener('dblclick', onDblClick, { signal: listenerAc.signal });

  window.addEventListener(
    'resize',
    () => {
      if (!playing && !disposed && engine && !engineBusy) {
        renderFrameOnly();
      }
    },
    { signal: listenerAc.signal }
  );

  for (const b of capButtons) {
    b.addEventListener(
      'click',
      () => {
        setParticleCount(Number(b.dataset.cap)).catch((err) => {
          if (engine) {
            reportNonFatalError('Particle switch failed', err);
          } else {
            showError(String(err?.message || err));
          }
        });
      },
      { signal: listenerAc.signal }
    );
  }
  for (const b of precButtons) {
    b.addEventListener(
      'click',
      () => {
        setPrecision(b.dataset.prec).catch((err) => {
          if (engine) {
            reportNonFatalError('Precision switch failed', err);
          } else {
            showError(String(err?.message || err));
          }
        });
      },
      { signal: listenerAc.signal }
    );
  }
  for (const b of rateButtons) {
    b.addEventListener('click', () => setReactionRate(Number(b.dataset.rate)), { signal: listenerAc.signal });
  }
  if (rngRate) {
    rngRate.addEventListener('input', () => setReactionRate(Number(rngRate.value)), { signal: listenerAc.signal });
  }
  if (btnPlay) {
    btnPlay.addEventListener(
      'click',
      () => {
        playing = !playing;
        syncActiveButtons();
      },
      { signal: listenerAc.signal }
    );
  }
  if (btnStep) {
    btnStep.addEventListener(
      'click',
      () => {
        playing = false;
        syncActiveButtons();
        stepOnce(20).catch((err) => {
          if (engine) {
            reportNonFatalError('Step failed', err);
          } else {
            showError(String(err?.message || err));
          }
        });
      },
      { signal: listenerAc.signal }
    );
  }
  if (btnReset) {
    btnReset.addEventListener('click', () => resetSim(), { signal: listenerAc.signal });
  }
  if (btnTheme) {
    btnTheme.addEventListener('click', () => setTheme(lightTheme ? 'dark' : 'light'), { signal: listenerAc.signal });
  }
  if (eskCompileBtn) {
    eskCompileBtn.addEventListener(
      'click',
      () => {
        recompileEsk(eskTextarea ? eskTextarea.value : canonicalEsk, currentPrec).catch(() => {
          // Error already displayed in eskStatus
        });
      },
      { signal: listenerAc.signal }
    );
  }
  if (eskResetBtn) {
    eskResetBtn.addEventListener(
      'click',
      () => {
        resetEsk().catch(() => {
          // Error already displayed in eskStatus
        });
      },
      { signal: listenerAc.signal }
    );
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    lifecycleEpoch += 1;
    playing = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    listenerAc.abort();
    activePointers.clear();
    if (engine) {
      engine.dispose();
      engine = null;
    }
    sphereBindGroup = null;
    glowBindGroup = null;
    try {
      renderUniformBuf.destroy();
    } catch (_ignore) {
      // Ignore already-destroyed
    }
    try {
      lineVertBuf.destroy();
    } catch (_ignore) {
      // Ignore already-destroyed
    }
    if (depthTex) {
      try {
        depthTex.destroy();
      } catch (_ignore) {
        // Ignore already-destroyed
      }
      depthTex = null;
    }
    try {
      ctx.unconfigure?.();
    } catch (_ignore) {
      // Ignore canvas context unconfigure failure
    }
    if (device) {
      try {
        device.destroy?.();
      } catch (_ignore) {
        // Ignore already-destroyed device
      }
      device = null;
    }
  }

  window.addEventListener('beforeunload', dispose, { signal: listenerAc.signal });

  // Boot initial 10K reacting simulation
  try {
    await buildEngineFor(currentCap, currentPrec);
  } catch (err) {
    showError(`Failed to initialize sodium-water GPU engine: ${err?.message || err}`);
    window.__ULG_SODIUM_WATER_LAB__ = Object.freeze({
      ready: false,
      error: String(err?.message || err),
    });
    return;
  }

  syncActiveButtons();

  // Expose read-only automation & verification hook
  window.__ULG_SODIUM_WATER_LAB__ = Object.freeze({
    get ready() {
      return Boolean(engine && !disposed);
    },
    getTelemetry: () => (engine ? engine.getLastTelemetry() : null),
    refreshTelemetry: async () => {
      if (!engine || disposed) return null;
      const activeEng = engine;
      const tele = await activeEng.readTelemetry({ runReduce: true, waitIfInFlight: true });
      if (disposed || engine !== activeEng) return null;
      renderTelemetryToHud(tele);
      return tele;
    },
    getStats: () => ({
      ...(engine ? engine.getStats() : {}),
      fps: +fpsSmooth.toFixed(1),
      simHz: +simHzSmooth.toFixed(1),
      frameCounter,
      playing,
      lightTheme,
      adapterName,
      gpuErrorCount: gpuErrors.length,
      gpuErrors: [...gpuErrors],
    }),
    setParticleCount,
    setPrecision,
    setReactionRate,
    setPlaying: (v) => {
      playing = Boolean(v);
      syncActiveButtons();
      return playing;
    },
    isPlaying: () => playing,
    isAnimating: () => Boolean(playing && !disposed && frameCounter > 0),
    stepOnce,
    reset: resetSim,
    recompileEsk,
    resetEsk,
    capturePng,
    setTheme,
    isLightTheme: () => lightTheme,
    dispose,
  });

  lastFrameTs = performance.now();
  rafId = requestAnimationFrame(tick);
}

initSodiumWaterLabApp();

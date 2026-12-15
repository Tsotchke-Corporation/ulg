/**
 * @file browserWebGpuView.js
 * @brief Decoupled WebGPU / Canvas2D Browser & Headless Multi-Pass Renderer
 *        + Opt-In `?engine=eshkol-sse1` Studio Engine Switcher (`ulg-view/`).
 *
 * Consumes ONLY validated read-only `ulg.view-frame-descriptor.v1` descriptors.
 * Produces all 6 canonical multi-pass layers:
 *   1. `beauty`            — PBR Fresnel (`n + ik`) + blackbody emission RGBA8 & linear HDR RGB
 *   2. `depth`             — Linear camera-space depth (float32, meters)
 *   3. `normal`            — Unit-length world-space surface normals (float32, 3 channels)
 *   4. `opticalFlow`       — Screen-space pixel motion vectors `[du, dv]` from `v * dt` (float32, 2 channels)
 *   5. `volumetricDensity` — Line-of-sight chord-integrated density column (float32, 1 channel)
 *   6. `acousticImpulse`   — Projected acoustic pressure impulse `|P - P0| + rho*c_s*|v|` (float32, 1 channel)
 *
 * Works natively in Node.js (headless batch / verification) and in browsers
 * (WebGPU textured quad presentation with automatic Canvas2D fallback).
 */

import {
  ULG_VIEW_PASS_NAMES,
  getInternalViewSnapshots,
  validateViewFrameDescriptor,
} from './renderContract.js';

export const ULG_STUDIO_ENGINE_MODES = Object.freeze({
  LEGACY: 'legacy-studio',
  ESHKOL_SSE1: 'eshkol-sse1',
});

const WEBGPU_PRESENT_WGSL = /* wgsl */ `
struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vs_fullscreen(@builtin(vertex_index) vid: u32) -> VsOut {
  var out: VsOut;
  let x = f32((vid << 1u) & 2u) * 2.0 - 1.0;
  let y = f32(vid & 2u) * 2.0 - 1.0;
  out.pos = vec4<f32>(x, -y, 0.0, 1.0);
  out.uv = vec2<f32>(x * 0.5 + 0.5, y * 0.5 + 0.5);
  return out;
}

@group(0) @binding(0) var u_sampler: sampler;
@group(0) @binding(1) var u_tex: texture_2d<f32>;

@fragment
fn fs_present(in: VsOut) -> @location(0) vec4<f32> {
  return textureSample(u_tex, u_sampler, in.uv);
}
`;

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : (v > hi ? hi : v);
}

function sub3(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function dot3(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function normalize3(v) {
  const len = Math.hypot(v[0], v[1], v[2]);
  if (len <= 1e-12) return [0, 0, 1];
  return [v[0] / len, v[1] / len, v[2] / len];
}

function buildCameraBasis(camera, width, height) {
  const eye = camera.position;
  const forward = normalize3(sub3(camera.target, eye));
  let right = cross3(forward, camera.up);
  if (Math.hypot(right[0], right[1], right[2]) < 1e-6) {
    const fallbackUp = Math.abs(forward[2]) >= 0.9 ? [0, 1, 0] : [0, 0, 1];
    right = cross3(forward, fallbackUp);
  }
  right = normalize3(right);
  const up = normalize3(cross3(right, forward));
  const aspect = width / Math.max(1, height);
  const tanHalfFov = Math.tan((camera.fovYDeg * Math.PI) / 360.0);
  return {
    eye,
    right,
    up,
    forward,
    aspect,
    tanHalfFov,
    near: camera.near,
    far: camera.far,
  };
}

function projectPoint(cam, px, py, pz, width, height) {
  const dx = px - cam.eye[0];
  const dy = py - cam.eye[1];
  const dz = pz - cam.eye[2];
  const z = dx * cam.forward[0] + dy * cam.forward[1] + dz * cam.forward[2];
  const x = dx * cam.right[0] + dy * cam.right[1] + dz * cam.right[2];
  const y = dx * cam.up[0] + dy * cam.up[1] + dz * cam.up[2];
  if (z <= cam.near) return { visible: false, u: 0, v: 0, x, y, z };
  const ndcX = x / (z * cam.tanHalfFov * cam.aspect);
  const ndcY = y / (z * cam.tanHalfFov);
  const u = (ndcX * 0.5 + 0.5) * width;
  const v = (0.5 - ndcY * 0.5) * height;
  return { visible: true, u, v, x, y, z };
}

/**
 * Planckian blackbody incandescence RGB (linear HDR radiance approximation) for T >= 700 K.
 */
function blackbodyEmissionLinear(tempK) {
  if (!Number.isFinite(tempK) || tempK < 700.0) return [0, 0, 0];
  const t = clamp(tempK, 700.0, 25000.0);
  const intensity = clamp(Math.pow((t - 650.0) / 1400.0, 2.2), 0.0, 6.0);
  const tn = t / 100.0;
  let r;
  let g;
  let b;
  if (tn <= 66.0) {
    r = 1.0;
    g = clamp((99.4708025861 * Math.log(Math.max(1.0, tn)) - 161.1195681661) / 255.0, 0.0, 1.0);
    b = tn <= 19.0
      ? 0.0
      : clamp((138.5177312231 * Math.log(Math.max(1.0, tn - 10.0)) - 305.0447927307) / 255.0, 0.0, 1.0);
  } else {
    r = clamp((329.698727446 * Math.pow(tn - 60.0, -0.1332047592)) / 255.0, 0.0, 1.0);
    g = clamp((288.1221695283 * Math.pow(tn - 60.0, -0.0755148492)) / 255.0, 0.0, 1.0);
    b = 1.0;
  }
  return [r * intensity, g * intensity, b * intensity];
}

function acesToneMapChannel(x) {
  const a = 2.51;
  const b = 0.03;
  const c = 2.43;
  const d = 0.59;
  const e = 0.14;
  return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
}

function linearToSrgbByte(v) {
  const c = acesToneMapChannel(Math.max(0.0, v));
  const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1.0 / 2.4) - 0.055;
  return Math.round(clamp(s, 0.0, 1.0) * 255.0);
}

/**
 * Render all 6 decoupled passes from a strictly read-only `ViewFrameDescriptor`.
 */
export function renderMultiPassFrame(descriptor, {
  width = 160,
  height = 120,
  backgroundRgb = [0.03, 0.045, 0.075],
} = {}) {
  validateViewFrameDescriptor(descriptor, { throwOnError: true });

  if (typeof width !== 'number' || !Number.isFinite(width) || !Number.isInteger(width) || width < 1 || width > 16384) {
    throw new RangeError(`[ulg-view] width must be a finite positive integer in [1, 16384] (got ${width})`);
  }
  if (typeof height !== 'number' || !Number.isFinite(height) || !Number.isInteger(height) || height < 1 || height > 16384) {
    throw new RangeError(`[ulg-view] height must be a finite positive integer in [1, 16384] (got ${height})`);
  }
  if (!Array.isArray(backgroundRgb) || backgroundRgb.length !== 3 || !backgroundRgb.every((v) => typeof v === 'number' && Number.isFinite(v))) {
    throw new RangeError('[ulg-view] backgroundRgb must be 3 finite numbers');
  }

  const w = width;
  const h = height;
  const pixelCount = w * h;

  const beauty = new Uint8ClampedArray(pixelCount * 4);
  const beautyHdr = new Float32Array(pixelCount * 3);
  const depth = new Float32Array(pixelCount);
  const normal = new Float32Array(pixelCount * 3);
  const opticalFlow = new Float32Array(pixelCount * 2);
  const volumetricDensity = new Float32Array(pixelCount);
  const acousticImpulse = new Float32Array(pixelCount);

  const far = descriptor.camera.far;
  depth.fill(far);

  for (let py = 0; py < h; py += 1) {
    const grad = py / Math.max(1, h - 1);
    const br = backgroundRgb[0] * (1.0 - 0.35 * grad);
    const bg = backgroundRgb[1] * (1.0 - 0.25 * grad);
    const bb = backgroundRgb[2] * (1.0 + 0.15 * grad);
    for (let px = 0; px < w; px += 1) {
      const idx = py * w + px;
      beautyHdr[idx * 3 + 0] = br;
      beautyHdr[idx * 3 + 1] = bg;
      beautyHdr[idx * 3 + 2] = bb;
    }
  }

  const snap = getInternalViewSnapshots(descriptor);
  const count = descriptor.particleCount;
  const cam = buildCameraBasis(descriptor.camera, w, h);
  const keyLight = normalize3([0.55, 0.78, 0.30]);
  const rimLight = normalize3([-0.65, 0.35, -0.68]);

  let hitPixels = 0;

  if (snap && count > 0) {
    const {
      positions,
      velocities,
      temperatures,
      phases,
      radii,
      pressures,
      densities,
      materialIds,
    } = snap;
    const opticalBank = descriptor.opticalDescriptors;
    const dtS = descriptor.dtS;
    const pAmb = descriptor.ambientPressurePa;
    const cSound = descriptor.soundSpeedMS;

    for (let i = 0; i < count; i += 1) {
      const px = positions[i * 3 + 0];
      const py = positions[i * 3 + 1];
      const pz = positions[i * 3 + 2];
      const vx = velocities[i * 3 + 0];
      const vy = velocities[i * 3 + 1];
      const vz = velocities[i * 3 + 2];
      const r = Math.max(1e-4, radii ? radii[i] : 0.06);
      const tempK = temperatures[i];
      const phase = phases[i];
      const pressure = pressures ? pressures[i] : pAmb;
      const density = densities ? densities[i] : 1000.0;
      const matIdx = (materialIds ? materialIds[i] : 0) % opticalBank.length;
      const opt = opticalBank[matIdx];

      const currProj = projectPoint(cam, px, py, pz, w, h);
      if (!currProj.visible || currProj.z - r >= far || currProj.z + r <= cam.near) {
        continue;
      }

      const nextProj = projectPoint(
        cam,
        px + vx * dtS,
        py + vy * dtS,
        pz + vz * dtS,
        w,
        h
      );
      const flowU = nextProj.visible ? (nextProj.u - currProj.u) : 0.0;
      const flowV = nextProj.visible ? (nextProj.v - currProj.v) : 0.0;

      // Conservative screen-space pixel bounding box for perspective sphere
      const focalY = (0.5 * h) / cam.tanHalfFov;
      const focalX = (0.5 * w) / (cam.tanHalfFov * cam.aspect);
      const zMin = Math.max(cam.near, currProj.z - r);
      const spanX = Math.ceil((r * focalX) / zMin) + 2;
      const spanY = Math.ceil((r * focalY) / zMin) + 2;

      const x0 = Math.max(0, Math.floor(currProj.u) - spanX);
      const x1 = Math.min(w - 1, Math.ceil(currProj.u) + spanX);
      const y0 = Math.max(0, Math.floor(currProj.v) - spanY);
      const y1 = Math.min(h - 1, Math.ceil(currProj.v) + spanY);

      const speed = Math.hypot(vx, vy, vz);
      const acousticStrength = Math.abs(pressure - pAmb) + density * cSound * speed;
      const phaseScale = phase === 2 ? 0.45 : (phase === 3 ? 1.35 : 1.0);
      const emit = blackbodyEmissionLinear(tempK);
      const f0 = opt.rgbBands ? opt.rgbBands.f0Rgb : [opt.reflectanceF0, opt.reflectanceF0, opt.reflectanceF0];
      const albedo = opt.albedoRgb || [0.6, 0.65, 0.72];
      const rough = opt.roughness ?? 0.35;
      const metal = opt.metallic ?? 0.2;
      const specExp = clamp(2.0 / Math.max(rough * rough, 0.015), 6.0, 128.0);

      // Sphere center relative to camera eye
      const ocX = cam.eye[0] - px;
      const ocY = cam.eye[1] - py;
      const ocZ = cam.eye[2] - pz;
      const cCoeff = ocX * ocX + ocY * ocY + ocZ * ocZ - r * r;

      for (let sy = y0; sy <= y1; sy += 1) {
        const ndcY = 1.0 - (2.0 * (sy + 0.5)) / h;
        const rayCamY = ndcY * cam.tanHalfFov;
        for (let sx = x0; sx <= x1; sx += 1) {
          const ndcX = (2.0 * (sx + 0.5)) / w - 1.0;
          const rayCamX = ndcX * cam.tanHalfFov * cam.aspect;

          const rdx0 = cam.forward[0] + rayCamX * cam.right[0] + rayCamY * cam.up[0];
          const rdy0 = cam.forward[1] + rayCamX * cam.right[1] + rayCamY * cam.up[1];
          const rdz0 = cam.forward[2] + rayCamX * cam.right[2] + rayCamY * cam.up[2];
          const invLen = 1.0 / Math.hypot(rdx0, rdy0, rdz0);
          const rdx = rdx0 * invLen;
          const rdy = rdy0 * invLen;
          const rdz = rdz0 * invLen;

          const b = ocX * rdx + ocY * rdy + ocZ * rdz;
          const disc = b * b - cCoeff;
          if (disc <= 0.0) continue;

          const sqrtDisc = Math.sqrt(disc);
          const tNear = -b - sqrtDisc;
          const tFar = -b + sqrtDisc;
          if (tFar <= cam.near) continue;

          const tHit = tNear > cam.near ? tNear : tFar;
          const chordLen = Math.max(0.0, tFar - Math.max(tNear, cam.near));
          const pixIdx = sy * w + sx;

          // Always accumulate line-of-sight volumetric column density and acoustic impulse
          volumetricDensity[pixIdx] += chordLen * density * phaseScale;
          acousticImpulse[pixIdx] += (chordLen / (2.0 * r)) * acousticStrength * phaseScale;

          // Linear camera-space Z depth along forward axis
          const hitX = cam.eye[0] + tHit * rdx;
          const hitY = cam.eye[1] + tHit * rdy;
          const hitZ = cam.eye[2] + tHit * rdz;
          const zLinear = (hitX - cam.eye[0]) * cam.forward[0]
                        + (hitY - cam.eye[1]) * cam.forward[1]
                        + (hitZ - cam.eye[2]) * cam.forward[2];

          if (zLinear < depth[pixIdx] && zLinear >= cam.near && zLinear < far) {
            depth[pixIdx] = zLinear;

            const nx = (hitX - px) / r;
            const ny = (hitY - py) / r;
            const nz = (hitZ - pz) / r;
            const nLen = Math.hypot(nx, ny, nz) || 1.0;
            const unx = nx / nLen;
            const uny = ny / nLen;
            const unz = nz / nLen;

            normal[pixIdx * 3 + 0] = unx;
            normal[pixIdx * 3 + 1] = uny;
            normal[pixIdx * 3 + 2] = unz;

            opticalFlow[pixIdx * 2 + 0] = flowU;
            opticalFlow[pixIdx * 2 + 1] = flowV;

            // PBR shading using complex n + ik Fresnel F0
            const vxDir = -rdx;
            const vyDir = -rdy;
            const vzDir = -rdz;
            const nDotV = clamp(unx * vxDir + uny * vyDir + unz * vzDir, 0.0, 1.0);
            const nDotL = Math.max(0.0, unx * keyLight[0] + uny * keyLight[1] + unz * keyLight[2]);
            const nDotRim = Math.max(0.0, unx * rimLight[0] + uny * rimLight[1] + unz * rimLight[2]);

            const hx0 = keyLight[0] + vxDir;
            const hy0 = keyLight[1] + vyDir;
            const hz0 = keyLight[2] + vzDir;
            const hLen = Math.hypot(hx0, hy0, hz0) || 1.0;
            const nDotH = Math.max(0.0, (unx * hx0 + uny * hy0 + unz * hz0) / hLen);
            const specTerm = Math.pow(nDotH, specExp) * (0.25 + 0.75 * (1.0 - rough));
            const fresFactor = Math.pow(1.0 - nDotV, 5.0);

            // Subtle cryogenic cyan tint for superconducting phase (phase === 4)
            const scGlowR = phase === 4 ? 0.06 : 0.0;
            const scGlowG = phase === 4 ? 0.24 : 0.0;
            const scGlowB = phase === 4 ? 0.42 : 0.0;

            for (let ch = 0; ch < 3; ch += 1) {
              const fSchlick = f0[ch] + (1.0 - f0[ch]) * fresFactor;
              const diff = albedo[ch] * (1.0 - 0.75 * metal) * (0.16 + 0.92 * nDotL);
              const spec = fSchlick * (0.85 * specTerm + 0.28 * nDotRim);
              const scAdd = ch === 0 ? scGlowR : (ch === 1 ? scGlowG : scGlowB);
              beautyHdr[pixIdx * 3 + ch] = diff + spec + emit[ch] + scAdd;
            }
          }
        }
      }
    }
  }

  for (let p = 0; p < pixelCount; p += 1) {
    if (depth[p] < far) hitPixels += 1;
    beauty[p * 4 + 0] = linearToSrgbByte(beautyHdr[p * 3 + 0]);
    beauty[p * 4 + 1] = linearToSrgbByte(beautyHdr[p * 3 + 1]);
    beauty[p * 4 + 2] = linearToSrgbByte(beautyHdr[p * 3 + 2]);
    beauty[p * 4 + 3] = 255;
  }

  return Object.freeze({
    width: w,
    height: h,
    hitPixels,
    passes: Object.freeze({
      beauty,
      beautyHdr,
      depth,
      normal,
      opticalFlow,
      volumetricDensity,
      acousticImpulse,
    }),
  });
}

/**
 * Compute finite non-zero diagnostic statistics across all 6 multi-pass buffers.
 */
export function summarizeMultiPassStats(frame) {
  const { width, height, hitPixels, passes } = frame;
  const n = width * height;

  let beautyEnergy = 0;
  let finiteDepthCount = 0;
  let minDepth = Infinity;
  let maxHitDepth = 0;
  let maxNormalLenErr = 0;
  let normalHitCount = 0;
  let maxFlowMag = 0;
  let totalDensity = 0;
  let maxAcoustic = 0;
  let allFinite = true;

  for (let i = 0; i < n; i += 1) {
    const r = passes.beautyHdr[i * 3 + 0];
    const g = passes.beautyHdr[i * 3 + 1];
    const b = passes.beautyHdr[i * 3 + 2];
    if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) allFinite = false;
    beautyEnergy += r + g + b;

    const d = passes.depth[i];
    if (!Number.isFinite(d)) allFinite = false;
    else {
      finiteDepthCount += 1;
      if (d < minDepth) minDepth = d;
    }

    const nx = passes.normal[i * 3 + 0];
    const ny = passes.normal[i * 3 + 1];
    const nz = passes.normal[i * 3 + 2];
    if (!Number.isFinite(nx) || !Number.isFinite(ny) || !Number.isFinite(nz)) allFinite = false;
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen > 0.1) {
      normalHitCount += 1;
      maxNormalLenErr = Math.max(maxNormalLenErr, Math.abs(nLen - 1.0));
      if (d > maxHitDepth) maxHitDepth = d;
    }

    const fu = passes.opticalFlow[i * 2 + 0];
    const fv = passes.opticalFlow[i * 2 + 1];
    if (!Number.isFinite(fu) || !Number.isFinite(fv)) allFinite = false;
    maxFlowMag = Math.max(maxFlowMag, Math.hypot(fu, fv));

    const vd = passes.volumetricDensity[i];
    if (!Number.isFinite(vd)) allFinite = false;
    totalDensity += vd;

    const ac = passes.acousticImpulse[i];
    if (!Number.isFinite(ac)) allFinite = false;
    if (ac > maxAcoustic) maxAcoustic = ac;
  }

  return Object.freeze({
    width,
    height,
    hitPixels,
    allFinite,
    beautyEnergy,
    finiteDepthCount,
    minDepth,
    maxHitDepth,
    normalHitCount,
    maxNormalLenErr,
    maxFlowMag,
    totalDensity,
    maxAcoustic,
  });
}

/**
 * Convert any of the 6 multi-pass layers into an RGBA8 Uint8ClampedArray for
 * live canvas visualization (WebGPU texture upload or 2D Canvas putImageData).
 */
export function encodePassToRgba(frame, passName = 'beauty') {
  if (!ULG_VIEW_PASS_NAMES.includes(passName)) {
    throw new RangeError(`[ulg-view] Unknown pass '${passName}'`);
  }
  const { width, height, passes } = frame;
  if (passName === 'beauty') {
    return new Uint8ClampedArray(passes.beauty);
  }
  const n = width * height;
  const rgba = new Uint8ClampedArray(n * 4);

  if (passName === 'depth') {
    let minD = Infinity;
    let maxD = 0;
    for (let i = 0; i < n; i += 1) {
      const d = passes.depth[i];
      if (d < 1e6) {
        if (d < minD) minD = d;
        if (d > maxD && passes.normal[i * 3 + 0] * passes.normal[i * 3 + 0]
          + passes.normal[i * 3 + 1] * passes.normal[i * 3 + 1]
          + passes.normal[i * 3 + 2] * passes.normal[i * 3 + 2] > 0.1) {
          maxD = d;
        }
      }
    }
    const span = Math.max(1e-4, maxD - minD);
    for (let i = 0; i < n; i += 1) {
      const nLen = Math.hypot(passes.normal[i * 3], passes.normal[i * 3 + 1], passes.normal[i * 3 + 2]);
      const t = nLen > 0.1 ? clamp(1.0 - (passes.depth[i] - minD) / span, 0.05, 1.0) : 0.0;
      rgba[i * 4 + 0] = Math.round(t * 95);
      rgba[i * 4 + 1] = Math.round(t * 215);
      rgba[i * 4 + 2] = Math.round(t * 255);
      rgba[i * 4 + 3] = 255;
    }
  } else if (passName === 'normal') {
    for (let i = 0; i < n; i += 1) {
      const nx = passes.normal[i * 3 + 0];
      const ny = passes.normal[i * 3 + 1];
      const nz = passes.normal[i * 3 + 2];
      const hit = Math.hypot(nx, ny, nz) > 0.1;
      rgba[i * 4 + 0] = hit ? Math.round((nx * 0.5 + 0.5) * 255) : 14;
      rgba[i * 4 + 1] = hit ? Math.round((ny * 0.5 + 0.5) * 255) : 18;
      rgba[i * 4 + 2] = hit ? Math.round((nz * 0.5 + 0.5) * 255) : 28;
      rgba[i * 4 + 3] = 255;
    }
  } else if (passName === 'opticalFlow') {
    let maxMag = 1e-4;
    for (let i = 0; i < n; i += 1) {
      maxMag = Math.max(maxMag, Math.hypot(passes.opticalFlow[i * 2], passes.opticalFlow[i * 2 + 1]));
    }
    for (let i = 0; i < n; i += 1) {
      const u = passes.opticalFlow[i * 2 + 0] / maxMag;
      const v = passes.opticalFlow[i * 2 + 1] / maxMag;
      const m = clamp(Math.hypot(u, v), 0, 1);
      rgba[i * 4 + 0] = Math.round(clamp(0.5 + 0.5 * u, 0, 1) * 255 * m + 12 * (1 - m));
      rgba[i * 4 + 1] = Math.round(clamp(0.5 + 0.5 * v, 0, 1) * 255 * m + 16 * (1 - m));
      rgba[i * 4 + 2] = Math.round((1.0 - 0.5 * m) * 180 * m + 24 * (1 - m));
      rgba[i * 4 + 3] = 255;
    }
  } else if (passName === 'volumetricDensity') {
    let maxV = 1e-6;
    for (let i = 0; i < n; i += 1) {
      if (passes.volumetricDensity[i] > maxV) maxV = passes.volumetricDensity[i];
    }
    for (let i = 0; i < n; i += 1) {
      const t = clamp(Math.pow(passes.volumetricDensity[i] / maxV, 0.65), 0, 1);
      rgba[i * 4 + 0] = Math.round(clamp(t * 1.4, 0, 1) * 255);
      rgba[i * 4 + 1] = Math.round(clamp(t * t * 1.15, 0, 1) * 235);
      rgba[i * 4 + 2] = Math.round(clamp(0.2 + t * 0.8, 0, 1) * 255 * t);
      rgba[i * 4 + 3] = 255;
    }
  } else if (passName === 'acousticImpulse') {
    let maxA = 1e-6;
    for (let i = 0; i < n; i += 1) {
      if (passes.acousticImpulse[i] > maxA) maxA = passes.acousticImpulse[i];
    }
    for (let i = 0; i < n; i += 1) {
      const t = clamp(Math.pow(passes.acousticImpulse[i] / maxA, 0.55), 0, 1);
      rgba[i * 4 + 0] = Math.round(t * 255);
      rgba[i * 4 + 1] = Math.round(Math.sin(t * Math.PI) * 220);
      rgba[i * 4 + 2] = Math.round((1.0 - t) * 140 * (t > 0.01 ? 1 : 0.15));
      rgba[i * 4 + 3] = 255;
    }
  }
  return rgba;
}

/**
 * Create a decoupled Browser WebGPU / Canvas2D / Headless Viewer instance.
 */
export function createBrowserWebGpuView({
  canvas = null,
  width = 320,
  height = 240,
  preferWebGpu = true,
  activePass = 'beauty',
} = {}) {
  if (typeof width !== 'number' || !Number.isFinite(width) || !Number.isInteger(width) || width < 1 || width > 16384) {
    throw new RangeError(`[ulg-view] createBrowserWebGpuView width must be a finite integer in [1, 16384] (got ${width})`);
  }
  if (typeof height !== 'number' || !Number.isFinite(height) || !Number.isInteger(height) || height < 1 || height > 16384) {
    throw new RangeError(`[ulg-view] createBrowserWebGpuView height must be a finite integer in [1, 16384] (got ${height})`);
  }
  let currentPass = ULG_VIEW_PASS_NAMES.includes(activePass) ? activePass : 'beauty';
  let gpuState = null;
  let lastFrame = null;
  let backend = canvas ? 'canvas2d' : 'headless-cpu';

  function destroyGpuState() {
    if (!gpuState) return;
    if (gpuState.texture) {
      try { gpuState.texture.destroy(); } catch {}
    }
    if (gpuState.device && typeof gpuState.device.destroy === 'function') {
      try { gpuState.device.destroy(); } catch {}
    }
    gpuState = null;
  }

  async function initWebGpuIfAvailable() {
    if (!canvas || !preferWebGpu) return false;
    const nav = globalThis.navigator;
    if (!nav || !nav.gpu || typeof canvas.getContext !== 'function') return false;
    destroyGpuState();
    let device = null;
    try {
      const adapter = await nav.gpu.requestAdapter();
      if (!adapter) return false;
      device = await adapter.requestDevice();
      const ctx = canvas.getContext('webgpu');
      if (!ctx) {
        if (device && typeof device.destroy === 'function') {
          try { device.destroy(); } catch {}
        }
        return false;
      }
      const format = nav.gpu.getPreferredCanvasFormat
        ? nav.gpu.getPreferredCanvasFormat()
        : 'bgra8unorm';
      ctx.configure({ device, format, alphaMode: 'opaque' });

      const module = device.createShaderModule({ code: WEBGPU_PRESENT_WGSL });
      const pipeline = device.createRenderPipeline({
        layout: 'auto',
        vertex: { module, entryPoint: 'vs_fullscreen' },
        fragment: { module, entryPoint: 'fs_present', targets: [{ format }] },
        primitive: { topology: 'triangle-list' },
      });
      const sampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
      gpuState = { device, ctx, format, pipeline, sampler, texture: null, texW: 0, texH: 0 };
      backend = 'webgpu';
      return true;
    } catch {
      if (device && typeof device.destroy === 'function') {
        try { device.destroy(); } catch {}
      }
      gpuState = null;
      backend = 'canvas2d';
      return false;
    }
  }

  function presentRgbaToCanvas(rgba, w, h) {
    if (!canvas) return;
    if (gpuState) {
      const { device, ctx, pipeline, sampler } = gpuState;
      if (!gpuState.texture || gpuState.texW !== w || gpuState.texH !== h) {
        if (gpuState.texture) gpuState.texture.destroy();
        gpuState.texture = device.createTexture({
          size: [w, h, 1],
          format: 'rgba8unorm',
          usage: 0x04 | 0x02, // TEXTURE_BINDING | COPY_DST
        });
        gpuState.texW = w;
        gpuState.texH = h;
      }
      device.queue.writeTexture(
        { texture: gpuState.texture },
        rgba,
        { bytesPerRow: w * 4, rowsPerImage: h },
        [w, h, 1]
      );
      const bg = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: sampler },
          { binding: 1, resource: gpuState.texture.createView() },
        ],
      });
      const enc = device.createCommandEncoder();
      const pass = enc.beginRenderPass({
        colorAttachments: [{
          view: ctx.getCurrentTexture().createView(),
          clearValue: { r: 0.02, g: 0.03, b: 0.05, a: 1.0 },
          loadOp: 'clear',
          storeOp: 'store',
        }],
      });
      pass.setPipeline(pipeline);
      pass.setBindGroup(0, bg);
      pass.draw(3);
      pass.end();
      device.queue.submit([enc.finish()]);
      return;
    }

    if (typeof canvas.getContext === 'function') {
      const ctx2d = canvas.getContext('2d');
      if (ctx2d) {
        if (canvas.width !== w) canvas.width = w;
        if (canvas.height !== h) canvas.height = h;
        const img = ctx2d.createImageData(w, h);
        img.data.set(rgba);
        ctx2d.putImageData(img, 0, 0);
      }
    }
  }

  return {
    init: initWebGpuIfAvailable,
    getBackend: () => backend,
    getActivePass: () => currentPass,
    setActivePass(passName) {
      if (!ULG_VIEW_PASS_NAMES.includes(passName)) {
        throw new RangeError(`[ulg-view] Unknown render pass '${passName}'`);
      }
      currentPass = passName;
      if (lastFrame && canvas) {
        presentRgbaToCanvas(encodePassToRgba(lastFrame, currentPass), lastFrame.width, lastFrame.height);
      }
    },
    render(frameDescriptor, opts = {}) {
      const targetW = opts.width ?? (canvas ? canvas.width || width : width);
      const targetH = opts.height ?? (canvas ? canvas.height || height : height);
      const multiPass = renderMultiPassFrame(frameDescriptor, {
        width: targetW,
        height: targetH,
        backgroundRgb: opts.backgroundRgb,
      });
      lastFrame = multiPass;
      if (canvas) {
        presentRgbaToCanvas(encodePassToRgba(multiPass, currentPass), multiPass.width, multiPass.height);
      }
      return multiPass;
    },
    getLastFrame: () => lastFrame,
    dispose() {
      destroyGpuState();
      lastFrame = null;
    },
  };
}

function normalizeStudioEngineMode(mode) {
  const norm = String(mode ?? '').trim().toLowerCase();
  if (!norm) return null;
  if (
    norm === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1
    || norm === 'sse1'
    || norm === 'eshkol'
    || norm === '1'
    || norm === 'true'
    || norm === 'on'
  ) {
    return ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1;
  }
  if (
    norm === ULG_STUDIO_ENGINE_MODES.LEGACY
    || norm === 'legacy'
    || norm === 'classic'
    || norm === 'canonical'
    || norm === '0'
    || norm === 'false'
    || norm === 'off'
  ) {
    return ULG_STUDIO_ENGINE_MODES.LEGACY;
  }
  return null;
}

/**
 * Decoupled Studio Engine Switcher supporting configurable default mode
 * (`legacy-studio` or `eshkol-sse1`), URL query override (`?engine=eshkol-sse1`
 * or `?engine=legacy-studio`), explicit UI toggle, and fail-safe fallback when
 * WebGPU is unavailable.
 */
export function createStudioEngineToggle({
  search = null,
  initialEngine = null,
  defaultEngine = ULG_STUDIO_ENGINE_MODES.LEGACY,
  supportsWebGpu = true,
  requireWebGpu = false,
} = {}) {
  const effectiveSearch = search !== null
    ? String(search)
    : String(globalThis.location?.search || '');

  const params = new URLSearchParams(
    effectiveSearch.startsWith('?') ? effectiveSearch.slice(1) : effectiveSearch
  );
  const urlEngine = normalizeStudioEngineMode(params.get('engine'));
  const urlSse1Flag = normalizeStudioEngineMode(params.get('eshkolSse1Engine'));
  const normalizedDefault = normalizeStudioEngineMode(defaultEngine) || ULG_STUDIO_ENGINE_MODES.LEGACY;
  const normalizedInitial = normalizeStudioEngineMode(initialEngine);

  let requestedEngine = normalizedDefault;
  let source = normalizedDefault === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1
    ? 'default-on'
    : 'default-off';

  if (normalizedInitial !== null) {
    requestedEngine = normalizedInitial;
    source = 'explicit-init';
  } else if (urlEngine !== null) {
    requestedEngine = urlEngine;
    source = 'url-query';
  } else if (urlSse1Flag !== null) {
    requestedEngine = urlSse1Flag;
    source = 'url-query';
  }

  let webGpuAvailable = Boolean(supportsWebGpu);
  const listeners = new Set();

  function computeState() {
    const wantsSse1 = requestedEngine === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1;
    const blockedByWebGpu = wantsSse1 && requireWebGpu && !webGpuAvailable;
    const effectiveEngine = (wantsSse1 && !blockedByWebGpu)
      ? ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1
      : ULG_STUDIO_ENGINE_MODES.LEGACY;
    const defaultIsSse1 = normalizedDefault === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1;
    const queryParam = defaultIsSse1
      ? (effectiveEngine === ULG_STUDIO_ENGINE_MODES.LEGACY ? '?engine=legacy-studio' : '')
      : (effectiveEngine === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1 ? '?engine=eshkol-sse1' : '');
    return Object.freeze({
      requestedEngine,
      effectiveEngine,
      eshkolSse1Enabled: effectiveEngine === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1,
      defaultOff: !defaultIsSse1,
      defaultEngine: normalizedDefault,
      source,
      fallbackReason: blockedByWebGpu ? 'webgpu-unavailable' : null,
      queryParam,
    });
  }

  function emit() {
    const state = computeState();
    for (const fn of listeners) {
      try { fn(state); } catch {}
    }
    return state;
  }

  return {
    getState: computeState,
    isEshkolSse1Active: () => computeState().eshkolSse1Enabled,
    resolveEffectiveEngine: () => computeState().effectiveEngine,
    setEngine(mode) {
      const norm = normalizeStudioEngineMode(mode);
      if (norm === ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1) {
        requestedEngine = ULG_STUDIO_ENGINE_MODES.ESHKOL_SSE1;
        source = 'ui-toggle';
      } else {
        requestedEngine = ULG_STUDIO_ENGINE_MODES.LEGACY;
        source = 'ui-toggle';
      }
      return emit();
    },
    setWebGpuSupported(supported) {
      webGpuAvailable = Boolean(supported);
      return emit();
    },
    toQueryParam: () => computeState().queryParam,
    subscribe(listener) {
      if (typeof listener === 'function') listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

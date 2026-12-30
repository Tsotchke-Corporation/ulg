// Canonical Direct-Buffer Cook-Torrance GGX PBR + Depth-Occluded Volumetric WebGPU Renderer
// for the ULG 3D Emergent Material Workshop (`src/demos/ulgWorkshopRenderer.js`).
//
// Strictly dogfoods ULG's canonical `ULG_MATERIAL_PBR_WGSL` (Cook-Torrance GGX + complex
// (n, k) Fresnel + Kirchhoff `ulg_thermal_emission_lin` + ACES Filmic), `WORKSHOP_MAT_ROW_WGSL`,
// and `unifiedAbi.js` live GPU field buffers (`fluidReadBuf`, `emBufA`, `neutronBufA`):
//   - Renders ALL 8 physical primitive shapes (`Box`, `Cylinder`, `Sphere`, `Tube` with
//     exact per-instance `innerRadiusRatio` bore geometry, `Cone`, `Torus` matching physics
//     `r_min = min(sc.y, 0.28 * r_out)`, parameterized `Gear` 6..24 teeth, pitched `Blade`)
//     from live GPU `WorkshopBody` + `WorkshopSubPrim` buffers with zero CPU pose round-trip.
//   - Two-pass solid pipeline (opaque depth-writing pass + sorted translucent non-depth-writing
//     pass) so transparent dielectrics (`SiO2`, `LiF`, `H2O`) never erase metals behind them.
//   - Depth-occluded 3D Volumetric Multiphysics Raymarch reading opaque `texture_depth_2d`
//     with premultiplied ACES+sRGB radiance — zero X-ray bleed through solid steel vessels.
//   - Interactive Build-mode 3D X/Y/Z axis gizmo + hollow-bore analytical `Tube` ray picking
//     + translation-invariant camera-centered metric floor + Dark Lab / Paper Light themes.
//   - Strictly <= 5 storage buffers/stage, Apple Metal & Vulkan WGSL safe.

import { ULG_MATERIAL_PBR_WGSL } from '../visualization/ulgMaterialPbrWgsl.js';
import {
  buildEmSensorWgsl,
  packEmSensorUniformVec4
} from '../visualization/ulgEmSpectrumWgsl.js';
import { configureCompatibleWebGpuCanvas } from '../runtime/shared/webgpuCompat.js';
import {
  UNIFIED_FLUID_ABI_WGSL,
  UNIFIED_EM_ABI_WGSL,
  UNIFIED_NEUTRON_ABI_WGSL,
  GPU_BUFFER_USAGE
} from '../runtime/unified/unifiedAbi.js';
import {
  SCHROEDER_TREE_META_BYTES,
  SCHROEDER_TREE_META_WGSL
} from '../runtime/unified/schroederFieldTreeGpu.js';
import {
  UNIFIED_MPM_SOLID_RENDER_WGSL,
  UNIFIED_MELT_ISO_RENDER_WGSL,
  UNIFIED_MPM_MELT_DROPLET_WGSL
} from '../runtime/unified/unifiedWorldRenderer.js';
import { WORKSHOP_MAT_ROW_BYTES, WORKSHOP_MAT_ROW_WGSL } from '../runtime/unified/workshopMaterialPhysics.js';
import { buildSymmetricGearProfile2D } from '../runtime/unified/workshopMeshPpfGpu.js';
import {
  buildWingsRenderBuffers,
  raycastWingsMeshLocal
} from '../runtime/unified/workshopWingsMeshEngine.js';
import { createWebGpuSpatialUiPanelRenderer } from '../runtime/shared/webxrSpatialUiPanel.js';
import { createWorkshopInVolumeRenderer } from './workshopInVolumeRenderer.js';
import {
  MAX_WORKSHOP_BODIES,
  MAX_WORKSHOP_SUB_PRIMS,
  WORKSHOP_BODY_BYTES,
  WORKSHOP_SUB_BYTES,
  eulerDegToQuat,
  quatMul,
  quatNorm,
  quatRotateVec
} from '../runtime/unified/workshopAssemblyCompiler.js';

export const ULG_WORKSHOP_RENDERER_SCHEMA = 'ulg.workshop.webgpu-renderer.v1';

// ---- Camera & Matrix Math ----

function normalize3(v) {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}
function cross3(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function dot3(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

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
  if (!Number.isFinite(det) || Math.abs(det) < 1e-12) return inv;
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

export function computeCameraRenderChart(camera) {
  const dist = Math.max(1e-16, Number.isFinite(camera?.distance) ? camera.distance : 2.65);
  const tx = Number.isFinite(camera?.target?.[0]) ? camera.target[0] : 0;
  const ty = Number.isFinite(camera?.target?.[1]) ? camera.target[1] : 0.55;
  const tz = Number.isFinite(camera?.target?.[2]) ? camera.target[2] : 0;
  const maxTargetAbs = Math.max(Math.abs(tx), Math.abs(ty), Math.abs(tz));
  // Preserve 100% bit-exact lab-scale world space when camera is within standard meter bench bounds!
  if (dist >= 0.25 && dist <= 250.0 && maxTargetAbs <= 250.0) {
    return {
      isFloatingOrigin: false,
      renderOrigin: [0, 0, 0],
      renderScale: 1.0,
      distSi: dist,
      targetSi: [tx, ty, tz]
    };
  }
  const lv = Math.max(-64, Math.min(96, Math.round(Math.log2(dist))));
  const renderScale = Math.pow(2, lv);
  return {
    isFloatingOrigin: true,
    renderOrigin: [tx, ty, tz],
    renderScale,
    distSi: dist,
    targetSi: [tx, ty, tz]
  };
}

export function buildCameraViewProj(camera, aspect) {
  const pitch = Math.max(-1.52, Math.min(1.52, Number.isFinite(camera?.pitch) ? camera.pitch : 0.42));
  const yaw = Number.isFinite(camera?.yaw) ? camera.yaw : 0.62;
  const chart = computeCameraRenderChart(camera);
  const { isFloatingOrigin, renderOrigin, renderScale, distSi, targetSi } = chart;
  const safeAspect = Number.isFinite(aspect) && aspect > 0.05 ? aspect : 1.0;
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);

  const eyeSi = [
    targetSi[0] + distSi * cp * sy,
    targetSi[1] + distSi * sp,
    targetSi[2] + distSi * cp * cy
  ];
  const distRender = distSi / renderScale;
  const txR = isFloatingOrigin ? 0 : targetSi[0];
  const tyR = isFloatingOrigin ? 0 : targetSi[1];
  const tzR = isFloatingOrigin ? 0 : targetSi[2];
  const eye = [
    txR + distRender * cp * sy,
    tyR + distRender * sp,
    tzR + distRender * cp * cy
  ];
  const f = normalize3([txR - eye[0], tyR - eye[1], tzR - eye[2]]);
  const rawR = cross3(f, [0, 1, 0]);
  const r = Math.hypot(rawR[0], rawR[1], rawR[2]) > 1e-5
    ? normalize3(rawR)
    : normalize3([cy, 0, -sy]);
  const u = cross3(r, f);
  const view = new Float32Array([
    r[0], u[0], -f[0], 0,
    r[1], u[1], -f[1], 0,
    r[2], u[2], -f[2], 0,
    -dot3(r, eye), -dot3(u, eye), dot3(f, eye), 1
  ]);
  const fovRad = 0.72;
  const near = Math.max(1e-4, distRender * 0.02);
  const far = Math.max(400.0, isFloatingOrigin ? distRender * 2000.0 : Math.max(8500.0, distRender * 2000.0));
  const t = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1.0 / (near - far);
  const proj = new Float32Array([
    t / Math.max(0.2, safeAspect), 0, 0, 0,
    0, t, 0, 0,
    0, 0, far * nf, -1,
    0, 0, near * far * nf, 0
  ]);
  const vp = new Float32Array(16);
  for (let c = 0; c < 4; c += 1) {
    for (let row = 0; row < 4; row += 1) {
      vp[c * 4 + row] =
        proj[0 * 4 + row] * view[c * 4 + 0]
        + proj[1 * 4 + row] * view[c * 4 + 1]
        + proj[2 * 4 + row] * view[c * 4 + 2]
        + proj[3 * 4 + row] * view[c * 4 + 3];
    }
  }
  const invVp = invertMat4(vp);
  return { eye, eyeSi, vp, invVp, right: r, up: u, forward: f, renderOrigin, renderScale, isFloatingOrigin };
}

export function cameraRayFromNdc(camera, aspect, ndcX, ndcY) {
  const { eyeSi, invVp } = buildCameraViewProj(camera, aspect);
  const unproj = (z) => {
    const x = invVp[0] * ndcX + invVp[4] * ndcY + invVp[8] * z + invVp[12];
    const y = invVp[1] * ndcX + invVp[5] * ndcY + invVp[9] * z + invVp[13];
    const zz = invVp[2] * ndcX + invVp[6] * ndcY + invVp[10] * z + invVp[14];
    const w = invVp[3] * ndcX + invVp[7] * ndcY + invVp[11] * z + invVp[15] || 1;
    return [x / w, y / w, zz / w];
  };
  const pNear = unproj(0.0);
  const pFar = unproj(1.0);
  return { origin: eyeSi, dir: normalize3([pFar[0] - pNear[0], pFar[1] - pNear[1], pFar[2] - pNear[2]]) };
}

/**
 * Project a part's 3D world-space OBB (8 corners + center) into 2D viewport pixel bounds
 * using exact floating-origin f64 camera-chart rebasing — works across all 40 OOM (1e-15 m .. 1e25 m)!
 */
export function projectPartScreenBounds(part, camera, aspect, viewportW, viewportH, precomputedCam = null) {
  if (!part || !Array.isArray(part.pos) || !Array.isArray(part.scale)) return null;
  const cam = precomputedCam || buildCameraViewProj(camera, aspect);
  const { vp, renderOrigin, renderScale } = cam;
  const invS = 1.0 / renderScale;
  const cx = (part.pos[0] - renderOrigin[0]) * invS;
  const cy = (part.pos[1] - renderOrigin[1]) * invS;
  const cz = (part.pos[2] - renderOrigin[2]) * invS;
  const q = eulerDegToQuat(part.rotDeg);
  const sx = Math.abs(part.scale[0] || 0) * invS;
  const sy = Math.abs(part.scale[1] || 0) * invS;
  const sz = Math.abs(part.scale[2] || 0) * invS;

  const projectPt = (px, py, pz) => {
    const clipX = vp[0] * px + vp[4] * py + vp[8] * pz + vp[12];
    const clipY = vp[1] * px + vp[5] * py + vp[9] * pz + vp[13];
    const clipZ = vp[2] * px + vp[6] * py + vp[10] * pz + vp[14];
    const clipW = vp[3] * px + vp[7] * py + vp[11] * pz + vp[15];
    if (!(clipW > 1e-7) || clipZ < -clipW || clipZ > clipW * 1.0001) return null;
    const ndcX = clipX / clipW;
    const ndcY = clipY / clipW;
    return [
      (ndcX * 0.5 + 0.5) * viewportW,
      (0.5 - ndcY * 0.5) * viewportH
    ];
  };

  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let visiblePts = 0;
  const cProj = projectPt(cx, cy, cz);
  if (cProj) {
    minX = maxX = cProj[0];
    minY = maxY = cProj[1];
    visiblePts += 1;
  }
  for (const ax of [-1, 1]) {
    for (const ay of [-1, 1]) {
      for (const az of [-1, 1]) {
        const rv = quatRotateVec(q, [ax * sx, ay * sy, az * sz]);
        const sp = projectPt(cx + rv[0], cy + rv[1], cz + rv[2]);
        if (!sp) continue;
        if (sp[0] < minX) minX = sp[0];
        if (sp[0] > maxX) maxX = sp[0];
        if (sp[1] < minY) minY = sp[1];
        if (sp[1] > maxY) maxY = sp[1];
        visiblePts += 1;
      }
    }
  }
  if (visiblePts === 0) return null;
  return {
    minX,
    minY,
    maxX,
    maxY,
    centerX: cProj ? cProj[0] : 0.5 * (minX + maxX),
    centerY: cProj ? cProj[1] : 0.5 * (minY + maxY),
    inFront: true
  };
}

// ---- Unit Procedural Mesh Builders (`pos.xyz, norm.xyz, uv_tag.xy` = 8 floats/vert) ----
// uv_tag.x encodes radial ring flag for `Tube` (0 = outer wall, 1 = inner bore wall) so ONE mesh
// adapts cleanly to EVERY instance's exact `innerRadiusRatio` inside `vs_solid`.

function padIndices(idxArr) {
  const arr = idxArr instanceof Uint16Array ? idxArr : new Uint16Array(idxArr);
  if (arr.length % 2 !== 0) {
    const out = new Uint16Array(arr.length + 1);
    out.set(arr);
    out[arr.length] = arr[arr.length - 1] || 0;
    return { indices: out, drawCount: arr.length };
  }
  return { indices: arr, drawCount: arr.length };
}

function buildBoxMesh() {
  const v = [
    // +Z
    -1, -1, 1, 0, 0, 1, 0, 0,  1, -1, 1, 0, 0, 1, 0, 0,  1, 1, 1, 0, 0, 1, 0, 0,  -1, 1, 1, 0, 0, 1, 0, 0,
    // -Z
    1, -1, -1, 0, 0, -1, 0, 0, -1, -1, -1, 0, 0, -1, 0, 0, -1, 1, -1, 0, 0, -1, 0, 0, 1, 1, -1, 0, 0, -1, 0, 0,
    // +Y
    -1, 1, 1, 0, 1, 0, 0, 0,   1, 1, 1, 0, 1, 0, 0, 0,   1, 1, -1, 0, 1, 0, 0, 0,  -1, 1, -1, 0, 1, 0, 0, 0,
    // -Y
    -1, -1, -1, 0, -1, 0, 0, 0, 1, -1, -1, 0, -1, 0, 0, 0, 1, -1, 1, 0, -1, 0, 0, 0, -1, -1, 1, 0, -1, 0, 0, 0,
    // +X
    1, -1, 1, 1, 0, 0, 0, 0,   1, -1, -1, 1, 0, 0, 0, 0, 1, 1, -1, 1, 0, 0, 0, 0,  1, 1, 1, 1, 0, 0, 0, 0,
    // -X
    -1, -1, -1, -1, 0, 0, 0, 0, -1, -1, 1, -1, 0, 0, 0, 0, -1, 1, 1, -1, 0, 0, 0, 0, -1, 1, -1, -1, 0, 0, 0, 0
  ];
  const idx = [
    0, 1, 2, 0, 2, 3,  4, 5, 6, 4, 6, 7,  8, 9, 10, 8, 10, 11,
    12, 13, 14, 12, 14, 15,  16, 17, 18, 16, 18, 19,  20, 21, 22, 20, 22, 23
  ];
  const p = padIndices(idx);
  return { vertices: new Float32Array(v), indices: p.indices, drawCount: p.drawCount };
}

function buildCylinderMesh(seg = 24) {
  const v = [];
  const idx = [];
  // Top cap
  v.push(0, 1, 0, 0, 1, 0, 0, 0);
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    v.push(Math.sin(a), 1, Math.cos(a), 0, 1, 0, 0, 0);
  }
  for (let i = 0; i < seg; i += 1) idx.push(0, i + 1, ((i + 1) % seg) + 1);
  // Bottom cap
  const bo = v.length / 8;
  v.push(0, -1, 0, 0, -1, 0, 0, 0);
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    v.push(Math.sin(a), -1, Math.cos(a), 0, -1, 0, 0, 0);
  }
  for (let i = 0; i < seg; i += 1) idx.push(bo, bo + ((i + 1) % seg) + 1, bo + i + 1);
  // Sides
  const so = v.length / 8;
  for (let i = 0; i <= seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    const x = Math.sin(a), z = Math.cos(a);
    v.push(x, 1, z, x, 0, z, 0, 0, x, -1, z, x, 0, z, 0, 0);
  }
  for (let i = 0; i < seg; i += 1) {
    const a = so + i * 2;
    idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  const p = padIndices(idx);
  return { vertices: new Float32Array(v), indices: p.indices, drawCount: p.drawCount };
}

function buildSphereMesh(wSeg = 20, hSeg = 14) {
  const v = [];
  const idx = [];
  for (let y = 0; y <= hSeg; y += 1) {
    const phi = (y / hSeg) * Math.PI;
    for (let x = 0; x <= wSeg; x += 1) {
      const th = (x / wSeg) * Math.PI * 2;
      const nx = -Math.sin(phi) * Math.cos(th);
      const ny = Math.cos(phi);
      const nz = Math.sin(phi) * Math.sin(th);
      v.push(nx, ny, nz, nx, ny, nz, 0, 0);
    }
  }
  const st = wSeg + 1;
  for (let y = 0; y < hSeg; y += 1) {
    for (let x = 0; x < wSeg; x += 1) {
      const a = y * st + x, b = a + 1, c = a + st, d = c + 1;
      if (y !== 0) idx.push(a, d, b);
      if (y !== hSeg - 1) idx.push(a, c, d);
    }
  }
  const p = padIndices(idx);
  return { vertices: new Float32Array(v), indices: p.indices, drawCount: p.drawCount };
}

// Hollow Tube mesh with tag.x = 1.0 on inner-bore vertices so vertex shader scales exact innerRadiusRatio!
function buildTubeMesh(seg = 28) {
  const v = [];
  const idx = [];
  // Outer wall (tag = 0)
  const oWall = 0;
  for (let i = 0; i <= seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    const x = Math.sin(a), z = Math.cos(a);
    v.push(x, 1, z, x, 0, z, 0, 0, x, -1, z, x, 0, z, 0, 0);
  }
  for (let i = 0; i < seg; i += 1) {
    const a = oWall + i * 2;
    idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
  }
  // Inner bore wall (tag = 1, inward normal)
  const iWall = v.length / 8;
  for (let i = 0; i <= seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    const x = Math.sin(a), z = Math.cos(a);
    v.push(x, 1, z, -x, 0, -z, 1, 0, x, -1, z, -x, 0, -z, 1, 0);
  }
  for (let i = 0; i < seg; i += 1) {
    const a = iWall + i * 2;
    idx.push(a, a + 3, a + 1, a, a + 2, a + 3);
  }
  // Top annular ring (outer tag=0, inner tag=1)
  const tCap = v.length / 8;
  for (let i = 0; i <= seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    const x = Math.sin(a), z = Math.cos(a);
    v.push(x, 1, z, 0, 1, 0, 0, 0, x, 1, z, 0, 1, 0, 1, 0);
  }
  for (let i = 0; i < seg; i += 1) {
    const a = tCap + i * 2;
    idx.push(a, a + 2, a + 3, a, a + 3, a + 1);
  }
  // Bottom annular ring
  const bCap = v.length / 8;
  for (let i = 0; i <= seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    const x = Math.sin(a), z = Math.cos(a);
    v.push(x, -1, z, 0, -1, 0, 0, 0, x, -1, z, 0, -1, 0, 1, 0);
  }
  for (let i = 0; i < seg; i += 1) {
    const a = bCap + i * 2;
    idx.push(a, a + 3, a + 2, a, a + 1, a + 3);
  }
  const p = padIndices(idx);
  return { vertices: new Float32Array(v), indices: p.indices, drawCount: p.drawCount };
}

function buildConeMesh(seg = 24) {
  const v = [];
  const idx = [];
  // Bottom cap
  v.push(0, -1, 0, 0, -1, 0, 0, 0);
  for (let i = 0; i < seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    v.push(Math.sin(a), -1, Math.cos(a), 0, -1, 0, 0, 0);
  }
  for (let i = 0; i < seg; i += 1) idx.push(0, ((i + 1) % seg) + 1, i + 1);
  // Sloped wall
  const so = v.length / 8;
  const ny = 1 / Math.sqrt(5), nr = 2 / Math.sqrt(5);
  for (let i = 0; i <= seg; i += 1) {
    const a = (i / seg) * Math.PI * 2;
    const x = Math.sin(a), z = Math.cos(a);
    v.push(0, 1, 0, x * nr, ny, z * nr, 0, 0, x, -1, z, x * nr, ny, z * nr, 0, 0);
  }
  for (let i = 0; i < seg; i += 1) {
    const a = so + i * 2;
    idx.push(a, a + 1, a + 3);
  }
  const p = padIndices(idx);
  return { vertices: new Float32Array(v), indices: p.indices, drawCount: p.drawCount };
}

// Parametric Unit Torus (`pos` = ring unit circle `(cu, 0, su)`, `norm` = tube unit normal `(ct*cu, st, ct*su)`):
// `vs_solid` computes exact `pos * R_maj + norm * r_min` matching `sub_solid_sdf_local` (`R = 0.72*r_out`, `r_min = min(sc.y, 0.28*r_out)`).
function buildTorusMesh(radSeg = 28, tubSeg = 16) {
  const v = [];
  const idx = [];
  for (let i = 0; i <= radSeg; i += 1) {
    const u = (i / radSeg) * Math.PI * 2;
    const cu = Math.cos(u), su = Math.sin(u);
    for (let j = 0; j <= tubSeg; j += 1) {
      const th = (j / tubSeg) * Math.PI * 2;
      const ct = Math.cos(th), st = Math.sin(th);
      v.push(cu, 0.0, su, ct * cu, st, ct * su, 0, 0);
    }
  }
  const st = tubSeg + 1;
  for (let i = 0; i < radSeg; i += 1) {
    for (let j = 0; j < tubSeg; j += 1) {
      const a = i * st + j, b = a + 1, c = a + st, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const p = padIndices(idx);
  return { vertices: new Float32Array(v), indices: p.indices, drawCount: p.drawCount };
}

// Parameterized Toothed Spur Gear mesh (`teeth` in 6..24) sharing exact 1:1 profile with `workshopMeshPpfGpu.js`!
export function buildGearMesh(teethIn = 12) {
  const ring = buildSymmetricGearProfile2D(teethIn, 1.0);
  const seg = ring.length;
  const v = [];
  const idx = [];
  // Top face
  v.push(0, 1, 0, 0, 1, 0, 0, 0);
  for (let i = 0; i < seg; i += 1) {
    v.push(ring[i][0], 1, ring[i][1], 0, 1, 0, 0, 0);
  }
  for (let i = 0; i < seg; i += 1) idx.push(0, i + 1, ((i + 1) % seg) + 1);
  // Bottom face
  const bo = v.length / 8;
  v.push(0, -1, 0, 0, -1, 0, 0, 0);
  for (let i = 0; i < seg; i += 1) {
    v.push(ring[i][0], -1, ring[i][1], 0, -1, 0, 0, 0);
  }
  for (let i = 0; i < seg; i += 1) idx.push(bo, bo + ((i + 1) % seg) + 1, bo + i + 1);
  // Tooth sides with exact outward flat normals `normalize3([-dz, 0, dx])` -> verify outward sign via CCW!
  for (let i = 0; i < seg; i += 1) {
    const x0 = ring[i][0], z0 = ring[i][1];
    const x1 = ring[(i + 1) % seg][0], z1 = ring[(i + 1) % seg][1];
    const dx = x1 - x0, dz = z1 - z0;
    const [nx, ny, nz] = normalize3([-dz, 0, dx]);
    const o = v.length / 8;
    v.push(x0, 1, z0, nx, ny, nz, 0, 0);
    v.push(x0, -1, z0, nx, ny, nz, 0, 0);
    v.push(x1, -1, z1, nx, ny, nz, 0, 0);
    v.push(x1, 1, z1, nx, ny, nz, 0, 0);
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const p = padIndices(idx);
  return { vertices: new Float32Array(v), indices: p.indices, drawCount: p.drawCount };
}

// Pitched Turbine Blade uses unrotated unit box; rigid +0.45 rad Y twist is applied AFTER scale in vs_solid (zero shear!)
function buildBladeMesh() {
  return buildBoxMesh();
}

// Solid 3D X/Y/Z axis arrow gizmo (cylinder shafts + cone arrowheads + center hub; tag.x = axisId 0..2 or 3 hub)
function buildGizmoArrowMesh() {
  const v = [];
  const idx = [];
  const pushV = (px, py, pz, nx, ny, nz, axisId, tipFlag) => {
    const id = v.length / 8;
    v.push(px, py, pz, nx, ny, nz, axisId, tipFlag);
    return id;
  };
  const addAxisArrow = (axisId, dir, u, w) => {
    const seg = 12;
    const t0 = 0.028;
    const tShaft = 0.33;
    const rShaft = 0.015;
    const tConeBase = 0.315;
    const tConeTip = 0.46;
    const rCone = 0.044;
    const pt = (t, r, c, s) => [
      dir[0] * t + (u[0] * c + w[0] * s) * r,
      dir[1] * t + (u[1] * c + w[1] * s) * r,
      dir[2] * t + (u[2] * c + w[2] * s) * r
    ];
    // Cylinder shaft (outward CCW around +dir)
    const sBase = v.length / 8;
    for (let i = 0; i <= seg; i += 1) {
      const a = (i / seg) * Math.PI * 2;
      const c = Math.cos(a), s = Math.sin(a);
      const nr = [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s];
      const p0 = pt(t0, rShaft, c, s);
      const p1 = pt(tShaft, rShaft, c, s);
      pushV(p0[0], p0[1], p0[2], nr[0], nr[1], nr[2], axisId, 0);
      pushV(p1[0], p1[1], p1[2], nr[0], nr[1], nr[2], axisId, 0);
    }
    for (let i = 0; i < seg; i += 1) {
      const a0 = sBase + i * 2;
      idx.push(a0, a0 + 2, a0 + 3, a0, a0 + 3, a0 + 1);
    }
    // Arrowhead cone sides
    const dh = tConeTip - tConeBase;
    const invLen = 1 / Math.hypot(dh, rCone);
    const tipP = [dir[0] * tConeTip, dir[1] * tConeTip, dir[2] * tConeTip];
    for (let i = 0; i < seg; i += 1) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      const am = 0.5 * (a0 + a1);
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      const cm = Math.cos(am), sm = Math.sin(am);
      const p0 = pt(tConeBase, rCone, c0, s0);
      const p1 = pt(tConeBase, rCone, c1, s1);
      const n0 = [
        ((u[0] * c0 + w[0] * s0) * dh + dir[0] * rCone) * invLen,
        ((u[1] * c0 + w[1] * s0) * dh + dir[1] * rCone) * invLen,
        ((u[2] * c0 + w[2] * s0) * dh + dir[2] * rCone) * invLen
      ];
      const n1 = [
        ((u[0] * c1 + w[0] * s1) * dh + dir[0] * rCone) * invLen,
        ((u[1] * c1 + w[1] * s1) * dh + dir[1] * rCone) * invLen,
        ((u[2] * c1 + w[2] * s1) * dh + dir[2] * rCone) * invLen
      ];
      const nm = [
        ((u[0] * cm + w[0] * sm) * dh + dir[0] * rCone) * invLen,
        ((u[1] * cm + w[1] * sm) * dh + dir[1] * rCone) * invLen,
        ((u[2] * cm + w[2] * sm) * dh + dir[2] * rCone) * invLen
      ];
      const i0 = pushV(p0[0], p0[1], p0[2], n0[0], n0[1], n0[2], axisId, 1);
      const i1 = pushV(p1[0], p1[1], p1[2], n1[0], n1[1], n1[2], axisId, 1);
      const it = pushV(tipP[0], tipP[1], tipP[2], nm[0], nm[1], nm[2], axisId, 1);
      idx.push(i0, i1, it);
    }
    // Cone base cap (outward -dir)
    const bc = pushV(dir[0] * tConeBase, dir[1] * tConeBase, dir[2] * tConeBase, -dir[0], -dir[1], -dir[2], axisId, 1);
    const bRing = v.length / 8;
    for (let i = 0; i < seg; i += 1) {
      const a = (i / seg) * Math.PI * 2;
      const p = pt(tConeBase, rCone, Math.cos(a), Math.sin(a));
      pushV(p[0], p[1], p[2], -dir[0], -dir[1], -dir[2], axisId, 1);
    }
    for (let i = 0; i < seg; i += 1) {
      idx.push(bc, bRing + ((i + 1) % seg), bRing + i);
    }
  };

  addAxisArrow(0, [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  addAxisArrow(1, [0, 1, 0], [0, 0, 1], [1, 0, 0]);
  addAxisArrow(2, [0, 0, 1], [1, 0, 0], [0, 1, 0]);

  // Center hub cube (axisId = 3)
  const h = 0.030;
  const hubBox = buildBoxMesh();
  const hBase = v.length / 8;
  for (let i = 0; i < hubBox.vertices.length; i += 8) {
    v.push(
      hubBox.vertices[i] * h, hubBox.vertices[i + 1] * h, hubBox.vertices[i + 2] * h,
      hubBox.vertices[i + 3], hubBox.vertices[i + 4], hubBox.vertices[i + 5],
      3, 0
    );
  }
  for (let i = 0; i < hubBox.drawCount; i += 1) {
    idx.push(hBase + hubBox.indices[i]);
  }
  const p = padIndices(idx);
  return { vertices: new Float32Array(v), indices: p.indices, drawCount: p.drawCount };
}

// World-space 3D interactive tool reticle (orthogonal rings + inner core sphere; tag.x = 0 ring, 1 core)
function buildToolReticleMesh() {
  const v = [];
  const idx = [];
  const addRing = (axisY) => {
    const majSeg = 24;
    const minSeg = 8;
    const R = 0.23;
    const r = 0.013;
    const base = v.length / 8;
    for (let i = 0; i <= majSeg; i += 1) {
      const u = (i / majSeg) * Math.PI * 2;
      const cu = Math.cos(u), su = Math.sin(u);
      for (let j = 0; j <= minSeg; j += 1) {
        const th = (j / minSeg) * Math.PI * 2;
        const ct = Math.cos(th), st = Math.sin(th);
        const rr = R + r * ct;
        const x = rr * cu, y = r * st, z = rr * su;
        const nx = ct * cu, ny = st, nz = ct * su;
        if (axisY) {
          v.push(x, y, z, nx, ny, nz, 0, 0);
        } else {
          v.push(x, z, y, nx, nz, ny, 0, 0);
        }
      }
    }
    const stride = minSeg + 1;
    for (let i = 0; i < majSeg; i += 1) {
      for (let j = 0; j < minSeg; j += 1) {
        const a = base + i * stride + j;
        const b = a + stride;
        idx.push(a, b, b + 1, a, b + 1, a + 1);
      }
    }
  };
  addRing(true);
  addRing(false);
  const core = buildSphereMesh(12, 8);
  const cBase = v.length / 8;
  const cr = 0.052;
  for (let i = 0; i < core.vertices.length; i += 8) {
    v.push(
      core.vertices[i] * cr, core.vertices[i + 1] * cr, core.vertices[i + 2] * cr,
      core.vertices[i + 3], core.vertices[i + 4], core.vertices[i + 5],
      1, 0
    );
  }
  for (let i = 0; i < core.drawCount; i += 1) {
    idx.push(cBase + core.indices[i]);
  }
  const p = padIndices(idx);
  return { vertices: new Float32Array(v), indices: p.indices, drawCount: p.drawCount };
}

// ---- WGSL Shaders ----

const MAX_BB_POINT_LIGHTS = 8;
const FRAME_UNIFORMS_BYTES = 640;

const WORKSHOP_EM_SENSOR_WGSL = buildEmSensorWgsl('fr.em_sensor');

const WORKSHOP_RENDER_UNIFORMS_WGSL = /* wgsl */ `
struct FrameUniforms {
  vp: mat4x4<f32>,
  inv_vp: mat4x4<f32>,
  eye_time: vec4<f32>,         // xyz = eye (render-chart), w = sim_time
  light_dir: vec4<f32>,        // xyz = sun dir, w = light_theme (0 dark, 1 paper light, -1 lights out)
  grid_dims: vec4<u32>,        // xyz = nx, ny, nz, w = cell_count
  domain_min: vec4<f32>,       // xyz = minM (sim-chart), w = overlay_mode (0=auto, 1=em, 2=fluid, 3=neutron, 4=off)
  domain_max: vec4<f32>,       // xyz = maxM (sim-chart), w = primary selected_sub_idx (-1 none)
  gizmo_pos: vec4<f32>,        // xyz = gizmo anchor (render-chart), w = gizmo_scale_render (0 hidden)
  cam_target: vec4<f32>,       // xyz = camera target (render-chart), w = gizmo_hover_axis (-1 none, 0/1/2)
  tool_ind: vec4<f32>,         // xyz = interactive tool pos (render-chart), w = tool_code (0 none, 1 grab, 2 torch, 3 cryo)
  sel_mask: array<vec4<u32>, 3>, // 384-bit multi-part selection bitmask (1 bit per sub_idx in 0..383)
  sim_xform: vec4<f32>,        // xyz = (simOrigin - renderOrigin) / renderScale, w = simScale / renderScale
  grid_params: vec4<f32>,      // x = floor_y_render, y = grid_minor_render, z = grid_major_render, w = grid_extent_render
  grid_origin: vec4<f32>,      // x = phase_major_x, y = phase_major_z, z = world_origin_x_render, w = world_origin_z_render
  em_sensor: vec4<f32>,        // x = log10LambdaMin [-13..+1], y = log10LambdaMax, z = sensorActive (0|1), w = gain
  bb_meta: vec4<f32>,                  // x = active_count (0..8), y = enabled (0|1), z = reserved, w = reserved
  bb_lights_pos: array<vec4<f32>, 8>,  // xyz = pos (render-chart), w = radius_render
  bb_lights_spec: array<vec4<f32>, 8>, // x = temp_k, y = emissivity, z = radius_si, w = source_sub_idx (-1 non-solid)
};
`;

const WORKSHOP_BB_POINT_LIGHTS_WGSL = /* wgsl */ `
fn ws_planck_vis_radiance(temp_k: f32, eps: f32) -> vec3<f32> {
  if (temp_k <= 760.0 || eps <= 1.0e-4) { return vec3<f32>(0.0); }
  let t_p = clamp(temp_k, 760.0, 40000.0);
  let c2 = 14387.769;
  let lam = vec3<f32>(0.615, 0.540, 0.455);
  let lam5 = lam * lam * lam * lam * lam;
  let ex = min(vec3<f32>(70.0), vec3<f32>(c2) / (lam * t_p));
  let b_raw = vec3<f32>(1.0) / (lam5 * max(vec3<f32>(1.0e-6), exp(ex) - vec3<f32>(1.0)));
  let ex65 = vec3<f32>(c2) / (lam * 6500.0);
  let b65 = vec3<f32>(1.0) / (lam5 * (exp(ex65) - vec3<f32>(1.0)));
  let wb_ref = b65 / max(1.0e-12, max(b65.r, max(b65.g, b65.b)));
  let wb = b_raw / max(vec3<f32>(1.0e-12), wb_ref);
  let max_c = max(1.0e-20, max(wb.r, max(wb.g, wb.b)));
  let chrom = wb / max_c;
  let ramp = smoothstep(760.0, 1140.0, t_p);
  let sb_lin = clamp(pow(t_p / 1200.0, 1.55) * 0.90 + log(1.0 + max(0.0, t_p - 1200.0) / 1400.0) * 0.70, 0.0, 9.0);
  return chrom * (ramp * sb_lin * eps);
}

fn ws_planck_point_radiance(temp_k: f32, eps: f32) -> vec3<f32> {
  if (eps <= 1.0e-4) { return vec3<f32>(0.0); }
  if (fr.em_sensor.z > 0.5) {
    if (temp_k <= 330.0) { return vec3<f32>(0.0); }
    let t_p = clamp(temp_k, 330.0, 40000.0);
    let bb_vis = ws_planck_vis_radiance(t_p, eps);
    let uv_s = smoothstep(2400.0, 8500.0, t_p) * 1.15 * eps;
    let xr_s = (smoothstep(8000.0, 24000.0, t_p) * 0.92 + smoothstep(1.0e5, 2.0e7, t_p) * 0.58) * eps;
    let warm_gain = smoothstep(330.0, 520.0, t_p) * eps;
    return em_sensor_map_rgb(bb_vis, t_p, uv_s, xr_s, 0.0, 0.0) * max(0.35, warm_gain);
  }
  return ws_planck_vis_radiance(temp_k, eps);
}

fn ws_bb_point_atten(dist_c: f32, light_r: f32) -> f32 {
  let r_eff = max(1.0e-5, light_r);
  let d_ratio = max(0.35, (dist_c - r_eff * 0.55) / r_eff);
  return 3.2 / (0.40 + d_ratio * d_ratio * 0.14);
}

fn ws_eval_bb_solid(
  world_pos: vec3<f32>,
  n: vec3<f32>,
  v: vec3<f32>,
  albedo_lin: vec3<f32>,
  f0_rgb: vec3<f32>,
  metallic: f32,
  roughness: f32,
  transmission: f32,
  self_sub_idx: f32
) -> vec3<f32> {
  if (fr.bb_meta.y < 0.5 || fr.bb_meta.x < 0.5) { return vec3<f32>(0.0); }
  let cnt = min(8u, u32(round(fr.bb_meta.x)));
  var acc = vec3<f32>(0.0);
  for (var i = 0u; i < cnt; i = i + 1u) {
    let spec = fr.bb_lights_spec[i];
    if (spec.w >= -0.25 && abs(spec.w - self_sub_idx) < 0.25) { continue; }
    let lp = fr.bb_lights_pos[i];
    let to_l = lp.xyz - world_pos;
    let dist_c = length(to_l);
    let l_dir = to_l / max(1.0e-5, dist_c);
    let rad = ws_planck_point_radiance(spec.x, spec.y) * ws_bb_point_atten(dist_c, lp.w);
    acc = acc + ulg_pbr_direct(n, v, l_dir, albedo_lin, f0_rgb, metallic, roughness, rad);
    if (transmission > 0.05) {
      let wrap = clamp(dot(n, l_dir) * 0.45 + 0.55, 0.0, 1.0);
      acc = acc + albedo_lin * transmission * rad * wrap * 0.16;
    }
  }
  return acc;
}

fn ws_eval_bb_floor(world_pos: vec3<f32>, v: vec3<f32>, albedo_lin: vec3<f32>, roughness: f32) -> vec3<f32> {
  if (fr.bb_meta.y < 0.5 || fr.bb_meta.x < 0.5) { return vec3<f32>(0.0); }
  let cnt = min(8u, u32(round(fr.bb_meta.x)));
  let n_up = vec3<f32>(0.0, 1.0, 0.0);
  var acc = vec3<f32>(0.0);
  for (var i = 0u; i < cnt; i = i + 1u) {
    let lp = fr.bb_lights_pos[i];
    let spec = fr.bb_lights_spec[i];
    let to_l = lp.xyz - world_pos;
    let dist_c = length(to_l);
    let l_dir = to_l / max(1.0e-5, dist_c);
    let rad = ws_planck_point_radiance(spec.x, spec.y) * ws_bb_point_atten(dist_c, lp.w);
    acc = acc + ulg_pbr_direct(n_up, v, l_dir, albedo_lin, vec3<f32>(0.04), 0.0, roughness, rad);
  }
  return acc;
}

fn ws_eval_bb_vol_scatter(p_sim: vec3<f32>) -> vec3<f32> {
  if (fr.bb_meta.y < 0.5 || fr.bb_meta.x < 0.5) { return vec3<f32>(0.0); }
  let p_render = fr.sim_xform.xyz + p_sim * fr.sim_xform.w;
  let cnt = min(8u, u32(round(fr.bb_meta.x)));
  var acc = vec3<f32>(0.0);
  for (var i = 0u; i < cnt; i = i + 1u) {
    let lp = fr.bb_lights_pos[i];
    let spec = fr.bb_lights_spec[i];
    let dist_c = length(lp.xyz - p_render);
    acc = acc + ws_planck_point_radiance(spec.x, spec.y) * (ws_bb_point_atten(dist_c, lp.w) * 0.28);
  }
  return acc;
}
`;

const WORKSHOP_PBR_SOLID_WGSL = /* wgsl */ `
${WORKSHOP_RENDER_UNIFORMS_WGSL}
${WORKSHOP_MAT_ROW_WGSL}
${ULG_MATERIAL_PBR_WGSL}
${WORKSHOP_EM_SENSOR_WGSL}
${WORKSHOP_BB_POINT_LIGHTS_WGSL}

struct WorkshopBody {
  pos_m: vec4<f32>,
  quat: vec4<f32>,
  lin_mom_drag: vec4<f32>,
  ang_mom_drag: vec4<f32>,
  inertia_r: vec4<f32>,
  info: vec4<f32>,
  thermo: vec4<f32>,
  diag: vec4<f32>,
};

struct WorkshopSubPrim {
  lpos_shape: vec4<f32>,
  lquat: vec4<f32>,
  scale_inner: vec4<f32>,
  sub_meta: vec4<f32>,
  mag_curr: vec4<f32>,
  state: vec4<f32>,
};

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<storage, read> bodies: array<WorkshopBody>;
@group(0) @binding(2) var<storage, read> subs: array<WorkshopSubPrim>;
@group(0) @binding(3) var<storage, read> mats: array<WorkshopMatRow>;
@group(0) @binding(4) var<storage, read> draw_list: array<u32>;

fn q_mul(a: vec4<f32>, b: vec4<f32>) -> vec4<f32> {
  return vec4<f32>(a.w * b.xyz + b.w * a.xyz + cross(a.xyz, b.xyz), a.w * b.w - dot(a.xyz, b.xyz));
}
fn q_rot(q: vec4<f32>, v: vec3<f32>) -> vec3<f32> {
  let t = 2.0 * cross(q.xyz, v);
  return v + q.w * t + cross(q.xyz, t);
}

struct VsIn {
  @location(0) pos: vec3<f32>,
  @location(1) norm: vec3<f32>,
  @location(2) tag: vec2<f32>,
};

struct VsOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) wpos: vec3<f32>,
  @location(1) wnorm: vec3<f32>,
  @location(2) @interpolate(flat) mat_idx: u32,
  @location(3) @interpolate(flat) temp_k: f32,
  @location(4) @interpolate(flat) selected: f32,
  @location(5) @interpolate(flat) damage: f32,
  @location(6) @interpolate(flat) em_mag_curr: vec2<f32>, // x = |M| (T), y = |I_coil| (A)
  @location(7) @interpolate(flat) sub_idx_f: f32,
};

@vertex
fn vs_solid(in: VsIn, @builtin(instance_index) inst: u32) -> VsOut {
  let dl_len = max(1u, arrayLength(&draw_list));
  let sub_idx = min(draw_list[min(inst, dl_len - 1u)], max(1u, arrayLength(&subs)) - 1u);
  let s = subs[sub_idx];
  let bi = min(u32(max(0.0, round(s.sub_meta.x))), max(1u, arrayLength(&bodies)) - 1u);
  let b = bodies[bi];
  // Rigid bodies whose mass transferred to MLS-MPM continuum (intactFrac < 0.05) or individually shattered
  // sub-primitives (state.z >= 0.999) render strictly via ULG's MPM rubble/droplet/isosurface pipelines!
  if (b.thermo.y < 0.05 || s.state.z >= 0.999) {
    var hidden: VsOut;
    hidden.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    hidden.wpos = vec3<f32>(0.0);
    hidden.wnorm = vec3<f32>(0.0, 1.0, 0.0);
    hidden.mat_idx = 0u;
    hidden.temp_k = 300.0;
    hidden.selected = 0.0;
    hidden.damage = 0.0;
    hidden.em_mag_curr = vec2<f32>(0.0);
    hidden.sub_idx_f = -1.0;
    return hidden;
  }
  let wp_sub = b.pos_m.xyz + q_rot(b.quat, s.lpos_shape.xyz);
  let wq_sub = normalize(q_mul(b.quat, s.lquat));
  let sid = u32(round(s.lpos_shape.w));

  var wpos_sim = wp_sub;
  var wnorm = vec3<f32>(0.0, 1.0, 0.0);

  if (sid == 8u) {
    // Exact local metric custom Wings3D closed-manifold mesh (vertices in sim/render chart units with crease normals!)
    wpos_sim = wp_sub + q_rot(wq_sub, in.pos);
    wnorm = normalize(q_rot(wq_sub, in.norm));
  } else if (sid == 5u) {
    // Exact parametric Torus matching sub_solid_sdf_local (R = 0.72*r_out, r_min = min(sc.y, 0.28*r_out))
    let r_out = 0.5 * (s.scale_inner.x + s.scale_inner.z);
    let r_maj = max(1.0e-5, r_out * 0.72);
    let r_min = max(1.0e-5, min(s.scale_inner.y, r_out * 0.28));
    let torus_p = in.pos * r_maj + in.norm * r_min;
    wpos_sim = wp_sub + q_rot(wq_sub, torus_p);
    wnorm = normalize(q_rot(wq_sub, in.norm));
  } else {
    var lp = in.pos;
    // Scale inner bore vertices of Tube cleanly to exact per-instance innerRadiusRatio!
    if (sid == 3u && in.tag.x > 0.5) {
      let ir = clamp(s.scale_inner.w, 0.15, 0.92);
      lp = vec3<f32>(lp.x * ir, lp.y, lp.z * ir);
    }
    // Match exact isotropic physics radii (Sphere mean r; Cylinder/Tube/Cone/Gear mean XZ r) so visuals === SDF/inertia!
    var eff_sc = s.scale_inner.xyz;
    if (sid == 2u) {
      let r_sph = max(1.0e-5, (eff_sc.x + eff_sc.y + eff_sc.z) * 0.333333);
      eff_sc = vec3<f32>(r_sph, r_sph, r_sph);
    } else if (sid == 1u || sid == 3u || sid == 4u || sid == 6u) {
      let r_xz = 0.5 * (eff_sc.x + eff_sc.z);
      eff_sc = vec3<f32>(r_xz, eff_sc.y, r_xz);
    }
    var scaled = lp * eff_sc;
    let inv_s = vec3<f32>(1.0) / max(eff_sc, vec3<f32>(1.0e-6));
    var n_loc = normalize(in.norm * inv_s);
    if (sid == 7u) {
      let cb = cos(0.45);
      let sb = sin(0.45);
      scaled = vec3<f32>(scaled.x * cb - scaled.z * sb, scaled.y, scaled.x * sb + scaled.z * cb);
      n_loc = vec3<f32>(n_loc.x * cb - n_loc.z * sb, n_loc.y, n_loc.x * sb + n_loc.z * cb);
    }
    wpos_sim = wp_sub + q_rot(wq_sub, scaled);
    wnorm = normalize(q_rot(wq_sub, n_loc));
  }

  let wpos = fr.sim_xform.xyz + wpos_sim * fr.sim_xform.w;

  // 384-bit multi-part selection bitmask lookup (primary = 1.0, secondary multi-selected = 0.7)
  let word_idx = sub_idx >> 5u;
  let bit_mask = 1u << (sub_idx & 31u);
  let vec_idx = word_idx >> 2u;
  let comp_idx = word_idx & 3u;
  var mask_word = 0u;
  if (vec_idx == 0u) { mask_word = fr.sel_mask[0][comp_idx]; }
  else if (vec_idx == 1u) { mask_word = fr.sel_mask[1][comp_idx]; }
  else if (vec_idx == 2u) { mask_word = fr.sel_mask[2][comp_idx]; }
  let is_primary = i32(sub_idx) == i32(round(fr.domain_max.w));
  let is_multi = (mask_word & bit_mask) != 0u;

  var out: VsOut;
  out.clip = fr.vp * vec4<f32>(wpos, 1.0);
  out.wpos = wpos;
  out.wnorm = wnorm;
  out.mat_idx = u32(max(0.0, round(s.sub_meta.y)));
  // Honest per-sub temperature tracking (preserves cryo Nb3Sn 4.2 K vs hot W vessel on same welded body!)
  out.temp_k = max(1.8, s.state.x + (b.thermo.x - s.state.y));
  out.selected = select(select(0.0, 0.7, is_multi), 1.0, is_primary);
  out.damage = clamp(max(s.state.z, 1.0 - b.thermo.y), 0.0, 1.0);
  out.em_mag_curr = vec2<f32>(length(s.mag_curr.xyz), abs(s.mag_curr.w));
  out.sub_idx_f = f32(sub_idx);
  return out;
}

@fragment
fn fs_solid(in: VsOut) -> @location(0) vec4<f32> {
  let max_m = max(1u, arrayLength(&mats)) - 1u;
  let m = mats[min(in.mat_idx, max_m)];
  let n = normalize(in.wnorm);
  let v = normalize(fr.eye_time.xyz - in.wpos);
  let l1 = normalize(fr.light_dir.xyz);
  let l2 = normalize(vec3<f32>(-0.65, 0.55, -0.52));
  let lights_out = fr.light_dir.w < -0.5;
  let room_lit = select(1.0, 0.0, lights_out);
  let is_light = fr.light_dir.w > 0.5;

  let sky_zen = select(vec3<f32>(0.16, 0.24, 0.36), vec3<f32>(0.34, 0.44, 0.58), is_light);
  let sky_hor = select(vec3<f32>(0.08, 0.11, 0.16), vec3<f32>(0.46, 0.48, 0.48), is_light);
  let ground = select(vec3<f32>(0.04, 0.05, 0.06), vec3<f32>(0.16, 0.16, 0.15), is_light);

  var albedo_m = m.pbr0.xyz;
  var rough_m = m.pbr1.w;
  if (in.damage > 0.05) {
    albedo_m = albedo_m * mix(1.0, 0.44, in.damage);
    rough_m = clamp(rough_m + in.damage * 0.42, 0.08, 0.96);
  }
  let trans_m = clamp(m.optics.y, 0.0, 0.96);
  let is_trans_diel = (trans_m > 0.15) && (m.pbr0.w < 0.25);
  // Energy-conserving dielectric transmission: transparent ice/cryo/glass transmits light rather than
  // scattering opaque matte diffuse, with crisp Fresnel grazing specular highlights!
  let albedo_eff = select(albedo_m, albedo_m * (1.0 - trans_m * 0.78), is_trans_diel);
  let rough_eff = select(rough_m, min(rough_m, 0.14), is_trans_diel);
  let f0_eff = select(m.pbr1.xyz, max(m.pbr1.xyz, vec3<f32>(0.045)), is_trans_diel);

  let direct1 = ulg_pbr_direct(n, v, l1, albedo_eff, f0_eff, m.pbr0.w, rough_eff, vec3<f32>(2.85, 2.75, 2.55));
  let direct2 = ulg_pbr_direct(n, v, l2, albedo_eff, f0_eff, m.pbr0.w, rough_eff, vec3<f32>(0.95, 1.05, 1.25));
  let env = ulg_pbr_env_hemi(n, v, albedo_eff, f0_eff, m.pbr0.w, rough_eff, sky_zen, sky_hor, ground);
  var thermal_em = ulg_thermal_emission_lin(in.temp_k, m.optics.y);
  let ndv_surf = clamp(max(0.0, dot(n, v)), 0.0, 1.0);
  if (in.temp_k > 7500.0) {
    // Above 7,500 K Wien's peak shifts into UV/soft-X-rays: preserve full dark-shadowed Cook-Torrance
    // metallic PBR contrast on faces (zero flat diffuse wash!) and concentrate visible Rayleigh-Jeans
    // ionizing plasma-sheath glow strictly into a tight grazing Fresnel silhouette rim + subtle F0 warm glint.
    let hi_blend = smoothstep(7500.0, 4.0e4, in.temp_k);
    let rim_sheath = pow(max(0.0, 1.0 - ndv_surf), 4.8);
    let log_exc = clamp(log(in.temp_k / 7500.0) / 8.0, 0.0, 1.0);
    let k_em = ulg_kirchhoff_emissivity(m.optics.y);
    let metal_f0 = mix(albedo_m, m.pbr1.xyz, clamp(m.pbr0.w, 0.0, 1.0));
    let ndl_spec = pow(max(0.0, dot(n, l1)), 2.5);
    let rj_sheath = (
      metal_f0 * (0.02 + 0.10 * ndl_spec) * (0.50 + 0.50 * log_exc)
      + vec3<f32>(0.24, 0.56, 1.35) * rim_sheath * (0.28 + 0.42 * log_exc)
    ) * k_em;
    thermal_em = mix(thermal_em, rj_sheath, hi_blend);
  }

  let bb_col = ws_eval_bb_solid(in.wpos, n, v, albedo_eff, f0_eff, m.pbr0.w, rough_eff, trans_m, in.sub_idx_f);
  var col = (direct1 + direct2 + env) * room_lit + thermal_em;
  if (is_trans_diel && fr.em_sensor.z < 0.5) {
    // Physical Fresnel glazing + subtle internal scatter glow on translucent cryogenic/glass solids
    let fres_d = pow(max(0.0, 1.0 - ndv_surf), 2.8);
    let core_tint = albedo_m * vec3<f32>(0.38, 0.72, 1.12);
    col = col + core_tint * (0.08 + 0.58 * fres_d) * room_lit;
  }
  if (fr.em_sensor.z > 0.5) {
    let t_solid = max(2.7, in.temp_k);
    let ndv_em = clamp(max(0.0, dot(n, v)), 0.0, 1.0);
    let rim_em = pow(max(0.0, 1.0 - ndv_em), 1.8);
    let l_min_em = min(fr.em_sensor.x, fr.em_sensor.y);
    let l_max_em = max(l_min_em + 0.12, max(fr.em_sensor.x, fr.em_sensor.y));
    let l_mid_em = 0.5 * (l_min_em + l_max_em);
    let is_xray_band = l_max_em < -7.8;
    let is_ir_band = l_mid_em > -6.0 && l_mid_em < -3.6;
    // Physical UV/X-ray thermal tails + Gate 1-2 electromagnetic/magnetic/superconducting Radio + nuclear Gamma
    let uv_s = smoothstep(2400.0, 8500.0, t_solid) * 1.15;
    let xr_s = smoothstep(8000.0, 24000.0, t_solid) * 0.92 + smoothstep(1.0e5, 2.0e7, t_solid) * 0.58;
    let mag_sig = clamp(in.em_mag_curr.x * 0.65 + m.em1.x * 0.22, 0.0, 1.15);
    let coil_sig = clamp(log(1.0 + in.em_mag_curr.y * 0.005) * 0.35, 0.0, 1.35);
    let sc_sig = select(0.0, 0.45, m.em0.w > 0.5);
    let rad_s = clamp(mag_sig + coil_sig + sc_sig, 0.0, 1.65);
    let is_fissile = (m.nuc0.x + m.nuc0.y) > 1.0e-4 && m.nuc1.y > 1.0;
    let gam_s = select(0.0, 0.42 + 1.65 * smoothstep(320.0, 2200.0, t_solid), is_fissile);
    col = em_sensor_map_rgb(col, t_solid, uv_s, xr_s, rad_s, gam_s);
    // Physical Stefan-Boltzmann dynamic range compression in IR bands (300 K room-temp solids read dim/cool
    // while 450-3000 K heated vessels, flames & cores blaze brightly instead of saturating uniformly at 300 K!)
    if (is_ir_band) {
      let t_dyn = clamp(pow(t_solid / 540.0, 2.35), 0.14, 3.6);
      let hot_shift = smoothstep(380.0, 1400.0, t_solid);
      let ir_tint = mix(vec3<f32>(0.72, 0.24, 0.48), vec3<f32>(1.15, 0.98, 0.72), hot_shift);
      col = col * t_dyn * ir_tint;
    }
    // Crisp Beer-Lambert radiographic silhouette on non-emitting structural housings in X-Ray / Gamma mode
    if (is_xray_band) {
      let rho_norm = clamp(m.mech.x / 18500.0, 0.05, 1.0);
      let xray_shell = vec3<f32>(0.06, 0.18, 0.30) * (0.18 + 0.82 * rho_norm) * (0.24 + 0.95 * rim_em);
      col = col + xray_shell;
    }
    // Preserve readable 3D shading across non-visible EM bands
    let lam_n = 0.48 + 0.52 * clamp(dot(n, l1) * 0.5 + 0.5, 0.0, 1.0);
    col = col * mix(1.0, lam_n, select(0.45, 0.20, is_xray_band)) + bb_col;
  } else {
    col = col + bb_col;
  }
  if (in.selected > 0.35) {
    let rim = pow(clamp(1.0 - max(0.0, dot(n, v)), 0.0, 1.0), 2.0);
    let is_primary = in.selected > 0.85;
    if (is_light && fr.em_sensor.z < 0.5) {
      let tint = select(vec3<f32>(0.02, 0.52, 0.46), vec3<f32>(0.02, 0.36, 0.78), is_primary);
      col = mix(col, tint, 0.28 + 0.52 * rim);
    } else {
      let glow = select(vec3<f32>(0.12, 0.92, 0.68), vec3<f32>(0.22, 0.65, 1.0), is_primary);
      col = col + glow * (0.28 + 1.15 * rim);
    }
  }
  let mapped = ulg_linear_to_srgb(ulg_aces_filmic(col));
  let fres_a = pow(max(0.0, 1.0 - ndv_surf), 2.2);
  let diel_alpha = clamp((1.0 - trans_m * 0.72) + fres_a * 0.58, 0.24, 0.92);
  let alpha = select(1.0, select(clamp(1.0 - m.optics.y * 0.48, 0.45, 0.96), diel_alpha, is_trans_diel), m.optics.y > 0.05);
  return vec4<f32>(mapped, alpha);
}
`;

const WORKSHOP_FLOOR_BACKDROP_WGSL = /* wgsl */ `
${WORKSHOP_RENDER_UNIFORMS_WGSL}
${ULG_MATERIAL_PBR_WGSL}
${WORKSHOP_EM_SENSOR_WGSL}
${WORKSHOP_BB_POINT_LIGHTS_WGSL}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;

struct BgOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

@vertex
fn vs_bg(@builtin(vertex_index) vid: u32) -> BgOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: BgOut;
  out.clip = vec4<f32>(pts[vid], 0.9999, 1.0);
  out.ndc = pts[vid];
  return out;
}

fn bg_unproj(ndc: vec2<f32>, z: f32) -> vec3<f32> {
  let h = fr.inv_vp * vec4<f32>(ndc, z, 1.0);
  return h.xyz / max(1.0e-6, abs(h.w)) * select(-1.0, 1.0, h.w >= 0.0);
}

@fragment
fn fs_bg(in: BgOut) -> @location(0) vec4<f32> {
  let lights_out = fr.light_dir.w < -0.5;
  let is_light = fr.light_dir.w > 0.5;
  let rd = normalize(bg_unproj(in.ndc, 1.0) - bg_unproj(in.ndc, 0.0));
  let t = clamp(rd.y * 0.95 + 0.45, 0.0, 1.0);
  let bot = select(vec3<f32>(0.035, 0.045, 0.065), vec3<f32>(0.86, 0.84, 0.80), is_light);
  let top = select(vec3<f32>(0.085, 0.12, 0.19), vec3<f32>(0.96, 0.95, 0.92), is_light);
  var sky = select(mix(bot, top, t), vec3<f32>(0.0, 0.0, 0.0), lights_out);
  if (fr.em_sensor.z > 0.5) {
    // True 2.725 K Cosmic Microwave Background sky response (glows softly in CMB mm band, dark observatory sky elsewhere!)
    let sky_em = em_sensor_map_rgb(sky * 0.15, 2.725, 0.0, 0.0, 0.0, 0.0) * 0.24;
    sky = ulg_linear_to_srgb(ulg_aces_filmic(sky_em + vec3<f32>(0.002, 0.004, 0.008)));
  }
  return vec4<f32>(sky, 1.0);
}

struct FlOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) wpos: vec3<f32>,
};

@vertex
fn vs_floor(@builtin(vertex_index) vid: u32) -> FlOut {
  let pts = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  // Translation-invariant, 40-OOM adaptive SI-decade floor centered beneath active camera target!
  let ext = max(20.0, fr.grid_params.w);
  let p = vec3<f32>(pts[vid].x * ext + fr.cam_target.x, fr.grid_params.x, pts[vid].y * ext + fr.cam_target.z);
  var out: FlOut;
  out.clip = fr.vp * vec4<f32>(p, 1.0);
  out.wpos = p;
  return out;
}

@fragment
fn fs_floor(in: FlOut) -> @location(0) vec4<f32> {
  let is_light = fr.light_dir.w > 0.5;
  let cam_dist = max(1e-4, length(fr.eye_time.xyz - fr.cam_target.xyz));
  let floor_y = fr.grid_params.x;
  let alt_fade = 1.0 - smoothstep(cam_dist * 4.5, cam_dist * 12.0, abs(fr.eye_time.y - floor_y));
  if (alt_fade < 0.01) { discard; }

  let p = in.wpos.xz;
  let g_min_step = max(1e-5, fr.grid_params.y);
  let g_maj_step = max(1e-5, fr.grid_params.z);
  let fade_r = max(g_maj_step * 52.0, cam_dist * 3.8);
  let dist = length(p - fr.cam_target.xz);
  let fade = clamp(1.0 - dist / fade_r, 0.0, 1.0) * alt_fade;

  // Crisp anti-aliased adaptive SI decade grid (0.2x minor, 1.0x major — bit-exact 0.2m/1.0m at L=0!)
  let u_min = (p + fr.grid_origin.xy) / g_min_step;
  let g_min = abs(fract(u_min - 0.5) - 0.5) / max(vec2<f32>(1e-4), fwidth(u_min));
  let line_min = 1.0 - clamp(min(g_min.x, g_min.y), 0.0, 1.0);
  let u_maj = (p + fr.grid_origin.xy) / g_maj_step;
  let g_maj = abs(fract(u_maj - 0.5) - 0.5) / max(vec2<f32>(1e-4), fwidth(u_maj));
  let line_maj = 1.0 - clamp(min(g_maj.x, g_maj.y), 0.0, 1.0);

  let base_lin = select(select(vec3<f32>(0.008, 0.011, 0.017), vec3<f32>(0.68, 0.66, 0.60), is_light), vec3<f32>(0.0), fr.light_dir.w < -0.5);
  let minor_lin = select(select(vec3<f32>(0.022, 0.036, 0.058), vec3<f32>(0.48, 0.47, 0.42), is_light), vec3<f32>(0.002, 0.003, 0.005), fr.light_dir.w < -0.5);
  let major_lin = select(select(vec3<f32>(0.065, 0.13, 0.24), vec3<f32>(0.22, 0.27, 0.34), is_light), vec3<f32>(0.006, 0.011, 0.020), fr.light_dir.w < -0.5);
  var col_lin = mix(base_lin, minor_lin, line_min * 0.48 * fade);
  col_lin = mix(col_lin, major_lin, line_maj * 0.78 * fade);
  let ax_w0 = g_maj_step * 0.008;
  let ax_w1 = g_maj_step * 0.025;
  let ax_x = 1.0 - smoothstep(ax_w0, ax_w1, abs(p.y - fr.grid_origin.w));
  let ax_z = 1.0 - smoothstep(ax_w0, ax_w1, abs(p.x - fr.grid_origin.z));
  let ax_gain = select(0.45, 0.08, fr.light_dir.w < -0.5);
  col_lin = mix(col_lin, vec3<f32>(0.45, 0.06, 0.06), ax_x * ax_gain * fade);
  col_lin = mix(col_lin, vec3<f32>(0.06, 0.18, 0.52), ax_z * ax_gain * fade);
  let v_fl = normalize(fr.eye_time.xyz - in.wpos);
  let floor_albedo = select(vec3<f32>(0.34, 0.36, 0.40), vec3<f32>(0.68, 0.66, 0.60), is_light);
  let bb_floor = ws_eval_bb_floor(in.wpos, v_fl, floor_albedo, 0.72) * fade;
  if (fr.em_sensor.z > 0.5) {
    // 300 K laboratory bench baseline under active EM passband: dim dark-indigo/cool baseline so heated parts pop!
    let l_mid_f = 0.5 * (fr.em_sensor.x + fr.em_sensor.y);
    let is_ir_f = l_mid_f > -6.0 && l_mid_f < -3.6;
    let floor_base_scale = select(0.08, 0.035, is_ir_f);
    let floor_em = em_sensor_map_rgb(col_lin * 0.15, 300.0, 0.0, 0.0, 0.0, 0.0) * floor_base_scale;
    let grid_hint = vec3<f32>(0.025, 0.055, 0.095) * ((line_min * 0.25 + line_maj * 0.65) * fade);
    col_lin = floor_em + grid_hint + bb_floor;
  } else {
    col_lin = col_lin + bb_floor;
  }
  return vec4<f32>(ulg_linear_to_srgb(ulg_aces_filmic(col_lin)), 1.0);
}
`;

// Depth-Occluded Multi-Level Schroeder Tree Volumetric Multiphysics Raymarcher
// Reads live opaque depth + full dynamic Schroeder Field Tree (`SchroederTreeMeta`),
// sampling the finest active level containing `p` with smooth trilinear interpolation,
// cross-level feathering, adaptive hierarchical step sizes, and physical Beer-Lambert extinction!
const WORKSHOP_VOLUMETRIC_WGSL = /* wgsl */ `
${WORKSHOP_RENDER_UNIFORMS_WGSL}
${ULG_MATERIAL_PBR_WGSL}
${WORKSHOP_EM_SENSOR_WGSL}
${WORKSHOP_BB_POINT_LIGHTS_WGSL}
${UNIFIED_FLUID_ABI_WGSL}
${UNIFIED_EM_ABI_WGSL}
${UNIFIED_NEUTRON_ABI_WGSL}
${SCHROEDER_TREE_META_WGSL}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<storage, read> fluid_cells: array<UnifiedFluidCell>;
@group(0) @binding(2) var<storage, read> em_cells: array<UnifiedEmCell>;
@group(0) @binding(3) var<storage, read> n_cells: array<UnifiedNeutronCell>;
@group(0) @binding(4) var depth_tex: texture_depth_2d;
@group(0) @binding(5) var<uniform> ss_tree: SchroederTreeMeta;

struct VolOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) ndc: vec2<f32>,
};

struct VolSample {
  emit: vec3<f32>,
  sigma_t: f32, // Physical extinction coefficient (1/m) for Beer-Lambert law
};

@vertex
fn vs_vol(@builtin(vertex_index) vid: u32) -> VolOut {
  let pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
  var out: VolOut;
  out.clip = vec4<f32>(pts[vid], 0.0, 1.0);
  out.ndc = pts[vid];
  return out;
}

fn unproj(ndc: vec2<f32>, z: f32) -> vec3<f32> {
  let h = fr.inv_vp * vec4<f32>(ndc, z, 1.0);
  return h.xyz / max(1.0e-6, abs(h.w)) * select(-1.0, 1.0, h.w >= 0.0);
}

fn blackbody_plasma_lin(t_k: f32) -> vec3<f32> {
  // Continuous incandescent emission from 900 K deep amber -> 3000 K gold-white -> 15000+ K electric blue-white plasma
  let a = clamp((t_k - 850.0) / 2200.0, 0.0, 1.0);
  let b = clamp((t_k - 3200.0) / 10000.0, 0.0, 1.0);
  let low = mix(vec3<f32>(1.65, 0.28, 0.03), vec3<f32>(2.40, 1.45, 0.52), a);
  return mix(low, vec3<f32>(1.95, 2.35, 3.20), b);
}

fn schroeder_find_finest_level(p: vec3<f32>, active_levels: u32) -> u32 {
  for (var lv = 0u; lv < active_levels; lv = lv + 1u) {
    let ld = ss_tree.levels[lv];
    if (all(p >= ld.domain_min.xyz) && all(p <= ld.domain_max.xyz)) {
      return lv;
    }
  }
  return active_levels - 1u;
}

fn schroeder_sample_level(p: vec3<f32>, lv_idx: u32, mode: u32, behind_wall: bool) -> VolSample {
  let ld = ss_tree.levels[lv_idx];
  let nx = ss_tree.dims.x;
  let ny = ss_tree.dims.y;
  let nz = ss_tree.dims.z;
  let stride = ss_tree.dims.w;
  let slot = u32(max(0.0, round(ld.inv_span.w)));
  let base_off = slot * stride;
  let eos_mode = ss_tree.counts.w;
  let p_amb = max(1.0e3, ss_tree.ambient.x);

  let coord = (p - ld.domain_min.xyz) / max(vec3<f32>(1.0e-4), ld.spacing.xyz) - vec3<f32>(0.5);
  let max_i = vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i);
  let i0 = clamp(vec3<i32>(floor(coord)), vec3<i32>(0i), max_i);
  let i1 = min(i0 + vec3<i32>(1i), max_i);
  let f = clamp(coord - vec3<f32>(i0), vec3<f32>(0.0), vec3<f32>(1.0));

  var w_fl = 0.0;
  var p_fl = 0.0;
  var t_fl = 0.0;
  var z_fl = 0.0;
  var q_comb = 0.0;
  var rho_aer = 0.0;
  var rho_h2o = 0.0;
  var spd_fl = 0.0;
  var phi1 = 0.0;
  var phi2 = 0.0;
  var j_mag = 0.0;
  var b_mag = 0.0;
  var p_ne = 0.0;
  var p_ti = 0.0;

  for (var dz = 0u; dz < 2u; dz = dz + 1u) {
    let wz = select(1.0 - f.z, f.z, dz == 1u);
    let cz = select(u32(i0.z), u32(i1.z), dz == 1u);
    for (var dy = 0u; dy < 2u; dy = dy + 1u) {
      let wy = select(1.0 - f.y, f.y, dy == 1u);
      let cy = select(u32(i0.y), u32(i1.y), dy == 1u);
      for (var dx = 0u; dx < 2u; dx = dx + 1u) {
        let wx = select(1.0 - f.x, f.x, dx == 1u);
        let cx = select(u32(i0.x), u32(i1.x), dx == 1u);
        let wt = wx * wy * wz;
        let idx = base_off + (cz * ny + cy) * nx + cx;

        let fc = fluid_cells[idx];
        if (fc.prim.w > 0.5) {
          w_fl = w_fl + wt;
          p_fl = p_fl + fc.prim.x * wt;
          t_fl = t_fl + fc.prim.y * wt;
          z_fl = z_fl + fc.prim.z * wt;
          q_comb = q_comb + max(0.0, fc.aux.w) * wt;
          rho_aer = rho_aer + max(0.0, fc.aux.y) * wt;
          rho_h2o = rho_h2o + max(0.0, fc.cons0.x - fc.cons1.z - fc.cons1.w) * wt;
          spd_fl = spd_fl + (length(fc.cons0.yzw) / max(0.05, fc.cons0.x)) * wt;
        }
        if (mode == 0u || mode == 3u) {
          let nc = n_cells[idx];
          phi1 = phi1 + nc.phi_p.x * wt;
          phi2 = phi2 + nc.phi_p.y * wt;
        }
        if (mode == 0u || mode == 1u) {
          let ec = em_cells[idx];
          j_mag = j_mag + length(ec.j_eta.xyz) * wt;
          b_mag = b_mag + length(ec.b_psi.xyz) * wt;
          p_ne = p_ne + ec.te_ti.z * wt;
          p_ti = p_ti + ec.te_ti.y * wt;
        }
      }
    }
  }

  if (w_fl > 1.0e-4) {
    let inv_wf = 1.0 / w_fl;
    p_fl = p_fl * inv_wf;
    t_fl = t_fl * inv_wf;
    z_fl = z_fl * inv_wf;
    q_comb = q_comb * inv_wf;
    rho_aer = rho_aer * inv_wf;
    rho_h2o = rho_h2o * inv_wf;
    spd_fl = spd_fl * inv_wf;
  }

  var emit = vec3<f32>(0.0);
  var sigma_t = 0.0;

  let em_active = fr.em_sensor.z > 0.5;
  if (em_active) {
    // Full-Spectrum Volumetric EM Sensor Mode (10^-13 m Gamma -> 10^1 m Radio):
    //   - JWST / Thermal IR pierces Mie smoke/dust (mie_vis_atten -> 0.18) and reveals live 3D thermal plumes >= 315 K!
    //   - 21 cm Radio / Synchrotron reveals live 3D EM current |J| and magnetic field |B|!
    //   - UV reveals live Cherenkov, N2+ air fluorescence, fusion plasma, and hot ionized fireballs!
    //   - X-Ray / Gamma reveals live 3D fission flux (phi1 + phi2), fusion Bremsstrahlung, and > 8,000 K plasma,
    //     penetrating solid steel containment walls with physical radiographic attenuation (behind_wall -> 0.55)!
    let l_min_v = min(fr.em_sensor.x, fr.em_sensor.y);
    let l_max_v = max(l_min_v + 0.12, max(fr.em_sensor.x, fr.em_sensor.y));
    let l_mid_v = 0.5 * (l_min_v + l_max_v);
    let is_xray_band_v = l_max_v < -7.8;
    let is_gamma_band_v = l_max_v < -10.5;
    let wall_atten = select(1.0, 0.55, behind_wall);
    let t_amb_v = max(200.0, ss_tree.ambient.y);
    let dx_v = max(0.05, ld.domain_max.w);
    let vol_scale_v = 1.0 / (1.0 + max(0.0, dx_v - 1.0) * 0.65);
    let rad_col_scale = 1.0 / (1.0 + max(0.0, dx_v - 0.15) * 2.4);

    var vis_v = vec3<f32>(0.0);
    var uv_v = 0.0;
    var xr_v = 0.0;
    var rad_v = 0.0;
    var gam_v = 0.0;
    var t_emit_v = 2.7;
    var sigma_v = 0.0;

    if (!behind_wall) {
      // 1. Live 3D EM |J|, |B| -> Radio / Synchrotron + Plasma UV/X-Ray/Gamma (column-depth scaled across SS levels)
      if (mode == 0u || mode == 1u) {
        let em_vol_scale_v = 1.0 / (1.0 + max(0.0, ld.domain_max.w - 0.5) * 1.6);
        if (j_mag > 10.0) {
          let jf_v = clamp(log(1.0 + j_mag * 0.004) * 0.58, 0.0, 1.5);
          rad_v += jf_v;
          vis_v += vec3<f32>(0.06, 0.72, 1.35) * jf_v * 0.5;
          sigma_v += jf_v * 0.42 * em_vol_scale_v * select(1.0, 0.0, is_xray_band_v);
        }
        if (b_mag > 0.015) {
          let bf_v = clamp(b_mag * 0.82, 0.0, 1.35);
          rad_v += bf_v;
          sigma_v += bf_v * 0.28 * em_vol_scale_v * select(1.0, 0.0, is_xray_band_v);
        }
      }
      // 2. Live 3D Fluid Temperature (even invisible warm air/steam plumes > T_amb + 14 K glow in Thermal/JWST IR!)
      if ((mode == 0u || mode == 2u) && w_fl > 0.08) {
        let dt_fl = max(0.0, t_fl - t_amb_v);
        if (dt_fl > 14.0) {
          t_emit_v = max(t_emit_v, t_fl);
          let hot_w = clamp(dt_fl / 240.0, 0.06, 1.85);
          if (!is_xray_band_v || (t_fl > 9500.0 && !is_gamma_band_v)) {
            sigma_v += hot_w * 0.55 * w_fl * vol_scale_v * select(1.0, rad_col_scale * 0.35, is_xray_band_v);
          }
          if (t_fl > 680.0) {
            vis_v += blackbody_plasma_lin(t_fl) * clamp((t_fl - 650.0) / 2000.0, 0.0, 2.0);
          }
          if (t_fl > 3600.0) {
            uv_v += clamp((t_fl - 3600.0) / 7000.0, 0.0, 1.6);
          }
          if (t_fl > 9500.0) {
            xr_v += clamp((t_fl - 9500.0) / 18000.0, 0.0, 1.8);
          }
        }
        // Mie smoke/dust veil: optically thick in Visible, pierces smoothly in JWST IR / Thermal IR / Radio / X-Ray!
        if (rho_aer > 0.0006) {
          let mie_vis_atten = clamp(1.0 - smoothstep(-6.0, -4.4, l_mid_v) * 0.80 - smoothstep(-4.4, -2.0, l_mid_v) * 0.18, 0.03, 1.0)
            * select(1.0, 0.0, is_xray_band_v);
          let aer_n_v = smoothstep(0.0006, 0.006, rho_aer);
          let s_sm_v = clamp(aer_n_v * 0.48 + rho_aer * 16.0, 0.0, 2.6) * w_fl * vol_scale_v * mie_vis_atten;
          t_emit_v = max(t_emit_v, max(t_amb_v, t_fl));
          vis_v += vec3<f32>(0.55, 0.52, 0.48) * mie_vis_atten;
          sigma_v += s_sm_v;
        }
        // Compressible blast shockwave front compression heating & synchrotron ionization
        if (!is_xray_band_v && eos_mode == 0u && rho_h2o < 10.0 && p_fl > p_amb * 1.25) {
          let vol_scale_sh_v = 1.0 / (1.0 + max(0.0, dx_v - 1.0) * 1.80);
          let p_ov_v = clamp(log(p_fl / p_amb) * 0.45, 0.0, 1.5);
          t_emit_v = max(t_emit_v, max(t_fl, 420.0));
          rad_v += p_ov_v * 0.35;
          sigma_v += p_ov_v * 0.16 * w_fl * vol_scale_sh_v;
        }
      }
    }

    // 3. Penetrating High-Energy Emitters (visible both in open air AND radiographically through opaque walls in X-Ray/Gamma!)
    if ((mode == 0u || mode == 1u) && p_ne > 1.0e18 && p_ti > 500.0) {
      let pf_v = clamp(p_ti / 10000.0, 0.15, 1.8);
      t_emit_v = max(t_emit_v, max(20000.0, p_ti * 11604.0));
      uv_v += pf_v * 1.15;
      xr_v += pf_v * 1.85;
      gam_v += pf_v * 1.35 * smoothstep(500.0, 8000.0, p_ti);
      if (!behind_wall) { rad_v += pf_v * 0.65; }
      sigma_v += pf_v * 0.85 * rad_col_scale * wall_atten;
    }
    if (behind_wall && (mode == 0u || mode == 2u) && w_fl > 0.08 && t_fl > 8000.0) {
      let xhot = clamp((t_fl - 8000.0) / 18000.0, 0.0, 1.6);
      xr_v += xhot * 1.4;
      sigma_v += xhot * 0.45 * rad_col_scale * wall_atten;
    }
    if (mode == 0u || mode == 3u) {
      let phi_tot = phi1 + phi2;
      let in_water_v = (eos_mode == 0u) && (w_fl > 0.05) && (rho_h2o >= 5.0);
      // Localize prompt Gamma & X-Ray emission tightly to the active high-flux core (water moderator / fuel core
      // phi > 4e15 or prompt open-air core phi > 1e18) with steep power-law HDR falloff so ambient room air stays crystal-clear!
      let phi_thresh = select(1.0e18, 4.0e15, in_water_v || behind_wall);
      if (phi_tot > phi_thresh) {
        let log_n = clamp(log(phi_tot / phi_thresh) / 14.5, 0.0, 1.0);
        let nf_g = select(0.0, pow(log_n, 2.6), log_n > 0.0) * 1.95;
        gam_v += nf_g * 1.75;
        xr_v += nf_g * 1.20;
        if (!behind_wall) {
          if (in_water_v) {
            uv_v += nf_g * 1.45;
          } else if (phi_tot > 2.0e17) {
            uv_v += pow(clamp((phi_tot - 2.0e17) / 4.0e20, 0.0, 1.0), 0.55) * 1.8;
          }
        }
        sigma_v += nf_g * 0.62 * rad_col_scale * wall_atten;
      }
    }

    if (sigma_v <= 1.0e-4) {
      return VolSample(vec3<f32>(0.0), 0.0);
    }
    var mapped_v = em_sensor_map_rgb(vis_v, t_emit_v, uv_v, xr_v, rad_v, gam_v) * wall_atten;
    if (l_mid_v > -6.0 && l_mid_v < -3.6 && t_emit_v > 10.0) {
      let t_dyn_v = clamp(pow(t_emit_v / 520.0, 2.0), 0.16, 3.2);
      let hot_v = smoothstep(360.0, 1400.0, t_emit_v);
      mapped_v = mapped_v * t_dyn_v * mix(vec3<f32>(0.85, 0.30, 0.45), vec3<f32>(1.15, 0.96, 0.70), hot_v);
    }
    let lum_v = dot(mapped_v, vec3<f32>(0.2126, 0.7152, 0.0722));
    if (lum_v < 0.008) {
      return VolSample(vec3<f32>(0.0), 0.0);
    }
    let eff_sigma = sigma_v * clamp(lum_v * 1.15, 0.04, 1.45) * select(1.0, 0.65, is_xray_band_v && dx_v > 1.0);
    let emit_boost = select(1.0, 1.55, is_xray_band_v && dx_v > 1.0);
    return VolSample(mapped_v * eff_sigma * emit_boost, eff_sigma);
  }

  // 1. EM Current |J|, Magnetic |B|, & D-T Plasma Glow (linear radiance, m^-1 Beer-Lambert extinction)
  //    Scale optical depth across coarse Schroeder levels (1.0 at lab conductor scale dx <= 0.5 m) and keep
  //    luminous emission hue constant as |J| weakens (prevents opaque dark-teal absorption mud at multi-km scale!).
  //    In Human Visible Auto mode (mode == 0u), ambient-air EMP drift currents on coarse outer Schroeder levels
  //    (dx > 0.55 m) are optically invisible to the eye (visible light comes from incandescent fireball plasma,
  //    fusion Bremsstrahlung, water Cherenkov, and N2+ fluorescence); explicit EM Fields overlay (mode == 1u),
  //    21 cm Radio EM Sensor, or 3D EM Field Lines visualize |J| & |B| cleanly across all Schroeder levels!
  let em_vol_scale = 1.0 / (1.0 + max(0.0, ld.domain_max.w - 0.5) * 1.6);
  if (mode == 0u || mode == 1u) {
    let show_j_vis = (mode == 1u) || (ld.domain_max.w <= 0.55);
    if (show_j_vis && j_mag > 15.0) {
      let jf = clamp(log(1.0 + j_mag * 0.002) * 0.35, 0.0, 1.0);
      let s_j = jf * jf * 0.34 * em_vol_scale;
      emit += vec3<f32>(0.08, 0.78, 1.48) * s_j;
      sigma_t += s_j;
    }
    if (mode == 1u && b_mag > 0.04) {
      let bf = clamp(b_mag * 0.45, 0.0, 1.0);
      let s_b = bf * bf * 0.22 * em_vol_scale;
      emit += vec3<f32>(0.46, 0.18, 1.22) * s_b;
      sigma_t += s_b;
    }
    if (p_ne > 1.0e18 && p_ti > 500.0) {
      let pf = clamp(p_ti / 12000.0, 0.05, 1.5);
      let s_p = pf * 0.85 * em_vol_scale;
      emit += vec3<f32>(1.65, 0.24, 1.15) * pf * s_p;
      sigma_t += s_p;
    }
  }

  // 2. Fluid Fireball Plasma, Billowing Smoke/Aerosol Mushroom Plume, Shockwave Front, Combustion & Steam
  //    Preserve bit-exact 1.0 optical depth on all lab levels (dx <= 1.0 m) while normalizing coarse multi-km
  //    Schroeder raymarch steps (ds = 0.75 * dx up to 224 m) so translucent shockwaves stay crystal-clear
  //    and giant rising mushroom clouds remain richly sculpted, luminous, and self-shadowed instead of flat fog!
  let t_amb = max(200.0, ss_tree.ambient.y);
  let dx_excess = max(0.0, ld.domain_max.w - 1.0);
  let vol_scale = 1.0 / (1.0 + dx_excess * 0.62);
  let vol_scale_sm = 1.0 / (1.0 + dx_excess * 0.38);
  let vol_scale_sh = 1.0 / (1.0 + dx_excess * 1.80);
  // Metal/oxide vapor condenses physically into optically opaque particulate fume/ash as T drops below ~4,200 K.
  let cond_f = 1.0 - smoothstep(3200.0, 5200.0, t_fl);
  let aer_vis = rho_aer * cond_f;
  if ((mode == 0u || mode == 2u) && w_fl > 0.08) {
    if (t_fl > 680.0) {
      // Incandescent blackbody fireball / hot rising plasma torus (physically attenuated inside opaque ash shroud!)
      let tf = clamp((t_fl - 650.0) / 2000.0, 0.0, 2.4);
      let dust_shroud = exp(-aer_vis * 2.2);
      let s_fb = clamp(tf * 1.10, 0.04, 2.35) * w_fl * vol_scale * dust_shroud;
      emit += blackbody_plasma_lin(t_fl) * (0.95 + 0.70 * tf) * s_fb;
      sigma_t += s_fb;
    } else if (q_comb > 5.0e3 || (t_fl > 620.0 && eos_mode == 1u)) {
      let ff = clamp((t_fl - 560.0) / 1400.0, 0.0, 1.2);
      let s_f = ff * 0.72 * w_fl * vol_scale;
      emit += vec3<f32>(1.90, 0.48, 0.05) * ff * s_f;
      sigma_t += s_f;
    }

    // Conserved smoke / vaporized-oxide / ground-scour dust plume (fc.aux.y) with physical sub-micron Mie
    // scattering (real cumulus / oxide fume onset at 0.6 g/m^3 = 0.0006 kg/m^3), real 3-tap cross-level
    // Beer-Lambert sun self-shadowing (bright sunlit cream-white cap tops, 3D grey folds, dark undersides),
    // and incandescent fireball core glow!
    let has_media_scatter = (aer_vis > 0.0006)
      || (rho_h2o > 0.15 && z_fl > 0.08 && t_fl > 365.0)
      || ((eos_mode == 0u) && (rho_h2o < 10.0) && (p_amb > 5.0e4) && (p_fl < p_amb * 0.82) && (t_fl < t_amb - 12.0));
    let bb_vol_irr = select(vec3<f32>(0.0), ws_eval_bb_vol_scatter(p), has_media_scatter);
    if (aer_vis > 0.0006) {
      let aer_n = smoothstep(0.0006, 0.006, aer_vis);
      let s_sm = clamp(aer_n * sqrt(aer_n) * 0.36 + aer_vis * 14.0, 0.0, 2.6) * w_fl * vol_scale_sm;
      let is_light_bg = fr.light_dir.w > 0.5;
      let sun_dir = normalize(fr.light_dir.xyz);
      let step_b = max(0.22, ld.domain_max.w);
      var tau_sun = 0.0;
      let taps = array<f32, 3>(1.4, 3.4, 6.8);
      let tap_ds = array<f32, 3>(1.6 * step_b, 2.5 * step_b, 3.8 * step_b);
      let active_lv_sh = clamp(ss_tree.counts.x, 1u, 16u);
      let outer_sh = ss_tree.levels[active_lv_sh - 1u];
      for (var st = 0u; st < 3u; st = st + 1u) {
        let p_sun = p + sun_dir * (taps[st] * step_b);
        if (all(p_sun >= outer_sh.domain_min.xyz) && all(p_sun <= outer_sh.domain_max.xyz)) {
          let slv = schroeder_find_finest_level(p_sun, active_lv_sh);
          let sld = ss_tree.levels[slv];
          let sslot = u32(max(0.0, round(sld.inv_span.w)));
          let su = (p_sun - sld.domain_min.xyz) * sld.inv_span.xyz;
          let sc = su * vec3<f32>(f32(nx), f32(ny), f32(nz)) - vec3<f32>(0.5);
          let si = clamp(vec3<i32>(round(sc)), vec3<i32>(0i), vec3<i32>(i32(nx) - 1i, i32(ny) - 1i, i32(nz) - 1i));
          let sidx = sslot * stride + (u32(si.z) * ny + u32(si.y)) * nx + u32(si.x);
          let sfc = fluid_cells[sidx];
          if (sfc.prim.w > 0.5) {
            let cond_s = 1.0 - smoothstep(3200.0, 5200.0, sfc.prim.y);
            let ra_s = max(0.0, sfc.aux.y) * cond_s;
            let s_vol = 1.0 / (1.0 + max(0.0, sld.domain_max.w - 1.0) * 0.18);
            let ra_n = smoothstep(0.0006, 0.006, ra_s);
            tau_sun += (ra_n * sqrt(ra_n) * 0.62 + ra_s * 22.0) * s_vol * tap_ds[st];
          }
        }
      }
      let sun_trans = exp(-tau_sun);
      let lights_out_v = fr.light_dir.w < -0.5;
      let stem_col = select(vec3<f32>(0.05, 0.05, 0.06), vec3<f32>(0.18, 0.17, 0.17), is_light_bg);
      let cap_col = select(vec3<f32>(0.96, 0.90, 0.82), vec3<f32>(0.84, 0.80, 0.74), is_light_bg);
      let lit_smoke = mix(stem_col, cap_col, clamp(0.05 + 0.95 * sun_trans, 0.0, 1.0)) * select(1.0, 0.03, lights_out_v);
      // Warm incandescent orange-gold inner glow when heated by the core fireball (440-4600 K) without bleaching to chalk!
      let ember_f = smoothstep(440.0, 2200.0, t_fl);
      let bb_ember = blackbody_plasma_lin(clamp(t_fl, 950.0, 4600.0)) * (1.15 + 0.90 * ember_f);
      let smoke_rad = mix(lit_smoke, bb_ember, ember_f * 0.92) + bb_vol_irr * vec3<f32>(0.68, 0.64, 0.58);
      emit += smoke_rad * s_sm;
      sigma_t += s_sm;
    }

    // Boiler H2O steam OR adiabatic Wilson condensation cloud in supersonic rarefaction behind shockwave!
    let is_wilson = (eos_mode == 0u) && (rho_h2o < 10.0) && (p_amb > 5.0e4) && (p_fl < p_amb * 0.82) && (t_fl < t_amb - 12.0);
    let scatter_lit_gain = select(1.0, 0.06, fr.light_dir.w < -0.5);
    if (rho_h2o > 0.15 && z_fl > 0.08 && t_fl > 365.0) {
      let sf = clamp(z_fl * 0.75, 0.0, 0.85);
      let s_s = sf * 0.42 * w_fl * vol_scale;
      emit += (vec3<f32>(0.74, 0.85, 0.96) * scatter_lit_gain * sf + bb_vol_irr * vec3<f32>(0.78, 0.84, 0.90)) * s_s;
      sigma_t += s_s;
    } else if (is_wilson) {
      let wf = clamp((p_amb * 0.82 - p_fl) / (0.28 * p_amb), 0.0, 1.0);
      let s_w = wf * 0.42 * w_fl * vol_scale_sh;
      emit += (vec3<f32>(0.90, 0.95, 1.00) * scatter_lit_gain + bb_vol_irr * vec3<f32>(0.88, 0.92, 0.96)) * s_w;
      sigma_t += s_w;
    } else if (eos_mode == 0u && rho_h2o > 25.0 && z_fl <= 0.25 && t_fl <= 370.0) {
      // Physical liquid H2O optical scattering & high-speed whitewater froth aeration (e.g. hydro reservoir & penstock jet!)
      let liq_f = clamp(rho_h2o / 420.0, 0.0, 1.0);
      let foam_f = clamp((spd_fl - 4.0) / 28.0, 0.0, 1.0);
      let water_col = mix(vec3<f32>(0.05, 0.36, 0.68), vec3<f32>(0.84, 0.94, 1.00), foam_f * 0.80);
      let s_liq = liq_f * (0.48 + 0.95 * foam_f) * w_fl;
      emit += water_col * (0.76 + 0.62 * foam_f) * s_liq;
      sigma_t += s_liq;
    }

    // Translucent compressible blast shockwave shell (P > 1.25 * P_amb in open air!)
    if (eos_mode == 0u && rho_h2o < 10.0 && p_fl > p_amb * 1.25) {
      let p_over = clamp(log(p_fl / p_amb) * 0.45, 0.0, 1.5);
      let warm = clamp((t_fl - 360.0) / 720.0, 0.0, 1.0);
      let sh_col = mix(vec3<f32>(0.78, 0.92, 1.22), vec3<f32>(2.40, 1.28, 0.42), warm);
      let s_sh = p_over * 0.16 * w_fl * vol_scale_sh;
      emit += sh_col * (0.85 + 0.85 * p_over) * s_sh;
      sigma_t += s_sh;
    }
  }

  // 3. Water Cherenkov vs Open-Air Prompt N2+ Ionizing Fluorescence (ZERO flat-log cyan cube!)
  if (mode == 0u || mode == 3u) {
    let in_water = (eos_mode == 0u) && (w_fl > 0.05) && (rho_h2o >= 5.0);
    if (in_water) {
      // Dense liquid water Cherenkov radiation (strictly localized inside moderator pool!)
      let nf_th = select(0.0, clamp(log(phi2 / 1.0e14) * 0.22, 0.0, 1.0), phi2 > 1.0e14);
      let nf_fa = select(0.0, clamp(log(phi1 / 5.0e15) * 0.20, 0.0, 1.1), phi1 > 5.0e15);
      let nf_w = max(nf_th, nf_fa);
      if (nf_w > 0.005) {
        let s_cw = nf_w * 0.68;
        emit += vec3<f32>(0.08, 0.46, 1.95) * nf_w * s_cw;
        sigma_t += s_cw;
      }
    } else {
      // Open-air N2+ 391nm blue-violet fluorescence: power-law HDR falloff tracks true 1/r^2 dose rate
      // (blinding blue core at prompt peak, fading seamlessly to transparent sky with ZERO box edge!)
      let phi_air = phi1 + 0.5 * phi2;
      if (phi_air > 2.0e17) {
        let rad_col_scale_vis = 1.0 / (1.0 + max(0.0, ld.domain_max.w - 0.5) * 2.4);
        let norm_p = clamp((phi_air - 2.0e17) / 4.0e20, 0.0, 1.0);
        let nf_a = pow(norm_p, 0.55) * 1.9;
        let s_ca = nf_a * 0.24 * rad_col_scale_vis;
        emit += vec3<f32>(0.12, 0.52, 2.35) * nf_a * s_ca;
        sigma_t += s_ca;
      }
    }
  }

  return VolSample(emit, sigma_t);
}

@fragment
fn fs_vol(in: VolOut) -> @location(0) vec4<f32> {
  let mode = u32(round(fr.domain_min.w));
  if (mode >= 4u) { discard; }
  let active_levels = clamp(ss_tree.counts.x, 1u, 16u);
  let outer_ld = ss_tree.levels[active_levels - 1u];

  let sim_s = max(1.0e-20, fr.sim_xform.w);
  let inv_sim_s = 1.0 / sim_s;
  let ro_render = fr.eye_time.xyz;
  let ro = (ro_render - fr.sim_xform.xyz) * inv_sim_s;
  let p_near = unproj(in.ndc, 0.0);
  let p_far = unproj(in.ndc, 1.0);
  let rd = normalize(p_far - p_near);

  let bmin = outer_ld.domain_min.xyz;
  let bmax = outer_ld.domain_max.xyz;
  let inv_rd = vec3<f32>(1.0) / select(rd, vec3<f32>(1.0e-6), abs(rd) < vec3<f32>(1.0e-6));
  let t0 = (bmin - ro) * inv_rd;
  let t1 = (bmax - ro) * inv_rd;
  let tmin = max(max(min(t0.x, t1.x), min(t0.y, t1.y)), max(min(t0.z, t1.z), 0.02));
  var tmax = min(min(max(t0.x, t1.x), max(t0.y, t1.y)), max(t0.z, t1.z));

  // Clip ray against opaque solid & floor depth buffer so volumetric fields NEVER X-ray through opaque walls
  // in Human Visible / IR / UV / Radio modes — while in X-Ray / Gamma mode (em_sensor active & lambda_max < 16 nm),
  // allow penetrating nuclear & fusion gamma/X-ray emission to shine radiographically through opaque vessels!
  let dims = textureDimensions(depth_tex);
  let pix = clamp(vec2<i32>(in.clip.xy), vec2<i32>(0), vec2<i32>(dims) - vec2<i32>(1));
  let scene_z = textureLoad(depth_tex, pix, 0);
  let is_xray_pen = (fr.em_sensor.z > 0.5) && (max(fr.em_sensor.x, fr.em_sensor.y) < -7.8);
  var t_scene_hit = tmax + 1.0;
  if (scene_z < 0.9998) {
    let p_hit = unproj(in.ndc, scene_z);
    let t_scene = dot(p_hit - ro_render, rd) * inv_sim_s;
    t_scene_hit = t_scene + 0.015;
    if (!is_xray_pen) {
      tmax = min(tmax, t_scene_hit);
    }
  }
  if (tmax <= tmin) { discard; }

  let ray_len = tmax - tmin;
  // Jiménez (2014) per-pixel interleaved gradient noise start jitter eliminates coarse-voxel raymarch slicing bands!
  let ign = fract(52.9829189 * fract(dot(in.clip.xy, vec2<f32>(0.06711056, 0.00583715))));
  let lv_init = schroeder_find_finest_level(ro + rd * tmin, active_levels);
  let ds_init = min(max(0.05, ss_tree.levels[lv_init].domain_max.w * 0.55), ray_len);
  var t = min(tmax, tmin + ds_init * ign * 0.95);
  var accum = vec3<f32>(0.0);
  var trans = 1.0;

  // Exact O(log R) Schroeder Tree hierarchical raymarch: each nested dyadic level steps at 0.55 * dx_level
  // (0.08 m crisp steps inside the core stem & fireball, scaling smoothly 2x per outer level across 512+ m
  // WITHOUT inflating step size inside the core or introducing coarse slicing ribs!)
  for (var s = 0u; s < 128u; s = s + 1u) {
    if (t >= tmax || trans < 0.03) { break; }
    let p_cur = ro + rd * t;
    let lv = schroeder_find_finest_level(p_cur, active_levels);
    let ld = ss_tree.levels[lv];
    let rem_steps = f32(128u - s);
    let ds_cover = (tmax - t) / rem_steps;
    let ds_level = max(0.05, ld.domain_max.w * 0.55);
    let ds = min(select(ds_level, max(ds_level, ds_cover), lv >= 3u), tmax - t);
    let p = ro + rd * (t + 0.5 * ds);
    let behind_wall = is_xray_pen && ((t + 0.5 * ds) > t_scene_hit);

    var smp = schroeder_sample_level(p, lv, mode, behind_wall);
    let d_x = min(p.x - ld.domain_min.x, ld.domain_max.x - p.x) / max(1.0e-4, ld.spacing.x);
    let d_z = min(p.z - ld.domain_min.z, ld.domain_max.z - p.z) / max(1.0e-4, ld.spacing.z);
    let d_y = (ld.domain_max.y - p.y) / max(1.0e-4, ld.spacing.y);
    let d_edge = min(min(d_x, d_z), d_y);

    let c_lv = 0.5 * (ld.domain_min.xyz + ld.domain_max.xyz);
    let h_lv = max(vec3<f32>(1.0e-4), 0.5 * (ld.domain_max.xyz - ld.domain_min.xyz));
    let rel_xz_l = vec2<f32>((p.x - c_lv.x) / h_lv.x, (p.z - c_lv.z) / h_lv.z);
    let rel_y_l = max(0.0, (p.y - ld.domain_min.y) / max(1.0e-4, ld.domain_max.y - ld.domain_min.y));
    let r_ellip = length(vec3<f32>(rel_xz_l.x, max(0.0, rel_y_l - 0.04) * 1.14, rel_xz_l.y));

    if (lv + 1u < active_levels && (d_edge < 3.2 || r_ellip > 0.72)) {
      // Seamless ellipsoidal + 3.2-cell cross-fade into parent Schroeder level (ZERO visible nested cube seams!)
      let parent_smp = schroeder_sample_level(p, lv + 1u, mode, behind_wall);
      let w_fine = smoothstep(0.0, 3.2, d_edge) * (1.0 - smoothstep(0.72, 0.96, r_ellip));
      smp.emit = mix(parent_smp.emit, smp.emit, w_fine);
      smp.sigma_t = mix(parent_smp.sigma_t, smp.sigma_t, w_fine);
    } else if (lv + 1u == active_levels) {
      // Gentle ellipsoidal + edge outer-shell fade so late-time multi-km clouds never clip into a flat roof or box!
      let w_radial = select(1.0, 1.0 - smoothstep(0.58, 0.95, r_ellip), active_levels >= 2u);
      let s_e = smoothstep(0.0, 2.8, d_edge);
      let w_edge = select(1.0, s_e * sqrt(max(0.0, s_e)), d_edge < 2.8);
      let w_out = w_radial * w_edge;
      smp.emit = smp.emit * w_out;
      smp.sigma_t = smp.sigma_t * w_out;
    }

    if (smp.sigma_t > 1.0e-4) {
      let step_a = 1.0 - exp(-smp.sigma_t * ds);
      let avg_emit = smp.emit / smp.sigma_t;
      accum += trans * avg_emit * step_a;
      trans *= (1.0 - step_a);
    }
    t = t + ds;
  }

  let alpha_acc = 1.0 - trans;
  if (alpha_acc < 0.008) { discard; }
  // Tonemap linear volume radiance with canonical ACES + sRGB and output clean premultiplied alpha!
  let avg_lin = accum / max(1.0e-4, alpha_acc);
  let mapped = ulg_linear_to_srgb(ulg_aces_filmic(avg_lin));
  let a_out = clamp(alpha_acc, 0.0, 0.94);
  return vec4<f32>(mapped * a_out, a_out);
}
`;

// Live GPU-Advected Guiding-Center Plasma Tracer Filaments (reads `world.tracerBuf` directly — zero fake sin(t)!)
const WORKSHOP_TRACER_WGSL = /* wgsl */ `
${WORKSHOP_RENDER_UNIFORMS_WGSL}
${WORKSHOP_EM_SENSOR_WGSL}

struct UnifiedTracer {
  pos_t: vec4<f32>,
  vel_k: vec4<f32>,
};

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<storage, read> tracers: array<UnifiedTracer>;

struct TrOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) col: vec4<f32>,
};

@vertex
fn vs_tracer(@builtin(vertex_index) vid: u32) -> TrOut {
  var out: TrOut;
  let pid = vid / 6u;
  let corner = vid % 6u;
  let tr = tracers[min(pid, max(1u, arrayLength(&tracers)) - 1u)];
  if (tr.pos_t.w < 500.0 || tr.vel_k.z < 0.0) {
    out.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.col = vec4<f32>(0.0);
    return out;
  }
  var q = vec2<f32>(0.0);
  if (corner == 0u) { q = vec2<f32>(-1.0, -1.0); }
  else if (corner == 1u) { q = vec2<f32>(1.0, -1.0); }
  else if (corner == 2u) { q = vec2<f32>(1.0, 1.0); }
  else if (corner == 3u) { q = vec2<f32>(-1.0, -1.0); }
  else if (corner == 4u) { q = vec2<f32>(1.0, 1.0); }
  else { q = vec2<f32>(-1.0, 1.0); }
  let tr_render = fr.sim_xform.xyz + tr.pos_t.xyz * fr.sim_xform.w;
  let clip = fr.vp * vec4<f32>(tr_render, 1.0);
  let sz = 0.022 * clip.w;
  out.clip = vec4<f32>(clip.x + q.x * sz, clip.y + q.y * sz, clip.z, clip.w);
  out.uv = q;
  let hot = clamp(tr.pos_t.w / 14000.0, 0.0, 1.0);
  var tr_col = mix(vec3<f32>(0.55, 0.88, 1.0), vec3<f32>(1.0, 0.96, 0.72), hot);
  if (fr.em_sensor.z > 0.5) {
    let t_tr = max(1000.0, tr.pos_t.w * 11604.0);
    tr_col = em_sensor_map_rgb(tr_col, t_tr, 0.9 + hot * 0.8, 1.1 + hot * 1.2, 0.65, 0.5 + hot * 1.1);
  }
  out.col = vec4<f32>(tr_col, 0.92);
  return out;
}

@fragment
fn fs_tracer(in: TrOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let a = exp(-r2 * 3.0) * in.col.a;
  return vec4<f32>(in.col.rgb * a, a);
}
`;

// Zero-Copy Self-Gravitating Hydro / Nebula-to-Star WebGPU Particle Renderer
// Directly consumes `selfGravitatingHydroEngine.getResidentBuffer()` (`HydroParticle` 64 B = 4 x vec4<f32>)
// in floating-origin 40-OOM render-chart coordinates using physical Planck blackbody & fusion radiance
// (dogfooding ULG Universes' canonical L3 stellar blackbody shading!).
const WORKSHOP_STELLAR_HYDRO_WGSL = /* wgsl */ `
${WORKSHOP_RENDER_UNIFORMS_WGSL}
${ULG_MATERIAL_PBR_WGSL}
${WORKSHOP_EM_SENSOR_WGSL}

struct StellarHydroRenderUniforms {
  hydro_xform: vec4<f32>, // xyz = (hydroOriginM - renderOrigin) / renderScale, w = hydroScaleM / renderScale
  params: vec4<f32>,      // x = pt_size_world, y = alpha_gain, z = teff_log10_or_param, w = particle_count
  extra: vec4<f32>,       // x = astroMode (0=stellar-hydro, 1=proto-disk, 2=galactic-pm, 3=cosmo-treepm, 4=embryo-spheres), y = scaleParam, z = boxHalf, w = reserved
};

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<uniform> sh: StellarHydroRenderUniforms;
@group(0) @binding(2) var<storage, read> hydro_raw: array<vec4<f32>>;

struct ShOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) uv: vec2<f32>,
  @location(1) col: vec4<f32>,
  @location(2) core_w: f32,
};

fn stellar_blackbody_rgb(log10_t: f32) -> vec3<f32> {
  if (log10_t < 2.2) { return vec3<f32>(0.42, 0.24, 0.82); }
  if (log10_t < 3.45) {
    let f = clamp((log10_t - 2.2) / 1.25, 0.0, 1.0);
    return mix(vec3<f32>(0.82, 0.26, 0.14), vec3<f32>(1.0, 0.58, 0.20), f);
  }
  if (log10_t < 4.1) {
    let f = clamp((log10_t - 3.45) / 0.65, 0.0, 1.0);
    return mix(vec3<f32>(1.0, 0.62, 0.24), vec3<f32>(1.0, 0.96, 0.84), f);
  }
  let f = clamp((log10_t - 4.1) / 2.2, 0.0, 1.0);
  return mix(vec3<f32>(0.96, 0.98, 1.0), vec3<f32>(0.44, 0.80, 1.0), f);
}

// Physically grounded ICF Deuterium plasma & X-ray ablation corona spectral mapper:
//   - Cryogenic D2 (< 3,000 K): deep translucent sapphire-ice solid/liquid sphere
//   - X-ray irradiated ablation corona (1e4..4e6 K): luminous UV-violet / indigo blowoff plumes
//   - Converging keV stagnation shell (4e6..2e7 K): vivid electric cyan-aqua compressed core
//   - Bosch-Hale D-D thermonuclear ignition (> 2e7 K, eps_fus > 0): blinding incandescent star core
fn icf_plasma_rgb(log10_t: f32, x_rad: f32, fus_glow: f32) -> vec3<f32> {
  let c_cryo = vec3<f32>(0.08, 0.48, 0.98);
  let c_warm = vec3<f32>(0.24, 0.42, 1.00);
  let c_ablate = vec3<f32>(0.68, 0.22, 1.00);
  let c_shock = vec3<f32>(0.18, 0.86, 1.00);
  let c_ignite = vec3<f32>(1.00, 0.95, 0.84);
  var c = mix(c_cryo, c_warm, smoothstep(2.4, 4.4, log10_t));
  c = mix(c, c_ablate, clamp(x_rad * 0.78 + smoothstep(4.2, 6.0, log10_t) * 0.42, 0.0, 1.0));
  c = mix(c, c_shock, smoothstep(5.9, 7.1, log10_t));
  c = mix(c, c_ignite, clamp(smoothstep(7.2, 8.1, log10_t) * 0.65 + fus_glow * 0.85, 0.0, 1.0));
  return c;
}

@vertex
fn vs_stellar_hydro(
  @builtin(vertex_index) vid: u32,
  @builtin(instance_index) iid: u32
) -> ShOut {
  var out: ShOut;
  let astro_mode = u32(round(sh.extra.x));
  let stride_v4 = select(4u, 2u, astro_mode == 2u || astro_mode == 4u);
  let max_p = arrayLength(&hydro_raw) / stride_v4;
  if (iid >= max_p || f32(iid) >= sh.params.w) {
    out.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.col = vec4<f32>(0.0);
    out.core_w = 0.0;
    return out;
  }
  var corners = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)
  );
  let uv = corners[vid % 6u];
  let base = iid * stride_v4;
  let pm = hydro_raw[base + 0u];
  var p_render = sh.hydro_xform.xyz + pm.xyz * sh.hydro_xform.w;
  var col = vec3<f32>(1.0);
  var alpha_out = sh.params.y;
  var world_r = sh.params.x;
  var min_ndc = 0.009;
  var max_ndc = 0.060;
  var core_w = 0.35;
  var em_temp_k = 5778.0;
  var em_uv = 0.0;
  var em_xr = 0.0;
  var em_rad = 0.0;
  var em_gam = 0.0;
  var is_dark_matter = false;

  if (astro_mode == 0u) {
    // Self-Gravitating Stellar Hydro (64 B = 4 vec4s)
    let th = hydro_raw[base + 2u];
    let st = hydro_raw[base + 3u];
    let log_t = th.x;
    let log_rho = th.y;
    let log_eps = th.w;
    let f_mol = clamp(st.x, 0.0, 1.0);
    let x_ion = clamp(st.y, 0.0, 1.0);

    let fusion_glow = smoothstep(-0.8, 4.2, log_eps);
    let dens_w = clamp((log_rho + 18.0) / 22.0, 0.12, 1.0);
    let thick_star = smoothstep(3.05, 3.85, log_t);
    let teff_log = select(3.76, sh.params.z, sh.params.z > 2.5);
    let t_phot = clamp(mix(teff_log, clamp(log_t - 2.35, 3.0, 4.7), 0.36), 3.0, 4.65);

    let c_bd = vec3<f32>(0.76, 0.16, 0.28);
    let c_rsg = vec3<f32>(1.00, 0.22, 0.06);
    let c_sun = vec3<f32>(1.00, 0.74, 0.26);
    let c_ob = vec3<f32>(0.40, 0.76, 1.00);
    var phot_col = mix(c_bd, c_rsg, smoothstep(3.05, 3.48, t_phot));
    phot_col = mix(phot_col, c_sun, smoothstep(3.52, 3.82, t_phot));
    phot_col = mix(phot_col, c_ob, smoothstep(3.88, 4.38, t_phot));

    let env_t = clamp((log_t - 4.6) / 2.6, 0.0, 1.0);
    let core_tint = mix(vec3<f32>(1.0, 0.90, 0.66), vec3<f32>(0.80, 0.95, 1.0), smoothstep(3.85, 4.30, teff_log));
    let solar_mid = mix(phot_col * (0.76 + 0.55 * env_t), core_tint, smoothstep(0.50, 0.98, env_t) * 0.75);
    let sn_flash = smoothstep(7.7, 8.6, log_t);
    let star_col = mix(solar_mid, vec3<f32>(0.76, 0.94, 1.0), clamp(fusion_glow * 0.45 + sn_flash * 0.85, 0.0, 1.0));
    let cold_neb = mix(vec3<f32>(0.28, 0.38, 0.96), vec3<f32>(0.74, 0.34, 0.92), 1.0 - f_mol * 0.55);
    let cloud_base = mix(cold_neb, stellar_blackbody_rgb(log_t), smoothstep(2.05, 2.85, log_t));
    let cloud_col = mix(cloud_base, vec3<f32>(0.54, 0.90, 1.0), clamp(fusion_glow * 0.48 + x_ion * 0.20, 0.0, 0.74));
    col = mix(cloud_col, star_col, thick_star) * (0.86 + 0.78 * fusion_glow + 0.40 * sn_flash);

    let compact_fac = mix(1.25, 0.56, smoothstep(0.35, 0.92, dens_w));
    world_r = sh.params.x * compact_fac * (1.0 + 0.34 * fusion_glow);
    min_ndc = select(0.009, 0.015, thick_star > 0.35 || fusion_glow > 0.15);
    max_ndc = select(0.060, 0.088, fusion_glow > 0.25);
    let crowd_atten = mix(1.0, 0.42, smoothstep(0.45, 0.95, dens_w));
    alpha_out = clamp(sh.params.y * crowd_atten * (0.48 + 0.58 * dens_w + 0.40 * fusion_glow), 0.025, 0.60);
    core_w = clamp(thick_star * 0.58 + fusion_glow * 0.42, 0.0, 1.0);
    em_temp_k = pow(10.0, clamp(log_t, 0.5, 8.8));
    em_uv = x_ion * 0.85 + smoothstep(3.8, 5.2, log_t) * 0.95;
    em_xr = smoothstep(5.5, 7.6, log_t) * 1.45 + fusion_glow * 0.90;
    em_rad = f_mol * 0.95 + (1.0 - x_ion) * 0.55;
    em_gam = fusion_glow * 1.65 + sn_flash * 2.00;
  } else if (astro_mode == 1u) {
    // Protoplanetary Disk Gas-Drag Pebbles (64 B = 4 vec4s: p0=pos/m, p2=[tempK, iceFrac, dragHeat, rAu], p3=[accBody, clump, seed, active])
    let th = hydro_raw[base + 2u];
    let info = hydro_raw[base + 3u];
    if (info.w < 0.5 || pm.w <= 0.0) {
      out.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
      out.uv = vec2<f32>(0.0);
      out.col = vec4<f32>(0.0);
      out.core_w = 0.0;
      return out;
    }
    let temp_k = th.x;
    let ice_f = clamp(th.y, 0.0, 1.0);
    let hot_inner = smoothstep(240.0, 950.0, temp_k);
    let rocky_col = mix(vec3<f32>(0.96, 0.54, 0.20), vec3<f32>(1.00, 0.90, 0.55), hot_inner);
    let icy_col = mix(vec3<f32>(0.36, 0.72, 1.00), vec3<f32>(0.72, 0.90, 1.00), smoothstep(45.0, 165.0, temp_k));
    col = mix(rocky_col, icy_col, ice_f) * (0.95 + 0.45 * hot_inner);
    world_r = sh.params.x * mix(0.85, 1.15, ice_f);
    min_ndc = 0.008;
    max_ndc = 0.036;
    alpha_out = clamp(sh.params.y * (0.72 + 0.40 * hot_inner), 0.10, 0.68);
    core_w = 0.45 + 0.35 * hot_inner;
    em_temp_k = max(20.0, temp_k);
    em_rad = 0.18 + ice_f * 0.62;
  } else if (astro_mode == 2u) {
    // Galactic Particle-Mesh (32 B = 2 vec4s: p0=[x,y,z,m], p1=[vx,vy,vz,popTag])
    let vp = hydro_raw[base + 1u];
    let pop = vp.w;
    if (iid == 0u) {
      // Blazing central SMBH galactic nucleus
      col = vec3<f32>(1.00, 0.94, 0.78) * 2.2;
      world_r = sh.params.x * 3.8;
      min_ndc = 0.022;
      max_ndc = 0.095;
      alpha_out = 0.88;
      core_w = 0.95;
      em_temp_k = 1.5e6;
      em_uv = 1.6;
      em_xr = 2.2;
      em_rad = 1.9;
      em_gam = 1.8;
    } else if (pop < -0.5) {
      // Subtle translucent dark-matter halo tracer (strictly electromagnetically dark under real EM bands!)
      col = vec3<f32>(0.24, 0.22, 0.62);
      world_r = sh.params.x * 1.45;
      min_ndc = 0.007;
      max_ndc = 0.032;
      alpha_out = 0.09;
      core_w = 0.12;
      is_dark_matter = true;
    } else if (pop < 0.28) {
      // Warm golden central bulge stars
      col = mix(vec3<f32>(1.00, 0.72, 0.32), vec3<f32>(1.00, 0.92, 0.70), clamp(pop / 0.28, 0.0, 1.0)) * 1.25;
      world_r = sh.params.x * 1.05;
      min_ndc = 0.009;
      max_ndc = 0.044;
      alpha_out = 0.34;
      core_w = 0.68;
      em_temp_k = 4200.0;
    } else if (pop > 0.80) {
      // Star-forming magenta-pink H-II emission knots along spiral arms
      col = mix(vec3<f32>(1.00, 0.32, 0.68), vec3<f32>(0.64, 0.86, 1.00), clamp((pop - 0.80) / 0.20, 0.0, 1.0)) * 1.38;
      world_r = sh.params.x * 1.28;
      min_ndc = 0.010;
      max_ndc = 0.052;
      alpha_out = 0.42;
      core_w = 0.72;
      em_temp_k = 340.0;
      em_uv = 1.65;
      em_xr = 0.35;
      em_rad = 1.15;
    } else {
      // Young sapphire-blue / ivory OB spiral-arm disk stars
      let t_arm = clamp((pop - 0.28) / 0.52, 0.0, 1.0);
      col = mix(vec3<f32>(0.92, 0.90, 0.98), vec3<f32>(0.38, 0.74, 1.00), t_arm) * 1.18;
      world_r = sh.params.x * 0.98;
      min_ndc = 0.008;
      max_ndc = 0.042;
      alpha_out = 0.32;
      core_w = 0.58;
      em_temp_k = mix(5800.0, 16000.0, t_arm);
      em_uv = 0.45 + 0.75 * t_arm;
      em_rad = 0.88;
    }
  } else if (astro_mode == 3u) {
    // Supergalactic FLRW 3D-FFT TreePM Cosmic Web (64 B = 4 vec4s: p0=[x,y,z,m] in Mpc, p1=[vx,vy,vz,overdensity])
    let vp = hydro_raw[base + 1u];
    let delta = max(0.05, vp.w);
    let log_d = clamp(log(delta + 0.15) * 0.42 + 0.35, 0.0, 1.0);
    // Physical FLRW comoving box centered on hydro_xform.xyz
    let box_half = max(1.0, sh.extra.z);
    let rel_mpc = pm.xyz - vec3<f32>(box_half);
    p_render = sh.hydro_xform.xyz + rel_mpc * sh.hydro_xform.w;
    let c_void = vec3<f32>(0.16, 0.18, 0.58);
    let c_fil = vec3<f32>(0.36, 0.68, 1.00);
    let c_web = vec3<f32>(0.86, 0.44, 0.96);
    let c_node = vec3<f32>(1.00, 0.92, 0.64);
    var web_c = mix(c_void, c_fil, smoothstep(0.10, 0.48, log_d));
    web_c = mix(web_c, c_web, smoothstep(0.45, 0.74, log_d));
    web_c = mix(web_c, c_node, smoothstep(0.72, 0.98, log_d));
    col = web_c * (0.75 + 1.25 * log_d);
    world_r = sh.params.x * mix(1.15, 0.72, log_d);
    min_ndc = 0.008;
    max_ndc = 0.048;
    alpha_out = clamp(sh.params.y * (0.28 + 0.92 * log_d), 0.05, 0.72);
    core_w = 0.25 + 0.68 * log_d;
    // Live FLRW CMB T(z) = 2.7255 / aScale + virial ICM cluster X-rays + 21 cm H I cosmic filaments!
    em_temp_k = 2.7255 / max(0.02, sh.extra.y);
    em_xr = pow(log_d, 2.2) * 1.85;
    em_rad = 0.25 + log_d * 0.95;
    em_uv = smoothstep(0.65, 0.98, log_d) * 0.75;
    em_gam = smoothstep(0.82, 0.99, log_d) * 1.10;
  } else if (astro_mode == 5u) {
    // Mode 5: Zero-Copy GPU 3D X-Ray Radiation-Hydrodynamics & Bosch-Hale ICF Plasma (64 B = 4 vec4s)
    //   p0 = pos_mass (R0 units), p2 = [log10(T_K), log10(rho_SI), log10(P_Pa), log10(eps_fus)],
    //   p3 = [f_D, f_T, f_He3, x_rad_corona]
    //   Overlapping smooth Gaussian volumetric splats (h ~ 2.0 * d_sep, low alpha) reconstruct a
    //   continuous 3D translucent cryogenic sphere -> silky UV-cyan ablation halo -> blinding fusion core!
    let th = hydro_raw[base + 2u];
    let cp = hydro_raw[base + 3u];
    let log_t = th.x;
    let log_rho = th.y;
    let log_eps = th.w;
    let x_rad = clamp(cp.w, 0.0, 1.0);
    let fus_glow = smoothstep(12.2, 19.8, log_eps);
    let dens_w = clamp((log_rho - 0.5) / 3.8, 0.04, 1.0);
    let hot_core = smoothstep(6.8, 8.0, log_t);
    let em_atten = select(1.0, 0.48, fr.em_sensor.z > 0.5);
    col = icf_plasma_rgb(log_t, x_rad, fus_glow) * (0.28 + 0.28 * x_rad + 0.78 * hot_core + 2.65 * fus_glow);
    // Wide overlapping Gaussian kernels (~1.8-2.4x inter-particle spacing) eliminate dotty confetti!
    let compact_fac = mix(1.30, 0.70, smoothstep(0.28, 0.90, dens_w));
    world_r = sh.params.x * compact_fac * (0.95 + 0.28 * x_rad + 0.42 * fus_glow);
    min_ndc = select(0.010, 0.015, hot_core > 0.35 || fus_glow > 0.20);
    max_ndc = select(0.060, 0.095, fus_glow > 0.25);
    let crowd_atten = mix(0.50, 0.14, smoothstep(0.28, 0.90, dens_w));
    let sparse_fade = smoothstep(0.04, 0.34, dens_w);
    alpha_out = clamp(
      sh.params.y * crowd_atten * em_atten * (0.18 + 0.34 * sparse_fade + 0.24 * x_rad + 0.95 * fus_glow),
      0.004,
      0.068
    );
    // Keep outer cold/corona kernels super-soft (low core_w -> zero pinprick dots!); brighten core ONLY on ignition!
    core_w = clamp(0.04 + 0.08 * dens_w + 0.24 * hot_core + 0.72 * fus_glow, 0.03, 0.96);
    em_temp_k = pow(10.0, clamp(log_t, 1.0, 9.0));
    em_uv = x_rad * 1.15 + smoothstep(4.2, 6.0, log_t) * 0.95;
    em_xr = x_rad * 0.85 + smoothstep(6.0, 7.8, log_t) * 1.55 + fus_glow * 1.85;
    // Ionized Biermann-battery plasma cyclotron / bremsstrahlung radio signature (> 8,000 K; strictly 0 on 300 K cold fuel)
    em_rad = smoothstep(3.9, 5.8, log_t) * (0.45 + 0.85 * x_rad + 0.65 * hot_core);
    em_gam = fus_glow * 2.55;
  } else {
    // Mode 4: Protoplanetary Protostar & Orbiting Rigid Planetesimal Embryo Spheres (32 B = 2 vec4s: [x,y,z,r], [r,g,b,kind])
    let cinfo = hydro_raw[base + 1u];
    col = cinfo.xyz * select(1.35, 2.25, cinfo.w < 0.5);
    world_r = max(sh.params.x, pm.w * sh.hydro_xform.w * select(1.4, 1.8, cinfo.w < 0.5));
    min_ndc = select(0.016, 0.036, cinfo.w < 0.5);
    max_ndc = select(0.075, 0.140, cinfo.w < 0.5);
    alpha_out = select(0.85, 0.96, cinfo.w < 0.5);
    core_w = select(0.72, 0.98, cinfo.w < 0.5);
    let is_star_e = cinfo.w < 0.5;
    em_temp_k = select(mix(110.0, 580.0, clamp(cinfo.x, 0.0, 1.0)), 4800.0, is_star_e);
    em_uv = select(0.0, 0.68, is_star_e);
    em_xr = select(0.0, 0.45, is_star_e);
  }

  if (fr.em_sensor.z > 0.5) {
    if (is_dark_matter) {
      col = vec3<f32>(0.0);
      alpha_out = 0.0;
    } else {
      col = em_sensor_map_rgb(col, em_temp_k, em_uv, em_xr, em_rad, em_gam);
    }
  }

  let clip_c = fr.vp * vec4<f32>(p_render, 1.0);
  if (clip_c.w <= 1.0e-5) {
    out.clip = vec4<f32>(2.0, 2.0, 2.0, 1.0);
    out.uv = vec2<f32>(0.0);
    out.col = vec4<f32>(0.0);
    out.core_w = 0.0;
    return out;
  }
  let focal_x = length(vec3<f32>(fr.vp[0][0], fr.vp[1][0], fr.vp[2][0]));
  let focal_y = length(vec3<f32>(fr.vp[0][1], fr.vp[1][1], fr.vp[2][1]));
  let sx = clamp((world_r * focal_x) / clip_c.w, min_ndc, max_ndc) * clip_c.w;
  let sy = clamp((world_r * focal_y) / clip_c.w, min_ndc, max_ndc) * clip_c.w;
  out.clip = vec4<f32>(clip_c.x + uv.x * sx, clip_c.y + uv.y * sy, clip_c.z, clip_c.w);
  out.uv = uv;
  out.col = vec4<f32>(col, alpha_out);
  out.core_w = core_w;
  return out;
}

@fragment
fn fs_stellar_hydro(in: ShOut) -> @location(0) vec4<f32> {
  let r2 = dot(in.uv, in.uv);
  if (r2 > 1.0) { discard; }
  let soft_halo = exp(-r2 * mix(2.8, 4.8, in.core_w));
  let hot_core = exp(-r2 * 13.0) * in.core_w;
  let rad = in.col.rgb * (soft_halo * 0.52 + hot_core * 1.05) * in.col.a;
  let a = clamp((soft_halo * 0.45 + hot_core * 0.72) * in.col.a, 0.0, 0.78);
  return vec4<f32>(rad, a);
}
`;

// Build-mode 3D Solid X/Y/Z Axis Arrow Gizmo + Simulate-mode 3D World-Space Tool Reticle
const WORKSHOP_GIZMO_WGSL = /* wgsl */ `
${WORKSHOP_RENDER_UNIFORMS_WGSL}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;

struct GIn {
  @location(0) pos: vec3<f32>,
  @location(1) norm: vec3<f32>,
  @location(2) tag: vec2<f32>,
};

struct GOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) wnorm: vec3<f32>,
  @location(1) @interpolate(flat) tag_x: f32,
};

@vertex
fn vs_gizmo(in: GIn) -> GOut {
  var out: GOut;
  let g_scale = max(1.0e-4, fr.gizmo_pos.w);
  out.clip = fr.vp * vec4<f32>(fr.gizmo_pos.xyz + in.pos * g_scale, 1.0);
  out.wnorm = in.norm;
  out.tag_x = in.tag.x;
  return out;
}

@fragment
fn fs_gizmo(in: GOut) -> @location(0) vec4<f32> {
  let is_light = fr.light_dir.w > 0.5;
  let aid = u32(round(in.tag_x));
  var base = select(vec3<f32>(0.94, 0.96, 1.0), vec3<f32>(0.18, 0.20, 0.24), is_light);
  if (aid == 0u) {
    base = select(vec3<f32>(1.0, 0.24, 0.24), vec3<f32>(0.86, 0.14, 0.14), is_light);
  } else if (aid == 1u) {
    base = select(vec3<f32>(0.22, 0.94, 0.42), vec3<f32>(0.08, 0.62, 0.24), is_light);
  } else if (aid == 2u) {
    base = select(vec3<f32>(0.26, 0.60, 1.0), vec3<f32>(0.10, 0.36, 0.86), is_light);
  }
  let hovered = (fr.cam_target.w >= -0.25) && (abs(in.tag_x - fr.cam_target.w) < 0.25);
  if (hovered) {
    base = mix(base, vec3<f32>(1.0, 0.95, 0.55), 0.55);
  }
  let n = normalize(in.wnorm);
  let l = normalize(fr.light_dir.xyz);
  let shade = 0.58 + 0.42 * max(0.0, dot(n, l));
  return vec4<f32>(clamp(base * shade, vec3<f32>(0.0), vec3<f32>(1.0)), 1.0);
}

@vertex
fn vs_reticle(in: GIn) -> GOut {
  let t = fr.eye_time.w;
  let is_core = in.tag.x > 0.5;
  let pulse = select(1.0 + 0.08 * sin(t * 14.0), 1.0 + 0.15 * sin(t * 18.0), is_core);
  let r_scale = max(1.0e-4, fr.gizmo_pos.w);
  var out: GOut;
  out.clip = fr.vp * vec4<f32>(fr.tool_ind.xyz + in.pos * (pulse * r_scale), 1.0);
  out.wnorm = in.norm;
  out.tag_x = in.tag.x;
  return out;
}

@fragment
fn fs_reticle(in: GOut) -> @location(0) vec4<f32> {
  let code = u32(round(fr.tool_ind.w));
  let is_core = in.tag_x > 0.5;
  var col = vec3<f32>(0.20, 0.96, 0.68);
  if (code == 2u) {
    col = select(vec3<f32>(1.0, 0.44, 0.06), vec3<f32>(1.0, 0.92, 0.55), is_core);
  } else if (code == 3u) {
    col = select(vec3<f32>(0.16, 0.84, 1.0), vec3<f32>(0.84, 0.97, 1.0), is_core);
  } else {
    col = select(vec3<f32>(0.18, 0.96, 0.64), vec3<f32>(0.76, 1.0, 0.90), is_core);
  }
  let n = normalize(in.wnorm);
  let l = normalize(fr.light_dir.xyz);
  let shade = 0.64 + 0.36 * max(0.0, dot(n, l));
  let alpha = select(0.84, 0.95, is_core);
  return vec4<f32>(clamp(col * shade, vec3<f32>(0.0), vec3<f32>(1.0)), alpha);
}
`;

// Shared 3D World-Space Colored Overlay Shader (Wings3D Wireframe, Hard Edges, Face/Edge/Vertex Selection,
// Virtual Mirror Plane, Rotate/Scale Rings, & WebXR 6-DOF Controller Rays / Hand Joints / Radial Menu)
const WORKSHOP_OVERLAY_WGSL = /* wgsl */ `
${WORKSHOP_RENDER_UNIFORMS_WGSL}

@group(0) @binding(0) var<uniform> fr: FrameUniforms;

struct OvIn {
  @location(0) pos: vec3<f32>,
  @location(1) col: vec4<f32>,
};

struct OvOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) col: vec4<f32>,
};

@vertex
fn vs_overlay(in: OvIn) -> OvOut {
  var out: OvOut;
  out.clip = fr.vp * vec4<f32>(in.pos, 1.0);
  out.col = in.col;
  return out;
}

@fragment
fn fs_overlay(in: OvOut) -> @location(0) vec4<f32> {
  return in.col;
}
`;

// Zero-Copy 100% GPU-Native 3D EM Field Lines Tracer (RK2 forward+backward streamlines + directional arrowheads)
// Reads live GPU vector fields directly from EITHER macroscopic `session.emBuf` (UnifiedEmCell, stride=3, b=0, j=1)
// OR capsule-scale ICF/MagLIF `hydroGridBuf` (stride=4, b=2, j=3) with strictly 2 storage buffers and @workgroup_size(64).
const EM_FL_OUTER_SEEDS_X = 8;
const EM_FL_OUTER_SEEDS_Y = 6;
const EM_FL_OUTER_SEEDS_Z = 8;
const EM_FL_OUTER_COUNT = EM_FL_OUTER_SEEDS_X * EM_FL_OUTER_SEEDS_Y * EM_FL_OUTER_SEEDS_Z; // 384
const EM_FL_CORE_SEEDS_X = 6;
const EM_FL_CORE_SEEDS_Y = 4;
const EM_FL_CORE_SEEDS_Z = 6;
const EM_FL_CORE_COUNT = EM_FL_CORE_SEEDS_X * EM_FL_CORE_SEEDS_Y * EM_FL_CORE_SEEDS_Z; // 144
const EM_FL_SEEDS_PER_FIELD = EM_FL_OUTER_COUNT + EM_FL_CORE_COUNT; // 528
const EM_FL_MAX_STREAMS = EM_FL_SEEDS_PER_FIELD * 2; // 1056 (B + J)
const EM_FL_SEGS_PER_STREAM = 42; // 20 fwd + 20 bwd + 2 arrowhead wings
const EM_FL_VERTS_PER_STREAM = EM_FL_SEGS_PER_STREAM * 2; // 84 vertices (28 B each -> overlayLinePipe)
const EM_FL_FLOATS_PER_VERT = 7;

const WORKSHOP_EM_FL_SMOOTH_WGSL = /* wgsl */ `
struct EmFlSmoothParams {
  count_vec4: u32,
  alpha: f32,
  pad0: u32,
  pad1: u32,
};

@group(0) @binding(0) var<uniform> sp: EmFlSmoothParams;
@group(0) @binding(1) var<storage, read> em_src: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> em_disp: array<vec4<f32>>;

@compute @workgroup_size(64)
fn em_fl_smooth_field(@builtin(global_invocation_id) gid: vec3<u32>) {
  let i = gid.x;
  if (i >= sp.count_vec4) { return; }
  let s = em_src[i];
  if (sp.alpha >= 0.999) {
    em_disp[i] = s;
  } else {
    em_disp[i] = mix(em_disp[i], s, sp.alpha);
  }
}
`;

const WORKSHOP_EM_RIBBON_WGSL = /* wgsl */ `
${WORKSHOP_RENDER_UNIFORMS_WGSL}

struct EmRibbonParams {
  inv_res: vec2<f32>,
  half_width_px: f32,
  pad: f32,
};

@group(0) @binding(0) var<uniform> fr: FrameUniforms;
@group(0) @binding(1) var<uniform> rp: EmRibbonParams;

struct EmSegIn {
  @location(0) p0: vec3<f32>,
  @location(1) c0: vec4<f32>,
  @location(2) p1: vec3<f32>,
  @location(3) c1: vec4<f32>,
};

struct EmRibOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) col: vec4<f32>,
  @location(1) edge: f32,
};

@vertex
fn vs_em_ribbon(@builtin(vertex_index) vid: u32, seg: EmSegIn) -> EmRibOut {
  var out: EmRibOut;
  let d3 = seg.p1 - seg.p0;
  if (seg.c0.a + seg.c1.a <= 0.002 || dot(d3, d3) < 1.0e-18) {
    out.clip = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    out.col = vec4<f32>(0.0);
    out.edge = 0.0;
    return out;
  }
  var a_clip = fr.vp * vec4<f32>(seg.p0, 1.0);
  var b_clip = fr.vp * vec4<f32>(seg.p1, 1.0);
  var ca = seg.c0;
  var cb = seg.c1;
  let w_near = 1.0e-4;
  if (a_clip.w <= w_near && b_clip.w <= w_near) {
    out.clip = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    out.col = vec4<f32>(0.0);
    out.edge = 0.0;
    return out;
  }
  if (a_clip.w <= w_near) {
    let t = (w_near - a_clip.w) / (b_clip.w - a_clip.w);
    a_clip = mix(a_clip, b_clip, t);
    ca = mix(ca, cb, t);
  } else if (b_clip.w <= w_near) {
    let t = (w_near - b_clip.w) / (a_clip.w - b_clip.w);
    b_clip = mix(b_clip, a_clip, t);
    cb = mix(cb, ca, t);
  }
  let ndc_a = a_clip.xy / a_clip.w;
  let ndc_b = b_clip.xy / b_clip.w;
  let d_px = (ndc_b - ndc_a) / max(rp.inv_res, vec2<f32>(1.0e-6));
  let len_px = length(d_px);
  if (len_px < 0.02) {
    out.clip = vec4<f32>(0.0, 0.0, 2.0, 1.0);
    out.col = vec4<f32>(0.0);
    out.edge = 0.0;
    return out;
  }
  let n_px = vec2<f32>(-d_px.y, d_px.x) / len_px;
  var end_t = 0.0;
  var side = -1.0;
  switch (vid) {
    case 0u: { end_t = 0.0; side = -1.0; }
    case 1u: { end_t = 1.0; side = -1.0; }
    case 2u: { end_t = 0.0; side = 1.0; }
    case 3u: { end_t = 0.0; side = 1.0; }
    case 4u: { end_t = 1.0; side = -1.0; }
    default: { end_t = 1.0; side = 1.0; }
  }
  var clip = select(a_clip, b_clip, end_t > 0.5);
  let off_ndc = n_px * (side * rp.half_width_px * 2.0) * rp.inv_res;
  clip.x += off_ndc.x * clip.w;
  clip.y += off_ndc.y * clip.w;
  out.clip = clip;
  out.col = select(ca, cb, end_t > 0.5);
  out.edge = side;
  return out;
}

@fragment
fn fs_em_ribbon(in: EmRibOut) -> @location(0) vec4<f32> {
  let cov = 1.0 - smoothstep(0.25, 1.0, abs(in.edge));
  if (cov <= 0.002) { discard; }
  return vec4<f32>(in.col.rgb, in.col.a * cov);
}
`;

const WORKSHOP_EM_FIELD_LINES_COMPUTE_WGSL = /* wgsl */ `
${SCHROEDER_TREE_META_WGSL}

struct EmFieldLineParams {
  dims: vec4<u32>,         // x=nx, y=ny, z=nz, w=stride_vec4 (3=UnifiedEmCell, 4=IcfHydroGrid)
  seeds: vec4<u32>,        // x=sx, y=sy, z=sz, w=flags (bit0=B, bit1=J, bits2..3=b_off, bits4..5=j_off, bit6=use_ss_tree)
  dom_min: vec4<f32>,      // xyz=seed_min_local, w=min_step_len_local
  dom_span: vec4<f32>,     // xyz=seed_span_local, w=time_s
  render_xform: vec4<f32>, // xyz=(simOrigin - renderOrigin)*invRenderScale, w=simScale*invRenderScale
  style: vec4<f32>,        // x=b_min_thresh, y=j_min_thresh, z=light_theme(0/1), w=arrow_len_local
};

@group(0) @binding(0) var<uniform> fp: EmFieldLineParams;
@group(0) @binding(1) var<storage, read> em_field_src: array<vec4<f32>>;
@group(0) @binding(2) var<storage, read_write> out_verts: array<f32>;
@group(0) @binding(3) var<uniform> ss_tree: SchroederTreeMeta;

fn em_fl_sample_slot(p_loc: vec3<f32>, vec_off: u32, bmin: vec3<f32>, bspan: vec3<f32>, nx: u32, ny: u32, nz: u32, slot_cell_off: u32) -> vec3<f32> {
  let stride = fp.dims.w;
  let u = ((p_loc - bmin) / max(bspan, vec3<f32>(1.0e-9)))
    * vec3<f32>(f32(nx), f32(ny), f32(nz)) - vec3<f32>(0.5);
  let ix0 = u32(clamp(floor(u.x), 0.0, f32(nx - 1u)));
  let iy0 = u32(clamp(floor(u.y), 0.0, f32(ny - 1u)));
  let iz0 = u32(clamp(floor(u.z), 0.0, f32(nz - 1u)));
  let ix1 = min(nx - 1u, ix0 + 1u);
  let iy1 = min(ny - 1u, iy0 + 1u);
  let iz1 = min(nz - 1u, iz0 + 1u);
  let fx = clamp(u.x - f32(ix0), 0.0, 1.0);
  let fy = clamp(u.y - f32(iy0), 0.0, 1.0);
  let fz = clamp(u.z - f32(iz0), 0.0, 1.0);

  let c000 = em_field_src[(slot_cell_off + (iz0 * ny + iy0) * nx + ix0) * stride + vec_off].xyz;
  let c100 = em_field_src[(slot_cell_off + (iz0 * ny + iy0) * nx + ix1) * stride + vec_off].xyz;
  let c010 = em_field_src[(slot_cell_off + (iz0 * ny + iy1) * nx + ix0) * stride + vec_off].xyz;
  let c110 = em_field_src[(slot_cell_off + (iz0 * ny + iy1) * nx + ix1) * stride + vec_off].xyz;
  let c001 = em_field_src[(slot_cell_off + (iz1 * ny + iy0) * nx + ix0) * stride + vec_off].xyz;
  let c101 = em_field_src[(slot_cell_off + (iz1 * ny + iy0) * nx + ix1) * stride + vec_off].xyz;
  let c011 = em_field_src[(slot_cell_off + (iz1 * ny + iy1) * nx + ix0) * stride + vec_off].xyz;
  let c111 = em_field_src[(slot_cell_off + (iz1 * ny + iy1) * nx + ix1) * stride + vec_off].xyz;

  let c00 = mix(c000, c100, fx);
  let c10 = mix(c010, c110, fx);
  let c01 = mix(c001, c101, fx);
  let c11 = mix(c011, c111, fx);
  return mix(mix(c00, c10, fy), mix(c01, c11, fy), fz);
}

// Returns vec4(Fx, Fy, Fz, local_dx) sampling seamlessly across ALL active Schroeder Field Tree levels (L0..L_k)
fn em_fl_sample(p_loc: vec3<f32>, vec_off: u32) -> vec4<f32> {
  let use_ss = (fp.seeds.w & 64u) != 0u;
  if (!use_ss) {
    let v = em_fl_sample_slot(p_loc, vec_off, fp.dom_min.xyz, fp.dom_span.xyz, fp.dims.x, fp.dims.y, fp.dims.z, 0u);
    return vec4<f32>(v, max(1.0e-7, fp.dom_min.w));
  }
  let active_levels = clamp(ss_tree.counts.x, 1u, 16u);
  let nx = ss_tree.dims.x;
  let ny = ss_tree.dims.y;
  let nz = ss_tree.dims.z;
  let cell_stride = ss_tree.dims.w;

  var lv = active_levels - 1u;
  for (var i = 0u; i < active_levels; i = i + 1u) {
    let ld_chk = ss_tree.levels[i];
    if (all(p_loc >= ld_chk.domain_min.xyz) && all(p_loc <= ld_chk.domain_max.xyz)) {
      lv = i;
      break;
    }
  }
  let ld = ss_tree.levels[lv];
  let slot = u32(max(0.0, round(ld.inv_span.w)));
  let span = max(vec3<f32>(1.0e-5), ld.domain_max.xyz - ld.domain_min.xyz);
  var v = em_fl_sample_slot(p_loc, vec_off, ld.domain_min.xyz, span, nx, ny, nz, slot * cell_stride);
  var local_dx = max(1.0e-5, ld.domain_max.w);

  // Smooth cross-level feathering near fine-level boundary so field lines arch across SS levels without kinks!
  if (lv + 1u < active_levels) {
    let ld_p = ss_tree.levels[lv + 1u];
    let d_x = min(p_loc.x - ld.domain_min.x, ld.domain_max.x - p_loc.x) / max(1.0e-4, ld.spacing.x);
    let d_z = min(p_loc.z - ld.domain_min.z, ld.domain_max.z - p_loc.z) / max(1.0e-4, ld.spacing.z);
    let d_y_lo = select(100.0, (p_loc.y - ld.domain_min.y) / max(1.0e-4, ld.spacing.y), ld.domain_min.y > ld_p.domain_min.y + 1.0e-4);
    let d_y = min(d_y_lo, (ld.domain_max.y - p_loc.y) / max(1.0e-4, ld.spacing.y));
    let d_edge = min(min(d_x, d_z), d_y);
    if (d_edge < 2.0) {
      let slot_p = u32(max(0.0, round(ld_p.inv_span.w)));
      let span_p = max(vec3<f32>(1.0e-5), ld_p.domain_max.xyz - ld_p.domain_min.xyz);
      let v_p = em_fl_sample_slot(p_loc, vec_off, ld_p.domain_min.xyz, span_p, nx, ny, nz, slot_p * cell_stride);
      let w_fine = smoothstep(0.0, 2.0, d_edge);
      v = mix(v_p, v, w_fine);
      local_dx = mix(max(1.0e-5, ld_p.domain_max.w), local_dx, w_fine);
    }
  }
  return vec4<f32>(v, local_dx);
}

fn em_fl_write_seg(base_v: u32, p0_loc: vec3<f32>, p1_loc: vec3<f32>, c0: vec4<f32>, c1: vec4<f32>) {
  let r0 = p0_loc * fp.render_xform.w + fp.render_xform.xyz;
  let r1 = p1_loc * fp.render_xform.w + fp.render_xform.xyz;
  let o0 = base_v * 7u;
  out_verts[o0 + 0u] = r0.x; out_verts[o0 + 1u] = r0.y; out_verts[o0 + 2u] = r0.z;
  out_verts[o0 + 3u] = c0.x; out_verts[o0 + 4u] = c0.y; out_verts[o0 + 5u] = c0.z; out_verts[o0 + 6u] = c0.w;
  let o1 = (base_v + 1u) * 7u;
  out_verts[o1 + 0u] = r1.x; out_verts[o1 + 1u] = r1.y; out_verts[o1 + 2u] = r1.z;
  out_verts[o1 + 3u] = c1.x; out_verts[o1 + 4u] = c1.y; out_verts[o1 + 5u] = c1.z; out_verts[o1 + 6u] = c1.w;
}

fn em_fl_color(mag: f32, is_j: bool, phase_t: f32, taper: f32) -> vec4<f32> {
  let is_light = fp.style.z > 0.5;
  let pulse = 0.94 + 0.06 * sin(phase_t * 6.2831853 - fp.dom_span.w * 2.2);
  if (!is_j) {
    let t = clamp((log(max(1.0e-5, mag)) * 0.43429448 + 5.0) / 7.5, 0.0, 1.0);
    let col_dark = mix(vec3<f32>(0.08, 0.78, 0.98), vec3<f32>(1.0, 0.88, 0.36), smoothstep(0.15, 0.92, t));
    let col_light = mix(vec3<f32>(0.02, 0.45, 0.70), vec3<f32>(0.78, 0.36, 0.04), smoothstep(0.15, 0.92, t));
    let rgb = select(col_dark, col_light, is_light) * select(pulse, 0.92 + 0.08 * pulse, is_light);
    let a = clamp((0.28 + 0.46 * smoothstep(0.0, 0.75, t)) * taper, 0.0, 0.82);
    return vec4<f32>(rgb, a);
  }
  let t = clamp((log(max(1.0, mag)) * 0.43429448 - 0.5) / 8.5, 0.0, 1.0);
  let col_dark = mix(vec3<f32>(0.90, 0.28, 0.96), vec3<f32>(1.0, 0.76, 0.22), smoothstep(0.15, 0.92, t));
  let col_light = mix(vec3<f32>(0.68, 0.08, 0.56), vec3<f32>(0.84, 0.30, 0.04), smoothstep(0.15, 0.92, t));
  let rgb = select(col_dark, col_light, is_light) * select(pulse, 0.92 + 0.08 * pulse, is_light);
  let a = clamp((0.28 + 0.46 * smoothstep(0.0, 0.75, t)) * taper, 0.0, 0.82);
  return vec4<f32>(rgb, a);
}

@compute @workgroup_size(64)
fn em_trace_field_lines(@builtin(global_invocation_id) gid: vec3<u32>) {
  let sx_o = fp.seeds.x;
  let sy_o = fp.seeds.y;
  let sz_o = fp.seeds.z;
  let outer_count = sx_o * sy_o * sz_o;
  let sx_c = 6u;
  let sy_c = 4u;
  let sz_c = 6u;
  let core_count = sx_c * sy_c * sz_c;
  let per_field = outer_count + core_count;
  let flags = fp.seeds.w;
  let do_b = (flags & 1u) != 0u;
  let do_j = (flags & 2u) != 0u;
  let total_streams = select(per_field, per_field * 2u, do_b && do_j);
  let sid = gid.x;
  if (sid >= total_streams) { return; }

  let is_j = select(!do_b, sid >= per_field, do_b && do_j);
  let local_id = select(sid, sid - per_field, do_b && do_j && is_j);
  let is_core = local_id >= outer_count;
  let b_off = (flags >> 2u) & 3u;
  let j_off = (flags >> 4u) & 3u;
  let vec_off = select(b_off, j_off, is_j);
  let thresh = select(fp.style.x, fp.style.y, is_j);
  let use_ss = (fp.seeds.w & 64u) != 0u;
  let active_levels = clamp(ss_tree.counts.x, 1u, 16u);
  let outer_min = select(fp.dom_min.xyz, ss_tree.levels[active_levels - 1u].domain_min.xyz, use_ss);
  let outer_max = select(fp.dom_min.xyz + fp.dom_span.xyz, ss_tree.levels[active_levels - 1u].domain_max.xyz, use_ss);

  // Subtle spatial offset between B and J seed lattices when both are visible so lines never overlap identically
  let j_jitter = select(vec3<f32>(0.0), vec3<f32>(0.22, 0.22, 0.22), is_j && do_b);
  var p0 = vec3<f32>(0.0);
  var is_dense_core = false;
  if (!is_core) {
    let iz = local_id / (sx_o * sy_o);
    let rem = local_id - iz * (sx_o * sy_o);
    let iy = rem / sx_o;
    let ix = rem - iy * sx_o;
    let u_seed = (vec3<f32>(f32(ix), f32(iy), f32(iz)) + vec3<f32>(0.5) + j_jitter)
      / vec3<f32>(f32(sx_o), f32(sy_o), f32(sz_o));
    let u_clamped = clamp(vec3<f32>(0.04) + u_seed * 0.92, vec3<f32>(0.03), vec3<f32>(0.97));
    p0 = fp.dom_min.xyz + u_clamped * fp.dom_span.xyz;
  } else {
    let cid = local_id - outer_count;
    let iz = cid / (sx_c * sy_c);
    let rem = cid - iz * (sx_c * sy_c);
    let iy = rem / sx_c;
    let ix = rem - iy * sx_c;
    let u_seed = (vec3<f32>(f32(ix), f32(iy), f32(iz)) + vec3<f32>(0.5) + j_jitter)
      / vec3<f32>(f32(sx_c), f32(sy_c), f32(sz_c));
    let u_clamped = clamp(vec3<f32>(0.06) + u_seed * 0.88, vec3<f32>(0.04), vec3<f32>(0.96));
    if (use_ss && active_levels >= 2u) {
      let l0 = ss_tree.levels[0u];
      let l0_span = max(vec3<f32>(1.0e-4), l0.domain_max.xyz - l0.domain_min.xyz);
      if (max(fp.dom_span.x, fp.dom_span.z) > 2.2 * max(l0_span.x, l0_span.z)) {
        let c_em = fp.dom_min.xyz + 0.5 * fp.dom_span.xyz;
        let half_c = max(0.5 * l0_span, 0.22 * fp.dom_span.xyz);
        let c_min = max(outer_min, c_em - half_c);
        let c_max = min(outer_max, c_em + half_c);
        p0 = c_min + u_clamped * max(vec3<f32>(1.0e-4), c_max - c_min);
        is_dense_core = true;
      } else {
        let u_stag = fract(u_clamped + vec3<f32>(0.5) / vec3<f32>(f32(sx_c), f32(sy_c), f32(sz_c)));
        p0 = fp.dom_min.xyz + (vec3<f32>(0.04) + u_stag * 0.92) * fp.dom_span.xyz;
      }
    } else {
      let u_stag = fract(u_clamped + vec3<f32>(0.5) / vec3<f32>(f32(sx_c), f32(sy_c), f32(sz_c)));
      p0 = fp.dom_min.xyz + (vec3<f32>(0.04) + u_stag * 0.92) * fp.dom_span.xyz;
    }
  }
  let base_stream_v = sid * 84u;

  let s_seed = em_fl_sample(p0, vec_off);
  let f_seed = s_seed.xyz;
  let m_seed = length(f_seed);
  if (!(m_seed >= thresh)) {
    let zc = vec4<f32>(0.0);
    for (var k = 0u; k < 42u; k = k + 1u) {
      em_fl_write_seg(base_stream_v + k * 2u, vec3<f32>(0.0), vec3<f32>(0.0), zc, zc);
    }
    return;
  }

  let base_step_len = max(1.0e-7, fp.dom_min.w);
  let l0_dx = max(1.0e-5, ss_tree.levels[0u].domain_max.w);
  let zero_c = vec4<f32>(0.0);

  // Trace 20 adaptive multi-scale RK2 midpoint segments forward (+F) and 20 backward (-F)
  for (var dir_i = 0u; dir_i < 2u; dir_i = dir_i + 1u) {
    let dir_sign = select(1.0, -1.0, dir_i == 1u);
    var p = p0;
    var alive = true;
    for (var s = 0u; s < 20u; s = s + 1u) {
      let seg_idx = dir_i * 20u + s;
      if (!alive) {
        em_fl_write_seg(base_stream_v + seg_idx * 2u, vec3<f32>(0.0), vec3<f32>(0.0), zero_c, zero_c);
        continue;
      }
      let smp0 = em_fl_sample(p, vec_off);
      let f0 = smp0.xyz;
      let m0 = length(f0);
      if (!(m0 >= thresh * 0.35)) {
        alive = false;
        em_fl_write_seg(base_stream_v + seg_idx * 2u, vec3<f32>(0.0), vec3<f32>(0.0), zero_c, zero_c);
        continue;
      }
      let step_len = select(
        select(base_step_len, clamp(smp0.w * 0.78, l0_dx * 0.65, max(l0_dx, base_step_len * 1.15)), use_ss),
        max(l0_dx * 0.75, smp0.w * 0.72),
        is_dense_core
      );
      let d0 = (f0 / m0) * dir_sign;
      let p_mid = p + d0 * (0.5 * step_len);
      let smp1 = em_fl_sample(p_mid, vec_off);
      let f1 = smp1.xyz;
      let m1 = length(f1);
      let d1 = select(d0, (f1 / max(1.0e-20, m1)) * dir_sign, m1 >= thresh * 0.25);
      let p_next = p + d1 * step_len;
      let in_box = all(p_next >= outer_min) && all(p_next <= outer_max);
      if (!in_box) {
        alive = false;
        em_fl_write_seg(base_stream_v + seg_idx * 2u, vec3<f32>(0.0), vec3<f32>(0.0), zero_c, zero_c);
        continue;
      }
      let taper0 = 1.0 - f32(s) / 20.5;
      let taper1 = 1.0 - f32(s + 1u) / 20.5;
      let ph0 = dir_sign * f32(s) * 0.14;
      let ph1 = dir_sign * f32(s + 1u) * 0.14;
      let c0 = em_fl_color(m0, is_j, ph0, taper0);
      let c1 = em_fl_color(max(m0 * 0.5, m1), is_j, ph1, taper1);
      em_fl_write_seg(base_stream_v + seg_idx * 2u, p, p_next, c0, c1);
      p = p_next;
    }
  }

  // Directional polarity chevron arrowhead at seed midpoint p0 pointing along +F/|F|
  let t_hat = f_seed / m_seed;
  let ref_up = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(t_hat.y) > 0.85);
  let perp = normalize(cross(t_hat, ref_up));
  let alen = select(max(1.0e-7, fp.style.w), max(fp.style.w, s_seed.w * 0.55), use_ss);
  let tip = p0 + t_hat * (0.45 * alen);
  let wing_a = tip - t_hat * alen + perp * (0.46 * alen);
  let wing_b = tip - t_hat * alen - perp * (0.46 * alen);
  let ca = em_fl_color(m_seed * 1.4, is_j, 0.0, 1.0);
  em_fl_write_seg(base_stream_v + 80u, tip, wing_a, ca, ca);
  em_fl_write_seg(base_stream_v + 82u, tip, wing_b, ca, ca);
}
`;

export function createWorkshopRendererWebGpu(device, canvas) {
  const context = canvas.getContext('webgpu');
  const { format } = configureCompatibleWebGpuCanvas(context, device, { preferCopySrc: false });

  const mkMeshGpu = (mesh, indexFormat = 'uint16') => {
    const vb = device.createBuffer({
      size: Math.max(32, mesh.vertices.byteLength),
      usage: GPU_BUFFER_USAGE.VERTEX | GPU_BUFFER_USAGE.COPY_DST
    });
    const ib = device.createBuffer({
      size: Math.max(16, mesh.indices.byteLength),
      usage: GPU_BUFFER_USAGE.INDEX | GPU_BUFFER_USAGE.COPY_DST
    });
    device.queue.writeBuffer(vb, 0, mesh.vertices);
    device.queue.writeBuffer(ib, 0, mesh.indices);
    return { vb, ib, drawCount: mesh.drawCount, indexFormat };
  };

  const customMeshGpuMap = new Map();
  function getCustomMeshGpu(customMesh) {
    if (!customMesh) return baseMeshes[0];
    const cached = customMeshGpuMap.get(customMesh);
    if (cached) return cached;
    const rb = buildWingsRenderBuffers(customMesh);
    const vCount = rb.verts.length / 6;
    const verts8 = new Float32Array(vCount * 8);
    for (let i = 0; i < vCount; i += 1) {
      verts8[i * 8 + 0] = rb.verts[i * 6 + 0];
      verts8[i * 8 + 1] = rb.verts[i * 6 + 1];
      verts8[i * 8 + 2] = rb.verts[i * 6 + 2];
      verts8[i * 8 + 3] = rb.verts[i * 6 + 3];
      verts8[i * 8 + 4] = rb.verts[i * 6 + 4];
      verts8[i * 8 + 5] = rb.verts[i * 6 + 5];
    }
    const gpuMesh = mkMeshGpu({ vertices: verts8, indices: rb.indices, drawCount: rb.indexCount }, 'uint32');
    customMeshGpuMap.set(customMesh, gpuMesh);
    if (customMeshGpuMap.size > 64) {
      const oldestKey = customMeshGpuMap.keys().next().value;
      const oldest = customMeshGpuMap.get(oldestKey);
      customMeshGpuMap.delete(oldestKey);
      try { oldest?.vb?.destroy(); } catch {}
      try { oldest?.ib?.destroy(); } catch {}
    }
    return gpuMesh;
  }

  const baseMeshes = [
    mkMeshGpu(buildBoxMesh()),       // 0 Box
    mkMeshGpu(buildCylinderMesh()),  // 1 Cylinder
    mkMeshGpu(buildSphereMesh()),    // 2 Sphere
    mkMeshGpu(buildTubeMesh()),      // 3 Tube
    mkMeshGpu(buildConeMesh()),      // 4 Cone
    mkMeshGpu(buildTorusMesh()),     // 5 Torus
    mkMeshGpu(buildGearMesh(12)),    // 6 Gear (default 12T)
    mkMeshGpu(buildBladeMesh())      // 7 Blade
  ];
  const gearMeshCache = new Map([[12, baseMeshes[6]]]);
  const gizmoMesh = mkMeshGpu(buildGizmoArrowMesh());
  const reticleMesh = mkMeshGpu(buildToolReticleMesh());

  function getGearMeshGpu(teethIn) {
    const teeth = Math.max(6, Math.min(24, Math.round(Number(teethIn) || 12)));
    let m = gearMeshCache.get(teeth);
    if (!m) {
      m = mkMeshGpu(buildGearMesh(teeth));
      gearMeshCache.set(teeth, m);
    }
    return m;
  }

  const solidMod = device.createShaderModule({ label: 'ulg-ws-pbr-solid', code: WORKSHOP_PBR_SOLID_WGSL });
  const bgMod = device.createShaderModule({ label: 'ulg-ws-bg-floor', code: WORKSHOP_FLOOR_BACKDROP_WGSL });
  const volMod = device.createShaderModule({ label: 'ulg-ws-vol', code: WORKSHOP_VOLUMETRIC_WGSL });
  const gizMod = device.createShaderModule({ label: 'ulg-ws-gizmo', code: WORKSHOP_GIZMO_WGSL });
  const mpmSolidMod = device.createShaderModule({ label: 'ulg-ws-mpm-solid', code: UNIFIED_MPM_SOLID_RENDER_WGSL });
  const meltIsoMod = device.createShaderModule({ label: 'ulg-ws-melt-iso', code: UNIFIED_MELT_ISO_RENDER_WGSL });

  const solidBgl = device.createBindGroupLayout({
    label: 'ulg-ws-solid-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } },
      { binding: 1, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 2, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } },
      { binding: 3, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'read-only-storage' } },
      { binding: 4, visibility: GPUShaderStage.VERTEX, buffer: { type: 'read-only-storage' } }
    ]
  });
  const solidPipeLayout = device.createPipelineLayout({ bindGroupLayouts: [solidBgl] });

  const solidVertexState = {
    module: solidMod,
    entryPoint: 'vs_solid',
    buffers: [{
      arrayStride: 32,
      attributes: [
        { shaderLocation: 0, offset: 0, format: 'float32x3' },
        { shaderLocation: 1, offset: 12, format: 'float32x3' },
        { shaderLocation: 2, offset: 24, format: 'float32x2' }
      ]
    }]
  };

  const bgPipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: bgMod, entryPoint: 'vs_bg' },
    fragment: { module: bgMod, entryPoint: 'fs_bg', targets: [{ format }] },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'always' }
  });

  const floorPipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: bgMod, entryPoint: 'vs_floor' },
    fragment: { module: bgMod, entryPoint: 'fs_floor', targets: [{ format }] },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less', depthBias: 6, depthBiasSlopeScale: 2.5 }
  });

  // Pass 1: Opaque solids (writes depth cleanly, no alpha blend!)
  const solidOpaquePipe = device.createRenderPipeline({
    layout: solidPipeLayout,
    vertex: solidVertexState,
    fragment: { module: solidMod, entryPoint: 'fs_solid', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });

  // Pass 3: Translucent solids (tests opaque depth, depthWriteEnabled: false so metals behind glass stay visible!)
  const solidTransPipe = device.createRenderPipeline({
    layout: solidPipeLayout,
    vertex: solidVertexState,
    fragment: {
      module: solidMod,
      entryPoint: 'fs_solid',
      targets: [{
        format,
        blend: {
          color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less' }
  });

  // Pass 2: Premultiplied depth-occluded volumetric raymarch (no depth attachment so it reads depth_tex directly!)
  const volPipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: volMod, entryPoint: 'vs_vol' },
    fragment: {
      module: volMod,
      entryPoint: 'fs_vol',
      targets: [{
        format,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' }
  });

  const gizmoVertexBuffers = [{
    arrayStride: 32,
    attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x3' },
      { shaderLocation: 1, offset: 12, format: 'float32x3' },
      { shaderLocation: 2, offset: 24, format: 'float32x2' }
    ]
  }];

  const gizmoPipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: gizMod, entryPoint: 'vs_gizmo', buffers: gizmoVertexBuffers },
    fragment: { module: gizMod, entryPoint: 'fs_gizmo', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'back' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'always' }
  });

  const toolReticlePipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: gizMod, entryPoint: 'vs_reticle', buffers: gizmoVertexBuffers },
    fragment: {
      module: gizMod,
      entryPoint: 'fs_reticle',
      targets: [{
        format,
        blend: {
          color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'always' }
  });

  // Canonical ULG MLS-MPM Solid Continuum & Depth-Writing 3D Molten Isosurface Pipelines
  const mpmSolidPipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: {
      module: mpmSolidMod,
      entryPoint: 'vs_mpm_solid',
      buffers: [{
        arrayStride: 32,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x3' }
        ]
      }]
    },
    fragment: { module: mpmSolidMod, entryPoint: 'fs_mpm_solid', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });

  const meltIsoPipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: meltIsoMod, entryPoint: 'vs_melt_iso' },
    fragment: { module: meltIsoMod, entryPoint: 'fs_melt_iso', targets: [{ format }] },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const mpmMeltDropMod = device.createShaderModule({ label: 'workshop-mpm-melt-droplet-wgsl', code: UNIFIED_MPM_MELT_DROPLET_WGSL });
  const mpmMeltDropPipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: {
      module: mpmMeltDropMod,
      entryPoint: 'vs_mpm_melt_droplet',
      buffers: [{
        arrayStride: 32,
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x3' }
        ]
      }]
    },
    fragment: { module: mpmMeltDropMod, entryPoint: 'fs_mpm_melt_droplet', targets: [{ format }] },
    primitive: { topology: 'triangle-list', cullMode: 'front' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' }
  });
  const tracerMod = device.createShaderModule({ label: 'workshop-tracer-wgsl', code: WORKSHOP_TRACER_WGSL });
  const tracerPipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: tracerMod, entryPoint: 'vs_tracer' },
    fragment: {
      module: tracerMod,
      entryPoint: 'fs_tracer',
      targets: [{
        format,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' },
    // Diagnostic X-ray plasma filament overlay matching Pass 2 volumetric plasma inside opaque vessel walls
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'always' }
  });
  let cachedTracerBg = null;
  let cachedTracerBuf = null;

  const stellarHydroMod = device.createShaderModule({ label: 'workshop-stellar-hydro-wgsl', code: WORKSHOP_STELLAR_HYDRO_WGSL });
  const stellarHydroPipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: stellarHydroMod, entryPoint: 'vs_stellar_hydro' },
    fragment: {
      module: stellarHydroMod,
      entryPoint: 'fs_stellar_hydro',
      targets: [{
        format,
        blend: {
          color: { srcFactor: 'one', dstFactor: 'one', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' }
  });
  const stellarHydroUniformBuf = device.createBuffer({
    size: 48,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const icfHydroUniformBuf = device.createBuffer({
    size: 48,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  let cachedIcfHydroBuf = null;
  let cachedIcfHydroBg = null;
  const protoEmbryoUniformBuf = device.createBuffer({
    size: 48,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const protoEmbryoSpheresBuf = device.createBuffer({
    size: 64 * 32, // Up to 64 protostar + planetesimal embryo spheres (2 vec4s each)
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  let cachedStellarHydroBg = null;
  let cachedStellarHydroBuf = null;

  const frameUniformBuf = device.createBuffer({
    size: FRAME_UNIFORMS_BYTES,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const mpmRenderUniformBuf = device.createBuffer({
    size: 256,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const meltGridUniformBuf = device.createBuffer({
    size: 64,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });

  // Single compacted draw-list buffer shared across all opaque & translucent draws via `firstInstance`!
  const drawListBuf = device.createBuffer({
    size: MAX_WORKSHOP_SUB_PRIMS * 4,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  const drawOrderScratch = new Uint32Array(MAX_WORKSHOP_SUB_PRIMS);

  // Build-mode static preview buffers sized to canonical workshop limits
  const buildBodiesBuf = device.createBuffer({
    size: MAX_WORKSHOP_BODIES * WORKSHOP_BODY_BYTES,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  const buildSubsBuf = device.createBuffer({
    size: MAX_WORKSHOP_SUB_PRIMS * WORKSHOP_SUB_BYTES,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });
  const buildMatBuf = device.createBuffer({
    size: 64 * WORKSHOP_MAT_ROW_BYTES,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
  });

  const fallbackTreeMetaBuf = device.createBuffer({
    label: 'ulg-ws-fallback-tree-meta',
    size: SCHROEDER_TREE_META_BYTES,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const bgBg = device.createBindGroup({ layout: bgPipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: frameUniformBuf } }] });
  const bgFloor = device.createBindGroup({ layout: floorPipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: frameUniformBuf } }] });
  const bgGizmo = device.createBindGroup({ layout: gizmoPipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: frameUniformBuf } }] });
  const bgReticle = device.createBindGroup({ layout: toolReticlePipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: frameUniformBuf } }] });
  const protoEmbryoBg = device.createBindGroup({
    layout: stellarHydroPipe.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: frameUniformBuf } },
      { binding: 1, resource: { buffer: protoEmbryoUniformBuf } },
      { binding: 2, resource: { buffer: protoEmbryoSpheresBuf } }
    ]
  });

  // Wings3D Sub-Element & WebXR 3D Overlay Pipelines (Lines + Translucent Faces)
  const overlayMod = device.createShaderModule({ label: 'ulg-ws-overlay-wgsl', code: WORKSHOP_OVERLAY_WGSL });
  const overlayBlend = {
    color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
    alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
  };
  const overlayVbLayout = [{
    arrayStride: 28,
    attributes: [
      { shaderLocation: 0, offset: 0, format: 'float32x3' },
      { shaderLocation: 1, offset: 12, format: 'float32x4' }
    ]
  }];
  const overlayLinePipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: overlayMod, entryPoint: 'vs_overlay', buffers: overlayVbLayout },
    fragment: { module: overlayMod, entryPoint: 'fs_overlay', targets: [{ format, blend: overlayBlend }] },
    primitive: { topology: 'line-list' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' }
  });
  const overlayFacePipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: overlayMod, entryPoint: 'vs_overlay', buffers: overlayVbLayout },
    fragment: { module: overlayMod, entryPoint: 'fs_overlay', targets: [{ format, blend: overlayBlend }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' }
  });
  // Post-scene depth-less XR overlay pipelines (VR controllers, lasers, cursor dot) rendered AFTER
  // the spatial VR tablet so lasers and cursors sit crisply IN FRONT OF the UI tablet and workbench!
  const xrOverlayLinePipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: overlayMod, entryPoint: 'vs_overlay', buffers: overlayVbLayout },
    fragment: { module: overlayMod, entryPoint: 'fs_overlay', targets: [{ format, blend: overlayBlend }] },
    primitive: { topology: 'line-list' }
  });
  const xrOverlayFacePipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: { module: overlayMod, entryPoint: 'vs_overlay', buffers: overlayVbLayout },
    fragment: { module: overlayMod, entryPoint: 'fs_overlay', targets: [{ format, blend: overlayBlend }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' }
  });
  const bgOverlayLine = device.createBindGroup({
    layout: overlayLinePipe.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: frameUniformBuf } }]
  });
  const bgOverlayFace = device.createBindGroup({
    layout: overlayFacePipe.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: frameUniformBuf } }]
  });
  const bgXrOverlayLine = device.createBindGroup({
    layout: xrOverlayLinePipe.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: frameUniformBuf } }]
  });
  const bgXrOverlayFace = device.createBindGroup({
    layout: xrOverlayFacePipe.getBindGroupLayout(0),
    entries: [{ binding: 0, resource: { buffer: frameUniformBuf } }]
  });
  let overlayLineBuf = null;
  let overlayLineCap = 0;
  let overlayFaceBuf = null;
  let overlayFaceCap = 0;
  let xrOverlayLineBuf = null;
  let xrOverlayLineCap = 0;
  let xrOverlayFaceBuf = null;
  let xrOverlayFaceCap = 0;

  // Zero-Copy GPU 3D EM Field Lines compute tracer (writes directly into overlayLinePipe-compatible vertex buffer!)
  const emFieldLinesMod = device.createShaderModule({ label: 'ulg-ws-em-field-lines-wgsl', code: WORKSHOP_EM_FIELD_LINES_COMPUTE_WGSL });
  const emFieldLinesPipe = device.createComputePipeline({
    layout: 'auto',
    compute: { module: emFieldLinesMod, entryPoint: 'em_trace_field_lines' }
  });
  const emFieldLineUniformBuf = device.createBuffer({
    label: 'ulg-ws-em-field-line-uniforms',
    size: 96,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const emFieldLineVertsBuf = device.createBuffer({
    label: 'ulg-ws-em-field-line-verts',
    size: EM_FL_MAX_STREAMS * EM_FL_VERTS_PER_STREAM * EM_FL_FLOATS_PER_VERT * 4,
    usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.VERTEX
  });
  const emFlSmoothMod = device.createShaderModule({ label: 'ulg-ws-em-fl-smooth-wgsl', code: WORKSHOP_EM_FL_SMOOTH_WGSL });
  const emFlSmoothPipe = device.createComputePipeline({
    layout: 'auto',
    compute: { module: emFlSmoothMod, entryPoint: 'em_fl_smooth_field' }
  });
  const emFlSmoothUniformBuf = device.createBuffer({
    label: 'ulg-ws-em-fl-smooth-uniforms',
    size: 16,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const emRibbonMod = device.createShaderModule({ label: 'ulg-ws-em-ribbon-wgsl', code: WORKSHOP_EM_RIBBON_WGSL });
  const emRibbonUniformBuf = device.createBuffer({
    label: 'ulg-ws-em-ribbon-uniforms',
    size: 16,
    usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST
  });
  const emFieldLineRibbonPipe = device.createRenderPipeline({
    layout: 'auto',
    vertex: {
      module: emRibbonMod,
      entryPoint: 'vs_em_ribbon',
      buffers: [{
        arrayStride: 56,
        stepMode: 'instance',
        attributes: [
          { shaderLocation: 0, offset: 0, format: 'float32x3' },
          { shaderLocation: 1, offset: 12, format: 'float32x4' },
          { shaderLocation: 2, offset: 28, format: 'float32x3' },
          { shaderLocation: 3, offset: 40, format: 'float32x4' }
        ]
      }]
    },
    fragment: { module: emRibbonMod, entryPoint: 'fs_em_ribbon', targets: [{ format, blend: overlayBlend }] },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: 'depth24plus', depthWriteEnabled: false, depthCompare: 'less-equal' }
  });
  const bgEmRibbon = device.createBindGroup({
    layout: emFieldLineRibbonPipe.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: frameUniformBuf } },
      { binding: 1, resource: { buffer: emRibbonUniformBuf } }
    ]
  });
  let emFlSmoothBuf = null;
  let emFlSmoothCap = 0;
  let cachedEmFlSmoothSrcBuf = null;
  let cachedEmFlSmoothBg = null;
  let lastEmSmoothSrcBuf = null;
  let lastEmSmoothStepCount = -1;
  let lastEmSmoothLevels = -1;
  let lastEmSmoothEnabled = false;
  let smoothedEmFlBounds = null;
  let cachedEmFlSrcBuf = null;
  let cachedEmFlTreeBuf = null;
  let cachedEmFlBg = null;
  let lastEmFieldLineBounds = null;
  let lastBlackbodyLightCount = 0;

  function uploadOverlayBuf(slot, data) {
    if (!data || data.byteLength === 0) return null;
    const needed = Math.max(256, Math.ceil(data.byteLength / 256) * 256);
    if (slot === 'wings-line') {
      if (!overlayLineBuf || overlayLineCap < needed) {
        try { overlayLineBuf?.destroy(); } catch {}
        overlayLineCap = needed * 2;
        overlayLineBuf = device.createBuffer({
          label: 'ulg-ws-overlay-lines',
          size: overlayLineCap,
          usage: GPU_BUFFER_USAGE.VERTEX | GPU_BUFFER_USAGE.COPY_DST
        });
      }
      device.queue.writeBuffer(overlayLineBuf, 0, data);
      return overlayLineBuf;
    }
    if (slot === 'wings-face') {
      if (!overlayFaceBuf || overlayFaceCap < needed) {
        try { overlayFaceBuf?.destroy(); } catch {}
        overlayFaceCap = needed * 2;
        overlayFaceBuf = device.createBuffer({
          label: 'ulg-ws-overlay-faces',
          size: overlayFaceCap,
          usage: GPU_BUFFER_USAGE.VERTEX | GPU_BUFFER_USAGE.COPY_DST
        });
      }
      device.queue.writeBuffer(overlayFaceBuf, 0, data);
      return overlayFaceBuf;
    }
    if (slot === 'xr-line') {
      if (!xrOverlayLineBuf || xrOverlayLineCap < needed) {
        try { xrOverlayLineBuf?.destroy(); } catch {}
        xrOverlayLineCap = needed * 2;
        xrOverlayLineBuf = device.createBuffer({
          label: 'ulg-ws-xr-overlay-lines',
          size: xrOverlayLineCap,
          usage: GPU_BUFFER_USAGE.VERTEX | GPU_BUFFER_USAGE.COPY_DST
        });
      }
      device.queue.writeBuffer(xrOverlayLineBuf, 0, data);
      return xrOverlayLineBuf;
    }
    if (!xrOverlayFaceBuf || xrOverlayFaceCap < needed) {
      try { xrOverlayFaceBuf?.destroy(); } catch {}
      xrOverlayFaceCap = needed * 2;
      xrOverlayFaceBuf = device.createBuffer({
        label: 'ulg-ws-xr-overlay-faces',
        size: xrOverlayFaceCap,
        usage: GPU_BUFFER_USAGE.VERTEX | GPU_BUFFER_USAGE.COPY_DST
      });
    }
    device.queue.writeBuffer(xrOverlayFaceBuf, 0, data);
    return xrOverlayFaceBuf;
  }

  let depthTex = null;
  let depthW = 0;
  let depthH = 0;
  let xrEyeColorTex = null;
  let xrEyeColorW = 0;
  let xrEyeColorH = 0;
  let xrBlitBg = null;
  const xrBlitSampler = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  const xrBlitMod = device.createShaderModule({
    label: 'ulg-ws-xr-blit-wgsl',
    code: /* wgsl */ `
      struct BlitU { is_srgb: f32, pad0: f32, pad1: f32, pad2: f32 };
      @group(0) @binding(0) var src_tex: texture_2d<f32>;
      @group(0) @binding(1) var src_samp: sampler;
      @group(0) @binding(2) var<uniform> u: BlitU;
      struct VsOut { @builtin(position) pos: vec4<f32>, @location(0) uv: vec2<f32> };
      @vertex fn vs_main(@builtin(vertex_index) vid: u32) -> VsOut {
        var pts = array<vec2<f32>, 3>(vec2<f32>(-1.0, -1.0), vec2<f32>(3.0, -1.0), vec2<f32>(-1.0, 3.0));
        var o: VsOut;
        o.pos = vec4<f32>(pts[vid], 0.0, 1.0);
        o.uv = vec2<f32>(pts[vid].x * 0.5 + 0.5, 0.5 - pts[vid].y * 0.5);
        return o;
      }
      @fragment fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
        let c = textureSample(src_tex, src_samp, in.uv);
        if (u.is_srgb > 0.5) {
          // Offscreen Workshop render target already encoded gamma (~pow(1/2.2)); decode back to linear for hardware-sRGB XR swapchain!
          return vec4<f32>(pow(max(c.rgb, vec3<f32>(0.0)), vec3<f32>(2.2)), c.a);
        }
        return c;
      }
    `
  });
  const xrBlitBgl = device.createBindGroupLayout({
    label: 'ulg-ws-xr-blit-bgl',
    entries: [
      { binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: 'float' } },
      { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: 'filtering' } },
      { binding: 2, visibility: GPUShaderStage.FRAGMENT, buffer: { type: 'uniform' } }
    ]
  });
  const xrBlitPl = device.createPipelineLayout({ bindGroupLayouts: [xrBlitBgl] });
  const xrBlitUniformBuf = device.createBuffer({ size: 16, usage: GPU_BUFFER_USAGE.UNIFORM | GPU_BUFFER_USAGE.COPY_DST });
  const xrBlitPipeByFormat = new Map();
  const spatialPanelRenderer = createWebGpuSpatialUiPanelRenderer(device, {
    colorFormat: format,
    depthFormat: null,
    reversedZ: false,
    linearOutput: false
  });
  function getXrBlitPipe(targetFmt) {
    const fmt = targetFmt || format;
    let pipe = xrBlitPipeByFormat.get(fmt);
    if (!pipe) {
      pipe = device.createRenderPipeline({
        label: `ulg-ws-xr-blit-${fmt}`,
        layout: xrBlitPl,
        vertex: { module: xrBlitMod, entryPoint: 'vs_main' },
        fragment: { module: xrBlitMod, entryPoint: 'fs_main', targets: [{ format: fmt }] },
        primitive: { topology: 'triangle-list' }
      });
      xrBlitPipeByFormat.set(fmt, pipe);
    }
    return pipe;
  }
  function ensureXrEyeColor(w, h) {
    if (xrEyeColorTex && xrEyeColorW === w && xrEyeColorH === h) return xrEyeColorTex;
    try { xrEyeColorTex?.destroy(); } catch {}
    xrEyeColorW = Math.max(1, w);
    xrEyeColorH = Math.max(1, h);
    xrEyeColorTex = device.createTexture({
      label: 'ulg-ws-xr-eye-color',
      size: [xrEyeColorW, xrEyeColorH],
      format,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    });
    xrBlitBg = device.createBindGroup({
      layout: xrBlitBgl,
      entries: [
        { binding: 0, resource: xrEyeColorTex.createView() },
        { binding: 1, resource: xrBlitSampler },
        { binding: 2, resource: { buffer: xrBlitUniformBuf } }
      ]
    });
    return xrEyeColorTex;
  }
  let disposed = false;
  let cachedSolidKey = null;
  let cachedSolidBg = null;
  let cachedVolKey = null;
  let cachedVolBg = null;
  let cachedMpmKey = null;
  let cachedMpmSolidBg = null;
  let cachedMpmDropBg = null;
  let cachedMeltIsoBg = null;
  let inVolumeRenderer = null;

  function ensureDepth(w, h) {
    if (depthTex && depthW === w && depthH === h) return depthTex;
    try { depthTex?.destroy(); } catch {}
    depthW = Math.max(1, w);
    depthH = Math.max(1, h);
    depthTex = device.createTexture({
      size: [depthW, depthH],
      format: 'depth24plus',
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
    });
    cachedVolBg = null;
    cachedVolKey = null;
    return depthTex;
  }

  function render({
    camera,
    compiled = null,
    session = null,
    selectedSubIdx = -1,
    selectedSubIndices = null,
    gizmoPos = null,
    gizmoHoverAxis = -1,
    toolIndicator = null,
    trackedOverlay = null,
    overlayMode = 0,
    emSensor = null,
    emFieldLines = null,
    inVolumeScene = null,
    lightTheme = false,
    lightsOut = false,
    blackbodyLights = true,
    wingsOverlay = null,
    xrOverlay = null,
    xrPanel = null,
    xrEyeView = null
  }) {
    if (disposed) return;
    const isXr = Boolean(xrEyeView && xrEyeView.colorView);
    const vpRect = isXr && xrEyeView.viewport ? xrEyeView.viewport : null;
    const xrTargetFmt = isXr ? (xrEyeView.colorFormat || format) : format;
    // Render into a dedicated per-eye offscreen texture whenever XR uses a different color format
    // (e.g. Meta Quest rgba8unorm-srgb vs desktop bgra8unorm) OR a shifted side-by-side viewport!
    // This fixes fullscreen raymarch/volumetric UV offsets, prevents depth-buffer collisions across eyes,
    // and guarantees zero format validation errors on every WebXR headset!
    const useXrOffscreenBlit = Boolean(
      isXr && (
        xrTargetFmt !== format
        || (vpRect && (
          vpRect.x > 0
          || vpRect.y > 0
          || (xrEyeView.targetWidth && vpRect.width !== xrEyeView.targetWidth)
          || (xrEyeView.targetHeight && vpRect.height !== xrEyeView.targetHeight)
        ))
      )
    );
    const eyeW = isXr
      ? Math.max(1, Math.round(vpRect?.width || xrEyeView.targetWidth || canvas.width || 800))
      : Math.max(1, canvas.width || 800);
    const eyeH = isXr
      ? Math.max(1, Math.round(vpRect?.height || xrEyeView.targetHeight || canvas.height || 600))
      : Math.max(1, canvas.height || 600);
    const targetW = useXrOffscreenBlit ? eyeW : (isXr ? Math.max(1, xrEyeView.targetWidth || eyeW) : eyeW);
    const targetH = useXrOffscreenBlit ? eyeH : (isXr ? Math.max(1, xrEyeView.targetHeight || eyeH) : eyeH);
    const dTex = ensureDepth(targetW, targetH);
    const offColorTex = useXrOffscreenBlit ? ensureXrEyeColor(eyeW, eyeH) : null;
    const camMatrices = isXr && xrEyeView.vp && xrEyeView.invVp && xrEyeView.eye
      ? { eye: xrEyeView.eye, eyeSi: xrEyeView.eye, vp: xrEyeView.vp, invVp: xrEyeView.invVp, right: [1, 0, 0], up: [0, 1, 0], renderOrigin: [0, 0, 0], renderScale: 1.0, isFloatingOrigin: false }
      : buildCameraViewProj(camera, eyeW / eyeH);
    const { eye, vp, invVp, right, up, renderOrigin, renderScale, isFloatingOrigin } = camMatrices;
    const invRenderScale = 1.0 / renderScale;

    const activeCompiled = session?.compiled || compiled;
    const bodiesBuf = session ? session.bodiesBuf : buildBodiesBuf;
    const subsBuf = session ? session.subsBuf : buildSubsBuf;
    const matBuf = session ? session.matBuf : buildMatBuf;
    const activeScaleChart = session?.scaleChart || activeCompiled?.scaleChart || {
      chartOriginM: [0, 0, 0],
      chartScaleM: 1.0,
      isIdentityChart: true
    };
    const simOrigin = activeScaleChart.chartOriginM || [0, 0, 0];
    const simScale = activeScaleChart.chartScaleM || 1.0;

    // Determine whether Build mode should pack parts directly into floating-origin render-chart space
    // (required for 40-OOM assemblies, multi-scale scenes spanning > 12 dyadic levels, and gas-cloud previews!)
    const buildHydroParts = !session
      ? [
        ...(Array.isArray(compiled?.selfGravitatingHydroParts) ? compiled.selfGravitatingHydroParts : []),
        ...(Array.isArray(compiled?.icfHydroParts) ? compiled.icfHydroParts : [])
      ]
      : [];
    const useDirectRenderChartBuild = Boolean(
      !session && compiled && (!activeScaleChart.isIdentityChart || isFloatingOrigin || buildHydroParts.length > 0)
    );
    const skippedBuildSubSet = useDirectRenderChartBuild ? new Set() : null;
    const buildExtraSubs = [];

    if (!session && compiled) {
      const mBytes = Math.min(compiled.materialBank.packed.byteLength, 64 * WORKSHOP_MAT_ROW_BYTES);
      if (mBytes > 0) device.queue.writeBuffer(buildMatBuf, 0, compiled.materialBank.packed.buffer, compiled.materialBank.packed.byteOffset, mBytes);
      if (!useDirectRenderChartBuild) {
        const bBytes = Math.min(compiled.bodiesPacked.byteLength, MAX_WORKSHOP_BODIES * WORKSHOP_BODY_BYTES);
        const sBytes = Math.min(compiled.subsPacked.byteLength, MAX_WORKSHOP_SUB_PRIMS * WORKSHOP_SUB_BYTES);
        if (bBytes > 0) device.queue.writeBuffer(buildBodiesBuf, 0, compiled.bodiesPacked.buffer, compiled.bodiesPacked.byteOffset, bBytes);
        if (sBytes > 0) device.queue.writeBuffer(buildSubsBuf, 0, compiled.subsPacked.buffer, compiled.subsPacked.byteOffset, sBytes);
      } else {
        // Pack each rigid body & sub-prim (+ translucent Build-CAD preview of self-gravitating gas clouds!)
        // directly into render-chart space in f64 (handles simultaneous 1e-15 m + 1e25 m parts cleanly!)
        const bCount = Math.min(MAX_WORKSHOP_BODIES, compiled.bodyCount || 0);
        const sCount = Math.min(MAX_WORKSHOP_SUB_PRIMS, compiled.subCount || 0);
        const totalBCount = Math.min(MAX_WORKSHOP_BODIES, bCount + buildHydroParts.length);
        const totalSCount = Math.min(MAX_WORKSHOP_SUB_PRIMS, sCount + buildHydroParts.length);
        const bPack = new Float32Array(Math.max(1, totalBCount) * 32);
        const sPack = new Float32Array(Math.max(1, totalSCount) * 24);
        if (compiled.bodiesPacked.length > 0) bPack.set(compiled.bodiesPacked.subarray(0, bCount * 32), 0);
        if (compiled.subsPacked.length > 0) sPack.set(compiled.subsPacked.subarray(0, sCount * 24), 0);
        const asmParts = compiled.assembly?.parts || [];
        for (let bi = 0; bi < bCount; bi += 1) {
          const b = compiled.bodies[bi];
          const bo = bi * 32;
          const pSi = b.posSi || [
            simOrigin[0] + b.pos[0] * simScale,
            simOrigin[1] + b.pos[1] * simScale,
            simOrigin[2] + b.pos[2] * simScale
          ];
          const rx = (pSi[0] - renderOrigin[0]) * invRenderScale;
          const ry = (pSi[1] - renderOrigin[1]) * invRenderScale;
          const rz = (pSi[2] - renderOrigin[2]) * invRenderScale;
          const boundRender = (b.boundRSi || (b.boundR * simScale)) * invRenderScale;
          const distRender = Math.hypot(rx, ry, rz);
          const visibleAtScale = Number.isFinite(boundRender) && boundRender >= 1e-5 && boundRender <= 1e5 && distRender <= 1e5;
          if (!visibleAtScale) {
            bPack[bo + 25] = 0.0; // hide cleanly at this camera scale; reappears when zooming to its scale!
          } else {
            bPack[bo + 0] = rx;
            bPack[bo + 1] = ry;
            bPack[bo + 2] = rz;
            bPack[bo + 19] = boundRender;
            bPack[bo + 25] = 1.0;
          }
        }
        const simToRenderRatio = simScale * invRenderScale;
        for (let si = 0; si < sCount; si += 1) {
          const sub = compiled.subPrims[si];
          const so = si * 24;
          const b = compiled.bodies[sub.bodyIdx];
          if (!b || bPack[sub.bodyIdx * 32 + 25] < 0.5) {
            skippedBuildSubSet.add(si);
            continue;
          }
          const origPart = Number.isInteger(sub.origPartIndex) ? asmParts[sub.origPartIndex] : null;
          if (sub.outsideActiveChart && origPart) {
            sPack[so + 0] = 0;
            sPack[so + 1] = 0;
            sPack[so + 2] = 0;
            sPack[so + 8] = origPart.scale[0] * invRenderScale;
            sPack[so + 9] = origPart.scale[1] * invRenderScale;
            sPack[so + 10] = origPart.scale[2] * invRenderScale;
          } else {
            sPack[so + 0] = sub.localPos[0] * simToRenderRatio;
            sPack[so + 1] = sub.localPos[1] * simToRenderRatio;
            sPack[so + 2] = sub.localPos[2] * simToRenderRatio;
            sPack[so + 8] = sub.scale[0] * simToRenderRatio;
            sPack[so + 9] = sub.scale[1] * simToRenderRatio;
            sPack[so + 10] = sub.scale[2] * simToRenderRatio;
          }
        }
        // Append translucent Build-CAD previews of self-gravitating gas/nebula clouds!
        for (let hi = 0; hi < buildHydroParts.length && (bCount + hi) < MAX_WORKSHOP_BODIES && (sCount + hi) < MAX_WORKSHOP_SUB_PRIMS; hi += 1) {
          const gp = buildHydroParts[hi];
          const bi = bCount + hi;
          const si = sCount + hi;
          const bo = bi * 32;
          const so = si * 24;
          const rx = (gp.pos[0] - renderOrigin[0]) * invRenderScale;
          const ry = (gp.pos[1] - renderOrigin[1]) * invRenderScale;
          const rz = (gp.pos[2] - renderOrigin[2]) * invRenderScale;
          const boundRender = gp.boundRSi * invRenderScale;
          const distRender = Math.hypot(rx, ry, rz);
          const visible = Number.isFinite(boundRender) && boundRender >= 1e-5 && boundRender <= 1e5 && distRender <= 1e5;
          if (!visible) continue;
          const q = eulerDegToQuat(gp.rotDeg);
          bPack[bo + 0] = rx; bPack[bo + 1] = ry; bPack[bo + 2] = rz; bPack[bo + 3] = 1.0;
          bPack[bo + 4] = q[0]; bPack[bo + 5] = q[1]; bPack[bo + 6] = q[2]; bPack[bo + 7] = q[3];
          bPack[bo + 19] = boundRender;
          bPack[bo + 20] = si; bPack[bo + 21] = 1; bPack[bo + 22] = gp.matIdx; bPack[bo + 23] = 0;
          bPack[bo + 24] = gp.tempK; bPack[bo + 25] = 1.0; bPack[bo + 26] = 1.0; bPack[bo + 27] = 0;
          sPack[so + 0] = 0; sPack[so + 1] = 0; sPack[so + 2] = 0; sPack[so + 3] = gp.shapeId;
          sPack[so + 4] = 0; sPack[so + 5] = 0; sPack[so + 6] = 0; sPack[so + 7] = 1;
          sPack[so + 8] = gp.scale[0] * invRenderScale;
          sPack[so + 9] = gp.scale[1] * invRenderScale;
          sPack[so + 10] = gp.scale[2] * invRenderScale;
          sPack[so + 11] = gp.innerRadiusRatio || 0.68;
          sPack[so + 12] = bi; sPack[so + 13] = gp.matIdx; sPack[so + 14] = gp.teeth || 12; sPack[so + 15] = 0;
          sPack[so + 20] = gp.tempK; sPack[so + 21] = gp.tempK;
          buildExtraSubs.push({
            si,
            shapeId: gp.shapeId,
            teeth: gp.teeth || 12,
            customMesh: gp.customMesh || null,
            matIdx: gp.matIdx,
            forceTranslucent: true
          });
        }
        if (bPack.byteLength > 0) device.queue.writeBuffer(buildBodiesBuf, 0, bPack);
        if (sPack.byteLength > 0) device.queue.writeBuffer(buildSubsBuf, 0, sPack);
      }
    }

    // Partition sub-primitives into opaque vs translucent buckets keyed by exact mesh (including CustomMesh & Gear!)
    const opaqueGroups = new Map();
    const transGroups = new Map();
    const subCount = Math.min(MAX_WORKSHOP_SUB_PRIMS, activeCompiled?.subCount || 0);
    const matList = activeCompiled?.materialBank?.materials || [];

    const addSubToBucket = (si, sidRaw, teeth, customMeshArg, matIdx, forceTranslucent = false) => {
      const sid = Math.max(0, Math.min(8, Math.round(sidRaw || 0)));
      const mat = matList[matIdx];
      const isTrans = forceTranslucent || (mat?.transmission || 0) > 0.05;
      const map = isTrans ? transGroups : opaqueGroups;
      let meshKey;
      let customMesh = null;
      if (sid === 8 && customMeshArg) {
        meshKey = `cm:${si}`;
        customMesh = customMeshArg;
      } else if (sid === 6) {
        meshKey = `g:${Math.max(6, Math.min(24, Math.round(teeth || 12)))}`;
      } else {
        meshKey = `s:${Math.min(baseMeshes.length - 1, sid)}`;
      }
      let list = map.get(meshKey);
      if (!list) {
        list = { sid, teeth: teeth || 12, customMesh, indices: [] };
        map.set(meshKey, list);
      }
      list.indices.push(si);
    };

    for (let si = 0; si < subCount; si += 1) {
      if (skippedBuildSubSet && skippedBuildSubSet.has(si)) continue;
      const sub = activeCompiled.subPrims[si];
      addSubToBucket(si, sub.shapeId, sub.teeth, sub.customMesh, sub.matIdx, false);
    }
    for (const ex of buildExtraSubs) {
      addSubToBucket(ex.si, ex.shapeId, ex.teeth, ex.customMesh, ex.matIdx, ex.forceTranslucent);
    }

    // Compact opaque draws first, then translucent draws into one `drawOrderScratch`
    let writeOff = 0;
    const customMeshScaleFactor = useDirectRenderChartBuild ? (simScale * invRenderScale) : 1.0;
    const getScaledCustomMeshGpu = (cm) => {
      if (Math.abs(customMeshScaleFactor - 1.0) <= 1e-6) return getCustomMeshGpu(cm);
      return getCustomMeshGpu({
        ...cm,
        verts: cm.verts.map((v) => [v[0] * customMeshScaleFactor, v[1] * customMeshScaleFactor, v[2] * customMeshScaleFactor])
      });
    };
    const opaqueDraws = [];
    for (const grp of opaqueGroups.values()) {
      const first = writeOff;
      for (const si of grp.indices) drawOrderScratch[writeOff++] = si;
      const mesh = grp.customMesh
        ? getScaledCustomMeshGpu(grp.customMesh)
        : (grp.sid === 6 ? getGearMeshGpu(grp.teeth) : baseMeshes[Math.min(baseMeshes.length - 1, grp.sid)]);
      opaqueDraws.push({ mesh, first, count: grp.indices.length });
    }
    const transDraws = [];
    for (const grp of transGroups.values()) {
      const first = writeOff;
      for (const si of grp.indices) drawOrderScratch[writeOff++] = si;
      const mesh = grp.customMesh
        ? getScaledCustomMeshGpu(grp.customMesh)
        : (grp.sid === 6 ? getGearMeshGpu(grp.teeth) : baseMeshes[Math.min(baseMeshes.length - 1, grp.sid)]);
      transDraws.push({ mesh, first, count: grp.indices.length });
    }
    if (writeOff > 0) {
      device.queue.writeBuffer(drawListBuf, 0, drawOrderScratch.buffer, 0, writeOff * 4);
    }

    // Keep depth-tested Wings3D mesh overlays (wireframe/faces/edges/verts) separate from
    // post-scene XR UI overlays (controller shells + hit-clamped lasers) so the VR tablet
    // is never occluded behind gears/carts and lasers always render crisply IN FRONT OF the tablet!
    const rebaseOverlayData = (arr) => {
      if (!arr || !isFloatingOrigin || isXr) return arr;
      const out = new Float32Array(arr.length);
      for (let i = 0; i < arr.length; i += 7) {
        out[i + 0] = (arr[i + 0] - renderOrigin[0]) * invRenderScale;
        out[i + 1] = (arr[i + 1] - renderOrigin[1]) * invRenderScale;
        out[i + 2] = (arr[i + 2] - renderOrigin[2]) * invRenderScale;
        out[i + 3] = arr[i + 3];
        out[i + 4] = arr[i + 4];
        out[i + 5] = arr[i + 5];
        out[i + 6] = arr[i + 6];
      }
      return out;
    };
    const buildTrackedReticleLines = (ov) => {
      if (!ov || !Array.isArray(ov.pos) || ov.pos.length < 3 || isXr) return null;
      const cx = (ov.pos[0] - renderOrigin[0]) * invRenderScale;
      const cy = (ov.pos[1] - renderOrigin[1]) * invRenderScale;
      const cz = (ov.pos[2] - renderOrigin[2]) * invRenderScale;
      if (!Number.isFinite(cx) || !Number.isFinite(cy) || !Number.isFinite(cz)) return null;
      const distFromEye = Math.hypot(cx - eye[0], cy - eye[1], cz - eye[2]);
      const rObjRender = Math.max(0, Number(ov.radiusSi) || 0) * invRenderScale;
      const rRing = Math.max(rObjRender * 1.25, distFromEye * 0.044);
      if (!(rRing > 0) || !Number.isFinite(rRing)) return null;
      const segs = 28;
      const out = new Float32Array((segs + 4) * 2 * 7);
      const colR = lightTheme ? 0.05 : 0.24;
      const colG = lightTheme ? 0.44 : 0.88;
      const colB = lightTheme ? 0.56 : 0.98;
      const colA = lightTheme ? 0.92 : 0.88;
      let o = 0;
      const pushSeg = (ax, ay, az, bx, by, bz) => {
        out[o++] = ax; out[o++] = ay; out[o++] = az; out[o++] = colR; out[o++] = colG; out[o++] = colB; out[o++] = colA;
        out[o++] = bx; out[o++] = by; out[o++] = bz; out[o++] = colR; out[o++] = colG; out[o++] = colB; out[o++] = colA;
      };
      for (let i = 0; i < segs; i += 1) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const c0 = Math.cos(a0) * rRing;
        const s0 = Math.sin(a0) * rRing;
        const c1 = Math.cos(a1) * rRing;
        const s1 = Math.sin(a1) * rRing;
        pushSeg(
          cx + right[0] * c0 + up[0] * s0, cy + right[1] * c0 + up[1] * s0, cz + right[2] * c0 + up[2] * s0,
          cx + right[0] * c1 + up[0] * s1, cy + right[1] * c1 + up[1] * s1, cz + right[2] * c1 + up[2] * s1
        );
      }
      const rTickIn = rRing * 1.08;
      const rTickOut = rRing * 1.38;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        pushSeg(
          cx + (right[0] * dx + up[0] * dy) * rTickIn, cy + (right[1] * dx + up[1] * dy) * rTickIn, cz + (right[2] * dx + up[2] * dy) * rTickIn,
          cx + (right[0] * dx + up[0] * dy) * rTickOut, cy + (right[1] * dx + up[1] * dy) * rTickOut, cz + (right[2] * dx + up[2] * dy) * rTickOut
        );
      }
      return out;
    };
    const wLinesBase = rebaseOverlayData(wingsOverlay?.lines || null);
    const trackLines = session ? buildTrackedReticleLines(trackedOverlay) : null;
    let wLines = wLinesBase;
    if (trackLines && trackLines.length > 0) {
      if (wLinesBase && wLinesBase.length > 0) {
        wLines = new Float32Array(wLinesBase.length + trackLines.length);
        wLines.set(wLinesBase, 0);
        wLines.set(trackLines, wLinesBase.length);
      } else {
        wLines = trackLines;
      }
    }
    const wTris = rebaseOverlayData(wingsOverlay?.tris || null);
    const xLines = xrOverlay?.lines || null;
    const xTris = xrOverlay?.tris || null;
    const ovLineGpu = uploadOverlayBuf('wings-line', wLines);
    const ovFaceGpu = uploadOverlayBuf('wings-face', wTris);
    const ovLineVertCount = wLines ? (wLines.length / 7) : 0;
    const ovFaceVertCount = wTris ? (wTris.length / 7) : 0;
    const xrOvLineGpu = uploadOverlayBuf('xr-line', xLines);
    const xrOvFaceGpu = uploadOverlayBuf('xr-face', xTris);
    const xrOvLineVertCount = xLines ? (xLines.length / 7) : 0;
    const xrOvFaceVertCount = xTris ? (xTris.length / 7) : 0;

    // Build 384-bit multi-part selection mask (12 x u32 = 3 x vec4<u32>)
    const selMaskWords = new Uint32Array(12);
    if (selectedSubIdx >= 0 && selectedSubIdx < MAX_WORKSHOP_SUB_PRIMS) {
      selMaskWords[selectedSubIdx >> 5] |= (1 << (selectedSubIdx & 31)) >>> 0;
    }
    if (selectedSubIndices) {
      for (const idx of selectedSubIndices) {
        const si = idx | 0;
        if (si >= 0 && si < MAX_WORKSHOP_SUB_PRIMS) {
          selMaskWords[si >> 5] |= (1 << (si & 31)) >>> 0;
        }
      }
    }

    // Scale-adaptive gizmo & reticle size + adaptive SI decade floor grid!
    const camDistSi = Math.max(1e-16, Number.isFinite(camera?.distance) ? camera.distance : 2.65);
    const camDistRender = camDistSi * invRenderScale;
    const gizmoScaleRender = isXr ? 1.0 : (camDistRender * 0.36);

    // Smooth continuous base-10 SI decade floor spacing (exact 0.2 m / 1.0 m at default lab zoom)
    const floorMajorSi = Math.pow(10, Math.floor(Math.log10(Math.max(1e-16, camDistSi * 0.45))));
    const floorMinorSi = floorMajorSi * 0.2;
    const floorYRender = (0.0 - renderOrigin[1]) * invRenderScale;
    const floorMinorRender = floorMinorSi * invRenderScale;
    const floorMajorRender = floorMajorSi * invRenderScale;
    const floorExtentRender = isFloatingOrigin ? Math.max(60.0, camDistRender * 90.0) : 2600.0;
    const modPos = (v, m) => ((v % m) + m) % m;
    const phaseMajX = isFloatingOrigin ? (modPos(renderOrigin[0], floorMajorSi) * invRenderScale) : 0.0;
    const phaseMajZ = isFloatingOrigin ? (modPos(renderOrigin[2], floorMajorSi) * invRenderScale) : 0.0;
    const worldOriginXRender = isFloatingOrigin ? Math.max(-1e7, Math.min(1e7, -renderOrigin[0] * invRenderScale)) : 0.0;
    const worldOriginZRender = isFloatingOrigin ? Math.max(-1e7, Math.min(1e7, -renderOrigin[2] * invRenderScale)) : 0.0;

    // Sim-chart -> render-chart transform (`(0,0,0,1)` at L=0 or when Build mode pre-rebased into render-chart!)
    const simXform = useDirectRenderChartBuild
      ? [0.0, 0.0, 0.0, 1.0]
      : [
        (simOrigin[0] - renderOrigin[0]) * invRenderScale,
        (simOrigin[1] - renderOrigin[1]) * invRenderScale,
        (simOrigin[2] - renderOrigin[2]) * invRenderScale,
        simScale * invRenderScale
      ];

    // Pack FrameUniforms (640 B = 160 words, incl. up to 8 live Planck blackbody spectral point lights)
    const emVec = packEmSensorUniformVec4(emSensor);
    const emSensorActive = emVec[2] > 0.5;
    const g = session?.world?.grid || { nx: 24, ny: 18, nz: 24, cellCount: 10368, domainMinM: [-1.5, 0, -1.5], domainMaxM: [2.5, 2.0, 1.5] };
    const bbCandidates = [];
    if (blackbodyLights && activeCompiled) {
      const minLightT = emSensorActive ? 330.0 : 760.0;
      const telNowBb = session?.getTelemetry?.() || null;
      const telBodiesBb = Array.isArray(telNowBb?.bodies) ? telNowBb.bodies : null;
      const bodyListBb = Array.isArray(activeCompiled.bodies) ? activeCompiled.bodies : [];
      const subListBb = Array.isArray(activeCompiled.subPrims) ? activeCompiled.subPrims : [];
      const matListBb = activeCompiled.materialBank?.materials || [];
      for (let si = 0; si < Math.min(MAX_WORKSHOP_SUB_PRIMS, subListBb.length); si += 1) {
        const sub = subListBb[si];
        if (!sub || sub.outsideActiveChart) continue;
        const bDesc = bodyListBb[sub.bodyIdx];
        if (!bDesc || bDesc.outsideActiveChart) continue;
        const mat = matListBb[sub.matIdx];
        const trans = Math.max(0.0, Math.min(1.0, Number(mat?.transmission) || 0.0));
        const eps = Math.pow(Math.max(0.0, 1.0 - trans), 3.0);
        if (eps <= 1.0e-4) continue;
        const st = telBodiesBb ? telBodiesBb[sub.bodyIdx] : null;
        if (telBodiesBb && (!st || (Number.isFinite(st.intactFrac) && st.intactFrac < 0.05))) continue;
        const tempK = st && Number.isFinite(st.tempK)
          ? st.tempK
          : (Number.isFinite(sub.tempK) ? sub.tempK : (Number.isFinite(bDesc.tempK) ? bDesc.tempK : 300.0));
        if (!(tempK > minLightT)) continue;
        const lp = sub.localPos || [0, 0, 0];
        const qBody = st?.quat || bDesc.quat || [0, 0, 0, 1];
        const rotOff = quatRotateVec(qBody, [lp[0] * simScale, lp[1] * simScale, lp[2] * simScale]);
        const bPosSi = st?.pos || bDesc.posSi || [
          simOrigin[0] + (bDesc.pos?.[0] || 0) * simScale,
          simOrigin[1] + (bDesc.pos?.[1] || 0) * simScale,
          simOrigin[2] + (bDesc.pos?.[2] || 0) * simScale
        ];
        const pxSi = bPosSi[0] + rotOff[0];
        const pySi = bPosSi[1] + rotOff[1];
        const pzSi = bPosSi[2] + rotOff[2];
        const scSi = Array.isArray(sub.scaleSi)
          ? sub.scaleSi
          : [(sub.scale?.[0] || 0.05) * simScale, (sub.scale?.[1] || 0.05) * simScale, (sub.scale?.[2] || 0.05) * simScale];
        const rSi = Math.max(1.0e-6, (Math.abs(scSi[0]) + Math.abs(scSi[1]) + Math.abs(scSi[2])) / 3.0);
        const tRank = Math.min(tempK, 25000.0);
        const tRank2 = tRank * tRank;
        const score = eps * rSi * rSi * tRank2 * tRank2;
        bbCandidates.push({
          rx: (pxSi - renderOrigin[0]) * invRenderScale,
          ry: (pySi - renderOrigin[1]) * invRenderScale,
          rz: (pzSi - renderOrigin[2]) * invRenderScale,
          rRender: Math.max(1.0e-5, rSi * invRenderScale),
          rSi,
          tempK,
          eps,
          sourceSubIdx: si,
          score
        });
      }
      if (session && telNowBb && Number(telNowBb.fvmPeakTempK) > 1200.0) {
        const emB = session.emFieldBounds;
        const fbCx = (emB && emB.valid)
          ? 0.5 * (emB.minM[0] + emB.maxM[0])
          : 0.5 * (g.domainMinM[0] + g.domainMaxM[0]);
        const fbCy = (emB && emB.valid)
          ? 0.5 * (emB.minM[1] + emB.maxM[1])
          : 0.5 * (g.domainMinM[1] + g.domainMaxM[1]);
        const fbCz = (emB && emB.valid)
          ? 0.5 * (emB.minM[2] + emB.maxM[2])
          : 0.5 * (g.domainMinM[2] + g.domainMaxM[2]);
        const spanXSim = Math.max(0.5, g.domainMaxM[0] - g.domainMinM[0]);
        const rSi = Math.max(0.25, 0.12 * spanXSim) * simScale;
        const fbT = Math.min(40000.0, Number(telNowBb.fvmPeakTempK));
        const tRank = Math.min(fbT, 25000.0);
        const tRank2 = tRank * tRank;
        bbCandidates.push({
          rx: simXform[0] + fbCx * simXform[3],
          ry: simXform[1] + fbCy * simXform[3],
          rz: simXform[2] + fbCz * simXform[3],
          rRender: Math.max(1.0e-5, rSi * invRenderScale),
          rSi,
          tempK: fbT,
          eps: 1.0,
          sourceSubIdx: -1,
          score: rSi * rSi * tRank2 * tRank2
        });
      }
      bbCandidates.sort((a, b) => b.score - a.score);
    }
    const bbCount = Math.min(MAX_BB_POINT_LIGHTS, bbCandidates.length);
    lastBlackbodyLightCount = bbCount;

    const ab = new ArrayBuffer(FRAME_UNIFORMS_BYTES);
    const f32 = new Float32Array(ab);
    const u32 = new Uint32Array(ab);
    f32.set(vp, 0);
    f32.set(invVp, 16);
    f32[32] = eye[0]; f32[33] = eye[1]; f32[34] = eye[2]; f32[35] = session?.simTimeS || 0;
    f32[36] = 0.58; f32[37] = 0.78; f32[38] = 0.42; f32[39] = lightsOut ? -1.0 : (lightTheme ? 1.0 : 0.0);
    u32[40] = g.nx >>> 0; u32[41] = g.ny >>> 0; u32[42] = g.nz >>> 0; u32[43] = g.cellCount >>> 0;
    f32[44] = g.domainMinM[0]; f32[45] = g.domainMinM[1]; f32[46] = g.domainMinM[2]; f32[47] = session ? overlayMode : 4;
    f32[48] = g.domainMaxM[0]; f32[49] = g.domainMaxM[1]; f32[50] = g.domainMaxM[2]; f32[51] = selectedSubIdx;
    f32[52] = gizmoPos ? ((gizmoPos[0] - renderOrigin[0]) * invRenderScale) : 0;
    f32[53] = gizmoPos ? ((gizmoPos[1] - renderOrigin[1]) * invRenderScale) : 0;
    f32[54] = gizmoPos ? ((gizmoPos[2] - renderOrigin[2]) * invRenderScale) : 0;
    f32[55] = gizmoPos ? gizmoScaleRender : 0.0;
    f32[56] = isXr ? Math.round(eye[0]) : (isFloatingOrigin ? 0 : (camera.target[0] || 0));
    f32[57] = isXr ? 0 : (isFloatingOrigin ? 0 : (camera.target[1] || 0));
    f32[58] = isXr ? Math.round(eye[2]) : (isFloatingOrigin ? 0 : (camera.target[2] || 0));
    f32[59] = Number.isInteger(gizmoHoverAxis) ? gizmoHoverAxis : -1;
    const showTool = Boolean(session && toolIndicator && toolIndicator.code > 0 && Array.isArray(toolIndicator.pos));
    f32[60] = showTool ? ((toolIndicator.pos[0] - renderOrigin[0]) * invRenderScale) : 0;
    f32[61] = showTool ? ((toolIndicator.pos[1] - renderOrigin[1]) * invRenderScale) : 0;
    f32[62] = showTool ? ((toolIndicator.pos[2] - renderOrigin[2]) * invRenderScale) : 0;
    f32[63] = showTool ? toolIndicator.code : 0;
    for (let wi = 0; wi < 12; wi += 1) u32[64 + wi] = selMaskWords[wi];
    f32[76] = simXform[0]; f32[77] = simXform[1]; f32[78] = simXform[2]; f32[79] = simXform[3];
    f32[80] = floorYRender; f32[81] = floorMinorRender; f32[82] = floorMajorRender; f32[83] = floorExtentRender;
    f32[84] = phaseMajX; f32[85] = phaseMajZ; f32[86] = worldOriginXRender; f32[87] = worldOriginZRender;
    f32[88] = emVec[0]; f32[89] = emVec[1]; f32[90] = emVec[2]; f32[91] = emVec[3];
    f32[92] = bbCount; f32[93] = blackbodyLights ? 1.0 : 0.0; f32[94] = 0.0; f32[95] = 0.0;
    for (let li = 0; li < bbCount; li += 1) {
      const c = bbCandidates[li];
      const po = 96 + li * 4;
      const so = 128 + li * 4;
      f32[po + 0] = c.rx; f32[po + 1] = c.ry; f32[po + 2] = c.rz; f32[po + 3] = c.rRender;
      f32[so + 0] = c.tempK; f32[so + 1] = c.eps; f32[so + 2] = c.rSi; f32[so + 3] = c.sourceSubIdx;
    }
    device.queue.writeBuffer(frameUniformBuf, 0, ab);

    if (!cachedSolidBg || cachedSolidKey?.b !== bodiesBuf || cachedSolidKey?.s !== subsBuf || cachedSolidKey?.m !== matBuf) {
      cachedSolidKey = { b: bodiesBuf, s: subsBuf, m: matBuf };
      cachedSolidBg = device.createBindGroup({
        layout: solidBgl,
        entries: [
          { binding: 0, resource: { buffer: frameUniformBuf } },
          { binding: 1, resource: { buffer: bodiesBuf } },
          { binding: 2, resource: { buffer: subsBuf } },
          { binding: 3, resource: { buffer: matBuf } },
          { binding: 4, resource: { buffer: drawListBuf } }
        ]
      });
    }

    const view = useXrOffscreenBlit
      ? offColorTex.createView()
      : (isXr ? xrEyeView.colorView : context.getCurrentTexture().createView());
    const dView = dTex.createView();
    const enc = device.createCommandEncoder({ label: isXr ? 'ulg-ws-xr-render' : 'ulg-ws-render' });
    const applyVpRect = (pass) => {
      if (!useXrOffscreenBlit && vpRect) {
        pass.setViewport(vpRect.x, vpRect.y, vpRect.width, vpRect.height, 0, 1);
        pass.setScissorRect(vpRect.x, vpRect.y, vpRect.width, vpRect.height);
      }
    };
    const colorLoadOp = (!useXrOffscreenBlit && isXr && xrEyeView.preserve) ? 'load' : 'clear';
    const transparentAr = Boolean(isXr && xrEyeView.transparentBg);

    // Render Pass 1: Backdrop + Translation-Invariant Metric Floor + Opaque PBR Solids (populates depth)
    const pass1 = enc.beginRenderPass({
      colorAttachments: [{
        view,
        loadOp: colorLoadOp,
        storeOp: 'store',
        clearValue: transparentAr
          ? { r: 0, g: 0, b: 0, a: 0 }
          : (lightsOut ? { r: 0, g: 0, b: 0, a: 1 } : (lightTheme ? { r: 0.92, g: 0.91, b: 0.88, a: 1 } : { r: 0.04, g: 0.05, b: 0.07, a: 1 }))
      }],
      depthStencilAttachment: {
        view: dView,
        depthClearValue: 1.0,
        depthLoadOp: colorLoadOp,
        depthStoreOp: 'store'
      }
    });
    applyVpRect(pass1);
    if (!transparentAr) {
      pass1.setPipeline(bgPipe);
      pass1.setBindGroup(0, bgBg);
      pass1.draw(3);
    }
    const envFloorEnabled = typeof session?.getEnvironment === 'function'
      ? (session.getEnvironment().floorEnabled !== false)
      : (activeCompiled?.environment?.floorEnabled !== false);
    const hideFloor = Boolean(
      !envFloorEnabled
      || (session && session.selfGravitatingHydro)
    );
    if (!hideFloor) {
      pass1.setPipeline(floorPipe);
      pass1.setBindGroup(0, bgFloor);
      pass1.draw(6);
    }

    if (opaqueDraws.length > 0) {
      pass1.setPipeline(solidOpaquePipe);
      pass1.setBindGroup(0, cachedSolidBg);
      for (const d of opaqueDraws) {
        pass1.setVertexBuffer(0, d.mesh.vb);
        pass1.setIndexBuffer(d.mesh.ib, d.mesh.indexFormat || 'uint16');
        pass1.drawIndexed(d.mesh.drawCount, d.count, 0, 0, d.first);
      }
    }

    // Canonical ULG MLS-MPM Deforming/Fracturing Solids + Depth-Writing 3D Molten Isosurface!
    const wld = session?.world;
    if (wld?.hasMpm && wld.mpmCapacity > 0) {
      const mru = new Float32Array(64);
      // Compose sim-chart -> render-chart transform into VP for MPM shaders when rendering off-lab scale!
      let mpmVp = vp;
      let mpmInvVp = invVp;
      let mpmEye = eye;
      if (Math.abs(simXform[3] - 1.0) > 1e-6 || Math.hypot(simXform[0], simXform[1], simXform[2]) > 1e-6) {
        const sx = simXform[0], sy = simXform[1], sz = simXform[2], sw = simXform[3];
        mpmVp = new Float32Array(16);
        for (let r = 0; r < 4; r += 1) {
          mpmVp[0 + r] = vp[0 + r] * sw;
          mpmVp[4 + r] = vp[4 + r] * sw;
          mpmVp[8 + r] = vp[8 + r] * sw;
          mpmVp[12 + r] = vp[0 + r] * sx + vp[4 + r] * sy + vp[8 + r] * sz + vp[12 + r];
        }
        mpmInvVp = invertMat4(mpmVp);
        const invSw = 1.0 / Math.max(1e-20, sw);
        mpmEye = [(eye[0] - sx) * invSw, (eye[1] - sy) * invSw, (eye[2] - sz) * invSw];
      }
      mru.set(mpmVp, 0);
      mru.set(mpmInvVp, 16);
      mru[32] = mpmEye[0]; mru[33] = mpmEye[1]; mru[34] = mpmEye[2]; mru[35] = 0;
      mru[36] = 0; mru[37] = 0; mru[38] = 0; mru[39] = lightsOut ? 0.0 : 1.0; // cutaway disabled, li=1.0 (0 in darkroom)
      const envZen = lightsOut ? [0.0, 0.0, 0.0] : (lightTheme ? [0.34, 0.44, 0.58] : [0.16, 0.24, 0.36]);
      const envHor = lightsOut ? [0.0, 0.0, 0.0] : (lightTheme ? [0.46, 0.48, 0.48] : [0.08, 0.11, 0.16]);
      const envGnd = lightsOut ? [0.0, 0.0, 0.0] : (lightTheme ? [0.16, 0.16, 0.15] : [0.04, 0.05, 0.06]);
      mru[40] = envZen[0]; mru[41] = envZen[1]; mru[42] = envZen[2]; mru[43] = 0;
      mru[44] = envHor[0]; mru[45] = envHor[1]; mru[46] = envHor[2]; mru[47] = 0;
      mru[48] = envGnd[0]; mru[49] = envGnd[1]; mru[50] = envGnd[2]; mru[51] = 0;
      mru[56] = emVec[0]; mru[57] = emVec[1]; mru[58] = emVec[2]; mru[59] = emVec[3];
      device.queue.writeBuffer(mpmRenderUniformBuf, 0, mru);

      const mg = wld.mpmMeltGrid;
      const mgAb = new ArrayBuffer(64);
      const mgU = new Uint32Array(mgAb, 0, 4);
      const mgF = new Float32Array(mgAb, 16, 12);
      mgU[0] = mg.nx; mgU[1] = mg.ny; mgU[2] = mg.nz; mgU[3] = mg.voxelCount;
      mgF[0] = mg.domainMinM[0]; mgF[1] = mg.domainMinM[1]; mgF[2] = mg.domainMinM[2]; mgF[3] = 0.52;
      mgF[4] = mg.domainMaxM[0]; mgF[5] = mg.domainMaxM[1]; mgF[6] = mg.domainMaxM[2]; mgF[7] = 0.0;
      mgF[8] = mg.dx; mgF[9] = mg.dy; mgF[10] = mg.dz; mgF[11] = 0.0;
      device.queue.writeBuffer(meltGridUniformBuf, 0, mgAb);

      if (cachedMpmKey !== wld) {
        cachedMpmKey = wld;
        cachedMpmSolidBg = device.createBindGroup({
          layout: mpmSolidPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: mpmRenderUniformBuf } },
            { binding: 1, resource: { buffer: wld.materialBuf } },
            { binding: 2, resource: { buffer: wld.mpmParticlesBuf } },
            { binding: 3, resource: { buffer: wld.mpmMetaBuf } },
            { binding: 4, resource: { buffer: wld.mpmGeomBuf } }
          ]
        });
        cachedMpmDropBg = device.createBindGroup({
          layout: mpmMeltDropPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: mpmRenderUniformBuf } },
            { binding: 1, resource: { buffer: wld.materialBuf } },
            { binding: 2, resource: { buffer: wld.mpmParticlesBuf } },
            { binding: 3, resource: { buffer: wld.mpmMetaBuf } },
            { binding: 4, resource: { buffer: wld.mpmGeomBuf } }
          ]
        });
        cachedMeltIsoBg = device.createBindGroup({
          layout: meltIsoPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: mpmRenderUniformBuf } },
            { binding: 1, resource: { buffer: meltGridUniformBuf } },
            { binding: 2, resource: { buffer: wld.materialBuf } },
            { binding: 3, resource: { buffer: wld.mpmMeltFieldBuf } }
          ]
        });
      }

      pass1.setPipeline(mpmSolidPipe);
      pass1.setBindGroup(0, cachedMpmSolidBg);
      pass1.setVertexBuffer(0, baseMeshes[0].vb);
      pass1.setIndexBuffer(baseMeshes[0].ib, 'uint16');
      pass1.drawIndexed(baseMeshes[0].drawCount, wld.mpmCapacity, 0, 0, 0);

      pass1.setPipeline(mpmMeltDropPipe);
      pass1.setBindGroup(0, cachedMpmDropBg);
      pass1.setVertexBuffer(0, baseMeshes[0].vb);
      pass1.setIndexBuffer(baseMeshes[0].ib, 'uint16');
      pass1.drawIndexed(baseMeshes[0].drawCount, wld.mpmCapacity, 0, 0, 0);

      pass1.setPipeline(meltIsoPipe);
      pass1.setBindGroup(0, cachedMeltIsoBg);
      pass1.draw(3);
    }
    pass1.end();

    // Render Pass 2: Depth-Occluded 3D Multi-Level Schroeder Tree Volumetric Multiphysics Overlay (Simulate Mode)
    const hasActiveLabVolume = Boolean(session && overlayMode < 4 && (session.compiled?.bodyCount > 0 || session.compiled?.continuumParts?.length > 0));
    if (hasActiveLabVolume) {
      const treeMetaBuf = session.schroederTreeMetaBuf || fallbackTreeMetaBuf;
      if (!session.schroederTreeMetaBuf) {
        const fb = new ArrayBuffer(SCHROEDER_TREE_META_BYTES);
        const fbU = new Uint32Array(fb);
        const fbF = new Float32Array(fb);
        fbU[0] = g.nx >>> 0; fbU[1] = g.ny >>> 0; fbU[2] = g.nz >>> 0; fbU[3] = g.cellCount >>> 0;
        fbU[4] = 1; fbU[5] = 0; fbU[6] = 0; fbU[7] = (session?.world?.eosMode || 0) >>> 0;
        fbF[8] = 101325.0; fbF[9] = 300.0; fbF[10] = 1.177; fbF[11] = 717.5;
        const spX = Math.max(1e-4, g.domainMaxM[0] - g.domainMinM[0]);
        const spY = Math.max(1e-4, g.domainMaxM[1] - g.domainMinM[1]);
        const spZ = Math.max(1e-4, g.domainMaxM[2] - g.domainMinM[2]);
        fbF[12] = g.domainMinM[0]; fbF[13] = g.domainMinM[1]; fbF[14] = g.domainMinM[2]; fbF[15] = 0;
        fbF[16] = g.domainMaxM[0]; fbF[17] = g.domainMaxM[1]; fbF[18] = g.domainMaxM[2]; fbF[19] = Math.min(spX / g.nx, spY / g.ny, spZ / g.nz);
        fbF[20] = 1 / spX; fbF[21] = 1 / spY; fbF[22] = 1 / spZ; fbF[23] = 0;
        fbF[24] = spX / g.nx; fbF[25] = spY / g.ny; fbF[26] = spZ / g.nz; fbF[27] = 0;
        fbF[28] = 1e9; fbF[29] = 1e9; fbF[30] = 1e9; fbF[31] = 0;
        fbF[32] = -1e9; fbF[33] = -1e9; fbF[34] = -1e9; fbF[35] = 0;
        device.queue.writeBuffer(fallbackTreeMetaBuf, 0, fb);
      }
      if (!cachedVolBg || cachedVolKey?.f !== session.fluidBuf || cachedVolKey?.e !== session.emBuf
        || cachedVolKey?.n !== session.neutronBuf || cachedVolKey?.d !== dTex || cachedVolKey?.t !== treeMetaBuf) {
        cachedVolKey = { f: session.fluidBuf, e: session.emBuf, n: session.neutronBuf, d: dTex, t: treeMetaBuf };
        cachedVolBg = device.createBindGroup({
          layout: volPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: frameUniformBuf } },
            { binding: 1, resource: { buffer: session.fluidBuf } },
            { binding: 2, resource: { buffer: session.emBuf } },
            { binding: 3, resource: { buffer: session.neutronBuf } },
            { binding: 4, resource: dView },
            { binding: 5, resource: { buffer: treeMetaBuf } }
          ]
        });
      }
      const pass2 = enc.beginRenderPass({
        colorAttachments: [{ view, loadOp: 'load', storeOp: 'store' }]
      });
      applyVpRect(pass2);
      pass2.setPipeline(volPipe);
      pass2.setBindGroup(0, cachedVolBg);
      pass2.draw(3);
      pass2.end();
    }

    // Render Pass 3: Translucent Dielectric Solids + Live Self-Gravitating Stellar Hydro + Live GPU Plasma Tracers + Solid 3D Axis Gizmo / Tool Reticle + Depth-Tested Wings3D Overlays
    const shObj = session?.selfGravitatingHydro || null;
    const shBuf = shObj ? shObj.getResidentBuffer() : null;
    const hasStellarHydro = Boolean(shObj && shBuf && shObj.count > 0);
    const icfObj = session?.icfHydro || null;
    const icfBuf = icfObj ? icfObj.getResidentBuffer() : null;
    const hasIcfHydro = Boolean(icfObj && icfBuf && icfObj.count > 0);
    const hasLiveTracers = Boolean(session && session.tracerCount > 0 && session.tracerBuf && overlayMode < 4);
    const hasWingsOverlays = ovLineVertCount > 0 || ovFaceVertCount > 0;
    const hasXrOverlays = xrOvLineVertCount > 0 || xrOvFaceVertCount > 0;
    const drawSpatialPanel = Boolean(xrPanel && spatialPanelRenderer.prepareDraw(xrPanel, vp, { reversedLogDepth: false, opacity: 0.96 }));

    // Zero-Copy GPU 3D EM Field Lines Compute Pass (when toggled ON in the EM component!)
    // Dynamically scales across ALL active Schroeder Field Tree (SS) levels (L0..L_k) & camera zoom!
    let emFieldLineVertCount = 0;
    if (Boolean(emFieldLines?.enabled) && session) {
      const flMode = emFieldLines.mode === 'b' || emFieldLines.mode === 'j' ? emFieldLines.mode : 'both';
      const doB = flMode === 'b' || flMode === 'both';
      const doJ = flMode === 'j' || flMode === 'both';
      const useIcfMhd = Boolean(hasIcfHydro && typeof icfObj.getHydroGridBuffer === 'function' && icfObj.getHydroGridBuffer());
      const flSrcBuf = useIcfMhd ? icfObj.getHydroGridBuffer() : (session.emBuf || null);
      const flTreeBuf = (!useIcfMhd && session.schroederTreeMetaBuf) ? session.schroederTreeMetaBuf : fallbackTreeMetaBuf;
      const useSsTree = Boolean(!useIcfMhd && session.schroederTreeMetaBuf);
      if (flSrcBuf && (doB || doJ)) {
        if (flSrcBuf !== lastEmSmoothSrcBuf) {
          smoothedEmFlBounds = null;
        }
        let nxFl = 1; let nyFl = 1; let nzFl = 1; let strideVec4 = 3;
        let bOff = 0; let jOff = 1;
        let domMinX = 0; let domMinY = 0; let domMinZ = 0;
        let spanX = 1; let spanY = 1; let spanZ = 1;
        let xfOx = 0; let xfOy = 0; let xfOz = 0; let xfScale = 1;
        const ssSum = useIcfMhd ? null : (session.schroederFieldTree?.getSummary?.() || null);
        if (useIcfMhd) {
          const icfCfg = icfObj.config;
          const gd = icfObj.gridDim || 32;
          const bh = icfObj.boxHalfSim || 1.65;
          nxFl = gd; nyFl = gd; nzFl = gd; strideVec4 = 4; bOff = 2; jOff = 3;
          domMinX = -bh; domMinY = -bh; domMinZ = -bh;
          spanX = 2.0 * bh; spanY = 2.0 * bh; spanZ = 2.0 * bh;
          const rM = Math.max(1e-9, icfCfg.radiusM || 1.2e-3);
          xfOx = (icfCfg.originM[0] - renderOrigin[0]) * invRenderScale;
          xfOy = (icfCfg.originM[1] - renderOrigin[1]) * invRenderScale;
          xfOz = (icfCfg.originM[2] - renderOrigin[2]) * invRenderScale;
          xfScale = rM * invRenderScale;
        } else {
          nxFl = Math.max(1, g.nx || 24);
          nyFl = Math.max(1, g.ny || 18);
          nzFl = Math.max(1, g.nz || 24);
          strideVec4 = 3; bOff = 0; jOff = 1;
          // Anchor seed volume strictly to the physical live EM field & Schroeder Field Tree
          // (zero camera/view confinement so panning or zooming never clips the field!)
          const outerMin = (ssSum && ssSum.activeLevelCount >= 2 && ssSum.outerDomainMinM) ? ssSum.outerDomainMinM : g.domainMinM;
          const outerMax = (ssSum && ssSum.activeLevelCount >= 2 && ssSum.outerDomainMaxM) ? ssSum.outerDomainMaxM : g.domainMaxM;
          const baseSpanX = Math.max(1e-4, g.domainMaxM[0] - g.domainMinM[0]);
          const baseSpanY = Math.max(1e-4, g.domainMaxM[1] - g.domainMinM[1]);
          const baseSpanZ = Math.max(1e-4, g.domainMaxM[2] - g.domainMinM[2]);
          const telNow = session.getTelemetry?.() || null;
          const emB = (session.emFieldBounds && session.emFieldBounds.valid)
            ? session.emFieldBounds
            : (telNow?.emFieldBoundsMinM && telNow?.emFieldBoundsMaxM
              ? { valid: true, minM: telNow.emFieldBoundsMinM, maxM: telNow.emFieldBoundsMaxM }
              : null);
          if (emB && emB.valid && emB.maxM[0] > emB.minM[0] && emB.maxM[1] > emB.minM[1] && emB.maxM[2] > emB.minM[2]) {
            const cx = 0.5 * (emB.minM[0] + emB.maxM[0]);
            const cy = 0.5 * (emB.minM[1] + emB.maxM[1]);
            const cz = 0.5 * (emB.minM[2] + emB.maxM[2]);
            const halfX = Math.max(0.25 * baseSpanX, 0.56 * (emB.maxM[0] - emB.minM[0]));
            const halfY = Math.max(0.25 * baseSpanY, 0.56 * (emB.maxM[1] - emB.minM[1]));
            const halfZ = Math.max(0.25 * baseSpanZ, 0.56 * (emB.maxM[2] - emB.minM[2]));
            const minX = Math.max(outerMin[0], cx - halfX);
            const maxX = Math.min(outerMax[0], cx + halfX);
            const minY = Math.max(outerMin[1], cy - halfY);
            const maxY = Math.min(outerMax[1], cy + halfY);
            const minZ = Math.max(outerMin[2], cz - halfZ);
            const maxZ = Math.min(outerMax[2], cz + halfZ);
            domMinX = minX; domMinY = minY; domMinZ = minZ;
            spanX = Math.max(1e-4, maxX - minX);
            spanY = Math.max(1e-4, maxY - minY);
            spanZ = Math.max(1e-4, maxZ - minZ);
          } else {
            domMinX = outerMin[0]; domMinY = outerMin[1]; domMinZ = outerMin[2];
            spanX = Math.max(1e-5, outerMax[0] - outerMin[0]);
            spanY = Math.max(1e-5, outerMax[1] - outerMin[1]);
            spanZ = Math.max(1e-5, outerMax[2] - outerMin[2]);
          }
          // Hysteresis lock keeps all 528 seeds stationary against +/-1-voxel edge jitter.
          const rawMin = [domMinX, domMinY, domMinZ];
          const rawMax = [domMinX + spanX, domMinY + spanY, domMinZ + spanZ];
          if (!smoothedEmFlBounds) {
            smoothedEmFlBounds = { min: rawMin, max: rawMax };
          } else {
            const rawMaxSpan = Math.max(spanX, spanY, spanZ);
            const curMaxSpan = Math.max(
              smoothedEmFlBounds.max[0] - smoothedEmFlBounds.min[0],
              smoothedEmFlBounds.max[1] - smoothedEmFlBounds.min[1],
              smoothedEmFlBounds.max[2] - smoothedEmFlBounds.min[2]
            );
            let expanded = false;
            const nextMin = [...smoothedEmFlBounds.min];
            const nextMax = [...smoothedEmFlBounds.max];
            for (let k = 0; k < 3; k += 1) {
              const pad = Math.max(1e-4, (rawMax[k] - rawMin[k]) * 0.08);
              if (rawMin[k] < smoothedEmFlBounds.min[k] - 1e-4) {
                nextMin[k] = Math.max(outerMin[k], rawMin[k] - pad);
                expanded = true;
              }
              if (rawMax[k] > smoothedEmFlBounds.max[k] + 1e-4) {
                nextMax[k] = Math.min(outerMax[k], rawMax[k] + pad);
                expanded = true;
              }
            }
            if (expanded) {
              smoothedEmFlBounds = { min: nextMin, max: nextMax };
            } else if (rawMaxSpan < curMaxSpan * 0.65) {
              for (let k = 0; k < 3; k += 1) {
                smoothedEmFlBounds.min[k] += (rawMin[k] - smoothedEmFlBounds.min[k]) * 0.15;
                smoothedEmFlBounds.max[k] += (rawMax[k] - smoothedEmFlBounds.max[k]) * 0.15;
              }
            }
          }
          domMinX = smoothedEmFlBounds.min[0];
          domMinY = smoothedEmFlBounds.min[1];
          domMinZ = smoothedEmFlBounds.min[2];
          spanX = Math.max(1e-4, smoothedEmFlBounds.max[0] - domMinX);
          spanY = Math.max(1e-4, smoothedEmFlBounds.max[1] - domMinY);
          spanZ = Math.max(1e-4, smoothedEmFlBounds.max[2] - domMinZ);
          xfOx = (simOrigin[0] - renderOrigin[0]) * invRenderScale;
          xfOy = (simOrigin[1] - renderOrigin[1]) * invRenderScale;
          xfOz = (simOrigin[2] - renderOrigin[2]) * invRenderScale;
          xfScale = simScale * invRenderScale;
        }
        const minSpan = Math.min(spanX, spanY, spanZ);
        const maxSpan = Math.max(spanX, spanY, spanZ);
        const stepLen = maxSpan * 0.036;
        const arrowLen = minSpan * 0.028;
        lastEmFieldLineBounds = {
          valid: true,
          minM: [domMinX, domMinY, domMinZ],
          maxM: [domMinX + spanX, domMinY + spanY, domMinZ + spanZ],
          spanM: [spanX, spanY, spanZ]
        };

        // Temporal EMA display filter damps single-voxel EM field snaps without altering physics buffers.
        const maxStorageBytes = device.limits?.maxStorageBufferBindingSize || flSrcBuf.size;
        const safeSmoothBytes = Math.max(16, Math.min(flSrcBuf.size, maxStorageBytes) & ~15);
        const countVec4 = safeSmoothBytes >>> 4;
        let smoothResized = false;
        if (!emFlSmoothBuf || emFlSmoothCap < safeSmoothBytes) {
          try { emFlSmoothBuf?.destroy(); } catch {}
          emFlSmoothCap = Math.min(Math.max(safeSmoothBytes, 64), maxStorageBytes) & ~15;
          emFlSmoothBuf = device.createBuffer({
            label: 'ulg-ws-em-fl-smooth-disp',
            size: Math.max(16, emFlSmoothCap),
            usage: GPU_BUFFER_USAGE.STORAGE | GPU_BUFFER_USAGE.COPY_DST
          });
          cachedEmFlSmoothSrcBuf = null;
          cachedEmFlSrcBuf = null;
          smoothResized = true;
        }
        if (cachedEmFlSmoothSrcBuf !== flSrcBuf) {
          cachedEmFlSmoothSrcBuf = flSrcBuf;
          cachedEmFlSmoothBg = device.createBindGroup({
            layout: emFlSmoothPipe.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: emFlSmoothUniformBuf } },
              { binding: 1, resource: { buffer: flSrcBuf } },
              { binding: 2, resource: { buffer: emFlSmoothBuf } }
            ]
          });
        }
        const curStep = Number.isFinite(Number(session.stepCount)) ? Number(session.stepCount) : -1;
        const curLevels = Number(ssSum?.activeLevelCount || 1);
        const stepDelta = (lastEmSmoothStepCount >= 0 && curStep >= 0) ? (curStep - lastEmSmoothStepCount) : 999;
        let smoothAlpha = 0.0;
        if (smoothResized || flSrcBuf !== lastEmSmoothSrcBuf || !lastEmSmoothEnabled || curLevels !== lastEmSmoothLevels || stepDelta < 0 || stepDelta >= 3) {
          smoothAlpha = 1.0;
        } else if (stepDelta > 0) {
          smoothAlpha = 0.14;
        }
        lastEmSmoothSrcBuf = flSrcBuf;
        lastEmSmoothStepCount = curStep;
        lastEmSmoothLevels = curLevels;
        lastEmSmoothEnabled = true;

        const flFlags = (doB ? 1 : 0) | (doJ ? 2 : 0) | ((bOff & 3) << 2) | ((jOff & 3) << 4) | (useSsTree ? 64 : 0);
        const flAb = new ArrayBuffer(96);
        const flU = new Uint32Array(flAb);
        const flF = new Float32Array(flAb);
        flU[0] = nxFl >>> 0; flU[1] = nyFl >>> 0; flU[2] = nzFl >>> 0; flU[3] = strideVec4 >>> 0;
        flU[4] = EM_FL_OUTER_SEEDS_X; flU[5] = EM_FL_OUTER_SEEDS_Y; flU[6] = EM_FL_OUTER_SEEDS_Z; flU[7] = flFlags >>> 0;
        const flTimeS = Number(session.simTimeS) || 0;
        flF[8] = domMinX; flF[9] = domMinY; flF[10] = domMinZ; flF[11] = stepLen;
        flF[12] = spanX; flF[13] = spanY; flF[14] = spanZ; flF[15] = flTimeS;
        flF[16] = xfOx; flF[17] = xfOy; flF[18] = xfOz; flF[19] = xfScale;
        flF[20] = useIcfMhd ? 1.0e-3 : 1.0e-6; // B threshold (T): captures outer-SS multi-km EMP fields too!
        flF[21] = useIcfMhd ? 1.0e4 : 2.0;     // J threshold (A/m^2)
        flF[22] = (lightTheme && !lightsOut) ? 1.0 : 0.0;
        flF[23] = arrowLen;
        device.queue.writeBuffer(emFieldLineUniformBuf, 0, flAb);
        device.queue.writeBuffer(emRibbonUniformBuf, 0, new Float32Array([1.0 / eyeW, 1.0 / eyeH, 1.45, 0.0]));

        if (cachedEmFlSrcBuf !== emFlSmoothBuf || cachedEmFlTreeBuf !== flTreeBuf) {
          cachedEmFlSrcBuf = emFlSmoothBuf;
          cachedEmFlTreeBuf = flTreeBuf;
          cachedEmFlBg = device.createBindGroup({
            layout: emFieldLinesPipe.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: emFieldLineUniformBuf } },
              { binding: 1, resource: { buffer: emFlSmoothBuf } },
              { binding: 2, resource: { buffer: emFieldLineVertsBuf } },
              { binding: 3, resource: { buffer: flTreeBuf } }
            ]
          });
        }
        const totalStreams = (doB && doJ) ? EM_FL_MAX_STREAMS : EM_FL_SEEDS_PER_FIELD;
        const cpFl = enc.beginComputePass();
        if (smoothAlpha > 0.0) {
          const smAb = new ArrayBuffer(16);
          new Uint32Array(smAb, 0, 1)[0] = countVec4 >>> 0;
          new Float32Array(smAb, 4, 1)[0] = smoothAlpha;
          device.queue.writeBuffer(emFlSmoothUniformBuf, 0, smAb);
          cpFl.setPipeline(emFlSmoothPipe);
          cpFl.setBindGroup(0, cachedEmFlSmoothBg);
          cpFl.dispatchWorkgroups(Math.ceil(countVec4 / 64));
        }
        cpFl.setPipeline(emFieldLinesPipe);
        cpFl.setBindGroup(0, cachedEmFlBg);
        cpFl.dispatchWorkgroups(Math.ceil(totalStreams / 64));
        cpFl.end();
        emFieldLineVertCount = totalStreams * EM_FL_VERTS_PER_STREAM;
      }
    } else {
      lastEmSmoothEnabled = false;
    }

    const hasInVolumeScene = Boolean(inVolumeScene);
    if (transDraws.length > 0 || hasStellarHydro || hasIcfHydro || hasLiveTracers || (!session && gizmoPos) || showTool || hasWingsOverlays || emFieldLineVertCount > 0 || hasInVolumeScene) {
      const pass3 = enc.beginRenderPass({
        colorAttachments: [{ view, loadOp: 'load', storeOp: 'store' }],
        depthStencilAttachment: {
          view: dView,
          depthLoadOp: 'load',
          depthStoreOp: 'store'
        }
      });
      applyVpRect(pass3);
      if (hasStellarHydro) {
        const shCfg = shObj.config;
        const shTel = shObj.getTelemetry();
        const regime = shObj.astroRegime || shCfg.astroRegime || 'stellar-hydro';
        const astroModeNum = regime === 'protoplanetary-disk' ? 1
          : (regime === 'galactic-pm' ? 2
            : (regime === 'cosmology-treepm' ? 3 : 0));
        const unitScaleM = Number.isFinite(shTel?.hydroScaleM) && shTel.hydroScaleM > 0
          ? shTel.hydroScaleM
          : shCfg.hydroScaleM;
        const hScaleRender = unitScaleM * invRenderScale;
        const teffLog = Math.log10(Math.max(1200, Math.min(40000, shTel?.photosphereTempK || 5778)));
        const liveR90Sim = Number.isFinite(shTel?.r90Sim) && shTel.r90Sim > 0 ? shTel.r90Sim : 7.5;
        const compactSimScale = Math.max(0.016, Math.min(1.0, liveR90Sim / 4.2));
        let ptWorld = Math.max(1e-5, hScaleRender * 0.42 * compactSimScale);
        let alphaGain = 0.28;
        let extraY = 1.0;
        let extraZ = 0.0;
        if (astroModeNum === 1) {
          ptWorld = Math.max(1e-5, hScaleRender * 0.20);
          alphaGain = 0.34;
          extraY = shTel?.snowLineAu || 2.7;
        } else if (astroModeNum === 2) {
          ptWorld = Math.max(1e-5, hScaleRender * 0.34);
          alphaGain = 0.34;
        } else if (astroModeNum === 3) {
          const boxMpc = shTel?.boxLengthMpc || shCfg.boxLengthMpc || 200.0;
          ptWorld = Math.max(1e-5, hScaleRender * (boxMpc / 26.0));
          alphaGain = 0.42;
          extraY = shTel?.scaleFactorA || 0.08;
          extraZ = boxMpc * 0.5;
        }
        const shUniforms = new Float32Array([
          (shCfg.hydroOriginM[0] - renderOrigin[0]) * invRenderScale,
          (shCfg.hydroOriginM[1] - renderOrigin[1]) * invRenderScale,
          (shCfg.hydroOriginM[2] - renderOrigin[2]) * invRenderScale,
          hScaleRender,
          ptWorld,
          alphaGain,
          teffLog,
          shObj.count,
          astroModeNum,
          extraY,
          extraZ,
          0.0
        ]);
        device.queue.writeBuffer(stellarHydroUniformBuf, 0, shUniforms);
        if (cachedStellarHydroBuf !== shBuf) {
          cachedStellarHydroBuf = shBuf;
          cachedStellarHydroBg = device.createBindGroup({
            layout: stellarHydroPipe.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: frameUniformBuf } },
              { binding: 1, resource: { buffer: stellarHydroUniformBuf } },
              { binding: 2, resource: { buffer: shBuf } }
            ]
          });
        }
        pass3.setPipeline(stellarHydroPipe);
        pass3.setBindGroup(0, cachedStellarHydroBg);
        pass3.draw(6, shObj.count);

        // Draw young T-Tauri protostar + 18 orbiting rocky/icy planetesimal embryos in protoplanetary disk mode!
        if (astroModeNum === 1 && typeof shObj.getEmbryoRenderSpheres === 'function') {
          const spheres = shObj.getEmbryoRenderSpheres(1.0);
          const nSph = Math.min(64, Array.isArray(spheres) ? spheres.length : 0);
          if (nSph > 0) {
            const embData = new Float32Array(nSph * 8);
            for (let ei = 0; ei < nSph; ei += 1) {
              const sp = spheres[ei];
              const o = ei * 8;
              embData[o + 0] = sp.pos?.[0] || 0;
              embData[o + 1] = sp.pos?.[1] || 0;
              embData[o + 2] = sp.pos?.[2] || 0;
              embData[o + 3] = sp.radius || 0.16;
              embData[o + 4] = sp.color0?.[0] ?? 1.0;
              embData[o + 5] = sp.color0?.[1] ?? 0.8;
              embData[o + 6] = sp.color0?.[2] ?? 0.5;
              embData[o + 7] = sp.kind ?? 1;
            }
            device.queue.writeBuffer(protoEmbryoSpheresBuf, 0, embData);
            const embUni = new Float32Array([
              (shCfg.hydroOriginM[0] - renderOrigin[0]) * invRenderScale,
              (shCfg.hydroOriginM[1] - renderOrigin[1]) * invRenderScale,
              (shCfg.hydroOriginM[2] - renderOrigin[2]) * invRenderScale,
              hScaleRender,
              Math.max(1e-5, hScaleRender * 0.28),
              0.92,
              3.76,
              nSph,
              4.0,
              1.0,
              0.0,
              0.0
            ]);
            device.queue.writeBuffer(protoEmbryoUniformBuf, 0, embUni);
            pass3.setBindGroup(0, protoEmbryoBg);
            pass3.draw(6, nSph);
          }
        }
      }
      if (hasIcfHydro) {
        const icfCfg = icfObj.config;
        const icfTel = icfObj.getTelemetry();
        const unitScaleM = Math.max(1e-9, icfCfg.radiusM || 1.2e-3);
        const hScaleRender = unitScaleM * invRenderScale;
        const liveR90Sim = Number.isFinite(icfTel?.r90Sim) && icfTel.r90Sim > 0 ? icfTel.r90Sim : 0.97;
        // Overlapping smooth Gaussian radius (~1.9x inter-particle spacing) for cohesive 3D volumetric plasma
        const ptWorld = Math.max(1e-5, hScaleRender * 0.19 * Math.max(0.38, Math.min(1.55, liveR90Sim)));
        const icfUniforms = new Float32Array([
          (icfCfg.originM[0] - renderOrigin[0]) * invRenderScale,
          (icfCfg.originM[1] - renderOrigin[1]) * invRenderScale,
          (icfCfg.originM[2] - renderOrigin[2]) * invRenderScale,
          hScaleRender,
          ptWorld,
          0.032,
          Math.log10(Math.max(20, icfTel?.coreTempK || 20)),
          icfObj.count,
          5.0,
          1.0,
          0.0,
          0.0
        ]);
        device.queue.writeBuffer(icfHydroUniformBuf, 0, icfUniforms);
        if (cachedIcfHydroBuf !== icfBuf) {
          cachedIcfHydroBuf = icfBuf;
          cachedIcfHydroBg = device.createBindGroup({
            layout: stellarHydroPipe.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: frameUniformBuf } },
              { binding: 1, resource: { buffer: icfHydroUniformBuf } },
              { binding: 2, resource: { buffer: icfBuf } }
            ]
          });
        }
        pass3.setPipeline(stellarHydroPipe);
        pass3.setBindGroup(0, cachedIcfHydroBg);
        pass3.draw(6, icfObj.count);
      }
      if (hasLiveTracers) {
        if (cachedTracerBuf !== session.tracerBuf) {
          cachedTracerBuf = session.tracerBuf;
          cachedTracerBg = device.createBindGroup({
            layout: tracerPipe.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: frameUniformBuf } },
              { binding: 1, resource: { buffer: session.tracerBuf } }
            ]
          });
        }
        pass3.setPipeline(tracerPipe);
        pass3.setBindGroup(0, cachedTracerBg);
        pass3.draw(session.tracerCount * 6);
      }
      if (transDraws.length > 0) {
        pass3.setPipeline(solidTransPipe);
        pass3.setBindGroup(0, cachedSolidBg);
        for (const d of transDraws) {
          pass3.setVertexBuffer(0, d.mesh.vb);
          pass3.setIndexBuffer(d.mesh.ib, d.mesh.indexFormat || 'uint16');
          pass3.drawIndexed(d.mesh.drawCount, d.count, 0, 0, d.first);
        }
      }
      if (!session && gizmoPos) {
        pass3.setPipeline(gizmoPipe);
        pass3.setBindGroup(0, bgGizmo);
        pass3.setVertexBuffer(0, gizmoMesh.vb);
        pass3.setIndexBuffer(gizmoMesh.ib, 'uint16');
        pass3.drawIndexed(gizmoMesh.drawCount);
      }
      if (showTool) {
        pass3.setPipeline(toolReticlePipe);
        pass3.setBindGroup(0, bgReticle);
        pass3.setVertexBuffer(0, reticleMesh.vb);
        pass3.setIndexBuffer(reticleMesh.ib, 'uint16');
        pass3.drawIndexed(reticleMesh.drawCount);
      }
      if (ovFaceGpu && ovFaceVertCount > 0) {
        pass3.setPipeline(overlayFacePipe);
        pass3.setBindGroup(0, bgOverlayFace);
        pass3.setVertexBuffer(0, ovFaceGpu);
        pass3.draw(ovFaceVertCount);
      }
      if (ovLineGpu && ovLineVertCount > 0) {
        pass3.setPipeline(overlayLinePipe);
        pass3.setBindGroup(0, bgOverlayLine);
        pass3.setVertexBuffer(0, ovLineGpu);
        pass3.draw(ovLineVertCount);
      }
      if (emFieldLineVertCount > 0) {
        pass3.setPipeline(emFieldLineRibbonPipe);
        pass3.setBindGroup(0, bgEmRibbon);
        pass3.setVertexBuffer(0, emFieldLineVertsBuf);
        pass3.draw(6, Math.floor(emFieldLineVertCount / 2));
      }
      if (hasInVolumeScene) {
        if (!inVolumeRenderer) {
          inVolumeRenderer = createWorkshopInVolumeRenderer(device, format);
        }
        inVolumeRenderer.drawInPass(pass3, inVolumeScene, {
          vp,
          eye,
          right,
          up,
          renderOrigin,
          renderScale,
          timeSec: (typeof performance !== 'undefined' ? performance.now() : Date.now()) * 0.001,
          lightTheme
        });
      }
      pass3.end();
    }

    // Render Pass 4: Post-Scene Crisp Stereo VR Control Tablet + Front-of-Tablet XR Controllers & Lasers (never buried behind solid machines!)
    if (drawSpatialPanel || hasXrOverlays) {
      const pass4 = enc.beginRenderPass({
        colorAttachments: [{ view, loadOp: 'load', storeOp: 'store' }]
      });
      applyVpRect(pass4);
      if (drawSpatialPanel) {
        spatialPanelRenderer.recordDraw(pass4);
      }
      if (xrOvFaceGpu && xrOvFaceVertCount > 0) {
        pass4.setPipeline(xrOverlayFacePipe);
        pass4.setBindGroup(0, bgXrOverlayFace);
        pass4.setVertexBuffer(0, xrOvFaceGpu);
        pass4.draw(xrOvFaceVertCount);
      }
      if (xrOvLineGpu && xrOvLineVertCount > 0) {
        pass4.setPipeline(xrOverlayLinePipe);
        pass4.setBindGroup(0, bgXrOverlayLine);
        pass4.setVertexBuffer(0, xrOvLineGpu);
        pass4.draw(xrOvLineVertCount);
      }
      pass4.end();
    }

    if (useXrOffscreenBlit && xrBlitBg) {
      const isSrgb = String(xrTargetFmt).endsWith('-srgb') ? 1.0 : 0.0;
      device.queue.writeBuffer(xrBlitUniformBuf, 0, new Float32Array([isSrgb, 0, 0, 0]));
      const blitPass = enc.beginRenderPass({
        colorAttachments: [{
          view: xrEyeView.colorView,
          loadOp: xrEyeView.preserve ? 'load' : 'clear',
          storeOp: 'store',
          clearValue: { r: 0, g: 0, b: 0, a: transparentAr ? 0 : 1 }
        }]
      });
      if (vpRect) {
        blitPass.setViewport(vpRect.x, vpRect.y, vpRect.width, vpRect.height, 0, 1);
        blitPass.setScissorRect(vpRect.x, vpRect.y, vpRect.width, vpRect.height);
      }
      blitPass.setPipeline(getXrBlitPipe(xrTargetFmt));
      blitPass.setBindGroup(0, xrBlitBg);
      blitPass.draw(3);
      blitPass.end();
    }

    device.queue.submit([enc.finish()]);
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cachedSolidBg = null;
    cachedSolidKey = null;
    cachedVolBg = null;
    cachedVolKey = null;
    cachedMpmKey = null;
    cachedMpmSolidBg = null;
    cachedMpmDropBg = null;
    cachedMeltIsoBg = null;
    cachedStellarHydroBg = null;
    cachedStellarHydroBuf = null;
    try { depthTex?.destroy(); } catch {}
    try { xrEyeColorTex?.destroy(); } catch {}
    try { xrBlitUniformBuf?.destroy(); } catch {}
    try { spatialPanelRenderer.dispose(); } catch {}
    try { inVolumeRenderer?.dispose(); } catch {}
    inVolumeRenderer = null;
    depthTex = null;
    const destroyed = new Set();
    for (const m of [...baseMeshes, ...gearMeshCache.values(), ...customMeshGpuMap.values(), gizmoMesh, reticleMesh]) {
      if (destroyed.has(m)) continue;
      destroyed.add(m);
      try { m.vb.destroy(); } catch {}
      try { m.ib.destroy(); } catch {}
    }
    gearMeshCache.clear();
    customMeshGpuMap.clear();
    try { overlayLineBuf?.destroy(); } catch {}
    try { overlayFaceBuf?.destroy(); } catch {}
    try { xrOverlayLineBuf?.destroy(); } catch {}
    try { xrOverlayFaceBuf?.destroy(); } catch {}
    try { emFlSmoothBuf?.destroy(); } catch {}
    emFlSmoothBuf = null;
    cachedEmFlSmoothBg = null;
    cachedEmFlBg = null;
    for (const b of [drawListBuf, frameUniformBuf, fallbackTreeMetaBuf, mpmRenderUniformBuf, meltGridUniformBuf, stellarHydroUniformBuf, icfHydroUniformBuf, protoEmbryoUniformBuf, protoEmbryoSpheresBuf, buildBodiesBuf, buildSubsBuf, buildMatBuf, emFieldLineUniformBuf, emFieldLineVertsBuf, emFlSmoothUniformBuf, emRibbonUniformBuf]) {
      try { b.destroy(); } catch {}
    }
  }

  return {
    schema: ULG_WORKSHOP_RENDERER_SCHEMA,
    context,
    format,
    render,
    getLastBlackbodyLightCount: () => lastBlackbodyLightCount,
    getLastEmFieldLineBounds: () => lastEmFieldLineBounds
      ? {
        valid: lastEmFieldLineBounds.valid,
        minM: [...lastEmFieldLineBounds.minM],
        maxM: [...lastEmFieldLineBounds.maxM],
        spanM: [...lastEmFieldLineBounds.spanM]
      }
      : null,
    dispose
  };
}

// ---- Exact Ray-Primitive & Ray-Gizmo Picking Helpers ----

export function pickGizmoAxis(ray, gizmoPos, threshold = 0.08, gizmoLength = 0.44) {
  if (!gizmoPos) return null;
  const axes = [
    { axis: 0, dir: [1, 0, 0] },
    { axis: 1, dir: [0, 1, 0] },
    { axis: 2, dir: [0, 0, 1] }
  ];
  let bestAxis = null;
  let bestDist = threshold;
  const L = Math.max(1e-16, Number(gizmoLength) || 0.44);
  const minT = L * (0.05 / 0.44);
  for (const a of axes) {
    const w0 = [ray.origin[0] - gizmoPos[0], ray.origin[1] - gizmoPos[1], ray.origin[2] - gizmoPos[2]];
    const b = dot3(ray.dir, a.dir);
    const d = dot3(ray.dir, w0);
    const e = dot3(a.dir, w0);
    const denom = 1 - b * b;
    if (denom < 1e-6) continue;
    const sc = Math.max(0, (b * e - d) / denom);
    const tc = Math.max(minT, Math.min(L, (e - b * d) / denom));
    const pR = [ray.origin[0] + ray.dir[0] * sc, ray.origin[1] + ray.dir[1] * sc, ray.origin[2] + ray.dir[2] * sc];
    const pA = [gizmoPos[0] + a.dir[0] * tc, gizmoPos[1] + a.dir[1] * tc, gizmoPos[2] + a.dir[2] * tc];
    const dist = Math.hypot(pR[0] - pA[0], pR[1] - pA[1], pR[2] - pA[2]);
    if (dist < bestDist) {
      bestDist = dist;
      bestAxis = a.axis;
    }
  }
  return bestAxis;
}

export function projectRayOntoAxis(ray, origin, axisIdx) {
  const dir = axisIdx === 0 ? [1, 0, 0] : (axisIdx === 1 ? [0, 1, 0] : [0, 0, 1]);
  const w0 = [ray.origin[0] - origin[0], ray.origin[1] - origin[1], ray.origin[2] - origin[2]];
  const b = dot3(ray.dir, dir);
  const d = dot3(ray.dir, w0);
  const e = dot3(dir, w0);
  const denom = 1 - b * b;
  if (Math.abs(denom) < 1e-6) return 0;
  return (e - b * d) / denom;
}

// Analytical hollow-wall intersection for `Tube` so users can pick shafts/pistons/rods THROUGH hollow bores!
function intersectHollowTubeLocal(ro, rd, sc, innerRatio) {
  const rOut = 0.5 * (sc[0] + sc[2]);
  const rIn = rOut * Math.max(0.15, Math.min(0.92, innerRatio || 0.65));
  const hy = sc[1];
  const epsT = Math.max(1e-18, Math.max(rOut, hy) * 1e-4);
  let bestT = Infinity;

  const checkCyl = (r) => {
    const a = rd[0] * rd[0] + rd[2] * rd[2];
    if (a < 1e-10) return;
    const b = 2 * (ro[0] * rd[0] + ro[2] * rd[2]);
    const c = ro[0] * ro[0] + ro[2] * ro[2] - r * r;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return;
    const s = Math.sqrt(disc);
    for (const t of [(-b - s) / (2 * a), (-b + s) / (2 * a)]) {
      if (t > epsT && t < bestT) {
        const y = ro[1] + rd[1] * t;
        if (Math.abs(y) <= hy) bestT = t;
      }
    }
  };
  checkCyl(rOut);
  checkCyl(rIn);

  if (Math.abs(rd[1]) > 1e-6) {
    for (const capY of [-hy, hy]) {
      const t = (capY - ro[1]) / rd[1];
      if (t > epsT && t < bestT) {
        const x = ro[0] + rd[0] * t;
        const z = ro[2] + rd[2] * t;
        const r = Math.hypot(x, z);
        if (r >= rIn && r <= rOut) bestT = t;
      }
    }
  }
  return bestT;
}

function intersectPrimitivePoseAtRay(ray, { pos, quat, scale, shape, innerRadiusRatio = 0.65, customMesh = null }) {
  const q = quatNorm(quat || [0, 0, 0, 1]);
  const invQ = [-q[0], -q[1], -q[2], q[3]];
  let ro = quatRotateVec(invQ, [ray.origin[0] - pos[0], ray.origin[1] - pos[1], ray.origin[2] - pos[2]]);
  let rd = quatRotateVec(invQ, ray.dir);
  const sc = scale || [0.1, 0.1, 0.1];
  const charExt = Math.max(Math.abs(sc[0] || 0), Math.abs(sc[1] || 0), Math.abs(sc[2] || 0), 1e-16);
  const labScale = charExt >= 0.015;

  if (shape === 'CustomMesh' && customMesh) {
    const hit = raycastWingsMeshLocal(customMesh, ro, rd, 'body');
    return hit && Number.isFinite(hit.t) ? hit.t : Infinity;
  }

  if (shape === 'Tube') {
    return intersectHollowTubeLocal(ro, rd, sc, innerRadiusRatio);
  }

  if (shape === 'Blade') {
    // Exact inverse -0.45 rad Y twist matching vs_solid & sub_solid_sdf_local!
    const c = Math.cos(-0.45);
    const s = Math.sin(-0.45);
    ro = [ro[0] * c - ro[2] * s, ro[1], ro[0] * s + ro[2] * c];
    rd = [rd[0] * c - rd[2] * s, rd[1], rd[0] * s + rd[2] * c];
  }

  if (shape === 'Sphere') {
    const r = labScale
      ? Math.max(0.015, (sc[0] + sc[1] + sc[2]) / 3)
      : Math.max(1e-16, (sc[0] + sc[1] + sc[2]) / 3);
    const epsT = Math.max(1e-18, r * 1e-4);
    const bDot = ro[0] * rd[0] + ro[1] * rd[1] + ro[2] * rd[2];
    const cDot = ro[0] * ro[0] + ro[1] * ro[1] + ro[2] * ro[2] - r * r;
    const disc = bDot * bDot - cDot;
    if (disc < 0) return Infinity;
    const sq = Math.sqrt(disc);
    const t0 = -bDot - sq;
    if (t0 > epsT) return t0;
    const t1 = -bDot + sq;
    return t1 > epsT ? t1 : Infinity;
  }

  // Exact local OBB slab intersection using physics-matched isotropic bounds across all 40 OOM!
  const effSc = shape === 'Torus'
    ? (() => {
        const rOut = 0.5 * (sc[0] + sc[2]);
        const R = labScale ? Math.max(0.02, rOut * 0.72) : Math.max(1e-16, rOut * 0.72);
        const rMin = labScale ? Math.max(0.012, Math.min(sc[1], rOut * 0.28)) : Math.max(1e-16, Math.min(sc[1], rOut * 0.28));
        return [R + rMin, rMin, R + rMin];
      })()
    : (shape === 'Cylinder' || shape === 'Cone' || shape === 'Gear'
      ? [0.5 * (sc[0] + sc[2]), sc[1], 0.5 * (sc[0] + sc[2])]
      : sc);
  let tmin = Math.max(1e-18, charExt * 1e-4);
  let tmax = Math.max(1e6, charExt * 1e8);
  for (let k = 0; k < 3; k += 1) {
    if (Math.abs(rd[k]) < 1e-6) {
      if (Math.abs(ro[k]) > effSc[k]) { tmin = Infinity; break; }
    } else {
      let t1 = (-effSc[k] - ro[k]) / rd[k];
      let t2 = (effSc[k] - ro[k]) / rd[k];
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
    }
  }
  return tmin <= tmax ? tmin : Infinity;
}

export function pickPartHitAtRay(ray, parts = []) {
  let bestIdx = -1;
  let bestT = Infinity;
  for (let i = 0; i < parts.length; i += 1) {
    const p = parts[i];
    const tHit = intersectPrimitivePoseAtRay(ray, {
      pos: p.pos,
      quat: eulerDegToQuat(p.rotDeg),
      scale: p.scale,
      shape: p.shape,
      innerRadiusRatio: p.innerRadiusRatio,
      customMesh: p.customMesh
    });
    if (tHit < bestT) {
      bestT = tHit;
      bestIdx = i;
    }
  }
  if (bestIdx < 0 || !Number.isFinite(bestT)) {
    return { index: -1, dist: Infinity, point: null };
  }
  return {
    index: bestIdx,
    dist: bestT,
    point: [
      ray.origin[0] + ray.dir[0] * bestT,
      ray.origin[1] + ray.dir[1] * bestT,
      ray.origin[2] + ray.dir[2] * bestT
    ]
  };
}

export function pickPartAtRay(ray, parts = []) {
  return pickPartHitAtRay(ray, parts).index;
}

/**
 * Compute the exact live 3D SI world pose of one compiled sub-primitive from its parent GPU body state.
 * Strictly 40-OOM & translation-invariant (works identically at 1 fm, 1 m, and 1e25 m!).
 */
export function resolveSimulatedSubWorldPose(sub, bodyState, { chartScaleM = 1.0 } = {}) {
  if (!sub || !bodyState || !Array.isArray(bodyState.pos)) return null;
  const scM = Number.isFinite(chartScaleM) && chartScaleM > 0 ? chartScaleM : 1.0;
  const lp = sub.localPos || [0, 0, 0];
  const offSi = [lp[0] * scM, lp[1] * scM, lp[2] * scM];
  const bq = quatNorm(bodyState.quat || [0, 0, 0, 1]);
  const rotOff = quatRotateVec(bq, offSi);
  const pos = [
    bodyState.pos[0] + rotOff[0],
    bodyState.pos[1] + rotOff[1],
    bodyState.pos[2] + rotOff[2]
  ];
  const quat = quatNorm(quatMul(bq, sub.localQuat || [0, 0, 0, 1]));
  const scale = Array.isArray(sub.scaleSi)
    ? [...sub.scaleSi]
    : [
      (sub.scale?.[0] || 0.1) * scM,
      (sub.scale?.[1] || 0.1) * scM,
      (sub.scale?.[2] || 0.1) * scM
    ];
  const boundRSi = Math.max(1e-16, Math.hypot(scale[0], scale[1], scale[2]));
  return {
    pos,
    quat,
    scale,
    boundRSi,
    bodyPos: [bodyState.pos[0], bodyState.pos[1], bodyState.pos[2]],
    intactFrac: Number.isFinite(bodyState.intactFrac) ? bodyState.intactFrac : 1.0
  };
}

/**
 * Resolve the live evolved SI world center and physical radius of a self-gravitating
 * astrophysical cloud/star strictly from GPU telemetry (`liveCorePosSiM` / `liveComSiM`
 * and collapsed `liveRadiusM`) across all 40 orders of magnitude.
 */
export function resolveSimulatedHydroCloudState(gp, hi, hydroParts, shTel, simTimeS = 0, parts = []) {
  if (!gp) return null;
  const origIdx = Number.isInteger(gp.origPartIndex) ? gp.origPartIndex : hi;
  const part = parts[origIdx] || gp;
  const sc = part?.scale || gp.scale || [1e15, 1e15, 1e15];
  const initR = Math.max(1e-16, (sc[0] + sc[1] + sc[2]) / 3);
  const iv = Array.isArray(gp.initVel) ? gp.initVel : [0, 0, 0];
  const tS = Number.isFinite(simTimeS) ? simTimeS : 0;

  if (Array.isArray(hydroParts) && hydroParts.length === 1 && shTel) {
    const hasLiveCore = Array.isArray(shTel.liveCorePosSiM) && shTel.liveCorePosSiM.length >= 3
      && Number.isFinite(shTel.liveCorePosSiM[0]) && Number.isFinite(shTel.liveCorePosSiM[1]) && Number.isFinite(shTel.liveCorePosSiM[2]);
    const hasLiveCom = Array.isArray(shTel.liveComSiM) && shTel.liveComSiM.length >= 3
      && Number.isFinite(shTel.liveComSiM[0]) && Number.isFinite(shTel.liveComSiM[1]) && Number.isFinite(shTel.liveComSiM[2]);
    const livePos = hasLiveCore
      ? [...shTel.liveCorePosSiM]
      : (hasLiveCom
        ? [...shTel.liveComSiM]
        : [
          (shTel.hydroOriginM?.[0] ?? gp.pos?.[0] ?? 0) + (iv[0] || 0) * tS,
          (shTel.hydroOriginM?.[1] ?? gp.pos?.[1] ?? 0) + (iv[1] || 0) * tS,
          (shTel.hydroOriginM?.[2] ?? gp.pos?.[2] ?? 0) + (iv[2] || 0) * tS
        ]);
    const liveR = Number.isFinite(shTel.liveRadiusM) && shTel.liveRadiusM > 0
      ? Math.max(1e-16, shTel.liveRadiusM)
      : initR;
    return {
      pos: livePos,
      boundRSi: liveR,
      initRSi: initR,
      partIdx: origIdx,
      name: part?.name || gp.name || `Cloud ${hi + 1}`
    };
  }

  const comShift = (Array.isArray(shTel?.liveComSiM) && Array.isArray(shTel?.hydroOriginM))
    ? [
      (shTel.liveComSiM[0] - shTel.hydroOriginM[0]) || 0,
      (shTel.liveComSiM[1] - shTel.hydroOriginM[1]) || 0,
      (shTel.liveComSiM[2] - shTel.hydroOriginM[2]) || 0
    ]
    : [0, 0, 0];
  const basePos = Array.isArray(gp.pos) ? gp.pos : [0, 0, 0];
  const livePos = [
    basePos[0] + comShift[0] + (iv[0] || 0) * tS,
    basePos[1] + comShift[1] + (iv[1] || 0) * tS,
    basePos[2] + comShift[2] + (iv[2] || 0) * tS
  ];
  return {
    pos: livePos,
    boundRSi: initR,
    initRSi: initR,
    partIdx: origIdx,
    name: part?.name || gp.name || `Cloud ${hi + 1}`
  };
}

/**
 * Ray-pick live simulated rigid/welded sub-primitives AND self-gravitating astrophysical clouds
 * at their true live GPU world poses across all 40 orders of magnitude!
 * Combines exact 3D surface hits (front-surface only for clouds so interior zoom never traps
 * clicks on a stale ghost sphere) with a screen-space angular pick cone for distant/collapsed
 * glowing objects whose rendered sprite exceeds their geometric radius.
 */
export function pickSimulatedObjectAtRay(ray, {
  compiled,
  telemetry,
  parts = [],
  viewportH = 720,
  minPickPx = 22
} = {}) {
  if (!ray || !compiled) return null;
  const chartScaleM = Number.isFinite(compiled.scaleChart?.chartScaleM) && compiled.scaleChart.chartScaleM > 0
    ? compiled.scaleChart.chartScaleM
    : 1.0;
  const telBodies = Array.isArray(telemetry?.bodies) ? telemetry.bodies : [];
  const subs = Array.isArray(compiled.subPrims) ? compiled.subPrims : [];
  const halfFovTan = Math.tan(0.72 * 0.5);
  const safeVpH = Math.max(160, Number(viewportH) || 720);
  const maxConePx = Math.max(4, Number(minPickPx) || 22);
  const pxPerRad = (safeVpH * 0.5) / halfFovTan;

  let best = null;
  let bestT = Infinity;
  let bestCone = null;
  let bestConePx = Infinity;
  let bestConeT = Infinity;

  const considerCone = (candidate) => {
    const ocx = candidate.pos[0] - ray.origin[0];
    const ocy = candidate.pos[1] - ray.origin[1];
    const ocz = candidate.pos[2] - ray.origin[2];
    const along = ocx * ray.dir[0] + ocy * ray.dir[1] + ocz * ray.dir[2];
    if (!(along > Math.max(1e-18, candidate.boundRSi * 0.15))) return;
    const px = ocx - ray.dir[0] * along;
    const py = ocy - ray.dir[1] * along;
    const pz = ocz - ray.dir[2] * along;
    const perp = Math.hypot(px, py, pz);
    const screenPx = (perp / along) * pxPerRad;
    if (screenPx <= maxConePx && (screenPx < bestConePx - 1.5 || (Math.abs(screenPx - bestConePx) <= 1.5 && along < bestConeT))) {
      bestConePx = screenPx;
      bestConeT = along;
      bestCone = {
        ...candidate,
        dist: along,
        point: [
          ray.origin[0] + ray.dir[0] * along,
          ray.origin[1] + ray.dir[1] * along,
          ray.origin[2] + ray.dir[2] * along
        ]
      };
    }
  };

  // 1. Live moving GPU rigid / welded sub-primitives
  for (let si = 0; si < subs.length; si += 1) {
    const sub = subs[si];
    const bSt = telBodies[sub.bodyIdx];
    if (!bSt || (Number.isFinite(bSt.intactFrac) && bSt.intactFrac < 0.05)) continue;
    const pose = resolveSimulatedSubWorldPose(sub, bSt, { chartScaleM });
    if (!pose) continue;
    const origIdx = Number.isInteger(sub.origPartIndex) ? sub.origPartIndex : sub.partIndex;
    const part = parts[origIdx] || null;
    const candBase = {
      kind: 'sub',
      partIdx: origIdx,
      bodyIdx: sub.bodyIdx,
      subIdx: si,
      hydroIdx: -1,
      pos: pose.pos,
      bodyPos: pose.bodyPos,
      boundRSi: pose.boundRSi,
      name: part?.name || sub.partId || `Part ${origIdx + 1}`
    };
    const tHit = intersectPrimitivePoseAtRay(ray, {
      pos: pose.pos,
      quat: pose.quat,
      scale: pose.scale,
      shape: part?.shape || 'Box',
      innerRadiusRatio: part?.innerRadiusRatio ?? sub.innerRatio ?? 0.65,
      customMesh: part?.customMesh || null
    });
    if (tHit < bestT) {
      bestT = tHit;
      best = {
        ...candBase,
        dist: tHit,
        point: [
          ray.origin[0] + ray.dir[0] * tHit,
          ray.origin[1] + ray.dir[1] * tHit,
          ray.origin[2] + ray.dir[2] * tHit
        ]
      };
    } else {
      considerCone(candBase);
    }
  }

  // 2. Live self-gravitating astrophysical clouds & ICF radiation-hydro targets (live GPU COM + radius!)
  const hydroParts = Array.isArray(compiled.selfGravitatingHydroParts) ? compiled.selfGravitatingHydroParts : [];
  const shTel = telemetry?.stellarHydro || null;
  const simTimeS = Number.isFinite(telemetry?.simTimeS) ? telemetry.simTimeS : 0;
  for (let hi = 0; hi < hydroParts.length; hi += 1) {
    const gp = hydroParts[hi];
    const cloud = resolveSimulatedHydroCloudState(gp, hi, hydroParts, shTel, simTimeS, parts);
    if (!cloud) continue;
    const candBase = {
      kind: 'hydro',
      partIdx: cloud.partIdx,
      bodyIdx: -1,
      subIdx: subs.length + hi,
      hydroIdx: hi,
      pos: cloud.pos,
      bodyPos: [...cloud.pos],
      boundRSi: cloud.boundRSi,
      name: cloud.name
    };
    // Front-surface sphere intersection ONLY (never hit back wall t1 when camera is inside a translucent cloud!)
    const ro = [ray.origin[0] - cloud.pos[0], ray.origin[1] - cloud.pos[1], ray.origin[2] - cloud.pos[2]];
    const bDot = ro[0] * ray.dir[0] + ro[1] * ray.dir[1] + ro[2] * ray.dir[2];
    const cDot = ro[0] * ro[0] + ro[1] * ro[1] + ro[2] * ro[2] - cloud.boundRSi * cloud.boundRSi;
    const disc = bDot * bDot - cDot;
    const epsT = Math.max(1e-18, cloud.boundRSi * 1e-4);
    const tFront = disc >= 0 ? (-bDot - Math.sqrt(disc)) : Infinity;
    if (tFront > epsT && tFront < bestT) {
      bestT = tFront;
      best = {
        ...candBase,
        dist: tFront,
        point: [
          ray.origin[0] + ray.dir[0] * tFront,
          ray.origin[1] + ray.dir[1] * tFront,
          ray.origin[2] + ray.dir[2] * tFront
        ]
      };
    } else {
      considerCone(candBase);
    }
  }

  const icfParts = Array.isArray(compiled.icfHydroParts) ? compiled.icfHydroParts : [];
  const icfTel = telemetry?.icfHydro || null;
  for (let ii = 0; ii < icfParts.length; ii += 1) {
    const ip = icfParts[ii];
    const partIdx = Number.isInteger(ip.origPartIndex) ? ip.origPartIndex : -1;
    const pos = icfParts.length === 1 && Array.isArray(icfTel?.liveComSiM) ? [...icfTel.liveComSiM] : [...ip.pos];
    const boundRSi = Math.max(1e-6, icfParts.length === 1 && Number.isFinite(icfTel?.liveRadiusM) ? icfTel.liveRadiusM : ip.boundRSi);
    const origPart = partIdx >= 0 ? parts[partIdx] : null;
    const candBase = {
      kind: 'icf',
      partIdx,
      bodyIdx: -1,
      subIdx: subs.length + hydroParts.length + ii,
      icfIdx: ii,
      pos,
      bodyPos: [...pos],
      boundRSi,
      name: origPart?.name || ip.name || 'ICF Target'
    };
    const ro = [ray.origin[0] - pos[0], ray.origin[1] - pos[1], ray.origin[2] - pos[2]];
    const bDot = ro[0] * ray.dir[0] + ro[1] * ray.dir[1] + ro[2] * ray.dir[2];
    const cDot = ro[0] * ro[0] + ro[1] * ro[1] + ro[2] * ro[2] - boundRSi * boundRSi;
    const disc = bDot * bDot - cDot;
    const epsT = Math.max(1e-18, boundRSi * 1e-4);
    const tFront = disc >= 0 ? (-bDot - Math.sqrt(disc)) : Infinity;
    if (tFront > epsT && tFront < bestT) {
      bestT = tFront;
      best = {
        ...candBase,
        dist: tFront,
        point: [
          ray.origin[0] + ray.dir[0] * tFront,
          ray.origin[1] + ray.dir[1] * tFront,
          ray.origin[2] + ray.dir[2] * tFront
        ]
      };
    } else {
      considerCone(candBase);
    }
  }

  return best || bestCone;
}

/**
 * Scale-invariant, frame-rate-independent smooth orbit camera tracking step with
 * critically damped velocity feedforward so the camera glides smoothly onto a newly
 * selected simulated object and follows moving objects cleanly with zero steady-state lag!
 */
export function stepSmoothOrbitTrackingTarget(currentTarget, desiredTarget, dtSec, {
  prevDesiredTarget = null,
  smoothVel = null,
  timeConstantS = 0.085,
  velTimeConstantS = 0.075,
  minY = null,
  maxAbsCoord = 1e26
} = {}) {
  const dt = Math.max(1e-3, Math.min(0.1, Number.isFinite(dtSec) ? dtSec : (1 / 60)));
  const tau = Math.max(0.015, Number(timeConstantS) || 0.085);
  const vTau = Math.max(0.015, Number(velTimeConstantS) || 0.075);
  const alpha = 1 - Math.exp(-dt / tau);
  const vAlpha = 1 - Math.exp(-dt / vTau);

  const cur = [
    Number.isFinite(currentTarget?.[0]) ? currentTarget[0] : 0,
    Number.isFinite(currentTarget?.[1]) ? currentTarget[1] : 0,
    Number.isFinite(currentTarget?.[2]) ? currentTarget[2] : 0
  ];
  const des = [
    Number.isFinite(desiredTarget?.[0]) ? desiredTarget[0] : cur[0],
    Number.isFinite(desiredTarget?.[1]) ? desiredTarget[1] : cur[1],
    Number.isFinite(desiredTarget?.[2]) ? desiredTarget[2] : cur[2]
  ];
  const vel = [
    Number.isFinite(smoothVel?.[0]) ? smoothVel[0] : 0,
    Number.isFinite(smoothVel?.[1]) ? smoothVel[1] : 0,
    Number.isFinite(smoothVel?.[2]) ? smoothVel[2] : 0
  ];
  if (Array.isArray(prevDesiredTarget) && prevDesiredTarget.length >= 3) {
    for (let k = 0; k < 3; k += 1) {
      const instV = (des[k] - prevDesiredTarget[k]) / dt;
      if (Number.isFinite(instV)) {
        vel[k] += (instV - vel[k]) * vAlpha;
      }
    }
  } else {
    vel[0] *= (1 - vAlpha);
    vel[1] *= (1 - vAlpha);
    vel[2] *= (1 - vAlpha);
  }

  const next = [0, 0, 0];
  for (let k = 0; k < 3; k += 1) {
    const predicted = cur[k] + vel[k] * dt;
    let v = predicted + (des[k] - predicted) * alpha;
    if (!Number.isFinite(v)) v = des[k];
    v = Math.max(-maxAbsCoord, Math.min(maxAbsCoord, v));
    next[k] = v;
  }
  if (minY !== null && Number.isFinite(minY)) {
    next[1] = Math.max(minY, next[1]);
  }
  return { target: next, smoothVel: vel };
}

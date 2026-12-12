// Native WebXR + WebGPU (`XRGPUBinding`) Bridge with Asymmetric Frustum Math,
// Reversed-Z / Standard-Z Projection Conversion, AR Passthrough & Stereo SBS Fallback
// (`src/runtime/shared/webxrWebGpuBridge.js`).
//
// Shared canonical WebXR spine for ULG Workshop (`workshop.html`) and ULG Universes (`universes.html`).

// ---- Matrix & Quaternion Helpers (Column-Major 4x4 WebGPU Convention) ----

export function invertMat4(m) {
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
  if (!Number.isFinite(det) || Math.abs(det) < 1e-12) {
    out[0] = 1; out[5] = 1; out[10] = 1; out[15] = 1;
    return out;
  }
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

export function mulMat4(a, b) {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c += 1) {
    const b0 = b[c * 4 + 0], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
    out[c * 4 + 0] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
    out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
    out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return out;
}

function xrQuatMul(a, b) {
  return [
    a[3] * b[0] + b[3] * a[0] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] + b[3] * a[1] + a[2] * b[0] - a[0] * b[2],
    a[3] * b[2] + b[3] * a[2] + a[0] * b[1] - a[1] * b[0],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
  ];
}

function xrQuatNorm(q) {
  const l = Math.hypot(q[0], q[1], q[2], q[3]);
  return l > 1e-8 ? [q[0] / l, q[1] / l, q[2] / l, q[3] / l] : [0, 0, 0, 1];
}

export function xrQuatRotateVec(q, v) {
  const tx = 2 * (q[1] * v[2] - q[2] * v[1]);
  const ty = 2 * (q[2] * v[0] - q[0] * v[2]);
  const tz = 2 * (q[0] * v[1] - q[1] * v[0]);
  return [
    v[0] + q[3] * tx + (q[1] * tz - q[2] * ty),
    v[1] + q[3] * ty + (q[2] * tx - q[0] * tz),
    v[2] + q[3] * tz + (q[0] * ty - q[1] * tx)
  ];
}

/**
 * Extract exact asymmetric frustum half-tangents & near/far planes from a standard
 * WebXR OpenGL-NDC column-major projectionMatrix (z in [-1, 1]).
 */
export function extractAsymmetricFrustumFromXrProjection(projMat) {
  if (!projMat || projMat.length < 16) {
    return {
      tanLeft: -0.9, tanRight: 0.9,
      tanBottom: -0.9, tanTop: 0.9,
      near: 0.05, far: 1000.0,
      fovYRad: Math.PI * 0.5,
      aspect: 1.0
    };
  }
  const m00 = Math.abs(projMat[0]) > 1e-6 ? projMat[0] : 1.0;
  const m11 = Math.abs(projMat[5]) > 1e-6 ? projMat[5] : 1.0;
  const m20 = projMat[8] || 0;
  const m21 = projMat[9] || 0;
  const m22 = projMat[10] ?? -1.0;
  const m32 = projMat[14] ?? -0.1;

  const tanLeft = (m20 - 1.0) / m00;
  const tanRight = (m20 + 1.0) / m00;
  const tanBottom = (m21 - 1.0) / m11;
  const tanTop = (m21 + 1.0) / m11;

  const denomNear = m22 - 1.0;
  const nearRaw = Math.abs(denomNear) > 1e-6 ? (m32 / denomNear) : 0.05;
  const near = Math.max(1e-4, Number.isFinite(nearRaw) && nearRaw > 0 ? nearRaw : 0.05);
  const denomFar = m22 + 1.0;
  const farRaw = Math.abs(denomFar) > 1e-6 ? (m32 / denomFar) : Infinity;
  const far = Number.isFinite(farRaw) && farRaw > near ? farRaw : Infinity;

  const fovYRad = Math.atan(tanTop) - Math.atan(tanBottom);
  const aspect = Math.max(0.2, (tanRight - tanLeft) / Math.max(1e-4, tanTop - tanBottom));

  return {
    tanLeft,
    tanRight,
    tanBottom,
    tanTop,
    near,
    far,
    fovYRad,
    aspect
  };
}

/**
 * Build exact column-major WebGPU Standard-Z [0, 1] projection matrix from asymmetric frustum tangents.
 */
export function buildWebGpuStandardZFromAsymmetricFrustum(frustum, nearOverride = null, farOverride = null) {
  const n = Math.max(1e-4, Number.isFinite(nearOverride) ? nearOverride : (frustum.near || 0.05));
  const f = Number.isFinite(farOverride) ? farOverride : (Number.isFinite(frustum.far) ? frustum.far : 200.0);
  const l = frustum.tanLeft * n;
  const r = frustum.tanRight * n;
  const b = frustum.tanBottom * n;
  const t = frustum.tanTop * n;
  const rl = Math.max(1e-6, r - l);
  const tb = Math.max(1e-6, t - b);
  const p = new Float32Array(16);
  p[0] = (2 * n) / rl;
  p[5] = (2 * n) / tb;
  p[8] = (r + l) / rl;
  p[9] = (t + b) / tb;
  p[11] = -1.0;
  if (Number.isFinite(f) && f > n) {
    p[10] = f / (n - f);
    p[14] = (f * n) / (n - f);
  } else {
    p[10] = -1.0;
    p[14] = -n;
  }
  return p;
}

/**
 * Build exact column-major WebGPU Infinite Reversed-Z (z_ndc = near / -z_view, depth32float greater-equal)
 * asymmetric frustum projection matrix — directly compatible with ULG Universes Reversed-Log-Depth!
 */
export function buildWebGpuReversedZFromAsymmetricFrustum(frustum, nearOverride = null) {
  const n = Math.max(1e-4, Number.isFinite(nearOverride) ? nearOverride : (frustum.near || 0.05));
  const l = frustum.tanLeft * n;
  const r = frustum.tanRight * n;
  const b = frustum.tanBottom * n;
  const t = frustum.tanTop * n;
  const rl = Math.max(1e-6, r - l);
  const tb = Math.max(1e-6, t - b);
  const p = new Float32Array(16);
  p[0] = (2 * n) / rl;
  p[5] = (2 * n) / tb;
  p[8] = (r + l) / rl;
  p[9] = (t + b) / tb;
  p[10] = 0.0;
  p[11] = -1.0;
  p[14] = n;
  return p;
}

/**
 * Build column-major Look/Basis View Matrix from world eye position and orthonormal right/up/forward (+forward = -Z view).
 */
export function buildViewMatrixFromBasis(eye, right, up, forward) {
  const m = new Float32Array(16);
  const bx = -forward[0], by = -forward[1], bz = -forward[2];
  m[0] = right[0]; m[4] = right[1]; m[8] = right[2]; m[12] = -(right[0] * eye[0] + right[1] * eye[1] + right[2] * eye[2]);
  m[1] = up[0];    m[5] = up[1];    m[9] = up[2];    m[13] = -(up[0] * eye[0] + up[1] * eye[1] + up[2] * eye[2]);
  m[2] = bx;       m[6] = by;       m[10] = bz;      m[14] = -(bx * eye[0] + by * eye[1] + bz * eye[2]);
  m[3] = 0;        m[7] = 0;        m[11] = 0;       m[15] = 1;
  return m;
}

/**
 * Compose a WebXR `XRRigidTransform` (headset eye pose in local-floor space) with an application
 * world rig `(rigOrigin, rigQuat, rigScale)` to yield exact world eye basis, view matrix, projection,
 * VP, and invVP for either Standard-Z [0,1] (Workshop) or Infinite Reversed-Z (Universes).
 */
export function composeXrRigEyeTransform({
  rigOrigin = [0, 0, 0],
  rigQuat = [0, 0, 0, 1],
  rigScale = 1.0,
  xrEyeView,
  reversedZ = false,
  nearOverride = null,
  farOverride = null
}) {
  const qRig = xrQuatNorm(rigQuat);
  const tPos = xrEyeView?.transform?.position || { x: 0, y: 1.5, z: 0 };
  const tOri = xrEyeView?.transform?.orientation || { x: 0, y: 0, z: 0, w: 1 };
  const qLocal = xrQuatNorm([tOri.x || 0, tOri.y || 0, tOri.z || 0, Number.isFinite(tOri.w) ? tOri.w : 1]);
  const s = Math.max(1e-4, Number(rigScale) || 1.0);

  const pScaled = [tPos.x * s, tPos.y * s, tPos.z * s];
  const pWorldOff = xrQuatRotateVec(qRig, pScaled);
  const eye = [
    rigOrigin[0] + pWorldOff[0],
    rigOrigin[1] + pWorldOff[1],
    rigOrigin[2] + pWorldOff[2]
  ];
  const qWorld = xrQuatNorm(xrQuatMul(qRig, qLocal));
  const right = xrQuatRotateVec(qWorld, [1, 0, 0]);
  const up = xrQuatRotateVec(qWorld, [0, 1, 0]);
  const forward = xrQuatRotateVec(qWorld, [0, 0, -1]);

  const frustum = extractAsymmetricFrustumFromXrProjection(xrEyeView?.projectionMatrix);
  const proj = reversedZ
    ? buildWebGpuReversedZFromAsymmetricFrustum(frustum, nearOverride)
    : buildWebGpuStandardZFromAsymmetricFrustum(frustum, nearOverride, farOverride);
  const view = buildViewMatrixFromBasis(eye, right, up, forward);
  const vp = mulMat4(proj, view);
  const invVp = invertMat4(vp);

  return {
    eye,
    quat: qWorld,
    right,
    up,
    forward,
    frustum,
    view,
    proj,
    vp,
    invVp
  };
}

/**
 * Build a true ±IPD stereo left/right eye pair for Side-by-Side Stereo VR Preview
 * (identical asymmetric/symmetric WebGPU projection math as native WebXR!).
 */
export function buildStereoSbsEyePair({
  eye,
  right,
  up,
  forward,
  fovYRad = 0.9,
  aspect = 1.0,
  ipdM = 0.064,
  near = 0.05,
  far = 200.0,
  reversedZ = false
}) {
  const halfTanY = Math.tan(Math.max(0.15, Math.min(2.6, fovYRad)) * 0.5);
  const halfTanX = halfTanY * Math.max(0.25, aspect);
  const frustum = {
    tanLeft: -halfTanX,
    tanRight: halfTanX,
    tanBottom: -halfTanY,
    tanTop: halfTanY,
    near,
    far
  };
  const proj = reversedZ
    ? buildWebGpuReversedZFromAsymmetricFrustum(frustum, near)
    : buildWebGpuStandardZFromAsymmetricFrustum(frustum, near, far);

  const halfIpd = ipdM * 0.5;
  const makeEye = (sign, name) => {
    const ePos = [
      eye[0] + right[0] * (sign * halfIpd),
      eye[1] + right[1] * (sign * halfIpd),
      eye[2] + right[2] * (sign * halfIpd)
    ];
    const view = buildViewMatrixFromBasis(ePos, right, up, forward);
    const vp = mulMat4(proj, view);
    return {
      eyeName: name,
      eye: ePos,
      right,
      up,
      forward,
      frustum,
      view,
      proj,
      vp,
      invVp: invertMat4(vp)
    };
  };
  return [makeEye(-1, 'left'), makeEye(1, 'right')];
}

// ---- WebXR Capability Probe, Exact XRGPUSubImage Layer Resolver & Native Session Bridge ----

/**
 * Resolve the exact per-eye WebGPU texture view descriptor & array layer index from an
 * `XRGPUSubImage` across all W3C WebXR-WebGPU runtimes:
 *   1. Official W3C & Meta Quest Browser: `subImg.getViewDescriptor()` (returns `baseArrayLayer` 0/1)
 *   2. Early Chromium/Babylon draft: `subImg.textureViewDescriptor`
 *   3. Explicit numeric properties: `textureArrayIndex` / `sliceIndex` / `imageIndex`
 *   4. Multi-layer fallback: `viewIndex` when `colorTexture.depthOrArrayLayers > 1`
 *
 * Always guarantees `dimension: '2d'` and `arrayLayerCount: 1` for both color and depth views
 * (omitting `format` on depth so a color-typed `getViewDescriptor()` never invalidates depth).
 */
export function resolveXrSubImageViewDescriptor(subImg, viewIndex = 0) {
  let rawDesc = null;
  if (subImg && typeof subImg.getViewDescriptor === 'function') {
    try {
      const d = subImg.getViewDescriptor();
      if (d && typeof d === 'object') rawDesc = d;
    } catch {}
  }
  if (!rawDesc && subImg?.textureViewDescriptor && typeof subImg.textureViewDescriptor === 'object') {
    rawDesc = subImg.textureViewDescriptor;
  }
  const texLayers = Math.max(1, Number(subImg?.colorTexture?.depthOrArrayLayers) || 1);
  let baseArrayLayer = 0;
  if (rawDesc && Number.isInteger(rawDesc.baseArrayLayer) && rawDesc.baseArrayLayer >= 0) {
    baseArrayLayer = rawDesc.baseArrayLayer;
  } else if (Number.isInteger(subImg?.textureArrayIndex) && subImg.textureArrayIndex >= 0) {
    baseArrayLayer = subImg.textureArrayIndex;
  } else if (Number.isInteger(subImg?.sliceIndex) && subImg.sliceIndex >= 0) {
    baseArrayLayer = subImg.sliceIndex;
  } else if (Number.isInteger(subImg?.imageIndex) && subImg.imageIndex >= 0) {
    baseArrayLayer = subImg.imageIndex;
  } else if (Number.isInteger(subImg?.viewIndex) && subImg.viewIndex >= 0) {
    baseArrayLayer = subImg.viewIndex;
  } else if (texLayers > 1) {
    baseArrayLayer = Math.min(Math.max(0, viewIndex), texLayers - 1);
  }

  const baseMipLevel = rawDesc && Number.isInteger(rawDesc.baseMipLevel) ? rawDesc.baseMipLevel : 0;
  const mipLevelCount = rawDesc && Number.isInteger(rawDesc.mipLevelCount) ? rawDesc.mipLevelCount : 1;

  const colorViewDesc = {
    ...(rawDesc || {}),
    dimension: '2d',
    baseArrayLayer,
    arrayLayerCount: 1,
    baseMipLevel,
    mipLevelCount
  };
  const depthViewDesc = {
    dimension: '2d',
    baseArrayLayer,
    arrayLayerCount: 1,
    baseMipLevel,
    mipLevelCount
  };
  return { colorViewDesc, depthViewDesc, baseArrayLayer, texLayers };
}

/**
 * Create a lightweight WebGL2 fullscreen-quad blitter used ONLY when a browser supports
 * native WebXR (`navigator.xr`) without `XRGPUBinding` (e.g., Apple Vision Pro Safari or
 * non-WebGPU-XR headsets), transferring the WebGPU stereo frame directly into `XRWebGLLayer`.
 */
function createWebGpuToXrWebGlBlitter(device, gl, width, height, { transparentBg = false } = {}) {
  const gpuFormat = navigator.gpu?.getPreferredCanvasFormat ? navigator.gpu.getPreferredCanvasFormat() : 'bgra8unorm';
  const texUsage = typeof GPUTextureUsage !== 'undefined'
    ? (GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC)
    : 0x11;
  const bufUsage = typeof GPUBufferUsage !== 'undefined'
    ? (GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ)
    : 0x09;

  // Probe once whether this browser supports zero-copy `gl.texImage2D(..., webgpuCanvas)`
  // (works natively on macOS/Metal & D3D12; Linux Chromium ANGLE-Vulkan returns [0,0,0,0],
  // in which case we seamlessly use non-blocking double-buffered `rgba8unorm` staged transfers!).
  let gpuCanvas = null;
  let gpuCtx = null;
  let transferMode = 'staged-rgba';
  if (typeof document !== 'undefined') {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 4;
    probeCanvas.height = 4;
    const probeCtx = probeCanvas.getContext('webgpu');
    if (probeCtx) {
      try {
        probeCtx.configure({ device, format: gpuFormat, usage: texUsage, alphaMode: 'opaque' });
        const pTex = probeCtx.getCurrentTexture();
        const pEnc = device.createCommandEncoder({ label: 'xr-blit-probe' });
        const pPass = pEnc.beginRenderPass({
          colorAttachments: [{ view: pTex.createView(), loadOp: 'clear', storeOp: 'store', clearValue: { r: 0.2, g: 0.85, b: 0.4, a: 1.0 } }]
        });
        pPass.end();
        device.queue.submit([pEnc.finish()]);
        const pGlTex = gl.createTexture();
        const pFbo = gl.createFramebuffer();
        gl.bindTexture(gl.TEXTURE_2D, pGlTex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, probeCanvas);
        gl.bindFramebuffer(gl.FRAMEBUFFER, pFbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pGlTex, 0);
        const px = new Uint8Array(4);
        gl.readPixels(1, 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.deleteFramebuffer(pFbo);
        gl.deleteTexture(pGlTex);
        if (px[1] > 120 && px[3] > 200) {
          transferMode = 'direct-canvas';
          gpuCanvas = probeCanvas;
          gpuCtx = probeCtx;
        } else {
          probeCtx.unconfigure?.();
        }
      } catch {
        try { probeCtx.unconfigure?.(); } catch {}
      }
    }
  }

  let curW = Math.max(1, Math.round(width));
  let curH = Math.max(1, Math.round(height));
  const activeFormat = transferMode === 'direct-canvas' ? gpuFormat : 'rgba8unorm';

  if (transferMode === 'direct-canvas' && gpuCanvas && gpuCtx) {
    gpuCanvas.width = curW;
    gpuCanvas.height = curH;
    gpuCanvas.style.cssText = 'position:fixed;left:0;top:0;width:1px;height:1px;opacity:0.001;pointer-events:none;z-index:-1;';
    document.body?.appendChild(gpuCanvas);
    gpuCtx.configure({
      device,
      format: gpuFormat,
      usage: texUsage,
      alphaMode: transparentBg ? 'premultiplied' : 'opaque'
    });
  }

  // Non-blocking double-buffered ping-pong `rgba8unorm` texture + MAP_READ buffers for `staged-rgba` mode
  let stagedTex = null;
  let stagedSlots = [];
  let stagedSlotIdx = 0;
  let stagedBytesPerRow = 0;
  let latestPixels = null;
  let latestW = 0;
  let latestH = 0;
  let latestRowPixels = 0;
  let uploadedFrames = 0;
  let disposed = false;

  const destroyStaged = () => {
    try { stagedTex?.destroy(); } catch {}
    stagedTex = null;
    for (const s of stagedSlots) {
      try { s.buf?.destroy(); } catch {}
    }
    stagedSlots = [];
  };

  const ensureStaged = (w, h) => {
    if (stagedTex && curW === w && curH === h && stagedSlots.length === 2) return;
    destroyStaged();
    curW = w;
    curH = h;
    stagedBytesPerRow = Math.ceil((w * 4) / 256) * 256;
    stagedTex = device.createTexture({
      label: 'xr-webgl-blit-rgba',
      size: [w, h],
      format: 'rgba8unorm',
      usage: texUsage
    });
    const byteSize = stagedBytesPerRow * h;
    stagedSlots = [0, 1].map((idx) => ({
      buf: device.createBuffer({ label: `xr-webgl-readback-${idx}`, size: byteSize, usage: bufUsage }),
      w,
      h,
      bytesPerRow: stagedBytesPerRow,
      inFlight: false
    }));
  };
  if (transferMode === 'staged-rgba') {
    ensureStaged(curW, curH);
  }

  const vsSrc = `#version 300 es
    out vec2 vUv;
    void main() {
      vec2 p = vec2(float((gl_VertexID & 1) * 4 - 1), float((gl_VertexID & 2) * 2 - 1));
      vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
      gl_Position = vec4(p, 0.0, 1.0);
    }`;
  const fsSrc = `#version 300 es
    precision mediump float;
    uniform sampler2D uTex;
    in vec2 vUv;
    out vec4 outColor;
    void main() { outColor = texture(uTex, vUv); }`;
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    return sh;
  };
  const prog = gl.createProgram();
  const vs = compile(gl.VERTEX_SHADER, vsSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
  const vsLog = gl.getShaderParameter(vs, gl.COMPILE_STATUS) ? '' : gl.getShaderInfoLog(vs);
  const fsLog = gl.getShaderParameter(fs, gl.COMPILE_STATUS) ? '' : gl.getShaderInfoLog(fs);
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  const linkOk = Boolean(gl.getProgramParameter(prog, gl.LINK_STATUS));
  const linkLog = linkOk ? '' : gl.getProgramInfoLog(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  const uTexLoc = gl.getUniformLocation(prog, 'uTex');
  const vao = gl.createVertexArray();
  let lastGlErr = 0;
  let blitCount = 0;

  const glTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, glTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  return {
    gpuCanvas,
    gpuCtx,
    gpuFormat: activeFormat,
    transferMode,
    beginFrame(w, h) {
      const nw = Math.max(1, Math.round(w));
      const nh = Math.max(1, Math.round(h));
      if (transferMode === 'direct-canvas' && gpuCanvas && gpuCtx) {
        if (gpuCanvas.width !== nw || gpuCanvas.height !== nh) {
          gpuCanvas.width = nw;
          gpuCanvas.height = nh;
        }
        curW = nw;
        curH = nh;
        const targetTex = gpuCtx.getCurrentTexture();
        return { targetTex, targetView: targetTex.createView(), colorFormat: activeFormat };
      }
      ensureStaged(nw, nh);
      return { targetTex: stagedTex, targetView: stagedTex.createView(), colorFormat: activeFormat };
    },
    blitToFramebuffer(framebuffer, fbWidth, fbHeight) {
      if (disposed) return;
      if (transferMode === 'staged-rgba' && stagedTex && stagedSlots.length === 2) {
        // Kick off non-blocking GPU -> CPU copy for the frame just submitted (pipelined across 2 ping-pong buffers)
        const slot = stagedSlots[stagedSlotIdx];
        if (slot && !slot.inFlight) {
          stagedSlotIdx = (stagedSlotIdx + 1) & 1;
          slot.inFlight = true;
          const enc = device.createCommandEncoder({ label: 'xr-webgl-stage-copy' });
          enc.copyTextureToBuffer(
            { texture: stagedTex },
            { buffer: slot.buf, bytesPerRow: slot.bytesPerRow, rowsPerImage: slot.h },
            [slot.w, slot.h, 1]
          );
          device.queue.submit([enc.finish()]);
          const capturedBuf = slot.buf;
          const cw = slot.w;
          const ch = slot.h;
          const cBpr = slot.bytesPerRow;
          capturedBuf.mapAsync(typeof GPUMapMode !== 'undefined' ? GPUMapMode.READ : 1).then(() => {
            if (disposed || slot.buf !== capturedBuf) {
              try { capturedBuf.unmap(); } catch {}
              slot.inFlight = false;
              return;
            }
            const mapped = new Uint8Array(capturedBuf.getMappedRange());
            if (!latestPixels || latestPixels.byteLength !== mapped.byteLength) {
              latestPixels = new Uint8Array(mapped.byteLength);
            }
            latestPixels.set(mapped);
            latestW = cw;
            latestH = ch;
            latestRowPixels = cBpr >> 2;
            uploadedFrames += 1;
            capturedBuf.unmap();
            slot.inFlight = false;
          }).catch(() => {
            slot.inFlight = false;
          });
        }
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
      gl.viewport(0, 0, fbWidth, fbHeight);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.SCISSOR_TEST);
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
      gl.colorMask(true, true, true, true);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, glTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      if (transferMode === 'direct-canvas' && gpuCanvas) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gpuCanvas);
        uploadedFrames += 1;
      } else if (latestPixels && latestW > 0 && latestH > 0) {
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, latestRowPixels);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, latestW, latestH, 0, gl.RGBA, gl.UNSIGNED_BYTE, latestPixels);
        gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0);
      } else {
        gl.flush();
        blitCount += 1;
        lastGlErr = gl.getError();
        return;
      }
      gl.useProgram(prog);
      if (uTexLoc) gl.uniform1i(uTexLoc, 0);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
      gl.flush();
      blitCount += 1;
      lastGlErr = gl.getError();
    },
    getDiag() {
      return {
        transferMode,
        linkOk,
        vsLog,
        fsLog,
        linkLog,
        lastGlErr,
        blitCount,
        uploadedFrames,
        gpuW: curW,
        gpuH: curH
      };
    },
    dispose() {
      disposed = true;
      destroyStaged();
      latestPixels = null;
      try { gl.deleteVertexArray(vao); } catch {}
      try { gl.deleteTexture(glTex); } catch {}
      try { gl.deleteProgram(prog); } catch {}
      try { gpuCtx?.unconfigure?.(); } catch {}
      try { gpuCanvas?.remove?.(); } catch {}
    }
  };
}

export async function probeWebXrWebGpuSupport() {
  const hasXr = typeof navigator !== 'undefined' && Boolean(navigator.xr);
  const hasGpuBinding = typeof globalThis.XRGPUBinding === 'function';
  let immersiveVr = false;
  let immersiveAr = false;
  if (hasXr && typeof navigator.xr.isSessionSupported === 'function') {
    try {
      immersiveVr = Boolean(await navigator.xr.isSessionSupported('immersive-vr'));
    } catch {
      immersiveVr = false;
    }
    try {
      immersiveAr = Boolean(await navigator.xr.isSessionSupported('immersive-ar'));
    } catch {
      immersiveAr = false;
    }
  }
  return {
    probed: true,
    hasNavigatorXr: hasXr,
    hasXrGpuBinding: hasGpuBinding,
    immersiveVrSupported: immersiveVr,
    immersiveArSupported: immersiveAr,
    nativeWebGpuXrReady: Boolean(hasXr && hasGpuBinding && (immersiveVr || immersiveAr)),
    nativeWebGlBridgeReady: Boolean(hasXr && !hasGpuBinding && (immersiveVr || immersiveAr))
  };
}

export function createWebXrWebGpuBridge(device, { onStateChange = null, preferredMode = 'auto', colorFormat = null } = {}) {
  let xrSession = null;
  let xrRefSpace = null;
  let xrRefSpaceType = null;
  let xrBinding = null;
  let xrLayer = null;
  let xrBlitter = null;
  let xrGlCanvas = null;
  let xrGlCtx = null;
  let activeSessionMode = null; // 'immersive-vr' | 'immersive-ar'
  let activeBackend = null;     // 'xrgpu' | 'xrwebgl-blit' | null
  let stereoPreviewActive = false;
  let statusText = 'Desktop 3D';
  let xrFrameCount = 0;
  let lastXrLayerDiag = null;
  let capabilities = {
    probed: false,
    hasNavigatorXr: typeof navigator !== 'undefined' && Boolean(navigator.xr),
    hasXrGpuBinding: typeof globalThis.XRGPUBinding === 'function',
    immersiveVrSupported: false,
    immersiveArSupported: false,
    nativeWebGpuXrReady: false,
    nativeWebGlBridgeReady: false
  };

  const emitState = () => {
    if (typeof onStateChange === 'function') {
      onStateChange(getState());
    }
  };

  void probeWebXrWebGpuSupport().then((caps) => {
    capabilities = caps;
    emitState();
  });
  if (typeof navigator !== 'undefined' && navigator.xr && typeof navigator.xr.addEventListener === 'function') {
    try {
      navigator.xr.addEventListener('devicechange', () => {
        void probeWebXrWebGpuSupport().then((caps) => { capabilities = caps; emitState(); });
      });
    } catch {}
  }

  function cleanupXrResources() {
    if (xrBlitter) {
      try { xrBlitter.dispose(); } catch {}
      xrBlitter = null;
    }
    xrGlCtx = null;
    xrGlCanvas = null;
    xrSession = null;
    xrRefSpace = null;
    xrRefSpaceType = null;
    xrBinding = null;
    xrLayer = null;
    activeSessionMode = null;
    activeBackend = null;
    xrFrameCount = 0;
    lastXrLayerDiag = null;
  }

  function getState() {
    return {
      ...capabilities,
      active: Boolean(xrSession) || stereoPreviewActive,
      mode: xrSession ? (activeSessionMode === 'immersive-ar' ? 'webxr-ar' : 'webxr-native') : (stereoPreviewActive ? 'stereo-sbs' : 'flat'),
      backend: activeBackend,
      sessionMode: activeSessionMode,
      refSpaceType: xrRefSpaceType,
      xrFrameCount,
      lastXrLayerDiag,
      blitDiag: xrBlitter?.getDiag?.() || null,
      statusText
    };
  }

  async function requestBestReferenceSpace(session) {
    for (const kind of ['local-floor', 'local', 'viewer']) {
      try {
        const space = await session.requestReferenceSpace(kind);
        if (space) return { space, kind };
      } catch {
        // try next fallback space
      }
    }
    return null;
  }

  async function enterXr(onXrFrame, { sessionMode = null } = {}) {
    // Re-check dynamic globals synchronously WITHOUT awaiting (awaiting before requestSession
    // expires user activation on Vision Pro Safari & Meta Quest Browser!).
    const hasXr = typeof navigator !== 'undefined' && Boolean(navigator.xr);
    const hasGpuBinding = typeof globalThis.XRGPUBinding === 'function';
    const hasWebGlLayer = typeof globalThis.XRWebGLLayer === 'function';

    const desired = sessionMode || preferredMode;
    let chosenMode = null;
    if (hasXr) {
      if (desired === 'immersive-ar') {
        chosenMode = (!capabilities.probed || !capabilities.hasNavigatorXr || capabilities.immersiveArSupported)
          ? 'immersive-ar'
          : 'immersive-vr';
      } else if (desired === 'immersive-vr') {
        chosenMode = 'immersive-vr';
      } else {
        chosenMode = (capabilities.probed && capabilities.hasNavigatorXr && !capabilities.immersiveVrSupported && capabilities.immersiveArSupported)
          ? 'immersive-ar'
          : 'immersive-vr';
      }
    }

    let lastXrErr = null;
    if (hasXr && chosenMode && typeof onXrFrame === 'function') {
      // Path A: Native Zero-Copy WebXR + WebGPU (`XRGPUBinding`, e.g., Meta Quest Browser / Chromium WebXR-WebGPU)
      if (hasGpuBinding) {
        try {
          let session = null;
          try {
            session = await navigator.xr.requestSession(chosenMode, {
              requiredFeatures: ['webgpu'],
              optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking', 'layers']
            });
          } catch {
            // Fallback for runtimes/emulators where 'webgpu' is implicit or in optionalFeatures
            session = await navigator.xr.requestSession(chosenMode, {
              optionalFeatures: ['webgpu', 'local-floor', 'bounded-floor', 'hand-tracking', 'layers']
            });
          }
          xrSession = session;
          activeSessionMode = chosenMode;
          activeBackend = 'xrgpu';
          xrBinding = new globalThis.XRGPUBinding(xrSession, device);

          const bindingPreferredFmt = typeof xrBinding.getPreferredColorFormat === 'function'
            ? xrBinding.getPreferredColorFormat()
            : (typeof xrBinding.preferredColorFormat === 'string' ? xrBinding.preferredColorFormat : null);
          const fmt = colorFormat
            || bindingPreferredFmt
            || (typeof navigator !== 'undefined' && navigator.gpu?.getPreferredCanvasFormat
              ? navigator.gpu.getPreferredCanvasFormat()
              : 'bgra8unorm');

          xrLayer = xrBinding.createProjectionLayer({
            colorFormat: fmt,
            depthStencilFormat: 'depth24plus'
          });
          await xrSession.updateRenderState({ layers: [xrLayer] });
          const refRes = await requestBestReferenceSpace(xrSession);
          if (!refRes?.space) throw new Error('No supported XRReferenceSpace');
          xrRefSpace = refRes.space;
          xrRefSpaceType = refRes.kind;

          statusText = chosenMode === 'immersive-ar' ? 'WebXR AR Live' : 'WebXR VR Live';
          stereoPreviewActive = false;
          xrFrameCount = 0;
          lastXrLayerDiag = null;

          xrSession.addEventListener('end', () => {
            cleanupXrResources();
            statusText = 'Desktop 3D';
            emitState();
          });

          const tickXrGpu = (time, frame) => {
            if (!xrSession) return;
            const pose = frame.getViewerPose(xrRefSpace);
            if (pose && xrBinding && xrLayer) {
              xrFrameCount += 1;
              const eyeViews = [];
              let prevEyeMeta = null;
              for (let i = 0; i < pose.views.length; i += 1) {
                const view = pose.views[i];
                const subImg = xrBinding.getViewSubImage(xrLayer, view);
                const { colorViewDesc, depthViewDesc, baseArrayLayer, texLayers } = resolveXrSubImageViewDescriptor(subImg, i);
                const targetWidth = subImg.colorTexture?.width || subImg.viewport?.width || 1024;
                const targetHeight = subImg.colorTexture?.height || subImg.viewport?.height || 1024;
                const vp = subImg.viewport || { x: 0, y: 0, width: targetWidth, height: targetHeight };

                // Only preserve previous contents when Eye 1 writes into the EXACT same array layer
                // as Eye 0 (single-atlas side-by-side). On Quest texture-array (layer 0 vs layer 1),
                // each eye has its own independent layer so preserve MUST be false!
                const sharedAtlas = Boolean(
                  prevEyeMeta
                  && baseArrayLayer === prevEyeMeta.baseArrayLayer
                  && (
                    subImg.colorTexture === prevEyeMeta.colorTexture
                    || (vp.x || 0) !== (prevEyeMeta.vpX || 0)
                    || (vp.y || 0) !== (prevEyeMeta.vpY || 0)
                  )
                );
                prevEyeMeta = {
                  colorTexture: subImg.colorTexture,
                  baseArrayLayer,
                  vpX: vp.x || 0,
                  vpY: vp.y || 0
                };

                const actualFmt = subImg.colorTexture?.format || fmt;
                eyeViews.push({
                  eyeIndex: i,
                  eye: view.eye,
                  projectionMatrix: view.projectionMatrix,
                  transform: view.transform,
                  colorView: subImg.colorTexture.createView(colorViewDesc),
                  depthView: subImg.depthStencilTexture
                    ? subImg.depthStencilTexture.createView(depthViewDesc)
                    : null,
                  colorFormat: actualFmt,
                  baseArrayLayer,
                  texLayers,
                  viewport: vp,
                  targetWidth,
                  targetHeight,
                  preserve: sharedAtlas,
                  transparentBg: chosenMode === 'immersive-ar',
                  refSpaceType: xrRefSpaceType
                });
              }
              if (xrFrameCount === 1 && eyeViews.length > 0) {
                lastXrLayerDiag = {
                  views: eyeViews.length,
                  layers: eyeViews.map((e) => e.baseArrayLayer),
                  texLayers: eyeViews[0].texLayers,
                  format: eyeViews[0].colorFormat,
                  viewports: eyeViews.map((e) => ({ x: e.viewport.x, y: e.viewport.y, w: e.viewport.width, h: e.viewport.height })),
                  preserves: eyeViews.map((e) => e.preserve)
                };
              }
              onXrFrame(time, eyeViews, pose, frame, xrRefSpace, xrSession);
            }
            if (xrSession) xrSession.requestAnimationFrame(tickXrGpu);
          };
          xrSession.requestAnimationFrame(tickXrGpu);
          emitState();
          return getState();
        } catch (err) {
          lastXrErr = err;
          cleanupXrResources();
          // Fall through cleanly to Path B (`XRWebGLLayer` stereo blit) before giving up on headset VR!
        }
      }

      // Path B: Native Headset WebXR via WebGPU -> XRWebGLLayer Stereo Blit (Apple Vision Pro / non-XRGPUBinding headsets!)
      if (hasWebGlLayer && typeof document !== 'undefined') {
        try {
          const session = await navigator.xr.requestSession(chosenMode, {
            optionalFeatures: ['local-floor', 'bounded-floor', 'hand-tracking']
          });
          xrGlCanvas = document.createElement('canvas');
          xrGlCanvas.width = 1600;
          xrGlCanvas.height = 800;
          xrGlCtx = xrGlCanvas.getContext('webgl2', {
            xrCompatible: true,
            alpha: chosenMode === 'immersive-ar',
            antialias: false,
            depth: false,
            preserveDrawingBuffer: true
          });
          if (!xrGlCtx) throw new Error('WebGL2 xrCompatible unavailable');
          if (typeof xrGlCtx.makeXRCompatible === 'function') {
            await xrGlCtx.makeXRCompatible();
          }
          xrLayer = new globalThis.XRWebGLLayer(session, xrGlCtx, { alpha: chosenMode === 'immersive-ar' });
          await session.updateRenderState({ baseLayer: xrLayer });
          const refRes = await requestBestReferenceSpace(session);
          if (!refRes?.space) throw new Error('No supported XRReferenceSpace');
          xrRefSpace = refRes.space;
          xrRefSpaceType = refRes.kind;

          xrBlitter = createWebGpuToXrWebGlBlitter(device, xrGlCtx, xrLayer.framebufferWidth, xrLayer.framebufferHeight, {
            transparentBg: chosenMode === 'immersive-ar'
          });
          if (!xrBlitter) throw new Error('WebGPU offscreen blitter unavailable');

          xrSession = session;
          activeSessionMode = chosenMode;
          activeBackend = 'xrwebgl-blit';
          statusText = chosenMode === 'immersive-ar' ? 'WebXR AR (WebGL Blit)' : 'WebXR VR (WebGL Blit)';
          stereoPreviewActive = false;
          xrFrameCount = 0;

          xrSession.addEventListener('end', () => {
            cleanupXrResources();
            statusText = 'Desktop 3D';
            emitState();
          });

          const tickXrBlit = (time, frame) => {
            if (!xrSession || !xrBlitter || !xrLayer) return;
            const pose = frame.getViewerPose(xrRefSpace);
            if (pose) {
              xrFrameCount += 1;
              const fbW = xrLayer.framebufferWidth || 2048;
              const fbH = xrLayer.framebufferHeight || 1024;
              const { targetView, colorFormat: blitFmt } = xrBlitter.beginFrame(fbW, fbH);
              const eyeViews = [];
              for (let i = 0; i < pose.views.length; i += 1) {
                const view = pose.views[i];
                const vp = xrLayer.getViewport(view) || { x: i * Math.floor(fbW / 2), y: 0, width: Math.floor(fbW / 2), height: fbH };
                eyeViews.push({
                  eyeIndex: i,
                  eye: view.eye,
                  projectionMatrix: view.projectionMatrix,
                  transform: view.transform,
                  colorView: targetView,
                  depthView: null,
                  colorFormat: blitFmt,
                  baseArrayLayer: 0,
                  texLayers: 1,
                  viewport: vp,
                  targetWidth: fbW,
                  targetHeight: fbH,
                  preserve: i > 0,
                  transparentBg: chosenMode === 'immersive-ar',
                  refSpaceType: xrRefSpaceType
                });
              }
              onXrFrame(time, eyeViews, pose, frame, xrRefSpace, xrSession);
              xrBlitter.blitToFramebuffer(xrLayer.framebuffer, fbW, fbH);
            }
            if (xrSession) xrSession.requestAnimationFrame(tickXrBlit);
          };
          xrSession.requestAnimationFrame(tickXrBlit);
          emitState();
          return getState();
        } catch (err) {
          lastXrErr = err;
          cleanupXrResources();
        }
      }
    }

    // Refresh async capability probe in the background for next toggle
    if (hasXr && !capabilities.probed) {
      void probeWebXrWebGpuSupport().then((caps) => { capabilities = caps; emitState(); });
    }

    // Toggle clean Side-by-Side Stereo VR Preview when no headset runtime is available
    stereoPreviewActive = !stereoPreviewActive;
    statusText = stereoPreviewActive
      ? (lastXrErr ? `Stereo SBS (${String(lastXrErr?.message || 'no headset').slice(0, 32)})` : 'Stereo SBS VR Preview')
      : 'Desktop 3D';
    emitState();
    return getState();
  }

  async function exitXr() {
    stereoPreviewActive = false;
    const sess = xrSession;
    cleanupXrResources();
    if (sess) {
      try { await sess.end(); } catch {}
    }
    statusText = 'Desktop 3D';
    emitState();
    return getState();
  }

  async function toggleXr(onXrFrame, opts = {}) {
    if (xrSession || stereoPreviewActive) return exitXr();
    return enterXr(onXrFrame, opts);
  }

  return Object.freeze({
    getState,
    enterXr,
    exitXr,
    toggleXr,
    get isStereoPreview() { return stereoPreviewActive; },
    get isNativeXr() { return Boolean(xrSession); },
    get session() { return xrSession; },
    get refSpace() { return xrRefSpace; }
  });
}

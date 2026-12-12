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

// ---- WebXR Capability Probe & Native XRGPUBinding Session Bridge ----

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
    hasNavigatorXr: hasXr,
    hasXrGpuBinding: hasGpuBinding,
    immersiveVrSupported: immersiveVr,
    immersiveArSupported: immersiveAr,
    nativeWebGpuXrReady: Boolean(hasXr && hasGpuBinding && (immersiveVr || immersiveAr))
  };
}

export function createWebXrWebGpuBridge(device, { onStateChange = null, preferredMode = 'auto', colorFormat = null } = {}) {
  let xrSession = null;
  let xrRefSpace = null;
  let xrBinding = null;
  let xrLayer = null;
  let activeSessionMode = null; // 'immersive-vr' | 'immersive-ar'
  let stereoPreviewActive = false;
  let statusText = 'Desktop 3D';
  let xrFrameCount = 0;
  let capabilities = {
    hasNavigatorXr: typeof navigator !== 'undefined' && Boolean(navigator.xr),
    hasXrGpuBinding: typeof globalThis.XRGPUBinding === 'function',
    immersiveVrSupported: false,
    immersiveArSupported: false,
    nativeWebGpuXrReady: false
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

  function getState() {
    return {
      ...capabilities,
      active: Boolean(xrSession) || stereoPreviewActive,
      mode: xrSession ? (activeSessionMode === 'immersive-ar' ? 'webxr-ar' : 'webxr-native') : (stereoPreviewActive ? 'stereo-sbs' : 'flat'),
      sessionMode: activeSessionMode,
      xrFrameCount,
      statusText
    };
  }

  async function enterXr(onXrFrame, { sessionMode = null } = {}) {
    const caps = await probeWebXrWebGpuSupport();
    capabilities = caps;

    const desired = sessionMode || preferredMode;
    let chosenMode = null;
    if (desired === 'immersive-ar' && caps.immersiveArSupported) chosenMode = 'immersive-ar';
    else if (desired === 'immersive-vr' && caps.immersiveVrSupported) chosenMode = 'immersive-vr';
    else if (caps.immersiveVrSupported) chosenMode = 'immersive-vr';
    else if (caps.immersiveArSupported) chosenMode = 'immersive-ar';

    if (caps.hasNavigatorXr && caps.hasXrGpuBinding && chosenMode && typeof onXrFrame === 'function') {
      try {
        xrSession = await navigator.xr.requestSession(chosenMode, {
          requiredFeatures: ['local-floor'],
          optionalFeatures: ['webgpu', 'hand-tracking', 'bounded-floor']
        });
        activeSessionMode = chosenMode;
        xrBinding = new globalThis.XRGPUBinding(xrSession, device);
        const fmt = colorFormat || (typeof navigator !== 'undefined' && navigator.gpu?.getPreferredCanvasFormat
          ? navigator.gpu.getPreferredCanvasFormat()
          : 'bgra8unorm');
        xrLayer = xrBinding.createProjectionLayer({
          colorFormat: fmt,
          depthStencilFormat: 'depth24plus'
        });
        await xrSession.updateRenderState({ layers: [xrLayer] });
        try {
          xrRefSpace = await xrSession.requestReferenceSpace('local-floor');
        } catch {
          xrRefSpace = await xrSession.requestReferenceSpace('local');
        }
        statusText = chosenMode === 'immersive-ar' ? 'WebXR AR Live' : 'WebXR VR Live';
        stereoPreviewActive = false;
        xrFrameCount = 0;

        xrSession.addEventListener('end', () => {
          xrSession = null;
          xrRefSpace = null;
          xrBinding = null;
          xrLayer = null;
          activeSessionMode = null;
          statusText = 'Desktop 3D';
          emitState();
        });

        const tickXr = (time, frame) => {
          if (!xrSession) return;
          const pose = frame.getViewerPose(xrRefSpace);
          if (pose && xrBinding && xrLayer) {
            xrFrameCount += 1;
            const eyeViews = [];
            let prevColorTex = null;
            let prevImgIdx = -1;
            for (let i = 0; i < pose.views.length; i += 1) {
              const view = pose.views[i];
              const subImg = xrBinding.getViewSubImage(xrLayer, view);
              const imgIdx = subImg.imageIndex || 0;
              const sharedAtlas = i > 0 && subImg.colorTexture === prevColorTex && imgIdx === prevImgIdx;
              prevColorTex = subImg.colorTexture;
              prevImgIdx = imgIdx;
              const targetWidth = subImg.colorTexture?.width || subImg.viewport?.width || 1024;
              const targetHeight = subImg.colorTexture?.height || subImg.viewport?.height || 1024;
              eyeViews.push({
                eyeIndex: i,
                eye: view.eye,
                projectionMatrix: view.projectionMatrix,
                transform: view.transform,
                colorView: subImg.colorTexture.createView({
                  baseArrayLayer: imgIdx,
                  arrayLayerCount: 1
                }),
                depthView: subImg.depthStencilTexture
                  ? subImg.depthStencilTexture.createView({
                    baseArrayLayer: imgIdx,
                    arrayLayerCount: 1
                  })
                  : null,
                viewport: subImg.viewport,
                targetWidth,
                targetHeight,
                preserve: sharedAtlas,
                transparentBg: chosenMode === 'immersive-ar'
              });
            }
            onXrFrame(time, eyeViews, pose, frame, xrRefSpace, xrSession);
          }
          if (xrSession) xrSession.requestAnimationFrame(tickXr);
        };
        xrSession.requestAnimationFrame(tickXr);
        emitState();
        return getState();
      } catch (err) {
        xrSession = null;
        xrRefSpace = null;
        xrBinding = null;
        xrLayer = null;
        activeSessionMode = null;
        statusText = `Stereo VR (${String(err?.message || 'XRGPUBinding fallback').slice(0, 36)})`;
        stereoPreviewActive = true;
        emitState();
        return getState();
      }
    }

    // Toggle clean Side-by-Side Stereo VR Preview when native XRGPUBinding isn't active
    stereoPreviewActive = !stereoPreviewActive;
    statusText = stereoPreviewActive
      ? (caps.hasNavigatorXr && !caps.hasXrGpuBinding
        ? 'Stereo SBS VR (enable WebXR WebGPU flag for native headset)'
        : 'Stereo SBS VR Preview')
      : 'Desktop 3D';
    emitState();
    return getState();
  }

  async function exitXr() {
    stereoPreviewActive = false;
    if (xrSession) {
      try { await xrSession.end(); } catch {}
      xrSession = null;
      xrRefSpace = null;
      xrBinding = null;
      xrLayer = null;
      activeSessionMode = null;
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

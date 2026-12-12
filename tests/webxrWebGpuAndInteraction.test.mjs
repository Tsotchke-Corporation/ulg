// Pure-Node unit tests for ULG Shared WebXR + WebGPU Bridge & Interaction Controller
// (`webxrWebGpuBridge.js` + `webxrInteractionController.js` + `workshopAstrophysicsBridge.js`).

import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildStereoSbsEyePair,
  buildWebGpuReversedZFromAsymmetricFrustum,
  buildWebGpuStandardZFromAsymmetricFrustum,
  composeXrRigEyeTransform,
  createWebXrWebGpuBridge,
  extractAsymmetricFrustumFromXrProjection,
  mulMat4,
  resolveXrSubImageViewDescriptor
} from '../src/runtime/shared/webxrWebGpuBridge.js';

import { createWebXrInteractionController } from '../src/runtime/shared/webxrInteractionController.js';

function makeOpenGlAsymmetricProj(tanL, tanR, tanB, tanT, near, far) {
  const m = new Float32Array(16);
  const rl = tanR - tanL;
  const tb = tanT - tanB;
  m[0] = 2 / rl;
  m[5] = 2 / tb;
  m[8] = (tanR + tanL) / rl;
  m[9] = (tanT + tanB) / tb;
  m[10] = -(far + near) / (far - near);
  m[11] = -1;
  m[14] = -(2 * far * near) / (far - near);
  return m;
}

function projectPt(m, p) {
  const x = m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12];
  const y = m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13];
  const z = m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14];
  const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
  return [x / w, y / w, z / w];
}

test('extractAsymmetricFrustumFromXrProjection + Standard-Z and Reversed-Z WebGPU conversions are exact', () => {
  // Asymmetric left-eye canted frustum (typical Quest / Valve Index optics!)
  const tanL = -1.12, tanR = 0.84, tanB = -0.95, tanT = 1.02, near = 0.08, far = 400.0;
  const glProj = makeOpenGlAsymmetricProj(tanL, tanR, tanB, tanT, near, far);

  const f = extractAsymmetricFrustumFromXrProjection(glProj);
  assert.ok(Math.abs(f.tanLeft - tanL) < 1e-5);
  assert.ok(Math.abs(f.tanRight - tanR) < 1e-5);
  assert.ok(Math.abs(f.tanBottom - tanB) < 1e-5);
  assert.ok(Math.abs(f.tanTop - tanT) < 1e-5);
  assert.ok(Math.abs(f.near - near) / near < 1e-5);
  assert.ok(Math.abs(f.far - far) / far < 1e-3);

  // Standard-Z [0, 1] WebGPU projection
  const stdP = buildWebGpuStandardZFromAsymmetricFrustum(f);
  const ndcNearLeft = projectPt(stdP, [tanL * near, tanB * near, -near]);
  const ndcFarRight = projectPt(stdP, [tanR * far, tanT * far, -far]);
  assert.ok(Math.abs(ndcNearLeft[0] - (-1)) < 1e-5);
  assert.ok(Math.abs(ndcNearLeft[1] - (-1)) < 1e-5);
  assert.ok(Math.abs(ndcNearLeft[2] - 0.0) < 1e-5, `Standard-Z near must map to 0, got ${ndcNearLeft[2]}`);
  assert.ok(Math.abs(ndcFarRight[0] - 1) < 1e-5);
  assert.ok(Math.abs(ndcFarRight[1] - 1) < 1e-5);
  assert.ok(Math.abs(ndcFarRight[2] - 1.0) < 1e-5, `Standard-Z far must map to 1, got ${ndcFarRight[2]}`);

  // Infinite Reversed-Z WebGPU projection (Universes depth32float greater-equal)
  const revP = buildWebGpuReversedZFromAsymmetricFrustum(f);
  const revNear = projectPt(revP, [0, 0, -near]);
  const revFar = projectPt(revP, [0, 0, -1e6]);
  assert.ok(Math.abs(revNear[2] - 1.0) < 1e-5, `Reversed-Z near must map to 1.0, got ${revNear[2]}`);
  assert.ok(revFar[2] > 0 && revFar[2] < 1e-5, `Reversed-Z far must approach 0.0, got ${revFar[2]}`);
});

test('composeXrRigEyeTransform and buildStereoSbsEyePair produce exact IPD parallax and vp*invVp = I', () => {
  const projL = makeOpenGlAsymmetricProj(-1.05, 0.88, -0.9, 0.9, 0.05, 200);
  const projR = makeOpenGlAsymmetricProj(-0.88, 1.05, -0.9, 0.9, 0.05, 200);

  const eyeL = composeXrRigEyeTransform({
    rigOrigin: [10, 2, -5],
    rigQuat: [0, 0, 0, 1],
    rigScale: 2.0,
    xrEyeView: {
      projectionMatrix: projL,
      transform: { position: { x: -0.032, y: 1.6, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } }
    },
    reversedZ: true
  });
  const eyeR = composeXrRigEyeTransform({
    rigOrigin: [10, 2, -5],
    rigQuat: [0, 0, 0, 1],
    rigScale: 2.0,
    xrEyeView: {
      projectionMatrix: projR,
      transform: { position: { x: 0.032, y: 1.6, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } }
    },
    reversedZ: true
  });

  // Exact scaled IPD separation = 0.064 * 2.0 = 0.128 m
  const sep = Math.hypot(eyeR.eye[0] - eyeL.eye[0], eyeR.eye[1] - eyeL.eye[1], eyeR.eye[2] - eyeL.eye[2]);
  assert.ok(Math.abs(sep - 0.128) < 1e-5);
  assert.notDeepEqual(Array.from(eyeL.vp), Array.from(eyeR.vp));

  // Verify vp * invVp = Identity
  const prod = mulMat4(eyeL.vp, eyeL.invVp);
  for (let i = 0; i < 4; i += 1) {
    for (let j = 0; j < 4; j += 1) {
      const target = i === j ? 1 : 0;
      assert.ok(Math.abs(prod[i * 4 + j] - target) < 1e-4, `vp*invVp[${i},${j}] = ${prod[i * 4 + j]}`);
    }
  }

  // Stereo SBS pair
  const pair = buildStereoSbsEyePair({
    eye: [0, 1.5, 3],
    right: [1, 0, 0],
    up: [0, 1, 0],
    forward: [0, 0, -1],
    ipdM: 0.064,
    reversedZ: false
  });
  assert.equal(pair.length, 2);
  assert.ok(Math.abs((pair[1].eye[0] - pair[0].eye[0]) - 0.064) < 1e-6);
});

test('createWebXrInteractionController tracks 6-DOF controllers, hand pinch hysteresis, two-hand scale, radial menu & overlay buffers', () => {
  const ctrl = createWebXrInteractionController({
    radialItems: ['Body', 'Face', 'Edge', 'Vert'],
    rayLengthM: 3.0
  });

  const makePose = (pos, ori = { x: 0, y: 0, z: 0, w: 1 }) => ({ transform: { position: pos, orientation: ori } });
  let leftPos = { x: -0.2, y: 1.2, z: -0.4 };
  let rightPos = { x: 0.2, y: 1.2, z: -0.4 };
  let thumbTip = { x: 0.2, y: 1.2, z: -0.4 };
  let indexTip = { x: 0.2, y: 1.215, z: -0.4 }; // 15 mm -> PINCH ON!
  let squeezeL = true;
  let squeezeR = true;
  let secL = false;

  const leftHandMap = new Map([['wrist', 'l-wrist']]);
  const rightHandMap = new Map([['wrist', 'r-wrist'], ['thumb-tip', 'r-thumb'], ['index-finger-tip', 'r-index']]);

  const mockSession = {
    inputSources: [
      {
        handedness: 'left',
        targetRaySpace: 'l-ray',
        gripSpace: 'l-grip',
        hand: leftHandMap,
        gamepad: {
          axes: [0, 0, 0.5, -0.25],
          buttons: [
            { pressed: false, value: 0 },
            { pressed: squeezeL, value: squeezeL ? 1 : 0 },
            { pressed: false, value: 0 },
            { pressed: false, value: 0 },
            { pressed: false, value: 0 },
            { pressed: secL, value: secL ? 1 : 0 }
          ]
        }
      },
      {
        handedness: 'right',
        targetRaySpace: 'r-ray',
        gripSpace: 'r-grip',
        hand: rightHandMap,
        gamepad: {
          axes: [0, 0, 0, 0],
          buttons: [
            { pressed: false, value: 0 },
            { pressed: squeezeR, value: squeezeR ? 1 : 0 },
            { pressed: false, value: 0 },
            { pressed: false, value: 0 },
            { pressed: false, value: 0 },
            { pressed: false, value: 0 }
          ]
        }
      }
    ]
  };

  const mockFrame = {
    getPose: (sp) => (sp.startsWith('l-') ? makePose(leftPos) : makePose(rightPos)),
    getJointPose: (jn) => {
      if (jn === 'r-thumb') return { ...makePose(thumbTip), radius: 0.009 };
      if (jn === 'r-index') return { ...makePose(indexTip), radius: 0.008 };
      return { ...makePose(jn.startsWith('l-') ? leftPos : rightPos), radius: 0.015 };
    }
  };

  const s1 = ctrl.update(mockFrame, {}, mockSession, { rigScale: 1.0 });
  assert.equal(s1.right.pinchActive, true);
  assert.equal(s1.right.pinchPressed, true);
  assert.equal(s1.right.triggerDown, true);
  assert.equal(s1.left.thumbstick[0], 0.5);

  // Move hands apart 1.5x (including right pinch fingers) -> two-hand zoom ratio == 1.5!
  leftPos = { x: -0.3, y: 1.2, z: -0.4 };
  rightPos = { x: 0.3, y: 1.2, z: -0.4 };
  thumbTip = { x: 0.3, y: 1.2, z: -0.4 };
  // Also open radial menu via left secondary button
  mockSession.inputSources[0].gamepad.buttons[5].pressed = true;
  // Move index finger to 30 mm (still within 36 mm hysteresis -> stays pinched!)
  indexTip = { x: 0.3, y: 1.230, z: -0.4 };
  const s2 = ctrl.update(mockFrame, {}, mockSession, { rigScale: 1.0 });
  assert.equal(s2.twoHand.active, true);
  assert.ok(Math.abs(s2.twoHand.scaleRatio - 1.5) < 1e-2, `Expected scaleRatio ~1.5, got ${s2.twoHand.scaleRatio}`);
  assert.equal(s2.right.pinchActive, true, 'Hysteresis keeps pinch active at 30 mm');
  assert.equal(s2.radialMenuOpen, true);

  // Overlay buffers must be non-empty 7-float vertex streams
  const ov = ctrl.buildXrOverlayGeometry({ rigScale: 1.0 });
  assert.ok(ov && ov.lines.length > 0 && ov.lines.length % 14 === 0);
  assert.ok(ov.tris.length > 0 && ov.tris.length % 21 === 0);

  // Move index finger past 36 mm -> pinch releases cleanly
  indexTip = { x: 0.2, y: 1.250, z: -0.4 };
  const s3 = ctrl.update(mockFrame, {}, mockSession, { rigScale: 1.0 });
  assert.equal(s3.right.pinchActive, false);
  assert.equal(s3.right.pinchReleased, true);
});

test('createWebXrWebGpuBridge sets single-atlas preserve=true on eye 2 and transparentBg=true for immersive-ar', async () => {
  const prevNav = globalThis.navigator;
  const prevBinding = globalThis.XRGPUBinding;
  let capturedEyes = null;
  let rafCb = null;

  const sharedTex = { width: 2048, height: 1024, createView: () => ({ id: 'atlas-view' }) };
  const mockSession = {
    inputSources: [],
    updateRenderState: async () => {},
    requestReferenceSpace: async () => ({ id: 'local-floor' }),
    addEventListener: () => {},
    requestAnimationFrame: (cb) => { rafCb = cb; return 1; },
    end: async () => {}
  };

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' },
      xr: {
        isSessionSupported: async (m) => m === 'immersive-ar',
        requestSession: async () => mockSession
      }
    }
  });
  globalThis.XRGPUBinding = class MockXrGpuBinding {
    createProjectionLayer() { return { id: 'proj-layer' }; }
    getViewSubImage(_layer, view) {
      return {
        colorTexture: sharedTex,
        depthStencilTexture: null,
        imageIndex: 0,
        viewport: view.eye === 'left'
          ? { x: 0, y: 0, width: 1024, height: 1024 }
          : { x: 1024, y: 0, width: 1024, height: 1024 }
      };
    }
  };

  try {
    const bridge = createWebXrWebGpuBridge({}, { preferredMode: 'immersive-ar' });
    await bridge.enterXr((_t, eyeViews) => { capturedEyes = eyeViews; });
    assert.equal(bridge.getState().mode, 'webxr-ar');
    assert.equal(typeof rafCb, 'function');
    rafCb(16.6, {
      getViewerPose: () => ({
        views: [
          { eye: 'left', projectionMatrix: makeOpenGlAsymmetricProj(-1, 1, -1, 1, 0.05, 100), transform: { position: { x: -0.032, y: 1.5, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } } },
          { eye: 'right', projectionMatrix: makeOpenGlAsymmetricProj(-1, 1, -1, 1, 0.05, 100), transform: { position: { x: 0.032, y: 1.5, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } } }
        ]
      })
    });
    assert.equal(capturedEyes.length, 2);
    assert.equal(capturedEyes[0].preserve, false);
    assert.equal(capturedEyes[1].preserve, true, 'Eye 2 on shared single-atlas colorTexture MUST set preserve=true');
    assert.equal(capturedEyes[0].transparentBg, true);
    await bridge.exitXr();
  } finally {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: prevNav });
    globalThis.XRGPUBinding = prevBinding;
  }
});

test('Meta Quest texture-array XRGPUSubImage: getViewDescriptor() selects array layers 0 and 1 with preserve=false and srgb format', async () => {
  // 1. Unit-verify resolveXrSubImageViewDescriptor across all 4 W3C / browser shapes
  const qLeft = resolveXrSubImageViewDescriptor({
    colorTexture: { depthOrArrayLayers: 2, format: 'rgba8unorm-srgb' },
    getViewDescriptor: () => ({ dimension: '2d', baseArrayLayer: 0, arrayLayerCount: 1, format: 'rgba8unorm-srgb' })
  }, 0);
  const qRight = resolveXrSubImageViewDescriptor({
    colorTexture: { depthOrArrayLayers: 2, format: 'rgba8unorm-srgb' },
    getViewDescriptor: () => ({ dimension: '2d', baseArrayLayer: 1, arrayLayerCount: 1, format: 'rgba8unorm-srgb' })
  }, 1);
  assert.equal(qLeft.baseArrayLayer, 0);
  assert.equal(qRight.baseArrayLayer, 1);
  assert.equal(qRight.colorViewDesc.dimension, '2d');
  assert.equal(qRight.colorViewDesc.baseArrayLayer, 1);
  assert.equal(qRight.depthViewDesc.baseArrayLayer, 1);
  assert.equal('format' in qRight.depthViewDesc, false, 'depthViewDesc must omit color format so depth24plus views never fail');

  // Fallback when subImg lacks getViewDescriptor and imageIndex is undefined (exact Quest regression case!)
  const bareRight = resolveXrSubImageViewDescriptor({
    colorTexture: { depthOrArrayLayers: 2, format: 'rgba8unorm' }
  }, 1);
  assert.equal(bareRight.baseArrayLayer, 1, 'Multi-layer texture-array without imageIndex must target layer 1 for right eye');

  // 2. End-to-end createWebXrWebGpuBridge with Meta Quest 2-layer texture-array layout
  const prevNav = globalThis.navigator;
  const prevBinding = globalThis.XRGPUBinding;
  let capturedEyes = null;
  let rafCb = null;
  const createdDescs = [];
  const arrayTex = {
    width: 1440,
    height: 1584,
    depthOrArrayLayers: 2,
    format: 'rgba8unorm-srgb',
    createView: (d) => { createdDescs.push(d); return { id: `layer-${d.baseArrayLayer}` }; }
  };
  const mockSession = {
    inputSources: [],
    updateRenderState: async () => {},
    requestReferenceSpace: async () => ({ id: 'local-floor' }),
    addEventListener: () => {},
    requestAnimationFrame: (cb) => { rafCb = cb; return 1; },
    end: async () => {}
  };

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' },
      xr: {
        isSessionSupported: async (m) => m === 'immersive-vr',
        requestSession: async () => mockSession
      }
    }
  });
  globalThis.XRGPUBinding = class MockQuestXrGpuBinding {
    getPreferredColorFormat() { return 'rgba8unorm-srgb'; }
    createProjectionLayer() { return { id: 'quest-array-layer' }; }
    getViewSubImage(_layer, view) {
      const layerIdx = view.eye === 'right' ? 1 : 0;
      return {
        colorTexture: arrayTex,
        depthStencilTexture: null,
        getViewDescriptor: () => ({ dimension: '2d', baseArrayLayer: layerIdx, arrayLayerCount: 1 }),
        viewport: { x: 0, y: 0, width: 1440, height: 1584 }
      };
    }
  };

  try {
    const bridge = createWebXrWebGpuBridge({}, { preferredMode: 'immersive-vr' });
    await bridge.enterXr((_t, eyeViews) => { capturedEyes = eyeViews; });
    assert.equal(bridge.getState().mode, 'webxr-native');
    assert.equal(bridge.getState().backend, 'xrgpu');
    rafCb(13.8, {
      getViewerPose: () => ({
        views: [
          { eye: 'left', projectionMatrix: makeOpenGlAsymmetricProj(-1, 0.9, -1, 1, 0.05, 100), transform: { position: { x: -0.032, y: 1.5, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } } },
          { eye: 'right', projectionMatrix: makeOpenGlAsymmetricProj(-0.9, 1, -1, 1, 0.05, 100), transform: { position: { x: 0.032, y: 1.5, z: 0 }, orientation: { x: 0, y: 0, z: 0, w: 1 } } }
        ]
      })
    });
    assert.equal(capturedEyes.length, 2);
    assert.equal(capturedEyes[0].baseArrayLayer, 0);
    assert.equal(capturedEyes[1].baseArrayLayer, 1, 'Right eye MUST render to array layer 1 on Meta Quest!');
    assert.equal(capturedEyes[0].preserve, false);
    assert.equal(capturedEyes[1].preserve, false, 'Independent texture-array layer 1 MUST clear (preserve=false)');
    assert.equal(capturedEyes[1].colorFormat, 'rgba8unorm-srgb');
    assert.equal(capturedEyes[0].refSpaceType, 'local-floor');
    assert.equal(bridge.getState().refSpaceType, 'local-floor');
    assert.equal(createdDescs[0].baseArrayLayer, 0);
    assert.equal(createdDescs[1].baseArrayLayer, 1);
    assert.equal(createdDescs[1].dimension, '2d');
    await bridge.exitXr();
  } finally {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: prevNav });
    globalThis.XRGPUBinding = prevBinding;
  }
});

test('Asymmetric WebXR frustum_xy sky/volume ray reconstruction matches exact composeXrRigEyeTransform VP projection', () => {
  const projL = makeOpenGlAsymmetricProj(-1.14, 0.82, -0.92, 1.04, 0.1, 500);
  const yaw = 0.55;
  const eye = composeXrRigEyeTransform({
    rigOrigin: [3.2, 1.1, -4.5],
    rigQuat: [0, Math.sin(yaw * 0.5), 0, Math.cos(yaw * 0.5)],
    rigScale: 1.0,
    xrEyeView: {
      projectionMatrix: projL,
      transform: { position: { x: -0.032, y: 1.6, z: 0.1 }, orientation: { x: 0.12, y: -0.22, z: 0.08, w: 0.964 } }
    },
    reversedZ: true,
    nearOverride: 0.25
  });
  const f = eye.frustum;
  const halfTanX = 0.5 * (f.tanRight - f.tanLeft);
  const halfTanY = 0.5 * (f.tanTop - f.tanBottom);
  const centerTanX = 0.5 * (f.tanRight + f.tanLeft);
  const centerTanY = 0.5 * (f.tanTop + f.tanBottom);

  for (const [nx, ny] of [[-0.85, -0.6], [0, 0], [0.75, 0.9], [-0.3, 0.45]]) {
    const tx = nx * halfTanX + centerTanX;
    const ty = ny * halfTanY + centerTanY;
    const dx = eye.forward[0] + eye.right[0] * tx + eye.up[0] * ty;
    const dy = eye.forward[1] + eye.right[1] * tx + eye.up[1] * ty;
    const dz = eye.forward[2] + eye.right[2] * tx + eye.up[2] * ty;
    const pt = [eye.eye[0] + dx * 50, eye.eye[1] + dy * 50, eye.eye[2] + dz * 50];
    const [px, py] = projectPt(eye.vp, pt);
    assert.ok(Math.abs(px - nx) < 1e-4 && Math.abs(py - ny) < 1e-4,
      `Asymmetric ray at NDC (${nx},${ny}) reprojected to (${px.toFixed(5)},${py.toFixed(5)})`);
  }
});

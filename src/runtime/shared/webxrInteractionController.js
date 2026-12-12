// Unified First-Class WebXR 6-DOF Controller, Hand-Tracking Pinch, Haptics,
// Two-Hand Manipulation & Diegetic 3D WebGPU Overlay Controller
// (`src/runtime/shared/webxrInteractionController.js`).
//
// Shared across BOTH ULG 3D Material Workshop (`workshop.html`) and ULG Universes (`universes.html`).

import { xrQuatRotateVec } from './webxrWebGpuBridge.js';

const PINCH_ON_DIST_M = 0.024;
const PINCH_OFF_DIST_M = 0.036;

function qMul(a, b) {
  return [
    a[3] * b[0] + b[3] * a[0] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] + b[3] * a[1] + a[2] * b[0] - a[0] * b[2],
    a[3] * b[2] + b[3] * a[2] + a[0] * b[1] - a[1] * b[0],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
  ];
}

function qNorm(q) {
  const l = Math.hypot(q[0], q[1], q[2], q[3]);
  return l > 1e-8 ? [q[0] / l, q[1] / l, q[2] / l, q[3] / l] : [0, 0, 0, 1];
}

function transformPoseToWorld(xrPose, rigOrigin, rigQuat, rigScale) {
  if (!xrPose || !xrPose.transform) return null;
  const p = xrPose.transform.position;
  const o = xrPose.transform.orientation;
  const qRig = qNorm(rigQuat);
  const qLoc = qNorm([o.x || 0, o.y || 0, o.z || 0, Number.isFinite(o.w) ? o.w : 1]);
  const s = Math.max(1e-4, Number(rigScale) || 1.0);
  const off = xrQuatRotateVec(qRig, [p.x * s, p.y * s, p.z * s]);
  const pos = [rigOrigin[0] + off[0], rigOrigin[1] + off[1], rigOrigin[2] + off[2]];
  const quat = qNorm(qMul(qRig, qLoc));
  const dir = xrQuatRotateVec(quat, [0, 0, -1]);
  const right = xrQuatRotateVec(quat, [1, 0, 0]);
  const up = xrQuatRotateVec(quat, [0, 1, 0]);
  return { pos, quat, dir, right, up };
}

function emptyHandState(handedness) {
  return {
    handedness,
    connected: false,
    isHand: false,
    rayOrigin: null,
    rayDir: null,
    rayQuat: null,
    gripPos: null,
    gripQuat: null,
    trigger: 0,
    triggerDown: false,
    triggerPressed: false,
    triggerReleased: false,
    squeeze: 0,
    squeezeDown: false,
    squeezePressed: false,
    squeezeReleased: false,
    primaryDown: false,
    primaryPressed: false,
    secondaryDown: false,
    secondaryPressed: false,
    thumbstick: [0, 0],
    pinchActive: false,
    pinchPressed: false,
    pinchReleased: false,
    pinchPos: null,
    handJoints: [],
    inputSource: null
  };
}

export function createWebXrInteractionController({
  radialItems = ['Body', 'Face', 'Edge', 'Vert', 'Extrude', 'Inset', 'Smooth', 'Sim'],
  rayLengthM = 4.0
} = {}) {
  const prevState = {
    left: emptyHandState('left'),
    right: emptyHandState('right')
  };
  let prevTwoHand = null; // { dist, yaw, mid }
  let radialMenuOpen = false;
  let radialHoverIdx = -1;
  let lastSnapshot = {
    left: emptyHandState('left'),
    right: emptyHandState('right'),
    twoHand: { active: false, scaleRatio: 1.0, deltaYaw: 0.0, deltaMid: [0, 0, 0] },
    radialMenuOpen: false,
    radialHoverIdx: -1
  };

  function pulseHaptic(handedness, intensity = 0.45, durationMs = 24) {
    const h = lastSnapshot[handedness];
    const gp = h?.inputSource?.gamepad;
    const act = gp?.hapticActuators?.[0];
    if (act && typeof act.pulse === 'function') {
      try { void act.pulse(Math.max(0, Math.min(1, intensity)), Math.max(5, Math.min(200, durationMs))); } catch {}
    }
  }

  function sampleInputSource(src, frame, refSpace, rigOrigin, rigQuat, rigScale, prev) {
    const handedness = src.handedness === 'left' ? 'left' : 'right';
    const next = emptyHandState(handedness);
    next.connected = true;
    next.inputSource = src;

    const rayPose = src.targetRaySpace ? frame.getPose(src.targetRaySpace, refSpace) : null;
    const rayW = transformPoseToWorld(rayPose, rigOrigin, rigQuat, rigScale);
    if (rayW) {
      next.rayOrigin = rayW.pos;
      next.rayDir = rayW.dir;
      next.rayQuat = rayW.quat;
    }

    const gripPose = src.gripSpace ? frame.getPose(src.gripSpace, refSpace) : null;
    const gripW = transformPoseToWorld(gripPose, rigOrigin, rigQuat, rigScale);
    if (gripW) {
      next.gripPos = gripW.pos;
      next.gripQuat = gripW.quat;
    } else if (rayW) {
      next.gripPos = [...rayW.pos];
      next.gripQuat = [...rayW.quat];
    }

    // Standard XR Gamepad inputs
    const gp = src.gamepad;
    if (gp) {
      const btns = gp.buttons || [];
      const axes = gp.axes || [];
      next.trigger = Number(btns[0]?.value) || (btns[0]?.pressed ? 1 : 0);
      next.triggerDown = Boolean(btns[0]?.pressed || next.trigger > 0.55);
      next.squeeze = Number(btns[1]?.value) || (btns[1]?.pressed ? 1 : 0);
      next.squeezeDown = Boolean(btns[1]?.pressed || next.squeeze > 0.55);
      next.primaryDown = Boolean(btns[4]?.pressed);
      next.secondaryDown = Boolean(btns[5]?.pressed);
      const ax = axes.length >= 4 ? axes[2] : (axes[0] || 0);
      const ay = axes.length >= 4 ? axes[3] : (axes[1] || 0);
      next.thumbstick = [
        Math.abs(ax) > 0.08 ? ax : 0,
        Math.abs(ay) > 0.08 ? ay : 0
      ];
    }

    // WebXR Hand-Tracking pinch & joint skeleton
    if (src.hand && typeof frame.getJointPose === 'function') {
      next.isHand = true;
      const jointNames = [
        'wrist', 'thumb-metacarpal', 'thumb-tip',
        'index-finger-metacarpal', 'index-finger-tip',
        'middle-finger-tip', 'ring-finger-tip', 'pinky-finger-tip'
      ];
      let thumbPos = null;
      let indexPos = null;
      for (const jn of jointNames) {
        const jSpace = src.hand.get?.(jn);
        if (!jSpace) continue;
        const jp = frame.getJointPose(jSpace, refSpace);
        const jw = transformPoseToWorld(jp, rigOrigin, rigQuat, rigScale);
        if (jw) {
          next.handJoints.push({ name: jn, pos: jw.pos, radius: (jp.radius || 0.008) * Math.max(1e-4, rigScale) });
          if (jn === 'thumb-tip') thumbPos = jw.pos;
          if (jn === 'index-finger-tip') indexPos = jw.pos;
        }
      }
      if (thumbPos && indexPos) {
        const d = Math.hypot(thumbPos[0] - indexPos[0], thumbPos[1] - indexPos[1], thumbPos[2] - indexPos[2]);
        const thresh = prev.pinchActive ? (PINCH_OFF_DIST_M * Math.max(1e-4, rigScale)) : (PINCH_ON_DIST_M * Math.max(1e-4, rigScale));
        next.pinchActive = d <= thresh;
        next.pinchPos = [
          0.5 * (thumbPos[0] + indexPos[0]),
          0.5 * (thumbPos[1] + indexPos[1]),
          0.5 * (thumbPos[2] + indexPos[2])
        ];
        if (next.pinchActive) {
          next.trigger = 1;
          next.triggerDown = true;
        }
      }
    }

    next.triggerPressed = next.triggerDown && !prev.triggerDown;
    next.triggerReleased = !next.triggerDown && prev.triggerDown;
    next.squeezePressed = next.squeezeDown && !prev.squeezeDown;
    next.squeezeReleased = !next.squeezeDown && prev.squeezeDown;
    next.primaryPressed = next.primaryDown && !prev.primaryDown;
    next.secondaryPressed = next.secondaryDown && !prev.secondaryDown;
    next.pinchPressed = next.pinchActive && !prev.pinchActive;
    next.pinchReleased = !next.pinchActive && prev.pinchActive;
    return next;
  }

  function update(frame, refSpace, xrSession, {
    rigOrigin = [0, 0, 0],
    rigQuat = [0, 0, 0, 1],
    rigScale = 1.0
  } = {}) {
    const left = emptyHandState('left');
    const right = emptyHandState('right');
    const sources = xrSession?.inputSources ? Array.from(xrSession.inputSources) : [];

    for (const src of sources) {
      if (src.handedness === 'left') {
        Object.assign(left, sampleInputSource(src, frame, refSpace, rigOrigin, rigQuat, rigScale, prevState.left));
      } else {
        Object.assign(right, sampleInputSource(src, frame, refSpace, rigOrigin, rigQuat, rigScale, prevState.right));
      }
    }

    // Toggle diegetic wrist radial menu with left secondary button (Y)
    if (left.secondaryPressed) {
      radialMenuOpen = !radialMenuOpen;
      pulseHaptic('left', 0.35, 18);
    }

    // Two-hand grip/pinch zoom + rotate + pan gesture
    const twoHand = { active: false, scaleRatio: 1.0, deltaYaw: 0.0, deltaMid: [0, 0, 0] };
    const lGrip = left.connected && (left.squeezeDown || left.pinchActive) ? (left.pinchPos || left.gripPos) : null;
    const rGrip = right.connected && (right.squeezeDown || right.pinchActive) ? (right.pinchPos || right.gripPos) : null;
    if (lGrip && rGrip) {
      const dx = rGrip[0] - lGrip[0];
      const dy = rGrip[1] - lGrip[1];
      const dz = rGrip[2] - lGrip[2];
      const dist = Math.max(0.02, Math.hypot(dx, dy, dz));
      const yaw = Math.atan2(dz, dx);
      const mid = [0.5 * (lGrip[0] + rGrip[0]), 0.5 * (lGrip[1] + rGrip[1]), 0.5 * (lGrip[2] + rGrip[2])];
      if (prevTwoHand) {
        let dYaw = yaw - prevTwoHand.yaw;
        if (dYaw > Math.PI) dYaw -= Math.PI * 2;
        if (dYaw < -Math.PI) dYaw += Math.PI * 2;
        twoHand.active = true;
        twoHand.scaleRatio = Math.max(0.5, Math.min(2.0, dist / Math.max(0.02, prevTwoHand.dist)));
        twoHand.deltaYaw = dYaw;
        twoHand.deltaMid = [mid[0] - prevTwoHand.mid[0], mid[1] - prevTwoHand.mid[1], mid[2] - prevTwoHand.mid[2]];
      }
      prevTwoHand = { dist, yaw, mid };
    } else {
      prevTwoHand = null;
    }

    // Check right ray hover against diegetic left-wrist radial menu when open
    radialHoverIdx = -1;
    if (radialMenuOpen && left.gripPos && left.gripQuat && right.rayOrigin && right.rayDir) {
      const mCenter = left.gripPos;
      const mNorm = xrQuatRotateVec(left.gripQuat, [0, 1, 0]);
      const denom = right.rayDir[0] * mNorm[0] + right.rayDir[1] * mNorm[1] + right.rayDir[2] * mNorm[2];
      if (Math.abs(denom) > 1e-4) {
        const diff = [mCenter[0] - right.rayOrigin[0], mCenter[1] - right.rayOrigin[1], mCenter[2] - right.rayOrigin[2]];
        const t = (diff[0] * mNorm[0] + diff[1] * mNorm[1] + diff[2] * mNorm[2]) / denom;
        if (t > 0.02 && t < 2.0) {
          const hit = [
            right.rayOrigin[0] + right.rayDir[0] * t - mCenter[0],
            right.rayOrigin[1] + right.rayDir[1] * t - mCenter[1],
            right.rayOrigin[2] + right.rayDir[2] * t - mCenter[2]
          ];
          const uA = xrQuatRotateVec(left.gripQuat, [1, 0, 0]);
          const vA = xrQuatRotateVec(left.gripQuat, [0, 0, -1]);
          const lx = hit[0] * uA[0] + hit[1] * uA[1] + hit[2] * uA[2];
          const ly = hit[0] * vA[0] + hit[1] * vA[1] + hit[2] * vA[2];
          const r = Math.hypot(lx, ly);
          if (r > 0.03 * rigScale && r < 0.22 * rigScale) {
            let ang = Math.atan2(ly, lx);
            if (ang < 0) ang += Math.PI * 2;
            radialHoverIdx = Math.floor((ang / (Math.PI * 2)) * radialItems.length) % radialItems.length;
          }
        }
      }
    }

    prevState.left = left;
    prevState.right = right;
    lastSnapshot = {
      left,
      right,
      twoHand,
      radialMenuOpen,
      radialHoverIdx,
      radialSelectedItem: (radialHoverIdx >= 0 && right.triggerPressed) ? radialItems[radialHoverIdx] : null
    };
    return lastSnapshot;
  }

  /**
   * Build 3D world-space colored overlay geometry (`lines` & `tris`, 7 floats/vert: xyz + rgba)
   * for controller laser rays, grip crosshairs, hand-tracking joint skeletons, and the diegetic radial wheel!
   */
  function buildXrOverlayGeometry({ rigScale = 1.0 } = {}) {
    const lines = [];
    const tris = [];
    const s = Math.max(1e-4, Number(rigScale) || 1.0);

    const pushLine = (a, b, r, g, bl, al) => {
      lines.push(a[0], a[1], a[2], r, g, bl, al, b[0], b[1], b[2], r, g, bl, al);
    };
    const pushTri = (a, b, c, r, g, bl, al) => {
      tris.push(
        a[0], a[1], a[2], r, g, bl, al,
        b[0], b[1], b[2], r, g, bl, al,
        c[0], c[1], c[2], r, g, bl, al
      );
    };

    for (const h of [lastSnapshot.left, lastSnapshot.right]) {
      if (!h.connected) continue;
      const isLeft = h.handedness === 'left';
      const rayCol = h.triggerDown
        ? [1.0, 0.72, 0.14, 0.98]
        : (isLeft ? [0.24, 0.88, 1.0, 0.85] : [0.32, 0.96, 0.72, 0.85]);

      if (h.rayOrigin && h.rayDir) {
        const len = rayLengthM * s;
        const end = [
          h.rayOrigin[0] + h.rayDir[0] * len,
          h.rayOrigin[1] + h.rayDir[1] * len,
          h.rayOrigin[2] + h.rayDir[2] * len
        ];
        pushLine(h.rayOrigin, end, rayCol[0], rayCol[1], rayCol[2], rayCol[3]);
      }

      if (h.gripPos && h.gripQuat) {
        const axLen = 0.055 * s;
        const rx = xrQuatRotateVec(h.gripQuat, [axLen, 0, 0]);
        const ry = xrQuatRotateVec(h.gripQuat, [0, axLen, 0]);
        const rz = xrQuatRotateVec(h.gripQuat, [0, 0, -axLen]);
        pushLine(h.gripPos, [h.gripPos[0] + rx[0], h.gripPos[1] + rx[1], h.gripPos[2] + rx[2]], 1.0, 0.3, 0.3, 0.9);
        pushLine(h.gripPos, [h.gripPos[0] + ry[0], h.gripPos[1] + ry[1], h.gripPos[2] + ry[2]], 0.3, 1.0, 0.5, 0.9);
        pushLine(h.gripPos, [h.gripPos[0] + rz[0], h.gripPos[1] + rz[1], h.gripPos[2] + rz[2]], 0.3, 0.7, 1.0, 0.9);
      }

      if (h.handJoints.length > 0) {
        const wrist = h.handJoints.find((j) => j.name === 'wrist');
        for (const j of h.handJoints) {
          if (wrist && j !== wrist) {
            pushLine(wrist.pos, j.pos, 0.45, 0.92, 0.84, 0.85);
          }
          const r = Math.max(0.008 * s, j.radius);
          pushLine([j.pos[0] - r, j.pos[1], j.pos[2]], [j.pos[0] + r, j.pos[1], j.pos[2]], 1.0, 0.9, 0.4, 0.95);
        }
      }
    }

    // Diegetic 3D wrist radial tool wheel
    if (radialMenuOpen && lastSnapshot.left.gripPos && lastSnapshot.left.gripQuat) {
      const c = lastSnapshot.left.gripPos;
      const uA = xrQuatRotateVec(lastSnapshot.left.gripQuat, [1, 0, 0]);
      const vA = xrQuatRotateVec(lastSnapshot.left.gripQuat, [0, 0, -1]);
      const nSec = radialItems.length;
      const rIn = 0.045 * s;
      const rOut = 0.175 * s;
      const pt = (r, ang) => [
        c[0] + uA[0] * Math.cos(ang) * r + vA[0] * Math.sin(ang) * r,
        c[1] + uA[1] * Math.cos(ang) * r + vA[1] * Math.sin(ang) * r,
        c[2] + uA[2] * Math.cos(ang) * r + vA[2] * Math.sin(ang) * r
      ];
      for (let i = 0; i < nSec; i += 1) {
        const a0 = (i / nSec) * Math.PI * 2 + 0.03;
        const a1 = ((i + 1) / nSec) * Math.PI * 2 - 0.03;
        const hover = i === radialHoverIdx;
        const col = hover ? [0.98, 0.64, 0.16, 0.72] : [0.16, 0.74, 0.62, 0.42];
        const p0 = pt(rIn, a0), p1 = pt(rOut, a0), p2 = pt(rOut, a1), p3 = pt(rIn, a1);
        pushTri(p0, p1, p2, col[0], col[1], col[2], col[3]);
        pushTri(p0, p2, p3, col[0], col[1], col[2], col[3]);
        pushLine(p1, p2, 0.85, 0.98, 0.94, 0.9);
      }
    }

    if (lines.length === 0 && tris.length === 0) return null;
    return { lines: new Float32Array(lines), tris: new Float32Array(tris) };
  }

  return {
    update,
    pulseHaptic,
    buildXrOverlayGeometry,
    getSnapshot: () => lastSnapshot,
    setRadialMenuOpen: (v) => { radialMenuOpen = Boolean(v); },
    isRadialMenuOpen: () => radialMenuOpen
  };
}

// Unified First-Class WebXR 6-DOF Controller, Head-Relative Locomotion,
// World-in-Hand 1H/2H Grab, Comfort Snap-Turn, Hand-Tracking Pinch, Haptics,
// & Diegetic 3D Controller / Hit-Clamped Laser Overlay Controller
// (`src/runtime/shared/webxrInteractionController.js`).
//
// Shared across BOTH ULG 3D Material Workshop (`workshop.html`) and ULG Universes (`universes.html`).

import { xrQuatRotateVec } from './webxrWebGpuBridge.js';

const PINCH_ON_DIST_M = 0.024;
const PINCH_OFF_DIST_M = 0.036;
const SNAP_TURN_ANGLE_RAD = Math.PI / 6; // 30° comfort snap-turn
const SNAP_TURN_ON_THRESH = 0.62;
const SNAP_TURN_OFF_THRESH = 0.32;
const SNAP_TURN_REPEAT_MS = 340;

export function xrQuatMul(a, b) {
  return [
    a[3] * b[0] + b[3] * a[0] + a[1] * b[2] - a[2] * b[1],
    a[3] * b[1] + b[3] * a[1] + a[2] * b[0] - a[0] * b[2],
    a[3] * b[2] + b[3] * a[2] + a[0] * b[1] - a[1] * b[0],
    a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]
  ];
}

export function xrQuatInv(q) {
  const n2 = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3];
  if (n2 < 1e-10) return [0, 0, 0, 1];
  return [-q[0] / n2, -q[1] / n2, -q[2] / n2, q[3] / n2];
}

export function xrQuatNorm(q) {
  const l = Math.hypot(q[0], q[1], q[2], q[3]);
  return l > 1e-8 ? [q[0] / l, q[1] / l, q[2] / l, q[3] / l] : [0, 0, 0, 1];
}

function transformPoseToWorld(xrPose, rigOrigin, rigQuat, rigScale) {
  if (!xrPose || !xrPose.transform) return null;
  const p = xrPose.transform.position;
  const o = xrPose.transform.orientation;
  const qRig = xrQuatNorm(rigQuat);
  const qLoc = xrQuatNorm([o.x || 0, o.y || 0, o.z || 0, Number.isFinite(o.w) ? o.w : 1]);
  const s = Math.max(1e-4, Number(rigScale) || 1.0);
  const localPos = [p.x || 0, p.y || 0, p.z || 0];
  const off = xrQuatRotateVec(qRig, [localPos[0] * s, localPos[1] * s, localPos[2] * s]);
  const pos = [rigOrigin[0] + off[0], rigOrigin[1] + off[1], rigOrigin[2] + off[2]];
  const quat = xrQuatNorm(xrQuatMul(qRig, qLoc));
  const dir = xrQuatRotateVec(quat, [0, 0, -1]);
  const right = xrQuatRotateVec(quat, [1, 0, 0]);
  const up = xrQuatRotateVec(quat, [0, 1, 0]);
  return { pos, localPos, quat, localQuat: qLoc, dir, right, up };
}

function normalizeFlatXZ(v, fallback = [0, 0, -1]) {
  const l = Math.hypot(v[0], v[2]);
  return l > 1e-5 ? [v[0] / l, 0, v[2] / l] : [...fallback];
}

function emptyHandState(handedness) {
  return {
    handedness,
    connected: false,
    isHand: false,
    rayOrigin: null,
    rayDir: null,
    rayQuat: null,
    rayLocalOrigin: null,
    rayLocalQuat: null,
    gripPos: null,
    gripLocalPos: null,
    gripQuat: null,
    gripLocalQuat: null,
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
  rayLengthM = 4.0,
  initialTurnMode = 'snap'
} = {}) {
  const prevState = {
    left: emptyHandState('left'),
    right: emptyHandState('right')
  };
  let prevTwoHand = null; // { dist, yaw, mid, localDist, localYaw, localMid }
  let prevOneHandGrab = null; // { hand, localPos }
  let radialMenuOpen = false;
  let radialHoverIdx = -1;
  let turnMode = initialTurnMode === 'smooth' ? 'smooth' : 'snap';
  let snapTurnLatchedDir = 0;
  let snapTurnLastMs = 0;

  let lastSnapshot = {
    head: {
      pos: [0, 1.5, 0],
      quat: [0, 0, 0, 1],
      forward: [0, 0, -1],
      right: [1, 0, 0],
      up: [0, 1, 0],
      forwardFlat: [0, 0, -1],
      rightFlat: [1, 0, 0],
      localPos: [0, 1.5, 0],
      localQuat: [0, 0, 0, 1],
      localForwardFlat: [0, 0, -1],
      localRightFlat: [1, 0, 0]
    },
    left: emptyHandState('left'),
    right: emptyHandState('right'),
    twoHand: { active: false, scaleRatio: 1.0, deltaYaw: 0.0, deltaMid: [0, 0, 0] },
    worldGrab: { active: false, mode: 'none', deltaRigOrigin: [0, 0, 0], scaleRatio: 1.0, deltaYaw: 0.0 },
    turnMode,
    turnDeltaYawRad: 0,
    radialMenuOpen: false,
    radialHoverIdx: -1,
    radialSelectedItem: null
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
      next.rayLocalOrigin = rayW.localPos;
      next.rayLocalQuat = rayW.localQuat;
    }

    const gripPose = src.gripSpace ? frame.getPose(src.gripSpace, refSpace) : null;
    const gripW = transformPoseToWorld(gripPose, rigOrigin, rigQuat, rigScale);
    if (gripW) {
      next.gripPos = gripW.pos;
      next.gripLocalPos = gripW.localPos;
      next.gripQuat = gripW.quat;
      next.gripLocalQuat = gripW.localQuat;
    } else if (rayW) {
      next.gripPos = [...rayW.pos];
      next.gripLocalPos = [...rayW.localPos];
      next.gripQuat = [...rayW.quat];
      next.gripLocalQuat = [...rayW.localQuat];
    }

    // Standard XR Gamepad inputs (Quest Touch Plus: buttons 0=trigger, 1=grip, 4=A/X, 5=B/Y; axes[2,3]=thumbstick)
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
          next.handJoints.push({
            name: jn,
            pos: jw.pos,
            localPos: jw.localPos,
            localRadius: jp.radius || 0.008,
            radius: (jp.radius || 0.008) * Math.max(1e-4, rigScale)
          });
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
    rigScale = 1.0,
    headPose = null,
    dtSec = 1 / 72,
    nowMs = (typeof performance !== 'undefined' ? performance.now() : Date.now())
  } = {}) {
    const s = Math.max(1e-4, Number(rigScale) || 1.0);
    const qRig = xrQuatNorm(rigQuat);

    // Track true 6-DOF world AND rig-local headset basis for head-relative locomotion & cockpit-anchored UI!
    const hW = headPose?.transform ? transformPoseToWorld(headPose, rigOrigin, qRig, s) : null;
    const head = hW
      ? {
        pos: hW.pos,
        quat: hW.quat,
        forward: hW.dir,
        right: hW.right,
        up: hW.up,
        forwardFlat: normalizeFlatXZ(hW.dir, xrQuatRotateVec(qRig, [0, 0, -1])),
        rightFlat: normalizeFlatXZ(hW.right, xrQuatRotateVec(qRig, [1, 0, 0])),
        localPos: hW.localPos,
        localQuat: hW.localQuat,
        localForwardFlat: normalizeFlatXZ(xrQuatRotateVec(hW.localQuat, [0, 0, -1]), [0, 0, -1]),
        localRightFlat: normalizeFlatXZ(xrQuatRotateVec(hW.localQuat, [1, 0, 0]), [1, 0, 0])
      }
      : {
        pos: [rigOrigin[0], rigOrigin[1] + 1.5 * s, rigOrigin[2]],
        quat: qRig,
        forward: xrQuatRotateVec(qRig, [0, 0, -1]),
        right: xrQuatRotateVec(qRig, [1, 0, 0]),
        up: [0, 1, 0],
        forwardFlat: normalizeFlatXZ(xrQuatRotateVec(qRig, [0, 0, -1]), [0, 0, -1]),
        rightFlat: normalizeFlatXZ(xrQuatRotateVec(qRig, [1, 0, 0]), [1, 0, 0]),
        localPos: [0, 1.5, 0],
        localQuat: [0, 0, 0, 1],
        localForwardFlat: [0, 0, -1],
        localRightFlat: [1, 0, 0]
      };

    const left = emptyHandState('left');
    const right = emptyHandState('right');
    const sources = xrSession?.inputSources ? Array.from(xrSession.inputSources) : [];

    for (const src of sources) {
      if (src.handedness === 'left') {
        Object.assign(left, sampleInputSource(src, frame, refSpace, rigOrigin, qRig, s, prevState.left));
      } else {
        Object.assign(right, sampleInputSource(src, frame, refSpace, rigOrigin, qRig, s, prevState.right));
      }
    }

    // Toggle diegetic menu / VR tablet with left secondary button (Y)
    if (left.secondaryPressed) {
      radialMenuOpen = !radialMenuOpen;
      pulseHaptic('left', 0.35, 18);
    }

    // Comfort Snap-Turn (30° discrete ticks with hysteresis) or Smooth-Turn on right thumbstick X
    let turnDeltaYawRad = 0;
    const rx = right.thumbstick[0];
    if (turnMode === 'snap') {
      if (Math.abs(rx) >= SNAP_TURN_ON_THRESH) {
        const dir = rx > 0 ? 1 : -1;
        if (snapTurnLatchedDir !== dir || (nowMs - snapTurnLastMs) >= SNAP_TURN_REPEAT_MS) {
          turnDeltaYawRad = -dir * SNAP_TURN_ANGLE_RAD;
          snapTurnLatchedDir = dir;
          snapTurnLastMs = nowMs;
          pulseHaptic('right', 0.25, 12);
        }
      } else if (Math.abs(rx) <= SNAP_TURN_OFF_THRESH) {
        snapTurnLatchedDir = 0;
      }
    } else if (Math.abs(rx) > 0.06) {
      turnDeltaYawRad = -rx * 1.9 * Math.max(0.002, Math.min(0.1, dtSec));
    }

    // World-in-Hand 1-Hand & 2-Hand Grab (computed in rig-local physical room coordinates -> ZERO feedback jitter!)
    const twoHand = { active: false, scaleRatio: 1.0, deltaYaw: 0.0, deltaMid: [0, 0, 0] };
    const worldGrab = { active: false, mode: 'none', deltaRigOrigin: [0, 0, 0], scaleRatio: 1.0, deltaYaw: 0.0 };

    const lGrabbing = left.connected && (left.squeezeDown || left.pinchActive);
    const rGrabbing = right.connected && (right.squeezeDown || right.pinchActive);
    const lGrip = lGrabbing ? (left.pinchPos || left.gripPos) : null;
    const rGrip = rGrabbing ? (right.pinchPos || right.gripPos) : null;
    const lLoc = lGrabbing ? left.gripLocalPos : null;
    const rLoc = rGrabbing ? right.gripLocalPos : null;

    if (lGrip && rGrip) {
      prevOneHandGrab = null;
      const dx = rGrip[0] - lGrip[0];
      const dy = rGrip[1] - lGrip[1];
      const dz = rGrip[2] - lGrip[2];
      const dist = Math.max(0.02, Math.hypot(dx, dy, dz));
      const yaw = Math.atan2(dz, dx);
      const mid = [0.5 * (lGrip[0] + rGrip[0]), 0.5 * (lGrip[1] + rGrip[1]), 0.5 * (lGrip[2] + rGrip[2])];

      const ldx = (rLoc && lLoc) ? (rLoc[0] - lLoc[0]) : dx;
      const ldy = (rLoc && lLoc) ? (rLoc[1] - lLoc[1]) : dy;
      const ldz = (rLoc && lLoc) ? (rLoc[2] - lLoc[2]) : dz;
      const localDist = Math.max(0.02, Math.hypot(ldx, ldy, ldz));
      const localYaw = Math.atan2(ldz, ldx);
      const localMid = (rLoc && lLoc)
        ? [0.5 * (lLoc[0] + rLoc[0]), 0.5 * (lLoc[1] + rLoc[1]), 0.5 * (lLoc[2] + rLoc[2])]
        : mid;

      if (prevTwoHand) {
        let dYaw = localYaw - prevTwoHand.localYaw;
        if (dYaw > Math.PI) dYaw -= Math.PI * 2;
        if (dYaw < -Math.PI) dYaw += Math.PI * 2;
        const scaleRatio = Math.max(0.5, Math.min(2.0, localDist / Math.max(0.02, prevTwoHand.localDist)));
        twoHand.active = true;
        twoHand.scaleRatio = scaleRatio;
        twoHand.deltaYaw = dYaw;
        twoHand.deltaMid = [mid[0] - prevTwoHand.mid[0], mid[1] - prevTwoHand.mid[1], mid[2] - prevTwoHand.mid[2]];

        const dLocMid = [
          (localMid[0] - prevTwoHand.localMid[0]) * s,
          (localMid[1] - prevTwoHand.localMid[1]) * s,
          (localMid[2] - prevTwoHand.localMid[2]) * s
        ];
        const wOff = xrQuatRotateVec(qRig, dLocMid);
        worldGrab.active = true;
        worldGrab.mode = 'two-hand';
        worldGrab.deltaRigOrigin = [-wOff[0], -wOff[1], -wOff[2]];
        worldGrab.scaleRatio = scaleRatio;
        worldGrab.deltaYaw = dYaw;
      }
      prevTwoHand = { dist, yaw, mid, localDist, localYaw, localMid };
    } else {
      prevTwoHand = null;
      // 1-Hand World-in-Hand Grab (squeeze either left or right grip on open space!)
      const activeHand = (left.connected && left.squeezeDown && left.gripLocalPos)
        ? 'left'
        : ((right.connected && right.squeezeDown && right.gripLocalPos) ? 'right' : null);
      if (activeHand) {
        const curLoc = activeHand === 'left' ? left.gripLocalPos : right.gripLocalPos;
        if (prevOneHandGrab && prevOneHandGrab.hand === activeHand) {
          const dLoc = [
            (curLoc[0] - prevOneHandGrab.localPos[0]) * s,
            (curLoc[1] - prevOneHandGrab.localPos[1]) * s,
            (curLoc[2] - prevOneHandGrab.localPos[2]) * s
          ];
          const wOff = xrQuatRotateVec(qRig, dLoc);
          worldGrab.active = true;
          worldGrab.mode = 'one-hand';
          worldGrab.deltaRigOrigin = [-wOff[0], -wOff[1], -wOff[2]];
        }
        prevOneHandGrab = { hand: activeHand, localPos: [...curLoc] };
      } else {
        prevOneHandGrab = null;
      }
    }

    // Legacy wrist-hover calculation kept strictly for compatibility when caller uses legacy radial wheel
    radialHoverIdx = -1;
    if (radialMenuOpen && left.gripPos && left.gripQuat && right.rayOrigin && right.rayDir) {
      const mCenter = left.gripPos;
      const mNorm = xrQuatRotateVec(left.gripQuat, [0, 1, 0]);
      const denom = right.rayDir[0] * mNorm[0] + right.rayDir[1] * mNorm[1] + right.rayDir[2] * mNorm[2];
      if (Math.abs(denom) > 1e-4) {
        const diff = [mCenter[0] - right.rayOrigin[0], mCenter[1] - right.rayOrigin[1], mCenter[2] - right.rayOrigin[2]];
        const t = (diff[0] * mNorm[0] + diff[1] * mNorm[1] + diff[2] * mNorm[2]) / denom;
        if (t > 0.02 && t < 2.0 * s) {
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
          if (r > 0.03 * s && r < 0.22 * s) {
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
      head,
      rigQuat: qRig,
      left,
      right,
      twoHand,
      worldGrab,
      turnMode,
      turnDeltaYawRad,
      radialMenuOpen,
      radialHoverIdx,
      radialSelectedItem: (radialHoverIdx >= 0 && right.triggerPressed) ? radialItems[radialHoverIdx] : null
    };
    return lastSnapshot;
  }

  /**
   * Build 3D world-space colored overlay geometry (`lines` & `tris`, 7 floats/vert: xyz + rgba)
   * for stylized Quest-style controller shells, hit-clamped laser pointers, 3D cursor rings,
   * and hand-tracking joint skeletons!
   */
  function buildXrOverlayGeometry({
    rigScale = 1.0,
    leftHitDist = null,
    rightHitDist = null,
    rightHitPos = null,
    rightHitNormal = null,
    proximitySphere = null,
    bimanualRing = null,
    simToolFx = null,
    hideRadialWheel = false
  } = {}) {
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
    const pushRing = (center, uAxis, vAxis, rad, segs, col) => {
      for (let k = 0; k < segs; k += 1) {
        const a0 = (k / segs) * Math.PI * 2;
        const a1 = ((k + 1) / segs) * Math.PI * 2;
        const p0 = [
          center[0] + uAxis[0] * Math.cos(a0) * rad + vAxis[0] * Math.sin(a0) * rad,
          center[1] + uAxis[1] * Math.cos(a0) * rad + vAxis[1] * Math.sin(a0) * rad,
          center[2] + uAxis[2] * Math.cos(a0) * rad + vAxis[2] * Math.sin(a0) * rad
        ];
        const p1 = [
          center[0] + uAxis[0] * Math.cos(a1) * rad + vAxis[0] * Math.sin(a1) * rad,
          center[1] + uAxis[1] * Math.cos(a1) * rad + vAxis[1] * Math.sin(a1) * rad,
          center[2] + uAxis[2] * Math.cos(a1) * rad + vAxis[2] * Math.sin(a1) * rad
        ];
        pushLine(p0, p1, col[0], col[1], col[2], col[3]);
      }
    };

    for (const h of [lastSnapshot.left, lastSnapshot.right]) {
      if (!h.connected) continue;
      const isLeft = h.handedness === 'left';
      const activeCol = h.triggerDown
        ? [1.0, 0.78, 0.18, 0.98]
        : (h.squeezeDown
          ? [0.22, 0.92, 1.0, 0.95]
          : (isLeft ? [0.34, 0.82, 0.98, 0.88] : [0.28, 0.96, 0.72, 0.92]));

      // Hit-clamped laser pointer: keep right hand crisp & active; show left ray only when actively grabbing/firing!
      const showRay = !isLeft || leftHitDist !== null || h.squeezeDown || h.triggerDown;
      if (showRay && h.rayOrigin && h.rayDir) {
        const customHit = isLeft ? leftHitDist : rightHitDist;
        const maxLen = isLeft ? Math.min(rayLengthM * 0.35, 1.1) * s : rayLengthM * s;
        const len = Number.isFinite(customHit) && customHit > 0.01 ? Math.min(maxLen, customHit) : maxLen;
        const end = [
          h.rayOrigin[0] + h.rayDir[0] * len,
          h.rayOrigin[1] + h.rayDir[1] * len,
          h.rayOrigin[2] + h.rayDir[2] * len
        ];
        pushLine(h.rayOrigin, end, activeCol[0], activeCol[1], activeCol[2], activeCol[3]);
      }

      // Compact stylized 3D Touch Plus holographic controller grip + top thumbstick ring
      if (h.gripPos && h.gripQuat && !h.isHand) {
        const c = h.gripPos;
        const q = h.gripQuat;
        const xfm = (lx, ly, lz) => {
          const r = xrQuatRotateVec(q, [lx * s, ly * s, lz * s]);
          return [c[0] + r[0], c[1] + r[1], c[2] + r[2]];
        };
        const shellCol = [activeCol[0] * 0.45, activeCol[1] * 0.55, activeCol[2] * 0.65, 0.42];
        const edgeCol = [activeCol[0], activeCol[1], activeCol[2], 0.90];
        const tip = xfm(0, 0.008, -0.044);
        const tl = xfm(-0.014, 0.012, -0.010);
        const tr = xfm(0.014, 0.012, -0.010);
        const bl = xfm(-0.010, -0.032, 0.026);
        const br = xfm(0.010, -0.032, 0.026);
        const back = xfm(0, 0.005, 0.028);
        pushTri(tip, tl, tr, shellCol[0], shellCol[1], shellCol[2], shellCol[3]);
        pushTri(tl, bl, back, shellCol[0], shellCol[1], shellCol[2], shellCol[3]);
        pushTri(tr, back, br, shellCol[0], shellCol[1], shellCol[2], shellCol[3]);
        pushTri(tl, tr, back, activeCol[0] * 0.78, activeCol[1] * 0.78, activeCol[2] * 0.78, 0.55);
        pushLine(tip, tl, edgeCol[0], edgeCol[1], edgeCol[2], edgeCol[3]);
        pushLine(tip, tr, edgeCol[0], edgeCol[1], edgeCol[2], edgeCol[3]);
        pushLine(tl, tr, edgeCol[0], edgeCol[1], edgeCol[2], edgeCol[3]);
        pushLine(tl, bl, edgeCol[0], edgeCol[1], edgeCol[2], edgeCol[3]);
        pushLine(tr, br, edgeCol[0], edgeCol[1], edgeCol[2], edgeCol[3]);
        pushLine(bl, br, edgeCol[0], edgeCol[1], edgeCol[2], edgeCol[3]);
        const discC = xfm(0, 0.015, -0.008);
        const uA = xrQuatRotateVec(q, [1, 0, 0]);
        const vA = xrQuatRotateVec(q, [0, 0, -1]);
        pushRing(discC, uA, vA, 0.015 * s, 10, edgeCol);
      }

      // Hand-tracking joint skeleton + pinch ring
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

    // Crisp 3D glowing cursor reticle at right-hand ray hit point!
    if (Array.isArray(rightHitPos) && rightHitPos.length >= 3) {
      const n = Array.isArray(rightHitNormal) && rightHitNormal.length >= 3
        ? rightHitNormal
        : (lastSnapshot.right.rayDir ? [-lastSnapshot.right.rayDir[0], -lastSnapshot.right.rayDir[1], -lastSnapshot.right.rayDir[2]] : [0, 0, 1]);
      const upRef = Math.abs(n[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
      const uRaw = [
        upRef[1] * n[2] - upRef[2] * n[1],
        upRef[2] * n[0] - upRef[0] * n[2],
        upRef[0] * n[1] - upRef[1] * n[0]
      ];
      const uLen = Math.hypot(uRaw[0], uRaw[1], uRaw[2]) || 1;
      const uA = [uRaw[0] / uLen, uRaw[1] / uLen, uRaw[2] / uLen];
      const vA = [
        n[1] * uA[2] - n[2] * uA[1],
        n[2] * uA[0] - n[0] * uA[2],
        n[0] * uA[1] - n[1] * uA[0]
      ];
      const retCol = lastSnapshot.right.triggerDown ? [1.0, 0.82, 0.16, 0.98] : [0.98, 0.96, 0.45, 0.95];
      const hitDist = Number.isFinite(rightHitDist) ? rightHitDist : 1.0 * s;
      const rad = Math.max(0.012 * s, Math.min(0.065 * s, hitDist * 0.018));
      pushRing(rightHitPos, uA, vA, rad, 14, retCol);
    }

    // Gravity Sketch-inspired 3D Proximity Grab-Sphere around the right sculpting hand!
    if (proximitySphere && Array.isArray(proximitySphere.center) && proximitySphere.radius > 1e-4) {
      const c = proximitySphere.center;
      const r = proximitySphere.radius;
      const pCol = proximitySphere.color || (proximitySphere.active ? [1.0, 0.74, 0.14, 0.92] : [0.22, 0.98, 0.78, 0.80]);
      pushRing(c, [1, 0, 0], [0, 1, 0], r, 20, pCol);
      pushRing(c, [1, 0, 0], [0, 0, 1], r, 20, pCol);
      pushRing(c, [0, 1, 0], [0, 0, 1], r, 20, [pCol[0], pCol[1], pCol[2], pCol[3] * 0.8]);
      // Subtle center pinpoint bead
      const b = r * 0.18;
      pushLine([c[0] - b, c[1], c[2]], [c[0] + b, c[1], c[2]], pCol[0], pCol[1], pCol[2], 1.0);
      pushLine([c[0], c[1] - b, c[2]], [c[0], c[1] + b, c[2]], pCol[0], pCol[1], pCol[2], 1.0);
      pushLine([c[0], c[1], c[2] - b], [c[0], c[1], c[2] + b], pCol[0], pCol[1], pCol[2], 1.0);
    }

    // Gravity Sketch-inspired 2-Hand Bimanual Turntable & Pinch-Scale Ring connecting Left <-> Right grips!
    if (bimanualRing && Array.isArray(bimanualRing.leftPos) && Array.isArray(bimanualRing.rightPos)) {
      const lp = bimanualRing.leftPos;
      const rp = bimanualRing.rightPos;
      const mid = [(lp[0] + rp[0]) * 0.5, (lp[1] + rp[1]) * 0.5, (lp[2] + rp[2]) * 0.5];
      const span = Math.max(0.05 * s, Math.hypot(rp[0] - lp[0], rp[1] - lp[1], rp[2] - lp[2]));
      const ringCol = bimanualRing.color || [0.24, 0.96, 0.84, 0.92];
      const chordCol = [1.0, 0.84, 0.24, 0.96];
      pushLine(lp, rp, chordCol[0], chordCol[1], chordCol[2], chordCol[3]);
      pushRing(mid, [1, 0, 0], [0, 0, 1], span * 0.5, 28, ringCol);
      // 8 turntable compass ticks around the bimanual ring
      for (let k = 0; k < 8; k += 1) {
        const ang = (k / 8) * Math.PI * 2;
        const rIn = span * 0.44;
        const rOut = span * 0.56;
        pushLine(
          [mid[0] + Math.cos(ang) * rIn, mid[1], mid[2] + Math.sin(ang) * rIn],
          [mid[0] + Math.cos(ang) * rOut, mid[1], mid[2] + Math.sin(ang) * rOut],
          chordCol[0], chordCol[1], chordCol[2], 0.92
        );
      }
    }

    // Volumetric 3D Simulation Tool & Weapon Beam FX (Torch Flame Cone, Cryo Plume, Impulse Vector, EM/Antimatter Beam)
    if (simToolFx && Array.isArray(simToolFx.origin) && Array.isArray(simToolFx.hitPos)) {
      const o = simToolFx.origin;
      const h = simToolFx.hitPos;
      const dv = [h[0] - o[0], h[1] - o[1], h[2] - o[2]];
      const dist = Math.hypot(dv[0], dv[1], dv[2]);
      if (dist > 0.02) {
        const dir = [dv[0] / dist, dv[1] / dist, dv[2] / dist];
        const refUp = Math.abs(dir[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
        const uRaw = [
          refUp[1] * dir[2] - refUp[2] * dir[1],
          refUp[2] * dir[0] - refUp[0] * dir[2],
          refUp[0] * dir[1] - refUp[1] * dir[0]
        ];
        const ul = Math.hypot(uRaw[0], uRaw[1], uRaw[2]) || 1;
        const uA = [uRaw[0] / ul, uRaw[1] / ul, uRaw[2] / ul];
        const vA = [
          dir[1] * uA[2] - dir[2] * uA[1],
          dir[2] * uA[0] - dir[0] * uA[2],
          dir[0] * uA[1] - dir[1] * uA[0]
        ];
        const mode = simToolFx.mode;
        const phase = Number(simToolFx.timeSec) || 0;
        const pulse = 1.0 + 0.14 * Math.sin(phase * 18.0);
        const outerCol = mode === 2
          ? [1.0, 0.36, 0.06, 0.34] // 3000K Heat Torch outer crimson-orange flame
          : (mode === 3
            ? [0.24, 0.86, 1.0, 0.32] // 50K Cryo Freeze outer frost plume
            : (mode === 'antimatter'
              ? [0.96, 0.24, 0.88, 0.36]
              : (mode === 'laser' ? [0.20, 0.82, 1.0, 0.36] : [0.22, 0.96, 0.56, 0.30])));
        const coreCol = mode === 2
          ? [1.0, 0.94, 0.52, 0.72] // White-gold torch core
          : (mode === 3
            ? [0.82, 0.98, 1.0, 0.70]
            : (mode === 'antimatter'
              ? [1.0, 0.82, 1.0, 0.78]
              : (mode === 'laser' ? [0.78, 0.98, 1.0, 0.76] : [0.68, 1.0, 0.82, 0.68])));
        const rStart = 0.012 * s;
        const rEndOuter = (mode === 2 || mode === 3 ? 0.115 : 0.055) * s * pulse;
        const rEndCore = rEndOuter * 0.44;
        const segs = 12;
        const ringPt = (c, rad, ang) => [
          c[0] + (uA[0] * Math.cos(ang) + vA[0] * Math.sin(ang)) * rad,
          c[1] + (uA[1] * Math.cos(ang) + vA[1] * Math.sin(ang)) * rad,
          c[2] + (uA[2] * Math.cos(ang) + vA[2] * Math.sin(ang)) * rad
        ];
        for (let k = 0; k < segs; k += 1) {
          const a0 = (k / segs) * Math.PI * 2;
          const a1 = ((k + 1) / segs) * Math.PI * 2;
          // Outer volumetric cone
          const s0 = ringPt(o, rStart, a0), s1 = ringPt(o, rStart, a1);
          const e0 = ringPt(h, rEndOuter, a0), e1 = ringPt(h, rEndOuter, a1);
          pushTri(s0, e0, e1, outerCol[0], outerCol[1], outerCol[2], outerCol[3]);
          pushTri(s0, e1, s1, outerCol[0], outerCol[1], outerCol[2], outerCol[3]);
          // Inner bright plasma/cryo core cone
          const cs0 = ringPt(o, rStart * 0.45, a0), cs1 = ringPt(o, rStart * 0.45, a1);
          const ce0 = ringPt(h, rEndCore, a0), ce1 = ringPt(h, rEndCore, a1);
          pushTri(cs0, ce0, ce1, coreCol[0], coreCol[1], coreCol[2], coreCol[3]);
          pushTri(cs0, ce1, cs1, coreCol[0], coreCol[1], coreCol[2], coreCol[3]);
          // Crisp bright plasma rib lines (visible on both tri+line and line-only XR renderers!)
          if ((k & 1) === 0) {
            pushLine(s0, e0, outerCol[0], outerCol[1], outerCol[2], 0.90);
            pushLine(cs0, ce0, coreCol[0], coreCol[1], coreCol[2], 0.98);
          }
        }
        pushLine(o, h, coreCol[0], coreCol[1], coreCol[2], 1.0);
        // Impact shock rings around hitPos
        pushRing(h, uA, vA, rEndOuter * 1.15, 20, [coreCol[0], coreCol[1], coreCol[2], 0.92]);
        pushRing(h, uA, vA, rEndOuter * 0.62, 16, [outerCol[0], outerCol[1], outerCol[2], 0.96]);
      }
    }

    // Optional legacy wrist wheel (hidden automatically when the labeled 3D Spatial VR Tablet is active!)
    if (!hideRadialWheel && radialMenuOpen && lastSnapshot.left.gripPos && lastSnapshot.left.gripQuat) {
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

  /**
   * Re-project the current frame's head, controller rays/grips, and hand joints from their
   * rig-local `refSpace` poses into an updated post-movement `(rigOrigin, rigQuat, rigScale)`
   * so lasers, controller meshes, and spatial tablets render with zero 1-frame lag after
   * locomotion, snap-turns, world grabs, landings, or 40-OOM scale shifts.
   */
  function resyncRig({
    rigOrigin = [0, 0, 0],
    rigQuat = [0, 0, 0, 1],
    rigScale = 1.0
  } = {}) {
    const s = Math.max(1e-4, Number(rigScale) || 1.0);
    const qRig = xrQuatNorm(rigQuat);
    lastSnapshot.rigQuat = qRig;
    const projectPoint = (lp) => {
      const r = xrQuatRotateVec(qRig, [lp[0] * s, lp[1] * s, lp[2] * s]);
      return [rigOrigin[0] + r[0], rigOrigin[1] + r[1], rigOrigin[2] + r[2]];
    };

    const h = lastSnapshot.head;
    if (h && Array.isArray(h.localPos) && Array.isArray(h.localQuat)) {
      const hq = xrQuatNorm(xrQuatMul(qRig, h.localQuat));
      const hDir = xrQuatRotateVec(hq, [0, 0, -1]);
      const hRgt = xrQuatRotateVec(hq, [1, 0, 0]);
      const hUp = xrQuatRotateVec(hq, [0, 1, 0]);
      h.pos = projectPoint(h.localPos);
      h.quat = hq;
      h.forward = hDir;
      h.right = hRgt;
      h.up = hUp;
      h.forwardFlat = normalizeFlatXZ(hDir, xrQuatRotateVec(qRig, [0, 0, -1]));
      h.rightFlat = normalizeFlatXZ(hRgt, xrQuatRotateVec(qRig, [1, 0, 0]));
    }

    for (const hand of [lastSnapshot.left, lastSnapshot.right]) {
      if (!hand || !hand.connected) continue;
      if (Array.isArray(hand.rayLocalOrigin) && Array.isArray(hand.rayLocalQuat)) {
        const rq = xrQuatNorm(xrQuatMul(qRig, hand.rayLocalQuat));
        hand.rayOrigin = projectPoint(hand.rayLocalOrigin);
        hand.rayQuat = rq;
        hand.rayDir = xrQuatRotateVec(rq, [0, 0, -1]);
      }
      if (Array.isArray(hand.gripLocalPos) && Array.isArray(hand.gripLocalQuat)) {
        hand.gripPos = projectPoint(hand.gripLocalPos);
        hand.gripQuat = xrQuatNorm(xrQuatMul(qRig, hand.gripLocalQuat));
      }
      if (Array.isArray(hand.handJoints) && hand.handJoints.length > 0) {
        let thumbPos = null;
        let indexPos = null;
        for (const j of hand.handJoints) {
          if (Array.isArray(j.localPos)) {
            j.pos = projectPoint(j.localPos);
            j.radius = (j.localRadius || 0.008) * s;
            if (j.name === 'thumb-tip') thumbPos = j.pos;
            if (j.name === 'index-finger-tip') indexPos = j.pos;
          }
        }
        if (thumbPos && indexPos) {
          hand.pinchPos = [
            0.5 * (thumbPos[0] + indexPos[0]),
            0.5 * (thumbPos[1] + indexPos[1]),
            0.5 * (thumbPos[2] + indexPos[2])
          ];
        }
      }
    }
    return lastSnapshot;
  }

  return {
    update,
    resyncRig,
    pulseHaptic,
    buildXrOverlayGeometry,
    getSnapshot: () => lastSnapshot,
    setRadialMenuOpen: (v) => { radialMenuOpen = Boolean(v); },
    isRadialMenuOpen: () => radialMenuOpen,
    getTurnMode: () => turnMode,
    setTurnMode: (m) => { turnMode = m === 'smooth' ? 'smooth' : 'snap'; snapTurnLatchedDir = 0; }
  };
}

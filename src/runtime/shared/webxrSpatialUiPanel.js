// Shared Canonical WebGPU 3D Spatial Interactive VR UI Tablet
// (`src/runtime/shared/webxrSpatialUiPanel.js`).
//
// Renders a crisp, high-DPI (1024x640) interactive holographic control tablet directly
// into 3D WebGPU world space for native WebXR headsets (Meta Quest 3 XRGPUBinding,
// Vision Pro / XRWebGLLayer, and local IWER emulation) where 2D HTML DOM is invisible.
//
// Features:
//   - Tabbed VR layout with big ergonomic buttons, active state pills, live telemetry strip,
//     and controller legend (zero unlabeled shapes!).
//   - Two ergonomic dock modes: `'floating'` (pinned in 3D space with grabbable top bar)
//     and `'wrist'` (attached smoothly above the left controller/hand).
//   - Exact ray-quad intersection + live laser cursor dot + hover highlight + click dispatch.
//   - Guaranteed cross-platform WebGPU `writeTexture()` RGBA upload (zero SharedImage quirks).
//   - Supports BOTH Standard-Z (Workshop) and Reversed-Z / Reversed-Log-Depth (Universes).

import { xrQuatRotateVec } from './webxrWebGpuBridge.js';

export const SPATIAL_PANEL_TEX_W = 1024;
export const SPATIAL_PANEL_TEX_H = 640;
export const SPATIAL_PANEL_ASPECT = SPATIAL_PANEL_TEX_W / SPATIAL_PANEL_TEX_H; // 1.6

const GPU_BUF = Object.freeze({ UNIFORM: 0x0040, COPY_DST: 0x0008 });
const GPU_TEX = Object.freeze({ COPY_DST: 0x0002, TEXTURE_BINDING: 0x0004 });

function v3Sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
function v3Add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
function v3Scale(a, s) { return [a[0] * s, a[1] * s, a[2] * s]; }
function v3Dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function v3Cross(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}
function v3Norm(a, fallback = [0, 0, 1]) {
  const l = Math.hypot(a[0], a[1], a[2]);
  return l > 1e-6 ? [a[0] / l, a[1] / l, a[2] / l] : [...fallback];
}

/**
 * Compute an ergonomic 3D world-space panel pose (`center`, `right`, `up`, `normal`, `width`, `height`)
 * either floating comfortably in front of the user's headset or docked above the left wrist.
 */
export function computeSpatialPanelPose({
  dockMode = 'floating',
  headPos = [0, 1.5, 0],
  headForwardFlat = [0, 0, -1],
  headRightFlat = [1, 0, 0],
  leftGripPos = null,
  leftGripQuat = null,
  rigScale = 1.0,
  sideOffset = -0.18,
  distanceM = 1.12,
  dropM = 0.20,
  widthM = 0.58
} = {}) {
  const s = Math.max(1e-3, Number(rigScale) || 1.0);
  if (dockMode === 'wrist' && Array.isArray(leftGripPos) && Array.isArray(leftGripQuat)) {
    const wM = widthM * 0.62 * s;
    const hM = wM / SPATIAL_PANEL_ASPECT;
    const uLift = xrQuatRotateVec(leftGripQuat, [0, 0.13 * s, -0.04 * s]);
    const center = v3Add(leftGripPos, uLift);
    const toHead = v3Norm(v3Sub(headPos, center), [0, 0, 1]);
    const worldUp = [0, 1, 0];
    let right = v3Cross(worldUp, toHead);
    if (Math.hypot(right[0], right[1], right[2]) < 1e-4) {
      right = xrQuatRotateVec(leftGripQuat, [1, 0, 0]);
    }
    right = v3Norm(right, [1, 0, 0]);
    const up = v3Norm(v3Cross(toHead, right), [0, 1, 0]);
    const normal = v3Norm(v3Cross(right, up), toHead);
    return { center, right, up, normal, width: wM, height: hM };
  }

  const fwd = v3Norm([headForwardFlat[0], 0, headForwardFlat[2]], [0, 0, -1]);
  const rgt = v3Norm([headRightFlat[0], 0, headRightFlat[2]], [1, 0, 0]);
  const wM = widthM * s;
  const hM = wM / SPATIAL_PANEL_ASPECT;
  const center = [
    headPos[0] + fwd[0] * (distanceM * s) + rgt[0] * (sideOffset * s),
    headPos[1] - dropM * s,
    headPos[2] + fwd[2] * (distanceM * s) + rgt[2] * (sideOffset * s)
  ];
  // Angle cleanly toward viewer's eyes (+gentle upward tilt so reading below eye level is crisp!)
  const toHead = v3Norm(v3Sub(headPos, center), [-fwd[0], 0.15, -fwd[2]]);
  const right = v3Norm(v3Cross([0, 1, 0], toHead), rgt);
  const up = v3Norm(v3Cross(toHead, right), [0, 1, 0]);
  const normal = v3Norm(v3Cross(right, up), toHead);
  return { center, right, up, normal, width: wM, height: hM };
}

/**
 * Exact ray-quad intersection against a 3D Spatial VR Panel (`u, v` in `[0, 1]`, `v = 0` top).
 */
export function raycastSpatialPanel(pose, rayOrigin, rayDir, { maxDist = 12.0 } = {}) {
  if (!pose || !Array.isArray(rayOrigin) || !Array.isArray(rayDir)) return null;
  const denom = v3Dot(rayDir, pose.normal);
  if (Math.abs(denom) < 1e-5) return null;
  const diff = v3Sub(pose.center, rayOrigin);
  const t = v3Dot(diff, pose.normal) / denom;
  if (!Number.isFinite(t) || t <= 0.02 || t > maxDist) return null;

  const worldPos = v3Add(rayOrigin, v3Scale(rayDir, t));
  const rel = v3Sub(worldPos, pose.center);
  const lx = v3Dot(rel, pose.right);
  const ly = v3Dot(rel, pose.up);
  const u = lx / Math.max(1e-5, pose.width) + 0.5;
  const v = 0.5 - ly / Math.max(1e-5, pose.height); // v=0 top, v=1 bottom
  if (u < 0 || u > 1 || v < 0 || v > 1) return null;

  return {
    hit: true,
    dist: t,
    worldPos,
    normal: denom < 0 ? [...pose.normal] : v3Scale(pose.normal, -1),
    u,
    v
  };
}

/**
 * Pure-JS interactive layout & state controller for the 3D Spatial VR Tablet.
 * Builds normalized hitboxes, handles hover/click/drag-bar, and paints a high-DPI 2D canvas.
 */
export function createSpatialUiPanelController({
  title = 'ULG VR CONTROL',
  accentHex = '#38bdf8',
  tabs = [],
  initialOpen = true,
  initialDockMode = 'floating',
  defaultSideOffset = -0.32,
  defaultDistanceM = 0.94,
  defaultWidthM = 0.64
} = {}) {
  let open = Boolean(initialOpen);
  let dockMode = initialDockMode === 'wrist' ? 'wrist' : 'floating';
  let activeTabId = tabs[0]?.id || 'main';
  let currentPose = null;
  let needsRecenter = true;
  let grabDrag = null; // { dist, localOff }
  let hoverItemId = null;
  let hoverGrabBar = false;
  let hoverUv = null;
  let clickFlashId = null;
  let clickFlashFrames = 0;
  let dirty = true;
  let lastPaintKey = '';
  let lastModel = {
    subtitle: '',
    statusLine: '',
    hoverHint: '',
    footerHint: 'L-Stick: Move  •  R-Stick: Snap Turn / Height  •  Grip: Grab World  •  2×Grip: Zoom  •  Y: Menu',
    tabs,
    buttons: []
  };

  // Layout hitboxes in normalized [0..1] UV space: { id, x, y, w, h, kind, label, sublabel, active, tone, disabled }
  let hitboxes = [];

  function buildHitboxes(model) {
    const boxes = [];
    // Header utility buttons (top-right inside header bar v in [0.02..0.115])
    boxes.push({
      id: '__panel_dock__',
      kind: 'header',
      x: 0.615, y: 0.022, w: 0.125, h: 0.082,
      label: dockMode === 'wrist' ? 'Float' : 'Wrist',
      active: dockMode === 'wrist',
      tone: 'neutral'
    });
    boxes.push({
      id: '__panel_recenter__',
      kind: 'header',
      x: 0.748, y: 0.022, w: 0.088, h: 0.082,
      label: 'Aim',
      active: false,
      tone: 'neutral'
    });
    boxes.push({
      id: '__panel_hide__',
      kind: 'header',
      x: 0.844, y: 0.022, w: 0.068, h: 0.082,
      label: 'Hide',
      active: false,
      tone: 'neutral'
    });
    boxes.push({
      id: '__panel_exit__',
      kind: 'header',
      x: 0.918, y: 0.022, w: 0.068, h: 0.082,
      label: 'Exit',
      active: false,
      tone: 'danger'
    });

    // Tab bar (v in [0.195..0.280])
    const tabList = Array.isArray(model.tabs) && model.tabs.length ? model.tabs : tabs;
    if (tabList.length > 0) {
      const padX = 0.024;
      const gap = 0.012;
      const usableW = 1.0 - padX * 2 - gap * (tabList.length - 1);
      const tw = usableW / tabList.length;
      for (let i = 0; i < tabList.length; i += 1) {
        const tb = tabList[i];
        boxes.push({
          id: `__tab__:${tb.id}`,
          tabId: tb.id,
          kind: 'tab',
          x: padX + i * (tw + gap),
          y: 0.195,
          w: tw,
          h: 0.082,
          label: tb.label || tb.id,
          active: tb.id === activeTabId,
          tone: 'accent'
        });
      }
    }

    // Main content button grid (v in [0.305..0.885])
    const btns = Array.isArray(model.buttons) ? model.buttons : [];
    const cols = Math.max(2, Math.min(4, Number(model.columns) || (btns.length <= 6 ? 3 : 4)));
    const rows = Math.max(1, Math.ceil(btns.length / cols));
    const padX = 0.024;
    const gapX = 0.014;
    const gapY = 0.018;
    const areaTop = 0.305;
    const areaH = 0.565;
    const bw = (1.0 - padX * 2 - gapX * (cols - 1)) / cols;
    const bh = Math.min(0.165, (areaH - gapY * (rows - 1)) / rows);

    for (let i = 0; i < btns.length; i += 1) {
      const b = btns[i];
      const r = Math.floor(i / cols);
      const c = i % cols;
      boxes.push({
        id: b.id,
        kind: 'button',
        x: padX + c * (bw + gapX),
        y: areaTop + r * (bh + gapY),
        w: bw,
        h: bh,
        label: b.label || b.id,
        sublabel: b.sublabel || '',
        active: Boolean(b.active),
        tone: b.tone || 'neutral',
        disabled: Boolean(b.disabled)
      });
    }
    return boxes;
  }

  function findHitAtUv(u, v) {
    for (let i = hitboxes.length - 1; i >= 0; i -= 1) {
      const b = hitboxes[i];
      if (u >= b.x && u <= b.x + b.w && v >= b.y && v <= b.y + b.h) {
        return { item: b, isGrabBar: false };
      }
    }
    // Top-left header region (u < 0.61, v <= 0.125) is the physical grab-and-move handle!
    if (v <= 0.125 && u <= 0.61) {
      return { item: null, isGrabBar: true };
    }
    return { item: null, isGrabBar: false };
  }

  function recenter(headInfo, rigScale = 1.0, { centered = false } = {}) {
    currentPose = computeSpatialPanelPose({
      dockMode: 'floating',
      headPos: headInfo?.pos || [0, 1.5, 0],
      headForwardFlat: headInfo?.forwardFlat || [0, 0, -1],
      headRightFlat: headInfo?.rightFlat || [1, 0, 0],
      rigScale,
      sideOffset: centered ? 0.0 : defaultSideOffset,
      distanceM: defaultDistanceM,
      widthM: defaultWidthM
    });
    needsRecenter = false;
  }

  function update({
    model = null,
    head = null,
    leftHand = null,
    rightHand = null,
    rigScale = 1.0
  } = {}) {
    if (model) {
      lastModel = { ...lastModel, ...model };
      if (Array.isArray(model.tabs) && model.tabs.length > 0 && !model.tabs.some((t) => t.id === activeTabId)) {
        activeTabId = model.tabs[0].id;
      }
    }
    hitboxes = buildHitboxes(lastModel);

    if (clickFlashFrames > 0) {
      clickFlashFrames -= 1;
      if (clickFlashFrames === 0) {
        clickFlashId = null;
        dirty = true;
      }
    }

    if (!open) {
      hoverItemId = null;
      hoverGrabBar = false;
      hoverUv = null;
      grabDrag = null;
      return { open: false, pose: null, hit: null, clickedId: null, hoveredChanged: false, panelCapturedInput: false };
    }

    const s = Math.max(1e-3, Number(rigScale) || 1.0);
    if (dockMode === 'wrist' && leftHand?.connected && leftHand.gripPos && leftHand.gripQuat) {
      currentPose = computeSpatialPanelPose({
        dockMode: 'wrist',
        headPos: head?.pos || [0, 1.5, 0],
        leftGripPos: leftHand.gripPos,
        leftGripQuat: leftHand.gripQuat,
        rigScale: s,
        widthM: defaultWidthM
      });
      grabDrag = null;
    } else if (!currentPose || needsRecenter) {
      recenter(head, s, { centered: false });
    } else {
      // Keep floating panel scaled proportionally if rigScale changed significantly (e.g. 2-hand zoom!)
      const targetW = defaultWidthM * s;
      const targetH = targetW / SPATIAL_PANEL_ASPECT;
      if (Math.abs(currentPose.width - targetW) > 1e-3) {
        const hp = head?.pos || [0, 1.5, 0];
        const ratio = targetW / Math.max(1e-4, currentPose.width);
        const rel = v3Sub(currentPose.center, hp);
        currentPose = {
          ...currentPose,
          center: v3Add(hp, v3Scale(rel, ratio)),
          width: targetW,
          height: targetH
        };
      }
    }

    // Active drag of the floating panel's top grab bar
    if (grabDrag && rightHand?.connected && rightHand.rayOrigin && rightHand.rayDir) {
      if (rightHand.triggerDown || rightHand.squeezeDown) {
        const newCenter = v3Add(
          v3Add(rightHand.rayOrigin, v3Scale(rightHand.rayDir, grabDrag.dist)),
          grabDrag.offset
        );
        const hp = head?.pos || [0, 1.5, 0];
        const toHead = v3Norm(v3Sub(hp, newCenter), [0, 0, 1]);
        const right = v3Norm(v3Cross([0, 1, 0], toHead), currentPose.right);
        const up = v3Norm(v3Cross(toHead, right), [0, 1, 0]);
        const normal = v3Norm(v3Cross(right, up), toHead);
        currentPose = { ...currentPose, center: newCenter, right, up, normal };
        hoverGrabBar = true;
        return {
          open: true,
          pose: currentPose,
          hit: { hit: true, dist: grabDrag.dist, worldPos: v3Add(rightHand.rayOrigin, v3Scale(rightHand.rayDir, grabDrag.dist)), normal, u: 0.3, v: 0.06 },
          clickedId: null,
          hoveredChanged: false,
          panelCapturedInput: true
        };
      }
      grabDrag = null;
    }

    const prevHover = hoverItemId;
    const prevGrab = hoverGrabBar;
    let rayHit = null;
    let clickedId = null;

    if (rightHand?.connected && rightHand.rayOrigin && rightHand.rayDir && currentPose) {
      rayHit = raycastSpatialPanel(currentPose, rightHand.rayOrigin, rightHand.rayDir, { maxDist: 10.0 * s });
    }

    if (rayHit) {
      const h = findHitAtUv(rayHit.u, rayHit.v);
      hoverItemId = h.item && !h.item.disabled ? h.item.id : null;
      hoverGrabBar = h.isGrabBar;
      hoverUv = [rayHit.u, rayHit.v];
      dirty = true;

      if (h.isGrabBar && dockMode === 'floating' && (rightHand.triggerPressed || rightHand.squeezePressed)) {
        grabDrag = {
          dist: rayHit.dist,
          offset: v3Sub(currentPose.center, rayHit.worldPos)
        };
      } else if (h.item && !h.item.disabled && rightHand.triggerPressed) {
        clickFlashId = h.item.id;
        clickFlashFrames = 8;
        if (h.item.kind === 'tab') {
          activeTabId = h.item.tabId;
          clickedId = h.item.id;
        } else if (h.item.id === '__panel_dock__') {
          dockMode = dockMode === 'wrist' ? 'floating' : 'wrist';
          if (dockMode === 'floating') recenter(head, s, { centered: true });
          clickedId = h.item.id;
        } else if (h.item.id === '__panel_recenter__') {
          dockMode = 'floating';
          recenter(head, s, { centered: true });
          clickedId = h.item.id;
        } else if (h.item.id === '__panel_hide__') {
          open = false;
          clickedId = h.item.id;
        } else {
          clickedId = h.item.id;
        }
      }
    } else {
      if (hoverUv !== null || hoverItemId !== null || hoverGrabBar) dirty = true;
      hoverItemId = null;
      hoverGrabBar = false;
      hoverUv = null;
    }

    const paintKey = `${open}|${dockMode}|${activeTabId}|${lastModel.subtitle}|${lastModel.statusLine}|${lastModel.hoverHint}|${hitboxes.map((b) => `${b.id}:${b.label}:${b.active ? 1 : 0}:${b.disabled ? 1 : 0}`).join(',')}`;
    if (paintKey !== lastPaintKey) {
      lastPaintKey = paintKey;
      dirty = true;
    }

    return {
      open,
      pose: currentPose,
      hit: rayHit,
      clickedId,
      hoveredId: hoverItemId,
      hoveredChanged: (hoverItemId !== prevHover && hoverItemId !== null) || (hoverGrabBar !== prevGrab && hoverGrabBar),
      panelCapturedInput: Boolean(rayHit || grabDrag)
    };
  }

  function paintToCanvas(ctx) {
    const W = SPATIAL_PANEL_TEX_W;
    const H = SPATIAL_PANEL_TEX_H;
    ctx.clearRect(0, 0, W, H);

    const roundRect = (x, y, w, h, r) => {
      const rr = Math.min(r, w * 0.5, h * 0.5);
      ctx.beginPath();
      ctx.moveTo(x + rr, y);
      ctx.arcTo(x + w, y, x + w, y + h, rr);
      ctx.arcTo(x + w, y + h, x, y + h, rr);
      ctx.arcTo(x, y + h, x, y, rr);
      ctx.arcTo(x, y, x + w, y, rr);
      ctx.closePath();
    };

    // Main translucent glass chassis
    roundRect(4, 4, W - 8, H - 8, 28);
    const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, 'rgba(10, 18, 32, 0.94)');
    bgGrad.addColorStop(1, 'rgba(7, 12, 22, 0.96)');
    ctx.fillStyle = bgGrad;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = hoverGrabBar ? '#fbbf24' : accentHex;
    ctx.stroke();

    // Header grab-bar background
    roundRect(12, 10, W - 24, 66, 18);
    ctx.fillStyle = hoverGrabBar ? 'rgba(251, 191, 36, 0.22)' : 'rgba(22, 36, 62, 0.92)';
    ctx.fill();

    // Grab-handle dots + App Title
    ctx.fillStyle = hoverGrabBar ? '#fde68a' : '#94a3b8';
    for (let r = 0; r < 2; r += 1) {
      for (let c = 0; c < 3; c += 1) {
        ctx.beginPath();
        ctx.arc(32 + c * 9, 36 + r * 11, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 28px system-ui, -apple-system, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(title, 66, 43);

    if (lastModel.subtitle) {
      ctx.fillStyle = accentHex;
      ctx.font = '700 19px monospace';
      ctx.fillText(String(lastModel.subtitle).slice(0, 26), 344, 43);
    }

    // Live telemetry / hover status strip (v in [0.125..0.185])
    roundRect(22, 82, W - 44, 36, 10);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.fillStyle = lastModel.hoverHint ? '#fde68a' : '#e2e8f0';
    ctx.font = '700 19px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(String(lastModel.hoverHint || lastModel.statusLine || 'Ready — point right laser & pull trigger').slice(0, 72), 36, 100);

    // Draw all header buttons, tabs, and main action buttons
    for (const b of hitboxes) {
      const bx = b.x * W;
      const by = b.y * H;
      const bw = b.w * W;
      const bh = b.h * H;
      const isHover = b.id === hoverItemId;
      const isFlash = b.id === clickFlashId;

      roundRect(bx, by, bw, bh, b.kind === 'header' ? 12 : 16);
      if (isFlash) {
        ctx.fillStyle = '#f59e0b';
      } else if (b.disabled) {
        ctx.fillStyle = 'rgba(30, 41, 59, 0.48)';
      } else if (b.tone === 'danger') {
        ctx.fillStyle = isHover ? 'rgba(239, 68, 68, 0.94)' : 'rgba(153, 27, 27, 0.86)';
      } else if (b.tone === 'primary') {
        ctx.fillStyle = isHover ? 'rgba(16, 185, 129, 0.96)' : (b.active ? 'rgba(5, 150, 105, 0.96)' : 'rgba(6, 95, 70, 0.90)');
      } else if (b.active) {
        ctx.fillStyle = isHover ? accentHex : 'rgba(14, 116, 144, 0.95)';
      } else {
        ctx.fillStyle = isHover ? 'rgba(51, 65, 85, 0.98)' : 'rgba(22, 34, 54, 0.94)';
      }
      ctx.fill();

      ctx.lineWidth = isHover || b.active ? 3.2 : 1.8;
      ctx.strokeStyle = isHover
        ? '#fde68a'
        : (b.active ? '#e0f2fe' : (b.tone === 'danger' ? 'rgba(248, 113, 113, 0.72)' : 'rgba(148, 163, 184, 0.42)'));
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = b.disabled ? '#64748b' : (isFlash ? '#0f172a' : '#f8fafc');
      if (b.sublabel && b.kind === 'button') {
        ctx.font = '800 23px system-ui, -apple-system, sans-serif';
        ctx.fillText(String(b.label).slice(0, 16), bx + bw * 0.5, by + bh * 0.37);
        ctx.fillStyle = b.active ? '#e0f2fe' : '#cbd5e1';
        ctx.font = '700 16px monospace';
        ctx.fillText(String(b.sublabel).slice(0, 19), bx + bw * 0.5, by + bh * 0.72);
      } else {
        const fontPx = b.kind === 'header' ? 20 : 23;
        ctx.font = `800 ${fontPx}px system-ui, -apple-system, sans-serif`;
        ctx.fillText(String(b.label).slice(0, 16), bx + bw * 0.5, by + bh * 0.52);
      }
    }

    // Bottom VR Controls Cheat-Sheet Footer
    roundRect(22, H - 56, W - 44, 40, 10);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fill();
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 17px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(lastModel.footerHint || '').slice(0, 88), W * 0.5, H - 36);

    // Crisp live laser pointer cursor dot directly on the tablet surface!
    if (hoverUv) {
      const cx = hoverUv[0] * W;
      const cy = hoverUv[1] * H;
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.28)';
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#fef08a';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }

    dirty = false;
  }

  return {
    update,
    paintToCanvas,
    recenter,
    isOpen: () => open,
    setOpen: (v, headInfo = null, rigScale = 1.0) => {
      const next = Boolean(v);
      if (next && !open) {
        open = true;
        if (dockMode === 'floating' && headInfo) recenter(headInfo, rigScale, { centered: false });
        else needsRecenter = true;
        dirty = true;
      } else if (!next && open) {
        open = false;
        grabDrag = null;
        dirty = true;
      }
    },
    toggleOpen: (headInfo = null, rigScale = 1.0) => {
      if (open) {
        open = false;
        grabDrag = null;
      } else {
        open = true;
        if (dockMode === 'floating' && headInfo) recenter(headInfo, rigScale, { centered: false });
        else needsRecenter = true;
      }
      dirty = true;
      return open;
    },
    getDockMode: () => dockMode,
    setDockMode: (m, headInfo = null, rigScale = 1.0) => {
      dockMode = m === 'wrist' ? 'wrist' : 'floating';
      if (dockMode === 'floating' && headInfo) recenter(headInfo, rigScale, { centered: false });
      dirty = true;
    },
    getActiveTab: () => activeTabId,
    setActiveTab: (id) => { activeTabId = String(id || activeTabId); dirty = true; },
    getPose: () => currentPose,
    getHitboxes: () => hitboxes,
    isDirty: () => dirty,
    markDirty: () => { dirty = true; }
  };
}

const SPATIAL_PANEL_WGSL = /* wgsl */ `
struct PanelUniforms {
  view_proj: mat4x4<f32>,
  center: vec4<f32>,  // xyz = quad center, w = width
  right: vec4<f32>,   // xyz = quad right, w = height
  up: vec4<f32>,      // xyz = quad up, w = linearOutput (1 = decode sRGB for HDR pass)
  flags: vec4<f32>,   // x = reversedLogDepth (1 = apply Universes log depth), y = opacity
};

@group(0) @binding(0) var<uniform> u: PanelUniforms;
@group(0) @binding(1) var panel_tex: texture_2d<f32>;
@group(0) @binding(2) var panel_samp: sampler;

struct VsOut {
  @builtin(position) clip: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

const LOG_DEPTH_INV_FAR: f32 = 0.0215021426;

@vertex
fn vs_main(@builtin(vertex_index) vid: u32) -> VsOut {
  let corners = array<vec2<f32>, 6>(
    vec2<f32>(-0.5, -0.5), vec2<f32>(0.5, -0.5), vec2<f32>(0.5, 0.5),
    vec2<f32>(-0.5, -0.5), vec2<f32>(0.5, 0.5), vec2<f32>(-0.5, 0.5)
  );
  let c = corners[vid];
  let wpos = u.center.xyz + u.right.xyz * (c.x * u.center.w) + u.up.xyz * (c.y * u.right.w);
  var clip = u.view_proj * vec4<f32>(wpos, 1.0);
  if (u.flags.x > 0.5 && clip.w > 0.0) {
    let z_rev_log = clamp(1.0 - log2(max(1e-4, clip.w + 1.0)) * LOG_DEPTH_INV_FAR, 1e-6, 0.999999);
    clip.z = z_rev_log * clip.w;
  }
  var out: VsOut;
  out.clip = clip;
  out.uv = vec2<f32>(c.x + 0.5, 0.5 - c.y);
  return out;
}

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
  let s = textureSample(panel_tex, panel_samp, in.uv);
  if (s.a < 0.02) { discard; }
  var rgb = s.rgb;
  if (u.up.w > 0.5) {
    // Decode sRGB canvas texture to linear HDR for Universes ACES+sRGB post-process pass!
    rgb = pow(max(rgb, vec3<f32>(0.0)), vec3<f32>(2.2)) * 1.12;
  }
  return vec4<f32>(rgb, s.a * clamp(u.flags.y, 0.1, 1.0));
}
`;

/**
 * Create a self-contained WebGPU renderer for a 3D Spatial VR UI Panel.
 * Works identically inside Workshop (`bgra8unorm`/`depth24plus`, Standard-Z)
 * AND Universes (`rgba16float`/`depth32float`, Reversed-Z + optional Reversed-Log-Depth).
 */
export function createWebGpuSpatialUiPanelRenderer(device, {
  colorFormat = 'bgra8unorm',
  depthFormat = 'depth24plus',
  reversedZ = false,
  linearOutput = false
} = {}) {
  const canvas2d = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  if (canvas2d) {
    canvas2d.width = SPATIAL_PANEL_TEX_W;
    canvas2d.height = SPATIAL_PANEL_TEX_H;
  }
  const ctx2d = canvas2d?.getContext('2d', { willReadFrequently: true }) || null;

  const panelTex = device.createTexture({
    label: 'ulg-xr-spatial-panel-tex',
    size: [SPATIAL_PANEL_TEX_W, SPATIAL_PANEL_TEX_H],
    format: 'rgba8unorm',
    usage: GPU_TEX.COPY_DST | GPU_TEX.TEXTURE_BINDING
  });
  const sampler = device.createSampler({
    magFilter: 'linear',
    minFilter: 'linear',
    addressModeU: 'clamp-to-edge',
    addressModeV: 'clamp-to-edge'
  });
  const uniformBuf = device.createBuffer({
    label: 'ulg-xr-spatial-panel-u',
    size: 128,
    usage: GPU_BUF.UNIFORM | GPU_BUF.COPY_DST
  });
  const uniformScratch = new Float32Array(32);

  const mod = device.createShaderModule({ label: 'ulg-xr-spatial-panel-wgsl', code: SPATIAL_PANEL_WGSL });
  const pipe = device.createRenderPipeline({
    label: 'ulg-xr-spatial-panel-pipe',
    layout: 'auto',
    vertex: { module: mod, entryPoint: 'vs_main' },
    fragment: {
      module: mod,
      entryPoint: 'fs_main',
      targets: [{
        format: colorFormat,
        blend: {
          color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha', operation: 'add' },
          alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha', operation: 'add' }
        }
      }]
    },
    primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: {
      format: depthFormat,
      depthWriteEnabled: true,
      depthCompare: reversedZ ? 'greater-equal' : 'less-equal'
    }
  });
  const bg = device.createBindGroup({
    layout: pipe.getBindGroupLayout(0),
    entries: [
      { binding: 0, resource: { buffer: uniformBuf } },
      { binding: 1, resource: panelTex.createView() },
      { binding: 2, resource: sampler }
    ]
  });

  let hasUploadedOnce = false;

  function syncTexture(panelCtrl) {
    if (!panelCtrl || !ctx2d) return;
    if (!hasUploadedOnce || panelCtrl.isDirty()) {
      panelCtrl.paintToCanvas(ctx2d);
      const rgba = ctx2d.getImageData(0, 0, SPATIAL_PANEL_TEX_W, SPATIAL_PANEL_TEX_H).data;
      device.queue.writeTexture(
        { texture: panelTex },
        rgba,
        { bytesPerRow: SPATIAL_PANEL_TEX_W * 4, rowsPerImage: SPATIAL_PANEL_TEX_H },
        [SPATIAL_PANEL_TEX_W, SPATIAL_PANEL_TEX_H, 1]
      );
      hasUploadedOnce = true;
    }
  }

  function prepareDraw(panelCtrl, viewProj, { reversedLogDepth = false, opacity = 0.96 } = {}) {
    if (!panelCtrl || !panelCtrl.isOpen()) return false;
    const pose = panelCtrl.getPose();
    if (!pose) return false;
    syncTexture(panelCtrl);
    uniformScratch.set(viewProj, 0);
    uniformScratch[16] = pose.center[0];
    uniformScratch[17] = pose.center[1];
    uniformScratch[18] = pose.center[2];
    uniformScratch[19] = pose.width;
    uniformScratch[20] = pose.right[0];
    uniformScratch[21] = pose.right[1];
    uniformScratch[22] = pose.right[2];
    uniformScratch[23] = pose.height;
    uniformScratch[24] = pose.up[0];
    uniformScratch[25] = pose.up[1];
    uniformScratch[26] = pose.up[2];
    uniformScratch[27] = linearOutput ? 1.0 : 0.0;
    uniformScratch[28] = reversedLogDepth ? 1.0 : 0.0;
    uniformScratch[29] = opacity;
    uniformScratch[30] = 0.0;
    uniformScratch[31] = 0.0;
    device.queue.writeBuffer(uniformBuf, 0, uniformScratch);
    return true;
  }

  function recordDraw(pass) {
    pass.setPipeline(pipe);
    pass.setBindGroup(0, bg);
    pass.draw(6, 1, 0, 0);
  }

  function dispose() {
    try { panelTex.destroy(); } catch {}
    try { uniformBuf.destroy(); } catch {}
  }

  return Object.freeze({
    syncTexture,
    prepareDraw,
    recordDraw,
    dispose
  });
}

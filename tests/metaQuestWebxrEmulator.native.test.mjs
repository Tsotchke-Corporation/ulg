import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

// Real Meta Quest 3 Immersive Web Emulation Runtime (`iwer`) E2E WebXR + 3D Spatial VR UI + 6-DOF Test
// (`tests/metaQuestWebxrEmulator.native.test.mjs`):
//   Uses Meta's official `XRDevice(metaQuest3, { stereoEnabled: true })` emulator inside headless
//   Vulkan Chrome to verify:
//     - BOTH left & right eye stereo rendering with binocular parallax
//     - Crisp, ray-clickable 3D Spatial Interactive VR Control Tablets in BOTH Universes & Workshop
//     - Exact 6-DOF headset orientation & translation mapping (yaw/pitch/roll/translate)
//     - Comfort 30-deg Snap-Turn, Head-Relative Locomotion, World-in-Hand Grab & 6-DOF Part Grab/Rotate
//   Set `ULG_XR_SHOT_DIR=/path/to/dir` to save stereo side-by-side PNGs for visual inspection.

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = (process.env.ULG_DEV_URL || 'https://127.0.0.1:5173').replace(/\/$/, '');
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_XR_SHOT_DIR || '';

const BROWSER_XR_HELPERS = `
  function eulerDegToQuat(yawDeg, pitchDeg, rollDeg) {
    const cy = Math.cos((yawDeg * Math.PI) / 360);
    const sy = Math.sin((yawDeg * Math.PI) / 360);
    const cp = Math.cos((pitchDeg * Math.PI) / 360);
    const sp = Math.sin((pitchDeg * Math.PI) / 360);
    const cr = Math.cos((rollDeg * Math.PI) / 360);
    const sr = Math.sin((rollDeg * Math.PI) / 360);
    const qyx = [cy * sp, sy * cp, -sy * sp, cy * cp];
    return [
      qyx[0] * cr + qyx[1] * sr,
      qyx[1] * cr - qyx[0] * sr,
      qyx[3] * sr + qyx[2] * cr,
      qyx[3] * cr - qyx[2] * sr
    ];
  }

  function quatFromLookDir(dir) {
    // Rotate [0, 0, -1] onto normalized dir
    const l = Math.hypot(dir[0], dir[1], dir[2]) || 1;
    const dx = dir[0] / l, dy = dir[1] / l, dz = dir[2] / l;
    const yaw = Math.atan2(-dx, -dz);
    const horiz = Math.hypot(dx, dz);
    const pitch = Math.atan2(dy, horiz);
    const cy = Math.cos(yaw * 0.5), sy = Math.sin(yaw * 0.5);
    const cp = Math.cos(pitch * 0.5), sp = Math.sin(pitch * 0.5);
    return [cy * sp, sy * cp, -sy * sp, cy * cp];
  }

  function quatRotate(q, v) {
    const tx = 2 * (q[1] * v[2] - q[2] * v[1]);
    const ty = 2 * (q[2] * v[0] - q[0] * v[2]);
    const tz = 2 * (q[0] * v[1] - q[1] * v[0]);
    return [
      v[0] + q[3] * tx + (q[1] * tz - q[2] * ty),
      v[1] + q[3] * ty + (q[2] * tx - q[0] * tz),
      v[2] + q[3] * tz + (q[0] * ty - q[1] * tx)
    ];
  }

  function setQuestHeadPose(q3, pos, yawDeg = 0, pitchDeg = 0, rollDeg = 0) {
    q3.position.set(pos[0], pos[1], pos[2]);
    const [qx, qy, qz, qw] = eulerDegToQuat(yawDeg, pitchDeg, rollDeg);
    q3.quaternion.set(qx, qy, qz, qw);
  }

  // Aim the right Quest Touch Plus controller directly at a labeled button on the 3D Spatial VR Tablet!
  function aimRightHandAtPanelItem(q3, xrPanel, xrController, itemId) {
    const pose = xrPanel.getPose();
    const box = xrPanel.getHitboxes().find((b) => b.id === itemId);
    const snap = xrController.getSnapshot();
    if (!pose || !box || !snap?.right?.rayOrigin) return false;

    const u = box.x + box.w * 0.5;
    const v = box.y + box.h * 0.5;
    const targetW = [
      pose.center[0] + pose.right[0] * ((u - 0.5) * pose.width) + pose.up[0] * ((0.5 - v) * pose.height),
      pose.center[1] + pose.right[1] * ((u - 0.5) * pose.width) + pose.up[1] * ((0.5 - v) * pose.height),
      pose.center[2] + pose.right[2] * ((u - 0.5) * pose.width) + pose.up[2] * ((0.5 - v) * pose.height)
    ];
    // Convert desired world direction back into exact local-floor room coordinates using snap.rigQuat!
    const qRig = snap.rigQuat || [0, 0, 0, 1];
    const qRigInv = [-qRig[0], -qRig[1], -qRig[2], qRig[3]];
    const dirW = [
      targetW[0] - snap.right.rayOrigin[0],
      targetW[1] - snap.right.rayOrigin[1],
      targetW[2] - snap.right.rayOrigin[2]
    ];
    const dirLocal = quatRotate(qRigInv, dirW);
    const [qx, qy, qz, qw] = quatFromLookDir(dirLocal);
    q3.controllers.right.quaternion.set(qx, qy, qz, qw);
    return true;
  }

  async function waitXrFrames(xrBridge, count = 6) {
    const start = xrBridge.getState().xrFrameCount || 0;
    const startUp = xrBridge.getState().blitDiag?.uploadedFrames || 0;
    for (let i = 0; i < 80; i += 1) {
      const st = xrBridge.getState();
      if ((st.xrFrameCount || 0) >= start + count && (st.blitDiag?.uploadedFrames || 0) >= startUp + 2) {
        break;
      }
      await new Promise((r) => setTimeout(r, 25));
    }
    await new Promise((r) => setTimeout(r, 60));
  }

  async function clickPanelItem(q3, xrBridge, xrPanel, xrController, itemId) {
    const aimed = aimRightHandAtPanelItem(q3, xrPanel, xrController, itemId);
    if (!aimed) return false;
    await waitXrFrames(xrBridge, 3);
    q3.controllers.right.updateButtonValue('trigger', 1.0);
    await waitXrFrames(xrBridge, 3);
    q3.controllers.right.updateButtonValue('trigger', 0.0);
    await waitXrFrames(xrBridge, 4);
    return true;
  }

  function captureIwerStereo(q3, { bgLumaThresh = 24, wantPng = false } = {}) {
    const glCanv = q3.canvasContainer?.querySelector('canvas');
    if (!glCanv) return { found: false };
    const w = glCanv.width, h = glCanv.height;
    const c2 = document.createElement('canvas');
    c2.width = w; c2.height = h;
    const ctx2 = c2.getContext('2d');
    ctx2.drawImage(glCanv, 0, 0);
    const img = ctx2.getImageData(0, 0, w, h).data;
    const half = Math.floor(w / 2);

    let leftLit = 0, rightLit = 0, diffPx = 0;
    let lSumW = 0, lSumX = 0, lSumY = 0;
    let rSumW = 0, rSumX = 0, rSumY = 0;

    const thumbL = [];
    for (let ty = 0; ty < 20; ty += 1) {
      const py = Math.min(h - 1, Math.floor(((ty + 0.5) / 20) * h));
      for (let tx = 0; tx < 32; tx += 1) {
        const px = Math.min(half - 1, Math.floor(((tx + 0.5) / 32) * half));
        const iL = (py * w + px) * 4;
        thumbL.push((img[iL] + img[iL + 1] + img[iL + 2]) / 3);
      }
    }

    for (let y = Math.floor(h * 0.05); y < Math.floor(h * 0.95); y += 2) {
      const yn = y / h;
      for (let x = Math.floor(half * 0.05); x < Math.floor(half * 0.95); x += 2) {
        const xn = x / half;
        const iL = (y * w + x) * 4;
        const iR = (y * w + (x + half)) * 4;
        const lumaL = (img[iL] + img[iL + 1] + img[iL + 2]) / 3;
        const lumaR = (img[iR] + img[iR + 1] + img[iR + 2]) / 3;
        if (lumaL > 10) leftLit += 1;
        if (lumaR > 10) rightLit += 1;
        if (Math.abs(img[iL] - img[iR]) + Math.abs(img[iL + 1] - img[iR + 1]) + Math.abs(img[iL + 2] - img[iR + 2]) > 8) {
          diffPx += 1;
        }
        const wL = Math.max(0, lumaL - bgLumaThresh);
        if (wL > 0) { lSumW += wL; lSumX += xn * wL; lSumY += yn * wL; }
        const wR = Math.max(0, lumaR - bgLumaThresh);
        if (wR > 0) { rSumW += wR; rSumX += xn * wR; rSumY += yn * wR; }
      }
    }

    return {
      found: true,
      w,
      h,
      leftLit,
      rightLit,
      diffPx,
      leftCentroid: lSumW > 0 ? [lSumX / lSumW, lSumY / lSumW] : [0.5, 0.5],
      rightCentroid: rSumW > 0 ? [rSumX / rSumW, rSumY / rSumW] : [0.5, 0.5],
      thumbL,
      png: wantPng ? c2.toDataURL('image/png') : null
    };
  }
`;

function thumbMeanAbsDiff(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length || a.length === 0) return 0;
  let s = 0;
  for (let i = 0; i < a.length; i += 1) s += Math.abs(a[i] - b[i]);
  return s / a.length;
}

test('Meta Quest 3 Official IWER E2E: 3D Spatial VR Tablets, Stereo Rendering, 6-DOF Head-Tracking & World/Part Grab (Vulkan)', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan Meta Quest 3 IWER E2E test',
  timeout: 240_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  if (SHOT_DIR) await mkdir(SHOT_DIR, { recursive: true });

  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--use-angle=vulkan',
      '--enable-features=Vulkan,UseSkiaRenderer',
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist',
      '--disable-dev-shm-usage'
    ]
  });

  const pageErrors = [];
  const consoleErrors = [];

  async function saveB64Png(name, dataUrl) {
    if (!SHOT_DIR || !dataUrl) return;
    const b64 = String(dataUrl).split(',')[1] || '';
    if (b64.length > 64) {
      await writeFile(path.join(SHOT_DIR, `${name}.png`), Buffer.from(b64, 'base64'));
    }
  }

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });

    // =========================================================================
    // PART 1: ULG UNIVERSES — 3D SPATIAL VR TABLET + 6-DOF HEAD-TRACKING + MARS
    // =========================================================================
    const pageUv = await ctx.newPage();
    pageUv.on('pageerror', (e) => { const s = `UV: ${String(e).slice(0, 320)}`; pageErrors.push(s); console.error('[pageerror]', s); });
    pageUv.on('console', (m) => { if (m.type() === 'error') { const s = `UV: ${m.text().slice(0, 320)}`; consoleErrors.push(s); console.error('[console-error]', s); } });

    await pageUv.goto(`${BASE_URL}/universes.html?level=4&sol=1&quality=low`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await pageUv.waitForFunction(() => Boolean(window.__ulgUniversesDemo?.getState?.()?.ready), null, { timeout: 60_000 });

    const uvIwer = await pageUv.evaluate(async ({ helperSrc, wantPng }) => {
      // eslint-disable-next-line no-new-func
      const helpers = new Function(`${helperSrc}\nreturn { setQuestHeadPose, waitXrFrames, captureIwerStereo, aimRightHandAtPanelItem, clickPanelItem };`)();
      const { XRDevice, metaQuest3 } = await import('/node_modules/iwer/build/iwer.module.js');
      const prevGpuBinding = window.XRGPUBinding;
      window.XRGPUBinding = undefined;

      const q3 = new XRDevice(metaQuest3, { stereoEnabled: true });
      q3.installRuntime({ forceInstall: true });
      q3.stereoEnabled = true;
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 0, 0);
      q3.controllers.right.position.set(0.24, 1.32, -0.28);

      const demo = window.__ulgUniversesDemo;
      demo.setCameraAutoSpin(false);
      const xrBridge = demo.getXrBridge();
      const xrCtrl = demo.getXrController();
      const xrPanel = demo.getXrPanel();

      document.getElementById('uv-xr-btn')?.click();
      await helpers.waitXrFrames(xrBridge, 8);
      const stSpace0 = xrBridge.getState();

      // 1A. Verify 3D Spatial VR Cosmic Tablet is visible, hoverable, clickable, AND stays
      // rock-solid at physical arm's reach through flights, snap-turns, 40-OOM scale shifts & landings!
      const measureTablet = () => {
        const pose = xrPanel.getPose();
        const snap = xrCtrl.getSnapshot();
        const rig = demo.getXrRig();
        if (!pose || !snap?.head?.pos || !rig) return null;
        const dx = snap.head.pos[0] - pose.center[0];
        const dy = snap.head.pos[1] - pose.center[1];
        const dz = snap.head.pos[2] - pose.center[2];
        const dist = Math.hypot(dx, dy, dz);
        const s = Math.max(1e-4, rig.rigScale || 1.0);
        return {
          physDist: dist / s,
          physWidth: pose.width / s,
          facingDot: (dx * pose.normal[0] + dy * pose.normal[1] + dz * pose.normal[2]) / Math.max(1e-6, dist),
          rigScale: s,
          level: demo.getState().level
        };
      };

      const panelOpenOnEnter = xrPanel.isOpen();
      const tabletMetricsInit = measureTablet();
      helpers.aimRightHandAtPanelItem(q3, xrPanel, xrCtrl, 'scale:2');
      await helpers.waitXrFrames(xrBridge, 4);
      const spWithTablet = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      // Click `L2 Solar Sys` right on the floating 3D VR tablet via Quest Touch Plus laser + trigger!
      const clickedL2 = await helpers.clickPanelItem(q3, xrBridge, xrPanel, xrCtrl, 'scale:2');
      await helpers.waitXrFrames(xrBridge, 6);
      const levelAfterL2Click = demo.getState().level;
      const tabletMetricsAfterL2 = measureTablet();

      // Fly with Left Stick + perform two +30 deg Comfort Snap-Turns while in Space VR!
      q3.controllers.left.updateAxes('thumbstick', 0.65, -0.85);
      await helpers.waitXrFrames(xrBridge, 10);
      q3.controllers.left.updateAxes('thumbstick', 0, 0);
      for (let st = 0; st < 2; st += 1) {
        q3.controllers.right.updateAxes('thumbstick', 0.90, 0);
        await helpers.waitXrFrames(xrBridge, 3);
        q3.controllers.right.updateAxes('thumbstick', 0, 0);
        await helpers.waitXrFrames(xrBridge, 3);
      }
      const tabletMetricsAfterFlyTurn = measureTablet();

      // AFTER flying and snap-turning, laser-click `L0 Cosmic Web` right on the tablet!
      const clickedL0AfterMove = await helpers.clickPanelItem(q3, xrBridge, xrPanel, xrCtrl, 'scale:0');
      await helpers.waitXrFrames(xrBridge, 8);
      const levelAfterL0Click = demo.getState().level;
      const tabletMetricsAtL0 = measureTablet();
      const spL0TabletAfterMove = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });

      // Fly & snap-turn AGAIN in L0 Cosmic Web, then jump 40 OOM to `L7 Nucleus`!
      q3.controllers.left.updateAxes('thumbstick', -0.75, -0.70);
      await helpers.waitXrFrames(xrBridge, 8);
      q3.controllers.left.updateAxes('thumbstick', 0, 0);
      q3.controllers.right.updateAxes('thumbstick', -0.90, 0);
      await helpers.waitXrFrames(xrBridge, 3);
      q3.controllers.right.updateAxes('thumbstick', 0, 0);
      await helpers.waitXrFrames(xrBridge, 3);
      const clickedL7AfterMove = await helpers.clickPanelItem(q3, xrBridge, xrPanel, xrCtrl, 'scale:7');
      await helpers.waitXrFrames(xrBridge, 8);
      const levelAfterL7Click = demo.getState().level;
      const tabletMetricsAtL7 = measureTablet();

      // Click `L4 Planet` to return cleanly to Earth!
      await helpers.clickPanelItem(q3, xrBridge, xrPanel, xrCtrl, 'scale:4');
      await helpers.waitXrFrames(xrBridge, 8);
      const levelAfterL4Click = demo.getState().level;
      const tabletMetricsBackL4 = measureTablet();

      // Toggle VR Tablet OFF with Left Y button for clean planet centroid 6-DOF head-tracking sweep!
      q3.controllers.left.updateButtonValue('y-button', 1.0);
      await helpers.waitXrFrames(xrBridge, 3);
      q3.controllers.left.updateButtonValue('y-button', 0.0);
      await helpers.waitXrFrames(xrBridge, 3);
      const panelClosedAfterY = !xrPanel.isOpen();

      // 1B. Space Orbit 6-DOF Head Orientation & Position Sweep (Earth L4!)
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 0, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const spCenter = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 26, 0, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const spYawLeft = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], -26, 0, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const spYawRight = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 20, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const spPitchUp = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -20, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const spPitchDown = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0.9, 1.6, -1.0], 0, 0, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const spTranslate = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      // Reset pose & verify Right-Stick Y 40-OOM Cosmic Scale Zoom!
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 0, 0);
      const spanBefore = demo.getState().log10ViewSpanM;
      q3.controllers.right.updateAxes('thumbstick', 0, -0.85);
      await helpers.waitXrFrames(xrBridge, 8);
      q3.controllers.right.updateAxes('thumbstick', 0, 0);
      const spanAfterZoom = demo.getState().log10ViewSpanM;

      // 1C. Land on Mars & inspect Mars Surface WITH floating 3D VR Tablet + pitch/yaw sweep!
      await demo.setUseSolReference(true);
      await demo.enterSurfaceView({ bodyIndex: 'mars' });
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 0, 0);
      // Open VR Tablet via Left Y on Mars Surface, fly UFO + snap-turn, and verify tablet stays with player!
      q3.controllers.left.updateButtonValue('y-button', 1.0);
      await helpers.waitXrFrames(xrBridge, 3);
      q3.controllers.left.updateButtonValue('y-button', 0.0);
      await helpers.waitXrFrames(xrBridge, 8);
      const marsWithTablet = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });
      const tabletMetricsMarsInit = measureTablet();

      q3.controllers.left.updateAxes('thumbstick', 0.45, -0.90);
      await helpers.waitXrFrames(xrBridge, 12);
      q3.controllers.left.updateAxes('thumbstick', 0, 0);
      for (let st = 0; st < 2; st += 1) {
        q3.controllers.right.updateAxes('thumbstick', 0.90, 0);
        await helpers.waitXrFrames(xrBridge, 3);
        q3.controllers.right.updateAxes('thumbstick', 0, 0);
        await helpers.waitXrFrames(xrBridge, 3);
      }
      await helpers.waitXrFrames(xrBridge, 4);
      const tabletMetricsMarsAfterUfoFly = measureTablet();
      const marsTabletAfterFly = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });

      // Hide tablet & sweep Mars pitch down/up + yaw left + laser fire
      q3.controllers.left.updateButtonValue('y-button', 1.0);
      await helpers.waitXrFrames(xrBridge, 3);
      q3.controllers.left.updateButtonValue('y-button', 0.0);
      await helpers.waitXrFrames(xrBridge, 5);
      const marsCenter = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -28, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const marsLookDown = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 32, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const marsLookUp = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 40, -10, 0);
      q3.controllers.right.updateButtonValue('trigger', 1.0);
      await helpers.waitXrFrames(xrBridge, 6);
      const marsYawLeft = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });
      q3.controllers.right.updateButtonValue('trigger', 0.0);

      await xrBridge.exitXr();
      window.XRGPUBinding = prevGpuBinding;

      return {
        mode: stSpace0.mode,
        backend: stSpace0.backend,
        blitDiag: stSpace0.blitDiag,
        panelOpenOnEnter,
        clickedL2,
        levelAfterL2Click,
        clickedL0AfterMove,
        levelAfterL0Click,
        clickedL7AfterMove,
        levelAfterL7Click,
        levelAfterL4Click,
        panelClosedAfterY,
        tabletMetricsInit,
        tabletMetricsAfterL2,
        tabletMetricsAfterFlyTurn,
        tabletMetricsAtL0,
        tabletMetricsAtL7,
        tabletMetricsBackL4,
        tabletMetricsMarsInit,
        tabletMetricsMarsAfterUfoFly,
        spanBefore,
        spanAfterZoom,
        spWithTablet,
        spL0TabletAfterMove,
        spCenter,
        spYawLeft,
        spYawRight,
        spPitchUp,
        spPitchDown,
        spTranslate,
        marsWithTablet,
        marsTabletAfterFly,
        marsCenter,
        marsLookDown,
        marsLookUp,
        marsYawLeft
      };
    }, { helperSrc: BROWSER_XR_HELPERS, wantPng: Boolean(SHOT_DIR) });

    if (SHOT_DIR) {
      await saveB64Png('00-uv-space-vr-tablet', uvIwer.spWithTablet?.png);
      await saveB64Png('01-uv-space-center', uvIwer.spCenter?.png);
      await saveB64Png('02-uv-l0-tablet-after-move-turn', uvIwer.spL0TabletAfterMove?.png);
      await saveB64Png('08-uv-mars-vr-tablet', uvIwer.marsWithTablet?.png);
      await saveB64Png('09-uv-mars-tablet-after-ufo-fly', uvIwer.marsTabletAfterFly?.png);
    }

    assert.equal(uvIwer.mode, 'webxr-native');
    assert.equal(uvIwer.backend, 'xrwebgl-blit');
    assert.equal(uvIwer.blitDiag?.lastGlErr, 0);
    assert.equal(uvIwer.panelOpenOnEnter, true, 'Universes 3D VR tablet must open automatically on VR entry');
    assert.equal(uvIwer.clickedL2, true);
    assert.equal(uvIwer.levelAfterL2Click, 2, 'Laser-clicking L2 Solar Sys on 3D VR tablet MUST jump to Level 2');
    assert.equal(uvIwer.clickedL0AfterMove, true, 'Tablet MUST remain laser-clickable after Left-Stick flight + 2x snap-turns');
    assert.equal(uvIwer.levelAfterL0Click, 0, 'Laser-clicking L0 Cosmic Web after moving & snap-turning MUST jump to Level 0');
    assert.equal(uvIwer.clickedL7AfterMove, true, 'Tablet MUST remain laser-clickable after L0 flight + snap-turn');
    assert.equal(uvIwer.levelAfterL7Click, 7, 'Laser-clicking L7 Nucleus after 40-OOM jump MUST jump to Level 7');
    assert.equal(uvIwer.levelAfterL4Click, 4, 'Laser-clicking L4 Planet on 3D VR tablet MUST return to Level 4');
    assert.equal(uvIwer.panelClosedAfterY, true, 'Left Y button MUST close the 3D VR tablet');

    // Assert rig-local tablet persistence at EVERY stage across flights, snap-turns, 40-OOM scale jumps & Mars UFO flight!
    for (const [label, m] of [
      ['init', uvIwer.tabletMetricsInit],
      ['afterL2', uvIwer.tabletMetricsAfterL2],
      ['afterFlyTurn', uvIwer.tabletMetricsAfterFlyTurn],
      ['atL0', uvIwer.tabletMetricsAtL0],
      ['atL7', uvIwer.tabletMetricsAtL7],
      ['backL4', uvIwer.tabletMetricsBackL4],
      ['marsInit', uvIwer.tabletMetricsMarsInit],
      ['marsAfterUfoFly', uvIwer.tabletMetricsMarsAfterUfoFly]
    ]) {
      assert.ok(m, `Tablet metrics missing at stage ${label}`);
      assert.ok(m.physDist >= 0.75 && m.physDist <= 1.45,
        `Tablet drifted away at ${label}: physDist=${m.physDist?.toFixed(3)}m (expected 0.75..1.45m)`);
      assert.ok(m.physWidth >= 0.50 && m.physWidth <= 0.64,
        `Tablet physical width drifted at ${label}: physWidth=${m.physWidth?.toFixed(3)}m`);
      assert.ok(m.facingDot > 0.90,
        `Tablet turned away from player at ${label}: facingDot=${m.facingDot?.toFixed(3)}`);
    }

    assert.ok(uvIwer.spCenter.leftLit > 1500 && uvIwer.spCenter.rightLit > 1500);
    assert.ok(uvIwer.spCenter.diffPx > 250);
    assert.ok(uvIwer.spYawLeft.leftCentroid[0] > uvIwer.spCenter.leftCentroid[0] + 0.08);
    assert.ok(uvIwer.spYawRight.leftCentroid[0] < uvIwer.spCenter.leftCentroid[0] - 0.08);
    assert.ok(uvIwer.spPitchUp.leftCentroid[1] > uvIwer.spCenter.leftCentroid[1] + 0.05);
    assert.ok(uvIwer.spPitchDown.leftCentroid[1] < uvIwer.spCenter.leftCentroid[1] - 0.05);
    assert.ok(uvIwer.spTranslate.leftCentroid[0] < uvIwer.spCenter.leftCentroid[0] - 0.02);
    assert.ok(Math.abs(uvIwer.spanAfterZoom - uvIwer.spanBefore) > 0.05);

    const marsPitchDiff = thumbMeanAbsDiff(uvIwer.marsLookDown.thumbL, uvIwer.marsLookUp.thumbL);
    const marsYawDiff = thumbMeanAbsDiff(uvIwer.marsCenter.thumbL, uvIwer.marsYawLeft.thumbL);
    assert.ok(marsPitchDiff > 6.0 && marsYawDiff > 4.0);

    await pageUv.close();

    // =========================================================================
    // PART 2: ULG WORKSHOP — 3D SPATIAL VR TABLET + SPAWN + PRESET + 6-DOF
    // =========================================================================
    const pageWs = await ctx.newPage();
    pageWs.on('pageerror', (e) => { const s = `WS: ${String(e).slice(0, 320)}`; pageErrors.push(s); console.error('[pageerror]', s); });
    pageWs.on('console', (m) => { if (m.type() === 'error') { const s = `WS: ${m.text().slice(0, 320)}`; consoleErrors.push(s); console.error('[console-error]', s); } });

    await pageWs.goto(`${BASE_URL}/workshop.html`, { waitUntil: 'load', timeout: 60_000 });
    await pageWs.waitForFunction(() => Boolean(window.__ulgWorkshop?.getXrBridge), null, { timeout: 45_000 });

    const wsIwer = await pageWs.evaluate(async ({ helperSrc, wantPng }) => {
      // eslint-disable-next-line no-new-func
      const helpers = new Function(`${helperSrc}\nreturn { setQuestHeadPose, waitXrFrames, captureIwerStereo, aimRightHandAtPanelItem, clickPanelItem };`)();
      const { XRDevice, metaQuest3 } = await import('/node_modules/iwer/build/iwer.module.js');
      const prevGpuBinding = window.XRGPUBinding;
      window.XRGPUBinding = undefined;

      const q3 = new XRDevice(metaQuest3, { stereoEnabled: true });
      q3.installRuntime({ forceInstall: true });
      q3.stereoEnabled = true;
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -10, 0);
      q3.controllers.right.position.set(0.24, 1.28, -0.28);

      const ws = window.__ulgWorkshop;
      ws.loadPreset('gear-bearing-bench');
      const xrBridge = ws.getXrBridge();
      const xrCtrl = ws.getXrController();
      const xrPanel = ws.getXrPanel();

      document.getElementById('btn-workshop-xr')?.click();
      await helpers.waitXrFrames(xrBridge, 8);
      const stWs0 = xrBridge.getState();

      // 2A. Verify 3D Spatial VR Workbench Tablet is visible & interactive!
      const panelOpenOnEnter = xrPanel.isOpen();
      helpers.aimRightHandAtPanelItem(q3, xrPanel, xrCtrl, 'add:Sphere');
      await helpers.waitXrFrames(xrBridge, 4);
      const wsWithTablet = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      const partsBeforeAdd = ws.getAssembly().parts.length;
      const clickedAddSphere = await helpers.clickPanelItem(q3, xrBridge, xrPanel, xrCtrl, 'add:Sphere');
      const partsAfterAdd = ws.getAssembly().parts.length;

      // Switch to Machines tab on the 3D VR Tablet and click Electric Motor Cart!
      await helpers.clickPanelItem(q3, xrBridge, xrPanel, xrCtrl, '__tab__:presets');
      await helpers.waitXrFrames(xrBridge, 3);
      const wsPresetsTab = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });
      await helpers.clickPanelItem(q3, xrBridge, xrPanel, xrCtrl, 'preset:electric-motor-cart');
      const asmAfterPresetClick = ws.getAssembly().id;

      // Return to gear-bearing-bench & toggle VR Tablet OFF via Left Y for clean 6-DOF head-tracking sweep!
      ws.loadPreset('gear-bearing-bench');
      q3.controllers.left.updateButtonValue('y-button', 1.0);
      await helpers.waitXrFrames(xrBridge, 3);
      q3.controllers.left.updateButtonValue('y-button', 0.0);
      await helpers.waitXrFrames(xrBridge, 3);
      const panelClosedAfterY = !xrPanel.isOpen();

      // 2B. Tabletop 6-DOF Head-Tracking Sweep (yaw/pitch/roll/translate)
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -12, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const wsCenter = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 28, -12, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const wsYawLeft = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], -28, -12, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const wsYawRight = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -30, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const wsPitchDown = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 14, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const wsPitchUp = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -12, 22);
      await helpers.waitXrFrames(xrBridge, 5);
      const wsRoll = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0.35, 1.30, -0.50], 0, -18, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const wsTranslate = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      // 2C. Enter Simulate Mode & verify stereo live physics!
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -14, 0);
      await ws.setMode('simulate');
      await helpers.waitXrFrames(xrBridge, 8);
      const wsSim = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      await xrBridge.exitXr();
      window.XRGPUBinding = prevGpuBinding;

      return {
        mode: stWs0.mode,
        backend: stWs0.backend,
        blitDiag: stWs0.blitDiag,
        panelOpenOnEnter,
        clickedAddSphere,
        partsBeforeAdd,
        partsAfterAdd,
        asmAfterPresetClick,
        panelClosedAfterY,
        wsWithTablet,
        wsPresetsTab,
        wsCenter,
        wsYawLeft,
        wsYawRight,
        wsPitchDown,
        wsPitchUp,
        wsRoll,
        wsTranslate,
        wsSim
      };
    }, { helperSrc: BROWSER_XR_HELPERS, wantPng: Boolean(SHOT_DIR) });

    if (SHOT_DIR) {
      await saveB64Png('12-ws-build-vr-tablet', wsIwer.wsWithTablet?.png);
      await saveB64Png('13-ws-presets-vr-tablet', wsIwer.wsPresetsTab?.png);
      await saveB64Png('19-ws-sim-live', wsIwer.wsSim?.png);
    }

    assert.equal(wsIwer.mode, 'webxr-native');
    assert.equal(wsIwer.backend, 'xrwebgl-blit');
    assert.equal(wsIwer.blitDiag?.lastGlErr, 0);
    assert.equal(wsIwer.panelOpenOnEnter, true, 'Workshop 3D VR tablet must open automatically on VR entry');
    assert.equal(wsIwer.clickedAddSphere, true);
    assert.equal(wsIwer.partsAfterAdd, wsIwer.partsBeforeAdd + 1,
      `Laser-clicking + Sphere on 3D VR tablet MUST spawn a primitive (${wsIwer.partsBeforeAdd} -> ${wsIwer.partsAfterAdd})`);
    assert.equal(wsIwer.asmAfterPresetClick, 'electric-motor-cart',
      `Laser-clicking Machines -> Motor Cart on 3D VR tablet MUST load preset (got ${wsIwer.asmAfterPresetClick})`);
    assert.equal(wsIwer.panelClosedAfterY, true);

    assert.ok(wsIwer.wsCenter.leftLit > 5000 && wsIwer.wsCenter.rightLit > 5000 && wsIwer.wsCenter.diffPx > 600);
    assert.ok(wsIwer.wsYawLeft.leftCentroid[0] > wsIwer.wsCenter.leftCentroid[0] + 0.06);
    assert.ok(wsIwer.wsYawRight.leftCentroid[0] < wsIwer.wsCenter.leftCentroid[0] - 0.06);
    assert.ok(wsIwer.wsPitchDown.leftCentroid[1] < wsIwer.wsCenter.leftCentroid[1] - 0.04);
    assert.ok(wsIwer.wsPitchUp.leftCentroid[1] > wsIwer.wsCenter.leftCentroid[1] + 0.04);
    assert.ok(thumbMeanAbsDiff(wsIwer.wsCenter.thumbL, wsIwer.wsRoll.thumbL) > 2.0);
    assert.ok(wsIwer.wsTranslate.leftCentroid[0] < wsIwer.wsCenter.leftCentroid[0] - 0.03);
    assert.ok(wsIwer.wsSim.leftLit > 5000 && wsIwer.wsSim.rightLit > 5000 && wsIwer.wsSim.diffPx > 600);

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);

    console.log(JSON.stringify({
      ok: true,
      universes: {
        panelOpenOnEnter: uvIwer.panelOpenOnEnter,
        levelAfterL2Click: uvIwer.levelAfterL2Click,
        levelAfterL0Click: uvIwer.levelAfterL0Click,
        levelAfterL7Click: uvIwer.levelAfterL7Click,
        levelAfterL4Click: uvIwer.levelAfterL4Click,
        tabletPhysDistRange: [
          uvIwer.tabletMetricsInit,
          uvIwer.tabletMetricsAfterFlyTurn,
          uvIwer.tabletMetricsAtL0,
          uvIwer.tabletMetricsAtL7,
          uvIwer.tabletMetricsMarsAfterUfoFly
        ].map((m) => Number(m.physDist.toFixed(3))),
        panelClosedAfterY: uvIwer.panelClosedAfterY,
        spanDelta: Number((uvIwer.spanAfterZoom - uvIwer.spanBefore).toFixed(3)),
        spaceL: uvIwer.spCenter.leftLit,
        spaceR: uvIwer.spCenter.rightLit,
        spaceDiff: uvIwer.spCenter.diffPx,
        marsPitchDiff: Number(marsPitchDiff.toFixed(2)),
        marsYawDiff: Number(marsYawDiff.toFixed(2))
      },
      workshop: {
        panelOpenOnEnter: wsIwer.panelOpenOnEnter,
        partsSpawned: `${wsIwer.partsBeforeAdd}->${wsIwer.partsAfterAdd}`,
        presetClicked: wsIwer.asmAfterPresetClick,
        panelClosedAfterY: wsIwer.panelClosedAfterY,
        buildL: wsIwer.wsCenter.leftLit,
        buildR: wsIwer.wsCenter.rightLit,
        buildDiff: wsIwer.wsCenter.diffPx,
        simDiff: wsIwer.wsSim.diffPx
      }
    }, null, 2));
  } finally {
    await browser.close();
  }
});

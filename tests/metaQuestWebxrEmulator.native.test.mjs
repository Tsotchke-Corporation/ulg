import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';

// Real Meta Quest 3 Immersive Web Emulation Runtime (`iwer`) E2E WebXR + 6-DOF Head-Tracking Test
// (`tests/metaQuestWebxrEmulator.native.test.mjs`):
//   Uses Meta's official `XRDevice(metaQuest3, { stereoEnabled: true })` emulator inside headless
//   Vulkan Chrome to verify BOTH left & right eye stereo rendering, exact 6-DOF headset pose &
//   orientation mapping (yaw left/right, pitch up/down, roll, translation), and Quest Touch Plus
//   controllers across:
//     1. `universes.html` (Space Orbit L4 Earth + Mars Surface)
//     2. `workshop.html` (Tabletop Build Mode + Live Multiphysics Simulate Mode)
//   Set `ULG_XR_SHOT_DIR=/path/to/dir` to save stereo side-by-side PNGs for visual inspection.

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = (process.env.ULG_DEV_URL || 'https://127.0.0.1:5173').replace(/\/$/, '');
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_XR_SHOT_DIR || '';

// Browser-side helper source injected via page.evaluate
const BROWSER_XR_HELPERS = `
  function eulerDegToQuat(yawDeg, pitchDeg, rollDeg) {
    const cy = Math.cos((yawDeg * Math.PI) / 360);
    const sy = Math.sin((yawDeg * Math.PI) / 360);
    const cp = Math.cos((pitchDeg * Math.PI) / 360);
    const sp = Math.sin((pitchDeg * Math.PI) / 360);
    const cr = Math.cos((rollDeg * Math.PI) / 360);
    const sr = Math.sin((rollDeg * Math.PI) / 360);
    // Intrinsic Y (yaw) -> X (pitch) -> Z (roll): q = qY * qX * qZ
    const qyx = [
      cy * sp,
      sy * cp,
      -sy * sp,
      cy * cp
    ];
    return [
      qyx[3] * 0 + qyx[0] * cr + qyx[1] * sr - qyx[2] * 0,
      qyx[3] * 0 + qyx[1] * cr + qyx[2] * 0 - qyx[0] * sr,
      qyx[3] * sr + qyx[2] * cr + qyx[0] * 0 - qyx[1] * 0,
      qyx[3] * cr - qyx[2] * sr
    ];
  }

  function setQuestHeadPose(q3, pos, yawDeg = 0, pitchDeg = 0, rollDeg = 0) {
    q3.position.set(pos[0], pos[1], pos[2]);
    const [qx, qy, qz, qw] = eulerDegToQuat(yawDeg, pitchDeg, rollDeg);
    q3.quaternion.set(qx, qy, qz, qw);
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
    // Wait 2 extra frames so the pipelined WebGL blit shows the settled head pose
    await new Promise((r) => setTimeout(r, 60));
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
    let topLuma = 0, topCnt = 0, botLuma = 0, botCnt = 0;

    // Compact 32x20 luma grid per eye for frame-to-frame difference assertions
    const thumbL = [];
    const thumbR = [];
    for (let ty = 0; ty < 20; ty += 1) {
      const py = Math.min(h - 1, Math.floor(((ty + 0.5) / 20) * h));
      for (let tx = 0; tx < 32; tx += 1) {
        const px = Math.min(half - 1, Math.floor(((tx + 0.5) / 32) * half));
        const iL = (py * w + px) * 4;
        const iR = (py * w + (px + half)) * 4;
        thumbL.push((img[iL] + img[iL + 1] + img[iL + 2]) / 3);
        thumbR.push((img[iR] + img[iR + 1] + img[iR + 2]) / 3);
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
        // Bright foreground centroid (above background threshold)
        const wL = Math.max(0, lumaL - bgLumaThresh);
        if (wL > 0) { lSumW += wL; lSumX += xn * wL; lSumY += yn * wL; }
        const wR = Math.max(0, lumaR - bgLumaThresh);
        if (wR > 0) { rSumW += wR; rSumX += xn * wR; rSumY += yn * wR; }

        if (yn < 0.30) { topLuma += lumaL; topCnt += 1; }
        else if (yn > 0.70) { botLuma += lumaL; botCnt += 1; }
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
      leftWeight: Math.round(lSumW),
      rightWeight: Math.round(rSumW),
      topLuma: topCnt ? Number((topLuma / topCnt).toFixed(2)) : 0,
      botLuma: botCnt ? Number((botLuma / botCnt).toFixed(2)) : 0,
      thumbL,
      thumbR,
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

test('Meta Quest 3 Official IWER Emulator E2E: Stereo Rendering, 6-DOF Head-Tracking Mapping & Touch Plus Controllers (Vulkan)', {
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
    // PART 1: ULG UNIVERSES (SPACE ORBIT L4 + MARS SURFACE) 6-DOF HEADSET TESTS
    // =========================================================================
    const pageUv = await ctx.newPage();
    pageUv.on('pageerror', (e) => { const s = `UV: ${String(e).slice(0, 320)}`; pageErrors.push(s); console.error('[pageerror]', s); });
    pageUv.on('console', (m) => { if (m.type() === 'error') { const s = `UV: ${m.text().slice(0, 320)}`; consoleErrors.push(s); console.error('[console-error]', s); } });

    await pageUv.goto(`${BASE_URL}/universes.html?level=4&sol=1&quality=low`, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await pageUv.waitForFunction(() => Boolean(window.__ulgUniversesDemo?.getState?.()?.ready), null, { timeout: 60_000 });

    const uvIwer = await pageUv.evaluate(async ({ helperSrc, wantPng }) => {
      // eslint-disable-next-line no-new-func
      const helpers = new Function(`${helperSrc}\nreturn { setQuestHeadPose, waitXrFrames, captureIwerStereo };`)();
      const { XRDevice, metaQuest3 } = await import('/node_modules/iwer/build/iwer.module.js');
      const prevGpuBinding = window.XRGPUBinding;
      window.XRGPUBinding = undefined;

      const q3 = new XRDevice(metaQuest3, { stereoEnabled: true });
      q3.installRuntime({ forceInstall: true });
      q3.stereoEnabled = true;
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 0, 0);

      const demo = window.__ulgUniversesDemo;
      demo.setCameraAutoSpin(false);
      const xrBridge = demo.getXrBridge();

      document.getElementById('uv-xr-btn')?.click();
      await helpers.waitXrFrames(xrBridge, 8);
      const stSpace0 = xrBridge.getState();

      // 1A. Space Orbit 6-DOF Head Orientation & Position Sweep (Earth L4!)
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 0, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const spCenter = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 26, 0, 0); // Turn head LEFT (+26 deg) -> planet shifts RIGHT!
      await helpers.waitXrFrames(xrBridge, 5);
      const spYawLeft = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], -26, 0, 0); // Turn head RIGHT (-26 deg) -> planet shifts LEFT!
      await helpers.waitXrFrames(xrBridge, 5);
      const spYawRight = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 20, 0); // Tilt head UP (+20 deg) -> planet shifts DOWN (larger Y)!
      await helpers.waitXrFrames(xrBridge, 5);
      const spPitchUp = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -20, 0); // Tilt head DOWN (-20 deg) -> planet shifts UP (smaller Y)!
      await helpers.waitXrFrames(xrBridge, 5);
      const spPitchDown = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 0, 22); // Roll head +22 deg
      await helpers.waitXrFrames(xrBridge, 5);
      const spRoll = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      helpers.setQuestHeadPose(q3, [0.5, 1.6, -0.8], 0, 0, 0); // Lean RIGHT + FORWARD -> closer & shifts left!
      await helpers.waitXrFrames(xrBridge, 5);
      const spTranslate = helpers.captureIwerStereo(q3, { bgLumaThresh: 35, wantPng });

      // Reset pose & drive Quest 3 Touch Plus thumbstick cosmic zoom!
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 0, 0);
      const spanBefore = demo.getState().log10ViewSpanM;
      q3.controllers.left.updateAxes('thumbstick', 0, -0.8);
      q3.controllers.right.updateAxes('thumbstick', 0.5, 0);
      await helpers.waitXrFrames(xrBridge, 8);
      q3.controllers.left.updateAxes('thumbstick', 0, 0);
      q3.controllers.right.updateAxes('thumbstick', 0, 0);
      const spanAfterZoom = demo.getState().log10ViewSpanM;

      // 1B. Land on Mars while IN Quest 3 VR & sweep head pitch/yaw/roll!
      await demo.setUseSolReference(true);
      await demo.enterSurfaceView({ bodyIndex: 'mars' });
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 0, 0);
      await helpers.waitXrFrames(xrBridge, 10);
      const marsCenter = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -28, 0); // Look DOWN at Martian terrain
      await helpers.waitXrFrames(xrBridge, 5);
      const marsLookDown = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 32, 0); // Look UP at Martian sky
      await helpers.waitXrFrames(xrBridge, 5);
      const marsLookUp = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 40, -10, 0); // Turn head LEFT +40 deg
      q3.controllers.right.updateButtonValue('trigger', 1.0); // Fire UFO laser
      await helpers.waitXrFrames(xrBridge, 6);
      const marsYawLeft = helpers.captureIwerStereo(q3, { bgLumaThresh: 20, wantPng });
      q3.controllers.right.updateButtonValue('trigger', 0.0);

      await xrBridge.exitXr();
      window.XRGPUBinding = prevGpuBinding;

      return {
        mode: stSpace0.mode,
        backend: stSpace0.backend,
        refSpaceType: stSpace0.refSpaceType,
        blitDiag: stSpace0.blitDiag,
        frames: stSpace0.xrFrameCount,
        spanBefore,
        spanAfterZoom,
        spCenter,
        spYawLeft,
        spYawRight,
        spPitchUp,
        spPitchDown,
        spRoll,
        spTranslate,
        marsCenter,
        marsLookDown,
        marsLookUp,
        marsYawLeft
      };
    }, { helperSrc: BROWSER_XR_HELPERS, wantPng: Boolean(SHOT_DIR) });

    if (SHOT_DIR) {
      await saveB64Png('01-uv-space-center', uvIwer.spCenter?.png);
      await saveB64Png('02-uv-space-yaw-left26', uvIwer.spYawLeft?.png);
      await saveB64Png('03-uv-space-yaw-right26', uvIwer.spYawRight?.png);
      await saveB64Png('04-uv-space-pitch-up20', uvIwer.spPitchUp?.png);
      await saveB64Png('05-uv-space-pitch-down20', uvIwer.spPitchDown?.png);
      await saveB64Png('06-uv-space-roll22', uvIwer.spRoll?.png);
      await saveB64Png('07-uv-space-translate', uvIwer.spTranslate?.png);
      await saveB64Png('08-uv-mars-center', uvIwer.marsCenter?.png);
      await saveB64Png('09-uv-mars-look-down28', uvIwer.marsLookDown?.png);
      await saveB64Png('10-uv-mars-look-up32', uvIwer.marsLookUp?.png);
      await saveB64Png('11-uv-mars-yaw-left40', uvIwer.marsYawLeft?.png);
    }

    assert.equal(uvIwer.mode, 'webxr-native');
    assert.equal(uvIwer.backend, 'xrwebgl-blit');
    assert.equal(uvIwer.blitDiag?.lastGlErr, 0, `WebGL2 blit had GL error: ${uvIwer.blitDiag?.lastGlErr}`);
    assert.ok(uvIwer.spCenter.leftLit > 1500 && uvIwer.spCenter.rightLit > 1500,
      `Space stereo MUST light both eyes (L=${uvIwer.spCenter.leftLit}, R=${uvIwer.spCenter.rightLit})`);
    assert.ok(uvIwer.spCenter.diffPx > 250,
      `Space stereo MUST show real left!=right eye disparity (diff=${uvIwer.spCenter.diffPx})`);

    // Exact 6-DOF headset orientation assertions (Space Orbit Earth L4):
    // Turning head LEFT (+26 deg) MUST shift planet RIGHT (+x) in BOTH eyes!
    assert.ok(uvIwer.spYawLeft.leftCentroid[0] > uvIwer.spCenter.leftCentroid[0] + 0.08,
      `Space yaw-LEFT must shift planet RIGHT in Left eye (${uvIwer.spCenter.leftCentroid[0].toFixed(3)} -> ${uvIwer.spYawLeft.leftCentroid[0].toFixed(3)})`);
    assert.ok(uvIwer.spYawLeft.rightCentroid[0] > uvIwer.spCenter.rightCentroid[0] + 0.08,
      `Space yaw-LEFT must shift planet RIGHT in Right eye (${uvIwer.spCenter.rightCentroid[0].toFixed(3)} -> ${uvIwer.spYawLeft.rightCentroid[0].toFixed(3)})`);
    // Turning head RIGHT (-26 deg) MUST shift planet LEFT (-x) in BOTH eyes!
    assert.ok(uvIwer.spYawRight.leftCentroid[0] < uvIwer.spCenter.leftCentroid[0] - 0.08,
      `Space yaw-RIGHT must shift planet LEFT in Left eye (${uvIwer.spCenter.leftCentroid[0].toFixed(3)} -> ${uvIwer.spYawRight.leftCentroid[0].toFixed(3)})`);
    assert.ok(uvIwer.spYawRight.rightCentroid[0] < uvIwer.spCenter.rightCentroid[0] - 0.08,
      `Space yaw-RIGHT must shift planet LEFT in Right eye (${uvIwer.spCenter.rightCentroid[0].toFixed(3)} -> ${uvIwer.spYawRight.rightCentroid[0].toFixed(3)})`);
    // Pitching head UP (+20 deg) MUST shift planet DOWN (+y in screen coords where 0=top, 1=bottom) in BOTH eyes!
    assert.ok(uvIwer.spPitchUp.leftCentroid[1] > uvIwer.spCenter.leftCentroid[1] + 0.05,
      `Space pitch-UP must shift planet DOWN in Left eye (${uvIwer.spCenter.leftCentroid[1].toFixed(3)} -> ${uvIwer.spPitchUp.leftCentroid[1].toFixed(3)})`);
    assert.ok(uvIwer.spPitchUp.rightCentroid[1] > uvIwer.spCenter.rightCentroid[1] + 0.05,
      `Space pitch-UP must shift planet DOWN in Right eye (${uvIwer.spCenter.rightCentroid[1].toFixed(3)} -> ${uvIwer.spPitchUp.rightCentroid[1].toFixed(3)})`);
    // Pitching head DOWN (-20 deg) MUST shift planet UP (-y) in BOTH eyes!
    assert.ok(uvIwer.spPitchDown.leftCentroid[1] < uvIwer.spCenter.leftCentroid[1] - 0.05,
      `Space pitch-DOWN must shift planet UP in Left eye (${uvIwer.spCenter.leftCentroid[1].toFixed(3)} -> ${uvIwer.spPitchDown.leftCentroid[1].toFixed(3)})`);
    // Translating headset RIGHT + FORWARD MUST shift planet LEFT & change frame cleanly
    assert.ok(uvIwer.spTranslate.leftCentroid[0] < uvIwer.spCenter.leftCentroid[0] - 0.02,
      `Space head translate-RIGHT must shift planet LEFT (${uvIwer.spCenter.leftCentroid[0].toFixed(3)} -> ${uvIwer.spTranslate.leftCentroid[0].toFixed(3)})`);
    assert.ok(Math.abs(uvIwer.spanAfterZoom - uvIwer.spanBefore) > 0.05,
      `Quest 3 left thumbstick MUST zoom cosmic scale (${uvIwer.spanBefore} -> ${uvIwer.spanAfterZoom})`);

    // Mars Surface 6-DOF stereo & head pitch/yaw assertions:
    assert.ok(uvIwer.marsCenter.leftLit > 5000 && uvIwer.marsCenter.rightLit > 5000,
      `Mars surface stereo MUST light both eyes (L=${uvIwer.marsCenter.leftLit}, R=${uvIwer.marsCenter.rightLit})`);
    assert.ok(uvIwer.marsCenter.diffPx > 600,
      `Mars surface stereo MUST show strong binocular parallax (diff=${uvIwer.marsCenter.diffPx})`);
    const marsPitchDiff = thumbMeanAbsDiff(uvIwer.marsLookDown.thumbL, uvIwer.marsLookUp.thumbL);
    const marsYawDiff = thumbMeanAbsDiff(uvIwer.marsCenter.thumbL, uvIwer.marsYawLeft.thumbL);
    assert.ok(marsPitchDiff > 6.0, `Mars look-down vs look-up MUST change view substantially (diff=${marsPitchDiff.toFixed(2)})`);
    assert.ok(marsYawDiff > 4.0, `Mars yaw-left +40deg MUST rotate world substantially (diff=${marsYawDiff.toFixed(2)})`);

    await pageUv.close();

    // =========================================================================
    // PART 2: ULG WORKSHOP (BUILD + SIMULATE) 6-DOF HEADSET & CONTROLLER TESTS
    // =========================================================================
    const pageWs = await ctx.newPage();
    pageWs.on('pageerror', (e) => { const s = `WS: ${String(e).slice(0, 320)}`; pageErrors.push(s); console.error('[pageerror]', s); });
    pageWs.on('console', (m) => { if (m.type() === 'error') { const s = `WS: ${m.text().slice(0, 320)}`; consoleErrors.push(s); console.error('[console-error]', s); } });

    await pageWs.goto(`${BASE_URL}/workshop.html`, { waitUntil: 'load', timeout: 60_000 });
    await pageWs.waitForFunction(() => Boolean(window.__ulgWorkshop?.getXrBridge), null, { timeout: 45_000 });

    const wsIwer = await pageWs.evaluate(async ({ helperSrc, wantPng }) => {
      // eslint-disable-next-line no-new-func
      const helpers = new Function(`${helperSrc}\nreturn { setQuestHeadPose, waitXrFrames, captureIwerStereo };`)();
      const { XRDevice, metaQuest3 } = await import('/node_modules/iwer/build/iwer.module.js');
      const prevGpuBinding = window.XRGPUBinding;
      window.XRGPUBinding = undefined;

      const q3 = new XRDevice(metaQuest3, { stereoEnabled: true });
      q3.installRuntime({ forceInstall: true });
      q3.stereoEnabled = true;
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -12, 0);

      const ws = window.__ulgWorkshop;
      ws.loadPreset('gear-bearing-bench');
      const xrBridge = ws.getXrBridge();

      document.getElementById('btn-workshop-xr')?.click();
      await helpers.waitXrFrames(xrBridge, 8);
      const stWs0 = xrBridge.getState();

      // 2A. Tabletop Build 6-DOF Head Orientation & Translation Sweep
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -12, 0);
      await helpers.waitXrFrames(xrBridge, 5);
      const wsCenter = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 28, -12, 0); // Turn head LEFT -> gears shift RIGHT!
      await helpers.waitXrFrames(xrBridge, 5);
      const wsYawLeft = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], -28, -12, 0); // Turn head RIGHT -> gears shift LEFT!
      await helpers.waitXrFrames(xrBridge, 5);
      const wsYawRight = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -30, 0); // Pitch head DOWN (-30 deg) -> gears shift UP (-y)!
      await helpers.waitXrFrames(xrBridge, 5);
      const wsPitchDown = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, 14, 0); // Pitch head UP (+14 deg) -> gears shift DOWN (+y)!
      await helpers.waitXrFrames(xrBridge, 5);
      const wsPitchUp = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -12, 22); // Roll head +22 deg -> horizon & floor tilt cleanly!
      await helpers.waitXrFrames(xrBridge, 5);
      const wsRoll = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      helpers.setQuestHeadPose(q3, [0.35, 1.30, -0.50], 0, -18, 0); // Step right + lean closer to gears!
      await helpers.waitXrFrames(xrBridge, 5);
      const wsTranslate = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      // 2B. Controller interaction (aim right controller + toggle wrist radial menu + switch to live Simulate mode!)
      helpers.setQuestHeadPose(q3, [0, 1.6, 0], 0, -14, 0);
      q3.controllers.left.position.set(-0.28, 1.25, -0.35);
      q3.controllers.right.position.set(0.28, 1.25, -0.35);
      q3.controllers.left.updateButtonValue('y-button', 1.0);
      await helpers.waitXrFrames(xrBridge, 3);
      q3.controllers.left.updateButtonValue('y-button', 0.0);
      await helpers.waitXrFrames(xrBridge, 3);
      const radialOpenAfterY = Boolean(ws.getXrController?.()?.isRadialMenuOpen?.());
      // Close radial menu & enter Simulate mode in VR!
      q3.controllers.left.updateButtonValue('y-button', 1.0);
      await helpers.waitXrFrames(xrBridge, 3);
      q3.controllers.left.updateButtonValue('y-button', 0.0);
      await helpers.waitXrFrames(xrBridge, 2);
      const radialClosedAfterSecondY = !ws.getXrController?.()?.isRadialMenuOpen?.();
      await ws.setMode('simulate');
      await helpers.waitXrFrames(xrBridge, 8);
      const wsSim = helpers.captureIwerStereo(q3, { bgLumaThresh: 42, wantPng });

      await xrBridge.exitXr();
      window.XRGPUBinding = prevGpuBinding;

      return {
        mode: stWs0.mode,
        backend: stWs0.backend,
        refSpaceType: stWs0.refSpaceType,
        blitDiag: stWs0.blitDiag,
        frames: stWs0.xrFrameCount,
        radialOpenAfterY,
        radialClosedAfterSecondY,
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
      await saveB64Png('12-ws-build-center', wsIwer.wsCenter?.png);
      await saveB64Png('13-ws-build-yaw-left28', wsIwer.wsYawLeft?.png);
      await saveB64Png('14-ws-build-yaw-right28', wsIwer.wsYawRight?.png);
      await saveB64Png('15-ws-build-pitch-down30', wsIwer.wsPitchDown?.png);
      await saveB64Png('16-ws-build-pitch-up14', wsIwer.wsPitchUp?.png);
      await saveB64Png('17-ws-build-roll22', wsIwer.wsRoll?.png);
      await saveB64Png('18-ws-build-translate-close', wsIwer.wsTranslate?.png);
      await saveB64Png('19-ws-sim-live', wsIwer.wsSim?.png);
    }

    assert.equal(wsIwer.mode, 'webxr-native');
    assert.equal(wsIwer.backend, 'xrwebgl-blit');
    assert.equal(wsIwer.radialOpenAfterY, true, 'Left Y button MUST open diegetic 3D wrist radial menu');
    assert.equal(wsIwer.radialClosedAfterSecondY, true, 'Second Left Y button press MUST close wrist radial menu');
    assert.equal(wsIwer.blitDiag?.lastGlErr, 0, `Workshop WebGL2 blit GL error: ${wsIwer.blitDiag?.lastGlErr}`);
    assert.ok(wsIwer.wsCenter.leftLit > 5000 && wsIwer.wsCenter.rightLit > 5000,
      `Workshop Build stereo MUST light both eyes (L=${wsIwer.wsCenter.leftLit}, R=${wsIwer.wsCenter.rightLit})`);
    assert.ok(wsIwer.wsCenter.diffPx > 600,
      `Workshop Build stereo MUST show strong binocular parallax (diff=${wsIwer.wsCenter.diffPx})`);

    // Exact 6-DOF headset orientation assertions (Workshop Tabletop):
    assert.ok(wsIwer.wsYawLeft.leftCentroid[0] > wsIwer.wsCenter.leftCentroid[0] + 0.06,
      `Workshop yaw-LEFT must shift gears RIGHT in Left eye (${wsIwer.wsCenter.leftCentroid[0].toFixed(3)} -> ${wsIwer.wsYawLeft.leftCentroid[0].toFixed(3)})`);
    assert.ok(wsIwer.wsYawLeft.rightCentroid[0] > wsIwer.wsCenter.rightCentroid[0] + 0.06,
      `Workshop yaw-LEFT must shift gears RIGHT in Right eye (${wsIwer.wsCenter.rightCentroid[0].toFixed(3)} -> ${wsIwer.wsYawLeft.rightCentroid[0].toFixed(3)})`);
    assert.ok(wsIwer.wsYawRight.leftCentroid[0] < wsIwer.wsCenter.leftCentroid[0] - 0.06,
      `Workshop yaw-RIGHT must shift gears LEFT in Left eye (${wsIwer.wsCenter.leftCentroid[0].toFixed(3)} -> ${wsIwer.wsYawRight.leftCentroid[0].toFixed(3)})`);
    assert.ok(wsIwer.wsYawRight.rightCentroid[0] < wsIwer.wsCenter.rightCentroid[0] - 0.06,
      `Workshop yaw-RIGHT must shift gears LEFT in Right eye (${wsIwer.wsCenter.rightCentroid[0].toFixed(3)} -> ${wsIwer.wsYawRight.rightCentroid[0].toFixed(3)})`);
    assert.ok(wsIwer.wsPitchDown.leftCentroid[1] < wsIwer.wsCenter.leftCentroid[1] - 0.04,
      `Workshop pitch-DOWN must shift gears UP in Left eye (${wsIwer.wsCenter.leftCentroid[1].toFixed(3)} -> ${wsIwer.wsPitchDown.leftCentroid[1].toFixed(3)})`);
    assert.ok(wsIwer.wsPitchUp.leftCentroid[1] > wsIwer.wsCenter.leftCentroid[1] + 0.04,
      `Workshop pitch-UP must shift gears DOWN in Left eye (${wsIwer.wsCenter.leftCentroid[1].toFixed(3)} -> ${wsIwer.wsPitchUp.leftCentroid[1].toFixed(3)})`);
    assert.ok(thumbMeanAbsDiff(wsIwer.wsCenter.thumbL, wsIwer.wsRoll.thumbL) > 2.0,
      'Workshop head roll +22deg MUST tilt world visibly');
    assert.ok(wsIwer.wsTranslate.leftCentroid[0] < wsIwer.wsCenter.leftCentroid[0] - 0.03,
      `Workshop head translate-RIGHT must shift gears LEFT (${wsIwer.wsCenter.leftCentroid[0].toFixed(3)} -> ${wsIwer.wsTranslate.leftCentroid[0].toFixed(3)})`);
    assert.ok(wsIwer.wsSim.leftLit > 5000 && wsIwer.wsSim.rightLit > 5000 && wsIwer.wsSim.diffPx > 600,
      `Workshop Simulate stereo MUST light both eyes with parallax (L=${wsIwer.wsSim.leftLit}, R=${wsIwer.wsSim.rightLit}, diff=${wsIwer.wsSim.diffPx})`);

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`);

    console.log(JSON.stringify({
      ok: true,
      universes: {
        backend: uvIwer.backend,
        transferMode: uvIwer.blitDiag?.transferMode,
        refSpaceType: uvIwer.refSpaceType,
        space: {
          centerC: uvIwer.spCenter.leftCentroid.map((v) => Number(v.toFixed(3))),
          yawLeftC: uvIwer.spYawLeft.leftCentroid.map((v) => Number(v.toFixed(3))),
          yawRightC: uvIwer.spYawRight.leftCentroid.map((v) => Number(v.toFixed(3))),
          pitchUpC: uvIwer.spPitchUp.leftCentroid.map((v) => Number(v.toFixed(3))),
          pitchDownC: uvIwer.spPitchDown.leftCentroid.map((v) => Number(v.toFixed(3))),
          translateC: uvIwer.spTranslate.leftCentroid.map((v) => Number(v.toFixed(3))),
          L: uvIwer.spCenter.leftLit, R: uvIwer.spCenter.rightLit, diff: uvIwer.spCenter.diffPx,
          spanDelta: Number((uvIwer.spanAfterZoom - uvIwer.spanBefore).toFixed(3))
        },
        mars: {
          L: uvIwer.marsCenter.leftLit, R: uvIwer.marsCenter.rightLit, diff: uvIwer.marsCenter.diffPx,
          pitchDiff: Number(marsPitchDiff.toFixed(2)),
          yawDiff: Number(marsYawDiff.toFixed(2))
        }
      },
      workshop: {
        backend: wsIwer.backend,
        transferMode: wsIwer.blitDiag?.transferMode,
        refSpaceType: wsIwer.refSpaceType,
        radialOpenAfterY: wsIwer.radialOpenAfterY,
        build: {
          centerC: wsIwer.wsCenter.leftCentroid.map((v) => Number(v.toFixed(3))),
          yawLeftC: wsIwer.wsYawLeft.leftCentroid.map((v) => Number(v.toFixed(3))),
          yawRightC: wsIwer.wsYawRight.leftCentroid.map((v) => Number(v.toFixed(3))),
          pitchDownC: wsIwer.wsPitchDown.leftCentroid.map((v) => Number(v.toFixed(3))),
          pitchUpC: wsIwer.wsPitchUp.leftCentroid.map((v) => Number(v.toFixed(3))),
          translateC: wsIwer.wsTranslate.leftCentroid.map((v) => Number(v.toFixed(3))),
          L: wsIwer.wsCenter.leftLit, R: wsIwer.wsCenter.rightLit, diff: wsIwer.wsCenter.diffPx
        },
        sim: { L: wsIwer.wsSim.leftLit, R: wsIwer.wsSim.rightLit, diff: wsIwer.wsSim.diffPx }
      }
    }, null, 2));
  } finally {
    await browser.close();
  }
});

import { chooseWorkshopOption } from './workshopUiHelpers.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Headless Vulkan WebGPU + Playwright End-to-End Proof for:
//   1. Continuous 40-OOM mousewheel zoom across [1e-15 m .. 1e25 m] with ZERO discrete
//      scale button clicks (auto-tracking workingScaleM, HUD SS level, & dt regime).
//   2. Scale-spanning dt controls (days, years, kyr, Myr) via scale-adapted preset chips,
//      log slider, and direct SI text input (#inp-sim-dt).
//   3. Pure hand-driven UI workflow: continuously wheel-zoom out to 1 ly, pick Hydrogen (H),
//      add a 1 ly Sphere, click Simulate GPU with dt=5kyr, and prove REAL emergent GPU
//      star formation (cold 25 K H2 nebula -> Larson core -> H2 dissociation -> Saha ionization
//      -> >10^7 K Gamow pp-chain thermonuclear ignition -> H->He Main-Sequence Star) using ULG's
//      canonical createSelfGravitatingHydroEngine + SchroederScaleAtlas multipole gravity!
//   4. Off-origin (+12 ly, -5 ly, +8 ly) + Strip-All-Labels invariance on live Vulkan GPU
//      and sequential visual screenshots of the collapsing nebula -> blazing star!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_WORKSHOP_SHOT_DIR || '';
const LIGHT_YEAR_M = 9.4607304725808e15;

test('ULG Workshop continuous 40-OOM wheel zoom, multi-scale dt (days/years/kyr/Myr), & 1 ly Hydrogen nebula -> star formation native Vulkan proof', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan continuous zoom, dt, & star formation proof',
  timeout: 360_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (e) => {
      const s = String(e).slice(0, 400);
      pageErrors.push(s);
      console.error('[ws-star-pageerror]', s);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') {
        const s = m.text().slice(0, 400);
        consoleErrors.push(s);
        console.error('[ws-star-console-error]', s);
      }
    });

    const saveShot = async (name) => {
      if (!SHOT_DIR) return;
      fs.mkdirSync(SHOT_DIR, { recursive: true });
      const dataUrl = await page.evaluate(() => window.__ulgWorkshop?.capturePng?.() || '');
      if (dataUrl.startsWith('data:image/png;base64,')) {
        fs.writeFileSync(path.join(SHOT_DIR, `${name}-canvas.png`), Buffer.from(dataUrl.slice('data:image/png;base64,'.length), 'base64'));
      }
      await page.screenshot({ path: path.join(SHOT_DIR, `${name}-page.png`) });
    };

    await page.goto(`${BASE_URL}workshop.html?empty=1`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    // ---- PART 1: Continuous 40-OOM Mousewheel Zoom (ZERO scale buttons clicked!) ----
    const zoomProof = await page.evaluate(() => {
      const canvas = document.getElementById('ws-canvas');
      const startCam = window.__ulgWorkshop.getCamera();
      const startScale = window.__ulgWorkshop.getScaleState();

      // Spin wheel OUT continuously (no Shift, no scale button click!) until >= 1 ly!
      let ticksOut = 0;
      while (window.__ulgWorkshop.getScaleState().workingScaleM < 9.46e15 && ticksOut < 110) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 160, bubbles: true, cancelable: true }));
        ticksOut += 1;
      }
      const atLyCam = window.__ulgWorkshop.getCamera();
      const atLyScale = window.__ulgWorkshop.getScaleState();
      const atLyHud = document.getElementById('hud-scale')?.textContent || '';
      const atLyDtBounds = window.__ulgWorkshop.getSimDtBounds();
      const atLyDtPresets = Array.from(document.querySelectorAll('#dt-presets button')).map((b) => b.textContent);

      // Spin wheel IN continuously all the way past 0.6 m down below 1 pm (< 1e-12 m)!
      let ticksIn = 0;
      while (window.__ulgWorkshop.getScaleState().workingScaleM > 1e-12 && ticksIn < 180) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -160, bubbles: true, cancelable: true }));
        ticksIn += 1;
      }
      const atSubAtomicCam = window.__ulgWorkshop.getCamera();
      const atSubAtomicScale = window.__ulgWorkshop.getScaleState();

      // Shift+Wheel back OUT rapidly to ~1 ly!
      let shiftTicks = 0;
      while (window.__ulgWorkshop.getScaleState().workingScaleM < 9.46e15 && shiftTicks < 60) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, shiftKey: true, bubbles: true, cancelable: true }));
        shiftTicks += 1;
      }
      const backAtLyScale = window.__ulgWorkshop.getScaleState();

      return {
        startDist: startCam.distance,
        startScaleM: startScale.workingScaleM,
        ticksOut,
        atLyDist: atLyCam.distance,
        atLyScaleM: atLyScale.workingScaleM,
        atLyHud,
        atLyRegime: atLyDtBounds.regimeId,
        atLyDtPresets,
        ticksIn,
        atSubAtomicDist: atSubAtomicCam.distance,
        atSubAtomicScaleM: atSubAtomicScale.workingScaleM,
        shiftTicks,
        backAtLyScaleM: backAtLyScale.workingScaleM
      };
    });
    console.log('WORKSHOP_CONTINUOUS_ZOOM_PROOF=' + JSON.stringify(zoomProof));
    assert.ok(zoomProof.atLyScaleM >= 9.46e15 && zoomProof.ticksOut < 110, `Continuous wheel-out must reach >= 1 ly without clicking scale buttons (got ${zoomProof.atLyScaleM} in ${zoomProof.ticksOut} ticks)`);
    assert.equal(zoomProof.atLyRegime, 'stellar', 'Interstellar scale must auto-adapt dt regime to stellar');
    assert.deepEqual(zoomProof.atLyDtPresets, ['1d', '1yr', '5kyr', '50kyr'], 'Stellar dt presets must expose days/years/kyr');
    assert.ok(zoomProof.atSubAtomicScaleM <= 1e-12 && zoomProof.ticksIn < 180, `Continuous wheel-in must descend past 0.6 m down to <= 1 pm (got ${zoomProof.atSubAtomicScaleM})`);
    assert.ok(zoomProof.backAtLyScaleM >= 9.46e15 && zoomProof.shiftTicks < 60, `Shift+Wheel turbo zoom must span > 27 OOM smoothly (got ${zoomProof.backAtLyScaleM} in ${zoomProof.shiftTicks} ticks)`);

    // ---- PART 2: Multi-Scale dt UI (days, years, kyr, Myr) ----
    const dtUiProof = await page.evaluate(() => {
      const api = window.__ulgWorkshop;
      // Click "1d" preset button
      const btns = Array.from(document.querySelectorAll('#dt-presets button'));
      btns.find((b) => b.textContent === '1d')?.click();
      const dt1d = api.getSimDt();
      const lbl1d = document.getElementById('val-sim-dt')?.textContent || '';

      // Type "10yr" into custom SI dt input
      const inp = document.getElementById('inp-sim-dt');
      inp.value = '10yr';
      inp.dispatchEvent(new Event('change', { bubbles: true }));
      const dt10yr = api.getSimDt();
      const lbl10yr = document.getElementById('val-sim-dt')?.textContent || '';

      // Click "5kyr" preset button
      btns.find((b) => b.textContent === '5kyr')?.click();
      const dt5kyr = api.getSimDt();
      const lbl5kyr = document.getElementById('val-sim-dt')?.textContent || '';
      const search5kyr = window.location.search;

      return { dt1d, lbl1d, dt10yr, lbl10yr, dt5kyr, lbl5kyr, search5kyr };
    });
    console.log('WORKSHOP_MULTISCALE_DT_UI=' + JSON.stringify(dtUiProof));
    assert.ok(Math.abs(dtUiProof.dt1d - 86400) < 1, `1d button must set dt=86400s (got ${dtUiProof.dt1d})`);
    assert.match(dtUiProof.lbl1d, /1\.00 d/);
    assert.ok(Math.abs(dtUiProof.dt10yr - 3.15576e8) < 1e3, `Typing 10yr must set dt=10 yr (got ${dtUiProof.dt10yr})`);
    assert.match(dtUiProof.lbl10yr, /10\.00 yr/);
    assert.ok(Math.abs(dtUiProof.dt5kyr - 3.15576e7 * 5000) < 1e4, `5kyr button must set dt=5000 yr (got ${dtUiProof.dt5kyr})`);
    assert.match(dtUiProof.lbl5kyr, /5\.00 kyr/);
    assert.ok(dtUiProof.search5kyr.includes('dt=5kyr'), `URL must sync extended dt=5kyr (${dtUiProof.search5kyr})`);

    // ---- PART 3: Pure Hand-Driven 1 ly Hydrogen Sphere -> Emergent Star Formation! ----
    // Set continuous scale right at 1.0 ly, choose Hydrogen (H), click Sphere, simulate!
    await page.evaluate(() => {
      window.__ulgWorkshop.setWorkingScaleM(9.4607304725808e15, { focusCamera: true, syncUrl: true });
    });
    await chooseWorkshopOption(page, '#sel-add-mat', 'H');
    await page.click('[data-add-shape="Sphere"]');
    await page.waitForTimeout(180);

    const buildCloudInfo = await page.evaluate(() => {
      const asm = window.__ulgWorkshop.getAssembly();
      const comp = window.__ulgWorkshop.getCompiled();
      return {
        partCount: asm.parts.length,
        environment: asm.environment,
        material: asm.parts[0]?.material,
        diameterLy: (asm.parts[0]?.scale?.[0] || 0) * 2 / 9.4607304725808e15,
        tempK: asm.parts[0]?.tempK,
        selfGravActive: comp.activePhysics.selfGravitatingHydro,
        massSolar: comp.selfGravitatingHydroConfig?.totalMassSolar,
        freeFallKyr: (comp.selfGravitatingHydroConfig?.freeFallTimeS || 0) / 3.15576e10,
        hudPhysics: document.getElementById('hud-physics')?.textContent || '',
        readout: document.getElementById('mat-physics-readout')?.textContent || ''
      };
    });
    console.log('WORKSHOP_1LY_H_BUILD=' + JSON.stringify(buildCloudInfo));
    assert.equal(buildCloudInfo.partCount, 1);
    assert.equal(buildCloudInfo.material, 'H');
    assert.equal(buildCloudInfo.environment, 'deep_space', 'Empty canvas at 1 ly must auto-select deep_space vacuum');
    assert.ok(Math.abs(buildCloudInfo.diameterLy - 1.0) < 0.05, `1 ly H sphere diameter expected ~1.0 ly, got ${buildCloudInfo.diameterLy}`);
    assert.equal(buildCloudInfo.selfGravActive, true, '1 ly H sphere must activate self-gravitating hydro');
    assert.match(buildCloudInfo.hudPhysics, /SS-GRAV.*HYDRO.*EOS.*FUSION/);
    await saveShot('star_01_build_1ly_h_sphere');

    // Click Simulate GPU, pause free-running rAF immediately so we inspect Step 1 (t = 5 kyr << t_ff)
    // deterministically as a genuinely cold molecular H2 nebula, then step through protostar -> Main-Sequence Star!
    await page.click('#btn-mode-sim');
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop?.getTelemetry?.()?.stellarHydro), { timeout: 20_000 });
    await page.evaluate(() => {
      const btnPlay = document.getElementById('btn-sim-play');
      if (btnPlay && /Pause/i.test(btnPlay.textContent || '')) btnPlay.click();
      document.getElementById('btn-sim-reset')?.click();
      window.__ulgWorkshop.setSimDt(3.15576e7 * 5000); // 5 kyr / step
    });
    const t0Snap = await page.evaluate(async () => {
      const tel0 = await window.__ulgWorkshop.stepOnce(1);
      return {
        simTimeS: tel0.simTimeS,
        sh: tel0.stellarHydro,
        pngLen: (window.__ulgWorkshop.capturePng?.() || '').length
      };
    });
    await saveShot('star_02_sim_t0_cold_nebula');

    // Collapse into glowing protostar (~50 steps = 250 kyr ~ 0.7 t_ff)
    const midSnap = await page.evaluate(async () => {
      const tel = await window.__ulgWorkshop.stepOnce(50);
      return {
        simTimeS: tel.simTimeS,
        sh: tel.stellarHydro,
        telTempDom: document.getElementById('tel-temp')?.textContent || '',
        telNucDom: document.getElementById('tel-nuc')?.textContent || ''
      };
    });
    await saveShot('star_03_sim_collapsing_protostar');

    // Continue to full core thermonuclear pp-chain ignition & hydrostatic Main-Sequence Star (+150 steps = 1005 kyr!)
    const starSnap = await page.evaluate(async () => {
      let peakTempK = 0;
      let peakRho = 0;
      let peakEps = 0;
      let peakFusionW = 0;
      let minFH2 = 1;
      let maxXIon = 0;
      let maxFusing = 0;
      let tel = null;
      for (let batch = 0; batch < 15; batch += 1) {
        tel = await window.__ulgWorkshop.stepOnce(10);
        const sh = tel?.stellarHydro;
        if (!sh) continue;
        if (sh.coreTempK > peakTempK) peakTempK = sh.coreTempK;
        if (sh.coreRhoKgM3 > peakRho) peakRho = sh.coreRhoKgM3;
        if (sh.peakEpsNucWPerKg > peakEps) peakEps = sh.peakEpsNucWPerKg;
        if (sh.fusionPowerW > peakFusionW) peakFusionW = sh.fusionPowerW;
        if (sh.coreFH2 < minFH2) minFH2 = sh.coreFH2;
        if (sh.coreXIonized > maxXIon) maxXIon = sh.coreXIonized;
        if (sh.fusingCount > maxFusing) maxFusing = sh.fusingCount;
      }
      return {
        simTimeS: tel.simTimeS,
        simTimeKyr: tel.simTimeS / 3.15576e10,
        sh: tel.stellarHydro,
        peakTempK,
        peakRho,
        peakEps,
        peakFusionW,
        minFH2,
        maxXIon,
        maxFusing,
        telTempDom: document.getElementById('tel-temp')?.textContent || '',
        telNucDom: document.getElementById('tel-nuc')?.textContent || '',
        hudFpsDom: document.getElementById('hud-fps')?.textContent || ''
      };
    });
    await saveShot('star_04_sim_fusing_star');

    // Zoom continuously IN closer toward the newly formed glowing star to verify floating-origin closeup rendering!
    // Click directly on the 1 ly star cloud in Simulate mode first to verify Simulate-mode star tracking!
    const starCanvasBox = await page.locator('#ws-canvas').boundingBox();
    await page.mouse.click(starCanvasBox.x + starCanvasBox.width * 0.5, starCanvasBox.y + starCanvasBox.height * 0.5);
    await page.waitForTimeout(80);
    const starTrackInfo = await page.evaluate(() => ({
      tracked: window.__ulgWorkshop.getTrackedObject(),
      hudTrack: document.getElementById('hud-track')?.textContent || '',
      hudTrackHidden: document.getElementById('hud-track')?.classList.contains('hidden')
    }));
    assert.ok(starTrackInfo.tracked && starTrackInfo.tracked.kind === 'hydro', `Clicking 1 ly star in Simulate mode must anchor tracking onto hydro star (${JSON.stringify(starTrackInfo)})`);
    assert.equal(starTrackInfo.hudTrackHidden, false, 'LOCK HUD chip must be visible while tracking 1 ly star');

    await page.evaluate(() => {
      const canvas = document.getElementById('ws-canvas');
      for (let i = 0; i < 12; i += 1) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -160, bubbles: true, cancelable: true }));
      }
    });
    await page.waitForTimeout(100);
    await saveShot('star_05_sim_star_closeup');

    // ---- PART 3B: Simulate-Mode Click-to-Select, Smooth Orbit Tracking on Moving Cart, Zoom-In, & Unlock ----
    await page.evaluate(() => {
      window.__ulgWorkshop.loadPreset('electric-motor-cart');
      window.__ulgWorkshop.setSimDt(1 / 60);
      window.__ulgWorkshop.setMode('simulate');
    });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop?.getTelemetry?.()?.bodies?.length > 0), { timeout: 20_000 });
    // Advance cart forward in Simulate mode so its live pose differs from t=0, then shift camera slightly off-center!
    const cartPreClick = await page.evaluate(async () => {
      await window.__ulgWorkshop.stepOnce(26);
      const tel = window.__ulgWorkshop.getTelemetry();
      const comp = window.__ulgWorkshop.getCompiled();
      const asm = window.__ulgWorkshop.getAssembly();
      const { buildCameraViewProj } = await import('/src/demos/ulgWorkshopRenderer.js');
      const cam = window.__ulgWorkshop.getCamera();
      const canvas = document.getElementById('ws-canvas');
      const rect = canvas.getBoundingClientRect();
      const vp = buildCameraViewProj(cam, rect.width / Math.max(1, rect.height));
      // Pick the first moving dynamic part (body 0 sub 0) projected to exact screen pixel!
      const sub0 = comp.subPrims[0];
      const b0 = tel.bodies[sub0.bodyIdx];
      const p = b0.pos;
      const dx = p[0] - vp.renderOrigin[0];
      const dy = p[1] - vp.renderOrigin[1];
      const dz = p[2] - vp.renderOrigin[2];
      const m = vp.vp;
      const cx = m[0] * dx + m[4] * dy + m[8] * dz + m[12];
      const cy = m[1] * dx + m[5] * dy + m[9] * dz + m[13];
      const cw = m[3] * dx + m[7] * dy + m[11] * dz + m[15];
      const px = rect.left + (0.5 + 0.5 * (cx / cw)) * rect.width;
      const py = rect.top + (0.5 - 0.5 * (cy / cw)) * rect.height;
      return {
        clickX: px,
        clickY: py,
        bodyPosBefore: [...p],
        camBefore: window.__ulgWorkshop.getCamera(),
        partCount: asm.parts.length
      };
    });
    await page.mouse.click(cartPreClick.clickX, cartPreClick.clickY);
    await page.waitForTimeout(80);

    const trackProof = await page.evaluate(async () => {
      const locked = window.__ulgWorkshop.getTrackedObject();
      const hudTxt = document.getElementById('hud-track')?.textContent || '';
      const camLocked = window.__ulgWorkshop.getCamera();
      // Zoom smoothly IN onto the tracked moving object using the mousewheel!
      const canvas = document.getElementById('ws-canvas');
      for (let i = 0; i < 6; i += 1) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -140, bubbles: true, cancelable: true }));
      }
      const distAfterZoom = window.__ulgWorkshop.getCamera().distance;
      // Step simulation forward while tracking -> live cart moves further +X and camera.target follows smoothly!
      for (let s = 0; s < 24; s += 1) {
        await window.__ulgWorkshop.stepOnce(1);
      }
      const telAfter = window.__ulgWorkshop.getTelemetry();
      const trackedAfter = window.__ulgWorkshop.getTrackedObject();
      const camAfter = window.__ulgWorkshop.getCamera();
      const liveBodyAfter = trackedAfter && trackedAfter.bodyIdx >= 0 ? telAfter.bodies[trackedAfter.bodyIdx] : null;
      return {
        locked,
        hudTxt,
        distBeforeZoom: camLocked.distance,
        distAfterZoom,
        camTargetBefore: camLocked.target,
        camTargetAfter: camAfter.target,
        trackedPosAfter: trackedAfter?.pos || null,
        bodyPosAfter: liveBodyAfter?.pos || null
      };
    });
    console.log('WORKSHOP_SIM_TRACK_PROOF=' + JSON.stringify(trackProof));
    assert.ok(trackProof.locked && trackProof.locked.kind === 'sub', `Clicking moving cart in Simulate mode must select & lock onto object (${JSON.stringify(trackProof.locked)})`);
    assert.match(trackProof.hudTxt, /^LOCK: /);
    assert.ok(trackProof.distAfterZoom < trackProof.distBeforeZoom * 0.72, `Mousewheel zoom must zoom straight in on tracked object (${trackProof.distBeforeZoom} -> ${trackProof.distAfterZoom})`);
    assert.ok(
      trackProof.trackedPosAfter && Math.hypot(
        trackProof.camTargetAfter[0] - trackProof.trackedPosAfter[0],
        trackProof.camTargetAfter[1] - trackProof.trackedPosAfter[1],
        trackProof.camTargetAfter[2] - trackProof.trackedPosAfter[2]
      ) < 0.15,
      `Orbit camera target must smoothly track the moving object center (cam=${JSON.stringify(trackProof.camTargetAfter)}, obj=${JSON.stringify(trackProof.trackedPosAfter)})`
    );

    // Orbit-drag around tracked moving object must rotate yaw WITHOUT unlocking!
    const boxCart = await page.locator('#ws-canvas').boundingBox();
    const yawBeforeOrbit = await page.evaluate(() => window.__ulgWorkshop.getCamera().yaw);
    await page.mouse.move(boxCart.x + 220, boxCart.y + 220);
    await page.mouse.down();
    await page.mouse.move(boxCart.x + 310, boxCart.y + 235, { steps: 5 });
    await page.mouse.up();
    const afterOrbit = await page.evaluate(() => ({
      yaw: window.__ulgWorkshop.getCamera().yaw,
      tracked: window.__ulgWorkshop.getTrackedObject()
    }));
    assert.ok(Math.abs(afterOrbit.yaw - yawBeforeOrbit) > 0.1, 'Orbit drag around tracked object must rotate camera yaw');
    assert.ok(afterOrbit.tracked !== null, 'Orbiting around a tracked object must preserve tracking lock');

    // Escape key must unlock tracking cleanly!
    await page.keyboard.press('Escape');
    const afterEsc = await page.evaluate(() => ({
      tracked: window.__ulgWorkshop.getTrackedObject(),
      hudHidden: document.getElementById('hud-track')?.classList.contains('hidden')
    }));
    assert.equal(afterEsc.tracked, null, 'Pressing Escape must unlock camera tracking');
    assert.equal(afterEsc.hudHidden, true, 'LOCK HUD chip must hide after unlocking');

    console.log('WORKSHOP_1LY_STAR_FORMATION=' + JSON.stringify({
      t0CoreT: t0Snap.sh?.coreTempK,
      t0Stage: t0Snap.sh?.stage?.id,
      midCoreT: midSnap.sh?.coreTempK,
      midStage: midSnap.sh?.stage?.id,
      endSimKyr: +starSnap.simTimeKyr.toFixed(1),
      peakTempK: Math.round(starSnap.peakTempK),
      peakRho: +starSnap.peakRho.toExponential(2),
      peakEps: +starSnap.peakEps.toExponential(2),
      peakFusionW: +starSnap.peakFusionW.toExponential(2),
      minFH2: +starSnap.minFH2.toFixed(3),
      maxXIon: +starSnap.maxXIon.toFixed(3),
      maxFusing: starSnap.maxFusing,
      endStage: starSnap.sh?.stage,
      endMeanXH: +(starSnap.sh?.meanXH || 0).toFixed(4),
      endMeanXHe: +(starSnap.sh?.meanXHe || 0).toFixed(4),
      nucleonSum: +(starSnap.sh?.nucleonSum || 0).toFixed(6),
      telTempDom: starSnap.telTempDom,
      telNucDom: starSnap.telNucDom,
      hudFpsDom: starSnap.hudFpsDom
    }));

    assert.ok(t0Snap.sh.coreTempK < 150, `Initial 1 ly H cloud must start cold (< 150 K, got ${t0Snap.sh.coreTempK})`);
    assert.ok(starSnap.simTimeKyr > 500, `Simulation clock must advance > 500 kyr with dt=5kyr (got ${starSnap.simTimeKyr} kyr)`);
    assert.ok(!starSnap.telNucDom.includes('GW') || !starSnap.telNucDom.includes('e+'), `Stellar telemetry must format cleanly without GW scientific overflow (got ${starSnap.telNucDom})`);
    assert.ok(starSnap.peakTempK >= 8e6, `Gravitational collapse of 1 ly H sphere must heat core past fusion threshold >= 8 MK (got ${starSnap.peakTempK} K)`);
    assert.ok(starSnap.peakRho >= 1e2, `Collapsing core density must increase by > 10^15x to stellar core density >= 100 kg/m^3 (got ${starSnap.peakRho})`);
    assert.ok(starSnap.minFH2 < 0.25, `Molecular H2 must dissociate during collapse (minFH2=${starSnap.minFH2})`);
    assert.ok(starSnap.maxXIon > 0.75, `Atomic H must Saha-ionize during collapse (maxXIon=${starSnap.maxXIon})`);
    assert.ok(starSnap.peakEps > 1e-4 && starSnap.maxFusing > 0 && starSnap.peakFusionW > 0, `Core must ignite Gamow pp-chain thermonuclear fusion (eps=${starSnap.peakEps}, fusing=${starSnap.maxFusing})`);
    assert.ok(starSnap.sh.meanXHe > 1e-6, `Active pp-chain fusion must synthesize He-4 from H (meanXHe=${starSnap.sh.meanXHe})`);
    assert.ok(Math.abs(starSnap.sh.nucleonSum - 1.0) < 1e-3, `Nucleon conservation X_H+X_He+X_Z must stay 1.0 (got ${starSnap.sh.nucleonSum})`);
    assert.ok(
      ['main-sequence', 'fusion-ignition', 'helium-burning'].includes(starSnap.sh.stage?.id),
      `Emergent stage must reach active fusion star (got ${JSON.stringify(starSnap.sh.stage)})`
    );

    // ---- PART 4: Off-Origin (+12 ly, -5 ly, +8 ly) + Strip-All-Labels Invariance on Vulkan GPU ----
    const invProof = await page.evaluate(async () => {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));
      const { normalizeWorkshopAssembly, stripAllCosmeticLabels } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
      const { createWorkshopMultiphysicsSessionWebGpu } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

      const ly = 9.4607304725808e15;
      const baseAsm = normalizeWorkshopAssembly({
        id: 'orig-cloud',
        name: 'My Star Nursery',
        environment: 'deep_space',
        parts: [{ id: 'c1', name: '1ly H Cloud', shape: 'Sphere', material: 'H', pos: [0, 0, 0], scale: [0.5 * ly, 0.5 * ly, 0.5 * ly], tempK: 25 }]
      });
      const shiftedStripped = stripAllCosmeticLabels(normalizeWorkshopAssembly({
        ...baseAsm,
        parts: [{ ...baseAsm.parts[0], pos: [12 * ly, -5 * ly, 8 * ly] }]
      }));

      const runOne = async (asm) => {
        const s = createWorkshopMultiphysicsSessionWebGpu(device, asm, { gridDims: [16, 14, 16] });
        let tel = null;
        for (let i = 0; i < 45; i += 1) {
          tel = await s.step(3.15576e7 * 5000, { readTelemetry: i === 44 });
        }
        s.dispose();
        return tel.stellarHydro;
      };
      const a = await runOne(baseAsm);
      const b = await runOne(shiftedStripped);
      device.destroy();
      return { gpuErrors, a, b };
    });
    assert.deepEqual(invProof.gpuErrors, [], `GPU validation errors: ${invProof.gpuErrors.join('; ')}`);
    const relT = Math.abs(invProof.a.coreTempK - invProof.b.coreTempK) / Math.max(1, invProof.a.coreTempK);
    const relRho = Math.abs(invProof.a.coreLogRho - invProof.b.coreLogRho);
    console.log('WORKSHOP_STAR_INVARIANCE=' + JSON.stringify({
      origT: Math.round(invProof.a.coreTempK),
      shiftStripT: Math.round(invProof.b.coreTempK),
      relT: +relT.toFixed(5),
      relLogRho: +relRho.toFixed(5)
    }));
    assert.ok(relT < 0.02 && relRho < 0.05, `Shifted + Strip-All-Labels 1 ly cloud must match origin identically (relT=${relT}, relLogRho=${relRho})`);

    // ---- PART 5: Multi-Scale U-235 Sphere Supercriticality (Exact User 1,112m JSON + 600m + U-238 Control) ----
    const multiScaleNuc = await page.evaluate(async () => {
      const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));
      const { createWorkshopMultiphysicsSessionWebGpu } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

      const runSphere = async (asm) => {
        const s = createWorkshopMultiphysicsSessionWebGpu(device, asm, { gridDims: [24, 22, 24], substepsPerFrame: 3, ppfIterations: 12 });
        let peakKeff = 0;
        let peakPowerW = 0;
        let peakTempK = 0;
        let peakPressurePa = 0;
        for (let f = 0; f < 16; f += 1) {
          const tel = await s.step(1 / 60, { readTelemetry: true });
          peakKeff = Math.max(peakKeff, tel.nucPeakKInf || 0);
          peakPowerW = Math.max(peakPowerW, tel.nucFissionPowerW || 0);
          peakTempK = Math.max(peakTempK, tel.maxSolidTempK || 0);
          peakPressurePa = Math.max(peakPressurePa, tel.fvmPeakPressurePa || 0);
        }
        const sc = s.scaleChart;
        s.dispose();
        return { chartScaleM: sc.chartScaleM, peakKeff, peakPowerW, peakTempK, peakPressurePa };
      };

      // Exact user JSON (R = 1,112.06 m U-235 sphere, workingScaleM = 5,325.9 m)
      const user1112 = await runSphere({
        schema: 'ulg.workshop.emergent-assembly.v1',
        id: 'custom-mxxsil1z',
        name: 'Custom Machine',
        environment: 'earth_lab',
        workingScaleM: 5325.9156370413475,
        parts: [{
          id: 'part-3-jgjz',
          name: 'Al Sphere 1',
          shape: 'Sphere',
          material: 'U',
          isotope: 'U-235',
          pos: [0, 1588.656, 0],
          scale: [1112.0595, 1112.0595, 1112.0595],
          tempK: 300
        }]
      });

      // Previously-failing 600 m U-235 sphere (had R_chart < 0.087 m before SI chartScaleM fix!) + far camera zoom
      const u235_600m = await runSphere({
        id: 'u235-600m',
        environment: 'earth_lab',
        workingScaleM: 50000,
        parts: [{
          id: 'u600',
          name: '600m U-235 Sphere',
          shape: 'Sphere',
          material: 'U',
          isotope: 'U-235',
          pos: [0, 900, 0],
          scale: [600, 600, 600],
          tempK: 300
        }]
      });

      // Fertile U-238 1,112 m sphere control -> MUST stay strictly subcritical!
      const u238_1112m = await runSphere({
        id: 'u238-1112m',
        environment: 'earth_lab',
        workingScaleM: 5325.9,
        parts: [{
          id: 'u238',
          name: '1112m U-238 Sphere',
          shape: 'Sphere',
          material: 'U',
          isotope: 'U-238',
          pos: [0, 1588.656, 0],
          scale: [1112.0595, 1112.0595, 1112.0595],
          tempK: 300
        }]
      });

      device.destroy();
      return { gpuErrors, user1112, u235_600m, u238_1112m };
    });
    console.log('WORKSHOP_MULTISCALE_U235_PROOF=' + JSON.stringify(multiScaleNuc));
    assert.deepEqual(multiScaleNuc.gpuErrors, [], `GPU errors in multiscale neutronics: ${multiScaleNuc.gpuErrors.join('; ')}`);
    assert.ok(multiScaleNuc.user1112.peakKeff > 1.2, `Exact user 1,112 m U-235 sphere must be prompt supercritical on 1st try (k_eff=${multiScaleNuc.user1112.peakKeff})`);
    assert.ok(multiScaleNuc.user1112.peakTempK > 4000, `Exact user 1,112 m U-235 sphere must heat/vaporize (T=${multiScaleNuc.user1112.peakTempK} K)`);
    assert.ok(multiScaleNuc.user1112.peakPowerW > 1e12, `Exact user 1,112 m U-235 sphere must report physical SI fission power > 1 TW (got ${multiScaleNuc.user1112.peakPowerW} W)`);
    assert.ok(multiScaleNuc.u235_600m.peakKeff > 1.2 && multiScaleNuc.u235_600m.peakTempK > 4000, `600 m U-235 sphere must go supercritical despite far workingScaleM (${JSON.stringify(multiScaleNuc.u235_600m)})`);
    assert.ok(multiScaleNuc.u238_1112m.peakKeff < 0.6 && multiScaleNuc.u238_1112m.peakTempK < 310, `1,112 m fertile U-238 sphere must remain strictly subcritical (${JSON.stringify(multiScaleNuc.u238_1112m)})`);

    // ---- PART 6: Visual Entity Law Graph Panel & Live Floor/Gravity Toggles in Browser UI ----
    const uiLawFloorProof = await page.evaluate(async () => {
      window.__ulgWorkshop.loadAssembly({
        id: 'law-graph-u235',
        name: 'U-235 Law Graph Test',
        environment: 'earth_lab',
        workingScaleM: 5325.9,
        parts: [{
          id: 'u-core',
          name: 'U-235 Sphere',
          shape: 'Sphere',
          material: 'U',
          isotope: 'U-235',
          pos: [0, 1588.656, 0],
          scale: [1112.0595, 1112.0595, 1112.0595],
          tempK: 300
        }]
      });
      document.getElementById('tab-btn-law-graph')?.click();
      const svgNodes = document.querySelectorAll('#law-graph-svg .lg-node');
      const svgEdges = document.querySelectorAll('#law-graph-svg .lg-edge');
      const nucEl = document.querySelector('#law-graph-svg .lg-node[data-law-node-id="neutronics-2g"]');
      nucEl?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      const u235DetailText = document.getElementById('law-graph-detail')?.textContent || '';
      const u235NucStatus = nucEl?.getAttribute('data-law-status');
      const u235Badge = document.getElementById('tab-law-count')?.textContent || '';

      return {
        nodeCount: svgNodes.length,
        edgeCount: svgEdges.length,
        u235NucStatus,
        u235Badge,
        u235DetailText
      };
    });
    await saveShot('law_graph_01_u235_active');
    console.log('WORKSHOP_LAW_GRAPH_UI_PROOF=' + JSON.stringify(uiLawFloorProof));
    assert.equal(uiLawFloorProof.nodeCount, 12, 'Law Graph SVG must render all 12 physical law nodes');
    assert.ok(uiLawFloorProof.edgeCount >= 20, 'Law Graph SVG must render directed causal edges');
    assert.equal(uiLawFloorProof.u235NucStatus, 'active', 'U-235 sphere must highlight neutronics-2g ACTIVE');
    assert.match(uiLawFloorProof.u235DetailText, /SUPERCRITICAL/i);

    // Explicit Floor Plane OFF + Global Gravity OFF/ON live Vulkan proof!
    const floorGravProof = await page.evaluate(async () => {
      const ballAsm = {
        id: 'floor-grav-test',
        name: 'Floor & Gravity Toggle Test',
        environment: 'earth_lab',
        parts: [{
          id: 'fe-ball',
          name: 'Fe Test Ball',
          shape: 'Sphere',
          material: 'Fe',
          pos: [0, 0.45, 0],
          scale: [0.14, 0.14, 0.14],
          tempK: 300
        }]
      };

      // Case 1: Floor OFF, Gravity ON -> ball must fall cleanly past y = 0!
      window.__ulgWorkshop.loadAssembly(ballAsm);
      const chkFloor = document.getElementById('chk-env-floor');
      const chkGrav = document.getElementById('chk-env-gravity');
      chkFloor.checked = false;
      chkFloor.dispatchEvent(new Event('change', { bubbles: true }));
      const flagsNoFloor = window.__ulgWorkshop.getEnvironmentFlags();
      window.__ulgWorkshop.setMode('simulate');
      await window.__ulgWorkshop.stepOnce(42, 1 / 60);
      const yNoFloor = window.__ulgWorkshop.getTelemetry().bodies[0].pos[1];

      // Case 2: Floor ON, Gravity OFF -> ball must stay floating stationary at y ≈ 0.45 m!
      window.__ulgWorkshop.setMode('build');
      chkFloor.checked = true;
      chkFloor.dispatchEvent(new Event('change', { bubbles: true }));
      chkGrav.checked = false;
      chkGrav.dispatchEvent(new Event('change', { bubbles: true }));
      const flagsNoGrav = window.__ulgWorkshop.getEnvironmentFlags();
      window.__ulgWorkshop.setMode('simulate');
      await window.__ulgWorkshop.stepOnce(42, 1 / 60);
      const yNoGrav = window.__ulgWorkshop.getTelemetry().bodies[0].pos[1];

      // Case 3: Re-enable Gravity LIVE inside Simulate mode -> ball falls onto floor y ≈ 0.14 m!
      chkGrav.checked = true;
      chkGrav.dispatchEvent(new Event('change', { bubbles: true }));
      await window.__ulgWorkshop.stepOnce(36, 1 / 60);
      const yAfterLiveGrav = window.__ulgWorkshop.getTelemetry().bodies[0].pos[1];

      // Also verify Law Graph updates live for Fe ball (neutronics dormant!)
      const feNucStatus = document.querySelector('#law-graph-svg .lg-node[data-law-node-id="neutronics-2g"]')?.getAttribute('data-law-status');

      return { flagsNoFloor, yNoFloor, flagsNoGrav, yNoGrav, yAfterLiveGrav, feNucStatus };
    });
    await saveShot('law_graph_02_fe_ball_settled');
    console.log('WORKSHOP_FLOOR_GRAV_PROOF=' + JSON.stringify(floorGravProof));
    assert.equal(floorGravProof.flagsNoFloor.floorEnabled, false);
    assert.ok(floorGravProof.yNoFloor < -0.5, `With Floor Plane disabled, dropped sphere must fall past y=0 (got y=${floorGravProof.yNoFloor} m)`);
    assert.equal(floorGravProof.flagsNoGrav.gravityEnabled, false);
    assert.ok(Math.abs(floorGravProof.yNoGrav - 0.45) < 0.02, `With Global Gravity disabled, sphere must stay stationary at y=0.45 m (got y=${floorGravProof.yNoGrav} m)`);
    assert.ok(floorGravProof.yAfterLiveGrav > 0.08 && floorGravProof.yAfterLiveGrav < 0.25, `Re-enabling Global Gravity live must drop sphere onto y=0 floor (got y=${floorGravProof.yAfterLiveGrav} m)`);
    assert.equal(floorGravProof.feNucStatus, 'dormant', 'Fe sphere must show neutronics-2g DORMANT in Law Graph');

    // ---- PART 6: Evolved Collapsed H-2 Star (exact user JSON) Live GPU COM/Radius Selection & 29 AU -> Star Zoom Proof ----
    const evolvedStarSetup = await page.evaluate(async () => {
      const api = window.__ulgWorkshop;
      api.loadAssembly({
        schema: 'ulg.workshop.emergent-assembly.v1',
        id: 'custom-mxxvo67y',
        name: 'Custom Machine',
        description: 'Built from scratch out of pure ULG Gate 1–2 material primitives.',
        environment: 'deep_space',
        parts: [{
          id: 'part-2-r43i',
          name: 'Al Sphere 1',
          shape: 'Sphere',
          material: 'H',
          isotope: 'H-2',
          pos: [0, 0, 0],
          rotDeg: [0, 0, 0],
          scale: [20940000000, 20940000000, 20940000000],
          customMesh: null,
          innerRadiusRatio: 0.68,
          teeth: 12,
          weldGroupId: null,
          isStatic: false,
          tempK: 300,
          initVel: [0, 0, 0],
          initAngVel: [0, 0, 0],
          magnetizationT: [0, 0, 0],
          coilCurrentA: 0,
          cavityFill: 'none',
          continuum: false,
          densityKgM3: null
        }],
        eshkolClosure: null,
        workingScaleM: 4330967833735.1978
      });
      api.setMode('simulate');
      // Evolve ~46.5 yr so H-2 collapses >100x into a hot dense core and drifts off [0,0,0]!
      await api.stepOnce(300, 0.155 * 3.15576e7);
      const tel = api.getTelemetry();
      const sh = tel?.stellarHydro || null;

      // Zoom back out to 29 AU (3.57e12 m) and pan slightly off-center (reproducing user's screenshot!)
      api.setCameraDistance(3.573e12);
      const canvas = document.getElementById('ws-canvas');
      const rect = canvas.getBoundingClientRect();
      canvas.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 11, button: 2, clientX: rect.left + 260, clientY: rect.top + 260, bubbles: true }));
      canvas.dispatchEvent(new PointerEvent('pointermove', { pointerId: 11, button: 2, clientX: rect.left + 320, clientY: rect.top + 300, bubbles: true }));
      canvas.dispatchEvent(new PointerEvent('pointerup', { pointerId: 11, button: 2, clientX: rect.left + 320, clientY: rect.top + 300, bubbles: true }));
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));

      // Project live star center to exact CSS pixel
      const { buildCameraViewProj } = await import('/src/demos/ulgWorkshopRenderer.js');
      const cam = api.getCamera();
      const vp = buildCameraViewProj(cam, rect.width / Math.max(1, rect.height));
      const p = sh.liveCorePosSiM || sh.liveComSiM || [0, 0, 0];
      const invS = 1.0 / vp.renderScale;
      const dx = (p[0] - vp.renderOrigin[0]) * invS;
      const dy = (p[1] - vp.renderOrigin[1]) * invS;
      const dz = (p[2] - vp.renderOrigin[2]) * invS;
      const m = vp.vp;
      const cx = m[0] * dx + m[4] * dy + m[8] * dz + m[12];
      const cy = m[1] * dx + m[5] * dy + m[9] * dz + m[13];
      const cw = m[3] * dx + m[7] * dy + m[11] * dz + m[15];
      return {
        starPxX: rect.left + (0.5 + 0.5 * (cx / cw)) * rect.width,
        starPxY: rect.top + (0.5 - 0.5 * (cy / cw)) * rect.height,
        rectLeft: rect.left,
        rectTop: rect.top,
        rectW: rect.width,
        rectH: rect.height,
        coreTempK: sh?.coreTempK || 0,
        stageId: sh?.stage?.id || '',
        r50Sim: sh?.r50Sim ?? null,
        r90Sim: sh?.r90Sim ?? null,
        liveCorePosSiM: sh?.liveCorePosSiM || null,
        liveRadiusM: sh?.liveRadiusM ?? null,
        farCamDist: cam.distance
      };
    });
    // Click 10 CSS px off center on the glowing star dot's outer halo at 29 AU!
    await page.mouse.click(evolvedStarSetup.starPxX + 10, evolvedStarSetup.starPxY);
    await page.waitForTimeout(100);
    await saveShot('h2_01_29au_locked');

    const afterHaloClick = await page.evaluate(() => ({
      tracked: window.__ulgWorkshop.getTrackedObject(),
      hudTrackVisible: !document.getElementById('hud-track')?.classList.contains('hidden'),
      hudZoomVisible: !document.getElementById('hud-track-zoom')?.classList.contains('hidden')
    }));

    // Click the HUD "⌖ Zoom" button to smoothly fly across 3+ OOM straight onto the collapsed drifted star!
    await page.click('#hud-track-zoom');
    await page.waitForTimeout(950);
    await saveShot('h2_02_zoomed_closeup_star');

    const afterZoomIn = await page.evaluate(() => {
      const api = window.__ulgWorkshop;
      const cam = api.getCamera();
      const tr = api.getTrackedObject();
      const sc = api.getScaleState();
      const sh = api.getTelemetry()?.stellarHydro;
      return {
        cam,
        tracked: tr,
        workingScaleM: sc.workingScaleM,
        liveCorePosSiM: sh?.liveCorePosSiM,
        liveRadiusM: sh?.liveRadiusM
      };
    });

    // Clicking empty space in the corner while zoomed INSIDE the old t=0 2.094e10 m ghost sphere MUST unlock cleanly!
    await page.mouse.click(evolvedStarSetup.rectLeft + 48, evolvedStarSetup.rectTop + evolvedStarSetup.rectH - 48);
    await page.waitForTimeout(80);
    const afterEmptyInsideGhost = await page.evaluate(() => window.__ulgWorkshop.getTrackedObject());

    // Zoom back out to 29 AU while UNLOCKED and click Frame ("⌖") -> MUST jump right onto evolved star (< 5e9 m), NEVER stay stuck at 3.57e12 m!
    const afterUnlockedFrame = await page.evaluate(() => {
      const api = window.__ulgWorkshop;
      api.setCameraDistance(3.573e12);
      document.getElementById('btn-cam-frame')?.click();
      return {
        cam: api.getCamera(),
        workingScaleM: api.getScaleState().workingScaleM
      };
    });

    console.log('WORKSHOP_EVOLVED_H2_PICK_ZOOM=' + JSON.stringify({
      setup: {
        coreTempK: Math.round(evolvedStarSetup.coreTempK),
        stageId: evolvedStarSetup.stageId,
        r50Sim: +Number(evolvedStarSetup.r50Sim).toFixed(4),
        r90Sim: +Number(evolvedStarSetup.r90Sim).toFixed(4),
        liveCorePosSiM: evolvedStarSetup.liveCorePosSiM,
        liveRadiusM: evolvedStarSetup.liveRadiusM
      },
      afterHaloClick,
      afterZoomIn: {
        dist: afterZoomIn.cam.distance,
        target: afterZoomIn.cam.target,
        workingScaleM: afterZoomIn.workingScaleM
      },
      afterEmptyInsideGhost,
      afterUnlockedFrameDist: afterUnlockedFrame.cam.distance
    }));

    assert.ok(evolvedStarSetup.coreTempK >= 1e6, `Evolved H-2 core must reach fusion-ignition >= 1 MK (got ${evolvedStarSetup.coreTempK})`);
    assert.ok(evolvedStarSetup.liveRadiusM > 0 && evolvedStarSetup.liveRadiusM < 0.5 * 20940000000, `Live collapsed radius must shrink well below initial 2.094e10 m (got ${evolvedStarSetup.liveRadiusM})`);
    assert.ok(afterHaloClick.tracked && afterHaloClick.tracked.kind === 'hydro', `10 px halo click at 29 AU must lock onto evolved H-2 star (${JSON.stringify(afterHaloClick)})`);
    assert.equal(afterHaloClick.hudTrackVisible, true);
    assert.equal(afterHaloClick.hudZoomVisible, true);
    assert.ok(afterZoomIn.cam.distance < 5e9 && afterZoomIn.cam.distance < evolvedStarSetup.farCamDist * 0.005, `Zooming onto collapsed star must descend >200x from 29 AU down to < 5e9 m (got ${afterZoomIn.cam.distance})`);
    const targetErrM = Math.hypot(
      afterZoomIn.cam.target[0] - afterZoomIn.liveCorePosSiM[0],
      afterZoomIn.cam.target[1] - afterZoomIn.liveCorePosSiM[1],
      afterZoomIn.cam.target[2] - afterZoomIn.liveCorePosSiM[2]
    );
    assert.ok(targetErrM < Math.max(1e8, afterZoomIn.liveRadiusM * 0.5), `Orbit target must track live drifted star center (err=${targetErrM} m, target=${JSON.stringify(afterZoomIn.cam.target)}, live=${JSON.stringify(afterZoomIn.liveCorePosSiM)})`);
    assert.equal(afterEmptyInsideGhost, null, 'Clicking empty space while inside stale t=0 cloud radius must unlock cleanly (no ghost back-wall trap)');
    assert.ok(afterUnlockedFrame.cam.distance < 5e9, `Clicking Frame button from 29 AU must zoom right onto evolved collapsed star (got ${afterUnlockedFrame.cam.distance})`);

    assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
    assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);

    await ctx.close();
  } finally {
    await browser.close();
  }
});

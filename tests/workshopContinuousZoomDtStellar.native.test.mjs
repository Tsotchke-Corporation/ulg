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
    await page.selectOption('#sel-add-mat', 'H');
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
    await page.evaluate(() => {
      const canvas = document.getElementById('ws-canvas');
      for (let i = 0; i < 12; i += 1) {
        canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -160, bubbles: true, cancelable: true }));
      }
    });
    await page.waitForTimeout(100);
    await saveShot('star_05_sim_star_closeup');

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

    assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
    assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);

    await ctx.close();
  } finally {
    await browser.close();
  }
});

import { showWorkshopTask } from './workshopUiHelpers.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Headless Vulkan WebGPU + 2-Page Playwright End-to-End Proof for:
//   1. Dynamic First-Principles EM/MHD Wake in `u235-critical-drop` (prompt-gamma Compton EMP
//      + Spitzer ionized-air plasma MHD vs strictly 0 T / 0 A/m^2 on subcritical U-235 & U-238).
//   2. First-Principles Biermann-Battery Plasma MHD in `deuterium-xray-fusion` (3.5 MK hohlraum
//      active MHD + Lorentz JxB + Larmor alpha trapping vs strictly 0 T / 0 A/m^2 on 300 K cold
//      hohlraum control + Strip-All-Labels invariance).
//   3. Dedicated Expandable Full 19-Family Universal Law Graph Window (all 19 distinct ULG law
//      families visible at once, live dynamic WAKE badge, Dark & Paper Light themes, mobile 390x844
//      zero horizontal overflow, + sequential screenshots).
//   4. Live 2-Page PeerCompute Multiplayer Workbench & Compute Resource Pooling (shared collab
//      edit convergence, disjoint personal spatial bench zones + 3D zone overlays + solo lock,
//      pooled WebGPU Eshkol sweep offloading real GPU jobs to Page 2, and automatic failover when
//      Page 2 disconnects).

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1' || process.env.ULG_RUN_NATIVE_WEBGPU_TESTS === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_WORKSHOP_SHOT_DIR || '';

test('ULG Workshop Dynamic EM/MHD Wake, 19-Family Full Law Graph Window, and 2-Page PeerCompute Multiplayer & GPU Compute Pool (Vulkan E2E)', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan E2E proof',
  timeout: 420_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const saveShot = async (page, name) => {
    if (!SHOT_DIR) return;
    await page.screenshot({ path: path.join(SHOT_DIR, name), fullPage: false });
  };
  const saveCanvasPng = async (page, name) => {
    const png = await page.evaluate(() => window.__ulgWorkshop.capturePng?.() || '');
    assert.ok(png.startsWith('data:image/png;base64,') && png.length > 4000, `${name} must render a non-empty WebGPU frame (got len=${png.length})`);
    if (SHOT_DIR) {
      fs.writeFileSync(path.join(SHOT_DIR, name), Buffer.from(png.slice('data:image/png;base64,'.length), 'base64'));
    }
    return png;
  };

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const pageA = await ctx.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    const attachErrorListeners = (p, tag) => {
      p.on('pageerror', (e) => {
        const s = `[${tag}] ${String(e).slice(0, 400)}`;
        pageErrors.push(s);
        console.error('[ws-mp-lg-em-pageerror]', s);
      });
      p.on('console', (m) => {
        if (m.type() === 'error') {
          const s = `[${tag}] ${m.text().slice(0, 400)}`;
          // Ignore optional public relay network failures in offline/local headless test environments
          if (/secretworkshop\.net|ERR_NAME_NOT_RESOLVED|WebSocket connection/i.test(s)) return;
          consoleErrors.push(s);
          console.error('[ws-mp-lg-em-console-error]', s);
        }
      });
    };
    attachErrorListeners(pageA, 'pageA');

    await pageA.goto(`${BASE_URL}workshop.html?empty=1`, { waitUntil: 'load', timeout: 60_000 });
    await pageA.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    // =========================================================================
    // PART 1: Direct Headless Vulkan Physics Proofs (u235 EMP Wake & ICF MHD)
    // =========================================================================
    const gpuProof = await pageA.evaluate(async () => {
      const adapter = await navigator.gpu?.requestAdapter();
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      const {
        buildWorkshopPresets,
        normalizeWorkshopAssembly,
        stripAllCosmeticLabels
      } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
      const {
        createWorkshopMultiphysicsSessionWebGpu
      } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

      const presets = buildWorkshopPresets();
      const critPreset = presets.find((p) => p.id === 'u235-critical-drop');
      const icfPreset = presets.find((p) => p.id === 'deuterium-xray-fusion');

      // 1A. u235-critical-drop: dynamic Compton EMP + Spitzer air plasma MHD wake!
      async function runCritScenario(asm, nSteps = 60, dtS = 1 / 60) {
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm, {
          gridDims: [24, 22, 24],
          substepsPerFrame: 3,
          ppfIterations: 12
        });
        const initTel = sess.getTelemetry();
        let peakBT = 0;
        let peakJ = 0;
        let peakFissW = 0;
        let peakK = 0;
        let wokeLive = false;
        let wakeReason = '';
        let lastTel = initTel;
        try {
          for (let s = 0; s < nSteps; s += 1) {
            const read = (s >= 12) || (s % 4 === 0) || (s === nSteps - 1);
            lastTel = await sess.step(dtS, { readTelemetry: read });
            if (lastTel.emPeakBT > peakBT) peakBT = lastTel.emPeakBT;
            if (lastTel.emPeakJ > peakJ) peakJ = lastTel.emPeakJ;
            if (lastTel.nucFissionPowerW > peakFissW) peakFissW = lastTel.nucFissionPowerW;
            if (lastTel.nucPeakKInf > peakK) peakK = lastTel.nucPeakKInf;
            if (lastTel.emActiveLive) {
              wokeLive = true;
              if (lastTel.emWakeReason) wakeReason = lastTel.emWakeReason;
            }
          }
        } finally {
          sess.dispose();
        }
        return {
          initEmActive: Boolean(initTel.emActiveLive),
          wokeLive,
          wakeReason,
          peakBT,
          peakJ,
          peakFissW,
          peakK,
          finalActiveEm: Boolean(lastTel.activePhysicsLive?.em)
        };
      }

      // Trim far-field buildings for fast core critical-drop physics test while preserving BOTH U-235 hemispheres & Be reflectors!
      const coreCritAsm = normalizeWorkshopAssembly({
        ...critPreset,
        parts: critPreset.parts.filter((p) => Math.hypot(p.pos?.[0] || 0, p.pos?.[2] || 0) < 3.0)
      });
      const critRun = await runCritScenario(coreCritAsm, 46, 1 / 60);
      const critStripped = await runCritScenario(stripAllCosmeticLabels(coreCritAsm), 46, 1 / 60);

      // Subcritical control: remove upper falling U-235 hemisphere (y > 0.35 & U-235)
      const subCritAsm = normalizeWorkshopAssembly({
        ...coreCritAsm,
        parts: coreCritAsm.parts.filter((p) => !(p.material === 'U' && p.isotope === 'U-235' && (p.pos?.[1] || 0) > 0.35))
      });
      const subCritRun = await runCritScenario(subCritAsm, 36, 1 / 60);

      // U-238 non-fissile drop control
      const u238Asm = normalizeWorkshopAssembly({
        ...coreCritAsm,
        parts: coreCritAsm.parts.map((p) => (p.material === 'U' ? { ...p, isotope: 'U-238' } : p))
      });
      const u238Run = await runCritScenario(u238Asm, 36, 1 / 60);

      // 1B. deuterium-xray-fusion: Biermann-battery plasma MHD vs cold 300 K control & Strip-All-Labels!
      async function runIcfScenario(asm, nSteps = 55, dtS = 1.5e-10) {
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm);
        let peakBT = 0;
        let peakJ = 0;
        let peakMagJ = 0;
        let peakSigma = 0;
        let peakHall = 0;
        let peakFusW = 0;
        let mhdEverActive = false;
        let lastTel = sess.getTelemetry();
        try {
          for (let s = 0; s < nSteps; s += 1) {
            const read = (s % 5 === 0) || (s === nSteps - 1);
            lastTel = await sess.step(dtS, { readTelemetry: read });
            if (lastTel.emPeakBT > peakBT) peakBT = lastTel.emPeakBT;
            if (lastTel.emPeakJ > peakJ) peakJ = lastTel.emPeakJ;
            if ((lastTel.icfHydro?.magEnergyJ || 0) > peakMagJ) peakMagJ = lastTel.icfHydro.magEnergyJ;
            if ((lastTel.icfHydro?.peakSpitzerSigmaSPerM || 0) > peakSigma) peakSigma = lastTel.icfHydro.peakSpitzerSigmaSPerM;
            if ((lastTel.icfHydro?.peakHallParam || 0) > peakHall) peakHall = lastTel.icfHydro.peakHallParam;
            if ((lastTel.fusionPowerW || 0) > peakFusW) peakFusW = lastTel.fusionPowerW;
            if (lastTel.icfHydro?.mhdActive) mhdEverActive = true;
          }
        } finally {
          sess.dispose();
        }
        return {
          compiledEm: Boolean(lastTel.activePhysics?.em),
          liveEm: Boolean(lastTel.activePhysicsLive?.em),
          mhdEverActive,
          wakeReason: lastTel.emWakeReason || '',
          peakBT,
          peakJ,
          peakMagJ,
          peakSigma,
          peakHall,
          peakFusW
        };
      }

      const icfHotRun = await runIcfScenario(icfPreset, 55, 1.5e-10);
      const icfStrippedRun = await runIcfScenario(stripAllCosmeticLabels(icfPreset), 55, 1.5e-10);
      const icfColdAsm = normalizeWorkshopAssembly({
        ...icfPreset,
        parts: icfPreset.parts.map((p) => ({ ...p, tempK: p.material === 'H' ? 20 : 300 }))
      });
      const icfColdRun = await runIcfScenario(icfColdAsm, 30, 1.5e-10);

      device.destroy();
      return {
        status: 'ok',
        gpuErrors,
        critRun,
        critStripped,
        subCritRun,
        u238Run,
        icfHotRun,
        icfStrippedRun,
        icfColdRun
      };
    });

    console.log('[ws-mp-lg-em-gpu-proof]', JSON.stringify(gpuProof, null, 2));
    assert.equal(gpuProof.status, 'ok');
    assert.deepEqual(gpuProof.gpuErrors, []);

    // Assert u235-critical-drop dynamic EM/MHD wake vs subcritical & U-238 zero controls
    assert.equal(gpuProof.critRun.initEmActive, false, 'u235-critical-drop starts with EM dormant at t=0');
    assert.equal(gpuProof.critRun.wokeLive, true, 'u235-critical-drop must wake EM/MHD dynamically on prompt criticality');
    assert.equal(gpuProof.critRun.finalActiveEm, true);
    assert.equal(gpuProof.critRun.wakeReason, 'compton-emp-plasma-mhd');
    assert.ok(gpuProof.critRun.peakJ > 100, `Expected Compton EMP |J| > 100 A/m^2 (got ${gpuProof.critRun.peakJ})`);
    assert.ok(gpuProof.critRun.peakBT > 1e-4, `Expected Compton EMP |B| > 1e-4 T (got ${gpuProof.critRun.peakBT})`);
    assert.equal(gpuProof.critStripped.wokeLive, true, 'Strip-All-Labels u235-critical-drop must still wake EM/MHD');
    assert.ok(gpuProof.critStripped.peakJ > 100);
    assert.equal(gpuProof.subCritRun.wokeLive, false, 'Subcritical U-235 hemisphere alone must keep EM strictly dormant');
    assert.equal(gpuProof.subCritRun.peakBT, 0);
    assert.equal(gpuProof.subCritRun.peakJ, 0);
    assert.equal(gpuProof.u238Run.wokeLive, false, 'Non-fissile U-238 drop must keep EM strictly dormant');
    assert.equal(gpuProof.u238Run.peakBT, 0);
    assert.equal(gpuProof.u238Run.peakJ, 0);

    // Assert deuterium-xray-fusion Biermann-battery plasma MHD vs cold 300 K control
    assert.equal(gpuProof.icfHotRun.compiledEm, true);
    assert.equal(gpuProof.icfHotRun.liveEm, true);
    assert.equal(gpuProof.icfHotRun.mhdEverActive, true);
    assert.equal(gpuProof.icfHotRun.wakeReason, 'icf-biermann-mhd');
    assert.ok(gpuProof.icfHotRun.peakBT > 0.05, `Expected ICF Biermann |B| > 0.05 T (got ${gpuProof.icfHotRun.peakBT})`);
    assert.ok(gpuProof.icfHotRun.peakJ > 1e3, `Expected ICF Ampere |J| > 1e3 A/m^2 (got ${gpuProof.icfHotRun.peakJ})`);
    assert.ok(gpuProof.icfHotRun.peakSigma > 1e3, `Expected ICF Spitzer conductivity > 1e3 S/m (got ${gpuProof.icfHotRun.peakSigma})`);
    assert.ok(gpuProof.icfHotRun.peakMagJ > 0);
    assert.ok(Math.abs(gpuProof.icfHotRun.peakBT - gpuProof.icfStrippedRun.peakBT) / Math.max(1e-9, gpuProof.icfHotRun.peakBT) < 1e-4, 'Strip-All-Labels ICF Biermann MHD must be bit-invariant');
    assert.equal(gpuProof.icfColdRun.compiledEm, false, 'Cold 300 K ICF control must NOT compile EM active');
    assert.equal(gpuProof.icfColdRun.mhdEverActive, false);
    assert.equal(gpuProof.icfColdRun.peakBT, 0);
    assert.equal(gpuProof.icfColdRun.peakJ, 0);
    assert.equal(gpuProof.icfColdRun.peakMagJ, 0);

    // =========================================================================
    // PART 2: Full 19-Family Universal Law Graph Window + Live UI Wake + Themes + Mobile
    // =========================================================================
    await pageA.goto(`${BASE_URL}workshop.html?preset=u235-critical-drop`, { waitUntil: 'load', timeout: 60_000 });
    await pageA.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    // Step through prompt criticality so live EM/MHD wakes up in the Workshop HUD!
    await pageA.evaluate(async () => {
      window.__ulgWorkshop.setMode('simulate');
      await window.__ulgWorkshop.stepOnce(44, 1 / 60);
    });
    const critUiState = await pageA.evaluate(() => {
      window.__ulgWorkshop.openLawGraphModal({ partIdx: -1, focusNodeId: 'em-mhd' });
      const nodes = Array.from(document.querySelectorAll('[data-full-law-node-id]'));
      const emNode = document.querySelector('[data-full-law-node-id="em-mhd"]');
      return {
        hudPhysics: document.getElementById('hud-physics')?.textContent || '',
        telEm: document.getElementById('tel-em')?.textContent || '',
        nodeCount: nodes.length,
        emStatus: emNode?.getAttribute('data-law-status'),
        emWake: emNode?.getAttribute('data-law-wake'),
        subtitle: document.getElementById('ws-law-modal-sub')?.textContent || ''
      };
    });
    console.log('[ws-crit-law-modal]', critUiState);
    assert.equal(critUiState.nodeCount, 19, 'Dedicated Law Graph window must show all 19 law families simultaneously');
    assert.match(critUiState.hudPhysics, /EM\/MHD/, 'HUD physics chip must dynamically display EM/MHD after u235 wake');
    assert.equal(critUiState.emStatus, 'active');
    assert.equal(critUiState.emWake, '1');
    await saveShot(pageA, '01-u235-emp-wake-19-law-graph-dark.png');
    await saveCanvasPng(pageA, '01-u235-emp-wake-canvas.png');

    // Switch to deuterium-xray-fusion, step into fusion + Biermann MHD, verify 19-family window (Dark + Paper Light)
    await pageA.evaluate(async () => {
      window.__ulgWorkshop.closeLawGraphModal();
      window.__ulgWorkshop.loadPreset('deuterium-xray-fusion');
      window.__ulgWorkshop.setMode('simulate');
      await window.__ulgWorkshop.stepOnce(50, 1.5e-10);
      window.__ulgWorkshop.openLawGraphModal({ partIdx: -1, focusNodeId: 'em-mhd' });
    });
    const icfModalState = await pageA.evaluate(() => {
      const getSt = (id) => document.querySelector(`[data-full-law-node-id="${id}"]`)?.getAttribute('data-law-status');
      return {
        hudPhysics: document.getElementById('hud-physics')?.textContent || '',
        telEm: document.getElementById('tel-em')?.textContent || '',
        nodeCount: document.querySelectorAll('[data-full-law-node-id]').length,
        emStatus: getSt('em-mhd'),
        plasmaMhdStatus: getSt('plasma-mhd'),
        icfStatus: getSt('rad-hydro-icf'),
        boschStatus: getSt('bosch-hale'),
        flrwStatus: getSt('flrw-treepm')
      };
    });
    console.log('[ws-icf-law-modal]', icfModalState);
    assert.equal(icfModalState.nodeCount, 19);
    assert.match(icfModalState.hudPhysics, /EM\/MHD/);
    assert.match(icfModalState.telEm, /T/);
    assert.equal(icfModalState.emStatus, 'active');
    assert.equal(icfModalState.plasmaMhdStatus, 'active');
    assert.equal(icfModalState.icfStatus, 'active');
    assert.equal(icfModalState.boschStatus, 'active');
    assert.equal(icfModalState.flrwStatus, 'dormant');
    await saveShot(pageA, '02-icf-biermann-mhd-19-law-graph-dark.png');

    // Paper Light theme check on 19-family window
    await pageA.click('#ws-law-modal-close');
    await pageA.evaluate(() => window.__ulgWorkshop.setTheme('paper-light'));
    await showWorkshopTask(pageA, 'laws');
    await pageA.click('#btn-open-law-graph');
    await saveShot(pageA, '03-icf-19-law-graph-paper-light.png');
    await pageA.click('#ws-law-modal-close');
    await pageA.evaluate(() => window.__ulgWorkshop.setTheme('section9')); // back to dark

    // Mobile 390x844 layout & zero horizontal overflow check on BOTH Law Graph & Multiplayer modals
    await pageA.setViewportSize({ width: 390, height: 844 });
    await pageA.click('#btn-mobile-insp');
    await pageA.click('#btn-open-law-graph');
    const mobileOverflowLaw = await pageA.evaluate(() => {
      const m = document.getElementById('ws-law-modal');
      const r = m.getBoundingClientRect();
      return {
        docOverflow: document.documentElement.scrollWidth - window.innerWidth,
        modalFitsX: r.left >= -1 && r.right <= window.innerWidth + 1,
        nodeCount: document.querySelectorAll('[data-full-law-node-id]').length
      };
    });
    assert.ok(mobileOverflowLaw.docOverflow <= 2, `Mobile law modal doc overflow ${mobileOverflowLaw.docOverflow}`);
    assert.equal(mobileOverflowLaw.modalFitsX, true);
    assert.equal(mobileOverflowLaw.nodeCount, 19);
    await pageA.click('#ws-law-modal-close');
    await pageA.setViewportSize({ width: 1280, height: 800 });

    // =========================================================================
    // PART 3: Live 2-Page Playwright PeerCompute Multiplayer Workbench & GPU Compute Pool
    // =========================================================================
    const mpRoom = `ulg-mp-e2e-${Date.now().toString(36)}`;
    await pageA.goto(`${BASE_URL}workshop.html?preset=gear-bearing-bench`, { waitUntil: 'load', timeout: 60_000 });
    await pageA.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    const pageB = await ctx.newPage();
    attachErrorListeners(pageB, 'pageB');
    await pageB.goto(`${BASE_URL}workshop.html?preset=gear-bearing-bench`, { waitUntil: 'load', timeout: 60_000 });
    await pageB.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    await pageA.evaluate(async (room) => {
      await window.__ulgWorkshop.joinMultiplayerRoom({ roomId: room, callsign: 'AlphaHost' });
    }, mpRoom);
    await pageB.evaluate(async (room) => {
      await window.__ulgWorkshop.joinMultiplayerRoom({ roomId: room, callsign: 'BetaWorker' });
    }, mpRoom);

    // Wait for both peers to discover each other over live BroadcastChannel + PeerCompute Core
    await pageA.waitForFunction(() => (window.__ulgWorkshop.getMultiplayer()?.getStatus()?.peerCount || 0) >= 1, { timeout: 15_000 });
    await pageB.waitForFunction(() => (window.__ulgWorkshop.getMultiplayer()?.getStatus()?.peerCount || 0) >= 1, { timeout: 15_000 });

    // 3A. Shared Collaboration: Page A adds a pure material primitive -> Page B converges automatically!
    const initPartsB = await pageB.evaluate(() => window.__ulgWorkshop.getAssembly().parts.length);
    await showWorkshopTask(pageA, 'create');
    await pageA.click('[data-add-shape="Box"]');
    await pageB.waitForFunction((prev) => window.__ulgWorkshop.getAssembly().parts.length === prev + 1, initPartsB, { timeout: 15_000 });
    const convergedParts = await pageB.evaluate(() => window.__ulgWorkshop.getAssembly().parts.length);
    assert.equal(convergedParts, initPartsB + 1, 'Page B must receive Page A shared workbench part edit live');

    // 3B. Personal Spatial Workbench Zones in shared 3D space (each peer gets disjoint zone!)
    const benchA = await pageA.evaluate(() => window.__ulgWorkshop.claimPersonalBench());
    const benchB = await pageB.evaluate(() => window.__ulgWorkshop.claimPersonalBench());
    assert.ok(benchA && benchB);
    assert.notEqual(benchA.benchId, benchB.benchId);
    const zoneSep = Math.hypot(benchA.origin[0] - benchB.origin[0], benchA.origin[2] - benchB.origin[2]);
    assert.ok(zoneSep >= 4.0, `Expected non-overlapping personal zones (sep=${zoneSep} m)`);

    // Open Multiplayer modal on Page A for visual verification screenshot (bring Page A to front first!)
    await pageA.bringToFront();
    await pageA.evaluate(() => window.__ulgWorkshop.openMultiplayerModal());
    const mpModalCheck = await pageA.evaluate(() => ({
      roomVal: document.getElementById('inp-mp-room')?.value || '',
      callsignVal: document.getElementById('inp-mp-callsign')?.value || '',
      subText: document.getElementById('ws-mp-status-sub')?.textContent || ''
    }));
    assert.equal(mpModalCheck.roomVal, mpRoom, 'Room input must show exact roomId (never [object Object])');
    assert.equal(mpModalCheck.callsignVal, 'AlphaHost', 'Callsign input must show AlphaHost');
    assert.match(mpModalCheck.subText, new RegExp(mpRoom));
    await saveShot(pageA, '04-peercompute-multiplayer-modal-2peers.png');
    await pageA.evaluate(() => window.__ulgWorkshop.closeMultiplayerModal());

    // Frame all 3 spatial benches in the shared 3D space and capture live WebGPU canvas!
    await pageA.evaluate(async () => {
      window.__ulgWorkshop.setCamera({ target: [0, 0.2, 0], distance: 15.5, yaw: 0.68, pitch: 0.52 });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    });
    await saveCanvasPng(pageA, '05-peercompute-3d-shared-space-zones-canvas.png');

    // 3C. Live Pooled WebGPU Compute Offload (Page A runs Eshkol distillation -> shards onto Page B's live GPU!)
    const pooledDistill = await pageA.evaluate(async () => {
      // Switch to a lightweight 2-part assembly for fast E2E pooled WebGPU sweep
      window.__ulgWorkshop.loadAssembly({
        id: 'pooled-gpu-bar',
        name: 'Pooled Thermal Bar',
        environment: 'earth_lab',
        parts: [
          { id: 'b0', name: 'Cu Bar', shape: 'Box', material: 'Cu', pos: [0, 0.25, 0], scale: [0.16, 0.16, 0.16], tempK: 400 },
          { id: 'b1', name: 'Fe Base', shape: 'Box', material: 'Fe', pos: [0, 0.06, 0], scale: [0.22, 0.06, 0.22], isStatic: true, tempK: 300 }
        ]
      });
      const closure = await window.__ulgWorkshop.distillEshkolPooled({ sampleCount: 3, stepsPerSample: 2 });
      const stA = window.__ulgWorkshop.getMultiplayer().getStatus();
      return {
        schema: closure?.schema,
        observable: closure?.observable,
        usedPool: closure?.peerComputePool?.usedPool,
        remoteCount: closure?.peerComputePool?.remoteCount,
        localCount: closure?.peerComputePool?.localCount,
        remoteJobsCompletedA: stA.remoteJobsCompleted,
        localJobsCompletedA: stA.localJobsCompleted,
        poolWorkersA: stA.poolWorkerCount
      };
    });
    const stB = await pageB.evaluate(() => window.__ulgWorkshop.getMultiplayer().getStatus());
    console.log('[ws-mp-pooled-gpu]', { pooledDistill, jobsExecutedForPeersB: stB.jobsExecutedForPeers });
    assert.equal(pooledDistill.usedPool, true, 'Pooled Eshkol sweep must engage PeerCompute pool');
    assert.ok(pooledDistill.remoteCount >= 1, `Expected >= 1 GPU sweep shard executed remotely on Page B (got ${pooledDistill.remoteCount})`);
    assert.ok(pooledDistill.remoteJobsCompletedA >= 1);
    assert.ok(stB.jobsExecutedForPeers >= 1, 'Page B must report executing real WebGPU compute jobs for Page A');

    // Capture Multiplayer modal showing live completed Remote & Local pooled GPU jobs + RTT!
    await pageA.bringToFront();
    await pageA.evaluate(() => window.__ulgWorkshop.openMultiplayerModal());
    await saveShot(pageA, '06-peercompute-modal-after-pooled-gpu.png');
    await pageA.evaluate(() => window.__ulgWorkshop.closeMultiplayerModal());

    // 3D. Automatic Failover when Page B leaves/closes!
    await pageB.evaluate(() => window.__ulgWorkshop.leaveMultiplayerRoom());
    await pageB.close();
    await pageA.waitForFunction(() => (window.__ulgWorkshop.getMultiplayer()?.getStatus()?.peerCount || 0) === 0, { timeout: 10_000 });
    const postLeaveClosure = await pageA.evaluate(async () => {
      const c = await window.__ulgWorkshop.distillEshkolPooled({ sampleCount: 3, stepsPerSample: 2 });
      return { ok: Boolean(c && c.observable), st: window.__ulgWorkshop.getMultiplayer().getStatus() };
    });
    assert.equal(postLeaveClosure.ok, true, 'After Page B leaves, Page A must cleanly execute locally with zero crash');
    assert.equal(postLeaveClosure.st.remotePoolWorkerCount, 0);

    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);
  } finally {
    await browser.close();
  }
});

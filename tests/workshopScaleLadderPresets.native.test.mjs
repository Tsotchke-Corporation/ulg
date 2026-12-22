import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Headless Vulkan WebGPU + Playwright End-to-End Proof for ALL 8 Scale-Ladder
// Default Machines (`10..17`, spanning 6 nm -> 200 Mpc across 34+ Orders of Magnitude):
//   10. `nano-atp-synthase`        (15 nm F0F1 rotary protein motor -> drives 3 resting beta catalytic rotors via PPF)
//   11. `nano-diamondoid-gears`    (6 nm Ice9 diamond-A4 / SiC / c-BN / Al2O3 meshing planetary nanogear train)
//   12. `hoover-dam-hydro`         (220 m concrete arch dam -> Lake Mead hydrostatic head -> penstock jet -> spinning
//                                   Francis turbine -> live GPU Faraday J current + zero-g causality A/B control!)
//   13. `protoplanetary-disk-planet` (9 AU protoplanetary disk -> snow line, gas-drag pebbles, 18 rigid embryos)
//   14. `stellar-nebula-star`      (1 ly cold H2 molecular cloud -> self-gravitating collapse -> Main-Sequence fusion)
//   15. `stellar-dyson-ring`       (1 AU 12-segment Dyson ring orbiting a live 1 M_sun star under central Newtonian
//                                   gravity + Stefan-Boltzmann stellar irradiation)
//   16. `galactic-nebula-spiral`   (100 kly spiral galaxy -> SchroederScaleAtlas multipole + NFW DM halo + SMBH)
//   17. `big-bang-cosmic-web`      (200 Mpc FLRW 3D-FFT TreePM + Zel'dovich ICs -> expanding cosmic-web filaments + P(k))

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_WORKSHOP_SHOT_DIR || '';

test('ULG Workshop 40-OOM Scale-Ladder Default Machines (10..17): live Vulkan GPU physics, Strip-All-Labels, causality & visual E2E proof', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan scale-ladder presets proof',
  timeout: 420_000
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
      console.error('[ws-ladder-pageerror]', s);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') {
        const s = m.text().slice(0, 400);
        consoleErrors.push(s);
        console.error('[ws-ladder-console-error]', s);
      }
    });

    await page.goto(`${BASE_URL}workshop.html?empty=1`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    // ---- PART 1: Direct Headless Vulkan Multiphysics Proofs for ALL 8 New Scale-Ladder Presets ----
    const gpuProof = await page.evaluate(async () => {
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
      const byId = Object.fromEntries(presets.map((p) => [p.id, p]));

      async function stepSession(asm, nSteps, dtS, { substepsPerFrame = 4, ppfIterations = 12, gridDims = [24, 22, 24] } = {}) {
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm, { gridDims, substepsPerFrame, ppfIterations });
        let tel = null;
        let peakPressurePa = 0;
        let peakWindMS = 0;
        let peakEmJ = 0;
        let maxAbsOmegaX = 0;
        let nanFound = false;
        const bodyKeyByIdx = sess.compiled.bodies.map((b) => b.key);
        const startBodies = sess.getTelemetry().bodies.map((b) => ({ pos: [...b.pos], tempK: b.tempK }));
        try {
          for (let i = 0; i < nSteps; i += 1) {
            const doRead = (i === 0) || (i === nSteps - 1) || ((i + 1) % 6 === 0);
            tel = await sess.step(dtS, { readTelemetry: doRead });
            if (doRead && tel) {
              peakPressurePa = Math.max(peakPressurePa, tel.fvmPeakPressurePa || 0);
              peakWindMS = Math.max(peakWindMS, tel.fvmPeakWindMS || 0);
              peakEmJ = Math.max(peakEmJ, tel.emPeakJ || 0);
              for (const b of (tel.bodies || [])) {
                if (!b.pos.every(Number.isFinite) || !b.omega.every(Number.isFinite) || !Number.isFinite(b.tempK)) {
                  nanFound = true;
                }
                maxAbsOmegaX = Math.max(maxAbsOmegaX, Math.abs(b.omega?.[0] || 0));
              }
            }
          }
        } finally {
          sess.dispose();
        }
        return {
          tel,
          startBodies,
          bodyKeyByIdx,
          peakPressurePa,
          peakWindMS,
          peakEmJ,
          maxAbsOmegaX,
          nanFound
        };
      }

      // 10. Nanoscale ATP Synthase (~15 nm) + Strip-All-Labels GPU invariance
      const atpRes = await stepSession(byId['nano-atp-synthase'], 32, 1 / 60);
      const atpStripRes = await stepSession(stripAllCosmeticLabels(byId['nano-atp-synthase']), 32, 1 / 60);

      // 11. Nanoscale Diamondoid Planetary Nanogears (~6 nm Ice9 polytopes)
      const nanoGearRes = await stepSession(byId['nano-diamondoid-gears'], 32, 1 / 60);

      // 12. Hoover Dam Hydroelectric Power Plant (220 m) + Zero-Gravity Causality A/B + Strip-All-Labels
      const damRes = await stepSession(byId['hoover-dam-hydro'], 48, 1 / 60, { substepsPerFrame: 4, ppfIterations: 12 });
      const damStripRes = await stepSession(stripAllCosmeticLabels(byId['hoover-dam-hydro']), 20, 1 / 60, { substepsPerFrame: 4, ppfIterations: 12 });
      const damZeroGAsm = normalizeWorkshopAssembly({
        ...byId['hoover-dam-hydro'],
        gravityEnabled: false
      });
      const damZeroGRes = await stepSession(damZeroGAsm, 48, 1 / 60, { substepsPerFrame: 4, ppfIterations: 12 });

      // 13. Protoplanetary Disk Forming Planets (9 AU — 72 frames to prove zero star runaway & pebble-star centering!)
      const protoRes = await stepSession(byId['protoplanetary-disk-planet'], 72, 86400 * 7);

      // 14. Stellar Nebula Forming a Star (1 ly -> ~576 kyr free-fall collapse past 10 MK to Main-Sequence fusion!)
      const starRes = await stepSession(byId['stellar-nebula-star'], 72, 3.15576e7 * 8000);

      // 15. Stellar Dyson Ring Collector (1 AU -> 36 steps * 7 days = 252 days orbital arc!)
      const dysonRes = await stepSession(byId['stellar-dyson-ring'], 36, 86400 * 7, { substepsPerFrame: 2, ppfIterations: 8 });

      // 16. Galactic Nebula Forming a Spiral Galaxy (100 kly)
      const galRes = await stepSession(byId['galactic-nebula-spiral'], 24, 3.15576e13);

      // 17. Big Bang Cosmic Web (200 Mpc FLRW 3D-FFT TreePM)
      const cosmoRes = await stepSession(byId['big-bang-cosmic-web'], 24, 3.15576e14);

      const getBodyMap = (res) => Object.fromEntries(
        (res.tel?.bodies || []).map((b, i) => [res.bodyKeyByIdx[i], b])
      );

      const atpMap = getBodyMap(atpRes);
      const nanoMap = getBodyMap(nanoGearRes);
      const damMap = getBodyMap(damRes);
      const damZeroGMap = getBodyMap(damZeroGRes);

      // Dyson Ring orbital metrics
      const AU_M = 1.495978707e11;
      let dysonMinRAu = Infinity;
      let dysonMaxRAu = 0;
      let dysonMinDeg = Infinity;
      let dysonMaxDeg = 0;
      let dysonMinTempK = Infinity;
      let dysonMaxTempK = 0;
      for (let i = 0; i < (dysonRes.tel?.bodies?.length || 0); i += 1) {
        const s0 = dysonRes.startBodies[i];
        const b1 = dysonRes.tel.bodies[i];
        const rAu = Math.hypot(b1.pos[0], b1.pos[1], b1.pos[2]) / AU_M;
        dysonMinRAu = Math.min(dysonMinRAu, rAu);
        dysonMaxRAu = Math.max(dysonMaxRAu, rAu);
        const a0 = Math.atan2(s0.pos[2], s0.pos[0]);
        const a1 = Math.atan2(b1.pos[2], b1.pos[0]);
        let da = ((a1 - a0) * 180) / Math.PI;
        while (da < -180) da += 360;
        while (da > 180) da -= 360;
        const absDa = Math.abs(da);
        dysonMinDeg = Math.min(dysonMinDeg, absDa);
        dysonMaxDeg = Math.max(dysonMaxDeg, absDa);
        dysonMinTempK = Math.min(dysonMinTempK, b1.tempK);
        dysonMaxTempK = Math.max(dysonMaxTempK, b1.tempK);
      }

      // Compare ATP original vs Strip-All-Labels rotor omega
      const atpRotorOrig = atpRes.tel?.bodies?.find((b) => Math.abs(b.omega?.[1] || 0) > 100)?.omega?.[1] || 0;
      const atpRotorStrip = atpStripRes.tel?.bodies?.find((b) => Math.abs(b.omega?.[1] || 0) > 100)?.omega?.[1] || 0;

      return {
        status: 'ok',
        gpuErrors,
        atp: {
          nanFound: atpRes.nanFound,
          rotorWy: atpMap['f0f1-rotor']?.omega?.[1] || 0,
          beta1Wy: atpMap['f1-beta-1']?.omega?.[1] || 0,
          beta2Wy: atpMap['f1-beta-2']?.omega?.[1] || 0,
          beta3Wy: atpMap['f1-beta-3']?.omega?.[1] || 0,
          contacts: atpRes.tel?.contactCount || 0,
          stripDiffRel: Math.abs(atpRotorOrig - atpRotorStrip) / Math.max(1, Math.abs(atpRotorOrig))
        },
        nanoGear: {
          nanFound: nanoGearRes.nanFound,
          sunWy: nanoMap['nano-sun']?.omega?.[1] || 0,
          p1Wy: nanoMap['nano-planet-1']?.omega?.[1] || 0,
          p2Wy: nanoMap['nano-planet-2']?.omega?.[1] || 0,
          p3Wy: nanoMap['nano-planet-3']?.omega?.[1] || 0,
          contacts: nanoGearRes.tel?.contactCount || 0
        },
        dam: {
          nanFound: damRes.nanFound,
          peakPressureBar: damRes.peakPressurePa / 1e5,
          peakWindMS: damRes.peakWindMS,
          peakEmJ: damRes.peakEmJ,
          rotorWx: damMap['hydro-rotor']?.omega?.[0] || 0,
          maxAbsOmegaX: damRes.maxAbsOmegaX,
          stripPeakPressureBar: damStripRes.peakPressurePa / 1e5,
          zeroGPeakPressureBar: damZeroGRes.peakPressurePa / 1e5,
          zeroGRotorWx: damZeroGMap['hydro-rotor']?.omega?.[0] || 0,
          zeroGMaxAbsOmegaX: damZeroGRes.maxAbsOmegaX,
          zeroGPeakEmJ: damZeroGRes.peakEmJ
        },
        proto: {
          nanFound: protoRes.nanFound,
          astroRegime: protoRes.tel?.stellarHydro?.astroRegime,
          activePebbles: protoRes.tel?.stellarHydro?.activePebbles || 0,
          accretedPebbles: protoRes.tel?.stellarHydro?.accretedPebbles || 0,
          rockyPebbles: protoRes.tel?.stellarHydro?.rockyPebbles || 0,
          icyPebbles: protoRes.tel?.stellarHydro?.icyPebbles || 0,
          embryoCount: protoRes.tel?.stellarHydro?.embryoCount || 0,
          snowLineAu: protoRes.tel?.stellarHydro?.snowLineAu || 0,
          starDriftAu: protoRes.tel?.stellarHydro?.starDriftAu ?? 99
        },
        star: {
          nanFound: starRes.nanFound,
          coreTempK: starRes.tel?.stellarHydro?.coreTempK || 0,
          fusingCount: starRes.tel?.stellarHydro?.fusingCount || 0,
          fusionPowerW: starRes.tel?.stellarHydro?.fusionPowerW || 0,
          stageLabel: starRes.tel?.stellarHydro?.stage?.label || ''
        },
        dyson: {
          nanFound: dysonRes.nanFound,
          bodyCount: dysonRes.tel?.bodies?.length || 0,
          minRAu: dysonMinRAu,
          maxRAu: dysonMaxRAu,
          minOrbitDeg: dysonMinDeg,
          maxOrbitDeg: dysonMaxDeg,
          minTempK: dysonMinTempK,
          maxTempK: dysonMaxTempK,
          starCoreTempK: dysonRes.tel?.stellarHydro?.coreTempK || 0
        },
        galaxy: {
          nanFound: galRes.nanFound,
          astroRegime: galRes.tel?.stellarHydro?.astroRegime,
          stepIndex: galRes.tel?.stellarHydro?.stepIndex || 0,
          particleCount: galRes.tel?.stellarHydro?.particleCount || 0,
          liveComSiM: galRes.tel?.stellarHydro?.liveComSiM || []
        },
        cosmo: {
          nanFound: cosmoRes.nanFound,
          astroRegime: cosmoRes.tel?.stellarHydro?.astroRegime,
          scaleFactorA: cosmoRes.tel?.stellarHydro?.scaleFactorA || 0,
          redshiftZ: cosmoRes.tel?.stellarHydro?.redshiftZ || 0,
          maxOverdensity: cosmoRes.tel?.stellarHydro?.maxOverdensity || 0,
          sigmaDensity: cosmoRes.tel?.stellarHydro?.sigmaDensity || 0,
          pkModes: cosmoRes.tel?.stellarHydro?.pkModes || 0,
          linearGrowthRatio: cosmoRes.tel?.stellarHydro?.linearGrowthRatio || 0
        }
      };
    });

    console.log('[scale-ladder-gpu]', JSON.stringify(gpuProof, null, 2));
    assert.equal(gpuProof.status, 'ok');
    assert.deepEqual(gpuProof.gpuErrors, [], `GPU uncaptured errors: ${gpuProof.gpuErrors.join('; ')}`);

    // Assertions: 10. Nanoscale ATP Synthase
    assert.equal(gpuProof.atp.nanFound, false);
    assert.ok(gpuProof.atp.rotorWy > 1e4, `ATP rotor must keep spinning (got ${gpuProof.atp.rotorWy})`);
    assert.ok(gpuProof.atp.beta1Wy < -1e4 && gpuProof.atp.beta2Wy < -1e4 && gpuProof.atp.beta3Wy < -1e4,
      `All 3 initially-resting ATP catalytic beta domains must spin opposite via PPF contact (got ${gpuProof.atp.beta1Wy}, ${gpuProof.atp.beta2Wy}, ${gpuProof.atp.beta3Wy})`);
    assert.ok(gpuProof.atp.stripDiffRel < 0.02, `ATP Strip-All-Labels must match within 2% (got ${gpuProof.atp.stripDiffRel})`);

    // Assertions: 11. Nanoscale Diamondoid Planetary Gear
    assert.equal(gpuProof.nanoGear.nanFound, false);
    assert.ok(gpuProof.nanoGear.sunWy > 1e4, `Diamondoid sun gear must spin (got ${gpuProof.nanoGear.sunWy})`);
    assert.ok(gpuProof.nanoGear.p1Wy < -1e4 && gpuProof.nanoGear.p2Wy < -1e4 && gpuProof.nanoGear.p3Wy < -1e4,
      `All 3 Ice9 crystal planet nanogears must spin opposite via PPF contact (got ${gpuProof.nanoGear.p1Wy}, ${gpuProof.nanoGear.p2Wy}, ${gpuProof.nanoGear.p3Wy})`);

    // Assertions: 12. Hoover Dam Hydroelectric Plant + Zero-G Causality
    assert.equal(gpuProof.dam.nanFound, false);
    assert.ok(gpuProof.dam.peakPressureBar > 6.0, `Hoover Dam Lake Mead hydrostatic head must exceed 6 bar (got ${gpuProof.dam.peakPressureBar.toFixed(2)} bar)`);
    assert.ok(gpuProof.dam.peakWindMS > 6.0, `Hoover Dam penstock jet must exceed 6 m/s (got ${gpuProof.dam.peakWindMS.toFixed(2)} m/s)`);
    assert.ok(gpuProof.dam.maxAbsOmegaX > 0.04, `Hoover Dam Francis turbine must spin up from water jet (got maxAbsOmegaX=${gpuProof.dam.maxAbsOmegaX.toFixed(4)} rad/s)`);
    assert.ok(gpuProof.dam.peakEmJ > 1.0, `Hoover Dam Cu/Nd Faraday generator must induce live GPU current J > 1 A/m^2 (got ${gpuProof.dam.peakEmJ.toFixed(2)})`);
    assert.ok(gpuProof.dam.zeroGPeakPressureBar < 2.5, `Zero-g Hoover Dam causality control must lose hydrostatic head (got ${gpuProof.dam.zeroGPeakPressureBar.toFixed(2)} bar)`);
    assert.ok(Math.abs(gpuProof.dam.zeroGMaxAbsOmegaX) < gpuProof.dam.maxAbsOmegaX * 0.25,
      `Zero-g Hoover Dam causality control must suppress turbine rotation (${gpuProof.dam.zeroGMaxAbsOmegaX.toFixed(4)} vs ${gpuProof.dam.maxAbsOmegaX.toFixed(4)})`);

    // Assertions: 13. Protoplanetary Disk
    assert.equal(gpuProof.proto.nanFound, false);
    assert.equal(gpuProof.proto.astroRegime, 'protoplanetary-disk');
    assert.ok(gpuProof.proto.rockyPebbles > 200 && gpuProof.proto.icyPebbles > 200, 'Protoplanetary disk must separate inner rocky and outer icy pebbles across snow line');
    assert.equal(gpuProof.proto.embryoCount, 18);
    assert.ok(gpuProof.proto.snowLineAu > 1.0 && gpuProof.proto.snowLineAu < 15.0);
    assert.ok(gpuProof.proto.starDriftAu < 0.25, `Protoplanetary disk protostar must stay barycentrically centered without runaway drift (got ${gpuProof.proto.starDriftAu.toFixed(4)} AU)`);

    // Assertions: 14. Stellar Nebula -> Star
    assert.equal(gpuProof.star.nanFound, false);
    assert.ok(gpuProof.star.coreTempK > 1e6, `1 ly stellar nebula must heat past 1 MK (got ${gpuProof.star.coreTempK})`);
    assert.ok(gpuProof.star.fusingCount > 0 && gpuProof.star.fusionPowerW > 1e20, `1 ly stellar nebula must ignite fusion (fusing=${gpuProof.star.fusingCount}, P=${gpuProof.star.fusionPowerW})`);

    // Assertions: 15. Stellar Dyson Ring Collector
    assert.equal(gpuProof.dyson.nanFound, false);
    assert.equal(gpuProof.dyson.bodyCount, 12);
    assert.ok(gpuProof.dyson.minOrbitDeg >= 45.0, `All 12 Dyson ring segments must orbit >= 45 deg around central star (min=${gpuProof.dyson.minOrbitDeg.toFixed(1)} deg)`);
    assert.ok(gpuProof.dyson.minRAu >= 0.75 && gpuProof.dyson.maxRAu <= 1.25,
      `All 12 Dyson ring segments must stay gravitationally bound near 1 AU (got [${gpuProof.dyson.minRAu.toFixed(3)}, ${gpuProof.dyson.maxRAu.toFixed(3)}] AU)`);
    assert.ok(gpuProof.dyson.minTempK >= 235.0 && gpuProof.dyson.maxTempK <= 340.0,
      `Stellar irradiation must warm Dyson collector arcs from 220 K toward ~296 K radiative equilibrium (got [${gpuProof.dyson.minTempK.toFixed(1)}, ${gpuProof.dyson.maxTempK.toFixed(1)}] K)`);

    // Assertions: 16. Galactic Nebula -> Spiral Galaxy
    assert.equal(gpuProof.galaxy.nanFound, false);
    assert.equal(gpuProof.galaxy.astroRegime, 'galactic-pm');
    assert.ok(gpuProof.galaxy.stepIndex >= 24 && gpuProof.galaxy.particleCount === 4096);
    assert.ok(gpuProof.galaxy.liveComSiM.every(Number.isFinite));

    // Assertions: 17. Big Bang Cosmic Web
    assert.equal(gpuProof.cosmo.nanFound, false);
    assert.equal(gpuProof.cosmo.astroRegime, 'cosmology-treepm');
    assert.ok(gpuProof.cosmo.scaleFactorA > 0.14, `FLRW scale factor a(t) must expand from 0.08 (got ${gpuProof.cosmo.scaleFactorA})`);
    assert.ok(gpuProof.cosmo.maxOverdensity > 1.15 && gpuProof.cosmo.sigmaDensity > 0, `Cosmic web must grow density structure (delta_max=${gpuProof.cosmo.maxOverdensity}, sigma=${gpuProof.cosmo.sigmaDensity})`);
    assert.ok(gpuProof.cosmo.pkModes > 100, `Live GPU P(k) must reduce >100 k-space modes (got ${gpuProof.cosmo.pkModes})`);

    // ---- PART 2: Live workshop.html?preset=...&sim=true Visual & HUD E2E + Screenshot Inspection ----
    const presetShowcase = [
      { id: 'nano-atp-synthase', stepsWaitMs: 900, expectedHudLaw: 'PPF' },
      { id: 'nano-diamondoid-gears', stepsWaitMs: 900, expectedHudLaw: 'PPF' },
      { id: 'hoover-dam-hydro', stepsWaitMs: 1200, expectedHudLaw: 'FVM-FSI' },
      { id: 'protoplanetary-disk-planet', stepsWaitMs: 1100, expectedHudLaw: 'PROTO-DISK' },
      { id: 'stellar-nebula-star', stepsWaitMs: 1400, expectedHudLaw: 'SS-GRAV' },
      { id: 'stellar-dyson-ring', stepsWaitMs: 1200, expectedHudLaw: 'GRAV' },
      { id: 'galactic-nebula-spiral', stepsWaitMs: 1100, expectedHudLaw: 'SS-MULTIPOLE' },
      { id: 'big-bang-cosmic-web', stepsWaitMs: 1300, expectedHudLaw: 'FLRW-TREEPM' }
    ];

    if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
    for (const item of presetShowcase) {
      await page.goto(`${BASE_URL}workshop.html?preset=${item.id}&sim=true`, { waitUntil: 'load', timeout: 60_000 });
      await page.waitForFunction(() => Boolean(window.__ulgWorkshop && window.__ulgWorkshop.getMode?.() === 'simulate'), { timeout: 30_000 });
      await page.waitForTimeout(item.stepsWaitMs);
      const snap = await page.evaluate(() => ({
        mode: window.__ulgWorkshop.getMode(),
        hudScale: document.getElementById('hud-scale')?.textContent || '',
        hudPhysics: document.getElementById('hud-physics')?.textContent || '',
        telKe: document.getElementById('tel-ke')?.textContent || '',
        telTemp: document.getElementById('tel-temp')?.textContent || '',
        telEm: document.getElementById('tel-em')?.textContent || '',
        telFvm: document.getElementById('tel-fvm')?.textContent || '',
        telNuc: document.getElementById('tel-nuc')?.textContent || '',
        png: window.__ulgWorkshop.capturePng?.() || ''
      }));
      console.log(`[scale-ladder-ui] ${item.id}:`, snap.hudScale, '|', snap.hudPhysics, '|', snap.telKe, '|', snap.telTemp, '|', snap.telEm, '|', snap.telFvm);
      assert.equal(snap.mode, 'simulate', `${item.id} must boot directly into live GPU simulate mode`);
      assert.ok(snap.hudPhysics.includes(item.expectedHudLaw), `${item.id} HUD laws "${snap.hudPhysics}" must include "${item.expectedHudLaw}"`);
      assert.ok(snap.png.startsWith('data:image/png;base64,') && snap.png.length > 2000, `${item.id} must render a non-empty WebGPU frame`);
      if (SHOT_DIR) {
        fs.writeFileSync(path.join(SHOT_DIR, `${item.id}-canvas.png`), Buffer.from(snap.png.slice('data:image/png;base64,'.length), 'base64'));
        await page.screenshot({ path: path.join(SHOT_DIR, `${item.id}-page.png`) });
      }
    }

    // Always verify u235-critical-drop camera-invariant L=0 multi-TJ blast at BOTH zoomed-out dt=25ms AND default dt=16.7ms rAF
    // (never gate physics discrepancy/dt-invariance/CFL-sanity assertions behind SHOT_DIR!).
    await page.goto(`${BASE_URL}workshop.html?preset=u235-critical-drop`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    await page.waitForTimeout(350);
    const saveCanvasPng = async (filename) => {
      if (!SHOT_DIR) return;
      const png = await page.evaluate(() => window.__ulgWorkshop.capturePng?.() || '');
      assert.ok(png.startsWith('data:image/png;base64,') && png.length > 2000, `${filename} must be non-empty`);
      fs.writeFileSync(path.join(SHOT_DIR, filename), Buffer.from(png.slice('data:image/png;base64,'.length), 'base64'));
    };
    if (SHOT_DIR) {
      await saveCanvasPng('u235-critical-drop-groundzero-canvas.png');
      await page.evaluate(() => {
        window.__ulgWorkshop.setCamera({ target: [100, 3.0, 0], distance: 32, yaw: -1.42, pitch: 0.24 });
      });
      await page.waitForTimeout(200);
      await saveCanvasPng('u235-critical-drop-100m-avenue-canvas.png');
      await page.evaluate(() => {
        window.__ulgWorkshop.setCamera({ target: [1000, 12.0, 0], distance: 78, yaw: -1.25, pitch: 0.26 });
      });
      await page.waitForTimeout(200);
      await saveCanvasPng('u235-critical-drop-1km-station-canvas.png');
    }
    // Verify zoomed-out Start Simulation (L=7, 122m) preserves L=0 camera-invariant U-235 core & massive multi-km expansion!
    const zoomedBlast = await page.evaluate(async () => {
      window.__ulgWorkshop.setCamera({ target: [0, 0.5, 0], distance: 325, yaw: 0.62, pitch: 0.42 });
      window.__ulgWorkshop.setMode('simulate');
      window.__ulgWorkshop.setPlaying?.(false);
      let tel = null;
      let peakAerosolKgM3 = 0;
      for (let f = 0; f < 45; f += 1) {
        tel = await window.__ulgWorkshop.stepOnce(1, 0.025);
        peakAerosolKgM3 = Math.max(peakAerosolKgM3, Number(tel?.fvmPeakAerosolKgM3) || 0);
      }
      const spanX = tel?.gridDomainMaxM && tel?.gridDomainMinM ? (tel.gridDomainMaxM[0] - tel.gridDomainMinM[0]) : 0;
      const plumeYM = tel?.fvmPlumeMaxYM || 0;
      window.__ulgWorkshop.setCamera({
        target: [0, Math.max(120, plumeYM * 0.35), 0],
        distance: Math.max(1200, spanX * 0.72),
        yaw: 0.85,
        pitch: 0.22
      });
      return {
        isIdentityChart: Boolean(window.__ulgWorkshop.getCompiled()?.scaleChart?.isIdentityChart),
        peakLevels: tel?.schroederTree?.activeLevelCount || 1,
        spanX,
        plumeYM,
        pBar: (tel?.fvmPeakPressurePa || 0) / 1e5,
        peakAerosolKgM3,
        totalFissionTJ: (tel?.totalFissionEnergyJ || 0) / 1e12
      };
    });
    await page.waitForTimeout(160);
    console.log('[u235-zoomed-blast]', JSON.stringify(zoomedBlast));
    assert.equal(zoomedBlast.isIdentityChart, true, 'Zoomed-out u235-critical-drop must stay on L=0 camera-invariant identity chart');
    assert.ok(
      zoomedBlast.peakLevels >= 10 && zoomedBlast.spanX >= 2000 && zoomedBlast.plumeYM >= 500
      && zoomedBlast.totalFissionTJ >= 50 && zoomedBlast.totalFissionTJ <= 500
      && zoomedBlast.peakAerosolKgM3 > 0.01 && zoomedBlast.peakAerosolKgM3 < 50,
      `Zoomed-out u235-critical-drop at dt=25ms must produce physical multi-km expansion, 50..500 TJ yield, and CFL-stable aerosol (${JSON.stringify(zoomedBlast)})`
    );
    await saveCanvasPng('u235-critical-drop-multikm-blast-canvas.png');

    // Also prove DEFAULT dt=16.7ms real rAF produces the exact same multi-TJ multi-km expansion cloud,
    // shatters/collapses close-to-mid-range buildings into 3D MPM rubble, and keeps 2 km tower causally standing at t=1.5s!
    await page.goto(`${BASE_URL}workshop.html?preset=u235-critical-drop&sim=true`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => (window.__ulgWorkshop?.getTelemetry?.()?.simTimeS || 0) >= 1.5, { timeout: 30_000 });
    const defaultDtBlast = await page.evaluate(() => {
      const tel = window.__ulgWorkshop.getTelemetry();
      const compiled = window.__ulgWorkshop.getCompiled();
      const spanX = tel?.gridDomainMaxM && tel?.gridDomainMinM ? (tel.gridDomainMaxM[0] - tel.gridDomainMinM[0]) : 0;
      const plumeYM = tel?.fvmPlumeMaxYM || 0;
      let rangeMoved = 0;
      let rangeFractured = 0;
      let far2kmTowerIntact = 1.0;
      for (let i = 0; i < (tel?.bodies?.length || 0); i += 1) {
        const b = tel.bodies[i];
        const bDesc = compiled.bodies[i];
        if (!bDesc) continue;
        const rM = Math.hypot(bDesc.pos[0], bDesc.pos[2]);
        if (rM < 80) continue;
        const moved = Math.hypot(b.vel[0], b.vel[1], b.vel[2]) > 0.5 || b.intactFrac < 0.95;
        if (moved) rangeMoved += 1;
        if (b.fractured || b.melted || b.vaporized || b.intactFrac < 0.05) rangeFractured += 1;
        if (rM > 1800 && bDesc.initMass > 50000) far2kmTowerIntact = Math.min(far2kmTowerIntact, b.intactFrac);
      }
      window.__ulgWorkshop.setCamera({
        target: [0, Math.max(180, plumeYM * 0.45), 0],
        distance: Math.max(2200, spanX * 0.72),
        yaw: 0.55,
        pitch: 0.28
      });
      return {
        dtMs: window.__ulgWorkshop.getSimDt() * 1000,
        simTimeS: tel?.simTimeS || 0,
        peakLevels: tel?.schroederTree?.activeLevelCount || 1,
        spanX,
        plumeYM,
        peakAerosolKgM3: Number(tel?.fvmPeakAerosolKgM3) || 0,
        totalFissionTJ: (tel?.totalFissionEnergyJ || 0) / 1e12,
        rangeMoved,
        rangeFractured,
        mpmFracturedCount: tel?.mpm?.fracturedCount || 0,
        far2kmTowerIntact
      };
    });
    await page.waitForTimeout(140);
    console.log('[u235-default-dt-blast]', JSON.stringify(defaultDtBlast));
    assert.ok(Math.abs(defaultDtBlast.dtMs - 16.6667) < 0.2, `Default u235-critical-drop dt must stay ~16.7ms (got ${defaultDtBlast.dtMs})`);
    assert.ok(
      defaultDtBlast.peakLevels >= 10 && defaultDtBlast.spanX >= 2000 && defaultDtBlast.plumeYM >= 450
      && defaultDtBlast.totalFissionTJ >= 50 && defaultDtBlast.totalFissionTJ <= 500
      && defaultDtBlast.peakAerosolKgM3 > 0.01 && defaultDtBlast.peakAerosolKgM3 < 50
      && defaultDtBlast.rangeMoved >= 6 && defaultDtBlast.rangeFractured >= 6
      && defaultDtBlast.mpmFracturedCount >= 250 && defaultDtBlast.far2kmTowerIntact >= 0.70,
      `Default dt=16.7ms u235-critical-drop must produce physical multi-TJ multi-km cloud, shatter 100m..500m buildings into MPM rubble, and keep 2km tower causally intact at t~1.5s (${JSON.stringify(defaultDtBlast)})`
    );
    const yieldRelDiff = Math.abs(defaultDtBlast.totalFissionTJ - zoomedBlast.totalFissionTJ) / Math.max(1e-6, zoomedBlast.totalFissionTJ);
    assert.ok(
      yieldRelDiff < 0.15,
      `Supercritical energy release must be dt-invariant between 16.7ms (${defaultDtBlast.totalFissionTJ.toFixed(2)} TJ) and 25ms (${zoomedBlast.totalFissionTJ.toFixed(2)} TJ); relDiff=${(yieldRelDiff * 100).toFixed(2)}%`
    );
    await saveCanvasPng('u235-critical-drop-default16ms-multikm-canvas.png');

    assert.deepEqual(pageErrors, [], `Page errors: ${pageErrors.join('; ')}`);
    assert.deepEqual(consoleErrors, [], `Console errors: ${consoleErrors.join('; ')}`);
  } finally {
    await browser.close();
  }
});

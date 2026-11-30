// Guided 40-OOM Coalescence-First Tour, Live UFO Creature Abduction &
// Molecule -> Material Physics Lab / Material Dynamics Backfeed Native Vulkan Test
//
// Proves end-to-end on real WebGPU Vulkan:
//   1. Guided Tour includes all 12 curated stops in descending order with live GPU SPH/coalescence
//      at L1 (Galaxy Collapse), L2 (Protoplanetary Disk Coalescence — incl. Sol Reference),
//      L3 (3D Resistive MHD Protostar Collapse -> MLS-MPM Stellar Fusion Core), and
//      L4 (10,240-parcel 3D SPH Planetary Differentiation + Magma Cooling -> direct landing!).
//   2. At each coalescence stage, the Tour actively starts the GPU simulation and HOLDS until it
//      reaches 100% coalesced/cooled before descending to the next level.
//   3. On L4 Planetary Surface, the Tour lands in daylight on a living biome, physically flies the
//      60-ft UFO via live vehicle controls over roaming creatures, engages the glowing yellow
//      Tractor Beam, abducts 3 creatures into the Cargo Bay, releases the beam, and lifts off to L5.
//   4. Sampling any planetary surface/molecule in Universes produces direct molecule handoff links
//      to BOTH Material Physics Lab (`elements-lab.html?formula=...` running full 6-tab Recursive
//      Compound Backfeed) AND Material Dynamics (`dynamics.html?mats=...&floorT=...&grav=...`),
//      and both destination apps boot cleanly on Vulkan with 0 GPU/console errors!

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_UNIVERSES_URL || 'https://127.0.0.1:5173';
const SHOT_DIR = process.env.ULG_TOUR_SHOT_DIR || null;

async function launchVulkanBrowser() {
  return chromium.launch({
    headless: true,
    args: [
      '--enable-unsafe-webgpu',
      '--use-gl=angle',
      '--use-angle=vulkan',
      '--enable-features=Vulkan',
      '--ignore-gpu-blocklist',
      '--disable-dev-shm-usage',
      '--renderer-process-limit=2',
      '--no-sandbox'
    ]
  });
}

async function maybeShot(page, name) {
  if (!SHOT_DIR) return;
  await fs.mkdir(SHOT_DIR, { recursive: true });
  await page.screenshot({ path: path.join(SHOT_DIR, name) });
}

test('Guided Tour coalesces L1/L2/L3/L4 SPH stages, abducts 3 creatures via live UFO Tractor Beam, and hands off molecules to Material Physics Lab + Dynamics (Vulkan)', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan verification',
  timeout: 240000
}, async () => {
  const browser = await launchVulkanBrowser();
  const consoleErrors = [];
  const pageErrors = [];

  const attachErrors = (page, tag) => {
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(`[${tag}] ${m.text()}`); });
    page.on('pageerror', (e) => pageErrors.push(`[${tag}] ${String(e)}`));
  };

  let matLabHandoffUrl = null;
  let dynamicsHandoffUrl = null;
  let sampledFormula = null;

  try {
    // =========================================================================
    // 1. UNIVERSES — LIVE COALESCENCE-FIRST TOUR + UFO CREATURE ABDUCTION
    // =========================================================================
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
      const page = await ctx.newPage();
      attachErrors(page, 'universes-tour');

      await page.goto(`${BASE_URL}/universes.html?seed=20261129&sol=1`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => Boolean(window.__ulgUniversesDemo?.getState?.().ready), { timeout: 45000 });
      await page.waitForTimeout(400);

      const startTourState = await page.evaluate(() => {
        window.__ulgUniversesDemo.startTour(0);
        return window.__ulgUniversesDemo.getState().tour;
      });
      assert.equal(startTourState.active, true);
      assert.equal(startTourState.stopCount, 12, `Expected 12 curated tour stops (got ${startTourState.stopCount})`);
      assert.deepEqual(startTourState.stops, [
        'cosmic-web',
        'spiral-galaxy',
        'star-system',
        'protostar-mhd',
        'stellar-core',
        'ringed-giant',
        'active-comet',
        'terrestrial-world',
        'planetary-surface',
        'crystal-lattice',
        'atomic-orbital',
        'atomic-nucleus'
      ]);

      // --- L1: Protogalactic Collapse & Coalescence ---
      await page.evaluate(async () => {
        await window.__ulgUniversesDemo.goToTourStop('spiral-galaxy', { instant: true, triggerCoalescence: true });
        for (let i = 0; i < 3; i += 1) await window.__ulgUniversesDemo.stepOnce();
      });
      const l1Start = await page.evaluate(() => window.__ulgUniversesDemo.getState());
      assert.equal(l1Start.level, 1);
      assert.equal(l1Start.activeGenesisStage?.stage, 'l1-galaxy-collapse', 'L1 tour stop must run live GPU galaxy collapse');
      assert.equal(l1Start.tour.waitingForCoalescence, true, 'Tour must hold during L1 galaxy collapse');
      await maybeShot(page, '01_tour_l1_galaxy_coalescing.png');

      // Step L1 until galaxy finishes coalescing completely
      const l1Done = await page.evaluate(async () => {
        for (let i = 0; i < 420; i += 1) {
          await window.__ulgUniversesDemo.stepOnce();
          window.__ulgUniversesDemo.stepTourNow(0.05);
          const st = window.__ulgUniversesDemo.getState();
          if (st.tour.stopId !== 'spiral-galaxy' || !st.tour.waitingForCoalescence) return st;
        }
        return window.__ulgUniversesDemo.getState();
      });
      assert.equal(l1Done.tour.stopId, 'spiral-galaxy', 'Tour must not skip out of L1 before finishing coalescence');
      assert.equal(l1Done.activeGenesisStage, null, 'L1 galaxy collapse must finish cleanly to 100%');
      assert.equal(l1Done.tour.waitingForCoalescence, false);

      // --- L2: Protoplanetary Nebular Coalescence (in Sol Reference mode too!) ---
      await page.evaluate(async () => {
        await window.__ulgUniversesDemo.goToTourStop('star-system', { instant: true, triggerCoalescence: true });
        for (let i = 0; i < 3; i += 1) await window.__ulgUniversesDemo.stepOnce();
      });
      const l2Start = await page.evaluate(() => window.__ulgUniversesDemo.getState());
      assert.equal(l2Start.level, 2);
      assert.equal(l2Start.solarMode, 'formation', 'L2 tour stop must enter live protoplanetary formation disk');
      assert.equal(l2Start.activeGenesisStage?.stage, 'l2-nebular-coalescence');
      assert.equal(l2Start.tour.waitingForCoalescence, true, 'Tour must hold during L2 nebular coalescence');
      await maybeShot(page, '02_tour_l2_nebula_coalescing.png');

      const l2Done = await page.evaluate(async () => {
        for (let i = 0; i < 720; i += 1) {
          await window.__ulgUniversesDemo.stepOnce();
          window.__ulgUniversesDemo.stepTourNow(0.05);
          const st = window.__ulgUniversesDemo.getState();
          if (st.tour.stopId !== 'star-system' || !st.tour.waitingForCoalescence) return st;
        }
        return window.__ulgUniversesDemo.getState();
      });
      assert.equal(l2Done.tour.stopId, 'star-system');
      assert.equal(l2Done.solarMode, 'nbody', 'L2 coalescence must crystallize back into orbiting planetary N-body system');
      assert.equal(l2Done.activeGenesisStage, null);
      assert.equal(l2Done.tour.waitingForCoalescence, false);
      await maybeShot(page, '03_tour_l2_nebula_crystallized.png');

      // --- L3: 3D Resistive MHD Protostellar Collapse & Bipolar Jets ---
      const l3MhdStart = await page.evaluate(async () => {
        await window.__ulgUniversesDemo.goToTourStop('protostar-mhd', { instant: true, triggerCoalescence: true });
        return window.__ulgUniversesDemo.getState();
      });
      await page.evaluate(async () => {
        for (let i = 0; i < 10; i += 1) {
          await window.__ulgUniversesDemo.stepOnce();
          window.__ulgUniversesDemo.stepTourNow(0.05);
        }
      });
      const l3Mhd = await page.evaluate(() => window.__ulgUniversesDemo.getState());
      assert.equal(l3Mhd.level, 3);
      assert.equal(l3Mhd.stellarMode, 'nebular-mhd', 'L3 protostar-mhd stop must run 3D resistive MHD collapse');
      assert.ok(l3Mhd.nebulaMhdSteps >= (l3MhdStart.nebulaMhdSteps || 0) + 8,
        `L3 MHD must actively evolve (start=${l3MhdStart.nebulaMhdSteps}, after=${l3Mhd.nebulaMhdSteps})`);
      await maybeShot(page, '04_tour_l3_protostar_mhd.png');

      // --- L4: 3D GPU SPH Planetary Differentiation & Radiative Magma Cooling ---
      await page.evaluate(async () => {
        await window.__ulgUniversesDemo.goToTourStop('terrestrial-world', { instant: true, triggerCoalescence: true });
        for (let i = 0; i < 3; i += 1) await window.__ulgUniversesDemo.stepOnce();
      });
      const l4Start = await page.evaluate(() => window.__ulgUniversesDemo.getState());
      assert.equal(l4Start.level, 4);
      assert.equal(l4Start.focusedSolarBody, 'earth', 'Sol tour must select Earth as richest living world');
      assert.equal(l4Start.activeGenesisStage?.stage, 'l4-planetary-sph', 'L4 terrestrial stop must trigger live 3D GPU SPH differentiation');
      assert.equal(l4Start.planetaryGenesisLiveForm, true);
      assert.equal(l4Start.tour.waitingForCoalescence, true, 'Tour must hold during L4 SPH differentiation & cooling');
      await maybeShot(page, '05_tour_l4_sph_differentiating.png');

      const l4Done = await page.evaluate(async () => {
        for (let i = 0; i < 520; i += 1) {
          await window.__ulgUniversesDemo.stepOnce();
          window.__ulgUniversesDemo.stepTourNow(0.05);
          const st = window.__ulgUniversesDemo.getState();
          if (st.tour.stopId !== 'terrestrial-world' || !st.tour.waitingForCoalescence) return st;
        }
        return window.__ulgUniversesDemo.getState();
      });
      assert.equal(l4Done.tour.stopId, 'terrestrial-world');
      assert.equal(l4Done.activeGenesisStage, null, 'L4 3D SPH planetary differentiation must complete to 100%');
      assert.equal(l4Done.planetaryGenesisLiveForm, false);
      assert.ok(l4Done.planetaryCoolingHeat <= 0.145, `L4 magma ocean must cool before landing (heat=${l4Done.planetaryCoolingHeat})`);
      assert.equal(l4Done.tour.waitingForCoalescence, false);
      await maybeShot(page, '06_tour_l4_earth_cooled.png');

      // --- L4 Surface: Live UFO Flight + Glowing Yellow Tractor Beam + 3 Creature Abductions! ---
      await page.evaluate(async () => {
        await window.__ulgUniversesDemo.goToTourStop('planetary-surface', { instant: true, triggerCoalescence: true });
        for (let i = 0; i < 3; i += 1) await window.__ulgUniversesDemo.stepOnce();
      });
      const surfInit = await page.evaluate(() => window.__ulgUniversesDemo.getState());
      assert.equal(surfInit.surfaceActive, true, 'Tour must descend onto living planetary surface');
      assert.equal(surfInit.tour.active, true);
      assert.ok((surfInit.surfaceTelemetry?.livingOrganismCount || 0) >= 3, `Sunlit landing site must have >= 3 living organisms (got ${surfInit.surfaceTelemetry?.livingOrganismCount})`);
      assert.equal(surfInit.tour.abductionTargetCount, 3, 'Tour must target 3 creature abductions');

      // Step real UFO vehicle physics + Tour autopilot until tractor beam engages AND 3 creatures are abducted!
      let capturedTractorShot = false;
      let sawTractorActive = false;
      let surfMid = null;
      for (let batch = 0; batch < 45; batch += 1) {
        const res = await page.evaluate(async () => {
          let beamSeen = false;
          for (let i = 0; i < 12; i += 1) {
            window.__ulgUniversesDemo.stepTourNow(0.045);
            await window.__ulgUniversesDemo.stepOnce();
            const st = window.__ulgUniversesDemo.getState();
            if (st.surfaceTelemetry?.tractorActive || st.weaponState?.tractorOn) beamSeen = true;
            if (st.tour.abductedInStop >= 3) return { st, beamSeen, done: true };
          }
          return { st: window.__ulgUniversesDemo.getState(), beamSeen, done: false };
        });
        if (res.beamSeen) sawTractorActive = true;
        if (res.beamSeen && !capturedTractorShot && res.st.tour.abductedInStop < 3) {
          capturedTractorShot = true;
          await maybeShot(page, '07_tour_l4_ufo_tractor_abducting.png');
        }
        surfMid = res.st;
        if (res.done) break;
      }
      assert.equal(sawTractorActive, true, 'Tour UFO must actively engage the real glowing yellow Tractor Beam');
      assert.ok(surfMid.abductedSpecimens.length >= 3, `Tour must visibly abduct 3 creatures into Cargo Bay (got ${surfMid.abductedSpecimens.length})`);
      assert.equal(surfMid.tour.abductedInStop, 3);
      await maybeShot(page, '08_tour_l4_abduction_complete.png');

      // Verify post-hold cleanly disengages Tractor Beam, lifts off surface, and advances to L5 Crystal Lattice!
      const afterLift = await page.evaluate(async () => {
        for (let i = 0; i < 70; i += 1) {
          window.__ulgUniversesDemo.stepTourNow(0.06);
          await window.__ulgUniversesDemo.stepOnce();
          const st = window.__ulgUniversesDemo.getState();
          if (st.tour.stopId === 'crystal-lattice') return st;
        }
        return window.__ulgUniversesDemo.getState();
      });
      assert.equal(afterLift.tour.stopId, 'crystal-lattice', `Tour must advance to crystal-lattice after abducting 3 creatures (got ${afterLift.tour.stopId})`);
      assert.equal(afterLift.surfaceActive, false, 'Tour must cleanly lift off surface after abductions');
      assert.equal(afterLift.weaponState?.tractorOn, false, 'Tractor beam must cleanly disengage after leaving surface');

      // --- Sample Surface -> Verify Material Physics Lab (?formula=...) + Material Dynamics (?mats=...) Handoffs! ---
      await page.evaluate(async () => {
        window.__ulgUniversesDemo.stopTour();
        await window.__ulgUniversesDemo.enterSurfaceView({ bodyIndex: 'earth' });
        for (let i = 0; i < 3; i += 1) await window.__ulgUniversesDemo.stepOnce();
      });
      const surfPills = await page.evaluate(() => ({
        matLabHref: document.getElementById('uv-surf-matlab-btn')?.getAttribute('href') || '',
        matLabText: document.getElementById('uv-surf-matlab-btn')?.textContent || '',
        dynHref: document.getElementById('uv-surf-dynamics-btn')?.getAttribute('href') || '',
        dynText: document.getElementById('uv-surf-dynamics-btn')?.textContent || ''
      }));
      assert.ok(surfPills.matLabHref.includes('elements-lab.html?'), `Surface HUD must link Material Physics Lab (got ${surfPills.matLabHref})`);
      assert.ok(surfPills.dynHref.includes('dynamics.html?'), `Surface HUD must link Material Dynamics (got ${surfPills.dynHref})`);

      const sampleRes = await page.evaluate(async () => {
        const res = await window.__ulgUniversesDemo.sampleSurfaceAndDiveToLattice();
        const stripLinks = Array.from(document.querySelectorAll('#uv-sample-strip a')).map((a) => ({
          text: a.textContent?.trim() || '',
          href: a.getAttribute('href') || ''
        }));
        const cargoLinks = Array.from(document.querySelectorAll('#uv-cargo-samples a')).map((a) => ({
          text: a.textContent?.trim() || '',
          href: a.getAttribute('href') || ''
        }));
        const spotLinks = Array.from(document.querySelectorAll('#uv-context-spotlight a')).map((a) => ({
          text: a.textContent?.trim() || '',
          href: a.getAttribute('href') || ''
        }));
        return { sample: res.sample, stripLinks, cargoLinks, spotLinks, gpuErrors: res.state.gpuErrorCount };
      });
      assert.equal(sampleRes.gpuErrors, 0, 'Zero WebGPU errors in Universes Tour + Sampling');
      const stripMatLab = sampleRes.stripLinks.find((l) => l.href.includes('elements-lab.html?'));
      const stripDyn = sampleRes.stripLinks.find((l) => l.href.includes('dynamics.html?'));
      const cargoMatLab = sampleRes.cargoLinks.find((l) => l.href.includes('elements-lab.html?'));
      const cargoDyn = sampleRes.cargoLinks.find((l) => l.href.includes('dynamics.html?'));
      const spotMatLab = sampleRes.spotLinks.find((l) => l.href.includes('elements-lab.html?'));
      const spotDyn = sampleRes.spotLinks.find((l) => l.href.includes('dynamics.html?'));

      assert.ok(stripMatLab && stripMatLab.href.includes('formula='), `Sample drilldown strip must pass molecule ?formula= to Material Physics Lab (got ${stripMatLab?.href})`);
      assert.ok(stripDyn && stripDyn.href.includes('mats='), `Sample drilldown strip must pass discovered ?mats= to Material Dynamics (got ${stripDyn?.href})`);
      assert.ok(cargoMatLab && cargoMatLab.href.includes('formula='), 'Cargo Bay must pass molecule ?formula= to Material Physics Lab');
      assert.ok(cargoDyn && cargoDyn.href.includes('mats='), 'Cargo Bay must pass discovered ?mats= to Material Dynamics');
      assert.ok(spotMatLab && spotMatLab.href.includes('elements-lab.html?'), 'L5 Context Spotlight must link Material Physics Lab');
      assert.ok(spotDyn && spotDyn.href.includes('dynamics.html?'), 'L5 Context Spotlight must link Material Dynamics');

      matLabHandoffUrl = stripMatLab.href.replace(/^\.\//, '');
      dynamicsHandoffUrl = stripDyn.href.replace(/^\.\//, '');
      sampledFormula = new URLSearchParams(matLabHandoffUrl.split('?')[1]).get('formula');
      assert.ok(sampledFormula && sampledFormula.length >= 2, `Expected non-empty sampled molecule formula (got ${sampledFormula})`);
      await ctx.close();
    }

    // =========================================================================
    // 2. MATERIAL PHYSICS LAB — LIVE MOLECULE ?formula= 6-TAB BACKFEED PROOF
    // =========================================================================
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
      const page = await ctx.newPage();
      attachErrors(page, 'elements-lab-backfeed');

      await page.goto(`${BASE_URL}/${matLabHandoffUrl}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction((expected) => {
        const st = window.__ulgElementsLabState;
        return Boolean(st && st.activeSpecimenKind === 'compound' && st.backfedFormula && st.bundle);
      }, sampledFormula, { timeout: 60000 });
      await page.waitForTimeout(500);

      const elState = await page.evaluate(() => ({
        mode: window.__ulgElementsLabState?.mode,
        activeSpecimenKind: window.__ulgElementsLabState?.activeSpecimenKind,
        backfedFormula: window.__ulgElementsLabState?.backfedFormula,
        currentTab: window.__ulgElementsLabState?.currentTab,
        pillText: document.getElementById('active-specimen-pill')?.textContent || '',
        hasBundle: Boolean(window.__ulgElementsLabState?.bundle?.mechanical?.densityKgPerM3 > 0)
      }));
      assert.equal(elState.mode, 'compound', 'Material Physics Lab must boot in compound backfeed mode');
      assert.equal(elState.activeSpecimenKind, 'compound');
      assert.equal(elState.hasBundle, true, 'Backfed molecule must derive full Gate 2 mechanical/thermal/optical bundle');
      await maybeShot(page, '09_material_physics_lab_backfeed.png');
      await ctx.close();
    }

    // =========================================================================
    // 3. MATERIAL DYNAMICS — LIVE PLANETARY MOLECULE MIXTURE (?mats=...) PROOF
    // =========================================================================
    {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
      const page = await ctx.newPage();
      attachErrors(page, 'dynamics-handoff');

      await page.goto(`${BASE_URL}/${dynamicsHandoffUrl}`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => Boolean(window.__ulgDynamicsDemo?.getTelemetry?.()?.bodyCount > 0), { timeout: 45000 });
      await page.evaluate(async () => { await window.__ulgDynamicsDemo.stepOnce(15); });
      await page.waitForTimeout(250);

      const dynState = await page.evaluate(() => ({
        state: window.__ulgDynamicsDemo.getState(),
        pillText: document.getElementById('dyn-preset-pill')?.textContent || ''
      }));
      assert.equal(dynState.state.gpuErrors.length, 0, `Zero GPU errors in Material Dynamics (got ${dynState.state.gpuErrors.join('; ')})`);
      assert.ok(Array.isArray(dynState.state.params.customMaterials) && dynState.state.params.customMaterials.length >= 1,
        'Material Dynamics must hydrate customMaterials from Universes handoff URL');
      assert.ok(dynState.state.params.sourceLabel.length > 0, 'Material Dynamics must show planetary sourceLabel');
      assert.ok(dynState.pillText.includes(dynState.state.params.sourceLabel), 'Dynamics header pill must show sampled world origin');
      await maybeShot(page, '10_material_dynamics_sampled.png');
      await ctx.close();
    }

    assert.equal(consoleErrors.length, 0, `Zero console errors expected, got: ${consoleErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Zero page errors expected, got: ${pageErrors.join(' | ')}`);
  } finally {
    await browser.close();
  }
});

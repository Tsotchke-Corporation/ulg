import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

// Native Headless Vulkan WebGPU + Playwright End-to-End Proof for Workshop Preset 18:
//   `deuterium-xray-fusion` (Cryogenic Gate-1 H@H-2 Deuterium Sphere X-Ray ICF Implosion)
//
// Verifies strictly on live Vulkan GPU hardware:
//   1. Full 3D X-ray Stefan-Boltzmann ablation -> spherical rocket implosion -> Gbar core pressure
//      -> keV shock heating -> certified Eshkol Chebyshev Bosch-Hale D-D + secondary D-T/D-3He
//      ignition with live GPU receipts -> post-ignition thermonuclear expansion (0 NaNs, 0 GPU errors).
//   2. Strip-All-Labels invariance on GPU (identical physics with every name/ID/preset stripped).
//   3. Off-origin 3D translation invariance (+12 mm, +8 mm, -9 mm) on GPU (zero origin anchors).
//   4. Causality A/B Control 1: Cold 300 K hohlraum -> zero ablation, zero implosion, 0 W fusion.
//   5. Causality A/B Control 2: Swap H@H-2 -> H@H-1 protium under full 3.5 MK X-rays -> real
//      rad-hydro implosion & keV heating, strictly 0 W Bosch-Hale fusion.
//   6. Causality A/B Control 3: Asymmetric X-ray drive (remove +X converter) -> net +X rocket recoil.
//   7. Live `workshop.html?preset=deuterium-xray-fusion` UI, HUD, EM Sensor X-Ray mode & 5 sequential screenshots.

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';
const SHOT_DIR = process.env.ULG_WORKSHOP_SHOT_DIR || '';

test('ULG Workshop Deuterium Sphere X-Ray Fusion (ICF): live Vulkan physics, Eshkol receipts, causality A/B, invariance & visual E2E proof', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan deuterium X-ray fusion proof',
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
      console.error('[ws-icf-pageerror]', s);
    });
    page.on('console', (m) => {
      if (m.type() === 'error') {
        const s = m.text().slice(0, 400);
        consoleErrors.push(s);
        console.error('[ws-icf-console-error]', s);
      }
    });

    await page.goto(`${BASE_URL}workshop.html?empty=1`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });

    // ---- PART 1: Direct Headless Vulkan Physics, Invariance & Causality A/B Suite ----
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
      const icfPreset = presets.find((p) => p.id === 'deuterium-xray-fusion');
      if (!icfPreset) return { status: 'missing-preset' };

      async function runIcfScenario(asm, nSteps = 90, dtS = 1.5e-10) {
        const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm);
        const trace = [];
        let tel = null;
        try {
          for (let i = 0; i < nSteps; i += 1) {
            const doRead = (i === 0) || (i === nSteps - 1) || ((i + 1) % 3 === 0);
            tel = await sess.step(dtS, { readTelemetry: doRead });
            if (doRead && tel?.icfHydro) {
              const h = tel.icfHydro;
              trace.push({
                step: i + 1,
                tNs: tel.simTimeS * 1e9,
                r50Mm: h.r50M * 1e3,
                compX: h.compressionRatio,
                coreTempK: h.coreTempK,
                peakTempK: h.peakTempK,
                peakPressPa: h.peakPressurePa,
                fusionW: h.fusionPowerW,
                stage: h.stage?.id
              });
            }
          }
          const h = tel?.icfHydro || {};
          return {
            activeIcf: Boolean(sess.compiled.activePhysics.icfRadiationHydro),
            simTimeNs: (tel?.simTimeS || 0) * 1e9,
            initialRadiusMm: (h.initialRadiusM || 0) * 1e3,
            minR50Mm: (h.minR50M || 0) * 1e3,
            endR50Mm: (h.r50M || 0) * 1e3,
            endR90Mm: (h.r90M || 0) * 1e3,
            peakCompressionRatio: h.peakCompressionRatio || 0,
            peakCoreTempK: h.peakCoreTempK || 0,
            endCoreTempK: h.coreTempK || 0,
            peakTempK: h.maxTempK || h.peakTempK || 0,
            peakPressurePa: h.maxPressurePa || h.peakPressurePa || 0,
            peakPressureGbar: (h.maxPressurePa || h.peakPressurePa || 0) * 1e-14,
            xrayDriveFluxWM2: h.xrayDriveFluxWM2 || 0,
            peakFusionPowerW: h.peakFusionPowerW || 0,
            totalFusionEnergyJ: h.totalFusionEnergyJ || 0,
            totalNeutronYield: h.totalNeutronYield || 0,
            deuteriumBurnFrac: h.deuteriumBurnFrac || 0,
            meanFD: h.meanFD ?? 0,
            meanFT: h.meanFT ?? 0,
            meanFHe3: h.meanFHe3 ?? 0,
            ignited: Boolean(h.ignited),
            nanCount: h.nanCount || 0,
            stageId: h.stage?.id || 'none',
            stageLabel: h.stageLabel || '',
            comDeltaMm: [
              ((h.liveComSiM?.[0] ?? 0) - (h.originM?.[0] ?? 0)) * 1e3,
              ((h.liveComSiM?.[1] ?? 0) - (h.originM?.[1] ?? 0)) * 1e3,
              ((h.liveComSiM?.[2] ?? 0) - (h.originM?.[2] ?? 0)) * 1e3
            ],
            eshkolHits: h.eshkolReceipt?.hits || 0,
            eshkolFallbackDebt: h.eshkolReceipt?.fallbackDebtCount || 0,
            eshkolNonFinite: h.eshkolReceipt?.nonFiniteInput || 0,
            traceSample: trace.filter((_, idx) => idx % 5 === 0 || idx === trace.length - 1)
          };
        } finally {
          sess.dispose();
        }
      }

      // 1. Primary Preset 18: 22 MK P2-balanced Au/W X-ray hohlraum + H@H-2 cryogenic Deuterium sphere
      const primary = await runIcfScenario(icfPreset, 96, 1.0e-10);

      // 2. Strip-All-Labels GPU proof
      const stripped = await runIcfScenario(stripAllCosmeticLabels(icfPreset), 96, 1.0e-10);

      // 3. Off-Origin 3D Translation Invariance (+12 mm, +8 mm, -9 mm)
      const shift = [0.012, 0.008, -0.009];
      const shiftedAsm = normalizeWorkshopAssembly({
        ...icfPreset,
        parts: icfPreset.parts.map((p) => ({
          ...p,
          pos: [p.pos[0] + shift[0], p.pos[1] + shift[1], p.pos[2] + shift[2]]
        }))
      });
      const translated = await runIcfScenario(shiftedAsm, 96, 1.0e-10);

      // 4. Causality Control A: Cold 300 K Hohlraum Emitters (zero X-ray drive!)
      const coldAsm = normalizeWorkshopAssembly({
        ...icfPreset,
        parts: icfPreset.parts.map((p, idx) => (idx === 0 ? p : { ...p, tempK: 300 }))
      });
      const coldControl = await runIcfScenario(coldAsm, 60, 1.0e-10);

      // 5. Causality Control B: Swap Gate 1 isotope H@H-2 -> H@H-1 Protium (full 22 MK X-ray drive!)
      const protiumAsm = normalizeWorkshopAssembly({
        ...icfPreset,
        parts: icfPreset.parts.map((p, idx) => (idx === 0 ? { ...p, isotope: 'H-1' } : p))
      });
      const protiumControl = await runIcfScenario(protiumAsm, 96, 1.0e-10);

      // 6. Causality Control C: Asymmetric X-Ray Drive (remove +X emitter -> capsule recoils +X!)
      const asymAsm = normalizeWorkshopAssembly({
        ...icfPreset,
        parts: icfPreset.parts.filter((p) => p.id !== 'xray-emitter-px')
      });
      const asymControl = await runIcfScenario(asymAsm, 48, 1.0e-10);

      return {
        status: 'ok',
        gpuErrors,
        primary,
        stripped,
        translated,
        coldControl,
        protiumControl,
        asymControl
      };
    });

    console.log('[workshop-icf-vulkan-proof]', JSON.stringify(gpuProof, null, 2));
    assert.equal(gpuProof.status, 'ok', `Vulkan ICF suite failed to boot: ${gpuProof.status}`);
    assert.equal(gpuProof.gpuErrors.length, 0, `GPU validation errors: ${gpuProof.gpuErrors.join('; ')}`);

    const { primary, stripped, translated, coldControl, protiumControl, asymControl } = gpuProof;

    // 1. Primary ICF Physics Assertions
    assert.equal(primary.activeIcf, true);
    assert.equal(primary.nanCount, 0, 'Primary ICF must have 0 NaNs');
    assert.ok(primary.xrayDriveFluxWM2 > 1e17, `Expected intense soft X-ray flux > 1e17 W/m^2, got ${primary.xrayDriveFluxWM2}`);
    assert.ok(
      primary.minR50Mm < coldControl.minR50Mm * 0.86,
      `Deuterium sphere must physically implode well below cold baseline (minR50=${primary.minR50Mm} mm vs cold=${coldControl.minR50Mm} mm)`
    );
    assert.ok(primary.peakCompressionRatio > 30, `Expected massive compression > 30x, got ${primary.peakCompressionRatio}x`);
    assert.ok(primary.peakPressurePa > 1e14, `Expected Gbar-class stagnation pressure > 1e14 Pa (1 Gbar), got ${primary.peakPressurePa} Pa`);
    assert.ok(primary.peakCoreTempK > 1.2e7, `Expected keV thermonuclear hotspot T > 12 MK, got ${primary.peakCoreTempK} K`);
    assert.ok(primary.peakTempK > 8.0e7, `Expected multi-keV ignited core peak T > 80 MK, got ${primary.peakTempK} K`);
    assert.ok(primary.peakFusionPowerW > 1e10, `Expected Bosch-Hale D-D fusion power > 10 GW, got ${primary.peakFusionPowerW} W`);
    assert.ok(primary.totalFusionEnergyJ > 10, `Expected macroscopic fusion yield > 10 J, got ${primary.totalFusionEnergyJ} J`);
    assert.ok(primary.totalNeutronYield > 1e12, `Expected > 1e12 fusion neutrons, got ${primary.totalNeutronYield}`);
    assert.ok(primary.eshkolHits > 1000, `Expected certified GPU Eshkol Bosch-Hale receipt hits > 1000, got ${primary.eshkolHits}`);
    assert.equal(primary.eshkolNonFinite, 0, 'Eshkol receipt must report 0 non-finite inputs');
    assert.ok(primary.meanFT > 0 && primary.meanFHe3 > 0, 'D-D burn must physically breed secondary T and 3He on GPU');
    assert.ok(
      primary.endCoreTempK > protiumControl.endCoreTempK * 1.25,
      `Charged-particle fusion self-heating must elevate D-2 post-stagnation core T above non-fusing H-1 (${primary.endCoreTempK} K vs ${protiumControl.endCoreTempK} K)`
    );
    assert.ok(
      primary.endR50Mm > primary.minR50Mm * 1.18 && primary.endR90Mm > primary.initialRadiusMm * 1.15,
      `Post-ignition rebound & blast must expand outward (minR50=${primary.minR50Mm}, endR50=${primary.endR50Mm}, endR90=${primary.endR90Mm} mm)`
    );

    // 2. Strip-All-Labels GPU Invariance
    assert.equal(stripped.nanCount, 0);
    const relDiff = (a, b) => Math.abs(a - b) / Math.max(1e-12, Math.abs(a), Math.abs(b));
    assert.ok(relDiff(primary.peakCompressionRatio, stripped.peakCompressionRatio) < 0.01, `Strip-All-Labels compression diverged: ${primary.peakCompressionRatio} vs ${stripped.peakCompressionRatio}`);
    assert.ok(relDiff(primary.peakCoreTempK, stripped.peakCoreTempK) < 0.01, `Strip-All-Labels coreT diverged: ${primary.peakCoreTempK} vs ${stripped.peakCoreTempK}`);
    assert.ok(relDiff(primary.totalFusionEnergyJ, stripped.totalFusionEnergyJ) < 0.01, `Strip-All-Labels fusion yield diverged: ${primary.totalFusionEnergyJ} vs ${stripped.totalFusionEnergyJ}`);

    // 3. Off-Origin 3D Translation Invariance
    assert.equal(translated.nanCount, 0);
    assert.ok(relDiff(primary.peakCompressionRatio, translated.peakCompressionRatio) < 0.01, `Off-origin compression diverged: ${primary.peakCompressionRatio} vs ${translated.peakCompressionRatio}`);
    assert.ok(relDiff(primary.peakCoreTempK, translated.peakCoreTempK) < 0.01, `Off-origin coreT diverged: ${primary.peakCoreTempK} vs ${translated.peakCoreTempK}`);
    assert.ok(relDiff(primary.totalFusionEnergyJ, translated.totalFusionEnergyJ) < 0.01, `Off-origin fusion yield diverged: ${primary.totalFusionEnergyJ} vs ${translated.totalFusionEnergyJ}`);

    // 4. Causality Control A: Cold 300 K Hohlraum -> Zero Ablation, Zero Implosion, 0 W Fusion
    assert.equal(coldControl.nanCount, 0);
    assert.ok(coldControl.peakCompressionRatio < 2.0, `Cold 300 K control must NOT implode (got ${coldControl.peakCompressionRatio}x)`);
    assert.ok(Math.abs(coldControl.endR50Mm - coldControl.minR50Mm) < 0.01, `Cold 300 K control radius must stay static (min=${coldControl.minR50Mm}, end=${coldControl.endR50Mm})`);
    assert.ok(coldControl.peakCoreTempK < 50, `Cold 300 K control must remain cryogenic (got ${coldControl.peakCoreTempK} K)`);
    assert.equal(coldControl.peakFusionPowerW, 0, 'Cold 300 K control must produce strictly 0 W fusion');
    assert.equal(coldControl.totalFusionEnergyJ, 0, 'Cold 300 K control must produce strictly 0 J fusion');

    // 5. Causality Control B: Non-Fusing Protium (H@H-1) -> Still Implodes under X-Rays, Strictly 0 W Fusion!
    assert.equal(protiumControl.nanCount, 0);
    assert.ok(protiumControl.peakCompressionRatio > 15, `Protium H-1 sphere must still ablate/implode under 22 MK X-rays (got ${protiumControl.peakCompressionRatio}x)`);
    assert.ok(protiumControl.peakTempK > 4e7, `Protium H-1 sphere must still shock-heat to >40 MK (got ${protiumControl.peakTempK} K)`);
    assert.equal(protiumControl.peakFusionPowerW, 0, 'Non-fusing H-1 protium must produce strictly 0 W Bosch-Hale fusion');
    assert.equal(protiumControl.totalFusionEnergyJ, 0, 'Non-fusing H-1 protium must produce strictly 0 J fusion');
    assert.equal(protiumControl.totalNeutronYield, 0, 'Non-fusing H-1 protium must emit strictly 0 fusion neutrons');

    // 6. Causality Control C: Asymmetric X-Ray Drive -> Pure Directional +X Rocket Recoil!
    assert.equal(asymControl.nanCount, 0);
    const asymPerpMm = Math.max(Math.abs(asymControl.comDeltaMm[1]), Math.abs(asymControl.comDeltaMm[2]));
    assert.ok(
      asymControl.comDeltaMm[0] > 0.06 && asymControl.comDeltaMm[0] > asymPerpMm * 10.0,
      `Removing +X X-ray converter must produce clean directional +X rocket recoil (dx=${asymControl.comDeltaMm[0].toFixed(4)} mm vs perp=${asymPerpMm.toFixed(4)} mm)`
    );

    // ---- PART 2: Live Workshop UI, EM Sensor X-Ray Mode & Sequential Visual Verification ----
    if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
    const canvasPngs = {};
    const saveCanvasPng = async (name) => {
      const png = await page.evaluate(() => window.__ulgWorkshop.capturePng?.() || '');
      assert.ok(png.startsWith('data:image/png;base64,') && png.length > 4000, `${name} must render a non-empty WebGPU frame (got len=${png.length})`);
      canvasPngs[name] = png;
      if (SHOT_DIR) {
        fs.writeFileSync(path.join(SHOT_DIR, name), Buffer.from(png.slice('data:image/png;base64,'.length), 'base64'));
      }
      return png;
    };

    await page.goto(`${BASE_URL}workshop.html?preset=deuterium-xray-fusion`, { waitUntil: 'load', timeout: 60_000 });
    await page.waitForFunction(() => Boolean(window.__ulgWorkshop), { timeout: 30_000 });
    await page.waitForTimeout(700);

    const buildHud = await page.evaluate(() => ({
      presetId: window.__ulgWorkshop.getAssembly().id,
      laws: document.getElementById('hud-physics')?.textContent || '',
      bodies: document.getElementById('hud-bodies')?.textContent || '',
      simDt: window.__ulgWorkshop.getSimDt(),
      dtLabel: document.getElementById('val-sim-dt')?.textContent || ''
    }));
    assert.equal(buildHud.presetId, 'deuterium-xray-fusion');
    assert.match(buildHud.laws, /X-RAY RAD/);
    assert.match(buildHud.laws, /BOSCH-HALE D-D/);
    assert.ok(buildHud.simDt > 1e-11 && buildHud.simDt < 1e-8);
    await saveCanvasPng('01-build-cad-canvas.png');
    if (SHOT_DIR) {
      await page.screenshot({ path: path.join(SHOT_DIR, '01-build-cad.png') });
    }

    // Start simulation and step deterministically through X-ray ablation -> peak ignition -> expansion!
    await page.evaluate(async () => {
      await window.__ulgWorkshop.stepOnce(1, 1.0e-10);
    });
    await page.waitForTimeout(200);

    // Early ablation frame (~1.2 ns)
    await page.evaluate(async () => {
      await window.__ulgWorkshop.stepOnce(11, 1.0e-10);
    });
    await page.waitForTimeout(200);
    await saveCanvasPng('02-xray-ablation-canvas.png');
    if (SHOT_DIR) {
      await page.screenshot({ path: path.join(SHOT_DIR, '02-xray-ablation.png') });
    }

    // Step to peak compression / bang time (~3.0-3.5 ns)
    const bangCheck = await page.evaluate(async () => {
      let peakFus = 0;
      let peakComp = 0;
      let peakStep = 0;
      for (let k = 0; k < 28; k += 1) {
        const t = await window.__ulgWorkshop.stepOnce(1, 1.0e-10);
        const h = t?.icfHydro;
        if (h && (h.compressionRatio > peakComp || h.fusionPowerW > peakFus)) {
          peakFus = Math.max(peakFus, h.fusionPowerW || 0);
          peakComp = Math.max(peakComp, h.compressionRatio || 0);
          peakStep = k + 1;
        }
        if (h && h.compressionRatio > 30) break;
      }
      const tel = window.__ulgWorkshop.getTelemetry();
      return {
        peakFus,
        peakComp,
        peakStep,
        hudFps: document.getElementById('hud-fps')?.textContent || '',
        telNuc: document.getElementById('tel-nuc')?.textContent || '',
        telTemp: document.getElementById('tel-temp')?.textContent || '',
        telFvm: document.getElementById('tel-fvm')?.textContent || '',
        simTimeNs: (tel?.simTimeS || 0) * 1e9
      };
    });
    await page.waitForTimeout(200);
    await saveCanvasPng('03-peak-implosion-ignition-canvas.png');
    if (SHOT_DIR) {
      await page.screenshot({ path: path.join(SHOT_DIR, '03-peak-implosion-ignition.png') });
    }

    // Switch Full-Spectrum EM Sensor to X-Ray band at peak compression / ignition to verify X-Ray visualization!
    const emXrayState = await page.evaluate(() => window.__ulgWorkshop.setEmSensorPreset('xray'));
    assert.equal(emXrayState.active, true, 'X-Ray EM Sensor preset must activate');
    await page.waitForTimeout(250);
    await saveCanvasPng('05-xray-sensor-mode-canvas.png');
    if (SHOT_DIR) {
      await page.screenshot({ path: path.join(SHOT_DIR, '05-xray-sensor-mode.png') });
    }

    // Return to Human Visible mode (`vis`) and step further into post-ignition thermonuclear fireball expansion (~8 ns)
    const emVisState = await page.evaluate(async () => {
      const st = window.__ulgWorkshop.setEmSensorPreset('vis');
      await window.__ulgWorkshop.stepOnce(45, 1.0e-10);
      return st;
    });
    assert.equal(emVisState.active, false, 'Human Visible EM Sensor preset (`vis`) must restore visible rendering');
    await page.waitForTimeout(200);
    await saveCanvasPng('04-post-ignition-expansion-canvas.png');
    if (SHOT_DIR) {
      await page.screenshot({ path: path.join(SHOT_DIR, '04-post-ignition-expansion.png') });
    }

    // Verify visually distinct 3D WebGPU frames across every stage & EM band
    assert.notEqual(canvasPngs['01-build-cad-canvas.png'], canvasPngs['02-xray-ablation-canvas.png'], 'X-ray ablation frame must visually differ from Build CAD');
    assert.notEqual(canvasPngs['02-xray-ablation-canvas.png'], canvasPngs['03-peak-implosion-ignition-canvas.png'], 'Peak ignition frame must visually differ from early ablation');
    assert.notEqual(canvasPngs['03-peak-implosion-ignition-canvas.png'], canvasPngs['04-post-ignition-expansion-canvas.png'], 'Post-ignition blast expansion frame must visually differ from peak ignition');
    assert.notEqual(canvasPngs['03-peak-implosion-ignition-canvas.png'], canvasPngs['05-xray-sensor-mode-canvas.png'], 'X-Ray EM Sensor mode must visually differ from Human Visible mode');

    console.log('[workshop-icf-ui-proof]', JSON.stringify({ buildHud, bangCheck }));
    assert.match(bangCheck.hudFps, /ns/, `HUD clock must display nanosecond SI time, got '${bangCheck.hudFps}'`);
    assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join('; ')}`);
    assert.equal(consoleErrors.length, 0, `Unexpected console errors: ${consoleErrors.join('; ')}`);
  } finally {
    await browser.close();
  }
});

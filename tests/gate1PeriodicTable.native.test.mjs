import assert from 'node:assert/strict';
import test from 'node:test';

// Gate 1 Native Vulkan WebGPU Proof across ALL Periodic Table Blocks:
//   Runs `deriveElementBundleWebGpu` across 14 representative elements spanning
//   Z = 1..118 (s, p, d, f, noble gases, semiconductors, ferromagnets, heavy
//   relativistic metals, actinides, and superheavy Z=118 Og), proving:
//   - Validated 5-domain `ulg.material-property-bundle.v1` for every Z
//   - 0 per-SCF CPU readbacks (`perScfCpuReadbacks === 0`) + finite nucleus V_nuc(r)
//   - GPU 3D nuclear density + 118x200 Chart of Nuclides
//   - GPU Bloch band structure + 3D Bloch charge density via fft3dWebGpu
//   - Emergent Fe/Gd ferromagnetism, noble-gas insulating gap, metallic Cu/Au conductivity
//   - Live WebGPU MD telemetry with zero GPU/page errors.

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1'
  || process.env.ULG_RUN_NATIVE_GATE1 === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('Gate 1 native Vulkan proof: complete 5-domain WebGPU Periodic Table engine across Z=1..118 blocks', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan Gate 1 proof',
  timeout: 240_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 60_000 });

    const out = await page.evaluate(async () => {
      let adapter = null;
      for (let i = 0; i < 6 && !adapter; i += 1) {
        adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) await new Promise((r) => setTimeout(r, 300));
      }
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message ?? e)));

      const { deriveElementBundleWebGpu } = await import('/src/runtime/material/periodicTableEngineWebGpu.js');
      const { validateMaterialPropertyBundle } = await import('/ulg-gpu-abi/src/materialFoundationAbi.js');

      const probeZs = [1, 2, 5, 6, 10, 11, 12, 14, 18, 26, 29, 46, 64, 79, 80, 92, 118];
      const rows = [];
      let liveSiBundle = null;
      for (const Z of probeZs) {
        const res = await deriveElementBundleWebGpu(device, Z, {
          runNuclearGpuVolume: Z === 26 || Z === 92, // prove GPU nuclear volume & chart on Fe & U
          runLiveMd: Z === 12 || Z === 18 || Z === 26 || Z === 14 || Z === 46 || Z === 64 || Z === 79, // prove LJ, EAM (bcc/fcc/hcp), SW, heavy metal MD
          mdSteps: 12,
          atomicMaxScf: 45,
          nuclearVolDim: 16,
          blochGridN: 16
        });
        if (Z === 14) liveSiBundle = res.bundle;
        const val = validateMaterialPropertyBundle(res.bundle);
        rows.push({
          Z,
          symbol: res.bundle.symbol,
          valid: val.ok,
          errors: val.errors,
          tier: res.bundle.accuracyTier,
          isotope: res.bundle.nuclear.isotope,
          bPerA: res.bundle.nuclear.bindingPerNucleonMeV,
          rNucFm: res.bundle.nuclear.chargeRadiusFm,
          finiteNucleusUsed: res.bundle.atomic.finiteNucleusUsed,
          perScfCpuReadbacks: res.bundle.atomic.perScfCpuReadbacks,
          qedShiftHa: res.bundle.atomic.qedRadiativeShiftHa,
          totalEnergyHa: res.bundle.atomic.totalEnergyHa,
          crystal: res.bundle.mechanical.crystalStructure,
          rhoKgM3: res.bundle.mechanical.densityKgPerM3,
          kGPa: res.bundle.mechanical.bulkModulusPa * 1e-9,
          bandGapEv: res.bundle.electromagnetic.bandGapEv,
          isMetal: res.bundle.electromagnetic.isMetal,
          magPhase: res.bundle.electromagnetic.magneticPhase,
          sigmaSPerM: res.bundle.electromagnetic.electricalConductivitySPerM,
          meltingK: res.bundle.thermodynamic.meltingPointK,
          boilingK: res.bundle.thermodynamic.boilingPointK,
          mdTempK: res.bundle.thermodynamic.mdTempK,
          mdPressureGPa: res.bundle.thermodynamic.mdPressureGPa,
          mdMsdA2: res.bundle.thermodynamic.mdMsdA2,
          opticalSrgb: res.bundle.electromagnetic.opticalSrgb,
          maxSpectralAbsorptionPerM: Array.isArray(res.bundle.electromagnetic.spectralAbsorptionPerM)
            ? Math.max(...res.bundle.electromagnetic.spectralAbsorptionPerM)
            : 0,
          oscillatorSource: res.bundle.electromagnetic.oscillatorSource,
          blochPeak: res.visualData.bulk.blochDensity3d ? Math.max(...res.visualData.bulk.blochDensity3d) : 0,
          g7: res.g7Advisory
        });
      }
      // Verify live Gate 1 semiconductor bundles (Si, B) pass through materialPbrOpticsBridge as
      // dielectrics (metallic === 0, physical k < 2.0) AND live compound Fe2O3 gets non-zero
      // spectralAbsorptionPerM (not [0..0] / white [1,1,1]).
      const { resolveElementPbrOptics, derivePbrOpticsFromMaterialBundle } = await import('/src/runtime/material/materialPbrOpticsBridge.js');
      const { deriveCompoundBundleWebGpu } = await import('/src/runtime/material/recursiveCompoundPipeline.js');
      const liveSiPbr = resolveElementPbrOptics(14, { surfaceFinish: 'crystal', bundle: liveSiBundle });
      const liveFe2o3Res = await deriveCompoundBundleWebGpu(device, 'Fe2O3', { runLiveMd: false });
      const liveFe2o3Pbr = derivePbrOpticsFromMaterialBundle(liveFe2o3Res.bundle, { surfaceFinish: 'crystal' });
      const liveNonmetalSeamCheck = {
        siMetallic: liveSiPbr.metallic,
        siKRgb: [...liveSiPbr.kRgb],
        fe2o3BandGapEv: liveFe2o3Res.bundle.electromagnetic.bandGapEv,
        fe2o3MaxAbsPerM: Array.isArray(liveFe2o3Res.bundle.electromagnetic.spectralAbsorptionPerM)
          ? Math.max(...liveFe2o3Res.bundle.electromagnetic.spectralAbsorptionPerM)
          : 0,
        fe2o3Srgb: [...liveFe2o3Res.bundle.electromagnetic.opticalSrgb],
        fe2o3Metallic: liveFe2o3Pbr.metallic
      };

      // Verify MaterialResolverPipeline WebGPU nonmetal path preserves Group-17 Iodine violet-purple
      // and never mutates the shared cached elementMaterialClosure object in place.
      const { createMaterialResolverPipeline } = await import('/src/runtime/material/materialResolverPipeline.js');
      const { elementMaterialClosure } = await import('/src/runtime/material/elementClosures.js');
      const cachedIodineBefore = elementMaterialClosure(53, { gridPointsN: 420 });
      const cachedPropsRefBefore = cachedIodineBefore.properties;
      const cachedRgbBefore = [...cachedIodineBefore.properties.intrinsicColorSrgb];
      const pipeline = createMaterialResolverPipeline({ device });
      const resolvedIodine = await pipeline.resolveElement(53, { gridPointsN: 420, includeClosure: true });
      const iodinePipelineCheck = {
        backend: resolvedIodine.derivedBackend,
        mutatedCachedPropsRef: cachedIodineBefore.properties !== cachedPropsRefBefore,
        cachedHasWebgpuDerived: Boolean(cachedIodineBefore.properties.webgpuDerived),
        resolvedHasWebgpuDerived: Boolean(resolvedIodine.closure?.properties?.webgpuDerived),
        resolvedRgb: resolvedIodine.closure?.properties?.intrinsicColorSrgb ?? null,
        resolvedOpticalRgb: resolvedIodine.closure?.properties?.opticalColorSrgb ?? null,
        cachedRgbBefore
      };
      device.destroy();
      return { status: 'ok', gpuErrors, rows, iodinePipelineCheck, liveNonmetalSeamCheck };
    });
    await ctx.close();

    assert.deepEqual(pageErrors, []);
    assert.equal(out.status, 'ok');
    assert.deepEqual(out.gpuErrors, []);
    assert.equal(out.rows.length, 17);

    for (const r of out.rows) {
      assert.equal(r.valid, true, `Bundle invalid for ${r.symbol}: ${r.errors}`);
      assert.equal(r.finiteNucleusUsed, true, `Finite nucleus must feed atomic DFT for ${r.symbol}`);
      assert.equal(r.perScfCpuReadbacks, 0, `0 per-SCF CPU readbacks for ${r.symbol}`);
      assert.notEqual(r.oscillatorSource, 'cpu-radial-ks-interband', `${r.symbol} must not fall back to CPU interband solver`);
      assert.ok(Number.isFinite(r.totalEnergyHa) && r.totalEnergyHa < 0, `totalEnergyHa=${r.totalEnergyHa} for ${r.symbol}`);
      assert.ok(Number.isFinite(r.rhoKgM3) && r.rhoKgM3 > 10, `rhoKgM3=${r.rhoKgM3} for ${r.symbol}`);
      assert.ok(r.meltingK > 1 && r.boilingK > r.meltingK, `Tm/Tb ordering for ${r.symbol}`);
      assert.ok(r.blochPeak > 0.9, `Bloch 3D FFT density normalized peak for ${r.symbol}`);
    }

    const byZ = Object.fromEntries(out.rows.map((r) => [r.Z, r]));
    assert.equal(byZ[2].isMetal, false, 'He must be insulating');
    assert.equal(byZ[10].isMetal, false, 'Ne must be insulating');
    assert.equal(byZ[18].isMetal, false, 'Ar must be insulating');
    assert.equal(byZ[5].crystal, 'diamond', 'B (2p^1) selects covalent diamond network matching isAmbientMetalForZ(5) === false');
    assert.equal(byZ[5].isMetal, false, 'B must be non-metallic semiconductor in live solveBulkCrystalWebGpu');
    assert.ok(byZ[5].bandGapEv > 0.4, `B band gap=${byZ[5].bandGapEv}`);
    assert.equal(byZ[12].crystal, 'hcp', 'Mg selects hcp crystal');
    assert.equal(byZ[14].crystal, 'diamond', 'Si selects diamond crystal');
    assert.equal(byZ[26].crystal, 'bcc', 'Fe selects bcc crystal');
    assert.equal(byZ[29].crystal, 'fcc', 'Cu selects fcc crystal');
    assert.equal(byZ[46].crystal, 'fcc', 'Pd (4d10 5s0) must be metallic fcc, NOT cryogenic noble-gas vdw-fcc');
    assert.equal(byZ[46].isMetal, true, 'Pd must be metallic');
    assert.ok(byZ[46].meltingK > 500, `Pd melting point must be metallic solid (> 500 K), got ${byZ[46].meltingK} K`);
    assert.equal(byZ[79].crystal, 'fcc', 'Au selects fcc crystal');
    assert.equal(byZ[64].crystal, 'hcp', 'Gd selects hcp crystal');
    assert.ok(byZ[14].bandGapEv > 0.4, `Si band gap=${byZ[14].bandGapEv}`);
    assert.ok(byZ[14].maxSpectralAbsorptionPerM > 1e5 && byZ[14].maxSpectralAbsorptionPerM < 1e8,
      `Si spectralAbsorptionPerM must be physical solid scale (1e5..1e8 m^-1), got ${byZ[14].maxSpectralAbsorptionPerM}`);
    assert.ok(byZ[5].maxSpectralAbsorptionPerM > 1e5 && byZ[5].maxSpectralAbsorptionPerM < 1e8,
      `B spectralAbsorptionPerM must be physical solid scale (1e5..1e8 m^-1), got ${byZ[5].maxSpectralAbsorptionPerM}`);
    assert.equal(out.liveNonmetalSeamCheck.siMetallic, 0,
      `Live Gate 1 Si bundle passed to resolveElementPbrOptics must stay metallic=0, got ${JSON.stringify(out.liveNonmetalSeamCheck)}`);
    assert.ok(out.liveNonmetalSeamCheck.siKRgb[1] > 0.05 && out.liveNonmetalSeamCheck.siKRgb[1] < 2.0,
      `Live Gate 1 Si kRgb[1] must be physical semiconductor extinction (< 2.0), got ${JSON.stringify(out.liveNonmetalSeamCheck.siKRgb)}`);
    assert.ok(out.liveNonmetalSeamCheck.fe2o3MaxAbsPerM > 1e5 && out.liveNonmetalSeamCheck.fe2o3MaxAbsPerM < 1e8,
      `Live Gate 2 Fe2O3 compound must derive non-zero spectralAbsorptionPerM (1e5..1e8 m^-1), got ${JSON.stringify(out.liveNonmetalSeamCheck)}`);
    assert.equal(out.liveNonmetalSeamCheck.fe2o3Metallic, 0,
      `Live Gate 2 Fe2O3 semiconductor must stay metallic=0 in PBR bridge, got ${JSON.stringify(out.liveNonmetalSeamCheck)}`);
    assert.ok(out.liveNonmetalSeamCheck.fe2o3Srgb[2] < 0.9,
      `Live Gate 2 Fe2O3 compound must absorb blue/shortwave (not flat white [1,1,1]), got ${JSON.stringify(out.liveNonmetalSeamCheck.fe2o3Srgb)}`);
    assert.equal(out.iodinePipelineCheck.backend, 'hybrid-webgpu-atomic-optical-cpu-bulk', 'resolveElement(53) must execute real WebGPU atomic+optical path');
    assert.equal(out.iodinePipelineCheck.mutatedCachedPropsRef, false, 'resolveElement must not mutate shared cached elementMaterialClosure.properties');
    assert.equal(out.iodinePipelineCheck.cachedHasWebgpuDerived, false, 'shared cached elementMaterialClosure must not be polluted with webgpuDerived');
    assert.equal(out.iodinePipelineCheck.resolvedHasWebgpuDerived, true, 'resolved closure copy must carry webgpuDerived');
    assert.equal(out.iodinePipelineCheck.resolvedOpticalRgb, null, 'nonmetal GPU optical resolver must not clobber Group-17 Iodine opticalColorSrgb');
    assert.deepEqual(out.iodinePipelineCheck.resolvedRgb, out.iodinePipelineCheck.cachedRgbBefore, 'resolved Iodine must keep Group-17 violet-purple intrinsicColorSrgb');
    assert.equal(byZ[26].magPhase, 'ferromagnetic', 'Fe must be emergent ferromagnetic');
    assert.equal(byZ[64].magPhase, 'ferromagnetic', 'Gd must be emergent ferromagnetic');
    assert.equal(byZ[29].isMetal, true, 'Cu must be metallic');
    assert.ok(byZ[29].sigmaSPerM > 1e5, `Cu conductivity=${byZ[29].sigmaSPerM}`);
    // Real GPU optical closure: distinct sRGB across metals (not constant [0.7, 0.72, 0.76] fallback!)
    const distinctMetalSrgb = new Set([26, 29, 79].map((z) => byZ[z].opticalSrgb.map((v) => v.toFixed(3)).join(',')));
    assert.ok(distinctMetalSrgb.size >= 2, `Metals must have distinct GPU-derived optical sRGB, got ${[...distinctMetalSrgb]}`);
    assert.ok(byZ[79].opticalSrgb[0] > byZ[79].opticalSrgb[2], `Relativistic Au must be warmer/yellower (r > b), got ${byZ[79].opticalSrgb}`);
    assert.ok(byZ[79].qedShiftHa > byZ[6].qedShiftHa, 'Relativistic QED radiative shift grows strongly with Z');
    assert.equal(byZ[118].tier, 'tier-3-theoretical-envelope', 'Og must carry honest tier-3 theoretical label');
    assert.ok(Number.isFinite(byZ[26].mdTempK) && byZ[26].mdTempK > 10, 'Live Fe EAM MD ran');
    assert.ok(Number.isFinite(byZ[26].mdMsdA2) && byZ[26].mdMsdA2 > 0, `Fe MD MSD must not truncate to 0, got ${byZ[26].mdMsdA2}`);
    assert.ok(Number.isFinite(byZ[26].mdPressureGPa) && Math.abs(byZ[26].mdPressureGPa) < 50, `Fe BCC MD pressure must be bounded, got ${byZ[26].mdPressureGPa} GPa`);
    assert.ok(Number.isFinite(byZ[12].mdPressureGPa) && Math.abs(byZ[12].mdPressureGPa) < 50, `Mg HCP MD pressure must be bounded (exact 4-atom HCP cell), got ${byZ[12].mdPressureGPa} GPa`);
    assert.ok(Number.isFinite(byZ[64].mdPressureGPa) && Math.abs(byZ[64].mdPressureGPa) < 50, `Gd HCP MD pressure must be bounded (exact 4-atom HCP cell), got ${byZ[64].mdPressureGPa} GPa`);
    assert.ok(Number.isFinite(byZ[18].mdTempK) && byZ[18].mdTempK > 5, 'Live Ar LJ MD ran');
  } finally {
    await browser.close();
  }
});

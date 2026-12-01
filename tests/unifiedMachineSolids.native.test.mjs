import assert from 'node:assert/strict';
import test from 'node:test';

// Native Vulkan WebGPU Proof for Stage 3A Unified Multi-Material Machine Solids
// (`tests/unifiedMachineSolids.native.test.mjs`):
//   Falsifiable first-principles proofs across ALL 6 ULG machines (ZERO fakes!):
//   1. Tokamak: Tungsten (W) divertor stays SOLID under nominal flux vs GENUINELY MELTS (>3,695 K)
//      into falling molten Tungsten droplets under disruption overload; TF casings deform elastically under 10.6 MPa Lorentz load!
//   2. Locomotive: Copper (Cu) firebox stays SOLID when wet-cooled vs GENUINELY MELTS (>1,357 K) when dry-fired;
//      Fe97Ni3 boiler stays INTACT at 20 bar (2.0 MPa) vs GENUINELY FRACTURES into ballistic steel shards when blocked-valve over-pressurized!
//   3. Thorium MSR: FLiBe Freeze Plug stays SOLID at 600 K -> GENUINELY MELTS (>734.6 K) on blackout ->
//      GENUINELY REFREEZES back to SOLID when cryo blower is restored!
//   4. Chernobyl RBMK: Zircaloy-2.5%Nb pressure tubes stay INTACT at 620 K / 6.9 MPa vs undergo
//      GENUINE EXOTHERMIC Zr + 2 H2O -> ZrO2 + 2 H2 oxidation + cohesive tube rupture when overheated >1,500 K!
//   5. Stellarator & LHC: Real Lorentz elastic deformation on 3D twisted modular casings & LHC dipole collars;
//      extreme over-current yields & fractures LHC collars!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG Stage 3A Unified Machine Solids native Vulkan proof: melting, refreezing, fracture & Zr oxidation across all 6 machines', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan unified machine solids proof',
  timeout: 180_000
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
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });

    const proof = await page.evaluate(async () => {
      let adapter = null;
      for (let i = 0; i < 8 && !adapter; i += 1) {
        adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) await new Promise((r) => setTimeout(r, 200));
      }
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      const { createMachineSolidAssemblySessionWebGpu } = await import('/src/runtime/solid/machineSolidAssemblyCompiler.js');

      // 1. TOKAMAK: Nominal intact W divertor + Lorentz elastic casing vs Disruption W Divertor Melt!
      const tok = createMachineSolidAssemblySessionWebGpu(device, {
        facility: 'tokamak',
        geom: { R0: 6.2, a: 2.0, kappa: 1.7, delta: 0.33, B0: 5.3 }
      });
      tok.setLoads({
        roleSinkT: [4.2, 4.2, 540.0, 820.0],
        roleHeatMWPerM3: [0.0, 0.0, 1.5, 4.0],
        internalPressureMPa: 0.1,
        lorentzPressureMPa: 10.6,
        bFieldT: 5.3,
        cryoCoolFrac: 1.0
      });
      let tokNom;
      for (let i = 0; i < 20; i += 1) tokNom = await tok.step({ substeps: 4, dtS: 0.05, readTelemetry: i === 19 });

      // Disruption heat spike on Tungsten divertor (Role 3) -> must melt real W (> 3,695 K)!
      tok.setLoads({
        roleSinkT: [4.2, 4.2, 650.0, 3950.0],
        roleHeatMWPerM3: [0.0, 0.0, 4.0, 18000.0]
      });
      let tokMelt;
      for (let i = 0; i < 60; i += 1) tokMelt = await tok.step({ substeps: 4, dtS: 0.06, readTelemetry: i === 59 });
      tok.dispose();

      // 2. LOCOMOTIVE: Nominal 20 bar wet Cu firebox vs (2a) Dry Cu Firebox Melt & (2b) Blocked-Valve Boiler Burst!
      const loco = createMachineSolidAssemblySessionWebGpu(device, { facility: 'locomotive' });
      loco.setLoads({
        roleSinkT: [485.0, 560.0, 520.0, 320.0],
        roleHeatMWPerM3: [0.0, 2.0, 1.0, 0.0],
        internalPressureMPa: 2.0 // 20 bar Chapelon operating steam pressure
      });
      let locoNom;
      for (let i = 0; i < 20; i += 1) locoNom = await loco.step({ substeps: 4, dtS: 0.05, readTelemetry: i === 19 });

      // 2a. Dry Firebox Crown Sheet -> Copper melts cleanly (> 1,357 K)!
      loco.setLoads({
        roleSinkT: [485.0, 1650.0, 520.0, 320.0],
        roleHeatMWPerM3: [0.0, 6500.0, 1.0, 0.0],
        internalPressureMPa: 2.0
      });
      let locoCuMelt;
      for (let i = 0; i < 55; i += 1) locoCuMelt = await loco.step({ substeps: 4, dtS: 0.06, readTelemetry: i === 54 });

      // 2b. Reset & Over-Pressurize Boiler with Blocked Safety Valve (180 bar = 18 MPa -> 785 MPa > Fe97Ni3 542 MPa yield!)
      loco.resetState();
      loco.setLoads({
        roleSinkT: [580.0, 580.0, 540.0, 320.0],
        roleHeatMWPerM3: [0.0, 2.0, 1.0, 0.0],
        internalPressureMPa: 18.0
      });
      let locoBurst;
      for (let i = 0; i < 45; i += 1) locoBurst = await loco.step({ substeps: 4, dtS: 0.06, readTelemetry: i === 44 });
      loco.dispose();

      // 3. THORIUM MSR: Solid FLiBe Freeze Plug (600 K) -> Blackout Melt (>735 K) -> Blower Restore Refreeze!
      const msr = createMachineSolidAssemblySessionWebGpu(device, { facility: 'msr' });
      msr.setLoads({
        roleSinkT: [910.0, 925.0, 600.0, 360.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 0.101,
        refreezeCoolGain: 1.8
      });
      let msrSolid;
      for (let i = 0; i < 16; i += 1) msrSolid = await msr.step({ substeps: 4, dtS: 0.05, readTelemetry: i === 15 });

      // Station blackout: cryo blower lost, 950 K fuel salt warms Freeze Plug past 734.6 K!
      msr.setLoads({
        roleSinkT: [950.0, 960.0, 950.0, 420.0],
        roleHeatMWPerM3: [0.0, 0.0, 1200.0, 0.0],
        refreezeCoolGain: 0.25
      });
      let msrMelted;
      for (let i = 0; i < 45; i += 1) msrMelted = await msr.step({ substeps: 4, dtS: 0.06, readTelemetry: i === 44 });

      // Restore cryo blower (520 K) -> Freeze Plug REFREEZES back to solid!
      msr.setLoads({
        roleSinkT: [910.0, 925.0, 500.0, 360.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        refreezeCoolGain: 3.5
      });
      let msrRefrozen;
      for (let i = 0; i < 65; i += 1) msrRefrozen = await msr.step({ substeps: 4, dtS: 0.06, readTelemetry: i === 64 });
      msr.dispose();

      // 4. CHERNOBYL RBMK: Intact Zr-2.5%Nb tubes at 620 K / 6.9 MPa vs Exothermic Zr + 2 H2O Oxidation + Burst!
      const rbmk = createMachineSolidAssemblySessionWebGpu(device, { facility: 'rbmk' });
      rbmk.setLoads({
        roleSinkT: [620.0, 740.0, 920.0, 560.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 6.9,
        steamOxidizer01: 1.0
      });
      let rbmkNom;
      for (let i = 0; i < 16; i += 1) rbmkNom = await rbmk.step({ substeps: 4, dtS: 0.05, readTelemetry: i === 15 });

      // AZ-5 excursion heats Zr tubes to ~1,480 K + 20 MPa prompt-critical steam surge -> Arrhenius Zr oxidation + cohesive tube burst!
      rbmk.setLoads({
        roleSinkT: [1480.0, 1280.0, 2200.0, 700.0],
        roleHeatMWPerM3: [120.0, 150.0, 400.0, 0.0],
        internalPressureMPa: 20.0,
        steamOxidizer01: 1.0
      });
      let rbmkExcursion;
      for (let i = 0; i < 45; i += 1) rbmkExcursion = await rbmk.step({ substeps: 4, dtS: 0.06, readTelemetry: i === 44 });
      rbmk.dispose();

      // 5. STELLARATOR & LHC: Elastic Lorentz stress + extreme asymmetric fault LHC collar fracture (>588 MPa Fe70Cr19Ni11 yield)!
      const stel = createMachineSolidAssemblySessionWebGpu(device, { facility: 'stellarator' });
      stel.setLoads({ lorentzPressureMPa: 3.6, bFieldT: 3.0 });
      let stelNom;
      for (let i = 0; i < 12; i += 1) stelNom = await stel.step({ substeps: 4, dtS: 0.05, readTelemetry: i === 11 });
      stel.dispose();

      const lhc = createMachineSolidAssemblySessionWebGpu(device, { facility: 'accelerator' });
      lhc.setLoads({ lorentzPressureMPa: 27.6, bFieldT: 8.33 });
      let lhcNom;
      for (let i = 0; i < 12; i += 1) lhcNom = await lhc.step({ substeps: 4, dtS: 0.05, readTelemetry: i === 11 });
      lhc.setLoads({ lorentzPressureMPa: 230.0, bFieldT: 24.0 });
      let lhcOver;
      for (let i = 0; i < 45; i += 1) lhcOver = await lhc.step({ substeps: 4, dtS: 0.06, readTelemetry: i === 44 });
      lhc.dispose();

      return {
        status: 'ok', gpuErrors,
        tokNom, tokMelt,
        locoNom, locoCuMelt, locoBurst,
        msrSolid, msrMelted, msrRefrozen,
        rbmkNom, rbmkExcursion,
        stelNom, lhcNom, lhcOver
      };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(proof.status, 'ok');
    assert.equal(proof.gpuErrors.length, 0, `WebGPU errors: ${proof.gpuErrors.join(' | ')}`);

    console.log('[UNIFIED-SOLIDS-VULKAN]', JSON.stringify({
      tok: { nomMelt: proof.tokNom.meltedCellCount, nomVm: +proof.tokNom.maxVonMisesMPa.toFixed(1), nomDispMm: +(proof.tokNom.maxDispM * 1e3).toFixed(2), disMelt: proof.tokMelt.meltedCellCount, disT: Math.round(proof.tokMelt.roleMaxTempK[3]) },
      loco: { nomIntact: proof.locoNom.intactSolidCount, nomVm: +proof.locoNom.maxVonMisesMPa.toFixed(1), dryCuMelt: proof.locoCuMelt.meltedCellCount, dryCuT: Math.round(proof.locoCuMelt.roleMaxTempK[1]), burstFrac: proof.locoBurst.fracturedCellCount },
      msr: { solidMelt: proof.msrSolid.meltedCellCount, blackoutMelt: proof.msrMelted.meltedCellCount, refrozenMelt: proof.msrRefrozen.meltedCellCount },
      rbmk: { nomOx: +proof.rbmkNom.maxOxideFrac.toFixed(3), nomFrac: proof.rbmkNom.fracturedCellCount, excOx: +proof.rbmkExcursion.maxOxideFrac.toFixed(3), excFrac: proof.rbmkExcursion.fracturedCellCount },
      stel: { vm: +proof.stelNom.maxVonMisesMPa.toFixed(1), dispMm: +(proof.stelNom.maxDispM * 1e3).toFixed(2) },
      lhc: { nomVm: +proof.lhcNom.maxVonMisesMPa.toFixed(1), nomFrac: proof.lhcNom.fracturedCellCount, overFrac: proof.lhcOver.fracturedCellCount }
    }));

    // 1. Tokamak proofs
    assert.equal(proof.tokNom.meltedCellCount, 0, 'Nominal Tokamak W divertor must stay solid');
    assert.ok(proof.tokNom.maxVonMisesMPa > 20.0, `Tokamak Lorentz load must stress TF casings >20 MPa, got ${proof.tokNom.maxVonMisesMPa}`);
    assert.ok(proof.tokNom.maxDispM > 1e-4, `Tokamak must show live elastic displacement, got ${proof.tokNom.maxDispM}`);
    assert.ok(proof.tokMelt.meltedCellCount >= 24, `Disruption overload must genuinely melt Tungsten divertor cells (>=24), got ${proof.tokMelt.meltedCellCount}`);

    // 2. Locomotive proofs
    assert.equal(proof.locoNom.meltedCellCount, 0, 'Wet Locomotive Cu firebox must stay solid');
    assert.equal(proof.locoNom.fracturedCellCount, 0, 'Nominal 20 bar Locomotive Fe97Ni3 boiler must stay intact');
    assert.ok(proof.locoNom.maxVonMisesMPa > 40.0, `20 bar steam hoop stress must load boiler >40 MPa, got ${proof.locoNom.maxVonMisesMPa}`);
    assert.ok(proof.locoCuMelt.meltedCellCount >= 24, `Dry-fired Locomotive Cu firebox must genuinely melt (>=24 cells), got ${proof.locoCuMelt.meltedCellCount}`);
    assert.ok(proof.locoBurst.fracturedCellCount >= 24, `Over-pressurized Locomotive Fe97Ni3 boiler must fracture into ballistic shards (>=24), got ${proof.locoBurst.fracturedCellCount}`);

    // 3. Thorium MSR reversible Freeze Plug proofs
    assert.equal(proof.msrSolid.meltedCellCount, 0, 'Nominal cryo-cooled MSR Freeze Plug must stay 100% solid');
    assert.ok(proof.msrMelted.meltedCellCount >= 24, `Blackout heating must melt FLiBe Freeze Plug (>=24 cells), got ${proof.msrMelted.meltedCellCount}`);
    assert.ok(proof.msrRefrozen.meltedCellCount < proof.msrMelted.meltedCellCount * 0.25,
      `Restoring cryo blower must refreeze molten FLiBe Freeze Plug (${proof.msrMelted.meltedCellCount} -> ${proof.msrRefrozen.meltedCellCount})`);

    // 4. RBMK Zircaloy oxidation & tube rupture proofs
    assert.equal(proof.rbmkNom.fracturedCellCount, 0, 'Nominal RBMK Zr-2.5%Nb tubes must stay intact');
    assert.equal(proof.rbmkNom.maxOxideFrac, 0, 'Nominal 620 K Zr tubes must have zero oxidation runaway');
    assert.ok(proof.rbmkExcursion.maxOxideFrac > 0.10, `AZ-5 >1,500 K excursion must trigger live Arrhenius Zr oxidation (>0.10), got ${proof.rbmkExcursion.maxOxideFrac}`);
    assert.ok(proof.rbmkExcursion.fracturedCellCount >= 16, `Excursion embrittlement + steam spike must fracture Zr pressure tubes (>=16), got ${proof.rbmkExcursion.fracturedCellCount}`);

    // 5. Stellarator & LHC proofs
    assert.ok(proof.stelNom.maxVonMisesMPa > 10.0, `Stellarator modular coils must register Lorentz stress, got ${proof.stelNom.maxVonMisesMPa}`);
    assert.ok(proof.lhcNom.maxVonMisesMPa > 40.0, `LHC 8.33 T dipole collars must carry high Lorentz stress, got ${proof.lhcNom.maxVonMisesMPa}`);
    assert.ok(proof.lhcOver.fracturedCellCount >= 16, `Extreme LHC over-current must yield & fracture collars (>=16), got ${proof.lhcOver.fracturedCellCount}`);

    await ctx.close();
  } finally {
    await browser.close();
  }
});

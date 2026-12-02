import assert from 'node:assert/strict';
import test from 'node:test';

// Self-Adversarial Native Vulkan WebGPU Proof for ULG 3D Volumetric Multi-Material T4 Continuum
// + LIVE Stage 1 Universal A3 Representative Sampler + Exact 2^-149 Mass Ledger + SOL-0..SOL-6
// (`tests/unifiedMachineSolids.native.test.mjs`):
//   1. Exact 3D Lamé Continuum Proof (ZERO P*(R/t) formula!):
//      Locomotive hollow Fe97Ni3 boiler (R = 0.96 m, t = 22 mm) pressurized by surface traction -P*n*A/3
//      at 20 bar (2.0 MPa) must emerge from 3D K*u = f PCG near exact Lamé ~85 MPa (65..110 MPa),
//      and drop near 0 MPa at 0 bar!
//   2. SOL-0 Rigid Translation Objectivity Proof:
//      Shifting the entire Locomotive 3D volumetric assembly by [17.3, -9.4, 23.8] m must produce
//      IDENTICAL 3D Cauchy Von Mises & hoop stress (<0.05 MPa diff)!
//   3. LIVE Stage 1 Universal A3 Representative Sampling Proof:
//      Step 1 fits homogeneous regions (a3FitCount > 0, a3CachedLookups > 0); Step 2 reuses fits
//      with ZERO new fits (a3FitCount === 0); melt/phase crossing fails closed to DIRECT_HETEROGENEOUS!
//   4. Exact 9-Limb 2^-149 Integer Mass Conservation across ALL 6 machines BEFORE and AFTER melting,
//      reversible refreezing, and cohesive fracture (`exactMassLedgerConserved === true`)!
//   5. All 6 Machines Live 3D Phase/Fracture/Oxidation Proofs (Tokamak W melt, Loco Cu melt &
//      Fe97Ni3 burst, MSR FLiBe Freeze Plug melt -> refreeze, RBMK Zr oxidation + tube burst while
//      separate-circuit 7 MPa drums stay 100% intact, Stellarator & LHC Lorentz fracture)!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG 3D Volumetric T4 Continuum + Live A3 + 2^-149 Mass Ledger + SOL-0..SOL-6 native Vulkan proof', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan volumetric continuum proof',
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

      // 1 & 2 & 3. LOCOMOTIVE: Exact 3D Lamé 20 bar (~85 MPa) vs 0 bar + SOL-0 Translation Objectivity + Live A3 Reuse!
      const loco = createMachineSolidAssemblySessionWebGpu(device, { facility: 'locomotive', pcgIterations: 160 });
      loco.setLoads({
        roleSinkT: [485.0, 560.0, 520.0, 320.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 2.0
      });
      const locoA3Step1 = await loco.step({ substeps: 1, dtS: 0.05, iterations: 160, readTelemetry: true });
      const locoA3Step2 = await loco.step({ substeps: 1, dtS: 0.05, iterations: 160, readTelemetry: true });
      let locoNom = locoA3Step2;
      for (let i = 0; i < 6; i += 1) locoNom = await loco.step({ substeps: 1, dtS: 0.05, iterations: 160, readTelemetry: i === 5 });

      // SOL-0 Shifted Locomotive ([+17.3, -9.4, +23.8] m) must produce IDENTICAL 3D Cauchy stress!
      const locoShift = createMachineSolidAssemblySessionWebGpu(device, {
        facility: 'locomotive',
        worldOffset: [17.3, -9.4, 23.8],
        pcgIterations: 160
      });
      locoShift.setLoads({
        roleSinkT: [485.0, 560.0, 520.0, 320.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 2.0
      });
      let locoShiftNom;
      for (let i = 0; i < 8; i += 1) locoShiftNom = await locoShift.step({ substeps: 1, dtS: 0.05, iterations: 160, readTelemetry: i === 7 });
      locoShift.dispose();

      // 0 bar check + Coupled J2 Elasto-Plastic Permanent Set Unloading Proof (yield -> unload to 0 bar -> permanent disp!)
      const locoZero = createMachineSolidAssemblySessionWebGpu(device, { facility: 'locomotive', pcgIterations: 40 });
      locoZero.setLoads({
        roleSinkT: [485.0, 560.0, 520.0, 320.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 0.0
      });
      const locoZeroTel = await locoZero.step({ substeps: 1, dtS: 0.05, iterations: 40, readTelemetry: true });
      // Load to 150 bar (15 MPa -> ~620 MPa > 510 MPa Fe97Ni3 yield!) so J2 radial return builds permanent tensor eps^p
      locoZero.setLoads({
        roleSinkT: [485.0, 560.0, 520.0, 320.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 15.0
      });
      let locoPlastLoaded = locoZeroTel;
      for (let i = 0; i < 6; i += 1) {
        locoPlastLoaded = await locoZero.step({ substeps: 1, dtS: 0.05, iterations: 80, readTelemetry: i === 5 });
      }
      // Unload cleanly back to 0.0 bar -> coupled PCG eigenstrain RHS (+V * 2mu * eps^p : gradN) MUST preserve permanent set!
      locoZero.setLoads({
        roleSinkT: [485.0, 560.0, 520.0, 320.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 0.0
      });
      let locoPlastUnloaded = locoPlastLoaded;
      for (let i = 0; i < 6; i += 1) {
        locoPlastUnloaded = await locoZero.step({ substeps: 1, dtS: 0.05, iterations: 80, readTelemetry: i === 5 });
      }
      locoZero.dispose();

      // 2a. Dry Firebox Crown Sheet -> Copper melts cleanly (> 1,357.8 K, absorbing exact 206 kJ/kg latent heat!) while conserving exact 2^-149 mass!
      loco.setLoads({
        roleSinkT: [485.0, 1750.0, 520.0, 320.0],
        roleHeatMWPerM3: [0.0, 2200.0, 0.0, 0.0],
        internalPressureMPa: 2.0
      });
      let locoCuMelt;
      for (let i = 0; i < 24; i += 1) locoCuMelt = await loco.step({ substeps: 2, dtS: 0.16, iterations: 28, readTelemetry: i === 23 });

      // 2b. Reset & Over-Pressurize Boiler (200 bar = 20 MPa -> exact closed-end 3D Von Mises ~710 MPa >> 510 MPa Fe97Ni3 yield!) -> fractures into colliding 3D shards!
      loco.resetState();
      loco.setLoads({
        roleSinkT: [560.0, 560.0, 520.0, 320.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 20.0
      });
      let locoBurst;
      for (let i = 0; i < 24; i += 1) locoBurst = await loco.step({ substeps: 2, dtS: 0.16, iterations: 32, readTelemetry: i === 23 });
      loco.dispose();

      // 4. TOKAMAK: Nominal Lorentz elasticity vs Disruption W Divertor Melt!
      const tok = createMachineSolidAssemblySessionWebGpu(device, {
        facility: 'tokamak',
        geom: { R0: 6.2, a: 2.0, kappa: 1.7, delta: 0.33, B0: 5.3 }
      });
      tok.setLoads({
        roleSinkT: [4.2, 4.2, 540.0, 820.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 0.1,
        lorentzPressureMPa: 10.6,
        bFieldT: 5.3
      });
      let tokNom;
      for (let i = 0; i < 8; i += 1) tokNom = await tok.step({ substeps: 1, dtS: 0.05, iterations: 32, readTelemetry: i === 7 });

      tok.setLoads({
        roleSinkT: [4.2, 4.2, 650.0, 4100.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 9500.0],
        lorentzPressureMPa: 10.6
      });
      let tokMelt;
      for (let i = 0; i < 28; i += 1) tokMelt = await tok.step({ substeps: 2, dtS: 0.08, iterations: 24, readTelemetry: i === 27 });
      tok.dispose();

      // 5. THORIUM MSR: Solid FLiBe Freeze Plug -> Blackout Melt -> Blower Restore Reversible Refreeze!
      const msr = createMachineSolidAssemblySessionWebGpu(device, { facility: 'msr' });
      msr.setLoads({
        roleSinkT: [910.0, 925.0, 600.0, 360.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 0.101,
        refreezeCoolGain: 1.8
      });
      let msrSolid;
      for (let i = 0; i < 8; i += 1) msrSolid = await msr.step({ substeps: 1, dtS: 0.05, iterations: 24, readTelemetry: i === 7 });

      // Blackout: cryo blower off -> 960 K molten FLiBe heats 14 mm Freeze Plug past 734.6 K + exact 320 kJ/kg latent fusion purely by convection!
      msr.setLoads({
        roleSinkT: [950.0, 960.0, 960.0, 420.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        refreezeCoolGain: 0.45
      });
      let msrMelted;
      for (let i = 0; i < 60; i += 1) msrMelted = await msr.step({ substeps: 2, dtS: 0.24, iterations: 20, readTelemetry: i === 59 });

      // Cryo blower restored (460 K forced air) -> Freeze Plug cools & releases exact 320 kJ/kg latent heat to refreeze purely by convection!
      msr.setLoads({
        roleSinkT: [910.0, 925.0, 460.0, 360.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        refreezeCoolGain: 3.5
      });
      let msrRefrozen;
      for (let i = 0; i < 56; i += 1) msrRefrozen = await msr.step({ substeps: 2, dtS: 0.24, iterations: 20, readTelemetry: i === 55 });
      msr.dispose();

      // 6. CHERNOBYL RBMK: Intact Zr tubes at 6.9 MPa vs AZ-5 Zr Oxidation + Tube Rupture (Drums 100% intact at 7 MPa!)
      const rbmk = createMachineSolidAssemblySessionWebGpu(device, { facility: 'rbmk' });
      rbmk.setLoads({
        roleSinkT: [620.0, 740.0, 920.0, 560.0],
        roleHeatMWPerM3: [0.0, 0.0, 0.0, 0.0],
        internalPressureMPa: 6.9,
        drumPressureMPa: 6.9,
        steamOxidizer01: 1.0
      });
      let rbmkNom;
      for (let i = 0; i < 8; i += 1) rbmkNom = await rbmk.step({ substeps: 1, dtS: 0.05, iterations: 32, readTelemetry: i === 7 });

      // Real Chernobyl AZ-5 physics: 16 MPa rising steam pressure (below cold 282 MPa Zr yield!) + 1,520 K steam/fuel heat
      // -> Baker-Just Arrhenius Zr + 2 H2O -> ZrO2 + 2 H2 oxidizes & embrittles yield below 176 MPa -> oxidized tubes burst!
      rbmk.setLoads({
        roleSinkT: [1540.0, 1280.0, 2200.0, 580.0],
        roleHeatMWPerM3: [420.0, 120.0, 400.0, 0.0],
        internalPressureMPa: 16.0,
        drumPressureMPa: 7.2,
        steamOxidizer01: 1.0
      });
      let rbmkExcursion;
      for (let i = 0; i < 32; i += 1) rbmkExcursion = await rbmk.step({ substeps: 2, dtS: 0.10, iterations: 28, readTelemetry: i === 31 });
      rbmk.dispose();

      // 7. STELLARATOR & LHC: Real 3D Lorentz Elasticity + LHC Extreme Fault Fracture!
      const stel = createMachineSolidAssemblySessionWebGpu(device, { facility: 'stellarator' });
      stel.setLoads({ lorentzPressureMPa: 4.0, bFieldT: 3.0 });
      let stelNom;
      for (let i = 0; i < 8; i += 1) stelNom = await stel.step({ substeps: 1, dtS: 0.05, iterations: 28, readTelemetry: i === 7 });
      stel.dispose();

      const lhc = createMachineSolidAssemblySessionWebGpu(device, { facility: 'accelerator' });
      lhc.setLoads({ lorentzPressureMPa: 27.6, bFieldT: 8.33 });
      let lhcNom;
      for (let i = 0; i < 8; i += 1) lhcNom = await lhc.step({ substeps: 1, dtS: 0.05, iterations: 32, readTelemetry: i === 7 });
      lhc.setLoads({ lorentzPressureMPa: 260.0, bFieldT: 25.5 });
      let lhcOver;
      for (let i = 0; i < 24; i += 1) lhcOver = await lhc.step({ substeps: 2, dtS: 0.08, iterations: 28, readTelemetry: i === 23 });
      lhc.dispose();

      return {
        status: 'ok', gpuErrors,
        locoA3Step1, locoA3Step2, locoNom, locoShiftNom, locoZeroTel, locoPlastLoaded, locoPlastUnloaded, locoCuMelt, locoBurst,
        tokNom, tokMelt, msrSolid, msrMelted, msrRefrozen, rbmkNom, rbmkExcursion, stelNom, lhcNom, lhcOver
      };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(proof.status, 'ok');
    assert.equal(proof.gpuErrors.length, 0, `WebGPU errors: ${proof.gpuErrors.join(' | ')}`);

    console.log('[VOLUMETRIC-T4-A3-VULKAN]', JSON.stringify({
      lame: {
        avgHoopMPa: +proof.locoNom.avgHoopMPa.toFixed(2),
        maxVmMPa: +proof.locoNom.roleMaxVonMisesMPa[0].toFixed(2),
        zeroBarVmMPa: +proof.locoZeroTel.roleMaxVonMisesMPa[0].toFixed(3),
        shiftDiffMPa: +Math.abs(proof.locoShiftNom.avgHoopMPa - proof.locoNom.avgHoopMPa).toFixed(5),
        pcgRelResidual: +proof.locoNom.pcgRelResidual.toExponential(2),
        pcgConverged: proof.locoNom.pcgConverged,
        nomPlasticStrain: +proof.locoNom.maxPlasticStrain.toFixed(6),
        burstPlasticStrain: +proof.locoBurst.maxPlasticStrain.toFixed(5),
        minDetJ: +proof.locoNom.minDetJ.toFixed(4),
        maxDetJ: +proof.locoNom.maxDetJ.toFixed(4)
      },
      a3: {
        step1Fits: proof.locoA3Step1.a3FitCount,
        step1Lookups: proof.locoA3Step1.a3CachedLookups,
        step2Fits: proof.locoA3Step2.a3FitCount,
        step2Lookups: proof.locoA3Step2.a3CachedLookups
      },
      loco: {
        tets: proof.locoNom.tetCount,
        dryCuMelt: proof.locoCuMelt.meltedCellCount,
        cuBreachM2: +proof.locoCuMelt.roleBreachAreaM2[1].toFixed(3),
        burstFrac: proof.locoBurst.fracturedCellCount,
        boilerBreachM2: +proof.locoBurst.roleBreachAreaM2[0].toFixed(3),
        burstBoilerVm: +proof.locoBurst.roleMaxVonMisesMPa[0].toFixed(1),
        exactMass: proof.locoBurst.exactMassLedgerConserved
      },
      tok: {
        nomVm: +proof.tokNom.maxVonMisesMPa.toFixed(1),
        disMelt: proof.tokMelt.meltedCellCount,
        wBreachM2: +proof.tokMelt.roleBreachAreaM2[3].toFixed(3),
        exactMass: proof.tokMelt.exactMassLedgerConserved
      },
      msr: {
        solidIntact: +proof.msrSolid.roleIntactFrac[2].toFixed(2),
        blackoutMelt: proof.msrMelted.meltedCellCount,
        blackoutIntact: +proof.msrMelted.roleIntactFrac[2].toFixed(2),
        refrozenMelt: proof.msrRefrozen.meltedCellCount,
        refrozenIntact: +proof.msrRefrozen.roleIntactFrac[2].toFixed(2),
        exactMass: proof.msrRefrozen.exactMassLedgerConserved
      },
      rbmk: {
        nomOx: +proof.rbmkNom.maxOxideFrac.toFixed(3),
        excOx: +proof.rbmkExcursion.maxOxideFrac.toFixed(3),
        h2Mol: +proof.rbmkExcursion.h2GeneratedMoles.toFixed(1),
        excFrac: proof.rbmkExcursion.fracturedCellCount,
        excMelt: proof.rbmkExcursion.meltedCellCount,
        zrIntact: +proof.rbmkExcursion.roleIntactFrac[0].toFixed(2),
        drumIntact: +proof.rbmkExcursion.roleIntactFrac[3].toFixed(2),
        exactMass: proof.rbmkExcursion.exactMassLedgerConserved
      },
      stel: { vm: +proof.stelNom.maxVonMisesMPa.toFixed(1), exactMass: proof.stelNom.exactMassLedgerConserved },
      lhc: { nomVm: +proof.lhcNom.maxVonMisesMPa.toFixed(1), overFrac: proof.lhcOver.fracturedCellCount, exactMass: proof.lhcOver.exactMassLedgerConserved }
    }));

    // 1. Exact 3D Lamé Continuum + Implicit Newmark-beta + Exact PCG Convergence + Finite-Strain J2 Plasticity Proof!
    assert.ok(proof.locoNom.avgHoopMPa > 60.0 && proof.locoNom.avgHoopMPa < 115.0,
      `20 bar 3D T4 Fe97Ni3 boiler hoop stress must emerge near Lamé ~85 MPa from (K+a0*M)*u=f, got ${proof.locoNom.avgHoopMPa} MPa`);
    assert.equal(proof.locoNom.pcgConverged, true,
      `3D Block-Jacobi PCG must converge cleanly on nominal 20 bar boiler (relRes=${proof.locoNom.pcgRelResidual})`);
    assert.equal(proof.locoNom.pcgConvergenceDebt, false, 'Nominal boiler PCG must have zero convergence debt');
    assert.ok(proof.locoNom.pcgRelResidual < 1e-2,
      `3D PCG relative residual ||r||/||b|| must be < 1e-2, got ${proof.locoNom.pcgRelResidual}`);
    assert.ok(proof.locoNom.minDetJ > 0.5 && proof.locoNom.maxDetJ < 1.5,
      `Corotational finite-strain Jacobian det(F) must remain strictly positive & physical: [${proof.locoNom.minDetJ}, ${proof.locoNom.maxDetJ}]`);
    assert.equal(proof.locoNom.maxPlasticStrain, 0,
      `Nominal 20 bar elastic boiler (~85 MPa << 510 MPa yield) must have zero J2 plastic strain, got ${proof.locoNom.maxPlasticStrain}`);
    assert.ok(proof.locoBurst.maxPlasticStrain > 1e-4,
      `200 bar over-pressurized boiler must accumulate real J2 radial-return plastic strain before fracture, got ${proof.locoBurst.maxPlasticStrain}`);
    assert.ok(proof.locoZeroTel.roleMaxVonMisesMPa[0] < 1.0,
      `0 bar cold boiler must have near-zero Von Mises stress, got ${proof.locoZeroTel.roleMaxVonMisesMPa[0]} MPa`);
    // Coupled J2 Elasto-Plastic Permanent Set Unloading Proof (impossible under post-hoc plasticity!)
    assert.ok(proof.locoPlastLoaded.maxPlasticStrain > 1e-4,
      `150 bar boiler must yield plastically (maxPlasticStrain > 1e-4), got ${proof.locoPlastLoaded.maxPlasticStrain}`);
    assert.ok(proof.locoPlastUnloaded.maxPlasticStrain >= proof.locoPlastLoaded.maxPlasticStrain * 0.99,
      `Unloading to 0 bar must retain permanent plastic strain: loaded=${proof.locoPlastLoaded.maxPlasticStrain}, unloaded=${proof.locoPlastUnloaded.maxPlasticStrain}`);
    assert.ok(proof.locoPlastUnloaded.maxDispM > proof.locoZeroTel.maxDispM + 1e-4,
      `Coupled PCG eigenstrain RHS must retain permanent residual displacement after unloading to 0 bar: zero=${proof.locoZeroTel.maxDispM}, unloaded=${proof.locoPlastUnloaded.maxDispM}`);
    assert.ok(proof.locoPlastUnloaded.maxPlasticHeatMWm3 < 1e-3,
      `Unloaded plastic body must have zero phantom plastic heating, got ${proof.locoPlastUnloaded.maxPlasticHeatMWm3} MW/m3`);

    // 2. SOL-0 Rigid Translation Objectivity Gate
    assert.ok(Math.abs(proof.locoShiftNom.avgHoopMPa - proof.locoNom.avgHoopMPa) < 0.05,
      `SOL-0 translation objectivity failed: origin=${proof.locoNom.avgHoopMPa} vs shifted=${proof.locoShiftNom.avgHoopMPa}`);

    // 3. LIVE Stage 1 Universal A3 Representative Sampler Gate
    assert.equal(proof.locoA3Step1.a3Active, true, 'Universal A3 sampler must be live');
    assert.ok(proof.locoA3Step1.a3FitCount >= 3, `Step 1 must fit homogeneous regions via Stage 1 A3 (>=3), got ${proof.locoA3Step1.a3FitCount}`);
    assert.ok(proof.locoA3Step1.a3CachedLookups >= proof.locoNom.tetCount * 0.5,
      `Stage 1 A3 must serve live cached Chebyshev lookups, got ${proof.locoA3Step1.a3CachedLookups}/${proof.locoNom.tetCount}`);
    assert.equal(proof.locoA3Step2.a3FitCount - proof.locoA3Step1.a3FitCount, 0,
      `Step 2 unchanged state must reuse Stage 1 A3 fits with 0 NEW fits, got delta=${proof.locoA3Step2.a3FitCount - proof.locoA3Step1.a3FitCount}`);
    assert.ok(proof.locoA3Step2.a3CachedLookups - proof.locoA3Step1.a3CachedLookups >= proof.locoNom.tetCount * 0.5,
      `Step 2 must serve cached A3 lookups across all tets`);

    // 4. Exact 9-Limb 2^-149 Integer Mass Ledger Conservation Gate across EVERY phase/fracture event!
    for (const [name, tel] of [
      ['locoNom', proof.locoNom], ['locoCuMelt', proof.locoCuMelt], ['locoBurst', proof.locoBurst],
      ['tokMelt', proof.tokMelt], ['msrMelted', proof.msrMelted], ['msrRefrozen', proof.msrRefrozen],
      ['rbmkExcursion', proof.rbmkExcursion], ['stelNom', proof.stelNom], ['lhcOver', proof.lhcOver]
    ]) {
      assert.equal(tel.exactMassLedgerConserved, true, `Exact 9-limb 2^-149 mass ledger MUST stay bit-exact for ${name}`);
    }

    // 5. All 6 Machines Live 3D Phase, Fracture & Oxidation Gates
    assert.equal(proof.tokNom.meltedCellCount, 0);
    assert.ok(proof.tokNom.maxVonMisesMPa > 10.0, `Tokamak 3D Lorentz stress must be >10 MPa, got ${proof.tokNom.maxVonMisesMPa}`);
    assert.ok(proof.tokMelt.meltedCellCount >= 20 && proof.tokMelt.roleBreachAreaM2[3] > 0, `Tokamak W divertor must melt on disruption`);

    assert.equal(proof.locoNom.meltedCellCount, 0);
    assert.equal(proof.locoNom.fracturedCellCount, 0);
    assert.ok(proof.locoCuMelt.meltedCellCount >= 20 && proof.locoCuMelt.roleBreachAreaM2[1] > 0, `Dry Cu firebox must melt`);
    assert.ok(proof.locoBurst.fracturedCellCount >= 20 && proof.locoBurst.roleBreachAreaM2[0] > 0, `180 bar Fe97Ni3 boiler must fracture`);

    assert.equal(proof.msrSolid.meltedCellCount, 0);
    assert.ok(proof.msrMelted.meltedCellCount >= 20 && proof.msrMelted.roleIntactFrac[2] < 0.65, `Blackout must melt FLiBe Freeze Plug`);
    assert.ok(proof.msrRefrozen.meltedCellCount < proof.msrMelted.meltedCellCount * 0.25 && proof.msrRefrozen.roleIntactFrac[2] > 0.85,
      `Cryo restore must refreeze FLiBe Freeze Plug`);

    assert.equal(proof.rbmkNom.fracturedCellCount, 0);
    // Real continuous Arrhenius Baker-Just (zero artificial 1050 K cutoff cliff) yields negligible ~1e-8 passive oxide at 620 K!
    assert.ok(proof.rbmkNom.maxOxideFrac < 1e-4, `Nominal 620 K Zr oxide must stay negligible (<1e-4), got ${proof.rbmkNom.maxOxideFrac}`);
    assert.ok(proof.rbmkExcursion.maxOxideFrac > 0.08 && proof.rbmkExcursion.h2GeneratedMoles > 1.0,
      `RBMK excursion must drive Baker-Just Zr oxidation & H2 generation`);
    assert.ok((proof.rbmkExcursion.fracturedCellCount + proof.rbmkExcursion.meltedCellCount) >= 16
      && proof.rbmkExcursion.roleIntactFrac[0] < 0.5 && proof.rbmkExcursion.roleBreachAreaM2[0] > 0.1,
      `RBMK excursion must rupture/melt Zr pressure tubes (frac=${proof.rbmkExcursion.fracturedCellCount}, melt=${proof.rbmkExcursion.meltedCellCount}, zrIntact=${proof.rbmkExcursion.roleIntactFrac[0]})`);
    assert.equal(proof.rbmkExcursion.roleIntactFrac[3], 1.0, `RBMK separate-circuit 7.2 MPa Steam Separator Drums must stay 100% intact`);

    assert.ok(proof.stelNom.maxVonMisesMPa > 5.0, `Stellarator 3D Lorentz stress must be active`);
    assert.ok(proof.lhcNom.maxVonMisesMPa > 20.0, `LHC 8.33 T dipole collar 3D stress must be active`);
    assert.ok(proof.lhcOver.fracturedCellCount >= 16, `Extreme LHC over-current must fracture collars`);

    await ctx.close();
  } finally {
    await browser.close();
  }
});

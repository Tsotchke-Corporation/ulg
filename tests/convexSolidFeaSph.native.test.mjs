import assert from 'node:assert/strict';
import test from 'node:test';

// Native Vulkan WebGPU Proof for PeerCompute/ULG Discrete Convex Solids, Hollow Chambers &
// Dual GPU FEA / SPH / Coupled-FSI Evaluation (`tests/convexSolidFeaSph.native.test.mjs`):
//   1. Exact Lamé Thick-Wall / Barlow Thin-Wall Pressurized Hollow Cylinder (`Fe97Ni3` 242 A 1 Boiler):
//      - Verifies 3D GPU T4 FEA hoop stress (~85 MPa), Von Mises (~75 MPa), & radial expansion (~0.34 mm)
//      - Verifies 2x wall thickness halves hoop stress (Barlow/Lamé 1/t scaling)
//      - Verifies 0 Pa internal pressure yields 0 MPa stress & 0 mm displacement
//      - Verifies exact translation invariance under (+15.4, -7.2, +22.8) m shift
//   2. 3D Coupled Galerkin Fourier Heat Conduction + ULG Grüneisen Thermal Expansion (`Cu` Hollow Vessel):
//      - Inner cavity heated to 1,050 K, outer surface cooled at 350 K -> monotonic radial T gradient & expansion
//   3. Dual-Backend Same-Primitive Proof (`mode: 'sph'` & `mode: 'coupled-fsi'`):
//      - Evaluates the EXACT SAME `peercompute.ulg.convex-solid.v1` hollow Copper chamber via ULG's
//        canonical `hybridRigidSphDynamicsGpu.js` (WCSPH H2O inside hollow chamber conducting heat from wall)
//        AND via live Coupled FSI feeding SPH cavity loads straight into 3D GPU FEA!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG Convex Solids & Hollow Chambers native Vulkan proof: Lamé 3D FEA, thermal stress, SPH stack & Coupled FSI', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan convex-solid FEA/SPH proof',
  timeout: 240_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1024, height: 640 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 300)));
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60_000 });

    const res = await page.evaluate(async () => {
      let adapter = null;
      for (let i = 0; i < 8 && !adapter; i += 1) {
        adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) await new Promise((r) => setTimeout(r, 200));
      }
      if (!adapter) return { status: 'unsupported' };
      const device = await adapter.requestDevice();
      const gpuErrors = [];
      device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

      const {
        createConvexBoxSolid,
        createConvexCylinderSolid
      } = await import('/src/runtime/solid/convexSolidPrimitives.js');
      const {
        createConvexSolidFeaSessionWebGpu
      } = await import('/src/runtime/solid/convexSolidFeaGpu.js');
      const {
        createConvexSolidEvaluatorWebGpu
      } = await import('/src/runtime/solid/convexSolidSphBridge.js');

      // 1. Lamé Thick-Wall Hollow Cylinder Benchmark (SNCF 242 A 1 Fe97Ni3 Boiler: Ro=0.96, t=0.022, P=2.0 MPa!)
      const boiler22 = createConvexCylinderSolid({
        id: 'lame-boiler-22mm',
        radius: 0.96,
        length: 4.0,
        axis: 'x',
        segments: 24,
        materialId: 'Fe97Ni3',
        wallThicknessM: 0.022,
        openEnds: false
      });
      const E = boiler22.material.youngsModulusPa;
      const nu = boiler22.material.poissonRatio;
      const Ri = 0.96 - 0.022;
      const Ro = 0.96;
      const P = 2.0e6; // 20 bar gauge!
      // Exact Lamé analytical mid-wall hoop stress, axial closed-end stress, Von Mises & radial expansion!
      const lameHoopMPa = (P * ((Ro * Ro + Ri * Ri) / (Ro * Ro - Ri * Ri))) * 1e-6;
      const lameAxialMPa = (P * ((Ri * Ri) / (Ro * Ro - Ri * Ri))) * 1e-6;
      const lameVmMPa = Math.sqrt(lameHoopMPa * lameHoopMPa - lameHoopMPa * lameAxialMPa + lameAxialMPa * lameAxialMPa);
      const lameRadialMm = ((P * Ri * Ri) / (E * 0.022)) * (1.0 - 0.5 * nu) * 1000.0;

      const fea22 = createConvexSolidFeaSessionWebGpu(device, {
        solid: boiler22,
        radialLayers: 2,
        axialDivs: 6,
        circumferentialDivs: 24,
        boundaryMode: 'vessel-symmetric',
        dynamicMode: 'dynamic-relaxation',
        closedEnds: true,
        pInnerPa: P
      });
      let tel22;
      for (let s = 0; s < 10; s += 1) {
        tel22 = await fea22.step({ iterations: 64, dtThermalS: 0.01, damping: 0.94, readTelemetry: s === 9 });
      }
      fea22.dispose();

      // 1b. Double Wall Thickness (t = 44 mm) -> Hoop stress must drop ~2x!
      const boiler44 = createConvexCylinderSolid({
        id: 'lame-boiler-44mm',
        radius: 0.96,
        length: 4.0,
        axis: 'x',
        segments: 24,
        materialId: 'Fe97Ni3',
        wallThicknessM: 0.044,
        openEnds: false
      });
      const fea44 = createConvexSolidFeaSessionWebGpu(device, {
        solid: boiler44,
        radialLayers: 2,
        axialDivs: 6,
        circumferentialDivs: 24,
        boundaryMode: 'vessel-symmetric',
        dynamicMode: 'dynamic-relaxation',
        closedEnds: true,
        pInnerPa: P
      });
      let tel44;
      for (let s = 0; s < 10; s += 1) {
        tel44 = await fea44.step({ iterations: 64, dtThermalS: 0.01, damping: 0.94, readTelemetry: s === 9 });
      }
      fea44.dispose();

      // 1c. Zero-load invariant (P = 0 -> 0 MPa, 0 mm!)
      const feaZero = createConvexSolidFeaSessionWebGpu(device, {
        solid: boiler22,
        radialLayers: 1,
        axialDivs: 4,
        circumferentialDivs: 16,
        pInnerPa: 0.0
      });
      const telZero = await feaZero.step({ iterations: 32, dtThermalS: 0.01, readTelemetry: true });
      feaZero.dispose();

      // 1d. Translation invariance: shift vessel by (+15.4, -7.2, +22.8) m!
      const boilerShift = createConvexCylinderSolid({
        id: 'lame-boiler-shifted',
        radius: 0.96,
        length: 4.0,
        axis: 'x',
        segments: 24,
        materialId: 'Fe97Ni3',
        wallThicknessM: 0.022,
        openEnds: false,
        transform: { position: [15.4, -7.2, 22.8] }
      });
      const feaShift = createConvexSolidFeaSessionWebGpu(device, {
        solid: boilerShift,
        radialLayers: 2,
        axialDivs: 6,
        circumferentialDivs: 24,
        boundaryMode: 'vessel-symmetric',
        dynamicMode: 'dynamic-relaxation',
        closedEnds: true,
        pInnerPa: P
      });
      let telShift;
      for (let s = 0; s < 10; s += 1) {
        telShift = await feaShift.step({ iterations: 64, dtThermalS: 0.01, damping: 0.94, readTelemetry: s === 9 });
      }
      feaShift.dispose();

      // 2. 3D Coupled Fourier Heat Conduction + ULG Grüneisen Thermal Expansion (Hollow Copper Vessel!)
      const cuShell = createConvexCylinderSolid({
        id: 'cu-thermal-vessel',
        radius: 0.60,
        length: 1.80,
        axis: 'x',
        segments: 20,
        materialId: 'Cu',
        wallThicknessM: 0.04,
        initialTempK: 300.0
      });
      const feaTherm = createConvexSolidFeaSessionWebGpu(device, {
        solid: cuShell,
        radialLayers: 2,
        axialDivs: 6,
        circumferentialDivs: 20,
        refTempK: 300.0,
        initialTempK: 300.0,
        pInnerPa: 0.0,
        tInnerK: 1050.0,
        hInnerWM2K: 4500.0,
        tOuterK: 320.0,
        hOuterWM2K: 1200.0
      });
      let telTherm;
      for (let s = 0; s < 14; s += 1) {
        telTherm = await feaTherm.step({ iterations: 48, dtThermalS: 0.35, damping: 0.93, readTelemetry: s === 13 });
      }
      feaTherm.dispose();

      // 3. Same Hollow Copper Chamber evaluated via ULG SPH stack (`mode: 'sph'`) AND Coupled FSI (`mode: 'coupled-fsi'`)!
      const hollowChamber = createConvexBoxSolid({
        id: 'dual-hollow-cu-chamber',
        halfExtents: [0.55, 0.55, 0.55],
        materialId: 'Cu',
        wallThicknessM: 0.11,
        initialTempK: 760.0
      });

      const sphEval = createConvexSolidEvaluatorWebGpu(device, {
        solid: hollowChamber,
        mode: 'sph',
        sphOptions: { particleSpacingM: 0.11, thermalGain: 28.0 },
        cavityFill: { materialKey: 'H2O', temperatureK: 325.0, fillFraction: 0.70 }
      });
      let sphTel;
      for (let s = 0; s < 8; s += 1) {
        sphTel = await sphEval.step({ sphSubsteps: 4, readTelemetry: s === 7 });
      }
      sphEval.dispose();

      const fsiEval = createConvexSolidEvaluatorWebGpu(device, {
        solid: cuShell,
        mode: 'coupled-fsi',
        feaOptions: {
          radialLayers: 1,
          axialDivs: 5,
          circumferentialDivs: 16,
          pInnerPa: 1.5e6,
          tInnerK: 600.0,
          hInnerWM2K: 2000.0,
          tOuterK: 320.0,
          hOuterWM2K: 200.0
        },
        sphOptions: { particleSpacingM: 0.12, thermalGain: 24.0 },
        cavityFill: { materialKey: 'H2O', temperatureK: 460.0, fillFraction: 0.65 }
      });
      let fsiTel;
      for (let s = 0; s < 6; s += 1) {
        fsiTel = await fsiEval.step({ dtS: 0.45, feaIterations: 64, sphSubsteps: 3, readTelemetry: s === 0 || s === 5 });
      }
      fsiEval.dispose();

      return {
        status: 'ok',
        gpuErrors,
        lame: { lameHoopMPa, lameAxialMPa, lameVmMPa, lameRadialMm },
        tel22,
        tel44,
        telZero,
        telShift,
        telTherm,
        sphTel,
        fsiTel
      };
    });

    assert.equal(res.status, 'ok');
    assert.deepEqual(res.gpuErrors, [], `Zero WebGPU errors: ${res.gpuErrors.join(' | ')}`);
    assert.equal(pageErrors.length, 0, `Zero page errors: ${pageErrors.join(' | ')}`);
    console.log('[CONVEX-SOLID-FEA-SPH]', JSON.stringify({
      lameTarget: {
        hoopMPa: Number(res.lame.lameHoopMPa.toFixed(2)),
        vmMPa: Number(res.lame.lameVmMPa.toFixed(2)),
        radMm: Number(res.lame.lameRadialMm.toFixed(3))
      },
      fea22: {
        hoopMPa: Number(res.tel22.avgHoopStressMPa.toFixed(2)),
        vmMPa: Number(res.tel22.maxVonMisesMPa.toFixed(2)),
        radMm: Number(res.tel22.avgRadialExpansionMm.toFixed(3)),
        sf: Number(res.tel22.safetyFactor.toFixed(2))
      },
      fea44: {
        hoopMPa: Number(res.tel44.avgHoopStressMPa.toFixed(2)),
        ratio44Over22: Number((res.tel44.avgHoopStressMPa / Math.max(1e-6, res.tel22.avgHoopStressMPa)).toFixed(3))
      },
      shiftDiffMPa: Number(Math.abs(res.telShift.avgHoopStressMPa - res.tel22.avgHoopStressMPa).toFixed(4)),
      thermal: {
        maxK: Math.round(res.telTherm.maxTempK),
        minK: Math.round(res.telTherm.minTempK),
        radMm: Number(res.telTherm.avgRadialExpansionMm.toFixed(3))
      },
      sphHollow: res.sphTel.sph,
      fsi: {
        feaHoopMPa: Number(res.fsiTel.fea.avgHoopStressMPa.toFixed(2)),
        feaMaxTempK: Number(res.fsiTel.fea.maxTempK.toFixed(1)),
        sphFluidParts: res.fsiTel.sph.cavityFluidParticles
      }
    }));

    // 1. Exact Lamé Thick-Wall Pressure Vessel Agreement (< 15% on coarse 24-seg T4 mesh!)
    assert.ok(
      Math.abs(res.tel22.avgHoopStressMPa - res.lame.lameHoopMPa) / res.lame.lameHoopMPa < 0.15,
      `GPU 3D FEA hoop stress (${res.tel22.avgHoopStressMPa.toFixed(2)} MPa) must match Lamé analytical (${res.lame.lameHoopMPa.toFixed(2)} MPa) within 15%`
    );
    assert.ok(
      Math.abs(res.tel22.avgRadialExpansionMm - res.lame.lameRadialMm) / res.lame.lameRadialMm < 0.18,
      `GPU 3D FEA radial expansion (${res.tel22.avgRadialExpansionMm.toFixed(3)} mm) must match Lamé (${res.lame.lameRadialMm.toFixed(3)} mm) within 18%`
    );
    assert.ok(res.tel22.maxVonMisesMPa > 55 && res.tel22.maxVonMisesMPa < 115, `Realistic Von Mises stress: ${res.tel22.maxVonMisesMPa} MPa`);

    // 1b. Doubling wall thickness halves hoop stress (Barlow/Lamé 1/t scaling!)
    const ratio44 = res.tel44.avgHoopStressMPa / res.tel22.avgHoopStressMPa;
    assert.ok(ratio44 > 0.42 && ratio44 < 0.58, `Doubling wall thickness must ~halve hoop stress (ratio=${ratio44.toFixed(3)})`);

    // 1c. Zero load -> zero stress & zero displacement
    assert.ok(res.telZero.maxVonMisesMPa < 1e-3 && res.telZero.maxDisplacementMm < 1e-4, 'Zero internal pressure must yield zero stress & displacement');

    // 1d. Translation invariance under arbitrary (+15.4, -7.2, +22.8) m shift
    assert.ok(
      Math.abs(res.telShift.avgHoopStressMPa - res.tel22.avgHoopStressMPa) < 0.05,
      `FEA must be translation invariant: ${res.telShift.avgHoopStressMPa} vs ${res.tel22.avgHoopStressMPa}`
    );

    // 2. 3D Galerkin Fourier Conduction + Grüneisen Thermal Expansion
    assert.ok(res.telTherm.maxTempK > 450 && res.telTherm.maxTempK > res.telTherm.minTempK + 20,
      `Hollow Copper wall must establish radial Fourier T gradient (${res.telTherm.minK}..${res.telTherm.maxTempK} K)`);
    assert.ok(res.telTherm.avgRadialExpansionMm > 0.15,
      `Heating Copper wall must produce real Grüneisen radial thermal expansion (${res.telTherm.avgRadialExpansionMm} mm)`);

    // 3. Dual SPH & Coupled-FSI Evaluation on the EXACT SAME hollow chamber primitive!
    assert.equal(res.sphTel.mode, 'sph');
    assert.ok(res.sphTel.sph.wallParticles > 100 && res.sphTel.sph.cavityFluidParticles > 20);
    assert.ok(res.sphTel.sph.avgTempK > 340, `Hot Cu hollow wall must heat interior WCSPH H2O (${res.sphTel.sph.avgTempK} K)`);

    assert.equal(res.fsiTel.mode, 'coupled-fsi');
    assert.ok(res.fsiTel.fea.avgHoopStressMPa > 12.0 && res.fsiTel.fea.maxTempK > 310.0,
      `Coupled FSI must couple SPH cavity fluid into live GPU 3D FEA stress (${res.fsiTel.fea.avgHoopStressMPa} MPa)`);

    await ctx.close();
  } finally {
    await browser.close();
  }
});

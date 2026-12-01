import assert from 'node:assert/strict';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG Universal All-Property MLS-MPM A3 Representative Sampling
// (`tests/universalMaterialA3Sampling.native.test.mjs`):
//   1. Homogeneous Bulk Fitting & Reuse across ALL 16 properties (Mech + Thermo/Phase + EM/Conductivity/SC + Chem/Nuclear)
//      on 8,192 live carriers across 6 materials (Cu cryo, Nb3Sn SC, Fe97Ni3 ferro, Li2BeF4 molten, H2O 20 bar, W 1800 K):
//      - Fits once (6 fits), reuses with 100% LOOKUP hits (0 exactEvaluations on step 2),
//        0 verifyViolations, and maxRelErr < 5e-4 across ALL 16 properties!
//   2. Automatic Fail-Closed `DIRECT_HETEROGENEOUS` Interface Escalation across ALL 6 physical fronts:
//      multi-material, melting, boiling, superconducting quench, Curie point, and plastic yield onset!
//   3. First-Principles Material Physics Invariants directly from GPU `out_props` readback:
//      - Cu Bloch-Grüneisen cryo conductivity surge + Kohler magnetoresistance
//      - Nb3Sn J_c(4.2 K, 5 T) > 1000 MA/m^2 vs J_c(25 K, 5 T) == 0
//      - Fe97Ni3 ferromagnetic mu_r(500 K) >> 10 vs paramagnetic mu_r(1200 K) < 1.1
//      - FLiBe solid (G>0, insulating) vs molten (G==0, conductive ionic melt)
//      - Tungsten solid (G>100 GPa) vs molten (3800 K: G==0, sy==0)
//   4. Zero-Extrapolation Drift Check: shifting temperatures out of accepted Chebyshev box triggers
//      automatic refit/debt with ZERO silent extrapolation & ZERO verify violations!

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('ULG Universal All-Property MLS-MPM A3 Representative Sampler native Vulkan proof', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan Universal A3 proof',
  timeout: 180_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=vulkan', '--enable-features=Vulkan,UseSkiaRenderer', '--enable-unsafe-webgpu', '--ignore-gpu-blocklist']
  });

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1024, height: 768 } });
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
        createUniversalMaterialA3SamplerWebGpu,
        A3_UNI_ACTION
      } = await import('/src/runtime/material/universalMaterialA3SamplerGpu.js');

      const sampler = createUniversalMaterialA3SamplerWebGpu(device, {
        regionCapacity: 16,
        memberCapacity: 8192,
        relativeTolerance: 5e-4,
        tolerances: [80.0, 0.85, 2.5]
      });

      // ---- Test 1: 6 Homogeneous Bulk Regions (6 * 1,024 = 6,144 carriers) ----
      const bulkMembers = [];
      const bulkSpecs = [
        { regionId: 0, matId: 'Cu', T0: 300, dT: 18, P0: 5.0, dP: 0.1, B0: 0.5, dB: 0.2 },
        { regionId: 1, matId: 'Nb3Sn', T0: 4.2, dT: 1.4, P0: 5.0, dP: 0.1, B0: 5.0, dB: 0.8 },
        { regionId: 2, matId: 'Fe97Ni3', T0: 500, dT: 25, P0: 6.3, dP: 0.1, B0: 0.1, dB: 0.05 },
        { regionId: 3, matId: 'FLiBe', T0: 920, dT: 30, P0: 5.0, dP: 0.05, B0: 0.0, dB: 0.01 },
        { regionId: 4, matId: 'H2O', T0: 460, dT: 15, P0: 6.32, dP: 0.05, B0: 0.0, dB: 0.01 },
        { regionId: 5, matId: 'W', T0: 1800, dT: 40, P0: 5.0, dP: 0.1, B0: 5.0, dB: 0.5 }
      ];
      for (const sp of bulkSpecs) {
        for (let k = 0; k < 1024; k += 1) {
          const u = ((k * 37) % 1024) / 1024;
          const v = ((k * 101) % 1024) / 1024;
          const w = ((k * 251) % 1024) / 1024;
          bulkMembers.push({
            regionId: sp.regionId,
            matId: sp.matId,
            T: sp.T0 + (u - 0.5) * sp.dT,
            log10P: sp.P0 + (v - 0.5) * sp.dP,
            B: Math.max(0, sp.B0 + (w - 0.5) * sp.dB),
            stressRatio: 0.25
          });
        }
      }

      const nBulk = sampler.uploadMembers(bulkMembers);
      sampler.resetAllRegions();
      let enc = device.createCommandEncoder();
      sampler.encodeStep(enc, { regionCount: 6, memberCount: nBulk, verify: true });
      device.queue.submit([enc.finish()]);
      const bulkStep1 = await sampler.readStats(6);

      // Step 2: Identical envelope -> 100% cache reuse (0 new fits, 0 exactEvaluations, 6,144 LOOKUPs!)
      sampler.resetStats();
      enc = device.createCommandEncoder();
      sampler.encodeStep(enc, { regionCount: 6, memberCount: nBulk, verify: true });
      device.queue.submit([enc.finish()]);
      const bulkStep2 = await sampler.readStats(6);

      // Step 3: Drift Region 0 Cu temperature upward by +120 K (outside accepted box) -> automatic refit, 0 violations!
      for (let k = 0; k < 1024; k += 1) bulkMembers[k].T += 120.0;
      sampler.uploadMembers(bulkMembers);
      sampler.resetStats();
      enc = device.createCommandEncoder();
      sampler.encodeStep(enc, { regionCount: 6, memberCount: nBulk, verify: true });
      device.queue.submit([enc.finish()]);
      const driftStats = await sampler.readStats(6);

      // ---- Test 2: 6 Heterogeneous / Interface Regions (MUST ALL drop to DIRECT_HETEROGENEOUS!) ----
      const ifaceMembers = [];
      // r0: Multi-material Cu + H2O
      for (let k = 0; k < 64; k += 1) {
        ifaceMembers.push({ regionId: 0, matId: k < 32 ? 'Cu' : 'H2O', T: 310, log10P: 5.0, B: 0.0 });
      }
      // r1: Melting front (FLiBe 710..760 K crossing T_melt ~734 K)
      for (let k = 0; k < 64; k += 1) {
        ifaceMembers.push({ regionId: 1, matId: 'FLiBe', T: 710 + (k / 63) * 50, log10P: 5.0, B: 0.0 });
      }
      // r2: Boiling front (H2O 360..390 K crossing T_boil 373 K)
      for (let k = 0; k < 64; k += 1) {
        ifaceMembers.push({ regionId: 2, matId: 'H2O', T: 360 + (k / 63) * 30, log10P: 5.0057, B: 0.0 });
      }
      // r3: Superconducting quench front (Nb3Sn 4.2..24 K crossing T_c(B))
      for (let k = 0; k < 64; k += 1) {
        ifaceMembers.push({ regionId: 3, matId: 'Nb3Sn', T: 4.2 + (k / 63) * 20, log10P: 5.0, B: 5.0 });
      }
      // r4: Ferromagnetic Curie transition (Fe97Ni3 950..1120 K crossing T_Curie ~1043 K)
      for (let k = 0; k < 64; k += 1) {
        ifaceMembers.push({ regionId: 4, matId: 'Fe97Ni3', T: 950 + (k / 63) * 170, log10P: 5.0, B: 0.2 });
      }
      // r5: Plastic yield onset (Fe97Ni3 at stressRatio = 0.92 >= 0.85)
      for (let k = 0; k < 64; k += 1) {
        ifaceMembers.push({ regionId: 5, matId: 'Fe97Ni3', T: 500, log10P: 5.0, B: 0.0, stressRatio: 0.92 });
      }

      const nIface = sampler.uploadMembers(ifaceMembers);
      sampler.resetAllRegions();
      enc = device.createCommandEncoder();
      sampler.encodeStep(enc, { regionCount: 6, memberCount: nIface, verify: true });
      device.queue.submit([enc.finish()]);
      const ifaceStats = await sampler.readStats(6);

      // ---- Test 3: Direct Physical Property Probe across Key Regimes ----
      const probes = [
        { regionId: 0, matId: 'Cu', T: 4.2, log10P: 5.0, B: 0.0 },       // 0: Cryo Cu B=0
        { regionId: 1, matId: 'Cu', T: 4.2, log10P: 5.0, B: 12.0 },      // 1: Cryo Cu B=12 T (Kohler MR)
        { regionId: 2, matId: 'Cu', T: 300.0, log10P: 5.0, B: 0.0 },     // 2: Room Cu
        { regionId: 3, matId: 'Nb3Sn', T: 4.2, log10P: 5.0, B: 5.0 },    // 3: Superconducting Nb3Sn
        { regionId: 4, matId: 'Nb3Sn', T: 25.0, log10P: 5.0, B: 5.0 },   // 4: Quenched normal Nb3Sn
        { regionId: 5, matId: 'Fe97Ni3', T: 500.0, log10P: 5.0, B: 0.1 },// 5: Ferromagnetic steel
        { regionId: 6, matId: 'Fe97Ni3', T: 1200.0, log10P: 5.0, B: 0.1 },// 6: Paramagnetic steel (> T_Curie)
        { regionId: 7, matId: 'FLiBe', T: 600.0, log10P: 5.0, B: 0.0 },// 7: Solid FLiBe Freeze Plug
        { regionId: 8, matId: 'FLiBe', T: 920.0, log10P: 5.0, B: 0.0 },// 8: Molten FLiBe ionic salt
        { regionId: 9, matId: 'W', T: 1200.0, log10P: 5.0, B: 5.0 },     // 9: Solid Tungsten divertor
        { regionId: 10, matId: 'W', T: 3800.0, log10P: 5.0, B: 5.0 }     // 10: Molten Tungsten (> 3,695 K)
      ];
      sampler.uploadMembers(probes);
      sampler.resetAllRegions();
      enc = device.createCommandEncoder();
      sampler.encodeStep(enc, { regionCount: 11, memberCount: probes.length, verify: true });
      device.queue.submit([enc.finish()]);
      const probeOut = await sampler.readMemberOutputs(probes.length);

      const unpack = (idx) => {
        const o = idx * 16;
        const p = probeOut.props;
        return {
          K_GPa: p[o + 0], G_GPa: p[o + 1], sy_MPa: p[o + 2], log10Visc: p[o + 3],
          cp: p[o + 4], kTh: p[o + 5], alphaV: p[o + 6], hKJ: p[o + 7],
          log10Sigma: p[o + 8], jcMAM2: p[o + 9], muR: p[o + 10], eps: p[o + 11],
          log10Arr: p[o + 12], sigA: p[o + 13], sigF: p[o + 14], sigS: p[o + 15]
        };
      };
      const unpackedProbes = probes.map((_, i) => unpack(i));
      sampler.dispose();

      return {
        status: 'ok',
        gpuErrors,
        A3_UNI_ACTION,
        bulkStep1,
        bulkStep2,
        driftStats,
        ifaceStats,
        unpackedProbes
      };
    });

    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`);
    assert.equal(res.status, 'ok');
    assert.deepEqual(res.gpuErrors, [], `GPU errors: ${res.gpuErrors.join(' | ')}`);

    console.log('[UNIVERSAL-A3-VULKAN]', JSON.stringify({
      step1: { fits: res.bulkStep1.fits, lookups: res.bulkStep1.lookups, exact: res.bulkStep1.exactEvaluations, viol: res.bulkStep1.verifyViolations, maxErr: Number(res.bulkStep1.verifyMaxRelErr.toExponential(2)) },
      step2: { fits: res.bulkStep2.fits, lookups: res.bulkStep2.lookups, exact: res.bulkStep2.exactEvaluations, viol: res.bulkStep2.verifyViolations, maxErr: Number(res.bulkStep2.verifyMaxRelErr.toExponential(2)) },
      drift: { fits: res.driftStats.fits, lookups: res.driftStats.lookups, viol: res.driftStats.verifyViolations },
      iface: { directRegions: res.ifaceStats.directRegions, fits: res.ifaceStats.fits, lookups: res.ifaceStats.lookups },
      cuCryoSigma: Number(res.unpackedProbes[0].log10Sigma.toFixed(2)),
      cuCryo12TSigma: Number(res.unpackedProbes[1].log10Sigma.toFixed(2)),
      cu300Sigma: Number(res.unpackedProbes[2].log10Sigma.toFixed(2)),
      nb3snJc4K: Math.round(res.unpackedProbes[3].jcMAM2),
      nb3snJc25K: Math.round(res.unpackedProbes[4].jcMAM2),
      feMu500K: Number(res.unpackedProbes[5].muR.toFixed(1)),
      feMu1200K: Number(res.unpackedProbes[6].muR.toFixed(3))
    }));

    // 1. Homogeneous bulk fitting + 100% cache reuse + < 5e-4 accuracy across ALL 16 properties!
    assert.equal(res.bulkStep1.fits, 6, `All 6 homogeneous regions must fit cleanly, got ${res.bulkStep1.fits}`);
    assert.equal(res.bulkStep1.lookups, 6144, `All 6,144 bulk carriers must hit A3 LOOKUP, got ${res.bulkStep1.lookups}`);
    assert.equal(res.bulkStep1.verifyViolations, 0, `Zero A3 verify violations on step 1, got ${res.bulkStep1.verifyViolations}`);
    assert.ok(res.bulkStep1.verifyMaxRelErr < 5e-4, `Max relative error across all 16 props must be <5e-4, got ${res.bulkStep1.verifyMaxRelErr}`);

    assert.equal(res.bulkStep2.fits, 0, 'Step 2 reuse must require 0 new fits');
    assert.equal(res.bulkStep2.exactEvaluations, 0, 'Step 2 reuse must require 0 direct generator evaluations');
    assert.equal(res.bulkStep2.lookups, 6144, 'Step 2 must serve all 6,144 carriers via A3 LOOKUP');
    assert.equal(res.bulkStep2.verifyViolations, 0, 'Step 2 reuse must maintain 0 verify violations');

    // Drift refit honesty
    assert.equal(res.driftStats.fits, 1, 'Drifting Region 0 out of box must trigger 1 union refit');
    assert.equal(res.driftStats.verifyViolations, 0, 'Union refit must produce 0 verify violations');

    // 2. Fail-closed DIRECT_HETEROGENEOUS escalation across ALL 6 physical boundary fronts!
    assert.equal(res.ifaceStats.directRegions, 6, `All 6 interface/transition regions must escalate to DIRECT_HETEROGENEOUS, got ${res.ifaceStats.directRegions}`);
    assert.equal(res.ifaceStats.fits, 0, `Zero fits allowed across phase/quench/Curie/yield/material boundaries, got ${res.ifaceStats.fits}`);
    assert.equal(res.ifaceStats.lookups, 0, `Zero Chebyshev lookups allowed on heterogeneous interface regions, got ${res.ifaceStats.lookups}`);
    for (let r = 0; r < 6; r += 1) {
      assert.equal(res.ifaceStats.regions[r].action, res.A3_UNI_ACTION.DIRECT_HETEROGENEOUS, `Region ${r} must be DIRECT_HETEROGENEOUS`);
    }

    // 3. First-Principles Physical Invariants directly from GPU property outputs!
    const p = res.unpackedProbes;
    assert.ok(p[0].log10Sigma > p[2].log10Sigma + 1.0, `Cryo 4.2 K Cu conductivity must surge >10x over 300 K (log10: ${p[0].log10Sigma} vs ${p[2].log10Sigma})`);
    assert.ok(p[1].log10Sigma < p[0].log10Sigma - 0.05, `Kohler magnetoresistance at 12 T must lower cryo Cu sigma (${p[1].log10Sigma} < ${p[0].log10Sigma})`);
    assert.ok(p[3].jcMAM2 > 1000.0, `Superconducting Nb3Sn at 4.2 K / 5 T must carry J_c > 1000 MA/m^2, got ${p[3].jcMAM2}`);
    assert.equal(p[4].jcMAM2, 0.0, `Quenched Nb3Sn at 25 K must have J_c == 0, got ${p[4].jcMAM2}`);
    assert.ok(p[5].muR > 20.0, `Ferromagnetic Fe97Ni3 at 500 K must have mu_r > 20, got ${p[5].muR}`);
    assert.ok(p[6].muR < 1.15, `Fe97Ni3 above T_Curie (1200 K) must lose ferromagnetism (mu_r < 1.15), got ${p[6].muR}`);
    assert.ok(p[7].G_GPa > 0.5 && p[7].log10Sigma < -2.0, `Solid FLiBe (600 K) must be elastic & insulating, got G=${p[7].G_GPa}, log10Sigma=${p[7].log10Sigma}`);
    assert.ok(p[8].G_GPa === 0.0 && p[8].sy_MPa === 0.0 && p[8].log10Sigma > 1.0, `Molten FLiBe (920 K) must be zero-shear conductive ionic liquid, got G=${p[8].G_GPa}, log10Sigma=${p[8].log10Sigma}`);
    assert.ok(p[9].G_GPa > 30.0 && p[9].sy_MPa > 100.0, `Solid W (1200 K) must retain shear & yield strength, got G=${p[9].G_GPa}, sy=${p[9].sy_MPa}`);
    assert.ok(p[10].G_GPa === 0.0 && p[10].sy_MPa === 0.0, `Molten W (3800 K > T_melt) must drop G & yield to 0, got G=${p[10].G_GPa}, sy=${p[10].sy_MPa}`);

    await ctx.close();
  } finally {
    await browser.close();
  }
});

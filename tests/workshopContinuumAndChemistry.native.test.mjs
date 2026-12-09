import assert from 'node:assert/strict';
import test from 'node:test';

// Native Vulkan WebGPU Proof for ULG Canonical Workshop Continuum, Gate 2 Chemistry,
// and Long-Horizon (>= 10 s) First-Principles Emergent Machines
// (`tests/workshopContinuumAndChemistry.native.test.mjs`).
//
// Each top-level test corresponds 1:1 to a formal `.icc/completion-oracles.yaml` criterion
// so `bin/icc test-execution-oracle` can emit clean-HEAD receipts individually via
// `--test-name-pattern`:
//   1. workshop-continuum-deformation-melting
//   2. workshop-gate2-chemistry-reactions
//   3. workshop-long-horizon-emergent-machines

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = process.env.ULG_WORKSHOP_BASE_URL || 'https://127.0.0.1:5173/';
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

async function withWorkshopVulkanPage(fn) {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--use-angle=vulkan',
      '--enable-features=Vulkan,UseSkiaRenderer',
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist'
    ]
  });
  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const pageErrors = [];
    page.on('pageerror', (e) => pageErrors.push(String(e).slice(0, 400)));
    await page.goto(`${BASE_URL}workshop.html`, { waitUntil: 'load', timeout: 60_000 });
    const result = await fn(page);
    assert.equal(pageErrors.length, 0, `Unexpected page errors: ${pageErrors.join('; ')}`);
    await ctx.close();
    return result;
  } finally {
    await browser.close();
  }
}

test('workshop-continuum-deformation-melting: ductile Cu vs brittle SiO2 fracture, Stefan Sn melt puddle + 3D melt field + Cryo refreeze, and rigid support collapse', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan continuum proof',
  timeout: 240_000
}, async () => {
  const res = await withWorkshopVulkanPage((page) => page.evaluate(async () => {
    let adapter = null;
    for (let i = 0; i < 8 && !adapter; i += 1) {
      adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) await new Promise((r) => setTimeout(r, 200));
    }
    if (!adapter) return { status: 'unsupported' };
    const device = await adapter.requestDevice();
    const gpuErrors = [];
    device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

    const { buildWorkshopPresets, normalizeWorkshopAssembly } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
    const { createWorkshopMultiphysicsSessionWebGpu } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

    async function runImpact(material) {
      const asm = normalizeWorkshopAssembly({
        id: `impact-${material}`,
        environment: 'earth_lab',
        parts: [
          {
            id: 'slab',
            shape: 'Box',
            material,
            pos: [0, 0.42, 0],
            scale: [0.22, 0.14, 0.22],
            initVel: [0, -14.0, 0],
            continuum: true
          }
        ]
      });
      const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm, { gridDims: [20, 16, 20] });
      let tel = null;
      try {
        for (let s = 0; s < 24; s += 1) {
          tel = await sess.step(1 / 60, { readTelemetry: s === 23 });
        }
      } finally {
        sess.dispose();
      }
      return tel.mpm;
    }

    // 1. Ductile Cu vs Brittle SiO2 high-velocity impact (Gate 1-2 Pugh/Pettifor fracture & J2 plasticity)
    const cuImpact = await runImpact('Cu');
    const sio2Impact = await runImpact('SiO2');

    // 2. Reversible Stefan Melting (Torch -> Sn molten puddle slump + GPU 3D melt isosurface field -> Cryo refreeze!)
    const snColumnAsm = normalizeWorkshopAssembly({
      id: 'sn-stefan-column',
      environment: 'earth_lab',
      parts: [
        {
          id: 'sn-col',
          shape: 'Box',
          material: 'Sn',
          pos: [0, 0.44, 0],
          scale: [0.16, 0.36, 0.16],
          continuum: true
        }
      ]
    });
    const snSess = createWorkshopMultiphysicsSessionWebGpu(device, snColumnAsm, { gridDims: [20, 16, 20] });
    let snSolid = null;
    let snMolten = null;
    let snRefrozen = null;
    let nonZeroMeltVoxels = 0;
    try {
      for (let s = 0; s < 10; s += 1) {
        snSolid = await snSess.step(1 / 60, { readTelemetry: s === 9 });
      }
      // Interactive Torch aimed at the 535 kg Sn column (delivers >= 110 kJ/kg across Stefan dh_fus!)
      snSess.setInteraction({ mode: 2, bodyIdx: -1, pos: [0, 0.36, 0], strength: 7.5e7, radius: 0.70 });
      for (let s = 0; s < 54; s += 1) {
        snMolten = await snSess.step(1 / 60, { readTelemetry: s === 53 });
      }
      // Sample live GPU 3D molten isosurface scalar field (`world.mpmMeltFieldBuf`) directly!
      const meltBytes = snSess.world.mpmMeltFieldBuf.size;
      const rbMelt = device.createBuffer({ size: meltBytes, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
      const enc = device.createCommandEncoder();
      enc.copyBufferToBuffer(snSess.world.mpmMeltFieldBuf, 0, rbMelt, 0, meltBytes);
      device.queue.submit([enc.finish()]);
      await rbMelt.mapAsync(1);
      const meltF32 = new Float32Array(rbMelt.getMappedRange().slice(0));
      rbMelt.unmap();
      rbMelt.destroy();
      for (let i = 0; i < meltF32.length; i += 4) {
        if (meltF32[i] > 0.05) nonZeroMeltVoxels += 1;
      }
      // Interactive Cryo jet to refreeze the molten Sn puddle reversibly back into solid phase!
      snSess.setInteraction({ mode: 3, bodyIdx: -1, pos: [0, 0.15, 0], strength: 8.5e7, radius: 0.95 });
      for (let s = 0; s < 64; s += 1) {
        snRefrozen = await snSess.step(1 / 60, { readTelemetry: s === 63 });
      }
    } finally {
      snSess.dispose();
    }

    // 3. Rigid-to-MPM Melting & Gravity Collapse on Support Removal (`mpm_spawn_melted_rigid`)
    const collapseAsm = normalizeWorkshopAssembly({
      id: 'rigid-sn-support-collapse',
      environment: 'earth_lab',
      parts: [
        { id: 'sn-pillar', shape: 'Box', material: 'Sn', pos: [0, 0.25, 0], scale: [0.14, 0.25, 0.14], isStatic: true },
        { id: 'fe-block', shape: 'Box', material: 'Fe', pos: [0, 0.62, 0], scale: [0.16, 0.12, 0.16], isStatic: false }
      ]
    });
    const colSess = createWorkshopMultiphysicsSessionWebGpu(device, collapseAsm, { gridDims: [20, 16, 20] });
    let colBefore = null;
    let colAfter = null;
    try {
      for (let s = 0; s < 18; s += 1) {
        colBefore = await colSess.step(1 / 60, { readTelemetry: s === 17 });
      }
      // Melt ONLY the rigid Sn support pillar (bodyIdx 0) via interactive Torch!
      colSess.setInteraction({ mode: 2, bodyIdx: 0, pos: [0, 0.25, 0], strength: 9.0e7, radius: 0.30 });
      for (let s = 0; s < 64; s += 1) {
        colAfter = await colSess.step(1 / 60, { readTelemetry: s === 63 });
      }
    } finally {
      colSess.dispose();
    }

    // 4. Two-Way Rigid-Body <-> MLS-MPM Molten Debris Interaction (`mpm_couple_rigid_voxels`):
    //    Torch electric-motor-cart front wheels into a molten Al MLS-MPM puddle, turn torch OFF,
    //    and verify the intact cart chassis physically interacts (buoyancy/drag + post-torch Fourier heat)
    //    while continuing to drive forward (+X) on its rear wheels!
    const cartPreset = buildWorkshopPresets().find((p) => p.id === 'electric-motor-cart');
    const cartSess = createWorkshopMultiphysicsSessionWebGpu(device, cartPreset, { gridDims: [20, 16, 20] });
    let cartInitX = 0;
    let cartTorchOff = null;
    let cartAfterCoast = null;
    let cartPeakMolten = 0;
    let cartPeakMoltenKg = 0;
    try {
      const t0 = await cartSess.step(1 / 60, { readTelemetry: true });
      cartInitX = t0.bodies[0]?.pos?.[0] ?? 0;
      let meltedAt = -1;
      for (let s = 1; s < 190; s += 1) {
        const read = (s % 4 === 0) || s === 189;
        if (meltedAt < 0 && s < 115) {
          const p = (cartTorchOff?.bodies?.[2]?.pos) || [0.50, 0.28, 0.0];
          cartSess.setInteraction({ mode: 2, bodyIdx: 2, pos: [p[0], p[1], p[2]], strength: 7.5e7, radius: 0.65 });
        } else {
          cartSess.setInteraction({ mode: 0, bodyIdx: -1, pos: [0, 0, 0], strength: 0, radius: 0.35 });
        }
        const tel = await cartSess.step(1 / 60, { readTelemetry: read });
        if (read && tel) {
          cartPeakMolten = Math.max(cartPeakMolten, tel.mpm?.moltenCount || 0);
          cartPeakMoltenKg = Math.max(cartPeakMoltenKg, tel.mpm?.moltenMassKg || 0);
          if (meltedAt < 0 && (tel.bodies[2]?.intactFrac ?? 1) < 0.05) {
            meltedAt = s;
            cartTorchOff = tel;
          }
          if (meltedAt < 0) cartTorchOff = tel;
          cartAfterCoast = tel;
        }
      }
    } finally {
      cartSess.dispose();
    }

    device.destroy();
    return {
      status: 'ok',
      gpuErrors,
      cuImpact,
      sio2Impact,
      snSolid: snSolid.mpm,
      snMolten: snMolten.mpm,
      snRefrozen: snRefrozen.mpm,
      nonZeroMeltVoxels,
      colBefore: {
        snIntact: colBefore.bodies[0]?.intactFrac,
        feY: colBefore.bodies[1]?.pos?.[1],
        mpmMolten: colBefore.mpm?.moltenCount
      },
      colAfter: {
        snIntact: colAfter.bodies[0]?.intactFrac,
        snTempK: colAfter.bodies[0]?.tempK,
        feY: colAfter.bodies[1]?.pos?.[1],
        mpmMolten: colAfter.mpm?.moltenCount,
        mpmMoltenKg: colAfter.mpm?.moltenMassKg
      },
      cartMelt: {
        frontIntact: cartAfterCoast?.bodies?.[2]?.intactFrac ?? 1,
        peakMolten: cartPeakMolten,
        peakMoltenKg: cartPeakMoltenKg,
        frameDxM: (cartAfterCoast?.bodies?.[0]?.pos?.[0] ?? cartInitX) - cartInitX,
        frameY: cartAfterCoast?.bodies?.[0]?.pos?.[1] ?? 0,
        frameTempAtTorchOffK: cartTorchOff?.bodies?.[0]?.tempK ?? 300,
        frameTempAfterCoastK: cartAfterCoast?.bodies?.[0]?.tempK ?? 300,
        mpmKeJ: cartAfterCoast?.mpm?.kineticEnergyJ ?? 0
      }
    };
  }));

  assert.equal(res.status, 'ok', 'WebGPU Vulkan device must be available');
  assert.equal(res.gpuErrors.length, 0, `Uncaptured WebGPU errors: ${res.gpuErrors.join('; ')}`);

  console.log('[workshop-continuum-proof]', JSON.stringify({
    cuImpact: { act: res.cuImpact.activeCount, ep: +res.cuImpact.maxEqPlastic.toFixed(4), frac: res.cuImpact.fracturedCount },
    sio2Impact: { act: res.sio2Impact.activeCount, ep: +res.sio2Impact.maxEqPlastic.toFixed(4), frac: res.sio2Impact.fracturedCount },
    snSolid: { molt: res.snSolid.moltenCount, y: +res.snSolid.body0Com[1].toFixed(3), T: +res.snSolid.maxTempK.toFixed(1) },
    snMolten: { molt: res.snMolten.moltenCount, kg: +res.snMolten.moltenMassKg.toFixed(1), y: +res.snMolten.body0Com[1].toFixed(3), T: +res.snMolten.maxTempK.toFixed(1), meltVox: res.nonZeroMeltVoxels },
    snRefrozen: { molt: res.snRefrozen.moltenCount, kg: +res.snRefrozen.moltenMassKg.toFixed(1), T: +res.snRefrozen.maxTempK.toFixed(1) },
    collapse: { before: res.colBefore, after: res.colAfter },
    cartMelt: {
      frontIntact: res.cartMelt.frontIntact,
      peakMolten: res.cartMelt.peakMolten,
      peakMoltenKg: +res.cartMelt.peakMoltenKg.toFixed(1),
      frameDxM: +res.cartMelt.frameDxM.toFixed(4),
      frameY: +res.cartMelt.frameY.toFixed(3),
      dTPostTorchK: +(res.cartMelt.frameTempAfterCoastK - res.cartMelt.frameTempAtTorchOffK).toFixed(2)
    }
  }));

  // 1. Ductile Cu plasticity vs Brittle SiO2 Pugh/Pettifor fracture
  assert.ok(res.cuImpact.activeCount > 0 && res.sio2Impact.activeCount > 0, 'Both continuum impact slabs must be active');
  assert.ok(res.cuImpact.maxEqPlastic > 0.005, `Expected ductile Cu J2 plastic strain > 0.005 (got ${res.cuImpact.maxEqPlastic})`);
  assert.ok(res.sio2Impact.fracturedCount > 0, `Expected brittle SiO2 continuum fracture > 0 (got ${res.sio2Impact.fracturedCount})`);
  assert.ok(
    res.sio2Impact.fracturedCount > res.cuImpact.fracturedCount,
    `Brittle SiO2 must fracture more than ductile Cu under identical impact! SiO2=${res.sio2Impact.fracturedCount}, Cu=${res.cuImpact.fracturedCount}`
  );

  // 2. Reversible Stefan Sn melting, gravity puddle slump, GPU 3D melt field, and Cryo refreeze
  assert.equal(res.snSolid.moltenCount, 0, `Ambient Sn column must start solid (got moltenCount=${res.snSolid.moltenCount})`);
  assert.ok(
    res.snSolid.body0Com[1] > 0.25 && res.snSolid.body0Com[1] < 0.55,
    `Solid Sn column must rest stably on the y=0 floor without catapulting (got solidY=${res.snSolid.body0Com[1]})`
  );
  assert.ok(res.snMolten.moltenCount > 0 && res.snMolten.moltenMassKg > 1.0, `Torch must melt Sn past Stefan T_melt (got moltenCount=${res.snMolten.moltenCount}, kg=${res.snMolten.moltenMassKg})`);
  assert.ok(
    res.snMolten.body0Com[1] < res.snSolid.body0Com[1] - 0.08,
    `Molten Sn column must slump under gravity! solidY=${res.snSolid.body0Com[1]}, moltenY=${res.snMolten.body0Com[1]}`
  );
  assert.ok(res.nonZeroMeltVoxels > 0, `3D GPU mpmMeltFieldBuf must contain live molten isosurface voxels (got ${res.nonZeroMeltVoxels})`);
  assert.equal(res.snRefrozen.moltenCount, 0, `Cryo jet must reversibly refreeze molten Sn back to solid (got moltenCount=${res.snRefrozen.moltenCount}, T=${res.snRefrozen.maxTempK})`);

  // 3. Rigid Sn pillar -> flowing MPM molten liquid -> Fe block gravity collapse
  assert.equal(res.colBefore.snIntact, 1, 'Sn support pillar must start intact');
  assert.ok(res.colBefore.feY > 0.54, `Fe block must rest solidly on Sn pillar before melting (got y=${res.colBefore.feY})`);
  assert.equal(res.colAfter.snIntact, 0, `Melted Sn pillar must transfer out of rigid phase (got intactFrac=${res.colAfter.snIntact}, T=${res.colAfter.snTempK})`);
  assert.ok(res.colAfter.mpmMolten >= 20 && res.colAfter.mpmMoltenKg > 1.0, `Melted rigid Sn pillar must spawn flowing MPM liquid particles (got count=${res.colAfter.mpmMolten}, kg=${res.colAfter.mpmMoltenKg})`);
  assert.ok(
    res.colAfter.feY < res.colBefore.feY - 0.30,
    `Fe block must drop cleanly under gravity once Sn support melts! beforeY=${res.colBefore.feY}, afterY=${res.colAfter.feY}`
  );

  // 4. Two-way rigid-body <-> MLS-MPM molten cart-wheel debris interaction (`mpm_couple_rigid_voxels`)
  assert.equal(res.cartMelt.frontIntact, 0, `Torched front-wheels must melt into MPM continuum (got intactFrac=${res.cartMelt.frontIntact})`);
  assert.ok(
    res.cartMelt.peakMolten >= 15 && res.cartMelt.peakMoltenKg > 5.0,
    `Melted cart wheels must spawn flowing molten MLS-MPM debris (got count=${res.cartMelt.peakMolten}, kg=${res.cartMelt.peakMoltenKg})`
  );
  assert.ok(
    res.cartMelt.frameDxM > 0.01 && res.cartMelt.frameY > 0.25 && res.cartMelt.frameY < 1.2,
    `Intact cart chassis must stay physically supported and keep advancing forward (+X) over molten debris! dx=${res.cartMelt.frameDxM}, y=${res.cartMelt.frameY}`
  );
  assert.ok(
    res.cartMelt.frameTempAfterCoastK > res.cartMelt.frameTempAtTorchOffK + 0.05,
    `Two-way rigid-MPM coupling must conduct real post-torch Fourier heat from molten wheel debris into the intact cart chassis! torchOff=${res.cartMelt.frameTempAtTorchOffK}K, afterCoast=${res.cartMelt.frameTempAfterCoastK}K`
  );
});

test('workshop-gate2-chemistry-reactions: Na+H2O, C+O2, 2Al+Fe2O3 thermite reactant depletion/gas/dH_rxn & Au+H2O inert control', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan Gate 2 chemistry proof',
  timeout: 240_000
}, async () => {
  const res = await withWorkshopVulkanPage((page) => page.evaluate(async () => {
    let adapter = null;
    for (let i = 0; i < 8 && !adapter; i += 1) {
      adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) await new Promise((r) => setTimeout(r, 200));
    }
    if (!adapter) return { status: 'unsupported' };
    const device = await adapter.requestDevice();
    const gpuErrors = [];
    device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

    const { buildWorkshopPresets, normalizeWorkshopAssembly } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
    const { createWorkshopMultiphysicsSessionWebGpu } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

    async function runChemCase(asm, steps = 28) {
      const sess = createWorkshopMultiphysicsSessionWebGpu(device, asm, { gridDims: [20, 16, 20] });
      let t0 = null;
      let tEnd = null;
      try {
        t0 = await sess.step(1 / 60, { readTelemetry: true });
        for (let s = 1; s < steps; s += 1) {
          tEnd = await sess.step(1 / 60, { readTelemetry: s === steps - 1 });
        }
      } finally {
        sess.dispose();
      }
      return {
        initMassKg: t0.mpm.totalMassKg,
        endMassKg: tEnd.mpm.totalMassKg,
        mpmMaxTempK: tEnd.mpm.maxTempK,
        mpmMoltenCount: tEnd.mpm.moltenCount,
        fvmPeakTempK: tEnd.fvmPeakTempK,
        fvmPeakPressurePa: tEnd.fvmPeakPressurePa,
        chemistry: tEnd.chemistry
      };
    }

    // 1. 2 Na + 2 H2O -> 2 NaOH + H2 (continuum Na submerged in H2O-filled SiO2 vessel)
    const naH2o = await runChemCase(normalizeWorkshopAssembly({
      id: 'chem-na-h2o',
      environment: 'earth_lab',
      parts: [
        { id: 'beaker-base', shape: 'Cylinder', material: 'SiO2', pos: [0, 0.04, 0], scale: [0.46, 0.04, 0.46], isStatic: true },
        { id: 'beaker', shape: 'Tube', material: 'SiO2', pos: [0, 0.46, 0], scale: [0.44, 0.40, 0.44], innerRadiusRatio: 0.78, cavityFill: 'h2o', isStatic: true },
        { id: 'na-chunk', shape: 'Box', material: 'Na', pos: [0, 0.34, 0], scale: [0.12, 0.12, 0.12], continuum: true }
      ]
    }), 28);

    // 2. C + O2 -> CO2 (hot continuum carbon oxidizing in earth_lab O2 air)
    const cO2 = await runChemCase(normalizeWorkshopAssembly({
      id: 'chem-c-o2',
      environment: 'earth_lab',
      parts: [
        { id: 'hearth', shape: 'Box', material: 'Al2O3', pos: [0, 0.04, 0], scale: [0.45, 0.04, 0.45], isStatic: true },
        { id: 'carbon', shape: 'Box', material: 'C', pos: [0, 0.24, 0], scale: [0.14, 0.14, 0.14], tempK: 1180, continuum: true }
      ]
    }), 28);

    // 3. 2 Al + Fe2O3 -> Al2O3 + 2 Fe (ignited solid-solid continuum thermite contact!)
    const thermite = await runChemCase(normalizeWorkshopAssembly({
      id: 'chem-thermite',
      environment: 'earth_lab',
      parts: [
        { id: 'crucible', shape: 'Box', material: 'Al2O3', pos: [0, 0.04, 0], scale: [0.50, 0.04, 0.50], isStatic: true },
        { id: 'al-powder', shape: 'Box', material: 'Al', pos: [-0.09, 0.22, 0], scale: [0.11, 0.11, 0.11], tempK: 1480, continuum: true },
        { id: 'fe2o3-powder', shape: 'Box', material: 'Fe2O3', pos: [0.09, 0.22, 0], scale: [0.11, 0.11, 0.11], tempK: 1480, continuum: true }
      ]
    }), 28);

    // 4. Inert Null Control: Au + H2O at ambient 300 K (must produce ZERO reaction!)
    const auH2o = await runChemCase(normalizeWorkshopAssembly({
      id: 'chem-au-h2o-inert',
      environment: 'earth_lab',
      parts: [
        { id: 'beaker-base', shape: 'Cylinder', material: 'SiO2', pos: [0, 0.04, 0], scale: [0.46, 0.04, 0.46], isStatic: true },
        { id: 'beaker', shape: 'Tube', material: 'SiO2', pos: [0, 0.46, 0], scale: [0.44, 0.40, 0.44], innerRadiusRatio: 0.78, cavityFill: 'h2o', isStatic: true },
        { id: 'au-chunk', shape: 'Box', material: 'Au', pos: [0, 0.34, 0], scale: [0.12, 0.12, 0.12], continuum: true }
      ]
    }), 28);

    device.destroy();
    return { status: 'ok', gpuErrors, naH2o, cO2, thermite, auH2o };
  }));

  assert.equal(res.status, 'ok', 'WebGPU Vulkan device must be available');
  assert.equal(res.gpuErrors.length, 0, `Uncaptured WebGPU errors: ${res.gpuErrors.join('; ')}`);

  console.log('[workshop-gate2-chemistry-proof]', JSON.stringify({
    naH2o: { rules: res.naH2o.chemistry.ruleCount, dm: +res.naH2o.chemistry.reactedMassKg.toFixed(4), gas: +res.naH2o.chemistry.gasEvolvedKg.toFixed(4), qJ: +res.naH2o.chemistry.heatReleasedJ.toExponential(2), m0: +res.naH2o.initMassKg.toFixed(2), m1: +res.naH2o.endMassKg.toFixed(2), pBar: +(res.naH2o.fvmPeakPressurePa / 1e5).toFixed(2), T: +res.naH2o.fvmPeakTempK.toFixed(1) },
    cO2: { rules: res.cO2.chemistry.ruleCount, dm: +res.cO2.chemistry.reactedMassKg.toFixed(4), gas: +res.cO2.chemistry.gasEvolvedKg.toFixed(4), qJ: +res.cO2.chemistry.heatReleasedJ.toExponential(2), m0: +res.cO2.initMassKg.toFixed(2), m1: +res.cO2.endMassKg.toFixed(2) },
    thermite: { rules: res.thermite.chemistry.ruleCount, dm: +res.thermite.chemistry.reactedMassKg.toFixed(4), qJ: +res.thermite.chemistry.heatReleasedJ.toExponential(2), maxT: +res.thermite.mpmMaxTempK.toFixed(1), molt: res.thermite.mpmMoltenCount },
    auH2o: { dm: res.auH2o.chemistry.reactedMassKg, gas: res.auH2o.chemistry.gasEvolvedKg, qJ: res.auH2o.chemistry.heatReleasedJ }
  }));

  // 1. Na + H2O -> NaOH + H2
  assert.ok(res.naH2o.chemistry.ruleCount > 0, 'Gate 2 must discover Na+H2O reaction rule');
  assert.ok(res.naH2o.chemistry.reactedMassKg > 0.01, `Na+H2O must consume Na mass (got ${res.naH2o.chemistry.reactedMassKg} kg)`);
  assert.ok(res.naH2o.chemistry.gasEvolvedKg > 1e-4, `Na+H2O must evolve H2 gas (got ${res.naH2o.chemistry.gasEvolvedKg} kg)`);
  assert.ok(res.naH2o.chemistry.heatReleasedJ > 1e4, `Na+H2O must release exothermic dH_rxn heat (got ${res.naH2o.chemistry.heatReleasedJ} J)`);
  assert.ok(res.naH2o.endMassKg < res.naH2o.initMassKg, `Na continuum mass must deplete honestly (init=${res.naH2o.initMassKg}, end=${res.naH2o.endMassKg})`);

  // 2. C + O2 -> CO2
  assert.ok(res.cO2.chemistry.reactedMassKg > 1e-3, `Hot C+O2 must consume carbon mass (got ${res.cO2.chemistry.reactedMassKg} kg)`);
  assert.ok(res.cO2.chemistry.gasEvolvedKg > 1e-3, `Hot C+O2 must evolve CO2 gas (got ${res.cO2.chemistry.gasEvolvedKg} kg)`);
  assert.ok(res.cO2.chemistry.heatReleasedJ > 1e4, `Hot C+O2 must release exothermic combustion heat (got ${res.cO2.chemistry.heatReleasedJ} J)`);
  assert.ok(res.cO2.endMassKg < res.cO2.initMassKg, `Carbon mass must deplete honestly (init=${res.cO2.initMassKg}, end=${res.cO2.endMassKg})`);

  // 3. 2 Al + Fe2O3 -> Al2O3 + 2 Fe
  assert.ok(res.thermite.chemistry.reactedMassKg > 0.01, `Thermite Al+Fe2O3 must consume reactant mass (got ${res.thermite.chemistry.reactedMassKg} kg)`);
  assert.ok(res.thermite.chemistry.heatReleasedJ > 1e5, `Thermite must release exothermic heat (got ${res.thermite.chemistry.heatReleasedJ} J)`);
  assert.ok(res.thermite.mpmMaxTempK > 1800, `Thermite exothermic heat must drive continuum past 1800 K (got ${res.thermite.mpmMaxTempK} K)`);
  assert.ok(res.thermite.mpmMoltenCount > 0, `Thermite must melt metallic product past T_melt (got moltenCount=${res.thermite.mpmMoltenCount})`);

  // 4. Inert Au + H2O null control
  assert.equal(res.auH2o.chemistry.reactedMassKg, 0, `Inert Au+H2O must consume 0 kg (got ${res.auH2o.chemistry.reactedMassKg})`);
  assert.equal(res.auH2o.chemistry.gasEvolvedKg, 0, `Inert Au+H2O must evolve 0 kg gas (got ${res.auH2o.chemistry.gasEvolvedKg})`);
  assert.equal(res.auH2o.chemistry.heatReleasedJ, 0, `Inert Au+H2O must release 0 J heat (got ${res.auH2o.chemistry.heatReleasedJ})`);
});

test('workshop-long-horizon-emergent-machines: >=10 s sustained Vulkan operation across emergent machines with zero pre-heated igniters', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan >=10 s long-horizon proof',
  timeout: 360_000
}, async () => {
  const tWall0 = Date.now();
  const res = await withWorkshopVulkanPage((page) => page.evaluate(async () => {
    let adapter = null;
    for (let i = 0; i < 8 && !adapter; i += 1) {
      adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) await new Promise((r) => setTimeout(r, 200));
    }
    if (!adapter) return { status: 'unsupported' };
    const device = await adapter.requestDevice();
    const gpuErrors = [];
    device.addEventListener('uncapturederror', (e) => gpuErrors.push(String(e.error?.message || e)));

    const { buildWorkshopPresets } = await import('/src/runtime/unified/workshopAssemblyCompiler.js');
    const { createWorkshopMultiphysicsSessionWebGpu } = await import('/src/runtime/unified/workshopMultiphysicsGpu.js');

    const presets = Object.fromEntries(buildWorkshopPresets().map((p) => [p.id, p]));
    const ic2PlugTempK = presets['two-stroke-engine'].parts.find((p) => p.id === 'ic2-plug-tip')?.tempK ?? null;
    const ic4PlugTempK = presets['four-stroke-engine'].parts.find((p) => p.id === 'ic4-spark')?.tempK ?? null;

    const machines = [
      'electric-motor-cart',
      'fission-reactor-turbine',
      'steam-piston-engine',
      'two-stroke-engine',
      'diesel-engine'
    ];
    const results = {};
    const TOTAL_STEPS = 600; // 600 * (1/60 s) = 10.00 s simulated physical time per machine!
    for (const id of machines) {
      const sess = createWorkshopMultiphysicsSessionWebGpu(device, presets[id], {
        gridDims: [20, 14, 20],
        substepsPerFrame: 2,
        ppfIterations: 10
      });
      let nanEvents = 0;
      let peakJ = 0;
      let peakB = 0;
      let peakFissionW = 0;
      let peakPBar = 0;
      let peakCombW = 0;
      let lastTel = null;
      try {
        for (let s = 0; s < TOTAL_STEPS; s += 1) {
          const doRead = (s === 0) || (s === 20) || (s % 120 === 119);
          const tel = await sess.step(1 / 60, { readTelemetry: doRead });
          if (doRead && tel) {
            lastTel = tel;
            peakJ = Math.max(peakJ, tel.emPeakJ || 0);
            peakB = Math.max(peakB, tel.emPeakBT || 0);
            peakFissionW = Math.max(peakFissionW, tel.nucFissionPowerW || 0);
            peakPBar = Math.max(peakPBar, (tel.fvmPeakPressurePa || 0) / 1e5);
            peakCombW = Math.max(peakCombW, tel.fvmCombustionPowerW || 0);
            const scalars = [
              tel.totalKeJ, tel.maxSpeedMS, tel.maxSolidTempK,
              tel.emPeakJ, tel.emPeakBT, tel.fvmPeakPressurePa, tel.fvmPeakTempK, tel.nucFissionPowerW
            ];
            for (const v of scalars) {
              if (!Number.isFinite(v)) nanEvents += 1;
            }
            for (const b of tel.bodies) {
              if (!b.pos.every(Number.isFinite) || !b.vel.every(Number.isFinite) || !Number.isFinite(b.tempK)) {
                nanEvents += 1;
              }
            }
          }
        }
      } finally {
        sess.dispose();
      }
      results[id] = {
        simTimeS: Number((lastTel?.simTimeS || 0).toFixed(3)),
        stepCount: lastTel?.stepCount || 0,
        nanEvents,
        peakJ: Number(peakJ.toFixed(1)),
        peakB: Number(peakB.toFixed(3)),
        peakFissionW: Number(peakFissionW.toExponential(2)),
        peakPBar: Number(peakPBar.toFixed(2)),
        peakCombW: Number(peakCombW.toFixed(1)),
        endMaxSpeedMS: Number((lastTel?.maxSpeedMS || 0).toFixed(3)),
        endMaxSolidTempK: Number((lastTel?.maxSolidTempK || 0).toFixed(1)),
        endKeJ: Number((lastTel?.totalKeJ || 0).toFixed(3))
      };
    }

    device.destroy();
    return { status: 'ok', gpuErrors, ic2PlugTempK, ic4PlugTempK, results };
  }));
  const wallSec = (Date.now() - tWall0) / 1000;

  assert.equal(res.status, 'ok', 'WebGPU Vulkan device must be available');
  assert.equal(res.gpuErrors.length, 0, `Uncaptured WebGPU errors: ${res.gpuErrors.join('; ')}`);
  console.log('[workshop-long-horizon-10s]', JSON.stringify({ wallSec: +wallSec.toFixed(2), ic2PlugTempK: res.ic2PlugTempK, ic4PlugTempK: res.ic4PlugTempK, results: res.results }));

  // Honest initial conditions: ZERO 1750 K pre-heated igniters!
  assert.ok(res.ic2PlugTempK >= 290 && res.ic2PlugTempK <= 320, `2-stroke spark plug must start ambient (~300 K), got ${res.ic2PlugTempK}`);
  assert.ok(res.ic4PlugTempK >= 290 && res.ic4PlugTempK <= 320, `4-stroke spark plug must start ambient (~300 K), got ${res.ic4PlugTempK}`);

  for (const [id, r] of Object.entries(res.results)) {
    assert.ok(r.simTimeS >= 9.99, `${id} must reach >=10.0 s simulated time (got ${r.simTimeS} s)`);
    assert.equal(r.nanEvents, 0, `${id} must stay 100% NaN/Infinity-free across 600 steps (got ${r.nanEvents})`);
    assert.ok(r.endMaxSpeedMS < 150, `${id} must stay bounded without numerical explosion (maxSpeed=${r.endMaxSpeedMS} m/s)`);
    assert.ok(r.endMaxSolidTempK > 200 && r.endMaxSolidTempK < 8500, `${id} solid temp must stay physically bounded (got ${r.endMaxSolidTempK} K)`);
  }
  assert.ok(res.results['electric-motor-cart'].peakJ > 50 && res.results['electric-motor-cart'].peakB > 0.1, 'Electric cart must sustain live 3D EM fields over 10 s');
  assert.ok(res.results['fission-reactor-turbine'].peakFissionW > 1e3, 'Fission reactor must sustain nuclear fission power over 10 s');
  assert.ok(res.results['steam-piston-engine'].peakPBar > 1.5, 'Steam engine must sustain boiler pressurization over 10 s');
  assert.ok(res.results['two-stroke-engine'].peakCombW > 100 && res.results['two-stroke-engine'].peakJ > 50, '2-stroke must sustain galvanic ignition & combustion over 10 s');
  assert.ok(res.results['diesel-engine'].peakCombW > 100, 'Diesel must sustain compression-ignition combustion over 10 s');
});

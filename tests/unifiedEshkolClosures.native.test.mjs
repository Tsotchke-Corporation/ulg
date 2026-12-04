import assert from 'node:assert/strict';
import test from 'node:test';

const RUN_NATIVE = process.env.ULG_RUN_NATIVE_WEBGPU === '1';
const BASE_URL = (process.env.ULG_THERMAL_BASE_URL || 'https://127.0.0.1:5173/').replace(/\/?$/, '/');
const CHROME = process.env.ULG_THERMAL_CHROME || '/usr/bin/google-chrome';

test('Unified Eshkol Multidimensional Chebyshev Closures: Zero-Stack Clenshaw, Same-Device Vulkan A/B Accuracy & Timing, and Fail-Closed Atomic Debt Receipts', {
  skip: RUN_NATIVE ? false : 'set ULG_RUN_NATIVE_WEBGPU=1 for native Vulkan Eshkol closure proofs',
  timeout: 240_000
}, async () => {
  const { chromium } = await import('@playwright/test');
  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
    args: [
      '--ignore-certificate-errors',
      '--use-gl=angle',
      '--use-angle=vulkan',
      '--enable-features=Vulkan,UseSkiaRenderer',
      '--disable-vulkan-surface',
      '--enable-unsafe-webgpu',
      '--ignore-gpu-blocklist'
    ]
  });
  const errors = [];

  try {
    const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(`console.error: ${m.text()}`); });
    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded', timeout: 60_000 });

    const out = await page.evaluate(async () => {
      let adapter = null;
      for (let attempt = 0; attempt < 5 && !adapter; attempt += 1) {
        adapter = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) adapter = await navigator.gpu?.requestAdapter();
        if (!adapter) await new Promise((r) => setTimeout(r, 250));
      }
      if (!adapter) throw new Error('WebGPU adapter unavailable');
      const device = await adapter.requestDevice();
      const gpuErrs = [];
      device.addEventListener('uncapturederror', (ev) => gpuErrs.push(String(ev.error?.message || ev.error)));
      const ownedBuffers = [];
      const ownedDisposables = [];
      const trackBuf = (b) => { ownedBuffers.push(b); return b; };
      const trackDisp = (d) => { ownedDisposables.push(d); return d; };

      try {
        device.pushErrorScope('validation');

        const { packResponseFunctionsForGpu, responseFunctionGpuWgsl } = await import('/src/runtime/material/responseFunctionGpu.js');
        const { createSpatialWorldGpu } = await import('/src/runtime/unified/spatialWorldGpu.js');
        const { createUnifiedLawGraph } = await import('/src/runtime/unified/unifiedLawGraph.js');
        const { createCompressibleMultiphaseFvmOperator } = await import('/src/runtime/unified/operators/compressibleMultiphaseFvmGpu.js');
        const { createUnifiedMhdPlasmaEmOperator } = await import('/src/runtime/unified/operators/unifiedMhdPlasmaEmGpu.js');
        const { iapwsSatInternalEnergyJKg, iapwsSatPressurePa } = await import('/src/runtime/unified/materialClosureBank.js');

        // =========================================================================
        // PROOF 1: Zero-stack rf_eval_1d, rf_eval_1d_diff, and rf_eval_2d on Vulkan
        //          including strict axes mismatch & NaN fail-closed proofs
        // =========================================================================
        const fn1d = {
          // f(t) = 2 + 3 T_1(t) + 4 T_2(t) on [2, 6] => scale = 0.5, df/dx = 0.5 * (3 + 16 t)
          axes: [{ lo: 2, hi: 6, degree: 2 }],
          coefficients: [2, 3, 4],
          residuals: { relativeBound: 0 }
        };
        const fn2d = {
          // g(tx, ty) = 1 + 2 T_1(tx) + 3 T_1(ty) + 5 T_2(tx) T_1(ty) on [-2, 2] x [0, 4]
          axes: [{ lo: -2, hi: 2, degree: 2 }, { lo: 0, hi: 4, degree: 1 }],
          coefficients: [1, 3, 2, 0, 0, 5],
          residuals: { relativeBound: 0 }
        };
        const fn2dDeg0Y = {
          // 2-D slot with degree 0 on y whose box contains 0.0 -> rf_eval_1d / rf_eval_1d_diff MUST refuse!
          axes: [{ lo: -2, hi: 2, degree: 1 }, { lo: -1, hi: 1, degree: 0 }],
          coefficients: [1, 2],
          residuals: { relativeBound: 0 }
        };
        const packedMini = packResponseFunctionsForGpu([fn1d, fn2d, fn2dDeg0Y]);
        const miniTableBuf = trackBuf(device.createBuffer({
          size: packedMini.data.byteLength,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
        }));
        device.queue.writeBuffer(miniTableBuf, 0, packedMini.data);
        const miniOutBuf = trackBuf(device.createBuffer({ size: 64, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }));
        const miniReadBuf = trackBuf(device.createBuffer({ size: 64, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST }));
        const miniMod = device.createShaderModule({
          code: `
@group(0) @binding(0) var<storage, read> tbl: array<f32>;
@group(0) @binding(1) var<storage, read_write> res: array<vec4<f32>>;
${responseFunctionGpuWgsl('tbl')}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
  if (gid.x > 0u) { return; }
  // x = 5.0 => t = 0.5 => val = 2 + 1.5 + 4*(-0.5) = 1.5, df/dx = 0.5*(3 + 8) = 5.5
  let d1 = rf_eval_1d_diff(0u, 5.0);
  let v1 = rf_eval_1d(0u, 5.0);
  res[0] = vec4<f32>(d1.x, d1.y, d1.z, v1.x);
  // x0 = 1.0 (tx = 0.5), x1 = 3.0 (ty = 0.5) => val = 1 + 1 + 1.5 + 5*(-0.5)*(0.5) = 2.25
  let v2 = rf_eval_2d(1u, 1.0, 3.0);
  // Fail-closed checks: OOB, 1D-on-2D, 2D-on-1D (finite & NaN x1!), 1D-on-2D-deg0Y
  let nan_u = 0x7fc00000u + gid.x;
  let nan_f = bitcast<f32>(nan_u);
  let oob1 = rf_eval_1d_diff(0u, 6.5);
  let mis1 = rf_eval_1d(1u, 0.0);
  let oob2 = rf_eval_2d(1u, 0.0, 4.5);
  let mis2_fin = rf_eval_2d(0u, 5.0, 0.0);
  let mis2_nan = rf_eval_2d(0u, 5.0, nan_f);
  let mis1_deg0 = rf_eval_1d(2u, 0.0);
  let mis1d_deg0 = rf_eval_1d_diff(2u, 0.0);
  let refused_sum = oob1.z + mis1.y + oob2.y + mis2_fin.y + mis2_nan.y + mis1_deg0.y + mis1d_deg0.z;
  res[1] = vec4<f32>(v2.x, v2.y, refused_sum, 0.0);
}`
        });
        const miniPipe = device.createComputePipeline({ layout: 'auto', compute: { module: miniMod, entryPoint: 'main' } });
        const miniBg = device.createBindGroup({
          layout: miniPipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: miniTableBuf } },
            { binding: 1, resource: { buffer: miniOutBuf } }
          ]
        });
        const encMini = device.createCommandEncoder();
        const passMini = encMini.beginComputePass();
        passMini.setPipeline(miniPipe);
        passMini.setBindGroup(0, miniBg);
        passMini.dispatchWorkgroups(1);
        passMini.end();
        encMini.copyBufferToBuffer(miniOutBuf, 0, miniReadBuf, 0, 64);
        device.queue.submit([encMini.finish()]);
        await miniReadBuf.mapAsync(GPUMapMode.READ);
        const miniRes = Array.from(new Float32Array(miniReadBuf.getMappedRange().slice(0)));
        miniReadBuf.unmap();

        // =========================================================================
        // PROOF 2: Same-Device Vulkan A/B Benchmark — 32x32x16 (16,384-cell) IAPWS-97 2-Phase FVM
        // Interleaved 3-round A/B with ZERO mapAsync inside the timed GPU window!
        // =========================================================================
        const makeFvmRig = (enableEshkolClosures, dims = [32, 32, 16], substeps = 16) => {
          const [nx, ny, nz] = dims;
          const nCells = nx * ny * nz;
          const init = new Float32Array(nCells * 16);
          for (let iz = 0; iz < nz; iz += 1) {
            for (let iy = 0; iy < ny; iy += 1) {
              for (let ix = 0; ix < nx; ix += 1) {
                const idx = (iz * ny + iy) * nx + ix;
                const o = idx * 16;
                const fracY = iy / Math.max(1, ny - 1);
                const t0 = 445.0 + 115.0 * (1.0 - fracY) + 8.0 * Math.sin(ix * 0.4) * Math.cos(iz * 0.4);
                const x0 = 0.08 + 0.72 * fracY;
                const rho0 = 18.0 + 240.0 * (1.0 - fracY);
                const eInt = iapwsSatInternalEnergyJKg(t0, x0);
                const p0 = iapwsSatPressurePa(t0);
                init[o + 0] = rho0;
                init[o + 4] = rho0 * eInt;
                init[o + 8] = p0;
                init[o + 9] = t0;
                init[o + 10] = x0;
                init[o + 11] = 1.0;
                init[o + 14] = iy < 4 ? 1.8e6 : 0.0;
              }
            }
          }
          const world = trackDisp(createSpatialWorldGpu(device, {
            label: `fvm-ab-${enableEshkolClosures ? 'eshkol' : 'analytic'}`,
            gridDims: [nx, ny, nz],
            domainMinM: [0, 0, 0],
            domainMaxM: [8, 8, 4],
            eosMode: 0,
            gravityY: -9.81,
            enableFluid: true,
            fluidCellsInit: init
          }));
          const graph = trackDisp(createUnifiedLawGraph(world, { label: `g-fvm-ab-${enableEshkolClosures}` }));
          const fvm = createCompressibleMultiphaseFvmOperator(world, {
            viscosityPaS: 0.002,
            thermalCondWMK: 0.6,
            wallBcMask: 7,
            substeps,
            enableEshkolClosures
          });
          graph.registerOperator(fvm);
          return { world, graph, fvm };
        };
        const timeRig = async (rig, dt, nSteps) => {
          const t0 = performance.now();
          for (let s = 0; s < nSteps; s += 1) {
            await rig.graph.executeStep(dt, { readTelemetry: false });
          }
          await device.queue.onSubmittedWorkDone();
          return performance.now() - t0;
        };
        const medianOf = (arr) => {
          const sorted = [...arr].sort((a, b) => a - b);
          return sorted[Math.floor(sorted.length / 2)];
        };

        const fvmRigA = makeFvmRig(false);
        const fvmRigE = makeFvmRig(true);
        await timeRig(fvmRigE, 0.0004, 4);
        await timeRig(fvmRigA, 0.0004, 4);
        fvmRigA.fvm.resetEshkolReceipt();
        fvmRigE.fvm.resetEshkolReceipt();
        const fvmSamplesA = [];
        const fvmSamplesE = [];
        for (let r = 0; r < 3; r += 1) {
          fvmSamplesA.push(await timeRig(fvmRigA, 0.0004, 24));
          fvmSamplesE.push(await timeRig(fvmRigE, 0.0004, 24));
        }
        const fvmAnalyticTel = (await fvmRigA.graph.executeStep(0.0004, { readTelemetry: true })).telemetry[fvmRigA.fvm.id];
        const fvmEshkolTel = (await fvmRigE.graph.executeStep(0.0004, { readTelemetry: true })).telemetry[fvmRigE.fvm.id];
        fvmRigA.graph.dispose(); fvmRigA.world.dispose();
        fvmRigE.graph.dispose(); fvmRigE.world.dispose();
        const fvmAnalytic = { elapsedMs: medianOf(fvmSamplesA), samplesMs: fvmSamplesA, tel: fvmAnalyticTel };
        const fvmEshkol = { elapsedMs: medianOf(fvmSamplesE), samplesMs: fvmSamplesE, tel: fvmEshkolTel };

        // =========================================================================
        // PROOF 3: Same-Device Vulkan A/B Benchmark + Out-of-Envelope Debt &
        //          enableThermalEvolve: false `reduce_mhd_metrics` Receipt Proof
        // =========================================================================
        const makeMhdRig = (fuelMode, enableEshkolClosures, includeOutOfEnvelope, dims = [32, 32, 16], enableThermalEvolve = true) => {
          const [nx, ny, nz] = dims;
          const nCells = nx * ny * nz;
          const init = new Float32Array(nCells * 12);
          for (let iz = 0; iz < nz; iz += 1) {
            for (let iy = 0; iy < ny; iy += 1) {
              for (let ix = 0; ix < nx; ix += 1) {
                const idx = (iz * ny + iy) * nx + ix;
                const o = idx * 12;
                init[o + 2] = 5.3;
                const cx = (ix + 0.5) / nx - 0.5;
                const cy = (iy + 0.5) / ny - 0.5;
                const cz = (iz + 0.5) / nz - 0.5;
                const r = Math.hypot(cx, cy, cz);
                let tEv = Math.max(500.0, 22000.0 * Math.exp(-r * r * 10.0));
                if (fuelMode === 2) tEv = Math.max(1200.0, 55000.0 * Math.exp(-r * r * 8.0));
                if (includeOutOfEnvelope) {
                  if (ix === 1 && iy === 1 && iz === 1) tEv = 50.0;
                  if (ix === nx - 2 && iy === ny - 2 && iz === nz - 2) tEv = 135000.0;
                  if (fuelMode === 2 && ix === nx - 2 && iy === ny - 2 && iz === nz - 2) tEv = 240000.0;
                }
                init[o + 8] = tEv;
                init[o + 9] = tEv;
                init[o + 10] = 1.0e20;
                init[o + 11] = 0.0;
              }
            }
          }
          const world = trackDisp(createSpatialWorldGpu(device, {
            label: `mhd-ab-f${fuelMode}-${enableEshkolClosures ? 'eshkol' : 'analytic'}`,
            gridDims: [nx, ny, nz],
            domainMinM: [-2, -2, -2],
            domainMaxM: [2, 2, 2],
            enableEm: true,
            emCellsInit: init
          }));
          const graph = trackDisp(createUnifiedLawGraph(world, { label: `g-mhd-ab-${fuelMode}-${enableEshkolClosures}` }));
          const mhd = createUnifiedMhdPlasmaEmOperator(world, {
            enableMhdEvolve: false,
            enableThermalEvolve,
            kappaPar: 1.0,
            kappaPerp: 0.02,
            fuelMode,
            substeps: 16,
            enableEshkolClosures
          });
          graph.registerOperator(mhd);
          return { world, graph, mhd };
        };

        const mhdDtRigA = makeMhdRig(0, false, false, [32, 32, 16]);
        const mhdDtRigE = makeMhdRig(0, true, false, [32, 32, 16]);
        await timeRig(mhdDtRigE, 0.001, 4);
        await timeRig(mhdDtRigA, 0.001, 4);
        mhdDtRigA.mhd.resetEshkolReceipt();
        mhdDtRigE.mhd.resetEshkolReceipt();
        const mhdSamplesA = [];
        const mhdSamplesE = [];
        for (let r = 0; r < 3; r += 1) {
          mhdSamplesA.push(await timeRig(mhdDtRigA, 0.001, 24));
          mhdSamplesE.push(await timeRig(mhdDtRigE, 0.001, 24));
        }
        const mhdDtAnalytic = {
          elapsedMs: medianOf(mhdSamplesA),
          samplesMs: mhdSamplesA,
          tel: (await mhdDtRigA.graph.executeStep(0.001, { readTelemetry: true })).telemetry[mhdDtRigA.mhd.id]
        };
        const mhdDtEshkol = {
          elapsedMs: medianOf(mhdSamplesE),
          samplesMs: mhdSamplesE,
          tel: (await mhdDtRigE.graph.executeStep(0.001, { readTelemetry: true })).telemetry[mhdDtRigE.mhd.id]
        };
        mhdDtRigA.graph.dispose(); mhdDtRigA.world.dispose();
        mhdDtRigE.graph.dispose(); mhdDtRigE.world.dispose();

        const runMhdAccuracy = async (fuelMode, enableEshkolClosures, includeOutOfEnvelope, enableThermalEvolve = true) => {
          const rig = makeMhdRig(fuelMode, enableEshkolClosures, includeOutOfEnvelope, [16, 16, 16], enableThermalEvolve);
          if (includeOutOfEnvelope || !enableThermalEvolve) {
            const tel = (await rig.graph.executeStep(1e-5, { readTelemetry: true })).telemetry[rig.mhd.id];
            rig.graph.dispose(); rig.world.dispose();
            return { elapsedMs: 0, tel };
          }
          for (let s = 0; s < 10; s += 1) {
            await rig.graph.executeStep(0.001, { readTelemetry: false });
          }
          const tel = (await rig.graph.executeStep(0.001, { readTelemetry: true })).telemetry[rig.mhd.id];
          rig.graph.dispose(); rig.world.dispose();
          return { elapsedMs: 0, tel };
        };
        const mhdDdAnalytic = await runMhdAccuracy(1, false, false);
        const mhdDdEshkol = await runMhdAccuracy(1, true, false);
        const mhdDhe3Analytic = await runMhdAccuracy(2, false, false);
        const mhdDhe3Eshkol = await runMhdAccuracy(2, true, false);
        const mhdEnvelopeExit = await runMhdAccuracy(0, true, true, true);
        const mhdReduceOnlyReceipt = await runMhdAccuracy(0, true, true, false);

        // =========================================================================
        // PROOF 4: Corrupt / Overflowing Eshkol Table Fail-Closed Fallback on BOTH MHD & FVM
        // =========================================================================
        const corruptMhdRig = makeMhdRig(0, true, false, [8, 8, 8], true);
        device.queue.writeBuffer(corruptMhdRig.world.eshkolTableBuf, 0, new Float32Array([999999.0, -1.0, NaN, 0.0]));
        const corruptMhdTel = (await corruptMhdRig.graph.executeStep(1e-4, { readTelemetry: true })).telemetry[corruptMhdRig.mhd.id];
        corruptMhdRig.graph.dispose(); corruptMhdRig.world.dispose();

        // Corrupt finite-but-overflowing D-T coefficient (r.x = +500 => exp(500) = +Inf -> MUST fail closed with debt!)
        const overflowMhdRig = makeMhdRig(0, true, false, [8, 8, 8], true);
        const overflowCopy = new Float32Array(overflowMhdRig.world.eshkolClosureBank.packed.data);
        const dtCoeffBase = overflowCopy[1] + overflowCopy[4 + 4 * 16 + 1];
        overflowCopy[dtCoeffBase] = 500.0;
        device.queue.writeBuffer(overflowMhdRig.world.eshkolTableBuf, 0, overflowCopy);
        const overflowMhdTel = (await overflowMhdRig.graph.executeStep(1e-4, { readTelemetry: true })).telemetry[overflowMhdRig.mhd.id];
        overflowMhdRig.graph.dispose(); overflowMhdRig.world.dispose();

        // Corrupt header on FVM IAPWS-97 -> MUST fall back to exact analytic bisection with 0 hits & nonzero debt!
        const corruptFvmRig = makeFvmRig(true, [8, 8, 8], 4);
        device.queue.writeBuffer(corruptFvmRig.world.eshkolTableBuf, 0, new Float32Array([999999.0, -1.0, NaN, 0.0]));
        const corruptFvmTel = (await corruptFvmRig.graph.executeStep(0.0004, { readTelemetry: true })).telemetry[corruptFvmRig.fvm.id];
        corruptFvmRig.graph.dispose(); corruptFvmRig.world.dispose();

        const validation = await device.popErrorScope();
        return {
          gpuErrs,
          validation: validation?.message ?? null,
          miniRes,
          fvmAnalytic,
          fvmEshkol,
          mhdDtAnalytic,
          mhdDtEshkol,
          mhdDdAnalytic,
          mhdDdEshkol,
          mhdDhe3Analytic,
          mhdDhe3Eshkol,
          mhdEnvelopeExit,
          mhdReduceOnlyReceipt,
          corruptMhdTel,
          overflowMhdTel,
          corruptFvmTel
        };
      } finally {
        for (const d of ownedDisposables) { try { d.dispose?.(); } catch {} }
        for (const b of ownedBuffers) { try { b.destroy?.(); } catch {} }
        try { device.destroy(); } catch {}
      }
    });

    console.log('MINI_CLENSHAW:', JSON.stringify(out.miniRes.slice(0, 8)));
    console.log('FVM_AB:', JSON.stringify({
      analyticMs: +out.fvmAnalytic.elapsedMs.toFixed(2),
      eshkolMs: +out.fvmEshkol.elapsedMs.toFixed(2),
      analyticSamplesMs: out.fvmAnalytic.samplesMs.map((v) => +v.toFixed(2)),
      eshkolSamplesMs: out.fvmEshkol.samplesMs.map((v) => +v.toFixed(2)),
      speedup: +(out.fvmAnalytic.elapsedMs / Math.max(0.01, out.fvmEshkol.elapsedMs)).toFixed(3),
      pRelDiff: Math.abs(out.fvmEshkol.tel.meanPressurePa - out.fvmAnalytic.tel.meanPressurePa) / Math.max(1, out.fvmAnalytic.tel.meanPressurePa),
      tRelDiff: Math.abs(out.fvmEshkol.tel.meanTempK - out.fvmAnalytic.tel.meanTempK) / Math.max(1, out.fvmAnalytic.tel.meanTempK),
      eshkolReceipt: out.fvmEshkol.tel.eshkolClosureReceipt,
      analyticReceipt: out.fvmAnalytic.tel.eshkolClosureReceipt
    }));
    console.log('MHD_AB:', JSON.stringify({
      dtAnalyticMs: +out.mhdDtAnalytic.elapsedMs.toFixed(2),
      dtEshkolMs: +out.mhdDtEshkol.elapsedMs.toFixed(2),
      dtAnalyticSamplesMs: out.mhdDtAnalytic.samplesMs.map((v) => +v.toFixed(2)),
      dtEshkolSamplesMs: out.mhdDtEshkol.samplesMs.map((v) => +v.toFixed(2)),
      dtSpeedup: +(out.mhdDtAnalytic.elapsedMs / Math.max(0.01, out.mhdDtEshkol.elapsedMs)).toFixed(3),
      dtRelDiff: Math.abs(out.mhdDtEshkol.tel.fusionPowerMW - out.mhdDtAnalytic.tel.fusionPowerMW) / Math.max(1e-6, out.mhdDtAnalytic.tel.fusionPowerMW),
      ddRelDiff: Math.abs(out.mhdDdEshkol.tel.fusionPowerMW - out.mhdDdAnalytic.tel.fusionPowerMW) / Math.max(1e-6, out.mhdDdAnalytic.tel.fusionPowerMW),
      dhe3RelDiff: Math.abs(out.mhdDhe3Eshkol.tel.fusionPowerMW - out.mhdDhe3Analytic.tel.fusionPowerMW) / Math.max(1e-6, out.mhdDhe3Analytic.tel.fusionPowerMW),
      dtReceipt: out.mhdDtEshkol.tel.eshkolClosureReceipt,
      envelopeExitReceipt: out.mhdEnvelopeExit.tel.eshkolClosureReceipt,
      reduceOnlyReceipt: out.mhdReduceOnlyReceipt.tel.eshkolClosureReceipt
    }));

    assert.deepEqual(errors, []);
    assert.deepEqual(out.gpuErrs, []);
    assert.equal(out.validation, null);

    // Proof 1 assertions: exact zero-stack 1D/1D-diff/2D Clenshaw + strict axes mismatch & NaN fail-closed
    assert.ok(Math.abs(out.miniRes[0] - 1.5) < 1e-5, `rf_eval_1d_diff val ${out.miniRes[0]}`);
    assert.ok(Math.abs(out.miniRes[1] - 5.5) < 1e-5, `rf_eval_1d_diff df/dx ${out.miniRes[1]}`);
    assert.equal(out.miniRes[2], 1.0, 'rf_eval_1d_diff ok');
    assert.ok(Math.abs(out.miniRes[3] - 1.5) < 1e-5, `rf_eval_1d val ${out.miniRes[3]}`);
    assert.ok(Math.abs(out.miniRes[4] - 2.25) < 1e-5, `rf_eval_2d val ${out.miniRes[4]}`);
    assert.equal(out.miniRes[5], 1.0, 'rf_eval_2d ok');
    assert.equal(out.miniRes[6], 0.0, 'all OOB, 2D-on-1D (incl. NaN x1), & deg0Y-on-1D calls must return ok = 0');

    // Proof 2 assertions: FVM IAPWS-97 A/B parity & live GPU atomic receipt
    const pRel = Math.abs(out.fvmEshkol.tel.meanPressurePa - out.fvmAnalytic.tel.meanPressurePa) / Math.max(1, out.fvmAnalytic.tel.meanPressurePa);
    const tRel = Math.abs(out.fvmEshkol.tel.meanTempK - out.fvmAnalytic.tel.meanTempK) / Math.max(1, out.fvmAnalytic.tel.meanTempK);
    const mRel = Math.abs(out.fvmEshkol.tel.totalMassKg - out.fvmAnalytic.tel.totalMassKg) / Math.max(1, out.fvmAnalytic.tel.totalMassKg);
    assert.ok(pRel < 5e-3, `FVM A/B meanPressurePa relDiff ${pRel} >= 5e-3`);
    assert.ok(tRel < 5e-3, `FVM A/B meanTempK relDiff ${tRel} >= 5e-3`);
    assert.ok(mRel < 1e-4, `FVM A/B totalMassKg relDiff ${mRel} >= 1e-4`);
    assert.ok(out.fvmEshkol.tel.eshkolClosureReceipt.hits > 100000, 'FVM Eshkol hits must accumulate on GPU');
    assert.equal(out.fvmEshkol.tel.eshkolClosureReceipt.fallbackDebtCount, 0, 'in-domain FVM must have 0 fallback debt');
    assert.equal(out.fvmEshkol.tel.eshkolClosureReceipt.generation, 1);
    assert.equal(out.fvmAnalytic.tel.eshkolClosureReceipt.hits, 0, 'analytic A/B bypass must have 0 Chebyshev hits');
    assert.ok(out.fvmAnalytic.tel.eshkolClosureReceipt.analyticBypass > 100000, 'analytic A/B bypass must be counted');

    // Proof 3 assertions: MHD Bosch-Hale 3-fuel A/B parity, zero debt in-domain, envelope exits, & reduce-only receipt flush
    for (const [label, a, e] of [
      ['D-T', out.mhdDtAnalytic, out.mhdDtEshkol],
      ['D-D', out.mhdDdAnalytic, out.mhdDdEshkol],
      ['D-3He', out.mhdDhe3Analytic, out.mhdDhe3Eshkol]
    ]) {
      const rel = Math.abs(e.tel.fusionPowerMW - a.tel.fusionPowerMW) / Math.max(1e-6, a.tel.fusionPowerMW);
      assert.ok(a.tel.fusionPowerMW > 0 && e.tel.fusionPowerMW > 0, `${label} fusion power must be positive`);
      assert.ok(rel < 2e-3, `${label} Bosch-Hale A/B fusionPowerMW relDiff ${rel} >= 2e-3`);
      assert.ok(e.tel.eshkolClosureReceipt.hits > 10000, `${label} Eshkol hits must accumulate on GPU`);
      assert.equal(e.tel.eshkolClosureReceipt.fallbackDebtCount, 0, `${label} in-domain Eshkol must have 0 fallback debt`);
      assert.equal(e.tel.eshkolClosureReceipt.generation, 1, `${label} Eshkol must flush generation 1`);
      assert.equal(a.tel.eshkolClosureReceipt.hits, 0, `${label} analytic bypass must have 0 Chebyshev hits`);
      assert.ok(a.tel.eshkolClosureReceipt.analyticBypass > 10000, `${label} analytic bypass must be counted`);
    }
    const ex = out.mhdEnvelopeExit.tel.eshkolClosureReceipt;
    assert.ok(ex.hits > 10000, `in-envelope core plasma cells must hit (${ex.hits})`);
    assert.ok(ex.domainExitLow > 0, `0.05 keV cold cell must record domainExitLow (${ex.domainExitLow})`);
    assert.ok(ex.domainExitHigh > 0, `135 keV hot cell must record domainExitHigh (${ex.domainExitHigh})`);
    assert.equal(ex.fallbackDebtCount, ex.domainExitLow + ex.domainExitHigh + ex.nonFiniteInput, 'fallbackDebtCount must match exact sum of exits');
    assert.ok(ex.maxNormalizedOvershoot > 0.2, `135 keV overshoot over [0.2, 100] should be ~0.35, got ${ex.maxNormalizedOvershoot}`);

    const redOnly = out.mhdReduceOnlyReceipt.tel.eshkolClosureReceipt;
    assert.ok(redOnly.hits > 1000, `reduce_mhd_metrics (enableThermalEvolve=false) must flush hits (${redOnly.hits})`);
    assert.ok(redOnly.domainExitLow >= 1 && redOnly.domainExitHigh >= 1, `reduce_mhd_metrics must flush envelope exits (${JSON.stringify(redOnly)})`);
    assert.equal(redOnly.fallbackDebtCount, redOnly.domainExitLow + redOnly.domainExitHigh + redOnly.nonFiniteInput);
    assert.equal(redOnly.generation, 1);

    // Proof 4 assertions: corrupt header AND overflowing coefficient fail closed on BOTH MHD & FVM
    assert.ok(Number.isFinite(out.corruptMhdTel.fusionPowerMW) && out.corruptMhdTel.fusionPowerMW > 0);
    assert.equal(out.corruptMhdTel.eshkolClosureReceipt.hits, 0, 'corrupt MHD table must NEVER record a hit');
    assert.ok(out.corruptMhdTel.eshkolClosureReceipt.fallbackDebtCount >= 1024);

    assert.ok(Number.isFinite(out.overflowMhdTel.fusionPowerMW) && out.overflowMhdTel.fusionPowerMW > 0, 'overflowing D-T coeff must fall back to finite analytic fusion power');
    assert.equal(out.overflowMhdTel.eshkolClosureReceipt.hits, 0, 'overflowing D-T coeff must NEVER record a hit');
    assert.ok(out.overflowMhdTel.eshkolClosureReceipt.fallbackDebtCount >= 1024);

    assert.ok(Number.isFinite(out.corruptFvmTel.meanPressurePa) && out.corruptFvmTel.meanPressurePa > 1e5);
    assert.ok(Number.isFinite(out.corruptFvmTel.meanTempK) && out.corruptFvmTel.meanTempK > 400);
    assert.equal(out.corruptFvmTel.eshkolClosureReceipt.hits, 0, 'corrupt FVM table must NEVER record a hit');
    assert.ok(out.corruptFvmTel.eshkolClosureReceipt.fallbackDebtCount >= 1024);
  } finally {
    await browser.close();
  }
});

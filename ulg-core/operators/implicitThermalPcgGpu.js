/**
 * @file implicitThermalPcgGpu.js
 * @brief ULG 2.0 Step 4B — Eshkol-Compiled 1-Pass Coalesced Matrix-Free
 *        Jacobi-Preconditioned Conjugate Gradient (PCG) Implicit Thermal Solver.
 *
 * Solves `(M_th + dt * L_th) T^{n+1} = M_th T^n + dt * Q_src` directly on the
 * 3D grid with ZERO explicit Fourier clamp (`Fo > 50.0` unconditionally stable),
 * single-`GPUCommandEncoder` batching (`0` mid-step readbacks), and GPU-resident
 * double-single workgroup tree dot-product reductions.
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';
import { splitEmittedWgslModules } from './unifiedMlsMpmEshkolV2Gpu.js';

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

export function createImplicitThermalPcgOperator(device, config) {
  if (!device) throw new TypeError('[implicit-thermal-pcg] GPUDevice is required');
  if (!config?.wgslSource || typeof config.wgslSource !== 'string') {
    throw new TypeError('[implicit-thermal-pcg] config.wgslSource emitted by eshkol_emit_implicit_thermal_pcg_wgsl is required');
  }

  const nx = Math.max(2, Math.trunc(Number(config.nx) || 16));
  const ny = Math.max(2, Math.trunc(Number(config.ny) || 16));
  const nz = Math.max(2, Math.trunc(Number(config.nz) || 16));
  const nodeCount = nx * ny * nz;
  const numWg = Math.max(1, Math.ceil(nodeCount / 256));
  const dx = Number(config.dx) || 0.002;
  const dy = Number(config.dy) || dx;
  const dz = Number(config.dz) || dx;

  const rt = createUlgGpuHandleRuntime(device, { hub: config.hub || null });
  const mods = splitEmittedWgslModules(config.wgslSource);
  const owned = [];
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const paramsH = alloc(64, GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST, 'thermal-pcg-params');
  const propsH = alloc(nodeCount * 16, RW, 'thermal-pcg-props');
  const vecsH = alloc(3 * nodeCount * 16, RW, 'thermal-pcg-vecs');
  const partialsH = alloc(2 * numWg * 16, RW, 'thermal-pcg-partials');
  const scalarsH = alloc(5 * 16, RW, 'thermal-pcg-scalars');
  const explicitOutH = alloc(nodeCount * 16, RW, 'thermal-explicit-out');

  const pInit = rt.ulg_gpu_pipeline_compile(mods.pcg_init, 'pcg_init');
  const pInitFin = rt.ulg_gpu_pipeline_compile(mods.pcg_init_finalize, 'pcg_init_finalize');
  const pSpmvDot = rt.ulg_gpu_pipeline_compile(mods.pcg_spmv_dot, 'pcg_spmv_dot');
  const pRedAlpha = rt.ulg_gpu_pipeline_compile(mods.pcg_reduce_alpha, 'pcg_reduce_alpha');
  const pUpdPrecond = rt.ulg_gpu_pipeline_compile(mods.pcg_update_precond_dot, 'pcg_update_precond_dot');
  const pRedBeta = rt.ulg_gpu_pipeline_compile(mods.pcg_reduce_beta, 'pcg_reduce_beta');
  const pUpdP = rt.ulg_gpu_pipeline_compile(mods.pcg_update_p, 'pcg_update_p');
  const pExplicit = rt.ulg_gpu_pipeline_compile(mods.pcg_explicit_fourier, 'pcg_explicit_fourier');

  const bgInit = rt.ulg_gpu_bind_group_create(pInit, [
    [0, paramsH], [1, propsH], [2, vecsH], [3, partialsH]
  ]);
  const bgInitFin = rt.ulg_gpu_bind_group_create(pInitFin, [
    [0, paramsH], [1, partialsH], [2, scalarsH]
  ]);
  const bgSpmvDot = rt.ulg_gpu_bind_group_create(pSpmvDot, [
    [0, paramsH], [1, propsH], [2, vecsH], [3, partialsH], [4, scalarsH]
  ]);
  const bgRedAlpha = rt.ulg_gpu_bind_group_create(pRedAlpha, [
    [0, paramsH], [1, partialsH], [2, scalarsH]
  ]);
  const bgUpdPrecond = rt.ulg_gpu_bind_group_create(pUpdPrecond, [
    [0, paramsH], [1, propsH], [2, scalarsH], [3, vecsH], [4, partialsH]
  ]);
  const bgRedBeta = rt.ulg_gpu_bind_group_create(pRedBeta, [
    [0, paramsH], [1, partialsH], [2, scalarsH]
  ]);
  const bgUpdP = rt.ulg_gpu_bind_group_create(pUpdP, [
    [0, paramsH], [1, scalarsH], [2, vecsH]
  ]);
  const bgExplicit = rt.ulg_gpu_bind_group_create(pExplicit, [
    [0, paramsH], [1, propsH], [2, vecsH], [3, explicitOutH]
  ]);

  const paramsBuf = new ArrayBuffer(64);
  const pu32 = new Uint32Array(paramsBuf);
  const pf32 = new Float32Array(paramsBuf);

  function writeParams({ dt, maxIters = 96, tol = 1e-7 } = {}) {
    pu32[0] = nx;
    pu32[1] = ny;
    pu32[2] = nz;
    pu32[3] = nodeCount;
    pu32[4] = numWg;
    pu32[5] = 0; // Runtime uniform XOR fence (0u)
    pu32[6] = maxIters;
    pu32[7] = 0;
    pf32[8] = dx;
    pf32[9] = dy;
    pf32[10] = dz;
    pf32[11] = dt;
    pf32[12] = tol * tol;
    pf32[13] = 0;
    pf32[14] = 0;
    pf32[15] = 0;
    rt.ulg_gpu_arena_write(paramsH, paramsBuf);
  }

  /**
   * Upload initial grid state:
   *  - massCap[i]: M_i = rho_i * cp_i * V_cell [J/K]
   *  - cond[i]: k_i [W/(m*K)]
   *  - qSrc[i]: Q_i [W] (optional, default 0)
   *  - tempK[i]: initial temperature T^n [K]
   */
  function uploadGrid({ massCap, cond, qSrc = null, tempK }) {
    const props = new Float32Array(nodeCount * 4);
    const vecs = new Float32Array(3 * nodeCount * 4);
    for (let i = 0; i < nodeCount; i += 1) {
      props[i * 4 + 0] = massCap[i];
      props[i * 4 + 1] = cond[i];
      props[i * 4 + 2] = qSrc ? qSrc[i] : 0.0;
      props[i * 4 + 3] = 1.0;

      const tVal = tempK[i];
      const tHi = Math.fround(tVal);
      const tLo = Math.fround(tVal - tHi);
      vecs[i * 4 + 0] = tHi;
      vecs[i * 4 + 1] = tLo;
    }
    rt.ulg_gpu_arena_write(propsH, props);
    rt.ulg_gpu_arena_write(vecsH, vecs);
  }

  /**
   * Encode the complete implicit PCG solve into a SINGLE GPUCommandEncoder
   * with ZERO mid-step readbacks.
   */
  function encodeImplicitSolve(encoder, { maxIters = 96 } = {}) {
    const encH = rt.ulg_gpu_encoder_wrap(encoder);
    const dispatches = [
      [pInit, bgInit, numWg],
      [pInitFin, bgInitFin, 1]
    ];
    for (let it = 0; it < maxIters; it += 1) {
      dispatches.push(
        [pSpmvDot, bgSpmvDot, numWg],
        [pRedAlpha, bgRedAlpha, 1],
        [pUpdPrecond, bgUpdPrecond, numWg],
        [pRedBeta, bgRedBeta, 1],
        [pUpdP, bgUpdP, numWg]
      );
    }
    rt.ulg_gpu_dispatch_pass(encH, dispatches, 'implicit-thermal-pcg-solve');
    rt.ulg_gpu_encoder_release(encH);
  }

  async function solveImplicitStep({ dt, maxIters = 96, tol = 1e-7 } = {}) {
    writeParams({ dt, maxIters, tol });
    const enc = device.createCommandEncoder({ label: 'implicit-thermal-pcg-single-encoder' });
    encodeImplicitSolve(enc, { maxIters });
    device.queue.submit([enc.finish()]);
    await device.queue.onSubmittedWorkDone();
    return readbackSolution();
  }

  async function runExplicitFourierStep({ dt } = {}) {
    writeParams({ dt, maxIters: 1, tol: 1e-7 });
    const enc = device.createCommandEncoder({ label: 'explicit-fourier-baseline' });
    const encH = rt.ulg_gpu_encoder_wrap(enc);
    rt.ulg_gpu_dispatch_pass(encH, [[pExplicit, bgExplicit, numWg]], 'explicit-fourier-step');
    rt.ulg_gpu_encoder_release(encH);

    const rb = device.createBuffer({
      size: nodeCount * 16,
      usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST
    });
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(explicitOutH), 0, rb, 0, nodeCount * 16);
    device.queue.submit([enc.finish()]);
    await rb.mapAsync(GPUMapMode.READ);
    const raw = new Float32Array(rb.getMappedRange().slice(0));
    rb.unmap();
    rb.destroy();

    const tempK = new Float64Array(nodeCount);
    let minT = Infinity;
    let maxT = -Infinity;
    let nanCount = 0;
    for (let i = 0; i < nodeCount; i += 1) {
      const t = raw[i * 4];
      tempK[i] = t;
      if (!Number.isFinite(t)) nanCount += 1;
      else {
        if (t < minT) minT = t;
        if (t > maxT) maxT = t;
      }
    }
    return { tempK, minT, maxT, nanCount };
  }

  async function readbackSolution() {
    const rbVecs = device.createBuffer({
      size: nodeCount * 16,
      usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST
    });
    const rbScalars = device.createBuffer({
      size: 64,
      usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST
    });
    const rbProps = device.createBuffer({
      size: nodeCount * 16,
      usage: GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST
    });
    const enc = device.createCommandEncoder({ label: 'thermal-pcg-readback' });
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(vecsH), 0, rbVecs, 0, nodeCount * 16);
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(scalarsH), 0, rbScalars, 0, 64);
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(propsH), 0, rbProps, 0, nodeCount * 16);
    device.queue.submit([enc.finish()]);

    await Promise.all([
      rbVecs.mapAsync(GPUMapMode.READ),
      rbScalars.mapAsync(GPUMapMode.READ),
      rbProps.mapAsync(GPUMapMode.READ)
    ]);
    const vecs = new Float32Array(rbVecs.getMappedRange().slice(0));
    const sc = new Float32Array(rbScalars.getMappedRange().slice(0));
    const props = new Float32Array(rbProps.getMappedRange().slice(0));
    rbVecs.unmap(); rbVecs.destroy();
    rbScalars.unmap(); rbScalars.destroy();
    rbProps.unmap(); rbProps.destroy();

    const tempK = new Float64Array(nodeCount);
    let minT = Infinity;
    let maxT = -Infinity;
    let totalEnergy = 0.0;
    let nanCount = 0;

    for (let i = 0; i < nodeCount; i += 1) {
      const m = props[i * 4];
      const t = vecs[i * 4 + 0] + vecs[i * 4 + 1];
      tempK[i] = t;
      if (m > 0) {
        if (!Number.isFinite(t)) nanCount += 1;
        else {
          if (t < minT) minT = t;
          if (t > maxT) maxT = t;
          totalEnergy += m * t;
        }
      }
    }

    const bb = sc[6] + sc[7];
    const rrFinal = sc[8] + sc[9];
    const rr0 = sc[10] + sc[11];
    const itersUsed = Math.round(sc[12]);
    const converged = sc[13] >= 0.5;
    const relResidual = bb > 0 ? Math.sqrt(Math.max(0, rrFinal) / bb) : 0;

    return {
      tempK,
      minT,
      maxT,
      totalEnergy,
      nanCount,
      itersUsed,
      converged,
      relResidual,
      rr0,
      rrFinal,
      bb
    };
  }

  function dispose() {
    rt.ulg_gpu_destroy_owned(owned);
  }

  return {
    nx, ny, nz, nodeCount, numWg,
    writeParams,
    uploadGrid,
    encodeImplicitSolve,
    solveImplicitStep,
    runExplicitFourierStep,
    readbackSolution,
    dispose
  };
}

/**
 * @file scalarPressureMgPcgGpu.js
 * @brief ULG 2.0 Step 5 — Scalar Pressure-Space Geometric Multigrid PCG Operator.
 *
 * Replaces velocity-space 3N-unknown implicit pressure solves with a
 * 1-scalar-per-node N-unknown elliptic projection:
 *   -div((1 / rho) grad p) + sigma * p = -(1 / dt) div(v*)
 * using an Eshkol-emitted symmetric Geometric Multigrid V-cycle preconditioner
 * (Red-Black Gauss-Seidel + cell-centered Full-Weighting restriction +
 * trilinear prolongation + coarse solve) inside PCG.
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

export function splitEmittedWgslModules(wgslText) {
  const marker = '// === MODULE: ';
  const firstIdx = wgslText.indexOf(marker);
  if (firstIdx < 0) {
    throw new Error('[ulg2-pressure-mg] Emitted WGSL missing module markers');
  }
  const prelude = wgslText.slice(0, firstIdx);
  const parts = wgslText.slice(firstIdx).split(marker).filter(Boolean);
  const modules = Object.create(null);
  for (const part of parts) {
    const nl = part.indexOf('\n');
    const name = part.slice(0, nl).replace(/\s*===\s*$/, '').trim();
    modules[name] = `${prelude}\n${part.slice(nl + 1)}`;
  }
  return modules;
}

function isPow2(v) {
  return Number.isInteger(v) && v >= 4 && (v & (v - 1)) === 0;
}

function packPressureParams({
  nx, ny, nz, color = 0, invH = 1, invH2 = 1, dt = 1,
  sigma = 0, omega = 1, scalarA = 0, scalarB = 0, count = nx * ny * nz
}) {
  const buf = new ArrayBuffer(48);
  const u32 = new Uint32Array(buf);
  const f32 = new Float32Array(buf);
  u32[0] = nx >>> 0;
  u32[1] = ny >>> 0;
  u32[2] = nz >>> 0;
  u32[3] = color >>> 0;
  f32[4] = invH;
  f32[5] = invH2;
  f32[6] = dt;
  f32[7] = sigma;
  f32[8] = omega;
  f32[9] = scalarA;
  f32[10] = scalarB;
  u32[11] = count >>> 0;
  return new Uint8Array(buf);
}

export function createScalarPressureMgPcgOperator(device, {
  nx,
  ny = nx,
  nz = nx,
  domainLen = 1.0,
  wgslSource,
  preSmooth = 2,
  postSmooth = 2,
  coarseSweeps = 24
} = {}) {
  if (!device) throw new TypeError('[ulg2-pressure-mg] GPUDevice required');
  if (typeof wgslSource !== 'string' || !wgslSource.length) {
    throw new TypeError('[ulg2-pressure-mg] Eshkol-emitted wgslSource required');
  }
  if (!isPow2(nx) || !isPow2(ny) || !isPow2(nz) || nx !== ny || ny !== nz) {
    throw new RangeError(`[ulg2-pressure-mg] Cubic power-of-two grid >= 4 required, got ${nx}x${ny}x${nz}`);
  }
  if (wgslSource.includes('@workgroup_size(1)')) {
    throw new Error('[ulg2-pressure-mg] Forbidden @workgroup_size(1) kernel detected');
  }

  const rt = createUlgGpuHandleRuntime(device);
  const mods = splitEmittedWgslModules(wgslSource);
  const owned = [];
  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const UNI = GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST;

  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  // Compile all emitted pipelines
  const pSmooth = rt.ulg_gpu_pipeline_compile(mods.mg_smooth_residual, 'mg_rbgs_smooth');
  const pRes = rt.ulg_gpu_pipeline_compile(mods.mg_smooth_residual, 'mg_residual');
  const pSpmv = rt.ulg_gpu_pipeline_compile(mods.mg_smooth_residual, 'mg_spmv');
  const pRestrict = rt.ulg_gpu_pipeline_compile(mods.mg_transfer, 'mg_restrict_fw');
  const pRestrictRho = rt.ulg_gpu_pipeline_compile(mods.mg_transfer, 'mg_restrict_inv_rho');
  const pProlong = rt.ulg_gpu_pipeline_compile(mods.mg_transfer, 'mg_prolong_trilinear_add');
  const pZero = rt.ulg_gpu_pipeline_compile(mods.pcg_ops, 'pcg_zero');
  const pCopy = rt.ulg_gpu_pipeline_compile(mods.pcg_ops, 'pcg_copy');
  const pAxpy = rt.ulg_gpu_pipeline_compile(mods.pcg_ops, 'pcg_axpy');
  const pShift = rt.ulg_gpu_pipeline_compile(mods.pcg_ops, 'pcg_shift_const');
  const pDot1 = rt.ulg_gpu_pipeline_compile(mods.pcg_reduce, 'pcg_dot_reduce_pass1');
  const pDot2 = rt.ulg_gpu_pipeline_compile(mods.pcg_reduce, 'pcg_dot_reduce_pass2');
  const pMacRhs = rt.ulg_gpu_pipeline_compile(mods.mac_projection, 'mac_compute_rhs');
  const pMacDiv = rt.ulg_gpu_pipeline_compile(mods.mac_projection, 'mac_compute_div');
  const pMacProj = rt.ulg_gpu_pipeline_compile(mods.mac_projection, 'mac_project_vel');

  // Build geometric multigrid hierarchy down to 4^3
  const levels = [];
  let curN = nx;
  while (curN >= 4) {
    const count = curN * curN * curN;
    const hVal = domainLen / curN;
    const invH = 1.0 / hVal;
    const invH2 = invH * invH;
    const redH = alloc(48, UNI, `mg-u-red-${curN}`);
    const blkH = alloc(48, UNI, `mg-u-blk-${curN}`);
    const pH = alloc(count * 4, RW, `mg-p-${curN}`);
    const rhsH = alloc(count * 4, RW, `mg-rhs-${curN}`);
    const resH = alloc(count * 4, RW, `mg-res-${curN}`);
    const invRhoH = alloc(count * 4, RW, `mg-invrho-${curN}`);
    levels.push({
      n: curN,
      count,
      h: hVal,
      invH,
      invH2,
      wg3: Math.ceil(curN / 4),
      wg1: Math.ceil(count / 64),
      redH,
      blkH,
      pH,
      rhsH,
      resH,
      invRhoH
    });
    if (curN === 4) break;
    curN >>= 1;
  }

  const N = nx * ny * nz;
  const wg1Fine = Math.ceil(N / 64);
  const wg3Fine = Math.ceil(nx / 4);

  // PCG fine-level vectors: x (= p), r, z (= levels[0].pH), d, Ap
  const xH = alloc(N * 4, RW, 'pcg-x');
  const rH = alloc(N * 4, RW, 'pcg-r');
  const dH = alloc(N * 4, RW, 'pcg-d');
  const apH = alloc(N * 4, RW, 'pcg-ap');
  const velFacesH = alloc(N * 16, RW, 'mac-vel-faces');
  const divScratchH = alloc(N * 4, RW, 'mac-div');
  const partialsH = alloc(Math.max(64, wg1Fine) * 16, RW, 'pcg-partials');
  const partialsBH = alloc(Math.max(64, Math.ceil(wg1Fine / 64)) * 16, RW, 'pcg-partials-b');
  const redReadH = alloc(16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'pcg-red-read');
  const fieldReadH = alloc(N * 4, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'pcg-field-read');
  const velReadH = alloc(N * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'mac-vel-read');
  const opParamH = alloc(48, UNI, 'pcg-op-param');
  const red1ParamH = alloc(48, UNI, 'pcg-red1-param');

  // Pre-build bind groups for every MG level
  const levelBgs = levels.map((lv, idx) => {
    const zH = idx === 0 ? lv.pH : lv.pH;
    const bgs = {
      smoothRed: rt.ulg_gpu_bind_group_create(pSmooth, [
        [0, lv.redH], [1, zH], [2, lv.rhsH], [3, lv.invRhoH]
      ]),
      smoothBlk: rt.ulg_gpu_bind_group_create(pSmooth, [
        [0, lv.blkH], [1, zH], [2, lv.rhsH], [3, lv.invRhoH]
      ]),
      residual: rt.ulg_gpu_bind_group_create(pRes, [
        [0, lv.redH], [1, zH], [2, lv.rhsH], [3, lv.invRhoH], [4, lv.resH]
      ]),
      zeroP: rt.ulg_gpu_bind_group_create(pZero, [
        [0, lv.redH], [1, zH]
      ]),
      restrictRes: null,
      restrictRho: null,
      prolongAdd: null
    };
    if (idx + 1 < levels.length) {
      const coarse = levels[idx + 1];
      bgs.restrictRes = rt.ulg_gpu_bind_group_create(pRestrict, [
        [0, lv.redH], [1, lv.resH], [2, coarse.rhsH]
      ]);
      bgs.restrictRho = rt.ulg_gpu_bind_group_create(pRestrictRho, [
        [0, lv.redH], [1, lv.invRhoH], [2, coarse.invRhoH]
      ]);
      bgs.prolongAdd = rt.ulg_gpu_bind_group_create(pProlong, [
        [0, lv.redH], [1, zH], [2, coarse.pH]
      ]);
    }
    return bgs;
  });

  const zH = levels[0].pH;
  const fineInvRhoH = levels[0].invRhoH;
  const fineRedH = levels[0].redH;

  // PCG bind groups (strictly matching layout: 'auto' referenced bindings)
  const bgSpmvD = rt.ulg_gpu_bind_group_create(pSpmv, [
    [0, fineRedH], [1, dH], [3, fineInvRhoH], [4, apH]
  ]);
  const bgResX = rt.ulg_gpu_bind_group_create(pRes, [
    [0, fineRedH], [1, xH], [2, levels[0].rhsH], [3, fineInvRhoH], [4, rH]
  ]);
  const bgZeroX = rt.ulg_gpu_bind_group_create(pZero, [[0, fineRedH], [1, xH]]);
  const bgCopyRtoMgRhs = rt.ulg_gpu_bind_group_create(pCopy, [[0, fineRedH], [1, levels[0].rhsH], [2, rH]]);
  const bgCopyZtoD = rt.ulg_gpu_bind_group_create(pCopy, [[0, fineRedH], [1, dH], [2, zH]]);
  const bgAxpyX = rt.ulg_gpu_bind_group_create(pAxpy, [[0, opParamH], [1, xH], [2, dH]]);
  const bgAxpyR = rt.ulg_gpu_bind_group_create(pAxpy, [[0, opParamH], [1, rH], [2, apH]]);
  const bgAxpyD = rt.ulg_gpu_bind_group_create(pAxpy, [[0, opParamH], [1, dH], [2, zH]]);
  const bgShiftX = rt.ulg_gpu_bind_group_create(pShift, [[0, opParamH], [1, xH]]);
  const bgShiftZ = rt.ulg_gpu_bind_group_create(pShift, [[0, opParamH], [1, zH]]);

  const bgDotRZ = rt.ulg_gpu_bind_group_create(pDot1, [[0, red1ParamH], [1, rH], [2, zH], [3, partialsH]]);
  const bgDotDAp = rt.ulg_gpu_bind_group_create(pDot1, [[0, red1ParamH], [1, dH], [2, apH], [3, partialsH]]);
  const bgDotX = rt.ulg_gpu_bind_group_create(pDot1, [[0, red1ParamH], [1, xH], [2, xH], [3, partialsH]]);
  const bgDotZ = rt.ulg_gpu_bind_group_create(pDot1, [[0, red1ParamH], [1, zH], [2, zH], [3, partialsH]]);
  const bgDotDiv = rt.ulg_gpu_bind_group_create(pDot1, [[0, red1ParamH], [1, divScratchH], [2, divScratchH], [3, partialsH]]);

  // Dynamically pre-allocate arbitrary ceil(log64(N)) ping-pong reduction stages (supports 128^3, 256^3, ...)
  const redStages = [];
  {
    let curCount = wg1Fine;
    let srcIsA = true;
    let stageIdx = 0;
    while (curCount > 1) {
      const nextWg = Math.ceil(curCount / 64);
      const paramH = alloc(48, UNI, `pcg-red-stage-u-${stageIdx}`);
      rt.ulg_gpu_arena_write(paramH, packPressureParams({ nx, ny, nz, count: curCount }));
      const inBufH = srcIsA ? partialsH : partialsBH;
      const outBufH = srcIsA ? partialsBH : partialsH;
      const bg = rt.ulg_gpu_bind_group_create(pDot2, [
        [0, paramH], [3, inBufH], [4, outBufH]
      ]);
      redStages.push({ count: curCount, wg: nextWg, paramH, bg, outBufH });
      curCount = nextWg;
      srcIsA = !srcIsA;
      stageIdx += 1;
    }
  }

  const bgMacRhs = rt.ulg_gpu_bind_group_create(pMacRhs, [
    [0, opParamH], [1, velFacesH], [4, divScratchH]
  ]);
  const bgMacDiv = rt.ulg_gpu_bind_group_create(pMacDiv, [
    [0, opParamH], [1, velFacesH], [4, divScratchH]
  ]);
  const bgMacProj = rt.ulg_gpu_bind_group_create(pMacProj, [
    [0, opParamH], [1, velFacesH], [2, xH], [3, fineInvRhoH]
  ]);

  function writeLevelUniforms(sigma, dt = 1.0) {
    for (const lv of levels) {
      rt.ulg_gpu_arena_write(lv.redH, packPressureParams({
        nx: lv.n, ny: lv.n, nz: lv.n, color: 0,
        invH: lv.invH, invH2: lv.invH2, dt, sigma, omega: 1.0, count: lv.count
      }));
      rt.ulg_gpu_arena_write(lv.blkH, packPressureParams({
        nx: lv.n, ny: lv.n, nz: lv.n, color: 1,
        invH: lv.invH, invH2: lv.invH2, dt, sigma, omega: 1.0, count: lv.count
      }));
    }
    rt.ulg_gpu_arena_write(red1ParamH, packPressureParams({ nx, ny, nz, count: N }));
    for (const st of redStages) {
      rt.ulg_gpu_arena_write(st.paramH, packPressureParams({ nx, ny, nz, count: st.count }));
    }
  }

  function encodeVCycle(dispatches, levelIdx) {
    const lv = levels[levelIdx];
    const bg = levelBgs[levelIdx];
    const wg3 = lv.wg3;
    if (levelIdx === levels.length - 1) {
      // Strictly symmetric coarsest smoother (Red -> Black -> Black -> Red) so M^{-1} is SPD for any coarseSweeps
      const symSweeps = Math.max(1, Math.ceil(coarseSweeps / 2));
      for (let s = 0; s < symSweeps; s++) {
        dispatches.push([pSmooth, bg.smoothRed, wg3, wg3, wg3]);
        dispatches.push([pSmooth, bg.smoothBlk, wg3, wg3, wg3]);
        dispatches.push([pSmooth, bg.smoothBlk, wg3, wg3, wg3]);
        dispatches.push([pSmooth, bg.smoothRed, wg3, wg3, wg3]);
      }
      return;
    }
    // Pre-smooth (Red -> Black)
    for (let s = 0; s < preSmooth; s++) {
      dispatches.push([pSmooth, bg.smoothRed, wg3, wg3, wg3]);
      dispatches.push([pSmooth, bg.smoothBlk, wg3, wg3, wg3]);
    }
    // Fine residual & full-weighting restriction
    dispatches.push([pRes, bg.residual, wg3, wg3, wg3]);
    const coarse = levels[levelIdx + 1];
    const cwg3 = coarse.wg3;
    dispatches.push([pRestrict, bg.restrictRes, cwg3, cwg3, cwg3]);
    // Zero coarse correction & recurse
    dispatches.push([pZero, levelBgs[levelIdx + 1].zeroP, coarse.wg1, 1, 1]);
    encodeVCycle(dispatches, levelIdx + 1);
    // Trilinear prolongation + add
    dispatches.push([pProlong, bg.prolongAdd, wg3, wg3, wg3]);
    // Symmetric post-smooth (Black -> Red)
    for (let s = 0; s < postSmooth; s++) {
      dispatches.push([pSmooth, bg.smoothBlk, wg3, wg3, wg3]);
      dispatches.push([pSmooth, bg.smoothRed, wg3, wg3, wg3]);
    }
  }

  async function reduceStats(dotBg) {
    const encH = rt.ulg_gpu_encoder_begin('pcg-reduce');
    const dispatches = [[pDot1, dotBg, wg1Fine, 1, 1]];
    let rem = wg1Fine;
    let resBufH = partialsH;
    let stageIdx = 0;
    while (rem > 1) {
      const st = redStages[stageIdx];
      if (!st) {
        throw new Error(`[ulg2-pressure-mg] Missing reduction stage ${stageIdx} for rem=${rem}`);
      }
      dispatches.push([pDot2, st.bg, st.wg, 1, 1]);
      rem = st.wg;
      resBufH = st.outBufH;
      stageIdx += 1;
    }
    if (rem !== 1) {
      throw new Error(`[ulg2-pressure-mg] Multi-level reduction invariant failed: rem=${rem}`);
    }
    rt.ulg_gpu_dispatch_pass(encH, dispatches, 'pcg-reduce-pass');
    rt.ulg_gpu_submit(encH);
    const enc = device.createCommandEncoder();
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(resBufH), 0, rt.ulg_gpu_arena_get(redReadH), 0, 16);
    device.queue.submit([enc.finish()]);
    const readBuf = rt.ulg_gpu_arena_get(redReadH);
    await readBuf.mapAsync(GPUMapMode.READ);
    const vals = new Float32Array(readBuf.getMappedRange().slice(0));
    readBuf.unmap();
    return { dotAB: vals[0], dotAA: vals[1], sumA: vals[2], maxAbsA: vals[3] };
  }

  async function readScalarBuffer(bufH) {
    const enc = device.createCommandEncoder();
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(bufH), 0, rt.ulg_gpu_arena_get(fieldReadH), 0, N * 4);
    device.queue.submit([enc.finish()]);
    const rb = rt.ulg_gpu_arena_get(fieldReadH);
    await rb.mapAsync(GPUMapMode.READ);
    const out = new Float32Array(rb.getMappedRange().slice(0));
    rb.unmap();
    return out;
  }

  function restrictInvRhoHierarchy() {
    const encH = rt.ulg_gpu_encoder_begin('mg-invrho');
    const dispatches = [];
    for (let i = 0; i + 1 < levels.length; i++) {
      const cwg = levels[i + 1].wg3;
      dispatches.push([pRestrictRho, levelBgs[i].restrictRho, cwg, cwg, cwg]);
    }
    if (dispatches.length) {
      rt.ulg_gpu_dispatch_pass(encH, dispatches, 'mg-invrho-pass');
    }
    rt.ulg_gpu_submit(encH);
  }

  async function solvePressureMgPcg({
    rhs,
    invRho = null,
    sigma = 0.0,
    maxIters = 25,
    tol = 1e-6,
    zeroMean = (sigma === 0.0)
  }) {
    const invRhoArr = invRho || new Float32Array(N).fill(1.0);
    writeLevelUniforms(sigma);
    rt.ulg_gpu_arena_write(fineInvRhoH, invRhoArr);
    restrictInvRhoHierarchy();
    rt.ulg_gpu_arena_write(rH, rhs);

    // Zero initial guess x = 0; r = rhs; apply V-cycle z = M^{-1} r
    const initEnc = rt.ulg_gpu_encoder_begin('pcg-init');
    const initDisp = [
      [pZero, bgZeroX, wg1Fine, 1, 1],
      [pCopy, bgCopyRtoMgRhs, wg1Fine, 1, 1],
      [pZero, levelBgs[0].zeroP, wg1Fine, 1, 1]
    ];
    encodeVCycle(initDisp, 0);
    rt.ulg_gpu_dispatch_pass(initEnc, initDisp, 'pcg-init-vcycle');
    rt.ulg_gpu_submit(initEnc);

    if (zeroMean) {
      const zStats = await reduceStats(bgDotZ);
      const meanZ = zStats.sumA / N;
      rt.ulg_gpu_arena_write(opParamH, packPressureParams({ nx, ny, nz, scalarA: -meanZ, count: N }));
      const shEnc = rt.ulg_gpu_encoder_begin('pcg-z-shift');
      rt.ulg_gpu_dispatch_pass(shEnc, [
        [pShift, bgShiftZ, wg1Fine, 1, 1],
        [pCopy, bgCopyZtoD, wg1Fine, 1, 1]
      ]);
      rt.ulg_gpu_submit(shEnc);
    } else {
      const cpEnc = rt.ulg_gpu_encoder_begin('pcg-copy-zd');
      rt.ulg_gpu_dispatch_pass(cpEnc, [[pCopy, bgCopyZtoD, wg1Fine, 1, 1]]);
      rt.ulg_gpu_submit(cpEnc);
    }

    let rzStats = await reduceStats(bgDotRZ);
    let rzOld = rzStats.dotAB;
    let resInf = rzStats.maxAbsA;
    let resL2 = Math.sqrt(Math.max(0, rzStats.dotAA) / N);
    let iters = 0;

    for (let k = 0; k < maxIters && resInf > tol; k++) {
      iters = k + 1;
      // Ap = A * d
      const spEnc = rt.ulg_gpu_encoder_begin('pcg-spmv');
      rt.ulg_gpu_dispatch_pass(spEnc, [[pSpmv, bgSpmvD, wg3Fine, wg3Fine, wg3Fine]]);
      rt.ulg_gpu_submit(spEnc);

      const dApStats = await reduceStats(bgDotDAp);
      const dAp = dApStats.dotAB;
      if (!Number.isFinite(dAp) || Math.abs(dAp) < 1e-30) break;
      const alpha = rzOld / dAp;

      // x += alpha * d
      rt.ulg_gpu_arena_write(opParamH, packPressureParams({
        nx, ny, nz, scalarA: 1.0, scalarB: alpha, count: N
      }));
      const updX = rt.ulg_gpu_encoder_begin('pcg-upd-x');
      rt.ulg_gpu_dispatch_pass(updX, [[pAxpy, bgAxpyX, wg1Fine, 1, 1]]);
      rt.ulg_gpu_submit(updX);

      // r -= alpha * Ap
      rt.ulg_gpu_arena_write(opParamH, packPressureParams({
        nx, ny, nz, scalarA: 1.0, scalarB: -alpha, count: N
      }));
      const updR = rt.ulg_gpu_encoder_begin('pcg-upd-r');
      const rDisp = [
        [pAxpy, bgAxpyR, wg1Fine, 1, 1],
        [pCopy, bgCopyRtoMgRhs, wg1Fine, 1, 1],
        [pZero, levelBgs[0].zeroP, wg1Fine, 1, 1]
      ];
      encodeVCycle(rDisp, 0);
      rt.ulg_gpu_dispatch_pass(updR, rDisp, 'pcg-vcycle');
      rt.ulg_gpu_submit(updR);

      if (zeroMean) {
        const zStats = await reduceStats(bgDotZ);
        const meanZ = zStats.sumA / N;
        rt.ulg_gpu_arena_write(opParamH, packPressureParams({ nx, ny, nz, scalarA: -meanZ, count: N }));
        const shEnc = rt.ulg_gpu_encoder_begin('pcg-z-shift');
        rt.ulg_gpu_dispatch_pass(shEnc, [[pShift, bgShiftZ, wg1Fine, 1, 1]]);
        rt.ulg_gpu_submit(shEnc);
      }

      rzStats = await reduceStats(bgDotRZ);
      const rzNew = rzStats.dotAB;
      resInf = rzStats.maxAbsA;
      resL2 = Math.sqrt(Math.max(0, rzStats.dotAA) / N);
      if (resInf <= tol || Math.abs(rzOld) < 1e-30) break;

      const beta = rzNew / rzOld;
      rt.ulg_gpu_arena_write(opParamH, packPressureParams({
        nx, ny, nz, scalarA: beta, scalarB: 1.0, count: N
      }));
      const updD = rt.ulg_gpu_encoder_begin('pcg-upd-d');
      rt.ulg_gpu_dispatch_pass(updD, [[pAxpy, bgAxpyD, wg1Fine, 1, 1]]);
      rt.ulg_gpu_submit(updD);
      rzOld = rzNew;
    }

    if (zeroMean) {
      const xStats = await reduceStats(bgDotX);
      const meanX = xStats.sumA / N;
      rt.ulg_gpu_arena_write(opParamH, packPressureParams({ nx, ny, nz, scalarA: -meanX, count: N }));
      const shEnc = rt.ulg_gpu_encoder_begin('pcg-x-shift');
      rt.ulg_gpu_dispatch_pass(shEnc, [[pShift, bgShiftX, wg1Fine, 1, 1]]);
      rt.ulg_gpu_submit(shEnc);
    }

    // Recompute exact true residual r = rhs - A x
    rt.ulg_gpu_arena_write(levels[0].rhsH, rhs);
    const chkEnc = rt.ulg_gpu_encoder_begin('pcg-true-res');
    rt.ulg_gpu_dispatch_pass(chkEnc, [[pRes, bgResX, wg3Fine, wg3Fine, wg3Fine]]);
    rt.ulg_gpu_submit(chkEnc);
    const finalStats = await reduceStats(bgDotRZ);
    const pressure = await readScalarBuffer(xH);

    return {
      pressure,
      iterations: iters,
      levelsCount: levels.length,
      finalResidualInf: finalStats.maxAbsA,
      finalResidualL2: Math.sqrt(Math.max(0, finalStats.dotAA) / N),
      scalarDof: N,
      velocitySpaceDof: 3 * N,
      dofReductionFactor: 3.0
    };
  }

  async function projectMacVelocity({
    velFaces,
    invRho = null,
    dt = 0.01,
    maxIters = 25,
    tol = 1e-6,
    refinementPasses = 2
  }) {
    const invRhoArr = invRho || new Float32Array(N).fill(1.0);
    const hVal = domainLen / nx;
    const invH = 1.0 / hVal;
    writeLevelUniforms(0.0, dt);
    rt.ulg_gpu_arena_write(fineInvRhoH, invRhoArr);
    rt.ulg_gpu_arena_write(velFacesH, velFaces);

    // Measure pre-projection divergence
    rt.ulg_gpu_arena_write(opParamH, packPressureParams({
      nx, ny, nz, invH, invH2: invH * invH, dt, count: N
    }));
    const preDivEnc = rt.ulg_gpu_encoder_begin('mac-pre-div');
    rt.ulg_gpu_dispatch_pass(preDivEnc, [[pMacDiv, bgMacDiv, wg3Fine, wg3Fine, wg3Fine]]);
    rt.ulg_gpu_submit(preDivEnc);
    const preDivStats = await reduceStats(bgDotDiv);

    const totalPressure = new Float32Array(N);
    let totalIters = 0;
    let lastSolve = null;
    let postDivStats = preDivStats;

    // Defect-correction projection passes reach f32 machine-precision divergence (< 1e-5)
    for (let pass = 0; pass < Math.max(1, refinementPasses); pass++) {
      rt.ulg_gpu_arena_write(opParamH, packPressureParams({
        nx, ny, nz, invH, invH2: invH * invH, dt, count: N
      }));
      const rhsEnc = rt.ulg_gpu_encoder_begin('mac-rhs');
      rt.ulg_gpu_dispatch_pass(rhsEnc, [[pMacRhs, bgMacRhs, wg3Fine, wg3Fine, wg3Fine]]);
      rt.ulg_gpu_submit(rhsEnc);
      const rhsArr = await readScalarBuffer(divScratchH);

      lastSolve = await solvePressureMgPcg({
        rhs: rhsArr,
        invRho: invRhoArr,
        sigma: 0.0,
        maxIters,
        tol: tol / Math.max(dt, 1e-6),
        zeroMean: true
      });
      totalIters += lastSolve.iterations;
      for (let i = 0; i < N; i++) totalPressure[i] += lastSolve.pressure[i];

      rt.ulg_gpu_arena_write(opParamH, packPressureParams({
        nx, ny, nz, invH, invH2: invH * invH, dt, count: N
      }));
      const projEnc = rt.ulg_gpu_encoder_begin('mac-project');
      rt.ulg_gpu_dispatch_pass(projEnc, [
        [pMacProj, bgMacProj, wg3Fine, wg3Fine, wg3Fine],
        [pMacDiv, bgMacDiv, wg3Fine, wg3Fine, wg3Fine]
      ]);
      rt.ulg_gpu_submit(projEnc);
      postDivStats = await reduceStats(bgDotDiv);
      if (postDivStats.maxAbsA <= tol) break;
    }

    const copyEnc = device.createCommandEncoder();
    copyEnc.copyBufferToBuffer(rt.ulg_gpu_arena_get(velFacesH), 0, rt.ulg_gpu_arena_get(velReadH), 0, N * 16);
    device.queue.submit([copyEnc.finish()]);
    const vrb = rt.ulg_gpu_arena_get(velReadH);
    await vrb.mapAsync(GPUMapMode.READ);
    const projectedVelFaces = new Float32Array(vrb.getMappedRange().slice(0));
    vrb.unmap();

    return {
      ...lastSolve,
      pressure: totalPressure,
      iterations: totalIters,
      preDivInf: preDivStats.maxAbsA,
      postDivInf: postDivStats.maxAbsA,
      postDivL2: Math.sqrt(Math.max(0, postDivStats.dotAA) / N),
      projectedVelFaces
    };
  }

  return {
    nx,
    ny,
    nz,
    scalarDof: N,
    velocitySpaceDof: 3 * N,
    dofReductionFactor: 3.0,
    levelsCount: levels.length,
    solvePressureMgPcg,
    projectMacVelocity,
    destroy() {
      rt.ulg_gpu_destroy_owned(owned);
    }
  };
}

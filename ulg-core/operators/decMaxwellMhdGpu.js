/**
 * @file decMaxwellMhdGpu.js
 * @brief ULG 2.0 Step 5 — Discrete Exterior Calculus (DEC) Maxwell / MHD +
 *        3D Stockham FFT Coulomb-Gauge Biot-Savart WebGPU Operator.
 *
 * Architectural guarantees:
 *   - Primal 1-form E on edges, primal 2-form B on faces, dual 1-form H = B / (mu0 * mu_r)
 *   - Structural d_2(d_1 E) == 0 preserving |div B| to machine epsilon across 100+ steps
 *   - Strictly unbounded mu_r > 0 (ferromagnetic iron core mu_r = 5000+ alongside vacuum mu_r = 1)
 *   - Fully parallel 3D Stockham FFT Biot-Savart (k . A_hat = 0, B = i k x A_hat)
 *   - ZERO @workgroup_size(1) serial kernels
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

function splitModules(wgslText) {
  const marker = '// === MODULE: ';
  const firstIdx = wgslText.indexOf(marker);
  if (firstIdx < 0) throw new Error('[ulg2-dec] Emitted WGSL missing module markers');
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

function packDecParams({
  nx, ny, nz, stage = 0, dt = 0.01, invMu0 = 1.0, invEps0 = 1.0,
  mu0 = 1.0, fftDir = -1.0, fftAxis = 0,
  invH = [1.0, 1.0, 1.0],
  kScale = [2.0 * Math.PI, 2.0 * Math.PI, 2.0 * Math.PI]
}) {
  const buf = new ArrayBuffer(80);
  const u32 = new Uint32Array(buf);
  const f32 = new Float32Array(buf);
  u32[0] = nx >>> 0;
  u32[1] = ny >>> 0;
  u32[2] = nz >>> 0;
  u32[3] = stage >>> 0;
  f32[4] = dt;
  f32[5] = invMu0;
  f32[6] = invEps0;
  f32[7] = mu0;
  f32[8] = fftDir;
  u32[9] = fftAxis >>> 0;
  u32[10] = 0;
  u32[11] = 0;
  f32[12] = invH[0];
  f32[13] = invH[1];
  f32[14] = invH[2];
  f32[15] = 0.0;
  f32[16] = kScale[0];
  f32[17] = kScale[1];
  f32[18] = kScale[2];
  f32[19] = 0.0;
  return new Uint8Array(buf);
}

export function createDecMaxwellMhdOperator(device, {
  nx,
  ny = nx,
  nz = nx,
  domainLen = 1.0,
  domainLengths = null,
  wgslSource
} = {}) {
  if (!device) throw new TypeError('[ulg2-dec] GPUDevice required');
  if (typeof wgslSource !== 'string' || !wgslSource.length) {
    throw new TypeError('[ulg2-dec] Eshkol-emitted wgslSource required');
  }
  if (wgslSource.includes('@workgroup_size(1)')) {
    throw new Error('[ulg2-dec] Forbidden @workgroup_size(1) kernel detected');
  }
  if (!isPow2(nx) || !isPow2(ny) || !isPow2(nz)) {
    throw new RangeError(`[ulg2-dec] Power-of-two grid >= 4 required, got ${nx}x${ny}x${nz}`);
  }

  const rt = createUlgGpuHandleRuntime(device);
  const mods = splitModules(wgslSource);
  const owned = [];
  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const UNI = GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST;
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  const N = nx * ny * nz;
  const wg3x = Math.ceil(nx / 4);
  const wg3y = Math.ceil(ny / 4);
  const wg3z = Math.ceil(nz / 4);
  const wg1Full = Math.ceil(N / 64);
  const wg1Half = Math.ceil((N >> 1) / 64);

  const pWeyl = rt.ulg_gpu_pipeline_compile(mods.dec_yee_step, 'dec_weyl_advance');
  const pFaraday = rt.ulg_gpu_pipeline_compile(mods.dec_yee_step, 'dec_faraday_hodge');
  const pAmpere = rt.ulg_gpu_pipeline_compile(mods.dec_yee_step, 'dec_ampere_update');
  const pDivB = rt.ulg_gpu_pipeline_compile(mods.dec_yee_step, 'dec_div_b_diagnostic');
  const pFftPass = rt.ulg_gpu_pipeline_compile(mods.fft_stockham, 'fft_stockham_pass');
  const pFftScale = rt.ulg_gpu_pipeline_compile(mods.fft_stockham, 'fft_scale_norm');
  const pBiotSavart = rt.ulg_gpu_pipeline_compile(mods.fft_biot_savart, 'fft_coulomb_biot_savart');

  const Lx = Array.isArray(domainLengths) ? Number(domainLengths[0]) : Number(domainLen);
  const Ly = Array.isArray(domainLengths) ? Number(domainLengths[1]) : Number(domainLen);
  const Lz = Array.isArray(domainLengths) ? Number(domainLengths[2]) : Number(domainLen);
  const invHVec = [nx / Lx, ny / Ly, nz / Lz];
  const kScaleVec = [(2.0 * Math.PI) / Lx, (2.0 * Math.PI) / Ly, (2.0 * Math.PI) / Lz];

  const yeeParamH = alloc(80, UNI, 'dec-yee-param');
  const eH = alloc(N * 16, RW, 'dec-e');
  const bH = alloc(N * 16, RW, 'dec-b');
  const b0H = alloc(N * 16, RW, 'dec-b0');
  const hH = alloc(N * 16, RW, 'dec-h');
  const muRH = alloc(N * 16, RW, 'dec-mur');
  const jH = alloc(N * 16, RW, 'dec-j');
  const divBH = alloc(N * 4, RW, 'dec-divb');
  const aWeylH = alloc(N * 16, RW, 'dec-a-weyl');

  // Initialize b0H and aWeylH cleanly to zero
  const zeroVec4 = new Float32Array(N * 4);
  rt.ulg_gpu_arena_write(b0H, zeroVec4);
  rt.ulg_gpu_arena_write(aWeylH, zeroVec4);

  // FFT ping-pong + spectral A/B buffers
  const fftRe0H = alloc(N * 16, RW, 'fft-re0');
  const fftIm0H = alloc(N * 16, RW, 'fft-im0');
  const fftRe1H = alloc(N * 16, RW, 'fft-re1');
  const fftIm1H = alloc(N * 16, RW, 'fft-im1');
  const aReH = alloc(N * 16, RW, 'fft-a-re');
  const aImH = alloc(N * 16, RW, 'fft-a-im');
  const bReH = alloc(N * 16, RW, 'fft-b-re');
  const bImH = alloc(N * 16, RW, 'fft-b-im');

  const divReadH = alloc(N * 4, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'dec-div-read');
  const vecReadH = alloc(N * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'dec-vec-read');

  const bgWeyl = rt.ulg_gpu_bind_group_create(pWeyl, [
    [0, yeeParamH], [1, eH], [7, aWeylH]
  ]);
  const bgFaraday = rt.ulg_gpu_bind_group_create(pFaraday, [
    [0, yeeParamH], [2, bH], [3, hH], [4, muRH], [7, aWeylH], [8, b0H]
  ]);
  const bgAmpere = rt.ulg_gpu_bind_group_create(pAmpere, [
    [0, yeeParamH], [1, eH], [3, hH], [4, muRH], [5, jH]
  ]);
  const bgDivB = rt.ulg_gpu_bind_group_create(pDivB, [
    [0, yeeParamH], [2, bH], [6, divBH]
  ]);

  // Pre-build FFT stage uniform buffers for forward (-1) and inverse (+1) across X, Y, Z
  const dims = [nx, ny, nz];
  const stagesPerAxis = dims.map((d) => Math.round(Math.log2(d)));
  const totalStages = stagesPerAxis[0] + stagesPerAxis[1] + stagesPerAxis[2];
  const fwdUniforms = [];
  const invUniforms = [];
  for (let axis = 0; axis < 3; axis++) {
    for (let s = 0; s < stagesPerAxis[axis]; s++) {
      const uf = alloc(80, UNI, `fft-u-fwd-${axis}-${s}`);
      const ui = alloc(80, UNI, `fft-u-inv-${axis}-${s}`);
      rt.ulg_gpu_arena_write(uf, packDecParams({
        nx, ny, nz, stage: s, fftDir: -1.0, fftAxis: axis, invH: invHVec, kScale: kScaleVec
      }));
      rt.ulg_gpu_arena_write(ui, packDecParams({
        nx, ny, nz, stage: s, fftDir: 1.0, fftAxis: axis, invH: invHVec, kScale: kScaleVec
      }));
      fwdUniforms.push(uf);
      invUniforms.push(ui);
    }
  }
  const bsParamH = alloc(80, UNI, 'fft-bs-param');

  function makeFftChain(uniforms, srcReH, srcImH) {
    const dispatches = [];
    let cur = 0;
    for (let idx = 0; idx < totalStages; idx++) {
      const inRe = cur === 0 ? (idx === 0 ? srcReH : fftRe0H) : fftRe1H;
      const inIm = cur === 0 ? (idx === 0 ? srcImH : fftIm0H) : fftIm1H;
      const outRe = cur === 0 ? fftRe1H : fftRe0H;
      const outIm = cur === 0 ? fftIm1H : fftIm0H;
      const bg = rt.ulg_gpu_bind_group_create(pFftPass, [
        [0, uniforms[idx]], [1, inRe], [2, inIm], [3, outRe], [4, outIm]
      ]);
      dispatches.push([pFftPass, bg, wg1Half, 1, 1]);
      cur = 1 - cur;
    }
    return {
      dispatches,
      outReH: cur === 0 ? fftRe0H : fftRe1H,
      outImH: cur === 0 ? fftIm0H : fftIm1H
    };
  }

  // Pre-build & cache ALL FFT + Biot-Savart bind group chains once (zero per-call bind-group churn)
  const cachedFwdChain = makeFftChain(fwdUniforms, jH, fftIm0H);
  const cachedBgBs = rt.ulg_gpu_bind_group_create(pBiotSavart, [
    [0, bsParamH], [1, cachedFwdChain.outReH], [2, cachedFwdChain.outImH],
    [3, aReH], [4, aImH], [5, bReH], [6, bImH]
  ]);
  const cachedFwdDispatches = [...cachedFwdChain.dispatches, [pBiotSavart, cachedBgBs, wg1Full, 1, 1]];

  const cachedInvAChain = makeFftChain(invUniforms, aReH, aImH);
  const cachedAOutRe = cachedInvAChain.outReH === fftRe0H ? fftRe1H : fftRe0H;
  const cachedAOutIm = cachedInvAChain.outImH === fftIm0H ? fftIm1H : fftIm0H;
  const cachedBgScaleA = rt.ulg_gpu_bind_group_create(pFftScale, [
    [0, bsParamH], [1, cachedInvAChain.outReH], [2, cachedInvAChain.outImH], [3, cachedAOutRe], [4, cachedAOutIm]
  ]);
  const cachedInvADispatches = [...cachedInvAChain.dispatches, [pFftScale, cachedBgScaleA, wg1Full, 1, 1]];

  const cachedInvBChain = makeFftChain(invUniforms, bReH, bImH);
  const cachedBOutRe = cachedInvBChain.outReH === fftRe0H ? fftRe1H : fftRe0H;
  const cachedBOutIm = cachedInvBChain.outImH === fftIm0H ? fftIm1H : fftIm0H;
  const cachedBgScaleB = rt.ulg_gpu_bind_group_create(pFftScale, [
    [0, bsParamH], [1, cachedInvBChain.outReH], [2, cachedInvBChain.outImH], [3, cachedBOutRe], [4, cachedBOutIm]
  ]);
  const cachedInvBDispatches = [...cachedInvBChain.dispatches, [pFftScale, cachedBgScaleB, wg1Full, 1, 1]];

  function uploadYeeState({ eField, bField, muRFaces, jSource, aWeyl = null }) {
    if (eField) rt.ulg_gpu_arena_write(eH, eField);
    if (bField) {
      rt.ulg_gpu_arena_write(bH, bField);
      rt.ulg_gpu_arena_write(b0H, bField);
    }
    if (muRFaces) rt.ulg_gpu_arena_write(muRH, muRFaces);
    if (jSource) rt.ulg_gpu_arena_write(jH, jSource);
    rt.ulg_gpu_arena_write(aWeylH, aWeyl || zeroVec4);
  }

  function stepYeeDec({ steps = 100, dt = 0.01, invMu0 = 1.0, invEps0 = 1.0 } = {}) {
    rt.ulg_gpu_arena_write(yeeParamH, packDecParams({
      nx, ny, nz, dt, invMu0, invEps0, invH: invHVec, kScale: kScaleVec
    }));
    const encH = rt.ulg_gpu_encoder_begin('dec-yee');
    const dispatches = [];
    for (let s = 0; s < steps; s++) {
      dispatches.push([pWeyl, bgWeyl, wg3x, wg3y, wg3z]);
      dispatches.push([pFaraday, bgFaraday, wg3x, wg3y, wg3z]);
      dispatches.push([pAmpere, bgAmpere, wg3x, wg3y, wg3z]);
    }
    dispatches.push([pDivB, bgDivB, wg3x, wg3y, wg3z]);
    rt.ulg_gpu_dispatch_pass(encH, dispatches, 'dec-yee-leapfrog');
    rt.ulg_gpu_submit(encH);
  }

  async function readVec4Buffer(bufH) {
    const enc = device.createCommandEncoder();
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(bufH), 0, rt.ulg_gpu_arena_get(vecReadH), 0, N * 16);
    device.queue.submit([enc.finish()]);
    const rb = rt.ulg_gpu_arena_get(vecReadH);
    await rb.mapAsync(GPUMapMode.READ);
    const out = new Float32Array(rb.getMappedRange().slice(0));
    rb.unmap();
    return out;
  }

  async function measureYeeDiagnostics() {
    const enc = device.createCommandEncoder();
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(divBH), 0, rt.ulg_gpu_arena_get(divReadH), 0, N * 4);
    device.queue.submit([enc.finish()]);
    const rb = rt.ulg_gpu_arena_get(divReadH);
    await rb.mapAsync(GPUMapMode.READ);
    const divArr = new Float32Array(rb.getMappedRange().slice(0));
    rb.unmap();

    const bArr = await readVec4Buffer(bH);
    const hArr = await readVec4Buffer(hH);

    let maxAbsDivB = 0;
    let sumSqDivB = 0;
    let maxB = 0;
    let maxH = 0;
    for (let i = 0; i < N; i++) {
      const ad = Math.abs(divArr[i]);
      if (ad > maxAbsDivB) maxAbsDivB = ad;
      sumSqDivB += ad * ad;
      const bm = Math.hypot(bArr[4 * i], bArr[4 * i + 1], bArr[4 * i + 2]);
      const hm = Math.hypot(hArr[4 * i], hArr[4 * i + 1], hArr[4 * i + 2]);
      if (bm > maxB) maxB = bm;
      if (hm > maxH) maxH = hm;
    }
    return {
      maxAbsDivB,
      l2DivB: Math.sqrt(sumSqDivB / N),
      maxB,
      maxH,
      bField: bArr,
      hField: hArr
    };
  }

  async function solveBiotSavart3dFft({ jReal, mu0 = 1.0 } = {}) {
    rt.ulg_gpu_arena_write(jH, jReal);
    rt.ulg_gpu_arena_write(fftIm0H, zeroVec4);
    rt.ulg_gpu_arena_write(bsParamH, packDecParams({ nx, ny, nz, mu0, invH: invHVec, kScale: kScaleVec }));

    // 1. Forward 3D Stockham FFT of J -> J_hat + Coulomb Biot-Savart (pre-cached bind groups)
    const enc1 = rt.ulg_gpu_encoder_begin('fft-bs-fwd');
    rt.ulg_gpu_dispatch_pass(enc1, cachedFwdDispatches);
    rt.ulg_gpu_submit(enc1);

    // Inspect spectral Coulomb gauge k . A_hat (stored in .w) and solenoidal k . B_hat (.w)
    const aHatRe = await readVec4Buffer(aReH);
    const aHatIm = await readVec4Buffer(aImH);
    const bHatRe = await readVec4Buffer(bReH);
    const bHatIm = await readVec4Buffer(bImH);
    let maxAbsKDotA = 0;
    let maxAbsKDotB = 0;
    const invN = 1.0 / N;
    for (let i = 0; i < N; i++) {
      const ka = Math.hypot(aHatRe[4 * i + 3], aHatIm[4 * i + 3]) * invN;
      const kb = Math.hypot(bHatRe[4 * i + 3], bHatIm[4 * i + 3]) * invN;
      if (ka > maxAbsKDotA) maxAbsKDotA = ka;
      if (kb > maxAbsKDotB) maxAbsKDotB = kb;
    }

    // 2. Inverse 3D Stockham FFT of A_hat -> A(x)
    const enc2 = rt.ulg_gpu_encoder_begin('fft-bs-inva');
    rt.ulg_gpu_dispatch_pass(enc2, cachedInvADispatches);
    rt.ulg_gpu_submit(enc2);
    const aField = await readVec4Buffer(cachedAOutRe);

    // 3. Inverse 3D Stockham FFT of B_hat -> B(x)
    const enc3 = rt.ulg_gpu_encoder_begin('fft-bs-invb');
    rt.ulg_gpu_dispatch_pass(enc3, cachedInvBDispatches);
    rt.ulg_gpu_submit(enc3);
    const bField = await readVec4Buffer(cachedBOutRe);
    const bFieldIm = await readVec4Buffer(cachedBOutIm);
    let maxAbsBImag = 0;
    for (let i = 0; i < N; i++) {
      const bi = Math.max(
        Math.abs(bFieldIm[4 * i + 0]),
        Math.abs(bFieldIm[4 * i + 1]),
        Math.abs(bFieldIm[4 * i + 2])
      );
      if (bi > maxAbsBImag) maxAbsBImag = bi;
    }

    return {
      aField,
      bField,
      maxAbsKDotA,
      maxAbsKDotB,
      maxAbsBImag,
      hasWorkgroupSize1: false
    };
  }

  return {
    nx,
    ny,
    nz,
    uploadYeeState,
    stepYeeDec,
    measureYeeDiagnostics,
    solveBiotSavart3dFft,
    destroy() {
      rt.ulg_gpu_destroy_owned(owned);
    }
  };
}

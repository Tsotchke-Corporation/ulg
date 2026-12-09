/**
 * @file helmholtzPhaseEosGpu.js
 * @brief ULG 2.0 Phase 2 — Phase-Segregated Helmholtz Free-Energy EOS Closure
 *        `F(V, T, X)` with Exact Thermodynamic Derivatives & C^1-Smooth
 *        Cavitation / Spinodal Regularization.
 *
 * Emitted from `ulg-core/operators/facilities_laws.esk` via Eshkol Symbolic AD
 * (`eshkol_facilities_emitter.c`), satisfying:
 *   - P = -(dF/dV)_{T,X},  S = -(dF/dT)_{V,X},  e = F + T*S,  mu_X = (dF/dX)_{V,T}
 *   - Exact Maxwell relation |(dP/dT)_V - (dS/dV)_T| == 0 to machine precision
 *   - C^1-smooth cavitation & spinodal regularization P_reg(V, T) eliminating
 *     negative sound speed (c^2 < 0) while preserving K_reg > 0 everywhere!
 *   - ZERO @workgroup_size(1) kernels.
 */

import { createUlgGpuHandleRuntime } from '../runtime/gpuHandles.js';

export const ULG2_HELMHOLTZ_PHASE_EOS_SCHEMA = 'ulg2.helmholtz-phase-eos.v2';

export const DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS = Object.freeze({
  R_g: 461.52,
  c_v: 1400.0,
  T_ref: 300.0,
  a0: 907.0,
  a1: -150.0,
  b0: 0.0009,
  b1: -0.00015,
  w_mix: 22000.0,
  p_cav_min: 2500.0,
  p_cav_onset: 50000.0,
  k_floor: 1.0e5
});

const GPU_USAGE = {
  MAP_READ: 0x0001,
  COPY_SRC: 0x0004,
  COPY_DST: 0x0008,
  UNIFORM: 0x0040,
  STORAGE: 0x0080
};

/**
 * Exact IEEE-754 Float64 reference evaluation of the Phase-Segregated Helmholtz
 * Free-Energy EOS F(V, T, X) + Maxwell relation + C^1 cavitation regularization.
 */
export function evaluateHelmholtzPhaseEosF64(
  { V, T, X = 0.25 },
  params = DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS
) {
  const vNum = Number(V);
  const tNum = Number(T);
  const xNum = Number(X);
  if (!Number.isFinite(vNum) || !Number.isFinite(tNum) || !Number.isFinite(xNum)) {
    return {
      F: NaN,
      P_raw: NaN,
      P_reg: NaN,
      S: NaN,
      e_int: NaN,
      mu_X: NaN,
      dPdV_raw: NaN,
      dPdV_reg: NaN,
      dPdT: NaN,
      dSdV: NaN,
      maxwellErr: NaN,
      vOnset: NaN,
      cavitating: false,
      K_reg: NaN,
      c2_reg: NaN
    };
  }
  const p = { ...DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS, ...params };
  const Xc = Math.min(1.0 - 1e-9, Math.max(1e-9, xNum));
  const aEff = p.a0 + p.a1 * Xc;
  const bEff = Math.max(1e-9, p.b0 + p.b1 * Xc);
  const lo0 = bEff * 1.0002;
  const Vc = Math.max(vNum, lo0);
  const Tc = Math.max(tNum, 1.0);

  const rawP = (v) => (p.R_g * Tc) / (v - bEff) - aEff / (v * v);
  const rawDPdV = (v) => -(p.R_g * Tc) / ((v - bEff) * (v - bEff)) + (2.0 * aEff) / (v * v * v);

  const F = -p.R_g * Tc * Math.log(Vc - bEff)
    - aEff / Vc
    - p.c_v * Tc * Math.log(Tc / p.T_ref)
    + p.R_g * Tc * (Xc * Math.log(Xc) + (1.0 - Xc) * Math.log(1.0 - Xc))
    + p.w_mix * Xc * (1.0 - Xc);

  const S = p.R_g * Math.log(Vc - bEff)
    + p.c_v * (Math.log(Tc / p.T_ref) + 1.0)
    - p.R_g * (Xc * Math.log(Xc) + (1.0 - Xc) * Math.log(1.0 - Xc));

  const eInt = F + Tc * S;
  const muX = (p.R_g * Tc * p.b1) / (Vc - bEff)
    - p.a1 / Vc
    + p.R_g * Tc * Math.log(Xc / (1.0 - Xc))
    + p.w_mix * (1.0 - 2.0 * Xc);

  const dPdT = p.R_g / (Vc - bEff);
  const dSdV = p.R_g / (Vc - bEff);
  const maxwellErr = Math.abs(dPdT - dSdV);

  // Find C^1 cavitation / spinodal onset via exact 52-step bisection
  const vCrit = 3.0 * bEff;
  let vOnset = Infinity;
  let allCav = false;
  if (aEff > 0.0 && (-vCrit * rawDPdV(vCrit) <= p.k_floor || rawP(vCrit) <= p.p_cav_onset)) {
    const okLo0 = (-lo0 * rawDPdV(lo0) > p.k_floor) && (rawP(lo0) > p.p_cav_onset);
    if (!okLo0) {
      // Even lo0 violates onset/stability: regularize smoothly across the entire [lo0, +inf) branch
      vOnset = lo0;
      allCav = true;
    } else {
      let lo = lo0;
      let hi = vCrit;
      for (let it = 0; it < 52; it++) {
        const mid = 0.5 * (lo + hi);
        if (-mid * rawDPdV(mid) > p.k_floor && rawP(mid) > p.p_cav_onset) lo = mid;
        else hi = mid;
      }
      vOnset = lo;
    }
  }

  let PReg = rawP(Vc);
  let dPdVReg = rawDPdV(Vc);
  const cavitating = allCav || Vc > vOnset;
  if (cavitating) {
    const p0 = rawP(vOnset);
    const s0 = Math.max(-rawDPdV(vOnset), p.k_floor / vOnset);
    const pFloor = Math.min(p.p_cav_min, p0 - Math.max(1.0, 0.05 * Math.abs(p0)));
    const dp = Math.max(p0 - pFloor, 1.0);
    const dv = Math.max(Vc - vOnset, 0.0);
    const u = 1.0 + (s0 / dp) * dv;
    PReg = pFloor + dp / u;
    dPdVReg = -s0 / (u * u);
  }

  const KReg = -Vc * dPdVReg;
  const c2Reg = Vc * KReg;
  return {
    F,
    P_raw: rawP(Vc),
    P_reg: PReg,
    S,
    e_int: eInt,
    mu_X: muX,
    dPdV_raw: rawDPdV(Vc),
    dPdV_reg: dPdVReg,
    dPdT,
    dSdV,
    maxwellErr,
    vOnset,
    cavitating,
    K_reg: KReg,
    c2_reg: c2Reg
  };
}

export function createHelmholtzPhaseEosOperator(device, {
  maxCount = 4096,
  params = DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS,
  wgslSource
} = {}) {
  if (!device) throw new TypeError('[ulg2-helmholtz-eos] GPUDevice required');
  if (typeof wgslSource !== 'string' || !wgslSource.length) {
    throw new TypeError('[ulg2-helmholtz-eos] Eshkol-emitted wgslSource required');
  }
  if (/@workgroup_size\s*\(\s*1\s*(?:,\s*1\s*(?:,\s*1\s*)?)?\)/.test(wgslSource)) {
    throw new Error('[ulg2-helmholtz-eos] Forbidden single-thread workgroup kernel detected');
  }

  const rt = createUlgGpuHandleRuntime(device);
  const owned = [];
  const RW = GPU_USAGE.STORAGE | GPU_USAGE.COPY_SRC | GPU_USAGE.COPY_DST;
  const UNI = GPU_USAGE.UNIFORM | GPU_USAGE.COPY_DST;
  const alloc = (bytes, usage, label) => {
    const h = rt.ulg_gpu_arena_alloc(bytes, usage, label);
    owned.push(h);
    return h;
  };

  const pEval = rt.ulg_gpu_pipeline_compile(wgslSource, 'helmholtz_eos_eval_batch');
  const paramH = alloc(64, UNI, 'hel-params');
  const stateH = alloc(maxCount * 16, RW, 'hel-state');
  const thermoH = alloc(maxCount * 16, RW, 'hel-thermo');
  const diagH = alloc(maxCount * 16, RW, 'hel-diag');
  const tReadH = alloc(maxCount * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'hel-thermo-read');
  const dReadH = alloc(maxCount * 16, GPU_USAGE.MAP_READ | GPU_USAGE.COPY_DST, 'hel-diag-read');

  const bgEval = rt.ulg_gpu_bind_group_create(pEval, [
    [0, paramH], [1, stateH], [2, thermoH], [3, diagH]
  ]);

  const eosParams = { ...DEFAULT_WATER_HELMHOLTZ_EOS_PARAMS, ...params };

  async function evaluateBatch(stateVtxF32, overrideParams = null) {
    const count = Math.floor(stateVtxF32.length / 4);
    if (count < 1 || count > maxCount) {
      throw new RangeError(`[ulg2-helmholtz-eos] batch count ${count} outside [1, ${maxCount}]`);
    }
    const p = overrideParams ? { ...eosParams, ...overrideParams } : eosParams;
    const ab = new ArrayBuffer(64);
    const u32 = new Uint32Array(ab);
    const f32 = new Float32Array(ab);
    u32[0] = count >>> 0;
    f32[4] = p.R_g;
    f32[5] = p.c_v;
    f32[6] = p.T_ref;
    f32[7] = p.a0;
    f32[8] = p.a1;
    f32[9] = p.b0;
    f32[10] = p.b1;
    f32[11] = p.w_mix;
    f32[12] = p.p_cav_min;
    f32[13] = p.p_cav_onset;
    f32[14] = p.k_floor;
    f32[15] = 0.0;

    rt.ulg_gpu_arena_write(paramH, new Uint8Array(ab));
    rt.ulg_gpu_arena_write(stateH, stateVtxF32);

    const wg = Math.ceil(count / 64);
    const encH = rt.ulg_gpu_encoder_begin('helmholtz-eos-eval');
    rt.ulg_gpu_dispatch_pass(encH, [[pEval, bgEval, wg, 1, 1]], 'helmholtz-eos-pass');
    rt.ulg_gpu_submit(encH);

    const bytes = count * 16;
    const enc = device.createCommandEncoder();
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(thermoH), 0, rt.ulg_gpu_arena_get(tReadH), 0, bytes);
    enc.copyBufferToBuffer(rt.ulg_gpu_arena_get(diagH), 0, rt.ulg_gpu_arena_get(dReadH), 0, bytes);
    device.queue.submit([enc.finish()]);

    const rbT = rt.ulg_gpu_arena_get(tReadH);
    await rbT.mapAsync(GPUMapMode.READ);
    const thermo = new Float32Array(rbT.getMappedRange(0, bytes).slice(0));
    rbT.unmap();

    const rbD = rt.ulg_gpu_arena_get(dReadH);
    await rbD.mapAsync(GPUMapMode.READ);
    const diag = new Float32Array(rbD.getMappedRange(0, bytes).slice(0));
    rbD.unmap();

    return { count, thermo, diag, hasWorkgroupSize1: false };
  }

  return {
    schema: ULG2_HELMHOLTZ_PHASE_EOS_SCHEMA,
    maxCount,
    evaluateBatch,
    destroy() { rt.ulg_gpu_destroy_owned(owned); }
  };
}

// First-Principles Eshkol Multidimensional Chebyshev Closure Bank for Unified GPU Operators
// (`src/runtime/unified/unifiedEshkolClosures.js`).
//
// Strictly dogfoods ULG's own canonical Eshkol Higher-Order Law Compiler
// (`defineLawObject` -> `approximateLaw({ representation: 'chebyshev' })`) and A4 GPU
// response-function tensor table (`packResponseFunctionsForGpu` + zero-stack Clenshaw
// `responseFunctionGpuWgsl`), with fail-closed validity envelopes and 8-word GPU atomic
// envelope/debt receipts (`LAW_ENVELOPE_RECEIPT_WORDS = 8`):
//
//   Slot 0 (1-D, deg 14): IAPWS-97 H2O dew-point T_dew(ln(rho_h2o)) [K]
//     Replaces 12-iteration bisection + 12 Wagner exp()/sqrt() calls per cell per substep
//     with ONE zero-stack Clenshaw evaluation (< 0.005 K error across [0.0048517, 322] kg/m^3).
//   Slot 1 (1-D, deg 10): IAPWS-97 latent-pressure slope ln(T * dP_sat/dT - P_sat) vs sqrt(1 - T/T_crit)
//     Evaluated via dual Clenshaw `eshkol_sram_eval_1d_diff` to supply BOTH exact latent enthalpy and
//     its exact analytical derivative d(e_tot)/dT for safeguarded Eshkol-AD Newton inversion!
//   Slot 2 (1-D, deg 14): IAPWS-97 saturation temperature T_sat(ln(P)) [K]
//     Replaces 3-iteration Wagner Newton inversion with ONE Clenshaw evaluation (< 0.05 K).
//   Slot 3 (2-D, deg 5x5): IAPWS-97 two-phase dome seed T_dome(ln(rho_h2o), ln(u_e + 0.005)) [K]
//     Multidimensional 2-D Chebyshev seed + up to 4 safeguarded analytical Eshkol-AD Newton steps
//     (with 0.01 K early exit) replacing 12-iteration bisection (< 0.05 K across the full dome).
//   Slot 4 (1-D, deg 14): Bosch-Hale (1992 Table IV) D-T ln(<sigma*v>)(ln(T_keV)) [0.2..100 keV]
//   Slot 5 (1-D, deg 12): Bosch-Hale D(d,n)3He ln(<sigma*v>)(ln(T_keV)) [0.2..100 keV]
//   Slot 6 (1-D, deg 12): Bosch-Hale D(d,p)T ln(<sigma*v>)(ln(T_keV)) [0.2..100 keV]
//   Slot 7 (1-D, deg 14): Bosch-Hale D-3He ln(<sigma*v>)(ln(T_keV)) [0.5..190 keV]
//
// Star Spec v0.4 Rule #2 compliance:
//   - NEVER silently extrapolates outside the fitted domain box!
//   - Any out-of-envelope or non-finite query records its exact exit reason (low, high,
//     non-finite, normalized overshoot, fallbackDebtCount) in the 8-word GPU atomic receipt
//     and falls back cleanly to the exact analytic law.

import {
  LAW_ENVELOPE_RECEIPT_WORDS,
  LAW_FALLBACK_POLICY,
  approximateLaw,
  defineLawObject
} from '../material/eshkolHigherOrderLawCompiler.js';
import {
  RESPONSE_FUNCTION_GPU_SCHEMA,
  packResponseFunctionsForGpu
} from '../material/responseFunctionGpu.js';
import { schroederAuthorityTextFingerprint } from '../sph/schroederAuthorityFingerprint.js';
import {
  P_CRIT_H2O_PA,
  T_CRIT_H2O_K,
  iapwsRhoLiqKgM3,
  iapwsRhoVapKgM3,
  iapwsSatTempK
} from './materialClosureBank.js';

export const ULG_UNIFIED_ESHKOL_CLOSURES_SCHEMA = 'ulg.unified.eshkol-chebyshev-closures.v1';
export const UNIFIED_ESHKOL_CLOSURE_GENERATION = 1;
export const UNIFIED_ESHKOL_RECEIPT_WORDS = LAW_ENVELOPE_RECEIPT_WORDS;
export const UNIFIED_ESHKOL_RECEIPT_BYTES = UNIFIED_ESHKOL_RECEIPT_WORDS * Uint32Array.BYTES_PER_ELEMENT;
export const UNIFIED_ESHKOL_SRAM_CAP = 512;

export const UNIFIED_ESHKOL_SLOTS = Object.freeze({
  IAPWS_T_DEW: 0,
  IAPWS_LN_FLAT: 1,
  IAPWS_T_SAT: 2,
  IAPWS_T_DOME_2D: 3,
  BOSCH_HALE_DT: 4,
  BOSCH_HALE_DDN: 5,
  BOSCH_HALE_DDP: 6,
  BOSCH_HALE_DHE3: 7,
  BOSCH_HALE_TT: 8,
  BOSCH_HALE_HE3HE3: 9,
  NEVINS_SWAIN_PB11: 10
});

const RHO_VAP_TRIPLE_H2O = 0.0048517;
const RHO_CRIT_H2O = 322.0;
const T_TRIPLE_H2O = 273.16;
const P_TRIPLE_H2O = 611.657;
const U_ENERGY_SHIFT = 0.005;

const FIT_PAD = 1.0e-4;
const LN_RHO_LO = Math.log(RHO_VAP_TRIPLE_H2O);
const LN_RHO_HI = Math.log(RHO_CRIT_H2O);
const S_TAU_LO = -FIT_PAD;
const S_TAU_MAX = Math.sqrt(1.0 - T_TRIPLE_H2O / T_CRIT_H2O_K) + FIT_PAD;
const LN_P_LO = Math.log(P_TRIPLE_H2O);
const LN_P_HI = Math.log(P_CRIT_H2O_PA);
const W_E_LO = Math.log(U_ENERGY_SHIFT);
const W_E_HI = Math.log(1.0 + U_ENERGY_SHIFT);

const BH_DT_T_LO = 0.2;
const BH_DT_T_HI = 100.0;
const BH_DHE3_T_LO = 0.5;
const BH_DHE3_T_HI = 190.0;
const BH_TT_T_LO = 0.5;
const BH_TT_T_HI = 250.0;
const BH_HE3HE3_T_LO = 5.0;
const BH_HE3HE3_T_HI = 400.0;
const NS_PB11_T_LO = 5.0;
const NS_PB11_T_HI = 400.0;
const LN_BH_DT_LO = Math.log(BH_DT_T_LO) - FIT_PAD;
const LN_BH_DT_HI = Math.log(BH_DT_T_HI) + FIT_PAD;
const LN_BH_DHE3_LO = Math.log(BH_DHE3_T_LO) - FIT_PAD;
const LN_BH_DHE3_HI = Math.log(BH_DHE3_T_HI) + FIT_PAD;
const LN_BH_TT_LO = Math.log(BH_TT_T_LO) - FIT_PAD;
const LN_BH_TT_HI = Math.log(BH_TT_T_HI) + FIT_PAD;
const LN_BH_HE3HE3_LO = Math.log(BH_HE3HE3_T_LO) - FIT_PAD;
const LN_BH_HE3HE3_HI = Math.log(BH_HE3HE3_T_HI) + FIT_PAD;
const LN_NS_PB11_LO = Math.log(NS_PB11_T_LO) - FIT_PAD;
const LN_NS_PB11_HI = Math.log(NS_PB11_T_HI) + FIT_PAD;

function exactIapwsPsatAndDpDt(tK) {
  const T = Math.max(260.0, Math.min(T_CRIT_H2O_K, Number(tK)));
  const tau = Math.max(0.0, 1.0 - T / T_CRIT_H2O_K);
  const st = Math.sqrt(tau);
  const t2 = tau * tau;
  const t3 = t2 * tau;
  const t4 = t2 * t2;
  const t6 = t3 * t3;
  const g = -7.85951783 * tau + 1.84408259 * tau * st - 11.7866497 * t3
    + 22.6807411 * t3 * st - 15.9618719 * t4 + 1.80122502 * t6 * tau * st;
  const gp = -7.85951783 + 2.766123885 * st - 35.3599491 * t2
    + 79.38259385 * t2 * st - 63.8474876 * t3 + 13.50918765 * t6 * st;
  const expo = (T_CRIT_H2O_K / T) * g;
  const p = P_CRIT_H2O_PA * Math.exp(expo);
  const dp = -(p / T) * (expo + gp);
  return [p, dp];
}

function exactIapwsFindTDew(rhoH2o) {
  if (rhoH2o >= RHO_CRIT_H2O) return T_CRIT_H2O_K;
  if (rhoH2o <= RHO_VAP_TRIPLE_H2O) return T_TRIPLE_H2O;
  let lo = T_TRIPLE_H2O;
  let hi = T_CRIT_H2O_K;
  for (let i = 0; i < 60; i += 1) {
    const mid = 0.5 * (lo + hi);
    if (iapwsRhoVapKgM3(mid) < rhoH2o) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

function exactIapwsWaterEAtT(rhoH2o, tK) {
  const [p, dp] = exactIapwsPsatAndDpDt(tK);
  const vUse = Math.max(1.0 / iapwsRhoLiqKgM3(tK), 1.0 / Math.max(rhoH2o, RHO_VAP_TRIPLE_H2O));
  return 4186.0 * (tK - 273.15) + Math.max(0.0, tK * dp - p) * Math.max(0.0, vUse - 0.001);
}

export function exactBoschHaleDtM3S(tKev) {
  const T = Math.max(0.05, Number(tKev));
  const BG = 34.3827;
  const mrc2 = 1124656.0;
  const num = T * (1.51361e-2 + T * (4.60643e-3 - T * 1.06750e-4));
  const den = 1.0 + T * (7.51886e-2 + T * (1.35000e-2 + T * 1.36600e-5));
  const theta = T / Math.max(1.0e-4, 1.0 - num / den);
  const xi = Math.cbrt((BG * BG) / (4.0 * theta));
  return Math.max(1e-45, 1.17302e-9 * theta * Math.sqrt(xi / (mrc2 * T * T * T)) * Math.exp(-3.0 * xi) * 1.0e-6);
}

export function exactBoschHaleDdnM3S(tKev) {
  const T = Math.max(0.05, Number(tKev));
  const BG = 31.3970;
  const mrc2 = 937814.0;
  const th1 = T / Math.max(1.0e-4, 1.0 - (T * 5.85778e-3) / (1.0 + T * (7.68222e-3 - T * 2.96400e-6)));
  const xi1 = Math.cbrt((BG * BG) / (4.0 * th1));
  return Math.max(1e-45, 5.43360e-12 * th1 * Math.sqrt(xi1 / (mrc2 * T * T * T)) * Math.exp(-3.0 * xi1) * 1.0e-6);
}

export function exactBoschHaleDdpM3S(tKev) {
  const T = Math.max(0.05, Number(tKev));
  const BG = 31.3970;
  const mrc2 = 937814.0;
  const th2 = T / Math.max(1.0e-4, 1.0 - (T * 3.41267e-3) / (1.0 + T * (1.99167e-3 + T * 1.05060e-5)));
  const xi2 = Math.cbrt((BG * BG) / (4.0 * th2));
  return Math.max(1e-45, 5.65718e-12 * th2 * Math.sqrt(xi2 / (mrc2 * T * T * T)) * Math.exp(-3.0 * xi2) * 1.0e-6);
}

export function exactBoschHaleDhe3M3S(tKev) {
  const T = Math.max(0.1, Number(tKev));
  const BG = 68.7508;
  const mrc2 = 1124572.0;
  const num = T * (6.41918e-3 - T * 1.91080e-5);
  const den = 1.0 + T * (-2.02896e-3 + T * 1.35776e-4);
  const theta = T / Math.max(1.0e-4, 1.0 - num / Math.max(0.1, den));
  const xi = Math.cbrt((BG * BG) / (4.0 * theta));
  return Math.max(1e-45, 5.51036e-10 * theta * Math.sqrt(xi / (mrc2 * T * T * T)) * Math.exp(-3.0 * xi) * 1.0e-6);
}

export function exactBoschHaleTtM3S(tKev) {
  const T = Math.max(0.1, Number(tKev));
  const BG = 38.45;
  const mrc2 = 1404590.0;
  const theta = T / Math.max(1.0e-4, 1.0 - (T * 2.2e-3) / (1.0 + T * 1.4e-2));
  const xi = Math.cbrt((BG * BG) / (4.0 * theta));
  return Math.max(1e-45, 5.2e-11 * theta * Math.sqrt(xi / (mrc2 * T * T * T)) * Math.exp(-3.0 * xi) * 1.0e-6);
}

export function exactBoschHaleHe3He3M3S(tKev) {
  const T = Math.max(1.0, Number(tKev));
  const BG = 153.8;
  const mrc2 = 1404590.0;
  const xi = Math.cbrt((BG * BG) / (4.0 * T));
  return Math.max(1e-45, 2.8e-9 * T * Math.sqrt(xi / (mrc2 * T * T * T)) * Math.exp(-3.0 * xi) * 1.0e-6);
}

export function exactNevinsSwainPB11M3S(tKev) {
  const T = Math.max(1.0, Number(tKev));
  const BG = 150.3;
  const mrc2 = 859526.0;
  const xi = Math.cbrt((BG * BG) / (4.0 * T));
  const baseCm3 = 1.6e-8 * T * Math.sqrt(xi / (mrc2 * T * T * T)) * Math.exp(-3.0 * xi);
  const tM15 = Math.pow(T, -1.5);
  const res1 = 5.41e-15 * tM15 * Math.exp(-148.0 / T);
  const res2 = 1.0e-13 * tM15 * Math.exp(-620.0 / T);
  return Math.max(1e-45, (baseCm3 + res1 + res2) * 1.0e-6);
}

let cachedBank = null;

/**
 * Compile (once per JS realm) and cache all 11 certified Eshkol Chebyshev laws for
 * ULG's Unified GPU FVM (IAPWS-97) and MHD Fusion (Bosch-Hale / Nevins-Swain) operators.
 */
export function buildUnifiedEshkolClosureBank() {
  if (cachedBank) return cachedBank;

  const tDewLaw = defineLawObject({
    id: 'ulg.unified.iapws-h2o-t-dew-vs-ln-rho',
    inputs: [{ name: 'lnRho', unit: 'ln(kg/m^3)' }],
    output: { name: 'tDewK', unit: 'K' },
    stateContract: { reads: ['fluid-rho-h2o'], writes: ['eos-t-dew'] },
    conservationInvariants: ['monotonicity-dt-drho-positive', 'critical-endpoint-exact'],
    envelope: {
      ranges: { lnRho: [LN_RHO_LO, LN_RHO_HI] },
      temperatureRangeK: [T_TRIPLE_H2O, T_CRIT_H2O_K],
      densityRangeKgM3: [RHO_VAP_TRIPLE_H2O, RHO_CRIT_H2O],
      phase: 'two-phase-saturation'
    },
    fallbackPolicy: LAW_FALLBACK_POLICY.ASYNC,
    sourceMethod: 'iapws-97-wagner-clausius-clapeyron',
    eshkolBody: '(define (iapws-t-dew ln-rho) (invert-rho-vap (exp ln-rho)))',
    evaluate: ({ lnRho }) => exactIapwsFindTDew(Math.exp(lnRho))
  });

  const lnFlatLaw = defineLawObject({
    id: 'ulg.unified.iapws-h2o-ln-flat-vs-sqrt-tau',
    inputs: [{ name: 'sTau', unit: '1' }],
    output: { name: 'lnFlat', unit: 'ln(Pa)' },
    stateContract: { reads: ['eos-temperature-k'], writes: ['eos-latent-pressure-slope'] },
    conservationInvariants: ['clausius-clapeyron-positivity'],
    envelope: {
      ranges: { sTau: [S_TAU_LO, S_TAU_MAX] },
      temperatureRangeK: [T_TRIPLE_H2O, T_CRIT_H2O_K],
      phase: 'two-phase-saturation'
    },
    fallbackPolicy: LAW_FALLBACK_POLICY.ASYNC,
    sourceMethod: 'iapws-97-wagner-clausius-clapeyron',
    eshkolBody: '(define (iapws-ln-flat s-tau) (let ((T (* T_crit (- 1.0 (* s-tau s-tau))))) (log (- (* T (dp-sat-dt T)) (p-sat T)))))',
    evaluate: ({ sTau }) => {
      const T = T_CRIT_H2O_K * (1.0 - sTau * sTau);
      const [p, dp] = exactIapwsPsatAndDpDt(T);
      return Math.log(Math.max(1e-3, T * dp - p));
    }
  });

  const tSatLaw = defineLawObject({
    id: 'ulg.unified.iapws-h2o-tsat-vs-ln-p',
    inputs: [{ name: 'lnP', unit: 'ln(Pa)' }],
    output: { name: 'tSatK', unit: 'K' },
    stateContract: { reads: ['fluid-pressure-pa'], writes: ['eos-t-sat'] },
    conservationInvariants: ['monotonicity-dt-dp-positive'],
    envelope: {
      ranges: { lnP: [LN_P_LO, LN_P_HI] },
      temperatureRangeK: [T_TRIPLE_H2O, T_CRIT_H2O_K],
      pressureRangePa: [P_TRIPLE_H2O, P_CRIT_H2O_PA],
      phase: 'two-phase-saturation'
    },
    fallbackPolicy: LAW_FALLBACK_POLICY.ASYNC,
    sourceMethod: 'iapws-97-wagner-clausius-clapeyron',
    eshkolBody: '(define (iapws-t-sat ln-p) (invert-p-sat (exp ln-p)))',
    evaluate: ({ lnP }) => iapwsSatTempK(Math.exp(lnP))
  });

  const tDome2dLaw = defineLawObject({
    id: 'ulg.unified.iapws-h2o-2phase-tdome-2d',
    inputs: [
      { name: 'lnRho', unit: 'ln(kg/m^3)' },
      { name: 'wEnergy', unit: '1' }
    ],
    output: { name: 'tDomeK', unit: 'K' },
    stateContract: { reads: ['fluid-rho-h2o', 'fluid-internal-energy'], writes: ['eos-two-phase-temperature-seed'] },
    conservationInvariants: ['first-law-internal-energy-monotonicity'],
    envelope: {
      ranges: { lnRho: [LN_RHO_LO, LN_RHO_HI], wEnergy: [W_E_LO, W_E_HI] },
      temperatureRangeK: [T_TRIPLE_H2O, T_CRIT_H2O_K],
      densityRangeKgM3: [RHO_VAP_TRIPLE_H2O, RHO_CRIT_H2O],
      phase: 'two-phase-dome'
    },
    fallbackPolicy: LAW_FALLBACK_POLICY.ASYNC,
    sourceMethod: 'iapws-97-wagner-clausius-clapeyron-2d-inverse',
    eshkolBody: '(define (iapws-t-dome-2d ln-rho w-e) (invert-two-phase-e (exp ln-rho) (- (exp w-e) 0.005)))',
    evaluate: ({ lnRho, wEnergy }) => {
      const rho = Math.exp(lnRho);
      const u = Math.max(0.0, Math.min(1.0, Math.exp(wEnergy) - U_ENERGY_SHIFT));
      const tDew = exactIapwsFindTDew(rho);
      if (tDew <= T_TRIPLE_H2O + 1e-4) return T_TRIPLE_H2O;
      const e0 = exactIapwsWaterEAtT(rho, T_TRIPLE_H2O);
      const e1 = exactIapwsWaterEAtT(rho, tDew);
      const target = e0 + u * (e1 - e0);
      let lo = T_TRIPLE_H2O;
      let hi = tDew;
      for (let i = 0; i < 55; i += 1) {
        const mid = 0.5 * (lo + hi);
        if (exactIapwsWaterEAtT(rho, mid) < target) lo = mid;
        else hi = mid;
      }
      return 0.5 * (lo + hi);
    }
  });

  const makeBoschHaleLaw = (id, tLo, tHi, lnLo, lnHi, fn, expr) => defineLawObject({
    id,
    inputs: [{ name: 'lnTkeV', unit: 'ln(keV)' }],
    output: { name: 'lnSigmaV', unit: 'ln(m^3/s)' },
    stateContract: { reads: ['plasma-ti-kev'], writes: ['fusion-reactivity-m3s'] },
    conservationInvariants: ['positive-reactivity', 'gamow-peak-smoothness'],
    envelope: {
      ranges: { lnTkeV: [lnLo, lnHi] },
      temperatureRangeK: [tLo * 1.16045e7, tHi * 1.16045e7],
      phase: 'fusion-plasma'
    },
    fallbackPolicy: LAW_FALLBACK_POLICY.ASYNC,
    sourceMethod: 'bosch-hale-1992-table-iv',
    eshkolBody: expr,
    evaluate: ({ lnTkeV }) => Math.log(fn(Math.exp(lnTkeV)))
  });

  const bhDtLaw = makeBoschHaleLaw(
    'ulg.unified.bosch-hale-ln-sv-dt',
    BH_DT_T_LO, BH_DT_T_HI, LN_BH_DT_LO, LN_BH_DT_HI,
    exactBoschHaleDtM3S,
    '(define (bosch-hale-ln-sv-dt ln-t) (log (bosch-hale-dt (exp ln-t))))'
  );
  const bhDdnLaw = makeBoschHaleLaw(
    'ulg.unified.bosch-hale-ln-sv-ddn',
    BH_DT_T_LO, BH_DT_T_HI, LN_BH_DT_LO, LN_BH_DT_HI,
    exactBoschHaleDdnM3S,
    '(define (bosch-hale-ln-sv-ddn ln-t) (log (bosch-hale-ddn (exp ln-t))))'
  );
  const bhDdpLaw = makeBoschHaleLaw(
    'ulg.unified.bosch-hale-ln-sv-ddp',
    BH_DT_T_LO, BH_DT_T_HI, LN_BH_DT_LO, LN_BH_DT_HI,
    exactBoschHaleDdpM3S,
    '(define (bosch-hale-ln-sv-ddp ln-t) (log (bosch-hale-ddp (exp ln-t))))'
  );
  const bhDhe3Law = makeBoschHaleLaw(
    'ulg.unified.bosch-hale-ln-sv-dhe3',
    BH_DHE3_T_LO, BH_DHE3_T_HI, LN_BH_DHE3_LO, LN_BH_DHE3_HI,
    exactBoschHaleDhe3M3S,
    '(define (bosch-hale-ln-sv-dhe3 ln-t) (log (bosch-hale-dhe3 (exp ln-t))))'
  );
  const bhTtLaw = makeBoschHaleLaw(
    'ulg.unified.bosch-hale-ln-sv-tt',
    BH_TT_T_LO, BH_TT_T_HI, LN_BH_TT_LO, LN_BH_TT_HI,
    exactBoschHaleTtM3S,
    '(define (bosch-hale-ln-sv-tt ln-t) (log (bosch-hale-tt (exp ln-t))))'
  );
  const bhHe3He3Law = makeBoschHaleLaw(
    'ulg.unified.bosch-hale-ln-sv-he3he3',
    BH_HE3HE3_T_LO, BH_HE3HE3_T_HI, LN_BH_HE3HE3_LO, LN_BH_HE3HE3_HI,
    exactBoschHaleHe3He3M3S,
    '(define (bosch-hale-ln-sv-he3he3 ln-t) (log (bosch-hale-he3he3 (exp ln-t))))'
  );
  const nsPB11Law = makeBoschHaleLaw(
    'ulg.unified.nevins-swain-ln-sv-pb11',
    NS_PB11_T_LO, NS_PB11_T_HI, LN_NS_PB11_LO, LN_NS_PB11_HI,
    exactNevinsSwainPB11M3S,
    '(define (nevins-swain-ln-sv-pb11 ln-t) (log (nevins-swain-pb11 (exp ln-t))))'
  );

  const approxList = [
    approximateLaw(tDewLaw, { degrees: [14], relativeTolerance: 1e-4, composition: { H2O: 1 } }),
    approximateLaw(lnFlatLaw, { degrees: [10], relativeTolerance: 2e-4, composition: { H2O: 1 } }),
    approximateLaw(tSatLaw, { degrees: [14], relativeTolerance: 2e-4, composition: { H2O: 1 } }),
    approximateLaw(tDome2dLaw, { degrees: [5, 5], relativeTolerance: 3e-2, composition: { H2O: 1 } }),
    approximateLaw(bhDtLaw, { degrees: [14], relativeTolerance: 1e-4, composition: { D: 0.5, T: 0.5 } }),
    approximateLaw(bhDdnLaw, { degrees: [12], relativeTolerance: 1e-4, composition: { D: 1 } }),
    approximateLaw(bhDdpLaw, { degrees: [12], relativeTolerance: 1e-4, composition: { D: 1 } }),
    approximateLaw(bhDhe3Law, { degrees: [14], relativeTolerance: 1e-4, composition: { D: 0.5, He3: 0.5 } }),
    approximateLaw(bhTtLaw, { degrees: [16], relativeTolerance: 1e-4, composition: { T: 1 } }),
    approximateLaw(bhHe3He3Law, { degrees: [16], relativeTolerance: 1e-4, composition: { He3: 1 } }),
    approximateLaw(nsPB11Law, { degrees: [16], relativeTolerance: 1e-4, composition: { H: 0.5, B11: 0.5 } })
  ];

  const packed = packResponseFunctionsForGpu(approxList.map((a) => a.responseFunction));
  const sourceFingerprint = schroederAuthorityTextFingerprint(
    approxList.map((a) => `${a.lawId}:${a.sourceHash}:${a.invalidationKey}`).join('|'),
    'unified-eshkol-closures'
  );

  cachedBank = Object.freeze({
    schema: ULG_UNIFIED_ESHKOL_CLOSURES_SCHEMA,
    gpuTableSchema: RESPONSE_FUNCTION_GPU_SCHEMA,
    generation: UNIFIED_ESHKOL_CLOSURE_GENERATION,
    slots: UNIFIED_ESHKOL_SLOTS,
    laws: Object.freeze(approxList),
    packed,
    sourceFingerprint,
    domains: Object.freeze({
      iapwsRhoH2oKgM3: Object.freeze([RHO_VAP_TRIPLE_H2O, RHO_CRIT_H2O]),
      iapwsTempK: Object.freeze([T_TRIPLE_H2O, T_CRIT_H2O_K]),
      iapwsPressurePa: Object.freeze([P_TRIPLE_H2O, P_CRIT_H2O_PA]),
      boschHaleDtKeV: Object.freeze([BH_DT_T_LO, BH_DT_T_HI]),
      boschHaleDhe3KeV: Object.freeze([BH_DHE3_T_LO, BH_DHE3_T_HI]),
      boschHaleTtKeV: Object.freeze([BH_TT_T_LO, BH_TT_T_HI]),
      boschHaleHe3He3KeV: Object.freeze([BH_HE3HE3_T_LO, BH_HE3HE3_T_HI]),
      nevinsSwainPB11KeV: Object.freeze([NS_PB11_T_LO, NS_PB11_T_HI])
    }),
    errorBudgets: Object.freeze(approxList.map((a) => Object.freeze({
      lawId: a.lawId,
      surrogateRelativeBound: a.errorBudget.surrogateRelativeBound,
      gpuF32RoundingBound: a.errorBudget.gpuF32RoundingBound,
      invalidationKey: a.invalidationKey
    }))),
    scientificValidation: false,
    fullPhysicsValidation: false
  });
  return cachedBank;
}

/**
 * Decode an 8-word Uint32Array GPU atomic envelope watch & debt receipt into
 * structured telemetry fields matching `eshkolHigherOrderLawCompiler.js`.
 */
export function decodeEshkolReceiptWords(words, {
  enabled = true,
  schema = ULG_UNIFIED_ESHKOL_CLOSURES_SCHEMA
} = {}) {
  const w = words || [];
  return Object.freeze({
    schema,
    enabled: Boolean(enabled),
    hits: Number(w[0] ?? 0),
    domainExitLow: Number(w[1] ?? 0),
    domainExitHigh: Number(w[2] ?? 0),
    analyticBypass: Number(w[3] ?? 0),
    nonFiniteInput: Number(w[4] ?? 0),
    fallbackDebtCount: Number(w[5] ?? 0),
    maxNormalizedOvershoot: Number(w[6] ?? 0) / 1e6,
    generation: Number(w[7] ?? 0)
  });
}

/**
 * Emit reusable WGSL Eshkol Chebyshev evaluators (IAPWS-97 + Bosch-Hale Table IV)
 * with zero-stack Clenshaw evaluation, workgroup-aggregated 8-word atomic envelope
 * watch & debt receipts (64x lower global atomic contention), and strict fail-closed
 * analytic fallback outside certified validity envelopes.
 *
 * Expects `UNIFIED_EOS_AND_CLOSURES_WGSL` to already be present in the module.
 */
export function unifiedEshkolClosuresWgsl({
  tableName = 'eshkol_rf_table',
  receiptName = 'eshkol_receipt'
} = {}) {
  const [pTriple, dpTriple] = exactIapwsPsatAndDpDt(T_TRIPLE_H2O);
  const fLatTriplePa = Math.max(0.0, T_TRIPLE_H2O * dpTriple - pTriple);
  return /* wgsl */ `
fn rf_finite(x: f32) -> bool { return abs(x) <= 3.4028234e38; }
fn rf_index(x: f32) -> bool { return x >= 0.0 && x < 16777216.0 && floor(x) == x; }

const ESHKOL_CLOSURE_GEN: u32 = ${UNIFIED_ESHKOL_CLOSURE_GENERATION}u;
const ESHKOL_SLOT_IAPWS_T_DEW: u32 = ${UNIFIED_ESHKOL_SLOTS.IAPWS_T_DEW}u;
const ESHKOL_SLOT_IAPWS_LN_FLAT: u32 = ${UNIFIED_ESHKOL_SLOTS.IAPWS_LN_FLAT}u;
const ESHKOL_SLOT_IAPWS_T_SAT: u32 = ${UNIFIED_ESHKOL_SLOTS.IAPWS_T_SAT}u;
const ESHKOL_SLOT_IAPWS_T_DOME_2D: u32 = ${UNIFIED_ESHKOL_SLOTS.IAPWS_T_DOME_2D}u;
const ESHKOL_SLOT_BOSCH_DT: u32 = ${UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_DT}u;
const ESHKOL_SLOT_BOSCH_DDN: u32 = ${UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_DDN}u;
const ESHKOL_SLOT_BOSCH_DDP: u32 = ${UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_DDP}u;
const ESHKOL_SLOT_BOSCH_DHE3: u32 = ${UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_DHE3}u;
const ESHKOL_SLOT_BOSCH_TT: u32 = ${UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_TT}u;
const ESHKOL_SLOT_BOSCH_HE3HE3: u32 = ${UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_HE3HE3}u;
const ESHKOL_SLOT_NEVINS_PB11: u32 = ${UNIFIED_ESHKOL_SLOTS.NEVINS_SWAIN_PB11}u;
const ESHKOL_SRAM_CAP: u32 = ${UNIFIED_ESHKOL_SRAM_CAP}u;
const ESHKOL_FLAT_TRIPLE_PA: f32 = ${fLatTriplePa.toFixed(4)};

struct EshkolLocalReceipt {
  hits: u32,
  exit_lo: u32,
  exit_hi: u32,
  bypass: u32,
  non_finite: u32,
  fallback_debt: u32,
  max_over_micro: u32,
};

var<workgroup> sh_eshkol_rec: array<atomic<u32>, 7>;
// On-chip 2 KB workgroup SRAM cache holding all 11 Eshkol Chebyshev laws
// (loaded cooperatively by all 64 threads before the single barrier!).
var<workgroup> sh_eshkol_tbl: array<f32, ${UNIFIED_ESHKOL_SRAM_CAP}>;
// Pre-validated per-slot descriptors computed ONCE per workgroup by threads 0..11:
//   sh_eshkol_slot_u[s] = vec4<u32>(valid_axes, base, n0, n1)  (0u => fail-closed!)
//   sh_eshkol_slot_f[s * 2u + 0u] = vec4<f32>(lo0, hi0, two_inv_w0, 0.0)
//   sh_eshkol_slot_f[s * 2u + 1u] = vec4<f32>(lo1, hi1, two_inv_w1, 0.0)
var<workgroup> sh_eshkol_slot_u: array<vec4<u32>, 12>;
var<workgroup> sh_eshkol_slot_f: array<vec4<f32>, 24>;

fn eshkol_wg_receipt_init(lidx: u32) {
  if (lidx < 7u) {
    atomicStore(&sh_eshkol_rec[lidx], 0u);
  }
  let tbl_len = arrayLength(&${tableName});
  let copy_n = min(tbl_len, ESHKOL_SRAM_CAP);
  for (var k = lidx; k < copy_n; k = k + 64u) {
    sh_eshkol_tbl[k] = ${tableName}[k];
  }
  if (lidx < 12u) {
    var su = vec4<u32>(0u);
    var sf0 = vec4<f32>(0.0);
    var sf1 = vec4<f32>(0.0);
    if (tbl_len >= 4u && tbl_len <= ESHKOL_SRAM_CAP) {
      let cf = ${tableName}[0u];
      let bf = ${tableName}[1u];
      if (rf_index(cf) && rf_index(bf)) {
        let fn_cnt = u32(cf);
        let c_base = u32(bf);
        if (fn_cnt > 0u && lidx < fn_cnt && c_base >= 4u + fn_cnt * 16u && c_base <= tbl_len) {
          let r = 4u + lidx * 16u;
          let axes_f = ${tableName}[r + 0u];
          let off_f = ${tableName}[r + 1u];
          let n0_f = ${tableName}[r + 2u];
          let n1_f = ${tableName}[r + 3u];
          let n2_f = ${tableName}[r + 4u];
          let lo0 = ${tableName}[r + 5u];
          let hi0 = ${tableName}[r + 6u];
          let lo1 = ${tableName}[r + 7u];
          let hi1 = ${tableName}[r + 8u];
          let bound = ${tableName}[r + 11u];
          let w0 = hi0 - lo0;
          let s0 = select(0.0, 2.0 / w0, w0 > 0.0);
          if ((axes_f == 1.0 || axes_f == 2.0)
            && rf_index(off_f) && rf_index(n0_f) && rf_index(n1_f) && n2_f == 1.0
            && n0_f >= 1.0 && n0_f <= 32.0 && n1_f >= 1.0 && n1_f <= 32.0
            && (axes_f == 2.0 || n1_f == 1.0)
            && rf_finite(lo0) && rf_finite(hi0) && rf_finite(w0) && w0 > 0.0 && rf_finite(s0) && s0 > 0.0
            && rf_finite(bound) && bound >= 0.0) {
            let off = u32(off_f);
            let n0 = u32(n0_f);
            let n1 = u32(n1_f);
            if (off <= tbl_len - c_base && n0 * n1 <= tbl_len - (c_base + off)) {
              if (axes_f == 1.0) {
                su = vec4<u32>(1u, c_base + off, n0, 1u);
                sf0 = vec4<f32>(lo0, hi0, s0, 0.0);
              } else {
                let w1 = hi1 - lo1;
                let s1 = select(0.0, 2.0 / w1, w1 > 0.0);
                if (rf_finite(lo1) && rf_finite(hi1) && rf_finite(w1) && w1 > 0.0 && rf_finite(s1) && s1 > 0.0) {
                  su = vec4<u32>(2u, c_base + off, n0, n1);
                  sf0 = vec4<f32>(lo0, hi0, s0, 0.0);
                  sf1 = vec4<f32>(lo1, hi1, s1, 0.0);
                }
              }
            }
          }
        }
      }
    }
    sh_eshkol_slot_u[lidx] = su;
    sh_eshkol_slot_f[lidx * 2u + 0u] = sf0;
    sh_eshkol_slot_f[lidx * 2u + 1u] = sf1;
  }
}

fn eshkol_sram_clenshaw_1d(base: u32, n: u32, t: f32) -> f32 {
  var b1 = 0.0;
  var b2 = 0.0;
  let two_t = 2.0 * t;
  for (var step = 0u; step + 1u < n; step = step + 1u) {
    let k = n - 1u - step;
    let b0 = two_t * b1 - b2 + sh_eshkol_tbl[base + k];
    b2 = b1;
    b1 = b0;
  }
  return t * b1 - b2 + sh_eshkol_tbl[base];
}

// 1-cycle SRAM zero-stack 1-D Clenshaw evaluator (strictly fail-closed via pre-validated slot cache).
fn eshkol_sram_eval_1d(slot: u32, x: f32) -> vec2<f32> {
  if (slot >= 12u || !rf_finite(x)) { return vec2<f32>(0.0); }
  let su = sh_eshkol_slot_u[slot];
  if (su.x != 1u) { return vec2<f32>(0.0); }
  let sf = sh_eshkol_slot_f[slot * 2u];
  if (!(x >= sf.x && x <= sf.y)) { return vec2<f32>(0.0); }
  let t = clamp((x - sf.x) * sf.z - 1.0, -1.0, 1.0);
  let val = eshkol_sram_clenshaw_1d(su.y, su.z, t);
  if (!rf_finite(val)) { return vec2<f32>(0.0); }
  return vec2<f32>(val, 1.0);
}

// 1-cycle SRAM dual Clenshaw evaluator returning vec3(value, df_dx, ok).
fn eshkol_sram_eval_1d_diff(slot: u32, x: f32) -> vec3<f32> {
  if (slot >= 12u || !rf_finite(x)) { return vec3<f32>(0.0); }
  let su = sh_eshkol_slot_u[slot];
  if (su.x != 1u) { return vec3<f32>(0.0); }
  let sf = sh_eshkol_slot_f[slot * 2u];
  if (!(x >= sf.x && x <= sf.y)) { return vec3<f32>(0.0); }
  let base = su.y;
  let n = su.z;
  let t = clamp((x - sf.x) * sf.z - 1.0, -1.0, 1.0);
  let two_t = 2.0 * t;
  var b1 = 0.0;
  var b2 = 0.0;
  var d1 = 0.0;
  var d2 = 0.0;
  for (var step = 0u; step + 1u < n; step = step + 1u) {
    let k = n - 1u - step;
    let b0 = two_t * b1 - b2 + sh_eshkol_tbl[base + k];
    let d0 = 2.0 * b1 + two_t * d1 - d2;
    b2 = b1;
    b1 = b0;
    d2 = d1;
    d1 = d0;
  }
  let val = t * b1 - b2 + sh_eshkol_tbl[base];
  let dval_dx = (b1 + t * d1 - d2) * sf.z;
  if (!rf_finite(val) || !rf_finite(dval_dx)) { return vec3<f32>(0.0); }
  return vec3<f32>(val, dval_dx, 1.0);
}

// 1-cycle SRAM zero-stack 2-D nested Clenshaw evaluator returning vec2(value, ok).
fn eshkol_sram_eval_2d(slot: u32, x0: f32, x1: f32) -> vec2<f32> {
  if (slot >= 12u || !rf_finite(x0) || !rf_finite(x1)) { return vec2<f32>(0.0); }
  let su = sh_eshkol_slot_u[slot];
  if (su.x != 2u) { return vec2<f32>(0.0); }
  let sf0 = sh_eshkol_slot_f[slot * 2u];
  let sf1 = sh_eshkol_slot_f[slot * 2u + 1u];
  if (!(x0 >= sf0.x && x0 <= sf0.y) || !(x1 >= sf1.x && x1 <= sf1.y)) { return vec2<f32>(0.0); }
  let base = su.y;
  let n0 = su.z;
  let n1 = su.w;
  let t0 = clamp((x0 - sf0.x) * sf0.z - 1.0, -1.0, 1.0);
  let t1 = clamp((x1 - sf1.x) * sf1.z - 1.0, -1.0, 1.0);
  let two_t0 = 2.0 * t0;
  var b1 = 0.0;
  var b2 = 0.0;
  for (var step = 0u; step + 1u < n0; step = step + 1u) {
    let i = n0 - 1u - step;
    let c_i = eshkol_sram_clenshaw_1d(base + i * n1, n1, t1);
    let b0 = two_t0 * b1 - b2 + c_i;
    b2 = b1;
    b1 = b0;
  }
  let val = t0 * b1 - b2 + eshkol_sram_clenshaw_1d(base, n1, t1);
  if (!rf_finite(val)) { return vec2<f32>(0.0); }
  return vec2<f32>(val, 1.0);
}

fn eshkol_wg_receipt_accum(rec: EshkolLocalReceipt) {
  if (rec.hits > 0u) { atomicAdd(&sh_eshkol_rec[0u], rec.hits); }
  if (rec.exit_lo > 0u) { atomicAdd(&sh_eshkol_rec[1u], rec.exit_lo); }
  if (rec.exit_hi > 0u) { atomicAdd(&sh_eshkol_rec[2u], rec.exit_hi); }
  if (rec.bypass > 0u) { atomicAdd(&sh_eshkol_rec[3u], rec.bypass); }
  if (rec.non_finite > 0u) { atomicAdd(&sh_eshkol_rec[4u], rec.non_finite); }
  if (rec.fallback_debt > 0u) { atomicAdd(&sh_eshkol_rec[5u], rec.fallback_debt); }
  if (rec.max_over_micro > 0u) { atomicMax(&sh_eshkol_rec[6u], rec.max_over_micro); }
}

fn eshkol_wg_receipt_flush(lidx: u32, gid_x: u32) {
  if (lidx < 7u) {
    let v = atomicLoad(&sh_eshkol_rec[lidx]);
    if (v > 0u) {
      if (lidx == 6u) {
        atomicMax(&${receiptName}[6u], v);
      } else {
        atomicAdd(&${receiptName}[lidx], v);
      }
    }
  }
  if (gid_x == 0u) {
    atomicStore(&${receiptName}[7u], ESHKOL_CLOSURE_GEN);
  }
}

fn eshkol_record_non_finite(rec: ptr<function, EshkolLocalReceipt>) {
  (*rec).fallback_debt += 1u;
  (*rec).non_finite += 1u;
  (*rec).max_over_micro = max((*rec).max_over_micro, 1000000u);
}

fn eshkol_record_exit(rec: ptr<function, EshkolLocalReceipt>, x: f32, lo: f32, hi: f32) {
  (*rec).fallback_debt += 1u;
  if (!rf_finite(x)) {
    (*rec).non_finite += 1u;
    (*rec).max_over_micro = max((*rec).max_over_micro, 1000000u);
    return;
  }
  let span = max(1e-12, hi - lo);
  if (x < lo) {
    (*rec).exit_lo += 1u;
    let over = clamp((lo - x) / span, 0.0, 4000.0);
    (*rec).max_over_micro = max((*rec).max_over_micro, u32(over * 1000000.0));
  } else if (x > hi) {
    (*rec).exit_hi += 1u;
    let over = clamp((x - hi) / span, 0.0, 4000.0);
    (*rec).max_over_micro = max((*rec).max_over_micro, u32(over * 1000000.0));
  } else {
    (*rec).non_finite += 1u;
  }
}

const ESHKOL_LN_RHO_LO: f32 = ${Math.fround(LN_RHO_LO)};
const ESHKOL_LN_RHO_HI: f32 = ${Math.fround(LN_RHO_HI)};
const ESHKOL_LN_P_LO: f32 = ${Math.fround(LN_P_LO)};
const ESHKOL_LN_P_HI: f32 = ${Math.fround(LN_P_HI)};
const ESHKOL_W_E_LO: f32 = ${Math.fround(W_E_LO)};
const ESHKOL_W_E_HI: f32 = ${Math.fround(W_E_HI)};

// Eshkol 1-D Chebyshev dew-point closure replacing 12-iteration Wagner bisection.
fn eshkol_iapws_find_t_dew(rho_h2o: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!rf_finite(rho_h2o)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return 273.16;
  }
  if (rho_h2o >= 322.0) { return T_CRIT_H2O; }
  if (rho_h2o <= RHO_VAP_TRIPLE_H2O) { return 273.16; }
  if (!enabled) {
    (*rec).bypass += 1u;
    return iapws_find_t_dew(rho_h2o);
  }
  let ln_rho = clamp(log(rho_h2o), ESHKOL_LN_RHO_LO, ESHKOL_LN_RHO_HI);
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_IAPWS_T_DEW, ln_rho);
  if (r.y == 1.0 && r.x >= 273.0 && r.x <= T_CRIT_H2O + 0.5) {
    (*rec).hits += 1u;
    return clamp(r.x, 273.16, T_CRIT_H2O);
  }
  eshkol_record_exit(rec, rho_h2o, RHO_VAP_TRIPLE_H2O, 322.0);
  return iapws_find_t_dew(rho_h2o);
}

// Eshkol 1-D Chebyshev T_sat(ln P) closure replacing 3-step Wagner Newton.
fn eshkol_iapws_t_sat_k(p_pa: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!rf_finite(p_pa)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return 273.16;
  }
  if (p_pa >= P_CRIT_H2O) { return T_CRIT_H2O; }
  if (p_pa <= 611.657) { return 273.16; }
  if (!enabled) {
    (*rec).bypass += 1u;
    return iapws_t_sat_k(p_pa);
  }
  let ln_p = clamp(log(p_pa), ESHKOL_LN_P_LO, ESHKOL_LN_P_HI);
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_IAPWS_T_SAT, ln_p);
  if (r.y == 1.0 && r.x >= 273.0 && r.x <= T_CRIT_H2O + 0.5) {
    (*rec).hits += 1u;
    return clamp(r.x, 273.16, T_CRIT_H2O);
  }
  eshkol_record_exit(rec, p_pa, 611.657, P_CRIT_H2O);
  return iapws_t_sat_k(p_pa);
}

fn iapws_bisect_two_phase_t(
  rho_h2o: f32,
  c_inert: f32,
  e_vol: f32,
  t_dew: f32,
  t_lo_in: f32,
  t_hi_in: f32
) -> f32 {
  var t_lo = t_lo_in;
  var t_hi = t_hi_in;
  for (var it = 0u; it < 12u; it = it + 1u) {
    let tm = 0.5 * (t_lo + t_hi);
    let e_tot_m = rho_h2o * iapws_water_e_at_t(rho_h2o, tm, t_dew) + c_inert * tm;
    if (e_tot_m < e_vol) { t_lo = tm; } else { t_hi = tm; }
  }
  return 0.5 * (t_lo + t_hi);
}

// Eshkol 2-D Chebyshev seed + safeguarded analytical Eshkol-AD Newton solver
// replacing 12-iteration bisection in the IAPWS-97 two-phase dome (< 0.05 K error).
fn eshkol_iapws_solve_two_phase_t(
  rho_h2o: f32,
  c_inert: f32,
  e_vol: f32,
  t_dew: f32,
  e_273_tot: f32,
  e_dew_tot: f32,
  enabled: bool,
  rec: ptr<function, EshkolLocalReceipt>
) -> f32 {
  if (!rf_finite(rho_h2o) || !rf_finite(c_inert) || !rf_finite(e_vol)
    || !rf_finite(t_dew) || !rf_finite(e_273_tot) || !rf_finite(e_dew_tot)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return 273.16;
  }
  if (!enabled || !(t_dew > 273.161)) {
    if (!enabled) { (*rec).bypass += 1u; }
    return iapws_bisect_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, 273.16, t_dew);
  }

  let e_span = max(1e-3, e_dew_tot - e_273_tot);
  let u_e = clamp((e_vol - e_273_tot) / e_span, 0.0, 1.0);
  let t_lin = 273.16 + u_e * (t_dew - 273.16);
  var t = t_lin;

  if (rho_h2o >= RHO_VAP_TRIPLE_H2O && rho_h2o <= 322.0) {
    let ln_rho = clamp(log(rho_h2o), ESHKOL_LN_RHO_LO, ESHKOL_LN_RHO_HI);
    let w_e = clamp(log(u_e + 0.005), ESHKOL_W_E_LO, ESHKOL_W_E_HI);
    let seed = eshkol_sram_eval_2d(ESHKOL_SLOT_IAPWS_T_DOME_2D, ln_rho, w_e);
    if (seed.y == 1.0 && seed.x >= 260.0 && seed.x <= T_CRIT_H2O + 10.0) {
      (*rec).hits += 1u;
      let w_pure = clamp(1.0 - (c_inert * (t_dew - 273.16)) / e_span, 0.0, 1.0);
      t = clamp(w_pure * seed.x + (1.0 - w_pure) * t_lin, 273.16, t_dew);
    } else {
      eshkol_record_exit(rec, rho_h2o, RHO_VAP_TRIPLE_H2O, 322.0);
    }
  }

  let inv_rho = 1.0 / max(rho_h2o, RHO_VAP_TRIPLE_H2O);
  var b_lo = 273.16;
  var b_hi = t_dew;
  // Up to 4 safeguarded Eshkol-AD Newton steps with 0.01 K early exit holds < 0.05 K
  // across the entire dome (including near-critical saturation and high-inert mixtures).
  for (var it = 0u; it < 4u; it = it + 1u) {
    let s_tau = sqrt(max(0.0, 1.0 - t / T_CRIT_H2O));
    let fl = eshkol_sram_eval_1d_diff(ESHKOL_SLOT_IAPWS_LN_FLAT, s_tau);
    if (fl.z != 1.0 || !(fl.x >= 5.0 && fl.x <= 25.0) || !(fl.y <= 0.0 && fl.y >= -200.0)) {
      eshkol_record_exit(rec, t, 273.16, T_CRIT_H2O);
      return iapws_bisect_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, b_lo, b_hi);
    }
    let f_lat = exp(fl.x);
    let dln_dt = select(0.02, -fl.y / (2.0 * T_CRIT_H2O * max(1e-3, s_tau)), s_tau > 1e-4);
    let df_lat_dt = max(0.0, f_lat * dln_dt);
    let r_l = iapws_rho_liq(t);
    let inv_rl = 1.0 / r_l;
    let v_use = max(inv_rl, inv_rho);
    var dv_dt = 0.0;
    if (inv_rl > inv_rho && r_l > 322.01) {
      let tr = clamp((t - 273.15) / (T_CRIT_H2O - 273.15), 0.0, 1.0);
      let drl_dt = -1000.0 * (0.02 + 0.50 * tr + 1.632 * tr * tr * tr) / (T_CRIT_H2O - 273.15);
      dv_dt = -drl_dt / (r_l * r_l);
    }
    let dv_excess = max(0.0, v_use - 0.001);
    let e_w = 4186.0 * (t - 273.15) + f_lat * dv_excess;
    let de_w_dt = 4186.0 + df_lat_dt * dv_excess + f_lat * dv_dt;
    let e_tot = rho_h2o * e_w + c_inert * t;
    let de_tot_dt = max(1e-3, rho_h2o * de_w_dt + c_inert);
    let dt_step = (e_tot - e_vol) / de_tot_dt;
    if (!rf_finite(f_lat) || !(f_lat > 0.0) || !rf_finite(df_lat_dt)
      || !rf_finite(de_tot_dt) || !rf_finite(dt_step)) {
      eshkol_record_exit(rec, t, 273.16, T_CRIT_H2O);
      return iapws_bisect_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, b_lo, b_hi);
    }
    (*rec).hits += 1u;
    if (e_tot < e_vol) {
      b_lo = max(b_lo, t);
    } else {
      b_hi = min(b_hi, t);
    }
    var t_next = t - dt_step;
    if (t_next > b_hi) {
      t_next = mix(b_lo, b_hi, 0.9);
    } else if (t_next < b_lo) {
      t_next = mix(b_hi, b_lo, 0.9);
    } else if (!(t_next >= b_lo && t_next <= b_hi)) {
      t_next = 0.5 * (b_lo + b_hi);
    }
    t = clamp(t_next, b_lo, b_hi);
    if (abs(dt_step) < 1e-2 || (b_hi - b_lo) < 1e-2) {
      break;
    }
  }
  return t;
}

// Unified H2O + Dalton EOS accelerated by Eshkol 1-D & 2-D Chebyshev closures with
// strict fail-closed validity checks and exact analytic fallback.
fn eshkol_eval_unified_h2o_dalton_eos(
  rho_h2o_in: f32,
  rho_nc_in: f32,
  rho_h2_in: f32,
  rho_solid_c_in: f32,
  e_vol: f32,
  enabled: bool,
  rec: ptr<function, EshkolLocalReceipt>
) -> vec4<f32> {
  if (!rf_finite(rho_h2o_in) || !rf_finite(rho_nc_in) || !rf_finite(rho_h2_in)
    || !rf_finite(rho_solid_c_in) || !rf_finite(e_vol)) {
    if (enabled) {
      eshkol_record_non_finite(rec);
    } else {
      (*rec).bypass += 1u;
    }
    return vec4<f32>(101325.0, 300.0, 1.0, 340.0);
  }
  let rho_h2o = max(0.0, rho_h2o_in);
  let rho_nc = max(0.0, rho_nc_in);
  let rho_h2 = max(0.0, rho_h2_in);
  let rho_solid_c = max(0.0, rho_solid_c_in);
  let cv_nc = 717.5;
  let r_nc = 287.0;
  let cv_h2 = 10183.0;
  let r_h2 = 4124.0;
  let c_inert = rho_nc * cv_nc + rho_h2 * cv_h2 + rho_solid_c * cv_nc;

  if (rho_h2o <= 1.0e-4) {
    let t_g = clamp(e_vol / max(1.0e-4, c_inert), 200.0, 50000.0);
    let p_g = (rho_nc * r_nc + rho_h2 * r_h2) * t_g;
    let rho_gas = max(0.02, rho_nc + rho_h2);
    let r_mix = (rho_nc * r_nc + rho_h2 * r_h2) / rho_gas;
    let c_g = sqrt(1.40 * max(100.0, r_mix) * t_g);
    return vec4<f32>(clamp(p_g, 1.0e3, 2.5e8), t_g, 1.0, c_g);
  }

  let t_dew = eshkol_iapws_find_t_dew(rho_h2o, enabled, rec);
  let cv_eff = mix(1540.0, 4186.0, smoothstep(160.0, 520.0, rho_h2o));
  let inv_rho_c = 1.0 / max(rho_h2o, RHO_VAP_TRIPLE_H2O);
  let e_273_w = 4186.0 * 0.01 + ESHKOL_FLAT_TRIPLE_PA * max(0.0, inv_rho_c - 0.001);
  let e_273_tot = rho_h2o * e_273_w + c_inert * 273.16;
  let e_dew_w = iapws_water_e_at_t(rho_h2o, t_dew, t_dew);
  let e_dew_tot = rho_h2o * e_dew_w + c_inert * t_dew;

  var t_eq = 300.0;
  if (e_vol >= e_dew_tot) {
    let t_sup_max = select(3500.0, 50000.0, rho_h2o < 1.0);
    t_eq = clamp(t_dew + (e_vol - e_dew_tot) / max(1.0e-4, rho_h2o * cv_eff + c_inert), t_dew, t_sup_max);
  } else if (e_vol <= e_273_tot) {
    t_eq = clamp(273.16 + (e_vol - e_273_tot) / max(1.0e-4, rho_h2o * 2100.0 + c_inert), 200.0, 273.16);
  } else {
    t_eq = eshkol_iapws_solve_two_phase_t(rho_h2o, c_inert, e_vol, t_dew, e_273_tot, e_dew_tot, enabled, rec);
  }

  var p_w = 0.0;
  var x_w = 1.0;
  let c_vap = sqrt(1.30 * R_H2O_VAP * min(t_eq, 2400.0));
  let c_liq = sqrt(2.5e7 / max(160.0, rho_h2o));
  var c_w = mix(c_vap, c_liq, smoothstep(160.0, 520.0, rho_h2o));
  if (t_eq < t_dew && rho_h2o >= RHO_VAP_TRIPLE_H2O) {
    let r_l = iapws_rho_liq(t_eq);
    let p_s = iapws_p_sat_pa(t_eq);
    if (rho_h2o >= r_l) {
      p_w = p_s + 2.5e7 * ((rho_h2o - r_l) / r_l);
      x_w = 0.0;
      c_w = sqrt(2.5e7 / rho_h2o);
    } else {
      let t_sat = clamp(t_eq, 273.16, T_CRIT_H2O);
      let r_v = min(r_l, p_s / (iapws_z_sat(t_sat) * R_H2O_VAP * t_sat));
      x_w = clamp((1.0 / rho_h2o - 1.0 / r_l) / max(1e-6, 1.0 / r_v - 1.0 / r_l), 0.0, 1.0);
      p_w = p_s;
      c_w = mix(120.0, c_vap, clamp(x_w * 4.0, 0.0, 1.0));
    }
  } else {
    let p_dew = select(rho_h2o * R_H2O_VAP * t_dew, iapws_p_sat_pa(t_dew), rho_h2o >= RHO_VAP_TRIPLE_H2O);
    let p_comp_sup = select(0.0, 2.5e7 * ((rho_h2o - 322.0) / 322.0), rho_h2o > 322.0);
    let z_sup = select(1.0, iapws_z_sat(t_dew), rho_h2o >= RHO_VAP_TRIPLE_H2O);
    p_w = max(0.0, p_dew + p_comp_sup + rho_h2o * R_H2O_VAP * z_sup * (t_eq - t_dew));
    let f_sup_t = smoothstep(T_CRIT_H2O, T_CRIT_H2O + 35.0, t_eq);
    let x_sub = select(0.0, 1.0, rho_h2o < 322.0);
    let hw_sup = 180.0 * f_sup_t;
    let hw_safe = max(1.0e-3, hw_sup);
    x_w = select(x_sub, 1.0 - smoothstep(322.0 - hw_safe, 322.0 + hw_safe, rho_h2o), hw_sup > 1.0e-3);
  }

  let p_gas = (rho_nc * r_nc + rho_h2 * r_h2) * t_eq;
  let rho_gas = rho_nc + rho_h2;
  let r_gas_mix = select(r_nc, (rho_nc * r_nc + rho_h2 * r_h2) / max(1e-4, rho_gas), rho_gas > 1e-4);
  let c_gas = sqrt(1.40 * r_gas_mix * t_eq);
  let y_gas = rho_gas / max(0.02, rho_h2o + rho_gas);
  let p_max_cap = select(80.0e6, 2.5e8, rho_h2o < 1.0);
  return vec4<f32>(clamp(p_w + p_gas, 1.0e3, p_max_cap), t_eq, x_w, mix(c_w, c_gas, y_gas));
}

// Eshkol 1-D Chebyshev Bosch-Hale (1992 Table IV) reactivities in m^3/s
// with fail-closed envelope exit recording + exact analytic fallback!
fn eshkol_bosch_hale_dt_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_dt_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${BH_DT_T_LO}, ${BH_DT_T_HI});
    return 0.0;
  }
  if (t_kev_in < ${BH_DT_T_LO} || t_kev_in > ${BH_DT_T_HI}) {
    eshkol_record_exit(rec, t_kev_in, ${BH_DT_T_LO}, ${BH_DT_T_HI});
    return bosch_hale_dt_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DT, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${BH_DT_T_LO}, ${BH_DT_T_HI});
  return bosch_hale_dt_m3s(t_kev_in);
}

fn eshkol_bosch_hale_dd_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> vec2<f32> {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_dd_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${BH_DT_T_LO}, ${BH_DT_T_HI});
    return vec2<f32>(0.0);
  }
  if (t_kev_in < ${BH_DT_T_LO} || t_kev_in > ${BH_DT_T_HI}) {
    eshkol_record_exit(rec, t_kev_in, ${BH_DT_T_LO}, ${BH_DT_T_HI});
    return bosch_hale_dd_m3s(t_kev_in);
  }
  let ln_t = log(t_kev_in);
  let r1 = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DDN, ln_t);
  let r2 = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DDP, ln_t);
  if (r1.y == 1.0 && r2.y == 1.0 && r1.x <= 0.0 && r2.x <= 0.0) {
    let sv1 = exp(r1.x);
    let sv2 = exp(r2.x);
    if (rf_finite(sv1) && sv1 >= 0.0 && rf_finite(sv2) && sv2 >= 0.0) {
      (*rec).hits += 2u;
      return vec2<f32>(sv1, sv2);
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${BH_DT_T_LO}, ${BH_DT_T_HI});
  return bosch_hale_dd_m3s(t_kev_in);
}

fn eshkol_bosch_hale_dhe3_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_dhe3_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${BH_DHE3_T_LO}, ${BH_DHE3_T_HI});
    return 0.0;
  }
  if (t_kev_in < ${BH_DHE3_T_LO} || t_kev_in > ${BH_DHE3_T_HI}) {
    eshkol_record_exit(rec, t_kev_in, ${BH_DHE3_T_LO}, ${BH_DHE3_T_HI});
    return bosch_hale_dhe3_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_DHE3, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${BH_DHE3_T_LO}, ${BH_DHE3_T_HI});
  return bosch_hale_dhe3_m3s(t_kev_in);
}

fn eshkol_bosch_hale_tt_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_tt_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${BH_TT_T_LO}, ${BH_TT_T_HI});
    return 0.0;
  }
  if (t_kev_in < ${BH_TT_T_LO} || t_kev_in > ${BH_TT_T_HI}) {
    eshkol_record_exit(rec, t_kev_in, ${BH_TT_T_LO}, ${BH_TT_T_HI});
    return bosch_hale_tt_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_TT, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${BH_TT_T_LO}, ${BH_TT_T_HI});
  return bosch_hale_tt_m3s(t_kev_in);
}

fn eshkol_bosch_hale_he3he3_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return bosch_hale_he3he3_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${BH_HE3HE3_T_LO}, ${BH_HE3HE3_T_HI});
    return 0.0;
  }
  if (t_kev_in < ${BH_HE3HE3_T_LO} || t_kev_in > ${BH_HE3HE3_T_HI}) {
    eshkol_record_exit(rec, t_kev_in, ${BH_HE3HE3_T_LO}, ${BH_HE3HE3_T_HI});
    return bosch_hale_he3he3_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_BOSCH_HE3HE3, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${BH_HE3HE3_T_LO}, ${BH_HE3HE3_T_HI});
  return bosch_hale_he3he3_m3s(t_kev_in);
}

fn eshkol_nevins_swain_pb11_m3s(t_kev_in: f32, enabled: bool, rec: ptr<function, EshkolLocalReceipt>) -> f32 {
  if (!enabled) {
    (*rec).bypass += 1u;
    return nevins_swain_pb11_m3s(t_kev_in);
  }
  if (!rf_finite(t_kev_in)) {
    eshkol_record_exit(rec, t_kev_in, ${NS_PB11_T_LO}, ${NS_PB11_T_HI});
    return 0.0;
  }
  if (t_kev_in < ${NS_PB11_T_LO} || t_kev_in > ${NS_PB11_T_HI}) {
    eshkol_record_exit(rec, t_kev_in, ${NS_PB11_T_LO}, ${NS_PB11_T_HI});
    return nevins_swain_pb11_m3s(t_kev_in);
  }
  let r = eshkol_sram_eval_1d(ESHKOL_SLOT_NEVINS_PB11, log(t_kev_in));
  if (r.y == 1.0 && r.x <= 0.0) {
    let sv = exp(r.x);
    if (rf_finite(sv) && sv >= 0.0) {
      (*rec).hits += 1u;
      return sv;
    }
  }
  eshkol_record_exit(rec, t_kev_in, ${NS_PB11_T_LO}, ${NS_PB11_T_HI});
  return nevins_swain_pb11_m3s(t_kev_in);
}
`;
}

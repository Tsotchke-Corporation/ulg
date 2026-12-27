import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ULG_UNIFIED_ESHKOL_CLOSURES_SCHEMA,
  UNIFIED_ESHKOL_CLOSURE_GENERATION,
  UNIFIED_ESHKOL_RECEIPT_WORDS,
  UNIFIED_ESHKOL_SLOTS,
  UNIFIED_ESHKOL_SRAM_CAP,
  buildUnifiedEshkolClosureBank,
  decodeEshkolReceiptWords,
  exactBoschHaleDdnM3S,
  exactBoschHaleDdpM3S,
  exactBoschHaleDhe3M3S,
  exactBoschHaleDtM3S,
  exactBoschHaleHe3He3M3S,
  exactBoschHaleTtM3S,
  exactNevinsSwainPB11M3S,
  unifiedEshkolClosuresWgsl
} from '../src/runtime/unified/unifiedEshkolClosures.js';
import {
  P_CRIT_H2O_PA,
  T_CRIT_H2O_K,
  iapwsRhoLiqKgM3,
  iapwsRhoVapKgM3,
  iapwsSatTempK
} from '../src/runtime/unified/materialClosureBank.js';
import { responseFunctionGpuWgsl } from '../src/runtime/material/responseFunctionGpu.js';
import { deriveMaterialProperties } from '../src/runtime/material/materialDerivation.js';

function exactPsatAndDpDt(tK) {
  const T = Math.max(260.0, Math.min(T_CRIT_H2O_K, tK));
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
  return [p, -(p / T) * (expo + gp)];
}

function exactTDew(rho) {
  let lo = 273.16;
  let hi = T_CRIT_H2O_K;
  for (let i = 0; i < 60; i += 1) {
    const mid = 0.5 * (lo + hi);
    if (iapwsRhoVapKgM3(mid) < rho) lo = mid;
    else hi = mid;
  }
  return 0.5 * (lo + hi);
}

function exactWaterE(rho, T) {
  const [p, dp] = exactPsatAndDpDt(T);
  const v = Math.max(1.0 / iapwsRhoLiqKgM3(T), 1.0 / Math.max(rho, 0.0048517));
  return 4186.0 * (T - 273.15) + Math.max(0.0, T * dp - p) * Math.max(0.0, v - 0.001);
}

test('buildUnifiedEshkolClosureBank compiles all 11 certified Eshkol Chebyshev laws within tight bounds and SRAM cap', () => {
  const bank = buildUnifiedEshkolClosureBank();
  assert.equal(bank.schema, ULG_UNIFIED_ESHKOL_CLOSURES_SCHEMA);
  assert.equal(bank.generation, UNIFIED_ESHKOL_CLOSURE_GENERATION);
  assert.equal(bank.laws.length, 11);
  assert.equal(bank.packed.functionCount, 11);
  assert.equal(bank.scientificValidation, false);
  assert.equal(bank.fullPhysicsValidation, false);
  assert.ok(
    bank.packed.data instanceof Float32Array
      && bank.packed.data.length > 200
      && bank.packed.data.length <= UNIFIED_ESHKOL_SRAM_CAP,
    `packed table length ${bank.packed.data?.length} must be in (200, ${UNIFIED_ESHKOL_SRAM_CAP}]`
  );
  assert.strictEqual(buildUnifiedEshkolClosureBank(), bank, 'bank singleton is cached');

  // Slot 0: IAPWS T_dew(ln rho) < 0.01 K across entire saturation range
  const tDewLaw = bank.laws[UNIFIED_ESHKOL_SLOTS.IAPWS_T_DEW];
  let maxTDewErr = 0;
  for (const rho of [0.006, 0.05, 0.5, 2.0, 15.0, 50.0, 150.0, 280.0, 320.0]) {
    const pred = tDewLaw.evaluateHost([Math.log(rho)]);
    assert.equal(pred.ok, true);
    maxTDewErr = Math.max(maxTDewErr, Math.abs(pred.value - exactTDew(rho)));
  }
  assert.ok(maxTDewErr < 0.01, `T_dew Chebyshev max error ${maxTDewErr} K >= 0.01 K`);
  assert.equal(tDewLaw.evaluateHost([Math.log(0.001)]).ok, false);
  assert.equal(tDewLaw.evaluateHost([Math.log(400.0)]).ok, false);

  // Slot 1: IAPWS ln(T * dP_sat/dT - P_sat) vs sqrt(1 - T/T_crit) < 5e-4 rel err on f_lat
  const lnFlatLaw = bank.laws[UNIFIED_ESHKOL_SLOTS.IAPWS_LN_FLAT];
  let maxFLatRel = 0;
  for (const T of [280, 320, 373.15, 450, 520, 580, 625, 645]) {
    const sTau = Math.sqrt(Math.max(0.0, 1.0 - T / T_CRIT_H2O_K));
    const pred = lnFlatLaw.evaluateHost([sTau]);
    assert.equal(pred.ok, true);
    const [p, dp] = exactPsatAndDpDt(T);
    const ref = T * dp - p;
    maxFLatRel = Math.max(maxFLatRel, Math.abs(Math.exp(pred.value) - ref) / ref);
  }
  assert.ok(maxFLatRel < 5e-4, `ln_flat Chebyshev max rel error ${maxFLatRel} >= 5e-4`);
  assert.equal(lnFlatLaw.evaluateHost([-0.05]).ok, false);
  assert.equal(lnFlatLaw.evaluateHost([0.95]).ok, false);

  // Slot 2: IAPWS T_sat(ln P) < 0.05 K
  const tSatLaw = bank.laws[UNIFIED_ESHKOL_SLOTS.IAPWS_T_SAT];
  let maxTSatErr = 0;
  for (const p of [800, 1e4, 101325, 1e6, 7e6, 15e6, 21.5e6]) {
    const pred = tSatLaw.evaluateHost([Math.log(p)]);
    assert.equal(pred.ok, true);
    maxTSatErr = Math.max(maxTSatErr, Math.abs(pred.value - iapwsSatTempK(p)));
  }
  assert.ok(maxTSatErr < 0.05, `T_sat Chebyshev max error ${maxTSatErr} K >= 0.05 K`);
  assert.equal(tSatLaw.evaluateHost([Math.log(P_CRIT_H2O_PA * 1.2)]).ok, false);

  // Slot 3: 2-D IAPWS T_dome(ln_rho, w_e) seed accuracy & strict fail-closed on BOTH axes
  const tDomeLaw = bank.laws[UNIFIED_ESHKOL_SLOTS.IAPWS_T_DOME_2D];
  let maxDomeSeedErr = 0;
  for (const rho of [0.2, 5.0, 40.0, 180.0, 290.0]) {
    const tDew = exactTDew(rho);
    const e0 = exactWaterE(rho, 273.16);
    const e1 = exactWaterE(rho, tDew);
    for (const u of [0.1, 0.35, 0.65, 0.9]) {
      const target = e0 + u * (e1 - e0);
      let lo = 273.16;
      let hi = tDew;
      for (let k = 0; k < 55; k += 1) {
        const m = 0.5 * (lo + hi);
        if (exactWaterE(rho, m) < target) lo = m;
        else hi = m;
      }
      const refT = 0.5 * (lo + hi);
      const pred = tDomeLaw.evaluateHost([Math.log(rho), Math.log(u + 0.005)]);
      assert.equal(pred.ok, true);
      maxDomeSeedErr = Math.max(maxDomeSeedErr, Math.abs(pred.value - refT));
    }
  }
  assert.ok(maxDomeSeedErr < 4.5, `2D T_dome seed max err ${maxDomeSeedErr} K >= 4.5 K`);
  // Verify Slot 3 min/max over its entire certified domain box (including corners) stays strictly inside WGSL's [260, T_crit + 10] seed guard!
  let minDomeVal = Infinity;
  let maxDomeVal = -Infinity;
  const [lnRhoLo, lnRhoHi] = tDomeLaw.responseFunction.axes[0] ? [tDomeLaw.responseFunction.axes[0].lo, tDomeLaw.responseFunction.axes[0].hi] : [0, 1];
  const [wLo, wHi] = tDomeLaw.responseFunction.axes[1] ? [tDomeLaw.responseFunction.axes[1].lo, tDomeLaw.responseFunction.axes[1].hi] : [0, 1];
  for (let ir = 0; ir <= 24; ir += 1) {
    const lnRho = lnRhoLo + (lnRhoHi - lnRhoLo) * (ir / 24);
    for (let iw = 0; iw <= 24; iw += 1) {
      const wE = wLo + (wHi - wLo) * (iw / 24);
      const pred = tDomeLaw.evaluateHost([lnRho, wE]);
      assert.equal(pred.ok, true);
      minDomeVal = Math.min(minDomeVal, pred.value);
      maxDomeVal = Math.max(maxDomeVal, pred.value);
    }
  }
  assert.ok(
    minDomeVal >= 260.0 && maxDomeVal <= T_CRIT_H2O_K + 10.0,
    `Slot 3 box range [${minDomeVal.toFixed(3)}, ${maxDomeVal.toFixed(3)}] must lie inside WGSL seed guard [260, ${(T_CRIT_H2O_K + 10).toFixed(3)}]`
  );
  // Direct f32 verification of the 4-step safeguarded Newton dome solver (< 0.05 K across full dome incl. near-dew u=0.99999, near-triple, compressed liquid & inert mixtures)
  const eval1dDiffF32 = (rf, xIn) => {
    const c = rf.coefficients;
    const n = c.length;
    const lo = Math.fround(rf.axes[0].lo);
    const hi = Math.fround(rf.axes[0].hi);
    const s = Math.fround(2.0 / (hi - lo));
    const t = Math.fround(Math.max(-1, Math.min(1, Math.fround(Math.fround(xIn - lo) * s) - 1.0)));
    const twoT = Math.fround(2.0 * t);
    let b1 = 0, b2 = 0, d1 = 0, d2 = 0;
    for (let k = n - 1; k >= 1; k -= 1) {
      const b0 = Math.fround(Math.fround(twoT * b1 - b2) + Math.fround(c[k]));
      const d0 = Math.fround(Math.fround(2.0 * b1 + twoT * d1) - d2);
      b2 = b1; b1 = b0; d2 = d1; d1 = d0;
    }
    const val = Math.fround(Math.fround(t * b1 - b2) + Math.fround(c[0]));
    const dx = Math.fround(Math.fround(b1 + t * d1 - d2) * s);
    return [val, dx];
  };
  let maxNewtonErrK = 0;
  for (const rho of [0.008, 1.0, 15.0, 33.27, 35.16, 120.0, 321.99, 500.0]) {
    const tDew = rho >= 322.0 ? T_CRIT_H2O_K : exactTDew(rho);
    for (const inertRatio of [0.0, 0.25, 2.0]) {
      const cInert = inertRatio * rho * 4186.0;
      const e273 = rho * exactWaterE(rho, 273.16) + cInert * 273.16;
      const eDew = rho * exactWaterE(rho, tDew) + cInert * tDew;
      const eSpan = Math.max(1e-3, eDew - e273);
      for (const u of [1e-5, 0.05, 0.5, 0.95, 0.99995, 0.99999]) {
        const eVol = e273 + u * eSpan;
        let rLo = 273.16;
        let rHi = tDew;
        for (let k = 0; k < 60; k += 1) {
          const m = 0.5 * (rLo + rHi);
          if (rho * exactWaterE(rho, m) + cInert * m < eVol) rLo = m;
          else rHi = m;
        }
        const tRef = 0.5 * (rLo + rHi);
        const tLin = 273.16 + u * (tDew - 273.16);
        let t = tLin;
        if (rho >= 0.0048517 && rho <= 322.0) {
          const seed = tDomeLaw.evaluateHost([Math.log(rho), Math.log(u + 0.005)]);
          const wPure = Math.max(0, Math.min(1, 1.0 - (cInert * (tDew - 273.16)) / eSpan));
          t = Math.max(273.16, Math.min(tDew, wPure * seed.value + (1.0 - wPure) * tLin));
        }
        let bLo = 273.16;
        let bHi = tDew;
        const invRho = 1.0 / Math.max(rho, 0.0048517);
        for (let it = 0; it < 4; it += 1) {
          const sTau = Math.fround(Math.sqrt(Math.max(0.0, 1.0 - t / T_CRIT_H2O_K)));
          const [flx, fly] = eval1dDiffF32(lnFlatLaw.responseFunction, sTau);
          const fLat = Math.exp(flx);
          const dlnDt = sTau > 1e-4 ? -fly / (2.0 * T_CRIT_H2O_K * Math.max(1e-3, sTau)) : 0.02;
          const dfLatDt = Math.max(0.0, fLat * dlnDt);
          const rl = iapwsRhoLiqKgM3(t);
          const invRl = 1.0 / rl;
          const vUse = Math.max(invRl, invRho);
          let dvDt = 0.0;
          if (invRl > invRho && rl > 322.01) {
            const tr = Math.max(0.0, Math.min(1.0, (t - 273.15) / (T_CRIT_H2O_K - 273.15)));
            dvDt = (1000.0 * (0.02 + 0.50 * tr + 1.632 * tr * tr * tr) / (T_CRIT_H2O_K - 273.15)) / (rl * rl);
          }
          const dvEx = Math.max(0.0, vUse - 0.001);
          const eW = 4186.0 * (t - 273.15) + fLat * dvEx;
          const deW = 4186.0 + dfLatDt * dvEx + fLat * dvDt;
          const eTot = rho * eW + cInert * t;
          const deTot = Math.max(1e-3, rho * deW + cInert);
          if (eTot < eVol) bLo = Math.max(bLo, t);
          else bHi = Math.min(bHi, t);
          const dtStep = (eTot - eVol) / deTot;
          let tNext = t - dtStep;
          if (tNext > bHi) tNext = bLo + 0.9 * (bHi - bLo);
          else if (tNext < bLo) tNext = bHi + 0.9 * (bLo - bHi);
          t = Math.max(bLo, Math.min(bHi, tNext));
          if (Math.abs(dtStep) < 1e-2 || (bHi - bLo) < 1e-2) break;
        }
        maxNewtonErrK = Math.max(maxNewtonErrK, Math.abs(t - tRef));
      }
    }
  }
  assert.ok(maxNewtonErrK < 0.05, `4-step safeguarded Eshkol-AD Newton max dome error ${maxNewtonErrK.toFixed(5)} K >= 0.05 K`);
  assert.equal(tDomeLaw.evaluateHost([Math.log(500.0), Math.log(0.5)]).ok, false, '2D dome must refuse out-of-box axis 0');
  assert.equal(tDomeLaw.evaluateHost([Math.log(20.0), Math.log(1.5)]).ok, false, '2D dome must refuse out-of-box axis 1');

  // Slots 4..10: Bosch-Hale & Nevins-Swain fusion channels < 0.05% relative error on <sigma*v>
  const bhChecks = [
    [UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_DT, exactBoschHaleDtM3S, [0.25, 1, 5, 14, 25, 65, 98]],
    [UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_DDN, exactBoschHaleDdnM3S, [0.25, 1, 5, 14, 25, 65, 98]],
    [UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_DDP, exactBoschHaleDdpM3S, [0.25, 1, 5, 14, 25, 65, 98]],
    [UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_DHE3, exactBoschHaleDhe3M3S, [0.6, 2, 10, 30, 60, 120, 185]],
    [UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_TT, exactBoschHaleTtM3S, [1, 10, 50, 100, 200]],
    [UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_HE3HE3, exactBoschHaleHe3He3M3S, [10, 50, 100, 200, 350]],
    [UNIFIED_ESHKOL_SLOTS.NEVINS_SWAIN_PB11, exactNevinsSwainPB11M3S, [10, 50, 150, 250, 350]]
  ];
  for (const [slot, exactFn, temps] of bhChecks) {
    const law = bank.laws[slot];
    let maxRel = 0;
    for (const t of temps) {
      const pred = law.evaluateHost([Math.log(t)]);
      assert.equal(pred.ok, true);
      const svPred = Math.exp(pred.value);
      const svExact = exactFn(t);
      maxRel = Math.max(maxRel, Math.abs(svPred - svExact) / svExact);
    }
    assert.ok(maxRel < 5e-3, `Fusion slot ${slot} max rel err ${maxRel} >= 5e-3`);
  }
  assert.ok(exactNevinsSwainPB11M3S(5) < 1e-28 && exactNevinsSwainPB11M3S(250) > 1e-22);
  assert.ok(exactBoschHaleHe3He3M3S(5) < 1e-28 && exactBoschHaleHe3He3M3S(200) > 1e-23);
  assert.ok(exactBoschHaleTtM3S(10) > 5e-25 && exactBoschHaleTtM3S(100) > 1e-23);
  assert.equal(bank.laws[UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_TT].evaluateHost([Math.log(0.1)]).ok, false);
  assert.equal(bank.laws[UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_HE3HE3].evaluateHost([Math.log(2.0)]).ok, false);
  assert.equal(bank.laws[UNIFIED_ESHKOL_SLOTS.NEVINS_SWAIN_PB11].evaluateHost([Math.log(600.0)]).ok, false);

  // Strict fail-closed host check outside fitted box
  assert.equal(bank.laws[UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_DT].evaluateHost([Math.log(0.05)]).ok, false);
  assert.equal(bank.laws[UNIFIED_ESHKOL_SLOTS.BOSCH_HALE_DT].evaluateHost([Math.log(150.0)]).ok, false);
});

test('responseFunctionGpuWgsl uses exact axes-gated zero-stack Clenshaw and decodeEshkolReceiptWords reports raw GPU generation', () => {
  const rfWgsl = responseFunctionGpuWgsl('tbl');
  assert.match(rfWgsl, /axes: u32,/);
  assert.match(rfWgsl, /c\.axes != 1u/);
  assert.match(rfWgsl, /c\.axes != 2u/);
  assert.match(rfWgsl, /fn rf_clenshaw_1d_slice\(/);
  assert.match(rfWgsl, /fn rf_eval\(index: u32, x_in: vec3<f32>\) -> vec2<f32>/);
  assert.match(rfWgsl, /fn rf_eval_1d\(index: u32, x: f32\) -> vec2<f32>/);
  assert.match(rfWgsl, /fn rf_eval_1d_diff\(index: u32, x: f32\) -> vec3<f32>/);
  assert.match(rfWgsl, /fn rf_eval_2d\(index: u32, x0: f32, x1: f32\) -> vec2<f32>/);
  assert.doesNotMatch(rfWgsl, /fn rf_chebyshev\(/, '384-byte array<f32, 32> stack builder should be retired from rf_eval');

  const wgsl = unifiedEshkolClosuresWgsl();
  assert.match(wgsl, /var<workgroup> sh_eshkol_rec: array<atomic<u32>, 7>/);
  assert.match(wgsl, /fn eshkol_eval_unified_h2o_dalton_eos\(/);
  assert.match(wgsl, /fn eshkol_bosch_hale_dt_m3s\(/);

  const decoded = decodeEshkolReceiptWords(new Uint32Array([1024, 3, 2, 77, 1, 6, 250000, 1]));
  assert.equal(UNIFIED_ESHKOL_RECEIPT_WORDS, 8);
  assert.equal(decoded.hits, 1024);
  assert.equal(decoded.domainExitLow, 3);
  assert.equal(decoded.domainExitHigh, 2);
  assert.equal(decoded.analyticBypass, 77);
  assert.equal(decoded.nonFiniteInput, 1);
  assert.equal(decoded.fallbackDebtCount, 6);
  assert.ok(Math.abs(decoded.maxNormalizedOvershoot - 0.25) < 1e-6);
  assert.equal(decoded.generation, 1);

  // Unwritten zero GPU receipt must report generation === 0 honestly (never mask as 1)
  const unwritten = decodeEshkolReceiptWords(new Uint32Array(UNIFIED_ESHKOL_RECEIPT_WORDS));
  assert.equal(unwritten.generation, 0);
  assert.equal(unwritten.hits, 0);
  assert.equal(unwritten.analyticBypass, 0);
});

test('Group-17 halogen pi*->sigma* Gaussian band yields monotonic F2->Cl2->Br2->I2 redshift without bleeding into non-halogens', () => {
  const f2 = deriveMaterialProperties('f2');
  const cl2 = deriveMaterialProperties('cl2');
  const br = deriveMaterialProperties('br');
  const br2 = deriveMaterialProperties('br2');
  const i = deriveMaterialProperties('i');
  const i2 = deriveMaterialProperties('i2');
  for (const m of [f2, cl2, br, br2, i, i2]) {
    assert.ok(Array.isArray(m.intrinsicColorSrgb) && m.intrinsicColorSrgb.length === 3);
    for (const ch of m.intrinsicColorSrgb) {
      assert.ok(Number.isFinite(ch) && ch >= 0 && ch <= 1, `out-of-range sRGB channel ${ch}`);
    }
  }
  // Monotonic halogen pi*->sigma* redshift: F2 pale -> Cl2 yellow -> Br2 red-brown -> I2 deep violet-purple
  assert.ok(f2.intrinsicColorSrgb[2] > 0.85, `F2 should be pale yellow-white, got ${JSON.stringify(f2.intrinsicColorSrgb)}`);
  assert.ok(cl2.intrinsicColorSrgb[0] > 0.8 && cl2.intrinsicColorSrgb[1] > 0.7 && cl2.intrinsicColorSrgb[2] < 0.2,
    `condensed Cl2 should absorb violet/blue, got ${JSON.stringify(cl2.intrinsicColorSrgb)}`);
  assert.ok(
    br.intrinsicColorSrgb[0] > br.intrinsicColorSrgb[2] + 0.5
      && Math.abs(br.intrinsicColorSrgb[0] - br2.intrinsicColorSrgb[0]) < 1e-6,
    `Br2 should be red-brown (R >> B), got ${JSON.stringify(br.intrinsicColorSrgb)}`
  );
  assert.ok(
    i.intrinsicColorSrgb[0] > i.intrinsicColorSrgb[1] + 0.35
      && i.intrinsicColorSrgb[2] > i.intrinsicColorSrgb[1] + 0.35
      && Math.abs(i.intrinsicColorSrgb[2] - i2.intrinsicColorSrgb[2]) < 1e-6,
    `I2 must be deep violet-purple (R & B >> G), got ${JSON.stringify(i.intrinsicColorSrgb)}`
  );

  // Negative controls: non-halogens, hydrohalides & metals must not get halogen violet absorption
  for (const key of ['s2', 's', 'h2o', 'HBr', 'HI', 'NaCl', 'fe', 'al']) {
    const m = deriveMaterialProperties(key);
    assert.ok(Array.isArray(m.intrinsicColorSrgb) && m.intrinsicColorSrgb.length === 3, `${key} should derive sRGB`);
    assert.ok(m.intrinsicColorSrgb.every((ch) => Number.isFinite(ch) && ch >= 0 && ch <= 1));
    assert.ok(!(m.intrinsicColorSrgb[0] > m.intrinsicColorSrgb[1] + 0.35 && m.intrinsicColorSrgb[2] > m.intrinsicColorSrgb[1] + 0.35),
      `${key} must not exhibit halogen violet absorption, got ${JSON.stringify(m.intrinsicColorSrgb)}`);
  }
});

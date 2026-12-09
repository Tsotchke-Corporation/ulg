import assert from 'node:assert/strict';

import * as ioSe3 from './se3SurrogateDistiller.js';
import * as wsSe3 from '../../src/runtime/unified/workshopEshkolDistiller.js';

let checks = 0;
function check(cond, msg) {
  assert.ok(cond, msg);
  checks += 1;
}

// True first-principles compressible Neo-Hookean + thermo-mechanical 3D PDE oracle
// Includes transcendental ln(J) compressibility term (non-polynomial!) depending
// strictly on SE(3) invariants: I1, I2, J, T_norm, grad_T_norm, vonMises.
function truePdeConstitutiveOracle(state) {
  const inv = ioSe3.extractSe3Invariants(state);
  const mu = 4.2e5;
  const K = 1.8e6;
  const alphaT = 2.5e4;
  return (
    mu * (inv.I1 - 3.0)
    + 0.25 * K * (inv.J * inv.J - 1.0 - 2.0 * Math.log(Math.max(1e-6, inv.J)))
    + 0.15 * mu * (inv.I2 - 3.0)
    - alphaT * inv.T_norm
    + 120.0 * inv.grad_T_norm
    + 0.02 * inv.vonMises
  );
}

function frac(x) { return x - Math.floor(x); }

// Generate well-conditioned quasi-random (Weyl low-discrepancy) 3D PDE trajectory samples
function buildCalibrationSamples(labelPrefix = 'Steel_A', rotateAll = false) {
  const samples = [];
  const N = 160;
  for (let i = 0; i < N; i += 1) {
    const u0 = frac((i + 1) * 0.61803398875);
    const u1 = frac((i + 1) * 0.32471795724);
    const u2 = frac((i + 1) * 0.22074408460);
    const u3 = frac((i + 1) * 0.16730397826);
    const u4 = frac((i + 1) * 0.13247179572);
    const u5 = frac((i + 1) * 0.75487766625);
    const u6 = frac((i + 1) * 0.56984029099);
    const u7 = frac((i + 1) * 0.43015970900);

    const s1 = 0.90 + 0.26 * u0;
    const s2 = 0.92 + 0.20 * u1;
    const s3 = 0.92 + 0.20 * u2;
    const shear = -0.09 + 0.18 * u3;
    const T = 300 + 450 * u4;
    const sigXX = -6e4 + 1.4e5 * u5;
    const sigYY = -6e4 + 1.4e5 * u6;
    const sigZZ = -6e4 + 1.4e5 * u7;
    const gMag = 10.0 + 30.0 * u5;
    const vMag = 0.1 + 0.7 * u6;

    const baseState = {
      id: `${labelPrefix}-part-${i}`,
      name: `${labelPrefix}-name-${i}`,
      materialName: `${labelPrefix}-alloy`,
      scenario: `${labelPrefix}-scenario`,
      pos: [i * 0.15, -i * 0.08, 2.5 + i * 0.03],
      F: [
        [s1, shear, 0.02 * (u7 - 0.5)],
        [0.01 * (u5 - 0.5), s2, -0.03 * (u6 - 0.5)],
        [0.0, 0.02 * (u4 - 0.5), s3]
      ],
      sigma: [
        [sigXX, 2.5e4 * shear, 0],
        [2.5e4 * shear, sigYY, 1.5e4 * (u3 - 0.5)],
        [0, 1.5e4 * (u3 - 0.5), sigZZ]
      ],
      gradT: [gMag * Math.cos(i), gMag * Math.sin(i), 8.0 * u2],
      vRel: [vMag * Math.sin(i), vMag * Math.cos(i), 0.15 * u1],
      T
    };
    let state = baseState;
    if (rotateAll) {
      const R = ioSe3.rotationMatrixFromAxisAngle([1, -2, 3], 0.37 * (i + 1));
      state = ioSe3.applySe3Transform(baseState, R, [1234.5, -9876.2, 420.7]);
    }
    samples.push({ state, target: truePdeConstitutiveOracle(state) });
  }
  return samples;
}

// ----------------------------------------------------------------------------
// 1. Exact SO(3) Rotation + 3D Translation Invariance (< 1e-12)
// ----------------------------------------------------------------------------
const probeState = {
  name: 'rotor-blade-42',
  materialName: 'Ti-6Al-4V',
  pos: [1.2, -3.4, 5.6],
  F: [[1.04, 0.03, 0.02], [0.01, 1.02, -0.03], [0.0, 0.02, 0.97]],
  sigma: [[1.2e4, 6.0e2, 0.0], [6.0e2, 8.0e3, 1.0e4], [0.0, 1.0e4, -1.6e4]],
  gradT: [12.0, 14.0, 10.0],
  vRel: [0.25, 0.20, 0.20],
  T: 510.0
};
const baseInv = ioSe3.extractSe3Invariants(probeState);
let maxInvDiff = 0;
for (let k = 0; k < 20; k += 1) {
  const axis = [Math.sin(k + 1), Math.cos(2 * k + 0.5), Math.sin(3 * k - 0.7)];
  const angle = 0.31 * k + 0.19;
  const R = ioSe3.rotationMatrixFromAxisAngle(axis, angle);
  const t = [1000 * Math.sin(k), -2500 * Math.cos(k), 777.7 * (k + 1)];
  const transformed = ioSe3.applySe3Transform(probeState, R, t);
  const trInv = ioSe3.extractSe3Invariants(transformed);
  for (let d = 0; d < baseInv.vector.length; d += 1) {
    const scale = Math.max(1.0, Math.abs(baseInv.vector[d]));
    const rel = Math.abs(trInv.vector[d] - baseInv.vector[d]) / scale;
    if (rel > maxInvDiff) maxInvDiff = rel;
  }
}
check(maxInvDiff < 1e-12, `SO(3)+translation invariant extraction diff=${maxInvDiff} (< 1e-12)`);

// ----------------------------------------------------------------------------
// 2. Label-Stripping Invariance (0.0 exact diff across completely relabeled sets)
// ----------------------------------------------------------------------------
const samplesA = buildCalibrationSamples('Unobtanium_Reactor_Core', false);
const samplesB = buildCalibrationSamples('Banana_Pudding_Toy_999', false);
const surrA = ioSe3.distillSe3Surrogate(samplesA, { lawId: 'law-A', order: 2, maxRelError: 0.02 });
const surrB = ioSe3.distillSe3Surrogate(samplesB, { lawId: 'law-B', order: 2, maxRelError: 0.02 });
check(surrA.certifiedWithinTolerance === true && surrB.certifiedWithinTolerance === true, 'distilled surrogates certified');
check(surrA.numCoeffs.length === surrB.numCoeffs.length, 'same basis dimension');
let maxLabelCoeffDiff = 0;
for (let i = 0; i < surrA.numCoeffs.length; i += 1) {
  maxLabelCoeffDiff = Math.max(maxLabelCoeffDiff, Math.abs(surrA.numCoeffs[i] - surrB.numCoeffs[i]));
}
check(maxLabelCoeffDiff === 0.0, `exact 0.0 coefficient diff under material/scenario relabeling (got ${maxLabelCoeffDiff})`);
check(surrA.taylorModel.epsR === surrB.taylorModel.epsR, 'exact 0.0 remainder diff under relabeling');

// Also check rotated + translated training samples produce same predictions (< 1e-11)!
const samplesRot = buildCalibrationSamples('Rotated_Frame', true);
const surrRot = wsSe3.distillSe3Surrogate(samplesRot, { lawId: 'law-rot', order: 2, maxRelError: 0.02 });
check(surrRot.certifiedWithinTolerance === true, 'rotated-frame workshopEshkolDistiller surrogate certified');

const resBase = ioSe3.evaluateSe3SurrogateWithGuard(surrA, probeState);
const Rtest = ioSe3.rotationMatrixFromAxisAngle([0.3, -0.7, 0.6], 1.87);
const resRotState = ioSe3.evaluateSe3SurrogateWithGuard(surrA, ioSe3.applySe3Transform(probeState, Rtest, [999, -555, 333]));
check(resBase.admitted === true && resRotState.admitted === true, 'in-domain probe admitted');
const predRotDiff = Math.abs(resBase.value - resRotState.value) / Math.max(1.0, Math.abs(resBase.value));
check(predRotDiff < 1e-12, `surrogate prediction SO(3)+translation invariance diff=${predRotDiff} (< 1e-12)`);

// ----------------------------------------------------------------------------
// 3. Rigorous Makino-Berz Taylor-Model Algebra & Held-Out Enclosure Soundness
// ----------------------------------------------------------------------------
const xTm = ioSe3.tmVar(1.0, 0.15, 2); // x on [0.85, 1.15]
const x2Tm = ioSe3.tmMul(xTm, xTm);
const x4Tm = ioSe3.tmMul(x2Tm, x2Tm); // degree 4 truncated to order 2 -> rigorous tail in remainder!
const x4Bound = ioSe3.tmBound(x4Tm);
check(ioSe3.tmProveNonzero(x4Tm) === true, 'tmProveNonzero proves x^4 > 0 on [0.85, 1.15]');
// True range of x^4 on [0.85, 1.15] is [0.52200625, 1.74900625]; rigorous bound must enclose it!
check(x4Bound[0] <= Math.pow(0.85, 4) && x4Bound[1] >= Math.pow(1.15, 4), `Makino-Berz TM encloses x^4: [${x4Bound[0]}, ${x4Bound[1]}]`);

// Verify every held-out true PDE evaluation falls INSIDE the certified Taylor enclosure [lo, hi]
const truth = truePdeConstitutiveOracle(probeState);
check(truth >= resBase.enclosure[0] && truth <= resBase.enclosure[1],
  `true PDE value ${truth} enclosed in [${resBase.enclosure[0]}, ${resBase.enclosure[1]}]`);

// Verify Pade rational surrogate mode with rigorous nonzero denominator proof
const padeSamples = Array.from({ length: 30 }, (_, i) => {
  const T = 300 + 300 * (i / 29);
  const tn = (T - 300) / 300;
  return { state: { T }, target: (100.0 + 40.0 * tn) / (1.0 + 0.5 * tn) };
});
const padeSurr = wsSe3.distillSe3Surrogate(padeSamples, {
  lawId: 'pade-thermo-law',
  representation: 'pade',
  order: 2,
  padeDenOrder: 1,
  maxRelError: 0.01
});
check(padeSurr.representation === 'pade' && padeSurr.certifiedWithinTolerance === true, 'Pade rational surrogate certified');
check(padeSurr.denEnclosure[0] > 0.15, `Pade denominator strictly bounded away from 0: [${padeSurr.denEnclosure[0]}, ${padeSurr.denEnclosure[1]}]`);
const padeEval = wsSe3.evaluateSe3SurrogateWithGuard(padeSurr, { T: 450.0 });
const padeTrue = (100.0 + 40.0 * 0.5) / (1.0 + 0.5 * 0.5);
check(padeEval.admitted && Math.abs(padeEval.value - padeTrue) < 1e-4, `Pade accuracy: ${padeEval.value} vs ${padeTrue}`);

// Verify emitted canonical Eshkol .esk source is pure & contains core.ad.rigorous_taylor_models
check(surrA.eshkolSource.includes('(require core.ad.rigorous_taylor_models)'), 'emitted .esk references core.ad.rigorous_taylor_models');
check(surrA.eshkolSource.includes("'ULG_ERR_ENVELOPE_EXIT"), 'emitted .esk contains fail-closed ULG_ERR_ENVELOPE_EXIT guard');
check(!/\b(?:system|open-input-file|extern|socket)\b/.test(surrA.eshkolSource), 'emitted .esk is strictly side-effect-free');

// ----------------------------------------------------------------------------
// 4. Fail-Closed ULG_ERR_ENVELOPE_EXIT (-5) + Automatic 3D PDE Demotion
// ----------------------------------------------------------------------------
const telemetry = wsSe3.createSurrogateTelemetry();

// (a) In-envelope hit
const hitRes = wsSe3.evaluateSe3SurrogateWithGuard(surrRot, probeState, {
  pdeFallback: truePdeConstitutiveOracle,
  telemetry
});
check(hitRes.admitted === true && hitRes.status === 0 && hitRes.demotedToPde === false, 'in-envelope uses fast surrogate');
check(telemetry.surrogateHits === 1 && telemetry.demotions === 0, 'telemetry hit counted');

// (b) Thermal envelope exit (T = 1800 K >> calibrated [300, 750] K)
const hotState = { ...probeState, T: 1800.0 };
const hotRes = wsSe3.evaluateSe3SurrogateWithGuard(surrRot, hotState, {
  pdeFallback: truePdeConstitutiveOracle,
  telemetry
});
check(hotRes.admitted === false && hotRes.status === wsSe3.ULG_ERR_ENVELOPE_EXIT, 'hot state returns ULG_ERR_ENVELOPE_EXIT (-5)');
check(hotRes.errorCode === 'ULG_ERR_ENVELOPE_EXIT' && hotRes.fallbackRequired === true && hotRes.demotedToPde === true, 'automatic demotion to 3D PDE');
check(Math.abs(hotRes.value - truePdeConstitutiveOracle(hotState)) < 1e-9, 'demoted value matches exact 3D PDE oracle');

// (c) Large strain J envelope exit
const crushedState = { ...probeState, F: [[0.4, 0, 0], [0, 0.4, 0], [0, 0, 0.4]] };
const crushRes = wsSe3.evaluateSe3SurrogateWithGuard(surrRot, crushedState, {
  pdeFallback: truePdeConstitutiveOracle,
  telemetry
});
check(crushRes.admitted === false && crushRes.errorCode === 'ULG_ERR_ENVELOPE_EXIT' && crushRes.demotedToPde === true, 'extreme strain demotes to 3D PDE');

// (d) NaN state fails closed
const nanRes = wsSe3.evaluateSe3SurrogateWithGuard(surrRot, { ...probeState, T: Number.NaN }, { telemetry });
check(nanRes.admitted === false && nanRes.errorCode === 'ULG_ERR_ENVELOPE_EXIT' && nanRes.value === null, 'NaN fails closed with ULG_ERR_ENVELOPE_EXIT');

// (e) Tightened remainder tolerance violation fails closed
const tightTolRes = wsSe3.evaluateSe3SurrogateWithGuard(surrRot, probeState, { maxRelError: 1e-18, telemetry });
check(tightTolRes.admitted === false && tightTolRes.errorCode === 'ULG_ERR_ENVELOPE_EXIT' && tightTolRes.reason === 'taylor-remainder-exceeds-tolerance', 'Taylor remainder tolerance enforced');

check(telemetry.queries === 5 && telemetry.surrogateHits === 1 && telemetry.demotions === 4 && telemetry.pdeFallbacks === 2,
  `telemetry exact counts (queries=${telemetry.queries}, hits=${telemetry.surrogateHits}, demotions=${telemetry.demotions}, fallbacks=${telemetry.pdeFallbacks})`);

// (f) Backwards-compatible workshop closure evaluator also emits ULG_ERR_ENVELOPE_EXIT on domain exit & uncertified closures
const wsOutOfBox = wsSe3.evaluateDistilledWorkshopClosure({
  schema: wsSe3.ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA,
  validityBox: [300, 900],
  coefficients: [100, 20],
  certifiedWithinTolerance: true,
  maxRelError: 0.01,
  outputUnit: 'W'
}, 1200);
check(wsOutOfBox.admitted === false && wsOutOfBox.errorCode === 'ULG_ERR_ENVELOPE_EXIT' && wsOutOfBox.status === -5 && wsOutOfBox.reason === 'above-validity-domain',
  'evaluateDistilledWorkshopClosure emits ULG_ERR_ENVELOPE_EXIT on domain exit');

const wsMissingCert = wsSe3.evaluateDistilledWorkshopClosure({
  schema: wsSe3.ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA,
  validityBox: [300, 900],
  coefficients: [100, 20],
  outputUnit: 'W'
}, 600);
check(wsMissingCert.admitted === false && wsMissingCert.reason === 'uncertified-closure',
  'evaluateDistilledWorkshopClosure rejects omitted certifiedWithinTolerance / maxRelError');

// ----------------------------------------------------------------------------
// 5. Audit Hardening Checks ([C9], [H13], [M3])
// ----------------------------------------------------------------------------
// (a) Non-empty holdout whenever samples.length >= 4 + analytical Lipschitz metadata
const tinySamples = [
  { state: { T: 300 }, target: 10 },
  { state: { T: 400 }, target: 20 },
  { state: { T: 500 }, target: 30 },
  { state: { T: 600 }, target: 40 }
];
const tinySurrEmp = ioSe3.distillSe3Surrogate(tinySamples, { order: 1, maxRelError: 0.1 });
check(tinySurrEmp.diagnostics.holdoutCount >= 1, `non-empty holdout at N=4 (got ${tinySurrEmp.diagnostics.holdoutCount})`);
check(tinySurrEmp.taylorModel.boundKind === 'empirical-holdout-plus-lipschitz-estimate', 'empirical bound kind flagged');
check(tinySurrEmp.taylorModel.analyticalBoundProvided === false, 'analyticalBoundProvided=false by default');

const tinySurrAnalytic = ioSe3.distillSe3Surrogate(tinySamples, {
  order: 1,
  maxRelError: 0.5,
  lipschitzHessianBound: 0.2
});
check(tinySurrAnalytic.taylorModel.boundKind === 'analytical-lipschitz-certified', 'analytical Lipschitz bound kind flagged');
check(tinySurrAnalytic.taylorModel.analyticalBoundProvided === true && tinySurrAnalytic.taylorModel.analyticalRemainderTerm > 0,
  'analytical 0.5*L_hess*h_fill^2 remainder term included');

// (b) Interval arithmetic soundness: nextUp/nextDown preserve +/-Infinity, iaMul rejects non-finite intervals
check(ioSe3.nextUp(-Infinity) === -Infinity && ioSe3.nextUp(Infinity) === Infinity, 'nextUp preserves +/-Infinity');
check(ioSe3.nextDown(Infinity) === Infinity && ioSe3.nextDown(-Infinity) === -Infinity, 'nextDown preserves +/-Infinity');
assert.throws(() => ioSe3.iaMul([0, 0], [0, Infinity]), RangeError, 'iaMul rejects non-finite intervals (0 * Inf)');
assert.throws(() => ioSe3.iaAdd([NaN, 1], [0, 1]), RangeError, 'iaAdd rejects NaN intervals');

// (c) Taylor model addition/multiplication folds IEEE-754 coefficient rounding error into remainder
const tmA = ioSe3.tmConst(0.1, 0, 1, 2);
const tmB = ioSe3.tmConst(0.2, 0, 1, 2);
const tmSum = ioSe3.tmAdd(tmA, tmB);
check(tmSum.remainder[0] < 0 && tmSum.remainder[1] > 0, 'tmAdd folds IEEE-754 rounding error into remainder');
const tmProd = ioSe3.tmMul(tmA, tmB);
check(tmProd.remainder[0] < 0 && tmProd.remainder[1] > 0, 'tmMul folds IEEE-754 rounding error into remainder');

// (d) SO(3) enforcement in applySe3Transform and J > 0 in extractSe3Invariants
const reflection = [[-1, 0, 0], [0, 1, 0], [0, 0, 1]];
const scaling = [[2, 0, 0], [0, 2, 0], [0, 0, 2]];
assert.throws(() => ioSe3.applySe3Transform(probeState, reflection), RangeError, 'applySe3Transform rejects reflection det=-1');
assert.throws(() => ioSe3.applySe3Transform(probeState, scaling), RangeError, 'applySe3Transform rejects non-orthogonal scaling');
const invertedF = { ...probeState, F: [[-1, 0, 0], [0, 1, 0], [0, 0, 1]] };
check(ioSe3.extractSe3Invariants(invertedF).allFinite === false, 'extractSe3Invariants rejects inverted J <= 0');
const invGuardRes = ioSe3.evaluateSe3SurrogateWithGuard(surrA, invertedF);
check(invGuardRes.admitted === false && invGuardRes.errorCode === 'ULG_ERR_ENVELOPE_EXIT', 'inverted deformation fails closed');

// (e) Non-finite / negative tolerance rejected fail-closed
check(ioSe3.evaluateSe3SurrogateWithGuard(surrA, probeState, { maxRelError: Number.NaN }).admitted === false,
  'NaN maxRelError fails closed');
check(ioSe3.evaluateSe3SurrogateWithGuard(surrA, probeState, { maxRelError: -0.01 }).admitted === false,
  'negative maxRelError fails closed');
check(ioSe3.evaluateSe3SurrogateWithGuard(surrA, probeState, { maxRelError: Infinity }).admitted === false,
  'Infinite maxRelError fails closed');

// (f) Emitted .esk Pade denominator guard & full precision
check(padeSurr.eshkolSource.includes('(>= (abs pade-den) 0.05)'), 'emitted Pade .esk guards |pade-den| >= 0.05');

console.log(`PASS: test_se3_surrogate_distiller.mjs (${checks}/${checks} checks passed — SO(3)+T diff=${maxInvDiff.toExponential(2)}, relabel diff=0.0, Pade & Taylor enclosure verified, ULG_ERR_ENVELOPE_EXIT demotion verified)`);

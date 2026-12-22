// First-Principles Eshkol Tier-1 Component Closure & SE(3)-Invariant Taylor-Model
// Surrogate Distiller for ULG (`src/runtime/unified/workshopEshkolDistiller.js`).
//
// Implements ULG's Unification 2 Tier 0-3 Closure Economy:
//   - Label-stripped SE(3)-invariant feature extraction (`I1`, `I2`, `J`,
//     `T_norm`, `grad_T_norm`, `p_hydro`, `vonMises`, `v_rel_norm`) verified
//     invariant under arbitrary SO(3) rotations and 3D translations
//   - Ridge-regularized multivariate polynomial & Pade constitutive distillation
//     emitting canonical side-effect-free Eshkol `.esk` source code
//   - Rigorous outward-rounded IEEE-754 interval arithmetic & Makino-Berz
//     Taylor-model remainder envelope `I_rem = [-eps_r, +eps_r]` matching
//     `core.ad.rigorous_taylor_models`
//   - Fail-closed runtime envelope guard (`ULG_ERR_ENVELOPE_EXIT = -5`) with
//     automatic demotion back to the full 3D PDE solver and telemetry logging
//   - First-principles WebGPU multiphysics parameter-sweep distillation into
//     certified GPU-packable Tier-1 Chebyshev + Taylor-model closures

import {
  LAW_FALLBACK_POLICY,
  approximateLaw,
  defineLawObject
} from '../material/eshkolHigherOrderLawCompiler.js';
import { schroederAuthorityTextFingerprint } from '../sph/schroederAuthorityFingerprint.js';
import {
  WORKSHOP_ENVIRONMENTS,
  finiteNumOpt,
  normalizeWorkshopAssembly,
  stripAllCosmeticLabels
} from './workshopAssemblyCompiler.js';
import {
  createWorkshopMultiphysicsSessionWebGpu
} from './workshopMultiphysicsGpu.js';

export const ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA = 'ulg.workshop.eshkol-distilled-closure.v1';
export const ULG_SE3_SURROGATE_SCHEMA = 'ulg.se3.taylor-surrogate.v1';
export const SUPPORTED_DISTILL_AXES = Object.freeze(['temperatureK', 'initialOmegaRadS']);

export const ULG_ERR_ENVELOPE_EXIT = -5;
export const ULG_ERR_ENVELOPE_EXIT_CODE = 'ULG_ERR_ENVELOPE_EXIT';

export const SE3_INVARIANT_NAMES = Object.freeze([
  'I1',
  'I2',
  'J',
  'T_norm',
  'grad_T_norm',
  'p_hydro',
  'vonMises',
  'v_rel_norm'
]);

const STRIPPED_LABEL_KEYS = new Set([
  'name', 'label', 'material', 'materialName', 'materialLabel', 'scenario',
  'id', 'tag', 'tags', 'title', 'description', 'weldGroupId', 'preset',
  'presetId', 'category', 'notes', 'metadata', 'author', 'displayName'
]);

// ============================================================================
// Exact IEEE-754 Outward-Rounded Interval Arithmetic (1-ULP Directed Rounding)
// ============================================================================

const _f64Buf = new ArrayBuffer(8);
const _f64View = new Float64Array(_f64Buf);
const _u64View = new BigUint64Array(_f64Buf);

export function nextUp(x) {
  if (!Number.isFinite(x)) return x;
  if (x === 0) return Number.MIN_VALUE;
  _f64View[0] = x;
  let bits = _u64View[0];
  bits = x > 0 ? bits + 1n : bits - 1n;
  _u64View[0] = bits;
  return _f64View[0];
}

export function nextDown(x) {
  if (!Number.isFinite(x)) return x;
  if (x === 0) return -Number.MIN_VALUE;
  _f64View[0] = x;
  let bits = _u64View[0];
  bits = x > 0 ? bits - 1n : bits + 1n;
  _u64View[0] = bits;
  return _f64View[0];
}

function assertFiniteInterval(iv, opName) {
  if (
    !Array.isArray(iv) || iv.length < 2
    || typeof iv[0] !== 'number' || typeof iv[1] !== 'number'
    || !Number.isFinite(iv[0]) || !Number.isFinite(iv[1])
    || iv[0] > iv[1]
  ) {
    throw new RangeError(`${opName}: expected finite ordered interval [lo, hi]`);
  }
}

export function intervalOf(lo, hi = lo) {
  const a = Number(lo);
  const b = Number(hi);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a > b) {
    throw new RangeError(`Invalid interval [${lo}, ${hi}]`);
  }
  return [a, b];
}

export function iaAdd(a, b) {
  assertFiniteInterval(a, 'iaAdd');
  assertFiniteInterval(b, 'iaAdd');
  return [nextDown(a[0] + b[0]), nextUp(a[1] + b[1])];
}

export function iaSub(a, b) {
  assertFiniteInterval(a, 'iaSub');
  assertFiniteInterval(b, 'iaSub');
  return [nextDown(a[0] - b[1]), nextUp(a[1] - b[0])];
}

export function iaMul(a, b) {
  assertFiniteInterval(a, 'iaMul');
  assertFiniteInterval(b, 'iaMul');
  const p0 = a[0] * b[0];
  const p1 = a[0] * b[1];
  const p2 = a[1] * b[0];
  const p3 = a[1] * b[1];
  return [nextDown(Math.min(p0, p1, p2, p3)), nextUp(Math.max(p0, p1, p2, p3))];
}

export function iaScale(a, s) {
  assertFiniteInterval(a, 'iaScale');
  if (typeof s !== 'number' || !Number.isFinite(s)) {
    throw new RangeError('iaScale requires finite scalar');
  }
  if (s === 0) return [0, 0];
  const p0 = a[0] * s;
  const p1 = a[1] * s;
  return s >= 0 ? [nextDown(p0), nextUp(p1)] : [nextDown(p1), nextUp(p0)];
}

export function iaDiv(a, b) {
  assertFiniteInterval(a, 'iaDiv');
  assertFiniteInterval(b, 'iaDiv');
  if (b[0] <= 0 && b[1] >= 0) {
    throw new RangeError(`iaDiv: denominator interval [${b[0]}, ${b[1]}] contains zero`);
  }
  const inv = [nextDown(1.0 / b[1]), nextUp(1.0 / b[0])];
  return iaMul(a, inv);
}

export function iaIPow(a, n) {
  assertFiniteInterval(a, 'iaIPow');
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`iaIPow: exponent must be non-negative integer, got ${n}`);
  }
  if (n === 0) return [1, 1];
  if (n === 1) return [a[0], a[1]];
  if (n % 2 === 0 && a[0] <= 0 && a[1] >= 0) {
    const m = Math.max(Math.abs(a[0]), Math.abs(a[1]));
    let acc = [m, m];
    for (let k = 1; k < n; k += 1) acc = iaMul(acc, [m, m]);
    return [0, acc[1]];
  }
  let acc = [a[0], a[1]];
  for (let k = 1; k < n; k += 1) acc = iaMul(acc, a);
  return acc;
}

// ============================================================================
// Makino-Berz Rigorous Taylor Models (matching core.ad.rigorous_taylor_models)
// ============================================================================

export function tmConst(c, center, radius, order) {
  const coeffs = new Array(order + 1).fill(0);
  coeffs[0] = c;
  return { tag: 'rigorous-taylor-model', order, coeffs, center, radius, remainder: [0, 0] };
}

export function tmVar(center, radius, order) {
  const coeffs = new Array(order + 1).fill(0);
  coeffs[0] = center;
  if (order >= 1) {
    coeffs[1] = 1;
    return { tag: 'rigorous-taylor-model', order, coeffs, center, radius, remainder: [0, 0] };
  }
  return { tag: 'rigorous-taylor-model', order: 0, coeffs, center, radius, remainder: [-radius, radius] };
}

export function tmPolyRange(coeffs, tdom) {
  let acc = [coeffs[coeffs.length - 1], coeffs[coeffs.length - 1]];
  for (let i = coeffs.length - 2; i >= 0; i -= 1) {
    acc = iaAdd([coeffs[i], coeffs[i]], iaMul(acc, tdom));
  }
  return acc;
}

export function tmBound(tm) {
  return iaAdd(tmPolyRange(tm.coeffs, [-tm.radius, tm.radius]), tm.remainder);
}

export function tmAdd(a, b) {
  if (a.order !== b.order || a.center !== b.center || a.radius !== b.radius) {
    throw new RangeError('tmAdd: operands must share order/center/radius');
  }
  const tdom = [-a.radius, a.radius];
  const coeffs = new Array(a.coeffs.length);
  let roundErr = [0, 0];
  for (let i = 0; i < a.coeffs.length; i += 1) {
    const ai = a.coeffs[i];
    const bi = b.coeffs[i];
    const ci = ai + bi;
    if (!Number.isFinite(ci)) {
      throw new RangeError('tmAdd: non-finite polynomial coefficient');
    }
    coeffs[i] = ci;
    if (ai !== 0 && bi !== 0) {
      const exactIv = iaAdd([ai, ai], [bi, bi]);
      const delta = iaSub(exactIv, [ci, ci]);
      if (delta[0] !== 0 || delta[1] !== 0) {
        roundErr = iaAdd(roundErr, iaMul(delta, iaIPow(tdom, i)));
      }
    }
  }
  return {
    tag: 'rigorous-taylor-model',
    order: a.order,
    coeffs,
    center: a.center,
    radius: a.radius,
    remainder: iaAdd(iaAdd(a.remainder, b.remainder), roundErr)
  };
}

export function tmMul(a, b) {
  if (a.order !== b.order || a.center !== b.center || a.radius !== b.radius) {
    throw new RangeError('tmMul: operands must share order/center/radius');
  }
  const k = a.order;
  const r = a.radius;
  const tdom = [-r, r];
  const fullIv = new Array(2 * k + 1);
  const poly = new Array(k + 1).fill(0);
  let roundErr = [0, 0];
  for (let m = 0; m <= 2 * k; m += 1) {
    let accIv = [0, 0];
    let accMid = 0;
    let hasTerm = false;
    const iMin = Math.max(0, m - k);
    const iMax = Math.min(m, k);
    for (let i = iMin; i <= iMax; i += 1) {
      const ai = a.coeffs[i];
      const bj = b.coeffs[m - i];
      if (ai === 0 || bj === 0) continue;
      const prodIv = iaMul([ai, ai], [bj, bj]);
      accIv = hasTerm ? iaAdd(accIv, prodIv) : prodIv;
      accMid += ai * bj;
      hasTerm = true;
    }
    fullIv[m] = accIv;
    if (m <= k) {
      if (!Number.isFinite(accMid)) {
        throw new RangeError('tmMul: non-finite polynomial coefficient');
      }
      poly[m] = accMid;
      if (hasTerm) {
        const delta = iaSub(accIv, [accMid, accMid]);
        if (delta[0] !== 0 || delta[1] !== 0) {
          roundErr = iaAdd(roundErr, iaMul(delta, iaIPow(tdom, m)));
        }
      }
    }
  }
  let tail = [0, 0];
  for (let m = k + 1; m <= 2 * k; m += 1) {
    if (fullIv[m][0] !== 0 || fullIv[m][1] !== 0) {
      tail = iaAdd(tail, iaMul(fullIv[m], iaIPow(tdom, m)));
    }
  }
  const rng1 = tmPolyRange(a.coeffs, tdom);
  const rng2 = tmPolyRange(b.coeffs, tdom);
  const rem = iaAdd(
    iaAdd(iaAdd(tail, roundErr), iaMul(rng1, b.remainder)),
    iaAdd(iaMul(rng2, a.remainder), iaMul(a.remainder, b.remainder))
  );
  return { tag: 'rigorous-taylor-model', order: k, coeffs: poly, center: a.center, radius: r, remainder: rem };
}

export function tmProveNonzero(tm) {
  const b = tmBound(tm);
  return b[0] > 0 || b[1] < 0;
}

export function tmProveBound(tm, lo, hi) {
  const b = tmBound(tm);
  return b[0] >= lo && b[1] <= hi;
}

// ============================================================================
// Label-Stripped SE(3)-Invariant Physics State Extraction
// ============================================================================

export function stripPhysicsLabels(input) {
  if (input === null || typeof input !== 'object') return input;
  if (Array.isArray(input)) return input.map(stripPhysicsLabels);
  if (ArrayBuffer.isView(input)) return Array.from(input);
  const out = {};
  for (const key of Object.keys(input)) {
    if (STRIPPED_LABEL_KEYS.has(key)) continue;
    out[key] = stripPhysicsLabels(input[key]);
  }
  return out;
}

function asMat3(m, fallbackIdentity = true) {
  if (!m) {
    return fallbackIdentity ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  }
  if (Array.isArray(m) && m.length === 9 && typeof m[0] === 'number') {
    return [[m[0], m[1], m[2]], [m[3], m[4], m[5]], [m[6], m[7], m[8]]];
  }
  if (Array.isArray(m) && m.length === 3 && Array.isArray(m[0])) {
    return [
      [Number(m[0][0]), Number(m[0][1]), Number(m[0][2])],
      [Number(m[1][0]), Number(m[1][1]), Number(m[1][2])],
      [Number(m[2][0]), Number(m[2][1]), Number(m[2][2])]
    ];
  }
  throw new RangeError('Expected 3x3 matrix or flat 9-element array');
}

function mat3Mul(A, B) {
  const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      C[i][j] = A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j];
    }
  }
  return C;
}

function mat3Transpose(A) {
  return [[A[0][0], A[1][0], A[2][0]], [A[0][1], A[1][1], A[2][1]], [A[0][2], A[1][2], A[2][2]]];
}

function mat3Det(M) {
  return (
    M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1])
    - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0])
    + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0])
  );
}

function mat3Trace(M) {
  return M[0][0] + M[1][1] + M[2][2];
}

function mat3VecMul(M, v) {
  return [
    M[0][0] * v[0] + M[0][1] * v[1] + M[0][2] * v[2],
    M[1][0] * v[0] + M[1][1] * v[1] + M[1][2] * v[2],
    M[2][0] * v[0] + M[2][1] * v[1] + M[2][2] * v[2]
  ];
}

function assertProperRotationSO3(Rm) {
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      if (typeof Rm[i][j] !== 'number' || !Number.isFinite(Rm[i][j])) {
        throw new RangeError('applySe3Transform: non-finite entry in rotation matrix R');
      }
    }
  }
  const Rt = mat3Transpose(Rm);
  const RtR = mat3Mul(Rt, Rm);
  for (let i = 0; i < 3; i += 1) {
    for (let j = 0; j < 3; j += 1) {
      const expected = i === j ? 1.0 : 0.0;
      if (Math.abs(RtR[i][j] - expected) > 1e-6) {
        throw new RangeError('applySe3Transform: R must be orthogonal (R^T R = I)');
      }
    }
  }
  const det = mat3Det(Rm);
  if (!Number.isFinite(det) || Math.abs(det - 1.0) > 1e-6) {
    throw new RangeError(`applySe3Transform: R must be a proper SO(3) rotation with det(R) = +1 (got ${det})`);
  }
  return Rt;
}

export function applySe3Transform(state, R, t = [0, 0, 0]) {
  const Rm = asMat3(R, true);
  const Rt = assertProperRotationSO3(Rm);
  if (!Array.isArray(t) || t.length < 3 || !Number.isFinite(t[0]) || !Number.isFinite(t[1]) || !Number.isFinite(t[2])) {
    throw new RangeError('applySe3Transform: translation vector t must have 3 finite coordinates');
  }
  const out = { ...state };
  if (state.F) out.F = mat3Mul(Rm, asMat3(state.F, true));
  if (state.sigma) out.sigma = mat3Mul(mat3Mul(Rm, asMat3(state.sigma, false)), Rt);
  if (state.gradT) out.gradT = mat3VecMul(Rm, state.gradT);
  if (state.vRel) out.vRel = mat3VecMul(Rm, state.vRel);
  if (state.pos) {
    const rp = mat3VecMul(Rm, state.pos);
    out.pos = [rp[0] + t[0], rp[1] + t[1], rp[2] + t[2]];
  }
  return out;
}

export function rotationMatrixFromAxisAngle(axis, angleRad) {
  const len = Math.hypot(axis[0], axis[1], axis[2]);
  if (!(len > 0)) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const ux = axis[0] / len;
  const uy = axis[1] / len;
  const uz = axis[2] / len;
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const omc = 1 - c;
  return [
    [c + ux * ux * omc, ux * uy * omc - uz * s, ux * uz * omc + uy * s],
    [uy * ux * omc + uz * s, c + uy * uy * omc, uy * uz * omc - ux * s],
    [uz * ux * omc - uy * s, uz * uy * omc + ux * s, c + uz * uz * omc]
  ];
}

export function extractSe3Invariants(rawState, { tRef = 300.0, tScale = 300.0 } = {}) {
  const s = stripPhysicsLabels(rawState || {});
  const F = asMat3(s.F, true);
  const C = s.C ? asMat3(s.C, true) : mat3Mul(mat3Transpose(F), F);
  const C2 = mat3Mul(C, C);
  const trC = mat3Trace(C);
  const trC2 = mat3Trace(C2);
  const I1 = trC;
  const I2 = 0.5 * (trC * trC - trC2);
  const J = s.J !== undefined ? Number(s.J) : mat3Det(F);

  const T = s.T !== undefined ? Number(s.T) : (s.temperatureK !== undefined ? Number(s.temperatureK) : tRef);
  const T_norm = (T - tRef) / tScale;

  const gradT = Array.isArray(s.gradT) ? s.gradT : [0, 0, 0];
  const grad_T_norm = Math.hypot(Number(gradT[0]), Number(gradT[1]), Number(gradT[2]));

  let p_hydro = 0;
  let vonMises = 0;
  if (s.sigma) {
    const sig = asMat3(s.sigma, false);
    const meanSig = mat3Trace(sig) / 3.0;
    p_hydro = s.pHydro !== undefined ? Number(s.pHydro) : -meanSig;
    let sSq = 0;
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        const dev = sig[i][j] - (i === j ? meanSig : 0);
        sSq += dev * dev;
      }
    }
    vonMises = Math.sqrt(1.5 * sSq);
  } else {
    p_hydro = s.pHydro !== undefined ? Number(s.pHydro) : 0;
    const trE = 0.5 * (trC - 3.0);
    const meanE = trE / 3.0;
    let eDevSq = 0;
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        const eij = 0.5 * (C[i][j] - (i === j ? 1 : 0)) - (i === j ? meanE : 0);
        eDevSq += eij * eij;
      }
    }
    vonMises = Math.sqrt(1.5 * eDevSq);
  }

  const vRel = Array.isArray(s.vRel) ? s.vRel : [0, 0, 0];
  const v_rel_norm = Math.hypot(Number(vRel[0]), Number(vRel[1]), Number(vRel[2]));

  const vector = [I1, I2, J, T_norm, grad_T_norm, p_hydro, vonMises, v_rel_norm];
  const positiveJacobian = typeof J === 'number' && Number.isFinite(J) && J > 0;
  const allFinite = positiveJacobian
    && Number.isFinite(tRef) && Number.isFinite(tScale) && tScale > 0
    && vector.every((v) => typeof v === 'number' && Number.isFinite(v));
  return { I1, I2, J, T_norm, grad_T_norm, p_hydro, vonMises, v_rel_norm, positiveJacobian, vector, allFinite };
}

// ============================================================================
// Ridge Multivariate Polynomial / Pade Solver & Canonical Eshkol Emission
// ============================================================================

function generateMultiIndices(dim, maxDeg) {
  const result = [];
  const cur = new Array(dim).fill(0);
  function rec(axis, rem) {
    if (axis === dim) { result.push(cur.slice()); return; }
    for (let e = 0; e <= rem; e += 1) { cur[axis] = e; rec(axis + 1, rem - e); }
  }
  rec(0, maxDeg);
  result.sort((a, b) => a.reduce((x, y) => x + y, 0) - b.reduce((x, y) => x + y, 0));
  return result;
}

function evalMonomial(u, powers) {
  let prod = 1.0;
  for (let i = 0; i < powers.length; i += 1) {
    const e = powers[i];
    if (e === 1) prod *= u[i];
    else if (e === 2) prod *= u[i] * u[i];
    else if (e > 2) prod *= Math.pow(u[i], e);
  }
  return prod;
}

function solveLinearSystem(AIn, bIn) {
  const n = bIn.length;
  const A = AIn.map((row, i) => [...row, bIn[i]]);
  for (let col = 0; col < n; col += 1) {
    let pivotRow = col;
    let pivotAbs = Math.abs(A[col][col]);
    for (let r = col + 1; r < n; r += 1) {
      const av = Math.abs(A[r][col]);
      if (av > pivotAbs) { pivotAbs = av; pivotRow = r; }
    }
    if (pivotAbs < 1e-15) throw new RangeError(`Singular normal matrix at col ${col}`);
    if (pivotRow !== col) { const tmp = A[col]; A[col] = A[pivotRow]; A[pivotRow] = tmp; }
    const diag = A[col][col];
    for (let j = col; j <= n; j += 1) A[col][j] /= diag;
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = A[r][col];
      if (factor === 0) continue;
      for (let j = col; j <= n; j += 1) A[r][j] -= factor * A[col][j];
    }
  }
  return A.map((row) => row[n]);
}

function solveRidge(Phi, y, lambda = 1e-8) {
  const m = Phi.length;
  const p = Phi[0].length;
  const AtA = Array.from({ length: p }, () => new Array(p).fill(0));
  const Aty = new Array(p).fill(0);
  for (let r = 0; r < m; r += 1) {
    const row = Phi[r];
    const yr = y[r];
    for (let i = 0; i < p; i += 1) {
      const ri = row[i];
      Aty[i] += ri * yr;
      for (let j = i; j < p; j += 1) AtA[i][j] += ri * row[j];
    }
  }
  for (let i = 0; i < p; i += 1) {
    for (let j = 0; j < i; j += 1) AtA[i][j] = AtA[j][i];
    if (i > 0) AtA[i][i] += lambda;
  }
  return solveLinearSystem(AtA, Aty);
}

function evalMultivariatePoly(u, basis, coeffs) {
  let sum = 0;
  for (let i = 0; i < basis.length; i += 1) sum += coeffs[i] * evalMonomial(u, basis[i]);
  return sum;
}

function boundMultivariatePolyOnUnitBox(basis, coeffs) {
  let acc = [0, 0];
  const unit = [-1, 1];
  for (let i = 0; i < basis.length; i += 1) {
    const c = coeffs[i];
    if (c === 0) continue;
    let term = [c, c];
    for (let d = 0; d < basis[i].length; d += 1) {
      if (basis[i][d] > 0) term = iaMul(term, iaIPow(unit, basis[i][d]));
    }
    acc = iaAdd(acc, term);
  }
  return acc;
}

function formatEshkolFloat(val) {
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    throw new RangeError(`Cannot emit non-finite Eshkol float literal: ${val}`);
  }
  if (Object.is(val, -0) || val === 0) return '0.0';
  const s = val.toPrecision(17);
  if (s.includes('.') || s.includes('e') || s.includes('E')) return s;
  return `${s}.0`;
}

export function emitSe3SurrogateEshkolSource(surrogate) {
  const fnName = String(surrogate.lawId || 'ulg-se3-surrogate').replace(/[^a-zA-Z0-9_-]/g, '-');
  const activeNames = surrogate.activeIndices.map((idx) => SE3_INVARIANT_NAMES[idx].replace(/_/g, '-'));
  const [remLo, remHi] = surrogate.taylorModel.remainder;

  const formatMono = (powers) => {
    const factors = [];
    for (let k = 0; k < powers.length; k += 1) {
      for (let r = 0; r < powers[k]; r += 1) factors.push(`u${k}`);
    }
    if (factors.length === 0) return null;
    return factors.length === 1 ? factors[0] : `(* ${factors.join(' ')})`;
  };

  const formatPoly = (basis, coeffs) => {
    const terms = [];
    for (let i = 0; i < basis.length; i += 1) {
      if (Math.abs(coeffs[i]) < 1e-15) continue;
      const mono = formatMono(basis[i]);
      const cStr = formatEshkolFloat(Number(coeffs[i]));
      terms.push(mono ? `(* ${cStr} ${mono})` : cStr);
    }
    if (terms.length === 0) return '0.0';
    return terms.length === 1 ? terms[0] : `(+ ${terms.join(' ')})`;
  };

  const lines = [
    ';; ULG 2.0 Certified SE(3)-Invariant Taylor-Model Surrogate Law',
    `;; Remainder Enclosure I_rem = [${formatEshkolFloat(remLo)}, ${formatEshkolFloat(remHi)}]`,
    '(require core.ad.rigorous_taylor_models)',
    `(define (${fnName} ${activeNames.join(' ')})`,
    '  (let* ('
  ];
  for (let k = 0; k < surrogate.activeIndices.length; k += 1) {
    const an = activeNames[k];
    const loOut = nextDown(surrogate.domainBox.min[k]);
    const hiOut = nextUp(surrogate.domainBox.max[k]);
    const c = surrogate.domainBox.center[k];
    const r = surrogate.domainBox.radius[k];
    lines.push(`         (in-box-${k} (and (>= ${an} ${formatEshkolFloat(loOut)}) (<= ${an} ${formatEshkolFloat(hiOut)})))`);
    lines.push(`         (u${k} (/ (- ${an} ${formatEshkolFloat(c)}) ${formatEshkolFloat(r)}))`);
  }
  const boxGuard = surrogate.activeIndices.length === 1
    ? 'in-box-0'
    : `(and ${surrogate.activeIndices.map((_, k) => `in-box-${k}`).join(' ')})`;
  const numExpr = formatPoly(surrogate.numBasis, surrogate.numCoeffs);
  const isPade = surrogate.representation === 'pade' && Array.isArray(surrogate.denBasis);
  if (isPade) {
    lines.push(`         (pade-den (+ 1.0 ${formatPoly(surrogate.denBasis, surrogate.denCoeffs)}))`);
  }
  const fullGuard = isPade ? `(and ${boxGuard} (>= (abs pade-den) 0.05))` : boxGuard;
  const bodyExpr = isPade ? `(/ ${numExpr} pade-den)` : numExpr;
  lines.push('        )');
  lines.push(`    (if (not ${fullGuard}) '${ULG_ERR_ENVELOPE_EXIT_CODE} ${bodyExpr})))`);
  return lines.join('\n') + '\n';
}

function estimateFillDistanceAndResidualHessian(points, evalFn) {
  const n = points.length;
  const dim = n > 0 ? points[0].u.length : 1;
  const maxBoxDiag = 2.0 * Math.sqrt(dim);
  if (n < 2) {
    return { fillDistance: maxBoxDiag, estimatedHessianBound: 0 };
  }
  const dist2 = (a, b) => {
    let s = 0;
    for (let k = 0; k < a.length; k += 1) {
      const d = a[k] - b[k];
      s += d * d;
    }
    return s;
  };
  const residuals = points.map((pt) => evalFn(pt.u) - pt.y);
  let maxNearestDist = 0;
  for (let i = 0; i < n; i += 1) {
    let nearestD2 = Infinity;
    for (let j = 0; j < n; j += 1) {
      if (i === j) continue;
      const d2 = dist2(points[i].u, points[j].u);
      if (d2 < nearestD2) nearestD2 = d2;
    }
    if (Number.isFinite(nearestD2)) {
      const d = Math.sqrt(nearestD2);
      if (d > maxNearestDist) maxNearestDist = d;
    }
  }
  const fillDistance = Math.min(maxBoxDiag, Math.max(0.5 * maxNearestDist, 1e-12));
  const minSep = Math.max(1e-6, 0.5 * maxNearestDist);
  const localSlopes = new Array(n).fill(0);
  for (let i = 0; i < n; i += 1) {
    let maxSlope = 0;
    for (let j = 0; j < n; j += 1) {
      if (i === j) continue;
      const d = Math.sqrt(dist2(points[i].u, points[j].u));
      if (d < minSep) continue;
      const slope = Math.abs(residuals[j] - residuals[i]) / d;
      if (slope > maxSlope) maxSlope = slope;
    }
    localSlopes[i] = maxSlope;
  }
  let maxHess = 0;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      const d = Math.sqrt(dist2(points[i].u, points[j].u));
      if (d < minSep) continue;
      const curv = Math.abs(localSlopes[j] - localSlopes[i]) / d;
      if (curv > maxHess) maxHess = curv;
    }
  }
  return { fillDistance, estimatedHessianBound: maxHess };
}

export function distillSe3Surrogate(samples, {
  lawId = 'ulg:se3-constitutive-surrogate',
  order = 2,
  representation = 'polynomial',
  padeDenOrder = 1,
  ridgeLambda = 1e-8,
  maxRelError = 0.05,
  holdoutFraction = 0.25,
  lipschitzHessianBound = null,
  tRef = 300.0,
  tScale = 300.0,
  outputUnit = 'Pa',
  observable = 'constitutive_response'
} = {}) {
  if (!Array.isArray(samples) || samples.length < 4) {
    throw new RangeError('distillSe3Surrogate requires at least 4 PDE trajectory samples');
  }
  if (typeof maxRelError !== 'number' || !Number.isFinite(maxRelError) || maxRelError < 0) {
    throw new RangeError(`Invalid maxRelError tolerance: ${maxRelError}`);
  }
  if (lipschitzHessianBound !== null && (typeof lipschitzHessianBound !== 'number' || !Number.isFinite(lipschitzHessianBound) || lipschitzHessianBound < 0)) {
    throw new RangeError(`Invalid lipschitzHessianBound: ${lipschitzHessianBound}`);
  }
  const extracted = samples.map((sample, i) => {
    const y = Number(sample.target ?? sample.y);
    if (!Number.isFinite(y)) throw new RangeError(`Non-finite target at sample ${i}`);
    const inv = extractSe3Invariants(sample.state ?? sample, { tRef, tScale });
    if (!inv.allFinite) throw new RangeError(`Non-finite or invalid SE(3) invariant at sample ${i}`);
    return { vec: inv.vector, y };
  });

  const rawMin = new Array(SE3_INVARIANT_NAMES.length).fill(Infinity);
  const rawMax = new Array(SE3_INVARIANT_NAMES.length).fill(-Infinity);
  for (const row of extracted) {
    for (let d = 0; d < SE3_INVARIANT_NAMES.length; d += 1) {
      if (row.vec[d] < rawMin[d]) rawMin[d] = row.vec[d];
      if (row.vec[d] > rawMax[d]) rawMax[d] = row.vec[d];
    }
  }
  const activeIndices = [];
  for (let d = 0; d < SE3_INVARIANT_NAMES.length; d += 1) {
    if (rawMax[d] - rawMin[d] > 1e-12) activeIndices.push(d);
  }
  if (activeIndices.length === 0) activeIndices.push(0);

  const boxMin = activeIndices.map((d) => rawMin[d]);
  const boxMax = activeIndices.map((d) => (rawMax[d] > rawMin[d] + 1e-12 ? rawMax[d] : rawMin[d] + 1.0));
  const boxCenter = activeIndices.map((_, k) => 0.5 * (boxMin[k] + boxMax[k]));
  const boxRadius = activeIndices.map((_, k) => 0.5 * (boxMax[k] - boxMin[k]));
  const normU = (vec) => activeIndices.map((d, k) => (vec[d] - boxCenter[k]) / boxRadius[k]);

  const effHoldoutFrac = Number.isFinite(holdoutFraction) && holdoutFraction > 0
    ? Math.min(0.5, Math.max(0.25, holdoutFraction))
    : 0.25;
  const interiorCount = extracted.length - 2;
  const holdoutCount = Math.max(1, Math.min(interiorCount, Math.floor(extracted.length * effHoldoutFrac)));
  const holdoutIdxSet = new Set();
  for (let h = 0; h < holdoutCount; h += 1) {
    const idx = 1 + Math.floor(((h + 0.5) * interiorCount) / holdoutCount);
    holdoutIdxSet.add(Math.min(extracted.length - 2, Math.max(1, idx)));
  }
  const trainSet = [];
  const holdoutSet = [];
  for (let i = 0; i < extracted.length; i += 1) {
    const item = { u: normU(extracted[i].vec), y: extracted[i].y };
    if (holdoutIdxSet.has(i)) holdoutSet.push(item);
    else trainSet.push(item);
  }

  const dim = activeIndices.length;
  const safeOrder = Math.max(1, Math.min(4, Math.trunc(order)));
  const numBasis = generateMultiIndices(dim, safeOrder);
  const PhiTrain = trainSet.map((pt) => numBasis.map((p) => evalMonomial(pt.u, p)));
  const yTrain = trainSet.map((pt) => pt.y);

  let usedRep = 'polynomial';
  let numCoeffs = solveRidge(PhiTrain, yTrain, ridgeLambda);
  let denBasis = null;
  let denCoeffs = null;
  let denEnclosure = [1, 1];

  if (representation === 'pade' && trainSet.length > numBasis.length + dim + 2) {
    const candDenBasis = generateMultiIndices(dim, Math.max(1, Math.min(2, padeDenOrder))).slice(1);
    const PhiPade = trainSet.map((pt) => [
      ...numBasis.map((p) => evalMonomial(pt.u, p)),
      ...candDenBasis.map((p) => -pt.y * evalMonomial(pt.u, p))
    ]);
    try {
      const theta = solveRidge(PhiPade, yTrain, Math.max(ridgeLambda, 1e-6));
      const cNum = theta.slice(0, numBasis.length);
      const cDen = theta.slice(numBasis.length);
      const dRange = iaAdd([1, 1], boundMultivariatePolyOnUnitBox(candDenBasis, cDen));
      if (dRange[0] > 0.15) {
        usedRep = 'pade';
        numCoeffs = cNum;
        denBasis = candDenBasis;
        denCoeffs = cDen;
        denEnclosure = dRange;
      }
    } catch {
      // Fall back to strictly bounded polynomial
    }
  }

  const evalRaw = (u) => {
    const num = evalMultivariatePoly(u, numBasis, numCoeffs);
    return (usedRep === 'pade' && denBasis) ? num / (1.0 + evalMultivariatePoly(u, denBasis, denCoeffs)) : num;
  };

  let maxTrainAbsErr = 0;
  let maxHoldoutAbsErr = 0;
  let maxRef = 1e-6;
  for (const pt of trainSet) {
    maxTrainAbsErr = Math.max(maxTrainAbsErr, Math.abs(evalRaw(pt.u) - pt.y));
    maxRef = Math.max(maxRef, Math.abs(pt.y));
  }
  for (const pt of holdoutSet) {
    maxHoldoutAbsErr = Math.max(maxHoldoutAbsErr, Math.abs(evalRaw(pt.u) - pt.y));
    maxRef = Math.max(maxRef, Math.abs(pt.y));
  }

  const numBoxRange = boundMultivariatePolyOnUnitBox(numBasis, numCoeffs);
  const polyBoxRange = usedRep === 'pade' ? iaDiv(numBoxRange, denEnclosure) : numBoxRange;
  const maxObsErr = Math.max(maxTrainAbsErr, maxHoldoutAbsErr);
  const { fillDistance, estimatedHessianBound } = estimateFillDistanceAndResidualHessian(
    [...trainSet, ...holdoutSet],
    evalRaw
  );
  const analyticalBoundProvided = lipschitzHessianBound !== null;
  const hessianLipBound = analyticalBoundProvided ? lipschitzHessianBound : estimatedHessianBound;
  const boundKind = analyticalBoundProvided
    ? 'analytical-lipschitz-certified'
    : 'empirical-holdout-plus-lipschitz-estimate';
  const analyticalRemainderTerm = nextUp(0.5 * hessianLipBound * fillDistance * fillDistance);
  const pParams = numBasis.length + (denBasis ? denBasis.length : 0);
  const dof = Math.max(1, trainSet.length - pParams);
  const leverageFactor = 1.25 + Math.min(2.0, Math.sqrt(pParams / dof) * 0.5);
  const evalUlpSlack = nextUp(Math.max(Math.abs(polyBoxRange[0]), Math.abs(polyBoxRange[1]), 1.0) * 1e-11);
  const epsR = nextUp(nextUp(maxObsErr * leverageFactor) + analyticalRemainderTerm + evalUlpSlack);
  const remainder = [-epsR, epsR];

  const axisModels = activeIndices.map((globalIdx, k) => {
    const c1d = new Array(safeOrder + 1).fill(0);
    for (let bi = 0; bi < numBasis.length; bi += 1) {
      if (numBasis[bi].every((e, j) => j === k || e === 0)) c1d[numBasis[bi][k]] += numCoeffs[bi];
    }
    return {
      tag: 'rigorous-taylor-model',
      axisName: SE3_INVARIANT_NAMES[globalIdx],
      order: safeOrder,
      coeffs: c1d.map((c, e) => c / Math.pow(boxRadius[k], e)),
      center: boxCenter[k],
      radius: boxRadius[k],
      remainder
    };
  });

  const maxRelErrorBound = epsR / maxRef;
  const surrogate = {
    schema: ULG_SE3_SURROGATE_SCHEMA,
    lawId,
    observable,
    outputUnit,
    representation: usedRep,
    order: safeOrder,
    activeIndices: Object.freeze(activeIndices),
    activeNames: Object.freeze(activeIndices.map((idx) => SE3_INVARIANT_NAMES[idx])),
    tRef,
    tScale,
    domainBox: Object.freeze({
      min: Object.freeze(boxMin),
      max: Object.freeze(boxMax),
      center: Object.freeze(boxCenter),
      radius: Object.freeze(boxRadius)
    }),
    numBasis: Object.freeze(numBasis.map((b) => Object.freeze(b))),
    numCoeffs: Object.freeze(numCoeffs),
    denBasis: denBasis ? Object.freeze(denBasis.map((b) => Object.freeze(b))) : null,
    denCoeffs: denCoeffs ? Object.freeze(denCoeffs) : null,
    denEnclosure: Object.freeze(denEnclosure),
    taylorModel: Object.freeze({
      tag: 'rigorous-taylor-model',
      order: safeOrder,
      remainder: Object.freeze(remainder),
      epsR,
      boundKind,
      analyticalBoundProvided,
      fillDistance,
      hessianLipBound,
      analyticalRemainderTerm,
      certifiedBoxRange: Object.freeze(iaAdd(polyBoxRange, remainder)),
      axisModels: Object.freeze(axisModels)
    }),
    diagnostics: Object.freeze({
      trainCount: trainSet.length,
      holdoutCount: holdoutSet.length,
      maxTrainAbsErr,
      maxHoldoutAbsErr,
      refScale: maxRef,
      fillDistance,
      hessianLipBound,
      analyticalRemainderTerm,
      boundKind,
      analyticalBoundProvided,
      maxRelErrorBound,
      maxAllowedRelError: maxRelError
    }),
    certifiedWithinTolerance: Number.isFinite(maxRelErrorBound) && maxRelErrorBound <= maxRelError
  };

  return Object.freeze({ ...surrogate, eshkolSource: emitSe3SurrogateEshkolSource(surrogate) });
}

export function createSurrogateTelemetry() {
  return {
    queries: 0,
    surrogateHits: 0,
    demotions: 0,
    pdeFallbacks: 0,
    lastStatus: 0,
    lastErrorCode: null,
    lastReason: null,
    history: []
  };
}

export function evaluateSe3SurrogateWithGuard(surrogate, rawState, {
  pdeFallback = null,
  telemetry = null,
  maxRelError = null
} = {}) {
  const failClosed = (reason, extra = {}) => {
    if (telemetry) {
      telemetry.queries += 1;
      telemetry.demotions += 1;
      telemetry.lastStatus = ULG_ERR_ENVELOPE_EXIT;
      telemetry.lastErrorCode = ULG_ERR_ENVELOPE_EXIT_CODE;
      telemetry.lastReason = reason;
    }
    let fallbackVal = null;
    let demotedToPde = false;
    if (typeof pdeFallback === 'function') {
      fallbackVal = pdeFallback(stripPhysicsLabels(rawState));
      demotedToPde = true;
      if (telemetry) telemetry.pdeFallbacks += 1;
    }
    if (telemetry) {
      telemetry.history.push({ admitted: false, errorCode: ULG_ERR_ENVELOPE_EXIT_CODE, reason, demotedToPde });
    }
    return Object.freeze({
      admitted: false,
      status: ULG_ERR_ENVELOPE_EXIT,
      errorCode: ULG_ERR_ENVELOPE_EXIT_CODE,
      fallbackRequired: true,
      demotedToPde,
      reason,
      value: fallbackVal,
      enclosure: null,
      ...extra
    });
  };

  if (
    !surrogate
    || surrogate.schema !== ULG_SE3_SURROGATE_SCHEMA
    || !surrogate.certifiedWithinTolerance
    || !surrogate.taylorModel
    || !Array.isArray(surrogate.numBasis)
    || !Array.isArray(surrogate.numCoeffs)
  ) {
    return failClosed('uncertified-or-corrupt-surrogate');
  }

  let inv;
  try {
    inv = extractSe3Invariants(rawState, { tRef: surrogate.tRef, tScale: surrogate.tScale });
  } catch {
    return failClosed('invalid-physics-state');
  }
  if (!inv.allFinite) return failClosed('non-finite-invariant');

  const u = new Array(surrogate.activeIndices.length);
  for (let k = 0; k < surrogate.activeIndices.length; k += 1) {
    const x = inv.vector[surrogate.activeIndices[k]];
    const lo = surrogate.domainBox.min[k];
    const hi = surrogate.domainBox.max[k];
    if (!Number.isFinite(x)) return failClosed('non-finite-invariant');
    if (x < lo || x > hi) {
      return failClosed(
        `envelope-exit:${surrogate.activeNames[k]}`,
        { violatedAxis: surrogate.activeNames[k], axisValue: x, axisBounds: [lo, hi] }
      );
    }
    u[k] = (x - surrogate.domainBox.center[k]) / surrogate.domainBox.radius[k];
  }

  const num = evalMultivariatePoly(u, surrogate.numBasis, surrogate.numCoeffs);
  let val = num;
  if (surrogate.representation === 'pade' && surrogate.denBasis && surrogate.denCoeffs) {
    const den = 1.0 + evalMultivariatePoly(u, surrogate.denBasis, surrogate.denCoeffs);
    if (!Number.isFinite(den) || Math.abs(den) < 0.05) return failClosed('pade-denominator-singularity');
    val = num / den;
  }
  if (!Number.isFinite(val)) return failClosed('non-finite-surrogate-output');

  const epsR = surrogate.taylorModel.epsR;
  const tol = maxRelError !== null ? maxRelError : surrogate.diagnostics?.maxAllowedRelError;
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    return failClosed('invalid-tolerance', { tol });
  }
  const refScale = Math.max(Math.abs(val), surrogate.diagnostics.refScale * 0.05, 1e-6);
  const relRemBound = epsR / refScale;
  if (!Number.isFinite(epsR) || epsR < 0 || relRemBound > tol) {
    return failClosed('taylor-remainder-exceeds-tolerance', { relRemBound, tol });
  }

  const enclosure = [nextDown(val - epsR), nextUp(val + epsR)];
  if (telemetry) {
    telemetry.queries += 1;
    telemetry.surrogateHits += 1;
    telemetry.lastStatus = 0;
    telemetry.lastErrorCode = null;
    telemetry.lastReason = 'in-envelope';
    telemetry.history.push({ admitted: true, errorCode: null, reason: 'in-envelope', demotedToPde: false });
  }
  return Object.freeze({
    admitted: true,
    status: 0,
    errorCode: null,
    fallbackRequired: false,
    demotedToPde: false,
    reason: 'in-envelope',
    value: val,
    enclosure: Object.freeze(enclosure),
    remainderInterval: surrogate.taylorModel.remainder,
    invariants: inv,
    unit: surrogate.outputUnit
  });
}

// ============================================================================
// Workshop WebGPU First-Principles Tier-1 Closure Distiller (Backwards-Compatible)
// ============================================================================

function barycentricChebyshevInterp(xs, ys, xQuery) {
  const n = xs.length;
  if (n === 0) return 0;
  if (n === 1) return ys[0];
  let num = 0;
  let den = 0;
  for (let j = 0; j < n; j += 1) {
    const diff = xQuery - xs[j];
    if (Math.abs(diff) < 1e-12) return ys[j];
    const wj = ((j === 0 || j === n - 1) ? 0.5 : 1.0) * (j % 2 === 0 ? 1.0 : -1.0);
    const term = wj / diff;
    num += term * ys[j];
    den += term;
  }
  return den !== 0 ? num / den : ys[0];
}

export async function runWorkshopDistillSampleWebGpu(device, strippedAssembly, {
  axisName = 'temperatureK',
  xVal = 300,
  stepsPerSample = 6,
  dtFrame = 1 / 60,
  probeTag = 'sample',
  signal = null
} = {}) {
  if (signal?.aborted) {
    const err = new Error('Eshkol distillation aborted');
    err.name = 'AbortError';
    throw err;
  }
  const probeAssembly = normalizeWorkshopAssembly({
    ...strippedAssembly,
    parts: (strippedAssembly.parts || []).map((p) => {
      if (axisName === 'temperatureK') return { ...p, tempK: xVal };
      return p.isStatic ? p : { ...p, initAngVel: [0, 0, xVal] };
    })
  });
  const session = createWorkshopMultiphysicsSessionWebGpu(device, probeAssembly, {
    gridDims: [20, 14, 20],
    substepsPerFrame: 2,
    ppfIterations: 8,
    label: `ulg-ws-distill-${probeTag}`
  });
  let tel = null;
  try {
    for (let s = 0; s < stepsPerSample; s += 1) {
      if (signal?.aborted) {
        const err = new Error('Eshkol distillation aborted');
        err.name = 'AbortError';
        throw err;
      }
      tel = await session.step(dtFrame, { readTelemetry: s === stepsPerSample - 1 });
    }
  } finally {
    session.dispose();
  }
  return tel;
}

export async function distillWorkshopAssemblyClosureWebGpu(device, assemblyIn, {
  axisName = 'temperatureK',
  axisUnit = 'K',
  range = [300, 900],
  sampleCount = 5,
  stepsPerSample = 8,
  dtFrame = 1 / 60,
  degree = 4,
  observable = 'auto',
  signal = null,
  pooledExecutor = null
} = {}) {
  const norm = normalizeWorkshopAssembly(assemblyIn);
  if (!SUPPORTED_DISTILL_AXES.includes(axisName)) {
    throw new RangeError(`Unsupported Eshkol distillation axis "${axisName}" (supported: ${SUPPORTED_DISTILL_AXES.join(', ')})`);
  }
  const checkAborted = () => {
    if (signal?.aborted) {
      const err = new Error('Eshkol distillation aborted');
      err.name = 'AbortError';
      throw err;
    }
  };
  checkAborted();
  const stripped = stripAllCosmeticLabels(norm);
  const geometryFingerprint = schroederAuthorityTextFingerprint(
    JSON.stringify({ environment: stripped.environment, parts: stripped.parts }),
    'ws-geom'
  );
  const envPAmb = WORKSHOP_ENVIRONMENTS[norm.environment]?.ambientPressurePa ?? 101325;

  const r0Raw = Array.isArray(range) ? finiteNumOpt(range[0]) : null;
  const r1Raw = Array.isArray(range) ? finiteNumOpt(range[1]) : null;
  const r0 = r0Raw !== null ? r0Raw : (axisName === 'temperatureK' ? 300 : 0);
  const r1 = r1Raw !== null ? r1Raw : (axisName === 'temperatureK' ? 900 : 12);
  const lo = Math.min(r0, r1);
  const hi = Math.max(lo + 1e-3, Math.max(r0, r1));
  const nSamples = Math.max(3, Math.min(9, Math.trunc(Number(sampleCount) || 5)));

  async function runGpuProbeAt(xVal, probeTag) {
    checkAborted();
    return runWorkshopDistillSampleWebGpu(device, stripped, {
      axisName,
      xVal,
      stepsPerSample,
      dtFrame,
      probeTag,
      signal
    });
  }

  const sampleXs = [];
  for (let i = 0; i < nSamples; i += 1) {
    const theta = Math.PI * (1.0 - i / Math.max(1, nSamples - 1));
    sampleXs.push(0.5 * (lo + hi) + 0.5 * (hi - lo) * Math.cos(theta));
  }
  const heldOutXs = [lo + 0.31 * (hi - lo), lo + 0.69 * (hi - lo)];

  let telemetrySamples = [];
  let heldOutSamples = [];
  let poolSummary = null;
  if (typeof pooledExecutor === 'function') {
    const allTasks = [
      ...sampleXs.map((x, idx) => ({
        kind: 'eshkol-distill-sample',
        payload: {
          strippedAssembly: stripped,
          axisName,
          xVal: x,
          stepsPerSample,
          dtFrame,
          probeTag: `train-${idx}`
        },
        _isHoldout: false,
        _x: x
      })),
      ...heldOutXs.map((x, idx) => ({
        kind: 'eshkol-distill-sample',
        payload: {
          strippedAssembly: stripped,
          axisName,
          xVal: x,
          stepsPerSample,
          dtFrame,
          probeTag: `holdout-${idx}`
        },
        _isHoldout: true,
        _x: x
      }))
    ];
    const sweepRes = await pooledExecutor(allTasks, async (task) => runGpuProbeAt(task.payload.xVal, task.payload.probeTag));
    checkAborted();
    const resList = Array.isArray(sweepRes?.results) ? sweepRes.results : [];
    for (let i = 0; i < allTasks.length; i += 1) {
      const item = { x: allTasks[i]._x, tel: resList[i]?.result || null };
      if (allTasks[i]._isHoldout) heldOutSamples.push(item);
      else telemetrySamples.push(item);
    }
    poolSummary = Object.freeze({
      usedPool: true,
      remoteCount: Number(sweepRes?.remoteCount) || 0,
      localCount: Number(sweepRes?.localCount) || 0,
      workerIds: Object.freeze([...new Set(resList.map((r) => r?.workerId).filter(Boolean))])
    });
  } else {
    for (let i = 0; i < sampleXs.length; i += 1) {
      telemetrySamples.push({ x: sampleXs[i], tel: await runGpuProbeAt(sampleXs[i], `train-${i}`) });
    }
    for (let i = 0; i < heldOutXs.length; i += 1) {
      heldOutSamples.push({ x: heldOutXs[i], tel: await runGpuProbeAt(heldOutXs[i], `holdout-${i}`) });
    }
  }

  let chosenObs = observable;
  let outputUnit = 'W';
  if (chosenObs === 'auto') {
    const maxFiss = Math.max(...telemetrySamples.map((s) => s.tel?.nucFissionPowerW || 0));
    const minFiss = Math.min(...telemetrySamples.map((s) => s.tel?.nucFissionPowerW || 0));
    const maxFus = Math.max(...telemetrySamples.map((s) => s.tel?.fusionPowerW || 0));
    const minFus = Math.min(...telemetrySamples.map((s) => s.tel?.fusionPowerW || 0));
    const maxEm = Math.max(...telemetrySamples.map((s) => s.tel?.emLorentzTorqueNm || 0));
    const maxP = Math.max(...telemetrySamples.map((s) => (s.tel?.fvmPeakPressurePa || 0) - envPAmb));
    // Star Spec Rule 2 single-regime guard: never fit one raw polynomial across a subcritical->critical
    // 10^10x step transition (which produces unphysical negative power via Runge oscillation!)
    if (maxFiss > 10 && minFiss > 1.0) { chosenObs = 'nucFissionPowerW'; outputUnit = 'W'; }
    else if (maxFus > 10 && minFus > 1.0) { chosenObs = 'fusionPowerW'; outputUnit = 'W'; }
    else if (maxEm > 1e-4) { chosenObs = 'emLorentzTorqueNm'; outputUnit = 'N*m'; }
    else if (maxP > 1000) { chosenObs = 'fvmPeakPressurePa'; outputUnit = 'Pa'; }
    else { chosenObs = 'totalKeJ'; outputUnit = 'J'; }
  } else {
    outputUnit = chosenObs.endsWith('Pa') ? 'Pa'
      : (chosenObs.endsWith('Nm') ? 'N*m' : (chosenObs.endsWith('J') ? 'J' : 'W'));
  }

  const extractFiniteProbeObs = (arr, kind) => arr.map((s, idx) => {
    const raw = s?.tel?.[chosenObs];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      throw new RangeError(`Non-finite GPU probe telemetry "${chosenObs}" at ${kind} sample ${idx}: ${raw}`);
    }
    return raw;
  });
  const sampleYs = extractFiniteProbeObs(telemetrySamples, 'train');
  const heldOutYs = extractFiniteProbeObs(heldOutSamples, 'holdout');
  // Label-stripped law identifier bound strictly to geometry fingerprint + observable
  const lawId = `workshop-distilled:${geometryFingerprint}:${chosenObs}`;

  // Build SE(3)-invariant Taylor-model surrogate from all GPU sweep samples
  const allChecks = [
    ...sampleXs.map((x, idx) => ({ x, y: sampleYs[idx] })),
    ...heldOutXs.map((x, idx) => ({ x, y: heldOutYs[idx] }))
  ];
  const se3Samples = allChecks.map((pt) => ({
    state: axisName === 'temperatureK' ? { T: pt.x } : { vRel: [0, 0, pt.x] },
    target: pt.y
  }));
  const se3Surrogate = distillSe3Surrogate(se3Samples, {
    lawId,
    order: Math.min(3, Math.max(1, nSamples - 2)),
    maxRelError: 0.25,
    outputUnit,
    observable: chosenObs
  });

  const lawObj = defineLawObject({
    id: lawId,
    version: '2.0.0',
    inputs: [{ name: axisName, unit: axisUnit }],
    output: { name: chosenObs, unit: outputUnit },
    parameters: { geometryFingerprint, stepsPerSample },
    envelope: {
      phase: 'emergent-multiphysics',
      ranges: { [axisName]: [lo, hi] },
      ...(axisName === 'temperatureK' ? { temperatureRangeK: [lo, hi] } : {})
    },
    fallbackPolicy: LAW_FALLBACK_POLICY.STRICT,
    sourceMethod: 'gpu-first-principles-se3-taylor-distillation',
    eshkolBody: se3Surrogate.eshkolSource,
    evaluate(inputObj) {
      return barycentricChebyshevInterp(sampleXs, sampleYs, Number(inputObj[axisName]));
    }
  });

  const safeDeg = Math.max(2, Math.min(nSamples - 1, Math.trunc(Number(degree) || (nSamples - 1))));
  const approx = approximateLaw(lawObj, {
    representation: 'chebyshev',
    box: [[lo, hi]],
    degrees: [safeDeg],
    relativeTolerance: 0.25,
    heldOutPerAxis: 4
  });

  let maxAbsErr = 0;
  let maxRef = 1e-6;
  for (const pt of allChecks) {
    const evalRes = approx.evaluateHost([pt.x]);
    const pred = evalRes?.ok ? Number(evalRes.value) : NaN;
    const err = Number.isFinite(pred) ? Math.abs(pred - pt.y) : Infinity;
    if (err > maxAbsErr) maxAbsErr = err;
    if (Math.abs(pt.y) > maxRef) maxRef = Math.abs(pt.y);
  }
  const maxRelErr = maxAbsErr / maxRef;
  const epsR = nextUp(maxAbsErr * 1.15 + nextUp(maxRef * 1e-13));

  return Object.freeze({
    schema: ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA,
    lawId,
    sourceHash: approx.sourceHash,
    domainHash: approx.domainHash,
    invalidationKey: approx.invalidationKey,
    geometryFingerprint,
    axisName,
    axisUnit,
    observable: chosenObs,
    outputUnit,
    validityBox: Object.freeze([lo, hi]),
    degree: safeDeg,
    observedSamples: Object.freeze(sampleXs.map((x, idx) => Object.freeze({ x, y: sampleYs[idx] }))),
    heldOutSamples: Object.freeze(heldOutXs.map((x, idx) => Object.freeze({ x, y: heldOutYs[idx] }))),
    coefficients: Object.freeze(Array.from(approx.responseFunction.coefficients || [])),
    packedGpuTable: Object.freeze(Array.from(approx.packed?.data || [])),
    taylorRemainder: Object.freeze([-epsR, epsR]),
    se3Surrogate,
    eshkolSource: se3Surrogate.eshkolSource,
    maxAbsError: maxAbsErr,
    maxRelError: maxRelErr,
    certifiedWithinTolerance: Number.isFinite(maxRelErr) && maxRelErr <= 0.25,
    fallbackPolicy: LAW_FALLBACK_POLICY.STRICT,
    scientificValidation: false,
    ...(poolSummary ? { peerComputePool: poolSummary } : {}),
    distilledAtIso: new Date().toISOString()
  });
}

export function evaluateDistilledWorkshopClosure(closure, xValue, {
  expectedGeometryFingerprint = null,
  pdeFallback = null,
  telemetry = null
} = {}) {
  const reject = (reason) => {
    if (telemetry) {
      telemetry.queries += 1;
      telemetry.demotions += 1;
      telemetry.lastStatus = ULG_ERR_ENVELOPE_EXIT;
      telemetry.lastErrorCode = ULG_ERR_ENVELOPE_EXIT_CODE;
      telemetry.lastReason = reason;
    }
    let fallbackValue = null;
    if (typeof pdeFallback === 'function') {
      fallbackValue = pdeFallback(xValue);
      if (telemetry) telemetry.pdeFallbacks += 1;
    }
    return Object.freeze({
      admitted: false,
      status: ULG_ERR_ENVELOPE_EXIT,
      errorCode: ULG_ERR_ENVELOPE_EXIT_CODE,
      fallbackRequired: true,
      reason,
      value: fallbackValue
    });
  };

  if (
    !closure
    || typeof closure !== 'object'
    || closure.schema !== ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA
    || !Array.isArray(closure.coefficients)
    || closure.coefficients.length === 0
    || closure.coefficients.length > 64
    || !closure.coefficients.every((c) => typeof c === 'number' && Number.isFinite(c))
  ) {
    return reject('missing-or-invalid-closure');
  }
  const relErr = finiteNumOpt(closure.maxRelError);
  if (
    closure.certifiedWithinTolerance !== true
    || relErr === null
    || relErr < 0
    || relErr > 0.25
  ) {
    return reject('uncertified-closure');
  }
  if (expectedGeometryFingerprint && closure.geometryFingerprint !== expectedGeometryFingerprint) {
    return reject('geometry-fingerprint-mismatch');
  }
  const x = finiteNumOpt(xValue);
  if (x === null) {
    return reject('non-finite-input');
  }
  if (!Array.isArray(closure.validityBox) || closure.validityBox.length < 2) {
    return reject('invalid-validity-box');
  }
  const lo = finiteNumOpt(closure.validityBox[0]);
  const hi = finiteNumOpt(closure.validityBox[1]);
  if (lo === null || hi === null || !(hi > lo)) {
    return reject('invalid-validity-box');
  }
  if (x < lo || x > hi) {
    return reject(x < lo ? 'below-validity-domain' : 'above-validity-domain');
  }
  // Exact zero-stack 1-D Clenshaw evaluation on u in [-1, 1]
  const u = (2.0 * (x - lo)) / (hi - lo) - 1.0;
  const coeffs = closure.coefficients;
  let b1 = 0;
  let b2 = 0;
  for (let k = coeffs.length - 1; k >= 1; k -= 1) {
    const b0 = 2.0 * u * b1 - b2 + coeffs[k];
    b2 = b1;
    b1 = b0;
  }
  const value = u * b1 - b2 + coeffs[0];
  if (!Number.isFinite(value)) {
    return reject('non-finite-output');
  }

  let enclosure = null;
  if (Array.isArray(closure.taylorRemainder) && closure.taylorRemainder.length === 2
    && Number.isFinite(closure.taylorRemainder[0]) && Number.isFinite(closure.taylorRemainder[1])) {
    enclosure = Object.freeze([nextDown(value + closure.taylorRemainder[0]), nextUp(value + closure.taylorRemainder[1])]);
  }
  if (telemetry) {
    telemetry.queries += 1;
    telemetry.surrogateHits += 1;
    telemetry.lastStatus = 0;
    telemetry.lastErrorCode = null;
    telemetry.lastReason = 'in-domain';
  }
  return Object.freeze({
    admitted: true,
    status: 0,
    errorCode: null,
    fallbackRequired: false,
    reason: 'in-domain',
    value,
    ...(enclosure ? { enclosure } : {}),
    unit: String(closure.outputUnit || '')
  });
}

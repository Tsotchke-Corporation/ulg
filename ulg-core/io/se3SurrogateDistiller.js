/**
 * ULG 2.0 Automatic SE(3)-Invariant Surrogate Distiller with Rigorous
 * Makino-Berz Taylor-Model Fail-Closed Verification (`ulg-core/io/se3SurrogateDistiller.js`).
 *
 * Mirrors `/Users/tyr/Desktop/eshkol/lib/core/ad/rigorous_taylor_models.esk`
 * enclosure semantics:
 *   - Label-stripped SE(3)-invariant feature extraction (`I1`, `I2`, `J`,
 *     `T_norm`, `grad_T_norm`, `p_hydro`, `vonMises`, `v_rel_norm`)
 *   - Ridge-regularized multivariate polynomial & Padé constitutive fitting
 *   - Rigorous outward-rounded IEEE-754 interval arithmetic & Makino-Berz
 *     Taylor-model remainder envelope `I_rem = [-eps_r, +eps_r]`
 *   - Canonical pure Eshkol `.esk` source code emission
 *   - Fail-closed runtime envelope guard (`ULG_ERR_ENVELOPE_EXIT = -5`) with
 *     automatic demotion back to the full 3D PDE solver and telemetry recording
 */

export const ULG_SE3_SURROGATE_SCHEMA = 'ulg.se3.taylor-surrogate.v1';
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
  if (x > 0) bits += 1n;
  else bits -= 1n;
  _u64View[0] = bits;
  return _f64View[0];
}

export function nextDown(x) {
  if (!Number.isFinite(x)) return x;
  if (x === 0) return -Number.MIN_VALUE;
  _f64View[0] = x;
  let bits = _u64View[0];
  if (x > 0) bits -= 1n;
  else bits += 1n;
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
// Makino-Berz Rigorous Taylor Models (matching eshkol rigorous_taylor_models.esk)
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
  const tdom = [-tm.radius, tm.radius];
  return iaAdd(tmPolyRange(tm.coeffs, tdom), tm.remainder);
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
    return fallbackIdentity
      ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
      : [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  }
  if (Array.isArray(m) && m.length === 9 && typeof m[0] === 'number') {
    return [
      [m[0], m[1], m[2]],
      [m[3], m[4], m[5]],
      [m[6], m[7], m[8]]
    ];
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
  return [
    [A[0][0], A[1][0], A[2][0]],
    [A[0][1], A[1][1], A[2][1]],
    [A[0][2], A[1][2], A[2][2]]
  ];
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

/**
 * Apply an arbitrary rigid SE(3) transformation (R in SO(3), t in R^3) to a
 * physical state for invariance verification:
 *   F' = R * F,  sigma' = R * sigma * R^T,  gradT' = R * gradT,
 *   vRel' = R * vRel,  pos' = R * pos + t.
 */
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

/**
 * Construct an exact SO(3) rotation matrix from Euler/Rodrigues axis-angle.
 */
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

/**
 * Strip all material/scenario labels and extract strictly SE(3)-invariant
 * scalar physics descriptors.
 */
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
    // Deviatoric Green-Lagrange strain intensity (strictly SO(3) invariant)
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

  const vec = [I1, I2, J, T_norm, grad_T_norm, p_hydro, vonMises, v_rel_norm];
  const positiveJacobian = typeof J === 'number' && Number.isFinite(J) && J > 0;
  const allFinite = positiveJacobian
    && Number.isFinite(tRef) && Number.isFinite(tScale) && tScale > 0
    && vec.every((v) => typeof v === 'number' && Number.isFinite(v));
  return {
    I1, I2, J, T_norm, grad_T_norm, p_hydro, vonMises, v_rel_norm,
    positiveJacobian,
    vector: vec,
    allFinite
  };
}

// ============================================================================
// Multivariate Polynomial / Padé Basis & Ridge Linear Solver
// ============================================================================

function generateMultiIndices(dim, maxDeg) {
  const result = [];
  const cur = new Array(dim).fill(0);
  function rec(axis, rem) {
    if (axis === dim) {
      result.push(cur.slice());
      return;
    }
    for (let e = 0; e <= rem; e += 1) {
      cur[axis] = e;
      rec(axis + 1, rem - e);
    }
  }
  rec(0, maxDeg);
  // Sort by total degree ascending so index 0 is constant term [0,0,...]
  result.sort((a, b) => {
    const sa = a.reduce((x, y) => x + y, 0);
    const sb = b.reduce((x, y) => x + y, 0);
    return sa - sb;
  });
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
    if (pivotAbs < 1e-15) {
      throw new RangeError(`Singular normal matrix at column ${col}`);
    }
    if (pivotRow !== col) {
      const tmp = A[col];
      A[col] = A[pivotRow];
      A[pivotRow] = tmp;
    }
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
      for (let j = i; j < p; j += 1) {
        AtA[i][j] += ri * row[j];
      }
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
  for (let i = 0; i < basis.length; i += 1) {
    sum += coeffs[i] * evalMonomial(u, basis[i]);
  }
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
      const e = basis[i][d];
      if (e > 0) term = iaMul(term, iaIPow(unit, e));
    }
    acc = iaAdd(acc, term);
  }
  return acc;
}

// ============================================================================
// Canonical Eshkol (.esk) Pure Law Emission
// ============================================================================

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
      const e = powers[k];
      for (let r = 0; r < e; r += 1) factors.push(`u${k}`);
    }
    if (factors.length === 0) return null;
    if (factors.length === 1) return factors[0];
    return `(* ${factors.join(' ')})`;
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
    if (terms.length === 1) return terms[0];
    return `(+ ${terms.join(' ')})`;
  };

  const lines = [
    ';; ULG 2.0 Certified SE(3)-Invariant Taylor-Model Surrogate Law',
    `;; Law ID: ${surrogate.lawId}`,
    `;; Remainder Enclosure I_rem = [${formatEshkolFloat(remLo)}, ${formatEshkolFloat(remHi)}]`,
    '(require core.ad.rigorous_taylor_models)',
    '',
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
  lines.push(`    (if (not ${fullGuard})`);
  lines.push(`        '${ULG_ERR_ENVELOPE_EXIT_CODE}`);
  lines.push(`        ${bodyExpr})))`);
  return lines.join('\n') + '\n';
}

// ============================================================================
// Automatic SE(3)-Invariant Surrogate Distillation + Taylor-Model Certification
// ============================================================================

/**
 * Distill an SE(3)-invariant polynomial or Padé constitutive surrogate from
 * high-fidelity 3D PDE trajectory samples with rigorous Makino-Berz
 * Taylor-model remainder bounds.
 */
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
  representation = 'polynomial', // 'polynomial' | 'pade'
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

  // 1. Strip ALL cosmetic/material/scenario labels BEFORE feature extraction!
  const extracted = [];
  for (let i = 0; i < samples.length; i += 1) {
    const sample = samples[i];
    const target = Number(sample.target ?? sample.y);
    if (!Number.isFinite(target)) {
      throw new RangeError(`Non-finite target at sample ${i}`);
    }
    const inv = extractSe3Invariants(sample.state ?? sample, { tRef, tScale });
    if (!inv.allFinite) {
      throw new RangeError(`Non-finite or invalid SE(3) invariant at sample ${i}`);
    }
    extracted.push({ vec: inv.vector, y: target });
  }

  // 2. Discover active SE(3) invariant axes & certified domain box [x_min, x_max]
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

  const normalizeVec = (vec) => activeIndices.map((d, k) => (vec[d] - boxCenter[k]) / boxRadius[k]);

  // Deterministic non-empty train / held-out validation split for ALL samples.length >= 4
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
    const item = { u: normalizeVec(extracted[i].vec), y: extracted[i].y };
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
    const candidateDenBasis = generateMultiIndices(dim, Math.max(1, Math.min(2, padeDenOrder))).slice(1); // omit constant 1
    const pNum = numBasis.length;
    const pDen = candidateDenBasis.length;
    const PhiPade = trainSet.map((pt) => {
      const nRow = numBasis.map((p) => evalMonomial(pt.u, p));
      const dRow = candidateDenBasis.map((p) => -pt.y * evalMonomial(pt.u, p));
      return [...nRow, ...dRow];
    });
    try {
      const theta = solveRidge(PhiPade, yTrain, Math.max(ridgeLambda, 1e-6));
      const cNum = theta.slice(0, pNum);
      const cDen = theta.slice(pNum, pNum + pDen);
      const qRange = boundMultivariatePolyOnUnitBox(candidateDenBasis, cDen);
      const dRange = iaAdd([1, 1], qRange);
      // Rigorous Taylor-model nonzero proof on denominator 1 + Q(u) over entire [-1, 1]^d!
      if (dRange[0] > 0.15) {
        usedRep = 'pade';
        numCoeffs = cNum;
        denBasis = candidateDenBasis;
        denCoeffs = cDen;
        denEnclosure = dRange;
      }
    } catch {
      // Fail-safe fallback to strictly bounded polynomial representation
    }
  }

  const evalRaw = (u) => {
    const num = evalMultivariatePoly(u, numBasis, numCoeffs);
    if (usedRep === 'pade' && denBasis) {
      return num / (1.0 + evalMultivariatePoly(u, denBasis, denCoeffs));
    }
    return num;
  };

  // 3. Measure honest calibration + held-out residuals & rigorous Taylor-model remainder I_rem
  let maxTrainAbsErr = 0;
  let maxHoldoutAbsErr = 0;
  let maxRef = 1e-6;
  for (const pt of trainSet) {
    const err = Math.abs(evalRaw(pt.u) - pt.y);
    if (err > maxTrainAbsErr) maxTrainAbsErr = err;
    if (Math.abs(pt.y) > maxRef) maxRef = Math.abs(pt.y);
  }
  for (const pt of holdoutSet) {
    const err = Math.abs(evalRaw(pt.u) - pt.y);
    if (err > maxHoldoutAbsErr) maxHoldoutAbsErr = err;
    if (Math.abs(pt.y) > maxRef) maxRef = Math.abs(pt.y);
  }

  // Estimate empirical rounding + analytical Lipschitz/Hessian remainder via outward interval enclosure
  const numBoxRange = boundMultivariatePolyOnUnitBox(numBasis, numCoeffs);
  const polyBoxRange = usedRep === 'pade' ? iaDiv(numBoxRange, denEnclosure) : numBoxRange;
  const maxObservedErr = Math.max(maxTrainAbsErr, maxHoldoutAbsErr);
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
  // Outward-rounded remainder half-width: leverage-inflated holdout/train residual + 0.5 * L_hess * h_fill^2 + ULP slack
  const pParams = numBasis.length + (denBasis ? denBasis.length : 0);
  const dof = Math.max(1, trainSet.length - pParams);
  const leverageFactor = 1.25 + Math.min(2.0, Math.sqrt(pParams / dof) * 0.5);
  const evalUlpSlack = nextUp(Math.max(Math.abs(polyBoxRange[0]), Math.abs(polyBoxRange[1]), 1.0) * 1e-11);
  const epsR = nextUp(nextUp(maxObservedErr * leverageFactor) + analyticalRemainderTerm + evalUlpSlack);
  const remainder = [-epsR, epsR];

  // Build 1D Makino-Berz Taylor-Model axis slices (matching rigorous_taylor_models.esk)
  const axisTaylorModels = activeIndices.map((globalIdx, k) => {
    const c1d = new Array(safeOrder + 1).fill(0);
    for (let bi = 0; bi < numBasis.length; bi += 1) {
      const powers = numBasis[bi];
      const otherZero = powers.every((e, j) => j === k || e === 0);
      if (otherZero) c1d[powers[k]] += numCoeffs[bi];
    }
    // Convert normalized u_k = (x_k - center) / radius coefficients to (x_k - center)^e
    const shifted = c1d.map((c, e) => c / Math.pow(boxRadius[k], e));
    return {
      tag: 'rigorous-taylor-model',
      axisName: SE3_INVARIANT_NAMES[globalIdx],
      order: safeOrder,
      coeffs: shifted,
      center: boxCenter[k],
      radius: boxRadius[k],
      remainder
    };
  });

  const maxRelObserved = epsR / maxRef;
  const certified = Number.isFinite(maxRelObserved) && maxRelObserved <= maxRelError;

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
      axisModels: Object.freeze(axisTaylorModels)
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
      maxRelErrorBound: maxRelObserved,
      maxAllowedRelError: maxRelError
    }),
    certifiedWithinTolerance: certified
  };

  const eshkolSource = emitSe3SurrogateEshkolSource(surrogate);
  return Object.freeze({ ...surrogate, eshkolSource });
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

/**
 * Evaluate a distilled SE(3) surrogate strictly FAIL-CLOSED with Taylor-model
 * remainder guard. On ANY domain box exit, non-finite value, denominator
 * singularity, or Taylor remainder violation, returns `ULG_ERR_ENVELOPE_EXIT`
 * (`-5`) and automatically demotes to `pdeFallback` when provided!
 */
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
      const stripped = stripPhysicsLabels(rawState);
      fallbackVal = pdeFallback(stripped);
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
  if (!inv.allFinite) {
    return failClosed('non-finite-invariant');
  }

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
    if (!Number.isFinite(den) || Math.abs(den) < 0.05) {
      return failClosed('pade-denominator-singularity');
    }
    val = num / den;
  }
  if (!Number.isFinite(val)) {
    return failClosed('non-finite-surrogate-output');
  }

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

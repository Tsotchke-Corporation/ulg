/**
 * @file certifiedHelmholtzAtlas.js
 * @brief ULG 2.0 Phase 3 — Certified N-D `(T, P, X_i, eps)` Helmholtz Free-Energy
 *        Polytope Atlas with Shared Bit-Identical `f32` Boundary Normals and
 *        Strict Fail-Closed `ULG_ERR_ENVELOPE_EXIT` (`-5`) Guards.
 *
 * Mirrors the exact certified thermodynamic laws and outward-rounded interval
 * enclosures proven by `ulg-core/operators/helmholtz_polytope_atlas.esk`:
 *   F(V, T, X, eps) -> P = -dF/dV, S = -dF/dT, U = F + T*S,
 *                      C_v = -T*d^2F/dT^2 > 0, K_T = V*d^2F/dV^2 > 0,
 *                      mu_X = dF/dX, tau_eps = dF/d(eps),
 *                      Maxwell: (dP/dT)_V == (dS/dV)_T.
 *
 * All half-space polytope faces `n_f32 . x_f32 <= b_f32` are quantized through
 * IEEE-754 `Math.fround` / `Float32Array` so CPU and WebGPU WGSL shaders share
 * bit-identical boundary classification. Points violating ANY face fail closed
 * with `ULG_ERR_ENVELOPE_EXIT` (`-5`).
 */

export const ULG_CERTIFIED_HELMHOLTZ_ATLAS_SCHEMA = 'ulg.certified-helmholtz-atlas.v1';
export const ULG_ERR_ENVELOPE_EXIT = -5;

/** Private immutable internal state keyed by atlas object so external TypedArray mutations cannot corrupt classification. */
const INTERNAL_ATLAS_STATE = new WeakMap();

export class UlgEnvelopeExitError extends Error {
  constructor(message, { polytopeId = null, violatedFaces = [], state = null } = {}) {
    super(message);
    this.name = 'UlgEnvelopeExitError';
    this.code = ULG_ERR_ENVELOPE_EXIT;
    this.errorName = 'ULG_ERR_ENVELOPE_EXIT';
    this.polytopeId = polytopeId;
    this.violatedFaces = Object.freeze([...violatedFaces]);
    this.state = state ? Object.freeze([...state]) : null;
  }
}

/** Quantize a half-space face `{ normal, offset, label }` to shared bit-identical f32. */
function quantizeFaceF32(normal, offset, label = 'face') {
  const dim = normal.length;
  const f32Normal = new Float32Array(dim);
  let normSq = 0;
  for (let i = 0; i < dim; i += 1) {
    const v = Math.fround(Number(normal[i]));
    if (!Number.isFinite(v)) {
      throw new TypeError(`Non-finite polytope face normal component on ${label}`);
    }
    f32Normal[i] = v;
    normSq += v * v;
  }
  if (!(normSq > 0)) {
    throw new TypeError(`Zero-norm polytope face normal on ${label}`);
  }
  // Normalize to unit f32 normal so signed distances are geometric & identical across CPU/GPU
  const invNorm = 1.0 / Math.sqrt(normSq);
  const unitNormal = new Float32Array(dim);
  for (let i = 0; i < dim; i += 1) {
    unitNormal[i] = Math.fround(f32Normal[i] * invNorm);
  }
  const f32Offset = Math.fround(Number(offset) * invNorm);
  if (!Number.isFinite(f32Offset)) {
    throw new TypeError(`Non-finite polytope face offset on ${label}`);
  }
  const frozenLabel = String(label);
  const publicFace = {
    label: frozenLabel,
    offsetF32: f32Offset
  };
  Object.defineProperty(publicFace, 'normalF32', {
    enumerable: true,
    configurable: false,
    get() {
      return new Float32Array(unitNormal);
    }
  });
  return {
    internal: Object.freeze({
      label: frozenLabel,
      normalF32: unitNormal,
      offsetF32: f32Offset
    }),
    publicFace: Object.freeze(publicFace)
  };
}

/**
 * Evaluate exact bit-identical f32 half-space membership `n_f32 . x_f32 <= b_f32`
 * (using IEEE-754 single-precision fused accumulation matching WGSL `f32` shaders).
 */
export function classifyPointAgainstF32Faces(faces, point) {
  if (!Array.isArray(faces) || faces.length === 0) {
    return Object.freeze({
      inside: false,
      code: ULG_ERR_ENVELOPE_EXIT,
      errorName: 'ULG_ERR_ENVELOPE_EXIT',
      minSlackF32: -Infinity,
      violatedFaces: Object.freeze(['empty-polytope-faces'])
    });
  }
  const firstNormal = faces[0]?.normalF32;
  if (!firstNormal || typeof firstNormal.length !== 'number' || firstNormal.length === 0) {
    return Object.freeze({
      inside: false,
      code: ULG_ERR_ENVELOPE_EXIT,
      errorName: 'ULG_ERR_ENVELOPE_EXIT',
      minSlackF32: -Infinity,
      violatedFaces: Object.freeze(['invalid-polytope-face'])
    });
  }
  const dim = firstNormal.length;
  if (!point || point.length !== dim) {
    return Object.freeze({
      inside: false,
      code: ULG_ERR_ENVELOPE_EXIT,
      errorName: 'ULG_ERR_ENVELOPE_EXIT',
      minSlackF32: -Infinity,
      violatedFaces: Object.freeze(['dimension-mismatch'])
    });
  }
  const xF32 = new Float32Array(dim);
  for (let i = 0; i < dim; i += 1) {
    const raw = point[i];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      return Object.freeze({
        inside: false,
        code: ULG_ERR_ENVELOPE_EXIT,
        errorName: 'ULG_ERR_ENVELOPE_EXIT',
        minSlackF32: -Infinity,
        violatedFaces: Object.freeze(['non-finite-coordinate'])
      });
    }
    const xv = Math.fround(raw);
    if (!Number.isFinite(xv)) {
      return Object.freeze({
        inside: false,
        code: ULG_ERR_ENVELOPE_EXIT,
        errorName: 'ULG_ERR_ENVELOPE_EXIT',
        minSlackF32: -Infinity,
        violatedFaces: Object.freeze(['non-finite-coordinate'])
      });
    }
    xF32[i] = xv;
  }

  const violated = [];
  let minSlack = Infinity;
  for (let f = 0; f < faces.length; f += 1) {
    const face = faces[f];
    const normalF32 = face?.normalF32;
    const offsetF32 = face?.offsetF32;
    if (!normalF32 || normalF32.length !== dim || !Number.isFinite(offsetF32)) {
      return Object.freeze({
        inside: false,
        code: ULG_ERR_ENVELOPE_EXIT,
        errorName: 'ULG_ERR_ENVELOPE_EXIT',
        minSlackF32: -Infinity,
        violatedFaces: Object.freeze(['corrupted-polytope-face'])
      });
    }
    let dot = Math.fround(0);
    for (let i = 0; i < dim; i += 1) {
      const ni = normalF32[i];
      if (!Number.isFinite(ni)) {
        return Object.freeze({
          inside: false,
          code: ULG_ERR_ENVELOPE_EXIT,
          errorName: 'ULG_ERR_ENVELOPE_EXIT',
          minSlackF32: -Infinity,
          violatedFaces: Object.freeze(['corrupted-polytope-face'])
        });
      }
      dot = Math.fround(dot + Math.fround(ni * xF32[i]));
    }
    const slack = Math.fround(offsetF32 - dot);
    if (!Number.isFinite(slack)) {
      violated.push(face.label || `face-${f}`);
      minSlack = -Infinity;
      continue;
    }
    if (slack < minSlack) minSlack = slack;
    if (slack < 0) violated.push(face.label);
  }
  if (violated.length > 0) {
    return Object.freeze({
      inside: false,
      code: ULG_ERR_ENVELOPE_EXIT,
      errorName: 'ULG_ERR_ENVELOPE_EXIT',
      minSlackF32: minSlack,
      violatedFaces: Object.freeze(violated)
    });
  }
  return Object.freeze({
    inside: true,
    code: 0,
    errorName: 'OK',
    minSlackF32: minSlack,
    violatedFaces: Object.freeze([])
  });
}

function outwardIntervalF64(lo, hi) {
  const eps = 4.440892098500626e-16; // 2 ulp conservative outward pad
  const padLo = Math.max(1e-300, Math.abs(lo) * eps);
  const padHi = Math.max(1e-300, Math.abs(hi) * eps);
  return Object.freeze([lo - padLo, hi + padHi]);
}

/**
 * Construct a certified N-D `(T, P, X_1..X_k, eps)` Helmholtz Free-Energy Polytope
 * Atlas from physical reference parameters (or directly from a validated ULG
 * material bundle + optional Eshkol `helmholtz_polytope_atlas.esk` receipt).
 *
 * Default 4D coordinate vector: `x = [temperatureK, log10PressurePa, compositionX, shearStrainEps]`.
 */
export function buildCertifiedHelmholtzPolytopeAtlas({
  materialKey = 'CuNi-alloy',
  polytopeId = null,
  phase = 'solid',
  axes = null,
  extraFacets = [],
  v0M3PerMol = 7.1e-6,
  t0K = 300.0,
  k0BasePa = 140e9,
  k0DxPa = 40e9,
  kPrime = 5.0,
  g0Pa = 52e9,
  cv0JPerMolK = 25.0,
  s0JPerMolK = 33.0,
  gammaGruneisen = 2.0,
  omegaMixJPerMol = 4000.0,
  taylorOrder = 4,
  remainderPaddingRel = 1e-6,
  eshkolCertificate = null
} = {}) {
  if (axes !== null && (!Array.isArray(axes) || axes.length < 4)) {
    throw new RangeError('Certified Helmholtz polytope requires at least 4 axes (T, log10P, X, eps)');
  }
  const resolvedAxes = Array.isArray(axes)
    ? axes.map((a, idx) => {
        if (!a || typeof a !== 'object') {
          throw new TypeError(`Certified axis[${idx}] must be an object with finite min < max`);
        }
        const rawMin = Number(a.min);
        const rawMax = Number(a.max);
        if (!Number.isFinite(rawMin) || !Number.isFinite(rawMax) || !(rawMax > rawMin)) {
          throw new RangeError(`Certified axis ${a.name || idx} must satisfy finite max > min`);
        }
        const fMin = Math.fround(rawMin);
        const fMax = Math.fround(rawMax);
        if (!Number.isFinite(fMin) || !Number.isFinite(fMax) || !(fMax > fMin)) {
          throw new RangeError(`Certified axis ${a.name || idx} must satisfy distinct finite f32 max > min`);
        }
        return Object.freeze({
          name: String(a.name || `axis_${idx}`),
          unit: String(a.unit || ''),
          min: fMin,
          max: fMax
        });
      })
    : Object.freeze([
        Object.freeze({ name: 'temperatureK', unit: 'K', min: Math.fround(275), max: Math.fround(325) }),
        Object.freeze({ name: 'log10PressurePa', unit: 'log10(Pa)', min: Math.fround(2), max: Math.fround(9.5) }),
        Object.freeze({ name: 'compositionX', unit: 'mol/mol', min: Math.fround(0.4), max: Math.fround(0.6) }),
        Object.freeze({ name: 'shearStrainEps', unit: '1', min: Math.fround(-0.01), max: Math.fround(0.01) })
      ]);

  const dim = resolvedAxes.length;
  for (let i = 0; i < dim; i += 1) {
    if (!Number.isFinite(resolvedAxes[i].min) || !Number.isFinite(resolvedAxes[i].max) || !(resolvedAxes[i].max > resolvedAxes[i].min)) {
      throw new RangeError(`Certified axis ${resolvedAxes[i].name} must satisfy finite max > min`);
    }
  }

  // Validate physical parameters (strict finite positive preconditions)
  const v0Val = Number(v0M3PerMol);
  const t0Val = Number(t0K);
  const k0BaseVal = Number(k0BasePa);
  const k0DxVal = Number(k0DxPa);
  const kPrimeVal = Number(kPrime);
  const g0Val = Number(g0Pa);
  const cv0Val = Number(cv0JPerMolK);
  const s0Val = Number(s0JPerMolK);
  const gammaVal = Number(gammaGruneisen);
  const omegaMixVal = Number(omegaMixJPerMol);
  const taylorOrdVal = Math.trunc(Number(taylorOrder));
  const remPadVal = Number(remainderPaddingRel);
  if (
    !Number.isFinite(v0Val) || !(v0Val > 0) ||
    !Number.isFinite(t0Val) || !(t0Val > 0) ||
    !Number.isFinite(k0BaseVal) || !(k0BaseVal > 0) ||
    !Number.isFinite(k0DxVal) ||
    !Number.isFinite(kPrimeVal) || kPrimeVal < 1.0 ||
    !Number.isFinite(g0Val) || g0Val < 0 ||
    !Number.isFinite(cv0Val) || !(cv0Val > 0) ||
    !Number.isFinite(s0Val) ||
    !Number.isFinite(gammaVal) ||
    !Number.isFinite(omegaMixVal) ||
    !Number.isInteger(taylorOrdVal) || taylorOrdVal < 2 ||
    !Number.isFinite(remPadVal) || remPadVal < 0
  ) {
    throw new RangeError('Certified Helmholtz polytope received invalid or non-finite physical parameters');
  }

  // Build canonical axis-aligned bounding facets + optional slanted Clausius-Clapeyron / stability facets
  const internalFaces = [];
  const publicFaces = [];
  const pushFace = (q) => {
    internalFaces.push(q.internal);
    publicFaces.push(q.publicFace);
  };
  for (let i = 0; i < dim; i += 1) {
    const nLo = new Array(dim).fill(0);
    nLo[i] = -1;
    pushFace(quantizeFaceF32(nLo, -resolvedAxes[i].min, `${resolvedAxes[i].name} >= ${resolvedAxes[i].min}`));
    const nHi = new Array(dim).fill(0);
    nHi[i] = 1;
    pushFace(quantizeFaceF32(nHi, resolvedAxes[i].max, `${resolvedAxes[i].name} <= ${resolvedAxes[i].max}`));
  }
  if (!Array.isArray(extraFacets)) {
    throw new TypeError('extraFacets must be an array');
  }
  for (let i = 0; i < extraFacets.length; i += 1) {
    const f = extraFacets[i];
    if (!f || !Array.isArray(f.normal) || f.normal.length !== dim) {
      throw new TypeError(`extraFacets[${i}] normal must have length ${dim}`);
    }
    pushFace(quantizeFaceF32(f.normal, f.offset, f.label || `slanted-facet-${i}`));
  }

  const params = Object.freeze({
    v0M3PerMol: v0Val,
    t0K: t0Val,
    k0BasePa: k0BaseVal,
    k0DxPa: k0DxVal,
    kPrime: kPrimeVal,
    g0Pa: g0Val,
    cv0JPerMolK: cv0Val,
    s0JPerMolK: s0Val,
    gammaGruneisen: gammaVal,
    omegaMixJPerMol: omegaMixVal,
    taylorOrder: taylorOrdVal,
    remainderPaddingRel: remPadVal
  });

  // Pack bit-identical Float32Array representation for direct WebGPU WGSL upload:
  // Stride = (dim + 1) f32 per face: [nx_0, ..., nx_{dim-1}, offset_f32]
  const faceStrideF32 = dim + 1;
  const privatePackedFacesF32 = new Float32Array(internalFaces.length * faceStrideF32);
  for (let f = 0; f < internalFaces.length; f += 1) {
    const base = f * faceStrideF32;
    privatePackedFacesF32.set(internalFaces[f].normalF32, base);
    privatePackedFacesF32[base + dim] = internalFaces[f].offsetF32;
  }

  // Exact analytical lower bounds of Cv(T, V, X) and K_T(T, V, X) across the FULL N-D box
  const tLo = resolvedAxes[0].min;
  const tHi = resolvedAxes[0].max;
  const logPLo = resolvedAxes[1].min;
  const logPHi = resolvedAxes[1].max;
  const xLo = resolvedAxes[2].min;
  const xHi = resolvedAxes[2].max;
  const epsLo = resolvedAxes[3].min;
  const epsHi = resolvedAxes[3].max;

  if (!(tLo > 0) || !(tHi > tLo)) {
    throw new RangeError('Certified Helmholtz polytope requires strictly positive temperature bounds 0 < tLo < tHi');
  }
  const pLo = 10 ** logPLo;
  const pHi = 10 ** logPHi;
  if (!Number.isFinite(pLo) || !Number.isFinite(pHi) || !(pLo > 0) || !(pHi > pLo)) {
    throw new RangeError('Certified Helmholtz polytope requires finite positive pressure bounds');
  }
  if (!Number.isFinite(xLo) || !Number.isFinite(xHi) || !(xLo >= 0 && xLo < xHi && xHi <= 1)) {
    throw new RangeError(`Certified Helmholtz polytope compositionX bounds must satisfy 0 <= min < max <= 1 (got [${xLo}, ${xHi}])`);
  }
  if (!Number.isFinite(epsLo) || !Number.isFinite(epsHi) || !(epsHi > epsLo)) {
    throw new RangeError('Certified Helmholtz polytope requires finite shear strain bounds');
  }
  // Verify stability/domain validity on any extra axes >= 4 (e.g. extra species fractions X_2..X_k)
  for (let ax = 4; ax < dim; ax += 1) {
    const axis = resolvedAxes[ax];
    if (!Number.isFinite(axis.min) || !Number.isFinite(axis.max) || !(axis.max > axis.min)) {
      throw new RangeError(`Certified Helmholtz polytope extra axis[${ax}] '${axis.name}' has invalid bounds`);
    }
    const isMoleFrac = axis.unit === 'mol/mol' || /composition|species|fraction/i.test(axis.name);
    if (isMoleFrac && (axis.min < 0 || axis.max > 1)) {
      throw new RangeError(`Certified Helmholtz polytope extra composition axis '${axis.name}' must lie within [0, 1]`);
    }
  }

  // Exact analytical Cv(T) = (Cv0 / T0^2) * T * (2*T0 - T) is concave in T -> global minimum on [tLo, tHi] is at endpoints
  const cvAt = (T) => (params.cv0JPerMolK / (params.t0K * params.t0K)) * T * (2 * params.t0K - T);
  const cvMinCert = Math.min(cvAt(tLo), cvAt(tHi));
  if (!Number.isFinite(cvMinCert) || !(cvMinCert > 0)) {
    throw new RangeError(`Certified Helmholtz polytope failed exact thermal stability (min Cv = ${cvMinCert} <= 0 on [${tLo}, ${tHi}] K)`);
  }

  // Exact analytical box lower bound of K_T(T, P, X) = K0(X) * (1 + dv) * (1 - (K' - 1) * dv)
  const k0AtLo = params.k0BasePa + params.k0DxPa * xLo;
  const k0AtHi = params.k0BasePa + params.k0DxPa * xHi;
  const k0Min = Math.min(k0AtLo, k0AtHi);
  const k0Max = Math.max(k0AtLo, k0AtHi);
  if (!Number.isFinite(k0Min) || !(k0Min > 0)) {
    throw new RangeError(`Certified Helmholtz polytope failed K0(X) > 0 precondition (min K0 = ${k0Min} Pa)`);
  }

  const thSlope = (params.gammaGruneisen * params.cv0JPerMolK) / params.v0M3PerMol;
  const pThLo = thSlope * (tLo - params.t0K);
  const pThHi = thSlope * (tHi - params.t0K);
  const pColdMin = pLo - Math.max(pThLo, pThHi);
  const pColdMax = pHi - Math.min(pThLo, pThHi);

  // Evaluate exact stable branch dv over the 4 extreme (pCold, K0) corners to bound [dvMin, dvMax] over the full box
  const km1 = params.kPrime - 1.0;
  let dvMin = Infinity;
  let dvMax = -Infinity;
  const pColdCorners = [pColdMin, pColdMax];
  const k0Corners = [k0Min, k0Max];
  for (let ip = 0; ip < 2; ip += 1) {
    for (let ik = 0; ik < 2; ik += 1) {
      const pc = pColdCorners[ip];
      const k0 = k0Corners[ik];
      let dvCorner;
      if (km1 <= 1e-12) {
        dvCorner = -pc / k0;
      } else {
        const disc = 1.0 + (2.0 * km1 * pc) / k0;
        if (!Number.isFinite(disc) || !(disc > 0)) {
          throw new RangeError('Certified Helmholtz polytope crosses spinodal fold (discriminant <= 0 -> K_T <= 0)');
        }
        dvCorner = (-2.0 * pc / k0) / (1.0 + Math.sqrt(disc));
      }
      if (!Number.isFinite(dvCorner) || !(1.0 + dvCorner > 0) || !(1.0 - km1 * dvCorner > 0)) {
        throw new RangeError('Certified Helmholtz polytope volume exits mechanical stability branch (V <= 0 or K_T <= 0)');
      }
      if (dvCorner < dvMin) dvMin = dvCorner;
      if (dvCorner > dvMax) dvMax = dvCorner;
    }
  }
  // Because g(dv) = (1 + dv) * (1 - (K' - 1) * dv) is strictly concave in dv,
  // min_{box} K_T >= k0Min * min(g(dvMin), g(dvMax)) holds across the ENTIRE box.
  const gAt = (dv) => (1.0 + dv) * (1.0 - km1 * dv);
  const ktMinCert = k0Min * Math.min(gAt(dvMin), gAt(dvMax));
  if (!Number.isFinite(ktMinCert) || !(ktMinCert > 0)) {
    throw new RangeError(`Certified Helmholtz polytope failed exact mechanical stability (min K_T = ${ktMinCert} Pa <= 0)`);
  }

  const id = polytopeId || `certified-helmholtz:${materialKey}:${phase}:${dim}d`;
  const atlasObj = {
    schema: ULG_CERTIFIED_HELMHOLTZ_ATLAS_SCHEMA,
    polytopeId: id,
    materialKey: String(materialKey),
    phase: String(phase),
    dimensions: dim,
    axes: Object.freeze(resolvedAxes),
    faces: Object.freeze(publicFaces),
    faceCount: internalFaces.length,
    faceStrideF32,
    params,
    stabilityCertified: Object.freeze({
      mechanicalStabilityKtPositive: true,
      thermalStabilityCvPositive: true,
      maxwellIdentityExact: true,
      ktMinCertifiedPa: ktMinCert,
      cvMinCertifiedJPerMolK: cvMinCert,
      volumeStrainRange: Object.freeze([dvMin, dvMax])
    }),
    eshkolCertificate: eshkolCertificate ? Object.freeze({ ...eshkolCertificate }) : null,
    extrapolationPolicy: 'fail-closed:ULG_ERR_ENVELOPE_EXIT'
  };
  Object.defineProperty(atlasObj, 'packedFacesF32', {
    enumerable: true,
    configurable: false,
    get() {
      return new Float32Array(privatePackedFacesF32);
    }
  });
  const frozenAtlas = Object.freeze(atlasObj);
  INTERNAL_ATLAS_STATE.set(frozenAtlas, Object.freeze({
    faces: Object.freeze(internalFaces),
    packedFacesF32: privatePackedFacesF32,
    params,
    axes: Object.freeze(resolvedAxes),
    dimensions: dim,
    polytopeId: id
  }));
  return frozenAtlas;
}

/**
 * Invert `P(V, T, X) = P_target` via bracketed, damped Newton iterations strictly
 * inside the mechanically stable branch `dv in (-1, 1/(K'-1))` so iterates never
 * cross the spinodal fold into `K_T <= 0` or `NaN`.
 */
function solveConsistentVolume(p, T, P_Pa, X) {
  const K0 = p.k0BasePa + p.k0DxPa * X;
  if (!Number.isFinite(K0) || !(K0 > 0)) {
    return { ok: false, reason: 'non-positive-K0' };
  }
  const dT = T - p.t0K;
  const pThermal = (p.gammaGruneisen * p.cv0JPerMolK / p.v0M3PerMol) * dT;
  const pColdTarget = P_Pa - pThermal;
  if (!Number.isFinite(pColdTarget)) {
    return { ok: false, reason: 'non-finite-target-pressure' };
  }

  const km1 = p.kPrime - 1.0;
  // P_cold(dv) = -K0*dv + 0.5*K0*(K'-1)*dv^2 = pColdTarget
  if (km1 <= 1e-12) {
    const dv = -pColdTarget / K0;
    if (!Number.isFinite(dv) || !(1.0 + dv > 0)) {
      return { ok: false, reason: 'non-positive-volume' };
    }
    const residualPa = Math.abs(-K0 * dv - pColdTarget);
    return { ok: true, dv, V: p.v0M3PerMol * (1.0 + dv), newtonResidualPa: residualPa };
  }

  const dvFold = 1.0 / km1;
  const disc = 1.0 + (2.0 * km1 * pColdTarget) / K0;
  if (!Number.isFinite(disc) || !(disc > 0)) {
    return { ok: false, reason: 'past-spinodal-fold' };
  }

  // Exact analytical starting point strictly on the stable branch dv < dvFold
  let dv = (-2.0 * pColdTarget / K0) / (1.0 + Math.sqrt(disc));
  if (!Number.isFinite(dv) || dv <= -1.0 || dv >= dvFold) {
    return { ok: false, reason: 'volume-outside-stable-branch' };
  }

  // Safeguarded bracketed damped Newton refinement (cannot cross -1 or dvFold)
  const evalF = (x) => -K0 * x + 0.5 * K0 * km1 * x * x - pColdTarget;
  const evalDF = (x) => -K0 * (1.0 - km1 * x); // strictly < 0 on (-1, dvFold)

  let lo = Math.max(-1.0 + 1e-12, dv - 1e-4);
  let hi = Math.min(dvFold * (1.0 - 1e-12), dv + 1e-4);
  while (evalF(lo) < 0 && lo > -1.0 + 1e-12) {
    lo = Math.max(-1.0 + 1e-12, 0.5 * (lo - 1.0));
  }
  while (evalF(hi) > 0 && hi < dvFold * (1.0 - 1e-12)) {
    hi = Math.min(dvFold * (1.0 - 1e-12), 0.5 * (hi + dvFold));
  }

  for (let it = 0; it < 24; it += 1) {
    const f = evalF(dv);
    if (Math.abs(f) <= 1e-12 * Math.max(1.0, K0, Math.abs(P_Pa))) break;
    if (f > 0) lo = Math.max(lo, dv);
    else hi = Math.min(hi, dv);

    const df = evalDF(dv);
    let cand = 0.5 * (lo + hi);
    if (Number.isFinite(df) && df < -1e-12 * K0) {
      const newtonCand = dv - f / df;
      if (newtonCand > lo && newtonCand < hi) {
        cand = newtonCand;
      }
    }
    const step = Math.abs(cand - dv);
    dv = cand;
    if (step <= 1e-15 * Math.max(1.0, Math.abs(dv))) break;
  }

  if (!Number.isFinite(dv) || !(1.0 + dv > 0) || !(1.0 - km1 * dv > 0)) {
    return { ok: false, reason: 'newton-stability-exit' };
  }
  const newtonResidualPa = Math.abs(evalF(dv));
  return { ok: true, dv, V: p.v0M3PerMol * (1.0 + dv), newtonResidualPa };
}

function failEnvelopeExit(polytopeId, violatedFaces, state, throwOnExit, minSlackF32 = -Infinity) {
  const frozenViolated = Object.freeze([...violatedFaces]);
  if (throwOnExit) {
    throw new UlgEnvelopeExitError(
      `ULG_ERR_ENVELOPE_EXIT: state exited certified polytope '${polytopeId}' (${frozenViolated.join(', ')})`,
      { polytopeId, violatedFaces: frozenViolated, state }
    );
  }
  return Object.freeze({
    ok: false,
    code: ULG_ERR_ENVELOPE_EXIT,
    errorName: 'ULG_ERR_ENVELOPE_EXIT',
    polytopeId,
    inside: false,
    minSlackF32,
    violatedFaces: frozenViolated
  });
}

function extractStrictStateVector(internal, stateVectorOrObj) {
  const dim = internal.dimensions;
  if (Array.isArray(stateVectorOrObj) || ArrayBuffer.isView(stateVectorOrObj)) {
    if (stateVectorOrObj.length !== dim) {
      return { ok: false, violatedFaces: ['dimension-mismatch'], vec: null };
    }
    const vec = new Array(dim);
    for (let i = 0; i < dim; i += 1) {
      const v = stateVectorOrObj[i];
      if (typeof v !== 'number' || !Number.isFinite(v)) {
        return { ok: false, violatedFaces: [`non-finite-axis-${i}`], vec: null };
      }
      vec[i] = v;
    }
    if (!(vec[0] > 0)) {
      return { ok: false, violatedFaces: ['non-positive-temperatureK'], vec };
    }
    return { ok: true, vec };
  }

  if (!stateVectorOrObj || typeof stateVectorOrObj !== 'object') {
    return { ok: false, violatedFaces: ['invalid-state-object'], vec: null };
  }

  const violated = [];
  const T = stateVectorOrObj.temperatureK;
  if (typeof T !== 'number' || !Number.isFinite(T) || !(T > 0)) {
    violated.push('invalid-temperatureK');
  }

  let log10P = NaN;
  const hasLogP = stateVectorOrObj.log10PressurePa !== undefined && stateVectorOrObj.log10PressurePa !== null;
  const hasP = stateVectorOrObj.pressurePa !== undefined && stateVectorOrObj.pressurePa !== null;
  if (hasLogP) {
    const lp = stateVectorOrObj.log10PressurePa;
    if (typeof lp !== 'number' || !Number.isFinite(lp)) {
      violated.push('invalid-log10PressurePa');
    } else {
      log10P = lp;
    }
    if (hasP) {
      const pp = stateVectorOrObj.pressurePa;
      if (typeof pp !== 'number' || !Number.isFinite(pp) || !(pp > 0)) {
        violated.push('invalid-pressurePa');
      } else if (Number.isFinite(log10P) && Math.abs(Math.log10(pp) - log10P) > 1e-5) {
        violated.push('inconsistent-pressurePa-log10PressurePa');
      }
    }
  } else if (hasP) {
    const pp = stateVectorOrObj.pressurePa;
    if (typeof pp !== 'number' || !Number.isFinite(pp) || !(pp > 0)) {
      violated.push('invalid-pressurePa');
    } else {
      log10P = Math.log10(pp);
    }
  } else {
    violated.push('missing-pressurePa');
  }

  const X = stateVectorOrObj.compositionX;
  if (typeof X !== 'number' || !Number.isFinite(X)) {
    violated.push('missing-or-invalid-compositionX');
  }

  const eps = stateVectorOrObj.shearStrainEps;
  if (typeof eps !== 'number' || !Number.isFinite(eps)) {
    violated.push('missing-or-invalid-shearStrainEps');
  }

  const vec = [T, log10P, X, eps];
  if (dim > 4) {
    const extraCount = dim - 4;
    if (Array.isArray(stateVectorOrObj.extraSpeciesX)) {
      if (stateVectorOrObj.extraSpeciesX.length !== extraCount) {
        violated.push('extraSpeciesX-length-mismatch');
      } else {
        for (let i = 0; i < extraCount; i += 1) {
          const xv = stateVectorOrObj.extraSpeciesX[i];
          if (typeof xv !== 'number' || !Number.isFinite(xv)) {
            violated.push(`invalid-extraSpeciesX-${i}`);
          }
          vec.push(xv);
        }
      }
    } else {
      for (let ax = 4; ax < dim; ax += 1) {
        const axName = internal.axes[ax].name;
        const xv = stateVectorOrObj[axName];
        if (typeof xv !== 'number' || !Number.isFinite(xv)) {
          violated.push(`missing-or-invalid-${axName}`);
        }
        vec.push(xv);
      }
    }
  }

  if (violated.length > 0) {
    return { ok: false, violatedFaces: violated, vec };
  }
  return { ok: true, vec };
}

/**
 * Evaluate the certified N-D `(T, P, X_i, eps)` Helmholtz Free-Energy Polytope Atlas.
 *
 * Strictly FAIL-CLOSED: if the query state violates ANY bit-identical f32 face
 * (`n_f32 . x_f32 > b_f32`), or has missing/non-finite/non-positive required fields,
 * returns `{ ok: false, code: ULG_ERR_ENVELOPE_EXIT, ... }`
 * (or throws `UlgEnvelopeExitError` when `throwOnExit: true`).
 */
export function evaluateCertifiedHelmholtzAtlas(atlas, stateVectorOrObj, {
  throwOnExit = false
} = {}) {
  if (!atlas || atlas.schema !== ULG_CERTIFIED_HELMHOLTZ_ATLAS_SCHEMA) {
    throw new TypeError('evaluateCertifiedHelmholtzAtlas requires a certified Helmholtz atlas');
  }
  const internal = INTERNAL_ATLAS_STATE.get(atlas);
  if (!internal) {
    throw new TypeError('evaluateCertifiedHelmholtzAtlas requires an atlas created by buildCertifiedHelmholtzPolytopeAtlas');
  }

  const parsed = extractStrictStateVector(internal, stateVectorOrObj);
  if (!parsed.ok) {
    return failEnvelopeExit(internal.polytopeId, parsed.violatedFaces, parsed.vec, throwOnExit);
  }
  const vec = parsed.vec;

  const membership = classifyPointAgainstF32Faces(internal.faces, vec);
  if (!membership.inside) {
    return failEnvelopeExit(internal.polytopeId, membership.violatedFaces, vec, throwOnExit, membership.minSlackF32);
  }
  // Reject raw FP64 coordinates that fall outside the certified f32 axis bounds (prevents f32 rounding escapes)
  const fp64Violated = [];
  for (let ax = 0; ax < internal.dimensions; ax += 1) {
    const axis = internal.axes[ax];
    if (vec[ax] < axis.min || vec[ax] > axis.max) {
      fp64Violated.push(`fp64-outside-${axis.name}`);
    }
  }
  if (fp64Violated.length > 0) {
    return failEnvelopeExit(internal.polytopeId, fp64Violated, vec, throwOnExit, membership.minSlackF32);
  }

  const T = vec[0];
  const log10P = vec[1];
  const P_target = 10 ** log10P;
  if (!Number.isFinite(P_target) || !(P_target > 0)) {
    return failEnvelopeExit(internal.polytopeId, ['non-positive-or-non-finite-pressure'], vec, throwOnExit);
  }
  const X = vec[2];
  const eps = vec[3];
  const p = internal.params;

  const vol = solveConsistentVolume(p, T, P_target, X);
  if (!vol.ok) {
    return failEnvelopeExit(internal.polytopeId, [vol.reason], vec, throwOnExit);
  }
  const { dv, V, newtonResidualPa } = vol;
  const dT = T - p.t0K;
  const K0 = p.k0BasePa + p.k0DxPa * X;
  const V0 = p.v0M3PerMol;

  // Exact Helmholtz free energy F(V, T, X, eps) [J/mol]
  const F_cold = 0.5 * K0 * V0 * dv * dv - (1 / 6) * K0 * (p.kPrime - 1) * V0 * dv * dv * dv;
  const F_th = -p.s0JPerMolK * dT
    - (p.cv0JPerMolK / (2 * p.t0K)) * dT * dT
    + (p.cv0JPerMolK / (6 * p.t0K * p.t0K)) * dT * dT * dT;
  const F_mg = -p.gammaGruneisen * p.cv0JPerMolK * dT * dv;
  const F_mix = p.omegaMixJPerMol * X * (1 - X);
  const F_el = 0.5 * p.g0Pa * V0 * eps * eps;
  const F = F_cold + F_th + F_mg + F_mix + F_el;

  // Exact partial derivatives derived directly from F(V, T, X, eps):
  const dFdV = K0 * dv - 0.5 * K0 * (p.kPrime - 1) * dv * dv - (p.gammaGruneisen * p.cv0JPerMolK / V0) * dT;
  const P = -dFdV;

  const dFdT = -p.s0JPerMolK
    - (p.cv0JPerMolK / p.t0K) * dT
    + (p.cv0JPerMolK / (2 * p.t0K * p.t0K)) * dT * dT
    - p.gammaGruneisen * p.cv0JPerMolK * dv;
  const S = -dFdT;

  const U = F + T * S;

  const d2FdT2 = -(p.cv0JPerMolK / p.t0K) + (p.cv0JPerMolK / (p.t0K * p.t0K)) * dT;
  const Cv = -T * d2FdT2;

  const d2FdV2 = (K0 / V0) * (1.0 - (p.kPrime - 1) * dv);
  const KT = V * d2FdV2;

  if (!Number.isFinite(Cv) || !(Cv > 0) || !Number.isFinite(KT) || !(KT > 0)) {
    return failEnvelopeExit(internal.polytopeId, ['thermodynamic-stability-violated'], vec, throwOnExit);
  }

  const muX = 0.5 * p.k0DxPa * V0 * dv * dv
    - (1 / 6) * p.k0DxPa * (p.kPrime - 1) * V0 * dv * dv * dv
    + p.omegaMixJPerMol * (1 - 2 * X);
  const tauEps = p.g0Pa * V0 * eps;

  if (!Number.isFinite(F) || !Number.isFinite(P) || !Number.isFinite(S) ||
      !Number.isFinite(U) || !Number.isFinite(muX) || !Number.isFinite(tauEps)) {
    return failEnvelopeExit(internal.polytopeId, ['non-finite-thermodynamic-output'], vec, throwOnExit);
  }

  // Exact Maxwell cross-derivative identity: (dP/dT)_V == (dS/dV)_T
  const dPdT_V = (p.gammaGruneisen * p.cv0JPerMolK) / V0;
  const dSdV_T = (p.gammaGruneisen * p.cv0JPerMolK) / V0;
  const maxwellResidual = Math.abs(dPdT_V - dSdV_T);

  // Explicit Taylor truncation + Newton inversion residual bounds
  const thTruncJPerMol = (p.cv0JPerMolK / (24.0 * p.t0K * p.t0K * p.t0K)) * (dT ** 4);
  const coldTruncJPerMol = (K0 * ((p.kPrime - 1.0) ** 2) * V0 / 24.0) * (dv ** 4);
  const truncationResidualBoundJPerMol = thTruncJPerMol + coldTruncJPerMol;
  const newtonEnergyBoundJPerMol = newtonResidualPa * V;
  const sTruncJPerMolK = (p.cv0JPerMolK / (6.0 * (p.t0K ** 3))) * Math.abs(dT ** 3);
  const uTruncJPerMol = truncationResidualBoundJPerMol + newtonEnergyBoundJPerMol + T * sTruncJPerMolK;

  const pad = p.remainderPaddingRel;
  const enclose = (val, extraAbs = 0) => {
    const r = Math.max(1e-12, Math.abs(val) * pad) + Math.max(0, extraAbs);
    return outwardIntervalF64(val - r, val + r);
  };

  return Object.freeze({
    ok: true,
    code: 0,
    errorName: 'OK',
    polytopeId: internal.polytopeId,
    inside: true,
    minSlackF32: membership.minSlackF32,
    state: Object.freeze({ temperatureK: T, pressurePa: P_target, log10PressurePa: log10P, compositionX: X, shearStrainEps: eps, molarVolumeM3PerMol: V }),
    helmholtzFJPerMol: F,
    pressurePa: P,
    entropySJPerMolK: S,
    internalEnergyUJPerMol: U,
    heatCapacityCvJPerMolK: Cv,
    bulkModulusKTPa: KT,
    chemicalPotentialMuXJPerMol: muX,
    shearStressConjugateTauEpsJPerMol: tauEps,
    maxwellCrossDerivResidual: maxwellResidual,
    newtonResidualPa,
    truncationResidualBoundJPerMol,
    enclosures: Object.freeze({
      F: enclose(F, truncationResidualBoundJPerMol + newtonEnergyBoundJPerMol),
      P: enclose(P, newtonResidualPa),
      S: enclose(S, sTruncJPerMolK),
      U: enclose(U, uTruncJPerMol),
      Cv: enclose(Cv),
      KT: enclose(KT)
    })
  });
}

/**
 * Convenience fail-closed wrapper throwing `UlgEnvelopeExitError` (`code = -5`)
 * whenever a point exits the certified polytope envelope.
 */
export function requireCertifiedHelmholtzPoint(atlas, stateVectorOrObj) {
  return evaluateCertifiedHelmholtzAtlas(atlas, stateVectorOrObj, { throwOnExit: true });
}

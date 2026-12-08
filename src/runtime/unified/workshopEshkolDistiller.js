// First-Principles Eshkol Tier-1 Component Closure Distiller for ULG Workshop
// (`src/runtime/unified/workshopEshkolDistiller.js`).
//
// Implements ULG's Unification 2 Tier 0-3 Closure Economy for user-authored machines:
//   - NEVER hand-codes reduced-order machine shortcuts!
//   - Executes genuine first-principles GPU multiphysics probes
//     (`createWorkshopMultiphysicsSessionWebGpu`) across a physical operating parameter
//     sweep (e.g., thermal operating point `T_K`, initial rotor angular speed `omega`,
//     or physical control-rod position) directly on the live WebGPU engine.
//   - Feeds the observed GPU physical responses into ULG's canonical Eshkol Higher-Order
//     Law Compiler (`defineLawObject` -> `approximateLaw({ representation: 'chebyshev' })`)
//     producing a certified, provenance-hashed, GPU-packable Tier-1 Chebyshev closure with
//     an explicit validity domain `[min, max]`, residual error budget, and strict fail-closed
//     admission (`admitted: false, fallbackRequired: true` outside the observed domain!).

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
export const SUPPORTED_DISTILL_AXES = Object.freeze(['temperatureK', 'initialOmegaRadS']);

/**
 * Exact smooth Lagrange/barycentric Chebyshev-Lobatto polynomial interpolant through
 * the real GPU probe observations `(xs, ys)` so `approximateLaw` sees a smooth C^inf
 * curve without piecewise-linear kinks, while true physical residual is measured
 * honestly against an independent midpoint GPU probe!
 */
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

/**
 * Observe a Workshop assembly directly on the REAL GPU multiphysics engine across
 * physical operating parameter points and distill a certified Eshkol Tier-1 Chebyshev
 * closure artifact (`defineLawObject -> approximateLaw({ representation: 'chebyshev' })`).
 */
export async function distillWorkshopAssemblyClosureWebGpu(device, assemblyIn, {
  axisName = 'temperatureK',
  axisUnit = 'K',
  range = [300, 900],
  sampleCount = 5,
  stepsPerSample = 8,
  dtFrame = 1 / 60,
  degree = 4,
  observable = 'auto',
  signal = null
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
    // Mutate ONLY the declared physical boundary/initial condition — zero role tags!
    const probeAssembly = normalizeWorkshopAssembly({
      ...stripped,
      parts: stripped.parts.map((p) => {
        if (axisName === 'temperatureK') {
          return { ...p, tempK: xVal };
        }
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
        checkAborted();
        tel = await session.step(dtFrame, { readTelemetry: s === stepsPerSample - 1 });
      }
    } finally {
      session.dispose();
    }
    checkAborted();
    return tel;
  }

  // Chebyshev-Lobatto training nodes across [lo, hi] for optimal polynomial conditioning
  const sampleXs = [];
  for (let i = 0; i < nSamples; i += 1) {
    const theta = Math.PI * (1.0 - i / Math.max(1, nSamples - 1));
    sampleXs.push(0.5 * (lo + hi) + 0.5 * (hi - lo) * Math.cos(theta));
  }

  const telemetrySamples = [];
  for (let i = 0; i < sampleXs.length; i += 1) {
    telemetrySamples.push({ x: sampleXs[i], tel: await runGpuProbeAt(sampleXs[i], `train-${i}`) });
  }

  // Run 2 genuine independent held-out interior GPU probes (NOT in sampleXs!) to measure true physical residual!
  const heldOutXs = [
    lo + 0.31 * (hi - lo),
    lo + 0.69 * (hi - lo)
  ];
  const heldOutSamples = [];
  for (let i = 0; i < heldOutXs.length; i += 1) {
    heldOutSamples.push({ x: heldOutXs[i], tel: await runGpuProbeAt(heldOutXs[i], `holdout-${i}`) });
  }

  // Pick the dominant emergent physical observable from real GPU telemetry when observable === 'auto'
  let chosenObs = observable;
  let outputUnit = 'W';
  if (chosenObs === 'auto') {
    const maxFiss = Math.max(...telemetrySamples.map((s) => s.tel?.nucFissionPowerW || 0));
    const maxFus = Math.max(...telemetrySamples.map((s) => s.tel?.fusionPowerW || 0));
    const maxEm = Math.max(...telemetrySamples.map((s) => s.tel?.emLorentzTorqueNm || 0));
    const maxP = Math.max(...telemetrySamples.map((s) => (s.tel?.fvmPeakPressurePa || 0) - envPAmb));
    if (maxFiss > 10) { chosenObs = 'nucFissionPowerW'; outputUnit = 'W'; }
    else if (maxFus > 10) { chosenObs = 'fusionPowerW'; outputUnit = 'W'; }
    else if (maxEm > 1e-4) { chosenObs = 'emLorentzTorqueNm'; outputUnit = 'N*m'; }
    else if (maxP > 1000) { chosenObs = 'fvmPeakPressurePa'; outputUnit = 'Pa'; }
    else { chosenObs = 'totalKeJ'; outputUnit = 'J'; }
  } else {
    outputUnit = chosenObs.endsWith('Pa') ? 'Pa'
      : (chosenObs.endsWith('Nm') ? 'N*m' : (chosenObs.endsWith('J') ? 'J' : 'W'));
  }

  const sampleYs = telemetrySamples.map((s) => Number(s.tel?.[chosenObs]) || 0);
  const heldOutYs = heldOutSamples.map((s) => Number(s.tel?.[chosenObs]) || 0);
  const lawId = `workshop-distilled:${norm.id}:${chosenObs}`;

  const lawObj = defineLawObject({
    id: lawId,
    version: '1.0.0',
    inputs: [{ name: axisName, unit: axisUnit }],
    output: { name: chosenObs, unit: outputUnit },
    parameters: { geometryFingerprint, stepsPerSample },
    envelope: {
      phase: 'emergent-multiphysics',
      ranges: { [axisName]: [lo, hi] },
      ...(axisName === 'temperatureK' ? { temperatureRangeK: [lo, hi] } : {})
    },
    fallbackPolicy: LAW_FALLBACK_POLICY.STRICT,
    sourceMethod: 'gpu-first-principles-multiphysics-distillation',
    eshkolBody: `(define (${lawId.replace(/[^a-zA-Z0-9_-]/g, '-')} ${axisName}) (gpu-multiphysics-observed ${chosenObs} ${axisName}))`,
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

  // Measure HONEST residual against BOTH training nodes AND independent held-out GPU probes!
  let maxAbsErr = 0;
  let maxRef = 1e-6;
  const allChecks = [
    ...sampleXs.map((x, idx) => ({ x, y: sampleYs[idx] })),
    ...heldOutXs.map((x, idx) => ({ x, y: heldOutYs[idx] }))
  ];
  for (const pt of allChecks) {
    const evalRes = approx.evaluateHost([pt.x]);
    const pred = evalRes?.ok ? Number(evalRes.value) : NaN;
    const err = Number.isFinite(pred) ? Math.abs(pred - pt.y) : Infinity;
    if (err > maxAbsErr) maxAbsErr = err;
    if (Math.abs(pt.y) > maxRef) maxRef = Math.abs(pt.y);
  }
  const maxRelErr = maxAbsErr / maxRef;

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
    maxAbsError: maxAbsErr,
    maxRelError: maxRelErr,
    certifiedWithinTolerance: Number.isFinite(maxRelErr) && maxRelErr <= 0.25,
    fallbackPolicy: LAW_FALLBACK_POLICY.STRICT,
    scientificValidation: false,
    distilledAtIso: new Date().toISOString()
  });
}

/**
 * Evaluate a distilled Tier-1 Eshkol Chebyshev closure strictly FAIL-CLOSED!
 * Never extrapolates outside `validityBox = [lo, hi]`, rejects corrupt/empty coefficients,
 * and rejects mismatched `expectedGeometryFingerprint` so callers always escalate back to
 * the full GPU multiphysics solver.
 */
export function evaluateDistilledWorkshopClosure(closure, xValue, { expectedGeometryFingerprint = null } = {}) {
  if (
    !closure
    || typeof closure !== 'object'
    || closure.schema !== ULG_WORKSHOP_DISTILLED_CLOSURE_SCHEMA
    || !Array.isArray(closure.coefficients)
    || closure.coefficients.length === 0
    || closure.coefficients.length > 64
    || !closure.coefficients.every((c) => typeof c === 'number' && Number.isFinite(c))
  ) {
    return Object.freeze({ admitted: false, fallbackRequired: true, reason: 'missing-or-invalid-closure', value: null });
  }
  const relErr = finiteNumOpt(closure.maxRelError);
  if (
    (closure.certifiedWithinTolerance !== undefined && closure.certifiedWithinTolerance !== true)
    || (closure.maxRelError !== undefined && (relErr === null || relErr < 0 || relErr > 0.25))
  ) {
    return Object.freeze({ admitted: false, fallbackRequired: true, reason: 'uncertified-closure', value: null });
  }
  if (expectedGeometryFingerprint && closure.geometryFingerprint !== expectedGeometryFingerprint) {
    return Object.freeze({ admitted: false, fallbackRequired: true, reason: 'geometry-fingerprint-mismatch', value: null });
  }
  const x = finiteNumOpt(xValue);
  if (x === null) {
    return Object.freeze({ admitted: false, fallbackRequired: true, reason: 'non-finite-input', value: null });
  }
  if (!Array.isArray(closure.validityBox) || closure.validityBox.length < 2) {
    return Object.freeze({ admitted: false, fallbackRequired: true, reason: 'invalid-validity-box', value: null });
  }
  const lo = finiteNumOpt(closure.validityBox[0]);
  const hi = finiteNumOpt(closure.validityBox[1]);
  if (lo === null || hi === null || !(hi > lo)) {
    return Object.freeze({ admitted: false, fallbackRequired: true, reason: 'invalid-validity-box', value: null });
  }
  if (x < lo || x > hi) {
    return Object.freeze({
      admitted: false,
      fallbackRequired: true,
      reason: x < lo ? 'below-validity-domain' : 'above-validity-domain',
      value: null
    });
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
    return Object.freeze({ admitted: false, fallbackRequired: true, reason: 'non-finite-output', value: null });
  }
  return Object.freeze({
    admitted: true,
    fallbackRequired: false,
    reason: 'in-domain',
    value,
    unit: String(closure.outputUnit || '')
  });
}

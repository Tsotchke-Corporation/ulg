/**
 * @file renderContract.js
 * @brief Strict read-only View Frame Contract for ULG 2.0 (`ulg-view/`).
 *
 * Architectural boundary invariant:
 *   - `ulg-view/` consumes ONLY read-only GPU buffer handle descriptors and/or
 *     detached typed-array snapshots (`positions`, `velocities`, `temperatures`,
 *     `phases`, `opticalDescriptors`).
 *   - `ulg-view/` holds ZERO physics mutation authority: any descriptor carrying
 *     writable handles, physics steppers, or non-frozen mutable state is rejected
 *     fail-closed by `validateViewFrameDescriptor()`.
 *   - `opticalDescriptors` carry physical complex refractive index parameters
 *     `n + i*k` evaluated through Cauchy and/or Drude-Lorentz dispersion models.
 */

export const ULG_VIEW_FRAME_SCHEMA = 'ulg.view-frame-descriptor.v1';

export const ULG_VIEW_PASS_NAMES = Object.freeze([
  'beauty',
  'depth',
  'normal',
  'opticalFlow',
  'volumetricDensity',
  'acousticImpulse',
]);

export const ULG_PHASE_CODES = Object.freeze({
  SOLID: 0,
  LIQUID: 1,
  GAS: 2,
  PLASMA: 3,
  SUPERCONDUCTING: 4,
  CRYSTAL: 5,
});

const FORBIDDEN_MUTATION_KEYS = Object.freeze([
  'step',
  'stepPhysics',
  'advance',
  'mutate',
  'writeBuffer',
  'writeParticle',
  'setParticles',
  'setState',
  'applyForce',
  'physicsWorld',
  'solver',
  'mutator',
  'queue',
  'device',
]);

const HC_EV_NM = 1239.8419843320026;

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v);
}

function clamp(v, lo, hi) {
  if (!Number.isFinite(v)) return lo;
  return v < lo ? lo : (v > hi ? hi : v);
}

/** Private immutable snapshot store keyed by descriptor so external TypedArray mutations cannot corrupt frames. */
const INTERNAL_FRAME_SNAPSHOTS = new WeakMap();

export function getInternalViewSnapshots(descriptor) {
  return INTERNAL_FRAME_SNAPSHOTS.get(descriptor) || descriptor?.snapshots || null;
}

/**
 * Evaluate complex refractive index `n + i*k`, normal Fresnel reflectance R0,
 * and absorption coefficient alpha (m^-1) at `wavelengthNm` using physical
 * Cauchy, Drude-Lorentz, or strictly validated tabulated dispersion.
 */
export function evaluateOpticalRefractiveIndex(opticalDescriptor, wavelengthNm = 550.0) {
  if (!opticalDescriptor || typeof opticalDescriptor !== 'object') {
    throw new TypeError('[ulg-view] opticalDescriptor must be an object');
  }
  if (!isFiniteNumber(wavelengthNm) || wavelengthNm <= 10.0 || wavelengthNm > 1e6) {
    throw new RangeError(`[ulg-view] Invalid wavelengthNm: ${wavelengthNm}`);
  }

  const model = String(opticalDescriptor.model || 'constant').toLowerCase();
  if (!['constant', 'cauchy', 'drude-lorentz', 'tabulated'].includes(model)) {
    throw new TypeError(`[ulg-view] Unsupported optical dispersion model '${model}'`);
  }
  let n = isFiniteNumber(opticalDescriptor.n) ? opticalDescriptor.n : 1.5;
  let k = isFiniteNumber(opticalDescriptor.k) ? opticalDescriptor.k : 0.0;

  if (model === 'cauchy') {
    const lamUm = wavelengthNm * 1e-3;
    const invLam2 = 1.0 / (lamUm * lamUm);
    const invLam4 = invLam2 * invLam2;
    const A = isFiniteNumber(opticalDescriptor.cauchyA) ? opticalDescriptor.cauchyA : n;
    const B = isFiniteNumber(opticalDescriptor.cauchyB) ? opticalDescriptor.cauchyB : 0.0;
    const C = isFiniteNumber(opticalDescriptor.cauchyC) ? opticalDescriptor.cauchyC : 0.0;
    n = Math.max(1e-4, A + B * invLam2 + C * invLam4);
    const kBase = isFiniteNumber(opticalDescriptor.k) ? opticalDescriptor.k : 0.0;
    const kSlope = isFiniteNumber(opticalDescriptor.cauchyKSlope) ? opticalDescriptor.cauchyKSlope : 0.0;
    k = Math.max(0.0, kBase + kSlope * invLam2);
  } else if (model === 'drude-lorentz') {
    const E = HC_EV_NM / wavelengthNm;
    const epsInf = isFiniteNumber(opticalDescriptor.epsInf) ? opticalDescriptor.epsInf : 1.0;
    let epsRe = epsInf;
    let epsIm = 0.0;

    const wp = isFiniteNumber(opticalDescriptor.plasmaEnergyEv) ? opticalDescriptor.plasmaEnergyEv : 0.0;
    const gammaD = Math.max(1e-4, isFiniteNumber(opticalDescriptor.dampingEv) ? opticalDescriptor.dampingEv : 0.05);
    if (wp > 0.0) {
      const denom = E * E + gammaD * gammaD;
      const wp2 = wp * wp;
      epsRe -= wp2 / denom;
      epsIm += (wp2 * gammaD) / (E * denom);
    }

    if (opticalDescriptor.lorentzOscillators != null && !Array.isArray(opticalDescriptor.lorentzOscillators)) {
      throw new TypeError('[ulg-view] lorentzOscillators must be an array');
    }
    const oscs = Array.isArray(opticalDescriptor.lorentzOscillators)
      ? opticalDescriptor.lorentzOscillators
      : [];
    for (let i = 0; i < oscs.length; i += 1) {
      const osc = oscs[i];
      if (!osc || typeof osc !== 'object') {
        throw new TypeError(`[ulg-view] lorentzOscillators[${i}] must be a non-null object`);
      }
      const f = osc.f;
      const w0 = osc.omega0Ev;
      const gam = osc.gammaEv;
      if (!isFiniteNumber(f) || f < 0.0 || !isFiniteNumber(w0) || w0 <= 0.0 || !isFiniteNumber(gam) || gam <= 0.0) {
        throw new RangeError(`[ulg-view] lorentzOscillators[${i}] requires finite f>=0, omega0Ev>0, gammaEv>0`);
      }
      if (f === 0.0) continue;
      const diff = w0 * w0 - E * E;
      const damp = gam * E;
      const denom = diff * diff + damp * damp;
      const num = f * w0 * w0;
      epsRe += (num * diff) / denom;
      epsIm += (num * damp) / denom;
    }

    // Cancellation-free complex square root of epsRe + i*epsIm (n > 0, k >= 0):
    // When epsRe < 0 and |epsIm| << |epsRe|, compute k first and derive n = epsIm / (2*k).
    const epsMag = Math.hypot(epsRe, epsIm);
    if (epsRe >= 0.0) {
      n = Math.sqrt(Math.max(1e-12, 0.5 * (epsMag + epsRe)));
      k = epsIm > 0.0 ? (0.5 * epsIm) / n : 0.0;
    } else {
      k = Math.sqrt(Math.max(1e-12, 0.5 * (epsMag - epsRe)));
      n = epsIm > 0.0 ? Math.max(1e-4, (0.5 * epsIm) / k) : 1e-4;
    }
  } else if (model === 'tabulated') {
    const samples = opticalDescriptor.tabulatedSamples;
    if (!Array.isArray(samples) || samples.length < 2) {
      throw new RangeError('[ulg-view] tabulated optical model requires tabulatedSamples array with >= 2 points');
    }
    for (let i = 0; i < samples.length; i += 1) {
      const s = samples[i];
      if (!s || typeof s !== 'object' ||
          !isFiniteNumber(s.wavelengthNm) || s.wavelengthNm <= 0 ||
          !isFiniteNumber(s.n) || s.n < 1e-4 ||
          !isFiniteNumber(s.k) || s.k < 0) {
        throw new RangeError(`[ulg-view] Invalid tabulatedSamples[${i}] entry`);
      }
      if (i > 0 && !(s.wavelengthNm > samples[i - 1].wavelengthNm)) {
        throw new RangeError('[ulg-view] tabulatedSamples must be strictly increasing in wavelengthNm');
      }
    }
    if (wavelengthNm <= samples[0].wavelengthNm) {
      n = samples[0].n;
      k = samples[0].k;
    } else if (wavelengthNm >= samples[samples.length - 1].wavelengthNm) {
      n = samples[samples.length - 1].n;
      k = samples[samples.length - 1].k;
    } else {
      let lo = 0;
      let hi = samples.length - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (samples[mid].wavelengthNm <= wavelengthNm) lo = mid;
        else hi = mid;
      }
      const s0 = samples[lo];
      const s1 = samples[hi];
      const t = (wavelengthNm - s0.wavelengthNm) / (s1.wavelengthNm - s0.wavelengthNm);
      n = s0.n + t * (s1.n - s0.n);
      k = s0.k + t * (s1.k - s0.k);
    }
  }

  if (!isFiniteNumber(n) || n < 1e-4 || !isFiniteNumber(k) || k < 0.0) {
    throw new RangeError(`[ulg-view] Non-physical complex index evaluated: n=${n}, k=${k}`);
  }

  const numR = (n - 1.0) * (n - 1.0) + k * k;
  const denR = (n + 1.0) * (n + 1.0) + k * k;
  const reflectanceF0 = clamp(numR / Math.max(denR, 1e-12), 0.0, 1.0);
  const wavelengthM = wavelengthNm * 1e-9;
  const absorptionCoeffM1 = (4.0 * Math.PI * k) / wavelengthM;

  return Object.freeze({
    wavelengthNm,
    n,
    k,
    reflectanceF0,
    absorptionCoeffM1,
  });
}

/**
 * Compute RGB spectral reflectance F0 and transmittance tint across 650/550/450 nm.
 */
export function evaluateOpticalRgbBands(opticalDescriptor) {
  const red = evaluateOpticalRefractiveIndex(opticalDescriptor, 650.0);
  const green = evaluateOpticalRefractiveIndex(opticalDescriptor, 550.0);
  const blue = evaluateOpticalRefractiveIndex(opticalDescriptor, 450.0);
  return Object.freeze({
    nRgb: Object.freeze([red.n, green.n, blue.n]),
    kRgb: Object.freeze([red.k, green.k, blue.k]),
    f0Rgb: Object.freeze([red.reflectanceF0, green.reflectanceF0, blue.reflectanceF0]),
    absorptionRgbM1: Object.freeze([
      red.absorptionCoeffM1,
      green.absorptionCoeffM1,
      blue.absorptionCoeffM1,
    ]),
  });
}

/**
 * Standard physical optical descriptors (Cauchy dielectrics & Drude-Lorentz metals/semiconductors).
 */
export function createStandardOpticalDescriptors() {
  return Object.freeze([
    Object.freeze({
      id: 'water-liquid',
      name: 'Liquid Water (H2O)',
      model: 'cauchy',
      n: 1.333,
      k: 1.5e-8,
      cauchyA: 1.324,
      cauchyB: 0.003046,
      cauchyC: 0.0,
      roughness: 0.06,
      metallic: 0.0,
      albedoRgb: Object.freeze([0.16, 0.48, 0.72]),
    }),
    Object.freeze({
      id: 'iron-alpha',
      name: 'BCC Iron (Fe)',
      model: 'drude-lorentz',
      n: 2.87,
      k: 3.36,
      epsInf: 1.0,
      plasmaEnergyEv: 9.2,
      dampingEv: 0.85,
      lorentzOscillators: Object.freeze([
        Object.freeze({ f: 1.4, omega0Ev: 2.5, gammaEv: 1.8 }),
      ]),
      roughness: 0.28,
      metallic: 0.94,
      albedoRgb: Object.freeze([0.58, 0.60, 0.64]),
    }),
    Object.freeze({
      id: 'silicon-crystal',
      name: 'Crystalline Silicon (Si)',
      model: 'drude-lorentz',
      n: 4.08,
      k: 0.028,
      epsInf: 1.0,
      plasmaEnergyEv: 0.0,
      dampingEv: 0.05,
      lorentzOscillators: Object.freeze([
        Object.freeze({ f: 10.6, omega0Ev: 3.7, gammaEv: 0.42 }),
        Object.freeze({ f: 3.2, omega0Ev: 4.3, gammaEv: 0.55 }),
      ]),
      roughness: 0.14,
      metallic: 0.35,
      albedoRgb: Object.freeze([0.34, 0.42, 0.54]),
    }),
    Object.freeze({
      id: 'niobium-sc',
      name: 'Superconducting Niobium (Nb)',
      model: 'drude-lorentz',
      n: 2.32,
      k: 2.94,
      epsInf: 1.0,
      plasmaEnergyEv: 9.8,
      dampingEv: 0.62,
      lorentzOscillators: Object.freeze([
        Object.freeze({ f: 1.1, omega0Ev: 3.1, gammaEv: 1.4 }),
      ]),
      roughness: 0.18,
      metallic: 0.96,
      albedoRgb: Object.freeze([0.62, 0.74, 0.88]),
    }),
    Object.freeze({
      id: 'copper-fcc',
      name: 'FCC Copper (Cu)',
      model: 'drude-lorentz',
      n: 0.85,
      k: 2.62,
      epsInf: 1.0,
      plasmaEnergyEv: 8.8,
      dampingEv: 0.12,
      lorentzOscillators: Object.freeze([
        Object.freeze({ f: 2.2, omega0Ev: 2.15, gammaEv: 0.55 }),
        Object.freeze({ f: 1.8, omega0Ev: 4.6, gammaEv: 1.1 }),
      ]),
      roughness: 0.22,
      metallic: 0.97,
      albedoRgb: Object.freeze([0.92, 0.56, 0.42]),
    }),
    Object.freeze({
      id: 'fusion-plasma-dt',
      name: 'D-T Tokamak Plasma',
      model: 'drude-lorentz',
      n: 1.0002,
      k: 0.002,
      epsInf: 1.0,
      plasmaEnergyEv: 0.02,
      dampingEv: 0.005,
      lorentzOscillators: Object.freeze([]),
      roughness: 0.85,
      metallic: 0.0,
      albedoRgb: Object.freeze([0.78, 0.36, 0.98]),
    }),
  ]);
}

function cloneTypedArrayReadOnly(input, Ctor, label) {
  if (input == null) return null;
  if (input instanceof Ctor) {
    return new Ctor(input);
  }
  if (ArrayBuffer.isView(input) || Array.isArray(input)) {
    return Ctor.from(input);
  }
  throw new TypeError(`[ulg-view] ${label} must be a TypedArray or numeric array`);
}

function freezeOpticalDescriptor(raw, idx) {
  if (!raw || typeof raw !== 'object') {
    throw new TypeError(`[ulg-view] opticalDescriptors[${idx}] must be an object`);
  }
  const model = String(raw.model || 'constant').toLowerCase();
  if (!['constant', 'cauchy', 'drude-lorentz', 'tabulated'].includes(model)) {
    throw new TypeError(`[ulg-view] opticalDescriptors[${idx}] unsupported model '${model}'`);
  }
  if (raw.lorentzOscillators != null && !Array.isArray(raw.lorentzOscillators)) {
    throw new TypeError(`[ulg-view] opticalDescriptors[${idx}].lorentzOscillators must be an array`);
  }
  const oscs = Array.isArray(raw.lorentzOscillators)
    ? Object.freeze(raw.lorentzOscillators.map((o, j) => {
        if (!o || typeof o !== 'object') {
          throw new TypeError(`[ulg-view] opticalDescriptors[${idx}].lorentzOscillators[${j}] must be a non-null object`);
        }
        const f = Number(o.f);
        const omega0Ev = Number(o.omega0Ev);
        const gammaEv = Number(o.gammaEv);
        if (!isFiniteNumber(f) || f < 0 || !isFiniteNumber(omega0Ev) || omega0Ev <= 0 || !isFiniteNumber(gammaEv) || gammaEv <= 0) {
          throw new RangeError(`[ulg-view] opticalDescriptors[${idx}].lorentzOscillators[${j}] has invalid parameters`);
        }
        return Object.freeze({ f, omega0Ev, gammaEv });
      }))
    : Object.freeze([]);
  const tabulatedSamples = Array.isArray(raw.tabulatedSamples)
    ? Object.freeze(raw.tabulatedSamples.map((s, j) => {
        if (!s || typeof s !== 'object') {
          throw new TypeError(`[ulg-view] opticalDescriptors[${idx}].tabulatedSamples[${j}] must be an object`);
        }
        return Object.freeze({
          wavelengthNm: Number(s.wavelengthNm),
          n: Number(s.n),
          k: Number(s.k),
        });
      }))
    : undefined;

  const evaluated = evaluateOpticalRefractiveIndex(raw, 550.0);
  const rgbBands = evaluateOpticalRgbBands(raw);

  let albedo;
  if (raw.albedoRgb != null) {
    if (!Array.isArray(raw.albedoRgb) || raw.albedoRgb.length !== 3 || !raw.albedoRgb.every(isFiniteNumber)) {
      throw new RangeError(`[ulg-view] opticalDescriptors[${idx}].albedoRgb must be 3 finite numbers`);
    }
    albedo = Object.freeze([
      clamp(raw.albedoRgb[0], 0, 1),
      clamp(raw.albedoRgb[1], 0, 1),
      clamp(raw.albedoRgb[2], 0, 1),
    ]);
  } else {
    albedo = Object.freeze([
      clamp(0.2 + 0.8 * rgbBands.f0Rgb[0], 0, 1),
      clamp(0.2 + 0.8 * rgbBands.f0Rgb[1], 0, 1),
      clamp(0.2 + 0.8 * rgbBands.f0Rgb[2], 0, 1),
    ]);
  }

  return Object.freeze({
    id: String(raw.id || `mat-${idx}`),
    name: String(raw.name || raw.id || `Material ${idx}`),
    model,
    n: evaluated.n,
    k: evaluated.k,
    cauchyA: isFiniteNumber(raw.cauchyA) ? raw.cauchyA : undefined,
    cauchyB: isFiniteNumber(raw.cauchyB) ? raw.cauchyB : undefined,
    cauchyC: isFiniteNumber(raw.cauchyC) ? raw.cauchyC : undefined,
    cauchyKSlope: isFiniteNumber(raw.cauchyKSlope) ? raw.cauchyKSlope : undefined,
    epsInf: isFiniteNumber(raw.epsInf) ? raw.epsInf : undefined,
    plasmaEnergyEv: isFiniteNumber(raw.plasmaEnergyEv) ? raw.plasmaEnergyEv : undefined,
    dampingEv: isFiniteNumber(raw.dampingEv) ? raw.dampingEv : undefined,
    lorentzOscillators: oscs,
    ...(tabulatedSamples ? { tabulatedSamples } : {}),
    reflectanceF0: evaluated.reflectanceF0,
    absorptionCoeffM1: evaluated.absorptionCoeffM1,
    rgbBands,
    roughness: clamp(isFiniteNumber(raw.roughness) ? raw.roughness : 0.35, 0.02, 1.0),
    metallic: clamp(isFiniteNumber(raw.metallic) ? raw.metallic : (evaluated.k > 0.5 ? 0.9 : 0.05), 0.0, 1.0),
    albedoRgb: albedo,
  });
}

function freezeCamera(cam = {}) {
  const pos = Array.isArray(cam.position) && cam.position.length === 3 ? cam.position : [0, 0.35, 2.4];
  const target = Array.isArray(cam.target) && cam.target.length === 3 ? cam.target : [0, 0, 0];
  const up = Array.isArray(cam.up) && cam.up.length === 3 ? cam.up : [0, 1, 0];
  return Object.freeze({
    position: Object.freeze([Number(pos[0]), Number(pos[1]), Number(pos[2])]),
    target: Object.freeze([Number(target[0]), Number(target[1]), Number(target[2])]),
    up: Object.freeze([Number(up[0]), Number(up[1]), Number(up[2])]),
    fovYDeg: isFiniteNumber(cam.fovYDeg) ? cam.fovYDeg : 45.0,
    near: isFiniteNumber(cam.near) ? cam.near : 0.02,
    far: isFiniteNumber(cam.far) ? cam.far : 200.0,
  });
}

function freezeGpuHandles(handles) {
  if (!handles) return null;
  if (typeof handles !== 'object') {
    throw new TypeError('[ulg-view] gpuHandles must be an object or null');
  }
  for (const key of FORBIDDEN_MUTATION_KEYS) {
    if (key in handles) {
      throw new TypeError(`[ulg-view] gpuHandles cannot expose mutation authority key '${key}'`);
    }
  }
  const normalized = {
    readOnly: true,
    positionsHandle: handles.positionsHandle ?? null,
    velocitiesHandle: handles.velocitiesHandle ?? null,
    temperaturesHandle: handles.temperaturesHandle ?? null,
    phasesHandle: handles.phasesHandle ?? null,
    opticalTableHandle: handles.opticalTableHandle ?? null,
    strideBytes: Number.isInteger(handles.strideBytes) ? handles.strideBytes : 32,
    byteLength: Number.isInteger(handles.byteLength) ? handles.byteLength : 0,
    backendLabel: String(handles.backendLabel || 'webgpu-readonly-handle'),
  };
  return Object.freeze(normalized);
}

/**
 * Create a strictly read-only, frozen View Frame Descriptor (`ulg.view-frame-descriptor.v1`).
 * Detaches host snapshots by cloning typed arrays by default so renderer code
 * cannot mutate underlying physics buffers.
 */
export function createViewFrameDescriptor(input = {}) {
  if (!input || typeof input !== 'object') {
    throw new TypeError('[ulg-view] createViewFrameDescriptor requires an input object');
  }
  const mutationErrors = [];
  scanForbiddenMutationKeys(input, '', mutationErrors, new Set());
  if (mutationErrors.length > 0) {
    throw new TypeError(`[ulg-view] View frame descriptor cannot accept mutation key: ${mutationErrors.join('; ')}`);
  }

  // Always defensively clone host snapshots regardless of caller flags so neither
  // caller nor view consumer can mutate shared physics arrays.
  const hasHost = input.positions != null;
  let positions = null;
  let velocities = null;
  let temperatures = null;
  let phases = null;
  let radii = null;
  let pressures = null;
  let densities = null;
  let materialIds = null;

  let particleCount = Number.isInteger(input.particleCount) ? input.particleCount : 0;

  if (hasHost) {
    positions = cloneTypedArrayReadOnly(input.positions, Float32Array, 'positions');
    if (positions.length % 3 !== 0) {
      throw new RangeError(`[ulg-view] positions length ${positions.length} must be a multiple of 3`);
    }
    particleCount = positions.length / 3;

    velocities = input.velocities != null
      ? cloneTypedArrayReadOnly(input.velocities, Float32Array, 'velocities')
      : new Float32Array(particleCount * 3);

    temperatures = input.temperatures != null
      ? cloneTypedArrayReadOnly(input.temperatures, Float32Array, 'temperatures')
      : new Float32Array(particleCount).fill(300.0);

    phases = input.phases != null
      ? cloneTypedArrayReadOnly(input.phases, Uint8Array, 'phases')
      : new Uint8Array(particleCount);

    radii = input.radii != null
      ? cloneTypedArrayReadOnly(input.radii, Float32Array, 'radii')
      : new Float32Array(particleCount).fill(0.06);

    pressures = input.pressures != null
      ? cloneTypedArrayReadOnly(input.pressures, Float32Array, 'pressures')
      : new Float32Array(particleCount).fill(101325.0);

    densities = input.densities != null
      ? cloneTypedArrayReadOnly(input.densities, Float32Array, 'densities')
      : new Float32Array(particleCount).fill(1000.0);

    materialIds = input.materialIds != null
      ? cloneTypedArrayReadOnly(input.materialIds, Uint16Array, 'materialIds')
      : new Uint16Array(particleCount);
  }

  const gpuHandles = freezeGpuHandles(input.gpuHandles || null);
  const rawOptical = Array.isArray(input.opticalDescriptors) && input.opticalDescriptors.length > 0
    ? input.opticalDescriptors
    : createStandardOpticalDescriptors();
  const opticalDescriptors = Object.freeze(
    rawOptical.map((desc, idx) => freezeOpticalDescriptor(desc, idx))
  );

  const boundsMin = Array.isArray(input.bounds?.min) && input.bounds.min.length === 3
    ? Object.freeze(input.bounds.min.map(Number))
    : Object.freeze([-1, -1, -1]);
  const boundsMax = Array.isArray(input.bounds?.max) && input.bounds.max.length === 3
    ? Object.freeze(input.bounds.max.map(Number))
    : Object.freeze([1, 1, 1]);

  const privateSnapshots = hasHost
    ? Object.freeze({
        positions,
        velocities,
        temperatures,
        phases,
        radii,
        pressures,
        densities,
        materialIds,
      })
    : null;

  function defineDefensiveSnapshotGetters(target, src) {
    const specs = [
      ['positions', Float32Array],
      ['velocities', Float32Array],
      ['temperatures', Float32Array],
      ['phases', Uint8Array],
      ['radii', Float32Array],
      ['pressures', Float32Array],
      ['densities', Float32Array],
      ['materialIds', Uint16Array],
    ];
    for (const [prop, Ctor] of specs) {
      const arr = src ? src[prop] : null;
      Object.defineProperty(target, prop, {
        enumerable: true,
        configurable: false,
        get() {
          return arr ? new Ctor(arr) : null;
        },
      });
    }
  }

  let publicSnapshots = null;
  if (privateSnapshots) {
    const snapObj = {};
    defineDefensiveSnapshotGetters(snapObj, privateSnapshots);
    publicSnapshots = Object.freeze(snapObj);
  }

  const descriptorObj = {
    schema: ULG_VIEW_FRAME_SCHEMA,
    readOnly: true,
    mutationAuthority: 'none',
    frameIndex: Number.isInteger(input.frameIndex) && input.frameIndex >= 0 ? input.frameIndex : 0,
    timeS: input.timeS !== undefined ? Number(input.timeS) : 0.0,
    dtS: input.dtS !== undefined ? Number(input.dtS) : (1.0 / 60.0),
    ambientPressurePa: input.ambientPressurePa !== undefined ? Number(input.ambientPressurePa) : 101325.0,
    soundSpeedMS: input.soundSpeedMS !== undefined ? Number(input.soundSpeedMS) : 1480.0,
    particleCount,
    camera: freezeCamera(input.camera),
    bounds: Object.freeze({ min: boundsMin, max: boundsMax }),
    gpuHandles,
    snapshots: publicSnapshots,
    opticalDescriptors,
    metadata: Object.freeze({
      sourceApp: String(input.metadata?.sourceApp || 'ulg-core'),
      engine: String(input.metadata?.engine || 'decoupled'),
      coordinateUnits: String(input.metadata?.coordinateUnits || 'm'),
    }),
  };
  defineDefensiveSnapshotGetters(descriptorObj, privateSnapshots);

  const descriptor = Object.freeze(descriptorObj);
  if (privateSnapshots) {
    INTERNAL_FRAME_SNAPSHOTS.set(descriptor, privateSnapshots);
  }

  const check = validateViewFrameDescriptor(descriptor);
  if (!check.valid) {
    throw new RangeError(`[ulg-view] Invalid ViewFrameDescriptor: ${check.errors.join('; ')}`);
  }
  return descriptor;
}

function scanForbiddenMutationKeys(obj, prefix, errors, seen = new Set()) {
  if (!obj || typeof obj !== 'object') return;
  if (ArrayBuffer.isView(obj) || obj instanceof ArrayBuffer) return;
  if (seen.has(obj)) return;
  seen.add(obj);
  for (const key of FORBIDDEN_MUTATION_KEYS) {
    if (key in obj) {
      errors.push(`Forbidden physics mutation key '${prefix}${key}' present on view descriptor`);
    }
  }
  if (Array.isArray(obj)) {
    for (let i = 0; i < obj.length; i += 1) {
      scanForbiddenMutationKeys(obj[i], `${prefix}[${i}].`, errors, seen);
    }
  } else {
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i += 1) {
      const k = keys[i];
      if (FORBIDDEN_MUTATION_KEYS.includes(k)) continue;
      const val = obj[k];
      if (val && typeof val === 'object' && !ArrayBuffer.isView(val)) {
        scanForbiddenMutationKeys(val, `${prefix}${k}.`, errors, seen);
      }
    }
  }
}

function checkAllFinite(arr, label, errors) {
  for (let i = 0; i < arr.length; i += 1) {
    if (!Number.isFinite(arr[i])) {
      errors.push(`${label}[${i}] is non-finite (${arr[i]})`);
      return;
    }
  }
}

function checkAllPositiveFinite(arr, label, errors) {
  for (let i = 0; i < arr.length; i += 1) {
    if (!Number.isFinite(arr[i]) || !(arr[i] > 0)) {
      errors.push(`${label}[${i}] must be finite > 0 (got ${arr[i]})`);
      return;
    }
  }
}

/**
 * Strictly validate a View Frame Descriptor.
 * Rejects malformed, non-frozen/mutable, non-finite, or mutation-bearing descriptors.
 */
export function validateViewFrameDescriptor(descriptor, { throwOnError = false } = {}) {
  const errors = [];

  if (!descriptor || typeof descriptor !== 'object') {
    errors.push('Descriptor must be a non-null object');
  } else {
    if (!Object.isFrozen(descriptor)) {
      errors.push('Descriptor must be frozen (read-only immutability violation)');
    }
    if (descriptor.schema !== ULG_VIEW_FRAME_SCHEMA) {
      errors.push(`Expected schema '${ULG_VIEW_FRAME_SCHEMA}', got '${descriptor.schema}'`);
    }
    if (descriptor.readOnly !== true) {
      errors.push('Descriptor must declare readOnly === true');
    }
    if (descriptor.mutationAuthority !== 'none') {
      errors.push(`Descriptor mutationAuthority must be 'none', got '${descriptor.mutationAuthority}'`);
    }

    scanForbiddenMutationKeys(descriptor, '', errors, new Set());

    if (!Number.isInteger(descriptor.particleCount) || descriptor.particleCount < 0) {
      errors.push(`Invalid particleCount: ${descriptor.particleCount}`);
    }
    if (!isFiniteNumber(descriptor.timeS)) {
      errors.push(`Non-finite timeS: ${descriptor.timeS}`);
    }
    if (!isFiniteNumber(descriptor.dtS) || descriptor.dtS <= 0) {
      errors.push(`dtS must be finite and > 0, got ${descriptor.dtS}`);
    }
    if (descriptor.ambientPressurePa !== undefined && (!isFiniteNumber(descriptor.ambientPressurePa) || descriptor.ambientPressurePa < 0)) {
      errors.push(`ambientPressurePa must be finite >= 0, got ${descriptor.ambientPressurePa}`);
    }
    if (descriptor.soundSpeedMS !== undefined && (!isFiniteNumber(descriptor.soundSpeedMS) || descriptor.soundSpeedMS <= 0)) {
      errors.push(`soundSpeedMS must be finite > 0, got ${descriptor.soundSpeedMS}`);
    }

    const hasGpuHandlesObj = descriptor.gpuHandles !== null && typeof descriptor.gpuHandles === 'object';
    const hasNonNullGpuHandles = hasGpuHandlesObj && (
      descriptor.gpuHandles.positionsHandle != null
      || descriptor.gpuHandles.velocitiesHandle != null
      || descriptor.gpuHandles.temperaturesHandle != null
      || descriptor.gpuHandles.phasesHandle != null
      || descriptor.gpuHandles.opticalTableHandle != null
    );
    const hasHostSnapshots = descriptor.snapshots !== null && typeof descriptor.snapshots === 'object';
    if (!hasNonNullGpuHandles && !hasHostSnapshots) {
      errors.push('Descriptor must provide non-null read-only gpuHandles and/or host snapshots');
    }

    if (hasGpuHandlesObj) {
      if (!Object.isFrozen(descriptor.gpuHandles)) {
        errors.push('gpuHandles must be frozen');
      }
      if (descriptor.gpuHandles.readOnly !== true) {
        errors.push('gpuHandles.readOnly must be true');
      }
      if (!hasHostSnapshots && descriptor.gpuHandles.positionsHandle == null) {
        errors.push('gpuHandles.positionsHandle must be non-null when host snapshots are absent');
      }
    }

    if (hasHostSnapshots) {
      if (!Object.isFrozen(descriptor.snapshots)) {
        errors.push('snapshots container must be frozen');
      }
      const snapSrc = INTERNAL_FRAME_SNAPSHOTS.get(descriptor) || descriptor.snapshots;
      const n = descriptor.particleCount;
      const pos = snapSrc.positions;
      const vel = snapSrc.velocities;
      const temp = snapSrc.temperatures;
      const ph = snapSrc.phases;
      if (!(pos instanceof Float32Array) || pos.length !== n * 3) {
        errors.push(`snapshots.positions must be Float32Array(${n * 3})`);
      } else {
        checkAllFinite(pos, 'snapshots.positions', errors);
      }
      if (!(vel instanceof Float32Array) || vel.length !== n * 3) {
        errors.push(`snapshots.velocities must be Float32Array(${n * 3})`);
      } else {
        checkAllFinite(vel, 'snapshots.velocities', errors);
      }
      if (!(temp instanceof Float32Array) || temp.length !== n) {
        errors.push(`snapshots.temperatures must be Float32Array(${n})`);
      } else {
        checkAllFinite(temp, 'snapshots.temperatures', errors);
        for (let i = 0; i < temp.length; i += 1) {
          if (temp[i] < 0) {
            errors.push(`snapshots.temperatures[${i}] must be >= 0 K (got ${temp[i]})`);
            break;
          }
        }
      }
      if (!(ph instanceof Uint8Array || ph instanceof Int32Array || ph instanceof Float32Array) || ph.length !== n) {
        errors.push(`snapshots.phases must be TypedArray(${n})`);
      } else {
        checkAllFinite(ph, 'snapshots.phases', errors);
      }
      if (snapSrc.radii != null) {
        if (!(snapSrc.radii instanceof Float32Array) || snapSrc.radii.length !== n) {
          errors.push(`snapshots.radii must be Float32Array(${n})`);
        } else {
          checkAllPositiveFinite(snapSrc.radii, 'snapshots.radii', errors);
        }
      }
      if (snapSrc.pressures != null) {
        if (!(snapSrc.pressures instanceof Float32Array) || snapSrc.pressures.length !== n) {
          errors.push(`snapshots.pressures must be Float32Array(${n})`);
        } else {
          checkAllFinite(snapSrc.pressures, 'snapshots.pressures', errors);
        }
      }
      if (snapSrc.densities != null) {
        if (!(snapSrc.densities instanceof Float32Array) || snapSrc.densities.length !== n) {
          errors.push(`snapshots.densities must be Float32Array(${n})`);
        } else {
          checkAllPositiveFinite(snapSrc.densities, 'snapshots.densities', errors);
        }
      }
      if (snapSrc.materialIds != null) {
        if (!(snapSrc.materialIds instanceof Uint16Array || snapSrc.materialIds instanceof Uint32Array || snapSrc.materialIds instanceof Int32Array)
            || snapSrc.materialIds.length !== n) {
          errors.push(`snapshots.materialIds must be integer TypedArray(${n})`);
        } else {
          for (let i = 0; i < snapSrc.materialIds.length; i += 1) {
            if (!Number.isInteger(snapSrc.materialIds[i]) || snapSrc.materialIds[i] < 0) {
              errors.push(`snapshots.materialIds[${i}] must be a non-negative integer`);
              break;
            }
          }
        }
      }
    }

    if (!descriptor.camera || !Object.isFrozen(descriptor.camera)) {
      errors.push('camera must be a frozen object');
    } else {
      const { position, target, up, fovYDeg, near, far } = descriptor.camera;
      if (!Array.isArray(position) || !Object.isFrozen(position) || position.length !== 3 || !position.every(isFiniteNumber)) {
        errors.push('camera.position must be a frozen array of 3 finite numbers');
      }
      if (!Array.isArray(target) || !Object.isFrozen(target) || target.length !== 3 || !target.every(isFiniteNumber)) {
        errors.push('camera.target must be a frozen array of 3 finite numbers');
      }
      if (!Array.isArray(up) || !Object.isFrozen(up) || up.length !== 3 || !up.every(isFiniteNumber)) {
        errors.push('camera.up must be a frozen array of 3 finite numbers');
      }
      if (!isFiniteNumber(fovYDeg) || fovYDeg <= 1 || fovYDeg >= 179) {
        errors.push(`camera.fovYDeg out of range: ${fovYDeg}`);
      }
      if (!isFiniteNumber(near) || !isFiniteNumber(far) || near <= 0 || far <= near) {
        errors.push(`camera near/far invalid: near=${near}, far=${far}`);
      }
    }

    if (descriptor.bounds !== undefined) {
      if (!descriptor.bounds || typeof descriptor.bounds !== 'object' || !Object.isFrozen(descriptor.bounds)) {
        errors.push('bounds must be a frozen object');
      } else {
        const { min, max } = descriptor.bounds;
        if (!Array.isArray(min) || !Object.isFrozen(min) || min.length !== 3 || !min.every(isFiniteNumber)) {
          errors.push('bounds.min must be a frozen array of 3 finite numbers');
        }
        if (!Array.isArray(max) || !Object.isFrozen(max) || max.length !== 3 || !max.every(isFiniteNumber)) {
          errors.push('bounds.max must be a frozen array of 3 finite numbers');
        }
        if (Array.isArray(min) && Array.isArray(max) && min.length === 3 && max.length === 3) {
          for (let i = 0; i < 3; i += 1) {
            if (!(max[i] >= min[i])) {
              errors.push(`bounds.max[${i}] must be >= bounds.min[${i}]`);
              break;
            }
          }
        }
      }
    }

    if (descriptor.metadata !== undefined && (!descriptor.metadata || !Object.isFrozen(descriptor.metadata))) {
      errors.push('metadata must be a frozen object');
    }

    if (!Array.isArray(descriptor.opticalDescriptors) || !Object.isFrozen(descriptor.opticalDescriptors)) {
      errors.push('opticalDescriptors must be a frozen array');
    } else if (descriptor.opticalDescriptors.length === 0) {
      errors.push('opticalDescriptors must contain at least one entry');
    } else {
      for (let i = 0; i < descriptor.opticalDescriptors.length; i += 1) {
        const od = descriptor.opticalDescriptors[i];
        if (!od || typeof od !== 'object' || !Object.isFrozen(od)) {
          errors.push(`opticalDescriptors[${i}] must be a frozen object`);
          continue;
        }
        if (!isFiniteNumber(od.n) || od.n <= 1e-4) {
          errors.push(`opticalDescriptors[${i}].n must be finite > 1e-4 (got ${od.n})`);
        }
        if (!isFiniteNumber(od.k) || od.k < 0) {
          errors.push(`opticalDescriptors[${i}].k must be finite >= 0 (got ${od.k})`);
        }
        if (od.albedoRgb !== undefined && (!Array.isArray(od.albedoRgb) || !Object.isFrozen(od.albedoRgb) || od.albedoRgb.length !== 3 || !od.albedoRgb.every(isFiniteNumber))) {
          errors.push(`opticalDescriptors[${i}].albedoRgb must be a frozen 3-number array`);
        }
        if (od.lorentzOscillators !== undefined) {
          if (!Array.isArray(od.lorentzOscillators) || !Object.isFrozen(od.lorentzOscillators)) {
            errors.push(`opticalDescriptors[${i}].lorentzOscillators must be a frozen array`);
          } else {
            for (let j = 0; j < od.lorentzOscillators.length; j += 1) {
              const osc = od.lorentzOscillators[j];
              if (!osc || typeof osc !== 'object' || !Object.isFrozen(osc)) {
                errors.push(`opticalDescriptors[${i}].lorentzOscillators[${j}] must be a frozen object`);
              }
            }
          }
        }
        if (od.rgbBands !== undefined && (!od.rgbBands || !Object.isFrozen(od.rgbBands))) {
          errors.push(`opticalDescriptors[${i}].rgbBands must be a frozen object`);
        }
      }
    }
  }

  const valid = errors.length === 0;
  const result = Object.freeze({
    valid,
    ok: valid,
    errors: Object.freeze(errors),
    particleCount: descriptor?.particleCount ?? 0,
    hasGpuHandles: Boolean(descriptor?.gpuHandles),
    hasHostSnapshots: Boolean(descriptor?.snapshots),
    opticalDescriptorCount: Array.isArray(descriptor?.opticalDescriptors)
      ? descriptor.opticalDescriptors.length
      : 0,
  });

  if (throwOnError && !valid) {
    throw new Error(`[ulg-view] ViewFrameDescriptor validation failed: ${errors.join('; ')}`);
  }
  return result;
}

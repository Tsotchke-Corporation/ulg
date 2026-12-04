// Optical closure: first-principles intrinsic (reflective/transmissive) material colour.
//
// This is the counterpart to the radiation closure (which gives incandescent EMISSION colour).
// Here the colour a material shows under illumination is derived from physics, not tuned:
//  - metals: complex reflectance from a Drude free-electron dielectric function plus
//    scalar-relativistic Kohn-Sham interband oscillators for occupied localized d/f shells.
//  - transparent media (water/ice): transmitted colour from Beer–Lambert absorption, whose
//    rise toward the red comes from O–H vibrational overtone bands -> water looks blue.
//  - gases (air): Rayleigh scattering (∝ 1/λ^4) -> a faint blue, essentially transparent.
//
// Colour is integrated over the visible spectrum against the CIE 1931 colour-matching functions
// (Wyman 2013 fit) under an equal-energy illuminant -> sRGB. These are first-principles model
// derivations (closureBacked: true) but not validated against measured optical constants
// (opticalValidation stays false).

import { createMaterialClosureArtifact } from '../../../ulg-gpu-abi/src/index.js';
import { _uhf } from '../electronicStructure/molecularHartreeFock.js';
import { solveAtom } from '../electronicStructure/radialKohnSham.js';
import { electronConfiguration, zForSymbol } from '../electronicStructure/periodicTable.js';
import {
  CONDUCTOR_OPTICAL_CONSTANTS_BANK,
  absorptionCoefficientFromExtinctionPerM,
  conductorOpticalConstantsRecord,
  interpolateConductorOpticalConstants,
  normalIncidenceReflectanceFromComplexIndex
} from './conductorOpticalConstants.js';

const C = 2.99792458e8;
const BOHR_M = 5.29177210903e-11;
const HARTREE_EV = 27.211386245988;
const HBAR_EV_S = 6.582119569e-16;
const INTERBAND_STRENGTH_SCALE = 0.36;
const INTERBAND_MIN_DAMPING_EV = 0.22;
const INTERBAND_DAMPING_FRACTION = 0.22;
const INTERBAND_ELECTRON_GAS_BROADENING_SCALE = 0.04;
const INTERBAND_MAX_RAW_EV = 12;
const INTERBAND_MAX_OSCILLATORS = 6;
const OPTICAL_RENDER_SAMPLE_WAVELENGTHS_NM = Object.freeze([380, 430, 480, 530, 580, 630, 680, 730, 780]);
const opticalRenderParamCache = new Map();
const uhfEnergy = (atoms, multiplicity) => _uhf(atoms, { multiplicity }).totalEnergyHa;
const interbandTransitionCache = new Map();
const WATER_VAPOR_GAS_CONSTANT_J_PER_KG_K = 461.522;
const WATER_TRIPLE_POINT_K = 273.16;
const WATER_TRIPLE_POINT_PRESSURE_PA = 611.657;
const WATER_VAPORIZATION_LATENT_HEAT_J_PER_KG = 2.5e6;
const LIQUID_WATER_DENSITY_KG_PER_M3 = 997;
const STANDARD_AIR_DENSITY_KG_PER_M3 = 1.225;
const STANDARD_AIR_RAYLEIGH_SCATTERING_550NM_PER_M = 1.1e-5;
const AIR_REFRACTIVE_INDEX_VISIBLE = 1.000293;
// Hale & Querry, Applied Optics 12 (1973): visible liquid-water optical
// constants. The 550 nm real index is rounded to the closure's existing 1.333.
const WATER_LIQUID_REFRACTIVE_INDEX_VISIBLE = 1.333;
export const SPHERE_OPTICS_REFERENCE_WAVELENGTH_M = 550e-9;
export const SPHERE_OPTICAL_EFFICIENCY_MODEL =
  'rayleigh-lorenz-mie-geometric-optics-diffraction-sphere-v1';
export const WATER_DROPLET_OPTICAL_MICROPHYSICS_MODEL =
  'clausius-clapeyron-monodisperse-lorenz-mie-v1';

export const SPHERE_OPTICAL_EFFICIENCY_NUMERIC_POLICY = Object.freeze({
  rayleighMaxSizeParameter: 0.1,
  rayleighMaxInternalSizeParameter: 0.1,
  rayleighMaxContrastMagnitudeSquared: 1,
  exactMieMaxSizeParameter: 32,
  exactMieMaxTerms: 128,
  exactMieMinInternalSizeParameter: 1e-5,
  exactMieEnergyRelativeTolerance: 1e-4,
  geometricOpticsMinSizeParameter: 80,
  geometricOpticsMinCentralPhaseDelay: 48
});

const SPHERE_RAYLEIGH_MAX_SIZE_PARAMETER =
  SPHERE_OPTICAL_EFFICIENCY_NUMERIC_POLICY.rayleighMaxSizeParameter;
const SPHERE_RAYLEIGH_MAX_INTERNAL_SIZE_PARAMETER =
  SPHERE_OPTICAL_EFFICIENCY_NUMERIC_POLICY
    .rayleighMaxInternalSizeParameter;
const SPHERE_RAYLEIGH_MAX_CONTRAST_MAGNITUDE_SQUARED =
  SPHERE_OPTICAL_EFFICIENCY_NUMERIC_POLICY
    .rayleighMaxContrastMagnitudeSquared;
const SPHERE_EXACT_MIE_MAX_SIZE_PARAMETER =
  SPHERE_OPTICAL_EFFICIENCY_NUMERIC_POLICY.exactMieMaxSizeParameter;
const SPHERE_EXACT_MIE_MAX_TERMS =
  SPHERE_OPTICAL_EFFICIENCY_NUMERIC_POLICY.exactMieMaxTerms;
const SPHERE_EXACT_MIE_MIN_INTERNAL_SIZE_PARAMETER =
  SPHERE_OPTICAL_EFFICIENCY_NUMERIC_POLICY
    .exactMieMinInternalSizeParameter;
const SPHERE_EXACT_MIE_ENERGY_RELATIVE_TOLERANCE =
  SPHERE_OPTICAL_EFFICIENCY_NUMERIC_POLICY
    .exactMieEnergyRelativeTolerance;
const SPHERE_GEOMETRIC_OPTICS_MIN_SIZE_PARAMETER =
  SPHERE_OPTICAL_EFFICIENCY_NUMERIC_POLICY
    .geometricOpticsMinSizeParameter;
const SPHERE_GEOMETRIC_OPTICS_MIN_CENTRAL_PHASE_DELAY =
  SPHERE_OPTICAL_EFFICIENCY_NUMERIC_POLICY
    .geometricOpticsMinCentralPhaseDelay;

function gauss(x, mu, s1, s2) {
  const t = (x - mu) * (x < mu ? 1 / s1 : 1 / s2);
  return Math.exp(-0.5 * t * t);
}
function cieX(nm) {
  return 1.056 * gauss(nm, 599.8, 37.9, 31.0) + 0.362 * gauss(nm, 442.0, 16.0, 26.7) - 0.065 * gauss(nm, 501.1, 20.4, 26.2);
}
function cieY(nm) {
  return 0.821 * gauss(nm, 568.8, 46.9, 40.5) + 0.286 * gauss(nm, 530.9, 16.3, 31.1);
}
function cieZ(nm) {
  return 1.217 * gauss(nm, 437.0, 11.8, 36.0) + 0.681 * gauss(nm, 459.0, 26.0, 13.8);
}
function srgbEncode(c) {
  const x = Math.min(1, Math.max(0, c));
  return x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
}

/**
 * Integrate a spectral response (reflectance or transmittance in [0,1]) to an sRGB colour under
 * an equal-energy illuminant, preserving luminance (a flat response of 1 -> white).
 */
export function spectralResponseToSrgb(responseFn) {
  let X = 0;
  let Y = 0;
  let Z = 0;
  let norm = 0;
  for (let nm = 380; nm <= 780; nm += 5) {
    const s = responseFn(nm);
    X += s * cieX(nm);
    Y += s * cieY(nm);
    Z += s * cieZ(nm);
    norm += cieY(nm);
  }
  X /= norm; Y /= norm; Z /= norm;
  let r = 3.2406 * X - 1.5372 * Y - 0.4986 * Z;
  let g = -0.9689 * X + 1.8758 * Y + 0.0415 * Z;
  let b = 0.0557 * X - 0.2040 * Y + 1.0570 * Z;
  return { r: srgbEncode(Math.max(0, r)), g: srgbEncode(Math.max(0, g)), b: srgbEncode(Math.max(0, b)) };
}

function visibleLuminousMean(responseFn) {
  let sum = 0;
  let norm = 0;
  for (let nm = 380; nm <= 780; nm += 5) {
    const w = cieY(nm);
    sum += responseFn(nm) * w;
    norm += w;
  }
  return norm > 0 ? sum / norm : 0;
}

function clamp01(value) {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

function srgbTuple(color) {
  if (Array.isArray(color)) return [clamp01(color[0]), clamp01(color[1]), clamp01(color[2])];
  return [clamp01(color?.r), clamp01(color?.g), clamp01(color?.b)];
}

function stableNumber(value) {
  return Number.isFinite(value) ? Number(value).toPrecision(10) : String(value ?? 'null');
}

function stableValueKey(value) {
  if (value == null) return 'null';
  if (Array.isArray(value)) return `[${value.map(stableValueKey).join(',')}]`;
  if (typeof value === 'object') return `{${stableObjectKey(value)}}`;
  if (typeof value === 'number') return stableNumber(value);
  return String(value);
}

function stableObjectKey(value) {
  if (!value || typeof value !== 'object') return 'none';
  return Object.keys(value).sort()
    .map((key) => `${key}:${stableValueKey(value[key])}`)
    .join('|');
}

function phaseDensityKgPerM3(properties, phase = null) {
  if (!properties || typeof properties !== 'object') return null;
  const phaseName = String(phase || '').toLowerCase();
  const phaseRecord = Array.isArray(properties.phases)
    ? properties.phases.find((candidate) => String(candidate?.name || '').toLowerCase() === phaseName)
      || properties.phases[0]
    : null;
  const density = Number(phaseRecord?.densityKgPerM3 ?? properties.densityKgPerM3);
  return Number.isFinite(density) && density > 0 ? density : null;
}

function oscillatorCacheKey(oscillators) {
  if (!Array.isArray(oscillators) || oscillators.length === 0) return 'none';
  return oscillators
    .map((osc) => [
      osc.from ?? '?',
      osc.to ?? '?',
      stableNumber(osc.energyEv),
      stableNumber(osc.dampingEv),
      stableNumber(osc.strengthWeight)
    ].join(':'))
    .join('|');
}

function opticalRenderCacheKey({ material, phase = 'liquid', pathLengthM = 0.3, properties, conductionElectronDensityPerM3, opticalState = null } = {}) {
  return [
    material ?? 'unknown',
    phase ?? 'unknown',
    stableNumber(pathLengthM),
    stableObjectKey(opticalState),
    stableNumber(conductionElectronDensityPerM3 ?? properties?.conductionElectronDensityPerM3),
    stableNumber(phaseDensityKgPerM3(properties, phase)),
    stableNumber(exactPhaseDensityKgPerM3(properties, 'gas')),
    stableNumber(properties?.molarMassKgPerMol),
    stableNumber(resolvedBoilingPointK(properties)),
    stableNumber(properties?.electronicGapEv),
    stableNumber(properties?.ior ?? properties?.refractiveIndex),
    stableNumber(properties?.gasElectronicExcitationEv),
    stableNumber(properties?.gasElectronicBandFwhmEv),
    stableNumber(properties?.gasElectronicOscillatorStrength),
    stableObjectKey(properties?.gasElectronicAbsorptionCrossSection),
    stableObjectKey(properties?.conductorOpticalConstants),
    oscillatorCacheKey(properties?.opticalInterbandOscillators),
    Array.isArray(properties?.intrinsicColorSrgb) ? properties.intrinsicColorSrgb.map(stableNumber).join(',') : 'no-intrinsic'
  ].join('::');
}

function cloneOpticalRenderParams(params) {
  return {
    ...params,
    baseColorSrgb: params.baseColorSrgb ? [...params.baseColorSrgb] : params.baseColorSrgb,
    attenuationColor: params.attenuationColor ? [...params.attenuationColor] : params.attenuationColor,
    interbandOscillators: Array.isArray(params.interbandOscillators)
      ? params.interbandOscillators.map((osc) => ({ ...osc }))
      : params.interbandOscillators,
    spectralSamples: Array.isArray(params.spectralSamples)
      ? params.spectralSamples.map((sample) => ({ ...sample }))
      : params.spectralSamples,
    dropletMicrophysics: params.dropletMicrophysics ? { ...params.dropletMicrophysics } : params.dropletMicrophysics,
    pbr: params.pbr
      ? {
          ...params.pbr,
          baseColorSrgb: params.pbr.baseColorSrgb ? [...params.pbr.baseColorSrgb] : params.pbr.baseColorSrgb
        }
      : params.pbr,
    provenance: params.provenance
      ? { ...params.provenance, inputs: params.provenance.inputs ? { ...params.provenance.inputs } : params.provenance.inputs }
      : params.provenance
  };
}

function withPbrMetadata(params, { baseColorSrgb, renderModel, vertexColorPolicy = 'material-pbr', spectralSamples = [] }) {
  const color = srgbTuple(baseColorSrgb);
  return {
    ...params,
    baseColorSrgb: color,
    renderModel,
    vertexColorPolicy,
    spectralSamples,
    pbr: {
      baseColorSrgb: color,
      metalness: params.metalness,
      roughness: params.roughness,
      opacity: params.opacity,
      transmission: params.transmission,
      ior: params.ior ?? null,
      renderModel,
      vertexColorPolicy
    }
  };
}

export function clearOpticalRenderParamsCache() {
  opticalRenderParamCache.clear();
}

function opticalDepthToOpacity(opticalDepth) {
  if (!(opticalDepth > 0)) return 0;
  return 1 - Math.exp(-Math.min(80, opticalDepth));
}

export function waterSaturationPressurePa(temperatureK) {
  const t = Number(temperatureK);
  if (!(t > 0)) return null;
  return WATER_TRIPLE_POINT_PRESSURE_PA * Math.exp(
    (WATER_VAPORIZATION_LATENT_HEAT_J_PER_KG / WATER_VAPOR_GAS_CONSTANT_J_PER_KG_K)
    * (1 / WATER_TRIPLE_POINT_K - 1 / t)
  );
}

function sphereComplexAdd(a, b) {
  return [a[0] + b[0], a[1] + b[1]];
}

function sphereComplexSubtract(a, b) {
  return [a[0] - b[0], a[1] - b[1]];
}

function sphereComplexMultiply(a, b) {
  return [
    a[0] * b[0] - a[1] * b[1],
    a[0] * b[1] + a[1] * b[0]
  ];
}

function sphereComplexScale(value, scale) {
  return [value[0] * scale, value[1] * scale];
}

function sphereComplexDivide(a, b) {
  const denominator = b[0] * b[0] + b[1] * b[1];
  return [
    (a[0] * b[0] + a[1] * b[1]) / denominator,
    (a[1] * b[0] - a[0] * b[1]) / denominator
  ];
}

function sphereComplexAbsSquared(value) {
  return value[0] * value[0] + value[1] * value[1];
}

function sphereComplexRealProductConjugate(left, right) {
  return left[0] * right[0] + left[1] * right[1];
}

function sphereRayleighEfficiencies(sizeParameter, relativeIndex) {
  // Electrostatic small-sphere limit of Lorenz-Mie theory:
  // Qsca=(8/3)x^4 |(m^2-1)/(m^2+2)|^2 and
  // Qabs=4x Im((m^2-1)/(m^2+2)).
  const relativeIndexSquared = sphereComplexMultiply(relativeIndex, relativeIndex);
  const contrast = sphereComplexDivide(
    sphereComplexSubtract(relativeIndexSquared, [1, 0]),
    sphereComplexAdd(relativeIndexSquared, [2, 0])
  );
  const scatteringEfficiencyQsca = (8 / 3)
    * sizeParameter ** 4
    * sphereComplexAbsSquared(contrast);
  const absorptionEfficiencyQabs = Math.max(
    0,
    4 * sizeParameter * contrast[1]
  );
  return {
    scatteringEfficiencyQsca,
    absorptionEfficiencyQabs,
    asymmetryFactorG: 0
  };
}

function sphereRayleighDomainMatches(sizeParameter, relativeIndex) {
  if (sizeParameter > SPHERE_RAYLEIGH_MAX_SIZE_PARAMETER) return false;
  // The electrostatic limit requires both the external and internal size
  // parameters to be small. It also excludes the m^2+2 polarizability pole,
  // where the uncorrected Rayleigh expression can violate finite-wave energy
  // behavior even at small x. Marginal/high-contrast cases use exact Mie.
  if (
    Math.hypot(relativeIndex[0], relativeIndex[1]) * sizeParameter
      > SPHERE_RAYLEIGH_MAX_INTERNAL_SIZE_PARAMETER
  ) {
    return false;
  }
  const relativeIndexSquared = sphereComplexMultiply(relativeIndex, relativeIndex);
  const contrastDenominator = sphereComplexAdd(relativeIndexSquared, [2, 0]);
  const denominatorMagnitudeSquared = sphereComplexAbsSquared(
    contrastDenominator
  );
  if (!(denominatorMagnitudeSquared > 0)) return false;
  const contrast = sphereComplexDivide(
    sphereComplexSubtract(relativeIndexSquared, [1, 0]),
    contrastDenominator
  );
  const contrastMagnitudeSquared = sphereComplexAbsSquared(contrast);
  return Number.isFinite(contrastMagnitudeSquared)
    && contrastMagnitudeSquared
      <= SPHERE_RAYLEIGH_MAX_CONTRAST_MAGNITUDE_SQUARED;
}

function sphereLorenzMieEfficiencies(sizeParameter, relativeIndex) {
  // Standard homogeneous-sphere Lorenz-Mie a_n/b_n series evaluated using the
  // downward logarithmic-derivative recurrence documented by Bohren & Huffman,
  // Absorption and Scattering of Light by Small Particles (1983), algorithm
  // BHMIE. The bounded term count is a runtime policy, not validation.
  const x = sizeParameter;
  const mx = sphereComplexScale(relativeIndex, x);
  if (Math.hypot(mx[0], mx[1]) <= SPHERE_EXACT_MIE_MIN_INTERNAL_SIZE_PARAMETER) {
    return {
      valid: false,
      failureReason: 'internal-size-parameter-below-numeric-floor',
      scatteringEfficiencyQsca: 0,
      absorptionEfficiencyQabs: 0,
      asymmetryFactorG: 0
    };
  }
  const seriesTerms = Math.ceil(x + 4 * Math.cbrt(x) + 2);
  const downwardTerms = Math.ceil(Math.max(
    seriesTerms + 16,
    Math.hypot(mx[0], mx[1]) + 16
  ));
  if (
    seriesTerms >= SPHERE_EXACT_MIE_MAX_TERMS
    || downwardTerms >= SPHERE_EXACT_MIE_MAX_TERMS
  ) {
    return null;
  }

  const logarithmicDerivative = Array.from(
    { length: downwardTerms + 1 },
    () => [0, 0]
  );
  for (let order = downwardTerms; order > 0; order -= 1) {
    const orderOverMx = sphereComplexDivide([order, 0], mx);
    logarithmicDerivative[order - 1] = sphereComplexSubtract(
      orderOverMx,
      sphereComplexDivide(
        [1, 0],
        sphereComplexAdd(logarithmicDerivative[order], orderOverMx)
      )
    );
  }

  let psiPrior = Math.cos(x);
  let psiCurrent = Math.sin(x);
  let chiPrior = -Math.sin(x);
  let chiCurrent = Math.cos(x);
  let xiCurrent = [psiCurrent, -chiCurrent];
  let previousA = [0, 0];
  let previousB = [0, 0];
  let scatteringSum = 0;
  let extinctionSum = 0;
  let asymmetrySum = 0;

  for (let order = 1; order <= seriesTerms; order += 1) {
    const recurrence = (2 * order - 1) / x;
    const psiNext = recurrence * psiCurrent - psiPrior;
    const chiNext = recurrence * chiCurrent - chiPrior;
    const xiNext = [psiNext, -chiNext];
    const orderOverX = [order / x, 0];
    const electricFactor = sphereComplexAdd(
      sphereComplexDivide(logarithmicDerivative[order], relativeIndex),
      orderOverX
    );
    const magneticFactor = sphereComplexAdd(
      sphereComplexMultiply(relativeIndex, logarithmicDerivative[order]),
      orderOverX
    );
    const electric = sphereComplexDivide(
      sphereComplexSubtract(
        sphereComplexScale(electricFactor, psiNext),
        [psiCurrent, 0]
      ),
      sphereComplexSubtract(
        sphereComplexMultiply(electricFactor, xiNext),
        xiCurrent
      )
    );
    const magnetic = sphereComplexDivide(
      sphereComplexSubtract(
        sphereComplexScale(magneticFactor, psiNext),
        [psiCurrent, 0]
      ),
      sphereComplexSubtract(
        sphereComplexMultiply(magneticFactor, xiNext),
        xiCurrent
      )
    );
    const weight = 2 * order + 1;
    scatteringSum += weight
      * (sphereComplexAbsSquared(electric) + sphereComplexAbsSquared(magnetic));
    extinctionSum += weight * (electric[0] + magnetic[0]);
    asymmetrySum += (weight / (order * (order + 1)))
      * sphereComplexRealProductConjugate(electric, magnetic);
    if (order > 1) {
      const adjacentWeight = ((order - 1) * (order + 1)) / order;
      asymmetrySum += adjacentWeight * (
        sphereComplexRealProductConjugate(previousA, electric)
        + sphereComplexRealProductConjugate(previousB, magnetic)
      );
    }
    previousA = electric;
    previousB = magnetic;
    psiPrior = psiCurrent;
    psiCurrent = psiNext;
    chiPrior = chiCurrent;
    chiCurrent = chiNext;
    xiCurrent = xiNext;
  }

  const scale = 2 / (x * x);
  const scatteringEfficiencyQsca = Math.max(0, scale * scatteringSum);
  const rawExtinctionEfficiencyQext = scale * extinctionSum;
  const energyTolerance = SPHERE_EXACT_MIE_ENERGY_RELATIVE_TOLERANCE * Math.max(
    1,
    scatteringEfficiencyQsca,
    Math.abs(rawExtinctionEfficiencyQext)
  );
  if (
    !Number.isFinite(rawExtinctionEfficiencyQext)
    || rawExtinctionEfficiencyQext + energyTolerance
      < scatteringEfficiencyQsca
  ) {
    return {
      valid: false,
      scatteringEfficiencyQsca: 0,
      absorptionEfficiencyQabs: 0,
      asymmetryFactorG: 0
    };
  }
  const extinctionEfficiencyQext = Math.max(
    scatteringEfficiencyQsca,
    rawExtinctionEfficiencyQext
  );
  const absorptionEfficiencyQabs = Math.max(
    0,
    extinctionEfficiencyQext - scatteringEfficiencyQsca
  );
  const asymmetryFactorG = scatteringEfficiencyQsca > 0
    ? Math.max(-1, Math.min(
        1,
        (4 * asymmetrySum) / (x * x * scatteringEfficiencyQsca)
      ))
    : 0;
  return {
    valid: true,
    scatteringEfficiencyQsca,
    absorptionEfficiencyQabs,
    asymmetryFactorG
  };
}

function sphereGeometricOpticsDiffractionEfficiencies(
  sizeParameter,
  relativeIndex,
  largeSizeRayAsymmetryFactorG
) {
  // Large lossless sphere: geometrical interception and Fraunhofer diffraction
  // contribute one geometric cross section each in the standard extinction-
  // paradox construction described by van de Hulst, Light Scattering by Small
  // Particles (1957), so Qsca tends to 2. This is an asymptotic limit, never a
  // lower bound. Absorbing transport is deliberately unsupported. The
  // unresolved 32 < x < 80 transition and weak-contrast spheres fail closed;
  // asymptotic admission requires both large x and large central phase delay.
  if (relativeIndex[1] > 0) return null;
  if (relativeIndex[0] === 1) {
    return {
      scatteringEfficiencyQsca: 0,
      absorptionEfficiencyQabs: 0,
      asymmetryFactorG: 0
    };
  }
  if (sizeParameter < SPHERE_GEOMETRIC_OPTICS_MIN_SIZE_PARAMETER) return null;
  const centralPhaseDelay = 2
    * sizeParameter
    * Math.abs(relativeIndex[0] - 1);
  if (centralPhaseDelay < SPHERE_GEOMETRIC_OPTICS_MIN_CENTRAL_PHASE_DELAY) {
    return null;
  }
  const scatteringEfficiencyQsca = 2;
  const diffractionAsymmetry = Math.max(
    0,
    Math.min(1, 1 - 1 / (2 * sizeParameter * sizeParameter))
  );
  const asymmetryFactorG = Math.max(-1, Math.min(
    1,
    0.5 * (diffractionAsymmetry + largeSizeRayAsymmetryFactorG)
  ));
  return {
    scatteringEfficiencyQsca,
    absorptionEfficiencyQabs: 0,
    asymmetryFactorG
  };
}

export function sphereGeometricRayAsymmetryFactor({
  relativeRefractiveIndexN,
  quadratureSteps = 128
} = {}) {
  const relativeN = Number(relativeRefractiveIndexN);
  const steps = Number(quadratureSteps);
  if (!(relativeN > 0) || !Number.isInteger(steps) || steps < 8) {
    throw new RangeError(
      'sphere ray asymmetry requires positive relative index and at least eight quadrature steps'
    );
  }
  let moment = 0;
  for (let index = 0; index < steps; index += 1) {
    const impact = (index + 0.5) / steps;
    const incidenceCos = Math.sqrt(Math.max(0, 1 - impact * impact));
    const transmittedSin = impact / relativeN;
    let reflectance = 1;
    let transmittedRayMoment = 0;
    if (transmittedSin < 1) {
      const transmissionCos = Math.sqrt(1 - transmittedSin * transmittedSin);
      const sDenominator = incidenceCos + relativeN * transmissionCos;
      const pDenominator = relativeN * incidenceCos + transmissionCos;
      const reflectanceS = sDenominator !== 0
        ? (incidenceCos - relativeN * transmissionCos) / sDenominator
        : 1;
      const reflectanceP = pDenominator !== 0
        ? (relativeN * incidenceCos - transmissionCos) / pDenominator
        : 1;
      reflectance = 0.5
        * (reflectanceS * reflectanceS + reflectanceP * reflectanceP);
      const incidenceAngle = Math.asin(impact);
      const transmissionAngle = Math.asin(transmittedSin);
      // Sum every transmitted Debye ray order analytically. Order p=1 exits
      // without internal reflection; each successor gains phase
      // (pi-2r) and Fresnel weight R. The geometric series retains the whole
      // non-reflected energy instead of collapsing it into the p=1 direction.
      const firstRayAngle = 2 * (incidenceAngle - transmissionAngle);
      const orderAngle = Math.PI - 2 * transmissionAngle;
      const denominator = 1
        - 2 * reflectance * Math.cos(orderAngle)
        + reflectance * reflectance;
      transmittedRayMoment = denominator > 0
        ? ((1 - reflectance) ** 2 / denominator) * (
            Math.cos(firstRayAngle)
              * (1 - reflectance * Math.cos(orderAngle))
            - Math.sin(firstRayAngle)
              * reflectance * Math.sin(orderAngle)
          )
        : 0;
    }
    const reflectedCosine = 2 * impact * impact - 1;
    moment += (2 * impact / steps) * (
      reflectance * reflectedCosine
      + transmittedRayMoment
    );
  }
  return Math.max(-1, Math.min(1, moment));
}

export function sphericalParticleOpticalEfficiencies({
  radiusM,
  wavelengthM,
  relativeRefractiveIndexN,
  relativeExtinctionCoefficientK = 0,
  largeSizeRayAsymmetryFactorG = null
} = {}) {
  const radius = Number(radiusM);
  const wavelength = Number(wavelengthM);
  const relativeN = Number(relativeRefractiveIndexN);
  const relativeK = Number(relativeExtinctionCoefficientK);
  if (
    !(radius > 0)
    || !(wavelength > 0)
    || !(relativeN > 0)
    || !(relativeK >= 0)
    || ![radius, wavelength, relativeN, relativeK].every(Number.isFinite)
  ) {
    throw new RangeError(
      'sphere optical efficiency requires positive radius/wavelength/index and nonnegative extinction coefficient'
    );
  }
  const sizeParameter = (2 * Math.PI * radius) / wavelength;
  if (relativeN === 1 && relativeK === 0) {
    return Object.freeze({
      model: SPHERE_OPTICAL_EFFICIENCY_MODEL,
      regime: 'index-matched-no-scattering',
      valid: true,
      sizeParameter,
      referenceWavelengthM: wavelength,
      relativeRefractiveIndexN: relativeN,
      relativeExtinctionCoefficientK: relativeK,
      scatteringEfficiencyQsca: 0,
      absorptionEfficiencyQabs: 0,
      extinctionEfficiencyQext: 0,
      asymmetryFactorG: 0
    });
  }
  const relativeIndex = [relativeN, relativeK];
  let regime;
  let efficiencies;
  if (sphereRayleighDomainMatches(sizeParameter, relativeIndex)) {
    regime = 'rayleigh-small-sphere';
    efficiencies = sphereRayleighEfficiencies(sizeParameter, relativeIndex);
  } else if (sizeParameter <= SPHERE_EXACT_MIE_MAX_SIZE_PARAMETER) {
    efficiencies = sphereLorenzMieEfficiencies(sizeParameter, relativeIndex);
    if (efficiencies == null) {
      return Object.freeze({
        model: SPHERE_OPTICAL_EFFICIENCY_MODEL,
        regime: 'blocked-exact-mie-term-cap',
        valid: false,
        sizeParameter,
        referenceWavelengthM: wavelength,
        relativeRefractiveIndexN: relativeN,
        relativeExtinctionCoefficientK: relativeK,
        scatteringEfficiencyQsca: 0,
        absorptionEfficiencyQabs: 0,
        extinctionEfficiencyQext: 0,
        asymmetryFactorG: 0
      });
    }
    if (efficiencies?.valid === false) {
      const failure = efficiencies.failureReason
        || 'energy-balance-failure';
      return Object.freeze({
        model: SPHERE_OPTICAL_EFFICIENCY_MODEL,
        regime: `blocked-exact-mie-${failure}`,
        valid: false,
        sizeParameter,
        referenceWavelengthM: wavelength,
        relativeRefractiveIndexN: relativeN,
        relativeExtinctionCoefficientK: relativeK,
        scatteringEfficiencyQsca: 0,
        absorptionEfficiencyQabs: 0,
        extinctionEfficiencyQext: 0,
        asymmetryFactorG: 0
      });
    }
    regime = 'exact-lorenz-mie-series';
  }
  if (!efficiencies) {
    regime = 'geometric-optics-diffraction-lossless-large-sphere-asymptotic';
    const rayAsymmetry = largeSizeRayAsymmetryFactorG == null
      ? sphereGeometricRayAsymmetryFactor({
          relativeRefractiveIndexN: relativeN
        })
      : Number(largeSizeRayAsymmetryFactorG);
    if (!Number.isFinite(rayAsymmetry) || Math.abs(rayAsymmetry) > 1) {
      throw new RangeError('large-size ray asymmetry must be finite in [-1, 1]');
    }
    efficiencies = sphereGeometricOpticsDiffractionEfficiencies(
      sizeParameter,
      relativeIndex,
      rayAsymmetry
    );
    if (!efficiencies) {
      const blockedRegime = relativeK > 0
        ? 'blocked-absorbing-large-sphere-asymptotic-unavailable'
        : 'blocked-lossless-large-sphere-asymptotic-domain-unavailable';
      return Object.freeze({
        model: SPHERE_OPTICAL_EFFICIENCY_MODEL,
        regime: blockedRegime,
        valid: false,
        sizeParameter,
        referenceWavelengthM: wavelength,
        relativeRefractiveIndexN: relativeN,
        relativeExtinctionCoefficientK: relativeK,
        scatteringEfficiencyQsca: 0,
        absorptionEfficiencyQabs: 0,
        extinctionEfficiencyQext: 0,
        asymmetryFactorG: 0
      });
    }
  }
  if (
    !Number.isFinite(efficiencies.scatteringEfficiencyQsca)
    || !Number.isFinite(efficiencies.absorptionEfficiencyQabs)
    || !Number.isFinite(efficiencies.asymmetryFactorG)
    || efficiencies.scatteringEfficiencyQsca < 0
    || efficiencies.absorptionEfficiencyQabs < 0
    || Math.abs(efficiencies.asymmetryFactorG) > 1
  ) {
    return Object.freeze({
      model: SPHERE_OPTICAL_EFFICIENCY_MODEL,
      regime: 'blocked-nonfinite-or-nonphysical-sphere-efficiency',
      valid: false,
      sizeParameter,
      referenceWavelengthM: wavelength,
      relativeRefractiveIndexN: relativeN,
      relativeExtinctionCoefficientK: relativeK,
      scatteringEfficiencyQsca: 0,
      absorptionEfficiencyQabs: 0,
      extinctionEfficiencyQext: 0,
      asymmetryFactorG: 0
    });
  }
  return Object.freeze({
    model: SPHERE_OPTICAL_EFFICIENCY_MODEL,
    regime,
    sizeParameter,
    referenceWavelengthM: wavelength,
    relativeRefractiveIndexN: relativeN,
    relativeExtinctionCoefficientK: relativeK,
    valid: true,
    scatteringEfficiencyQsca: efficiencies.scatteringEfficiencyQsca,
    absorptionEfficiencyQabs: efficiencies.absorptionEfficiencyQabs,
    extinctionEfficiencyQext:
      efficiencies.scatteringEfficiencyQsca
      + efficiencies.absorptionEfficiencyQabs,
    asymmetryFactorG: efficiencies.asymmetryFactorG
  });
}

export function waterVisibleSphereOpticalInputs({
  referenceWavelengthM = SPHERE_OPTICS_REFERENCE_WAVELENGTH_M,
  mediumRefractiveIndexN = AIR_REFRACTIVE_INDEX_VISIBLE
} = {}) {
  const wavelength = Number(referenceWavelengthM);
  const mediumN = Number(mediumRefractiveIndexN);
  if (!(wavelength > 0) || !(mediumN > 0)) {
    throw new RangeError('water sphere optics require positive wavelength and medium index');
  }
  const relativeN = WATER_LIQUID_REFRACTIVE_INDEX_VISIBLE / mediumN;
  return Object.freeze({
    referenceWavelengthM: wavelength,
    relativeRefractiveIndexN: relativeN,
    // The repository has no quantitative visible H2O absorption spectrum: its
    // O-H curve is explicitly render-scaled. Preserve a lossless dielectric
    // approximation instead of laundering that curve into a complex index.
    relativeExtinctionCoefficientK: 0,
    largeSizeRayAsymmetryFactorG: sphereGeometricRayAsymmetryFactor({
      relativeRefractiveIndexN: relativeN
    }),
    provenance: Object.freeze({
      status: 'reference-fallback',
      source:
        'hale-querry-1973-liquid-water-visible-index-550nm-lossless-approximation',
      method:
        'Hale-Querry visible liquid-water refractive index at 550 nm, rounded to n=1.333 and made relative to the carrier gas; k=0 because no quantitative visible absorption spectrum is available to this closure',
      blockers: Object.freeze([
        'h2o-visible-complex-index-spectrum-not-reference-anchored',
        'h2o-condensate-size-distribution-not-produced'
      ])
    })
  });
}

function waterDropletScatteringCoefficientAtNm(nm, {
  scatteringCoefficientPerM,
  dropletRadiusM,
  dropletNumberDensityPerM3,
  dropletCrossSectionM2,
  relativeRefractiveIndexN,
  relativeExtinctionCoefficientK,
  largeSizeRayAsymmetryFactorG
}) {
  if (!(scatteringCoefficientPerM > 0)) return 0;
  const radius = Number(dropletRadiusM);
  if (
    !(radius > 0)
    || !(dropletNumberDensityPerM3 > 0)
    || !(dropletCrossSectionM2 > 0)
  ) return 0;
  const efficiencies = sphericalParticleOpticalEfficiencies({
    radiusM: radius,
    wavelengthM: nm * 1e-9,
    relativeRefractiveIndexN,
    relativeExtinctionCoefficientK,
    largeSizeRayAsymmetryFactorG
  });
  return dropletNumberDensityPerM3
    * dropletCrossSectionM2
    * efficiencies.scatteringEfficiencyQsca;
}

export function waterDropletOpticalMicrophysics({
  temperatureK = null,
  h2oPartialPressurePa = null,
  pressurePa = null,
  conservedCondensedMassDensityKgPerM3 = null,
  dropletRadiusM = null,
  pathLengthM = 0.3
} = {}) {
  const temperature = Number(temperatureK);
  const vaporPressure = Number(h2oPartialPressurePa ?? pressurePa);
  const hasConservedCondensedMassDensity =
    conservedCondensedMassDensityKgPerM3 != null
    && Number.isFinite(Number(conservedCondensedMassDensityKgPerM3))
    && Number(conservedCondensedMassDensityKgPerM3) >= 0;
  const conservedCondensedMassDensity = Number(
    conservedCondensedMassDensityKgPerM3
  );
  const radius = Number(dropletRadiusM);
  const saturationPressurePa = waterSaturationPressurePa(temperature);
  const waterSphereInputs = waterVisibleSphereOpticalInputs();
  const emptyResult = ({
    status,
    supersaturationRatio = null,
    condensedMassFraction = 0,
    vaporDensityKgPerM3 = 0,
    condensedMassDensityKgPerM3 = 0
  }) => ({
    model: WATER_DROPLET_OPTICAL_MICROPHYSICS_MODEL,
    status,
    temperatureK: Number.isFinite(temperature) ? temperature : null,
    h2oPartialPressurePa: Number.isFinite(vaporPressure) ? vaporPressure : null,
    pressurePa: Number.isFinite(Number(pressurePa)) ? Number(pressurePa) : null,
    saturationPressurePa,
    supersaturationRatio,
    condensedMassFraction,
    vaporDensityKgPerM3,
    condensedMassDensityKgPerM3,
    condensedMassAuthority: hasConservedCondensedMassDensity
      ? 'caller-supplied-conserved-condensed-mass-density'
      : null,
    dropletRadiusM: Number.isFinite(radius) && radius > 0 ? radius : null,
    dropletNumberDensityPerM3: 0,
    dropletCrossSectionM2: 0,
    referenceWavelengthM: waterSphereInputs.referenceWavelengthM,
    relativeRefractiveIndexN: waterSphereInputs.relativeRefractiveIndexN,
    relativeExtinctionCoefficientK:
      waterSphereInputs.relativeExtinctionCoefficientK,
    largeSizeRayAsymmetryFactorG:
      waterSphereInputs.largeSizeRayAsymmetryFactorG,
    opticalEfficiencyModel: SPHERE_OPTICAL_EFFICIENCY_MODEL,
    opticalEfficiencyRegime: null,
    mieScatteringEfficiency: 0,
    mieAbsorptionEfficiency: 0,
    mieExtinctionEfficiency: 0,
    asymmetryFactorG: 0,
    scatteringCoefficientPerM: 0,
    absorptionCoefficientPerM: 0,
    extinctionCoefficientPerM: 0,
    opticalDepth: 0,
    pathLengthM,
    provenance: waterSphereInputs.provenance
  });
  if (!(temperature > 0) || !(vaporPressure > 0) || !(saturationPressurePa > 0)) {
    return emptyResult({ status: 'pure-vapor-or-state-missing' });
  }
  const supersaturationRatio = vaporPressure / saturationPressurePa;
  const vaporDensityKgPerM3 = vaporPressure
    / (WATER_VAPOR_GAS_CONSTANT_J_PER_KG_K * temperature);
  if (!hasConservedCondensedMassDensity) {
    return emptyResult({
      status: 'condensate-optics-blocked-missing-conserved-mass',
      supersaturationRatio,
      vaporDensityKgPerM3
    });
  }
  const condensedMassDensityKgPerM3 = conservedCondensedMassDensity;
  const condensedMassFraction = condensedMassDensityKgPerM3 > 0
    ? clamp01(
        condensedMassDensityKgPerM3
          / (condensedMassDensityKgPerM3 + vaporDensityKgPerM3)
      )
    : 0;
  if (!(condensedMassFraction > 0)) {
    return emptyResult({
      status: supersaturationRatio > 1
        ? 'supersaturated-zero-conserved-condensate'
        : 'subsaturated-pure-vapor',
      supersaturationRatio,
      condensedMassFraction,
      vaporDensityKgPerM3,
      condensedMassDensityKgPerM3
    });
  }
  if (!(radius > 0)) {
    return emptyResult({
      status: 'conserved-condensate-optics-blocked-missing-radius',
      supersaturationRatio,
      condensedMassFraction,
      vaporDensityKgPerM3,
      condensedMassDensityKgPerM3
    });
  }
  const dropletVolumeM3 = (4 / 3) * Math.PI * radius ** 3;
  const dropletMassKg = dropletVolumeM3 * LIQUID_WATER_DENSITY_KG_PER_M3;
  const dropletNumberDensityPerM3 = dropletMassKg > 0
    ? condensedMassDensityKgPerM3 / dropletMassKg
    : 0;
  const geometricCrossSectionM2 = Math.PI * radius ** 2;
  const efficiencies = sphericalParticleOpticalEfficiencies({
    radiusM: radius,
    wavelengthM: waterSphereInputs.referenceWavelengthM,
    relativeRefractiveIndexN: waterSphereInputs.relativeRefractiveIndexN,
    relativeExtinctionCoefficientK:
      waterSphereInputs.relativeExtinctionCoefficientK,
    largeSizeRayAsymmetryFactorG:
      waterSphereInputs.largeSizeRayAsymmetryFactorG
  });
  if (efficiencies.valid !== true) {
    return emptyResult({
      status: 'conserved-condensate-optics-blocked-efficiency-domain',
      supersaturationRatio,
      condensedMassFraction,
      vaporDensityKgPerM3,
      condensedMassDensityKgPerM3
    });
  }
  const scatteringCoefficientPerM = dropletNumberDensityPerM3
    * geometricCrossSectionM2
    * efficiencies.scatteringEfficiencyQsca;
  const absorptionCoefficientPerM = dropletNumberDensityPerM3
    * geometricCrossSectionM2
    * efficiencies.absorptionEfficiencyQabs;
  const extinctionCoefficientPerM = scatteringCoefficientPerM
    + absorptionCoefficientPerM;
  const opticalDepth = extinctionCoefficientPerM
    * Math.max(0, Number(pathLengthM) || 0);
  return {
    model: WATER_DROPLET_OPTICAL_MICROPHYSICS_MODEL,
    status: 'conserved-condensed-droplets',
    temperatureK: temperature,
    h2oPartialPressurePa: vaporPressure,
    pressurePa: Number.isFinite(Number(pressurePa)) ? Number(pressurePa) : null,
    saturationPressurePa,
    supersaturationRatio,
    condensedMassFraction,
    vaporDensityKgPerM3,
    condensedMassDensityKgPerM3,
    condensedMassAuthority:
      'caller-supplied-conserved-condensed-mass-density',
    dropletRadiusM: radius,
    dropletNumberDensityPerM3,
    dropletCrossSectionM2: geometricCrossSectionM2,
    referenceWavelengthM: waterSphereInputs.referenceWavelengthM,
    relativeRefractiveIndexN: waterSphereInputs.relativeRefractiveIndexN,
    relativeExtinctionCoefficientK:
      waterSphereInputs.relativeExtinctionCoefficientK,
    largeSizeRayAsymmetryFactorG:
      waterSphereInputs.largeSizeRayAsymmetryFactorG,
    opticalEfficiencyModel: efficiencies.model,
    opticalEfficiencyRegime: efficiencies.regime,
    mieScatteringEfficiency: efficiencies.scatteringEfficiencyQsca,
    mieAbsorptionEfficiency: efficiencies.absorptionEfficiencyQabs,
    mieExtinctionEfficiency: efficiencies.extinctionEfficiencyQext,
    asymmetryFactorG: efficiencies.asymmetryFactorG,
    scatteringCoefficientPerM,
    absorptionCoefficientPerM,
    extinctionCoefficientPerM,
    opticalDepth,
    pathLengthM,
    provenance: waterSphereInputs.provenance
  };
}

function complexAdd(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
function complexSub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
function complexDiv(a, b) {
  const d = b[0] * b[0] + b[1] * b[1];
  return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d];
}
function complexSqrt(z) {
  const [x, y] = z;
  const r = Math.hypot(x, y);
  return [Math.sqrt(Math.max(0, (r + x) / 2)), Math.sign(y || 1) * Math.sqrt(Math.max(0, (r - x) / 2))];
}

function reflectanceFromDielectric(epsilon) {
  const [nRe, kIm] = complexSqrt(epsilon);
  return ((nRe - 1) ** 2 + kIm ** 2) / ((nRe + 1) ** 2 + kIm ** 2);
}

function absorptionCoefficientFromDielectricPerM(nm, epsilon) {
  const [, kIm] = complexSqrt(epsilon);
  return (4 * Math.PI * Math.max(0, kIm)) / (nm * 1e-9);
}

function dielectricSpectralSample(nm, epsilon, pathLengthM) {
  const [nRe, kIm] = complexSqrt(epsilon);
  const absorptionCoefficientPerM = absorptionCoefficientFromDielectricPerM(nm, epsilon);
  return {
    wavelengthNm: nm,
    reflectance: clamp01(reflectanceFromDielectric(epsilon)),
    transmittance: Math.exp(-Math.min(80, absorptionCoefficientPerM * Math.max(0, pathLengthM))),
    absorptionCoefficientPerM,
    scatteringCoefficientPerM: 0,
    n: nRe,
    k: kIm
  };
}

function referenceConductorComplexIndexAtNm(record, wavelengthNm) {
  return interpolateConductorOpticalConstants(record, 1239.841984 / wavelengthNm);
}

function referenceConductorReflectanceAtNm(record, wavelengthNm) {
  const index = referenceConductorComplexIndexAtNm(record, wavelengthNm);
  return normalIncidenceReflectanceFromComplexIndex(index) ?? 0;
}

export function referenceConductorColorSrgb(material) {
  const record = conductorOpticalConstantsRecord(material);
  if (!record) return null;
  return spectralResponseToSrgb((nm) => referenceConductorReflectanceAtNm(record, nm));
}

function referenceConductorRecordForProperties(material, properties) {
  const marker = properties?.conductorOpticalConstants;
  if (!marker || marker.bankVersion !== CONDUCTOR_OPTICAL_CONSTANTS_BANK.bankVersion) return null;
  return conductorOpticalConstantsRecord(marker.symbol || material);
}

function referenceConductorOpticalRenderParams(record, {
  phase = 'solid',
  pathLengthM = 0.3,
  marker = null
} = {}) {
  const reflectanceAt = (nm) => referenceConductorReflectanceAtNm(record, nm);
  const absorptionAt = (nm) => {
    const index = referenceConductorComplexIndexAtNm(record, nm);
    return absorptionCoefficientFromExtinctionPerM(nm, index?.k) ?? 0;
  };
  const absorptionCoefficientPerM = visibleLuminousMean(absorptionAt);
  const reflectance = visibleLuminousMean(reflectanceAt);
  const opticalDepth = absorptionCoefficientPerM * Math.max(0, pathLengthM);
  const opacity = opticalDepthToOpacity(opticalDepth);
  const transmission = Math.exp(-Math.min(80, opticalDepth));
  const baseColor = spectralResponseToSrgb(reflectanceAt);
  const spectralSamples = OPTICAL_RENDER_SAMPLE_WAVELENGTHS_NM.map((nm) => {
    const index = referenceConductorComplexIndexAtNm(record, nm);
    const absorptionCoefficient = absorptionCoefficientFromExtinctionPerM(nm, index?.k) ?? 0;
    return {
      wavelengthNm: nm,
      reflectance: reflectanceAt(nm),
      transmittance: Math.exp(-Math.min(80, absorptionCoefficient * Math.max(0, pathLengthM))),
      absorptionCoefficientPerM: absorptionCoefficient,
      scatteringCoefficientPerM: 0,
      n: index?.n ?? null,
      k: index?.k ?? null
    };
  });
  const phaseApplication = phase === 'solid'
    ? 'within-reference-phase'
    : 'nearest-reference-condensed-phase-extrapolation';
  return withPbrMetadata({
    metalness: opacity > 0.5 ? 1 : opacity,
    roughness: 0.32,
    transmission,
    ior: null,
    opacity,
    attenuationColor: null,
    attenuationDistanceM: absorptionCoefficientPerM > 0 ? 1 / absorptionCoefficientPerM : Infinity,
    condensationScatter: 0,
    internalScatter: 0,
    opticalDepth,
    absorptionCoefficientPerM,
    reflectance,
    provenance: {
      status: 'reference-fallback',
      source: 'johnson-christy-1972-complex-index',
      method: 'measured complex refractive index interpolation -> normal-incidence Fresnel reflectance + skin-depth absorption -> CIE 1931 equal-energy sRGB',
      inputs: {
        symbol: record.symbol,
        phase,
        phaseApplication,
        pathLengthM,
        bankVersion: CONDUCTOR_OPTICAL_CONSTANTS_BANK.bankVersion,
        doi: CONDUCTOR_OPTICAL_CONSTANTS_BANK.doi,
        marker
      },
      validation: false
    }
  }, {
    baseColorSrgb: [baseColor.r, baseColor.g, baseColor.b],
    renderModel: 'conductor-reference-complex-index',
    spectralSamples
  });
}

function absorptionSpectralSample(nm, { absorptionCoefficientPerM, pathLengthM, reflectance = 0, scatteringCoefficientPerM = 0, n = null, k = null }) {
  const absorption = Math.max(0, absorptionCoefficientPerM ?? 0);
  return {
    wavelengthNm: nm,
    reflectance: clamp01(reflectance),
    transmittance: Math.exp(-Math.min(80, absorption * Math.max(0, pathLengthM))),
    absorptionCoefficientPerM: absorption,
    scatteringCoefficientPerM: Math.max(0, scatteringCoefficientPerM),
    n,
    k
  };
}

function airRayleighScatteringCoefficientPerM(nm, densityScale = 1) {
  const wavelengthScale = (550 / Math.max(1, Number(nm) || 550)) ** 4;
  return STANDARD_AIR_RAYLEIGH_SCATTERING_550NM_PER_M
    * Math.max(0, Number.isFinite(densityScale) ? densityScale : 1)
    * wavelengthScale;
}

function airRayleighOpticalRenderParams({ phase = 'gas', pathLengthM = 0.3, properties = null } = {}) {
  const density = phaseDensityKgPerM3(properties, phase) ?? STANDARD_AIR_DENSITY_KG_PER_M3;
  const densityScale = density / STANDARD_AIR_DENSITY_KG_PER_M3;
  const scatteringCoefficientPerM = visibleLuminousMean((nm) => (
    airRayleighScatteringCoefficientPerM(nm, densityScale)
  ));
  const opticalDepth = scatteringCoefficientPerM * Math.max(0, pathLengthM);
  const transmission = Math.exp(-Math.min(80, opticalDepth));
  const opacity = opticalDepthToOpacity(opticalDepth);
  const baseColor = spectralResponseToSrgb((nm) => 0.85 + 0.15 * (450 / nm) ** 4);
  const spectralSamples = OPTICAL_RENDER_SAMPLE_WAVELENGTHS_NM.map((nm) => absorptionSpectralSample(nm, {
    absorptionCoefficientPerM: 0,
    pathLengthM,
    reflectance: 0,
    scatteringCoefficientPerM: airRayleighScatteringCoefficientPerM(nm, densityScale),
    n: AIR_REFRACTIVE_INDEX_VISIBLE,
    k: 0
  }));
  return withPbrMetadata({
    metalness: 0,
    roughness: 0.92,
    transmission,
    ior: AIR_REFRACTIVE_INDEX_VISIBLE,
    opacity,
    attenuationColor: [1, 1, 1],
    attenuationDistanceM: Infinity,
    condensationScatter: 0,
    internalScatter: scatteringCoefficientPerM,
    scatteringCoefficientPerM,
    opticalDepth,
    absorptionCoefficientPerM: 0,
    provenance: {
      status: 'derived',
      source: 'dry-air-rayleigh-scattering-reference-composition',
      method: 'standard dry-air density + Rayleigh 1/lambda^4 molecular scattering -> optically thin transparent PBR row',
      inputs: { phase, pathLengthM, densityKgPerM3: density, densityScale },
      validation: false
    }
  }, {
    baseColorSrgb: [baseColor.r, baseColor.g, baseColor.b],
    renderModel: 'gas-rayleigh-transparent-pbr',
    spectralSamples
  });
}

function canonicalElementZ(material) {
  if (typeof material !== 'string' || material.length === 0) return null;
  const symbol = material[0].toUpperCase() + material.slice(1).toLowerCase();
  return zForSymbol(symbol) ?? null;
}

function subshellCapacity(l) {
  return 2 * (2 * l + 1);
}

function orbitalLabel(orbital) {
  return `${orbital.n}${'spdfg'[orbital.l] ?? `l${orbital.l}`}`;
}

export function hasRelativisticInterbandCandidate(atomicNumberZ) {
  return electronConfiguration(atomicNumberZ).some((sub) => sub.l >= 2 && sub.occupancy > 0);
}

function augmentedInterbandConfiguration(atomicNumberZ) {
  const cfg = electronConfiguration(atomicNumberZ).map((sub) => ({ ...sub }));
  const add = (n, l) => {
    let targetN = Math.max(n, l + 1);
    while (cfg.some((sub) => sub.n === targetN && sub.l === l)) targetN += 1;
    cfg.push({ n: targetN, l, occupancy: 0 });
  };
  for (const sub of [...cfg]) {
    if (sub.occupancy <= 0 || sub.l < 2) continue;
    for (const lt of [sub.l - 1, sub.l + 1]) {
      if (lt < 0 || lt > 4) continue;
      add(sub.n + 1, lt);
    }
  }
  return cfg.sort((a, b) => (a.n + a.l) - (b.n + b.l) || a.n - b.n || a.l - b.l);
}

function rawRelativisticInterbandTransitions(atomicNumberZ, options = {}) {
  if (!hasRelativisticInterbandCandidate(atomicNumberZ)) return [];
  const gridPointsN = options.gridPointsN ?? 900;
  const rMaxBohr = options.rMaxBohr ?? 42;
  const maxScf = options.maxScf ?? 160;
  const key = `${atomicNumberZ}:${gridPointsN}:${rMaxBohr}:${maxScf}:so`;
  if (interbandTransitionCache.has(key)) return interbandTransitionCache.get(key);
  const atom = solveAtom(atomicNumberZ, {
    scalarRelativistic: true,
    spinOrbit: true,
    configuration: augmentedInterbandConfiguration(atomicNumberZ),
    gridPointsN,
    rMaxBohr,
    maxScf
  });
  const occupied = atom.orbitals.filter((orbital) => orbital.occupancy > 0);
  const targets = atom.orbitals.filter((orbital) => orbital.occupancy < subshellCapacity(orbital.l));
  const maxOccupiedN = occupied.reduce((m, o) => Math.max(m, o.n), 1);
  const outerPOcc = atom.orbitals
    .filter((o) => o.l === 1 && o.n === maxOccupiedN)
    .reduce((sum, o) => sum + (o.occupancy || 0), 0);
  const transitions = [];
  for (const from of occupied) {
    if (from.l < 2) continue;
    // Upper spin-orbit edge j = l + 1/2 (e.g., 5d_5/2 in Au) governs the visible absorption onset.
    const hasSoEdge = Number.isFinite(from.energyJPlusHa);
    const fromEnergyHa = hasSoEdge ? from.energyJPlusHa : from.energyHa;
    const capFrom = subshellCapacity(from.l);
    const filled = Math.min(1, Math.max(0, from.occupancy / capFrom));

    // Solid-state Bloch s-p hybridized conduction-band transition strictly for outermost
    // closed d^10 valence shells with an open (n+1)s^1 band and zero occupied (n+1)p
    // (unified with electromagneticClosureWebGpu.js: (n-1)d^10(j) -> n(sp)(E_F)).
    let emittedSpConduction = false;
    if (from.l === 2 && from.occupancy >= capFrom && outerPOcc === 0) {
      const condS = atom.orbitals.find((o) => o.l === 0 && o.n === from.n + 1);
      const occS = condS ? (condS.occupancy || 0) : 0;
      if (condS && condS.n === maxOccupiedN && occS >= 1 && occS < 2) {
        const spVacancy = 1 - occS / 2;
        const angularSp = from.l / (2 * from.l + 1);
        const hasSoDoublet = hasSoEdge && Number.isFinite(from.energyJMinusHa)
          && Math.abs(from.energyJPlusHa - from.energyJMinusHa) > 1e-4;
        const soComponents = hasSoDoublet
          ? [
              { eHa: from.energyJPlusHa, frac: (from.l + 1) / (2 * from.l + 1), sub: `(${2 * from.l + 1}/2)` },
              { eHa: from.energyJMinusHa, frac: from.l / (2 * from.l + 1), sub: `(${2 * from.l - 1}/2)` }
            ]
          : [{ eHa: fromEnergyHa, frac: 1, sub: hasSoEdge ? `(${2 * from.l + 1}/2)` : '' }];
        for (const comp of soComponents) {
          if (!(condS.energyHa > comp.eHa)) continue;
          const rawEnergyEv = (condS.energyHa - comp.eHa) * HARTREE_EV;
          if (!(rawEnergyEv > 0) || rawEnergyEv > INTERBAND_MAX_RAW_EV) continue;
          const strengthWeight = filled * spVacancy * angularSp * comp.frac * 5.2;
          if (!(strengthWeight > 0)) continue;
          transitions.push({
            from: `${orbitalLabel(from)}${comp.sub}`,
            to: `${condS.n}sp(E_F)`,
            fromL: from.l,
            toL: 1,
            occupancy: from.occupancy,
            targetOccupancy: occS,
            rawEnergyEv,
            strengthWeight,
            isBlochSpConduction: true
          });
          emittedSpConduction = true;
        }
      }
    }

    for (const to of targets) {
      if (to.n === from.n && to.l === from.l) continue;
      if (Math.abs(to.l - from.l) !== 1 || to.energyHa <= fromEnergyHa) continue;
      if (emittedSpConduction && to.l === 1 && to.n === from.n + 1) continue;
      const rawEnergyEv = (to.energyHa - fromEnergyHa) * HARTREE_EV;
      if (!(rawEnergyEv > 0) || rawEnergyEv > INTERBAND_MAX_RAW_EV) continue;
      const angular = to.l > from.l
        ? (from.l + 1) / (2 * from.l + 1)
        : from.l / (2 * from.l + 1);
      const vacancy = Math.min(1, Math.max(0, 1 - to.occupancy / subshellCapacity(to.l)));
      const localizedWeight = from.l >= 2 ? 1 : 0.35;
      const strengthWeight = filled * vacancy * angular * localizedWeight;
      if (!(strengthWeight > 0)) continue;
      transitions.push({
        from: orbitalLabel(from),
        to: orbitalLabel(to),
        fromL: from.l,
        toL: to.l,
        occupancy: from.occupancy,
        targetOccupancy: to.occupancy,
        rawEnergyEv,
        strengthWeight
      });
    }
  }
  const compact = transitions
    .sort((a, b) => a.rawEnergyEv - b.rawEnergyEv || b.strengthWeight - a.strengthWeight)
    .slice(0, INTERBAND_MAX_OSCILLATORS);
  interbandTransitionCache.set(key, compact);
  return compact;
}

export function relativisticInterbandOscillators({ atomicNumberZ, conductionElectronDensityPerM3, options = {} } = {}) {
  if (!(atomicNumberZ > 0) || !(conductionElectronDensityPerM3 > 0)) return [];
  const nBohr = Math.max(0, conductionElectronDensityPerM3) * BOHR_M ** 3;
  const kF = (3 * Math.PI * Math.PI * nBohr) ** (1 / 3);
  const kTf = Math.sqrt((4 * kF) / Math.PI);
  const electronGasEnergyEv = 0.5 * HARTREE_EV * kTf * kTf;
  const eFermiCondEv = 0.5 * HARTREE_EV * kF * kF;
  return rawRelativisticInterbandTransitions(atomicNumberZ, options)
    .map((transition) => {
      const energyEv = transition.isBlochSpConduction
        ? transition.rawEnergyEv + 0.45 * eFermiCondEv
        : transition.rawEnergyEv;
      const rawHa = energyEv / HARTREE_EV;
      const transitionWavevectorBohr = Math.sqrt(Math.max(rawHa, 1e-6));
      const thomasFermiScreeningRatio = Math.sqrt(1 + (kTf / transitionWavevectorBohr) ** 2);
      const bandBroadeningEv = INTERBAND_ELECTRON_GAS_BROADENING_SCALE
        * electronGasEnergyEv
        * Math.sqrt(Math.max(transition.strengthWeight, 0));
      const dampingEv = transition.isBlochSpConduction
        ? Math.max(0.26, 0.14 * energyEv + 0.028 * electronGasEnergyEv * Math.sqrt(Math.max(transition.strengthWeight, 0)))
        : Math.max(INTERBAND_MIN_DAMPING_EV, INTERBAND_DAMPING_FRACTION * energyEv + bandBroadeningEv);
      return {
        ...transition,
        energyEv,
        thomasFermiScreeningRatio,
        electronGasEnergyEv,
        bandBroadeningEv,
        thomasFermiWavevectorBohr: kTf,
        dampingEv
      };
    })
    .filter((osc) => osc.energyEv > 0.15 && osc.energyEv < 8)
    .sort((a, b) => a.energyEv - b.energyEv || b.strengthWeight - a.strengthWeight)
    .slice(0, INTERBAND_MAX_OSCILLATORS);
}

/**
 * Drude normal-incidence reflectance of a metal at wavelength nm, from the free-electron
 * dielectric function ε(ω) = 1 − ω_p² / (ω² + i ω γ).
 */
export function drudeReflectance(nm, { plasmaRadPerS, dampingRadPerS }) {
  const { nRe, kIm } = drudeOpticalConstants(nm, { plasmaRadPerS, dampingRadPerS });
  return ((nRe - 1) ** 2 + kIm ** 2) / ((nRe + 1) ** 2 + kIm ** 2);
}

export function drudeOpticalConstants(nm, { plasmaRadPerS, dampingRadPerS }) {
  const omega = (2 * Math.PI * C) / (nm * 1e-9);
  const wp2 = plasmaRadPerS * plasmaRadPerS;
  const denomRe = omega * omega;
  const denomIm = omega * dampingRadPerS;
  const d2 = denomRe * denomRe + denomIm * denomIm;
  const epsRe = 1 - (wp2 * denomRe) / d2;
  const epsIm = (wp2 * denomIm) / d2;
  const mag = Math.hypot(epsRe, epsIm);
  const nRe = Math.sqrt((mag + epsRe) / 2);
  const kIm = Math.sqrt((mag - epsRe) / 2);
  return { nRe, kIm, epsRe, epsIm };
}

export function drudeAbsorptionCoefficientPerM(nm, { plasmaRadPerS, dampingRadPerS }) {
  const { kIm } = drudeOpticalConstants(nm, { plasmaRadPerS, dampingRadPerS });
  return (4 * Math.PI * kIm) / (nm * 1e-9);
}

const ELECTRON_CHARGE = 1.602176634e-19;
const EPSILON0 = 8.8541878128e-12;
const ELECTRON_MASS = 9.1093837015e-31;

/**
 * Drude plasma frequency (rad/s) of a metal DERIVED from its conduction-electron density:
 * ω_p = √(n_e e² / ε₀ m_e). No fitted constant — n_e comes from the valence electron count and the
 * number density (the electronic structure).
 */
export function plasmaFrequencyRadPerS(conductionElectronDensityPerM3) {
  return Math.sqrt((conductionElectronDensityPerM3 * ELECTRON_CHARGE * ELECTRON_CHARGE) / (EPSILON0 * ELECTRON_MASS));
}

/**
 * Intrinsic colour (sRGB) of a free-electron metal, derived from its conduction-electron density via
 * the Drude dielectric function → reflectance → CIE → sRGB. The plasma frequency (which sets the
 * high, flat reflectance edge → neutral metallic grey) is derived; the optical damping is a single
 * universal relaxation estimate (γ ≈ ω_p/30 — the interband colour of Cu/Au needs band structure,
 * the frontier). closureBacked, validation false.
 */
export function metalDrudeColorSrgb(conductionElectronDensityPerM3) {
  const wp = plasmaFrequencyRadPerS(conductionElectronDensityPerM3);
  const damping = wp / 30;
  const c = spectralResponseToSrgb((nm) => drudeReflectance(nm, { plasmaRadPerS: wp, dampingRadPerS: damping }));
  return { r: c.r, g: c.g, b: c.b, plasmaRadPerS: wp };
}

function dielectricDrudeLorentzEv(photonEv, { plasmaEnergyEv, dampingEv, oscillators }) {
  let epsilon = [1, 0];
  epsilon = complexSub(epsilon, complexDiv(
    [plasmaEnergyEv * plasmaEnergyEv, 0],
    [photonEv * photonEv, photonEv * dampingEv]
  ));
  for (const oscillator of oscillators || []) {
    const strengthEv2 = INTERBAND_STRENGTH_SCALE
      * plasmaEnergyEv * plasmaEnergyEv
      * oscillator.strengthWeight;
    epsilon = complexAdd(epsilon, complexDiv(
      [strengthEv2, 0],
      [
        oscillator.energyEv * oscillator.energyEv - photonEv * photonEv,
        -oscillator.dampingEv * photonEv
      ]
    ));
  }
  return epsilon;
}

export function metalRelativisticReflectance(nm, { atomicNumberZ = null, conductionElectronDensityPerM3, interbandOptions = {}, interbandOscillators = null } = {}) {
  const wp = plasmaFrequencyRadPerS(conductionElectronDensityPerM3);
  const plasmaEnergyEv = HBAR_EV_S * wp;
  const dampingEv = plasmaEnergyEv / 30;
  const oscillators = Array.isArray(interbandOscillators)
    ? interbandOscillators
    : atomicNumberZ
    ? relativisticInterbandOscillators({ atomicNumberZ, conductionElectronDensityPerM3, options: interbandOptions })
    : [];
  const photonEv = 1239.841984 / nm;
  return reflectanceFromDielectric(dielectricDrudeLorentzEv(photonEv, { plasmaEnergyEv, dampingEv, oscillators }));
}

export function metalRelativisticColorSrgb({ atomicNumberZ = null, conductionElectronDensityPerM3, interbandOptions = {}, interbandOscillators = null } = {}) {
  if (!(conductionElectronDensityPerM3 > 0)) return { r: 0.7, g: 0.7, b: 0.7, interbandOscillators: [] };
  const oscillators = Array.isArray(interbandOscillators)
    ? interbandOscillators
    : atomicNumberZ
      ? relativisticInterbandOscillators({ atomicNumberZ, conductionElectronDensityPerM3, options: interbandOptions })
      : [];
  const c = spectralResponseToSrgb((nm) => metalRelativisticReflectance(nm, {
    atomicNumberZ,
    conductionElectronDensityPerM3,
    interbandOptions,
    interbandOscillators: oscillators
  }));
  return {
    r: c.r,
    g: c.g,
    b: c.b,
    plasmaRadPerS: plasmaFrequencyRadPerS(conductionElectronDensityPerM3),
    interbandOscillators: oscillators
  };
}

function metalOpticalRenderParams(conductionElectronDensityPerM3, { pathLengthM = 0.3, atomicNumberZ = null, interbandOptions = {}, interbandOscillators = null } = {}) {
  const wp = plasmaFrequencyRadPerS(conductionElectronDensityPerM3);
  const plasmaEnergyEv = HBAR_EV_S * wp;
  const dampingEv = plasmaEnergyEv / 30;
  const oscillators = Array.isArray(interbandOscillators)
    ? interbandOscillators
    : atomicNumberZ
    ? relativisticInterbandOscillators({ atomicNumberZ, conductionElectronDensityPerM3, options: interbandOptions })
    : [];
  const epsilonAt = (nm) => dielectricDrudeLorentzEv(1239.841984 / nm, { plasmaEnergyEv, dampingEv, oscillators });
  const reflectanceAt = (nm) => reflectanceFromDielectric(epsilonAt(nm));
  const absorptionCoefficientPerM = visibleLuminousMean((nm) => absorptionCoefficientFromDielectricPerM(nm, epsilonAt(nm)));
  const reflectance = visibleLuminousMean(reflectanceAt);
  const opticalDepth = absorptionCoefficientPerM * Math.max(0, pathLengthM);
  const opacity = opticalDepthToOpacity(opticalDepth);
  const transmission = Math.exp(-Math.min(80, opticalDepth));
  const baseColor = spectralResponseToSrgb(reflectanceAt);
  const spectralSamples = OPTICAL_RENDER_SAMPLE_WAVELENGTHS_NM
    .map((nm) => dielectricSpectralSample(nm, epsilonAt(nm), pathLengthM));
  return withPbrMetadata({
    metalness: opacity > 0.5 ? 1 : opacity,
    roughness: 0.32,
    transmission,
    ior: null,
    opacity,
    attenuationColor: null,
    attenuationDistanceM: absorptionCoefficientPerM > 0 ? 1 / absorptionCoefficientPerM : Infinity,
    condensationScatter: 0,
    internalScatter: 0,
    opticalDepth,
    absorptionCoefficientPerM,
    reflectance,
    interbandOscillators: oscillators,
    provenance: {
      status: 'derived',
      source: oscillators.length
        ? 'scalar-relativistic-kohn-sham-drude-lorentz-skin-depth'
        : 'drude-free-electron-skin-depth',
      method: oscillators.length
        ? 'conduction electron density + scalar-relativistic Kohn-Sham dipole-allowed interband transitions -> Drude-Lorentz complex index -> luminous skin-depth opacity'
        : 'conduction electron density -> plasma frequency -> complex index -> luminous absorption coefficient -> Beer-Lambert opacity',
      inputs: { atomicNumberZ, conductionElectronDensityPerM3, pathLengthM, damping: 'omega_p/30', oscillatorCount: oscillators.length },
      validation: false
    }
  }, {
    baseColorSrgb: [baseColor.r, baseColor.g, baseColor.b],
    renderModel: oscillators.length ? 'conductor-drude-lorentz-relativistic-interband' : 'conductor-drude-free-electron',
    spectralSamples
  });
}

// Water's visible colour is DERIVED from O–H vibrational overtones, not a tabulated spectrum.
// The O–H stretch fundamental ν is obtained from the molecular engine (an OH force-constant scan);
// its overtones n·ν fall in the visible/near-IR, and overtone intensity drops geometrically with
// order (universal anharmonic falloff). Lower-order overtones sit in the red and are stronger, so
// red is absorbed more and water transmits blue — the colour emerges from the vibrational structure.
let cachedOHStretchCm1 = null;
export function ohStretchWavenumberCm1() {
  if (cachedOHStretchCm1 != null) return cachedOHStretchCm1;
  // OH radical (doublet) force-constant scan: k = d²E/dr², ν = (1/2πc)√(k/μ_OH).
  const E = (r) => uhfEnergy([{ Z: 8, position: [0, 0, 0] }, { Z: 1, position: [0, 0, r] }], 2);
  const r0 = 1.83;
  const h = 0.02;
  const kHaPerBohr2 = (E(r0 + h) - 2 * E(r0) + E(r0 - h)) / (h * h);
  const HARTREE_J = 4.3597447222071e-18;
  const BOHR_M = 5.29177210903e-11;
  const C_CM = 2.99792458e10;
  const AMU = 1.66053906660e-27;
  const kSI = (kHaPerBohr2 * HARTREE_J) / (BOHR_M * BOHR_M);
  const muOH = (15.999 * 1.008 / (15.999 + 1.008)) * AMU;
  cachedOHStretchCm1 = Math.sqrt(Math.max(kSI, 0) / muOH) / (2 * Math.PI * C_CM);
  return cachedOHStretchCm1;
}

const OVERTONE_FALLOFF = 0.12; // universal: each higher overtone is ~8x weaker (anharmonicity)
const OVERTONE_ANHARMONICITY = 0.02; // mild redshift per overtone order
const OVERTONE_INTENSITY_PER_M = 120; // overall absorption magnitude (render scale; hue is derived)

// Relative water absorption at wavelength nm, summed over O–H stretch overtones (positions from the
// derived ν, intensities from the universal falloff). Units are relative (the path length sets the
// saturation); the wavelength dependence — the blue tint — is what's derived.
function waterAbsorption(nm) {
  const nu = ohStretchWavenumberCm1();
  const w = 1e7 / nm; // wavenumber (cm^-1)
  let a = 1e-3; // small flat baseline (1/m)
  for (let n = 2; n <= 9; n += 1) {
    const center = n * nu * (1 - OVERTONE_ANHARMONICITY * n);
    const width = 0.06 * center;
    const t = (w - center) / width;
    // Intensity drops with overtone order; OVERTONE_INTENSITY_PER_M sets the overall absorption
    // magnitude (a render scale — the wavelength dependence/the blue hue is the derived part).
    a += OVERTONE_INTENSITY_PER_M * (OVERTONE_FALLOFF ** n) * Math.exp(-t * t);
  }
  return a;
}

/**
 * Intrinsic colour (sRGB {r,g,b}) of a material phase, derived first-principles. closureBacked.
 * Optional `pathLengthM` sets the absorption path for transparent media (default 3 m).
 */
export function intrinsicColorSrgb({ material, phase = 'solid', pathLengthM = 3, conductionElectronDensityPerM3 = null, properties = null }) {
  // Molecular gases with a derived/banked electronic band: the particle colour
  // is the band-tail transmitted response (same law as the gas surface optics),
  // so F2/Cl2 sphere-lane particles carry their yellow/green instead of the
  // grey default. Deep-UV bands come out white, as they should.
  if (phase === 'gas' && properties?.gasElectronicExcitationEv > 0) {
    const gasParams = molecularGasBandRenderParams({ properties, pathLengthM: Math.min(pathLengthM, 0.3) });
    if (gasParams?.baseColorSrgb) {
      const [r, g, b] = gasParams.baseColorSrgb;
      return { r, g, b };
    }
  }
  if (phase !== 'gas' && phase !== 'plasma') {
    const referenceRecord = referenceConductorRecordForProperties(material, properties);
    if (referenceRecord) return referenceConductorColorSrgb(referenceRecord.symbol);
  }
  // Metals: derive the colour from the conduction-electron density (Drude). The caller passes the
  // density (from the material closure); a metal without one falls through to the grey default.
  if (conductionElectronDensityPerM3 > 0) {
    const c = metalRelativisticColorSrgb({
      atomicNumberZ: canonicalElementZ(material),
      conductionElectronDensityPerM3
    });
    return { r: c.r, g: c.g, b: c.b };
  }
  if (material === 'h2o') {
    // Colour at the DERIVED 1/e luminous distance of the O–H-overtone absorption, so the hue (blue)
    // comes from the overtone *shape* alone and is independent of the absolute absorption scale. The
    // phase sets the optical thickness: liquid ~1/e, ice clearer, vapour optically thin (near-white).
    let aSum = 0;
    let wSum = 0;
    for (let nm = 380; nm <= 780; nm += 5) { const wY = cieY(nm); aSum += waterAbsorption(nm) * wY; wSum += wY; }
    const meanAbsorption = aSum / wSum;
    const opticalThickness = phase === 'gas' ? 0.03 : (phase === 'solid' ? 0.6 : 1.0);
    const dist = opticalThickness / meanAbsorption;
    return spectralResponseToSrgb((nm) => Math.exp(-waterAbsorption(nm) * dist));
  }
  if (material === 'air') {
    // Rayleigh scattering ∝ 1/λ^4 over a thin parcel: nearly transparent, very faint blue.
    return spectralResponseToSrgb((nm) => 0.85 + 0.15 * (450 / nm) ** 4);
  }
  if (phase === 'gas' && Number.isFinite(Number(properties?.electronicGapEv)) && Number(properties?.electronicGapEv) > 0) {
    const gasGap = compoundGapRenderParams({ properties, phase: 'gas', pathLengthM: Math.min(pathLengthM, 0.3) });
    if (gasGap?.baseColorSrgb) {
      const [r, g, b] = gasGap.baseColorSrgb;
      return { r, g, b };
    }
  }
  if (phase !== 'gas' && phase !== 'plasma') {
    if (Array.isArray(properties?.intrinsicColorSrgb) && properties.intrinsicColorSrgb.length === 3
      && properties.intrinsicColorSrgb.every((ch) => Number.isFinite(ch))) {
      const [r, g, b] = properties.intrinsicColorSrgb;
      return { r, g, b };
    }
    if (Number.isFinite(Number(properties?.electronicGapEv)) && Number(properties?.electronicGapEv) > 0) {
      const solidGap = compoundGapRenderParams({ properties, phase, pathLengthM });
      if (solidGap?.baseColorSrgb) {
        const [r, g, b] = solidGap.baseColorSrgb;
        return { r, g, b };
      }
    }
  }
  return { r: 0.7, g: 0.7, b: 0.7 };
}

// Refractive indices (real part, visible) of the transparent phases. These set the Fresnel
// surface reflection — the reason a clear medium is visible at all — and the render IOR. Iron is
// a metal (opaque, complex index handled by the Drude reflectance above), so it has no transmissive
// index. Water/ice values are model constants (closureBacked) pending an ab-initio polarizability
// closure; vapour's index is ~1 (≈air), which is why pure water vapour is nearly invisible.
const REFRACTIVE_INDEX = Object.freeze({
  waterLiquid: WATER_LIQUID_REFRACTIVE_INDEX_VISIBLE,
  waterIce: 1.309,
  waterVapor: 1.00025
});

// Luminous-weighted Beer–Lambert attenuation of water. The characteristic 1/e distance is set by
// the luminous-weighted mean absorption; the attenuation colour is the tint that light takes on
// over *that* distance (three.js's attenuationColor semantics) — long enough for the O–H red
// absorption to show, so the tint is blue. Thin media just push attenuationDistance large.
function waterBeerLambertAttenuation() {
  let aSum = 0;
  let wSum = 0;
  for (let nm = 380; nm <= 780; nm += 5) {
    const w = cieY(nm);
    aSum += waterAbsorption(nm) * w;
    wSum += w;
  }
  const meanAbsorptionPerM = aSum / wSum;
  const attenuationDistanceM = meanAbsorptionPerM > 0 ? 1 / meanAbsorptionPerM : 1e3;
  const c = spectralResponseToSrgb((nm) => Math.exp(-waterAbsorption(nm) * attenuationDistanceM));
  return { attenuationColor: [c.r, c.g, c.b], attenuationDistanceM };
}

function resolvedBoilingPointK(properties) {
  const topLevel = Number(properties?.boilingPointK);
  if (Number.isFinite(topLevel) && topLevel > 0) return topLevel;
  const transition = Number(properties?.transitions?.find((t) => t?.to === 'gas')?.temperatureK);
  if (Number.isFinite(transition) && transition > 0) return transition;
  return null;
}

function gasNumberDensityPerM3(properties) {
  const molarMass = Number(properties?.molarMassKgPerMol);
  if (!Number.isFinite(molarMass) || !(molarMass > 0)) return null;
  const exactGasDensity = exactPhaseDensityKgPerM3(properties, 'gas');
  if (exactGasDensity > 0) {
    return (exactGasDensity / molarMass) * 6.02214076e23;
  }
  // 1-atm ideal-gas fallback at max(298.15 K, T_boil) — never fall back to condensed solid density!
  const boilingK = resolvedBoilingPointK(properties) || 298.15;
  return 101325 / (1.380649e-23 * Math.max(298.15, boilingK));
}

function bandGapAbsorptionCoefficientPerM(nm, { properties, phase = 'solid' }) {
  const rawGapEv = properties?.electronicGapEv ?? properties?.gasElectronicExcitationEv;
  if (typeof rawGapEv !== 'number' && typeof rawGapEv !== 'string') return null;
  if (typeof rawGapEv === 'string' && rawGapEv.trim() === '') return null;
  const gapEv = Number(rawGapEv);
  if (!Number.isFinite(gapEv) || gapEv < 0) return null;
  const photonEv = 1239.841984 / nm;
  if (photonEv <= gapEv) return 0;
  const molarMass = properties?.molarMassKgPerMol;
  if (!(molarMass > 0)) return null;
  const oscillatorFraction = Math.min(1, Math.max(0, (photonEv - gapEv) / Math.max(1, photonEv)));
  if (phase === 'gas') {
    const numberDensity = gasNumberDensityPerM3(properties);
    if (!(numberDensity > 0)) return null;
    const bandwidthHz = Math.max(0.5, gapEv) * EV_TO_HZ;
    const sigmaGasM2 = (TRK_INTEGRATED_CROSS_SECTION_M2_HZ * GAS_CONTINUUM_OSCILLATOR_STRENGTH) / bandwidthHz;
    return numberDensity * sigmaGasM2 * oscillatorFraction;
  }
  const density = phaseDensityKgPerM3(properties, phase);
  if (!(density > 0)) return null;
  const numberDensity = (density / molarMass) * 6.02214076e23;
  const volumePerFormulaM3 = 1 / numberDensity;
  const geometricCrossSectionM2 = volumePerFormulaM3 ** (2 / 3);
  // Scale condensed-phase interband cross-section by the fine-structure constant
  // alpha_FS = e^2 / (4 pi eps_0 hbar c) ~ 1/137.036, matching the WebGPU
  // electromagnetic closure (alpha_0 ~ 1e7..3e7 m^-1, physical semiconductor k ~ 0.05..1.0).
  const ALPHA_FS = 7.2973525693e-3;
  return ALPHA_FS * numberDensity * geometricCrossSectionM2 * oscillatorFraction;
}

function exactPhaseDensityKgPerM3(properties, phaseName) {
  const match = (properties?.phases || []).find((p) => p?.name === phaseName);
  const d = Number(match?.densityKgPerM3);
  return Number.isFinite(d) && d > 0 ? d : null;
}

function deriveDielectricRefractiveIndex(properties, phase = 'solid') {
  const explicitIor = Number(properties?.ior ?? properties?.refractiveIndex);
  let nCond = 1.4;
  if (Number.isFinite(explicitIor) && explicitIor > 1.0) {
    nCond = explicitIor;
  } else {
    const gapEv = Number(properties?.electronicGapEv ?? properties?.gasElectronicExcitationEv);
    if (Number.isFinite(gapEv) && gapEv > 0) {
      // Universal Herve-Vandamme dielectric relation: n = sqrt(1 + (A / (E_g + B))^2)
      // with hydrogen ionization energy A = 13.6 eV and B = 3.47 eV.
      const ratio = 13.6 / (gapEv + 3.47);
      nCond = Math.max(1.05, Math.min(3.5, Math.sqrt(1 + ratio * ratio)));
    }
  }
  if (phase === 'gas') {
    // Clausius-Mossotti / Lorentz-Lorenz dilute-gas index scaling from condensed polarizability:
    // (n^2 - 1)/(n^2 + 2) scales linearly with molecular number density rho_gas / rho_cond.
    // Use exact phase lookup (no phases[0] fallback) so [gas, liquid] materials resolve liquid rhoCond!
    const rhoGas = exactPhaseDensityKgPerM3(properties, 'gas')
      ?? phaseDensityKgPerM3(properties, 'gas');
    const rhoCond = exactPhaseDensityKgPerM3(properties, 'solid')
      ?? exactPhaseDensityKgPerM3(properties, 'liquid')
      ?? (Number(properties?.densityKgPerM3) > 0 ? Number(properties.densityKgPerM3) : null);
    const densRatio = (rhoGas > 0 && rhoCond > 0 && rhoGas < rhoCond * 0.25)
      ? (rhoGas / rhoCond)
      : 1e-3;
    const lorentzCond = (nCond * nCond - 1) / (nCond * nCond + 2);
    const nGas = 1 + 1.5 * densRatio * lorentzCond;
    return Math.max(1.00005, Math.min(1.02, nGas));
  }
  return nCond;
}

function compoundGapRenderParams({ properties, phase = 'solid', pathLengthM = 0.3 }) {
  const sample = bandGapAbsorptionCoefficientPerM(500, { properties, phase });
  if (sample == null) return null;
  const absorptionAt = (nm) => bandGapAbsorptionCoefficientPerM(nm, { properties, phase }) ?? 0;
  const absorptionCoefficientPerM = visibleLuminousMean(absorptionAt);
  const opticalDepth = absorptionCoefficientPerM * Math.max(0, pathLengthM);
  const opacity = opticalDepthToOpacity(opticalDepth);
  const responseColor = spectralResponseToSrgb((nm) => Math.exp(-absorptionAt(nm) * Math.max(0, pathLengthM)));
  const useCondensedColor = phase !== 'gas' && Array.isArray(properties?.intrinsicColorSrgb) && properties.intrinsicColorSrgb.length === 3;
  const baseColor = useCondensedColor ? properties.intrinsicColorSrgb : [responseColor.r, responseColor.g, responseColor.b];
  const n = deriveDielectricRefractiveIndex(properties, phase);
  const fresnelR0 = ((n - 1) / (n + 1)) ** 2;
  const spectralSamples = OPTICAL_RENDER_SAMPLE_WAVELENGTHS_NM.map((nm) => absorptionSpectralSample(nm, {
    absorptionCoefficientPerM: absorptionAt(nm),
    pathLengthM,
    reflectance: fresnelR0,
    n,
    k: 0
  }));
  return withPbrMetadata({
    metalness: 0,
    roughness: phase === 'gas' ? 1.0 : (phase === 'liquid' ? 0.1 : 0.4),
    transmission: Math.min(1, Math.max(0, (1 - fresnelR0) * Math.exp(-Math.min(80, opticalDepth)))),
    ior: n,
    opacity,
    attenuationColor: baseColor,
    attenuationDistanceM: absorptionCoefficientPerM > 0 ? 1 / absorptionCoefficientPerM : Infinity,
    condensationScatter: 0,
    internalScatter: 0,
    opticalDepth,
    absorptionCoefficientPerM,
    provenance: {
      status: 'derived',
      source: 'molecular-gap-geometric-absorption',
      method: 'electronic gap + formula density -> Herve-Vandamme dielectric index + geometric oscillator absorption -> Beer-Lambert opacity',
      inputs: {
        electronicGapEv: properties?.electronicGapEv ?? properties?.gasElectronicExcitationEv,
        ior: n,
        pathLengthM,
        phase
      },
      validation: false
    }
  }, {
    baseColorSrgb: baseColor,
    renderModel: 'molecular-gap-pbr',
    spectralSamples
  });
}

// Visible colour of a molecular gas from its lowest electronic absorption band.
// Band centre E0: the ΔSCF vertical triplet excitation derived in materialDerivation
// (gasElectronicExcitationEv). Band shape: the low-lying excited states of halogen-like
// molecules are repulsive, so absorption is a broad Franck–Condon continuum — modelled
// as a Gaussian of width E0/6 (universal broad-continuum estimate, same class as the
// Drude ω_p/30 damping). Strength: Thomas–Reiche–Kuhn integrated cross-section
// e²/(4ε₀·m_e·c) scaled by a universal weak-continuum oscillator strength f = 1e-3 —
// these transitions are spin/symmetry-hindered and measured halogen continua sit at
// f ~ 1e-3 (frontier: derive f from transition dipoles instead of this constant).
// κ(λ) = n_gas·σ(λ) with n_gas from the ideal-gas number density, so a molecule whose
// band sits in the deep UV (N2, H2, O2) stays correctly invisible while F2/Cl2 pick up
// their yellow-green tints from the band tail — no per-material tuning anywhere.
const GAS_CONTINUUM_OSCILLATOR_STRENGTH = 1e-3;
const TRK_INTEGRATED_CROSS_SECTION_M2_HZ = 2.6540e-6; // e²/(4 ε₀ m_e c)
const EV_TO_HZ = 2.417989242e14;

function gasElectronicBandAbsorptionPerM(nm, { excitationEv, numberDensityPerM3, bandSigmaEv, oscillatorStrength }) {
  if (!(excitationEv > 0) || !(numberDensityPerM3 > 0)) return 0;
  const photonEv = 1239.841984 / nm;
  const sigmaEv = bandSigmaEv > 0 ? bandSigmaEv : excitationEv / 6;
  const f = oscillatorStrength > 0 ? oscillatorStrength : GAS_CONTINUUM_OSCILLATOR_STRENGTH;
  const bandSigmaHz = sigmaEv * EV_TO_HZ;
  const peakSigmaM2 = (TRK_INTEGRATED_CROSS_SECTION_M2_HZ * f)
    / (Math.sqrt(2 * Math.PI) * bandSigmaHz);
  const detuningEv = photonEv - excitationEv;
  return numberDensityPerM3 * peakSigmaM2
    * Math.exp(-(detuningEv * detuningEv) / (2 * sigmaEv * sigmaEv));
}

const GAUSSIAN_FWHM_TO_SIGMA = 1 / (2 * Math.sqrt(2 * Math.LN2));

function interpolateGasAbsorptionCrossSectionM2(nm, spectrum) {
  const wavelengths = spectrum?.wavelengthNm;
  const crossSections = spectrum?.crossSectionM2;
  if (
    !Array.isArray(wavelengths)
    || !Array.isArray(crossSections)
    || wavelengths.length === 0
    || wavelengths.length !== crossSections.length
  ) return null;
  const wavelength = Number(nm);
  if (!Number.isFinite(wavelength)) return null;
  if (wavelength <= wavelengths[0]) return Math.max(0, Number(crossSections[0]) || 0);
  const last = wavelengths.length - 1;
  if (wavelength >= wavelengths[last]) return Math.max(0, Number(crossSections[last]) || 0);
  for (let index = 1; index < wavelengths.length; index += 1) {
    if (wavelength > wavelengths[index]) continue;
    const lowerWavelength = Number(wavelengths[index - 1]);
    const upperWavelength = Number(wavelengths[index]);
    const t = (wavelength - lowerWavelength) / (upperWavelength - lowerWavelength);
    const lower = Number(crossSections[index - 1]) || 0;
    const upper = Number(crossSections[index]) || 0;
    return Math.max(0, lower + (upper - lower) * t);
  }
  return Math.max(0, Number(crossSections[last]) || 0);
}

function molecularGasBandRenderParams({ properties, pathLengthM = 0.3 }) {
  const excitationEv = properties?.gasElectronicExcitationEv;
  if (!(excitationEv > 0)) return null;
  const numberDensityPerM3 = gasNumberDensityPerM3(properties);
  if (!(numberDensityPerM3 > 0)) return null;
  const bandSigmaEv = properties?.gasElectronicBandFwhmEv > 0
    ? properties.gasElectronicBandFwhmEv * GAUSSIAN_FWHM_TO_SIGMA
    : null;
  const oscillatorStrength = properties?.gasElectronicOscillatorStrength ?? null;
  const measuredSpectrum = properties?.gasElectronicAbsorptionCrossSection || null;
  const measuredSpectrumReady = interpolateGasAbsorptionCrossSectionM2(450, measuredSpectrum) != null;
  const absorptionAt = measuredSpectrumReady
    ? (nm) => numberDensityPerM3 * interpolateGasAbsorptionCrossSectionM2(nm, measuredSpectrum)
    : (nm) => gasElectronicBandAbsorptionPerM(nm, {
        excitationEv,
        numberDensityPerM3,
        bandSigmaEv,
        oscillatorStrength
      });
  const absorptionCoefficientPerM = visibleLuminousMean(absorptionAt);
  const opticalDepth = absorptionCoefficientPerM * Math.max(0, pathLengthM);
  const opacity = opticalDepthToOpacity(opticalDepth);
  const transmission = Math.exp(-Math.min(80, opticalDepth));
  const n = 1.0005; // gas refractive index ≈ air; surface Fresnel is negligible
  const responseColor = spectralResponseToSrgb(
    (nm) => Math.exp(-absorptionAt(nm) * Math.max(0.01, pathLengthM))
  );
  const spectralSamples = OPTICAL_RENDER_SAMPLE_WAVELENGTHS_NM.map((nm) => absorptionSpectralSample(nm, {
    absorptionCoefficientPerM: absorptionAt(nm),
    pathLengthM,
    reflectance: ((n - 1) / (n + 1)) ** 2,
    n,
    k: 0
  }));
  return withPbrMetadata({
    metalness: 0,
    roughness: 1,
    transmission,
    ior: n,
    opacity,
    attenuationColor: [responseColor.r, responseColor.g, responseColor.b],
    attenuationDistanceM: absorptionCoefficientPerM > 0 ? 1 / absorptionCoefficientPerM : Infinity,
    condensationScatter: 0,
    internalScatter: 0,
    opticalDepth,
    absorptionCoefficientPerM,
    provenance: {
      status: measuredSpectrumReady ? 'reference-fallback' : 'derived',
      source: measuredSpectrumReady
        ? 'measured-molecular-gas-absorption-cross-section'
        : 'delta-scf-electronic-band-gas-absorption',
      method: measuredSpectrumReady
        ? 'measured wavelength-resolved molecular absorption cross section -> number-density extinction -> Beer-Lambert transmission and CIE color'
        : 'electronic band centre (banked spectroscopic or ΔSCF) -> Gaussian Franck-Condon continuum (banked FWHM or E0/6) -> Thomas-Reiche-Kuhn cross-section (banked f or 1e-3 weak-continuum estimate) -> Beer-Lambert',
      inputs: {
        gasElectronicExcitationEv: excitationEv,
        bandSigmaEv,
        oscillatorStrength,
        pathLengthM,
        numberDensityPerM3,
        absorptionCrossSectionDoi: measuredSpectrumReady ? measuredSpectrum.doi : null,
        absorptionCrossSectionTemperatureK: measuredSpectrumReady ? measuredSpectrum.temperatureK : null
      },
      validation: false
    }
  }, {
    baseColorSrgb: [responseColor.r, responseColor.g, responseColor.b],
    renderModel: measuredSpectrumReady
      ? 'molecular-gas-reference-cross-section-pbr'
      : 'molecular-gas-electronic-band-absorption-pbr',
    spectralSamples
  });
}

/**
 * Physically-derived render parameters for a material surface — what the renderer should use
 * instead of hand-picked opacities. Everything here comes from the optics, not from tuning:
 *  - metals (iron): opaque (transmission 0, metalness 1); colour is the Drude reflectance.
 *  - water/ice: transmission + IOR from the refractive index (Fresnel sets the visible surface
 *    reflection), with a Beer–Lambert attenuation colour/distance for the bulk blue tint.
 *  - vapour (steam): IOR ≈ 1 and a long O-H attenuation length, so pure vapour is nearly invisible.
 *    Visible white steam requires a separate condensation/nucleation droplet closure; it is not
 *    faked here.
 * closureBacked: true; opticalValidation stays false.
 */
function deriveOpticalRenderParams({ material, phase = 'liquid', pathLengthM = 0.3, properties = null, conductionElectronDensityPerM3 = null, opticalState = null } = {}) {
  if (phase !== 'gas' && phase !== 'plasma') {
    const referenceRecord = referenceConductorRecordForProperties(material, properties);
    if (referenceRecord) {
      return referenceConductorOpticalRenderParams(referenceRecord, {
        phase,
        pathLengthM,
        marker: properties.conductorOpticalConstants
      });
    }
  }
  const conductionDensity = conductionElectronDensityPerM3 ?? properties?.conductionElectronDensityPerM3 ?? null;
  if (conductionDensity > 0) {
    return metalOpticalRenderParams(conductionDensity, {
      pathLengthM,
      atomicNumberZ: canonicalElementZ(material),
      interbandOscillators: properties?.opticalInterbandOscillators
    });
  }
  if (material === 'air') {
    return airRayleighOpticalRenderParams({ phase, pathLengthM, properties });
  }
  if (material === 'h2o' || material === 'steam' || material === 'ice') {
    const isVapor = material === 'steam' || phase === 'gas';
    const isSolid = material === 'ice' || phase === 'solid';
    const n = isVapor ? REFRACTIVE_INDEX.waterVapor : (isSolid ? REFRACTIVE_INDEX.waterIce : REFRACTIVE_INDEX.waterLiquid);
    const fresnelR0 = ((n - 1) / (n + 1)) ** 2; // normal-incidence surface reflectance
    const atten = waterBeerLambertAttenuation();
    // Vapour is optically thin: push the attenuation distance far out so it carries almost no tint.
    const attenuationColor = isVapor ? [1, 1, 1] : atten.attenuationColor;
    const attenuationDistanceM = isVapor ? atten.attenuationDistanceM * 50 : atten.attenuationDistanceM;
    const absorptionCoefficientPerM = 1 / attenuationDistanceM;
    const absorptionOpticalDepth = absorptionCoefficientPerM * Math.max(0, pathLengthM);
    const dropletMicrophysics = isVapor
      ? waterDropletOpticalMicrophysics({ ...(opticalState || {}), pathLengthM })
      : null;
    const scatteringCoefficientPerM = dropletMicrophysics?.scatteringCoefficientPerM || 0;
    const scatteringOpticalDepth = dropletMicrophysics?.opticalDepth || 0;
    const opticalDepth = absorptionOpticalDepth + scatteringOpticalDepth;
    const ballisticTransmission = Math.exp(-Math.min(80, opticalDepth));
    const transmission = Math.min(1, Math.max(0, (1 - fresnelR0) * ballisticTransmission));
    const opacity = opticalDepthToOpacity(opticalDepth);
    const roughness = isVapor ? (scatteringCoefficientPerM > 0 ? 1 : 0.9) : (isSolid ? 0.5 : 0.08);
    const waterPhase = isVapor ? 'gas' : (isSolid ? 'solid' : 'liquid');
    const scatteringColor = scatteringCoefficientPerM > 0
      ? spectralResponseToSrgb((nm) => {
          const s = waterDropletScatteringCoefficientAtNm(
            nm,
            dropletMicrophysics
          );
          return s / Math.max(scatteringCoefficientPerM, 1e-30);
        })
      : null;
    const baseColor = isVapor
      ? (scatteringColor ? [scatteringColor.r, scatteringColor.g, scatteringColor.b] : [1, 1, 1])
      : attenuationColor;
    const spectralSamples = OPTICAL_RENDER_SAMPLE_WAVELENGTHS_NM.map((nm) => absorptionSpectralSample(nm, {
      absorptionCoefficientPerM: isVapor ? waterAbsorption(nm) / 50 : waterAbsorption(nm),
      pathLengthM,
      reflectance: fresnelR0,
      scatteringCoefficientPerM: isVapor
        ? waterDropletScatteringCoefficientAtNm(nm, dropletMicrophysics)
        : 0,
      n,
      k: 0
    }));
    return withPbrMetadata({
      metalness: 0,
      roughness,
      transmission,
      ior: n,
      opacity,
      attenuationColor,
      attenuationDistanceM,
      condensationScatter: scatteringCoefficientPerM,
      internalScatter: scatteringCoefficientPerM,
      scatteringCoefficientPerM,
      dropletMicrophysics,
      opticalDepth,
      absorptionCoefficientPerM,
      provenance: {
        status: 'derived',
        source: scatteringCoefficientPerM > 0
          ? 'conserved-condensate-monodisperse-lorenz-mie-scattering'
          : 'beer-lambert-oh-overtone-optical-depth',
        method: scatteringCoefficientPerM > 0
          ? 'caller-supplied conserved condensed mass density + monodisperse radius -> size/refractive-index-dependent Lorenz-Mie sphere efficiencies with bounded lossless geometric-optics/diffraction asymptotic; saturation is diagnostic only'
          : 'O-H overtone absorption -> luminous attenuation distance -> Beer-Lambert opacity/transmission',
        inputs: { pathLengthM, phase: waterPhase, opticalState: opticalState || null },
        validation: false
      }
    }, {
      baseColorSrgb: baseColor,
      renderModel: isVapor
        ? (scatteringCoefficientPerM > 0 ? 'molecular-condensed-droplet-scattering-pbr' : 'molecular-vapor-transparent-spectrum')
        : 'molecular-transparent-beer-lambert-pbr',
      spectralSamples
    });
  }
  if (phase === 'gas') {
    const gasBand = molecularGasBandRenderParams({ properties, pathLengthM });
    if (gasBand) return gasBand;
  }
  const compound = compoundGapRenderParams({ properties, phase, pathLengthM });
  if (compound) return compound;
  return withPbrMetadata({
    metalness: 0,
    roughness: 0.4,
    transmission: 0,
    ior: 1.4,
    opacity: 0,
    attenuationColor: null,
    attenuationDistanceM: Infinity,
    condensationScatter: 0,
    internalScatter: 0,
    opticalDepth: null,
    absorptionCoefficientPerM: null,
    blocked: true,
    provenance: {
      status: 'blocked',
      source: 'missing-optical-closure',
      method: 'no conduction density, water absorption model, or electronic-gap opacity available',
      inputs: { material, phase },
      validation: false
    }
  }, {
    baseColorSrgb: [0, 0, 0],
    renderModel: 'blocked-missing-optical-closure',
    vertexColorPolicy: 'blocked',
    spectralSamples: []
  });
}

export function opticalRenderParams(options = {}) {
  const key = opticalRenderCacheKey(options);
  const cached = opticalRenderParamCache.get(key);
  if (cached) return cloneOpticalRenderParams(cached);
  const derived = deriveOpticalRenderParams(options);
  opticalRenderParamCache.set(key, cloneOpticalRenderParams(derived));
  return cloneOpticalRenderParams(derived);
}

/**
 * Optical closure artifact (family 'optical'). First-principles derivation, not validated against
 * measured optical constants, so opticalValidation stays false.
 */
export function createOpticalClosure() {
  return createMaterialClosureArtifact({
    closureFamily: 'optical',
    closureId: 'sph-phase-intrinsic-optical-closure',
    material: 'multi',
    producer: { service: 'ulg-runtime', toolchain: 'drude-beerlambert-rayleigh-cie-srgb' },
    validityDomain: { temperatureK: [0, 6000] },
    units: { color: 'sRGB-0-1', absorption: '1/m' },
    properties: {
      metals: { model: 'drude-free-electron', plasmaFrequency: 'derived from conduction-electron density', damping: 'universal omega_p/30 estimate' },
      interbandMetals: { model: 'scalar-relativistic-kohn-sham-drude-lorentz', transitions: 'KH orbital gaps with electron-gas band broadening', oscillatorStrengths: 'dipole selection rules and subshell occupancy' },
      water: { model: 'beer-lambert-OH-overtone-absorption' },
      opacity: { model: 'optical-depth-to-opacity', conductorOpacity: 'Drude skin depth', transparentMediaOpacity: 'Beer-Lambert attenuation' },
      air: { model: 'rayleigh-1-over-lambda4' },
      pbr: { model: 'spectral-response-to-pbr', cache: 'material-phase-path-hash', vertexColorPolicy: 'closure-owned' },
      colorPipeline: 'spectral-response -> CIE-1931 -> equal-energy sRGB'
    },
    provenance: {
      notes: [
        'Intrinsic colour from Drude reflectance (metals), Beer–Lambert absorption (water), Rayleigh (air).',
        'First-principles models; not validated against measured optical constants.'
      ]
    }
  });
}
